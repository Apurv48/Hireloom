import io
import json
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import server


class BoardSearchTests(unittest.TestCase):
    def test_search_is_scoped_and_only_accepts_individual_listings(self):
        rows = [
            ("www.naukri.com/job-listings-data-analyst-123", "Data Analyst - Pune - Acme"),
            ("wellfound.com/jobs/12-data-analyst", "Data Analyst at Acme • Pune"),
            ("www.instahyre.com/job-123-data-analyst-at-acme/", "Data Analyst at Acme"),
            ("jobs.weekday.works/data-analyst-at-acme", "Acme hiring for Data Analyst"),
            ("wellfound.com/jobs/12-data-analyst?utm_source=test", "Data Analyst at Acme • Pune"),
            ("wellfound.com/jobs/13-data-analyst", "Senior Data Analyst at Acme"),
            ("wellfound.com/jobs/14-data-analyst", "Data Analyst at Acme • Mumbai"),
            ("wellfound.com/jobs/15-data-analyst", "Data Analyst at Acme • Pune (job has expired)"),
            ("wellfound.com/jobs/16-data-analyst", "Data Analyst at Acme • Pune"),
            ("wellfound.com/jobs/17-biz", "Business Analyst at Acme"),
            ("wellfound.com/role/data-analyst", "Data Analyst"),
            ("www.weekday.works/jobs/data-analyst-jobs", "Data Analyst"),
            ("wellfound.com.invalid/jobs/123", "Data Analyst"),
            ("wellfound.com@invalid.org/jobs/123", "Data Analyst"),
        ]
        items = [{"title": title, "url": "https://" + url, "content":
                  "Pune. SQL required. " + ("3 years of experience" if "/16-" in url else "Freshers welcome.")}
                 for url, title in rows]
        with patch.object(server, "urlopen", return_value=io.BytesIO(json.dumps({"results":items}).encode())) as send:
            jobs = server.search_boards("test-key", "Data Analyst", "Pune", "fresher")
        self.assertCountEqual([job["source"] for job in jobs], ["Wellfound", "Naukri", "Instahyre", "Weekday"])
        self.assertTrue(all("SQL" in job["skills"] and job["preview"] for job in jobs))
        send.assert_called_once()
        req = send.call_args.args[0]
        self.assertEqual(req.full_url, "https://api.tavily.com/search")
        self.assertEqual(json.loads(req.data)["include_domains"], list(server.JOB_SITES))
        self.assertNotIn(b"test-key", req.data)

    def test_missing_key_and_unauthenticated_requests_do_not_use_credits(self):
        handler = object.__new__(server.Handler)
        handler.path = "/api/search-jobs"
        handler.headers = {}
        handler.send_json = Mock()
        handler.allow_request = Mock(return_value=True)
        handler.read_body = Mock(return_value=b'{"role":"Engineer"}')
        for key, status in [("",503),("test",401)]:
            with patch.dict(server.os.environ, {"TAVILY_API_KEY":key, "VERCEL":"1",
                             "SUPABASE_URL":"https://example.org","SUPABASE_ANON_KEY":"test"}), \
                 patch.object(server, "urlopen") as send:
                handler.do_POST()
                self.assertEqual(handler.send_json.call_args.args[0], status)
                send.assert_not_called()

    def test_authenticated_search_keeps_credentials_separate(self):
        handler = object.__new__(server.Handler)
        handler.path = "/api/search-jobs"
        handler.headers = {"Authorization": "Bearer session-test"}
        handler.send_json = Mock()
        handler.allow_request = Mock(return_value=True)
        handler.read_body = Mock(return_value=b'{"role":"Data Analyst","location":"Pune","filters":"fresher"}')
        responses = [io.BytesIO(b'{"id":"00000000-0000-4000-8000-000000000000"}'),
                     io.BytesIO(b'{"results":[{"title":"Data Analyst at Acme","content":"Pune, SQL","url":"https://wellfound.com/jobs/123-role"}]}')]
        with patch.dict(server.os.environ, {"TAVILY_API_KEY":"search-test", "VERCEL":"1",
                         "SUPABASE_URL":"https://example.org", "SUPABASE_ANON_KEY":"public-test"}), patch.object(
                             server, "urlopen", side_effect=responses) as send:
            handler.do_POST()
        code, result = handler.send_json.call_args.args
        self.assertEqual(code, 200)
        self.assertEqual(result["jobs"][0]["company"], "Acme")
        self.assertEqual([call.args[0].get_header("Authorization") for call in send.call_args_list],
                         ["Bearer session-test", "Bearer search-test"])

    def test_bad_feed_is_distinct_from_no_results(self):
        with patch.object(server, "urlopen", return_value=io.BytesIO(b'{"results":[]}')):
            self.assertEqual(server.search_boards("key","Analyst","",""), [])
        with patch.object(server, "urlopen", return_value=io.BytesIO(b'{"error":"limited"}')):
            with self.assertRaises(ValueError):
                server.search_boards("key","Analyst","","")


class CareerSearchTests(unittest.TestCase):
    def test_job_evidence_is_extracted_before_preview_truncation(self):
        source = {"provider": "lever", "slug": "acme", "company": "Acme"}
        job = server.normalize_public_job(source, {
            "id": "1", "text": "Data Analyst", "hostedUrl": "https://jobs.example.com/1",
            "descriptionPlain": "intro " * 250,
            "lists": [
                {"text": "Required qualifications", "content": "<li>2 years of experience with SQL.</li><li>Bachelor’s degree in Statistics.</li>"},
                {"text": "Preferred skills", "content": "<li>Python.</li>"},
                {"text": "Responsibilities", "content": "<li>Build dashboards.</li>"},
            ],
            "additionalPlain": "Work authorization is required.",
        })
        evidence = job["jdRequirements"]
        self.assertNotIn("SQL", job["description"])
        self.assertIn("2 years of experience with SQL.", evidence["required"])
        self.assertIn("Python.", evidence["preferred"])
        self.assertIn("Build dashboards.", evidence["responsibilities"])
        self.assertIn("Work authorization is required.", evidence["application_constraints"])
        signals = job["jdSignals"]
        self.assertEqual(signals["requiredSkills"], ["SQL"])
        self.assertEqual(signals["preferredSkills"], ["Python"])
        self.assertEqual(signals["minYears"], 2)
        self.assertEqual(signals["experienceSkills"], ["SQL"])
        self.assertEqual(signals["degrees"], [{"level": "bachelor", "field": "Statistics"}])

    def test_ats_criteria_beyond_excerpt_limit_and_optional_experience(self):
        from html import escape
        requirements = ["Pass check " + str(i) for i in range(10)]
        requirements += ["Excel required; Python preferred.", "PMP required.", "Must be fluent in Hindi.",
                         "Use AWS or Azure.", "Nice to have: 5 years of experience with SQL."]
        for provider, record in [
            ("greenhouse", {"absolute_url": "https://example.org/job", "content": escape(
                "<h2>Required qualifications</h2>" + "".join("<li>"+s+"</li>" for s in requirements))}),
            ("ashby", {"jobUrl": "https://example.org/job", "descriptionPlain": "Required skills\n"+"\n".join(requirements)}),
        ]:
            job = server.normalize_public_job({"company": "Example", "slug": "example", "provider": provider},
                                             {"id": "1", "title": "Analyst", **record})
            self.assertEqual(job["jdSignals"]["requiredSkills"], ["Excel"])
            self.assertIn("Python", job["jdSignals"]["preferredSkills"])
            self.assertEqual(job["jdSignals"]["credentials"], ["PMP"])
            self.assertEqual(job["jdSignals"]["languages"], ["Hindi"])
            self.assertNotIn("minYears", job["jdSignals"])
    def test_legacy_get_has_no_outbound_requests(self):
        from unittest.mock import Mock
        handler = object.__new__(server.Handler)
        handler.path = "/api/search-jobs?q=python"
        handler.send_json = Mock()
        with patch.object(server, "urlopen") as request:
            handler.do_GET()
        request.assert_not_called()
        status, body = handler.send_json.call_args.args
        self.assertEqual(status, 405)
        self.assertIn("POST", body["error"])

    def test_generic_non_technical_skills_are_detected(self):
        skills = server.known_skills("Experienced in patient care, payroll, procurement and food safety.")
        self.assertEqual(skills, ["Payroll", "Procurement", "Patient care", "Food safety"])

    def test_contextual_locations(self):
        self.assertEqual(server.query_location_terms("help us build a global brand"), [])
        self.assertIn("us", server.query_location_terms("engineer in the US"))
        self.assertNotIn("Worldwide", server.eligibility_for("Globalization Office, Pune", False))

    def test_skill_after_preview(self):
        src = {"company":"Example", "slug":"example", "provider":"greenhouse", "careers_url":"https://example.org"}
        job = server.normalize_public_job(src, {"id":1, "title":"Engineer", "absolute_url":"https://example.org/job",
                                                "content":"Example work. " * 130 + "Python required."})
        self.assertIn("Python", job["skills"])
        self.assertLessEqual(len(job["description"]), 1200)

    def test_profile_fit_before_cap(self):
        jobs = [make_job(str(i), "Analyst", skills=["Excel"]) for i in range(70)]
        jobs.append(make_job("match", "Analyst", skills=["SQL"]))
        self.assertEqual(server.filter_live_jobs(jobs, "analyst", "India", [], ("sql",))[0]["id"], "match")

    def test_lever_qualification_after_description(self):
        source = {"company":"Example", "slug":"example", "provider":"lever", "careers_url":"https://example.org"}
        record = {"id":1, "text":"Analyst", "hostedUrl":"https://example.org/job",
                  "descriptionPlain":"Intro " * 300,
                  "lists":[{"text":"Requirements","content":"<li>Python</li>"}]}
        job = server.normalize_public_job(source, record)
        self.assertIn("Python", job["skills"])
        self.assertNotIn("Python", job["description"])

    def test_unexpected_cv_errors_have_a_json_response(self):
        from unittest.mock import Mock
        for path, function in [("/api/parse-cv","parse_cv"), ("/api/render-cv","make_pdf")]:
            with self.subTest(path=path):
                handler = object.__new__(server.Handler)
                handler.path = path
                handler.allow_request = Mock(return_value=True)
                handler.headers = {"Content-Type":"multipart/form-data; boundary=cv"}
                body = (b'--cv\r\nContent-Disposition: form-data; name="file"; filename="cv.pdf"\r\n'
                        b'Content-Type: application/pdf\r\n\r\nfixture\r\n--cv--\r\n')
                handler.read_body = Mock(return_value=body if function=="parse_cv" else b'{"version":{}}')
                handler.send_json = Mock()
                with patch.object(server, function, side_effect=IndexError("internal")) as failing:
                    handler.do_POST()
                failing.assert_called_once()
                code, payload = handler.send_json.call_args.args
                self.assertEqual(code, 500)
                self.assertIn("error", payload)
                self.assertNotIn("internal", str(payload))

    def test_user_scoped_cv_storage_during_rollout(self):
        import io
        from unittest.mock import Mock
        handler = object.__new__(server.Handler)
        handler.headers = {"Authorization": "Bearer user-session"}
        handler.read_body = Mock(return_value=b"%PDF-example")
        handler.send_json = Mock()
        config = "  url: 'https://fixture.supabase.co',\n  anonKey: 'publishable'"
        owner = "76119fce-82b8-4bc6-a7c8-406e50dcd23c"
        responses = [io.BytesIO(('{"id":"%s"}' % owner).encode()), io.BytesIO()]
        with patch.dict(server.os.environ, {"SUPABASE_SERVICE_ROLE_KEY": ""}), \
             patch.object(Path, "read_text", return_value=config), \
             patch.object(server, "urlopen", side_effect=responses) as request, \
             patch.object(server, "extract_document") as validate:
            handler.store_cv()
        validate.assert_called_once_with("cv.pdf", b"%PDF-example")
        upload = request.call_args.args[0]
        self.assertEqual(upload.full_url, f"https://fixture.supabase.co/storage/v1/object/cvs/{owner}/cv.pdf")
        self.assertEqual(upload.get_header("Authorization"), "Bearer user-session")
        handler.send_json.assert_called_once_with(200, {"stored": True})

    def test_greenhouse_listing_is_normalized(self):
        source = {"company": "Twilio", "provider": "greenhouse", "slug": "twilio",
                  "careers_url": "https://job-boards.greenhouse.io/twilio"}
        posting = {"id": 42, "title": "Python Engineer", "location": {"name": "Bangalore"},
                   "absolute_url": "https://example.org/careers/42", "first_published": "2025-01-01T12:00:00Z",
                   "content": "&lt;p&gt;Build pipelines with Python and SQL.&lt;/p&gt;"}
        job = server.normalize_public_job(source, posting)
        self.assertEqual(job["description"], "Build pipelines with Python and SQL.")
        self.assertEqual(job["mode"], "Not listed")
        self.assertEqual(job["id"], "greenhouse-twilio-42")
        self.assertEqual(server.filter_live_jobs([job], "Python in Bengaluru", "London"), [job])
        self.assertEqual(server.filter_live_jobs([job], "Python", "London"), [])
        self.assertEqual(server.filter_live_jobs([job], "Python", "India"), [job])

    def test_ashby_listing_is_normalized(self):
        source = {"company": "Example Ashby", "provider": "ashby", "slug": "example",
                  "careers_url": "https://jobs.ashbyhq.com/example"}
        posting = {"id": "ashby-1", "title": "Data Analyst", "location": "Bengaluru, India",
                   "secondaryLocations": [{"location": "Remote - India"}], "isRemote": True,
                   "jobUrl": "https://jobs.ashbyhq.com/example/ashby-1", "publishedAt": "2026-11-18T00:00:00Z",
                   "descriptionPlain": "Build SQL dashboards."}
        job = server.normalize_public_job(source, posting)
        self.assertEqual(job["id"], "ashby-example-ashby-1")
        self.assertEqual(job["mode"], "Remote")
        self.assertIn("Remote - India", job["location"])
        self.assertEqual(job["skills"], ["SQL"])

    def test_lever_listing_is_normalized(self):
        source = {"company": "Example Lever", "provider": "lever", "slug": "example",
                  "careers_url": "https://jobs.lever.co/example"}
        posting = {"id": "lever-1", "text": "Frontend Engineer", "categories": {"location": "London"},
                   "hostedUrl": "https://jobs.lever.co/example/lever-1", "createdAt": 1794960000000,
                   "workplaceType": "hybrid", "descriptionPlain": "Build React applications."}
        job = server.normalize_public_job(source, posting)
        self.assertEqual(job["id"], "lever-example-lever-1")
        self.assertEqual(job["mode"], "Hybrid")
        self.assertEqual(job["location"], "London")
        self.assertEqual(job["skills"], ["React"])

    def test_pdf_export_and_parse_round_trip(self):
        pdf = server.make_pdf({"version": {"profile": {
            "name": "Test Candidate", "email": "test@example.org", "phone": "+91 90000 00000",
            "location": "Bengaluru, India", "title": "Data Engineer", "education": "B.Tech, Computer Science | 2021 - 2025",
            "experience": [{"title": "Data Engineer", "company": "Example Ltd", "dates": "2023 - Present",
                            "detail": "Built Python pipelines.\nImproved reporting quality."}],
            "achievements": ["Reduced processing time by 30%."], "certifications": ["AWS Fundamentals"],
            "languages": "English (Fluent), Hindi (Fluent)"},
            "skills": ["Python", "SQL"], "summary": "Data engineer.", "bullet": "Built reliable Python pipelines."}})
        result = server.parse_cv("candidate.pdf", pdf)
        text, _ = server.extract_document("candidate.pdf", pdf)
        self.assertEqual(result["email"], "test@example.org")
        self.assertIn("Python", result["skills"])
        self.assertEqual(result["pageCount"], 1)
        self.assertLess(text.index("PROFESSIONAL SUMMARY"), text.index("KEY COMPETENCIES"))
        self.assertLess(text.index("KEY COMPETENCIES"), text.index("PROFESSIONAL EXPERIENCE"))
        self.assertIn("Data Engineer - Example Ltd | 2023 - Present", text)
        self.assertIn("EDUCATION", text)
        self.assertIn("ACHIEVEMENTS", text)
        self.assertIn("CERTIFICATIONS", text)
        self.assertEqual(server.cv_download_filename({"version": {"profile": {"name": "Apurv Kumar"}}}), "Apurv_Kumar_CV.pdf")
        self.assertEqual(server.cv_download_filename({"version": {"profile": {"name": "../../"}}}), "Candidate_CV.pdf")



def make_job(job_id, title, mode="Remote", location="Bengaluru, India", description="", skills=()):
    return {"id": job_id, "title": title, "company": "Acme", "location": location, "mode": mode,
            "eligible": ["India"], "skills": list(skills), "description": description,
            "published": "2025-01-01", "languages": []}


class SearchRelevanceTests(unittest.TestCase):
    def test_fresher_search_preserves_title_and_excludes_prior_experience(self):
        jobs = [
            make_job("adjacent", "Business Analyst", description="Work with data analysts"),
            make_job("senior", "Senior Data Analyst"),
            make_job("experienced", "Junior Data Analyst", description="Requires 2 years of experience"),
            make_job("unknown", "Data Analyst"),
            make_job("entry", "Graduate Data Analyst", description="No prior experience required"),
        ]
        for query in ("fresher data analyst", "data analyst jobs for freshers", "data analyst with 0 years experience"):
            self.assertEqual(self.ids(jobs, query), ["entry", "unknown"])

    def ids(self, jobs, query, modes=None):
        return [job["id"] for job in server.filter_live_jobs(jobs, query, "India", modes)]

    def test_search_uses_target_role_and_ignores_preferred_experience_minimum(self):
        jobs = [
            make_job("history", "Accountant"),
            make_job("adjacent", "Business Analyst", description="Collaborate with data analysts"),
            make_job("over", "Data Analyst", description="Requires 5 years of experience"),
            make_job("fit", "Data Analyst", description="Requires 2 years of experience. Preferred: 5 years of experience."),
        ]
        self.assertEqual(self.ids(jobs, "I worked as an accountant. Find data analyst jobs with 3 years of experience"), ["fit"])

    def test_title_and_experience_constraints(self):
        jobs = [
            make_job("wrong-role", "Product Manager", description="Work with a Python engineer"),
            make_job("too-experienced", "Python Engineer", description="Requires 5 years of relevant experience"),
            make_job("too-senior", "Senior Python Engineer"),
            make_job("unlisted", "Python Engineer"),
            make_job("fit", "Junior Python Developer", description="2–4 years of professional experience"),
        ]
        self.assertEqual(self.ids(jobs, "junior Python engineer with 3 years of experience"), ["fit", "unlisted"])
        self.assertEqual(self.ids(jobs, "remote Python engineer with 3 years of experience", ["Hybrid"]),
                         ["unlisted", "too-senior", "fit"])

    def test_keywords_match_whole_words_only(self):
        jobs = [make_job("js", "JavaScript Engineer", description="Build with JavaScript"),
                make_job("java", "Java Developer"),
                make_job("analyst", "Data Analysts")]
        self.assertEqual(self.ids(jobs, "java"), ["java"])
        self.assertEqual(self.ids(jobs, "data analyst"), ["analyst"])

    def test_short_keyword_does_not_match_inside_other_words(self):
        jobs = [make_job("good", "Platform Engineer", description="Good communication skills"),
                make_job("go", "Go Developer")]
        self.assertEqual(self.ids(jobs, "go"), ["go"])

    def test_title_match_outranks_description_match(self):
        jobs = [make_job("desc", "Data Engineer", description="Python pipelines and Python tooling"),
                make_job("title", "Python Developer")]
        self.assertEqual(self.ids(jobs, "python"), ["title", "desc"])

    def test_synonym_matches_expanded_term_and_ml_ignores_html(self):
        jobs = [make_job("ml", "Machine Learning Engineer"), make_job("html", "HTML Developer")]
        self.assertEqual(self.ids(jobs, "ml"), ["ml"])

    def test_work_mode_filter_runs_before_result_cap(self):
        remote = [make_job(f"remote-{i}", "Python Engineer") for i in range(70)]
        hybrid = [make_job("hybrid", "Backend Platform Team", mode="Hybrid", description="Python services")]
        jobs = remote + hybrid
        self.assertEqual(len(self.ids(jobs, "python")), 60)
        self.assertNotIn("hybrid", self.ids(jobs, "python"))
        self.assertEqual(self.ids(jobs, "python", modes=["Hybrid"]), ["hybrid"])

    def test_unlisted_work_mode_is_kept_by_work_mode_filter(self):
        jobs = [make_job("unlisted", "Python Engineer", mode="Not listed")]
        self.assertEqual(self.ids(jobs, "python", modes=["Hybrid"]), ["unlisted"])

if __name__ == "__main__":
    unittest.main()

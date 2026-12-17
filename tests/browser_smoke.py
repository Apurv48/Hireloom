"""Run with Playwright installed. Set HIRELOOM_BROWSER_CHANNEL=chrome to use local Chrome."""
import json
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import Handler, ThreadingHTTPServer


def check_large_save_recovery(browser, base):
    context = browser.new_context(bypass_csp=True)  # the page CSP blocks Playwright's own probes, not the app
    try:
        context.route("**/recovery-fixture*", lambda route: route.fulfill(
            content_type="text/html", body='<script src="/cloud.js"></script>'))
        context.add_init_script("""window.HIRELOOM_SUPABASE={url:'fixture',anonKey:'fixture'};
          window.supabase={createClient:()=>({
            auth:{onAuthStateChange(){},getSession:async()=>({data:{session:{user:{id:'person'}}}})},
            from:()=>({
              select:()=>({eq:()=>({maybeSingle:async()=>({data:null})})}),
              insert:row=>({select:()=>({maybeSingle:async()=>{
                if(location.search==='?offline') return new Promise(()=>{});
                window.uploaded=row.state.note;
                return {data:{updated_at:row.updated_at}};
              }})})
            })
          })};""")
        page = context.new_page()
        page.goto(base + "/recovery-fixture?offline")
        page.evaluate("HireloomCloud.queuePush(()=>({note:'z'.repeat(100000)}),'person')")
        page.close()
        page = context.new_page()
        page.goto(base + "/recovery-fixture?online")
        assert page.evaluate("""async()=>{const state=await HireloomCloud.pull('person');
            await HireloomCloud.flush(); return state.note==='z'.repeat(100000) && uploaded===state.note;}""")
    finally:
        context.close()


def check_signup_confirmation(browser, base):
    email = "candidate@example.org"
    context = browser.new_context(bypass_csp=True)
    try:
        context.route("https://cdn.jsdelivr.net/**", lambda route: route.abort())
        context.route("https://fonts.googleapis.com/**", lambda route: route.abort())
        settings = {"mailer_autoconfirm": True}
        context.route("**/auth/v1/settings", lambda route: route.fulfill(json=settings))
        context.route("**/config.js", lambda route: route.fulfill(content_type="text/javascript", body="""
          window.HIRELOOM_SUPABASE={url:location.origin,anonKey:'fixture'};
          window.authCalls=[];
          window.supabase={createClient:(_url,_key,options)=>{
            const user={id:'signup-fixture',email:'candidate@example.org',user_metadata:{name:'Candidate'}};
            let session=null;
            return {
              auth:{
                onAuthStateChange(){}, getSession:async()=>({data:{session:session||(localStorage.getItem('fixture-recovery')?{user}:null)}}),
                signUp:async args=>{authCalls.push(args);return {data:{user,session:null}};},
                signInWithPassword:async args=>{
                  if(!localStorage.getItem('fixture-confirmed'))return {error:{code:'email_not_confirmed'}};
                  if(args.password!==(localStorage.getItem('fixture-password')||'fixture-password'))return {error:{message:'Invalid login credentials'}};
                  session={user};return {data:{user,session}};
                },
                updateUser:async({password})=>{
                  if(!session)throw Error('Missing recovery session');
                  localStorage.setItem('fixture-password',password);
                  return {data:{user}};
                },
                signOut:async({scope})=>{
                  if(scope!=='local')throw Error('Expected device-only signout');
                  window.fixtureSignoutRequested=true;
                  if(window.fixtureOffline)return {error:{message:'Offline'}};
                  session=null;localStorage.removeItem('fixture-recovery');return {};
                },
                resend:async args=>{
                  authCalls.push(args);
                  if(window.fixtureResendError)return {error:window.fixtureResendError};
                  window.fixtureNewCode='001235';
                  return {};
                },
                resetPasswordForEmail:async()=>({}),
                verifyOtp:async args=>{
                  authCalls.push(args);
                  const signup=args.type==='email';
                  if(args.email!==user.email||args.token!==(signup?(window.fixtureNewCode||'001234'):'00123456'))
                    return {error:{code:'otp_expired'}};
                  if(signup){
                    if(options.auth.persistSession)throw Error('Signup must not persist a workspace session');
                    localStorage.setItem('fixture-confirmed','true');
                  } else localStorage.setItem('fixture-recovery','true');
                  session={user};return {data:{session,user}};
                }
              },
              from:()=>({
                select:()=>({eq:()=>({maybeSingle:async()=>({data:null})})}),
                insert:row=>({select:()=>({maybeSingle:async()=>({data:{updated_at:row.updated_at}})})})
              })
            };
          }};
        """))
        page = context.new_page()
        page.clock.install()
        page.goto(base)
        # If the provider would silently confirm new accounts, block registration.
        assert page.evaluate("async()=>!!(await HireloomCloud.signUp('candidate@example.org','fixture-password','Candidate')).error")
        assert page.evaluate("authCalls.length") == 0
        settings["mailer_autoconfirm"] = False
        page.get_by_role("button", name="Create an account").click()
        page.locator("#signup-name").fill("Candidate")
        page.locator("#signup-email").fill(email)
        page.locator("#signup-password").fill("fixture-password")
        page.locator("#signup-confirm").fill("fixture-password")
        page.locator("[name=localConsent]").check()
        page.locator("#signup-form .login-submit").click()
        expect(page.get_by_role("heading", name="Confirm your email")).to_be_visible()
        expect(page.locator(".subhead")).to_contain_text(email)
        resend = page.locator("#resend-code")
        expect(resend).to_be_disabled()
        expect(resend).to_contain_text("Send a new code in")
        assert page.evaluate("authCalls[0].options.data.name") == "Candidate"
        expect(page.locator("#search-query")).to_have_count(0)
        page.reload()
        page.locator("#login-email").fill(email)
        page.locator("#login-password").fill("fixture-password")
        page.locator("#login-form .login-submit").click()
        expect(page.get_by_role("heading", name="Confirm your email")).to_be_visible()
        for invalid in ("12345", "1234567", "12a456"):
            page.locator("#verify-code").fill(invalid)
            page.get_by_role("button", name="Confirm email", exact=True).click()
            assert not page.locator("#verify-code").evaluate("input => input.checkValidity()")
            assert page.evaluate("authCalls.length") == 0
        page.locator("#verify-code").fill("000000")
        page.get_by_role("button", name="Confirm email", exact=True).click()
        expect(page.locator(".auth-message")).to_contain_text("expired")
        expect(page.locator("#search-query")).to_have_count(0)
        expect(resend).to_be_disabled()  # survives reload, login and invalid code
        page.locator("#verify-code").fill("00")
        page.clock.fast_forward(60_000)
        expect(page.locator("#verify-code")).to_have_value("00")
        expect(resend).to_be_enabled()
        page.evaluate("window.fixtureResendError={message:'Network error'}")
        resend.click()
        expect(page.locator("#code-feedback")).to_contain_text("connection")
        expect(resend).to_be_enabled()
        page.evaluate("window.fixtureResendError={status:429,message:'Try again after 72 seconds'}")
        resend.click()
        expect(resend).to_contain_text("72s")
        page.clock.fast_forward(72_000)
        page.evaluate("window.fixtureResendError=null")
        resend.click()
        expect(page.locator("#code-feedback")).to_contain_text("Request accepted")
        expect(resend).to_be_disabled()
        assert page.evaluate("authCalls.at(-1)") == {"email": email, "type": "signup"}
        page.locator("#verify-code").fill("001234")
        page.get_by_role("button", name="Confirm email", exact=True).click()
        expect(page.locator("#code-feedback")).to_contain_text("expired")
        page.locator("#verify-code").fill("001235")
        page.get_by_role("button", name="Confirm email", exact=True).click()
        expect(page.locator(".auth-message")).to_contain_text("Email confirmed")
        expect(page.locator("#login-email")).to_have_value(email)
        expect(page.locator("#search-query")).to_have_count(0)
        assert page.evaluate("HireloomCloud.getUser()") is None
        assert page.evaluate("authCalls.at(-1)") == {"email": email, "token": "001235", "type": "email"}
        page.reload()
        page.locator("#login-password").fill("wrong-password")
        page.locator("#login-form .login-submit").click()
        expect(page.locator(".auth-message")).to_contain_text("do not match")
        page.locator("#login-password").fill("fixture-password")
        page.locator("#login-form .login-submit").click()
        expect(page.locator("#search-query")).to_be_visible()
        assert page.evaluate("state.profile.email") == email
        page.reload()
        page.get_by_role("button", name="Forgot password?").click()
        page.locator("#forgot-email").fill(email)
        page.get_by_role("button", name="Send code").click()
        expect(resend).to_be_disabled()
        page.clock.fast_forward(60_000)
        resend.click()
        expect(page.locator("#code-feedback")).to_contain_text("latest reset code")
        expect(resend).to_be_disabled()
        page.locator("#verify-code").fill("00123456")
        page.get_by_role("button", name="Verify code").click()
        expect(page.get_by_role("heading", name="Choose a new password")).to_be_visible()
        assert page.evaluate("authCalls.at(-1)")["type"] == "recovery"
        page.evaluate("window.fixtureOffline = true")
        page.locator("#reset-password").fill("updated-fixture-password")
        page.locator("#reset-confirm").fill("updated-fixture-password")
        page.locator("#reset-form .login-submit").click()
        expect(page.locator("#login-form")).to_be_visible()
        expect(page.locator(".auth-message")).to_contain_text("Log in with your new password")
        assert page.evaluate("window.fixtureSignoutRequested && !!localStorage.getItem('fixture-recovery')")
        page.reload()
        expect(page.locator("#login-form")).to_be_visible()
        assert page.evaluate("HireloomCloud.getUser()") is None
        page.locator("#login-password").fill("fixture-password")
        page.locator("#login-form .login-submit").click()
        expect(page.locator(".auth-message")).to_contain_text("do not match")
        page.locator("#login-password").fill("updated-fixture-password")
        page.locator("#login-form .login-submit").click()
        expect(page.locator("#search-query")).to_be_visible()
    finally:
        context.close()


def main():
    http = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=http.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel=os.getenv("HIRELOOM_BROWSER_CHANNEL"))
            context = browser.new_context(bypass_csp=True)  # the page CSP blocks Playwright's own probes, not the app
            context.add_init_script("""
                window.__credentialOffers = [];
                window.PasswordCredential = class PasswordCredential {
                  constructor(data) { Object.assign(this, data); }
                };
                Object.defineProperty(navigator, 'credentials', {
                  configurable: true,
                  value: {store: async credential => { window.__credentialOffers.push(credential); return credential; }}
                });
            """)
            context.route("**/config.js", lambda r: r.fulfill(content_type="text/javascript", body="window.HIRELOOM_SUPABASE={};"))
            context.route("https://cdn.jsdelivr.net/**", lambda r: r.abort())
            context.route("https://fonts.googleapis.com/**", lambda r: r.abort())
            context.route("**/careers/42", lambda r: r.fulfill(body="Employer application"))
            job = dict(id="twilio-42", title="Python Engineer", company="Twilio", location="Bengaluru",
                       mode="Remote", eligible=["India"], languages=[], source="Twilio", posted="Today",
                       sourceUrl="https://example.org/", url="https://example.org/careers/42", skills=["Python"],
                       years="Not listed", reason="Python role", description="Python role", highlights=[], match=65, isLive=True)
            requests = []
            def search(route):
                params = route.request.post_data_json
                requests.append(params)
                matches = [] if "hybrid" in params["filters"].lower() else [job]
                route.fulfill(json={"jobs": matches})
            context.route("**/api/search-jobs", search)
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.set_default_timeout(7000)
            page.goto(f"http://127.0.0.1:{http.server_port}/", wait_until="domcontentloaded")
            expect(page.locator("#login-form")).to_have_attribute("method", "post")
            expect(page.locator("#login-email")).to_have_attribute("autocomplete", "username")
            expect(page.locator("#login-password")).to_have_attribute("autocomplete", "current-password")
            assert page.evaluate("cvDownloadName('Apurv Kumar')") == "Apurv_Kumar_CV.pdf"
            assert page.evaluate("""job => {
                const prior = state.profile.workModes;
                try {
                    state.profile.workModes = [];
                    const base = matchScore(job);
                    state.profile.workModes = ['Remote'];
                    return ['Not listed','Flexible','Remote','Onsite'].map(mode => matchScore({...job,mode})-base);
                } finally {state.profile.workModes = prior;}
            }""", job) == [0,0,0,0]  # Work mode filters discovery; CV evidence determines the displayed match.
            action = lambda name: page.locator(f'[data-action="{name}"]').first.click()
            nav = lambda name: page.locator(f'button.nav-link[data-nav="{name}"]').click()

            def signup(name, save_password=False):
                action("show-signup")
                expect(page.locator("#signup-email")).to_have_attribute("autocomplete", "username")
                expect(page.locator("#signup-password")).to_have_attribute("autocomplete", "new-password")
                expect(page.locator("#signup-confirm")).to_have_attribute("autocomplete", "new-password")
                page.locator("#signup-name").fill(name)
                page.locator("#signup-email").fill(f"{name}@example.org")
                page.locator("#signup-password").fill("local-fixture-only")
                page.locator("#signup-confirm").fill("local-fixture-only")
                page.locator("[name=localConsent]").check()
                expect(page.locator("[name=savePassword]")).not_to_be_checked()
                offers_before = page.evaluate("window.__credentialOffers.length")
                if save_password:
                    page.locator("[name=savePassword]").check()
                page.locator("#signup-form .login-submit").click()
                expect(page.locator("#search-query")).to_be_visible()
                if save_password:
                    page.wait_for_function("before => window.__credentialOffers.length > before", arg=offers_before)
                else:
                    assert page.evaluate("window.__credentialOffers.length") == offers_before

            def logout():
                action("toggle-menu")
                action("logout")
                action("confirm-logout")
                expect(page.locator("#login-form")).to_be_visible()

            signup("first", save_password=True)
            action("toggle-menu")
            action("open-profile")
            page.locator("#p-location").fill("bengaluru")
            page.locator("[data-location-value='Bengaluru, India']").click()
            page.locator("[data-profile-tab=career]").click()
            page.locator("#p-title").fill("Data Engineer")
            page.locator("#new-role").fill("backend")
            expect(page.locator("#new-role + .role-suggestions button")).to_have_count(1)
            page.locator("[data-role-value='Backend Engineer']").click()
            action("add-role")
            page.locator("#new-role").fill("doctor")
            page.locator("[data-role-value=Doctor]").click()
            action("add-role")
            expect(page.locator("[data-action=remove-role]")).to_have_count(2)
            page.locator("[name=experienceTitle0]").fill("Lead Data Engineer")
            action("add-experience")
            expect(page.locator("[name^=experienceTitle]")).to_have_count(2)
            expect(page.locator("[name=experienceTitle0]")).to_have_value("Lead Data Engineer")
            page.locator("[name=experienceTitle1]").fill("Data Analyst")
            page.locator("[name=educationQualification0]").fill("B.Com.")
            action("add-education")
            expect(page.locator("[name^=educationQualification]")).to_have_count(2)
            page.locator("[name=educationQualification1]").fill("M.Sc. Data Science")
            page.locator("[name=languageName0]").fill("English")
            action("add-language")
            expect(page.locator("[name^=languageName]")).to_have_count(2)
            page.locator("[name=languageName1]").fill("German")
            page.locator("[name=languageProficiency1]").select_option("Basic")
            page.locator("#new-skill").fill("ETL")
            action("add-skill")
            page.locator("[data-profile-tab=preferences]").click()
            page.locator("#new-interested-location").fill("remote, india")
            page.locator("[data-location-value='Remote, India']").click()
            action("add-interested-location")
            page.locator("#new-interested-location").fill("singapore")
            page.locator("[data-location-value=Singapore]").click()
            action("add-interested-location")
            expect(page.locator("[data-action=remove-interested-location]")).to_have_count(2)
            page.locator("#p-relocation").select_option("Open to international relocation")
            page.locator("#profile-form button[type=submit]").click()
            nav("chat")
            action("toggle-menu")
            action("open-profile")
            page.locator("[data-profile-tab=career]").click()
            expect(page.locator("#p-title")).to_have_value("Data Engineer")
            expect(page.locator("[data-action=remove-role]")).to_have_count(2)
            expect(page.locator("[name=experienceTitle1]")).to_have_value("Data Analyst")
            expect(page.locator("[name=educationQualification1]")).to_have_value("M.Sc. Data Science")
            expect(page.locator("[name=languageName1]")).to_have_value("German")
            page.locator("[data-profile-tab=preferences]").click()
            expect(page.locator("[data-action=remove-interested-location]")).to_have_count(2)
            expect(page.locator("#p-relocation")).to_have_value("Open to international relocation")
            nav("chat")
            page.locator("#search-query").fill("Python in Bengaluru")
            page.locator("#search-query").press("Enter")
            links = page.locator(".direct-links a")
            expect(links).to_have_count(4)
            expect(links.first).to_have_attribute("href", "https://www.naukri.com/python-developer-jobs-in-bangalore")
            page.locator(".direct-location").fill("Pune")
            expect(links.nth(1)).to_have_attribute("href", "https://wellfound.com/role/l/python-developer/pune")
            action("rerun-prompt")
            expect(links.first).to_have_attribute("href", "https://www.naukri.com/python-developer-jobs-in-bangalore")
            action("edit-prompt")
            expect(page.locator("[data-action=save-prompt-edit]")).to_be_disabled()
            page.locator(".prompt-edit-input").fill("Remote Python in Bengaluru")
            action("save-prompt-edit")
            expect(page.locator(".conversation-turn")).to_have_count(1)
            page.locator("#search-query").fill("Only hybrid ones")
            page.locator("#search-query").press("Enter")
            query = page.evaluate("getChat().turns[1].searchQuery").lower()
            expect(page.locator(".search-previews").last).to_contain_text("No matching public listings")
            expect(page.locator(".job-card")).to_have_count(1)
            assert "hybrid" in requests[-1]["filters"].lower()
            assert all(set(params)=={"role","location","filters"} for params in requests)
            assert page.evaluate("getChat().turns.every(turn=>!turn.jobs.length)")
            assert all(term in query for term in ("python", "hybrid", "bengaluru")) and "remote" not in query
            expect(page.locator(".conversation-turn")).to_have_count(2)
            action("save-job")
            page.set_viewport_size({"width": 1280, "height": 360})
            # A single saved card can fit entirely inside a desktop viewport.
            page.add_style_tag(content="body { min-height: 150vh; }")
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            assert page.evaluate("window.scrollY") > 0
            nav("saved")
            page.wait_for_function("window.scrollY === 0")
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            assert page.evaluate("window.scrollY") > 0
            page.locator(".job-title-button").click()
            page.wait_for_function("window.scrollY === 0")
            expect(page.locator(".job-detail-hero")).to_be_visible()
            page.go_back()
            expect(page.locator(".job-title-button")).to_be_visible()
            expect(page.locator(".job-detail-hero")).to_have_count(0)
            page.go_forward()
            expect(page.locator(".job-detail-hero")).to_be_visible()
            expect(page.locator(".score-card")).to_have_count(2)
            page.get_by_text("How this score was calculated").click()
            expect(page.locator(".fit-recommendation")).to_contain_text("applicable points")
            expect(page.locator(".match-card")).to_contain_text("Role title")
            page.set_viewport_size({"width": 1280, "height": 720})
            with page.expect_popup() as opened:
                action("track-listing")
            opened.value.close()
            action("external-answer")  # No
            nav("tracker")
            expect(page.locator(".status-pill")).to_have_text("Not applied")
            page.locator("[data-status-id]").select_option("Applied")
            page.locator(".table-job").click()
            with page.expect_popup() as reopened:
                action("track-listing")
            reopened.value.close()
            nav("tracker")
            expect(page.locator(".tracker-table tbody tr")).to_have_count(1)
            expect(page.locator(".status-pill")).to_have_text("Applied")
            action("delete-chat")
            action("confirm-delete-chat")
            logout()
            signup("second")
            nav("saved")
            expect(page.get_by_text("No saved jobs yet")).to_be_visible()
            nav("tracker")
            expect(page.locator("#tracker-count")).to_have_text("0")
            logout()
            page.reload()
            page.locator("#login-email").fill("first@example.org")
            page.locator("#login-password").fill("local-fixture-only")
            expect(page.locator("[name=savePassword]")).not_to_be_checked()
            page.locator("#login-form .login-submit").click()
            assert page.evaluate("window.__credentialOffers.length") == 0
            nav("tracker")
            expect(page.locator(".status-pill")).to_have_text("Applied")
            nav("saved")
            expect(page.locator(".job-card")).to_have_count(1)
            page.set_viewport_size({"width": 375, "height": 800})
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            assert not errors, errors
            check_large_save_recovery(browser, f"http://127.0.0.1:{http.server_port}")
            check_signup_confirmation(browser, f"http://127.0.0.1:{http.server_port}")
            browser.close()
            print("Browser flow passed: accounts, prompt edit, saved roles, application, history and mobile layout")
    finally:
        http.shutdown()
        http.server_close()


if __name__ == "__main__":
    main()

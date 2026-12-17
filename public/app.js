const STORAGE_KEY = 'hireloom-mvp-v1';
const AUTH_KEY = 'hireloom-local-accounts-v1';
const VOICE_LANGUAGE_KEY = 'hireloom-voice-language-v1';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const toList = (value) => String(value || '').split(',').map((part) => part.trim()).filter(Boolean);
const legacyEducationEntries = (value) => String(value||'').split(/\n|\s+·\s+|\s*\|\s*/).map((item)=>item.trim()).filter(Boolean).map((qualification)=>({qualification,institution:'',dates:'',details:''}));
const legacyLanguageEntries = (value) => String(value||'').split(/,|\n|\s+·\s+/).map((item)=>item.trim()).filter(Boolean).map((item)=>{const match=item.match(/^(.+?)\s*\((.+)\)$/);return {name:(match?.[1]||item).trim(),proficiency:(match?.[2]||'').trim()};});
const educationSummary = (entries) => (entries||[]).map((item)=>[item.qualification,item.institution,item.dates,item.details].filter(Boolean).join(' · ')).join('\n');
const languageSummary = (entries) => (entries||[]).map((item)=>item.name+(item.proficiency?` (${item.proficiency})`:'' )).join(', ');
const roleGroups={
  'Technology and digital':['Software Engineer','Frontend Engineer','Backend Engineer','Full Stack Engineer','Mobile App Developer','DevOps Engineer','Cloud Engineer','Data Engineer','Data Analyst','Analytics Engineer','Data Scientist','Machine Learning Engineer','AI Engineer','Cybersecurity Analyst','IT Support Specialist','Systems Administrator','Network Engineer','Solutions Architect','UI/UX Designer','Product Manager','Quality Assurance Engineer','Technical Lead','Engineering Manager'],
  'Business and operations':['Business Analyst','Project Manager','Program Manager','Operations Manager','Strategy Consultant','Management Consultant','Administrative Assistant','Executive Assistant','Office Manager','Procurement Specialist','Facilities Manager','Customer Success Manager','Customer Service Representative'],
  'Finance, banking and insurance':['Accountant','Finance Analyst','Financial Advisor','Investment Analyst','Banking Relationship Manager','Credit Analyst','Risk Analyst','Auditor','Tax Consultant','Treasury Manager','Actuary','Insurance Underwriter','Claims Specialist','Compliance Officer'],
  'Sales, marketing and communications':['Sales Representative','Sales Manager','Business Development Manager','Account Manager','Marketing Manager','Digital Marketing Specialist','Brand Manager','Market Research Analyst','Public Relations Specialist','Communications Manager','Content Writer','Copywriter','Social Media Manager','Graphic Designer'],
  'Human resources and recruitment':['Human Resources Manager','HR Business Partner','Recruiter','Talent Acquisition Specialist','Learning and Development Specialist','Compensation and Benefits Analyst','Employee Relations Specialist'],
  'Healthcare and life sciences':['Doctor','Nurse','Dentist','Pharmacist','Physiotherapist','Psychologist','Medical Laboratory Technician','Radiology Technician','Healthcare Administrator','Clinical Research Associate','Biotechnologist','Biomedical Engineer','Public Health Specialist','Nutritionist'],
  'Education and training':['Teacher','School Principal','Lecturer','Professor','Academic Researcher','Instructional Designer','Education Counsellor','Corporate Trainer','Librarian','Special Education Teacher'],
  'Engineering, manufacturing and energy':['Mechanical Engineer','Electrical Engineer','Civil Engineer','Chemical Engineer','Electronics Engineer','Industrial Engineer','Production Engineer','Manufacturing Manager','Plant Manager','Quality Control Inspector','Maintenance Engineer','Automotive Engineer','Renewable Energy Engineer','Oil and Gas Engineer'],
  'Construction, architecture and property':['Architect','Interior Designer','Construction Manager','Site Engineer','Quantity Surveyor','Urban Planner','Real Estate Agent','Property Manager','Building Inspector','Surveyor'],
  'Legal and public service':['Lawyer','Legal Counsel','Paralegal','Legal Assistant','Policy Analyst','Civil Service Officer','Government Relations Specialist','Social Worker','Community Development Officer','Police Officer','Firefighter'],
  'Retail, hospitality and travel':['Retail Store Manager','Retail Sales Associate','Merchandiser','Hotel Manager','Restaurant Manager','Chef','Food and Beverage Manager','Travel Consultant','Tourism Manager','Event Manager','Flight Attendant','Pilot','Ground Operations Officer'],
  'Supply chain, logistics and transport':['Supply Chain Analyst','Supply Chain Manager','Logistics Coordinator','Warehouse Manager','Inventory Controller','Import Export Specialist','Fleet Manager','Delivery Driver','Commercial Driver','Shipping Coordinator'],
  'Media, arts and entertainment':['Journalist','Editor','Photographer','Videographer','Film Producer','Animator','Music Producer','Actor','Fashion Designer','Art Director','Creative Director'],
  'Science, environment and agriculture':['Research Scientist','Laboratory Technician','Chemist','Microbiologist','Environmental Scientist','Geologist','Agricultural Scientist','Agronomist','Veterinarian','Farm Manager','Sustainability Specialist'],
  'Skilled trades and services':['Electrician','Plumber','Carpenter','Welder','Machinist','HVAC Technician','Automotive Technician','Beauty Therapist','Fitness Trainer','Security Officer']
};
const roleOptions=Object.values(roleGroups).flat();
const locationOptions=['Bengaluru, India','Mumbai, India','Delhi NCR, India','Hyderabad, India','Pune, India','Chennai, India','Kolkata, India','Ahmedabad, India','Jaipur, India','Kochi, India','Chandigarh, India','Lucknow, India','Indore, India','Bhubaneswar, India','Coimbatore, India','Goa, India','India','Singapore','Dubai, United Arab Emirates','Abu Dhabi, United Arab Emirates','Riyadh, Saudi Arabia','Doha, Qatar','London, United Kingdom','Manchester, United Kingdom','Dublin, Ireland','Berlin, Germany','Munich, Germany','Amsterdam, Netherlands','Paris, France','Zurich, Switzerland','Stockholm, Sweden','Warsaw, Poland','Toronto, Canada','Vancouver, Canada','New York, United States','San Francisco, United States','Seattle, United States','Austin, United States','Chicago, United States','Boston, United States','Sydney, Australia','Melbourne, Australia','Auckland, New Zealand','Tokyo, Japan','Seoul, South Korea','Hong Kong','Kuala Lumpur, Malaysia','Bangkok, Thailand','Jakarta, Indonesia','Manila, Philippines','Cape Town, South Africa','Johannesburg, South Africa','Nairobi, Kenya','Remote, India','Remote, Asia-Pacific','Remote, Europe','Remote, Americas','Remote worldwide'];
const relocationOptions=['Not open to relocation','Open to relocation within India','Open to international relocation','Open to relocation anywhere','Open to selected locations','Discuss for the right opportunity'];
function selectOptions(options,current,placeholder='Select an option') { const values=current&&!options.includes(current)?[current,...options]:options;return `<option value="">${placeholder}</option>`+values.map((value)=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(value)}</option>`).join(''); }
function roleSearchField(id,name,value='',excluded=[]) { return `<div class="role-search"><input id="${id}" ${name?`name="${name}"`:''} value="${esc(value)}" data-role-search data-excluded="${esc(excluded.join('|'))}" placeholder="Search roles across industries" autocomplete="off" aria-autocomplete="list" aria-expanded="false" /><div class="role-suggestions hidden" role="listbox"></div></div>`; }
function locationSearchField(id,name,value='',excluded=[],currentOnly=false) { return `<div class="role-search"><input id="${id}" ${name?`name="${name}"`:''} value="${esc(value)}" data-location-search data-current-only="${currentOnly}" data-excluded="${esc(excluded.join('|'))}" placeholder="Search city or country" autocomplete="off" aria-autocomplete="list" aria-expanded="false" /><div class="role-suggestions hidden" role="listbox"></div></div>`; }
function cvDownloadName(name) {
  const safe=String(name||'Candidate').replace(/[<>:"/\\|?*\u0000-\u001f]/g,' ').trim().replace(/\s+/g,'_').replace(/_+/g,'_').slice(0,80);
  return `${safe||'Candidate'}_CV.pdf`;
}
const cloud = window.HireloomCloud || { enabled: false };

const jobs = [
  { id:'python', title:'Senior Python Developer', company:'Northstar Labs', location:'Bengaluru, India', mode:'Remote', eligible:['India','Singapore','United Kingdom'], languages:['English'], source:'Native', route:'Apply on Hireloom', posted:'2 days ago', years:'3+ years', match:86, skills:['Python','SQL','REST APIs','AWS'], description:'Build reliable Python services and data integrations with a distributed product team. Work from India with a remote-first group across Asia and Europe.', highlights:['Own backend services and API integrations','Partner with product and data teams','Improve observability and deployment workflows'], reason:'Your Python and SQL background maps closely to the core stack. The role is remote from India and uses English day to day.' },
  { id:'backend', title:'Backend Engineer (Python)', company:'Juniper Systems', location:'Pune, India', mode:'Hybrid', eligible:['India'], languages:['English'], source:'Native', route:'Apply on Hireloom', posted:'4 days ago', years:'2+ years', match:81, skills:['Python','SQL','Docker','APIs'], description:'Join a small platform team building services for a growing marketplace. The team meets in Pune twice a week.', highlights:['Ship Python backend features','Work with Docker based services','Collaborate with product and design'], reason:'Strong overlap in Python and SQL with a good match to your experience. Hybrid work is available in Pune.' },
  { id:'platform', title:'Data Platform Engineer', company:'Mosaic Cloud', location:'Remote (India, Singapore, UK)', mode:'Remote', eligible:['India','Singapore','United Kingdom','Australia'], languages:['English'], source:'External', route:'Assisted apply', posted:'1 week ago', years:'3+ years', match:78, skills:['Python','SQL','Airflow','AWS'], description:'Help operate the data platform behind a suite of B2B products. This remote role is open to candidates based in India, Singapore, the UK and Australia.', highlights:['Maintain batch and streaming pipelines','Improve data quality checks','Work with analytics and engineering'], reason:'Your Python and SQL experience fits the platform work. Airflow is a gap to review, and India is an eligible remote location.' },
  { id:'analytics', title:'Analytics Engineer', company:'Kindred Market', location:'London, United Kingdom', mode:'Hybrid', eligible:['United Kingdom'], languages:['English'], source:'External', route:'Assisted apply', posted:'1 week ago', years:'2+ years', match:76, skills:['SQL','dbt','Python','Looker'], description:'Turn product and operations data into dependable models and dashboards. London based with a flexible hybrid schedule.', highlights:['Develop analytics models in SQL','Partner on metric definitions','Maintain reporting dashboards'], reason:'Your SQL and Python skills cover important parts of the role. dbt and Looker are listed as gaps.' },
  { id:'data-python', title:'Python Data Developer', company:'Orbit Commerce', location:'Remote (India)', mode:'Remote', eligible:['India'], languages:['English'], source:'Native', route:'Apply on Hireloom', posted:'2 weeks ago', years:'2+ years', match:74, skills:['Python','SQL','ETL','Data pipelines'], description:'Create and maintain data utilities for a commerce analytics team. Remote within India with asynchronous collaboration.', highlights:['Write maintainable Python jobs','Improve existing data pipelines','Document and monitor data quality'], reason:'Your Python and SQL experience aligns well with the core requirements. The role is remote within India.' },
  { id:'ml-pipeline', title:'ML Pipeline Engineer', company:'Sonder AI', location:'Singapore', mode:'Onsite', eligible:['Singapore'], languages:['English'], source:'External', route:'Assisted apply', posted:'2 weeks ago', years:'3+ years', match:69, skills:['Python','Machine learning','Kubernetes','MLflow'], description:'Build repeatable pipelines for model training and deployment. The team works from its Singapore office.', highlights:['Build Python model pipelines','Support model deployment','Partner with applied research'], reason:'Python experience is relevant, while MLflow and Kubernetes are gaps. This position is onsite in Singapore.' },
  { id:'data-analyst', title:'Product Data Analyst', company:'Common Ground', location:'Toronto, Canada', mode:'Hybrid', eligible:['Canada'], languages:['English'], source:'Native', route:'Apply on Hireloom', posted:'3 days ago', years:'2+ years', match:73, skills:['SQL','Product analytics','Tableau','Python'], description:'Help product teams understand activation and retention through trusted analysis. Toronto office with two shared days a week.', highlights:['Explore product usage patterns','Build clear analyses for decision makers','Maintain self-serve dashboards'], reason:'Your SQL and Python foundation transfers well. Product analytics and Tableau experience would strengthen the fit.' },
  { id:'junior-ml', title:'Junior Machine Learning Analyst', company:'Linden Research', location:'Remote (Worldwide)', mode:'Remote', eligible:['Worldwide'], languages:['English'], source:'External', route:'Assisted apply', posted:'5 days ago', years:'1+ years', match:71, skills:['Python','Machine learning','SQL','Jupyter'], description:'Support experimentation and data preparation for a small applied machine learning group. Remote and open to candidates worldwide.', highlights:['Prepare datasets for model experiments','Analyze results with Python','Share findings with the team'], reason:'Python and SQL are a useful base for this early-career role. Machine learning experience is a gap to review.' }
];

const defaultProfile = () => ({
  name:'Arjun Mehta', email:'arjun@example.com', phone:'+91 98765 43210', location:'Bengaluru, India', gender:'', dob:'',
  title:'Data Engineer', summary:'Data engineer with three years of experience building reporting pipelines.',
  education:'B.Tech, Computer Science · 2021–2025', educationEntries:[{qualification:'B.Tech, Computer Science',institution:'',dates:'2021–2025',details:''}], experience:[{ title:'Data Engineer', company:'Company A', dates:'2023 to now', detail:'Built Python jobs and SQL reporting pipelines.' }],
  skills:['Python','SQL','Data pipelines'], achievements:[], certifications:[], roles:['Data Engineer','Analytics Engineer'], interestedLocation:'India | Remote worldwide', interestedLocations:['India','Remote worldwide'],
  workModes:['Remote','Hybrid'], scope:'Both', languages:'English (Fluent), Hindi (Fluent)', languageEntries:[{name:'English',proficiency:'Fluent'},{name:'Hindi',proficiency:'Fluent'}], relocation:'Open to relocation to English-speaking and India-friendly countries',
  salary:'INR 18,00,000 / year', currentSalary:'INR 14,00,000 / year', cvName:'Arjun_Mehta_CV.pdf', cvStatus:'Profile confirmed · demo CV',
  answers:{}, cvVersion:1
});

function makeSearchTurn(query,id=`turn-${crypto.randomUUID()}`) {
  return {id,query,status:'unloaded',response:'',jobs:[],sources:[],totalResults:0,resultsCaptured:false,createdAt:new Date().toISOString()};
}

function initialState() {
  const profile = defaultProfile();
  return {
    profile,
    chats:[
      { id:'seed-remote', title:'Remote Python jobs', date:'Today', query:'Remote Python jobs, English, 2+ years experience', hasSearch:true, turns:[makeSearchTurn('Remote Python jobs, English, 2+ years experience','seed-remote-turn-1')] },
      { id:'seed-analyst', title:'Data analyst, hybrid, Bengaluru', date:'Yesterday', query:'Data analyst, hybrid, Bengaluru', hasSearch:true, turns:[makeSearchTurn('Data analyst, hybrid, Bengaluru','seed-analyst-turn-1')] },
      { id:'seed-ml', title:'Junior ML roles, English speaking', date:'Last week', query:'Junior ML roles, English speaking', hasSearch:true, turns:[makeSearchTurn('Junior ML roles, English speaking','seed-ml-turn-1')] }
    ],
    activeChatId:'seed-remote', view:'login', selectedJobId:null, profileTab:'about', settingsTab:'account', trackerFilter:'All',
    applications:[], savedJobs:[], pinnedJobs:[], cvVersions:[], settings:{},
    tailoringJobId:null, tailoredEdits:null, sidebarOpen:false, loggedOut:true
  };
}

let workspaceKey = null;
let workspaceUserId = null;
function localWorkspaceKey(email) { return STORAGE_KEY + ':local:' + normalizeEmail(email); }
function newWorkspace(name, email) {
  const workspace=initialState();
  workspace.profile=emptyProfile(name,email);
  workspace.chats=[{id:crypto.randomUUID(),title:'New search',date:'Today',query:'',hasSearch:false,turns:[]}];
  workspace.activeChatId=workspace.chats[0].id;
  return workspace;
}
function emptyProfile(name,email) {
  return {
    ...defaultProfile(), name, email, phone:'', title:'', summary:'', education:'', educationEntries:[], languageEntries:[], experience:[],
    skills:[], roles:[], location:'', interestedLocation:'', interestedLocations:[], languages:'', workModes:[], relocation:'',
    salary:'', currentSalary:'', cvName:'', cvStatus:''
  };
}
function loadLocalWorkspace(account) {
  workspaceKey = localWorkspaceKey(account.email);
  const saved = localStorage.getItem(workspaceKey);
  if (saved) return normalizeState(JSON.parse(saved));
  const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (authData.accounts.length === 1 && normalizeEmail(legacy?.profile?.email) === account.email) {
    return normalizeState(legacy);
  }
  return newWorkspace(account.name, account.email);
}
function normalizeState(parsed) {
    if (!parsed || !parsed.profile || !Array.isArray(parsed.chats)) throw Error('Invalid workspace');
    const chats=parsed.chats.map((stored)=>{
      let chat=stored.id==='seed-remote'&&stored.query==='Remote Python jobs in Germany, English, 2+ years experience'?{...stored,title:'Remote Python jobs',query:'Remote Python jobs, English, 2+ years experience'}:stored;
      if(chat.id==='seed-analyst'&&chat.query==='Data analyst, hybrid, Berlin'&&Array.isArray(chat.turns)&&chat.turns.length<=1)chat={...chat,title:'Data analyst, hybrid, Bengaluru',query:'Data analyst, hybrid, Bengaluru',turns:chat.turns.map((turn)=>({...turn,query:'Data analyst, hybrid, Bengaluru',jobs:[],resultsCaptured:false,status:'unloaded'}))};
      const turns=Array.isArray(chat.turns)&&chat.turns.length?chat.turns.map((turn,index)=>({...makeSearchTurn(turn.query||'',turn.id||`${chat.id}-turn-${index+1}`),...turn,status:turn.resultsCaptured?(turn.status==='error'?'error':'ready'):'unloaded',jobs:Array.isArray(turn.jobs)?turn.jobs:[],sources:Array.isArray(turn.sources)?turn.sources:[]})):(chat.hasSearch&&chat.query?[makeSearchTurn(chat.query,`${chat.id}-turn-1`)]:[]);
      const latest=turns[turns.length-1];
      return {...chat,turns,query:latest?.query||chat.query||'',hasSearch:turns.length>0};
    });
    const fresh=defaultProfile(), oldSample={interestedLocation:'Berlin, Munich, Remote in Germany',languages:'English (Fluent), German (Intermediate)',relocation:'Open to relocation within Germany',salary:'70,000 EUR / year',currentSalary:'60,000 EUR / year'};
    const profile={ ...emptyProfile('', ''), ...parsed.profile };
    for(const [text,entries] of [['education','educationEntries'],['languages','languageEntries']]){
      if(parsed.profile[text]==='' && JSON.stringify(profile[entries])===JSON.stringify(fresh[entries])) profile[entries]=[];
    }
    for(const [key,value] of Object.entries(oldSample)) if(parsed.profile[key]===value) profile[key]=fresh[key];
    profile.educationEntries=Array.isArray(parsed.profile.educationEntries)?profile.educationEntries:legacyEducationEntries(profile.education);
    profile.languageEntries=Array.isArray(parsed.profile.languageEntries)?profile.languageEntries:legacyLanguageEntries(profile.languages);
    profile.interestedLocations=Array.isArray(parsed.profile.interestedLocations)?parsed.profile.interestedLocations:splitLocationTerms(profile.interestedLocation);
    profile.interestedLocation=profile.interestedLocations.join(' | ');
    return { ...initialState(), ...parsed, chats, view:'login', loggedOut:true, profile, settings:{} };
}
let state = initialState();
let session=false;
let pendingCvFile=null;
let cvRequest=0;
let pendingConsentFile=null;
function loadAuth() {
  try {
    const value=JSON.parse(localStorage.getItem(AUTH_KEY));
    return value&&Array.isArray(value.accounts)?value:{accounts:[],lastEmail:''};
  } catch { return {accounts:[],lastEmail:''}; }
}
let authData=loadAuth(), authMode='login', authMessage='', authDraft={name:'',email:''};
let pendingDeleteChatId=null;
let editingPromptTurnId=null;
let lastRenderedRoute=null;
const voiceLanguageOptions=[
  ['en-IN','English (India)'],['en-GB','English (UK)'],['en-US','English (US)'],
  ['de-DE','German (Germany)'],['hi-IN','Hindi (India)'],['en-IN-mixed','English + Hindi (best effort)']
];
let voiceLanguage=(()=>{try{return voiceLanguageOptions.some(([value])=>value===localStorage.getItem(VOICE_LANGUAGE_KEY))?localStorage.getItem(VOICE_LANGUAGE_KEY):'en-IN';}catch{return 'en-IN';}})();
let voiceState={status:'idle',recognition:null,transcript:'',interim:'',message:'',queryDraft:'',lowConfidence:false};

function saveAuth() { localStorage.setItem(AUTH_KEY,JSON.stringify(authData)); }
function normalizeEmail(value) { return String(value||'').trim().toLowerCase(); }
function toHex(bytes) { return [...new Uint8Array(bytes)].map(value=>value.toString(16).padStart(2,'0')).join(''); }
function fromHex(value) { return new Uint8Array(String(value).match(/.{2}/g).map(pair=>parseInt(pair,16))); }
async function passwordHash(password,salt,iterations=210000) {
  if(!globalThis.crypto?.subtle)throw new Error('Password setup needs a secure HTTPS connection or the local Hireloom server.');
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,256);
  return toHex(bits);
}
function sameHash(a,b) {
  if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;
  let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}

function persist() {
  if (!session) return;
  if (workspaceKey) {
    try { localStorage.setItem(workspaceKey, JSON.stringify(state)); }
    catch { toast('Browser storage is full or unavailable. Export your workspace to keep a copy.', 'error'); }
  }
  if (cloud.enabled && workspaceUserId) cloud.queuePush(syncSnapshot, workspaceUserId);
}
function getChat() { return state.chats.find((chat) => chat.id === state.activeChatId) || state.chats[0]; }
let searchPreviews=new WeakMap();
function getJob(id) { return jobs.find((job) => job.id === id) || state.chats.flatMap((chat)=>chat.turns||[]).flatMap(turn=>[...(searchPreviews.get(turn)?.jobs||[]),...(turn.jobs||[])]).find((job)=>job.id===id) || state.pinnedJobs.find(job=>job.id===id); }
function normalizeSkill(skill) {
  const aliases = { js:'JavaScript', javascript:'JavaScript', 'data pipelines':'Data pipelines', 'rest apis':'REST APIs', api:'APIs', 'machine learning':'Machine learning', ml:'Machine learning', 'product analytics':'Product analytics' };
  return aliases[String(skill).trim().toLowerCase()] || String(skill).trim();
}
function matchingSkills(job) {
  const mine = state.profile.skills.map((skill) => normalizeSkill(skill).toLowerCase());
  return job.skills.filter((skill) => mine.includes(normalizeSkill(skill).toLowerCase()));
}
function missingSkills(job) { const matched = matchingSkills(job); return job.skills.filter((skill) => !matched.includes(skill)); }
const locationAliases = [
  ['United States',['united states','usa','us','new york','san francisco','los angeles','seattle','austin','boston','chicago','denver','atlanta','portland']],['United Kingdom',['united kingdom','uk','britain','england','london','manchester','edinburgh','birmingham','bristol','glasgow']],
  ['Germany',['germany','berlin','munich','münchen','hamburg','frankfurt','cologne','köln','stuttgart','dusseldorf','düsseldorf']],
  ['India',['india','bengaluru','bangalore','mumbai','delhi','new delhi','hyderabad','chennai','pune','kolkata','ahmedabad','jaipur','indore','kochi','noida','gurgaon','gurugram','lucknow','chandigarh','coimbatore']],
  ['Canada',['canada','toronto','vancouver','montreal','ottawa','calgary']],['Australia',['australia','sydney','melbourne','brisbane','perth']],
  ['Netherlands',['netherlands','amsterdam','rotterdam','utrecht']],['France',['france','paris','lyon','marseille']],
  ['Spain',['spain','madrid','barcelona','valencia']],['Ireland',['ireland','dublin']],['Italy',['italy','rome','milan']],
  ['Singapore',['singapore']],['Sweden',['sweden','stockholm']],['Denmark',['denmark','copenhagen']],
  ['Norway',['norway','oslo']],['Poland',['poland','warsaw','krakow']],['Portugal',['portugal','lisbon','porto']],
  ['Belgium',['belgium','brussels']],['Austria',['austria','vienna']],['Switzerland',['switzerland','zurich','geneva']],
  ['United Arab Emirates',['united arab emirates','uae','dubai','abu dhabi']],['Argentina',['argentina','buenos aires']],['Brazil',['brazil','sao paulo','são paulo','rio de janeiro']],
  ['Bangladesh',['bangladesh','dhaka']],['Bahrain',['bahrain','manama']],['Bulgaria',['bulgaria','sofia']],['China',['china','beijing','shanghai','shenzhen','guangzhou']],
  ['Colombia',['colombia','bogota','bogotá','medellin']],['Costa Rica',['costa rica','san jose','san josé']],['Czechia',['czechia','czech republic','prague']],
  ['Egypt',['egypt','cairo']],['Finland',['finland','helsinki']],['Ghana',['ghana','accra']],['Greece',['greece','athens']],['Hong Kong',['hong kong']],
  ['Hungary',['hungary','budapest']],['Indonesia',['indonesia','jakarta']],['Israel',['israel','tel aviv','jerusalem']],['Japan',['japan','tokyo','osaka','kyoto']],
  ['Kenya',['kenya','nairobi']],['South Korea',['south korea','korea','seoul']],['Kuwait',['kuwait','kuwait city']],['Sri Lanka',['sri lanka','colombo']],
  ['Lithuania',['lithuania','vilnius']],['Luxembourg',['luxembourg','luxembourg city']],['Latvia',['latvia','riga']],['Morocco',['morocco','casablanca','rabat']],
  ['Mexico',['mexico','mexico city','guadalajara']],['Malaysia',['malaysia','kuala lumpur']],['Nigeria',['nigeria','lagos','abuja']],['Nepal',['nepal','kathmandu']],
  ['New Zealand',['new zealand','auckland','wellington']],['Oman',['oman','muscat']],['Peru',['peru','lima']],['Philippines',['philippines','manila']],
  ['Pakistan',['pakistan','karachi','lahore','islamabad']],['Qatar',['qatar','doha']],['Romania',['romania','bucharest']],['Russia',['russia','moscow']],
  ['Saudi Arabia',['saudi arabia','riyadh','jeddah']],['South Africa',['south africa','cape town','johannesburg','durban']],['Slovenia',['slovenia','ljubljana']],
  ['Slovakia',['slovakia','bratislava']],['Thailand',['thailand','bangkok']],['Tunisia',['tunisia','tunis']],['Türkiye',['türkiye','turkey','istanbul','ankara']],
  ['Taiwan',['taiwan','taipei']],['Ukraine',['ukraine','kyiv','kiev']],['Chile',['chile','santiago']],['Ecuador',['ecuador','quito']],['Estonia',['estonia','tallinn']],
  ['Croatia',['croatia','zagreb']],['Iceland',['iceland','reykjavik']],['Iraq',['iraq','baghdad']],['Uruguay',['uruguay','montevideo']],
  ['Venezuela',['venezuela','caracas']],['Vietnam',['vietnam','hanoi','ho chi minh city','saigon']],['Zambia',['zambia','lusaka']],['Zimbabwe',['zimbabwe','harare']],
  ['European Union',['european union','eu']],['Europe',['europe']],['Worldwide',['worldwide','anywhere','global']]
];
const countryTermAliases={'united states':['usa','us'],'united kingdom':['uk','britain','england'],'european union':['eu']};
const locationNoiseWords = /\b(?:remote|hybrid|onsite|on-site|in-office|jobs?|roles?|positions?|work|opportunities|opening|openings|for|with|that|paying|salary|experience|years?|yrs?)\b/i;
function cleanLocationTerm(value) {
  return String(value||'').replace(/^\s*(?:remote\s+)?(?:in|near|around)\s+/i,'').replace(/^remote\s+/i,'').trim().replace(/[.!?]+$/,'');
}
function splitLocationTerms(value) {
  return String(value||'').split(/[,;|/]|\s+(?:or|and)\s+/i).map(cleanLocationTerm).filter(Boolean);
}
function queryLocationTerms(query) {
  const locationQuery = String(query).replace(/\bus\b/g, (word, offset, input) => /\b(?:in|near|across|within|the)\s+$/i.test(input.slice(0,offset)) ? word : ' ').replace(/\bglobal\b(?!\s*(?:$|jobs?\b|roles?\b|remote\b))/gi,' ');
  const searchable=' '+normalizedLocation(locationQuery)+' ';
  const recognized=locationAliases.flatMap(([,aliases])=>aliases.filter(alias=>searchable.includes(` ${normalizedLocation(alias)} `)));
  const match=String(query||'').match(/\b(?:in|near|around|based\s+in|located\s+in)\s+(.+?)(?=\s+\b(?:remote|hybrid|onsite|on-site|english|german|french|spanish|hindi|junior|senior|for|with|jobs?|roles?|positions?|experience|years?)\b|[,;.!?]|$)/i);
  let explicit=[];
  if(match){const candidate=cleanLocationTerm(match[1]);const refersToProfile=/^(?:me|here|my\s+(?:current\s+)?location|my\s+area|where\s+i\s+am)$/i.test(candidate);if(candidate&&!refersToProfile&&!locationNoiseWords.test(candidate)&&!/\b(?:software|data|product|backend|front[- ]?end|engineering|analytics|design|marketing|finance|machine learning|ai|cybersecurity|developer|engineer|analyst)\b/i.test(candidate))explicit=splitLocationTerms(candidate);}
  return [...new Set([...explicit,...recognized])];
}
function profileLocationTerms() {
  const preferred=(state.profile.interestedLocations||[]).flatMap(splitLocationTerms);
  const current=splitLocationTerms(state.profile.location||'');
  return [...new Set([...preferred,...current])];
}
// Where Hireloom looks when a search names no place: India, the main English-speaking countries and
// countries with close ties to India. Keep in sync with DEFAULT_MARKETS in server.py.
const DEFAULT_MARKETS=['India','United States','United Kingdom','Canada','Australia','New Zealand','Ireland','Singapore','South Africa','United Arab Emirates','Saudi Arabia','Qatar','Oman','Kuwait','Bahrain','Germany','France','Netherlands','Japan','Malaysia','Sri Lanka','Nepal'];
function effectiveLocationTerms(query) {
  return queryLocationTerms(query).length?queryLocationTerms(query):profileLocationTerms();
}
function jobCountry(job) {
  const place=` ${normalizedLocation(job.location)} `;
  const hits=locationAliases.filter(([name])=>!['Worldwide','European Union','Europe'].includes(name)).map(([name,aliases])=>[name,Math.min(...[name,...aliases].map((alias)=>{const at=place.indexOf(` ${normalizedLocation(alias)} `);return at<0?Infinity:at;}))]).filter(([,at])=>at!==Infinity).sort((a,b)=>a[1]-b[1]);
  const named=hits[0];
  return named?named[0]:((job.eligible||[]).find((item)=>locationAliases.some(([name])=>name===item&&!['Worldwide','European Union','Europe'].includes(name)))||'your country');
}
function normalizedLocation(value) { return String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(); }
const citySynonyms=[['bangalore','bengaluru'],['gurgaon','gurugram'],['mumbai','bombay'],['chennai','madras'],['kolkata','calcutta'],['delhi','new delhi']];
function locationMatches(job, terms) {
  if(!terms?.length)return true;
  const location=normalizedLocation(job.location), eligible=(job.eligible||[]).map(normalizedLocation);
  const contains=(text,term)=>Boolean(text&&term&&` ${text} `.includes(` ${term} `));
  return terms.some((term)=>{
    const wanted=normalizedLocation(term);
    if(!wanted)return false;
    if(job.mode==='Remote'&&eligible.includes('worldwide'))return true;
    const variants=citySynonyms.find((group)=>group.includes(wanted))||[wanted];
    if(variants.some((name)=>contains(location,name)||eligible.some((item)=>contains(item,name))))return true;
    const country=locationAliases.find(([,aliases])=>aliases.some((alias)=>normalizedLocation(alias)===wanted))?.[0];
    if(!country)return false;
    const normalizedCountry=normalizedLocation(country);
    const isCountryTerm=wanted===normalizedCountry||(countryTermAliases[normalizedCountry]||[]).some((alias)=>normalizedLocation(alias)===wanted);
    const europeCountries=['germany','netherlands','france','spain','italy','ireland','sweden','denmark','norway','poland','portugal','belgium','austria'];
    return eligible.some((item)=>{
      if(item==='worldwide'&&job.mode==='Remote')return true;
      if(item===normalizedCountry&&(isCountryTerm||job.mode==='Remote'))return true;
      if(isCountryTerm&&(normalizedCountry==='european union'||normalizedCountry==='europe')&&item===normalizedCountry)return true;
      if(!isCountryTerm&&job.mode!=='Remote')return false;
      return (item==='europe'&&europeCountries.includes(normalizedCountry))||(item==='european union'&&europeCountries.includes(normalizedCountry));
    });
  });
}
function profileAllowsJob(job, locationTerms) {
  const p=state.profile;
  if(workModePenalty(p.workModes,job.mode)<0)return false;
  if(!locationMatches(job,locationTerms))return false;
  const languages=(String(p.languages||'').match(/English|German|French|Spanish|Hindi|Italian|Dutch/gi)||[]).map((value)=>value.toLowerCase());
  if(languages.length && job.languages?.length && !job.languages.some((language)=>languages.includes(language.toLowerCase())))return false;
  return true;
}
function matchScore(job) {
  return jdMatch(job,state.profile).score;
}
const {atsScoreForProfile,workModePenalty,jdMatch}=window.HireloomScoring;
function atsScore() { return atsScoreForProfile(state.profile); }
function tokensForSearch(query) { return String(query).toLowerCase().replace(/\b\d+\+?\s*(years?|yrs?)\b/g,' ').match(/[a-z][a-z0-9+#.-]*/g) || []; }
function snapshotJob(job) {
  return {...job,fitScore:matchScore(job),description:String(job.description||'').slice(0,900),highlights:(job.highlights||[]).slice(0,3).map((value)=>String(value).slice(0,220)),skills:job.skills||[]};
}
function latestTurn(chat=getChat()) { return chat?.turns?.[chat.turns.length-1]||null; }
function latestQuery() { return getChat()?.query || ''; }
function formatDate(iso) { try { return new Date(iso).toLocaleDateString(undefined,{day:'numeric',month:'short'}); } catch { return iso; } }
function initials(name) { return String(name || 'You').trim().split(/\s+/).slice(0,2).map((part) => part[0]).join('').toUpperCase() || 'Y'; }
function updateShell() {
  const p = state.profile;
  $('#sidebar-name').textContent = p.name || 'Your profile';
  $('#sidebar-avatar').textContent = initials(p.name);
  $('#menu-name').textContent = p.name || 'Your profile';
  $('#menu-email').textContent = p.email || 'No email added';
  $('#avatar-menu-button').textContent = initials(p.name);
  $('#tracker-count').textContent = state.applications.length;
  $$('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.nav === (['tracker','saved'].includes(state.view) ? state.view : 'chat')));
  $('#account-menu').classList.add('hidden');
  $$('.chat-item').forEach((button) => button.classList.toggle('active', button.dataset.chatId === state.activeChatId));
  $('#chat-list').innerHTML = state.chats.map((chat) => `<div class="chat-row"><button class="chat-item ${chat.id === state.activeChatId ? 'active' : ''}" data-chat-id="${esc(chat.id)}" title="${esc(chat.title)}">${esc(chat.title)}<small>${esc(chat.date || 'Today')}</small></button><button class="chat-delete-button" data-action="delete-chat" data-id="${esc(chat.id)}" aria-label="Delete chat: ${esc(chat.title)}" title="Delete chat">×</button></div>`).join('');
  $('#sidebar').classList.toggle('open', state.sidebarOpen);
}
function currentRouteKey() {
  if(state.view==='login')return `login:${authMode}`;
  if(state.view==='chat')return `chat:${state.activeChatId}`;
  if(state.view==='job')return `job:${state.selectedJobId||''}`;
  if(state.view==='profile')return `profile:${state.profileTab}`;
  if(state.view==='tailor')return `tailor:${state.tailoringJobId||''}`;
  if(state.view==='settings')return `settings:${state.settingsTab}`;
  return state.view;
}
let historySession=null;
let restoringRoute=false;
function syncBrowserHistory() {
  const history=window.history;
  if(!history)return;
  const signedIn=session&&state.view!=='login';
  const startingSession=signedIn&&!historySession;
  if(startingSession)historySession=crypto.randomUUID();
  if(!signedIn)historySession=null;
  const route={
    key:currentRouteKey(), session:historySession, view:state.view,
    activeChatId:state.activeChatId, selectedJobId:state.selectedJobId,
    tailoringJobId:state.tailoringJobId, profileTab:state.profileTab, settingsTab:state.settingsTab,
  };
  if(history.state?.hireloom?.key===route.key&&history.state.hireloom.session===route.session)return;
  if(restoringRoute||startingSession||!signedIn||!history.state?.hireloom) {
    history.replaceState({hireloom:route},'');
  }else{
    history.pushState({hireloom:route},'');
  }
}
function render() {
  const route=currentRouteKey();
  const routeChanged=route!==lastRenderedRoute;
  lastRenderedRoute=route;
  updateShell();
  const loggedOut=state.view==='login';
  $('.app-shell').classList.toggle('logged-out',loggedOut);
  const content=$('#content');
  const sameChat=state.view==='chat' && content.dataset.chat===state.activeChatId;
  const draft=sameChat && $('#search-query');
  const edit=sameChat && $('.prompt-edit-input');
  const editor=edit && editingPromptTurnId===edit.closest('[data-turn-id]')?.dataset.turnId
    ? {value:edit.value,focused:document.activeElement===edit,start:edit.selectionStart,end:edit.selectionEnd} : null;
  const keepDraft=draft && draft.value && voiceState.status==='idle' && !voiceState.queryDraft;
  const text=keepDraft ? draft.value : '';
  const focused=keepDraft && document.activeElement===draft;
  const cursor=focused ? [draft.selectionStart,draft.selectionEnd] : null;
  content.dataset.chat=state.view==='chat' ? state.activeChatId : '';
  content.innerHTML=renderView();attachViewEvents();
  const verifiedEmail=$('#p-email');
  if(verifiedEmail){verifiedEmail.readOnly=true;verifiedEmail.removeAttribute('name');verifiedEmail.setAttribute('aria-readonly','true');verifiedEmail.nextElementSibling.textContent='Managed by your Hireloom account';}
  const nextEdit=editor && $('.prompt-edit-input');
  if(nextEdit){
    nextEdit.value=editor.value;
    nextEdit.dispatchEvent(new Event('input',{bubbles:true}));
    if(editor.focused){nextEdit.focus();nextEdit.setSelectionRange(editor.start,editor.end);}
  }
  const next=$('#search-query');
  if(text && next){next.value=text;if(focused){next.focus();next.setSelectionRange(...cursor);}}
  syncBrowserHistory();
  if(routeChanged)requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}));
}

function renderView() {
  switch (state.view) {
    case 'chat': return renderChat();
    case 'job': return renderJobDetail();
    case 'profile': return renderProfile();
    case 'tailor': return renderTailoring();
    case 'tracker': return renderTracker();
    case 'saved': return renderSavedJobs();
    case 'settings': return renderSettings();
    case 'plans': return renderPlans();
    case 'login': return authMode==='signup'?renderSignup():authMode==='forgot'?renderForgot():(authMode==='verify'||authMode==='confirm-signup')?renderVerify():authMode==='reset'?renderReset():renderLogin();
    default: return renderChat();
  }
}

function renderLogin() {
  if(cloud.unavailable)return '<section class="logged-out-wrap"><div class="card logged-out-card"><h1>Sign-in is unavailable</h1><p>The account service could not load. Check your connection and reload this page.</p><button class="primary-button" data-action="reload">Reload</button></div></section>';
  return `<section class="logged-out-wrap"><a class="brand logged-out-brand" href="#"><span class="brand-mark"><span></span><span></span><span></span><span></span></span><span>hireloom</span></a><div class="card logged-out-card"><span class="eyebrow">Your next role, on your terms</span><h1>Welcome back</h1><p class="subhead">Log in to your Hireloom workspace.</p>${authMessage?`<p class="auth-message${authMessage.startsWith('✓')?' info':''}">${esc(authMessage)}</p>`:''}<form id="login-form" class="login-form" method="post" autocomplete="on"><div class="field"><label for="login-email">Email</label><input id="login-email" name="email" type="email" value="${esc(authData.lastEmail)}" placeholder="you@example.com" autocomplete="username" required /></div><div class="field"><label for="login-password">Password</label><div class="password-input"><input id="login-password" name="password" type="password" autocomplete="current-password" required /><button type="button" data-action="toggle-password" data-id="login-password">Show</button></div><button type="button" class="text-button forgot-link" data-action="show-forgot">Forgot password?</button></div><button class="primary-button login-submit" type="submit">Log in</button></form><p class="login-switch">New to Hireloom? <button class="text-button" data-action="show-signup">Create an account</button></p>${cloud.enabled?'<p class="login-note"><strong>Your Hireloom account:</strong> log in on any device to pick up where you left off.</p></div><p class="logged-out-note">Your profile, searches and latest CV are saved privately to your account.</p>':'<p class="login-note"><strong>Local demo account:</strong> your email and salted password hash stay in this browser. No data is sent to an auth service.</p></div><p class="logged-out-note">Your profile and tracker remain saved in this browser between sessions.</p>'}</section>`;
}

function authBrandHtml() {
  return '<a class="brand logged-out-brand" href="#"><span class="brand-mark"><span></span><span></span><span></span><span></span></span><span>hireloom</span></a>';
}
function authMessageHtml() {
  return authMessage?`<p class="auth-message${authMessage.startsWith('✓')?' info':''}">${esc(authMessage)}</p>`:'';
}
function renderForgot() {
  if(!cloud.enabled)return `<section class="logged-out-wrap">${authBrandHtml()}<div class="card logged-out-card"><span class="eyebrow">Account recovery</span><h1>Forgot your password?</h1><p class="subhead">Resetting a password needs an email service, which the local demo account does not have. Its login lives only in this browser, so you can clear this site's data in your browser settings to start again, or set up Hireloom accounts (see the README) to get reset by email code.</p><p class="login-switch"><button class="text-button" data-action="show-login">Back to log in</button></p></div></section>`;
  return `<section class="logged-out-wrap">${authBrandHtml()}<div class="card logged-out-card"><span class="eyebrow">Account recovery</span><h1>Forgot your password?</h1><p class="subhead">Enter the email for your account and we will email you a one-time code to confirm it is you.</p>${authMessageHtml()}<form id="forgot-form" class="login-form"><div class="field"><label for="forgot-email">Email</label><input id="forgot-email" name="email" type="email" value="${esc(authDraft.email||authData.lastEmail)}" placeholder="you@example.com" autocomplete="email" required /></div><button class="primary-button login-submit">Send code</button></form><p class="login-switch">Remembered it? <button class="text-button" data-action="show-login">Back to log in</button></p><p class="login-note">The code works once and expires after a short time. If nothing arrives, check your spam folder or try again in a few minutes.</p></div></section>`;
}
function renderVerify() {
  const signup=authMode==='confirm-signup';
  const email=authDraft.email||authData.lastEmail;
  return `<section class="logged-out-wrap">${authBrandHtml()}<div class="card logged-out-card">
    <span class="eyebrow">${signup?'Account signup':'Account recovery'}</span>
    <h1>${signup?'Confirm your email':'Enter your code'}</h1>
    <p class="subhead">Enter the ${signup?'six-digit signup confirmation':'password reset'} code from the email sent to <strong>${esc(email)}</strong>.</p>
    <div id="code-feedback" aria-live="polite">${authMessageHtml()}</div>
    <form id="verify-form" class="login-form" method="post">
      <div class="field"><label for="verify-code">One-time code</label>
        <input id="verify-code" name="code" class="otp-input" type="text" inputmode="numeric" autocomplete="one-time-code" ${signup?'pattern="[0-9]{6}" title="Enter exactly six digits"':''} required autofocus />
      </div>
      <button class="primary-button login-submit">${signup?'Confirm email':'Verify code'}</button>
    </form>
    <p class="login-switch">Didn’t get it? <button id="resend-code" type="button" class="text-button" data-action="resend-code">Send a new code</button> ·
      <button class="text-button" data-action="${signup?'show-login':'show-forgot'}">${signup?'Back to log in':'Use a different email'}</button></p>
    <p class="login-note">Use the latest code in your inbox. Check your spam folder if it does not arrive.</p>
  </div></section>`;
}
function renderReset() {
  return `<section class="logged-out-wrap">${authBrandHtml()}<div class="card logged-out-card"><span class="eyebrow">Account recovery</span><h1>Choose a new password</h1><p class="subhead">Choose a new password. Once it’s saved, log in with it to open your workspace.</p>${authMessageHtml()}<form id="reset-form" class="login-form"><div class="field"><label for="reset-password">New password</label><div class="password-input"><input id="reset-password" name="password" type="password" minlength="8" autocomplete="new-password" required /><button type="button" data-action="toggle-password" data-id="reset-password">Show</button></div><small>Use at least 8 characters.</small></div><div class="field"><label for="reset-confirm">Confirm new password</label><div class="password-input"><input id="reset-confirm" name="confirm" type="password" minlength="8" autocomplete="new-password" required /><button type="button" data-action="toggle-password" data-id="reset-confirm">Show</button></div></div><button class="primary-button login-submit">Update password</button></form><p class="login-switch"><button class="text-button" data-action="cancel-reset">Cancel</button></p></div></section>`;
}

function renderSignup() {
  return `<section class="logged-out-wrap"><a class="brand logged-out-brand" href="#"><span class="brand-mark"><span></span><span></span><span></span><span></span></span><span>hireloom</span></a><div class="card logged-out-card"><span class="eyebrow">Start your search</span><h1>Create your account</h1><p class="subhead">${cloud.enabled?'Create your Hireloom account.':'Set up a local Hireloom demo account.'}</p>${authMessage?`<p class="auth-message${authMessage.startsWith('✓')?' info':''}">${esc(authMessage)}</p>`:''}<form id="signup-form" class="login-form" method="post" autocomplete="on"><div class="field"><label for="signup-name">Full name</label><input id="signup-name" name="name" value="${esc(authDraft.name)}" autocomplete="name" required /></div><div class="field"><label for="signup-email">Email</label><input id="signup-email" name="email" type="email" value="${esc(authDraft.email||authData.lastEmail)}" placeholder="you@example.com" autocomplete="username" required /></div><div class="field"><label for="signup-password">Password</label><div class="password-input"><input id="signup-password" name="password" type="password" minlength="8" autocomplete="new-password" required /><button type="button" data-action="toggle-password" data-id="signup-password">Show</button></div><small>Use at least 8 characters.</small></div><div class="field"><label for="signup-confirm">Confirm password</label><div class="password-input"><input id="signup-confirm" name="confirm" type="password" minlength="8" autocomplete="new-password" required /><button type="button" data-action="toggle-password" data-id="signup-confirm">Show</button></div></div><label class="consent-row"><input type="checkbox" name="localConsent" required /> <span>${cloud.enabled?'I agree that Hireloom stores my profile, searches and CV in my account so I can use them on any device.':'I understand this demo saves my profile and a password hash in this browser.'}</span></label><button class="primary-button login-submit" type="submit">Create account</button></form><p class="login-switch">Already have an account? <button class="text-button" data-action="show-login">Log in</button></p><p class="login-note">${cloud.enabled?'We’ll email you a six-digit code. Confirm your email before logging in.':'This creates a local demo account only. There is no email verification or account recovery.'}</p></div></section>`;
}

function postingAge(job) {
  const seconds=Number(job.published);
  if(!Number.isFinite(seconds)||seconds<=0)return job.posted||'Date not listed';
  const days=Math.max(0,Math.floor((Date.now()/1000-seconds)/86400));
  return days===0?'Today':days===1?'Yesterday':days+' days ago';
}
function renderJobCard(job) {
  const score = matchScore(job);
  const saved = state.savedJobs.includes(job.id);
  return `<article class="job-card">
    <div class="job-card-top"><div><button class="job-title-button" data-job="${esc(job.id)}">${esc(job.title)}</button><div class="company-line">${esc(job.company)} <span>·</span> ${esc(job.location)}</div></div><div class="fit-badge"><strong>${score??'—'}</strong><small>CV MATCH</small></div></div>
    <div class="job-card-bottom"><div class="tag-row"><span class="tag ${job.mode==='Remote'?'green':''}">${esc(job.mode)}</span>${job.isLive?`<a class="tag" href="${esc(job.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(job.source)}</a>`:`<span class="tag">${esc(job.source)}</span>`}<span class="tag">Posted ${esc(postingAge(job))}</span></div><div class="job-actions"><button class="save-job ${saved?'saved':''}" data-action="save-job" data-id="${esc(job.id)}" aria-label="${saved?'Remove saved job':'Save job'}">${saved?'♥':'♡'}</button><button class="text-button" data-job="${esc(job.id)}">View job <span>↗</span></button></div></div>
  </article>`;
}

function renderVoicePanel() {
  if(voiceState.status==='idle')return '';
  const listening=voiceState.status==='listening';
  const transcript=[voiceState.transcript,voiceState.interim].filter(Boolean).join(' ').trim();
  const copy=listening?'Listening now. Speak naturally, then stop when you’re done.':voiceState.message;
  const content=listening?(transcript||'Listening for speech…'):voiceState.status==='review'?(voiceState.transcript||voiceState.queryDraft):'Type your search or try voice input again.';
  return `<div class="voice-panel ${listening?'listening':voiceState.status==='error'?'error':'review'}" id="voice-panel" role="status" aria-live="polite"><div class="voice-panel-heading"><span class="voice-indicator ${listening?'active':''}"></span><strong>${listening?'Listening':voiceState.status==='review'?'Review your transcript':'Voice search'}</strong></div><p class="voice-panel-copy" id="voice-message">${esc(copy)}</p><p class="voice-transcript" id="voice-transcript">${esc(content)}</p><div class="voice-panel-actions">${listening?'<button class="secondary-button" type="button" data-action="voice-stop">Stop listening</button>':voiceState.status==='error'?'<button class="secondary-button" type="button" data-action="voice-retry">Try again</button>':''}<button class="text-button" type="button" data-action="voice-cancel">${listening?'Cancel':'Dismiss'}</button></div></div>`;
}

function directSearchTerms(query) {
  const locationQuery=query.replace(/\b(?:freshers?|entry[- ]level|no (?:prior )?experience|fresh graduates?|\d+\+?\s*(?:years?|yrs?))\b/gi, ' ');
  const location=effectiveLocationTerms(locationQuery)[0]||'';
  const text=query.toLowerCase().replace(/\bml\b/g,'machine learning');
  const roles=[...roleOptions,'Python Developer','Java Developer','Backend Developer','Frontend Developer','Full Stack Developer','Web Developer','Business Development Executive','Sales Executive','HR Manager','UX Designer','UI Designer'];
  const tokens=' '+normalizedLocation(text)+' ';
  const known=roles.sort((a,b)=>b.length-a.length).find(role=>tokens.includes(' '+normalizedLocation(role)+' '));
  let words=text.split(/[,;!?]|\b(?:in|near|around|based in|with|having|requiring|paying)\b/)[0]
    .replace(/\b(?:please|find|me|i|want|need|am|looking|search|show|get|give|for|as|an?|the|any|only|jobs?|positions?|roles?|openings?|vacancies|opportunities|remote|hybrid|on-?site|full[- ]time|part[- ]time|freshers?|entry[- ]level|junior|senior|experience|years?|yrs?|and|or|at|my|current|location)\b/g,' ')
    .replace(/\b\d+[-+\d]*/g,' ').replace(/\s+/g,' ').trim();
  if(location)words=words.split(' ').filter(w=>!location.toLowerCase().split(' ').includes(w)).join(' ');
  const role=known||new Map([['python','Python Developer'],['java','Java Developer'],['machine learning','Machine Learning Engineer']]).get(words)||words;
  return {role:String(role).slice(0,70),location:location.slice(0,50),fresher:/\b(?:freshers?|entry[- ]level|no (?:prior )?experience|fresh graduates?)\b/i.test(query)};
}

function directSearchLinks({role,location,fresher}) {
  const slug=value=>normalizedLocation(value).replace(/ /g,'-');
  const title=slug(role.replace(/c\+\+/gi,'cpp').replace(/c#/gi,'c-sharp'));
  const city=slug(location.split(',')[0]).replace(/^bengaluru$/,'bangalore').replace(/^gurugram$/,'gurgaon');
  const path=(title?title+'-':'')+'jobs'+(city?'-in-'+city:'');
  const naukri=title||city?'https://www.naukri.com/'+path:'https://www.naukri.com/';
  const wellfound='https://wellfound.com/'+(title?(city?'role/l/'+title+'/'+city:'role/'+title):city?'location/'+city:'jobs');
  const instahyre='https://www.instahyre.com/search-jobs/?skills='+encodeURIComponent(role.trim())+'&location='+encodeURIComponent(city.replace(/-/g,' '));
  const weekdayCity=['bangalore','hyderabad','pune','delhi','delhi-ncr','mumbai','chennai','noida','gurgaon','karnataka','india','remote'].includes(city)?city:'';
  const weekday='https://www.weekday.works/jobs'+(title||weekdayCity?'/'+(title?title+'-':'')+(fresher&&title?'fresher-':'')+'jobs'+(weekdayCity?'-in-'+weekdayCity:''):'');
  return [['Naukri',naukri],['Wellfound',wellfound],['Instahyre',instahyre],['Weekday',weekday,city&&!weekdayCity?'Role only':'']]
    .map(([name,url,note])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}${note?' · '+note:''} <span aria-hidden="true">↗</span></a>`).join('');
}

function renderDirectSearch(query,turn) {
  const terms={...directSearchTerms(query),...searchPreviews.get(turn)};
  return `<div class="direct-search" data-fresher="${terms.fresher}">
    <div class="direct-fields">
      <label>Role or keyword<input class="direct-role" maxlength="70" value="${esc(terms.role)}" placeholder="All roles"></label>
      <label>Location<input class="direct-location" maxlength="50" value="${esc(terms.location)}" placeholder="All locations"></label>
    </div>
    <button class="primary-button" data-action="fetch-jobs" type="button">Find jobs here</button>
    <div class="direct-links">${directSearchLinks(terms)}</div>
    <small>Opens in a new tab. Confirm location, experience and work mode on each site. Some searches require sign-in.</small>
  </div>`;
}

function renderConversationTurn(turn,index,count) {
  const results=turn.jobs||[];
  const editing=editingPromptTurnId===turn.id;
  const response=turn.status==='ready'&&turn.response?turn.response:'Search public listings here or open a job site directly.';
  return `<section class="conversation-turn" data-turn-id="${esc(turn.id)}"><div class="message-row user">${editing?`<div class="user-prompt-edit"><textarea class="prompt-edit-input" data-original="${esc(turn.query)}" aria-label="Edit prompt">${esc(turn.query)}</textarea><div class="prompt-edit-actions"><button class="secondary-button" type="button" data-action="cancel-prompt-edit">Cancel</button><button class="primary-button" type="button" data-action="save-prompt-edit" data-turn-id="${esc(turn.id)}" disabled>Save</button></div></div>`:`<div class="user-prompt-content"><div class="message-bubble">${esc(turn.query)}</div><div class="prompt-actions"><button class="prompt-icon-button" type="button" data-action="copy-prompt" data-turn-id="${esc(turn.id)}" aria-label="Copy prompt" title="Copy prompt">⧉</button><button class="prompt-icon-button" type="button" data-action="edit-prompt" data-turn-id="${esc(turn.id)}" aria-label="Edit prompt" title="Edit prompt">✎</button><button class="prompt-icon-button" type="button" data-action="rerun-prompt" data-turn-id="${esc(turn.id)}" aria-label="Rerun prompt" title="Rerun prompt">↻</button></div></div>`}</div><div class="message-row assistant"><div class="assistant-response"><span class="assistant-name">Hireloom</span><div class="message-bubble assistant-bubble">${esc(response)}</div></div></div>
    ${turn.searchQuery&&turn.searchQuery!==turn.query?`<p class="upload-note">Search prompt: ${esc(turn.searchQuery)}</p>`:''}
    <div class="search-previews" aria-live="polite">${renderSearchResults(turn)}</div>
    ${renderDirectSearch(turn.searchQuery||turn.query,turn)}
    ${results.length?`<p class="upload-note">Previous results · Check availability with the employer.</p><div class="result-list">${results.map(job=>renderJobCard(job)).join('')}</div>`:''}
  </section>`;
}

function renderChat() {
  const chat=getChat(),turns=chat?.turns||[],hasSearch=turns.length>0,query=chat?.query||'';
  const filters=[];
  if(/remote/i.test(query))filters.push('Remote');else if(/hybrid/i.test(query))filters.push('Hybrid');
  const placeFilter=queryLocationTerms(query)[0];
  if(placeFilter)filters.push(placeFilter.replace(/\b\w/g,(letter)=>letter.toUpperCase()));
  if(/english/i.test(query))filters.push('English');
  return `<div class="chat-layout"><section class="chat-main">
    <div class="chat-heading"><span class="eyebrow">A calmer way to find your next role</span><h1>Good work starts with a good fit.</h1><p>Search Naukri, Wellfound, Instahyre and Weekday from one prompt.</p></div>
    <div class="conversation">
      ${hasSearch?turns.map((turn,index)=>renderConversationTurn(turn,index,turns.length)).join(''):`<div class="assistant-intro"><div class="empty-icon">✳</div><h2>What job should we look for?</h2><p>Type or speak a role and location, or try an example.</p><div class="suggestion-list"><button class="suggestion-chip" data-query="Remote Python jobs in India, English, 2+ years experience">Remote Python jobs in India</button><button class="suggestion-chip" data-query="Data analyst, hybrid, London">Data analyst, hybrid, London</button><button class="suggestion-chip" data-query="Junior ML roles in Singapore">Junior ML roles in Singapore</button></div><span class="assistant-caption">We’ll show public job previews here when available.</span></div>`}
    </div>
    <div class="composer-wrap"><div class="filters-row">${(filters.length?filters:['Work mode','Location','Language']).map((filter)=>`<button class="filter-pill" data-action="filter-chip" data-filter="${esc(filter)}">${esc(filter)}${filter==='Work mode'||filter==='Location'||filter==='Language'?' ▾':''}</button>`).join('')}<button class="filter-pill" data-action="more-filters">＋ More filters</button><label class="voice-language-control"><span>Voice</span><select id="voice-language" aria-label="Voice search language">${voiceLanguageOptions.map(([value,label])=>`<option value="${value}" ${voiceLanguage===value?'selected':''}>${esc(label)}</option>`).join('')}</select></label></div>
      ${renderVoicePanel()}
      <form class="composer" id="search-form"><input id="search-query" name="query" value="${esc(voiceState.status==='review'?voiceState.queryDraft:voiceState.baseQuery||'')}" aria-label="Describe the job you want" placeholder="Ask a follow-up or search another role" autocomplete="off" /><button class="secondary-button voice-button ${voiceState.status==='listening'?'is-listening':''}" type="button" data-action="voice-search" aria-label="${voiceState.status==='listening'?'Listening; tap to stop':'Start voice search'}" aria-pressed="${voiceState.status==='listening'}">◉ <span>${voiceState.status==='listening'?'Listening':'Speak'}</span></button><button class="primary-button" type="submit">Send <span>↗</span></button></form>
      <p class="assistant-caption">Prompts are saved in your chat history. Job keywords, location and filters are sent to Tavily for search. ${cloud.enabled?'Your latest CV is parsed in memory and then stored privately in your account.':'Uploaded CVs are sent to the Hireloom server for in-memory parsing and are not retained.'} Your browser may use its speech service to transcribe voice; Hireloom does not save audio.</p>
    </div>
  </section></div>`;
}

function jobDescriptionPreview(job) {
  const raw=String(job.description||'');
  const description=raw.trim();
  if(!job.isLive||raw.length<1200)return description;
  const complete=description.match(/^.*[.!?](?=\s|$)/s)?.[0];
  if(complete&&complete.length>=description.length-240)return complete;
  const lastSpace=description.lastIndexOf(' ');
  return (lastSpace>0?description.slice(0,lastSpace):description).replace(/[,:;\s]+$/,'')+'…';
}

function renderJobDetail() {
  const job = getJob(state.selectedJobId);
  if (!job) { state.view='chat'; return renderChat(); }
  const match=jdMatch(job,state.profile), readiness=atsScore();
  const approved = state.cvVersions.find((version) => version.jobId === job.id && version.approved);
  const history = state.applications.find((app) => app.jobId === job.id);
  const requirementLabels = {
    required:'Required qualifications and skills', preferred:'Preferred qualifications and skills',
    experience:'Experience mentioned', qualifications:'Education, credentials and proficiency',
    responsibilities:'Responsibilities', application_constraints:'Application constraints',
  };
  const requirementSections=Object.entries(requirementLabels).map(([key,label])=>{
    const excerpts=job.jdRequirements?.[key];
    return Array.isArray(excerpts)&&excerpts.length
      ? `<section><h3>${label}</h3><ul>${excerpts.map(excerpt=>`<li>${esc(excerpt)}</li>`).join('')}</ul></section>`
      : '';
  }).join('');
  const breakdown=match.rows.map(row=>`<section class="skills-block"><h4>${esc(row.label)} · ${Number((row.weight*row.fraction).toFixed(1))}/${row.weight}</h4><p>${esc(row.detail)}</p></section>`).join('');
  const preferredNote=match.preferred.length
    ? `<p>Preferred skills · +${Number(match.bonus.toFixed(1))}/5. Evidence for ${esc(match.optional.join(', ')||'none')}. Employer preferences: ${esc(match.preferred.join(', '))}.</p>` : '';
  const routeCopy=job.preview?'This preview may be incomplete. CV matching uses the available excerpt. Confirm the full description and availability on '+esc(job.source)+'.':job.isLive?`Found on ${esc(job.source)}. Track and apply opens the employer’s original listing and records the handoff in your pipeline.`:job.source==='Native'?'This prototype records the application in your tracker. No application is sent to a real employer.':'This assisted route records a reviewed handoff in your tracker.';
  return `<div class="job-breadcrumb"><button class="back-link" data-action="back-jobs">Back to job discovery</button><span>•</span><span>${esc(job.source)} listing</span>${history?`<span class="pipeline-status">${esc(history.status||'Tracked')}</span>`:''}</div>
    ${approved?`<div class="job-intelligence-banner"><strong>CV ready for this role</strong><span>Tailored CV v${approved.version} is approved and ready to download.</span></div>`:''}
    <header class="job-detail-hero"><div class="job-detail-title"><span class="eyebrow">${job.preview?'Job board preview':job.isLive?'Apply on the employer site':job.source==='Native'?'Hireloom application':'Assisted application'}</span><h1>${esc(job.title)}</h1><div class="detail-company"><strong>${esc(job.company)}</strong><span>•</span><span>${esc(job.location)}</span><span>•</span><span>Posted ${esc(postingAge(job))}</span></div><div class="tag-row detail-tags"><span class="tag primary">${esc(job.source)}</span><span class="tag ${job.mode==='Remote'?'green':''}">${esc(job.mode)}</span><span class="tag">Experience · ${esc(job.years||'Not listed')}</span></div></div><button class="secondary-button job-save-button" data-action="save-job" data-id="${esc(job.id)}">${state.savedJobs.includes(job.id)?'♥ Saved':'♡ Save job'}</button></header>
    <div class="job-detail-grid"><article class="card job-detail-main"><div class="job-card-heading"><div><span class="eyebrow">Role overview</span><h2>${job.isLive?'Description preview':'About this role'}</h2></div><span class="language-note">${esc(job.languages?.length?job.languages.join(' · '):'Language not listed')}</span></div><p class="job-lead">${esc(jobDescriptionPreview(job))}</p>
    ${job.isLive&&job.url?`<p class="job-source-link"><a href="${esc(job.url)}" target="_blank" rel="noopener noreferrer">Read full posting</a></p>`:''}
    <div class="job-description">
    ${job.highlights?.length?`<section><h3>What you’ll work on</h3><ul>${job.highlights.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`:''}
    <section><h3>Skills mentioned</h3>${job.skills.length?`<div class="tag-row">${job.skills.map(skill=>`<span class="tag">${esc(skill)}</span>`).join('')}</div>`:'<p>No skills were identified in the indexed posting.</p>'}</section>
    ${requirementSections}
    <section><h3>Application source</h3><div class="detail-summary"><span class="source-dot"></span><span>${routeCopy}</span></div></section></div></article>
      <aside class="score-column"><div class="card score-card"><div class="score-card-head"><span>Profile completeness</span><strong>${readiness}<small>/100</small></strong></div><div class="score-meter"><span style="width:${readiness}%"></span></div><div class="breakdown"><div class="breakdown-row"><span>Contact details</span><strong>${state.profile.email&&state.profile.phone?'✓ Complete':'Check profile'}</strong></div><div class="breakdown-row"><span>Standard sections</span><strong>${state.profile.experience?.length?'✓ Present':'Add experience'}</strong></div><div class="breakdown-row"><span>Skill evidence</span><strong>${state.profile.skills.length} skills</strong></div></div></div>
      <div class="card score-card match-card"><div class="score-card-head"><span>ATS match against this JD</span><strong>${match.score??'—'}${match.score===null?'':'<small>/100</small>'}</strong></div>
        <p>${!match.hasProfileEvidence?'Add CV evidence to your profile to calculate a match.':match.rows.length===1?'Limited evidence · '+esc(match.rows[0].label)+' is the only scored category.':'Based on your confirmed Hireloom profile and this employer’s posting.'}</p>
        <details><summary>How this score was calculated</summary>${breakdown}${preferredNote}
        <p class="fit-recommendation">${match.score!==null?`Earned ${Number(match.earned.toFixed(2))} of ${match.total} applicable points. Hireloom converts this to a percentage, adds any preferred-skill bonus, and rounds to a maximum of 100.`:!match.total?'Too little posting data to calculate a score.':'Your score will appear after you add CV evidence.'}</p>
        ${match.legacy?'<p>This listing uses an older index format. Its available fields limit the comparison.</p>':''}
        <p>Missing CV evidence earns zero for that check. Review the employer’s wording for alternatives, licence validity, sponsorship, location and other eligibility conditions. These need individual verification.</p>
        </details></div>
      <div class="detail-cta">${approved?`<div class="approved-cv-label">✓ Tailored CV v${approved.version} approved</div><button class="secondary-button" data-action="download-cv" data-id="${esc(job.id)}">Download approved CV</button>`:''}${job.isLive?`<button class="secondary-button" data-action="tailor-job" data-id="${esc(job.id)}">${approved?'Update tailored CV':'Tailor CV for this role'}</button><a class="primary-button" data-action="track-listing" data-id="${esc(job.id)}" href="${esc(job.url)}" target="_blank" rel="noopener noreferrer">Track and apply</a>`:approved?`<button class="primary-button" data-action="apply-job" data-id="${esc(job.id)}">${job.source==='Native'?'Apply on Hireloom':'Record assisted apply'}</button>`:`<button class="primary-button" data-action="tailor-job" data-id="${esc(job.id)}">Tailor CV for this role</button><button class="secondary-button" data-action="apply-job" data-id="${esc(job.id)}">Apply with current CV</button>`}${history?`<button class="text-button" data-action="go-tracker">View in application tracker</button>`:''}<p class="route-note">${job.isLive?'The employer completes the application. Update the status in Hireloom after submitting.':'You review every CV and application. Auto-apply is off.'}</p></div></aside></div>`;
}

function renderProfile() {
  const p = state.profile, tab = state.profileTab, cvDraft = state.pendingCvDraft;
  const readiness=atsScore(), educationCount=(p.educationEntries||[]).length, languageCount=(p.languageEntries||[]).length;
  const interestedLocations=p.interestedLocations||[];
  const tabs = [['about','About you'],['career','Career'],['preferences','Job preferences']];
  const experiences = (p.experience || []).length ? p.experience : [{}];
  const educationEntries=(p.educationEntries||[]).length?p.educationEntries:[{}];
  const languageEntries=(p.languageEntries||[]).length?p.languageEntries:[{}];
  const itemHeader=(title,action,index)=>`<div class="repeatable-head"><strong>${title}</strong><button class="icon-button danger-icon" type="button" data-action="${action}" data-index="${index}" aria-label="Remove ${title}" title="Remove">×</button></div>`;
  const experienceRows = `<input type="hidden" name="experienceCount" value="${experiences.length}" />` + experiences.map((exp,index)=>`<div class="repeatable-card">${itemHeader(`Experience ${index+1}`,'remove-experience',index)}<div class="profile-form-grid"><div class="field"><label for="p-exp-title-${index}">Role</label><input id="p-exp-title-${index}" name="experienceTitle${index}" value="${esc(exp.title||'')}" /></div><div class="field"><label for="p-exp-company-${index}">Company</label><input id="p-exp-company-${index}" name="experienceCompany${index}" value="${esc(exp.company||'')}" /></div><div class="field"><label for="p-exp-dates-${index}">Dates</label><input id="p-exp-dates-${index}" name="experienceDates${index}" value="${esc(exp.dates||'')}" placeholder="e.g. Jan 2023 – Present" /></div><div class="field span-2"><label for="p-exp-detail-${index}">Responsibilities and impact</label><textarea id="p-exp-detail-${index}" name="experienceDetail${index}">${esc(exp.detail||'')}</textarea></div></div></div>`).join('');
  const educationRows=`<input type="hidden" name="educationCount" value="${educationEntries.length}" />`+educationEntries.map((entry,index)=>`<div class="repeatable-card">${itemHeader(`Education ${index+1}`,'remove-education',index)}<div class="profile-form-grid"><div class="field"><label for="p-edu-qualification-${index}">Degree or qualification</label><input id="p-edu-qualification-${index}" name="educationQualification${index}" value="${esc(entry.qualification||'')}" /></div><div class="field"><label for="p-edu-institution-${index}">Institution</label><input id="p-edu-institution-${index}" name="educationInstitution${index}" value="${esc(entry.institution||'')}" /></div><div class="field"><label for="p-edu-dates-${index}">Dates</label><input id="p-edu-dates-${index}" name="educationDates${index}" value="${esc(entry.dates||'')}" /></div><div class="field"><label for="p-edu-details-${index}">Field, grade or details</label><input id="p-edu-details-${index}" name="educationDetails${index}" value="${esc(entry.details||'')}" /></div></div></div>`).join('');
  const languageRows=`<input type="hidden" name="languageCount" value="${languageEntries.length}" />`+languageEntries.map((entry,index)=>`<div class="repeatable-card compact">${itemHeader(`Language ${index+1}`,'remove-language',index)}<div class="profile-form-grid"><div class="field"><label for="p-language-${index}">Language</label><input id="p-language-${index}" name="languageName${index}" value="${esc(entry.name||'')}" /></div><div class="field"><label for="p-proficiency-${index}">Proficiency</label><select id="p-proficiency-${index}" name="languageProficiency${index}"><option value="">Not specified</option>${['Native','Fluent','Professional','Intermediate','Basic'].map((level)=>`<option ${entry.proficiency===level?'selected':''}>${level}</option>`).join('')}</select></div></div></div>`).join('');
  return `<section class="profile-dossier-head"><div class="profile-identity"><div class="profile-identity-avatar">${esc(initials(p.name))}<span></span></div><div><div class="profile-name-line"><h1>${esc(p.name||'Your profile')}</h1><span class="verified-badge">✓ Profile verified</span></div><p>${esc(p.title||'Add your professional headline')}${p.location?` · ${esc(p.location)}`:''}</p><div class="profile-facts"><span>${p.experience?.length||0} experience records</span><span>${educationCount} education records</span><span>${p.skills?.length||0} confirmed skills</span><span>${languageCount} languages</span></div></div></div><div class="profile-score-summary"><div><span>Profile completeness</span><strong>${readiness}<small>/100</small></strong></div><div class="profile-score-track"><span style="width:${readiness}%"></span></div><small>${readiness>=90?'Strong profile structure':'Complete missing fields to improve'}</small></div><button class="secondary-button" data-action="open-settings">Settings <span>↗</span></button></section>
  <div class="profile-tabs">${tabs.map(([id,label])=>`<button class="profile-tab ${tab===id?'active':''}" data-profile-tab="${id}">${label}</button>`).join('')}</div>
  <form id="profile-form">
  ${tab==='about'?`<div class="profile-panels profile-about-grid"><section class="card section-card"><div class="section-title"><div><h3>Candidate details</h3><p class="section-caption">The verified identity and contact details used in applications.</p></div><span class="tag green">Confirmed</span></div><div class="profile-form-grid"><div class="field"><label for="p-name">Full legal name</label><input id="p-name" name="name" value="${esc(p.name)}" required /></div><div class="field"><label for="p-gender">Gender <span class="muted">· optional</span></label><select id="p-gender" name="gender"><option value="">Not specified</option>${['Woman','Man','Non-binary','Self describe','Prefer not to say'].map((value)=>`<option ${p.gender===value?'selected':''}>${value}</option>`).join('')}</select></div><div class="field"><label for="p-dob">Date of birth <span class="muted">· optional</span></label><input id="p-dob" name="dob" type="date" value="${esc(p.dob)}" /></div><div class="field"><label for="p-email">Verified email</label><input id="p-email" name="email" type="email" value="${esc(p.email)}" required /><small>Connected to your Hireloom account</small></div><div class="field"><label for="p-phone">Mobile contact</label><input id="p-phone" name="phone" value="${esc(p.phone)}" /></div><div class="field"><label for="p-location">Current location</label>${locationSearchField('p-location','location',p.location,[],true)}<small>Search for your physical city or country.</small></div><div class="field span-2"><label for="p-summary">Professional summary</label><textarea id="p-summary" name="summary">${esc(p.summary)}</textarea><small>Use facts you can support from your experience.</small></div></div></section>
  <section class="card section-card cv-ingestion-card"><div class="section-title"><div><h3>CV ingestion and extraction</h3><p class="section-caption">Parse your PDF into the structured profile schema.</p></div><span class="tag">${cloud.enabled?'Private storage':'In-memory'}</span></div><label class="cv-drop-zone" for="cv-upload"><span class="cv-upload-icon">⇧</span><strong>${p.cvName?'Replace your CV':'Upload your CV'}</strong><small>PDF only · maximum 1 MB</small></label><div class="file-card"><div class="file-card-copy"><span class="file-icon">CV</span><span><strong id="cv-file-name">${esc(cvDraft?.fileName || p.cvName || 'No CV uploaded yet')}</strong><small>${p.experience?.length||0} experience · ${educationCount} education · ${p.skills?.length||0} skills mapped</small></span></div><label class="secondary-button" for="cv-upload" style="cursor:pointer">Browse</label></div><input id="cv-upload" type="file" accept=".pdf,application/pdf" hidden /><div class="file-status" id="cv-status">${esc(cvDraft?'Review the extracted draft before saving.':p.cvStatus || 'Add a CV to create a confirmed profile.')}</div>${cvDraft?'<button type="button" class="text-button" data-action="review-cv-draft">Review extracted details</button>':''}${cloud.enabled&&p.cvPath?'<button type="button" class="text-button" data-action="download-stored-cv">Download stored CV</button>':''}<div class="ingestion-trust"><span>✓ Review before saving</span><span>✓ Structured extraction</span><span>✓ No invented details</span></div><p class="upload-note">${cloud.enabled?'Your latest CV is stored privately in your account after you approve parsing.':'The PDF is parsed in memory and discarded; only confirmed profile details are retained.'}</p></section></div>`
  :tab==='career'?`<div class="profile-panels profile-career-grid"><section class="card section-card"><div class="section-title"><div><h3>Career history</h3><p class="section-caption">Each record is stored separately for reliable CV parsing and ATS export.</p></div><span class="muted small">Review against your CV</span></div><div class="form-section"><div class="subsection-head"><h4>Work experience and impact</h4><button class="secondary-button compact-button" type="button" data-action="add-experience">＋ Add position</button></div>${experienceRows}</div><div class="form-section"><div class="subsection-head"><h4>Education and advanced studies</h4><button class="secondary-button compact-button" type="button" data-action="add-education">＋ Add degree</button></div>${educationRows}</div><div class="form-section"><div class="subsection-head"><h4>Skills taxonomy</h4></div><div class="skill-list" id="skill-list">${p.skills.map((skill,index)=>`<button class="removable-tag" type="button" data-action="remove-skill" data-index="${index}" aria-label="Remove ${esc(skill)}">${esc(skill)} <span>×</span></button>`).join('')}</div><div class="inline-add"><input id="new-skill" placeholder="Add one skill" /><button class="secondary-button" type="button" data-action="add-skill">＋ Add skill</button></div><small class="upload-note">Only confirmed skills are used for matching and tailored CVs.</small></div><div class="form-section"><div class="subsection-head"><h4>Achievements</h4></div><div class="skill-list">${(p.achievements||[]).map((item,index)=>`<button class="removable-tag" type="button" data-action="remove-achievement" data-index="${index}">${esc(item)} <span>×</span></button>`).join('')}</div><div class="inline-add"><input id="new-achievement" placeholder="Add one achievement" /><button class="secondary-button" type="button" data-action="add-achievement">＋ Add</button></div></div><div class="form-section"><div class="subsection-head"><h4>Professional certifications</h4></div><div class="skill-list">${(p.certifications||[]).map((item,index)=>`<button class="removable-tag" type="button" data-action="remove-certification" data-index="${index}">${esc(item)} <span>×</span></button>`).join('')}</div><div class="inline-add"><input id="new-certification" placeholder="Add one certification" /><button class="secondary-button" type="button" data-action="add-certification">＋ Add license</button></div></div></section>
  <section class="card section-card"><div class="section-title"><h3>Roles and languages</h3></div><div class="field"><label for="p-title">Current / target role</label>${roleSearchField('p-title','title',p.title)}<small>Type to search roles across industries. Only a few close matches are shown.</small></div><div class="form-section" style="margin-top:14px"><div class="subsection-head"><h4>Interested roles</h4></div><div class="skill-list">${p.roles.map((role,index)=>`<button class="removable-tag" type="button" data-action="remove-role" data-index="${index}">${esc(role)} <span>×</span></button>`).join('')}</div><div class="inline-add">${roleSearchField('new-role','', '',p.roles)}<button class="secondary-button" type="button" data-action="add-role">＋ Add role</button></div></div><div class="form-section"><div class="subsection-head"><h4>Languages</h4><button class="secondary-button compact-button" type="button" data-action="add-language">＋ Add language</button></div>${languageRows}</div><div class="confidence-note">Separate records help the CV parser preserve dates, institutions and proficiency accurately.</div></section></div>`
  :`<div class="profile-panels"><section class="card section-card"><div class="section-title"><h3>Job preferences</h3></div><div class="form-section"><div class="subsection-head"><h4>Interested locations</h4></div><div class="skill-list">${interestedLocations.map((location,index)=>`<button class="removable-tag" type="button" data-action="remove-interested-location" data-index="${index}">${esc(location)} <span>×</span></button>`).join('')}</div><div class="inline-add">${locationSearchField('new-interested-location','', '',interestedLocations)}<button class="secondary-button" type="button" data-action="add-interested-location">＋ Add location</button></div><small class="upload-note">Search and add each location separately. City, country and remote-region options are available.</small></div><div class="form-section" style="margin-top:16px"><h4>Work mode</h4><div class="checkbox-row">${['Onsite','Remote','Hybrid'].map((mode)=>`<label class="choice-chip"><input type="checkbox" name="workModes" value="${mode}" ${p.workModes.includes(mode)?'checked':''}/> ${mode}</label>`).join('')}</div></div><div class="field"><label for="p-scope">Search scope</label><select id="p-scope" name="scope">${['National','International','Both'].map((value)=>`<option ${p.scope===value?'selected':''}>${value}</option>`).join('')}</select></div><div class="field" style="margin-top:12px"><label for="p-relocation">Relocation preference</label><select id="p-relocation" name="relocation">${selectOptions(relocationOptions,p.relocation,'Select relocation preference')}</select></div></section>
  <section class="card section-card"><div class="section-title"><h3>Compensation</h3><span class="muted small">Optional</span></div><div class="field"><label for="p-salary">Expected salary</label><input id="p-salary" name="salary" value="${esc(p.salary)}" placeholder="e.g. INR 18,00,000 / year or 70,000 USD / year" /></div><div class="field" style="margin-top:12px"><label for="p-current-salary">Current salary</label><input id="p-current-salary" name="currentSalary" value="${esc(p.currentSalary)}" /></div><div class="confidence-note">Authorization, salary and notice period are never filled in automatically.</div></section></div>`}
  <div class="profile-actions"><span class="saved-label hidden" id="profile-saved">${cloud.enabled?'Saved to your account':'Saved in this browser'}</span><button class="primary-button" type="submit">Save profile</button></div></form>`;
}

function tailorContent(job) {
  const p = state.profile;
  const roleWords = new Set(String(job.title || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const relevance = exp => {
    const title = String(exp.title || '').toLowerCase();
    const evidence = title + ' ' + String(exp.detail || '').toLowerCase();
    const skillHits = (job.skills || []).filter(skill => evidence.includes(skill.toLowerCase())).length;
    const titleHits = [...new Set(title.match(/[\p{L}\p{N}]+/gu) || [])].filter(word => roleWords.has(word)).length;
    return skillHits + titleHits;
  };
  const experience=(p.experience||[]).filter(exp=>exp.detail).sort((a,b)=>relevance(b)-relevance(a))[0];
  const skills = matchingSkills(job);
  const summary = state.tailoredEdits?.summary ?? (p.summary || p.title || '');
  const bullet = state.tailoredEdits?.bullet ?? (experience?.detail || '');
  return { summary, bullet, skills, experience, experienceIndex:(p.experience||[]).indexOf(experience) };
}
function renderTailoring() {
  const job = getJob(state.tailoringJobId);
  if (!job) { state.view='chat'; return renderChat(); }
  const tailored = tailorContent(job), experience = tailored.experience;
  const missing = missingSkills(job);
  return `<div class="page-head"><div class="page-head-copy"><button class="back-link" data-action="back-job">← Back to ${esc(job.title)}</button><span class="eyebrow">CV review · ${esc(job.company)}</span><h1>Tailored CV for ${esc(job.title)}</h1><p class="subhead">Only confirmed skills and experience from your profile are used. Nothing new is added.</p></div><div class="page-head-actions"><button class="secondary-button" data-action="edit-tailored">Edit draft</button><button class="danger-button" data-action="reject-tailored">Reject</button><button class="primary-button" data-action="approve-tailored">Approve this CV</button></div></div>
    <div class="tailor-banner">✳ &nbsp; This draft reorders and rephrases your existing profile. Review each line before approval.</div>
    <div class="tailor-columns"><section class="card section-card"><div class="tailor-col-title">Your master profile <span>Source</span></div><div class="tailor-col"><div class="compare-box"><h4>Summary</h4><p>${esc(state.profile.summary)}</p></div><div class="compare-box"><h4>Experience · ${esc(experience?.title || 'Profile')}</h4><p>${esc(experience?.detail || 'No confirmed role details yet.')}</p></div><div class="compare-box"><h4>Skills on your profile</h4><div class="tag-row">${state.profile.skills.map((skill)=>`<span class="tag">${esc(skill)}</span>`).join('')}</div></div></div></section>
      <section class="card section-card"><div class="tailor-col-title">Tailored for this job <span class="tag primary">Draft</span></div><div class="tailor-col"><div class="compare-box changed"><h4>Summary · reordered</h4><p>${esc(tailored.summary)}</p></div><div class="compare-box changed"><h4>Experience · selected from your profile</h4><p>${esc(tailored.bullet)}</p></div><div class="compare-box gap-card"><h4>Gap · not added</h4><p>${missing.length?`${esc(missing.join(', '))} ${missing.length===1?'is':'are'} listed in the job, but not in your profile. Add evidence if you have it.`:'No required skill gaps are listed for this demo role.'}</p></div></div></section></div>`;
}

function renderSavedJobs() {
  const cards=state.savedJobs.map(id=>{
    const job=getJob(id);
    return job ? renderJobCard(job) : `<article class="job-card"><p>This older saved listing is unavailable.</p><button class="text-button" data-action="save-job" data-id="${esc(id)}">Remove from saved jobs</button></article>`;
  });
  return `<div class="page-head"><h1>Saved jobs</h1></div>${cards.length ? `<div class="result-list">${cards.join('')}</div>` : '<div class="empty-state card"><h3>No saved jobs yet</h3><p>Use the heart on a job to revisit it here.</p><button class="primary-button" data-nav="chat">Find jobs</button></div>'}`;
}

function rememberJob(job) {
  if (job && !state.pinnedJobs.some(item=>item.id===job.id)) state.pinnedJobs.push(snapshotJob(job));
}
function forgetUnusedJob(id) {
  if (!state.savedJobs.includes(id) && !state.applications.some(item=>item.jobId===id) && !state.cvVersions.some(item=>item.jobId===id)) {
    state.pinnedJobs=state.pinnedJobs.filter(item=>item.id!==id);
  }
}
function renderTracker() {
  const filters = ['All','Applied','Not applied','External follow-up']; // only statuses the app records
  if(!filters.includes(state.trackerFilter)) state.trackerFilter='All'; // a saved filter may name a removed status
  const visible = state.applications.filter((app) => state.trackerFilter==='All' || (state.trackerFilter==='External follow-up'?app.source==='External'&&['Opened','Not sure'].includes(app.status):app.status===state.trackerFilter));
  const counts = Object.fromEntries(filters.map((filter)=>[filter,filter==='All'?state.applications.length:filter==='External follow-up'?state.applications.filter((a)=>a.source==='External'&&['Opened','Not sure'].includes(a.status)).length:state.applications.filter((a)=>a.status===filter).length]));
  return `<div class="page-head"><div class="page-head-copy"><span class="eyebrow">Your search, kept in one place</span><h1>Applications</h1><p class="subhead">See each role, the CV version you used and the latest status you recorded.</p></div><button class="secondary-button" data-nav="chat">Find more jobs <span>↗</span></button></div>
    <div class="tracker-summary">${filters.map((filter)=>`<button class="tracker-filter ${state.trackerFilter===filter?'active':''}" data-tracker-filter="${esc(filter)}">${esc(filter)}<strong>${counts[filter]}</strong></button>`).join('')}</div>
    ${visible.length?`<div class="card table-wrap"><table class="tracker-table"><thead><tr><th>Job</th><th>Source</th><th>CV</th><th>Status</th><th>Date</th><th>Action</th></tr></thead><tbody>${visible.map((app)=>{const job=getJob(app.jobId);return `<tr><td>${job?`<button class="table-job" data-job="${esc(app.jobId)}">${esc(job.title)} · ${esc(job.company)}</button>`:`${esc(app.title)} · ${esc(app.company)}`}<div class="application-history">${(app.history||[]).map((h)=>`${esc(h.status)} · ${esc(formatDate(h.date))}`).join('　›　')}</div></td><td>${esc(app.sourceName||app.source)}</td><td>v${app.cvVersion}</td><td><span class="status-pill ${app.status.toLowerCase().replace(/\s+/g,'-')}">${esc(app.status)}</span></td><td>${esc(formatDate(app.createdAt))}</td><td><div class="table-actions">${app.source==='External'&&['Opened','Not sure'].includes(app.status)?`<button data-action="external-answer" data-id="${app.id}" data-answer="Applied">Yes, applied</button><button data-action="external-answer" data-id="${app.id}" data-answer="Not applied">No</button>`:`<select data-status-id="${app.id}" aria-label="Update ${esc(job?.title||'application')} status">${(app.source==='External'?['Not applied','Applied','Viewed','Shortlisted','Interview','Offer','Rejected','Withdrawn']:['Applied','Viewed','Shortlisted','Interview','Offer','Rejected','Withdrawn']).map((status)=>`<option ${app.status===status?'selected':''}>${status}</option>`).join('')}</select>`}</div></td></tr>`}).join('')}</tbody></table></div>`:`<div class="empty-state card"><div class="empty-icon">✓</div><h3>${state.applications.length?'No applications in this view yet':'Your tracker is ready'}</h3><p>${state.applications.length?'Choose another status to see your applications.':'Open a role and choose Track and apply to add it here.'}</p><button class="primary-button" data-nav="chat">Explore matched roles</button></div>`}
    <p class="upload-note" style="margin-top:12px">Opened means you started an application. Mark it Applied once you’ve submitted it on the employer’s site.</p>`;
}

function renderSettings() {
  const tabs = [['account','Account'],['notifications','Notifications'],['privacy','Privacy'],['language','Language'],['help','Help and terms']];
  const p=state.profile;
  let body='';
  if (state.settingsTab==='account') body=`<h3>Account</h3><div class="setting-row"><div class="setting-row-copy"><strong>Email and phone number</strong><small>${esc(p.email)} · ${esc(p.phone)}</small></div><button class="text-button" data-action="open-profile">Edit profile ›</button></div><div class="setting-row"><div class="setting-row-copy"><strong>${cloud.enabled?'Your workspace':'Demo workspace'}</strong><small>${cloud.enabled?'Your profile, chats, tracker and CV are saved to your Hireloom account.':'Your profile, chats and tracker are saved in this browser.'}</small></div><span class="tag">${cloud.enabled?'Cloud':'Local'}</span></div>`;
  if (state.settingsTab==='notifications') body='<h3>Notifications</h3><p>New-match alerts and application reminders are unavailable in this version.</p>';
  if (state.settingsTab==='privacy') body=`<h3>Privacy</h3><div class="setting-row"><div class="setting-row-copy"><strong>Export my data</strong><small>Download your profile, saved roles and tracker as JSON.</small></div><button class="secondary-button" data-action="export-data">Export data</button></div><div class="setting-row"><div class="setting-row-copy"><strong>${cloud.enabled?'Delete my account':'Delete local demo data'}</strong><small>${cloud.enabled?'Permanently remove your login, profile, chats, tracker and stored CV.':'Remove saved profile, chats, CV filename and applications from this browser.'}</small></div><button class="danger-button" data-action="delete-data">${cloud.enabled?'Delete account':'Delete data'}</button></div><div class="setting-row"><div class="setting-row-copy"><strong>CV handling</strong><small>${cloud.enabled?'Your latest CV (PDF only, up to 1 MB) is parsed in memory, then stored privately in your account. Uploading a new CV replaces it.':'Uploaded CVs are sent to the Hireloom server, parsed in memory and not retained by the app.'}</small></div><span class="tag green">${cloud.enabled?'Private storage':'In-memory processing'}</span></div>`;
  if (state.settingsTab==='language') body=`<h3>Language</h3><div class="setting-row"><div class="setting-row-copy"><strong>Interface language</strong><small>Choose the language used in Hireloom.</small></div><select class="settings-select" disabled><option>English</option></select></div>`;
  if (state.settingsTab==='help') body=`<h3>Help and terms</h3><div class="setting-row"><div class="setting-row-copy"><strong>About this MVP</strong><small>Search uses publicly indexed previews. Results may be incomplete. Only jobs you save or track are kept.</small></div><span class="tag">Demo</span></div><div class="setting-row"><div class="setting-row-copy"><strong>Human review</strong><small>You review your profile, CV edits and application status. Authorization and salary answers are never generated.</small></div></div>`;
  return `<div class="page-head"><div class="page-head-copy"><span class="eyebrow">Account controls</span><h1>Settings</h1><p class="subhead">Manage your profile, privacy and account.</p></div></div><div class="settings-layout"><nav class="card settings-nav">${tabs.map(([id,label])=>`<button class="${state.settingsTab===id?'active':''}" data-settings-tab="${id}">${label}</button>`).join('')}</nav><section class="card settings-content">${body}</section></div>`;
}

function renderPlans() {
  return `<div class="page-head"><h1>Your plan</h1></div>
    <section class="card plan-card current"><h2>Free</h2><ul><li>Search employer job listings</li><li>Tailor and download your CV</li><li>Track your applications</li></ul><span class="plan-label">Current plan</span></section>`;
}

function updateRoleSuggestions(input) {
  const box=input.parentElement.querySelector('.role-suggestions'), query=input.value.trim().toLowerCase(), excluded=new Set((input.dataset.excluded||'').split('|').filter(Boolean));
  const matches=roleOptions.filter((role)=>!excluded.has(role)&&(!query||role.toLowerCase().includes(query))).slice(0,6);
  box.innerHTML=matches.map((role)=>`<button type="button" role="option" data-role-value="${esc(role)}">${esc(role)}</button>`).join('');
  box.classList.toggle('hidden',!matches.length);input.setAttribute('aria-expanded',String(Boolean(matches.length)));
}
function updateLocationSuggestions(input) {
  const box=input.parentElement.querySelector('.role-suggestions'), query=input.value.trim().toLowerCase(), excluded=new Set((input.dataset.excluded||'').split('|').filter(Boolean));
  const matches=locationOptions.filter((location)=>!excluded.has(location)&&(!input.dataset.currentOnly||input.dataset.currentOnly==='false'||!location.startsWith('Remote'))&&(!query||location.toLowerCase().includes(query))).slice(0,6);
  box.innerHTML=matches.map((location)=>`<button type="button" role="option" data-location-value="${esc(location)}">${esc(location)}</button>`).join('');
  box.classList.toggle('hidden',!matches.length);input.setAttribute('aria-expanded',String(Boolean(matches.length)));
}
function attachViewEvents() {
  function addPasswordSaveConsent(form) {
    if(!form||!form.querySelector('input[type="password"]')||form.querySelector('[name="savePassword"]'))return;
    const submit=form.querySelector('.login-submit');
    if(!submit)return;
    const consent=document.createElement('label');
    consent.className='consent-row password-save-consent';
    consent.innerHTML='<input type="checkbox" name="savePassword" /> <span>Allow this browser to save and autofill my password.</span>';
    submit.before(consent);
  }
  function submitAuth(form, handler) {
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      try { await handler(new FormData(form)); }
      catch { authMessage='The account service could not finish this request. Please try again.';render(); }
    });
  }
  const loginForm=$('#login-form');
  addPasswordSaveConsent(loginForm);
  if(loginForm) submitAuth(loginForm,loginUser);
  const forgotForm=$('#forgot-form');
  if(forgotForm) submitAuth(forgotForm,cloudForgotPassword);
  const verifyForm=$('#verify-form');
  if(verifyForm) submitAuth(verifyForm,cloudVerifyCode);
  updateResendButton();
  const resetForm=$('#reset-form');
  addPasswordSaveConsent(resetForm);
  if(resetForm) submitAuth(resetForm,cloudResetPassword);
  const signupForm=$('#signup-form');
  addPasswordSaveConsent(signupForm);
  if(signupForm) submitAuth(signupForm,createAccount);
  const searchForm=$('#search-form');
  if(searchForm) searchForm.addEventListener('submit',(event)=>{event.preventDefault();if(voiceState.status==='listening'){toast('Stop listening and review the transcript before searching.','error');return;}const raw=String(new FormData(searchForm).get('query')||'').trim();if(!raw)return;const fromVoice=voiceState.status==='review';const query=fromVoice?normalizeVoiceQuery(raw):raw;if(fromVoice&&query!==raw)toast('Common Hindi and German job-search terms were normalized for matching.','success');runSearch(query);});
  const languageSelect=$('#voice-language');
  if(languageSelect) languageSelect.addEventListener('change',()=>{voiceLanguage=languageSelect.value;try{localStorage.setItem(VOICE_LANGUAGE_KEY,voiceLanguage);}catch{};});
  const searchInput=$('#search-query');
  if(searchInput) searchInput.addEventListener('input',()=>{if(voiceState.status==='review'){voiceState.queryDraft=searchInput.value;const transcript=$('#voice-transcript');if(transcript)transcript.textContent=voiceState.transcript||searchInput.value;}});
  document.querySelectorAll('.direct-search').forEach(panel=>panel.addEventListener('input',()=>{
    panel.querySelector('.direct-links').innerHTML=directSearchLinks({
      role:panel.querySelector('.direct-role').value,
      location:panel.querySelector('.direct-location').value,
      fresher:panel.dataset.fresher==='true'
    });
  }));
  const promptEdit=$('.prompt-edit-input');
  if(promptEdit) promptEdit.addEventListener('input',()=>{const save=promptEdit.closest('.user-prompt-edit')?.querySelector('[data-action="save-prompt-edit"]');if(save)save.disabled=!promptEdit.value.trim()||promptEdit.value.trim()===promptEdit.dataset.original.trim();});
  const profileForm=$('#profile-form');
  if(profileForm) profileForm.addEventListener('submit',async(event)=>{event.preventDefault();await saveProfile(new FormData(profileForm));});
  $$('[data-role-search]').forEach((input)=>{
    const box=input.parentElement.querySelector('.role-suggestions');
    input.addEventListener('focus',()=>updateRoleSuggestions(input));
    input.addEventListener('input',()=>updateRoleSuggestions(input));
    input.addEventListener('blur',()=>setTimeout(()=>{box.classList.add('hidden');input.setAttribute('aria-expanded','false');},100));
    box.addEventListener('mousedown',(event)=>{const choice=event.target.closest('[data-role-value]');if(!choice)return;event.preventDefault();input.value=choice.dataset.roleValue;box.classList.add('hidden');input.setAttribute('aria-expanded','false');});
  });
  $$('[data-location-search]').forEach((input)=>{
    const box=input.parentElement.querySelector('.role-suggestions');
    input.addEventListener('focus',()=>updateLocationSuggestions(input));
    input.addEventListener('input',()=>updateLocationSuggestions(input));
    input.addEventListener('blur',()=>setTimeout(()=>{box.classList.add('hidden');input.setAttribute('aria-expanded','false');},100));
    box.addEventListener('mousedown',(event)=>{const choice=event.target.closest('[data-location-value]');if(!choice)return;event.preventDefault();input.value=choice.dataset.locationValue;box.classList.add('hidden');input.setAttribute('aria-expanded','false');});
  });
  const upload=$('#cv-upload');
  if(upload) upload.addEventListener('change',()=>handleUpload(upload.files?.[0]));
}

function normalizeVoiceQuery(value) {
  let query=String(value||'');
  const replacements=[
    [/softwareentwickler(?:in)?|software-entwickler(?:in)?/gi,'software developer'],
    [/dateningenieur(?:in)?/gi,'data engineer'],[/datenanalyst(?:in)?|datenanalytiker(?:in)?/gi,'data analyst'],
    [/entwickler(?:in)?/gi,'developer'],[/münchen/gi,'Munich'],[/deutschland/gi,'Germany'],[/englisch/gi,'English'],[/deutsch/gi,'German'],[/(?<![\p{L}\p{M}\p{N}_])(?:stellenangebote|arbeitsplätze|stellen)(?![\p{L}\p{M}\p{N}_])/giu,'jobs'],[/im homeoffice|aus dem homeoffice|von zu hause/gi,'remote'],[/mindestens drei jahre/gi,'3 years'],[/zwei jahre/gi,'2 years'],[/hybrid/gi,'hybrid'],
    [/डेटा\s*इंजीनियर/gu,'data engineer'],[/डेटा\s*(?:एनालिस्ट|विश्लेषक)/gu,'data analyst'],[/सॉफ्टवेयर\s*इंजीनियर/gu,'software engineer'],[/इंजीनियर/gu,'engineer'],[/डेवलपर/gu,'developer'],[/बर्लिन/gu,'Berlin'],[/म्यूनिख/gu,'Munich'],[/जर्मनी/gu,'Germany'],[/भारत/gu,'India'],[/रिमोट|घर\s*से/gu,'remote'],[/हाइब्रिड/gu,'hybrid'],[/अंग्रेज़ी|अंग्रेजी/gu,'English'],[/जर्मन/gu,'German'],[/नौकरी|जॉब|काम/gu,'jobs'],[/तीन\s*साल/gu,'3 years'],[/दो\s*साल/gu,'2 years'],
    [/\bnaukri\b/gi,'jobs'],[/\bkaam\b/gi,'jobs'],[/\bberlin mein\b/gi,'Berlin'],[/\bmunich mein\b/gi,'Munich'],[/\bjarmani\b|\bgermany mein\b/gi,'Germany'],[/\bghar se\b/gi,'remote'],[/\bteen saal\b/gi,'3 years'],[/\bdo saal\b/gi,'2 years']
  ];
  for(const [pattern,replacement] of replacements)query=query.replace(pattern,replacement);
  return query.replace(/\s+/g,' ').trim();
}

function startVoiceSearch() {
  const baseQuery=$('#search-query')?.value.trim()||'';
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){voiceState={status:'error',recognition:null,transcript:'',interim:'',message:'Voice input is not supported in this browser. Type your search instead.',queryDraft:'',baseQuery,lowConfidence:false};render();return;}
  cancelVoiceSearch(false);
  const recognition=new SpeechRecognition();
  voiceState={status:'listening',recognition,transcript:'',interim:'',message:'',queryDraft:baseQuery,baseQuery,lowConfidence:false};
  recognition.lang=voiceLanguage==='en-IN-mixed'?'en-IN':voiceLanguage;
  recognition.continuous=true;recognition.interimResults=true;recognition.maxAlternatives=3;
  recognition.onresult=(event)=>{
    if(voiceState.recognition!==recognition)return;
    const finalParts=[],interimParts=[];let lowConfidence=false;
    for(let i=0;i<event.results.length;i++){
      const result=event.results[i],alternative=result[0];
      if(!alternative)continue;
      if(result.isFinal){finalParts.push(alternative.transcript.trim());if(alternative.confidence>0&&alternative.confidence<0.55)lowConfidence=true;}
      else interimParts.push(alternative.transcript.trim());
    }
    voiceState.transcript=finalParts.join(' ').trim();voiceState.interim=interimParts.join(' ').trim();voiceState.lowConfidence=lowConfidence;
    const input=$('#search-query');
    if(input&&voiceState.transcript)input.value=[voiceState.baseQuery,voiceState.transcript].filter(Boolean).join(' ');
    const output=$('#voice-transcript');if(output)output.textContent=[voiceState.transcript,voiceState.interim].filter(Boolean).join(' ')||'Listening for speech…';
  };
  recognition.onerror=(event)=>{
    if(voiceState.recognition!==recognition)return;
    const messages={
      'not-allowed':'Microphone permission is blocked. Enable it in your browser or type your search.',
      'service-not-allowed':'Speech recognition is blocked by the browser. Type your search instead.',
      'no-speech':'I didn’t catch any speech. Try again or type your search.',
      'audio-capture':'No microphone was found. Connect a microphone or type your search.',
      'network':'The browser speech service is unavailable. Check your connection or type your search.',
      'language-not-supported':'This browser does not support the selected voice language. Choose another language or type your search.'
    };
    voiceState.recognition=null;voiceState.status='error';voiceState.interim='';voiceState.message=messages[event.error]||'Voice input stopped. Try again or type your search.';
    if(state.view==='chat')render();
  };
  recognition.onend=()=>{
    if(voiceState.recognition!==recognition)return;
    voiceState.recognition=null;voiceState.interim='';
    if(voiceState.transcript.trim()){
      voiceState.status='review';voiceState.queryDraft=[voiceState.baseQuery,voiceState.transcript.trim()].filter(Boolean).join(' ');
      voiceState.message=voiceState.lowConfidence?'Some words may be uncertain. Review the transcript before searching.':'Review the transcript before searching.';
    }else{
      voiceState.status='error';voiceState.message='I didn’t catch any speech. Try again or type your search.';
    }
    if(state.view==='chat')render();
  };
  try{recognition.start();render();}
  catch{voiceState.recognition=null;voiceState.status='error';voiceState.message='Could not start voice input. Check microphone permission or type your search.';render();}
}

function stopVoiceSearch() {
  if(!voiceState.recognition)return;
  voiceState.message='Finishing the transcript…';
  const message=$('#voice-message');if(message)message.textContent=voiceState.message;
  try{voiceState.recognition.stop();}catch{voiceState.status='error';voiceState.message='Could not stop voice input. Type your search instead.';render();}
}

function cancelVoiceSearch(shouldRender=true,preserveInput=false) {
  const recognition=voiceState.recognition;
  const queryToKeep=preserveInput?($('#search-query')?.value||voiceState.queryDraft||voiceState.baseQuery||''):'';
  voiceState.recognition=null;
  if(recognition){try{recognition.abort();}catch{}}
  voiceState={status:'idle',recognition:null,transcript:'',interim:'',message:'',queryDraft:'',baseQuery:queryToKeep,lowConfidence:false};
  if(shouldRender&&state.view==='chat')render();
}

function endLocalSession() {
  cancelVoiceSearch(false); session=false; workspaceKey=null; state=initialState();
  resetSearchCaches(); authMode='login'; authMessage=''; closeModal(); render();
}
function finishLogin(account) {
  resetSearchCaches();
  state=loadLocalWorkspace(account);
  authData.lastEmail=account.email;saveAuth();state.profile.email=account.email;state.loggedOut=false;state.view='chat';session=true;persist();authMode='login';authMessage='';if(getChat()?.hasSearch)startChatSearches(getChat());else render();toast('Welcome to your Hireloom workspace.','success');
}
function offerBrowserCredential(email,password,name='',allowed=false) {
  if(!allowed||!window.PasswordCredential||!navigator.credentials?.store)return;
  try {
    const credential=new PasswordCredential({id:email,name:name||email,password});
    void navigator.credentials.store(credential).catch(()=>{});
  } catch {}
}
async function loginUser(formData) {
  if(cloud.enabled)return cloudLogin(formData);
  const email=normalizeEmail(formData.get('email')), password=String(formData.get('password')||'');
  authData.lastEmail=email;saveAuth();
  const account=authData.accounts.find(value=>value.email===email);
  if(!account){authMessage='No local account exists for that email. Create an account first.';render();return;}
  try {
    const hash=await passwordHash(password,fromHex(account.salt),account.iterations);
    if(!sameHash(hash,account.hash)){authMessage='That password does not match this local account.';render();return;}
    offerBrowserCredential(email,password,account.name,formData.get('savePassword')==='on');
    finishLogin(account);
  } catch(error) { authMessage=error.message||'Could not verify this password in the current browser.';render(); }
}
async function createAccount(formData) {
  if(cloud.enabled)return cloudSignup(formData);
  const name=String(formData.get('name')||'').trim(),email=normalizeEmail(formData.get('email'));
  const password=String(formData.get('password')||''),confirm=String(formData.get('confirm')||'');
  authDraft={name,email};
  if(!formData.get('localConsent')){authMessage='Confirm that you understand this local demo stores account data in this browser.';render();return;}
  if(password.length<8){authMessage='Use a password with at least 8 characters.';render();return;}
  if(password!==confirm){authMessage='The passwords do not match.';render();return;}
  if(authData.accounts.some(value=>value.email===email)){authMessage='An account for this email already exists. Log in instead.';render();return;}
  try {
    const salt=crypto.getRandomValues(new Uint8Array(16)),iterations=210000;
    const account={name,email,salt:toHex(salt),hash:await passwordHash(password,salt,iterations),iterations,createdAt:new Date().toISOString()};
    authData.accounts.push(account);authData.lastEmail=email;saveAuth();
    offerBrowserCredential(email,password,name,formData.get('savePassword')==='on');
    finishLogin(account);
  } catch(error) { authMessage=error.message||'Could not create the local account.';render(); }
}

// ---- Cloud accounts (Supabase). Only used when public/config.js is filled in. ----
if (cloud.enabled) {
  cloud.onUserChange = id => {
    if (session && workspaceUserId && workspaceUserId!==id) {
      cancelVoiceSearch(false);session=false;workspaceUserId=null;state=initialState();
      resetSearchCaches();closeModal();authMode='login';authMessage='Your sign-in changed. Log in to open your workspace.';render();
    }
  };
}
if(cloud.enabled)cloud.onSyncError=error=>toast(error.message || 'Sync failed. Export your workspace to keep a copy.','error');
function syncSnapshot() {
  // Keep completed replies across devices. Cap listing previews to leave space in the workspace row.
  const wanted=new Set([...state.savedJobs,...state.applications.map((app)=>app.jobId),...state.cvVersions.map((version)=>version.jobId)]);
  const pinnedJobs=[...wanted].map((id)=>getJob(id)).filter(Boolean);
  const {pendingCvDraft,sidebarOpen,...rest}=state;
  let remainingBytes=512000;
  const encoder=new TextEncoder();
  const chats=state.chats.map(chat=>{
    const turns=(chat.turns||[]).map(turn=>({...turn,jobs:[]}));
    for(let i=turns.length-1;i>=0;i--){
      for(const job of chat.turns[i].jobs||[]){
        const bytes=encoder.encode(JSON.stringify(job)).length;
        if(bytes>remainingBytes)break;
        turns[i].jobs.push(job);remainingBytes-=bytes;
      }
    }
    return {...chat,turns};
  });
  return {...rest,pinnedJobs,chats};
}
function resetSearchCaches() {
  searchPreviews=new WeakMap();
  pendingCvFile=null;pendingConsentFile=null;editingPromptTurnId=null;pendingDeleteChatId=null;
}
async function enterCloudWorkspace(user,fallbackName='') {
  let remote=null;
  try { remote=await cloud.pull(user.id); }
  catch(error) { authMessage='Your saved workspace could not be loaded. Check your connection and log in again.';render();return; }
  // Replace whatever this browser held, so two accounts never mix on a shared device.
  try { state=remote?normalizeState(remote):newWorkspace(user.name||fallbackName,user.email); }
  catch { authMode='login'; authMessage='Your saved workspace could not be read.'; render(); return; }
  const name=user.name||fallbackName;
  const needsName=!!name&&!String(state.profile.name||'').trim();
  const needsInitialSave=!remote||needsName||state.profile.email!==user.email;
  if(needsName)state.profile.name=name;
  workspaceUserId=user.id;workspaceKey=null;
  state.profile.email=user.email;state.loggedOut=false;state.view='chat';
  resetSearchCaches();
  session=true;authMode='login';authMessage='';authData.lastEmail=user.email;saveAuth();
  if(needsInitialSave)persist();
  if(getChat()?.hasSearch)startChatSearches(getChat());else render();
  toast('Welcome to your Hireloom workspace.','success');
}
async function cloudLogin(formData) {
  const email=normalizeEmail(formData.get('email')),password=String(formData.get('password')||'');
  authData.lastEmail=email;saveAuth();
  const button=$('.login-submit');if(button){button.disabled=true;button.textContent='Logging in…';}
  const result=await cloud.signIn(email,password);
  if(result.needsConfirmation){
    authDraft={name:'',email};authMode='confirm-signup';
    authMessage='Your email still needs confirmation. Enter your code or request a new one.';
    render();return;
  }
  if(result.error){authMessage=result.error;render();return;}
  offerBrowserCredential(email,password,result.user?.name,formData.get('savePassword')==='on');
  await enterCloudWorkspace(result.user);
}
async function cloudSignup(formData) {
  const name=String(formData.get('name')||'').trim(),email=normalizeEmail(formData.get('email'));
  const password=String(formData.get('password')||''),confirm=String(formData.get('confirm')||'');
  authDraft={name,email};
  if(!formData.get('localConsent')){authMessage='Confirm that you agree to Hireloom storing your profile, searches and CV in your account.';render();return;}
  if(password.length<8){authMessage='Use a password with at least 8 characters.';render();return;}
  if(password!==confirm){authMessage='The passwords do not match.';render();return;}
  const button=$('.login-submit');if(button){button.disabled=true;button.textContent='Creating account…';}
  const result=await cloud.signUp(email,password,name);
  if(result.error){authMessage=result.error;render();return;}
  authData.lastEmail=email;saveAuth();
  offerBrowserCredential(email,password,name,formData.get('savePassword')==='on');
  startCodeCooldown(codeRequestKey('confirm-signup',email));
  authMode='confirm-signup';authMessage='';render();
}
const codeDeadlines=new Map();
const codeRequests=new Set();
let resendTimer;
function codeRequestKey(mode,email) {
  return `hireloom-code:${mode}:${normalizeEmail(email)}`;
}
function startCodeCooldown(key,seconds=60) {
  const until=Date.now()+seconds*1000;
  codeDeadlines.set(key,until);
  try { sessionStorage.setItem(key,String(until)); } catch {}
}
function secondsUntilResend(key) {
  let until=codeDeadlines.get(key)||0;
  try { until=Math.max(until,Number(sessionStorage.getItem(key))||0); } catch {}
  return Math.max(0,Math.ceil((until-Date.now())/1000));
}
function updateResendButton() {
  clearTimeout(resendTimer);
  const button=$('#resend-code');
  if(!button)return;
  const key=codeRequestKey(authMode,authDraft.email||authData.lastEmail);
  const seconds=secondsUntilResend(key), sending=codeRequests.has(key);
  button.disabled=sending||seconds>0||$('#verify-form .login-submit').disabled;
  button.textContent=sending?'Sending…':seconds?`Send a new code in ${seconds}s`:'Send a new code';
  if(seconds)resendTimer=setTimeout(updateResendButton,1000);
}
async function requestEmailCode(mode,email,first=false) {
  const key=codeRequestKey(mode,email);
  if(codeRequests.has(key))return;
  if(secondsUntilResend(key)){
    if(first){authMode=mode;authMessage='Enter the latest code from your inbox.';render();}
    return;
  }
  const screen=authMode, form=first?$('#forgot-form'):$('#verify-form');
  const submit=form.querySelector('.login-submit');
  codeRequests.add(key);
  submit.disabled=true;
  if(first)submit.textContent='Sending…';
  updateResendButton();
  let result;
  try {
    result=mode==='confirm-signup'?await cloud.resendSignupCode(email):await cloud.requestResetCode(email);
    if(!result.error)startCodeCooldown(key);
    else if(result.retryAfter)startCodeCooldown(key,result.retryAfter);
  } catch {
    result={error:'Could not reach the email service. Check your connection and try again.'};
  } finally {
    codeRequests.delete(key);
  }
  if(state.view!=='login'||authMode!==screen||authDraft.email!==email)return;
  authMessage=result.error||(mode==='confirm-signup'
    ?'✓ Request accepted. If your signup is awaiting confirmation, check your inbox and spam for the latest code. If you already confirmed your email, log in.'
    :'✓ If an account exists for this email, check your inbox and spam for the latest reset code.');
  if(first){
    if(!result.error||result.retryAfter)authMode=mode;
    render();
  } else {
    $('#code-feedback').innerHTML=authMessageHtml();
    $('#verify-form .login-submit').disabled=false;
    updateResendButton();
  }
}
async function cloudForgotPassword(formData) {
  const email=normalizeEmail(formData.get('email'));
  authDraft={name:'',email};authData.lastEmail=email;saveAuth();
  if(!email){authMessage='Enter the email address for your account.';render();return;}
  await requestEmailCode('verify',email,true);
}
async function cloudVerifyCode(formData) {
  if(codeRequests.has(codeRequestKey(authMode,authDraft.email||authData.lastEmail)))return;
  const email=authDraft.email||authData.lastEmail,code=String(formData.get('code')||'').replace(/\s+/g,'');
  if(authMode!=='confirm-signup'&&!/^\d{6,10}$/.test(code)){authMessage='Enter the numeric code from the email.';render();return;}
  const button=$('.login-submit');if(button){button.disabled=true;button.textContent='Verifying…';}
  if(authMode==='confirm-signup'){
    document.querySelectorAll('.logged-out-card [data-action]').forEach(action=>{action.disabled=true;});
    const result=await cloud.verifySignupCode(email,code);
    if(result.error){authMessage=result.error;render();return;}
    authMode='login';authMessage='✓ Email confirmed. Log in with your password.';
    render();
    return;
  }
  const result=await cloud.verifyResetCode(email,code);
  if(result.error){authMessage=result.error;render();return;}
  authMode='reset';authMessage='';render();
}
async function cloudResetPassword(formData) {
  const password=String(formData.get('password')||''),confirm=String(formData.get('confirm')||'');
  if(password.length<8){authMessage='Use a password with at least 8 characters.';render();return;}
  if(password!==confirm){authMessage='The passwords do not match.';render();return;}
  const button=$('.login-submit');if(button){button.disabled=true;button.textContent='Updating…';}
  const result=await cloud.updatePassword(password);
  if(result.error){authMessage=result.error;render();return;}
  offerBrowserCredential(authDraft.email||authData.lastEmail,password,result.user?.name,formData.get('savePassword')==='on');
  authMode='login';authMessage='✓ Password updated. Log in with your new password.';render();
}
async function cloudLogout() {
  cancelVoiceSearch(false);
  try { await cloud.signOut(); }
  catch { closeModal(); toast('Logout could not finish. Check your connection and try again.', 'error'); return; }
  workspaceUserId=null;
  session=false;
  try{localStorage.removeItem(STORAGE_KEY);}catch{}
  state=initialState();resetSearchCaches();authMode='login';authMessage='';
  closeModal();render();
}
async function cloudDeleteAccount(email) {
  const {cleanupPending}=await cloud.deleteAccount(workspaceUserId,email);
  cancelVoiceSearch(false);session=false;workspaceUserId=null;
  try{localStorage.removeItem(STORAGE_KEY);}catch{}
  state=initialState();authData={...authData,lastEmail:''};authDraft={name:'',email:''};saveAuth();resetSearchCaches();authMode='login';
  authMessage=cleanupPending
    ? 'Your account was deleted, but the stored CV could not be removed. Contact Hireloom support for cleanup.'
    : '✓ Your account and data were deleted.';
  closeModal();render();
}

const deletionReasons=[
  'I found a job', 'I am no longer looking for a job', 'I did not find relevant jobs',
  'I had trouble using Hireloom', 'Privacy concerns', 'Other', 'Prefer not to say',
];

function showAccountDeletion() {
  openModal(`<h2>Delete your account?</h2>
    <form id="delete-account-form">
      <div class="field"><label for="delete-reason">Reason for deleting</label>
        <select id="delete-reason" name="reason" required><option value="">Select a reason</option>${deletionReasons.map(reason=>`<option>${esc(reason)}</option>`).join('')}</select>
      </div>
      <div class="field"><label for="delete-email">Type your account email to confirm</label>
        <input id="delete-email" name="email" type="email" autocomplete="off" required />
      </div>
      <p id="delete-account-status" role="status"></p>
      <div class="modal-actions"><button type="button" class="secondary-button" data-action="close-modal">Cancel</button>
        <button type="submit" class="danger-button" disabled>Delete account</button></div>
    </form>`);
  const form=$('#delete-account-form');
  const status=$('#delete-account-status');
  const submit=form.querySelector('[type="submit"]');
  const matchesEmail=()=>normalizeEmail(form.elements.email.value)===normalizeEmail(authData.lastEmail)&&!!authData.lastEmail;
  const ready=()=>matchesEmail()&&form.elements.email.validity.valid&&deletionReasons.includes(form.elements.reason.value);
  form.addEventListener('input',()=>{
    status.textContent=form.elements.email.value&&!matchesEmail()?'Enter the email address you use to sign in.':'';
    submit.disabled=!ready();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!ready())return;
    confirmAccountDeletion(normalizeEmail(form.elements.email.value));
  });
  form.elements.reason.focus();
}

function confirmAccountDeletion(email) {
  openModal(`<h2>Permanently delete your account?</h2>
    <p class="modal-copy">This permanently deletes your login, profile, chats, saved jobs, applications and stored CVs from Hireloom. This cannot be undone.</p>
    <p id="delete-account-status" role="status"></p>
    <div class="modal-actions">
      <button type="button" class="secondary-button" data-action="close-modal">Cancel</button>
      <button type="button" class="danger-button" id="delete-account-yes">Yes, delete my account</button>
    </div>`);
  const status=$('#delete-account-status');
  const yes=$('#delete-account-yes');
  const cancel=$('#modal-root [data-action="close-modal"]');
  cancel.focus();
  yes.addEventListener('click',async ()=>{
    if(yes.disabled)return;
    yes.disabled=cancel.disabled=true;
    status.textContent='Deleting your account…';
    try{
      if(cloud.enabled)await cloudDeleteAccount(email);
      else deleteLocalAccount();
    }catch(error){
      status.textContent='Could not delete your account. '+(error.message||'Try again.');
      yes.disabled=cancel.disabled=false;
    }
  });
}

function deleteLocalAccount() {
  localStorage.removeItem(workspaceKey);
  if(normalizeEmail(JSON.parse(localStorage.getItem(STORAGE_KEY)||'null')?.profile?.email)===authData.lastEmail)localStorage.removeItem(STORAGE_KEY);
  authData.accounts=authData.accounts.filter(account=>account.email!==authData.lastEmail);
  authData.lastEmail='';saveAuth();endLocalSession();
  toast('Your local account and workspace were deleted.','success');
}
async function storeCvFile(file) {
  try {
    const owner=state, path=await cloud.uploadCv(file,workspaceUserId);
    if(!session||owner!==state)return;
    state.profile.cvPath=path;state.profile.cvStoredAt=new Date().toISOString();persist();
    if(state.view==='profile')render();
    toast('CV saved to your account.','success');
  } catch(error) { toast('Profile updated, but the CV file could not be saved: '+(error.message||'try again'),'error'); }
}
async function downloadStoredCv() {
  const p=state.profile;if(!p.cvPath)return;
  try {
    const url=await cloud.signedCvUrl(p.cvPath,p.cvName||'cv');
    const link=document.createElement('a');link.href=url;link.rel='noopener';link.click();
  } catch(error) { toast('Could not download your CV: '+(error.message||'try again'),'error'); }
}

function resolveFollowup(prompt, previous) {
  if (!previous) return prompt;
  const filter = prompt.trim().replace(/[?.!]+$/, '').replace(/^(?:what about|how about|show me|only|just)\s+/i, '').trim();
  const combined = filter.match(/^(remote|hybrid|on-?site)\s+(?:ones?\s+)?((?:in|near|around)\s+.+)$/i);
  if(combined&&queryLocationTerms(combined[2]).length) {
    return resolveFollowup(combined[1],resolveFollowup(combined[2],previous));
  }
  const mode = filter.match(/^(remote|hybrid|on-?site)(?:\s+(?:ones|jobs|roles|positions|only))?$/i);
  const place = filter.match(/^(in|near|around)\s+(.+)$/i);
  const years = filter.match(/^(?:(?:i have|with|for)\s+)?(\d{1,2}(?:\s*[-–—]\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?))(?:\s+(?:of\s+)?experience)?$/i);
  const levelPattern = /\b(?:junior|senior|entry[- ]level|mid[- ]level|fresh graduates?|graduates?|internship|freshers?|no (?:prior )?experience)\b/gi;
  const level = filter.match(/^(?:for\s+)?(junior|senior|entry[- ]level|mid[- ]level|fresh graduates?|graduates?|internship|freshers?|no (?:prior )?experience)(?:\s+(?:ones|jobs|roles|positions|only))?$/i);
  const fresher = level && /^(?:fresh|no )/i.test(level[1]);
  if (years || level) {
    let base = previous;
    if (years || fresher) base = base.replace(/\b(?:(?:i have|with|for)\s+)?\d{1,2}(?:\s*[-–—]\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?)\b(?:\s+(?:of\s+)?experience)?/gi, ' ');
    if (level) base = base.replace(levelPattern, ' ');
    return (base + ' ' + (years ? 'with ' + years[1] + ' experience' : level[1])).replace(/\s+/g, ' ').trim();
  }
  if (mode) {
    const base = previous.replace(/\b(?:remote|hybrid|on-?site|in-office)\b/gi, ' ').trim();
    return (base + ' ' + mode[1]).replace(/\s+/g, ' ').trim();
  }
  if (place && queryLocationTerms(filter).length) {
    let base = previous;
    for (const old of queryLocationTerms(previous).sort((a,b)=>b.length-a.length)) {
      const literal = old.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
      base = base.replace(new RegExp('\\b(?:(?:based in|located in|in|near|around)\\s+)?'+literal+'\\b','gi'), ' ');
    }
    return (base.trim() + ' in ' + place[2]).replace(/\s+/g, ' ').trim();
  }
  return prompt;
}

function runSearch(query) {
  if($('#search-query'))$('#search-query').value='';
  cancelVoiceSearch(false);
  let chat=getChat();
  if(!chat) {
    chat={id:`chat-${crypto.randomUUID()}`,title:'New search',date:'Today',query:'',hasSearch:false,turns:[]};
    state.chats.unshift(chat);state.activeChatId=chat.id;
  }
  chat.turns=Array.isArray(chat.turns)?chat.turns:[];
  const turn=makeSearchTurn(query,`turn-${crypto.randomUUID()}`);
  const previous = latestTurn(chat);
  turn.searchQuery=resolveFollowup(query,previous?.searchQuery||previous?.query);
  turn.status='loading';chat.turns.push(turn);chat.query=query;
  if(chat.turns.length===1)chat.title=query.length>33?`${query.slice(0,32)}…`:query;
  chat.date='Today';chat.hasSearch=true;state.view='chat';persist();startLiveSearch(chat,false,turn.id);
}
// Editing a prompt rewrites that same turn and re-runs its search, so no new prompt or response is added.
function editPromptInPlace(chat,turn,query) {
  cancelVoiceSearch(false);
  const previous=chat.turns[chat.turns.indexOf(turn)-1];
  turn.query=query;turn.searchQuery=resolveFollowup(query,previous?.searchQuery||previous?.query);
  const changedIndex=chat.turns.indexOf(turn);
  for(let index=changedIndex+1;index<chat.turns.length;index++){
    const item=chat.turns[index],prior=chat.turns[index-1];
    const resolved=resolveFollowup(item.query,prior?.searchQuery||prior?.query);
    if(resolved!==item.searchQuery){item.searchQuery=resolved;startLiveSearch(chat,true,item.id);}
  }
  if(chat.turns[0]===turn)chat.title=query.length>33?`${query.slice(0,32)}…`:query;
  if(chat.turns[chat.turns.length-1]===turn)chat.query=query;
  startLiveSearch(chat,true,turn.id);
}
function copyPromptText(query) {
  if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(query);
  const field=document.createElement('textarea');field.value=query;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();
  const copied=document.execCommand('copy');field.remove();return copied?Promise.resolve():Promise.reject(new Error('Clipboard access is unavailable.'));
}
function startChatSearches(chat) {
  if(chat && state.view==='chat')render();
}
function renderSearchResults(turn) {
  const entry=searchPreviews.get(turn);
  if(!entry)return '';
  const label=[entry.role,entry.location,entry.filters].filter(Boolean).join(' · ');
  const message=entry.loading?'Searching public listings…':entry.error||
    (entry.jobs.length?`${entry.jobs.length} job preview${entry.jobs.length===1?'':'s'} · Check availability on the listing site.`:'No matching public listings found. Try another role or search the sites directly.');
  return `<p class="upload-note">${esc(label)}</p><p>${esc(message)}</p>${entry.jobs.length?`<div class="result-list">${entry.jobs.map(renderJobCard).join('')}</div>`:''}`;
}

async function startLiveSearch(chat,force=false,turnId=null,override=null) {
  const turn=chat?.turns?.find(item=>item.id===turnId)||latestTurn(chat);
  if(!turn||(!force&&turn.resultsCaptured))return;
  const query=turn.searchQuery||turn.query;
  const terms=directSearchTerms(query);
  const {role,location}=override||terms;
  const mode=query.match(/\b(remote|hybrid|on-?site)\b/i)?.[0]||'';
  const level=terms.fresher?'fresher':query.match(/\b(junior|senior|internship|mid[- ]level)\b/i)?.[0]||'';
  const years=query.match(/\b\d{1,2}(?:\s*[-–]\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?)\b/i)?.[0]||'';
  const filters=[mode,level,years].filter(Boolean).join(' ');
  searchPreviews.get(turn)?.controller.abort();
  const controller=new AbortController();
  const entry={role,location,filters,loading:true,controller,jobs:[]};
  searchPreviews.set(turn,entry);
  if(!turn.jobs?.length)Object.assign(turn,{status:'external',response:'',resultsCaptured:true});
  persist();
  if(state.activeChatId===chat.id&&state.view==='chat')render();
  const timer=setTimeout(()=>controller.abort(),21000);
  try {
    const headers={'Content-Type':'application/json'};
    if(cloud.enabled){
      const token=await cloud.searchToken();
      if(!token)throw Error();
      headers.Authorization='Bearer '+token;
    }
    const response=await fetch('/api/search-jobs',{method:'POST',headers,signal:controller.signal,
      body:JSON.stringify({role,location,filters})});
    const payload=await response.json();
    if(!response.ok)entry.error=payload.error||'Search is unavailable.';
    else if(Array.isArray(payload.jobs))entry.jobs=payload.jobs;
    else throw Error();
  }catch{
    entry.error='Could not load job previews. Retry or use the direct links.';
  }finally{
    clearTimeout(timer);
    entry.loading=false;
    if(searchPreviews.get(turn)===entry&&state.activeChatId===chat.id&&state.view==='chat'){
      const section=$$('.conversation-turn').find(node=>node.dataset.turnId===turn.id);
      const target=section?.querySelector('.search-previews');
      if(target)target.innerHTML=renderSearchResults(turn);
    }
  }
}
function toast(message,type='') {
  const region=$('#toast-region'), item=document.createElement('div');
  item.className=`toast ${type}`;item.textContent=message;region.append(item);setTimeout(()=>item.remove(),3000);
}
function openModal(markup) { $('#modal-root').innerHTML=`<div class="modal" role="dialog" aria-modal="true">${markup}</div>`; }
function closeModal() { pendingConsentFile=null;$('#modal-root').innerHTML=''; }
function showSearchEdit() {
  const query=latestQuery();
  openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Continue this conversation</span><h2>Refine with a new prompt</h2><p class="modal-copy">This adds a follow-up prompt and response. Earlier messages and results stay in the conversation.</p><form id="edit-search-form"><div class="field" style="margin-top:14px"><label for="edit-query">Follow-up prompt</label><textarea id="edit-query" name="query" required>${esc(query)}</textarea></div><div class="modal-actions"><button type="button" class="secondary-button" data-action="close-modal">Cancel</button><button class="primary-button">Send follow-up</button></div></form>`);
  $('#edit-search-form').addEventListener('submit',(event)=>{event.preventDefault();const q=new FormData(event.currentTarget).get('query');closeModal();runSearch(q);});
}
function showMoreFilters() {
  const query=latestQuery();
  const mode=/remote/i.test(query)?'Remote':/hybrid/i.test(query)?'Hybrid':/onsite/i.test(query)?'Onsite':'';
  const location=(queryLocationTerms(query).length?queryLocationTerms(query):profileLocationTerms()).join(', ');
  const language=['English','German','French','Spanish'].find((value)=>query.toLowerCase().includes(value.toLowerCase()))||'';
  openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Search preferences</span><h2>More filters</h2><p class="modal-copy">These apply only to this search. Remote roles are checked against the countries they allow.</p><form id="filters-form"><div class="field" style="margin-top:15px"><label>Work mode</label><select name="mode"><option value="">Any mode</option>${['Remote','Hybrid','Onsite'].map((v)=>`<option ${mode===v?'selected':''}>${v}</option>`).join('')}</select></div><div class="field" style="margin-top:11px"><label for="filter-location">City, country or region</label><input id="filter-location" name="location" value="${esc(location)}" placeholder="e.g., Bengaluru, India or London"></div><div class="field" style="margin-top:11px"><label>Working language</label><select name="language"><option value="">Any language</option>${['English','German','French','Spanish'].map((v)=>`<option ${language===v?'selected':''}>${v}</option>`).join('')}</select></div><div class="modal-actions"><button type="button" class="secondary-button" data-action="close-modal">Cancel</button><button class="primary-button">Apply filters</button></div></form>`);
  $('#filters-form').addEventListener('submit',(event)=>{event.preventDefault();const values=new FormData(event.currentTarget);const locationTokens=new Set([...queryLocationTerms(query),...profileLocationTerms()].flatMap(tokensForSearch));const base=tokensForSearch(query).filter((word)=>!locationTokens.has(word)&&!['remote','hybrid','onsite','english','german','french','spanish'].includes(word)).join(' ');const location=String(values.get('location')||'').trim();const q=[base,values.get('mode'),values.get('language'),location?`in ${location}`:''].filter(Boolean).join(' ');closeModal();runSearch(q||'Data jobs');});
}

function openApply(job) {
  const approved=state.cvVersions.find((version)=>version.jobId===job.id&&version.approved);
  const cvVersion=approved?.version||state.profile.cvVersion||1;
  if(job.source==='External') {
    openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Assisted apply</span><h2>Record an external handoff</h2><p class="modal-copy">${esc(job.title)} · ${esc(job.company)}</p><div class="modal-section"><h4>CV version</h4><p>Hireloom CV v${cvVersion}</p></div><div class="modal-section"><h4>External listing</h4><p>This demo records a handoff locally. It does not open the company site or submit your details.</p></div><div class="modal-actions"><button class="secondary-button" data-action="close-modal">Cancel</button><button class="primary-button" data-action="record-handoff" data-id="${esc(job.id)}">Record handoff</button></div>`);return;
  }
  const country=jobCountry(job);
  openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Review and submit</span><h2>Confirm your application</h2><p class="modal-copy">${esc(job.title)} · ${esc(job.company)}</p><div class="modal-section"><h4>CV version used</h4><p>Hireloom CV v${cvVersion}${approved?' · tailored and approved':' · current profile version'}</p></div><div class="modal-section"><h4>Work authorization · ${esc(country)}</h4><div class="field" style="margin-top:7px"><label for="work-auth">Select your answer for this application</label><select id="work-auth" required><option value="">Choose an answer</option><option>I am authorized to work</option><option>I need sponsorship</option><option>I prefer to answer with the company</option></select></div><p style="margin-top:8px">You choose this answer yourself. Hireloom never fills it in automatically.</p></div><div class="modal-section"><h4>Demo submission</h4><p>The application will be added to your local tracker. This seeded role is not connected to the company, so nothing is sent externally.</p></div><div class="modal-actions"><button class="secondary-button" data-action="close-modal">Cancel</button><button class="primary-button" data-action="submit-application" data-id="${esc(job.id)}">Save application</button></div>`);
}

function addHistory(app,status) {
  if(app.status===status)return;
  app.status=status;
  (app.history ||= []).push({status,date:new Date().toISOString()});
}
function submitApplication(jobId) {
  const job=getJob(jobId), answer=$('#work-auth')?.value;
  if(!job){closeModal();toast('This listing is unavailable.');return;}
  if(!answer){toast('Choose your work authorization answer or prefer to answer with the company.','error');return;}
  const approved=state.cvVersions.find((version)=>version.jobId===job.id&&version.approved);
  const existing=state.applications.find((app)=>app.jobId===job.id);
  if(existing){existing.workAuthorization=answer;}
  else state.applications.unshift({id:`app-${Date.now()}`,jobId:job.id,title:job.title,company:job.company,source:job.source,cvVersion:approved?.version||state.profile.cvVersion||1,status:'Applied',createdAt:new Date().toISOString(),workAuthorization:answer,history:[{status:'Applied',date:new Date().toISOString()}]});
  persist();closeModal();state.view='tracker';state.trackerFilter='All';render();toast('Application saved to your local tracker.','success');
}
function recordHandoff(jobId) {
  const job=getJob(jobId), approved=state.cvVersions.find((version)=>version.jobId===job.id&&version.approved);
  rememberJob(job);
  const existing = state.applications.find(app=>app.jobId===jobId);
  if (!existing) {
    const now = new Date().toISOString();
    state.applications.unshift({id:crypto.randomUUID(),jobId,title:job.title,company:job.company,source:'External',
      sourceName:job.source,jobUrl:job.url||'',cvVersion:approved?.version||state.profile.cvVersion||1,
      status:'Opened',createdAt:now,history:[{status:'Opened',date:now}]});
  } else if(existing.status==='Not applied') {
    addHistory(existing,'Opened');
  }
  persist();
  if(!existing||['Opened','Not sure'].includes(existing.status))openExternalFollowup(jobId);
  else toast('Already in your tracker.');
}
function openExternalFollowup(jobId) {
  const job=getJob(jobId), app=state.applications.find((item)=>item.jobId===jobId);
  openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Application tracker</span><h2>Did you apply?</h2><p class="modal-copy">${esc(job.title)} · ${esc(job.company)}</p><p class="modal-copy">The external listing handoff has been recorded. Update the status whenever you know.</p><div class="modal-actions" style="justify-content:flex-start"><button class="secondary-button" data-action="external-answer" data-id="${app.id}" data-answer="Not applied">No</button><button class="secondary-button" data-action="close-modal">Later</button><button class="primary-button" data-action="external-answer" data-id="${app.id}" data-answer="Applied">Yes, I applied</button></div>`);
}
function updateExternalAnswer(appId,answer) {
  const app=state.applications.find((item)=>item.id===appId);if(!app)return;
  addHistory(app,answer==='Applied'?'Applied':'Not applied');persist();closeModal();render();toast(answer==='Applied'?'Application status updated.':'Saved. You can update this later.','success');
}

function syncProfileForm(formData) {
  const p=state.profile;
  ['name','phone','location','gender','dob','summary','title','interestedLocation','scope','relocation','salary','currentSalary'].forEach((key)=>{if(formData.has(key))p[key]=String(formData.get(key)).trim();});
  if(formData.has('roles'))p.roles=toList(formData.get('roles'));
  if(formData.has('experienceCount')){const count=Math.min(20,Math.max(0,Number(formData.get('experienceCount'))||0));p.experience=Array.from({length:count},(_,index)=>({title:String(formData.get(`experienceTitle${index}`)||'').trim(),company:String(formData.get(`experienceCompany${index}`)||'').trim(),dates:String(formData.get(`experienceDates${index}`)||'').trim(),detail:String(formData.get(`experienceDetail${index}`)||'').trim()})).filter((experience)=>Object.values(experience).some(Boolean));}
  if(formData.has('educationCount')){const count=Math.min(20,Math.max(0,Number(formData.get('educationCount'))||0));p.educationEntries=Array.from({length:count},(_,index)=>({qualification:String(formData.get(`educationQualification${index}`)||'').trim(),institution:String(formData.get(`educationInstitution${index}`)||'').trim(),dates:String(formData.get(`educationDates${index}`)||'').trim(),details:String(formData.get(`educationDetails${index}`)||'').trim()})).filter((entry)=>Object.values(entry).some(Boolean));p.education=educationSummary(p.educationEntries);}
  if(formData.has('languageCount')){const count=Math.min(20,Math.max(0,Number(formData.get('languageCount'))||0));p.languageEntries=Array.from({length:count},(_,index)=>({name:String(formData.get(`languageName${index}`)||'').trim(),proficiency:String(formData.get(`languageProficiency${index}`)||'').trim()})).filter((entry)=>Object.values(entry).some(Boolean));p.languages=languageSummary(p.languageEntries);}
  if($('#profile-form input[name="workModes"]'))p.workModes=formData.getAll('workModes');
}
function syncVisibleProfileForm() { const form=$('#profile-form');if(form)syncProfileForm(new FormData(form)); }
async function saveProfile(formData) {
  syncProfileForm(formData);
  persist();
  if(cloud.enabled&&workspaceUserId){
    try{await cloud.flush();}
    catch(error){render();toast('Cloud save failed. Export your edits in Settings, then reload and retry.','error');return;}
  }
  render();const saved=$('#profile-saved');if(saved)saved.classList.remove('hidden');toast(cloud.enabled?'Profile saved to your account.':'Profile saved in this browser.','success');
}
function handleUpload(file) {
  const input=$('#cv-upload');if(input)input.value='';  // lets the same file be chosen again later
  if(!file)return;
  if(file.size>1*1024*1024){toast('That file is over the 1 MB limit.','error');return;}
  const ext=file.name.split('.').pop().toLowerCase();
  if(ext!=='pdf'){toast('Only PDF CVs are accepted. Save your CV as a PDF and upload that file.','error');return;}
  // Nothing is read or sent anywhere until the person says yes.
  pendingConsentFile=file;
  openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Before we read your CV</span><h2>Do you want Hireloom to read this CV?</h2><p class="muted"><strong>${esc(file.name)}</strong></p><div class="modal-section"><h4>If you choose yes</h4><p class="muted">The file is sent to Hireloom to read its text in memory and suggest your profile details. You review every detail before anything is saved${cloud.enabled?', and your latest CV is then stored privately in your account':''}.</p></div><div class="modal-section"><h4>If you choose no</h4><p class="muted">The CV is not read, sent or kept. Your profile stays as it is and you enter your details by hand.</p></div><div class="modal-actions"><button class="secondary-button" type="button" data-action="decline-cv-parse">No, I’ll enter details myself</button><button class="primary-button" type="button" data-action="accept-cv-parse">Yes, read my CV</button></div>`);
}
function parseCvFile(file) {
  const owner=state, request=++cvRequest;
  if(!file)return;
  $('#cv-file-name').textContent=file.name;$('#cv-status').textContent='Uploading your CV for in-memory parsing…';
  const form=new FormData();form.append('file',file);
  fetch('/api/parse-cv',{method:'POST',body:form}).then(async(response)=>{const body=await response.json();if(!response.ok)throw new Error(body.error||'CV parsing failed.');return body;}).then((draft)=>{
    if(!session||owner!==state||request!==cvRequest)return;
    state.pendingCvDraft={fileName:file.name,draft};pendingCvFile=file;
    if(state.view==='profile'){render();showCvDraftReview();}
  }).catch((error)=>{ if(!session||owner!==state||request!==cvRequest)return;const status=$('#cv-status');if(status)status.textContent=`${file.name} · ${error.message}`;toast(error.message,'error'); });
}
function declineCvParse() {
  state.profileTab='about';render();
  const status=$('#cv-status');if(status)status.textContent='CV not read. Enter your details below, then save your profile.';
  const name=$('#p-name');if(name){name.scrollIntoView({behavior:'smooth',block:'center'});name.focus({preventScroll:true});}
  toast('Your CV was not read. Fill in your profile details by hand.');
}
function showCvDraftReview() {
  const pending=state.pendingCvDraft;if(!pending)return;
  const d=pending.draft;
  const groups=[
    ['About you',[
      ['name','Full name',d.name],['phone','Phone number',d.phone],['location','Current location',d.location],
      ['gender','Gender',d.gender],['dob','Date of birth',d.dob],['summary','Profile summary',d.summary]
    ]],
    ['Career',[
      ['title','Current / target role',d.title],['roles','Interested roles',d.roles],['languages','Languages and proficiency',d.languages],
      ['education','Education',d.education],['skills','Skills',d.skills],['achievements','Achievements',d.achievements],['certifications','Certifications',d.certifications]
    ]],
    ['Job preferences',[
      ['interestedLocation','Interested locations',d.interestedLocation],['workModes','Work modes',d.workModes],['scope','Search scope',d.scope],
      ['relocation','Relocation preferences',d.relocation],['salary','Expected salary',d.salary],['currentSalary','Current salary',d.currentSalary]
    ]]
  ];
  const hasValue=(value)=>Array.isArray(value)?value.length>0:String(value??'').trim().length>0;
  const displayValue=(value)=>Array.isArray(value)?value.join(', '):String(value??'');
  const inputFor=(key,value)=>{
    const safe=key==='skills'&&Array.isArray(value)?value.join('\n'):displayValue(value);
    if(key==='gender'||key==='scope'){
      const options=key==='gender'?['Woman','Man','Non-binary','Self describe','Prefer not to say']:['National','International','Both'];
      return `<select name="value-${key}"><option value="">${hasValue(value)?'Select':'Not found in CV'}</option>${options.map((option)=>`<option value="${esc(option)}" ${safe===option?'selected':''}>${esc(option)}</option>`).join('')}</select>`;
    }
    if(key==='workModes')return `<div class="cv-mode-options">${['Remote','Hybrid','Onsite'].map((mode)=>`<label><input type="checkbox" name="value-workModes" value="${mode}" ${(Array.isArray(value)?value:[]).includes(mode)?'checked':''}/> ${mode}</label>`).join('')}</div>`;
    if(key==='dob')return `<input type="date" name="value-${key}" value="${esc(safe)}" />`;
    if(['summary','education','skills','achievements','certifications','roles'].includes(key))return `<textarea name="value-${key}" rows="${key==='summary'||key==='education'?3:2}">${esc(safe)}</textarea>`;
    return `<input name="value-${key}" value="${esc(safe)}" />`;
  };
  const fieldRow=([key,label,value])=>`<div class="draft-row"><input aria-label="Update ${esc(label)} from CV" type="checkbox" name="fields" value="${key}" ${hasValue(value)?'checked':''} /><div class="draft-edit"><strong>${esc(label)}</strong>${inputFor(key,value)}<small>${hasValue(value)?'Detected in CV':'Not found in CV; this field stays unchanged unless you enter and select a value.'}</small></div></div>`;
  const parsedExperiences=Array.isArray(d.experience)?d.experience.slice(0,20):[];
  const experienceRows=parsedExperiences.length?parsedExperiences:[{}];
  const hasExperience=parsedExperiences.some((experience)=>Object.values(experience||{}).some(hasValue));
  const experienceEditor=`<div class="draft-row"><input aria-label="Update work experience from CV" type="checkbox" name="fields" value="experience" ${hasExperience?'checked':''} /><div class="draft-edit"><strong>Work experience</strong><input type="hidden" name="experience-count" value="${experienceRows.length}" />${experienceRows.map((experience,index)=>`<div class="cv-experience-entry"><strong>${parsedExperiences.length?`Experience ${index+1}`:'No experience detected'}</strong><input aria-label="Experience role" name="experience-title-${index}" placeholder="Role" value="${esc(experience.title||'')}" /><input aria-label="Experience company" name="experience-company-${index}" placeholder="Company" value="${esc(experience.company||'')}" /><input aria-label="Experience dates" name="experience-dates-${index}" placeholder="Dates" value="${esc(experience.dates||'')}" /><textarea aria-label="Experience details" name="experience-detail-${index}" rows="3" placeholder="What you did">${esc(experience.detail||'')}</textarea></div>`).join('')}<small>${hasExperience?'Detected in CV':'Not found in CV; your current experience stays unchanged unless you select this field.'}</small></div></div>`;
  const groupHtml=groups.map(([title,fields])=>`<div class="modal-section"><h4>${esc(title)}</h4>${fields.map(fieldRow).join('')}${title==='Career'?experienceEditor:''}</div>`).join('');
  const foundAny=groups.some(([,fields])=>fields.some((field)=>hasValue(field[2])))||hasExperience;
  openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">CV parsed by Hireloom</span><h2>Update your profile from this CV</h2><p class="modal-copy">Review all profile fields. Detected values are selected; fields missing from the CV remain unchanged unless you enter and select them. Nothing is saved until you confirm.</p><form id="cv-draft-form"><div class="modal-section"><h4>${esc(pending.fileName)} · ${d.pageCount?`${d.pageCount} pages · `:''}profile details</h4>${foundAny?'<p>Check extracted fields for accuracy before updating your profile.</p>':'<p>No profile values were detected. Review the blank fields below and add only details you can confirm.</p>'}${d.warning?`<p class="cv-warning">${esc(d.warning)}</p>`:''}</div>${groupHtml}<div class="modal-actions"><button type="button" class="secondary-button" data-action="discard-cv-draft">Discard draft</button><button class="primary-button">Update profile</button></div></form>`);
  $('#cv-draft-form').addEventListener('submit',(event)=>{
    event.preventDefault();
    const form=new FormData(event.currentTarget),selected=new Set(form.getAll('fields')),draft=state.pendingCvDraft.draft,p=state.profile;
    const scalarFields=['name','phone','location','gender','dob','title','summary','languages','education','interestedLocation','scope','relocation','salary','currentSalary'];
    for(const key of scalarFields){
      if(!selected.has(key)||!form.has(`value-${key}`))continue;
      const value=String(form.get(`value-${key}`)||'').trim();
      if(key==='name'&&!value)continue;
      p[key]=key==='summary'?value.slice(0,1200):value;
    }
    if(selected.has('education'))p.educationEntries=legacyEducationEntries(p.education);
    if(selected.has('languages'))p.languageEntries=legacyLanguageEntries(p.languages);
    if(selected.has('interestedLocation')){p.interestedLocations=splitLocationTerms(p.interestedLocation);p.interestedLocation=p.interestedLocations.join(' | ');}
    for(const key of ['achievements','certifications','roles'])if(selected.has(key))p[key]=toList(form.get(`value-${key}`));
    if(selected.has('skills'))p.skills=String(form.get('value-skills')||'').split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
    if(selected.has('workModes'))p.workModes=form.getAll('value-workModes');
    if(selected.has('experience')){
      const count=Math.min(20,Math.max(0,Number(form.get('experience-count'))||0));
      p.experience=Array.from({length:count},(_,index)=>({title:String(form.get(`experience-title-${index}`)||'').trim(),company:String(form.get(`experience-company-${index}`)||'').trim(),dates:String(form.get(`experience-dates-${index}`)||'').trim(),detail:String(form.get(`experience-detail-${index}`)||'').trim()})).filter((experience)=>Object.values(experience).some(Boolean));
    }
    p.cvName=state.pendingCvDraft.fileName;p.cvStatus=`Parsed by Hireloom · ${draft.pageCount?`${draft.pageCount} pages · `:''}profile updated`;const cvFile=pendingCvFile;pendingCvFile=null;state.pendingCvDraft=null;persist();closeModal();render();toast('Your profile was updated from the CV.','success');if(cloud.enabled&&cvFile)storeCvFile(cvFile);
  });
}
function setView(view) { cancelVoiceSearch(false);state.view=view;state.sidebarOpen=false;persist();render(); }
function downloadData() {
  const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),profile:state.profile,chats:state.chats,applications:state.applications,savedJobs:state.savedJobs,settings:state.settings,cvVersions:state.cvVersions,recoveredWorkspace:workspaceUserId?JSON.parse(cloud.conflictCopy(workspaceUserId)||'null'):null},null,2)],{type:'application/json'});
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='hireloom-demo-data.json';link.click();URL.revokeObjectURL(link.href);toast('Your local data export is ready.','success');
}
function downloadApprovedCv(jobId) {
  const job=getJob(jobId), version=state.cvVersions.find((item)=>item.jobId===jobId&&item.approved);
  if(!job||!version){toast('Approve a tailored CV before downloading it.','error');return;}
  fetch('/api/render-cv',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({job:{title:job.title,company:job.company},version})})
    .then(async(response)=>{if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error||'Could not create the CV file.');}return response.blob();})
    .then((blob)=>{const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=cvDownloadName(version.profile?.name||state.profile.name);link.click();URL.revokeObjectURL(link.href);toast('Approved CV downloaded.','success');})
    .catch((error)=>toast(error.message,'error'));
}

document.addEventListener('click',(event)=>{
  const nav=event.target.closest('[data-nav]');if(nav){cancelVoiceSearch(false);state.view=['tracker','saved'].includes(nav.dataset.nav)?nav.dataset.nav:'chat';state.sidebarOpen=false;persist();if(state.view==='chat'&&getChat()?.hasSearch)startChatSearches(getChat());else render();return;}
  const chatButton=event.target.closest('[data-chat-id]');if(chatButton){cancelVoiceSearch(false);state.activeChatId=chatButton.dataset.chatId;state.view='chat';state.sidebarOpen=false;persist();if(getChat()?.hasSearch)startChatSearches(getChat());else render();return;}
  const jobButton=event.target.closest('[data-job]');if(jobButton){cancelVoiceSearch(false);state.selectedJobId=jobButton.dataset.job;state.view='job';state.sidebarOpen=false;persist();render();return;}
  const tab=event.target.closest('[data-profile-tab]');if(tab){syncVisibleProfileForm();state.profileTab=tab.dataset.profileTab;persist();render();return;}
  const settingTab=event.target.closest('[data-settings-tab]');if(settingTab){state.settingsTab=settingTab.dataset.settingsTab;render();return;}
  const trackerFilter=event.target.closest('[data-tracker-filter]');if(trackerFilter){state.trackerFilter=trackerFilter.dataset.trackerFilter;render();return;}
  const suggestion=event.target.closest('[data-query]');if(suggestion){runSearch(suggestion.dataset.query);return;}
  const action=event.target.closest('[data-action]');if(!action)return;
  const id=action.dataset.id;
  switch(action.dataset.action){
    case 'reload':window.location.reload();break;
    case 'show-signup':authDraft={name:'',email:$('#login-email')?.value||authData.lastEmail};authMode='signup';authMessage='';render();break;
    case 'show-forgot':if(!cloud.enabled){authMessage='Password recovery is available for cloud accounts. This demo account is stored in this browser.';render();break;}authDraft={name:'',email:$('#login-email')?.value||authData.lastEmail};authMode='forgot';authMessage='';render();break;
    case 'resend-code':requestEmailCode(authMode,authDraft.email||authData.lastEmail);break;
    case 'cancel-reset':cloud.signOut().then(()=>{authMode='login';authMessage='';render();}).catch(()=>toast('Could not close the reset session. Please retry.','error'));break;
    case 'show-login':authData.lastEmail=$('#signup-email')?.value||authData.lastEmail;saveAuth();authMode='login';authMessage='';render();break;
    case 'toggle-password':{const input=document.getElementById(id);if(input){input.type=input.type==='password'?'text':'password';action.textContent=input.type==='password'?'Show':'Hide';}break;}
    case 'delete-chat':{const chat=state.chats.find((item)=>item.id===id);if(!chat)break;pendingDeleteChatId=id;openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Your searches</span><h2>Delete this chat?</h2><p class="modal-copy">“${esc(chat.title)}” and its saved search will be removed from this browser.</p><div class="modal-actions"><button class="secondary-button" data-action="close-modal">Cancel</button><button class="danger-button" data-action="confirm-delete-chat">Delete chat</button></div>`);break;}
    case 'confirm-delete-chat':{const chatId=pendingDeleteChatId;if(!chatId)break;const removingActive=state.activeChatId===chatId;state.chats=state.chats.filter((chat)=>chat.id!==chatId);pendingDeleteChatId=null;if(removingActive){if(!state.chats.length)state.chats.push({id:`chat-${crypto.randomUUID()}`,title:'New search',date:'Today',query:'',hasSearch:false,turns:[]});state.activeChatId=state.chats[0].id;state.view='chat';state.selectedJobId=null;}persist();closeModal();render();if(removingActive&&getChat()?.hasSearch)startChatSearches(getChat());toast('Chat deleted.','success');break;}
    case 'new-chat':{state.sidebarOpen=false;cancelVoiceSearch(false);const chat={id:`chat-${crypto.randomUUID()}`,title:'New search',date:'Today',query:'',hasSearch:false,turns:[]};state.chats.unshift(chat);state.activeChatId=chat.id;state.view='chat';persist();render();break;}
    case 'toggle-desktop-sidebar':{
      const collapsed=$('.app-shell').classList.toggle('sidebar-collapsed');
      action.setAttribute('aria-expanded',String(!collapsed));
      action.setAttribute('aria-label',collapsed?'Show sidebar':'Hide sidebar');
      action.title=action.getAttribute('aria-label');
      break;
    }
    case 'toggle-sidebar':state.sidebarOpen=!state.sidebarOpen;updateShell();break;
    case 'toggle-menu':$('#account-menu').classList.toggle('hidden');break;
    case 'open-profile':state.profileTab='about';setView('profile');break;
    case 'open-settings':state.settingsTab='account';setView('settings');break;
    case 'open-plans':setView('plans');break;
    case 'edit-prompt':editingPromptTurnId=action.dataset.turnId;render();$('.prompt-edit-input')?.focus();break;
    case 'cancel-prompt-edit':editingPromptTurnId=null;render();break;
    case 'save-prompt-edit':{const turn=getChat()?.turns?.find((item)=>item.id===action.dataset.turnId),input=action.closest('.conversation-turn')?.querySelector('.prompt-edit-input'),query=String(input?.value||'').trim();if(!turn||!query||query===turn.query.trim())break;editingPromptTurnId=null;editPromptInPlace(getChat(),turn,query);toast('Prompt updated and results refreshed.','success');break;}
    case 'copy-prompt':{const turn=getChat()?.turns?.find((item)=>item.id===action.dataset.turnId);if(turn)copyPromptText(turn.query).then(()=>toast('Prompt copied.','success')).catch(()=>toast('Could not copy the prompt.','error'));break;}
    case 'fetch-jobs':
    case 'rerun-prompt':{
      const turn=getChat()?.turns?.find(item=>item.id===action.dataset.turnId);
      const panel=action.closest('.conversation-turn')?.querySelector('.direct-search');
      if(turn&&panel){
        const override=action.dataset.action==='fetch-jobs'?{
          role:panel.querySelector('.direct-role').value.trim(),location:panel.querySelector('.direct-location').value.trim()
        }:null;
        startLiveSearch(getChat(),true,turn.id,override);
      }
      break;
    }
    case 'edit-search':showSearchEdit();break;
    case 'clear-search':runSearch('Data jobs');break;
    case 'voice-search':if(voiceState.status==='listening')stopVoiceSearch();else startVoiceSearch();break;
    case 'voice-stop':stopVoiceSearch();break;
    case 'voice-cancel':cancelVoiceSearch(true,true);break;
    case 'voice-retry':startVoiceSearch();break;
    case 'more-filters':showMoreFilters();break;
    case 'filter-chip':if(['Remote','Hybrid','Onsite'].includes(action.dataset.filter))runSearch(resolveFollowup(action.dataset.filter,latestQuery()));else showMoreFilters();break;
    case 'save-job':{const saved=state.savedJobs.includes(id);state.savedJobs=saved?state.savedJobs.filter((jobId)=>jobId!==id):[...state.savedJobs,id];if(saved)forgetUnusedJob(id);else rememberJob(getJob(id));persist();render();toast(saved?'Removed from saved jobs.':'Job saved.','success');break;}
    case 'back-jobs':state.view='chat';render();break;
    case 'tailor-job':state.tailoringJobId=id;state.tailoredEdits=null;state.view='tailor';render();break;
    case 'back-job':state.view='job';render();break;
    case 'edit-tailored':{
      const job=getJob(state.tailoringJobId),draft=tailorContent(job);
      openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Edit tailored CV</span><h2>Review the wording</h2><p class="modal-copy">Use facts you have confirmed in your profile. This demo does not generate new experience or skills.</p><form id="tailor-edit-form"><div class="field" style="margin-top:14px"><label for="tailor-summary">Summary</label><textarea id="tailor-summary" name="summary" required>${esc(draft.summary)}</textarea></div><div class="field" style="margin-top:11px"><label for="tailor-bullet">Experience bullet</label><textarea id="tailor-bullet" name="bullet" required>${esc(draft.bullet)}</textarea></div><div class="modal-actions"><button type="button" class="secondary-button" data-action="close-modal">Cancel</button><button class="primary-button">Save edits</button></div></form>`);
      $('#tailor-edit-form').addEventListener('submit',(e)=>{e.preventDefault();const fd=new FormData(e.currentTarget);state.tailoredEdits={summary:fd.get('summary'),bullet:fd.get('bullet')};persist();closeModal();render();toast('CV draft updated. Review it before approval.','success');});break;
    }
    case 'approve-tailored':{const job=getJob(state.tailoringJobId),version=1+Math.max(state.profile.cvVersion||1,...state.cvVersions.map(item=>Number(item.version)||0)),draft=tailorContent(job);rememberJob(job);state.cvVersions=state.cvVersions.filter((item)=>item.jobId!==job.id);state.cvVersions.push({jobId:job.id,version,approved:true,approvedAt:new Date().toISOString(),summary:draft.summary,bullet:draft.bullet,experienceIndex:draft.experienceIndex,skills:draft.skills,profile:{name:state.profile.name,email:state.profile.email,phone:state.profile.phone,location:state.profile.location,education:state.profile.education,title:state.profile.title,experience:structuredClone(state.profile.experience||[]),achievements:[...(state.profile.achievements||[])],certifications:[...(state.profile.certifications||[])],languages:state.profile.languages||''}});persist();state.view='job';state.selectedJobId=job.id;render();toast(`Tailored CV v${version} approved for ${job.title}.`,'success');break;}
    case 'download-cv':downloadApprovedCv(id);break;
    case 'download-stored-cv':downloadStoredCv();break;
    case 'reject-tailored':state.view='job';render();toast('Draft rejected. Your profile has not changed.');break;
    case 'apply-job':openApply(getJob(id));break;
    case 'submit-application':submitApplication(id);break;
    case 'track-listing':
    case 'record-handoff':recordHandoff(id);break;
    case 'external-answer':updateExternalAnswer(id,action.dataset.answer);break;
    case 'go-tracker':setView('tracker');break;
    case 'add-experience':syncVisibleProfileForm();state.profile.experience.push({title:'',company:'',dates:'',detail:''});persist();render();break;
    case 'remove-experience':syncVisibleProfileForm();state.profile.experience.splice(Number(action.dataset.index),1);persist();render();break;
    case 'add-education':syncVisibleProfileForm();state.profile.educationEntries.push({qualification:'',institution:'',dates:'',details:''});persist();render();break;
    case 'remove-education':syncVisibleProfileForm();state.profile.educationEntries.splice(Number(action.dataset.index),1);state.profile.education=educationSummary(state.profile.educationEntries);persist();render();break;
    case 'add-language':syncVisibleProfileForm();state.profile.languageEntries.push({name:'',proficiency:''});persist();render();break;
    case 'remove-language':syncVisibleProfileForm();state.profile.languageEntries.splice(Number(action.dataset.index),1);state.profile.languages=languageSummary(state.profile.languageEntries);persist();render();break;
    case 'add-role':{const role=$('#new-role')?.value.trim();if(!roleOptions.includes(role)){toast('Search for and select a role from the suggestions.');break;}syncVisibleProfileForm();if(!state.profile.roles.includes(role))state.profile.roles.push(role);persist();render();break;}
    case 'remove-role':syncVisibleProfileForm();state.profile.roles.splice(Number(action.dataset.index),1);persist();render();break;
    case 'add-interested-location':{const location=$('#new-interested-location')?.value.trim();if(!locationOptions.includes(location)){toast('Search for and select a location from the suggestions.');break;}syncVisibleProfileForm();const locations=state.profile.interestedLocations||[];if(!locations.includes(location))locations.push(location);state.profile.interestedLocations=locations;state.profile.interestedLocation=locations.join(' | ');persist();render();break;}
    case 'remove-interested-location':{syncVisibleProfileForm();const locations=state.profile.interestedLocations||[];locations.splice(Number(action.dataset.index),1);state.profile.interestedLocation=locations.join(' | ');persist();render();break;}
    case 'remove-skill':syncVisibleProfileForm();state.profile.skills.splice(Number(action.dataset.index),1);persist();render();break;
    case 'add-skill':{const input=$('#new-skill'),skill=input?.value.trim();if(!skill){toast('Add a skill name first.');break;}syncVisibleProfileForm();if(!state.profile.skills.some((value)=>value.toLowerCase()===skill.toLowerCase()))state.profile.skills.push(skill);persist();render();break;}
    case 'remove-achievement':syncVisibleProfileForm();state.profile.achievements.splice(Number(action.dataset.index),1);persist();render();break;
    case 'add-achievement':{const input=$('#new-achievement'),item=input?.value.trim();if(!item){toast('Add an achievement first.');break;}syncVisibleProfileForm();if(!state.profile.achievements.some((value)=>value.toLowerCase()===item.toLowerCase()))state.profile.achievements.push(item);persist();render();break;}
    case 'remove-certification':syncVisibleProfileForm();state.profile.certifications.splice(Number(action.dataset.index),1);persist();render();break;
    case 'add-certification':{const input=$('#new-certification'),item=input?.value.trim();if(!item){toast('Add a certification first.');break;}syncVisibleProfileForm();if(!state.profile.certifications.some((value)=>value.toLowerCase()===item.toLowerCase()))state.profile.certifications.push(item);persist();render();break;}
    case 'export-data':downloadData();break;
    case 'delete-data':showAccountDeletion();break;
    case 'logout':openModal(`<button class="modal-close" data-action="close-modal" aria-label="Close">×</button><span class="eyebrow">Account</span><h2>Log out of Hireloom?</h2><p class="modal-copy">${cloud.enabled?'Your workspace is saved to your Hireloom account. This device’s copy will be cleared.':'This ends the current demo session. Your local profile and tracker data will remain saved in this browser.'}</p><div class="modal-actions"><button class="secondary-button" data-action="close-modal">Cancel</button><button class="primary-button" data-action="confirm-logout">Log out</button></div>`);break;
    case 'confirm-logout':if(cloud.enabled){cloudLogout();break;}endLocalSession();break;
    case 'plan-select':toast(`${action.dataset.plan} is a prototype plan. No payment is collected.`);break;
    case 'close-modal':pendingDeleteChatId=null;closeModal();break;
    case 'review-cv-draft':showCvDraftReview();break;
    case 'accept-cv-parse':{const file=pendingConsentFile;closeModal();parseCvFile(file);break;}
    case 'decline-cv-parse':closeModal();declineCvParse();break;
    case 'discard-cv-draft':state.pendingCvDraft=null;pendingCvFile=null;closeModal();render();toast('CV draft discarded.');break;
  }
});

document.addEventListener('change',(event)=>{
  const select=event.target.closest('[data-status-id]');if(!select)return;
  const app=state.applications.find((item)=>item.id===select.dataset.statusId);if(app){addHistory(app,select.value);persist();render();toast('Application status updated.','success');}
});
document.addEventListener('click',(event)=>{
  if(event.target.id==='modal-root')closeModal();
  if(!event.target.closest('#account-menu')&&!event.target.closest('#avatar-menu-button'))$('#account-menu').classList.add('hidden');
});
document.addEventListener('keydown',(event)=>{if(event.key==='Escape'){pendingDeleteChatId=null;closeModal();$('#account-menu').classList.add('hidden');state.sidebarOpen=false;updateShell();}});

window.addEventListener?.('popstate',(event)=>{
  const route=event.state?.hireloom;
  if(!session||!historySession||route?.session!==historySession)return;
  closeModal();
  cancelVoiceSearch(false);
  state.view=route.view;
  state.sidebarOpen=false;
  for(const key of ['activeChatId','selectedJobId','tailoringJobId','profileTab','settingsTab']){
    if(route[key]!==undefined)state[key]=route[key];
  }
  restoringRoute=true;
  try{render();}finally{restoringRoute=false;}
});

render();
if(cloud.enabled){
  // If a reset code was verified but the new password never saved, ask for it instead of signing in silently.
  cloud.resetPending().then((pending)=>{
    if(pending){authMode='reset';authMessage='';render();return;}
    return cloud.getUser().then((user)=>{if(user)enterCloudWorkspace(user);});
  }).catch(()=>{});
}

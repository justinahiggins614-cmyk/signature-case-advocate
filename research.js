/* ELF fully-aware research + search — initial AI, best out.
   Responds like the help that works, but legal: calm, plain, natural
   sentences, typos understood, answer first, tracks / answers / moves
   the ball, context over clipping, legitimate channels only, one-tap
   decisions, honest limits and odds, advocacy vs forecast separate,
   never "nothing can be done", package under the chat built only on
   yes. Expert-lawyer logic, case law / precedence / history,
   Hierarchical Law, violations — plain English underneath.
   Attorney-like analysis only: not a licensed attorney, no
   representation, user is filer of record.
   Slogan: RECORD EVENT OR VENT, IT DOES PAPER WORK. ELF: your elf on
   your shoulder, elf on the shelf, and elf in the pool — a Jarvis of
   legal help.
   Works now, client-side: searches ELF law / violations / contacts /
   hierarchy / forms / agency data built in, fetches the live
   'Merica-L network website index (CORS-open GitHub Pages) and
   searches it, checks database pages for serving state, and builds
   primary-source online research routes. Honest labels: a route is
   UNVERIFIED until opened and checked; Apex cloud brain / backend
   web research is design, never claimed live. No invented contacts,
   citations, or record numbers. No pending-case details anywhere. */
(function(global){
'use strict';
var C=(typeof module!=='undefined'&&module.exports)?require('./contacts.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x);}

/* --- Typos understood (his English, as written) --- */
var TYPOS={reserch:'research',reseach:'research',serch:'search',databeas:'databases',daya:'data',bades:'bases',genrators:'generators',gwnerators:'generators',liberties:'libraries',statues:'statutes',presedence:'precedence',presence:'precedence',violaton:'violation',violatons:'violations',attoney:'attorney',attorny:'attorney',laywer:'lawyer',polce:'police',offcer:'officer',bodycamra:'bodycam',recieve:'receive',seperate:'separate',organze:'organize',organzinzed:'organized',detali3d:'detailed',screduals:'schedules',exicutes:'executes',genral:'general',pice:'piece',probono:'pro bono',mimick:'mimic',adxo:'also',exavt:'exact',inital:'initial',aware:'aware',jurisdicton:'jurisdiction',precedent:'precedent',hierarchial:'hierarchical',hierachy:'hierarchy',constituional:'constitutional',crimnal:'criminal',civl:'civil',fedral:'federal',evidense:'evidence',witnes:'witness',complait:'complaint',reportin:'reporting',contat:'contact',adress:'address',locaton:'location',eventt:'event',papper:'paper',paperwrok:'paperwork',shelf:'shelf',jarvis:'jarvis'};
function normalizeTypos(text){
 return s(text).toLowerCase().replace(/[a-z0-9]+/g,function(w){return TYPOS[w]||w;});}
var STOP={the:1,a:1,an:1,and:1,or:1,of:1,to:1,in:1,on:1,for:1,me:1,my:1,i:1,is:1,it:1,what:1,how:1,can:1,do:1,does:1,please:1,find:1,search:1,research:1,look:1,up:1,online:1,database:1,databases:1,law:1,laws:1,legal:1,case:1,about:1,that:1,this:1,with:1,when:1,where:1,who:1};
function tokens(text){
 return normalizeTypos(text).split(/[^a-z0-9§]+/).filter(function(w){return w.length>2&&!STOP[w];});}
function score(hay,toks){
 var h=normalizeTypos(hay),n=0;
 toks.forEach(function(t){if(h.indexOf(t)>-1)n++;});
 return n;}

/* --- Fully aware context: case, place, jurisdiction, ecosystem --- */
var HUB='https://justinahiggins614-cmyk.github.io/jah-databases/';
var NETWORK={
 hub:HUB,
 allWebsites:HUB+'all-websites.json',
 api:HUB+'api.json',
 searchPage:HUB+'api/v1/search',
 aiPhoneBook:HUB+'db/ai-models/',
 dictionary:'https://justinahiggins614-cmyk.github.io/jah-dictionary/',
 wiki:HUB+'db/jah-wiki/',
 calculators:HUB+'db/calculators/universal-calculator-directory.html'};
var ELF_DATABASE_SLUGS=["signature-case-advocate", "signature-case-advocate-signature", "case-advocate-ai", "case-advocate-ai-signature", "complaint-evidence-organizer", "complaint-evidence-organizer-signature", "legal-cross-reference-advocate", "legal-cross-reference-advocate-signature", "authority-organization-directory", "authority-organization-directory-signature", "complaint-wave-planner", "complaint-wave-planner-signature", "evidence-packet-generator", "evidence-packet-generator-signature", "case-manager-ledger", "case-manager-ledger-signature", "hierarchical-law", "hierarchical-law-signature", "biblical-law", "biblical-law-signature", "ancient-law-codes", "ancient-law-codes-signature", "roman-and-medieval-law", "roman-and-medieval-law-signature", "legal-traditions-paths", "legal-traditions-paths-signature", "historical-law-archive", "historical-law-archive-signature", "federal-civil-rights-law", "federal-civil-rights-law-signature", "united-states-code-titles", "united-states-code-titles-signature", "state-criminal-and-civil-codes", "state-criminal-and-civil-codes-signature", "landlord-tenant-law-by-state", "landlord-tenant-law-by-state-signature", "police-statutes", "police-statutes-signature", "use-of-force-law", "use-of-force-law-signature", "arrest-search-seizure-law", "arrest-search-seizure-law-signature", "bodycam-and-public-records-law", "bodycam-and-public-records-law-signature", "police-accountability-and-certification", "police-accountability-and-certification-signature", "qualified-immunity-law", "qualified-immunity-law-signature", "court-rules-forms-and-remedies", "court-rules-forms-and-remedies-signature", "county-and-city-ordinances-law", "county-and-city-ordinances-law-signature", "territories-and-dc-law", "territories-and-dc-law-signature", "north-carolina-law", "north-carolina-law-signature", "recording-consent-and-encounter-law", "recording-consent-and-encounter-law-signature", "international-human-rights-law", "international-human-rights-law-signature", "regional-human-rights-courts-and-treaties", "regional-human-rights-courts-and-treaties-signature", "global-legal-systems-by-country", "global-legal-systems-by-country-signature", "comparative-constitutional-law", "comparative-constitutional-law-signature", "precedent-and-precedence-law", "precedent-and-precedence-law-signature", "supreme-and-state-precedent", "supreme-and-state-precedent-signature", "military-law-ucmj", "military-law-ucmj-signature", "law-of-armed-conflict-and-veterans-law", "law-of-armed-conflict-and-veterans-law-signature", "legal-aids-ai", "legal-aids-ai-signature", "evidence-vault", "evidence-vault-signature", "witness-statements", "witness-statements-signature", "damages-and-relief", "damages-and-relief-signature", "statute-of-limitations", "statute-of-limitations-signature", "protective-orders", "protective-orders-signature", "expungement-and-record-clearing", "expungement-and-record-clearing-signature", "legal-aid-and-attorney-referral", "legal-aid-and-attorney-referral-signature", "settlement-and-mediation", "settlement-and-mediation-signature", "hearing-preparation", "hearing-preparation-signature", "safety-planning", "safety-planning-signature", "packet-builder-software", "packet-builder-software-signature", "case-recorder-software", "case-recorder-software-signature", "cross-reference-engine-software", "cross-reference-engine-software-signature", "wave-planner-software", "wave-planner-software-signature", "ledger-software", "ledger-software-signature", "forms-filler-software", "forms-filler-software-signature", "access-engine", "access-engine-signature", "contact-engine", "contact-engine-signature", "next-best-action-engine", "next-best-action-engine-signature", "daily-case-briefing", "daily-case-briefing-signature", "legal-violations", "legal-violations-signature", "violation-course-of-action", "violation-course-of-action-signature", "violation-elements-evidence", "violation-elements-evidence-signature", "global-contact-reporting-matrix", "global-contact-reporting-matrix-signature", "reporting-channels-by-subject", "reporting-channels-by-subject-signature", "reporting-places-by-location", "reporting-places-by-location-signature", "say-it-file-it-reporting", "say-it-file-it-reporting-signature", "agency-contact-verification", "agency-contact-verification-signature", "global-wave-contact-planner", "global-wave-contact-planner-signature", "court-forms-library", "court-forms-library-signature", "service-of-process", "service-of-process-signature", "public-records-foia", "public-records-foia-signature", "employment-law-pathways", "employment-law-pathways-signature", "benefits-law", "benefits-law-signature", "consumer-law", "consumer-law-signature", "family-law-pathways", "family-law-pathways-signature", "probate-law", "probate-law-signature", "landlord-tenant-law", "landlord-tenant-law-signature", "emailer-software", "emailer-software-signature", "research-engine", "research-engine-signature", "swarm-coordinator", "swarm-coordinator-signature", "media-evidence-analysis", "media-evidence-analysis-signature", "whole-picture-intake", "whole-picture-intake-signature", "submission-lifecycle-tracker", "submission-lifecycle-tracker-signature", "legal-research-sources", "legal-research-sources-signature", "elf-specialist-swarm", "elf-specialist-swarm-signature", "legal-accessibility-translation", "legal-accessibility-translation-signature", "crisis-safety-response", "crisis-safety-response-signature", "attorney-handoff-package", "attorney-handoff-package-signature", "case-readiness-quality-control", "case-readiness-quality-control-signature", "case-memory-originals-register", "case-memory-originals-register-signature", "deadline-manager", "deadline-manager-signature", "legal-document-templates", "legal-document-templates-signature", "jurisdiction-engine", "jurisdiction-engine-signature", "fact-allegation-classification", "fact-allegation-classification-signature", "case-process-by-jurisdiction-matrix", "case-process-by-jurisdiction-matrix-signature", "case-process-by-state", "case-process-by-state-signature", "case-process-by-country", "case-process-by-country-signature", "case-process-civil-federal-every-level", "case-process-civil-federal-every-level-signature", "event-subject-jurisdiction-cells", "event-subject-jurisdiction-cells-signature", "jurisdiction-harvest-queue", "jurisdiction-harvest-queue-signature", "political-contacts-elected-officials", "political-contacts-elected-officials-signature", "constituent-casework-oversight", "constituent-casework-oversight-signature", "political-laws-elections-office", "political-laws-elections-office-signature", "constitutional-political-rights", "constitutional-political-rights-signature", "go-public-news-press-global", "go-public-news-press-global-signature", "press-consent-media-permission", "press-consent-media-permission-signature", "government-offices-contacts-global", "government-offices-contacts-global-signature", "government-departments-by-level", "government-departments-by-level-signature", "crime-victim-rights-compensation", "crime-victim-rights-compensation-signature", "violent-crime-victim-help", "violent-crime-victim-help-signature", "property-crime-theft-help", "property-crime-theft-help-signature", "fraud-scams-identity-theft", "fraud-scams-identity-theft-signature", "domestic-violence-legal-help", "domestic-violence-legal-help-signature", "sexual-assault-victim-rights", "sexual-assault-victim-rights-signature", "child-abuse-neglect-reporting", "child-abuse-neglect-reporting-signature", "elder-abuse-exploitation", "elder-abuse-exploitation-signature", "police-stop-detention-rights", "police-stop-detention-rights-signature", "police-search-warrant-rights", "police-search-warrant-rights-signature", "arrest-booking-bail-rights", "arrest-booking-bail-rights-signature", "police-complaint-discipline-process", "police-complaint-discipline-process-signature", "criminal-defense-process", "criminal-defense-process-signature", "charges-indictment-plea-process", "charges-indictment-plea-process-signature", "sentencing-appeals-postconviction", "sentencing-appeals-postconviction-signature", "probation-parole-rights", "probation-parole-rights-signature", "jail-prison-rights-grievances", "jail-prison-rights-grievances-signature", "juvenile-justice-rights", "juvenile-justice-rights-signature", "traffic-tickets-license-rights", "traffic-tickets-license-rights-signature", "dui-dwi-defense-process", "dui-dwi-defense-process-signature", "civil-rights-discrimination-claims", "civil-rights-discrimination-claims-signature", "housing-eviction-defense", "housing-eviction-defense-signature", "custody-visitation-child-support", "custody-visitation-child-support-signature", "divorce-separation-property", "divorce-separation-property-signature", "wage-theft-workplace-rights", "wage-theft-workplace-rights-signature", "debt-collection-credit-rights", "debt-collection-credit-rights-signature", "bankruptcy-debt-relief", "bankruptcy-debt-relief-signature", "immigration-removal-asylum", "immigration-removal-asylum-signature", "disability-rights-accommodations", "disability-rights-accommodations-signature", "health-care-patient-rights", "health-care-patient-rights-signature", "education-student-rights-discipline", "education-student-rights-discipline-signature", "tax-disputes-government-debt", "tax-disputes-government-debt-signature", "property-boundary-title-disputes", "property-boundary-title-disputes-signature", "contracts-small-claims-disputes", "contracts-small-claims-disputes-signature", "personal-injury-claims", "personal-injury-claims-signature", "insurance-claims-denials", "insurance-claims-denials-signature", "mental-health-commitment-rights", "mental-health-commitment-rights-signature", "protest-first-amendment-rights", "protest-first-amendment-rights-signature", "privacy-surveillance-data-rights", "privacy-surveillance-data-rights-signature", "business-licenses-permits-disputes", "business-licenses-permits-disputes-signature", "simulation-police-complaint-cases", "simulation-police-complaint-cases-signature", "simulation-crime-victim-cases", "simulation-crime-victim-cases-signature", "simulation-domestic-violence-cases", "simulation-domestic-violence-cases-signature", "simulation-eviction-housing-cases", "simulation-eviction-housing-cases-signature", "simulation-criminal-defense-cases", "simulation-criminal-defense-cases-signature", "simulation-traffic-dui-cases", "simulation-traffic-dui-cases-signature", "simulation-family-custody-cases", "simulation-family-custody-cases-signature", "simulation-employment-wage-cases", "simulation-employment-wage-cases-signature", "simulation-debt-consumer-cases", "simulation-debt-consumer-cases-signature", "simulation-immigration-cases", "simulation-immigration-cases-signature", "simulation-civil-rights-cases", "simulation-civil-rights-cases-signature", "simulation-records-bodycam-cases", "simulation-records-bodycam-cases-signature", "simulation-injury-insurance-cases", "simulation-injury-insurance-cases-signature", "simulation-probation-parole-cases", "simulation-probation-parole-cases-signature", "simulation-juvenile-school-cases", "simulation-juvenile-school-cases-signature", "simulation-elder-disability-cases", "simulation-elder-disability-cases-signature", "simulation-property-contract-cases", "simulation-property-contract-cases-signature", "simulation-press-public-cases", "simulation-press-public-cases-signature", "simulation-government-benefits-cases", "simulation-government-benefits-cases-signature", "simulation-global-human-rights-cases", "simulation-global-human-rights-cases-signature", "simulation-law-identification-cases", "simulation-law-identification-cases-signature", "applicable-law-by-jurisdiction", "applicable-law-by-jurisdiction-signature", "law-elements-and-defenses", "law-elements-and-defenses-signature", "precedence-patterns-past-cases", "precedence-patterns-past-cases-signature", "statute-and-code-identification", "statute-and-code-identification-signature", "constitutional-rights-identification", "constitutional-rights-identification-signature", "criminal-vs-civil-identification", "criminal-vs-civil-identification-signature", "state-vs-federal-identification", "state-vs-federal-identification-signature", "agency-authority-identification", "agency-authority-identification-signature", "remedy-and-relief-identification", "remedy-and-relief-identification-signature", "elf-law-library", "elf-law-library-signature", "complaint-email-routes-by-location", "complaint-email-routes-by-location-signature", "complaint-form-routes-by-location", "complaint-form-routes-by-location-signature", "complaint-mail-certified-routes", "complaint-mail-certified-routes-signature", "complaint-email-templates-subject-lines", "complaint-email-templates-subject-lines-signature", "agency-inboxes-verified-directory", "agency-inboxes-verified-directory-signature", "escalation-ladders-by-level", "escalation-ladders-by-level-signature", "receipt-record-number-patterns", "receipt-record-number-patterns-signature", "follow-up-timing-response-clocks", "follow-up-timing-response-clocks-signature", "inspector-general-ombudsman-routes", "inspector-general-ombudsman-routes-signature", "licensing-board-complaints", "licensing-board-complaints-signature", "bar-judicial-prosecutor-complaints", "bar-judicial-prosecutor-complaints-signature", "sheriff-jail-grievance-routes", "sheriff-jail-grievance-routes-signature", "school-board-education-complaints", "school-board-education-complaints-signature", "utility-insurance-banking-regulators", "utility-insurance-banking-regulators-signature", "code-enforcement-nuisance-routes", "code-enforcement-nuisance-routes-signature", "whistleblower-retaliation-routes", "whistleblower-retaliation-routes-signature", "election-voting-complaint-routes", "election-voting-complaint-routes-signature", "court-clerk-filing-fees-waivers", "court-clerk-filing-fees-waivers-signature", "notary-sworn-statement-routes", "notary-sworn-statement-routes-signature", "interpreter-language-access-routes", "interpreter-language-access-routes-signature", "victim-advocate-witness-support", "victim-advocate-witness-support-signature", "bail-bond-court-appearance-help", "bail-bond-court-appearance-help-signature", "public-comment-town-hall-routes", "public-comment-town-hall-routes-signature", "complaint-route-harvest-queue", "complaint-route-harvest-queue-signature", "live-encounter-words-scripts", "live-encounter-words-scripts-signature", "badge-name-identification-ask", "badge-name-identification-ask-signature", "trespass-notice-proof", "trespass-notice-proof-signature", "owner-occupant-guest-rights", "owner-occupant-guest-rights-signature", "screenshot-context-exhibits", "screenshot-context-exhibits-signature", "agency-reply-handling", "agency-reply-handling-signature", "medical-assessment-encounter-ask", "medical-assessment-encounter-ask-signature", "deescalation-safety-at-home", "deescalation-safety-at-home-signature", "witness-canvass-statements", "witness-canvass-statements-signature", "retention-clocks-records-video", "retention-clocks-records-video-signature", "chain-of-command-meeting-prep", "chain-of-command-meeting-prep-signature", "records-request-tracking-appeals", "records-request-tracking-appeals-signature", "civilian-review-board-appeals", "civilian-review-board-appeals-signature", "prosecutor-referral-packets", "prosecutor-referral-packets-signature", "state-standards-certification-routes", "state-standards-certification-routes-signature", "tenant-danger-notice-process", "tenant-danger-notice-process-signature", "dispatch-911-cad-records", "dispatch-911-cad-records-signature", "officer-interview-garrity-explainer", "officer-interview-garrity-explainer-signature", "oversight-notice-mayor-council-crc", "oversight-notice-mayor-council-crc-signature", "federal-state-intake-sequencing", "federal-state-intake-sequencing-signature", "situation-decision-trees", "situation-decision-trees-signature", "next-action-by-situation", "next-action-by-situation-signature", "wave-sequencing-timing", "wave-sequencing-timing-signature", "door-closed-reroute-map", "door-closed-reroute-map-signature", "risk-triage-urgency", "risk-triage-urgency-signature", "reply-silence-decision-rules", "reply-silence-decision-rules-signature", "evidence-gap-decisions", "evidence-gap-decisions-signature", "settle-drop-escalate-decisions", "settle-drop-escalate-decisions-signature", "press-or-not-decisions", "press-or-not-decisions-signature", "attorney-or-self-decisions", "attorney-or-self-decisions-signature", "jurisdiction-track-decisions", "jurisdiction-track-decisions-signature", "whole-case-command-sequencing", "whole-case-command-sequencing-signature"];
function awareness(c,user){
 var pic=null,jur=null;
 try{pic=C.wholePicture?C.wholePicture(c):null;}catch(e){}
 try{jur=C.jurisdictionEngine?C.jurisdictionEngine(c):(pic?pic.jurisdiction:null);}catch(e){}
 var intake=(c&&c.intake)||{};
 return{
  persona:'ELF — your elf on your shoulder, elf on the shelf, and elf in the pool: a Jarvis of legal help. RECORD EVENT OR VENT, IT DOES PAPER WORK.',
  manner:'Calm, plain, natural sentences. Typos understood. Answer first. Track, answer, move the ball. Context kept, never clipped. Legitimate channels only. One-tap decisions. Honest limits and odds. Advocacy and forecast separate. Never nothing-can-be-done. Package under the chat, built only on yes.',
  legal:'Expert-lawyer logic with plain English underneath: issue, Hierarchical Law order, elements, evidence, case law and precedence both sides, history, defenses, course of action. Attorney-like analysis only — not a licensed attorney, no representation, filer of record is the user.',
  caseNumber:c?c.caseNumber:'(no case yet — vent and ELF starts one)',
  internalOnly:'JAH-CASE is an ELF internal reference, never an official court or police number.',
  eventPlace:intake.eventPlace||intake.eventAddress||'not given yet — city/state sharpens every answer',
  jurisdiction:jur?{country:jur.country||'',state:jur.state||'',county:jur.county||'',city:jur.city||'',federalDistrict:jur.federalDistrict||'',label:jur.label||''}:null,
  wholePicturePercent:pic?pic.percent:null,
  evidenceCount:c&&c.evidence?c.evidence.length:0,
  updatesCount:c&&c.updates?c.updates.length:0,
  signedIn:!!(user&&C.attested&&C.attested(user)),
  contactPreference:user?(user.contactPreference||'email-only'):'email-only honored by default; never invent a phone',
  ecosystem:'Universal ecosystem in one tool: abilities, data, generators, online tools, libraries, caseload — whatever pushes the case forward, ELF reaches for it.',
  worksNow:['ELF law, violations, hierarchy, contacts matrix, forms, agency directory searched in-browser now',
   'Live network website index fetched and searched (CORS-open) when online',
   'Database pages checked for serving vs pushed-awaiting-Pages',
   'Primary-source online research routes built for the exact question and jurisdiction'],
  designNotLive:['Apex cloud Singularity brain','backend web research','cloud accounts/sync/encryption','backend email sending'],
  rule:'UNVERIFIED until opened and checked. Never invent a contact, citation, deadline, or record number.'};}

/* --- Search everything ELF already holds --- */
function searchLocal(query,c){
 var toks=tokens(query),out=[];
 function add(kind,title,detail,url,extra){
  var sc=score(title+' '+detail,toks);
  if(sc>0||!toks.length)out.push(Object.assign({kind:kind,title:title,detail:detail,url:url||'',score:sc,state:'in ELF now'},extra||{}));}
 (C.VIOLATIONS||[]).forEach(function(v){
  add('Violation',v.name,(v.type+' · '+v.actor+' · '+v.law+' · elements: '+(v.elements||[]).join('; ')+' · course: '+(v.course||[]).join(' ')),'system.html#xref',{id:v.id,rank:v.rank});});
 (C.GLOBAL_CONTACTS||[]).forEach(function(e){
  add('Where to report',e.name,(e.kind+' · '+e.level+' · '+e.method+' · needs: '+e.requiredFields+' · '+e.verification),e.officialSite||'system.html#contacts',{verification:e.verification});});
 (C.HELPFUL_DATABASES||[]).forEach(function(d){
  add('Database',d.label,d.group+' · '+d.note,d.url,{slug:d.slug,state:'check serving — pushed-awaiting-Pages if 404'});});
 ELF_DATABASE_SLUGS.forEach(function(slug){
  add('Database','ELF global contacts: '+slug.replace(/-/g,' '),'Every event/subject x every location reporting matrix set (public + Signature).',HUB+'db/'+slug+'/',{slug:slug,state:'merged/pushed — check serving, Pages may lag'});});
 add('AI Phone Book','AI Phone Book — every AI in the network','Includes The Legal AIDS AI (ELF). Search AIs, models, generators.',NETWORK.aiPhoneBook,{state:'live index page checked'});
 (C.AGENCY_DIRECTORY||C.AGENCY_FULL||[]).forEach(function(a){
  add('Agency',a.name||a.officialName,((a.kind||'')+' · '+(a.responsibility||a.does||'')+' · '+(a.lastVerified||'')),a.officialSite||a.url||'system.html#dashboard',{});});
 (C.DOC_LIBRARY||[]).forEach(function(d){
  add('Document template',d.title||d.name||d.templateId,(d.templateId+' · v'+d.version+' · '+d.reviewStatus),'system.html#v2spec',{});});
 (C.FORMS_LIBRARY||[]).forEach(function(f){
  add('Form',f.name||f.title||s(f),s(f.does||f.description||''),'system.html#tools',{});});
 if(C.HIERARCHY)(Array.isArray(C.HIERARCHY)?C.HIERARCHY:[]).forEach(function(h){
  add('Hierarchical Law',h.level||h.name||s(h),s(h.scope||h.note||''),'system.html#xref',{});});
 if(c&&C.matchViolations){
  C.matchViolations(c).slice(0,8).forEach(function(m){
   out.push({kind:'Violation matched to your facts',title:m.violation.name,detail:'Matched words: '+m.matched.join(', ')+' · '+m.violation.law,url:'system.html#xref',score:10+m.score,state:'in ELF now'});});}
 out.sort(function(a,b){return b.score-a.score;});
 /* dedupe by kind+title */
 var seen={},dedup=[];
 out.forEach(function(r){var k=r.kind+'|'+r.title;if(!seen[k]){seen[k]=1;dedup.push(r);}});
 return dedup.slice(0,24);}

/* --- Online primary-source research routes --- */
function enc(q){return encodeURIComponent(s(q).trim());}
function onlineRoutes(query,c){
 var aw=awareness(c,null);
 var place=[aw.jurisdiction&&aw.jurisdiction.city,aw.jurisdiction&&aw.jurisdiction.state,aw.jurisdiction&&aw.jurisdiction.country].filter(Boolean).join(', ');
 var q=s(query).replace(/\?+$/,'').trim()+(place?' '+place:'');
 var routes=[
  {name:'Network database search (’Merica-L)',kind:'databases',url:NETWORK.searchPage+'?q='+enc(query),state:'works now — static client-side search over the database index',primary:false},
  {name:'Network hub — all databases and websites',kind:'databases',url:NETWORK.hub,state:'works now',primary:false},
  {name:'AI Phone Book',kind:'databases',url:NETWORK.aiPhoneBook,state:'works now',primary:false},
  {name:'Cornell LII — U.S. Code, CFR, court opinions',kind:'primary text host',url:'https://www.law.cornell.edu/search/site/'+enc(q),state:'UNVERIFIED until opened — check effective date and amendments',primary:true},
  {name:'govinfo — federal statutes, regulations, court opinions',kind:'primary source',url:'https://www.govinfo.gov/app/search/%7B%22query%22%3A%22'+enc(q)+'%22%7D',state:'UNVERIFIED until opened',primary:true},
  {name:'eCFR — current federal regulations',kind:'primary source',url:'https://www.ecfr.gov/search?search%5Bquery%5D='+enc(q),state:'UNVERIFIED until opened',primary:true},
  {name:'Congress.gov — federal legislation',kind:'primary source',url:'https://www.congress.gov/search?q='+enc(JSON.stringify({source:'legislation',search:q})),state:'UNVERIFIED until opened',primary:true},
  {name:'CourtListener — case law opinions',kind:'primary opinions',url:'https://www.courtlistener.com/?q='+enc(q)+'&type=o',state:'UNVERIFIED until opened — check binding vs persuasive, later history',primary:true},
  {name:'USA.gov — official agency and state-law doors',kind:'official directory',url:'https://www.usa.gov/search?query='+enc(q),state:'UNVERIFIED until opened — use to reach your state legislature / agency official site',primary:true},
  {name:'State legislature / court self-help (via official directory)',kind:'primary source route',url:'https://www.ncsc.org/information-and-resources/state-court-websites',state:'UNVERIFIED — pick your state, then its official legislature and court sites only',primary:true}];
 return{query:q,place:place,routes:routes,
  rule:'Primary sources lead. Secondary summaries never dress up as controlling law. Every route is UNVERIFIED until opened, dated, and checked for amended/repealed/overruled status and binding-vs-persuasive weight in your jurisdiction.'};}

/* --- Fetch live network index and search it (real execution) --- */
var indexCache=null;
function fetchNetworkSearch(query,fetchFn,limit){
 var f=fetchFn||(typeof fetch!=='undefined'?fetch:null);
 var toks=tokens(query);
 if(!f)return Promise.resolve({ok:false,state:'no fetch in this browser — use the search-page route',results:[]});
 var load=indexCache||(indexCache=f(NETWORK.allWebsites).then(function(r){
   if(!r.ok)throw new Error('index HTTP '+r.status);
   return r.json();}));
 return load.then(function(data){
   var sites=(data&&data.sites)||[];
   var hits=[];
   for(var i=0;i<sites.length;i++){
     var title=s(sites[i][0]),sc=score(title,toks);
     if(sc>0)hits.push({kind:'Network website/database',title:title,url:HUB+s(sites[i][1]),detail:s(sites[i][2]||''),score:sc,state:'live in served index ('+(data.total||sites.length)+' sites, generated '+(data.generated||'date in index')+')'});
     if(hits.length>400)break;}
   hits.sort(function(a,b){return b.score-a.score;});
   return{ok:true,total:data.total||sites.length,generated:data.generated||'',results:hits.slice(0,limit||12),
    state:'fetched live from '+NETWORK.allWebsites+' — served state, merged may be ahead (Pages lag)'};})
  .catch(function(err){indexCache=null;
   return{ok:false,state:'could not fetch live index ('+s(err&&err.message||err)+') — offline or blocked; local ELF search + routes still work, nothing faked',results:[]};});}
function checkServing(url,fetchFn){
 var f=fetchFn||(typeof fetch!=='undefined'?fetch:null);
 if(!f)return Promise.resolve({url:url,state:'cannot check in this browser — UNVERIFIED'});
 return f(url,{method:'GET'}).then(function(r){
   return{url:url,status:r.status,state:r.ok?'serving live now':'not serving yet (HTTP '+r.status+') — pushed-awaiting-Pages or wrong slug, stated honestly'};})
  .catch(function(e){return{url:url,state:'check failed ('+s(e&&e.message||e)+') — UNVERIFIED'};});}

/* --- Answer first, but legal --- */
function researchAnswer(query,c,user,network){
 var aw=awareness(c,user);
 var local=searchLocal(query,c);
 var routes=onlineRoutes(query,c);
 var lines=[];
 lines.push('Got it — researching that now, in ELF and across the network. Plain answer first, lawyer logic under it.');
 lines.push('I am aware of: your case '+aw.caseNumber+' (internal only), event place '+aw.eventPlace+(aw.wholePicturePercent!=null?', whole picture '+aw.wholePicturePercent+'% complete':'')+', '+aw.evidenceCount+' evidence item(s) tracked. Ecosystem behind me: abilities, data, generators, online tools, libraries, caseload — one tool.');
 if(local.length){
  lines.push('Found in ELF now ('+local.length+'):');
  local.slice(0,8).forEach(function(r){lines.push('- ['+r.kind+'] '+r.title+' — '+r.detail+(r.url?' · '+r.url:'')+' ['+r.state+']');});
 }else lines.push('Nothing in ELF matched those exact words yet — that is not a dead end. The routes below search the full network and primary sources, and telling me city/state plus who did what sharpens the match.');
 if(network&&network.ok){
  lines.push('Live network search: '+network.state+'. Top hits:');
  (network.results||[]).slice(0,8).forEach(function(r){lines.push('- '+r.title+' · '+r.url);});
  if(!network.results.length)lines.push('- No served-index title matched; merged databases may still be awaiting Pages. Use the network search page route.');
 }else if(network){
  lines.push('Live network search: '+network.state+'.');}
 lines.push('Online primary-source routes for "'+routes.query+'":');
 routes.routes.forEach(function(r){lines.push('- '+r.name+': '+r.url+' ['+r.state+']');});
 lines.push(routes.rule);
 lines.push('Legal frame, plain underneath: facts and statutes lead in Hierarchical Law order — Father/biblical closing layer only where it fits, then human, international, constitutional, federal, state, county, city, policy. Allegations stay labeled allegations until proved. Attorney-like analysis only, not a licensed attorney and no representation; you are the filer of record.');
 lines.push('Advocacy vs forecast, separate: I can draft strong from what is verified. Honest odds stay labeled speculation and wait on the actual authority, evidence, and jurisdiction check.');
 lines.push('Honest limit: I search ELF and fetch the live network index in your browser now. The Apex cloud brain and backend web research are design, not live — I will never pretend a route was read when it was only linked. UNVERIFIED means exactly that.');
 lines.push('Next step, one tap below: build the package under this chat, open the full system research, or keep venting facts and I keep tracking.');
 return{text:lines.join('\n'),local:local,routes:routes.routes,awareness:aw,offer:true};}
function researchAsync(query,c,user,fetchFn){
 return fetchNetworkSearch(query,fetchFn).then(function(network){
  var ans=researchAnswer(query,c,user,network);
  ans.network=network;return ans;});}

C.TYPOS=TYPOS;C.normalizeTypos=normalizeTypos;C.researchTokens=tokens;
C.NETWORK_LINKS=NETWORK;C.ELF_DATABASE_SLUGS=ELF_DATABASE_SLUGS;
C.awareness=awareness;C.searchLocal=searchLocal;C.onlineRoutes=onlineRoutes;
C.fetchNetworkSearch=fetchNetworkSearch;C.checkServing=checkServing;
C.researchAnswer=researchAnswer;C.researchAsync=researchAsync;
C.SLOGAN='RECORD EVENT OR VENT, IT DOES PAPER WORK';
C.ELF_IDENTITY='ELF — your elf on your shoulder, elf on the shelf, and elf in the pool: a Jarvis of legal help.';
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:this);

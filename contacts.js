/* ELF global contact/reporting matrix + say-it/file-it flow.
   Every event/subject x every location has a spot (cell): who investigates,
   prosecutes, adjudicates, gives legal aid, official channel, required
   fields, last-verified, source — or honest UNVERIFIED/queued-harvest.
   Never invents a contact. No pending-case details; generic channels only.
   ELF mimics the manner that works: say it, ELF organizes, finds how to
   report, shows exact draft/recipient, files only on attested yes, reports
   exactly what was sent + record numbers, surfaces replies, widens waves
   when asked, honest odds separate from advocacy. */
(function(global){
'use strict';
var C=(typeof module!=='undefined'&&module.exports)?require('./v2spec.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x);}

/* --- Subjects: every event type gets a spot --- */
var SUBJECTS=[
 ['police-conduct','Police conduct / civil rights by officers',['police','officer','badge','bodycam','arrest','search','force','trespass']],
 ['civil-rights','Civil rights / discrimination by government',['rights','discriminat','constitution']],
 ['crime-victim','Crime victim / report a crime',['crime','assault','theft','robbed','attacked','victim']],
 ['public-records','Public records / bodycam / FOIA',['records','bodycam','footage','foia','dispatch','911']],
 ['court-case','Court case / lawsuit / protective order',['court','sue','lawsuit','protective order','judge']],
 ['prosecutor','Prosecutor / criminal charges',['charges','prosecutor','district attorney','magistrate']],
 ['oversight','Government oversight / elected officials',['mayor','council','oversight','congress','governor']],
 ['legal-aid','Legal aid / attorney referral',['lawyer','attorney','legal aid','representation']],
 ['consumer','Consumer fraud / scams / debt',['fraud','scam','consumer','debt','refund','business']],
 ['housing','Housing / landlord-tenant / eviction',['landlord','tenant','evict','rent','housing','lease']],
 ['employment','Employment / wages / workplace rights',['job','employer','wages','fired','workplace']],
 ['health','Health care / disability / benefits',['health','hospital','disability','medicare','medicaid','benefits']],
 ['education','Education / school rights',['school','student','education','college']],
 ['tax-benefits','Tax / Social Security / veterans benefits',['tax','irs','social security','veteran','va ']],
 ['environment','Environment / pollution / safety hazards',['pollution','environment','hazard','osha','workplace safety']],
 ['immigration','Immigration / detention',['immigr','deport','detention','visa']],
 ['family','Family / custody / child safety',['custody','child','family','divorce']],
 ['human-rights','Human rights / international',['human rights','torture','international','united nations']],
 ['media-press','Press / public record of the story',['press','media','reporter','news']],
 ['general','General / not sure yet',[]]];
var KINDS=['investigates','prosecutes','adjudicates','legal-aid','oversight','records'];

/* --- Places with verified official entry points (checked 2026-12-17;
   403 = bot wall on official domain, still the official door) --- */
var V='2026-12-17';
function e(name,subjects,place,kind,url,method,needs,note,verified){
 return{name:name,subjects:subjects,country:place[0],state:place[1]||'',county:place[2]||'',city:place[3]||'',
  level:place[4],kind:kind,officialSite:url,contact:url,method:method,requiredFields:needs,
  lastVerified:verified?V:'UNVERIFIED — confirm on official site before sending',
  source:url,verification:verified?'official domain checked '+V:'UNVERIFIED',note:note};}
var US=['United States','','','','federal'];
var ENTRIES=[
 e('U.S. DOJ Civil Rights Division',['police-conduct','civil-rights'],US,'investigates','https://civilrights.justice.gov/','online form / mail','Official, right violated, facts, local status','Federal criminal civil-rights review; expressly not a merit finding if declined.',1),
 e('FBI Tips',['crime-victim','police-conduct','civil-rights'],US,'investigates','https://tips.fbi.gov/','online tip form','What, where, when, who; phone optional','Federal tip intake; no reference number guaranteed.',1),
 e('USA.gov — find the right agency',['general','oversight'],US,'oversight','https://www.usa.gov/','directory search','Subject + location','Official U.S. government directory; start here when unsure.',1),
 e('Federal courts (U.S. Courts)',['court-case'],US,'adjudicates','https://www.uscourts.gov/','clerk filing / PACER where applicable','Forms, fees or waiver, service','Find your federal district court; clerk controls filing.',1),
 e('FTC ReportFraud',['consumer'],US,'investigates','https://reportfraud.ftc.gov/','online form','Business, amount, what happened','Consumer fraud/scam reports; builds enforcement record.',1),
 e('CFPB Consumer Complaint',['consumer','housing'],US,'investigates','https://www.consumerfinance.gov/complaint/','online form','Company, product, issue','Banks, debt, mortgages, credit reporting.',1),
 e('EEOC',['employment','civil-rights'],US,'investigates','https://www.eeoc.gov/','online inquiry / local office','Employer, dates, protected basis','Workplace discrimination; filing deadlines are short — verify yours.',1),
 e('U.S. Department of Labor',['employment'],US,'investigates','https://www.dol.gov/','online / phone','Employer, wages/hours issue','Wage, leave, and workplace-rights routes.',1),
 e('OSHA',['environment','employment'],US,'investigates','https://www.osha.gov/','online form / phone','Workplace, hazard','Workplace safety hazards.',1),
 e('EPA',['environment'],US,'investigates','https://www.epa.gov/','online report','Location, pollutant/hazard','Environmental violations.',1),
 e('HUD',['housing','civil-rights'],US,'investigates','https://www.hud.gov/','online form','Housing provider, discrimination basis','Fair housing and HUD programs.',1),
 e('ADA.gov (DOJ Civil Rights)',['health','civil-rights','education'],US,'investigates','https://www.ada.gov/','online form','Entity, barrier/discrimination','Disability rights under the ADA.',1),
 e('HHS Office for Civil Rights',['health','civil-rights'],US,'investigates','https://www.hhs.gov/ocr/','online form','Provider, rights issue','Health privacy and civil rights in health programs.',1),
 e('IRS',['tax-benefits'],US,'investigates','https://www.irs.gov/','online / mail','Tax issue type','Tax problems, identity theft, preparer misconduct.',1),
 e('Social Security Administration',['tax-benefits','health'],US,'adjudicates','https://www.ssa.gov/','online / local office','Benefit type, issue','SSDI/SSI/retirement benefits and appeals.',1),
 e('Department of Veterans Affairs',['tax-benefits','health'],US,'adjudicates','https://www.va.gov/','online / local facility','Benefit/care issue','Veterans benefits and health care.',1),
 e('FDA',['health','consumer'],US,'investigates','https://www.fda.gov/','online report','Product, adverse event','Drugs, food, devices safety reports.',1),
 e('SEC',['consumer'],US,'investigates','https://www.sec.gov/','online tip form','Investment, firm, loss','Securities fraud tips.',1),
 e('FCC',['consumer'],US,'investigates','https://www.fcc.gov/','online complaint','Provider, issue','Phone/internet/TV consumer complaints.',1),
 e('U.S. Department of Education OCR',['education','civil-rights'],US,'investigates','https://www.ed.gov/','online form','School, discrimination basis','Civil rights in education.',1),
 e('U.S. Department of Transportation',['consumer','general'],US,'investigates','https://www.transportation.gov/','online complaint','Carrier/provider, issue','Airline and transportation complaints.',1),
 e('USDA',['environment','consumer'],US,'investigates','https://www.usda.gov/','online report','Program/product, issue','Food, agriculture, rural programs.',1),
 e('National Center for State Courts',['court-case','prosecutor'],['United States','','','','state'],'adjudicates','https://www.ncsc.org/','directory to state courts','State + court type','Find your state court system and self-help resources.',1),
 e('National Association of Attorneys General',['consumer','oversight','civil-rights'],['United States','','','','state'],'investigates','https://www.naag.org/','directory to state AG','State + issue','Find your state Attorney General consumer/civil-rights intake.',1),
 e('LawHelp.org',['legal-aid','housing','family','employment'],['United States','','','','state/local'],'legal-aid','https://www.lawhelp.org/','directory search','State + issue type','Legal aid programs by state and issue. Intake is the program decision.',0),
 e('ACLU',['civil-rights','police-conduct','legal-aid'],['United States','','','','national'],'legal-aid','https://www.aclu.org/','affiliate intake form','State affiliate, facts, deadlines','Civil-liberties intake; media-sharing permission is always your separate choice.',1),
 /* Generic local cells — every county/city has this spot; specific office
    must be verified on its official site, never invented here. */
 e('Agency Internal Affairs / Professional Standards (your city/county agency)',['police-conduct'],['United States','','your county','your city','city/county'],'investigates','','online form / email / mail / in person','Date/time/place, officers, facts, evidence list','Investigates its own officers. Find the official page via your city/county site; ELF never invents the address.',0),
 e('District Attorney / Solicitor (your county)',['prosecutor','crime-victim'],['United States','','your county','','county'],'prosecutes','','mail / in person / referral','Timeline, evidence, witnesses, report number','Decides state criminal charges; discretionary. Verify official county page.',0),
 e('Magistrate / Clerk of Court (your county)',['prosecutor','court-case','family'],['United States','','your county','','county'],'adjudicates','','in person / e-filing where available','Forms, ID where required, fees or waiver','Warrants, protective orders, civil filings. Clerk controls.',0),
 e('Public records custodian (city/county/state agency)',['public-records'],['United States','','your county','your city','city/county/state'],'records','','email / form / mail','Specific records + date range; preservation ask first','Reports, dispatch, policies. Video disclosure/release rules vary by state.',0),
 e('Mayor / City Manager / Council + Community Relations / Citizens Review',['oversight','police-conduct'],['United States','','','your city','city'],'oversight','','email / form / mail','Packet + specific ask; decision letter if appeal-only board','Oversight and forwarding; review boards are often appeal-only after the chief decision.',0),
 e('State certification / licensing board (your state)',['police-conduct','oversight'],['United States','your state','','','state'],'investigates','','form / email / mail','Agency findings when available','Officer certification standards, often reviews after internal affairs.',0),
 e('State Attorney General (your state)',['consumer','civil-rights','oversight'],['United States','your state','','','state'],'investigates','','online form / mail','Issue, business/agency, facts','Consumer protection and state civil-rights intake.',0),
 e('Congressional casework (your U.S. Representative/Senators)',['oversight','general','tax-benefits','immigration'],['United States','your state','','','federal'],'oversight','','online casework form','Agency, issue, privacy release','Casework inquiry to federal agencies; not a court or investigator.',0),
 /* Global / international */
 e('UN Human Rights (OHCHR)',['human-rights','civil-rights'],['Global','','','','international'],'oversight','https://www.ohchr.org/','complaint procedures vary by treaty body','Country, right, domestic remedies tried','Treaty-body and special-procedures routes; exhaustion rules apply.',1),
 e('International Criminal Court',['human-rights'],['Global','','','','international'],'prosecutes','https://www.icc-cpi.int/','information submission','Situation, crimes within jurisdiction','Only gravest crimes within ICC jurisdiction; not a general complaint court.',1),
 e('European Court of Human Rights',['human-rights','civil-rights'],['Council of Europe countries','','','','regional'],'adjudicates','https://www.echr.coe.int/','application form','State, Convention right, domestic remedies exhausted','Europe only; strict deadlines after final domestic decision.',1),
 e('Inter-American Commission on Human Rights (OAS)',['human-rights','civil-rights'],['Americas','','','','regional'],'investigates','https://www.oas.org/','petition','State, right, domestic remedies','Americas regional human-rights petition route.',1),
 e('National government portal (your country)',['general','oversight','consumer','housing','employment'],['your country','','','','national'],'oversight','','official government site search','Subject + region','Every country cell: start at the official national portal, then the ministry/agency for the subject. UNVERIFIED until the specific office is checked.',0),
 e('National human rights institution / ombudsman (your country)',['human-rights','oversight','police-conduct'],['your country','','','','national'],'investigates','','official site form/email','Agency, facts, domestic steps','Most countries have an NHRI/ombudsman; verify yours officially.',0),
 e('Local court / legal aid (your country/region)',['court-case','legal-aid','family','housing'],['your country','your region','','','regional/local'],'legal-aid','','court self-help / legal-aid intake','Issue, deadlines, documents','Adjudication and legal aid are local almost everywhere.',0)];

/* --- Matrix enumeration: every event x every location has a spot --- */
var LOCATION_TIERS=[
 ['global',1],['regional (treaty/court systems)',6],['country',195],
 ['U.S. federal',1],['U.S. state (+DC/territories)',56],
 ['U.S. county (approx.)',3143],['U.S. city/municipality (approx.)',19500],
 ['non-U.S. region/state/province (queued harvest)',0],['non-U.S. city (queued harvest)',0]];
function matrixEnumeration(){
 var subjects=SUBJECTS.length;
 var tiers=LOCATION_TIERS.map(function(t){return{tier:t[0],locations:t[1],cells:t[1]*subjects,
  state:t[1]?'enumerated — verified entries where checked, generic route + UNVERIFIED/queued where not':'queued harvest — spot reserved, no contact invented'};});
 var total=tiers.reduce(function(a,t){return a+t.cells;},0);
 return{subjects:subjects,kinds:KINDS,tiers:tiers,totalCellsEnumerated:total,
  verifiedEntries:ENTRIES.filter(function(x){return x.verification.indexOf('checked')>-1;}).length,
  genericRouteEntries:ENTRIES.filter(function(x){return x.verification==='UNVERIFIED';}).length,
  rule:'Every event/subject x every location has a spot. A cell is either a verified official channel, a generic legitimate route marked UNVERIFIED until the specific office is checked on its official site, or queued harvest. ELF never invents a contact, address, or record number.'};}
function cellFor(subjectId,place){
 place=place||{};
 var hits=ENTRIES.filter(function(x){return x.subjects.indexOf(subjectId)>-1||x.subjects.indexOf('general')>-1;});
 var scored=hits.map(function(x){var sc=0;
  if(place.city&&x.city===place.city)sc+=4; if(place.county&&x.county===place.county)sc+=3;
  if(place.state&&x.state===place.state)sc+=2; if(place.country&&x.country===place.country)sc+=1;
  if(x.verification.indexOf('checked')>-1)sc+=1;
  return{entry:x,score:sc};}).sort(function(a,b){return b.score-a.score;});
 return{subject:subjectId,place:place,cell:'spot exists in matrix',
  channels:scored.map(function(x){return x.entry;}),
  byKind:KINDS.map(function(k){return{kind:k,channels:scored.filter(function(x){return x.entry.kind===k;}).map(function(x){return x.entry.name;})};}),
  state:scored.length?'channels listed; verify specific local office officially before sending':'queued harvest — no verified channel yet, ELF says so and researches legitimate routes, never invents one'};}
function subjectOf(text){
 var t=s(text).toLowerCase();var best='general',bs=0;
 SUBJECTS.forEach(function(x){var sc=x[2].filter(function(k){return t.indexOf(k)>-1;}).length;
  if(sc>bs){bs=sc;best=x[0];}});
 return best;}
function searchContacts(query,place){
 var subj=subjectOf(query);var cell=cellFor(subj,place||{});
 var q=s(query).toLowerCase();
 var extra=ENTRIES.filter(function(x){return (x.name+' '+x.subjects.join(' ')).toLowerCase().indexOf(q)>-1&&cell.channels.indexOf(x)<0;});
 return{subject:subj,channels:cell.channels.concat(extra),byKind:cell.byKind,state:cell.state,matrix:matrixEnumeration()};}

/* --- Say it / file it / find how to report (the manner that works) --- */
function reportPlan(c,user){
 var intake=c.intake||{};var text=(intake.vent||'')+' '+(intake.outcome||'');
 var subj=subjectOf(text);
 var place={country:'United States',state:'',county:'',city:''};
 if(C.jurisdictionOf){var j=C.jurisdictionOf(c);place.state=j.state||'';place.county=j.county||'';place.city=j.city||'';}
 var cell=cellFor(subj,place);
 var waves=[1,2,3].map(function(w){return{wave:w,channels:cell.channels.slice((w-1)*3,w*3).map(function(x){
   return{name:x.name,kind:x.kind,method:x.method,officialSite:x.officialSite,verification:x.verification,requiredFields:x.requiredFields};})};});
 var draft=null;
 if(cell.channels.length&&C.prepareContact){try{var p=C.prepareContact(c,cell.channels[0].name);if(p&&p.ok)draft={recipient:p.recipient,subject:p.subject,body:p.body};}catch(e){}}
 if(!draft&&cell.channels.length)draft={recipient:cell.channels[0].name+' — verify exact official recipient before sending',
  subject:'Request for review / action within your office authority — '+(c.caseNumber||'ELF case')+' (ELF internal reference only)',
  body:'ELF draft from your account, exact text shown for your approval before anything sends.\n\nWhat happened (your words, context kept): '+(intake.vent||'(vent first — ELF organizes after)')+
   '\n\nWhere/when: '+(intake.eventPlace||'(place)')+' '+(intake.eventDate||'')+
   '\n\nRequested action: review within your authority, preserve relevant records, and reply in writing'+((user&&user.emailOnly)||intake.emailOnly?' by email only':'')+
   '. Optional permissions are left blank unless you choose them.'};
 return{subject:subj,place:place,cell:cell,waves:waves,draft:draft,
  steps:['You say it — rant, record, or inform, messy is fine.','ELF organizes: whole picture, timeline, evidence, violations file, context kept not clipped.',
   'ELF finds how to report: legitimate channels for this subject at this location, investigate/prosecute/adjudicate/legal-aid distinguished, official site + required fields + verification state.',
   'ELF shows the exact draft and exact recipient. Nothing sends without sign-in attestation and your yes on that exact text.',
   'On your yes, ELF files/sends by the route shown (your email/form/mail today; backend email is design, labeled) and reports exactly what was sent, to whom, when.',
   'Record numbers and replies are surfaced in full as they land and logged in real states — drafted is never called filed.',
   'Want it bigger? Say "wave going" and ELF widens to the next legitimate channels, same approval gate.',
   'Advocacy draft strong; honest odds separate and labeled speculation. A closed door reroutes to the next avenue — never "nothing can be done."'],
  odds:'Honest odds (speculation, separate from the advocacy draft): intake/review and a written response are realistic where the channel fits; investigation, discipline, charges, or money depend on evidence, jurisdiction, and the office — ELF never guarantees an outcome.',
  attested:!!(C.attested&&C.attested(user)),
  gate:'Send/file gate: sign-in attestation + your yes on exact recipient/subject/body. Email-only honored; a form demanding a phone you will not give is stopped and another legitimate route used. Optional permissions left blank as your call.'};}
function reportPlanText(c,user){var p=reportPlan(c,user);
 return 'SAY IT — FILE IT — FIND HOW TO REPORT\nSubject cell: '+p.subject+' · Place: '+[p.place.city,p.place.county,p.place.state,p.place.country].filter(Boolean).join(', ')+
 '\n\nHOW ELF WORKS IT\n'+p.steps.map(function(x,i){return(i+1)+'. '+x;}).join('\n')+
 '\n\nCHANNELS FOR THIS CELL (verify specific local office officially)\n'+p.cell.channels.map(function(x){
   return '- '+x.name+' ['+x.kind+' · '+x.level+'] via '+x.method+(x.officialSite?' · '+x.officialSite:'')+' · needs: '+x.requiredFields+' · '+x.verification;}).join('\n')+
 '\n\nWAVES\n'+p.waves.map(function(w){return'Wave '+w.wave+': '+(w.channels.map(function(x){return x.name;}).join(' · ')||'queued — ELF researches more legitimate channels');}).join('\n')+
 (p.draft?'\n\nEXACT DRAFT SHOWN FOR YOUR YES\nTo: '+p.draft.recipient+'\nSubject: '+p.draft.subject+'\n\n'+p.draft.body:'')+
 '\n\n'+p.gate+'\n'+p.odds+
 '\n\nMatrix: '+p.cell.state+'. '+matrixEnumeration().rule;}

C.CONTACT_SUBJECTS=SUBJECTS;C.CONTACT_KINDS=KINDS;C.GLOBAL_CONTACTS=ENTRIES;
C.contactMatrix=matrixEnumeration;C.contactCell=cellFor;C.subjectOf=subjectOf;
C.searchContacts=searchContacts;C.reportPlan=reportPlan;C.reportPlanText=reportPlanText;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

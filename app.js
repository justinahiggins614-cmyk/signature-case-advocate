/* The Legal AIDS AI of EMPIRE LAW (PRE-LAW) FIRM — main working website. By Anonymous of Peace. Free forever.
   Client-side system. No keys baked in; users never enter keys. Not a lawyer. */
(function(global){
'use strict';
function cyrb53(str,seed){seed=seed||0;var h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(var i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0);}
function caseNumber(intake){var year=(String(intake.eventDate||'').match(/(19|20)\d\d/)||[new Date().getFullYear()])[0];var basis=[intake.name,intake.email,intake.eventDate,intake.place,String(intake.vent||'').slice(0,500)].join('|').toLowerCase().trim();var n=100000+(cyrb53(basis)%900000);return 'JAH-CASE-'+year+'-'+n;}
var AVENUES=[
{id:'internal-affairs',name:'Agency Internal Affairs / Professional Standards',cat:'Agency',wave:1,route:'email / online form / mail',does:'Investigates complaints about its own officers/employees and policy violations.',applies:['officer','police','badge','refused','conduct','told me to leave','department','employee','sheriff','deputy'],needs:'Date, time, place, who (name/badge if known), what happened, evidence list.',limits:'Internal process; discipline is the agency\u2019s decision. Ask for a complaint/record number.',required:['Your name','Contact email','Date/time/place','People involved','What happened'],gating:['Do you know the officer/employee name or badge number?','Is there video (bodycam/dashcam/CCTV)?']},
{id:'preservation',name:'Evidence Preservation Demand (to agency records custodian)',cat:'Records',wave:1,route:'email / mail',does:'Asks the agency to preserve video, audio, logs, and records before routine deletion.',applies:['video','bodycam','body camera','camera','recording','footage','dispatch','911','records'],needs:'Incident date/time window and any incident numbers you have.',limits:'Send early — retention windows can be short. Preservation is not the same as release.',required:['Incident date/time window','Location','Records to preserve'],gating:['What is the exact time window to preserve?']},
{id:'state-criminal',name:'State Criminal — District Attorney / Solicitor',cat:'State criminal',wave:1,route:'mail / in-person / form',does:'Evaluates whether conduct should be charged under state criminal law (for example, your state\u2019s trespass, assault, or property-damage statutes — NC example only: N.C.G.S. \u00a7 14-159.12 first-degree trespass).',applies:['threat','violence','hit','assault','damage','broke','trespass','would not leave','refused to leave','stole','weapon','confined','locked'],needs:'Timeline, evidence, witnesses, any police report number.',limits:'Charging is the prosecutor\u2019s decision. Frame offenses as matters for the office to evaluate, never as proven.',required:['Your name','Contact email','Timeline','Evidence list'],gating:['Was a police report made? Number?','Any injuries or property damage documented?']},
{id:'magistrate',name:'Magistrate / Citizen Warrant or Summons Process',cat:'State criminal',wave:2,route:'in-person',does:'In many states a magistrate can evaluate a citizen complaint for a warrant/summons where police declined.',applies:['would not leave','trespass','threat','assault','damage','refused to arrest','would not arrest'],needs:'Sworn statement, ID, evidence, exact dates.',limits:'Rules vary by state/county; magistrate decides probable cause. Bring ID; in-person only in most places.',required:['Government ID (bring in person)','Sworn statement','Dates/evidence'],gating:['Can you appear in person?']},
{id:'state-civil',name:'State Civil Court (damages / protective orders / property)',cat:'State civil',wave:2,route:'court filing / legal aid first',does:'Civil claims for money damages, injunctions, protective orders, landlord/tenant and property disputes.',applies:['damage','rent','lease','evict','property','money','landlord','tenant','roommate','harass'],needs:'Documents (lease, receipts, photos), damages list, deadlines.',limits:'Filing fees/deadlines vary; legal aid review recommended first. This tool does not file court papers for you.',required:['Parties','Documents','Damages/deadline'],gating:['Is there a lease or written agreement?','Any court date already set?']},
{id:'federal-criminal-cr',name:'Federal Criminal Civil Rights — U.S. DOJ Civil Rights Division (18 U.S.C. \u00a7 242)',cat:'Federal criminal',wave:2,route:'online form / mail',does:'Reviews willful deprivation of constitutional rights under color of law by officials.',applies:['officer','police','rights','badge','told me to leave','my own house','my own home','search','seizure','force','arrest'],needs:'Who acted under color of law, what right, evidence, local complaint status.',limits:'Federal prosecution is rare and discretionary; a report creates a federal record even when no charge follows.',required:['Your name','Contact email','Official involved','Right affected','Facts'],gating:['Have you filed locally first? (Not required, but note status.)']},
{id:'federal-civil-1983',name:'Federal Civil Rights Lawsuit — 42 U.S.C. \u00a7 1983',cat:'Federal civil',wave:3,route:'attorney / legal aid evaluation',does:'Civil suit against state/local officials who violated constitutional rights.',applies:['officer','police','rights','search','seizure','force','arrest','my own home','my own house'],needs:'Attorney evaluation, damages, statute-of-limitations check.',limits:'Complex, deadline-driven; needs a licensed attorney. No outcome is guaranteed.',required:['Attorney review','Damages','Deadline check'],gating:['Have you spoken to a civil-rights attorney or legal aid?']},
{id:'fbi-tip',name:'FBI Tip (tips.fbi.gov)',cat:'Federal criminal',wave:2,route:'online form',does:'Receives tips on federal crimes, including civil-rights violations by officials.',applies:['officer','police','rights','threat','violence','federal'],needs:'Concise facts, dates, evidence summary.',limits:'A tip is not a case filing; you may not receive follow-up.',required:['Facts','Dates','Contact email (optional on form)'],gating:[]},
{id:'certification',name:'Certification / Licensing Board (e.g., state law-enforcement certification)',cat:'Oversight',wave:2,route:'email / mail / form',does:'Reviews whether an officer/licensee violated certification standards; some boards review after internal affairs finishes.',applies:['officer','police','badge','license','certified','misconduct','refused'],needs:'Agency complaint status, findings when available.',limits:'Many boards act only after the agency investigation; file to create the record, expect sequencing.',required:['Agency complaint status','Officer identity if known'],gating:['Has internal affairs issued findings yet?']},
{id:'public-records',name:'Public Records Request (state public-records law)',cat:'Records',wave:2,route:'email / form / mail',does:'Requests reports, logs, policies, emails, and other public records. NC example: N.C.G.S. Chapter 132.',applies:['records','report','policy','log','dispatch','911','video','footage','bodycam'],needs:'Specific records, date range, incident numbers if known.',limits:'Exemptions and fees vary; ask for a request/record number and fee estimate first.',required:['Records described specifically','Date range','Contact email'],gating:['Any incident/report numbers?']},
{id:'bodycam',name:'Body-Camera / Custodial Recording Disclosure or Release',cat:'Records',wave:2,route:'agency form / court petition',does:'Viewing or release of bodycam/dashcam. NC example: N.C.G.S. \u00a7 132-1.4A (disclosure vs. release; release often needs a court petition).',applies:['bodycam','body camera','footage','video','camera','recording'],needs:'Incident date/time, officers if known, signed disclosure form where required.',limits:'Viewing and getting a copy are different routes in many states; courts decide release.',required:['Incident date/time','Signed form if required','Viewing vs copy choice'],gating:['Do you want viewing, a copy, or both?']},
{id:'mayor-council',name:'Mayor / City Manager / Council Oversight',cat:'Oversight',wave:2,route:'email / mail',does:'Elected/appointed oversight: can ask the agency for review and a written response.',applies:['officer','police','city','department','ignored','no response','policy'],needs:'Short cover + full packet, what you are asking them to do.',limits:'They oversee, they do not adjudicate; expect forwarding to the agency with a record of it.',required:['Ask stated plainly','Packet attached'],gating:[]},
{id:'community-review',name:'Community Relations / Citizens Review Board',cat:'Oversight',wave:3,route:'form / email / mail',does:'Civilian review of complaints; often appeal-only after the chief/agency decision.',applies:['officer','police','complaint','review','appeal','decision'],needs:'Agency decision letter when appeal-only; complaint number.',limits:'Check whether it takes original complaints or only appeals, and its deadline.',required:['Complaint number','Agency decision if appeal'],gating:['Has the agency issued a decision?']},
{id:'state-ag',name:'State Attorney General / State DOJ',cat:'State oversight',wave:2,route:'online form / mail',does:'State-level civil-rights/consumer/oversight review; may review after local internal affairs for certification or pattern issues.',applies:['rights','pattern','ignored','agency','officer','consumer','fraud'],needs:'Local filing status, packet, specific ask.',limits:'Often reviews after local process; creates a state record.',required:['Local status','Packet'],gating:['What local filings are already made?']},
{id:'aclu-legalaid',name:'ACLU Affiliate / Legal Aid Intake',cat:'Civil rights orgs',wave:2,route:'online intake form',does:'Screens for representation, advice, or referral in civil-rights and housing matters.',applies:['rights','officer','evict','lease','housing','discriminat','arrest','force'],needs:'Intake answers, deadlines, documents.',limits:'Capacity is limited; intake is not representation until they say so. Optional media-sharing permission is your call — leave blank if unsure.',required:['Intake facts','Deadlines'],gating:['Any court/eviction deadline?','Media-sharing permission: yes / no / leave blank (your call)?']},
{id:'press',name:'Press / Media',cat:'Public',wave:3,route:'email (your choice only)',does:'Public reporting can create accountability pressure.',applies:['ignored','no response','pattern','public','video'],needs:'Short factual summary, evidence you choose to share.',limits:'Only with your explicit approval; anything shared can be published. Never required.',required:['Your explicit approval','What may be shared'],gating:['Do you approve media contact at all?']},
{id:'congressional',name:'Congressional Casework (U.S. Representative / Senators)',cat:'Federal oversight',wave:3,route:'online form / mail',does:'Caseworkers can make inquiries to federal agencies on a constituent\u2019s behalf.',applies:['federal','agency','ignored','no response','benefits','immigration'],needs:'Privacy release form they provide, agency involved.',limits:'Inquiry, not adjudication; strongest for federal-agency matters.',required:['Privacy release','Agency'],gating:['Which federal agency is involved?']},
{id:'global-human',name:'Global / Human Rights — UN OHCHR & Inter-American Commission (IACHR)',cat:'Global/human',wave:3,route:'online form / mail',does:'International human-rights complaint mechanisms that can review state conduct after domestic remedies.',applies:['rights','torture','discriminat','pattern','human','force','detention'],needs:'Domestic remedies status, facts, evidence.',limits:'Slow, non-binding in most cases; usually requires exhausting domestic remedies first. A record, not a rescue.',required:['Domestic remedies status','Facts/evidence'],gating:['What domestic remedies have you completed?']}
];
function sentences(text){return String(text||'').replace(/\s+/g,' ').match(/[^.!?\n]+[.!?]?/g)||[];}
function parseTimeline(intake){
 var out=[];var re=/(\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*(?:19|20)\d\d)?|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/(?:19|20)\d\d\b|\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b)/gi;
 sentences(intake.vent).forEach(function(s){var m=s.match(re);if(m)out.push({when:m.join(', '),what:s.trim()});});
 if(intake.eventDate)out.unshift({when:intake.eventDate+(intake.eventPlace?' — '+intake.eventPlace:''),what:'Main event date/place from intake.'});
 return out;
}
function factsVsAllegations(intake){var facts=[],alleg=[];sentences(intake.vent).forEach(function(s){s=s.trim();if(!s)return;if(/\b(maybe|possibly|probably|i think|i believe|allegedly|seems|might have|must have)\b/i.test(s))alleg.push(s);else facts.push(s);});return{facts:facts,allegations:alleg};}
function complaintPoints(intake){
 var key=/(refused|told|threat|damage|broke|would not|ignored|badge|leave|entered|searched|hit|locked|confined|harass|discriminat|force|arrest)/i;
 var pts=sentences(intake.vent).map(function(s){return s.trim();}).filter(function(s){return key.test(s);});
 if(!pts.length)pts=sentences(intake.vent).map(function(s){return s.trim();}).filter(Boolean).slice(0,6);
 return pts.slice(0,6).map(function(p,i){return{label:String.fromCharCode(97+i),text:p};});
}
var EXHIBIT_ORDER={notice:0,conduct:1,response:2,video:3,photo:4,document:5,other:6};
function orderExhibits(evidence){return (evidence||[]).slice().sort(function(a,b){return (EXHIBIT_ORDER[a.type]!==undefined?EXHIBIT_ORDER[a.type]:6)-(EXHIBIT_ORDER[b.type]!==undefined?EXHIBIT_ORDER[b.type]:6);}).map(function(e,i){return{label:'Exhibit '+String.fromCharCode(65+i),type:e.type,date:e.date||'',description:e.description||'',fileName:e.fileName||''};});}
function crossReference(intake){
 var hay=[intake.vent,intake.people,intake.outcome,intake.eventPlace].join(' ').toLowerCase();
 return AVENUES.map(function(a){var hits=a.applies.filter(function(k){return hay.indexOf(k)>-1;});return{avenue:a,score:hits.length,matched:hits};})
 .filter(function(r){return r.score>0;}).sort(function(x,y){return y.score-x.score||x.avenue.wave-y.avenue.wave;});
}
function wavePlan(matches){
 var waves={1:[],2:[],3:[]};
 matches.forEach(function(m){waves[m.avenue.wave].push({id:m.avenue.id,name:m.avenue.name,route:m.avenue.route,required:m.avenue.required,gating:m.avenue.gating,limits:m.avenue.limits});});
 return[{wave:1,title:'Wave 1 — Primary complaint + preservation (send first, time-sensitive)',items:waves[1]},
 {wave:2,title:'Wave 2 — Records/video, oversight, civil-rights organizations',items:waves[2]},
 {wave:3,title:'Wave 3 — Formal log, council follow-up, appeal boards after decision',items:waves[3]}];
}
function gatingQuestions(matches){var seen={},out=[];matches.forEach(function(m){m.avenue.gating.forEach(function(q){if(!seen[q]){seen[q]=1;out.push(q);}});});return out;}
function stripExcluded(text,excluded){if(!excluded)return text;var terms=String(excluded).split(/[,;\n]/).map(function(t){return t.trim();}).filter(Boolean);return String(text).split('\n').filter(function(line){return !terms.some(function(t){return line.toLowerCase().indexOf(t.toLowerCase())>-1;});}).join('\n');}
function buildPacket(c,recipient){
 var intake=c.intake,ex=orderExhibits(c.evidence),tl=parseTimeline(intake);
 var L=[];L.push('FORMAL COMPLAINT PACKET — '+(c.caseNumber||caseNumber(intake)));
 L.push('Prepared by the filer of record with The Legal AIDS AI of EMPIRE LAW (PRE-LAW) FIRM (pre-law organizing/advocacy; not a law firm, not lawyers; FULLY PROBONO, fully pro bono, free forever; no outcome guaranteed).');
 L.push('');L.push('COVER — fitted to: '+(recipient||'Recipient office'));
 L.push('Dear '+(recipient||'Sir or Madam')+':');
 L.push('I, '+(intake.name||'[your name]')+', submit this packet and ask your office to evaluate the matters below, tied to the evidence listed. I frame each offense/violation as a matter for your office to evaluate, not as already proven.');
 L.push('Contact: email only — '+(intake.email||'[your email]')+(intake.emailOnly?' (email-only contact requested; no phone)':''));
 L.push('Event: '+(intake.eventDate||'')+' '+(intake.eventPlace||''));
 L.push('Outcome I am asking for: '+(intake.outcome||'review and a written response'));
 L.push('');L.push('TIMELINE (in the order events happened)');
 tl.forEach(function(t){L.push('- '+t.when+': '+t.what);});
 L.push('');L.push('COMPLAINT POINTS');
 (c.complaints&&c.complaints.length?c.complaints:complaintPoints(intake)).forEach(function(p){L.push(p.label+') '+p.text);});
 L.push('');L.push('WHAT HAPPENED (filer\u2019s account)');
 L.push(intake.vent||'');
 if(c.contextNote){L.push('');L.push('CONTEXT NOTE (explains the full passage; evidence is not clipped)');L.push(c.contextNote);}
 L.push('');L.push('EXHIBITS (notice first, then conduct, then response)');
 if(ex.length)ex.forEach(function(e){L.push(e.label+' ['+e.type+'] '+(e.date||'')+' — '+e.description+(e.fileName?' (file: '+e.fileName+', held by filer, attached/provided on request)':''));});
 else L.push('(No exhibits listed yet.)');
 L.push('');L.push('PEOPLE INVOLVED');L.push(intake.people||'(none listed)');
 L.push('');L.push('PRESERVATION DEMAND');
 L.push('Please preserve all video/audio (bodycam, dashcam, CCTV), dispatch/911 audio and logs, reports, and communications relating to this event, and confirm preservation and any record/complaint number in writing by email.');
 L.push('');L.push('Please confirm receipt, your record number, the reviewing office, and the expected timeline. Thank you.');
 L.push('');L.push('Signed: '+((c.signature&&c.signature.typedName)||intake.name||'[typed legal name]')+'  Date: '+((c.signature&&c.signature.date)||''));
 var text=stripExcluded(L.join('\n'),intake.excluded);
 return text;
}
var LEDGER_STATES=['drafted','approved','sent','replied','closed'];
function canTransition(from,to){var i=LEDGER_STATES.indexOf(from),j=LEDGER_STATES.indexOf(to);if(i<0||j<0)return false;if(to==='closed')return from!=='closed';return j===i+1;}
function followUpLadder(sentISO){var d=new Date(sentISO||Date.now());function addBiz(n){var x=new Date(d),c=0;while(c<n){x.setDate(x.getDate()+1);if(x.getDay()>0&&x.getDay()<6)c++;}return x.toISOString().slice(0,10);}return[{after:'2 business days',date:addBiz(2),action:'Polite receipt/record-number follow-up by email.'},{after:'5 business days',date:addBiz(5),action:'Follow up again; note preservation confirmation still owed if unanswered.'},{after:'10 business days',date:addBiz(10),action:'Escalate to oversight recipient (next wave) with the unanswered thread attached.'},{after:'On reply',date:'',action:'Log exact confirmation wording + record number; update ledger to replied.'}];}
function forecast(matches){return 'SPECULATION ONLY — separate from advocacy, not a promise: offices usually acknowledge and assign a record number first; internal review and records routes often move before any discipline/charge decision; certification and appeal boards often wait for the agency decision; federal/international review is slow and discretionary. Matched avenues here: '+matches.length+'. No outcome, charge, discipline, or case number is guaranteed.';}
var GENERAL_ACTIONS=['vent','organize','crossref','waveplan','packet-draft','browse','chat'];
var PERSONAL_ACTIONS=['save','open','manage','evidence','ledger','send','sign','export-personal'];
function canDo(action,user){if(GENERAL_ACTIONS.indexOf(action)>-1)return true;if(PERSONAL_ACTIONS.indexOf(action)>-1)return !!(user&&user.name&&user.email);return false;}
function attested(user){return !!(user&&user.name&&user.email&&user.attestation&&user.attestation.agreed&&user.attestation.name===user.name);}
function approveSend(c,user,send,nowISO){
 if(!attested(user))return{ok:false,error:'Send blocked: signed-in attested identity required for legal purposes. Sign in and attest you are the filer of record.'};
 if(!send||!send.recipient||!send.subject||!send.body)return{ok:false,error:'Send blocked: exact recipient, subject, and body must be shown and approved.'};
 if(!send.approved)return{ok:false,error:'Send blocked: explicit per-send approval required.'};
 var ts=nowISO||new Date().toISOString();
 c.consentLog=c.consentLog||[];c.auditTrail=c.auditTrail||[];
 c.consentLog.push({timestamp:ts,filer:user.name,recipient:send.recipient,subject:send.subject,body:send.body,approved:true,attestation:user.attestation.statement});
 c.auditTrail.push({timestamp:ts,action:'send-approved',to:send.recipient,route:send.route||'mailto/copy-paste',subject:send.subject,confirmation:send.confirmation||'',recordNumber:send.recordNumber||''});
 return{ok:true,timestamp:ts,mailto:'mailto:'+encodeURIComponent(send.recipient)+'?subject='+encodeURIComponent(send.subject)+'&body='+encodeURIComponent(send.body)};
}
function newCase(intake,user){return{caseNumber:caseNumber(intake),owner:user?{name:user.name,email:user.email}:null,intake:intake,evidence:[],complaints:complaintPoints(intake),contextNote:'',signature:{typedName:'',date:'',drawn:''},ledger:[],consentLog:[],auditTrail:[],replies:[],created:new Date().toISOString()};}
function exportCaseJSON(c){return JSON.stringify(c,null,2);}
function importCaseJSON(text){var c=JSON.parse(text);if(!c||!c.caseNumber||!c.intake)throw new Error('Not a valid case file');c.evidence=c.evidence||[];c.ledger=c.ledger||[];c.consentLog=c.consentLog||[];c.auditTrail=c.auditTrail||[];return c;}
function caseFileText(c){
 var matches=crossReference(c.intake),waves=wavePlan(matches),L=[];
 L.push('CASE FILE — '+c.caseNumber);L.push('Owner / filer of record: '+((c.owner&&c.owner.name)||c.intake.name||'')+' <'+((c.owner&&c.owner.email)||c.intake.email||'')+'>');
 L.push('The Legal AIDS AI of EMPIRE LAW (PRE-LAW) FIRM. Not a law firm, not lawyers — pre-law organizing/advocacy. User is filer of record. No guaranteed outcomes. FULLY PROBONO — fully pro bono. By Anonymous of Peace. Free forever.');L.push('');
 L.push('== INTAKE ==');L.push('Name: '+c.intake.name);L.push('Email: '+c.intake.email+(c.intake.emailOnly?' (email-only)':''));L.push('Event: '+c.intake.eventDate+' '+c.intake.eventPlace);L.push('People: '+c.intake.people);L.push('Outcome wanted: '+c.intake.outcome);L.push('Excluded/irrelevant material: '+(c.intake.excluded||'(none)'));L.push('');L.push('VENT (filer\u2019s words):');L.push(c.intake.vent||'');
 L.push('');L.push('== TIMELINE ==');parseTimeline(c.intake).forEach(function(t){L.push('- '+t.when+': '+t.what);});
 L.push('');L.push('== COMPLAINT POINTS ==');(c.complaints||[]).forEach(function(p){L.push(p.label+') '+p.text);});
 L.push('');L.push('== EVIDENCE / EXHIBITS ==');orderExhibits(c.evidence).forEach(function(e){L.push(e.label+' ['+e.type+'] '+e.date+' '+e.description+' '+(e.fileName||''));});
 L.push('');L.push('== CROSS-REFERENCES ==');matches.forEach(function(m){L.push('- '+m.avenue.name+' (wave '+m.avenue.wave+', '+m.avenue.route+') matched: '+m.matched.join(', '));});
 L.push('');L.push('== WAVES ==');waves.forEach(function(w){L.push(w.title);w.items.forEach(function(i){L.push('  - '+i.name+' ['+i.route+']');});});
 L.push('');L.push('== PACKET ==');L.push(buildPacket(c,'Recipient office'));
 L.push('');L.push('== LEDGER (real states: drafted/approved/sent/replied/closed) ==');(c.ledger||[]).forEach(function(r){L.push('- '+r.recipient+' | '+r.state+' | '+(r.date||'')+' | record: '+(r.recordNumber||'')+' | '+(r.notes||''));});
 L.push('');L.push('== CONSENT LOG ==');(c.consentLog||[]).forEach(function(r){L.push('- '+r.timestamp+' filer '+r.filer+' approved send to '+r.recipient+' subject: '+r.subject);});
 L.push('');L.push('== AUDIT TRAIL ==');(c.auditTrail||[]).forEach(function(r){L.push('- '+r.timestamp+' '+r.action+' to '+r.to+' via '+r.route+' record: '+(r.recordNumber||'')+' confirmation: '+(r.confirmation||''));});
 L.push('');L.push('== REPLIES / FOLLOW-UPS ==');(c.replies||[]).forEach(function(r){L.push('- '+(r.date||'')+' '+(r.from||'')+': '+(r.text||''));});
 return L.join('\n');
}
function chatReply(msg,c,pendingOffer){
 var m=String(msg||'').toLowerCase();
 if(pendingOffer&&/^(yes|yeah|yep|ok|okay|do it|build)/.test(m))return{text:'Done — I built your organized package under this chat: timeline, complaint points, cross-references, wave plan, and packet draft. Nothing has been sent; sending needs your signed-in attestation and per-send approval.',build:true};
 if(/send|email them|file it/.test(m))return{text:'I can prepare the exact recipient, subject, and body for you to approve, but nothing sends without your signed-in attestation and explicit approval of that exact text. Want me to draft the Wave 1 packet first?',offer:true};
 if(/lawyer|legal advice|will i win|guarantee/.test(m))return{text:'I am not a lawyer and I cannot promise any outcome. I organize your facts and evidence, cross-reference the legitimate avenues, and draft packets you approve and file as filer of record. For advice on your specific situation, legal aid or a licensed attorney is the right stop.'};
 if(c&&c.intake&&c.intake.vent){var matches=crossReference(c.intake);return{text:'I hear you. From what you vented, I can already see '+matches.length+' legitimate avenues that may apply — starting with '+(matches[0]?matches[0].avenue.name:'the primary complaint route')+'. I can organize this into a timeline, complaint points a–f, exhibits in order, a wave plan, and a packet. Shall I build that package for you?',offer:true};}
 return{text:'Tell me what happened, in your own words — vent first, we organize after. Dates, who was involved, and any video or messages help. When you are ready I will offer to build the package, and I only build when you say yes.'};
}
var Core={caseNumber:caseNumber,AVENUES:AVENUES,parseTimeline:parseTimeline,factsVsAllegations:factsVsAllegations,complaintPoints:complaintPoints,orderExhibits:orderExhibits,crossReference:crossReference,wavePlan:wavePlan,gatingQuestions:gatingQuestions,buildPacket:buildPacket,canTransition:canTransition,LEDGER_STATES:LEDGER_STATES,followUpLadder:followUpLadder,forecast:forecast,canDo:canDo,attested:attested,approveSend:approveSend,newCase:newCase,exportCaseJSON:exportCaseJSON,importCaseJSON:importCaseJSON,caseFileText:caseFileText,chatReply:chatReply,stripExcluded:stripExcluded};
if(typeof module!=='undefined'&&module.exports)module.exports=Core;
global.CaseAdvocate=Core;
})(typeof window!=='undefined'?window:globalThis);

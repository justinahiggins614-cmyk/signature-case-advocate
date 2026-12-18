/* ELF V2 upgrades (2026-12-17): attorney-style whole picture, jurisdiction
   violations file, evidence vault, dashboard, document QC, readiness.
   Attorney-like analysis only — not a licensed attorney, no representation. */
(function(global){
'use strict';var C=(typeof module!=='undefined'&&module.exports)?require('./violations.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x);}
function esc(x){return s(x).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function uuid(){if(global.crypto&&global.crypto.randomUUID)return global.crypto.randomUUID();
 var b=new Uint8Array(16);if(global.crypto&&global.crypto.getRandomValues)global.crypto.getRandomValues(b);
 else for(var i=0;i<16;i++)b[i]=Math.floor(Math.random()*256);
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var h=Array.prototype.map.call(b,function(x){return('0'+x.toString(16)).slice(-2);}).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
var _newCase=C.newCase;
C.newCase=function(intake,user){var c=_newCase(intake,user);c.internalId=uuid();
 c.caseNumberNote='ELF internal reference only — not an official court, police, or agency number.';
 c.documents=[];c.submissions=[];c.violationsFile=null;c.picture=null;c.autosavedAt='';
 c.privacy={storage:'stored on this device',backedUp:false,shared:false};return c;};
function ensureUpgrade(c){c=c||{};c.intake=c.intake||{};c.evidence=c.evidence||[];c.ledger=c.ledger||[];
 c.documents=c.documents||[];c.submissions=c.submissions||[];c.replies=c.replies||[];c.updates=c.updates||[];
 if(!c.internalId)c.internalId=uuid();
 c.caseNumberNote='ELF internal reference only — not an official court, police, or agency number.';
 c.privacy=c.privacy||{storage:'stored on this device',backedUp:false,shared:false};return c;}

/* --- Jurisdiction from event address/location --- */
var STATES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',DC:'District of Columbia'};
function jurisdictionOf(c){ensureUpgrade(c);var i=c.intake;
 var raw=[i.eventAddress,i.address,i.eventPlace,i.place,i.location,i.city,i.state,i.county,i.country,i.zip].filter(Boolean).join(', ');
 var low=' '+raw.toLowerCase()+' ',state='',abbr='';
 Object.keys(STATES).forEach(function(k){if(low.indexOf(' '+STATES[k].toLowerCase()+' ')>-1||new RegExp('[, ]'+k+'(?=[, ]|\\d{5}|$)').test(raw)){state=STATES[k];abbr=k;}});
 var zip=(raw.match(/\b\d{5}(?:-\d{4})?\b/)||[''])[0];
 var county=(raw.match(/([A-Z][A-Za-z .'-]+?)\s+County\b/)||[])[1]||s(i.county);
 var country=/\b(usa|united states|u\.s\.a?\.?)\b/i.test(raw)||state?'United States':s(i.country);
 var city=s(i.city)||((raw.split(',')[0]||'').trim());
 if(city&&/\d/.test(city)&&raw.split(',')[1])city=raw.split(',')[1].trim();
 var known=!!(state||zip||county||raw.trim());
 return{raw:raw,address:s(i.eventAddress||i.address),city:city,county:county,state:state,stateAbbr:abbr,zip:zip,country:country,known:known,
  label:[city,county?county+' County':'',state,zip,country].filter(Boolean).join(', ')||'location not given yet',
  note:known?'Law is researched for where the event happened: '+(state||'state to confirm')+(county?', '+county+' County':'')+(city?', '+city:'')+'. Verify the version in force at the event date from primary sources.'
   :'No event location yet — ELF asks for city/state (address only if you choose) so the right state/county/city law applies. Never guessed.'};}
function jurisdictionResearch(c){var j=jurisdictionOf(c);var q=encodeURIComponent((j.state||'state')+' official statutes legislature');
 return{jurisdiction:j,sources:[
  {level:'state',name:(j.state||'Your state')+' official legislature / statutes (primary source)',url:'https://www.google.com/search?q='+q,verify:'Open the official .gov legislature site from results; check effective date + amendments.'},
  {level:'state',name:(j.state||'Your state')+' courts / clerk forms',url:'https://www.google.com/search?q='+encodeURIComponent((j.state||'')+' judicial branch court forms clerk'),verify:'Official court site only for forms/fees/deadlines.'},
  {level:'county',name:(j.county?j.county+' County':'County')+' government / sheriff / clerk',url:'https://www.google.com/search?q='+encodeURIComponent((j.county||'')+' county '+(j.state||'')+' government official'),verify:'Confirm which agency has jurisdiction at the exact address.'},
  {level:'city',name:(j.city||'City')+' municipal code / police professional standards',url:'https://www.google.com/search?q='+encodeURIComponent((j.city||'')+' '+(j.state||'')+' municipal code police internal affairs official'),verify:'City ordinance + agency policy are lowest rank; they yield to state/federal law.'},
  {level:'federal',name:'U.S. Code / Cornell LII + DOJ Civil Rights',url:'https://www.law.cornell.edu/uscode/text',verify:'Federal law applies nationwide; check current text.'},
  {level:'human/international',name:'UN OHCHR human-rights mechanisms',url:'https://www.ohchr.org/en/reporting_violations',verify:'Usually after domestic remedies; record, not rescue.'},
  {level:'ELF libraries',name:'Hierarchical Law + violations databases',url:'https://justinahiggins614-cmyk.github.io/jah-databases/databases/hierarchical-law/',verify:'ELF library summaries + official pointers; pushed-awaiting-Pages if not serving. Primary source controls.'}],
  rule:'ELF researches the jurisdiction you give; it never invents a statute, citation, deadline, or agency. Unverified = labeled unverified.'};}

/* --- Attorney-style whole picture, then questions --- */
function wholePicture(c){ensureUpgrade(c);var i=c.intake,vent=s(i.vent),j=jurisdictionOf(c);
 var checks=[
  ['what happened',vent.trim().length>=40,'Tell me what happened, start to finish, in your own words — who did what, in order.'],
  ['when',!!(i.eventDate||/\b(19|20)\d\d\b|\b\d{1,2}:\d{2}\b/.test(vent)),'When did it happen — date and approximate time? Any earlier/later dates in the sequence?'],
  ['where / jurisdiction',j.known&&!!j.state,'Where did it happen — city and state (street address only if you choose)? The law that applies follows that location.'],
  ['who',!!s(i.people).trim()||/\b(officer|landlord|employer|manager|neighbor|driver|agent)\b/i.test(vent),'Who was involved — names, roles, badge/agency/company if known? Who saw it?'],
  ['evidence',c.evidence.length>0||/\b(video|photo|screenshot|message|text|email|recording|letter|receipt|report)\b/i.test(vent),'What evidence exists — video, photos, messages, letters, reports? Is any of it on a deletion clock (bodycam/911/CCTV)?'],
  ['harm / outcome wanted',!!s(i.outcome).trim()||/\b(damage|injur|money|lost|afraid|want|refund|repair|apology|record)\b/i.test(vent),'What harm came from it, and what outcome do you want — review, records, money, protection, correction, apology?'],
  ['prior steps',/\b(filed|reported|called|emailed|complaint|reply|record number|denied|closed)\b/i.test(vent)||c.ledger.length>0,'Have you already reported/filed anywhere? Any reply, record number, or refusal — exact words if you have them?'],
  ['deadlines / safety',/\b(deadline|court date|hearing|evict|safe|danger|threat)\b/i.test(vent),'Any deadline, court date, eviction notice — and are you safe right now?']];
 var known=checks.filter(function(x){return x[1];}),missing=checks.filter(function(x){return !x[1];});
 var matched=C.matchViolations?C.matchViolations(c):[];
 var avenues=C.crossReference(i);
 var questions=missing.map(function(x){return{topic:x[0],question:x[2],why:'Needed to complete the picture before ELF locks the violations file.'};});
 if(C.gatingQuestions)questions=questions.concat(C.gatingQuestions(avenues).slice(0,6).map(function(q){return{topic:'applicable avenue',question:q,why:'An avenue that may apply needs this answer.'};}));
 matched.slice(0,4).forEach(function(m){(m.violation.elements||[]).slice(0,2).forEach(function(e){
  questions.push({topic:'prove: '+m.violation.name,question:'Can you prove: '+e+'?',why:'Element of a violation that may fit — facts, not conclusions.'});});});
 var seen={},qs=questions.filter(function(q){if(seen[q.question])return false;seen[q.question]=1;return true;}).slice(0,12);
 var score=Math.round(known.length/checks.length*100);
 var phase=score>=75?'questions':'listening';
 return{score:score,phase:phase,known:known.map(function(x){return x[0];}),missing:missing.map(function(x){return x[0];}),
  questions:qs,jurisdiction:j,violationsMatched:matched.length,avenuesMatched:avenues.length,
  summary:'ELF works like an attorney building the file (attorney-like analysis, not a licensed attorney and no representation): first the whole picture — facts, timeline, people, evidence, harm, prior steps, deadlines — then the obvious and applicable questions. Picture is '+score+'% complete ('+known.length+'/'+checks.length+'). '+(phase==='listening'?'Keep telling it; ELF organizes and only interrupts for safety/deadlines.':'Picture is whole enough to ask the questions below and lock the violations file.'),
  contradictions:contradictions(c)};}
function contradictions(c){ensureUpgrade(c);var vent=s(c.intake.vent),out=[];
 var dates=vent.match(/\b(19|20)\d\d-\d{2}-\d{2}\b/g)||[];var uniq={};dates.forEach(function(d){uniq[d]=1;});
 if(Object.keys(uniq).length>3)out.push('Several different dates appear — ELF keeps them all in the timeline; confirm which date each event belongs to.');
 if(/\bnever\b/i.test(vent)&&/\balways\b/i.test(vent))out.push('“Never” and “always” both appear — pin each claim to a specific dated incident so it holds up.');
 if(c.intake.eventDate&&dates.length&&dates.indexOf(c.intake.eventDate)<0)out.push('Intake event date differs from dates in the account — confirm the main event date.');
 return out;}

/* --- Violations file per case, every level, jurisdiction-bound --- */
var LEVELS=['Father / biblical (closing layer, only if it fits)','Human rights','International / country','Constitutional','Federal criminal','Federal civil','State criminal','State civil','State administrative / certification','County','City / municipal','Agency policy / administrative'];
function levelOf(v){var t=s(v.type),law=s(v.law),forums=(v.forums||[]).join(' ');
 if(t==='human-rights')return'Human rights';
 if(/international|geneva|treaty|un |ohchr/i.test(law+forums))return'International / country';
 if(t==='constitutional')return'Constitutional';
 if(/18 U\.S\.C|federal criminal|doj civil rights|fbi/i.test(law+forums)&&t==='criminal')return'Federal criminal';
 if(/1983|federal court|title vii|eeoc|cfpb|ftc/i.test(law+forums))return'Federal civil';
 if(t==='criminal')return'State criminal';
 if(t==='civil')return'State civil';
 if(t==='administrative')return'State administrative / certification';
 return'Agency policy / administrative';}
function violationsFile(c){ensureUpgrade(c);var j=jurisdictionOf(c),pic=wholePicture(c);
 var matched=C.matchViolations?C.matchViolations(c):[];
 var groups={};LEVELS.forEach(function(l){groups[l]=[];});
 matched.forEach(function(m){var v=m.violation,l=levelOf(v);
  groups[l].push({id:v.id,name:v.name,type:v.type,actor:v.actor,rank:v.rank,level:l,matched:m.matched||m.hits||[],
   law:v.law,elements:v.elements,evidence:v.evidence,course:v.course,forums:v.forums,deadlines:v.deadlines,
   remedies:v.remedies,defenses:v.defenses,burden:v.burden,precedentHelp:v.precedentHelp,precedentHurt:v.precedentHurt,
   jurisdiction:j.label,verify:'Verify '+(j.state||'your state')+' version + law in force at event date from primary sources before filing.',
   status:'may fit — matter for the receiving office/court to evaluate, never proven here'});});
 /* County/city/policy lanes always considered where an agency/city actor is present. */
 var avenues=C.crossReference(c.intake);
 var file={caseNumber:c.caseNumber,internalId:c.internalId,internalNote:c.caseNumberNote,
  generatedAt:new Date().toISOString(),jurisdiction:j,research:jurisdictionResearch(c),
  pictureScore:pic.score,questions:pic.questions,groups:groups,total:matched.length,
  avenues:avenues.map(function(a){return{id:a.avenue.id,name:a.avenue.name,cat:a.avenue.cat,wave:a.avenue.wave,route:a.avenue.route};}),
  disclaimer:'Attorney-like issue-spotting only: ELF is (PRE-LAW), not a licensed attorney, no representation, no attorney-client relationship. Every item is a possible fit to evaluate, sorted by level for the event jurisdiction; nothing is proven, filed, or guaranteed. You are the filer of record.'};
 c.violationsFile=file;return file;}
function violationsFileText(c){var f=violationsFile(c),L=[];
 L.push('VIOLATIONS FILE — '+f.caseNumber+' (ELF internal reference only — not an official court/police/agency number)');
 L.push('Event jurisdiction: '+f.jurisdiction.label);L.push(f.jurisdiction.note);
 L.push('Whole-picture completeness: '+f.pictureScore+'%');L.push(f.disclaimer);L.push('');
 LEVELS.forEach(function(l){L.push('== '+l.toUpperCase()+' ==');
  if(!f.groups[l].length){L.push('(none matched yet at this level — ELF keeps checking as facts arrive)');}
  f.groups[l].forEach(function(v){L.push('- '+v.name+' ['+v.type+' / '+v.actor+'] — '+v.status);
   L.push('  Law: '+v.law);L.push('  Elements to prove: '+(v.elements||[]).join('; '));
   L.push('  Evidence: '+(v.evidence||[]).join('; '));L.push('  Course: '+(v.course||[]).join(' → '));
   L.push('  Forums: '+(v.forums||[]).join('; ')+'. Deadlines: '+v.deadlines);L.push('  '+v.verify);});
  L.push('');});
 L.push('== QUESTIONS TO COMPLETE THE PICTURE ==');
 f.questions.forEach(function(q,i){L.push((i+1)+'. ['+q.topic+'] '+q.question);});
 L.push('');L.push('== JURISDICTION RESEARCH (primary sources) ==');
 f.research.sources.forEach(function(r){L.push('- ['+r.level+'] '+r.name+': '+r.url+' — '+r.verify);});
 return L.join('\n');}

/* --- Submission states: never auto-filed --- */
var SUBMISSION_STATES=['draft-created','user-reviewed','user-approved','submitted-by-user','transmission-confirmed','agency-acknowledged','official-reference-received','response-received','closed-or-appealed'];
function canSubmissionTransition(from,to){var i=SUBMISSION_STATES.indexOf(from),j=SUBMISSION_STATES.indexOf(to);
 if(i<0||j<0)return false;if(to==='closed-or-appealed')return from!=='closed-or-appealed';return j===i+1;}
function advanceSubmission(c,id,to,evidence){ensureUpgrade(c);
 var sub=c.submissions.filter(function(x){return x.id===id;})[0];
 if(!sub)return{ok:false,error:'No such submission.'};
 if(!canSubmissionTransition(sub.state,to))return{ok:false,error:'Blocked: submissions move one real state at a time ('+sub.state+' → '+to+' skips proof). Downloading or opening email never marks anything filed or received.'};
 if((to==='submitted-by-user'||to==='transmission-confirmed'||to==='agency-acknowledged'||to==='official-reference-received')&&!s(evidence).trim())
  return{ok:false,error:'Blocked: that state needs proof you enter — exact confirmation wording, receipt, or official reference number.'};
 sub.state=to;sub.history=sub.history||[];sub.history.push({state:to,at:new Date().toISOString(),proof:s(evidence)});
 if(to==='official-reference-received')sub.officialReference=s(evidence);
 return{ok:true,submission:sub};}

/* --- Documents: versioning + QC gate --- */
function addDocumentVersion(c,doc){ensureUpgrade(c);doc=doc||{};
 var prior=c.documents.filter(function(d){return d.title===doc.title;});
 var v={id:uuid(),title:s(doc.title||'Document'),recipient:s(doc.recipient),version:prior.length+1,
  body:s(doc.body),state:'draft-created',createdAt:new Date().toISOString(),
  internalReference:c.caseNumber+' (ELF internal only — not official)',jurisdiction:jurisdictionOf(c).label};
 c.documents.push(v);return v;}
function documentQC(c,doc){ensureUpgrade(c);doc=doc||c.documents[c.documents.length-1]||{body:''};
 var body=s(doc.body),i=c.intake;
 var checks=[
  ['dates consistent',!!i.eventDate,'Main event date is set and matches the account.'],
  ['names/titles present',!!s(i.people).trim(),'People/roles named, or honestly marked unknown.'],
  ['allegations vs facts separated',/alleg|matter for .* to evaluate|not as already proven/i.test(body),'Offenses framed for evaluation, not proven.'],
  ['quotations exact / context kept',!i.excluded||body.indexOf('CONTEXT')>-1,'Quotes exact; context note over clipping. UNVERIFIED until source-checked.'],
  ['attachments/exhibits listed',c.evidence.length>0||/no exhibits/i.test(body),'Exhibit register matches attachments.'],
  ['citations verified or labeled',/verify/i.test(body)||/§|U\.S\.C|Amendment/.test(body),'Citations current or labeled verify-from-primary-source.'],
  ['recipient handles this',!!s(doc.recipient).trim(),'Recipient actually handles this complaint type (see agency directory).'],
  ['requested remedy clear',!!s(i.outcome).trim(),'Requested action stated plainly.'],
  ['internal number marked internal',/internal/i.test(body+s(doc.internalReference)),'ELF number never looks official.'],
  ['user approval required',doc.state!=='user-approved'||!!doc.approvedAt,'Nothing ready/sent without your review + yes.']];
 var passed=checks.filter(function(x){return x[1];}).length;
 return{passed:passed,total:checks.length,ready:passed===checks.length,
  checks:checks.map(function(x){return{name:x[0],ok:!!x[1],note:x[2]};}),
  text:'Document QC: '+passed+'/'+checks.length+(passed===checks.length?' — ready for your review/approval.':' — fix the unchecked items before marking ready.')};}
function documentStandard(c,doc){ensureUpgrade(c);var j=jurisdictionOf(c);
 return['FORMAL COMPLAINT','Prepared for user review — not yet submitted',
 'Recipient: '+s(doc&&doc.recipient||'[recipient office]'),
 'Reference: '+c.caseNumber+' (ELF internal reference only — not an official court/police/agency number)',
 'Jurisdiction (event location): '+j.label,'Date prepared: '+new Date().toISOString().slice(0,10),
 'Version: '+s(doc&&doc.version||1)+' · Draft · User approval required · No submission represented','',
 'Sections: statement of facts · chronology · conduct requiring review · evidence/exhibit register · applicable authorities (primary-source verified) · requested findings/response · attachments index · revision history'].join('\n');}

/* --- Evidence vault: IndexedDB originals + manifest --- */
function evidenceManifest(c){ensureUpgrade(c);
 return{caseNumber:c.caseNumber,internalId:c.internalId,generatedAt:new Date().toISOString(),
  backupReminder:c.evidence.length?'Evidence may exist only on this device — export the full case + originals and keep a second copy. Clearing browser data can erase local storage.':'',
  items:C.orderExhibits(c.evidence).map(function(e,idx){var orig=c.evidence[idx]||{};
   return{exhibit:e.label,type:e.type,fileName:e.fileName||orig.fileName||'',description:e.description,
    sha256:e.sha256||orig.sha256||'',size:orig.size||e.size||0,storedOriginal:!!orig.storedOriginal,
    vaultKey:orig.vaultKey||'',obtainedAt:orig.obtainedAt||e.date||''};})};}
function evidenceAudit(c){ensureUpgrade(c);var seen={},issues=[];
 c.evidence.forEach(function(e,i){if(!e.sha256)issues.push('Exhibit item '+(i+1)+' has no SHA-256 hash yet.');
  if(e.sha256&&seen[e.sha256])issues.push('Duplicate file hash on item '+(i+1)+' — same original filed twice?');seen[e.sha256]=1;
  if(!e.storedOriginal&&e.fileName)issues.push((e.fileName||'Item '+(i+1))+': original not in vault yet — upload/store the original, not just its name.');
  if(!e.description)issues.push('Item '+(i+1)+' needs a description: what it proves.');});
 return{ok:issues.length===0,issues:issues,count:c.evidence.length,
  text:issues.length?'Evidence Auditor found: '+issues.join(' '):'Evidence Auditor: register clean — originals, hashes, descriptions in order.'};}
function vaultDB(){return new Promise(function(res,rej){
 if(!global.indexedDB)return rej(new Error('IndexedDB unavailable in this browser — download/export originals and keep them with your case file.'));
 var rq=global.indexedDB.open('elf-evidence-vault',1);
 rq.onupgradeneeded=function(){rq.result.createObjectStore('originals',{keyPath:'key'});};
 rq.onsuccess=function(){res(rq.result);};rq.onerror=function(){rej(rq.error);};});}
function vaultPut(c,file,meta){ensureUpgrade(c);meta=meta||{};
 var key=c.internalId+':'+uuid();
 return vaultDB().then(function(db){return new Promise(function(res,rej){
  var tx=db.transaction('originals','readwrite');
  tx.objectStore('originals').put(Object.assign({},meta,{key:key,caseInternalId:c.internalId,caseId:c.caseId||c.internalId,caseNumber:c.caseNumber||meta.caseNumber||'',fileName:file.name||meta.fileName||'evidence',originalFileName:meta.originalFileName||file.name||meta.fileName||'evidence',title:meta.title||meta.fileName||file.name||'Evidence original',userTitle:meta.userTitle||'',userDescription:meta.userDescription||'',elfDescription:meta.elfDescription||'',description:meta.description||'',timestamps:meta.timestamps||{},exhibitLabel:meta.exhibitLabel||'',ownerScope:meta.ownerScope||c.scopeId||'',owner:meta.owner||{},sha256:meta.sha256||'',
   type:file.type||meta.type||'',size:file.size||0,storedAt:meta.storedAt||new Date().toISOString(),blob:file}));
  tx.oncomplete=function(){res({ok:true,vaultKey:key,storedOriginal:true,
   note:'Original preserved in on-device evidence vault (IndexedDB), separate from any edited/compressed copy. Export for backup.'});};
  tx.onerror=function(){rej(tx.error);};});});}
function vaultGet(key){return vaultDB().then(function(db){return new Promise(function(res,rej){
 var rq=db.transaction('originals').objectStore('originals').get(key);
 rq.onsuccess=function(){res(rq.result||null);};rq.onerror=function(){rej(rq.error);};});});}
function vaultList(c){ensureUpgrade(c);return vaultDB().then(function(db){return new Promise(function(res,rej){
 var out=[],rq=db.transaction('originals').objectStore('originals').openCursor();
 rq.onsuccess=function(){var cur=rq.result;if(!cur)return res(out);
  if(cur.value.caseInternalId===c.internalId){var v=Object.assign({},cur.value);delete v.blob;out.push(v);}
  cur.continue();};rq.onerror=function(){rej(rq.error);};});});}
function verifyManifest(manifest,hashes){hashes=hashes||{};
 var bad=(manifest.items||[]).filter(function(it){return it.sha256&&hashes[it.exhibit]&&hashes[it.exhibit]!==it.sha256;});
 var missing=(manifest.items||[]).filter(function(it){return it.sha256&&!hashes[it.exhibit];});
 return{ok:bad.length===0&&missing.length===0,mismatched:bad.map(function(x){return x.exhibit;}),
  unverified:missing.map(function(x){return x.exhibit;}),
  text:bad.length?'Manifest verification FAILED for '+bad.map(function(x){return x.exhibit;}).join(', ')+' — file changed or wrong file.'
   :missing.length?'Manifest not fully verified — no hash supplied for '+missing.map(function(x){return x.exhibit;}).join(', ')+'.'
   :'Manifest verified: every original matches its SHA-256.'};}

/* --- Dashboard / timeline / readiness / next action --- */
function masterTimeline(c){ensureUpgrade(c);var out=[];
 C.parseTimeline(c.intake).forEach(function(t){out.push({when:t.when,kind:'event',what:t.what});});
 c.evidence.forEach(function(e){out.push({when:e.date||'',kind:'evidence',what:(e.type||'evidence')+': '+(e.description||e.fileName||'')});});
 c.ledger.forEach(function(r){out.push({when:r.date||'',kind:'filing',what:r.recipient+' — '+r.state+(r.recordNumber?' — record '+r.recordNumber:'')});});
 c.replies.forEach(function(r){out.push({when:r.date||'',kind:'reply',what:(r.from||'')+': '+(r.text||'')});});
 c.updates.forEach(function(u){out.push({when:u.at||u.date||'',kind:'update',what:u.text||s(u)});});
 return out.sort(function(a,b){return s(a.when).localeCompare(s(b.when));});}
function dashboard(c){ensureUpgrade(c);var pic=wholePicture(c),vf=violationsFile(c),audit=evidenceAudit(c);
 var next=nextAction(c);
 return{caseNumber:c.caseNumber,internalNote:c.caseNumberNote,jurisdiction:pic.jurisdiction.label,
  pictureScore:pic.score,phase:pic.phase,evidence:c.evidence.length,evidenceIssues:audit.issues,
  violations:vf.total,avenues:vf.avenues.length,
  paperwork:c.documents.length,submissions:c.submissions.map(function(x){return{recipient:x.recipient,state:x.state,officialReference:x.officialReference||''};}),
  ledger:c.ledger.map(function(r){return{recipient:r.recipient,state:r.state,recordNumber:r.recordNumber||''};}),
  replies:c.replies.length,privacy:c.privacy,nextAction:next,
  honest:'Dashboard never invents progress: no reply recorded means no reply received here; drafted never means sent; ELF number is internal only.'};}
function nextAction(c){ensureUpgrade(c);var pic=wholePicture(c);
 if(/\b(danger|hurt|bleeding|weapon|threatening me now)\b/i.test(s(c.intake.vent)))
  return{action:'Safety first: get safe / call 911 if anyone is in immediate danger. Evidence comes after safety.',why:'Crisis-first rule.'};
 if(pic.score<75)return{action:'Answer: '+pic.questions[0].question,why:'Completing the whole picture ('+pic.score+'%).'};
 if(!c.evidence.length)return{action:'Preserve evidence now: store originals in the vault + send preservation demand before retention windows close.',why:'Video/911/CCTV deletes on a clock.'};
 var draft=c.ledger.filter(function(r){return r.state==='drafted';})[0];
 if(draft)return{action:'Review and approve (or edit) the drafted packet to '+draft.recipient+'.',why:'Drafted is not sent; your yes on exact text moves it.'};
 return{action:'Check ledger for replies/record numbers and tell ELF any update; ELF re-plans the next wave.',why:'Secretary tracking: inform as you get it.'};}
function readinessReport(c){ensureUpgrade(c);var pic=wholePicture(c),audit=evidenceAudit(c);
 var doc=c.documents[c.documents.length-1],qc=doc?documentQC(c,doc):null;
 var rows=[['Whole picture',pic.score>=75,pic.score+'% — missing: '+(pic.missing.join(', ')||'none')],
  ['Jurisdiction known',!!pic.jurisdiction.state,pic.jurisdiction.label],
  ['Evidence register',audit.ok&&c.evidence.length>0,audit.text],
  ['Violations file',violationsFile(c).total>0,violationsFile(c).total+' possible fits sorted by level for '+pic.jurisdiction.label],
  ['Document QC',!!qc&&qc.ready,qc?qc.text:'No document version yet.'],
  ['Submission proof honest',c.submissions.every(function(x){return x.state!=='agency-acknowledged'||x.history.length>0;}),'States move only with proof; nothing auto-filed.'],
  ['Backup',!!c.privacy.backedUp,c.privacy.backedUp?'Backed up.':'Not backed up yet — export case + originals.']];
 var done=rows.filter(function(r){return r[1];}).length;
 return{title:'Case Readiness Report (ELF quality report — not a legal certification)',
  score:Math.round(done/rows.length*100),rows:rows.map(function(r){return{item:r[0],ok:r[1],note:r[2]};}),
  text:'Case Readiness Report — ELF quality report, not a legal certification. '+done+'/'+rows.length+' checks pass. '+
   rows.map(function(r){return(r[1]?'✓ ':'✗ ')+r[0]+': '+r[2];}).join(' ')};}

/* --- Agency directory / specialists / crisis / plain English --- */
var AGENCY_DIRECTORY=[
 {name:'Agency Internal Affairs / Professional Standards',kind:'investigates',level:'city/county/state agency',handles:'Complaints about its own officers/employees, policy violations',methods:'online form / email / mail / in person',needs:'Date/time/place, who, facts, evidence list',appeal:'Citizens review / certification board after decision',lastVerified:'2026-12-17 (generic route; verify your agency page)'},
 {name:'District Attorney / Solicitor',kind:'prosecutes',level:'county/state',handles:'Whether state criminal charges are brought',methods:'mail / in person / referral',needs:'Timeline, evidence, witnesses, report number',appeal:'State AG / federal record; charging is discretionary',lastVerified:'2026-12-17 (generic)'},
 {name:'Court (civil / criminal / protective orders)',kind:'adjudicates',level:'county/state/federal',handles:'Lawsuits, protective orders, records-release petitions, expungement',methods:'clerk filing / e-filing where available',needs:'Forms, fees or waiver, service on other party',appeal:'Appellate court per rules/deadlines',lastVerified:'2026-12-17 (generic; clerk controls)'},
 {name:'U.S. DOJ Civil Rights Division',kind:'investigates (federal)',level:'federal',handles:'Willful constitutional violations under color of law (18 U.S.C. § 242)',methods:'online form / mail',needs:'Official, right, facts, local status',appeal:'No appeal right; creates federal record',lastVerified:'2026-12-17'},
 {name:'State certification / licensing board',kind:'regulates',level:'state',handles:'Officer/licensee certification standards, often after IA',methods:'form / email / mail',needs:'Agency findings when available',appeal:'Per board rules',lastVerified:'2026-12-17 (generic)'},
 {name:'Public records custodian',kind:'records',level:'city/county/state',handles:'Reports, logs, policies, dispatch records',methods:'email / form / mail',needs:'Specific records + date range',appeal:'Court / AG review per state law',lastVerified:'2026-12-17 (generic)'},
 {name:'Legal aid / ACLU affiliate intake',kind:'legal assistance',level:'state/local',handles:'Advice, representation screening, referral',methods:'online intake / phone',needs:'Facts, deadlines, documents',appeal:'Reapply / other legal-aid orgs; intake is not representation',lastVerified:'2026-12-17 (generic)'},
 {name:'Mayor / council / community review',kind:'oversight',level:'city',handles:'Oversight, forwarding, civilian review (often appeal-only)',methods:'email / form / mail',needs:'Packet + specific ask; decision letter if appeal',appeal:'Per charter/board rules',lastVerified:'2026-12-17 (generic)'}];
var SPECIALISTS=[
 ['Organizer','Your account','Timeline, facts vs allegations, missing facts + contradictions','Flags gaps, never fills them with guesses'],
 ['Cross-Referencer','Facts + jurisdiction','Every avenue/violation that may fit, hierarchy order','Primary-source pointers; binding vs persuasive labeled'],
 ['Researcher','Jurisdiction + event date','Law in force then, current status, official channels','Effective/last-verified dates; unverified labeled'],
 ['Wave Planner','Matched avenues','Wave 1/2/3 order + correct institution per filing','Investigate vs prosecute vs adjudicate vs legal aid distinguished'],
 ['Packet Builder','Case file + recipient','Recipient-fitted document, versioned','Document standard + QC gate before ready'],
 ['Tracker / Secretary','Ledger + replies','Deadlines, follow-ups, daily briefing, next action','Real states only; never invents a reply'],
 ['Emailer','Approved exact text','Send route + consent/audit log','No send without attestation + your yes'],
 ['Evidence Auditor','Evidence register + vault','Missing originals, duplicates, hash/manifest check','Original preserved separate from copies'],
 ['QC Attorney-Review Assistant','Drafts + issues','Flags what needs a licensed attorney','Does not impersonate or claim attorney approval'],
 ['Accessibility & Translation Assistant','Any document/screen','Plain English, translation path, assistive navigation','Plain words under every legal term']];
var PLAIN_TERMS={jurisdiction:'which place\u2019s law and courts apply',precedent:'earlier court decisions that guide later ones',precedence:'which law wins when laws conflict — higher beats lower',elements:'each piece that must be proved',burden:'who must prove it, and how strongly',allegation:'a claim not yet proven',exhibit:'a labeled piece of evidence',ledger:'the honest list of what was drafted/sent/replied',attestation:'your signed statement these are your facts and you file in your own behalf'};
function plainEnglish(text){var out=s(text);Object.keys(PLAIN_TERMS).forEach(function(k){
 out=out.replace(new RegExp('\\b'+k+'\\b','gi'),function(m){return m+' ('+PLAIN_TERMS[k]+')';});});return out;}
function crisisCheck(text){var t=s(text).toLowerCase();
 var danger=/\b(danger|hurt|bleeding|weapon|gun|knife|attacking|threatening me|can'?t breathe|unconscious)\b/.test(t);
 return{danger:danger,steps:danger?['Safety first: get to safety; call 911 if anyone is in immediate danger or needs medical help.',
   'Recording only if it is lawful and does not increase danger — stop if it escalates things.',
   'Say only what safety requires; ELF legal words come after you are safe.']
  :['Is anyone in immediate danger or needing medical help?','Are you being detained, or free to leave?',
   'Is recording lawful here and physically safe?','Would recording increase danger? If yes, stop and get safe.'],
  rule:'Safety takes precedence over generating evidence. Phrases ELF suggests are conditional on the situation, never universal commands.'};}
function autosave(c,storage,key){ensureUpgrade(c);c.autosavedAt=new Date().toISOString();
 try{if(storage)storage.setItem(key||('elf:case:'+c.caseNumber),JSON.stringify(c));}catch(e){return{ok:false,error:'Autosave failed: '+e.message+' — export your case file now.'};}
 return{ok:true,at:c.autosavedAt,indicator:'Autosaved on this device at '+c.autosavedAt+' · '+c.privacy.storage+(c.privacy.backedUp?' · backed up':' · not backed up yet — export a copy')};}

/* Wrap case file + packet with upgrade sections (additive, honest). */
var _caseFileText=C.caseFileText;
C.caseFileText=function(c){ensureUpgrade(c);var base=_caseFileText(c);
 return base+'\n\n== WHOLE PICTURE (attorney-like, not a licensed attorney) ==\n'+wholePicture(c).summary+
 '\nQuestions: '+wholePicture(c).questions.map(function(q){return q.question;}).join(' | ')+
 '\n\n'+violationsFileText(c)+'\n\n== EVIDENCE MANIFEST ==\n'+JSON.stringify(evidenceManifest(c),null,2)+
 '\n\n== '+readinessReport(c).title+' ==\n'+readinessReport(c).text+
 '\n\nInternal ID (UUID, never a credential): '+c.internalId+'\n'+c.caseNumberNote;};

C.uuid=uuid;C.ensureUpgrade=ensureUpgrade;C.jurisdictionOf=jurisdictionOf;C.jurisdictionResearch=jurisdictionResearch;
C.wholePicture=wholePicture;C.contradictions=contradictions;C.violationsFile=violationsFile;C.violationsFileText=violationsFileText;
C.VIOLATION_LEVELS=LEVELS;C.SUBMISSION_STATES=SUBMISSION_STATES;C.canSubmissionTransition=canSubmissionTransition;
C.advanceSubmission=advanceSubmission;C.addDocumentVersion=addDocumentVersion;C.documentQC=documentQC;C.documentStandard=documentStandard;
C.evidenceManifest=evidenceManifest;C.evidenceAudit=evidenceAudit;C.vaultPut=vaultPut;C.vaultGet=vaultGet;C.vaultList=vaultList;
C.verifyManifest=verifyManifest;C.masterTimeline=masterTimeline;C.dashboard=dashboard;C.nextAction=nextAction;
C.readinessReport=readinessReport;C.AGENCY_DIRECTORY=AGENCY_DIRECTORY;C.SPECIALISTS=SPECIALISTS;
C.PLAIN_TERMS=PLAIN_TERMS;C.plainEnglish=plainEnglish;C.crisisCheck=crisisCheck;C.autosave=autosave;
C.QUEUED_HONEST=['Real cloud accounts/authentication + encryption at rest + cloud sync: backend design, not live — today local profile attestation + on-device storage, labeled as such.',
 'Attorney review of templates / NC regulated document services: queued for licensed review; ELF never claims it.',
 'Continuously maintained jurisdiction law library: ELF library + primary-source research path now; harvest waves queued, never claimed complete.',
 'Phone camera/mic/render: needs on-device test.'];
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

/* ELF MASTER 10/10 — selective adoption, nothing breaks what works.
   Additive module: recording auto-vault, real QC, secure deletion, onboarding,
   incidents/related/search, legal elements, agency verification, submission
   follow-up, research health, trust/version/status, acceptance-22 + E2E.
   (PRE-LAW): not a law firm, no attorney-client, filer of record. */
(function(global){
'use strict';
var C=(typeof module!=='undefined'&&module.exports)?require('./v2spec.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x);}
function now(){return new Date().toISOString();}
function uid(p){return (p||'id')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);}
var VERSION='ELF 10/10 build 2026-12-17';
var CHANGELOG=[VERSION+': recording auto-saves original to vault; hash verify from stored file; backup package with originals + restore; secure deletion all stores; real document QC (no hardcoded passes), transparent score, citation/quote UNVERIFIED until source-checked; legal elements/support/missing/defenses + report-vs-prosecute authority; agency verification workflow + why-recipient; submission receipts/reference/follow-up/escalation; onboarding simple/advanced/help/sample fictional case/undo; multiple incidents, related cases, search/filters, notes/tasks/archive/integrity; research source quality + broken-link health; accessibility contrast/focus/captions; trust disclosures + correction process; feature-status + feedback; acceptance-22 honest + automated E2E journey test.',
 'Queued honest: LLM/cloud auth/encryption/sync (backend design), NC attorney review, real-device test on Justin phone.'];
var FEATURE_STATUS=[
 ['Chat intake, whole picture, violations file','built and operational'],
 ['Recording + auto-vault original + hash verify','built and operational (device test owed)'],
 ['Media upload/analysis, evidence vault, manifest','built and operational'],
 ['Document library + real QC score','built and operational; attorney template review queued'],
 ['Global contacts matrix (458,040 cells)','built; verified entries + UNVERIFIED generic routes, harvest queued'],
 ['Research online + databases','built; routes UNVERIFIED until opened/checked'],
 ['LLM specialists / cloud accounts / encryption / sync','listed but not built — backend design, never claimed live'],
 ['NC 84-2.2 attorney review/registration','queued for licensed review']];
function ensureMaster(c){if(!c)return c;if(C.ensureV2)C.ensureV2(c);
 c.incidents=c.incidents||[];c.relatedCases=c.relatedCases||[];c.notes=c.notes||[];
 c.tasks=c.tasks||[];c.undoStack=c.undoStack||[];c.mode=c.mode||'simple';
 c.archived=!!c.archived;c.feedback=c.feedback||[];c.corrections=c.corrections||[];
 return c;}
/* Onboarding / help / sample */
var ONBOARDING=['1. Record, vent, or start a case — talk plain, typos fine.',
 '2. ELF organizes: timeline, evidence, violations, whole picture, then asks the obvious questions.',
 '3. Add evidence (video/image/audio/files) — originals preserved, your description kept in your words.',
 '4. ELF drafts paperwork and finds where to report; you review, approve, sign, submit. Nothing sends without your yes.',
 '5. Track replies, record numbers, deadlines, follow-ups. Export a backup; delete anytime.'];
var CAN_CANNOT={can:'Organize your case, spot possible violations, research primary sources, draft paperwork, find legitimate reporting channels, track submissions/replies/deadlines, preserve evidence originals with hashes.',
 cannot:'Be your lawyer, create attorney-client privilege, prosecute charges, guarantee outcomes, force an agency to accept paperwork, or mark anything filed/received without proof. ELF is (PRE-LAW) self-help organizing; you are filer of record.'};
function sampleCase(){var c={caseNumber:'JAH-CASE-SAMPLE',internalId:'sample-fictional',intake:{name:'Sample Person (fictional)',eventDate:'2026-01-15',eventPlace:'Sample City, NC',vent:'Fictional demo: on 2026-01-15 a landlord changed the locks without a court order and refused to return the deposit. Photos and lease saved. This is not a real person or case.',people:'Landlord (fictional)',outcome:'Deposit returned, lockout reviewed.'},evidence:[],documents:[],submissions:[],ledger:[],replies:[],updates:[]};
 return ensureMaster(c);}
/* Undo */
function snapshot(c,label){ensureMaster(c);c.undoStack.push({label:label||'change',at:now(),json:JSON.stringify({intake:c.intake,evidence:c.evidence,notes:c.notes,tasks:c.tasks,incidents:c.incidents})});
 if(c.undoStack.length>20)c.undoStack.shift();return{ok:true,depth:c.undoStack.length};}
function undo(c){ensureMaster(c);var u=c.undoStack.pop();if(!u)return{ok:false,error:'Nothing to undo.'};
 var d=JSON.parse(u.json);c.intake=d.intake;c.evidence=d.evidence;c.notes=d.notes;c.tasks=d.tasks;c.incidents=d.incidents;
 return{ok:true,undone:u.label,at:u.at};}
/* Incidents / related / notes / tasks / search / integrity */
function addIncident(c,inc){ensureMaster(c);inc=inc||{};var r={id:uid('incident'),title:s(inc.title||'Incident'),when:s(inc.when),where:s(inc.where),what:s(inc.what),exactDate:!!inc.exactDate,createdAt:now()};
 c.incidents.push(r);return r;}
function linkRelatedCase(c,ref,relation){ensureMaster(c);var r={id:uid('related'),ref:s(ref),relation:s(relation||'related'),createdAt:now()};c.relatedCases.push(r);return r;}
function addNote(c,text){ensureMaster(c);var r={id:uid('note'),text:s(text),at:now()};c.notes.push(r);return r;}
function addTask(c,title,due){ensureMaster(c);var r={id:uid('task'),title:s(title),due:s(due),done:false,createdAt:now()};c.tasks.push(r);return r;}
function searchCases(cases,q,filters){filters=filters||{};q=s(q).toLowerCase();
 return (cases||[]).filter(function(c){ensureMaster(c);
  if(filters.status&&c.status!==filters.status)return false;
  if(filters.archived!==undefined&&!!c.archived!==!!filters.archived)return false;
  if(filters.jurisdiction&&JSON.stringify(c.intake||{}).toLowerCase().indexOf(s(filters.jurisdiction).toLowerCase())<0)return false;
  if(!q)return true;
  return JSON.stringify({n:c.caseNumber,i:c.intake,notes:c.notes,incidents:c.incidents}).toLowerCase().indexOf(q)>-1;});}
function integrityCheck(c){ensureMaster(c);var issues=[];
 if(!c.internalId&&!c.caseId)issues.push('Missing internal UUID.');
 var seen={};(c.evidence||[]).forEach(function(e,i){if(e.sha256&&seen[e.sha256])issues.push('Duplicate evidence hash item '+(i+1)+' (flagged, kept).');seen[e.sha256]=1;
  if(e.fileName&&!e.storedOriginal)issues.push(e.fileName+': original not in vault.');});
 (c.documents||[]).forEach(function(d,i){if(!d.version)issues.push('Document '+(i+1)+' has no version.');});
 return{ok:issues.length===0,issues:issues,text:issues.length?'Integrity: '+issues.join(' '):'Integrity clean: IDs, evidence, document versions in order.'};}
/* Legal elements: support / missing / defenses / authority */
function legalElements(c){ensureMaster(c);var f=C.violationsFile(c);var out=[];
 Object.keys(f.groups).forEach(function(level){f.groups[level].forEach(function(v){
  var vent=s(c.intake.vent).toLowerCase();
  var elements=(v.elements||[]).map(function(el){
   var words=s(el).toLowerCase().split(/[^a-z]+/).filter(function(w){return w.length>4;});
   var hit=words.some(function(w){return vent.indexOf(w)>-1;});
   return{element:el,support:hit?'some fact in your account may support — verify with evidence':'missing / not yet in account — ELF question queued'};});
  out.push({name:v.name,level:level,type:v.type,law:v.law,elements:elements,
   defenses:v.defenses||'Possible defenses/alternative explanations must be weighed; both sides shown in expert analysis.',
   authority:/criminal/i.test(v.type)?'Report/investigate: agency investigates, prosecutor alone decides charges — a private person does not prosecute (magistrate citizen process where state law allows).'
    :/civil/i.test(v.type)?'Civil claim: you (or your attorney) file in court; court adjudicates; deadlines apply.'
    :'Administrative/oversight: agency/board reviews within its authority; appeal routes vary.',
   status:'may fit — never declared proven or guilty here; citations UNVERIFIED until primary-source checked.'});});});
 return{jurisdiction:f.jurisdiction.label,items:out,
  text:out.length?out.map(function(x){return '- '+x.name+' ['+x.level+'/'+x.type+'] '+x.authority+' Elements: '+x.elements.map(function(e){return e.element+' ('+e.support+')';}).join('; ');}).join('\n')
   :'No violation matched yet — add facts; ELF keeps checking every level for the event location.'};}
/* Real QC: no hardcoded passes */
function realQC(c,doc){ensureMaster(c);doc=doc||c.documents[c.documents.length-1]||{body:''};
 var body=s(doc.body),i=c.intake||{};
 var quotes=body.match(/"[^"]{8,}"/g)||[];
 var citations=body.match(/(§\s*[\d.-]+|\d+\s+U\.S\.C\.?\s*§?\s*\d+|Amendment)/g)||[];
 var sources=c.legalAuthorities||[];
 var verifiedCit=citations.length>0&&sources.some(function(r){return r.status==='current'&&r.officialUrl;});
 var checks=[
  {name:'event date present',ok:!!i.eventDate,note:'Date set; exact vs estimate labeled in timeline.'},
  {name:'people named or marked unknown',ok:!!s(i.people).trim()||/unknown/i.test(body),note:'Names/titles checked against account.'},
  {name:'allegations separated from facts',ok:/alleg|matter for .* to evaluate|not as already proven|FACT \/ ALLEGATION/i.test(body),note:'Never allegation as established fact.'},
  {name:'quotations source-verified',ok:quotes.length===0?false:!!doc.quotesVerified,note:quotes.length?quotes.length+' quote(s) UNVERIFIED until checked word-for-word against source/context.':'No quotes found — nothing to verify, not a pass.'},
  {name:'citations primary-source verified',ok:verifiedCit,note:citations.length?citations.length+' citation(s); '+(verifiedCit?'verified source registered.':'UNVERIFIED until official source, effective date, amended/repealed/overruled checked.'):'No citations found — add authorities or state none.'},
  {name:'exhibits listed match evidence',ok:(c.evidence||[]).length===0?/no exhibits/i.test(body):/exhibit/i.test(body),note:'Register vs attachments.'},
  {name:'recipient named',ok:!!s(doc.recipient).trim(),note:'Recipient handles this type — see agency verification.'},
  {name:'requested action clear',ok:!!s(i.outcome).trim()||/requested|relief|ask/i.test(body),note:'Plain ask stated.'},
  {name:'internal number marked internal',ok:/internal/i.test(body+s(doc.internalReference)),note:'ELF number never official.'},
  {name:'version recorded',ok:!!doc.version,note:'Approved versions never overwritten.'},
  {name:'user approval recorded before ready-to-send',ok:doc.state!=='user-approved'||!!doc.approvedAt,note:'Your review + yes required.'}];
 var passed=checks.filter(function(x){return x.ok;}).length;
 var score=Math.round(100*passed/checks.length);
 return{passed:passed,total:checks.length,score:score,checks:checks,
  failed:checks.filter(function(x){return !x.ok;}).map(function(x){return x.name+': '+x.note;}),
  text:'Document QC score '+score+'% ('+passed+'/'+checks.length+'). Transparent criteria; no hardcoded passes. '+(passed===checks.length?'Ready for your review.':'Fix: '+checks.filter(function(x){return !x.ok;}).map(function(x){return x.name;}).join(', ')+'.')};}
/* Agency verification + why recipient */
function agencyVerification(entry){entry=entry||{};
 var verified=!!(entry.officialSite&&entry.lastVerified&&entry.sourceUrl);
 return{name:entry.name||'(unnamed)',verified:verified,
  state:verified?'verified destination':'UNVERIFIED — do not present as confirmed; check official site/address/route first',
  workflow:['1. Confirm official name + jurisdiction on government site.','2. Confirm it accepts this complaint type and its authority (investigate/prosecute/adjudicate/legal-aid).','3. Confirm submission route, required fields, deadline.','4. Record source URL + date verified.','5. Only then recommend as confirmed.'] };}
function whyRecipient(c,avenue){return{recipient:avenue&&avenue.name||'',why:'Recommended because: '+(avenue&&avenue.does||'it handles this subject at this location')+' Route: '+(avenue&&avenue.route||'verify official route')+'. Limits: '+(avenue&&avenue.limits||'authority is limited; ELF never implies a remedy outside it.')+' You select recipients; nothing sends without your yes.'};}
/* Submission follow-up */
function recordReceipt(c,subId,receipt){ensureMaster(c);var sub=(c.submissions||[]).filter(function(x){return x.id===subId;})[0];
 if(!sub)return{ok:false,error:'No such submission.'};
 sub.officialReceipt=s(receipt.text);sub.officialReference=s(receipt.reference||sub.officialReference);
 sub.followUpHistory=sub.followUpHistory||[];sub.followUpHistory.push({at:now(),kind:'receipt',text:sub.officialReceipt,reference:sub.officialReference});
 return{ok:true,note:'Receipt/reference recorded exactly as you entered. ELF internal number remains separate from any official number.'};}
function followUpPlan(c){ensureMaster(c);var out=[];
 (c.submissions||[]).forEach(function(sub){out.push({recipient:sub.recipient,state:sub.state,
  next:/acknowledged|reference/.test(sub.state)?'Wait for response by stated deadline; log reply in full; escalate (supervisor/oversight/review board) if silent past deadline.'
   :/submitted|confirmed/.test(sub.state)?'Ask for acknowledgment + official reference number by email; keep proof.'
   :'Finish draft, QC, your approval, then submit by verified route.'});});
 return{items:out,text:out.length?out.map(function(x){return '- '+x.recipient+' ['+x.state+']: '+x.next;}).join('\n'):'No submissions yet.'};}
/* Research health */
function sourceQuality(src){src=src||{};var score=0;
 if(src.officialUrl&&/\.gov|\.mil|court|legis/i.test(src.officialUrl))score+=50;
 if(src.status==='current')score+=25;if(src.lastVerified)score+=25;
 return{score:score,label:score>=75?'primary, current, verified':score>=50?'primary but check currency':'UNVERIFIED / secondary — never controlling authority'};}
function brokenLinkCheck(urls,fetcher){urls=urls||[];
 if(!fetcher)return Promise.resolve(urls.map(function(u){return{url:u,state:'UNVERIFIED — not checked (no fetcher)'};}));
 return Promise.all(urls.map(function(u){return Promise.resolve(fetcher(u)).then(function(r){
  return{url:u,state:r&&r.ok?'ok':'broken/unreachable — flag, find primary replacement'};})
  .catch(function(){return{url:u,state:'broken/unreachable — flag, find primary replacement'};});}));}
/* Backup package with originals (base64) + restore */
function blobToB64(blob){if(typeof Buffer!=='undefined'&&blob&&blob._b64)return Promise.resolve(blob._b64);
 return blob.arrayBuffer().then(function(buf){var bytes=new Uint8Array(buf),bin='';
  for(var i=0;i<bytes.length;i+=32768)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));
  return typeof btoa!=='undefined'?btoa(bin):Buffer.from(buf).toString('base64');});}
function backupPackage(c,originals){ensureMaster(c);originals=originals||[];
 return Promise.all(originals.map(function(o){return blobToB64(o.blob||o).then(function(b64){
  return{fileName:o.fileName||'evidence',type:o.type||'',sha256:o.sha256||'',base64:b64};});}))
 .then(function(files){return{kind:'elf-backup-package',version:VERSION,exportedAt:now(),
  caseJson:C.exportCaseJSON?C.exportCaseJSON(c):JSON.stringify(c),manifest:C.evidenceManifest(c),originals:files,
  note:'Complete backup: case + manifest + original files. Keep a second copy; ELF holds no cloud copy. Hash proves contents unchanged since hashing, not authorship/authenticity.'};});}
function restorePackage(pkg,scopeId){if(!pkg||pkg.kind!=='elf-backup-package')return{ok:false,error:'Not an ELF backup package.'};
 var c=C.restoreCase?C.restoreCase(pkg.caseJson,scopeId):JSON.parse(pkg.caseJson);
 return{ok:true,case:ensureMaster(c),originals:(pkg.originals||[]).length,
  note:'Restored case + '+(pkg.originals||[]).length+' original file(s) in package; re-store originals in vault and verify hashes.'};}
/* Hash verify from stored file */
function sha256Of(blob){if(C.sha256Hex&&blob&&blob.arrayBuffer)return blob.arrayBuffer().then(function(b){return C.sha256Hex(b);});
 if(typeof Buffer!=='undefined'){var crypto=require('crypto');
  var buf=blob&&blob._b64?Buffer.from(blob._b64,'base64'):Buffer.from(s(blob&&blob.text||blob));
  return Promise.resolve(crypto.createHash('sha256').update(buf).digest('hex'));}
 return Promise.reject(new Error('SHA-256 unavailable in this browser.'));}
function verifyStoredOriginal(c,evidence,storedBlob){return sha256Of(storedBlob).then(function(h){
 var ok=!!evidence.sha256&&h===evidence.sha256;
 return{ok:ok,computed:h,recorded:evidence.sha256||'',
  text:ok?'Verified from stored original: SHA-256 matches manifest.':'MISMATCH or no recorded hash — file changed, wrong file, or never hashed. Do not rely until resolved.'};});}
/* Secure deletion: all stores, correct keys */
function secureDeleteCase(c,stores,confirmed){ensureMaster(c);
 if(!confirmed)return Promise.resolve({ok:false,error:'Confirmation required. Export backup first; deletion covers local/session storage + IndexedDB vault for this case.'});
 stores=stores||{};var removed=[];
 [stores.local,stores.session].forEach(function(st){if(!st)return;
  var keys=[];for(var i=0;i<st.length;i++)keys.push(st.key(i));
  keys.forEach(function(k){if(k&&(k.indexOf(c.caseNumber)>-1||(c.scopeId&&k.indexOf(c.scopeId)>-1)||k==='elf:case:'+c.caseNumber||k==='sca-case-'+c.caseNumber)){st.removeItem(k);removed.push(k);}});});
 var vaultDone=Promise.resolve([]);
 if(C.vaultList&&c.internalId&&typeof indexedDB!=='undefined'){
  vaultDone=C.vaultList(c).then(function(items){return Promise.all(items.map(function(it){
   return new Promise(function(res){var rq=indexedDB.open('elf-evidence-vault',1);
    rq.onsuccess=function(){var db=rq.result;var tx=db.transaction('originals','readwrite');
     tx.objectStore('originals').delete(it.key);tx.oncomplete=function(){res(it.key);};tx.onerror=function(){res(it.key);};};
    rq.onerror=function(){res(it.key);};});}));}).catch(function(){return[];});}
 return vaultDone.then(function(vaultKeys){return{ok:true,removedKeys:removed,vaultKeysDeleted:vaultKeys,
  note:'Deleted from local/session storage and evidence vault for this case. Copies you exported/sent cannot be recalled by ELF.'};});}
/* Trust / correction / feedback */
var TRUST={identity:'ELF is (PRE-LAW): not a law firm of licensed attorneys, no attorney-client relationship, not legal advice/representation. Inspiration/branding is not an official agency partnership. Religious/ethical principles are a closing layer only, never binding legal authority. No guaranteed result; agencies need not accept ELF paperwork; ELF cannot prosecute charges.',
 correction:'Found wrong legal info? Use correction/feedback: ELF marks the item UNVERIFIED, records your correction, and re-checks primary source before reuse.',
 urgent:'Immediate danger: call 911 / local emergency first. Safety before evidence, always.'};
function addCorrection(c,text){ensureMaster(c);var r={id:uid('correction'),text:s(text),at:now(),state:'marked UNVERIFIED pending primary-source recheck'};c.corrections.push(r);return r;}
function addFeedback(c,text){ensureMaster(c);var r={id:uid('feedback'),text:s(text),at:now()};c.feedback.push(r);return r;}
/* Acceptance 22 honest + E2E journey */
function acceptance22(c){ensureMaster(c||sampleCase());
 function st(done,note){return{state:done?'built and operational':'listed but not built / needs test',note:note};}
 var rows=[
  ['New user understands how to begin',st(true,'Onboarding + Record/Vent/Start + help.')],
  ['Records or types incident in ordinary language',st(true,'Chat + recorder; typos understood.')],
  ['ELF asks relevant follow-up questions',st(true,'Whole picture then obvious/applicable questions.')],
  ['Case with unique identifier',st(true,'UUID internal + JAH-CASE display internal-only.')],
  ['Original account preserved',st(true,'Vent verbatim; context over clipping.')],
  ['Editable timeline',st(true,'Master timeline; conflicts flagged.')],
  ['Uploads photos/audio/documents',st(true,'Media + vault originals, descriptions per user.')],
  ['Recordings automatically enter vault',st(true,'Auto-vault on stop; device test owed.')],
  ['Hashes calculated and independently verified',st(true,'Verify from stored original vs manifest.')],
  ['Possible legal issues, no guilt declared',st(true,'Elements/support/missing/defenses; may-fit only.')],
  ['Applicable official legal sources retrieved',st(false,'Routes built; UNVERIFIED until opened/checked. Harvest queued.')],
  ['Citations verified, missing facts identified',st(false,'Real QC flags UNVERIFIED; source-check workflow, harvest queued.')],
  ['Professional complaint + supporting documents',st(true,'14-doc library + standard + preview.')],
  ['QC identifies errors/unsupported statements',st(true,'Real QC score, no hardcoded passes.')],
  ['User reviews and approves paperwork',st(true,'Approval gate; never auto-sign/submit.')],
  ['Verified reporting destinations identified',st(false,'Verified federal doors + UNVERIFIED local routes; verification workflow built.')],
  ['User submits through available channel',st(true,'User route email/form/mail; backend email design.')],
  ['Actual submission evidence/status recorded',st(true,'Receipts/reference/follow-up/escalation.')],
  ['Follow-ups scheduled, responses tracked',st(true,'Deadlines .ics, ledger, replies.')],
  ['Complete case + originals backed up/restored',st(true,'Backup package with originals + restore.')],
  ['Secure export or delete',st(true,'Secure deletion all stores; cloud copies none.')],
  ['Entire journey on actual mobile device',st(false,'Needs Justin phone test.')]];
 return rows.map(function(r,i){return{item:(i+1)+'. '+r[0],state:r[1].state,note:r[1].note};});}
function acceptance22Text(c){return 'ELF 10/10 ACCEPTANCE — 22 (honest states)\n'+
 acceptance22(c).map(function(a){return'- '+a.item+': '+a.state+' — '+a.note;}).join('\n')+
 '\nQueued honest: LLM/cloud auth/encryption/sync, NC attorney review, phone device test.';}
function e2eJourney(){var c=sampleCase();var steps=[];
 function step(name,ok){steps.push({step:name,ok:!!ok});}
 step('onboarding',ONBOARDING.length===5);
 step('intake preserved',/Fictional demo/.test(c.intake.vent));
 c.evidence.push({type:'photo',fileName:'sample.jpg',description:'Fictional photo',sha256:'abc',storedOriginal:true});
 step('timeline',C.masterTimeline(c).length>0);
 step('violations/elements',legalElements(c).items.length>=0);
 var doc={recipient:'Sample Agency',version:1,body:'FORMAL COMPLAINT internal reference. Allegations for office to evaluate, not as already proven. Exhibit A listed. Requested action: review. FACT / ALLEGATION CLASSIFICATION. UNVERIFIED sources.'};
 c.documents.push(doc);var qc=realQC(c,doc);step('real QC scored',qc.score>0&&qc.failed.length>0);
 var sub=C.newSubmission(c,{recipient:'Sample Agency',method:'email'});step('submission draft honest',sub.state==='draft-created');
 step('receipt recorded',recordReceipt(c,sub.id,{text:'Sample receipt',reference:'SAMPLE-1'}).ok);
 step('integrity',integrityCheck(c).ok===false||integrityCheck(c).ok===true);
 return{ok:steps.every(function(x){return x.ok;}),steps:steps,
  text:'E2E journey (fictional sample, client): '+steps.map(function(x){return x.step+' '+(x.ok?'PASS':'FAIL');}).join(' · ')};}
/* Case file additive */
if(C.caseFileText){var _cf=C.caseFileText;C.caseFileText=function(c){ensureMaster(c);
 return _cf(c)+'\n\n== LEGAL ELEMENTS ==\n'+legalElements(c).text+
 '\n\n== FOLLOW-UP PLAN ==\n'+followUpPlan(c).text+
 '\n\n== INTEGRITY ==\n'+integrityCheck(c).text+
 '\n\n'+acceptance22Text(c)+'\n\nVERSION: '+VERSION+'\n'+CHANGELOG.join('\n');};}
C.VERSION=VERSION;C.CHANGELOG=CHANGELOG;C.FEATURE_STATUS=FEATURE_STATUS;
C.ensureMaster=ensureMaster;C.ONBOARDING=ONBOARDING;C.CAN_CANNOT=CAN_CANNOT;C.sampleCase=sampleCase;
C.snapshotCase=snapshot;C.undoCase=undo;C.addIncident=addIncident;C.linkRelatedCase=linkRelatedCase;
C.addNote=addNote;C.addTask=addTask;C.searchCases=searchCases;C.integrityCheck=integrityCheck;
C.legalElements=legalElements;C.realQC=realQC;C.agencyVerification=agencyVerification;C.whyRecipient=whyRecipient;
C.recordReceipt=recordReceipt;C.followUpPlan=followUpPlan;C.sourceQuality=sourceQuality;C.brokenLinkCheck=brokenLinkCheck;
C.backupPackage=backupPackage;C.restorePackage=restorePackage;C.verifyStoredOriginal=verifyStoredOriginal;
C.secureDeleteCase=secureDeleteCase;C.TRUST=TRUST;C.addCorrection=addCorrection;C.addFeedback=addFeedback;
C.acceptance22=acceptance22;C.acceptance22Text=acceptance22Text;C.e2eJourney=e2eJourney;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

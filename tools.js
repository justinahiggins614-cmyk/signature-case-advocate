/* ELF Tools — EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO. General legal information /
   self-help organizing only: not legal advice or representation, no attorney-client relationship. */
(function(global){
'use strict';var C=(typeof module!=='undefined'&&module.exports)?require('./recorder.js'):global.CaseAdvocate;
function money(n){return '$'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
/* Evidence vault: SHA-256 hash chain over exhibits — tamper-evident order. */
function vaultChain(evidence){var prev='ELF-GENESIS',out=[];
 var seq=(evidence||[]).reduce(function(p,e){return p.then(function(){
   var basis=prev+'|'+e.type+'|'+(e.date||'')+'|'+(e.description||'')+'|'+(e.fileName||'')+'|'+(e.sha256||'');
   return C.sha256Hex(basis).then(function(h){out.push({fileName:e.fileName||'',type:e.type,prev:prev,hash:h});prev=h;});});
 },Promise.resolve());
 return seq.then(function(){return{chain:out,head:prev,
  note:'Hash chain: each exhibit hash covers the previous hash, so removing/reordering an exhibit breaks the chain. Keep originals + this head hash with your case file.'};});}
function verifyVault(chainResult,evidence){return vaultChain(evidence).then(function(v){
 return v.head===chainResult.head&&v.chain.length===chainResult.chain.length;});}
function witnessStatement(w){return ['WITNESS STATEMENT','Name: '+(w.name||''),'Date: '+(w.date||''),
 'Contact (as witness chooses): '+(w.contact||''),'','I, '+(w.name||'[name]')+', state from my own personal knowledge:',
 w.text||'','','I understand this statement may be provided to agencies/courts by the filer of record.',
 'Signed: ______________________  Date: __________','(Template only — not notarized; general legal information, not legal advice.)'].join('\n');}
function timelineBuilder(events){return (events||[]).slice().sort(function(a,b){
 return String(a.date||a.when).localeCompare(String(b.date||b.when));})
 .map(function(e,i){return{order:i+1,when:e.date||e.when,what:e.what||e.text||''};});}
function damagesCalculator(items){var byCat={},total=0;
 (items||[]).forEach(function(i){var amt=Number(i.amount)||0;total+=amt;byCat[i.category||'other']=(byCat[i.category||'other']||0)+amt;});
 return{total:total,totalText:money(total),byCategory:byCat,
  note:'ESTIMATE ONLY — your own documented losses added up. Not a valuation, not what any court/agency will award; keep receipts/photos for every line. General legal information, not legal advice.'};}
function limitationsTracker(eventDate,periods){var base=new Date(eventDate);
 var rows=(periods||[{label:'Example 1-year period (verify!)',years:1},{label:'Example 2-year period (verify!)',years:2},{label:'Example 3-year period (verify!)',years:3}])
 .map(function(p){var d=new Date(base);if(p.years)d.setFullYear(d.getFullYear()+p.years);if(p.days)d.setDate(d.getDate()+p.days);
  return{label:p.label,deadline:isNaN(d)?'':d.toISOString().slice(0,10),daysLeft:isNaN(d)?null:Math.ceil((d-Date.now())/86400000)};});
 return{rows:rows,warning:'GENERAL INFORMATION ONLY — limitation periods vary by claim, state, defendant (government notice deadlines can be far shorter), discovery, and tolling. Verify your exact deadline with the court, agency, legal aid, or a licensed attorney immediately; never rely on this tracker alone.'};}
var FORMS_LIBRARY=[
{id:'preservation',name:'Evidence preservation demand',use:'Wave 1, send first'},
{id:'records',name:'Public-records / FOIA request',use:'Reports, logs, policies, video'},
{id:'complaint',name:'Agency complaint cover + packet',use:'Internal affairs / oversight'},
{id:'witness',name:'Witness statement',use:'Signed personal-knowledge statement'},
{id:'records-appeal',name:'Records denial appeal / follow-up',use:'After a denial or no response'},
{id:'handoff',name:'Attorney / legal-aid handoff packet',use:'One-file summary for a licensed attorney'}];
function fillForm(id,fields){fields=fields||{};var head='ELF — EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO (pre-law organizing; not legal advice; filer of record: '+(fields.name||'[your name]')+')\n';
 if(id==='preservation')return head+'PRESERVATION DEMAND\nTo: '+(fields.to||'[records custodian]')+'\nEvent: '+(fields.event||'')+'\nPlease preserve all bodycam/dashcam/CCTV video and audio, dispatch/911 audio and logs, reports, and communications for this event, and confirm preservation and any record number in writing by email to '+(fields.email||'[email]')+'.';
 if(id==='records')return head+'PUBLIC RECORDS REQUEST\nTo: '+(fields.to||'[agency records]')+'\nI request: '+(fields.records||'[describe records specifically]')+'\nDate range: '+(fields.range||'')+'\nPlease confirm receipt, request/record number, any fee estimate before charging, and expected timeline. Email-only contact: '+(fields.email||'[email]')+'.';
 if(id==='records-appeal')return head+'RECORDS FOLLOW-UP / APPEAL\nTo: '+(fields.to||'[agency]')+'\nRecord/request number: '+(fields.recordNumber||'')+'\nI follow up on / appeal the denial or non-response to my request for '+(fields.records||'[records]')+'. Please state the specific exemption relied on and release all reasonably segregable portions.';
 if(id==='witness')return witnessStatement(fields);
 return head+(fields.body||'');}
function serviceTracker(entries){return (entries||[]).map(function(e){
 var next=e.status==='served'?'File proof of service; calendar response deadline (verify rules).':
  e.status==='attempted'?'Log attempt (date/time/address/server); try next lawful method — check court rules.':
  'Arrange lawful service (sheriff/process server/mail where rules allow); never serve your own papers where prohibited.';
 return{party:e.party,method:e.method||'',status:e.status||'pending',date:e.date||'',next:next};});}
function hearingPrep(c){var pts=(c.complaints||[]).map(function(p){return p.label+') '+p.text;});
 return{bring:['Government ID','Case file (plain-text copy) + exhibits in order','Record/complaint numbers','List of what you are asking for, in one sentence'],
  questions:['What is the record/case number and who is the decision-maker?','What standard applies and what evidence matters most?',
   'What is the timeline and how will I be notified?','How do I appeal or seek review, and by when?'],
  yourPoints:pts,note:'General preparation information, not legal advice. Arrive early, be brief and factual, address the decision-maker respectfully.'};}
function settlementPath(){return{steps:['State your ask in one sentence with a number/date where possible.',
 'Put any offer in writing; never sign a release on the spot — take it home and get legal-aid/attorney review first.',
 'Mediation: many courts/agencies offer low/no-cost mediation; ask the clerk or agency.',
 'Any settlement: get it in writing, signed, with payment/action dates and what happens if they miss.',
 'Taxes/benefits/immigration effects of a settlement can be real — get licensed advice before signing.'],
 note:'General information only; a release can end claims permanently.'};}
function attorneyHandoff(c){var m=C.crossReference(c.intake);
 return ['ATTORNEY / LEGAL-AID HANDOFF PACKET — '+c.caseNumber,
 'Prepared by filer of record with ELF (pre-law organizing; not legal advice).',
 'Filer: '+((c.owner&&c.owner.name)||c.intake.name||'')+' <'+((c.owner&&c.owner.email)||c.intake.email||'')+'>',
 'Event: '+c.intake.eventDate+' '+c.intake.eventPlace,'Outcome wanted: '+c.intake.outcome,'',
 'TIMELINE'].concat(C.parseTimeline(c.intake).map(function(t){return '- '+t.when+': '+t.what;}))
 .concat(['','COMPLAINT POINTS'],(c.complaints||[]).map(function(p){return p.label+') '+p.text;}),
 ['','EXHIBITS'],C.orderExhibits(c.evidence).map(function(e){return e.label+' ['+e.type+'] '+e.description+(e.sha256?' SHA-256 '+e.sha256:'');}),
 ['','AVENUES MATCHED'],m.map(function(x){return '- '+x.avenue.name+' (wave '+x.avenue.wave+')';}),
 ['','LEDGER'],(c.ledger||[]).map(function(r){return '- '+r.recipient+' | '+r.state+' | record '+(r.recordNumber||'');}),
 ['','Full case file (plain-text + JSON) exported from ELF accompanies this packet.']).join('\n');}
var LEGAL_AID_DIRECTORY=[
{name:'LawHelp.org',url:'https://www.lawhelp.org/',does:'Find legal aid by state and issue'},
{name:'Legal Services Corporation — get legal help',url:'https://www.lsc.gov/about-lsc/what-legal-aid/get-legal-help',does:'Federally funded legal aid locator'},
{name:'ACLU affiliates',url:'https://www.aclu.org/affiliates',does:'Civil-rights intake by state'},
{name:'State bar lawyer referral (search your state bar)',url:'https://www.americanbar.org/groups/legal_services/flh-home/flh-lawyer-referral-directory/',does:'Licensed-attorney referral directory'}];
function parseEmailThread(text){var lines=String(text||'').split(/\n/),msgs=[],cur=null;
 lines.forEach(function(l){var m=l.match(/^(From|Date|Subject):\s*(.*)$/i);
  if(m&&/^from$/i.test(m[1])){if(cur)msgs.push(cur);cur={from:m[2],date:'',subject:'',body:[]};}
  else if(m&&cur){cur[m[1].toLowerCase()]=m[2];}
  else if(cur)cur.body.push(l);});
 if(cur)msgs.push(cur);
 return msgs.map(function(x){return{from:x.from,date:x.date,subject:x.subject,body:x.body.join('\n').trim().slice(0,2000)};});}
function generateICS(events){function dt(d){return String(d).replace(/[-:]/g,'').replace(/\..*$/,'').replace(/Z?$/,'Z');}
 var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ELF EMPIRE LAW (PRE-LAW) FIRM//EN'];
 (events||[]).forEach(function(e,i){L.push('BEGIN:VEVENT','UID:elf-'+i+'-'+dt(e.date)+'@elf.local',
  'DTSTAMP:'+dt(new Date().toISOString()),'DTSTART:'+dt(e.date.length===10?e.date+'T09:00:00Z':e.date),
  'SUMMARY:'+String(e.title||e.action||'ELF reminder').replace(/\n/g,' '),'END:VEVENT');});
 L.push('END:VCALENDAR');return L.join('\r\n');}
function recordsTracker(entries,nowISO){var now=nowISO?new Date(nowISO):new Date();
 return (entries||[]).map(function(e){var sent=e.sentDate?new Date(e.sentDate):null;
  var days=sent?Math.floor((now-sent)/86400000):null;
  return{agency:e.agency,recordNumber:e.recordNumber||'',status:e.status||'sent',daysWaiting:days,
   next:days!==null&&days>=10&&e.status!=='replied'?'Follow up in writing; then appeal/escalate per that records law.':'Watch for reply; log exact wording + record number.'};});}
function safetyPlan(p){p=p||{};return{emergency:'In immediate danger call 911 (US). National Domestic Violence Hotline: 1-800-799-7233 / text START to 88788. Suicide & Crisis Lifeline: 988.',
 trustedPerson:p.trustedPerson||'[name/number]',safePlace:p.safePlace||'[place]',goBag:'ID, phone+charger, medications, keys, cash, copies of key documents (photos in case file).',
 note:'Safety planning general information. If recording or filing could escalate danger, safety comes first — ELF paperwork can wait.'};}
function ocrIntake(fileMeta,manualText){return{fileName:fileMeta.name||'',size:fileMeta.size||0,type:fileMeta.type||'',
 text:manualText||'',method:manualText?'manual transcription (you typed/pasted the text)':'no text yet',
 note:'Honest OCR limits: ELF uses on-device text detection only where the browser provides it; otherwise upload the scan/photo as an exhibit and type/paste its text here so it is searchable. Nothing is uploaded to a server.'};}
var PATHWAYS=['protective-orders','expungement','landlord-tenant','employment','benefits','immigration-referral','consumer','family','probate'];
C.money=money;C.vaultChain=vaultChain;C.verifyVault=verifyVault;C.witnessStatement=witnessStatement;
C.timelineBuilder=timelineBuilder;C.damagesCalculator=damagesCalculator;C.limitationsTracker=limitationsTracker;
C.FORMS_LIBRARY=FORMS_LIBRARY;C.fillForm=fillForm;C.serviceTracker=serviceTracker;C.hearingPrep=hearingPrep;
C.settlementPath=settlementPath;C.attorneyHandoff=attorneyHandoff;C.LEGAL_AID_DIRECTORY=LEGAL_AID_DIRECTORY;
C.parseEmailThread=parseEmailThread;C.generateICS=generateICS;C.recordsTracker=recordsTracker;
C.safetyPlan=safetyPlan;C.ocrIntake=ocrIntake;C.PATHWAYS=PATHWAYS;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

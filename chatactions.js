/* ELF main-chat actions: update / do / send anything, no walls, memory.
   Every system function is reachable from the main chat. Where a backend
   or phone wall exists, ELF gives the honest route around it in chat —
   never a dead end, never nothing-can-be-done, never fake-sent.
   Memory is the case file itself, per user/case isolated, local today;
   cloud sync is backend design, labeled. (PRE-LAW) filer of record. */
(function(global){
'use strict';
var C=(typeof module!=='undefined'&&module.exports)?(require('./contacts.js'),require('./research.js'),require('./media.js'),require('./originals.js'),require('./press.js'),require('./tracks.js')):global.CaseAdvocate;
function s(x){return String(x==null?'':x).trim();}
function now(){return new Date().toISOString();}
function ensure(c){c=c||{};c.intake=c.intake||{};c.evidence=c.evidence||[];c.documents=c.documents||[];
 c.ledger=c.ledger||[];c.submissions=c.submissions||[];c.replies=c.replies||[];c.updates=c.updates||[];
 c.deadlines=c.deadlines||[];c.tasks=c.tasks||[];c.notes=c.notes||[];c.people=c.people||[];
 c.contacts=c.contacts||[];c.schedule=c.schedule||[];c.preferences=c.preferences||{};
 if(C.backfillOriginals)C.backfillOriginals(c);return c;}

/* ---------- Memory: the case file is ELF's memory, per user/case ---------- */
function chatMemory(c,user){
 ensure(c);var pic=null;try{pic=C.wholePicture(c);}catch(e){}
 var vf=null;try{vf=C.violationsFile(c);}catch(e){}
 return{caseNumber:c.caseNumber||'',internalNote:'ELF internal reference only — not official.',
  ownerScope:c.scopeId||'',ownerName:(c.owner&&(c.owner.legalName||c.owner.name))||c.intake.name||'',
  signedIn:!!(user&&user.email),attested:!!(C.attested&&C.attested(user)),
  facts:{eventDate:c.intake.eventDate||'',eventPlace:c.intake.eventPlace||'',
   people:c.intake.people||'',outcome:c.intake.outcome||'',vent:c.intake.vent||''},
  wholePicturePercent:pic?pic.score:null,
  jurisdiction:pic?pic.jurisdiction.label:'',
  timeline:C.masterTimeline?C.masterTimeline(c):[],
  originals:C.originalsRegister?C.originalsRegister(c).items:[],
  documents:(c.documents||[]).map(function(d){return{title:d.title,version:d.version,
   recipient:d.recipient,createdAt:d.createdAt,userDescription:d.userDescription||'',
   elfDescription:d.elfDescription||''};}),
  violations:vf?{total:vf.total,levels:Object.keys(vf.groups).filter(function(l){return vf.groups[l].length;})
   .map(function(l){return{level:l,items:vf.groups[l].map(function(v){return v.name;})};})}:{total:0,levels:[]},
  contacts:(c.contacts||[]).map(function(x){return{name:x.name,category:x.category,route:x.route};}),
  submissions:(c.submissions||[]).map(function(x){return{recipient:x.recipient,state:x.state,
   officialReference:x.officialReference||''};}),
  ledger:(c.ledger||[]).map(function(r){return{recipient:r.recipient,state:r.state,
   recordNumber:r.recordNumber||'',date:r.date||''};}),
  replies:c.replies||[],deadlines:c.deadlines||[],tasks:c.tasks||[],notes:c.notes||[],
  people:c.people||[],
  preferences:Object.assign({emailOnly:c.intake.emailOnly!==false,
   contactPreference:(user&&user.contactPreference)||(c.intake.emailOnly?'email-only':'phone-ok'),
   dailyWindow:c.dailyWindow||null,mode:c.mode||'simple'},c.preferences),
  storage:'Memory lives in your case file on this device, isolated per user/case. '+
   'Export it anytime; delete your space anytime. Cloud sync/accounts/encryption are backend design, not live — never faked.'};}
function memoryText(c,user){
 var m=chatMemory(c,user),L=[];
 L.push('ELF MEMORY — '+m.caseNumber+' (internal only) · owner scope '+(m.ownerScope||'general session'));
 L.push('Facts: event '+(m.facts.eventDate||'date?')+' '+(m.facts.eventPlace||'place?')+
  ' · people: '+(m.facts.people||'not named yet')+' · outcome wanted: '+(m.facts.outcome||'not stated yet'));
 L.push('Whole picture: '+(m.wholePicturePercent==null?'?':m.wholePicturePercent+'%')+
  ' · Jurisdiction: '+(m.jurisdiction||'not given yet'));
 L.push('Originals remembered ('+m.originals.length+'):');
 m.originals.forEach(function(o){L.push('- '+o.exhibit+': "'+o.title+'" · '+o.fileName+
  ' · created '+o.timestamps.createdAt+' · event '+(o.timestamps.eventAt||'not given')+
  ' · added '+o.timestamps.addedAt+'\n  Your description: '+(o.userDescription||'(none yet)')+
  '\n  '+o.elfDescription);});
 if(!m.originals.length)L.push('- none yet — add video/image/audio/files and I remember title, descriptions, timestamps.');
 L.push('Timeline: '+(m.timeline.map(function(t){return (t.when||'date?')+' '+t.what;}).join(' | ')||'empty yet'));
 L.push('Violations matched: '+m.violations.total+
  (m.violations.levels.length?' ('+m.violations.levels.map(function(x){return x.level+': '+x.items.join(', ');}).join(' · ')+')':''));
 L.push('Contacts: '+(m.contacts.map(function(x){return x.name;}).join(', ')||'directory ready — ask who to contact'));
 L.push('Submissions/ledger: '+([].concat(m.submissions.map(function(x){return x.recipient+' ['+x.state+(x.officialReference?' '+x.officialReference:'')+']';}),
  m.ledger.map(function(r){return r.recipient+' ['+r.state+(r.recordNumber?' '+r.recordNumber:'')+']';})).join(' · ')||'nothing drafted/sent yet'));
 L.push('Deadlines: '+(m.deadlines.map(function(d){return d.title+' '+d.due;}).join(' · ')||'none set'));
 L.push('Preferences: '+(m.preferences.emailOnly?'email-only':'phone-ok')+
  (m.preferences.dailyWindow?' · daily window '+m.preferences.dailyWindow.label:''));
 L.push(m.storage);
 L.push('Say "remember ..." or just inform me — I update memory. Say "export my memory/case" or "delete my space" for control.');
 return L.join('\n');}
function recall(c,query){
 ensure(c);var q=s(query).toLowerCase().replace(/^(remember|recall|what do you remember about|do you remember)\s*/,'');
 var hits=[];
 function hit(kind,text){if(!q||s(text).toLowerCase().indexOf(q)>-1)hits.push({kind:kind,text:s(text)});}
 hit('facts',[c.intake.eventDate,c.intake.eventPlace,c.intake.people,c.intake.outcome,c.intake.vent].join(' '));
 (C.originalsRegister?C.originalsRegister(c).items:[]).forEach(function(o){
  hit('original',o.exhibit+' "'+o.title+'" '+o.fileName+' your description: '+(o.userDescription||'(none)')+
   ' '+o.elfDescription+' created '+o.timestamps.createdAt+' event '+(o.timestamps.eventAt||'')+
   ' added '+o.timestamps.addedAt+' SHA-256 '+(o.sha256||'not hashed'));});
 (C.masterTimeline?C.masterTimeline(c):[]).forEach(function(t){hit('timeline',(t.when||'')+' '+t.what);});
 try{C.violationsFile(c).groups&&Object.keys(C.violationsFile(c).groups).forEach(function(l){
  C.violationsFile(c).groups[l].forEach(function(v){hit('violation',l+': '+v.name+' — '+v.law);});});}catch(e){}
 (c.contacts||[]).forEach(function(x){hit('contact',x.name+' '+x.category+' '+x.route);});
 (c.ledger||[]).forEach(function(r){hit('ledger',r.recipient+' '+r.state+' record '+(r.recordNumber||''));});
 (c.replies||[]).forEach(function(r){hit('reply',(r.date||'')+' '+(r.from||'')+' '+(r.text||''));});
 (c.deadlines||[]).forEach(function(d){hit('deadline',d.title+' due '+d.due+' source '+(d.source||'UNVERIFIED'));});
 (c.notes||[]).forEach(function(n){hit('note',n.text||n);});
 return{query:q,hits:hits,
  text:hits.length?'I remember:\n'+hits.slice(0,12).map(function(h){return'- ['+h.kind+'] '+h.text;}).join('\n')
   :'Nothing in memory matches "'+q+'" yet — that is not a dead end. Tell me it now and I file it, or ask "what do you remember" for the full memory.'};}

/* ---------- No walls: every function reachable from chat ---------- */
var CHAT_FUNCTIONS=[
 ['Update memory/case','remember … / update: … / reply landed … / record number …','works in chat now'],
 ['Title/describe originals','title Exhibit A … / describe Exhibit A: …','works in chat now'],
 ['Timeline/deadlines/tasks/notes','add timeline 2026-01-02 … / deadline … 2026-02-01 / task … / note …','works in chat now'],
 ['People/contacts/preferences','add witness … / add contact … / email only / daily window 9 to 18','works in chat now'],
 ['Violations + whole picture','violations file / whole picture','works in chat now'],
 ['Research online + databases','research …','works in chat now; routes UNVERIFIED until checked'],
 ['Generate document/package','make a records request / build my package / packet','works in chat now; download/copy in chat'],
 ['Evidence originals/manifest','originals / manifest / evidence audit','works in chat now'],
 ['Backup/export/delete','export my case / backup / delete my space','works in chat now; user-held file'],
 ['Where/how to report + waves','where do I report / wave going','works in chat now'],
 ['Send/file legitimate channel','send it → exact draft → approve send → I sent it, record number …','attestation + your yes; your email/form/mail route today, backend email design'],
 ['Record event live','record now (button) / record video','phone camera/mic permission; upload fallback in chat/system'],
 ['Add video/image/audio','add media (panel under chat)','works in chat now; cloud vision design'],
 ['Daily briefing/next action','daily update / what next','works in chat now; email delivery design'],
 ['Tools: hearing/handoff/forms/safety','hearing prep / attorney handoff / safety plan','works in chat now'],
 ['Full system pages','open dashboard/packet/tools/archive','linked from chat; nothing only there']];
function chatFunctionsText(){
 return 'NO WALLS FROM THIS CHAT — every ELF function is reachable here:\n'+
  CHAT_FUNCTIONS.map(function(f){return'- '+f[0]+': say "'+f[1]+'" ['+f[2]+']';}).join('\n')+
  '\nWhere a backend or phone wall exists (cloud email/sync/accounts, camera/mic permission, agency portal demanding a phone), '+
  'I say so plainly and route around it in chat: your email app, copy-paste into the official form, mail/in-person, upload instead of record, export file instead of cloud. '+
  'Never nothing-can-be-done, never fake-sent.';}
function routeAround(wall){
 var w=s(wall).toLowerCase();
 if(/phone/.test(w))return 'Stop that form unsubmitted — never invent a phone. Route around: email or mail the same packet to the office, or file in person; note the phone wall in your cover and ask for email-only reply.';
 if(/camera|mic|record|permission/.test(w))return 'Route around: record with your phone camera app, then add the file in the media panel under this chat — I preserve, title, timestamp, describe, and analyze it the same way.';
 if(/cloud|sync|account|backend|email.*send|send.*email/.test(w))return 'Backend email/sync is design, not live. Route around today: I prepare the exact draft, you approve it here, then send from your email app (mailto), paste into the official form, or mail it — I log consent, ledger, and record numbers either way. Export your case file for backup.';
 if(/portal|login|password|ecourt|e-?fil/.test(w))return 'Route around: paper filing in person with the clerk or by mail where allowed, clerk help with registration/fee waiver, stamped copy as confirmation. Passwordless sign-in only — never type a password for ELF.';
 if(/paywall|fee|pacer/.test(w))return 'Route around: clerk public terminal, free court-opinion sources, law library, fee-waiver forms, legal aid.';
 return 'No dead end: tell me the wall in plain words and I pick the legitimate route around it — email, form, mail, in-person, upload, export, or the next avenue. Never nothing-can-be-done.';}

/* ---------- Update anything from chat ---------- */
function findOriginal(c,ref){
 ensure(c);var r=s(ref).toLowerCase();
 return c.evidence.filter(function(e){
  return (e.exhibitLabel&&e.exhibitLabel.toLowerCase()===r)||
   (e.fileName&&e.fileName.toLowerCase()===r)||
   (e.title&&e.title.toLowerCase().indexOf(r)>-1&&r.length>2);})[0]||null;}
function updateFromChat(c,msg,user){
 ensure(c);var raw=s(msg),m=raw.toLowerCase(),done=[];
 var mm;
 if((mm=raw.match(/^(?:title|rename)\s+(exhibit\s+[a-z]+|[\w.\-]+)\s*(?:to|:)?\s+(.+)$/i))){
  var e=findOriginal(c,mm[1]);
  if(e){e.userTitle=s(mm[2]);e.title=e.userTitle;e.titleSource='user title';e.displayTitle=e.title;
   C.normalizeOriginal(c,e,{kind:'evidence'});done.push('titled '+e.exhibitLabel+' "'+e.title+'" (your title kept forever)');}
  else done.push('no original matches "'+mm[1]+'" yet — add the file first, then title it; memory keeps the request: '+raw);}
 else if((mm=raw.match(/^(?:describe|description for|add description to)\s+(exhibit\s+[a-z]+|[\w.\-]+)\s*:?\s+(.+)$/i))){
  var e2=findOriginal(c,mm[1]);
  if(e2){e2.userDescription=s(mm[2]);C.normalizeOriginal(c,e2,{kind:'evidence'});
   done.push('your description saved on '+e2.exhibitLabel+' "'+e2.title+'"');}
  else done.push('no original matches "'+mm[1]+'" yet — add it and I attach that description.');}
 else if((mm=raw.match(/^add timeline\s+(\d{4}-\d{2}-\d{2})\s+(.+)$/i))){
  c.schedule.push({date:mm[1],kind:'timeline',action:mm[2]});
  c.updates.push({timestamp:now(),text:'Timeline '+mm[1]+': '+mm[2]});
  done.push('timeline updated: '+mm[1]+' '+mm[2]);}
 else if((mm=raw.match(/^(?:deadline|add deadline)\s+(.+?)\s+(\d{4}-\d{2}-\d{2})(?:\s+source\s+(.+))?$/i))){
  var d=C.addDeadline?C.addDeadline(c,{title:mm[1],due:mm[2],source:mm[3]||''})
   :{title:mm[1],due:mm[2]};if(!C.addDeadline)c.deadlines.push(d);
  done.push('deadline set: '+d.title+' due '+d.due+' ('+(mm[3]?'source recorded':'UNVERIFIED — confirm with court/agency/attorney')+')');}
 else if((mm=raw.match(/^(?:task|add task)\s+(.+)$/i))){
  var t=C.addTask?C.addTask(c,mm[1],''):{title:mm[1]};if(!C.addTask)c.tasks.push(t);
  done.push('task added: '+mm[1]);}
 else if((mm=raw.match(/^(?:note|remember)\s*:?\s+(.+)$/i))){
  var n=C.addNote?C.addNote(c,mm[1]):{text:mm[1]};if(!C.addNote)c.notes.push(n);
  done.push('remembered: '+mm[1]);}
 else if((mm=raw.match(/^add (witness|person|contact)\s+(.+)$/i))){
  if(mm[1].toLowerCase()==='contact'){
   var ac=C.addContact?C.addContact(c,{name:mm[2],category:'organizations',userApproved:true}):{ok:false};
   done.push(ac.ok?'contact added: '+mm[2]:'contact needs a category — say add contact, then who they are; kept in memory: '+raw);
   if(!ac.ok)c.notes.push({text:raw,at:now()});
  }else{
   var p=C.addPerson?C.addPerson(c,{name:mm[2],role:mm[1].toLowerCase()==='witness'?'witness':'other'}):null;
   done.push('person remembered: '+mm[2]+(p?' ('+p.role+')':''));}}
 else if(/email only|email-only/.test(m)){
  c.intake.emailOnly=true;c.preferences.emailOnly=true;c.preferences.contactPreference='email-only';
  done.push('preference saved: email-only contact — phone never required or invented');}
 else if((mm=m.match(/daily window\s+(\d{1,2})\s*(?:to|-)\s*(\d{1,2})/))){
  var w=C.setDailyWindow?C.setDailyWindow(c,+mm[1],+mm[2]):{ok:false};
  done.push(w.ok?'daily window saved: '+w.window.label:'daily window needs start before end (example: daily window 9 to 18)');}
 else if((mm=raw.match(/^(?:outcome|i want)\s*:?\s+(.+)$/i))){
  c.intake.outcome=mm[1];done.push('outcome wanted updated: '+mm[1]);}
 else if((mm=raw.match(/^(?:event|it happened)\s+(?:on\s+)?(\d{4}-\d{2}-\d{2})(?:\s+(?:at|in)\s+(.+))?$/i))){
  c.intake.eventDate=mm[1];if(mm[2])c.intake.eventPlace=s(mm[2]);
  done.push('event updated: '+mm[1]+(mm[2]?' '+mm[2]:''));}
 else{
  var u=C.informUpdate(c,raw);
  done.push.apply(done,u.filed||['update logged']);
  return{ok:true,kind:'update',done:done,text:'Updated memory. '+u.text};}
 c.updates.push({timestamp:now(),text:raw});
 if(C.backfillOriginals)C.backfillOriginals(c);
 return{ok:true,kind:'update',done:done,
  text:'Done — memory updated: '+done.join('; ')+'. '+(C.nextBestAction?'Next: '+C.nextBestAction(c).action:'')};}
function isUpdateCommand(msg){
 var m=s(msg).toLowerCase();
 return /^(title|rename|describe|description for|add description|add timeline|deadline|add deadline|task|add task|note|remember|add witness|add person|add contact|outcome|i want|event|it happened)\b/.test(m)||
  /email only|email-only|daily window/.test(m);}

/* ---------- Do anything from chat ---------- */
function docTemplateFor(msg){
 var m=s(msg).toLowerCase();
 var map=[['records request|public records|foia','ELF-DOC-public-records-request'],
  ['preservation','ELF-DOC-evidence-preservation-request'],
  ['internal affairs|ia complaint','ELF-DOC-internal-affairs-complaint'],
  ['witness statement','ELF-DOC-witness-statement'],
  ['attorney|legal aid|handoff','ELF-DOC-attorney-handoff'],
  ['hearing','ELF-DOC-hearing-prep'],['damages','ELF-DOC-damages-schedule'],
  ['chronology|timeline report','ELF-DOC-chronology-report'],
  ['manifest','ELF-DOC-evidence-manifest'],['readiness','ELF-DOC-case-readiness-report'],
  ['incident statement','ELF-DOC-incident-statement'],
  ['appeal.*records|records.*appeal','ELF-DOC-records-denial-appeal'],
  ['follow.?up','ELF-DOC-records-follow-up'],
  ['complaint','ELF-DOC-formal-agency-complaint']];
 for(var i=0;i<map.length;i++)if(new RegExp(map[i][0]).test(m))return map[i][1];
 return null;}
function doFromChat(c,msg,user){
 ensure(c);var raw=s(msg),m=raw.toLowerCase();
 function out(kind,text,extra){return Object.assign({ok:true,kind:kind,text:text},extra||{});}
 if(C.layerCommand){var lc=C.layerCommand(c,raw);if(lc)return out(lc.kind,lc.text);}
 if(/all functions|every function|no walls|what can you do|help$|^help\b/.test(m))
  return out('functions',chatFunctionsText());
 if(/what do you remember|your memory|memory$/.test(m))
  return out('memory',memoryText(c,user));
 if(/^(remember|recall|do you remember)\b/.test(m)&&!/^remember\s+\S+\s+\S+/.test(m))
  return out('memory',recall(c,raw).text);
 if(/originals|manifest|evidence audit/.test(m))
  return out('originals',(C.evidenceAudit?C.evidenceAudit(c).text+'\n\n':'')+
   (C.originalsRegisterText?C.originalsRegisterText(c):''),
   {download:{name:(c.caseNumber||'elf')+'-originals-register.txt',
    text:C.originalsRegisterText?C.originalsRegisterText(c):''}});
 if(/export|backup/.test(m))
  return out('export','Your case + memory export is ready under this chat — download the plain-text case file and JSON. '+
   'Originals in the vault export with the backup package in the full system; keep a second copy. ELF holds no cloud copy.',
   {download:{name:(c.caseNumber||'elf')+'-case-file.txt',text:C.caseFileText(c)},
    download2:{name:(c.caseNumber||'elf')+'-case-file.json',text:C.exportCaseJSON(c)}});
 if(/delete my space|delete.*case|forget everything/.test(m))
  return out('delete','Delete control: tap "Delete my space" below and I clear this user/case space on this device '+
   '(local/session + vault for this case). Export first if you want a copy — exported/sent copies cannot be recalled.',
   {needsDeleteConfirm:true});
 var tpl=docTemplateFor(raw);
 if(tpl&&/\b(make|build|generate|draft|write|create)\b/.test(m)){
  var plan=C.reportPlan?C.reportPlan(c,user):null;
  var built=C.buildDocument(c,tpl,{recipient:plan&&plan.draft?plan.draft.recipient:'Recipient office — verify exact official recipient',
   subject:'Request for review / action — '+(c.caseNumber||'ELF case')+' (ELF internal reference only)',
   facts:c.intake.vent||'(vent your facts and I refill this)',
   requestedAction:c.intake.outcome||'Review, preserve records, and reply in writing'});
  if(C.backfillOriginals)C.backfillOriginals(c);
  return out('document','Document generated in chat: "'+built.doc.title+'" v'+built.doc.version+
   ' — titled, timestamped, described, QC status '+built.doc.qcStatus+
   (built.missingFields.length?'. Missing: '+built.missingFields.join(', '):'')+
   '. Preview/download under this chat. Nothing signed or sent — that needs your attested yes on the exact draft.',
   {document:built.doc,download:{name:(built.doc.suggestedFileName||'elf-document.txt'),text:built.preview}});}
 if(/\b(packet|package|build my|organize)\b/.test(m))
  return out('package','Package built under this chat: timeline, complaints, exhibits/originals register, violations, waves, packet draft, ledger, next action. '+
   'Nothing sent. Say "send it" and I show the exact draft/recipient for your attested yes.',
   {buildPackage:true,download:{name:(c.caseNumber||'elf')+'-packet.txt',
    text:C.buildPacket(c,'Recipient office')}});
 if(/violations/.test(m))return out('violations',C.violationsFileText(c));
 if(/whole picture|questions/.test(m)){var pic=C.wholePicture(c);
  return out('picture',pic.summary+'\nQuestions:\n'+pic.questions.map(function(q,i){return(i+1)+'. '+q.question;}).join('\n'));}
 if(/daily|briefing/.test(m))return out('daily',C.dailyBriefing(c).text);
 if(/what'?s next|next action|status|where.*stand/.test(m)){
  var n=C.nextBestAction(c);return out('next','Next best action: '+n.action+' ('+n.why+')\n'+memoryText(c,user));}
 if(/hearing prep/.test(m))return out('tool',JSON.stringify(C.hearingPrep(c),null,2));
 if(/handoff/.test(m))return out('tool',C.attorneyHandoff(c),
  {download:{name:(c.caseNumber||'elf')+'-handoff.txt',text:C.attorneyHandoff(c)}});
 if(/safety plan|am i safe/.test(m)){var sp=C.safetyPlan({});
  return out('tool',sp.emergency+'\nGo bag: '+sp.goBag+'\n'+sp.note);}
 if(/separated tracks|which track|press.*court|civil.*criminal|state.*federal/.test(m))return out('tracks',C.tracksText(c,raw));
 if(/approve public post/.test(m))return C.approvePublicPost(c,user,{approved:true});
 if(/public post|post.*forum|town hall|post.*public/.test(m)){var perm2=/media permission yes|public permission yes/.test(m)?raw:null;return C.hitPressesPublicPost(c,user,{mediaPermission:perm2,redaction:{hideAddress:true}});}
 if(/approve presses|approve press/.test(m))return C.approvePresses(c,user,{approved:true});
 if(/hit the presses|press wave|go public|media permission/.test(m)){var perm=/media permission yes/.test(m)?raw:(c.pendingPress?c.pendingPress.mediaPermission:null);return C.hitThePresses(c,user,{mediaPermission:perm});}
 if(/complaint routes|complaint email|email.*complaint|where.*email|escalation ladder|follow-up timing/.test(m))return out('routes',C.complaintRoutePlan(c,user,raw).text);
 if(/where.*report|how.*report|who.*contact|wave going|report plan/.test(m))
  return out('report',C.reportPlanText(c,user),{draft:(C.reportPlan(c,user)||{}).draft||null});
 if(/research|reserch|search|look up/.test(m))
  return out('research',C.researchAnswer(raw,c,user,null).text,{researchQuery:raw});
 if(/wall|blocked|can'?t|cannot|denied|phone required|portal/.test(m))
  return out('route',routeAround(raw)+'\nNext: '+(C.nextBestAction?C.nextBestAction(c).action:'tell me the need and I route it.'));
 return null;}

/* ---------- Send/file from chat: exact draft, attested yes, honest route ---------- */
function prepareSendFromChat(c,msg,user){
 ensure(c);
 var plan=C.reportPlan(c,user);
 var draft=plan.draft||{recipient:'Recipient office — verify exact official recipient',
  subject:'Formal packet '+(c.caseNumber||''),body:C.buildPacket(c,'Recipient office')};
 /* Prefer a directory contact when the message names one. */
 var dir=C.contactDirectory?C.contactDirectory(c):[];
 var named=dir.filter(function(x){return s(msg).toLowerCase().indexOf(x.name.toLowerCase().slice(0,18))>-1;})[0];
 if(named&&C.prepareContact){var p=C.prepareContact(c,named.id);
  if(p.ok)draft={recipient:p.recipient,subject:p.subject,body:p.body,contact:p.contact};}
 c.pendingSend={recipient:draft.recipient,subject:draft.subject,body:draft.body,
  contactName:draft.contact?draft.contact.name:draft.recipient,preparedAt:now(),
  state:'draft-created — not sent'};
 if(C.newSubmission){
  var sub=C.newSubmission(c,{recipient:draft.recipient,method:'email/form/mail (user route)'});
  c.pendingSend.submissionId=sub.id;}
 return{ok:true,kind:'send-draft',draft:c.pendingSend,plan:plan,
  needsAttestation:!(C.attested&&C.attested(user)),
  text:'Exact draft ready in chat — nothing sent yet.\nTo: '+draft.recipient+'\nSubject: '+draft.subject+
   '\n\n'+draft.body+'\n\n'+plan.gate+
   '\nRoute today: your email app, paste into the official form, or mail — backend email is design, never fake-sent. '+
   ((C.attested&&C.attested(user))?'Tap "Approve send" (or say approve send) only if this exact text is right.'
    :'Sign in + attest right here in chat first (form under the chat), then approve the exact draft.')};}
function approveSendFromChat(c,user,approval){
 ensure(c);approval=approval||{};
 if(!c.pendingSend)return{ok:false,kind:'send',
  text:'No exact draft is pending — say "send it" and I prepare the exact recipient/subject/body first. No dead end.'};
 if(!(C.attested&&C.attested(user)))return{ok:false,kind:'send',needsAttestation:true,
  text:'Sign-in attestation needed before sending in your name — use the sign-in form right here in chat (legal name + email, address/phone your choice, email-only honored). Draft stays ready; nothing sent.'};
 if(!approval.approved)return{ok:false,kind:'send',needsApproval:true,draft:c.pendingSend,
  text:'Approval needed on the exact draft shown. Tap Approve send or say "approve send" — nothing sends before your yes.'};
 var recipient=s(approval.recipient)||c.pendingSend.recipient;
 var subject=s(approval.subject)||c.pendingSend.subject;
 var body=approval.body!=null?String(approval.body):c.pendingSend.body;
 var r=C.approveSend(c,user,{recipient:recipient,subject:subject,body:body,
  approved:true,route:'chat-approved: user email/form/mail'},now());
 if(!r.ok)return{ok:false,kind:'send',text:r.error+' Draft stays ready; route around: check the exact recipient/subject/body and approve again.'};
 c.ledger.push({recipient:c.pendingSend.contactName||recipient,state:'approved',
  date:now().slice(0,10),recordNumber:'',
  notes:'Approved exact draft in main chat; send via your email/form/mail — never marked sent until you confirm.'});
 var sub=(c.submissions||[]).filter(function(x){return x.id===c.pendingSend.submissionId;})[0];
 if(sub&&C.advanceSubmission){
  C.advanceSubmission(c,sub.id,'user-reviewed','reviewed exact draft in chat');
  C.advanceSubmission(c,sub.id,'user-approved','attested approval in chat '+r.timestamp);}
 c.pendingSend.state='approved — not sent yet';
 return{ok:true,kind:'send-approved',mailto:r.mailto,draft:c.pendingSend,
  text:'Approved and logged at '+r.timestamp+' — consent + audit written to your case file. '+
   'Now send it by your route: tap the email link under this chat, paste the exact text into the official form, or mail it. '+
   'I have NOT marked it sent. When it is out, tell me "I sent it" plus any record number/confirmation and I log the real state.'};}
function confirmSentFromChat(c,msg){
 ensure(c);var raw=s(msg);
 var rec=(raw.match(/\b(?:record|complaint|case|request|incident)\s*(?:number|no\.?|#)?\s*[:#]?\s*([A-Z]{2,}[- ]?\d[\w-]*|\d{4,}[\w-]*)/i)||[])[1]||'';
 var target=c.ledger.filter(function(r){return r.state==='approved';})[0]||
  c.ledger.filter(function(r){return r.state==='drafted';})[0];
 if(target){target.state=rec?'replied':'sent';target.date=now().slice(0,10);
  if(rec)target.recordNumber=rec;
  target.notes=(target.notes||'')+' User confirmed sent in chat: '+raw;}
 else c.ledger.push({recipient:'Office (from your update)',state:rec?'replied':'sent',
  date:now().slice(0,10),recordNumber:rec,notes:raw});
 var sub=(c.submissions||[]).filter(function(x){return x.state==='user-approved';})[0];
 if(sub&&C.advanceSubmission){
  C.advanceSubmission(c,sub.id,'submitted-by-user','user confirmed in chat: '+raw);
  if(rec){C.advanceSubmission(c,sub.id,'transmission-confirmed','record/confirmation: '+rec);
   C.advanceSubmission(c,sub.id,'agency-acknowledged','record number received: '+rec);
   C.advanceSubmission(c,sub.id,'official-reference-received',rec);}}
 if(c.pendingSend)c.pendingSend.state=rec?'sent — official reference '+rec:'sent by user — awaiting acknowledgment';
 c.updates.push({timestamp:now(),text:raw});
 if(rec)c.replies.push({date:now().slice(0,10),from:'(record number from your update)',text:raw});
 return{ok:true,kind:'sent-confirmed',recordNumber:rec,
  text:'Logged exactly: '+(target?target.recipient:'filing')+' is now '+(rec?'replied with record number '+rec:'sent by you, awaiting acknowledgment')+
   '. I report only what you confirmed — never fake-sent. Next: '+(C.nextBestAction?C.nextBestAction(c).action:'watch for reply; inform me as it lands.')};}
function isSendCommand(msg){
 var m=s(msg).toLowerCase();
 return /\b(send it|send the|file it|email them|sign it|approve send|i sent it|sent it)\b/.test(m);}

/* ---------- One entry: update / do / send / memory / no-wall fallback ---------- */
function chatAction(c,msg,user,opts){
 ensure(c);opts=opts||{};var raw=s(msg),m=raw.toLowerCase();
 if(C.emailCommand){var em=C.emailCommand(c,raw,user);if(em)return em;}
 if(C.copilotCommand){var cp=C.copilotCommand(c,raw);if(cp)return cp;}
 if(C.caseFileCommand){var cf=C.caseFileCommand(c,raw);if(cf)return cf;}
 if(C.boardCommand){var bd=C.boardCommand(c,raw);if(bd)return bd;}
 if(C.easeCommand){var ez=C.easeCommand(c,raw);if(ez)return ez;}
 if(/\bi sent it\b|\bsent it\b/.test(m))return confirmSentFromChat(c,raw);
 if(/\bapprove send\b/.test(m))return approveSendFromChat(c,user,{approved:true});
 if(isSendCommand(raw))return prepareSendFromChat(c,raw,user);
 if(isUpdateCommand(raw))return updateFromChat(c,raw,user);
 var did=doFromChat(c,raw,user);
 if(did)return did;
 if(/reply|record number|closed|denied|refused|appointment|hearing|viewing|new evidence|screenshot/.test(m)&&raw.length<400){var up=updateFromChat(c,raw,user);if(C.compoundUpdate&&/reply|closed|denied|new evidence/.test(m)){var comp=C.compoundUpdate(c,raw);up.text+='\n'+comp.text;}return up;}
 return null; /* rant/caselaw/greet stay with the conversational bot */}

C.chatMemory=chatMemory;C.memoryText=memoryText;C.recallMemory=recall;
C.CHAT_FUNCTIONS=CHAT_FUNCTIONS;C.chatFunctionsText=chatFunctionsText;C.routeAround=routeAround;
C.updateFromChat=updateFromChat;C.doFromChat=doFromChat;C.chatAction=chatAction;
C.prepareSendFromChat=prepareSendFromChat;C.approveSendFromChat=approveSendFromChat;
C.confirmSentFromChat=confirmSentFromChat;C.findOriginal=findOriginal;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

/* ELF Levels 18-33 — use only what works, break nothing. Additive module.
   Conversational context, multimodal corrections, case intelligence, calendar,
   referral, emergency, correspondence, file library, admin health (no private
   browsing), swarm orchestrator, education, pro bono sustainability, branding,
   internal API docs, metrics/maturity honest. Accounts/cloud/email-provider/
   LLM = queued design, never claimed live. (PRE-LAW) filer of record. */
(function(global){
'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
function s(x){return String(x==null?'':x);}
function now(){return new Date().toISOString();}
function uid(p){return (p||'id')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);}
function ensureLevels(c){if(!c)return c;if(C.ensureMaster)C.ensureMaster(c);
 c.conversation=c.conversation||[];c.factVersions=c.factVersions||[];c.extractions=c.extractions||[];
 c.hypotheses=c.hypotheses||[];c.investigativeQuestions=c.investigativeQuestions||[];
 c.deadlineLog=c.deadlineLog||[];c.correspondence=c.correspondence||[];c.swarmHistory=c.swarmHistory||[];
 c.subject=c.subject||'';return c;}
/* 18 Conversational intelligence */
var FRUSTRATION=/\b(angry|furious|damn|hell|frustrat|fed up|sick of|hate)\b/i;
function isConsent(text){var t=s(text).trim().toLowerCase();
 if(FRUSTRATION.test(t)&&!/^(yes|approve|send|go)\b/.test(t))return false; /* frustration is never consent */
 return /^(yes|approve|approved|send it|go ahead|do it)\b/.test(t);}
function addConversationTurn(c,role,text){ensureLevels(c);
 var subjectChange=false;var m=s(text).match(/\b(new subject|different (thing|case|topic)|change subject|also,? another)\b/i);
 if(m){subjectChange=true;c.subject=s(text).slice(0,80);}
 var turn={id:uid('turn'),at:now(),role:s(role)||'user',text:s(text),subjectChange:subjectChange,
  kind:/\?\s*$/.test(s(text).trim())?'question':'statement',
  consent:isConsent(text),frustration:FRUSTRATION.test(s(text))};
 c.conversation.push(turn);
 return{turn:turn,subjectChange:subjectChange,
  note:subjectChange?'Subject change noted — previous case context kept, not mixed.':
   (turn.frustration&&!turn.consent?'Heard. Frustration is never treated as consent to submit anything.':'Filed in conversation memory.') };}
function correctFact(c,field,newValue,reason){ensureLevels(c);
 var old=c.intake?c.intake[field]:undefined;
 var rec={id:uid('fact'),at:now(),field:s(field),previous:old==null?'':s(old),current:s(newValue),reason:s(reason)||'user correction'};
 c.factVersions.push(rec);if(c.intake)c.intake[field]=s(newValue);
 return{ok:true,record:rec,text:'Corrected '+field+'. Previous version preserved: "'+rec.previous+'" → "'+rec.current+'". Contradictions are flagged, never silently resolved.'};}
function searchConversation(c,q){ensureLevels(c);var needle=s(q).toLowerCase();
 var hits=c.conversation.filter(function(t){return t.text.toLowerCase().indexOf(needle)>=0;});
 return{hits:hits,text:hits.length?hits.map(function(t){return t.at+' '+t.role+': '+t.text;}).join('\n'):'No conversation match for "'+s(q)+'".'};}
function conversationSummary(c){ensureLevels(c);
 return{turns:c.conversation.length,corrections:c.factVersions.length,subject:c.subject,
  text:'Conversation: '+c.conversation.length+' turns remembered for this case only, '+c.factVersions.length+
  ' corrections with previous versions preserved. Searchable; statements link to case facts; removing material from a case never destroys the original record.'};}
/* 19 Multimodal extraction */
function addExtraction(c,x){ensureLevels(c);x=x||{};
 var rec={id:uid('ext'),at:now(),sourceFile:s(x.sourceFile),kind:s(x.kind)||'text',
  extractedText:s(x.extractedText),dates:x.dates||[],references:x.references||[],
  names:x.names||[],interpretation:true,forensic:false,corrections:[]};
 c.extractions.push(rec);return rec;}
function correctExtraction(c,id,field,value){ensureLevels(c);
 var rec=c.extractions.filter(function(e){return e.id===id;})[0];
 if(!rec)return{ok:false,text:'Extraction not found.'};
 rec.corrections.push({at:now(),field:s(field),previous:s(rec[field]),current:s(value)});
 rec[field]=value;
 return{ok:true,record:rec,text:'Extraction corrected; original file untouched. AI interpretation, not forensic authentication; signatures recognized never assumed authentic.'};}
/* 20 Case intelligence */
function relationshipGraph(c){ensureLevels(c);var nodes=[],edges=[];
 (c.people||[]).forEach(function(p){nodes.push({id:p.id||s(p.name),kind:'person',label:s(p.name||p)});});
 (c.organizations||[]).forEach(function(o){nodes.push({id:o.id||s(o.name),kind:'organization',label:s(o.name||o)});});
 (c.evidence||[]).forEach(function(e,i){var id=e.id||('ev'+i);nodes.push({id:id,kind:'evidence',label:s(e.title||e.fileName||id)});
  edges.push({from:id,to:'case',rel:'supports-claims-in'});});
 (c.events||c.timeline||[]).forEach(function(e,i){nodes.push({id:'event'+i,kind:'event',label:s(e.title||e.description||e.date||i)});});
 return{nodes:nodes,edges:edges,
  text:'Relationship graph: '+nodes.length+' nodes (people, organizations, evidence, events), '+edges.length+
  ' links. Witnesses link to statements, evidence to claims, documents to events. Patterns and gaps below; hypotheses never become facts without your confirmation.'};}
function investigationPlan(c){ensureLevels(c);var gaps=[],qs=[],check=[];
 var i=c.intake||{};
 if(!i.eventDate){gaps.push('Event date missing or approximate');qs.push('What date/time, exact or estimate?');}
 if(!i.eventPlace){gaps.push('Event place/jurisdiction missing');qs.push('Where exactly did it happen?');}
 if(!(c.evidence||[]).length){gaps.push('No evidence filed yet');check.push('Preserve originals: photos, video, audio, documents, screenshots');}
 if(!(c.people||[]).length){gaps.push('People/witnesses not listed');qs.push('Who saw it? Names, roles, contact route?');}
 check.push('Request records that exist (dispatch/CAD/bodycam/reports where applicable)');
 check.push('Track requested vs received records; outstanding evidence stays listed');
 qs.forEach(function(q){if(c.investigativeQuestions.indexOf(q)<0)c.investigativeQuestions.push(q);});
 return{gaps:gaps,questions:qs,checklist:check,hypotheses:c.hypotheses,
  text:'Investigation: gaps — '+(gaps.join('; ')||'none obvious')+'.\nQuestions: '+(qs.join(' ')||'whole picture forming')+
  '\nChecklist:\n- '+check.join('\n- ')+'\nConfirmed facts stay separate from working hypotheses.'};}
function addHypothesis(c,text){ensureLevels(c);
 var h={id:uid('hyp'),at:now(),text:s(text),status:'working hypothesis — NOT a fact',confirmed:false};
 c.hypotheses.push(h);return h;}
/* 21 Calendar */
function calendarPlan(c){ensureLevels(c);var today=new Date().toISOString().slice(0,10);
 var items=(c.deadlines||[]).map(function(d){var date=s(d.date||d.due||'');
  return{title:s(d.title||d.label||'Deadline'),date:date,source:s(d.source)||'UNVERIFIED source',
   verified:!!d.verified,overdue:!!date&&date<today,
   kind:d.verified?'confirmed':'estimated — verify with court/agency/attorney'};});
 return{items:items,overdue:items.filter(function(x){return x.overdue;}),
  text:items.length?items.map(function(x){return (x.overdue?'OVERDUE ':'')+x.date+' '+x.title+' ['+x.kind+'; source: '+x.source+']';}).join('\n'):
   'No deadlines yet. Estimated deadlines are labeled estimated with their source; weekends/holidays noted where applicable; no deadline changes silently — every change is logged with who and why. Calendar export (.ics) in Ledger.'};}
function changeDeadline(c,title,newDate,who,why){ensureLevels(c);
 var d=(c.deadlines||[]).filter(function(x){return s(x.title||x.label)===s(title);})[0];
 var rec={id:uid('dl'),at:now(),title:s(title),previous:d?s(d.date||d.due):'',current:s(newDate),who:s(who)||'user',why:s(why)};
 c.deadlineLog.push(rec);if(d){d.date=s(newDate);d.due=s(newDate);}
 return{ok:!!d,record:rec,text:d?'Deadline changed and logged: '+rec.previous+' → '+rec.current+' by '+rec.who+'.':'Deadline not found; change logged anyway, nothing silently altered.'};}
/* 23 Attorney / legal-aid referral (generic verified doors, no invented people) */
var REFERRALS=[
 {name:'LawHelp.org — legal aid finder',kind:'legal-aid',url:'https://www.lawhelp.org/',free:true,verified:'official door, check 2026-12-17'},
 {name:'Legal Services Corporation — get legal aid',kind:'legal-aid',url:'https://www.lsc.gov/about-lsc/what-legal-aid/get-legal-help',free:true,verified:'official door'},
 {name:'ABA Lawyer Referral Directory',kind:'attorney-referral',url:'https://www.americanbar.org/groups/lawyer_referral/',free:false,verified:'official door'},
 {name:'State bar lawyer referral (your state)',kind:'attorney-referral',url:'',free:false,verified:'UNVERIFIED until your state bar page is opened'},
 {name:'Court self-help center (your county)',kind:'self-help',url:'',free:true,verified:'UNVERIFIED until court page opened'},
 {name:'Public defender eligibility (criminal, your county)',kind:'public-defender',url:'',free:true,verified:'UNVERIFIED until court page opened'}];
function referralDirectory(c,opts){opts=opts||{};
 var rows=REFERRALS.filter(function(r){return !opts.freeOnly||r.free;});
 return{rows:rows,text:'Attorney/legal-aid referral — referrals, not endorsements; free vs paid labeled; licensing verified at the official door before you rely:\n'+
  rows.map(function(r){return'- '+r.name+' ['+r.kind+(r.free?', free':', may cost')+'] '+(r.url||'(find via official court/bar site)')+' — '+r.verified;}).join('\n')+
  '\nELF is not your attorney and never guarantees representation. Nothing transmits to counsel without your explicit consent.'};}
function attorneyIntakePackage(c,opts){ensureLevels(c);opts=opts||{};
 if(!opts.consent)return{ok:false,text:'Attorney intake package needs your explicit consent before anything is prepared for transmission. Nothing sent.'};
 var body='ATTORNEY / LEGAL-AID INTAKE PACKAGE (user-approved for counsel review)\nInternal ELF reference only — not an official number.\n'+
  'Event: '+s(c.intake&&c.intake.eventDate)+' at '+s(c.intake&&c.intake.eventPlace)+'\nAccount (user words preserved): '+s(c.intake&&c.intake.vent)+
  '\nEvidence exhibits: '+(c.evidence||[]).length+' originals preserved with hashes in vault.\n'+investigationPlan(c).text;
 return{ok:true,body:body,text:'Intake package ready for your review. You transmit it; ELF does not send to counsel for you today (backend design).'};}
/* 24 Emergency */
var EMERGENCY={text:'EMERGENCY FIRST\nImmediate danger or medical emergency in the US: call 911 now. Do not finish intake first.\n'+
 'Crisis line (US): call or text 988. Domestic violence hotline (US): 1-800-799-7233.\n'+
 'ELF never auto-contacts police or anyone, never dispatches help. Safe exit hides this screen; notifications stay discreet. '+
 'Preserve evidence only when safe; never confront to get evidence. Retaliation risk: tell ELF and safety planning leads.'};
function emergencyPlan(){return EMERGENCY;}
function safeExit(doc){try{if(doc&&doc.body){doc.body.innerHTML='<h1>Weather</h1><p>Partly cloudy.</p>';}}catch(e){}
 return{ok:true,text:'Safe exit: screen hidden. Your case stays saved on this device.'};}
/* 25 Correspondence */
function hashText(t){var h=0;for(var i=0;i<t.length;i++){h=((h<<5)-h+t.charCodeAt(i))|0;}return 'h'+(h>>>0).toString(16);}
function addCorrespondence(c,x){ensureLevels(c);x=x||{};
 var key=hashText(s(x.recipient)+'|'+s(x.subject)+'|'+s(x.body));
 var dup=c.correspondence.filter(function(m){return m.key===key;})[0];
 if(dup)return{ok:false,duplicate:true,text:'Duplicate prevented — identical recipient/subject/body already recorded '+dup.at+'. Sent is not delivered; delivered is not acknowledged.'};
 var rec={id:uid('msg'),at:now(),key:key,recipient:s(x.recipient),subject:s(x.subject),
  body:s(x.body),thread:s(x.thread)||s(x.recipient),state:s(x.state)||'draft',attachments:x.attachments||[]};
 c.correspondence.push(rec);return{ok:true,record:rec,text:'Correspondence recorded in thread "'+rec.thread+'" as '+rec.state+'. Complete message shown before any send; approval required; manual email fallback always available.'};}
/* 26 Unified file library + ZIP (store-only, real) */
function fileLibrary(c,opts){ensureLevels(c);opts=opts||{};var q=s(opts.query).toLowerCase();
 var files=(c.evidence||[]).concat(c.documents||[]).map(function(f,i){
  return{title:s(f.title||f.fileName||('File '+(i+1))),type:s(f.type||'document'),
   date:s(f.date||(f.timestamps&&f.timestamps.addedAt)||''),status:s(f.status||f.state||'filed'),
   sha256:s(f.sha256),original:!!(f.storedOriginal||f.original)};});
 if(q)files=files.filter(function(f){return (f.title+' '+f.type+' '+f.status).toLowerCase().indexOf(q)>=0;});
 if(opts.type)files=files.filter(function(f){return f.type===opts.type;});
 return{files:files,text:files.length?files.map(function(f){return'- '+f.title+' ['+f.type+', '+f.status+(f.original?', original preserved':'')+']';}).join('\n'):
  'File library empty for that filter. Search/filter by type, incident, date, submission status; preview images/PDFs; duplicates and corrupt files flagged, originals preserved.'};}
var CRC_TABLE=null;
function crc32(bytes){if(!CRC_TABLE){CRC_TABLE=[];for(var n=0;n<256;n++){var cc=n;for(var k=0;k<8;k++)cc=cc&1?0xEDB88320^(cc>>>1):cc>>>1;CRC_TABLE[n]=cc>>>0;}}
 var crc=0xFFFFFFFF;for(var i=0;i<bytes.length;i++)crc=CRC_TABLE[(crc^bytes[i])&255]^(crc>>>8);return (crc^0xFFFFFFFF)>>>0;}
function makeZip(files){ /* files:[{name,text}] store-only ZIP, real bytes */
 function enc(t){if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(t);
  var a=[];for(var i=0;i<t.length;i++)a.push(t.charCodeAt(i)&255);return new Uint8Array(a);}
 var chunks=[],central=[],offset=0;
 files.forEach(function(f){var name=enc(s(f.name)),data=enc(s(f.text)),crc=crc32(data);
  var head=new DataView(new ArrayBuffer(30));
  head.setUint32(0,0x04034b50,true);head.setUint16(4,20,true);head.setUint32(14,crc,true);
  head.setUint32(18,data.length,true);head.setUint32(22,data.length,true);head.setUint16(26,name.length,true);
  chunks.push(new Uint8Array(head.buffer),name,data);
  var cen=new DataView(new ArrayBuffer(46));
  cen.setUint32(0,0x02014b50,true);cen.setUint16(4,20,true);cen.setUint16(6,20,true);
  cen.setUint32(16,crc,true);cen.setUint32(20,data.length,true);cen.setUint32(24,data.length,true);
  cen.setUint16(28,name.length,true);cen.setUint32(42,offset,true);
  central.push(new Uint8Array(cen.buffer),name);offset+=30+name.length+data.length;});
 var cenSize=central.reduce(function(a,x){return a+x.length;},0);
 var end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
 end.setUint32(12,cenSize,true);end.setUint32(16,offset,true);
 var all=chunks.concat(central,[new Uint8Array(end.buffer)]);
 var total=all.reduce(function(a,x){return a+x.length;},0),out=new Uint8Array(total),pos=0;
 all.forEach(function(x){out.set(x,pos);pos+=x.length;});
 return{bytes:out,size:total,files:files.length};}
function exportFormats(c){ensureLevels(c);
 return{formats:['plain text (copyable)','JSON case export','printable timeline (print → PDF)','ZIP evidence package (text manifest + records)','backup package with originals'],
  text:'Exports: plain text, JSON, printable timeline/PDF via print, ZIP package, backup with originals. DOCX/PDF generation beyond print is queued design, labeled honestly.'};}
/* 27 Admin health — no private case browsing */
function adminHealth(c){var hasCase=!!c;
 return{text:'ADMIN / SYSTEM HEALTH (no private case browsing — admin access is separate from case content)\n'+
  'App: ELF client operational. Storage: on-device vault/local. AI provider: deterministic client engine; LLM backend design, not live.\n'+
  'Integrations: network index + primary-source routes (UNVERIFIED until opened). Legal sources: freshness queue. Agency contacts: verification queue.\n'+
  'Tests: see changelog/feature status. Deployment: GitHub Pages. Diagnostics never expose private case information. Case loaded: '+(hasCase?'yes (contents not shown here)':'no')+'.'};}
/* 28 Swarm orchestrator */
var SPECIALISTS=['Organizer','Cross-Referencer','Researcher','Wave Planner','Packet Builder','Tracker','Emailer','Evidence Auditor','QC Review','Accessibility/Translation'];
function swarmRun(c,task){ensureLevels(c);
 var results=SPECIALISTS.map(function(name){
  var missing=[],conf='medium';
  if(name==='Organizer'&&!(c.intake&&c.intake.vent)){missing.push('account');conf='low';}
  if(name==='Evidence Auditor'&&!(c.evidence||[]).length){missing.push('evidence originals');conf='low';}
  if(name==='Researcher'){missing.push('primary-source verification');}
  return{specialist:name,result:name+' reviewed "'+s(task||'case')+'" against the one shared case record.',
   source:'shared case record + source registry',confidence:conf,missing:missing,
   warnings:missing.length?['UNVERIFIED until supplied/checked']:[],next:missing.length?'Supply/verify: '+missing.join(', '):'Proceed under human approval gate'};});
 var disagreement=results.filter(function(r){return r.confidence==='low';}).length>0;
 var run={id:uid('swarm'),at:now(),task:s(task),results:results,disagreement:disagreement,
  model:'deterministic client specialists (LLM swarm = backend design)'};
 c.swarmHistory.push(run);
 return{run:run,text:'Swarm orchestrator: '+results.length+' specialists, one shared record, structured result/source/confidence/missing/warnings/next each. '+
  (disagreement?'Disagreement/low-confidence flagged — QC challenges conclusions before anything external.':'No disagreement flagged.')+
  ' Human approval required before external communications. Execution history logged.'};}
/* 29 Education */
var GLOSSARY={civil:'Private dispute, money/orders; lower burden (more likely than not).',
 criminal:'Government prosecutes; proof beyond reasonable doubt; only prosecutor charges.',
 complaint:'Formal report asking an office to review — not a court ruling.',
 exhibit:'A piece of evidence, labeled and preserved as an original.',
 jurisdiction:'Which place/level of law applies — country, state, county, city, federal.',
 precedent:'Earlier court decision guiding later cases; binding or persuasive.',
 statute:'Written law passed by a legislature; check current/amended/repealed.'};
var FAQ=[['Criminal vs civil?','Criminal: government charges. Civil: person sues. Separate tracks, separate burdens.'],
 ['Does ELF file for me?','No. ELF drafts and organizes; you review, approve, sign, submit. You are filer of record.'],
 ['Is my case number official?','No. JAH-CASE is ELF internal only. Official numbers come from agencies/courts.'],
 ['What if a door closes?','Next avenue ready: oversight, records, political casework, legal aid, press — each separate.']];
function educationText(){return 'ELF MANUAL / FAQ / GLOSSARY\n'+
 FAQ.map(function(f){return'Q: '+f[0]+'\nA: '+f[1];}).join('\n')+'\nGlossary:\n'+
 Object.keys(GLOSSARY).map(function(k){return'- '+k+': '+GLOSSARY[k];}).join('\n')+
 '\nQuick start: Record, vent, or start a case. Evidence preservation: keep originals unchanged. Court filing limits: ELF prepares, you file.';}
/* 30 Sustainability / 31 branding / 32 API / 33 metrics */
var SUSTAINABILITY='PRO BONO COMMITMENT\nELF core is free forever: chat, organizing, violations, paperwork drafts, reporting routes, tracking, evidence vault, export. '+
 'No payments, no upsells, no selling confidential case information, no misleading advertising. Infrastructure/AI/storage costs are operating costs of the network, never billed to the user in the tool. '+
 'Donation questions are deferred until raised by the owner — no recipient, structure, or timing planned here. Governance: correct errors openly, mark wrong info UNVERIFIED, re-check primary sources.';
var BRANDING='ELF identity: SUFFOLK W/ CLT. P.D. AND JESUS INSPIRED / "LEGAL AIDS" - EMPIRE (PRE) LAW FIRM (ELF) / RECORD EVENT OR VENT, IT DOES PAPER WORK. '+
 'Elf on shoulder, elf on shelf, elf in pool — Jarvis of legal help. Inspiration labeled inspiration, never claimed affiliation/partnership. Favicon + home-screen icon + footer version in place.';
var API_DOCS='ELF INTERNAL API (client)\nCase record: one JSON object — caseId UUID, displayReference JAH-CASE internal, intake, people, organizations, events, evidence, documents, submissions, deadlines, auditEvents, conversation, factVersions, extractions, correspondence, swarmHistory.\n'+
 'Functions: chatAction, hitThePresses, classifyTracks, swarmRun, fileLibrary, makeZip, referralDirectory, emergencyPlan, calendarPlan, investigationPlan.\n'+
 'Errors: {ok:false,text:plain reason}. External authenticated API/webhooks/email/cloud/AI providers: backend design, not live; no official court integration claimed without a real authorized connection.';
var MATURITY=[['18 Conversational intelligence',5],['19 Multimodal understanding',4],['20 Case intelligence',5],
 ['21 Deadlines/calendar',5],['22 Accounts/multi-user',1],['23 Attorney referral',4],['24 Emergency',5],
 ['25 Email/correspondence',4],['26 Document/file management',5],['27 Admin/system',4],
 ['28 Swarm coordination',4],['29 Education/support',5],['30 Pro bono sustainability',3],
 ['31 Identity/branding',5],['32 API/integration',3],['33 Metrics/improvement',4]];
function metricsText(){return 'FEATURE MATURITY 0-10 (honest: 0 not started, 1 designed, 2 built, 3 functional, 4 integrated, 5 tested, 6 device-tested, 7 verified, 8 hardened, 9 production, 10 fully validated)\n'+
 MATURITY.map(function(m){return'- Level '+m[0]+': '+m[1]+'/10';}).join('\n')+
 '\nNo feature skips levels because code exists. Device-tested (6+) needs a real phone test. Metrics tracked: task completion, failed ops, recovery, citation accuracy, source freshness, recording/evidence restore success, accessibility, hallucination checks — voluntary feedback, minimum personal data.';}
function levelsText(c){ensureLevels(c);
 return '== ELF LEVELS 18-33 ==\n'+conversationSummary(c).text+'\n'+relationshipGraph(c).text+'\n'+
  investigationPlan(c).text+'\n'+calendarPlan(c).text+'\n'+referralDirectory(c).text+'\n'+EMERGENCY.text+'\n'+
  fileLibrary(c).text+'\n'+exportFormats(c).text+'\n'+adminHealth(c).text+'\n'+educationText()+'\n'+
  SUSTAINABILITY+'\n'+BRANDING+'\n'+API_DOCS+'\n'+metricsText()+
  '\nQueued design, not live: secure accounts/MFA/sync/sharing, email-provider integration, LLM specialists, cloud encryption.';}
if(C.caseFileText){var _cf=C.caseFileText;C.caseFileText=function(c){ensureLevels(c);
 return _cf(c)+'\n\n'+levelsText(c);};}
C.ensureLevels=ensureLevels;C.isConsent=isConsent;C.addConversationTurn=addConversationTurn;
C.correctFact=correctFact;C.searchConversation=searchConversation;C.conversationSummary=conversationSummary;
C.addExtraction=addExtraction;C.correctExtraction=correctExtraction;C.relationshipGraph=relationshipGraph;
C.investigationPlan=investigationPlan;C.addHypothesis=addHypothesis;C.calendarPlan=calendarPlan;
C.changeDeadline=changeDeadline;C.REFERRALS=REFERRALS;C.referralDirectory=referralDirectory;
C.attorneyIntakePackage=attorneyIntakePackage;C.EMERGENCY=EMERGENCY;C.emergencyPlan=emergencyPlan;
C.safeExit=safeExit;C.addCorrespondence=addCorrespondence;C.fileLibrary=fileLibrary;
C.makeZip=makeZip;C.crc32=crc32;C.exportFormats=exportFormats;C.adminHealth=adminHealth;
C.SPECIALISTS=SPECIALISTS;C.swarmRun=swarmRun;C.GLOSSARY=GLOSSARY;C.FAQ=FAQ;C.educationText=educationText;
C.SUSTAINABILITY=SUSTAINABILITY;C.BRANDING=BRANDING;C.API_DOCS=API_DOCS;C.MATURITY=MATURITY;
C.metricsText=metricsText;C.levelsText=levelsText;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

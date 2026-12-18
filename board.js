/* ELF board: reply tracking, deadline clocks, evidence completeness,
   channel status board, export packet, verified pointers, offline/queued.
   Client-side only. Nothing sends. Anonymized examples only. */
(function(global){'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
function s(x){return String(x==null?'':x);}
function ensure(c){c=c||{};c.intake=c.intake||{};c.evidence=c.evidence||[];c.ledger=c.ledger||[];c.replies=c.replies||[];c.deadlines=c.deadlines||[];c.witnesses=c.witnesses||c.people||[];c.updates=c.updates||[];return c;}
function daysUntil(due,now){var d=Date.parse(s(due).slice(0,10)+'T00:00:00Z');var n=now?Date.parse(String(now).slice(0,10)+'T00:00:00Z'):Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z');if(isNaN(d)||isNaN(n))return null;return Math.round((d-n)/86400000);}

function replyTracking(c){ensure(c);
 var sent=c.ledger.filter(function(r){return /sent|filed|submitted|acknowledged/i.test(s(r.state));});
 var replied=c.ledger.filter(function(r){return /repl|closed|decision|disposition/i.test(s(r.state))||r.recordNumber;});
 var waiting=sent.filter(function(r){return replied.indexOf(r)<0;});
 var lines=['REPLY TRACKING — '+c.replies.length+' replies logged, '+waiting.length+' waiting, '+replied.length+' with record/reply'];
 c.replies.forEach(function(r,i){lines.push((i+1)+'. '+(r.date||'no date')+' — '+(r.from||'unknown sender')+': '+s(r.text).slice(0,160));});
 if(waiting.length){lines.push('Waiting on:');waiting.forEach(function(r){lines.push('- '+(r.recipient||r.channel||'channel')+' ['+(r.state||'sent')+']'+(r.sentAt?' since '+r.sentAt:''));});}
 lines.push('Rule: paste any reply exactly; ELF logs date/sender/record number, never invents a reply. Silence past a clock is a fact to draft on, not auto-send.');
 return{replies:c.replies.length,waiting:waiting.length,replied:replied.length,text:lines.join('\n')};}

function deadlineClocks(c,now){ensure(c);
 var rows=c.deadlines.map(function(d){return{title:d.title||'deadline',due:d.due,days:daysUntil(d.due,now),source:d.source||'UNVERIFIED source'};})
  .sort(function(a,b){return (a.days===null?9999:a.days)-(b.days===null?9999:b.days);});
 var lines=['DEADLINE CLOCKS — '+rows.length+' set'];
 if(!rows.length)lines.push('None set. Say: deadline viewing follow-up 2026-01-09');
 rows.forEach(function(r){lines.push('- '+r.title+' due '+r.due+(r.days===null?'':r.days<0?' ('+(-r.days)+' days PAST — route around, draft only)':r.days===0?' (TODAY)':r.days<=7?' ('+r.days+' days left — SOON)':' ('+r.days+' days left)')+' ['+r.source+']');});
 lines.push('Every clock needs a source: statute, agency letter, or your own follow-up date labeled yours.');
 return{rows:rows,overdue:rows.filter(function(r){return r.days!==null&&r.days<0;}).length,text:lines.join('\n')};}

function evidenceCompleteness(c){ensure(c);
 var ev=c.evidence,blob=ev.map(function(e){return s(e.kind)+' '+s(e.type)+' '+s(e.title)+' '+s(e.description||e.desc);}).join(' ').toLowerCase();
 var items=[];
 function add(ok,label,how){items.push({done:!!ok,label:label,how:how});}
 add(ev.length,'Originals saved','Add texts/photos/video/audio; originals preserved unchanged');
 add(ev.some(function(e){return e.sha256;}),'SHA-256 fingerprints','ELF hashes files you add');
 add(/text|screenshot|message/.test(blob),'Text/message proof','Screenshot thread with dates visible');
 add(/photo|image|damage/.test(blob),'Photo proof','Damage/scene photos, originals');
 add(/video|bodycam|body camera/.test(blob),'Video proof / viewing tracked','Your video, or viewing request + incidents logged');
 add(/audio|recording/.test(blob),'Audio proof','Recording where lawful; transcript helps');
 add(ev.some(function(e){return e.description||e.desc;}),'Descriptions in your words','What each exhibit shows/proves');
 add(c.witnesses.length||c.intake.people,'Witness list','Names + one line each heard/saw');
 add(/notice|lease|letter/.test(blob)||c.intake.notice,'Notice proof','Written notice/lease clause thread');
 var done=items.filter(function(i){return i.done;}).length;
 return{score:done,total:items.length,items:items,
  text:'EVIDENCE COMPLETENESS — '+done+'/'+items.length+'\n'+items.map(function(i){return (i.done?'[x] ':'[ ] ')+i.label+(i.done?'':' — '+i.how);}).join('\n')+'\nFull Evidence Rule: event claims carry allowed evidence itself, exact approval per send.'};}

function channelBoard(c){ensure(c);
 var states=['draft','approved','sent','replied','closed','hold'];
 var counts={};states.forEach(function(x){counts[x]=0;});
 c.ledger.forEach(function(r){var st=s(r.state).toLowerCase();
  if(/hold/.test(st)||c.waveHold)counts.hold++;
  else if(/closed|decision|disposition/.test(st))counts.closed++;
  else if(/repl|acknowledged/.test(st)||r.recordNumber)counts.replied++;
  else if(/sent|filed|submitted/.test(st))counts.sent++;
  else if(/approved/.test(st))counts.approved++;
  else counts.draft++;});
 var lines=['CHANNEL STATUS BOARD — '+(c.waveHold?'HOLD ON: nothing sends':'hold off, exact approval still required per send')];
 states.forEach(function(x){lines.push('- '+x+': '+counts[x]);});
 c.ledger.forEach(function(r){lines.push('  * '+(r.recipient||r.channel||'channel')+' ['+(r.state||'draft')+']'+(r.recordNumber?' record '+r.recordNumber:''));});
 lines.push('Flood guard: max 5 sends per wave, no repeat without new evidence/reply/passed clock, press consent-gated.');
 return{counts:counts,text:lines.join('\n')};}

function verifiedPointers(){var rows=[
 {name:'FBI tips (federal)',url:'https://tips.fbi.gov/',label:'official domain, checked 2026-12-17'},
 {name:'U.S. DOJ Civil Rights',url:'https://civilrights.justice.gov/',label:'official domain, checked 2026-12-17'},
 {name:'Your state Attorney General / DOJ',url:'',label:'UNVERIFIED local office — confirm on official state site before sending'},
 {name:'Agency Internal Affairs / Professional Standards',url:'',label:'UNVERIFIED local inbox — confirm on official agency site; never invented here'},
 {name:'Public records / body-camera disclosure office',url:'',label:'UNVERIFIED local route — statute + agency policy control; confirm officially'},
 {name:'Legal aid / bar lawyer referral',url:'',label:'UNVERIFIED local intake — charitable parallel track, confirm officially'}];
 return{rows:rows,text:'VERIFIED CONTACT / LAW POINTERS\n'+rows.map(function(r){return '- '+r.name+(r.url?' '+r.url:'')+' ['+r.label+']';}).join('\n')+'\nLaw summaries are pointers, not statute text. ELF never invents a contact, inbox, or record number.'};}

function exportPacket(c,opts){ensure(c);opts=opts||{};
 var title=opts.attorney?'ATTORNEY-REVIEW PACKET (prep only, not sent)':'ELF EXPORT PACKET (not sent)';
 var lines=[title,'Prepared: '+new Date().toISOString().slice(0,10),'Filer of record: user. ELF is pre-law help, not a lawyer, no representation.','',
 'WHAT HAPPENED (user words)',s(c.intake.vent)||'(not yet recorded)','',
 'EVENT / PLACE / WANTED',(c.intake.eventDate||'date?')+' · '+(c.intake.location||c.intake.city||'place?')+' · '+(s(c.intake.outcome)||'outcome?'),'',
 evidenceCompleteness(c).text,'',channelBoard(c).text,'',replyTracking(c).text,'',deadlineClocks(c,opts.now).text,'',
 'EVIDENCE INDEX'];
 c.evidence.forEach(function(e,i){lines.push((i+1)+'. '+(e.title||e.kind||'exhibit')+' — '+(e.description||e.desc||'no description')+(e.sha256?' sha256:'+s(e.sha256).slice(0,16)+'…':''));});
 if(!c.evidence.length)lines.push('(none saved yet)');
 lines.push('','QUESTIONS FOR REVIEWER','1. Which violations fit, by level and place?','2. Which channel next, and what clock controls?','3. What evidence gap matters most?','',
 'Approval gate: exact packet/documents/photos approved one by one before any send. Press separate, consent-gated.');
 var txt=lines.join('\n');
 var esc=txt.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 var html='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>'+title+'</title><style>body{font-family:serif;max-width:7.5in;margin:1in auto;line-height:1.5}pre{white-space:pre-wrap;font:inherit}@media print{body{margin:.6in}}</style></head><body><pre>'+esc+'</pre><p>Print this page to PDF. Plain-text copy ships alongside, same packet.</p></body></html>';
 return{text:txt,html:html,txtName:'elf-packet.txt',htmlName:'elf-packet-print-to-pdf.html'};}

var QUEUED=[{name:'Cloud accounts/auth/MFA',state:'queued honest — interface: passwordless sign-in, per-user isolation'},
 {name:'Encryption at rest + cloud sync/sharing',state:'queued honest — interface: encrypted case vault, export/import now'},
 {name:'Backend email sending',state:'queued honest — interface: exact-approval send log; today user sends, ELF drafts/tracks'},
 {name:'Cloud LLM/multimodal brain (Apex design)',state:'queued honest — interface: chat routes to backend when deployed; today client-side + labeled'},
 {name:'Verified law/contact harvest',state:'queued honest — pointers labeled verified/UNVERIFIED, never invented'},
 {name:'Attorney review / NC registration review',state:'queued honest — attorney packet prep ready for counsel screening'}];
function offlineQueued(){return{queued:QUEUED,text:'OFFLINE + QUEUED HONEST\nOffline: ELF shell cached by service worker (elf-v25); chat/board/export work on device; online-only routes labeled.\n'+QUEUED.map(function(q){return '- '+q.name+': '+q.state;}).join('\n')};}

function boardCommand(c,raw){ensure(c);var m=s(raw).toLowerCase().trim();
 if(/^(board|status board|channel board|channels)$/.test(m))return{ok:true,kind:'board',text:channelBoard(c).text+'\n\n'+replyTracking(c).text};
 if(/^(replies|reply tracking|waiting)$/.test(m))return{ok:true,kind:'board-replies',text:replyTracking(c).text};
 if(/^(deadlines|clocks|deadline clocks)$/.test(m))return{ok:true,kind:'board-deadlines',text:deadlineClocks(c).text};
 if(/^(evidence score|evidence completeness|completeness)$/.test(m))return{ok:true,kind:'board-evidence',text:evidenceCompleteness(c).text};
 if(/^(export packet|packet export)$/.test(m)){var p=exportPacket(c);return{ok:true,kind:'board-export',text:p.text,download:{name:p.txtName,text:p.text},download2:{name:p.htmlName,text:p.html}};}
 if(/^(attorney packet|attorney review packet)$/.test(m)){var a=exportPacket(c,{attorney:true});return{ok:true,kind:'board-attorney',text:a.text,download:{name:'elf-attorney-packet.txt',text:a.text},download2:{name:a.htmlName,text:a.html}};}
 if(/^(pointers|verified contacts|contacts board)$/.test(m))return{ok:true,kind:'board-pointers',text:verifiedPointers().text};
 if(/^(offline|queued|what is queued)$/.test(m))return{ok:true,kind:'board-offline',text:offlineQueued().text};
 return null;}

C.replyTracking=replyTracking;C.deadlineClocks=deadlineClocks;C.evidenceCompleteness=evidenceCompleteness;
C.channelBoard=channelBoard;C.verifiedPointers=verifiedPointers;C.exportPacket=exportPacket;
C.offlineQueued=offlineQueued;C.boardCommand=boardCommand;C.QUEUED_INTERFACES=QUEUED;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

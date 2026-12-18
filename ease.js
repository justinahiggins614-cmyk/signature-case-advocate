/* ELF ease + new ideas: plain words, one tap, today, missing checklist.
   Client-side only. Nothing sends. Anonymized examples only. */
(function(global){'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
function s(x){return String(x==null?'':x);}
function ensure(c){c=c||{};c.intake=c.intake||{};c.evidence=c.evidence||[];c.ledger=c.ledger||[];c.replies=c.replies||[];c.deadlines=c.deadlines||[];c.witnesses=c.witnesses||c.people||[];return c;}
function daysUntil(due,now){var d=Date.parse(due+'T00:00:00Z');var n=now?Date.parse(String(now).slice(0,10)+'T00:00:00Z'):Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z');if(isNaN(d)||isNaN(n))return null;return Math.round((d-n)/86400000);}
function deadlineLines(c,now){ensure(c);return c.deadlines.slice().sort(function(a,b){return s(a.due).localeCompare(s(b.due));}).map(function(d){var n=daysUntil(d.due,now);return '- '+d.title+' due '+d.due+(n===null?'':n<0?' ('+(-n)+' days PAST — ask ELF route around)':n===0?' (TODAY)':' ('+n+' days left)')+' ['+(d.source||'UNVERIFIED source')+']';});}
function missingChecklist(c){ensure(c);var items=[];
 function add(ok,label,how){items.push({done:!!ok,label:label,how:how});}
 add(c.intake.vent,'What happened, in your words','Rant it here, messy is fine');
 add(c.intake.eventDate,'Event date/time','Say: event 2026-01-02 about 9pm');
 add(c.intake.location||c.intake.address||c.intake.city,'Place / jurisdiction','Say city + state; address only if you choose');
 add(c.evidence.length,'Evidence originals saved','Add texts, photos, video, audio — originals preserved');
 add(c.evidence.some(function(e){return e.sha256;}),'Evidence fingerprint (SHA-256)','ELF hashes files you add');
 add(c.witnesses.length||c.intake.people,'Witness names','Say: add witness Name — what they heard/saw');
 add(c.intake.outcome,'What you want to happen','Say: I want …');
 add(c.ledger.length,'At least one filing tracked','Say: where do I report?');
 add(c.ledger.some(function(r){return r.recordNumber;}),'Record number logged','Paste any reply; ELF pulls the number');
 add(c.deadlines.length,'Next clock / deadline set','Say: deadline viewing follow-up 2026-01-09');
 var missing=items.filter(function(i){return !i.done;});
 return{items:items,missing:missing,score:items.length-missing.length,total:items.length,
  text:'MISSING CHECKLIST — '+ (items.length-missing.length)+'/'+items.length+' done\n'+items.map(function(i){return (i.done?'[x] ':'[ ] ')+i.label+(i.done?'':' — '+i.how);}).join('\n')+'\nOne tap next: '+(missing.length?missing[0].how:'Say layers for progress + plan')}; }
function newIdeas(c){ensure(c);var t=(s(c.intake.vent)+' '+s(c.intake.outcome)).toLowerCase();var ideas=[];
 function idea(title,why,first){ideas.push({title:title,why:why,first:first});}
 idea('Reply-gap table','Every unanswered question in one page beats ten emails','Paste a reply; ELF lists answered vs ignored');
 idea('Witness one-liners','Short signed lines are easier than forms','Each witness: name, date, one sentence they heard/saw');
 idea('Clock ladder','Silence past a date becomes its own fact','Set follow-up clocks; ELF drafts only, you approve');
 idea('Evidence cover sheet','Reviewer sees strongest proof first','Core text/damage/witness page before full packet');
 idea('Charitable parallel track','Free help screening while agency track runs','Legal aid / victim advocate / bar pro bono intake');
 idea('Records audit','Missing/muted video is a separate question','Ask timestamps watched, retention, retrieval log');
 if(/officer|police|badge/.test(t))idea('Badge/name cross-check','Wrong ID in review undermines review','Compare every name/badge per call, in writing');
 if(/rent|landlord|tenant|guest|trespass/.test(t))idea('Notice packet','Written notice + revocation is core proof','Lease clause photo + notice thread + guest rule');
 if(/press|public|news/.test(t))idea('Press hold packet','Ready but gated until exact approval','Approve packet/documents/photos one by one');
 idea('Attorney handoff one-pager','Counsel screens faster with clean index','Timeline, record numbers, deadlines, exhibits');
 idea('Calm words card','Exact short lines for live encounters','Say: calm words — ELF gives say-it lines');
 return{ideas:ideas,text:'NEW IDEAS ELF CAN DO NEXT (pick one, nothing sends)\n'+ideas.map(function(i,n){return (n+1)+'. '+i.title+' — '+i.why+'\n   First step: '+i.first;}).join('\n')+'\nOne tap: Say a number, or say today / checklist / layers.'};}
function todayCard(c,now){ensure(c);var chk=missingChecklist(c),dl=deadlineLines(c,now);
 var sent=c.ledger.filter(function(r){return['sent','replied','closed'].indexOf(r.state)>-1;}).length;
 return{text:'TODAY — plain and short\nHold: '+(c.waveHold?'ON, no sends. Waiting is a step.':'off, exact approval still required per send.')+
  '\nFiled/tracked: '+sent+' sent-or-replied of '+c.ledger.length+' ledger rows · Replies: '+c.replies.length+' · Evidence: '+c.evidence.length+
  '\nChecklist: '+chk.score+'/'+chk.total+(chk.missing.length?' · Next missing: '+chk.missing[0].label:' · Complete')+
  '\nClocks:\n'+(dl.length?dl.join('\n'):'- none set. Say: deadline follow-up YYYY-MM-DD')+
  '\nOne tap next: '+(c.waveHold?'Keep hold and add evidence/witness names':chk.missing.length?chk.missing[0].how:'Say next wave to review exact draft')+
  '\nCommands: today · ideas · checklist · layers · hold · calm words'};}
var GLOSSARY={sustained:'proved enough under agency rules','not sustained':'not proved enough either way',exonerated:'happened but agency says allowed',unfounded:'agency says did not happen',disposition:'final written decision',preservation:'keep video/records, do not delete',trespass:'staying/entering after notice not to',probable:'enough facts to act/investigate',declination:'prosecutor/federal office will not charge; other tracks may live'};
function simplify(text){var t=s(text);var hits=Object.keys(GLOSSARY).filter(function(k){return t.toLowerCase().indexOf(k)>-1;});
 return{text:'PLAIN WORDS\n'+(hits.length?hits.map(function(k){return k+' = '+GLOSSARY[k];}).join('\n'):'No hard words spotted. Paste the reply/letter and I translate line by line.')+'\nRule: a closed door closes one track only. Ask: what is still open?'};}
function parseReply(text){var t=s(text);var rec=(t.match(/\b(?:record|complaint|case|request|incident)\s*(?:number|no\.?|#)?\s*[:#]?\s*([A-Z]{2,}[- ]?\d[\w-]*|\d{4,}[\w-]*)/i)||[])[1]||'';
 var dates=t.match(/\b20\d{2}-\d{2}-\d{2}\b/g)||[];
 var closed=/closed|declin|denied|not sustained|exonerated|unfounded/i.test(t);
 return{recordNumber:rec,dates:dates,closedSignal:closed,
  text:'REPLY READ — plain\nRecord number: '+(rec||'none found')+'\nDates found: '+(dates.join(', ')||'none')+'\nSounds closed/denied: '+(closed?'yes — other layers may still be open':'no')+'\nNext: ELF drafts complaint-of-complaint gaps only; nothing sends without exact approval. Say layers.'};}
function calmWords(){return{text:'CALM WORDS — say short, record if lawful\n"I am the owner/resident. This person is not welcome. Please note my trespass notice."\n"Please give your name and badge number for my records."\n"I do not consent to searches. Am I free to leave?"\n"Please preserve all bodycam, CAD, and 911 records from tonight."\nSafety first. Do not argue law on scene; write names, times, exact words after.'};}
function easeCommand(c,msg){ensure(c);var m=s(msg).trim().toLowerCase();
 if(/^(ideas|new ideas|what else|more ideas)$/.test(m))return{kind:'ease-ideas',text:newIdeas(c).text};
 if(/^(today|daily card|where stand|status plain)$/.test(m))return{kind:'ease-today',text:todayCard(c).text};
 if(/^(checklist|missing|what missing|what do you need)$/.test(m))return{kind:'ease-checklist',text:missingChecklist(c).text};
 if(/^(calm words|what do i say|say it)$/.test(m))return{kind:'ease-calm',text:calmWords().text};
 if(/^simplify\b/.test(m))return{kind:'ease-simplify',text:simplify(msg).text};
 if(/^read reply\b/.test(m))return{kind:'ease-reply',text:parseReply(msg).text};
 if(/^(stuck|help me|i don'?t know)$/.test(m))return{kind:'ease-today',text:'Not stuck. One step only:\n'+todayCard(c).text};
 return null;}
C.newIdeas=newIdeas;C.todayCard=todayCard;C.missingChecklist=missingChecklist;C.deadlineLines=deadlineLines;
C.simplifyPlain=simplify;C.parseReply=parseReply;C.calmWords=calmWords;C.easeCommand=easeCommand;C.EASE_GLOSSARY=GLOSSARY;
if(typeof document!=='undefined'){
 document.addEventListener('DOMContentLoaded',function(){
  var input=document.getElementById('chat-input');
  if(input){try{var draft=localStorage.getItem('elf-chat-draft');if(draft&&!input.value)input.value=draft;
   input.addEventListener('input',function(){try{localStorage.setItem('elf-chat-draft',input.value);}catch(e){}});}catch(e){}}
  var bar=document.createElement('p');bar.className='small';
  bar.innerHTML='<button type="button" id="elf-bigtext">Big text</button> <button type="button" id="elf-readlast">Read last answer aloud</button> <span>Draft autosaves on this device. Typos fine.</span>';
  var form=document.getElementById('chat-form');if(form&&form.parentNode)form.parentNode.insertBefore(bar,form);
  var big=document.getElementById('elf-bigtext');if(big)big.onclick=function(){document.body.style.fontSize=document.body.style.fontSize==='125%'?'':'125%';};
  var read=document.getElementById('elf-readlast');if(read)read.onclick=function(){var log=document.getElementById('chat-log');if(log&&window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(log.innerText.slice(-1200)));}};
 });}
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

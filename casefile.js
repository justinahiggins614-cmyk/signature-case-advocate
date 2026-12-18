/* ELF virtual case file: cop-report folder, ordered sections, 3D expand,
   export whole/parts, recall search, approval-gated send draft. No auto-send. */
(function(global){'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
function s(x){return String(x==null?'':x);}
function esc(x){return s(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function ensure(c){c=c||{};c.intake=c.intake||{};c.evidence=c.evidence||[];c.ledger=c.ledger||[];c.replies=c.replies||[];c.updates=c.updates||[];c.timeline=c.timeline||[];c.witnesses=c.witnesses||c.people||[];return c;}
function elfNumber(c){ensure(c);return c.elfCaseNumber||c.caseNumber||'ELF-CASE-DEMO-0001';}
function kindOf(e){var b=(s(e.kind)+' '+s(e.type)+' '+s(e.fileName)+' '+s(e.title)).toLowerCase();
 if(/video|bodycam|body camera|mp4|mov|webm/.test(b))return 'video';
 if(/image|photo|screenshot|picture|png|jpe?g|webp|damage/.test(b))return 'images';
 if(/audio|recording|mp3|wav|m4a/.test(b))return 'audio';
 return 'documents';}
function evLine(e,i){return (i+1)+'. '+(e.title||e.fileName||e.kind||'exhibit')+(e.description||e.desc?' — '+(e.description||e.desc):'')+(e.sha256?' [sha256 '+s(e.sha256).slice(0,16)+'…]':'')+(e.private?' [PRIVATE — withheld from exports unless you allow]':'');}
function buildCaseFile(c){ensure(c);
 var pub=c.evidence.filter(function(e){return !e.private;});
 var by={images:[],video:[],audio:[],documents:[]};pub.forEach(function(e){by[kindOf(e)].push(e);});
 var sections=[
  {id:'images',title:'1 · IMAGES',icon:'🖼️',items:by.images.map(evLine)},
  {id:'video',title:'2 · VIDEO',icon:'🎬',items:by.video.map(evLine)},
  {id:'audio-documents',title:'3 · AUDIO + DOCUMENTS',icon:'🎙️',items:by.audio.concat(by.documents).map(evLine)},
  {id:'user-testimony',title:'4 · YOUR TESTIMONY',icon:'🗣️',items:[s(c.intake.vent)||'(your words not recorded yet — rant in chat)'].concat(c.updates.map(function(u){return (u.timestamp||u.date||'')+' '+(u.text||u);} ))},
  {id:'other-testimony',title:'5 · OTHER TESTIMONY / REPLIES',icon:'👥',items:c.witnesses.map(function(w){return (w.name||w)+' — '+(w.role||w.saw||w.heard||'witness');}).concat(c.replies.map(function(r){return (r.date||'')+' '+(r.from||'reply')+': '+s(r.text).slice(0,300);} ))},
  {id:'rundown',title:'6 · EVENT RUNDOWN',icon:'📋',items:[((c.intake.eventDate||'date?')+' · '+(c.intake.location||c.intake.eventPlace||c.intake.city||'place?')+' · wanted: '+(c.intake.outcome||'outcome?'))].concat(c.timeline.map(function(t){return (t.date||'')+' '+(t.text||t);} ))},
  {id:'avenues',title:'7 · AVENUES / CHANNELS / NEXT',icon:'🛤️',items:c.ledger.map(function(r){return (r.recipient||r.channel||'channel')+' ['+(r.state||'draft')+']'+(r.recordNumber?' record '+r.recordNumber:'');}).concat(['Hold: '+(c.waveHold?'ON — nothing sends':'off — exact approval still required'),'Press: separate, consent-gated','Next: board / layers / export packet in chat'])}
 ];
 sections.forEach(function(sec){if(!sec.items.length)sec.items=['(none yet — ELF tells you how to add)'];});
 return{elfCaseNumber:elfNumber(c),internalOnly:true,sections:sections,
  text:'ELF VIRTUAL CASE FILE\nELF CASE NUMBER: '+elfNumber(c)+' (internal ELF number, not an official agency number)\nCop-report order: images → video → audio/documents → your testimony → other testimony → event rundown → avenues\n\n'+sections.map(function(sec){return sec.title+'\n'+sec.items.join('\n');}).join('\n\n')+'\n\nApproval gate: send whole or parts only after exact approval. Nothing auto-sends. Private items withheld unless you allow.'};}
function demoCase(){return{elfCaseNumber:'ELF-CASE-DEMO-0001',caseNumber:'ELF-CASE-DEMO-0001',
 intake:{vent:'Anonymous demo: homeowner gave notice, banned person returned, damage reported, officer response disputed.',eventDate:'demo date',location:'demo place',outcome:'investigation + viewing + written findings'},
 evidence:[{title:'Demo photo — door damage',type:'image',description:'anonymized example'},{title:'Demo video — doorbell clip',type:'video',description:'anonymized example'},{title:'Demo text thread screenshot',type:'image',description:'not welcome, in sender words'}],
 witnesses:[{name:'Witness A',role:'heard remarks'},{name:'Witness B',role:'saw damage'}],
 timeline:[{date:'demo',text:'Notice given'},{date:'demo',text:'Return reported'},{date:'demo',text:'Officers responded'}],
 ledger:[{recipient:'Internal Affairs (demo)',state:'draft'},{recipient:'Records / video viewing (demo)',state:'draft'}],replies:[],updates:[],waveHold:true};}
function exportCaseFile(c,part){var f=buildCaseFile(c);var sec=null;
 if(part){sec=f.sections.filter(function(x){return x.id===part||x.title.toLowerCase().indexOf(part)>-1;})[0];}
 var txt=sec?('ELF VIRTUAL CASE FILE — PART\nELF CASE NUMBER: '+f.elfCaseNumber+' (internal)\n\n'+sec.title+'\n'+sec.items.join('\n')+'\n\nApproval gate: exact approval before any send.'):f.text;
 var html='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>ELF Case File '+esc(f.elfCaseNumber)+'</title><style>body{font-family:serif;max-width:7.5in;margin:1in auto;line-height:1.5}pre{white-space:pre-wrap;font:inherit}@media print{body{margin:.6in}}</style></head><body><pre>'+esc(txt)+'</pre><p>Print to PDF. Plain-text copy same content.</p></body></html>';
 return{text:txt,html:html,txtName:'elf-case-file'+(sec?'-'+sec.id:'')+'.txt',htmlName:'elf-case-file'+(sec?'-'+sec.id:'')+'-print-to-pdf.html',part:sec?sec.id:'whole'};}
function recallCase(c,q){var f=buildCaseFile(c);var needle=s(q).toLowerCase().trim();
 var hits=[];f.sections.forEach(function(sec){sec.items.forEach(function(it){if(!needle||it.toLowerCase().indexOf(needle)>-1)hits.push(sec.title+': '+it);});});
 return{hits:hits,text:'RECALL — ELF '+f.elfCaseNumber+(needle?' search "'+q+'"':'')+'\n'+(hits.length?hits.join('\n'):'No match in case file. Try: recall video / recall witness / recall avenue')};}
function renderCaseFile(el,c){if(!el)return null;var f=buildCaseFile(c);
 el.innerHTML='<div class="casefile3d" role="region" aria-label="ELF virtual case file '+esc(f.elfCaseNumber)+'">'
 +'<div class="cf-cover"><p class="cf-num">ELF CASE NUMBER<br><b>'+esc(f.elfCaseNumber)+'</b><br><span>internal ELF number — not official agency number</span></p>'
 +'<h3>🗂️ VIRTUAL CASE FILE</h3><p>Cop-report order. Tap a tab, file expands. Send whole/parts only on your exact yes.</p>'
 +'<div class="cf-tabs" role="tablist">'+f.sections.map(function(sec,i){return '<button type="button" role="tab" aria-selected="'+(i===0)+'" data-cf="'+sec.id+'">'+sec.icon+' '+esc(sec.title)+'</button>';}).join('')+'</div></div>'
 +f.sections.map(function(sec,i){return '<section class="cf-page'+(i===0?' open':'')+'" id="cf-'+sec.id+'" aria-label="'+esc(sec.title)+'"><h4>'+sec.icon+' '+esc(sec.title)+'</h4><ol>'+sec.items.map(function(it){return '<li>'+esc(it)+'</li>';}).join('')+'</ol></section>';}).join('')
 +'<p class="small">Plain fallback: type <b>case file</b>, <b>export case file images</b>, <b>recall video</b>. Reduced-motion honored. Nothing auto-sends.</p></div>';
 var tabs=el.querySelectorAll('[data-cf]');
 tabs.forEach(function(b){b.onclick=function(){tabs.forEach(function(x){x.setAttribute('aria-selected','false');});b.setAttribute('aria-selected','true');
  el.querySelectorAll('.cf-page').forEach(function(p){p.classList.remove('open');});
  var pg=el.querySelector('#cf-'+b.dataset.cf);if(pg){pg.classList.add('open');pg.scrollIntoView({block:'nearest'});}};});
 el.scrollIntoView({block:'start'});return f;}
function caseFileCommand(c,raw){ensure(c);var m=s(raw).toLowerCase().trim();
 if(/^(case file|virtual case file|open case file|my case file)$/.test(m)){var f=buildCaseFile(c);return{ok:true,kind:'casefile',text:f.text,caseFile:f};}
 if(/^(case file demo|demo case file)$/.test(m)){var d=buildCaseFile(demoCase());return{ok:true,kind:'casefile-demo',text:'ANONYMIZED DEMO — no real case details\n'+d.text,caseFile:d,demo:true};}
 var ex=m.match(/^export case file(?:\s+(images|video|audio-documents|user-testimony|other-testimony|rundown|avenues|whole))?$/);
 if(ex){var p=exportCaseFile(c,ex[1]==='whole'?null:ex[1]);return{ok:true,kind:'casefile-export',text:p.text,download:{name:p.txtName,text:p.text},download2:{name:p.htmlName,text:p.html}};}
 var rec=m.match(/^(?:recall|search case|find in case)(?:\s+(.+))?$/);
 if(rec)return{ok:true,kind:'casefile-recall',text:recallCase(c,rec[1]||'').text};
 if(/^send case file/.test(m))return{ok:true,kind:'casefile-send-gate',text:'SEND GATE — nothing sent. Tell ELF exact recipient + whole or part (images/video/testimony/rundown/avenues). ELF shows exact packet, you approve, then you send / mailto opens. Press separate consent.'};
 return null;}
C.buildCaseFile=buildCaseFile;C.demoCaseFile=demoCase;C.exportCaseFile=exportCaseFile;
C.recallCase=recallCase;C.renderCaseFile=renderCaseFile;C.caseFileCommand=caseFileCommand;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

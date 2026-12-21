/* ELF 2.0 app — chat-first, case dashboard behind the chat.
   Brain: shared ../app/brain.js (window.ELF_BRAIN) — same guards as classic ELF,
   single source, never forked here. Storage: elf2: namespace only.
   ELF sends nothing. Packet handoff = your mail app, per-send consent only. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var NS='elf2:';
function load(key,fallback){
  try{var v=localStorage.getItem(NS+key);return v?JSON.parse(v):fallback;}catch(e){return fallback;}
}
function save(key,val){try{localStorage.setItem(NS+key,JSON.stringify(val));}catch(e){toast('Storage full or blocked — export your data to keep it safe.',true);}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var toastTimer=null;
function toast(msg,isError){
  var t=$('toast');if(!t)return;
  t.textContent=msg;t.className='toast show'+(isError?' error':'');
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.className='toast';},3600);
}

/* ---------- state ---------- */
var brainState=load('brain-state',null);
var chat=load('chat',[]);            /* [{who:'you'|'elf',text,ts}] */
var evidence=load('evidence',[]);    /* [{name,size,type,hash,note,ts}] */
var todos=load('todos',[]);          /* [{text,done,ts}] */
var favs=load('favs',[]);            /* [text] */
var recent=load('recent',[]);        /* [prompt] */
var consentLog=load('consent-log',[]);
var settings=load('settings',{text:'normal',motion:'auto',readAloud:false});
var importedNotes=load('imported-notes',[]);
var consentApproval=null; /* {hash,to,subject,ts} bound to exact draft */

function brainReady(){return typeof window.ELF_BRAIN!=='undefined';}
function ensureState(){
  if(!brainReady())return null;
  if(!brainState||typeof brainState!=='object'||!brainState.facts)brainState=window.ELF_BRAIN.newState();
  return brainState;
}
function persistAll(){
  save('brain-state',brainState);save('chat',chat.slice(-300));save('evidence',evidence);
  save('todos',todos);save('favs',favs);save('recent',recent.slice(0,12));
  save('consent-log',consentLog);save('settings',settings);save('imported-notes',importedNotes);
}

/* ---------- settings ---------- */
function applySettings(){
  document.documentElement.setAttribute('data-text',settings.text);
  document.documentElement.setAttribute('data-motion',settings.motion==='reduced'?'reduced':'auto');
  var t=$('set-text'),m=$('set-motion'),r=$('set-readaloud');
  if(t)t.value=settings.text;if(m)m.value=settings.motion;if(r)r.checked=!!settings.readAloud;
}

/* ---------- chat ---------- */
function msgEl(m){
  var d=document.createElement('div');
  d.className='msg '+(m.who==='you'?'you':'elf');
  var fav=favs.indexOf(m.text)>-1;
  d.innerHTML='<span class="who">'+(m.who==='you'?'You':'ELF')+'</span>'+esc(m.text)+
    '<span class="acts"><button type="button" data-act="copy">Copy</button>'+
    '<button type="button" data-act="fav" aria-pressed="'+fav+'">'+(fav?'★ Saved':'☆ Save')+'</button>'+
    (m.who==='elf'?'<button type="button" data-act="speak">Read aloud</button>':'')+'</span>';
  d.querySelector('[data-act="copy"]').addEventListener('click',function(){copyText(m.text,'Message copied.');});
  d.querySelector('[data-act="fav"]').addEventListener('click',function(){
    var i=favs.indexOf(m.text);
    if(i>-1){favs.splice(i,1);toast('Removed from favorites.');}else{favs.unshift(m.text);toast('Saved to favorites.');}
    persistAll();renderChat();renderCase();
  });
  var sp=d.querySelector('[data-act="speak"]');
  if(sp)sp.addEventListener('click',function(){speak(m.text);});
  return d;
}
function renderChat(){
  var log=$('chat-log');log.innerHTML='';
  if(!chat.length){
    var w={who:'elf',text:'I am ELF — your elf on shoulder. Tell me what happened, in your own words, any order. Vent if you need to; I will organize the paper work behind the chat and ask one question at a time.\n\nNothing you say here leaves this device, and nothing is ever sent without your exact approval. I am attorney-style help, not a licensed lawyer — you stay the filer of record.'};
    log.appendChild(msgEl(w));
  }else{
    chat.forEach(function(m){log.appendChild(msgEl(m));});
  }
  log.scrollTop=log.scrollHeight;
}
function speak(text){
  if(!('speechSynthesis' in window)){toast('Read-aloud is not supported in this browser.',true);return;}
  speechSynthesis.cancel();
  var u=new SpeechSynthesisUtterance(String(text).slice(0,1200));
  speechSynthesis.speak(u);
}
function sendMessage(raw){
  var text=String(raw||'').trim();
  if(!text)return;
  if(!brainReady()){toast('The ELF brain did not load. Check your connection and reload — classic ELF still works.',true);return;}
  ensureState();
  chat.push({who:'you',text:text,ts:Date.now()});
  recent=[text].concat(recent.filter(function(r){return r!==text;})).slice(0,12);
  renderChat();
  var log=$('chat-log');
  var typing=document.createElement('div');
  typing.className='msg elf typing';typing.setAttribute('aria-label','ELF is thinking');
  typing.innerHTML='<i></i><i></i><i></i>';
  log.appendChild(typing);log.scrollTop=log.scrollHeight;
  setTimeout(function(){
    var reply;
    try{
      var r=window.ELF_BRAIN.respond(text,brainState);
      brainState=r.state;reply=r.text;
      if(r.scrub&&window.ELF_BRAIN.scrubTextWith){
        chat=chat.map(function(m){return m.who==='you'?{who:m.who,text:window.ELF_BRAIN.scrubTextWith(m.text,r.scrub),ts:m.ts}:m;})
          .filter(function(m){return m.text&&m.text.trim();});
        recent=recent.map(function(x){return window.ELF_BRAIN.scrubTextWith(x,r.scrub);})
          .filter(function(x){return x&&x.trim();});}
    }catch(e){
      reply='Something in my on-device brain stumbled on that. Your words are saved in this chat — try saying it a shorter way, or type "summary" to see what I have.';
    }
    typing.remove();
    chat.push({who:'elf',text:reply,ts:Date.now()});
    persistAll();renderChat();renderCase();refreshPacketDraft(false);
    if(settings.readAloud)speak(reply);
  },350);
}

/* ---------- dashboard ---------- */
function counts(){
  var st=ensureState()||{};
  return {
    turns:chat.filter(function(m){return m.who==='you';}).length,
    issues:(st.issues||[]).length,
    evidence:evidence.length,
    todos:todos.filter(function(t){return !t.done;}).length,
    replies:(st.replies||[]).length,
    deadlines:(st.deadlines||[]).length,
    favorites:favs.length
  };
}
function statCards(c){
  var items=[['Your messages',c.turns],['Issues spotted',c.issues],['Evidence logged',c.evidence],['Open to-dos',c.todos]];
  return items.map(function(i){
    return '<div class="glass stat"><b>'+i[1]+'</b><span>'+i[0]+' (this device)</span></div>';
  }).join('');
}
function drawChart(c){
  var cv=$('chart');if(!cv||!cv.getContext)return;
  var ctx=cv.getContext('2d');
  var dark=document.documentElement.getAttribute('data-theme')!=='light';
  var data=[['Messages',c.turns],['Issues',c.issues],['Evidence',c.evidence],['To-dos',c.todos],['Replies',c.replies],['Deadlines',c.deadlines],['Favorites',c.favorites]];
  var max=Math.max(1,Math.max.apply(null,data.map(function(d){return d[1];})));
  var W=cv.width,H=cv.height,pad=34,bw=(W-pad*2)/data.length;
  ctx.clearRect(0,0,W,H);
  ctx.font='600 15px '+getComputedStyle(document.body).fontFamily;
  data.forEach(function(d,i){
    var h=(H-70)*(d[1]/max),x=pad+i*bw+8,y=H-44-h;
    var grad=ctx.createLinearGradient(0,y,0,H-44);
    grad.addColorStop(0,'#e8b94a');grad.addColorStop(1,'#2dd4bf');
    ctx.fillStyle=grad;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,bw-16,Math.max(h,3),7);else ctx.rect(x,y,bw-16,Math.max(h,3));
    ctx.fill();
    ctx.fillStyle=dark?'#f2f5ff':'#101830';ctx.textAlign='center';
    ctx.fillText(String(d[1]),x+(bw-16)/2,y-8);
    ctx.fillStyle=dark?'#a9b4d4':'#54607f';
    ctx.fillText(d[0],x+(bw-16)/2,H-18);
  });
  $('chart-note').textContent='Local counts only — your file, this device. Nothing here is a claim about anyone else.';
}
function timelineItems(){
  var st=ensureState()||{},f=st.facts||{},out=[];
  if(f.when)out.push({label:'When (your words)',text:f.when});
  if(f.where)out.push({label:'Where',text:f.where});
  if(f.what)out.push({label:'What happened',text:f.what});
  if(f.who||f.witnesses)out.push({label:'Who / witnesses',text:f.witnesses||f.who});
  if(f.evidence)out.push({label:'Evidence mentioned',text:f.evidence});
  if(f.outcome)out.push({label:'Outcome wanted',text:f.outcome});
  (st.replies||[]).forEach(function(r){out.push({label:'Reply tracked'+(r.record?' · '+r.record:''),text:r.text||''});});
  (st.deadlines||[]).forEach(function(d){out.push({label:'Deadline recorded',text:String(d)});});
  evidence.forEach(function(e){out.push({label:'Evidence logged',text:e.name+(e.note?' — '+e.note:'')});});
  importedNotes.forEach(function(n){out.push({label:'Imported from classic ELF',text:n});});
  return out;
}
function renderCase(){
  var c=counts();
  $('home-stats').innerHTML=statCards(c);
  $('case-stats').innerHTML=statCards(c);
  drawChart(c);
  var tl=timelineItems();
  $('timeline-box').innerHTML=tl.length
    ?'<ol class="timeline">'+tl.map(function(i){return '<li><strong>'+esc(i.label)+'</strong><br><span class="muted">'+esc(i.text)+'</span></li>';}).join('')+'</ol>'
    :'<div class="empty">Nothing filed yet. Tell ELF what happened in the chat and the timeline builds itself.</div>';
  var st=ensureState()||{};
  var spotted=(window.ELF_BRAIN?window.ELF_BRAIN.ISSUES:[]).filter(function(i){return (st.issues||[]).indexOf(i.id)>-1;});
  $('issues-box').innerHTML=spotted.length
    ?'<ul class="list">'+spotted.map(function(i){
        return '<li><div class="grow"><strong>Potential issue:</strong> '+esc(i.name)+'<br><span class="muted">Reported event: your words in the timeline above. Elements to prove + evidence for/against decide it — ELF does not conclude a violation; only a court/agency decision-maker does.</span><br><span class="muted">Avenue: '+esc(i.avenue)+'</span><br><span class="muted">Proof that carries it: '+esc(i.proof)+'</span></div></li>';
      }).join('')+'</ul>'
    :'<div class="empty">No issues spotted yet — they appear as you describe what happened. ELF spots, you decide.</div>';
  $('todo-box').innerHTML=todos.length
    ?'<ul class="list">'+todos.map(function(t,i){
        return '<li><label class="grow" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-todo="'+i+'" '+(t.done?'checked':'')+' style="width:22px;height:22px;flex:none"><span style="'+(t.done?'text-decoration:line-through;opacity:.6':'')+'">'+esc(t.text)+'</span></label><button type="button" class="btn btn-ghost btn-sm" data-todo-del="'+i+'">Delete</button></li>';
      }).join('')+'</ul>'
    :'<div class="empty">No to-dos. Add one above, or tell ELF “add todo …”.</div>';
  $('todo-box').querySelectorAll('[data-todo]').forEach(function(cb){
    cb.addEventListener('change',function(){todos[+cb.getAttribute('data-todo')].done=cb.checked;persistAll();renderCase();});
  });
  $('todo-box').querySelectorAll('[data-todo-del]').forEach(function(b){
    b.addEventListener('click',function(){todos.splice(+b.getAttribute('data-todo-del'),1);persistAll();renderCase();});
  });
  $('fav-box').innerHTML=favs.length
    ?'<ul class="list">'+favs.map(function(f,i){return '<li><div class="grow">'+esc(f.slice(0,240))+'</div><button type="button" class="btn btn-ghost btn-sm" data-fav-copy="'+i+'">Copy</button></li>';}).join('')+'</ul>'
    :'<div class="empty">Tap ☆ Save on any message to keep it here.</div>';
  $('fav-box').querySelectorAll('[data-fav-copy]').forEach(function(b){
    b.addEventListener('click',function(){copyText(favs[+b.getAttribute('data-fav-copy')],'Favorite copied.');});
  });
  $('recent-box').innerHTML=recent.length
    ?recent.map(function(r){return '<button type="button" class="chip" data-recent="'+esc(r)+'" style="margin:0 6px 6px 0">'+esc(r.slice(0,48))+'</button>';}).join('')
    :'<p class="muted small">Your recent prompts will appear here.</p>';
  $('recent-box').querySelectorAll('[data-recent]').forEach(function(b){
    b.addEventListener('click',function(){window.ELF2_NAV.show('chat',false);sendMessage(b.getAttribute('data-recent'));});
  });
  $('summary-box').textContent=summaryText();
  renderEvidence();renderConsentLog();
}
function summaryText(){
  if(!brainReady())return 'Brain not loaded.';
  ensureState();
  try{return window.ELF_BRAIN.summary(brainState);}catch(e){return 'Summary unavailable right now — your chat is saved.';}
}

/* ---------- evidence ---------- */
function renderEvidence(){
  var box=$('evidence-box');if(!box)return;
  box.innerHTML=evidence.length
    ?'<ul class="list">'+evidence.map(function(e,i){
        return '<li><div class="grow"><strong>'+esc(e.name)+'</strong> <span class="tag">original logged</span><br>'+
        '<span class="muted small">'+esc(e.type||'file')+' · '+Math.round((e.size||0)/1024)+' KB · '+new Date(e.ts).toLocaleString()+'</span><br>'+
        (e.note?'<span class="muted">'+esc(e.note)+'</span><br>':'')+
        '<span class="mono small" style="word-break:break-all">SHA-256 '+esc(e.hash||'unavailable in this browser')+'</span>'+
        ((e.verifications||[]).length?'<br><span class="muted small">Re-verified: '+e.verifications.map(function(v){return new Date(v.ts).toLocaleString()+' '+(v.match?'MATCH':'MISMATCH');}).join('; ')+'</span>':'')+
        '</div><button type="button" class="btn btn-ghost btn-sm" data-ev-verify="'+i+'">Re-verify original</button>'+
        '<button type="button" class="btn btn-ghost btn-sm" data-ev-del="'+i+'">Remove log</button></li>';
      }).join('')+'</ul>'
    :'<div class="empty">No evidence logged yet. Adding a file records its fingerprint here — the file itself never uploads.</div>';
  box.querySelectorAll('[data-ev-verify]').forEach(function(b){
    b.addEventListener('click',function(){
      var idx=+b.getAttribute('data-ev-verify');
      var picker=document.createElement('input');picker.type='file';
      picker.addEventListener('change',function(){
        var f=picker.files&&picker.files[0];if(!f)return;
        hashFile(f,function(p){toast('Re-hashing original… '+p+'%');}).then(function(h){
          var match=!!h&&h===evidence[idx].hash;
          evidence[idx].verifications=(evidence[idx].verifications||[]).concat([{ts:Date.now(),match:match,hash:h,name:f.name,size:f.size}]);
          persistAll();renderCase();
          toast(match?'MATCH — same file, hash identical. Chain of custody updated.':'MISMATCH — this file differs from the logged original. Do not substitute it.',!match);
        });
      });
      picker.click();
    });
  });
  box.querySelectorAll('[data-ev-del]').forEach(function(b){
    b.addEventListener('click',function(){evidence.splice(+b.getAttribute('data-ev-del'),1);persistAll();renderCase();toast('Evidence log entry removed. Your original file is untouched.');});
  });
}
function hashFile(file,onProgress){
  if(!(window.crypto&&crypto.subtle))return Promise.resolve('');
  var CHUNK=8*1024*1024,parts=[],off=0;
  function step(){
    if(off>=file.size){
      var buf=new Uint8Array(file.size),pos=0;
      parts.forEach(function(p){buf.set(new Uint8Array(p),pos);pos+=p.byteLength;});
      return crypto.subtle.digest('SHA-256',buf);
    }
    return file.slice(off,Math.min(off+CHUNK,file.size)).arrayBuffer().then(function(p){
      parts.push(p);off+=p.byteLength;
      if(onProgress)onProgress(file.size?Math.round(off/file.size*100):100);
      return step();
    });
  }
  return step()
    .then(function(h){return Array.prototype.map.call(new Uint8Array(h),function(b){return b.toString(16).padStart(2,'0');}).join('');})
    .catch(function(){return '';});
}

/* ---------- packet / consent ---------- */
function packetDraft(){
  var c=counts();
  return 'To whom it may concern,\n\nI am writing in my own name. What follows is my account, in my words, organized with the help of ELF (attorney-style paperwork help; I am the filer of record).\n\n'+
    summaryText()+'\n\nEvidence logged by me: '+c.evidence+' item(s) (originals preserved, SHA-256 fingerprints available on request).\n\nPlease reply in writing with a record number, what was reviewed, and the next step with a date.\n\nThank you.';
}
function refreshPacketDraft(force){
  var body=$('packet-body');if(!body)return;
  if(force||!body.value)body.value=packetDraft();
  updateHandoff();
}
function packetFields(){return{to:$('packet-to').value.trim(),subject:$('packet-subject').value.trim(),body:$('packet-body').value};}
function invalidateConsent(why){
  if(consentApproval||$('consent-check').checked){
    consentApproval=null;$('consent-check').checked=false;
    $('consent-note').textContent='Consent invalidated: '+(why||'the recipient, subject, or draft changed')+'. Read the exact current draft and consent again — approval is bound to a SHA-256 fingerprint of recipient + subject + draft.';
  }
  $('handoff-btn').disabled=true;
}
function updateHandoff(){
  var f=packetFields();
  if(!$('consent-check').checked||!f.to||!f.body.trim()||!consentApproval){$('handoff-btn').disabled=true;return;}
  window.ELF2Draft.consentFingerprint(f.to,f.subject,f.body).then(function(h){
    var ok=h===consentApproval.hash;
    $('handoff-btn').disabled=!ok;
    if(!ok)invalidateConsent('fingerprint mismatch');
  });
}
function approveConsent(){
  var f=packetFields();
  if(!f.to||!f.body.trim()){$('consent-check').checked=false;toast('Recipient and exact draft first, then consent.',true);return;}
  var bad=window.ELF2Draft.guardScan(f.subject+'\n'+f.body);
  if(bad.length){$('consent-check').checked=false;toast('Blocked by ELF safety guards ('+bad.join('; ')+'). Rewrite with true facts in your own name.',true);return;}
  window.ELF2Draft.consentFingerprint(f.to,f.subject,f.body).then(function(h){
    consentApproval={hash:h,to:f.to,subject:f.subject,ts:Date.now()};
    consentLog.push({to:f.to,subject:f.subject,hash:h,status:'approved',approvedTs:Date.now(),ts:Date.now()});
    persistAll();renderConsentLog();
    $('consent-note').textContent='Approved exact draft. SHA-256 consent fingerprint: '+h.slice(0,16)+'… Any change to recipient, subject, or draft invalidates this approval.';
    updateHandoff();
  });
}
function renderConsentLog(){
  var box=$('consent-log-box');if(!box)return;
  box.innerHTML=consentLog.length
    ?'<hr class="sep"><h3>Consent log (this device)</h3><p class="small muted">Statuses stay separate: approved ≠ handoff attempted ≠ you confirmed you sent it. ELF sent nothing.</p><ul class="list">'+consentLog.map(function(l,i){
        return '<li><div class="grow"><strong>'+esc(l.to)+'</strong> <span class="tag">'+esc(l.status||'approved')+'</span><br><span class="muted small">'+esc(l.subject||'')+'<br>Approved '+new Date(l.approvedTs||l.ts).toLocaleString()+(l.attemptedTs?' · handoff attempted '+new Date(l.attemptedTs).toLocaleString():'')+(l.confirmedTs?' · you confirmed sent '+new Date(l.confirmedTs).toLocaleString():'')+(l.hash?'<br><span class="mono">SHA-256 '+esc(l.hash)+'</span>':'')+'</span></div>'+
        (l.status==='attempted'?'<button type="button" class="btn btn-ghost btn-sm" data-consent-sent="'+i+'">I sent it</button><button type="button" class="btn btn-ghost btn-sm" data-consent-notsent="'+i+'">I did not send</button>':'')+'</li>';
      }).reverse().join('')+'</ul>'
    :'';
  box.querySelectorAll('[data-consent-sent]').forEach(function(b){b.addEventListener('click',function(){
    var l=consentLog[+b.getAttribute('data-consent-sent')];l.status='user-confirmed-sent';l.confirmedTs=Date.now();persistAll();renderConsentLog();});});
  box.querySelectorAll('[data-consent-notsent]').forEach(function(b){b.addEventListener('click',function(){
    var l=consentLog[+b.getAttribute('data-consent-notsent')];l.status='attempted-not-sent';persistAll();renderConsentLog();});});
}

/* ---------- copy / export ---------- */
function copyText(text,msg){
  function done(){toast(msg||'Copied.');}
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(function(){fallback();});
  }else fallback();
  function fallback(){
    var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);
    ta.select();try{document.execCommand('copy');done();}catch(e){toast('Copy blocked by the browser — select the text manually.',true);}
    ta.remove();
  }
}
function download(name,text,type){
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'}));
  a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);
}
function exportText(){
  return 'ELF 2.0 — CASE FILE EXPORT\nExported '+new Date().toLocaleString()+' from this device.\nAttorney-style help, not a licensed lawyer. Filer of record: you.\n\n'+
    summaryText()+'\n\nEVIDENCE LOG\n'+(evidence.length?evidence.map(function(e){return '- '+e.name+' ('+Math.round((e.size||0)/1024)+' KB) SHA-256 '+(e.hash||'n/a')+(e.note?' — '+e.note:'');}).join('\n'):'(none)')+
    '\n\nTO-DOS\n'+(todos.length?todos.map(function(t){return (t.done?'[x] ':'[ ] ')+t.text;}).join('\n'):'(none)')+
    '\n\nCHAT\n'+chat.map(function(m){return (m.who==='you'?'YOU: ':'ELF: ')+m.text;}).join('\n\n');
}

function backupObject(){
  return {elf2Backup:1,exported:new Date().toISOString(),brainState:brainState,chat:chat,evidence:evidence,
    todos:todos,favs:favs,recent:recent,consentLog:consentLog,settings:settings,importedNotes:importedNotes};
}
function restoreBackup(o){
  if(!o||o.elf2Backup!==1)throw new Error('not an ELF 2.0 backup');
  brainState=o.brainState||null;chat=o.chat||[];evidence=o.evidence||[];todos=o.todos||[];
  favs=o.favs||[];recent=o.recent||[];consentLog=o.consentLog||[];
  settings=o.settings||{text:'normal',motion:'auto',readAloud:false};importedNotes=o.importedNotes||[];
  consentApproval=null;ensureState();persistAll();applySettings();renderChat();renderCase();refreshPacketDraft(true);
}
/* ---------- confirm dialog ---------- */
var confirmCb=null;
function askConfirm(text,cb){
  $('confirm-text').textContent=text;confirmCb=cb;
  var d=$('confirm-dialog');
  if(d.showModal)d.showModal();else if(window.confirm(text))cb();
}

/* ---------- demo (fictional) ---------- */
function runDemo(){
  /* Isolated demo workspace: fresh throwaway brain state, rendered in its
     own box. Never writes chat, case, evidence, or storage. */
  var box=$('demo-box');if(!box)return;
  var demoText='Last Tuesday in Example City an officer refused to give a badge number and told me to leave my own porch. A neighbor saw it and there is doorbell video. I want a written review and the video preserved.';
  var reply='Brain not loaded.';
  if(brainReady()){try{reply=window.ELF_BRAIN.respond(demoText,window.ELF_BRAIN.newState()).text;}catch(e){}}
  box.hidden=false;
  box.innerHTML='<h3>Fictional demo — isolated workspace</h3><p class="small muted">Invented example. Nothing here was added to your chat, case file, or storage.</p>'+
    '<p><strong>Demo person:</strong> '+esc(demoText)+'</p><p><strong>ELF:</strong> '+esc(reply)+'</p>'+
    '<button type="button" class="btn btn-ghost btn-sm" id="demo-close">Close demo</button>';
  $('demo-close').addEventListener('click',function(){box.hidden=true;box.innerHTML='';});
  box.scrollIntoView({behavior:'smooth',block:'nearest'});
}

/* ---------- wiring ---------- */
function init(){
  applySettings();ensureState();renderChat();renderCase();refreshPacketDraft(false);
  $('composer').addEventListener('submit',function(e){
    e.preventDefault();
    var v=$('chat-input').value;$('chat-input').value='';
    sendMessage(v);
  });
  $('chat-input').addEventListener('keydown',function(e){
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('composer').requestSubmit();}
  });
  document.querySelectorAll('[data-prompt]').forEach(function(b){
    b.addEventListener('click',function(){sendMessage(b.getAttribute('data-prompt'));});
  });
  $('demo-btn').addEventListener('click',runDemo);
  $('demo-btn-2').addEventListener('click',runDemo);
  $('mic-btn').addEventListener('click',function(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){toast('Voice input is not supported in this browser — typing works, and your keyboard mic may too.',true);return;}
    var rec=new SR();rec.lang='en-US';rec.interimResults=false;
    toast('Listening… speak now.');
    rec.onresult=function(ev){
      var t=ev.results[0][0].transcript;
      $('chat-input').value=($('chat-input').value+' '+t).trim();
      $('chat-input').focus();
    };
    rec.onerror=function(){toast('Voice input stopped — nothing was recorded or sent.',true);};
    rec.start();
  });
  $('todo-form').addEventListener('submit',function(e){
    e.preventDefault();
    var v=$('todo-input').value.trim();if(!v)return;
    todos.unshift({text:v,done:false,ts:Date.now()});$('todo-input').value='';
    persistAll();renderCase();toast('To-do added.');
  });
  $('global-search').addEventListener('input',function(){
    var q=this.value.trim().toLowerCase();
    if(!q){$('search-result').textContent='';return;}
    var st=ensureState()||{};
    var cats={
      chat:chat.map(function(m){return m.text;}),
      timeline:timelineItems().map(function(i){return i.label+': '+i.text;}),
      issues:(window.ELF_BRAIN?window.ELF_BRAIN.ISSUES:[]).filter(function(i){return (st.issues||[]).indexOf(i.id)>-1;}).map(function(i){return i.name+' '+i.avenue+' '+i.proof;}),
      todos:todos.map(function(t){return t.text;}),
      evidence:evidence.map(function(e){return e.name+' '+(e.note||'')+' '+(e.hash||'');}),
      favorites:favs,consent:consentLog.map(function(l){return l.to+' '+(l.subject||'')+' '+(l.status||'');}),
      imported:importedNotes};
    var parts=[],total=0,snips=[];
    Object.keys(cats).forEach(function(k){
      var hits=cats[k].filter(function(x){return String(x).toLowerCase().indexOf(q)>-1;});
      if(hits.length){parts.push(hits.length+' in '+k);total+=hits.length;
        hits.slice(0,2).forEach(function(h){snips.push(k+': '+String(h).slice(0,120));});}
    });
    $('search-result').textContent=total===0
      ?'No matches for “'+this.value.trim()+'” anywhere in your local file.'
      :'Matches: '+parts.join(', ')+'. '+snips.join(' · ');
  });
  $('search-clear').addEventListener('click',function(){$('global-search').value='';$('search-result').textContent='';$('global-search').focus();});
  $('copy-summary').addEventListener('click',function(){copyText(summaryText(),'Summary copied.');});
  $('export-txt').addEventListener('click',function(){download('elf2-case-file.txt',exportText());toast('Exported .txt — it is yours, keep it safe.');});
  $('export-json').addEventListener('click',function(){
    download('elf2-case-file.json',JSON.stringify(backupObject(),null,2),'application/json');
    toast('Exported complete .json backup (all categories).');
  });
  $('print-btn').addEventListener('click',function(){window.print();});
  $('evidence-file').addEventListener('change',function(){
    var files=Array.prototype.slice.call(this.files||[]);
    var note=$('evidence-note').value.trim();
    if(!files.length)return;
    var big=files.filter(function(f){return f.size>100*1024*1024;});
    if(big.length)toast('Large file warning: '+big.map(function(f){return f.name+' ('+Math.round(f.size/1048576)+' MB)';}).join(', ')+' — hashing in chunks on this device; keep the tab open.',true);
    else toast('Fingerprinting '+files.length+' file(s) on this device…');
    Promise.all(files.map(function(f){
      return hashFile(f,function(p){if(f.size>20*1024*1024)toast('Hashing '+f.name+'… '+p+'%');}).then(function(h){
        evidence.unshift({name:f.name,size:f.size,type:f.type,hash:h,note:note,ts:Date.now(),acquiredTs:Date.now(),custody:'logged on user device; original not uploaded or stored by ELF',verifications:[]});
      });
    })).then(function(){
      $('evidence-file').value='';$('evidence-note').value='';
      persistAll();renderCase();
      toast('Evidence logged with SHA-256. Nothing was uploaded.');
    });
  });
  ['packet-to','packet-subject','packet-body'].forEach(function(id){
    $(id).addEventListener('input',function(){invalidateConsent();updateHandoff();});});
  $('consent-check').addEventListener('change',function(){
    if(this.checked)approveConsent();else{consentApproval=null;updateHandoff();}});
  $('packet-refresh').addEventListener('click',function(){
    refreshPacketDraft(true);invalidateConsent('draft rebuilt');updateHandoff();
    toast('Draft rebuilt from your case file. Read it word for word before consenting.');
  });
  $('packet-copy').addEventListener('click',function(){
    var bad=window.ELF2Draft.guardScan($('packet-body').value);
    if(bad.length){toast('Blocked by ELF safety guards ('+bad.join('; ')+').',true);return;}
    copyText($('packet-body').value,'Exact draft copied.');});
  $('packet-download').addEventListener('click',function(){
    var bad=window.ELF2Draft.guardScan($('packet-body').value);
    if(bad.length){toast('Blocked by ELF safety guards ('+bad.join('; ')+').',true);return;}
    download('elf2-packet-draft.txt',$('packet-body').value);});
  $('handoff-btn').addEventListener('click',function(){
    var f=packetFields();
    if(!consentApproval)return;
    window.ELF2Draft.consentFingerprint(f.to,f.subject,f.body).then(function(h){
      if(h!==consentApproval.hash){invalidateConsent('fingerprint mismatch');return;}
      var entry=null;
      for(var i=consentLog.length-1;i>=0;i--){if(consentLog[i].hash===h&&consentLog[i].status==='approved'){entry=consentLog[i];break;}}
      if(!entry){entry={to:f.to,subject:f.subject,hash:h,status:'approved',approvedTs:Date.now(),ts:Date.now()};consentLog.push(entry);}
      entry.status='attempted';entry.attemptedTs=Date.now();
      consentApproval=null;$('consent-check').checked=false;updateHandoff();persistAll();renderConsentLog();
      if(f.body.length>4000){
        download('elf2-packet-draft.txt',f.body);
        toast('Draft is long ('+f.body.length+' characters) — mail apps can truncate it, so ELF downloaded the exact .txt instead. Attach it, or copy in parts. Log status: attempted, not sent.',true);
        return;
      }
      toast('Opening your mail app. ELF sent nothing — after, mark “I sent it” or “I did not send” in the consent log.');
      location.href='mailto:'+encodeURIComponent(f.to)+'?subject='+encodeURIComponent(f.subject)+'&body='+encodeURIComponent(f.body);
    });
  });
  $('set-text').addEventListener('change',function(){settings.text=this.value;persistAll();applySettings();});
  $('set-motion').addEventListener('change',function(){settings.motion=this.value;persistAll();applySettings();});
  $('set-readaloud').addEventListener('change',function(){settings.readAloud=this.checked;persistAll();});
  $('export-all').addEventListener('click',function(){
    download('elf2-complete-backup.json',JSON.stringify(backupObject(),null,2),'application/json');
    toast('Complete backup exported — every ELF 2.0 category. Keep it private.');
  });
  $('restore-file').addEventListener('change',function(){
    var f=this.files&&this.files[0];if(!f)return;
    f.text().then(function(text){
      var finish=function(plain){
        askConfirm('Restore this backup? It replaces current ELF 2.0 data on this device. Classic ELF untouched.',function(){
          try{restoreBackup(JSON.parse(plain));toast('Backup restored.');}
          catch(e){toast('Restore failed: '+e.message,true);}
        });
      };
      var parsed=null;try{parsed=JSON.parse(text);}catch(e){}
      if(parsed&&parsed.elf2EncryptedBackup){
        var pass=window.prompt('Passphrase for this encrypted backup:');
        if(!pass){toast('Restore cancelled — no passphrase.',true);return;}
        window.ELF2Draft.decryptBackup(text,pass).then(finish)
          .catch(function(){toast('Wrong passphrase or damaged backup — nothing restored.',true);});
      }else finish(text);
    });
    this.value='';
  });
  $('export-encrypted').addEventListener('click',function(){
    var pass=window.prompt('Choose a passphrase for the encrypted backup (8+ characters). ELF cannot recover it:');
    if(!pass||pass.length<8){toast('Encrypted backup cancelled — passphrase too short.',true);return;}
    window.ELF2Draft.encryptBackup(JSON.stringify(backupObject()),pass).then(function(json){
      download('elf2-encrypted-backup.json',json,'application/json');
      toast('Encrypted backup exported (AES-GCM). On-device storage itself is still unencrypted — see warning.');
    });
  });
  $('export-custody').addEventListener('click',function(){
    download('elf2-chain-of-custody.json',JSON.stringify({exported:new Date().toISOString(),
      note:'Evidence inventory + fingerprints only; originals were never uploaded or stored by ELF.',
      evidence:evidence},null,2),'application/json');
    toast('Chain-of-custody metadata exported.');
  });
  $('import-old').addEventListener('click',function(){
    var found=[];
    try{
      var classic=JSON.parse(localStorage.getItem('elf-case')||'null');
      if(classic&&Array.isArray(classic.notes))found=classic.notes.map(function(n){return typeof n==='string'?n:(n.text||JSON.stringify(n));});
    }catch(e){}
    if(!found.length){
      $('import-note').textContent='No classic ELF notes found on this device/browser. Classic ELF data lives where you used it — open classic ELF on this same browser first, then import. Nothing was changed.';
      return;
    }
    askConfirm('Import '+found.length+' note(s) from classic ELF into ELF 2.0? Classic ELF stays untouched.',function(){
      importedNotes=found.concat(importedNotes);
      persistAll();renderCase();
      $('import-note').textContent='Imported '+found.length+' note(s) into the ELF 2.0 timeline. Classic ELF untouched.';
      toast('Import done.');
    });
  });
  $('erase-all').addEventListener('click',function(){
    askConfirm('Erase ALL ELF 2.0 data on this device (chat, case file, evidence log, settings)? Classic ELF is not touched. This cannot be undone.',function(){
      Object.keys(localStorage).filter(function(k){return k.indexOf(NS)===0;})
        .forEach(function(k){localStorage.removeItem(k);});
      brainState=null;chat=[];evidence=[];todos=[];favs=[];recent=[];consentLog=[];importedNotes=[];
      settings={text:'normal',motion:'auto',readAloud:false};
      ensureState();applySettings();renderChat();renderCase();refreshPacketDraft(true);
      toast('ELF 2.0 data erased on this device.');
    });
  });
  $('confirm-yes').addEventListener('click',function(){$('confirm-dialog').close();if(confirmCb)confirmCb();confirmCb=null;});
  $('confirm-no').addEventListener('click',function(){$('confirm-dialog').close();confirmCb=null;});
  document.addEventListener('elf2:view',function(e){if(e.detail.view==='case')renderCase();});
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').catch(function(){/* offline shell optional; page still works */});
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

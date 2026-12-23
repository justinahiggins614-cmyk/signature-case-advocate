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

/* ---------- state: multi-case, separated, never merged ---------- */
var settings=load('settings',{text:'normal',motion:'auto',readAloud:false,onboarded:false,lockMinutes:0});
var cases=load('cases',null); /* [{id,title,created,modified,status}] */
var activeCaseId=load('active-case',null);
var brainState,chat,evidence,todos,favs,recent,consentLog,importedNotes,tracker,jurisdiction;
var consentApproval=null; /* {hash,to,subject,ts} bound to exact draft */
var lastScan=null,lastScanQuery=null;
function caseKey(k){return 'case:'+activeCaseId+':'+k;}
function loadCaseData(){
  brainState=load(caseKey('brain-state'),null);chat=load(caseKey('chat'),[]);
  evidence=load(caseKey('evidence'),[]);todos=load(caseKey('todos'),[]);
  favs=load(caseKey('favs'),[]);recent=load(caseKey('recent'),[]);
  consentLog=load(caseKey('consent-log'),[]);importedNotes=load(caseKey('imported-notes'),[]);
  tracker=load(caseKey('tracker'),[]);jurisdiction=load(caseKey('jurisdiction'),'NC');
  consentApproval=null;lastScan=null;
}
if(!cases||!cases.length){
  /* migrate legacy single-case elf2 data into Case 1, copy not delete */
  activeCaseId='case-1';
  cases=[{id:activeCaseId,title:'Case 1',created:Date.now(),modified:Date.now(),status:'active'}];
  brainState=load('brain-state',null);chat=load('chat',[]);evidence=load('evidence',[]);
  todos=load('todos',[]);favs=load('favs',[]);recent=load('recent',[]);
  consentLog=load('consent-log',[]);importedNotes=load('imported-notes',[]);
  tracker=[];jurisdiction='NC';
}else{
  if(!cases.some(function(c){return c.id===activeCaseId;}))activeCaseId=cases[0].id;
  loadCaseData();
}
function activeCase(){return cases.filter(function(c){return c.id===activeCaseId;})[0];}

function brainReady(){return typeof window.ELF_BRAIN!=='undefined';}
function ensureState(){
  if(!brainReady())return null;
  if(!brainState||typeof brainState!=='object'||!brainState.facts)brainState=window.ELF_BRAIN.newState();
  return brainState;
}
function persistAll(){
  var ac=activeCase();if(ac)ac.modified=Date.now();
  save('cases',cases);save('active-case',activeCaseId);save('settings',settings);
  save(caseKey('brain-state'),brainState);save(caseKey('chat'),chat.slice(-300));
  save(caseKey('evidence'),evidence);save(caseKey('todos'),todos);save(caseKey('favs'),favs);
  save(caseKey('recent'),recent.slice(0,12));save(caseKey('consent-log'),consentLog);
  save(caseKey('imported-notes'),importedNotes);save(caseKey('tracker'),tracker);
  save(caseKey('jurisdiction'),jurisdiction);
}
function switchCase(id){
  persistAll();activeCaseId=id;loadCaseData();ensureState();
  renderChat();renderCase();refreshPacketDraft(true);renderCases();renderTracker();
  var j=$('jurisdiction');if(j)j.value=jurisdiction;
  toast('Switched to '+(activeCase()?activeCase().title:id)+' — cases stay separated.');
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
      var guide=(window.ELF2_GUIDANCE&&window.ELF2_GUIDANCE.respond(text))||null;
      if(guide){
        reply=guide;
        if(/\b\d{3}-\d{2}-\d{4}\b/.test(text)){
          chat=chat.map(function(m){return m.who==='you'?{who:m.who,text:m.text.replace(/\b\d{3}-\d{2}-\d{4}\b/g,'[SSN removed]'),ts:m.ts}:m;});
          recent=recent.map(function(x){return x.replace(/\b\d{3}-\d{2}-\d{4}\b/g,'[SSN removed]');});
        }
        typing.remove();
        chat.push({who:'elf',text:reply,ts:Date.now()});
        persistAll();renderChat();renderCase();refreshPacketDraft(false);
        if(settings.readAloud)speak(reply);
        return;
      }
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
         '<span class="muted small">'+esc(e.type||'file')+' · '+Math.round((e.size||0)/1024)+' KB · '+new Date(e.ts).toLocaleString()+(e.stored?' · original preserved on device'+(e.encrypted?' (encrypted)':''):' · fingerprint only')+'</span><br>'+
        (e.note?'<span class="muted">'+esc(e.note)+'</span><br>':'')+
        '<span class="mono small" style="word-break:break-all">SHA-256 '+esc(e.hash||'unavailable in this browser')+'</span>'+
        ((e.verifications||[]).length?'<br><span class="muted small">Re-verified: '+e.verifications.map(function(v){return new Date(v.ts).toLocaleString()+' '+(v.match?'MATCH':'MISMATCH');}).join('; ')+'</span>':'')+
         '</div>'+(e.stored?'<button type="button" class="btn btn-ghost btn-sm" data-ev-download="'+i+'">Download original</button>':'')+'<button type="button" class="btn btn-ghost btn-sm" data-ev-verify="'+i+'">Re-verify original</button>'+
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
  box.querySelectorAll('[data-ev-download]').forEach(function(b){
    b.addEventListener('click',function(){downloadOriginal(evidence[+b.getAttribute('data-ev-download')]);});});
  box.querySelectorAll('[data-ev-del]').forEach(function(b){
    b.addEventListener('click',function(){var it=evidence[+b.getAttribute('data-ev-del')];if(it&&it.id)idbDel(it.id);evidence.splice(+b.getAttribute('data-ev-del'),1);persistAll();renderCase();toast('Evidence entry + device original removed. Your own original file is untouched.');});
  });
  var q=$('evidence-quota');
  if(q&&navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(function(e){
    q.textContent='Device storage: '+Math.round((e.usage||0)/1048576)+' MB used of ~'+Math.round((e.quota||0)/1048576)+' MB available to this browser.';});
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
    persistAll();renderConsentLog();addTrackerFromPacket('approved');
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

function caseDataObject(id){
  if(id===activeCaseId)return{brainState:brainState,chat:chat,evidence:evidence,todos:todos,favs:favs,recent:recent,consentLog:consentLog,importedNotes:importedNotes,tracker:tracker,jurisdiction:jurisdiction};
  function L(k,f){return load('case:'+id+':'+k,f);}
  return{brainState:L('brain-state',null),chat:L('chat',[]),evidence:L('evidence',[]),todos:L('todos',[]),favs:L('favs',[]),recent:L('recent',[]),consentLog:L('consent-log',[]),importedNotes:L('imported-notes',[]),tracker:L('tracker',[]),jurisdiction:L('jurisdiction','NC')};
}
function backupObject(){
  var all={};cases.forEach(function(c){all[c.id]=caseDataObject(c.id);});
  return {elf2Backup:2,exported:new Date().toISOString(),cases:cases,activeCaseId:activeCaseId,caseData:all,settings:settings,
    note:'Evidence originals in IndexedDB are not inside this JSON; export chain-of-custody and download originals separately. Metadata/hashes included.'};
}
function restoreBackup(o){
  if(!o||(o.elf2Backup!==1&&o.elf2Backup!==2))throw new Error('not an ELF 2.0 backup');
  if(o.elf2Backup===1){ /* legacy single case */
    cases=[{id:'case-1',title:'Case 1 (restored)',created:Date.now(),modified:Date.now(),status:'active'}];
    activeCaseId='case-1';brainState=o.brainState||null;chat=o.chat||[];evidence=o.evidence||[];
    todos=o.todos||[];favs=o.favs||[];recent=o.recent||[];consentLog=o.consentLog||[];
    importedNotes=o.importedNotes||[];tracker=[];jurisdiction='NC';
    settings=o.settings||settings;
  }else{
    if(!Array.isArray(o.cases)||!o.cases.length||!o.caseData)throw new Error('incomplete backup: cases missing');
    cases=o.cases;activeCaseId=o.activeCaseId||cases[0].id;settings=o.settings||settings;
    cases.forEach(function(c){var d=o.caseData[c.id]||{};
      save('case:'+c.id+':brain-state',d.brainState||null);save('case:'+c.id+':chat',d.chat||[]);
      save('case:'+c.id+':evidence',d.evidence||[]);save('case:'+c.id+':todos',d.todos||[]);
      save('case:'+c.id+':favs',d.favs||[]);save('case:'+c.id+':recent',d.recent||[]);
      save('case:'+c.id+':consent-log',d.consentLog||[]);save('case:'+c.id+':imported-notes',d.importedNotes||[]);
      save('case:'+c.id+':tracker',d.tracker||[]);save('case:'+c.id+':jurisdiction',d.jurisdiction||'NC');});
    loadCaseData();
  }
  consentApproval=null;ensureState();persistAll();applySettings();renderChat();renderCase();renderCases();renderTracker();refreshPacketDraft(true);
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

/* ---------- master: cases / scan / tracker / templates / lock ---------- */
var STATES=['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','PR','GU','VI','AS','MP','US'];
function renderCases(){
  var sel=$('case-select');if(!sel)return;
  sel.innerHTML=cases.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===activeCaseId?' selected':'')+'>'+esc(c.title)+(c.status==='archived'?' (archived)':'')+'</option>';}).join('');
  $('case-title').value=activeCase()?activeCase().title:'';
  $('case-note').textContent=cases.length+' case(s) on this device. Active: '+(activeCase()?activeCase().title:'')+'. Chat, evidence, tracker and scan never merge across cases.';
}
function storyText(){
  var st=ensureState()||{},f=st.facts||{};
  return chat.filter(function(m){return m.who==='you';}).map(function(m){return m.text;}).join('\n')+
    '\n'+[f.when,f.where,f.what,f.who,f.witnesses,f.evidence,f.outcome].filter(Boolean).join('\n');
}
function runScan(){
  if(!window.ELF2Master){toast('Master engine did not load — reload.',true);return;}
  jurisdiction=$('jurisdiction').value||'NC';persistAll();
  var scan=window.ELF2Master.scanViolations(storyText(),{jurisdiction:jurisdiction,
    evidence:evidence.map(function(e){return e.name+' SHA-256 '+(e.hash||'').slice(0,12)+'…';})});
  lastScan=scan;lastScanQuery=window.ELF2Master.lawLibraryQuery(jurisdiction,scan);
  $('law-library-link').href=lastScanQuery.humanUrl;
  var box=$('scan-box');
  if(!scan.results.length){
    box.innerHTML='<div class="empty">No potential violation matched on current facts. That can mean no violation, or missing facts. Missing: '+esc(scan.narrative.missing.join('; ')||'none')+'. ELF does not invent a violation.</div>';
  }else{
    box.innerHTML='<p class="small muted">'+esc(scan.disclaimer)+' Law Library query (keywords only): <a href="'+esc(lastScanQuery.humanUrl)+'" target="_blank" rel="noopener">'+esc(lastScanQuery.humanUrl)+'</a></p>'+
    (scan.narrative.emergency?'<p><strong>Emergency?</strong> If anyone is in immediate danger, call 911 first. ELF is paperwork help, not emergency response.</p>':'')+
    (scan.narrative.contradictions.length?'<p class="small"><strong>Clarify:</strong> '+esc(scan.narrative.contradictions.join(' '))+'</p>':'')+
    '<ul class="list">'+scan.results.slice(0,8).map(function(r){
      return '<li><div class="grow"><strong>Potential: '+esc(r.name)+'</strong> <span class="tag">'+esc(r.classification)+'</span><br>'+
      '<span class="muted small">'+esc(r.category)+' · '+esc(r.levels.join('/'))+' · why: '+esc(r.why.join('; '))+'</span><br>'+
      '<span class="muted">Provision: '+esc(r.provision)+'</span><br>'+
      '<span class="muted small">Source: <a href="'+esc(r.citationSource)+'" target="_blank" rel="noopener">'+esc(r.citationSource)+'</a> ('+esc(r.authorityLabel)+'; '+esc(r.sourceDate)+')</span><br>'+
      '<span class="muted small">Supporting facts: '+esc(r.supportingFacts.join(' ')||'[none quoted]')+'</span><br>'+
      '<span class="muted small">Unestablished: '+esc(r.unestablished.slice(0,4).join('; '))+'</span><br>'+
      '<span class="muted small">Evidence missing: '+esc(r.evidenceMissing.slice(0,4).join(', '))+'</span><br>'+
      '<span class="muted small">Causer: '+esc(r.responsibility.causer)+' · Who can fix: '+esc(r.responsibility.fixer)+'</span><br>'+
      '<span class="muted small">Next proportionate step: L'+r.pathway.recommendedLevel+' '+esc(r.pathway.recommendedStep)+' — '+esc(r.pathway.why)+'</span>'+
      (r.alike.length?'<br><span class="muted small">Alike: '+esc(r.alike.map(function(a){return a.name;}).join(', '))+'</span>':'')+
      '</div></li>';}).join('')+'</ul>';
  }
  var graph=window.ELF2Master.caseGraph({people:scan.narrative.people.concat(scan.narrative.names),
    events:timelineItems(),evidence:evidence,violations:scan.results,communications:tracker,
    deadlines:todos.filter(function(t){return t.due;}).map(function(t){return t.due+' '+t.text;})});
  $('graph-box').textContent='Case graph (this case only): '+graph.nodes.length+' nodes, '+graph.edges.length+' links. '+graph.rule;
  /* fetch Law Library index with issue slugs only; offline fallback is catalog above */
  if(window.fetch&&lastScanQuery.issues.length){
    fetch(lastScanQuery.dataUrl).then(function(r){return r.ok?r.json():[];}).then(function(records){
      var hits=window.ELF2Master.filterLawIndex(Array.isArray(records)?records:(records.records||[]),jurisdiction,lastScanQuery.issues);
      if(hits.length)box.innerHTML+='<p class="small muted">Law Library '+esc(jurisdiction)+'+federal candidates: '+hits.slice(0,6).map(function(h){return esc(h.citation||h.title||h.id);}).join(' · ')+'</p>';
    }).catch(function(){box.innerHTML+='<p class="small muted">Law Library fetch unavailable offline — catalog scan above still works; verify citations when online.</p>';});
  }
  return scan;
}
function renderTracker(){
  var box=$('tracker-box');if(!box)return;
  box.innerHTML=tracker.length?'<ul class="list">'+tracker.map(function(r,i){
    return '<li><div class="grow"><strong>'+esc(r.purpose||r.command||'Communication')+'</strong> <span class="tag">'+esc(r.status)+'</span><br>'+
    '<span class="muted small">To: '+esc(r.recipient||'[recipient]')+(r.organization?' · '+esc(r.organization):'')+
    '<br>Prepared: '+esc(r.preparedTs||'')+(r.approvedTs?' · approved '+esc(r.approvedTs):'')+(r.handoffTs?' · handoff '+esc(r.handoffTs):'')+
    (r.deadline?'<br>Deadline: '+esc(r.deadline):'')+(r.followUpDate?' · follow-up '+esc(r.followUpDate):'')+
    (r.response?'<br>Response: '+esc(r.response):'')+
    '<br>Next: '+esc(window.ELF2Master?window.ELF2Master.trackerNext(r):r.nextAction)+'</span></div>'+
    '<button type="button" class="btn btn-ghost btn-sm" data-track-response="'+i+'">Log response</button>'+
    '<button type="button" class="btn btn-ghost btn-sm" data-track-del="'+i+'">Delete</button></li>';}).join('')+'</ul>'
    :'<div class="empty">No communications tracked yet. Build a resolution email, approve the exact draft, and ELF tracks deadline/response/next step.</div>';
  box.querySelectorAll('[data-track-response]').forEach(function(b){b.addEventListener('click',function(){
    var r=tracker[+b.getAttribute('data-track-response')];
    var resp=window.prompt('Paste/summarize the response (or leave blank for no response):','');
    if(resp===null)return;
    r.response=resp;r.responseTs=new Date().toISOString();
    var f=window.ELF2Master.followUpIntelligence(resp);r.status=resp?'response-logged':'awaiting-response';r.nextAction=f.next;
    persistAll();renderTracker();toast('Response logged: '+f.type+'. Next: '+f.next);});});
  box.querySelectorAll('[data-track-del]').forEach(function(b){b.addEventListener('click',function(){
    tracker.splice(+b.getAttribute('data-track-del'),1);persistAll();renderTracker();});});
}
function addTrackerFromPacket(status){
  if(!window.ELF2Master)return;
  var f=packetFields();
  tracker.unshift(window.ELF2Master.trackerRecord({recipient:f.to,purpose:f.subject,
    command:$('email-command')?$('email-command').value:'',tone:$('email-tone')?$('email-tone').value:'',
    requestedResolution:'',deadline:$('email-deadline')?$('email-deadline').value:'',
    followUpDate:$('email-deadline')?$('email-deadline').value:'',status:status||'prepared',
    approvedTs:status==='approved'?new Date().toISOString():''}));
  persistAll();renderTracker();
}
/* IndexedDB evidence originals */
function idb(){
  return new Promise(function(res,rej){
    if(!window.indexedDB){rej(new Error('IndexedDB unavailable'));return;}
    var req=indexedDB.open('elf2-evidence',1);
    req.onupgradeneeded=function(){req.result.createObjectStore('files',{keyPath:'id'});};
    req.onsuccess=function(){res(req.result);};req.onerror=function(){rej(req.error);};
  });
}
function idbPut(rec){return idb().then(function(db){return new Promise(function(res,rej){
  var tx=db.transaction('files','readwrite');tx.objectStore('files').put(rec);
  tx.oncomplete=res;tx.onerror=function(){rej(tx.error);};});});}
function idbGet(id){return idb().then(function(db){return new Promise(function(res,rej){
  var rq=db.transaction('files').objectStore('files').get(id);
  rq.onsuccess=function(){res(rq.result);};rq.onerror=function(){rej(rq.error);};});});}
function idbDel(id){return idb().then(function(db){return new Promise(function(res,rej){
  var tx=db.transaction('files','readwrite');tx.objectStore('files').delete(id);
  tx.oncomplete=res;tx.onerror=function(){rej(tx.error);};});}).catch(function(){});}
function bufToB64(buf){var u=new Uint8Array(buf),s='';for(var i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function b64ToBuf(b64){var bin=atob(b64),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;}
function storeOriginal(file,item){
  if(!$('evidence-store').checked)return Promise.resolve(false);
  return file.arrayBuffer().then(function(buf){
    if($('evidence-encrypt').checked){
      var pass=window.prompt('Passphrase to encrypt this original (8+ chars). ELF cannot recover it:');
      if(!pass||pass.length<8){toast('Encryption cancelled — original not stored, fingerprint logged.',true);return false;}
      return window.ELF2Draft.encryptBackup(bufToB64(buf),pass).then(function(enc){
        item.stored=true;item.encrypted=true;
        return idbPut({id:item.id,caseId:activeCaseId,name:file.name,type:file.type,encrypted:enc}).then(function(){return true;});});
    }
    item.stored=true;item.encrypted=false;
    return idbPut({id:item.id,caseId:activeCaseId,name:file.name,type:file.type,blob:new Blob([buf],{type:file.type})}).then(function(){return true;});
  }).catch(function(e){toast('Original storage failed ('+e.message+') — fingerprint logged, keep your original.',true);return false;});
}
function downloadOriginal(item){
  idbGet(item.id).then(function(rec){
    if(!rec){toast('Original not in device storage (maybe erased/cleared). Fingerprint log remains.',true);return;}
    function saveBlob(blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=item.name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);}
    if(rec.encrypted){
      var pass=window.prompt('Passphrase for this encrypted original:');if(!pass)return;
      window.ELF2Draft.decryptBackup(rec.encrypted,pass).then(function(b64){saveBlob(new Blob([b64ToBuf(b64)],{type:item.type}));})
        .catch(function(){toast('Wrong passphrase — original not decrypted.',true);});
    }else saveBlob(rec.blob);
  });
}
/* app lock */
var lockTimer=null;
function lockVerifier(pass){return window.ELF2Draft.encryptBackup('elf2-lock-ok',pass);}
function showLock(){$('lock-overlay').hidden=false;$('lock-overlay').style.display='grid';$('lock-pass').focus();}
function hideLock(){$('lock-overlay').hidden=true;$('lock-overlay').style.display='none';armLock();}
function armLock(){
  clearTimeout(lockTimer);
  var mins=settings.lockMinutes||0;
  if(mins>0&&load('lock-verifier',null))lockTimer=setTimeout(showLock,mins*60000);
}

/* ---------- wiring ---------- */
function init(){
  applySettings();ensureState();renderChat();renderCase();refreshPacketDraft(false);
  /* master init */
  persistAll();
  $('jurisdiction').innerHTML=STATES.map(function(x){return '<option'+(x===jurisdiction?' selected':'')+'>'+x+'</option>';}).join('');
  if(window.ELF2Master){
    $('email-command').innerHTML=Object.keys(window.ELF2Master.EMAIL_COMMANDS).map(function(k){
      return '<option value="'+k+'">'+k+' — '+esc(window.ELF2Master.EMAIL_COMMANDS[k])+'</option>';}).join('');
    $('template-kind').innerHTML=window.ELF2Master.TEMPLATES.map(function(k){return '<option>'+k+'</option>';}).join('');
  }
  renderCases();renderTracker();
  if(!settings.onboarded)$('onboarding').hidden=false;
  $('onboarding-done').addEventListener('click',function(){settings.onboarded=true;persistAll();$('onboarding').hidden=true;$('chat-input').focus();});
  $('onboarding-skip').addEventListener('click',function(){settings.onboarded=true;persistAll();$('onboarding').hidden=true;});
  $('case-select').addEventListener('change',function(){switchCase(this.value);});
  $('case-new').addEventListener('click',function(){
    var id='case-'+Date.now().toString(36);
    cases.push({id:id,title:'Case '+(cases.length+1),created:Date.now(),modified:Date.now(),status:'active'});
    switchCase(id);});
  $('case-rename').addEventListener('click',function(){
    var t=$('case-title').value.trim();if(!t)return;activeCase().title=t;persistAll();renderCases();toast('Case renamed.');});
  $('case-archive').addEventListener('click',function(){
    var c=activeCase();c.status=c.status==='archived'?'active':'archived';persistAll();renderCases();
    toast(c.title+' '+(c.status==='archived'?'archived (data kept, separated).':'restored.'));});
  $('case-delete').addEventListener('click',function(){
    if(cases.length<2){toast('Keep at least one case. Erase all data in Help instead.',true);return;}
    var c=activeCase();
    askConfirm('Delete '+c.title+' and its chat/evidence/tracker on this device? Other cases untouched. This cannot be undone.',function(){
      evidence.forEach(function(e){if(e.id)idbDel(e.id);});
      Object.keys(localStorage).filter(function(k){return k.indexOf(NS+'case:'+c.id+':')===0;}).forEach(function(k){localStorage.removeItem(k);});
      cases=cases.filter(function(x){return x.id!==c.id;});
      activeCaseId=cases[0].id;loadCaseData();ensureState();persistAll();
      renderChat();renderCase();renderCases();renderTracker();refreshPacketDraft(true);toast('Case deleted. Other cases untouched.');});});
  $('scan-btn').addEventListener('click',runScan);
  $('scan-copy').addEventListener('click',function(){
    if(!lastScan)runScan();
    copyText(window.ELF2Master.structuredReport(lastScan,lastScanQuery),'Structured Recognize+Resolve report copied.');});
  $('jurisdiction').addEventListener('change',function(){jurisdiction=this.value;persistAll();});
  $('email-build').addEventListener('click',function(){
    var top=lastScan&&lastScan.results[0];
    var r=window.ELF2Master.buildResolutionEmail({command:$('email-command').value,tone:$('email-tone').value,
      name:$('draft-name')?$('draft-name').value:'',to:$('packet-to').value||($('draft-to')?$('draft-to').value:''),
      subject:$('packet-subject').value,facts:storyText().slice(0,4000),
      outcome:$('draft-outcome')?$('draft-outcome').value:'',provision:top?top.provision:'',
      deadline:$('email-deadline').value});
    if(!r.ok){toast(r.text,true);return;}
    var bad=window.ELF2Draft.guardScan(r.text);if(bad.length){toast('Blocked by guards: '+bad.join('; '),true);return;}
    $('packet-body').value=r.text;invalidateConsent('resolution email built');updateHandoff();
    addTrackerFromPacket('prepared');
    toast('Resolution email built into exact draft. Read every word, then consent. ELF sends nothing.');});
  $('template-build').addEventListener('click',function(){
    var r=window.ELF2Master.buildTemplate($('template-kind').value,{name:$('draft-name').value,to:$('packet-to').value,
      subject:$('packet-subject').value,facts:storyText().slice(0,4000),outcome:$('draft-outcome').value,
      evidence:evidence.map(function(e){return e.name+' SHA-256 '+(e.hash||'');}).join('; ')});
    $('packet-body').value=r.text;invalidateConsent('template built');updateHandoff();
    toast('Template built into exact draft. Placeholders stay [bracketed].');});
  $('todo-ics').addEventListener('click',function(){
    var lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ELF 2.0//Reminders//EN'];
    todos.filter(function(t){return t.due&&!t.done;}).forEach(function(t,i){
      lines.push('BEGIN:VEVENT','UID:elf2-'+activeCaseId+'-'+i+'@elf2','DTSTART;VALUE=DATE:'+t.due.replace(/-/g,''),
        'SUMMARY:'+t.text.replace(/[\n,;]/g,' '),'END:VEVENT');});
    lines.push('END:VCALENDAR');
    download('elf2-reminders.ics',lines.join('\r\n'),'text/calendar');toast('Calendar reminders exported (.ics).');});
  /* lock */
  $('lock-minutes').value=String(settings.lockMinutes||0);
  $('lock-minutes').addEventListener('change',function(){settings.lockMinutes=+this.value;persistAll();armLock();});
  $('lock-set').addEventListener('click',function(){
    var pass=window.prompt('Set ELF 2.0 lock passphrase (8+ chars). Cannot be recovered:');
    if(!pass||pass.length<8){toast('Lock not set — passphrase too short.',true);return;}
    lockVerifier(pass).then(function(v){save('lock-verifier',v);armLock();toast('App lock set. Lock now or set inactivity minutes.');});});
  $('lock-now').addEventListener('click',function(){
    if(!load('lock-verifier',null)){toast('Set a lock passphrase first.',true);return;}showLock();});
  $('lock-unlock').addEventListener('click',function(){
    var v=load('lock-verifier',null);if(!v){hideLock();return;}
    window.ELF2Draft.decryptBackup(v,$('lock-pass').value).then(function(pt){
      if(pt==='elf2-lock-ok'){$('lock-pass').value='';hideLock();toast('Unlocked.');}
      else $('lock-note').textContent='Wrong passphrase.';
    }).catch(function(){$('lock-note').textContent='Wrong passphrase.';});});
  $('lock-pass').addEventListener('keydown',function(e){
    if(e.key==='Enter')$('lock-unlock').click();
    if(e.key==='Escape'&&!$('lock-recovery').hidden)$('lock-recovery-cancel').click();});
  /* unlock recovery: forgot passphrase must never be a dead-end, and never
     a silent delete. Export-first offered; start-fresh needs typed ERASE
     plus a second confirmation; wipe touches ONLY elf2: keys + the
     elf2-evidence vault. Classic ELF and all other storage untouched. */
  function wipeElf2Data(){
    Object.keys(localStorage).filter(function(k){return k.indexOf(NS)===0;})
      .forEach(function(k){localStorage.removeItem(k);});
    if(window.indexedDB)indexedDB.deleteDatabase('elf2-evidence');
    cases=[{id:'case-1',title:'Case 1',created:Date.now(),modified:Date.now(),status:'active'}];activeCaseId='case-1';
    brainState=null;chat=[];evidence=[];todos=[];favs=[];recent=[];consentLog=[];importedNotes=[];tracker=[];jurisdiction='NC';
    settings={text:'normal',motion:'auto',readAloud:false,onboarded:false,lockMinutes:0};
    ensureState();persistAll();applySettings();renderChat();renderCase();renderCases();renderTracker();refreshPacketDraft(true);
  }
  $('lock-forgot').addEventListener('click',function(){
    $('lock-recovery').hidden=false;$('lock-export').focus();});
  $('lock-recovery-cancel').addEventListener('click',function(){
    $('lock-recovery').hidden=true;$('lock-erase-confirm').value='';
    $('lock-erase').disabled=true;$('lock-recovery-note').textContent='';
    $('lock-pass').focus();});
  $('lock-export').addEventListener('click',function(){
    var pass=window.prompt('Choose a passphrase for the encrypted backup (8+ characters). ELF cannot recover it:');
    if(!pass||pass.length<8){$('lock-recovery-note').textContent='Encrypted backup cancelled — passphrase too short. Nothing was erased.';return;}
    window.ELF2Draft.encryptBackup(JSON.stringify(backupObject()),pass).then(function(json){
      download('elf2-encrypted-backup.json',json,'application/json');
      $('lock-recovery-note').textContent='Encrypted backup downloaded. Keep that file and its passphrase safe — then you can start fresh below and restore the backup after. Evidence originals in the vault are not inside that file.';
    }).catch(function(){$('lock-recovery-note').textContent='Backup failed — nothing was erased. Try again, or start fresh only if you accept losing this data.';});});
  $('lock-erase-confirm').addEventListener('input',function(){
    $('lock-erase').disabled=this.value.trim()!=='ERASE';});
  $('lock-erase').addEventListener('click',function(){
    if($('lock-erase-confirm').value.trim()!=='ERASE'){
      $('lock-recovery-note').textContent='Not erased. Type ERASE exactly to confirm starting fresh.';return;}
    askConfirm('Start fresh? This erases ONLY ELF 2.0 data in this browser (chat, case file, evidence log and vault, settings, and the lock). Classic ELF and everything else stay untouched. Without a backup you already saved, erased data cannot be recovered.',function(){
      wipeElf2Data();
      $('lock-erase-confirm').value='';$('lock-erase').disabled=true;
      $('lock-recovery').hidden=true;$('lock-pass').value='';$('lock-note').textContent='';
      hideLock();toast('Started fresh. ELF 2.0 data in this browser was erased; restore a backup anytime from Help.');
    });});
  ['click','keydown','touchstart'].forEach(function(ev){document.addEventListener(ev,function(){
    if($('lock-overlay').hidden)armLock();},{passive:true});});
  armLock();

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
    todos.unshift({text:v,done:false,ts:Date.now(),due:$('todo-due').value||'',priority:$('todo-priority').value||'normal',source:'user-entered'});$('todo-input').value='';$('todo-due').value='';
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
        if(h&&evidence.some(function(e){return e.hash===h;}))toast('Duplicate detected: '+f.name+' hash matches an existing evidence item.',true);
        var item={id:'ev-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),caseId:activeCaseId,name:f.name,size:f.size,type:f.type,hash:h,note:note,tags:note?note.split(',').map(function(x){return x.trim();}).filter(Boolean):[],ts:Date.now(),acquiredTs:Date.now(),custody:'original preserved on user device if stored; never uploaded; ELF never alters originals',verifications:[],stored:false,encrypted:false,
          labels:{original:'user file',extracted:'none yet',userNote:note||'',aiInterpretation:'none — scan labels potential only'}};
        evidence.unshift(item);
        return storeOriginal(f,item);
      });
    })).then(function(){
      $('evidence-file').value='';$('evidence-note').value='';
      persistAll();renderCase();
      toast('Evidence logged with SHA-256'+($('evidence-store').checked?' and original preserved on this device':'')+'. Nothing was uploaded.');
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
      note:'Evidence inventory + fingerprints; originals preserved on device where stored=true, never uploaded, never altered by ELF.',
      evidence:evidence},null,2),'application/json');
    toast('Chain-of-custody metadata exported.');
  });
  var manifestBtn=$('export-manifest');
  if(manifestBtn)manifestBtn.addEventListener('click',function(){
    var lines=['ELF 2.0 EVIDENCE MANIFEST','Exported: '+new Date().toISOString(),
      'Originals preserved on device where stored=true; never uploaded, never altered by ELF.',
      'Fact stages: allegation -> source named -> corroboration checked -> verified / disputed / unverified.',''];
    if(!evidence.length)lines.push('(no evidence logged yet)');
    evidence.forEach(function(e,i){
      lines.push((i+1)+'. '+(e.name||e.title||'unnamed')+' | logged: '+(e.added||e.date||'unknown')+
        ' | SHA-256: '+(e.hash||e.sha256||'not fingerprinted')+' | source: '+(e.source||'user-supplied')+
        ' | linked issue: '+(e.issue||e.tag||'unlinked')+' | stored on device: '+(e.stored?'yes':'no'));
    });
    download('elf2-evidence-manifest.txt',lines.join('\n'),'text/plain');
    toast('Evidence manifest exported.');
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
      wipeElf2Data();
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

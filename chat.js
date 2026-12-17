/* ELF chat-first main page — just a chat with someone.
   Persona: elf on your shoulder, in the manner that works: calm, plain,
   tracks / answers / moves the ball, owns limits honestly, one-tap
   decisions, daily updates, never "nothing can be done", context over
   clipping, legitimate channels only, email-only honored, advocacy vs
   forecast kept separate. Client engine now; cloud Singularity brain is
   labeled design, never claimed live. No pending-case details anywhere. */
(function(){
'use strict';var C=window.CaseAdvocate;
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* Isolated spaces, same as full system: signed-in profile vs general session. */
var sessionId=null;try{sessionId=sessionStorage.getItem('elf:v2:general-session-id');
 if(!sessionId){sessionId='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);sessionStorage.setItem('elf:v2:general-session-id',sessionId);}}catch(e){sessionId='s-ephemeral';}
var user=null;try{var ap=localStorage.getItem('elf:v2:active-profile');
 if(ap){var sp=C.createIsolatedStore(localStorage,ap).get('profile');
  if(sp&&sp.email)user=Object.assign(C.legalIdentity(sp),{attestation:sp.attestation});}}catch(e){}
function scopeId(){return C.scopeIdFor(user,sessionId);}
function store(){return C.createIsolatedStore(user?localStorage:sessionStorage,scopeId());}

var cur=null,pendingOffer=false,mode=null;
function ensureCase(){
 if(!cur){cur=C.newCase({name:user?(user.legalName||user.name||''):'',email:user?user.email:'',emailOnly:user?user.emailOnly:true,eventDate:'',eventPlace:'',vent:'',people:'',outcome:'',excluded:'',sessionId:sessionId},user);
  cur.scopeId=scopeId();}
 return cur;}
function save(){if(cur){cur.scopeId=scopeId();try{store().set('case',cur.caseNumber,cur);}catch(e){}}}
function say(who,text,cls){var d=document.createElement('div');d.className='chatmsg '+(cls||'');
 d.innerHTML='<b>'+esc(who)+'</b><p>'+esc(text).replace(/\n/g,'<br>')+'</p>';$('chat-log').appendChild(d);
 d.scrollIntoView({block:'end',behavior:'smooth'});return d;}
function taps(options){var d=document.createElement('div');d.className='taps';
 options.forEach(function(o){var b=document.createElement('button');b.type='button';b.textContent=o.label;
  b.onclick=function(){d.remove();o.go();};d.appendChild(b);});
 $('chat-log').appendChild(d);d.scrollIntoView({block:'end'});}

function packageCard(){
 var c=ensureCase(),m=C.crossReference(c.intake),v=(C.matchViolations?C.matchViolations(c):[]);
 var home=C.secretaryHome?C.secretaryHome(c):null;
 var el=$('chat-package');
 el.innerHTML='<div class="card nextcard"><h3>📦 Your package, organized under this chat — '+esc(c.caseNumber)+'</h3>'
 +'<p><b>Tracked:</b> '+(c.evidence.length)+' evidence item(s), '+(c.updates?c.updates.length:0)+' update(s) filed, ledger '+(c.ledger.length)+' entr'+(c.ledger.length===1?'y':'ies')+' in real states (drafted → approved → sent → replied → closed). Nothing fake-sent, ever.</p>'
 +'<p><b>Avenues that may apply ('+m.length+'):</b> '+esc(m.slice(0,5).map(function(x){return x.avenue.name;}).join(' · ')||'tell me more and I will cross-reference')+'</p>'
 +(v.length?'<p><b>Violations matched ('+v.length+'):</b> '+esc(v.slice(0,4).map(function(x){return x.violation.name;}).join(' · '))+'</p>':'')
 +(home?'<p><b>Next best action:</b> '+esc(home.owedByUser[0]||'Nothing owed by you right now.')+' '+(home.path?esc(home.path.message):'')+'</p>':'')
 +'<p><a class="chatbtn" href="system.html#case">Open my case in full ELF system →</a> '
 +'<a class="chatbtn ghost" href="system.html#packet">Packet &amp; waves</a></p>'
 +'<p class="small">Advocacy drafts and honest forecast stay separate: I will draft strong, and I will tell you the real odds straight, labeled speculation. Sending or signing needs sign-in for legal purposes and your yes on the exact text.</p></div>';
 el.scrollIntoView({block:'end',behavior:'smooth'});}

function signInPrompt(why){
 say('🧝 ELF','That step is legal, so it needs sign-in: '+why+'. General chatting, organizing, and case law stay open with no sign-in. Sign-in is attestation — these are your facts, your evidence, you are the filer of record — and your contact preference is honored, email-only included. I will never invent a phone number for you; if a form demands one you will not give, we stop that form and use another legitimate route.');
 taps([{label:'Sign in in the full ELF system',go:function(){location.href='system.html';}},
       {label:'Keep chatting general for now',go:function(){say('🧝 ELF','Done. We keep organizing here. Nothing sends, nothing signs, until you say so.');}}]);}

function classify(msg){
 var m=msg.toLowerCase();
 if(mode){var md=mode;mode=null;return md;}
 if(/^(hi|hey|hello|yo)\b/.test(m)&&msg.length<40)return 'greet';
 if(/\b(send it|send the|file it|email them|sign it)\b/.test(m))return 'send';
 if(/\b(save my case|save this|sign in)\b/.test(m))return 'save';
 if(/\b(daily|briefing|update me)\b/.test(m))return 'daily';
 if(/\b(what'?s next|what next|where.*stand|status)\b/.test(m))return 'next';
 if(/\b(reply|replied|record number|closed|denied|refused|appointment|hearing|viewing)\b/.test(m)&&msg.length<300)return 'update';
 if(/\b(evidence|screenshot|photo|video|bodycam|recording|document|witness)\b/.test(m)&&/\b(have|got|found|add|here|new)\b/.test(m))return 'evidence';
 if((/\?/.test(msg)||/\b(what|how|can|does|is it|case law|precedent|statute|law)\b/.test(m))&&msg.length<220)return 'caselaw';
 return 'rant';}

function handle(msg){
 ensureCase();
 var kind=classify(msg);
 if(kind==='greet'){say('🧝 ELF','Hey. I am right here on your shoulder. Rant what happened, ask me case law, drop evidence, or tell me an update — I will track it, answer plain, and move the ball. Happening right now? Tap Record now up top and I solve live while it records.');return;}
 if(kind==='send'||kind==='save'){
   if(!C.attested(user)){signInPrompt(kind==='send'?'sending in your name':'saving your personal case file');return;}
   say('🧝 ELF','You are signed in and attested. I prepared it in the full system where you approve the exact recipient, subject, and body — that approval is logged, and nothing sends before your yes.');
   taps([{label:'Open packet & consent gate',go:function(){location.href='system.html#packet';}}]);return;}
 if(kind==='daily'){
   if(C.dailyBriefing){var db=C.dailyBriefing(cur);say('🧝 ELF',db.text);}
   else say('🧝 ELF','Daily briefing lives in the full system ledger. Tell me any reply or date and I file it for today\'s update.');
   taps([{label:'Open ledger & daily briefing',go:function(){location.href='system.html#manager';}}]);return;}
 if(kind==='next'){
   var r=C.botReply(msg,cur,user,false);say('🧝 ELF',r.text);
   taps([{label:'Build my package',go:packageCard},{label:'Open full ELF system',go:function(){location.href='system.html';}}]);return;}
 if(kind==='update'||kind==='evidence'){
   var u=C.informUpdate(cur,msg);save();say('🧝 ELF',u.text);
   say('🧝 ELF','Tracked. Context kept, nothing clipped. If a door closed, that is not the end — the next avenue is already in the path. "Nothing can be done" is never my final answer.');
   taps([{label:'See my package',go:packageCard},{label:'Keep informing ELF',go:function(){$('chat-input').focus();}}]);return;}
 if(kind==='caselaw'){
   var hits=C.searchViolations?C.searchViolations(msg.replace(/[?]/g,'')):[];
   var r2=C.botReply(msg,cur,user,false);
   if(hits.length&&C.expertAnalysis){
     var tmp=C.newCase(Object.assign({},cur.intake,{vent:(cur.intake.vent||'')+' '+msg}),user);
     var ea=C.expertAnalysis(tmp,hits[0].id);
     say('🧝 ELF','Case law, plain first: '+hits[0].name+' — elements, evidence, precedent on both sides, and course of action are mapped. Lawyer talk with plain English under every part is right below. Honest limit: general legal information, not advice on your specific situation.');
     say('⚖️ ELF expert analysis',ea.text);
   }else{say('🧝 ELF',r2.text);}
   taps([{label:'Open law & cross-reference',go:function(){location.href='system.html#xref';}},
         {label:'Rant my facts instead',go:function(){mode='rant';say('🧝 ELF','Go. Your words, messy is fine. I organize after.');$('chat-input').focus();}}]);
   return;}
 /* rant — the main door */
 var r3=C.botReply(msg,cur,user,pendingOffer);
 if(r3.build){pendingOffer=false;say('🧝 ELF',r3.text);packageCard();save();return;}
 pendingOffer=!!r3.offer;save();say('🧝 ELF',r3.text);
 if(r3.offer){taps([
   {label:'Yes — build my package',go:function(){pendingOffer=false;say('You','Yes — build my package');packageCard();save();}},
   {label:'Not yet — keep venting',go:function(){pendingOffer=false;say('🧝 ELF','Good. Keep going. I am filing every word with context, not clipping you.');$('chat-input').focus();}}]);}}

$('chat-form').addEventListener('submit',function(e){e.preventDefault();
 var v=$('chat-input').value.trim();if(!v)return;$('chat-input').value='';
 say('You',v,'mine');handle(v);});
$('chat-input').addEventListener('keydown',function(e){
 if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('chat-form').requestSubmit();}});
document.querySelectorAll('#chat-chips [data-chip]').forEach(function(b){
 b.onclick=function(){var k=b.dataset.chip;
  if(k==='next'){say('You',"What's next?");handle("what's next");}
  else if(k==='daily'){say('You','Daily update');handle('daily briefing');}
  else{mode=k;
   say('🧝 ELF',{rant:'Go. Rant it all — who, what, when, where. Angry is fine, typos are fine. I organize behind the chat and keep your words with context.',
    caselaw:'Ask me. A statute, a precedent, "can they do that?" — I answer lawyer-logic with plain English under it, both sides, honest limits.',
    evidence:'Tell me what you have — screenshot, video, photo, document, witness. What it shows and when. It stays on your device unless you approve sending it.',
    update:'Inform me: a reply landed, a record number, a refusal, a date set. I file it, update the ledger, and re-plan the next step.'}[k]);
   $('chat-input').focus();}};});

if(user)$('chat-state').textContent='Signed in as '+(user.legalName||user.name)+' — your isolated profile space. Contact preference honored: '+(user.contactPreference||'email-only')+'.';
say('🧝 ELF','Hey. I am ELF, the elf on your shoulder — EMPIRE LAW (PRE-LAW) FIRM, fully pro bono. Just talk to me like a person.\n\nRant what happened and I organize it into a case behind this chat. Ask case law and I answer plain, both sides. Drop evidence or an update and I track it. I always know the next step, I move the ball, and I tell you my limits honestly.\n\nHappening right now? Tap 🔴 Record now. Already happened? Start ranting.');
taps([{label:'😤 Rant — this happened',go:function(){document.querySelector('[data-chip="rant"]').click();}},
      {label:'⚖️ Ask case law',go:function(){document.querySelector('[data-chip="caselaw"]').click();}},
      {label:'Open full ELF system',go:function(){location.href='system.html';}}]);
try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');}catch(e){}
})();

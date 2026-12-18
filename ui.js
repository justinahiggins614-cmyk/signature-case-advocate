(function(){
'use strict';var C=window.CaseAdvocate;
function $(id){return document.getElementById(id);}function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* Privacy isolation: signed-in profile space (local, namespaced) vs general
   session space (session storage, namespaced). Nothing crosses users/sessions. */
var sessionId=null;try{sessionId=sessionStorage.getItem('elf:v2:general-session-id');
 if(!sessionId){sessionId='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);sessionStorage.setItem('elf:v2:general-session-id',sessionId);}}catch(e){sessionId='s-ephemeral';}
function migrateLegacy(){try{var legacy=null;try{legacy=JSON.parse(localStorage.getItem('sca-user')||'null');}catch(e){}
 var keys=[];for(var i=0;i<localStorage.length;i++)keys.push(localStorage.key(i));
 if(legacy&&legacy.email){var pid=C.profileIdFor(legacy),st=C.createIsolatedStore(localStorage,pid);
  if(!st.get('profile'))st.set('profile',null,Object.assign(C.legalIdentity(legacy),{attestation:legacy.attestation}));
  keys.forEach(function(k){if(k&&k.indexOf('sca-case-')===0){try{var c=JSON.parse(localStorage.getItem(k)||'null');
   if(c&&c.owner&&c.owner.email===legacy.email){c.scopeId=pid;st.set('case',c.caseNumber,c);}}catch(e){}}});}
 keys.forEach(function(k){if(k==='sca-user'||k==='elf-recordings-meta'||(k&&k.indexOf('sca-case-')===0))localStorage.removeItem(k);});
 }catch(e){}}
migrateLegacy();
var user=null;try{var activeProfile=localStorage.getItem('elf:v2:active-profile');
 if(activeProfile){var savedProfile=C.createIsolatedStore(localStorage,activeProfile).get('profile');
  if(savedProfile&&savedProfile.email)user=Object.assign(C.legalIdentity(savedProfile),{attestation:savedProfile.attestation});}}catch(e){}
var cur=null,pendingOffer=false,chatCase=null;
function scopeId(){return C.scopeIdFor(user,sessionId);}
function store(){return C.createIsolatedStore(user?localStorage:sessionStorage,scopeId());}
function saveCase(){if(cur){cur.scopeId=scopeId();try{store().set('case',cur.caseNumber,cur);}catch(e){}}}
function resetWorkspace(){cur=null;pendingOffer=false;chatCase=null;preparedContact=null;lastRecording=null;
 ['f-name','f-email','f-date','f-place','f-vent','f-people','f-outcome','f-excluded','chat-input','inform-input','rec-narration','send-to','send-subject','send-body'].forEach(function(id){var el=$(id);if(el)el.value='';});
 var eo=$('f-emailonly');if(eo)eo.checked=true;
 ['chat-log','case-out','xref-out','waves-out','mgr-out','secretary-home','swarm-panel','paperwork-queue','rec-solve-out','contact-prepare-out','viol-detail','expert-out'].forEach(function(id){var el=$(id);if(el)el.innerHTML='';});
 var cn=$('caseno');if(cn)cn.textContent='';var ev=$('ev-list');if(ev)ev.innerHTML='';}
function switchUser(){user=null;try{localStorage.removeItem('elf:v2:active-profile');}catch(e){}
 resetWorkspace();renderUser();
 chatSay('ELF Secretary Bot','Switched user. The previous space is closed and nothing from it is shown here. General mode is isolated to this session; sign in to open your own profile space.');}
function clearMySpace(){try{store().clearScope();}catch(e){}
 if(user){user=null;try{localStorage.removeItem('elf:v2:active-profile');}catch(e){}}
 else{sessionId='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  try{sessionStorage.setItem('elf:v2:general-session-id',sessionId);}catch(e){}}
 resetWorkspace();renderUser();
 chatSay('ELF Secretary Bot','Your space on this device was cleared. Nothing from it remains on screen or in this session/profile space.');}
function intake(){return{name:$('f-name').value.trim(),email:$('f-email').value.trim(),emailOnly:$('f-emailonly').checked,eventDate:$('f-date').value,eventPlace:$('f-place').value.trim(),vent:$('f-vent').value.trim(),people:$('f-people').value.trim(),outcome:$('f-outcome').value.trim(),excluded:$('f-excluded').value.trim(),sessionId:sessionId};}
function ensureCase(){var i=intake();if(cur&&cur.scopeId&&cur.scopeId!==scopeId())cur=null;if(!cur||cur.caseNumber!==C.caseNumber(i)){var keep=(cur&&cur.scopeId===scopeId())?cur:null;cur=C.newCase(i,user);if(keep&&keep.caseNumber===cur.caseNumber)cur=keep;else if(keep){cur.evidence=keep.evidence;cur.contextNote=keep.contextNote;cur.ledger=keep.ledger;cur.consentLog=keep.consentLog;cur.auditTrail=keep.auditTrail;cur.signature=keep.signature;cur.contacts=keep.contacts||[];cur.updates=keep.updates||[];cur.replies=keep.replies||[];cur.schedule=keep.schedule||[];cur.closedAvenues=keep.closedAvenues||[];cur.dailyWindow=keep.dailyWindow;}}cur.intake=i;cur.scopeId=scopeId();if(user)cur.owner=C.legalIdentity(user);return cur;}
function gate(action){if(C.canDo(action,user))return true;alert('Sign-in required for legal purposes.\n\nGeneral use is open to anyone: vent, organize, cross-reference, wave plan, packet draft, browse.\n\nSaving/opening/managing your personal case file, evidence, ledger, signing, and sending require a signed-in attested identity — you are the filer of record. Use the Sign In box at the top.');showTab('vent');return false;}
function renderUser(){$('userbox').innerHTML=user?('Signed in (your isolated profile space): <b>'+esc(user.legalName||user.name)+'</b> &lt;'+esc(user.email)+'&gt; \u2014 contact: '+esc(user.contactPreference||'email-only')+' \u2014 attested: '+(C.attested(user)?'yes':'no')+' <button id="signout">Sign out</button> <button id="switch-user">Switch user</button> <button id="clear-space">Clear my space</button><br><span class="small">Your legal identity and case live only in your profile space on this device; address/phone are never shown here or shared with another user/session.</span>')
 :'General mode \u2014 isolated session space, no sign-in. Vent, organize, cross-reference, plan waves, draft packets free. Nothing from another user or session is shown here. Sign in (for legal purposes) to save/manage/send your personal case file. <button id="switch-user">Switch user</button> <button id="clear-space">Clear my space</button>';
 var b=$('signout');if(b)b.onclick=switchUser;
 var sw=$('switch-user');if(sw)sw.onclick=switchUser;
 var cl=$('clear-space');if(cl)cl.onclick=clearMySpace;}
$('signin-btn').onclick=function(){var name=$('si-name').value.trim(),email=$('si-email').value.trim(),att=$('si-attest').checked;
 if(!name||!email){alert('Enter your legal name and email. Address and phone are your choice to provide. No password is collected on this page.');return;}
 if(!att){alert('Attestation required for legal purposes: check the box attesting you are '+name+', these are your facts and evidence, and you are the filer of record.');return;}
 resetWorkspace();
 var identity=C.legalIdentity({legalName:name,email:email,address:$('si-address').value,phone:$('si-phone').value,contactPreference:$('si-contact-pref').value});
 user=Object.assign(identity,{attestation:{agreed:true,name:name,timestamp:new Date().toISOString(),statement:'I attest I am '+name+'; these are my facts and my evidence; I am the filer of record.'}});
 try{store().set('profile',null,user);localStorage.setItem('elf:v2:active-profile',scopeId());}catch(e){}
 $('f-name').value=name;$('f-email').value=email;$('f-emailonly').checked=user.emailOnly;renderUser();
 alert('Signed in locally as '+name+' in your isolated profile space. Contact preference: '+user.contactPreference+(user.emailOnly?' \u2014 your phone will not be used or printed on packets.':'.')+' Cloud account sync is the Apex/Worker backend path when deployed (design, labeled honestly).');};
$('google-btn').onclick=function(){alert('Passwordless sign-in design: "Continue with Google" (or another provider) is the cloud path when the Apex/Worker backend is deployed — no password, no keys for you to enter, ever. Until then, use the local profile sign-in above; it works now on this device.');};
function showTab(id){(function(){var h=(location.hash||'').replace('#','');if(h&&document.getElementById('tab-'+h))showTab(h);})();
document.querySelectorAll('.tabbtn').forEach(function(b){b.classList.toggle('active',b.dataset.tab===id);});document.querySelectorAll('.tab').forEach(function(t){t.style.display=t.id==='tab-'+id?'block':'none';});if(id==='case')renderCase();if(id==='dashboard')renderDashboard();if(id==='xref'){renderXref();renderViolations();}if(id==='access')renderAccess();if(id==='waves'){renderWaves();renderContacts();}if(id==='packet')renderPacket();if(id==='manager'){renderManager();renderDaily();}if(id==='chat')renderSecretary();if(id==='record')recWarning();try{renderNextAction();}catch(e){}window.scrollTo(0,0);}
document.querySelectorAll('.tabbtn').forEach(function(b){b.onclick=function(){showTab(b.dataset.tab);};});
document.querySelectorAll('[data-goto-tab]').forEach(function(b){b.onclick=function(){showTab(b.dataset.gotoTab);if(b.dataset.gotoTab==='howto'){try{localStorage.setItem('elf-howto-seen','1');}catch(e){}}};});
(function(){var c=document.getElementById('howto-copy');if(c){c.onclick=function(){var s=document.getElementById('howto-copy-status');fetch('how-to-use.txt').then(function(r){return r.text();}).then(function(t){if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(function(){if(s)s.textContent='Guide copied. Paste it anywhere to keep it.';});}window.open('how-to-use.txt','_blank');}).catch(function(){window.open('how-to-use.txt','_blank');});};}try{if(!localStorage.getItem('elf-howto-seen')&&!localStorage.getItem('elf:v2:active-profile')){var f=document.getElementById('howto-front');if(f){f.style.outline='3px solid currentColor';}}}catch(e){}})();

$('example-btn').onclick=function(){resetWorkspace();
 $('f-name').value='Jordan Example (fictional)';$('f-email').value='jordan@example.org';$('f-emailonly').checked=true;
 $('f-date').value='2025-03-03';$('f-place').value='Example City (fictional example)';
 $('f-vent').value='On March 3, 2025 I was stopped while cycling in Example City. The officer searched my closed bag without my consent and took my notebook. The officer ignored my request for a receipt. A patrol-car camera was running and there is bodycam video. On March 10, 2025 the agency closed my written complaint without reviewing the video and gave me no record number. I think the reviewer maybe never watched it.';
 $('f-people').value='Officer (fictional); complaint reviewer (fictional)';
 $('f-outcome').value='Written review, preservation of video, and a record number';
 $('f-excluded').value='unrelated hobby material';cur=null;updateCaseNo();
 chatSay('ELF Secretary Bot','Loaded the clearly fictional example into this space only. It is invented to show the process; it is not any real person or case.');};
function updateCaseNo(){var i=intake();$('caseno').textContent=(i.name||i.vent)?('Your case number: '+C.caseNumber(i)+'  (deterministic — same intake, same number)'):'Fill in name + event to get your case number (JAH-CASE-YYYY-######).';}
['f-name','f-email','f-date','f-place','f-vent'].forEach(function(id){$(id).addEventListener('input',updateCaseNo);});
$('organize-btn').onclick=function(){ensureCase();showTab('case');};
$('ev-add').onclick=function(){if(!gate('evidence'))return;ensureCase();var _e={type:$('ev-type').value,date:$('ev-date').value,eventDate:$('ev-date').value,userTitle:$('ev-title').value.trim(),userDescription:$('ev-desc').value.trim(),description:$('ev-desc').value.trim(),fileName:$('ev-file').value.trim()};if(C.normalizeOriginal)C.normalizeOriginal(cur,_e,{kind:'evidence',descriptionIsUser:true});cur.evidence.push(_e);if(C.backfillOriginals)C.backfillOriginals(cur);$('ev-title').value='';$('ev-desc').value='';$('ev-file').value='';saveCase();renderEvidence();};
function renderEvidence(){ensureCase();if(C.backfillOriginals)C.backfillOriginals(cur);$('ev-list').innerHTML=C.orderExhibits(cur.evidence).map(function(e){return '<li><b>'+esc(e.label)+': '+esc(e.title)+'</b> ['+esc(e.type)+'] '+esc(e.date)+' — '+esc(e.userDescription||e.description)+(e.fileName?' (file: '+esc(e.fileName)+')':'')+'<br><span class="small">'+esc(e.elfDescription||'')+' Added '+esc(e.timestamps?e.timestamps.addedAt:'')+' ('+esc(e.timestamps?e.timestamps.addedAtSource:'')+') · original '+(e.storedOriginal?'preserved in vault':'not in vault yet')+'</span></li>';}).join('')||'<li>No evidence listed yet. Every original gets a title, timestamps, and descriptions; evidence stays on your device unless you approve sending it.</li>';}
function renderCase(){ensureCase();var c=cur,tl=C.parseTimeline(c.intake),fv=C.factsVsAllegations(c.intake);
 $('case-out').innerHTML='<h3>'+esc(c.caseNumber)+'</h3><p>Owner/filer: '+esc((c.owner&&c.owner.name)||c.intake.name||'(general mode — sign in to save)')+'</p>'
 +'<h4>Timeline</h4><ul>'+tl.map(function(t){return '<li><b>'+esc(t.when)+'</b>: '+esc(t.what)+'</li>';}).join('')+'</ul>'
 +'<h4>Facts (as stated)</h4><ul>'+fv.facts.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ul>'
 +'<h4>Allegations / uncertain (labeled, not proven)</h4><ul>'+(fv.allegations.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')||'<li>None flagged.</li>')+'</ul>'
 +'<h4>Complaint points (editable)</h4>'+c.complaints.map(function(p,i){return '<label>'+p.label+') <input class="comp" data-i="'+i+'" value="'+esc(p.text)+'" style="width:92%"></label><br>';}).join('')
 +'<h4>Context note (explain, don\u2019t clip your own evidence)</h4><textarea id="ctx" rows="3" style="width:100%">'+esc(c.contextNote)+'</textarea>'
 +'<h4>Exhibits (notice first, then conduct, then response)</h4><ul>'+C.orderExhibits(c.evidence).map(function(e){return '<li><b>'+esc(e.label)+'</b> ['+esc(e.type)+'] '+esc(e.description)+'</li>';}).join('')+'</ul>'
 +'<button id="case-save">Save case file (sign-in required)</button> <button id="case-export">Export case file (.txt + .json)</button> <label>Import <input type="file" id="case-import" accept=".json"></label> <button id="case-copy">Copy plain-text case file</button><pre id="case-text"></pre>';
 document.querySelectorAll('.comp').forEach(function(inp){inp.onchange=function(){cur.complaints[+inp.dataset.i].text=inp.value;};});
 $('ctx').onchange=function(){cur.contextNote=$('ctx').value;};
 $('case-save').onclick=function(){if(!gate('save'))return;ensureCase();saveCase();alert('Saved on this device under '+cur.caseNumber+', tied to '+user.name+'. Export a file copy to keep it anywhere.');};
 $('case-export').onclick=function(){if(!gate('export-personal'))return;ensureCase();download(cur.caseNumber+'.txt',C.caseFileText(cur),'text/plain');download(cur.caseNumber+'.json',C.exportCaseJSON(cur),'application/json');};
 $('case-copy').onclick=function(){ensureCase();$('case-text').textContent=C.caseFileText(cur);navigator.clipboard&&navigator.clipboard.writeText(C.caseFileText(cur));};
 $('case-import').onchange=function(ev){if(!gate('open'))return;var f=ev.target.files[0];if(!f)return;f.text().then(function(t){
  try{var imported=C.importCaseJSON(t,scopeId());
   if(imported.owner&&imported.owner.email&&user&&imported.owner.email!==user.email)throw new Error('Blocked: this case file belongs to a different user profile. Switch user first \u2014 cases never cross between users.');
   imported.scopeId=scopeId();cur=imported;fillIntake(cur.intake);renderCase();alert('Imported '+cur.caseNumber+' into your isolated profile space.');}
  catch(e){alert(e.message);}});};
 renderEvidence();}
function fillIntake(i){$('f-name').value=i.name||'';$('f-email').value=i.email||'';$('f-emailonly').checked=!!i.emailOnly;$('f-date').value=i.eventDate||'';$('f-place').value=i.eventPlace||'';$('f-vent').value=i.vent||'';$('f-people').value=i.people||'';$('f-outcome').value=i.outcome||'';$('f-excluded').value=i.excluded||'';updateCaseNo();}
function download(name,text,type){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;a.click();}
function renderXref(){ensureCase();var m=C.crossReference(cur.intake);
 $('xref-out').innerHTML='<p>Matched from your facts. Offenses are framed as matters for each office to evaluate — never proven. No citation is invented; generic where unsure, NC examples labeled example.</p>'+(m.map(function(r){var a=r.avenue;return '<div class="card"><h4>'+esc(a.name)+'</h4><p><b>Category:</b> '+esc(a.cat)+' · <b>Wave:</b> '+a.wave+' · <b>Route:</b> '+esc(a.route)+' · <b>Matched:</b> '+esc(r.matched.join(', '))+'</p><p><b>What it does:</b> '+esc(a.does)+'</p><p><b>What it needs:</b> '+esc(a.needs)+'</p><p><b>Honest limits:</b> '+esc(a.limits)+'</p></div>';}).join('')||'<p>No matches yet — add more detail to your vent (who, what, video, damage, rights).</p>');}
function renderWaves(){ensureCase();var m=C.crossReference(cur.intake),w=C.wavePlan(m),g=C.gatingQuestions(m);
 $('waves-out').innerHTML=w.map(function(x){return '<h4>'+esc(x.title)+'</h4>'+(x.items.map(function(i){return '<div class="card"><b>'+esc(i.name)+'</b><br>Route: '+esc(i.route)+'<br>Required: '+esc(i.required.join('; '))+'<br>Limits: '+esc(i.limits)+'</div>';}).join('')||'<p>(none matched)</p>');}).join('')
 +'<h4>Gating questions — collected in one ask (answer before sending)</h4><ul>'+g.map(function(q){return '<li>'+esc(q)+'</li>';}).join('')+'</ul>'
 +'<p><b>Stop rule:</b> if a form demands a phone number or detail you will not give, stop that form unsubmitted and switch that recipient to mail/email/in-person. Optional permissions (e.g. media sharing) left blank = your call, never granted for you.</p>';}
function renderPacket(){ensureCase();var m=C.crossReference(cur.intake);
 $('pkt-recipient').innerHTML=m.map(function(r){return '<option>'+esc(r.avenue.name)+'</option>';}).join('')+'<option>Recipient office</option>';
 updatePacket();}
function updatePacket(){ensureCase();var t=C.buildPacket(cur,$('pkt-recipient').value);var fc=C.faithClosing(cur,{toggle:$('faith-toggle')&&$('faith-toggle').checked});if(fc)t+='\n\n'+fc;$('pkt-text').value=t;}
$('pkt-recipient').onchange=updatePacket;
$('pkt-copy').onclick=function(){navigator.clipboard&&navigator.clipboard.writeText($('pkt-text').value);alert('Packet copied as plain text.');};
$('pkt-download').onclick=function(){ensureCase();download(cur.caseNumber+'-packet.txt',$('pkt-text').value,'text/plain');};
$('pkt-print').onclick=function(){var w=window.open('','_blank');w.document.write('<pre>'+esc($('pkt-text').value)+'</pre>');w.document.close();w.print();};
$('sig-save').onclick=function(){if(!gate('sign'))return;ensureCase();cur.signature={typedName:$('sig-name').value.trim(),date:$('sig-date').value,drawn:$('sig-drawn').value.trim()};updatePacket();alert('Signature saved only inside your case file on this device.');};
$('send-prepare').onclick=function(){ensureCase();$('send-to').value=$('send-to').value||'';$('send-subject').value='Formal complaint packet — '+cur.caseNumber+' — '+(cur.intake.name||'');$('send-body').value=$('pkt-text').value;$('send-gate').style.display='block';};
$('send-approve').onclick=function(){if(!gate('send'))return;ensureCase();
 var res=C.approveSend(cur,user,{recipient:$('send-to').value.trim(),subject:$('send-subject').value,body:$('send-body').value,approved:$('send-check').checked,route:'mailto/copy-paste'});
 if(!res.ok){alert(res.error);return;}
 saveCase();
 $('send-result').innerHTML='Consent + audit entries written to your case file at '+esc(res.timestamp)+'.<br><a href="'+esc(res.mailto)+'">Open in your email app (mailto)</a> — you press send there. Or copy-paste the exact text above into the official form/mail. Backend email sending is the Apex/Worker cloud path when deployed (Singularity backend design, not established fact); today the send is yours, approved by you, exact text shown.';
 var office=$('pkt-recipient').value;cur.ledger.push({recipient:(office&&office!=='Recipient office')?office:$('send-to').value.trim(),state:'approved',date:res.timestamp.slice(0,10),recordNumber:'',notes:'Approved exact text to '+$('send-to').value.trim()+'; mailto/copy-paste route'});try{renderSecretary();}catch(e){}};
function renderManager(){ensureCase();var c=cur,m=C.crossReference(c.intake);
 $('mgr-out').innerHTML='<h4>Filings ledger — real states only (drafted / approved / sent / replied / closed; never merged into "filed")</h4>'
 +'<div id="ledger">'+(c.ledger.map(function(r,i){return '<div class="card"><b>'+esc(r.recipient)+'</b> — '+esc(r.state)+' — '+esc(r.date||'')+' — record: '+esc(r.recordNumber||'(none yet)')+'<br>'+esc(r.notes||'')+'<br><button data-adv="'+i+'">Advance state</button> <input data-rec="'+i+'" placeholder="record number" value="'+esc(r.recordNumber||'')+'"></div>';}).join('')||'<p>No filings yet. Approve a send in Packet, or add a drafted filing below.</p>')+'</div>'
 +'<input id="led-recipient" placeholder="Recipient office"> <button id="led-add">Add drafted filing (sign-in)</button>'
 +'<h4>Reply watch list</h4><ul>'+c.ledger.filter(function(r){return r.state==='sent'||r.state==='approved';}).map(function(r){return '<li>Watching for reply: '+esc(r.recipient)+'</li>';}).join('')+'</ul>'
 +'<h4>Follow-up ladder</h4><ul>'+C.followUpLadder(new Date().toISOString()).map(function(f){return '<li><b>'+esc(f.after)+'</b> '+(f.date?'('+f.date+') ':'')+esc(f.action)+'</li>';}).join('')+'</ul>'
 +'<h4>Expected results — forecast</h4><p>'+esc(C.forecast(m))+'</p>'
 +'<h4>Consent log</h4><pre>'+esc(c.consentLog.map(function(r){return r.timestamp+' '+r.filer+' -> '+r.recipient+' | '+r.subject;}).join('\n')||'(none)')+'</pre>'
 +'<h4>Audit trail</h4><pre>'+esc(c.auditTrail.map(function(r){return r.timestamp+' '+r.action+' -> '+r.to+' via '+r.route+' record '+(r.recordNumber||'');}).join('\n')||'(none)')+'</pre>';
 document.querySelectorAll('[data-adv]').forEach(function(b){b.onclick=function(){if(!gate('ledger'))return;var r=cur.ledger[+b.dataset.adv],next=C.LEDGER_STATES[C.LEDGER_STATES.indexOf(r.state)+1];if(next&&C.canTransition(r.state,next)){r.state=next;r.date=new Date().toISOString().slice(0,10);}renderManager();};});
 document.querySelectorAll('[data-rec]').forEach(function(inp){inp.onchange=function(){if(!gate('ledger'))return;cur.ledger[+inp.dataset.rec].recordNumber=inp.value;};});
 $('led-add').onclick=function(){if(!gate('ledger'))return;cur.ledger.push({recipient:$('led-recipient').value.trim()||'Recipient',state:'drafted',date:new Date().toISOString().slice(0,10),recordNumber:'',notes:''});renderManager();};}
function chatSay(who,text){var d=document.createElement('div');d.className='chatmsg';d.innerHTML='<b>'+esc(who)+':</b> '+esc(text);$('chat-log').appendChild(d);}
function renderSecretary(){ensureCase();
 $('swarm-panel').innerHTML='<div class="card"><h3>Specialist swarm — one secretary bot face</h3>'+C.swarmStatus(cur).map(function(a){return '<p><b>'+esc(a.specialist)+'</b> ['+esc(a.mode)+'] — '+esc(a.job)+'<br>Status: '+esc(a.status)+'</p>';}).join('')+'<p class="small">Deterministic = records/counts/dates. Probabilistic = odds/strategy, labeled speculation.</p></div>';
 var pq=C.paperworkQueue(cur);
 $('paperwork-queue').innerHTML='<div class="card"><h3>Paperwork queue — 30-minute paperwork flood, ledger filling</h3><p>'+esc(pq.note)+'</p><p><b>'+pq.counts.total+' filings queued</b> — drafted '+pq.counts.drafted+' · approved '+pq.counts.approved+' · sent '+pq.counts.sent+' · replied '+pq.counts.replied+' · closed '+pq.counts.closed+'</p>'+pq.queue.map(function(x){return '<p>Wave '+x.wave+' · <b>'+esc(x.recipient)+'</b> ['+esc(x.route)+'] — '+esc(x.state)+(x.recordNumber?' ['+esc(x.recordNumber)+']':'')+'<br><span class="small">'+esc(x.paper)+'</span></p>';}).join('')+'</div>';var h=C.secretaryHome(cur);var na=C.nextBestAction(cur);var db=C.dailyBriefing(cur);$('secretary-home').innerHTML='<div class="card nextcard"><h3>🧝 Next best action — ELF always knows what to do</h3><p><b>'+esc(na.action)+'</b></p><p class="small">Why: '+esc(na.why)+(na.alternatives&&na.alternatives.length?' · Also ready: '+esc(na.alternatives.join('; ')):'')+(na.draft?' · Fitted draft ready for your approval in Waves &amp; Contacts.':'')+'</p><h4>📅 Today\'s daily update ('+esc(db.date)+', window '+esc(db.window.label)+')</h4><pre>'+esc(db.text)+'</pre></div>'+'<div class="card"><h3>Secretary home — '+esc(h.caseNumber)+'</h3><p><b>Where it stands:</b> '+esc(h.stands)+'</p><p><b>Owed by you:</b> '+esc(h.owedByUser.join(' | ')||'nothing')+'</p><p><b>Owed by authorities:</b> '+esc(h.owedByAuthorities.join(' | '))+'</p><p><b>Next scheduled:</b> '+(h.nextScheduled?esc(h.nextScheduled.date+' — '+h.nextScheduled.action):'none yet')+'</p><p><b>Solution path:</b> '+esc(h.path.message)+' Open: '+esc(h.path.open.join(', '))+(h.path.closed.length?' · Closed: '+esc(h.path.closed.join(', ')):'')+'</p><p><b>Records:</b> '+esc(h.records.map(function(r){return r.recipient+' '+r.recordNumber;}).join('; ')||'none yet')+'</p><h4>Investigating (research cards)</h4>'+C.researchCards(cur).map(function(r){return '<div class="card"><b>'+esc(r.avenue)+'</b> ['+esc(r.channel)+']<br>'+esc(r.does)+'<br><i>'+esc(r.precedent)+'</i><br>Law: <a href="'+esc(r.law.url)+'">'+esc(r.law.label)+'</a></div>';}).join('')+'</div>';}
$('inform-send').onclick=function(){var msg=$('inform-input').value.trim();if(!msg)return;$('inform-input').value='';chatSay('You (update)',msg);ensureCase();var u=C.informUpdate(cur,msg);chatSay('Secretary Bot',u.text);saveCase();renderSecretary();renderNextAction();};
$('chat-send').onclick=function(){var msg=$('chat-input').value.trim();if(!msg)return;$('chat-input').value='';chatSay('You',msg);ensureCase();chatCase=cur;var r=C.botReply(msg,cur,user,pendingOffer);pendingOffer=!!r.offer;chatSay('Secretary Bot',r.text);if(r.build){renderSecretary();}if(r.consentGate){showTab('packet');}};

/* ---- ELF Live Record ---- */
var recorder=C.createRecorder({}),lastRecording=null,recTimer=null;
function recWarning(){var w=C.consentWarning($('rec-state').value,{allConsented:$('rec-consent').checked,publicPlace:$('rec-public').checked});
 $('rec-warning').textContent=w.message;return w;}
function initRecord(){var sel=$('rec-state');
 sel.innerHTML='<option value="">Select state…</option>'+C.US_STATES.map(function(s){return '<option'+(s==='NC'?' selected':'')+'>'+s+'</option>';}).join('');
 $('rec-police-right').textContent=C.POLICE_RECORDING_RIGHT;
 var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 $('rec-speech-note').textContent=SR?'Speech-to-text is supported in this browser: tap 🎤 and narrate; transcript fills the box and ELF solves from it.':'Speech-to-text is not supported in this browser (honest label) — typed narration always works.';
 sel.onchange=recWarning;$('rec-consent').onchange=recWarning;$('rec-public').onchange=recWarning;recWarning();}
function solveNow(){ensureCase();var r=C.liveSolve($('rec-narration').value,cur);
 $('rec-solve-out').innerHTML='<div class="card"><h3>🧝 ELF live solve</h3><p class="small">'+esc(r.disclaimer)+'</p>'
 +'<h4>Say exactly</h4><ul>'+r.sayExactly.map(function(x){return '<li><b>“'+esc(x)+'”</b></li>';}).join('')+'</ul>'
 +'<h4>What not to do</h4><ul>'+r.doNot.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'
 +'<h4>Rights</h4><ul>'+r.rights.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul><p>'+esc(r.policeRecordingRight)+'</p>'
 +'<h4>Statutes / avenues / hierarchy</h4><ul>'+r.avenues.map(function(a){return '<li>Wave '+a.wave+' · '+esc(a.name)+' ['+esc(a.route)+']</li>';}).join('')+'</ul>'
 +'<ul>'+r.hierarchy.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'
 +(r.policeLaw.length?'<p><b>Police law:</b> '+esc(r.policeLaw.join('; '))+'</p>':'')
 +'<h4>Preservation</h4><p>'+esc(r.preservation)+'</p><h4>Next filings</h4><ul>'+r.nextFilings.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
 return r;}
function showRecording(meta){lastRecording=meta;
 var url=URL.createObjectURL(meta.blob);var v=$('rec-preview');v.src=url;v.style.display='block';
 var d=$('rec-download');d.href=url;d.download=meta.fileName;d.style.display='inline';d.textContent='⬇ Download '+meta.fileName;
 $('rec-meta').textContent='Recorded '+meta.startedAt+' · '+meta.durationSec+'s · '+meta.size+' bytes · '+meta.mimeType+' · SHA-256 '+meta.sha256+' — auto-saving original to evidence vault (IndexedDB)…';
 ensureCase();var _file=meta.blob;try{_file=new File([meta.blob],meta.fileName,{type:meta.mimeType});}catch(e){}
 if(C.vaultPut&&meta.blob){var _rt=($('rec-title')||{}).value||'',_rd=($('rec-desc')||{}).value||'';C.vaultPut(cur,_file,{fileName:meta.fileName,type:meta.mimeType,userTitle:_rt.trim(),userDescription:_rd.trim(),description:_rd.trim()||('Live recording '+meta.startedAt),sha256:meta.sha256,size:meta.size,startedAt:meta.startedAt,stoppedAt:meta.stoppedAt,eventAt:meta.startedAt}).then(function(v){
  var _re={type:meta.mimeType.indexOf('video')===0?'video':'audio',fileName:meta.fileName,userTitle:_rt.trim(),userDescription:_rd.trim(),description:_rd.trim()||('Live recording '+meta.startedAt),sha256:meta.sha256,size:meta.size,storedOriginal:true,vaultKey:v.vaultKey,date:meta.startedAt,startedAt:meta.startedAt,stoppedAt:meta.stoppedAt,eventAt:meta.startedAt};if(C.normalizeOriginal)C.normalizeOriginal(cur,_re,{kind:'evidence'});cur.evidence.push(_re);if(C.backfillOriginals)C.backfillOriginals(cur);saveCase();
  $('rec-meta').textContent+=' Original preserved in vault, exhibit filed. Hash proves contents unchanged since hashing, not authorship/authenticity. Export backup package for a second copy.';
  $('rec-status').textContent='⏹ Stopped and auto-filed in evidence vault. Nothing was sent anywhere.';
 }).catch(function(e){$('rec-meta').textContent+=' Vault save failed: '+e.message+' — download the original now and keep it with your case file.';});}
 try{var all=store().get('recordings')||[];
  all.push({fileName:meta.fileName,sha256:meta.sha256,startedAt:meta.startedAt,durationSec:meta.durationSec,size:meta.size});
  store().set('recordings',null,all);}catch(e){}
 $('rec-status').textContent='⏹ Stopped. Auto-filing ready: file it as an exhibit (sign-in), then ELF offers the wave/packet update. Nothing was sent anywhere.';}
function startRec(mode){var w=recWarning();
 if(w.level==='stop'){alert(w.message);$('rec-status').textContent=w.message;return;}
 recorder.start(mode).then(function(){
  $('rec-status').textContent='🔴 Recording '+mode+' since '+recorder.startedAt.toLocaleTimeString()+' — narrate below, ELF solves live.';
  if(recorder.stream&&mode==='video'){var v=$('rec-preview');v.srcObject=recorder.stream;v.muted=true;v.style.display='block';v.play&&v.play();}
  solveNow();
 }).catch(function(e){$('rec-status').textContent=e.message;});}
$('rec-video').onclick=function(){startRec('video');};
$('rec-audio').onclick=function(){startRec('audio');};
$('rec-pause').onclick=function(){var st=recorder.state==='paused'?recorder.resume():recorder.pause();
 $('rec-status').textContent='Recording state: '+st;};
$('rec-stop').onclick=function(){recorder.stop().then(showRecording).catch(function(e){alert(e.message);});};
$('rec-solve').onclick=solveNow;
$('rec-narration').addEventListener('input',function(){if(recorder.state==='recording')solveNow();});
$('rec-speech').onclick=function(){var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){alert('Speech-to-text is not supported in this browser — typed narration always works.');return;}
 var sr=new SR();sr.continuous=true;sr.interimResults=true;
 sr.onresult=function(ev){var t='';for(var i=0;i<ev.results.length;i++)t+=ev.results[i][0].transcript;
  $('rec-narration').value=t;solveNow();};
 sr.onerror=function(e){$('rec-speech-note').textContent='Speech-to-text error ('+e.error+') — typed narration always works.';};
 sr.start();$('rec-speech-note').textContent='🎤 Listening… narrate what is happening.';};
$('rec-upload').onchange=function(ev){var f=ev.target.files[0];if(!f)return;
 f.arrayBuffer().then(C.sha256Hex).then(function(h){
  showRecording({mode:f.type.indexOf('audio')===0?'audio':'video',mimeType:f.type,size:f.size,fileName:f.name,
   startedAt:new Date(f.lastModified||Date.now()).toISOString(),durationSec:0,sha256:h,blob:f});
 }).catch(function(e){alert('Could not hash upload: '+e.message);});};
$('rec-file').onclick=function(){if(!lastRecording){alert('Record or upload something first.');return;}
 ensureCase();var r=C.fileRecording(cur,lastRecording,user,{jurisdiction:$('rec-state').value,
  userTitle:(($('rec-title')||{}).value||'').trim(),userDescription:(($('rec-desc')||{}).value||'').trim(),description:'ELF live '+lastRecording.mode+' recording'+($('rec-narration').value?' — narration: '+$('rec-narration').value.slice(0,200):'')});
 if(!r.ok){alert(r.error);$('rec-file-out').textContent=r.error;return;}
 saveCase();
 $('rec-file-out').textContent=r.offer+' Timeline/exhibit list updated in My Case; packet exhibits updated.';
 renderSecretary();};
initRecord();

/* ---- ELF Tools ---- */
function out(id,text){$(id).textContent=text;}
$('tool-safety').onclick=function(){var s=C.safetyPlan({trustedPerson:$('tool-trusted').value,safePlace:$('tool-safeplace').value});
 out('tool-safety-out',s.emergency+'\nTrusted person: '+s.trustedPerson+'\nSafe place: '+s.safePlace+'\nGo bag: '+s.goBag+'\n'+s.note);};
$('tool-vault').onclick=function(){ensureCase();C.vaultChain(C.orderExhibits(cur.evidence)).then(function(v){
 out('tool-vault-out',v.chain.map(function(x,i){return (i+1)+'. '+x.type+' '+x.fileName+'\n   hash '+x.hash;}).join('\n')+'\nHEAD: '+v.head+'\n'+v.note);});};
$('tool-witness').onclick=function(){out('tool-witness-out',C.witnessStatement({name:$('tool-wit-name').value,text:$('tool-wit-text').value,date:new Date().toISOString().slice(0,10)}));};
$('tool-scan-btn').onclick=function(){var f=$('tool-scan').files[0]||{name:'(no file)',size:0,type:''};
 var r=C.ocrIntake(f,$('tool-scan-text').value.trim());
 if(f.name!=='(no file)'){ensureCase();var _se={type:'document',date:new Date().toISOString().slice(0,10),userDescription:r.text||'',description:'Scanned/uploaded document'+(r.text?': '+r.text.slice(0,200):''),fileName:f.name,size:f.size||0,mimeType:f.type||'',fileModifiedAt:f.lastModified?new Date(f.lastModified).toISOString():''};if(C.normalizeOriginal)C.normalizeOriginal(cur,_se,{kind:'evidence'});cur.evidence.push(_se);if(C.backfillOriginals)C.backfillOriginals(cur);}
 out('tool-scan-out',JSON.stringify(r,null,2)+'\nFiled as document exhibit in My Case (file stays on your device).');};
$('tool-email-btn').onclick=function(){var msgs=C.parseEmailThread($('tool-email').value);ensureCase();
 msgs.forEach(function(m){cur.replies=cur.replies||[];cur.replies.push({date:m.date,from:m.from,text:m.subject+' — '+m.body.slice(0,300)});});
 out('tool-email-out','Imported '+msgs.length+' messages into case replies/timeline:\n'+msgs.map(function(m){return '- '+m.date+' '+m.from+': '+m.subject;}).join('\n'));};
$('tool-timeline').onclick=function(){ensureCase();
 out('tool-timeline-out',C.timelineBuilder(C.parseTimeline(cur.intake).map(function(t){return{date:t.when,what:t.what};}))
 .map(function(e){return e.order+'. '+e.when+' — '+e.what;}).join('\n'));};
$('tool-damages').onclick=function(){var r=C.damagesCalculator([
 {category:'property',amount:$('tool-dmg-property').value},{category:'medical',amount:$('tool-dmg-medical').value},
 {category:'lost income',amount:$('tool-dmg-income').value},{category:'other',amount:$('tool-dmg-other').value}]);
 out('tool-damages-out','Documented total (estimate): '+r.totalText+'\n'+JSON.stringify(r.byCategory,null,2)+'\n'+r.note);};
$('tool-sol').onclick=function(){ensureCase();var r=C.limitationsTracker(cur.intake.eventDate||new Date().toISOString().slice(0,10));
 out('tool-sol-out',r.rows.map(function(x){return x.label+': '+x.deadline+' ('+x.daysLeft+' days from today)';}).join('\n')+'\n'+r.warning);};
$('tool-form').innerHTML=C.FORMS_LIBRARY.map(function(f){return '<option value="'+f.id+'">'+esc(f.name)+' — '+esc(f.use)+'</option>';}).join('');
$('tool-form-btn').onclick=function(){ensureCase();$('tool-form-out').value=C.fillForm($('tool-form').value,
 {name:cur.intake.name,email:cur.intake.email,to:$('tool-form-to').value,records:$('tool-form-detail').value,
  event:cur.intake.eventDate+' '+cur.intake.eventPlace,body:cur.intake.vent});};
$('tool-svc-btn').onclick=function(){out('tool-svc-out',JSON.stringify(C.serviceTracker(
 [{party:$('tool-svc-party').value,status:$('tool-svc-status').value,date:new Date().toISOString().slice(0,10)}]),null,2));};
$('tool-records').onclick=function(){ensureCase();
 var entries=cur.ledger.filter(function(r){return /records|bodycam|foia/i.test(r.recipient);})
 .map(function(r){return{agency:r.recipient,recordNumber:r.recordNumber,status:r.state,sentDate:r.date};});
 out('tool-records-out',entries.length?JSON.stringify(C.recordsTracker(entries),null,2):'No records/FOIA filings in ledger yet — Wave 2 adds them; log each with its record number.');};
$('tool-hearing').onclick=function(){ensureCase();out('tool-hearing-out',JSON.stringify(C.hearingPrep(cur),null,2));};
$('tool-settle').onclick=function(){var s=C.settlementPath();out('tool-settle-out',s.steps.join('\n')+'\n'+s.note);};
$('tool-handoff').onclick=function(){ensureCase();$('tool-handoff-out').value=C.attorneyHandoff(cur);};
$('tool-legalaid').innerHTML=C.LEGAL_AID_DIRECTORY.map(function(x){
 return '<li><a href="'+esc(x.url)+'">'+esc(x.name)+'</a> — '+esc(x.does)+'<br><span class="small">'+esc(x.url)+'</span></li>';}).join('');
$('tool-ics').onclick=function(){ensureCase();var h=C.secretaryHome(cur);
 var ics=C.generateICS(h.schedule.map(function(s){return{date:s.date,title:s.action};}));
 download(cur.caseNumber+'-reminders.ics',ics,'text/calendar');
 out('tool-ics-out','Downloaded '+h.schedule.length+' reminders as .ics — import into your phone calendar.');};
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').then(function(){
 $('tool-offline').textContent='Offline shell cached on this device.';}).catch(function(){
 $('tool-offline').textContent='Offline cache unavailable in this browser (honest label).';});}
else $('tool-offline').textContent='Service workers unsupported here — offline mode unavailable (honest label).';

/* ---- Access map / Contact engine / Next action / Daily briefing ---- */
var preparedContact=null;
function renderNextAction(){ensureCase();var n=C.nextBestAction(cur);
 $('next-action-text').textContent=n.action+' ('+n.why+')';}
function renderAccess(){var q=$('access-search').value.trim();var map=C.accessMap();
 var rows=q?C.accessForNeed(q):map.entries;
 $('access-out').innerHTML='<p><b>'+map.counts['client-side-now']+' work client-side now · '+map.counts['user-assisted']+' user-assisted · '+map.counts['apex-cloud-design']+' Apex-cloud backend design.</b> '+esc(map.honesty)+'</p>'
 +rows.map(function(e){return '<div class="card"><h4>'+esc(e.system)+'</h4><p><span class="pill pill-'+e.label+'">'+esc(C.ACCESS_LABELS[e.label])+'</span> <b>'+esc(e.cat)+'</b></p><p>'+esc(e.does)+'</p><p><b>Wall:</b> '+esc(e.wall)+'</p><p><b>Path around:</b> '+esc(e.pathAround)+'</p>'+(e.url?'<p class="small">'+esc(e.url)+'</p>':'')+'</div>';}).join('');}
$('access-search').addEventListener('input',renderAccess);
function renderContacts(){ensureCase();var rows=C.searchContacts(cur,$('contact-search').value.trim(),$('contact-cat').value);
 $('contact-out').innerHTML=rows.map(function(x){return '<div class="card"><b>'+esc(x.name)+'</b> <span class="pill">'+esc(x.category)+'</span> Wave '+(x.wave||2)+(x.matched?' · <b>matches your case</b>':'')+(x.closed?' · <b>closed — ELF rerouted</b>':'')+'<br><span class="small">'+esc(x.route||'')+' — '+esc(x.does||'')+'</span><br><button data-prepare="'+esc(x.id)+'">Prepare fitted contact</button></div>';}).join('')||'<p>No contacts match — clear the search or add one below.</p>';
 document.querySelectorAll('[data-prepare]').forEach(function(b){b.onclick=function(){prepareContactUI(b.dataset.prepare);};});}
$('contact-search').addEventListener('input',renderContacts);$('contact-cat').onchange=renderContacts;
$('contact-add').onclick=function(){ensureCase();var r=C.addContact(cur,{name:$('contact-name').value.trim(),category:$('contact-new-cat').value,route:$('contact-route').value.trim(),address:$('contact-route').value.trim(),userApproved:$('contact-approved').checked});
 $('contact-add-out').textContent=r.ok?('Added '+r.contact.name+' ('+r.contact.category+') to your directory.'):r.error;if(r.ok)renderContacts();};
function prepareContactUI(id){ensureCase();var p=C.prepareContact(cur,id);
 if(!p.ok){$('contact-prepare-out').innerHTML='<p class="legal">'+esc(p.error)+'</p>';return;}
 preparedContact=p;
 $('contact-prepare-out').innerHTML='<div class="card"><h4>Exact send — approve only what you see</h4>'
 +'<label>Exact recipient <input id="cp-to" value="'+esc(p.recipient)+'"></label>'
 +'<label>Exact subject <input id="cp-subject" value="'+esc(p.subject)+'"></label>'
 +'<label>Exact body <textarea id="cp-body" rows="14" style="width:100%">'+esc(p.body)+'</textarea></label>'
 +'<label class="check"><input type="checkbox" id="cp-check"> I approve sending this exact recipient, subject, and body in my name, as filer of record. Optional permissions not stated here are NOT granted.</label>'
 +'<button id="cp-approve">Approve send + write consent/audit log</button><p id="cp-result"></p>'
 +'<p class="small">'+esc(p.gate)+' Send paths today: your email app (mailto) or copy-paste into the official form/mail. Backend sending is Apex-cloud design.</p></div>';
 $('cp-approve').onclick=function(){if(!gate('send'))return;ensureCase();
  var r=C.approveContactSend(cur,user,preparedContact,{recipient:$('cp-to').value.trim(),subject:$('cp-subject').value,body:$('cp-body').value,approved:$('cp-check').checked});
  if(!r.ok){alert(r.error);return;}
  saveCase();
  $('cp-result').innerHTML='Consent + audit log written at '+esc(r.timestamp)+'; ledger updated (approved — never marked sent until you confirm). <a href="'+esc(r.mailto)+'">Open in your email app</a> or copy-paste into the official channel.';
  renderNextAction();};}
function renderDaily(){ensureCase();var w=C.setDailyWindow(cur,Number($('daily-start').value),Number($('daily-end').value));
 var d=C.dailyBriefing(cur);$('daily-text').value=d.text;
 $('daily-out').textContent=w.ok?('Window set: '+d.window.label+'. In-site briefing works now; email/notification delivery is Apex-cloud backend design (labeled design).'):w.error;
 return d;}
$('daily-btn').onclick=renderDaily;
$('daily-copy').onclick=function(){var d=renderDaily();navigator.clipboard&&navigator.clipboard.writeText(d.text);$('daily-out').textContent='Daily update copied — paste it anywhere.';};
$('daily-ics').onclick=function(){var d=renderDaily();download(cur.caseNumber+'-daily-update.ics',d.ics,'text/calendar');$('daily-out').textContent='Downloaded .ics reminder for your daily window ('+d.window.label+').';};


/* ---- Violations explorer + expert-lawyer-feel analysis ---- */
function renderViolations(){ensureCase();
 var rows=C.searchViolations($('viol-search').value.trim(),$('viol-type').value,$('viol-actor').value);
 var mine={};C.matchViolations(cur).forEach(function(r){mine[r.violation.id]=r.matched;});
 $('viol-out').innerHTML='<p><b>'+rows.length+' of '+C.VIOLATIONS.length+' violations</b> — criminal / civil / administrative / constitutional / human-rights. '+(Object.keys(mine).length?'Matched to your facts: '+esc(Object.keys(mine).length)+' (marked ★).':'Vent your facts and ELF marks matches ★.')+'</p>'
 +rows.map(function(v){var pr=C.precedenceOf(v);
  return '<div class="card"><h4>'+(mine[v.id]?'★ ':'')+esc(v.name)+'</h4>'
  +'<p><span class="pill">'+esc(v.type)+'</span> <span class="pill">'+esc(v.actor)+'</span> <b>Precedence rank #'+v.rank+'</b> — '+esc(pr.place?pr.place.level:'')+'</p>'
  +'<p>'+esc(v.law)+'</p>'
  +'<button data-viol="'+esc(v.id)+'">Elements, evidence, course of action</button> '
  +'<button data-plan="'+esc(v.id)+'">Generate case plan → waves + packet</button> '
  +'<button data-expert="'+esc(v.id)+'">⚖️ Expert analysis</button></div>';}).join('');
 document.querySelectorAll('[data-viol]').forEach(function(b){b.onclick=function(){renderViolationDetail(b.dataset.viol);};});
 document.querySelectorAll('[data-plan]').forEach(function(b){b.onclick=function(){generatePlanUI(b.dataset.plan);};});
 document.querySelectorAll('[data-expert]').forEach(function(b){b.onclick=function(){renderExpert(b.dataset.expert);};});}
function renderViolationDetail(id){var v=C.violationById(id);if(!v)return;var pr=C.precedenceOf(v);
 $('viol-detail').innerHTML='<div class="card"><h3>'+esc(v.name)+' — '+esc(v.type)+' / '+esc(v.actor)+'</h3>'
 +'<p class="legal">'+esc(C.EXPERT_DISCLAIMER)+'</p>'
 +'<p><b>Applicable law:</b> '+esc(v.law)+'</p><p><b>Precedence:</b> '+esc(pr.text)+'</p>'
 +'<h4>Elements (checklist to prove)</h4><ol>'+v.elements.map(function(e){return '<li>'+esc(e)+'</li>';}).join('')+'</ol>'
 +'<h4>Evidence that proves it</h4><ul>'+v.evidence.map(function(e){return '<li>'+esc(e)+'</li>';}).join('')+'</ul>'
 +'<h4>Course of action</h4><ol>'+v.course.map(function(e){return '<li>'+esc(e)+'</li>';}).join('')+'</ol>'
 +'<p><b>Forums:</b> '+esc(v.forums.join('; '))+'</p>'
 +'<p><b>Precedent — helpful:</b> '+esc(v.precedentHelp)+'</p><p><b>Precedent — adverse:</b> '+esc(v.precedentHurt)+'</p>'
 +'<p><b>History / lineage:</b> '+esc(v.history)+'</p>'
 +'<p><b>Deadlines (verify):</b> '+esc(v.deadlines)+'</p><p><b>Remedies:</b> '+esc(v.remedies)+'</p>'
 +'<p><b>Defenses / counter:</b> '+esc(v.defenses)+'</p><p><b>Burden:</b> '+esc(v.burden)+'</p>'
 +'<p class="small">Database: <a href="'+esc(v.url)+'">'+esc(v.url)+'</a> (pushed-awaiting-Pages if not yet serving)</p>'
 +'<button data-plan="'+esc(v.id)+'">Generate case plan → waves + packet</button> '
 +'<button data-expert="'+esc(v.id)+'">⚖️ Expert analysis</button></div>';
 document.querySelectorAll('#viol-detail [data-plan]').forEach(function(b){b.onclick=function(){generatePlanUI(b.dataset.plan);};});
 document.querySelectorAll('#viol-detail [data-expert]').forEach(function(b){b.onclick=function(){renderExpert(b.dataset.expert);};});
 $('viol-detail').scrollIntoView();}
function generatePlanUI(id){ensureCase();var plan=C.casePlanFromViolation(cur,id);
 if(!plan.ok){alert(plan.error);return;}
 var applied=C.applyCasePlan(cur,plan);
 saveCase();
 $('viol-detail').innerHTML='<div class="card"><h3>✅ Case plan generated — '+esc(plan.violation.name)+'</h3>'
 +'<p>'+esc(applied.text)+'</p><p>'+esc(plan.note)+'</p>'
 +plan.waves.map(function(w){return '<h4>'+esc(w.title)+'</h4><ul>'+w.items.map(function(i){return '<li>'+esc(i.name)+' ['+esc(i.route)+'] — drafted</li>';}).join('')+'</ul>';}).join('')
 +'<h4>Gating questions (answer before sending)</h4><ul>'+plan.gating.map(function(q){return '<li>'+esc(q)+'</li>';}).join('')+'</ul>'
 +'<button id="plan-waves">Open Waves &amp; Contacts</button> <button id="plan-packet">Open Packet (addendum added)</button></div>';
 $('plan-waves').onclick=function(){showTab('waves');};
 $('plan-packet').onclick=function(){showTab('packet');};
 try{renderNextAction();}catch(e){}
 $('viol-detail').scrollIntoView();}
function renderExpert(id){ensureCase();var a=C.expertAnalysis(cur,id||undefined);
 $('expert-out').innerHTML='<div class="card"><h3>⚖️ Expert analysis'+(a.violation?' — '+esc(a.violation.name):'')+'</h3>'
 +'<p class="legal">'+esc(a.disclaimer)+'</p>'
 +(a.sections?a.sections.map(function(sec){return '<h4>'+esc(sec.h)+'</h4><p>'+esc(sec.lawyer)+'</p><p><i>'+esc(sec.plain)+'</i></p>';}).join(''):'<pre>'+esc(a.text)+'</pre>')
 +'<button id="expert-copy">Copy expert analysis (plain text)</button></div>';
 var b=$('expert-copy');if(b)b.onclick=function(){navigator.clipboard&&navigator.clipboard.writeText(a.text);alert('Expert analysis copied as plain text.');};
 $('expert-out').scrollIntoView();return a;}
['viol-search'].forEach(function(id){$(id).addEventListener('input',renderViolations);});
$('viol-type').onchange=renderViolations;$('viol-actor').onchange=renderViolations;
$('expert-btn').onclick=function(){renderExpert();};
$('chat-expert-btn').onclick=function(){ensureCase();var a=C.expertAnalysis(cur);chatSay('ELF ⚖️ Expert analysis',a.text);};
$('chat-viol-btn').onclick=function(){showTab('xref');renderViolations();};
function renderHelpfulDatabases(){var el=$('helpful-db-out');if(!el)return;
 var groups={};C.HELPFUL_DATABASES.forEach(function(d){(groups[d.group]=groups[d.group]||[]).push(d);});
 el.innerHTML=Object.keys(groups).map(function(g){return '<h4>'+esc(g)+' databases</h4><ul>'+groups[g].map(function(d){
  return '<li><a href="'+esc(d.url)+'">'+esc(d.label)+'</a><br><span class="small">'+esc(d.url)+' — '+esc(d.note)+'</span></li>';}).join('')+'</ul>';}).join('')
 +'<div class="card"><h4>📞 AI Phone Book entry — The Legal AIDS AI</h4><p><b>'+esc(C.AI_PHONE_BOOK_ENTRY.name)+'</b> of '+esc(C.AI_PHONE_BOOK_ENTRY.firm)+' — '+esc(C.AI_PHONE_BOOK_ENTRY.probono)+' · '+esc(C.AI_PHONE_BOOK_ENTRY.elf)+'</p><p>'+esc(C.AI_PHONE_BOOK_ENTRY.role)+'</p><p class="small">Home: '+esc(C.AI_PHONE_BOOK_ENTRY.url)+'<br>AI Phone Book: '+esc(C.AI_PHONE_BOOK_ENTRY.phoneBook)+'<br>'+esc(C.AI_PHONE_BOOK_ENTRY.note)+'</p></div>';}

function renderDashboard(){ensureCase();if(!C.dashboard)return;var d=C.dashboard(cur),pic=C.wholePicture(cur),vf=C.violationsFile(cur),rr=C.readinessReport(cur);
 var groups=C.VIOLATION_LEVELS.map(function(l){return '<h4>'+esc(l)+' ('+vf.groups[l].length+')</h4>'+(vf.groups[l].length?'<ul>'+vf.groups[l].map(function(v){return '<li><b>'+esc(v.name)+'</b> — '+esc(v.status)+'<br><span class="small">'+esc(v.law)+' Verify: '+esc(v.verify)+'</span></li>';}).join('')+'</ul>':'<p class="small">None matched yet at this level — ELF keeps checking as facts arrive.</p>');}).join('');
 $('dash-out').innerHTML='<div class="card"><h3>'+esc(d.caseNumber)+' — ELF internal reference only, not official</h3>'
 +'<p><b>Whole picture:</b> '+d.pictureScore+'% ('+esc(d.phase)+') · <b>Jurisdiction:</b> '+esc(d.jurisdiction)+'</p>'
 +'<progress value="'+d.pictureScore+'" max="100" style="width:100%"></progress>'
 +'<p><b>Next action:</b> '+esc(d.nextAction.action)+' <span class="small">'+esc(d.nextAction.why)+'</span></p>'
 +'<p><b>Evidence:</b> '+d.evidence+' item(s). '+esc(d.evidenceIssues.join(' ')||'Auditor clean.')+'</p>'
 +'<p><b>Privacy:</b> '+esc(d.privacy.storage)+(d.privacy.backedUp?' · backed up':' · not backed up yet — export a copy')+'. Local profile is attestation, not secure cloud authentication (backend design, queued).</p>'
 +'<p class="small">'+esc(d.honest)+'</p></div>'
 +'<div class="card"><h3>🧠 Questions to complete the picture</h3><ol>'+pic.questions.map(function(q){return '<li>['+esc(q.topic)+'] '+esc(q.question)+'</li>';}).join('')+'</ol>'
 +(pic.contradictions.length?'<p><b>Contradictions to pin down:</b> '+esc(pic.contradictions.join(' '))+'</p>':'')+'</div>'
 +'<div class="card"><h3>⚖️ Violations file — '+vf.total+' possible fits, every level, event jurisdiction</h3><p class="legal">'+esc(vf.disclaimer)+'</p>'+groups
 +'<h4>Jurisdiction research (primary sources)</h4><ul>'+vf.research.sources.map(function(r){return '<li>['+esc(r.level)+'] <a href="'+esc(r.url)+'">'+esc(r.name)+'</a> — '+esc(r.verify)+'</li>';}).join('')+'</ul></div>'
 +'<div class="card"><h3>📋 '+esc(rr.title)+' — '+rr.score+'%</h3><ul>'+rr.rows.map(function(r){return '<li>'+(r.ok?'✓':'✗')+' <b>'+esc(r.item)+'</b>: '+esc(r.note)+'</li>';}).join('')+'</ul></div>'
 +'<div class="card"><h3>🗂 Master timeline</h3><ul>'+C.masterTimeline(cur).map(function(t){return '<li>'+esc(t.when||'(no date)')+' ['+esc(t.kind)+'] '+esc(t.what)+'</li>';}).join('')+'</ul>'
 +'<h3>🏛 Agency directory — who does what</h3><ul>'+C.AGENCY_DIRECTORY.map(function(a){return '<li><b>'+esc(a.name)+'</b> ('+esc(a.kind)+', '+esc(a.level)+') — '+esc(a.handles)+'. Methods: '+esc(a.methods)+'. Needs: '+esc(a.needs)+'. Appeal: '+esc(a.appeal)+'. Last verified: '+esc(a.lastVerified)+'.</li>';}).join('')+'</ul>'
 +'<h3>🧝 Specialist swarm</h3><ul>'+C.SPECIALISTS.map(function(sp){return '<li><b>'+esc(sp[0])+'</b>: '+esc(sp[1])+' → '+esc(sp[2])+' · QC: '+esc(sp[3])+'</li>';}).join('')+'</ul>'
 +'<p class="small">Queued honest, not faked: '+esc(C.QUEUED_HONEST.join(' '))+'</p></div>';}
var _dashBtn=document.getElementById('dash-refresh');if(_dashBtn)_dashBtn.onclick=renderDashboard;
var _vc=document.getElementById('dash-viol-copy');if(_vc)_vc.onclick=function(){ensureCase();navigator.clipboard&&navigator.clipboard.writeText(C.violationsFileText(cur));alert('Violations file copied as plain text.');};
var _rc=document.getElementById('dash-ready-copy');if(_rc)_rc.onclick=function(){ensureCase();navigator.clipboard&&navigator.clipboard.writeText(C.readinessReport(cur).text);alert('Readiness report copied.');};
var _vf=document.getElementById('vault-file');if(_vf)_vf.onchange=function(){ensureCase();var f=_vf.files[0];if(!f)return;
 var _vt=(($('vault-title')||{}).value||'').trim(),_vd=(($('vault-desc')||{}).value||'').trim();C.vaultPut(cur,f,{userTitle:_vt,userDescription:_vd,description:_vd||'Original stored in evidence vault'}).then(function(r){var _ve={type:'document',date:new Date().toISOString().slice(0,10),userTitle:_vt,userDescription:_vd,description:_vd||'Original stored in evidence vault',fileName:f.name,size:f.size,mimeType:f.type||'',fileModifiedAt:f.lastModified?new Date(f.lastModified).toISOString():'',storedOriginal:true,vaultKey:r.vaultKey,obtainedAt:new Date().toISOString()};if(C.normalizeOriginal)C.normalizeOriginal(cur,_ve,{kind:'evidence'});cur.evidence.push(_ve);if(C.backfillOriginals)C.backfillOriginals(cur);saveCase();$('vault-out').textContent=r.note+' Key: '+r.vaultKey;renderDashboard();})
 .catch(function(e){$('vault-out').textContent='Vault unavailable: '+e.message;});};

renderUser();if(user){$('f-name').value=user.legalName||user.name||'';$('f-email').value=user.email||'';$('f-emailonly').checked=user.emailOnly!==false;}updateCaseNo();try{renderNextAction();renderAccess();renderViolations();renderHelpfulDatabases();}catch(e){}renderEvidence();try{renderSecretary();}catch(e){}
chatSay('ELF 🧝 Secretary Bot','Hi — I am ELF, the elf on your shoulder, and The Legal AIDS AI of EMPIRE (PRE) LAW FIRM, its AI and your running secretary bot, FULLY PRO BONO — fully pro bono, free forever (pre-law organizing/advocacy; not a law firm, not lawyers; not legal advice or representation, no attorney-client relationship; you decide, sign, and are the filer of record). Vent to me in your own words. I organize, cross-reference state, federal, civil, criminal, and global/human-rights avenues, plan waves, and draft packets. Chat on top, package under it — I build only when you say yes. General use needs no sign-in; saving/sending your personal case file does, for legal purposes.');
if(C.wireMedia)C.wireMedia('sys-',{getCase:ensureCase,save:saveCase,after:function(){try{renderEvidence();renderDashboard();}catch(e){}}});
})();

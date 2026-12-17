(function(){
'use strict';var C=window.CaseAdvocate;
function $(id){return document.getElementById(id);}function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var user=null;try{user=JSON.parse(localStorage.getItem('sca-user')||'null');}catch(e){}
var cur=null,pendingOffer=false,chatCase=null;
function intake(){return{name:$('f-name').value.trim(),email:$('f-email').value.trim(),emailOnly:$('f-emailonly').checked,eventDate:$('f-date').value,eventPlace:$('f-place').value.trim(),vent:$('f-vent').value.trim(),people:$('f-people').value.trim(),outcome:$('f-outcome').value.trim(),excluded:$('f-excluded').value.trim()};}
function ensureCase(){var i=intake();if(!cur||cur.caseNumber!==C.caseNumber(i)){var keep=cur;cur=C.newCase(i,user);if(keep&&keep.caseNumber===cur.caseNumber)cur=keep;else if(keep){cur.evidence=keep.evidence;cur.contextNote=keep.contextNote;cur.ledger=keep.ledger;cur.consentLog=keep.consentLog;cur.auditTrail=keep.auditTrail;cur.signature=keep.signature;}}cur.intake=i;if(user)cur.owner={name:user.name,email:user.email};return cur;}
function gate(action){if(C.canDo(action,user))return true;alert('Sign-in required for legal purposes.\n\nGeneral use is open to anyone: vent, organize, cross-reference, wave plan, packet draft, browse.\n\nSaving/opening/managing your personal case file, evidence, ledger, signing, and sending require a signed-in attested identity — you are the filer of record. Use the Sign In box at the top.');showTab('vent');return false;}
function renderUser(){$('userbox').innerHTML=user?('Signed in (local profile): <b>'+esc(user.name)+'</b> &lt;'+esc(user.email)+'&gt; — attested: '+(C.attested(user)?'yes':'no')+' <button id="signout">Sign out</button>'):'General mode — no sign-in. Vent, organize, cross-reference, plan waves, draft packets free. Sign in (for legal purposes) to save/manage/send your personal case file.';
 var b=$('signout');if(b)b.onclick=function(){user=null;localStorage.removeItem('sca-user');renderUser();};}
$('signin-btn').onclick=function(){var name=$('si-name').value.trim(),email=$('si-email').value.trim(),att=$('si-attest').checked;
 if(!name||!email){alert('Enter your legal name and email. No password is collected on this page.');return;}
 if(!att){alert('Attestation required for legal purposes: check the box attesting you are '+name+', these are your facts and evidence, and you are the filer of record.');return;}
 user={name:name,email:email,attestation:{agreed:true,name:name,timestamp:new Date().toISOString(),statement:'I attest I am '+name+'; these are my facts and my evidence; I am the filer of record.'}};
 localStorage.setItem('sca-user',JSON.stringify(user));$('f-name').value=name;$('f-email').value=email;renderUser();alert('Signed in locally as '+name+'. Your case file is tied to this identity on this device. Cloud account sync is the Apex/Worker backend path when deployed (design, labeled honestly).');};
$('google-btn').onclick=function(){alert('Passwordless sign-in design: "Continue with Google" (or another provider) is the cloud path when the Apex/Worker backend is deployed — no password, no keys for you to enter, ever. Until then, use the local profile sign-in above; it works now on this device.');};
function showTab(id){document.querySelectorAll('.tabbtn').forEach(function(b){b.classList.toggle('active',b.dataset.tab===id);});document.querySelectorAll('.tab').forEach(function(t){t.style.display=t.id==='tab-'+id?'block':'none';});if(id==='case')renderCase();if(id==='xref')renderXref();if(id==='waves')renderWaves();if(id==='packet')renderPacket();if(id==='manager')renderManager();window.scrollTo(0,0);}
document.querySelectorAll('.tabbtn').forEach(function(b){b.onclick=function(){showTab(b.dataset.tab);};});
$('example-btn').onclick=function(){$('f-name').value='Jordan Example (fictional)';$('f-email').value='jordan@example.org';$('f-emailonly').checked=true;$('f-date').value='2026-01-10';$('f-place').value='Example City (fictional example)';$('f-vent').value='On January 9, 2026 I gave written notice that the visitor was not welcome and would not leave. On January 10, 2026 at 8:30 pm the visitor returned, threatened me and damaged my door. I called 911. The officer refused to give a badge number and told me to leave my own house. There is bodycam video and camera footage. I think the officer maybe knew the visitor.';$('f-people').value='Visitor (fictional); responding officer, badge unknown';$('f-outcome').value='Written review, preservation of bodycam footage, and a record number';$('f-excluded').value='unrelated hobby material';cur=null;updateCaseNo();};
function updateCaseNo(){var i=intake();$('caseno').textContent=(i.name||i.vent)?('Your case number: '+C.caseNumber(i)+'  (deterministic — same intake, same number)'):'Fill in name + event to get your case number (JAH-CASE-YYYY-######).';}
['f-name','f-email','f-date','f-place','f-vent'].forEach(function(id){$(id).addEventListener('input',updateCaseNo);});
$('organize-btn').onclick=function(){ensureCase();showTab('case');};
$('ev-add').onclick=function(){if(!gate('evidence'))return;ensureCase();cur.evidence.push({type:$('ev-type').value,date:$('ev-date').value,description:$('ev-desc').value.trim(),fileName:$('ev-file').value.trim()});$('ev-desc').value='';$('ev-file').value='';renderEvidence();};
function renderEvidence(){ensureCase();$('ev-list').innerHTML=C.orderExhibits(cur.evidence).map(function(e){return '<li><b>'+esc(e.label)+'</b> ['+esc(e.type)+'] '+esc(e.date)+' — '+esc(e.description)+(e.fileName?' (file: '+esc(e.fileName)+')':'')+'</li>';}).join('')||'<li>No evidence listed yet. File names only — evidence stays on your device unless you approve sending it.</li>';}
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
 $('case-save').onclick=function(){if(!gate('save'))return;ensureCase();localStorage.setItem('sca-case-'+cur.caseNumber,JSON.stringify(cur));alert('Saved on this device under '+cur.caseNumber+', tied to '+user.name+'. Export a file copy to keep it anywhere.');};
 $('case-export').onclick=function(){if(!gate('export-personal'))return;ensureCase();download(cur.caseNumber+'.txt',C.caseFileText(cur),'text/plain');download(cur.caseNumber+'.json',C.exportCaseJSON(cur),'application/json');};
 $('case-copy').onclick=function(){ensureCase();$('case-text').textContent=C.caseFileText(cur);navigator.clipboard&&navigator.clipboard.writeText(C.caseFileText(cur));};
 $('case-import').onchange=function(ev){if(!gate('open'))return;var f=ev.target.files[0];if(!f)return;f.text().then(function(t){cur=C.importCaseJSON(t);fillIntake(cur.intake);renderCase();alert('Imported '+cur.caseNumber);});};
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
function updatePacket(){ensureCase();$('pkt-text').value=C.buildPacket(cur,$('pkt-recipient').value);}
$('pkt-recipient').onchange=updatePacket;
$('pkt-copy').onclick=function(){navigator.clipboard&&navigator.clipboard.writeText($('pkt-text').value);alert('Packet copied as plain text.');};
$('pkt-download').onclick=function(){ensureCase();download(cur.caseNumber+'-packet.txt',$('pkt-text').value,'text/plain');};
$('pkt-print').onclick=function(){var w=window.open('','_blank');w.document.write('<pre>'+esc($('pkt-text').value)+'</pre>');w.document.close();w.print();};
$('sig-save').onclick=function(){if(!gate('sign'))return;ensureCase();cur.signature={typedName:$('sig-name').value.trim(),date:$('sig-date').value,drawn:$('sig-drawn').value.trim()};updatePacket();alert('Signature saved only inside your case file on this device.');};
$('send-prepare').onclick=function(){ensureCase();$('send-to').value=$('send-to').value||'';$('send-subject').value='Formal complaint packet — '+cur.caseNumber+' — '+(cur.intake.name||'');$('send-body').value=$('pkt-text').value;$('send-gate').style.display='block';};
$('send-approve').onclick=function(){if(!gate('send'))return;ensureCase();
 var res=C.approveSend(cur,user,{recipient:$('send-to').value.trim(),subject:$('send-subject').value,body:$('send-body').value,approved:$('send-check').checked,route:'mailto/copy-paste'});
 if(!res.ok){alert(res.error);return;}
 localStorage.setItem('sca-case-'+cur.caseNumber,JSON.stringify(cur));
 $('send-result').innerHTML='Consent + audit entries written to your case file at '+esc(res.timestamp)+'.<br><a href="'+esc(res.mailto)+'">Open in your email app (mailto)</a> — you press send there. Or copy-paste the exact text above into the official form/mail. Backend email sending is the Apex/Worker cloud path when deployed (Singularity backend design, not established fact); today the send is yours, approved by you, exact text shown.';
 cur.ledger.push({recipient:$('send-to').value.trim(),state:'approved',date:res.timestamp.slice(0,10),recordNumber:'',notes:'Approved exact text; mailto/copy-paste route'});};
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
$('chat-send').onclick=function(){var msg=$('chat-input').value.trim();if(!msg)return;$('chat-input').value='';chatSay('You',msg);ensureCase();chatCase=cur;var r=C.chatReply(msg,cur,pendingOffer);pendingOffer=!!r.offer;chatSay('Case Advocate AI',r.text);if(r.build){showTab('case');}};
renderUser();updateCaseNo();renderEvidence();
chatSay('Case Advocate AI','Hi — vent to me in your own words. I organize, cross-reference state, federal, civil, criminal, and global/human-rights avenues, plan waves, and draft packets. Chat on top, package under it — I build only when you say yes. General use needs no sign-in; saving/sending your personal case file does, for legal purposes.');
})();

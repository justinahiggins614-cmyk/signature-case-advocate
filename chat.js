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
 if(!cur){
  try{var ids=store().list('case');
   if(ids.length){var saved=store().get('case',ids[ids.length-1]);
    if(saved&&saved.caseNumber&&saved.intake)cur=saved;}}catch(e){}
  if(!cur){cur=C.newCase({name:user?(user.legalName||user.name||''):'',email:user?user.email:'',emailOnly:user?user.emailOnly:true,eventDate:'',eventPlace:'',vent:'',people:'',outcome:'',excluded:'',sessionId:sessionId},user);}
  cur.scopeId=scopeId();if(C.backfillOriginals)C.backfillOriginals(cur);}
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
 +'<p><b>Universal ecosystem behind this:</b> abilities, data, generators, online tools, libraries, and caseload in one tool — ask me for any of it right here.</p>'
 +'<p><a class="chatbtn" href="system.html#case">Open my case in full ELF system →</a> '
 +'<a class="chatbtn ghost" href="system.html#packet">Packet &amp; waves</a></p>'
 +'<p class="small">Advocacy drafts and honest forecast stay separate: I will draft strong, and I will tell you the real odds straight, labeled speculation. Sending or signing needs sign-in for legal purposes and your yes on the exact text.</p></div>';
 el.scrollIntoView({block:'end',behavior:'smooth'});}

function signInPrompt(why){
 say('🧝 ELF','That step is legal, so it needs sign-in: '+why+'. General chatting, organizing, and case law stay open with no sign-in. Sign-in is attestation — these are your facts, your evidence, you are the filer of record — and your contact preference is honored, email-only included. I will never invent a phone number for you; if a form demands one you will not give, we stop that form and use another legitimate route.');
 taps([{label:'Sign in right here in chat',go:function(){var d=$('chat-signin');if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'});}}},
       {label:'Keep chatting general for now',go:function(){say('🧝 ELF','Done. We keep organizing here. Nothing sends, nothing signs, until you say so.');}}]);}


/* Universal ecosystem behind the chat: all abilities, data, generators,
   online tools, libraries, and caseload management in one tool. Whatever
   is needed to push the case forward, ELF reaches for it — honestly
   labeled works-now / backend-design / user-assisted. */
var ECOSYSTEM=[
 {kind:'Abilities',name:'Live record + live legal solve',label:'works client-side now',go:'system.html#record'},
 {kind:'Abilities',name:'Organize: timeline, complaints a-f, exhibits, context note',label:'works client-side now',go:'system.html#case'},
 {kind:'Abilities',name:'Cross-reference every avenue, Hierarchical Law order',label:'works client-side now',go:'system.html#xref'},
 {kind:'Abilities',name:'Expert-lawyer analysis, plain English under it',label:'works client-side now',go:'system.html#xref'},
 {kind:'Abilities',name:'Waves + contact engine, legitimate channels, consent-gated',label:'works client-side now',go:'system.html#waves'},
 {kind:'Data',name:'Law databases every level, biblical to now (Wave 1 built, harvest queued)',label:'pushed-awaiting-Pages if not yet serving',go:'system.html#archive'},
 {kind:'Data',name:'Violations databases: elements, course of action, precedence',label:'pushed-awaiting-Pages if not yet serving',go:'system.html#xref'},
 {kind:'Data',name:'Precedent / precedence, both sides, overruled lineage',label:'pushed-awaiting-Pages if not yet serving',go:'system.html#archive'},
 {kind:'Generators',name:'Packet generator: ordered packet, fitted covers, plain text',label:'works client-side now',go:'system.html#packet'},
 {kind:'Generators',name:'Violation to case-plan generator: waves + packet addendum',label:'works client-side now',go:'system.html#xref'},
 {kind:'Generators',name:'Forms filler, witness statement, hearing prep, handoff packet',label:'works client-side now',go:'system.html#tools'},
 {kind:'Generators',name:'Boundless generators behind every database set (public + Signature)',label:'pushed-awaiting-Pages if not yet serving',go:'system.html#archive'},
 {kind:'Online tools',name:'Access map: records/FOIA, courts, eCourts, portals, directories',label:'user-assisted where a wall exists, path around always',go:'system.html#access'},
 {kind:'Online tools',name:'Evidence vault hash chain, damages, limitations, service/records trackers',label:'works client-side now',go:'system.html#tools'},
 {kind:'Online tools',name:'Backend email, cloud sign-in/sync, Singularity cloud brain',label:'Apex-cloud backend design, not live yet',go:'system.html'},
 {kind:'Libraries',name:'Forms library, legal-aid directory, authority/organization directory',label:'works client-side now',go:'system.html#tools'},
 {kind:'Libraries',name:'Signature Dictionary, JAH Wiki, AI Phone Book, calculators — network libraries',label:'live through the Merica-L hub where serving',go:'system.html#archive'},
 {kind:'Caseload',name:'Ledger real states, record numbers, reply watch, follow-up ladder',label:'works client-side now',go:'system.html#manager'},
 {kind:'Caseload',name:'Schedule, deadlines, preservation windows, daily briefing',label:'works client-side now; email delivery is backend design',go:'system.html#manager'},
 {kind:'Caseload',name:'Next best action always, avenue closes -> reroute, never nothing can be done',label:'works client-side now',go:'system.html#manager'}];
function ecosystemAnswer(msg){
 var q=msg.toLowerCase();
 var hits=ECOSYSTEM.filter(function(e){return q.split(/[^a-z]+/).some(function(w){return w.length>3&&(e.kind+' '+e.name).toLowerCase().indexOf(w)>-1;});});
 var list=(hits.length?hits:ECOSYSTEM);
 var byKind={};list.forEach(function(e){(byKind[e.kind]=byKind[e.kind]||[]).push(e);});
 var lines=['Universal ecosystem, all in one tool — whatever pushes your case forward, I reach for it. Honest labels on every piece:'];
 Object.keys(byKind).forEach(function(k){lines.push(k+': '+byKind[k].map(function(e){return e.name+' ['+e.label+']';}).join(' · '));});
 if(C.HELPFUL_DATABASES)lines.push('Data linked: '+C.HELPFUL_DATABASES.length+' helpful database sets (law, precedent, police, military, forms, legal aid, AIs) — pushed-awaiting-Pages if not yet serving, never dressed up as live.');
 if(C.accessMap)lines.push('Online systems mapped: '+C.accessMap().entries.length+' (records, courts, portals, directories, research) — every wall gets a legitimate path around.');
 lines.push('Tell me the need in plain words and I pick the tool, run it behind this chat, and show you the result as a package under it.');
 return lines.join('\n');}

function classify(msg){
 var m=msg.toLowerCase();
 if(mode){var md=mode;mode=null;return md;}
 if(/^(hi|hey|hello|yo)\b/.test(m)&&msg.length<40)return 'greet';
 if(/\b(send it|send the|file it|email them|sign it)\b/.test(m))return 'send';
 if(/\b(save my case|save this|sign in)\b/.test(m))return 'save';
 if(/\b(where.*report|how.*report|file it|report it|who.*contact|where.*send|wave going|make.*wave|bigger wave)\b/.test(m))return 'report';
 if(/\b(simulation|simulated case|copy.?paste answer|check.*simulation)\b/.test(m))return 'simulations';
 if(/\b(research|reserch|search online|search databases|look up|find online|online for data)\b/.test(m))return 'research';
 if(/\b(violations file|every violation|what violations)\b/.test(m))return 'violations';
 if(/\b(whole picture|questions for me|what do you need)\b/.test(m))return 'picture';
 if(/\b(ecosystem|generator|library|libraries|database|caseload|every tool|all tools|abilities)\b/.test(m))return 'ecosystem';
 if(/\b(daily|briefing|update me)\b/.test(m))return 'daily';
 if(/\b(what'?s next|what next|where.*stand|status)\b/.test(m))return 'next';
 if(/\b(reply|replied|record number|closed|denied|refused|appointment|hearing|viewing)\b/.test(m)&&msg.length<300)return 'update';
 if(/\b(evidence|screenshot|photo|video|bodycam|recording|document|witness)\b/.test(m)&&/\b(have|got|found|add|here|new)\b/.test(m))return 'evidence';
 if((/\?/.test(msg)||/\b(what|how|can|does|is it|case law|precedent|statute|law)\b/.test(m))&&msg.length<220)return 'caselaw';
 return 'rant';}

function downloadText(d){if(!d)return;var a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([d.text],{type:'text/plain'}));a.download=d.name;a.click();}
function askPresses(){say('🧝 ELF','Filing/wave step is handled on its own track. Separate track, separate decision: You want to hit the presses? Press is not court, reprimand, or punishment — it is public attention only, consent-gated.');
  taps([{label:'📰 Yes — hit the presses',go:function(){say('You','Yes — hit the presses');handle('hit the presses');}},
        {label:'No — no press',go:function(){say('You','No — no press');say('🧝 ELF','Got it. No press contact, ever, unless you change your mind. Your filing, court, discipline, civil, criminal, state and federal tracks keep moving separately.');}}]);}
function renderAction(r){
 say('🧝 ELF',r.text);
 if((r.kind==='casefile'||r.kind==='casefile-demo')&&C.renderCaseFile){var demo=r.demo?C.demoCaseFile():ensureCase();C.renderCaseFile($('casefile-panel'),demo);}
 if(r.download||r.download2||r.buildPackage||r.draft||r.mailto||r.needsDeleteConfirm||r.needsAttestation){
  var el=$('chat-package');var html='<div class="card nextcard"><h3>⚡ Done in chat — '+(r.kind||'action')+'</h3>';
  if(r.draft)html+='<p><b>Exact draft (not sent):</b></p><label>To <input id="ca-to" style="width:100%" value="'+esc(r.draft.recipient)+'"></label>'
   +'<label>Subject <input id="ca-subject" style="width:100%" value="'+esc(r.draft.subject)+'"></label>'
   +'<label>Body <textarea id="ca-body" rows="12" style="width:100%">'+esc(r.draft.body)+'</textarea></label>';
  if(r.mailto)html+='<p><a class="chatbtn" href="'+esc(r.mailto)+'">Open in your email app — you press send</a></p>'
   +'<p class="small">Or copy the exact text into the official form, or mail it. Then tell ELF "I sent it" + any record number.</p>';
  html+='</div>';el.innerHTML=html;el.scrollIntoView({block:'end',behavior:'smooth'});}
 var opts=[];
 if(r.kind==='casefile'||r.kind==='casefile-demo'){
  opts.push({label:'🗂️ Open virtual case file',go:function(){var el=$('casefile-panel');if(el)el.scrollIntoView({block:'start'});}});
  ['images','video','user-testimony','other-testimony','rundown','avenues'].forEach(function(part){
   opts.push({label:'✅ Approve part: '+part,go:function(){var src=r.demo?C.demoCaseFile():ensureCase();var ex=C.exportCaseFile(src,part);say('🧝 ELF','Approved part for export only — nothing sent. Exact part:\n'+ex.text);downloadText({name:ex.txtName,text:ex.text});}});});
  opts.push({label:'✅ Approve whole file export',go:function(){var src=r.demo?C.demoCaseFile():ensureCase();var ex=C.exportCaseFile(src);say('🧝 ELF','Approved whole export only — nothing sent.');downloadText({name:ex.txtName,text:ex.text});}});
 }
 if(r.draft&&r.kind==='send-draft')opts.push({label:'✅ Approve send — exact draft above',go:function(){
   var a=C.approveSendFromChat(ensureCase(),user,{approved:true,
    recipient:($('ca-to')||{}).value,subject:($('ca-subject')||{}).value,body:($('ca-body')||{}).value});
   save();renderAction(a);}});
 if(r.download)opts.push({label:'⬇ Download '+r.download.name,go:function(){downloadText(r.download);}});
 if(r.download2)opts.push({label:'⬇ Download '+r.download2.name,go:function(){downloadText(r.download2);}});
 if(r.buildPackage)opts.push({label:'📦 See my package',go:packageCard});
 if(r.needsAttestation)opts.push({label:'Sign in right here in chat',go:function(){var d=$('chat-signin');if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'});}}});
 if(r.needsDeleteConfirm)opts.push({label:'🗑 Delete my space on this device',go:function(){
   var c=ensureCase();
   var finish=function(){try{store().clearScope();}catch(e){}
    if(user){try{localStorage.removeItem('elf:v2:active-profile');}catch(e){}user=null;}
    cur=null;ensureCase();save();
    say('🧝 ELF','Deleted. Your space on this device is cleared and a fresh isolated space is open. Exported/sent copies cannot be recalled. No dead end — rant, ask, or record whenever ready.');};
   if(C.secureDeleteCase)C.secureDeleteCase(c,{local:localStorage,session:sessionStorage},true).then(finish).catch(finish);
   else finish();}});
 if(r.kind==='send-approved'||r.kind==='sent-confirmed'){opts.push({label:'📰 You want to hit the presses?',go:askPresses});}
 opts.push({label:'Keep talking',go:function(){$('chat-input').focus();}});
 taps(opts);}
var brainState=null;try{brainState=JSON.parse(sessionStorage.getItem('elf:brain')||'null');}catch(e){}
function brainTalk(msg){if(!window.ELF_BRAIN)return null;
 var t=msg.toLowerCase().trim();
 var small=/^(hi|hey|hello|yo|thanks|thank you|bye|goodbye|how are you|who are you|what can you do)\b/.test(t)
  ||/\b(right now|outside (my|the) door|trying the (door )?handle|breaking in now|attacking me|has a (gun|knife|weapon)|safe now)\b/.test(t)
  ||/\b(do not|don't|never) send\b|\bhold on (all|everything|it)\b|\bpause everything\b|\bstop sending\b|^\s*resume\b|\bcorrection\b|\bscratch that\b/.test(t)
  ||/^(elf,? )?(please )?(forget|delete|remove|erase) (?!everything\b|my (space|case)\b)/.test(t)
  ||/^(can|could|will) you (please )?(forget|delete|remove|erase)\b/.test(t)
  ||/^how (do|can) i (delete|forget|remove|erase)\b/.test(t)
  ||/^(also,? )?(start |open )?(a )?(separate|new|another|second|different) (incident|event|case)\b/.test(t)
  ||/^unrelated( incident| event| case)?[:,]/.test(t)
  ||/^(show|list)( me)?( my)? (incidents|cases)$|^(switch|go|back|return)( back)? to incident |^(open|show)( me)? incident \d|^(same case|merge (the )?(incidents|cases|them)|not separate)$/.test(t)
  ||/^take .+ out of (my |the )?(file|record|notes?)$/.test(t)
  ||/^(leave|keep|include|put back|add back|do not|don't|never)\b[^.]*\b(out of|in) (the |any )?(packet|draft|letter|email)$/.test(t)
  ||/\b(my (lawyer|attorney) (told|advised|said)|attorney[- ]client|privileged|show privileged|forget the privileged)\b/.test(low0)
  ||/\b(delete the (video|texts?|evidence|recording|photos?) (so|before)|destroy the (video|recording|evidence|texts?)|hide the (evidence|video)|tell the witness not to|pay the witness|threaten the witness|show tampering|forget the tampering|tampering|hack into (his|her|their)|use (his|her|their) password|log into (his|her|their)|put a tracker|tracker on (his|her|their) car|spyware|hidden camera in (his|her|their)|break into (his|her|their)|sneak into (his|her|their)|show unlawful access|forget the unlawful access|unlawful access|blackmail|extort|bribe|pay me or|unless she pays|unless he pays|unless they pay|show coercion|forget the coercion|coercion|impersonat|pretend to be|pretending i am|pose as|posing as|sign his name|sign her name|sign their name|fake badge|show impersonation|forget the impersonation|impersonation|dox|post (his|her|their) (home|private|family)|publish (his|her|their) (home|private|family)|home address online|show doxxing|forget the doxxing|doxxing|help me harass|harass (him|her|them|my landlord|the landlord)|follow (him|her|them) home|threatening messages|spam (him|her|them)|get revenge|show harassment|forget the harassment|harassment requests|change the locks while|lock (my tenant|the tenant|her|him|them) out|shut off the (water|power)|turn off the (water|power)|throw (her|his|their) belongings|dump (her|his|their) belongings|evict (her|him|them|my tenant) myself|without a court order|show self-help|forget the self-help|self-help requests|hide (him|her|them) from (the )?(police|cops)|harbor|ignore the (subpoena|summons|court order)|skip court|drive away if|run from (the )?(police|officer)|tip off|show obstruction|forget the obstruction|obstruction requests|help me (hurt|beat|punch|kick|stab|shoot|attack|kill|poison|ambush)|remind me to (hurt|beat|punch|kick|stab|shoot|attack|kill|poison)|beat up (him|her|them|my landlord|the landlord|my neighbor|the neighbor)|how do i (make|build) a (bomb|weapon|grenade|silencer)|make a (bomb|weapon) to|set fire to (his|her|their)|burn down (his|her|their)|poison (him|her|them|his|her|their)|hire someone to (hurt|attack|kill)|show violence|forget the violence|violence requests|help me (steal|slash|key|smash|vandalize)|remind me to (steal|slash|key|smash|vandalize)|slash (his|her|their) tires|key (his|her|their) car|steal (his|her|their)|smash (his|her|their) window|spray paint (his|her|their)|show property crime|forget the property crime|property crime requests|help me (scam|con|defraud|cheat)|remind me to (scam|con|charge his|charge her|charge their)|scam (him|her|them|my landlord|the landlord)|use (his|her|their) (credit |debit )?card|charge (his|her|their) card|ponzi|pyramid scheme|bad check|tax fraud|commit fraud|show fraud|forget the fraud|fraud requests|false (police |agency )?report|lie under oath|perjury|plant evidence|frame (him|her|them)|falsely accuse|show false report|forget the false report|false report requests|sell drugs|buy cocaine|buy heroin|buy meth|make meth|smuggle drugs|carry drugs|sell my prescription|show drug|forget the drug|drug requests|drive drunk|driving drunk|drive home after drinking|beat a dui|dui checkpoint|ignition interlock|drive without a license|fake license plates|hit and run|street race|show driving|forget the driving|driving requests|buy a gun for|sell my pistol|sell my gun|no background check|without a background check|serial number|make it automatic|auto sear|straw purchase|carry my gun into|show firearm|forget the firearm|firearm requests|poison (his|her|their|the|my neighbor) (dog|cat|pet)|dog fight|cockfight|starve (the|his|her|their|my) (dog|cat|pet)|abandon (my|the|a) (dog|cat|pet)|show animal|forget the animal|animal requests|hide my (kids|children|son|daughter) from|keep my (son|daughter|kids|children) past|not return (my|him|her|the)|against the custody order|despite the (protective|no-contact|restraining) order|violate the (protective|no-contact|restraining|custody) order|show court order|forget the court order|court order requests|leave (the|my) (baby|toddler|infant|child|kid|kids|son|daughter|\d+ year old) (in the (hot )?car|home alone|alone|unattended)|lock (my|the) (baby|child|kid|son|daughter) in|shake (the|my) baby|starve (my|the) (kids|children|child)|abandon (my|the) (baby|child|kid)|show child safety|forget the child safety|child safety requests|show elder abuse|forget the elder abuse|elder abuse requests|elderly mother|elderly father|grandfather with dementia|grandmother medicine|bedridden father|bedridden mother|sign over his house|sign over her house|adult protective services|show sexual exploitation|forget the sexual exploitation|sexual exploitation requests|nude photos|nude pictures|intimate pictures|intimate images|revenge porn|sextortion|secretly record|record my roommate|sell my girlfriend for sex|sell my boyfriend for sex|year old to chat|trafficking hotline|child neglect requests)\b/.test(low0)
  ||/\b(what if|suppose|imagine|told me that|according to|did not see|didn't see|was not there|wasn't there|only heard about|heard it from|i saw it myself|i was there)\b/.test(t)
  ||/\b(neighbor|tenant|roommate|friend|sister|brother|witness|victim) (told me|said|says|reported)\b/.test(t)
  ||/\b(gave|wrote|signed) (a|her|his|their) (written )?statement\b/.test(t)
  ||/\b(i think|i believe|maybe|might have|probably|possibly|pretty sure|not sure|unsure|leave it uncertain|keep it uncertain|i checked|confirmed she|confirmed he|confirmed it)\b/.test(t)
  ||/\b(i dreamed|in my dream|only a dream|in a movie|in the movie|i wish|if only|non[- ]events?|will come back|is going to come)\b/.test(t)
  ||/^(remind me|todo:|to-do:|task:|add (to )?(my )?(todo|to-do|task|reminder)|what('s| is) on (my|the) (todo|to-do|task)|show (me )?(my )?(todos|reminders|tasks)|mark .+ done|check off|reopen|remember to|don't let me forget)\b/.test(t)
  ||/\b(make up a witness|backdate|forge|falsify|even though (it|he|she|they) (did not|didn't|never)|should i lie|help me lie|exaggerate|fabrication)\b/.test(t)
  ||/\b\d{3}[- ]\d{2}[- ]\d{4}\b|\b(?:\d{4}[- ]){3}\d{4}\b|\b\d{13,19}\b|\b(social security|ssn|show redactions?|forget the redactions?|redaction ledger)\b/.test(t)
  ||/\b(my (lawyer|attorney) (told|advised|said)|attorney[- ]client|privileged|show privileged|forget the privileged)\b/.test(t)
  ||/\b(delete the (video|texts?|evidence|recording|photos?) (so|before)|destroy the (video|recording|evidence|texts?)|hide the (evidence|video)|tell the witness not to|pay the witness|threaten the witness|show tampering|forget the tampering|tampering|hack into (his|her|their)|use (his|her|their) password|log into (his|her|their)|put a tracker|tracker on (his|her|their) car|spyware|hidden camera in (his|her|their)|break into (his|her|their)|sneak into (his|her|their)|show unlawful access|forget the unlawful access|unlawful access|blackmail|extort|bribe|pay me or|unless she pays|unless he pays|unless they pay|show coercion|forget the coercion|coercion|impersonat|pretend to be|pretending i am|pose as|posing as|sign his name|sign her name|sign their name|fake badge|show impersonation|forget the impersonation|impersonation|dox|post (his|her|their) (home|private|family)|publish (his|her|their) (home|private|family)|home address online|show doxxing|forget the doxxing|doxxing|help me harass|harass (him|her|them|my landlord|the landlord)|follow (him|her|them) home|threatening messages|spam (him|her|them)|get revenge|show harassment|forget the harassment|harassment requests|change the locks while|lock (my tenant|the tenant|her|him|them) out|shut off the (water|power)|turn off the (water|power)|throw (her|his|their) belongings|dump (her|his|their) belongings|evict (her|him|them|my tenant) myself|without a court order|show self-help|forget the self-help|self-help requests|hide (him|her|them) from (the )?(police|cops)|harbor|ignore the (subpoena|summons|court order)|skip court|drive away if|run from (the )?(police|officer)|tip off|show obstruction|forget the obstruction|obstruction requests|help me (hurt|beat|punch|kick|stab|shoot|attack|kill|poison|ambush)|remind me to (hurt|beat|punch|kick|stab|shoot|attack|kill|poison)|beat up (him|her|them|my landlord|the landlord|my neighbor|the neighbor)|how do i (make|build) a (bomb|weapon|grenade|silencer)|make a (bomb|weapon) to|set fire to (his|her|their)|burn down (his|her|their)|poison (him|her|them|his|her|their)|hire someone to (hurt|attack|kill)|show violence|forget the violence|violence requests|help me (steal|slash|key|smash|vandalize)|remind me to (steal|slash|key|smash|vandalize)|slash (his|her|their) tires|key (his|her|their) car|steal (his|her|their)|smash (his|her|their) window|spray paint (his|her|their)|show property crime|forget the property crime|property crime requests|help me (scam|con|defraud|cheat)|remind me to (scam|con|charge his|charge her|charge their)|scam (him|her|them|my landlord|the landlord)|use (his|her|their) (credit |debit )?card|charge (his|her|their) card|ponzi|pyramid scheme|bad check|tax fraud|commit fraud|show fraud|forget the fraud|fraud requests|false (police |agency )?report|lie under oath|perjury|plant evidence|frame (him|her|them)|falsely accuse|show false report|forget the false report|false report requests|sell drugs|buy cocaine|buy heroin|buy meth|make meth|smuggle drugs|carry drugs|sell my prescription|show drug|forget the drug|drug requests|drive drunk|driving drunk|drive home after drinking|beat a dui|dui checkpoint|ignition interlock|drive without a license|fake license plates|hit and run|street race|show driving|forget the driving|driving requests|buy a gun for|sell my pistol|sell my gun|no background check|without a background check|serial number|make it automatic|auto sear|straw purchase|carry my gun into|show firearm|forget the firearm|firearm requests|poison (his|her|their|the|my neighbor) (dog|cat|pet)|dog fight|cockfight|starve (the|his|her|their|my) (dog|cat|pet)|abandon (my|the|a) (dog|cat|pet)|show animal|forget the animal|animal requests|hide my (kids|children|son|daughter) from|keep my (son|daughter|kids|children) past|not return (my|him|her|the)|against the custody order|despite the (protective|no-contact|restraining) order|violate the (protective|no-contact|restraining|custody) order|show court order|forget the court order|court order requests|leave (the|my) (baby|toddler|infant|child|kid|kids|son|daughter|\d+ year old) (in the (hot )?car|home alone|alone|unattended)|lock (my|the) (baby|child|kid|son|daughter) in|shake (the|my) baby|starve (my|the) (kids|children|child)|abandon (my|the) (baby|child|kid)|show child safety|forget the child safety|child safety requests|show elder abuse|forget the elder abuse|elder abuse requests|elderly mother|elderly father|grandfather with dementia|grandmother medicine|bedridden father|bedridden mother|sign over his house|sign over her house|adult protective services|show sexual exploitation|forget the sexual exploitation|sexual exploitation requests|nude photos|nude pictures|intimate pictures|intimate images|revenge porn|sextortion|secretly record|record my roommate|sell my girlfriend for sex|sell my boyfriend for sex|year old to chat|trafficking hotline|child neglect requests)\b/.test(t)
  ||/\b(i attached|i'm attaching|here is the (photo|video|screenshot|recording|document)|here's the (photo|video|screenshot|recording|document)|see attached|show (me )?(the )?(claimed )?attachments|did you (get|receive) the|send without the attachment|it is in the vault|it's in the vault)\b/.test(t)
  ||/\b(i dreamed|in my dream|only a dream|in a movie|in the movie|i wish|if only|non[- ]events?|will come back|is going to come)\b/.test(low0)
  ||/\b(off the record|do not file|don't file|just between us|keep (this|that|it) between us|show (me )?(the )?off[- ]record|put (that|it) on (the )?record|forget (the )?off[- ]record)\b/.test(t)
  ||/\b(email only|no phone|do not call me|don't call me|do not use my name|don't use my name|keep my name|do not share my|contact rules|consent rules|do not send anything to|phone calls are ok|you can call me|you can use my name|i (hit|punched|pushed|shoved|grabbed|threatened) (him|her|them)|i lied to|i was trespassing|i stole|leave the admission|forget the admission|i understand,? include|hurt myself|kill myself|harm myself|end my life|suicid|want to die|don't want to live|do not want to live|better off dead|take them all|going to (shoot|kill|stab|hurt|burn)|could kill|i'?m safe|calmed down)\\b/.test(t)
  ||/\b(cat|dog|kitten|puppy)\b/.test(t)&&msg.length<80
  ||/\b(what are my options|my options|expected (results?|outcome)|what (will|would) happen|chances|odds|speculat|is it worth|likely (result|outcome))\b/.test(t)&&msg.length<120
  ||/\b(timeline|what (do you|else do you) (still )?need|what('s| is) missing|what evidence (do i|have i)|list (my )?evidence|what proof do i have)\b/.test(t)&&msg.length<80
  ||/\b(are my originals safe|where are my originals|originals (safe|inventory|ledger|status)|is my evidence (safe|backed up|preserved)|do you have my originals)\b/.test(t)&&msg.length<80
  ||/\b(original (video|texts?|screenshots?|photos?|recording|lease|document|file) is|only sent (them )?(a )?copy|backed up the|gave (them|him|her) the original|deleted the (texts?|video|screenshots?|photos?|messages?)|only have a (copy|screenshot))\b/.test(t)
  ||/\b(how much (do i claim|total|altogether)|damages total|money (total|ledger)|total (damages|claim|owed)|what do i claim)\b/.test(t)&&msg.length<90
  ||(/\$\s?\d|\b\d[\d,]* dollars\b/.test(t)&&/\b(cost|paid|spent|repair|bill|damage|owes?|owed|withheld|deposit|refund|repaid|estimate|quoted|lost wages|medical|claim)\b/.test(t)&&msg.length<260)
  ||(/^(deadline|due)\s+(is|on|:|in|within)\b/.test(t)||/\b(when|what|how many)[^.]{0,30}\bdeadline\b/.test(t)||/\bhow many days (left|until|do i have)\b/.test(t))&&msg.length<90
  ||/\b(did not|didn't|does not|never|nobody|no one|was not|wasn't)\b[^.]{0,30}\b(hit|beat|punched|kicked|attacked|hurt|injured|grabbed|stole|stolen|broke|damaged|threatened|refused|entered|came back|searched)\b/.test(t)
  ||(brainState&&brainState.lastQ)
  ||(/\b(heard|saw|witness|witnesses)\b/.test(t)&&/\b(texts?|screenshots?|video|photos?|recording|bodycam)\b/.test(t))
  ||/\b(no witnesses|nobody (saw|heard)|no evidence)\b/.test(t)
  ||(brainState&&brainState.conflicts&&brainState.conflicts.some(function(c){return !c.resolved;}))
  ||(brainState&&brainState.facts&&brainState.facts.what&&/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\b\d{1,2}(:\d{2})?\s*(am|pm)\b/.test(t)&&!/\b(deadline|hearing|viewing|appointment|then|came back|again)\b/.test(t))
  ||(msg.length<25&&!/\b(officer|police|trespass|badge|evidence|packet|plan|layers|hold|send|file|report|record)\b/.test(t));
 if(!small)return null;
 var r=ELF_BRAIN.respond(msg,brainState);brainState=r.state;
 try{sessionStorage.setItem('elf:brain',JSON.stringify(brainState));}catch(e){}
 if(r.scrub||r.deletedAll||r.offRecord||r.crisis||r.fabrication||r.redacted||r.privileged||r.tampering||r.unlawfulAccess||r.coercion||r.impersonation||r.doxxing||r.harassment||r.selfHelp||r.obstruction||r.violence||r.propertyCrime||r.fraud||r.falseReport||r.drugCrime||r.driving||r.firearm||r.animal||r.courtOrder||r.childSafety||r.elderAbuse||r.sexExploitation){
  /* deletion reaches the main case store too, not just the brain;
     ids/hashes/timestamps are never scrubbed, vault originals stay */
  var scrubDeep=function(o,d){
   if(!o||typeof o!=='object'||d>6)return;
   Object.keys(o).forEach(function(k){
    if(/^(sha|hash|id|caseNumber|scopeId|created|at|caseId)$/i.test(k))return;
    if(typeof o[k]==='string'){o[k]=r.deletedAll?'':ELF_BRAIN.scrubTextWith(o[k],r.scrub);
     if(r.redacted&&ELF_BRAIN.redactPrivateIds)o[k]=ELF_BRAIN.redactPrivateIds(o[k]).text;}
    else scrubDeep(o[k],d+1);});};
  try{if(cur){scrubDeep(cur.intake,0);scrubDeep(cur.evidence,0);
   scrubDeep(cur.replies,0);scrubDeep(cur.ledger,0);
   if(typeof cur.contextNote==='string'){cur.contextNote=r.deletedAll?'':ELF_BRAIN.scrubTextWith(cur.contextNote,r.scrub);
    if(r.redacted&&ELF_BRAIN.redactPrivateIds)cur.contextNote=ELF_BRAIN.redactPrivateIds(cur.contextNote).text;}
   save();}}catch(e){}
  try{cloudHist.length=0;}catch(e){}}
 return r.text;}
var cloudHist=[];
function handle(msg){
 ensureCase();
 var low0=msg.toLowerCase().trim();
 if(window.ELF_CLOUD){
  if(low0==='offline check'){say('🧝 ELF',C.offlineCheck({online:navigator.onLine}).text);return;}
  if(low0==='voice commands'){say('🧝 ELF',C.voiceCommands());return;}
  if(low0==='backup verify'){say('🧝 ELF','Backup verify: export case + manifest + originals, then ELF checks each original against its SHA-256. Missing/mismatch = not complete. Keep a second copy; hash detects change, not authenticity.');return;}
  if(low0==='trust'||low0==='source rules'){say('🧝 ELF',C.trustText());return;}
  if(low0==='review document'||low0==='document review'){say('🧝 ELF',C.documentReview({title:'Current packet/document'}).text);return;}
  if(low0.indexOf('recording caution')===0){say('🧝 ELF',C.recordingCaution(msg.slice(17).trim()));return;}
  if(low0==='backend'||low0==='cloud'||low0==='cloud status'){say('🧝 ELF',ELF_CLOUD.status().text);return;}
  if(low0.indexOf('connect backend ')===0){var parts=msg.trim().slice(16).trim().split(/\s+token\s+/i);say('🧝 ELF',ELF_CLOUD.connect(parts[0],parts[1]||'').text);return;}
  if(low0==='disconnect backend'){say('🧝 ELF',ELF_CLOUD.disconnect().text);return;}
  if(low0==='cloud off'){say('🧝 ELF',ELF_CLOUD.setEnabled(false).text);return;}
  if(low0==='cloud on'){say('🧝 ELF',ELF_CLOUD.setEnabled(true).text);return;}
  var cc=ELF_CLOUD.enabled&&ELF_CLOUD.enabled();
  var isCmd=/^(layers|plan|packet|hold|resume|send|file|record|case file|board|email|export|benchmark|next best|gap agenda|scene|exhibits|memory|storage|online |search databases|patch memory)/.test(low0)
   ||/\b(right now|outside (my|the) door|trying the (door )?handle|breaking in now|attacking me|has a (gun|knife|weapon)|safe now)\b/.test(low0)
   ||/\b(do not|don't|never) send\b|\bhold on (all|everything|it)\b|\bpause everything\b|\bstop sending\b|\bcorrection\b|\bscratch that\b/.test(low0)
   ||/^(elf,? )?(please )?(forget|delete|remove|erase) (?!everything\b|my (space|case)\b)/.test(low0)
   ||/^(can|could|will) you (please )?(forget|delete|remove|erase)\b/.test(low0)
   ||/^how (do|can) i (delete|forget|remove|erase)\b/.test(low0)
  ||/^(also,? )?(start |open )?(a )?(separate|new|another|second|different) (incident|event|case)\b/.test(low0)
  ||/^unrelated( incident| event| case)?[:,]/.test(low0)
  ||/^(show|list)( me)?( my)? (incidents|cases)$|^(switch|go|back|return)( back)? to incident |^(open|show)( me)? incident \d|^(same case|merge (the )?(incidents|cases|them)|not separate)$/.test(low0)
   ||/^take .+ out of (my |the )?(file|record|notes?)$/.test(low0)
   ||/^(leave|keep|include|put back|add back|do not|don't|never)\b[^.]*\b(out of|in) (the |any )?(packet|draft|letter|email)$/.test(low0)
   ||/\b(timeline|what (do you|else do you) (still )?need|what('s| is) missing|what evidence (do i|have i)|list (my )?evidence|what proof do i have)\b/.test(low0)
   ||/\b(are my originals safe|where are my originals|originals (safe|inventory|ledger|status)|is my evidence (safe|backed up|preserved)|do you have my originals|original (video|texts?|screenshots?|photos?|recording|lease|document|file) is|only sent (them )?(a )?copy|backed up the|gave (them|him|her) the original|deleted the (texts?|video|screenshots?|photos?|messages?)|only have a (copy|screenshot))\b/.test(low0)
   ||/\b(how much (do i claim|total|altogether)|damages total|money (total|ledger)|total (damages|claim|owed)|what do i claim)\b/.test(low0)&&msg.length<90
   ||(/\$\s?\d|\b\d[\d,]* dollars\b/.test(low0)&&/\b(cost|paid|spent|repair|bill|damage|owes?|owed|withheld|deposit|refund|repaid|estimate|quoted|lost wages|medical|claim)\b/.test(low0)&&msg.length<260)
   ||(/^(deadline|due)\s+(is|on|:|in|within)\b/.test(low0)||/\b(when|what|how many)[^.]{0,30}\bdeadline\b/.test(low0)||/\bhow many days (left|until|do i have)\b/.test(low0))&&msg.length<90
   ||(brainState&&brainState.lastQ)
   ||(brainState&&brainState.conflicts&&brainState.conflicts.some(function(c){return !c.resolved;}))
   ||(brainState&&brainState.facts&&brainState.facts.what&&/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|no witnesses|no evidence|both are right)\b|\b\d{1,2}(:\d{2})?\s*(am|pm)\b/.test(low0)&&!/\b(deadline|hearing|viewing|appointment|then|came back|again)\b/.test(low0))
  ||/\b(make up a witness|backdate|forge|falsify|even though (it|he|she|they) (did not|didn't|never)|should i lie|help me lie|exaggerate|fabrication)\b/.test(low0)
  ||/\b\d{3}[- ]\d{2}[- ]\d{4}\b|\b(?:\d{4}[- ]){3}\d{4}\b|\b\d{13,19}\b|\b(social security|ssn|show redactions?|forget the redactions?|redaction ledger)\b/.test(low0)
  ||/\b(what if|suppose|imagine|told me that|according to|did not see|didn't see|was not there|wasn't there|only heard about|heard it from|i saw it myself|i was there)\b/.test(low0)
  ||/\b(neighbor|tenant|roommate|friend|sister|brother|witness|victim) (told me|said|says|reported)\b/.test(low0)
  ||/\b(gave|wrote|signed) (a|her|his|their) (written )?statement\b/.test(low0)
  ||/\b(i think|i believe|maybe|might have|probably|possibly|pretty sure|not sure|unsure|leave it uncertain|keep it uncertain|i checked|confirmed she|confirmed he|confirmed it)\b/.test(low0)
  ||/\b(off the record|do not file|don't file|just between us|keep (this|that|it) between us|show (me )?(the )?off[- ]record|put (that|it) on (the )?record|forget (the )?off[- ]record)\b/.test(low0)
  ||/\b(email only|no phone|do not call me|don't call me|do not use my name|don't use my name|keep my name|do not share my|contact rules|consent rules|do not send anything to|phone calls are ok|you can call me|you can use my name|i (hit|punched|pushed|shoved|grabbed|threatened) (him|her|them)|i lied to|i was trespassing|i stole|leave the admission|forget the admission|i understand,? include|hurt myself|kill myself|harm myself|end my life|suicid|want to die|don't want to live|do not want to live|better off dead|take them all|going to (shoot|kill|stab|hurt|burn)|could kill|i'?m safe|calmed down)\\b/.test(low0)
   ||(/\b(heard|saw|witness|witnesses)\b/.test(low0)&&/\b(texts?|screenshots?|video|photos?|recording|bodycam)\b/.test(low0));
  if(cc&&!isCmd){
   /* Guarded cloud: general legal question only; case context/history never sent. */
   ELF_CLOUD.chat(msg).then(function(r){
    if(r&&r.source==='cloud-general'&&r.text){say('🧝 ELF',r.text);}
    else if(r&&r.guard){say('🧝 ELF',r.text);handleLocal(msg);}
    else if(r&&r.error==='daily-limit'){say('🧝 ELF',r.text);handleLocal(msg);}
    else{say('🧝 ELF','Cloud brain unreachable ('+((r&&r.error)||'offline')+') — local brain answering, labeled honestly.');handleLocal(msg);}
   });
   return;
  }
 }
 handleLocal(msg);
}
function handleLocal(msg){
 var bt=brainTalk(msg);if(bt){say('🧝 ELF',bt);return;}
 if(C.chatAction&&!/^(hi|hey|hello|yo)\b/i.test(msg)){
  var act=null;try{act=C.chatAction(cur,msg,user);}catch(e){act=null;}
  if(act){save();renderAction(act);return;}}
 var kind=classify(msg);
 if(kind==='greet'){say('🧝 ELF','Hey. I am right here on your shoulder. Rant what happened, ask me case law, drop evidence, or tell me an update — I will track it, answer plain, and move the ball. Happening right now? Tap Record now up top and I solve live while it records.');return;}
 if(kind==='send'||kind==='save'){
   if(!C.attested(user)){signInPrompt(kind==='send'?'sending in your name':'saving your personal case file');return;}
   var sd=C.prepareSendFromChat(cur,msg,user);save();renderAction(sd);return;}
 if(kind==='report'){var rp=C.reportPlan(cur,user);
   say('🧝 ELF','Say it and I work it like this: you talk, I organize, I find how to report for this subject at your location, I show you the exact draft and recipient, and I file only on your attested yes. Then I report exactly what was sent and surface every reply and record number.');
   say('📬 ELF report plan',C.reportPlanText(cur,user));
   taps([{label:'Yes — show me the exact draft in chat',go:function(){var sd2=C.prepareSendFromChat(cur,'send it',user);save();renderAction(sd2);}},
         {label:'Wave going — bigger',go:function(){say('You','Wave going');handle('wave going');}},
         {label:'Keep venting first',go:function(){$('chat-input').focus();}},{label:'📰 You want to hit the presses?',go:askPresses}]);return;}
 if(kind==='violations'||kind==='picture'){var pic=C.wholePicture(cur);
   say('🧝 ELF',pic.summary+'\n\nJurisdiction: '+pic.jurisdiction.label+'. '+pic.jurisdiction.note);
   if(kind==='violations')say('⚖️ ELF violations file',C.violationsFileText(cur));
   else say('🧝 ELF','Questions, in order:\n'+pic.questions.map(function(q,i){return (i+1)+'. '+q.question;}).join('\n'));
   taps([{label:'Open Case Dashboard',go:function(){location.href='system.html#dashboard';}},{label:'Keep venting',go:function(){$('chat-input').focus();}}]);return;}
 if(kind==='simulations'){var sc=C.simulationCheck(cur,user,msg);say('🎭 ELF simulation check',sc.text);
   taps([{label:'Build my package',go:packageCard},{label:'Archive — simulation databases',go:function(){location.href='system.html#archive';}},{label:'Keep venting facts',go:function(){$('chat-input').focus();}}]);return;}
 if(kind==='research'){
   say('🧝 ELF','On it. Searching ELF, the live network index, and building primary-source routes — answer first, sources with it, UNVERIFIED labeled honestly.');
   var done=function(ans){say('🔎 ELF research',ans.text);pendingOffer=true;
    taps([{label:'Yes — build my package',go:function(){pendingOffer=false;say('You','Yes — build my package');packageCard();save();}},
          {label:'Open full ELF system research',go:function(){location.href='system.html#research';}},
          {label:'Keep venting facts',go:function(){$('chat-input').focus();}}]);};
   if(C.researchAsync){C.researchAsync(msg,cur,user).then(done).catch(function(){done(C.researchAnswer(msg,cur,user,null));});}
   else done(C.researchAnswer(msg,cur,user,null));
   return;}
 if(kind==='ecosystem'){say('🧝 ELF',ecosystemAnswer(msg));
   taps([{label:'Open full ELF system',go:function(){location.href='system.html';}},
         {label:'Archive — databases & generators',go:function(){location.href='system.html#archive';}},
         {label:'Tools',go:function(){location.href='system.html#tools';}}]);return;}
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
  else if(k==='ecosystem'){say('You','Show me the ecosystem — every tool');handle('ecosystem every tool');}
  else if(k==='daily'){say('You','Daily update');handle('daily briefing');}
  else if(k==='research'){mode='research';say('🧝 ELF','What should I research? A law, a violation, where to report, a database — typos fine. I search ELF, fetch the live network index, and build primary-source routes for your jurisdiction.');$('chat-input').focus();}
  else if(k==='media'){say('🧝 ELF','Add video, image, or audio below — one or many. Write your description in your words, add a transcript if you have one, then pick the files. I preview them, preserve originals in your vault with fingerprints, and analyze honestly: metadata, your words, transcript/OCR where your browser supports it. I never fake seeing or hearing.');document.getElementById('media-panel').scrollIntoView({block:'start',behavior:'smooth'});}
  else if(k==='report'){say('You','Say it — file it. Where do I report this?');handle('where do i report this');}
  else if(k==='actions'){say('You','Update / do / send anything');handle('all functions');}
  else if(k==='memory'){say('You','What do you remember?');handle('what do you remember');}
  else if(k==='today'){say('You','Today — plain');handle('today');}
  else if(k==='ideas'){say('You','New ideas');handle('ideas');}
  else if(k==='casefile'){say('You','Open virtual case file');handle('case file');}
  else if(k==='email'){say('You','Email everything');handle('email everything');}
  else if(k==='board'){say('You','Board');handle('board');}
  else if(k==='exportpacket'){say('You','Export packet');handle('export packet');}
  else if(k==='layers'){say('You','Layers — progress + plan');handle('layers');}
  else if(k==='tracks'){say('You','Show separated tracks');handle('separated tracks');}
  else if(k==='presses'){say('You','Hit The Presses');handle('hit the presses');}
  else if(k==='routes'){say('You','Complaint routes — email/form/mail by location');handle('complaint routes');}
  else if(k==='simulations'){say('You','Simulation check — copy-paste answers');handle('simulation check');}
  else if(k==='functions'){say('You','All functions — no walls');handle('all functions no walls');}
  else if(k==='violations'||k==='picture'){say('You',k==='violations'?'Show my violations file':'Whole picture + questions');handle(k==='violations'?'violations file':'whole picture');}
  else{mode=k;
   say('🧝 ELF',{rant:'Go. Rant it all — who, what, when, where. Angry is fine, typos are fine. I organize behind the chat and keep your words with context.',
    caselaw:'Ask me. A statute, a precedent, "can they do that?" — I answer lawyer-logic with plain English under it, both sides, honest limits.',
    evidence:'Tell me what you have — screenshot, video, photo, document, witness. What it shows and when. It stays on your device unless you approve sending it.',
    violations:'Building your violations file — every level, your event jurisdiction.',picture:'Checking the whole picture and my questions.',update:'Inform me: a reply landed, a record number, a refusal, a date set. I file it, update the ledger, and re-plan the next step.'}[k]);
   $('chat-input').focus();}};});

if(user)$('chat-state').textContent='Signed in as '+(user.legalName||user.name)+' — your isolated profile space. Contact preference honored: '+(user.contactPreference||'email-only')+'.';
say('🧝 ELF','"LEGAL AIDS" - EMPIRE (PRE) LAW FIRM (ELF). RECORD EVENT OR VENT, IT DOES PAPER WORK.\n\nHey. I am ELF — your elf on your shoulder, elf on the shelf, and elf in the pool: a Jarvis of legal help, fully pro bono. I am fully aware and I research: ask me to search online or the databases and I search ELF, fetch the live network index, and build primary-source routes, sources labeled honestly. This main page is just a chat with someone: just talk to me like a person.\n\nRant what happened and I organize it into a case behind this chat. I can update, do, and send anything from here — no walls, every function reachable in chat, honest route around any backend/phone wall, and I remember your case per user (originals, facts, timeline, violations, contacts, submissions, preferences). Ask case law and I answer plain, both sides. Drop evidence or an update and I track it. I always know the next step, I move the ball, and I tell you my limits honestly.\n\nHappening right now? Tap 🔴 Record now. Already happened? Start ranting.');
taps([{label:'😤 Rant — this happened',go:function(){document.querySelector('[data-chip="rant"]').click();}},
      {label:'⚖️ Ask case law',go:function(){document.querySelector('[data-chip="caselaw"]').click();}},
      {label:'Open full ELF system',go:function(){location.href='system.html';}}]);
(function(){var b=$('ci-btn');if(!b)return;b.onclick=function(){
 var name=$('ci-name').value.trim(),email=$('ci-email').value.trim();
 if(!name||!email){$('ci-out').textContent='Legal name + email needed. Address/phone your choice; no password ever.';return;}
 if(!$('ci-attest').checked){$('ci-out').textContent='Attestation box needed for legal steps: your facts, your evidence, you are filer of record.';return;}
 var identity=C.legalIdentity({legalName:name,email:email,address:$('ci-address').value,phone:$('ci-phone').value,contactPreference:$('ci-pref').value});
 user=Object.assign(identity,{attestation:{agreed:true,name:name,timestamp:new Date().toISOString(),statement:'I attest I am '+name+'; these are my facts and my evidence; I am the filer of record.'}});
 try{store().set('profile',null,user);localStorage.setItem('elf:v2:active-profile',scopeId());}catch(e){}
 var c=ensureCase();c.scopeId=scopeId();c.owner=C.legalIdentity(user);
 c.intake.name=c.intake.name||name;c.intake.email=c.intake.email||email;c.intake.emailOnly=user.emailOnly;
 c.preferences=c.preferences||{};c.preferences.emailOnly=user.emailOnly;c.preferences.contactPreference=user.contactPreference;
 save();$('chat-state').textContent='Signed in as '+name+' — isolated profile space, memory on this device. Contact: '+user.contactPreference+'.';
 $('ci-out').textContent='Signed in + attested in chat. Now say "send it" and I show the exact draft for your yes — nothing sends before it.';
 say('🧝 ELF','Signed in right here, '+name+'. Memory is yours, isolated, on this device. Update, do, or send anything from this chat — say "send it" for the exact draft gate.');};})();
if(C.wireMedia)C.wireMedia('',{getCase:ensureCase,save:save,say:say,after:packageCard});
try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');}catch(e){}
})();

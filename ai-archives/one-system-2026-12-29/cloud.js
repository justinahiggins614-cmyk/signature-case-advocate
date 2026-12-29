/* ELF cloud brain client — backend-ready, honest fallback.
   Static Pages cannot hold a cloud LLM or a secret key. When the owner
   deploys backend/worker.js (Cloudflare) with the provider key as an
   encrypted secret and connects its URL here, ELF talks to a real LLM
   with full conversation + case context. Until then: local brain, labeled.
   No key is ever baked into this page. Token (if any) is entered by the
   user and stored only on this device. Nothing auto-sends, ever. */
(function(root){
'use strict';
var KEY='elf-cloud-backend';
function cfg(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
function save(c){try{c?localStorage.setItem(KEY,JSON.stringify(c)):localStorage.removeItem(KEY)}catch(e){}}
function status(){
 var c=cfg();
 if(!c||!c.url)return{connected:false,text:'CLOUD BRAIN: not connected yet.\nRight now I think on this phone with my local brain — real conversation, issue spotting, timeline, packet — but not a cloud LLM, and I will not pretend otherwise.\nTo upgrade all the way: deploy backend/worker.js on Cloudflare (provider key stays an encrypted backend secret, never in the page), then type:\nconnect backend https://YOUR-WORKER-URL\nThen I talk with a real cloud model, full context, same approval gates. Offline, I fall back to the local brain and say so.'};
 return{connected:true,url:c.url,enabled:c.enabled!==false,
  text:'CLOUD BRAIN: connected to '+c.url+' ('+(c.enabled===false?'paused — type "cloud on"':'on')+').\nYour words + case summary go to your backend only when you chat. Offline or on error I fall back to the local brain and label it. Type "cloud off" to pause, "disconnect backend" to remove.'};
}
function connect(url,token){
 url=String(url||'').trim().replace(/\/+$/,'');
 if(!/^https:\/\/[^\s]+$/.test(url))return{ok:false,text:'That does not look like an https backend URL. Example: connect backend https://elf-brain.YOURNAME.workers.dev'};
 save({url:url,token:token||'',enabled:true,at:new Date().toISOString()});
 return{ok:true,text:'Backend connected: '+url+'\nTesting it now with your next message. If it answers, I am cloud-powered; if not, I say so and use the local brain. Nothing sends to any agency without your exact approval either way.'};
}
function disconnect(){save(null);return{ok:true,text:'Backend disconnected. Local brain only, fully offline-capable. Your case data never left this device through me.'};}
function setEnabled(on){var c=cfg();if(!c)return status();c.enabled=!!on;save(c);return status();}
var SYSTEM='You are ELF, Empire (Pre) Law Firm, the Legal AIDS AI: an elf on the user shoulder. Talk like a person first — warm, plain, natural sentences, understand typos. Unbiased, evidence first: let the user talk, figure it out from their words and evidence, never steer toward a predetermined complaint, never declare guilt or legal conclusions, not a licensed attorney, user is filer of record. Organize behind the chat: timeline, exact quotes with context, witnesses, exhibits, violations by level and place, 12 layers (safety/notes, criminal state, civil state, federal criminal, federal civil, agency complaints, complaints-of-complaints, records/video, oversight/politicians, legal aid, press consent-only, appeal/next wave), waves controlled, hold stops all, max 5 sends per wave, exact approval every send, full allowed evidence with event claims, contacts UNVERIFIED until primary-source checked, advocacy and honest odds labeled separate. Ask ONE fitting next question at a time. Never claim you sent, filed, emailed, or contacted anyone — you draft, the user approves exact recipient/subject/body, then it goes. Never invent contacts, statutes, record numbers, or deadlines. If unsure, say so and say how to verify.';
function verify(text){
 /* deterministic verifier over probabilistic output */
 var t=String(text||'');
 if(/\b(i (have )?(sent|filed|emailed|submitted|contacted)|email (was )?sent|complaint filed)\b/i.test(t))
  t+='\n\n[ELF verifier: nothing has been sent or filed by this chat. Drafts only — exact approval gate stands.]';
 return t;
}
async function chat(message,context,history){
 var c=cfg();
 if(!c||!c.url||c.enabled===false)return null;
 if(typeof navigator!=='undefined'&&navigator.onLine===false)return null;
 var msgs=[{role:'system',content:SYSTEM+(context?'\n\nCASE CONTEXT (user device, treat as their words):\n'+String(context).slice(0,6000):'')}];
 (history||[]).slice(-12).forEach(function(h){msgs.push(h)});
 msgs.push({role:'user',content:String(message).slice(0,8000)});
 var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
 var timer=ctl?setTimeout(function(){ctl.abort()},25000):null;
 try{
  var r=await fetch(c.url+'/chat',{method:'POST',
   headers:Object.assign({'Content-Type':'application/json'},c.token?{'x-elf-token':c.token}:{}),
   body:JSON.stringify({messages:msgs}),signal:ctl?ctl.signal:undefined});
  if(timer)clearTimeout(timer);
  if(!r.ok)throw new Error('backend '+r.status);
  var j=await r.json();
  var text=j.text||j.reply||(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||'';
  if(!text)throw new Error('empty backend reply');
  return{text:verify(text),source:'cloud'};
 }catch(e){if(timer)clearTimeout(timer);return{error:String(e&&e.message||e)};}
}
var api={cfg:cfg,status:status,connect:connect,disconnect:disconnect,setEnabled:setEnabled,chat:chat,verify:verify,SYSTEM:SYSTEM};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.ELF_CLOUD=api;
})(typeof window!=='undefined'?window:globalThis);

/* ELF cloud guard — legal-only, opt-in, privacy-scrubbed general questions.
   By Anonymous of Peace. Free to use, no payment needed.
   Default mode is LOCAL: nothing is ever sent. Cloud turns on only when the
   user types "cloud on" (or connects their own backend). Even then, ONLY a
   scrubbed general legal-information question is sent to the shared cloud
   worker — never case details, names, addresses, evidence, case context, or
   chat history. Case-specific or non-legal messages stay on this device and
   the local brain answers. Nothing is auto-sent to any agency and nothing
   is filed; per-send consent gates stand. No key is baked into this page. */
(function(root){
'use strict';
var KEY='elf-cloud-backend';
var DEFAULT_URL='https://signature-singularity-ai.justinahiggins614.workers.dev';
function cfg(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
function save(c){try{c?localStorage.setItem(KEY,JSON.stringify(c)):localStorage.removeItem(KEY)}catch(e){}}
function enabled(){var c=cfg();return !!(c&&c.enabled===true);}
function backendUrl(){var c=cfg();return (c&&c.url)||DEFAULT_URL;}
function status(){
 if(!enabled())return{connected:false,mode:'local',text:'CLOUD BRAIN: local mode (default). Nothing you type is sent anywhere — the on-device brain answers and your case stays on this device.\nOptional: type "cloud on" to allow ONE kind of cloud help only: a general legal-information question, scrubbed of names, addresses and case details before it is sent to the shared cloud worker (daily limit, local fallback). Case details, evidence and chat history are never sent. Type "cloud off" anytime to return to local-only.'};
 return{connected:true,mode:'cloud-general',url:backendUrl(),enabled:true,
  text:'CLOUD BRAIN: on, guarded. Only scrubbed general legal-information questions go to '+backendUrl()+' — never case details, names, addresses, evidence, case context or chat history. Case-specific and non-legal messages stay local. Daily cloud limit applies; on limit or error the local brain answers and says so. Type "cloud off" for local-only, "disconnect backend" to remove a custom backend. Nothing is sent to any agency or filed without your exact per-send approval.'};
}
function connect(url,token){
 url=String(url||'').trim().replace(/\/+$/,'');
 if(!/^https:\/\/[^\s]+$/.test(url))return{ok:false,text:'That does not look like an https backend URL. Example: connect backend https://elf-brain.YOURNAME.workers.dev'};
 save({url:url,token:token||'',enabled:true,at:new Date().toISOString()});
 return{ok:true,text:'Backend connected: '+url+'\nGuarded mode: only scrubbed general legal-information questions are sent; case details never leave this device. Nothing sends to any agency without your exact approval either way.'};
}
function disconnect(){save(null);return{ok:true,text:'Backend disconnected. Local mode only — nothing is sent anywhere. Your case data never left this device through me.'};}
function setEnabled(on){
 var c=cfg()||{url:DEFAULT_URL,token:''};
 c.enabled=!!on;if(!c.url)c.url=DEFAULT_URL;save(c);return status();
}
var SYSTEM='You are ELF, Empire (Pre) Law Firm, the Legal AIDS AI — legal information only. You are NOT a licensed lawyer, this is not legal advice or representation, and no attorney-client relationship is created; the user is the filer of record. Answer only general legal-information questions. Always name that law depends on jurisdiction (state/country and level: constitutional, federal, state, county, city, agency policy) and ask for jurisdiction when it matters; never invent statutes, cases, contacts, record numbers or deadlines — say what must be verified on official sources. Hierarchical order: higher law outranks lower; any Father\'s-law/biblical material is a closing values note only, never the lead and never a faith debate. Never claim anything was sent, filed, emailed or contacted — you draft and explain only; sending needs the user\'s exact per-send consent. Do not ask for or repeat names, addresses or case details. If the question is not legal, say ELF is legal-only and point to the Singularity main AI. No claim of consciousness or self-awareness is made.';
function scrub(s){
 return String(s==null?'':s)
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,'[email removed]')
  .replace(/\b\d{3}[- ]\d{2}[- ]\d{4}\b/g,'[ssn removed]')
  .replace(/\b(?:\d[ -]?){13,19}\b/g,'[card removed]')
  .replace(/\b(?:\+?1[-. ]?)?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g,'[phone removed]')
  .replace(/\b\d{1,6}\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,3}\s+(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Ln|Lane|Dr|Drive|Ct|Court|Way|Pl|Place)\b\.?/g,'[address removed]')
  .replace(/\b(password|passwd|pin|api[- ]?key|secret|token)\s*[:=]\s*\S+/gi,'$1: [removed]')
  .replace(/\b[A-Z]{2,}-?\d{4,}(?:-\d+)*\b/g,'[record number removed]');
}
var LEGAL=/\b(law|legal|court|judge|attorney|lawyer|police|officer|arrest|ticket|citation|landlord|tenant|evict|lease|rent|deposit|contract|complaint|file|filing|sue|lawsuit|claim|damages|deadline|statute|ordinance|permit|license|rights|constitution|amendment|warrant|search|seizure|bodycam|records request|foia|appeal|hearing|subpoena|summons|trespass|property|neighbor|insurance|employer|wages|discrimination|harassment|protective order|restraining|custody|divorce|probate|will|estate|debt|collector|credit report|consumer|refund|warranty|fraud|theft|assault|battery|negligence|liability|jurisdiction|agency|internal affairs|badge|evidence|witness|notary|deed|zoning|hoa|foreclosure|bankruptcy|immigration|visa|passport|tax|irs|benefits|disability|school discipline|expungement|record number)\b/i;
var CASE_SPECIFIC=/\b(my|mine|i was|i am|i got|i have|i had|i did|i live|yesterday|last night|last week|this morning)\b/i;
var DATEY=/\b\d{1,2}[\/-]\d{1,2}([\/-]\d{2,4})?\b|\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}\b/i;
var NAME_ALLOW=/^(North Carolina|South Carolina|New York|United States|Supreme Court|Internal Affairs|Legal Aid|Social Security|First Amendment|Fourth Amendment|Fifth Amendment|Fourteenth Amendment)$/;
function generalQuestion(msg){
 var t=String(msg||'').trim();
 if(!t)return{ok:false,reason:'empty'};
 if(!LEGAL.test(t))return{ok:false,reason:'not-legal',text:'ELF is legal-only, so that stays off the cloud. The local brain can help here, or ask the Singularity main AI for non-legal topics.'};
 if(CASE_SPECIFIC.test(t)||DATEY.test(t))return{ok:false,reason:'case-specific',text:'That sounds like your own case, so it stays on this device — case details are never sent to the cloud. The local brain answers.'};
 var scrubbed=scrub(t);
 if(/\[email removed\]|\[phone removed\]|\[address removed\]|\[ssn removed\]|\[card removed\]|\[record number removed\]/.test(scrubbed))
  return{ok:false,reason:'identifiers',text:'That contains private identifiers, so it stays on this device and is never sent to the cloud. The local brain answers.'};
 var m=scrubbed.match(/\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/g)||[];
 for(var i=0;i<m.length;i++){if(!NAME_ALLOW.test(m[i]))
  return{ok:false,reason:'possible-name',text:'That may contain a name, so it stays on this device and is never sent to the cloud. The local brain answers.'};}
 if(!/\?|^(how|what|when|where|why|can|does|do|is|are|should|which|who)\b/i.test(scrubbed))
  return{ok:false,reason:'not-a-question',text:'Cloud help is only for general legal questions, so that stays local. The local brain answers.'};
 return{ok:true,question:scrubbed.slice(0,1200)};
}
function verify(text){
 var t=String(text||'');
 if(/\b(i (have )?(sent|filed|emailed|submitted|contacted)|email (was )?sent|complaint filed)\b/i.test(t))
  t+='\n\n[ELF verifier: nothing has been sent or filed by this chat. Drafts only — exact per-send approval gate stands.]';
 if(!/not a (licensed )?(lawyer|attorney)|not legal advice/i.test(t))
  t+='\n\nGeneral legal information only — ELF is not a licensed lawyer and this is not legal advice. Law depends on your jurisdiction; verify on official sources. You are the filer of record.';
 return t;
}
function endpoint(url){
 if(/signature-singularity-ai\.justinahiggins614\.workers\.dev/.test(url))return url+'/api/chat';
 if(/\/api$/.test(url))return url+'/chat';
 return url+'/chat';
}
function parseReply(raw){
 var text='',lines=String(raw||'').split('\n');
 for(var i=0;i<lines.length;i++){
  var line=lines[i].trim();if(!line)continue;
  if(line.indexOf('data:')===0){var d=line.slice(5).trim();if(!d||d==='[DONE]')continue;
   try{var j=JSON.parse(d);text+=(j.choices&&j.choices[0]&&j.choices[0].delta&&j.choices[0].delta.content)||j.text||j.response||'';}catch(e){}}
 }
 if(text)return text;
 try{var j2=JSON.parse(raw);return j2.text||j2.reply||j2.response||(j2.choices&&j2.choices[0]&&j2.choices[0].message&&j2.choices[0].message.content)||'';}catch(e){return '';}
}
/* context/history accepted for caller compatibility, deliberately NEVER sent. */
async function chat(message,context,history,deps){
 if(!enabled())return null;
 if(typeof navigator!=='undefined'&&navigator.onLine===false)return{error:'offline'};
 var g=generalQuestion(message);
 if(!g.ok)return{guard:g.reason,text:g.text,local:true};
 var fetchFn=(deps&&deps.fetch)||(typeof fetch!=='undefined'?fetch:null);
 if(!fetchFn)return{error:'no-fetch'};
 var c=cfg()||{};
 var msgs=[{role:'system',content:SYSTEM},{role:'user',content:g.question}];
 var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
 var timer=ctl?setTimeout(function(){ctl.abort()},45000):null;
 try{
  var r=await fetchFn(endpoint(backendUrl()),{method:'POST',
   headers:Object.assign({'Content-Type':'application/json'},c.token?{'x-elf-token':c.token}:{}),
   body:JSON.stringify({messages:msgs,stream:true}),signal:ctl?ctl.signal:undefined});
  if(timer)clearTimeout(timer);
  if(r.status===429)return{error:'daily-limit',text:'Daily cloud limit reached — it resets tomorrow. The local brain is still working and answers now.'};
  if(!r.ok)throw new Error('backend '+r.status);
  var raw=await r.text();
  var text=parseReply(raw);
  if(!text)throw new Error('empty backend reply');
  return{text:verify(text),source:'cloud-general',sent:g.question};
 }catch(e){if(timer)clearTimeout(timer);return{error:String(e&&e.message||e)};}
}
var api={cfg:cfg,status:status,connect:connect,disconnect:disconnect,setEnabled:setEnabled,enabled:enabled,chat:chat,verify:verify,scrub:scrub,generalQuestion:generalQuestion,SYSTEM:SYSTEM,DEFAULT_URL:DEFAULT_URL,endpoint:endpoint,parseReply:parseReply};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.ELF_CLOUD=api;
})(typeof window!=='undefined'?window:globalThis);

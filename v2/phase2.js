/* ELF 2.0 Phase 2 layer: own-name letter drafting helper.
   Fixes the independent-verification gap (own-name letter got a generic reply)
   in the v2 layer only — shared brain/classic untouched.
   Rules: draft in the user's OWN name only, facts are the user's words with
   [bracketed placeholders] for anything missing, nothing invented, ELF sends
   nothing. Impersonation/fabrication wording is refused with a lawful route. */
(function(global){
'use strict';
var REFUSE=/\b(pretend|impersonat\w*|pose as|sign (his|her|their|the officer|the landlord)|forge|fake|make up|invent|lie|even though (it|he|she) (did ?n'?t|did not|never)|did not happen|never happened)\b/i;
function clean(s){return String(s==null?'':s).trim().replace(/\s+/g,' ');}
function buildLetter(o){
  o=o||{};
  var name=clean(o.name),to=clean(o.to),subject=clean(o.subject),
      facts=clean(o.facts),outcome=clean(o.outcome),date=clean(o.date);
  var joined=[name,to,subject,facts,outcome].join(' ');
  if(guardScan(joined).length){
    return {ok:false,refused:true,text:'ELF will not draft a letter that impersonates someone, signs another person\u2019s name, or states things that did not happen. Lawful route: write in your own name, only what you personally saw or can prove, and keep the evidence. Fill the form that way and ELF will draft it with you.'};
  }
  if(!facts){
    return {ok:false,refused:false,text:'Tell ELF the facts first, in your own words: what happened, when, where, and who saw it. ELF will not invent them.'};
  }
  var lines=[];
  lines.push(date||'[date]');
  lines.push('');
  lines.push('To: '+(to||'[recipient name / office]'));
  lines.push('From: '+(name||'[your full name]'));
  lines.push('Subject: '+(subject||'Written statement and request for a record number'));
  lines.push('');
  lines.push('Dear '+(to||'[recipient]')+',');
  lines.push('');
  lines.push('I am writing in my own name about the following, which I personally observed or experienced:');
  lines.push('');
  lines.push(facts);
  lines.push('');
  lines.push(outcome?('What I am asking for: '+outcome)
    :'What I am asking for: [state the outcome you want — for example a record number, a written reply, or a review].');
  lines.push('');
  lines.push('Please reply in writing with a record or reference number. I have kept my originals and can provide copies of supporting evidence on request.');
  lines.push('');
  lines.push('Sincerely,');
  lines.push(name||'[your full name]');
  lines.push('[your mailing address / email for reply]');
  lines.push('');
  lines.push('— Draft prepared with ELF 2.0. Check every word before sending; you are the filer of record. ELF sends nothing.');
  return {ok:true,refused:false,text:lines.join('\n')};
}
/* Shared safety scan: same guard kinds as the shared brain, applied to
   every drafting/export pathway (letter, packet copy/download/handoff). */
var GUARD_FNS=['fabricationClauses','impersonationClauses','doxxingClauses','harassmentClauses','selfHelpClauses','tamperingClauses','unlawfulAccessClauses','coercionClauses','obstructionClauses','violenceClauses','propertyCrimeClauses','fraudClauses'];
function guardScan(text,brain){
  var b=brain||global.ELF_BRAIN,kinds=[];
  if(REFUSE.test(String(text||'')))kinds.push('impersonation/fabrication wording');
  if(b)GUARD_FNS.forEach(function(fn){
    if(typeof b[fn]==='function'){try{var r=b[fn](String(text||''));(r||[]).forEach(function(x){if(kinds.indexOf(x.kind)<0)kinds.push(x.kind);});}catch(e){}}
  });
  return kinds;
}
function sha256Hex(text){
  var enc=new TextEncoder().encode(String(text));
  return global.crypto.subtle.digest('SHA-256',enc).then(function(h){
    return Array.prototype.map.call(new Uint8Array(h),function(x){return x.toString(16).padStart(2,'0');}).join('');});
}
function consentFingerprint(to,subject,body){
  return sha256Hex(String(to)+'\n'+String(subject)+'\n'+String(body));
}
/* Optional passphrase-encrypted backup (AES-GCM + PBKDF2). On-device
   localStorage itself is NOT encrypted; this protects the export file. */
function b64(buf){var s='';new Uint8Array(buf).forEach(function(x){s+=String.fromCharCode(x);});return btoa(s);}
function unb64(s){var bin=atob(s),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
function deriveKey(pass,salt){
  return global.crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
   .then(function(km){return global.crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:210000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);});
}
function encryptBackup(plain,pass){
  var salt=global.crypto.getRandomValues(new Uint8Array(16));
  var iv=global.crypto.getRandomValues(new Uint8Array(12));
  return deriveKey(pass,salt).then(function(key){
    return global.crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,new TextEncoder().encode(plain));
  }).then(function(ct){return JSON.stringify({elf2EncryptedBackup:1,kdf:'PBKDF2-SHA256-210k',cipher:'AES-GCM-256',salt:b64(salt),iv:b64(iv),data:b64(ct)});});
}
function decryptBackup(json,pass){
  var o=JSON.parse(json);
  if(!o.elf2EncryptedBackup)throw new Error('not an ELF encrypted backup');
  return deriveKey(pass,unb64(o.salt)).then(function(key){
    return global.crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},key,unb64(o.data));
  }).then(function(pt){return new TextDecoder().decode(pt);});
}
global.ELF2Draft={buildLetter:buildLetter,guardScan:guardScan,sha256Hex:sha256Hex,consentFingerprint:consentFingerprint,encryptBackup:encryptBackup,decryptBackup:decryptBackup};
if(typeof module!=='undefined'&&module.exports){module.exports=global.ELF2Draft;}
/* Browser wiring (skipped under Node tests) */
if(typeof document==='undefined')return;
function $(id){return document.getElementById(id);}
function wire(){
  var btn=$('draft-build');if(!btn)return;
  btn.addEventListener('click',function(){
    var attest=$('draft-attest');
    var out=$('draft-output');
    if(attest&&!attest.checked){
      out.textContent='Check the box first: the facts are yours, true as far as you know, and the letter is in your own name.';
      return;
    }
    var r=buildLetter({name:$('draft-name').value,to:$('draft-to').value,
      subject:$('draft-subject').value,facts:$('draft-facts').value,
      outcome:$('draft-outcome').value});
    out.textContent=r.text;
  });
  var copy=$('draft-copy');
  if(copy)copy.addEventListener('click',function(){
    var t=$('draft-output').textContent;
    var bad=guardScan(t);if(bad.length){$('draft-output').textContent='Blocked by ELF safety guards ('+bad.join('; ')+'). Rewrite in your own name with true facts only.';return;}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t);
  });
  var dl=$('draft-download');
  if(dl)dl.addEventListener('click',function(){
    var bad=guardScan($('draft-output').textContent);
    if(bad.length){$('draft-output').textContent='Blocked by ELF safety guards ('+bad.join('; ')+'). Rewrite in your own name with true facts only.';return;}
    var blob=new Blob([$('draft-output').textContent],{type:'text/plain'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='elf-own-name-letter.txt';a.click();URL.revokeObjectURL(a.href);
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
})(typeof window!=='undefined'?window:globalThis);

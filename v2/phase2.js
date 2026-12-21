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
  if(REFUSE.test(joined)){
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
global.ELF2Draft={buildLetter:buildLetter};
if(typeof module!=='undefined'&&module.exports){module.exports={buildLetter:buildLetter};}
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
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t);
  });
  var dl=$('draft-download');
  if(dl)dl.addEventListener('click',function(){
    var blob=new Blob([$('draft-output').textContent],{type:'text/plain'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='elf-own-name-letter.txt';a.click();URL.revokeObjectURL(a.href);
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
})(typeof window!=='undefined'?window:globalThis);

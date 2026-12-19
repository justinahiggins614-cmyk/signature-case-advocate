/* ELF trust layer: source verification, recording caution, document review,
   backup verification. Deterministic, offline, no sends. */
(function(global){'use strict';
function s(x){return String(x==null?'':x).trim();}
var SOURCE_KINDS=['binding law','persuasive precedent','agency regulation','agency policy','historical law','legal commentary','unverified'];
function classifySource(src){src=src||{};var kind=SOURCE_KINDS.indexOf(s(src.kind).toLowerCase())>-1?s(src.kind).toLowerCase():'unverified';
 var verified=!!(src.url&&src.jurisdiction&&src.verifiedAt&&kind!=='unverified');
 return{kind:kind,jurisdiction:s(src.jurisdiction)||'not stated',effectiveDate:s(src.effectiveDate)||'not stated',
  verifiedAt:s(src.verifiedAt)||'not verified',url:s(src.url),status:verified?'primary-source checked':'UNVERIFIED — check primary source before relying',
  label:'['+kind+' · '+(s(src.jurisdiction)||'jurisdiction?')+' · effective '+(s(src.effectiveDate)||'?')+' · '+(verified?'verified '+src.verifiedAt:'UNVERIFIED')+']'};}
function recordingCaution(place){return 'Recording caution'+(place?' for '+place:'')+': consent rules vary by place, setting, and exception; a one-party/all-party label is not the whole law. Verify current primary law or ask a qualified attorney before relying. Announce recording when safe, do not trespass or interfere, and preserve the original file unchanged. Transcript is a fallible copy — the original recording is authoritative. A hash detects later changes; it does not prove recording time or authenticity.';}
function documentReview(doc){doc=doc||{};var text=s(doc.text||doc.body||'');
 var checks=[
  {id:'facts',label:'Every factual assertion matches your evidence/words',done:false},
  {id:'names-dates',label:'Names, dates, places, record numbers checked',done:false},
  {id:'allegation-labels',label:'Allegations labeled as your account, not proven findings',done:false},
  {id:'recipient',label:'Recipient/address/form verified from official source (or UNVERIFIED shown)',done:false},
  {id:'attachments',label:'Full allowed evidence attached; private items withheld',done:false},
  {id:'approval',label:'You approve exact final text before any send/export',done:false}];
 return{title:s(doc.title)||'Document',chars:text.length,checks:checks,ready:false,
  text:'DOCUMENT REVIEW — '+ (s(doc.title)||'Document')+'\n'+checks.map(function(c){return '[ ] '+c.label;}).join('\n')+'\nNothing is ready to send until you check each line and approve the exact text.'};}
function backupVerify(manifest,files){manifest=manifest||[];files=files||{};
 var missing=[],mismatch=[],ok=[];
 manifest.forEach(function(m){var f=files[m.fileName||m.name];
  if(!f){missing.push(m.fileName||m.name);return;}
  if(m.sha256&&f.sha256&&m.sha256!==f.sha256)mismatch.push(m.fileName||m.name);else ok.push(m.fileName||m.name);});
 return{ok:ok,missing:missing,mismatch:mismatch,complete:!missing.length&&!mismatch.length,
  text:'Backup verify: '+ok.length+' ok, '+missing.length+' missing, '+mismatch.length+' hash mismatch. '+
   ((!missing.length&&!mismatch.length)?'Complete against manifest. Keep a second copy.':'NOT complete — restore missing/mismatched originals before relying on this backup.')};}
function trustText(){return ['ELF TRUST RULES',
 '1. Original recording/file is authoritative; transcripts/OCR are fallible copies.',
 '2. Hash detects later change, not time/authorship/authenticity.',
 '3. Legal sources labeled: '+SOURCE_KINDS.join(', ')+', with jurisdiction, effective date, verification status. UNVERIFIED means check primary source.',
 '4. Recording consent varies with exceptions — verify current law; attorney review queued.',
 '5. Document review checklist before export/send; exact approval gate stands.',
 '6. Backup = case + manifest + originals, verified against hashes, second copy kept.',
 '7. Cloud brain off by default; only a backend you connect receives messages you send there.',
 'Offline local transcription model, verified legal harvest, attorney review, and physical-phone install tests remain queued — not faked.'].join('\n');}
function offlineCheck(env){env=env||{};var online=env.online!==false;
  return{online:online,text:'Offline check: '+(online?'online now':'OFFLINE now')+'. After first load, chat, recording, case organization, packets, exports work on-device from cache + phone storage. Online adds research/verified contacts/cloud brain only. Speech transcription and cloud AI may need network/provider — originals stay authoritative. Test: install, open once online, airplane mode, reopen, record, export.'};}
function voiceCommands(){return 'Voice commands: tap mic and say — record, stop, layers, plan, packet, board, deadlines, trust, review document, backup verify, offline check, hold, resume, email everything. Typing works fully if voice is unsupported.';}
var api={offlineCheck:offlineCheck,voiceCommands:voiceCommands,SOURCE_KINDS:SOURCE_KINDS,classifySource:classifySource,recordingCaution:recordingCaution,
 documentReview:documentReview,backupVerify:backupVerify,trustText:trustText};
if(typeof module!=='undefined'&&module.exports){module.exports=api;
 try{Object.assign(require('./v2spec.js'),api);}catch(e){}}
global.CaseAdvocate=global.CaseAdvocate||{};Object.assign(global.CaseAdvocate,api);
})(typeof window!=='undefined'?window:globalThis);

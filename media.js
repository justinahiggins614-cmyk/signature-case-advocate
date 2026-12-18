/* ELF media: add video / image / audio + analysis, like Muse would.
   Honest boundary: client analysis now (metadata, transcript/caption you
   give or browser speech recognition, OCR where the browser supports it,
   frame/thumbnail capture, keyword/timeline/violation integration).
   Apex cloud multimodal vision/hearing is DESIGN, labeled, never faked —
   ELF never claims it saw/heard what it did not. Originals go to the
   on-device evidence vault (IndexedDB) with SHA-256 + exhibit label.
   Every file carries the USER's description + ELF's description/analysis,
   stored per user/case isolated, shown in register + export.
   No pending-case details anywhere. */
(function(global){
'use strict';
var C=(typeof module!=='undefined'&&module.exports)?require('./research.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x);}
function esc(x){return s(x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

var MEDIA_ACCEPT='video/*,image/*,audio/*';
function mediaKind(file){
 var t=s(file&&file.type).toLowerCase(),n=s(file&&file.name).toLowerCase();
 if(t.indexOf('video/')===0||/\.(mp4|mov|webm|mkv|avi|m4v|3gp)$/.test(n))return 'video';
 if(t.indexOf('image/')===0||/\.(jpg|jpeg|png|gif|webp|heic|heif|bmp|svg)$/.test(n))return 'image';
 if(t.indexOf('audio/')===0||/\.(mp3|wav|m4a|ogg|opus|aac|flac|webm)$/.test(n))return 'audio';
 return 'other';}
function fmtSize(b){b=+b||0;if(b<1024)return b+' B';if(b<1048576)return (b/1024).toFixed(1)+' KB';
 if(b<1073741824)return (b/1048576).toFixed(1)+' MB';return (b/1073741824).toFixed(2)+' GB';}
function fmtDur(sec){sec=Math.round(+sec||0);if(!sec)return '';var m=Math.floor(sec/60),r=sec%60;
 return m?m+'m '+(r<10?'0':'')+r+'s':r+'s';}

/* Normalize one file + probed metadata into an evidence record.
   dateSource is explicit: file last-modified (device), user-entered, or
   added-now. A hash proves contents match, not who/when/authenticity. */
function mediaRecord(file,probe,opts){
 probe=probe||{};opts=opts||{};
 var kind=mediaKind(file);
 var userDesc=s(opts.userDescription).trim();
 var transcript=s(opts.transcript).trim();
 var rec={id:opts.id||('media-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),
  type:kind,fileName:s(file&&file.name)||'media',mimeType:s(file&&file.type)||'',
  size:+(file&&file.size)||0,sizeText:fmtSize(file&&file.size),
  durationSec:probe.durationSec||0,durationText:fmtDur(probe.durationSec),
  width:probe.width||0,height:probe.height||0,
  date:opts.date||new Date().toISOString().slice(0,10),
  dateSource:opts.dateSource||(file&&file.lastModified?'device file last-modified':'added now'),
  fileModifiedAt:(file&&file.lastModified)?new Date(file.lastModified).toISOString():'',
  obtainedAt:new Date().toISOString(),
  userDescription:userDesc,           /* the user's own words, never overwritten */
  description:userDesc||(kind+' evidence — description needed from user'),
  transcript:transcript,transcriptSource:opts.transcriptSource||(transcript?'user-provided':''),
  ocrText:s(opts.ocrText).trim(),ocrSource:opts.ocrSource||'',
  thumbnail:probe.thumbnail||'',frameAtSec:probe.frameAtSec||0,
  sha256:opts.sha256||'',storedOriginal:!!opts.storedOriginal,vaultKey:opts.vaultKey||'',
  corrupt:!!probe.corrupt,corruptNote:probe.corruptNote||'',
  ownerScope:opts.ownerScope||'',     /* per-user/case isolation scope */
  analysis:null};
 rec.elfDescription=elfDescribe(rec);
 return rec;}

function elfDescribe(r){
 var bits=[r.kindLabel||r.type];
 if(r.durationText)bits.push(r.durationText+' long');
 if(r.width&&r.height)bits.push(r.width+'x'+r.height);
 bits.push(r.sizeText);
 var d='ELF: '+bits.join(', ')+' file "'+r.fileName+'"';
 if(r.transcript)d+='; transcript/caption on file ('+r.transcript.split(/\s+/).length+' words, '+r.transcriptSource+')';
 if(r.ocrText)d+='; text read from image ('+r.ocrSource+')';
 if(r.thumbnail)d+='; thumbnail/frame captured'+(r.frameAtSec?' at '+fmtDur(r.frameAtSec):'');
 if(r.corrupt)d+='; WARNING browser could not decode it — may be corrupt or unsupported codec; original still preserved';
 if(!r.transcript&&r.type!=='image')d+='; no transcript yet — add one or use speech recognition where supported';
 return d+'.';}

var SIGNALS=[['refused badge/name',/\b(badge|name)\b[^.]{0,40}\b(refus|won'?t|wouldn'?t|no)\b/i],
 ['told to leave own home',/\b(leave|get out of)\b[^.]{0,30}\b(house|home|property)\b/i],
 ['trespass / not welcome',/\b(trespass|not welcome|banned|told (him|her|them) (to )?(leave|not come))\b/i],
 ['force / injury',/\b(hit|beat|punch|kick|blood|injured|hurt|assault)\b/i],
 ['confinement',/\b(locked|trapped|wouldn'?t let (me|her|him) (out|leave)|confined)\b/i],
 ['property damage',/\b(hole|broke|broken|smashed|damaged|kicked the door)\b/i],
 ['medical need',/\b(ambulance|medical|panic attack|hospital|911)\b/i],
 ['nothing can be done',/\bnothing (we|i) can do\b/i],
 ['recording / bodycam',/\b(body ?cam|recording|on camera)\b/i],
 ['threat',/\b(threat|kill|shoot|gun|weapon)\b/i],
 ['notice given',/\b(notice|told|warned|texted|in writing)\b/i]];
function signalsIn(text){return SIGNALS.filter(function(x){return x[1].test(s(text));}).map(function(x){return x[0];});}

/* Analysis panel data: what ELF can honestly say from metadata +
   transcript + user context. Integrates timeline / violations /
   whole picture; flags contradictions; asks the next questions. */
function analyzeMedia(rec,c){
 var text=[rec.userDescription,rec.transcript,rec.ocrText].join(' ');
 var sig=signalsIn(text);
 var seen=[];
 seen.push('File: '+rec.fileName+' ('+rec.type+', '+rec.sizeText+(rec.durationText?', '+rec.durationText:'')+(rec.width?', '+rec.width+'x'+rec.height:'')+').');
 seen.push('Date on record: '+rec.date+' — source: '+rec.dateSource+(rec.fileModifiedAt?' ('+rec.fileModifiedAt+')':'')+'. A file date is device metadata, not proof of when the event happened.');
 if(rec.sha256)seen.push('SHA-256 fingerprint recorded; original '+(rec.storedOriginal?'preserved in on-device vault':'NOT in vault yet — store the original')+'. Hash proves contents unchanged since hashing, not authorship or authenticity.');
 if(rec.userDescription)seen.push('Your description: "'+rec.userDescription+'"');
 if(rec.transcript)seen.push('Heard/read from transcript ('+rec.transcriptSource+'): '+rec.transcript.slice(0,400)+(rec.transcript.length>400?'…':''));
 if(rec.ocrText)seen.push('Text read from image ('+rec.ocrSource+'): '+rec.ocrText.slice(0,400));
 if(!rec.transcript&&!rec.ocrText)seen.push('ELF has not heard/seen the contents beyond metadata — no transcript or OCR text yet. Client analysis only; cloud multimodal vision/hearing is Apex design, not live. ELF will not pretend otherwise.');
 if(sig.length)seen.push('Signals spotted in your words/transcript: '+sig.join('; ')+'. Signals are leads to verify, not findings.');
 var contra=[];
 if(c&&c.intake&&c.intake.eventDate&&rec.date&&rec.date!==c.intake.eventDate&&rec.dateSource.indexOf('device')===0)
  contra.push('File date '+rec.date+' differs from event date '+c.intake.eventDate+' — confirm which is right; ELF keeps both, never silently resolves.');
 if(rec.corrupt)contra.push('Browser could not decode this file ('+(rec.corruptNote||'corrupt or unsupported codec')+'). Original preserved; try another player/codec or re-export a copy — never edit the original.');
 var questions=[];
 if(!rec.userDescription)questions.push('In your words: what does this show/prove, who is in it, and when/where was it taken?');
 if(rec.type!=='image'&&!rec.transcript)questions.push('Add a transcript/caption, or tap speech recognition (where your browser supports it) while it plays — words are what ELF can cross-reference.');
 if(rec.type==='image'&&!rec.ocrText)questions.push('Any text in this image that matters (sign, message, badge, plate)? Type it or use OCR where supported.');
 questions.push('Is the original backed up somewhere besides this device?');
 var integration={timeline:'Filed as exhibit on '+rec.date+' ('+rec.dateSource+'); joins master chronology with source attached.',
  violations:'',wholePicture:''};
 if(c&&C.matchViolations){try{var v=C.matchViolations(c);
  integration.violations=v.length?('Case violations currently matched: '+v.slice(0,5).map(function(x){return x.violation.name;}).join(' · ')+'. This file is evidence to test against each element — listing is not proof.'):'No violations matched yet — tell ELF more of the story and this file gets tested against every level.';}catch(e){}}
 if(c&&C.wholePicture){try{var p=C.wholePicture(c);
  integration.wholePicture='Whole picture '+p.score+'% complete ('+p.phase+'). '+(p.questions&&p.questions.length?'Next questions: '+p.questions.slice(0,3).join(' '):'');}catch(e){}}
 var a={seen:seen,signals:sig,contradictions:contra,questions:questions,integration:integration,
  honest:'Client analysis now: metadata + your description + transcript/OCR text. Apex cloud multimodal vision/hearing is design, not live — ELF never fakes seeing or hearing.'};
 a.text=['MEDIA ANALYSIS — '+rec.fileName,'',rec.elfDescription,'','What ELF can say:'].concat(
  seen.map(function(x){return '- '+x;}),
  contra.length?['','Contradictions / warnings:'].concat(contra.map(function(x){return '- '+x;})):[],
  ['','Timeline: '+integration.timeline,integration.violations,integration.wholePicture,'','Questions:'].concat(
  questions.map(function(x){return '- '+x;}),['',a.honest])).filter(Boolean).join('\n');
 return a;}

/* Add to case: duplicate hash flagged, never silently dropped; exhibit
   order via existing register; per-user scope stamped. */
function addMediaToCase(c,rec){
 c.evidence=c.evidence||[];
 var dup=rec.sha256?c.evidence.filter(function(e){return e.sha256&&e.sha256===rec.sha256;}):[];
 rec.duplicateOf=dup.length?(dup[0].fileName||'earlier exhibit'):'';
 rec.analysis=analyzeMedia(rec,c);
 c.evidence.push(rec);
 if(c.auditEvents)c.auditEvents.push({id:'audit-'+Date.now().toString(36),at:new Date().toISOString(),
  action:'media-added',detail:rec.fileName+' ('+rec.type+')'+(rec.duplicateOf?' DUPLICATE of '+rec.duplicateOf:'')});
 return{ok:true,duplicate:!!dup.length,record:rec,
  note:dup.length?'Same SHA-256 as '+rec.duplicateOf+' — filed anyway and flagged duplicate; ELF never deletes your evidence.':'Filed as exhibit with your description + ELF analysis.'};}

function mediaRegisterText(c){
 var items=(c.evidence||[]).filter(function(e){return /^(video|image|audio)$/.test(e.type||'');});
 if(!items.length)return 'No video/image/audio exhibits yet. Add files in chat or system Media section.';
 return items.map(function(e,i){return 'Exhibit media '+(i+1)+': '+e.fileName+' ['+e.type+' · '+(e.sizeText||fmtSize(e.size))+(e.durationText?' · '+e.durationText:'')+']\n  Your description: '+(e.userDescription||'(none yet — add your words)')+'\n  '+(e.elfDescription||elfDescribe(e))+'\n  SHA-256: '+(e.sha256||'(not hashed)')+' · original: '+(e.storedOriginal?'in on-device vault':'not in vault')+(e.duplicateOf?' · DUPLICATE of '+e.duplicateOf:'');}).join('\n');}

/* --- Browser-only helpers (guarded; node tests skip) --- */
function sha256File(file){
 if(!global.crypto||!crypto.subtle||!file.arrayBuffer)return Promise.resolve('');
 return file.arrayBuffer().then(function(buf){return crypto.subtle.digest('SHA-256',buf);})
  .then(function(h){return Array.prototype.map.call(new Uint8Array(h),function(b){return b.toString(16).padStart(2,'0');}).join('');})
  .catch(function(){return '';});}
function probeMedia(file){
 return new Promise(function(res){
  if(typeof document==='undefined'||!global.URL||!URL.createObjectURL)return res({});
  var kind=mediaKind(file),url;
  try{url=URL.createObjectURL(file);}catch(e){return res({corrupt:true,corruptNote:'could not open file'});}
  var done=function(p){try{URL.revokeObjectURL(url);}catch(e){}res(p);};
  var timer=setTimeout(function(){done({corrupt:true,corruptNote:'decode timed out'});},8000);
  if(kind==='image'){var img=new Image();
   img.onload=function(){clearTimeout(timer);
    var thumb='';try{var cv=document.createElement('canvas');var sc=Math.min(1,320/(img.naturalWidth||320));
     cv.width=Math.max(1,Math.round(img.naturalWidth*sc));cv.height=Math.max(1,Math.round(img.naturalHeight*sc));
     cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);thumb=cv.toDataURL('image/jpeg',0.7);}catch(e){}
    done({width:img.naturalWidth,height:img.naturalHeight,thumbnail:thumb});};
   img.onerror=function(){clearTimeout(timer);done({corrupt:true,corruptNote:'image decode failed'});};
   img.src=url;return;}
  if(kind==='video'||kind==='audio'){var el=document.createElement(kind);
   el.preload='metadata';el.muted=true;
   el.onloadedmetadata=function(){var p={durationSec:isFinite(el.duration)?el.duration:0,
     width:el.videoWidth||0,height:el.videoHeight||0};
    if(kind==='video'){try{el.currentTime=Math.min(1,(el.duration||2)/2);}catch(e){clearTimeout(timer);done(p);return;}
     el.onseeked=function(){clearTimeout(timer);
      try{var cv=document.createElement('canvas');var sc=Math.min(1,320/(el.videoWidth||320));
       cv.width=Math.max(1,Math.round(el.videoWidth*sc));cv.height=Math.max(1,Math.round(el.videoHeight*sc));
       cv.getContext('2d').drawImage(el,0,0,cv.width,cv.height);
       p.thumbnail=cv.toDataURL('image/jpeg',0.7);p.frameAtSec=el.currentTime;}catch(e){}
      done(p);};
     setTimeout(function(){clearTimeout(timer);done(p);},3000);}
    else{clearTimeout(timer);done(p);}};
   el.onerror=function(){clearTimeout(timer);done({corrupt:true,corruptNote:kind+' decode failed — codec may be unsupported here'});};
   el.src=url;return;}
  clearTimeout(timer);done({});});}
function ocrImage(file){
 /* Honest OCR route: browser TextDetector where it exists, else null. */
 if(typeof global.TextDetector==='undefined'||typeof createImageBitmap==='undefined')
  return Promise.resolve({text:'',source:'',note:'OCR not supported in this browser — type the text that matters; cloud OCR is Apex design, not live.'});
 return createImageBitmap(file).then(function(bmp){return new global.TextDetector().detect(bmp);})
  .then(function(blocks){return{text:(blocks||[]).map(function(b){return b.rawValue;}).join('\n'),
   source:'browser TextDetector OCR (verify every word)',note:''};})
  .catch(function(){return{text:'',source:'',note:'OCR failed on this image — type the text that matters.'};});}
function speechSupported(){return typeof global!=='undefined'&&!!(global.SpeechRecognition||global.webkitSpeechRecognition);}

/* Full intake for one file: probe + hash + vault original + OCR(image). */
function intakeFile(c,file,opts){
 opts=opts||{};
 return Promise.all([probeMedia(file),sha256File(file),
   mediaKind(file)==='image'?ocrImage(file):Promise.resolve({text:'',source:''})])
 .then(function(r){
  var probe=r[0],hash=r[1],ocr=r[2];
  var rec=mediaRecord(file,probe,Object.assign({},opts,{sha256:hash,
   ocrText:opts.ocrText||ocr.text,ocrSource:ocr.source,
   ownerScope:c?(c.scopeId||c.internalId||''):''}));
  var finish=function(){var out=addMediaToCase(c,rec);out.ocrNote=ocr.note||'';return out;};
  if(c&&C.vaultPut&&!opts.skipVault)
   return C.vaultPut(c,file,Object.assign({},rec,{fileName:file.name,type:file.type})).then(function(v){
    rec.storedOriginal=true;rec.vaultKey=v.vaultKey;rec.elfDescription=elfDescribe(rec);return finish();})
   .catch(function(e){rec.vaultNote='Vault store failed: '+e.message+' — keep the original file safe and export.';return finish();});
  return finish();});}
function intakeFiles(c,files,opts){
 var list=Array.prototype.slice.call(files||[]),results=[];
 var chain=Promise.resolve();
 list.forEach(function(f){chain=chain.then(function(){
  return intakeFile(c,f,opts).then(function(r){results.push(r);})
   .catch(function(e){results.push({ok:false,fileName:f.name,error:e.message});});});});
 return chain.then(function(){return results;});}

/* DOM wiring for chat + system: elements media-file/-desc/-transcript/
   -preview/-analysis/-add/-speech (ids may carry a prefix). */
function wireMedia(prefix,hook){
 if(typeof document==='undefined')return;
 var $=function(id){return document.getElementById(prefix+id);};
 var input=$('media-file');if(!input||input.dataset.wired)return;input.dataset.wired='1';
 input.setAttribute('accept',MEDIA_ACCEPT);input.setAttribute('multiple','');
 var preview=$('media-preview'),analysis=$('media-analysis');
 input.addEventListener('change',function(){
  var files=input.files;if(!files||!files.length)return;
  if(preview){preview.innerHTML='';Array.prototype.forEach.call(files,function(f){
   var kind=mediaKind(f),url=URL.createObjectURL(f),el;
   if(kind==='video'){el=document.createElement('video');el.controls=true;el.src=url;el.style.maxWidth='100%';}
   else if(kind==='audio'){el=document.createElement('audio');el.controls=true;el.src=url;}
   else if(kind==='image'){el=document.createElement('img');el.src=url;el.alt=f.name;el.style.maxWidth='100%';}
   else{el=document.createElement('p');el.textContent=f.name+' (preview not supported; original still filed)';}
   var cap=document.createElement('p');cap.className='small';
   cap.textContent=f.name+' · '+kind+' · '+fmtSize(f.size);
   preview.appendChild(el);preview.appendChild(cap);});}
  var c=hook.getCase();
  var opts={userTitle:($('media-title')||{}).value||'',userDescription:($('media-desc')||{}).value||'',
   transcript:($('media-transcript')||{}).value||'',
   transcriptSource:(($('media-transcript')||{}).value)?'user-provided':''};
  if(analysis)analysis.textContent='ELF is filing '+files.length+' file(s): probing, hashing, preserving originals in vault, analyzing…';
  intakeFiles(c,files,opts).then(function(results){
   hook.save();
   var text=results.map(function(r){return r.ok?(r.note+'\n'+r.record.analysis.text+(r.ocrNote?'\n'+r.ocrNote:'')):('Could not file '+r.fileName+': '+r.error);}).join('\n\n———\n\n');
   if(analysis)analysis.textContent=text;
   if(hook.say)hook.say('🧝 ELF','Filed '+results.filter(function(r){return r.ok;}).length+' media exhibit(s) with your description and my analysis. '+(results.some(function(r){return r.duplicate;})?'One is a duplicate hash — flagged, kept, never deleted. ':'')+'Analysis is under the chat; originals are in your on-device vault. Add a transcript or tell me what it proves and I cross-reference it.');
   if(hook.after)hook.after();
  }).catch(function(e){if(analysis)analysis.textContent='Media intake failed honestly: '+e.message;});
 });
 var speech=$('media-speech');
 if(speech){if(!speechSupported()){speech.disabled=true;
   speech.textContent='🎙 Speech recognition not supported in this browser — type transcript';}
  else speech.onclick=function(){var SR=global.SpeechRecognition||global.webkitSpeechRecognition;
   var rec=new SR();rec.continuous=true;rec.interimResults=false;
   var box=$('media-transcript');
   rec.onresult=function(ev){for(var i=ev.resultIndex;i<ev.results.length;i++)
    if(ev.results[i].isFinal&&box)box.value+=(box.value?' ':'')+ev.results[i][0].transcript;};
   rec.onerror=function(){speech.textContent='🎙 Speech recognition stopped — type transcript';};
   speech.textContent='🎙 Listening… tap again to stop';
   speech.onclick=function(){try{rec.stop();}catch(e){}speech.textContent='🎙 Dictate transcript (browser speech recognition)';wireSpeechAgain();};
   function wireSpeechAgain(){speech.onclick=null;setTimeout(function(){delete input.dataset.wired;wireMedia(prefix,hook);},0);}
   try{rec.start();}catch(e){speech.textContent='🎙 Speech recognition unavailable — type transcript';}};}}

C.MEDIA_ACCEPT=MEDIA_ACCEPT;C.mediaKind=mediaKind;C.mediaRecord=mediaRecord;
C.elfDescribe=elfDescribe;C.analyzeMedia=analyzeMedia;C.addMediaToCase=addMediaToCase;
C.mediaRegisterText=mediaRegisterText;C.intakeFile=intakeFile;C.intakeFiles=intakeFiles;
C.probeMedia=probeMedia;C.ocrImage=ocrImage;C.speechSupported=speechSupported;
C.wireMedia=wireMedia;C.signalsIn=signalsIn;
if(C.caseFileText){var _cft=C.caseFileText;C.caseFileText=function(c){
 return _cft(c)+'\n\n== MEDIA EXHIBITS (your description + ELF analysis, per user/case) ==\n'+mediaRegisterText(c);};}
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

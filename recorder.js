/* ELF Live Recording — The Legal AIDS AI of EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO.
   General legal information / self-help organizing only: not legal advice or representation,
   no attorney-client relationship. Never record where the law forbids it. */
(function(global){
'use strict';var C=(typeof module!=='undefined'&&module.exports)?require('./secretary.js'):global.CaseAdvocate;
/* Recording consent: federal law (18 U.S.C. 2511) is generally one-party. Most states are
   one-party (North Carolina included, N.C.G.S. 15A-287). The states below are treated here as
   all-party/two-party consent for private conversations, to be safe — Michigan and Nevada
   interpretations vary, so ELF treats them as all-party. Exceptions (public place, no reasonable
   expectation of privacy, public officials on duty) vary by state and facts: check current law. */
var ALL_PARTY=['CA','CT','DE','FL','IL','MD','MA','MI','MT','NV','NH','OR','PA','WA'];
var US_STATES=['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
function consentRule(state){state=String(state||'').toUpperCase();
 if(ALL_PARTY.indexOf(state)>-1)return{state:state,rule:'all-party',label:state+': all-party (two-party) consent state for private conversations — get every party\u2019s consent before recording a private conversation.'};
 if(US_STATES.indexOf(state)>-1)return{state:state,rule:'one-party',label:state+': generally one-party consent — a party to the conversation may generally record it; other laws (wiretap, voyeurism, court/agency rules) still apply. Check current law.'};
 return{state:state,rule:'unknown',label:'Select your state: recording-consent law varies. When unsure, get everyone\u2019s consent.'};}
function consentWarning(state,opts){opts=opts||{};var r=consentRule(state);
 if(r.rule==='all-party'&&!opts.allConsented&&!opts.publicPlace)return{level:'stop',canRecordPrivate:false,rule:r.rule,
  message:'STOP — '+r.label+' Do not secretly record a private conversation here. Get all parties\u2019 consent on the recording, move to a genuinely public setting, or do not record audio. ELF never advises illegal recording.'};
 if(r.rule==='all-party')return{level:'caution',canRecordPrivate:!!opts.allConsented,rule:r.rule,
  message:'CAUTION — '+r.label+(opts.allConsented?' Consent noted: say the date, place, and everyone\u2019s consent aloud at the start.':' Public-place/police-on-duty exceptions vary by state and facts; if anyone has a reasonable expectation of privacy, get consent or stop the audio.')};
 if(r.rule==='one-party')return{level:'info',canRecordPrivate:true,rule:r.rule,
  message:r.label+' Keep the phone visible where safe, do not trespass or interfere to record, and check court/agency recording bans.'};
 return{level:'caution',canRecordPrivate:false,rule:r.rule,message:r.label};}
var POLICE_RECORDING_RIGHT='Recording police: courts generally recognize a First Amendment right to record police performing duties in public, subject to reasonable time/place/manner limits. Keep a safe distance, do not physically interfere or obstruct, do not enter restricted areas, and comply with lawful orders about where to stand while stating you are recording and not interfering. Rules and case law vary by circuit/state — general legal information, not legal advice.';
function sha256Hex(data){
 function toHex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');}
 var bytes;
 if(typeof data==='string')bytes=new TextEncoder().encode(data);
 else if(data instanceof ArrayBuffer)bytes=new Uint8Array(data);
 else bytes=data;
 if(global.crypto&&global.crypto.subtle&&global.crypto.subtle.digest)
  return global.crypto.subtle.digest('SHA-256',bytes).then(toHex);
 if(typeof require!=='undefined'){var nodeCrypto=require('crypto');
  return Promise.resolve(nodeCrypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex'));}
 return Promise.reject(new Error('SHA-256 unavailable in this browser'));}
function stampName(mode,now){var d=now||new Date();function p(n){return ('0'+n).slice(-2);}
 return 'elf-'+mode+'-recording-'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'.webm';}
/* Recorder state machine: idle -> requesting -> recording <-> paused -> stopped; error -> fallback.
   Injectable getUserMedia/MediaRecorder/Blob so it is headless-testable with mocks. */
function createRecorder(opts){opts=opts||{};
 var gum=opts.getUserMedia||(global.navigator&&global.navigator.mediaDevices&&global.navigator.mediaDevices.getUserMedia
   ?function(c){return global.navigator.mediaDevices.getUserMedia(c);} : null);
 var MR=opts.MediaRecorder||global.MediaRecorder;
 var BlobCtor=opts.Blob||global.Blob;
 var rec={state:'idle',mode:null,chunks:[],stream:null,mr:null,startedAt:null,stoppedAt:null,error:'',meta:null,
  start:function(mode){mode=mode==='audio'?'audio':'video';
   if(rec.state==='recording'||rec.state==='requesting')return Promise.reject(new Error('Already recording'));
   if(!gum||!MR){rec.state='fallback';rec.error='Camera/microphone recording is not available in this browser. Use the file-upload fallback below.';return Promise.reject(new Error(rec.error));}
   rec.state='requesting';rec.mode=mode;rec.chunks=[];rec.error='';
   var constraints=mode==='audio'?{audio:true}:{video:{facingMode:'environment'},audio:true};
   return gum(constraints).then(function(stream){rec.stream=stream;
     var mime='';['video/webm;codecs=vp9,opus','video/webm','audio/webm;codecs=opus','audio/webm',''].forEach(function(m){
       if(!mime&&(!MR.isTypeSupported||MR.isTypeSupported(m)))mime=m;});
     rec.mr=mime?new MR(stream,{mimeType:mime}):new MR(stream);
     rec.mimeType=rec.mr.mimeType||mime||'video/webm';
     rec.mr.ondataavailable=function(e){if(e.data&&e.data.size)rec.chunks.push(e.data);};
     rec.startedAt=new Date();rec.mr.start(1000);rec.state='recording';return rec;
   }).catch(function(err){rec.state='fallback';
     rec.error='Recording blocked or denied ('+(err&&err.name?err.name:'permission')+'). Check the browser camera/mic permission, or use the file-upload fallback below — ELF still files and hashes the upload.';
     throw new Error(rec.error);});},
  pause:function(){if(rec.state==='recording'&&rec.mr.pause){rec.mr.pause();rec.state='paused';}return rec.state;},
  resume:function(){if(rec.state==='paused'&&rec.mr.resume){rec.mr.resume();rec.state='recording';}return rec.state;},
  stop:function(){if(rec.state!=='recording'&&rec.state!=='paused')return Promise.reject(new Error('Not recording'));
   return new Promise(function(resolve){rec.mr.onstop=function(){rec.stoppedAt=new Date();rec.state='stopped';
     if(rec.stream&&rec.stream.getTracks)rec.stream.getTracks().forEach(function(t){t.stop&&t.stop();});
     var blob=new BlobCtor(rec.chunks,{type:rec.mimeType});
     rec.meta={mode:rec.mode,mimeType:rec.mimeType,size:blob.size,fileName:stampName(rec.mode,rec.startedAt),
       startedAt:rec.startedAt.toISOString(),stoppedAt:rec.stoppedAt.toISOString(),
       durationSec:Math.max(0,Math.round((rec.stoppedAt-rec.startedAt)/1000)),blob:blob};
     var hashP=blob.arrayBuffer?blob.arrayBuffer().then(sha256Hex):Promise.resolve('');
     hashP.then(function(h){rec.meta.sha256=h;resolve(rec.meta);}).catch(function(){rec.meta.sha256='';resolve(rec.meta);});
    };rec.mr.stop();});}};
 return rec;}
/* File a finished/uploaded recording into the personal case as an exhibit.
   Sign-in + attestation gate for the personal case file; general record+download stays open. */
function fileRecording(c,meta,user,opts){opts=opts||{};
 if(!C.attested(user))return{ok:false,error:'Filing a recording into your personal case file needs sign-in with attestation (you are the filer of record). General recording + download is open without sign-in.'};
 c.evidence=c.evidence||[];c.recordings=c.recordings||[];c.updates=c.updates||[];
 var entry={type:meta.mode==='audio'?'audio':'video',date:String(meta.startedAt||new Date().toISOString()).slice(0,10),
  description:(opts.description||('ELF live '+meta.mode+' recording')+' — started '+(meta.startedAt||'')+', '+(meta.durationSec||0)+'s, SHA-256 '+(meta.sha256||'(hash pending)')),
  fileName:meta.fileName,sha256:meta.sha256||'',mimeType:meta.mimeType||'',size:meta.size||0,
  durationSec:meta.durationSec||0,startedAt:meta.startedAt||'',jurisdiction:opts.jurisdiction||'',consentRule:opts.jurisdiction?consentRule(opts.jurisdiction).rule:''};
 c.evidence.push(entry);
 c.recordings.push({fileName:entry.fileName,sha256:entry.sha256,startedAt:entry.startedAt,durationSec:entry.durationSec,jurisdiction:entry.jurisdiction});
 c.updates.push({timestamp:new Date().toISOString(),text:'Recording filed as exhibit: '+entry.fileName+' SHA-256 '+entry.sha256});
 var ordered=C.orderExhibits(c.evidence),label='';
 ordered.forEach(function(e){if(e.fileName===entry.fileName)label=e.label;});
 return{ok:true,exhibit:label,entry:entry,
  offer:'Filed as '+label+'. Wave/packet update ready: the packet exhibit list now includes this recording and its SHA-256 hash. Download/export the recording file itself — browser storage keeps metadata only (blobs can exceed the ~5 MB localStorage limit), so keep the downloaded file with your case file.'};}
/* Real-time legal solve while recording: general legal information, exact short wording,
   what not to do, preservation, next filings. Deterministic matches; strategy labeled. */
function liveSolve(text,c){var vent=String(text||'')+' '+((c&&c.intake&&c.intake.vent)||'');
 var probe={intake:{vent:vent,people:(c&&c.intake&&c.intake.people)||'',outcome:'',eventPlace:''},evidence:[],ledger:[]};
 var matches=C.crossReference(probe.intake),police=C.policeLaw(probe);
 var say=['I am recording this encounter and I will not interfere.'];
 var doNot=['Do not physically resist, touch an officer, or block anyone — record from a safe distance.',
  'Do not lie, guess, or argue the whole case on camera; state facts and your requests plainly.',
  'Do not consent to searches or answer investigative questions to be polite — you may decline clearly.'];
 if(/badge|name|identify|refused/i.test(vent))say.push('Officer, please state your name and badge number for the record.');
 if(/search|entered|inside|house|home|car/i.test(vent))say.push('I do not consent to any search of my home, car, or belongings.');
 if(/detain|arrest|free to leave|stop/i.test(vent))say.push('Am I free to leave, or am I being detained?');
 if(/leave|not welcome|trespass|visitor|guest/i.test(vent))say.push('This person was told they are not welcome here. I am asking you to assess trespass after notice and document your decision.');
 if(/told me to leave|my own house|my own home/i.test(vent))say.push('I live here and I am a lawful resident. Please document why you are directing me to leave my home, and state your name and badge number for the record.');
 if(/force|hit|weapon|hurt|injured/i.test(vent)){say.push('I need medical help. Please call an ambulance and preserve all body-camera video.');doNot.push('Do not refuse medical care to keep recording; hand the phone to someone safe if you can.');}
 say.push('Please preserve all body-camera, dash-camera, dispatch, and 911 recordings of this incident.');
 return{disclaimer:'General legal information and self-help organizing only — not legal advice or representation, no attorney-client relationship. For advice on your specific situation, consult an attorney licensed in your state.',
  sayExactly:say,doNot:doNot,policeRecordingRight:POLICE_RECORDING_RIGHT,
  rights:['Record police performing duties in public (reasonable time/place/manner limits; do not interfere).',
   'Remain silent beyond identifying yourself where state law requires it; ask if you are free to leave.',
   'Decline consent to searches clearly; do not physically resist if they search anyway — object verbally for the record.'],
  avenues:matches.slice(0,5).map(function(m){return{name:m.avenue.name,wave:m.avenue.wave,route:m.avenue.route};}),
  policeLaw:police.map(function(p){return p.name;}),
  hierarchy:C.precedenceOrder(matches).slice(0,4).map(function(p){return '#'+p.place.rank+' '+p.place.level+' — '+p.name;}),
  preservation:'Send a written preservation demand today for bodycam/dashcam/CCTV, dispatch/911 audio and logs, and reports; ask for written confirmation and a record number. Retention windows can be short.',
  nextFilings:C.wavePlan(matches).map(function(w){return w.title+': '+(w.items.map(function(i){return i.name;}).join('; ')||'(none matched yet)');})}; }
C.ALL_PARTY_STATES=ALL_PARTY;C.US_STATES=US_STATES;C.consentRule=consentRule;C.consentWarning=consentWarning;
C.POLICE_RECORDING_RIGHT=POLICE_RECORDING_RIGHT;C.sha256Hex=sha256Hex;C.createRecorder=createRecorder;
C.fileRecording=fileRecording;C.liveSolve=liveSolve;C.stampName=stampName;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

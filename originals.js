/* ELF originals register: every original saved timestamped + titled,
   with descriptions. Additive: original bytes/filenames/user words are
   never overwritten; missing metadata is backfilled and labeled by source.
   Covers recorded, uploaded, media, manual evidence, scanned documents,
   vault files, and ELF documents. (PRE-LAW) filer of record. */
(function(global){
'use strict';
var C=(typeof module!=='undefined'&&module.exports)?require('./master10.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x).trim();}
function nowISO(opts){return (opts&&opts.now)||new Date().toISOString();}
function iso(x){
 if(!x)return'';
 if(typeof x==='number'){var d=new Date(x);return isNaN(d)?'':d.toISOString();}
 var t=s(x);
 if(/^\d{4}-\d{2}-\d{2}$/.test(t))return t+'T00:00:00.000Z';
 var d2=new Date(t);return isNaN(d2)?'':d2.toISOString();}
function dateOnly(x){var i=iso(x);return i?i.slice(0,10):s(x).slice(0,10);}
function slug(x){return s(x).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'original';}
function baseName(fn){return s(fn).replace(/\.[a-z0-9]{1,8}$/i,'').replace(/[-_]+/g,' ').trim();}
function extOf(fn,type){
 var m=s(fn).match(/(\.[a-z0-9]{1,8})$/i);if(m)return m[1].toLowerCase();
 if(/video/.test(type))return'.webm';if(/audio/.test(type))return'.webm';
 if(/image/.test(type))return'.jpg';if(/pdf/.test(type))return'.pdf';return'.txt';}
var EXHIBIT_ORDER={notice:0,conduct:1,response:2,video:3,audio:4,photo:5,image:5,document:6,other:7};
function exhibitLabel(i){
 /* A..Z, then AA.. (existing labels A-C unchanged). */
 var n=i,label='';
 do{label=String.fromCharCode(65+(n%26))+label;n=Math.floor(n/26)-1;}while(n>=0);
 return 'Exhibit '+label;}
function ownerOf(c,rec){
 c=c||{};rec=rec||{};
 return{scopeId:rec.ownerScope||rec.scopeId||c.scopeId||'',
  ownerId:rec.ownerId||c.ownerId||c.scopeId||'',
  name:rec.ownerName||(c.owner&&(c.owner.legalName||c.owner.name))||(c.intake&&c.intake.name)||'',
  email:rec.ownerEmail||(c.owner&&c.owner.email)||''};}
function caseOf(c,rec){
 c=c||{};rec=rec||{};
 return{caseNumber:rec.caseNumber||c.caseNumber||c.displayReference||'',
  caseId:rec.caseId||rec.internalId||c.caseId||c.internalId||'',
  internalId:rec.internalId||rec.caseId||c.internalId||c.caseId||'',
  displayReference:rec.displayReference||c.displayReference||c.caseNumber||'',
  internalNote:'ELF internal reference only — not an official court, police, or agency number.'};}
function elfDescription(rec){
 if(rec.elfDescription)return rec.elfDescription;
 var bits=['ELF: '+(rec.type||'evidence')+' original'];
 if(rec.fileName)bits.push('file "'+rec.fileName+'"');
 if(rec.durationSec)bits.push(Math.round(rec.durationSec)+'s long');
 if(rec.width&&rec.height)bits.push(rec.width+'x'+rec.height);
 if(rec.size)bits.push(rec.size+' bytes');
 bits.push(rec.storedOriginal?'original preserved unchanged in on-device vault'
  :'original not in vault yet — store/export the unchanged original');
 bits.push(rec.sha256?'SHA-256 recorded':'SHA-256 not recorded yet');
 if(rec.transcript)bits.push('transcript/caption on file');
 if(rec.ocrText)bits.push('OCR/typed text on file');
 return bits.join(', ')+'.';}
function genericDescription(t){
 return !t||/^ELF:/i.test(t)||/^(original stored in evidence vault|live recording\b|scanned\/uploaded document\b|.*evidence — description needed)/i.test(t);}

/* Normalize one original in place. Never overwrites: original filename,
   user title, user description, or any timestamp already recorded. */
function normalizeOriginal(c,rec,opts){
 opts=opts||{};rec=rec||{};c=c||{};
 var before=JSON.stringify(rec),stamp=nowISO(opts);
 var kind=opts.kind||rec.originalKind||((rec.body!==undefined&&rec.recipient!==undefined)?'document':'evidence');
 rec.originalKind=kind;
 if(!rec.id)rec.id=opts.id||(kind+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9));
 rec.type=rec.type||opts.type||(kind==='document'?'document':'other');
 rec.mimeType=rec.mimeType||opts.mimeType||opts.type||'';
 rec.size=+(rec.size||opts.size||0)||0;
 rec.sha256=rec.sha256||opts.sha256||'';
 rec.vaultKey=rec.vaultKey||opts.vaultKey||'';
 rec.storedOriginal=!!(rec.storedOriginal||opts.storedOriginal||rec.vaultKey);
 /* Filename: original name preserved exactly; suggested name only added. */
 rec.originalFileName=rec.originalFileName||rec.fileName||opts.fileName||'';
 rec.fileName=rec.fileName||rec.originalFileName||'';
 /* Descriptions: user's words separate from ELF's, legacy kept. */
 var legacyDesc=s(rec.description);
 rec.userDescription=s(rec.userDescription||opts.userDescription||
  (opts.descriptionIsUser?opts.description:'')||
  (genericDescription(legacyDesc)?'':legacyDesc));
 rec.elfDescription=s(rec.elfDescription||opts.elfDescription)||elfDescription(rec);
 rec.description=rec.userDescription||legacyDesc||rec.elfDescription;
 rec.descriptionSource=rec.userDescription?'user description + ELF description':'ELF description (user description still needed)';
 /* Timestamps, each with its source. Unknown add-time is labeled, never faked. */
 var fileModified=iso(rec.fileModifiedAt||opts.fileModifiedAt||
  (opts.file&&opts.file.lastModified)||opts.lastModified);
 var started=iso(rec.startedAt||opts.startedAt);
 var stopped=iso(rec.stoppedAt||opts.stoppedAt);
 var eventAt=iso(rec.eventAt||opts.eventAt||started||
  ((/event|user-entered|intake/i.test(s(rec.dateSource||opts.dateSource)))?(rec.date||opts.date):'')||
  opts.eventDate||(kind==='evidence'&&rec.date&&!fileModified?rec.date:''));
 var added=iso(rec.addedAt||rec.obtainedAt||opts.addedAt||opts.obtainedAt);
 var addedSource=rec.addedAtSource||opts.addedAtSource||
  (added?'recorded when filed in ELF':'backfilled '+stamp+' — original add time was not recorded');
 if(!added)added=stamp;
 var created=iso(rec.createdAt||opts.createdAt||started||fileModified||eventAt||added);
 var createdSource=rec.createdAtSource||opts.createdAtSource||
  (started?'recording started (device clock)':fileModified?'device file last-modified metadata'
   :eventAt?'event date/time given for this item':'ELF filing/backfill time');
 var stored=iso(rec.storedAt||opts.storedAt||(rec.storedOriginal?added:''));
 rec.createdAt=created;rec.createdAtSource=createdSource;
 rec.eventAt=eventAt;rec.eventDate=dateOnly(eventAt||rec.eventDate||opts.eventDate);
 rec.eventAtSource=rec.eventAtSource||opts.eventAtSource||
  (started?'recording started (device clock)':eventAt?'date/time given for the event/item':'event date/time not given yet');
 rec.addedAt=added;rec.obtainedAt=added;rec.addedAtSource=addedSource;
 rec.fileModifiedAt=fileModified;
 rec.fileModifiedAtSource=fileModified?'device file last-modified metadata (not proof of event time)':'';
 rec.startedAt=started||rec.startedAt||'';rec.stoppedAt=stopped||rec.stoppedAt||'';
 rec.storedAt=stored;
 rec.storedAtSource=stored?(rec.storedAtSource||'preserved in on-device evidence vault'):'';
 rec.date=rec.eventDate||dateOnly(created)||dateOnly(added);
 rec.dateSource=rec.dateSource||opts.dateSource||
  (eventAt?'event date/time':fileModified?'device file last-modified':'added to ELF');
 rec.timestamps={createdAt:rec.createdAt,createdAtSource:rec.createdAtSource,
  eventAt:rec.eventAt,eventDate:rec.eventDate,eventAtSource:rec.eventAtSource,
  addedAt:rec.addedAt,addedAtSource:rec.addedAtSource,
  fileModifiedAt:rec.fileModifiedAt,fileModifiedAtSource:rec.fileModifiedAtSource,
  startedAt:rec.startedAt,stoppedAt:rec.stoppedAt,
  storedAt:rec.storedAt,storedAtSource:rec.storedAtSource};
 /* Title: user's title wins forever; otherwise auto exhibit title. */
 rec.exhibitLabel=opts.exhibitLabel||rec.exhibitLabel||rec.exhibit||'';
 rec.exhibit=rec.exhibitLabel;
 if(kind==='document'&&!rec.documentLabel)
  rec.documentLabel='Document'+(rec.version?' v'+rec.version:'');
 var userTitle=s(rec.userTitle||opts.userTitle||(opts.titleIsUser?opts.title:''));
 rec.userTitle=userTitle;
 var autoTitle=(rec.exhibitLabel?rec.exhibitLabel+' — ':'')+
  (baseName(rec.fileName)||(rec.type+' original'))+
  (rec.date?' — '+rec.date:'');
 rec.autoTitle=autoTitle;
 if(userTitle){rec.title=userTitle;rec.titleSource='user title';}
 else if(rec.title&&rec.titleSource==='user title'){rec.userTitle=rec.title;}
 else if(kind==='document'&&rec.title){rec.titleSource=rec.titleSource||'document/template title';}
 else{rec.title=autoTitle;rec.titleSource='auto exhibit title (add your own title anytime)';}
 rec.displayTitle=rec.title;
 rec.suggestedFileName=slug(rec.title+(rec.title.indexOf(rec.date||'\0')>-1?'':'-'+(rec.date||dateOnly(added))))+
  extOf(rec.fileName,rec.mimeType||rec.type);
 /* Owner + case on every original. */
 var owner=ownerOf(c,rec),kase=caseOf(c,rec);
 rec.ownerScope=owner.scopeId;rec.scopeId=owner.scopeId;
 rec.ownerId=owner.ownerId;rec.ownerName=owner.name;rec.ownerEmail=owner.email;
 rec.owner=owner;
 rec.caseNumber=kase.caseNumber;rec.caseId=kase.caseId;rec.internalId=kase.internalId;
 rec.displayReference=kase.displayReference;rec.caseRef=kase;
 rec.originalPreserved=rec.storedOriginal;
 rec.preservationNote=rec.storedOriginal
  ?'Original preserved unchanged in on-device evidence vault; edits/copies are separate. Hash proves contents unchanged since hashing, not authorship/authenticity.'
  :'Original not in vault yet — upload/store or export the unchanged original; a filename/description alone is not preservation.';
 if(JSON.stringify(rec)!==before||!rec.updatedAt)rec.updatedAt=stamp;
 rec.timestamps.updatedAt=rec.updatedAt;
 return rec;}

/* Backfill every existing original: evidence (exhibit order preserved),
   documents, and recording mirrors. Idempotent. */
function backfillOriginals(c,opts){
 opts=opts||{};c=c||{};c.evidence=c.evidence||[];c.documents=c.documents||[];
 var ordered=c.evidence.map(function(e,i){return{e:e,i:i};}).sort(function(a,b){
  var oa=EXHIBIT_ORDER[a.e.type]!==undefined?EXHIBIT_ORDER[a.e.type]:6;
  var ob=EXHIBIT_ORDER[b.e.type]!==undefined?EXHIBIT_ORDER[b.e.type]:6;
  return oa-ob||a.i-b.i;});
 ordered.forEach(function(x,idx){
  normalizeOriginal(c,x.e,Object.assign({},opts,{kind:'evidence',exhibitLabel:exhibitLabel(idx)}));});
 c.documents.forEach(function(d){
  normalizeOriginal(c,d,Object.assign({},opts,{kind:'document'}));});
 (c.recordings||[]).forEach(function(r){
  normalizeOriginal(c,r,Object.assign({},opts,{kind:'evidence',
   type:r.type||'video',eventAt:r.startedAt}));});
 return{ok:true,evidence:c.evidence.length,documents:c.documents.length,
  recordings:(c.recordings||[]).length,
  note:'Every original is titled, timestamped with sources, and described (user + ELF); originals/filenames/user words never overwritten.'};}

function originalItem(c,rec,kind){
 normalizeOriginal(c,rec,{kind:kind});
 return{id:rec.id,kind:kind,exhibit:rec.exhibitLabel||rec.documentLabel||'',
  exhibitLabel:rec.exhibitLabel||'',documentLabel:rec.documentLabel||'',
  title:rec.title,displayTitle:rec.displayTitle,userTitle:rec.userTitle,
  autoTitle:rec.autoTitle,titleSource:rec.titleSource,
  type:rec.type,mimeType:rec.mimeType||'',fileName:rec.fileName||'',
  originalFileName:rec.originalFileName||'',suggestedFileName:rec.suggestedFileName,
  size:rec.size||0,sha256:rec.sha256||'',vaultKey:rec.vaultKey||'',
  storedOriginal:!!rec.storedOriginal,originalPreserved:!!rec.originalPreserved,
  preservationNote:rec.preservationNote,
  userDescription:rec.userDescription||'',elfDescription:rec.elfDescription||'',
  description:rec.description||'',descriptionSource:rec.descriptionSource,
  date:rec.date,dateSource:rec.dateSource,timestamps:rec.timestamps,
  createdAt:rec.createdAt,eventAt:rec.eventAt,eventDate:rec.eventDate,
  addedAt:rec.addedAt,obtainedAt:rec.obtainedAt,fileModifiedAt:rec.fileModifiedAt,
  startedAt:rec.startedAt,stoppedAt:rec.stoppedAt,storedAt:rec.storedAt,
  owner:rec.owner,ownerScope:rec.ownerScope,ownerId:rec.ownerId,
  ownerName:rec.ownerName,case:rec.caseRef,caseNumber:rec.caseNumber,
  caseId:rec.caseId,internalId:rec.internalId};}
function originalsRegister(c){
 backfillOriginals(c);
 var ordered=C.orderExhibits(c.evidence);
 var byId={};c.evidence.forEach(function(e){byId[e.id]=e;});
 return{caseNumber:c.caseNumber||'',caseId:c.caseId||c.internalId||'',
  generatedAt:new Date().toISOString(),
  rule:'All original files saved timestamped and titled with descriptions. Original filename/bytes and user title/description are never overwritten; every timestamp names its source.',
  items:ordered.map(function(e){return originalItem(c,byId[e.id]||e,'evidence');}),
  documents:(c.documents||[]).map(function(d){return originalItem(c,d,'document');})};}
function itemText(it){
 return '- '+(it.exhibit?it.exhibit+': ':'')+it.title+
  '\n  File: '+(it.fileName||'(no file stored yet)')+
  (it.suggestedFileName&&it.suggestedFileName!==it.fileName?' · suggested name: '+it.suggestedFileName:'')+
  ' · type: '+it.type+(it.size?' · '+it.size+' bytes':'')+
  '\n  Title source: '+it.titleSource+
  '\n  Your description: '+(it.userDescription||'(none yet — add your words)')+
  '\n  '+it.elfDescription+
  '\n  Timestamps: created '+it.timestamps.createdAt+' ('+it.timestamps.createdAtSource+')'+
  '; event '+(it.timestamps.eventAt||'not given')+' ('+it.timestamps.eventAtSource+')'+
  '; added '+it.timestamps.addedAt+' ('+it.timestamps.addedAtSource+')'+
  (it.timestamps.fileModifiedAt?'; file modified '+it.timestamps.fileModifiedAt+' ('+it.timestamps.fileModifiedAtSource+')':'')+
  (it.timestamps.startedAt?'; recording '+it.timestamps.startedAt+' to '+(it.timestamps.stoppedAt||'?'):'')+
  (it.timestamps.storedAt?'; stored '+it.timestamps.storedAt:'')+
  '\n  SHA-256: '+(it.sha256||'(not hashed yet)')+' · original: '+
  (it.storedOriginal?'preserved unchanged in vault':'NOT in vault yet')+
  '\n  Owner scope: '+(it.ownerScope||'(general session)')+
  (it.ownerName?' · owner: '+it.ownerName:'')+
  ' · Case: '+(it.caseNumber||'')+' (ELF internal only)';}
function originalsRegisterText(c){
 var r=originalsRegister(c);
 return 'ORIGINALS REGISTER — saved, timestamped, titled, described\n'+r.rule+'\n'+
  (r.items.length?r.items.map(itemText).join('\n'):'(no evidence originals yet)')+
  (r.documents.length?'\nDocuments:\n'+r.documents.map(itemText).join('\n'):'');}

/* --- Wraps: every intake path lands in the register --- */
var _orderExhibits=C.orderExhibits;
C.orderExhibits=function(evidence){
 var ordered=(evidence||[]).map(function(e,i){return{e:e,i:i};}).sort(function(a,b){
  var oa=EXHIBIT_ORDER[a.e.type]!==undefined?EXHIBIT_ORDER[a.e.type]:6;
  var ob=EXHIBIT_ORDER[b.e.type]!==undefined?EXHIBIT_ORDER[b.e.type]:6;
  return oa-ob||a.i-b.i;});
 return ordered.map(function(x,idx){
  normalizeOriginal({},x.e,{kind:'evidence',exhibitLabel:exhibitLabel(idx)});
  return Object.assign({},x.e,{label:x.e.exhibitLabel,exhibit:x.e.exhibitLabel});});};

if(C.mediaRecord){var _mediaRecord=C.mediaRecord;
 C.mediaRecord=function(file,probe,opts){
  var rec=_mediaRecord(file,probe,opts||{});
  return normalizeOriginal({},rec,Object.assign({},opts||{},{kind:'evidence',file:file,
   eventAt:(opts&&opts.eventAt)||'',eventDate:(opts&&opts.eventDate)||''}));};}
if(C.addMediaToCase){var _addMedia=C.addMediaToCase;
 C.addMediaToCase=function(c,rec){
  normalizeOriginal(c,rec,{kind:'evidence'});
  var out=_addMedia(c,rec);backfillOriginals(c);
  if(rec.analysis&&rec.analysis.text&&rec.analysis.text.indexOf(rec.title)<0)
   rec.analysis.text='Title: '+rec.title+' ('+rec.exhibitLabel+')\n'+rec.analysis.text;
  return out;};}
if(C.mediaRegisterText){
 C.mediaRegisterText=function(c){
  backfillOriginals(c);
  var items=(c.evidence||[]).filter(function(e){return /^(video|image|audio)$/.test(e.type||'');});
  if(!items.length)return 'No video/image/audio exhibits yet. Add files in chat or system Media section.';
  return items.map(function(e){return itemText(originalItem(c,e,'evidence'));}).join('\n');};}
if(C.fileRecording){var _fileRecording=C.fileRecording;
 C.fileRecording=function(c,meta,user,opts){
  opts=opts||{};
  var out=_fileRecording(c,meta,user,opts);
  if(out.ok){
   normalizeOriginal(c,out.entry,{kind:'evidence',userTitle:opts.userTitle||opts.title,
    userDescription:opts.userDescription||opts.description,
    eventAt:meta.startedAt,startedAt:meta.startedAt,stoppedAt:meta.stoppedAt,
    storedOriginal:!!(opts.storedOriginal||meta.vaultKey),vaultKey:opts.vaultKey||meta.vaultKey||''});
   backfillOriginals(c);out.exhibit=out.entry.exhibitLabel;
   out.offer='Filed as '+out.exhibit+': "'+out.entry.title+'" — timestamped ('+out.entry.timestamps.createdAt+
    ', '+out.entry.timestamps.createdAtSource+'), described, SHA-256 '+(out.entry.sha256||'(pending)')+'. '+
    out.entry.preservationNote+' Wave/packet exhibit list updated.';}
  return out;};}
if(C.vaultPut){var _vaultPut=C.vaultPut;
 C.vaultPut=function(c,file,meta){
  meta=meta||{};
  var rec=normalizeOriginal(c,Object.assign({},meta,{
   type:meta.type||(file&&file.type)||'document',fileName:(file&&file.name)||meta.fileName||'evidence',
   mimeType:(file&&file.type)||meta.mimeType||'',size:(file&&file.size)||meta.size||0,
   storedOriginal:true}),{kind:'evidence',file:file,storedAt:new Date().toISOString()});
  var fullMeta=Object.assign({},meta,rec,{blob:undefined});
  return _vaultPut(c,file,fullMeta).then(function(v){
   v.metadata=Object.assign({},rec,{vaultKey:v.vaultKey,storedAt:rec.storedAt});
   v.note='Original "'+rec.title+'" preserved unchanged in on-device evidence vault (IndexedDB), timestamped '+
    rec.timestamps.storedAt+', titled and described; separate from any edited/compressed copy. Export for backup.';
   return v;});};}
if(C.addDocumentVersion){var _addDoc=C.addDocumentVersion;
 C.addDocumentVersion=function(c,doc){
  doc=doc||{};
  var v=_addDoc(c,doc);
  return normalizeOriginal(c,v,{kind:'document',userTitle:doc.userTitle,
   userDescription:doc.userDescription||doc.description,
   elfDescription:doc.elfDescription||('ELF: document version '+v.version+' for '+(v.recipient||'recipient to confirm')+'; body preserved as written, never overwritten by later versions.'),
   eventDate:doc.eventDate||(c.intake&&c.intake.eventDate)||''});};}
if(C.buildDocument){var _buildDoc=C.buildDocument;
 C.buildDocument=function(c,templateId,fields){
  var out=_buildDoc(c,templateId,fields||{});
  normalizeOriginal(c,out.doc,{kind:'document',
   userDescription:(fields&&fields.userDescription)||(fields&&fields.description)||''});
  return out;};}
if(C.evidenceManifest){
 C.evidenceManifest=function(c){
  var r=originalsRegister(c);
  return{caseNumber:r.caseNumber,internalId:r.caseId,caseId:r.caseId,
   generatedAt:r.generatedAt,rule:r.rule,
   backupReminder:r.items.length?'Evidence may exist only on this device — export the full case + originals and keep a second copy. Clearing browser data can erase local storage.':'',
   items:r.items,documents:r.documents};};}
if(C.evidenceAudit){var _audit=C.evidenceAudit;
 C.evidenceAudit=function(c){
  backfillOriginals(c);var out=_audit(c);
  c.evidence.forEach(function(e){
   if(!e.userDescription)out.issues.push(e.exhibitLabel+' "'+e.title+'": add your description in your words.');
   if(!e.title)out.issues.push('An original has no title.');});
  out.ok=out.issues.length===0;
  out.text=out.issues.length?'Evidence Auditor found: '+out.issues.join(' ')
   :'Evidence Auditor: every original titled, timestamped, described; originals and hashes in order.';
  return out;};}
if(C.buildPacket){var _packet=C.buildPacket;
 C.buildPacket=function(c,recipient){
  backfillOriginals(c);
  return _packet(c,recipient)+'\n\nEXHIBIT ORIGINALS REGISTER (title, timestamps, descriptions)\n'+
   (originalsRegister(c).items.map(itemText).join('\n')||'(no exhibits yet)');};}
if(C.attorneyHandoff){var _handoff=C.attorneyHandoff;
 C.attorneyHandoff=function(c){return _handoff(c)+'\n\n'+originalsRegisterText(c);};}
if(C.exportCaseJSON){var _exportJSON=C.exportCaseJSON;
 C.exportCaseJSON=function(c){backfillOriginals(c);return _exportJSON(c);};}
if(C.importCaseJSON){var _importJSON=C.importCaseJSON;
 C.importCaseJSON=function(text,scope){var c=_importJSON(text,scope);backfillOriginals(c);return c;};}
if(C.backupPackage){var _backup=C.backupPackage;
 C.backupPackage=function(c,originals){
  backfillOriginals(c);
  return _backup(c,originals).then(function(pkg){
   var reg=originalsRegister(c);
   pkg.originals=(pkg.originals||[]).map(function(o){
    var match=reg.items.filter(function(it){
     return (o.vaultKey&&it.vaultKey===o.vaultKey)||
      (o.sha256&&it.sha256&&o.sha256===it.sha256)||
      (o.fileName&&it.fileName===o.fileName);})[0]||{};
    return Object.assign({},match,o,{title:o.title||match.title||o.fileName,
     userTitle:o.userTitle||match.userTitle||'',userDescription:o.userDescription||match.userDescription||'',
     elfDescription:o.elfDescription||match.elfDescription||'',
     description:o.description||match.description||'',
     timestamps:o.timestamps||match.timestamps||{},
     exhibit:o.exhibit||match.exhibit||'',exhibitLabel:o.exhibitLabel||match.exhibitLabel||'',
     owner:o.owner||match.owner||{},ownerScope:o.ownerScope||match.ownerScope||'',
     case:o.case||match.case||{},caseNumber:o.caseNumber||match.caseNumber||c.caseNumber||'',
     caseId:o.caseId||match.caseId||c.caseId||c.internalId||''});});
   pkg.originalsRegister=reg;pkg.manifest=C.evidenceManifest(c);
   pkg.note='Complete backup: case + manifest + original files, every original titled, timestamped with sources, and described (user + ELF). Keep a second copy; ELF holds no cloud copy. Hash proves contents unchanged since hashing, not authorship/authenticity.';
   return pkg;});};}
if(C.restorePackage){var _restorePkg=C.restorePackage;
 C.restorePackage=function(pkg,scope){
  var out=_restorePkg(pkg,scope);
  if(out.ok&&out.case)backfillOriginals(out.case);
  return out;};}
if(C.ensureV2){var _ensureV2=C.ensureV2;
 C.ensureV2=function(c){var out=_ensureV2(c);backfillOriginals(out);return out;};}
if(C.ensureMaster){var _ensureMaster=C.ensureMaster;
 C.ensureMaster=function(c){var out=_ensureMaster(c);if(out)backfillOriginals(out);return out;};}
if(C.caseFileText){var _caseFile=C.caseFileText;
 C.caseFileText=function(c){
  backfillOriginals(c);
  return _caseFile(c)+'\n\n== '+originalsRegisterText(c);};}
if(C.e2eJourney){var _e2e=C.e2eJourney;
 C.e2eJourney=function(){var out=_e2e();
  var c=C.sampleCase();backfillOriginals(c);
  var ok=c.evidence.every(function(e){return e.title&&e.timestamps&&e.timestamps.addedAt&&e.elfDescription;});
  out.steps.push({step:'originals titled/timestamped/described',ok:ok});
  out.ok=out.steps.every(function(x){return x.ok;});
  out.text+=' · originals titled/timestamped/described '+(ok?'PASS':'FAIL');
  return out;};}

C.normalizeOriginal=normalizeOriginal;C.backfillOriginals=backfillOriginals;
C.originalsRegister=originalsRegister;C.originalsRegisterText=originalsRegisterText;
C.originalItem=originalItem;C.exhibitLabelFor=exhibitLabel;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

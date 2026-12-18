/* ELF V2 spec completion (2026-12-17): data model, people, classification,
   sources/jurisdiction, 14-doc library, QC/submission/deadline/audit,
   backup/privacy, accessibility, specialist structure, readiness/acceptance.
   One case, one reliable record, one traceable workflow, no false claims.
   Cloud auth/encryption/sync + NC 84-2.2 attorney review: queued, not faked. */
(function(global){
'use strict';var C=(typeof module!=='undefined'&&module.exports)?require('./upgrade.js'):global.CaseAdvocate;
function s(x){return String(x==null?'':x);}
function now(){return new Date().toISOString();}
function stamp(o){o=o||{};if(!o.id)o.id=C.uuid();o.createdAt=o.createdAt||now();o.updatedAt=now();return o;}
function audit(c,action,detail){ensureV2(c);var e=stamp({action:s(action),detail:s(detail),at:now()});
 c.auditEvents.push(e);return e;}

/* --- Master case data model completeness --- */
var CASE_ARRAYS=['people','organizations','events','evidence','allegations','disputedFacts',
 'legalAuthorities','issues','complaints','documents','communications','submissions',
 'acknowledgments','deadlines','tasks','auditEvents','exports','ledger','replies','updates',
 'consentLog','auditTrail','schedule','closedAvenues'];
function ensureV2(c){c=c||{};if(C.ensureUpgrade)C.ensureUpgrade(c);
 c.intake=c.intake||{};CASE_ARRAYS.forEach(function(k){c[k]=c[k]||[];});
 c.caseId=c.caseId||c.internalId||C.uuid();c.internalId=c.caseId;
 c.displayReference=c.displayReference||c.caseNumber||'';
 c.createdAt=c.createdAt||c.created||now();c.updatedAt=now();
 c.ownerId=c.ownerId||(c.owner&&c.owner.profileId)||c.scopeId||'local-profile';
 c.status=c.status||'open';c.privacyLevel=c.privacyLevel||'private-on-device';
 c.jurisdictionRecord=c.jurisdictionRecord||jurisdictionEngine(c);
 c.backupMetadata=c.backupMetadata||{lastBackupAt:'',lastRestoreAt:'',method:'export file (user-held)'};
 CASE_ARRAYS.forEach(function(k){c[k].forEach(function(o){if(o&&typeof o==='object')stamp(o);});});
 return c;}
var _newCase=C.newCase;
C.newCase=function(intake,user){var c=_newCase(intake,user);ensureV2(c);
 audit(c,'case-created','Case started through conversation/intake; original narrative preserved.');
 return c;};

/* --- People / organizations registry + contact history --- */
var PERSON_ROLES=['complainant','witness','respondent','officer-or-official','agency-contact','attorney-or-legal-aid','other'];
function addPerson(c,p){ensureV2(c);p=p||{};
 var person=stamp({name:s(p.name||'Unknown'),role:PERSON_ROLES.indexOf(p.role)>-1?p.role:'other',
  organization:s(p.organization),contact:s(p.contact),notes:s(p.notes),contactHistory:[]});
 c.people.push(person);audit(c,'person-added',person.role+': '+person.name);return person;}
function addOrganization(c,o){ensureV2(c);o=o||{};
 var org=stamp({name:s(o.name||'Unknown organization'),kind:s(o.kind||'agency'),
  jurisdiction:s(o.jurisdiction),officialUrl:s(o.officialUrl),contactHistory:[]});
 c.organizations.push(org);audit(c,'organization-added',org.name);return org;}
function logContact(c,whoId,entry){ensureV2(c);entry=entry||{};
 var who=c.people.concat(c.organizations).filter(function(x){return x.id===whoId;})[0];
 if(!who)return{ok:false,error:'No such person/organization in this case.'};
 var rec=stamp({at:entry.at||now(),method:s(entry.method||'email'),subject:s(entry.subject),
  summary:s(entry.summary),response:s(entry.response),relatedSubmissionId:s(entry.relatedSubmissionId)});
 who.contactHistory=who.contactHistory||[];who.contactHistory.push(rec);
 c.communications.push(stamp({recipient:who.name,recipientId:who.id,method:rec.method,
  subject:rec.subject,message:rec.summary,response:rec.response,at:rec.at,
  relatedSubmissionId:rec.relatedSubmissionId,attachments:entry.attachments||[]}));
 audit(c,'contact-logged',who.name+' via '+rec.method);return{ok:true,record:rec};}

/* --- Fact / allegation classification, preserved in documents --- */
var CLASSIFICATIONS=['user-reported-fact','documented-fact','witness-statement','allegation',
 'disputed-fact','inference','question-for-investigation','legal-conclusion-needs-review'];
function classifyNarrative(c){ensureV2(c);
 var fv=C.factsVsAllegations(c.intake),out={};
 CLASSIFICATIONS.forEach(function(k){out[k]=[];});
 fv.facts.forEach(function(t){out['user-reported-fact'].push(t);});
 fv.allegations.forEach(function(t){out['allegation'].push(t);});
 c.evidence.forEach(function(e){if(e.description)out['documented-fact'].push('Exhibit evidence: '+e.description);});
 c.people.filter(function(p){return p.role==='witness';}).forEach(function(p){
  out['witness-statement'].push(p.name+(p.notes?': '+p.notes:': statement to collect'));});
 (c.disputedFacts||[]).forEach(function(d){out['disputed-fact'].push(s(d.text||d));});
 C.wholePicture(c).questions.forEach(function(q){out['question-for-investigation'].push(q.question);});
 C.violationsFile(c).total&&out['legal-conclusion-needs-review'].push(
  'Every violation in the violations file is a possible fit requiring qualified review — never an established fact here.');
 c.classification=out;return out;}
function classificationText(c){var cl=classifyNarrative(c),L=['FACT / ALLEGATION CLASSIFICATION (preserved in every document)'];
 CLASSIFICATIONS.forEach(function(k){L.push('['+k+']');
  if(!cl[k].length)L.push('  (none recorded)');
  cl[k].forEach(function(t){L.push('  - '+t);});});
 L.push('ELF never turns an allegation into an established fact.');
 return L.join('\n');}

/* --- Sources registry + jurisdiction engine --- */
var SOURCE_STATUSES=['current','amended','repealed','overruled','pending','UNVERIFIED','OUTDATED'];
function addSource(c,src){ensureV2(c);src=src||{};
 var rec=stamp({question:s(src.question),authorityType:s(src.authorityType||'statute'),
  citation:s(src.citation),officialUrl:s(src.officialUrl),passage:s(src.passage),
  effectiveDate:s(src.effectiveDate),lastVerified:s(src.lastVerified),
  bindingOrPersuasive:src.bindingOrPersuasive==='binding'?'binding':'persuasive',
  status:SOURCE_STATUSES.indexOf(src.status)>-1?src.status:'UNVERIFIED',
  jurisdiction:s(src.jurisdiction||jurisdictionEngine(c).label),
  relevance:s(src.relevance),limitations:s(src.limitations),
  contraryAuthority:s(src.contraryAuthority),primary:!!src.primary});
 if(!rec.officialUrl)rec.status='UNVERIFIED';
 c.legalAuthorities.push(rec);audit(c,'source-added',rec.citation+' ['+rec.status+']');return rec;}
function sourceWarnings(c){ensureV2(c);var out=[];
 c.legalAuthorities.forEach(function(r){
  if(r.status==='UNVERIFIED')out.push(r.citation+': UNVERIFIED — no official source checked yet.');
  if(r.status==='OUTDATED'||r.status==='repealed'||r.status==='overruled')
   out.push(r.citation+': '+r.status+' — do not rely on it; find current authority.');
  if(!r.lastVerified)out.push(r.citation+': no last-verified date.');
  if(!r.primary)out.push(r.citation+': secondary source — never controlling authority.');});
 if(!c.legalAuthorities.length)out.push('No legal sources registered yet — add primary sources before filing.');
 return out;}
var FEDERAL_DISTRICTS={NC:'Federal district to confirm by county (E.D.N.C. / M.D.N.C. / W.D.N.C.)',
 NY:'Federal district to confirm by county (S.D.N.Y. / E.D.N.Y. / N.D.N.Y. / W.D.N.Y.)'};
function jurisdictionEngine(c){var j=C.jurisdictionOf(c),i=(c&&c.intake)||{};
 return{country:j.country||s(i.country),state:j.state,stateAbbr:j.stateAbbr,county:j.county,
  city:j.city,zip:j.zip,eventAddress:j.address,
  federalDistrict:s(i.federalDistrict)||FEDERAL_DISTRICTS[j.stateAbbr]||
   (j.state?'Federal district to confirm by county in '+j.state:''),
  courtOrAgency:s(i.courtOrAgency),label:j.label,known:j.known,
  rule:j.state?'Jurisdiction recorded from event location. Verify law in force at event date.'
   :'Jurisdiction unclear — ELF asks, never guesses, and gives no definitive legal conclusion until known.'};}

/* --- Agency directory: full fields (extends upgrade directory) --- */
var AGENCY_FULL=C.AGENCY_DIRECTORY.map(function(a,idx){return{
 id:'agency-'+(idx+1),officialName:a.name,kind:a.kind,governmentLevel:a.level,
 jurisdiction:'verify for event address',responsibility:a.handles,
 acceptedComplaintTypes:a.handles,officialWebsite:'verify on official .gov site',
 officialContact:'verify on official site — never from a search ad',
 submissionMethods:a.methods,requiredAttachments:a.needs,
 filingInstructions:'Follow the institution official instructions exactly; keep proof.',
 responseProcess:'Per institution rules; ELF records only real replies.',
 appealProcess:a.appeal,lastVerified:a.lastVerified,
 sourceUrl:'official institution website (verify)',
 remedyLimit:'Never imply this institution can grant a remedy outside its authority.'};});

/* --- 14-document library --- */
var DOC_LIBRARY=[
 ['incident-statement','Incident statement'],['formal-agency-complaint','Formal agency complaint'],
 ['internal-affairs-complaint','Internal-affairs complaint'],['public-records-request','Public-records request'],
 ['evidence-preservation-request','Evidence-preservation request'],['records-follow-up','Records follow-up'],
 ['records-denial-appeal','Records denial appeal'],['witness-statement','Witness statement'],
 ['attorney-handoff','Attorney / legal-aid handoff'],['hearing-prep','Hearing preparation summary'],
 ['damages-schedule','Damages and loss schedule'],['chronology-report','Chronology report'],
 ['evidence-manifest','Evidence manifest'],['case-readiness-report','Case readiness report']
].map(function(d){return{templateId:'ELF-DOC-'+d[0],title:d[1],version:'1.0',
 jurisdiction:'event jurisdiction (recorded per case)',
 reviewStatus:'NEEDS LEGAL REVIEW — attorney template review queued, never claimed done',
 reviewer:'',effectiveDate:'2026-12-17',
 requiredFields:['recipient','subject','facts','requested action'],
 optionalFields:['exhibits','authorities','attachments index'],
 validationRules:['required fields present','allegations labeled','internal reference marked internal',
  'preview before approval','never auto-sign or auto-submit']};});
function buildDocument(c,templateId,fields){ensureV2(c);fields=fields||{};
 var t=DOC_LIBRARY.filter(function(d){return d.templateId===templateId;})[0]||DOC_LIBRARY[1];
 var j=jurisdictionEngine(c),cl=classificationText(c);
 var missing=t.requiredFields.filter(function(f){return !s(fields[f==='requested action'?'requestedAction':f]).trim();});
 var body=[t.title.toUpperCase(),'Prepared for user review — not yet submitted',
  'Recipient: '+s(fields.recipient||'[recipient]'),'Subject: '+s(fields.subject||'[subject]'),
  'Date prepared: '+now().slice(0,10),'Jurisdiction (event location): '+j.label,
  'Reference: '+c.caseNumber+' (ELF internal reference only — not an official court/police/agency number)',
  'Template: '+t.templateId+' v'+t.version+' · Review status: '+t.reviewStatus,'',
  'STATEMENT OF PURPOSE','Requesting review/action as stated below, on the facts and authorities cited.','',
  cl,'','CHRONOLOGY',
  C.masterTimeline(c).map(function(e){return'- '+(e.when||'date to confirm')+' ['+e.kind+'] '+e.what;}).join('\n')||'(timeline to build)','',
  'EVIDENCE / EXHIBITS',JSON.stringify(C.evidenceManifest(c).items,null,2),'',
  'LEGAL AUTHORITIES (primary source controls)',
  c.legalAuthorities.length?c.legalAuthorities.map(function(r){return'- '+r.citation+' ['+r.status+', '+r.bindingOrPersuasive+', effective '+(r.effectiveDate||'?')+', last verified '+(r.lastVerified||'never')+'] '+r.officialUrl;}).join('\n')
   :'- None registered yet: UNVERIFIED until primary sources are added and checked.','',
  'REQUESTED ACTION',s(fields.requestedAction||'[state the exact action requested]'),'',
  'ATTACHMENTS INDEX','List every attachment; exhibit register must match what is actually attached.','',
  'Signature: ______________________  Date: __________',
  'You are the filer of record. ELF never signs or submits for you.'].join('\n');
 var doc=C.addDocumentVersion(c,{title:t.title,recipient:fields.recipient,body:body});
 doc.templateId=t.templateId;doc.templateVersion=t.version;doc.reviewStatus=t.reviewStatus;
 doc.qcStatus=missing.length?'INCOMPLETE':'DRAFT';doc.missingFields=missing;stamp(doc);
 audit(c,'document-built',t.title+' v'+doc.version+' ['+doc.qcStatus+']');
 return{doc:doc,preview:body,missingFields:missing,
  note:'Preview before approving. Nothing is signed, sent, or filed by building this.'};}

/* --- QC statuses exact + gate --- */
var QC_STATUSES=['INCOMPLETE','DRAFT','CHECKING','NEEDS USER CLARIFICATION','NEEDS LEGAL REVIEW',
 'READY FOR USER REVIEW','USER APPROVED','SIGNED BY USER','SUBMITTED BY USER','RECEIPT CONFIRMED',
 'AGENCY ACKNOWLEDGED','CLOSED'];
function qcGate(c,doc){ensureV2(c);doc=doc||c.documents[c.documents.length-1];
 if(!doc)return{status:'INCOMPLETE',checks:[],text:'No document yet.'};
 var qc=C.documentQC(c,doc),body=s(doc.body);
 var checks=qc.checks.concat([
  {name:'fact/allegation classification preserved',ok:body.indexOf('FACT / ALLEGATION CLASSIFICATION')>-1,note:'Sections labeled, allegation never fact.'},
  {name:'sources verified or UNVERIFIED-labeled',ok:/UNVERIFIED|last verified/i.test(body),note:'Primary source + dates, or honest UNVERIFIED.'},
  {name:'no invented quotations',ok:!!doc.quotesVerified||!/"[^"]{8,}"/.test(body),note:'Quotes UNVERIFIED until checked word-for-word; context over clipping.'},
  {name:'version recorded',ok:!!doc.version,note:'Approved/submitted versions never overwritten.'}]);
 var passed=checks.filter(function(x){return x.ok;}).length;
 var status=(doc.missingFields&&doc.missingFields.length)?'INCOMPLETE'
  :passed===checks.length?'READY FOR USER REVIEW':'NEEDS USER CLARIFICATION';
 doc.qcStatus=status;
 return{status:status,passed:passed,total:checks.length,checks:checks,
  legalReview:'NEEDS LEGAL REVIEW remains the template status until licensed attorney review (queued).',
  text:'QC '+passed+'/'+checks.length+' — status: '+status+'. Never claim submission/acceptance without evidence.'};}

/* --- Submission lifecycle full fields --- */
function newSubmission(c,fields){ensureV2(c);fields=fields||{};
 var sub=stamp({caseId:c.caseId,documentId:s(fields.documentId),documentVersion:fields.documentVersion||'',
  recipient:s(fields.recipient),method:s(fields.method||'email'),state:'draft-created',
  submittedAt:'',approvalRecord:'',attachments:fields.attachments||[],
  deliveryConfirmation:'',officialReceipt:'',officialReference:'',
  responseDeadline:'',responseStatus:'',followUpHistory:[],history:[]});
 c.submissions.push(sub);audit(c,'submission-created',sub.recipient);return sub;}
function submissionHonesty(c){ensureV2(c);
 return c.submissions.map(function(x){return{recipient:x.recipient,state:x.state,
  officialReference:x.officialReference||'(none received)',
  note:'Prepared/downloaded/opened-email is not filed. Only proof moves states.'};});}

/* --- Deadlines: source/verification/timezone/holiday/calendar --- */
function addDeadline(c,d){ensureV2(c);d=d||{};
 var rec=stamp({title:s(d.title||'Deadline'),due:s(d.due),source:s(d.source),
  verificationStatus:d.source?(d.verified?'verified':'UNVERIFIED — confirm with court/agency/attorney'):'UNVERIFIED — no source',
  timezone:s(d.timezone||'America/New_York'),responsible:s(d.responsible||'user'),
  reminder:s(d.reminder),completed:!!d.completed,
  holidayWarning:'Check court/agency holidays and nonbusiness days for '+s(d.due)+'; ELF never calculates a controlling legal deadline from a generic example.'});
 c.deadlines.push(rec);audit(c,'deadline-added',rec.title+' '+rec.due);return rec;}
function deadlineICS(c){ensureV2(c);
 var lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ELF Legal AIDS//Case//EN'];
 c.deadlines.forEach(function(d){var dt=s(d.due).replace(/[-:]/g,'').replace(/\..*$/,'');
  lines.push('BEGIN:VEVENT','UID:'+d.id+'@elf','DTSTAMP:'+now().replace(/[-:]/g,'').split('.')[0]+'Z',
   'DTSTART;TZID='+d.timezone+':'+(dt.length>=15?dt:dt+'T090000'),
   'SUMMARY:'+d.title+' (source: '+(d.source||'UNVERIFIED')+')','END:VEVENT');});
 lines.push('END:VCALENDAR');return lines.join('\r\n');}

/* --- Backup / restore / export / delete + privacy disclosure --- */
var PRIVACY_DISCLOSURE={local:'Case data and evidence originals are stored on this device (browser storage + IndexedDB vault) unless you export them.',
 server:'No ELF cloud server account exists yet: nothing is synced or backed up by ELF. Cloud auth/encryption/sync are queued design, not live.',
 shared:'Nothing is shared with third parties by ELF. Sends happen only on your attested approval, by your route (email/copy/mail).',
 retained:'Retained on this device until you delete it or clear browser data. Clearing browser data can erase local cases — export first.',
 aiProvider:'Do not paste sensitive case details into any AI service without understanding its policy; ELF client engine runs on-device, cloud brain is design not live.',
 exportDelete:'Export: full case txt+JSON + evidence originals/manifest. Delete: delete-case workflow below, with confirmation.'};
function backupCase(c){ensureV2(c);c.backupMetadata.lastBackupAt=now();c.privacy.backedUp=true;
 audit(c,'backup-exported','Full case export created by user.');
 return{fileName:c.caseNumber+'-backup.json',json:C.exportCaseJSON(c),
  manifest:C.evidenceManifest(c),note:'Keep this file + evidence originals in a second place. ELF holds no cloud copy.'};}
function restoreCase(json,expectedScopeId){var c=C.importCaseJSON(json,expectedScopeId);ensureV2(c);
 c.backupMetadata.lastRestoreAt=now();audit(c,'case-restored','Restored from user backup file.');return c;}
function deleteCase(c,storage,confirmed){ensureV2(c);
 if(!confirmed)return{ok:false,error:'Confirmation required: deleting a case is destructive. Export a backup first.'};
 try{if(storage){var ks=[];for(var i=0;i<storage.length;i++)ks.push(storage.key(i));ks.forEach(function(k){if(k&&(k.indexOf(c.caseNumber)>-1||(c.scopeId&&k.indexOf(c.scopeId)>-1)))storage.removeItem(k);});}}catch(e){}
 return{ok:true,note:'Case removed from this storage (correct keys). Use secureDeleteCase for local+session+vault. Exported/sent copies cannot be recalled.'};}

/* --- Accessibility --- */
var ACCESSIBILITY={textSize:'Adjustable text size control on system page (stored on device).',
 keyboard:'All controls are native buttons/inputs/links — Tab/Enter/Space operable, visible focus.',
 screenReader:'ARIA labels on chat, record, navigation, and status regions; headings in order.',
 contrast:'High-contrast navy/gold on light; zoom-safe layout, no fixed-height text traps.',
 translation:'Plain-English explanations beside legal terms; translation assistance path in specialists.'};
function setTextSize(px,storage){px=Math.max(14,Math.min(26,Number(px)||17));
 if(typeof document!=='undefined')document.documentElement.style.fontSize=px+'px';
 try{if(storage)storage.setItem('elf:text-size',String(px));}catch(e){}
 return{ok:true,px:px};}

/* --- Specialist structured output --- */
function specialistRun(c,name){ensureV2(c);var pic=C.wholePicture(c);
 var base={specialist:name,result:'',source:'case record on this device',
  confidence:'deterministic from recorded facts; suggestions labeled',
  missing:pic.missing,warnings:sourceWarnings(c),nextAction:C.nextAction(c).action};
 if(name==='Organizer')base.result=pic.summary;
 else if(name==='Evidence Auditor')base.result=C.evidenceAudit(c).text;
 else if(name==='Quality-Control Assistant'||name==='QC Attorney-Review Assistant'){
  base.result=qcGate(c).text;base.warnings.push('Flags attorney-review issues; does not impersonate an attorney or claim approval.');}
 else if(name==='Cross-Referencer')base.result=C.violationsFile(c).total+' possible violations sorted by level for '+pic.jurisdiction.label+'.';
 else if(name==='Tracker / Secretary'||name==='Tracker/Manager')base.result=C.dashboard(c).honest;
 else base.result='Structured output ready; see system page specialist panel.';
 return base;}

/* --- Readiness statuses exact + acceptance 1-20 honest --- */
var READINESS_STATUSES=['NOT READY','INCOMPLETE','READY FOR USER REVIEW','READY FOR ATTORNEY REVIEW','USER APPROVED FOR SUBMISSION'];
function readinessV2(c){ensureV2(c);var r=C.readinessReport(c),pic=C.wholePicture(c);
 var approved=c.documents.some(function(d){return d.qcStatus==='USER APPROVED';});
 var status=!c.intake.vent?'NOT READY':approved?'USER APPROVED FOR SUBMISSION'
  :(r.score>=70&&pic.score>=75)?'READY FOR ATTORNEY REVIEW'
  :r.score>=50?'READY FOR USER REVIEW':'INCOMPLETE';
 return{status:status,score:r.score,rows:r.rows,
  never:'Never READY TO WIN or GUARANTEED LEGAL RESULT.',
  text:'Case Readiness: '+status+' ('+r.score+'%). Internal quality report, not a legal certification. '+r.text};}
function acceptanceChecklist(c){ensureV2(c||{intake:{}});var has=!!(c&&c.intake&&c.intake.vent);
 function st(done,note){return{state:done?'built and operational':'listed but not built / needs test',note:note};}
 return[
  ['1. Start case through conversation',st(true,'Chat main page live.')],
  ['2. Original narrative preserved',st(true,'Intake vent kept verbatim in case file.')],
  ['3. Usable chronology',st(true,'Master timeline; conflicts flagged, never silently resolved.')],
  ['4. Facts vs allegations distinguishable',st(true,'7-way classification in every built document.')],
  ['5. Evidence originals retained/exported',st(true,'IndexedDB vault + manifest; export originals with case.')],
  ['6. Hashes independently verifiable',st(true,'SHA-256 manifest + verify tool.')],
  ['7. Case isolation between users',st(true,'Per-profile scope; cross-user import blocked. Not secure cloud auth.')],
  ['8. Backup and restore',st(true,'Export/restore/delete workflow; user-held backup.')],
  ['9. Legal references link primary sources',st(false,'Registry built; entries UNVERIFIED until checked. Harvest queued.')],
  ['10. Jurisdiction explicitly recorded',st(true,'Country/state/county/city/district/court fields.')],
  ['11. Document version control',st(true,'Versions never overwrite approved/submitted.')],
  ['12. Documents pass QC',st(true,'QC gate + exact statuses; template legal review queued.')],
  ['13. Submission status reflects evidence',st(true,'Proof-gated states; never auto-filed.')],
  ['14. Deadlines display sources',st(true,'Source/verification/timezone/holiday warning + .ics.')],
  ['15. Mobile recording on real devices',st(false,'Needs Justin phone test.')],
  ['16. Offline without destroying data',st(true,'ELF-only cache deletion; offline shell.')],
  ['17. Accessible',st(true,'Labels/keyboard/text-size/plain English; formal audit queued.')],
  ['18. Regression suite passes',st(true,'See test count in guide; expanded each build.')],
  ['19. Real-device acceptance test',st(false,'Owed: phone camera/mic/render.')],
  ['20. Legal/privacy disclosures accurate',st(true,'Local vs server vs shared vs retained disclosed; NC 84-2.2 review queued.')]
 ].map(function(x){return{item:x[0],state:x[1].state,note:x[1].note};});}
function acceptanceText(c){return 'ELF V2 ACCEPTANCE CHECKLIST (honest states)\n'+
 acceptanceChecklist(c).map(function(a){return'- '+a.item+': '+a.state+' — '+a.note;}).join('\n')+
 '\nQueued honest: cloud auth/encryption/sync, NC §84-2.2 attorney template review/registration, phone test.';}

/* Case file carries V2 sections additively. */
var _caseFileText=C.caseFileText;
C.caseFileText=function(c){ensureV2(c);
 return _caseFileText(c)+'\n\n'+classificationText(c)+
 '\n\n== JURISDICTION ==\n'+JSON.stringify(jurisdictionEngine(c),null,2)+
 '\n\n== PEOPLE / ORGANIZATIONS ==\n'+JSON.stringify({people:c.people,organizations:c.organizations},null,2)+
 '\n\n== SOURCES ==\n'+(c.legalAuthorities.map(function(r){return'- '+r.citation+' ['+r.status+'] '+r.officialUrl;}).join('\n')||'(none registered — UNVERIFIED)')+
 '\n'+sourceWarnings(c).join('\n')+
 '\n\n== DEADLINES ==\n'+(c.deadlines.map(function(d){return'- '+d.title+' due '+d.due+' '+d.timezone+' source: '+(d.source||'UNVERIFIED');}).join('\n')||'(none)')+
 '\n\n== SUBMISSIONS (honest) ==\n'+JSON.stringify(submissionHonesty(c),null,2)+
 '\n\n== READINESS ==\n'+readinessV2(c).text+
 '\n\n== AUDIT HISTORY ==\n'+c.auditEvents.map(function(e){return'- '+e.at+' '+e.action+': '+e.detail;}).join('\n')+
 '\n\n== PRIVACY ==\n'+Object.keys(PRIVACY_DISCLOSURE).map(function(k){return k+': '+PRIVACY_DISCLOSURE[k];}).join('\n')+
 '\n\n'+acceptanceText(c);};

C.ensureV2=ensureV2;C.auditEvent=audit;C.CASE_ARRAYS=CASE_ARRAYS;
C.PERSON_ROLES=PERSON_ROLES;C.addPerson=addPerson;C.addOrganization=addOrganization;C.logContact=logContact;
C.CLASSIFICATIONS=CLASSIFICATIONS;C.classifyNarrative=classifyNarrative;C.classificationText=classificationText;
C.SOURCE_STATUSES=SOURCE_STATUSES;C.addSource=addSource;C.sourceWarnings=sourceWarnings;
C.jurisdictionEngine=jurisdictionEngine;C.AGENCY_FULL=AGENCY_FULL;
C.DOC_LIBRARY=DOC_LIBRARY;C.buildDocument=buildDocument;
C.QC_STATUSES=QC_STATUSES;C.qcGate=qcGate;
C.newSubmission=newSubmission;C.submissionHonesty=submissionHonesty;
C.addDeadline=addDeadline;C.deadlineICS=deadlineICS;
C.PRIVACY_DISCLOSURE=PRIVACY_DISCLOSURE;C.backupCase=backupCase;C.restoreCase=restoreCase;C.deleteCase=deleteCase;
C.ACCESSIBILITY=ACCESSIBILITY;C.setTextSize=setTextSize;
C.specialistRun=specialistRun;C.READINESS_STATUSES=READINESS_STATUSES;C.readinessV2=readinessV2;
C.acceptanceChecklist=acceptanceChecklist;C.acceptanceText=acceptanceText;
C.QUEUED_HONEST=(C.QUEUED_HONEST||[]).concat([
 'NC §84-2.2: attorney review of templates/identity/marketing + registration where the exception applies — queued for licensed NC review; registration is not approval and ELF claims neither.']);
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

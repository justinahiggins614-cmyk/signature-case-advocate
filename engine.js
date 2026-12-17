/* ELF Access / Contact / Next-Action / Daily-Briefing engine —
   EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO; The Legal AIDS AI. By Anonymous of Peace.
   Free forever, no keys. General legal information / self-help organizing only:
   not legal advice or representation, no attorney-client relationship.
   Honesty rule: ELF never claims access it does not have. Every system is labeled
   works-client-side-now / Apex-cloud-backend-design / user-assisted, and every
   wall gets a legitimate path around it. Sends only on attested per-send consent. */
(function(global){
'use strict';var C=(typeof module!=='undefined'&&module.exports)?require('./tools.js'):global.CaseAdvocate;

/* ---------- 1. ACCESS MAP: any possible information / system, honestly labeled ---------- */
var ACCESS_LABELS={
 'client-side-now':'Works client-side now (in your browser, no account, no key)',
 'apex-cloud-design':'Apex-cloud backend design (labeled design — not built/deployed yet)',
 'user-assisted':'User-assisted (you open/file it; ELF prepares, tracks, and routes around walls)'};
var ACCESS_MAP=[
{id:'elf-law-databases',system:'ELF law databases (every level, USA + global, historical versions)',cat:'Law databases',label:'client-side-now',does:'Cross-reference pointers into the Signature law-database sets: federal civil rights, U.S. Code/CFR, state criminal/civil, police accountability, public records, bodycam, precedent/precedence, historical spine biblical to current.',wall:'Phased harvest: matrix mapped, Wave 1 built, further waves queued; a set may be pushed but awaiting Pages deploy.',pathAround:'ELF states the harvest state honestly and points you to the official source below for the version in force at your event date.',url:'https://justinahiggins614-cmyk.github.io/jah-databases/'},
{id:'official-law-sources',system:'Official law sources (U.S. Code, CFR, state statutes, court rules)',cat:'Law databases',label:'client-side-now',does:'ELF prepares the exact citation/search; you open the official government source in your browser and read the controlling text yourself.',wall:'Some official sites are slow, scanned PDFs, or search-hostile.',pathAround:'Use the ELF citation + Hierarchical Law place to search the official site, your state legislature site, or a law library / clerk copy; never rely on a summary alone.',url:'https://www.govinfo.gov/'},
{id:'precedent-research',system:'Precedent / case-law research (binding vs persuasive, both sides)',cat:'Law databases',label:'user-assisted',does:'ELF frames the precedent questions (binding vs persuasive, supremacy, stare decisis, overruled lineage, adverse precedent) and the search terms.',wall:'Full case-law databases are often paywalled or account-gated.',pathAround:'Free court-opinion sources (court websites, Google Scholar case law, CourtListener), law-library public terminals, and legal-aid/attorney evaluation for binding-authority calls.',url:'https://www.courtlistener.com/'},
{id:'public-records-foia',system:'Public records / FOIA requests',cat:'Public records / FOIA',label:'client-side-now',does:'ELF drafts the records request, preservation demand, and tracker from your case file today; you send it by email/mail/form and ELF logs the record number and follow-up ladder.',wall:'An agency portal may demand an account or a phone number you will not give.',pathAround:'Stop that form unsubmitted (stop rule) and send the same request by email or certified mail directly to the records custodian; optional permissions left blank stay your call.'},
{id:'bodycam-disclosure',system:'Body-camera / dash-camera disclosure & viewing',cat:'Public records / FOIA',label:'user-assisted',does:'ELF prepares the preservation demand, viewing request, disclosure form answers, and (where your state allows) the court petition for a copy.',wall:'Agency forms, viewing-only policies, redaction, or a court-petition requirement.',pathAround:'Mail or hand-deliver the signed form; if viewing is offered but you need a copy, use the state petition route (clerk filing, fee-waiver ask) and log every incident number.'},
{id:'court-records-search',system:'Court records search (dockets, case status, judgments)',cat:'Court / agency systems',label:'user-assisted',does:'ELF prepares the names, case numbers, date ranges, and questions to search; you run the search in the court portal or at the clerk counter.',wall:'Portal accounts, per-page fees (e.g. federal PACER), sealed/restricted records.',pathAround:'Clerk public terminal (often free), in-person or mail copy requests, fee-waiver forms where available, and legal-aid help; sealed records need a court order — ELF says so plainly.',url:'https://pacer.uscourts.gov/'},
{id:'ecourts-efiling',system:'eCourts / e-filing systems',cat:'Court / agency systems',label:'user-assisted',does:'ELF fills the packet/petition text so filing is copy, sign, submit; you are the filer of record.',wall:'Registration may demand a phone number, an account, or identity proofing you will not or cannot give online.',pathAround:'Do not invent a phone number. File on paper in person with the clerk or by mail where the court allows, ask the clerk about registration help and fee waivers, and keep the stamped copy as your confirmation.'},
{id:'agency-complaint-portals',system:'Agency complaint / internal-affairs portals',cat:'Court / agency systems',label:'user-assisted',does:'ELF drafts the fitted complaint packet and cover; you submit through the official channel and ELF tracks the complaint number.',wall:'Portal accounts, required phone fields, character limits that clip evidence.',pathAround:'Email or mail the full packet to internal affairs / professional standards instead, note the portal wall in your cover, and ask for the complaint number and reviewing office in writing.'},
{id:'agency-case-status',system:'Agency case-status / reply systems',cat:'Court / agency systems',label:'user-assisted',does:'ELF tracks every record number, reply, and follow-up date (2/5/10 business days) in your ledger.',wall:'Status portals behind accounts, or an office that simply does not answer.',pathAround:'Written status request citing your record number, then the escalation ladder: supervisor, oversight board, elected officials, public-records request for the file itself.'},
{id:'directories',system:'Directories (legal aid, bar referral, oversight offices, elected officials)',cat:'Directories',label:'client-side-now',does:'Built-in legal-aid directory plus contact-directory search/add over your matched avenues; ELF never invents an office or address.',wall:'A directory entry can go stale; ELF does not verify live office details client-side.',pathAround:'Confirm the office on its official government/organization site before sending; add the verified contact to your directory and ELF reuses it in waves.',url:'https://www.lawhelp.org/'},
{id:'network-tools',system:"'Merica-L network tools (hub, databases, calculators, Dictionary/Wiki/AI Phone Book)",cat:'Network tools',label:'client-side-now',does:'Plain-text links to the network organs ELF uses as working tools, with honest merged-vs-served counts.',wall:'A pushed set may not be serving yet (Pages deploy lag).',pathAround:'ELF labels pushed vs live; use the hub link and the official-source path while a set deploys.',url:'https://justinahiggins614-cmyk.github.io/jah-databases/'},
{id:'web-research-paths',system:'Web research paths (searches ELF prepares for you)',cat:'Web research',label:'client-side-now',does:'ELF builds exact search strings (statute, office, form, record type) from your case so one tap searches the public web.',wall:'ELF in your browser does not browse the live web for you or read pages behind logins.',pathAround:'Open the prepared search yourself, prefer official .gov / court / agency sources, and paste or inform ELF of what you find — it files it into your case.'},
{id:'live-web-research',system:'Live web research agent (ELF fetching/verifying pages itself)',cat:'Web research',label:'apex-cloud-design',does:'Design: the Apex/Worker cloud backend fetches public pages, verifies office details and form requirements, and files research cards automatically.',wall:'Not deployed; no backend is running for this site today.',pathAround:'Today: prepared searches + user-assisted verification above. ELF labels this design, never established fact.'},
{id:'backend-email',system:'Backend email sending + account sync (Continue with Google)',cat:'Court / agency systems',label:'apex-cloud-design',does:'Design: passwordless sign-in, cloud case sync, and server-side sending on your attested per-send consent, one encrypted backend secret, users never enter keys.',wall:'Not deployed; this page collects no password and holds no key.',pathAround:'Today: local attested profile + exportable case file, and sends via your own email app (mailto) or copy-paste into official forms/mail — consent-gated either way.'},
{id:'daily-notifications',system:'Daily email / push case updates',cat:'Web research',label:'apex-cloud-design',does:'Design: the backend sends your daily briefing by email/notification inside the daytime window you set.',wall:'Not deployed; a static page cannot email you.',pathAround:'Today: the daily briefing generates in-site from your case file, copyable as text, with a .ics calendar reminder for your chosen window.'},
{id:'restricted-databases',system:'Restricted / subscription databases (sealed, expunged, non-public records)',cat:'Law databases',label:'user-assisted',does:'ELF tells you plainly when a record class is not public and which lawful route (court order, your own record request, counsel) applies.',wall:'Sealed/expunged/non-public records are closed to the public by law.',pathAround:'Request your own records through the official channel, seek a court order where the law allows, or use legal aid — ELF never helps obtain records unlawfully.'}];
function accessMap(){var counts={};ACCESS_MAP.forEach(function(e){counts[e.label]=(counts[e.label]||0)+1;});
 return{entries:ACCESS_MAP,labels:ACCESS_LABELS,counts:counts,
  honesty:'ELF never claims access it does not have. Every system above is labeled works-client-side-now, Apex-cloud-backend-design, or user-assisted — and every wall has a legitimate path around it. If a form demands what you will not give (for example a phone number), stop that form unsubmitted and take the path around.'};}
function accessForNeed(query){var q=String(query||'').toLowerCase();
 return ACCESS_MAP.filter(function(e){return !q||(e.system+' '+e.cat+' '+e.does+' '+e.wall).toLowerCase().indexOf(q)>-1;});}

/* ---------- 2. CONTACT ENGINE: anyone legitimate, consent-gated ---------- */
var CONTACT_CATEGORIES=['authorities','oversight','organizations','press','legal-aid','witnesses'];
function categoryOf(avenue){var cat=String(avenue.cat||'').toLowerCase();
 if(avenue.id==='press')return 'press';
 if(/legal aid|civil rights orgs|referral/.test(cat)||avenue.id==='aclu-legalaid')return 'legal-aid';
 if(/oversight|review|global/.test(cat))return 'oversight';
 if(/org/.test(cat))return 'organizations';
 return 'authorities';}
function ensureContacts(c){c.contacts=c.contacts||[];c.closedAvenues=c.closedAvenues||[];c.updates=c.updates||[];c.replies=c.replies||[];c.ledger=c.ledger||[];c.schedule=c.schedule||[];return c;}
function contactDirectory(c){ensureContacts(c);
 var matched={};C.crossReference(c.intake).forEach(function(r){matched[r.avenue.id]=r;});
 var dir=C.AVENUES.map(function(a){return{id:'avenue:'+a.id,avenueId:a.id,name:a.name,category:categoryOf(a),wave:a.wave,route:a.route,does:a.does,needs:a.needs,limits:a.limits,matched:!!matched[a.id],closed:c.closedAvenues.indexOf(a.id)>-1,source:'ELF avenue directory (legitimate channels only)'};});
 (C.LEGAL_AID_DIRECTORY||[]).forEach(function(x,i){dir.push({id:'legalaid:'+i,name:x.name,category:'legal-aid',wave:2,route:x.url,does:x.does,needs:'Your state + issue type.',limits:'Intake is the organization\u2019s decision.',matched:false,closed:false,source:'Legal-aid directory'});});
 c.contacts.forEach(function(x){dir.push(x);});
 return dir;}
function searchContacts(c,query,category){var q=String(query||'').toLowerCase();
 return contactDirectory(c).filter(function(x){
  return (!category||x.category===category)&&(!q||(x.name+' '+x.category+' '+(x.does||'')+' '+(x.route||'')).toLowerCase().indexOf(q)>-1);});}
function addContact(c,contact){ensureContacts(c);contact=contact||{};
 if(!contact.name)return{ok:false,error:'Contact needs a name/office.'};
 if(CONTACT_CATEGORIES.indexOf(contact.category)<0)return{ok:false,error:'Category must be one of: '+CONTACT_CATEGORIES.join(', ')+'.'};
 if(contact.category==='witnesses'&&!contact.userApproved)return{ok:false,error:'Witness contacts are user-approved only: confirm this witness agreed to be contacted before adding.'};
 if(contact.category==='press'&&!contact.userApproved)return{ok:false,error:'Press contact is your choice only: confirm you want press contacted before adding.'};
 var entry={id:'user:'+(c.contacts.length+1)+':'+String(contact.name).toLowerCase().replace(/[^a-z0-9]+/g,'-'),
  name:contact.name,category:contact.category,wave:contact.wave||2,route:contact.route||'email / mail',
  address:contact.address||'',does:contact.does||'User-added legitimate contact.',needs:contact.needs||'Fitted cover + packet.',
  limits:'Legitimate channels only; sends only on your attested per-send consent.',
  userApproved:!!contact.userApproved,matched:true,closed:false,source:'Added by you'};
 c.contacts.push(entry);return{ok:true,contact:entry};}
function fittedCover(c,contact){var i=c.intake||{};
 return ['To: '+contact.name+' ('+contact.category+', Wave '+(contact.wave||2)+', route: '+contact.route+')',
 'From: '+(i.name||'[your legal name]')+(i.email?' <'+i.email+'>':'')+(i.emailOnly?' — email-only contact, please reply by email':''),
 'Re: '+(c.caseNumber||'')+' — '+(contact.avenueId?'request for review / action within your office\u2019s authority':'case contact'),
 '',
 'Dear '+contact.name+':',
 'I am the filer of record in my own behalf. '+(contact.does||''),
 'What I am asking your office to do is stated in the packet below, framed as matters for your office to evaluate, not as already proven. Please confirm receipt, your record/complaint number, the reviewing office, and your timeline'+(i.emailOnly?', by email':'' )+'.',
 'Prepared with The Legal AIDS AI of EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO (pre-law organizing/advocacy; not a law firm, not lawyers; not legal advice or representation, no attorney-client relationship). I decide, sign, and file in my own behalf.'].join('\n');}
function prepareContact(c,contactId){ensureContacts(c);
 var contact=contactDirectory(c).filter(function(x){return x.id===contactId||x.avenueId===contactId||x.name===contactId;})[0];
 if(!contact)return{ok:false,error:'Contact not found in directory: '+contactId};
 if(contact.closed)return{ok:false,error:contact.name+' is marked closed in your case — ELF reroutes to the next avenue instead of re-sending into a closed door.',closed:true};
 if((contact.category==='witnesses'||contact.category==='press')&&!contact.userApproved)
  return{ok:false,error:(contact.category==='witnesses'?'Witness':'Press')+' contact is user-approved only — approve this contact first.',needsUserApproval:true};
 var body=fittedCover(c,contact)+'\n\n'+C.buildPacket(c,contact.name);
 return{ok:true,contact:contact,recipient:contact.address||contact.name,
  subject:'Formal packet '+(c.caseNumber||'')+' — '+contact.name,body:body,
  gate:'Nothing sends until you approve this exact recipient, subject, and body with your attestation. That approval writes the consent log + audit trail.'};}
function approveContactSend(c,user,prepared,approval,nowISO){ensureContacts(c);
 if(!prepared||!prepared.ok)return{ok:false,error:'Prepare the exact contact first.'};
 approval=approval||{};
 if((prepared.contact.category==='witnesses'||prepared.contact.category==='press')&&!prepared.contact.userApproved)
  return{ok:false,error:'User approval required before contacting '+(prepared.contact.category==='witnesses'?'a witness':'press')+'.'};
 var r=C.approveSend(c,user,{recipient:approval.recipient||prepared.recipient,
  subject:approval.subject||prepared.subject,body:approval.body||prepared.body,
  approved:!!approval.approved,route:approval.route||prepared.contact.route},nowISO);
 if(r.ok){c.ledger.push({recipient:prepared.contact.name,avenueId:prepared.contact.avenueId||'',state:'approved',
   date:(nowISO||new Date().toISOString()).slice(0,10),recordNumber:'',notes:'Consent-gated contact approved ('+prepared.contact.category+', Wave '+(prepared.contact.wave||2)+'); send via '+prepared.contact.route+' — never marked sent until you confirm.'});}
 return r;}
function contactWaves(c){var dir=contactDirectory(c).filter(function(x){return x.matched&&!x.closed;});
 return[1,2,3].map(function(w){return{wave:w,contacts:dir.filter(function(x){return (x.wave||2)===w;})};});}

/* ---------- 3. NEXT-BEST-ACTION: ELF always knows what to do ---------- */
function nextBestAction(c,nowISO){ensureContacts(c);var now=nowISO?new Date(nowISO):new Date();
 var today=now.toISOString().slice(0,10);
 var sched=(C.buildSchedule?C.buildSchedule(c,nowISO):[]).slice();
 var overdue=sched.filter(function(s){return s.date&&s.date<today;});
 var soon=sched.filter(function(s){return s.date&&s.date>=today&&s.date<=new Date(now.getTime()+7*86400000).toISOString().slice(0,10);});
 var drafted=c.ledger.filter(function(r){return r.state==='drafted';});
 var sent=c.ledger.filter(function(r){return r.state==='sent'||r.state==='approved';});
 var path=C.solutionPath(c);
 var alternatives=path.next.slice(1).map(function(n){return n.name;});
 function draftFor(avenueId){var p=prepareContact(c,avenueId);return p.ok?{recipient:p.recipient,subject:p.subject,body:p.body}:null;}
 if(!c.intake||!String(c.intake.vent||'').trim())
  return{action:'Vent what happened to ELF (messy is OK) — ELF organizes it into your case, avenues, and waves.',why:'No case facts yet; venting is step one of the journey.',avenueId:null,draft:null,alternatives:alternatives,path:path};
 if(overdue.length)
  return{action:overdue[0].action,why:'Overdue since '+overdue[0].date+' — deadlines first, always.',due:overdue[0].date,avenueId:null,draft:path.next[0]?draftFor(path.next[0].id):null,alternatives:alternatives,path:path};
 if(drafted.length)
  return{action:'Approve or edit the drafted filing to '+drafted[0].recipient+' (exact recipient/subject/body, your attested yes).',why:'A drafted filing moves nothing until you approve the exact send.',avenueId:drafted[0].avenueId||null,draft:drafted[0].avenueId?draftFor(drafted[0].avenueId):null,alternatives:alternatives,path:path};
 if(soon.length)
  return{action:soon[0].action,why:'Due '+soon[0].date+' (within 7 days).',due:soon[0].date,avenueId:null,draft:path.next[0]?draftFor(path.next[0].id):null,alternatives:alternatives,path:path};
 if(path.next.length){var n=path.next[0];
  return{action:'Send the Wave '+n.wave+' packet to '+n.name+' via '+n.route+' — fitted cover + packet draft is ready for your approval.',why:(c.closedAvenues.length?'An avenue closed, so ELF rerouted: ':'')+'Highest-priority open avenue; solution path is never empty.',avenueId:n.id,draft:draftFor(n.id),alternatives:alternatives,path:path};}
 if(sent.length)
  return{action:'Follow up in writing with '+sent[0].recipient+' citing your record number; log the exact reply wording when it lands.',why:'Filings are out; the follow-up ladder (2/5/10 business days) keeps them moving.',avenueId:null,draft:null,alternatives:alternatives,path:path};
 return{action:'Add one more fact or piece of evidence (inform ELF anytime), or ask ELF to widen the wave to oversight, press (your choice), congressional casework, and global/human-rights bodies.',why:'ELF always has a next step — the path map rebuilds from the full directory, never "nothing can be done."',avenueId:null,draft:null,alternatives:alternatives,path:path};}

/* ---------- 4. DAILY CASE UPDATES ---------- */
var DEFAULT_DAILY_WINDOW={startHour:9,endHour:18,label:'daytime (9 AM – 6 PM your time)'};
function setDailyWindow(c,startHour,endHour){ensureContacts(c);
 startHour=Number(startHour);endHour=Number(endHour);
 if(!(startHour>=0&&startHour<=23&&endHour>startHour&&endHour<=24))
  return{ok:false,error:'Daily window needs a start hour 0-23 and a later end hour (default daytime 9-18).'};
 c.dailyWindow={startHour:startHour,endHour:endHour,label:startHour+':00 – '+endHour+':00 your time'};
 return{ok:true,window:c.dailyWindow};}
function dailyBriefing(c,nowISO,opts){ensureContacts(c);opts=opts||{};
 var now=nowISO?new Date(nowISO):new Date(),today=now.toISOString().slice(0,10);
 var since=opts.since||new Date(now.getTime()-86400000).toISOString();
 var changed=c.updates.filter(function(u){return String(u.timestamp||'')>=since;});
 var replies=c.replies.filter(function(r){return String(r.date||'')>=since.slice(0,10);});
 var sched=C.buildSchedule(c,nowISO);
 var deadlines=sched.filter(function(s){return s.date&&s.date<=new Date(now.getTime()+14*86400000).toISOString().slice(0,10);});
 var home=C.secretaryHome(c,nowISO),next=nextBestAction(c,nowISO);
 var win=c.dailyWindow||DEFAULT_DAILY_WINDOW;
 var lines=['DAILY CASE UPDATE — '+(c.caseNumber||'')+' — '+today,
  'EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO; The Legal AIDS AI (ELF). General legal information / self-help organizing only — not legal advice or representation, no attorney-client relationship. No guaranteed outcomes.',
  '','WHERE IT STANDS: '+home.stands,
  '','WHAT CHANGED (since '+since.slice(0,10)+'): '+(changed.length?changed.map(function(u){return '- '+String(u.timestamp).slice(0,10)+' '+u.text;}).join('\n'):'- Nothing new logged. Inform ELF of any reply, record number, refusal, evidence, or date and it files it.'),
  '','REPLIES: '+(replies.length?replies.map(function(r){return '- '+r.date+' '+(r.from||'')+': '+r.text;}).join('\n'):'- No new replies logged.'),
  '','DEADLINES / NEXT DATES: '+(deadlines.length?deadlines.map(function(s){return '- '+s.date+' — '+s.action;}).join('\n'):'- None in the next 14 days.'),
  '','NEXT BEST ACTION: '+next.action+' ('+next.why+')',
  '','OWED BY YOU: '+(home.owedByUser.join(' | ')||'nothing right now'),
  'OWED BY AUTHORITIES: '+(home.owedByAuthorities.join(' | ')||'nothing right now'),
  '','Delivery window: '+win.label+'. In-site briefing works now; email/notification delivery is Apex-cloud backend design (labeled design, not deployed) — copy this text or use the .ics reminder today.'];
 return{date:today,caseNumber:c.caseNumber,changed:changed,replies:replies,deadlines:deadlines,
  nextAction:next,owedByUser:home.owedByUser,owedByAuthorities:home.owedByAuthorities,stands:home.stands,
  window:win,delivery:{inSite:'works client-side now',emailNotification:'Apex-cloud backend design (labeled design — not deployed)'},
  text:lines.join('\n'),
  ics:C.generateICS([{date:today,title:'ELF daily case update '+(c.caseNumber||'')+' — window '+win.label+': '+next.action}])};}

/* Bot + inform wiring: next action always visible, daily/access/contact intents. */
var _botReply=C.botReply,_informUpdate=C.informUpdate;
C.botReply=function(msg,c,user,pendingOffer){var m=String(msg||'').toLowerCase();
 if(c&&c.intake&&/daily (update|briefing)|briefing|update me daily/.test(m)){var d=dailyBriefing(c);
  return{text:d.text,briefing:d};}
 if(/access|ecourts|e-?filing|portal|foia|public records system|database access|wall/.test(m)&&/how|what|can|access|\?/.test(m)){
  var hits=accessForNeed(/ecourts|e-?filing/.test(m)?'ecourts':/foia|public records/.test(m)?'public records':/portal/.test(m)?'portal':'');
  var e=hits[0]||ACCESS_MAP[0];
  return{text:'Access map — '+e.system+' ['+ACCESS_LABELS[e.label]+']. '+e.does+' Wall: '+e.wall+' Path around: '+e.pathAround+' ELF never claims access it does not have; every wall gets a path around.',access:e};}
 if(c&&c.intake&&/who.*contact|contact.*(who|anyone)|get.*rolling/.test(m)){
  var waves=contactWaves(c);
  return{text:'Contact engine ready — legitimate channels only, consent-gated sends. '+waves.map(function(w){return 'Wave '+w.wave+': '+w.contacts.map(function(x){return x.name;}).join('; ');}).join(' | ')+'. Witnesses and press are contacted only with your approval. Next best action: '+nextBestAction(c).action,contactWaves:waves};}
 var r=_botReply(msg,c,user,pendingOffer);
 if(c&&c.intake&&(r.home||r.update)){var n=nextBestAction(c);r.nextAction=n;r.text+=' Next best action: '+n.action;}
 return r;};
C.informUpdate=function(c,text,nowISO){var r=_informUpdate(c,text,nowISO);
 var n=nextBestAction(c,nowISO);r.nextAction=n;
 r.text+=' Next best action: '+n.action+(n.draft?' A fitted draft for it is ready for your approval.':'');
 return r;};

C.ACCESS_LABELS=ACCESS_LABELS;C.ACCESS_MAP=ACCESS_MAP;C.accessMap=accessMap;C.accessForNeed=accessForNeed;
C.CONTACT_CATEGORIES=CONTACT_CATEGORIES;C.contactDirectory=contactDirectory;C.searchContacts=searchContacts;
C.addContact=addContact;C.prepareContact=prepareContact;C.approveContactSend=approveContactSend;C.contactWaves=contactWaves;
C.nextBestAction=nextBestAction;C.dailyBriefing=dailyBriefing;C.setDailyWindow=setDailyWindow;C.DEFAULT_DAILY_WINDOW=DEFAULT_DAILY_WINDOW;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

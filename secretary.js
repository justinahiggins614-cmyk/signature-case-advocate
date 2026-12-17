/* Running Secretary + conversational bot. Extends CaseAdvocate core.
   Client-side bot works now; Apex/Worker + Signature Llama = cloud brain when deployed (design). */
(function(global){
'use strict';var C=(typeof module!=='undefined'&&module.exports)?require('./app.js'):global.CaseAdvocate;
var TYPOS={organze:'organize',organzied:'organized',scredual:'schedule',screduals:'schedules',exicute:'execute',exicutes:'executes',soluti9n:'solution',recieve:'receive',recieved:'received',bodcam:'bodycam',bodycamra:'bodycam',offiser:'officer',polise:'police',complait:'complaint',evidense:'evidence',reccord:'record',apointment:'appointment',vewing:'viewing',denide:'denied',refuzed:'refused',statis:'status',wats:'what',nex:'next',sendit:'send it',lawer:'lawyer',tresppass:'trespass',harras:'harass'};
function normalize(s){return String(s||'').toLowerCase().split(/\b/).map(function(w){return TYPOS[w]||w;}).join('');}
var LAW_DB={
 'internal-affairs':['police-accountability-law','Police accountability law'],
 'preservation':['public-records-law','Public records & preservation law'],
 'state-criminal':['state-criminal-law','State criminal law'],
 'magistrate':['state-criminal-law','State criminal law / magistrate process'],
 'state-civil':['state-civil-law','State civil law'],
 'federal-criminal-cr':['federal-civil-rights-law','Federal civil-rights law (incl. 18 U.S.C. § 242)'],
 'federal-civil-1983':['federal-civil-rights-law','Federal civil-rights law (incl. 42 U.S.C. § 1983)'],
 'fbi-tip':['federal-civil-rights-law','Federal civil-rights law'],
 'certification':['police-accountability-law','Police accountability / certification law'],
 'public-records':['public-records-law','Public records law'],
 'bodycam':['bodycam-records-law','Body-camera / custodial recording law'],
 'mayor-council':['local-ordinances-law','Local ordinances & municipal oversight law'],
 'community-review':['police-accountability-law','Police accountability / civilian review law'],
 'state-ag':['state-civil-law','State civil / AG oversight law'],
 'aclu-legalaid':['federal-civil-rights-law','Civil-rights law'],
 'press':['federal-civil-rights-law','Civil-rights law'],
 'congressional':['usc-cfr-law','U.S. Code / CFR'],
 'global-human':['international-human-rights-law','International human-rights law & treaties']};
function lawPointer(avenueId){var x=LAW_DB[avenueId]||['law-matrix','Law matrix'];return{slug:x[0],label:x[1],url:'https://justinahiggins614-cmyk.github.io/jah-databases/databases/'+x[0]+'/',note:'Law databases include historical versions with effective dates, status, and lineage — check the version in force at your event date. Phased harvest: matrix mapped, Wave 1 built, further waves queued; never claimed complete.'};}
function precedentNote(id){return 'Precedent + precedence weighed, not statute text alone: binding vs persuasive authority, supremacy hierarchy (constitution > statute > regulation > ordinance), stare decisis, overruled/abrogated lineage, and both-sides precedent (helpful and adverse) from the precedent databases (phased harvest, honestly noted). Check the law/precedent version in force at your event date.';}
function ensure(c){c.closedAvenues=c.closedAvenues||[];c.schedule=c.schedule||[];c.updates=c.updates||[];c.replies=c.replies||[];c.ledger=c.ledger||[];c.evidence=c.evidence||[];return c;}
function solutionPath(c){ensure(c);var m=C.crossReference(c.intake),closed=c.closedAvenues;
 var open=m.filter(function(r){return closed.indexOf(r.avenue.id)<0;});
 var shut=m.filter(function(r){return closed.indexOf(r.avenue.id)>-1;});
 var next=open.slice(0,3).map(function(r){return{id:r.avenue.id,name:r.avenue.name,wave:r.avenue.wave,route:r.avenue.route};});
 if(!next.length){next=C.AVENUES.filter(function(a){return['global-human','congressional','press','state-civil'].indexOf(a.id)>-1&&closed.indexOf(a.id)<0;}).map(function(a){return{id:a.id,name:a.name,wave:a.wave,route:a.route};});}
 return{open:open.map(function(r){return r.avenue.id;}),closed:shut.map(function(r){return r.avenue.id;}),next:next,
  message:next.length?('There is always a path. Next best avenue'+(next.length>1?'s':'')+': '+next.map(function(n){return n.name;}).join('; ')+'.'):'Path map is being rebuilt from the full directory — never "nothing can be done."'};}
function buildSchedule(c,nowISO){ensure(c);var out=[],now=nowISO?new Date(nowISO):new Date();
 if(c.intake.eventDate){var ev=new Date(c.intake.eventDate);if(!isNaN(ev)){var p=new Date(ev);p.setDate(p.getDate()+30);out.push({date:p.toISOString().slice(0,10),kind:'preservation-window',action:'911/dispatch audio and video retention warning: confirm preservation in writing before ~30 days after the event (windows vary — earlier is safer).',urgent:p<now});}}
 c.ledger.filter(function(r){return r.state==='sent'||r.state==='approved';}).forEach(function(r){C.followUpLadder(r.date||now.toISOString()).forEach(function(f){if(f.date)out.push({date:f.date,kind:'follow-up',action:f.action+' ('+r.recipient+', '+f.after+')'});});});
 c.schedule.forEach(function(s){out.push(s);});
 return out.sort(function(a,b){return String(a.date).localeCompare(String(b.date));});}
function researchCards(c){return C.crossReference(c.intake).slice(0,6).map(function(r){var a=r.avenue;return{avenue:a.name,channel:a.route,does:a.does,needs:a.needs,limits:a.limits,law:lawPointer(a.id),precedent:precedentNote(a.id)};});}
function secretaryHome(c,nowISO){ensure(c);var path=solutionPath(c),sched=buildSchedule(c,nowISO),m=C.crossReference(c.intake);
 var owedUser=C.gatingQuestions(m).slice(0,5);
 if(!c.signature||!c.signature.typedName)owedUser.push('Add your typed legal-name signature + date before signing/filing.');
 c.ledger.filter(function(r){return r.state==='drafted';}).forEach(function(r){owedUser.push('Approve or edit drafted filing: '+r.recipient);});
 var owedAuth=c.ledger.filter(function(r){return r.state==='sent'||r.state==='approved';}).map(function(r){return 'Reply / record number owed by '+r.recipient+' ('+r.state+(r.recordNumber?', record '+r.recordNumber:'')+')';});
 if(!owedAuth.length)owedAuth.push('Nothing sent yet — Wave 1 complaint + preservation are the first sends, on your yes.');
 return{caseNumber:c.caseNumber,stands:c.ledger.length?c.ledger.map(function(r){return r.recipient+': '+r.state+(r.recordNumber?' ['+r.recordNumber+']':'');}).join('; '):'Intake organized; no filings sent yet.',
  owedByUser:owedUser,owedByAuthorities:owedAuth,nextScheduled:sched[0]||null,schedule:sched,path:path,
  records:c.ledger.filter(function(r){return r.recordNumber;}).map(function(r){return{recipient:r.recipient,recordNumber:r.recordNumber};}),
  replies:c.replies};}
function informUpdate(c,text,nowISO){ensure(c);var raw=String(text||''),m=normalize(raw),filed=[],ts=nowISO||new Date().toISOString();
 c.updates.push({timestamp:ts,text:raw});filed.push('update logged to case file');
 var rec=raw.match(/\b(?:record|complaint|case|request|incident)\s*(?:number|no\.?|#)?\s*[:#]?\s*([A-Z]{2,}[- ]?\d[\w-]*|\d{4,}[\w-]*)/i)||raw.match(/\b(PRR-\d{4,}-\d{4}|\d{8}-\d{4}-\d{2})\b/);
 if(rec){var num=rec[1];var target=c.ledger.filter(function(r){return !r.recordNumber;})[0];
  if(target){target.recordNumber=num;filed.push('record number '+num+' filed on '+target.recipient);}
  else{c.ledger.push({recipient:'Office (from update)',state:'replied',date:ts.slice(0,10),recordNumber:num,notes:raw});filed.push('record number '+num+' filed');}}
 if(/reply|replied|responded|letter back|email back|heard back/.test(m)){c.replies.push({date:ts.slice(0,10),from:'(from your update)',text:raw});filed.push('reply logged');
  var sent=c.ledger.filter(function(r){return r.state==='sent'||r.state==='approved';})[0];if(sent&&C.canTransition(sent.state,'replied')){sent.state='replied';filed.push('ledger: '+sent.recipient+' -> replied');}}
 if(/screenshot|photo|video|bodycam|recording|new evidence|document/.test(m)&&/new|got|have|found|added|evidence|screenshot/.test(m)){c.evidence.push({type:/video|bodycam|recording/.test(m)?'video':'photo',date:ts.slice(0,10),description:raw,fileName:''});filed.push('evidence item added (exhibits re-ordered)');}
 if(/appointment|viewing|hearing|court date|meeting/.test(m)){var d=raw.match(/\b\d{4}-\d{2}-\d{2}\b/)||raw.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:,?\s*\d{4})?/i);
  c.schedule.push({date:d?d[0]:ts.slice(0,10),kind:'appointment',action:raw});filed.push('schedule entry added');}
 if(/closed|denied|refused|declined|rejected|no action|won't|wont/.test(m)){
  C.AVENUES.forEach(function(a){var keys=a.name.toLowerCase().split(/[^a-z]+/).filter(function(w){return w.length>4;});
   var hit=keys.some(function(k){return m.indexOf(k)>-1;})||(a.id==='federal-criminal-cr'&&/federal|doj|civil rights/.test(m))||(a.id==='internal-affairs'&&/internal affairs|\bia\b/.test(m));
   if(hit&&c.closedAvenues.indexOf(a.id)<0){c.closedAvenues.push(a.id);filed.push('avenue closed: '+a.name);}});}
 var home=secretaryHome(c,ts);
 return{filed:filed,path:home.path,next:home.nextScheduled,home:home,
  text:'Filed it. '+filed.join('; ')+'. '+home.path.message+(home.nextScheduled?' Next scheduled: '+home.nextScheduled.date+' — '+home.nextScheduled.action:'')+' I re-ran the cross-reference and wave logic behind the chat; sends still happen only on your attested yes.'};}
function botReply(msg,c,user,pendingOffer){
 var raw=String(msg||''),m=normalize(raw);
 if(pendingOffer&&/^\s*(yes|yeah|yep|ok|okay|do it|build|go)\b/.test(m))return{text:'Done — package built under this chat: timeline, complaint points, exhibits, cross-references, waves, packet draft, secretary home. Nothing sent; sending needs your attested yes on the exact text.',build:true};
 if(/\b(status|what'?s next|what next|where.*stand|update me|schedule)\b/.test(m)&&c&&c.intake){var h=secretaryHome(c);return{text:'Here is where '+h.caseNumber+' stands: '+h.stands+' Owed by you: '+(h.owedByUser[0]||'nothing right now')+'. Owed by authorities: '+h.owedByAuthorities[0]+'. '+(h.nextScheduled?'Next scheduled: '+h.nextScheduled.date+' — '+h.nextScheduled.action+'. ':'')+h.path.message,home:h};}
 if(/\bsend it\b|\bsend\b.*\b(packet|complaint|email)\b/.test(m)){if(!C.attested(user))return{text:'I will prepare the exact recipient, subject, and body — but sending in your name needs sign-in for legal purposes with your attestation that you are the filer of record. Sign in at the top, then say "send it" again and I will show the exact text for your yes.',needsAttestation:true};
  var pkt=c?C.buildPacket(c,'Recipient office'):'';return{text:'Here is the consent gate: exact recipient, subject, and body are prepared in the Packet tab for your approval. Nothing sends until you check approval there — that writes the consent log + audit trail to your case file.',consentGate:true,packet:pkt};}
 if(/reply|record number|closed|denied|refused|appointment|viewing|new evidence|screenshot/.test(m)&&c&&c.intake&&c.intake.vent){var u=informUpdate(c,raw);return{text:u.text,update:u};}
 var subj=C.AVENUES.filter(function(a){return a.applies.some(function(k){return m.indexOf(k)>-1;})&&/what|how|who|where|explain|\?/.test(m);})[0];
 if(subj&&raw.length<140){var law=lawPointer(subj.id);return{text:subj.name+': '+subj.does+' Route: '+subj.route+'. It needs: '+subj.needs+' Honest limits: '+subj.limits+' '+precedentNote(subj.id)+' Law database: '+law.label+' — '+law.url+' ('+law.note+')',avenue:subj.id,law:law};}
 if(raw.length>=60){if(c&&c.intake){c.intake.vent=(c.intake.vent?c.intake.vent+' ':'')+raw;c.complaints=C.complaintPoints(c.intake);}
  var cn=c?C.caseNumber(c.intake):'';var matches=c?C.crossReference(c.intake):[];
  return{text:'I hear you — I filed that into your case'+(cn?' '+cn:'')+' and organized behind the chat. I see '+matches.length+' legitimate avenues that may apply'+(matches[0]?', starting with '+matches[0].avenue.name:'')+'. Want me to build the full package (timeline, exhibits, waves, packet, secretary home) under this chat?',offer:true,caseNumber:cn};}
 return{text:'Talk to me like a person — vent what happened, inform me of any update as you get it (a reply, a record number, a refusal, new evidence, a date), or ask "what\'s next?" I track records, schedules, and the solution path continuously, and I only send or sign on your attested yes.'};}
C.normalize=normalize;C.lawPointer=lawPointer;C.LAW_DB=LAW_DB;C.solutionPath=solutionPath;C.buildSchedule=buildSchedule;C.researchCards=researchCards;C.secretaryHome=secretaryHome;C.informUpdate=informUpdate;C.botReply=botReply;C.precedentNote=precedentNote;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

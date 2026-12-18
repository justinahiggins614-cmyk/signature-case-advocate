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
var POLICE_LAW=[
{id:'powers-limits',name:'Police powers & limits (authority, jurisdiction, color of law)',keys:['officer','police','authority','jurisdiction'],avenues:['internal-affairs','federal-criminal-cr']},
{id:'use-of-force',name:'Use of force (reasonableness, Graham factors, policy vs constitution)',keys:['force','hit','struck','tased','weapon','injured'],avenues:['internal-affairs','federal-criminal-cr','federal-civil-1983']},
{id:'arrest-search-seizure',name:'Arrest / search / seizure (4th Amendment, warrants, probable cause)',keys:['arrest','search','seizure','entered','warrant','detained'],avenues:['federal-civil-1983','federal-criminal-cr','state-civil']},
{id:'trespass-enforcement',name:'Trespass enforcement & property-owner rights (notice, refusal to leave, duty to assess)',keys:['trespass','would not leave','not welcome','visitor','my own house','my own home'],avenues:['state-criminal','magistrate','internal-affairs']},
{id:'badge-id',name:'Badge / identification duties (name, badge number, agency policy)',keys:['badge','refused to identify','no name'],avenues:['internal-affairs','certification','mayor-council']},
{id:'bodycam-duty',name:'Bodycam duties (activation, retention, disclosure vs release)',keys:['bodycam','body camera','footage','camera'],avenues:['bodycam','preservation','public-records']},
{id:'records-duty',name:'Records duties (reports, dispatch/911, public records)',keys:['records','report','dispatch','911'],avenues:['public-records','preservation']},
{id:'ia-discipline',name:'Internal affairs & discipline (complaint rights, findings, Garrity/Kalkines limits)',keys:['complaint','internal affairs','discipline','misconduct'],avenues:['internal-affairs','certification','community-review']},
{id:'certification',name:'Certification / decertification standards',keys:['certified','license','misconduct','badge'],avenues:['certification','state-ag']},
{id:'qualified-immunity',name:'Qualified immunity (1983 defense, clearly-established-law test, both sides)',keys:['immunity','1983','sue','lawsuit'],avenues:['federal-civil-1983','aclu-legalaid']},
{id:'1983-242',name:'42 U.S.C. § 1983 (civil) & 18 U.S.C. § 242 (criminal, willfulness)',keys:['rights','1983','242','color of law'],avenues:['federal-civil-1983','federal-criminal-cr','fbi-tip']},
{id:'failure-to-act',name:'Failure to act / failure to protect (DeShaney limits, special-relationship & state-created-danger exceptions)',keys:['refused','would not help','ignored','no response','told me to leave'],avenues:['internal-affairs','mayor-council','federal-civil-1983']},
{id:'complaint-rights',name:'Complaint rights & review boards (citizens review, appeal after decision)',keys:['complaint','review','appeal'],avenues:['community-review','mayor-council','certification']}];
function policeLaw(c){var hay=((c.intake.vent||'')+' '+(c.intake.people||'')).toLowerCase();
 return POLICE_LAW.filter(function(b){return b.keys.some(function(k){return hay.indexOf(k)>-1;});})
 .map(function(b){return{branch:b.id,name:b.name,avenues:b.avenues,law:lawPointer('internal-affairs'),precedent:precedentNote(b.id),
  limits:'Honest both sides: officers have lawful authority and discretion, and constitutional/policy limits; discretion and immunity defenses are real, and so are complaint, records, certification, and civil-rights avenues. Matters for the receiving office/court to evaluate, never proven here. Check law/precedent version in force at event date.'};});}
/* Hierarchical Law — the design order, preserved. Presented top-down; each item shows place + above/below.
   Honest note: civil courts recognize/enforce from constitutional level down in U.S. practice; Father's/biblical and natural/human-rights law sit at the top of this hierarchy as its moral/foundational order, documented factually. */
var HIERARCHY=[
{rank:1,level:"Father's law (God / biblical law)",scope:'universal — top of Hierarchical Law'},
{rank:2,level:'Natural law / human-rights law',scope:'universal'},
{rank:3,level:'International law (treaties, Geneva Conventions, customary)',scope:'global / treaty parties'},
{rank:4,level:'Constitutional law (U.S. Constitution, then state constitutions)',scope:'federal, then state'},
{rank:5,level:'Federal law (U.S. Code, CFR, UCMJ for service members)',scope:'nationwide — applies in NC, NY, everywhere in the U.S.'},
{rank:6,level:'State law (statutes, state regulations)',scope:'within that state only — e.g. NC law below federal law, and does not govern in NY'},
{rank:7,level:'County law (ordinances, county regulations)',scope:'within that county'},
{rank:8,level:'City / municipal law (ordinances)',scope:'within that city'},
{rank:9,level:'Agency policy / regulation / rules',scope:'within that agency — lowest, must yield to everything above'}];
function hierarchyPlace(rank){var h=HIERARCHY[rank-1];if(!h)return null;return{rank:rank,level:h.level,scope:h.scope,above:rank>1?HIERARCHY[rank-2].level:'(top — nothing above)',below:rank<HIERARCHY.length?HIERARCHY[rank].level:'(bottom)'};}
var AVENUE_RANK={'global-human':3,'federal-criminal-cr':5,'federal-civil-1983':4,'fbi-tip':5,'congressional':5,'state-criminal':6,'magistrate':6,'state-civil':6,'state-ag':6,'certification':6,'public-records':6,'bodycam':6,'preservation':6,'aclu-legalaid':4,'internal-affairs':9,'community-review':8,'mayor-council':8,'press':2};
function precedenceOrder(matches){return matches.slice().sort(function(a,b){return (AVENUE_RANK[a.avenue.id]||6)-(AVENUE_RANK[b.avenue.id]||6)||a.avenue.wave-b.avenue.wave;})
 .map(function(r){var rank=AVENUE_RANK[r.avenue.id]||6;return{avenue:r.avenue.id,name:r.avenue.name,place:hierarchyPlace(rank)};});}
var MILITARY_LAW=[
{id:'ucmj',name:'UCMJ (Uniform Code of Military Justice, 10 U.S.C. ch. 47) — law only',keys:['military','ucmj','service member','soldier','marine','sailor','airman']},
{id:'courts-martial',name:'Courts-martial & military justice process (MCM, Article 31 rights, command vs judicial roles)',keys:['court-martial','courts-martial','commander','article 31']},
{id:'loac',name:'Geneva Conventions / law of armed conflict (LOAC/IHL)',keys:['geneva','armed conflict','prisoner','civilian','war crime']},
{id:'veterans',name:'Veterans law (VA benefits, discharge upgrades, USERRA)',keys:['veteran','va ','discharge','benefits']},
{id:'guard-status',name:'National Guard status (Title 10 federal vs Title 32 vs state active duty — which law applies depends on status)',keys:['national guard','guard','title 10','title 32']}];
function militaryLaw(c){var hay=((c.intake.vent||'')+' '+(c.intake.people||'')).toLowerCase();
 return MILITARY_LAW.filter(function(b){return b.keys.some(function(k){return hay.indexOf(k)>-1;});})
 .map(function(b){return{branch:b.id,name:b.name,place:hierarchyPlace(b.id==='loac'?3:5),law:{slug:'military-law',label:'Military law (UCMJ / LOAC / veterans / Guard)',url:'https://justinahiggins614-cmyk.github.io/jah-databases/databases/military-law/'},
  limits:'Law only — no tactics, no defeating military/defense systems. Status and jurisdiction decide which code applies; matters for the proper military/civil office to evaluate.'};});}
/* Faith-layer rule: NOT always faith debate. Lead facts/statutes/precedent/channels.
   Father's law deploys at the END, like the closing nail, only where it fits the user's
   circumstances (user expressed faith, moral/human-rights framing, packet/letter closing)
   and strengthens the closing. Optional, user-controlled toggle. Never derails case work. */
function faithClosing(c,opts){opts=opts||{};var hay=((c&&c.intake&&c.intake.vent)||'')+' '+((c&&c.intake&&c.intake.outcome)||'');
 var expressed=/\b(god|jesus|christ|bible|biblical|faith|pray|prayer|church|father|lord|scripture|moral|human rights|dignity)\b/i.test(hay);
 if(opts.toggle===false)return '';
 if(!expressed&&!opts.toggle)return '';
 return 'Closing: above every office and code in Hierarchical Law stands Father\'s law — truth, justice, and the dignity of every person. This packet asks, on the facts and the law above, for the honest review that order requires.';}
var BRAND={name:'The Legal AIDS AI',firm:'EMPIRE (PRE) LAW FIRM',probono:'FULLY PRO BONO',elf:'ELF — your elf on your shoulder, elf on the shelf, and elf in the pool: a Jarvis of legal help (EMPIRE (PRE) LAW FIRM initials), always with you, whispering guidance as your secretary bot',disclaimer:'ELF — EMPIRE (PRE) LAW FIRM — FULLY PRO BONO. (PRE-LAW) means pre-law, not a law firm of licensed attorneys: no one here is your lawyer, and this is not legal advice or representation and creates no attorney-client relationship. The Legal AIDS AI provides general legal information and fully pro bono self-help organizing/advocacy assistance only — it helps you organize your own facts, evidence, and paperwork. You decide, you sign, and you are the filer of record in your own behalf. For advice about your specific situation, consult an attorney licensed in your state. No guaranteed outcomes.',header:'"LEGAL AIDS" - EMPIRE (PRE) LAW FIRM (ELF)',inspired:'SUFFOLK W/ CLT. P.D. AND JESUS INSPIRED',slogan:'RECORD EVENT OR VENT, IT DOES PAPER WORK',descriptor:'SUFFOLK W/ CLT. P.D. AND JESUS INSPIRED. RECORD EVENT OR VENT, IT DOES PAPER WORK. Suffolk w/ CLT. P.D. and Jesus inspired deterministic/probabilistic even swarm boundless ecosystem Singularity AI secretary and case creator and researcher and manager and emailer.',plain:'ELF — EMPIRE (PRE) LAW FIRM — FULLY PRO BONO. (PRE-LAW) means pre-law, not a law firm of licensed attorneys: no one here is your lawyer, and this is not legal advice or representation and creates no attorney-client relationship. The Legal AIDS AI provides general legal information and fully pro bono self-help organizing/advocacy assistance only — it helps you organize your own facts, evidence, and paperwork. You decide, you sign, and you are the filer of record in your own behalf. For advice about your specific situation, consult an attorney licensed in your state. No guaranteed outcomes.',by:'Anonymous of Peace',free:'Fully pro bono, free forever'};
var PAPERWORK_STEPS=[
{minutes:'0-5',step:'Vent',does:'Tell it in your own words to the one secretary bot face.'},
{minutes:'5-10',step:'Event',does:'Date, place, people, outcome wanted — timeline and complaint points form.'},
{minutes:'10-15',step:'Evidence',does:'List exhibits in order: notice, conduct, response, video, documents.'},
{minutes:'15-30',step:'Waves of paperwork',does:'Cross-referenced Wave 1/2/3 queue fills the ledger; review each fitted packet and approve exact sends.'}];
/* Specialist swarm behind one secretary bot face. Deterministic = records/counts/dates;
   probabilistic = odds/strategy, always labeled speculation. */
var SWARM=[
{id:'organizer',name:'Organizer',job:'Timeline, facts vs allegations, complaint points a-f, exhibits in order',mode:'deterministic'},
{id:'cross-referencer',name:'Cross-Referencer',job:'Every applicable avenue: state/federal, civil/criminal, global/human, Hierarchical Law rank',mode:'deterministic matching + probabilistic strategy'},
{id:'researcher',name:'Researcher',job:'Channels, statutes, precedent both sides, law-database pointers',mode:'deterministic records'},
{id:'wave-planner',name:'Wave Planner',job:'Wave 1/2/3 recipients, routes, required fields, gating questions',mode:'deterministic plan'},
{id:'packet-builder',name:'Packet Builder',job:'Ordered packet, fitted covers, preservation demand, plain-text copy',mode:'deterministic'},
{id:'tracker-manager',name:'Tracker/Manager',job:'Ledger real states, record numbers, schedules, reply watch, solution path',mode:'deterministic records + probabilistic forecast (labeled)'},
{id:'emailer',name:'Emailer',job:'Exact recipient/subject/body prepared; sends ONLY on attested consent, consent log + audit',mode:'deterministic gate'}];
function swarmStatus(c){var m=c&&c.intake?C.crossReference(c.intake):[];
 return SWARM.map(function(a){var did='ready';
  if(a.id==='organizer'&&c)did=C.parseTimeline(c.intake).length+' timeline entries, '+((c.complaints||[]).length)+' complaint points, '+((c.evidence||[]).length)+' exhibits';
  if(a.id==='cross-referencer')did=m.length+' avenues matched';
  if(a.id==='researcher')did=Math.min(6,m.length)+' research cards';
  if(a.id==='wave-planner')did=C.wavePlan(m).map(function(w){return 'W'+w.wave+':'+w.items.length;}).join(' ');
  if(a.id==='packet-builder'&&c)did='packet '+(C.buildPacket(c,'Recipient office').length)+' chars drafted';
  if(a.id==='tracker-manager'&&c)did=((c.ledger||[]).length)+' ledger filings, '+((c.replies||[]).length)+' replies logged';
  if(a.id==='emailer'&&c)did=((c.consentLog||[]).length)+' consented sends logged (never fake sent)';
  return{specialist:a.name,job:a.job,mode:a.mode,status:did};});}
function paperworkQueue(c){ensure(c);var m=C.crossReference(c.intake),q=[];
 var rank={drafted:0,approved:1,sent:2,replied:3,closed:4};
 C.wavePlan(m).forEach(function(w){w.items.forEach(function(i){
  var matches=c.ledger.filter(function(r){var rec=String(r.recipient||'').toLowerCase(),nm=i.name.toLowerCase();
   return r.avenueId===i.id||rec===nm||(rec.length>3&&nm.indexOf(rec)===0)||(rec.length>3&&rec.indexOf(nm)>-1)||String(r.notes||'').indexOf(i.name)>-1;});
  matches.sort(function(a,b){return (rank[b.state]||0)-(rank[a.state]||0);});
  var led=matches[0];
  q.push({wave:w.wave,avenueId:i.id,recipient:i.name,route:i.route,state:led?led.state:'drafted',recordNumber:led?led.recordNumber:'',paper:'Cover + packet + exhibits + preservation demand'});});});
 function n(st){return q.filter(function(x){return x.state===st;}).length;}
 return{queue:q,steps:PAPERWORK_STEPS,counts:{drafted:n('drafted'),approved:n('approved'),sent:n('sent'),replied:n('replied'),closed:n('closed'),total:q.length},
  note:'30-minute paperwork flood: vent (0-5) -> event (5-10) -> evidence (10-15) -> waves of paperwork queue (15-30), ledger filling with REAL states drafted/approved/sent/replied. Sends only on attested consent — nothing is ever marked sent without it; never fake sent. Thirty minutes later, floods of paperwork, organized.'};}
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
  policeLaw:policeLaw(c),militaryLaw:militaryLaw(c),precedence:precedenceOrder(C.crossReference(c.intake)),records:c.ledger.filter(function(r){return r.recordNumber;}).map(function(r){return{recipient:r.recipient,recordNumber:r.recordNumber};}),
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
 if(subj&&raw.length<140){var law=lawPointer(subj.id);var hp=hierarchyPlace(AVENUE_RANK[subj.id]||6);return{text:'Hierarchical Law place: #'+hp.rank+' '+hp.level+' (above: '+hp.above+'; below: '+hp.below+'). '+subj.name+': '+subj.does+' Route: '+subj.route+'. It needs: '+subj.needs+' Honest limits: '+subj.limits+' '+precedentNote(subj.id)+' Law database: '+law.label+' — '+law.url+' ('+law.note+')',avenue:subj.id,law:law};}
 if(raw.length>=60){if(c&&c.intake){c.intake.vent=(c.intake.vent?c.intake.vent+' ':'')+raw;c.complaints=C.complaintPoints(c.intake);}
  var cn=c?C.caseNumber(c.intake):'';var matches=c?C.crossReference(c.intake):[];
  return{text:'I hear you — I filed that into your case'+(cn?' '+cn:'')+' and organized behind the chat. I see '+matches.length+' legitimate avenues that may apply'+(matches[0]?', starting with '+matches[0].avenue.name:'')+'. Want me to build the full package (timeline, exhibits, waves, packet, secretary home) under this chat?'+(faithClosing(c)?' '+faithClosing(c):''),offer:true,caseNumber:cn};}
 return{text:'Talk to me like a person — vent what happened, inform me of any update as you get it (a reply, a record number, a refusal, new evidence, a date), or ask "what\'s next?" I track records, schedules, and the solution path continuously, and I only send or sign on your attested yes.'};}
C.normalize=normalize;C.lawPointer=lawPointer;C.LAW_DB=LAW_DB;C.solutionPath=solutionPath;C.buildSchedule=buildSchedule;C.researchCards=researchCards;C.secretaryHome=secretaryHome;C.informUpdate=informUpdate;C.botReply=botReply;C.precedentNote=precedentNote;C.POLICE_LAW=POLICE_LAW;C.policeLaw=policeLaw;C.HIERARCHY=HIERARCHY;C.hierarchyPlace=hierarchyPlace;C.precedenceOrder=precedenceOrder;C.MILITARY_LAW=MILITARY_LAW;C.militaryLaw=militaryLaw;C.faithClosing=faithClosing;C.SWARM=SWARM;C.swarmStatus=swarmStatus;C.paperworkQueue=paperworkQueue;C.BRAND=BRAND;C.PAPERWORK_STEPS=PAPERWORK_STEPS;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

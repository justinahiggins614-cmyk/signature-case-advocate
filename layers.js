/* ELF organized layers + controlled waves.
   Criminal -> civil -> federal -> complaints -> complaints of complaints
   -> notes -> politicians -> press -> whatever applicable.
   Charitable, projectable, compoundable, controlled and organized.
   Chats progress and plan. Nothing auto-sends. Ever. */
(function(global){'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
var GATES=['draft','approved','sent','replied','closed','hold'];
var LAYERS=[
{id:'safety-notes-evidence',n:1,name:'Safety / Notes / Evidence',purpose:'Stay safe, preserve originals, timeline, witnesses, context over clipping',when:'Always, first and ongoing',inputs:'Vent, media originals, witness names, dates, replies',packet:'Exhibit register + timeline + context note',stop:'Never stop preserving; stop sharing if safety/privacy risk',charity:'Victim advocate, crisis lines, shelter/medical referrals',projection:'Complete record makes every later layer stronger',compound:'Each new item re-indexes exhibits and updates all packets'},
{id:'criminal-state',n:2,name:'Criminal — state/local',purpose:'Report crime for prosecutor/magistrate evaluation',when:'Facts may meet state crime elements',inputs:'Elements, notice proof, damage/injury, witnesses, video',packet:'Criminal referral packet, probable-cause summary',stop:'Prosecutor decides; declination closes only this door',charity:'Victim-witness unit, legal aid screening',projection:'Charge, decline, or investigate; clock varies by agency',compound:'Declination letter feeds complaints, civil, federal layers'},
{id:'civil-state',n:3,name:'Civil — state',purpose:'Damages, injunction, declaratory, property/tenant relief',when:'Harm, money, housing, protection, court order needed',inputs:'Damages, lease/records, deadlines, service addresses',packet:'Civil filing packet + damages worksheet',stop:'Limitations deadline, settlement, judgment, user choice',charity:'Legal aid, pro bono, bar referral, mediation',projection:'Demand, mediation, filing, hearing; preponderance generally',compound:'Civil discovery/records feed agency and federal layers'},
{id:'federal-criminal',n:4,name:'Federal — criminal / civil rights',purpose:'FBI/DOJ evaluation under federal statutes',when:'Color of law, federal crime, pattern, interstate element',inputs:'Willfulness facts, pattern, state outcome, record numbers',packet:'Federal tip/complaint supplement, exact chronology',stop:'Federal declination is not merit finding on other layers',charity:'Civil-rights org intake, legal aid referral',projection:'High bar; acknowledgement, declination, or investigation',compound:'Federal record number compounds oversight/politician layer'},
{id:'federal-civil',n:5,name:'Federal — civil / constitutional',purpose:'Constitutional civil claims and federal court relief',when:'Rights violation under color of law or federal statute',inputs:'Rights, actors, policy/custom, damages, exhaustion check',packet:'Attorney handoff + federal civil outline',stop:'Attorney screening, limitations, immunity defenses',charity:'ACLU/civil-rights intake, pro bono screening',projection:'Intake screen first; filing only with counsel review advised',compound:'Federal civil posture strengthens settlement/oversight'},
{id:'agency-complaints',n:6,name:'Agency complaints',purpose:'Internal affairs, standards, licensing, agency head review',when:'Officer/official conduct, policy, professionalism',inputs:'Complaint points a-f style, badges, video, witnesses',packet:'Ordered complaint packet + preservation demand',stop:'Written disposition per point or appeal deadline',charity:'Ombuds, legal aid complaint help',projection:'Acknowledgement, investigator, findings sustained/not/exonerated/unfounded',compound:'Disposition or silence triggers review-of-review layer'},
{id:'complaints-of-complaints',n:7,name:'Complaints of complaints / review of review',purpose:'Challenge incomplete, false, biased, or silent review itself',when:'Review ignores evidence/witnesses, wrong IDs, no findings, delay',inputs:'Review text line-by-line vs evidence, unanswered questions',packet:'Review-of-review supplement, auto-draft only, never auto-send',stop:'Independent reviewer answers or appeal clock starts',charity:'Oversight board, inspector general, legal aid',projection:'Reopen, supplement, affirm, or appeal door opens',compound:'Each reply compounds: new gaps become next exact questions'},
{id:'records-video',n:8,name:'Records / video / disclosure',purpose:'Bodycam, CAD, 911, reports, viewing, copy, preservation, audit',when:'Records exist or may be deleted',inputs:'Incident numbers, dates, retention clock, viewing status',packet:'Records request + viewing/copy petition + video audit demand',stop:'Release/viewing, exemption, court decision',charity:'Public-records clinics, press association guides',projection:'Retention clocks urgent; viewing before supplementing',compound:'Video timestamps update every layer and witness plan'},
{id:'oversight-politicians',n:9,name:'Oversight / politicians / constituent',purpose:'Mayor, council, state/federal reps, committees, IG casework',when:'Agency silent, pattern, policy, constituent help',inputs:'Record numbers, unanswered asks, district verification',packet:'Constituent oversight letter, one page + packet index',stop:'Office inquiry answered or user holds; officials do not decide cases',charity:'Constituent services are free; legal aid parallel',projection:'Inquiry letter, agency response, policy question',compound:'Official inquiry compounds agency/review layers'},
{id:'legal-aid-charitable',n:10,name:'Legal aid / charitable help',purpose:'Free advice, pro bono, victim help, nonprofit intake',when:'Always offer; before filing/signing/sending where possible',inputs:'Income/eligibility, deadlines, packet, exact questions',packet:'Attorney/legal-aid handoff packet',stop:'Accepted, referred, waitlisted, or declined with reason',charity:'Legal Aid, bar pro bono, victim compensation, charities',projection:'Screening first; advice can change sequencing',compound:'Counsel advice re-plans all waves before next send'},
{id:'press-public',n:11,name:'Press / public',purpose:'Public attention, questions asked, record corrected publicly',when:'Only with exact packet + media permission approval',inputs:'Approved packet, documents/photos each approved, redactions',packet:'Press packet, allegations labeled, email-only contact',stop:'User hold, outlet decision, safety/privacy risk',charity:'Journalist/legal clinics; never sell story or evidence',projection:'Coverage never guaranteed; press is not court/punishment',compound:'Coverage compounds oversight; errors corrected in writing'},
{id:'appeal-compound',n:12,name:'Appeal / compound next wave',purpose:'Review board, certification, court appeal, next controlled wave',when:'Decision, deadline, new evidence, or silence past clock',inputs:'Decision text, appeal deadline, new evidence only',packet:'Appeal + compound supplement index of all prior record numbers',stop:'Deadline met, final decision, user hold switch on',charity:'Legal aid appeal screening, pro bono',projection:'Clock-driven; strongest when new evidence/reply gaps added',compound:'Every reply/new evidence updates all layers; next wave is smaller and sharper'}
];
function s(x){return String(x==null?'':x);}
function ensure(c){c=c||{};c.intake=c.intake||{};c.evidence=c.evidence||[];c.ledger=c.ledger||[];c.updates=c.updates||[];c.replies=c.replies||[];c.deadlines=c.deadlines||[];c.layerState=c.layerState||{};c.waveHold=!!c.waveHold;return c;}
function layerGate(c,id){ensure(c);var st=c.layerState[id];if(st&&GATES.indexOf(st.gate)>-1)return st.gate;
 var rows=c.ledger.filter(function(r){return r.layer===id;});
 if(rows.some(function(r){return r.state==='closed';}))return 'closed';
 if(rows.some(function(r){return r.state==='replied';}))return 'replied';
 if(rows.some(function(r){return r.state==='sent';}))return 'sent';
 if(rows.some(function(r){return r.state==='approved';}))return 'approved';
 if(id==='safety-notes-evidence'&&(c.evidence.length||c.intake.vent))return 'sent';
 return 'draft';}
function floodGuard(c){ensure(c);var sent=c.ledger.filter(function(r){return['sent','replied','closed'].indexOf(r.state)>-1;}).length;
 return{hold:c.waveHold,sentCount:sent,maxPerWave:5,rule:'FLOOD GUARD: hold switch stops all sends; max 5 sends per wave; exact recipient/subject/body approval every send; no repeat to same office without new evidence, a reply, or a passed clock; drafted is never sent; complaint-of-complaint auto-drafts only, never auto-sends. Too much paper hurts credibility — controlled waves win.',
  canSend:!c.waveHold,reason:c.waveHold?'HOLD is on — no sends until you say resume':'Hold off — still needs exact approval per send'};}
function setWaveHold(c,on,note){ensure(c);c.waveHold=!!on;c.updates.push({timestamp:new Date().toISOString(),text:(on?'WAVE HOLD ON':'WAVE HOLD OFF')+(note?': '+note:'')});
 return{ok:true,hold:c.waveHold,text:on?'HOLD ON. No sends, no forms, nothing goes out until you say resume plain. Drafts and organizing continue. Waiting for replies is a real step, not doing nothing.':'HOLD OFF. Waves may resume — still one exact approval per send, flood guard on.'};}
function applicableLayers(c,msg){ensure(c);var t=(s(msg)+' '+s(c.intake.vent)+' '+s(c.intake.outcome)).toLowerCase();
 var hit=function(re){return re.test(t);};
 return LAYERS.filter(function(l){
  if(l.n<=2||l.id==='legal-aid-charitable'||l.id==='appeal-compound')return true;
  if(l.id==='civil-state')return hit(/sue|civil|damages|rent|landlord|evict|money|injunction|court|property|damage/);
  if(l.id==='federal-criminal')return hit(/federal|fbi|doj|civil rights|officer|police|badge|constitutional/);
  if(l.id==='federal-civil')return hit(/1983|constitutional|civil rights|federal court|sue/);
  if(l.id==='agency-complaints')return hit(/officer|police|agency|complaint|badge|misconduct|internal affairs|review/);
  if(l.id==='complaints-of-complaints')return hit(/review|closed|denied|ignored|incomplete|reply|geohagan|supervisor|appeal/)||c.replies.length>0;
  if(l.id==='records-video')return hit(/video|bodycam|record|911|cad|footage|viewing|copy/);
  if(l.id==='oversight-politicians')return hit(/mayor|council|senator|representative|politician|oversight|constituent|committee/);
  if(l.id==='press-public')return hit(/press|news|reporter|public|media/);
  return false;});}
function compoundUpdate(c,eventText){ensure(c);var ev=s(eventText).trim();if(!ev)return{ok:false,text:'Tell me the reply/new evidence and I compound it across layers.'};
 c.updates.push({timestamp:new Date().toISOString(),text:ev});
 var isReply=/reply|closed|denied|declin|decision|viewing|record number/i.test(ev);
 if(isReply)c.replies.push({date:new Date().toISOString().slice(0,10),from:'(from your update)',text:ev});
 var draft=null;
 if(isReply){draft={layer:'complaints-of-complaints',state:'draft',autoSend:false,
  title:'Complaint-of-complaint supplement — DRAFT ONLY',
  body:'Supplement re review/reply: '+ev+'\nUnanswered points, evidence/witness comparison, exact findings and next clock requested in writing. Nothing sends without exact approval.'};
  c.layerState['complaints-of-complaints']={gate:'draft',draft:draft,updatedAt:new Date().toISOString()};}
 return{ok:true,autoSend:false,draft:draft,
  text:'Compounded across all layers: '+ev+'\nEvidence, complaints, records, oversight, charitable, press and appeal layers now carry this update. '+(draft?'Complaint-of-complaint supplement auto-DRAFTED only — never auto-sent. Say "next wave" to review it under flood guard.':'Say "progress" or "plan" for organized status.')};}
function progressPlan(c,msg){ensure(c);var layers=applicableLayers(c,msg),fg=floodGuard(c);
 var counts={};GATES.forEach(function(g){counts[g]=0;});layers.forEach(function(l){counts[layerGate(c,l.id)]++;});
 var next=layers.filter(function(l){return['draft','approved'].indexOf(layerGate(c,l.id))>-1;})[0]||layers.filter(function(l){return layerGate(c,l.id)==='replied';})[0]||layers[0];
 var decision=c.waveHold?'One-tap decision: Keep HOLD and wait for replies / viewing clock (recommended when paper is already out).':
  'One-tap decision: Approve exact draft for '+next.name+' / Hold all sends / Add new evidence first.';
 var text='ELF LAYERS — PROGRESS + PLAN (controlled, organized)\n'+
  'Case: '+(c.caseNumber||'ELF case')+' · Evidence: '+c.evidence.length+' · Updates: '+c.updates.length+' · Replies: '+c.replies.length+' · Ledger: '+c.ledger.length+' · Hold: '+(c.waveHold?'ON':'off')+'\n'+
  FULL_EVIDENCE_RULE+'\nGates: '+GATES.map(function(g){return g+' '+counts[g];}).join(' · ')+'\n'+fg.rule+'\n\n'+
  layers.map(function(l){return l.n+'. '+l.name+' ['+layerGate(c,l.id)+']\n   Purpose: '+l.purpose+'\n   Applicable when: '+l.when+'\n   Inputs: '+l.inputs+'\n   Packet: '+l.packet+'\n   Wave gate: draft -> approved -> sent -> replied -> closed, or hold\n   Stop rule: '+l.stop+'\n   Charitable route: '+l.charity+'\n   Projection: '+l.projection+'\n   Compounding: '+l.compound;}).join('\n')+
  '\n\nPLAN: Next layer = '+next.name+' ['+layerGate(c,next.id)+']. Sequence stays criminal -> civil -> federal -> complaints -> complaints of complaints -> notes/evidence always -> politicians -> charitable -> press -> appeal, skipping only layers that do not apply. Each reply/new evidence compounds into all layers; next wave smaller, sharper, new-evidence only.\n'+decision+
  '\nCommands: layers · plan · progress · wave status · hold · resume · next wave';
 return{layers:layers,counts:counts,floodGuard:fg,nextLayer:next,decision:decision,text:text};}
function layersText(c,msg){return progressPlan(c,msg).text;}
function waveStatus(c){ensure(c);var fg=floodGuard(c);
 return{text:'WAVE STATUS: Hold '+(c.waveHold?'ON — no sends':'off')+' · Sent/replied/closed ledger rows: '+fg.sentCount+' · Max per wave: '+fg.maxPerWave+'\n'+fg.rule+'\n'+LAYERS.map(function(l){return l.n+'. '+l.name+' ['+layerGate(c,l.id)+']';}).join('\n')+'\nOne-tap: '+(c.waveHold?'Keep hold / Say resume':'Say hold to stop sends / Say next wave to review exact draft')}; }
function nextWave(c){ensure(c);if(c.waveHold)return{ok:false,hold:true,text:'HOLD is on. Next wave is drafted/organized only — nothing sends. Say resume plain when you want sends again.'};
 var p=progressPlan(c,'');var draft=c.layerState['complaints-of-complaints']&&c.layerState['complaints-of-complaints'].draft;
 return{ok:true,hold:false,nextLayer:p.nextLayer,text:'NEXT WAVE (controlled): '+p.nextLayer.name+'\n'+(draft?'Auto-drafted complaint-of-complaint ready for your exact review:\n'+draft.body+'\n':'No auto-draft pending; ELF prepares exact recipient/subject/body first.\n')+p.floodGuard.rule+'\nOne-tap decision: Show exact draft / Hold / Add new evidence first. Nothing auto-sends.'};}

var FULL_EVIDENCE_RULE='FULL EVIDENCE RULE: always send full evidence as per open information where the user allowed. If a claim is based on events, include the event evidence itself — texts, screenshots, timeline, witness list, originals register — in the packet, subject to user approval, redaction, and privacy gates. Never attach private evidence the user did not allow. Summary alone is not enough when the evidence itself is allowed and open.';
function evidencePacket(c,opts){ensure(c);opts=opts||{};
 var allowed=opts.allowed===true||opts.userAllowed===true;
 var items=(c.evidence||[]).filter(function(e){return allowed&&(e.shareAllowed!==false)&&(opts.includePrivate||e.private!==true);});
 var withheld=(c.evidence||[]).length-items.length;
 var timeline=(c.timeline||[]).map(function(t){return '- '+(t.date||t.timestamp||'')+' '+(t.text||t.event||t.description||'');});
 var witnesses=(c.witnesses||c.people||[]).map(function(w){return '- '+(typeof w==='string'?w:(w.name||'')+(w.role?' ('+w.role+')':''));});
 var text=FULL_EVIDENCE_RULE+'\n\nFULL EVIDENCE PACKET — '+(c.caseNumber||'ELF case')+'\nUser allowed sharing: '+(allowed?'YES':'NO — packet is index/draft only, attach nothing')+'\nRedaction/privacy gate: '+(opts.redaction||'hide phone/address/private identifiers unless user approves each')+'\n\nEVENT EVIDENCE ITSELF ('+items.length+' allowed item(s), '+withheld+' withheld/not allowed):\n'+
  (items.length?items.map(function(e,i){return (i+1)+'. '+(e.exhibitLabel||e.exhibit||'Exhibit')+' '+(e.title||e.fileName||e.type||'evidence')+'\n   Date: '+(e.date||(e.timestamps&&e.timestamps.eventDate)||'')+'\n   Description: '+(e.userDescription||e.description||'')+'\n   File/original: '+(e.fileName||'original in vault')+(e.sha256?'\n   SHA-256: '+e.sha256:'');}).join('\n'):'(none allowed yet — ask user which texts/screenshots/timeline/witness list may be attached)')+
  '\n\nTIMELINE:\n'+(timeline.length?timeline.join('\n'):'- '+(c.intake.eventDate||'event date')+' '+(c.intake.vent||'vent facts'))+
  '\n\nWITNESS LIST:\n'+(witnesses.length?witnesses.join('\n'):'- '+(c.intake.people||'witnesses to name'))+
  '\n\nGate: exact packet approval before send; never attach private evidence user did not allow; press/public needs separate media permission per item.';
 return{allowed:allowed,items:items,withheld:withheld,text:text,rule:FULL_EVIDENCE_RULE};}

function layerCommand(c,msg){ensure(c);var m=s(msg).trim().toLowerCase();
 if(m==='hold'||m==='wave hold'||m==='stop sends')return{kind:'layers-hold',text:setWaveHold(c,true).text};
 if(m==='resume'||m==='hold off'||m==='resume waves')return{kind:'layers-hold',text:setWaveHold(c,false).text};
 if(/^(layers|plan|progress|layer plan|organized layers)$/.test(m))return{kind:'layers',text:layersText(c,msg)};
 if(m==='wave status')return{kind:'layers',text:waveStatus(c).text};
 if(m==='next wave')return{kind:'layers',text:nextWave(c).text};
 if(/full evidence|evidence packet/.test(m))return{kind:'layers-evidence',text:evidencePacket(c,{allowed:/allowed|yes share|share allowed/.test(m)}).text};
 return null;}
C.LAYERS=LAYERS;C.LAYER_GATES=GATES;C.layerGate=layerGate;C.floodGuard=floodGuard;C.setWaveHold=setWaveHold;
C.applicableLayers=applicableLayers;C.compoundUpdate=compoundUpdate;C.progressPlan=progressPlan;C.layersText=layersText;
C.FULL_EVIDENCE_RULE=FULL_EVIDENCE_RULE;C.evidencePacket=evidencePacket;C.waveStatus=waveStatus;C.nextWave=nextWave;C.layerCommand=layerCommand;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

/* Hit The Presses: go-public press wave. Consent/media-permission gate,
   exact packet + exact recipients shown, send only on attested yes,
   every applicable outlet/route global->town, public + private/confidential
   tip routes, logged each, never fake-sent. Backend email is design;
   today mailto/form/copy per recipient. No invented outlets/contacts:
   routes are categories to verify on official outlet sites (UNVERIFIED)
   until a specific outlet is checked. (PRE-LAW) filer of record. */
(function(global){'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
function s(x){return String(x==null?'':x).trim();}
var ROUTES=[
 ['Global wire services','global','public','press release / tip form'],
 ['International outlets','global','public','tip form / newsroom email (verify)'],
 ['National TV / print / digital','country','public','news tip form'],
 ['National investigative desks','country','private','confidential tip route where offered'],
 ['State outlets','state','public','news tip form'],
 ['State capital / government beat','state','public','reporter contact (verify)'],
 ['County outlets','county','public','news tip email/form (verify)'],
 ['Town / local outlets','town','public','news tip email/form (verify)'],
 ['Local TV affiliates','town','public','tip line / form'],
 ['Local radio','town','public','newsroom contact (verify)'],
 ['Community / ethnic / nonprofit media','town','public','editor contact (verify)'],
 ['Beat reporters (subject)','state','private','direct reporter route (verify)'],
 ['Confidential / secure tip routes','country','private','secure tip form where offered'],
 ['Press release distribution','country','public','distribution service (user account)']
];
function pressRoutes(c){var place=(c&&c.intake&&c.intake.eventPlace)||'your town/state/country (give ELF the place)';
 return ROUTES.map(function(r,i){return{id:'press-'+(i+1),name:r[0]+' — '+place,level:r[1],visibility:r[2],route:r[3],
  verification:'UNVERIFIED — verify the specific outlet, reporter and tip route on its official site before sending; ELF never invents a contact.',
  state:'draft-created — not sent'};});}
function pressPacket(c,user){c=c||{};var i=c.intake||{};
 var body='PRESS PACKET — prepared for user review, not yet sent\n'+
 'From: '+(i.name||'(your name)')+' · contact: '+(i.email||'(your email)')+(i.emailOnly?' (email only)':'')+'\n'+
 'Event: '+(i.eventDate||'(date)')+' · '+(i.eventPlace||'(place)')+'\n\n'+
 'What happened (user account, allegations labeled):\n'+(i.vent||'(tell ELF what happened first)')+'\n\n'+
 'Outcome sought: '+(i.outcome||'(state the outcome)')+'\n'+
 'Evidence available on request: '+((c.evidence||[]).length)+' item(s) filed as exhibits; originals preserved with hashes.\n'+
 'Filings/record numbers: '+((c.ledger||[]).map(function(r){return r.recipient+': '+r.state+(r.recordNumber?' '+r.recordNumber:'');}).join('; ')||'none logged yet')+'\n\n'+
 'Media permission: only as approved by the user in ELF. Private/confidential tip routes get only what the user approves for that route.\n'+
 '(PRE-LAW) self-help organizing; user is filer of record; facts vs allegations kept separate.';
 return{subject:'Press packet: '+(i.eventPlace||'event')+' '+(i.eventDate||''),body:body};}
function hitThePresses(c,user,opts){opts=opts||{};c=c||{};c.ledger=c.ledger||[];c.submissions=c.submissions||[];c.auditEvents=c.auditEvents||[];
 var routes=pressRoutes(c),pkt=pressPacket(c,user);
 if(!opts.mediaPermission)return{ok:false,kind:'press-gate',routes:routes,packet:pkt,
  text:'📰 Hit The Presses — consent gate first. Nothing sent.\nI need your explicit media permission: may ELF prepare press contact, what may be shared, name on record or not, and safety check. Say: "media permission yes" plus what may be shared. No permission = no press contact, ever.\n\nApplicable routes global→town ('+routes.length+'), public + private/confidential:\n'+routes.map(function(r){return'- '+r.name+' ['+r.level+' · '+r.visibility+'] via '+r.route+' · '+r.verification;}).join('\n')+'\n\nExact packet draft:\nSubject: '+pkt.subject+'\n\n'+pkt.body};
 c.pendingPress={routes:routes,packet:pkt,mediaPermission:String(opts.mediaPermission),preparedAt:new Date().toISOString(),state:'draft-created — not sent'};
 return{ok:true,kind:'press-draft',routes:routes,packet:pkt,
  text:'📰 Hit The Presses — exact packet + every applicable recipient route shown. Nothing sent yet.\nMedia permission logged: '+opts.mediaPermission+'\n\nRecipients/routes ('+routes.length+', global→town, public + private):\n'+routes.map(function(r){return'- '+r.name+' ['+r.level+' · '+r.visibility+'] via '+r.route;}).join('\n')+'\n\nSubject: '+pkt.subject+'\n\n'+pkt.body+'\n\nSign in + attest, then say "approve presses" only if this exact packet and route list are right. Backend sending is design — after your yes I log each route and give mailto/form/copy per recipient; never fake-sent.'};}
function approvePresses(c,user,approval){approval=approval||{};c=c||{};
 if(!c.pendingPress)return{ok:false,text:'No press packet pending — tap Hit The Presses first. No dead end.'};
 if(!(C.attested&&C.attested(user)))return{ok:false,needsAttestation:true,text:'Sign-in attestation needed before press sends in your name. Packet stays ready; nothing sent.'};
 if(!approval.approved)return{ok:false,needsApproval:true,text:'Approval needed on the exact packet + routes shown. Say "approve presses" — nothing sends before your yes.'};
 var ts=new Date().toISOString();
 c.pendingPress.routes.forEach(function(r){r.state='approved — not sent yet';
  c.ledger.push({recipient:r.name,state:'approved',date:ts.slice(0,10),recordNumber:'',notes:'Hit The Presses approved exact packet; route '+r.route+' ['+r.visibility+']; send via mailto/form/copy, confirm each; never fake-sent.'});
  if(C.newSubmission){var sub=C.newSubmission(c,{recipient:r.name,method:r.route});r.submissionId=sub.id;
   if(C.advanceSubmission){C.advanceSubmission(c,sub.id,'user-reviewed','exact press packet reviewed');C.advanceSubmission(c,sub.id,'user-approved','media permission + attested approval '+ts);}}});
 c.auditEvents.push({timestamp:ts,action:'hit-the-presses-approved',routes:c.pendingPress.routes.length,mediaPermission:c.pendingPress.mediaPermission});
 c.pendingPress.state='approved — not sent yet';c.pendingPress.approvedAt=ts;
 return{ok:true,kind:'press-approved',routes:c.pendingPress.routes,
  text:'Approved and logged '+ts+' — '+c.pendingPress.routes.length+' press routes, each in your ledger/submissions as approved, NOT sent. Send each by its route: mailto/copy into the official tip form, press release service, or reporter contact you verify. Tell me per outlet "sent to X" plus any confirmation and I log the real state each time. Private/confidential routes: share only what you approved for that route.'};}
C.pressRoutes=pressRoutes;C.pressPacket=pressPacket;C.hitThePresses=hitThePresses;C.approvePresses=approvePresses;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

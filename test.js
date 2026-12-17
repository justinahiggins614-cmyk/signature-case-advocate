const C=require('./app.js');let pass=0,fail=0;
function ok(name,cond){console.log((cond?'PASS':'FAIL')+' '+name);cond?pass++:fail++;}
const intake={name:'Jordan Example (fictional)',email:'jordan@example.org',emailOnly:true,eventDate:'2026-01-10',eventPlace:'Example City (fictional)',vent:'On January 9, 2026 I gave written notice that the visitor was not welcome and would not leave. On January 10, 2026 at 8:30 pm the visitor returned, threatened me and damaged my door. I called 911. The officer refused to give a badge number and told me to leave my own house. There is bodycam video and camera footage. I think the officer maybe knew the visitor. unrelated hobby material here.',people:'Visitor; officer badge unknown',outcome:'review and record number',excluded:'unrelated hobby material'};
// deterministic case number
const n1=C.caseNumber(intake),n2=C.caseNumber({...intake});
ok('case number format '+n1,/^JAH-CASE-2026-\d{6}$/.test(n1));ok('case number deterministic',n1===n2);
// organize
const tl=C.parseTimeline(intake);ok('timeline parsed ('+tl.length+')',tl.length>=3);
const fv=C.factsVsAllegations(intake);ok('allegation labeled',fv.allegations.length>=1&&fv.facts.length>=3);
const pts=C.complaintPoints(intake);ok('complaint points a-f style',pts.length>=2&&pts[0].label==='a');
// cross-ref
const m=C.crossReference(intake);const ids=m.map(x=>x.avenue.id);
ok('cross-ref matches ('+m.length+'): '+ids.join(','),m.length>=8);
['internal-affairs','federal-criminal-cr','bodycam','public-records','state-criminal','aclu-legalaid'].forEach(id=>ok('matches '+id,ids.includes(id)));
// waves
const w=C.wavePlan(m);ok('wave1 has primary/preservation',w[0].items.length>=1);ok('wave2 nonempty',w[1].items.length>=1);ok('wave3 nonempty',w[2].items.length>=1);
ok('gating questions collected',C.gatingQuestions(m).length>=3);
// exhibits + packet
const user={name:intake.name,email:intake.email,attestation:{agreed:true,name:intake.name,timestamp:'2026-01-11T00:00:00Z',statement:'I attest I am '+intake.name+'; these are my facts and my evidence; I am the filer of record.'}};
const c=C.newCase(intake,user);
c.evidence=[{type:'response',date:'2026-01-10',description:'Officer response note',fileName:'resp.txt'},{type:'notice',date:'2026-01-09',description:'Written notice visitor not welcome',fileName:'notice.png'},{type:'conduct',date:'2026-01-10',description:'Door damage photo',fileName:'door.jpg'}];
c.contextNote='Context: full thread attached, nothing clipped.';
const ex=C.orderExhibits(c.evidence);ok('exhibits ordered notice>conduct>response',ex[0].type==='notice'&&ex[1].type==='conduct'&&ex[2].type==='response');
const pkt=C.buildPacket(c,'Agency Internal Affairs');
ok('packet has exhibits',pkt.includes('Exhibit A')&&pkt.includes('Exhibit C'));
ok('packet has preservation demand',pkt.includes('PRESERVATION DEMAND'));
ok('packet excludes irrelevant material',!pkt.toLowerCase().includes('unrelated hobby'));
ok('packet fitted cover + email-only',pkt.includes('Agency Internal Affairs')&&pkt.includes('email only'));
ok('packet honest framing',pkt.includes('not as already proven'));
// ledger transitions
ok('ledger drafted->approved',C.canTransition('drafted','approved'));
ok('ledger approved->sent',C.canTransition('approved','sent'));
ok('ledger sent->replied',C.canTransition('sent','replied'));
ok('ledger replied->closed',C.canTransition('replied','closed'));
ok('ledger blocks drafted->sent skip',!C.canTransition('drafted','sent'));
ok('follow-up ladder 2 business days',C.followUpLadder('2026-01-12T00:00:00Z')[0].after.includes('2 business'));
ok('forecast labeled speculation',C.forecast(m).startsWith('SPECULATION ONLY'));
// general vs sign-in gating
['vent','organize','crossref','waveplan','packet-draft','browse','chat'].forEach(a=>ok('general signed-out: '+a,C.canDo(a,null)===true));
['save','open','manage','evidence','ledger','send','sign'].forEach(a=>ok('blocked signed-out: '+a,C.canDo(a,null)===false));
ok('sign-in unlocks save/ledger/send',C.canDo('save',user)&&C.canDo('ledger',user)&&C.canDo('send',user));
// attestation send-gate
let r=C.approveSend(c,null,{recipient:'ia@example.org',subject:'s',body:'b',approved:true});
ok('send blocked without attestation',r.ok===false);
r=C.approveSend(c,{name:user.name,email:user.email},{recipient:'ia@example.org',subject:'s',body:'b',approved:true});
ok('send blocked signed-in but unattested',r.ok===false);
r=C.approveSend(c,user,{recipient:'ia@example.org',subject:'s',body:'b',approved:false});
ok('send blocked without per-send approval',r.ok===false);
r=C.approveSend(c,user,{recipient:'ia@example.org',subject:'Formal complaint '+c.caseNumber,body:pkt,approved:true,route:'mailto/copy-paste'},'2026-01-11T12:00:00.000Z');
ok('approved send ok + mailto',r.ok===true&&r.mailto.startsWith('mailto:'));
ok('consent log written w/ timestamp',c.consentLog.length===1&&c.consentLog[0].timestamp==='2026-01-11T12:00:00.000Z'&&c.consentLog[0].body===pkt);
ok('audit trail written',c.auditTrail.length===1&&c.auditTrail[0].to==='ia@example.org');
// export/import round-trip
c.ledger.push({recipient:'Agency Internal Affairs',state:'approved',date:'2026-01-11',recordNumber:'',notes:''});
const json=C.exportCaseJSON(c),back=C.importCaseJSON(json);
ok('export->import round-trip preserves case',back.caseNumber===c.caseNumber&&back.evidence.length===3&&back.consentLog.length===1&&back.auditTrail.length===1&&back.ledger.length===1);
const txt=C.caseFileText(c);
ok('plain-text case file has consent+audit+ledger',txt.includes('CONSENT LOG')&&txt.includes('AUDIT TRAIL')&&txt.includes('LEDGER')&&txt.includes(c.caseNumber));
// AI chat secretary model
let chat=C.chatReply('here is what happened',c,false);ok('chat offers package, natural',chat.offer===true&&chat.text.length>40);
chat=C.chatReply('yes',c,true);ok('chat builds only on yes',chat.build===true);
chat=C.chatReply('will i win? guarantee?',c,false);ok('chat honest not-a-lawyer',/not a lawyer/.test(chat.text));
console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0);

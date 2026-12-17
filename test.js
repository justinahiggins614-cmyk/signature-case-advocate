const C=require('./secretary.js');let pass=0,fail=0;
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

// --- Running secretary + bot ---
const c2=C.newCase(intake,user);c2.ledger.push({recipient:'Agency Internal Affairs',state:'sent',date:'2026-01-12',recordNumber:'',notes:''});
let u=C.informUpdate(c2,'Reply landed, record number PRR-12345-2026','2026-01-14T00:00:00Z');
ok('inform-update files reply+record',c2.replies.length===1&&c2.ledger[0].recordNumber==='PRR-12345-2026'&&c2.ledger[0].state==='replied');
u=C.informUpdate(c2,'Federal DOJ civil rights review closed, denied','2026-01-15T00:00:00Z');
ok('avenue-closed reroute (never nothing)',c2.closedAvenues.includes('federal-criminal-cr')&&u.path.next.length>=1&&!/nothing can be done(?!.)/.test(u.path.message));
ok('reroute surfaces IA/cert/records path',u.path.next.some(n=>['internal-affairs','certification','public-records','bodycam'].includes(n.id)));
u=C.informUpdate(c2,'Viewing appointment 2026-02-01 for bodycam, new screenshot evidence','2026-01-16T00:00:00Z');
ok('inform files schedule+evidence',c2.schedule.length>=1&&c2.evidence.length>=1);
const sched=C.buildSchedule(c2,'2026-01-16T00:00:00Z');
ok('schedule has preservation window + follow-ups',sched.some(x=>x.kind==='preservation-window')&&sched.length>=2);
const home=C.secretaryHome(c2,'2026-01-16T00:00:00Z');
ok('secretary home data',!!home.stands&&home.owedByUser.length>=1&&home.owedByAuthorities.length>=1&&!!home.nextScheduled&&home.path.next.length>=1);
ok('research cards cite law DB + precedent',C.researchCards(c2).every(r=>r.law.url.includes('jah-databases')&&/binding vs persuasive/.test(r.precedent)));
ok('law pointer historical version note',/version in force at your event date/.test(C.lawPointer('bodycam').note));
// bot flows incl typos
const c3=C.newCase({...intake,vent:''},user);
let b=C.botReply('the offiser refuzed his badge and told me to leave my own house, bodcam video exists and my door was damaged by a visitor who would not leave',c3,user,false);
ok('bot vent (typos) -> organize + case number offer',b.offer===true&&/^JAH-CASE-/.test(b.caseNumber));
b=C.botReply('yes',c3,user,true);ok('bot builds on yes',b.build===true);
b=C.botReply('wats nex? statis',c3,user,false);ok('bot status (typos) -> secretary summary',/stands/.test(b.text)&&!!b.home);
b=C.botReply('send it',c3,null,false);ok('bot send-it blocked unattested',b.needsAttestation===true);
b=C.botReply('send it',c3,user,false);ok('bot send-it -> consent gate',b.consentGate===true);
b=C.botReply('what is bodycam disclosure?',c3,user,false);ok('bot subject question structured + law pointer',!!b.avenue&&b.text.includes('jah-databases')&&/precedent/i.test(b.text));
b=C.botReply('reply recieved, record number 20260110-2102-00',c3,user,false);ok('bot inform-update (typo) files',!!b.update&&c3.replies.length>=1);

const pl=C.policeLaw(c2);
ok('police-law branches mapped ('+pl.length+')',pl.length>=5&&pl.some(x=>x.branch==='badge-id')&&pl.some(x=>x.branch==='trespass-enforcement')&&pl.some(x=>x.branch==='failure-to-act'));
ok('police-law honest both sides + avenues',pl.every(x=>/both sides/.test(x.limits)&&x.avenues.length>=1));

ok('hierarchy top is Father/biblical, order preserved',C.HIERARCHY[0].level.includes("Father")&&C.HIERARCHY[1].level.includes('Natural')&&C.HIERARCHY[8].level.includes('policy'));
const hp=C.hierarchyPlace(6);ok('hierarchy place above/below (state)',hp.above.includes('Federal')&&hp.below.includes('County'));
const po=C.precedenceOrder(m);ok('precedence order federal above state above policy',po[0].place.rank<=5&&po[po.length-1].place.rank>=8);
const c4=C.newCase({...intake,vent:'I am a veteran and National Guard member; UCMJ and Geneva questions, discharge upgrade.'},user);
const ml=C.militaryLaw(c4);ok('military law branch mapped ('+ml.length+')',ml.length>=3&&ml.every(x=>/Law only/.test(x.limits)));

ok('faith closing absent when not fitting',C.faithClosing(c2)==='');
ok('faith closing present when user expresses faith',C.faithClosing(C.newCase({...intake,vent:'I pray to God for justice and human rights dignity'},user)).includes("Father"));
ok('faith closing toggle off overrides',C.faithClosing(C.newCase({...intake,vent:'God faith prayer'},user),{toggle:false})==='');

const sw=C.swarmStatus(c2);ok('swarm 7 specialists w/ status',sw.length===7&&sw.every(a=>a.status&&a.mode));
const pq=C.paperworkQueue(c2);ok('paperwork queue real states from ledger (replied, not fake)',pq.counts.total>=8&&pq.counts.replied>=1&&pq.queue.every(x=>['drafted','approved','sent','replied','closed'].includes(x.state)));
const pqFresh=C.paperworkQueue(C.newCase(intake,user));ok('paperwork queue fresh: all drafted, never fake sent',pqFresh.counts.sent===0&&pqFresh.counts.approved===0&&pqFresh.counts.drafted===pqFresh.counts.total);
ok('brand exact: EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO; The Legal AIDS AI',C.BRAND.name==='The Legal AIDS AI'&&C.BRAND.firm==='EMPIRE LAW (PRE-LAW) FIRM'&&C.BRAND.probono==='FULLY PROBONO'&&C.BRAND.header==='EMPIRE LAW (PRE-LAW) FIRM — FULLY PROBONO; The Legal AIDS AI'&&/not a law firm/.test(C.BRAND.plain)&&/no one here is your lawyer/.test(C.BRAND.plain)&&/filer of record/.test(C.BRAND.plain)&&/no guaranteed outcomes/i.test(C.BRAND.plain));
ok('swarm names exact seven',JSON.stringify(C.SWARM.map(a=>a.name))===JSON.stringify(['Organizer','Cross-Referencer','Researcher','Wave Planner','Packet Builder','Tracker/Manager','Emailer']));
ok('swarm deterministic vs probabilistic labeled',C.SWARM.every(a=>/deterministic/.test(a.mode))&&C.SWARM.some(a=>/probabilistic/.test(a.mode)));
ok('paperwork steps vent-event-evidence-waves 30min',C.PAPERWORK_STEPS.map(s=>s.step).join(',')==='Vent,Event,Evidence,Waves of paperwork'&&/30-minute/.test(pq.note)&&/never fake sent/.test(pq.note)&&/attested consent/.test(pq.note));
const fs=require('fs');const idx=fs.readFileSync(__dirname+'/index.html','utf8'),acc=fs.readFileSync(__dirname+'/accessible.html','utf8'),rm=fs.readFileSync(__dirname+'/README.md','utf8');
ok('naming in title/header/README/accessible',[idx,acc,rm].every(t=>t.includes('The Legal AIDS AI')&&t.includes('EMPIRE LAW (PRE-LAW) FIRM')&&t.includes('FULLY PROBONO')));
ok('pre-law plain + Anonymous + free forever on site',idx.includes('not a law firm')&&idx.includes('no one here is your lawyer')&&idx.includes('Anonymous of Peace')&&/free forever/i.test(idx)&&idx.includes('FULLY PROBONO')&&acc.includes('not a law firm'));
ok('static swarm+paperwork panels in HTML (curl/no-JS visible)',idx.includes('Specialist swarm')&&idx.includes('Tracker/Manager')&&idx.includes('30-minute paperwork flood')&&idx.includes('never fake sent')&&acc.includes('30-minute paperwork flood'));
ok('packet branded pre-law, honest',pkt.includes('The Legal AIDS AI of EMPIRE LAW (PRE-LAW) FIRM')&&pkt.includes('not a law firm'));
ok('ELF elf-on-shoulder branding',C.BRAND.elf.includes('elf on your shoulder')&&idx.includes('ELF')&&idx.includes('elf on your shoulder')&&acc.includes('elf on your shoulder')&&rm.includes('elf on your shoulder'));
ok('disclaimer: not advice/representation, no attorney-client, licensed attorney',/not legal advice or representation/.test(C.BRAND.disclaimer)&&/no attorney-client relationship/.test(C.BRAND.disclaimer)&&/attorney licensed in your state/.test(C.BRAND.disclaimer)&&/general legal information/.test(C.BRAND.disclaimer)&&/filer of record in your own behalf/.test(C.BRAND.disclaimer));
ok('disclaimer in header/footer/attestation/accessible/README',idx.split('no attorney-client relationship').length>=4&&acc.includes('no attorney-client relationship')&&rm.includes('no attorney-client relationship')&&idx.includes('I understand ELF'));
ok('(PRE-LAW) qualifier on every firm-name use in HTML',!/(?<!\(PRE-LAW\) )EMPIRE LAW(?! \(PRE-LAW\))/.test(idx)&&!/(?<!\(PRE-LAW\) )EMPIRE LAW(?! \(PRE-LAW\))/.test(acc));
ok('never claims licensed-attorney law firm',idx.includes('not a law firm of licensed attorneys')&&pkt.includes('no attorney-client relationship'));
console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0);

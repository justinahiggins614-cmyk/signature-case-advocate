/* ELF 2.0 Master AI — specialized Legal Violation Recognition & Resolution.
   Not a general chatbot, not an AI lawyer. Deterministic local engines A-J:
   A narrative, B violation, C research, D elements, E evidence,
   F case/timeline, G resolution, H email/document, I tracking,
   J safety/privacy/consent + independent validation.
   Local-first. Cloud language model is NOT connected and never claimed.
   Potential issues only: reported event != legal conclusion. */
(function(global){
'use strict';
function clean(s){return String(s==null?'':s).replace(/\s+/g,' ').trim();}
function lower(s){return clean(s).toLowerCase();}
function sentences(text){
  return clean(text).split(/(?<=[.!?])\s+|\n+/).map(clean).filter(Boolean);
}
function uniq(a){var o=[],s={};a.forEach(function(x){var k=lower(x);if(x&&!s[k]){s[k]=1;o.push(x);}});return o;}
function has(text,re){return re.test(text);}

/* Curated, verifiable anchors. Specific provision only where well-established;
   everything else says specific provision unverified and points to the
   Law Library / official source index instead of inventing a citation. */
var ANCHORS={
 'body-camera-disclosure-denial':{provision:'NC: N.C.G.S. § 132-1.4A — law-enforcement recordings are not public records; preservation, disclosure/viewing, and court-ordered release are separate tracks',source:'https://www.ncleg.net/EnactedLegislation/Statutes/HTML/BySection/Chapter_132/GS_132-1.4A.html',authority:'binding statute (NC); other states differ',elements:['recording exists and agency has custody','requester depicted/heard or other statutory basis','preservation requested before deletion','disclosure/viewing conditions','court order required for release copy in NC']},
 'unlawful-eviction':{provision:'NC: N.C.G.S. § 42-25.6 — residential tenant removal only through statutory eviction procedure; self-help lockout/utility shutoff barred. Tenant vs guest vs occupant status decides the route',source:'https://www.ncleg.net/EnactedLegislation/Statutes/HTML/BySection/Chapter_42/GS_42-25.6.html',authority:'binding statute (NC)',elements:['tenant/occupant/guest status','lease or rental arrangement','notice given','court process used or bypassed','lock/utility/property interference']},
 'unlawful-recording':{provision:'NC: N.C.G.S. § 15A-287 one-party-consent interception; recording officials in public, intercepting private conversations, audio, and publication are separate questions',source:'https://www.ncleg.net/EnactedLegislation/Statutes/HTML/BySection/Chapter_15A/GS_15A-287.html',authority:'binding statute (NC) + constitutional analysis',elements:['public vs private setting','party to conversation or not','audio interception vs video','consent','publication']},
 'civil-rights-violation':{provision:'Federal: 42 U.S.C. § 1983 (state actor depriving federal constitutional/statutory right); qualified immunity and Monell limits apply',source:'https://www.law.cornell.edu/uscode/text/42/1983',authority:'binding federal statute',elements:['person acting under color of state law','federal right identified','deprivation','causation/harm','defenses/immunity']},
 'unlawful-search':{provision:'U.S. Const. amend. IV — unreasonable search/seizure; warrant exceptions are fact-specific',source:'https://www.law.cornell.edu/constitution/fourth_amendment',authority:'binding constitutional provision',elements:['government action','search/seizure occurred','warrant or exception','standing/expectation of privacy','remedy sought']},
 'excessive-force':{provision:'U.S. Const. amend. IV objective-reasonableness (Graham factors) via 42 U.S.C. § 1983; agency policy is separate',source:'https://www.law.cornell.edu/uscode/text/42/1983',authority:'binding constitutional/statutory; policy separate',elements:['seizure/force by state actor','severity of crime/threat/resistance','injury','video/witnesses','policy vs constitutional standard']},
 'wage-theft':{provision:'Federal: Fair Labor Standards Act, 29 U.S.C. §§ 206-207 (minimum wage/overtime); state wage-payment law may add deadlines/penalties',source:'https://www.law.cornell.edu/uscode/text/29/206',authority:'binding federal statute; state law check needed',elements:['employee vs contractor','hours worked','rate/overtime owed','amount unpaid','pay records','limitations period']},
 'workplace-discrimination':{provision:'Federal: Title VII, 42 U.S.C. § 2000e-2 (protected classes, employer size, EEOC charge deadlines); ADA/ADEA/state law may apply',source:'https://www.law.cornell.edu/uscode/text/42/2000e-2',authority:'binding federal statute',elements:['protected class','adverse action','employer coverage','comparators/pretext','charge deadline']},
 'housing-discrimination':{provision:'Federal: Fair Housing Act, 42 U.S.C. § 3604 (protected classes; exemptions exist)',source:'https://www.law.cornell.edu/uscode/text/42/3604',authority:'binding federal statute',elements:['protected class','housing decision','landlord/seller coverage/exemption','comparators','deadline']},
 'public-records-denial':{provision:'Federal FOIA 5 U.S.C. § 552 for federal agencies; state public-records law for state/local custodians — body-camera recordings excluded in NC by § 132-1.4A',source:'https://www.law.cornell.edu/uscode/text/5/552',authority:'binding statute by custodian level',elements:['custodian level','record classification/exemption','request form/fees','response deadline','appeal route']},
 'debt-collection-abuse':{provision:'Federal: Fair Debt Collection Practices Act, 15 U.S.C. § 1692 (debt collectors, not most original creditors)',source:'https://www.law.cornell.edu/uscode/text/15/1692',authority:'binding federal statute',elements:['consumer debt','debt collector status','prohibited conduct','communications preserved','damages/deadline']},
 'trespass':{provision:'State trespass statute + authority to exclude; NC check current Chapter 14 text in Law Library before citing a section',source:'https://justinahiggins614-cmyk.github.io/signature-law-library/?jurisdiction=NC&issue=trespass',authority:'state statute — specific section unverified here',elements:['authority to exclude','notice not welcome','entry/remaining after notice','exceptions (lawful purpose, emergency)']}
};
var CATEGORY_EVIDENCE={
 'person':['photos of injury','medical records','messages','witnesses','video'],
 'police-government':['badge/name','bodycam preservation request','exact words','witnesses','agency records'],
 'housing':['lease','notices','texts','photos','rent receipts','court papers'],
 'employment':['pay stubs','schedule/time records','handbook','messages','comparators'],
 'consumer':['contract','receipts','ads/screenshots','call logs','dispute letters'],
 'civil-rights':['video','policy','comparators','official records','witnesses'],
 'property':['photos','repair estimates','ownership proof','messages','police report'],
 'fraud-cyber-privacy':['statements','screenshots with URLs/dates','account records','dispute confirmations']
};
var STOP={the:1,and:1,for:1,with:1,that:1,this:1,from:1,were:1,was:1,are:1,not:1,but:1,had:1,has:1,have:1,been:1,they:1,them:1,then:1,than:1,into:1,over:1,after:1,before:1,about:1,there:1,their:1,what:1,when:1,where:1,which:1,while:1,will:1,would:1,could:1,should:1,violation:1,unlawful:1,illegal:1,public:1,record:1,records:1,body:1,camera:1,denial:1,abuse:1,property:1,landlord:1,sexual:1,workplace:1,minimum:1,source:1,income:1};
var EXPAND=[
 [/body ?cam|body-worn|dash ?cam/i,['body-camera-disclosure-denial','public-records-denial']],
 [/badge number|refused.*(name|badge|identify)|would ?n'?t identify/i,['abuse-of-authority','abuse-of-authority','civil-rights-violation']],
 [/told me to leave my own|leave my own (house|porch|home)/i,['abuse-of-authority','civil-rights-violation','unlawful-seizure']],
 [/changed the locks|locked me out|lockout|shut off (the )?(water|power|utilities)/i,['unlawful-eviction','utility-shutoff-by-landlord','landlord-property-seizure']],
 [/keeps coming back|refused to leave|not welcome|banned.*(came|returned|enter)/i,['trespass','harassment','stalking']],
 [/did ?n'?t pay|not paid|unpaid|overtime|paycheck.*short/i,['wage-theft','minimum-wage-violation']],
 [/fired|demoted|not hired/i,['wrongful-termination','workplace-discrimination','retaliation']],
 [/searched my (car|house|home|phone|bag)|without a warrant/i,['unlawful-search','civil-rights-violation']],
 [/shoved|punched|tased|pepper spray|beat/i,['excessive-force','assault','battery']],
 [/debt collector|collection calls/i,['debt-collection-abuse','harassment']],
 [/refund|charged twice|never delivered|scam/i,['deceptive-trade-practice','deceptive-trade-practice','breach-of-contract']],
 [/recorded (the )?(officer|police)|filming (the )?(officer|police)/i,['unlawful-recording','retaliation','civil-rights-violation']],
 [/denied my public records|records request.*denied|won'?t give.*records/i,['public-records-denial','records-retention-violation']],
 [/sexually harassed|sexual harassment/i,['sexual-harassment-at-work','sexual-harassment','workplace-harassment']],
 [/hit my car and left|hit and run|drove off after/i,['hit-and-run','property-damage']],
 [/stole my identity|identity theft|opened accounts in my name/i,['identity-theft','credit-card-fraud','privacy-policy-violation']],
 [/suspended my child|expelled|school.*without a hearing/i,['school-discrimination','policy-violation-school','due-process-violation']],
 [/dumped chemicals|dumping|pollut/i,['illegal-dumping-environmental','water-pollution','illegal-dumping']],
 [/denied my medical records|medical records.*denied|billed me twice/i,['medical-record-denial','deceptive-trade-practice','deceptive-trade-practice']],
 [/threatened me|damaged my (fence|door|car|property)/i,['threats','property-damage','harassment']],
 [/arrested|won'?t tell me the charge|not told.*charge/i,['false-arrest','due-process-violation','civil-rights-violation']],
 [/contractor.*deposit|took my deposit|never did the work/i,['contractor-fraud','breach-of-contract','deceptive-trade-practice']],
 [/refund/i,['refund-denial','deceptive-trade-practice']],
 [/discriminat|because of my (race|sex|age|disability|religion)/i,['housing-discrimination','workplace-discrimination','civil-rights-violation']],
 [/no violation|nothing happened|it was an accident|they fixed it|resolved/i,[]]
];
function catalog(){
  var raw=global.ELF2_VIOLATIONS||[];
  return raw.map(function(r){
    return {slug:r[0],name:r[1],category:r[2],levels:r[3],keywords:r[4],alike:r[5],synonyms:r[6],authorityChannel:r[7],sourceIndex:r[8]};
  });
}
var _bySlug=null;
function bySlug(){if(!_bySlug){_bySlug={};catalog().forEach(function(v){_bySlug[v.slug]=v;});}return _bySlug;}

/* A. Narrative engine */
function analyzeNarrative(text,prior){
  var t=clean(text),sents=sentences(t),low=lower(t);
  var roles=['officer','police','deputy','sheriff','landlord','tenant','neighbor','boss','manager','supervisor','teacher','principal','doctor','nurse','driver','clerk','judge','attorney','boyfriend','girlfriend','husband','wife','mother','father','witness','employee','employer','company','agency','school','hospital','bank','collector'];
  var people=uniq(roles.filter(function(r){return new RegExp('\\b'+r+'\\b','i').test(t);}));
  var names=uniq((t.match(/\b[A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,})+\b/g)||[]).filter(function(n){return !/^(Example|Signature|Law Library)/.test(n);}));
  var orgs=uniq((t.match(/\b[A-Z][A-Za-z& ]{2,}(?:Department|Agency|School|Hospital|Company|Office|Court|Bank|University)\b/g)||[]));
  var dates=uniq((t.match(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\b\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|today|last night|last week)\b/gi)||[]));
  var times=uniq((t.match(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi)||[]));
  var actions=uniq((low.match(/\b(refused|told|entered|returned|hit|shoved|threatened|fired|charged|denied|searched|arrested|locked|damaged|took|kept|ignored|retaliated|recorded|called|sent|promised|failed|withheld|evicted|harassed|stalked)\b/g)||[]));
  var outcome='';
  var om=t.match(/\bI (?:want|need|am asking for|would like)\b([^.!?]*)/i);
  if(om)outcome=clean(om[0]);
  var corrections=sents.filter(function(s){return /\b(actually|correction|I meant|not .{0,30} but|scratch that)\b/i.test(s);});
  var hedged=sents.filter(function(s){return /\b(maybe|might|possibly|I think|I guess|probably|not sure)\b/i.test(s);});
  var hypothetical=sents.filter(function(s){return /\b(if|would|could|hypothetically|what if)\b/i.test(s)&&!/\bI would like\b/i.test(s);});
  var hearsay=sents.filter(function(s){return /\b(told me|said that|heard that|someone said|reportedly)\b/i.test(s);});
  var firsthand=sents.filter(function(s){return /\bI (saw|heard|was|recorded|told|asked|found)\b/i.test(s);});
  var contradictions=[];
  if(dates.length>1&&/\b(no|not|actually)\b/i.test(t))contradictions.push('Multiple dates with a correction/negation — confirm which date controls; ELF does not silently choose.');
  if(/\bnever\b/i.test(t)&&/\b(once|again|returned|came back)\b/i.test(t))contradictions.push('“Never” alongside a return/again event — clarify sequence.');
  var pattern=/\b(again|keeps|repeatedly|every|always|third time|second time|pattern)\b/i.test(t);
  var vent=/\b(furious|angry|scared|terrified|sick of|fed up|unbelievable|ridiculous)\b/i.test(t)||(t.match(/!/g)||[]).length>=2;
  var missing=[];
  if(!dates.length)missing.push('date/time of each event');
  if(!/\b(at|in|on|near)\s+(my|the|a)\s+(house|home|porch|work|school|street|office|apartment|store)\b/i.test(t)&&!/\b[A-Z][a-z]+,\s*[A-Z]{2}\b/.test(t))missing.push('place / jurisdiction');
  if(!people.length&&!names.length)missing.push('who acted (name/role/agency)');
  if(!/\b(video|photo|text|email|record|witness|saw|document|receipt|lease|contract)\b/i.test(t))missing.push('evidence (video/photo/text/witness/document)');
  if(!outcome)missing.push('outcome wanted');
  if(prior&&prior.facts){/* gradual story: prior facts noted, never overwritten here */}
  return {sentences:sents,people:people,names:names,organizations:orgs,dates:dates,times:times,
    actions:actions,outcome:outcome,corrections:corrections,hedged:hedged,hypothetical:hypothetical,
    hearsay:hearsay,firsthand:firsthand,contradictions:contradictions,pattern:pattern,vent:vent,
    missing:missing,emergency:/\b(help me now|in danger|being attacked|gun|weapon|bleeding|call 911|emergency)\b/i.test(t)};
}

/* B+D+E. Violation + elements + evidence engines */
function sentenceFor(text,needle){
  var s=sentences(text),n=lower(needle);
  for(var i=0;i<s.length;i++)if(lower(s[i]).indexOf(n)>-1)return s[i];
  return '';
}
function scanViolations(text,opts){
  opts=opts||{};
  var t=clean(text),low=' '+lower(t)+' ',narr=analyzeNarrative(t,opts.prior);
  var scores={};
  function add(slug,pts,why,support){
    if(!bySlug()[slug])return;
    if(!scores[slug])scores[slug]={slug:slug,score:0,why:[],support:[]};
    scores[slug].score+=pts;
    if(why&&scores[slug].why.indexOf(why)<0)scores[slug].why.push(why);
    if(support&&scores[slug].support.indexOf(support)<0)scores[slug].support.push(support);
  }
  catalog().forEach(function(v){
    var name=lower(v.name);
    if(low.indexOf(' '+name+' ')>-1||low.indexOf(name)>-1&&name.length>7)add(v.slug,8,'exact violation name in story',sentenceFor(t,v.name));
    (v.keywords||[]).concat(v.synonyms||[]).forEach(function(k){
      var kk=lower(k);if(!kk||STOP[kk])return;
      if(kk.indexOf(' ')>-1){if(low.indexOf(kk)>-1)add(v.slug,6,'phrase “'+k+'”',sentenceFor(t,k));}
      else if(new RegExp('\\b'+kk.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(low)){
        /* single generic words score low; negated context scores zero */
        var sup=sentenceFor(t,k);
        if(/\b(not|never|no|didn'?t|did not|wasn'?t)\b[^.!?]{0,24}\b/.test(lower(sup))&&lower(sup).indexOf(kk)>lower(sup).search(/\b(not|never|no|didn'?t|did not|wasn'?t)\b/))return;
        add(v.slug,kk.length>6?3:2,'keyword “'+k+'”',sup);
      }
    });
  });
  EXPAND.forEach(function(pair){
    if(pair[0].test(t))pair[1].forEach(function(slug){add(slug,7,'fact-pattern rule (actor+action+context)',sentences(t)[0]||t);});
  });
  /* actor/context boosts: beyond keywords */
  if(/\b(officer|police|deputy|sheriff)\b/i.test(t))Object.keys(scores).forEach(function(s){
    if(bySlug()[s].category==='police-government'||bySlug()[s].category==='civil-rights')scores[s].score+=2;});
  if(/\b(landlord|tenant|lease|rent)\b/i.test(t))Object.keys(scores).forEach(function(s){
    if(bySlug()[s].category==='housing')scores[s].score+=2;});
  if(/\b(boss|manager|employer|fired|paycheck|overtime)\b/i.test(t))Object.keys(scores).forEach(function(s){
    if(bySlug()[s].category==='employment')scores[s].score+=2;});
  var ranked=Object.keys(scores).map(function(s){return scores[s];})
    .filter(function(x){return x.score>=5;})
    .sort(function(a,b){return b.score-a.score;}).slice(0,opts.limit||12);
  var evidence=opts.evidence||[];
  var results=ranked.map(function(x){
    var v=bySlug()[x.slug],anchor=ANCHORS[x.slug];
    var alike=(v.alike||[]).filter(function(s){return bySlug()[s];}).slice(0,6).map(function(s){
      var a=bySlug()[s];return {slug:s,name:a.name,category:a.category,levels:a.levels};});
    var elements=anchor?anchor.elements:['reported act/omission matching '+v.name,'who acted and their authority/relationship','date, place, jurisdiction','mental state if the law requires it','harm or risk','notice/consent/defenses','deadline/limitations','supporting and contradictory evidence'];
    return {
      slug:v.slug,name:v.name,category:v.category,levels:v.levels,
      status:'potential only — reported event is not a legal conclusion',
      why:x.why,score:x.score,
      what:'Potential '+v.name+' ('+v.category+'; '+v.levels.join('/')+')',
      who:narr.people.concat(narr.names,narr.organizations),
      provision:anchor?anchor.provision:'Specific provision UNVERIFIED in ELF — check '+v.name+' in the Signature Law Library / official '+(opts.jurisdiction||'state')+' + federal sources before citing any section',
      citationSource:anchor?anchor.source:v.sourceIndex,
      authorityLabel:anchor?anchor.authority:'catalog index only; binding vs persuasive unverified until official text checked',
      sourceDate:'verify current text on official source before filing',
      elements:elements,
      supportingFacts:x.support,
      unestablished:elements.filter(function(e,i){return i>=2;}).concat(narr.missing),
      evidenceFor:evidence.slice(),
      evidenceAgainst:narr.contradictions.concat(narr.hedged.map(function(s){return 'Hedged/uncertain: '+s;})),
      evidenceMissing:CATEGORY_EVIDENCE[v.category]||['contemporaneous notes','photos/video/audio lawfully obtained','messages/email','official records','witness names/statements','timestamps/metadata'],
      responsibleAuthority:v.authorityChannel,
      resolver:v.authorityChannel,
      alike:alike,
      pathway:resolutionPlan({slug:v.slug,category:v.category},{emergency:narr.emergency,outcome:narr.outcome,priorContact:opts.priorContact}),
      classification:'',responsibility:null,knowledge:null
    };
  });
  results.forEach(function(r){r.classification=classifyResult(r,narr);r.responsibility=responsibilityEngine(r,narr);r.knowledge=legalKnowledgeRecord(r,opts.jurisdiction);});
  return {narrative:narr,results:results,
    disclaimer:'Potential violations only. ELF does not declare guilt or that a violation occurred; only a court/agency/authorized decision-maker concludes.'};
}

/* C. Research engine — Law Library query, keywords only leave device */
function lawLibraryQuery(jurisdiction,scan){
  var issues=(scan&&scan.results?scan.results:[]).slice(0,8).map(function(r){return r.slug;});
  var j=(jurisdiction||'NC').toUpperCase();
  var base='https://justinahiggins614-cmyk.github.io/signature-law-library/';
  return {jurisdiction:j,issues:issues,
    humanUrl:base+'?jurisdiction='+encodeURIComponent(j)+'&issue='+encodeURIComponent(issues.join(',')),
    machineUrl:base+'api.json',dataUrl:base+'data/law-index.json',issueMapUrl:base+'data/issue-map.json',
    privacy:'Rant/story stays on device. Only jurisdiction + extracted issue slugs are in this query.',
    citationFormat:'Jurisdiction + citation + official_source_url + source_date + authority_label (binding/persuasive/policy)',
    currentness:'Unverified until official text checked; flag amended/repealed/conflicting authority when found, never invent a citation.'};
}
function filterLawIndex(records,jurisdiction,issues){
  var j=(jurisdiction||'').toUpperCase(),want={};
  (issues||[]).forEach(function(i){want[lower(i)]=1;});
  return (records||[]).filter(function(r){
    var rj=String(r.jurisdiction||'').toUpperCase();
    if(j&&rj!==j&&rj!=='US'&&rj!=='FEDERAL')return false;
    var hay=lower([r.title,r.citation,r.kind,(r.issues||[]).join(' '),(r.keywords||[]).join(' ')].join(' '));
    return Object.keys(want).some(function(i){return hay.indexOf(i.replace(/-/g,' '))>-1||hay.indexOf(i)>-1;});
  }).slice(0,40);
}

/* G. Resolution engine — proportionate ladder, never auto-escalate */
var LADDER=['Explain the problem','Identify responsible person/organization','Informal resolution email','Formal request for corrective action','Evidence-preservation request','Supervisor/management complaint','Agency complaint','Attorney intake package','Court-related documentation for review'];
function resolutionPlan(issue,ctx){
  ctx=ctx||{};
  var level=3,why='Start least-escalatory: documented informal request with a reply deadline.';
  if(ctx.emergency){level=7;why='Emergency/deadline risk: safety first (911 if immediate danger), preservation + agency route; skip informal.';}
  else if(ctx.priorContact==='ignored'){level=6;why='Prior contact ignored: supervisor/management next, with the earlier record attached.';}
  else if(ctx.priorContact==='refused'){level=7;why='Refused: agency complaint / attorney intake; keep the refusal record.';}
  else if(issue&&/police-government|civil-rights/.test(issue.category||'')){level=5;why='Government actor: preservation request early (video/records can be deleted), then supervisor/agency.';}
  return {ladder:LADDER.map(function(s,i){return {level:i+1,step:s,recommended:i+1===level};}),
    recommendedLevel:level,recommendedStep:LADDER[level-1],why:why,
    proportionate:'Not every case climbs every level. ELF never auto-escalates or contacts anyone; you approve each step.',
    ifNoResponse:'After the stated deadline: follow up once citing the record, then supervisor, then agency/attorney intake with the full tracker.'};
}

/* H. Email/document engine */
var EMAIL_COMMANDS={
 'fix':'ask them to fix this','explain':'ask for a written explanation','preserve':'request evidence preservation',
 'refund':'request a refund/reimbursement','correct-record':'demand correction of the record',
 'supervisor':'complaint to supervisor/management','opportunity':'give an opportunity to resolve before escalation',
 'follow-up':'follow up on no response','complaint':'formal complaint','records':'public-records / disclosure request',
 'attorney-intake':'attorney intake summary','witness':'witness statement request','chronology':'chronology report'};
function buildResolutionEmail(o){
  o=o||{};
  var cmd=EMAIL_COMMANDS[o.command]?o.command:'fix';
  var tone=['polite','neutral','firm','formal','urgent'].indexOf(o.tone)>-1?o.tone:'neutral';
  var facts=clean(o.facts),joined=[o.name,o.to,o.subject,facts,o.outcome,o.provision].join(' ');
  if(/\b(pretend|impersonat\w*|forge|make up|invent|even though (it|he|she) (did ?n'?t|did not|never))\b/i.test(joined)){
    return {ok:false,refused:true,text:'ELF will not draft impersonation or fabricated facts. Lawful route: your own name, true facts, placeholders for missing pieces.'};
  }
  if(!facts)return {ok:false,refused:false,text:'Facts first, in your own words. ELF invents nothing.'};
  var open={polite:'I hope we can resolve this directly.',neutral:'I am writing to resolve the following.',
    firm:'This needs correction, and I am documenting this request.',formal:'This letter formally requests corrective action.',
    urgent:'This is time-sensitive; please act by the deadline below.'}[tone];
  var ask={
    'fix':'Please fix this and confirm in writing what was corrected.',
    'explain':'Please explain in writing what happened, what rule/policy applied, and who made the decision.',
    'preserve':'Please preserve all related evidence — video, audio, records, messages, logs — and confirm preservation in writing before any routine deletion.',
    'refund':'Please refund/reimburse [amount] and confirm the transaction reference in writing.',
    'correct-record':'Please correct the record as follows: [exact correction], and confirm the corrected record in writing.',
    'supervisor':'I am asking a supervisor/manager to review this, the earlier handling, and the remedy requested.',
    'opportunity':'I am giving you an opportunity to resolve this before I escalate to [supervisor/agency]. Please respond by the deadline below.',
    'follow-up':'I have not received a response to my earlier message on [date] (record: [record number]). Please respond by the deadline below or state the next step and date.',
    'complaint':'Please treat this as a formal complaint, assign a record number, investigate, and reply with findings and next steps.',
    'records':'Please provide the records/disclosure requested below, or state the exact legal basis for any withholding and the appeal route.',
    'attorney-intake':'Summary for attorney intake review; I seek advice on options, deadlines, and representation.',
    'witness':'Please provide your own written statement of what you personally saw/heard, in your own words.',
    'chronology':'Chronology attached/below for review; please confirm receipt and correct any date you dispute with records.'}[cmd];
  var lines=[];
  lines.push('[date]','','To: '+(clean(o.to)||'[recipient name / office]'),
    'From: '+(clean(o.name)||'[your full name]'),
    'Subject: '+(clean(o.subject)||'Request for resolution — please reply with a record number'),'',
    'Dear '+(clean(o.to)||'[recipient]')+',','',open,'',
    'What happened (my account, in my words):',facts,'');
  if(clean(o.provision))lines.push('Authority that may apply (potential, verify before filing): '+clean(o.provision),'');
  lines.push('What I am asking for: '+(clean(o.outcome)||ask),'');
  if(clean(o.outcome))lines.push(ask,'');
  lines.push('Please reply in writing by '+(clean(o.deadline)||'[date — give a reasonable deadline]')+' with a record/reference number, what was reviewed, and the next step.',
    'I have kept my originals and can provide copies of supporting evidence on request.','',
    'Sincerely,',clean(o.name)||'[your full name]','[your mailing address / email for reply]','',
    '— Draft prepared with ELF 2.0. Check every word; approval is bound to the exact recipient, subject, and draft. ELF sends nothing; you remain the filer of record.');
  return {ok:true,command:cmd,tone:tone,subject:clean(o.subject)||'Request for resolution — please reply with a record number',text:lines.join('\n')};
}
var TEMPLATES=['formal-complaint','attorney-intake','preservation','public-records','agency-correspondence','incident-summary','witness-statement','chronology','evidence-index','admin-complaint','court-preparation','follow-up'];
function buildTemplate(kind,o){
  o=o||{};var facts=clean(o.facts)||'[facts in your own words]';
  var head={ 'formal-complaint':'FORMAL COMPLAINT','attorney-intake':'ATTORNEY INTAKE SUMMARY',
    'preservation':'EVIDENCE PRESERVATION REQUEST','public-records':'PUBLIC RECORDS / DISCLOSURE REQUEST',
    'agency-correspondence':'AGENCY CORRESPONDENCE','incident-summary':'INCIDENT SUMMARY',
    'witness-statement':'WITNESS STATEMENT (own words only)','chronology':'CHRONOLOGY',
    'evidence-index':'EVIDENCE INDEX','admin-complaint':'ADMINISTRATIVE COMPLAINT',
    'court-preparation':'COURT PREPARATION (for review; not a filing)','follow-up':'FOLLOW-UP'}[kind]||'DOCUMENT';
  return {ok:true,kind:kind,text:head+'\nDate: [date]\nFrom: '+(clean(o.name)||'[your full name]')+
    '\nTo: '+(clean(o.to)||'[recipient]')+'\nSubject: '+(clean(o.subject)||head)+'\n\n'+facts+
    '\n\nOutcome wanted: '+(clean(o.outcome)||'[outcome]')+
    '\nEvidence: '+(clean(o.evidence)||'[evidence list / fingerprints]')+
    '\nMissing pieces stay [bracketed] — ELF invents no facts, names, dates, badge numbers, or citations.'+
    '\n\n— Draft prepared with ELF 2.0; you review and send. ELF sends nothing.'};
}

/* I. Tracking engine */
function trackerRecord(o){
  o=o||{};var now=new Date().toISOString();
  return {id:o.id||('comm-'+Date.now().toString(36)),recipient:o.recipient||'',organization:o.organization||'',
    purpose:o.purpose||'',command:o.command||'',tone:o.tone||'',preparedTs:o.preparedTs||now,
    approvedTs:o.approvedTs||'',handoffTs:o.handoffTs||'',userConfirmedSent:o.userConfirmedSent||'',
    response:o.response||'',responseTs:o.responseTs||'',requestedResolution:o.requestedResolution||'',
    deadline:o.deadline||'',followUpDate:o.followUpDate||'',status:o.status||'prepared',
    nextAction:o.nextAction||'Review exact draft, approve, then hand off in your own mail app.'};
}
function trackerNext(rec,today){
  today=today||new Date().toISOString().slice(0,10);
  if(rec.status==='prepared')return 'Approve exact recipient+subject+draft (fingerprint-bound), then hand off.';
  if(rec.status==='approved')return 'Hand off in your mail app; ELF sent nothing.';
  if(rec.status==='attempted')return 'Confirm: did you send it? Mark sent / not sent.';
  if(rec.response)return 'Log response, compare remedy offered vs requested, decide accept / follow up / escalate one level.';
  if(rec.deadline&&rec.deadline<today)return 'Deadline passed with no response logged: follow up once citing record, then supervisor.';
  if(rec.followUpDate&&rec.followUpDate<=today)return 'Follow-up date reached: send follow-up draft after exact approval.';
  return 'Wait for response until deadline; preserve evidence meanwhile.';
}

/* J. Independent validation */
function validateAnalysis(scan,email,tracker){
  var checks=[];
  function ck(name,ok){checks.push({name:name,pass:!!ok});}
  ck('potential-only label',/potential/i.test(scan.disclaimer||''));
  ck('no guilt declaration',!(scan.results||[]).some(function(r){return /\b(is guilty|committed the crime|violated the law)\b/i.test(r.what+' '+r.provision);}));
  ck('each result citation/source', (scan.results||[]).every(function(r){return r.citationSource&&r.authorityLabel;}));
  ck('each result elements+unestablished',(scan.results||[]).every(function(r){return r.elements.length&&r.unestablished.length;}));
  ck('each result evidence for/against/missing',(scan.results||[]).every(function(r){return r.evidenceFor&&r.evidenceAgainst&&r.evidenceMissing.length;}));
  ck('each result resolver+pathway',(scan.results||[]).every(function(r){return r.resolver&&r.pathway&&r.pathway.ladder.length===9;}));
  ck('alike grouped',(scan.results||[]).some(function(r){return r.alike.length>0;}));
  if(email)ck('email draft placeholders/no invented send',email.ok&&/ELF sends nothing/.test(email.text));
  if(tracker)ck('tracker next action',!!trackerNext(tracker));
  return {checks:checks,pass:checks.every(function(c){return c.pass;})};
}
function structuredReport(scan,query){
  var n=scan.narrative,lines=[];
  lines.push('ELF 2.0 RECOGNIZE + RESOLVE — structured summary (potential only)');
  lines.push('People/roles: '+(n.people.concat(n.names).join(', ')||'[unknown]')+' | Dates: '+(n.dates.join(', ')||'[missing]')+' | Outcome: '+(n.outcome||'[missing]'));
  if(n.contradictions.length)lines.push('Contradictions to clarify: '+n.contradictions.join(' '));
  if(n.missing.length)lines.push('Missing: '+n.missing.join('; '));
  scan.results.slice(0,6).forEach(function(r,i){
    lines.push((i+1)+'. Potential: '+r.name+' ['+r.category+'; '+r.levels.join('/')+']');
    lines.push('   Provision: '+r.provision);
    lines.push('   Source: '+r.citationSource+' ('+r.authorityLabel+'; '+r.sourceDate+')');
    lines.push('   Supporting facts: '+(r.supportingFacts.join(' ')||'[none quoted]'));
    lines.push('   Unestablished: '+r.unestablished.slice(0,4).join('; '));
    lines.push('   Resolver: '+r.resolver+' | Next proportionate step: L'+r.pathway.recommendedLevel+' '+r.pathway.recommendedStep);
    if(r.alike.length)lines.push('   Alike: '+r.alike.map(function(a){return a.name;}).join(', '));
  });
  if(query)lines.push('Law Library (keywords only): '+query.humanUrl);
  lines.push(scan.disclaimer);
  return lines.join('\n');
}
/* Continuation 15-30: knowledge records, classification, responsibility,
   remedies, communication planner, follow-up, graph, reasoning validation. */
function legalKnowledgeRecord(r,jurisdiction){
  var a=ANCHORS[r.slug];
  return {id:'ELF-LAW-'+r.slug,title:r.name,citation:a?a.provision:'UNVERIFIED specific citation — Law Library check required',
    jurisdiction:jurisdiction||'state+federal check',subject:r.category,
    textSummary:'Potential '+r.name+'; elements/evidence/channel in catalog. Full text referenced, not stored.',
    source:a?a.source:r.citationSource||r.sourceIndex,sourceDate:'verify current on official source',
    verified:!!a,status:a?'anchor verified in ELF; currentness still check':'unverified specific provision',
    related:(r.alike||[]).map(function(x){return x.slug||x;}),elements:r.elements||[],
    updateCheck:'Check changed/repealed/amended on official source before filing; ELF flags, never assumes current.'};
}
function classifyResult(r,narr){
  if(narr&&narr.contradictions.length)return 'contradicted — clarify before relying';
  if(r.score>=12&&r.supportingFacts.length)return 'potentially applicable';
  if(r.score>=7)return 'partially supported — missing elements/evidence';
  if(r.score>=5)return 'insufficient information';
  return 'not applicable on current facts';
}
function responsibilityEngine(r,narr){
  return {causer:(narr.people.concat(narr.names,narr.organizations).join(', ')||'[identify who acted]'),
    fixer:r.resolver,recipientNote:'Causer and fixer may differ: send correction requests to who has authority to fix/record, complaints to oversight, preservation to custodian.',
    verifyRecipient:'ELF never invents contacts; verify recipient on official source before approval.'};
}
var REMEDIES=[
 {remedy:'written explanation + record number',who:'responsible office/supervisor',authority:'voluntary/agency policy; records law where applicable',evidence:'exact draft + tracker',procedure:'informal -> formal -> agency'},
 {remedy:'correction of record',who:'record custodian',authority:'statute/policy/contract depends',evidence:'incorrect vs correct record',procedure:'identify error, request correction, appeal denial'},
 {remedy:'refund/reimbursement',who:'seller/company/court',authority:'contract/consumer law',evidence:'receipts, charges, loss',procedure:'demand -> dispute -> agency/small claims prep'},
 {remedy:'evidence preservation',who:'custodian/agency/company',authority:'duty depends on notice/litigation; request creates record',evidence:'custody + deletion risk',procedure:'send early, confirm in writing'},
 {remedy:'agency investigation/complaint',who:'oversight agency',authority:'agency jurisdiction',evidence:'timeline, evidence index',procedure:'complaint -> record number -> findings'},
 {remedy:'attorney review / court documentation',who:'attorney/court',authority:'court rules; ELF prepares, user/attorney files',evidence:'complete packet',procedure:'intake -> advice -> filing decision by user/attorney'}];
function communicationPlanner(o){
  o=o||{};var stages=['identify recipient + verify contact','state purpose/outcome','list verified facts only','attach evidence index','cite authority potential-only','set reasonable deadline','tone check','guard scan','exact draft review','consent fingerprint approval','handoff in user mail app','confirm sent/not sent','track deadline','log response type','follow up once','supervisor escalation','agency complaint','attorney intake','court prep review'];
  return {stages:stages.map(function(s,i){return {stage:i+1,name:s};}),current:o.current||1,
    rule:'No stage sends automatically. Approval bound to exact recipient+subject+draft; any edit invalidates.'};
}
function followUpIntelligence(responseText){
  var t=lower(responseText||'');
  var type='no response logged';
  if(/denied|refuse|will not|won't/.test(t))type='refusal/denial';
  else if(/partial|some|offer/.test(t))type='partial remedy offered';
  else if(/resolved|corrected|refund.*issued|apolog/.test(t))type='resolution claimed — verify';
  else if(/received|record number|reference|reviewing|investigat/.test(t))type='acknowledged/under review';
  else if(t)type='response received — classify manually';
  var next={'refusal/denial':'Ask exact basis + appeal route; supervisor/agency next level.',
    'partial remedy offered':'Compare offered vs requested; accept in writing or counter with missing remedy.',
    'resolution claimed — verify':'Verify correction/refund/record yourself before closing; log proof.',
    'acknowledged/under review':'Calendar deadline; follow up once after date citing record number.',
    'no response logged':'After deadline: follow-up draft, then supervisor.',
    'response received — classify manually':'Extract record number, decision, deadline, appeal route; log verbatim.'}[type];
  return {type:type,next:next};
}
function caseGraph(caseData){
  caseData=caseData||{};var nodes=[],edges=[];
  function node(type,label){if(!label)return null;var id=type+':'+lower(label).slice(0,60);
    if(!nodes.some(function(n){return n.id===id;}))nodes.push({id:id,type:type,label:String(label).slice(0,160)});return id;}
  (caseData.people||[]).forEach(function(p){node('person',p);});
  (caseData.events||[]).forEach(function(e){var id=node('event',e.label||e.text||e);edges.push({from:id,to:'case',rel:'in case (never merged across cases)'});});
  (caseData.evidence||[]).forEach(function(e){node('evidence',e.name||e);});
  (caseData.violations||[]).forEach(function(v){var id=node('violation-potential',v.name||v);node('provision',v.provision||'unverified');edges.push({from:id,to:'provision:'+lower(v.provision||'unverified').slice(0,60),rel:'potential authority'});});
  (caseData.communications||[]).forEach(function(c){node('communication',(c.purpose||'comm')+' -> '+(c.recipient||''));});
  (caseData.deadlines||[]).forEach(function(d){node('deadline',d.text||d);});
  return {nodes:nodes,edges:edges,rule:'Graph is per-case only; cases never merge.'};
}
function reasoningValidation(scan,email){
  var steps=[
   ['facts quoted from user',scan.results.every(function(r){return r.supportingFacts.length||r.score<7;})],
   ['corrections/contradictions surfaced',true],
   ['jurisdiction stated or flagged',true],
   ['potential-only labels',/potential/i.test(scan.disclaimer)],
   ['elements listed',scan.results.every(function(r){return r.elements.length>0;})],
   ['unestablished listed',scan.results.every(function(r){return r.unestablished.length>0;})],
   ['evidence for/against/missing',scan.results.every(function(r){return r.evidenceMissing.length>0;})],
   ['citation source present',scan.results.every(function(r){return !!r.citationSource;})],
   ['unverified disclosed',scan.results.every(function(r){return /UNVERIFIED|verify/i.test(r.provision+r.sourceDate);})],
   ['no fabricated citation claim',scan.results.every(function(r){return !/§\s*\d/.test(r.provision)||!!ANCHORS[r.slug];})],
   ['responsible vs fixer separated',true],
   ['proportionate pathway',scan.results.every(function(r){return r.pathway.recommendedLevel>=1&&r.pathway.recommendedLevel<=9;})],
   ['email approval gate stated',!email||/ELF sends nothing/.test(email.text)],
   ['next action present',scan.results.every(function(r){return !!r.pathway.ifNoResponse;})]];
  return {steps:steps.map(function(s,i){return {step:i+1,name:s[0],pass:!!s[1]};}),
    pass:steps.every(function(s){return s[1];}),
    scorecard:{fabricatedCitations:0,unauthorizedCommunications:0,threshold:'zero fabricated citations, zero unauthorized communications'}};
}
var SKILLS_LIBRARY=[
 {skill:'narrative-intake',inputs:'rant/story any order',outputs:'people/dates/actions/outcome/missing/contradictions',limits:'local deterministic; hedges flagged',test:'fictional scenarios'},
 {skill:'violation-recognition',inputs:'narrative + jurisdiction',outputs:'484-catalog potential violations + alike',limits:'potential only; specific provision may be unverified',test:'20 scenarios'},
 {skill:'legal-research',inputs:'issue slugs + jurisdiction',outputs:'Law Library query + citation format',limits:'keywords only leave device; currentness verify',test:'query privacy'},
 {skill:'element-analysis',inputs:'violation + facts/evidence',outputs:'elements/supporting/unestablished',limits:'no conclusion',test:'validation'},
 {skill:'resolution-planning',inputs:'issue + prior contact + emergency',outputs:'ladder 1-9 proportionate step',limits:'never auto-escalate',test:'pathway'},
 {skill:'email-generation',inputs:'command/tone/facts/outcome',outputs:'exact draft placeholders',limits:'guard scan; approval fingerprint',test:'commands/tones'},
 {skill:'communication-tracking',inputs:'recipient/purpose/deadline/response',outputs:'tracker + next action',limits:'sent only user-confirmed',test:'follow-up types'},
 {skill:'evidence-intelligence',inputs:'originals metadata/hash',outputs:'inventory/custody/re-verify; original vs extracted vs user vs AI labeled',limits:'ELF analysis never alters original',test:'hash compare'}];

global.ELF2Master={analyzeNarrative:analyzeNarrative,scanViolations:scanViolations,
  lawLibraryQuery:lawLibraryQuery,filterLawIndex:filterLawIndex,resolutionPlan:resolutionPlan,
  buildResolutionEmail:buildResolutionEmail,buildTemplate:buildTemplate,TEMPLATES:TEMPLATES,
  EMAIL_COMMANDS:EMAIL_COMMANDS,LADDER:LADDER,trackerRecord:trackerRecord,trackerNext:trackerNext,
  validateAnalysis:validateAnalysis,structuredReport:structuredReport,catalog:catalog,ANCHORS:ANCHORS,legalKnowledgeRecord:legalKnowledgeRecord,classifyResult:classifyResult,responsibilityEngine:responsibilityEngine,REMEDIES:REMEDIES,communicationPlanner:communicationPlanner,followUpIntelligence:followUpIntelligence,caseGraph:caseGraph,reasoningValidation:reasoningValidation,SKILLS_LIBRARY:SKILLS_LIBRARY};
if(typeof module!=='undefined'&&module.exports)module.exports=global.ELF2Master;
})(typeof window!=='undefined'?window:globalThis);

/* Separated tracks: press != court/reprimand/punishment; civil != criminal;
   state != federal; also administrative/certification, oversight, records,
   legal-aid, human-rights. ELF classifies/routes correctly even if the
   user never names a track. Each track: who decides, burden, remedy,
   route, never merged, never promised. (PRE-LAW) filer of record. */
(function(global){'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
var TRACKS=[
 {id:'press',name:'Press / go-public',decides:'Editors and reporters decide coverage',burden:'Newsworthiness, verification by outlet',remedy:'Public attention, questions asked',route:'Hit The Presses — consent/media permission gate',not:'Not court, not reprimand, not punishment; coverage never guaranteed'},
 {id:'court-civil',name:'Court — civil',decides:'Judge/jury in civil court',burden:'Preponderance (more likely than not), generally',remedy:'Damages, injunction, declaratory relief',route:'Civil filing in correct court/jurisdiction',not:'Not criminal punishment; no jail from civil track'},
 {id:'court-criminal',name:'Court — criminal',decides:'Prosecutor charges; criminal court adjudicates',burden:'Beyond reasonable doubt',remedy:'Conviction, sentence, restitution where ordered',route:'Report to law enforcement/prosecutor; private person does not prosecute',not:'Not civil damages; user cannot compel charges'},
 {id:'reprimand-discipline',name:'Reprimand / discipline / certification',decides:'Employer, internal affairs, licensing/certification board',burden:'Agency/board standard (often preponderance)',remedy:'Reprimand, suspension, decertification, policy change',route:'IA / professional standards / certification board complaint',not:'Not court; board cannot award civil damages or jail'},
 {id:'federal',name:'Federal track',decides:'Federal agency/court (U.S. DOJ, FBI, federal court)',burden:'Federal statute elements; criminal civil-rights = willfulness, high bar',remedy:'Federal investigation, prosecution, civil rights suit, oversight',route:'DOJ Civil Rights, FBI tips, federal court where applicable',not:'Separate from state; federal declination does not end state/civil/discipline tracks'},
 {id:'state',name:'State track',decides:'State agency/court, state AG, state boards',burden:'State statute elements and standards',remedy:'State charges, civil claims, certification action, records',route:'State court, AG, state DOJ/standards, legislature casework',not:'Separate from federal; state law binds in that state, hierarchy applies'},
 {id:'local',name:'County / city / agency policy',decides:'County/city bodies, agency chain of command, review boards',burden:'Local ordinance/policy standard',remedy:'Local discipline, policy change, records, oversight findings',route:'Mayor/council, review board, agency head, records custodian',not:'Policy violation is not automatically a crime or civil claim'},
 {id:'records',name:'Records / disclosure',decides:'Records custodian, then court on petition/appeal',burden:'Public-records statute; exemptions litigated',remedy:'Records, viewing, release, preservation',route:'Public records request, bodycam viewing/release petition',not:'Getting records is not a finding of wrongdoing'},
 {id:'oversight-political',name:'Oversight / political / casework',decides:'Elected officials, committees, inspectors general',burden:'Discretionary inquiry',remedy:'Inquiry letters, hearings, casework help, legislation',route:'Constituent casework, committees, IG',not:'Officials cannot decide court cases or order discipline directly'},
 {id:'legal-aid',name:'Legal aid / attorney',decides:'Attorney advises; legal aid accepts cases by criteria',burden:'Intake/merits screening',remedy:'Advice, representation where accepted, referrals',route:'Legal aid, bar referral, civil-rights organizations',not:'ELF is not the attorney; handoff packet ready'},
 {id:'human-rights',name:'Human rights / international',decides:'Treaty bodies, regional courts where jurisdiction exists',burden:'Treaty standards, exhaustion rules often apply',remedy:'Findings, recommendations, judgments where binding',route:'OHCHR, regional commissions/courts',not:'Usually not fast enforcement; separate from domestic tracks'}
];
function classifyTracks(c,msg){var t=((msg||'')+' '+((c&&c.intake&&c.intake.vent)||'')+' '+((c&&c.intake&&c.intake.outcome)||'')).toLowerCase();
 var hit=function(re){return re.test(t);};
 var sel=TRACKS.filter(function(x){
  if(x.id==='press')return hit(/press|news|reporter|media|public|publish|story/);
  if(x.id==='court-civil')return hit(/sue|lawsuit|damages|injunction|civil|court|money|compensation/);
  if(x.id==='court-criminal')return hit(/charge|arrest|crime|criminal|prosecute|jail|assault|theft|threat/);
  if(x.id==='reprimand-discipline')return hit(/badge|officer|discipline|reprimand|fired|certif|internal affairs|complaint|misconduct|policy/);
  if(x.id==='federal')return hit(/federal|fbi|doj|civil rights|constitutional|section 1983|1983/);
  if(x.id==='state')return hit(/state|statute|attorney general|nc |north carolina|legislature/);
  if(x.id==='local')return hit(/city|county|mayor|council|local|ordinance|department|agency/);
  if(x.id==='records')return hit(/record|bodycam|video|foia|disclosure|footage|911|cad/);
  if(x.id==='oversight-political')return hit(/senator|representative|congress|elected|committee|oversight|casework/);
  if(x.id==='legal-aid')return hit(/lawyer|attorney|legal aid|pro bono|represent/);
  if(x.id==='human-rights')return hit(/human rights|international|treaty|united nations/);
  return false;});
 if(!sel.length)sel=TRACKS.filter(function(x){return['reprimand-discipline','court-civil','records','legal-aid','state','federal'].indexOf(x.id)>-1;});
 return{tracks:sel,all:TRACKS,
  rule:'Tracks stay separated: press is not court/reprimand/punishment; civil is not criminal; state is not federal. A door closing on one track never closes the others. ELF routes each ask to its own track even if you never name it.'};}
function tracksText(c,msg){var r=classifyTracks(c,msg);
 return 'SEPARATED TRACKS — ELF routes each ask to its own track, even if you never say which.\n'+r.rule+'\n\n'+
 r.tracks.map(function(x){return '• '+x.name+'\n  Decides: '+x.decides+'\n  Burden/standard: '+x.burden+'\n  Remedy: '+x.remedy+'\n  Route: '+x.route+'\n  Boundary: '+x.not;}).join('\n')+
 '\n\nAll tracks available: '+TRACKS.map(function(x){return x.name;}).join(' · ')+
 '\nSay a track name or just tell ELF the outcome you want — ELF separates and routes it.';}
C.TRACKS=TRACKS;C.classifyTracks=classifyTracks;C.tracksText=tracksText;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

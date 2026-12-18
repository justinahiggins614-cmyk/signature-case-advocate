/* ELF Simulation Cases — fictional cases ELF checks a real case against.
   Applicable parts copy-paste ONLY with the user's own verified facts
   replacing every [BRACKET]. Fictional facts are never user facts.
   (PRE-LAW) information/organizing, not legal advice; filer of record. */
(function(global){
'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
function s(x){return String(x==null?'':x);}
var SIMS=[
['simulation-police-complaint-cases','Police complaint','police officer badge complaint internal affairs trespass force bodycam refused'],
['simulation-crime-victim-cases','Crime victim','victim crime stolen stole theft underwear clothing laundry petty assault robbed compensation restitution advocate'],
['simulation-domestic-violence-cases','Domestic violence','domestic violence partner abuse protective order restraining safety'],
['simulation-eviction-housing-cases','Eviction / housing','eviction landlord tenant rent lockout housing lease room renter'],
['simulation-criminal-defense-cases','Criminal defense','arrested charged court plea sentencing appeal warrant jail bond'],
['simulation-traffic-dui-cases','Traffic / DUI','traffic ticket dui dwi license speeding stop driving'],
['simulation-family-custody-cases','Family / custody','custody visitation child support divorce family children'],
['simulation-employment-wage-cases','Employment / wage','job fired wage paycheck employer workplace discrimination'],
['simulation-debt-consumer-cases','Debt / consumer','debt collector credit fraud scam refund consumer loan'],
['simulation-immigration-cases','Immigration','immigration deportation asylum visa detention removal'],
['simulation-civil-rights-cases','Civil rights','civil rights discrimination race disability religion rights'],
['simulation-records-bodycam-cases','Records / bodycam','records bodycam footage foia public records disclosure copy'],
['simulation-injury-insurance-cases','Injury / insurance','injury accident insurance claim denied medical damages'],
['simulation-probation-parole-cases','Probation / parole / jail','probation parole prison jail grievance inmate'],
['simulation-juvenile-school-cases','Juvenile / school','juvenile school student discipline suspension child court'],
['simulation-elder-disability-cases','Elder / disability','elder senior disability benefits accommodation guardian'],
['simulation-property-contract-cases','Property / contract','property boundary contract small claims neighbor title theft stolen underwear roommate'],
['simulation-press-public-cases','Press / public','press news public post town hall forum media'],
['simulation-government-benefits-cases','Government / benefits','benefits tax permit government office agency denial'],
['simulation-global-human-rights-cases','Global human rights','human rights international country treaty global']
].map(function(r){return{slug:r[0],title:r[1],keywords:r[2].split(' '),
 simulation:true,fictional:true,
 scenario:'SIMULATION (fictional): Simulated Person A has a '+r[1].toLowerCase()+' problem. Simulated Official B gives an unclear answer. Person A keeps dated notes, messages, and evidence references. No real person or event.',
 questions:['What happened, in your own words?','When and where exactly — address, city, state/country?','Who was involved?','What evidence and witnesses exist?','What harm followed?','What replies or record numbers came back?','What outcome and deadline?'],
 answer:'Hello, I am [YOUR NAME]. On [DATE AND TIME] at [PLACE, CITY, STATE/COUNTRY], [WHAT HAPPENED IN YOUR OWN WORDS]. I am asking for [SPECIFIC ACTION: review, records, preservation, hearing, correction, or written response]. My evidence is [EXHIBIT LIST]. Please confirm receipt in writing, give the official reference number, the handler name, and the deadline or next step. Contact me by [EMAIL/PHONE/MAIL]. I am the filer of record. Thank you.'};});
function matchSimulations(text){
 var t=' '+s(text).toLowerCase()+' ';
 return SIMS.map(function(sim){
  var hits=sim.keywords.filter(function(k){return t.indexOf(k)>=0;});
  return{sim:sim,score:hits.length,hits:hits};})
 .filter(function(r){return r.score>0;})
 .sort(function(a,b){return b.score-a.score;});}
function adaptSimulation(sim,c,user){
 var intake=(c&&c.intake)||{};var u=user||{};
 var facts={'[YOUR NAME]':u.name||intake.name||'',
  '[DATE AND TIME]':intake.eventDate||'',
  '[PLACE, CITY, STATE/COUNTRY]':intake.eventPlace||intake.place||'',
  '[WHAT HAPPENED IN YOUR OWN WORDS]':intake.vent||'',
  '[EMAIL/PHONE/MAIL]':u.email||intake.email||'',
  '[JAH-CASE]':(c&&c.displayReference)||''};
 var text=sim.answer;
 Object.keys(facts).forEach(function(k){if(facts[k])text=text.split(k).join(facts[k]);});
 return{text:text,remaining:(text.match(/\[[A-Z][^\]]*\]/g)||[]),
  rule:'Simulation source labeled fictional. Applicable parts copy-pasted only with your own verified facts replacing every [BRACKET]. Fictional names, dates, places and outcomes were never copied as your facts. Verify law/forms/contacts at official primary sources — UNVERIFIED until checked. Tracks stay separated: press, court, reprimand, civil, criminal, state, federal.'};}
function simulationCheck(c,user,query){
 var text=s(query)+' '+s(c&&c.intake&&c.intake.vent)+' '+s(c&&c.subject);
 var matches=matchSimulations(text);
 var lines=['🎭 Simulation check — fictional cases, checked against your real case.',
  'ELF keeps 30 simulation/law-identification sets (60 databases, 1,440 fictional records) across crimes, police, and every reason people deal with law. If a simulation fits, applicable parts copy-paste fully formed — with YOUR facts replacing every [BRACKET]. Fictional facts are never copied as your facts.'];
 if(!matches.length){lines.push('No simulation matched those exact words yet — not a dead end. Tell me who did what, where, and when, and I check again. Browse all: system.html#archive');}
 matches.slice(0,3).forEach(function(m,i){
  var a=adaptSimulation(m.sim,c,user);
  lines.push('','SIMULATION '+(i+1)+' (fictional): '+m.sim.title+' — matched: '+m.hits.join(', '));
  lines.push(m.sim.scenario);
  lines.push('Questions ELF asks: '+m.sim.questions.join(' '));
  lines.push('FULLY FORMED ANSWER, adapted — copy-paste after checking every word:');
  lines.push(a.text);
  if(a.remaining.length)lines.push('Still to fill with your verified facts: '+a.remaining.join(' '));
  lines.push('Database: https://justinahiggins614-cmyk.github.io/jah-databases/db/'+m.sim.slug+'/ (package-only awaiting merge/Pages until serving — stated honestly)');
  lines.push('Both sides, guilty or not: court/agency decides — ELF never declares guilt. Elements: act, intent, ownership/permission, identity, value, jurisdiction. Defenses/alternatives: mistake, permission, shared access, misidentification, no intent, moved not taken. Example pattern: someone stole my underwear — petty theft still turns on ownership, intent, identity and value, same as bigger theft; laundry/roommate/shared-home variants checked.');
  lines.push('Precedence pattern from real caseloads, generalized: past similar cases turn on proof, not item size. ELF retrieves actual precedent from primary sources for your jurisdiction, binding vs persuasive, UNVERIFIED until checked — no invented citations.');
  lines.push('How to move forward: preserve evidence/timeline, owner/value/witnesses, written ask for return or correction, report via legitimate channel for that place, records/preservation, Wave 1 direct, Wave 2 oversight, Wave 3 escalation/appeal, exact documents shown before sending, deadlines from official source, press separate on consent.');
  lines.push('Or not: no case yet, wait, drop, settle/mediate, accept return/apology, or do nothing — honest odds labeled speculation. Weak identity proof, shared access, permission, or tiny value can make filing weak; ELF says so plainly.');
  lines.push(a.rule);});
 lines.push('','Next: answer the questions, or say build the package and ELF drafts from your facts only. Nothing sends without your yes on the exact draft and recipient.');
 return{text:lines.join('\n'),matches:matches};}
C.SIMULATIONS=SIMS;C.matchSimulations=matchSimulations;
C.adaptSimulation=adaptSimulation;C.simulationCheck=simulationCheck;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

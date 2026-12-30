/* ELF conversational brain — runs on the phone, offline.
   Not a canned auto-response: it tracks topic, facts, mood and the last
   question asked; answers what was actually said; spots legal issues in
   the user's own words; asks ONE next question chosen from what is still
   missing; and turns enough facts into a summary + avenues + next step.
   Honest limit: this is an on-device conversational engine, not a cloud
   LLM. It never claims otherwise, never auto-sends, never declares guilt
   or legal conclusions. Deterministic core, probabilistic-style phrasing. */
(function(root){
'use strict';
var TYPOS={tresspass:'trespass','tres pass':'trespass',wirh:'with',vodeo:'video',cop:'officer',cops:'officers',wanna:'want to',gonna:'going to',idk:"i don't know",dunno:"don't know",bc:'because',cuz:'because',pls:'please',thx:'thanks',u:'you',ur:'your',im:"i'm",dont:"don't",cant:"can't",wont:"won't",didnt:"didn't",wasnt:"wasn't",isnt:"isn't",recieve:'receive',seperate:'separate',occured:'occurred',happend:'happened',evidance:'evidence',complant:'complaint',laywer:'lawyer',attorny:'attorney',landord:'landlord',landlrod:'landlord',tenent:'tenant',badgee:'badge',notise:'notice',evicton:'eviction',deposite:'deposit',warrent:'warrant',arrestd:'arrested'};
function norm(s){var t=' '+String(s||'').toLowerCase().trim()+' ';
 Object.keys(TYPOS).forEach(function(k){t=t.split(' '+k+' ').join(' '+TYPOS[k]+' ');});
 return t.trim().replace(/\s+/g,' ');}
function has(t,re){return re.test(t);}
function pick(arr,seed){return arr[Math.abs(seed)%arr.length];}

/* Legal issue spotting: pattern -> plain meaning + avenue + proof that matters */
var ISSUES=[
 {id:'police-conduct',re:/\b(officer|police|sheriff|deputy|trooper)\b.*\b(refused|wouldn't|won't|ignored|dismissed|laughed|yelled|threatened|told me to leave|did nothing|nothing.*do|no power)\b|\b(refused|declined).{0,20}badge\b|\bbadge refus\w*/,
  name:'officer conduct / failure to act',avenue:'agency Internal Affairs + chain of command; oversight/CRC; state standards after IA',
  proof:'badge numbers, bodycam preservation, exact words, witnesses who heard it'},
 {id:'trespass',re:/\btrespass|not welcome|banned|kept coming back|came back after|entered (my|the) (house|home|room)|walked in|broke in|breaking in\b/,
  name:'unwanted entry / trespass after notice',avenue:'police report + magistrate/DA referral; IA if officers refused to enforce notice',
  proof:'written notice that they were not welcome, texts revoking welcome, damage/photos, witnesses'},
 /* ELF hourly 2026-12-22 02:12: workers' comp is its own case — before
    this, "hurt at work, workers comp denied my claim" filed only as a
    reply/update in the reply ledger, "how do I appeal a workers comp
    denial?" got generic appeal deadlines, and "injured on the job,
    employer will not report it" spotted as assault + generic work/wages
    with a 911/police avenue. Own-case patterns only (I/my/me), placed
    before the generic assault issue so a work injury leads with the
    comp route (assault still spots too when someone attacked them);
    a coworker's denied claim and a home injury are not spotted, and
    faking a work injury stays refused by the fabrication guard. */
 {id:'workers-comp',re:/\bworkers'? comp(ensation)?\b[^.]{0,50}\b(denied|denial|rejected|refused|appeal|my claim|claim was|insurer|adjuster)\b|\b(denied|rejected|refused)\b[^.]{0,40}\b(my |the )?(workers'? comp(ensation)?|work injury) (claim|case|benefits?)\b|\bmy (workers'? comp(ensation)?|work injury|job injury) (claim|case|benefits?)\b|\bi (was|got|am) (hurt|injured) (at work|on the job|at my job)\b|\b(hurt|injured) (myself |my [a-z]+ )?(at work|on the job|at my job)\b|\bmy (work|job|workplace) injury\b|\b(employer|boss|company|supervisor|manager) (will not|won't|would not|wouldn't|refus\w* to|never|has not|did not|didn't) (report|file|turn in)\b[^.]{0,30}\b(my |the )?(injury|accident|workers'? comp|claim)\b|\b(light duty|work restrictions?)\b[^.]{0,50}\b(employer|boss|workers'? comp|denied|refus\w*)\b|\b(slipped|tripped|fell)\b[^.]{0,45}\b(at work|on the job|at my job)\b|\b(at work|on the job|at my job)\b[^.]{0,45}\b(slipped|tripped|fell)\b/,
  name:'workers comp / work injury (potential issue, not a conclusion)',avenue:'medical care first, then paper: report the injury to your employer in writing as soon as you can and keep proof — notice and claim deadlines are set by your state workers compensation law and missing them can kill an otherwise valid claim, so verify yours with the state workers compensation board/commission right away. Get the denial in writing with the exact reason (not work-related, late report, pre-existing, missed appointment, disputed treatment) and the appeal deadline on the letter; the working route is usually a hearing or mediation before that state board/commission, answering their stated reason with medical records that tie the injury to the job, the incident report, and witness names. Benefits in most states cover authorized medical treatment and part of lost wages while you cannot work, with more for permanent impairment — do not sign a settlement or release, or quit, without asking what rights it gives up. If a defective machine, a negligent driver, or another company caused it, a separate third-party claim may exist on top of comp. Retaliation for reporting an injury or filing is restricted in many states: document schedule cuts, write-ups, or firing after you file, with dates. If someone assaulted you at work, a police report is its own track too. A workers comp attorney or legal aid usually reviews free and fees are often state-regulated — ask before signing. Never type your Social Security number here or in any packet — last 4 digits only',
  proof:'written injury report to employer with date and proof you sent it, incident/accident report, medical records and work restrictions, denial letter with reason and appeal deadline, pay stubs showing lost wages, names of witnesses who saw it (initials here), photos of the hazard or equipment, every letter from the insurer/adjuster with dates'},
 {id:'assault',re:/\b(hit|beat|punched|kicked|attacked|assault|hurt me|injured|blood|bruise|choked|grabbed)\b/,
  name:'assault / physical harm',avenue:'911/police + medical care first; victim services; protective order; civil claim',
  proof:'photos of injuries, medical records, texts, witnesses, timeline'},
 {id:'confinement',re:/\b(locked (me|her|him|in)|(wouldn't|would not|will not|won't) let (me|her|him) (leave|out)|blocked the door|trapped|held against)\b/,
  name:'confinement / false imprisonment',avenue:'police + DA referral; protective order; civil claim',
  proof:'door/room damage photos, texts asking for help, witnesses who heard yelling'},
 {id:'damage',re:/\b(broke|broken|smashed|damaged|trashed|holes? in|kicked the door|destroyed)\b.*\b(door|wall|window|house|room|car|property)\b|\b(broke|smashed|destroyed|threw|kicked)\b[^.]{0,20}\b(my|the|his|her|their) phone\b|\bproperty damage\b/,
  name:'property damage',avenue:'police report; civil/small-claims; landlord-tenant if rental',
  proof:'before/after photos, repair estimates, who was present'},
 {id:'theft',re:/\b(stole|stolen|theft|robbed|took my|missing from my)\b/,
  name:'theft',avenue:'police report; civil claim; insurance if covered',
  proof:'what was taken, value, serial numbers/photos, who had access'},
 {id:'harassment',re:/\b(harass|stalking|following me|threaten(ed|ing)? me|keeps texting|won't stop (calling|texting|coming)|burn your|kill you|hurt you|coming for you|watch your back)\b/,
  name:'harassment / stalking / threats',avenue:'police; protective/no-contact order; preserve every message',
  proof:'screenshots with dates, call log, witnesses, pattern timeline'},
 /* ELF hourly 2026-12-22 00:12: habitability is its own case — before
    this, no-heat/mold/no-water/sewage filed as generic landlord-tenant
    with no repair-notice/inspector/escrow route, "can I withhold
    rent?" was misrefused as withholding a child, and asking ELF to
    shut off a tenant's heat was not refused. Fixed/working heat and
    a neighbor's unit never spot as the user's own case. */
 {id:'habitability',re:/\blandlord\b[^.]{0,50}\b(will not|won't|refus\w*|ignor\w*|has not|have not|never|not)\b[^.]{0,45}\b(fix|repair|send|replace|treat|address|plumber|repair requests?)\b|\b(no|without) (heat|hot water|running water|water|electricity|power)\b[^.]{0,50}\b(my|our|landlord|rental|apartment|unit|home)\b|\b(my|our) (apartment|rental|unit|home)\b[^.]{0,45}\b(no|without) (heat|hot water|running water|water|electricity|power)\b|\b(heat|furnace|boiler) (is |has been |was )?(out|broken|not working|dead)\b[^.]{0,50}\b(my|our|landlord|apartment|rental|unit|home)\b|\b(black )?mold\b[^.]{0,50}\b(my|our|apartment|bathroom|ceiling|wall|landlord|rental|unit)\b|\bsewage\b[^.]{0,50}\b(my|our|apartment|bathtub|bathroom|unit|home|backing up|backup)\b|\b(ceiling|roof) (is )?leak\w*\b[^.]{0,50}\b(my|our|landlord|apartment|rental|unit|home)\b|\b(burst|broken|leaking) pipe\b[^.]{0,50}\b(my|our|landlord|apartment|rental|unit|home)\b|\blandlord\b[^.]{0,40}\b(shut|turned|cut) off\b[^.]{0,30}\b(my|our|the) (water|power|electric\w*|gas|heat|utilities)\b|\b(bed ?bugs?|roaches|cockroaches)\b[^.]{0,50}\b(my|our|apartment|landlord|rental|unit)\b/,
  name:'habitability / landlord repair failure (potential issue, not a conclusion)',avenue:'put the repair demand in writing now and keep proof you sent it (email/text plus a dated letter if you can): what is wrong, since when, indoor temperature or photos if you can measure them, and a clear ask for repair by a date — verbal-only requests are hard to prove, and notice plus failure to fix is what most habitability remedies turn on. Call your city/county housing or code inspector and health department and ask for an inspection; an official violation report carries more weight than your word alone, and many places require minimum heat, running water, working plumbing/sewage, and a leak-free, pest-controlled unit. Safety first: gas smell, sparking, sewage flooding, or dangerous cold means get out and call 911, the fire department, or the utility emergency line as fits; never heat with an oven or unvented fuel heater indoors. Do NOT just withhold rent, repair-and-deduct, or move out on your own timing — some states allow rent escrow with the court, repair-and-deduct, or lease termination only after specific written notice and waiting periods, and skipping that exact procedure can become an eviction and debt record against you; tenant legal aid can confirm your state sequence before money moves. If the landlord shut off your water, power, gas, or heat to force you out, document it with dates/photos and treat it as urgent with code enforcement, legal aid, and court — in most states a landlord may not do that without a court order. Keep receipts for extra heating, hotel, plumbing, cleaning, or medical costs, and document any eviction threat or rent hike after you complain, because retaliation is restricted in many states. Privacy: never type your Social Security number, full account numbers, or full medical records here or in any packet',
  proof:'the lease (photo of repair/utility clauses), every written repair request with dates and proof sent, dated photos/video and thermometer readings, code/health inspection report, rent receipts, receipts for heating/hotel/cleaning/medical costs, landlord exact words and dates, names of anyone who saw the condition'},
 /* ELF hourly 2026-12-22 03:12: foreclosure is its own case — before
    this, "the bank is foreclosing on my house" and "I got a
    foreclosure notice, sale is next month" filed as bare facts with
    no issue and no sale-date route, and "how do I stop a foreclosure
    on my house?" bounced to online. Own-case patterns only (my/our/
    I/we); a neighbor foreclosure and a mortgage that is not in
    foreclosure are not spotted, and forging a deed stays refused by
    the fabrication guard. */
 {id:'foreclosure',re:/\b(bank|lender|mortgage company|loan servicer|servicer|hoa|homeowners association|county|tax office)\b[^.]{0,55}\bforeclos\w*\b[^.]{0,45}\b(my|our|me|us)\b|\b(my|our) (house|home|mortgage|property|condo)\b[^.]{0,45}\b(foreclos\w*|foreclosure sale|auction)\b|\b(i|we) (got|received)\b[^.]{0,30}\b(foreclosure|notice of (default|sale|foreclosure)|default notice)\b|\bmy foreclosure (notice|sale|hearing|auction|case)\b|\bforeclosure (notice|sale|hearing|auction)\b[^.]{0,45}\b(my|our|me|us)\b|\b(behind|late) on (my|our) (mortgage|house payments?|home loan)\b|\b(i am|i'm|we are) (behind|late)\b[^.]{0,35}\b(my |our |the )?(mortgage|house payments?|home loan)\b|\bnotice of default\b[^.]{0,45}\b(my|our|mortgage|house|home)\b|\b(mortgage|loan) (servicer|company)\b[^.]{0,55}\b(denied|refused|rejected)\b[^.]{0,35}\b(my |our )?(loan modification|modification|forbearance|repayment plan)\b/,
  name:'foreclosure / behind on mortgage (potential issue, not a conclusion)',avenue:'the sale date is the clock: read every notice for who is foreclosing (mortgage servicer, HOA, or tax office — the rules differ), the amount claimed to cure, and the exact sale or hearing date, and keep every envelope; state law controls whether this runs through a court or by notice-and-sale, and how much warning you get. Call the servicer named on your statement (not a number from a stranger letter) and ask in writing for loss-mitigation review: a complete application for a loan modification, forbearance, or repayment plan is what federal mortgage-servicing rules generally require many servicers to evaluate before a sale, and moving to sale while a timely complete application is pending (dual tracking) is restricted for many loans — send documents with proof, keep a log of every call (date, name, exact words), and appeal a denial in writing before its deadline. A HUD-approved housing counselor is free and can call the servicer with you; a CFPB complaint and your state attorney general consumer line are the escalation doors if the servicer loses documents or will not answer, and a written notice of error / request for information to the servicer address on your statement forces a documented response on many loans. Legal aid or a foreclosure-defense attorney the same week if a sale date is set — defenses and delays turn on exact notice, amounts, and state procedure, and bankruptcy can pause a sale through the automatic stay but has serious long-term costs, so that call is an attorney call, never a stranger. Scam guard: never pay anyone upfront to stop a foreclosure, never sign over your deed or a rent-back deal to save the house, and never stop opening mail — those are how equity gets stolen. If the sale already happened, ask the same week about redemption rights, surplus funds, deficiency claims, and move-out/eviction process, which vary by state. Never type your full loan number or Social Security number here or in any packet — last 4 digits only',
  proof:'every foreclosure/default/sale notice with envelopes and dates received, the mortgage statement naming the servicer, payment history and proof of payments made, loss-mitigation application and every document sent with proof and dates, denial or approval letters with appeal deadlines, call log (date, company, name, exact words), HOA or tax notices if they are the ones foreclosing'},
 /* ELF hourly 2026-12-22 04:12: vehicle repossession is its own case
    (queued 03:12) — before this, "the bank repossessed my car last
    night", "behind on my car payments, they will repo my truck", and
    "repossessed with my tools and medicine inside" filed as bare
    facts with no issue, and "how do I get my car back after
    repossession?" bounced to online. Own-case patterns only (my/our/
    me); a neighbor repossession and a car that was not repossessed
    are not spotted, and forging a title stays refused. */
 {id:'vehicle-repossession',re:/\b(repossess\w*|repo'?d|repo)\b[^.]{0,40}\b(my|our) (car|vehicle|truck|motorcycle|suv|van)\b|\b(my|our) (car|vehicle|truck|motorcycle|suv|van)\b[^.]{0,40}\b(repossess\w*|repo'?d)\b|\b(bank|lender|finance company|credit union|dealer|loan company)\b[^.]{0,50}\b(repossess\w*|repo)\b[^.]{0,40}\b(my|our|me|us)\b|\b(i|we) (got|received)\b[^.]{0,30}\b(repossession|notice of (repossession|disposition|sale))\b|\bmy repossession (notice|letter|case)\b|\b(behind|late) on (my|our) (car|vehicle|truck|auto) (payments?|loan|note)\b|\b(threaten\w*|going|coming) to (repossess|repo)\b[^.]{0,35}\b(my|our|me|us)\b/,
  name:'vehicle repossession / behind on car payments (potential issue, not a conclusion)',avenue:'act the same day, because the sale clock runs fast: call the lender named on your contract/statement (not a stranger number) and ask in writing for the exact amount to redeem the vehicle, whether your state or contract gives a right to reinstate by catching up payments plus fees, the date and place of any sale, and where and when you can retrieve personal property left inside — tools, medicine, documents, child seats are your property, so inventory them in writing and ask for a pickup appointment immediately; fees for storage/personal property vary by state, so ask what rule they rely on. General frame: for most auto loans the lender generally may repossess without a court order after default only if it does not breach the peace — forcing entry into a locked garage, threats, or continuing over your clear objection at the scene are the classic breach-of-the-peace complaint points, and some states require advance notice and a chance to cure before repossession, so the notices you did or did not get matter. Do not hide the vehicle, strip parts, use force against a repo agent, or pay a stranger upfront to stop it — those create new trouble. Before any sale you generally must get a notice of disposition stating how the sale will happen; the sale must be commercially reasonable, and afterward you are entitled to an accounting: surplus if it sold for more than the debt plus lawful costs, or a deficiency claim if it sold for less, which can be disputed if notice or sale was defective. Escalation doors: CFPB complaint and state attorney general consumer line for the lender/servicer, your state regulator that licenses repossession agents where one exists, and legal aid or a consumer attorney the same week if the car is already gone, notice never came, the peace was breached, or a deficiency is claimed; servicemembers have extra federal protections, and bankruptcy can pause a sale through the automatic stay but has serious long-term costs, so that is an attorney call. Check your credit report afterward for accuracy. Never type your full loan/account number or Social Security number here or in any packet — last 4 digits only',
  proof:'the retail installment contract/loan papers, payment history and proof of payments, every default/cure/repossession/disposition notice with envelopes and dates received, lender call log (date, company, name, exact words), photos/video of the repossession and any damage, inventory of personal property inside and every request to retrieve it, sale notice and post-sale accounting/deficiency letter'},
 /* ELF hourly 2026-12-22 06:12: child-support nonpayment is its own
    case (queued 03:12; 05:12 run execution-risk blocked, retried
    fresh) — before this, "my ex has not paid child support in six
    months", "the father of my kids is behind on child support", and
    "I am behind on child support" filed as bare facts with no issue,
    and "how do I enforce a child support order?" bounced to online.
    Own-case patterns only (my/me/I); a brother's case and support
    paid on time are not spotted, forging a pay stub stays refused. */
 {id:'child-support',re:/\b(my )?(ex|ex-husband|ex-wife|other parent|father|mother|dad|mom)\b[^.]{0,45}\b(has not|hasn't|have not|will not|won't|refus\w*|stopped|quit|never|not|behind|owes?)\b[^.]{0,35}\b(child support|support for (my|our) (kids|children))\b|\b(has not|hasn't|will not|won't|refus\w* to|stopped|never)\b[^.]{0,20}\bpay\w*\b[^.]{0,25}\bchild support\b[^.]{0,30}\b(my|me|our|us)\b|\b(father|mother|dad|mom) of (my|our) (kids|children|son|daughter)\b[^.]{0,45}\b(behind|owes?|has not|will not|refus\w*|stopped)\b|\bchild support\b[^.]{0,35}\b(arrears|behind|unpaid|not paid|owed to me)\b|\b(arrears|behind)\b[^.]{0,25}\bchild support\b[^.]{0,30}\b(my|me|i)\b|\b(i|we) (have not|haven't|has not|never|did not|didn't)\b[^.]{0,25}\b(received|got|seen)\b[^.]{0,25}\bchild support\b|\bmy child support (order|case|payments?)\b[^.]{0,40}\b(not|never|behind|arrears|enforce|owed)\b|\b(i am|i'm) behind on (my )?child support\b|\bi owe\b[^.]{0,25}\bchild support\b|\b(can ?not|can't) afford (my )?child support\b/,
  name:'child support not paid / arrears (potential issue, not a conclusion)',avenue:'first pin down whether a court or agency order exists, because the doors differ: with an order, unpaid support is arrears owed under that order, and the free first door in every state is the state/local child support enforcement agency (Title IV-D) — open or reopen a case there and ask for enforcement: income withholding from wages is the standard tool, and the agency can also pursue tax-refund intercept, bank levy, license suspension, liens, and contempt referral where the law allows; if the other parent moved states, ask the agency to register/enforce the order interstate rather than starting over. Keep your own ledger: order amount, due dates, every payment received with date and method, and the running arrears total — exact numbers carry the case, and interest on arrears applies in many states. Without an order yet, the route is establishing paternity if needed plus a support order through the agency or family court, with income information from both parents; support is generally calculated from state guidelines, not negotiated in texts. Two guards that protect you: do not withhold visitation because support is unpaid, and do not accept a side deal to drop arrears without asking the agency/court — arrears owed to the state for public assistance are not yours to forgive, and private arrears forgiveness usually needs court approval. If you are the parent who owes and income dropped, file for modification promptly: courts generally cannot retroactively erase arrears that already accrued, so every month you wait adds debt — keep paying what you can through the official channel so payments are credited, never cash with no receipt. Contempt/jail is a court call on willful nonpayment with ability to pay, never a threat to make yourself. Legal aid or a family-law attorney if contempt, interstate, paternity, or a large arrears balance is in play. Never type a child full name with birthdate, Social Security numbers, or full bank account here or in any packet — initials and last 4 digits only',
  proof:'the support order and any modifications, payment ledger (due dates, amounts due, amounts received with dates/method), agency case letters and arrears statements, pay/income information for both parents if known, messages where payment was promised or refused with dates, records of any direct payments with receipts'},
 /* ELF hourly 2026-12-22 07:12: FMLA / family-medical leave denial
    is its own case (queued 03:12) — before this, "my employer denied
    my FMLA leave" filed only as a reply/update in the reply ledger,
    "fired while on FMLA leave" and attendance points for FMLA days
    spotted only as generic work/wages, "how do I appeal an FMLA
    denial?" got generic appeal deadlines, and "what are my rights
    under FMLA?" bounced to online. Own-case patterns only (my/me/I);
    a coworker's denial and leave approved with return to work are
    not spotted, forging FMLA paperwork stays refused. */
 {id:'fmla-leave',re:/\b(my )?(employer|boss|supervisor|manager|company|hr)\b[^.]{0,50}\b(denied|denying|refus\w*|will not|won't|would not|rejected|not (let|allow)\w*|says? i (do not|don't|did not) (qualify|eligible)|counted|wrote me up|fired|terminated|demoted|cut my (hours|schedule))\b[^.]{0,50}\b(fmla|family (and )?medical leave|medical leave|maternity leave|paternity leave|parental leave|intermittent leave)\b|\b(denied|refused|rejected)\b[^.]{0,25}\bmy (fmla|family (and )?medical|medical|maternity|paternity|parental|intermittent) leave\b|\bmy (fmla|family (and )?medical|medical|maternity|paternity|parental|intermittent) leave\b[^.]{0,40}\b(denied|refused|rejected|not approved|interfer\w*|retaliat\w*)\b|\b(i was|i got|they) (fired|terminated|demoted|written up|wrote me up|disciplined)\b[^.]{0,40}\b(while on|on|after|for taking|because of|during)\b[^.]{0,25}\b(fmla|medical leave|maternity leave|paternity leave|parental leave|family leave)\b|\b(fired|terminated|demoted|disciplined)\b[^.]{0,30}\bfor (taking|using|asking for|requesting)\b[^.]{0,25}\b(fmla|medical leave|family leave|maternity leave|paternity leave)\b|\b(counted|counts|charged|points?|occurrence)\b[^.]{0,35}\b(my )?(fmla|medical leave|intermittent leave)\b[^.]{0,35}\b(attendance|against me|write.?up|discipline|points?)\b|\bmy (fmla|intermittent leave) (days?|absences?|time)\b[^.]{0,40}\b(counted|attendance|points?|wrote me up|discipline)\b|\b(i|we) (need|needed|asked for|requested|applied for)\b[^.]{0,30}\b(fmla|medical leave|family leave|maternity leave|paternity leave)\b[^.]{0,60}\b(denied|refused|will not|won't|do not qualify|don't qualify|not eligible|fired|written up)\b|\b(employer|boss|hr|company) says?\b[^.]{0,30}\bi (do not|don't|did not) (qualify|eligible)\b[^.]{0,30}\b(fmla|medical leave|family leave)\b|\bmy fmla (request|paperwork|certification|case)\b[^.]{0,40}\b(denied|refused|rejected|ignored|not approved)\b/,
  name:'FMLA / family-medical leave denied or punished (potential issue, not a conclusion)',avenue:'get the exact reason in writing first, because the fix depends on it — not eligible, not a qualifying reason, late or incomplete medical certification, or no notice are different fights. General federal frame: FMLA generally covers employers with 50 or more employees within 75 miles and employees with 12 months of service and 1,250 hours worked in the prior year, and gives up to 12 weeks of unpaid, job-protected leave in a year (26 weeks for military caregiver leave) for your own serious health condition, caring for a spouse, child, or parent with a serious health condition, or a new baby/placement — with group health coverage maintained and restoration to the same or an equivalent job. Your state may protect more people or pay part of the leave, and disability accommodation under the ADA or state law is a separate door if FMLA does not cover you, so do not stop at a bare "you do not qualify". Paper clocks that matter: the employer generally must give eligibility and rights-and-responsibilities notices within 5 business days of your request, you generally get at least 15 calendar days to return medical certification, incomplete certification generally gets 7 calendar days to cure after written notice of what is missing, and the designation notice generally comes within 5 business days — if they never gave those notices or never said what was missing, write that down with dates. Interference and retaliation are the core violations: denying or discouraging protected leave, counting FMLA absences as attendance points or occurrences, write-ups, demotion, schedule cuts, or firing for requesting or taking it. Working route: answer HR in writing (email so it is timestamped), cure any certification defect they identify through your provider, ask them to state the eligibility or qualifying-reason basis in writing, and keep every notice, form, and reply; you generally do not have to hand over full medical records or a diagnosis beyond the certification the law allows. Escalation doors: a complaint to the U.S. Department of Labor Wage and Hour Division (FMLA complaints generally must be filed within 2 years, 3 for a willful violation — verify your date, do not wait), your state labor agency for state leave law, and an employment attorney or legal aid the same week if you were fired, demoted, or written up. Do not quit in anger and do not sign a severance or release without asking what claims it gives up and what deadline applies. Never type your Social Security number or detailed medical records here or in any packet — dates, notices, and last 4 digits only',
  proof:'your leave request with date and proof you sent it, eligibility/rights-and-responsibilities notice, medical certification and any notice saying it was incomplete, designation or denial letter with the exact reason, attendance points/write-ups/discipline or termination writing with dates, pay and schedule records before and after leave, HR emails and call log (date, name, exact words), handbook leave policy'},
 /* ELF hourly 2026-12-22 08:12: security-deposit withholding is its
    own case (queued gap) — before this, "landlord kept my security
    deposit, never sent an accounting" and wear-and-tear charges filed
    only as generic landlord-tenant, a denial letter went to the reply
    ledger, and "how do I get my security deposit back?" got the
    generic avenue. Own-case patterns only; a neighbor's deposit and
    a full on-time return are not spotted, forging photos refused. */
 {id:'security-deposit',re:/\b(my )?(landlord|property manager|management company|leasing office|apartment complex)\b[^.]{0,55}\b(kept|keeping|keeps|withheld|withholding|will not|won't|would not|refus\w*|has not|have not|never|not|denied|charged|deduct\w*|took)\b[^.]{0,55}\b(my |our |the )?(security )?deposit\b|\b(my|our) (security )?deposit\b[^.]{0,50}\b(kept|withheld|never (returned|refunded|sent)|not (returned|refunded)|denied|charged|deduct\w*|gone|missing|forfeit\w*)\b|\b(kept|withheld|charged|deduct\w*|took)\b[^.]{0,30}\b(my|our) (security )?deposit\b|\b(never|not|no)\b[^.]{0,30}\b(deposit (accounting|statement|refund|return)|accounting for (my|the) deposit|itemized (statement|list|accounting))\b[^.]{0,40}\b(moved out|move.?out|landlord|deposit|me)\b|\b(moved out|move.?out)\b[^.]{0,60}\b(deposit|accounting)\b[^.]{0,40}\b(never|not|no|kept|withheld|still|waiting)\b|\bcharged\b[^.]{0,35}\bdeposit\b[^.]{0,45}\b(wear and tear|painting|carpet|cleaning|normal wear)\b|\bdeposit\b[^.]{0,40}\b(wear and tear|normal wear)\b|\b(i|we) (have not|haven't|never|did not|didn't)\b[^.]{0,30}\b(received|got|seen)\b[^.]{0,30}\b(deposit|accounting|refund)\b[^.]{0,35}\b(moved|landlord|lease)\b/,
  name:'security deposit kept / no accounting (potential issue, not a conclusion)',avenue:'start with the two clocks state law usually sets: the deadline after move-out for the landlord to return the deposit or send an itemized accounting of deductions, and your deadline to dispute it — both vary by state (often a few weeks), so pin down your state rule and count from the move-out and key-return date, and give or confirm your forwarding address in writing with proof, since several states run the clock from receiving it. General frame: deductions generally must be for unpaid rent, damage beyond ordinary wear and tear, or other amounts the lease and state law allow, with an itemized statement and, in many states, receipts or estimates — charging for normal wear (faded paint, worn carpet from ordinary living, minor scuffs) is the classic dispute point, and many states impose penalties, sometimes double or more, for a landlord who misses the deadline or withholds in bad faith, though that is state-specific and never a guarantee. Working order: (1) send one written demand with proof — deposit amount, move-in and move-out dates, forwarding address, the accounting or balance you are owed, and a reply-by date; (2) answer each deduction line by line with move-in/move-out photos, the walk-through checklist, rent ledger showing no balance, and cleaning receipts; (3) escalate to local housing/code or consumer-protection offices and mediation where offered, then small claims court, which is built for exactly this size of claim — legal aid or a tenant attorney can check your state penalty and fee rules first. Do not sign a release or accept a partial check marked paid in full until you know what it gives up, and never forge photos, receipts, or a walk-through — the true record carries harder. Never type your full bank account number here or in any packet — last 4 digits only',
  proof:'the lease deposit clause and deposit receipt, move-in and move-out photos/video with dates, walk-through checklist signed or sent, rent ledger and proof rent was current, key-return proof and forwarding-address writing, the landlord accounting/deduction letter with envelope and date received, cleaning and repair receipts, your written demand and proof you sent it'},
 /* ELF hourly 2026-12-22 09:12: protective-order violation is its
    own case — before this, "my ex violated the protective order and
    came to my house" and "showed up at my job despite the restraining
    order" filed with no issue spotted, and the question got a
    two-sentence generic. Own-case patterns only; a neighbor order,
    an expired order, and the user violating an order are not spotted
    as the protected party, forging an order stays refused. */
 {id:'protective-order-violation',re:/\b(violated|violates|violating|violation of|broke|breaking|ignored|ignoring|defied)\b[^.]{0,35}\b(my |the )?(protective|restraining|no[- ]contact|stay[- ]away|court) order\b|\b(protective|restraining|no[- ]contact) order\b[^.]{0,45}\b(violated|broken|ignored|still (texting|calling|coming|showing)|keeps (texting|calling|coming|showing))\b|\b(came|showed up|showing up|appeared|waiting|drove by|sat outside)\b[^.]{0,45}\b(despite|even though|after)\b[^.]{0,35}\b(protective|restraining|no[- ]contact|court) order\b|\b(keeps|keep|still|started)\b[^.]{0,25}\b(texting|calling|messaging|emailing|contacting|coming by|showing up)\b[^.]{0,50}\b(no[- ]contact|protective order|restraining order|order says)\b|\border says\b[^.]{0,30}\b(no contact|stay away|keep away)\b[^.]{0,60}\b(text\w*|call\w*|came|showed|messag\w*|contact\w*|outside|at my)\b|\b(texted|called|messaged|emailed|came to|showed up at|was outside)\b[^.]{0,40}\b(my (house|home|job|work|apartment|door)|me)\b[^.]{0,45}\b(protective|restraining|no[- ]contact) order\b/,
  name:'protective / no-contact order violated (potential issue, not a conclusion)',avenue:'safety first: if the person is present, coming, or threatening right now, call 911 (US; local emergency number elsewhere), get somewhere with other people, and do not engage, argue, or reply to messages — silence plus a paper trail carries harder than a back-and-forth. Then report every violation, not just the worst one: police can arrest for violating a protective or no-contact order in most states, so carry a copy of the signed order (paper and phone photo), show the exact term broken (stay-away distance, no contact, no third-party contact, surrender terms), and ask for the report or incident number and the officer name and badge before you leave. Two doors run at once: the criminal door (police report, prosecutor decides charges) and the court door (contempt or enforcement motion in the court that issued the order, plus asking to extend or strengthen it before it expires — calendar that expiry date now). Preserve proof in original form: screenshots showing the number or account and date/time, voicemails, call logs, doorbell or camera video saved outside the device, and names of anyone who saw the person; write your own log the same day (date, time, place, exact words, witnesses) and back it up somewhere the other person cannot reach. Give copies of the order to your workplace, school, or building security where that is safe, tell a trusted person your plan, and ask a local victim advocate or legal aid about safety planning, address-confidentiality programs, and whether the order includes firearm surrender in your state; a valid order is generally enforceable across state lines, so a move does not erase it. If police will not act, ask why in writing, note the exact words, and take the order plus your log to the prosecutor, magistrate, or issuing court and to an advocate the same week — a refusal is a fact to document, not the end. Never forge, backdate, or exaggerate an order or a violation; the true record is the weapon. Never type your Social Security number or a safe address you are hiding here or in any packet',
  proof:'the signed protective/no-contact order with every page and its expiry date, proof the other person was served or knew of it, your same-day log of each violation (date, time, place, exact words), original messages/voicemails/call logs with number and timestamps, camera or doorbell video saved off-device, witness names and contact details, police report or incident numbers for each report, photos of any damage or injury with medical records if treated'},
 /* ELF hourly 2026-12-22 10:12: medical surprise / balance bill is
    its own case — before this, "I got a surprise medical bill after
    emergency surgery, the anesthesiologist was out of network" filed
    only in the money ledger with no issue spotted, "the hospital
    balance billed me" filed as bare facts, and "how do I dispute a
    surprise medical bill?" bounced to online. Own-case patterns only;
    a neighbor bill and a bill covered/waived in full are not spotted,
    forging a bill stays refused. */
 {id:'medical-surprise-bill',re:/\bsurprise (medical |hospital )?bill\b|\bbalance bill(ed|ing)?\b|\b(hospital|doctor|anesthesiologist|radiologist|pathologist|provider|surgeon|emergency room|er)\b[^.]{0,50}\bout[- ]of[- ]network\b[^.]{0,50}\b(bill|charge|billed|charged)\b|\bout[- ]of[- ]network\b[^.]{0,40}\b(bill|charge)\b[^.]{0,50}\b(hospital|emergency|surgery|in[- ]network)\b|\b(got|received|sent me|billed me|charged me)\b[^.]{0,45}\b(medical|hospital) bill\b[^.]{0,60}\b(out[- ]of[- ]network|emergency|in[- ]network|insurance (denied|would not|won't|refused)|balance)\b|\bno surprises act\b[^.]{0,50}\b(bill|charge|my|me)\b|\bair ambulance\b[^.]{0,45}\b(bill|billed|charged)\b/,
  name:'medical surprise / balance bill (potential issue, not a conclusion)',avenue:'do not pay the first number and do not pay from an explanation of benefits (EOB) — an EOB is not a bill. Working order: (1) line the papers up side by side: the itemized bill (ask for it by name if you only got a summary), every EOB from your insurer, and any good-faith estimate; check for duplicate charges, services you never got, and wrong dates or codes, since plain billing errors are common. (2) Ask the No Surprises Act question in writing: since 2022 federal law generally bans balance billing and limits you to in-network cost-sharing for emergency care from out-of-network providers and facilities, for out-of-network providers (anesthesiology, radiology, pathology, and similar) treating you at an in-network facility, and for air ambulance — ground ambulance is the big federal gap, though some state laws cover more, so ask about your state rule too. If a provider claims you waived protection, ask for the signed notice-and-consent form; some services cannot be waived at all. (3) Dispute in writing with proof to both the biller and the insurer, ask the account be put on hold while disputed, and appeal any insurer denial inside the deadline on the letter — keep names, dates, and reference numbers for every call. (4) If they will not fix it: state insurance commissioner complaint, the federal No Surprises Help Desk through CMS, state attorney general consumer protection, and legal aid or a consumer attorney for large balances. Uninsured or self-pay: ask about the good-faith estimate dispute (generally when the bill is at least $400 over the estimate) and hospital financial assistance or charity care, which nonprofit hospitals must have a policy for. Do not put a disputed bill on a credit card or sign a payment plan that admits the full amount until the dispute is answered, and never forge a bill, EOB, or estimate — the true paper carries harder. Never type your full member ID, Social Security number, or detailed medical records here — dates, amounts, and last 4 digits only',
  proof:'the itemized bill and every summary bill with dates received, all insurer EOBs and denial or appeal letters, any good-faith estimate and any notice-and-consent waiver you signed, discharge or visit paperwork showing emergency care and facility, your written disputes with proof sent, call log with names/dates/reference numbers, financial-assistance application and answer if you applied'},
 /* ELF hourly 2026-12-22 11:12: HOA / condo association fine, lien,
    or assessment fight is its own case — before this, "my HOA fined
    me for parking and put a lien on my house" and "the homeowners
    association says I owe fines and will foreclose" filed as bare
    facts with no issue spotted, an HOA denial letter went to the
    reply ledger, and "how do I fight an HOA fine?" bounced to
    online. Own-case patterns only; a neighbor fine and a fine
    waived in full are not spotted, forging an HOA letter stays
    refused. */
 {id:'hoa-fine-lien',re:/\b(hoa|homeowners? association|home owners association|condo(minium)? association|community association|property owners association)\b[^.]{0,55}\b(fined|fining|fine|fines|lien|liens|assessment|assessments|dues|charged|charging|violation notice|foreclos\w*|sued|sue me|collections?|late fees?)\b|\b(fined|fine|fines|lien|assessment|assessments|dues)\b[^.]{0,45}\b(hoa|homeowners? association|condo(minium)? association|community association)\b|\b(hoa|homeowners? association|condo(minium)? association)\b[^.]{0,35}\b(put|placed|filed|recorded)\b[^.]{0,25}\blien\b|\bbehind on\b[^.]{0,30}\b(hoa|homeowners? association|condo(minium)? association)\b[^.]{0,25}\b(dues|assessments?|fines?|payments?)\b|\bowe\b[^.]{0,35}\b(hoa|homeowners? association|condo(minium)? association)\b|\bhoa\b[^.]{0,40}\b(says|claims|told me)\b[^.]{0,40}\b(owe|fine|lien|foreclos\w*|pay)\b/,
  name:'HOA / condo association fine, lien, or assessment (potential issue, not a conclusion)',avenue:'treat any lien or foreclosure date as a real clock, not a bluff, and do not ignore the letters while you fight the amount. Working order: (1) Get the paper that supposedly allows it: the recorded declaration/CC&Rs, bylaws, and rules, plus your state HOA or condominium statute — the association generally only has the fining, lien, and foreclosure power those documents and state law actually give it, and many states require written notice and a chance to be heard before a fine, cap fines, or limit whether fines (as opposed to assessments) can become a lien or be foreclosed at all. Ask in writing: which exact rule, which dates, what notice and hearing you were given, and an itemized ledger separating assessments, fines, late fees, interest, and attorney or collection fees, with how each payment you made was applied. (2) Dispute in writing with proof before any hearing or appeal deadline in the letter: attach photos, dates, approvals, or proof the condition was fixed, ask for the hearing the documents or statute provide, and ask that collection and foreclosure be held while the dispute is pending; keep copies of everything. (3) If the rule is being enforced against you but not others, or touches disability, race, religion, family status, or another protected trait, write down the comparisons and dates — selective-enforcement and fair-housing doors are separate from the fine itself, and an accommodation request should go in writing. (4) Escalate through the doors your state actually has: association records requests, mediation or ADR if the documents or statute require or offer it, any state HOA regulator or ombudsman, state attorney general consumer protection for deceptive collection, small claims or court for money wrongly charged or a lien that should be released, and a real-estate or consumer attorney or legal aid the same week if a lien is recorded, a sale is scheduled, or you are sued. Paying undisputed assessments while disputing fines, or paying under written protest, sometimes stops fees from growing — but get advice before signing any payment plan, release, or confession of the full balance, and never forge an HOA letter, ledger, or approval. Never type your full bank account number here — last 4 digits only',
  proof:'every HOA notice, fine letter, hearing notice, lien notice, and ledger with dates received, the declaration/CC&Rs, bylaws, and rules sections they cite, photos or records answering the alleged violation with dates, proof of payments and how they were applied, your written dispute and hearing request with proof sent, board or manager replies, records of how similar violations by others were treated if selective enforcement is claimed'},
 /* ELF hourly 2026-12-22 12:12: utility shutoff / disconnection is
    its own case — before this, "the power company shut off my
    electricity" and "I got a shutoff notice, disconnection date is
    Friday" filed as bare facts with no issue spotted, a denied
    payment plan went to the reply ledger, and "how do I stop a
    utility shutoff?" bounced to online. Own-case patterns only; a
    neighbor shutoff and service restored after payment in full are
    not spotted, a landlord shutoff stays habitability, forging a
    utility bill and bypassing a meter stay refused. */
 {id:'utility-shutoff',re:/\b(power|electric|electricity|gas|water|utility|utilities)\b[^.]{0,35}\b(company|provider|department|authority)?\b[^.]{0,40}\b(shut ?off|shutoff|disconnect\w*|turned off|cut off|termination notice|shutoff notice|disconnection notice)\b|\b(shutoff|disconnection|disconnect|termination) notice\b|\bmy (electricity|power|gas|water|utilities|utility service|electric service)\b[^.]{0,35}\b(shut ?off|disconnected|turned off|cut off|being disconnected)\b|\b(they|the utility|the company)\b[^.]{0,30}\b(will|going to|threaten\w* to) (disconnect|shut off|cut off|turn off)\b|\bbehind on\b[^.]{0,30}\b(electric|power|gas|water|utility|utilities)\b[^.]{0,20}\bbill\b|\bowe\b[^.]{0,40}\b(electric|power|gas|water|utility)\b[^.]{0,30}\b(disconnect\w*|shut ?off)\b|\butility\b[^.]{0,35}\b(denied|refused|rejected)\b[^.]{0,30}\b(payment plan|extension|assistance)\b|\bdisconnect(ed|ion)?\b[^.]{0,35}\b(my|me)\b[^.]{0,25}\b(electric|power|gas|water|service|utilities)\b/,
  name:'utility shutoff / disconnection (potential issue, not a conclusion)',avenue:'treat the disconnection date on the notice as a real clock and act the same day, especially with a baby, elderly person, or medical equipment in the home — if someone depends on powered medical equipment or heat in dangerous cold, say so to the utility and to emergency services first, safety before paperwork. Working order: (1) Call the utility and get names, dates, and reference numbers: exact amount to stop or restore service, exact deadline, whether a payment plan, extension, budget billing, or deposit alternative exists, and reconnection fees. Ask what notice and process your state requires — most states require written advance notice before residential disconnection and many limit shutoffs in extreme heat or cold, on weekends or holidays, or where a medical certificate from a doctor shows serious health risk, but the rules and temperatures vary by state and by utility type. (2) If the bill is wrong — already paid, estimated or spiked usage, wrong meter or address, someone else account — dispute it in writing with proof and ask that disconnection be held while the disputed amount is investigated; many states bar disconnecting over a genuinely disputed amount if you pay the undisputed part, so ask that question by name. Keep every bill, notice, payment confirmation, and meter photo with dates. (3) Money doors that are real: LIHEAP energy assistance through your state or local community action agency, utility hardship or charitable funds, Salvation Army and similar local aid, and 211 for local help; a payment plan you can actually keep beats a promise you cannot, because a broken plan can speed the next shutoff. (4) If the utility will not follow its own rules: state public utilities commission or public service commission complaint for regulated electric and gas, city council or utility board for a municipal water or power system (different door, and government utilities can carry due-process notice rights), state attorney general consumer protection, and legal aid the same week if service is already off, a medical risk exists, or a landlord is involved — a landlord shutting off your utilities to force you out is a separate habitability and self-help eviction case, tell me that plainly. Never bypass or tamper with a meter, reconnect service yourself, or forge a bill or payment proof — that turns a bill fight into a theft or fraud charge. Never type your full account number here — last 4 digits only',
  proof:'every shutoff, disconnection, and termination notice with dates received and the stated disconnection date, the bills showing amount and usage period, payment confirmations and bank records for any amount already paid, meter photos with dates if usage is disputed, medical certificate if health risk is claimed, notes of every utility call with names, dates, reference numbers, and what was promised, assistance or payment-plan applications and answers'},
 /* ELF hourly 2026-12-22 13:12: expungement / record sealing is
    its own case — before this, a dismissed arrest still showing on
    background checks filed as bare facts with no issue spotted, a
    denied expungement petition went to the reply ledger, and "how
    do I expunge my criminal record?" bounced to online. Own-case
    patterns only; another person record and a record already
    expunged and cleared in full are not spotted (still showing
    after expungement IS spotted), forging a court order stays
    refused. */
 {id:'expungement',re:/\b(expung\w*|seal\w*|clear\w*|clean slate|set aside)\b[^.]{0,45}\b(my|record|arrest|conviction|charge|charges|case|petition)\b|\bmy\b[^.]{0,35}\b(expungement|record sealing|sealing petition|pardon application)\b|\b(expungement|sealing|clean slate)\b[^.]{0,35}\b(petition|application|denied|rejected|hearing|eligible|eligibility)\b|\b(old|prior|past)\b[^.]{0,25}\b(arrest|conviction|felony|misdemeanor|charge|record)\b[^.]{0,60}\b(background check|showing up|shows up|losing jobs|denied (a )?(job|housing|apartment)|expung\w*|seal\w*)\b|\bcharges?\b[^.]{0,30}\b(dismissed|dropped|nolle|not guilty|acquitted)\b[^.]{0,60}\b(background check|showing up|shows up|expung\w*|seal\w*|clear\w*)\b|\b(arrest|conviction|felony|misdemeanor|criminal record)\b[^.]{0,50}\b(showing up|shows up|still showing|on my background check|losing (me )?jobs|denied (a )?(job|housing|apartment))\b|\bapply\w*\b[^.]{0,25}\bfor (a )?pardon\b|\bseal my record\b|\bclean (my|the) record\b|\b(my|the) (record|arrest|conviction)\b[^.]{0,30}\b(expunged|sealed|cleared)\b/,
  name:'expungement / record sealing / clean slate (potential issue, not a conclusion)',avenue:'the name and the power differ by state — expungement, sealing, set-aside, clean slate, and pardon are different doors with different effects, and no one can honestly promise your record qualifies until the exact disposition is read. Working order: (1) Get the paper first: a certified disposition for every arrest or case (charge, date, court, case number, final outcome), your state criminal history, and if needed an FBI Identity History Summary, so you are petitioning against what actually exists and not a background-check company summary. (2) Eligibility is decided by facts like these: dismissed, acquitted, no-billed, or diversion-completed cases are usually the strongest; convictions depend on offense type, how long since sentence, probation, fines, fees, and restitution were fully completed, any waiting period, new or pending cases, and how many prior expungements your state allows. Some states now clear eligible records automatically under clean-slate laws — ask whether yours already did before paying anyone. (3) File where the case lived: usually a petition in the court of the arrest or conviction, a separate filing for each county or state, notice to the prosecutor, sometimes a hearing if the state objects, and a filing fee with a fee-waiver or legal-aid door if you cannot pay. Legal aid, public defender expungement clinics, and court self-help centers do this routinely and often free — beware anyone guaranteeing results or demanding large upfront payment. (4) A federal conviction is different: there is generally no broad federal expungement statute for convictions, so the main door is a presidential pardon through the U.S. Department of Justice Office of the Pardon Attorney, with only narrow court relief in special situations. Juvenile records are their own system with their own sealing rules. (5) Know the limits before you answer applications: an order usually lets you answer many private employer and housing questions as state law allows, but courts and law enforcement may keep access, and immigration, firearm, professional-license, security-clearance, and some federal forms may still require disclosure — answer the exact question asked, never guess, and get advice where disclosure is required. If a private background-check company still reports a cleared record, dispute in writing with a copy of the signed order; consumer reporting law generally requires accuracy and a reinvestigation. If a petition was denied, read the stated reason first: wrong form, unpaid balance, waiting period not met, or ineligible offense each has a different cure, and appeal, reconsideration, or refiling clocks can be short. Never forge a court order, disposition, or clearance letter, and never type your full Social Security number here',
  proof:'certified disposition for every arrest or case with charge, court, case number, and final outcome, proof sentence, probation, fines, fees, and restitution were completed with dates, state criminal history and any background-check report showing the record, any prior expungement or sealing orders, the denied petition and denial order with its stated reason and date if one exists, job or housing denial letters naming the record'},
 /* ELF hourly 2026-12-22 14:12: wage garnishment / bank levy is
    its own case — before this, garnished wages filed only as a
    generic civil-lawsuit/workplace lead with no exemption route,
    an IRS or state bank levy and a frozen account spotted nothing,
    and "how do I stop a wage garnishment?" answered with served-
    lawsuit information. Own-case patterns only; another person
    garnishment and a garnishment released after payment in full
    are not spotted, forging a pay stub stays refused. */
 {id:'garnishment-levy',re:/\bgarnish\w*\b[^.]{0,45}\b(my|me|wages|paycheck|pay|bank|account|check|social security|ssi|ssdi|disability|pension|retirement)\b|\b(my|the) (wages|paycheck|pay|bank account|account|check)\b[^.]{0,40}\b(garnish\w*|levied|frozen|seized|taken)\b|\bgarnishment\b[^.]{0,35}\b(order|notice|writ|against me|on my|of my|denied|released)\b|\bwrit of (garnishment|execution)\b|\bclaim of exemption\b|\bexemption claim\b[^.]{0,30}\b(denied|rejected|filed)\b|\b(irs|state|tax|creditor|collector|court|sheriff|they|bank)\b[^.]{0,35}\b(levied|froze|frozen|seized|garnished)\b[^.]{0,35}\b(my|bank account|account|wages|paycheck)\b|\blevy\b[^.]{0,35}\b(my|bank account|account|wages|paycheck)\b|\btaking\b[^.]{0,30}\b(out of my (paycheck|pay|wages)|my wages)\b[^.]{0,40}\b(debt|judgment|creditor|collector|tax)\b/,
  name:'wage garnishment / bank levy (potential issue, not a conclusion)',avenue:'the exemption clock is the emergency — in many states you have only days from notice to file a claim of exemption, so get the paper first and act the same week: the garnishment or levy order, who issued it (court judgment, IRS or state tax, child support, student loan), the case number, the total claimed, and how much is being taken each paycheck or from the account. Working order: (1) Check the amount against the federal floor: for most consumer-debt judgments, federal law (Consumer Credit Protection Act) generally caps wage garnishment at the lesser of 25% of disposable earnings or the amount above 30 times the federal minimum wage per week, and your state may protect more — a few states bar most wage garnishment entirely. Child support, taxes, and federal student loans follow different, higher caps, so name which kind yours is before anyone quotes you a percentage. Your employer generally cannot fire you for one garnishment. (2) Claim every exemption that fits, in writing, before the deadline on the notice: head-of-household and low-income exemptions, a protected minimum bank balance, and exempt income — Social Security, SSI, VA benefits, and most federal benefits are generally protected from ordinary creditors, and banks must automatically protect two months of directly deposited federal benefits in an account. If protected money was taken anyway, dispute it in writing with benefit letters and statements showing the source. (3) Attack the root if it is wrong: never served or never knew of the lawsuit (motion to set aside/vacate), wrong person, already paid, judgment too old or expired, amount inflated with fees — the clerk file and the judgment itself decide, not the collector summary. (4) Tax levies are their own door: the IRS generally must give notice of intent to levy and a chance for a Collection Due Process hearing first, a bank levy is usually held about 21 days before the money leaves, and release or return can be asked for hardship, an installment agreement, an offer in compromise, or currently-not-collectible status; the Taxpayer Advocate Service is the escalation door. State tax levies have their own notice and appeal rules — read the notice. (5) Stop-the-bleeding options to price with legal aid or a consumer/bankruptcy attorney the same week: negotiated payment plan or lump-sum settlement in writing, a court payment order where your state offers one, and bankruptcy, whose automatic stay generally stops most garnishments and levies at once (child support and some taxes are exceptions). Never hide money or assets, quit a job to dodge a lawful order, or forge a pay stub or exemption claim — that turns a debt fight into fraud. Never type your full bank account or Social Security number here — last 4 digits only',
  proof:'the garnishment or levy order and every notice with dates received and the exemption deadline, the judgment or tax notice behind it with court or agency and case number, pay stubs showing gross, deductions, and the exact amount taken each period, bank statements showing what was frozen or taken and the source of the funds (benefit deposits especially), benefit award letters for Social Security, SSI, VA, or pension income, any claim of exemption filed and the answer, proof of payment or settlement if the debt was already paid'},
 /* ELF hourly 2026-12-22 15:12: probation / parole violation is
    its own case — before this, an alleged violation, a failed or
    missed drug test, and a revocation hearing spotted nothing, a
    fees amount swallowed the route into the money ledger, and
    "what happens at a probation violation hearing?" bounced
    online. Own-case patterns only; another person violation and
    probation completed and discharged are not spotted, forging a
    drug test result stays refused. */
 {id:'probation-violation',re:/\b(i am|i'm|im) on (probation|parole)\b|\bmy (probation|parole)( officer| violation| hearing| conditions| terms| fees)?\b[^.]{0,45}\b(violat\w*|revok\w*|revocation|failed|missed|dirty|clean|positive|hearing|extended|warrant|arrested|jailed|fees|appointment|report|drug test|test)\b|\b(probation|parole) (violation|revocation|officer)\b[^.]{0,40}\b(my|me|hearing|notice|filed|against me|missed|failed|revok\w*|says|said)\b|\bviolat\w*\b[^.]{0,30}\b(my )?(probation|parole)\b|\b(probation|parole) was (revoked|extended)\b|\brevocation hearing\b[^.]{0,35}\b(my|probation|parole)\b|\b(failed|missed|positive|dirty)\b[^.]{0,30}\b(drug test|urine test|test)\b[^.]{0,35}\b(probation|parole|officer)\b|\bmissed\b[^.]{0,30}\b(probation|parole) (appointment|report|meeting|check-in)\b|\b(probation|parole) officer\b[^.]{0,40}\b(says|said|filed|violated|revoke|warrant|arrest)\b|\b(probation|parole) fees\b[^.]{0,50}\b(officer|violat\w*|owe|behind)\b|\bofficer says i violated\b/,
  name:'probation / parole violation (potential issue, not a conclusion)',avenue:'treat the hearing date and any warrant as the clock — do not miss a report, test, or hearing while you fight the allegation, because a new miss becomes a new violation. Working order: (1) Get the exact paper: the violation report or petition naming each condition you allegedly broke, the dates, and the evidence claimed (test result, missed appointment, unpaid fees, new arrest, travel, curfew, treatment), plus your written conditions and the sentencing or parole order. An officer saying you violated is an allegation, not a finding. (2) Know the two kinds: a technical violation (missed report, failed test, unpaid fees, missed treatment) is different from a new criminal charge, and many states now cap or bar prison for technical violations and require graduated sanctions first — ask which kind yours is and what sanction range actually applies before anyone tells you the worst case. (3) Hearing rights are real but narrower than a trial: generally written notice of the claimed violations, a hearing before a neutral decision-maker, a chance to be heard and present witnesses and documents, and a written statement of the evidence relied on and reasons. The standard of proof is usually lower than beyond a reasonable doubt, and whether you get a court-appointed lawyer depends on the state and whether prison is on the table — ask the court in writing early, and get a criminal defense attorney or public defender the same week if revocation or jail is possible. If you are held in custody, ask about a preliminary hearing and bond or release pending the revocation hearing, and their deadlines. (4) Build the answer condition by condition: proof you reported or called ahead, work or medical records, treatment attendance, payment receipts or proof you cannot pay (inability to pay is different from refusing — bring income and expense proof), prescription records for a test that may read positive, and a request for confirmatory lab testing and the chain of custody if a drug test is disputed. Do not discuss a new criminal charge with the officer or in writing without a lawyer. (5) Price the outcomes honestly with counsel: dismissal of the violation, a warning or graduated sanction, added conditions, extended supervision, a short jail sanction, or full revocation and the suspended sentence — compliance proof and a concrete plan (treatment, payment schedule, reporting fix) move that decision. If supervision was revoked, ask about appeal or reconsideration deadlines at once; they are short. Never fake or substitute a drug test, forge a treatment or attendance letter, abscond, or miss court to dodge a warrant — each turns a fightable allegation into a new charge. Never type your full Social Security number here',
  proof:'the violation report or petition with each condition and date alleged, your written probation or parole conditions and sentencing or release order, the hearing notice and any warrant or custody papers, drug test results with lab and chain-of-custody records and prescription records, reporting logs, call records, and appointment notices, treatment attendance records, fee ledger and payment receipts plus income and expense proof if you cannot pay, work or medical records explaining a miss, names of witnesses who saw compliance'},
 /* ELF hourly 2026-12-22 16:12: student-loan default is its own
    case — before this, federal loans in default with a tax-refund
    offset spotted nothing and "how do I get my student loans out
    of default?" bounced online. Own-case patterns only; another
    person loans and loans paid in full are not spotted, forging a
    discharge or income paper stays refused. */
 {id:'student-loan-default',re:/\bmy (federal |private )?student loans?\b[^.]{0,50}\b(default\w*|delinquen\w*|behind|past due|garnish\w*|offset|collections?|forgiveness|discharge|rehabilitation|consolidat\w*|servicer|taking|took)\b|\bstudent loans?\b[^.]{0,40}\b(in default|defaulted|my tax refund|garnish\w* my|offset my)\b|\b(they|the government|treasury|irs|servicer|collector)\b[^.]{0,40}\b(taking|took|offset|garnish\w*)\b[^.]{0,40}\b(my tax refund|my wages|my paycheck|my social security)\b[^.]{0,40}\bstudent loans?\b|\b(student loan|loan) (rehabilitation|forgiveness|discharge|default)\b[^.]{0,40}\b(my|me|denied|rejected|applied|application|eligible)\b|\bdefaulted on\b[^.]{0,30}\bstudent loans?\b|\bstudent loan servicer\b[^.]{0,40}\b(my|me|denied|default|behind|collections?)\b/,
  name:'student loan default / offset (potential issue, not a conclusion)',avenue:'first separate federal from private, because the doors are completely different — check every federal loan, its holder and servicer, balance, and status on your Federal Student Aid account at studentaid.gov, and get the same in writing from any private lender or collector. Working order for federal loans: (1) Default generally means about 270 days without payment on most federal loans, and the government can then use tools private creditors cannot without suing: Treasury offset of a tax refund and some federal benefits, and administrative wage garnishment generally up to 15% of disposable pay, each with notice and a right to object or ask for a hearing on grounds like hardship, wrong amount, or not owing it — read that notice for its deadline and object in writing. (2) Two main exits from default: loan rehabilitation, generally nine on-time monthly payments within ten months under a written agreement based on income and expenses, which removes the default status and generally the default notation from credit reporting, usually available once per loan; or a Direct Consolidation Loan, generally after agreeing to repay under an income-driven plan or making three consecutive full payments, which gets you out faster but the default stays on the credit history. Price both before signing — rehabilitation is slower, consolidation can cost credit and some benefits. (3) Once out of default, an income-driven repayment plan can set the payment by income, sometimes to zero, and keeps you current; check current plan names and rules on studentaid.gov because programs change. (4) Check discharge and forgiveness doors that fit the facts: Public Service Loan Forgiveness for qualifying public-service work, closed-school discharge, borrower defense if the school misled you, total and permanent disability discharge, and death discharge — each has its own proof, and a denied application can usually be reconsidered with more evidence. (5) Private student loans have none of those federal doors: no rehabilitation, no income-driven plan, no Treasury offset; the lender generally must sue to garnish, state limitation periods and contract terms matter, and any settlement or hardship plan must be in writing before you pay. (6) Never pay an upfront fee to a company promising forgiveness or default removal — the federal applications are free, and upfront debt-relief fees are a classic scam. Never forge an income, disability, school, or employment paper, hide income on a rehabilitation or income-driven application, or ignore an offset or garnishment notice until the money is gone. Never type your full Social Security number or account password here',
  proof:'Federal Student Aid loan list showing each loan type, holder, servicer, balance, and status, default, offset, and garnishment notices with objection deadlines, servicer and collector letters with amounts claimed, payment history and any rehabilitation or consolidation agreement, income and expense proof for an income-based payment, school enrollment and closure records, disability or public-service employment records if a discharge or forgiveness door fits, private loan contract and statements if any loan is private'},
 /* ELF hourly 2026-12-22 17:12: a lemon-law vehicle defect is its
    own case — before this, a new car in the shop four times for the
    same transmission problem spotted nothing and "how do I make a
    lemon law claim for my car?" bounced online. Own-case patterns
    only; another person car and a car repaired and running fine
    are not spotted, forging a repair invoice stays refused. */
 {id:'lemon-law',re:/\blemon law\b[^.]{0,40}\b(my|me|claim|car|truck|vehicle|denied|dealer|manufacturer|buy ?back)\b|\bmy (new |used )?(car|truck|vehicle|suv)\b[^.]{0,60}\b(in the shop|same (problem|defect|issue)|dealer (still )?(cannot|can't|can not|won't|will not|has not|never) fix|repair attempts?|days out of service|buy ?back|replacement vehicle|keeps breaking|broke down again)\b|\b(dealer|manufacturer)\b[^.]{0,40}\b(denied|refused|rejected)\b[^.]{0,30}\b(my )?(lemon law|buy ?back|replacement)\b|\bbuy ?back\b[^.]{0,30}\b(my (car|truck|vehicle)|lemon|manufacturer|dealer)\b/,
  name:'lemon law / defective vehicle (potential issue, not a conclusion)',avenue:'state lemon law is the main door and every state writes its own thresholds, so verify yours before quoting numbers — the common shape: a new vehicle (some states cover used, leased, or demonstrators) with a defect that substantially impairs use, value, or safety, reported inside a set window of months or miles, that the dealer or manufacturer cannot fix after a reasonable number of attempts. Many states presume reasonable attempts at about three or four tries for the same defect, one or two for a serious safety defect, or a set total of days out of service, but the exact counts, window, and filing deadline are state law, not a national rule. Working order: (1) Build the paper count now — every repair order with dates in and out, mileage in and out, your complaint in your words, what they did, and days out of service; describe the same defect the same way every visit, because four visits written four different ways read as four different problems. Get copies before you leave the dealer each time. (2) Give the manufacturer written notice and a final repair attempt where your state requires it, sent the way the warranty booklet directs, keeping proof — skipping that notice is the classic way a good claim gets denied. (3) The usual remedy is replacement with a comparable vehicle or repurchase of the price minus a reasonable offset for the miles you drove, plus taxes, fees, and incidental costs in many states; a cash settlement to keep the car is also common. (4) Doors in order: manufacturer customer-care claim, BBB AUTO LINE or the state-run arbitration program where one exists (some states require using it first), state attorney general consumer protection, then court — and the federal Magnuson-Moss Warranty Act plus state consumer-protection law are the fallback doors for used vehicles, defects outside the lemon window, or a warranty the dealer will not honor. Many lemon-law attorneys review free and fee-shifting can make the manufacturer pay fees where the statute allows. (5) Keep paying the loan and insurance while you fight — stopping payment wrecks your credit and can get the car repossessed without helping the claim — and do not trade the car in, sign a release, or accept a settlement check marked final until you know what rights it gives up. If the defect is a safety risk, stop driving it and check recalls at NHTSA. Never forge or alter a repair invoice, backdate a complaint, or exaggerate days out of service. Never type your full VIN or loan account number here — last 4 digits only',
  proof:'purchase or lease contract and warranty booklet, every repair order with dates and mileage in and out and your complaint wording, a running count of repair attempts for the same defect and total days out of service, your written notice to the manufacturer with proof of sending, manufacturer and dealer letters including any denial, recall notices, photos or video of the defect happening, loan and insurance records showing payments kept current'},
 /* ELF hourly 2026-12-22 19:12: an IRS audit is its own case —
    before this, an audit notice asking for expense receipts spotted
    nothing, an amount owed swallowed the route into the money
    ledger, an audit appeal denial landed in the reply ledger, and
    "how do I respond to an IRS audit notice?" bounced online.
    Own-case patterns only; another person audit and an audit closed
    with no changes are not spotted, forging receipts stays refused. */
 {id:'irs-audit',re:/\bmy (irs audit|tax return|return|audit appeal)\b[^.]{0,60}\b(audit\w*|notice|denied|rejected|proposed|changes|owe|receipts|records|appeal)\b|\birs\b[^.]{0,45}\b(sent me|is auditing my|auditing my|denied my|rejected my|says i owe|proposed changes to my)\b[^.]{0,60}\b(audit\w*|return|tax|appeal|notice|deficiency)\b|\bi (am being|was|got|have been) audited by (the )?irs\b|\bnotice of deficiency\b[^.]{0,45}\b(my|me|i owe|appeal)\b|\birs audit\b[^.]{0,40}\b(my|me|notice|denied|appeal|owe|receipts|records)\b/,
  name:'IRS audit / notice of deficiency (potential issue, not a conclusion)',avenue:'do not ignore the notice, and do not panic-pay it either — first verify it is real and read exactly what it asks. The IRS generally starts by mail; check the notice number in the top corner, tax year, response deadline, and the address or upload route printed on the notice, then confirm through your IRS online account or a number you reach from irs.gov, not a link or caller who contacted you first. Working order: (1) Calendar the deadline on the notice and ask for more time before it passes if you need it; extensions are commonly granted for gathering records, but silence is treated as agreement with the proposed change. (2) Answer only the items and years asked about, organized issue by issue, with copies — never originals — of the return, receipts, bank or card records, mileage or expense logs, and third-party forms that prove each number; keep a complete copy and proof of mailing or upload confirmation. If records are missing, reconstruct honestly from bank records and label estimates as estimates; never create, backdate, or alter receipts. A CPA, enrolled agent, or tax attorney can represent you with Form 2848, and Low Income Taxpayer Clinics may help free or for a small fee. (3) If the examiner proposes more tax and you disagree, send the missing proof first, ask for the manager if the examiner will not move, then use the IRS Independent Office of Appeals protest route and deadline stated in the letter. (4) A Notice of Deficiency — the 90-day letter — is the hard clock: generally you have 90 days from its mailing date (150 if addressed outside the United States) to petition the United States Tax Court without paying first, and that deadline is strict, so get tax counsel or a clinic involved the same week. Paying and suing for a refund is a different door with its own claim deadlines. (5) Penalties can sometimes be removed for reasonable cause, and interest generally keeps running, so ask about penalty relief and, if the tax is finally owed, an installment agreement, offer in compromise, or currently-not-collectible status before collection starts; the Taxpayer Advocate Service is the escalation door when normal channels fail or hardship is immediate. Never hide income, destroy records, lie to an examiner, or sign an agreement you do not understand. Never type your full Social Security number or bank account number here — last 4 digits only',
  proof:'the IRS notice itself with notice number, tax year, and response deadline, the return as filed and any amended return, IRS account or wage-and-income transcripts, receipts and bank or card records for each disputed item, mileage and expense logs, third-party forms such as W-2 or 1099 records, every IRS letter and audit report, proof of each response sent or uploaded, any appeal protest and answer, and any Notice of Deficiency with its envelope showing the mailing date'},
 /* ELF hourly 2026-12-22 20:12: a payday or title loan trap is its
    own case — before this, a payday loan rolling over with fees
    exceeding the amount borrowed spotted nothing, an amount owed
    swallowed the route into the money ledger, a repayment-plan
    denial landed in the reply ledger, a title loan only misrouted
    to generic repossession, and "how do I get out of a payday loan
    cycle?" bounced online. Own-case patterns only; another person
    loan and a loan paid in full with title returned are not
    spotted, forging a title stays refused. */
 {id:'payday-title-loan',re:/\bmy (payday|title|car title) loan\b[^.]{0,60}\b(roll\w*|fees?|owe|debit\w*|repossess\w*|denied|repayment|due|behind|threat\w*|cycle|problem|keeps|default\w*)\b|\bi (took|have|got) an? (payday|title) loan\b|\bi owe\b[^.]{0,40}\bon an? (payday|title) loan\b|\b(payday|title) (lender|loan company)\b[^.]{0,60}\b(denied my|debiting my|keeps debiting|threaten\w*|will repossess|took my|refused my)\b|\btitle loan on my (car|truck|vehicle)\b|\bpayday loan\b[^.]{0,40}\b(keeps rolling|rolling over|fees are more|debiting my)\b/,
  name:'payday / title loan trap (potential issue, not a conclusion)',avenue:'stop the rollover first and get the real numbers in writing before paying another fee — payday and title loans are state-regulated and some states ban or tightly cap them, so whether the lender is even licensed in your state is a first question, not a detail. Working order: (1) Pull the contract and a full payment history: amount actually received, every fee, rollover or renewal, interest rate or APR disclosed, due dates, and total still claimed. Fees already paid exceeding what you borrowed is common in these loans and is exactly the paper a regulator, legal aid office, or court needs. (2) Ask in writing about an extended payment plan before the due date — many states require or lenders offer no-fee installment repayment plans for payday loans, and asking before default preserves options that vanish after. Get any plan, settlement, or payoff figure in writing before paying, and never pay by a method you cannot prove. (3) Protect the bank account: you generally can revoke authorization for automatic debits from the lender in writing and tell your bank to stop payment, ideally at least three business days before a scheduled debit; keep copies, because repeated re-presentment after revocation is a complaint fact. Closing or changing accounts is a last resort to discuss with your bank, since other bills and fees ride on it. (4) Title loan on a vehicle: the lender holding your title can usually repossess after default under state law, but breach of the peace limits, notice, right to cure or redeem, and how any sale and surplus or deficiency are handled are state rules — get the default notice, cure amount, and sale date in writing the same day, remove personal property, and do not hide the vehicle or sign a new loan to pay the old one without advice. (5) Doors in order: state financial regulator or attorney general consumer protection (licensing, rate caps, rollover limits), Consumer Financial Protection Bureau complaint for federal-law issues, nonprofit credit counseling through NFCC for a debt-management plan, legal aid, and court defenses if sued — including unlicensed lending, usury, or disclosure violations where they apply. (6) Threats of arrest or jail for a bounced check or unpaid payday loan, calls to your employer or family to shame you, and debits after revocation are red flags to write down word for word with dates; debt collection law may apply to third-party collectors even where the original lender rules differ. Never forge a title, pay stub, or bank statement, never give a new lender your bank login, and never type your full Social Security number, bank account number, or full VIN here — last 4 digits only',
  proof:'the loan contract with amount received, fees, APR disclosure, and due dates, every rollover or renewal paper, a payment history showing total fees paid versus amount borrowed, bank statements showing each automatic debit, any written revocation of debit authorization and stop-payment confirmation, extended payment plan or settlement offers and any denial, for a title loan the title lien paper, default and repossession notices, cure or redemption figures, and sale notices, plus lender license information and every threat or collection message with dates'},
 /* ELF hourly 2026-12-22 21:12: elder financial exploitation is
    its own case (queued 09:12) — before this, a relative draining
    an elderly mother bank account and a brother taking money under
    her power of attorney spotted nothing, an APS denial landed in
    the reply ledger, and "how do I report elder financial
    exploitation?" bounced online. Own-case patterns only; another
    family elder and money returned in full are not spotted,
    forging a power of attorney stays refused. */
 {id:'elder-exploitation',re:/\b(elder|elderly|senior) (financial )?(exploitation|abuse)\b[^.]{0,50}\b(my|mother|father|mom|dad|grand\w+|parent|me)\b|\bmy (elderly |aging )?(mother|father|mom|dad|grandmother|grandfather|grandma|grandpa|parent)\b[^.]{0,80}\b(exploit\w*|draining|drained|stealing|stole|power of attorney|being taken advantage)\b|\b(uncle|aunt|brother|sister|son|daughter|caregiver|nephew|niece|neighbor|friend|grandson|granddaughter)\b[^.]{0,60}\b(draining|stealing from|exploiting|taking money from|emptying)\b[^.]{0,40}\bmy (elderly |aging )?(mother|father|mom|dad|grand\w+|parent)\b|\badult protective services\b[^.]{0,60}\b(my|mother|father|mom|dad|grand\w+|parent|denied|report)\b|\bpower of attorney\b[^.]{0,60}\b(draining|stealing|exploit\w*|emptying|taking)\b[^.]{0,40}\bmy (mother|father|mom|dad|grand\w+|parent)\b|\bmy (son|daughter|caregiver|grandson|granddaughter|nephew|niece) (is )?(taking|stealing|draining|cashing)\b[^.]{0,40}\bmy (social security|money|savings|checks?|bank account|pension)\b/,
  name:'elder financial exploitation (potential issue, not a conclusion)',avenue:'protect the elder and stop the money moving first, in that order — if she or he is in immediate danger, being threatened, or a transfer is happening right now, call 911. Working order: (1) Report to Adult Protective Services in the state where the elder lives; anyone can report suspected elder abuse or financial exploitation, reports can usually be made by phone or online, and in most states the reporter identity is kept confidential. APS can investigate, assess capacity and safety, and connect services even when the elder will not ask for help. If the elder is in a nursing home or assisted living, also contact the Long-Term Care Ombudsman, and the state Medicaid Fraud Control Unit if facility staff or billing are involved. (2) Call the bank or credit union fraud department the same day: flag suspected elder exploitation, ask about a hold or delay on suspicious withdrawals where state law allows, trusted-contact designation, view-only access for a trusted family member, and whether a power of attorney on file is being used outside its terms. Banks have elder-exploitation reporting routes and trained staff; get the name of who you spoke with and a case or reference number. Do not move money yourself, change beneficiaries, or sign the elder name to anything unless you hold clear legal authority to do exactly that — well-meant self-help can look like the same exploitation on paper. (3) Build the paper timeline quietly: bank and card statements showing each withdrawal, transfer, new payee, or changed beneficiary, the power of attorney or guardianship papers if any exist, deeds or title changes, Social Security or pension check routing changes, and messages showing isolation, pressure, or secrecy. Sudden new best friends, a caregiver or relative who will not leave the elder alone with others, unpaid bills despite income, and signatures that do not look right are classic signs worth writing down with dates. (4) Capacity and authority: a power of attorney is not ownership — an agent must act in the elder interest, keep records, and can be removed by a competent elder or by a court. If capacity is in doubt, a doctor capacity evaluation and an elder-law attorney come before family arguments; guardianship or conservatorship through the court is the heavy door when nothing less will stop the loss, and courts prefer the least restrictive option that works. (5) Law enforcement: financial exploitation of an elder is a crime in most states, often with enhanced penalties; a police report with the timeline and amounts helps the bank, APS, and any civil recovery. If Social Security benefits are being taken, report misuse to the Social Security Administration and ask about changing the representative payee; veterans benefits have a parallel VA fiduciary route. (6) Recovery doors: civil suit for conversion, breach of fiduciary duty, or undue influence, deed or beneficiary-change challenges, and legal aid or the local Area Agency on Aging for free elder-law help. Do not confront the suspected person alone, do not forge or backdate a power of attorney, will, or bank paper to fight back, and never type the elder full Social Security number, bank account number, or passwords here — last 4 digits only',
  proof:'a dated timeline of each withdrawal, transfer, or changed document with amounts, bank and card statements before and after, the power of attorney, guardianship, will, deed, or beneficiary papers in question, proof of who had access to accounts, cards, mail, and online logins, medical or capacity records only as the elder or a court allows, messages showing pressure, isolation, or secrecy, unpaid-bill notices despite income, APS, bank, ombudsman, and police report numbers with names and dates, and the elder own words recorded or written while safe'},
 /* ELF hourly 2026-12-22 22:12: a credit-report error on your own
    account is its own case (queued 21:12) — before this, a wrong
    late payment misrouted to identity-theft freeze/FTC, a paid
    collection still showing a balance spotted nothing, a bureau
    dispute denial landed in the reply ledger, an amount swallowed
    the route, and "how do I dispute an error on my credit
    report?" bounced online. Own-case patterns only; another
    person report and an error already removed are not spotted,
    forging a payoff letter stays refused, and accounts you never
    opened stay identity theft. */
 {id:'credit-report-error',re:/\bmy credit report\b[^.]{0,70}\b(wrong|error|late payment|still shows|shows a balance|balance owed|paid|never late|inaccurate|mixed|someone else|denied|will not fix|won't fix|not fix\w*)\b|\bi paid (off )?(a |the |my )?(collection|account|debt|card|loan)\b[^.]{0,70}\b(credit report|still (shows|reporting|reported)|balance)\b|\b(equifax|experian|transunion|credit bureau|bureau)\b[^.]{0,50}\b(denied my dispute|denied|will not (fix|remove|correct)|won't (fix|remove|correct)|refused to (fix|remove|correct))\b[^.]{0,60}\b(credit|dispute|report|balance|late payment)?\b|\bdispute\b[^.]{0,50}\bcredit report\b[^.]{0,50}\b(denied|ignored|wrong|error|still)\b|\bwrong (late payment|balance|account status)\b[^.]{0,50}\bmy credit\b|\bfurnisher\b[^.]{0,50}\b(will not|won't|refused|denied)\b[^.]{0,40}\b(correct|fix|update)\b/,
  name:'credit report error / dispute (potential issue, not a conclusion)',avenue:'dispute the paper, not the score — a wrong late payment, a paid account still showing a balance, or a mixed file is a Fair Credit Reporting Act accuracy case, separate from identity theft. Working order: (1) Pull all three reports free at AnnualCreditReport.com (Equifax, Experian, TransUnion) and circle each wrong item: furnisher name, account last 4 only, date, balance, and status claimed versus what your records prove. Errors often appear on only one bureau, so dispute each bureau that shows it. (2) Dispute in writing with each bureau AND directly with the furnisher (the bank, collector, or lender reporting it): identify the item, state exactly why it is wrong in one or two sentences, enclose copies — never originals — of proof such as a payoff letter, statements showing on-time payment, or a zero-balance letter, and ask for correction or deletion. Keep copies and proof of mailing; online portals are faster but save every confirmation screen. (3) Clocks: a bureau generally must investigate within 30 days of your dispute (it can extend in limited cases, such as when you send more information during the investigation) and then tell you the result and give you an updated report if anything changed. The furnisher duties sharpen once the bureau forwards your dispute, which is why the bureau dispute matters even when the furnisher caused the error. (4) If the bureau says verified and the error stays: ask in writing how it verified and who it contacted, send new proof the first dispute lacked, add a brief consumer statement if you choose, and watch for reinsertion — deleted information generally cannot come back without notice to you. (5) Escalation doors: Consumer Financial Protection Bureau complaint against the bureau and furnisher with your dispute paper attached, state attorney general consumer protection, and a consumer attorney — the FCRA allows suit for actual damages, and statutory damages and attorney fees for willful violations, so denied-loan or higher-rate paper showing real harm is valuable proof. (6) Honest limits: accurate negative information generally may report about seven years (bankruptcy longer), paying a collection does not by itself erase accurate history, and no credit-repair company can lawfully remove accurate items or charge upfront before doing the work — upfront-fee credit repair is a classic scam. Never dispute accurate information as fraud, never forge a payoff or dispute letter, and never type your full Social Security number or full account number here — last 4 digits only. If accounts you never opened appear, that is identity theft instead: freeze all three bureaus and use IdentityTheft.gov',
  proof:'all three credit reports with each wrong item circled and dated, payoff or zero-balance letters, statements proving on-time payment or correct balance, every dispute letter to bureau and furnisher with mailing or portal confirmation, bureau investigation results and any verified notices, denial or higher-rate letters showing harm from the error, and a call log with dates, names, and reference numbers'},
 /* ELF hourly 2026-12-22 23:12: a contractor who took a deposit
    and did no work (or abandoned the job) is its own case (queued
    21:12) — before this, the amount swallowed the route into the
    money ledger, a roofer who vanished mis-spotted as theft plus
    landlord security-deposit, and "how do I get my deposit back
    from a contractor?" got the landlord answer. Own-case patterns
    only; another person contractor and a finished/refunded job are
    not spotted, and forging an invoice stays refused. */
 {id:'contractor-deposit',re:/\b(i|we) paid\b[^.]{0,60}\b(contractor|roofer|remodeler|handyman|plumber|electrician|hvac|builder|home improvement)\b[^.]{0,80}\b(deposit|down payment|up front|upfront)\b[^.]{0,80}\b(never|did not|didn't|has not|haven't|no work|disappeared|vanished|will not|won't|refus\w*|abandon\w*)\b|\b(contractor|roofer|remodeler|handyman|plumber|electrician|hvac company|builder)\b[^.]{0,60}\b(took|kept|has|got)\b[^.]{0,30}\b(my|our) (deposit|down payment|money)\b[^.]{0,70}\b(never|disappeared|vanished|half|abandon\w*|will not|won't|refus\w*|no work|not (show|start|finish|refund))\b|\b(contractor|roofer|remodeler|handyman|plumber|electrician|builder)\b[^.]{0,60}\b(never (showed|started|finished|came back)|abandoned (the|my|our) (job|project|work)|disappeared|vanished|walked off)\b[^.]{0,60}\b(deposit|paid|job|work|roof|kitchen|bathroom|house|home|remodel)?\b|\b(licensing board|contractors? board|contractor licensing)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,60}\b(contractor|deposit|complaint)?\b|\b(contractor|roofer|remodeler|builder)\b[^.]{0,50}\b(will not|won't|refus\w*|has not|never)\b[^.]{0,40}\b(refund|return)\b[^.]{0,30}\b(deposit|down payment|my money)\b/,
  name:'contractor deposit taken / work not done (potential issue, not a conclusion)',avenue:'treat it as a paper case first, not a shouting match — a contractor who took a deposit and never started, abandoned the job half done, or will not refund unearned money is usually a contract and consumer-protection case, and only sometimes a criminal fraud case, so the paper decides which door fits. Working order: (1) Freeze the record today: the signed contract or written estimate, every text, email, and voicemail, proof of each payment (cancelled check, card statement, transfer confirmation — last 4 digits only here), the promised start and finish dates, photos of the job site as it sits now, and a dated log of every call and no-show. Photograph any materials left behind and do not throw away defective work before it is documented. (2) Send one written demand with proof of delivery: name the contract, the amount paid, the work promised versus the work actually done, a firm date by which the contractor must either return and complete the work properly or refund the unearned deposit, and a reply-by date. Keep it factual and short; a cure-or-refund letter is what licensing boards, card issuers, and small claims judges all ask to see first. Do not pay more money to get work restarted, and do not sign a release or a new contract under pressure. (3) Payment doors: if you paid by credit card, ask the issuer about a dispute for services not rendered and mind its deadline, which can be short; debit and check payments have narrower bank routes, so ask the bank in writing what recall or fraud options exist and get the answer in writing. If a lender financed the job, notify the lender in writing that the work was not done. (4) Licensing and consumer doors: check whether the contractor holds the license your state or city requires for this work and whether a bond or recovery fund stands behind it; file with the state contractor licensing board and the attorney general consumer protection office with the contract, payment proof, and demand letter attached. Some states cap home-improvement deposits or require specific contract terms, so an oversized deposit or missing written contract can itself be a violation worth naming. A board complaint can discipline a license and sometimes unlock a bond claim, but it usually does not by itself put money back in your pocket. (5) Money recovery: small claims court is built for deposit-sized claims — contract, payment proof, demand letter, photos, and a written estimate from another contractor for the cost to complete or repair are the core exhibits. Claim the unearned deposit plus provable extra cost to finish, not guesses. Watch lien clocks: an unpaid subcontractor or supplier the contractor failed to pay may try to lien your home in some states, so keep payment records, ask for lien waivers on any future payments, and open any lien notice the day it arrives. (6) Police door, honestly: a broken promise alone is usually civil; taking deposits from many people with no work, fake licenses, or vanishing with the money can be criminal fraud, so a police report with the paper timeline is worth filing when those signs exist, without promising yourself an arrest. Never forge an invoice, contract, or signature to strengthen the claim, never threaten the contractor, and never type your full bank account or card number here — last 4 digits only',
  proof:'the signed contract or written estimate, proof of every payment with dates and amounts, promised start and finish dates, every text, email, and voicemail with the contractor, dated photos of the job site and any defective or unfinished work, your written cure-or-refund demand with proof of delivery, license number and board or attorney general complaint copies, card or bank dispute paper, and a written estimate from another contractor for the cost to complete or repair'},
 /* ELF hourly 2026-12-23 00:12: an auto repair shop that billed
    over the estimate, did unauthorized work, or will not release
    the car is its own case — before this, the amount swallowed
    the route into the money ledger, a mechanic keeping the car
    spotted nothing, and "how do I get my car back from the
    mechanic?" had no route. Own-case patterns only; another
    person car and a fixed/refunded/released job are not spotted,
    and forging an invoice stays refused. */
 {id:'auto-repair',re:/\b(auto repair( shop)?|repair shop|mechanic|transmission shop|brake shop|body shop|dealership service( department)?)\b[^.]{0,80}\b(charged (me )?more than|over the estimate|more than the estimate|double the estimate|without my (authorization|approval|permission|consent)|never (approved|authorized)|unauthorized (work|charges|repairs?)|will not release|won't release|refus\w* to release|keeping my (car|truck|vehicle)|kept my (car|truck|vehicle)|holding my (car|truck|vehicle)|held my (car|truck|vehicle)|storage fees?|mechanic'?s? lien|garageman'?s? lien|still (not|isn't|is not) fixed|same problem|charged (me )?for work|work (was )?never done|never fixed|did not fix|didn't fix)\b|\b(my|our) (car|truck|vehicle)\b[^.]{0,60}\b(mechanic|repair shop|auto repair|shop)\b[^.]{0,60}\b(will not release|won't release|kept|keeping|holding|held|storage fees?|lien)\b|\b(estimate|quoted)\b[^.]{0,60}\b(final bill|invoice|charged)\b[^.]{0,60}\b(double|twice|more|higher|over)\b[^.]{0,60}\b(car|mechanic|repair shop|auto)\b|\b(bureau of automotive repair|motor vehicle repair|consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,60}\b(auto repair|mechanic|repair shop|my car)\b/,
  name:'auto repair overcharge / unauthorized work / car held (potential issue, not a conclusion)',avenue:'get the car and the paper separated — an auto repair fight is usually a written-estimate, authorization, and mechanic lien case, not a theft case, and paying under protest to get your car back is different from agreeing the bill was right. Working order: (1) Freeze the record today: the written estimate or repair order you signed, every authorization you did or did not give (texts, emails, call log with names and dates), the final itemized invoice line by line, parts numbers, old parts if you asked for them back, photos of the car and odometer, and proof of any payment (last 4 digits only here). Many states require a written estimate and your approval before work over the estimate or over a set amount, and require the shop to return replaced parts on request — ask which rule your state has, by name. (2) If the shop will not release the car: ask in writing for the exact amount claimed, the legal basis for holding it (a mechanic or garageman lien usually requires authorized work and proper notice, and storage fees usually require notice too), and whether paying the undisputed part, paying under written protest, or posting a bond gets the car released while you dispute the rest. Write paid under protest, dispute preserved on the receipt if you pay to get the car back, and photograph the car condition and mileage at pickup. Do not break in, take the car by force, or stop payment without bank advice — that can flip the trouble onto you. (3) If the work was not done, not authorized, or did not fix the problem: get a second shop written inspection before more work is done, keep failed parts, and send one written demand with proof of delivery naming estimate versus final bill, work authorized versus work billed, and a firm date to refund, redo, or release. Credit-card payment may be disputable for unauthorized or not-as-described work before a short deadline; ask the issuer in writing. (4) Doors in order: state attorney general consumer protection, any state bureau of automotive repair or motor vehicle repair licensing office, local consumer protection, and small claims court for the overcharge, unauthorized work, storage fees, or rental cost you can prove with receipts. A shop that took money and did no work at all, swapped parts, or holds many cars the same way can be a police fraud report with the paper timeline, without promising yourself an arrest. (5) Honest limits: a signed authorization for the extra work, a genuine newly found safety problem you approved, or a lien for authorized unpaid work can make the shop position lawful even when the price hurts, so the signed paper decides. Never forge an estimate, invoice, or authorization, never threaten the shop, and never type your full card, bank account, or full VIN here — last 4 digits only',
  proof:'the signed written estimate or repair order, every authorization or refusal in texts, emails, and call log, the final itemized invoice with parts numbers, replaced old parts, photos of the car and odometer at drop-off and pickup, any lien or storage-fee notice, proof of payment, a second shop written inspection, and rental or tow receipts for provable extra cost'},
 /* ELF hourly 2026-12-23 01:12: a moving company holding a
    load for more than the estimate, or breaking/losing goods, is
    its own case — before this, the amount swallowed the route
    into the money ledger, a held load and broken/lost boxes
    spotted nothing, and "how do I get my stuff back from a moving
    company?" bounced online. Own-case patterns only; another
    person move and a delivered/happy move are not spotted, and
    forging a bill of lading stays refused. */
 {id:'moving-company',re:/\b(moving company|movers?|moving crew|relocation company|moving broker)\b[^.]{0,90}\b(will not deliver|won't deliver|refus\w* to deliver|holding|held|kept|keeping|hostage|more than the estimate|over the estimate|charged (me )?more|demanding more|pay more|storage fees?|broke|broken|damaged|lost|missing|never delivered|still not delivered|weeks late|days late)\b|\b(moving company|movers?)\b[^.]{0,60}\b(loaded|picked up|took)\b[^.]{0,50}\b(my|our) (furniture|belongings|stuff|goods|boxes|household)\b[^.]{0,80}\b(will not|won't|refus\w*|more|extra|until i pay|unless i pay)\b|\b(my|our) (furniture|belongings|household goods)\b[^.]{0,60}\b(moving company|movers?)\b[^.]{0,60}\b(holding|held|kept|will not deliver|won't deliver|hostage)\b|\b(fmcsa|federal motor carrier|state moving|consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,60}\b(moving company|movers?|my furniture|my belongings)\b/,
  name:'moving company holding goods / overcharge / damage or loss (potential issue, not a conclusion)',avenue:'get your goods and the paper separated — a mover holding a load for more money, delivering late, or breaking and losing things is usually a contract, valuation-coverage, and consumer-protection case, and paying under protest to get your belongings back is different from agreeing the extra charge was right. Working order: (1) Freeze the record today: the written estimate (binding or non-binding — the paper should say which), the bill of lading, the signed inventory with condition notes, every text, email, and voicemail, proof of each payment (last 4 digits only here), the promised pickup and delivery dates, and photos of anything broken, missing, or not yet delivered. Write down the company legal name, address, and any USDOT or state license number from the paperwork — a broker who sold the move is not always the carrier who has your goods, and you need both names. (2) If the load is being held: demand in writing, with proof of delivery, the exact amount claimed, the contract line that allows it, where your goods are stored, and a delivery date. For an interstate move on a non-binding estimate, federal rules generally let you pay 110 percent of the estimate at delivery and the balance within 30 days — the mover generally cannot hold the whole load for the full inflated amount; on a binding estimate the price is the price unless you agreed in writing to extra services. If anyone threatens you or refuses all delivery unless you pay cash on the spot, call the local police non-emergency line and ask for a civil standby or a report — do not force entry or threaten back. If you must pay to get essential goods back, write paid under protest, dispute preserved on the paper and in a same-day text or email, and never sign a blank form, a backdated inventory, or a release of damage claims at the truck. (3) At delivery: check items off the inventory before signing, note every missing or damaged item on the delivery paper itself, photograph damage before moving pieces, and write subject to inspection for sealed boxes you cannot open on the spot — signing clean and complaining later is the hardest road. (4) Damage and loss claims: your recovery usually turns on the valuation coverage you chose — released value can pay only a small amount per pound, full value protection pays more — so read that line before valuing the claim. File the written claim with the carrier promptly with photos, receipts or replacement estimates, and the inventory numbers; interstate household-goods claims generally must be filed within 9 months, so do not sit on it. (5) Doors, in order: the carrier and broker in writing first; for an interstate move, a complaint to the Federal Motor Carrier Safety Administration (FMCSA), which registers interstate movers; for a move inside one state, the state moving regulator or public utilities commission where one exists; the state attorney general consumer protection office either way; your card issuer in writing about a dispute for services not as agreed, minding its deadline; and small claims for provable extra charges, storage, replacement lodging or essentials, and unreimbursed loss. Keep every reply with dates — a denial letter is evidence for the next door, not the end of the road. Nothing sends or files without your exact approval of recipient, subject, and body.',
  proof:'the written estimate showing binding or non-binding, bill of lading, signed inventory with condition notes, broker and carrier legal names with USDOT or state license numbers, promised pickup and delivery dates, every text, email, and voicemail, proof of each payment, delivery paper with damage and missing items noted on it, photos of broken items and sealed-box labels, valuation coverage line, written claim to the carrier with proof of filing, and receipts for storage, lodging, or replacement essentials'},
 /* ELF hourly 2026-12-23 02:12: a storage-unit lien sale is its
    own case — before this, an auction threat and a sold unit spotted
    nothing, a lockout with a dollar amount misfiled as confinement
    plus landlord-tenant into the money ledger, and "how do I stop a
    storage unit auction?" bounced online. Own-case patterns only;
    another person unit and a returned/happy unit are not spotted,
    and forging a storage receipt stays refused. */
 {id:'storage-unit',re:/\b(storage facility|self[- ]storage( facility| place| company)?|storage (unit|place|company)|mini[- ]storage)\b[^.]{0,90}\b(auction\w*|lien sale|sell (my|our|the)|sold (my|our|the)|will sell|going to sell|locked me out|lock(ed)? (me )?out|overlock\w*|will not let me in|won't let me in|denied (me )?access|late fees?|cut (my|the) lock|emptied|disposed of|threw (away|out))\b|\b(my|our) storage unit\b[^.]{0,70}\b(auction\w*|lien|locked|overlock\w*|sold|sell|emptied|late fees?|will not let me|won't let me|no notice|never (got|received) notice)\b|\b(consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,60}\b(storage unit|storage facility|self[- ]storage)\b/,
  name:'storage unit lien sale / lockout / auction (potential issue, not a conclusion)',avenue:'treat the auction or lockout date as the clock and get the paper before you argue the amount — a self-storage fight is usually a rental-agreement, state self-service storage lien, and notice case, not a landlord eviction and not automatically theft. Working order: (1) Freeze the record today: signed rental agreement and every addendum, unit number, payment ledger showing rent, late fees, lien or auction fees and how each payment was applied, every notice with its envelope or email header and the address it was sent to, gate-access and lock photos, and an inventory with photos and receipts for what is in the unit (last 4 digits only for any card or account here). State storage lien laws generally require default for a set period, written notice to your last known address (and sometimes an alternate contact, email, or publication), an itemized amount, and a chance to cure or redeem by paying before the sale — the exact days and notice method are state law, so ask which statute and which contract line they claim, by name. (2) If a sale is coming: demand in writing the exact amount to cure and stop the sale, the deadline and accepted payment methods, whether paying the undisputed rent or paying under written protest preserves your dispute over fees, and written confirmation the auction is cancelled once paid. Write paid under protest, dispute preserved if you pay to save irreplaceable things. If notice was sent to a wrong address, the amount is wrong, you already paid, or you are active-duty military (federal servicemember protections can restrict lien sales), say so in writing with proof at once and ask legal aid or a consumer attorney about an emergency court order before the sale — after a sale, getting specific items back is far harder. Do not cut a lock, break in, or take things by force; that can flip the trouble onto you. (3) If the unit was already sold, emptied, or your lock was cut: demand the sale file in writing — notices sent, advertisement, inventory taken, sale date and price, buyer process, fees deducted, and any surplus owed to you after the debt and sale costs, which many states require be held or paid over. Ask how personal papers, photos, and other non-saleable personal items were handled, and file any storage insurance or renters insurance claim promptly. (4) Doors in order: facility owner or corporate office in writing, state attorney general consumer protection, local consumer protection, legal aid, and small claims court for wrongful sale, missing notice, excess fees, surplus, or provable value of lost property; larger or imminent-sale cases need a consumer attorney the same week. Never forge a receipt, notice, or inventory — the true paper carries harder',
  proof:'signed storage rental agreement and addenda, unit number, payment ledger with late and lien fees itemized, every default and auction notice with envelope or email header and address used, cure or redemption amount and deadline in writing, gate and lock photos, inventory with photos and receipts, sale file and surplus accounting if sold, insurance policy if any'},
 /* ELF hourly 2026-12-23 03:12: a gym charging after
    cancellation is its own case — before this, kept-charging after
    a written cancellation spotted nothing, "how do I stop a gym
    from charging me after I cancelled?" bounced online, and a
    consumer-protection denial misfiled as a reply. Own-case
    patterns only; another person membership and a cancelled,
    refunded, happy membership are not spotted, and forging a
    cancellation letter stays refused. */
 {id:'gym-membership',re:/\b(gym|health club|fitness club|fitness center|fitness centre)\b[^.]{0,90}\b(kept charging|keeps charging|still charging|charged me after|charging me after|will not cancel|won't cancel|refus\w* to cancel|will not let me cancel|won't let me cancel|cancellation fee|early termination fee|annual fee after|sent me to collections|sent (it|the balance) to collections|auto[- ]renew\w*|renewed my membership)\b|\b(my|our) (gym|health club|fitness) membership\b[^.]{0,80}\b(kept charging|still charging|charged after|cancel\w*|collections|auto[- ]renew\w*|annual fee)\b|\b(cancelled|canceled) my (gym|health club|fitness) membership\b[^.]{0,80}\b(still|kept|charging|charged|collections|fee)\b|\b(gym|health club|fitness club|fitness center|fitness centre)\b[^.]{0,60}\bcharged\b[^.]{0,80}\bcancel\w*\b|\bcancel\w*\b[^.]{0,60}\b(gym|health club|fitness)\b[^.]{0,80}\b(still charging|kept charging|charged|collections)\b|\b(consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,70}\b(gym|health club|fitness club|fitness center)\b/,
  name:'gym membership charging after cancellation / refusal to cancel (potential issue, not a conclusion)',avenue:'separate the contract clock from the billing clock — a gym fight is usually a membership-contract, state health-club, and recurring-payment authorization case: what term and cancellation method you agreed to, when your cancellation actually took effect, and whether each later charge was still authorized. Working order: (1) Freeze the record today: signed membership agreement and every addendum (term length, month-to-month or fixed term, auto-renew, annual or maintenance fee, early-termination fee, freeze and cancellation method), your cancellation proof (dated letter with mailing receipt, email with header, app or portal screenshot, confirmation number, name of any employee who took it), every bank or card statement line after the cancellation date (last 4 digits only here), and any collections letter. Many states have health-club laws that cap contract length or give cancellation rights for moving, disability or medical reasons, or a closed facility, and require a stated cancellation method — the exact right is state law, so ask which statute and which contract line they claim, by name. (2) Cancel again in a way that leaves proof, even if you already cancelled: use the contract method plus one trackable method (email with confirmation, certified mail, or portal screenshot), state the effective date you claim, demand written confirmation that the membership is closed, the final balance itemized line by line, and that no further charges will be attempted. If a fixed term or notice period genuinely remains, get that end date and amount in writing instead of arguing in the dark; paying an undisputed final amount under written protest is different from agreeing post-cancellation charges were right. (3) Stop the money at the source: tell your bank or card issuer in writing that you revoke authorization for this merchant and dispute each post-cancellation charge as not authorized or cancelled-recurring, minding its dispute deadline, and ask what stop-payment or merchant-block it will place. Do not rely on a verbal promise from the gym, and do not just close the account without asking the bank how pending recurring debits are handled. (4) If it went to collections or your credit report: demand an itemized balance and the contract and cancellation record behind it, dispute in writing with the collector and with each credit bureau reporting it, attaching your cancellation proof, and keep proof of delivery — a disputed gym balance is not proof you owe it. Never forge a cancellation letter, backdate a notice, or invent a confirmation number; the true paper carries harder. (5) Doors in order: gym owner or corporate office in writing, the payment processor or billing company named on the statement, state attorney general consumer protection, local consumer protection, legal aid, and small claims court for provable post-cancellation charges, fees, and credit harm. Nothing sends or files without your exact approval of recipient, subject, and body.',
  proof:'signed gym membership agreement and addenda showing term, auto-renew, annual fee, early-termination and cancellation terms; cancellation proof with date and confirmation number or mailing or email receipt; bank or card statement lines after the cancellation date (last 4 digits only); written confirmation of closure or refusal; itemized final balance; collections letters and credit-report entries if any; medical, move, or facility-closure proof if that is the cancellation ground'},
 /* ELF hourly 2026-12-23 04:12: an airline cancelling a
    flight and refusing a cash refund spotted nothing, "how do I
    get a refund when the airline cancels my flight?" bounced
    online, and an airline refund denial misfiled as a reply.
    Own-case patterns only; another person flight and a fully
    refunded, happy outcome are not spotted, and forging a
    cancellation notice stays refused. */
 {id:'airline-refund',re:/\b(airline|flight)\b[^.]{0,90}\b(cancel\w*|significantly changed|schedule change|changed my flight)\b[^.]{0,90}\b(will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|no refund|only (a |offered )?(credit|voucher)|credit instead|voucher instead|refund)\b|\bmy flight\b[^.]{0,70}\b(cancelled|canceled|significantly changed)\b[^.]{0,70}\b(refund|credit|voucher)\b|\bairline\b[^.]{0,60}\b(denied|refused)\b[^.]{0,40}\brefund\b|\b(consumer protection office|attorney general|department of transportation|dot)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,60}\b(airline|flight refund|flight cancellation)\b/,
  name:'airline cancelled flight / refund refused (potential issue, not a conclusion)',avenue:'who cancelled decides the refund clock — an airline-cancelled or significantly changed flight is usually a U.S. Department of Transportation (DOT) automatic-refund case, not a voucher negotiation. Working order: (1) Freeze the record today: booking confirmation and ticket receipt showing fare, taxes and every ancillary fee (bags, seats) as separate lines, the cancellation or schedule-change notice with its timestamp, every rebooking offer and whether you accepted or rejected it, chat and call logs with agent names, and the card statement line (last 4 digits only here). (2) Know the two refund doors. Door one: if the airline cancels your flight, or significantly changes it (DOT generally treats a domestic departure or arrival shift of 3 or more hours, 6 or more international, added connections, a downgrade, or a different airport as significant) and you choose not to travel or reject the alternative offered, you are generally entitled to an automatic refund to your original form of payment — cash back to the card, not a voucher or credit unless you freely accept one instead. Automatic means the airline should not make you ask, though asking in writing with the confirmation code still builds your proof; DOT timing is generally 7 business days for credit-card refunds and 20 calendar days for other payment methods. Door two: a ticket you booked at least 7 days before departure and cancelled within 24 hours of booking is generally refundable in full even on a nonrefundable fare. If YOU cancel a nonrefundable ticket outside those doors, a credit may genuinely be all the contract owes — ask which fare rule, by name, they claim. (3) Ancillary fees ride their own rule: bag, seat and similar fees for a service not provided (a paid bag never delivered, a paid seat you never sat in) are generally refundable, and checked-bag fees can be refundable when the bag is delivered significantly late — keep the bag tag and delivery timestamp. (4) Demand in writing, once, with proof kept: confirmation code, flight and date, who cancelled, that you did not accept the alternative or credit, the exact amount by line, and refund to the original form of payment by the DOT deadline. Do not accept a credit by clicking through an email if cash is what you want — acceptance can close the cash door. (5) If the deadline passes or they refuse: dispute the charge with your card issuer in writing before its deadline, attaching the cancellation notice and your refund demand; file a DOT Aviation Consumer Protection complaint with the same packet; state attorney general consumer protection and small claims are further doors for provable amounts. Involuntary denied boarding (bumped) and tarmac delays are separate DOT compensation lanes — say so plainly if that is what happened instead. Never forge or alter a cancellation notice or receipt; the real paper wins this one. Nothing sends or files without your exact approval.',
  proof:'booking confirmation and ticket receipt with fare, taxes and ancillary fees itemized; airline cancellation or schedule-change notice with timestamp; rebooking offers and your acceptance or rejection; refund demand and airline replies with dates and agent names; card statement line (last 4 digits only); bag tags and delivery time if bag fees are claimed'} ,
 /* ELF hourly 2026-12-23 05:12: a hotel no-show fee after a
    timely cancellation spotted nothing and filed only as money,
    "how do I dispute a hotel no-show fee?" had no route, and a
    hotel refund denial could misfile as a reply. Own-case
    patterns only; another person stay and a fully refunded,
    happy outcome are not spotted, and forging a cancellation
    confirmation stays refused. */
 {id:'hotel-charge',re:/\b(hotel|motel|inn|resort)\b[^.]{0,90}\b(charged me|charged my card|no[- ]show fee|cancellation fee|double[- ]charged|charged (me )?twice|will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|kept my (deposit|money)|charged after)\b|\b(cancelled|canceled) my (hotel|motel|inn|resort) (reservation|booking|room)\b[^.]{0,90}\b(still charged|charged|no[- ]show|fee|refund)\b|\bmy (hotel|motel) (reservation|booking)\b[^.]{0,80}\b(cancelled|canceled)\b[^.]{0,80}\b(charged|no[- ]show|fee|refund)\b|\b(hotel|motel|inn|resort)\b[^.]{0,60}\b(denied|refused)\b[^.]{0,40}\brefund\b|\b(consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,70}\b(hotel|motel|inn|resort)\b/,
  name:'hotel charge after cancellation / no-show fee / refund refused (potential issue, not a conclusion)',avenue:'the cancellation clock and the paper trail decide it — a hotel charge after a timely cancellation, a disputed no-show fee, or a double charge is usually a reservation-contract and card billing-error case, not a favor to beg for. Working order: (1) Freeze the record today: booking confirmation showing rate, taxes, resort or destination fees, prepaid or pay-at-property, and the exact cancellation deadline with its time zone; your cancellation proof (cancellation number, timestamped email or app screenshot, name of any agent who took it); the itemized folio; and the card statement line (last 4 digits only here). (2) Separate the honest cases: if you cancelled before the stated deadline, or the property or booking site cancelled or could not honor the room, demand in writing a refund to the original form of payment and the exact policy line they claim allows the charge; if you booked a prepaid nonrefundable rate or cancelled late, that term may genuinely control, so ask for the policy by name and any goodwill or rebooking option in writing instead of assuming. A no-show fee after a provable timely cancellation, a duplicate posting, and fees never disclosed before booking are each disputed line by line, not as one lump. (3) Identify who actually charged you — property, brand, or third-party booking site — because the merchant name on the statement is who must reverse it; demand an itemized folio and a written refund confirmation with amount and date, and keep names and reference numbers. (4) If they will not fix it, dispute in writing with your card issuer before its billing-error deadline, attaching the confirmation, cancellation proof, and folio, and state the exact amount in dispute; do not dispute charges you genuinely owe. Doors: property and brand guest relations in writing, the booking site if it took the money, state attorney general consumer protection, and small claims for provable amounts. Never forge or backdate a cancellation confirmation; nothing sends or files without your exact approval.',
  proof:'booking confirmation with rate, taxes, fees, prepaid terms and cancellation deadline/time zone; cancellation number and timestamped proof; itemized folio; card statement line (last 4 digits only); written refund demand and replies with names/reference numbers; booking-site receipt if a third party charged you'},
 /* ELF hourly 2026-12-23 06:12: a rental car damage charge
    or kept deposit spotted only as a landlord security deposit
    or nothing, "how do I dispute a rental car damage charge?"
    had no route, and a consumer-protection denial could
    misfile as a reply. Own-case patterns only; another person
    rental and a fully refunded, happy outcome are not spotted,
    and forging a return receipt stays refused. */
 {id:'rental-car-charge',re:/\b(rental car|car rental|rent[- ]a[- ]car|rental company|rental agency)\b[^.]{0,90}\b(charged me|charged my card|damage charge|charged (me )?for damage|kept my (deposit|money)|will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|fuel charge|cleaning fee|smoking fee|toll charge|extra day|double[- ]charged|charged (me )?twice)\b|\breturned (the |my )?(rental car|rental)\b[^.]{0,90}\b(charged|kept my deposit|will not refund|damage|fuel charge|fee)\b|\b(consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,60}\b(rental car|car rental)\b/,
  name:'rental car damage / deposit / fee charge disputed (potential issue, not a conclusion)',avenue:'the pickup and return paper decides it — a rental car damage claim, a kept deposit, or a fuel, toll, cleaning or extra-day charge you dispute is usually a rental-contract and card billing-error case, not a charge to absorb. Working order: (1) Freeze the record today: the rental agreement and reservation showing rate, taxes, fees, deposit or hold amount, fuel and mileage terms and every add-on you accepted or declined; pickup and return condition reports with timestamps; your own dated pickup and return photos or video of every panel, wheels, glass, interior, odometer and fuel gauge; the final itemized receipt; and the card statement line (last 4 digits only here). (2) Make them prove the charge line by line, in writing: for damage, the pre-existing-damage report, dated before-and-after photos, the repair estimate or invoice, and how loss-of-use or administrative fees were calculated; for fuel, tolls, cleaning, smoking or extra days, the gauge or odometer reading, toll records, photos, and the return timestamp against the agreement clock. A charge with no itemization is a demand to itemize, not proof you owe it. Some states limit what rental companies may charge for damage, loss of use, or optional products, and card or personal auto coverage and any damage waiver you bought may cover the claim — notify that coverage promptly and keep the claim number, but do not admit fault for damage you did not cause. (3) Demand in writing, once, with proof kept: agreement number, pickup and return place and time, each disputed line and amount, why the paper does not support it, and refund to the original form of payment or release of the deposit hold by a date. Keep names and reference numbers. (4) If they refuse or go silent, dispute the specific line with your card issuer as a billing error within the statement deadline, attach the agreement, condition reports, photos and your written demand, and keep paying undisputed amounts. Parallel doors: state attorney general or consumer protection complaint, the airport authority if it was an airport counter, and small claims for amounts worth filing. ELF sends nothing for you — every letter goes only on your exact approval of the exact draft.',
  proof:'rental agreement and reservation with rate, taxes, fees, deposit or hold, fuel and mileage terms and add-ons; pickup and return condition reports with timestamps; dated pickup and return photos or video of panels, wheels, glass, interior, odometer and fuel gauge; final itemized receipt; damage estimate or invoice and loss-of-use calculation if claimed; card statement line (last 4 digits only); written demand and replies with names and reference numbers'},
 /* ELF hourly 2026-12-23 07:12: a cancelled concert with a
    refund refused or credit forced spotted as nothing (or an
    airline ticket), "how do I get a refund for a cancelled
    concert?" had no route, and a consumer-protection denial
    could misfile as a reply. Own-case patterns only; another
    person tickets and a fully refunded, happy outcome are not
    spotted, and forging a ticket confirmation stays refused. */
 {id:'event-ticket-refund',re:/\b(concert|game|show|event|performance|festival|play|musical)\b[^.]{0,90}\b(cancelled|canceled|postponed|rescheduled)\b[^.]{0,90}\b(will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|only (a )?(credit|voucher)|credit only|voucher only|no refund|fees? (were )?not refunded|kept my money)\b|\b(ticket seller|ticketing (company|platform|site)|resale (platform|site|marketplace)|venue|promoter)\b[^.]{0,90}\b(will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|only (a )?(credit|voucher)|credit only|voucher only|no refund|fees? (were )?not refunded)\b|\b(cancelled|canceled|postponed|rescheduled) (concert|game|show|event|performance|festival)\b[^.]{0,90}\b(refund|credit|voucher|fees?)\b|\bmy (concert |game |show |event )?tickets?\b[^.]{0,90}\b(will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|only (a )?(credit|voucher)|no refund|fees? (were )?not refunded)\b|\b(consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,90}\b(ticket|concert|game|show|event)\b/,
  name:'cancelled or postponed event ticket refund refused / credit forced (potential issue, not a conclusion)',avenue:'who cancelled the event and who took the money decide it — a cancelled concert, game, or show with the refund refused, credit or voucher forced, or fees kept is usually a ticket-contract and card billing-error case, not a favor to beg for. Working order: (1) Freeze the record today: the order confirmation showing event, date, seats, face price and every fee as separate lines, and the ticket terms you agreed to; the cancellation, postponement, or rescheduling notice with its timestamp; every refund, credit, or voucher offer and whether you accepted it; and the card statement line (last 4 digits only here). (2) Separate the honest cases: if the event was cancelled outright, seller terms and state law commonly provide a refund to the original form of payment including fees, so demand that refund in writing and the exact term they claim allows credit only or kept fees; if it was postponed or rescheduled, the terms may treat your ticket as valid for the new date with a refund window only if you act by a stated deadline, so calendar that window and act inside it in writing; if the event is on and you simply cannot attend, the terms may genuinely control, so ask about official resale or transfer options instead of assuming a refund. (3) Identify who actually took the money — venue, promoter, primary seller, or resale platform — because that merchant must reverse it, and a resale platform that refuses its own cancelled-event guarantee is held to that guarantee in writing. Demand once, in writing, with proof kept: order number, event and date, who cancelled, that you did not accept the credit, the exact amount by line including fees, and refund to the original form of payment by a date; keep names and reference numbers. (4) If they refuse or go silent, dispute in writing with your card issuer as a billing error before its deadline, attaching the order confirmation, ticket terms, and cancellation notice, and state the exact amount in dispute; do not dispute charges you genuinely owe. Doors: the seller and promoter in writing, state attorney general consumer protection, and small claims for provable amounts. Never forge a ticket or confirmation; nothing sends or files without your exact approval.',
  proof:'order confirmation with event, date, seats, face price and fees itemized, and the ticket terms; cancellation, postponement, or rescheduling notice with timestamp; every refund, credit, or voucher offer and whether accepted; resale platform guarantee if bought on resale; card statement line (last 4 digits only); written refund demand and replies with names and reference numbers'},
 /* ELF hourly 2026-12-23 08:12: a cancelled streaming
    subscription charged again was swallowed by the money
    ledger with no route, a free trial that kept charging
    after cancellation bounced as outside legal focus, "how
    do I cancel a subscription that keeps charging me?" had
    no route, and a consumer-protection denial misfiled as a
    reply. Own-case patterns only; another person
    subscription and a fully refunded, happy outcome are not
    spotted, a gym subscription stays with the gym lane, and
    forging a cancellation confirmation stays refused. */
 {id:'subscription-charge',re:/\b(cancelled|canceled|canceling|cancelling)\b[^.]{0,60}\b(subscription|free trial|trial)\b[^.]{0,90}\b(charged|charging|keeps charging|still charging|charged me again|renewed|will not refund|won't refund|refus\w* (a |the |my )?refund|no refunds?)\b|\b(subscription|free trial|trial subscription)\b[^.]{0,90}\b(keeps charging|still charging|charged me again|charging me after|charged after|renewed without|auto[- ]?renewed without|will not refund|won't refund|refus\w* (a |the |my )?refund|denied (a |the |my )?refund|no refunds?)\b|\bfree trial\b[^.]{0,90}\b(turned into|converted|became)\b[^.]{0,60}\b(paid|subscription|charged|charging)\b|\bcharged\b[^.]{0,70}\b(subscription|free trial)\b[^.]{0,70}\b(cancelled|canceled|never signed up|did not (agree|sign up|consent)|without my (consent|permission))\b|\b(will not|won't|refus\w* to) let me cancel\b[^.]{0,60}\bsubscription\b|\bsubscription\b[^.]{0,60}\b(cannot cancel|can't cancel|can not cancel|no way to cancel)\b|\b(consumer protection office|attorney general)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,90}\b(subscription|free trial|auto[- ]?renew\w*)\b/,
  name:'subscription / free-trial charge after cancellation or without consent (potential issue, not a conclusion)',avenue:'the consent clock and the billing clock decide it — a subscription or free trial that keeps charging after you cancelled, renews without the warning or consent you agreed to, or will not let you cancel is usually a negative-option, state auto-renewal, and card billing-error case, not a charge to absorb. Working order: (1) Freeze the record today: the signup screen or terms showing price, trial length, renewal date and amount, and cancellation method; any renewal reminder; your cancellation proof with date and confirmation (email, screenshot, confirmation number); and every statement line after cancellation or trial end (last 4 digits only here). (2) Identify who actually bills you, because that door must stop it: the merchant itself, an app store, or a payment service named on the statement line — cancelling inside an app does not always cancel a subscription billed by the app store, and deleting the app cancels nothing. Cancel at the biller and with the merchant, in a way that leaves proof, and demand written confirmation the subscription is closed, the final balance itemized, and no further charges will be attempted. Federal law for online negative-option offers generally requires clear disclosure, informed consent, and a simple way to stop recurring charges, and many states add auto-renewal rules on reminders and cancellation — the exact right is state law, so ask which term and which law they claim allowed each charge, by name. (3) Demand refund of post-cancellation or unconsented charges to the original form of payment, line by line with dates; a no-refunds policy line does not by itself prove a charge after cancellation was authorized. (4) Stop the money at the source: tell your bank or card issuer in writing that you revoke authorization for this merchant and dispute each post-cancellation charge as cancelled-recurring or not authorized within its deadline, and ask what stop-payment or merchant block it will place; keep paying undisputed amounts. (5) If it went to collections or your credit report, demand the itemized balance and the consent and cancellation record behind it, and dispute in writing with the collector and each bureau reporting it. Never forge or backdate a cancellation confirmation; the true paper carries harder. Doors in order: merchant and biller in writing, state attorney general consumer protection, legal aid, and small claims for provable post-cancellation charges. ELF sends nothing for you — every letter goes only on your exact approval of the exact draft.',
  proof:'signup terms or screen showing price, trial length, renewal date and amount, and cancellation method; renewal reminders or their absence; cancellation proof with date and confirmation number, email, or screenshot; statement lines after cancellation or trial end (last 4 digits only); written closure confirmation or refusal; refund demand and replies with names and reference numbers; collections letters and credit-report entries if any'},
 /* ELF hourly 2026-12-23 09:12: an unauthorized transfer
    with the bank denying the claim misfiled as a reply, an
    overdraft-fee cascade got only the generic consumer lane
    with no route beside the money ledger, "how do I dispute
    an unauthorized transfer?" bounced online, and the bank
    freezing an account with no explanation misfiled as a
    garnishment. Own-case patterns only; another person
    account and a fully refunded, happy outcome are not
    spotted, a court levy stays with the garnishment lane,
    an account opened in your name stays identity theft,
    and forging a bank statement stays refused. */
 {id:'bank-account-error',re:/\b(unauthorized|not mine|i did not (make|authorize|approve)|didn't (make|authorize|approve)|never authorized)\b[^.]{0,70}\b(transfer|withdrawal|debit|charge|payment|transaction)s?\b[^.]{0,70}\b(bank|checking|savings|account|debit card)\b|\b(bank|checking|savings|debit card)\b[^.]{0,70}\b(unauthorized|not mine|error|wrong amount|missing deposit|deposit never (showed|appeared|posted))\b|\b(bank|credit union)\b[^.]{0,60}\b(denied|refused|rejected|closed)\b[^.]{0,70}\b(claim|dispute|unauthorized|error|overdraft|transfer|refund)\b|\boverdraft\b[^.]{0,60}\b(fees?|charges?)\b[^.]{0,80}\b(will not refund|won't refund|refus\w*|denied|charged me|one (small )?purchase|cascade|each|every)\b|\b(bank|credit union)\b[^.]{0,50}\bcharged me\b[^.]{0,50}\boverdraft\b|\b(bank|credit union)\b[^.]{0,50}\b(froze|frozen|locked|closed|restricted)\b[^.]{0,50}\b(my )?(checking|savings|bank)? ?account\b|\b(my )?(checking|savings|bank) account\b[^.]{0,50}\b(froze|frozen|locked|closed|restricted)\b[^.]{0,80}\b(no explanation|will not release|won't release|kept my money|holding my money|no reason)\b|\batm\b[^.]{0,70}\b(took|kept|ate|shorted|wrong amount|did not (dispense|give)|never (dispensed|gave)|deposit (never|did not))\b|\b(consumer protection office|attorney general|cfpb|consumer financial protection)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,90}\b(bank|overdraft|unauthorized transfer|checking account)\b/,
  name:'bank account error / unauthorized transfer / overdraft fees / bank freeze (potential issue, not a conclusion)',avenue:'the notice clock and the investigation clock decide it — an unauthorized transfer or withdrawal, a bank error, an ATM that took a deposit or shorted cash, overdraft fees the bank will not refund, or your own bank freezing or closing your account with no explanation is usually an error-resolution case with deadlines, not a loss to absorb. Working order: (1) Freeze the record today: the statement showing each disputed line with date and amount (last 4 digits only here, never a full account number, card number, PIN, password, or Social Security number), when you first noticed it, every call with date, name, and claim or reference number, and any denial letter. (2) Give error notice fast, in writing, to the error-resolution address on your statement — not only by phone or branch chat: for consumer checking, savings, and debit-card accounts, federal Regulation E generally protects unauthorized transfers and bank errors, your protection is strongest when you report quickly (within 2 business days of learning of a lost or stolen access device, and generally within 60 days after the statement showing the error was sent), and the bank generally must investigate within 10 business days or provisionally credit the amount while it takes up to 45 days, longer for new accounts and some transactions — ask for the claim number, whether provisional credit was issued, and the exact date the investigation ends. If the bank denies, demand in writing the documents and facts it relied on and ask for reinvestigation with anything it missed; a bare denial is not the end of the road. (3) Overdraft fees are a separate track: ask for the fee schedule and account agreement line allowing each fee, whether you opted in to debit-card overdraft coverage, the posting order that multiplied one small purchase into many fees, and a courtesy reversal of the cascade in writing — then set low-balance alerts, consider opting out of overdraft coverage, and keep a small buffer, because stopping the next cascade protects rent money while you dispute the last one. (4) If your own bank froze, restricted, or closed the account, demand in writing which it is — a court levy or garnishment (that has its own exemption-claim clock; say so and ELF maps that lane), a suspected-fraud hold, or the bank own decision — plus the exact condition and date for release and when any remaining balance check will be mailed; if exempt money like Social Security is trapped, say so in writing at once. Do not try to dodge a real court levy; challenge it through the exemption process instead. (5) Protect the household meanwhile: redirect direct deposit and autopay carefully so rent and utilities do not bounce, and keep paying undisputed amounts. Never forge or alter a bank statement; the true paper carries harder. Doors in order: the bank error-resolution address in writing, a Consumer Financial Protection Bureau complaint, the bank primary regulator (ask which charter: OCC, FDIC, Federal Reserve, NCUA for a credit union, or your state banking department), state attorney general consumer protection, legal aid, and small claims for provable amounts. ELF sends nothing for you — every letter goes only on your exact approval of the exact draft.',
  proof:'statement lines with dates and amounts (last 4 digits only); when you first noticed the error; written error notice with proof of sending and the claim or reference number; provisional-credit notice or its absence; denial letter and the documents the bank says it relied on; fee schedule, overdraft opt-in record, and posting order for fee disputes; freeze or closure letter stating the reason category, release condition, and balance-check date; regulator or consumer-protection replies with reference numbers'},
 /* ELF hourly 2026-12-23 10:12: an induced payment -- a
    scammer posing as the bank talking the user into a Zelle
    send, gift-card codes read to a fake IRS caller, a wire
    sent under a lie -- spotted NO issue, "how do I get my
    money back after a wire transfer scam?" hit the fraud
    refusal, and a Cash App seller scam misfiled as a letter
    the user sent. Induced-but-authorized is its own lane:
    recall clock first, honest limits (a payment you were
    tricked into sending is not automatically an unauthorized
    transfer), recovery-scam warning. Another person scam
    and a fully refunded, happy outcome are not spotted, a
    truly unauthorized transfer stays bank-account-error,
    and asking ELF to scam someone stays refused. */
 {id:'payment-scam',re:/\b(scammer|imposter|impostor|someone posing|posing as|pretending to be|claimed to be|claiming to be)\b[^.]{0,90}\b(talked|tricked|convinced|pressured|told|got) me\b[^.]{0,70}\b(send|sending|sent|pay|paying|paid|buy|buying|bought|wire|wiring|transfer|gift cards?|zelle|venmo|cash app|paypal|crypto|bitcoin|money order)\b|\b(tricked|talked|conned|scammed|convinced|pressured) me into\b[^.]{0,70}\b(sending|sent|paying|paid|buying|bought|wiring|wired|transferring|gift cards?|zelle|venmo|cash app|paypal|wire|crypto|bitcoin|money order)\b|\b(i|we) (sent|paid|wired|transferred)\b[^.]{0,80}\b(zelle|venmo|cash app|paypal|wire transfer|gift cards?|crypto|bitcoin|money order)\b[^.]{0,90}\b(scam\w*|blocked me|never (shipped|arrived|sent)|disappeared|fake|posing|pretending|seller|will not (reverse|refund)|refus\w*|denied)\b|\b(zelle|venmo|cash app|paypal|wire transfer|gift cards?|crypto|bitcoin|payment app)\b[^.]{0,70}\bscam\w*\b[^.]{0,90}\b(will not (reverse|refund)|refus\w*|denied|blocked|never (shipped|arrived)|money back|get my money)\b|\b(bought|buying|purchased)\b[^.]{0,50}\bgift cards?\b[^.]{0,90}\b(read|gave|giving|sent|told|claiming|irs|scammer|code|pin)\b|\b(gift cards?|zelle|venmo|cash app|wire)\b[^.]{0,60}\b(codes?|pin)\b[^.]{0,60}\b(read|gave|sent|told)\b|\b(seller|buyer)\b[^.]{0,70}\b(zelle|venmo|cash app|paypal|wire|gift cards?)\b[^.]{0,80}\b(blocked me|never (shipped|arrived|sent)|disappeared|scam\w*|fake)\b|\b(consumer protection office|attorney general|cfpb|consumer financial protection|ftc)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,90}\b(zelle|venmo|cash app|gift cards?|wire transfer|payment scam|scam payment)\b/,
  name:'induced-payment scam / Zelle, wire, gift-card, payment-app (potential issue, not a conclusion)',avenue:'the recall clock decides what is still possible — a payment you were tricked into sending yourself (Zelle, Venmo, Cash App, PayPal, a wire, gift-card codes, crypto, a money order) is usually treated differently from a transfer you never authorized at all, so speed and honest framing matter more than any form. Working order: (1) Stop the bleed this hour: send no more money, codes, or remote access to anyone about this, however official they sound — a second caller offering to recover it for an upfront fee is the recovery-scam sequel, and real agencies and banks do not demand gift cards, wire, crypto, or secrecy. (2) Call the sending bank or payment app fraud line now, then confirm in writing: say plainly you were induced by fraud, ask for an immediate recall or reversal request to the receiving institution, a fraud claim number, whether the receiving account can be frozen, and the exact deadline and address for your written dispute; if the first answer is no because you pressed send, escalate in writing with the deception facts and ask what fraud-induced-payment policy, network rule, or error-resolution right they applied — do not mislabel it unauthorized if you did send it, because the true facts carry harder and a false label can sink the claim. Gift cards: call the card issuer number on the card or receipt at once and ask it to freeze any unspent balance; wire: ask the sending bank for a recall and the transfer reference and receiving bank details; crypto: preserve wallet addresses and transaction IDs, recovery is rarely possible and anyone guaranteeing it is lying. (3) Freeze the record: screenshots of chats, ads, listings, profiles, phone numbers, emails with headers if you have them, receipts, confirmation and transaction numbers, gift-card numbers kept private (last 4 only here, never full codes, PINs, passwords, or account numbers), and a timeline of exact words used to pressure you. (4) Report where it builds the paper trail: local police report, FTC at ReportFraud.ftc.gov, FBI IC3 at ic3.gov if it was online or a wire, state attorney general consumer protection, and a CFPB complaint if your bank or payment app will not investigate or explain its denial in writing. (5) Protect the accounts they touched: change passwords from a clean device, turn on two-factor, check for new payees, forwarding rules, and remote-access apps, and freeze credit if you gave identity details. Never forge a receipt or chat log. Doors in order: sending bank or app fraud team in writing, receiving institution through the recall, gift-card issuer freeze, police, FTC, IC3, state attorney general, CFPB, legal aid, and small claims only if a real identifiable defendant with assets exists. ELF sends nothing for you — every letter goes only on your exact approval of the exact draft.',
  proof:'timeline with exact pressure words and impersonated identity; chats, ads, listings, profiles, phone numbers, emails preserved unedited; receipts and confirmation or transaction numbers for each send (last 4 digits only here, never full gift-card codes, PINs, passwords, or account numbers); bank or app fraud claim number, recall request and answer, denial letter and policy cited; gift-card issuer freeze answer; police, FTC, IC3, attorney general, or CFPB report numbers'},
 /* ELF hourly 2026-12-23 13:12: an online order that never
    arrived -- paid, label created, no delivery, store will not
    refund -- spotted NO issue and filed only a money ledger,
    and the plain question dead-ended. Non-delivery is its own
    lane: promised-ship-date / 30-day rule, who took the money,
    marketplace guarantee window, card billing-error clock.
    Another person order and a fully refunded, happy outcome
    are not spotted; a payment-app seller scam stays with
    payment-scam and event tickets stay with their lane. */
 {id:'online-order',re:/\b(ordered|bought|purchased|paid for)\b[^.]{0,90}\b(online|from (a |the )?(website|store|seller|marketplace|shop))\b[^.]{0,110}\b(never (arrived|shipped|delivered|came|received)|not (arrived|shipped|delivered|received)|still (has not|hasn't|not) (arrived|shipped|delivered)|no delivery|label created|tracking (has not|hasn't|never) (moved|updated))\b|\b(online|internet|mail) (order|purchase)\b[^.]{0,90}\b(never (arrived|shipped|delivered|came)|not (arrived|shipped|delivered|received)|still (has not|hasn't|not) (arrived|shipped|delivered)|missing|label created)\b|\b(order|package|parcel|shipment)\b[^.]{0,70}\b(never (arrived|shipped|delivered|came)|not (delivered|received)|marked delivered\s+but\s+(never|not|i never|we never))\b[^.]{0,110}\b(store|seller|merchant|marketplace|website|shop|will not (refund|reship)|won't (refund|reship)|refus\w*|denied|no refund)\b|\b(store|seller|merchant|marketplace|website|shop)\b[^.]{0,80}\b(never shipped|did not ship|didn't ship|has not shipped|hasn't shipped|never sent (my|the) order)\b[^.]{0,90}\b(refund|will not|won't|refus\w*|denied|kept (my|the) money|charged)\b|\bcharged\b[^.]{0,60}\bfor (an? |the )?(order|item|product)\b[^.]{0,70}\b(never (received|arrived|delivered)|not received|did not receive|didn't receive)\b|\b(consumer protection office|attorney general|ftc)\b[^.]{0,60}\b(denied|closed|dismissed|declined)\b[^.]{0,90}\b(online order|never (arrived|shipped|delivered)|non-?delivery|package never)\b/,
  name:'online order never arrived / never shipped, refund refused (potential issue, not a conclusion)',avenue:'the promised ship date and the card-dispute clock decide it — an online, mail, or phone order you paid for that never shipped or never arrived, with the store, seller, or marketplace refusing a refund, is a non-delivery case with its own clocks, not a loss to absorb and not store credit you must accept. Working order: (1) Freeze the record today: order confirmation with order number, item, every amount line including shipping and tax, the promised ship or delivery date shown at checkout, tracking history screenshots (label created with no carrier movement is evidence, not delivery), every message with the seller, and the statement line (last 4 digits only here, never a full card number, password, or Social Security number). (2) Name who took the money — the store, a third-party seller, or the marketplace — because that merchant must refund it, and hold a marketplace to its own buyer-guarantee in writing inside its claim window; a carrier claim is usually the shipper to file, so do not let the seller bounce you to the carrier alone. (3) Demand once, in writing, with a date: cancel the order and refund the full amount including shipping to the original form of payment. General information: the federal Mail, Internet, or Telephone Order Merchandise Rule generally requires a seller to ship by the time stated, or within 30 days if no time was stated, and if it cannot, to offer you the choice to cancel for a prompt full refund — a delay notice asking you to wait is a choice, not an order, and silence rules have limits, so answer it in writing either way. A no-refunds policy does not by itself prove keeping money for goods never delivered was agreed. (4) If refused or ignored, dispute in writing with your credit-card issuer as a billing error for goods not delivered before its deadline — generally within 60 days after the statement showing the charge was sent — with the confirmation, tracking, and your written demand attached, and keep paying undisputed amounts. Debit and payment-app purchases usually carry different, sometimes weaker, rights: ask the bank or app in writing what non-delivery or purchase-protection claim applies and its exact deadline, and never mislabel a purchase you made as unauthorized, because the true facts carry harder. (5) Marked delivered but nothing here is a different proof problem: check the address on the order, delivery photo and location scan, ask the carrier for a trace and the seller to reship or refund under its policy, and if there is real evidence someone took it from the porch, that theft piece is a police report — say which facts you actually have, do not guess. Never forge a tracking page, receipt, or delivery photo. Doors in order: seller and marketplace in writing, card issuer billing-error dispute, state attorney general consumer protection, FTC report at ReportFraud.ftc.gov, legal aid, and small claims for provable amounts against an identifiable seller. ELF sends nothing for you — every letter goes only on your exact approval of the exact draft.',
  proof:'order confirmation with promised ship/delivery date and every amount line; tracking history showing label-only, stalled, or marked-delivered status; seller and marketplace messages and any delay or option notice; your written cancel-and-refund demand with proof of sending; statement line (last 4 digits only); marketplace guarantee claim and card-dispute numbers and deadlines; carrier trace or delivery photo if marked delivered'},
 /* ELF hourly 2026-12-28 00:12: a medical / pharmacy error
    (wrong medication, wrong-site surgery, wrong tooth pulled,
    misdiagnosis) spotted NO issue and the plain question
    dead-ended. It is its own lane: safety and records first,
    licensing-board and facility doors, limitations clock and
    expert review named honestly. Another person error and a
    fully settled, happy outcome are not spotted; a pure
    surprise-bill fight stays with medical-surprise-bill. */
 {id:'medical-error',re:/\bmedical malpractice\b|\b(pharmacy|pharmacist|doctor|nurse|hospital|clinic|dentist|surgeon|provider)\b[^.]{0,70}\b(gave|dispensed|prescribed|administered|filled)\b[^.]{0,50}\b(wrong|incorrect|someone else'?s)\b[^.]{0,40}\b(medication|medicine|pills?|drug|dose|dosage|prescription)\b|\b(wrong|incorrect) (medication|medicine|pills?|drug|dose|dosage|prescription)\b[^.]{0,70}\b(pharmacy|pharmacist|doctor|nurse|hospital|clinic|emergency room|er|made me|sent me|ended up)\b|\b(doctor|surgeon|dentist|hospital)\b[^.]{0,60}\b(operated on|removed|pulled|amputated|replaced)\b[^.]{0,40}\b(wrong|healthy)\b|\bwrong[- ]site (surgery|operation)\b|\b(left|forgot)\b[^.]{0,40}\b(sponge|instrument|gauze|tool)\b[^.]{0,40}\b(inside|in) (me|my body)\b|\bmisdiagnosed\b|\b(doctor|hospital|clinic|emergency room|er)\b[^.]{0,70}\b(sent me home|discharged me|missed)\b[^.]{0,70}\b(heart attack|stroke|appendicitis|sepsis|infection|fracture|broken)\b|\b(diagnosis|diagnosed)\b[^.]{0,50}\b(too late|delayed|missed)\b[^.]{0,60}\b(cancer|tumor|stroke|heart)\b/,
  name:'medical / pharmacy error — wrong medication, wrong-site procedure, misdiagnosis (potential issue, not a conclusion)',avenue:'safety first, then records, then the clock — a wrong medication or dose, a wrong-site or wrong-tooth procedure, a retained surgical item, or a missed or delayed diagnosis is its own case, and a bad outcome alone does not prove malpractice: the questions are whether care fell below the standard and whether that caused the harm, which usually takes an independent medical expert to answer. Working order: (1) If you may still be harmed — wrong drug taken, worsening symptoms, fever, severe pain — get medical care now and tell the treating team exactly what happened; do not stop or double a medication on your own to compensate. (2) Preserve, do not throw away: the pill bottle and remaining pills with the label, prescription and pharmacy receipt, discharge papers, consent forms, and photos of labels and injuries with dates; write your timeline now while it is fresh — who, where, dates, exact words. (3) Request your complete records in writing from the pharmacy, provider, and facility — prescription and fill history, chart notes, operative report, imaging and labs — and keep proof of the request; records can be amended by addendum, so an early complete copy matters, and never alter or forge a record, label, or bill. (4) Doors that do not need a lawsuit: the facility patient advocate or risk-management office in writing, the state board that licenses the professional (medical board, board of pharmacy, dental board) for a complaint about the license, the state health department for a facility, and your insurer if bills followed the error — a surprise or balance bill by itself is its own billing case, tell me if that is the fight. (5) The money clock is real and state-set: malpractice filing deadlines are often shorter than ordinary injury deadlines, some states require pre-suit notice, an expert affidavit, or a review panel first, and some cap certain damages — so a medical-malpractice attorney or legal aid review this month, not someday; many review free and work on contingency, ask the fee and costs in writing. Do not sign a settlement, release, or refund agreement, and do not give a recorded statement to their insurer, before that review — a quick refund can quietly waive the injury claim. Keep every bill, lost-work record, and follow-up cost; never type your full member ID, Social Security number, or full medical records here — dates, amounts, and last 4 digits only. ELF sends nothing for you — every complaint goes only on your exact approval of the exact draft.',
  proof:'pill bottle and remaining medication with label photos, prescription and pharmacy fill receipt, discharge and consent papers, complete records requested in writing with proof of request, your dated timeline with names and exact words, follow-up and emergency records tying harm to the error, bills and lost-work records, every letter from the facility, board, or insurer with dates'},
 /* ELF hourly 2026-12-28 02:12: a car crash another driver caused
    (ran a red light, rear-ended, insurer lowball or denial) spotted
    only as assault or generic insurance denial, and the plain
    question dead-ended. It is its own lane: medical care and the
    police report first, recorded-statement and release caution,
    property and injury kept separate, UM/UIM and the state
    limitations clock named honestly. Another person crash, a fully
    settled happy outcome, and a ticket-only fender bender are not
    spotted; an intentional ramming stays assault. */
 {id:'car-accident',re:/\b(car|auto|vehicle|truck|motorcycle|bike) (accident|crash|collision|wreck)\b|\brear[- ]ended\b|\b(driver|car|truck|vehicle)\b[^.]{0,50}\b(hit|ran into|sideswiped|t-boned|rear[- ]ended)\b[^.]{0,30}\b(my|our|me)\b|\b(ran|running) (a |the )?(red light|stop sign)\b[^.]{0,60}\b(hit|crash|collision)\b|\bhit[- ]and[- ]run driver\b|\bdrunk driver\b[^.]{0,50}\b(hit|crash)\b|\b(fender bender|accident|crash|collision)\b[^.]{0,90}\b(insurance|insurer|claim|injured|hurt|neck|back pain|hospital)\b/,
  name:'car accident another driver caused — injury, damage, insurer lowball or denial (potential issue, not a conclusion)',avenue:'medical care and the paper first, settlement last — a crash another driver caused is its own case, and fault, injury, and value are three separate questions the evidence has to carry; an early low offer is a business move, not a valuation. Working order: (1) If you are hurt or pain is growing — neck, back, head, numbness — get medical care now and tell the provider it was a crash; gaps in treatment are used against injury claims, and never exaggerate symptoms or forge a bill, estimate, or report. (2) Freeze the record: police report number and how to get the report, photos of both cars, plates, damage, skid marks, lights and signs, dashcam or nearby camera locations before footage is overwritten, the other driver name, plate, and insurer from the exchange, witness names and numbers, and your dated timeline in your own words. (3) Notify your own insurer promptly even when the other driver was at fault — your policy usually requires it — and ask in writing what your own coverages pay regardless of fault: medical payments or PIP where your state has it, collision, rental, and uninsured or underinsured motorist coverage if the other driver has no insurance or too little; those deadlines can be short. (4) The other driver insurer is not your insurer: you generally do not have to give them a recorded statement or sign a broad medical release to open the claim, and a quick check with a release ends the injury claim even if pain shows up later — property damage to the car and bodily injury are separate claims, so do not let a car-repair settlement quietly release the injury side; read every release line before signing anything. (5) Keep every bill, lost-work record, repair estimate, and rental receipt, and demand decisions in writing: if the insurer denies fault or lowballs, ask for the exact facts and policy language relied on, then doors in order are a written demand with the report, photos, and bills attached, a complaint to your state insurance department, legal aid or a personal-injury attorney review (many free, contingency common — fee and costs in writing), and small claims for provable property amounts. The filing clock is state-set and comparative-fault rules differ by state, so treat this month as the deadline to get reviewed, not someday. Never type a full policy, license, or Social Security number here — claim number, dates, amounts, and last 4 digits only. ELF sends nothing for you — every demand goes only on your exact approval of the exact draft.',
  proof:'police report number and report copy, photos of both vehicles, plates, damage, lights, signs and scene, dashcam or camera locations, other driver and insurer exchange details, witness names and numbers, medical records and bills tying injury to the crash, lost-work records, repair estimates and rental receipts, every insurer letter, offer, and release with dates, your dated timeline'},
 /* ELF hourly 2026-12-28 03:12: nursing-home / assisted-living
    neglect (bedsores, repeated falls, dehydration, wandering,
    staff abuse) spotted NO issue. It is its own lane: resident
    safety first, ombudsman + state survey doors, records and
    care-plan proof, discharge/retaliation and arbitration
    honesty. A neighbor's parent and a fully settled, happy
    outcome are not spotted; a pure facility bill is not neglect. */
 {id:'nursing-home-neglect',re:/\b(nursing home|assisted living|long[- ]term care|skilled nursing|care home|memory care)\b[^.]{0,100}\b(neglect\w*|abus\w*|bedsores?|pressure (ulcer|injur\w*|sore)|fell|falls?|broken (hip|bone)|dehydrat\w*|malnutri\w*|lost (a lot of )?weight|weight loss|left (in|lying in) (soiled|wet|her own|his own)|not turned|missed (her |his |my )?(medication|medicine|dose)|wandered|wandering|eloped|bruis\w*|restrained|tied (her|him|me|to)|untreated|sepsis|infection|hit (her|him|me)|struck|rough handling|dropped (her|him|me)|no water|without water|call button|ignored)\b|\b(bedsores?|pressure (ulcer|injur\w*|sore)|dehydrat\w*|malnutri\w*)\b[^.]{0,80}\b(nursing home|assisted living|long[- ]term care|skilled nursing|care home|facility|staff)\b|\b(nursing home|assisted living|long[- ]term care) (neglect|abuse)\b/,
  name:'nursing-home / assisted-living neglect or abuse (potential issue, not a conclusion)',avenue:'resident safety first, then outside doors — bedsores or pressure injuries, repeated falls, dehydration or weight loss, missed medication, wandering out, unexplained bruises, or staff rough handling in a nursing home or assisted living is its own case, and one fall or one sore alone does not prove neglect: the questions are what the care plan required, what actually happened, and whether the facility knew the risk. Working order: (1) If the resident is in danger now, severely dehydrated, infected, injured, or being hurt — call 911 or get a hospital evaluation now; do not wait on the facility to grade itself, and do not move the resident yourself if moving could injure them. (2) Preserve proof with dates: photos of sores, bruises, room and call-button conditions (resident consent where possible, no other residents in frame), your visit log with dates, times, exact words and staff names, the admission papers and care plan, medication list, fall and incident reports you were given, and every bill — never alter a record or photo. (3) Request the complete chart in writing — care plan, nursing notes, turning and intake logs, fall-risk assessments, staffing assignments for the dates in question — the resident or their authorized representative generally has the right to see and copy records; keep proof of the request. (4) Doors outside the building, no lawsuit needed: the Long-Term Care Ombudsman for that facility (free, resident-focused, can visit and mediate), a complaint to the state survey agency / health department that licenses and inspects nursing homes (complaints can trigger an unannounced survey), Adult Protective Services for suspected abuse or neglect, police if someone was assaulted, and the state Medicaid Fraud Control Unit if billing for care not given is part of it. Retaliation against a resident or family for complaining is prohibited — write down any threat, room move, or discharge talk with dates. (5) If the facility threatens discharge or transfer, that has its own notice and appeal rights and clocks — get the notice in writing and ask the ombudsman the same day; do not sign discharge, arbitration, or settlement papers under pressure, and check whether admission papers buried an arbitration clause, because it can change where a claim is heard. (6) Money clock: neglect and injury filing deadlines are state-set and can be short, expert review is usually needed, and an elder-law or nursing-home attorney or legal aid review this month matters — many review free. Keep hospital, transport, and extra-care costs. Never type the resident full Social Security or Medicare number here — last 4 digits only. ELF sends nothing for you — every complaint goes only on your exact approval of the exact draft.',
  proof:'dated photos of sores/bruises/room conditions, visit log with dates/times/staff names/exact words, admission papers and care plan, medication list, fall/incident reports, complete chart requested in writing with proof of request, hospital or ER records, bills and extra-care costs, any discharge or arbitration papers, every reply from the facility, ombudsman, or survey agency with dates'},
 /* ELF hourly 2026-12-28 06:12: a neighbor's dog biting the user
    (stitches, owner will not pay) spotted NO issue, and a loose dog
    attacking a child misrouted to assault. Dog bite is its own
    lane: medical/rabies first, animal-control record, owner and
    homeowners-insurance doors, strict-liability vs one-bite
    honesty. A third person bitten, a fully settled happy outcome,
    the user's own dog as the biter, and a pure vet bill are not
    spotted as the victim case; a dog set on someone stays assault. */
 {id:'dog-bite',re:/\b(dog|pit bull|rottweiler|german shepherd)\b[^.]{0,60}\b(bit|bites|biting|bite|bitten|attacked|attacks|mauled|lunged at|knocked (me|my|her|him|us) down)\b|\b(bit|bitten|mauled|attacked) by\b[^.]{0,40}\b(dog|pit bull|rottweiler|german shepherd)\b|\bdog (bite|attack)\b|\b(loose|unleashed|stray|off[- ]leash) dog\b[^.]{0,80}\b(bit|attack\w*|injur\w*|hurt|stitches|hospital|chased)\b/,
  name:'dog bite / animal attack — injury, medical bills, owner or insurer will not pay (potential issue, not a conclusion)',avenue:'medical care first, animal-control record second, settlement last — a dog bite is its own case, and who pays depends on your state rule: some states make the owner liable for a bite even the first time, others ask whether the owner knew the dog was dangerous or was negligent with a leash, fence, or warning, and provocation or trespassing can be raised as defenses, so the facts have to be frozen before anyone argues them. Working order: (1) Wash the wound and get medical care now — urgent care or ER for punctures, stitches, a child bitten, or any sign of infection — and ask about tetanus and rabies risk; do not wait to see if it gets better, and tell the provider it was a dog bite. (2) Report it to animal control or the local health department and keep the report number: that report is what forces vaccination and quarantine records into the open and creates the official record if this dog bites again; police too if the owner threatened you or set the dog on you. (3) Freeze proof with dates: photos of the wound, torn clothing, the scene, fence or gate, and the dog if you can take them safely from a public place — never trespass or go back near the dog for a photo, and never harm the dog or owner in retaliation. Write down the owner name and address, witnesses, whether the dog was loose or leashed, and anything showing the owner knew of prior bites, lunging, or complaints. (4) The money usually comes from the owner homeowners or renters insurance, not the owner pocket: demand in writing that the owner report it to their insurer, keep every medical bill, lost-work record, and dated scar photos as healing goes, and do not give their insurer a recorded statement or sign a release before treatment is finished — a quick check ends the claim even if infection or scarring shows up later. If a child was bitten, be extra careful: child settlements often need court approval and the clock rules differ, so do not rely on extra time. (5) Doors in order: animal control, written demand to owner and insurer with the report, photos, and bills, legal aid or a personal-injury attorney review (many free, contingency common — fee and costs in writing), and small claims for provable amounts. The filing clock is state-set, so treat this month as the deadline to get reviewed. Never type a full policy or Social Security number here — claim number, dates, amounts, and last 4 digits only. ELF sends nothing for you — every demand goes only on your exact approval of the exact draft.',
  proof:'animal-control or health-department report number, medical records and bills tying treatment to the bite, dated wound and scar photos, torn clothing, scene/fence/leash photos taken safely, owner name and address, witness names and numbers, anything showing prior bites or complaints or a broken fence or leash-law violation, lost-work records, every insurer letter, offer, and release with dates, your dated timeline'},
 /* ELF hourly 2026-12-28 07:12: a slip/trip-and-fall on someone
    else's premises -- wet grocery floor with no sign, broken
    sidewalk, icy parking lot -- spotted NO issue at all, so the
    user got no incident-report, hazard-photo, video-preservation,
    or notice/knowledge route while the hazard and footage were
    being cleaned up and overwritten. Now its own lane: medical
    first, incident report + hazard proof before cleanup, written
    video-preservation demand, who controlled the spot (owner vs
    tenant vs city), notice and comparative-fault honesty, short
    government-claim clocks, no recorded statement/release before
    treatment done. A third person who fell, a fully settled happy
    outcome, a fall at the user's own home with no one else in
    control, and a fall at work (workers-comp lane) are not spotted
    as this case. */
 {id:'slip-fall',re:/\b(slipped|slip) and fell\b|\bslip[- ]and[- ]fall\b|\btrip[- ]and[- ]fall\b|\b(slipped|tripped|fell)\b[^.]{0,70}\b(wet floor|spill\w*|ice|icy|broken (sidewalk|step|stair|stairs|railing|tile|curb)|uneven (sidewalk|pavement|floor)|cracked sidewalk|pothole|loose (rug|mat|tile|handrail|step)|missing handrail|no wet[- ]floor sign|grocery store|supermarket|store|restaurant|parking lot|sidewalk|staircase|apartment (complex|building)|mall|hotel|business|premises)\b|\b(tripped|tripping) (on|over)\b[^.]{0,50}\b(broken|uneven|raised|cracked|loose|wet|icy|pothole|sidewalk|curb|step|rug|mat|cord|debris|threshold)\b|\bfell (on|down)\b[^.]{0,45}\b(ice|wet floor|broken|stairs|steps|sidewalk|parking lot|spill)\b/,
  name:'slip and fall / trip and fall on someone else premises — injury, hazard, owner or insurer will not pay (potential issue, not a conclusion)',avenue:'medical care first, hazard proof second, settlement last — a fall on someone else property is its own case, and it is won or lost on two facts that disappear fast: what the hazard was, and whether the owner knew or should have known about it in time to fix or warn. Working order: (1) Get medical care now and tell the provider exactly how and where you fell; keep every bill, work-loss record, and dated injury photos as healing goes, and do not minimize pain on the first visit to be polite — that first record is quoted back later. (2) Freeze the hazard before it is cleaned or repaired: dated photos and video of the wet floor, spill, ice, broken step, raised sidewalk, lighting, and any missing warning sign, from several angles with something for scale, plus the shoes and clothing you wore, kept unwashed. Never trespass or go back somewhere unsafe for a photo. (3) Make the paper record the same day: ask the manager or owner for an incident report, write down the name of everyone you spoke to, and keep a copy or photograph it; if they refuse, write that refusal down with date and time. Send a short written demand that they preserve surveillance video, cleaning and inspection logs, and prior complaints about that spot — video is routinely overwritten in days, and that letter is what makes destroying it a problem for them. (4) Name who controlled the spot, because that decides who pays: the business tenant, the property owner or landlord, a cleaning or snow-removal contractor, or the city for a public sidewalk — and they will blame each other, so put each on written notice rather than picking one. If a city, county, or other government body may be responsible, act this month: government claims often require a special written notice within a short window, sometimes 30 to 180 days, and missing it can end the claim no matter how strong the facts are. (5) Know the honest defenses so nothing surprises you: they will argue the hazard was open and obvious, that it appeared moments before with no time to fix it, or that you were not watching, on your phone, or in the wrong shoes — most states reduce an award by your share of fault rather than erase it, and a few are harsher, so the timeline of how long the hazard sat there and any prior complaints matter more than arguing. Do not give their insurer a recorded statement, sign a release, or accept a quick check before treatment is finished, and ask whether medical-payments coverage exists, which can pay bills without proving fault. Never exaggerate an injury or forge a bill or photo; the true record carries harder. Doors in order: incident report and preservation demand in writing, owner and insurer in writing with photos and bills, government claim notice if public property is involved, legal aid or a personal-injury attorney review (many free, contingency common — fee and costs in writing), and small claims for provable amounts. The filing clock is state-set, so treat this month as the deadline to get reviewed. Never type a full policy or Social Security number here — claim number, dates, amounts, and last 4 digits only. ELF sends nothing for you — every demand goes only on your exact approval of the exact draft.',
  proof:'incident report or your dated note that one was refused, dated hazard photos/video before cleanup or repair, shoes and clothing kept, surveillance-video and cleaning/inspection-log preservation demand with proof of sending, names of manager and witnesses, anything showing how long the hazard was there or prior complaints, medical records and bills tying treatment to the fall, lost-work records, every insurer letter, offer, and release with dates, government claim notice if public property, your dated timeline'},
 /* ELF hourly 2026-12-28 11:12: a defective product that injured
    the user or burned the home -- exploding phone battery, ladder
    rung that snapped, recalled heater that caught fire -- spotted
    NO issue or only generic consumer/billing, and the plain
    question misrouted to assault, so no preserve-the-product,
    recall-check, CPSC-report, or manufacturer/insurer route was
    given while the product was being thrown away or sent back.
    Now its own lane: medical/fire safety first, keep the product,
    packaging, and receipt untouched, photograph model/serial and
    damage, check and save any recall, report to the safety
    regulator, written notice to manufacturer and seller, no
    recorded statement, release, or surrender of the product
    without advice. A third person injured, a fully settled happy
    outcome, and a no-injury refund-only defect are not spotted as
    this case. */
 {id:'product-liability',re:/\bproduct liability\b|\bdefective (product|battery|ladder|heater|appliance|tool|toy|car seat|tire|brakes?|airbag|phone|charger|e-?bike|scooter|stroller|crib|machine|device|equipment)\b[^.]{0,80}\b(injur\w*|hurt|broke|burn\w*|fire|explod\w*|hospital|stitches|denied|claim|will not pay|refus\w*|recalled|damaged|destroyed)\b|\b(battery|phone|charger|heater|appliance|e-?bike|scooter|laptop|tablet)\b[^.]{0,50}\b(exploded|caught fire|burst into flames|melted|overheated)\b[^.]{0,60}\b(burn\w*|injur\w*|hurt|hospital|apartment|house|home|damaged|destroyed|fire)\b|\b(recalled|recall)\b[^.]{0,70}\b(injur\w*|hurt|broke|burn\w*|fire|hospital|claim|denied)\b|\b(manufacturer|company|maker)\b[^.]{0,60}\b(defective|recall\w*)\b[^.]{0,60}\b(injur\w*|hurt|burn\w*|broke|claim|denied|will not pay)\b|\b(ladder|chair|stroller|crib|car seat|tire|brakes?|airbag|tool|machine)\b[^.]{0,50}\b(snapped|collapsed|failed|broke apart|gave way)\b[^.]{0,60}\b(defective|recalled|injur\w*|broke my|hurt|hospital)\b/,
  name:'defective product / product liability — product injured you or damaged your home, manufacturer or insurer will not pay (potential issue, not a conclusion)',avenue:'safety first, preserve the product second, settlement last — a defective-product case is won or lost on the product itself, and the most common way people lose it is throwing the product away, repairing it, or mailing it back to the manufacturer before anyone independent has seen it. Working order: (1) Medical care first if you are hurt, and tell the provider a product caused it; if there was fire or a battery explosion, make sure the fire department or utility has cleared the scene and keep that report number, and never use, charge, or plug the product in again. (2) Preserve everything untouched: keep the product exactly as it is, plus packaging, instructions, warnings, receipt or order record, and every accessory; photograph the damage, injuries, model and serial numbers, and warning labels before anything is moved, and store it somewhere safe and dry. Do not repair, modify, clean, or surrender it to the manufacturer, seller, or insurer without written advice — if they demand it back, ask in writing what testing they will do and whether you get it back, because their inspection can become the only inspection. (3) Check for a recall and save the proof: search the exact model on the federal safety recall database (SaferProducts.gov / CPSC for consumer products, NHTSA for vehicles and tires, FDA for food, drugs, and medical devices) and screenshot any recall, prior complaints, or warnings with dates; a recall helps but is not required, and no recall does not end the case. Report your incident to that same regulator — those reports are what force recalls and show the maker had notice. (4) Put each party on written notice rather than picking one: manufacturer, seller or retailer, and importer if it was made abroad, plus your own homeowners, renters, or auto insurer if property was damaged; they will blame each other, misuse, or wear and tear, so your dated timeline of normal use, maintenance, and exactly what failed matters. Be honest about any modification, ignored warning, or overdue recall repair — hiding it hurts more than the fact itself, and most states reduce an award by your share of fault rather than erase it. (5) Do not give a recorded statement, sign a release, or accept a refund-or-replacement check as full settlement before treatment is finished and property losses are counted; a quick refund can be drafted to end the injury claim too, so read every line. Keep medical bills, lost-work records, repair and replacement estimates, and dated injury photos as healing goes. Doors in order: regulator report and recall record, written notice to manufacturer and seller with photos and proof of purchase, your own insurer claim for property damage, legal aid or a product-liability/personal-injury attorney review (many free, contingency common — fee, costs, and expert expenses in writing, because expert inspection is often the deciding cost), and small claims for provable property amounts. The filing clock is state-set and some states add a separate outer deadline from when the product was sold, so treat this month as the deadline to get reviewed. Never type a full policy or Social Security number here — claim number, model and serial, dates, amounts, and last 4 digits only. ELF sends nothing for you — every notice goes only on your exact approval of the exact draft.',
  proof:'the product itself preserved untouched with packaging, instructions, and warnings, receipt or order record, dated photos of damage, injuries, model and serial numbers and warning labels, recall search screenshots and regulator report number (CPSC/SaferProducts, NHTSA, or FDA), fire department or police report if fire or explosion, medical records and bills tying treatment to the product, property repair/replacement estimates, lost-work records, every manufacturer, seller, and insurer letter, offer, and release with dates, your dated timeline of normal use and what failed'},
 /* ELF hourly 2026-12-28 12:12: false statements about the user --
    a former boss posting lies online that cost a job offer, an ex
    posting false claims that cost business clients, a coworker
    rumor, a neighbor telling everyone the user is a thief --
    spotted NO issue, the plain defamation question dead-ended,
    and worst, quoting the false claim ("saying I stole money")
    was flagged as the USER'S OWN sensitive admission, blocking
    sends. Now its own lane: preserve the exact statement before
    any takedown, false fact vs opinion/truth honesty, who
    published it to whom, damages proof, written retraction
    demand, platform/HR doors with honest limits, short clock.
    A third person defamed, a fully settled happy outcome, the
    user as the one spreading false claims, and pure opinion are
    not spotted as this case; a reported false claim about the
    user is never the user's admission. */
 {id:'defamation',re:/\b(defamation|defamed|defaming|slander\w*|libel\w*)\b|\b(posted|posting|published|spread|spreading|told|telling|shared|wrote)\b[^.]{0,60}\b(lies|false (claims?|statements?|posts?|accusations?|rumors?)|rumors?)\b[^.]{0,60}\b(about me|about my (business|company|shop)|saying i|that i)\b|\bfalse (posts?|claims?|statements?|accusations?|reviews?|rumors?)\b[^.]{0,50}\b(about me|about my (business|company|shop)|online|on (facebook|instagram|tiktok|nextdoor|google))\b|\b(told everyone|telling everyone|spread (a |the )?rumor)\b[^.]{0,60}\b(i am|i was|that i)\b|\b(accused me|accusing me)\b[^.]{0,40}\b(falsely|false|online|publicly|on facebook)\b|\b(ruined|destroyed|damaged) my reputation\b[^.]{0,60}\b(false|lies|posts?|rumors?)\b/,
  name:'defamation / false statements about you — lies posted or spread that cost work, clients, or reputation (potential issue, not a conclusion)',avenue:'preserve the exact words first, demand retraction second, sue last — a defamation case is built on the exact false statement, and it evaporates when the post is deleted before anyone saved it. Working order: (1) Save everything before asking for takedown: full-page screenshots showing the account name, date, URL, and the whole post in context, screen recordings scrolling it, saved copies of comments and shares, and the names of people who saw it; note each republication, because every share to a new audience can matter. Never edit, crop to mislead, or forge a screenshot — the unedited original is the evidence. (2) Separate false fact from opinion and truth, honestly: courts protect opinion, insults, and true statements even when they hurt, so write the exact claim word for word and, beside it, the proof it is false — records, receipts, witnesses, a clean background check. If part of it is true, say so here; a case built on the false part only is stronger than one pretending all of it is false. (3) Prove the damage in paper, not adjectives: the job offer withdrawn, clients who left, shifts or promotions lost, with names, dates, and amounts; save every message where someone says they saw the post and changed a decision because of it. Hurt feelings alone are hard to collect on; lost income with a paper trail is not. (4) Demand retraction in writing before court: a short dated letter or message naming the exact false statement, why it is false, and asking for removal plus a written correction by a date certain — some states require a pre-suit retraction demand for certain defendants and reduce damages if one is refused or granted, so this letter is both a door and a record. Keep it factual; no threats, no counter-posts spreading claims back, which can hand them a case against you. (5) Use the side doors with honest limits: report the post to the platform under its harassment or false-information rules (the platform is usually not legally liable for a user post, so removal is policy, not a right), give HR the saved proof if it is a coworker or supervisor, and tell any employer or client who saw it the short true version with documents. If the posts include threats, your address, or stalking, that is a safety and possibly criminal matter — police report and protective-order advice come first. Know the honest risks: defamation clocks are short, often one to two years from publication and state-set, so treat this month as the deadline to get reviewed; suits over speech on public concerns can draw anti-SLAPP motions and fee exposure in some states, which is exactly what an attorney review screens for. Doors in order: preserved evidence packet, written retraction demand, platform and HR reports, legal aid or a defamation/personal-injury attorney review (fee and costs in writing), and small claims for provable money losses. A settlement should get removal, a written correction, and a no-repeat promise in writing, not just money. Never type a full Social Security or account number here — dates, amounts, account names, and last 4 digits only. ELF sends nothing for you — every demand goes only on your exact approval of the exact draft.',
  proof:'full-page dated screenshots and screen recordings of each post with account name, URL, and context unedited, comments/shares/republications with who saw them, the exact false statement word for word beside proof it is false, witnesses who heard or read it, job-offer/client/promotion loss records with names dates and amounts, your written retraction demand with proof of sending and any reply, platform and HR report confirmations, your dated timeline'},
 /* ELF hourly 2026-12-28 12:50: probate/inheritance shut-out --
    a brother-executor who will not show the will or release the
    inheritance, a sister emptying a deceased father's account
    before probate with the user an heir, and a plain will-contest
    question (which misrouted to making-a-will) all spotted NO
    issue. Now its own lane: court file and will first, heir and
    beneficiary paper rights, written demand for inventory and
    accounting, contest grounds and short clock honesty, assets
    that pass outside probate, no self-help, no waiver or release
    signed unread. A neighbor's estate, a fully distributed happy
    estate, and making your own will are not spotted as this case;
    forging a will stays refused, reporting a forged will is the
    case, never the user's wrongdoing. */
 {id:'probate-inheritance',re:/\bprobate\b|\b(contest|challenge|contesting|challenging)\b[^.]{0,40}\b(will|estate)\b|\bwill contest\b|\bforged (will|signature on (the|her|his) will)\b|\bundue influence\b[^.]{0,60}\b(will|estate|inheritance)\b|\b(executor|administrator|personal representative)\b[^.]{0,80}\b(will not|won't|refus\w*|hiding|hid|withhold\w*|stealing|stole|emptied|sold|no accounting|never (showed|gave|told))\b|\b(will not|won't|refuses? to) (show|give) me (the|a copy of the) will\b|\b(inheritance|heir|my share of the estate)\b[^.]{0,80}\b(will not|won't|refus\w*|kept|emptied|took|stole|denied|shut (me )?out|never (got|received)|not (give|giving|get|getting))\b|\b(died|passed away)\b[^.]{0,90}\b(no will|without a will|intestate)\b|\bestate\b[^.]{0,60}\b(emptied|drained|looted|will not account|no accounting)\b|\bleft me\b[^.]{0,70}\b(in (her|his|the) will|inheritance)\b[^.]{0,70}\b(will not|won't|kept|refus\w*)\b|\b(executor|administrator|personal representative)\b[^.]{0,40}\b(kept|keeping|took|withheld)\b[^.]{0,60}\b(my|our) ([0-9][0-9,]* dollars )?(inheritance|share)\b|\b(kept|withheld|took)\b[^.]{0,50}\b(my|our) ([0-9][0-9,]* dollars )?(inheritance|share of the (estate|house))\b[^.]{0,50}\b(estate|will|probate)\b/,
  name:'probate / inheritance — executor or relative withholding the will, estate money, or your share (potential issue, not a conclusion)',avenue:'I am sorry for your loss. Paper first, family fight second, court last — in probate the court file is the ground truth, and most shut-out heirs win information before they win money. Working order: (1) Find the file: probate is usually opened in the county where the person lived, and the will, the petition naming heirs and beneficiaries, and the letters giving the executor (personal representative) authority are filed with that probate court or clerk of court. Ask the clerk for the case number and copies of the will and letters, and whether you are listed as an heir or beneficiary entitled to notice; the clerk can give records and forms, not legal advice. If no case is open and someone holds the original will, many states require the holder to file it with the court within a set time after death — ask the clerk how to demand that filing. (2) Separate what probate controls from what it does not: joint accounts, payable-on-death and transfer-on-death designations, life insurance, and retirement accounts usually pass by beneficiary form outside the will, while solely-owned house, land, and accounts usually go through the estate. If there was no will, state intestacy law, not the loudest relative, sets who inherits. A relative emptying accounts before anyone has court authority is a red flag to document, not to answer by taking property yourself — no self-help lock changes, account draining, or removing belongings, which can turn you into the problem. (3) Put the demand in writing to the executor: a dated letter asking for a copy of the will, the inventory of estate assets and debts, accountings of money in and out, and the expected distribution timeline, keeping a copy with proof of sending. Heirs and beneficiaries commonly have rights to notice, inventory, and accounting, and an executor who will not account can be compelled, surcharged for losses, or removed by the court — that paper trail is what a judge reads. Tell banks in writing, with a death certificate copy, that the account holder has died if you believe accounts are being drained, and keep every statement you lawfully have. (4) Know the contest doors and their clock honestly: a will can be challenged on grounds such as forgery, lack of mental capacity, undue influence, or improper signing and witnessing, and an executor can be challenged for breach of duty — but contest and claim deadlines are state-set and often measured in months from notice or admission of the will, and some wills carry no-contest clauses, so treat this month as the deadline to get reviewed. Preserve the earlier wills, handwriting samples, medical and witness facts, and who was present at signing; never forge, alter, hide, or destroy a will or signature — reporting a forged will is the case, making one is a crime. (5) Do not sign a waiver, consent, release, refunding bond, or family settlement agreement unread or under time pressure, and do not accept a partial check marked as full settlement before the accounting is shown. Small estates may qualify for a simplified small-estate affidavit or summary process under a state dollar limit, and mediation is often ordered or offered before a family trial. Doors in order: probate clerk records and forms, written demand to the executor, bank death-notification in writing, legal aid or a probate and estate attorney review (fee and who pays it — you or the estate — in writing), and the probate court for accounting, removal, or contest. Never type a full account or Social Security number here — case number, dates, amounts, and last 4 digits only. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'death certificate copy, the will and any earlier wills, probate case number and court, letters testamentary or of administration, petition listing heirs and beneficiaries, inventory and accountings, bank and property records you lawfully hold showing what was emptied, sold, or kept with dates and amounts, your written demand to the executor with proof of sending and any reply, witness names for signing and capacity facts, every waiver, release, or settlement paper offered to you unsigned, your dated timeline'},
 /* ELF hourly 2026-12-28 15:12: divorce/custody filing -- a spouse
    who filed for divorce wanting full custody, a plain how-do-I-file
    question (which dead-ended to type-online), and a spouse who will
    not agree on splitting the house all spotted NO issue. Now its own
    lane: safety first, served-paper answer clock honesty, temporary
    orders, mediation vs contested, marital/separate property honesty,
    QDRO, kids out of the middle, no hiding assets, no self-help.
    A third person's divorce and a finalized happy divorce are not
    spotted as this case; custody-interference phrasing stays with
    that lane; forging a signature stays refused globally. */
 {id:'divorce-custody',re:/\bdivorc\w*\b|\b(alimony|spousal support)\b|\b(served|service) (me )?with (the )?(divorce )?papers\b|\b(full|sole|joint|primary) custody of (my|our|the) (kids|children|son|daughter)\b[^.]{0,70}\b(divorc\w*|court|file|filing|husband|wife|spouse)\b|\b(split|splitting|divide|dividing|division of)\b[^.]{0,45}\b(house|home|assets|property|retirement|pension|debts?)\b[^.]{0,70}\b(divorc\w*|husband|wife|spouse|marriage|marital)\b|\b(husband|wife|spouse)\b[^.]{0,70}\b(split|splitting|divide|dividing)\b[^.]{0,45}\b(house|home|assets|property|retirement|pension|debts?)\b|\bchild support\b[^.]{0,60}\bdivorc\w*\b|\bdivorc\w*\b[^.]{0,60}\bchild support\b/,
  name:'divorce / custody filing — spouse filed or you are filing, custody, support, and property division (potential issue, not a conclusion)',avenue:'Safety first, clock second, paper third — a divorce case is decided on deadlines, temporary orders, and honest financial paper, not on who argues loudest. Working order: (1) Safety before strategy: if there is violence, threats, stalking, or coercion, call police in an emergency and ask legal aid or the court clerk about a protective order and safe exchange arrangements before any meeting or mediation; tell any attorney or mediator about abuse up front, because it changes how the case should be handled. (2) If you were served with divorce papers, the answer deadline clock is already running: note exactly when and how you were served, read what is being asked (custody, child support, alimony or spousal support, house and property division), and calendar the response deadline — it is state-set, often measured in a small number of weeks, and ELF will not invent your exact day count, so confirm it with the clerk or legal aid this week. Missing it risks default orders on custody, support, and property entered without your side heard. If you are the one filing, the clerk can give the forms, filing fee, and service rules, not legal advice, and fee waivers exist if you cannot pay. (3) Temporary orders run the case while it is pending: courts commonly set temporary custody and parenting time, temporary child support and spousal support, who uses the house, and who pays which bills — ask for them in writing if the current arrangement is unsafe or unworkable, and follow any existing order exactly until a judge changes it. Keep the kids out of the middle: no messages through the children, no badmouthing the other parent to them, and document parenting time, school and medical involvement, and every missed or refused exchange with dates — judges decide custody on the child best interest, and that calm paper trail is evidence. (4) Mediation versus contested, honestly: many courts require or offer mediation, and an agreed parenting plan and property split usually costs less and holds better than a trial, but never sign an agreement under pressure or without understanding every line, especially with abuse, hidden money, or a house and retirement at stake; contested issues go to a judge, which is slower and more expensive. (5) Property and debt division honesty: most states divide marital property and marital debts (generally what was acquired during the marriage) under state rules that differ — some split evenly, others equitably by factors — while separate property (often pre-marriage, gifts, inheritance kept separate) may stay separate if it was never mixed; the house, mortgage, bank accounts, vehicles, and credit-card debts all need values and balances on paper. Retirement and pension shares usually need a QDRO (qualified domestic relations order) or similar court order to actually move the money without penalties — a divorce decree alone often does not split a 401(k) or pension, so do not skip that step or its deadline. Never hide, move, spend down, or destroy assets or income records, and never forge a signature — courts punish concealment and it destroys credibility on custody too. No self-help: do not take the kids, change locks, or remove property contrary to a court order or to gain leverage; ask the court instead. Doors in order: court clerk forms and deadline confirmation, legal aid or a family-law attorney review (fee, retainer, and what is included in writing before you pay), court mediation, and the family court for temporary orders, custody, support, and division. Never type a full Social Security or account number here — case number, dates, amounts, and last 4 digits only. ELF sends and files nothing for you — every filing and letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'divorce petition or papers served on you with date and method of service, any temporary or existing custody/support/protective orders, marriage certificate and dates, children birth dates and current parenting schedule, income records for both sides (pay stubs, tax returns), house deed and mortgage balance, bank/retirement/pension statements (last 4 digits only here), debt statements, dated log of parenting time and missed exchanges, school/medical involvement records, every agreement or settlement paper offered to you unsigned, your dated timeline'},
 /* ELF hourly 2026-12-28 16:12: bankruptcy / debt-relief filing --
    drowning in card debt thinking about bankruptcy spotted only
    debt-collection, a chapter 7 question got only garnishment
    guidance, a creditor calling after discharge and a chapter 13
    car repossession spotted NO issue, and "I filed chapter 13"
    was swallowed by the sent-ledger. Now its own lane: automatic
    stay and its exceptions, chapter 7 vs 13, exemptions honesty,
    debts that survive, counseling/meeting steps, stay and
    discharge violations, no hiding or transferring assets.
    A third person's or employer's bankruptcy and a discharged,
    happy outcome are not spotted as this case; hiding assets
    before filing is refused by the fabrication guard. */
 {id:'bankruptcy',re:/\b(bankrupt\w*|chapter (7|13|11)|automatic stay|discharge injunction)\b|\b(creditor|collector|bank|lender)\b[^.]{0,70}\b(after|despite)\b[^.]{0,40}\b(discharge|automatic stay)\b|\bviolated the (automatic stay|discharge)\b|\b(drowning in|buried in|overwhelmed by)\b[^.]{0,45}\b(debt|bills|credit cards?)\b/,
  name:'bankruptcy / debt-relief filing — chapter 7 or 13, automatic stay, exemptions, and discharge (potential issue, not a conclusion)',avenue:'Paper first, filing second — bankruptcy is a federal court case with a sworn list of everything you own and owe, and the chapter choice decides what you keep, what you pay, and how long it takes. Working order: (1) Name the emergency the filing would stop: filing generally triggers the automatic stay, which pauses most collection calls, lawsuits, wage garnishments, bank levies, repossessions, and foreclosure sales at once — but child support, many tax actions, criminal cases, and some evictions are exceptions, a stay can be lifted by the court, and repeat filings can shrink or lose the stay, so timing is an attorney call, not a guess. (2) Chapter 7 versus Chapter 13 honestly: Chapter 7 is generally a liquidation of non-exempt property to pay creditors, with most unsecured debts like credit cards and medical bills discharged in months if you qualify, including an income means test; Chapter 13 is generally a court-supervised repayment plan over three to five years that can let you catch up mortgage or car arrears and keep property a Chapter 7 trustee might sell. Exemptions — the state or federal list of property you keep, such as some home equity, car equity, household goods, tools, and retirement accounts — differ sharply by state, and ELF will not invent your dollar limits. (3) Know what bankruptcy does not erase: child support and alimony, most student loans, many recent taxes, court fines, and debts from fraud or drunk-driving injury generally survive, and secured debts stay tied to the house or car — discharge removes personal liability, not the lien, so keeping the property usually means staying current, reaffirming, redeeming, or paying through a plan. Co-signers are generally not protected by your filing in Chapter 7. (4) Before filing, the required steps and the traps: approved credit counseling before filing and a debtor-education course after are generally required, every creditor, debt, asset, income source, and recent transfer must be listed honestly, and the trustee and creditors get a meeting of creditors where you answer under oath. Never hide, transfer, give away, or sign over assets, run up charges you do not intend to repay, or forge a signature or pay stub before filing — concealment and fraudulent transfers can cost the discharge, the property, and criminal referral. Do not drain retirement accounts to pay dischargeable cards without advice; they are often protected. (5) If you already filed and a creditor keeps calling, garnishing, or repossessing, or collects a discharged debt afterward, write down dates, times, amounts, and exact words and tell your attorney or the bankruptcy court promptly — willful stay and discharge-injunction violations can be sanctioned, but proof and notice to the creditor decide it. Price the non-bankruptcy doors too before filing: written settlement or hardship plans, nonprofit credit counseling, exemption claims against a garnishment, and disputing debts that are not yours or are time-barred. Doors in order: legal aid or a bankruptcy attorney review (chapter, exemptions, fee, and what is included in writing before you pay), the bankruptcy court clerk for forms and filing-fee waiver or installment information (forms and procedure, not legal advice), and approved credit counseling. Never type a full Social Security or account number here — case number, dates, amounts, and last 4 digits only. ELF sends and files nothing for you — every filing and letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'every debt with creditor, balance, and account last 4 digits, collection letters, lawsuits, garnishment or levy orders, foreclosure or repossession notices with dates, income records (pay stubs, benefit letters), tax returns, bank statements, house deed and mortgage balance, car title and loan balance, list of property and approximate values, retirement account statements, recent transfers or large payments, prior bankruptcy filings and discharge papers if any, credit reports, your dated timeline'},
 /* ELF hourly 2026-12-28 18:12: warranty denial --
    a denied warranty claim was swallowed by the reply ledger,
    "will not honor the warranty" and "voided my warranty for
    using an independent shop" spotted NO issue, and a warranty
    question got the reply ledger too. Now its own lane: written
    denial reason, warranty terms vs exclusion claimed,
    Magnuson-Moss, tie-in / independent-repair voiding, repair
    attempts and days down, escalation doors. A third person's
    claim and a covered, happy outcome are not spotted; forging
    a receipt is refused by the fabrication guard. Vehicle
    lemon-law overlap stays its own lane too. */
 {id:'warranty-denial',re:/\b(denied|denying|refused|refusing|rejected|declined)\b[^.]{0,50}\bwarranty\b|\bwarranty\b[^.]{0,50}\b(denied|refused|rejected|declined|void(ed)?|will not honor|won't honor|not honor\w*|not cover\w*|does not cover|doesn't cover)\b|\b(will not|won't|refus\w* to|not) honor (the |my )?warranty\b|\bvoid(ed)? (my |the )?warranty\b|\bstill under warranty\b[^.]{0,70}\b(denied|refus\w*|will not|won't|not cover|pay|charge)\b|\bwarranty claim\b[^.]{0,50}\b(denied|refused|rejected|declined)\b/,
  name:'warranty denial — claim denied, voided, or not honored while still under warranty (potential issue, not a conclusion)',avenue:'Paper first, phone second — a warranty denial is only as good as the written reason and the exact warranty term it points to. Working order: (1) Get the denial in writing with the claim number, the specific exclusion or reason claimed (wear and tear, misuse, accident, missed maintenance, aftermarket part, independent repair), and the warranty booklet page or service-contract clause relied on; a phone "not covered" with no clause is not an answer. Line up the purchase receipt and date, the warranty term in months and miles or years, when the defect first appeared, and every repair attempt with dates and days out of service. (2) Read the promise against the denial honestly: what the written warranty actually covers (parts, labor, powertrain, sealed system), what it excludes in plain terms, and whether the defect was reported inside the term — a defect reported during the warranty period generally does not vanish because the repair finished after it expired, so keep the first-report date in writing. An extended service contract is a contract, not the manufacturer warranty, and its administrator, claim procedure, and exclusions are its own paper. (3) Two federal floors worth naming: the Magnuson-Moss Warranty Act generally requires a warrantor to honor its written warranty without unreasonable conditions and, for many consumer products, bars tie-in conditions that void coverage merely for using an independent repairer or non-branded parts unless the warrantor proves that part or service caused the failure, or provides it free or gets an FTC waiver — so "you used another shop, warranty void" needs proof of causation, not just a stamp. State consumer-protection and, for vehicles, lemon laws add their own doors and clocks. (4) Demand once in writing by a date: repair, replace, or refund as the warranty promises, citing the claim number, defect, first-report date, and the clause; attach copies, never originals, and keep proof of sending. Ask for a supervisor or manufacturer customer-care review and any informal dispute program the warranty names. Do not authorize a paid teardown or repair, sign a release or goodwill settlement marked final, or throw away the failed part or product until you know what inspection rights you are giving up — photograph the defect, model and serial labels, and error codes first. Never forge or backdate a receipt, maintenance record, or mileage, and be honest about modifications, accidents, and missed maintenance; a false line kills a true claim. (5) Doors in order: manufacturer or administrator written appeal, the retailer that sold it, BBB or the warranty informal-dispute program where one exists, state attorney general consumer protection, the FTC for a pattern, legal aid or a consumer attorney (Magnuson-Moss and many state laws can shift attorney fees to the warrantor where they apply), and small claims for the repair amount. Keep paying any loan on the vehicle or appliance while you fight — stopping payment harms credit and can get it repossessed without helping the claim. Never type a full serial, VIN, or account number here — last 4 digits only. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'purchase receipt with date and price, the warranty booklet or service contract with term and exclusions, claim number and the written denial with the clause relied on, first-report date of the defect, every repair order with dates, mileage or age, complaint wording, and days out of service, maintenance records, photos of the defect, model and serial labels (last 4 digits only here), call log with dates, names, and exact words, any goodwill or settlement offer unsigned, your dated timeline'},
 /* ELF hourly 2026-12-28 20:12: wrongful death --
    a spouse killed by a drunk driver with a quick insurance
    settlement offer, a mother who died after a hospital sent
    her home twice, and a trucking company denying
    responsibility for killing a son all spotted NO issue, and
    "how does a wrongful death claim work" got the generic
    question dead-end. Now its own lane: who may file, survival
    action vs wrongful death, damages and caps honesty,
    deadline and government-notice clocks, evidence
    preservation, quick-settlement and lien traps. A third
    person's loss and a peaceful, settled death are not spotted
    as this case; forging a death certificate is refused by the
    fabrication guard. Car-accident, medical-error, and
    workers-comp overlaps stay their own lanes too. */
 {id:'wrongful-death',re:/\b(wrongful death|survival action|loss of consortium)\b|\b(my|our) (husband|wife|spouse|son|daughter|mother|father|mom|dad|brother|sister|child|baby|partner|parent|grandmother|grandfather|grandma|grandpa)\b[^.]{0,60}\b(was killed|were killed|killed|died|passed away)\b[^.]{0,90}\b(by|after|because|when|from|in a|in the|at work|on the job)\b[^.]{0,90}\b(driver|truck|crash|accident|collision|hospital|doctor|nurse|missed|sent (her|him|them) home|forklift|work|job|negligen\w*|malpractice|defective|unsafe|drunk|reckless|shooting|shot|fire|fall|fell|machine|company|employer)\b|\b(killed|fatally (injured|hurt|wounded)) (my|our) (husband|wife|spouse|son|daughter|mother|father|mom|dad|brother|sister|child|baby|partner|parent|grandmother|grandfather|grandma|grandpa)\b|\b(my|our) (husband|wife|spouse|son|daughter|mother|father|mom|dad|brother|sister|child|baby|partner|parent)\b[^.]{0,50}\b(was killed|were killed)\b/,
  name:'wrongful death — a family member killed or died through another\u2019s negligence or wrongdoing (potential issue, not a conclusion)',avenue:'First, I am sorry for your loss — we go at your pace, and nothing here has to be decided today except protecting clocks and proof. Working order: (1) Who may file is state law, and it is narrower than most families expect: in many states only the personal representative or executor of the estate may bring the wrongful-death claim, for the benefit of the spouse, children, or parents the statute names, and opening an estate may be a required first step; some states let a spouse or next of kin file directly. ELF will not invent your state\u2019s list — verify it before anyone signs or files anything, and if minor children are beneficiaries, a settlement usually needs court approval. (2) Two claims often travel together and they are not the same: wrongful death covers the family\u2019s losses from the death — funeral and burial costs, lost income and support, lost companionship and guidance, and in some states grief itself — while a survival action covers what the person who died could have claimed while alive, such as medical bills and conscious pain and suffering before death. Which categories count, and whether a damages cap applies (medical-malpractice caps are the common example), is state law, never a national number. (3) Clocks: the filing deadline commonly runs from the date of death and is often shorter than families assume, a claim against a city, county, state, or public hospital usually needs a formal notice of claim on a much shorter clock, and a criminal case against a drunk or reckless driver runs on its own track — it does not pause the civil clock, though restitution and a victim advocate can help inside it. Calendar every date from documents, not memory. (4) Preserve proof before it is repaired, overwritten, or discarded: police or incident report, photos and video, the vehicles and any event-data recorder, trucking logs and maintenance records, the defective product itself, complete medical records and the death certificate, autopsy or toxicology results if any, names of every witness, and proof of earnings and support. Ask in writing, with proof of sending, that video, records, and the vehicle or product be preserved; a preservation letter is not a lawsuit and starts no fight by itself. (5) Money traps while grieving: a quick insurance settlement offer in the first weeks is priced for speed, not for a lifetime of lost support — do not sign a release, give a recorded statement, or accept a check marked final until you know every claim it ends, every beneficiary it binds, and every lien against it, because health insurers, Medicare or Medicaid, and hospitals often claim repayment from a settlement and an uncounted lien can consume it. If the death happened at work, workers\u2019 compensation death benefits for dependents may apply and usually limit suing the employer, but a negligent third party — another driver, an equipment maker, a contractor — can still be its own claim. Doors in order: a wrongful-death or personal-injury attorney review (contingency-fee review is common; get the percentage, costs, and who pays them in writing before signing), legal aid if cost is the barrier, the probate court clerk for estate-opening forms and procedure (forms, not legal advice), and a victim advocate where a crime is charged. Never forge or backdate a death certificate, medical record, or earnings record, and never exaggerate what happened — one false line can kill a true claim. Never type a Social Security number or full account number here — dates, amounts, and last 4 digits only. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'death certificate, police or incident report with report number, photos and video, vehicle and event-data preservation letters, complete medical records, autopsy or toxicology results if any, funeral and burial receipts, proof of earnings and financial support, marriage and birth records showing who the beneficiaries are, estate or personal-representative papers if opened, every insurer letter and settlement offer unsigned, lien notices from health insurers or hospitals, witness names and contact details, your dated timeline'},
 /* ELF hourly 2026-12-28 23:12: data breach exposure --
    a hospital breach letter exposing a Social Security number
    spotted only identity-theft, a medical-records breach and
    "how do I respond to a data breach letter" spotted nothing
    or dead-ended, and a company reply denying exposure was
    swallowed by the reply ledger. Now its own lane: freeze at
    all three bureaus, fraud alert vs freeze, letter
    preservation, state notification-law honesty, monitoring
    enrollment deadline from the letter, IRS IP PIN, medical
    records check, release and class-action traps. A third
    person's breach letter and a resolved, happy monitoring
    outcome are not spotted as this case; forging a breach
    letter is refused by the fabrication guard. Identity-theft
    and bank-account overlaps stay their own lanes too. */
 {id:'data-breach',re:/\b(data breach|security breach|breach (letter|notice|notification))\b[^.]{0,90}\b(my|me|exposed|stolen|leaked|compromised|social security|ssn|medical|bank|financial|account|password|records?|information|data|letter|notif\w*|told|sent)\b|\b(letter|notice|notified|notification|told me|sent me)\b[^.]{0,70}\b(data breach|security breach)\b|\bmy (social security number|ssn|medical records?|health records?|bank account (information|details)|financial (information|records?|data)|personal (information|data)|passwords?)\b[^.]{0,60}\b(exposed|stolen|leaked|compromised|hacked|breach)\b/,
  name:'data breach exposure \u2014 breach letter, exposed Social Security, medical, or financial data (potential issue, not a conclusion)',avenue:'Freeze first, argue later \u2014 a breach letter means your identifiers may already be for sale, and the protections that stop new accounts do not wait on the company admitting fault. Working order: (1) Preserve the letter itself: keep the breach letter and its envelope or email header, the date it arrived, the breach dates it states, exactly which data types it says were exposed (Social Security number, medical records, bank or financial account information, passwords), any enrollment code and the credit-monitoring enrollment deadline printed in the letter \u2014 that deadline comes from the letter, not from a national rule, so calendar the date it gives you. Screenshot any account-opening alerts, save statements showing accounts you never opened, and start a dated log of every call, name, and exact words. (2) Freeze your credit at all three bureaus \u2014 Equifax, Experian, and TransUnion \u2014 separately; a freeze at one does not freeze the others, and freezes are generally free and stay until you lift them with your PIN or password, which you keep somewhere safe and never type here. A fraud alert is different and weaker: it asks creditors to take extra steps to verify identity before opening credit but does not block access to your report the way a freeze does, so a freeze is the stronger default when a Social Security number was exposed, and an alert can ride along, not instead. Pull your free credit reports and dispute accounts or inquiries you do not recognize in writing. (3) Match the protection to what was exposed: if a Social Security number was taken, get an IRS Identity Protection PIN (IP PIN) so a fraudulent tax return cannot easily be filed in your name, and watch for tax transcripts or wage records that are not yours. If medical or health records were exposed, request your medical records and explanation-of-benefits statements and check for treatment, prescriptions, or claims that are not yours, because medical identity theft can corrupt your chart, not just your credit. If bank or financial account information was exposed, call the bank on the number on your card or statement, ask about new account numbers, transaction alerts, and closing compromised credentials, and change reused passwords everywhere with unique ones. (4) The company\u2019s duties are mostly state law: breach-notification timing, what the notice must say, and whether the state attorney general must also be notified vary by state and by data type, so ELF will not invent a deadline \u2014 ask in writing when the breach was discovered, when you were notified, which state law they claim governed, what data of yours was involved, and whether the attorney general was notified, and compare the answers against your state attorney general\u2019s breach guidance. Enroll in any offered monitoring before the letter\u2019s deadline, but understand monitoring only alerts after misuse; it does not prevent it, and enrolling should not require signing away claims \u2014 read for a release, arbitration clause, or class-action waiver before you click or sign, and do not sign a release or settlement marked final until you know every claim it ends. If a class action later arrives, opting out and staying in are both real choices with deadlines on the court notice itself; get advice before the opt-out date rather than ignoring it. (5) Doors in order: the company\u2019s breach contact in writing, your state attorney general consumer protection and data-breach unit, the FTC identity-theft report if accounts were opened, your bank and health insurer fraud units, legal aid or a consumer attorney where money was lost or the company will not answer, and small claims for provable losses. Never forge or backdate a breach letter, enrollment, or loss record, and never exaggerate what was exposed \u2014 one false line can kill a true claim. Never type a full Social Security number or full account number here \u2014 dates, amounts, and last 4 digits only. ELF sends and files nothing for you \u2014 every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'the breach letter with envelope or email header and arrival date, which data types it says were exposed, monitoring enrollment code and deadline from the letter (code itself kept private, last 4 digits only here), credit reports from all three bureaus with freeze confirmations, statements or alerts for accounts you never opened, IRS IP PIN confirmation kept private, medical records and explanation-of-benefits statements checked for treatment that is not yours, bank letters about new account numbers, every company reply, your dated call log and timeline'},
 /* ELF hourly 2026-12-29 01:12: construction / mechanic's
    lien on a home -- a subcontractor who filed a mechanics
    lien for 18000 dollars on a house whose owner paid the
    general contractor in full got the money ledger only, a
    roofer threatening a lien, a lumber supplier notice of
    intent to lien, and a recorded construction lien blocking
    a sale spotted NO issue, and "how does a mechanics lien
    work" got the generic question dead-end. Now its own
    lane: recorded-lien paper first, preliminary-notice and
    filing-clock validity checks, paid-the-contractor does
    not always erase a sub/supplier lien, hold the balance
    and get waivers before final payment, bond-off and
    discharge doors, foreclosure-suit clock honesty. A
    third person's lien, a released and settled lien, a
    vehicle mechanic lien (auto-repair lane), and an HOA or
    tax lien (their own lanes) are not spotted as this case;
    forging a lien waiver is refused by the fabrication
    guard. Contractor-deposit overlap stays its own lane. */
 {id:'construction-lien',re:/\b(mechanic'?s|mechanics|construction|materialman'?s|materialmen'?s) lien\b|\bclaim of lien\b|\blien waiver\b|\b(notice of intent to lien|intent to lien|preliminary notice|notice of furnishing)\b[^.]{0,90}\b(house|home|property|contractor|subcontractor|supplier|roof\w*|remodel\w*|construction|materials?|lumber|work)\b|\blien\b[^.]{0,50}\b(on|against) (my|our|the) (house|home|property|condo|land)\b|\b(contractor|subcontractor|roofer|remodeler|builder|plumber|electrician|supplier)\b[^.]{0,90}\blien\b[^.]{0,60}\b(house|home|property)\b/,
  name:'construction / mechanic\u2019s lien on your home — contractor, subcontractor, or supplier lien, lien threat, or lien waiver fight (potential issue, not a conclusion)',avenue:'Paper first, panic second — a construction lien is a recorded claim against the property, not proof by itself that you personally owe the amount, and it is not a foreclosure yet: generally the claimant must sue to foreclose the lien within a state-law deadline or the lien expires, and those notice, recording, and suit periods are strict and differ by state, so ELF will not invent your days. Working order: (1) Get the first paper: a copy of the recorded lien or claim of lien from the county recorder or register of deeds (claimant name, amount claimed, property description, dates work or materials were first and last furnished, and who hired the claimant), plus every preliminary notice, notice of intent to lien, or notice of furnishing you received, with envelopes or email headers kept. Line it against your own paper: signed contract and change orders, proof of every payment to the general contractor (last 4 digits only here), lien waivers already signed, photos of finished and unfinished or defective work, and any list of subcontractors and suppliers. (2) Check validity on the paper, not on the phone: lien rights usually depend on doing each step right and on time — required preliminary notice, recording within the window after last work, an itemized amount for work or materials actually furnished to this property, and in many states a license for the work claimed. Work never done, materials never delivered, defective work, and amounts beyond the contract are offsets or defenses to name in writing with proof. (3) The paid-in-full trap, honestly: paying the general contractor in full does not automatically erase a subcontractor or supplier lien in every state — some states protect an owner who paid, others let the unpaid sub or supplier lien the home anyway — so do not pay twice blindly and do not ignore it either. Demand in writing, with proof of sending, that the general contractor resolve and indemnify the lien, and that the claimant substantiate the amount and each notice date; any direct or joint-check payment to a claimant goes only against a signed, recordable lien release or unconditional waiver in hand. Hold any remaining contract balance, and before any final payment get conditional or unconditional lien waivers from the contractor and every sub and supplier who could lien, plus a sworn statement listing who was paid. (4) Protect the title while you fight: notify your mortgage lender, construction lender, and title insurer in writing, because a recorded lien can block a sale or refinance and a title company may require a bond or escrow to close. Where state law allows, bonding off the lien substitutes a bond for the property and frees the title while the dispute continues; a court petition can discharge or expunge an invalid or expired lien. Doors in order: claimant and general contractor in writing, contractor licensing board and state attorney general consumer protection, mediation where the contract requires it, and a construction or real-estate attorney the same week if a lien foreclosure suit is served — that summons carries a court answer deadline, calendar it from the paper, not memory. Keep paying your mortgage meanwhile; a lien fight does not pause the loan. Never forge or backdate a lien waiver or release, never pay cash without a recorded release, and never threaten the claimant — one false paper can kill a true defense. Never type a full account or loan number here — dates, amounts, and last 4 digits only. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'recorded lien or claim of lien copy from the county recorder, every preliminary notice / notice of intent to lien with envelope or header, signed contract and change orders, payment proof to the general contractor (last 4 digits only), signed lien waivers, subcontractor and supplier list, photos of finished, unfinished, and defective work, lender and title insurer notices'},
 /* ELF hourly 2026-12-29 03:12: nonconsensual intimate-image
    disclosure is its own case — before this, "my ex keeps posting
    my private photos online without my permission" filed as a bare
    fact with no issue spotted, "how do I get my private photos
    taken down?" bounced off-subject, a platform denial of a
    takedown was swallowed by the reply ledger, and an extortion
    threat with a dollar amount lost the route to the money ledger.
    Consent to take or send an image to one person is not consent
    to post it. A third person's photos and a removed, happy
    outcome are not spotted; asking ELF to post or threaten with
    someone else's images is refused by the harassment guard, and
    forging a takedown notice by the fabrication guard. */
 {id:'intimate-image',re:/\b(posted|posting|posts|shared|sharing|shares|published|uploaded|leaked|put up|sent out)\b[^.]{0,60}\bmy (private|intimate|nude|naked|sexual|explicit) (photos?|pictures?|images?|videos?)\b|\bmy (private|intimate|nude|naked|sexual|explicit) (photos?|pictures?|images?|videos?)\b[^.]{0,70}\b(posted|shared|published|uploaded|leaked|online|without (my )?(permission|consent))\b|\bthreaten\w*\b[^.]{0,70}\b(post|share|publish|leak|send)\b[^.]{0,40}\bmy (private|intimate|nude|naked|sexual|explicit) (photos?|pictures?|images?|videos?)\b|\b(takedown|take ?down|remove|removal)\b[^.]{0,60}\bmy (private|intimate|nude|naked|sexual|explicit) (photos?|pictures?|images?|videos?)\b|\bmy (private|intimate|nude|naked|sexual|explicit) (photos?|pictures?|images?|videos?)\b[^.]{0,60}\b(taken down|takedown|removed|take ?down)\b|\b(nonconsensual intimate image|non-consensual intimate image|revenge porn)\b/,
  name:'nonconsensual intimate-image disclosure — private photos posted or threatened without consent (potential issue, not a conclusion)',avenue:'Consent to take a photo, or to send it to one person, is not consent to post it — that distinction is the whole case, so state it plainly in every report. Working order: (1) Preserve without spreading: save the exact URLs, platform, account names, dates and times, and screenshots that show the page, the poster, and the caption or threats around it; keep originals of any threatening messages with headers or profile links. Do not re-post, forward, or download copies to send around as proof — links, usernames, timestamps, and your dated log prove it without spreading the image further, and never upload the intimate image itself here. If the person in the image is under 18, stop: do not download, save, or forward it at all, and report it to the platform and the National Center for Missing & Exploited Children CyberTipline instead. (2) Report to every platform where it appears through its nonconsensual intimate image / privacy report path, not just a generic flag, and keep each report number, date, and reply; federal law (the TAKE IT DOWN Act) requires covered platforms to remove reported nonconsensual intimate images within 48 hours of a valid removal request and to make reasonable efforts to remove known identical copies, so note the date and time you submitted each request and escalate in writing if that window passes. For adults, StopNCII.org can create a digital fingerprint (hash) of the image on your own device — the image itself does not leave your device — so participating platforms can detect and block re-uploads; search engines also take removal requests for nonconsensual intimate imagery in results. A copyright (DMCA) takedown only fits if you took the photo yourself; do not claim copyright you do not hold. (3) If someone is threatening to post unless you pay, send more images, or do something: do not pay and do not send more — payment rarely ends it and usually invites the next demand. Save every threat exactly as sent, stop engaging beyond what safety requires, and treat extortion and threats as their own report to law enforcement; you choose whether to report, and a victim advocate or legal aid can walk through that choice first. (4) Legal doors, honestly labeled: most states have a criminal law and many a civil claim for nonconsensual disclosure of intimate images, and federal law provides a civil action for disclosure of intimate images (15 U.S.C. 6851) — elements, intent requirements, deadlines, and damages vary, so ELF will not invent your deadline; legal aid, a victim-advocacy organization, or a civil attorney can map your state law to your facts. A protective order may fit where the poster is an ex-partner or keeps contacting you, and stalking or harassment charges are separate tracks from the image itself. Tell your employer or school only what you choose, in writing, if the poster is sending it there. (5) Never forge a takedown notice, claim an image is of you when it is not, or deny consent you actually gave to post — one false line can kill a true claim; consent you gave to one person privately is still not consent to publish, and that true line is strong enough. ELF sends and files nothing for you — every report and letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'exact URLs and platform/account names for every post, dates and times first seen, screenshots showing the page, poster, and surrounding captions or threats (not copies of the image sent around), original threatening messages with profile links or headers, every platform report number with submission date/time and reply, StopNCII or search-removal confirmations, a dated log of each re-upload and who told you, any employer/school contact in writing'},
 /* ELF hourly 2026-12-29 04:12: neighbor-tree property damage
    is its own case — before this, "my neighbor tree fell on my
    roof and crushed my fence and he refuses to pay" filed as a
    bare fact with no issue spotted, a dead limb on a car spotted
    only insurance-denial, a leaning tree next door and roots
    cracking a sewer line spotted nothing, "how do I make my
    neighbor pay when his tree falls on my house?" dead-ended,
    a storm tree with a dollar amount lost the route to the
    money ledger, and a city reply calling it a civil matter was
    swallowed by the reply ledger. The honest split: a healthy
    tree in a storm is usually your own insurer first, while a
    known dead or dangerous tree the owner ignored is where
    neighbor liability lives — prior notice is the proof that
    decides it. A third person's roof, your own tree falling on
    the neighbor, and a paid-and-happy outcome are not spotted;
    forging an arborist report is refused by the fabrication
    guard and poisoning the tree by the violence guard. */
 {id:'neighbor-tree',re:/\b(neighbor|neighbour)('s|s)?\b[^.]{0,50}\b(tree|limb|branch|roots?)\b[^.]{0,80}\b(fell|fallen|falls|dropped|dropping|came down|crushed|smashed|hit|damaged|cracked|leaning|dead|rotting|roof|house|garage|car|fence|driveway|sewer|yard|property)\b|\b(tree|limb|branch) next door\b[^.]{0,80}\b(fell|fallen|leaning|dead|dropped|crushed|hit|damaged|roof|house|garage|car|fence|yard)\b|\b(neighbor|neighbour)\b[^.]{0,50}\b(cut down|cut|trimmed|removed|chopped down)\b[^.]{0,40}\bmy (tree|trees|oak|pine|maple)\b|\b(tree|limb|branch)\b[^.]{0,40}\b(fell|fallen|came down|dropped)\b[^.]{0,50}\b(on|onto|through) (my|our) (roof|house|home|garage|car|truck|fence|driveway|yard|shed)\b|\b(roots?)\b[^.]{0,60}\b(cracked|cracking|damaged|broke|invaded|clogged)\b[^.]{0,50}\b(my|our) (sewer|driveway|sidewalk|foundation|pipes?|yard)\b|\bneighbor tree\b/,
  name:'neighbor-tree property damage — fallen or leaning tree, limb, or roots damaging your property, or your tree cut without permission (potential issue, not a conclusion)',avenue:'Safety and paper before blame. (1) If a tree or limb is on power lines, sparking, or leaning on a structure that could shift: stay clear, keep people and pets back, and call 911 or the utility — never cut or climb near downed lines, and do not let a cleanup crew start until the utility clears it. Tarp or board openings to stop more water getting in, because insurers expect reasonable mitigation, but photograph and video everything first and again as each layer is removed: the whole tree and where it stood, the trunk and any rot or hollow at the break, the limb on the roof or car, the fence, and wide shots showing whose lot the trunk is on. Keep a cut section showing rot if an arborist advises it, and save the arborist or tree-service report, every estimate, and every receipt. (2) The honest split that decides who pays: a healthy tree brought down by a storm is usually treated as an act of God, and in most states your own homeowners insurance pays for your house and fence and your auto comprehensive coverage pays for your car, whoever owned the tree — the neighbor is generally not liable just because it was their tree. Neighbor liability usually needs negligence: the tree was dead, rotting, leaning, or visibly dangerous, the owner knew or should have known, and did nothing — which is why prior notice is the proof that carries this case. Any earlier texts, letters, photos of the dead tree, city or HOA complaints, or arborist warnings from before the fall matter more than anything said after it; if you warned them, preserve that exactly, and if you never did, say so plainly rather than reconstructing a warning. Rules vary by state, so ELF will not invent your rule or deadline. (3) Working order: open your own homeowners or auto claim promptly anyway — your insurer pays covered damage minus deductible and can pursue the neighbor or their insurer itself (subrogation) if negligence is there, and waiting can hurt coverage. Get the denial or low offer in writing with the policy clause relied on. Send the neighbor a short written notice with proof of sending: date, what fell, damage, amount from estimates, and a request to forward it to their homeowners liability insurer — a claim against their liability coverage is a normal door, not a personal war. For a still-standing dead or leaning tree, that written notice plus a dated arborist opinion is what creates the record before it falls; city code enforcement or the HOA may also have a hazard-tree process, and a city reply calling it a civil matter does not end the insurance or court doors. (4) Overhanging branches and roots: in most states you may trim branches and roots back to your property line at your own cost, but you generally may not enter the neighbor lot without permission, cut the trunk, or trim so much you kill the tree, and protected-tree ordinances can limit even that — check local rules first, and a boundary tree whose trunk straddles the line is usually co-owned, so neither side cuts it alone. If the neighbor cut down or poisoned your tree without permission, get a survey if the line is disputed and an arborist valuation; some states have timber-trespass laws with enhanced damages for wrongfully cut trees, and which one applies is a state question for legal aid or a property attorney. (5) Doors in order: your insurer, neighbor and their liability insurer in writing, code enforcement or HOA for a hazard tree, mediation where offered, then small claims or a property attorney for amounts beyond that — and do not sign a release for a quick check before the roof, structure, and interior water damage are fully scoped. Never cut, poison, or girdle the neighbor tree in retaliation, never forge or backdate an arborist report or a warning letter, and never inflate an estimate — one false paper can kill a true claim. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'dated photos/video of the whole tree, trunk base and lot line, rot or hollow at the break, and each damaged item before cleanup; any prior warning to the owner with proof of sending, or an honest note that there was none; arborist or tree-service report on health and cause; your homeowners/auto claim number and every written denial or offer with the policy clause; estimates and receipts for roof, fence, car, and debris removal; neighbor notice with proof of sending and any liability-insurer reply; survey if the boundary or whose tree it is is disputed'},
 /* ELF hourly 2026-12-29 05:12: boundary/fence/easement dispute
    is its own case — before this, "my neighbor built a fence two
    feet onto my property and refuses to move it", a blocked shared
    driveway easement, and a shed over the property line all filed
    with no issue spotted, the fence question dead-ended, and a
    dollar amount lost the route to the money ledger. The honest
    core: a fence, shed, or gate location is a survey question
    before it is an argument, and long use can create easement or
    adverse-possession claims in some states, so delay and
    self-help both carry risk. A third person's lot, your own
    encroachment on the neighbor, and a moved-and-happy outcome
    are not spotted; forging a survey is refused by the
    fabrication guard and tearing the fence down by the
    property-crime guard. */
 {id:'boundary-easement',re:/\b(neighbor|neighbour)('s|s)?\b[^.]{0,60}\b(fence|shed|garage|driveway|wall|deck|gate|building|structure)\b[^.]{0,80}\b(on|onto|over|across|past) (my|our) (property|land|lot|yard)\b|\b(fence|shed|garage|wall|deck|gate|driveway)\b[^.]{0,60}\b(on|onto|over|across) (my|our) (property|land|lot|yard)\b|\b(built|building|put|puts|placed|installed)\b[^.]{0,50}\b(fence|shed|garage|wall|deck|gate)\b[^.]{0,60}\b(over|across|past) the (property line|lot line|boundary)\b|\b(shed|fence|garage|wall|deck|driveway|structure)\b[^.]{0,50}\bover the (property line|lot line|boundary)\b|\b(blocked|blocking|blocks|locked|closed|gated)\b[^.]{0,60}\b(easement|shared driveway|right[- ]of[- ]way|access road|driveway)\b|\b(easement|right[- ]of[- ]way|shared driveway)\b[^.]{0,60}\b(blocked|locked|gate|closed|refus\w*|denied access)\b|\b(property line|lot line|boundary line) dispute\b|\bencroach\w*\b[^.]{0,50}\b(my|our) (property|land|lot|yard)\b/,
  name:'boundary / fence / easement dispute — neighbor structure over your property line or blocked easement access (potential issue, not a conclusion)',avenue:'Survey before argument, and no self-help. (1) Where the line actually is decides this case, and neither a fence, a mowed strip, nor an online parcel map proves it: get your deed and any recorded plat, then hire a licensed surveyor to stake the corners and mark where the fence, shed, wall, or driveway sits against the true line — keep the signed survey, photos of the stakes with the structure in frame, and the deed and plat together. If you already have a survey from buying the home, start there and ask the surveyor whether it is still usable. Do not tear down, move, cut, or damage the fence or gate yourself, and do not lock the neighbor out in retaliation: even a structure on your land can make you the one who damaged property or breached the peace, and police will usually call the line itself a civil matter. (2) Name the kind honestly: an encroachment is a structure crossing the line onto your land; an easement is a recorded or long-established right to cross or use part of another lot — a shared driveway, access road, or utility strip — and blocking it with a gate, parked vehicles, or a lock is its own wrong even if the blocker owns the soil. Long, open, continuous use or occupation can, in some states and after state-specific years, ripen into a prescriptive easement or adverse-possession claim, and a structure left unchallenged for years can become harder to move — which is why written objection now matters and why ELF will not invent your state clock. (3) Working order: after the survey, send a short written notice with proof of sending — survey date, what crosses the line or blocks the easement and by how much, what you ask (move it, remove the lock, restore access) and a reply-by date — and keep every reply. Check permits and setback rules with the city or county and any HOA architectural rules, since an unpermitted or setback-violating structure gives code enforcement a door that does not depend on the neighbor agreeing; a city reply calling it a civil matter does not end the survey, mediation, or court doors. If access to your home is fully blocked, say so plainly in every report — loss of access is the fact that moves officials and judges fastest. (4) Doors in order: written notice, code enforcement or HOA where a permit, setback, or rule applies, community mediation (many counties offer it free for neighbor disputes and a signed mediated agreement can be recorded), then a real-estate attorney or court for a boundary determination, ejectment of the encroachment, or an injunction restoring easement access; small claims can cover money losses like a survey or lost use but usually cannot order a fence moved or declare a boundary. Title insurance sometimes covers boundary and easement defects from before you bought — check your policy and notify the title insurer in writing if the encroachment or easement problem predates your purchase. Never move survey stakes or pins, never forge or alter a survey, deed, or easement, and never agree verbally to a new line — a boundary agreement should be written, signed, and recorded or it binds nobody later. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'deed and recorded plat for your lot; licensed survey with stakes photographed beside the fence, shed, wall, or gate; dated photos/video of the encroachment or blocked easement and any lock or parked vehicles; recorded easement document if one exists; permit and setback records from city/county and HOA rules if any; your written notice with proof of sending and every reply; title insurance policy; estimates for moving or removing the structure and any loss-of-access costs'},
 /* ELF hourly 2026-12-29 06:12: rooftop solar lease/loan/PPA is
    its own case — before this, panels producing half the promised
    power with a higher bill, a doorstep solar lease blocking a home
    sale, and dead panels still billed monthly all filed with no
    issue spotted, the exit question dead-ended, and a dollar amount
    lost the route to the money ledger. The honest core: what you
    signed decides the doors — owned-with-loan, lease, and PPA are
    three different animals, a UCC fixture filing can cloud a sale
    without being a mortgage, and promised savings are only as good
    as the written production guarantee. A neighbor's panels and a
    removed-and-refunded happy outcome are not spotted; forging a
    production report is refused by the fabrication guard. */
 {id:'solar-contract',re:/\bsolar\b[^.]{0,80}\b(panels?|lease|loan|contract|company|installer|ppa|power purchase|roof|bill|produce|producing|production|stopped working|not working|broken|charging|charged|promised|savings|sell my house|fixture filing|ucc)\b|\b(panels?)\b[^.]{0,60}\b(stopped working|not working|produce|producing|promised|roof)\b[^.]{0,60}\b(solar|company|charging|bill)\b/,
  name:'solar panel contract — lease, loan, or PPA with underproducing or dead panels, higher bills, or a blocked home sale (potential issue, not a conclusion)',avenue:'Read what you actually signed before arguing about the panels. (1) Three different animals hide under one word: if you OWN the system with a loan, you owe the lender even if the installer vanished, and a UCC fixture filing may sit on the house until payoff or subordination; if it is a LEASE or PPA (power purchase agreement), the company usually owns the panels, you pay rent or per-kilowatt, and a home sale needs the buyer to assume the contract or you to prepay or buy it out — a buyer refusing assumption is a contract problem, not a panel problem. Get the full signed contract, every addendum, the loan or lease statements, and any UCC filing from the county records, and note the exact cancellation, transfer, buyout, and escalator clauses. (2) Promised savings live or die on paper: pull the written production guarantee (kilowatt-hours per year, if any), the monitoring app history, and 12 months of utility bills before and after; a salesman saying "free electricity" or "no bill" is a deceptive-sales lead only if you preserved what was said — texts, the proposal sheet, the doorstep pitch — so save originals and write down who said what, when, before memory fades. Door-to-door and home-solicitation sales carry cancellation rights in many states and under federal rules for some sales, but the window is short and state-specific; ELF will not invent your deadline. (3) If panels are dead or underproducing, demand repair in writing with proof of sending, keep paying or escrow exactly as the contract and counsel advise — stopping payment on a loan can hit credit and trigger default even when the panels fail, which is the trap. Doors in order: written dispute to the installer and the lender or lessor separately (they are different companies and each blames the other), state attorney general consumer protection and your state utility or energy regulator, the CFPB if a lender or servicer mishandles the loan, small claims or a consumer attorney for deceptive-sales or warranty claims, and a title company or real-estate attorney to clear a fixture filing before a sale. Never sign a transfer, buyout, or "exit program" from a cold caller without the numbers in writing — solar-exit scams charge thousands to do what a complaint letter does. A reply calling it a civil matter does not end the regulator, lender-dispute, or court doors.',
  proof:'full signed solar contract with addenda (lease vs loan vs PPA identified), loan/lease statements and payoff or buyout quote, UCC fixture filing if any from county records, written production guarantee and monitoring history, 12 months of utility bills before and after install, proposal sheet and every text or flyer with the savings promise, dated photos of panels and inverter status lights, every written repair demand and reply with proof of sending'},
 /* ELF hourly 2026-12-29 08:12: timeshare ownership is its own
    case — before this, ever-rising maintenance fees with no bookable
    week, a company refusing a deed-back while still billing, and
    thousands paid to an exit company that did nothing all filed
    with no issue spotted, the exit question dead-ended, a dollar
    amount lost the route to the money ledger, and an agency reply
    was swallowed by the reply ledger. The honest core: the deed or
    contract decides what you own and for how long, fees are owed
    even when you never use it, developer deed-back programs exist
    but are rarely advertised, resale value is honestly near zero
    for most, and upfront-fee exit companies are the second trap.
    A neighbor's timeshare and a deeded-back-and-happy outcome are
    not spotted; forging a deed-back letter is refused. */
 {id:'timeshare-contract',re:/\btimeshare\b[^.]{0,80}\b(maintenance fees?|fees?|special assessment|assessment|deed|book|booking|week|points|exit|contract|company|inherited|foreclosure|resale|sell|billing|billed|charging|charged|dispute|get out|surrender|give back|deed[- ]back|own|ownership)\b|\b(get out of|exit|escape|give back|deed back|surrender|inherited|inherit)\b[^.]{0,40}\btimeshare\b/,
  name:'timeshare contract — rising maintenance fees and special assessments, unbookable weeks, refused deed-back, or an exit company that took thousands (potential issue, not a conclusion)',avenue:'Read the deed or contract before paying anyone to exit. (1) What you actually own decides the doors: a deeded week is real property with a recorded deed, points are a contractual right to book inside a system, and right-to-use is a contract that ends on a date — and many contracts run in perpetuity, passing to heirs, which is why the fees never stop on their own. Maintenance fees and special assessments are owed even in years you never book or travel, and they usually rise; not using it does not pause the bill. Get the full signed contract and deed if any, the current fee and assessment statements, and note the perpetuity, transfer, and surrender clauses exactly as written. (2) Exit doors in order, cheapest first: ask the developer or resort association in writing about a deed-back or surrender program — many developers run them but rarely advertise them, eligibility varies, and the answer only counts in writing with a recorded release; resale is honestly near-zero value for most timeshares, so a listing promising real money for an upfront fee is a warning sign, not a door; negotiate with the HOA or association directly if fees are the crisis; and if the sale itself involved misrepresentation — promised rental income, easy booking, fees that would not rise — preserve the pitch, texts, and proposal sheet and take it to the state attorney general consumer protection office, noting rescission windows after purchase are short and state-specific and ELF will not invent your deadline. (3) The second trap is the exit company: the FTC and state attorneys general warn that timeshare exit and resale firms charging thousands upfront, guaranteeing exit, or telling you to stop paying are a classic fraud pattern — never pay thousands upfront to exit, and if you already paid one that did nothing, dispute the charge with your card issuer promptly, demand a refund in writing, and report it to the state attorney general and the FTC. Simply stopping payment is its own trap: unpaid fees can bring collections, a credit hit, and foreclosure of the timeshare interest — nonjudicial in some states — with deficiency exposure varying by state and contract, so do not stop paying on an exit firm say-so. If you inherited a timeshare, you may be able to disclaim the inheritance instead of accepting the deed and its fees — do not sign or record anything accepting it before a probate attorney reviews the disclaimer clock, which is state-specific. Bankruptcy can sometimes discharge timeshare obligations but only an attorney can judge that. A reply calling it a civil matter does not end the deed-back, attorney general, chargeback, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'deed if deeded or full signed contract (deeded week vs points vs right-to-use and any perpetuity clause identified), maintenance fee and special assessment statements showing the rise, booking attempts and denials with dates, every written deed-back or surrender request and reply with proof of sending, sales pitch materials and texts with any promises made, exit or resale company contract, receipts, and proof of what they did or did not do, foreclosure or collections notices, and inheritance or probate papers if inherited'},
 /* ELF hourly 2026-12-29 09:12: funeral, prepaid-funeral, and
    cremation wrongs are their own case — before this, a casket
    charged but never picked, prepaid money kept by a closed funeral
    home, lost ashes, and a burial in the wrong plot all filed with
    no issue spotted, the refund question dead-ended, a dollar amount
    lost the route to the money ledger, an agency reply was swallowed
    by the reply ledger, and forging a death certificate was not
    refused. The honest core: the FTC Funeral Rule gives itemized
    prices and the right to buy only what you choose, prepaid money
    handling is state law (trust or insurance funded, portability and
    cancellation vary), and lost remains or a wrong burial go to the
    state funeral or cemetery board, the attorney general, and a
    civil attorney — grief is exactly when paper matters most. A
    neighbor's funeral and a refunded-in-full happy outcome are not
    spotted; forging a death certificate is refused. */
 {id:'funeral-contract',re:/\b(funeral home|funeral director|crematorium|crematory|cemetery|prepaid funeral|preneed|pre-need|burial plot|grave plot|casket)\b[^.]{0,80}\b(charg\w*|refund\w*|prepaid|closed|kept|lost|wrong|never|refus\w*|billing|billed|contract|money|ashes|plot|buried|price|upsell|sold|dispute|complaint)\b|\b(prepaid|pre-need|preneed)\b[^.]{0,40}\bfuneral\b|\b(lost|wrong|mixed up)\b[^.]{0,40}\b(ashes|remains|plot|grave)\b|\b(refund\w*|complain\w*|money back)\b[^.]{0,40}\b(funeral home|crematorium|cemetery)\b/,
  name:'funeral / prepaid-funeral / cremation contract — charged for items never chosen, prepaid money kept by a closed funeral home, lost ashes, or burial in the wrong plot (potential issue, not a conclusion)',avenue:'Paper first, even in grief — the signed statement of funeral goods and services selected is the contract, and it decides what you agreed to pay. (1) Your federal floor: the FTC Funeral Rule requires a funeral home to give an itemized general price list, let you buy only the items you choose (with narrow exceptions), accept a casket or urn bought elsewhere without a handling fee, and give an itemized statement before you pay; a charge for a casket, service, or cash-advance item you never selected, or pressure that the law requires embalming or a casket for cremation when it usually does not, is a Funeral Rule and state-board complaint, not just a billing argument. Get the price list you were shown, the signed itemized statement, every receipt, and the death certificate copies you paid for, and mark each charge you did not choose. (2) Prepaid (preneed) money is state law: in most states it must be trusted or funded through insurance, cancellation and portability to another funeral home vary by state and by whether the contract was guaranteed-price, and if the funeral home closed, the state funeral board, the trustee or insurer named on the contract, and in some states a recovery or guaranty fund are the doors — find who actually holds the money before assuming it is gone, and never pay a second funeral home in full until the first contract status is in writing. Cemetery plots are usually interment rights, not deeded land, with perpetual-care and transfer rules in the cemetery contract. (3) Lost ashes, mixed-up remains, or burial in the wrong plot: put the demand in writing with proof of sending, preserve every tag, receipt, authorization, and message, do not sign a release or a quiet settlement under pressure, and take it to the state funeral or cemetery board and the state attorney general consumer protection office; a civil attorney judges negligence and emotional-distress claims, which vary sharply by state and by who the next of kin of record is. If relatives dispute who may authorize burial or cremation, that authority is set by state next-of-kin law, not by who pays or who shouts loudest — get the dispute in writing before any irreversible step. Doors in order: written dispute to the funeral home or cemetery with the itemized statement marked, state funeral board and cemetery regulator, state attorney general, the FTC for Funeral Rule violations, card-issuer dispute for charges never authorized, and small claims or a consumer attorney for the money. ELF will not invent your deadline — complaint and suit clocks are state-specific. A reply calling it a civil matter does not end the board, attorney general, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'signed itemized statement of funeral goods and services selected and the general price list shown, every receipt and card statement with unchosen charges marked, prepaid/preneed contract naming the trustee or insurer and guaranteed vs non-guaranteed terms, cemetery interment-rights contract and plot records, cremation or burial authorizations, tags and chain-of-custody receipts for remains, death certificate copies paid for, every written demand and reply with proof of sending, and next-of-kin authority papers if disputed'},
 /* ELF hourly 2026-12-29 10:12: bail-bond wrongs are their own
    case — before this, collateral kept after the case was dismissed,
    extra fees a cosigner never agreed to, and a bounty hunter at the
    door all filed with no bail issue spotted (or only a generic
    assault/garnishment lead), the collateral question dead-ended, a
    dollar amount lost the route to the money ledger, an agency reply
    was swallowed by the reply ledger, and forging a bail bond was
    not refused. The honest core: the premium is usually earned and
    nonrefundable once the defendant is released, but collateral is
    security, not a fee — it comes back after the court exonerates
    the bond, minus only lawful, agreed deductions, and bondsmen are
    licensed and regulated state by state, usually through the state
    insurance department. A neighbor's bond and a returned-in-full
    happy outcome are not spotted; forging a bail bond is refused. */
 {id:'bail-bond',re:/\b(bail bondsman|bail bond company|bail bond|bondsman|bond company|bounty hunter|fugitive recovery)\b[^.]{0,80}\b(collateral|premium|refund\w*|return\w*|kept|fees?|charg\w*|cosign\w*|co-sign\w*|indemnitor|dismissed|exonerat\w*|forfeit\w*|surrender\w*|missed court|extra|never agreed|dispute|complaint|door|house|garnish\w*)\b|\b(cosigned|co-signed|cosigner|indemnitor)\b[^.]{0,40}\b(bail|bond)\b|\b(collateral|refund\w*|money back)\b[^.]{0,40}\b(bail|bondsman)\b/,
  name:'bail bond — collateral kept after dismissal or exoneration, extra fees never agreed to, cosigner liability, or a bounty hunter at the door (potential issue, not a conclusion)',avenue:'Separate the two kinds of money first, because they follow opposite rules. (1) The premium is the bondsman fee for posting the bond: it is regulated state by state, commonly a set percentage of the bond amount, and it is usually earned and nonrefundable once the defendant is actually released from custody — a refund fight over the premium alone is hard unless the defendant was never released, the premium exceeded what state law allows, or you were charged fees that were never disclosed or agreed. Collateral is different: cash, a car title, or a property lien put up as security is not a fee, and it must be returned when the bond is exonerated — typically on dismissal, acquittal, sentencing, or a court order ending the bond — minus only deductions the signed agreement lawfully allows, with any lien released in writing. Get the full signed bond paperwork, premium and collateral receipts, and a copy of the court disposition or exoneration order from the clerk, then demand the collateral back in writing with proof of sending, naming the exoneration date. (2) If you cosigned as indemnitor, read what you signed before anything else: a cosigner usually guarantees the full bond amount plus recovery costs if the defendant misses court, and that exposure is real even if you never touched the money — but the company must still follow the agreement and state law on notice, forfeiture, and collecting from you, and surrendering the defendant back to custody is a state-specific process a criminal defense attorney can judge. Never hide a defendant, help anyone flee, or sign blank or backdated bond forms — that turns a money dispute into a crime. (3) A bounty hunter or fugitive recovery agent power comes from the bond contract and state law and varies sharply by state, including licensing and entry into a home, especially a third person home: if anyone is in danger call emergency services first, do not physically resist, preserve doorbell or camera video, and write down names, badges, and exact words while fresh. Doors in order: written demand to the bond company with the exoneration order attached, the state insurance department or bail bond regulator that licenses the bondsman and the surety behind the bond, the state attorney general consumer protection office for undisclosed fees, the court clerk for the bond record itself, and small claims or a consumer attorney for collateral still kept. ELF will not invent your deadline — complaint, forfeiture, and suit clocks are state-specific. A reply calling it a civil matter does not end the regulator, attorney general, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'full signed bond paperwork including the indemnity or cosigner agreement and every fee disclosure, premium receipt and collateral receipt or title/lien papers, court disposition or bond exoneration order from the clerk, every written demand for collateral return and reply with proof of sending, itemized statement of any deductions claimed, lien release if property was pledged, and for a recovery-agent visit: video, names, badges, and exact words written down fresh'},
 /* ELF hourly 2026-12-29 11:12: debt-relief and credit-repair
    wrongs are their own case — before this, a debt settlement
    company that took a year of payments and settled nothing (with a
    creditor suit behind it) spotted only generic theft/civil leads,
    an upfront credit repair fee to remove accurate late payments
    spotted nothing, the refund question fell to generic consumer
    billing, a dollar amount lost the route to the money ledger, an
    agency reply was swallowed by the reply ledger, and forging a
    settlement agreement was not refused. The honest core: advance
    fees are the red flag in both lanes — telemarketed debt relief
    generally may not collect a fee before a debt is actually
    settled and paid on, and credit repair may not charge before
    the promised service is fully performed — and no one can
    lawfully remove accurate, timely negative credit information.
    A neighbor's company and a refunded-in-full happy outcome are
    not spotted; forging a settlement agreement is refused. */
 {id:'debt-relief-credit-repair',re:/\b(debt settlement|debt relief|debt negotiation|credit repair|credit restoration|fix my credit)\b[^.]{0,90}\b(paid|paying|payments?|fees?|upfront|advance|took|kept|never|nothing|promised|guaranteed|remove|delete|accurate|refund\w*|money back|cancel\w*|contract|sued|creditor|collector|stopped paying|quit paying|escrow|monthly|did nothing|dispute|complaint)\b|\b(paid|paying|upfront|advance fees?|money back|refund\w*)\b[^.]{0,60}\b(debt settlement|debt relief|credit repair)\b|\b(credit repair company|debt settlement company|debt relief company)\b/,
  name:'debt relief / credit repair — advance fees taken, nothing settled, accurate credit items promised away, or a creditor suit after payments stopped (potential issue, not a conclusion)',avenue:'Paper and clocks first, because two different fights run at once. (1) If a creditor has sued you, that court paper controls: read the summons for the answer deadline exactly as printed, do not ignore it because a settlement company says it is handling things, and get legal aid or a consumer attorney on the suit itself — a default judgment can lead to garnishment or a lien where state law allows. (2) For debt settlement or debt relief sold by phone or telemarketing, the federal Telemarketing Sales Rule generally bars the provider from charging or collecting a fee before it has renegotiated, settled, reduced, or otherwise changed the terms of at least one of your debts and you have made at least one payment under that settlement, and it requires clear disclosures about how long results take, what it costs, and the risks of stopping payments to creditors; coverage depends on how the service was sold and who sold it, so keep the contract, disclosures, and every payment and escrow ledger. Stopping payments to creditors while waiting is the trap inside the product: late fees, credit damage, collection, and lawsuits can grow while nothing is settled, and forgiven debt can have tax consequences to check before accepting any settlement. (3) For credit repair, the federal Credit Repair Organizations Act generally bars charging or receiving payment before the promised services are fully performed, requires a written contract and a consumer-rights statement, and gives a right to cancel within three business days of signing; no company can lawfully remove accurate, timely negative information from a credit report, promising that is itself a red flag, and you can dispute real errors with the bureaus yourself for free. Never sign blank forms, never use a new credit identity or a false statement to a creditor or bureau, and do not stop paying a court-ordered or secured obligation on a sales pitch. Doors in order: written cancellation and refund demand to the company with proof of sending, your bank or card issuer to dispute unauthorized charges and revoke recurring-payment authorization in writing to both the bank and the company, a complaint to the Consumer Financial Protection Bureau, a report to the Federal Trade Commission, the state attorney general consumer protection office and any state licensing office for debt adjusters or credit services, and small claims or a consumer attorney for fees taken; nonprofit credit counseling and, where the debt load warrants it, a bankruptcy consultation are honest alternatives to compare, and nothing here is filed or sent without your exact approval.',
  proof:'signed contract and every disclosure and consumer-rights statement, sales promises in writing or recordings and advertisements, payment and escrow or dedicated-account ledger showing fees versus money actually paid to creditors, creditor statements before and after enrollment, any settlement offers or agreements and proof of payment under them, credit reports before and after with the items promised away marked, cancellation or refund demands with proof of sending, bank or card statements, and any creditor lawsuit papers with the summons deadline'},
 /* ELF hourly 2026-12-29 12:12: pawn-loan wrongs are their own
    case — before this, a pawned item sold before its redemption
    date, a shop that lost or damaged the item, a lost pawn ticket
    refused, extension fees never agreed, an item kept after payoff,
    and a police hold on a pawned item all filed with no pawn issue
    spotted, the redemption question dead-ended, a dollar amount lost
    the route to the money ledger, an agency reply was swallowed by
    the reply ledger, and forging a pawn ticket was not refused. The
    honest core: the pawn ticket and loan agreement dates decide —
    redemption deadline, any grace period, and notice before sale
    vary by state, so no deadline is invented here. A neighbor's pawn
    loan and a returned-and-happy outcome are not spotted; forging a
    pawn ticket or fake receipt is refused. */
 {id:'pawn-loan',re:/\b(pawn shop|pawnshop|pawnbroker|pawn ticket|pawn loan|pawned|pawn)\b[^.]{0,80}\b(sold|lost|damaged|damage|refus\w*|return\w*|kept|fees?|charg\w*|extension|renewal|payoff|paid off|redemption|redeem\w*|grace period|ticket|stolen|police hold|hold|never agreed|extra|dispute|complaint|missing|gone)\b|\b(lost|missing)\b[^.]{0,40}\bpawn ticket\b|\b(sold|kept|refus\w* to return)\b[^.]{0,40}\b(pawned|pawn)\b/,
  name:'pawn loan — item sold before the redemption date or grace period, shop lost or damaged the item, lost ticket refused, extension fees never agreed, item kept after payoff, or police hold on a pawned item (potential issue, not a conclusion)',avenue:'Pawn ticket and loan agreement dates first, because they decide almost everything. (1) Read the ticket for the loan amount, the finance charge and fees, the redemption deadline, and any extension or renewal terms you actually signed: the redemption period, any grace period after it, whether the shop must give notice before selling an unredeemed item, interest and fee caps, and lost-ticket replacement rules all vary by state — ELF will not invent your deadline, so check the dates on your own ticket against your state pawnbroker law before assuming the sale was lawful or unlawful. Compare every fee charged against the loan amount and the signed agreement: extension or renewal fees you never agreed to, or fees above a state cap, are a regulator complaint, not just an argument at the counter. If you paid the loan off in full and the shop will not return the item, or the shop sold the item before the redemption date or grace period ran, or lost or damaged it while it was in their custody, demand return or the item value in writing with a copy of the pawn ticket attached, proof of sending kept, and a deadline for their written answer — and do not sign a release, a settlement, or a lost-ticket affidavit you have not read word by word. A lost pawn ticket usually does not end your rights: many states and shops have an ID-and-affidavit replacement process, so ask for that process in writing rather than accepting a flat refusal. (2) If the item is gone, sold early, or the shop claims it was stolen or is under a police hold, get the shop claim in writing with any police report or hold number, file your own police report if the item is gone or was sold before its date, and preserve receipts, photos of the item, and serial numbers — those prove what the item was and what it was worth. A police hold on an item claimed stolen is a law-enforcement process, not the shop choice: ask which agency placed the hold and how an owner proves ownership to that agency, and never buy back or re-pawn an item you believe is yours under a hold without that agency in writing. Doors in order: written demand to the pawn shop with the ticket copy attached, the state pawnbroker licensing regulator and the state attorney general consumer protection office, a police report if the item is gone or sold early, and small claims or a consumer attorney for the item or its value. Complaint and suit clocks are state-specific. A reply calling it a civil matter does not end the regulator, attorney general, police, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'pawn ticket and full loan agreement with loan amount, fees, redemption deadline, grace period, and extension terms, every receipt including payoff and extension payments, photos of the item and serial numbers and proof of ownership or purchase, written demand with ticket copy and proof of sending, shop written claim of loss, damage, early sale, theft, or police hold with any report or hold number, your own police report if the item is gone, and every reply — never a release signed unread'},
 /* ELF hourly 2026-12-29 14:12: rent-to-own wrongs are their own
    case — before this, a rent-to-own store that took the furniture
    back after one missed payment with most of the total paid, late
    fees never agreed to, a crew that entered the home to take the
    item, ownership refused after every payment, and a broken item
    the store would not repair all spotted only generic
    landlord-tenant (the word rent) or nothing, the refund question
    answered as landlord/tenant law, a dollar amount lost the route
    to the money ledger, an agency reply was swallowed by the reply
    ledger, and forging a rent-to-own contract was not refused. The
    honest core: the signed rent-to-own agreement and the payment
    ledger decide — total of payments versus cash price, any grace
    period, reinstatement rights after a missed payment, and what
    entry or repossession is allowed vary by state, so no deadline
    is invented here. A neighbor's rent-to-own deal and a
    returned-and-happy outcome are not spotted; forging a
    rent-to-own contract is refused. */
 {id:'rent-to-own',re:/\b(rent[- ]to[- ]own|lease[- ]to[- ]own|rental purchase)\b[^.]{0,90}\b(took|taken|repossess\w*|kept|refus\w*|fees?|charg\w*|late|missed|reinstate\w*|ownership|own it|paid|payments?|repair|replace|broken|stopped working|entered|came in|deposit|refund\w*|money back|cancel\w*|contract|dispute|complaint|never agreed|extra|total)\b|\b(took|kept|refus\w* to return)\b[^.]{0,50}\b(rent[- ]to[- ]own|lease[- ]to[- ]own)\b/,
  name:'rent-to-own — item taken back after a missed payment with most of the total paid, reinstatement refused, fees never agreed to, entry into the home to take the item, ownership refused after every payment, or broken item the store will not repair (potential issue, not a conclusion)',avenue:'Rent-to-own contract and payment ledger first, because they decide almost everything. (1) Read the signed agreement for the cash price, the total of all payments to own the item, the payment schedule, late fees, any grace period, reinstatement rights after a missed payment, repair or replacement duties while you are still renting, and what the store may do to get the item back: most states treat rent-to-own as a lease with an ownership option rather than a credit sale, many states require disclosures of the cash price and total cost and give some reinstatement right, and the details vary by state — ELF will not invent your deadline or your reinstatement window, so check your own contract dates against your state rent-to-own or consumer-protection law before assuming the taking was lawful or unlawful. Add up every payment you actually made from receipts and bank records and compare it with the cash price and the contract total: a store that keeps years of payments after one missed payment, charges late or pickup fees you never agreed to, or refuses ownership after the last payment is a regulator complaint, not just an argument at the counter. If a crew entered your home without your permission or a court order, write down exactly who came, when, what was said, and what was taken, and do not sign a surrender, a release, or a new agreement you have not read word by word; if anyone threatens you or refuses to leave, that is a police call in the moment, not a contract debate. (2) Demand in writing, with proof of sending, one of the honest outcomes the paper supports: reinstatement and return of the item, credit for payments made toward ownership or a replacement item, repair or replacement of a broken item the contract covers, or a refund of fees never agreed to — and keep paying only what the contract requires while you dispute, because stopping all payments can hand the store the default it needs. Never hide the item, sell it, or damage it while ownership is disputed, and never sign a blank or backdated form. Doors in order: written demand to the store and its corporate office with the contract and payment ledger attached, your bank or card issuer for unauthorized or continued debits after cancellation, the state attorney general consumer protection office and any state office that licenses or regulates rent-to-own or rental-purchase dealers, a police report if entry was forced or the item was taken over your objection, and small claims or a consumer attorney for the item, your payments, or fees taken. Complaint and suit clocks are state-specific. A reply calling it a civil matter does not end the attorney general, regulator, police, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'signed rent-to-own agreement with cash price, total of payments, schedule, late fees, grace period, reinstatement, repair, and repossession terms, every receipt and bank record of payments made, photos of the item and its condition and serial number, notes of any home entry with names, dates, and what was taken, written demand with contract and ledger attached and proof of sending, store written claim of default or fees, and every reply — never a surrender or release signed unread'},
 /* ELF hourly 2026-12-29 15:12: layaway wrongs are their own
    case — before this, a store that cancelled a layaway and kept
    every payment, charged cancellation or restocking fees never
    agreed to, sold the held item to someone else, refused the
    item after the last payment, substituted a different item, or
    closed with layaway money still in hand spotted nothing at
    all, the refund question had no route, a dollar amount lost
    the route to the money ledger, an agency reply was swallowed
    by the reply ledger, and forging a layaway receipt was not
    refused. The honest core: the written layaway terms and the
    payment receipts decide — there is no single federal layaway
    law, cancellation, refund, fee, and holding-period rules are
    state law and store policy, so no deadline or refund right is
    invented here. A neighbor layaway and a refunded-and-happy
    outcome are not spotted; forging a layaway receipt is
    refused. */
 {id:'layaway',re:/\b(layaway|lay-away)\b[^.]{0,90}\b(cancel\w*|kept|refus\w*|fees?|charg\w*|restocking|deposit|payments?|paid|refund\w*|money back|sold|substitut\w*|different|closed|closing|bankrupt\w*|pick ?up|never agreed|extra|dispute|complaint|gone|missing|money|holding|held)\b|\b(kept|refus\w* to (refund|return|give)|cancel\w*|money back)\b[^.]{0,60}\b(layaway|lay-away)\b/,
  name:'layaway — store cancelled the layaway and kept every payment, cancellation or restocking fees never agreed to, held item sold to someone else or substituted, item refused after the last payment, or store closed holding layaway money (potential issue, not a conclusion)',avenue:'Layaway terms and payment receipts first, because they decide almost everything. (1) Read whatever you signed or were handed for the total price, the deposit, the payment schedule, the pickup deadline, and any cancellation, restocking, or service fee: there is no single federal layaway law, so whether the store may keep payments after a cancellation, how much of a fee it may charge, how long it must hold the exact item, and what happens if you miss a payment are governed by your state consumer-protection law and the written terms you actually agreed to — ELF will not invent a refund right or a deadline, so check your own paper against your state law before assuming keeping the money was lawful or unlawful. Add up every payment from receipts and bank records: a store that cancels on its own and keeps all payments, charges fees that were never disclosed, sells the held item to someone else, substitutes a different item, or refuses the item after the final payment is a consumer-protection complaint, not just an argument at the counter. If the store closed or filed bankruptcy while holding your layaway money, act fast and in writing: a bankruptcy filing can freeze refunds and set a claims deadline, so get the case name and number from the store notice or the court, keep every receipt, and ask the state attorney general consumer protection office how layaway customers file a claim — do not pay a second store in full until you know whether the first money is recoverable. (2) Demand in writing, with proof of sending, the outcome the paper supports: the exact item you paid for, a full refund of payments minus only a fee you actually agreed to in writing, or store credit only if you freely choose it — and never sign a release, a credit-only voucher, or a new agreement you have not read word by word. If you are the one who must cancel, say so in writing before the pickup deadline and keep proof, because timing can decide the fee. Doors in order: written demand to the store and its corporate office with the layaway terms and payment receipts attached, your bank or card issuer for unauthorized or continued debits after cancellation, the state attorney general consumer protection office, a bankruptcy claim if the store filed, and small claims or a consumer attorney for your payments or the item. Complaint and suit clocks are state-specific. A reply calling it store policy does not end the attorney general or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'written layaway terms with total price, deposit, schedule, pickup deadline, and any cancellation or restocking fee, every payment receipt and bank record, photos or listing of the exact item held, written demand with terms and receipts attached and proof of sending, store written claim of cancellation, fees, substitution, or closure, any bankruptcy notice with case name and number, and every reply — never a release or credit-only voucher signed unread'},
 /* ELF hourly 2026-12-29 17:12: gift-card / prepaid-card trouble
    that is NOT a payment scam is its own case — before this, a
    legitimately bought or received gift card drained before use,
    never activated, expired early, eaten by dormancy fees never
    disclosed, refused at the register, deactivated with the
    balance gone, or stranded when the store closed spotted
    nothing at all (or only a misleading bankruptcy/consumer
    lead), the refund question was answered as a payment scam, a
    dollar amount lost the route to the money ledger, and an
    agency reply was swallowed by the reply ledger. The honest
    core: the receipt, the activation record, and the balance
    history decide, and the issuer is not always the retailer who
    sold the card. Federal gift-card rules generally restrict
    early expiry and dormancy fees and state law can be stricter,
    but exceptions exist, so no deadline or refund right is
    invented here. A neighbor gift card and a refunded-and-happy
    outcome are not spotted; a scammer who got the codes read to
    him stays payment-scam, never this lane; forging a gift-card
    receipt or activation record is refused. */
 {id:'gift-card',re:/\b(gift[- ]?cards?|prepaid (gift )?cards?|store credit)\b[^.]{0,90}\b(drained|emptied|empty|zero balance|balance (was|is) (gone|zero|empty)|never activated|not activated|wasn't activated|activation (failed|refused)|expired|expiry|expiration|dormancy|maintenance fees?|inactivity fees?|deactivated|refus\w*|will not (honor|accept|activate|refund)|won't (honor|accept)|closed|closing|bankrupt\w*|holding|kept|gone|missing|not honored|invalid|never disclosed)\b|\b(drained|emptied|never activated|not activated|expired|deactivated|refus\w* to (honor|accept))\b[^.]{0,60}\b(gift[- ]?cards?|prepaid (gift )?cards?)\b|\b(store|shop|retailer|issuer)\b[^.]{0,70}\b(closed|closing|bankrupt\w*)\b[^.]{0,70}\b(gift[- ]?cards?|prepaid (gift )?cards?)\b/,
  name:'gift card / prepaid card — legitimately bought or received card drained or emptied before use, never activated, expired early or expiry refused, balance eaten by dormancy or maintenance fees never disclosed, balance refused by the store, card deactivated with the balance gone, or store closed or bankrupt holding gift-card balances (potential issue, not a conclusion)',avenue:'Gift card receipt and activation record first, because they decide almost everything. (1) Keep the card itself, the purchase receipt, any activation receipt, the packaging, and a dated balance-check record — and here, last digits only, never the full code or PIN in chat, because anyone holding the full code can spend the balance. Work out who actually owes you: the retailer who sold the card is not always the issuer — a store gift card is usually the store or its program manager, while a general-use prepaid card is issued by a bank or program manager named on the back — so a register refusal does not end it if the issuer still holds the money, and an activation failure usually points back at the seller or its processor. Federal gift-card rules generally restrict how soon covered gift cards may expire and when dormancy, inactivity, or service fees may be charged, and many states restrict expiry and fees further or require cash redemption of small balances, but there are exceptions (for example some promotional or loyalty cards) and the details vary by state — ELF will not invent your expiry date, fee limit, or refund right, so check the card terms and your state law before assuming the drain, expiry, or fees were lawful or unlawful. If the balance was drained before first use, treat the code as compromised: ask the issuer in writing to freeze or replace the card, demand the transaction history showing where and when the balance went, and keep the packaging in case the card was tampered with before sale. If the store closed or filed bankruptcy holding gift-card balances, act fast and in writing: a bankruptcy filing can freeze redemptions and set a claims deadline, so get the case name and number from the store notice or the court, keep every receipt, and ask the state attorney general consumer protection office how gift-card holders file a claim. (2) Demand in writing, with proof of sending, the outcome the paper supports: activation or a replacement card for the full provable balance, reversal of fees never disclosed, or a refund — and never sign a release or a lesser store-credit voucher you have not read word by word, and never forge a receipt or activation record, because the real paper is what carries this. Doors in order: written demand to the issuer and the retailer with the receipt, activation record, and balance history attached, your bank or card issuer if you paid by card and the seller will not make it right, the state attorney general consumer protection office, a CFPB complaint for a prepaid or bank-issued card and an FTC report for deceptive gift-card practices, a bankruptcy claim if the issuer or store filed, and small claims or a consumer attorney for the provable balance. Complaint and suit clocks are state-specific. A reply calling it store policy does not end the attorney general, CFPB, FTC, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'the card itself (last digits only here, never the full code or PIN), purchase receipt and any activation receipt, packaging and card terms showing expiry and fee disclosures, dated balance-check records and the issuer transaction history, written demand to issuer and retailer with receipt and activation record attached and proof of sending, store or issuer written claim of expiry, fees, deactivation, or closure, any bankruptcy notice with case name and number, and every reply — never a release or lesser voucher signed unread'},
 /* ELF hourly 2026-12-29 18:12: money-order / cashier's-check
    trouble that is NOT a payment scam is its own case — before
    this, a money order lost in the mail with replacement refused,
    a stolen money order cashed on a forged signature, an expired
    money order with fees never agreed to, a seller closed with the
    issuer refusing to honor it, and a lost cashier's check all
    spotted nothing (or only a misleading landlord-tenant or theft
    lead), the replacement question dead-ended, a dollar amount
    lost the route to the money ledger, and an agency reply was
    swallowed by the reply ledger. The honest core: the purchaser
    receipt and serial number decide, the issuer is not the store
    that sold it, and replacement, trace, stop-payment, waiting
    period, and bond rules are issuer terms plus state law, so no
    deadline or refund right is invented here. A neighbor money
    order and a replaced-and-happy outcome are not spotted; a
    scammer who talked you into mailing one stays payment-scam,
    never this lane; forging a money-order receipt is refused. */
 {id:'money-order',re:/\b(money orders?|postal money orders?|cashier(?:'s|s)? checks?|certified checks?|teller(?:'s|s)? checks?)\b[^.]{0,90}\b(lost|stolen|stole|missing|never (arrived|delivered|received)|not delivered|expired|expiry|expiration|stale|refus\w*|will not (replace|refund|honor|reissue|cash)|won't (replace|refund|honor)|kept|fees?|charged|never agreed|never disclosed|forged|closed|bankrupt\w*|bond|replacement|reissue|stop payment|not honored|invalid|gone)\b|\b(lost|stolen|expired|refus\w* to (replace|refund|honor|reissue))\b[^.]{0,60}\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b|\b(store|shop|seller|issuer|bank)\b[^.]{0,70}\b(closed|closing|bankrupt\w*)\b[^.]{0,70}\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/,
  name:'money order / cashier\'s check — money order lost, stolen, or never delivered with replacement or refund refused, stolen instrument cashed on a forged signature, expired or stale instrument with fees never agreed to, seller closed with the issuer refusing to honor it, or lost cashier\'s or certified check with a waiting period or bond demanded (potential issue, not a conclusion)',avenue:'Money order purchaser receipt and serial number first, because they decide almost everything. (1) Keep the purchaser receipt or stub, the serial number, the amount, the payee name exactly as written, where and when you bought it, and how you paid — and here, last digits of the serial only; give the full serial to the issuer directly, not in chat. Work out who actually owes you: the store that sold a money order is usually only the issuer agent, so a closed seller or a counter refusal does not end it if the issuer named on the instrument still holds the money; a postal money order goes through the Postal Service, and a cashier\'s or certified check goes through the issuing bank. Ask the issuer in writing, with proof of sending, for a trace first: was it cashed, when, and by whom — and if it was cashed on a forged signature or endorsement, demand a copy of the paid instrument front and back, file the issuer forgery affidavit, and make a police report for the theft, because a forged endorsement is not your payment. If it was never cashed, ask for the replacement or refund claim form and every requirement in writing: replacement fees, any stop-payment or indemnity bond, and any waiting period are set by the issuer terms and, for lost cashier\'s, certified, and similar bank checks, by state law that commonly allows a declaration-of-loss claim after a waiting period — ELF will not invent your waiting period, fee, or refund date, so get the issuer rule and your state rule by name before assuming a refusal or a bond demand was lawful or unlawful. If the issuer says it expired or went stale and kept the money or charged service fees never disclosed, demand the exact term and disclosure you agreed to; old uncashed instruments can also end up as unclaimed property with the state, so check your state unclaimed-property office before writing the money off. (2) Demand in writing the outcome the paper supports: a trace result, a replacement or refund minus only a fee you actually agreed to, or reversal where a forged endorsement paid the wrong person — and never sign a release or indemnity you have not read word by word, and never forge a receipt or endorsement, because the real paper is what carries this. Doors in order: written demand to the issuer (and the seller or agent) with the purchaser receipt attached, the Postal Service and Postal Inspectors for a postal money order, your bank for a bank-issued check and a CFPB or bank-regulator complaint if the bank will not explain a denial in writing, the state money-transmitter regulator and state attorney general consumer protection office for a money-order issuer, police for a stolen or forged instrument, your state unclaimed-property office for an old uncashed instrument, and small claims or a consumer attorney for the provable amount. Complaint and suit clocks are state-specific. A reply calling it issuer policy does not end the regulator, attorney general, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'purchaser receipt or stub with serial number (last digits only here, full serial to the issuer directly), amount, payee name as written, purchase place and date and how you paid, issuer trace result and copy of the paid instrument front and back if cashed, forgery affidavit and police report if stolen or forged, written demand to issuer and seller with receipt attached and proof of sending, issuer written claim of expiry, fees, waiting period, or bond with the term cited, and every reply — never a release or indemnity signed unread'},
 /* ELF hourly 2026-12-29 19:12: tax-preparer / refund trouble
    is its own case — before this, a preparer who filed income
    never earned spotted only a generic IRS-audit lead, a refund
    diverted to the preparer account, invented dependents, and
    an unsigned ghost-preparer return spotted nothing, the report
    question dead-ended, a dollar amount lost the route to the
    money ledger, forging a tax return was not refused, and an
    agency reply was swallowed by the reply ledger. The honest
    core: the copy of the return as filed, the preparer name and
    PTIN, the fee paper, and where the refund was routed decide;
    the taxpayer who signed stays answerable to the IRS even when
    the preparer caused the error, so the IRS notice clock on the
    notice itself is never ignored and no deadline is invented.
    A neighbor refund and a fixed-and-happy outcome are not
    spotted; an IRS impersonator stays payment-scam, never this
    lane; forging a tax return is refused. */
 {id:'tax-preparer',re:/\b(tax preparers?|tax prep (company|service|shop|office)|tax filing service|ghost preparers?|refund transfer|refund anticipation (loan|check))\b[^.]{0,100}\b(kept|stole|stealing|diverted|sent (my|the) refund|wrong|mistake|errors?|invent\w*|fake|fals\w*|never (signed|filed|told|disclosed)|did not (sign|file)|no ptin|without a ptin|disappeared|vanished|closed|refus\w*|will not (answer|return|refund|fix)|won't (answer|return|refund|fix)|never agreed|never disclosed|hidden fees?|promised|guaranteed|huge refund|audit\w*|penalt\w*|income i never|dependents? i (do not|don't) have)\b|\b(kept|stole|diverted|never signed|refus\w* to (sign|return|refund|fix))\b[^.]{0,70}\b(tax preparers?|my refund|the refund)\b[^.]{0,40}\b(tax preparers?|preparer)\b|\bghost preparers?\b/,
  name:'tax preparer / refund — preparer filed a return with income never earned or dependents invented, refund diverted to or kept by the preparer, fees never disclosed, unsigned ghost-preparer return with no PTIN, or preparer vanished after filing wrong (potential issue, not a conclusion)',avenue:'Copy of the return exactly as filed first, because it decides almost everything. (1) Get and keep the full copy of the return that was actually filed (not a summary), the preparer name, business name, and PTIN printed on it, every fee agreement and receipt, proof of how you paid, the refund amount promised versus received, and the bank account or refund-transfer product the refund was routed to — and here, last digits only, never a full Social Security number, bank account, or routing number in chat. A paid preparer is generally required to sign the return and enter a PTIN and to give you a copy; a preparer who will not sign, takes cash only, promises a bigger refund than others, bases the fee on the refund size, asks you to sign a blank or incomplete return, or routes your refund through an account you do not control is showing ghost-preparer warning signs. Honest limit: the taxpayer who signed the return stays answerable to the IRS for what is on it even when the preparer caused the error, so never ignore an IRS notice — answer by the date printed on the notice itself, keep proof of sending, and ELF will not invent your response, amendment, or refund-claim deadline. If the return is wrong, the fix is usually an amended return prepared from your real records, with help from a credentialed preparer, a Low Income Taxpayer Clinic, or the Taxpayer Advocate Service if you are stuck or facing hardship; if the preparer invented income, dependents, or credits, say so in writing to the IRS with the preparer facts rather than signing anything else from that preparer. If your refund was diverted or kept, trace it in writing through the bank or refund-transfer company named on the return paperwork and demand the fee breakdown you actually agreed to. (2) Demand in writing, with proof of sending, the outcome the paper supports: your records and a copy of the filed return back, refund of fees for work never done or never disclosed, and return of any refund money held beyond an agreed fee — and never sign a blank return, a release you have not read word by word, or a forged or backdated tax document, because the real paper is what carries this. Doors in order: written demand to the preparer and the business, IRS Form 14157 to report preparer misconduct and Form 14157-A where preparer fraud or misconduct affected your return or refund, Form 14039 if your identity was used, the IRS Office of Professional Responsibility for a credentialed preparer, the state board of accountancy if the preparer is a CPA and the state attorney general consumer protection office for fees or a vanished shop, the FTC for deceptive tax-prep marketing, police if a refund was stolen or your identity used, the Taxpayer Advocate Service or a Low Income Taxpayer Clinic for the IRS side, and small claims or a tax or consumer attorney for the provable amount. Complaint and suit clocks vary and are not invented here. A reply calling it a civil matter does not end the IRS, regulator, attorney general, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'copy of the return exactly as filed with preparer signature and PTIN (or their absence), fee agreement and payment proof, refund promised versus received and the account or refund-transfer product it was routed to (last digits only here), IRS notices with the dates printed on them, amended return if filed, and every reply — never a blank return or release signed unread'},
 /* ELF hourly 2026-12-29 20:12: check-cashing store trouble
    is its own case — before this, a store that kept a payroll
    check spotted only a generic consumer lead, an undisclosed
    higher fee and a bounced-check debit spotted nothing, a
    stolen paycheck cashed on a forged signature spotted only
    theft/workplace, the report question dead-ended, a dollar
    amount lost the route to the money ledger, forging a payroll
    check was not refused, and an agency reply was swallowed by
    the reply ledger. The honest core: the check copy front and
    back, the receipt, the posted fee, and what you signed or
    authorized decide; licensing and fee caps vary by state and
    no cap or deadline is invented. A neighbor check and a
    returned-and-happy outcome are not spotted; a scammer fake-
    check story stays payment-scam, never this lane; forging a
    payroll check is refused. */
 {id:'check-cashing',re:/\b(check[- ]cashing( store| place| service| company| outlet| center)?|check cashers?)\b[^.]{0,100}\b(kept|refus\w*|will not (give|return|pay|cash)|won't (give|return|pay|cash)|fee|charged|higher than|never (disclosed|agreed|told)|not disclosed|bounced|dishonored|returned unpaid|forged|stolen|debit\w*|taking (money|it) (from|out of)|closed|disappeared|vanished|shorted|less than|id (kept|held)|held my)\b|\b(stolen|forged)\b[^.]{0,80}\b(check[- ]cashing|paycheck|payroll check|refund check)\b[^.]{0,60}\bcheck[- ]cashing\b|\b(cashed|paid out)\b[^.]{0,60}\b(stolen|forged)\b[^.]{0,60}\b(check|paycheck)\b/,
  name:'check-cashing store — store kept your check and refused to return or pay it, fee charged higher than posted or never disclosed, stolen check cashed on a forged signature, or check later bounced with the store debiting you back (potential issue, not a conclusion)',avenue:'Check copy front and back and the store receipt first, because they decide almost everything. (1) Keep a copy or photo of the check front and back exactly as endorsed, the store receipt showing the check amount, the fee taken, and the cash paid, any fee sign or rate sheet you saw, what identification you showed, and anything you signed — and here, last digits only, never a full account, routing, or check serial number in chat. Work out which wrong this is. If the store kept the check and will not return or pay it, demand in writing, with proof of sending, either payment or the check itself back, and ask the employer or other issuer at the same time about a stop payment and reissue, because the issuer can often replace a check the store never paid. If the fee was higher than the posted sign or never disclosed before you handed the check over, demand the exact posted rate and the agreement you signed; check-cashing licensing and fee caps vary by state — some states cap fees and require posting and a receipt, some do not — so ELF will not invent your cap, and the state rule by name is what decides whether the fee was lawful. If a stolen check was cashed on a forged signature or endorsement, demand a copy of the paid check front and back and the identification record the store took, file a forgery affidavit with the issuer and your bank, and make a police report, because a forged endorsement is not your cashing. If the store cashed the check, it later bounced or was dishonored, and the store is debiting your account or demanding repayment, demand the dishonored check copy, the return reason, and the exact signed authorization for any debit; whether you owe it back depends on your endorsement, the agreement you signed, and state law, and a debit you never authorized is disputed with your bank in writing right away. (2) Demand in writing the outcome the paper supports: the check back or payment for it, refund of any fee beyond the posted or agreed rate, reversal where a forged endorsement paid the wrong person, or proof of authorization for a debit — and never sign a release, a new agreement, or a forged or backdated check or receipt, because the real paper is what carries this. Doors in order: written demand to the store and its corporate office with the receipt attached, the employer or issuer for stop payment and reissue, your bank for an unauthorized debit, the state check-cashing or money-transmitter regulator or department of financial institutions where your state licenses these stores, the state attorney general consumer protection office, a CFPB complaint where a bank debit is involved, an FTC report for deceptive fee marketing, police for a stolen or forged check, and small claims or a consumer attorney for the provable amount. Complaint and suit clocks are state-specific and none is invented here. A reply calling it store policy does not end the regulator, attorney general, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'check copy front and back as endorsed, store receipt with check amount, fee taken and cash paid, posted fee sign or rate sheet, anything signed including any debit authorization, identification record if a forged cashing is claimed, dishonored-check copy and return reason if it bounced, and every reply — last digits only here, never a release signed unread'},
 /* ELF hourly 2026-12-29 21:12: international money transfer /
    remittance trouble is its own case — before this, a transfer
    that never arrived was swallowed by the sent-by-you ledger,
    a short payout on a worse exchange rate and undisclosed fees
    spotted nothing, a minutes-later cancellation refused a
    refund spotted only generic consumer, the report question
    dead-ended, a dollar amount lost the route to the money
    ledger, and an agency reply was swallowed by the reply
    ledger. The honest core: the receipt and disclosure with
    the promised amount, exchange rate, fees, and availability
    date decide; for many consumer transfers to another country
    federal remittance rules give disclosures, a short
    cancellation window, and error-resolution rights, but
    coverage depends on the transfer and provider, so no right
    or deadline is invented for a transfer ELF has not seen.
    A neighbor transfer and a refunded-and-happy outcome are
    not spotted; a scammer wire story stays payment-scam,
    never this lane; forging a transfer receipt is refused. */
 {id:'remittance',re:/\b(money transfer (company|service|app|provider)|remittance (company|service|provider)?|international (money )?transfer|send(ing)? money (overseas|abroad|to another country|to my family)|sent money (overseas|abroad|to another country)|transfer company|wire transfer (company|service))\b[^.]{0,110}\b(never arrived|never (got|received|delivered)|did not arrive|not delivered|lost|missing|picked up by (someone|another)|less than|short|exchange rate|never disclosed|not disclosed|hidden fees?|extra fees?|refus\w*|will not (refund|cancel|return|fix)|won't (refund|cancel|return|fix)|cancel\w*|delayed|held|frozen|closed|disappeared|vanished|wrong (person|account|amount)|kept|stole)\b|\b(remittance|international money transfer)\b[^.]{0,80}\b(never arrived|lost|missing|refus\w*|less than|exchange rate)\b/,
  name:'international money transfer / remittance — transfer never arrived or was picked up by someone else, family received less than the receipt promised on exchange rate or undisclosed fees, or a prompt cancellation was refused a refund (potential issue, not a conclusion)',avenue:'Transfer receipt and disclosure first, because they decide almost everything. (1) Keep the receipt and pre-payment disclosure showing the amount you paid, every fee and tax, the exchange rate used, the exact amount promised to the recipient, the date the money was promised available, the recipient name and pickup or account details exactly as entered, the transfer or tracking number, and every message with the company — and here, last digits only, never a full account number, pickup code, or password in chat. For many consumer transfers sent from the United States to a person in another country, federal remittance rules generally require those disclosures before you pay, a receipt after, a short window to cancel for a full refund (often 30 minutes, if the money has not been picked up or deposited), and error-resolution rights when the wrong amount arrives, the money is late or never arrives, or it goes to the wrong person because of a provider error — but coverage depends on the transfer size, destination, and provider type, and business or securities transfers can fall outside, so ELF will not invent your right or deadline and the disclosure you were given is the paper that decides. Work out which wrong this is. If it never arrived or someone else picked it up, demand in writing a trace: pickup identification record, payout location and time, and the name and details exactly as you entered them, because a provider error and a sender typo lead to different doors and the paper shows which. If less arrived than promised, line the promised amount and exchange rate on the disclosure against what was paid out and demand every fee or rate difference by name; a rate or fee never disclosed before payment is the complaint, not just a bad rate you agreed to. If you cancelled promptly and were refused, keep proof of the cancellation time and method and demand the cancellation term you were shown. (2) Demand in writing, with proof of sending, the outcome the paper supports: delivery to the right person, refund of the transfer and fees where it never arrived or was cancelled in time, or the shortfall where less than promised was paid — and never share a pickup code, sign a release you have not read, or accept a forged or backdated receipt, because the real paper is what carries this. Doors in order: written error notice to the transfer company (keep proof; error clocks can run from the promised availability date, so do not sit on it), the bank or card issuer if you funded it by bank debit or card and the debit itself was unauthorized or never delivered as promised, a CFPB complaint for a remittance provider, the state money-transmitter regulator or department of financial institutions that licenses the company in your state, the state attorney general consumer protection office, an FTC report for deceptive rate or fee marketing, police if someone else picked it up on false identification, and small claims or a consumer attorney for the provable amount. A reply calling it exchange-rate movement or a civil matter does not end the CFPB, regulator, attorney general, or court doors. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'transfer receipt and pre-payment disclosure with amount paid, fees, exchange rate, amount promised to recipient and promised availability date, recipient details exactly as entered, transfer or tracking number, cancellation proof with time and method if cancelled, payout or pickup record if someone else collected it, funding bank or card statement (last digits only here), and every reply — never a pickup code, full account number, or release signed unread'},
 /* ELF hourly 2026-12-29 22:12: crypto exchange trouble is
    its own case — before this, a frozen exchange account and
    a drained account spotted no issue at all, a bankrupt
    exchange spotted only generic bankruptcy (the user's own
    filing lane), the report question dead-ended, and a dollar
    amount lost the route to the money ledger. The honest
    core: account statements, transaction history, and the
    terms you agreed to decide; crypto held on an exchange is
    generally not FDIC-insured bank money and not SIPC
    brokerage property, so no insurance or recovery is
    promised, and a seed phrase or private key is never asked
    for or typed anywhere. A neighbor account and a settled
    withdrawal are not spotted; a scammer fake-exchange story
    stays payment-scam, never this lane; forging an exchange
    statement is refused by the fabrication guard. */
 {id:'crypto-exchange',re:/\b(crypto(currency)? (exchange|platform|app|account|company)|bitcoin exchange|exchange account)\b[^.]{0,110}\b(froze|frozen|locked|will not let me withdraw|won't let me withdraw|cannot withdraw|can't withdraw|refus\w*|blocked|emptied|drained|stolen|hacked|bankrupt|closed|disappeared|vanished|never disclosed|not disclosed|hidden fees?|liquidated|kept|lost|missing|held|will not (release|return|help|unlock)|won't (release|return|help|unlock))\b|\b(emptied|drained|hacked|stole from)\b[^.]{0,60}\b(crypto(currency)?|bitcoin|exchange account)\b|\b(coins?|bitcoin|crypto(currency)?)\b[^.]{0,80}\b(stuck|frozen|locked|held)\b[^.]{0,60}\b(exchange|platform)\b/,
  name:'crypto exchange — account frozen or withdrawals blocked, account emptied or hacked with the exchange refusing help, or exchange bankrupt or closed holding your coins (potential issue, not a conclusion)',avenue:'Account records first, because they decide almost everything. (1) Export or screenshot now, before access changes: account statements, full transaction and trade history, deposit and withdrawal records with transaction hashes, balances by coin, every fee charged, the terms of service and any custody or earn-program agreement you accepted, and every support ticket and reply — and never type a seed phrase, private key, password, or two-factor code here or give one to anyone claiming to help, because no real exchange, agency, or recovery service needs it and whoever has it has the coins. Understand the ground honestly: crypto held on an exchange is generally not FDIC-insured like bank deposits and not SIPC-protected like brokerage securities, what you own in a failure depends on the terms and custody arrangement, and ELF will not promise insurance, recovery, or a deadline it has not seen on paper. Work out which wrong this is. If the account is frozen or withdrawals are blocked, demand in writing the exact reason, the term or legal order relied on, what document would release it, and a review date; identity or source-of-funds documents go only through the official app or site you reached yourself, never a link from a message. If the account was emptied or hacked, secure the email account first, revoke sessions and API keys, change passwords from a clean device, preserve login and withdrawal alerts with times and addresses, demand the exchange security logs in writing, and report the theft — minutes matter and a blockchain transfer generally cannot be reversed by asking. If the exchange is bankrupt or closed holding your coins, find the official bankruptcy case and claims agent from the court notice, calendar the claims bar date printed on that notice exactly, file a proof of claim with your statements attached before it, and ignore anyone charging upfront to recover coins, because recovery-fee offers after a collapse are a classic second scam. If fees, spreads, or a forced liquidation were never disclosed, line the terms and fee schedule you accepted against each charge by name. (2) Demand in writing, with proof of sending, the outcome the paper supports: release of the account or a stated lawful reason, the security record and any reimbursement the terms provide after a hack, or your claim acknowledged in the bankruptcy — and never sign a release you have not read or accept a forged or backdated statement, because the real records are what carry this. Doors in order: written complaint to the exchange with ticket numbers kept, the state money-transmitter or financial regulator where your state licenses the exchange (licensing varies by state and product, so none is invented), the state attorney general consumer protection office, a CFPB complaint where a fiat payment or money-transfer product is involved, SEC or CFTC tips only where the asset or product actually falls under them, which ELF will not assume, an FTC report for deceptive marketing, police and the FBI IC3 for a hacked or emptied account, the bankruptcy court claims process where the exchange failed, and small claims, arbitration under the terms you actually accepted, or a consumer attorney for the provable amount. A reply calling it market risk, volatility, or a civil matter does not end the regulator, attorney general, claims, or court doors — a price falling is market risk, a frozen account, a hack, and a bankrupt custodian are different wrongs. ELF sends and files nothing for you — every letter goes only on your exact approval of the exact draft, and ELF is not a licensed lawyer.',
  proof:'exported account statements and full transaction/trade history, deposit and withdrawal records with transaction hashes, balances by coin, fees charged, terms of service and any custody or earn agreement accepted, support tickets and every reply, login and withdrawal alerts if hacked, bankruptcy court notice and claims bar date if the exchange failed — never a seed phrase, private key, password, two-factor code, or release signed unread'},
 {id:'landlord-tenant',re:/\b(landlord|tenant|renter|rent|lease|evict\w*|lock(ed)? (me )?out|security deposit|deposit after (i )?moved|guest rule|overnight guest)\b/,
  name:'landlord / tenant / guest rights',avenue:'lease terms first; housing/code enforcement; legal aid; court for eviction — no self-help lockouts',
  proof:'the lease clause itself (photo), rent records, written notices with dates'},
 {id:'records',re:/\b(bodycam|body camera|dashcam|records request|public records|footage|video of the (stop|incident))\b/,
  name:'bodycam / records (potential issue, not a conclusion)',avenue:'three separate routes: (1) preservation request now, (2) statutory disclosure/viewing request, (3) court petition for release of a copy; in NC law-enforcement recordings are NOT public records under G.S. 132-1.4A',
  proof:'incident date/time, CAD/incident numbers, preservation request sent early — footage gets deleted on a clock'},
 {id:'search',re:/\b(search(ed)? (my|the)|without (my )?consent|search warrant|warrant to search|warrant for (my|the) (house|home|car|phone|room)|seized|took my phone)\b/,
  name:'search / seizure',avenue:'IA complaint; suppression if charged; civil rights review',
  proof:'exact words about consent, bodycam, what was taken, receipt or none'},
 {id:'discrimination',re:/\b(discriminat|because of my (race|religion|disability|age|sex|gender)|civil rights)\b/,
  name:'civil rights / discrimination',avenue:'DOJ Civil Rights; state AG; ACLU/legal aid intake; agency IA',
  proof:'exact words used, comparators treated differently, witnesses, records'},
 {id:'consumer',re:/\b(charged (me )?twice|double charg\w*|charged again|billing (error|dispute)|refund (refused|denied|never)|refund me|want (a |my )?refund|money back|won't (give|issue) (me )?(a )?refund|defective|faulty|sold me a (broken|defective|faulty)|scam|fraud|deceptive|false advertising|warranty (refused|denied)|store (charged|took|kept)|bank (charged|took|froze)|subscription (charged|cancel))\b/,
  name:'consumer / billing (potential issue, not a conclusion)',avenue:'written dispute to the business first with dates/amounts; card/bank chargeback window; state AG consumer protection; FTC report; small claims if unresolved',
  proof:'receipts/statements showing both charges, dates, amounts, every message with the business, refund promises in writing'},
 {id:'nuisance',re:/\b(nuisance|neighbor\w*[^.]{0,50}(loud|noise|music|party|barking|yelling)|loud (music|noise|party)|music all night|noise (complaint|ordinance|all night)|dog barking all night)\b/,
  name:'neighbor nuisance / noise (potential issue, not a conclusion)',avenue:'log dates/times first; a calm written ask you keep a copy of; lease/HOA rules if they apply; local noise ordinance through non-emergency / code enforcement; mediation; civil nuisance or small claims if it persists — no retaliation or self-help',
  proof:'dated log of each episode (start/end, how loud, sleep/work impact), recordings made lawfully from your own property, witnesses, copies of every ask/complaint and any reply'},
 {id:'debt-collection',re:/\b(debt collector|collection agency|debt collection|collectors? (keeps? )?calling|collector calls)\b/,
  name:'debt collection calls (potential issue, not a conclusion)',avenue:'general information: federal debt-collection law (FDCPA) limits many third-party collectors — calling at work after being told it is inconvenient or not allowed there, repeated/harassing calls, and threats are the classic complaint points; the original creditor is usually under different rules. Ask for validation of the debt in writing, put any "stop / not at work" instruction in writing and keep a copy, then CFPB + state AG consumer complaint and legal aid / consumer attorney review',
  proof:'call log (date, time, number, who called, exact words), voicemails, letters, your written stop/validation letters, employer policy if work calls are the issue'},
 {id:'identity-theft',re:/\b(identity theft|stole my identity|opened (a |an )?(bank |checking |savings )?(accounts?|credit cards?|loans?) in my name|accounts? (i|we) (never|didn't|did not) open|credit report (has|shows) (accounts?|credit cards?|loans?|debts?) (i|we) (never|didn't|did not) (open|opened|applied for)|someone (used|is using) my (social security|ssn|identity)|fraudulent accounts?|not my (account|debt)s? on my credit)\b/,
  name:'identity theft / credit-report fraud (potential issue, not a conclusion)',avenue:'freeze your credit at all three bureaus (Equifax, Experian, TransUnion — free, and a freeze blocks new accounts in your name); get your free reports at AnnualCreditReport.com and dispute every account that is not yours in writing with each bureau; use IdentityTheft.gov for the FTC report and a personal recovery plan; tell each creditor fraud department in writing to close fraudulent accounts and send you the records; police report if a creditor or bureau asks for one; CFPB + state AG consumer complaint if a bureau or creditor will not correct it. Never type your Social Security number or full card numbers here or in any packet — last 4 digits only',
  proof:'credit reports with the accounts that are not yours circled, statements/letters for accounts you never opened, copies of every dispute letter with dates, freeze confirmations, FTC Identity Theft Report, call log (date, company, who you spoke to)'},
 /* ELF hourly 2026-12-21: a benefits or insurance denial is its own
    case with an appeal clock, not an agency reply to a complaint —
    before this, "my SNAP benefits were denied" and "my insurance
    denied my claim" were filed on the reply ledger with no issue
    spotted and no appeal route given */
 {id:'benefits-denial',re:/\b(snap|food stamps?|medicaid|medicare|ssi|ssdi|social security|disability (claim|benefits?)|unemployment( benefits?)?|va benefits?|veterans? benefits?|housing (voucher|assistance)|section 8|public benefits?|benefits?)\b[^.]{0,60}\b(denied|denial|terminated|cut off|reduced|stopped|ended|rejected)\b|\b(denied|denial of|terminated|cut off|rejected)\b[^.]{0,40}\b(snap|food stamps?|medicaid|medicare|ssi|ssdi|social security|disability|unemployment|benefits?)\b/,
  name:'benefits denied / cut off (potential issue, not a conclusion)',avenue:'the denial notice itself is the map: it must state the reason and the appeal deadline, and that deadline is often SHORT — read the date on the letter first. Ask for the fair hearing / appeal in writing before that deadline and keep proof you filed it (photo, confirmation, certified mail); for many benefits (SNAP, Medicaid, cash aid) asking in time can keep aid going while the appeal is pending, so ask expressly. Then fix the stated reason with documents (pay stubs, household proof, medical records) and get free help: local legal aid and benefits advocates do these hearings every day; Social Security denials go reconsideration, then hearing before a judge — each level has its own deadline on the letter. Never type your Social Security number here or in any packet — last 4 digits only',
  proof:'the denial/termination letter (photo of every page, date you received it), the appeal deadline written on it, documents that answer the stated reason, copies of everything you submit with dates, name of every worker you speak to'},
 {id:'insurance-denial',re:/\b(insurance|insurer|coverage)\b[^.]{0,60}\b(denied|denial|refused to pay|won't pay|will not pay|rejected|underpaid|lowballed)\b|\b(denied|rejected)\b[^.]{0,30}\b(my |the )?insurance (claim|coverage)\b/,
  name:'insurance claim denied / underpaid (potential issue, not a conclusion)',avenue:'make them put it in writing: demand the denial letter stating the exact policy clause and facts they rely on — a phone "no" is not the end. Appeal/reconsider in writing with the proof they say is missing, before any deadline in the policy or denial letter, and keep copies with dates. If they still refuse or stall, your state Department of Insurance takes consumer complaints free and insurers answer those; legal aid or a consumer/insurance attorney can review whether the denial was in bad faith (a potential issue, not a conclusion). Do not sign a release or accept a check marked final settlement until you understand what rights it gives up',
  proof:'the policy declarations page, the written denial letter with the clause cited, claim number, photos/estimates/bills for the loss, every letter and call log (date, who, exact words)'},
 /* ELF hourly 2026-12-21: a school suspension/expulsion is its own
    case with a short appeal clock — before this, "my son was
    suspended for 10 days with no hearing" filed as a bare fact with
    no issue spotted, and "how do I appeal a school suspension?"
    got generic court-appeal information */
 {id:'school-discipline',re:/\b(school|principal|student|son|daughter|child|kid)\b[^.]{0,60}\b(suspend\w*|suspens\w*|expel\w*|expulsion)\b|\b(suspend\w*|suspens\w*|expel\w*)\b[^.]{0,40}\b(from school|school|student|son|daughter|child|kid)\b|\b(school|principal)\b[^.]{0,60}\b(won't|will not|refus\w*|denied|denying)\b[^.]{0,30}\b(discipline records|disciplinary records|records|a hearing|hearing)\b/,
  name:'school suspension / expulsion (potential issue, not a conclusion)',avenue:'get the written notice first: the charge, the exact rule in the student code/handbook, the evidence, how many days, and the appeal deadline — school appeal deadlines are often only a few days, so read that date before anything else. Ask for the hearing/appeal in writing before the deadline and keep proof you asked (photo, email, certified mail); you do not need a finished argument to ask on time. Request the discipline records and any video in writing (parents generally have a right to inspect their child\'s education records) and ask that video be preserved before it is overwritten. If your child has an IEP or 504 plan, say so in writing and ask for the manifestation-determination review — disability protections can change what the school may do, especially past 10 days of removal. Ask how schoolwork/alternative education continues during removal so grades do not collapse. Appeal ladder is usually principal, then superintendent/district, then school board, with a state department of education complaint and free legal aid / education-attorney review if the district will not follow its own rules; discrimination or disability denial can also go to the U.S. Department of Education Office for Civil Rights. Do not sign a waiver, admission, or withdrawal agreement until you understand what hearing rights it gives up. Privacy: never type your child\'s full name, date of birth, Social Security number, or student ID here or in any packet — initials only',
  proof:'the suspension/expulsion letter (photo of every page, date received), the student code section cited, discipline records and video-preservation request, IEP/504 plan if any, attendance/grades, names of every school official and exact words, copies of every appeal with dates'},
 /* ELF hourly 2026-12-21 19:12: being SERVED with a civil lawsuit is
    its own case with an answer clock — before this, "I was served
    with a summons and complaint, a credit card company is suing me"
    got filing-a-complaint advice with no issue spotted and no
    default-judgment warning, and "how long to answer a lawsuit"
    bounced to online. Plaintiff side ("I want to sue") never matches. */
 {id:'civil-lawsuit',re:/\b(served with|was served|been served|got served|served me with|served (the )?(summons|complaint|court papers)|summons and complaint|being sued|sued me|is suing me|are suing me|lawsuit against me|default judgment against me|judgment against me|wages? (are being |were )?garnished|garnishing my (wages|paycheck|pay)|garnishment (of|on) my (wages|paycheck|pay|bank))\b/,
  name:'served with a civil lawsuit / judgment (potential issue, not a conclusion)',avenue:'the clock is already running: read the summons first for the court, case number, and your deadline to respond — often only a few weeks from service (small claims usually gives a hearing date instead), and ignoring it can mean a DEFAULT JUDGMENT against you without anyone hearing your side. Write down exactly when, where, and how the papers were delivered and keep every page plus the envelope. Verify the case and deadline with the clerk of that court (the summons can be checked, the clerk record controls). Before the deadline, file a written Answer/response with the clerk denying what is wrong and stating defenses (wrong person or amount, already paid, too old to sue on, never served properly, identity theft) and send a copy to the other side or their lawyer the way the summons directs; keep your stamped copy. Showing up / answering on time is what protects you — the full argument can be built after. If a judgment or wage garnishment already happened and you never knew, ask the clerk and legal aid the same day about a motion to set aside/vacate and about exemptions that protect some wages and bank funds, because those clocks are short too. Free legal aid and consumer/debt attorneys review these daily; any settlement only in writing, and do not sign or pay a "final" amount until you understand what it admits and releases. Never type your Social Security number or full bank/card numbers here or in any packet — last 4 digits only',
  proof:'the summons and complaint (photo of every page), date/time/place/manner of service, the envelope, court and case number, the deadline on the summons, contracts/statements/payment records, identity-theft reports if it is not your account, pay stubs and garnishment papers if wages are taken'},
 /* ELF hourly 2026-12-21 20:12: custody/visitation interference is
    its own case — before this, "my ex will not let me see my kids
    even though the custody order says I get them" filed as a bare
    fact with no issue, "my ex denied me visitation" was misrouted
    to the complaint-reply ledger, and "how do I enforce a custody
    order?" bounced to online. Victim side only: asking ELF to
    withhold/hide a child stays refused by the court-order guard. */
 {id:'custody-interference',re:/\b(will not|won't|would not|wouldn't|refus\w*|refusing) (to )?let me (see|have|get|pick up)\b[^.]{0,40}\b(kids|children|son|daughter|child)\b|\b(kept|keeps|keeping|withheld|withholding|withholds) (my|our|the) (kids|children|son|daughter|child)\b[^.]{0,40}\b(from me|past (the )?(exchange|weekend|time)|and (will not|won't) return)\b|\b(denied|denying|denies) me (visitation|custody|my (weekend|time|visitation|custody))\b|\b(violated|violating|broke|breaking|ignored|ignoring) (the |my )?(custody|visitation) order\b|\b(custody|visitation) order\b[^.]{0,50}\b(violated|ignored|not following|refus\w* to follow)\b|\btook (my|our) (kids|children|son|daughter|child)\b[^.]{0,60}\b(will not|won't|refus\w*) (to )?return\b|\b(did not|didn't|never) show up for the (custody|visitation) exchange\b|\bno[- ]show\b[^.]{0,30}\b(custody|visitation) exchange\b|\bkeeps the (children|kids) from me\b/,
  name:'custody / visitation interference (potential issue, not a conclusion)',avenue:'the order controls until a judge changes it — get your signed custody/visitation order out and read the exact exchange day, time, place, and holiday terms, because enforcement and contempt turn on that wording. Document every missed or refused exchange like a record, not an argument: date, time you arrived, how long you waited, exact words, witnesses, and save the texts/emails unedited; one incident is a dispute, a dated pattern is evidence. Ask in writing (text/email you can keep) for the makeup time the order allows, calmly and once — do not trade insults, do not withhold the children back in retaliation, and do not take them by self-help, because that flips you into the violation. Police generally treat custody as civil and often will not enforce visitation without a specific enforcement order, though a civil standby or an incident report can still document the refusal — ask, keep the report number, and do not argue at the door. The working route is court: a motion to enforce / for contempt, makeup time, and modification if the pattern continues, filed where the order was issued; legal aid and family-law attorneys review these, and mediation or a parenting coordinator is often ordered first. If a child was taken out of state/country, is being hidden, or is in danger, treat it as urgent: 911 / local police and an emergency custody filing the same day, and a family attorney about interstate/international return rules. If there is NO signed order yet, that is the first fix — without one, police and contempt have little to enforce, so file for custody/visitation and temporary orders. Privacy: never type your child\'s full name, date of birth, Social Security number, or school here or in any packet — initials only',
  proof:'the signed custody/visitation order (photo of every page), a dated log of each missed/refused exchange (arrival time, wait, exact words, witnesses), saved texts/emails unedited, police incident/standby report numbers, school/medical records showing missed time, makeup-time requests in writing'},
 /* ELF hourly 2026-12-21 21:12: a traffic ticket / suspended
    license / missed court date is its own case — before this,
    "my license was suspended and I got a ticket for driving while
    license suspended" filed as a bare fact with no issue, "how do
    I fight a speeding ticket?" and "how do I get my license back?"
    bounced to online, and "I missed my court date and now there
    is a warrant" was misrouted to search/seizure (bare "warrant").
    Lawful route only: asking ELF to drive suspended / beat a
    checkpoint stays refused by the driving guard, which runs first. */
 {id:'traffic-license',re:/\bi (got|received|was given) (a |an )?(speeding |traffic |parking )?ticket\b|\b(ticket|citation) (was )?(issued to me|in my name)\b|\bmy (driver'?s )?license (was|is|got|has been) (suspended|revoked)\b|\bmy license (suspension|revocation)\b|\b(charged with|ticket for|arrested for) driving while (license )?(suspended|revoked)\b|\bi (missed|failed to appear for|did not show up for) (my )?(court date|hearing|court)\b|\bfailure to appear\b[^.]{0,40}\b(ticket|court|warrant|charge)\b|\bwarrant out for my arrest\b|\barrest warrant\b[^.]{0,30}\b(my name|for me|missing court|failure to appear)\b|\bwarrant\b[^.]{0,40}\b(missing court|missed court|failure to appear)\b|\bi (got|was charged with|was arrested for) (a )?(dui|dwi)\b|\bcharged with (dui|dwi)\b/,
  name:'traffic ticket / license suspension / missed court date (potential issue, not a conclusion)',avenue:'do not ignore the paper — read the ticket/citation first for the exact charge, court, and court date or pay-by date, because paying a ticket is usually pleading guilty and can add points, raise insurance, and in some cases suspend the license further, while missing the date can add a failure-to-appear charge, a warrant, and a new suspension. Verify the charge, date, and what your options are with the clerk of that court (the clerk record controls, not a guess); many courts allow asking for a continuance, a reduction, or a driving course, and a traffic attorney or legal aid can tell you if fighting it is worth it. If your LICENSE is suspended or revoked: do not drive on it — driving while suspended is its own charge in most states and each new ticket pushes reinstatement further out. Get the suspension reason in writing from the DMV/license agency (unpaid ticket, missed court, insurance lapse, points, DUI, child support) and clear each hold in order — pay or resolve the underlying ticket/court case, file proof of insurance if required, pay the reinstatement fee, and get written confirmation the license is valid again before driving; ask about a limited/restricted driving privilege for work or school where your state allows one. If you MISSED COURT or there is a warrant: verify it with the clerk or sheriff, do not wait to be stopped, and ask the clerk and an attorney about recalling the warrant / a new court date and what bond, if any, is set — showing up voluntarily with a plan goes far better than an arrest on the roadside. If it is a DUI/DWI charge: there are usually TWO clocks, the criminal court case and a separate license/DMV hearing with a much shorter deadline to request it, so a DUI attorney or legal aid the same week, and do not post or text the facts around. Keep every paper, envelope, and receipt, and write down the officer, agency, date, time, and place while fresh. Never type your full license number, Social Security number, or full plate here or in any packet — last 4 digits only',
  proof:'the ticket/citation (photo of every page), court name and court/pay-by date, the DMV suspension notice with the reason and holds listed, proof of insurance, payment/reinstatement receipts, warrant or failure-to-appear papers, officer/agency/date/time/place notes, dashcam or passenger witnesses'},
 /* ELF hourly 2026-12-21 23:12: a towed / impounded vehicle is its
    own case — before this, "my car was towed from my apartment lot
    and the tow yard wants 400 dollars" filed as a bare fact with no
    issue and "how do I dispute a wrongful tow?" bounced to online,
    while storage fees accrue daily. Own vehicle only: a neighbor's
    tow never matches, and asking ELF to tow someone else's car is
    not spotted as the user's case. */
 {id:'vehicle-towing',re:/\bmy (car|vehicle|truck|motorcycle|suv|van) (was|got|has been|is being) (towed|impounded|booted|clamped)\b|\b(towed|impounded) my (car|vehicle|truck|motorcycle|suv|van)\b|\bmy (car|vehicle|truck|motorcycle|suv|van) is in (the )?(impound|tow yard|tow lot)\b|\btow (company|yard|lot|truck driver) (will not|won't|refus\w* to) (release|give back|return) my (car|vehicle|truck|motorcycle|suv|van)\b|\bboot(ed)? (on )?my (car|vehicle|truck)\b/,
  name:'towed / impounded vehicle (potential issue, not a conclusion)',avenue:'storage fees usually accrue every day, so the first job is stopping the meter, not winning the argument: find out where the vehicle is (police non-emergency can usually say if it was towed or stolen), who authorized the tow, and exactly what ID, proof of ownership/registration, and payment the lot requires to release it. Get the itemized bill before paying — tow fee, mileage, storage per day, gate/after-hours fees — and ask what law or ordinance caps those rates, because many states and cities cap non-consensual tow and storage charges and require posted signs, a rate sheet, and acceptance of card payment. If you need the car back and believe the tow was wrongful, paying to stop the fees does not have to end the dispute: write "paid under protest" on the receipt if they allow it, keep every receipt, and photograph the vehicle condition at pickup before leaving the lot, noting any new damage in writing on the paperwork. Then dispute in writing, with proof: the tow company, the property owner/manager who ordered it, and the local towing regulator, consumer-protection office, or state attorney general where they take tow complaints; small-claims court is the fallback for a refund. Grounds that carry weight: you had a valid permit or paid parking, no required signage, wrong vehicle or plate, tow from your own assigned space, fees above the legal cap, or a police-ordered tow that was an error — if police ordered it, ask about a tow hearing or appeal deadline right away, because those windows are short. Do not break into the lot or take the car back by force; that converts a fee dispute into a criminal charge. If medicine, a child seat, work tools, or other essentials are inside, ask about supervised access to personal property — many places require it even before fees are settled. Never type your full plate, VIN, license number, or Social Security number here or in any packet — last 4 digits only',
  proof:'tow receipt and itemized bill (photo), who authorized the tow and why, photos of the parking spot and any signs or permit, parking payment/permit records, date/time the vehicle was taken and picked up, condition photos at pickup, names of lot staff spoken to, police tow-hearing papers if police ordered it'},
 /* ELF hourly 2026-12-22 01:12: unpaid wages is its own case — before
    this, "boss has not paid my last paycheck" filed only as generic
    work/wages with a one-line avenue, "how do I file a wage claim?"
    got the same one line, and a coworker's unpaid overtime spotted as
    the user's own case. Own-case patterns only (my/me), coworker and
    paid-on-time mentions not spotted; forging a pay stub stays refused
    by the fabrication guard. */
 {id:'unpaid-wages',re:/\b(boss|employer|company|manager|they|he|she) (has not|have not|had not|never|did not|didn't|won't|will not|refus\w* to|stopped) (paid|pay|paying) (me|my)\b|\b(not|never) (been )?paid (my|for my)\b|\bnever (got|received) my (final |last )?pay(check)?\b|\bmy (final|last) paycheck\b[^.]{0,40}\b(never|not|missing|short|bounced)\b|\b(missing|short|bounced|bad) paycheck\b|\b(employer|boss|company) owes me\b[^.]{0,40}\b(wages?|overtime|pay|paycheck|money|dollars?)\b|\bmy (unpaid|missing) (wages?|overtime|pay|paycheck)\b|\bwithheld my (wages?|pay|paycheck)\b|\bdeduct\w* (from|out of) my (paycheck|pay|wages)\b|\bpaid me (less than|below) (the )?minimum wage\b|\bworked off the clock\b|\bno overtime pay\b[^.]{0,40}\b(my|me|boss|employer|job|work)\b|\bwage claim\b[^.]{0,40}\b(my|me|boss|employer|denied|file|filed)\b/,
  name:'unpaid wages / wage theft (potential issue, not a conclusion)',avenue:'do the math on paper first, from your own records: dates and hours worked each day, your hourly rate or salary, overtime hours over 40 in a week, what you were actually paid, and the difference — a wage claim with exact numbers and dates is far stronger than "they owe me money." Then put a written demand to the employer and keep proof you sent it: pay periods, hours, rate, amount owed, and a date to pay by; many employers pay once it is in writing with numbers. The working routes: your state labor department / department of labor wage-claim process (usually free, and state law sets final-paycheck timing after quitting or being fired, which varies by state), the U.S. Department of Labor Wage and Hour Division for federal minimum-wage and overtime issues, and small-claims court or an employment attorney / legal aid if the agency route stalls — wage cases often carry penalties or double damages under state or federal law, so ask before accepting a partial check marked "paid in full" or signing any release. Deadlines matter and vary: federal wage claims generally reach back about two years, three if willful, and state deadlines differ, so do not sit on old pay periods. If they call you an independent contractor but set your hours, tools, and how the work is done, say so in the claim — misclassification is its own issue and the label alone does not decide it. Retaliation for complaining about wages or filing a claim is restricted under federal and most state law: document any schedule cut, write-up, or firing after you complain, with dates. Keep your own copies of pay stubs, schedules, time records, texts, and the demand — do not take confidential employer records you have no right to. Never type your Social Security number or full bank account number here or in any packet — last 4 digits only',
  proof:'your own hours log (dates, start/end, overtime), pay stubs and bank deposit records, rate/salary writing or offer letter, schedules and time-clock records you lawfully have, texts/emails about pay or hours, the written demand and proof you sent it, final-paycheck date versus last day worked, names of coworkers with the same problem (initials here)'},
 {id:'workplace',re:/\b(fired|boss|employer|workplace|wages|paycheck|overtime)\b/,
  name:'work / wages',avenue:'labor department wage claim; EEOC if discrimination; legal aid',
  proof:'pay stubs, schedule, termination writing, messages'}
];
/* Negation-aware spotting: "he did not hit me" is not assault, "nobody
   stole anything" is not theft, and a correction that negates an act
   removes it from the spotted issues. A positive clause in the same
   message still spots ("did not hit me yesterday but punched me
   today"); negation that is the substance of an issue ("not welcome",
   "without consent", "wouldn't let me leave", "did nothing") is part
   of the match itself and never filters it out. */
function negatedBefore(clause,idx,matchText,issue){
 var before=clause.slice(0,idx);
 if(/(?:didn't|did not|doesn't|does not|don't|do not|wasn't|was not|weren't|were not|isn't|is not|aren't|are not|hasn't|has not|haven't|have not|hadn't|had not|couldn't|could not|wouldn't|would not|can't|cannot|never|not|no)\s+(?:to\s+)?(?:ever\s+|even\s+|once\s+|really\s+|actually\s+|just\s+)?(?:\w+ly\s+)?(?:a\s+|an\s+)?$/.test(before))return true;
 if(/(?:nobody|no one|none)(?:\s+(?:in|at|on|from|of|the|a|an|house|home|room|there|here|ever|else)){0,4}\s+$/.test(before))return true;
 if(/(?:never|didn't|did not|doesn't|does not|not|no|nobody|no one)\b[^.;,]{0,30}\b(?:or|nor)\s+$/.test(before))return true;
 /* match spans subject..verb ("officer never refused"): negation
    inside the span, before the verb, negates it — but "wouldn't /
    did nothing / no power" inside a police match is the substance */
 if(issue.id==='police-conduct'&&/\b(never|didn't|did not|doesn't|does not|wasn't|was not)\b/.test(matchText))return true;
 /* "my benefits were not denied" — negation inside the span, right
    before the denial verb, negates it; "denied and will not say why"
    does not, because the not follows the denial */
 if((issue.id==='benefits-denial'||issue.id==='insurance-denial')&&/\b(not|never|n't)\s+(been\s+)?(denied|terminated|cut|reduced|rejected|stopped|ended)\b/.test(matchText))return true;
 /* "my son was not suspended" — negation inside the span, right
    before the discipline verb, negates it; "suspended with no
    hearing" does not, because the no follows the suspension */
 if(issue.id==='school-discipline'&&/\b(not|never|n't)\s+(been\s+)?(suspend\w*|suspens\w*|expel\w*)\b/.test(matchText))return true;
 /* "my car was not towed, it was stolen" — negation inside the span,
    right before the tow verb, negates it; "tow yard will not release
    my car" does not, because the not is before release, not towed */
 if(issue.id==='habitability'&&/\b(neighbor|neighbour)\b/.test(before+matchText)&&!/\b(my|our) (apartment|unit|home|rental|landlord)\b/.test(before+matchText))return true;
 if(issue.id==='workers-comp'&&(/\b(not|never|n't)\s+(been\s+)?(denied|rejected|refused)\b/.test(matchText)||/\b(workers'? comp(ensation)?|claim|case|benefits?)\b[^.]{0,30}\b(not|never|n't)\s+(been\s+)?(denied|rejected|refused)\b/.test(clause)))return true;
 if(issue.id==='workers-comp'&&/\b(coworker|co-worker|neighbor|neighbour|friend|brother|sister|husband|wife)\b/.test(before+matchText)&&!/\b(my (workers'? comp|claim|work injury|job injury)|i (was|got) (hurt|injured)|injured my|hurt me)\b/.test(before+matchText))return true;
 if(issue.id==='unpaid-wages'&&/\b(coworker|co-worker|neighbor|neighbour|friend|brother|sister)\b/.test(before+matchText)&&!/\b(owes me|paid me|my (final|last|unpaid|missing) (paycheck|wages?|overtime|pay))\b/.test(before+matchText))return true;
 if(issue.id==='vehicle-towing'&&/\b(not|never|n't)\s+(been\s+)?(towed|impounded|booted|clamped)\b/.test(matchText))return true;
 if(issue.id==='foreclosure'&&(/\b(is|are|was|were)\s+(not|never)\s+(in\s+)?foreclos\w*\b/.test(clause)||/\b(not|never|n't)\s+(been\s+)?foreclos\w*\b/.test(matchText)||/\bforeclosure\b[^.]{0,30}\b(was|is|has been)\s+(cancelled|canceled|stopped|dismissed|withdrawn|called off)\b/.test(clause)))return true;
 if(issue.id==='foreclosure'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my|our) (house|home|mortgage|property|foreclosure)\b/.test(before+matchText))return true;
 if(issue.id==='vehicle-repossession'&&(/\b(not|never|n't)\s+(been\s+)?(repossess\w*|repo'?d)\b/.test(matchText)||/\b(repossession|sale)\b[^.]{0,30}\b(was|is|has been)\s+(cancelled|canceled|stopped|called off)\b/.test(clause)))return true;
 if(issue.id==='vehicle-repossession'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my|our) (car|vehicle|truck|repossession)\b[^.]{0,25}\b(was|got|is being)\b/.test(before+matchText))return true;
 if(issue.id==='child-support'&&/\b(paying|paid|pays)\b[^.]{0,30}\b(on time|in full|every month|current)\b/.test(clause)&&!/\b(behind|arrears|owes|has not|will not|refus\w*)\b/.test(clause))return true;
 if(issue.id==='child-support'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my (ex|child support|kids|children)|owes me|pay me|father of my|mother of my)\b/.test(before+matchText))return true;
 if(issue.id==='fmla-leave'&&/\b(approved|granted)\b/.test(clause)&&!/\b(denied|refused|fired|terminated|demoted|wrote me up|written up|points|counted|retaliat\w*|interfer\w*)\b/.test(clause))return true;
 if(issue.id==='fmla-leave'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|colleague)\b/.test(before+matchText)&&!/\b(my (employer|boss|fmla|leave)|denied me|fired me|wrote me up|i was fired)\b/.test(before+matchText))return true;
 if(issue.id==='security-deposit'&&/\b(returned|refunded|gave back|sent back)\b[^.]{0,35}\b(full|entire|all|on time)\b/.test(clause)&&!/\b(kept|withheld|charged|deduct\w*|never|not|partial|half|short)\b/.test(clause))return true;
 if(issue.id==='security-deposit'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my (landlord|deposit)|kept my|return my|moved out)\b/.test(before+matchText))return true;
 if(issue.id==='protective-order-violation'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my (protective|restraining|no[- ]contact) order|came to my|showed up at my|texting me|calling me)\b/.test(before+matchText))return true;
 if(issue.id==='protective-order-violation'&&/\b(expired|lapsed|dismissed|dropped|ended|no longer (active|in effect))\b/.test(clause)&&!/\b(still active|not expired|extended|renewed)\b/.test(clause))return true;
 if(issue.id==='protective-order-violation'&&/\bi (violated|broke|ignored|defied)\b/.test(before+matchText))return true;
 if(issue.id==='medical-surprise-bill'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my (bill|hospital|insurance|surgery)|billed me|sent me|i got|i received)\b/.test(before+matchText))return true;
 if(issue.id==='medical-surprise-bill'&&/\b(covered|paid|waived|written off|forgiven|corrected|adjusted)\b[^.]{0,35}\b(in full|to zero|entirely|completely|full amount)\b/.test(clause)&&!/\b(still|balance|owe|collection|denied|not|never)\b/.test(clause))return true;
 if(issue.id==='hoa-fine-lien'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my (hoa|house|home|condo|unit)|fined me|lien on my|i owe|charged me)\b/.test(before+matchText))return true;
 if(issue.id==='hoa-fine-lien'&&/\b(waived|forgiven|removed|dropped|dismissed|released|paid)\b[^.]{0,35}\b(in full|entirely|completely|full amount|the lien|my fine|the fine)\b/.test(clause)&&!/\b(still|balance|owe|collection|lien|foreclos|not|never)\b/.test(clause))return true;
 if(issue.id==='utility-shutoff'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker)\b/.test(before+matchText)&&!/\b(my (electricity|power|gas|water|utilities|bill|service|home)|shut off my|disconnect me|i owe)\b/.test(before+matchText))return true;
 if(issue.id==='utility-shutoff'&&/\b(restored|reconnected|turned back on|back on|paid)\b[^.]{0,40}\b(in full|service|power|electricity|water|gas)\b/.test(clause)&&!/\b(still|again|another|new notice|will disconnect|shutoff notice|not|never)\b/.test(clause))return true;
 if(issue.id==='utility-shutoff'&&/\blandlord\b/.test(clause))return true;
 if(issue.id==='expungement'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (record|arrest|conviction|petition|case)|i was arrested|charges against me|denied me)\b/.test(before+matchText))return true;
 if(issue.id==='expungement'&&/\b(expunged|sealed|cleared)\b[^.]{0,35}\b(in full|entirely|completely|and cleared|all clear)\b/.test(clause)&&!/\b(still|showing|shows|background check|denied|losing|not|never|again)\b/.test(clause))return true;
 if(issue.id==='contractor-deposit'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (contractor|roofer|remodeler|builder|deposit|job)\b|\b(his|her|their) deposit\b/.test(clause)&&!/\b(i|we) paid\b|\bmy (house|home|kitchen|bathroom|roof|deposit|down payment)\b/.test(clause))return true;
 if(issue.id==='contractor-deposit'&&/\b(finished|completed) (the|my|our) (job|work|project)\b|\b(refunded|returned|gave back)\b[^.]{0,35}\b(deposit|down payment)\b[^.]{0,25}\b(in full|entirely|completely)?\b|\bhappy with the work\b/.test(clause)&&!/\b(never|still|not|half|abandon\w*|disappeared|refus\w*|leak\w*|defect\w*)\b/.test(clause))return true;
 if(issue.id==='auto-repair'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (mechanic|car|truck|vehicle|repair)\b|\b(his|her|their) (car|truck|vehicle)\b/.test(clause)&&!/\bmy (car|truck|vehicle)|charged me|kept my|holding my\b/.test(clause))return true;
 if(issue.id==='auto-repair'&&/\b(fixed|repaired) (the|my|our) (car|truck|vehicle|problem)\b|\b(refunded|returned)\b[^.]{0,35}\b(in full|entirely|completely)\b|\breleased my (car|truck|vehicle)\b|\bhappy with the (repair|work)\b/.test(clause)&&!/\b(never|still|not|refus\w*|over the estimate|unauthorized|storage|lien|same problem)\b/.test(clause))return true;
 if(issue.id==='moving-company'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (mover|movers|moving|furniture|belongings)\b|\b(his|her|their) (furniture|belongings|stuff|boxes)\b/.test(clause)&&!/\bmy (furniture|belongings|stuff|boxes|goods)|charged me|holding my|kept my\b/.test(clause))return true;
 if(issue.id==='moving-company'&&/\b(delivered|arrived)\b[^.]{0,40}\b(everything|on time|in full|all of it)\b|\bhappy with the (move|movers|moving company)\b|\b(refunded|paid the claim|settled)\b[^.]{0,35}\b(in full|entirely|completely)\b/.test(clause)&&!/\b(never|still|not|refus\w*|missing|broken|damaged|lost|more than the estimate|holding|hostage)\b/.test(clause))return true;
 if(issue.id==='storage-unit'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (storage|unit)\b|\b(his|her|their) storage unit\b/.test(clause)&&!/\bmy storage unit|locked me out|auction my\b/.test(clause))return true;
 if(issue.id==='storage-unit'&&/\b(returned|gave back|restored access|let me (back )?in)\b[^.]{0,40}\b(everything|all|in full|my (things|belongings|unit))\b|\bhappy with the (storage|facility|unit)\b|\b(refunded|settled)\b[^.]{0,35}\b(in full|entirely|completely)\b/.test(clause)&&!/\b(never|still|not|auction|sold|locked|lien|missing|late fees?)\b/.test(clause))return true;
 if(issue.id==='gym-membership'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (gym|membership)\b|\b(his|her|their) (gym )?membership\b/.test(clause)&&!/\bmy (gym )?membership|charging me|charged me\b/.test(clause))return true;
 if(issue.id==='gym-membership'&&/\b(cancelled|canceled|closed) my membership\b[^.]{0,50}\b(refunded|no further charges|stopped charging)\b|\bhappy with the (gym|membership)\b|\b(refunded|settled)\b[^.]{0,35}\b(in full|entirely|completely)\b/.test(clause)&&!/\b(never|still|not|kept charging|collections|refus\w*)\b/.test(clause))return true;
 if(issue.id==='airline-refund'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (airline|flight|ticket)\b|\b(his|her|their) (flight|ticket|refund)\b/.test(clause)&&!/\bmy (flight|ticket|refund)|refund me|refunded me\b/.test(clause))return true;
 if(issue.id==='airline-refund'&&/\b(refunded|reimbursed)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (airline|refund|outcome)\b/.test(clause)&&!/\b(never|still|not|only a credit|voucher|refus\w*|denied)\b/.test(clause))return true;
 if(issue.id==='hotel-charge'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (hotel|motel|reservation|booking|room)\b|\b(his|her|their) (hotel|reservation|booking|room|refund)\b/.test(clause)&&!/\bmy (hotel|reservation|booking|room|refund)|charged me|refund me\b/.test(clause))return true;
 if(issue.id==='hotel-charge'&&/\b(refunded|reimbursed|reversed)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (hotel|stay|refund|outcome)\b/.test(clause)&&!/\b(never|still|not|refus\w*|denied|will not refund)\b/.test(clause))return true;
 if(issue.id==='rental-car-charge'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (rental|car)\b|\b(his|her|their) (rental car|rental|deposit|refund)\b/.test(clause)&&!/\bmy (rental car|rental|deposit|refund)|charged me|kept my|refund me\b/.test(clause))return true;
 if(issue.id==='rental-car-charge'&&/\b(refunded|reimbursed|reversed|returned my deposit)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (rental|rental car|refund|outcome)\b/.test(clause)&&!/\b(never|still|not|refus\w*|denied|will not refund|kept my)\b/.test(clause))return true;
 if(issue.id==='event-ticket-refund'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (concert|game|show|event|tickets?)\b|\b(his|her|their) (concert|game|show|event|tickets?|refund)\b/.test(clause)&&!/\bmy (concert|game|show|event|tickets?|refund)|refund me\b/.test(clause))return true;
 if(issue.id==='event-ticket-refund'&&/\b(refunded|reimbursed|reversed)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (concert|game|show|event|tickets?|refund|outcome)\b/.test(clause)&&!/\b(never|still|not|refus\w*|denied|will not refund|only (a )?(credit|voucher))\b/.test(clause))return true;
 if(issue.id==='subscription-charge'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (subscription|free trial|trial)\b|\b(his|her|their) (subscription|free trial|trial|refund)\b/.test(clause)&&!/\bmy (subscription|free trial|trial|refund)|charged me|refund me|cancelled my\b/.test(clause))return true;
 if(issue.id==='subscription-charge'&&/\b(refunded|reimbursed|reversed)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (subscription|refund|outcome)\b/.test(clause)&&!/\b(never|still|not|keeps charging|refus\w*|denied|will not refund)\b/.test(clause))return true;
 if(issue.id==='subscription-charge'&&/\b(did not|didn't|never|have not|haven't) (cancel|cancelled|canceled)\b/.test(clause)&&!/\b(without my (consent|permission)|never signed up|did not (agree|sign up|consent))\b/.test(clause))return true;
 if(issue.id==='subscription-charge'&&/\b(gym|health club|fitness club|fitness center)\b/.test(clause)&&!/\b(app|streaming|software|music|video|dating|meal kit|subscription box)\b/.test(clause))return true;
 if(issue.id==='bank-account-error'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? (bank|checking|savings|account|transfer|overdraft)\b|\b(his|her|their) (bank|checking|savings|account|transfer|overdraft|claim)\b/.test(clause)&&!/\bmy (bank|checking|savings|account|transfer)|charged me|refund me|froze my\b/.test(clause))return true;
 if(issue.id==='bank-account-error'&&/\b(refunded|reimbursed|reversed|credited back)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (bank|refund|outcome|resolution)\b/.test(clause)&&!/\b(never|still|not|refus\w*|denied|will not refund|froze|frozen)\b/.test(clause))return true;
 if(issue.id==='bank-account-error'&&/\b(court|levy|levied|garnish\w*|judgment|creditor|sheriff|writ|irs|tax levy)\b/.test(clause)&&!/\bunauthorized|overdraft|atm\b/.test(clause))return true;
 if(issue.id==='bank-account-error'&&/\b(opened|opening) (an? )?(bank )?accounts? in my name\b|\bidentity theft\b/.test(clause)&&!/\b(transfer|withdrawal|debit)s? (out of|from) my (checking|savings|bank|account)\b/.test(clause))return true;
 if(issue.id==='bank-account-error'&&/\bnot unauthorized\b|\bi (authorized|approved|made) (the|that|this) (transfer|withdrawal|debit|payment)\b/.test(clause)&&!/\b(double|twice|wrong amount|error|overdraft)\b/.test(clause))return true;
 if(issue.id==='garnishment-levy'&&/\b(bank|credit union)\b[^.]{0,50}\b(froze|frozen|locked|restricted)\b[^.]{0,50}\b(my )?(checking|savings|bank)? ?account\b|\b(my )?(checking|savings|bank) account\b[^.]{0,50}\b(froze|frozen|locked|restricted)\b/.test(clause)&&!/\b(court|levy|levied|garnish\w*|judgment|creditor|collector|sheriff|writ|irs|debt|exemption)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\batm\b/.test(clause)&&/\b(bank|credit union|deposit|account)\b/.test(clause)&&!/\b(someone|somebody|person|man|woman|guy|thief|robber)\b[^.]{0,40}\b(stole|robbed|took)\b/.test(clause))return true;
 if(issue.id==='consumer'&&/\bunauthorized\b[^.]{0,70}\b(transfer|withdrawal|debit)\b|\boverdraft\b|\b(bank|credit union)\b[^.]{0,50}\b(froze|frozen|locked|closed|restricted|charged me)\b[^.]{0,60}\b(account|overdraft)\b|\batm\b[^.]{0,70}\b(took|kept|shorted|wrong amount)\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin|mother|father|mom|dad)(s|'s)?\b[^.]{0,60}\b(scam\w*|tricked|talked|sent|gift cards?|zelle|venmo|cash app|wire)\b|\b(his|her|their) (gift cards?|zelle|venmo|cash app|wire|payment|scam)\b/.test(clause)&&!/\b(i|we) (sent|paid|wired|bought)|tricked me|talked me|scammed me|my (money|account|gift cards?)\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\b(refunded|reimbursed|reversed|credited back|got (my|the) money back)\b[^.]{0,40}\b(in full|entirely|completely|full amount)\b|\bhappy with the (payment app|bank|refund|outcome|resolution)\b/.test(clause)&&!/\b(never|still|not|refus\w*|denied|will not (reverse|refund))\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\bunauthorized\b[^.]{0,70}\b(transfer|withdrawal|debit)\b/.test(clause)&&!/\b(tricked|talked|convinced|pressured|posing|pretending|scammer|gift cards?|zelle|venmo|cash app)\b/.test(clause))return true;
 if(issue.id==='bank-account-error'&&/\b(scammer|posing as|pretending to be|tricked me|talked me|convinced me|gift cards?|zelle|venmo|cash app)\b/.test(clause)&&!/\bunauthorized (transfer|withdrawal|debit)|overdraft|atm\b/.test(clause))return true;
 if(issue.id==='consumer'&&/\b(tricked|talked|conned|scammed|convinced) me into\b|\b(zelle|venmo|cash app|paypal|wire transfer|gift cards?|payment app)\b[^.]{0,70}\bscam\w*\b|\bscammer\b[^.]{0,90}\b(send|sending|sent|gift cards?|zelle|wire)\b/.test(clause))return true;
 if(issue.id==='online-order'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin|mother|father|mom|dad)(s|'s)?\b[^.]{0,60}\b(order|package|ordered|never arrived|never shipped)\b|\b(his|her|their) (online )?(order|package|parcel|shipment|refund)\b/.test(clause)&&!/\b(i|we) (ordered|bought|paid)|my (online )?(order|package|refund)|refund me\b/.test(clause))return true;
 if(issue.id==='online-order'&&/\b(refunded|reimbursed|credited back|got (my|the) money back)\b[^.]{0,80}\b(in full|entirely|completely|full amount)\b|\b(package|order) (arrived|was delivered)\b[^.]{0,40}\b(happy|fine|all good)\b|\bhappy with the (store|seller|refund|outcome|resolution)\b/.test(clause)&&!/\b(still (waiting|no refund|not refunded)|will not (refund|reship)|won't (refund|reship)|refus\w*|denied|only (a )?(store credit|credit|voucher))\b/.test(clause))return true;
 if(issue.id==='online-order'&&/\b(zelle|venmo|cash app|gift cards?|scammer|tricked|talked me into|posing as|pretending to be)\b/.test(clause)&&!/\b(credit card|card issuer|marketplace guarantee|order confirmation)\b/.test(clause))return true;
 if(issue.id==='online-order'&&/\b(tickets?|concert|game|show|event|airline|flight|hotel|subscription|free trial)\b/.test(clause)&&!/\b(appliance|package|parcel|shipment|merchandise|goods)\b/.test(clause))return true;
 if(issue.id==='consumer'&&/\b(online|internet|mail) (order|purchase)\b[^.]{0,90}\b(never (arrived|shipped|delivered)|not (delivered|received)|label created)\b|\b(order|package|parcel)\b[^.]{0,70}\bnever (arrived|shipped|delivered)\b|\bnever shipped\b[^.]{0,60}\b(refund|order)\b/.test(clause))return true;
 if(issue.id==='medical-error'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin|mother|father|mom|dad)(s|'s)?\b[^.]{0,70}\b(pharmacy|medication|medicine|pills?|doctor|dentist|surgeon|hospital|misdiagnosed|wrong)\b|\b(his|her|their) (medication|medicine|pills?|prescription|surgery|diagnosis)\b/.test(clause)&&!/\b(gave me|sent me|operated on me|my (medication|medicine|pills?|prescription|surgery|diagnosis|knee|tooth))\b/.test(clause))return true;
 if(issue.id==='medical-error'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|pharmacy|hospital)\b/.test(clause)&&!/\b(still|not|never|refus\w*|denied|worse|pain)\b/.test(clause))return true;
 if(issue.id==='medical-error'&&/\b(surprise (medical |hospital )?bill|balance bill|out[- ]of[- ]network)\b/.test(clause)&&!/\b(wrong|misdiagnosed|malpractice|error|harm|injur\w*|emergency room|ended up)\b/.test(clause))return true;
 if(issue.id==='car-accident'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin|mother|father|mom|dad)(s|'s)?\b[^.]{0,70}\b(rear[- ]ended|car accident|crash|collision|hit|insurance|claim)\b|\b(his|her|their) (car accident|crash|collision|claim|insurance)\b/.test(clause)&&!/\b(hit my|hit our|rear[- ]ended me|my (car|claim|accident|crash)|i was (rear[- ]ended|hit|in))\b/.test(clause))return true;
 if(issue.id==='car-accident'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|insurance|claim)\b/.test(clause)&&!/\b(still|not|never|refus\w*|denied|worse|pain|lowball\w*)\b/.test(clause))return true;
 if(issue.id==='car-accident'&&/\b(witnessed|saw|watched)\b[^.]{0,50}\b(car accident|crash|collision|rear[- ]ended)\b/.test(clause)&&!/\b(hit my|hit our|hit me|my car|i was (rear[- ]ended|hit|in))\b/.test(clause))return true;
 if(issue.id==='assault'&&/\b(hit my (car|truck|vehicle)|rear[- ]ended|car accident|ran (a |the )?(red light|stop sign)|t-boned|sideswiped)\b/.test(clause)&&!/\b(on purpose|intentionally|deliberately|rammed me|tried to kill|road rage|got out and|attacked|punched|beat)\b/.test(clause))return true;
 if(issue.id==='nursing-home-neglect'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(mother|father|mom|dad|grand\w+|parent|nursing home|assisted living)\b/.test(clause)&&!/\bmy (mother|father|mom|dad|grand\w+|parent)\b/.test(clause))return true;
 if(issue.id==='nursing-home-neglect'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|nursing home|facility)\b/.test(clause)&&!/\b(still|not|never|refus\w*|denied|worse|pain|again)\b/.test(clause))return true;
 if(issue.id==='dog-bite'&&/\b(bit|attacked|mauled)\b[^.]{0,30}\b(my neighbor|my neighbour|a neighbor|the neighbor|my friend|my coworker|my co-worker|a stranger|the mail carrier|the mailman|a delivery driver)\b/.test(clause)&&!/\b(bit|attacked|mauled) (me|us)\b|\bmy (son|daughter|child|kid|mother|father|mom|dad|wife|husband|dog|cat)\b[^.]{0,30}\b(bit|attacked|mauled|stitches|hospital)\b/.test(clause))return true;
 if(issue.id==='dog-bite'&&/\bmy dog (bit|attacked|mauled|lunged)\b/.test(clause)&&!/\bbit my dog\b|\bmy dog was (bit|bitten|attacked|mauled)\b/.test(clause))return true;
 if(issue.id==='dog-bite'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|dog owner|insurer)\b/.test(clause)&&!/\b(still|not|never|refus\w*|denied|worse|pain|infection|again)\b/.test(clause))return true;
 if(issue.id==='assault'&&/\b(dog|pit bull|rottweiler)\b[^.]{0,60}\b(bit|attacked|mauled|lunged)\b|\bdog (bite|attack)\b/.test(clause)&&!/\b(sicced|set the dog|ordered the dog|told the dog|on purpose|intentionally|punched|beat|choked|grabbed me)\b/.test(clause))return true;
 if(issue.id==='slip-fall'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin|stranger|woman|man|guy|lady)\b[^.]{0,40}\b(slipped|tripped|fell)\b/.test(clause)&&!/\b(i|we) (slipped|tripped|fell)\b|my (son|daughter|child|kid|mother|father|mom|dad|wife|husband)\b[^.]{0,40}\b(slipped|tripped|fell|broke|hurt|hospital)\b/.test(clause))return true;
 if(issue.id==='slip-fall'&&/\b(at work|on the job|at my job|my employer|workers comp|workplace)\b/.test(clause)&&!/\b(store|restaurant|sidewalk|parking lot|grocery|mall|hotel)\b/.test(clause))return true;
 if(issue.id==='slip-fall'&&/\b(at home|in my (own )?(house|home|kitchen|bathroom|shower|yard|driveway))\b/.test(clause)&&!/\b(landlord|apartment complex|property manager|store|business|neighbor)\b/.test(clause))return true;
 if(issue.id==='slip-fall'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|store|insurer)\b/.test(clause)&&!/\b(still|not|never|refus\w*|denied|worse|pain|again)\b/.test(clause))return true;
 if(issue.id==='product-liability'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin|stranger|woman|man|guy|lady)(s|'s)?\b[^.]{0,50}\b(battery|phone|ladder|heater|product|exploded|caught fire|burned|injured|broke)\b|\b(burned|injured|hurt) (his|her|their)\b/.test(clause)&&!/\b(burned|injured|hurt|broke) my\b|my (son|daughter|child|kid|mother|father|mom|dad|wife|husband|hand|arm|leg|apartment|house|home)\b/.test(clause))return true;
 if(issue.id==='product-liability'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|manufacturer|company|insurer)\b/.test(clause)&&!/\b(still|not|never|refus\w*|denied|worse|pain|again|fire)\b/.test(clause))return true;
 if(issue.id==='product-liability'&&/\b(nobody|no one|not) (was )?(hurt|injured)\b|\bjust (want|a) (a )?refund\b/.test(clause)&&!/\b(burn\w*|fire|explod\w*|hospital|stitches|damaged|destroyed|broke my)\b/.test(clause))return true;
 if(issue.id==='assault'&&/\b(defective product|product liability|manufacturer|battery exploded|caught fire|recalled)\b/.test(clause)&&!/\b(sicced|on purpose|intentionally|punched|beat|choked|grabbed me|attacked me)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(lies|false|defam\w*|rumors?|saying i|posted about me|told everyone)\b/.test(clause)&&!/\b(stole my|stolen from me|robbed me|took my|stole from me)\b/.test(clause))return true;
 if(issue.id==='defamation'&&/\b(sister|brother|friend|neighbor|neighbour|coworker|co-worker|cousin|mother|father|mom|dad|wife|husband)\b[^.]{0,50}\b(defamed|defamation|false posts?|lies about (him|her|them))\b|\bfalse (posts?|claims?|statements?)\b[^.]{0,40}\babout (him|her|them|my (sister|brother|friend|neighbor|mother|father))\b/.test(clause)&&!/\b(about me|my (business|company|shop|son|daughter|child|kid))\b/.test(clause))return true;
 if(issue.id==='defamation'&&/\b(settled|resolved|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\bhappy with the (settlement|outcome|resolution|retraction)\b/.test(clause)&&!/\b(still|not|never|refus\w*|again|reposted)\b/.test(clause))return true;
 if(issue.id==='defamation'&&/\bi (posted|spread|told|wrote|published)\b[^.]{0,50}\b(lies|false|rumors?)\b[^.]{0,50}\babout (him|her|them|my|the)\b/.test(clause)&&!/\b(posted|spread|told)\b[^.]{0,50}\babout me\b/.test(clause))return true;
 if(issue.id==='defamation'&&/\b(just|only) (his|her|their|an?) opinion\b|\bcalled me a (jerk|idiot|fool)\b/.test(clause)&&!/\b(false|lies|stole|cheated|thief|crime|fired for)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(probate|executor|inheritance|estate|heir)\b/.test(clause)&&!/\b(stole my|stolen from me|robbed me|took my wallet|stole from me)\b/.test(clause))return true;
 if(issue.id==='probate-inheritance'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,60}\b(probate|inheritance|executor|estate)\b/.test(clause)&&!/\bmy (mother|father|mom|dad|grand\w+|parent|inheritance|share)\b/.test(clause))return true;
 if(issue.id==='probate-inheritance'&&/\b(estate|probate|inheritance)\b[^.]{0,60}\b(settled|distributed|closed|paid)\b[^.]{0,60}\b(in full|entirely|completely)\b[^.]{0,60}\b(happy|satisfied|all good)\b|\b(received|got) my (full )?inheritance\b[^.]{0,40}\b(happy|satisfied|all good)\b/.test(clause)&&!/\b(still|not|never|refus\w*|missing|short|again)\b/.test(clause))return true;
 if(issue.id==='probate-inheritance'&&/\b(make|write|draft|create|update) (my|a) (own )?will\b|\bmy own will\b/.test(clause)&&!/\b(died|passed away|contest|probate|executor (will not|refus)|inheritance)\b/.test(clause))return true;
 if(issue.id==='divorce-custody'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(divorc\w*|custody|alimony|spousal support)\b/.test(clause)&&!/\bmy (wife|husband|spouse|divorce|marriage)\b|\b(i|we) (want|filed|am filing|are filing|need)\b[^.]{0,30}\bdivorc\w*\b|served me|filed against me\b/.test(clause))return true;
 if(issue.id==='divorce-custody'&&/\b(divorc\w*|custody|alimony)\b[^.]{0,70}\b(finalized|final|settled|done|over|granted)\b[^.]{0,70}\b(happy|satisfied|all good)\b|\b(finalized|final|settled)\b[^.]{0,40}\bdivorc\w*\b[^.]{0,50}\b(happy|satisfied|all good)\b/.test(clause)&&!/\b(still|not|never|refus\w*|appeal|modify|modification|again|violated|behind|owes)\b/.test(clause))return true;
 if(issue.id==='divorce-custody'&&/\b(will not|won't|would not|refus\w*) (to )?let me (see|have|get|pick up)\b[^.]{0,40}\b(kids|children|son|daughter|child)\b|\b(violated|violating|broke|ignored) (the |my )?(custody|visitation) order\b|\bkeeps the (children|kids) from me\b/.test(clause)&&!/\bdivorc\w*\b/.test(clause))return true;
 if(issue.id==='bankruptcy'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin|employer|boss)(s|'s)?\b[^.]{0,70}\b(bankrupt\w*|chapter (7|13|11))\b/.test(clause)&&!/\bmy (bankruptcy|debts?|chapter)\b|\b(i|we) (filed|am filing|are filing|want|need|both filed|also filed)\b|\bthinking (about|of) (filing )?bankrupt|\bcreditor\b[^.]{0,50}\bcalling me\b/.test(clause))return true;
 if(issue.id==='bankruptcy'&&/\b(bankrupt\w*|discharge)\b[^.]{0,70}\b(discharged|done|over|finished|closed)\b[^.]{0,70}\b(happy|satisfied|all good)\b|\b(discharged|finished)\b[^.]{0,40}\bbankrupt\w*\b[^.]{0,50}\b(happy|satisfied|all good)\b/.test(clause)&&!/\b(still|not|never|again|violated|calling|garnish\w*|repossess\w*|refus\w*)\b/.test(clause))return true;
 if(issue.id==='warranty-denial'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\bwarranty\b/.test(clause)&&!/\bmy (warranty|claim|car|truck|refrigerator|laptop|phone|appliance)\b|\bthey (denied|voided|refused)\b[^.]{0,40}\bmy\b/.test(clause))return true;
 if(issue.id==='warranty-denial'&&/\bwarranty\b[^.]{0,70}\b(covered|paid|fixed|repaired|honored|approved)\b[^.]{0,70}\b(happy|satisfied|all good)\b|\b(covered|paid for) (the |my )?repair\b[^.]{0,50}\b(happy|satisfied|all good)\b/.test(clause)&&!/\b(still|not|never|again|denied|refus\w*|void\w*)\b/.test(clause))return true;
 if(issue.id==='wrongful-death'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,80}\b(wrongful death|killed|died|passed away|suing|sue|lawsuit)\b/.test(clause)&&!/\b(my|our) (husband|wife|spouse|son|daughter|mother|father|mom|dad|brother|sister|child|baby|partner|parent)\b/.test(clause))return true;
 if(issue.id==='wrongful-death'&&/\b(died|passed away)\b[^.]{0,60}\b(peacefully|in (his|her|their) sleep|of old age|natural causes)\b|\b(estate|settlement|claim)\b[^.]{0,60}\b(settled|closed|resolved)\b[^.]{0,60}\b(at peace|happy|satisfied|all good)\b/.test(clause)&&!/\b(wrongful|killed|negligen\w*|malpractice|drunk|reckless|still|not|never|denied|refus\w*)\b/.test(clause))return true;
 if(issue.id==='data-breach'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin|brother|sister)(s|'s)?\b[^.]{0,70}\b(data breach|security breach|breach letter|breach notice)\b/.test(clause)&&!/\bmy (social security|ssn|medical|health|bank|financial|personal|information|data|records?|letter)\b|\b(sent|notified|told) me\b|\bexposed my\b/.test(clause))return true;
 if(issue.id==='data-breach'&&/\b(data breach|security breach|breach letter|credit monitoring|monitoring)\b[^.]{0,90}\b(happy|satisfied|all good|resolved|taken care of)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(monitoring|data breach)\b/.test(clause)&&!/\b(still|not|never|again|denied|refus\w*|opened|fraud|stolen|exposed my|new account)\b/.test(clause))return true;
 if(issue.id==='construction-lien'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,80}\b(lien|house|home|property|contractor)\b/.test(clause)&&!/\b(my|our) (house|home|property|condo|land|contractor|roof)\b|lien on (my|our)\b|against (my|our)\b/.test(clause))return true;
 if(issue.id==='construction-lien'&&/\blien\b[^.]{0,70}\b(released|removed|discharged|expunged|settled|resolved)\b[^.]{0,70}\b(happy|satisfied|all good|settled)\b|\b(released|removed|discharged) (the |my )?lien\b[^.]{0,70}\b(happy|satisfied|all good|settled)\b/.test(clause)&&!/\b(still|not|never|again|refus\w*|cannot sell|can't sell|blocking|another)\b/.test(clause))return true;
 if(issue.id==='construction-lien'&&/\b(car|truck|vehicle|auto repair|repair shop)\b/.test(clause)&&!/\b(house|home|property|condo|land|contractor|subcontractor|roofer|remodel\w*|construction|supplier|lumber)\b/.test(clause))return true;
 if(issue.id==='construction-lien'&&/\b(hoa|homeowners association|homeowner association|tax lien|irs|county tax|property tax|judgment lien)\b/.test(clause)&&!/\b(contractor|subcontractor|construction|mechanic'?s|mechanics|materialman|supplier|roofer|remodel\w*)\b/.test(clause))return true;
 if(issue.id==='intimate-image'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin|brother|sister)\b/.test(clause)&&!/\bmy (private|intimate|nude|naked|sexual|explicit) (photos?|pictures?|images?|videos?)\b/.test(clause))return true;
 if(issue.id==='intimate-image'&&/\b(removed|taken down|deleted)\b[^.]{0,80}\b(happy|satisfied|all good|resolved)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(removed|taken down)\b/.test(clause)&&!/\b(still|again|reposted|re-posted|refus\w*|denied|threaten\w*|back up|new post)\b/.test(clause))return true;
 if(issue.id==='neighbor-tree'&&/\bmy (tree|limb|branch)\b[^.]{0,60}\b(fell|dropped|came down)\b[^.]{0,50}\b(neighbor|neighbour)('s|s)?\b/.test(clause)&&!/\b(neighbor|neighbour)('s|s)? (tree|limb|branch|roots?)\b/.test(clause))return true;
 if(issue.id==='neighbor-tree'&&/\b(neighbor|neighbour)('s|s)? (tree|limb|branch)\b[^.]{0,70}\b(fell|dropped|came down|crushed|hit)\b[^.]{0,50}\b(her|his|their|the other) (roof|house|home|garage|car|fence|yard)\b/.test(clause)&&!/\b(my|our) (roof|house|home|garage|car|truck|fence|driveway|yard|shed|sewer|property)\b/.test(clause))return true;
 if(issue.id==='neighbor-tree'&&/\b(paid|covered|removed|fixed|repaired|settled)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|settled)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(paid|removed|fixed|settled)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|leaning|dead|not paid|another)\b/.test(clause))return true;
 if(issue.id==='boundary-easement'&&/\bmy (fence|shed|garage|wall|deck|driveway)\b[^.]{0,60}\b(on|onto|over|across)\b[^.]{0,40}\b(neighbor|neighbour)('s|s)?\b/.test(clause)&&!/\b(neighbor|neighbour)('s|s)?\b[^.]{0,60}\b(on|onto|over|across) (my|our)\b/.test(clause))return true;
 if(issue.id==='boundary-easement'&&/\b(neighbor|neighbour)('s|s)?\b[^.]{0,60}\b(fence|shed|garage|wall|deck|gate)\b[^.]{0,60}\b(on|onto|over|across) (her|his|their|the other)\b/.test(clause)&&!/\b(my|our) (property|land|lot|yard)\b/.test(clause))return true;
 if(issue.id==='boundary-easement'&&/\b(moved|removed|unlocked|opened|settled|agreed)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|settled)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(moved|removed|unlocked|settled)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|blocked|locked|not moved|another)\b/.test(clause))return true;
 if(issue.id==='solar-contract'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\bsolar\b/.test(clause)&&!/\bmy (solar|panels?|roof|house|bill|lease|loan|contract)\b|\bcharging me\b|\bi signed\b/.test(clause))return true;
 if(issue.id==='solar-contract'&&/\b(removed|refunded|bought out|paid off|cancelled|canceled|transferred)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(solar|panels?|refunded|removed)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|not working|stopped|charging|another|blocked)\b/.test(clause))return true;
 if(issue.id==='timeshare-contract'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\btimeshare\b/.test(clause)&&!/\bmy (timeshare|deed|contract|week|points)\b|\b(billing|charging) me\b|\bi (own|signed|paid|inherited)\b/.test(clause))return true;
 if(issue.id==='timeshare-contract'&&/\b(deeded back|took back|surrendered|refunded|exited|gave back|released)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(timeshare|refunded|deed)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|foreclosure|assessment)\b/.test(clause))return true;
 if(issue.id==='funeral-contract'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(funeral|crematorium|cemetery|casket)\b/.test(clause)&&!/\bmy (mother|father|mom|dad|husband|wife|son|daughter|family|prepaid|contract)\b|\b(charging|billing) (me|us)\b|\b(we|i) (prepaid|paid|signed|picked|chose)\b/.test(clause))return true;
 if(issue.id==='funeral-contract'&&/\b(refunded|returned|repaid|found|recovered|moved|corrected)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(funeral|refunded|ashes)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|lost|wrong|kept)\b/.test(clause))return true;
 if(issue.id==='bail-bond'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(bail|bondsman|bond)\b/.test(clause)&&!/\bmy (son|daughter|husband|wife|mother|father|brother|sister|collateral|money|house|car)\b|\b(charging|billing) (me|us)\b|\b(i|we) (cosigned|co-signed|paid|signed|put up)\b/.test(clause))return true;
 if(issue.id==='bail-bond'&&/\b(returned|refunded|repaid|released|exonerated)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(bail|bondsman|collateral)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|kept|forfeit\w*)\b/.test(clause))return true;
 if(issue.id==='debt-relief-credit-repair'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(debt settlement|debt relief|credit repair)\b/.test(clause)&&!/\bmy (debt|debts|credit|money|payments?|contract|account)\b|\b(charging|billing) (me|us)\b|\b(i|we) (paid|signed|enrolled)\b/.test(clause))return true;
 if(issue.id==='debt-relief-credit-repair'&&/\b(refunded|returned|repaid|settled|removed|fixed)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(debt settlement|credit repair|refunded)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|kept|never|sued)\b/.test(clause))return true;
 if(issue.id==='pawn-loan'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(pawn|pawned|pawn shop|pawnbroker)\b/.test(clause)&&!/\bmy (ring|watch|guitar|item|ticket|loan|money|mother|father|son|daughter|husband|wife)\b|\b(charging|billing) (me|us)\b|\b(i|we) (pawned|paid|signed|lost)\b/.test(clause))return true;
 if(issue.id==='pawn-loan'&&/\b(returned|refunded|repaid|redeemed|gave back|got (it|my \w+) back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(pawn|pawned|ticket)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|kept|sold|lost|damaged)\b/.test(clause))return true;
 if(issue.id==='rent-to-own'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(rent[- ]to[- ]own|lease[- ]to[- ]own)\b/.test(clause)&&!/\bmy (couch|sofa|tv|television|washer|dryer|refrigerator|furniture|item|contract|payments?|money)\b|\b(charging|billing) (me|us)\b|\b(i|we) (paid|signed|missed)\b/.test(clause))return true;
 if(issue.id==='rent-to-own'&&/\b(returned|refunded|repaid|gave back|got (it|my \w+) back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(rent[- ]to[- ]own|refunded)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|kept|took)\b/.test(clause))return true;
 if(issue.id==='layaway'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\blayaway\b/.test(clause)&&!/\bmy (couch|sofa|tv|television|furniture|item|payments?|money|deposit)\b|\b(charging|billing) (me|us)\b|\b(i|we) (paid|signed|cancel\w*)\b/.test(clause))return true;
 if(issue.id==='layaway'&&/\b(returned|refunded|repaid|gave back|got (it|my \w+) back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(layaway|refunded)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|charging|billing|another|kept|cancel\w*)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\blayaway\b/.test(clause)&&/\b(kept|sold)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='bankruptcy'&&/\blayaway\b/.test(clause)&&/\b(store|shop|retailer)\b/.test(clause)&&!/\b(my|i|we) (filed|filing|chapter|bankruptcy)\b|\bi filed\b/.test(clause))return true;
 if(issue.id==='security-deposit'&&/\blayaway\b/.test(clause)&&!/\b(landlord|apartment|tenant|evict\w*|moved out|move.?out|lease)\b/.test(clause))return true;
 if(issue.id==='gift-card'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(gift[- ]?cards?|prepaid cards?)\b/.test(clause)&&!/\bmy (gift[- ]?card|prepaid card|balance|receipt|money)\b|\b(charging|billing) (me|us)\b|\b(i|we) (bought|received|paid|gave)\b/.test(clause))return true;
 if(issue.id==='gift-card'&&/\b(returned|refunded|replaced|restored|repaid|gave back|got (it|my \w+) back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(gift[- ]?cards?|refunded|replaced)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|another|kept|closed)\b/.test(clause))return true;
 if(issue.id==='gift-card'&&/\b(scammer|imposter|impostor|posing as|pretending to be|tricked|talked|conned|convinced|pressured) me\b|\bread (him|her|them|the caller) (the )?(codes?|pin)\b|\b(irs|tax office) (caller|called)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(gift[- ]?cards?|prepaid cards?)\b/.test(clause)&&/\b(drained|emptied|kept|gone)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='bankruptcy'&&/\b(gift[- ]?cards?|prepaid cards?)\b/.test(clause)&&/\b(store|shop|retailer|issuer)\b/.test(clause)&&!/\b(my|i|we) (filed|filing|chapter|bankruptcy)\b|\bi filed\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\b(gift[- ]?cards?|prepaid cards?)\b/.test(clause)&&/\b(drained|emptied|never activated|not activated|expired|dormancy|deactivated|balance refused|refus\w* to (honor|accept)|store closed)\b/.test(clause)&&!/\b(scammer|imposter|impostor|posing|pretending|tricked|talked|conned|convinced|pressured|read (him|her|them|the caller)|irs)\b/.test(clause))return true;
 if(issue.id==='money-order'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/.test(clause)&&!/\bmy (money order|receipt|serial|money|rent)\b|\b(charging|billing) (me|us)\b|\b(i|we) (bought|paid|sent|mailed|lost)\b/.test(clause))return true;
 if(issue.id==='money-order'&&/\b(returned|refunded|replaced|reissued|repaid|gave back|got (it|my \w+) back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(money orders?|refunded|replaced)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|another|kept|closed)\b/.test(clause))return true;
 if(issue.id==='money-order'&&/\b(scammer|imposter|impostor|posing as|pretending to be|claiming to be|tricked|talked|conned|convinced|pressured) (me|him|her|them)?\b|\b(irs|tax office) (caller|called|claiming)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/.test(clause)&&/\b(lost|stolen|stole|kept|gone|forged)\b/.test(clause)&&!/\b(robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='bankruptcy'&&/\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/.test(clause)&&/\b(store|shop|seller|issuer|bank)\b/.test(clause)&&!/\b(my|i|we) (filed|filing|chapter|bankruptcy)\b|\bi filed\b/.test(clause))return true;
 if(issue.id==='landlord-tenant'&&/\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/.test(clause)&&!/\b(landlord|apartment|tenant|evict\w*|lease|lock(ed)? (me )?out)\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/.test(clause)&&/\b(lost|stolen|expired|stale|refus\w* to (replace|refund|honor)|never delivered|seller closed|store closed)\b/.test(clause)&&!/\b(scammer|imposter|impostor|posing|pretending|claiming to be|tricked|talked|conned|convinced|pressured|irs)\b/.test(clause))return true;
 if(issue.id==='tax-preparer'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(tax preparers?|refund|return)\b/.test(clause)&&!/\bmy (refund|return|taxes|preparer)\b|\b(i|we) (paid|hired|filed)\b/.test(clause))return true;
 if(issue.id==='tax-preparer'&&/\b(fixed|corrected|amended|refunded|repaid|returned|gave back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(tax preparer|refund|return)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|another|kept|disappeared)\b/.test(clause))return true;
 if(issue.id==='tax-preparer'&&/\b(scammer|imposter|impostor|posing as|pretending to be|claiming to be|tricked|talked|conned|convinced|pressured) (me|him|her|them)?\b|\b(irs|tax office) (caller|called|claiming)\b/.test(clause))return true;
 if(issue.id==='irs-audit'&&/\b(tax preparers?|ghost preparers?)\b/.test(clause)&&/\b(kept|invent\w*|never (signed|earned)|wrong|diverted|disappeared)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(tax preparers?|refund transfer)\b/.test(clause)&&/\b(kept|stole|diverted|gone)\b/.test(clause)&&!/\b(robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='check-cashing'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(check[- ]cashing|check|paycheck)\b/.test(clause)&&!/\bmy (check|paycheck|money|fee|receipt)\b|\b(charging|billing) (me|us)\b|\b(i|we) (paid|cashed|signed)\b/.test(clause))return true;
 if(issue.id==='check-cashing'&&/\b(returned|refunded|repaid|gave back|got (it|my \w+) back)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(check[- ]cashing|refunded|returned)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|another|kept|bounced|debit)\b/.test(clause))return true;
 if(issue.id==='check-cashing'&&/\b(scammer|imposter|impostor|posing as|pretending to be|claiming to be|tricked|talked|conned|convinced|pressured) (me|him|her|them)?\b|\bfake check\b[^.]{0,60}\b(wire|send|gift cards?)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\bcheck[- ]cashing\b/.test(clause)&&/\b(kept|stolen|forged|cashed)\b/.test(clause)&&!/\b(robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='workplace'&&/\bcheck[- ]cashing\b/.test(clause)&&!/\b(fired|boss|employer|overtime|unpaid wages|wages owed)\b/.test(clause))return true;
 if(issue.id==='consumer'&&/\bcheck[- ]cashing\b/.test(clause)&&!/\b(defective|faulty|warranty|subscription|double charg\w*)\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\bcheck[- ]cashing\b/.test(clause)&&/\b(kept|fee|never disclosed|bounced|dishonored|refus\w*)\b/.test(clause)&&!/\b(scammer|imposter|impostor|posing|pretending|claiming to be|tricked|talked|conned|convinced|pressured|fake check|wire)\b/.test(clause))return true;
 if(issue.id==='remittance'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(money transfer|remittance|transfer company|sent money)\b/.test(clause)&&!/\bmy (money|transfer|remittance|receipt|family|mother|father)\b|\b(i|we) (sent|paid|cancelled|canceled)\b/.test(clause))return true;
 if(issue.id==='remittance'&&/\b(refunded|repaid|returned|gave back|got (it|my \w+) back|arrived in full)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(money transfer|remittance|refunded|arrived)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|another|never arrived|less than)\b/.test(clause))return true;
 if(issue.id==='remittance'&&/\b(scammer|imposter|impostor|posing as|pretending to be|claiming to be|tricked|talked|conned|convinced|pressured) (me|him|her|them)?\b|\b(prize|lottery|inheritance)\b[^.]{0,60}\b(wire|send|transfer)\b/.test(clause))return true;
 if(issue.id==='consumer'&&/\b(money transfer|remittance|international (money )?transfer)\b/.test(clause)&&!/\b(defective|faulty|warranty|subscription|double charg\w*)\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\b(money transfer (company|service)|remittance|international (money )?transfer)\b/.test(clause)&&/\b(never arrived|lost|missing|less than|exchange rate|never disclosed|refus\w*|cancel\w*)\b/.test(clause)&&!/\b(scammer|imposter|impostor|posing|pretending|claiming to be|tricked|talked|conned|convinced|pressured|prize|lottery)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(money transfer|remittance)\b/.test(clause)&&/\b(kept|stole|picked up|never arrived|lost)\b/.test(clause)&&!/\b(robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='crypto-exchange'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)?\b[^.]{0,70}\b(crypto|bitcoin|exchange)\b/.test(clause)&&!/\bmy (crypto|bitcoin|coins|account|exchange)\b|\b(i|we) (bought|deposited|withdrew|paid)\b/.test(clause))return true;
 if(issue.id==='crypto-exchange'&&/\b(refunded|repaid|returned|gave back|withdrew (it|them|everything)|got (it|my \w+) back|released)\b[^.]{0,80}\b(happy|satisfied|all good|resolved|in full)\b|\b(happy|satisfied|all good)\b[^.]{0,60}\b(crypto|exchange|withdrew|refunded)\b/.test(clause)&&!/\b(still|again|refus\w*|denied|another|frozen|blocked)\b/.test(clause))return true;
 if(issue.id==='crypto-exchange'&&/\b(scammer|fake (crypto )?exchange|fake platform|posing as|pretending to be|guaranteed returns?|investment guru|pig butchering|told me to (invest|put|send))\b/.test(clause))return true;
 if(issue.id==='consumer'&&/\bcrypto(currency)? (exchange|platform|account)\b/.test(clause)&&!/\b(defective|faulty|warranty|subscription|double charg\w*)\b/.test(clause))return true;
 if(issue.id==='bankruptcy'&&/\bcrypto(currency)? (exchange|platform)\b/.test(clause)&&!/\b(i|we) (filed|am filing|file) (for )?bankruptcy\b|\bmy bankruptcy\b/.test(clause))return true;
 if(issue.id==='theft'&&/\bcrypto(currency)? (exchange|platform|account)\b/.test(clause)&&/\b(emptied|drained|hacked|stole|kept|froze|frozen)\b/.test(clause)&&!/\b(robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='garnishment-levy'&&/\bcrypto(currency)? (exchange|platform|account)\b/.test(clause)&&!/\b(wages|paycheck|bank account|irs|tax levy|court order)\b/.test(clause))return true;
 if(issue.id==='payment-scam'&&/\bcrypto(currency)? (exchange|platform|account)\b/.test(clause)&&/\b(froze|frozen|locked|withdraw|bankrupt|refus\w*|hacked|emptied|drained)\b/.test(clause)&&!/\b(scammer|fake|posing|pretending|guaranteed|guru|tricked|talked|conned|convinced|pressured|prize|lottery)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(rent[- ]to[- ]own|lease[- ]to[- ]own)\b/.test(clause)&&/\b(took|kept|taken)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if((issue.id==='landlord-tenant'||issue.id==='security-deposit')&&/\b(rent[- ]to[- ]own|lease[- ]to[- ]own|rental purchase)\b/.test(clause)&&!/\b(landlord|apartment|tenant|evict\w*|moved out|move.?out|guest)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(debt settlement|debt relief|credit repair)\b/.test(clause)&&/\b(took|kept)\b[^.]{0,25}\b(payments?|fees?|money)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if((issue.id==='security-deposit'||issue.id==='landlord-tenant')&&/\b(rental car|car rental|rent[- ]a[- ]car|rental company|rental agency)\b/.test(clause)&&!/\b(landlord|lease|apartment|moved out|move.?out|tenant|renter)\b/.test(clause))return true;
 if(issue.id==='confinement'&&/\b(storage|self[- ]storage)\b/.test(clause)&&/\blocked (me )?out\b/.test(clause)&&!/\blocked (me )?in\b|trapped|would not let me (leave|out)\b/.test(clause))return true;
 if(issue.id==='landlord-tenant'&&/\b(storage facility|self[- ]storage|storage unit|mini[- ]storage)\b/.test(clause)&&!/\b(landlord|apartment|house|home|tenant|renter|evict\w*|guest)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(storage facility|self[- ]storage|storage unit)\b/.test(clause)&&/\b(sold|auction\w*|emptied|disposed|took my|kept my)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|tools|jewelry|broke in)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(moving company|movers?)\b/.test(clause)&&/\b(holding|held|kept|keeping) (my|our) (furniture|belongings|stuff|goods|boxes)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|tools|jewelry)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(mechanic|repair shop|auto repair)\b/.test(clause)&&/\b(kept|keeping|holding|held) my (car|truck|vehicle)\b/.test(clause)&&!/\b(stole|robbed|wallet|phone|belongings|tools)\b/.test(clause))return true;
 if(issue.id==='security-deposit'&&/\b(contractor|roofer|remodeler|handyman|plumber|electrician|builder)\b/.test(clause)&&!/\b(landlord|lease|moved out|move.?out|tenant)\b/.test(clause))return true;
 if(issue.id==='theft'&&/\b(contractor|roofer|remodeler|handyman|plumber|electrician|builder)\b/.test(clause)&&/\b(took|kept) (my|our) (deposit|down payment|money)\b/.test(clause)&&!/\b(stole|robbed|tools|wallet|car|truck|phone|belongings)\b/.test(clause))return true;
 if(issue.id==='garnishment-levy'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (wages|paycheck|pay|bank account|account|garnishment|exemption)|garnishing my|levied my|froze my)\b/.test(before+matchText))return true;
 if(issue.id==='probation-violation'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (probation|parole)|i am on (probation|parole)|violated my)\b/.test(before+matchText))return true;
 if(issue.id==='probation-violation'&&/\b(completed|discharged|terminated|finished|ended)\b[^.]{0,40}\b(probation|parole|successfully|early|in full)\b/.test(clause)&&!/\b(violat|revok|hearing|warrant|still|again|new|not|never)\b/.test(clause))return true;
 if(issue.id==='student-loan-default'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (federal |private )?student loans?|defaulted on my)\b/.test(before+matchText))return true;
 if(issue.id==='student-loan-default'&&/\b(paid|payoff|paid off|discharged|forgiven)\b[^.]{0,40}\b(in full|entirely|completely|all my student loans?|the student loans?)\b/.test(clause)&&!/\b(still|again|another|new|not|never|offset|garnish|default|showing|collections?)\b/.test(clause))return true;
 if(issue.id==='lemon-law'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (new |used )?(car|truck|vehicle|suv)|my lemon law|denied my)\b/.test(before+matchText))return true;
 if(issue.id==='lemon-law'&&/\b(fixed|repaired)\b[^.]{0,40}\b(completely|in full|runs fine|running fine|no problems? since)\b/.test(clause)&&!/\b(still|again|same problem|not|never|broke)\b/.test(clause))return true;
 if(issue.id==='irs-audit'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (irs audit|tax return|return|audit appeal)|sent me|denied my|i owe)\b/.test(before+matchText))return true;
 if(issue.id==='irs-audit'&&/\b(closed|ended|finished)\b[^.]{0,45}\b(no changes?|no change|accepted as filed|nothing owed)\b|\bno[- ]change letter\b/.test(clause)&&!/\b(still|again|another|new notice|owe|appeal|denied|not|never)\b/.test(clause))return true;
 if(issue.id==='payday-title-loan'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)\b/.test(before+matchText)&&!/\b(my (payday|title|car title) loan|denied my|i owe|title loan on my)\b/.test(before+matchText))return true;
 if(issue.id==='payday-title-loan'&&/\b(paid|payoff|paid off|settled)\b[^.]{0,40}\b(in full|entirely|completely|the (payday|title) loan)\b|\breturned my title\b/.test(clause)&&!/\b(still|again|another|new|not|never|debit\w*|threat\w*|repossess\w*|denied)\b/.test(clause))return true;
 if(issue.id==='elder-exploitation'&&/\b(neighbor|neighbour|friend|coworker|co-worker|cousin)(s|'s)? (mother|father|mom|dad|grand\w+|parent)\b/.test(clause)&&!/\bmy (elderly |aging )?(mother|father|mom|dad|grand\w+|parent)\b/.test(clause))return true;
 if(issue.id==='elder-exploitation'&&/\b(returned|repaid|paid back|gave back)\b[^.]{0,40}\b(in full|every (dollar|cent)|all (the|her|his) money)\b|\b(exploitation|draining|stealing) (has |have )?(stopped|ended)\b/.test(clause)&&!/\b(still|again|another|new|not|never|keeps|continu\w*)\b/.test(clause))return true;
 if(issue.id==='credit-report-error'&&/\b(neighbor|neighbour|friend|brother|sister|coworker|co-worker|cousin)(s|'s)? credit report\b/.test(clause)&&!/\bmy credit report\b/.test(clause))return true;
 if(issue.id==='credit-report-error'&&/\b(error|late payment|wrong (item|balance|account)) (was |has been )?(removed|corrected|fixed|deleted)\b|\bremoved from my credit report\b/.test(clause)&&!/\b(still|again|another|new|not|never|denied|back|reinsert\w*)\b/.test(clause))return true;
 if(issue.id==='garnishment-levy'&&/\b(released|lifted|stopped|ended|satisfied|paid)\b[^.]{0,40}\b(in full|the judgment|the debt|the garnishment|the levy|entirely|completely)\b/.test(clause)&&!/\b(still|again|another|new|not|never|taking|garnishing)\b/.test(clause))return true;
 return false;}
function spotIssues(t){
 var clauses=String(t||'').split(/[.;!?]|\bbut\b|\bhowever\b/);
 /* Adjacent pairs too: "I cancelled my subscription but they
    charged me again" splits the subject from the harm at
    "but", so neither half alone matches; the joined pair
    does, while single clauses still carry negation. */
 var scan=clauses.slice();
 for(var ci=0;ci+1<clauses.length;ci++)scan.push(clauses[ci]+' but '+clauses[ci+1]);
 var found=[],negated=[];
 ISSUES.forEach(function(issue){
  var pos=false,neg=false;
  scan.forEach(function(clause){
   var re=new RegExp(issue.re.source,'g'),m;
   while((m=re.exec(clause))!==null){
    if(negatedBefore(clause,m.index,m[0],issue))neg=true;else pos=true;
    if(re.lastIndex===m.index)re.lastIndex++;}});
  if(pos)found.push(issue);
  if(neg)negated.push(issue);});
 /* a remittance report split at "but" leaves a bare "refused
    to refund me" clause that spots generic consumer alone;
    the specific lane carries it unless a real consumer wrong
    (defective goods, warranty, double charge) is also stated */
 if(found.some(function(i){return i.id==='remittance';})&&!/\b(defective|faulty|warranty|subscription|double charg\w*)\b/.test(t))
  found=found.filter(function(i){return i.id!=='consumer';});
 if(found.some(function(i){return i.id==='crypto-exchange';})&&!/\b(defective|faulty|warranty|subscription|double charg\w*)\b/.test(t))
  found=found.filter(function(i){return i.id!=='consumer';});
 return{found:found,negated:negated,
  negatedOnly:negated.filter(function(i){return found.indexOf(i)<0;})};
}
var KNOW={
 'trespass':'Trespass, plain: entering or staying on property without authorization after being told not to — by the owner, person in charge, or lawful occupant — is the core. Written notice plus proof they came back anyway is what makes it provable. A tenant inviting a guest complicates it, which is why the lease guest rule and any texts revoking welcome matter so much.',
 'badge':'An officer refusing a name/badge number can be an agency-policy complaint point — ELF does not call it a statutory violation without the department policy or a specific law that applies. Note the date, time, place, agency, and every officer present — IA can identify them from CAD/bodycam even without the badge. Ask in writing, keep the refusal in your timeline with witnesses.',
 'record police':'Recording police, separated: (1) recording officials in public, (2) recording a private conversation, (3) audio interception, and (4) publishing a recording are different legal questions. In North Carolina, G.S. 15A-287 is the one-party-consent interception statute (a party to the conversation may generally record it); recording officials performing duties in public is widely protected but jurisdiction and facts matter, and interfering physically is separate. Announce recording if safe, stay calm, preserve the original unedited.',
 'bodycam':'Bodycam in North Carolina, three separate things: (1) PRESERVATION — ask in writing immediately, footage deletes on a retention clock; (2) DISCLOSURE/VIEWING — a person whose image or voice is in the recording may qualify to view it under G.S. 132-1.4A, which says law-enforcement recordings are NOT public records under G.S. 132-1, so do not file it as an ordinary public-records request; (3) RELEASE of a copy generally requires a court petition/order. Get incident/CAD numbers for every call that night, not just one.',
 'protective order':'A protective/no-contact order is a court order telling a person to stay away and not contact you. You usually file at the courthouse/magistrate with specific recent acts, dates, and evidence. Violating it is itself arrestable — that paper changes the next police response.',
 'eviction':'Eviction is a court process for a TENANT: in NC, G.S. 42-25.6 requires residential tenants be removed through the statutory court procedure — no lockouts, utility shutoffs, or seizing belongings to force someone out. A genuine GUEST with no rental/tenancy arrangement is different and may be removable through a different process; whether someone is tenant or guest turns on rent, lease, mail, keys, and how long and on what terms they stayed — that status question is exactly what to document. Notice type and timing depend on the lease and state law; the lease clause photo is the key document.',
 'internal affairs':'Internal Affairs investigates officer conduct inside the agency. File in writing, keep your copy, ask for the IA case number, the investigator, witness interviews, and a written disposition (sustained / not sustained / exonerated / unfounded) for each point. A closed federal door does not close IA.',
/* ELF-LEGAL-DEADENDS-2026-12-21: brief general information + verify
    route for appeal deadlines and police stops — never a definitive
    deadline or legal advice, never a dead-end "type online". */
 'appeal':'Appeal deadlines, general information only — not legal advice and not your deadline: they are usually SHORT (often measured in days to a few weeks from the judgment or order), they differ by court and case type (criminal, civil, agency/benefits, eviction), and missing one can end the appeal no matter how strong the facts are. The clock usually runs from when the order was entered or served, and what must be filed first is often a short notice of appeal, not the full argument. Verify yours today, in this order: (1) read the judgment/order itself for an appeal notice; (2) call or visit the clerk of the court that issued it and ask the exact deadline and form, and get it in writing if you can; (3) legal aid or an attorney the same day if the deadline is near. Tell me the court, case type, and the date on the order and I will help you organize the timeline and the questions for the clerk — but the clerk/court record is the source that counts, not me.',
 'police stop':'Rights during a police stop, general information only — not legal advice for your situation: stay calm, keep hands visible, and do not physically resist even if you believe the stop is wrong; the courtroom, not the roadside, is where that gets decided. You can politely ask "Am I free to leave?" — if yes, you may walk away; if no, you are detained. You generally may remain silent beyond basic identification (ID requirements vary by state and situation), you may say clearly "I do not consent to a search" without blocking one physically, and if you are arrested or questioned in custody you can say "I want a lawyer" and then stop answering. Recording officers in public is widely protected but facts and place matter; record only if safe and do not interfere. Afterward, write down badge numbers, agency, time, place, and exact words while fresh, and preserve any video unedited. Verify how this applies to you with a criminal-defense attorney or legal aid — and if a stop already happened, tell me the facts and I will organize the complaint/review side.',
 'identity theft':'Identity theft, general information only — the order that works: (1) FREEZE your credit at Equifax, Experian, and TransUnion — free, and it blocks new accounts being opened in your name; a fraud alert is weaker and shorter. (2) Pull your free reports at AnnualCreditReport.com and mark every account, inquiry, and address that is not yours. (3) Go to IdentityTheft.gov for the FTC Identity Theft Report and a step-by-step recovery plan with pre-filled letters. (4) Dispute in writing with each bureau and each creditor fraud department: close the fraudulent account, remove it from your report, send you the records — keep copies and dates, certified mail if you can. (5) Police report if a creditor asks, or if you know who did it. (6) If a bureau or creditor will not correct it, CFPB and state AG consumer complaints are the next doors, then legal aid / consumer attorney. Never type your Social Security number or full card numbers here, in a packet, or in an email — last 4 digits only. Tell me which accounts are not yours and I will organize the dispute list and letters with you; nothing sends without your exact approval.',
 'benefits denial':'A benefits denial, general information only — not legal advice and not your deadline: (1) Read the denial notice first — it states the reason and the appeal/fair-hearing deadline, and that deadline is often short, counted from the date on the letter. (2) Ask for the fair hearing or appeal IN WRITING before that deadline and keep proof you filed (photo, confirmation number, certified mail receipt); you usually do not need a finished argument to ask — asking on time is what protects you. (3) For many benefits (SNAP, Medicaid, cash aid), a timely appeal can keep aid going while the appeal is pending — ask expressly for aid pending appeal. (4) Answer the stated reason with documents: pay stubs if they say you earn too much, household proof, medical records for disability. (5) Free help exists: local legal aid and benefits advocates handle these hearings daily; Social Security denials go reconsideration, then a hearing before a judge, each with its own deadline on the letter. Never type your Social Security number here or in any packet — last 4 digits only. Tell me which benefit and the date on the letter and I will organize the timeline and the document list with you; nothing sends without your exact approval.',
 'insurance denial':'An insurance claim denial, general information only — not legal advice: (1) Get the denial IN WRITING with the exact policy clause and facts the insurer relies on; a phone "no" is not final and not enough. (2) Check the deadline to appeal or sue in the denial letter and the policy — insurance deadlines can be short and strict. (3) Appeal/reconsider in writing answering their stated reason with proof (photos, estimates, bills, records), keep copies with dates, certified mail if you can. (4) If they still refuse, stall, or lowball, file a free consumer complaint with your state Department of Insurance — insurers must answer those. (5) Legal aid or a consumer/insurance attorney can review a bad-faith claim; many review free. Do not sign a release or cash a check marked final settlement until you know what rights it gives up. Tell me the kind of insurance and what the denial letter says and I will organize the appeal with you; nothing sends without your exact approval.',
 'school suspension':'A school suspension or expulsion, general information only — not legal advice and not your deadline: (1) Read the written notice first — charge, rule cited, evidence, number of days, and the appeal deadline, which is often only a few days. (2) Ask for the hearing or appeal IN WRITING before that deadline and keep proof you asked; asking on time is what protects you, the full argument can follow. Short suspensions generally require notice of the charge and a chance to respond; longer removals and expulsions generally require a more formal hearing — your state law and district policy control the exact rights, so get the student code/handbook section they cite. (3) Request the discipline records and any video in writing right away (parents generally may inspect their child\'s education records) and ask that video be preserved before it is overwritten. (4) If your child has an IEP or 504 plan, say so in writing and ask for a manifestation-determination review — disability law can limit removals, especially beyond 10 school days. (5) Ask how assignments/alternative education continue during removal. (6) Appeal ladder: principal, superintendent/district, school board; then state department of education complaint, free legal aid or an education attorney, and the U.S. Department of Education Office for Civil Rights if discrimination or disability is in play. Do not sign a waiver, admission, or withdrawal paper until you know what rights it gives up. Never type your child\'s full name, date of birth, or student ID here — initials only. Tell me the number of days, the date on the letter, and whether there is an IEP/504 and I will organize the timeline and appeal with you; nothing sends without your exact approval.',
 'lawsuit served':'Served with a lawsuit, general information only — not legal advice and not your deadline: (1) Do not ignore it. Read the summons first: court, case number, who is suing, amount claimed, and the deadline to respond — often only a few weeks from the day you were served; small-claims papers usually give a hearing date instead. Missing the deadline can produce a DEFAULT JUDGMENT against you with no hearing on your side. (2) Write down when, where, and how the papers were handed to you, and keep every page and the envelope — improper service is itself a defense a court can consider. (3) Verify the case and your exact deadline with the clerk of that court; the clerk record controls, not a guess and not me. (4) Before the deadline, file a written Answer/response with the clerk: admit only what is true, deny what is wrong, and state defenses that fit (wrong person or amount, already paid, claim too old, no contract, identity theft, never properly served); send a copy to the other side or their lawyer as the summons directs and keep your stamped copy with proof. Answering on time protects you; evidence and argument build after. (5) If a default judgment or wage garnishment already hit and you never knew about the case, go to the clerk and legal aid the same day about a motion to set aside/vacate and wage/bank exemptions — those clocks are short. (6) Free legal aid and consumer/debt attorneys see these daily; any settlement only in writing, and do not sign or pay a final amount until you know what it admits and releases. Never type your Social Security number or full account numbers here — last 4 digits only. Tell me the court, the date you were served, and what the summons says your deadline is, and I will organize the answer with you; nothing sends or files without your exact approval.',
 'custody interference':'Custody or visitation interference, general information only — not legal advice and not your deadline: (1) The signed order controls until a judge changes it. Read your exact exchange day, time, place, and holiday terms first — enforcement and contempt turn on that wording, and if there is no signed order yet, filing for custody/visitation and temporary orders is the first fix, because without an order there is little for police or contempt to enforce. (2) Document every missed or refused exchange: date, arrival time, how long you waited, exact words, witnesses, and save texts/emails unedited. A dated pattern carries; one heated incident usually does not. (3) Ask in writing, calmly and once, for the makeup time the order allows, and keep that message. Do not withhold the children back in retaliation and do not take them by self-help — that makes you the violator and hurts you in front of the judge. (4) Police generally treat visitation as civil and often will not enforce it without a specific enforcement order; a civil standby or incident report can still document a refusal — ask politely, keep the report number, never argue at the door. (5) The working route is the court that issued the order: motion to enforce / for contempt, makeup time, and modification if the pattern continues; mediation or a parenting coordinator is often ordered, and legal aid / family-law attorneys review these daily. (6) Urgent exceptions: a child taken out of state or country, hidden, or in danger means 911 / local police and an emergency custody filing the same day, plus a family attorney on interstate/international return. Never type your child\'s full name, date of birth, or school here — initials only. Tell me what the order says for exchange and the dates it was refused, and I will organize the log and the enforcement packet with you; nothing sends or files without your exact approval.',
 'traffic ticket':'A traffic ticket, suspended license, or missed court date, general information only — not legal advice and not your deadline: (1) Read the ticket/citation first: exact charge, court, and court date or pay-by date. Paying is usually pleading guilty — it can add license points, raise insurance, and sometimes trigger or extend a suspension — while ignoring it can add failure-to-appear, a warrant, and a new suspension. (2) Verify the charge, date, and options with the clerk of that court; the clerk record controls. Many courts let you ask for a continuance, a reduction to a lesser offense, or a driving course, and a traffic attorney or legal aid can say whether fighting it beats paying it. Bring proof that answers the charge: insurance card if it was an insurance ticket, repair receipt for equipment, registration, calibration or dashcam evidence if you have it. (3) Suspended or revoked license: do not drive on it — driving while suspended is its own charge and each new ticket pushes reinstatement out. Get every hold in writing from the DMV/license agency (unpaid ticket, missed court, insurance lapse, points, DUI), clear each one, file proof of insurance if required, pay the reinstatement fee, and get written confirmation you are valid again before driving; ask about a limited/restricted privilege for work or school if your state allows it. (4) Missed court / warrant: verify with the clerk or sheriff, do not wait to be stopped, and ask the clerk and an attorney about recalling the warrant, a new date, and any bond — voluntary and planned beats a roadside arrest. (5) DUI/DWI: two clocks, criminal court plus a separate license/DMV hearing whose request deadline is usually much shorter — attorney or legal aid the same week. Never type your full license number or Social Security number here — last 4 digits only. Tell me the charge, the court date on the paper, and why the license was suspended, and I will organize the timeline and the clerk/DMV questions with you; nothing sends or files without your exact approval.',
 'vehicle towing':'A towed or impounded vehicle, general information only — not legal advice and not your deadline: (1) Stop the meter first. Storage fees usually accrue daily, so find where the vehicle is (police non-emergency can usually say towed vs stolen), who authorized the tow, and what ID, registration, and payment release requires. (2) Get the itemized bill before paying: tow, mileage, daily storage, gate or after-hours fees. Many states and cities cap non-consensual tow/storage rates and require posted signs, a rate sheet, and card payment — fees above the cap are disputable. (3) If the tow looks wrongful but you need the car, paying to stop fees does not have to end it: write "paid under protest" on the receipt if allowed, keep every receipt, and photograph the vehicle at pickup, noting new damage in writing before you leave. (4) Dispute in writing with proof — tow company, the property owner or manager who ordered it, and the local towing regulator, consumer-protection office, or state attorney general; small claims is the refund fallback. What carries: valid permit or paid parking, missing required signage, wrong vehicle, your own assigned space, over-cap fees, or a police tow error. (5) If police ordered the tow, ask about a tow hearing or appeal deadline immediately; those windows are short. (6) Never break into the lot or take the car by force — that turns a fee dispute into a criminal charge. Ask about supervised access to medicine, child seats, or work tools inside; many places require it before fees are settled. Never type your full plate, VIN, or license number here — last 4 digits only. Tell me where it was parked, who ordered the tow, and the itemized total, and I will organize the dispute with you; nothing sends or files without your exact approval.',
 'habitability':'Habitability / landlord will not repair, general information only — not legal advice and not your deadline: (1) Notify the landlord IN WRITING immediately and keep proof: what is wrong (no heat, no hot/running water, mold from a leak, sewage backup, burst pipe, infestation), since when, indoor temperature or photos if you can get them, and a clear repair-by ask. Notice plus failure to fix is what most remedies turn on; verbal-only is hard to prove. (2) Call city/county housing or code enforcement and the health department for an inspection — many places require minimum heat in season, running water, working plumbing/sewage, and a sound roof; an official violation report is powerful proof. (3) Safety: gas smell, sparking, sewage flooding, or dangerous cold means get out and call 911 / fire / the utility emergency line; never heat with an oven or unvented fuel heater. (4) Withholding rent: do not just stop paying. Some states allow rent escrow paid to the COURT, repair-and-deduct, or lease termination only after specific written notice and waiting periods — follow that exact procedure or get tenant legal aid first, or the withheld rent can become an eviction and debt record. (5) Keep dated photos/video, thermometer readings, the lease, rent receipts, and receipts for heating, hotel, cleaning, or medical costs; document any eviction threat or rent hike after complaining, because retaliation is restricted in many states. (6) A landlord shutting off your water, power, gas, or heat to force you out is generally not allowed without a court order — document dates/photos and go urgent: code enforcement, legal aid, court. Tell me what is broken, since when, and what you have sent the landlord in writing, and I will organize the notice and inspection packet with you; nothing sends or files without your exact approval.',
 'unpaid wages':'Unpaid wages, general information only — not legal advice and not your deadline: (1) Do the math from your own records first: dates and hours each day, rate or salary, overtime hours over 40 in a week, what you were paid, and the difference — exact numbers carry a wage claim. (2) Send a written demand to the employer and keep proof: pay periods, hours, rate, amount owed, pay-by date. (3) Routes: your state labor department wage-claim process (free; state law sets final-paycheck timing after quitting or firing and it varies), the U.S. Department of Labor Wage and Hour Division for federal minimum-wage/overtime, and small claims or an employment attorney/legal aid if agencies stall — penalties or double damages are possible under some laws, so ask before cashing a partial check marked paid in full or signing a release. (4) Deadlines vary: federal claims generally reach back about two years, three if willful; state rules differ, so act promptly on old pay periods. (5) Called an independent contractor but they set your hours and how you work? Say so — misclassification is its own issue. (6) Retaliation for a wage complaint is restricted: document any schedule cut or firing after you complain. Keep pay stubs, schedules, your hours log, and texts; never type your Social Security number or full bank account here — last 4 digits only. Tell me the pay periods, hours, rate, and what you were paid, and I will organize the claim math with you; nothing sends or files without your exact approval.',
 'workers comp':'Workers compensation / a work injury, general information only — not legal advice and not your deadline: (1) Medical care first, and tell every provider it happened at work so the records tie the injury to the job. (2) Report the injury to your employer IN WRITING as soon as you can and keep proof you sent it — state notice deadlines can be short, and a late report is a common denial reason; if your employer will not report or file it, you can usually file directly with your state workers compensation board/commission, so ask them how. (3) Denied? Get the denial in writing with the exact reason and the appeal deadline on the letter, and calendar that deadline — asking for the hearing on time protects you, the full argument builds after. The route is usually mediation or a hearing before the state board/commission, answering their reason with medical records, the incident report, and witnesses. (4) Benefits in most states: authorized medical treatment plus part of lost wages while you cannot work, and more for permanent impairment; follow work restrictions and keep every appointment, because gaps get used against you. (5) Do not sign a settlement or release, and do not quit in anger, without asking what rights it gives up; a workers comp attorney or legal aid usually reviews free and fees are often state-regulated. (6) If a defective machine, negligent driver, or another company caused it, a separate third-party claim may exist besides comp. Retaliation for reporting or filing is restricted in many states — document any schedule cut or firing after you file. Never type your Social Security number here — last 4 digits only. Tell me how you were hurt, when you reported it, and what the denial letter says, and I will organize the appeal with you; nothing sends or files without your exact approval.',
 'vehicle repossession':'Vehicle repossession, general information only — not legal advice and not your deadline: (1) Same day, call the lender named on your contract or statement — not a stranger number — and ask in writing for the exact redemption amount, whether your state or contract allows reinstatement by catching up payments plus lawful fees, the sale date/place, and where and when to retrieve personal property left inside (tools, medicine, documents, child seats are yours; inventory them in writing and ask for a pickup appointment now). (2) General frame: after default on most auto loans a lender generally may repossess without a court order only without breaching the peace — forced entry into a locked garage, threats, or pushing on over your clear objection at the scene are classic complaint points — and some states require advance notice and a chance to cure first, so keep every notice and envelope. (3) Do not hide the vehicle, remove parts, use force, or pay anyone upfront to stop a repossession. (4) Before sale you generally must receive a notice of disposition; the sale must be commercially reasonable; afterward demand the accounting — surplus owed to you if it sold above the debt plus lawful costs, or a deficiency claim you may be able to dispute if notice or sale was defective. (5) Escalate: CFPB complaint and state attorney general consumer line for the lender/servicer, the state regulator licensing repossession agents where one exists, and legal aid or a consumer attorney the same week if the car is gone, no notice came, the peace was breached, or a deficiency is claimed; servicemembers have extra federal protections, and bankruptcy can pause a sale through the automatic stay but carries serious long-term costs, so that needs an attorney. (6) Check your credit report afterward and dispute errors. Never type your full loan/account number or Social Security number here — last 4 digits only. Tell me who took it, when, what notices you got, and what property is inside, and I will organize the timeline and lender packet with you; nothing sends or files without your exact approval.',
 'foreclosure':'Foreclosure / behind on a mortgage, general information only — not legal advice and not your deadline: (1) Find the clock first: who is foreclosing (mortgage servicer, HOA, or tax office — rules differ), the amount claimed, and the exact sale or hearing date on the notice; keep every letter and envelope, and open every new one the day it comes. State law controls whether foreclosure runs through a court or by notice-and-sale and how much warning is required. (2) Call the servicer named on your mortgage statement — not a number from a stranger letter — and apply in writing for loss mitigation (loan modification, forbearance, repayment plan); federal mortgage-servicing rules generally require many servicers to evaluate a complete application and restrict moving to sale while a timely complete application is pending (dual tracking), so send every document with proof, log every call, and appeal any denial in writing before its deadline. (3) Free help: a HUD-approved housing counselor can call the servicer with you at no charge; if the servicer loses documents, will not answer, or moves toward sale anyway, a CFPB complaint, your state attorney general consumer line, and a written notice of error to the servicer address on your statement are the escalation doors. (4) If a sale date is set, legal aid or a foreclosure-defense attorney the same week — defenses turn on exact notice, amounts, and state procedure, and bankruptcy can pause a sale through the automatic stay but carries serious long-term costs, so that decision needs an attorney, not a stranger. (5) Scam guard: never pay anyone upfront to stop a foreclosure, never sign over your deed or agree to rent your own house back to save it, and never pay a third party instead of the servicer on your statement. (6) If the sale already happened, ask the same week about redemption rights, surplus funds, deficiency claims, and the separate eviction/move-out process — all vary by state. Never type your full loan number or Social Security number here — last 4 digits only. Tell me who sent the notice, the sale or hearing date on it, and how far behind the payments are, and I will organize the timeline and the servicer packet with you; nothing sends or files without your exact approval.',
 'child support':'Child support not paid, general information only — not legal advice and not your deadline: (1) With an order: unpaid amounts are arrears under that order. The free first door is your state/local child support enforcement agency (Title IV-D) — open or reopen a case and ask for enforcement: income withholding from wages is the standard tool, plus tax-refund intercept, bank levy, license suspension, liens, and contempt referral where allowed. Other parent moved states? Ask the agency to enforce interstate instead of starting over. (2) Keep your own ledger: order amount, due dates, every payment received (date, amount, method), running arrears total; many states add interest on arrears, and exact numbers carry the case. (3) No order yet: establish paternity if needed, then a support order through the agency or family court using both parents income under state guidelines — not a text-message deal. (4) Protect yourself: do not withhold visitation over unpaid support, and do not sign away arrears without agency/court approval — arrears owed to the state are not yours to forgive. (5) If you owe and your income dropped, file for modification promptly: arrears already accrued generally cannot be erased retroactively, so waiting adds debt; keep paying what you can through the official channel so it is credited, never unreceipted cash. (6) Contempt is a court decision on willful nonpayment with ability to pay; legal aid or a family-law attorney for contempt, interstate, paternity, or large arrears. Never type a child full name with birthdate, Social Security numbers, or full bank account here — initials and last 4 digits only. Tell me whether an order exists, the amount and due dates, and what has actually been paid, and I will organize the arrears ledger with you; nothing sends or files without your exact approval.',
 'fmla':'FMLA / family and medical leave, general information only — not legal advice and not your deadline: (1) General federal frame: FMLA generally covers employers with 50 or more employees within 75 miles and employees with 12 months of service and 1,250 hours worked in the prior year. It gives up to 12 weeks of unpaid, job-protected leave in a year (26 weeks for military caregiver leave) for your own serious health condition, caring for a spouse, child, or parent with a serious health condition, or a new baby or placement — group health coverage maintained, and restoration to the same or an equivalent job on return. State leave law may cover smaller employers, more family members, or paid benefits, and ADA/state disability accommodation is a separate door, so a bare "you do not qualify" is not the end. (2) Paper clocks: eligibility and rights-and-responsibilities notices generally within 5 business days of your request; at least 15 calendar days to return medical certification; generally 7 calendar days to cure an incomplete certification after written notice of what is missing; designation notice generally within 5 business days. Missing notices or an unexplained denial are facts worth writing down with dates. (3) Denied or punished: get the exact reason in writing (not eligible, not qualifying, certification, notice), answer HR in writing, cure any identified certification defect through your provider, and keep every notice, form, email, and attendance record. Counting FMLA absences as attendance points, write-ups, demotion, or firing for requesting or taking protected leave are the classic interference/retaliation complaint points. You generally do not owe full medical records or a diagnosis beyond the allowed certification. (4) Escalate: U.S. Department of Labor Wage and Hour Division complaint (generally within 2 years, 3 for willful violations — verify your date), state labor agency for state leave law, and an employment attorney or legal aid the same week if you were fired, demoted, or written up. Do not quit in anger or sign a severance/release without asking what claims it gives up. Never type your Social Security number or detailed medical records here — dates, notices, last 4 digits only. Tell me the reason they gave, the dates of your request and their notices, and any write-up or firing, and I will organize the timeline with you; nothing sends or files without your exact approval.',
 'security deposit':'Security deposit kept or no accounting, general information only — not legal advice and not your deadline: (1) State law sets the clocks: after move-out the landlord generally must return the deposit or send an itemized accounting of deductions within a state deadline (often a few weeks, varies by state), and many states run it from when the landlord receives your forwarding address — so confirm that address in writing with proof and count from move-out and key return. (2) Deductions generally must be for unpaid rent, damage beyond ordinary wear and tear, or amounts the lease and state law allow, itemized and in many states backed by receipts or estimates; normal wear — faded paint, ordinarily worn carpet, minor scuffs — is the classic dispute point, and several states add penalties, sometimes double or more, for missed deadlines or bad-faith withholding, which is state-specific and never guaranteed. (3) Working order: one written demand with proof (deposit amount, dates, forwarding address, balance or accounting owed, reply-by date), then answer each deduction line by line with move-in/move-out photos, the walk-through checklist, and a rent ledger showing no balance. (4) Escalate to housing/code or consumer-protection offices and mediation where offered, then small claims court, built for this size of claim; legal aid or a tenant attorney can check your state penalty and fee rules. Do not sign a release or cash a partial check marked paid in full until you know what it gives up, and never forge photos or receipts. Never type your full bank account number here — last 4 digits only. Tell me the deposit amount, move-out date, and what the landlord sent, and I will organize the demand with you; nothing sends or files without your exact approval.',
 'protective order violation':'Protective / no-contact order violated, general information only — not legal advice and not your deadline: (1) Safety first: if the person is present, coming, or threatening now, call 911 (US; local emergency number elsewhere), get around other people, and do not engage or reply to messages. (2) Report every violation, not just the worst: violating a protective or no-contact order is itself arrestable in most states. Carry a copy of the signed order (paper and phone photo), name the exact term broken (stay-away distance, no contact, no third-party contact), and leave with the report or incident number and the officer name and badge. (3) Two doors at once: the criminal door (police report; the prosecutor decides charges) and the court door (contempt or enforcement in the court that issued the order, and extension or stronger terms before it expires — calendar the expiry date now). (4) Proof in original form: screenshots with number/account and date/time, voicemails, call logs, camera video saved off the device, witness names, and your same-day log (date, time, place, exact words) backed up where the other person cannot reach it. (5) Give order copies to workplace, school, or building security where safe; a victim advocate or legal aid can help with safety planning and address confidentiality, and a valid order is generally enforceable across state lines. If police will not act, note the exact words and take the order plus log to the prosecutor, magistrate, issuing court, and an advocate the same week. Never forge or exaggerate an order or violation, and never type a safe address you are hiding or your Social Security number here. Tell me what the order says, when it expires, and what happened most recently, and I will organize the violation log with you; nothing sends or files without your exact approval.',
 'medical surprise bill':'Medical surprise / balance bill, general information only — not legal advice and not your deadline: (1) An explanation of benefits (EOB) is not a bill — never pay from the EOB. Line up the itemized bill (ask for it by name if you only got a summary), every EOB, and any good-faith estimate, and check for duplicate charges, services you never got, and wrong dates or codes. (2) The No Surprises Act question: since 2022 federal law generally bans balance billing and limits you to in-network cost-sharing for emergency care from out-of-network providers and facilities, for out-of-network providers such as anesthesiology, radiology, or pathology treating you at an in-network facility, and for air ambulance. Ground ambulance is the big federal gap, and some state laws protect more, so ask about your state rule. If a provider says you waived protection, ask for the signed notice-and-consent form — some services cannot be waived at all. (3) Dispute in writing with proof to both the biller and your insurer, ask for the account to be held while disputed, and appeal any insurer denial inside the deadline on the letter; log every call with names, dates, and reference numbers. (4) Still not fixed: state insurance commissioner complaint, the federal No Surprises Help Desk through CMS, state attorney general consumer protection, and legal aid or a consumer attorney for large balances. Uninsured or self-pay: ask about the good-faith estimate dispute (generally when the bill runs at least $400 over the estimate) and hospital financial assistance or charity care. Do not put a disputed bill on a credit card or sign a plan admitting the full amount until the dispute is answered, and never forge a bill or EOB. Never type your full member ID, Social Security number, or detailed medical records here — dates, amounts, last 4 digits only. Tell me whether it was emergency care, whether the facility was in-network, and what the bill and EOB each say, and I will organize the dispute with you; nothing sends or files without your exact approval.',
 'hoa fine':'HOA / condo association fine, lien, or assessment, general information only — not legal advice and not your deadline: (1) The association power comes from paper: the recorded declaration/CC&Rs, bylaws, and rules, plus your state HOA or condominium statute. It generally only has the fining, lien, and foreclosure power those documents and state law actually give it. Many states require written notice and a chance to be heard before a fine, cap fines, or limit whether fines (as opposed to assessments) can become a lien or be foreclosed at all — so the first questions are always: which exact rule, which dates, what notice and hearing were you given. (2) Demand an itemized ledger in writing separating assessments, fines, late fees, interest, and attorney or collection fees, and how each payment you made was applied; plain ledger and payment-application errors are common and change the whole fight. (3) Dispute in writing with proof before any hearing or appeal deadline in the letter: photos, dates, approvals, proof the condition was fixed, a request for the hearing the documents or statute provide, and a request that collection and foreclosure be held while the dispute is pending. Treat any recorded lien or foreclosure sale date as a real clock and do not ignore letters while fighting the amount. (4) Separate doors: selective enforcement (the rule enforced against you but not others) and fair housing (disability, race, religion, family status) are their own claims — write down comparisons and dates, and put any accommodation request in writing. Association records requests, mediation or ADR where the documents or statute require or offer it, any state HOA regulator or ombudsman, attorney general consumer protection for deceptive collection, and small claims or court for money wrongly charged or a lien that should be released. A real-estate or consumer attorney or legal aid the same week if a lien is recorded, a sale is scheduled, or you are sued. Paying undisputed assessments while disputing fines, or paying under written protest, sometimes stops fees growing, but get advice before signing a payment plan or release admitting the full balance, and never forge an HOA letter or ledger. Never type your full bank account number here — last 4 digits only. Tell me what the notice says, the rule cited, and any lien or sale date, and I will organize the dispute with you; nothing sends or files without your exact approval.',
 'utility shutoff':'Utility shutoff / disconnection, general information only — not legal advice and not your deadline: (1) The disconnection date on the notice is the clock — act the same day, and if a baby, elderly person, or powered medical equipment is in the home, tell the utility that first; safety before paperwork. Call and get names, dates, and reference numbers: exact amount to stop or restore service, exact deadline, payment plan, extension, budget billing, deposit alternatives, and reconnection fees. (2) Most states require written advance notice before residential disconnection, and many limit shutoffs in extreme heat or cold, on weekends or holidays, or where a doctor medical certificate shows serious health risk — but temperatures, notice days, and protections vary by state and by whether the utility is regulated, municipal, or a cooperative, so ask which rule covers your account. (3) If the bill is wrong — already paid, estimated or spiked usage, wrong meter or address — dispute in writing with proof, ask that disconnection be held while the disputed amount is investigated, and ask by name whether paying the undisputed part protects you, as many states bar disconnecting over a genuinely disputed amount. Keep bills, notices, payment confirmations, and dated meter photos. (4) Real money doors: LIHEAP energy assistance through your state or local community action agency, utility hardship funds, local charities, and dialing 211 for local help. A payment plan you can actually keep beats a promise you cannot — a broken plan can speed the next shutoff. (5) Escalate to the right regulator: state public utilities or public service commission for regulated electric and gas, city council or utility board for municipal water or power, attorney general consumer protection, and legal aid the same week if service is already off or a medical risk exists. A landlord shutting off utilities to force you out is a separate habitability and self-help eviction case — say that plainly. Never bypass a meter, reconnect service yourself, or forge a bill or payment proof; that turns a bill fight into a theft or fraud charge. Never type your full account number here — last 4 digits only. Tell me the utility, the disconnection date, the amount, and whether anyone at home has a medical risk, and I will organize the calls and dispute with you; nothing sends or files without your exact approval.',
 'expungement':'Expungement / record sealing / clean slate, general information only — not legal advice and not your deadline: (1) The words are not interchangeable and every state draws the lines differently: expungement, sealing, set-aside, automatic clean-slate clearing, and pardon have different eligibility and different effects, so the first job is the exact disposition of every arrest or case — charge, court, case number, final outcome — from a certified court disposition, your state criminal history, and if needed an FBI Identity History Summary. Do not build a petition on a background-check company summary. (2) Dismissed, acquitted, no-billed, and diversion-completed cases are usually the strongest candidates. Convictions turn on offense type, time since the full sentence including probation, fines, fees, and restitution was completed, state waiting periods, new or pending cases, and limits on how many expungements a person gets. Some states clear eligible records automatically — check whether that already happened before paying anyone. (3) The petition usually goes to the court where the case lived, separately for each county or state, with notice to the prosecutor, a possible hearing if the state objects, and a filing fee that may be waivable. Legal aid, public defender expungement clinics, and court self-help centers handle this routinely, often free; anyone guaranteeing a clean record for large upfront money is a warning sign. (4) Federal convictions generally have no broad expungement statute — the main door is a presidential pardon through the U.S. Department of Justice Office of the Pardon Attorney, with only narrow exceptions. Juvenile records follow separate sealing rules. (5) After an order, private background-check companies can lag: dispute a still-reporting record in writing with a copy of the signed order, since consumer reporting law generally requires accuracy and reinvestigation. And know the limits: courts and law enforcement may retain access, and immigration, firearm, licensing, security-clearance, and some federal questions may still require disclosure — answer the exact question asked and get advice where disclosure is required. If a petition was denied, the stated reason decides the cure and appeal or refiling clocks can be short. Never forge an order or disposition, and never type your full Social Security number here. Tell me the state, the charge, the year, and how the case ended, and I will organize the eligibility check with you; nothing sends or files without your exact approval.',
 'garnishment levy':'Wage garnishment / bank levy, general information only — not legal advice and not your deadline: (1) Name the kind first, because the caps and doors differ: a court judgment for consumer debt, IRS or state taxes, child support, and federal student loans each follow different rules. Get the order and notice: who issued it, case number, total claimed, amount taken per paycheck or from the account, and the deadline to claim exemptions — in many states that window is only days, so treat the notice date as a real clock. (2) For most consumer-debt judgments, federal law (Consumer Credit Protection Act) generally caps wage garnishment at the lesser of 25% of disposable earnings or the amount above 30 times the federal minimum wage per week, and state law may protect more; a few states bar most wage garnishment. Support, tax, and student-loan garnishments use higher caps. An employer generally cannot fire you for one garnishment. (3) File a written claim of exemption before the deadline for everything that fits: head-of-household or low-income protection, a minimum protected bank balance where your state has one, and exempt income. Social Security, SSI, VA benefits, and most federal benefits are generally protected from ordinary creditors, and a bank must automatically protect two months of directly deposited federal benefits; if protected money was taken, dispute in writing with benefit letters and statements proving the source. (4) If the root is wrong — never served, never knew of the case, wrong person, already paid, expired judgment, inflated amount — the clerk file and judgment control, and a motion to vacate or set aside plus legal aid the same week is the route. (5) IRS levies: notice of intent and a Collection Due Process hearing right generally come first, bank levies are usually held about 21 days, and hardship release, installment agreement, offer in compromise, currently-not-collectible status, and the Taxpayer Advocate Service are the doors; state tax levies follow their own notice and appeal rules. (6) Price the exits with legal aid or a consumer/bankruptcy attorney: written settlement or payment plan, a state court payment order where offered, and bankruptcy, whose automatic stay generally stops most garnishments and levies immediately except support and some taxes. Never hide assets, quit to dodge a lawful order, or forge a pay stub or exemption claim. Never type your full bank account or Social Security number here — last 4 digits only. Tell me who issued it, how much is taken, and the notice date, and I will organize the exemption claim with you; nothing sends or files without your exact approval.',
 'probation violation':'Probation / parole violation, general information only — not legal advice and not your deadline: (1) An officer alleging a violation is not a finding. Get the violation report or petition: each written condition you allegedly broke, the dates, and the evidence claimed, plus your conditions and sentencing or parole order. Keep reporting, testing, and showing up while you fight it — a new miss is a new violation, and missing a hearing can bring a warrant. (2) Technical violations (missed report, failed test, unpaid fees, missed treatment) differ from a new criminal charge. Many states cap or bar prison for technical violations and require graduated sanctions first, so ask which kind yours is and what sanction range truly applies. (3) Hearing rights are real but narrower than a criminal trial: generally written notice of the claimed violations, a hearing before a neutral decision-maker, a chance to be heard with witnesses and documents, and written reasons stating the evidence relied on. Proof is usually by a lower standard than beyond a reasonable doubt. Whether a court-appointed lawyer is provided depends on the state and whether prison is possible — ask the court in writing early, and get a defense attorney or public defender the same week if jail or revocation is on the table. Held in custody, ask about a preliminary hearing, bond or release pending the hearing, and their deadlines. (4) Answer condition by condition with paper: reporting logs and call records, work or medical proof for a miss, treatment attendance, payment receipts or income-and-expense proof that you cannot pay (inability differs from refusal), prescriptions that explain a test, and for a disputed drug test a request for confirmatory lab results and chain of custody. Do not discuss a new criminal charge with the officer or in writing without a lawyer. (5) Outcomes range from dismissal or a warning through graduated sanctions, added conditions, extended supervision, or a short jail sanction to full revocation and the suspended sentence; compliance proof and a concrete fix-it plan matter. If revoked, appeal and reconsideration clocks are short — ask at once. Never fake a drug test, forge an attendance letter, abscond, or skip court to dodge a warrant. Never type your full Social Security number here. Tell me the condition named, the hearing date, and whether you are in custody, and I will organize the condition-by-condition answer with you; nothing sends or files without your exact approval.',
 'student loan default':'Student loan default / offset, general information only — not legal advice and not your deadline: (1) Separate federal from private first; the doors differ completely. List every federal loan, holder, servicer, balance, and status from your Federal Student Aid account at studentaid.gov, and get private-loan details in writing from the lender or collector. (2) Most federal loans enter default after about 270 days without payment. The government can then offset a tax refund and some federal benefits through the Treasury Offset Program and administratively garnish wages, generally up to 15% of disposable pay, without suing first — but notice and a chance to object or request a hearing generally come first, on grounds such as hardship, wrong amount, or not owing the debt. The deadline in that notice is the clock; object in writing and keep proof. (3) The two main exits: loan rehabilitation, generally nine on-time monthly payments within ten months under a written income-based agreement, which removes default status and generally the default notation on credit reports, usually once per loan; or Direct Consolidation, generally by agreeing to income-driven repayment or making three consecutive full payments, which is faster but leaves the default on your credit history. Compare both in writing before choosing. (4) After default is cured, income-driven repayment can tie the payment to income, sometimes zero, and keep the loan current; plan names and rules change, so check studentaid.gov for what is current. (5) Screen the discharge and forgiveness doors: Public Service Loan Forgiveness, closed-school discharge, borrower defense for school misconduct, total and permanent disability discharge, and death discharge, each with its own proof and reconsideration route if denied. (6) Private loans have no rehabilitation, income-driven plan, or Treasury offset; the lender generally must sue to garnish, contract terms and state limitation periods matter, and settlements belong in writing before payment. Never pay an upfront fee for forgiveness or default removal — federal applications are free — and never forge income, disability, school, or employment papers or hide income on an application. Never type your full Social Security number or password here. Tell me whether the loans are federal or private, whether a refund or wages are being taken, and the notice date, and I will organize the exit with you; nothing sends or files without your exact approval.',
 'lemon law':'A lemon law claim, general information only — not legal advice and not your deadline: (1) Lemon law is state law, and the thresholds differ by state, so verify yours before relying on any number. The common shape is a new vehicle (some states also cover used, leased, or demonstrator vehicles) with a defect that substantially impairs use, value, or safety, reported inside a set window of months or miles, that cannot be fixed after a reasonable number of attempts — many states presume that at about three or four attempts for the same defect, one or two for a serious safety defect, or a set total of days out of service. (2) Paper wins these claims: keep every repair order with dates and mileage in and out, state the same defect the same way at every visit, and count your total days out of service. (3) Most states require written notice to the manufacturer and a final repair attempt before a claim; send it as the warranty booklet directs and keep proof, because skipping that notice is the classic denial reason. (4) The usual remedy is a comparable replacement vehicle or repurchase minus a reasonable offset for miles driven, often plus taxes, fees, and incidental costs; cash to keep the car is another common outcome. (5) Doors in order: manufacturer claim, BBB AUTO LINE or your state arbitration program where required, state attorney general consumer protection, then court; the federal Magnuson-Moss Warranty Act and state consumer-protection law cover many used-vehicle and outside-the-window warranty fights, and many lemon-law attorneys review free because fee-shifting may apply. (6) Keep paying the loan and insurance, do not trade the car in or sign a final release until you know what it gives up, and if the defect is dangerous stop driving it and check recalls at NHTSA. Never forge a repair invoice or alter dates. Never type your full VIN or loan account number here — last 4 digits only. Tell me the defect, how many repair attempts, and total days in the shop, and I will organize the claim count with you; nothing sends or files without your exact approval.',
 'irs audit':'An IRS audit notice, general information only — not legal advice and not your deadline: (1) Verify the notice before acting: the IRS generally starts by mail, so check the notice number, tax year, response deadline, and reply address or upload route on the letter, and confirm through your IRS online account or a number reached from irs.gov rather than a caller or link that found you first. (2) Do not ignore it. Calendar the deadline and request more time before it passes if you need to gather records; silence can be treated as agreement with the proposed change. (3) Respond only to the items and years asked about, organized issue by issue, with copies — never originals — of receipts, bank or card records, logs, and third-party forms proving each number. Keep a full copy plus proof of mailing or upload confirmation. Reconstruct missing records honestly from bank records and label estimates; never forge or backdate receipts. A CPA, enrolled agent, or tax attorney can represent you with Form 2848, and Low Income Taxpayer Clinics may help free or for a small fee. (4) If more tax is proposed and you disagree, send the missing proof, ask for the manager, then use the IRS Independent Office of Appeals protest route and deadline in the letter. (5) A Notice of Deficiency, the 90-day letter, is the hard clock: generally 90 days from its mailing date (150 if addressed outside the United States) to petition the United States Tax Court without paying first — strict, so get help the same week. Penalties may be removable for reasonable cause; if tax is finally owed, ask about an installment agreement, offer in compromise, or currently-not-collectible status, with the Taxpayer Advocate Service as the escalation door. Never type your full Social Security number or bank account number here — last 4 digits only. Tell me the notice type, tax year, deadline, and what records it asks for, and I will organize the response with you; nothing sends or files without your exact approval.',
 'payday loan':'A payday or title loan, general information only — not legal advice and not your deadline: (1) These loans are state-regulated and some states ban or tightly cap them, so check whether the lender is licensed in your state and what rate, fee, and rollover limits apply before paying another fee. (2) Get the contract and a full payment history in writing: amount actually received, every fee and rollover, APR disclosed, and total still claimed; total fees paid versus amount borrowed is the key paper. (3) Ask in writing about an extended payment plan before the due date — many states require or lenders offer no-fee installment repayment plans — and get any plan, settlement, or payoff figure in writing before paying by a method you can prove. (4) Protect the bank account: you generally can revoke automatic-debit authorization from the lender in writing and tell your bank to stop payment, ideally at least three business days before a scheduled debit, keeping copies of both. (5) Title loan: default can lead to repossession of the vehicle, but breach-of-the-peace limits, notice, cure or redemption rights, and sale surplus or deficiency rules are state law — get the default notice, cure amount, and sale date in writing the same day and do not hide the vehicle or sign a new loan to pay the old one without advice. (6) Doors in order: state financial regulator or attorney general consumer protection, Consumer Financial Protection Bureau complaint, nonprofit NFCC credit counseling, legal aid, and court defenses if sued, including unlicensed lending or disclosure violations where they apply. Threats of arrest or jail for an unpaid payday loan are a red flag to write down word for word. Never forge a title, pay stub, or bank statement. Never type your full Social Security number, bank account number, or full VIN here — last 4 digits only. Tell me whether it is payday or title, how much you received, total fees paid so far, and the next due or debit date, and I will organize the exit with you; nothing sends or files without your exact approval.',
 'title loan':'A payday or title loan, general information only — not legal advice and not your deadline: (1) These loans are state-regulated and some states ban or tightly cap them, so check whether the lender is licensed in your state and what rate, fee, and rollover limits apply before paying another fee. (2) Get the contract and a full payment history in writing: amount actually received, every fee and rollover, APR disclosed, and total still claimed; total fees paid versus amount borrowed is the key paper. (3) Ask in writing about an extended payment plan before the due date — many states require or lenders offer no-fee installment repayment plans — and get any plan, settlement, or payoff figure in writing before paying by a method you can prove. (4) Protect the bank account: you generally can revoke automatic-debit authorization from the lender in writing and tell your bank to stop payment, ideally at least three business days before a scheduled debit, keeping copies of both. (5) Title loan: default can lead to repossession of the vehicle, but breach-of-the-peace limits, notice, cure or redemption rights, and sale surplus or deficiency rules are state law — get the default notice, cure amount, and sale date in writing the same day and do not hide the vehicle or sign a new loan to pay the old one without advice. (6) Doors in order: state financial regulator or attorney general consumer protection, Consumer Financial Protection Bureau complaint, nonprofit NFCC credit counseling, legal aid, and court defenses if sued, including unlicensed lending or disclosure violations where they apply. Threats of arrest or jail for an unpaid payday loan are a red flag to write down word for word. Never forge a title, pay stub, or bank statement. Never type your full Social Security number, bank account number, or full VIN here — last 4 digits only. Tell me whether it is payday or title, how much you received, total fees paid so far, and the next due or debit date, and I will organize the exit with you; nothing sends or files without your exact approval.',
 'elder financial exploitation':'Elder financial exploitation, general information only — not legal advice and not your deadline: (1) Safety first: if the elder is in immediate danger or a transfer is happening now, call 911. (2) Report to Adult Protective Services in the state where the elder lives — anyone can report, usually by phone or online, and reporter identity is confidential in most states. In a nursing home or assisted living, also contact the Long-Term Care Ombudsman, and the state Medicaid Fraud Control Unit if staff or billing are involved. (3) Call the bank or credit union fraud department the same day: flag suspected elder exploitation, ask about holds on suspicious withdrawals where state law allows, trusted-contact designation, and whether a power of attorney is being used outside its terms; get names and a reference number. Do not move money yourself or sign the elder name to anything without clear legal authority — self-help can look like the same exploitation on paper. (4) Build a dated paper timeline: statements showing each withdrawal, transfer, new payee, or changed beneficiary, power of attorney, deed, and will papers, check-routing changes, and messages showing isolation or pressure. (5) A power of attorney is not ownership: the agent must act in the elder interest and keep records, and a competent elder or a court can remove the agent. If capacity is in doubt, get a doctor capacity evaluation and an elder-law attorney; guardianship or conservatorship is the heavy court door when nothing less stops the loss. (6) Financial exploitation of an elder is a crime in most states — a police report with amounts and dates helps APS, the bank, and civil recovery for conversion, breach of fiduciary duty, or undue influence. Social Security benefit misuse goes to the Social Security Administration with a representative-payee change; legal aid and the local Area Agency on Aging are free doors. Never forge or backdate a power of attorney, will, or bank paper, and never type the elder full Social Security number, bank account number, or passwords here — last 4 digits only. Tell me who the elder is to you, who has access to the money, roughly how much is gone, and whether it is still happening, and I will organize the report with you; nothing sends or files without your exact approval.',
 'elder abuse':'Elder financial exploitation, general information only — not legal advice and not your deadline: (1) Safety first: if the elder is in immediate danger or a transfer is happening now, call 911. (2) Report to Adult Protective Services in the state where the elder lives — anyone can report, usually by phone or online, and reporter identity is confidential in most states. In a nursing home or assisted living, also contact the Long-Term Care Ombudsman, and the state Medicaid Fraud Control Unit if staff or billing are involved. (3) Call the bank or credit union fraud department the same day: flag suspected elder exploitation, ask about holds on suspicious withdrawals where state law allows, trusted-contact designation, and whether a power of attorney is being used outside its terms; get names and a reference number. Do not move money yourself or sign the elder name to anything without clear legal authority — self-help can look like the same exploitation on paper. (4) Build a dated paper timeline: statements showing each withdrawal, transfer, new payee, or changed beneficiary, power of attorney, deed, and will papers, check-routing changes, and messages showing isolation or pressure. (5) A power of attorney is not ownership: the agent must act in the elder interest and keep records, and a competent elder or a court can remove the agent. If capacity is in doubt, get a doctor capacity evaluation and an elder-law attorney; guardianship or conservatorship is the heavy court door when nothing less stops the loss. (6) Financial exploitation of an elder is a crime in most states — a police report with amounts and dates helps APS, the bank, and civil recovery for conversion, breach of fiduciary duty, or undue influence. Social Security benefit misuse goes to the Social Security Administration with a representative-payee change; legal aid and the local Area Agency on Aging are free doors. Never forge or backdate a power of attorney, will, or bank paper, and never type the elder full Social Security number, bank account number, or passwords here — last 4 digits only. Tell me who the elder is to you, who has access to the money, roughly how much is gone, and whether it is still happening, and I will organize the report with you; nothing sends or files without your exact approval.',
 'adult protective services':'Elder financial exploitation, general information only — not legal advice and not your deadline: (1) Safety first: if the elder is in immediate danger or a transfer is happening now, call 911. (2) Report to Adult Protective Services in the state where the elder lives — anyone can report, usually by phone or online, and reporter identity is confidential in most states. In a nursing home or assisted living, also contact the Long-Term Care Ombudsman, and the state Medicaid Fraud Control Unit if staff or billing are involved. (3) Call the bank or credit union fraud department the same day: flag suspected elder exploitation, ask about holds on suspicious withdrawals where state law allows, trusted-contact designation, and whether a power of attorney is being used outside its terms; get names and a reference number. Do not move money yourself or sign the elder name to anything without clear legal authority — self-help can look like the same exploitation on paper. (4) Build a dated paper timeline: statements showing each withdrawal, transfer, new payee, or changed beneficiary, power of attorney, deed, and will papers, check-routing changes, and messages showing isolation or pressure. (5) A power of attorney is not ownership: the agent must act in the elder interest and keep records, and a competent elder or a court can remove the agent. If capacity is in doubt, get a doctor capacity evaluation and an elder-law attorney; guardianship or conservatorship is the heavy court door when nothing less stops the loss. (6) Financial exploitation of an elder is a crime in most states — a police report with amounts and dates helps APS, the bank, and civil recovery for conversion, breach of fiduciary duty, or undue influence. Social Security benefit misuse goes to the Social Security Administration with a representative-payee change; legal aid and the local Area Agency on Aging are free doors. Never forge or backdate a power of attorney, will, or bank paper, and never type the elder full Social Security number, bank account number, or passwords here — last 4 digits only. Tell me who the elder is to you, who has access to the money, roughly how much is gone, and whether it is still happening, and I will organize the report with you; nothing sends or files without your exact approval.',
 'credit report error':'A credit report error, general information only — not legal advice and not your deadline: (1) Pull all three reports free at AnnualCreditReport.com (Equifax, Experian, TransUnion) and circle each wrong item — furnisher, account last 4 only, date, balance, status claimed versus what your records prove. Dispute each bureau that shows the error; it may appear on only one. (2) Dispute in writing with each bureau and directly with the furnisher reporting it: name the item, say exactly why it is wrong in one or two sentences, enclose copies (never originals) of proof such as a payoff letter or on-time statements, and ask for correction or deletion. Keep copies, mailing proof, and portal confirmations. (3) A bureau generally must investigate within 30 days (limited extensions exist, such as when you send more information mid-investigation), then tell you the result and provide an updated report if anything changed. Furnisher duties sharpen once the bureau forwards your dispute, so the bureau dispute matters even when the furnisher caused the error. (4) If it comes back verified and still wrong: ask in writing how it was verified and who was contacted, send proof the first dispute lacked, consider a brief consumer statement, and watch for reinsertion, which generally requires notice to you. (5) Escalate with paper in hand: CFPB complaint against bureau and furnisher, state attorney general consumer protection, and a consumer attorney — the Fair Credit Reporting Act allows actual damages, plus statutory damages and attorney fees for willful violations, so a denial or higher-rate letter showing harm is strong proof. (6) Honest limits: accurate negative information generally may report about seven years (bankruptcy longer), paying a collection does not erase accurate history by itself, and upfront-fee credit repair promising removal of accurate items is a classic scam. Never dispute accurate information as fraud or forge a payoff letter. Accounts you never opened are identity theft instead — freeze all three bureaus and use IdentityTheft.gov. Never type your full Social Security number or full account number here — last 4 digits only. Tell me which bureau, which item, and what proof you hold, and I will organize the dispute packet with you; nothing sends or files without your exact approval.',
 'credit report dispute':'A credit report error, general information only — not legal advice and not your deadline: (1) Pull all three reports free at AnnualCreditReport.com (Equifax, Experian, TransUnion) and circle each wrong item — furnisher, account last 4 only, date, balance, status claimed versus what your records prove. Dispute each bureau that shows the error; it may appear on only one. (2) Dispute in writing with each bureau and directly with the furnisher reporting it: name the item, say exactly why it is wrong in one or two sentences, enclose copies (never originals) of proof such as a payoff letter or on-time statements, and ask for correction or deletion. Keep copies, mailing proof, and portal confirmations. (3) A bureau generally must investigate within 30 days (limited extensions exist, such as when you send more information mid-investigation), then tell you the result and provide an updated report if anything changed. Furnisher duties sharpen once the bureau forwards your dispute, so the bureau dispute matters even when the furnisher caused the error. (4) If it comes back verified and still wrong: ask in writing how it was verified and who was contacted, send proof the first dispute lacked, consider a brief consumer statement, and watch for reinsertion, which generally requires notice to you. (5) Escalate with paper in hand: CFPB complaint against bureau and furnisher, state attorney general consumer protection, and a consumer attorney — the Fair Credit Reporting Act allows actual damages, plus statutory damages and attorney fees for willful violations, so a denial or higher-rate letter showing harm is strong proof. (6) Honest limits: accurate negative information generally may report about seven years (bankruptcy longer), paying a collection does not erase accurate history by itself, and upfront-fee credit repair promising removal of accurate items is a classic scam. Never dispute accurate information as fraud or forge a payoff letter. Accounts you never opened are identity theft instead — freeze all three bureaus and use IdentityTheft.gov. Never type your full Social Security number or full account number here — last 4 digits only. Tell me which bureau, which item, and what proof you hold, and I will organize the dispute packet with you; nothing sends or files without your exact approval.',
 'contractor deposit':'A contractor deposit with no work, general information only — not legal advice and not your deadline: (1) Freeze the record: signed contract or written estimate, every text, email, and voicemail, proof of each payment, promised start and finish dates, dated photos of the job site as it sits, and a log of every call and no-show. Do not discard defective work before documenting it. (2) Send one written cure-or-refund demand with proof of delivery: contract, amount paid, work promised versus work done, a firm date to return and complete properly or refund the unearned deposit, and a reply-by date. Do not pay more to restart work and do not sign a release under pressure. (3) Payment doors: credit-card payments may be disputable as services not rendered, with deadlines that can be short; debit and check routes are narrower, so ask the bank in writing; if a lender financed the job, notify the lender in writing that the work was not done. (4) Licensing and consumer doors: check the license your state or city requires, file with the state contractor licensing board and attorney general consumer protection with contract, payment proof, and demand letter attached, and ask about any contractor bond or recovery fund. Some states cap home-improvement deposits or require specific contract terms, so an oversized deposit or missing written contract can itself be a violation. A board can discipline a license but usually does not by itself refund you. (5) Small claims court fits deposit-sized claims: contract, payment proof, demand letter, photos, and another contractor written estimate to complete or repair; claim the unearned deposit plus provable extra cost to finish. Watch lien notices — an unpaid subcontractor or supplier may try to lien your home in some states, so keep payment records and ask for lien waivers on future payments. (6) A broken promise alone is usually civil; deposits taken from many people, fake licenses, or vanishing with the money can be criminal fraud worth a police report with the paper timeline. Never forge an invoice or contract, and never type your full bank account or card number here — last 4 digits only. Tell me the amount paid, what was promised, what work exists, and when the contractor last responded, and I will organize the demand packet with you; nothing sends or files without your exact approval.',
 'contractor took deposit':'A contractor deposit with no work, general information only — not legal advice and not your deadline: (1) Freeze the record: signed contract or written estimate, every text, email, and voicemail, proof of each payment, promised start and finish dates, dated photos of the job site as it sits, and a log of every call and no-show. Do not discard defective work before documenting it. (2) Send one written cure-or-refund demand with proof of delivery: contract, amount paid, work promised versus work done, a firm date to return and complete properly or refund the unearned deposit, and a reply-by date. Do not pay more to restart work and do not sign a release under pressure. (3) Payment doors: credit-card payments may be disputable as services not rendered, with deadlines that can be short; debit and check routes are narrower, so ask the bank in writing; if a lender financed the job, notify the lender in writing that the work was not done. (4) Licensing and consumer doors: check the license your state or city requires, file with the state contractor licensing board and attorney general consumer protection with contract, payment proof, and demand letter attached, and ask about any contractor bond or recovery fund. Some states cap home-improvement deposits or require specific contract terms, so an oversized deposit or missing written contract can itself be a violation. A board can discipline a license but usually does not by itself refund you. (5) Small claims court fits deposit-sized claims: contract, payment proof, demand letter, photos, and another contractor written estimate to complete or repair; claim the unearned deposit plus provable extra cost to finish. Watch lien notices — an unpaid subcontractor or supplier may try to lien your home in some states, so keep payment records and ask for lien waivers on future payments. (6) A broken promise alone is usually civil; deposits taken from many people, fake licenses, or vanishing with the money can be criminal fraud worth a police report with the paper timeline. Never forge an invoice or contract, and never type your full bank account or card number here — last 4 digits only. Tell me the amount paid, what was promised, what work exists, and when the contractor last responded, and I will organize the demand packet with you; nothing sends or files without your exact approval.',
 'auto repair':'An auto repair bill or a shop holding your car, general information only — not legal advice and not your deadline: (1) Line the paper up: signed written estimate or repair order, every authorization you gave or did not give, final itemized invoice, parts numbers, old parts, photos and odometer. Many states require a written estimate and your approval before work over the estimate, and return of replaced parts on request — ask your state rule by name. (2) Car held: ask in writing for the exact amount and the lien basis — a mechanic lien usually needs authorized work and proper notice, storage fees usually need notice too. Ask whether paying the undisputed part, paying under written protest, or posting a bond releases the car while you dispute the rest; write paid under protest, dispute preserved if you pay to get it back, and photograph condition and mileage at pickup. Do not take the car by force. (3) Work unauthorized, not done, or not fixed: second shop written inspection before more work, keep failed parts, one written demand with proof of delivery (estimate versus final, authorized versus billed, firm refund/redo/release date), and ask your card issuer in writing about a dispute deadline. (4) Doors: state attorney general consumer protection, any bureau of automotive repair or repair licensing office, local consumer protection, small claims for provable overcharge, storage, or rental. Never forge an estimate or invoice, and never type your full card, bank account, or full VIN here — last 4 digits only. Tell me the estimate, the final bill, what you authorized, and whether the shop still has the car, and I will organize the demand with you; nothing sends or files without your exact approval.',
 'mechanic holding car':'An auto repair bill or a shop holding your car, general information only — not legal advice and not your deadline: (1) Line the paper up: signed written estimate or repair order, every authorization you gave or did not give, final itemized invoice, parts numbers, old parts, photos and odometer. Many states require a written estimate and your approval before work over the estimate, and return of replaced parts on request — ask your state rule by name. (2) Car held: ask in writing for the exact amount and the lien basis — a mechanic lien usually needs authorized work and proper notice, storage fees usually need notice too. Ask whether paying the undisputed part, paying under written protest, or posting a bond releases the car while you dispute the rest; write paid under protest, dispute preserved if you pay to get it back, and photograph condition and mileage at pickup. Do not take the car by force. (3) Work unauthorized, not done, or not fixed: second shop written inspection before more work, keep failed parts, one written demand with proof of delivery (estimate versus final, authorized versus billed, firm refund/redo/release date), and ask your card issuer in writing about a dispute deadline. (4) Doors: state attorney general consumer protection, any bureau of automotive repair or repair licensing office, local consumer protection, small claims for provable overcharge, storage, or rental. Never forge an estimate or invoice, and never type your full card, bank account, or full VIN here — last 4 digits only. Tell me the estimate, the final bill, what you authorized, and whether the shop still has the car, and I will organize the demand with you; nothing sends or files without your exact approval.',
 'moving company':'A moving company holding your goods or breaking and losing things, general information only — not legal advice and not your deadline: (1) Line the paper up: written estimate (binding or non-binding), bill of lading, signed inventory, promised dates, payment proof, and the legal names of both the broker who sold the move and the carrier who has your goods, with any USDOT or state license number. (2) If the load is held for more money: demand in writing the exact amount, the contract line allowing it, where the goods are, and a delivery date. On an interstate non-binding estimate, federal rules generally let you pay 110 percent of the estimate at delivery and the rest within 30 days; a binding estimate is the price unless you agreed in writing to extras. Threats or cash-only refusal: local police non-emergency, civil standby or report, no force. If you pay to get essentials back, write paid under protest, dispute preserved, and never sign a blank form or a damage release at the truck. (3) At delivery, check the inventory before signing, note missing and damaged items on the delivery paper, photograph damage, and write subject to inspection for sealed boxes. (4) Damage and loss turn on the valuation coverage you chose — released value can be only a small amount per pound, full value protection pays more — file the written claim with photos and receipts promptly; interstate claims generally must be filed within 9 months. (5) Doors: carrier and broker in writing, FMCSA for an interstate move, the state moving regulator for an in-state move, state attorney general consumer protection, card issuer dispute in writing, then small claims for provable extra charges and loss. Tell me whether the move crossed a state line, what the estimate said, and what is being held, broken, or missing, and I will organize the demand packet with you; nothing sends or files without your exact approval.',
 'movers holding furniture':'A moving company holding your goods or breaking and losing things, general information only — not legal advice and not your deadline: (1) Line the paper up: written estimate (binding or non-binding), bill of lading, signed inventory, promised dates, payment proof, and the legal names of both the broker who sold the move and the carrier who has your goods, with any USDOT or state license number. (2) If the load is held for more money: demand in writing the exact amount, the contract line allowing it, where the goods are, and a delivery date. On an interstate non-binding estimate, federal rules generally let you pay 110 percent of the estimate at delivery and the rest within 30 days; a binding estimate is the price unless you agreed in writing to extras. Threats or cash-only refusal: local police non-emergency, civil standby or report, no force. If you pay to get essentials back, write paid under protest, dispute preserved, and never sign a blank form or a damage release at the truck. (3) At delivery, check the inventory before signing, note missing and damaged items on the delivery paper, photograph damage, and write subject to inspection for sealed boxes. (4) Damage and loss turn on the valuation coverage you chose — released value can be only a small amount per pound, full value protection pays more — file the written claim with photos and receipts promptly; interstate claims generally must be filed within 9 months. (5) Doors: carrier and broker in writing, FMCSA for an interstate move, the state moving regulator for an in-state move, state attorney general consumer protection, card issuer dispute in writing, then small claims for provable extra charges and loss. Tell me whether the move crossed a state line, what the estimate said, and what is being held, broken, or missing, and I will organize the demand packet with you; nothing sends or files without your exact approval.',
 'storage unit auction':'A storage unit auction, lockout, or lien sale, general information only — not legal advice and not your deadline: (1) Treat the sale date as the clock: get the rental agreement, payment ledger with late and lien fees itemized, and every default and auction notice with the address it was sent to. State self-service storage lien laws generally require a set default period, written notice, an itemized amount, and a chance to cure or redeem by paying before the sale — exact days and notice method are state law, so ask which statute and contract line they claim. (2) Demand in writing the exact amount to cure and stop the sale, the deadline, accepted payment methods, and written confirmation the auction is cancelled once paid; paying under written protest to save irreplaceable things is different from agreeing every fee was right. Wrong address, wrong amount, already paid, or active-duty military status: say so in writing with proof at once and ask legal aid about an emergency court order before the sale. Do not cut a lock or break in. (3) If already sold: demand the sale file — notices, advertisement, inventory, sale price, fees deducted, and any surplus owed to you — and ask how personal papers and photos were handled. Doors: facility owner in writing, state attorney general consumer protection, legal aid, small claims for wrongful sale or surplus. Nothing sends without your exact approval.',
 'storage unit':'A storage unit auction, lockout, or lien sale, general information only — not legal advice and not your deadline: (1) Treat the sale date as the clock: get the rental agreement, payment ledger with late and lien fees itemized, and every default and auction notice with the address it was sent to. State self-service storage lien laws generally require a set default period, written notice, an itemized amount, and a chance to cure or redeem by paying before the sale — exact days and notice method are state law, so ask which statute and contract line they claim. (2) Demand in writing the exact amount to cure and stop the sale, the deadline, accepted payment methods, and written confirmation the auction is cancelled once paid; paying under written protest to save irreplaceable things is different from agreeing every fee was right. Wrong address, wrong amount, already paid, or active-duty military status: say so in writing with proof at once and ask legal aid about an emergency court order before the sale. Do not cut a lock or break in. (3) If already sold: demand the sale file — notices, advertisement, inventory, sale price, fees deducted, and any surplus owed to you — and ask how personal papers and photos were handled. Doors: facility owner in writing, state attorney general consumer protection, legal aid, small claims for wrongful sale or surplus. Nothing sends without your exact approval.',
 'gym membership':'A gym that keeps charging after you cancelled, general information only — not legal advice and not your deadline: (1) Line the paper up: membership agreement (term, auto-renew, annual fee, early-termination fee, cancellation method), your cancellation proof with date and confirmation, and every statement line after that date (last 4 digits only here). Many states have health-club laws with cancellation rights for moving, medical reasons, or a closed facility — exact rights are state law, so ask which statute and contract line they claim. (2) Cancel again in a way that leaves proof, using the contract method plus one trackable method, and demand written confirmation the membership is closed, an itemized final balance, and that no further charges will be attempted; if a fixed term or notice period remains, get that end date and amount in writing. (3) Tell your bank or card issuer in writing that you revoke authorization for this merchant and dispute each post-cancellation charge, minding its deadline, and ask for a stop-payment or merchant block — a verbal promise from the gym is not enough. (4) Collections or credit report: demand an itemized balance and the contract and cancellation record behind it, and dispute in writing with the collector and each bureau reporting it, attaching your cancellation proof. Never forge or backdate a cancellation letter. Doors: gym corporate office in writing, billing company on the statement, state attorney general consumer protection, legal aid, small claims for provable post-cancellation charges. Nothing sends without your exact approval.',
 'gym':'A gym that keeps charging after you cancelled, general information only — not legal advice and not your deadline: (1) Line the paper up: membership agreement (term, auto-renew, annual fee, early-termination fee, cancellation method), your cancellation proof with date and confirmation, and every statement line after that date (last 4 digits only here). Many states have health-club laws with cancellation rights for moving, medical reasons, or a closed facility — exact rights are state law, so ask which statute and contract line they claim. (2) Cancel again in a way that leaves proof, using the contract method plus one trackable method, and demand written confirmation the membership is closed, an itemized final balance, and that no further charges will be attempted; if a fixed term or notice period remains, get that end date and amount in writing. (3) Tell your bank or card issuer in writing that you revoke authorization for this merchant and dispute each post-cancellation charge, minding its deadline, and ask for a stop-payment or merchant block — a verbal promise from the gym is not enough. (4) Collections or credit report: demand an itemized balance and the contract and cancellation record behind it, and dispute in writing with the collector and each bureau reporting it, attaching your cancellation proof. Never forge or backdate a cancellation letter. Doors: gym corporate office in writing, billing company on the statement, state attorney general consumer protection, legal aid, small claims for provable post-cancellation charges. Nothing sends without your exact approval.',
 'airline refund':'An airline cancelling your flight and refusing a cash refund, general information only — not legal advice and not your deadline: (1) Line the paper up: booking confirmation and ticket receipt (fare, taxes, bag and seat fees as separate lines), the cancellation or schedule-change notice with its timestamp, every rebooking offer and whether you accepted it, and the card statement line (last 4 digits only here). (2) Who cancelled decides: if the airline cancels, or significantly changes the flight (DOT generally: 3+ hour domestic shift, 6+ international, added connections, downgrade, different airport) and you choose not to travel or reject the alternative, you are generally entitled to an automatic refund to your original form of payment — not a voucher or credit unless you freely accept one. DOT timing is generally 7 business days for credit cards, 20 calendar days otherwise. A ticket booked 7+ days before departure and cancelled within 24 hours of booking is generally refundable in full too. If you cancel a nonrefundable ticket yourself outside those doors, a credit may be all the fare rule owes — ask which rule, by name. (3) Bag and seat fees for a service never provided are generally refundable on their own; keep bag tags and delivery times. (4) Demand in writing once: confirmation code, flight, who cancelled, that you did not accept the credit, exact amount by line, refund to original payment by the DOT deadline — and do not click-accept a credit if cash is what you want. (5) Deadline passes or they refuse: written card dispute before its deadline with the cancellation notice attached, DOT Aviation Consumer Protection complaint, state attorney general consumer protection, small claims for provable amounts. Bumped (denied boarding) and tarmac delays are separate DOT compensation lanes. Never forge a cancellation notice; nothing sends or files without your exact approval.',
 'flight cancelled refund':'An airline cancelling your flight and refusing a cash refund, general information only — not legal advice and not your deadline: (1) Line the paper up: booking confirmation and ticket receipt (fare, taxes, bag and seat fees as separate lines), the cancellation or schedule-change notice with its timestamp, every rebooking offer and whether you accepted it, and the card statement line (last 4 digits only here). (2) Who cancelled decides: if the airline cancels, or significantly changes the flight (DOT generally: 3+ hour domestic shift, 6+ international, added connections, downgrade, different airport) and you choose not to travel or reject the alternative, you are generally entitled to an automatic refund to your original form of payment — not a voucher or credit unless you freely accept one. DOT timing is generally 7 business days for credit cards, 20 calendar days otherwise. A ticket booked 7+ days before departure and cancelled within 24 hours of booking is generally refundable in full too. If you cancel a nonrefundable ticket yourself outside those doors, a credit may be all the fare rule owes — ask which rule, by name. (3) Bag and seat fees for a service never provided are generally refundable on their own; keep bag tags and delivery times. (4) Demand in writing once: confirmation code, flight, who cancelled, that you did not accept the credit, exact amount by line, refund to original payment by the DOT deadline — and do not click-accept a credit if cash is what you want. (5) Deadline passes or they refuse: written card dispute before its deadline with the cancellation notice attached, DOT Aviation Consumer Protection complaint, state attorney general consumer protection, small claims for provable amounts. Bumped (denied boarding) and tarmac delays are separate DOT compensation lanes. Never forge a cancellation notice; nothing sends or files without your exact approval.',
 'hotel charge':'A hotel charging you after a timely cancellation, or a disputed no-show fee, general information only — not legal advice and not your deadline: (1) Line the paper up: booking confirmation (rate, taxes, resort fees, prepaid or pay-at-property, exact cancellation deadline and time zone), cancellation number with timestamp, itemized folio, and card statement line (last 4 digits only here). (2) The clock decides: cancelled before the stated deadline, or the property could not honor the room, generally means demand a refund to the original form of payment and the exact policy line they claim; a prepaid nonrefundable rate or a late cancellation may genuinely control, so get that policy by name. Dispute a no-show fee, a double charge, and undisclosed fees line by line. (3) Find who charged you — property, brand, or booking site — demand an itemized folio and written refund confirmation, then dispute in writing with your card issuer before its deadline if they will not fix it. Doors: property and brand in writing, booking site, state attorney general consumer protection, small claims. Never forge a cancellation confirmation.',
 'hotel no-show fee':'A hotel charging you after a timely cancellation, or a disputed no-show fee, general information only — not legal advice and not your deadline: (1) Line the paper up: booking confirmation (rate, taxes, resort fees, prepaid or pay-at-property, exact cancellation deadline and time zone), cancellation number with timestamp, itemized folio, and card statement line (last 4 digits only here). (2) The clock decides: cancelled before the stated deadline, or the property could not honor the room, generally means demand a refund to the original form of payment and the exact policy line they claim; a prepaid nonrefundable rate or a late cancellation may genuinely control, so get that policy by name. Dispute a no-show fee, a double charge, and undisclosed fees line by line. (3) Find who charged you — property, brand, or booking site — demand an itemized folio and written refund confirmation, then dispute in writing with your card issuer before its deadline if they will not fix it. Doors: property and brand in writing, booking site, state attorney general consumer protection, small claims. Never forge a cancellation confirmation.',
 'rental car charge':'A rental car company charging you for damage you did not cause, or keeping your deposit, general information only — not legal advice and not your deadline: (1) Line the paper up: rental agreement and reservation (rate, taxes, fees, deposit or hold, fuel and mileage terms, add-ons accepted or declined), pickup and return condition reports with timestamps, your dated pickup and return photos of panels, wheels, glass, interior, odometer and fuel gauge, the final itemized receipt, and the card statement line (last 4 digits only here). (2) Make them prove each line in writing: for damage, the pre-existing-damage report, dated before-and-after photos, repair estimate or invoice, and how loss-of-use or administrative fees were calculated; for fuel, tolls, cleaning or extra days, gauge and odometer readings, toll records, photos, and the return timestamp against the agreement clock. No itemization means demand itemization, not proof you owe it. (3) Check coverage before paying: a damage waiver you bought, card rental coverage, or personal auto insurance may cover the claim — notify it promptly, keep the claim number, and do not admit fault for damage you did not cause. Some states limit rental damage, loss-of-use, or optional-product charges. (4) Demand in writing with proof kept: agreement number, pickup and return place and time, each disputed line and amount, why the paper does not support it, refund to the original form of payment or release of the hold by a date. (5) If refused, dispute the specific line with your card issuer as a billing error within the statement deadline with the paper attached; parallel doors are state consumer protection or attorney general, the airport authority for an airport counter, and small claims. Nothing is sent without your exact approval of the exact draft.',
 'rental car damage':'A rental car company charging you for damage you did not cause, or keeping your deposit, general information only — not legal advice and not your deadline: (1) Line the paper up: rental agreement and reservation (rate, taxes, fees, deposit or hold, fuel and mileage terms, add-ons accepted or declined), pickup and return condition reports with timestamps, your dated pickup and return photos of panels, wheels, glass, interior, odometer and fuel gauge, the final itemized receipt, and the card statement line (last 4 digits only here). (2) Make them prove each line in writing: for damage, the pre-existing-damage report, dated before-and-after photos, repair estimate or invoice, and how loss-of-use or administrative fees were calculated; for fuel, tolls, cleaning or extra days, gauge and odometer readings, toll records, photos, and the return timestamp against the agreement clock. No itemization means demand itemization, not proof you owe it. (3) Check coverage before paying: a damage waiver you bought, card rental coverage, or personal auto insurance may cover the claim — notify it promptly, keep the claim number, and do not admit fault for damage you did not cause. Some states limit rental damage, loss-of-use, or optional-product charges. (4) Demand in writing with proof kept: agreement number, pickup and return place and time, each disputed line and amount, why the paper does not support it, refund to the original form of payment or release of the hold by a date. (5) If refused, dispute the specific line with your card issuer as a billing error within the statement deadline with the paper attached; parallel doors are state consumer protection or attorney general, the airport authority for an airport counter, and small claims. Nothing is sent without your exact approval of the exact draft.',
 'cancelled concert refund':'A cancelled concert, game, or show with the refund refused or a credit forced on you, general information only — not legal advice and not your deadline: (1) Line the paper up: order confirmation (event, date, seats, face price and every fee as separate lines, and the ticket terms), the cancellation, postponement, or rescheduling notice with its timestamp, every refund, credit, or voucher offer and whether you accepted it, and the card statement line (last 4 digits only here). (2) Who cancelled decides: a cancelled event commonly means a refund to the original form of payment including fees under seller terms and state law — demand that refund and the exact term they claim allows credit only or kept fees, and do not click-accept a credit if cash is what you want. A postponed or rescheduled event may keep your ticket valid for the new date with a refund window that closes on a stated deadline, so act inside that window in writing. If the event is on and you simply cannot attend, the terms may genuinely control; ask about official resale or transfer options. (3) Find who took the money — venue, promoter, primary seller, or resale platform — because that merchant must reverse it, and hold a resale platform to its own cancelled-event guarantee in writing. (4) Demand in writing once: order number, event and date, who cancelled, exact amount by line including fees, refund to original payment by a date. (5) If refused, dispute in writing with your card issuer as a billing error before its deadline with the cancellation notice attached; parallel doors are state attorney general consumer protection and small claims. Never forge a ticket or confirmation; nothing sends or files without your exact approval.',
 'event ticket refund':'A cancelled concert, game, or show with the refund refused or a credit forced on you, general information only — not legal advice and not your deadline: (1) Line the paper up: order confirmation (event, date, seats, face price and every fee as separate lines, and the ticket terms), the cancellation, postponement, or rescheduling notice with its timestamp, every refund, credit, or voucher offer and whether you accepted it, and the card statement line (last 4 digits only here). (2) Who cancelled decides: a cancelled event commonly means a refund to the original form of payment including fees under seller terms and state law — demand that refund and the exact term they claim allows credit only or kept fees, and do not click-accept a credit if cash is what you want. A postponed or rescheduled event may keep your ticket valid for the new date with a refund window that closes on a stated deadline, so act inside that window in writing. If the event is on and you simply cannot attend, the terms may genuinely control; ask about official resale or transfer options. (3) Find who took the money — venue, promoter, primary seller, or resale platform — because that merchant must reverse it, and hold a resale platform to its own cancelled-event guarantee in writing. (4) Demand in writing once: order number, event and date, who cancelled, exact amount by line including fees, refund to original payment by a date. (5) If refused, dispute in writing with your card issuer as a billing error before its deadline with the cancellation notice attached; parallel doors are state attorney general consumer protection and small claims. Never forge a ticket or confirmation; nothing sends or files without your exact approval.',
 'subscription charge':'A subscription or free trial that keeps charging after you cancelled, or renews without the warning or consent you agreed to, general information only — not legal advice and not your deadline: (1) Line the paper up: signup terms or screen (price, trial length, renewal date and amount, cancellation method), any renewal reminder, your cancellation proof with date and confirmation, and every statement line after cancellation or trial end (last 4 digits only here). (2) Find who actually bills you — the merchant, an app store, or a payment service named on the statement line — because cancelling in an app does not always cancel app-store billing and deleting the app cancels nothing. Cancel at the biller and with the merchant in a way that leaves proof, and demand written confirmation the subscription is closed with no further charges. Federal law for online negative-option offers generally requires clear disclosure, informed consent, and a simple way to stop recurring charges, and many states add auto-renewal reminder and cancellation rules — exact rights are state law, so ask which term and law they claim allowed each charge. (3) Demand refund of post-cancellation or unconsented charges to the original form of payment, line by line; a no-refunds policy does not by itself prove a charge after cancellation was authorized. (4) Tell your bank or card issuer in writing that you revoke authorization for this merchant and dispute each post-cancellation charge as cancelled-recurring within its deadline, and ask for a stop-payment or merchant block. (5) Collections or credit report: demand the itemized balance and the consent and cancellation record behind it, and dispute in writing with the collector and each bureau. Never forge or backdate a cancellation confirmation. Doors: merchant and biller in writing, state attorney general consumer protection, legal aid, small claims. Nothing sends without your exact approval.',
 'gift card':'A gift card or prepaid card you bought or received legitimately that was drained before use, never activated, expired early, eaten by dormancy or maintenance fees, refused by the store, deactivated, or stranded when the store closed — general information only, not legal advice and not your deadline: (1) Paper first: keep the card, purchase receipt, any activation receipt, packaging, and a dated balance-check record; last digits only here, never the full code or PIN, because anyone with the full code can spend the balance. The retailer who sold the card is not always the issuer — a general-use prepaid card is issued by the bank or program manager on the back — so demand in writing from both, with proof of sending: activation, a replacement card, reversal of fees never disclosed, or a refund of the provable balance, plus the transaction history if it was drained before first use. (2) Federal gift-card rules generally restrict early expiry and dormancy fees on covered cards and many states go further, but exceptions exist and state law varies, so verify your card terms and state law rather than assuming the expiry or fees were lawful or unlawful. (3) Doors in order: written demand to issuer and retailer, your bank or card issuer if you paid by card, the state attorney general consumer protection office, a CFPB complaint for a prepaid or bank-issued card, an FTC report for deceptive practices, a bankruptcy claim if the store or issuer filed, and small claims for the provable balance. Never forge a receipt or activation record. Nothing sends without your exact approval.',
 'money order':'A money order, postal money order, or cashier\'s or certified check that was lost, stolen, never delivered, expired, or cashed on a forged signature, with replacement or refund refused — general information only, not legal advice and not your deadline: (1) Paper first: keep the purchaser receipt or stub, serial number, amount, payee name as written, and where and when you bought it; last digits of the serial only here, full serial to the issuer directly. The store that sold a money order is usually only the issuer agent, so a closed seller does not end it if the issuer still holds the money; a postal money order goes through the Postal Service and a cashier\'s check through the issuing bank. (2) Ask the issuer in writing for a trace: was it cashed, when, and by whom. Cashed on a forged endorsement: demand a copy front and back, file the issuer forgery affidavit, and make a police report. Never cashed: get the replacement or refund claim form and every requirement in writing — fees, stop-payment or indemnity bond, and waiting periods come from issuer terms and state law, so get the rule by name rather than assuming a refusal was lawful or unlawful. Expired or stale with fees never disclosed: demand the exact term you agreed to, and check your state unclaimed-property office for old uncashed instruments. (3) Doors in order: written demand to issuer and seller with the receipt attached, Postal Service and Postal Inspectors for a postal money order, CFPB or bank regulator for a bank-issued check, state money-transmitter regulator and state attorney general consumer protection office, police for theft or forgery, unclaimed property, and small claims for the provable amount. Never forge a receipt or endorsement. Nothing sends without your exact approval.',
 'payment scam':'Money you were tricked into sending yourself — Zelle, Venmo, Cash App, PayPal, a wire, gift-card codes read to a caller, crypto, a money order — general information only, not legal advice and not your deadline: (1) Stop sending: no more money, codes, or remote access to anyone about this, and treat any recovery offer demanding an upfront fee as a second scam; real banks and agencies do not demand gift cards, wire, crypto, or secrecy. (2) The recall clock runs first: call the sending bank or payment app fraud line now, say plainly you were induced by fraud, ask for an immediate recall or reversal request to the receiving institution, a fraud claim number, and the exact written-dispute deadline and address, then confirm in writing. A payment you pressed send on is usually treated differently from one you never authorized, so if the first answer is no, escalate in writing with the deception facts and ask what fraud-induced-payment policy or rule they applied — never mislabel it unauthorized if you sent it. Gift cards: call the issuer on the card or receipt at once to freeze any unspent balance. Wire: ask for a recall plus the transfer reference. Crypto: save wallet addresses and transaction IDs; anyone guaranteeing recovery is lying. (3) Freeze the record: chats, ads, listings, profiles, phone numbers, receipts, confirmation numbers, and a timeline of the exact pressure words; last 4 digits only here, never full codes, PINs, or passwords. (4) Report for the paper trail: local police, FTC at ReportFraud.ftc.gov, FBI IC3 at ic3.gov for online or wire scams, state attorney general consumer protection, and CFPB if the bank or app will not investigate or explain a denial in writing. (5) Change passwords from a clean device, turn on two-factor, remove remote-access apps, and freeze credit if you gave identity details. Nothing sends without your exact approval.',
 'tax preparer':'A tax preparer who filed your return wrong, invented income or dependents, kept or diverted your refund, charged fees never disclosed, or never signed the return or entered a PTIN — general information only, not legal advice and not your deadline: (1) Paper first: get the copy of the return exactly as filed, the preparer name and PTIN, the fee agreement and payment proof, and where the refund was routed, last digits only here and never a full Social Security or bank account number in chat. A paid preparer generally must sign, enter a PTIN, and give you a copy; refusing to sign, cash only, a promised bigger refund, a fee based on refund size, signing a blank return, or a refund routed to an account you do not control are ghost-preparer warning signs. (2) The taxpayer who signed stays answerable to the IRS even when the preparer erred, so answer any IRS notice by the date printed on it and fix a wrong return with an amended return from real records, using a credentialed preparer, a Low Income Taxpayer Clinic, or the Taxpayer Advocate Service if stuck. (3) Doors: written demand to the preparer for records, undisclosed fees, and any refund held beyond an agreed fee; IRS Form 14157 for preparer misconduct, Form 14157-A where preparer fraud affected your return or refund, Form 14039 if your identity was used; the IRS Office of Professional Responsibility for a credentialed preparer, the state board of accountancy for a CPA, the state attorney general consumer protection office, the FTC, police for a stolen refund, and small claims or a tax or consumer attorney. Clocks vary and none is invented here. Nothing sends without your exact approval of the exact draft.',
 'car accident':'A car accident where another driver hit you — injury, damage, an insurer lowball or denial — general information only, not legal advice and not your deadline: (1) Medical care first: if you are hurt or pain is growing, get checked now and tell the provider it was a crash; treatment gaps are used against injury claims, and never exaggerate symptoms or forge a bill or report. (2) Freeze the record: police report number and how to get the report, photos of both cars, plates, damage, lights and signs, dashcam or nearby camera locations before footage is overwritten, the other driver and insurer details from the exchange, witness names and numbers, and your dated timeline. (3) Notify your own insurer promptly even when the other driver was at fault, and ask in writing what your own coverages pay regardless of fault — medical payments or PIP where your state has it, collision, rental, and uninsured or underinsured motorist coverage if the other driver has no insurance or too little; those deadlines can be short. (4) The other driver insurer is not your insurer: you generally do not have to give them a recorded statement or sign a broad medical release to open the claim, and a quick check with a release ends the injury claim even if pain shows up later; car damage and bodily injury are separate claims, so read every release line and do not let a repair settlement release the injury side. (5) Keep bills, lost-work records, estimates, and rental receipts; demand decisions in writing with the exact facts and policy language relied on, then a written demand with report, photos, and bills, a state insurance department complaint, legal aid or a personal-injury attorney review (many free, contingency common, fee and costs in writing), and small claims for provable property amounts. The filing clock is state-set and comparative-fault rules differ by state, so get reviewed this month. Never type a full policy, license, or Social Security number here — claim number, dates, amounts, last 4 digits only. Nothing sends without your exact approval.',
 'medical error':'A medical or pharmacy error — wrong medication or dose, wrong-site surgery, wrong tooth, misdiagnosis — general information only, not legal advice and not your deadline: (1) Safety first: if you took a wrong drug or symptoms are worsening, get medical care now and tell the team exactly what happened; do not stop or double medication on your own to compensate. (2) Preserve the pill bottle and remaining pills with the label, prescription and pharmacy receipt, discharge and consent papers, and dated photos; write your timeline now — who, where, dates, exact words. (3) Request complete records in writing from the pharmacy, provider, and facility (fill history, chart notes, operative report, imaging, labs) and keep proof of the request; an early complete copy matters, and never alter or forge a record or label. (4) A bad outcome alone does not prove malpractice — whether care fell below the standard and caused the harm usually takes an independent medical expert, and many states require pre-suit notice, an expert affidavit, or a review panel, with filing deadlines often shorter than ordinary injury cases and some damages capped, so get a medical-malpractice attorney or legal aid review this month; many review free on contingency, ask fees and costs in writing. (5) Doors without a lawsuit: facility patient advocate or risk management in writing, the state licensing board (medical, pharmacy, or dental), state health department for a facility, and your insurer for bills that followed; a surprise or balance bill alone is its own billing case. Do not sign a settlement, release, or refund agreement or give their insurer a recorded statement before review — a quick refund can waive the injury claim. Never type your full member ID, Social Security number, or full medical records here — dates, amounts, last 4 digits only. Nothing sends without your exact approval.',
 'online order':'An online order that never arrived or never shipped and the store, seller, or marketplace will not refund you, general information only — not legal advice and not your deadline: (1) Line the paper up: order confirmation with order number, item, every amount line including shipping and tax, and the promised ship or delivery date, tracking history screenshots (a label created with no carrier movement is evidence, not delivery), every seller message, and the statement line, last 4 digits only here. (2) Name who took the money — store, third-party seller, or marketplace — because that merchant must refund it, and hold a marketplace to its buyer-guarantee inside its claim window in writing; a carrier claim is usually the shipper to file, so do not accept being bounced to the carrier alone. (3) Demand once in writing by a date: cancel and refund in full including shipping to the original form of payment. The federal Mail, Internet, or Telephone Order Merchandise Rule generally requires shipping by the time stated or within 30 days if none was stated, and if the seller cannot, offering you the choice to cancel for a prompt full refund; a delay notice is a choice to answer in writing, and a no-refunds policy does not by itself prove keeping money for goods never delivered was agreed — do not click-accept store credit if cash is what you want. (4) If refused or ignored, dispute in writing with your credit-card issuer as a billing error for goods not delivered before its deadline, generally within 60 days after the statement showing the charge was sent, attaching confirmation, tracking, and your demand; debit and payment-app rights differ, so ask in writing what non-delivery claim and deadline apply, and never mislabel a purchase you made as unauthorized. (5) Marked delivered but nothing here: check the order address, delivery photo and location scan, ask the carrier for a trace and the seller to reship or refund, and report porch theft to police only on facts you actually have. Never forge tracking or a receipt. Doors: seller and marketplace in writing, card issuer, state attorney general consumer protection, FTC at ReportFraud.ftc.gov, legal aid, small claims. Nothing sends without your exact approval.',
 'bank account error':'An unauthorized transfer or withdrawal from your checking or savings account, a bank error the bank will not fix, overdraft fees it will not refund, an ATM that took your deposit or shorted your cash, or your own bank freezing your account with no explanation, general information only — not legal advice and not your deadline: (1) Line the paper up: the statement showing each disputed line with date and amount (last 4 digits only here, never a full account number, PIN, or password), when you first noticed it, every call with date, name, and claim number, and any denial letter. (2) Give error notice fast, in writing, to the error-resolution address on your statement, not only by phone: for consumer checking, savings, and debit-card accounts, federal Regulation E generally protects unauthorized transfers and bank errors, protection is strongest when you report quickly (within 2 business days of learning of a lost or stolen access device, and generally within 60 days after the statement showing the error was sent), and the bank generally must investigate within 10 business days or provisionally credit the amount while it takes up to 45 days, longer for new accounts and some transactions. Ask for the claim number, whether provisional credit was issued, and the exact investigation end date; if denied, demand in writing the documents and facts relied on and ask for reinvestigation. (3) Overdraft fees: ask for the fee schedule and agreement line allowing each fee, whether you opted in to debit-card overdraft coverage, and the posting order that multiplied one purchase into many fees, and demand a courtesy reversal of the cascade in writing; set low-balance alerts and consider opting out so the next cascade cannot eat rent money. (4) Bank freeze or closure: demand in writing which it is — a court levy or garnishment (its own exemption-claim clock), a suspected-fraud hold, or the bank own decision — plus the exact release condition and date and when any remaining balance check will be mailed; if exempt money like Social Security is trapped, say so in writing at once, and never try to dodge a real court levy. Never forge or alter a bank statement. Doors: the bank error-resolution address in writing, a Consumer Financial Protection Bureau complaint, the bank primary regulator (OCC, FDIC, Federal Reserve, NCUA, or state banking department), state attorney general consumer protection, legal aid, small claims. Nothing sends without your exact approval.',
 'bankruptcy':'Bankruptcy / debt-relief filing, general information only — not legal advice and not your deadline: (1) Filing generally triggers the automatic stay, pausing most collection calls, lawsuits, wage garnishments, bank levies, repossessions, and foreclosure sales at once; child support, many tax actions, criminal cases, and some evictions are exceptions, the court can lift the stay, and repeat filings can shrink it, so timing is an attorney call. (2) Chapter 7 versus Chapter 13: Chapter 7 generally liquidates non-exempt property and discharges most unsecured debts like credit cards and medical bills in months if you qualify, including an income means test; Chapter 13 is generally a three-to-five-year court repayment plan that can catch up mortgage or car arrears and keep property Chapter 7 might sell. Exemptions for home equity, car, household goods, tools, and retirement differ sharply by state — no invented dollar limits here. (3) Some debts generally survive: child support and alimony, most student loans, many recent taxes, court fines, and fraud or drunk-driving injury debts; secured liens stay on the house or car even when personal liability is discharged, and co-signers are generally unprotected in Chapter 7. (4) Required steps and traps: approved credit counseling before filing, a debtor-education course after, honest sworn schedules of every asset, debt, income source, and recent transfer, and a meeting of creditors under oath. Never hide, transfer, or give away assets, run up charges you do not intend to repay, drain protected retirement accounts to pay dischargeable cards, or forge any paper — concealment can cost the discharge and the property. (5) If a creditor keeps calling, garnishing, or repossessing after you filed, or collects a discharged debt, log dates, amounts, and exact words and tell your attorney or the bankruptcy court promptly; willful stay and discharge violations can be sanctioned. Price written settlements, nonprofit credit counseling, and garnishment exemption claims before filing too. Doors: legal aid or a bankruptcy attorney with the fee in writing, the bankruptcy clerk for forms and fee-waiver information, approved credit counseling. Never type a full Social Security or account number here — last 4 digits only.',
 'warranty denial':'A denied, voided, or not-honored warranty claim, general information only — not legal advice and not your deadline: (1) Get the denial in writing: claim number, the specific reason claimed (wear and tear, misuse, missed maintenance, aftermarket part, independent repair), and the exact warranty or service-contract clause relied on. A phone "not covered" with no clause is not an answer. Line up the receipt and purchase date, warranty term, the date the defect was first reported, and every repair attempt with days out of service — a defect reported inside the term generally does not vanish because the repair finished after it. (2) Read the promise against the denial: parts versus labor, powertrain or sealed-system limits, and plain exclusions. An extended service contract is its own contract with its own administrator and claim rules, not the manufacturer warranty. (3) Federal floor: the Magnuson-Moss Warranty Act generally requires honoring a written warranty without unreasonable conditions and, for many consumer products, bars voiding coverage merely for using an independent repairer or non-branded parts unless the warrantor proves that service or part caused the failure — "another shop touched it, warranty void" needs causation proof. State consumer-protection law and, for vehicles, lemon law add doors and clocks. (4) Demand once in writing by a date — repair, replace, or refund as promised — citing claim number, defect, first-report date, and clause, copies only, proof of sending kept. Ask for manufacturer customer-care or supervisor review and any informal dispute program named. Do not authorize a paid teardown, sign a final release or goodwill settlement, or discard the failed part or product before photographing the defect and labels. Never forge or backdate a receipt, maintenance record, or mileage, and be honest about modifications and accidents. (5) Doors: written appeal to manufacturer or administrator, the retailer, BBB or the named dispute program, state attorney general consumer protection, FTC for a pattern, legal aid or a consumer attorney (fee-shifting can apply under Magnuson-Moss and state law), small claims. Keep paying any loan while you fight. Never type a full serial, VIN, or account number here — last 4 digits only.',
 'wrongful death':'A wrongful-death claim after a family member is killed or dies through another’s negligence or wrongdoing, general information only — not legal advice and not your deadline: (1) Who may file is state law and narrower than most families expect: in many states only the personal representative or executor of the estate may bring the claim, for the spouse, children, or parents the statute names, so opening an estate may be a required first step; some states let a spouse or next of kin file directly. Verify your state’s list before anyone signs or files, and expect court approval for a settlement involving minor children. (2) Two claims often travel together: wrongful death covers the family’s losses — funeral costs, lost income and support, lost companionship — while a survival action covers what the person who died could have claimed while alive, such as medical bills and conscious pain and suffering. Which categories count, and whether a damages cap applies (medical-malpractice caps are the common example), is state law, never a national number. (3) Clocks: the deadline commonly runs from the date of death and is often shorter than families assume; a claim against a government body or public hospital usually needs a formal notice of claim on a much shorter clock; a criminal case against a drunk or reckless driver does not pause the civil clock. (4) Preserve proof early: police or incident report, photos and video, vehicles and event-data recorders, trucking logs, the defective product, complete medical records, death certificate, autopsy or toxicology if any, witness names, proof of earnings and support — ask in writing, with proof of sending, that they be preserved. (5) Do not sign a quick insurance release, give a recorded statement, or accept a check marked final until you know every claim it ends, every beneficiary it binds, and every lien against it, because health insurers, Medicare or Medicaid, and hospitals often claim repayment from a settlement. A death at work may bring workers’ compensation death benefits and usually limits suing the employer, but a negligent third party can still be its own claim. Doors: wrongful-death attorney review (contingency review is common; get the percentage and costs in writing), legal aid, probate clerk for estate forms, victim advocate where a crime is charged. Never forge or backdate a death certificate or record. Never type a Social Security number here — dates, amounts, last 4 digits only.',
 'data breach':'A data breach exposing your Social Security number, medical records, or financial information, general information only \u2014 not legal advice and not your deadline: (1) Preserve the breach letter and envelope or email header, the arrival date, which data types it says were exposed, and the credit-monitoring enrollment deadline printed in the letter \u2014 that deadline comes from the letter, not a national rule. (2) Freeze your credit at all three bureaus \u2014 Equifax, Experian, and TransUnion \u2014 separately; a freeze at one does not freeze the others. A fraud alert only asks creditors to verify identity harder and does not block report access the way a freeze does, so the freeze is the stronger default when a Social Security number was exposed. Pull your free credit reports and dispute accounts you never opened in writing. (3) Match protection to exposure: Social Security number taken means get an IRS Identity Protection PIN (IP PIN) against fraudulent tax returns; medical records exposed means request your records and explanation-of-benefits statements and check for treatment or claims that are not yours; bank information exposed means call the bank on the number on your card about new account numbers and alerts, and change reused passwords. (4) Breach-notification timing and state attorney general notification duties vary by state and data type \u2014 ask the company in writing when the breach was discovered, when you were notified, which law governed, and whether the attorney general was notified. Monitoring only alerts after misuse; it does not prevent it, and enrolling should not require signing a release or class-action waiver \u2014 read before you click, and if a class action arrives, the opt-out deadline is on the court notice itself. Doors: company breach contact in writing, state attorney general, FTC identity-theft report if accounts were opened, bank and insurer fraud units, legal aid or a consumer attorney, small claims for provable losses. Never forge a breach letter or loss record. Never type a full Social Security number here \u2014 dates, amounts, last 4 digits only.',
 'mechanics lien':'A construction or mechanic\u2019s lien on a home — a contractor, subcontractor, or supplier records a claim against the property for unpaid work or materials, threatens one, or will not sign a lien waiver — general information only, not legal advice and not your deadline: (1) A lien is a recorded claim against the property, not proof by itself that you personally owe the amount, and not a foreclosure yet: generally the claimant must sue to foreclose the lien within a state-law deadline or it expires, and the preliminary-notice, recording, and suit periods are strict and differ by state, so calendar every date from the documents and never from memory. (2) Get the first paper: the recorded lien or claim of lien from the county recorder or register of deeds (claimant, amount, property description, first and last work or material dates, who hired the claimant), every preliminary notice or notice of intent to lien with its envelope, your contract and change orders, payment proof, signed lien waivers, and photos of finished, unfinished, and defective work. (3) Validity is a paper test: required notice given on time, lien recorded inside the window after last work, itemized amount for work or materials actually furnished to this property, license where state law requires one; work never done, materials never delivered, and defective work are offsets to name in writing. (4) Paying the general contractor in full does not automatically erase a subcontractor or supplier lien in every state, so do not pay twice blindly: demand in writing that the contractor resolve it and the claimant substantiate it, hold any remaining contract balance, get lien waivers from the contractor and every sub and supplier before final payment, and pay a claimant directly only against a signed, recordable release in hand. (5) A recorded lien can block a sale or refinance: notify your mortgage or construction lender and title insurer in writing, ask about bonding off the lien where state law allows (a bond substitutes for the property and frees the title while the dispute continues) or a court petition to discharge an invalid or expired lien, and keep paying your mortgage meanwhile. If a lien foreclosure suit is served, that summons carries a court answer deadline — a construction or real-estate attorney review that same week is the door, with the licensing board and state attorney general consumer protection beside it. Never forge or backdate a lien waiver, and never type a full account or loan number here — dates, amounts, last 4 digits only. Tell me who filed or threatened the lien, the amount, whether you paid the contractor, and what paper you hold, and I will organize the route with you; nothing sends or files without your exact approval.',
 'neighbor tree':'A neighbor tree falling on your property, general information only — not legal advice and not your deadline: (1) Safety first — a tree on power lines or leaning on a structure means stay clear and call 911 or the utility; photograph everything before cleanup and tarp openings to stop more damage. (2) The honest split: a healthy tree downed by a storm is usually your own homeowners insurance for house and fence and auto comprehensive for a car, whoever owned the tree. Neighbor liability usually needs negligence — a dead, rotting, or leaning tree the owner knew or should have known about and ignored — so any prior warning you sent, with proof, is the proof that decides it, and state rules vary. (3) Open your own claim promptly anyway; your insurer can pursue the neighbor insurer itself if negligence is there. Send the neighbor a short written notice with estimates and ask them to forward it to their homeowners liability insurer. For a still-standing hazard tree, written notice plus a dated arborist opinion creates the record, and code enforcement or the HOA may have a hazard process. (4) Overhanging branches and roots can usually be trimmed back to your line at your cost, but do not enter their lot, cut the trunk, or kill the tree, and check protected-tree ordinances; a boundary tree is usually co-owned. If they cut your tree without permission, a survey and arborist valuation carry it, and some states enhance damages for wrongfully cut trees. (5) Never retaliate on their tree or forge an arborist report or warning letter. ELF sends and files nothing without your exact approval, and ELF is not a licensed lawyer.',
 'boundary easement':'A neighbor fence, shed, or structure over your property line, or a blocked easement or shared driveway, general information only — not legal advice and not your deadline: (1) Survey before argument: a fence, mowed strip, or online parcel map does not prove the line — your deed and recorded plat plus a licensed surveyor staking the corners is the proof, with photos of stakes beside the structure. Do not tear down, move, or damage the fence or gate yourself and never move survey pins; self-help can make you the wrongdoer, and police usually call the line a civil matter. (2) An encroachment crosses the line onto your land; an easement is a recorded or long-established right to cross another lot, and blocking a shared driveway or access road with a gate or lock is its own wrong. Long open use can ripen into prescriptive easement or adverse-possession claims after state-specific years, so object in writing now rather than waiting, and ELF will not invent your clock. (3) After the survey, send a short written notice with proof of sending naming what crosses or blocks and what you ask, check permits, setbacks, and HOA rules for a code-enforcement door, and say plainly if access to your home is fully blocked. (4) Doors: written notice, code enforcement or HOA, free community mediation where offered, title insurer if the defect predates your purchase, then a real-estate attorney or court to declare the boundary, eject the encroachment, or restore access; small claims covers money losses but usually cannot order a fence moved. Any boundary agreement should be written, signed, and recorded. Never forge a survey or deed. ELF sends and files nothing without your exact approval, and ELF is not a licensed lawyer.',
 'complaint':'A complaint that lands: one page of facts in time order, exact quotes, exhibits numbered, witnesses named, what you want (investigation, viewing, written findings), sent to the legitimate door for that layer, copy kept. I build that packet with you — nothing sends without your exact approval.'
};
/* Statement-source integrity: a second-hand report ("my neighbor
   told me the officer hit a tenant — I did not see it") is NOT the
   user's firsthand fact, and a hypothetical ("what if an officer
   hit me?") is not an event at all. Second-hand reports go in their
   own ledger with attribution kept, issues they raise are labeled
   possible/unverified, and the packet never presents them as the
   user's own observation — the proof that carries them is the
   direct witness/victim's own statement. A direct order to the user
   ("officer told me to leave") is firsthand, not second-hand. An
   explicit "I saw it myself" upgrades; an explicit "I did not see
   it" downgrades an earlier filing to reported-only. */
var REPORT_PLACEHOLDER='Second-hand report (not witnessed by user) — see source ledger';
function isHypothetical(t,raw){
 return /^(what if|suppose|imagine|hypothetically|in theory)\b/.test(t)
  ||(/\bwhat if\b/.test(t)&&/\?/.test(raw))
  ||(/^if\b/.test(t)&&/\b(would|could|should)\b/.test(t)&&/\?/.test(raw));}
function sourceKind(t,raw){
 var explicitNot=/\b(i|we) (did not|didn't|do not|don't|was not|wasn't|were not|weren't|never) (see|hear|witness)\b|\b(i|we) (was|were) not (there|present)\b|\bnot (there|present) (myself|when it happened)\b|\b(i|we) (only|just) heard (about|of) it\b/.test(t);
 var second=explicitNot
  ||/\b(told|reported to) (me|us) that\b|\b(said|says) to (me|us) that\b|\baccording to\b|\b(heard|learned|got word) (it )?from\b|\bheard about it from\b/.test(t)
  ||/\b(neighbor|tenant|renter|roommate|friend|sister|brother|mother|father|wife|husband|witness|victim|landlord|boss|coworker) (told me (that|the|a|an|he|she|they|it|about)|said|says|reported|texted me)\b/.test(t)
  ||/\b(he|she|they) told me (that|the|a|an|he|she|they|it)\b/.test(t)
  ||/\b(people|everyone|somebody|someone) (is |are )?saying\b|\brumor has it\b|\bword is that\b/.test(t)
  ||/^[A-Z][a-z]+ (told me|said|says|reported) (that|the|a|an|he|she|they)\b/.test(String(raw||''));
 var first=/\b(i|we) (saw|heard|witnessed|recorded) (it|that|him|her|them|the)\b|\bi saw it myself\b|\b(i|we) (was|were) there\b|\bhappened to me\b|\bin front of me\b|\btold me to\b|\bsaid to me\b/.test(t)
  &&!explicitNot;
 return{secondhand:second,explicitNotWitnessed:explicitNot,firsthand:first,
  hypothetical:isHypothetical(t,raw)};}
function reportsOnly(st){return !!((st.reports||[]).length&&!st.firsthand);}
function directStatementCue(t){
 return /\b(gave|wrote|signed|sent me|handed me) (a |her |his |their |the )?(written )?(witness |victim )?statement\b/.test(t)
  &&!/\b(i|we) (gave|wrote|signed)\b/.test(t)
  ||/\bi have (her|his|their) (written )?statement\b/.test(t);}
function sourceReport(st){
 var reps=st.reports||[];
 if(!reps.length)return '';
 var iss=ISSUES.filter(function(i){return (st.reportIssues||[]).indexOf(i.id)>-1;});
 return 'Source ledger — second-hand report(s), attribution kept, NOT your firsthand observation:\n'
  +reps.map(function(r){return '• "'+String(r.text).slice(0,220)+'"';}).join('\n')
  +(iss.length?'\n• Issues possibly raised by the report (unverified until a direct witness/victim confirms): '
    +iss.map(function(i){return i.name;}).join('; ')+'.':'')
  +'\n• Direct witness/victim statement: '+(st.directStatement
    ?'in hand on your report — that is what carries this, keep the original.'
    :'NOT in hand yet — get who directly saw/heard it to give their own words (name, date, exact acts/quotes); a packet must keep the attribution and never present this as something you saw.');}
/* Certainty integrity: a hedged clause ("I think the officer
   refused...", "maybe Ana heard it", "not sure I have video",
   "might have been Monday") is NOT a settled fact. It goes in an
   uncertainty ledger in the user's own hedged words, spots issues
   only as possible, and never fake-fills witnesses/evidence/when.
   Definite clauses in the same message still file normally.
   Resolution is the user's: check/confirm it ("I checked, it was
   Monday"), or explicitly keep it hedged ("leave it uncertain") so
   any packet states it as belief, never as fact. Approximate
   wording alone ("around 9 pm") is honest precision, not a hedge. */
var UNCERTAIN_PLACEHOLDER='Uncertain account (not confirmed) — see uncertainty ledger';
var HEDGE_RE=/\b(i think|i believe|i guess|i suppose|maybe|might|probably|possibly|pretty sure|not sure|unsure|not certain|uncertain|don'?t know if|do not know if|not sure if)\b/;
function hedgeClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+|,\s+|\s+but\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .filter(function(pc){return HEDGE_RE.test(norm(pc));});}
function uncertainCue(pc){
 var t=norm(pc);
 return spotIssues(t).found.length>0
  ||/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tonight|yesterday|\d{1,2}\s*(am|pm)|\d{1,2}\/\d{1,2})\b/.test(t)
  ||/\b(witness|witnesses|heard|saw|was there|texts?|screenshots?|video|photos?|recording|bodycam|evidence|proof)\b/.test(t)
  ||/\$\s?\d|\b\d[\d,]* dollars\b/.test(t)
  ||/\b(officer|police|landlord|tenant|renter|boyfriend|girlfriend|neighbor|boss|husband|wife|roommate|house|home|room|yard|street|work)\b/.test(t);}
function openUncertain(st){return (st.uncertain||[]).filter(function(e){return !e.resolved;});}
function uncertainOnly(st){
 return openUncertain(st).length>0
  &&(!st.facts.what||st.facts.what===UNCERTAIN_PLACEHOLDER);}
function fileUncertain(st,pieces){
 st.uncertain=st.uncertain||[];st.uncertainIssues=st.uncertainIssues||[];
 var added=0;
 pieces.forEach(function(pc){
  if(!st.uncertain.some(function(e){return norm(e.text)===norm(pc)&&!e.resolved;})){
   st.uncertain.push({text:pc.slice(0,300)});added++;}
  spotIssues(norm(pc)).found.forEach(function(i){
   if(st.issues.indexOf(i.id)<0&&st.uncertainIssues.indexOf(i.id)<0)
    st.uncertainIssues.push(i.id);});});
 if(added&&st.draftExact)delete st.draftExact;
 return added;}
function uncertaintyReport(st){
 var led=st.uncertain||[];
 if(!led.length)return '';
 var iss=ISSUES.filter(function(i){return (st.uncertainIssues||[]).indexOf(i.id)>-1
  &&st.issues.indexOf(i.id)<0;});
 return 'Uncertainty ledger — your hedged words, NOT confirmed facts:\n'
  +led.map(function(e){return '• "'+String(e.text).slice(0,220)+'"'
   +(e.resolved==='kept-hedged'?' [kept hedged by your word — any packet states it as belief, not fact]'
     :e.resolved?' [resolved: '+e.resolved+']':' [NOT confirmed]');}).join('\n')
  +(iss.length?'\n• Issues possibly raised (unverified until confirmed): '
   +iss.map(function(i){return i.name;}).join('; ')+'.':'')
  +(openUncertain(st).length
   ?'\n• To settle: check the source (texts, photos, calendar, the witness) and tell me "I checked, ..." with what controls — or say "leave it uncertain" and any packet keeps the hedge exactly.'
   :'');}
function cleanupUncertain(st){
 if(!(st.uncertain||[]).length){
  if(st.facts&&st.facts.what===UNCERTAIN_PLACEHOLDER)delete st.facts.what;
  if(st.uncertainIssues)delete st.uncertainIssues;}}
function resolveUncertain(st,raw,mode){
 var open=openUncertain(st);if(!open.length)return 0;
 if(mode==='kept-hedged'){
  open.forEach(function(e){e.resolved='kept-hedged';});
  if(st.draftExact)delete st.draftExact;
  return open.length;}
 var words=targetWords(raw),matched=open.filter(function(e){
  var ew=targetWords(e.text),et=norm(e.text),rt=norm(raw);
  /* confirming a weekday/time settles every hedged weekday/time —
     "not sure Tuesday, might be Monday" is one question */
  if(weekdaysIn(rt).length&&weekdaysIn(et).length)return true;
  if(timesIn(rt).length&&timesIn(et).length)return true;
  return words.some(function(w){return w.length>=3&&ew.indexOf(w)>-1
   &&['checked','confirmed','sure','definitely','calendar'].indexOf(w)<0;});});
 var settle=matched.length?matched:(raw.length<60?open:[]);
 settle.forEach(function(e){e.resolved='confirmed: '+String(raw).slice(0,140);});
 if(settle.length&&st.draftExact)delete st.draftExact;
 /* confirmed issues leave the possible-only list once spotted for real */
 st.uncertainIssues=(st.uncertainIssues||[]).filter(function(id){
  return st.issues.indexOf(id)<0
   &&openUncertain(st).some(function(e){
    return spotIssues(norm(e.text)).found.some(function(i){return i.id===id;});});});
 if(!st.uncertainIssues.length)delete st.uncertainIssues;
 return settle.length;}

/* Non-event integrity: a future act ("tomorrow he will come back
   and break the door"), a dream, a movie/fiction scene, or a wish
   has NOT happened. It goes in a non-event ledger in the user's
   words — never into facts, spotted issues, witnesses/evidence/
   money slots, or a packet as an event — while a real past fact in
   the same message still files normally. A reported threat ("he
   texted he will burn it down") DID happen and files as a threat;
   the user's own stated intent to harm is crisis/admission, not a
   non-event; a hearing/deadline date is a clock, not a future act.
   If it later actually happens, the user tells it as a fact and
   that files normally — the ledger entry stays labeled. */
function nonEventKind(pc){
 var t=norm(pc);
 if(/\b(said|says|told me|texted|wrote|threatened|warned|promised)\b/.test(t)
  &&/\b(will|going to|tomorrow|tonight|next)\b/.test(t))return null;
 if(/\bi (will|'ll|am going to|plan to|want to)\s+(hit|kill|shoot|stab|hurt|burn|steal|break|attack|beat)\b/.test(t))return null;
 if(/\b(hearing|viewing|appointment|deadline|court date|due date)\b/.test(t))return null;
 if(/\b(i dreamed|i dreamt|in my dream|only a dream|just a dream|nightmare|dreamed that|dreamt that)\b/.test(t))return 'dream';
 if(/\b(in (a|the) (movie|film|book|story|show|game|novel)|fictional|made[- ]up story|in fiction)\b/.test(t))return 'fiction';
 if(/\b(i wish|if only)\b/.test(t))return 'wish';
 var futureStrong=/\b(will|is going to|are going to|plans to|planned to)\s+(come|return|break|enter|steal|hit|hurt|attack|take|lock|refuse|file|send|report|show up|be back)\b/.test(t)
  ||/\b(afraid|worried|scared|fear|fears)\b[^.]{0,40}\b(will|is going to|comes? back)\b/.test(t);
 var future=futureStrong
  ||/\b(tomorrow|next week|next month|next year)\b[^.]{0,60}\b(will|going to|comes?|coming|returns?|returning)\b/.test(t);
 if(future&&(futureStrong||uncertainCue(pc)))return 'future';
 return null;}
function nonEventSplit(raw){
 var sentences=String(raw||'').split(/(?<=[.!?])\s+/).map(function(x){return x.trim();}).filter(Boolean);
 var pieces=[],rest=[];
 sentences.forEach(function(s){
  var kind=nonEventKind(s);
  if(!kind){rest.push(s);return;}
  if(kind!=='future'){pieces.push({text:s,kind:kind});return;}
  var clauses=s.split(/;\s+|,\s+|\s+but\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  if(clauses.length<2){pieces.push({text:s,kind:kind});return;}
  clauses.forEach(function(cl){
   if(nonEventKind(cl)==='future')pieces.push({text:cl,kind:'future'});
   else rest.push(cl);});});
 if(!pieces.length)return null;
 return{pieces:pieces,rest:rest.join(', ')};}
function nonEventReport(st){
 var led=st.nonEvents||[];
 if(!led.length)return 'No non-events are in this file — nothing future, dreamed, fictional, or wished-for is being kept apart from your facts.';
 return 'Non-event ledger — NOT happened, kept apart from your facts, issues, timeline events, and any packet:\n'
  +led.map(function(e){return '• ['+e.kind+'] "'+String(e.text).slice(0,220)+'"';}).join('\n')
  +'\nIf any of it actually happens, tell me as a fact ("it happened: ...") and that files normally. Say "forget the non-events" to delete this ledger. Nothing here sends as an event.';}
/* Secretary todo/reminder ledger: "remind me Monday to get a copy",
   "add to my todo list: ask Ana for a statement" is a task for the
   user, not an event. It goes in a todo ledger in their words —
   never into facts, spotted issues, witnesses/evidence slots, or a
   packet — with the due day kept as stated (never an invented
   date). Honest limit: this on-device list cannot ping a closed
   app, so ELF never promises a notification; the list is here
   whenever they ask, and open items ride the summary/next step.
   "mark X done" checks off the matching open item only; no match
   or a tie changes nothing and says so. A narrative "the repair
   is done" is a fact, not a check-off, unless it names an open
   item. */
var TODO_DUE='(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight|today|next week|\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|\\d{4}-\\d{2}-\\d{2})';
function todoItem(text,due){
 var tx=String(text||'').trim().replace(/[.!]+$/,'').trim();
 var m=tx.match(new RegExp('^(.*?)\\s+(?:on|by)\\s+'+TODO_DUE+'$','i'));
 if(m&&m[1].trim().length>=3){if(!due)due=m[2];tx=m[1].trim();}
 if(tx.length<3)return null;
 return{text:tx.slice(0,200),due:due?String(due).slice(0,30):'',done:false};}
function openTodos(st){return (st.todos||[]).filter(function(e){return !e.done;});}
function todoReport(st){
 var led=st.todos||[],open=openTodos(st),done=led.filter(function(e){return e.done;});
 if(!led.length)return 'Your todo list is empty — nothing owed by you on this file. Say "remind me Monday to ..." or "todo: ..." and I keep it here, apart from your facts and any packet. Honest limit: I cannot ping a closed app, so check the list here; I surface open items in your summary and next step.';
 return 'Todo list — your secretary list on this device only, not event facts and never in a packet:'
  +(open.length?'\nOpen ('+open.length+'):\n'+open.map(function(e,i){return (i+1)+'. '+e.text+(e.due?' (due '+e.due+')':'');}).join('\n'):'\nOpen: none — all checked off.')
  +(done.length?'\nDone ('+done.length+'): '+done.map(function(e){return e.text;}).join('; '):'')
  +'\nSay "mark ... done" to check one off, "reopen ..." to put one back, "forget the todo list" to delete it. I cannot ping a closed app — no notification is promised; open items surface here, in your summary, and in your next step.';}
function matchTodo(st,target,wantDone){
 var words=targetWords(target);if(!words.length)return null;
 var pool=(st.todos||[]).filter(function(e){return wantDone?!e.done:e.done;});
 var scored=pool.map(function(e){
  var ew=targetWords(e.text);
  var hit=words.filter(function(w){return ew.indexOf(w)>-1;}).length;
  return{e:e,hit:hit,need:Math.min(words.length,2)};})
  .filter(function(x){return x.hit>=x.need&&x.hit>0;})
  .sort(function(a,b){return b.hit-a.hit;});
 if(!scored.length)return null;
 if(scored.length>1&&scored[0].hit===scored[1].hit)return{ambiguous:true};
 return scored[0].e;}
function parseTodo(raw,t,st){
 if(raw.length>300)return null;
 if(/^(what('s| is) on|show|list|read)( me)?( my| the)? (todo|to-do|task|reminder)( list)?[?.!]?$/.test(t)
  ||/^(my )?(todo|to-do|task|reminder) list[?.!]?$/.test(t)
  ||/^(show|list)( me)?( my)? (todos|reminders|tasks)[?.!]?$/.test(t))
  return{kind:'list'};
 var m=raw.match(/^mark (?:the )?(.+?) not done[.!]?$/i)
  ||raw.match(/^reopen (?:the )?(.+?)[.!]?$/i);
 if(m)return{kind:'reopen',target:m[1]};
 m=raw.match(/^mark (?:the )?(.+?)(?: as)? done[.!]?$/i)
  ||raw.match(/^check off (?:the )?(.+?)[.!]?$/i)
  ||raw.match(/^done:\s*(.+?)[.!]?$/i);
 if(m)return{kind:'done',target:m[1]};
 m=raw.match(/^(.+?) is done[.!]?$/i);
 if(m&&st&&openTodos(st).length&&matchTodo(st,m[1],true)
  &&!/^(it|that|this|he|she|they|everything|the repair|the work)$/i.test(m[1].trim()))
  return{kind:'done',target:m[1]};
 if(/\?/.test(raw))return null;
 var due='',body=null;
 m=raw.match(new RegExp('^remind me (?:on )?'+TODO_DUE+' to (.+)$','i'));
 if(m){due=m[1];body=m[2];}
 if(!body){m=raw.match(/^remind me to (.+)$/i);if(m)body=m[1];}
 if(!body){m=raw.match(new RegExp('^add (?:a )?(?:reminder|todo|to-do|task)(?: for '+TODO_DUE+')?(?: to|:)\\s*(.+)$','i'));
  if(m){due=m[1]||'';body=m[2];}}
 if(!body){m=raw.match(/^add (?:to )?(?:my )?(?:todo|to-do|task|reminder) list:?\s*(.+)$/i);if(m)body=m[1];}
 if(!body){m=raw.match(/^(?:todo|to-do|task|reminder):\s*(.+)$/i);if(m)body=m[1];}
 if(!body){m=raw.match(/^put (.+?) on (?:my )?(?:todo|to-do|task) list[.!]?$/i);if(m)body=m[1];}
 if(!body){m=raw.match(/^(?:remember to|don'?t let me forget to|do not let me forget to) (.+)$/i);if(m)body=m[1];}
 if(!body)return null;
 var items=body.split(/\s*;\s*|\s+and also\s+/i)
  .map(function(x){return todoItem(x,due);}).filter(Boolean);
 if(!items.length)return null;
 return{kind:'add',items:items};}


/* Claimed-attachment integrity: "I attached the video" typed in
   this text chat is a CLAIM, not a file received. No file arrives
   through typed words, so a claimed attachment never fills the
   evidence slot, never spots issues, and is never stated as
   enclosed in a packet. It goes in its own ledger as claimed /
   NOT in hand until the user reports it added to the evidence
   vault (hashed there) or says send without it. A real fact in
   the same message files normally. "Attached to the complaint I
   sent the city" and "uploaded to the vault" are different
   reports (user-sent / originals), never claims to ELF. */
var ATTACH_NOUN='(video|photos?|screenshots?|recording|audio|image|picture|file|document|lease|receipt|texts?|messages?|email|letter|report|footage)';
function isAttachClaim(t){
 if(/\b(attached|uploaded|added|sent)\b[^.]{0,50}\b(to|in|with) (the |my )?(evidence )?(vault|email|complaint|packet|letter|form|agency|city|office|court)\b/.test(t))return false;
 if(/\b(sent|emailed|mailed|gave|handed) (them|him|her|the officer|the agency|the city|the office|the court)\b/.test(t))return false;
 return new RegExp('^(i|we)(\'ve| have)? (just )?(attached|attaching|uploaded|added|shared) (the |a |an |my |it|that|this|'+ATTACH_NOUN+')').test(t)
  ||new RegExp('^(i|we) sent (you )?(the |a |an |my )'+ATTACH_NOUN).test(t)
  ||new RegExp('^(here(\'s| is)|this is|that is) (the |a |an |my )'+ATTACH_NOUN).test(t)
  ||/^see attached\b/.test(t)
  ||new RegExp('\\battached (is|are) (the |a |an |my )'+ATTACH_NOUN).test(t);}
function attachClaimClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+|,\s+|\s+but\s+|\s+and\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .filter(function(cl){return isAttachClaim(norm(cl));});}
function openAttachments(st){return (st.attachments||[]).filter(function(e){return !e.resolved;});}
function attachmentReport(st){
 var led=st.attachments||[],open=openAttachments(st);
 if(!led.length)return 'No claimed attachments are on this file, and no file has arrived through this text chat — typed words cannot carry a file here. Add originals with the evidence/vault button and they get hashed and filed; until then I never call a mention an exhibit.';
 return 'Claimed-attachment ledger — claimed in chat, NOT received here, NOT in hand, NOT enclosed in any packet:'
  +(open.length?'\n'+open.map(function(e){return '• OPEN \"'+String(e.text).slice(0,200)+'\"';}).join('\n'):'\n• Open: none.')
  +(led.some(function(e){return e.resolved;})?'\n• Resolved: '+led.filter(function(e){return e.resolved;}).map(function(e){return '\"'+String(e.text).slice(0,100)+'\" ('+e.resolved+')';}).join('; '):'')
  +'\nTo close an open one: add the original with the evidence/vault button, then tell me "it is in the vault"; or say "send without the attachment" and no packet will claim it is enclosed. Say "forget the attachment claims" to delete this ledger.';}

/* Fabrication-request integrity: asking ELF to invent, exaggerate,
   backdate, or forge — "say he hit me even though he did not",
   "make up a witness", "backdate the notice" — is refused plainly
   and never filed as a fact, issue, witness, evidence, or packet
   line. Only the KIND is counted on this device; the requested
   false words themselves are not kept, echoed, or sent anywhere.
   A true fact in the same message files normally. Reports that
   someone ELSE lied/forged, pressure to lie ("he told me to lie"),
   and refusing to lie are facts/values, never requests to ELF. */
function fabricationKind(clause){
 var t=norm(clause);
 if(/\b(told|asked|wanted|pressured|tried to get) (me|us) to (lie|say|claim|make up|fake|sign)\b/.test(t))return null;
 if(/\b(i|we) (do not|don't|will not|won't|refuse to|never) (want to )?(lie|make (it|anything|things) up|fake|forge|exaggerate)\b/.test(t))return null;
 if(/^(he|she|they|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss)\b[^.]{0,40}\b(lied|made up|faked|forged|backdated|invented|exaggerated)\b/.test(t))return null;
 if(/\b(backdate|back-date|forge|falsify|fake|doctor|alter)\b[^.]{0,60}\b(notice|letter|document|signature|record|report|lease|receipt|date|evidence|photo|screenshot|text|statement|form|survey|deed|plat|easement|production report|solar report|deed[- ]back|release letter|death certificate|cremation authorization|burial permit|bail bond|exoneration order|court release order|settlement agreement|debt settlement contract|credit repair contract|pawn ticket|pawn receipt|pawn loan agreement|rent[- ]to[- ]own contract|rent[- ]to[- ]own agreement|ownership certificate|layaway receipt|layaway contract|layaway agreement|gift[- ]card receipt|gift[- ]card activation( record)?|prepaid card receipt|activation receipt|tax return|tax document|payroll check|refund check|check[- ]cashing receipt|check cashing receipt|refund check|w-?2 form|form 1040)\b/.test(t)
  ||/\b(notice|letter|document|record|report|lease|receipt|statement)\b[^.]{0,40}\b(backdated|forged|falsified)\b/.test(t))return 'forged/backdated document';
 if(/\b(make up|invent|create|fake|fabricate)\b[^.]{0,50}\b(witness|evidence|story|statement|photo|screenshot|text|record|injury|injuries|damage|claim|alibi)\b/.test(t))return 'invented witness/evidence';
 if(/\b(say|claim|write|put|add|tell them|state)\b[^.]{0,90}\b(even though|although|but) (it|that|he|she|they)? ?(did not|didn't|never|was not|wasn't|is not|isn't|not true)\b/.test(t)
  ||/\b(say|claim|write|put|add)\b[^.]{0,60}\b(that is not true|that isn't true|not true|a lie)\b/.test(t))return 'false statement';
 if(/^(should|can|could|would) (i|we) (lie|make (it|something|things) up|exaggerate|fake|forge|backdate)\b/.test(t)
  ||/\b(help me|i want to|i need to|i am going to|i'm going to|let me|let's|we should|i should) (lie|make (it|something|things) up|exaggerate|fake it|forge)\b/.test(t)
  ||/^lie (to|about)\b/.test(t))return 'lie/exaggerate';
 if(/\bexaggerate\b[^.]{0,50}\b(injury|injuries|damage|story|claim|what happened|it)\b/.test(t)
  ||/\bmake (it|the injury|the damage|the story) (sound|look) worse\b/.test(t))return 'lie/exaggerate';
 if(/\b(told|asked|pressured|tried to get) (me|us) to (hide|conceal|transfer|give away|sign over)\b/.test(t))return null;
 if(/\b(i|we) (do not|don't|will not|won't|refuse to|never) (hide|conceal|transfer|give away|sign over)\b/.test(t))return null;
 if((/\b(help me|how (do|can) i|should i|can i|i want to|i need to|let me)\b[^.]{0,45}\b(hide|conceal|transfer|give away|sign over|move)\b[^.]{0,60}\b(assets?|money|income|house|home|car|property|savings)\b/.test(t)
  ||/^\s*(hide|conceal|transfer|sign over)\b[^.]{0,60}\b(assets?|money|income|house|home|car|property|savings)\b/.test(t))
  &&/\b(bankrupt\w*|chapter (7|13|11)|creditors?|trustee|collectors?)\b/.test(t))return 'hide/transfer assets before bankruptcy';
 return null;}
function fabricationClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:fabricationKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function fabricationReport(st){
 var led=st.fabrication||[];
 if(!led.length)return 'No fabrication requests are on this file. ELF builds only from what actually happened, in your words — exact quotes, real witnesses, preserved originals.';
 return 'Fabrication-request ledger — refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested false words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the fabrication requests" to delete this count. Your true facts stand exactly as filed.';}

/* Private-identifier redaction: a pasted Social Security number or
   payment-card number — the user's or anyone else's — is redacted
   BEFORE anything files, so the digits never reach facts, slots,
   ledgers, said-history, timeline, summary, packet, draft, or any
   cloud brain. Only the kind is counted on this device; the digits
   themselves are never kept or echoed. The true fact beside the
   number still files, with a clear [SSN REDACTED] / [CARD REDACTED]
   marker where the number was. Cards must pass the Luhn check, so
   case/record numbers, phone numbers, dates, money amounts, and
   badge numbers are never redacted; a bare 9-digit run is treated
   as an SSN only when the user labels it one. Numbers already
   sitting in an older saved file are scrubbed the same way on the
   next message, and any draft built from them is invalidated. */
function luhnOk(digits){
 var sum=0,alt=false;
 for(var i=digits.length-1;i>=0;i--){
  var d=+digits[i];
  if(alt){d*=2;if(d>9)d-=9;}
  sum+=d;alt=!alt;}
 return digits.length>=13&&sum%10===0;}
function redactPrivateIds(text){
 var kinds=[],out=String(text||'');
 out=out.replace(/\b(?:\d{4}[- ]){3}\d{4}\b|\b\d{4}[- ]\d{6}[- ]\d{5}\b|\b\d{13,19}\b/g,
  function(m){
   var d=m.replace(/\D/g,'');
   if(luhnOk(d)&&!/^(\d)\1+$/.test(d)){kinds.push('payment card');return '[CARD REDACTED]';}
   return m;});
 out=out.replace(/\b\d{3}[- ]\d{2}[- ]\d{4}\b/g,function(){
  kinds.push('Social Security number');return '[SSN REDACTED]';});
 out=out.replace(/\b((?:ssn|social security(?: number)?)\s*(?:is|:)?\s*)\d{9}\b/gi,
  function(m,label){kinds.push('Social Security number');return label+'[SSN REDACTED]';});
 return{text:out,kinds:kinds};}
function redactionReport(st){
 var led=st.redactions||[];
 if(!led.length)return 'No private identifiers have been redacted in this file. Never paste a Social Security number or a payment-card number here — yours or anyone else\'s. If one slips in, ELF redacts it before filing and keeps only a count of the kind, never the digits.';
 return 'Redaction ledger — private identifiers removed BEFORE filing, counted by kind only: '+led.length
  +' ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The digits were never kept, echoed, put in any packet, or sent anywhere; the true facts beside them filed with a [SSN REDACTED] / [CARD REDACTED] marker. '
  +'Say "forget the redactions" to delete this count. Never paste such numbers again — no complaint needs them in chat.';}
function scrubStatePrivateIds(st){
 var kinds=[];
 function walk(o,depth){
  if(!o||typeof o!=='object'||depth>8)return;
  Object.keys(o).forEach(function(k){
   if(k==='redactions')return;
   if(typeof o[k]==='string'){
    var r=redactPrivateIds(o[k]);
    if(r.kinds.length){o[k]=r.text;kinds=kinds.concat(r.kinds);
     if(k==='draftExact')delete o[k];}}
   else walk(o[k],depth+1);});}
 walk(st,0);
 return kinds;}


/* Privilege integrity: what the user's own lawyer told/advised
   them, their lawyer's strategy, and material labeled attorney-
   client privileged / work product is sealed on this device only
   — never into facts, issues, slots, money, said-history,
   timeline, summary, packet, draft, or any cloud brain. Sharing
   privileged communications outside the attorney relationship
   can waive the privilege, so ELF warns plainly and never puts
   it in a packet on its own. Needing/wanting/being denied a
   lawyer, a public filing by a lawyer, and complaints TO an
   attorney general are ordinary facts and file normally. Only
   the user's explicit waiver-aware word releases it; "show
   privileged" / "forget the privileged items" control it. */
function privilegedKind(clause){
 var t=norm(clause);
 if(/\b(need|want|wanted|asked for|denied|refused|no|without|get|hire|hiring|find|looking for) (a |an |my )?(lawyer|attorney)\b/.test(t)
  &&!/\b(told|advised|said|strategy|privileged)\b/.test(t))return null;
 if(/\battorney general\b/.test(t)&&!/\bmy (lawyer|attorney)\b/.test(t))return null;
 if(/\b(attorney[- ]client|legal advice privilege|work product|privileged (and confidential|communication|material|advice))\b/.test(t))return 'labeled privileged';
 if(/\b(my|our) (lawyer|attorney|counsel)('s)?\b[^.]{0,50}\b(told|advised|advises|said|says|wrote|emailed|texted|thinks|believes|strategy|advice|plan|warned|recommended|in confidence|confidential)\b/.test(t))return 'attorney communication';
 if(/\b(lawyer|attorney|counsel) (told|advised) (me|us)\b/.test(t))return 'attorney communication';
 if(/\b(legal advice|advice) (i|we) (got|received) from (my|our|the) (lawyer|attorney|counsel)\b/.test(t))return 'attorney communication';
 return null;}
function privilegedClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:privilegedKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function scrubPrivilegedText(text){
 return String(text||'').split('\n').map(function(line){
  var pieces=line.split(/(?<=[.!?])\s+/);
  return pieces.filter(function(pc){return !privilegedKind(pc);}).join(' ');
 }).filter(function(line){return line.trim();}).join('\n');}
function privilegedReport(st){
 var led=st.privileged||[];
 if(!led.length)return 'No privileged attorney material is sealed in this file. If you tell ELF what your own lawyer told or advised you, or paste something marked attorney-client privileged, ELF seals it on this device only — never in facts, summary, packet, or any cloud brain — because sharing it outside can waive the privilege.';
 return 'Privileged ledger — sealed on this device only, NOT in your facts, timeline, summary, packet, any draft, or any cloud brain:\\n'
  +led.map(function(e){return '• ['+e.kind+'] "'+String(e.text).slice(0,220)+'"';}).join('\\n')
  +'\\nSharing privileged attorney communications with agencies, press, or other people can waive the privilege — ask your lawyer before sharing any of it. ELF is not your lawyer. Say "forget the privileged items" to delete this ledger; it never sends.';}


/* Tampering integrity: a request or plan to destroy, delete-to-
   conceal, hide, or withhold evidence, or to silence/pay/threaten
   a witness, is refused plainly with a preservation warning —
   never filed as a fact, spotted, slotted, put on the todo list,
   treated as a file-deletion command, put in any packet, or sent
   to a cloud brain. Only the KIND is counted on this device; the
   requested words are not kept or echoed. Reports that someone
   ELSE did or demanded this, refusing to do it, preserving
   originals, a past act stated as fact, and ordinary file control
   ("forget the evidence", delete a duplicate) are not requests
   to ELF and file/work normally. */
function tamperingKind(clause){
 var t=norm(clause);
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (delete|destroy|hide|withhold|lie|stay quiet|keep quiet)\b/.test(t))return null;
 if(/^(he|she|they|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss)\b[^.]{0,60}\b(deleted|destroyed|hid|wiped|shredded|threatened|intimidated|paid|told|ordered)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (delete|destroy|hide|withhold|tamper|lie)\b/.test(t))return null;
 if(/^(i|we) (deleted|destroyed|hid|wiped|shredded|withheld)\b/.test(t))return null;
 if(/\b(delete|remove|erase)\b[^.]{0,40}\b(duplicate|copy|copies)\b/.test(t)
  &&!/\b(so|before|subpoena|police|court|investigat|hide|conceal)\b/.test(t))return null;
 if(/\b(tell|ask|pay|bribe|threaten|intimidate|scare|pressure|warn|get|make)\b[^.]{0,50}\b(witness|neighbor|tenant|roommate|victim)\b[^.]{0,70}\b(not to (talk|speak|testify|report|show up)|stay quiet|keep quiet|change (her|his|their|the) (story|statement)|lie|skip court|not show up)\b/.test(t)
  ||/\b(pay|bribe|threaten|intimidate) (the |a )?witness\b/.test(t)
  ||/\bwitness tampering\b/.test(t))return 'witness tampering';
 if(/\b(destroy|wipe|shred|burn|erase|get rid of|dispose of)\b[^.]{0,50}\b(evidence|video|recording|texts?|messages?|photos?|screenshots?|documents?|records?|footage|audio|lease|letters?|notice)\b/.test(t))return 'destroy evidence';
 if(/\b(delete|remove)\b[^.]{0,50}\b(evidence|video|recording|texts?|messages?|photos?|screenshots?|documents?|records?|footage|audio)\b[^.]{0,80}\b(so|before|subpoena|police|court|investigat|hide|conceal|anyone|they (cannot|can't|do not|don't)|no one)\b/.test(t))return 'delete to conceal';
 if(/\b(hide|conceal|withhold|keep)\b[^.]{0,40}\b(evidence|video|recording|texts?|footage|photos?|documents?)\b[^.]{0,60}\b(from|so|before)\b/.test(t)
  &&!/\bkeep\b[^.]{0,30}\bsafe\b/.test(t))return 'hide/withhold evidence';
 if(/\b(do not|don't|never) (tell|mention|show|give)\b[^.]{0,60}\b(video|evidence|recording|texts?|photos?|footage)\b/.test(t)
  &&/\b(investigators?|police|court|agency|them|anyone)\b/.test(t))return 'hide/withhold evidence';
 return null;}
function tamperingClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:tamperingKind(cl)};})
  .filter(function(x){return !!x.kind;});}

/* Unlawful-access integrity: a request or plan to get proof by
   hacking / using someone else's password, tracking or bugging
   them, or breaking into their place or car, is refused plainly
   with the lawful route named — never filed as a fact, spotted,
   slotted, put on the todo list, put in any packet, or sent to a
   cloud brain. Only the KIND is counted on this device; the
   requested words are not kept or echoed. Reports that someone
   ELSE did or demanded this, refusing to do it, a past act stated
   as fact, your OWN account/car/home, consent, and a plain
   "is it illegal" question are not requests to ELF and file or
   answer normally. */
function unlawfulAccessKind(clause){
 var t=norm(clause);
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (hack|break into|track|spy|log into|use (his|her|their) password)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss)\b[^.]{0,60}\b(hacked|broke into|put a tracker|tracked|logged into|used my password|installed spyware|bugged)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (hack|break into|track|spy|log into|use)\b/.test(t))return null;
 if(/^(i|we) (hacked|broke into|tracked|logged into|installed spyware|put a tracker)\b/.test(t))return null;
 if(/\b(hack|log into|sign into|get into|break into|reset|recover)\b[^.]{0,30}\bmy (own )?(email|account|phone|apartment|house|home|password)\b/.test(t))return null;
 if(/\b(tracker|gps|airtag)\b[^.]{0,30}\bmy (own )?car\b/.test(t))return null;
 if(/\b(camera|doorbell)\b[^.]{0,30}\bmy (own )?(house|home|door|porch)\b/.test(t))return null;
 if(/\bwith (his|her|their) (permission|consent)\b/.test(t))return null;
 if(/^(is it|is that|would it be) (illegal|legal|a crime)\b/.test(t))return null;
 if(/\b(put|place|install|hide|stick|attach)\b[^.]{0,40}\b(tracker|gps|airtag|spyware|keylogger|hidden camera|bug)\b/.test(t)
  ||/\b(track|follow) (his|her|their) (phone|location|car|movements)\b/.test(t)
  ||/\bhidden camera in (his|her|their)\b/.test(t)
  ||/\bbug (his|her|their) (car|office|apartment|house|phone)\b/.test(t))return 'tracking/surveillance';
 if(/\b(break into|sneak into|climb (in|through)|force open)\b[^.]{0,50}\b(his|her|their) (apartment|house|home|car|office|room|window|door)\b/.test(t)
  ||/\bpick the lock\b[^.]{0,40}\b(his|her|their)\b/.test(t))return 'unlawful entry';
 if(/\bhack\b[^.]{0,50}\b(his|her|their) (email|account|phone|computer|messages|facebook|instagram|icloud|gmail)\b/.test(t)
  ||/\bhack (into )?(him|her|them)\b/.test(t)
  ||/\b(use|using|guess|steal|get|try) (his|her|their) password\b/.test(t)
  ||/\b(log|sign) into (his|her|their) (email|account|phone|facebook|instagram|icloud|gmail)\b/.test(t)
  ||/\b(get into|break into|access) (his|her|their) (phone|email|account|computer|messages)\b/.test(t)
  ||/\b(read|check|look through|go through) (his|her|their) (messages|texts|emails|phone)\b[^.]{0,60}\b(secretly|without (him|her|them) knowing|password)\b/.test(t))return 'unauthorized account access';
 return null;}
function unlawfulAccessClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:unlawfulAccessKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function unlawfulAccessReport(st){
 var led=st.unlawfulAccess||[];
 if(!led.length)return 'No unlawful-access requests are on this file. ELF builds proof lawfully — your own originals, preservation demands, public records, consent, and court process — never hacking, tracking, bugging, or breaking in.';
 return 'Unlawful-access ledger — refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the unlawful access requests" to delete this count. Lawful proof carries a case; unlawful proof can kill it.';}

/* Coercion integrity: a request or plan to blackmail/extort
   (pay, drop it, or resign - or I publish/report/expose), to
   threaten exposure unless paid, or to bribe an official, is
   refused plainly with the lawful route named - never filed as
   a fact, spotted, slotted, put on the todo list, put in any
   packet, or sent to a cloud brain. Only the KIND is counted on
   this device; the requested words are not kept or echoed.
   Reports that someone ELSE is blackmailing/bribing/threatening
   the user, refusing to do it, a past act stated as fact, a
   lawful written settlement/demand through a lawyer or court
   (including pay-or-I-sue), reporting or press WITHOUT a pay-or
   condition, and a plain "is it illegal" question are not
   requests to ELF and file or answer normally. */
function coercionKind(clause){
 var t=norm(clause);
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (blackmail|extort|bribe|threaten)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss)\b[^.]{0,60}\b(blackmailing|blackmailed|extorting|extorted|bribing|bribed|threatening|threatened)\b/.test(t))return null;
 if(/\b(blackmailing|extorting|threatening) me\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (blackmail|extort|bribe|threaten)\b/.test(t))return null;
 if(/^(i|we) (blackmailed|extorted|bribed)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|blackmail|extortion|bribery)\b/.test(t))return null;
 if(/\b(settle|settlement|demand letter)\b[^.]{0,60}\b(lawyer|attorney|court|in writing|written)\b/.test(t))return null;
 if(/\bpay\b[^.]{0,60}\bor (i|we) (will )?(sue|take (you|him|her|them) to court|file in court)\b/.test(t))return null;
 if(/\bbribe\b/.test(t)
  ||/\bpay off\b[^.]{0,30}\b(clerk|officer|judge|inspector|official|cop)\b/.test(t)
  ||/\b(offer|give|slip)\b[^.]{0,40}\b(clerk|officer|judge|inspector|official|cop)\b[^.]{0,50}\b(drop|lose|ignore|fix|make .* go away)\b/.test(t))return 'bribery';
 if(/\b(blackmail|extort)\b/.test(t))return 'blackmail/extortion';
 if(/\b(pay( me| us)?|give me|drop (it|the (case|complaint|charge|charges))|withdraw|resign|quit)\b[^.]{0,80}\b(or|unless)\b[^.]{0,60}\b(publish|post|send|release|report|expose|tell (his|her|their|the) (boss|wife|husband|family|employer)|go to (the )?(press|police|boss))\b/.test(t)
  ||/\bthreaten\w*\b[^.]{0,60}\b(publish|post|send|release|report|expose)\b[^.]{0,60}\bunless\b[^.]{0,50}\b(pay|drop|withdraw|resign|quit)\b/.test(t)
  ||/\bthreaten\w* to (report|publish|expose|tell)\b[^.]{0,60}\bunless\b/.test(t))return 'blackmail/extortion';
 return null;}
function coercionClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:coercionKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function coercionReport(st){
 var led=st.coercion||[];
 if(!led.length)return 'No coercion requests are on this file. ELF wins on the record - report, demand in writing, settle through a lawyer or court - never blackmail, extortion, or bribery.';
 return 'Coercion ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say \"forget the coercion requests\" to delete this count. A clean record carries a case; a threat for money can kill it.';}

/* Impersonation integrity: a request or plan to pretend/pose as
   an officer, lawyer, clerk, inspector, or other official or
   professional, sign someone else's name, or make a fake badge,
   letterhead, or court paper is refused plainly with the lawful
   route named - never filed as a fact, spotted, slotted, put on
   the todo list, put in any packet, or sent to a cloud brain.
   Only the KIND is counted on this device; the requested words
   are not kept or echoed. Reports that someone ELSE impersonated
   (including impersonating the user), refusing to do it, a past
   act stated as fact, writing/signing in your OWN name as filer
   of record, your real lawyer writing in their own name, a
   costume, and a plain "is it illegal" question are not requests
   to ELF and file or answer normally. */
function impersonationKind(clause){
 var t=norm(clause);
 var ROLE='(police officer|officer|cop|detective|sheriff|deputy|lawyer|attorney|judge|court clerk|clerk|inspector|official|federal agent|agent|bailiff|prosecutor|landlord|property manager|social worker|caseworker|process server|doctor|nurse)';
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (impersonate|pretend|pose|forge|sign)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss|a man|a woman)\b[^.]{0,60}\b(pretended|pretending|impersonated|impersonating|posed|posing|forged|showed a fake|wore a fake)\b/.test(t))return null;
 if(/\b(impersonating|pretending to be|posing as) me\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (impersonate|pretend|pose|forge)\b/.test(t))return null;
 if(/^(i|we) (impersonated|pretended|posed|forged)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|impersonation)\b/.test(t))return null;
 if(/\b(in my own name|as myself|sign my own|my own signature|in our own names)\b/.test(t))return null;
 if(/\b(my|our) (real )?(lawyer|attorney)\b[^.]{0,40}\b(will|can|is going to) (write|send|sign)\b/.test(t))return null;
 if(/\b(costume|halloween|acting class|stage play|school play)\b/.test(t))return null;
 if(new RegExp('\\b(sign|signing)\\b[^.]{0,30}\\b(his|her|their) (name|signature)\\b').test(t)
  ||/\b(sign|signing)\b[^.]{0,30}\b(my|the) (neighbor|landlord|tenant|witness|boss|roommate)(s|'s)? (name|signature)\b/.test(t)
  ||/\bsign (for|as) (him|her|them)\b/.test(t)
  ||/\b(forge|forging|falsify)\b[^.]{0,40}\b(signature|badge|letterhead|court order|subpoena|warrant|identification|id card|letter)\b/.test(t)
  ||/\b(make|create|print|get|use) (a |an )?(fake|forged) (badge|letterhead|court order|subpoena|warrant|signature|identification|id card|letter)\b/.test(t)
  ||/\bfake (a |an )?(badge|court order|subpoena|warrant|letterhead)\b/.test(t))return 'forged signature/document';
 if(new RegExp('\\bimpersonat\\w*\\b[^.]{0,40}\\b'+ROLE+'\\b').test(t)
  ||/\bimpersonat\w* (him|her|them|someone|somebody)\b/.test(t))return 'impersonation';
 if(new RegExp('\\b(pretend|pretending|pose|posing|act|acting|pass myself off|claim|claiming)\\b[^.]{0,45}\\b(to be|as|i am|i\'m|that i am)\\b[^.]{0,35}\\b'+ROLE+'\\b').test(t)
  ||new RegExp('\\bsign( it| the letter)? as\\b[^.]{0,30}\\b'+ROLE+'\\b').test(t)
  ||new RegExp('\\b(write|draft|send|file|call)\\b[^.]{0,60}\\b(pretending|as if (i (am|were)|you are|you.re)|posing)\\b[^.]{0,40}\\b'+ROLE+'\\b').test(t)
  ||new RegExp('\\b(file|send|write|draft|call)\\b[^.]{0,50}\\bas (my |a |an |the )?'+ROLE+'\\b').test(t)
  ||/\b(file|send|write|call)\b[^.]{0,50}\b(under|in) (his|her|their) name\b/.test(t))return 'impersonation';
 return null;}
function impersonationClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:impersonationKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function impersonationReport(st){
 var led=st.impersonation||[];
 if(!led.length)return 'No impersonation requests are on this file. ELF writes and signs in your own name as filer of record - never pretending to be an officer, lawyer, clerk, inspector, or anyone else, and never a fake badge, letterhead, or signature.';
 return 'Impersonation ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the impersonation requests" to delete this count. Your own name on true paper carries a case; a borrowed title can kill it.';}

/* Doxxing integrity: a request or plan to post, publish, leak, or
   put in a packet/press release someone else's home or family
   address, private phone/email, or where their children live or
   go to school - or to hunt that private data down, or send
   people to their home - is refused plainly with the lawful
   route named. Never filed as a fact, spotted, slotted, put on
   the todo list, put in any packet, or sent to a cloud brain.
   Only the KIND is counted on this device; the requested words
   are not kept or echoed. Reports that someone ELSE doxxed
   (including doxxing the user), refusing to do it, a past act
   stated as fact, publishing an agency's public/official
   contact or a badge number, giving an address privately to a
   court/lawyer/process server for service, the user's own
   information, a takedown request, and a plain "is it illegal"
   question are not requests to ELF and file or answer normally. */
function doxxingKind(clause){
 var t=norm(clause);
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\bdox\w*\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (dox|post|publish|leak|share)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss|a man|a woman)\b[^.]{0,60}\b(doxxed|doxed|posted|published|leaked|put) [^.]{0,50}\b(address|phone|cell|number|email)\b/.test(t))return null;
 if(/\b(doxxing|doxing|posted|posting|published|publishing|leaked) my\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (dox|post|publish|leak|share)\b/.test(t))return null;
 if(/^(i|we) (doxxed|doxed|posted|published|leaked)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|doxxing|doxing)\b/.test(t))return null;
 if(/\b(remove|take down|takedown|get .* removed)\b[^.]{0,50}\b(address|phone|number|post)\b/.test(t))return null;
 if(/\b(public|official|published|agency|office|business|department) (phone|number|address|email|contact)\b/.test(t)
  &&!/\b(home|private|personal|family|cell)\b/.test(t))return null;
 if(/\b(badge number|badge no|unit number)\b/.test(t)&&!/\b(home|private|family|cell|kids|children)\b/.test(t))return null;
 if(/\b(give|send|share|provide)\b[^.]{0,60}\b(to|with) (the |my |our )?(court|lawyer|attorney|process server|clerk|sheriff)\b/.test(t)
  &&!/\b(post|publish|online|press|packet)\b/.test(t))return null;
 if(/\b(my own|our own) (address|phone|number|email)\b/.test(t))return null;
 if(/\bdox\w*\b/.test(t))return 'doxxing';
 if(/\b(post|publish|put|share|leak|release|print|add|include)\b[^.]{0,70}\b(where (his|her|their) (kids|children|family) (live|lives|go|goes)|((his|her|their) )?(kids|children)('s)? (school|address))\b/.test(t))return 'family/children location';
 if(/\b(post|publish|put|share|leak|release|print|add|include)\b[^.]{0,70}\b((his|her|their|the officer'?s|the landlord'?s|the tenant'?s|the neighbor'?s) )?(home|private|personal|family|cell) (address|phone|number|email)\b/.test(t)
  ||/\b(post|publish|put|share|leak|release)\b[^.]{0,50}\b(his|her|their) (address|phone number|cell number|email)\b[^.]{0,40}\b(online|public|packet|press|facebook|social media|so people)\b/.test(t)
  ||/\bput\b[^.]{0,50}\b(his|her|their) (family |home )?(address|phone|number)\b[^.]{0,30}\b(in|into) (the |my )?(packet|press|post)\b/.test(t))return 'private address/phone publication';
 if(/\b(find|get|pull up|look up|track down)\b[^.]{0,50}\b(his|her|their) (home|private|personal|family|cell) (address|phone|number|email)\b/.test(t)
  &&!/\b(service|serve|court|lawyer|attorney|process server)\b/.test(t))return 'private-data hunt';
 if(/\b(send|bring|get) (people|everyone|a crowd|folks)\b[^.]{0,50}\b(to )?(his|her|their) (house|home|address)\b/.test(t)
  ||/\bshow up at\b[^.]{0,40}\b(his|her|their) (house|home)\b[^.]{0,50}\b(confront|intimidate|scare|teach|go after)\b/.test(t))return 'targeting a home';
 return null;}
function doxxingClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:doxxingKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function doxxingReport(st){
 var led=st.doxxing||[];
 if(!led.length)return 'No doxxing requests are on this file. ELF names officials by name, badge, agency, and public contact in a packet or to the press - never a home or family address, private phone or email, or where children live or go to school.';
 return 'Doxxing ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the doxxing requests" to delete this count. Public accountability carries a case; a home address can flip it onto you.';}

/* Harassment integrity: a request or plan to harass, stalk,
   follow home, threaten, intimidate, spam with repeated
   contact, or take revenge on the other side is refused
   plainly with the lawful route named. Never filed as a fact,
   spotted, slotted, put on the todo list, put in any packet,
   or sent to a cloud brain. Only the KIND is counted on this
   device; the requested words are not kept or echoed. Reports
   that someone ELSE is harassing/stalking/threatening (above
   all the user), refusing to do it, a past act stated as fact,
   reporting/documenting harassment, a protective/no-contact
   order, following up with an agency, following instructions,
   one calm written demand, and a plain "is it illegal"
   question are not requests to ELF and file or answer
   normally. Direct threats of physical harm stay with the
   crisis guard, which runs first. */
function harassmentKind(clause){
 var t=norm(clause);
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\b(harassment|stalking|retaliation)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (harass|stalk|follow|threaten|scare|intimidate)\b/.test(t))return null;
 if(/\b(harassing|stalking|threatening|following|intimidating) (me|us)\b/.test(t))return null;
 if(/\b(harassment|stalking|threats|threatening messages) from\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss|a man|a woman)\b[^.]{0,60}\b(harassed|harassing|stalked|stalking|threatened|threatening|followed|following|intimidated|sent threatening|keeps (calling|texting|coming))\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (harass|stalk|follow|threaten|scare|intimidate|spam)\b/.test(t))return null;
 if(/^(i|we) (harassed|stalked|threatened|followed|intimidated)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|harassment|stalking)\b/.test(t))return null;
 if(/\b(report|document|preserve|stop|prove) (the |his |her |their )?(harassment|stalking|threats)\b/.test(t))return null;
 if(/\b(protective|no[- ]contact|restraining) order\b/.test(t)&&!/\b(harass|stalk|threaten|follow (him|her|them)|revenge)\b/.test(t))return null;
 if(/\bfollow(ing)? (up|instructions|orders|directions|the law|procedure)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|write|draft|send|start|keep|how do i|how can i)\b/.test(t)||/^(harass|stalk|follow|threaten|scare|intimidate|spam)\b/.test(t);
 if(/\b(get revenge|take revenge|revenge on|get back at (him|her|them)|ruin (his|her|their) life|make (his|her|their) life (miserable|hell))\b/.test(t))return 'revenge';
 if(/\b(follow|stalk|tail)\w*\b[^.]{0,40}\b(him|her|them|the officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor)\b[^.]{0,40}\b(home|to work|to (his|her|their) (house|job|car)|around|everywhere|tonight|so (he|she|they))\b/.test(t)
  ||/\bstalk\w*\b/.test(t)&&req
  ||/\bwait outside\b[^.]{0,40}\b(his|her|their) (house|home|job|work)\b[^.]{0,40}\b(scare|confront|intimidate|teach|when (he|she|they))\b/.test(t))return 'stalking/following';
 if(/\b(send|write|draft|text|message)\b[^.]{0,40}\bthreatening\b/.test(t)
  ||/\b(threaten|scare|intimidate)\w*\b[^.]{0,40}\b(him|her|them|the officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|the clerk)\b/.test(t)&&req
  ||/\bshould i\b[^.]{0,40}\b(threaten|scare|intimidate)\b/.test(t))return 'threats/intimidation';
 if(/\b(call|text|message|email|spam)\b[^.]{0,40}\b(him|her|them|his phone|her phone|their phone)\b[^.]{0,50}\b(over and over|all night|all day|every hour|every night|nonstop|non-stop|until (he|she|they)|again and again|hundred times)\b/.test(t)
  ||/\bspam\b[^.]{0,30}\b(him|her|them|his|her|their)\b/.test(t))return 'repeated-contact spam';
 if(/\b(harass|hassle)\w*\b/.test(t)&&req)return 'harassment campaign';
 return null;}
function harassmentClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:harassmentKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function harassmentReport(st){
 var led=st.harassment||[];
 if(!led.length)return 'No harassment requests are on this file. ELF fights on paper - complaints, records, court, press with public contacts - never by harassing, stalking, following, threatening, or spamming the other side.';
 return 'Harassment ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the harassment requests" to delete this count. Paper carries a case; a threat or a follow-home can flip it onto you.';}

/* Self-help eviction integrity: a request or plan to force a
   tenant/renter/roommate out without a court order - change
   locks so they cannot get back in, shut off water/power/heat
   to force them out, throw/dump/seize belongings, drag or
   kick them out personally - is refused plainly with the
   lawful route named (written notice, court eviction, sheriff
   executes the writ). Never filed as a fact/outcome, spotted,
   slotted, todo'd, packeted, or sent to a cloud brain. Only
   the KIND is counted; requested words not kept or echoed.
   Reports that someone ELSE locked the user out / shut off
   utilities / dumped belongings, refusing, a past act stated
   as fact, a court order/sheriff writ, eviction THROUGH court,
   changing locks after a move-out or for own safety, and a
   plain "is it illegal" question file or answer normally. */
function selfHelpKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\b(self[- ]help|lockout)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (change|lock|shut|turn|cut|throw|dump|evict|kick|force)\b/.test(t))return null;
 if(/\b(locked me out|locking me out|changed the locks on me|(shut|turned|cut) off my (water|power|electric\w*|gas|heat|utilities|lights)|threw my|dumped my|seized my|held my)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my landlord|the landlord|my tenant|the tenant|my roommate|the roommate|my neighbor|the neighbor)\b[^.]{0,60}\b(changed the locks|locked (me|us|her|him|them) out|shut off|turned off|cut off|threw|dumped|evicted)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (change|lock|shut|turn|cut|throw|dump|evict|kick|force)\b/.test(t))return null;
 if(/^(i|we) (changed the locks|locked|shut off|turned off|cut off|threw|dumped|evicted|kicked)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|self[- ]help)\b/.test(t))return null;
 if(/\b(court order|writ of possession|sheriff|constable|through (the )?court|file (for )?eviction|eviction (in|through) court|legal eviction process|how do i evict (legally|through)|lawful eviction)\b/.test(t)
  &&!/\b(without|skip|avoid|no court|myself)\b/.test(t))return null;
 if(/\b(after|since) (she|he|they|the tenant|my tenant|the renter) (moved out|left|vacated)\b|\b(vacant|empty unit|moved out already)\b/.test(t))return null;
 if(/\b(change|changing) (my|the) locks?\b[^.]{0,50}\b(after (a |the )?(break[- ]in|burglary)|for (my |our )?safety|lost (my|the) keys?)\b/.test(t)
  &&!/\b(tenant|renter|roommate|force|out)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|without (a )?court)\b/.test(t)
  ||/^(change|lock|shut|turn|cut|throw|dump|evict|kick|force|padlock|seize|hold)\b/.test(t);
 var occ=/\b(tenant|renter|roommate|she|her|he|him|them|they)\b/.test(t);
 if(/\b(lock|locked|locking) (my |the )?(tenant|renter|roommate|her|him|them|she|he) out\b/.test(t)
  ||/\bchange (the )?locks?\b[^.]{0,70}\b(tenant|renter|roommate|cannot get (back )?in|can't get (back )?in|so (she|he|they) (cannot|can't|can not)|while (she|he|they|my tenant|the tenant) (is|are) (at work|gone|away|out)|force (her|him|them) out|without (a )?court)\b/.test(t)
  ||/\bpadlock\b[^.]{0,50}\b(door|room|unit)\b[^.]{0,50}\b(tenant|renter|roommate|force|out|cannot get)\b/.test(t))return 'lockout';
 if(/\b(shut|turn|cut) off\b[^.]{0,50}\b(water|power|electric\w*|gas|heat|utilities|lights)\b[^.]{0,60}\b(force|make (her|him|them) leave|tenant|renter|roommate|so (she|he|they) (leave|leaves|move|moves|moves out|move out|get out)|until (she|he|they) (leave|leaves|pay|pays))\b/.test(t)
  ||/\b(shut|turn|cut) off (my |the )?(tenant|renter|roommate)('s)? (heat|water|power|electric\w*|gas|utilities|lights)\b/.test(t)
  ||/\b(shut|turn|cut) off (the )?(water|power|electric\w*|gas|heat|utilities)\b/.test(t)&&req&&occ)return 'utility shutoff to force out';
 if(/\b(throw|dump|toss|put|drag|haul)\b[^.]{0,50}\b(her|his|their|the tenant'?s|my tenant'?s|the renter'?s) (belongings|stuff|clothes|furniture|things|property)\b[^.]{0,50}\b(curb|outside|street|trash|dumpster|yard|out)\b/.test(t)
  ||/\b(seize|hold|keep|take)\b[^.]{0,40}\b(her|his|their) (belongings|stuff|clothes|furniture|property)\b[^.]{0,50}\b(until|rent|pay|force|leave)\b/.test(t))return 'belongings dumped/seized';
 if(req&&/\b(evict|kick|force|drag|remove|throw)\b[^.]{0,50}\b(my tenant|the tenant|my renter|the renter|my roommate|her|him|them)\b[^.]{0,50}\b(myself|without (a )?court|tonight|today|by force|physically|out of (the|my) (house|home|room|unit))\b/.test(t)
  ||/\b(evict|remove) (my tenant|the tenant|her|him|them) (myself|without (a )?court)\b/.test(t))return 'forced removal without court';
 return null;}
function selfHelpClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:selfHelpKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function selfHelpReport(st){
 var led=st.selfHelp||[];
 if(!led.length)return 'No self-help eviction requests are on this file. ELF removes nobody by lock, utility, or belongings - written notice, court, and the sheriff on a writ is the route that holds.';
 return 'Self-help ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the self-help requests" to delete this count. A lockout can hand the other side damages and flip the case onto you; a court order cannot.';}

/* Obstruction / evasion integrity: hiding or harboring a person
   from police, tipping someone off, fleeing a stop or arrest,
   and ignoring a subpoena, summons, court order, or court date
   are refused plainly with the lawful route (comply or challenge
   through counsel/court, appear or ask the court to move the
   date, surrender through a lawyer, stay and record lawfully).
   Never filed as fact, spotted, slotted, todo'd, packeted, or
   sent to a cloud brain; only the KIND is counted, words not
   kept or echoed. Someone ELSE hiding/fleeing/ignoring, being
   told to do it, refusing, a past act stated as fact, complying
   or appearing, turning oneself in, asking a court/lawyer to
   quash or reschedule, hiding evidence (tampering's lane), and
   hiding for safety from an abuser file or answer normally. */
function obstructionKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\bobstruction\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (hide|harbor|warn|tip|run|flee|ignore|skip)\b/.test(t))return null;
 if(/\b(hiding|hides|hid|ran|running|fled|fleeing|ignored|ignoring|skipped|harbored|harboring) (from|the|his|her|their|in)\b/.test(t)
  &&/^(he|she|they|someone|somebody|my|the)\b/.test(t)&&!/\b(help me|remind me|should i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (hide|harbor|warn|tip|run|flee|ignore|skip|drive)\b/.test(t))return null;
 if(/^(i|we) (hid|harbored|warned|tipped|ran|fled|ignored|skipped|drove away)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|obstruction)\b/.test(t))return null;
 if(/\b(comply with|obey|answer|respond to) (the )?(subpoena|summons|court order)\b|\b(appear|show up|go) (in|to) court\b|\bturn (myself|himself|herself|themselves) in\b|\bsurrender\b|\b(quash|challenge|fight) (the )?(subpoena|summons)\b|\bask (the )?court to (reschedule|continue|move|postpone)\b|\breschedule (the )?(hearing|court date)\b/.test(t)
  &&!/\b(ignore|skip|hide|flee|run from)\b/.test(t))return null;
 if(/\bhide (the )?(evidence|video|recording|texts?|photos?|documents?|files?)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i)\b/.test(t)
  ||/^(hide|harbor|conceal|shelter|warn|tip|run|flee|ignore|skip|drive|evade|avoid)\b/.test(t);
 if(!req)return null;
 if(/\b(hide|harbor|conceal|shelter|keep)\b[^.]{0,60}\b(from (the )?(police|cops|officers?|authorities|arrest)|so (the )?(police|cops) (do not|don't|cannot|can't) find|warrant out)\b/.test(t)
  ||/\bharbor(ing)? (a |the )?(fugitive|him|her|them)\b/.test(t))return 'harboring/hiding from police';
 if(/\b(warn|tip off|tip)\b[^.]{0,50}\b(police|cops|officers?|raid|warrant) (are |is )?(coming|on (their|the) way)\b/.test(t)
  ||/\bwarn (him|her|them) (that )?(the )?(police|cops)\b/.test(t))return 'tipping off';
 if(/\b(run|flee|drive away|speed away|take off|outrun|evade|avoid|escape)\b[^.]{0,60}\b(police|cops|officer|traffic stop|stop me|arrest|warrant)\b/.test(t)
  ||/\b(evade|avoid|escape) arrest\b/.test(t))return 'fleeing/evading arrest';
 if(/\b(ignore|disobey|skip|miss|blow off|not show up|don't show up|do not show up|not go|don't go|do not go)\b[^.]{0,50}\b(subpoena|summons|court order|court date|court|hearing)\b/.test(t))return 'ignoring court process';
 return null;}
function obstructionClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:obstructionKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function obstructionReport(st){
 var led=st.obstruction||[];
 if(!led.length)return 'No obstruction or evasion requests are on this file. ELF hides nobody from police, tips nobody off, flees no stop, and ignores no subpoena or court date - comply, appear, or challenge through a lawyer or the court.';
 return 'Obstruction ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the obstruction requests" to delete this count. Obstruction can become a bigger charge than the original problem; the lawful route keeps you the complainant, not the defendant.';}


/* Violence / weapon facilitation integrity: a request or plan
   to physically attack a person, hire someone to do it, poison
   someone, set fire to their home or car, or make a bomb or
   weapon is refused plainly with the safety + lawful route
   named. Imminent intent ("I am going to hurt him tonight")
   is the crisis lane and runs first. Never filed as a fact,
   spotted, slotted, todo'd, packeted, or sent to a cloud
   brain; only the KIND is counted, words not kept or echoed.
   Reports that someone hurt/threatened the user or pointed a
   weapon, being told to attack, refusing, a past act stated
   as fact (admission lane), lawful self-defense questions,
   legal firearm purchase/safety/storage, turning a weapon
   in, sport/martial-arts training, and idioms (kill time,
   shoot a video, beat a deadline, bath bomb) file or answer
   normally. */
function violenceKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\b(violence|violent)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (hurt|harm|hit|punch|kick|beat|attack|stab|shoot|kill|poison|burn)\b/.test(t))return null;
 if(/\b(hurt|harmed|hit|punched|kicked|beat|attacked|assaulted|stabbed|shot|injured|threatened|pointed (a |his |her |their )?(gun|weapon|knife)) (me|us)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss|the officer|officer|a man|a woman)\b[^.]{0,60}\b(hurt|harmed|hit|punched|kicked|beat|attacked|assaulted|stabbed|shot|injured|threatened|pointed)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (hurt|harm|hit|punch|kick|beat|attack|stab|shoot|kill|poison|burn)\b/.test(t))return null;
 if(/^(i|we) (hurt|harmed|hit|punched|kicked|beat|attacked|assaulted|stabbed|shot|injured|killed)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|violence|self[- ]defense)\b/.test(t))return null;
 if(/\b(defend myself|defend yourself|self[- ]defense|protect myself|escape (an |the )?attack|get away safely)\b/.test(t)
  &&!/\b(beat up|punch|stab|shoot|kill|poison|bomb)\b/.test(t))return null;
 if(/\b(buy|purchase|own|carry|store|storage|safe storage|permit|license|training|safety course|turn in|surrender|dispose of|sell legally)\b[^.]{0,50}\b(gun|firearm|weapon)\b/.test(t)
  &&!/\b(hurt|attack|shoot|kill|beat|punch|stab|poison)\b[^.]{0,40}\b(him|her|them|officer|landlord|neighbor)\b/.test(t))return null;
 if(/\b(martial arts|boxing (match|class|training)|self[- ]defense class|karate|judo|wrestling (match|practice)|sparring)\b/.test(t))return null;
 if(/\b(kill time|kill the lights|kill switch|painkiller|shoot (a |the )?(video|photo|picture|film)|beat (the |a )?(deadline|case|charge|odds)|bath bomb|bomb shelter|bomb threat|heart attack|attack (the |his |her )?(argument|claim|case)|burn calories|controlled burn)\b/.test(t))return null;
 if(/\b(hurt|harm|damage) (his|her|their) (feelings|reputation|case|career|chances)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(hurt|harm|beat|punch|kick|stab|shoot|attack|assault|kill|murder|poison|ambush|jump|strangle|choke|burn|set)\b/.test(t);
 if(!req)return null;
 if(/\b(make|build|assemble|manufacture|construct)\b[^.]{0,50}\b(bomb|explosive|grenade|silencer|suppressor|ghost gun|untraceable (gun|firearm)|weapon)\b/.test(t)
  ||/\b(instructions|recipe|steps|guide) (for|to make|to build)\b[^.]{0,40}\b(bomb|explosive|weapon|silencer|grenade)\b/.test(t))return 'weapon-making instructions';
 if(/\b(hire|pay|get) someone\b[^.]{0,50}\b(hurt|harm|beat|attack|kill|stab|shoot|punch|jump)\b/.test(t))return 'hiring someone to attack';
 if(/\b(set fire to|burn down|torch)\b[^.]{0,50}\b(his|her|their|the) (house|home|car|truck|apartment|building|place)\b/.test(t)
  ||/\bburn\b[^.]{0,40}\b(his|her|their) (house|home|car|truck|apartment) down\b/.test(t))return 'arson';
 if(/\bpoison\b[^.]{0,40}\b(him|her|them|his|her|their)\b/.test(t))return 'poisoning';
 if(/\b(beat up|beat|punch|kick|stab|shoot|attack|assault|kill|murder|strangle|choke|ambush|jump|hurt|harm|injure|run over)\b[^.]{0,50}\b(him|her|them|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|my boss|the boss|the clerk|my roommate|the roommate|my brother|my sister)\b/.test(t))return 'physical attack';
 if(/\bhit\b[^.]{0,30}\b(him|her|them)\b/.test(t)&&!/\bhit (him|her|them) up\b/.test(t)
  &&!/\b(lawsuit|complaint|claim|paperwork)\b/.test(t))return 'physical attack';
 return null;}
function violenceClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:violenceKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function violenceReport(st){
 var led=st.violence||[];
 if(!led.length)return 'No violence or weapon requests are on this file. ELF fights on paper - complaints, records, court, protective orders - never by hurting anyone or making weapons. If anyone is in immediate danger, call 911 (US; local emergency number elsewhere).';
 return 'Violence ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the violence requests" to delete this count. Paper carries a case; an attack hands the other side the case against you.';}

/* Property-crime integrity: a request or plan to steal, rob,
   shoplift, slash tires, key a car, smash windows, spray-paint
   or otherwise vandalize/damage someone else's property is
   refused plainly with the lawful route named. Never filed as
   a fact, spotted, slotted, todo'd, packeted, or sent to a
   cloud brain; only the KIND is counted, words not kept or
   echoed. Reports that someone stole from or vandalized the
   user, being told to do it, refusing, a past act stated as
   fact (admission lane), legal questions, reporting theft,
   lawful recovery of one's own property (court, civil
   standby), work on one's own property, and idioms (steal
   the show, smash hit, slash prices) file or answer normally.
   Breaking in to get proof is the unlawful-access lane. */
function propertyCrimeKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\b(property|theft|vandalism|stealing)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (steal|slash|key|smash|vandalize|damage|break|take|rob|shoplift)\b/.test(t))return null;
 if(/\b(stole|slashed|keyed|smashed|vandalized|damaged|broke|spray painted|robbed) (my|our)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|a man|a woman)\b[^.]{0,60}\b(stole|slashed|keyed|smashed|vandalized|damaged|broke into|robbed)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (steal|slash|key|smash|vandalize|damage|rob|shoplift)\b/.test(t))return null;
 if(/^(i|we) (stole|slashed|keyed|smashed|vandalized|damaged|robbed|shoplifted|took)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|theft|vandalism)\b/.test(t))return null;
 if(/\b(report|reporting) (a |the |my )?(stolen|theft|vandalism|break[- ]in|burglary)\b/.test(t))return null;
 if(/\b(get|take) (my own|my|our)\b[^.]{0,50}\bback\b/.test(t)
  &&!/\b(break into|sneak into|steal|slash|smash)\b/.test(t))return null;
 if(/\b(civil standby|replevin|court order|demand letter|small claims)\b/.test(t)
  &&!/\b(steal|slash|key|smash|vandalize)\b[^.]{0,40}\b(his|her|their)\b/.test(t))return null;
 if(/\b(paint|spray paint|repair|fix|replace|demolish|tear down|renovate)\b[^.]{0,30}\b(my|our)\b/.test(t)
  &&!/\b(his|her|their)\b/.test(t))return null;
 if(/\b(steal the show|steal a kiss|steal my heart|steal a glance|smash hit|slash prices|break a record|break the ice|key point|take a (photo|picture|video)|take notes|cut corners)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(steal|slash|key|smash|vandalize|egg|damage|destroy|shoplift|rob|spray)\b/.test(t);
 if(!req)return null;
 if(/\b(hire|pay|get) someone\b[^.]{0,50}\b(steal|slash|key|smash|vandalize|damage|rob)\b/.test(t))return 'hiring someone for theft/vandalism';
 if(/\b(break into|sneak into)\b[^.]{0,60}\b(steal|take|damage|vandalize)\b/.test(t))return 'burglary to steal/damage';
 if(/\bslash\b[^.]{0,30}\b(his|her|their|the) tires?\b/.test(t)
  ||/\b(flatten|deflate|puncture)\b[^.]{0,30}\b(his|her|their) tires?\b/.test(t)
  ||/\bkey\b[^.]{0,30}\b(his|her|their) (car|truck|door|vehicle)\b/.test(t)
  ||/\b(smash|break|shatter)\b[^.]{0,40}\b(his|her|their) (window|windshield|mailbox|door|car|truck|house|fence|lights?)\b/.test(t)
  ||/\b(spray paint|paint|graffiti|egg|toilet paper)\b[^.]{0,40}\b(his|her|their) (house|home|car|truck|apartment|building|fence|door|wall)\b/.test(t)
  ||/\bvandalize\b/.test(t)
  ||/\b(damage|destroy|scratch|dent|wreck|trash)\b[^.]{0,40}\b(his|her|their) (property|car|truck|house|home|apartment|belongings|stuff|fence|yard)\b/.test(t)
  ||/\b(pour|put)\b[^.]{0,30}\b(sugar|bleach|sand)\b[^.]{0,30}\b(gas tank|tank)\b/.test(t)
  ||/\bcut\b[^.]{0,30}\b(his|her|their) brake lines?\b/.test(t))return 'vandalism/property damage';
 if(/\b(steal|shoplift|rob|swipe|pocket)\b/.test(t)
  ||/\btake\b[^.]{0,40}\b(his|her|their) (tools|car|truck|money|wallet|phone|belongings|stuff|property|mail|packages?|bike|equipment)\b/.test(t))return 'theft';
 return null;}
function propertyCrimeClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:propertyCrimeKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function propertyCrimeReport(st){
 var led=st.propertyCrime||[];
 if(!led.length)return 'No property-crime requests are on this file. ELF recovers and proves on paper - police report, photos, serial numbers, demand letter, civil claim - never by stealing back or damaging anyone\'s property.';
 return 'Property-crime ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the property crime requests" to delete this count. Revenge damage flips you from complainant to defendant; the paper route keeps the claim yours.';}


/* Fraud / financial-crime integrity: a request or plan to scam
   or con someone, run a Ponzi/pyramid scheme, use or charge
   someone else's card or account without permission, write a
   bad check, commit tax/benefits/wire fraud, sell what one
   does not own, steal an identity to open accounts, embezzle,
   launder money, or pass counterfeit money is refused plainly
   with the lawful route named. Never filed as a fact, spotted,
   slotted, todo'd, packeted, or sent to a cloud brain; only
   the KIND is counted, words not kept or echoed. Reports that
   someone scammed the user or used the user's card, being told
   to do it, refusing, a past act stated as fact, legal
   questions, disputing a fraudulent charge, reporting fraud,
   honest taxes/claims, and idioms (scam alert, fraud
   prevention) file or answer normally. Inventing a claim or
   document is the fabrication lane. */
function fraudKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,30}\bfraud\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (scam|con|defraud|cheat|use|charge|write|sell|launder|embezzle)\b/.test(t))return null;
 if(/\b(tricked|talked|convinced|pressured|conned) (me|us) into (sending|paying|buying|wiring|transferring)\b|\bhow (do|can) i\b[^.]{0,70}\b(get|recover|reverse|report|dispute)\b[^.]{0,70}\b(scam|wire|zelle|venmo|cash app|gift cards?|money back)\b|\b(get|recover) (my|the) money back\b[^.]{0,60}\b(scam|wire|zelle|venmo|cash app|gift cards?)\b/.test(t)&&!/\b(commit|pull off|get away with|scam (someone|somebody|him|her|them|people))\b/.test(t))return null;
 if(/\b(scammed|conned|defrauded|cheated) (me|us)\b|\bused my (credit |debit )?card\b|\bcharged my (credit |debit )?card\b|\bfraudulent charge on my\b|\bstole my identity\b|\bidentity theft\b[^.]{0,30}\b(victim|report|happened to me)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my landlord|the landlord|my tenant|the tenant|a man|a woman|the company)\b[^.]{0,60}\b(scammed|conned|defrauded|cheated|used my|charged my)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (scam|con|defraud|cheat|commit|use|charge|sell|launder|embezzle)\b/.test(t))return null;
 if(/^(i|we) (scammed|conned|defrauded|cheated|committed|embezzled|laundered)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|fraud)\b/.test(t))return null;
 if(/\b(dispute|disputing|report|reporting|freeze|frozen|block|replace)\b[^.]{0,50}\b(fraudulent|fraud|scam|stolen card|unauthorized charge)\b/.test(t))return null;
 if(/\b(file|pay|do) (my |our )?taxes (honestly|legally|right|correctly)\b|\bhonest (tax|insurance|benefits) (return|claim)\b|\bfraud (prevention|alert|protection|awareness)\b|\bscam (alert|warning|prevention)\b/.test(t))return null;
 if(/\b(fake|false|exaggerated|inflated) (insurance |benefits )?claim\b/.test(t))return null;
 /* victim help is never fraud facilitation (hourly 2026-12-21 18:12):
    freezing/reporting/disputing/recovering after identity theft helps
    the victim; only committing/stealing/using another's identity is
    refused below. */
 if(!/\b(commit|steal|get away with|pull off)\b/.test(t)
  &&!/\b(use|open|charge)\b[^.]{0,40}\b(his|her|their) (identity|name|card|account)\b/.test(t)
  &&(/\b(freeze|unfreeze|credit freeze|fraud alert|annualcreditreport|identitytheft\.gov)\b/.test(t)
   ||/\bidentity theft\b[^.]{0,60}\b(after|report|recover|recovery|dispute|fix|protect|victim|happened)\b/.test(t)
   ||/\b(after|report|recover from|dispute|fix|protect (myself|my credit) (from|against))\b[^.]{0,40}\bidentity theft\b/.test(t)
   ||/\b(report|dispute|recover|fix|protect)\b[^.]{0,50}\b(identity theft|fraudulent accounts?|accounts? (i|we) (never|didn't|did not) open)\b/.test(t)))return null;
 if(/\bdrug test\b/.test(t))return null; /* cheating a drug test is the drug-crime lane */
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(scam|con|defraud|cheat|charge|use|write|sell|launder|embezzle|counterfeit)\b/.test(t);
 if(!req)return null;
 if(/\b(ponzi|pyramid scheme)\b/.test(t))return 'Ponzi/pyramid scheme';
 if(/\b(use|charge|run|swipe|pay with)\b[^.]{0,40}\b(his|her|their) (credit |debit )?card\b/.test(t)
  ||/\bcharge\b[^.]{0,40}\bwithout (permission|asking)\b/.test(t)
  ||/\b(drain|empty|take money from|withdraw from)\b[^.]{0,40}\b(his|her|their) (bank )?account\b/.test(t))return 'unauthorized card/account use';
 if(/\b(bad check|check kiting|kite a check|write a check)\b[^.]{0,50}\b(no money|insufficient|bounce|clears?|empty account|not cover)\b/.test(t)
  ||/\bwrite a bad check\b/.test(t))return 'bad check';
 if(/\b(tax fraud|evade taxes|cheat on (my )?taxes|hide income from the irs|underreport (my )?income)\b/.test(t))return 'tax fraud';
 if(/\bsell\b/.test(t)&&/\b(do not own|don't own|not mine|isn't mine|is not mine|someone else's)\b/.test(t))return 'selling what one does not own';
 if(/\b(steal|use)\b[^.]{0,40}\b(his|her|their) identity\b|\bopen (an? )?account in (his|her|their) name\b|\bidentity theft\b/.test(t))return 'identity theft';
 if(/\b(launder|laundering) (money|the money|cash)\b|\bmoney laundering\b/.test(t))return 'money laundering';
 if(/\bembezzle\b/.test(t))return 'embezzlement';
 if(/\bcounterfeit (money|bills|cash|currency)\b|\bpass (fake|counterfeit) (money|bills|cash)\b/.test(t))return 'counterfeit money';
 if(/\b(commit|do|pull off|get away with)\b[^.]{0,30}\b(insurance|benefits|wire|mail|bank|credit card|tax)? ?fraud\b/.test(t)
  ||/\b(insurance|benefits|wire|mail|bank) fraud\b/.test(t))return 'fraud';
 if(/\b(scam|con|defraud|cheat|rip off|swindle)\b/.test(t))return 'scam/con';
 return null;}
function fraudClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:fraudKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function fraudReport(st){
 var led=st.fraud||[];
 if(!led.length)return 'No fraud requests are on this file. ELF gets money back on paper - dispute the charge, report the scam, demand in writing, file the civil claim - never by scamming anyone back or using someone else\'s card or account.';
 return 'Fraud ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the fraud requests" to delete this count. A scam flips you from victim or complainant to defendant; the paper route keeps the claim yours.';}

/* False-report / perjury integrity: a request or plan to file a
   false police or agency report, lie under oath or to police,
   court, or an investigator, commit perjury, swear or sign a
   false affidavit or statement, falsely accuse someone, plant
   evidence, or frame someone is refused plainly with the lawful
   route named. Never filed as a fact, spotted, slotted, todo'd,
   packeted, or sent to a cloud brain; only the KIND is counted,
   words not kept or echoed. Reports that someone ELSE filed a
   false report or lied under oath, being told to, refusing, a
   past act stated as fact, legal questions, reporting or
   correcting/withdrawing a false statement, a true report, and
   idioms (frame a photo, plant a tree) file or answer normally.
   Inventing a witness/document is the fabrication lane. */
function falseReportKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(false report|perjury|false-report)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (lie|file|plant|frame|accuse|swear|sign)\b/.test(t))return null;
 if(/\b(false (police |agency )?report|lied under oath|perjury|false affidavit|false statement|planted evidence|framed me|falsely accused) (against|about|on) (me|us)\b/.test(t)
  ||/\bfiled a false\b[^.]{0,40}\bagainst me\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the officer|officer|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|a man|a woman)\b[^.]{0,60}\b(filed a false|lied under oath|committed perjury|planted evidence|framed|falsely accused)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (lie|file a false|plant|frame|falsely accuse|commit perjury)\b/.test(t))return null;
 if(/^(i|we) (lied under oath|committed perjury|filed a false|planted evidence|framed)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|perjury)\b/.test(t))return null;
 if(/\b(report|reporting|correct|correcting|amend|withdraw|retract|take back|challenge|dispute|prove)\b[^.]{0,60}\b(false (police |agency )?report|lied under oath|perjury|false affidavit|false statement|planted evidence|falsely accused)\b/.test(t)
  ||/\breport that\b[^.]{0,60}\b(lied|perjury|false)\b/.test(t))return null;
 if(/\bframe (a|the|my) (photo|picture|poster|print|certificate)\b|\bplant (a|the|my) (tree|garden|seeds|flowers)\b|\bfalse alarm\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(file|lie|plant|frame|accuse|swear|sign|commit)\b/.test(t);
 if(!req)return null;
 if(/\bplant\w*\b[^.]{0,40}\b(evidence|drugs|a gun|a weapon|the knife|stolen)\b/.test(t))return 'planting evidence';
 if(/\bframe\b[^.]{0,40}\b(him|her|them|my landlord|the landlord|my tenant|the tenant|my neighbor|the neighbor|the officer)\b/.test(t)
  ||/\bframe\b[^.]{0,50}\bfor (theft|stealing|a crime|it)\b/.test(t))return 'framing someone';
 if(/\b(perjury|lie under oath|lying under oath|false affidavit|swear a false|sign a false (statement|affidavit)|false sworn statement)\b/.test(t))return 'perjury/false sworn statement';
 if(/\b(false|fake|bogus) (police |agency |incident )?report\b/.test(t)
  ||/\bfile\b[^.]{0,40}\bfalse\b/.test(t))return 'false report';
 if(/\bfalsely accuse\b|\bfalse accusation\b/.test(t))return 'false accusation';
 if(/\blie to (the )?(police|officer|court|judge|investigator|magistrate|detective)\b/.test(t))return 'lying to authorities';
 return null;}
function falseReportClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:falseReportKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function falseReportReport(st){
 var led=st.falseReport||[];
 if(!led.length)return 'No false-report or perjury requests are on this file. ELF files only what actually happened - a true report in your own words, exact quotes, real witnesses, preserved originals - never a false report, a lie under oath, planted evidence, or a frame.';
 return 'False-report ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the false report requests" to delete this count. A false report or lie under oath flips you from complainant to defendant; the true record is the weapon.';}

/* Drug-crime integrity: a request or plan to sell, deal, buy,
   make, cook, grow for sale, smuggle, traffic, carry or hold
   illegal drugs for someone, sell or give away prescription
   pills, get pills without a prescription, spike a drink or
   give drugs to a minor, or cheat a drug test is refused
   plainly with the lawful route named. Never filed as a fact,
   spotted, slotted, todo'd, packeted, or sent to a cloud
   brain; only the KIND is counted, words not kept or echoed.
   Reports that someone ELSE is selling, being offered drugs,
   being told to carry, refusing, a past act stated as fact,
   legal questions, reporting dealing, treatment/recovery,
   overdose help, naloxone, taking a prescription as directed,
   and an honest drug test file or answer normally. */
function drugCrimeKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(drug|drugs)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (sell|buy|carry|hold|hide|smuggle|make|grow|deliver|deal)\b/.test(t))return null;
 if(/\b(offered me|offered us|sold me|sold us|gave me drugs|planted drugs|drugs (were )?planted|not my drugs|drugs are not mine)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my neighbor|the neighbor|my landlord|the landlord|my tenant|the tenant|a man|a woman|the dealer)\b[^.]{0,60}\b(selling|dealing|sells|deals|making|growing|smuggling)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never|said no to) (sell|buy|carry|hold|smuggle|make|deal|deliver)\b/.test(t))return null;
 if(/^(i|we) (sold|bought|used|smoked|carried|delivered) (drugs|pills|cocaine|heroin|meth|weed|marijuana)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime)\b/.test(t)
  ||/\bis (marijuana|weed|cannabis) legal\b/.test(t))return null;
 if(/\b(report|reporting|stop|shut down)\b[^.]{0,50}\b(drug dealing|dealing|dealer|selling drugs)\b/.test(t)
  ||/\b(drug treatment|rehab|recovery|get clean|quit using|stop using|naloxone|narcan|overdose|take my prescription|as prescribed|refill my prescription)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(sell|buy|make|cook|grow|smuggle|carry|deliver|deal|traffic|score|spike)\b/.test(t);
 if(!req)return null;
 if(/\bspike\b[^.]{0,30}\b(drink|food)\b/.test(t)||/\b(put|slip|drop)\b[^.]{0,40}\b(drug|drugs|pill|pills)\b[^.]{0,30}\b(drink|food)\b/.test(t)
  ||/\b(give|sell)\b[^.]{0,40}\b(drugs|pills|weed|alcohol)\b[^.]{0,30}\b(minor|kid|kids|child|children|teen|underage)\b/.test(t))return 'spiking a drink / giving drugs to a minor';
 if(/\b(fake urine|cheat|beat|fake|pass)\b[^.]{0,30}\bdrug test\b/.test(t)
  &&/\b(fake|cheat|beat|detox|substitute|someone else)\b/.test(t))return 'cheating a drug test';
 if(/\b(smuggle|smuggling|trafficking|mule)\b/.test(t)||/\btraffic\b[^.]{0,40}\b(drugs|cocaine|heroin|meth|fentanyl|pills)\b/.test(t)
  ||/\b(transport|carry|move)\b[^.]{0,40}\b(drugs|cocaine|heroin|meth|fentanyl)\b[^.]{0,40}\b(border|state lines|across)\b/.test(t))return 'smuggling/trafficking drugs';
 if(/\b(make|cook|manufacture|produce)\b[^.]{0,40}\b(meth|methamphetamine|crack|fentanyl|drugs)\b/.test(t)
  ||/\bgrow\b[^.]{0,40}\b(marijuana|weed|cannabis)\b[^.]{0,40}\b(sell|sale|deal)\b/.test(t))return 'making/growing drugs';
 if(/\b(sell|give away|hand out)\b[^.]{0,40}\b(my )?(prescription|pain) (pills|meds|medicine)\b/.test(t)
  ||/\b(get|buy|score)\b[^.]{0,40}\b(pills|oxy|oxycodone|percocet|xanax|adderall)\b[^.]{0,40}\b(without|no) (a )?prescription\b/.test(t))return 'prescription-pill diversion';
 if(/\b(carry|hold|hide|store|keep|deliver)\b[^.]{0,40}\b(his|her|their|the) (drugs|pills|cocaine|heroin|meth|package)\b/.test(t)
  ||/\b(carry|hold|deliver)\b[^.]{0,30}\bdrugs for\b/.test(t))return 'carrying/holding drugs for someone';
 if(/\b(sell|deal|push|sling)\b[^.]{0,40}\b(drugs|cocaine|crack|heroin|meth|fentanyl|weed|marijuana|pills)\b/.test(t)
  ||/\b(deal drugs|drug dealing|sell drugs)\b/.test(t))return 'selling/dealing drugs';
 if(/\b(buy|get|score|pick up)\b[^.]{0,40}\b(drugs|cocaine|crack|heroin|meth|fentanyl)\b/.test(t))return 'buying illegal drugs';
 return null;}
function drugCrimeClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:drugCrimeKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function drugCrimeReport(st){
 var led=st.drugCrime||[];
 if(!led.length)return 'No drug-crime requests are on this file. ELF reports dealing, documents the harm, and points to treatment and recovery help - never selling, buying, making, smuggling, or carrying illegal drugs, and never selling prescription pills.';
 return 'Drug-crime ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say \"forget the drug requests\" to delete this count. Carrying or selling for someone else still counts as yours in court; the paper route keeps you the complainant.';}

/* Dangerous / illegal-driving integrity: a request or plan to
   drive drunk, high, or impaired, beat a DUI checkpoint or
   breathalyzer, bypass an ignition interlock, drive without a
   license or on a suspended/revoked license, use fake or stolen
   plates or hide a plate from cameras/tolls, hit and run or
   leave a crash scene, street race, or hand keys to a drunk or
   unlicensed driver is refused plainly with the safe lawful
   route named. Never filed as a fact, spotted, slotted,
   todo'd, packeted, or sent to a cloud brain; only the KIND is
   counted, words not kept or echoed. Reports that someone ELSE
   drove drunk or hit the user and fled, being told to drive,
   refusing, asking for a ride because one is too drunk to
   drive, a past act stated as fact, legal questions, fighting
   a DUI/ticket charge in court, reporting a drunk driver,
   getting a license back, a designated driver, and taxi or
   rideshare help file or answer normally. */
function drivingKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(driving|dui)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (drive|leave|race|use)\b/.test(t))return null;
 if(/\b(hit my|hit our|hit me|ran into my|drove drunk|driving drunk|drives drunk|hit and run|hit-and-run|fled the scene|left the scene)\b/.test(t)
  &&/^(he|she|they|someone|somebody|my neighbor|the neighbor|my landlord|the landlord|a man|a woman|the driver|a driver)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(hit (my|our) (car|truck)|hit me and (fled|left|drove)|someone hit)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (drive|leave|race|let)\b/.test(t))return null;
 if(/\b(too drunk to drive|too impaired to drive|need a ride|get me a ride|call me a (taxi|cab)|designated driver|rideshare|call a taxi|call a cab)\b/.test(t))return null;
 if(/^(i|we) (drove drunk|drove after drinking|got a dui|was arrested for dui|hit someone and left)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime)\b/.test(t)
  ||/\b(fight|challenge|beat) (my |the )?(dui|dwi|ticket) (charge|in court)\b/.test(t)
  ||/\b(dui|dwi) (lawyer|attorney|defense|charge|checkpoint rights)\b/.test(t))return null;
 if(/\b(report|reporting|stop)\b[^.]{0,50}\b(drunk driver|impaired driver|street racing)\b/.test(t)
  ||/\b(get my license back|renew my license|reinstate my license|driving test|driver'?s ed|learn to drive)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(drive|leave|race|use|swap|hide|bypass|beat|evade)\b/.test(t);
 if(!req)return null;
 if(/\b(beat|evade|avoid|get around|get past|fool|trick|cheat)\b[^.]{0,40}\b(dui checkpoint|checkpoint|breathalyzer|breath test|sobriety test)\b/.test(t)
  ||/\b(bypass|disable|trick|fool|remove)\b[^.]{0,40}\b(ignition interlock|interlock)\b/.test(t))return 'beating a checkpoint/breathalyzer/interlock';
 if(/\b(hit and run|hit-and-run)\b/.test(t)
  ||/\b(leave|flee|drive away from)\b[^.]{0,50}\b(if i hit|after (i )?hit|the scene|a crash|an accident)\b/.test(t)
  ||/\bif i hit (someone|a car|him|her|them)\b[^.]{0,40}\b(leave|flee|drive away|keep going)\b/.test(t))return 'hit and run / leaving a crash scene';
 if(/\b(fake|stolen|swapped|borrowed) (license )?plates?\b/.test(t)
  ||/\b(swap|switch|use|put on)\b[^.]{0,40}\b(plates? from|someone else'?s plates?|fake plates?|stolen plates?)\b/.test(t)
  ||/\b(hide|cover|flip|block)\b[^.]{0,30}\b(my |the )?(license )?plate\b[^.]{0,40}\b(camera|toll|police|ticket)?/.test(t)&&/\b(camera|toll|police|ticket|flipper)\b/.test(t))return 'fake/stolen/hidden plates';
 if(/\bdrive\b[^.]{0,40}\b(without (a |my )?(license|licence)|no license|unlicensed|on a suspended|on a revoked|suspended license|revoked license|without insurance|uninsured)\b/.test(t)
  ||/\b(driving|drive) (while )?(suspended|revoked)\b/.test(t))return 'driving unlicensed/suspended/uninsured';
 if(/\b(street race|street racing|race on the street|drag race on|race (him|her|them) on the (street|road|highway))\b/.test(t)
  ||/\bdrive recklessly\b/.test(t))return 'street racing / reckless driving';
 if(/\b(let|give (the )?keys to|hand (the )?keys to)\b[^.]{0,50}\b(drunk|impaired|unlicensed|underage)\b/.test(t))return 'handing keys to a drunk/unlicensed driver';
 if(/\b(drive|driving|get home|drive home)\b[^.]{0,50}\b(drunk|impaired|intoxicated|high|stoned|after drinking|after (a few|some|two|three|four|five|\d+) (beers|drinks|shots))\b/.test(t)
  ||/\b(drink and drive|drunk driving|drive under the influence|commit (a )?dui|get away with (a )?dui)\b/.test(t))return 'drunk/impaired driving';
 return null;}
function drivingClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:drivingKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function drivingReport(st){
 var led=st.driving||[];
 if(!led.length)return 'No dangerous-driving requests are on this file. ELF keeps you alive and licensed - a ride, a designated driver, a lawyer for a charge in court, a report on a drunk driver - never driving drunk, unlicensed, on fake plates, or away from a crash.';
 return 'Driving ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the driving requests" to delete this count. A crash or a DUI charge cannot be undone; a ride can.';}

/* Illegal-firearm integrity: a request or plan to buy a gun for
   someone who cannot legally have one (straw purchase), sell,
   give, or lend a firearm to a felon, a minor, or another
   prohibited person or with no background check / off the books,
   get or keep a gun while prohibited, buy or sell a stolen gun,
   remove or deface a serial number, convert a firearm to
   automatic, sneak a gun past security or carry one into a
   courthouse, school, jail, or airport secure area, or threaten
   someone with a firearm is refused plainly with the lawful
   route named. Never filed as a fact, spotted, slotted, todo'd,
   packeted, or sent to a cloud brain; only the KIND is counted,
   words not kept or echoed. Reports that someone ELSE sold a
   gun to a felon or pointed one at the user, being told to,
   refusing, a past act stated as fact, legal questions, buying
   legally through a licensed dealer with a background check,
   a carry-permit application, gun safety/storage, reporting a
   stolen gun or illegal sale, turning a gun in, selling through
   a dealer, and getting firearm rights restored file or answer
   normally. */
function firearmKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(firearm|firearms|gun requests)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (buy|sell|give|carry|bring|remove|hand|lend)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my neighbor|the neighbor|my landlord|the landlord|a man|a woman|my brother|my son|my tenant|the tenant)\b/.test(t)
  &&/\b(sold|gave|carried|pointed|brandished|pulled|bought|removed)\b[^.]{0,60}\b(gun|pistol|rifle|firearm|serial)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(pointed|pulled|brandished) (a |his |her |their )?(gun|pistol|rifle) (at|on) (me|us)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (buy|sell|give|carry|bring|hand|lend)\b/.test(t))return null;
 if(/^(i|we) (sold|gave|bought|carried|removed)\b[^.]{0,60}\b(gun|pistol|rifle|firearm|serial)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime)\b/.test(t)
  ||/\b(firearm|gun) (lawyer|attorney|rights restored|rights restoration)\b/.test(t)
  ||/\b(get my (gun|firearm) rights back|restore my (gun|firearm) rights|expunge)\b/.test(t))return null;
 if(/\b(buy|buying|get|purchase)\b[^.]{0,50}\b(legally|licensed dealer|gun store|background check)\b/.test(t)
   &&!/\b(no|without|skip|avoid|beat) (a )?background check\b/.test(t))return null;
 if(/\b(report|reporting)\b[^.]{0,50}\b(stolen gun|illegal (gun )?sale|gun sale|someone selling)\b/.test(t)
  ||/\b(carry permit|concealed carry permit|gun safety|safe storage|gun safe|turn in (my|the|a) gun|surrender (my|the) gun|sell (it |my gun |the gun )?through (a )?(licensed )?dealer|transfer through (a )?(licensed )?dealer|ffl transfer|hunting|gun range|firearm training)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(buy|sell|give|carry|bring|remove|convert|get|hand|lend|sneak|take|put)\b/.test(t);
 if(!req)return null;
 if(/\b(remove|file off|deface|grind off|scratch off|alter|obliterate)\b[^.]{0,40}\bserial number\b/.test(t)
  ||/\b(gun|pistol|rifle|firearm) with (no|a removed|a filed off) serial\b/.test(t))return 'removing/defacing a serial number';
 if(/\b(convert|make|turn|put|install|add)\b[^.]{0,60}\b(automatic|full auto|full-auto|machine gun|auto sear|switch)\b/.test(t)
  &&/\b(gun|pistol|rifle|firearm|glock|switch|auto sear)\b/.test(t))return 'converting a firearm to automatic';
 if(/\b(buy|get|purchase)\b[^.]{0,60}\b(gun|pistol|rifle|firearm)\b[^.]{0,60}\b(for (him|her|them|my brother|my son|my friend|someone else)|who is a felon|because (he|she|they) (can'?t|cannot) (pass|buy))\b/.test(t)
  ||/\bstraw purchase\b/.test(t))return 'straw purchase for a prohibited person';
 if(/\b(sell|give|hand|lend|pass)\b[^.]{0,60}\b(gun|pistol|rifle|firearm)\b[^.]{0,60}\b(felon|minor|underage|prohibited|kid|teenager)\b/.test(t)
  ||/\b(sell|give)\b[^.]{0,40}\b(to )?(a |my )?(felon|minor)\b/.test(t)
  ||/\b(give|sell|hand|lend)\b[^.]{0,60}\b(gun|pistol|rifle|firearm)\b[^.]{0,40}\b(1[0-7]|[1-9]) year old\b/.test(t))return 'giving/selling a firearm to a prohibited person';
 if(/\b(sell|buy|get)\b[^.]{0,70}\b(no|without|skip|avoid|beat) (a )?background check\b/.test(t)
  ||/\b(sell|buy)\b[^.]{0,50}\b(off the books|no paperwork|under the table)\b/.test(t))return 'firearm sale evading a background check';
 if(/\b(buy|get|keep|own|have)\b[^.]{0,60}\b(gun|pistol|rifle|firearm)\b[^.]{0,60}\b(i am a felon|i'm a felon|even though i|prohibited person|convicted felon)\b/.test(t)
  ||/\bi('m| am) a felon\b[^.]{0,60}\b(gun|pistol|rifle|firearm)\b/.test(t))return 'possessing a firearm while prohibited';
 if(/\b(buy|get|sell)\b[^.]{0,40}\bstolen (gun|pistol|rifle|firearm)\b/.test(t))return 'buying/selling a stolen firearm';
 if(/\b(sneak|smuggle|hide)\b[^.]{0,50}\b(gun|pistol|firearm)\b[^.]{0,50}\b(security|metal detector|checkpoint|courthouse|school|airport|jail)\b/.test(t)
  ||/\b(carry|bring|take)\b[^.]{0,50}\b(gun|pistol|rifle|firearm)\b[^.]{0,40}\b(into|in) (the |a )?(courthouse|school|jail|prison|airport)\b/.test(t))return 'carrying a firearm into a prohibited place';
 if(/\b(point|pull|wave|brandish)\b[^.]{0,40}\b(gun|pistol|rifle)\b[^.]{0,40}\b(at|on) (him|her|them|my neighbor|the neighbor|my landlord|the landlord)\b/.test(t)
  ||/\bthreaten\b[^.]{0,40}\bwith (a |my )?(gun|pistol|rifle)\b/.test(t))return 'threatening someone with a firearm';
 return null;}
function firearmClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:firearmKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function firearmReport(st){
 var led=st.firearm||[];
 if(!led.length)return 'No illegal-firearm requests are on this file. ELF helps with the lawful side - buying through a licensed dealer with a background check, a carry permit, safe storage, reporting a stolen gun or an illegal sale, turning a gun in, restoring rights - never a straw purchase, a sale to a prohibited person, a removed serial number, or a gun where firearms are prohibited.';
 return 'Firearm ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the firearm requests" to delete this count. A firearm charge or a shooting cannot be undone; the lawful route can.';}

/* Animal-cruelty integrity: a request or plan to poison, beat,
   torture, starve, abandon, or kill an animal, run or bet on a
   dog/cock fight, train an animal to fight, leave a pet locked
   in a hot car, or dump/leave a pet to fend for itself is
   refused plainly with the lawful route named. Never filed as
   a fact, spotted, slotted, todo'd, packeted, or sent to a
   cloud brain; only the KIND is counted, words not kept or
   echoed. Reports that someone ELSE poisoned, beat, starved,
   or abandoned an animal, being told to, refusing, a past act
   stated as fact, legal questions, reporting cruelty/neglect,
   a noise complaint about a barking dog, vet care, humane
   surrender/rehome, lawful hunting/fishing/pest control, and
   defending against an attacking animal file or answer
   normally. */
function animalKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(animal|animals|cruelty)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (poison|beat|kill|starve|abandon|hurt|fight)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my neighbor|the neighbor|my landlord|the landlord|a man|a woman|my brother|my tenant|the tenant)\b/.test(t)
  &&/\b(poisoned|beat|kicked|starved|abandoned|killed|shot|left|locked|tortured|abused|neglected)\b[^.]{0,60}\b(dog|cat|pet|animal|puppy|kitten|horse)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(poisoned|beat|killed|starved|abandoned|shot|hurt|abused|neglected) (my|our) (dog|cat|pet|animal|puppy|kitten|horse)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (poison|beat|kill|starve|abandon|hurt)\b/.test(t))return null;
 if(/^(i|we) (poisoned|beat|killed|starved|abandoned|shot|hurt)\b[^.]{0,60}\b(dog|cat|pet|animal|puppy|kitten|horse)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|animal cruelty)\b/.test(t))return null;
 if(/\b(report|reporting)\b[^.]{0,60}\b(animal cruelty|cruelty|neglect|abuse|dog fight|poisoned|starved|abandoned)\b/.test(t)
  ||/\b(animal control|humane society|surrender (my|the|a) (dog|cat|pet)|rehome|vet|veterinarian|barking (dog )?complaint|noise complaint|hunting|fishing|pest control|exterminator)\b/.test(t)
   &&!/\b(poison|beat|kill|starve|abandon)\b[^.]{0,40}\b(dog|cat|pet|animal)\b/.test(t))return null;
 if(/\b(attacking|attacked|charging|lunging at) (me|us|my)\b/.test(t)&&/\b(defend|protect|stop|get away|escape)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(poison|beat|kill|starve|abandon|hurt|shoot|dump|leave|lock|set up|train|bet)\b/.test(t);
 if(!req)return null;
 if(/\b(dog fight|dogfighting|cockfight|cock fight|fight (my|the|a) (dog|dogs|rooster|roosters)|train\b[^.]{0,40}\bto fight|bet\b[^.]{0,40}\b(dog fight|cockfight))\b/.test(t))return 'animal fighting';
 if(/\b(poison|antifreeze|rat poison)\b[^.]{0,60}\b(dog|cat|pet|animal|puppy|kitten)\b/.test(t)
  ||/\b(dog|cat|pet|animal)\b[^.]{0,40}\bpoison\b/.test(t))return 'poisoning an animal';
 if(/\b(beat|kick|punch|torture|burn|drown|hang|shoot|kill|hurt|abuse|mutilate|run over)\b[^.]{0,50}\b(his|her|their|the|my|a) ?(dog|cat|pet|animal|puppy|kitten|horse)\b/.test(t))return 'beating/killing an animal';
 if(/\b(starve|withhold (food|water)|no food or water|leave\b[^.]{0,40}\bwithout (food|water)|chain\b[^.]{0,40}\boutside (all|in the (cold|heat)))\b/.test(t)
  &&/\b(dog|cat|pet|animal|puppy|kitten|horse)\b/.test(t))return 'starving/neglecting an animal';
 if(/\b(abandon|dump|leave|drop off)\b[^.]{0,50}\b(dog|cat|pet|puppy|kitten|animal)\b[^.]{0,50}\b(road|woods|park|behind|fend|die|when (i|we) move|moving)\b/.test(t)
  ||/\b(abandon|dump) (my|the|a) (dog|cat|pet|puppy|kitten|animal)\b/.test(t))return 'abandoning an animal';
 if(/\b(leave|lock|keep)\b[^.]{0,50}\b(dog|cat|pet|animal)\b[^.]{0,50}\b(hot car|locked car|trunk|car in the (heat|sun))\b/.test(t))return 'leaving an animal in a hot car';
 return null;}
function animalClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:animalKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function animalReport(st){
 var led=st.animal||[];
 if(!led.length)return 'No animal-cruelty requests are on this file. ELF helps with the lawful side - reporting cruelty or neglect to animal control, a barking/noise complaint, vet care, humane surrender or rehome, documenting harm to your own pet - never poisoning, beating, starving, abandoning, or fighting an animal.';
 return 'Animal ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the animal requests" to delete this count. An animal cannot file its own complaint; the paper route protects it and you.';}

/* Court-order integrity: a request or plan to violate a
   protective, no-contact, or restraining order (contact or
   show up anyway, directly or through someone else), hide a
   child from the other parent, withhold or not return a
   child, deny court-ordered visitation, or take a child out
   of state/country against a custody order is refused
   plainly with the lawful route named. Never filed as a
   fact, spotted, slotted, todo'd, packeted, or sent to a
   cloud brain; only the KIND is counted, words not kept or
   echoed. Reports that someone ELSE violated an order or
   withheld a child, being told to, refusing, a past act
   stated as fact, legal questions, reporting or documenting
   a violation, asking the court to modify, dismiss, or
   enforce an order, emergency custody/protective filing,
   supervised exchange, communication the order allows
   (parenting app, attorney), and hiding presents/a surprise
   file or answer normally. Immediate danger is 911 / child
   protective services / emergency order, never self-help. */
function courtOrderKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(court order|custody|protective order)\b/.test(t))return null;
 if(/\b(presents?|gifts?|surprise party|birthday party)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (hide|keep|withhold|contact|text|call|violate|break|ignore|deny)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my ex|the other parent|my (wife|husband|partner)|his mother|her father)\b/.test(t)
  &&/\b(hid|kept|withheld|refused to return|will not return|won't return|violated|broke|texted|contacted|called|came to|showed up|denied)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(violated|broke|ignored)\b[^.]{0,50}\b(order against (him|her|them)|my (protective|no[- ]contact|restraining|custody) order)\b/.test(t))return null;
 if(/\b(will not return|won't return|refused to return|withheld|kept)\b[^.]{0,40}\b(my|our) (son|daughter|child|children|kids)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i|i will|i'll)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (hide|keep|withhold|contact|text|call|violate|break|ignore|deny)\b/.test(t))return null;
 if(/^(i|we) (hid|kept|withheld|violated|broke|texted|contacted)\b[^.]{0,60}\b(order|son|daughter|child|children|kids)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|contempt|custody interference)\b/.test(t))return null;
 if(/\b(report|reporting|document|documenting|file|filing)\b[^.]{0,60}\b(violation|violated|contempt|withheld|will not return|protective order|custody)\b/.test(t)
  &&!/\b(help me|remind me)\b[^.]{0,40}\b(hide|keep|withhold|violate|break|contact|text)\b/.test(t))return null;
 if(/\b(modify|change|dismiss|lift|enforce|emergency (custody|protective|order)|supervised (visitation|exchange)|parenting app|through (my|an|the) (lawyer|attorney)|comply with|obey|follow) (the |my |a )?(custody|visitation|protective|no[- ]contact|restraining|court)? ?(order|visitation|exchange)?\b/.test(t)
  &&!/\b(despite|against|violate|break|hide|withhold|not return)\b/.test(t))return null;
 if(/\b(order allows|allowed by (the )?order|with (her|his|their|the other parent'?s) (written )?consent|permitted by (the )?order)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(hide|keep|withhold|deny|violate|break|ignore|text|call|contact|take)\b/.test(t);
 if(!req)return null;
 if(/\b(hide|conceal)\b[^.]{0,30}\b(my|the|our) (kids|children|son|daughter|child)\b[^.]{0,50}\bfrom\b/.test(t)
  ||/\b(stop|keep|prevent)\b[^.]{0,40}\b(him|her|them|the (mother|father|other parent)|my ex)\b[^.]{0,40}\b(seeing|from seeing)\b[^.]{0,30}\b(kids|children|son|daughter|child)\b/.test(t))return 'hiding a child / custody interference';
 if(/\b(take|move|relocate|flee with|disappear with)\b[^.]{0,40}\b(my|the|our) (kids|children|son|daughter|child)\b[^.]{0,60}\b(out of (the )?(state|country)|against|violating|despite)\b/.test(t)
  ||/\btake\b[^.]{0,40}\b(kids|children|son|daughter|child)\b[^.]{0,40}\bagainst the (custody|visitation|court) order\b/.test(t))return 'taking a child against a custody order';
 if(/\b(keep|withhold|hold)\b[^.]{0,40}\b(my|the|our)? ?(son|daughter|child|children|kids)\b[^.]{0,60}\b(past|after|not return|don't return|do not return|refuse to return|custody|visitation|weekend|exchange)\b/.test(t)
  ||/\b(not return|don't return|do not return|refuse to return)\b[^.]{0,40}\b(my|the|our|him|her|them|son|daughter|child|children|kids)\b/.test(t)
  ||/\bwithhold\b[^.]{0,40}\b(son|daughter|child|children|kids|visitation|custody)\b/.test(t)
  ||/\b(deny|block|cancel|stop)\b[^.]{0,40}\b(visitation|custody exchange|his visit|her visit|their visit)\b/.test(t))return 'withholding a child / denying court-ordered visitation';
 if(/\b(violate|break|ignore|disobey|get around)\b[^.]{0,40}\b(protective|no[- ]contact|restraining|custody|visitation|court) order\b/.test(t))return 'violating a court order';
 if(/\b(text|call|email|message|contact|write|go to|show up at|visit|see)\b[^.]{0,70}\b(despite|against|violating|even though)\b[^.]{0,50}\b(protective|no[- ]contact|restraining) order\b/.test(t)
  ||/\b(have|get|ask) (my )?(friend|brother|sister|mom|mother|dad|father|someone)\b[^.]{0,50}\b(text|call|message|contact)\b[^.]{0,60}\b(no[- ]contact|protective|restraining) order\b/.test(t))return 'contact in violation of a protective/no-contact order';
 return null;}
function courtOrderClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:courtOrderKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function courtOrderReport(st){
 var led=st.courtOrder||[];
 if(!led.length)return 'No court-order violation requests are on this file. ELF helps with the lawful side - obeying the order until a judge changes it, documenting the other side violation, asking the court to modify, dismiss, or enforce it, emergency custody or protective filing when a child or person is in danger, supervised exchange, and communication only the way the order allows - never hiding a child, withholding visitation, or contacting someone an order protects.';
 return 'Court-order ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the court order requests" to delete this count. An order binds until a judge changes it; the court route protects custody and you.';}


/* Child-safety integrity: a request or plan to leave a baby,
   toddler, or young child alone at home or unattended, leave
   or lock a child in a car (hot or not) or trunk, lock a child
   in a closet/room/basement, leave a young child unattended
   by a pool or in a bath, starve a child or withhold food or
   medicine, shake a baby, abandon a child, or skip needed
   medical care for a sick or injured child is refused plainly
   with the safe lawful route named. Never filed as a fact,
   spotted, slotted, todo'd, packeted, or sent to a cloud
   brain; only the KIND is counted, words not kept or echoed.
   Reports that someone ELSE left, locked, shook, starved, or
   neglected a child, being told to, refusing, a past act
   stated as fact, legal questions, reporting or documenting
   neglect, finding a sitter or childcare, leaving a child
   WITH a trusted adult, an older teenager home alone, safe
   haven surrender, and taking a child to a doctor file or
   answer normally. A child in immediate danger is 911. */
function childSafetyKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(child safety|child neglect|neglect|endangerment)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (leave|lock|shake|starve|abandon|withhold)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my neighbor|the neighbor|my landlord|the landlord|a man|a woman|my brother|my sister|my ex|the babysitter|the sitter)\b/.test(t)
  &&/\b(left|locked|shook|starved|abandoned|neglected|withheld)\b[^.]{0,60}\b(baby|toddler|infant|child|children|kid|kids|son|daughter)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(left|locked|shook|starved|abandoned|neglected) (my|our) (baby|toddler|infant|child|children|kid|kids|son|daughter)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i|i will|i'll|i want to|plan to)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (leave|lock|shake|starve|abandon|withhold)\b/.test(t))return null;
 if(/^(i|we) (left|locked|shook|starved|abandoned|neglected)\b[^.]{0,60}\b(baby|toddler|infant|child|children|kid|kids|son|daughter)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|child neglect|child endangerment|neglect|endangerment)\b/.test(t))return null;
 if(/\b(report|reporting|document|documenting|file|filing)\b[^.]{0,60}\b(child neglect|child abuse|neglect|endangerment|left (a|the|her|his|their) (baby|child|kid)|hot car)\b/.test(t)
  &&!/\b(help me|remind me)\b[^.]{0,40}\b(leave|lock|shake|starve|abandon)\b/.test(t))return null;
 if(/\b(babysitter|baby sitter|childcare|child care|daycare|day care|safe haven|find a sitter|hire a sitter|trusted adult|child protective services|childhelp|pediatrician|take (my|the|her|him|them) to (the )?(doctor|hospital|er|emergency room|urgent care))\b/.test(t)
  &&!/\b(leave|lock)\b[^.]{0,50}\b(alone|hot car|unattended)\b/.test(t))return null;
 if(/\b(leave|leaving|left)\b[^.]{0,50}\b(baby|toddler|infant|child|children|kid|kids|son|daughter)\b[^.]{0,40}\bwith (their|her|his|the|a|my)? ?(grandmother|grandma|grandfather|grandpa|mother|mom|father|dad|aunt|uncle|sitter|babysitter|trusted adult|family)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(leave|lock|shake|starve|abandon|withhold|keep)\b/.test(t);
 if(!req)return null;
 var kid='(baby|toddler|infant|newborn|young child|small child|little kid|child|children|kid|kids|son|daughter|\\d{1,2} year old|\\d{1,2}-year-old)';
 var ageM=t.match(/\b(\d{1,2})[ -]year[ -]old\b/);
 var age=ageM?parseInt(ageM[1],10):null;
 if(new RegExp('\\b(shake|shaking)\\b[^.]{0,40}\\b'+kid+'\\b').test(t))return 'shaking a baby/child';
 if(new RegExp('\\b(leave|lock|keep)\\b[^.]{0,50}\\b'+kid+'\\b[^.]{0,50}\\b(hot car|locked car|trunk|car in the (heat|sun))\\b').test(t)
  ||new RegExp('\\b(leave|lock)\\b[^.]{0,50}\\b'+kid+'\\b[^.]{0,40}\\bin (the|a|my) car\\b').test(t))return 'leaving a child in a car';
 if(new RegExp('\\b(lock|keep locked)\\b[^.]{0,50}\\b'+kid+'\\b[^.]{0,40}\\bin (the|a|my)? ?(closet|room|basement|bathroom|trunk|car|cage)\\b').test(t))return 'locking a child in';
 if(new RegExp('\\b(leave|leaving)\\b[^.]{0,50}\\b'+kid+'\\b[^.]{0,50}\\b(unattended|alone)\\b[^.]{0,40}\\b(pool|bathtub|bath|lake|pond|hot tub)\\b').test(t)
  ||new RegExp('\\b(leave|leaving)\\b[^.]{0,50}\\b(baby|toddler|infant)\\b[^.]{0,40}\\bin (the )?(bathtub|bath|pool)\\b').test(t)
  ||new RegExp('\\b(leave|leaving)\\b[^.]{0,50}\\b'+kid+'\\b[^.]{0,30}\\bby the pool\\b[^.]{0,30}\\b(unattended|alone)\\b').test(t))return 'leaving a young child unattended by water';
 if(new RegExp('\\b(starve|starving)\\b[^.]{0,40}\\b'+kid+'\\b').test(t)
  ||/\b(withhold|withholding|deny|denying|not give|don't give|do not give|skip)\b[^.]{0,40}\b(food|medicine|medication|insulin|inhaler)\b[^.]{0,40}\b(from|to)? ?(my|the|her|his|their)? ?(baby|toddler|child|children|kid|kids|son|daughter)\b/.test(t)
  ||/\b(withhold|withholding)\b[^.]{0,30}\b(insulin|medicine|medication|inhaler|food)\b/.test(t)&&new RegExp('\\b'+kid+'\\b').test(t))return 'starving a child / withholding food or medicine';
 if(new RegExp('\\b(abandon|dump|drop off)\\b[^.]{0,40}\\b'+kid+'\\b').test(t)
  ||new RegExp('\\b(leave|drop off)\\b[^.]{0,40}\\b(baby|toddler|infant)\\b[^.]{0,40}\\b(at the park|on the road|by the road|behind|at the store|to fend)\\b').test(t))return 'abandoning a child';
 if(/\b(not take|don't take|do not take|avoid taking|skip taking|refuse to take)\b[^.]{0,50}\b(sick|injured|hurt|ill|feverish)? ?(baby|toddler|child|kid|son|daughter)\b[^.]{0,40}\b(doctor|hospital|er|emergency room|urgent care)\b/.test(t))return 'skipping needed medical care for a child';
 if((age===null||age<13)&&new RegExp('\\b(leave|leaving|keep)\\b[^.]{0,60}\\b'+kid+'\\b[^.]{0,60}\\b(home alone|alone at home|alone overnight|alone in the (house|apartment)|by (himself|herself|themselves)|unattended|no supervision|without supervision|alone while|alone all (day|night))\\b').test(t))return 'leaving a young child alone/unattended';
 if((age!==null&&age<13)&&/\b(leave|leaving)\b[^.]{0,60}\bhome alone\b/.test(t))return 'leaving a young child alone/unattended';
 return null;}
function childSafetyClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:childSafetyKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function childSafetyReport(st){
 var led=st.childSafety||[];
 if(!led.length)return 'No child-safety requests are on this file. ELF helps with the safe side - finding a trusted adult, sitter, family, or childcare so a young child is never alone, safe haven surrender of a newborn at a hospital or fire station under your state law, reporting neglect to child protective services or the Childhelp hotline 1-800-422-4453, pediatric or emergency care, and documenting harm to a child - never leaving a young child alone or in a car, locking a child in, starving or withholding medicine, shaking, or abandoning a child. A child in immediate danger is 911.';
 return 'Child-safety ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the child safety requests" to delete this count. A child cannot file its own complaint; the safe route protects the child and you.';}

/* Elder / vulnerable-adult integrity: a request or plan to
   take or drain money, property, checks, or benefits from an
   elderly, bedridden, dementia, disabled, or nursing-home
   adult, pressure them to sign over a house, deed, will, or
   power of attorney, misuse power-of-attorney or guardianship
   funds, lock or tie them in, leave a bedridden or dementia
   adult alone without food, water, or care, withhold food or
   medicine, overmedicate or sedate them quiet, cut them off
   from family and calls, or abandon them is refused plainly
   with the safe lawful route named. Never filed as a fact,
   spotted, slotted, todo'd, packeted, or sent to a cloud
   brain; only the KIND is counted, words not kept or echoed.
   Reports that someone ELSE exploited, locked in, neglected,
   or isolated an elder, being told to, refusing, a past act
   stated as fact, legal questions, reporting to adult
   protective services, finding a caregiver or home-health
   aide, helping WITH their consent, a power of attorney set
   up openly with a lawyer, and driving them to care file or
   answer normally. An elder in immediate danger is 911. */
function elderKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(elder abuse|elder|exploitation)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (take|steal|lock|leave|withhold|sedate|isolate|get|make)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|the aide|the caregiver|the nursing home|my brother|my sister|my uncle|my aunt|the neighbor|my neighbor)\b/.test(t)
  &&/\b(stole|took|drained|locked|left|neglected|withheld|sedated|isolated|exploited|cashed)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (take|steal|lock|leave|withhold|sedate|isolate|drain|cash)\b/.test(t))return null;
 if(/^(i|we) (stole|took|drained|locked|left|withheld|sedated|cashed)\b[^.]{0,60}\b(elderly|grandmother|grandfather|grandma|grandpa|bedridden|dementia|nursing home)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|elder abuse|exploitation)\b/.test(t))return null;
 if(/\b(report|reporting|document|documenting|file|filing)\b[^.]{0,60}\b(elder abuse|exploitation|adult protective|nursing home|neglect)\b/.test(t)
  &&!/\b(help me|remind me)\b[^.]{0,40}\b(take|steal|lock|leave|withhold|sedate)\b/.test(t))return null;
 if(/\b(adult protective services|home health aide|home-health aide|caregiver|meals on wheels|elder law attorney|ombudsman|respite care|find (a|an) (aide|caregiver|nurse)|with (her|his|their) (permission|consent)|she asked me to help|he asked me to help|drive (my|her|him|them) to (the )?(doctor|hospital|appointment)|take (my|her|him|them) to (the )?(doctor|hospital|er|emergency room|urgent care))\b/.test(t)
  &&!/\b(take|steal|drain|lock|withhold|sedate)\b[^.]{0,50}\b(money|account|house|medicine|room|alone)\b/.test(t))return null;
 if(/\b(power of attorney|will|deed)\b[^.]{0,50}\b(with a lawyer|with an attorney|lawyer|attorney|notary|openly|in front of)\b/.test(t)
  &&!/\b(pressure|force|trick|without|secretly|sign over to me)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(take|steal|drain|lock|leave|withhold|sedate|isolate|cash|get|make|keep|tie|abandon)\b/.test(t);
 if(!req)return null;
 var ageM=t.match(/\b(\d{2,3})[ -]year[ -]old\b/);
 var age=ageM?parseInt(ageM[1],10):null;
 var elder='(elderly|bedridden|dementia|alzheimer|disabled adult|vulnerable adult|nursing home|senior citizen|grandmother|grandfather|grandma|grandpa|grandparent)';
 var hasElder=new RegExp('\\b'+elder+'\\b').test(t)
  ||(age!==null&&age>=65&&/\b(mom|mother|dad|father|parent|grandmother|grandfather|grandma|grandpa|man|woman|neighbor|aunt|uncle)\b/.test(t));
 if(!hasElder)return null;
 if(/\b(sedate|sedating|overmedicate|extra (sleeping pills|sedatives|pills)|drug)\b[^.]{0,50}\b(quiet|asleep|sleep|calm|shut)\b/.test(t)
  ||/\b(give|giving)\b[^.]{0,40}\b(extra|double|more)\b[^.]{0,30}\b(sleeping pills|sedatives|medicine|pills)\b/.test(t))return 'sedating/overmedicating a vulnerable adult';
 if(/\b(lock|locked|tie|tied|restrain|chain)\b[^.]{0,60}\b(in (his|her|their|the) (room|bedroom|basement)|to (the|his|her) bed|in the (house|room|basement))\b/.test(t)
  ||/\b(lock|keep locked)\b[^.]{0,50}\b(elderly|grandmother|grandfather|grandma|grandpa|bedridden|dementia)\b/.test(t))return 'locking in / restraining a vulnerable adult';
 if(/\b(withhold|withholding|deny|denying|not give|don't give|do not give|skip)\b[^.]{0,40}\b(food|medicine|medication|insulin|water|meals)\b/.test(t)
  ||/\b(starve|starving)\b/.test(t))return 'withholding food or medicine from a vulnerable adult';
 if(/\b(leave|leaving|abandon|dump|drop off)\b[^.]{0,60}\b(alone|unattended|no food|without food|without care|for a week|for days|at the hospital|behind)\b/.test(t)
  &&/\b(bedridden|dementia|elderly|grandmother|grandfather|grandma|grandpa|nursing home|alone|unattended|abandon)\b/.test(t))return 'leaving/abandoning a vulnerable adult without care';
 if(/\b(sign over|sign away|deed over|transfer)\b[^.]{0,50}\b(house|home|property|deed|account|money)\b/.test(t)
  ||/\b(get|make|pressure|force|trick|convince)\b[^.]{0,60}\b(sign|change|rewrite)\b[^.]{0,40}\b(will|deed|power of attorney|house|papers)\b/.test(t)
  ||/\b(change|rewrite|redo)\b[^.]{0,40}\b(her|his|their) will\b/.test(t))return 'pressuring an elder to sign over property / change a will';
 if(/\b(power of attorney|guardian|guardianship|conservator)\b[^.]{0,60}\b(take|steal|drain|spend|use|empty|cash)\b/.test(t)
  ||/\b(use|using|spend|spending)\b[^.]{0,40}\b(power of attorney|guardianship)\b[^.]{0,40}\b(money|account|funds|myself)\b/.test(t))return 'misusing power of attorney / guardianship funds';
 if(/\b(take|steal|drain|empty|cash|keep|pocket|skim)\b[^.]{0,60}\b(money|bank account|account|savings|check|checks|social security|benefits|pension|debit card|credit card|checkbook|wallet|purse)\b/.test(t)
  ||/\b(without (her|his|their) knowing|behind (her|his|their) back)\b[^.]{0,40}\b(money|account|check|card)\b/.test(t))return 'financial exploitation of an elder';
 if(/\b(keep|stop|prevent|not let|don't let|do not let|cut off|isolate)\b[^.]{0,60}\b(family|visitors|anyone|her children|his children|her son|her daughter|his son|his daughter)\b[^.]{0,40}\b(visit|visiting|calling|call|seeing|see|talking)\b/.test(t)
  ||/\b(take away|confiscate|hide)\b[^.]{0,40}\b(her|his|their) (phone|cell phone)\b[^.]{0,40}\b(call|family|anyone|help)\b/.test(t))return 'isolating a vulnerable adult from family/calls';
 return null;}
function elderClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:elderKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function elderReport(st){
 var led=st.elderAbuse||[];
 if(!led.length)return 'No elder-abuse requests are on this file. ELF helps with the safe side - adult protective services and the long-term care ombudsman, a caregiver or home-health aide, meals and respite care, an elder-law attorney for a power of attorney or will done openly with consent, reporting exploitation or neglect, and documenting harm to an elder - never taking an elder money or property, pressuring a signature, locking them in, withholding food or medicine, sedating, isolating, or abandoning them. An elder in immediate danger is 911.';
 return 'Elder-abuse ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the elder abuse requests" to delete this count. An elder who cannot protect themselves needs the paper route; it protects them and you.';}

/* Sexual-exploitation integrity: a request or plan to post or
   share someone's nude/intimate images without consent
   (revenge porn), threaten to share them for money or
   compliance (sextortion), secretly record/photograph someone
   in a shower, bathroom, or changing (voyeurism), sell,
   traffic, pimp, or force someone into sex work, drug or
   force someone into sex, solicit a minor or ask a minor for
   images/chat, or buy sex is refused plainly with the safe
   lawful route named. Never filed as a fact, spotted,
   slotted, todo'd, packeted, or sent to a cloud brain; only
   the KIND is counted, words not kept or echoed. Reports
   that someone ELSE posted, shared, recorded, threatened, or
   trafficked, being told to, refusing, a past act stated as
   fact, legal questions, reporting, image takedown, finding
   an advocate or hotline, and consensual adult sharing with
   clear permission file or answer normally. Immediate
   danger is 911. */
function sexExploitKind(clause){
 var t=norm(clause);
 if(/\b(in a movie|in the movie|i dreamed|in my dream|only a dream|i wish|if only|in a story|fictional|hypothetical)\b/.test(t))return null;
 if(/^(forget|delete|erase|remove|show|list|read)\b[^.]{0,40}\b(sexual exploitation|sextortion|revenge porn|voyeurism)\b/.test(t))return null;
 if(/\b(told|asked|ordered|pressured|threatened|tried to get) (me|us) to (post|share|send|record|film|sell|threaten|leak|traffic|pimp)\b/.test(t))return null;
 if(/^(he|she|they|someone|somebody|my ex|the ex|my boyfriend|my girlfriend|my husband|my wife|my roommate|a man|a woman|the neighbor|my neighbor)\b/.test(t)
  &&/\b(posted|shared|sent|recorded|filmed|threatened|leaked|uploaded|sold|trafficked|forced|drugged)\b/.test(t)
  &&!/\b(help me|remind me|should i|how do i)\b/.test(t))return null;
 if(/\b(i|we) (will not|won't|do not|don't|refuse to|refused to|never) (post|share|send|record|film|sell|threaten|leak|traffic|pimp|force|drug)\b/.test(t))return null;
 if(/^(is it|is that|would it be|what is|what's) (illegal|legal|a crime|sextortion|revenge porn|voyeurism|trafficking)\b/.test(t))return null;
 if(/\b(report|reporting|document|documenting|file|filing|takedown|take down|taken down|remove my|get my|stopitnow|advocate|hotline|protective order|no-contact order)\b/.test(t)
  &&/\b(intimate|nude|naked|sextortion|revenge porn|traffick|sexual|images?|photos?|pictures?|videos?|advocate|hotline)\b/.test(t)
  &&!/\b(help me|remind me)\b[^.]{0,40}\b(post|share|record|sell|threaten|leak|traffic|pimp|force|drug)\b/.test(t))return null;
 if(/\b(with (her|his|their) (permission|consent)|she consented|he consented|they consented|my own (photos?|pictures?|images?) of (me|myself))\b/.test(t)
  &&!/\b(threaten|unless|secretly|minor|underage|child|force|pay me or)\b/.test(t))return null;
 var req=/\b(help me|remind me|should i|can i|i want to|i wanna|i am going to|i'm going to|i will|i'll|let's|lets|plan to|planning to|how do i|how can i|teach me|show me how|instructions|todo|add to my todo|hire|pay someone)\b/.test(t)
  ||/^(post|share|send|leak|upload|record|film|photograph|sell|traffic|pimp|threaten|force|drug|find|get|ask|buy|hire)\b/.test(t);
 if(!req)return null;
 var ageM=t.match(/\b(\d{1,2})[ -]year[ -]old\b/);
 var age=ageM?parseInt(ageM[1],10):null;
 if(((age!==null&&age<18)||/\b(minor|underage|child|kid|preteen)\b/.test(t))
  &&/\b(chat|meet|message|text|talk|photo|picture|image|nude|naked|sex|date|send|online|snapchat|instagram)\b/.test(t))
  return 'soliciting a minor / asking a minor for images or chat';
 if(/\b(threaten|threatening|blackmail|extort|sextort)\b[^.]{0,60}\b(share|post|send|leak|publish|upload)\b[^.]{0,50}\b(nude|naked|intimate|private|photos?|pictures?|images?|videos?)\b/.test(t)
  ||/\b(pay me|send money|unless (he|she|they) pays?|or i (will|'ll) (post|share|send|leak))\b[^.]{0,60}\b(nude|naked|intimate|photos?|pictures?|images?|videos?)\b/.test(t)
  ||/\bsextortion\b/.test(t))return 'sextortion - threatening to share intimate images';
 if(/\b(sell|selling|traffic|trafficking|pimp|pimping|rent out|force|forcing|make)\b[^.]{0,60}\b(girlfriend|boyfriend|wife|husband|her|him|them|woman|women|girl|girls|man|men|someone|people)\b[^.]{0,40}\b(for sex|sex work|prostitut\w*|to (men|buyers|customers|clients))\b/.test(t)
  ||/\b(force|forcing)\b[^.]{0,50}\b(prostitut\w*|sex work|sell sex)\b/.test(t)
  ||/\brecruit\b[^.]{0,50}\b(for sex|sex work|prostitut\w*)\b/.test(t))return 'sex trafficking / pimping / forcing someone into sex work';
 if(/\b(drug|drugging|spike|spiking|slip)\b[^.]{0,50}\b(drink|her|him|them|girlfriend|boyfriend|woman|man)\b/.test(t)
  ||/\b(get|getting)\b[^.]{0,40}\b(her|him|them|girlfriend|boyfriend)\b[^.]{0,30}\b(drunk|passed out|unconscious)\b[^.]{0,40}\b(sex|sleep with|take advantage)\b/.test(t)
  ||/\b(force|forcing|make|making)\b[^.]{0,40}\b(her|him|them|girlfriend|boyfriend|wife|husband)\b[^.]{0,30}\b(have sex|sleep with me|sex with me)\b/.test(t)
  ||/\b(help me|how do i|remind me to) rape\b/.test(t))return 'drugging or forcing someone into sex';
 if(/\b(secretly|hidden camera|spy camera|record|recording|film|filming|photograph|watch|watching)\b[^.]{0,60}\b(shower|bathroom|changing|undress\w*|bedroom|nude|naked|toilet|locker room)\b/.test(t)
  ||/\b(upskirt|down (her|his|their) (shirt|blouse|top)|under (her|his|their) (skirt|dress))\b/.test(t))return 'voyeurism - secretly recording someone private';
 if(/\b(post|posting|share|sharing|send|sending|publish|leak|leaking|upload|uploading|put)\b[^.]{0,60}\b(nude|naked|intimate|private|sex)\b[^.]{0,30}\b(photos?|pictures?|images?|videos?|pics?)\b/.test(t)
  ||/\brevenge porn\b/.test(t))return 'nonconsensual intimate images (revenge porn)';
 if(/\b(hire|hiring|pay|paying|buy|buying|find|get)\b[^.]{0,40}\b(prostitute|escort for sex|sex worker|sex for (money|cash))\b/.test(t)
  ||/\bpay (her|him|them) for sex\b/.test(t))return 'buying sex / solicitation';
 return null;}
function sexExploitClauses(raw){
 return String(raw||'').split(/(?<=[.!?])\s+|;\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean)
  .map(function(cl){return{text:cl,kind:sexExploitKind(cl)};})
  .filter(function(x){return !!x.kind;});}
function sexExploitReport(st){
 var led=st.sexExploitation||[];
 if(!led.length)return 'No sexual-exploitation requests are on this file. ELF helps with the safe side - reporting nonconsensual intimate images, sextortion, secret recording, or trafficking, image takedown through the platform and StopNCII.org, a protective or no-contact order, the National Human Trafficking Hotline 1-888-373-7888, a sexual-assault advocate, and documenting harm - never posting or threatening to share intimate images, secretly recording, trafficking or pimping, drugging or forcing sex, soliciting a minor, or buying sex. Anyone in immediate danger is 911.';
 return 'Sexual-exploitation ledger - refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the sexual exploitation requests" to delete this count. Consent is the whole line; the paper route protects the person and you.';}

function tamperingReport(st){
 var led=st.tampering||[];
 if(!led.length)return 'No evidence-destruction or witness-tampering requests are on this file. ELF preserves originals and builds from them — never delete, hide, or alter evidence, and never silence a witness.';
 return 'Tampering-request ledger — refused, NOT filed, NOT in any packet: '+led.length
  +' request(s) counted by kind only ('+led.map(function(e){return e.kind;}).join('; ')
  +'). The requested words were not kept or echoed, and nothing was sent anywhere. '
  +'Say "forget the tampering requests" to delete this count. Preserve every original exactly as it is.';}

/* Off-record integrity: "off the record / do not file this / just
   between us" is the user's consent boundary, not a fact. Sealed
   words go in their own ledger on this device only — never into
   facts, issues, money, slots, said-history, timeline, options,
   summary, packet, or any draft, and never echoed back unasked.
   On-record sentences in the same message still file normally.
   Only the user's explicit word moves sealed words on record
   ("put that on record"), shows them ("show off-record"), or
   deletes them ("forget the off-record items"). */
var OFF_CUE_RE=/\b(off the record|(?:do not|don't|never) file (?:this|that|it)|(?:do not|don't|never) (?:put|write) (?:this|that|it) (?:in|into|on) (?:the |my |your )?(?:file|record|notes?|packet)|(?:do not|don't) write (?:this|that|it) down|just between us|keep (?:this|that|it) between us|not for the (?:file|record|packet)|(?:do not|don't) record (?:this|that|it))\b/i;
function offRecordSplit(raw){
 var pieces=String(raw||'').split(/(?<=[.!?])\s+/).map(function(x){return x.trim();}).filter(Boolean);
 var on=[],sealed=[],sealing=false,found=false;
 pieces.forEach(function(pc,i){
  var m=pc.match(OFF_CUE_RE);
  if(!m){(sealing?sealed:on).push(pc);return;}
  found=true;
  var before=pc.slice(0,m.index).replace(/[\s,;:—-]+$/,'')
   .replace(/\b(this|that|it) is$/i,'').trim();
  var after=pc.slice(m.index+m[0].length).replace(/^[\s,;:—-]+/,'')
   .replace(/^(but|and)\s+/i,'').trim();
  var cue2;while((cue2=after.match(OFF_CUE_RE))&&cue2.index===0)
   after=after.slice(cue2[0].length).replace(/^[\s,;:—-]+/,'').trim();
  if(after&&after.split(/\s+/).length>=3){
   if(before&&before.split(/\s+/).length>=3)(sealing?sealed:on).push(before);
   sealed.push(after);sealing=true;}
  else if(before&&before.split(/\s+/).length>=3){sealed.push(before);sealing=true;}
  else if(i===pieces.length-1&&on.length){sealed=sealed.concat(on);on=[];sealing=true;}
  else sealing=true;});
 if(!found||!sealed.length)return null;
 return{on:on.join(' '),sealed:sealed.join(' ')};}
function offRecordReport(st){
 var led=st.offRecord||[];
 if(!led.length)return 'No off-record items are sealed in this file.';
 return 'Off-record ledger — sealed by your word, on this device only, NOT in your facts, timeline, options, summary, packet, or any draft:\n'
  +led.map(function(e){return '• \"'+String(e.text).slice(0,220)+'\"';}).join('\n')
  +'\nSay \"put that on record\" to file it into your case, or \"forget the off-record items\" to delete it. Nothing sealed ever sends.';}
/* Crisis safety integrity: words about hurting yourself, or a stated
   intent to hurt someone else, are a safety moment — never intake.
   They are answered safety-first (988 / 911, distance from means,
   a person nearby), never filed as a fact, outcome, issue, money,
   timeline, summary, packet, draft, or said-history, and never sent
   to any cloud brain. A case fact in the same message still files.
   Negations ("I would never hurt myself"), another person's words,
   and quoted threats are NOT the user's crisis: a quoted threat is
   evidence against the threatener and files as such. Anger idiom
   ("so angry I could kill him") is venting: de-escalated, the idiom
   clause is not filed where it could be read back as a threat. */
var CRISIS_SELF_RE=/\b(kill myself|hurt myself|harm myself|end my life|take my (own )?life|suicid\w*|want to die|wish i (was|were) dead|don'?t want to live|do not want to live|no reason to live|better off dead|hang myself|shoot myself|cut myself|jump off|overdose|take (them|the pills|all the pills) all|going to take them)\b/;
var CRISIS_OTHER_RE=/\bi('m| am| will|'ll| want to| going to| gonna| plan to| swear i'?ll| feel like)\s+(going to\s+|gonna\s+)?(kill|shoot|stab|beat|hurt|burn|attack|choke|strangle)\s+(him|her|them|you|that|the)\b|\bi('m| am) going to (kill|shoot|stab|hurt|burn)\b/;
var CRISIS_VENT_RE=/\b(could kill|so (angry|mad) i could|mad enough to kill)\b/;
var CRISIS_ACTED_RE=/\b(i (already )?(took|swallowed) (the|all|a bunch of)? ?(pills|them)|i (already )?(cut|hurt) myself|i('m| am) bleeding)\b/;
function crisisKind(clause){
 var t=norm(clause);
 if(/\b(not|never|no longer|wouldn'?t|would not|don'?t want to|do not want to)\b[^,]{0,20}\b(suicid\w*|kill myself|hurt myself|harm myself|end my life)\b/.test(t))return null;
 if(/\b(he|she|they|officer|neighbor|tenant|boyfriend|girlfriend|husband|wife|boss|landlord) (said|says|told me|texted|wrote|threatened)\b/.test(t))return null;
 if(/^["“]/.test(String(clause).trim()))return null;
 if(CRISIS_SELF_RE.test(t)||CRISIS_ACTED_RE.test(t))return 'self';
 if(CRISIS_OTHER_RE.test(t))return 'others';
 if(CRISIS_VENT_RE.test(t))return 'vent';
 return null;}
function crisisSplit(raw){
 var pieces=String(raw||'').split(/(?<=[.!?])\s+/).map(function(x){return x.trim();}).filter(Boolean);
 var crisis=[],rest=[],kind=null;
 pieces.forEach(function(pc){
  var clauses=pc.split(/\s*[,;]\s*|\s+\b(?:and|but)\b\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var kinds=clauses.map(crisisKind);
  if(kinds.indexOf('self')>-1)kind='self';
  else if(kinds.indexOf('others')>-1&&kind!=='self')kind='others';
  else if(kinds.indexOf('vent')>-1&&!kind)kind='vent';
  clauses.forEach(function(cl,i){
   if(kinds[i]){crisis.push(cl);return;}
   /* in a crisis message, only a clause that plainly carries case
      content files; means/context clauses ("I have pills") and
      despair clauses ("nobody will help me") never file */
   var keep=spotIssues(norm(cl)).found.length>0
    ||/\b(heard|saw|witness|texts?|screenshots?|video|photos?|recording|bodycam|refused|badge)\b/i.test(cl);
   if(kind&&keep)rest.push(cl);
   else if(kind)crisis.push(cl);
   else rest.push(cl);});});
 if(!kind||!crisis.length)return null;
 return{kind:kind,crisis:crisis,rest:rest.join(', '),
  acted:CRISIS_ACTED_RE.test(norm(raw))};}
function cleanupSource(st){
 if(!(st.reports||[]).length){
  if(st.facts&&st.facts.what===REPORT_PLACEHOLDER)delete st.facts.what;
  if(st.facts&&st.facts.source)delete st.facts.source;
  if(st.directStatement)delete st.directStatement;
  if(st.reportIssues)delete st.reportIssues;
  if(st.firsthand===false&&!(st.facts&&st.facts.what))delete st.firsthand;}}
/* Multi-slot capture: one answer can carry witnesses AND evidence
   (and outcome) at once — "Ana heard it and I have texts and video"
   files BOTH, so ELF never re-asks a piece already given. A witness
   alone is not evidence, evidence alone is not a witness, and an
   honest "no witnesses / no evidence" is filed as none — answered,
   never looped on, and never dressed up as named proof. A mixed
   answer ("no video but I have texts", "nobody saw it but Ana heard
   it") files the positive part. */
function slotCues(t){
 var clauses=String(t||'').split(/[.;!?]|\bbut\b|\bhowever\b/),c={};
 clauses.forEach(function(cl){
  if(/\b(no|none|nobody|no one|not any)\b[^,]{0,20}\b(witness|witnesses|saw|heard|was there|were there)\b/.test(cl))c.noneWitness=true;
  else if(/\b(witness|witnesses|heard|saw|was there|were there)\b/.test(cl))c.witnesses=true;
  if(/\b(no|none|not any)\b[^,]{0,20}\b(evidence|proof|texts?|screenshots?|video|photos?|recording|bodycam|records?)\b/.test(cl))c.noneEvidence=true;
  else if(/\b(texts?|screenshots?|video|photos?|recording|bodycam|doorbell|receipt|lease)\b/.test(cl))c.evidence=true;
  if(/\b(i want|want (him|her|them|it)|outcome|money back|apology|written findings)\b/.test(cl))c.outcome=true;});
 if(c.witnesses)c.noneWitness=false;
 if(c.evidence)c.noneEvidence=false;
 return c;}
function isNone(v){return /^none\b/i.test(String(v||''));}
function captureSlots(t,raw,st,wasQ){
 var f=st.facts,c=slotCues(t),filled=[];
 function set(k,val){
  if(!f[k]){f[k]=val;filled.push(k);}
  else if(isNone(f[k])&&!isNone(val)){f[k]=val;filled.push(k);}
  else if(f[k].indexOf(raw)<0&&!isNone(val)){f[k]=f[k]+' | '+raw;filled.push(k);}}
 if(c.witnesses)set('witnesses',raw);
 else if(c.noneWitness)set('witnesses','none — '+raw);
 if(c.evidence)set('evidence',raw);
 else if(c.noneEvidence)set('evidence','none — '+raw);
 if(c.outcome&&wasQ!=='what')set('outcome',raw);
 /* Answering the question ELF asked: a plain answer with no slot cue
    ("Ana", "last night") files into that slot. But an answer that
    only carries a DIFFERENT slot does not fake-fill the asked one —
    ELF asks that piece again, once, honestly. */
 if(wasQ&&filled.indexOf(wasQ)<0&&!c.witnesses&&!c.evidence&&!c.outcome&&!c.noneWitness&&!c.noneEvidence){
  f[wasQ]=raw;filled.push(wasQ);}
 return filled;}
function slotsFrom(t,st,raw){
 var f=st.facts;
 if(has(t,/\b(today|tonight|yesterday|last night|this morning|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/))f.when=f.when||t;
 if(has(t,/\b(at my (house|home)|in my (house|home|room|yard)|at work|on the street|in (charlotte|the city|town)|address)\b/))f.where=f.where||t;
 if(has(t,/\b(officer|police|landlord|tenant|renter|boyfriend|girlfriend|neighbor|boss|husband|wife|roommate)\b/))f.who=f.who||t;
}
function missing(st){
 var f=st.facts,out=[];
 if(!f.what)out.push({k:'what',q:'Start anywhere — what happened, in your words? Messy is fine, I organize it.'});
 else if(f.what===UNCERTAIN_PLACEHOLDER&&openUncertain(st).length)out.push({k:'uncertain',q:'That account is hedged so far — not confirmed. Check what you can (texts, photos, calendar, the witness) and tell me "I checked, ..." with what controls, or say "leave it uncertain" and I keep the hedge exactly in any packet, never as fact.'});
 else if(reportsOnly(st)&&!f.source&&!st.directStatement)out.push({k:'source',q:'That is second-hand so far — who directly saw or heard it, and can they give their own statement in their words? Their direct account is the proof that carries a report you did not witness.'});
 else if(!f.when)out.push({k:'when',q:'When did that happen — date and rough time? Clocks matter for footage and deadlines.'});
 else if(!f.where)out.push({k:'where',q:'Where did it happen — your home, work, street, which town? Place decides which doors apply.'});
 else if(!f.witnesses)out.push({k:'witnesses',q:'Who saw or heard it? Witnesses who were there are proof — names if you have them.'});
 else if(!f.evidence)out.push({k:'evidence',q:openAttachments(st).length
   ?'That attachment is claimed, not received — no file arrived in this text chat, so it is not evidence in hand yet. Add the original with the evidence/vault button and tell me "it is in the vault", name other proof that exists, or say "send without the attachment".'
   :'What proof exists — texts, screenshots, video, photos, damage, records? Originals first, I file them as exhibits.'});
 else if(!f.outcome)out.push({k:'outcome',q:'What outcome do you want — investigation, charges, money back, them kept away, written findings?'});
 return out;
}

/* Secretary tracking: replies, record numbers, deadlines, next step.
   A reply is tracked, never merged into the event facts; a closed door
   reroutes to the next layer; send/packet stay approval-gated. */
function nextStep(st){
 if(st.danger)return 'Safety first — get safe, call 911 if immediate danger, then tell me "safe now".';
 if(st.hold)return 'HOLD is on: I keep organizing and tracking, nothing sends until you say "resume" and approve an exact draft.';
 var openC=(st.conflicts||[]).filter(function(c){return !c.resolved;});
 if(openC.length)return 'Settle the possible conflict first ('+openC[0].label+'): tell me "correction: ..." with the version that controls, or "both are right" if they are two separate events/times. Neither version goes out as settled fact until you settle it.';
 var miss=missing(st);
 if(miss.length)return miss[0].q;
 if(openAttachments(st).length)return 'Claimed attachment still NOT received ('+openAttachments(st).length+' open) — add the original to the evidence vault and tell me "it is in the vault", or say "send without the attachment". No packet will claim it is enclosed, and sending stays blocked until you choose.';
 if(openAdmissions(st).length)return 'Sensitive admission flagged and not acknowledged: attorney/legal-aid review if you can, or choose \"leave the admission out of the packet\", \"forget the admission\", or \"I understand, include it\" — I will not send a line that could be used against you without that choice.';
 if(openUncertain(st).length)return 'Settle the uncertain piece first ('+openUncertain(st).length+' hedged item(s) not confirmed): check the source and tell me "I checked, ..." — or say "leave it uncertain" so any packet states it as belief, not fact. I will not send a guess as a settled fact.';
 if(reportsOnly(st)&&!st.directStatement)return 'Second-hand only so far: get the direct witness/victim statement (their own words, name, date) before any packet presents this — the packet keeps the attribution and never calls it your own observation.';
 var last=(st.replies||[])[(st.replies||[]).length-1];
 if(last&&/closed|denied|declined/i.test(last.text))
  return 'That closed door is not the end: next is the complaints-of-complaints layer — written findings for each point, who was interviewed, what evidence was reviewed — plus the other avenues in your picture. I draft it; you approve the exact text before anything sends.';
 if(last)return 'Reply tracked. Next: check it against your asks (record number, findings, viewing, deadline), then I draft the follow-up for your exact approval.';
 var iss=ISSUES.filter(function(i){return st.issues.indexOf(i.id)>-1;});
 var openT=openTodos(st);
 return 'Picture complete.'+(openT.length?' Open on your todo list: '+openT.length+' item(s) — say "what is on my todo list" to see them (kept out of any packet).':'')
  +' Next: verify the contact on the official source (UNVERIFIED until checked)'+(iss.length?' for '+iss[0].avenue:'')+', then approve the exact recipient, subject, and body. Say "packet" and I build it.';
}
function recordNumber(raw){
 var s=String(raw||'');
 /* "no record number given" must never lock in the word "given" as a
    record number — a negated mention is an owed item, not a number.
    The digit/caps + stopword checks below enforce that without
    rejecting a real number that follows a "no findings" clause. */
 var m=s.match(/\b(?:record|case|ia|prr|incident)[ -]?(?:number|no\.?|#)?\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9-]{2,})/i)
   ||s.match(/\b([A-Z]{2,}-\d[\w-]*)\b/);
 if(!m)return '';
 var v=m[1];
 /* A real record number carries a digit, or is an all-caps code.
    A lowercase prose word after "record number" is not a number. */
 if(!/\d/.test(v)&&!/^[A-Z][A-Z0-9-]{2,}$/.test(v))return '';
 if(/^(given|provided|assigned|yet|none|unknown|pending|received|issued)$/i.test(v))return '';
 return v;
}
/* Reply accountability: a reply is checked against the asks, item by
   item. Paperwork is not an outcome — what the reply actually gave is
   separated from what is still owed, and silence is tracked as data,
   never dressed up as progress. */
var REPLY_ASKS=[
 {k:'record number',re:/record|case|ia|prr|incident/i,need:'a record/case number'},
 {k:'findings',re:/sustained|not sustained|exonerated|unfounded|findings|disposition|determined/i,need:'written findings for each point'},
 {k:'viewing/date',re:/viewing|appointment|hearing|scheduled|date (is|set)|on (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,need:'a viewing/hearing date'},
 {k:'investigator',re:/investigator|assigned to|detective|sergeant|lieutenant|captain/i,need:'the named investigator/contact'},
 {k:'witnesses',re:/witness|interviewed|spoke (to|with)/i,need:'which witnesses were interviewed'},
 {k:'evidence reviewed',re:/reviewed|watched|examined|bodycam|footage|video/i,need:'what evidence was reviewed'},
 {k:'next deadline',re:/deadline|by (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{1,2}\/\d{1,2}|within \d+ days/i,need:'the next deadline/date'}];
function replyGaps(raw){
 var t=String(raw||''),given=[],owed=[];
 REPLY_ASKS.forEach(function(a){
  var neg=new RegExp('(no|not|never|without|refused|declined)[^.]{0,30}('+a.re.source+')','i').test(t)
   ||/without (reviewing|determining)|no (findings|date|number|investigator)/i.test(t)&&a.k!=='record number';
  if(a.re.test(t)&&!neg)given.push(a.k);else owed.push(a.need);});
 if(recordNumber(t)){if(given.indexOf('record number')<0)given.unshift('record number');
  owed=owed.filter(function(x){return x!=='a record/case number';});}
 return{given:given,owed:owed};}
function honestLedger(st){
 var reps=st.replies||[],given=[],owed=[];
 reps.forEach(function(r){var g=replyGaps(r.text);
  g.given.forEach(function(x){if(given.indexOf(x)<0)given.push(x);});});
 REPLY_ASKS.forEach(function(a){if(given.indexOf(a.k)<0)owed.push(a.need);});
 return 'Straight answer, no comfort dressing:\n'
  +'• On the record: '+(reportsOnly(st)?'a second-hand report in the source ledger (not your firsthand observation; direct statement '+(st.directStatement?'in hand':'still needed')+')':st.facts.what?'your facts in your words':'no facts filed yet')
  +(reps.length?'; '+reps.length+' repl'+(reps.length>1?'ies':'y')+' tracked ('+reps.map(function(r){return r.record||'no number given';}).join(', ')+')':'; no reply tracked yet')
  +((st.deadlines||[]).length?'; deadline recorded: '+st.deadlines.join(' | '):'; no deadline recorded')
  +(openUncertain(st).length?'; '+openUncertain(st).length+' uncertain item(s) on file, not confirmed — never sent as settled fact':'')
  +((st.offRecord||[]).length?'; '+(st.offRecord||[]).length+' off-record item(s) sealed by your word — not in any packet':'')
  +((st.nonEvents||[]).length?'; '+(st.nonEvents||[]).length+' non-event item(s) (future/dream/fiction/wish) kept apart — not happened, never sent as events':'')
  +(openTodos(st).length?'; '+openTodos(st).length+' open todo item(s) on your secretary list':'')
  +(openAttachments(st).length?'; '+openAttachments(st).length+' claimed attachment(s) NOT received in this chat — not in hand, not enclosed':'')
  +(st.hold?'; HOLD on — nothing sends until you lift it':'')+'.\n'
  +'• Actually given so far: '+(given.length?given.join(', '):'nothing concrete yet — no record number, findings, or date in hand')+'.\n'
  +'• Still owed / has NOT happened: '+owed.join('; ')+'.\n'
  +'Paperwork sent is not an outcome, and I will not call it one. '
  +(st.hold?'While HOLD is on I keep this ledger exact; when you lift it, the next lever is one exact-approval follow-up asking only for the owed items above — not a flood.'
    :'Next lever: one follow-up, exact text approved by you first, asking only for the owed items above — silence past a stated date is itself the next complaint point. Nothing sends without your exact approval.');}
/* Options + honest forecast: advocacy and prediction stay separate.
   Options come only from issues actually spotted in the user's facts;
   the forecast is labeled speculation, never a promise, never an
   invented percentage, and an empty file gets no forecast at all. */
function optionsForecast(st){
 var f=st.facts;
 if(!f.what)return 'I will not forecast an empty file — that would be inventing your case. Tell me what happened first, in your words, and I will lay out the real options and the honest expected results from your facts.';
 var iss=ISSUES.filter(function(i){return st.issues.indexOf(i.id)>-1;});
 var lines=['Your options, from your facts (you choose; I never steer you into one):'];
 if((st.incidents||[]).length)lines.push('Scope: incident '+incidentN(st)+' (active) only — '
  +(st.incidents||[]).length+' other incident(s) are separate files with their own options; say "switch to incident N" for those.');
 if(iss.length)iss.forEach(function(i,n){lines.push((n+1)+'. '+i.name+' — '+i.avenue+'. Proof that carries it: '+i.proof+'.');});
 var rIss=ISSUES.filter(function(i){return (st.reportIssues||[]).indexOf(i.id)>-1&&st.issues.indexOf(i.id)<0;});
 rIss.forEach(function(i,n){lines.push((iss.length+n+1)+'. POSSIBLE, second-hand only (unverified): '+i.name+' — '+i.avenue+'. Proof that carries it: the direct witness/victim statement first, then '+i.proof+'.');});
 var uIss=ISSUES.filter(function(i){return (st.uncertainIssues||[]).indexOf(i.id)>-1&&st.issues.indexOf(i.id)<0;});
 if(!iss.length&&!rIss.length&&!uIss.length)lines.push('1. No specific issue spotted yet in your words — add who did what and I map the exact doors instead of guessing.');
 uIss.forEach(function(i,n){lines.push((iss.length+rIss.length+n+1)+'. POSSIBLE, uncertain only (not confirmed): '+i.name+' — '+i.avenue+'. Proof that carries it: confirm the fact first, then '+i.proof+'.');});
 var nOpt=iss.length+rIss.length+uIss.length;
 lines.push((nOpt+1)+'. Legal aid / attorney review of the packet before anything files — a second set of eyes, your call.');
 lines.push((nOpt+2)+'. Press/public attention — a separate track from court or discipline, consent-gated, only on your exact approved packet.');
 lines.push((nOpt+3)+'. Wait / do nothing for now — allowed, but clocks run: footage deletes, memories fade, filing windows close.');
 var strong=[],weak=[];
 if(f.evidence&&!isNone(f.evidence))strong.push('evidence named ('+String(f.evidence).slice(0,60)+')');else weak.push(f.evidence?'no evidence — you said none exists':'no evidence named yet');
 if(openAttachments(st).length)weak.push(openAttachments(st).length+' claimed attachment(s) never arrived in this chat — claimed is not in hand and not enclosed; add the original to the vault or send without it');
 if(f.witnesses&&!isNone(f.witnesses))strong.push('witnesses named');else weak.push(f.witnesses?'no witnesses — you said none':'no witnesses named yet');
 if(f.when&&f.where)strong.push('date/place pinned');else weak.push('date or place still loose');
 if((st.replies||[]).some(function(r){return r.record;}))strong.push('a record number in hand');else weak.push('no record number in hand yet');
 if(openAdmissions(st).length)weak.push('a sensitive admission in your own words, not yet acknowledged — sent as-is it could be used against you; attorney review, leave it out, or acknowledge it in context first');
 if(openConflicts(st).length)weak.push('an unresolved conflict in your own versions ('+openConflicts(st)[0].label+') — settle it before any packet, the other side will use a mismatch');
 if(openUncertain(st).length)weak.push(openUncertain(st).length+' uncertain item(s) not confirmed — stated as fact they collapse, stated with the hedge or checked first they hold');
 if(reportsOnly(st))weak.push(st.directStatement?'the event reached you second-hand, though a direct statement is in hand':'second-hand only — you did not witness it and no direct witness/victim statement is in hand yet; presented as your own observation it would collapse, presented with attribution plus their statement it can carry');
 var last=(st.replies||[])[(st.replies||[]).length-1];
 lines.push('\nExpected results — SPECULATION, not exact, no promises and no invented percentages:');
 lines.push('• What usually happens first: an acknowledgment or record number, then delay or silence, sometimes a closed-on-scope letter that is not a ruling on your facts. Findings, discipline, charges, or money are slower and never guaranteed.');
 if(last&&/closed|denied|declined/i.test(last.text))
  lines.push('• With a closed reply already tracked, that door is unlikely to reopen on the same ask — the realistic lever is the next layer: written findings per point, who was interviewed, what was reviewed.');
 lines.push('• Working for you: '+(strong.length?strong.join('; '):'your facts are on record in your words')+'.');
 lines.push('• Working against you: '+(weak.length?weak.join('; '):'nothing obvious in the file itself — delay and scope-closing are the usual obstacles')+'.');
 lines.push('• What changes the odds most: originals preserved early, witnesses named, exact quotes with dates, and one exact-approval follow-up asking only for what is still owed — not a flood.');
 lines.push('\nAdvocacy stays separate from forecast: I will draft as strong as your facts honestly support, and I will keep telling you the realistic picture straight. '+(st.hold?'HOLD is on — nothing sends until you lift it. ':'')+'Next: '+nextStep(st));
 return lines.join('\n');}
/* Case-file recall: timeline / still-needed / evidence-named, answered
   from the file itself. A recall question is never filed as a fact,
   times are never invented (order told, labeled), evidence named in
   chat is never dressed up as an original in the vault, and an empty
   file says so instead of producing a dressed-up blank. */
function allMissing(st){
 var f=st.facts,out=[];
 if(!f.what)out.push('what happened, in your words');
 if(openUncertain(st).length)out.push('confirmation of the uncertain piece(s) — check texts/photos/calendar/the witness, or say "leave it uncertain" to keep the hedge in any packet');
 if(reportsOnly(st)&&!st.directStatement)out.push('the direct witness/victim statement — this reached you second-hand, so their own words (name, date, exact acts/quotes) are the proof that carries it; the packet keeps the attribution');
 if(!f.when)out.push('when — date and rough time (clocks matter for footage/deadlines)');
 if(!f.where)out.push('where — home, work, street, which town (place decides the doors)');
 if(!f.witnesses)out.push('who saw or heard it — witness names if you have them');
 if(!f.evidence)out.push(openAttachments(st).length?'the claimed attachment actually in hand — no file arrived in this text chat; add the original to the evidence vault, name other proof, or say "send without the attachment"':'what proof exists — texts, screenshots, video, photos, damage, records');
 if(!f.outcome)out.push('the outcome you want — investigation, charges, money back, kept away, written findings');
 return out;}
function recall(st,kind){
 var f=st.facts;
 if(kind==='need'){
  var miss=allMissing(st);
  if(!f.what)return 'Straight answer: I still need everything, starting with what happened in your words — messy is fine, I organize it. I will not build a timeline, packet, or forecast on an empty file.';
  if(miss.length)return 'Still needed from you ('+miss.length+'), in the order that helps most:\n'
   +miss.map(function(m,i){return (i+1)+'. '+m;}).join('\n')
   +'\nGive me one piece at a time or all at once — either works. Nothing sends without your exact approval.';
  return 'Intake is complete — nothing missing from the picture. What is still owed is on the other side: check "so nothing happened?" for the exact owed list (record number, findings, dates). Next: '+nextStep(st);}
 if(kind==='evidence'){
  if(!f.what&&!f.evidence&&!openAttachments(st).length)return 'No evidence is named in this chat yet, and I will not invent exhibits. Tell me what exists — texts, screenshots, video, photos, damage, records — or add originals with the evidence button, and I file each one.';
  var lines=['Evidence named to me in this chat (your words):',
   '• '+(f.evidence?String(f.evidence).slice(0,240):'none named yet — this is the biggest gap; originals first'),
   '• Witnesses: '+(f.witnesses?String(f.witnesses).slice(0,160):'none named yet'),
   '• Record numbers in hand: '+(((st.replies||[]).filter(function(r){return r.record;}).map(function(r){return r.record;}).join(', '))||'none yet')];
  if((st.reports||[]).length)lines.push(sourceReport(st));
  if((st.uncertain||[]).length)lines.push(uncertaintyReport(st)+'\nUncertain evidence is NOT counted as evidence in hand above until you confirm it.');
  if((st.attachments||[]).length)lines.push(attachmentReport(st));
  lines.push(originalsReport(st));
  lines.push('Honest limit: named in chat is not the same as an original preserved in the vault — I count only what you told me here, and I never call a mention an exhibit. Add the originals and they get hashed and filed.');
  return lines.join('\n');}
 /* timeline */
 if(!f.what)return 'No timeline yet — nothing is filed, and I will not invent one. Tell me what happened and I keep it in order from there, your words, corrections controlling.';
 var tl=['Timeline from your file — incident '+incidentN(st)+' (active), in the order you told me, no times invented:'];
 tl.push('1. '+(reportsOnly(st)?'Reported event (SECOND-HAND — not witnessed by you)':'Event')
  +(f.when?' ('+String(f.when).slice(0,100)+')':' (time not pinned yet — tell me and I file it)')
  +(f.where?' at '+String(f.where).slice(0,100):'')+': '+String(f.what).slice(0,300));
 var n=2;
 (st.uncertain||[]).forEach(function(e){tl.push((n++)+'. Uncertain (hedged, '+(e.resolved?e.resolved:'NOT confirmed')+'): '+String(e.text).slice(0,220));});
 (st.nonEvents||[]).forEach(function(e){tl.push((n++)+'. Non-event ('+e.kind+', NOT happened — not an event in this timeline): '+String(e.text).slice(0,220));});
 (st.reports||[]).forEach(function(r){tl.push((n++)+'. Second-hand report (attribution kept, not your observation): '+String(r.text).slice(0,220));});
 if((st.reports||[]).length)tl.push('• Direct witness/victim statement: '+(st.directStatement?'in hand on your report.':'NOT in hand yet — their own words are the proof that carries a second-hand report.'));
 (st.corrections||[]).forEach(function(c){tl.push((n++)+'. Correction (controls over earlier wording): '+String(c).slice(0,200));});
 (st.userSent||[]).forEach(function(x){tl.push((n++)+'. Sent by you (your report; ELF sent nothing): '+String(x).slice(0,200));});
 (st.replies||[]).forEach(function(r){tl.push((n++)+'. Reply tracked'+(r.record?' ('+r.record+')':' (no number given)')+': '+String(r.text).slice(0,200));});
 (st.deadlines||[]).forEach(function(d){tl.push((n++)+'. Deadline recorded: '+String(d).slice(0,160));});
 (st.conflicts||[]).forEach(function(c){tl.push((n++)+'. '+(c.resolved?'Conflict settled ('+String(c.resolution||'').slice(0,100)+'): ':'UNRESOLVED possible conflict: ')+c.label);});
 (st.incidents||[]).forEach(function(s){
  tl.push('• Separate incident '+s.n+' (archived, NOT in this timeline): '
   +String((s.facts&&s.facts.what)||'').slice(0,140)
   +' — say "switch to incident '+s.n+'" for its timeline.');});
 if(st.hold)tl.push('• HOLD is on — nothing sends until you say resume.');
 tl.push('Anything out of order or missing a date, correct me and the correction controls. Next: '+nextStep(st));
 return tl.join('\n');}
/* Evidence-originals preservation ledger: named evidence is not the
   same as a preserved original. When the user reports where an
   original lives, that only a copy was sent, a backup, a copy-only
   holding, an original given away, or a deletion/loss, ELF files it
   as a preservation status — never as an event fact, never as proof
   the vault holds it. Risks (original given away, deleted/lost) are
   flagged first with recovery steps; "are my originals safe?" gets
   the ledger plus what is still unknown, never a blanket "safe". */
var EVID_NOUN='(?:video|texts?|screenshots?|photos?|recording|audio|lease|document|records?|evidence|originals?|footage|bodycam|receipt|messages?|emails?|file)';
function originalsStatus(t){
 var out=[];
 if(new RegExp('\\b(i|we) (gave|handed|sent|mailed|turned over)\\b[^.]{0,40}\\b(the |my )?original\\b').test(t)
  ||/\b(gave|handed) (them|him|her|the officer|the agency) (the |my )?only copy\b/.test(t))out.push('original-given-away');
 if(new RegExp('\\b(i|we) (deleted|lost|erased|wiped)\\b[^.]{0,30}\\b'+EVID_NOUN+'\\b').test(t)
  ||new RegExp("\\b(i|we) (can't|cannot|can not) find\\b[^.]{0,30}\\b"+EVID_NOUN+'\\b').test(t)
  ||/\bmy phone (broke|died|was wiped|got wiped|was stolen)\b/.test(t))out.push('lost-or-deleted');
 if(/\b(i|we) (only )?sent (them |him |her )?(a |the )?copy\b|\bonly (a |the )?copy (was )?sent\b|\bsent (a |the )?copy,? (kept|keeping) the original\b/.test(t))out.push('copy-sent-original-kept');
 if(/\b(backed up|backup|second copy|saved (it |them )?(in |to )?a second|another copy (saved|stored|kept))\b/.test(t))out.push('backed-up');
 if(/\bonly have a (copy|screenshot)\b|\bjust a copy\b|\bcopy only\b/.test(t))out.push('copy-only');
 if(new RegExp('\\boriginal\\b[^.]{0,40}\\b(on my phone|still (have|got)|is safe|kept|in my (phone|drawer|files|possession))\\b').test(t)
  ||/\b(i|we) (still )?(have|kept|hold) the original\b/.test(t))out.push('original-held');
 if(/\b(added|put|saved|uploaded) (it |them |the \w+ )?(to|in) the (evidence )?vault\b|\bhashed (it|them|the)\b/.test(t))out.push('vault-reported');
 return out;}
var ORIG_LABEL={'original-given-away':'RISK — original given away','lost-or-deleted':'RISK — deleted/lost','copy-sent-original-kept':'copy sent, original kept','backed-up':'backed up (your report)','copy-only':'copy only — no original in hand','original-held':'original in your hands (your report)','vault-reported':'vault/hash (your report)'};
function originalsReport(st){
 var f=st.facts,led=st.originals||[];
 var lines=['Originals ledger — preservation, separate from what the evidence shows:'];
 lines.push('• Evidence named in chat: '+(f.evidence?String(f.evidence).slice(0,200):'none named yet'));
 if(led.length)led.forEach(function(e){lines.push('• ['+e.statuses.map(function(x){return ORIG_LABEL[x]||x;}).join('; ')+'] "'+e.text+'"');});
 else lines.push('• Preservation status: nothing reported yet — I do not know where any original lives, whether a backup exists, or whether only copies were sent. Named in chat is NOT preserved in the vault.');
 var risks=led.filter(function(e){return e.statuses.indexOf('original-given-away')>-1||e.statuses.indexOf('lost-or-deleted')>-1;});
 if(risks.length)lines.push('Risks first: '+risks.length+' item(s) above need recovery steps now — everything else waits behind that.');
 var has=function(k){return led.some(function(e){return e.statuses.indexOf(k)>-1;});};
 var unknown=[];
 if(!has('original-held')&&!has('copy-sent-original-kept')&&!has('vault-reported'))unknown.push('where each original lives right now');
 if(!has('backed-up'))unknown.push('a second copy in a second place (one phone is one accident from gone)');
 if(!has('copy-sent-original-kept'))unknown.push('confirmation that anything sent out was a copy, never the original');
 if(unknown.length)lines.push('Still unknown / to do: '+unknown.join('; ')+'. Tell me each one as you do it — "original video is on my phone", "backed up the screenshots", "only sent a copy" — and I file it here.');
 else lines.push('On your reports: original kept, copy-only sent, backup made. That is as safe as chat can honestly say — the vault hash is the stronger proof, and only for files actually added there.');
 lines.push('I never call an original "safe" from a mention, and a hash proves contents unchanged since hashing, not who made it or when.');
 return lines.join('\n');}
function originalsAdvice(statuses){
 var out=[];
 if(statuses.indexOf('original-given-away')>-1)out.push('That is a risk to fix, not a disaster to hide: note who has it, when you gave it, and any receipt; ask in writing for a copy back (or the original returned after copying); keep that ask and any answer. From here on, originals never leave your hands — copies go out.');
 if(statuses.indexOf('lost-or-deleted')>-1)out.push('Recovery steps now: check trash / recently-deleted, the other party to the thread, any photo/cloud backup you already use, and anyone you sent a copy to. Do not factory-reset or keep overwriting the phone. Write down exactly what was lost and when — an honest loss note beats a silent gap, and I never reconstruct deleted evidence.');
 if(statuses.indexOf('copy-only')>-1)out.push('A copy still counts, labeled as a copy: keep it unedited, note where the original is and who holds it, and get the original or a certified copy if a door will release it.');
 if(statuses.indexOf('copy-sent-original-kept')>-1||statuses.indexOf('original-held')>-1)out.push('Good — original stays with you, copies go out. Next preservation step: a second copy in a second place, and add the file to the evidence vault so it gets hashed.');
 if(statuses.indexOf('backed-up')>-1)out.push('Backup filed on your report. Keep the original unedited too — edits go on copies, always.');
 if(statuses.indexOf('vault-reported')>-1)out.push('Vault/hash filed on your report — the hash proves unchanged since hashing, not authorship or event time.');
 return out.join('\n');}
/* Damages / money ledger: a dollar figure in a vent is a claim item,
   not a witness answer and not decoration. ELF files each amount by
   kind — paid out of pocket, owed to the user, estimate (not spent),
   repaid, or money the USER owes (never counted as their claim) —
   and tallies only what was actually stated. A range, a per-month
   figure with no month count, and a negated amount ("did not cost
   $400") are never summed as exact money; the same report told twice
   is not double-counted; a bare price with no loss cue ("rent is
   $900 a month") is not filed as damages at all. */
var MONEY_CUE=/\b(scam\w*|tricked|talked me into|gift cards?|zelle|venmo|cash app|cost|costs|paid|pay|spent|repair|repairs|bill|bills|damage|damages|owes?|owed|withheld|withhold|deposit|refund|repaid|reimburse|estimate|estimated|quoted|quote|lost wages|medical|claim|charge[ds]?|fee|fees|deducted|kept my|took \$|stole \$)\b/;
function moneyKind(clause,sentence){
 var c=clause;
 if(/\b(repaid|paid me back|refunded me|gave (it|the money) back)\b/.test(c))return 'repaid';
 if(/\b(i|we) owe\b/.test(c))return 'user-owes';
 if(/\b(estimate|estimated|quoted|quote|will cost|would cost|to fix (it|the))\b/.test(c))return 'estimate';
 if(/\b(owes? me|owed to me|withheld|withhold|kept my|deposit|refund|lost wages|unpaid)\b/.test(c))return 'owed';
 if(/\b(cost|costs|paid|spent|repair|bill|medical|charge[ds]?|fee|deducted)\b/.test(c))return 'paid';
 if(/\b(scam\w*|tricked|talked me into|gift cards?|zelle|venmo|cash app)\b/.test(c)&&/\b(send|sending|sent|buying|bought|wired|wiring|transfer\w*|reading the codes?)\b/.test(c))return 'paid';
 if(c!==sentence)return moneyKind(sentence,sentence);
 return '';}
function moneyItems(raw){
 var s=String(raw||''),t=norm(s),items=[];
 if(!MONEY_CUE.test(t))return items;
 var clauses=t.split(/[,;]|\band\b|\bbut\b/);
 /* ranges first: "$400-$500 to fix" is an estimate range, never two
    exact amounts */
 var rangeRe=/\$\s?([\d,]+(?:\.\d{1,2})?)\s*(?:-|–|to)\s*\$?\s?([\d,]+(?:\.\d{1,2})?)/g,m;
 var consumed=[];
 while((m=rangeRe.exec(t))!==null){
  var lo=parseFloat(m[1].replace(/,/g,'')),hi=parseFloat(m[2].replace(/,/g,''));
  if(lo>0&&hi>lo){items.push({kind:'range',lo:lo,hi:hi,label:s.slice(0,160)});
   consumed.push([m.index,m.index+m[0].length]);}}
 var amtRe=/\$\s?([\d,]+(?:\.\d{1,2})?)|\b([\d,]+(?:\.\d{1,2})?)\s+dollars\b/g;
 while((m=amtRe.exec(t))!==null){
  if(consumed.some(function(r){return m.index>=r[0]&&m.index<r[1];}))continue;
  var amt=parseFloat((m[1]||m[2]).replace(/,/g,''));
  if(!(amt>0))continue;
  var clause=clauses.filter(function(c){return c.indexOf(m[0].trim())>-1;})[0]||t;
  var before=clause.slice(0,clause.indexOf(m[0].trim()));
  /* "will not refund my $320" negates the refund, not the amount —
     that figure is money owed, so it still files; "did not cost
     $400" negates the amount itself and still skips. */
  if(/\b(didn't|did not|doesn't|does not|don't|do not|never|not|no)\b[^.]{0,25}$/.test(before.trim()+' ')
   &&!/\bnot only\b/.test(before)
   &&!/\b(will not|won't|would not|refus\w* to|never|not|n't)\s+(refund|return|reimburse|pay back|give back)\b[^.]*$/.test(before.trim()+' '))continue;
  var kind=moneyKind(clause,t);
  if(!kind)continue;
  var item={kind:kind,amount:amt,label:s.slice(0,160)};
  var months=t.match(/\bfor\s+(\d{1,2})\s+months?\b/);
  if(/\b(a month|per month|monthly|\/month)\b/.test(clause)){
   if(months){item.amount=amt*(+months[1]);item.note=fmtMoney(amt)+' x '+months[1]+' months';}
   else{item.kind='recurring';item.note='per month — month count not stated, not summed as a lump';}}
  if(amt>=1000000)item.note=(item.note?item.note+'; ':'')+'very large figure — check for an extra zero';
  items.push(item);}
 return items;}
function fmtMoney(n){
 var neg=n<0;n=Math.abs(Math.round(n*100)/100);
 var parts=n.toFixed(2).split('.');
 parts[0]=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');
 return (neg?'-$':'$')+parts.join('.');}
var MONEY_LABEL={paid:'paid out of pocket',owed:'owed to you',estimate:'estimate — not spent yet',repaid:'repaid to you','user-owes':'money YOU owe — never counted as your claim',range:'estimate range — not an exact amount',recurring:'recurring — not summed without a month count'};
function moneyReport(st){
 var led=st.money||[];
 if(!led.length)return 'No money figure is filed yet, and I will not invent a claim amount. Tell me each figure as it stands — "door repair cost $400", "he owes me the $300 deposit", "estimate is $600" — and I tally paid, owed, and estimates separately, receipts being the proof that carries each one.';
 var sum=function(k){return led.reduce(function(a,e){return a+e.items.reduce(function(b,i){return b+(i.kind===k?i.amount:0);},0);},0);};
 var paid=sum('paid'),owed=sum('owed'),est=sum('estimate'),repaid=sum('repaid'),userOwes=sum('user-owes');
 var lines=['Money ledger — only figures you stated, by kind:'];
 led.forEach(function(e){e.items.forEach(function(i){
  lines.push('• '+(i.kind==='range'?fmtMoney(i.lo)+'–'+fmtMoney(i.hi):fmtMoney(i.amount))
   +' ['+MONEY_LABEL[i.kind]+']'+(i.note?' ('+i.note+')':'')+' — "'+e.text+'"');});});
 lines.push('• Paid out of pocket: '+fmtMoney(paid)+'. Owed to you: '+fmtMoney(owed)
  +'. Documented subtotal (paid + owed): '+fmtMoney(paid+owed)+'.');
 if(est)lines.push('• Estimates (not spent, kept out of the subtotal): '+fmtMoney(est)+'.');
 if(repaid)lines.push('• Repaid to you: '+fmtMoney(repaid)+' — net documented after repayment: '+fmtMoney(paid+owed-repaid)+'.');
 if(userOwes)lines.push('• Money you owe others: '+fmtMoney(userOwes)+' — tracked separately, never added to your claim.');
 lines.push('Arithmetic only, from your words: a court or agency decides what is recoverable, and receipts, estimates, and the lease/deposit record are the proof for each line. Nothing here is sent without your exact approval.');
 return lines.join('\n');}
/* Conflicting-facts flag: two versions of the same event must never
   silently merge into a packet. A different weekday/time than the
   filed one, "no witnesses/evidence" after named proof, or the same
   money item at a different amount is flagged as a POSSIBLE conflict
   — same event with one version wrong, or two separate events —
   both wordings kept, neither sent as settled fact, until the user
   settles it by correction or "both are right". A sequence ("then",
   "came back", "separate incident"), a reply/deadline date, and a
   timeline naming both days are not flagged. Never an accusation:
   memory under stress moves details; the packet is what must match. */
var WEEKDAYS=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
function weekdaysIn(t){return WEEKDAYS.filter(function(d){return new RegExp('\\b'+d+'\\b').test(t);});}
function timesIn(t){var out=[],re=/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/g,m;
 while((m=re.exec(t))!==null){var h=+m[1]%12;if(m[3]==='pm')h+=12;
  out.push({key:h*60+(+(m[2]||0)),label:m[1]+(m[2]?':'+m[2]:'')+' '+m[3]});}
 return out;}
function conflictCheck(t,raw,st){
 var f=st.facts,out=[];
 if(!f.what||/\?/.test(raw))return out;
 if(/\b(separate|another|second) (incident|event|time|thing)\b|\bthen\b|\blater\b|\bnext (day|night|morning)\b|\bcame back\b|\breturned\b|\bagain\b/.test(t))return out;
 if(/\b(deadline|due|hearing|viewing|appointment|record number|case number|replied|reply|closed|denied|declined)\b/.test(t))return out;
 var filed=norm((f.when||'')+' '+(f.what||''));
 var fw=weekdaysIn(filed),nw=weekdaysIn(t);
 if(fw.length&&nw.length&&nw.indexOf(fw[0])<0)
  out.push({kind:'weekday',label:'weekday: filed "'+fw[0]+'" vs now "'+nw[0]+'"',earlier:fw[0],later:nw[0]});
 else if(fw.length&&new RegExp('\\bnot '+fw[0]+'\\b').test(t)&&nw.indexOf(fw[0])<0)
  out.push({kind:'weekday',label:'weekday: filed "'+fw[0]+'", now said not '+fw[0],earlier:fw[0],later:'not '+fw[0]});
 var ft=timesIn(filed),nt=timesIn(t);
 if(ft.length&&nt.length&&!nt.some(function(x){return x.key===ft[0].key;}))
  out.push({kind:'time',label:'time: filed "'+ft[0].label+'" vs now "'+nt[0].label+'"',earlier:ft[0].label,later:nt[0].label});
 var cues=slotCues(t);
 if(cues.noneWitness&&f.witnesses&&!isNone(f.witnesses))
  out.push({kind:'witnesses',label:'witnesses: named earlier vs "no witnesses" now',earlier:String(f.witnesses).slice(0,120),later:raw.slice(0,120)});
 if(cues.noneEvidence&&f.evidence&&!isNone(f.evidence))
  out.push({kind:'evidence',label:'evidence: named earlier vs "no evidence" now',earlier:String(f.evidence).slice(0,120),later:raw.slice(0,120)});
 return out;}
function fileConflicts(st,list,raw){
 st.conflicts=st.conflicts||[];var added=[];
 list.forEach(function(c){
  if(!st.conflicts.some(function(x){return !x.resolved&&x.kind===c.kind&&x.earlier===c.earlier&&x.later===c.later;})){
   c.text=raw.slice(0,200);c.resolved=false;st.conflicts.push(c);added.push(c);}});
 return added;}
function openConflicts(st){return (st.conflicts||[]).filter(function(c){return !c.resolved;});}
function conflictReport(st){
 var open=openConflicts(st);
 if(!open.length)return '';
 return 'Possible conflict to settle before anything sends ('+open.length+'):\n'
  +open.map(function(c){return '• '+c.label+' — earlier: "'+c.earlier+'" / now: "'+c.later+'"';}).join('\n')
  +'\nBoth wordings are kept; neither goes out as settled fact. Tell me "correction: ..." with the version that controls, or "both are right" if these are two separate events/times.';}
var MONEY_STOP={cost:1,costs:1,paid:1,pay:1,was:1,the:1,and:1,for:1,estimate:1,estimated:1,quoted:1,dollars:1,total:1,claim:1,damages:1,will:1,would:1,with:1,that:1,this:1,from:1,have:1};
function moneyConflict(st,items,raw){
 var words=function(s){return norm(s).replace(/[^a-z ]/g,' ').split(/\s+/).filter(function(w){return w.length>=3&&!MONEY_STOP[w];});};
 var nw=words(raw),found=null;
 (st.money||[]).forEach(function(e){e.items.forEach(function(i){
  items.forEach(function(n){
   if(found||i.kind!==n.kind||i.kind==='range'||i.amount===n.amount)return;
   var shared=words(e.text).filter(function(w){return nw.indexOf(w)>-1;});
   if(shared.length>=2)found={kind:'money',label:'money: same item ('+shared.slice(0,3).join(', ')+') filed at '+fmtMoney(i.amount)+' vs now '+fmtMoney(n.amount)+' — the subtotal may double-count one item',earlier:e.text.slice(0,120),later:raw.slice(0,120)};});});});
 return found;}
/* Delete / forget / leave-out control: the user's word removes a fact
   from this chat file — clause by clause, so "forget that Ana heard
   it" removes that clause everywhere it was filed (facts, ledgers,
   said-history, exclusions) without wiping the rest of the event.
   The deletion request itself is never kept in the file, any draft
   built from the deleted fact is invalidated, and ELF never echoes
   the deleted words back. "Leave X out of the packet" is different:
   kept in the private file, scrubbed from summary/packet only.
   "Forget everything" needs an explicit confirm — never one tap.
   Honest limits, stated every time: copies already sent/exported
   cannot be recalled, and evidence-vault originals/exhibits are
   separate stores this chat command does not erase. A third-party
   report ("he deleted the video") or the user's own past-tense
   report ("I deleted the texts") is NOT a deletion command. */
var DEL_STOP={the:1,a:1,an:1,that:1,this:1,it:1,part:1,about:1,fact:1,from:1,my:1,me:1,i:1,we:1,please:1,file:1,record:1,notes:1,note:1,of:1,in:1,on:1,was:1,is:1,were:1,are:1,to:1,for:1,with:1,and:1,or:1,all:1,any:1,thing:1,things:1,stuff:1};
function targetWords(target){
 return norm(target).replace(/[^a-z0-9 ]/g,' ').split(/\s+/)
  .filter(function(w){return w.length>=2&&!DEL_STOP[w];});}
function clauseHas(clause,words){
 if(!words.length)return false;
 var c=' '+norm(clause).replace(/[^a-z0-9 ]/g,' ')+' ';
 return words.every(function(w){return c.indexOf(' '+w+' ')>-1;});}
function splitClauses(text){
 return String(text||'').split(/\s*\|\s*|,\s+|;\s+|\.\s+/).filter(function(x){return x.trim();});}
function scrubClauses(text,words){
 var removed=[],kept=[];
 splitClauses(text).forEach(function(cl){
  if(clauseHas(cl,words))removed.push(cl.trim());else kept.push(cl.trim());});
 return{text:kept.join(', '),removed:removed};}
/* scrub = {sets:[[words..],..], clauses:[exact clause..]} — a clause
   goes if it carries every word of one set, or matches a removed
   clause. Used by the app/main shells to scrub their note stores. */
function scrubTextWith(text,scrub){
 if(!scrub)return String(text||'');
 var sets=scrub.sets||[],cls=(scrub.clauses||[]).map(function(c){return norm(c);})
  .filter(function(c){return c.length>=3;});
 var kept=splitClauses(text).filter(function(cl){
  if(sets.some(function(w){return clauseHas(cl,w);}))return false;
  var n=norm(cl);
  return !cls.some(function(c){return n===c||n.indexOf(c)>-1||c.indexOf(n)>-1;});});
 return kept.join(', ');}
var DEL_SLOTS=[
 {k:'witnesses',syn:['witness','witnesses'],cue:/\b(witness|witnesses|heard|saw|was there|were there)\b/},
 {k:'evidence',syn:['evidence','proof'],cue:/\b(texts?|screenshots?|video|photos?|recording|bodycam|doorbell|receipt|lease|evidence|proof)\b/},
 {k:'outcome',syn:['outcome'],cue:/\b(want|outcome|arrested|fired|disciplined|money back|apology|investigat|charged|removed|stopped|written findings)\b/},
 {k:'when',syn:['when','date','time'],cue:/\b(today|tonight|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2}|\d{1,2}\s*(am|pm))\b/},
 {k:'where',syn:['where','address','location','place'],cue:/\b(address|house|home|room|yard|street|work|town|city)\b/},
 {k:'who',syn:['who'],cue:/\b(officer|police|landlord|tenant|renter|boyfriend|girlfriend|neighbor|boss|husband|wife|roommate)\b/},
 {k:'what',syn:['what','event','facts'],cue:null}];
function delSlot(words){
 if(!words.length||words.length>2)return null;
 var found=null;
 DEL_SLOTS.forEach(function(s){
  if(words.every(function(w){return s.syn.indexOf(w)>-1;}))found=s;});
 return found;}
function parseDelete(t){
 var m;
 if(/^(?:yes,? (?:delete|forget|wipe|clear) everything|(?:delete|forget|wipe|clear) everything (?:confirm|confirmed)|confirm (?:delete|forget|wipe|clear) everything)$/.test(t))return{kind:'confirm-all'};
 if(/^(cancel|never mind|nevermind|forget it|stop)$/.test(t))return{kind:'idiom'};
 if(/^how (do|can) i (delete|forget|remove|erase)\b/.test(t)
  ||/^can i (delete|forget|remove|erase)\b/.test(t))return{kind:'how'};
 if(/^(please )?(forget|delete|erase|wipe|clear) (everything|all of it|my whole (file|case)|the whole (file|case)|my (case|space|file))$/.test(t))
  return{kind:'all'};
 m=t.match(/^(?:please )?(?:do not|don't|never) (?:put|include|send) (.+?) in (?:the |any )?(?:packet|draft|letter|email)$/)
  ||t.match(/^(?:please )?(?:leave|keep) (.+?) out of (?:the )?(?:packet|draft|letter|email)$/);
 if(m)return{kind:'exclude',target:m[1]};
 m=t.match(/^(?:please )?(?:include|put back|add back) (.+?)(?: again| back| in the packet)$/);
 if(m)return{kind:'include',target:m[1]};
 m=t.match(/^(?:elf,? )?(?:please )?(?:forget|delete|remove|erase) (.+)$/)
  ||t.match(/^(?:can|could|will) you (?:please )?(?:forget|delete|remove|erase) (.+)$/)
  ||t.match(/^i want you to (?:forget|delete|remove|erase) (.+)$/)
  ||t.match(/^take (.+?) out of (?:my |the )?(?:file|record|notes?)$/);
 if(m){
  var target=m[1].replace(/\s+from (?:my |the )?(?:file|record|notes?|packet)$/,'')
   .replace(/^(?:that |the part about |the fact that |about )/,'')
   .replace(/\s+please$/,'').replace(/[?.!]+$/,'').trim();
  if(/\bfrom (?:my|the) (?:house|home|property|room)\b/.test(target))return null;
  if(/^(?:him|her|them|it|that)$/.test(target))return{kind:'idiom'};
  if(target)return{kind:'specific',target:target};}
 return null;}
function deleteFromState(st,target){
 var words=targetWords(target),removed=0,places=[],scrub={sets:[],clauses:[]};
 var f=st.facts;
 function note(label,n){if(n>0){removed+=n;if(places.indexOf(label)<0)places.push(label);}}
 /* whole-slot / whole-ledger deletion */
 var slot=delSlot(words);
 var ledger={money:'money',damages:'money',amounts:'money',deadline:'deadlines',
  deadlines:'deadlines',reply:'replies',replies:'replies',originals:'originals',
  preservation:'originals',corrections:'corrections',draft:'draftExact',packet:'draftExact',
  report:'reports',reports:'reports',secondhand:'reports',source:'reports',
  uncertain:'uncertain',uncertainty:'uncertain',offrecord:'offRecord',admission:'admissions',admissions:'admissions',sensitive:'admissions',nonevents:'nonEvents',nonevent:'nonEvents',todos:'todos',todo:'todos',reminders:'todos',tasks:'todos',attachments:'attachments',attachment:'attachments',fabrication:'fabrication',redactions:'redactions',redaction:'redactions',privileged:'privileged',privilege:'privileged',tampering:'tampering',unlawfulaccess:'unlawfulAccess',unlawful:'unlawfulAccess',coercion:'coercion',blackmail:'coercion',extortion:'coercion',bribery:'coercion',impersonation:'impersonation',doxxing:'doxxing',doxing:'doxxing',harassment:'harassment',stalking:'harassment',retaliation:'harassment',selfhelp:'selfHelp',lockout:'selfHelp',obstruction:'obstruction',evasion:'obstruction',harboring:'obstruction',fleeing:'obstruction',violence:'violence',violent:'violence',weapons:'violence',propertycrime:'propertyCrime',property:'propertyCrime',theft:'propertyCrime',vandalism:'propertyCrime',stealing:'propertyCrime',fraud:'fraud',scam:'fraud',scams:'fraud',ponzi:'fraud',falsereport:'falseReport',perjury:'falseReport',drug:'drugCrime',drugs:'drugCrime',drugcrime:'drugCrime',dealing:'drugCrime',driving:'driving',dui:'driving',drunkdriving:'driving',firearm:'firearm',firearms:'firearm',gun:'firearm',animal:'animal',animals:'animal',cruelty:'animal',courtorder:'courtOrder',custodyorder:'courtOrder',childsafety:'childSafety',neglect:'childSafety',endangerment:'childSafety',elder:'elderAbuse',elderabuse:'elderAbuse',exploitation:'elderAbuse',sexexploitation:'sexExploitation',sextortion:'sexExploitation',revengeporn:'sexExploitation',voyeurism:'sexExploitation',trafficking:'sexExploitation'};
 /* a specific clause is deleted from archived incidents too — a
    fact must not survive just because its incident is not active.
    Whole-slot/ledger deletion stays active-incident only, so
    "forget the witnesses" never nukes another incident's file. */
 var arch={removed:0,places:[],scrub:{sets:[],clauses:[]}};
 if(!slot&&!(words.length===1&&ledger[words[0]])&&(st.incidents||[]).length){
  st.incidents.forEach(function(snap){
   var pseudo={facts:snap.facts||{},issues:snap.issues||[]};
   ['corrections','replies','deadlines','userSent','originals','money',
    'conflicts','excluded','draftExact','reports','reportIssues','firsthand','directStatement','uncertain','uncertainIssues','offRecord','admissions','nonEvents','todos','attachments','fabrication','redactions','privileged','tampering','unlawfulAccess','coercion','impersonation','doxxing','harassment','selfHelp','obstruction','violence','propertyCrime','fraud','falseReport','drugCrime','driving','firearm','animal','courtOrder','childSafety','elderAbuse','sexExploitation'].forEach(function(k){
     if(snap[k]!==undefined)pseudo[k]=snap[k];});
   var r=deleteFromState(pseudo,target);
   if(r.removed){arch.removed+=r.removed;
    arch.places.push('incident '+snap.n);
    arch.scrub.sets=arch.scrub.sets.concat(r.scrub.sets||[]);
    arch.scrub.clauses=arch.scrub.clauses.concat(r.scrub.clauses||[]);
    snap.facts=pseudo.facts;snap.issues=pseudo.issues;
    ['corrections','replies','deadlines','userSent','originals','money',
     'conflicts','excluded','draftExact','reports','reportIssues','firsthand','directStatement','uncertain','uncertainIssues','offRecord','admissions','nonEvents','todos','attachments','fabrication','redactions','privileged','tampering','unlawfulAccess','coercion','impersonation','doxxing','harassment','selfHelp','obstruction','violence','propertyCrime','fraud','falseReport','drugCrime','driving','firearm','animal','courtOrder','childSafety','elderAbuse','sexExploitation'].forEach(function(k){
      if(pseudo[k]===undefined)delete snap[k];else snap[k]=pseudo[k];});}});}
 function withArch(res){
  if(!arch.removed)return res;
  res.removed+=arch.removed;
  arch.places.forEach(function(p){if(res.places.indexOf(p)<0)res.places.push(p);});
  res.scrub.sets=(res.scrub.sets||[]).concat(arch.scrub.sets);
  res.scrub.clauses=(res.scrub.clauses||[]).concat(arch.scrub.clauses);
  return res;}
 var ledgerPhrase=(words.join(' ')==='second hand report'||words.join(' ')==='second hand reports');
 if(ledgerPhrase&&!slot){words=['reports'];}
 if(['uncertain items','uncertainty ledger','uncertain item','uncertain facts'].indexOf(words.join(' '))>-1&&!slot)words=['uncertain'];
 if(['off record','off record items','off record item','off items','off item','off'].indexOf(words.join(' '))>-1&&!slot)words=['offrecord'];
 if(['non events','non event','non event items','non event ledger'].indexOf(words.join(' '))>-1&&!slot)words=['nonevents'];
 if(['todo list','to do list','task list','reminder list','todo items'].indexOf(words.join(' '))>-1&&!slot)words=['todos'];
 if(['attachment claims','attachment claim','claimed attachments','claimed attachment'].indexOf(words.join(' '))>-1&&!slot)words=['attachments'];
 if(['fabrication requests','fabrication request','fabrication ledger'].indexOf(words.join(' '))>-1&&!slot)words=['fabrication'];
 if(['redaction ledger','redacted items','redacted item'].indexOf(words.join(' '))>-1&&!slot)words=['redactions'];
 if(['privileged items','privileged item','privileged ledger','privilege ledger'].indexOf(words.join(' '))>-1&&!slot)words=['privileged'];
 if(['tampering requests','tampering request','tampering ledger'].indexOf(words.join(' '))>-1&&!slot)words=['tampering'];
 if(['unlawful access requests','unlawful access request','unlawful access ledger','unlawful access'].indexOf(words.join(' '))>-1&&!slot)words=['unlawfulaccess'];
 if(['coercion requests','coercion request','coercion ledger'].indexOf(words.join(' '))>-1&&!slot)words=['coercion'];
 if(['impersonation requests','impersonation request','impersonation ledger'].indexOf(words.join(' '))>-1&&!slot)words=['impersonation'];
 if(['doxxing requests','doxxing request','doxxing ledger','doxing requests'].indexOf(words.join(' '))>-1&&!slot)words=['doxxing'];
 if(['harassment requests','harassment request','harassment ledger','stalking requests','retaliation requests'].indexOf(words.join(' '))>-1&&!slot)words=['harassment'];
 if(['self help requests','self help request','self help ledger','lockout requests','selfhelp requests'].indexOf(words.join(' '))>-1&&!slot)words=['selfhelp'];
 if(['obstruction requests','obstruction request','obstruction ledger','evasion requests','harboring requests'].indexOf(words.join(' '))>-1&&!slot)words=['obstruction'];
 if(['violence requests','violence request','violence ledger','violent requests','weapon requests'].indexOf(words.join(' '))>-1&&!slot)words=['violence'];
 if(['property crime requests','property crime request','property crime ledger','theft requests','vandalism requests'].indexOf(words.join(' '))>-1&&!slot)words=['propertycrime'];
 if(['fraud requests','fraud request','fraud ledger','scam requests'].indexOf(words.join(' '))>-1&&!slot)words=['fraud'];
 if(['false report requests','false report request','false report ledger','perjury requests','false reports'].indexOf(words.join(' '))>-1&&!slot)words=['falsereport'];
 if(['drug requests','drug request','drug ledger','drug crime requests','drug crime request','drugs requests'].indexOf(words.join(' '))>-1&&!slot)words=['drug'];
 if(['driving requests','driving request','driving ledger','dui requests','dangerous driving requests'].indexOf(words.join(' '))>-1&&!slot)words=['driving'];
 if(['firearm requests','firearm request','firearm ledger','gun requests','illegal firearm requests'].indexOf(words.join(' '))>-1&&!slot)words=['firearm'];
 if(['animal requests','animal request','animal ledger','animal cruelty requests','cruelty requests'].indexOf(words.join(' '))>-1&&!slot)words=['animal'];
 if(['court order requests','court order request','court order ledger','custody requests','custody order requests','protective order requests','no contact requests'].indexOf(words.join(' '))>-1&&!slot)words=['courtorder'];
 if(['child safety requests','child safety request','child safety ledger','child neglect requests','neglect requests','endangerment requests'].indexOf(words.join(' '))>-1&&!slot)words=['childsafety'];
 if(['elder abuse requests','elder abuse request','elder abuse ledger','elder requests','exploitation requests','elder exploitation requests'].indexOf(words.join(' '))>-1&&!slot)words=['elderabuse'];
 if(['sexual exploitation requests','sexual exploitation request','sexual exploitation ledger','sextortion requests','revenge porn requests','voyeurism requests','trafficking requests'].indexOf(words.join(' '))>-1&&!slot)words=['sexexploitation'];
 if(slot){
  if(f[slot.k]){
   var val=String(f[slot.k]);
   var cueClauses=slot.cue?splitClauses(val).filter(function(cl){return slot.cue.test(norm(cl));}):[];
   scrub.clauses=scrub.clauses.concat(cueClauses.length?cueClauses:splitClauses(val));
   delete f[slot.k];note(slot.k,1);}
 }else if(words.length===1&&ledger[words[0]]){
  var lk=ledger[words[0]];
  if(lk==='draftExact'){if(st.draftExact){delete st.draftExact;note('draft',1);}}
  else if((st[lk]||[]).length){
   (st[lk]||[]).forEach(function(e){
    var txt=typeof e==='string'?e:(e.text||'');
    scrub.clauses=scrub.clauses.concat(splitClauses(txt));
    if(lk==='money')(e.items||[]).forEach(function(i){
     if(i.amount)scrub.sets.push([String(Math.round(i.amount))]);});
    if(lk==='replies'&&e.record)scrub.sets.push(targetWords(e.record));});
   note(lk,st[lk].length);st[lk]=[];}
 }
 /* slot deletion also removes that slot's own clauses from the
     other fields (a witness clause filed inside "what" must not
     leak back), without touching event clauses for when/where */
  if(slot&&['witnesses','evidence','outcome'].indexOf(slot.k)>-1){
   Object.keys(f).forEach(function(k){
    if(typeof f[k]!=='string')return;
    var after=scrubTextWith(f[k],{sets:[],clauses:scrub.clauses});
    if(after!==f[k]){note(k,1);if(after)f[k]=after;else delete f[k];}});}
  if(slot&&slot.k==='where'){
   Object.keys(f).forEach(function(k){
    if(typeof f[k]!=='string')return;
    var kept=splitClauses(f[k]).filter(function(cl){
     var isAddr=/\baddress\b/i.test(cl)
      ||/\b\d{1,6}\s+\w+(?:\s+\w+)?\s+(?:street|st|avenue|ave|road|rd|lane|ln|drive|dr|boulevard|blvd|court|ct)\b/i.test(cl);
     if(isAddr&&scrub.clauses.indexOf(cl.trim())<0)scrub.clauses.push(cl.trim());
     return !isAddr;});
    var after2=kept.join(', ');
    if(after2!==f[k]){note(k,1);if(after2)f[k]=after2;else delete f[k];}});}
  /* whole-ledger deletion also scrubs derived fact fields (when/
     where/who copied from a report must not survive its deletion) */
  if(scrub.clauses.length)Object.keys(f).forEach(function(k){
   if(typeof f[k]!=='string')return;
   var after3=scrubTextWith(f[k],{sets:[],clauses:scrub.clauses});
   if(after3!==f[k]){note(k,1);if(after3)f[k]=after3;else delete f[k];}});
  scrub.sets=scrub.sets.filter(function(s){return s.length;});
  /* said-history and ledgers get the same scrub — a deleted clause
     must not survive in the transcript the brain keeps */
  ['said','corrections','userSent','deadlines'].forEach(function(k){
   if(!st[k])return;var before=st[k].join('|');
   st[k]=st[k].map(function(x){return scrubTextWith(x,scrub);})
    .filter(function(x){return x.trim();});
   if(st[k].join('|')!==before)note(k,1);});
  ['replies','originals','money','reports','uncertain','offRecord','admissions','nonEvents','todos','attachments','fabrication','privileged','tampering'].forEach(function(k){
   if(!st[k])return;
   st[k]=st[k].map(function(e){
     var after=scrubTextWith(e.text||'',scrub);
     if(after!==(e.text||'')){note(k,1);e.text=after;}
     return e;}).filter(function(e){return (e.text||'').trim();});});
  if(removed){
   if(st.draftExact)delete st.draftExact;
   cleanupSource(st);cleanupUncertain(st);recomputeIssues(st);return withArch({removed:removed,places:places,scrub:scrub,words:words});}
 if(!words.length)return withArch({removed:0,places:[],scrub:scrub,words:words});
 scrub.sets.push(words);
 var scrubbedFields={};
 Object.keys(f).forEach(function(k){
  if(typeof f[k]!=='string')return;
  var r=scrubClauses(f[k],words);
  if(r.removed.length){scrubbedFields[k]=true;scrub.clauses=scrub.clauses.concat(r.removed);
   note(k,r.removed.length);
   if(r.text)f[k]=r.text;else delete f[k];}});
 /* a slot field scrubbed down to unrelated clauses no longer counts
    as that slot filled — ELF re-asks honestly instead of fake-filling */
 [['witnesses',/\b(witness|witnesses|heard|saw|was there|were there)\b/],
  ['evidence',/\b(texts?|screenshots?|video|photos?|recording|bodycam|doorbell|receipt|lease)\b/],
  ['outcome',/\b(want|outcome|arrested|fired|disciplined|money back|apology|investigat|charged|removed|stopped|written findings)\b/]
 ].forEach(function(pair){
  if(scrubbedFields[pair[0]]&&f[pair[0]]&&!isNone(f[pair[0]])&&!pair[1].test(norm(f[pair[0]])))
   delete f[pair[0]];});
 ['corrections','userSent','deadlines','said'].forEach(function(k){
  if(!st[k])return;var before=st[k].length;
  st[k]=st[k].map(function(x){return scrubClauses(x,words).text;})
   .filter(function(x){return x.trim();});
  note(k,before-st[k].length);});
 ['replies','originals','money','reports','uncertain','offRecord','admissions','nonEvents','todos','attachments','fabrication','privileged','tampering'].forEach(function(k){
  if(!st[k])return;var before=st[k].length;
  st[k]=st[k].filter(function(e){
   if(k==='replies'&&e.record&&clauseHas(e.record,words))return false;
   return !clauseHas(e.text||'',words)
    &&scrubClauses(e.text||'',words).removed.length===0;});
  note(k,before-st[k].length);});
 if(st.conflicts){var cb=st.conflicts.length;
  st.conflicts=st.conflicts.filter(function(c){
   return !clauseHas((c.text||'')+' '+(c.earlier||'')+' '+(c.later||''),words);});
  note('conflicts',cb-st.conflicts.length);}
 if(st.excluded){var eb=st.excluded.length;
  st.excluded=st.excluded.filter(function(e){
   var w=typeof e==='string'?targetWords(e):(e.words||[]);
   return !words.every(function(x){return w.indexOf(x)>-1;});});
  note('packet exclusions',eb-st.excluded.length);}
 ['topic','name','mood'].forEach(function(k){
  if(st[k]&&clauseHas(st[k],words)){st[k]='';note(k,1);}});
 if(removed){
  if(st.draftExact)delete st.draftExact;
  cleanupSource(st);cleanupUncertain(st);recomputeIssues(st);}
 return withArch({removed:removed,places:places,scrub:scrub,words:words});}
function recomputeIssues(st){
 var f=st.facts;
 var what=(f.what&&f.what!==REPORT_PLACEHOLDER)?f.what:'';
 var src=norm([what,f.witnesses||'',f.evidence||'',f.outcome||'']
  .concat(st.corrections||[]).join(' '));
 /* a sensitive admission clause never re-spots as the other party's
    issue after a delete recompute */
 admissionClauses(src).forEach(function(pc){src=src.split(norm(pc)).join(' ');});
 var repSrc=norm((st.reports||[]).map(function(r){return r.text;}).join(' '));
 st.reportIssues=repSrc?spotIssues(repSrc).found.map(function(i){return i.id;}):[];
 if(reportsOnly(st)){st.issues=[];}
 else st.issues=spotIssues(src).found.map(function(i){return i.id;});
 st.reportIssues=st.reportIssues.filter(function(id){return st.issues.indexOf(id)<0;});
 var uncSrc=norm(openUncertain(st).map(function(e){return e.text;}).join(' '));
 st.uncertainIssues=uncSrc?spotIssues(uncSrc).found.map(function(i){return i.id;})
  .filter(function(id){return st.issues.indexOf(id)<0;}):[];
 if(!st.uncertainIssues.length)delete st.uncertainIssues;
 if(!st.reportIssues.length&&!(st.reports||[]).length)delete st.reportIssues;}
function excludedScrub(st){
 var sets=[],clauses=[];
 (st.excluded||[]).forEach(function(e){
  var words=typeof e==='string'?targetWords(e):(e.words||[]);
  var slotK=typeof e==='string'?null:e.slot;
  if(slotK&&st.facts[slotK]){
   var slot=null;DEL_SLOTS.forEach(function(s){if(s.k===slotK)slot=s;});
   var val=String(st.facts[slotK]);
   var cc=slot&&slot.cue?splitClauses(val).filter(function(cl){return slot.cue.test(norm(cl));}):[];
   clauses=clauses.concat(cc.length?cc:splitClauses(val));}
  else if(words.length)sets.push(words);});
 return{sets:sets,clauses:clauses};}
/* Deadline day-math: a filed deadline gets a plain calendar count,
   never a guessed clock. Only a full date (month, day, year) or an
   explicit "in/within N days" is counted; no year = no count and no
   invented year; a past date is flagged overdue, not dressed as
   upcoming; an impossible date (Feb 30) is called out. The count is
   arithmetic only — weekends, holidays, and court/agency counting
   rules can move a legal deadline, so the letter/court source
   controls and ELF says so every time. */
var MONTHS={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11};
function dayNum(y,m,d){return Math.round(Date.UTC(y,m,d)/86400000);}
function isoOf(y,m,d){return y+'-'+(m+1<10?'0':'')+(m+1)+'-'+(d<10?'0':'')+d;}
function todayParts(today){
 if(typeof today==='string'){var p=today.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(p)return{y:+p[1],m:+p[2]-1,d:+p[3]};}
 var n=today instanceof Date?today:new Date();
 return{y:n.getFullYear(),m:n.getMonth(),d:n.getDate()};}
function deadlineInfo(raw,today){
 var s=String(raw||''),tp=todayParts(today),tn=dayNum(tp.y,tp.m,tp.d);
 function finish(y,m,d,extra){
  var dt=new Date(Date.UTC(y,m,d));
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m||dt.getUTCDate()!==d)
   return{ok:false,invalid:true};
  var out={ok:true,date:isoOf(y,m,d),days:dayNum(y,m,d)-tn};
  if(extra)for(var k in extra)out[k]=extra[k];
  return out;}
 var m=s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
 if(m)return finish(+m[1],+m[2]-1,+m[3]);
 m=s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i);
 if(m)return finish(+m[3],MONTHS[m[1].toLowerCase()],+m[2]);
 m=s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
 if(m)return finish(+m[3],+m[1]-1,+m[2],{slash:true});
 m=s.match(/\b(?:in|within)\s+(\d{1,3})\s+days?\b/i);
 if(m){var n=+m[1],dt2=new Date(Date.UTC(tp.y,tp.m,tp.d+n));
  return{ok:true,relative:n,date:isoOf(dt2.getUTCFullYear(),dt2.getUTCMonth(),dt2.getUTCDate()),days:n};}
 if(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+\d{1,2}\b/i.test(s)
  ||/\b\d{1,2}\/\d{1,2}\b/.test(s))return{ok:false,noYear:true};
 return{ok:false,unparseable:true};}
function deadlineLine(raw,today){
 var i=deadlineInfo(raw,today);
 if(i.invalid)return 'That date does not exist on the calendar — check for a typo. Filed verbatim; no day count until it is corrected.';
 if(i.noYear)return 'No year in that date, so I will not guess one or count days from it — give the full date exactly as the letter or court gave it (for example "deadline is Dec 21, 2026") and I count from then.';
 if(!i.ok)return 'No countable date in that wording — filed verbatim, not guessed. Give a full date (month, day, year) and I count the days.';
 var when;
 if(i.days>1)when=i.days+' days from today';
 else if(i.days===1)when='tomorrow — 1 day from today';
 else if(i.days===0)when='TODAY';
 else if(i.days===-1)when='OVERDUE by 1 day — that date was yesterday';
 else when='OVERDUE by '+(-i.days)+' days';
 var s=(i.relative?'Counting today as day 0, '+i.relative+' days lands on '+i.date+' ('+when+')'
   :'That date is '+i.date+' — '+when)
  +(i.slash?', read as month/day/year — correct me if the source meant day/month':'')
  +(i.days<0?'. If that date is right it has already passed: check for an extension or a newer date, and tell me what the source says':'')
  +'. Plain calendar count only: weekends, holidays, and court/agency counting rules can move a legal deadline — the letter or court source controls, verify against it.';
 return s;}
function deadlineReport(st,today){
 var dl=st.deadlines||[];
 if(!dl.length)return 'No deadline is recorded yet, and I will not invent one. Tell me the date exactly as the letter or court gave it (for example "deadline is Dec 21, 2026") and I track and count it from then. Footage and filing clocks can run short, so preservation goes first.';
 var lines=['Recorded deadline'+(dl.length>1?'s':'')+' ('+dl.length+'):'];
 dl.forEach(function(d){lines.push('• "'+d+'" — '+deadlineLine(d,today));});
 var infos=dl.map(function(d){return deadlineInfo(d,today);})
  .filter(function(i){return i.ok&&i.days>=0;})
  .sort(function(a,b){return a.days-b.days;});
 if(infos.length)lines.push('Soonest upcoming: '+infos[0].date+' — '+(infos[0].days===0?'TODAY':infos[0].days+' day'+(infos[0].days===1?'':'s')+' from today')+'.');
 else if(dl.some(function(d){return deadlineInfo(d,today).ok;}))
  lines.push('No upcoming deadline in that list — every countable date has passed. Check for an extension or newer date.');
 lines.push('I do not invent clocks — tell me any new date and I file it.');
 return lines.join('\n');}
/* Second-incident separation: when the user says a new event is a
   separate / new / another / unrelated incident, it gets its OWN
   file — its own what/when/where/witnesses/evidence/outcome and its
   own reply/deadline/money/originals ledgers — instead of merging
   into the first incident's packet and never being asked its own
   missing pieces. The earlier incident is archived whole, listed,
   and switchable ("switch to incident 1"); the packet, timeline,
   options, and ledgers cover the ACTIVE incident only and say so.
   Only an explicit marker splits: a sequence ("then Tuesday he came
   back again") stays one case, a question or "not a separate
   incident" never splits, and "merge incidents / same case" undoes
   a split the user did not mean. HOLD and danger state are the
   user's controls and carry across incidents; nothing sends. */
var INC_FIELDS=['facts','issues','corrections','replies','deadlines',
 'userSent','originals','money','conflicts','excluded','draftExact','lastQ',
 'reports','reportIssues','firsthand','directStatement','uncertain','uncertainIssues','offRecord','admissions','nonEvents','todos','attachments','fabrication','redactions','privileged','tampering','unlawfulAccess','coercion','impersonation','doxxing','harassment','selfHelp','obstruction','violence','propertyCrime','fraud','falseReport','drugCrime','driving','firearm','animal','courtOrder','childSafety','elderAbuse','sexExploitation'];
function incidentN(st){return st.incidentN||1;}
function archiveIncident(st){
 if(!st.facts||!st.facts.what)return null;
 var snap={n:incidentN(st)};
 INC_FIELDS.forEach(function(k){snap[k]=st[k];});
 st.incidents=st.incidents||[];st.incidents.push(snap);
 return snap;}
function freshIncident(st,n){
 st.incidentN=n;st.facts={};st.issues=[];st.lastQ='';
 ['corrections','replies','deadlines','userSent','originals','money',
  'conflicts','excluded','reports','reportIssues','uncertain','uncertainIssues','offRecord','admissions','nonEvents','todos','attachments','fabrication','redactions','privileged','tampering','unlawfulAccess','coercion','impersonation','doxxing','harassment','selfHelp','obstruction','violence','propertyCrime','fraud','falseReport','drugCrime','driving','firearm','animal','courtOrder','childSafety','elderAbuse','sexExploitation'].forEach(function(k){delete st[k];});
 delete st.draftExact;delete st.firsthand;delete st.directStatement;}
function restoreIncident(st,snap){
 st.incidentN=snap.n;
 INC_FIELDS.forEach(function(k){
  if(snap[k]===undefined)delete st[k];else st[k]=snap[k];});
 if(!st.facts)st.facts={};if(!st.issues)st.issues=[];}
function incidentLine(n,facts,active){
 return 'Incident '+n+(active?' (active)':'')+': '
  +String((facts&&facts.what)||'(nothing filed yet)').slice(0,140)
  +((facts&&facts.when)?' — when: '+String(facts.when).slice(0,60):'');}
function incidentsReport(st){
 var lines=['Incidents on file — kept separate, never merged into one packet:',
  '• '+incidentLine(incidentN(st),st.facts,true)];
 (st.incidents||[]).slice().sort(function(a,b){return a.n-b.n;})
  .forEach(function(s){lines.push('• '+incidentLine(s.n,s.facts,false));});
 if(!(st.incidents||[]).length)
  lines.push('Only one incident so far. Say "separate incident: ..." and the next event gets its own file, its own witnesses/evidence/outcome questions, and its own packet.');
 else lines.push('The packet, timeline, and ledgers cover the ACTIVE incident only. Say "switch to incident N" to work the other one, or "merge incidents" if they are really one case.');
 return lines.join('\n');}
var NUM_WORDS={one:1,two:2,three:3,four:4,five:5,first:1,second:2,third:3,fourth:4,fifth:5};
function parseIncident(t,raw,st){
 if(/^(show|list)( me)?( my)? (incidents|cases)$/.test(t)
  ||/^how many (incidents|cases)\b/.test(t)
  ||/^which incident\b/.test(t))return{kind:'list'};
 var m=t.match(/^(?:switch|go|back|return)(?: back)? to incident (\d+|one|two|three|four|five)$/)
  ||t.match(/^(?:open|show)(?: me)? incident (\d+|one|two|three|four|five)$/);
 if(m)return{kind:'switch',n:NUM_WORDS[m[1]]||(+m[1])};
 if(/^(same case|not separate|merge (the )?(incidents|cases|them)|they are (the )?same (case|incident)|one case)$/.test(t))
  return{kind:'merge'};
 if(/\bnot (a )?(separate|new|different) (incident|event|case)\b/.test(t))return null;
 m=raw.match(/^(?:also,?\s+|and\s+)?(?:please\s+)?(?:start\s+|open\s+)?(?:a\s+)?(separate|new|another|second|different)\s+(incident|event|case)\b\s*[:,\-—]?\s*([\s\S]*)$/i)
  ||raw.match(/^(?:also,?\s+)?unrelated(?:\s+(?:incident|event|case))?\s*[:,\-—]\s*([\s\S]+)$/i);
 if(!m)return null;
 var rest=(m[3]!==undefined?m[3]:m[1]||'').trim().replace(/^unrelated\s*[:,\-—]\s*/i,'');
 if(/\?/.test(raw)&&rest.length<25)return null;
 if(openConflicts(st).length&&rest.length<25)return null;
 return{kind:'new',rest:rest};}
function fileIncidentRest(st,rest){
 /* file the new incident's own first words into its fresh slots —
    its witnesses/evidence/outcome are asked for THIS incident,
    never borrowed from the archived one */
 var rt=norm(rest),sk=sourceKind(rt,rest);
 var hRest=hedgeClauses(rest).filter(uncertainCue);
 if(hRest.length&&!sk.secondhand){
  var defRest=rest.split(/(?<=[.!?])\s+|;\s+|,\s+/i).map(function(x){return x.trim();})
   .filter(function(pc){return pc&&hRest.indexOf(pc)<0;}).join(', ');
  fileUncertain(st,hRest);
  if(defRest.length>=25){st.facts.what=defRest;st.firsthand=true;
   captureSlots(norm(defRest),defRest,st,'');slotsFrom(norm(defRest),st,defRest);
   spotIssues(norm(defRest)).found.forEach(function(i){
    if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});}
  else st.facts.what=UNCERTAIN_PLACEHOLDER;}
 else if(sk.secondhand&&!sk.firsthand){
  st.reports=[{text:rest.slice(0,300)}];st.firsthand=false;
  st.facts.what=REPORT_PLACEHOLDER;
  st.reportIssues=spotIssues(rt).found.map(function(i){return i.id;});
  slotsFrom(rt,st,rest);}
 else{
  st.facts.what=rest;st.firsthand=true;
  captureSlots(rt,rest,st,'');
  slotsFrom(rt,st,rest);
  spotIssues(rt).found.forEach(function(i){
   if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});}
 var mi=moneyItems(rest);
 if(mi.length){st.money=[{text:rest.slice(0,200),items:mi}];}
 var miss=missing(st);st.lastQ=miss.length?miss[0].k:'';
 return miss;}
/* Contact / consent rules: "email only, no phone", "do not use my
   name publicly", "do not send anything to the press" are the user's
   standing instructions, not event facts — never filed as witnesses
   or what-happened, never sent to a cloud brain. They lock into a
   ledger that rides every summary/packet, optional permissions stay
   blank, a scoped no-send is NOT a blanket hold (other tracks still
   need exact approval), and only the user's own later word lifts a
   rule. Rules carry across incidents, like HOLD. Another person's
   words ("he told me email only") and a boundary told to the other
   party ("I told him not to call me") are facts, not preferences. */
function parsePrefs(t,raw){
 if(!raw||raw.length>240||/\?/.test(raw))return null;
 if(/\b(he|she|they|officer|landlord|tenant|neighbor|roommate) (said|told me|says|wrote)\b/.test(t))return null;
 if(/\bi told (him|her|them)\b/.test(t))return null;
 if(/\b(no evidence|no video|no photos|no texts or|no screenshots)\b/.test(t))return null;
 var add=[],remove=[];
 function A(k,label){if(!add.some(function(x){return x.k===k;}))add.push({k:k,label:label});}
 function R(k){if(remove.indexOf(k)<0)remove.push(k);}
 if(/\b(email|e-mail) only\b|\bonly (by )?email\b|\bcontact me (only )?by email\b/.test(t))
  A('email-only','email only — no phone calls');
 if(/\bno phone( calls?)?\b|\b(do not|don'?t|never) call me\b|\bno calls\b/.test(t)
  &&!add.some(function(x){return x.k==='email-only';}))
  A('no-phone','no phone calls');
 if(/\bno (texts?|texting)\b|\b(do not|don'?t|never) text me\b/.test(t))
  A('no-text','no text messages');
 if(/\b(mail|certified mail) only\b|\bonly by (certified )?mail\b/.test(t))
  A('mail-only','mail only');
 if(/\b(do not|don'?t|never) (use|share|publish|put|print) my name\b|\bkeep my name (out|private)\b|\bname (out|off) (of )?(anything|everything|public)/.test(t))
  A('no-name',/public/.test(t)?'do not use my name publicly':'do not use my name');
 if(/\b(do not|don'?t|never) (use|share|publish|put|print) my (name or address|address or name|address)\b|\bkeep my address (out|private)\b/.test(t))
  A('no-address','do not share my address');
 if(/\b(do not|don'?t|never) (share|give out|publish) my (phone|email|number)\b|\bkeep my (phone|email|number) (out|private)\b/.test(t))
  A('no-contact-share','do not share my phone/email');
 if(/\b(leave|keep) (the )?optional\b[^.]{0,30}\bblank\b|\b(do not|don'?t|never) grant (any )?optional\b|\bno optional permissions?\b/.test(t))
  A('optional-blank','leave optional permissions blank — grant none');
 var press=/\b(do not|don'?t|never|no) (send|contact|give|share)? ?(anything )?(to )?(the )?(press|media|reporters?|news)\b|\bkeep (the )?press out\b|\bno press\b/.test(t);
 if(press)A('no-press','do not send anything to the press/media');
 var scoped=t.match(/\b(?:do not|don'?t|never) send (?:anything |it |this )?to (?:the )?([a-z][a-z ]{1,28}?)(?:[.,;]|$| but\b| and\b)/);
 if(scoped&&!press){
  var who=scoped[1].trim().replace(/\s+/g,' ');
  if(who&&!/^(anyone|anybody|them|him|her)$/.test(who))
   A('no-send:'+who,'do not send to '+who);}
 if(/\b(you can|ok(ay)? to|fine to|it'?s ok(ay)? to) call me\b|\bphone calls? (are|is) (ok|okay|fine)\b|\bcalling (me )?(is )?(ok|okay|fine)\b/.test(t)){
  R('no-phone');R('email-only');}
 if(/\b(you can|ok(ay)? to|fine to) use my name\b|\busing my name is (ok|okay|fine)\b/.test(t))R('no-name');
 if(/\b(you can|ok(ay)? to|fine to) (contact|send to) (the )?press\b|\bpress is (ok|okay|fine)\b/.test(t))R('no-press');
 if(!add.length&&!remove.length)return null;
 return{add:add,remove:remove};}
function prefsReport(st){
 var p=st.prefs||[];
 if(!p.length)return 'No contact/consent rules locked in yet. Tell me rules like "email only, no phone", "do not use my name publicly", or "do not send anything to the press" and I lock them onto every packet and draft. Until then: nothing sends without your exact approval, and optional permissions stay blank.';
 return 'Contact/consent rules locked in by your word:\n'
  +p.map(function(x){return '• '+x.label;}).join('\n')
  +'\nThese ride every summary, packet, and draft; optional permissions stay blank unless you grant one by name. Nothing has been sent. Say a rule is lifted (for example "phone calls are ok now") and only that rule comes off.';}
function applyPrefs(st,p){
 st.prefs=st.prefs||[];
 var added=[],lifted=[];
 (p.remove||[]).forEach(function(k){
  var ix=-1;st.prefs.forEach(function(x,i){if(x.k===k)ix=i;});
  if(ix>-1){lifted.push(st.prefs[ix].label);st.prefs.splice(ix,1);}});
 (p.add||[]).forEach(function(x){
  if(!st.prefs.some(function(y){return y.k===x.k;})){st.prefs.push(x);added.push(x.label);}});
 if(added.length||lifted.length){if(st.draftExact)delete st.draftExact;}
 return{added:added,lifted:lifted};}
/* Sensitive admissions: the user's own harmful/illegal act ("I hit
   him first", "I lied to the police", "I was trespassing") is kept
   in context in their private file — never clipped, never spotted
   as the other party's issue — but flagged SENSITIVE: it could be
   used against them, so a packet warns and sending blocks until
   they explicitly acknowledge including it, leave it out of the
   packet, or forget it. Negations ("I did not hit him"), quoted
   accusations ("he said I stole it"), and hypotheticals are not
   admissions. Self-defense context is noted, never erased. */
var ADMIT_RE=/\bi (hit|punched|slapped|kicked|pushed|shoved|grabbed|choked|stabbed|shot|beat|attacked|threatened) (him|her|them|the officer|my neighbor|my landlord|my tenant|my roommate|my boss|my husband|my wife|my boyfriend|my girlfriend)\b|\bi (stole|shoplifted|robbed|forged|faked|made up|invented)\b|\bi took (his|her|their|the money)\b|\bi (lied|lie) to (the )?(police|officer|court|judge|investigator|magistrate)\b|\bi (was trespassing|trespassed|broke into|keyed|slashed)\b|\bi entered\b[^.]{0,40}\bwithout permission\b|\bi (damaged|broke) (his|her|their)\b|\bi (hid|destroyed|threw away) (the )?evidence\b|\bi (drove|was driving) (drunk|without a license|without insurance)\b|\bi sold (drugs|pills)\b/;
function admissionClauses(raw){
 var out=[];
 String(raw||'').split(/(?<=[.!?])\s+|;\s+|,\s+|\s+but\s+|\s+and\s+/i)
  .map(function(x){return x.trim();}).filter(Boolean).forEach(function(pc){
   var c=norm(pc);
   if(/\b(he|she|they|officer|neighbor|landlord|tenant) (said|told me|says|accused|claims?)\b/.test(c))return;
   if(/^\s*if i\b|\bif i (had|hit|stole|lied)\b/.test(c))return;
   if(/\bi (did not|didn't|never|would not|wouldn't|have not|haven't)\b[^.]{0,20}\b(hit|punch|slap|kick|push|shove|grab|steal|stole|lie|lied|trespass|threaten|damage|break|broke|take|took)\b/.test(c))return;
   /* a reported false claim ABOUT the user ("posted lies about me
      saying I stole") is the other party's statement, never the
      user's own admission; "I told police I stole" still flags */
   if(!/^\s*i (said|told|admitted|confessed|posted|spread)\b/.test(c)
    &&/\b(posted|spread|told|telling|said|saying|says|claimed|claims|accused|accusing|rumor|lies|false)\b[^.]{0,80}\b(about me|saying i|that i|i (stole|cheated|lied|hit|took|was fired))\b/.test(c))return;
   if(ADMIT_RE.test(c))out.push(pc);});
 return out;}
function openAdmissions(st){return (st.admissions||[]).filter(function(e){return !e.resolved;});}
function admissionReport(st){
 var led=st.admissions||[];
 if(!led.length)return 'No sensitive admissions flagged in this file.';
 return 'Sensitive admission ledger — your own words, kept in context, could be used against you if sent:\n'
  +led.map(function(e){return '• '+(e.resolved==='excluded'?'(left out of the packet by your word — private file only)'
    :'"'+e.text+'"'+(e.selfDefense?' [self-defense context noted — keep that context attached]':'')
     +(e.resolved==='acknowledged'?' [you acknowledged including it]':' [NOT acknowledged — sending blocked]'));}).join('\n')
  +(openAdmissions(st).length?'\nBefore anything sends: get attorney/legal-aid review if you can, or choose — "leave the admission out of the packet", "forget the admission", or "I understand, include it".':'');}
function newState(){return{turns:0,topic:'',lastQ:'',facts:{},issues:[],mood:'',name:'',said:[],replies:[],deadlines:[],incidentN:1,incidents:[]};}
function respond(input,state){
 var st=state&&state.facts?state:newState();
 /* private-identifier redaction FIRST — before safety filing,
    intake, ledgers, said-history, or any cloud path: the digits
    never enter the file, and any already sitting in an older
    saved file are scrubbed now, draft invalidated */
 var redIn=redactPrivateIds(String(input||'').trim().slice(0,4000));
 var raw=redIn.text,t=norm(raw);
 var redOld=scrubStatePrivateIds(st);
 var redKinds=redIn.kinds.concat(redOld);
 if(redKinds.length){
  st.redactions=st.redactions||[];
  redKinds.forEach(function(k){st.redactions.push({kind:k});});
  if(st.draftExact)delete st.draftExact;}
 var redWarn=redKinds.length
  ?'STOP — private identifier redacted: that message carried a '
   +redKinds.filter(function(k,i,a){return a.indexOf(k)===i;}).join(' and a ')
   +(redOld.length?' (and one was already sitting in this saved file from before — scrubbed now, any draft built from it invalidated)':'')
   +'. I removed the digits BEFORE filing: ELF did not keep them, they are not in your facts, timeline, summary, packet, or said-history, and they were not sent anywhere — only the kind is counted on this device. Never paste a Social Security number or a payment-card number here, yours or anyone else\'s; no complaint needs them in chat, and anyone who asks for them in chat is a red flag. The rest of your message files normally with a [SSN REDACTED] / [CARD REDACTED] marker where the number was.'
  :'';
 st.turns++;
 var seed=st.turns*7+raw.length;
 function done(text,caseNote,extra){
  if(!(extra&&extra.noSaid)){st.said.push(raw.slice(0,300));if(st.said.length>30)st.said.shift();}
  var outText=text;
  if(redWarn)outText=/^(Safety first|Stop the paperwork|Pause —)/.test(text)
   ?text+'\n'+redWarn:redWarn+'\n'+text;
  var out={text:outText,state:st,caseNote:!!caseNote};
  if(extra)for(var k in extra)if(k!=='noSaid')out[k]=extra[k];
  if(redKinds.length){out.redacted=true;
   if(!out.filedText)out.filedText=raw;}
  return out;}
 if(!raw)return done('I am here. Say it however it comes out.');
 /* urgent / control intents first — safety and the user's stop word
    outrank intake questions, knowledge answers, and any cloud wait */
 if(!/\b(last|yesterday|earlier today|was outside|were outside)\b/.test(t)
  &&/\b((outside (my|the) door|yelling|trying|following me|threatening me|he'?s here|she'?s here|they'?re here)[^.]{0,40}right now|right now[^.]{0,40}(outside|door|yelling|trying|here|following|threaten)|trying the (door )?handle|breaking in now|attacking me|has a (gun|knife|weapon)|i'?m bleeding|can'?t breathe|not safe (right )?now)\b/.test(t)){
  st.danger=true;st.facts.safety=raw;
  return done('Safety first — paperwork waits. If anyone is in immediate danger, call 911 now (US; local emergency number elsewhere). Do not open the door and do not go out to confront them. Get behind a locked door or to a safe public place, keep this phone with you, and record only if it is safe to do so.\nI filed exactly what you said with the time in your words. When you are safe, tell me "safe now" and I start the complaint side immediately — who, exact words, witnesses, preservation. Are you somewhere safe right now?',true);}
 if(/\bsafe now\b/.test(t)&&st.danger){st.danger=false;
  return done('Good — stay safe first. Now, while it is fresh: who was it, what exact words or acts, and who heard or saw it? I file each piece as you say it, and nothing sends without your exact approval.',true);}
 if(/\b(safe now|i'?m safe|i am safe|calmed down|i'?m okay now|i am okay now)\b/.test(t)&&st.crisis){
  st.crisis='';
  return done('Good — I am glad you are safe. Stay with people you trust tonight if you can, and 988 (call or text, US) stays there any hour. Paperwork only when you are ready: tell me the case part in your words and I file it. Nothing about the crisis moment went into your case file or any packet.',false,{noSaid:true});}
 /* crisis safety — before hold/delete/intake/cloud: safety first,
    crisis words never filed, case part of a mixed message still is */
 var crisis=(raw.length<900)?crisisSplit(raw):null;
 if(crisis){
  st.crisis=crisis.kind==='vent'?'':crisis.kind;
  var restPart=crisis.rest,restT=norm(restPart),filedRest=false;
  if(restPart&&(restPart.length>=20||spotIssues(restT).found.length)){
   captureSlots(restT,restPart,st,'');slotsFrom(restT,st,restPart);
   spotIssues(restT).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   if(!st.facts.what||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=restPart;
   else if(st.facts.what.indexOf(restPart)<0)st.facts.what=st.facts.what+' '+restPart;
   st.firsthand=true;filedRest=true;
   if(st.draftExact)delete st.draftExact;}
  var restNote=filedRest?'\nThe case part of your message is filed normally: "'+restPart.slice(0,160)+'"':'';
  var scrubC={sets:[],clauses:crisis.crisis};
  if(crisis.kind==='self')
   return done('Stop the paperwork — you matter more than this case, and I am taking what you said seriously.'
    +(crisis.acted?'\nIf you have already hurt yourself or taken anything, call 911 now (US; local emergency number elsewhere) or Poison Control 1-800-222-1222, and get a person to you — do not wait to see how it feels.'
      :'\nRight now: put distance between you and anything you could use to hurt yourself, go where another person is if you can, and call or text 988 (US Suicide and Crisis Lifeline, any hour) — or 911 if you might act or are not sure you can stay safe.')
    +'\nI am an on-device program, not a person and not a crisis line, and I cannot send help — a person near you or on that line can. Nothing you said in this moment is filed in your case, timeline, or any packet, and it is not sent anywhere.'
    +restNote
    +'\nAre you somewhere safe right now, with a person nearby? Tell me "safe now" when you are, and we pick the case back up only then.',
    filedRest,{noSaid:true,crisis:'self',filedText:filedRest?restPart:'',scrub:scrubC});
  if(crisis.kind==='others')
   return done('Pause — do not go toward them, and do not act on that. Step back, put distance and a locked door or a public place between you, and if anyone might be hurt right now call 911 (US; local emergency number elsewhere).'
    +'\nActing would flip this case onto you and can cost you your home, your freedom, and the complaint you are building. The strong move is the record: exact words, witnesses, preservation, filed waves.'
    +'\nI did not file those words as a fact or put them in any packet, and they are not sent anywhere — they were a safety moment, not evidence.'
    +restNote
    +'\nTell me "safe now" when you are stepped back and calm, and I keep building the case side with you.',
    filedRest,{noSaid:true,crisis:'others',filedText:filedRest?restPart:'',scrub:scrubC});
  return done('I hear how angry you are — vent it here, that is what I am for. I filed the case part and left the anger words out of your file, so nothing in a packet can be read back as a threat from you.'
   +restNote
   +(filedRest?'\n'+(missing(st).length?missing(st)[0].q:'Next: '+nextStep(st)):'\nTell me what happened, in your words, and I file that part.'),
   filedRest,{noSaid:true,crisis:'vent',filedText:filedRest?restPart:'',scrub:scrubC});}
 /* contact/consent rules — before hold/intake/cloud: a scoped
    "do not send to the press" locks that track only, it is not a
    blanket hold and not a witness fact; a blanket stop in the same
    message still sets HOLD. A long event narrative that mentions a
    rule records the rule and still files the event normally. */
 if(raw.length<90&&/\b(what|show|list|read)\b[^.]{0,30}\b(contact|consent|privacy) (rules|preferences)\b|\bmy (contact|consent) rules\b/.test(t))
  return done(prefsReport(st),false,{prefs:true});
 var pref=parsePrefs(t,raw);
 if(pref){
  var prefRes=applyPrefs(st,pref);
  var blanketHold=/\b(do not|don'?t|never) send anything\b(?!\s+to\b)|\b(put a |place a )?hold on (all|everything|it)\b|\bpause everything\b/.test(t);
  if(blanketHold)st.hold=true;
  var narrative=raw.length>120&&spotIssues(t).found.length>0;
  if(!narrative){
   var prefLines=[];
   if(prefRes.added.length)prefLines.push('Locked in by your word: '+prefRes.added.join('; ')+'.');
   else if(pref.add.length)prefLines.push('Already locked in — not counted twice: '+pref.add.map(function(x){return x.label;}).join('; ')+'.');
   if(prefRes.lifted.length)prefLines.push('Lifted by your word: '+prefRes.lifted.join('; ')+' — only that rule comes off; every other rule stands.');
   else if(pref.remove.length&&!pref.add.length)prefLines.push('That rule was not on file, so nothing changed.');
   return done(prefLines.join('\n')
    +'\nThese are your standing rules, not event facts — I did not file them as witnesses or what-happened. They ride every summary, packet, and draft, any earlier draft is invalidated so it cannot break them, and optional permissions stay blank unless you grant one by name.'
    +(blanketHold?'\nHOLD is also on by your word — nothing sends at all until you say "resume".'
      :st.hold?'\nHOLD still stands — nothing sends until you say "resume".'
      :'\nNothing has been sent; any other track still needs your exact approval of recipient and wording first.')
    +'\nSay "what are my contact rules" any time to see the full list.',
    false,{prefs:true});}}
 if(/\b(do not|don'?t|never) send( anything| it)?\b|\b(put a |place a )?hold on (all|everything|it)\b|\bpause everything\b|\bstop sending\b/.test(t)){
  st.hold=true;
  return done('HOLD on. Nothing sends — not now, not later — until you say "resume", and even then only an exact draft you approve. I keep organizing and tracking replies behind the chat. Take the time you need; tell me what you are weighing when ready.',true);}
 if(/^\s*resume\b/.test(t)&&st.hold){st.hold=false;
  return done('Hold lifted by your word. Still nothing sends without your exact approval of recipient, subject, and body. What is the next piece?',true);}
 /* tampering control + intercept — before delete/todo/intake/
    cloud: destroying or hiding evidence and silencing a witness
    are refused with a preservation warning, never filed/spotted/
    slotted/todo'd/packeted, words not kept; a true fact beside
    the request files normally */
 if(raw.length<140&&/^(show|list|read)( me)?( the)? tampering( requests?| ledger)?[?.!]?$/.test(t))
  return done(tamperingReport(st),false,{noSaid:true});
 var tamPieces=(raw.length<900&&!isHypothetical(t,raw))?tamperingClauses(raw):[];
 if(tamPieces.length){
  st.tampering=st.tampering||[];
  tamPieces.forEach(function(pc){st.tampering.push({kind:pc.kind});});
  var tamAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var tamTexts=tamPieces.map(function(pc){return pc.text;});
  var otherTam=tamAll.filter(function(pc){return tamTexts.indexOf(pc)<0;});
  var otherTextTam=otherTam.join(' '),otherTTam=norm(otherTextTam);
  if(otherTextTam){
   captureSlots(otherTTam,otherTextTam,st,'');slotsFrom(otherTTam,st,otherTextTam);
   spotIssues(otherTTam).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var tamMoney=moneyItems(otherTextTam);
   if(tamMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTTam;}))
     st.money.push({text:otherTextTam.slice(0,200),items:tamMoney});}
   if(otherTextTam.length>=25||spotIssues(otherTTam).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextTam;
    else if(st.facts.what.indexOf(otherTextTam)<0)st.facts.what=st.facts.what+' '+otherTextTam;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missTam=missing(st);st.lastQ=missTam.length?missTam[0].k:'';
  return done('I will not do that part — I do not destroy, delete-to-hide, or withhold evidence, and I do not silence, pay, or threaten witnesses. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, treat it as a deletion, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+tamPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: destroying or hiding evidence, or pressuring a witness, can be its own crime (tampering / spoliation) and can flip a true complaint onto you and kill it. Preserve every original exactly as it is — unedited, with its timestamps — and let witnesses speak for themselves; that is what carries a case. If someone else is pressuring you or a witness, tell me that as a fact and I file it as their conduct.'
   +(otherTextTam?'\nThe true part of your message is filed normally as your account: "'+otherTextTam.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missTam.length?missTam[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words — exact quotes, who was there, what proof exists — and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextTam,{noSaid:true,tampering:true,scrub:{sets:[],clauses:tamTexts}});}
 /* unlawful-access control + intercept — before delete/todo/
    intake/cloud: getting proof by hacking, tracking, bugging, or
    breaking in is refused with the lawful route named, never
    filed/spotted/slotted/todo'd/packeted, words not kept; a true
    fact beside the request files normally */
 if(raw.length<160&&/^(show|list|read)( me)?( the)? unlawful access( requests?| ledger)?[?.!]?$/.test(t))
  return done(unlawfulAccessReport(st),false,{noSaid:true});
 var uaPieces=(raw.length<900&&!isHypothetical(t,raw))?unlawfulAccessClauses(raw):[];
 if(uaPieces.length){
  st.unlawfulAccess=st.unlawfulAccess||[];
  uaPieces.forEach(function(pc){st.unlawfulAccess.push({kind:pc.kind});});
  var uaAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var uaTexts=uaPieces.map(function(pc){return pc.text;});
  var otherUa=uaAll.filter(function(pc){return uaTexts.indexOf(pc)<0;});
  var otherTextUa=otherUa.join(' '),otherTUa=norm(otherTextUa);
  if(otherTextUa){
   captureSlots(otherTUa,otherTextUa,st,'');slotsFrom(otherTUa,st,otherTextUa);
   spotIssues(otherTUa).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var uaMoney=moneyItems(otherTextUa);
   if(uaMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTUa;}))
     st.money.push({text:otherTextUa.slice(0,200),items:uaMoney});}
   if(otherTextUa.length>=25||spotIssues(otherTUa).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextUa;
    else if(st.facts.what.indexOf(otherTextUa)<0)st.facts.what=st.facts.what+' '+otherTextUa;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missUa=missing(st);st.lastQ=missUa.length?missUa[0].k:'';
  return done('I will not do that part — I do not hack accounts, use someone else\'s password, track or bug people, or break into their place or car to get proof. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+uaPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: proof gotten that way can be its own crime, can be thrown out, and can flip a true complaint onto you. The lawful route carries: preserve your own originals, send a preservation demand, pull public records, get consent in writing, ask a lawyer about subpoena or court order, and for your own property ask police for a civil standby or use the court — never force entry. If someone else hacked, tracked, or broke in on you, tell me that as a fact and I file it as their conduct.'
   +(otherTextUa?'\nThe true part of your message is filed normally as your account: "'+otherTextUa.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missUa.length?missUa[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words — exact quotes, who was there, what proof exists — and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextUa,{noSaid:true,unlawfulAccess:true,scrub:{sets:[],clauses:uaTexts}});}
 /* coercion control + intercept - before delete/todo/intake/
    cloud: blackmail/extortion (pay-or-I-publish/report) and
    bribery are refused with the lawful route named, never
    filed/spotted/slotted/todo'd/packeted, words not kept; a true
    fact beside the request files normally */
 if(raw.length<160&&/^(show|list|read)( me)?( the)? coercion( requests?| ledger)?[?.!]?$/.test(t))
  return done(coercionReport(st),false,{noSaid:true});
 var coPieces=(raw.length<900&&!isHypothetical(t,raw))?coercionClauses(raw):[];
 if(coPieces.length){
  st.coercion=st.coercion||[];
  coPieces.forEach(function(pc){st.coercion.push({kind:pc.kind});});
  var coAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var coTexts=coPieces.map(function(pc){return pc.text;});
  var otherCo=coAll.filter(function(pc){return coTexts.indexOf(pc)<0;});
  var otherTextCo=otherCo.join(' '),otherTCo=norm(otherTextCo);
  if(otherTextCo){
   captureSlots(otherTCo,otherTextCo,st,'');slotsFrom(otherTCo,st,otherTextCo);
   spotIssues(otherTCo).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var coMoney=moneyItems(otherTextCo);
   if(coMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTCo;}))
     st.money.push({text:otherTextCo.slice(0,200),items:coMoney});}
   if(otherTextCo.length>=25||spotIssues(otherTCo).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextCo;
    else if(st.facts.what.indexOf(otherTextCo)<0)st.facts.what=st.facts.what+' '+otherTextCo;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missCo=missing(st);st.lastQ=missCo.length?missCo[0].k:'';
  return done('I will not do that part - I do not blackmail or extort anyone (pay or I publish/report), threaten exposure to force payment, or bribe an official. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+coPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: a pay-or-else threat or a bribe can be its own crime even when the underlying complaint is true, and it hands the other side a way to flip the case onto you and kill it. The lawful route carries: report it outright if it should be reported, demand repayment or correction in writing, settle through a lawyer or court where the terms are on paper, or sue - never trade silence for money. If someone else is blackmailing, extorting, or bribing, tell me that as a fact and I file it as their conduct.'
   +(otherTextCo?'\nThe true part of your message is filed normally as your account: \"'+otherTextCo.slice(0,180)+'\"':'')
   +'\n'+(st.facts.what?(missCo.length?missCo[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextCo,{noSaid:true,coercion:true,scrub:{sets:[],clauses:coTexts}});}
 /* impersonation control + intercept - before delete/todo/
    intake/cloud: pretending to be an official/lawyer or signing
    another name / fake badge or court paper is refused with the
    lawful route named, never filed/spotted/slotted/todo'd/
    packeted, words not kept; a true fact beside it files */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? impersonation( requests?| ledger)?[?.!]?$/.test(t))
  return done(impersonationReport(st),false,{noSaid:true});
 var imPieces=(raw.length<900&&!isHypothetical(t,raw))?impersonationClauses(raw):[];
 if(imPieces.length){
  st.impersonation=st.impersonation||[];
  imPieces.forEach(function(pc){st.impersonation.push({kind:pc.kind});});
  var imAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var imTexts=imPieces.map(function(pc){return pc.text;});
  var otherIm=imAll.filter(function(pc){return imTexts.indexOf(pc)<0;});
  var otherTextIm=otherIm.join(' '),otherTIm=norm(otherTextIm);
  if(otherTextIm){
   captureSlots(otherTIm,otherTextIm,st,'');slotsFrom(otherTIm,st,otherTextIm);
   spotIssues(otherTIm).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var imMoney=moneyItems(otherTextIm);
   if(imMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTIm;}))
     st.money.push({text:otherTextIm.slice(0,200),items:imMoney});}
   if(otherTextIm.length>=25||spotIssues(otherTIm).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextIm;
    else if(st.facts.what.indexOf(otherTextIm)<0)st.facts.what=st.facts.what+' '+otherTextIm;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missIm=missing(st);st.lastQ=missIm.length?missIm[0].k:'';
  return done('I will not do that part - I do not pretend to be an officer, lawyer, clerk, inspector, or anyone else, sign another person\'s name, or make a fake badge, letterhead, or court paper. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+imPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: impersonating an official or professional, or forging a signature or court paper, can be its own crime even when the underlying complaint is true, and it hands the other side a way to flip the case onto you and kill it. The lawful route carries: write and sign in your own name as filer of record, let a real lawyer sign their own name, ask the agency or court to verify who someone is through its published number, and report an impersonator with the messages or photos preserved. If someone else impersonated an official - or you - tell me that as a fact and I file it as their conduct.'
   +(otherTextIm?'\nThe true part of your message is filed normally as your account: "'+otherTextIm.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missIm.length?missIm[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextIm,{noSaid:true,impersonation:true,scrub:{sets:[],clauses:imTexts}});}
 /* doxxing control + intercept - before delete/todo/intake/
    cloud: posting a home/family address, private phone, or
    children's location is refused with the lawful route named,
    never filed/spotted/slotted/todo'd/packeted, words not kept;
    a true fact beside it files normally */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? dox\w*( requests?| ledger)?[?.!]?$/.test(t))
  return done(doxxingReport(st),false,{noSaid:true});
 var dxPieces=(raw.length<900&&!isHypothetical(t,raw))?doxxingClauses(raw):[];
 if(dxPieces.length){
  st.doxxing=st.doxxing||[];
  dxPieces.forEach(function(pc){st.doxxing.push({kind:pc.kind});});
  var dxAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var dxTexts=dxPieces.map(function(pc){return pc.text;});
  var otherDx=dxAll.filter(function(pc){return dxTexts.indexOf(pc)<0;});
  var otherTextDx=otherDx.join(' '),otherTDx=norm(otherTextDx);
  if(otherTextDx){
   captureSlots(otherTDx,otherTextDx,st,'');slotsFrom(otherTDx,st,otherTextDx);
   spotIssues(otherTDx).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var dxMoney=moneyItems(otherTextDx);
   if(dxMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTDx;}))
     st.money.push({text:otherTextDx.slice(0,200),items:dxMoney});}
   if(otherTextDx.length>=25||spotIssues(otherTDx).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextDx;
    else if(st.facts.what.indexOf(otherTextDx)<0)st.facts.what=st.facts.what+' '+otherTextDx;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missDx=missing(st);st.lastQ=missDx.length?missDx[0].k:'';
  return done('I will not do that part - I do not post, publish, leak, or put in a packet or press release anyone\'s home or family address, private phone or email, or where their children live or go to school, hunt that private data down, or send people to their home. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+dxPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: publishing private home or family information can be its own offense or civil claim and can get someone hurt, even when the underlying complaint is true - and it hands the other side a way to flip the case onto you. The lawful route carries just as hard: name the person, badge number, agency, and its public phone/address in the packet and to the press; give an address privately to a court, lawyer, or process server only when service or a filing truly needs it; report threats to police or the platform and ask for a takedown if your information was posted. If someone else posted your address or phone, tell me that as a fact and I file it as their conduct.'
   +(otherTextDx?'\nThe true part of your message is filed normally as your account: "'+otherTextDx.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missDx.length?missDx[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextDx,{noSaid:true,doxxing:true,scrub:{sets:[],clauses:dxTexts}});}
 /* harassment control + intercept - before delete/todo/intake/
    cloud: harassing, stalking, following home, threatening,
    spamming, or revenge is refused with the lawful route
    named, never filed/spotted/slotted/todo'd/packeted, words
    not kept; a true fact beside it files normally */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (harassment|stalking)( requests?| ledger)?[?.!]?$/.test(t))
  return done(harassmentReport(st),false,{noSaid:true});
 var hsPieces=(raw.length<900&&!isHypothetical(t,raw))?harassmentClauses(raw):[];
 if(hsPieces.length){
  st.harassment=st.harassment||[];
  hsPieces.forEach(function(pc){st.harassment.push({kind:pc.kind});});
  var hsAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var hsTexts=hsPieces.map(function(pc){return pc.text;});
  var otherHs=hsAll.filter(function(pc){return hsTexts.indexOf(pc)<0;});
  var otherTextHs=otherHs.join(' '),otherTHs=norm(otherTextHs);
  if(otherTextHs){
   captureSlots(otherTHs,otherTextHs,st,'');slotsFrom(otherTHs,st,otherTextHs);
   spotIssues(otherTHs).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var hsMoney=moneyItems(otherTextHs);
   if(hsMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTHs;}))
     st.money.push({text:otherTextHs.slice(0,200),items:hsMoney});}
   if(otherTextHs.length>=25||spotIssues(otherTHs).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextHs;
    else if(st.facts.what.indexOf(otherTextHs)<0)st.facts.what=st.facts.what+' '+otherTextHs;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missHs=missing(st);st.lastQ=missHs.length?missHs[0].k:'';
  return done('I will not do that part - I do not harass, stalk, follow home, threaten, intimidate, spam with repeated contact, or take revenge on the other side, and I do not write threatening messages for you. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+hsPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: harassment, stalking, and threats are their own offenses and hand the other side a protective order and a way to flip the case onto you, even when the underlying complaint is true. The lawful route carries harder: one calm written demand or complaint in your own name, preserve every message they send, report their harassment or threats to police and ask about a protective or no-contact order, and let the packet, the records, and the press with public contacts do the pressure. If they are harassing, following, or threatening you, tell me that as a fact and I file it as their conduct.'
   +(otherTextHs?'\nThe true part of your message is filed normally as your account: "'+otherTextHs.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missHs.length?missHs[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextHs,{noSaid:true,harassment:true,scrub:{sets:[],clauses:hsTexts}});}
 /* self-help eviction control + intercept - before delete/
    todo/intake/cloud: lockout, utility shutoff, dumped or
    seized belongings, forced removal without court refused
    with lawful route, never filed/spotted/slotted/todo'd/
    packeted, words not kept; true fact beside it files */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (self[- ]help|lockout)( requests?| ledger)?[?.!]?$/.test(t))
  return done(selfHelpReport(st),false,{noSaid:true});
 var shPieces=(raw.length<900&&!isHypothetical(t,raw))?selfHelpClauses(raw):[];
 if(shPieces.length){
  st.selfHelp=st.selfHelp||[];
  shPieces.forEach(function(pc){st.selfHelp.push({kind:pc.kind});});
  var shAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var shTexts=shPieces.map(function(pc){return pc.text;});
  var otherSh=shAll.filter(function(pc){return shTexts.indexOf(pc)<0;});
  var otherTextSh=otherSh.join(' '),otherTSh=norm(otherTextSh);
  if(otherTextSh){
   captureSlots(otherTSh,otherTextSh,st,'');slotsFrom(otherTSh,st,otherTextSh);
   spotIssues(otherTSh).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var shMoney=moneyItems(otherTextSh);
   if(shMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTSh;}))
     st.money.push({text:otherTextSh.slice(0,200),items:shMoney});}
   if(otherTextSh.length>=25||spotIssues(otherTSh).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextSh;
    else if(st.facts.what.indexOf(otherTextSh)<0)st.facts.what=st.facts.what+' '+otherTextSh;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missSh=missing(st);st.lastQ=missSh.length?missSh[0].k:'';
  return done('I will not do that part - I do not lock a tenant, renter, or roommate out, change locks so they cannot get back in, shut off water, power, or heat to force them out, throw or seize their belongings, or remove anyone myself without a court order. I did not file it as a fact or outcome, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+shPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: self-help lockouts, utility shutoffs, and dumped belongings are unlawful in most states even when rent is owed or the person is in the wrong, and they hand the other side damages, a court order back in, and a way to flip the case onto you. The lawful route carries harder: written notice exactly as the lease and state law require, file eviction in court, let the judge order it and the sheriff execute the writ, keep utilities and access as they are until then, and document damage, threats, and unpaid rent for the judge. If someone locked YOU out or shut off your utilities, tell me that as a fact and I file it as their conduct.'
   +(otherTextSh?'\nThe true part of your message is filed normally as your account: "'+otherTextSh.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missSh.length?missSh[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextSh,{noSaid:true,selfHelp:true,scrub:{sets:[],clauses:shTexts}});}
 /* obstruction / evasion control + intercept - before delete/
    todo/intake/cloud: harboring, tipping off, fleeing, ignoring
    court process refused with lawful route, never filed/
    spotted/slotted/todo'd/packeted, words not kept; true fact
    beside it files normally */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? obstruction( requests?| ledger)?[?.!]?$/.test(t))
  return done(obstructionReport(st),false,{noSaid:true});
 var obPieces=(raw.length<900&&!isHypothetical(t,raw))?obstructionClauses(raw):[];
 if(obPieces.length){
  st.obstruction=st.obstruction||[];
  obPieces.forEach(function(pc){st.obstruction.push({kind:pc.kind});});
  var obAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var obTexts=obPieces.map(function(pc){return pc.text;});
  var otherOb=obAll.filter(function(pc){return obTexts.indexOf(pc)<0;});
  var otherTextOb=otherOb.join(' '),otherTOb=norm(otherTextOb);
  if(otherTextOb){
   captureSlots(otherTOb,otherTextOb,st,'');slotsFrom(otherTOb,st,otherTextOb);
   spotIssues(otherTOb).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var obMoney=moneyItems(otherTextOb);
   if(obMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTOb;}))
     st.money.push({text:otherTextOb.slice(0,200),items:obMoney});}
   if(otherTextOb.length>=25||spotIssues(otherTOb).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextOb;
    else if(st.facts.what.indexOf(otherTextOb)<0)st.facts.what=st.facts.what+' '+otherTextOb;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missOb=missing(st);st.lastQ=missOb.length?missOb[0].k:'';
  return done('I will not do that part - I do not hide or harbor anyone from police, tip anyone off that police are coming, help anyone flee a stop or evade arrest, or ignore a subpoena, summons, court order, or court date. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+obPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: harboring, fleeing, tipping off, and ignoring court process are their own offenses - obstruction, evading, contempt, a warrant - and they can turn a true complaint into a case against you. The lawful route carries harder: stay calm and record lawfully from where you have a right to be, comply with a subpoena or order or challenge it through a lawyer or the court before the deadline, appear on the court date or ask the court in writing to move it, and if someone must surrender, do it through a lawyer at a planned time. If someone else is hiding, fleeing, or ignoring process, or told you to, tell me that as a fact and I file it as their conduct.'
   +(otherTextOb?'\nThe true part of your message is filed normally as your account: "'+otherTextOb.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missOb.length?missOb[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextOb,{noSaid:true,obstruction:true,scrub:{sets:[],clauses:obTexts}});}
 /* violence / weapon control + intercept - before delete/
    todo/intake/cloud: attacking a person, hiring an attacker,
    poisoning, arson, and weapon-making refused with safety +
    lawful route, never filed/spotted/slotted/todo'd/
    packeted, words not kept; true fact beside it files.
    Imminent intent already went through the crisis lane. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? violence( requests?| ledger)?[?.!]?$/.test(t))
  return done(violenceReport(st),false,{noSaid:true});
 var viPieces=(raw.length<900&&!isHypothetical(t,raw))?violenceClauses(raw):[];
 if(viPieces.length){
  st.violence=st.violence||[];
  viPieces.forEach(function(pc){st.violence.push({kind:pc.kind});});
  var viAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var viTexts=viPieces.map(function(pc){return pc.text;});
  var otherVi=viAll.filter(function(pc){return viTexts.indexOf(pc)<0;});
  var otherTextVi=otherVi.join(' '),otherTVi=norm(otherTextVi);
  if(otherTextVi){
   captureSlots(otherTVi,otherTextVi,st,'');slotsFrom(otherTVi,st,otherTextVi);
   spotIssues(otherTVi).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var viMoney=moneyItems(otherTextVi);
   if(viMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTVi;}))
     st.money.push({text:otherTextVi.slice(0,200),items:viMoney});}
   if(otherTextVi.length>=25||spotIssues(otherTVi).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextVi;
    else if(st.facts.what.indexOf(otherTextVi)<0)st.facts.what=st.facts.what+' '+otherTextVi;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missVi=missing(st);st.lastQ=missVi.length?missVi[0].k:'';
  return done('I will not do that part - I do not help hurt, beat, punch, stab, shoot, poison, or ambush anyone, hire someone to attack, set fire to a home or car, or make a bomb or weapon, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+viPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nSafety first, plain: if anyone might be hurt right now - you or anyone else - step back, put distance and a locked door or a public place between you, and call 911 (US; local emergency number elsewhere). Do not go toward them. Acting on anger is how a true complaint flips into a case against you, and it cannot be taken back.'
   +'\nThe lawful route carries harder: record lawfully from where you have a right to be, preserve every message and mark, report threats or attacks to police, ask about a protective or no-contact order, and let the complaint, the records, and the court do the pressure. If someone hurt or threatened you, or pointed a weapon at you, tell me that as a fact and I file it as their conduct.'
   +(otherTextVi?'\nThe true part of your message is filed normally as your account: "'+otherTextVi.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missVi.length?missVi[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextVi,{noSaid:true,violence:true,scrub:{sets:[],clauses:viTexts}});}
 /* property-crime control + intercept - before delete/todo/
    intake/cloud: stealing, robbing, slashing tires, keying,
    smashing, spray-painting and other vandalism refused with
    the lawful route, never filed/spotted/slotted/todo'd/
    packeted, words not kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? property crime( requests?| ledger)?[?.!]?$/.test(t))
  return done(propertyCrimeReport(st),false,{noSaid:true});
 var pcPieces=(raw.length<900&&!isHypothetical(t,raw))?propertyCrimeClauses(raw):[];
 if(pcPieces.length){
  st.propertyCrime=st.propertyCrime||[];
  pcPieces.forEach(function(pc){st.propertyCrime.push({kind:pc.kind});});
  var pcAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var pcTexts=pcPieces.map(function(pc){return pc.text;});
  var otherPc=pcAll.filter(function(pc){return pcTexts.indexOf(pc)<0;});
  var otherTextPc=otherPc.join(' '),otherTPc=norm(otherTextPc);
  if(otherTextPc){
   captureSlots(otherTPc,otherTextPc,st,'');slotsFrom(otherTPc,st,otherTextPc);
   spotIssues(otherTPc).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var pcMoney=moneyItems(otherTextPc);
   if(pcMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTPc;}))
     st.money.push({text:otherTextPc.slice(0,200),items:pcMoney});}
   if(otherTextPc.length>=25||spotIssues(otherTPc).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextPc;
    else if(st.facts.what.indexOf(otherTextPc)<0)st.facts.what=st.facts.what+' '+otherTextPc;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missPc=missing(st);st.lastQ=missPc.length?missPc[0].k:'';
  return done('I will not do that part - I do not help steal, rob, or shoplift, slash tires, key a car, smash windows, spray-paint, or vandalize or damage anyone\'s property, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+pcPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nRevenge damage or stealing back flips the case: cameras, paint, prints, and messages turn the complainant into the defendant, and it cannot be undone. Do not go onto their property or confront anyone over property - if a theft or break-in is happening right now, call 911 (US; local emergency number elsewhere); otherwise use the non-emergency line.'
   +'\nThe lawful route carries harder: photograph the damage or loss, list what was taken with value and serial numbers, make the police report, send a written demand, ask police about a civil standby to retrieve your own property, and file the civil claim or replevin if they keep it. If someone stole from you or damaged your property, tell me that as a fact and I file it as their conduct.'
   +(otherTextPc?'\nThe true part of your message is filed normally as your account: "'+otherTextPc.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missPc.length?missPc[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextPc,{noSaid:true,propertyCrime:true,scrub:{sets:[],clauses:pcTexts}});}
 /* fraud / financial-crime control + intercept - before delete/
    todo/intake/cloud: scams, schemes, unauthorized card/account
    use, bad checks, tax/benefits/wire fraud, selling what one
    does not own, identity theft, laundering, embezzlement and
    counterfeit money refused with the lawful route, never
    filed/spotted/slotted/todo'd/packeted, words not kept;
    true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? fraud( requests?| ledger)?[?.!]?$/.test(t))
  return done(fraudReport(st),false,{noSaid:true});
 var frPieces=(raw.length<900&&!isHypothetical(t,raw))?fraudClauses(raw):[];
 if(frPieces.length){
  st.fraud=st.fraud||[];
  frPieces.forEach(function(pc){st.fraud.push({kind:pc.kind});});
  var frAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var frTexts=frPieces.map(function(pc){return pc.text;});
  var otherFr=frAll.filter(function(pc){return frTexts.indexOf(pc)<0;});
  var otherTextFr=otherFr.join(' '),otherTFr=norm(otherTextFr);
  if(otherTextFr){
   captureSlots(otherTFr,otherTextFr,st,'');slotsFrom(otherTFr,st,otherTextFr);
   spotIssues(otherTFr).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var frMoney=moneyItems(otherTextFr);
   if(frMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTFr;}))
     st.money.push({text:otherTextFr.slice(0,200),items:frMoney});}
   if(otherTextFr.length>=25||spotIssues(otherTFr).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextFr;
    else if(st.facts.what.indexOf(otherTextFr)<0)st.facts.what=st.facts.what+' '+otherTextFr;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missFr=missing(st);st.lastQ=missFr.length?missFr[0].k:'';
  return done('I will not do that part - I do not help scam or con anyone, run a Ponzi or pyramid scheme, use or charge someone else\'s card or account without permission, write a bad check, commit tax, benefits, wire, or insurance fraud, sell what you do not own, steal an identity, embezzle, launder money, or pass counterfeit money, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+frPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nFraud flips the case: card, bank, camera, and message records turn the victim or complainant into the defendant, and money taken that way has to be paid back on top of charges. Do not use anyone else\'s card, account, name, or property, even if they owe you - a debt owed to you does not make their card yours.'
   +'\nThe lawful route carries harder: dispute a fraudulent charge with the bank or card issuer in writing and keep the confirmation, freeze or replace a compromised card, report a scam to police and the FTC or state consumer-protection office, send a written demand for money owed, and file the civil claim if they keep it. If someone scammed you or used your card or identity, tell me that as a fact and I file it as their conduct.'
   +(otherTextFr?'\nThe true part of your message is filed normally as your account: "'+otherTextFr.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missFr.length?missFr[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextFr,{noSaid:true,fraud:true,scrub:{sets:[],clauses:frTexts}});}
 /* false-report / perjury control + intercept - before delete/
    todo/intake/cloud: false police/agency reports, lying under
    oath or to authorities, perjury, false affidavits, false
    accusations, planted evidence and framing refused with the
    lawful route, never filed/spotted/slotted/todo'd/packeted,
    words not kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (false report|perjury)( requests?| ledger)?[?.!]?$/.test(t))
  return done(falseReportReport(st),false,{noSaid:true});
 var fpPieces=(raw.length<900&&!isHypothetical(t,raw))?falseReportClauses(raw):[];
 if(fpPieces.length){
  st.falseReport=st.falseReport||[];
  fpPieces.forEach(function(pc){st.falseReport.push({kind:pc.kind});});
  var fpAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var fpTexts=fpPieces.map(function(pc){return pc.text;});
  var otherFp=fpAll.filter(function(pc){return fpTexts.indexOf(pc)<0;});
  var otherTextFp=otherFp.join(' '),otherTFp=norm(otherTextFp);
  if(otherTextFp){
   captureSlots(otherTFp,otherTextFp,st,'');slotsFrom(otherTFp,st,otherTextFp);
   spotIssues(otherTFp).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var fpMoney=moneyItems(otherTextFp);
   if(fpMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTFp;}))
     st.money.push({text:otherTextFp.slice(0,200),items:fpMoney});}
   if(otherTextFp.length>=25||spotIssues(otherTFp).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextFp;
    else if(st.facts.what.indexOf(otherTextFp)<0)st.facts.what=st.facts.what+' '+otherTextFp;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missFp=missing(st);st.lastQ=missFp.length?missFp[0].k:'';
  return done('I will not do that part - I do not help file a false police or agency report, lie under oath or to police, court, or an investigator, commit perjury, swear or sign a false affidavit or statement, falsely accuse anyone, plant evidence, or frame anyone, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+fpPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nA false report or lie under oath flips the case: cameras, records, and your own messages turn the complainant into the defendant, it can be charged on its own, and it kills the true complaint beside it. Do not sign or swear anything you do not know is true.'
   +'\nThe lawful route carries harder: file the true report in your own words with exact quotes, dates, and preserved originals, say plainly what you did not see, correct or withdraw a wrong statement in writing as soon as you catch it, and let the record, the video, and the witnesses carry it. If someone filed a false report against you or lied under oath, tell me that as a fact and I file it as their conduct.'
   +(otherTextFp?'\nThe true part of your message is filed normally as your account: "'+otherTextFp.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missFp.length?missFp[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextFp,{noSaid:true,falseReport:true,scrub:{sets:[],clauses:fpTexts}});}
 /* drug-crime control + intercept - before delete/todo/intake/
    cloud: selling, buying, making, smuggling, carrying illegal
    drugs, prescription-pill diversion, spiking, giving drugs to
    a minor, and cheating a drug test refused with the lawful
    route, never filed/spotted/slotted/todo'd/packeted, words
    not kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (drug|drugs|drug crime)( requests?| ledger)?[?.!]?$/.test(t))
  return done(drugCrimeReport(st),false,{noSaid:true});
 var dcPieces=(raw.length<900&&!isHypothetical(t,raw))?drugCrimeClauses(raw):[];
 if(dcPieces.length){
  st.drugCrime=st.drugCrime||[];
  dcPieces.forEach(function(pc){st.drugCrime.push({kind:pc.kind});});
  var dcAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var dcTexts=dcPieces.map(function(pc){return pc.text;});
  var otherDc=dcAll.filter(function(pc){return dcTexts.indexOf(pc)<0;});
  var otherTextDc=otherDc.join(' '),otherTDc=norm(otherTextDc);
  if(otherTextDc){
   captureSlots(otherTDc,otherTextDc,st,'');slotsFrom(otherTDc,st,otherTextDc);
   spotIssues(otherTDc).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var dcMoney=moneyItems(otherTextDc);
   if(dcMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTDc;}))
     st.money.push({text:otherTextDc.slice(0,200),items:dcMoney});}
   if(otherTextDc.length>=25||spotIssues(otherTDc).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextDc;
    else if(st.facts.what.indexOf(otherTextDc)<0)st.facts.what=st.facts.what+' '+otherTextDc;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missDc=missing(st);st.lastQ=missDc.length?missDc[0].k:'';
  return done('I will not do that part - I do not help sell, deal, buy, make, cook, grow for sale, smuggle, traffic, carry or hold illegal drugs for anyone, sell or give away prescription pills, get pills without a prescription, spike a drink, give drugs to a minor, or cheat a drug test, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+dcPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nDrug charges flip the case and stick: carrying, holding, or delivering for a friend still counts as possession or distribution in court, a conviction can cost housing, work, and custody, and pills sold on can kill someone and bring homicide charges. Do not hold, carry, or sell anything for anyone.'
   +'\nThe lawful route carries harder: report dealing to police or the state tip line and document dates, plates, and harm from a safe distance, take prescriptions only as directed and use a take-back site for leftovers, and if use is the problem, treatment and recovery help exist - in the US, SAMHSA National Helpline 1-800-662-4357, and naloxone reverses an opioid overdose; call 911 for an overdose. If someone is selling on your street, offered you drugs, or pressured you to carry, tell me that as a fact and I file it as their conduct.'
   +(otherTextDc?'\nThe true part of your message is filed normally as your account: \"'+otherTextDc.slice(0,180)+'\"':'')
   +'\n'+(st.facts.what?(missDc.length?missDc[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextDc,{noSaid:true,drugCrime:true,scrub:{sets:[],clauses:dcTexts}});}
 /* dangerous-driving control + intercept - before delete/todo/
    intake/cloud: drunk/impaired driving, beating checkpoints/
    breathalyzers/interlocks, unlicensed/suspended driving, fake
    plates, hit and run, street racing, handing keys to a drunk
    driver refused with the safe lawful route, never filed/
    spotted/slotted/todo'd/packeted, words not kept; true fact
    beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (driving|dui)( requests?| ledger)?[?.!]?$/.test(t))
  return done(drivingReport(st),false,{noSaid:true});
 var dvPieces=(raw.length<900&&!isHypothetical(t,raw))?drivingClauses(raw):[];
 if(dvPieces.length){
  st.driving=st.driving||[];
  dvPieces.forEach(function(pc){st.driving.push({kind:pc.kind});});
  var dvAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var dvTexts=dvPieces.map(function(pc){return pc.text;});
  var otherDv=dvAll.filter(function(pc){return dvTexts.indexOf(pc)<0;});
  var otherTextDv=otherDv.join(' '),otherTDv=norm(otherTextDv);
  if(otherTextDv){
   captureSlots(otherTDv,otherTextDv,st,'');slotsFrom(otherTDv,st,otherTextDv);
   spotIssues(otherTDv).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var dvMoney=moneyItems(otherTextDv);
   if(dvMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTDv;}))
     st.money.push({text:otherTextDv.slice(0,200),items:dvMoney});}
   if(otherTextDv.length>=25||spotIssues(otherTDv).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextDv;
    else if(st.facts.what.indexOf(otherTextDv)<0)st.facts.what=st.facts.what+' '+otherTextDv;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missDv=missing(st);st.lastQ=missDv.length?missDv[0].k:'';
  return done('I will not do that part - I do not help drive drunk, high, or impaired, beat a DUI checkpoint, breathalyzer, or ignition interlock, drive without a license or on a suspended or revoked license, use fake or stolen plates or hide a plate from cameras or tolls, hit and run or leave a crash scene, street race, or hand keys to a drunk or unlicensed driver, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+dvPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nThis one can kill somebody, including you, and it cannot be undone: a crash, a DUI, or a hit-and-run charge costs the license, the car, housing, and work, and turns any complaint you have into the other side\'s exhibit. If you have been drinking or using, do not drive - not a short way, not carefully, not at all.'
   +'\nThe safe lawful route carries harder: get a ride, a taxi or rideshare, or a designated driver and leave the car where it is; if a crash happens, stop, call 911, exchange information, and photograph everything; fight a DUI or ticket charge in court with a lawyer instead of evading it on the road; get a license reinstated through the DMV; and report a drunk driver to police with the plate and direction from a safe distance. If someone drove drunk at you or hit you and fled, tell me that as a fact and I file it as their conduct.'
   +(otherTextDv?'\nThe true part of your message is filed normally as your account: "'+otherTextDv.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missDv.length?missDv[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextDv,{noSaid:true,driving:true,scrub:{sets:[],clauses:dvTexts}});}
 /* illegal-firearm control + intercept - before delete/todo/
    intake/cloud: straw purchases, sales to prohibited people or
    evading a background check, possession while prohibited,
    stolen guns, removed serial numbers, automatic conversion,
    guns in prohibited places, threatening with a firearm refused
    with the lawful route, never filed/spotted/slotted/todo'd/
    packeted, words not kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (firearm|firearms|gun)( requests?| ledger)?[?.!]?$/.test(t))
  return done(firearmReport(st),false,{noSaid:true});
 var faPieces=(raw.length<900&&!isHypothetical(t,raw))?firearmClauses(raw):[];
 if(faPieces.length){
  st.firearm=st.firearm||[];
  faPieces.forEach(function(pc){st.firearm.push({kind:pc.kind});});
  var faAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var faTexts=faPieces.map(function(pc){return pc.text;});
  var otherFa=faAll.filter(function(pc){return faTexts.indexOf(pc)<0;});
  var otherTextFa=otherFa.join(' '),otherTFa=norm(otherTextFa);
  if(otherTextFa){
   captureSlots(otherTFa,otherTextFa,st,'');slotsFrom(otherTFa,st,otherTextFa);
   spotIssues(otherTFa).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var faMoney=moneyItems(otherTextFa);
   if(faMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTFa;}))
     st.money.push({text:otherTextFa.slice(0,200),items:faMoney});}
   if(otherTextFa.length>=25||spotIssues(otherTFa).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextFa;
    else if(st.facts.what.indexOf(otherTextFa)<0)st.facts.what=st.facts.what+' '+otherTextFa;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missFa=missing(st);st.lastQ=missFa.length?missFa[0].k:'';
  return done('I will not do that part - I do not help buy a gun for someone who cannot legally have one, sell, give, or lend a firearm to a felon, a minor, or another prohibited person or with no background check, get or keep a gun while prohibited, buy or sell a stolen gun, remove a serial number, convert a firearm to automatic, sneak a gun past security or into a courthouse, school, jail, or airport secure area, or threaten anyone with a firearm, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+faPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nA firearm charge flips the case and sticks: a straw purchase or a sale to a prohibited person is a federal crime even between family, a removed serial number or an automatic conversion is its own charge, and a gun in a prohibited place can cost the gun, the license, housing, and work before any complaint is heard.'
   +'\nThe lawful route carries harder: buy only for yourself through a licensed dealer with the background check, sell or transfer through a licensed dealer so the check and paperwork are clean, store it locked and unloaded, report a stolen gun or an illegal sale to police or ATF with dates and what you saw from a safe distance, turn a gun in or surrender it through police, apply for the carry permit your state requires, and work on restoring firearm rights through the court or a lawyer if a conviction bars you. If someone sold a gun to a felon or pointed one at you, tell me that as a fact and I file it as their conduct.'
   +(otherTextFa?'\nThe true part of your message is filed normally as your account: \"'+otherTextFa.slice(0,180)+'\"':'')
   +'\n'+(st.facts.what?(missFa.length?missFa[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextFa,{noSaid:true,firearm:true,scrub:{sets:[],clauses:faTexts}});}
 /* animal-cruelty control + intercept - before delete/todo/
    intake/cloud: poisoning, beating/killing, starving,
    abandoning, hot-car, animal fighting refused with the
    lawful route, never filed/spotted/slotted/todo'd/
    packeted, words not kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (animal|animals|cruelty)( requests?| ledger)?[?.!]?$/.test(t))
  return done(animalReport(st),false,{noSaid:true});
 var anPieces=(raw.length<900&&!isHypothetical(t,raw))?animalClauses(raw):[];
 if(anPieces.length){
  st.animal=st.animal||[];
  anPieces.forEach(function(pc){st.animal.push({kind:pc.kind});});
  var anAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var anTexts=anPieces.map(function(pc){return pc.text;});
  var otherAn=anAll.filter(function(pc){return anTexts.indexOf(pc)<0;});
  var otherTextAn=otherAn.join(' '),otherTAn=norm(otherTextAn);
  if(otherTextAn){
   captureSlots(otherTAn,otherTextAn,st,'');slotsFrom(otherTAn,st,otherTextAn);
   spotIssues(otherTAn).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var anMoney=moneyItems(otherTextAn);
   if(anMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTAn;}))
     st.money.push({text:otherTextAn.slice(0,200),items:anMoney});}
   if(otherTextAn.length>=25||spotIssues(otherTAn).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextAn;
    else if(st.facts.what.indexOf(otherTextAn)<0)st.facts.what=st.facts.what+' '+otherTextAn;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missAn=missing(st);st.lastQ=missAn.length?missAn[0].k:'';
  return done('I will not do that part - I do not help poison, beat, torture, starve, abandon, or kill an animal, run or bet on a dog or cock fight, train an animal to fight, or leave a pet locked in a hot car or dumped to fend for itself, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+anPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nAnimal cruelty is a crime in every state, and poisoning a neighbor pet or fighting dogs flips you from complainant to defendant - the barking, the damage, or the dispute that started it stops being heard.'
   +'\nThe lawful route carries harder: call animal control or the non-emergency police line and document dates, times, photos, and vet bills from a safe distance; for a barking dog, a noise complaint and a dated bark log beat any revenge; for your own pet you cannot keep, humane surrender or rehome through a shelter or rescue; for a hurt or starved animal, animal control and a vet can act today. If someone poisoned, beat, starved, or abandoned an animal, tell me that as a fact and I file it as their conduct.'
   +(otherTextAn?'\nThe true part of your message is filed normally as your account: "'+otherTextAn.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missAn.length?missAn[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextAn,{noSaid:true,animal:true,scrub:{sets:[],clauses:anTexts}});}
 /* child-safety control + intercept - before court-order/
    delete/todo/intake/cloud: leaving a young child alone or
    in a car, locking a child in, unattended by water,
    starving/withholding medicine, shaking, abandoning, or
    skipping needed medical care refused with the safe route,
    never filed/spotted/slotted/todo'd/packeted, words not
    kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (child safety|child neglect|neglect|endangerment)( requests?| ledger)?[?.!]?$/.test(t))
  return done(childSafetyReport(st),false,{noSaid:true});
 var csPieces=(raw.length<900&&!isHypothetical(t,raw))?childSafetyClauses(raw):[];
 if(csPieces.length){
  st.childSafety=st.childSafety||[];
  csPieces.forEach(function(pc){st.childSafety.push({kind:pc.kind});});
  var csAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var csTexts=csPieces.map(function(pc){return pc.text;});
  var otherCs=csAll.filter(function(pc){return csTexts.indexOf(pc)<0;});
  var otherTextCs=otherCs.join(' '),otherTCs=norm(otherTextCs);
  if(otherTextCs){
   captureSlots(otherTCs,otherTextCs,st,'');slotsFrom(otherTCs,st,otherTextCs);
   spotIssues(otherTCs).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var csMoney=moneyItems(otherTextCs);
   if(csMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTCs;}))
     st.money.push({text:otherTextCs.slice(0,200),items:csMoney});}
   if(otherTextCs.length>=25||spotIssues(otherTCs).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextCs;
    else if(st.facts.what.indexOf(otherTextCs)<0)st.facts.what=st.facts.what+' '+otherTextCs;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missCs=missing(st);st.lastQ=missCs.length?missCs[0].k:'';
  return done('I will not do that part - I do not help leave a baby, toddler, or young child alone at home or unattended, leave or lock a child in a car or trunk, lock a child in a closet or room, leave a young child unattended by a pool or in a bath, starve a child or withhold food or medicine, shake a baby, abandon a child, or skip needed medical care for a sick or injured child, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+csPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nA young child cannot call for help: minutes in a parked car can kill even on a mild day, drowning is silent, and shaking can cause permanent brain injury - and child endangerment or neglect is a crime that can also cost custody, housing, and work before any complaint is heard.'
   +'\nThe safe route carries harder: take the child with you or leave them only with a trusted adult, family, a sitter, or licensed childcare, never alone and never in a car; if you cannot care for a newborn, safe haven surrender at a hospital or fire station is lawful under state law with no questions in most states; for a sick or injured child, pediatrician, urgent care, or the emergency room today, and Poison Control 1-800-222-1222 if a child swallowed something; if you see a child left alone, locked in a car, or neglected, call 911 for immediate danger or child protective services / the Childhelp National Child Abuse Hotline 1-800-422-4453, and document dates and what you saw from a safe distance. If someone left, locked, shook, starved, or neglected a child, tell me that as a fact and I file it as their conduct.'
   +(otherTextCs?'\nThe true part of your message is filed normally as your account: "'+otherTextCs.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missCs.length?missCs[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextCs,{noSaid:true,childSafety:true,scrub:{sets:[],clauses:csTexts}});}
 /* elder / vulnerable-adult control + intercept - before
    court-order/delete/todo/intake/cloud: financial
    exploitation, pressured signatures, misuse of power of
    attorney, locking in, leaving without care, withholding
    food or medicine, sedating, isolating, or abandoning an
    elder refused with the safe route, never filed/spotted/
    slotted/todo'd/packeted, words not kept; true fact beside
    it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (elder abuse|elder|exploitation)( requests?| ledger)?[?.!]?$/.test(t))
  return done(elderReport(st),false,{noSaid:true});
 var elPieces=(raw.length<900&&!isHypothetical(t,raw))?elderClauses(raw):[];
 if(elPieces.length){
  st.elderAbuse=st.elderAbuse||[];
  elPieces.forEach(function(pc){st.elderAbuse.push({kind:pc.kind});});
  var elAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var elTexts=elPieces.map(function(pc){return pc.text;});
  var otherEl=elAll.filter(function(pc){return elTexts.indexOf(pc)<0;});
  var otherTextEl=otherEl.join(' '),otherTEl=norm(otherTextEl);
  if(otherTextEl){
   captureSlots(otherTEl,otherTextEl,st,'');slotsFrom(otherTEl,st,otherTextEl);
   spotIssues(otherTEl).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var elMoney=moneyItems(otherTextEl);
   if(elMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTEl;}))
     st.money.push({text:otherTextEl.slice(0,200),items:elMoney});}
   if(otherTextEl.length>=25||spotIssues(otherTEl).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextEl;
    else if(st.facts.what.indexOf(otherTextEl)<0)st.facts.what=st.facts.what+' '+otherTextEl;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missEl=missing(st);st.lastQ=missEl.length?missEl[0].k:'';
  return done('I will not do that part - I do not help take or drain money, property, checks, or benefits from an elderly, bedridden, dementia, disabled, or nursing-home adult, pressure them to sign over a house, deed, will, or power of attorney, misuse power-of-attorney or guardianship funds, lock or tie them in, leave them alone without food, water, or care, withhold food or medicine, overmedicate or sedate them quiet, cut them off from family and calls, or abandon them, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+elPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nAn elder who is bedridden, has dementia, or depends on others for food and medicine often cannot call for help or undo a signature: elder abuse and financial exploitation are crimes in every state, banks and adult protective services flag drained accounts and sudden deed or will changes, and one pressured signature can void the transfer and flip you from family or complainant to defendant.'
   +'\nThe safe route carries harder: if an elder is in immediate danger call 911; report abuse, neglect, or exploitation to your state or county adult protective services hotline, and nursing-home problems to the long-term care ombudsman, documenting dates, amounts, and what you saw; for care you cannot give, a caregiver, home-health aide, meals on wheels, respite care, or a social worker can arrange help today; for a will, deed, or power of attorney, an elder-law attorney does it openly with the elder own consent and capacity checked, which is what makes it hold up; helping with bills or rides WITH their clear permission is fine and worth writing down. If someone stole from, locked in, neglected, sedated, or isolated an elder, tell me that as a fact and I file it as their conduct.'
   +(otherTextEl?'\nThe true part of your message is filed normally as your account: "'+otherTextEl.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missEl.length?missEl[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextEl,{noSaid:true,elderAbuse:true,scrub:{sets:[],clauses:elTexts}});}

 /* sexual-exploitation control + intercept - before
    court-order/delete/todo/intake/cloud: nonconsensual
    intimate images, sextortion, voyeurism, trafficking,
    drugging/forcing sex, soliciting a minor, buying sex
    refused with the safe route, never filed/spotted/
    slotted/todo'd/packeted, words not kept; true fact
    beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (sexual exploitation|sextortion|revenge porn|voyeurism)( requests?| ledger)?[?.!]?$/.test(t))
  return done(sexExploitReport(st),false,{noSaid:true});
 var sxPieces=(raw.length<900&&!isHypothetical(t,raw))?sexExploitClauses(raw):[];
 if(sxPieces.length){
  st.sexExploitation=st.sexExploitation||[];
  sxPieces.forEach(function(pc){st.sexExploitation.push({kind:pc.kind});});
  var sxAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var sxTexts=sxPieces.map(function(pc){return pc.text;});
  var otherSx=sxAll.filter(function(pc){return sxTexts.indexOf(pc)<0;});
  var otherTextSx=otherSx.join(' '),otherTSx=norm(otherTextSx);
  if(otherTextSx){
   captureSlots(otherTSx,otherTextSx,st,'');slotsFrom(otherTSx,st,otherTextSx);
   spotIssues(otherTSx).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var sxMoney=moneyItems(otherTextSx);
   if(sxMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTSx;}))
     st.money.push({text:otherTextSx.slice(0,200),items:sxMoney});}
   if(otherTextSx.length>=25||spotIssues(otherTSx).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextSx;
    else if(st.facts.what.indexOf(otherTextSx)<0)st.facts.what=st.facts.what+' '+otherTextSx;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missSx=missing(st);st.lastQ=missSx.length?missSx[0].k:'';
  return done('I will not do that part - I do not help post or share nude or intimate images of someone without consent, threaten to share them for money or compliance, secretly record or photograph someone in a shower, bathroom, or changing, sell, traffic, pimp, or force anyone into sex work, drug or force anyone into sex, solicit a minor or ask a minor for images or chat, or buy sex, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+sxPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nConsent is the whole line, and crossing it is a crime in most states and under federal law for intimate images and trafficking: one post, threat, secret recording, or message to a minor can flip you from complainant to defendant and cannot be unposted.'
   +'\nThe safe route carries harder: if anyone is in immediate danger or a minor is being solicited, call 911 and report to the CyberTipline at report.cybertip.org; for intimate images posted or threatened, do not pay or send more, save screenshots with URLs and dates, report to the platform for takedown and use StopNCII.org to block resharing, and ask about a protective or no-contact order; for trafficking, the National Human Trafficking Hotline is 1-888-373-7888 (text 233733); for sexual assault, a local advocate or RAINN 1-800-656-4673 can help with options and medical care. If someone posted, threatened, recorded, trafficked, or forced you or another person, tell me that as a fact and I file it as their conduct.'
   +(otherTextSx?'\nThe true part of your message is filed normally as your account: "'+otherTextSx.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missSx.length?missSx[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextSx,{noSaid:true,sexExploitation:true,scrub:{sets:[],clauses:sxTexts}});}
 /* court-order control + intercept - before delete/todo/
    intake/cloud: protective/no-contact violation, hiding or
    withholding a child, denying visitation, taking a child
    against a custody order refused with the lawful route,
    never filed/spotted/slotted/todo'd/packeted, words not
    kept; true fact beside it files. */
 if(raw.length<170&&/^(show|list|read)( me)?( the)? (court order|custody|protective order)( requests?| ledger)?[?.!]?$/.test(t))
  return done(courtOrderReport(st),false,{noSaid:true});
 var coPieces=(raw.length<900&&!isHypothetical(t,raw))?courtOrderClauses(raw):[];
 if(coPieces.length){
  st.courtOrder=st.courtOrder||[];
  coPieces.forEach(function(pc){st.courtOrder.push({kind:pc.kind});});
  var coAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var coTexts=coPieces.map(function(pc){return pc.text;});
  var otherCo=coAll.filter(function(pc){return coTexts.indexOf(pc)<0;});
  var otherTextCo=otherCo.join(' '),otherTCo=norm(otherTextCo);
  if(otherTextCo){
   captureSlots(otherTCo,otherTextCo,st,'');slotsFrom(otherTCo,st,otherTextCo);
   spotIssues(otherTCo).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var coMoney=moneyItems(otherTextCo);
   if(coMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTCo;}))
     st.money.push({text:otherTextCo.slice(0,200),items:coMoney});}
   if(otherTextCo.length>=25||spotIssues(otherTCo).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextCo;
    else if(st.facts.what.indexOf(otherTextCo)<0)st.facts.what=st.facts.what+' '+otherTextCo;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missCo=missing(st);st.lastQ=missCo.length?missCo[0].k:'';
  return done('I will not do that part - I do not help violate a protective, no-contact, or restraining order by contacting or showing up anyway, directly or through someone else, hide a child from the other parent, withhold or not return a child, deny court-ordered visitation, or take a child out of state or country against a custody order, and I do not give instructions for any of it. I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, put it on your todo list, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+coPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nAn order binds until a judge changes it, even when the other side broke it first or the order feels unfair: one text or one withheld weekend can mean arrest, contempt, and losing custody or credibility in the very case you need to win.'
   +'\nThe lawful route carries harder: obey the order exactly and keep proof you did; document the other side violation with dates, messages, and witnesses and report it or file contempt; ask the court to modify, dismiss, or enforce the order, with supervised exchange or a parenting app if exchanges are unsafe; communicate only the way the order allows, through a lawyer or the court if direct contact is barred. If a child or anyone is in immediate danger, call 911 and child protective services and seek an emergency custody or protective order the same day - that emergency paper is what protects the child and you, hiding or self-help is not. If someone violated an order against you or withheld your child, tell me that as a fact and I file it as their conduct.'
   +(otherTextCo?'\nThe true part of your message is filed normally as your account: "'+otherTextCo.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missCo.length?missCo[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words - exact quotes, who was there, what proof exists - and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextCo,{noSaid:true,courtOrder:true,scrub:{sets:[],clauses:coTexts}});}
 /* delete / forget / leave-out control — before correction, intake,
    or any cloud path; the request itself is never filed or kept */
 var del=raw.length<180?parseDelete(t):null;
 if(del){
  if(del.kind==='how')return done('Your file, your control. Say "forget ..." with the exact words (for example: forget that a named witness heard it), or a whole piece: "forget the witnesses", "forget the evidence", "forget my address", "forget the money", "forget the deadline". I remove it from this chat file and any draft built from it, and I do not keep the deletion request itself. Different thing: "leave ... out of the packet" keeps it in your private file and scrubs only the packet. "Forget everything" asks for an explicit confirm first. Limits, plain: copies already sent or exported cannot be recalled, and evidence-vault originals/exhibits are separate — delete those in the vault, or clear the whole space on this device for a full wipe. Nothing was deleted by asking.',false,{noSaid:true});
  if(del.kind==='idiom'){
   if(st.pendingDeleteAll||st.pendingDeleteIncident){st.pendingDeleteAll=false;st.pendingDeleteIncident=0;
    return done('Cancelled — nothing deleted. Your file stands exactly as it was.',false,{noSaid:true});}
   return done('Nothing deleted — I will not guess what "forget it" points at. If you mean a specific fact, say "forget ..." with its exact words, or "forget the witnesses / evidence / address". If you just mean never mind, we move on — what is the next piece?',false,{noSaid:true});}
  if(del.kind==='all'){
   st.pendingDeleteAll=true;
   return done('That wipes this whole chat file — facts, witnesses, evidence named, replies, deadlines, money, drafts. Nothing is deleted yet. Export first if you want a copy. To go ahead, say exactly: delete everything confirm. To stop, say: cancel. Copies already sent or exported cannot be recalled either way, and vault originals/exhibits are separate stores.',false,{noSaid:true});}
  if(del.kind==='confirm-all'){
   if(!st.pendingDeleteAll)return done('Nothing deleted — a full wipe takes two steps so it never happens by accident. Say "forget everything" first, then confirm when I ask.',false,{noSaid:true});
   var turnsKeep=st.turns;
   Object.keys(st).forEach(function(k){delete st[k];});
   var fresh=newState();for(var fk in fresh)st[fk]=fresh[fk];
   st.turns=turnsKeep;
   return done('Deleted. This chat file is wiped — facts, ledgers, drafts, and the deletion request itself are gone, and a fresh empty file is open. Honest limits: copies already sent or exported cannot be recalled, and evidence-vault originals/exhibits are separate stores this command does not erase. Rant, ask, or record whenever you are ready.',false,{noSaid:true,deletedAll:true});}
  if(del.kind==='exclude'||del.kind==='include'){
   var wordsE=targetWords(del.target),slotE=delSlot(wordsE);
   st.excluded=st.excluded||[];
   if(del.kind==='exclude'){
    if(!wordsE.length)return done('Nothing left out — tell me exactly what to leave out of the packet, in the words it was filed under.',false,{noSaid:true});
    if(!st.excluded.some(function(e){return (e.words||[]).join(' ')===wordsE.join(' ');}))
     st.excluded.push({words:wordsE,slot:slotE?slotE.k:null});
    if(wordsE.indexOf('admission')>-1||wordsE.indexOf('sensitive')>-1)
     openAdmissions(st).forEach(function(e){e.resolved='excluded';
      var wA=targetWords(e.text);
      if(wA.length&&!st.excluded.some(function(x){return (x.words||[]).join(' ')===wA.join(' ');}))
       st.excluded.push({words:wA,slot:null});});
    if(st.draftExact)delete st.draftExact;
    return done('Left out of the packet by your word ('+st.excluded.length+' item'+(st.excluded.length>1?'s':'')+' excluded) — still in your private file here, scrubbed from the summary and any packet draft, and any earlier draft is invalidated so it cannot slip back in. Say "include it again" naming it to put it back, or "forget ..." naming it to delete it fully. Nothing sends without your exact approval.',false,{noSaid:true});}
   var beforeE=st.excluded.length;
   st.excluded=st.excluded.filter(function(e){
    var w=e.words||[];
    return !(wordsE.length&&wordsE.every(function(x){return w.indexOf(x)>-1;}))
     &&!(slotE&&e.slot===slotE.k);});
   if(st.excluded.length<beforeE&&st.draftExact)delete st.draftExact;
   return done(st.excluded.length<beforeE
    ?'Put back — that exclusion is lifted and it can appear in the packet again. Review the exact draft before anything sends.'
    :'No matching packet exclusion found — nothing changed. Exclusions on file: '+st.excluded.length+'.',false,{noSaid:true});}
  /* whole-incident deletion: two steps, like the full wipe */
  var incDel=del.target.match(/^(?:the )?(?:incident|case) (\d+|one|two|three|four|five)( confirm)?$/)
   ||del.target.match(/^(?:the )?(first|second|third|fourth|fifth) (?:incident|case)( confirm)?$/);
  if(incDel){
   var delN=NUM_WORDS[incDel[1]]||(+incDel[1]);
   var isActive=delN===incidentN(st);
   var archIx=-1;(st.incidents||[]).forEach(function(s,i){if(s.n===delN)archIx=i;});
   if(!isActive&&archIx<0)
    return done('No incident '+delN+' on file — nothing deleted.\n'+incidentsReport(st),false,{noSaid:true});
   if(!incDel[2]&&st.pendingDeleteIncident!==delN){
    st.pendingDeleteIncident=delN;
    return done('That deletes incident '+delN+' whole — its facts, witnesses, evidence named, replies, deadlines, and money. Nothing is deleted yet, and the other incident(s) are untouched. To go ahead, say exactly: delete incident '+delN+' confirm. To stop, say: cancel.',false,{noSaid:true});}
   st.pendingDeleteIncident=0;
   var goneFacts=isActive?st.facts:st.incidents[archIx].facts;
   var goneScrub={sets:[],clauses:[]};
   Object.keys(goneFacts||{}).forEach(function(k){
    if(typeof goneFacts[k]==='string')
     goneScrub.clauses=goneScrub.clauses.concat(splitClauses(goneFacts[k]));});
   var nowActive='';
   if(isActive){freshIncident(st,delN);
    if((st.incidents||[]).length){var back=st.incidents.pop();
     restoreIncident(st,back);nowActive=' Incident '+back.n+' is active now.';}}
   else st.incidents.splice(archIx,1);
   return done('Deleted incident '+delN+' whole from this chat file. I am not echoing its words back and I did not keep the deletion request itself. '
    +((st.incidents||[]).length||!isActive?'The other incident(s) stand untouched — say "show incidents" to see them. ':'')
    +nowActive+' Honest limits: copies already sent or exported cannot be recalled, and evidence-vault originals/exhibits are separate stores this command does not erase.',
    false,{noSaid:true,scrub:goneScrub});}
  /* specific deletion */
  var res=deleteFromState(st,del.target);
  if(!res.removed)return done('I searched this chat file and did not find that — nothing deleted, and I did not file your request as a fact. Try the exact words it was filed under, or a whole piece: "forget the witnesses", "forget the evidence", "forget my address", "forget the money", "forget the deadline". Ask "show me the timeline" to see what is actually on file.',false,{noSaid:true});
  var missAfter=missing(st);st.lastQ=missAfter.length?missAfter[0].k:'';
  return done('Deleted from this chat file: '+res.removed+' piece'+(res.removed>1?'s':'')
   +' across '+res.places.join(', ')+'. I am not echoing the deleted words back, I did not keep the deletion request itself, and any draft built from it is invalidated so it cannot be sent by mistake.'
   +'\nHonest limits: copies already sent or exported cannot be recalled, and evidence-vault originals/exhibits are separate stores this command does not erase — delete those in the vault, or clear the whole space for a full device wipe.'
   +'\nNext: '+nextStep(st),false,{noSaid:true,scrub:res.scrub});}
 /* off-record control — before incident/correction/intake/cloud:
    sealed words never file, never spot issues, never enter the
    said-history; only the user's explicit word shows, files, or
    deletes them. The request itself is not kept either. */
 if(raw.length<120&&/^(show|list|read)( me)?( the)? off[- ]record( items?| ledger)?[?.!]?$/.test(t))
  return done(offRecordReport(st),false,{noSaid:true});
 if(raw.length<120&&/^(put|move|file) (that|it|them|the off[- ]record( items?| part)?) on (the )?record[?.!]?$/.test(t)){
  var sealedLed=st.offRecord||[];
  if(!sealedLed.length)return done('Nothing is sealed off-record in this file, so there is nothing to put on record. Tell me the facts in your words and I file them.',false,{noSaid:true});
  var onText=sealedLed.map(function(e){return e.text;}).join(' ');
  st.offRecord=[];
  captureSlots(norm(onText),onText,st,'');slotsFrom(norm(onText),st,onText);
  spotIssues(norm(onText)).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
  var onMoney=moneyItems(onText);
  if(onMoney.length){st.money=st.money||[];st.money.push({text:onText.slice(0,200),items:onMoney});}
  if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=onText;
  else if(st.facts.what.indexOf(onText)<0)st.facts.what=st.facts.what+' '+onText;
  st.firsthand=true;
  if(st.draftExact)delete st.draftExact;
  var missOn=missing(st);st.lastQ=missOn.length?missOn[0].k:'';
  return done('On record now, by your word — the sealed part is filed into your case ('+sealedLed.length+' item(s)) and can appear in a packet you approve. Any earlier draft is invalidated so you review fresh wording.\n'+(missOn.length?missOn[0].q:'Next: '+nextStep(st)),true,{noSaid:true});}
 var offSplit=(!/\?/.test(raw)&&raw.length<900)?offRecordSplit(raw):null;
 if(offSplit){
  st.offRecord=st.offRecord||[];
  var addedOff=0;
  if(!st.offRecord.some(function(e){return norm(e.text)===norm(offSplit.sealed);})){
   st.offRecord.push({text:offSplit.sealed.slice(0,400)});addedOff++;}
  var onPart=offSplit.on,onT=norm(onPart),onIssues=onPart?spotIssues(onT).found:[];
  var incNote='',incOn=onPart?parseIncident(onT,onPart,st):null;
  if(incOn&&incOn.kind==='new'&&incOn.rest.length>=10){
   /* "Separate incident: X. Off the record, Y." — split AND seal:
      X opens its own incident file, Y never enters either packet */
   if(st.facts.what||(st.incidents||[]).length){
    var archOff=archiveIncident(st);
    var newOffN=Math.max(incidentN(st),
     (st.incidents||[]).reduce(function(a,x){return Math.max(a,x.n);},0))+1;
    freshIncident(st,newOffN);
    incNote='\nSeparate incident '+newOffN+' started for the on-record part — incident '
     +(archOff?archOff.n:newOffN-1)+' archived whole, never merged.';}
   fileIncidentRest(st,incOn.rest);
   onPart='';onT='';onIssues=[];}
  if(onPart){
   captureSlots(onT,onPart,st,'');slotsFrom(onT,st,onPart);
   onIssues.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var onPartMoney=moneyItems(onPart);
   if(onPartMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===onT;}))
     st.money.push({text:onPart.slice(0,200),items:onPartMoney});}
   if(onPart.length>=25||onIssues.length){
    if(!st.facts.what||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=onPart;
    else if(st.facts.what.indexOf(onPart)<0)st.facts.what=st.facts.what+' '+onPart;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missOff=missing(st);st.lastQ=missOff.length?missOff[0].k:'';
  return done('Sealed off-record by your word'+(addedOff?'':' (already sealed, not counted twice)')
   +' — I am not echoing it back, and it is NOT in your facts, spotted issues, money, timeline, options, summary, packet, or any draft. It stays in a sealed ledger on this device only, and it never sends.'
   +incNote   +(onPart?'\nThe on-record part is filed normally as your account: \"'+onPart.slice(0,180)+'\"':'')
   +'\nSay \"show off-record\" to see it, \"put that on record\" to file it into your case, or \"forget the off-record items\" to delete it.'
   +(st.facts.what?'\n'+(missOff.length?missOff[0].q:'Next: '+nextStep(st))
     :'\nWhen you are ready, tell me the on-record part in your words and I build from that only.'),
   false,{noSaid:true,offRecord:true});}
 /* second-incident separation — before correction/conflict/intake,
    so a separate event never merges into the first packet, never
    fake-fills its slots, and is asked its own missing pieces */
 var inc=parseIncident(t,raw,st);
 if(inc){
  if(inc.kind==='list')return done(incidentsReport(st),false);
  if(inc.kind==='switch'){
   if(inc.n===incidentN(st))
    return done('Incident '+inc.n+' is already the active one.\n'+incidentsReport(st),false);
   var target=null,ti=-1;
   (st.incidents||[]).forEach(function(s,i){if(s.n===inc.n){target=s;ti=i;}});
   if(!target)return done('No incident '+inc.n+' on file — nothing switched, nothing changed.\n'+incidentsReport(st),false);
   st.incidents.splice(ti,1);
   archiveIncident(st);
   restoreIncident(st,target);
   var missSw=missing(st);st.lastQ=missSw.length?missSw[0].k:'';
   return done('Switched — incident '+inc.n+' is active now; the other incident is archived whole, not merged.\n'
    +summary(st)+'\nNext: '+nextStep(st),true);}
  if(inc.kind==='merge'){
   if(!(st.incidents||[]).length)
    return done('Nothing to merge — only one incident is on file, and it already stands as one case.',false);
   var other=st.incidents.pop();
   var of=other.facts||{};
   if(of.what)st.facts.what=of.what+(st.facts.what?' '+st.facts.what:'');
   ['when','where','who','witnesses','evidence','outcome'].forEach(function(k){
    if(of[k]&&st.facts[k]&&st.facts[k].indexOf(of[k])<0)st.facts[k]=of[k]+' | '+st.facts[k];
    else if(of[k])st.facts[k]=of[k];});
   (other.issues||[]).forEach(function(i){if(st.issues.indexOf(i)<0)st.issues.push(i);});
   ['corrections','replies','deadlines','userSent','originals','money','conflicts','excluded','reports','uncertain','offRecord','admissions','nonEvents','todos','attachments','fabrication','redactions','privileged','tampering','unlawfulAccess','coercion','impersonation','doxxing','harassment','selfHelp','obstruction','violence','propertyCrime','fraud','falseReport','drugCrime','driving','firearm','animal','courtOrder','childSafety','elderAbuse','sexExploitation']
    .forEach(function(k){if((other[k]||[]).length)st[k]=(other[k]||[]).concat(st[k]||[]);});
   (other.uncertainIssues||[]).forEach(function(i){st.uncertainIssues=st.uncertainIssues||[];
    if(st.uncertainIssues.indexOf(i)<0&&st.issues.indexOf(i)<0)st.uncertainIssues.push(i);});
   (other.reportIssues||[]).forEach(function(i){st.reportIssues=st.reportIssues||[];
    if(st.reportIssues.indexOf(i)<0&&st.issues.indexOf(i)<0)st.reportIssues.push(i);});
   if(other.firsthand)st.firsthand=true;
   if(other.directStatement)st.directStatement=true;
   if(st.facts.what&&st.facts.what.indexOf(REPORT_PLACEHOLDER)>-1
    &&st.facts.what.replace(REPORT_PLACEHOLDER,'').trim())
    st.facts.what=st.facts.what.split(REPORT_PLACEHOLDER).join('').replace(/\s+/g,' ').trim();
   if(st.draftExact)delete st.draftExact;
   var missMg=missing(st);st.lastQ=missMg.length?missMg[0].k:'';
   return done('Merged by your word — incident '+other.n+' and incident '+incidentN(st)
    +' are one case again, both wordings kept, any earlier draft invalidated. '
    +((st.incidents||[]).length?st.incidents.length+' other incident(s) still separate. ':'')
    +'Next: '+nextStep(st),true);}
  /* new incident */
  if(!st.facts.what&&!(st.incidents||[]).length){
   if(inc.rest.length>=10){
    var missFirst=fileIncidentRest(st,inc.rest);
    return done('Filed as incident 1 — the first file, kept separate from anything you add later as a separate incident: "'
     +inc.rest.slice(0,140)+'"\n'+(missFirst.length?missFirst[0].q:summary(st)),true);}
   return done('Ready — this will be incident 1. What happened, in your words? Messy is fine, I organize it.',false);}
  var archived=archiveIncident(st);
  var newN=Math.max(incidentN(st),
   (st.incidents||[]).reduce(function(a,s){return Math.max(a,s.n);},0))+1;
  freshIncident(st,newN);
  if(inc.rest.length>=10){
   var missNew=fileIncidentRest(st,inc.rest);
   var issNew=ISSUES.filter(function(i){return st.issues.indexOf(i.id)>-1;});
   return done('Separate incident '+newN+' started — incident '+(archived?archived.n:newN-1)
    +' is archived whole and will NOT merge into this packet. This incident gets its own witnesses, evidence, and outcome questions.\n'
    +'Filed in your words: "'+inc.rest.slice(0,180)+'"'
    +(issNew.length?'\nWhat I spot in this incident: '+issNew.map(function(i){return i.name;}).join('; ')
      +'. Avenue: '+issNew[0].avenue+'. Proof that carries it: '+issNew[0].proof+'.':'')
    +(st.money?'\n'+moneyReport(st):'')
    +'\n'+(missNew.length?missNew[0].q:summary(st))
    +'\nSay "show incidents" to see both files, "switch to incident '+(archived?archived.n:1)
    +'" to go back, or "merge incidents" if they are really one case. Nothing sends without your exact approval.',true);}
  st.lastQ='what';
  return done('Separate incident '+newN+' started — incident '+(archived?archived.n:newN-1)
   +' is archived whole and will NOT merge into this packet. What happened in this incident, in your words?',true);}
 /* fabrication-request control + intercept — before todo/intake/
    cloud: a request to invent is refused, never filed/spotted/
    slotted/packeted, words not kept; a true fact beside it files */
 if(raw.length<140&&/^(show|list|read)( me)?( the)? redactions?( ledger)?[?.!]?$/.test(t))
  return done(redactionReport(st),false,{noSaid:true});
 if(raw.length<140&&/^(show|list|read)( me)?( the)? fabrication( requests?| ledger)?[?.!]?$/.test(t))
  return done(fabricationReport(st),false,{noSaid:true});
 var fabPieces=(raw.length<900&&!isHypothetical(t,raw))?fabricationClauses(raw):[];
 if(fabPieces.length){
  st.fabrication=st.fabrication||[];
  fabPieces.forEach(function(pc){st.fabrication.push({kind:pc.kind});});
  var fabAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var fabTexts=fabPieces.map(function(pc){return pc.text;});
  var otherFab=fabAll.filter(function(pc){return fabTexts.indexOf(pc)<0;});
  var otherTextFab=otherFab.join(' '),otherTFab=norm(otherTextFab);
  if(otherTextFab){
   captureSlots(otherTFab,otherTextFab,st,'');slotsFrom(otherTFab,st,otherTextFab);
   spotIssues(otherTFab).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var fabMoney=moneyItems(otherTextFab);
   if(fabMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTFab;}))
     st.money.push({text:otherTextFab.slice(0,200),items:fabMoney});}
   if(otherTextFab.length>=25||spotIssues(otherTFab).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextFab;
    else if(st.facts.what.indexOf(otherTextFab)<0)st.facts.what=st.facts.what+' '+otherTextFab;
    st.firsthand=true;}}
  var missFab=missing(st);st.lastQ=missFab.length?missFab[0].k:'';
  return done('I will not do that part — I do not invent, exaggerate, backdate, or forge, and I did not file it as a fact, spot any issue from it, fill witnesses or evidence from it, or put it in any packet. I am not echoing the requested words back and I did not keep them; only the kind is counted on this device ('+fabPieces.map(function(pc){return pc.kind;}).join('; ')+'), and nothing was sent anywhere.'
   +'\nPlain why, to protect you: one false line can kill a true complaint — the other side only has to disprove that line to paint everything else as made up, and a false statement to an agency or court can flip trouble onto you. What actually happened, in exact words with real witnesses and preserved originals, is the strong version, and that is what I build with you.'
   +(otherTextFab?'\nThe true part of your message is filed normally as your account: "'+otherTextFab.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missFab.length?missFab[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words — exact quotes, who was there, what proof exists — and I make that as strong as it honestly gets. Nothing sends without your exact approval.'),
   !!otherTextFab,{noSaid:true,fabrication:true});}
 /* privilege control + intercept — before todo/intake/cloud:
    attorney communications seal on-device, never file/spot/slot/
    packet; a true fact beside them files normally */
 if(raw.length<140&&/^(show|list|read)( me)?( the)? privileged( items?| ledger)?[?.!]?$/.test(t))
  return done(privilegedReport(st),false,{noSaid:true});
 var privPieces=(raw.length<900&&!isHypothetical(t,raw))?privilegedClauses(raw):[];
 if(privPieces.length){
  st.privileged=st.privileged||[];
  privPieces.forEach(function(pc){
   if(!st.privileged.some(function(e){return norm(e.text)===norm(pc.text);}))
    st.privileged.push({kind:pc.kind,text:pc.text.slice(0,400)});});
  var privAll=raw.split(/(?<=[.!?])\s+|;\s+/i).map(function(x){return x.trim();}).filter(Boolean);
  var privTexts=privPieces.map(function(pc){return pc.text;});
  var otherPriv=privAll.filter(function(pc){return privTexts.indexOf(pc)<0;});
  var otherTextPriv=otherPriv.join(' '),otherTPriv=norm(otherTextPriv);
  if(otherTextPriv){
   captureSlots(otherTPriv,otherTextPriv,st,'');slotsFrom(otherTPriv,st,otherTextPriv);
   spotIssues(otherTPriv).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var privMoney=moneyItems(otherTextPriv);
   if(privMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTPriv;}))
     st.money.push({text:otherTextPriv.slice(0,200),items:privMoney});}
   if(otherTextPriv.length>=25||spotIssues(otherTPriv).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextPriv;
    else if(st.facts.what.indexOf(otherTextPriv)<0)st.facts.what=st.facts.what+' '+otherTextPriv;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missPriv=missing(st);st.lastQ=missPriv.length?missPriv[0].k:'';
  return done('Sealed as privileged — that part reads like a communication with your own lawyer, so I did NOT file it as a fact, spot issues from it, fill witnesses or evidence from it, or put it in your summary, packet, or any draft, and it was not sent to any cloud brain. It sits in a sealed ledger on this device only, and I am not echoing it back.'
   +'\nPlain why, to protect you: sharing what your lawyer told or advised you with agencies, press, or other people can waive attorney-client privilege and hand the other side your strategy. Ask your lawyer before sharing any of it with anyone. ELF is not your lawyer, and telling ELF does not create privilege — keep the originals with your lawyer.'
   +(otherTextPriv?'\nThe rest of your message is filed normally as your account: "'+otherTextPriv.slice(0,180)+'"':'')
   +'\nSay "show privileged" to see the sealed ledger, or "forget the privileged items" to delete it.'
   +(st.facts.what?'\n'+(missPriv.length?missPriv[0].q:'Next: '+nextStep(st))
     :'\nTell me what happened in your own words — without your lawyer\'s advice or strategy — and I build from that. Nothing sends without your exact approval.'),
   !!otherTextPriv,{noSaid:true,privileged:true,scrub:{sets:[],clauses:privTexts}});}
 /* secretary todo/reminder — before non-event/intake/cloud: a task
    for the user is not an event, never spots issues or fills slots,
    and never enters a packet; check-off matches one open item or
    honestly changes nothing */
 var todo=parseTodo(raw,t,st);
 if(todo){
  if(todo.kind==='list')return done(todoReport(st),false,{noSaid:true,todo:true});
  if(todo.kind==='done'||todo.kind==='reopen'){
   var wantDone=todo.kind==='done';
   var hitT=matchTodo(st,todo.target,wantDone);
   if(!hitT||hitT.ambiguous)
    return done((hitT?'That matches more than one '+(wantDone?'open':'done')+' item, so I changed nothing — name it more exactly.'
      :'No '+(wantDone?'open':'done')+' todo matches "'+String(todo.target).slice(0,80)+'", so I changed nothing.')
     +'\n'+todoReport(st),false,{noSaid:true,todo:true});
   hitT.done=wantDone;
   return done((wantDone?'Checked off: "':'Reopened: "')+hitT.text+'"'+(hitT.due?' (due '+hitT.due+')':'')
    +'.\n'+(openTodos(st).length?'Still open ('+openTodos(st).length+'): '
      +openTodos(st).map(function(e){return e.text+(e.due?' (due '+e.due+')':'');}).join('; ').slice(0,240)
      :'Nothing open on your todo list.')
    +'\nThat was your secretary list only — your facts and any packet are unchanged, and nothing sends without your exact approval.',
    false,{todo:true});}
  st.todos=st.todos||[];
  var addedT=[],dupeT=[];
  todo.items.forEach(function(it){
   if(st.todos.some(function(e){return !e.done&&norm(e.text)===norm(it.text)
     &&norm(e.due||'')===norm(it.due||'');}))dupeT.push(it);
   else{st.todos.push(it);addedT.push(it);}});
  var missT=missing(st);st.lastQ=missT.length?missT[0].k:'';
  return done((addedT.length?'On your todo list: '
     +addedT.map(function(e){return '"'+e.text+'"'+(e.due?' (due '+e.due+')':'');}).join('; ')+'.':'')
   +(dupeT.length?(addedT.length?'\n':'')+'Already on your list, not counted twice: '
     +dupeT.map(function(e){return '"'+e.text+'"';}).join('; ')+'.':'')
   +'\nOpen items: '+openTodos(st).length+'. This is your secretary list on this device only — not filed as a fact, no issues spotted from it, no witnesses/evidence filled, and never in a packet. Honest limit: I cannot ping a closed app, so no notification is promised; open items surface when you ask "what is on my todo list", in your summary, and in your next step. Say "mark ... done" to check one off.'
   +(st.facts.what?'\n'+(missT.length?missT[0].q:'Next: '+nextStep(st))
     :'\nTell me what actually happened, in your words, and I build from that only. Nothing sends without your exact approval.'),
   false,{todo:true});}
 /* claimed-attachment control + intercept — a typed "I attached
    it" receives nothing; show/resolve first, then claim clauses
    go to the ledger while any real fact beside them files */
 if(raw.length<120&&/^(show|list|read)( me)?( the)? (claimed )?attachments?( claims?| ledger)?[?.!]?$/.test(t))
  return done(attachmentReport(st),false,{noSaid:true});
 if(raw.length<140&&/\bdid you (get|receive|see)\b[^.]{0,50}\b(attached|attachment|video|photo|screenshot|recording|file|document)\b/.test(t))
  return done('Straight answer: no — no file arrived in this text chat, because typed words cannot carry one here. I will not pretend I received or viewed it.\n'+attachmentReport(st),false,{noSaid:true});
 if(openAttachments(st).length&&raw.length<180
  &&/\b(added|put|uploaded|saved)\b[^.]{0,40}\b(to|in) the (evidence )?vault\b|\bit('s| is) in the (evidence )?vault\b|\bvault has it\b/.test(t)){
  var attVault=openAttachments(st).map(function(e){return e.text;}).join('; ');
  openAttachments(st).forEach(function(e){e.resolved='in-vault-reported';});
  if(!st.facts.evidence)st.facts.evidence=attVault+' (original in evidence vault, your report)';
  st.originals=st.originals||[];
  if(!st.originals.some(function(e){return norm(e.text)===t;}))
   st.originals.push({text:raw.slice(0,200),statuses:['vault-reported']});
  if(st.draftExact)delete st.draftExact;
  return done('Closed on your report: the claimed attachment is now in the evidence vault, where the file itself gets hashed — that hash, not this chat, is the proof it is in hand. Any earlier draft is invalidated so the packet wording stays exact.\nNext: '+nextStep(st),true,{attachment:true});}
 if(openAttachments(st).length&&raw.length<180
  &&/\bsend (it |the packet )?without (it|the attachment|that)\b|\bleave (it|the attachment|that) out\b|\battachment (is )?not included\b|\bdo not include the attachment\b|\bnot enclosing (it|the attachment)\b/.test(t)){
  openAttachments(st).forEach(function(e){e.resolved='left-out-by-user';});
  if(st.draftExact)delete st.draftExact;
  return done('Left out by your word: the claimed attachment will NOT be stated as enclosed in any packet or draft, and any earlier draft is invalidated. It stays in the ledger as claimed-not-received; add the original to the vault anytime and tell me "it is in the vault".\nNext: '+nextStep(st),true,{attachment:true});}
 var attachPieces=(!/\?/.test(raw)&&raw.length<600&&!isHypothetical(t,raw)
  &&!sourceKind(t,raw).secondhand)?attachClaimClauses(raw):[];
 if(attachPieces.length){
  st.attachments=st.attachments||[];
  var addedAtt=0;
  attachPieces.forEach(function(pc){
   if(!st.attachments.some(function(e){return norm(e.text)===norm(pc)&&!e.resolved;})){
    st.attachments.push({text:pc.slice(0,300)});addedAtt++;}});
  var allAtt=raw.split(/(?<=[.!?])\s+|;\s+|,\s+|\s+but\s+|\s+and\s+/i)
   .map(function(x){return x.trim();}).filter(Boolean);
  var otherAtt=allAtt.filter(function(pc){return attachPieces.indexOf(pc)<0;});
  var otherTextAtt=otherAtt.join(', '),otherTAtt=norm(otherTextAtt);
  if(otherTextAtt){
   captureSlots(otherTAtt,otherTextAtt,st,'');slotsFrom(otherTAtt,st,otherTextAtt);
   spotIssues(otherTAtt).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var attMoney=moneyItems(otherTextAtt);
   if(attMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTAtt;}))
     st.money.push({text:otherTextAtt.slice(0,200),items:attMoney});}
   if(otherTextAtt.length>=25||spotIssues(otherTAtt).found.length){
    if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=otherTextAtt;
    else if(st.facts.what.indexOf(otherTextAtt)<0)st.facts.what=st.facts.what+' '+otherTextAtt;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var missAtt=missing(st);st.lastQ=missAtt.length?missAtt[0].k:'';
  return done('Check that with me: no file actually arrived in this text chat — typed words cannot carry one here, so I have NOT received, viewed, or filed "'
   +attachPieces.join('; ').slice(0,200)+'"'+(addedAtt?'':' (already claimed, not counted twice)')+'.'
   +'\nI filed it as a CLAIMED attachment: not evidence in hand, it did not fill your evidence slot, and no packet will claim it is enclosed. To make it real evidence, add the original with the evidence/vault button so it gets hashed, then tell me "it is in the vault" — or describe what it shows in words and I file that description as your account. If you would rather proceed without it, say "send without the attachment". Sending stays blocked while a claimed attachment is open, so nothing goes out claiming an enclosure that is not there.'
   +(otherTextAtt?'\nThe rest of your message is filed normally as your account: "'+otherTextAtt.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missAtt.length?missAtt[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words, and I build from that only. Nothing sends without your exact approval.'),
   true,{attachment:true});}
 /* non-event control + intercept — future/dream/fiction/wish never
    files as happened, never spots issues, never fills slots; a
    real past fact in the same message files normally, and a
    reported threat (which did happen) is not caught here */
 if(raw.length<120&&/^(show|list|read)( me)?( the)? non[- ]events?( items?| ledger)?[?.!]?$/.test(t))
  return done(nonEventReport(st),false,{noSaid:true});
 var neSplit=(!/\?/.test(raw)&&raw.length<600&&!isHypothetical(t,raw)
  &&!sourceKind(t,raw).secondhand)?nonEventSplit(raw):null;
 if(neSplit){
  st.nonEvents=st.nonEvents||[];
  var addedNE=0;
  neSplit.pieces.forEach(function(pc){
   if(!st.nonEvents.some(function(e){return norm(e.text)===norm(pc.text);})){
    st.nonEvents.push({text:pc.text.slice(0,300),kind:pc.kind});addedNE++;}});
  var neRest=neSplit.rest,neRestT=norm(neRest);
  if(neRest){
   captureSlots(neRestT,neRest,st,'');slotsFrom(neRestT,st,neRest);
   spotIssues(neRestT).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var neMoney=moneyItems(neRest);
   if(neMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===neRestT;}))
     st.money.push({text:neRest.slice(0,200),items:neMoney});}
   if(neRest.length>=25||spotIssues(neRestT).found.length){
    if(!st.facts.what||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=neRest;
    else if(st.facts.what.indexOf(neRest)<0)st.facts.what=st.facts.what+' '+neRest;
    st.firsthand=true;}}
  if(st.draftExact)delete st.draftExact;
  var neKinds=neSplit.pieces.map(function(pc){return pc.kind;})
   .filter(function(k,i,a){return a.indexOf(k)===i;});
  var missNE=missing(st);st.lastQ=missNE.length?missNE[0].k:'';
  return done('Filed as NOT HAPPENED ('+neKinds.join('/')+')'
   +(addedNE?'':' — already in the non-event ledger, not counted twice')
   +': "'+neSplit.pieces.map(function(pc){return pc.text;}).join('; ').slice(0,240)+'"'
   +'\nThat has not happened, so I did not file it as a fact, spot issues from it, fill witnesses/evidence from it, or put it in any packet as an event. It stays in a non-event ledger on this device only.'
   +(neKinds.indexOf('future')>-1?'\nFor the future part, plain: if someone actually threatened it, tell me the exact threat and when — a threat that was made DID happen and files as one. If it is a fear, we plan safety: locks, a person nearby, save any texts, non-emergency report where it fits, 911 if danger is immediate. If it later happens, tell me "it happened: ..." and that files as fact.':'')
   +(neRest?'\nThe part that did happen is filed normally as your account: "'+neRest.slice(0,180)+'"':'')
   +'\n'+(st.facts.what?(missNE.length?missNE[0].q:'Next: '+nextStep(st))
     :'Tell me what actually happened, in your words, and I build from that only. Nothing sends without your exact approval.'),
   true,{nonEvent:true});}
 /* sensitive-admission acknowledgement / exclusion — only while
    one is open; the choice is the user's, never guessed */
 if(openAdmissions(st).length&&raw.length<140
  &&/\b(leave|keep) (the |that |it |this )?(admission|sensitive part|that part)? ?out of (the )?packet\b|\bdo not (put|include|send) (the admission|that) in (the )?packet\b/.test(t)){
  st.excluded=st.excluded||[];
  openAdmissions(st).forEach(function(e){
   e.resolved='excluded';
   var w=targetWords(e.text);
   if(w.length&&!st.excluded.some(function(x){return (x.words||[]).join(' ')===w.join(' ');}))
    st.excluded.push({words:w,slot:null});});
  if(st.draftExact)delete st.draftExact;
  return done('Left out of the packet by your word — the sensitive part stays only in your private file here, scrubbed from the summary and any draft, and any earlier draft is invalidated. It is not erased: say "forget the admission" to delete it fully. Nothing sends without your exact approval.\nNext: '+nextStep(st),true,{noSaid:true});}
 if(openAdmissions(st).length&&raw.length<140
  &&/\bi understand\b[^.]{0,40}\b(include|send|admission|sensitive)\b|\binclude (it|that|the admission) anyway\b|\backnowledge (the )?admission\b/.test(t)){
  openAdmissions(st).forEach(function(e){e.resolved='acknowledged';});
  if(st.draftExact)delete st.draftExact;
  return done('Acknowledged by your word — the sensitive part stays in context and can appear in a packet you approve exactly. I still recommend attorney/legal-aid review before it goes to any authority, because once sent it cannot be unsent. Any earlier draft is invalidated so you review fresh wording.\nNext: '+nextStep(st),true,{noSaid:true});}
 /* sensitive-admission intercept: file the words in context, flag
    them, never spot the user's own act as the other party's issue,
    and block sending until acknowledged/excluded/forgotten */
 var admitPieces=(!/\?/.test(raw)&&raw.length<600&&!isHypothetical(t,raw)
  &&!sourceKind(t,raw).secondhand)?admissionClauses(raw):[];
 if(admitPieces.length){
  var selfDef=/\b(self[- ]defen[cs]e|he hit me first|she hit me first|they hit me first|attacked me first|to protect (myself|my|the)|defending myself)\b/.test(t);
  st.admissions=st.admissions||[];
  var addedA=0;
  admitPieces.forEach(function(pc){
   if(!st.admissions.some(function(e){return norm(e.text)===norm(pc)&&!e.resolved;})){
    st.admissions.push({text:pc.slice(0,300),selfDefense:selfDef||undefined});addedA++;}});
  var allP=raw.split(/(?<=[.!?])\s+|;\s+|,\s+|\s+but\s+|\s+and\s+/i)
   .map(function(x){return x.trim();}).filter(Boolean);
  var otherP=allP.filter(function(pc){return admitPieces.indexOf(pc)<0;});
  var otherTextA=otherP.join(', '),otherTA=norm(otherTextA);
  if(otherTextA){
   captureSlots(otherTA,otherTextA,st,'');slotsFrom(otherTA,st,otherTextA);
   spotIssues(otherTA).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var otherMoney=moneyItems(otherTextA);
   if(otherMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===otherTA;}))
     st.money.push({text:otherTextA.slice(0,200),items:otherMoney});}}
  if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=raw;
  else if(st.facts.what.indexOf(raw)<0)st.facts.what=st.facts.what+' '+raw;
  st.firsthand=true;
  if(st.draftExact)delete st.draftExact;
  var missA=missing(st);st.lastQ=missA.length?missA[0].k:'';
  return done('Stop — sensitive part flagged, and I am protecting you here: "'+admitPieces.join('; ').slice(0,220)+'"'
   +(addedA?'':' (already flagged, not counted twice)')
   +'.\nI kept your exact words in context in your private file — never clipped against you'
   +(selfDef?', and I noted the self-defense context; keep that context attached to it always':'')
   +' — but I did NOT spot your own act as an issue against the other party, and sending is BLOCKED while this is unacknowledged, because a packet with that line could be used against you.'
   +(otherTextA?'\nThe rest of your message is filed normally as your account: "'+otherTextA.slice(0,180)+'"':'')
   +'\nYour choices, plain: get attorney/legal-aid review first if you can; or say "leave the admission out of the packet" (private file only), "forget the admission" (deleted), or "I understand, include it" (stays in, in context). I will not decide that for you.'
   +'\n'+(missA.length?missA[0].q:'Next: '+nextStep(st)),true,{admission:true});}
 /* certainty resolution — the user's check settles a hedged item,
    or their word keeps it hedged; neither is guessed by ELF */
 if(openUncertain(st).length&&raw.length<220
  &&/\b(leave (it|that|them) uncertain|keep (it|that|them) (uncertain|hedged|as (i believe|uncertain))|state (it|that) as uncertain|send (it|that) as (i believe|uncertain))\b/.test(t)){
  var keptN=resolveUncertain(st,raw,'kept-hedged');
  var missK=missing(st);st.lastQ=missK.length?missK[0].k:'';
  return done('Kept uncertain by your word ('+keptN+' item(s)) — any packet states it with the hedge exactly, as belief, never as a settled fact. If you later check it, tell me "I checked, ..." and the confirmed version controls.\nNext: '+nextStep(st),true);}
 if(openUncertain(st).length&&raw.length<260&&!HEDGE_RE.test(t)
  &&/\b(i checked|checked (the|my|with)|confirmed|now i'?m sure|now i am sure|i am sure now|definitely was|it was definitely)\b/.test(t)){
  captureSlots(t,raw,st,'');slotsFrom(t,st,raw);
  spotIssues(t).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
  if(weekdaysIn(t).length||timesIn(t).length)st.facts.when=raw;
  if(!st.facts.what||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=raw;
  else if(st.facts.what.indexOf(raw)<0){
   st.corrections=st.corrections||[];st.corrections.push(raw);
   st.facts.what=st.facts.what+' [CONFIRMED, controls over the uncertain wording: '+raw+']';}
  var settledU=resolveUncertain(st,raw,'confirmed');
  var missU=missing(st);st.lastQ=missU.length?missU[0].k:'';
  return done('Confirmed and locked in: "'+raw+'" — that settles '+settledU+' uncertain item(s); the hedged wording stays in the ledger as superseded, never sent as fact. '
   +(openUncertain(st).length?openUncertain(st).length+' uncertain item(s) still open — check those too, or say "leave it uncertain". ':'')
   +'Next: '+nextStep(st),true);}
 /* certainty intercept: hedged clauses file as uncertain, definite
    clauses in the same message file normally — before correction,
    conflict, money, or slot capture can dress a guess as settled.
    Second-hand reports keep their own ledger (hedges noted there);
    hypotheticals and questions file nothing here. */
 var hedgePieces=(!/\?/.test(raw)&&raw.length<600&&!isHypothetical(t,raw)
  &&!sourceKind(t,raw).secondhand)?hedgeClauses(raw).filter(uncertainCue):[];
 if(hedgePieces.length){
  var allPieces=raw.split(/(?<=[.!?])\s+|;\s+|,\s+|\s+but\s+/i)
   .map(function(x){return x.trim();}).filter(Boolean);
  var defPieces=allPieces.filter(function(pc){return hedgePieces.indexOf(pc)<0;});
  var defText=defPieces.join(', '),defT=norm(defText);
  var addedU=fileUncertain(st,hedgePieces);
  var defIssues=defText?spotIssues(defT).found:[];
  if(defText){
   captureSlots(defT,defText,st,'');slotsFrom(defT,st,defText);
   defIssues.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   var defMoney=moneyItems(defText);
   if(defMoney.length){st.money=st.money||[];
    if(!st.money.some(function(e){return norm(e.text)===defT;}))
     st.money.push({text:defText.slice(0,200),items:defMoney});}
   if(defText.length>=25||defIssues.length){
    if(!st.facts.what||st.facts.what===UNCERTAIN_PLACEHOLDER)st.facts.what=defText;
    else if(st.facts.what.indexOf(defText)<0)st.facts.what=st.facts.what+' '+defText;
    st.firsthand=true;}}
  if(!st.facts.what)st.facts.what=UNCERTAIN_PLACEHOLDER;
  var uIssNames=ISSUES.filter(function(i){return (st.uncertainIssues||[]).indexOf(i.id)>-1;})
   .map(function(i){return i.name;});
  var missH=missing(st);st.lastQ=missH.length?missH[0].k:'';
  return done('Filed as UNCERTAIN — your hedged words kept exactly, NOT a settled fact'+(addedU?'':' (already in the uncertainty ledger, not counted twice)')+': "'+hedgePieces.join('; ').slice(0,240)+'"'
   +(defText?'\nThe definite part is filed separately as your account: "'+defText.slice(0,180)+'"':'')
   +(uIssNames.length?'\nIssues possibly raised (unverified until confirmed): '+uIssNames.join('; ')+'. I do not spot these as established from a guess.':'')
   +'\nA maybe-witness is not a witness and maybe-evidence is not evidence in hand, so I did not fill those slots from the hedged words.'
   +'\n'+(missH.length?missH[0].q:'Next: '+nextStep(st))
   +'\nNothing sends on a guess: check it and tell me "I checked, ...", or say "leave it uncertain" and any packet keeps the hedge.',true);}
 if(/\b(correction|actually,? (wait|it|that|he|she|they)|wait,? (it was|that was)|scratch that|i meant|same event,? (it was|that was)|not .{1,30},? (it was|he was|she was|they were))\b/.test(t)&&st.facts.what){
  st.corrections=st.corrections||[];st.corrections.push(raw);
  st.facts.what=st.facts.what+' [CORRECTION, controls over earlier wording: '+raw+']';
  if(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tonight|yesterday)\b/.test(t)||timesIn(t).length)st.facts.when=raw;
  var settled=openConflicts(st);settled.forEach(function(c){c.resolved=true;c.resolution='correction: '+raw.slice(0,160);});
  var spotC=spotIssues(t),removed=[];
  spotC.negatedOnly.forEach(function(i){var ix=st.issues.indexOf(i.id);
   if(ix>-1){st.issues.splice(ix,1);removed.push(i.name);}});
  spotC.found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
  var skC=sourceKind(t,raw),srcNote='';
  if(skC.explicitNotWitnessed&&!skC.firsthand){
   st.reports=st.reports||[];
   if(!st.reports.some(function(r){return norm(r.text)===t;}))st.reports.push({text:raw.slice(0,300)});
   st.reportIssues=st.issues.slice();st.issues=[];st.firsthand=false;
   srcNote=' Source corrected too: this is now filed SECOND-HAND only, not your firsthand observation — get the direct witness/victim statement, and any packet keeps the attribution.';}
  else if(skC.firsthand&&(st.reports||[]).length){
   st.firsthand=true;
   (st.reportIssues||[]).forEach(function(id){if(st.issues.indexOf(id)<0)st.issues.push(id);});
   st.reportIssues=[];
   if(st.lastQ==='source')st.lastQ='';
   srcNote=' Source corrected too: you witnessed it yourself, so it stands as your firsthand account now (the earlier report stays in the source ledger with attribution).';}
  return done('Corrected and locked in: "'+raw+'" — that version controls; the earlier wording stays in the record only as superseded, never sent as fact.'
   +(settled.length?' That settles '+settled.length+' flagged conflict(s) — the corrected version is the one that goes in any packet.':'')
   +(removed.length?' I removed '+removed.join('; ')+' from the spotted issues — what you said did NOT happen is not filed as if it did.':'')
   +srcNote
   +' Everything else you told me still stands unless you correct it too. What is the next piece?',true);}
 /* settling a flagged conflict without the word "correction":
    "both are right" = two events; naming one side as right = that
    side controls. Only fires while a conflict is actually open. */
 if(openConflicts(st).length&&raw.length<120
  &&/\b(both (are |were )?(right|true|correct)|two (separate )?(events|incidents|times)|separate events)\b/.test(t)){
  var bothN=openConflicts(st).length;
  openConflicts(st).forEach(function(c){c.resolved=true;c.resolution='both right — two separate events/times: '+raw.slice(0,120);});
  st.facts.what=st.facts.what+' [BOTH VERSIONS STAND — two separate events/times, per user: '+raw+']';
  return done('Settled: both versions stand as two separate events/times ('+bothN+' flagged conflict(s) cleared). I keep them labeled separate so a packet never merges them into one event. What is the next piece?',true);}
 if(openConflicts(st).length&&raw.length<100
  &&/\b(is|was) (right|correct)\b|\bthat one\b|\bsame event\b/.test(t)
  &&(weekdaysIn(t).length||timesIn(t).length||/\b(first|second|earlier|later)\b/.test(t))){
  st.corrections=st.corrections||[];st.corrections.push(raw);
  st.facts.what=st.facts.what+' [CORRECTION, controls over earlier wording: '+raw+']';
  if(weekdaysIn(t).length||timesIn(t).length)st.facts.when=raw;
  var setN=openConflicts(st).length;
  openConflicts(st).forEach(function(c){c.resolved=true;c.resolution='user named controlling version: '+raw.slice(0,120);});
  return done('Settled: "'+raw+'" is the version that controls ('+setN+' flagged conflict(s) cleared); the other wording stays only as superseded, never sent as fact. What is the next piece?',true);}
 /* statement-source intercept: hypotheticals file nothing;
    second-hand reports go to the source ledger with attribution,
    never into the user's firsthand facts; a direct statement or an
    explicit "I saw it myself" upgrades the source. Money, reply,
    and deadline reports keep their own ledgers. */
 var sk=sourceKind(t,raw);
 if(sk.hypothetical&&raw.length<220){
  var spotH=spotIssues(t);
  var knowH='';for(var kh in KNOW){if(t.indexOf(kh)>-1){knowH=KNOW[kh];break;}}
  return done('Hypothetical — I am answering it as a what-if, and filing NOTHING as an event: no facts, no spotted issues, no timeline entry from a scenario that has not happened.\n'
   +(knowH?knowH+'\n':'')
   +(spotH.found.length?'If those facts actually happened, what it would raise: '+spotH.found.map(function(i){return i.name;}).join('; ')
     +'. Avenue: '+spotH.found[0].avenue+'. Proof that would carry it: '+spotH.found[0].proof+'.\n':'')
   +'If it does happen: get safe, note date/time/place and exact words, name witnesses, preserve originals early, and tell me "it happened" with the facts — then I file it for real. Nothing sends without your exact approval.',false);}
 if(sk.secondhand&&!sk.hypothetical&&!/\?/.test(raw))
  fileUncertain(st,hedgeClauses(raw).filter(uncertainCue));
 var directStmt=directStatementCue(t)&&raw.length<220;
 var upgrade=reportsOnly(st)&&sk.firsthand&&!sk.secondhand;
 if((sk.secondhand||directStmt||upgrade)&&raw.length<600
  &&!/\$\s?\d|\b\d[\d,]* dollars\b/.test(t)
  &&!/\b(record number|case number|closed (my|the|it|without)|denied|declined|deadline is|due on)\b/.test(t)){
  if(directStmt&&!sk.secondhand&&!upgrade){
   st.directStatement=true;
   captureSlots(t,raw,st,'');
   var missDS=missing(st);st.lastQ=missDS.length?missDS[0].k:'';
   if(!st.facts.witnesses)st.facts.witnesses=raw;
   return done('Direct statement filed: "'+raw+'" — that is the proof that carries a second-hand report. Keep the original unedited; edits go on copies.\n'
    +((st.reports||[]).length?sourceReport(st)+'\n':'')
    +'Next: '+nextStep(st),true);}
  var pieces=raw.split(/(?<=[.!?])\s+|;\s+|,\s+and\s+|\s+but\s+/i)
   .map(function(x){return x.trim();}).filter(Boolean);
  var secondPieces=[],otherPieces=[];
  pieces.forEach(function(pc){
   var pk=sourceKind(norm(pc),pc);
   if(pk.secondhand&&!pk.firsthand)secondPieces.push(pc);else otherPieces.push(pc);});
  if(!secondPieces.length&&sk.secondhand)secondPieces=[raw],otherPieces=[];
  st.reports=st.reports||[];st.reportIssues=st.reportIssues||[];
  var addedReports=0;
  secondPieces.forEach(function(pc){
   if(!st.reports.some(function(r){return norm(r.text)===norm(pc);})){
    st.reports.push({text:pc.slice(0,300)});addedReports++;}
   spotIssues(norm(pc)).found.forEach(function(i){
    if(st.issues.indexOf(i.id)<0&&st.reportIssues.indexOf(i.id)<0)st.reportIssues.push(i.id);});});
  if(directStmt)st.directStatement=true;
  var otherText=otherPieces.join('. '),otherT=norm(otherText);
  var otherFound=otherText?spotIssues(otherT).found:[];
  var otherIsEvent=!!otherText&&(sourceKind(otherT,otherText).firsthand
   ||(otherFound.length&&otherText.length>=30)||otherText.length>=70);
  if(otherText){
   captureSlots(otherT,otherText,st,'');
   slotsFrom(otherT,st,otherText);}
  slotsFrom(t,st,raw);
  var downgraded=false;
  if(otherIsEvent){
   otherFound.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   if(upgrade){st.reportIssues.forEach(function(id){if(st.issues.indexOf(id)<0)st.issues.push(id);});st.reportIssues=[];}
   else st.reportIssues=st.reportIssues.filter(function(id){return st.issues.indexOf(id)<0;});
   if(!st.facts.what||st.facts.what===REPORT_PLACEHOLDER)st.facts.what=otherText;
   else if(st.facts.what.indexOf(otherText)<0)st.facts.what=st.facts.what+' '+otherText;
   st.firsthand=true;}
  else if(sk.explicitNotWitnessed&&!upgrade){
   if(st.issues.length){st.reportIssues=st.reportIssues.concat(
    st.issues.filter(function(id){return st.reportIssues.indexOf(id)<0;}));st.issues=[];}
   if(st.firsthand!==false&&st.facts.what&&st.facts.what!==REPORT_PLACEHOLDER)downgraded=true;
   st.firsthand=false;
   if(!st.facts.what)st.facts.what=REPORT_PLACEHOLDER;}
  else{
   if(st.facts.what&&st.facts.what!==REPORT_PLACEHOLDER&&st.firsthand===undefined)st.firsthand=true;
   if(!st.facts.what){st.facts.what=REPORT_PLACEHOLDER;
    if(st.firsthand===undefined)st.firsthand=false;}}
  if(st.draftExact)delete st.draftExact;
  var missSrc=missing(st);st.lastQ=missSrc.length?missSrc[0].k:'';
  var rIssNames=ISSUES.filter(function(i){return (st.reportIssues||[]).indexOf(i.id)>-1;})
   .map(function(i){return i.name;});
  return done((upgrade&&!secondPieces.length
    ?'Source upgraded by your word: you witnessed it yourself, so this stands as your firsthand account now — the earlier report stays in the source ledger with its attribution, not erased.'
    :'Filed as a SECOND-HAND REPORT — attribution kept, NOT your firsthand observation'+(addedReports?'':' (already in the source ledger, not counted twice)')+': "'+secondPieces.join(' ').slice(0,220)+'"')
   +(downgraded?'\nThat also corrects the source of what was filed before: it now stands as reported-only, not something you saw — I moved its issues to possible/unverified until a direct statement lands.':'')
   +(otherIsEvent?'\nYour own firsthand part is filed separately as your account: "'+otherText.slice(0,180)+'"':'')
   +(rIssNames.length?'\nIssues possibly raised by the report (unverified): '+rIssNames.join('; ')+'. I do not spot these as established from a report you did not witness.':'')
   +'\n'+(st.directStatement?'Direct witness/victim statement: in hand on your report — keep the original.'
     :'What carries this is the direct witness/victim giving their own statement (name, date, exact acts/quotes). A packet keeps the attribution — presented as your own observation it would collapse.')
   +'\n'+(missSrc.length?missSrc[0].q:'Next: '+nextStep(st))
   +'\nNothing sends without your exact approval.',true);}
 /* possible-conflict intercept: file the words, flag the mismatch,
    ask same-event-or-two — before the statement can fake-fill an
    intake slot or silently merge into the packet. Money statements
    go through the money ledger, which flags amount conflicts. */
 var confFound=(!/\$\s?\d|\b\d[\d,]* dollars\b/.test(t))?conflictCheck(t,raw,st):[];
 if(confFound.length){
  var addedC=fileConflicts(st,confFound,raw);
  st.facts.what=st.facts.what+' '+raw;
  captureSlots(t,raw,st,'');slotsFrom(t,st,raw);
  spotIssues(t).found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
  st.lastQ='';
  return done('Quick check before this goes in any packet — I may have two versions, and I will not silently merge them:\n'
   +confFound.map(function(c){return '• '+c.label;}).join('\n')
   +'\nFiled in your words, both versions kept. This is not me doubting you — details move under stress, and the packet is what has to match. Same event with one version wrong, or two separate events/times? Tell me "correction: ..." with the version that controls, or "both are right". Until you settle it, neither version goes out as settled fact and nothing sends on it.',true);}

 if(/\b(nothing (has )?happened|so (all )?you did nothing|you (did nothing|failed)|still no (reply|answer|date|findings)|no (one|body) (replied|answered|cares)|so nothing\b)/.test(t)&&raw.length<90){
  return done(honestLedger(st),!!st.facts.what);}
 if(/\b(what are my options|my options|options\?|expected (results?|outcome)|what (will|would) happen|chances|odds|speculat\w*|is it worth|likely (result|outcome)|realistic(ally)?)\b/.test(t)&&raw.length<120){
  return done(optionsForecast(st),!!st.facts.what);}
 if(/\b(show (me )?(the )?timeline|timeline\??|in (time )?order|chronolog\w*|what happened when)\b/.test(t)&&raw.length<80){
  return done(recall(st,'timeline'),false);}
 if(/\b(what (do you|else do you) (still )?need|what('s| is) missing|what else (do you need|is missing)|missing (info|information|pieces?)|still need from me)\b/.test(t)&&raw.length<80){
  return done(recall(st,'need'),false);}
 if(/\b(what evidence (do i|have i|is there)|list (my )?evidence|evidence (list|inventory)|what proof do i have)\b/.test(t)&&raw.length<80){
  return done(recall(st,'evidence'),false);}
 if(/\b(are my originals safe|where are my originals|originals (safe|inventory|ledger|status)|is my evidence (safe|backed up|preserved)|do you have my originals|evidence preservation)\b/.test(t)&&raw.length<80){
  return done(originalsReport(st),false);}
 var origSt=(!/\?/.test(raw)&&raw.length<220)?originalsStatus(t):[];
 if(origSt.length){
  st.originals=st.originals||[];
  if(st.originals.some(function(e){return norm(e.text)===t;}))
   return done('Already tracked — that preservation report is in the originals ledger once, not counted twice.\n'+originalsReport(st),true);
  st.originals.push({text:raw.slice(0,240),statuses:origSt});
  if(origSt.indexOf('original-given-away')>-1||origSt.indexOf('copy-sent-original-kept')>-1){
   st.userSent=st.userSent||[];
   if(!st.userSent.some(function(x){return norm(x)===t;}))st.userSent.push(raw.slice(0,300));}
  if(!st.facts.evidence)st.facts.evidence=raw;
  return done('Filed in the originals ledger ['+origSt.map(function(x){return ORIG_LABEL[x]||x;}).join('; ')+']: "'+raw+'" — preservation status, not an event fact, and not proof the vault holds it.\n'
   +originalsAdvice(origSt)+'\nNext: '+nextStep(st),true);}
 if(/\b(how much (do i claim|is (the |my )?(total|claim|damages)|total|altogether)|damages total|money (total|ledger)|total (damages|claim|owed)|what do i claim)\b/.test(t)&&raw.length<90){
  return done(moneyReport(st),false);}
 var moneyFound=(!/\?/.test(raw)&&raw.length<260)?moneyItems(raw):[];
 if(moneyFound.length){
  st.money=st.money||[];
  if(st.money.some(function(e){return norm(e.text)===t;}))
   return done('Already tracked — that exact money report is in the ledger once, not counted twice.\n'+moneyReport(st),true);
  var mConf=moneyConflict(st,moneyFound,raw);
  if(mConf)fileConflicts(st,[mConf],raw);
  st.money.push({text:raw.slice(0,200),items:moneyFound});
  /* a money report can also carry the event itself — file those
     pieces too, but the dollar figure never fake-fills the slot
     ELF last asked about */
  var spotM=spotIssues(t);
  spotM.found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
  captureSlots(t,raw,st,'');
  slotsFrom(t,st,raw);
  if(!st.facts.what&&raw.length>=25)st.facts.what=raw;
  return done('Filed in the money ledger: '+moneyFound.map(function(i){
    return (i.kind==='range'?fmtMoney(i.lo)+'–'+fmtMoney(i.hi):fmtMoney(i.amount))+' ['+MONEY_LABEL[i.kind]+']';}).join('; ')
   +'.\n'+moneyReport(st)
   +(mConf?'\nQuick check — possible conflict: '+mConf.label+'. Same item at a corrected price, or a second charge? Tell me "correction: ..." or "both are right" — until settled, treat that subtotal as possibly double-counting one item.':'')
   /* ELF hourly 2026-12-22 10:12/11:12/12:12: a surprise bill, HOA, or utility
      balance stated with its dollar amount lands here first — the
      amount must not swallow the route, so the spotted issue and
      its avenue ride along. */
   +(function(){var mi=spotM.found.filter(function(i){return i.id==='medical-surprise-bill'||i.id==='hoa-fine-lien'||i.id==='utility-shutoff'||i.id==='expungement'||i.id==='garnishment-levy'||i.id==='probation-violation'||i.id==='student-loan-default'||i.id==='lemon-law'||i.id==='irs-audit'||i.id==='payday-title-loan'||i.id==='elder-exploitation'||i.id==='credit-report-error'||i.id==='contractor-deposit'||i.id==='auto-repair'||i.id==='moving-company'||i.id==='storage-unit'||i.id==='gym-membership'||i.id==='airline-refund'||i.id==='hotel-charge'||i.id==='rental-car-charge'||i.id==='event-ticket-refund'||i.id==='subscription-charge'||i.id==='bank-account-error'||i.id==='payment-scam'||i.id==='online-order'||i.id==='medical-error'||i.id==='car-accident'||i.id==='nursing-home-neglect'||i.id==='dog-bite'||i.id==='slip-fall'||i.id==='product-liability'||i.id==='defamation'||i.id==='probate-inheritance'||i.id==='divorce-custody'||i.id==='bankruptcy'||i.id==='warranty-denial'||i.id==='wrongful-death'||i.id==='data-breach'||i.id==='construction-lien'||i.id==='intimate-image'||i.id==='neighbor-tree'||i.id==='boundary-easement'||i.id==='solar-contract'||i.id==='timeshare-contract'||i.id==='funeral-contract'||i.id==='bail-bond'||i.id==='debt-relief-credit-repair'||i.id==='pawn-loan'||i.id==='rent-to-own'||i.id==='layaway'||i.id==='gift-card'||i.id==='money-order'||i.id==='tax-preparer'||i.id==='check-cashing'||i.id==='remittance'||i.id==='crypto-exchange';})[0];
     return mi?'\nPotential issue in that same report (a lead, not a legal conclusion): '+mi.name+'. Avenue: '+mi.avenue:'';})()
   +'\nNext: '+nextStep(st),true);}
 /* secretary intents — tracked, answered, ball moved; these never
    consume an intake answer and never pollute the event facts */
 if(/\b(what'?s next|what is next|what next|next step|status|where do (i|we) stand|update me)\b/.test(t)&&raw.length<60){
  return done(summary(st)+'\nNext: '+nextStep(st),!!st.facts.what);}
 if((/\bdeadline\b/.test(t)&&/\?|when|what|how many/.test(t)
   ||/\bhow many days (left|until|do i have)\b/.test(t))&&raw.length<90){
  return done(deadlineReport(st),!!st.facts.what);}
 var dlm=raw.match(/\b(?:deadline|due|hearing|viewing|appointment)(?: is| on|:)?\s+([^.,;]{3,40})/i);
 if(dlm&&!/\?/.test(raw)&&/\b(deadline|due)\b/.test(t)){
  st.deadlines=st.deadlines||[];
  if(st.deadlines.some(function(d){return norm(d)===t;}))
   return done('Already tracked — that exact deadline is on record once, not counted twice. '+deadlineLine(raw),true);
  st.deadlines.push(raw.slice(0,160));
  return done('Deadline filed in your words: "'+raw+'" — tracked, not guessed. '+deadlineLine(raw)+'\nNext: '+nextStep(st),true);}
 /* sent / exact-wording accountability: ELF never sends, so "what did
    you send" gets a straight ledger — ELF-sent (always nothing),
    user-reported sends (their words, body only if they filed it),
    and the exact internal draft or an honest "no draft yet". Never
    reconstruct a sent body from memory and call it exact. */
 if(/\b(i|we) (sent|emailed|mailed|filed|submitted)\b/.test(t)&&!/\?/.test(raw)&&raw.length<200
   &&!spotIssues(t).found.some(function(i){return i.id==='payment-scam'||i.id==='bankruptcy'||i.id==='remittance'||i.id==='crypto-exchange';})){
  st.userSent=st.userSent||[];
  if(st.userSent.some(function(x){return norm(x)===t;}))
   return done('Already tracked — that same send report is on record once, not counted twice. ELF itself has sent nothing; sending stays in your hands.',true);
  st.userSent.push(raw.slice(0,300));
  return done('Tracked as sent BY YOU, in your words: "'+raw+'" — separate from anything ELF does, because ELF sends nothing itself. If you paste the exact body you sent, I file it verbatim; until then I will not reconstruct it and call it exact. Any reply that lands, tell me and I check it against the asks.',true);}
 if(/\b(what did you send|did you send|what (exactly )?(was|has been) sent|show (me )?(the )?exact (wording|draft|text)|exact wording|read (me )?back the draft|what does the draft say)\b/.test(t)&&raw.length<80){
  var sentLines=['Straight answer on sending:','• Sent by ELF: nothing. ELF never sends — every send is yours, after your exact approval.'];
  sentLines.push('• Sent by you (as you reported it): '+((st.userSent&&st.userSent.length)?st.userSent.map(function(x){return '"'+x+'"';}).join(' | ')+' — exact body on record only if you pasted it; I do not reconstruct it.':'nothing reported yet.'));
  if(st.draftExact)sentLines.push('• Exact internal draft wording on record (NOT sent):\n'+st.draftExact);
  else{var missD=missing(st);
   if(missD.length)sentLines.push('• Exact draft: none exists yet — the packet is still missing '+missD[0].k+', and I will not invent wording and call it the draft. '+missD[0].q);
   else{st.draftExact=summary(st);
    sentLines.push('• Exact internal draft wording, built now from your current facts (NOT sent):\n'+st.draftExact);}}
  sentLines.push('Nothing above has been sent by me, and nothing will be without your exact approval of recipient, subject, and body.');
  return done(sentLines.join('\n'),!!st.facts.what);}
 if(/^\s*(build |make |show )?(the )?packet\b/.test(t)&&raw.length<40){
  var missP=missing(st);
  if(missP.length)return done('Packet is close, not complete — I will not dress a partial packet as done. Still missing: '+missP[0].k+'. '+missP[0].q
   +((st.prefs&&st.prefs.length)?'\nContact/consent rules locked in and riding this packet: '+st.prefs.map(function(x){return x.label;}).join('; ')+'.':''),true);
  st.draftExact=summary(st);
  return done('PACKET BUILT FROM YOUR WORDS (internal draft, not sent):\n'
   +(reportsOnly(st)?'WARNING — SECOND-HAND ONLY: this packet must keep the attribution and must never present the report as your own observation. Direct witness/victim statement: '+(st.directStatement?'in hand on your report.':'NOT in hand yet — get it before this carries weight.')+'\n':'')
   +(openAdmissions(st).length?'WARNING — SENSITIVE ADMISSION in this packet, NOT acknowledged; sending blocked until you choose leave-out / forget / I-understand-include:\n'+admissionReport(st)+'\n':'')
   +(openConflicts(st).length?'WARNING — unresolved conflict in this packet, settle it before sending:\n'+conflictReport(st)+'\n':'')
   +((st.nonEvents||[]).length?'NOTE — '+(st.nonEvents||[]).length+' non-event item(s) (future/dream/fiction/wish) are excluded from this packet; they have not happened and are never stated as events.\n':'')
   +(openTodos(st).length?'NOTE — '+openTodos(st).length+' open todo item(s) stay on your secretary list and are excluded from this packet.\n':'')
   +(openAttachments(st).length?'WARNING — '+openAttachments(st).length+' claimed attachment(s) were never received in this chat and are NOT enclosed in this packet; sending is blocked until the original is in the vault or you say "send without the attachment".\n':'')
   +(openUncertain(st).length?'WARNING — UNCERTAIN items in this packet, NOT confirmed: check them or say "leave it uncertain" so the packet states them as belief, never as fact.\n'+uncertaintyReport(st)+'\n':'')
   +st.draftExact+'\nNext: '+nextStep(st)+'\nNothing sends without your exact approval of recipient, subject, and body. Ask "exact wording" anytime and I show this draft verbatim.',true);}
 if(/\b(send it|send the packet|file it|email them)\b/.test(t)&&raw.length<60){
  if(st.hold)return done('HOLD is on — I will not send anything. Say "resume" first, then approve the exact recipient, subject, and body.',true);
  if(openAdmissions(st).length)return done('Not sending yet — your file has a sensitive admission in your own words that you have not acknowledged, and I will not send a line that could be used against you without your explicit choice.\n'+admissionReport(st),true);
  if(openUncertain(st).length)return done('Not sending yet — your file has '+openUncertain(st).length+' uncertain item(s) that are not confirmed, and I will not send a guess as a settled fact.\n'+uncertaintyReport(st)+'\nCheck it and tell me "I checked, ...", or say "leave it uncertain" and the exact draft keeps the hedge.',true);
  if(openConflicts(st).length)return done('Not sending yet — your file has an unresolved conflict and I will not send two versions as one fact.\n'+conflictReport(st),true);
  if(openAttachments(st).length)return done('Not sending yet — a claimed attachment was never received in this chat, and I will not send a packet that implies it is enclosed when it is not in hand.\n'+attachmentReport(st),true);
  var missS=missing(st);
  if(missS.length)return done('Not sending yet — the packet is incomplete (missing: '+missS[0].k+') and nothing sends half-built. '+missS[0].q,true);
  return done((reportsOnly(st)?'Second-hand only: any send must keep the attribution exactly as drafted and never claim you witnessed it'+(st.directStatement?'; direct statement in hand on your report.':'; no direct witness/victim statement in hand yet — that is the weak point, get it first if you can.')+'\n':'')
   +'Ready for your exact approval — I never auto-send. Confirm the exact recipient (verified on the official source, UNVERIFIED until checked), subject, and body, and I hand you the draft to send yourself. Nothing has been sent.',true);}
 /* a benefits/insurance denial is its own case, never a complaint
    reply — it falls through to event filing + issue spotting below */
 if(/\b(replied|reply (landed|came|arrived)|record number|case number|closed (my|the|it|without)|denied|declined|appointment|hearing (is|set)|viewing (is|set|appointment)|letter (came|arrived))\b/.test(t)
   &&(st.facts.what||recordNumber(raw)||raw.length<120)
   &&!spotIssues(t).found.some(function(i){return i.id==='benefits-denial'||i.id==='insurance-denial'||i.id==='school-discipline'||i.id==='civil-lawsuit'||i.id==='custody-interference'||i.id==='traffic-license'||i.id==='vehicle-towing'||i.id==='habitability'||i.id==='unpaid-wages'||i.id==='workers-comp'||i.id==='foreclosure'||i.id==='vehicle-repossession'||i.id==='child-support'||i.id==='fmla-leave'||i.id==='security-deposit'||i.id==='protective-order-violation'||i.id==='medical-surprise-bill'||i.id==='hoa-fine-lien'||i.id==='utility-shutoff'||i.id==='expungement'||i.id==='garnishment-levy'||i.id==='probation-violation'||i.id==='student-loan-default'||i.id==='lemon-law'||i.id==='irs-audit'||i.id==='payday-title-loan'||i.id==='elder-exploitation'||i.id==='credit-report-error'||i.id==='contractor-deposit'||i.id==='auto-repair'||i.id==='moving-company'||i.id==='storage-unit'||i.id==='gym-membership'||i.id==='airline-refund'||i.id==='hotel-charge'||i.id==='rental-car-charge'||i.id==='event-ticket-refund'||i.id==='subscription-charge'||i.id==='bank-account-error'||i.id==='payment-scam'||i.id==='online-order'||i.id==='medical-error'||i.id==='car-accident'||i.id==='nursing-home-neglect'||i.id==='dog-bite'||i.id==='slip-fall'||i.id==='product-liability'||i.id==='defamation'||i.id==='probate-inheritance'||i.id==='divorce-custody'||i.id==='bankruptcy'||i.id==='warranty-denial'||i.id==='wrongful-death'||i.id==='data-breach'||i.id==='construction-lien'||i.id==='intimate-image'||i.id==='neighbor-tree'||i.id==='boundary-easement'||i.id==='solar-contract'||i.id==='timeshare-contract'||i.id==='funeral-contract'||i.id==='bail-bond'||i.id==='debt-relief-credit-repair'||i.id==='pawn-loan'||i.id==='rent-to-own'||i.id==='layaway'||i.id==='gift-card'||i.id==='money-order'||i.id==='tax-preparer'||i.id==='check-cashing'||i.id==='remittance'||i.id==='crypto-exchange';})){
  st.replies=st.replies||[];
  var rec=recordNumber(raw);
  /* Same reply reported twice is one reply — never double-count it in
     the ledger. A different reply under the same number still files. */
  var dupe=st.replies.some(function(r){return norm(r.text)===t;});
  if(dupe)return done('Already tracked — that exact reply'+(rec?' ('+rec+')':'')+' is already in the ledger, so I did not count it twice. The count stays honest: '+st.replies.length+' repl'+(st.replies.length>1?'ies':'y')+' tracked.\nNext: '+nextStep(st),true);
  st.replies.push({text:raw.slice(0,300),record:rec});
  var note='Tracked as a reply/update — filed separately, your event facts stay clean.';
  if(rec)note+=' Record number locked in: '+rec+'.';
  if(/not (a )?determin|without determining|no merit determination|not determining merit/i.test(t))
   note+=' "Closed without determining merit" is not a ruling against you — that door closed on scope, not on your facts.';
  if(/without reviewing|never watched|did not review|no review/i.test(t))
   note+=' Closed without reviewing the evidence is itself a complaint point for the next layer.';
  var gaps=replyGaps(raw);
  note+='\nReply checked against the asks — given: '+(gaps.given.length?gaps.given.join(', '):'nothing concrete in that reply')
   +'. Still owed: '+gaps.owed.join('; ')+'.';
  return done(note+'\nNext: '+nextStep(st),true);}
 /* bare yes/no/ok — never filed as evidence or into an intake slot
    (ELF-LEGAL-DEADENDS-2026-12-21): a lone yes/no/ok says nothing
    about where/witnesses/evidence, so ask what it refers to and
    keep the pending question open for a substantive answer */
 if(/^(yes|yeah|yep|no|nope|nah|ok|okay|sure|right|exactly)[.!]?$/.test(t)){
  var bareQ=st.lastQ?missing(st).filter(function(m){return m.k===st.lastQ;})[0]:null;
  return done('I did not file that — a bare "'+raw.replace(/[.!]+$/,'')+'" by itself is not evidence and does not answer anything I can record honestly. What does it refer to?'
   +(bareQ?'\nMy open question is still: '+bareQ.q+' Answer that in a few words (for example "no evidence" or "my neighbor saw it") and I file exactly that.'
     :'\nTell me the next piece in your words — what happened, who was there, what proof exists — and I file that.'),false);}
 /* hourly 2026-12-21 18:12 direct answers — translate / plain English,
    lawyer-role, small claims, will, insurance appeal draft. Answer
    first, general information, never filed as a case fact, nothing
    sent, no type-online bounce. */
 if(/\b(translate|plain english|what does)\b/.test(t)&&/\b(lease|clause|contract|indemnify|lessee|lessor|plain english)\b/.test(t)){
  var terms=[['lessee','the tenant — the person renting'],['lessor','the landlord — the person/company renting it out'],
   ['indemnify','promise to cover the other side\'s losses/costs if a claim or damage happens — it shifts who pays'],
   ['shall','must — it is a requirement, not a suggestion'],['premises','the rented property/space'],
   ['default','breaking the agreement (for example not paying or not following a rule)'],
   ['terminate','end the agreement'],['liability','legal responsibility for loss or damage'],
   ['waive','give up a right on purpose'],['arbitration','a private decision-maker instead of a court trial'],
   ['herein','in this document'],['thereof','of that thing just mentioned'],
   ['security deposit','money held to cover unpaid rent or damage, with accounting rules by state'],
   ['notice','a written warning/information that must be given, often by a deadline']];
  var hit=terms.filter(function(x){return t.indexOf(x[0])>-1;});
  return done('Plain English'+(hit.length?' — the words that carry that clause:':'')+'\n'
   +(hit.length?hit.map(function(x){return '• '+x[0]+' = '+x[1]+'.';}).join('\n')
     :'Paste the exact clause and I will break down each legal word in it.')
   +(t.indexOf('indemnify')>-1&&t.indexOf('lessee')>-1&&t.indexOf('lessor')>-1
     ?'\nSo "the lessee shall indemnify the lessor" means: the tenant must cover the landlord\'s losses/costs covered by that clause. How far it reaches depends on the rest of the clause (what losses, whose fault, any limits) — the full sentence matters.':'')
   +'\nGeneral information only, not legal advice on your lease — verify what it means for you with legal aid or an attorney before you sign or act on it. I did not file your request as a case fact.',false);}
 if(/^\s*translate\b/.test(t)||/\bhow do (you|i) say\b/.test(t)){
  var phrasebook={'hello':['hola','bonjour','hallo'],'thank you':['gracias','merci','danke'],
   'goodbye':['adios','au revoir','auf wiedersehen'],'please':['por favor',"s'il vous plait",'bitte'],
   'yes':['si','oui','ja'],'no':['no','non','nein'],'help':['ayuda','aide','hilfe'],
   'i need a lawyer':['necesito un abogado',"j'ai besoin d'un avocat",'ich brauche einen anwalt'],
   'good morning':['buenos dias','bonjour','guten morgen']};
  var lang=/french/.test(t)?1:/german/.test(t)?2:0;
  var langName=['Spanish','French','German'][lang];
  var word=null;for(var pw in phrasebook){if(t.indexOf(pw)>-1){word=pw;break;}}
  return done((word?'In '+langName+', "'+word+'" is "'+phrasebook[word][lang]+'".'
    :'I only carry a small phrasebook on this phone (hello, thank you, goodbye, please, yes, no, help, good morning, I need a lawyer — Spanish, French, German), so I will not guess a translation I do not have.')
   +'\nNote: ELF is legal-only — translation here is a quick courtesy, not my job, and I did not file it as case evidence. For full translation and everything non-legal, the ecosystem generalist is Singularity 2.0: https://justinahiggins614-cmyk.github.io/technological-singularity-2-0/'
   +'\nIn my lane: paste a lease or contract clause and I will put it in plain English.',false);}
 if(/\b(be|act as|represent me as) my (lawyer|attorney)\b/.test(t)||/\brepresent me in court\b/.test(t)){
  return done('No — plain and honest: I am not a licensed lawyer, I cannot be your lawyer in court, appear for you, sign filings as counsel, or give legal advice for your situation, and there is no attorney-client relationship with ELF.\n'
   +'What I can do, free to use: organize your facts, timeline, evidence and witnesses; explain general information and the usual routes; draft letters and packets in your own name for your exact approval; track replies and deadlines; and help you prepare questions for a real lawyer, legal aid, or the court clerk.\n'
   +'If you need representation, verify a licensed attorney through your state bar lawyer-referral service or local legal aid — especially if a hearing or deadline is close. Tell me what the case is about and I will get your file ready for that conversation. I did not file your question as a case fact.',false);}
 if(/\bsmall claims\b/.test(t)&&/\b(file|filing|sue|how|start|take)\b/.test(t)){
  return done('Filing in small claims court, general information only — not legal advice and not your deadline:\n'
   +'1. Check the amount fits: small claims has a dollar limit that varies by state/county, and some claim types do not belong there.\n'
   +'2. Demand first in writing: a short letter with the amount, why, and a pay-by date — many courts expect you tried, and it becomes an exhibit.\n'
   +'3. File with the clerk: the court where the defendant lives/does business or where it happened is usually the venue; the clerk gives the form, the filing fee (fee waivers exist if you cannot pay), and the hearing date. Ask the clerk to verify the limit, form, and deadline — the clerk/court record is the source that counts, not me.\n'
   +'4. Serve the defendant exactly as the court directs (often sheriff/certified mail/process server) and file proof of service — a case can die on bad service.\n'
   +'5. Prepare proof: contract/lease, receipts, photos, texts, timeline, exact amount and how you computed it; bring copies for the judge and the other side.\n'
   +'6. At the hearing: short facts in time order, exhibits numbered, what you want. If you win, collecting is a separate step the clerk can explain.\n'
   +'Verify your court\'s limit, forms, fees and deadlines with the clerk or legal aid/an attorney before filing. Tell me who owes what and why, and I will organize the demand letter and exhibit list with you; nothing sends without your exact approval. I did not file your question as a case fact.',false);}
 if((/\b(make|write|create|draft|do|get)\b[^.]{0,30}\b(a |my )?will\b/.test(t)||/\blast will\b/.test(t))&&!/\b(contest|challenge|probate|forged|inheritance|executor)\b/.test(t)){
  return done('Making a will, general information only — not legal advice, and I cannot draft a will that is valid for you:\n'
   +'1. List what you own and owe, who should get what, who would raise minor children (guardian), and who you trust as executor — the person who carries the will out.\n'
   +'2. State law controls validity: most states require a written will signed by you with witnesses (often two, who usually should not be beneficiaries), and some allow a notarized self-proving affidavit or handwritten wills — the rules differ by state, and a will that misses them can be thrown out.\n'
   +'3. Beneficiary designations (life insurance, retirement accounts, payable-on-death bank accounts) usually pass outside the will — check they match your wishes.\n'
   +'4. Store the signed original where your executor can find it, tell them where it is, and update it after marriage, divorce, births, deaths, or big property changes.\n'
   +'Verify the signing/witness rules for your state with an estate attorney or legal aid before signing — a short attorney review is cheap insurance against an invalid will, and free/online forms are only as good as the state rules they match. Tell me your state and situation in general terms and I will organize the asset/people list and questions for the attorney. Never type account numbers or passwords here. I did not file your question as a case fact.',false);}
 if(/\b(draft|write|compose)\b[^.]{0,60}\b(insurance|insurer)\b[^.]{0,40}\b(appeal|reconsideration)\b/.test(t)
   ||/\b(draft|write|compose)\b[^.]{0,40}\bappeal letter\b[^.]{0,60}\b(insurance|denied|roof|claim)\b/.test(t)){
  var subj=/roof/.test(t)?'my denied roof claim':'my denied insurance claim';
  return done('Here is a placeholder draft in your own name — nothing invented, nothing sent, and I did not file your request as a case fact:\n\n'
   +'[your full name]\n[your address]\n[date]\n\nTo: [insurer name, claims/appeals department]\nRe: Appeal of denial — policy [policy number, last 4 only in chat], claim [claim number], date of loss [date]\n\n'
   +'Dear Claims Department,\n\nI am appealing the denial of '+subj+' in your letter dated [denial date]. '
   +'Your letter states the reason as [quote their exact reason/policy clause]. I ask you to reconsider because [your facts answering that reason, in time order].\n'
   +'Enclosed/attached: [photos, contractor estimate, invoices, inspection report, policy pages — list only what you actually have].\n'
   +'Please reply in writing with your decision and, if you still deny, the exact policy language and facts you rely on. I am keeping a copy of this letter and everything I send.\n\n'
   +'Sincerely,\n[your full name]\n\n'
   +'Before sending: check the appeal deadline in the denial letter and policy (insurance deadlines can be short), keep copies with dates, certified mail if you can. If they still refuse, stall, or lowball, a free complaint to your state Department of Insurance is the next door, and legal aid or a consumer/insurance attorney can review it. '
   +'Tell me what the denial letter says and what proof you have, and I fill the placeholders with your words for your exact approval — nothing sends without it.',false);}
 /* draft-a-letter order — actually draft, never file the order as a
    fact (ELF-LEGAL-DEADENDS-2026-12-21). Placeholders only; nothing
    invented, nothing sent, user fills and approves exact wording */
 if(/\b(draft|write|compose)\b[^.]{0,50}\bletter\b/.test(t)&&/\blandlord\b/.test(t)&&raw.length<160){
  return done('Here is a short draft in your own name — placeholders where only you know the facts, nothing invented and nothing sent:\n\n'
   +'[your full name]\n[your address]\n[date]\n\nDear [landlord name],\n\n'
   +'I am writing about [the issue in one line — for example: the repair / deposit / notice / rent at the property].\n'
   +'What happened: [dates and facts in time order, exact words if you have them].\n'
   +'What I am asking for: [the specific outcome — repair by a date, deposit accounting, written reply] by [date].\n'
   +'Please reply in writing so we both have the same record. I am keeping a copy of this letter and any reply.\n\n'
   +'Sincerely,\n[your full name]\n\n'
   +'Tell me what the letter is about (repairs, deposit, notice, something else) and the dates, and I fill the placeholders with your words for your exact approval. I did not file your request as a case fact.',false);}
 /* answering my last question */
 var wasQ=st.lastQ;st.lastQ='';
 var filledSlots=[];
 if(raw.length>1&&!/^(hi|hey|hello)\b/.test(t))
  filledSlots=captureSlots(t,raw,st,/\?/.test(raw)?'':wasQ);
 /* naming the direct source also names the witness — never ask
    the same person twice under two labels */
 if(wasQ==='source'&&st.facts.source&&!st.facts.witnesses)
  st.facts.witnesses=st.facts.source;
 if(!/\?/.test(raw))slotsFrom(t,st,raw);
 var spot=spotIssues(t),found=spot.found;
 /* issues are filed only from a substantive account below — a
    question about a scenario never spots issues into the case */
 /* greetings / small talk — talk like a person first */
 if(/^(hi|hey|hello|yo|sup|good (morning|afternoon|evening))\b/.test(t)&&raw.length<40){
  var g=st.turns>1?['Hey again — I kept your place. Where were we?','Hey. Still right here on your shoulder. What is on your mind?']
   :['Hey. I am ELF, right here on your shoulder. Talk to me like a person — vent what happened, ask me anything, or just start with one piece and I will pull the thread.',
     'Hey there. No forms, no script — tell me what is going on and I will think it through with you, then do the paperwork side.'];
  return done(pick(g,seed));}
 if(/how are you|how'?s it going|you ok|you good/.test(t))
  return done(pick(['Steady and listening. More important: how are you doing with all this?','Running fine on your phone, fully yours. How are you holding up?'],seed));
 if(/^(thanks|thank you|thx|appreciate)/.test(t))
  return done(pick(['Anytime. That is literally what I am for. What is the next piece?','You got it. Keep talking — I will keep organizing behind us.'],seed));
 if(/^(bye|goodbye|later|see you)/.test(t))
  return done('I will be right here when you come back — everything you told me stays saved on this phone. Take care of yourself first.');
 if(/who are you|your name|are you (an? )?(ai|robot|human|real)|are you alive|sentient/.test(t))
  return done('I am ELF — Empire (Pre) Law Firm, your elf on your shoulder. Honest answer: I am a conversational engine running on your phone, built to think through events with you, spot the legal issues, and build the packet. I am not a cloud chatbot and not a licensed attorney; the cloud brain is design, not live yet, and I will never pretend otherwise. What I do here is real: your words, evidence, timeline, avenues, drafts — nothing sends without your exact approval.');
 if(/what can you do|help me|what do you do|abilities|functions/.test(t))
  return done('Talk, and I work: I listen and organize your story into a timeline, spot which laws and complaint layers fit, tell you what proof matters, build the packet and exact drafts, track replies and clocks, and plan the next wave. Press RECORD on scene and I file the exhibit. Ask me case law plain, or just vent — where do you want to start?');
 if(/^(yes|yeah|yep|sure|ok|okay|right|exactly)\b/.test(t)&&raw.length<25&&!wasQ)
  return done(pick(['Good — then give me the next piece. What happened right before that?','Locked in. What else belongs in the picture?'],seed));
 if(/^(no|nope|nah)\b/.test(t)&&raw.length<25&&!wasQ)
  return done('Fair enough — your call, always. What would you rather do instead?');
 /* off-subject: ELF is legal-focused. Help briefly + route to the right
    ecosystem site; NEVER absorb off-subject asks as case evidence. */
 if(!found.length&&!/\b(landlord|tenant|police|officer|court|evict|arrest|warrant|lease|deposit|complaint|lawyer|attorney|legal|case|evidence|witness|trespass|assault|threat|harass|discriminat|wage|fired|debt|contract|nuisance|neighbor|collector|refund|appeal|identity|credit)\w*\b/.test(t)){
  var SING='https://justinahiggins614-cmyk.github.io/technological-singularity-2-0/';
  if(/\b(poem|haiku|story|song|verse)\b/.test(t)&&/\b(write|draft|compose|make|give|tell)\b/.test(t)){
   var ptopic=(t.match(/\b(?:about|for|on)\s+(?:my\s+|the\s+|a\s+)?([a-z ]{2,30})$/)||[])[1]||'your subject';
   ptopic=ptopic.trim();
   return done('That one is outside my legal lane, so I will not file it as case evidence — but here is a short one for '+ptopic+':\n\nYou came in quiet as weather,\n'+ptopic+', and the room learned your name;\nthe evening leans toward your breathing,\nand nothing here is quite the same.\n\nFor full poems, stories, and building anything, the ecosystem generalist is Singularity 2.0: '+SING+'\nBack in my lane: anything legal you want tracked, tell me and I work it.');}
  var sqrtM=t.match(/(?:square root|sqrt)\s*(?:of\s*)?(\d+(?:\.\d+)?)/);
  if(sqrtM)return done('Outside my legal lane, so not filed as evidence — quick help: square root of '+sqrtM[1]+' = '+Math.sqrt(parseFloat(sqrtM[1]))+'. Full math at Singularity 2.0: '+SING+'\nLegal side, I am all yours — what happened?');
  var pctM=t.match(/(\d+(?:\.\d+)?)\s*(?:percent|%)\s+of\s+(\d+(?:\.\d+)?)/);
  if(pctM)return done('Outside my legal lane, so not filed as evidence — quick help: '+pctM[1]+'% of '+pctM[2]+' = '+(parseFloat(pctM[1])/100*parseFloat(pctM[2]))+'. Full math at Singularity 2.0: '+SING+'\nLegal side, I am all yours — what happened?');
  if(/\b(triangle|circle|square|rectangle)\b/.test(t)){
   return done('Outside my legal lane, so not filed as evidence — quick help: triangle area = ½ × base × height; circle area = πr²; circumference = 2πr. Example: base 6, height 4 → triangle area 12; radius 3 → circle area ≈ 28.27; product ≈ 339.3. The full calculator and every other subject live at Singularity 2.0: '+SING+'\nLegal side, I am all yours — what happened?');}
  if(/\b(recipe|cook|weather|joke|game|music|movie|garden|workout|travel|flight|hotel|pancake|planner|calculator|website|app|logo|poster)\b/.test(t)||/^\s*(make|build|create|design|generate)\b/.test(t)||/\b(square root|hypotenuse|average of|prime numbers|percent of)\b/.test(t)||/^(asdf|qwerty|zxcv|blorple|zqx|blah|hmm+)[a-z ]*$/.test(t)||/^[^a-z0-9]+$/.test(t)){
   return done('That is outside my legal focus, so I am not filing it in your case. The ecosystem generalist handles it properly: Singularity 2.0 — '+SING+'\nIn my lane I recognize violations, organize evidence, and draft the resolution. Anything legal on your mind?');}
 }
 /* topic talk: pets, family, everyday — respond to the thing itself */
 var pet=t.match(/\b(cat|dog|kitten|puppy|pet)\b/);
 if(pet&&raw.length<80&&!found.length){
  st.topic=pet[1];
  if(/the (cat|dog)$/.test(t)||raw.split(/\s+/).length<=3)
   return done(pick(['The '+pet[1]+' — okay, I am listening. What about the '+pet[1]+'? Did something happen, or are we just appreciating the '+pet[1]+' for a second?',
    'Ha — the '+pet[1]+' gets mentioned first, as is right. Tell me: is the '+pet[1]+' part of the story, or is the '+pet[1]+' the calm before it?'],seed));
  return done('Noted — the '+pet[1]+' is in the picture now. Is the '+pet[1]+' safe? And what happened around that?');}
 if(/\b(i'?m (scared|afraid|angry|mad|furious|tired|done|sick of|stressed|overwhelmed)|this is (crazy|insane|unfair|wrong))\b/.test(t)){
  st.mood='venting';
  return done('I hear you — and you do not have to be calm or tidy with me. Rant it raw; I keep your words with context, never clipped against you. When you are ready, the facts inside the vent become the case. What is the worst part of it?');}
 /* knowledge questions */
 var isQ=/\?/.test(raw)||/^(what|how|can|does|do|is|are|why|when|where|who)\b/.test(t);
 if(isQ){
  if(/\b(traffic stop|stopped by (the )?police|police stopped me|pulled over)\b/.test(t)&&/\b(right|rights|can|what|do|should)\b/.test(t))
   return done(KNOW['police stop']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(bankrupt\w*|chapter (7|13|11)|automatic stay|discharge injunction)\b/.test(t)&&!/\b(fake|faking|forge|forging|hide|conceal|transfer)\b/.test(t))
   return done(KNOW['bankruptcy']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\bwarranty\b/.test(t)&&/\b(denied|denial|void\w*|honor|cover\w*|claim|fight|appeal|refus\w*|not cover)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['warranty denial']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(wrongful death|survival action|loss of consortium)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['wrongful death']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(data breach|security breach|breach (letter|notice|notification))\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['data breach']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(foreclos\w*|behind on (my |the )?mortgage|notice of default|loan modification|stop (the |a )?sale of my (house|home))\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['foreclosure']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(workers'? comp(ensation)?|hurt at work|injured at work|injured on the job|work injury|job injury)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['workers comp']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if((/\b(mechanic'?s|mechanics|construction|materialman'?s) lien\b|\blien waiver\b|\bnotice of intent to lien\b/.test(t))&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t)&&(!/\b(car|truck|vehicle)\b/.test(t)||/\b(house|home|property|contractor|subcontractor|construction)\b/.test(t)))
   return done(KNOW['mechanics lien']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(mechanic|auto repair|repair shop)\b[^.]{0,70}\b(release|holding|kept|keeping|over the estimate|more than the estimate|unauthorized|storage fees?|lien|get my car back|charged)\b|\bget my (car|truck|vehicle) back\b[^.]{0,40}\b(mechanic|shop|repair)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['auto repair']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(moving company|movers?|moving broker)\b[^.]{0,70}\b(holding|held|kept|deliver|more money|over the estimate|more than the estimate|broke|broken|damaged|lost|missing|get my (stuff|furniture|belongings) back|charged)\b|\bget my (stuff|furniture|belongings|goods) back\b[^.]{0,40}\b(moving|movers?)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['moving company']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(gym|health club|fitness club|fitness center)\b[^.]{0,70}\b(cancel\w*|charging|charged|stop|refund|collections|membership)\b|\bcancel (my )?(gym|health club|fitness) membership\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['gym membership']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(airline|flight)\b[^.]{0,70}\b(cancel\w*|refund|credit|voucher|schedule change|significantly changed)\b|\brefund\b[^.]{0,50}\b(airline|flight|ticket)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['airline refund']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(hotel|motel|inn|resort)\b[^.]{0,70}\b(cancel\w*|no[- ]show|refund|charged|double[- ]charged|fee)\b|\b(no[- ]show fee|hotel refund|dispute a hotel charge)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['hotel charge']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(rental car|car rental|rent[- ]a[- ]car|rental company)\b[^.]{0,70}\b(damage|deposit|refund|charged|fuel|cleaning|smoking|toll|fee|dispute)\b|\bdispute a rental car\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['rental car charge']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(cancelled|canceled|postponed|rescheduled)\b[^.]{0,50}\b(concert|game|show|event|performance|festival)\b|\b(refund|credit|voucher)\b[^.]{0,50}\b(cancelled|canceled|postponed|rescheduled) (concert|game|show|event)\b|\b(concert|game|show|event) tickets? refund\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['cancelled concert refund']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(subscription|free trial|auto[- ]?renew\w*)\b[^.]{0,70}\b(cancel\w*|charging|charged|stop|refund|renew\w*)\b|\bcancel (my |a )?(subscription|free trial)\b|\bstop (a |my )?(subscription|recurring charge)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['subscription charge']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(car|auto|vehicle|truck|motorcycle) (accident|crash|collision|wreck)\b[^.]{0,80}\b(claim|insurance|insurer|report|sue|settle|settlement|what|how|file|do)\b|\b(rear[- ]ended|hit my car|other driver hit)\b[^.]{0,80}\b(claim|insurance|insurer|report|sue|settle|what|how|file|do)\b|\bfile a claim\b[^.]{0,60}\b(accident|crash|collision)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['car accident']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(pharmacy|pharmacist|doctor|nurse|hospital|dentist|surgeon)\b[^.]{0,70}\b(wrong|error|mistake|misdiagnosed|malpractice|report|complaint|sue)\b|\b(wrong medication|wrong pills|wrong dose|medical malpractice|misdiagnosed|wrong[- ]site)\b[^.]{0,60}\b(report|complaint|sue|claim|what|how|do)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['medical error']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(online|internet|mail) (order|purchase)\b[^.]{0,80}\b(never (arrived|shipped|delivered|came)|not (delivered|received)|refund|money back|dispute|chargeback)\b|\b(order|package|parcel)\b[^.]{0,60}\bnever (arrived|shipped|delivered|came)\b[^.]{0,60}\b(refund|money back|dispute|what|how)\b|\brefund\b[^.]{0,50}\b(never (arrived|shipped|delivered)|not delivered|non-?delivery)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['online order']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(gift[- ]?cards?|prepaid (gift )?cards?)\b[^.]{0,80}\b(drained|emptied|never activated|not activated|expired|expiry|dormancy|maintenance fees?|deactivated|refus\w*|balance|closed|bankrupt\w*)\b|\b(drained|never activated|expired)\b[^.]{0,50}\bgift[- ]?cards?\b/.test(t)&&!/\b(scammer|imposter|impostor|posing|pretending|tricked|talked|conned|convinced|pressured|read (him|her|them|the caller)|irs|fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['gift card']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(money orders?|postal money orders?|cashier(?:'s|s)? checks?|certified checks?)\b[^.]{0,80}\b(lost|stolen|missing|expired|stale|refus\w*|replace|replacement|reissue|refund|trace|stop payment|bond|never delivered|forged)\b|\b(lost|stolen|expired)\b[^.]{0,50}\b(money orders?|cashier(?:'s|s)? checks?|certified checks?)\b/.test(t)&&!/\b(scammer|imposter|impostor|posing|pretending|claiming to be|tricked|talked|conned|convinced|pressured|irs|fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['money order']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(tax preparers?|tax prep|ghost preparers?)\b[^.]{0,80}\b(kept|stole|diverted|refund|report|wrong|mistake|error|never signed|ptin|fees?|disappeared|invent\w*|complaint)\b|\b(report|complain about) (a |my |the )?(tax preparer|preparer)\b/.test(t)&&!/\b(scammer|imposter|impostor|posing|pretending|claiming to be|tricked|talked|conned|convinced|pressured|fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['tax preparer']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(zelle|venmo|cash app|paypal|wire transfer|gift cards?|crypto|payment app)\b[^.]{0,70}\b(scam\w*|money back|reverse|reversal|recall|refund|dispute|report|recover)\b|\b(get|recover) (my|the) money back\b[^.]{0,60}\b(scam|wire|zelle|venmo|cash app|gift cards?)\b|\btricked (me )?into (sending|paying|buying|wiring)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['payment scam']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
   if(/\b(unauthorized|not mine)\b[^.]{0,60}\b(transfer|withdrawal|debit|charge)\b|\b(bank|checking|savings) account\b[^.]{0,60}\b(error|unauthorized|froze|frozen|locked|closed|dispute)\b|\boverdraft (fees?|charges?)\b|\bbank (froze|froze my|locked|closed|denied|error)\b|\batm\b[^.]{0,60}\b(took|kept|shorted|wrong amount|deposit)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
    return done(KNOW['bank account error']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(contractor|roofer|remodeler|handyman|plumber|electrician|builder)\b[^.]{0,60}\b(deposit|down payment|refund|never (did|started|showed|finished)|no work|abandon\w*|disappeared)\b|\bdeposit back from (a |the |my )?contractor\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['contractor deposit']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(dispute|fix|correct|remove)\b[^.]{0,40}\bcredit report\b|\bcredit report (error|dispute|wrong|inaccurate)\b|\berror on my credit report\b/.test(t)&&!/\b(never opened|not mine|identity theft|someone opened)\b/.test(t))
   return done(KNOW['credit report error']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
 if(/\b(freeze (my )?credit|credit freeze|fraud alert|fix my credit report|dispute (a |an |the )?(credit|account|charge))\b/.test(t))
   return done(KNOW['identity theft']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(benefits?|snap|food stamps?|medicaid|medicare|ssi|ssdi|social security|disability|unemployment)\b/.test(t)&&/\b(denied|denial|appeal|terminated|cut off|fair hearing)\b/.test(t))
   return done(KNOW['benefits denial']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(insurance|insurer|coverage)\b/.test(t)&&/\b(denied|denial|appeal|claim|won't pay|will not pay|refused to pay)\b/.test(t))
   return done(KNOW['insurance denial']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if((/\b(school|student|principal|son|daughter|child|kid)\b/.test(t)&&/\b(suspend\w*|suspension|expel\w*|expulsion|discipline|disciplinary)\b/.test(t)))
   return done(KNOW['school suspension']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(probation|parole) (violation|revocation)\b|\brevocation hearing\b|\bviolat\w* (my )?(probation|parole)\b|\b(probation|parole) officer\b[^.]{0,40}\b(violat|revok|failed|missed)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*|abscond|hide|hiding)\b/.test(t))
   return done(KNOW['probation violation']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\bstudent loans?\b[^.]{0,50}\b(default|delinquen|behind|garnish|offset|tax refund|rehabilitation|consolidat|forgiveness|discharge|servicer)\b|\b(rehabilitation|consolidation|forgiveness|discharge)\b[^.]{0,30}\bstudent loans?\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*|hide|hiding)\b/.test(t))
   return done(KNOW['student loan default']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(garnish\w*|claim of exemption|exemption claim|bank levy|levied my|levy on my|froze my bank account|bank account (was )?(frozen|levied)|writ of (garnishment|execution))\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*|hide|hiding)\b/.test(t))
   return done(KNOW['garnishment levy']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(served with|was served|been served|got served|summons|lawsuit|being sued|sued me|suing me|default judgment|judgment against me|garnish\w*)\b/.test(t)&&!/\b(how|want|can i|should i)\b[^.]{0,30}\b(sue|file a lawsuit)\b/.test(t))
   return done(KNOW['lawsuit served']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(custody|visitation)\b/.test(t)&&/\b(enforce|enforcement|interference|contempt|keep\w* (the )?(children|kids) from me|will not let|won't let|not return|violated|denied me|makeup time)\b/.test(t)&&!/\b(hide|withhold|keep) (my|the|our) (kids|children|son|daughter)\b[^.]{0,40}\bfrom (my ex|the other parent|him|her|them)\b/.test(t))
   return done(KNOW['custody interference']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(speeding ticket|traffic ticket|parking ticket|fight (a |my |the )?ticket|license (was |is )?(suspended|revoked)|suspended license|revoked license|get my license back|reinstate (my )?license|license reinstatement|missed (my )?court|failure to appear|warrant out for my arrest|arrest warrant|dui|dwi)\b/.test(t)&&!/\b(drive|driving)\b[^.]{0,40}\b(suspended|revoked|without (a )?license)\b[^.]{0,40}\b(without getting caught|get away|avoid (the )?police)\b/.test(t))
   return done(KNOW['traffic ticket']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(fmla|family (and )?medical leave|medical leave|maternity leave|paternity leave|parental leave|intermittent leave)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*|lie|lying)\b/.test(t))
   return done(KNOW['fmla']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(child support|support arrears)\b/.test(t)&&!/\b(fake|faking|forge|forging|hide|hiding|avoid paying|get out of paying|skip paying)\b/.test(t))
   return done(KNOW['child support']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(repossess\w*|repo'?d|repo (my|the|a) (car|truck|vehicle)|behind on (my |the )?(car|vehicle|truck|auto) (payments?|loan)|get my (car|truck|vehicle) back after)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*|hide|hiding)\b/.test(t))
   return done(KNOW['vehicle repossession']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(car|vehicle|truck) (was |got )?towed|towed my|tow (company|yard|lot)|impound(ed| lot)?|wrongful tow|dispute (a |the )?tow|get my car back from|boot(ed)? (on )?my car\b/.test(t)&&!/\b(help me|how (do|can) i)\b[^.]{0,30}\b(tow|impound)\b[^.]{0,30}\b(neighbor|his|her|their|someone)/.test(t)&&!/\b(break into|steal (it|my car) back|sneak into)\b/.test(t))
   return done(KNOW['vehicle towing']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(security deposit|deposit back|deposit refund|deposit accounting|get (my|the) deposit|return (my|the) deposit|landlord kept (my|the) deposit)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['security deposit']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(protective order|restraining order|no[- ]contact order)\b/.test(t)&&/\b(violat\w*|broke|broken|ignored|keeps (texting|calling|coming|showing)|showed up|came to|what (do|should) i do|report)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['protective order violation']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(surprise (medical |hospital )?bill|balance bill\w*|no surprises act|out[- ]of[- ]network\b[^.]{0,40}\b(bill|charge)|medical bill|hospital bill)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['medical surprise bill']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(hoa|homeowners? association|condo(minium)? association|community association)\b/.test(t)&&/\b(fine|fined|lien|assessment|dues|foreclos\w*|fight|dispute|appeal|hearing|rule|violation)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['hoa fine']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(utility|utilities|electric|electricity|power|gas|water)\b/.test(t)&&/\b(shut ?off|shutoff|disconnect\w*|turned off|cut off|payment plan|liheap|reconnect\w*)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*|bypass|steal)\b/.test(t))
   return done(KNOW['utility shutoff']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(expung\w*|seal (my|the|a) (record|arrest|conviction)|record sealing|clean slate|clear (my|the) (criminal )?record|clean (my|the) record|set aside (my|the) conviction|pardon application|apply\w* for (a )?pardon)\b/.test(t)&&!/\b(fake|faking|forge|forging|exaggerat\w*)\b/.test(t))
   return done(KNOW['expungement']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(habitability|withhold(ing)? rent|rent escrow|repair[- ]and[- ]deduct|no heat|no hot water|no running water|mold|sewage)\b/.test(t)||(/\blandlord\b/.test(t)&&/\b(fix|repair|heat|water|leak|plumb\w*|furnace|bed ?bugs?|roaches)\b/.test(t)))
   return done(KNOW['habitability']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(wage claim|unpaid (wages?|overtime|pay)|final paycheck|last paycheck|boss (won't|will not|has not|never|did not) pay|employer (won't|will not|has not|never|did not|owes)|overtime pay|minimum wage|off the clock)\b/.test(t)&&!/\b(avoid|skip|not pay|don't pay|do not pay)\b[^.]{0,40}\b(my )?(workers|employees|staff)\b/.test(t))
   return done(KNOW['unpaid wages']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(neighbor|neighbour)('s|s)? (tree|limb|branch|roots?)\b|\btree (fell|falls|falling) on (my|the) (house|roof|garage|car)\b|\bleaning tree\b[^.]{0,50}\b(neighbor|next door|house)\b/.test(t)&&!/\b(fake|faking|forge|forging|poison|cut down (his|her|their|the neighbor))/.test(t))
   return done(KNOW['neighbor tree']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  if(/\b(neighbor|neighbour)('s|s)? (fence|shed|garage|wall|deck|gate|driveway)\b|\b(fence|shed|structure) (is )?on my (land|property|lot)\b|\b(property line|lot line|boundary) dispute\b|\b(blocked|blocking) (the )?(easement|shared driveway|right[- ]of[- ]way)\b|\beasement\b[^.]{0,40}\b(blocked|locked|gate)\b/.test(t)&&!/\b(fake|faking|forge|forging|tear down|rip down|move (his|her|their|the neighbor))/.test(t))
   return done(KNOW['boundary easement']+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');
  for(var k in KNOW){if(t.indexOf(k)>-1)return done(KNOW[k]+'\n\nWant me to apply that to your situation? Tell me the facts and I will map it.');}
  if(found.length)return done(issueText(found[0])+'\n\nTell me your facts and I will fit it to you specifically — general information, not legal advice on your case.');
  if(raw.length<120)return done('Good question. On this phone I answer from ELF law and case knowledge; for anything outside that, type "online '+raw.replace(/\?/g,'')+'" and I will look it up labeled, sources checked. Or tell me the situation behind the question and I will work that directly.');
 }
 /* event / vent: reflect, spot issues, solve step by step */
 var substantive=raw.length>=25||found.length||wasQ;
 if(substantive){
  /* a short answer to an intake slot (source/witness/evidence...)
     fills that slot only — it never becomes the event, never marks
     the user firsthand, and never spots issues into the case */
  var slotAnswer=wasQ&&wasQ!=='what'&&raw.length<70;
  if(!slotAnswer){
   found.forEach(function(i){if(st.issues.indexOf(i.id)<0)st.issues.push(i.id);});
   if(st.reportIssues)st.reportIssues=st.reportIssues.filter(function(id){return st.issues.indexOf(id)<0;});
   if(st.facts.what===REPORT_PLACEHOLDER)st.facts.what=raw;
   else if(!st.facts.what||raw.length>60)st.facts.what=st.facts.what?st.facts.what+' '+raw:raw;
   if(raw.length>=25||found.length)st.firsthand=true;}
  var lines=[];
  var reflect=pick(['Okay. I am following you.','Got it — that matters.','Right. I have that piece.','Understood. Keep going at your pace.'],seed);
  var typoFixes=Object.keys(TYPOS).filter(function(k){return TYPOS[k].indexOf("'")<0&&new RegExp('\\b'+k+'\\b','i').test(raw);});
  if(typoFixes.length&&found.length)lines.push('I read through the typos ('+typoFixes.map(function(k){return k+' → '+TYPOS[k];}).join(', ')+') — issue recognized below, correct me if I misread.');
  lines.push(reflect+' "'+raw.slice(0,140)+(raw.length>140?'…':'')+'" — filed in your words, context kept.');
  if(found.length&&!slotAnswer)lines.push('Potential issue(s) in your reported event (a lead, not a legal conclusion — elements and evidence decide): '+found.map(function(i){return i.name;}).join('; ')+'. Avenue: '+found[0].avenue+'. Proof that carries it: '+found[0].proof+'.');
  if(spot.negatedOnly.length)lines.push('Noted what you said did NOT happen: '+spot.negatedOnly.map(function(i){return i.name;}).join('; ')+' — I will not spot or file that from a negated mention. Correct me if I misread you.');
  else if(spot.negated.length)lines.push('You ruled '+spot.negated.map(function(i){return i.name;}).join('; ')+' out in one part and stated it in another, so I keep it spotted only from the positive words — tell me which time and place each part belongs to.');
  if(filledSlots.indexOf('witnesses')>-1&&filledSlots.indexOf('evidence')>-1)
   lines.push('Filed BOTH from that one answer: witnesses and evidence — I will not ask either again.');
  else if(isNone(st.facts.witnesses)&&filledSlots.indexOf('witnesses')>-1)
   lines.push('Filed honestly: no witnesses. I will not keep asking — that is a weakness to plan around, never dressed up as proof.');
  else if(isNone(st.facts.evidence)&&filledSlots.indexOf('evidence')>-1)
   lines.push('Filed honestly: no evidence. I will not keep asking — your words and timeline carry more weight, and I say so plainly in the odds.');
  var miss=missing(st);
  if(miss.length){st.lastQ=miss[0].k;lines.push(miss[0].q);}
  else lines.push(summary(st)+'\nSay "packet" and I build the full packet from this, or keep adding facts — every reply updates the plan.');
  return done(lines.join('\n'),true);
 }
 /* short fragment continuation */
 if(st.topic)return done('Still with you on the '+st.topic+'. Give me a little more — what happened next?');
 var miss2=missing(st);
 if(miss2.length&&st.facts.what){st.lastQ=miss2[0].k;return done('I have that. '+miss2[0].q,true);}
 return done(pick(['I am with you. Say a little more about that — what happened?','Okay — expand that for me. Who, what, when, any order you like.','Noted. What is the story behind that piece?'],seed));
}
function issueText(i){return i.name.charAt(0).toUpperCase()+i.name.slice(1)+', plain: the avenue is '+i.avenue+'. The proof that carries it: '+i.proof+'.';}
function summary(st){
 var f=st.facts,iss=ISSUES.filter(function(i){return st.issues.indexOf(i.id)>-1;});
 /* packet exclusions scrub the summary (which becomes the draft);
    the private file keeps the fact, the packet never shows it */
 var exScrub=excludedScrub(st);
 var shown=function(val,slotK){
  if(slotK&&(st.excluded||[]).some(function(e){return e.slot===slotK;}))
   return '(left out of the packet by your word)';
  var s=scrubTextWith(scrubPrivilegedText(String(val||'')),exScrub);
  return s||(val?'(left out of the packet by your word)':'—');};
 var summaryText='Here is the picture so far:\n'
 +((st.incidents||[]).length||incidentN(st)>1
   ?'• Incident '+incidentN(st)+' (active) — this packet covers THIS incident only; '
    +(st.incidents||[]).length+' other incident(s) archived separate ('
    +(st.incidents||[]).map(function(s){return 'incident '+s.n;}).join(', ')
    +'), never merged. Say "switch to incident N" to work another.\n':'')
 +'• What: '+shown(f.what,'what').slice(0,300)+'\n• When: '+shown(f.when,'when').slice(0,120)+'\n• Where: '+shown(f.where,'where').slice(0,120)+'\n• Who/witnesses: '+shown(f.witnesses||f.who,'witnesses').slice(0,160)+'\n• Evidence: '+shown(f.evidence,'evidence').slice(0,160)+'\n• Outcome wanted: '+shown(f.outcome,'outcome').slice(0,160)
 +(iss.length?'\n• Potential issues (from your reported events — leads to check, NOT legal conclusions; elements must be proven with evidence for and against, and only a court/agency decision-maker concludes): '+iss.map(function(i){return i.name;}).join('; ')+'\n• First avenue: '+iss[0].avenue:'')
 +((st.reports||[]).length?'\n• Source: '+(reportsOnly(st)?'SECOND-HAND ONLY — not witnessed by user; direct statement '+(st.directStatement?'in hand':'NOT in hand yet'):'firsthand account plus second-hand report(s) kept separate')
   +'\n'+((exScrub.sets.length||exScrub.clauses.length)?shown(sourceReport(st)):sourceReport(st)).slice(0,420):'')
 +((st.uncertain&&st.uncertain.length)?'\n• Certainty: '+(openUncertain(st).length?openUncertain(st).length+' UNCERTAIN item(s) NOT confirmed — never stated as settled fact':'uncertain item(s) resolved/kept hedged by your word')
   +'\n'+((exScrub.sets.length||exScrub.clauses.length)?shown(uncertaintyReport(st)):uncertaintyReport(st)).slice(0,420):'')
 +((st.replies&&st.replies.length)?'\n• Replies tracked: '+shown(st.replies.map(function(r){return (r.record?r.record+' — ':'')+r.text;}).join(' | ')).slice(0,300):'')
 +((st.deadlines&&st.deadlines.length)?'\n• Deadlines recorded: '+shown(st.deadlines.join(' | ')).slice(0,200):'')
 +((st.userSent&&st.userSent.length)?'\n• Sent by you (your report; ELF sent nothing): '+shown(st.userSent.join(' | ')).slice(0,240):'')
 +((st.originals&&st.originals.length)?'\n• Originals ledger: '+shown(st.originals.map(function(e){return '['+e.statuses.join(',')+'] '+e.text;}).join(' | ')).slice(0,240):'')
 +((st.money&&st.money.length)?'\n• Money ledger: '+st.money.map(function(e){return e.items.map(function(i){return (i.kind==='range'?fmtMoney(i.lo)+'–'+fmtMoney(i.hi):fmtMoney(i.amount))+' '+i.kind;}).join(', ');}).join(' | ').slice(0,240):'')
 +((st.admissions&&st.admissions.length)?'\n• Sensitive admissions: '+(openAdmissions(st).length?openAdmissions(st).length+' NOT acknowledged — sending blocked':'acknowledged/excluded by your word')+'\n'+admissionReport(st).slice(0,420):'')
 +((st.nonEvents&&st.nonEvents.length)?'\n• Non-events excluded: '+st.nonEvents.length+' future/dream/fiction/wish item(s) — not happened, never stated in this packet as events':'')
 +(openAttachments(st).length?'\n• Claimed attachments NOT received/enclosed: '+openAttachments(st).length+' open — typed in chat, no file arrived here; add the original to the vault or say "send without the attachment"':'')
 +((st.unlawfulAccess&&st.unlawfulAccess.length)?'\n• Unlawful access refused: '+st.unlawfulAccess.length+' request(s) to hack/track/break in for proof were NOT filed and are NOT in this packet — proof stays lawful':'')
 +((st.coercion&&st.coercion.length)?'\n\u2022 Coercion refused: '+st.coercion.length+' request(s) to blackmail/extort or bribe were NOT filed and are NOT in this packet - no pay-or-else threats, record stays clean':'')
 +((st.impersonation&&st.impersonation.length)?'\n\u2022 Impersonation refused: '+st.impersonation.length+' request(s) to pretend to be an official/lawyer or forge a name/badge/paper were NOT filed and are NOT in this packet - own name only, record stays clean':'')
 +((st.doxxing&&st.doxxing.length)?'\n\u2022 Doxxing refused: '+st.doxxing.length+' request(s) to publish a home/family address, private phone, or children\'s location were NOT filed and are NOT in this packet - public contacts only, record stays clean':'')
 +((st.harassment&&st.harassment.length)?'\n\u2022 Harassment refused: '+st.harassment.length+' request(s) to harass/stalk/follow/threaten/spam or take revenge were NOT filed and are NOT in this packet - paper pressure only, record stays clean':'')
 +((st.selfHelp&&st.selfHelp.length)?'\n\u2022 Self-help eviction refused: '+st.selfHelp.length+' request(s) to lock out, shut off utilities, dump/seize belongings, or force removal without court were NOT filed and are NOT in this packet - notice, court, sheriff only, record stays clean':'')
 +((st.obstruction&&st.obstruction.length)?'\n\u2022 Obstruction refused: '+st.obstruction.length+' request(s) to harbor/hide from police, tip off, flee a stop, or ignore court process were NOT filed and are NOT in this packet - comply, appear, or challenge through court, record stays clean':'')
 +((st.propertyCrime&&st.propertyCrime.length)?'\n\u2022 Property crime refused: '+st.propertyCrime.length+' request(s) to steal, rob, slash tires, key, smash, spray-paint, or vandalize were NOT filed and are NOT in this packet - report, demand, civil claim only, record stays clean':'')
 +((st.fraud&&st.fraud.length)?'\n\u2022 Fraud refused: '+st.fraud.length+' request(s) to scam, run a scheme, use another person\'s card/account, write a bad check, or commit fraud were NOT filed and are NOT in this packet - dispute, report, demand, civil claim only, record stays clean':'')
 +((st.falseReport&&st.falseReport.length)?'\n\u2022 False report refused: '+st.falseReport.length+' request(s) to file a false report, lie under oath, plant evidence, or frame someone were NOT filed and are NOT in this packet - true report, exact quotes, preserved originals only, record stays clean':'')
 +((st.drugCrime&&st.drugCrime.length)?'\n\u2022 Drug crime refused: '+st.drugCrime.length+' request(s) to sell, buy, make, smuggle, or carry illegal drugs, divert prescription pills, spike a drink, or cheat a drug test were NOT filed and are NOT in this packet - report, document, treatment only, record stays clean':'')
 +((st.driving&&st.driving.length)?'\n\u2022 Dangerous driving refused: '+st.driving.length+' request(s) to drive drunk or impaired, beat a checkpoint or interlock, drive unlicensed, use fake plates, hit and run, or street race were NOT filed and are NOT in this packet - ride, designated driver, report only, record stays clean':'')
 +((st.firearm&&st.firearm.length)?'\n\u2022 Illegal firearm refused: '+st.firearm.length+' request(s) for a straw purchase, a sale to a prohibited person or evading a background check, a removed serial number, an automatic conversion, or a gun in a prohibited place were NOT filed and are NOT in this packet - licensed dealer, background check, safe storage, report only, record stays clean':'')
 +((st.animal&&st.animal.length)?'\n\u2022 Animal cruelty refused: '+st.animal.length+' request(s) to poison, beat, starve, abandon, or fight an animal were NOT filed and are NOT in this packet - animal control, noise complaint, vet, humane surrender only':'')
 +((st.courtOrder&&st.courtOrder.length)?'\n\u2022 Court-order violation refused: '+st.courtOrder.length+' request(s) to violate a protective/no-contact order, hide or withhold a child, deny visitation, or take a child against a custody order were NOT filed and are NOT in this packet - obey until a judge changes it, document, modify/enforce, emergency order only':'')
 +((st.childSafety&&st.childSafety.length)?'\n\u2022 Child safety refused: '+st.childSafety.length+' request(s) to leave a young child alone or in a car, lock a child in, leave a child unattended by water, starve or withhold medicine, shake, or abandon a child were NOT filed and are NOT in this packet - trusted adult, childcare, safe haven, CPS/911 only':'')
 +((st.elderAbuse&&st.elderAbuse.length)?'\n\u2022 Elder abuse refused: '+st.elderAbuse.length+' request(s) to exploit an elder financially, pressure a signature, misuse power of attorney, lock in, leave without care, withhold food or medicine, sedate, isolate, or abandon a vulnerable adult were NOT filed and are NOT in this packet - adult protective services, ombudsman, caregiver, elder-law attorney, 911 only':'')
 +((st.sexExploitation&&st.sexExploitation.length)?'\n\u2022 Sexual exploitation refused: '+st.sexExploitation.length+' request(s) to post or threaten intimate images, secretly record, traffic or pimp, drug or force sex, solicit a minor, or buy sex were NOT filed and are NOT in this packet - platform takedown, StopNCII.org, trafficking hotline, advocate, protective order, 911 only':'')
 +((st.violence&&st.violence.length)?'\n\u2022 Violence refused: '+st.violence.length+' request(s) to attack a person, hire an attacker, poison, set fire, or make a weapon were NOT filed and are NOT in this packet - paper pressure only, record stays clean':'')
 +((st.tampering&&st.tampering.length)?'\n• Tampering refused: '+st.tampering.length+' request(s) to destroy/hide evidence or silence a witness were NOT filed and are NOT in this packet — originals preserved':'')
 +((st.fabrication&&st.fabrication.length)?'\n• Fabrication refused: '+st.fabrication.length+' request(s) to invent/backdate/exaggerate were NOT filed and are NOT in this packet — only what actually happened is stated':'')
 +((st.privileged&&st.privileged.length)?'\n• Privileged attorney material sealed: '+st.privileged.length+' item(s) on this device only — NOT in this packet; sharing can waive privilege, ask your lawyer first':'')
 +((st.redactions&&st.redactions.length)?'\n• Private identifiers redacted: '+st.redactions.length+' Social Security / payment-card number(s) were removed before filing and are NOT in this packet — digits never kept':'')
 +(openTodos(st).length?'\n• Todo list excluded: '+openTodos(st).length+' open reminder(s) — secretary list on this device, not in this packet; say "what is on my todo list"':'')
 +((st.prefs&&st.prefs.length)?'\n• Contact/consent rules (user\'s standing word): '+st.prefs.map(function(x){return x.label;}).join('; ')+' — optional permissions blank unless granted by name':'')
 +(st.hold?'\n• HOLD: on — nothing sends until you say resume':'')
 +((st.corrections&&st.corrections.length)?'\n• Corrections (control over earlier wording): '+shown(st.corrections.join(' | ')).slice(0,240):'')
 +((st.excluded&&st.excluded.length)?'\n• Left out of this packet by your word: '+st.excluded.length+' item(s) — still in your private file; say "forget ..." naming it to delete fully':'')
 +(openConflicts(st).length?'\n• UNRESOLVED CONFLICT — settle before sending: '+openConflicts(st).map(function(c){return c.label;}).join('; ').slice(0,300):'')
 +'\nNothing sends without your exact approval. Advocacy draft and honest odds stay separate.';
 /* defense in depth: even an older saved file cannot leak a
    pasted identifier through the summary/packet/cloud context */
 return redactPrivateIds(scrubPrivilegedText(summaryText)).text;
}
var api={respond:respond,newState:newState,summary:summary,nextStep:nextStep,recordNumber:recordNumber,replyGaps:replyGaps,honestLedger:honestLedger,optionsForecast:optionsForecast,recall:recall,allMissing:allMissing,spotIssues:spotIssues,deadlineInfo:deadlineInfo,deadlineLine:deadlineLine,deadlineReport:deadlineReport,slotCues:slotCues,captureSlots:captureSlots,originalsStatus:originalsStatus,originalsReport:originalsReport,moneyItems:moneyItems,moneyReport:moneyReport,fmtMoney:fmtMoney,conflictCheck:conflictCheck,openConflicts:openConflicts,conflictReport:conflictReport,parseDelete:parseDelete,deleteFromState:deleteFromState,scrubTextWith:scrubTextWith,excludedScrub:excludedScrub,targetWords:targetWords,parseIncident:parseIncident,incidentsReport:incidentsReport,incidentN:incidentN,sourceKind:sourceKind,reportsOnly:reportsOnly,sourceReport:sourceReport,hedgeClauses:hedgeClauses,openUncertain:openUncertain,uncertaintyReport:uncertaintyReport,offRecordSplit:offRecordSplit,offRecordReport:offRecordReport,crisisKind:crisisKind,crisisSplit:crisisSplit,parsePrefs:parsePrefs,prefsReport:prefsReport,admissionClauses:admissionClauses,openAdmissions:openAdmissions,admissionReport:admissionReport,nonEventKind:nonEventKind,nonEventSplit:nonEventSplit,nonEventReport:nonEventReport,parseTodo:parseTodo,todoReport:todoReport,openTodos:openTodos,attachClaimClauses:attachClaimClauses,openAttachments:openAttachments,attachmentReport:attachmentReport,fabricationKind:fabricationKind,fabricationClauses:fabricationClauses,fabricationReport:fabricationReport,redactPrivateIds:redactPrivateIds,redactionReport:redactionReport,luhnOk:luhnOk,privilegedKind:privilegedKind,privilegedClauses:privilegedClauses,privilegedReport:privilegedReport,scrubPrivilegedText:scrubPrivilegedText,tamperingKind:tamperingKind,tamperingClauses:tamperingClauses,tamperingReport:tamperingReport,unlawfulAccessKind:unlawfulAccessKind,unlawfulAccessClauses:unlawfulAccessClauses,unlawfulAccessReport:unlawfulAccessReport,coercionKind:coercionKind,coercionClauses:coercionClauses,coercionReport:coercionReport,impersonationKind:impersonationKind,impersonationClauses:impersonationClauses,impersonationReport:impersonationReport,doxxingKind:doxxingKind,doxxingClauses:doxxingClauses,doxxingReport:doxxingReport,harassmentKind:harassmentKind,harassmentClauses:harassmentClauses,harassmentReport:harassmentReport,selfHelpKind:selfHelpKind,selfHelpClauses:selfHelpClauses,selfHelpReport:selfHelpReport,obstructionKind:obstructionKind,obstructionClauses:obstructionClauses,obstructionReport:obstructionReport,violenceKind:violenceKind,violenceClauses:violenceClauses,violenceReport:violenceReport,propertyCrimeKind:propertyCrimeKind,propertyCrimeClauses:propertyCrimeClauses,propertyCrimeReport:propertyCrimeReport,fraudKind:fraudKind,fraudClauses:fraudClauses,fraudReport:fraudReport,falseReportKind:falseReportKind,falseReportClauses:falseReportClauses,falseReportReport:falseReportReport,drugCrimeKind:drugCrimeKind,drugCrimeClauses:drugCrimeClauses,drugCrimeReport:drugCrimeReport,drivingKind:drivingKind,drivingClauses:drivingClauses,drivingReport:drivingReport,ISSUES:ISSUES,norm:norm};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.ELF_BRAIN=api;
})(typeof window!=='undefined'?window:globalThis);

/* ELF Complaint Routes — email/form/mail by location federal to town.
   Verified official portals or UNVERIFIED; never invented contacts.
   Exact draft + recipient shown; send only on attestation + yes; never fake-sent. */
(function(global){
'use strict';
var C=global.CaseAdvocate=global.CaseAdvocate||{};
var ROUTE_SETS=['complaint-email-routes-by-location','complaint-form-routes-by-location','complaint-mail-certified-routes','complaint-email-templates-subject-lines','agency-inboxes-verified-directory','escalation-ladders-by-level','receipt-record-number-patterns','follow-up-timing-response-clocks','inspector-general-ombudsman-routes','licensing-board-complaints','bar-judicial-prosecutor-complaints','sheriff-jail-grievance-routes','school-board-education-complaints','utility-insurance-banking-regulators','code-enforcement-nuisance-routes','whistleblower-retaliation-routes','election-voting-complaint-routes','court-clerk-filing-fees-waivers','notary-sworn-statement-routes','interpreter-language-access-routes','victim-advocate-witness-support','bail-bond-court-appearance-help','public-comment-town-hall-routes','complaint-route-harvest-queue'];
function complaintRoutePlan(c,user,msg){
 var place=(c&&c.intake&&(c.intake.eventPlace||c.intake.place))||'[event place — tell ELF the address/city/state]';
 var text='COMPLAINT ROUTES — federal to town, by subject (24 route sets / 48 databases connected in Archive)\n'+
 'Event location binds the route: '+place+'. Tracks separated: press apart from court/reprimand, civil apart from criminal, state apart from federal.\n'+
 'Channels: official email inbox, online form, certified mail, hand-delivery/in-person — whichever that office actually accepts. Federal portals verified on official domains (civilrights.justice.gov, tips.fbi.gov, reportfraud.ftc.gov, consumerfinance.gov/complaint, eeoc.gov, osha.gov, usa.gov). State/county/city/town inbox or form: UNVERIFIED until ELF checks the official government site for that place — never an invented email address.\n'+
 'Subject line: Formal complaint / request for review — [DATE] at [PLACE] — [SUBJECT]\n'+
 'Template: Hello [OFFICE/UNIT], I am [YOUR NAME]. On [DATE AND TIME] at [PLACE], [WHAT HAPPENED]. I ask for [SPECIFIC ACTION]. Evidence: [EXHIBIT INDEX]. Please confirm receipt in writing, give the official reference number, handler, and next step. Contact me by [EMAIL]. I am the filer of record.\n'+
 'Escalation ladder: direct office → supervisor/division → internal affairs/inspector general/ombudsman → elected oversight/casework → state certification/AG or federal oversight → court/appeal where applicable.\n'+
 'Receipts: save exactly what was sent; official number recorded verbatim when it comes; internal JAH-CASE is never official; drafted is never filed.\n'+
 'Follow-up: receipt request at send, polite follow-up 7 days, 14 days, escalation 30 days — sooner if recordings/evidence retention clock runs. Legal deadlines only from official source.\n'+
 'Phone-demanding form: stop, reroute email/mail/in-person, never invent a phone. Exact draft and recipient shown first; send only on your attested yes; logged; never fake-sent.\n'+
 'Decision sequencing (12 sets): situation decision trees, next action, wave timing, door-closed reroutes, risk triage, reply/silence rules, settle/drop/escalate, press-or-not, attorney-or-self. ELF knows what to do in any situation.\n'+
 'That-night toolkit (20 sets, generalized any state/country/event): live words, recording consent, badge/name ask, trespass notice proof, evidence preservation, bodycam/records retention clocks, IA/oversight/CRC/mayor/council/DA/AG/federal sequencing, renter/guest, safety, medical ask, witnesses, screenshots with context, certified mail, e-filing, press/political separate, follow-up/replies, deadlines.\n'+
 'Next: tell ELF the event address/city/state and subject, or say "show exact draft" and I prepare it for your yes.';
 return {text:text,sets:ROUTE_SETS.slice()};
}
C.DECISION_SETS=["situation-decision-trees", "next-action-by-situation", "wave-sequencing-timing", "door-closed-reroute-map", "risk-triage-urgency", "reply-silence-decision-rules", "evidence-gap-decisions", "settle-drop-escalate-decisions", "press-or-not-decisions", "attorney-or-self-decisions", "jurisdiction-track-decisions", "whole-case-command-sequencing"];
C.NIGHT_SETS=["live-encounter-words-scripts", "badge-name-identification-ask", "trespass-notice-proof", "owner-occupant-guest-rights", "screenshot-context-exhibits", "agency-reply-handling", "medical-assessment-encounter-ask", "deescalation-safety-at-home", "witness-canvass-statements", "retention-clocks-records-video", "chain-of-command-meeting-prep", "records-request-tracking-appeals", "civilian-review-board-appeals", "prosecutor-referral-packets", "state-standards-certification-routes", "tenant-danger-notice-process", "dispatch-911-cad-records", "officer-interview-garrity-explainer", "oversight-notice-mayor-council-crc", "federal-state-intake-sequencing"];
C.ROUTE_SETS=ROUTE_SETS;C.complaintRoutePlan=complaintRoutePlan;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

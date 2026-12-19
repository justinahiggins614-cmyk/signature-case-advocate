/* ELF email-everything: exact draft -> approve tap -> mailto/.eml/share handoff.
   Never fake-sent. Backend send queue is design until deployed. */
(function(global){'use strict';
var C=global.CaseAdvocate||(global.CaseAdvocate={});
function s(x){return x==null?'':String(x);}
function hash(t){var h=0x811c9dc5;for(var i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return ('0000000'+h.toString(16)).slice(-8);}
var TYPES=['complaint packet','supplement','records request','viewing request','press packet','attorney packet','case file','board status','layers plan','evidence manifest','daily briefing','reply draft'];
function manifest(c,allowed){var ev=(c&&c.evidence)||[],inc=[],withheld=0;
 ev.forEach(function(e){if(e.private||!allowed){withheld++;}else inc.push('- '+(e.title||e.fileName||'evidence')+(e.sha256?' sha256:'+s(e.sha256).slice(0,16)+'…':'')+(e.size?' '+e.size+' bytes':''));});
 return{items:inc,withheld:withheld,text:'ATTACHMENTS / EXHIBITS MANIFEST\n'+(inc.length?inc.join('\n'):'- none attached in this packet')+(withheld?'\n- '+withheld+' private/unallowed item(s) WITHHELD (named only as withheld)':'')};}
function draftEmail(c,opts){opts=opts||{};c=c||{};var type=TYPES.indexOf(opts.type)>=0?opts.type:'complaint packet';
 var to=s(opts.to).trim(),subject=s(opts.subject||('ELF '+type+' — '+(c.caseNumber||'case'))).trim();
 var man=manifest(c,!!opts.allowed);
 var body=s(opts.body||((c.intake&&c.intake.vent)||'See attached packet.')).trim()+'\n\n'+man.text+
  '\n\nContact preference: email only. Please reply by email with record/reference number.\nFiler of record: the sender. ELF prepared this packet; nothing was auto-sent.';
 var pkt={kind:'email-draft',type:type,to:to,cc:s(opts.cc||''),subject:subject,body:body,manifest:man,
  verified:!!opts.verified,state:'drafted',bodyHash:hash(to+'|'+subject+'|'+body),created:new Date().toISOString()};
 pkt.text='EMAIL DRAFT — exact packet, nothing sent\nType: '+type+'\nTo: '+(to||'(confirm address — none invented)')+(pkt.verified?'':' [UNVERIFIED — confirm before sending]')+
  (pkt.cc?'\nCc: '+pkt.cc:'')+'\nSubject: '+subject+'\nBody hash: '+pkt.bodyHash+'\n\n'+body+
  '\n\nApprove exact packet to hand to your mail app / export .eml. Hold blocks. Max 5 per wave.';
 return pkt;}
function approveEmail(c,pkt,opts){opts=opts||{};c=c||{};c.emailLog=c.emailLog||[];c.consentLog=c.consentLog||[];
 if(c.waveHold||c.hold)return{ok:false,kind:'email-held',text:'HOLD ON — email packet not approved or handed off. Say resume to lift hold.'};
 var wave=c.emailLog.filter(function(x){return x.state==='handed-to-mail-app'||x.state==='sent-by-user';}).length;
 if(wave>=5&&!opts.newWave)return{ok:false,kind:'email-flood',text:'FLOOD GUARD — 5 handed off this wave. Wait for replies/new evidence or start a new approved wave.'};
 var dup=c.emailLog.some(function(x){return x.bodyHash===pkt.bodyHash&&(x.state==='handed-to-mail-app'||x.state==='sent-by-user');});
 if(dup&&!opts.allowDuplicate)return{ok:false,kind:'email-duplicate',text:'DUPLICATE GUARD — same recipient+subject+body already handed off/sent. Add new evidence/reply or explicitly allow duplicate.'};
 if(!pkt.to)return{ok:false,kind:'email-no-address',text:'No recipient address confirmed — ELF never invents one. Confirm the official address first.'};
 pkt.state='approved';pkt.approvedAt=new Date().toISOString();
 var mailto='mailto:'+encodeURIComponent(pkt.to)+'?subject='+encodeURIComponent(pkt.subject)+'&body='+encodeURIComponent(pkt.body);
 var tooLong=mailto.length>1800;
 pkt.state='handed-to-mail-app';
 var rec={to:pkt.to,subject:pkt.subject,bodyHash:pkt.bodyHash,type:pkt.type,state:pkt.state,at:pkt.approvedAt,attachments:pkt.manifest.items.length,withheld:pkt.manifest.withheld};
 c.emailLog.push(rec);c.consentLog.push({action:'email-approve-handoff',to:pkt.to,subject:pkt.subject,bodyHash:pkt.bodyHash,at:pkt.approvedAt});
 return{ok:true,kind:'email-handoff',packet:pkt,mailto:tooLong?null:mailto,tooLong:tooLong,
  download:{name:'elf-email-'+pkt.bodyHash+'.eml',text:eml(pkt)},
  text:'Approved exact packet. State: HANDED TO YOUR MAIL APP'+(tooLong?' via .eml export (mailto too long — length guard)':' via mailto')+
   ' — not sent until you send it. Then tell ELF: I sent it + record number. Consent log written, body hash '+pkt.bodyHash+'.'};}
function eml(pkt){return 'To: '+pkt.to+'\r\n'+(pkt.cc?'Cc: '+pkt.cc+'\r\n':'')+'Subject: '+pkt.subject+'\r\nX-ELF-Body-Hash: '+pkt.bodyHash+'\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n'+pkt.body.replace(/\n/g,'\r\n');}
function confirmEmailSent(c,record){c=c||{};c.emailLog=c.emailLog||[];var r=c.emailLog.filter(function(x){return x.state==='handed-to-mail-app';})[0];
 if(!r)return{ok:false,text:'No handed-off email waiting. ELF never fake-sent.'};
 r.state='sent-by-user';if(record)r.recordNumber=s(record);
 return{ok:true,kind:'email-sent-by-user',text:'Logged SENT-BY-USER to '+r.to+(record?' record '+record:'')+'. Watch for reply; paste it here and ELF drafts the thread reply.'};}
function dailyBriefing(c){c=c||{};var led=c.ledger||[],rep=c.replies||[];
 return draftEmail(c,{type:'daily briefing',subject:'ELF daily briefing '+(c.caseNumber||''),
  body:'Channels: '+led.length+'. Replies logged: '+rep.length+'. Hold: '+((c.waveHold||c.hold)?'ON':'off')+'.\nNext: '+(C.nextBestCopilot?C.nextBestCopilot(c).action:'watch replies, clocks, viewing dates.')});}
function formBlocks(c,user){user=user||{};var i=(c&&c.intake)||{};
 var f={name:user.name||i.name||'',email:user.email||'',eventDate:i.eventDate||'',eventPlace:i.eventPlace||'',narrative:i.vent||'',contactPreference:'email only'};
 return{kind:'form-blocks',fields:f,text:'FORM-FIELD COPY BLOCKS (paste per official field; phone left blank by your rule)\n'+Object.keys(f).map(function(k){return k+': '+f[k];}).join('\n')};}
function replyThread(c,replyText){var subj='Re: '+(((c&&c.emailLog&&c.emailLog[0])||{}).subject||'your reply');
 return draftEmail(c,{type:'reply draft',subject:subj,body:'Thank you for your reply. In response:\n\n[ELF draft from your facts — review exact words before approving]\n\nReply received:\n'+s(replyText).slice(0,2000)});}
function gapAgenda(){return{kind:'gap-agenda',text:'ELF GAP AGENDA vs Muse workflow (dated 2026-12-18)\nLive now: chat intake, layers/waves/hold, case file, board, copilot, email-everything handoff.\nBackend pending: real send queue/delivery, cloud brain/memory/auth/encryption, verified law/contact harvest, cloud multimodal, inbound watching.\nPhone pending: your camera/mic/share/mail test.\nAttorney pending: NC 84-2.2 + template review. Nothing faked.'};}
function emailCommand(c,raw,user){var m=s(raw).toLowerCase().trim();
 if(m==='gap agenda'||m==='gaps')return gapAgenda();
 if(m==='daily briefing email')return dailyBriefing(c);
 if(m==='form blocks')return formBlocks(c,user);
 if(/^reply draft\b/.test(m))return replyThread(c,s(raw).slice(11));
 if(m==='email everything'||m==='email packet'||m==='email'){
  var pkt=draftEmail(c,{type:'complaint packet'});c.pendingEmail=pkt;
  return{kind:'email-draft',packet:pkt,text:pkt.text+'\n\nConfirm recipient address, then say: approve email <address>'};}
 var ap=m.match(/^approve email\s+(\S+@\S+)$/);
 if(ap){var p=c.pendingEmail||draftEmail(c,{});p.to=ap[1];p.bodyHash=hash(p.to+'|'+p.subject+'|'+p.body);return approveEmail(c,p);}
 return null;}
C.EMAIL_TYPES=TYPES;C.draftEmail=draftEmail;C.approveEmail=approveEmail;C.emlEmail=eml;
C.confirmEmailSent=confirmEmailSent;C.dailyBriefingEmail=dailyBriefing;C.formBlocks=formBlocks;
C.replyThreadEmail=replyThread;C.gapAgenda=gapAgenda;C.emailCommand=emailCommand;C.emailHash=hash;
if(typeof module!=='undefined'&&module.exports)module.exports=C;
global.CaseAdvocate=C;
})(typeof window!=='undefined'?window:globalThis);

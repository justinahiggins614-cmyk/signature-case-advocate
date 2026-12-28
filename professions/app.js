/* Profession ELFs — local rule brain. No upload, no cloud vision, no auto-send. */
(function(root){
"use strict";
function money(n){return "$"+(Math.round(n*100)/100).toFixed(2);}
function calc(kind,a,b,c){a=+a||0;b=+b||0;c=+c||0;var r;
 if(kind==="rate")r={label:"Time cost",value:money(a*b),detail:a+" hours x "+money(b)+"/hour"};
 else if(kind==="materials")r={label:"Materials + labor",value:money(a*b+c),detail:a+" units x "+money(b)+" + "+money(c)+" labor/fees"};
 else if(kind==="caseload")r={label:"Weekly load",value:(a*b)+" hrs/week",detail:a+" cases x "+b+" hrs each; capacity check vs "+c+" hrs available: "+(a*b<=c?"fits":"OVER by "+(a*b-c)+" hrs")};
 else if(kind==="throughput")r={label:"Time to finish",value:(b>0?Math.ceil(a/b*10)/10:0)+" hours",detail:a+" items at "+b+"/hour, "+c+"% buffer = "+(b>0?Math.ceil(a/b*(1+c/100)*10)/10:0)+" hrs planned"};
 else if(kind==="commission")r={label:"Commission",value:money(a*b/100),detail:b+"% of "+money(a)+(c?" plus "+money(c)+" base = "+money(a*b/100+c):"")};
 else if(kind==="class")r={label:"Class plan",value:(a*b)+" learner-hours",detail:a+" learners x "+b+" sessions; prep "+c+" hrs/session = "+(b*c)+" prep hrs"};
 else if(kind==="route")r={label:"Route cost",value:money((c>0?a/c:0)*b),detail:a+" miles / "+c+" mpg x "+money(b)+"/gallon"};
 else r={label:"Project total",value:money(a+b+c),detail:"labor "+money(a)+" + materials "+money(b)+" + fees "+money(c)};
 return r;}
function recognize(prof,text){text=(text||"").toLowerCase();var best=null,score=0;
 (prof.issues||[]).forEach(function(i){var s=0;i.toLowerCase().split(/[^a-z]+/).forEach(function(w){if(w.length>3&&text.indexOf(w)>-1)s++;});if(s>score){score=s;best=i;}});
 var dates=text.match(/\b\d{1,2}[\/-]\d{1,2}([\/-]\d{2,4})?\b/g)||[];
 var amounts=text.match(/\$\s?\d[\d,]*(\.\d{2})?/g)||[];
 return {issue:best||"general "+prof.name.toLowerCase()+" issue",matched:score>0,dates:dates,amounts:amounts};}
function stepsFor(prof,issue){return [
 "Safety first: apply the safety note above; stop and escalate if danger signs appear.",
 "Confirm the problem: re-check the symptom ("+issue+") and note exactly when it happens.",
 "Gather records: "+prof.records+".",
 "Tools/parts/materials: list what you have, price what is missing with the calculator.",
 "Do the smallest reversible step first; photograph before/after (stays on your device).",
 "Test/verify the result against the original symptom; if unchanged, do not repeat blindly.",
 "Record what was done, cost and date; download the plan below.",
 "Escalate to "+prof.party+" if it is unsafe, licensed work, worsening, or beyond your tools."];}
function buildPlan(prof,ans,media){ans=ans||{};media=media||[];
 var rec=recognize(prof,ans.describe||"");
 var lines=["ELF PLAN — "+prof.name+" ("+prof.field+")","By Anonymous of Peace. Free to use.",
 "Honest limits: local rule brain, not an LLM, no cloud vision. Attached photos/videos stayed on the device and were not analyzed by a model. Not a licensed professional.",
 "","Issue recognized: "+rec.issue,"Your description: "+(ans.describe||"(none)"),
 "When it started: "+(ans.when||"?"),"Severity/urgency: "+(ans.severity||"?"),
 "Already tried: "+(ans.tried||"(nothing recorded)"),"Deadline: "+(ans.deadline||"?"),
 "Media attached on device: "+media.length+(media.length?" ("+media.map(function(m){return m.name;}).join(", ")+")":""),
 "","SAFETY: "+(ans.safety||""),"GUARDRAIL: "+(ans.guardrail||""),
 "","GUIDED STEPS:"].concat(stepsFor(prof,rec.issue).map(function(s,i){return (i+1)+". "+s;}))
 .concat(["","RECORDS TO KEEP: "+prof.records,"ESCALATION: "+prof.party,
 "NETWORK: Singularity main AI https://justinahiggins614-cmyk.github.io/technological-singularity-2-0/ | Jobs https://justinahiggins614-cmyk.github.io/technological-singularity-2-0/jobs/ | Maker https://justinahiggins614-cmyk.github.io/signature-anything-maker-2-0/"]);
 if(prof.legal)lines.push("LAW: Law Library https://justinahiggins614-cmyk.github.io/signature-law-library/ | Legal ELF https://justinahiggins614-cmyk.github.io/signature-case-advocate/v2/");
 return lines.join("\n");}
function draftMessage(prof,ans){var rec=recognize(prof,(ans||{}).describe||"");
 return "Hello, I need help with a "+prof.name.toLowerCase()+" matter: "+rec.issue+".\nWhat is happening: "+((ans||{}).describe||"")+"\nStarted: "+((ans||{}).when||"?")+". Already tried: "+((ans||{}).tried||"nothing yet")+".\nI have records/photos ready to share. Please tell me your availability, what it may cost, and what you need from me. Thank you.";}
function makeCustom(name,field,data){name=(name||"Custom Profession").trim()||"Custom Profession";
 return {id:"custom",name:name+" ELF",field:field||"Custom",service:"recognize, organize, document and resolve "+name.toLowerCase()+" work",
 issues:["urgent problem","quote/cost","scheduling","quality defect","records/paperwork"],records:"photos, dates, receipts, messages, measurements",
 calc:"project",party:"a qualified "+name.toLowerCase()+" professional",legal:false,custom:true};}
var api={calc:calc,recognize:recognize,stepsFor:stepsFor,buildPlan:buildPlan,draftMessage:draftMessage,makeCustom:makeCustom};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.ProfessionELF=api;
if(typeof document==="undefined")return;
/* ---- browser ---- */
var D=root.ELF_PROFESSIONS,media=[];
function $(id){return document.getElementById(id);}
function esc(s){return String(s||"").replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function download(name,text){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);}
function addMedia(files){Array.prototype.forEach.call(files,function(f){
 if(!/^(image|video)\//.test(f.type))return;
 media.push({name:f.name,type:f.type,size:f.size,url:URL.createObjectURL(f)});});
 renderMedia();}
function renderMedia(){var box=$("preview");if(!box)return;box.innerHTML=media.map(function(m,i){
 var el=m.type.indexOf("video")===0?'<video src="'+m.url+'" controls playsinline></video>':'<img alt="Your attached photo preview" src="'+m.url+'">';
 return "<figure>"+el+"<figcaption><small>"+esc(m.name)+" — on this device only, not uploaded, not AI-analyzed.</small> <button type='button' data-rm='"+i+"'>Remove</button></figcaption></figure>";}).join("");
 box.querySelectorAll("[data-rm]").forEach(function(b){b.onclick=function(){media.splice(+b.dataset.rm,1);renderMedia();};});
 var n=$("mediaCount");if(n)n.textContent=media.length+" attached (device only)";}
function wireMedia(){["photoInput","videoInput","fileInput"].forEach(function(id){var el=$(id);if(el)el.addEventListener("change",function(){addMedia(el.files);el.value="";});});}
root.__elfMedia=function(){return media;};

 /* separate phone-app identity + install + offline + Singularity route */
 (function(){var isOrig=/original\.html/.test(location.pathname),ver=isOrig?"original":"2.0";
  var pid=(new URLSearchParams(location.search).get("id")||"plumber");
  var ml=document.getElementById("manifestLink");
  if(ml&&pid!=="custom")ml.href="manifests/"+pid+"-"+ver+".webmanifest";
  var ov=document.getElementById("otherVersion");
  if(ov){ov.href=(isOrig?"elf.html":"original.html")+location.search;ov.textContent=isOrig?"Open 2.0 version":"Open original version";}
  var dbl=document.getElementById("dbLink");if(dbl)dbl.href="database.html?id="+pid;
  var ask=document.getElementById("askSingularity");
  if(ask)ask.href="https://justinahiggins614-cmyk.github.io/technological-singularity-2-0/?q="+encodeURIComponent(pid.replace(/-/g," ")+" ELF help");
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
  var deferred=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;});
  var ib=document.getElementById("installBtn");
  if(ib)ib.onclick=function(){if(deferred){deferred.prompt();}else{var n=document.getElementById("installNote");if(n)n.textContent="Use your browser menu: Install app / Add to Home Screen. This profession and version install as their own separate app.";}};})();
/* hub */
if($("hub")){var q=$("q"),sel=$("field");
 Object.keys(D.fields).sort().forEach(function(f){var o=document.createElement("option");o.value=f;o.textContent=f;sel.appendChild(o);});
 function render(){var t=q.value.toLowerCase(),f=sel.value;
  $("grid").innerHTML=D.professions.slice().sort(function(a,b){return a.field.localeCompare(b.field)||a.name.localeCompare(b.name);}).filter(function(p){return(!f||p.field===f)&&(!t||(p.name+" "+p.field+" "+p.service+" "+p.issues.join(" ")).toLowerCase().indexOf(t)>-1);})
  .map(function(p){return '<article class="card"><small>'+esc(p.field)+'</small><h3>'+esc(p.name)+' ELF</h3><p class="mut">Give the problem, photos or video. Get: '+esc(p.service)+'.</p><a class="btn" href="elf.html?id='+p.id+'">Open '+esc(p.name)+' ELF</a></article>';}).join("")||"<p>No match — use the universal maker below, any profession works.</p>";
  $("count").textContent=D.professions.length+" profession ELFs, "+Object.keys(D.fields).length+" fields. Legal ELF stays legal-only; these are its networked siblings.";}
 q.oninput=render;sel.onchange=render;render();
 $("makeCustom").onclick=function(){var name=$("customName").value.trim();if(!name){alert("Type a profession first.");return;}
  location.href="elf.html?id=custom&name="+encodeURIComponent(name)+"&field="+encodeURIComponent($("customField").value||"Custom");};}
/* elf page */
if($("elfPage")){var params=new URLSearchParams(location.search),id=params.get("id")||"plumber";
 var prof=id==="custom"?makeCustom(params.get("name"),params.get("field")):(D.professions.slice().sort(function(a,b){return a.field.localeCompare(b.field)||a.name.localeCompare(b.name);}).filter(function(p){return p.id===id;})[0]||D.professions[0]);
 var fld=D.fields[prof.field]||{guardrail:"General organization help; licensed work needs licensed professionals.",safety:"Stop if unsafe; emergency services for immediate danger."};
 document.title=prof.name+" ELF";
 $("title").textContent=prof.name+" ELF";$("sub").textContent="Give the problem — describe it, add photos or video. Get a guided fix/resolution plan, calculator, records organizer and a consent-gated message draft. "+prof.service+".";
 $("safety").textContent=fld.safety;$("guardrail").textContent=fld.guardrail;$("records").textContent=prof.records;$("party").textContent=prof.party;
 $("chips").innerHTML=prof.issues.map(function(i){return '<button type="button" class="chip">'+esc(i)+"</button>";}).join("");
 $("chips").querySelectorAll(".chip").forEach(function(c){c.onclick=function(){$("describe").value=c.textContent+": ";$("describe").focus();};});
 if(prof.legal)$("lawLink").style.display="inline-block";
 wireMedia();renderMedia();
 function ans(){return{describe:$("describe").value,when:$("when").value,severity:$("severity").value,tried:$("tried").value,deadline:$("deadline").value,safety:fld.safety,guardrail:fld.guardrail};}
 function say(text,me){var d=document.createElement("div");d.className="msg "+(me?"me":"elf");d.textContent=text;$("chat").appendChild(d);$("chat").scrollTop=1e9;}
 say("I am the "+prof.name+" ELF — a local, subject-focused organizer (not an LLM; cloud AI pending). Tell me what happened, attach a photo or video if it helps you show it, and I will recognize the issue, ask the right questions, and build your plan. Media stays on your device; I cannot see or analyze it, so describe what it shows.");
 $("send").onclick=function(){var t=$("chatInput").value.trim();if(!t)return;say(t,true);$("chatInput").value="";
  if(!$("describe").value)$("describe").value=t;
  var r=recognize(prof,t);
  say("Recognized: "+r.issue+(r.dates.length?". Dates noted: "+r.dates.join(", "):"")+(r.amounts.length?". Amounts noted: "+r.amounts.join(", "):"")+".\nNext: fill When / Severity / Already tried below, check safety, run the calculator, then Build my plan. Escalation if needed: "+prof.party+".");};
 $("calcBtn").onclick=function(){var r=calc(prof.calc,$("ca").value,$("cb").value,$("cc").value);
  $("calcOut").textContent=r.label+": "+r.value+" ("+r.detail+")";};
 $("planBtn").onclick=function(){if(!$("safetyOk").checked){alert("Read the safety note and tick the box first.");return;}
  $("plan").value=buildPlan(prof,ans(),media);say("Plan built below — steps, records, escalation. Download it, then use the message draft only if you approve sending it yourself.");};
 $("dlPlan").onclick=function(){if(!$("plan").value)$("planBtn").click();if($("plan").value)download(prof.id+"-elf-plan.txt",$("plan").value);};
 $("draftBtn").onclick=function(){$("draft").value=draftMessage(prof,ans());};
 $("consent").onchange=function(){$("copyDraft").disabled=!$("consent").checked;$("dlDraft").disabled=!$("consent").checked;};
 $("copyDraft").onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText($("draft").value);};
 $("dlDraft").onclick=function(){download(prof.id+"-message-draft.txt",$("draft").value);};}
})(typeof window!=="undefined"?window:globalThis);

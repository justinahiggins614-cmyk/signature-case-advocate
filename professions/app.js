/* Profession ELFs — local rule brain. No upload, no cloud vision, no auto-send. */
(function(root){
"use strict";
function money(n){return "$"+(Math.round(n*100)/100).toFixed(2);}
function calc(kind,a,b,c){a=+a||0;b=+b||0;c=+c||0;var r;
 if(kind==="rate")r={label:"Time cost",value:money(a*b),detail:a+" hours x "+money(b)+"/hour",parts:[["Hours",a],["Rate",b],["Total",a*b]]};
 else if(kind==="materials")r={label:"Materials + labor",value:money(a*b+c),detail:a+" units x "+money(b)+" + "+money(c)+" labor/fees",parts:[["Materials",a*b],["Labor/fees",c],["Total",a*b+c]]};
 else if(kind==="caseload")r={label:"Weekly load",value:(a*b)+" hrs/week",detail:a+" cases x "+b+" hrs each; capacity check vs "+c+" hrs available: "+(a*b<=c?"fits":"OVER by "+(a*b-c)+" hrs"),parts:[["Load hrs",a*b],["Capacity hrs",c]]};
 else if(kind==="throughput")r={label:"Time to finish",value:(b>0?Math.ceil(a/b*10)/10:0)+" hours",detail:a+" items at "+b+"/hour, "+c+"% buffer = "+(b>0?Math.ceil(a/b*(1+c/100)*10)/10:0)+" hrs planned",parts:[["Base hrs",b>0?a/b:0],["Planned hrs",b>0?a/b*(1+c/100):0]]};
 else if(kind==="commission")r={label:"Commission",value:money(a*b/100),detail:b+"% of "+money(a)+(c?" plus "+money(c)+" base = "+money(a*b/100+c):""),parts:[["Commission",a*b/100],["Base",c],["Total",a*b/100+c]]};
 else if(kind==="class")r={label:"Class plan",value:(a*b)+" learner-hours",detail:a+" learners x "+b+" sessions; prep "+c+" hrs/session = "+(b*c)+" prep hrs",parts:[["Learner-hours",a*b],["Prep hrs",b*c]]};
 else if(kind==="route")r={label:"Route cost",value:money((c>0?a/c:0)*b),detail:a+" miles / "+c+" mpg x "+money(b)+"/gallon",parts:[["Gallons",c>0?a/c:0],["Cost",(c>0?a/c:0)*b]]};
 else r={label:"Project total",value:money(a+b+c),detail:"labor "+money(a)+" + materials "+money(b)+" + fees "+money(c),parts:[["Labor",a],["Materials",b],["Fees",c],["Total",a+b+c]]};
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
 "Media attached on device: "+media.length+(media.length?" ("+media.map(function(m){return m.name+(m.note?" — your note: "+m.note:"");}).join("; ")+")":""),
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

/* Original line icons, one per field (drawn for this system, no brand assets). */
var FIELD_ICONS={
"Software & IT":"M8 6L3 12l5 6M16 6l5 6-5 6M13 4l-2 16",
"Healthcare":"M12 4v16M4 12h16M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16",
"Business, Finance & Ops":"M4 20V10M10 20V4M16 20v-8M22 20H2",
"Engineering":"M12 3l8 5v8l-8 5-8-5V8zM12 3v18M4 8l16 8M20 8L4 16",
"Hospitality, Retail & Personal":"M4 10h16l-2 10H6zM8 10a4 4 0 0 1 8 0",
"Law, Government & Safety":"M12 3v18M5 7h14M7 7l-3 6a3.5 3.5 0 0 0 6 0zM17 7l-3 6a3.5 3.5 0 0 0 6 0zM8 21h8",
"Media, Arts & Design":"M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15zM14 6l4 4",
"Science":"M10 3h4M11 3v6l-6 10a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-6-10V3M8 16h8",
"Trades & Construction":"M14 5a4 4 0 0 1 5 5L9 20H4v-5zM14 5l5 5M5 5l4 4",
"Creator, Gig & AI-Era":"M5 5h14v14H5zM10 9l6 3-6 3z",
"Transport & Logistics":"M3 8h11v9H3zM14 11h4l3 3v3h-7zM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
"Education":"M2 9l10-5 10 5-10 5zM6 11v5c0 2 12 2 12 0v-5M22 9v6",
"Sports & Fitness":"M7 8v8M17 8v8M3 10v4M21 10v4M7 12h10",
"Manufacturing":"M4 21V10l6 4v-4l6 4V6h4v15zM4 21h16",
"Agriculture, Food & Animals":"M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7M12 13c0-4 3-7 7-7 0 4-3 7-7 7",
"Social & Nonprofit":"M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9",
"Energy & Environment":"M13 2L5 13h5l-1 9 8-11h-5z",
"Real Estate":"M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"};
function fieldIcon(field,cls){var d=FIELD_ICONS[field]||"M12 3l8 5v8l-8 5-8-5V8z";
 return '<svg class="'+(cls||"fic")+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';}
var api={fieldIcon:fieldIcon,FIELD_ICONS:FIELD_ICONS,calc:calc,recognize:recognize,stepsFor:stepsFor,buildPlan:buildPlan,draftMessage:draftMessage,makeCustom:makeCustom};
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
function fmtSize(n){return n>1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB";}
function renderMedia(){var box=$("preview");if(!box)return;box.innerHTML=media.map(function(m,i){
 var el=m.type.indexOf("video")===0?'<video src="'+m.url+'" controls playsinline></video>':'<img alt="Your attached photo preview" src="'+m.url+'">';
 return '<figure class="'+(m.big?"big":"")+'">'+el+'<figcaption><div class="media-meta">'+esc(m.name)+' · '+esc(m.type)+' · '+fmtSize(m.size)+'<br>On this device only — not uploaded, not AI-analyzed. Your note below goes into the plan.</div>'
 +'<label>Annotation note <input class="note" data-note="'+i+'" placeholder="What does this show? e.g. drip at left joint" value="'+esc(m.note||"")+'"></label>'
 +'<div class="row"><button type="button" data-big="'+i+'">'+(m.big?"Shrink":"Enlarge")+'</button><button type="button" data-rm="'+i+'">Remove</button></div></figcaption></figure>';}).join("")
 ||'<p class="mut">No photo/video yet — attach one to show the problem; annotate what it shows.</p>';
 box.querySelectorAll("[data-rm]").forEach(function(b){b.onclick=function(){URL.revokeObjectURL(media[+b.dataset.rm].url);media.splice(+b.dataset.rm,1);renderMedia();if(root.__elfProgress)root.__elfProgress();};});
 box.querySelectorAll("[data-big]").forEach(function(b){b.onclick=function(){media[+b.dataset.big].big=!media[+b.dataset.big].big;renderMedia();};});
 box.querySelectorAll("[data-note]").forEach(function(inp){inp.oninput=function(){media[+inp.dataset.note].note=inp.value;};});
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
if($("hub")){var q=$("q"),sel=$("field"),sortBy=$("sortBy");
 var fieldNames=Object.keys(D.fields).sort();
 fieldNames.forEach(function(f){var o=document.createElement("option");o.value=f;o.textContent=f;sel.appendChild(o);});
 var counts={};D.professions.forEach(function(p){counts[p.field]=(counts[p.field]||0)+1;});
 var maxC=Math.max.apply(null,fieldNames.map(function(f){return counts[f]||0;}));
 $("fieldTiles").innerHTML=fieldNames.map(function(f){return '<button type="button" class="tile" data-field="'+esc(f)+'" aria-pressed="false">'+fieldIcon(f)+'<strong>'+esc(f)+'</strong><small>'+counts[f]+' ELFs — tap to filter</small></button>';}).join("");
 $("fieldChart").innerHTML=fieldNames.map(function(f){return '<div class="bar-row"><span>'+esc(f)+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.round(100*(counts[f]||0)/maxC)+'%"></div></div><strong>'+counts[f]+'</strong></div>';}).join("");
 $("fieldTiles").querySelectorAll(".tile").forEach(function(t){t.onclick=function(){sel.value=(sel.value===t.dataset.field?"":t.dataset.field);render();};});
 function render(){var t=q.value.toLowerCase(),f=sel.value;
  $("fieldTiles").querySelectorAll(".tile").forEach(function(tile){var on=tile.dataset.field===f;tile.classList.toggle("on",on);tile.setAttribute("aria-pressed",on?"true":"false");});
  var list=D.professions.slice().sort(sortBy&&sortBy.value==="name"
    ?function(a,b){return a.name.localeCompare(b.name);}
    :function(a,b){return a.field.localeCompare(b.field)||a.name.localeCompare(b.name);})
   .filter(function(p){return(!f||p.field===f)&&(!t||(p.name+" "+p.field+" "+p.service+" "+p.issues.join(" ")).toLowerCase().indexOf(t)>-1);});
  $("grid").innerHTML=list.map(function(p){return '<article class="card">'+fieldIcon(p.field)+'<br><small>'+esc(p.field)+'</small><h3>'+esc(p.name)+' ELF</h3><p class="mut">Give the problem, photos or video. Get: '+esc(p.service)+'.</p><p>'+p.issues.slice(0,3).map(function(i){return '<span class="chip">'+esc(i)+'</span>';}).join("")+'</p><a class="btn" href="elf.html?id='+p.id+'">Open '+esc(p.name)+' ELF</a></article>';}).join("")
   ||"<p>No match — use the universal maker below, any profession works.</p>";
  $("count").textContent="Showing "+list.length+" of "+D.professions.length+" profession ELFs, "+fieldNames.length+" fields"+(f?" — filtered to "+f:"")+". Legal ELF stays legal-only; these are its networked siblings.";}
 q.oninput=render;sel.onchange=render;if(sortBy)sortBy.onchange=render;render();
 $("makeCustom").onclick=function(){var name=$("customName").value.trim();if(!name){alert("Type a profession first.");return;}
  location.href="elf.html?id=custom&name="+encodeURIComponent(name)+"&field="+encodeURIComponent($("customField").value||"Custom");};}
/* elf page */
if($("elfPage")){var params=new URLSearchParams(location.search),id=params.get("id")||"plumber";
 var prof=id==="custom"?makeCustom(params.get("name"),params.get("field")):(D.professions.slice().sort(function(a,b){return a.field.localeCompare(b.field)||a.name.localeCompare(b.name);}).filter(function(p){return p.id===id;})[0]||D.professions[0]);
 var fld=D.fields[prof.field]||{guardrail:"General organization help; licensed work needs licensed professionals.",safety:"Stop if unsafe; emergency services for immediate danger."};
 document.title=prof.name+" ELF";
 var pi=$("profIcon");if(pi){if(prof.custom){pi.style.display="none";}else pi.src="icons/"+prof.id+".svg";}
 var fb=$("fieldBadge");if(fb)fb.innerHTML=fieldIcon(prof.field)+esc(prof.field);
 var calcDone=false,planDone=false;
 function progress(){var done=[!!($("safetyOk")&&$("safetyOk").checked),
   !!($("describe").value.trim()||media.length),
   !!($("when").value.trim()||$("tried").value.trim()||$("deadline").value.trim()),
   calcDone,planDone,!!($("draft").value.trim()&&$("consent").checked)];
  var n=done.filter(Boolean).length;
  document.querySelectorAll("#steps .step").forEach(function(el,i){el.classList.toggle("done",!!done[i]);el.querySelector("b").textContent=done[i]?"✓":String(i+1);});
  var fill=$("progressFill");if(fill)fill.style.width=Math.round(100*n/6)+"%";
  var bar=$("progressBar");if(bar)bar.setAttribute("aria-valuenow",String(Math.round(100*n/6)));
  var pt=$("progressText");if(pt)pt.textContent=n+" of 6 steps ready"+(n===6?" — complete: plan built, message approved by you.":"");
  document.querySelectorAll(".flow span").forEach(function(el,i){el.classList.toggle("on",i<Math.max(1,n));});
  return n;}
 root.__elfProgress=progress;
 ["safetyOk","describe","when","tried","deadline","consent","draft"].forEach(function(id){var el=$(id);if(el){el.addEventListener("input",progress);el.addEventListener("change",progress);}});
 function sevUpdate(){var v=$("severity").value,idx=["Low","Medium","High","Emergency — escalate now"].indexOf(v);
  var mask=$("sevMask");if(mask)mask.style.width=(75-idx*25)+"%";
  var lab=$("sevLabel");if(lab)lab.textContent="Severity: "+v+(idx===3?" — escalate now, do not wait on this page.":"");}
 if($("severity")){$("severity").addEventListener("change",sevUpdate);sevUpdate();}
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
  progress();
  say("Recognized: "+r.issue+(r.dates.length?". Dates noted: "+r.dates.join(", "):"")+(r.amounts.length?". Amounts noted: "+r.amounts.join(", "):"")+".\nNext: fill When / Severity / Already tried below, check safety, run the calculator, then Build my plan. Escalation if needed: "+prof.party+".");};
 $("calcBtn").onclick=function(){var r=calc(prof.calc,$("ca").value,$("cb").value,$("cc").value);calcDone=true;
  $("calcOut").textContent=r.label+": "+r.value+" ("+r.detail+")";
  var parts=r.parts||[],mx=Math.max.apply(null,parts.map(function(x){return Math.abs(x[1]);}).concat([1]));
  var vis=$("calcVis");if(vis)vis.innerHTML=parts.map(function(x){return '<div class="bar-row"><span>'+esc(x[0])+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.round(100*Math.abs(x[1])/mx)+'%"></div></div><strong>'+(Math.round(x[1]*100)/100)+'</strong></div>';}).join("");
  progress();};
 $("planBtn").onclick=function(){if(!$("safetyOk").checked){alert("Read the safety note and tick the box first.");return;}
  $("plan").value=buildPlan(prof,ans(),media);planDone=true;
  var pv=$("planPreview");if(pv)pv.innerHTML="<h3>ELF PLAN — "+esc(prof.name)+"</h3><p class=\"docmeta\">"+esc(prof.field)+" · By Anonymous of Peace · Free to use · Media stayed on this device, not AI-analyzed · Not a licensed professional</p><p>"+esc($("plan").value)+"</p>";
  progress();
  say("Plan built below — document preview, steps, records, escalation. Copy or download it, then use the message draft only if you approve sending it yourself.");};
 var cp=$("copyPlan");if(cp)cp.onclick=function(){if(!$("plan").value)$("planBtn").click();if($("plan").value&&navigator.clipboard)navigator.clipboard.writeText($("plan").value);};
 $("dlPlan").onclick=function(){if(!$("plan").value)$("planBtn").click();if($("plan").value)download(prof.id+"-elf-plan.txt",$("plan").value);};
 $("draftBtn").onclick=function(){$("draft").value=draftMessage(prof,ans());progress();};
 $("consent").onchange=function(){$("copyDraft").disabled=!$("consent").checked;$("dlDraft").disabled=!$("consent").checked;};
 $("copyDraft").onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText($("draft").value);};
 $("dlDraft").onclick=function(){download(prof.id+"-message-draft.txt",$("draft").value);};
 progress();}
})(typeof window!=="undefined"?window:globalThis);

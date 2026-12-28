/* Per-profession database + database AI (local). */
(function(root){
"use strict";
function recordsFor(prof,fld){
 var r=[],i;
 (prof.issues||[]).forEach(function(x,n){r.push({id:prof.id+"-issue-"+(n+1),kind:"issue",title:x,body:"Recognize: "+x+". Ask when it started, severity, already tried, deadline. Safety: "+fld.safety});});
 ["Safety first: "+fld.safety,"Confirm symptom and when it happens","Gather records: "+prof.records,"List tools/parts/materials; price with calculator","Smallest reversible step first; photo before/after on device","Verify against original symptom","Record done/cost/date; download plan","Escalate to "+prof.party].forEach(function(x,n){r.push({id:prof.id+"-step-"+(n+1),kind:"guided-step",title:"Step "+(n+1),body:x});});
 r.push({id:prof.id+"-records",kind:"records",title:"Records to keep",body:prof.records});
 r.push({id:prof.id+"-calculator",kind:"calculator",title:"Calculator: "+prof.calc,body:"Tailored "+prof.calc+" calculator inside the ELF app; real math on device."});
 r.push({id:prof.id+"-guardrail",kind:"guardrail",title:"Guardrail",body:fld.guardrail});
 r.push({id:prof.id+"-escalation",kind:"escalation",title:"Escalation",body:prof.party});
 r.push({id:prof.id+"-service",kind:"service",title:prof.name+" service",body:prof.service});
 r.push({id:prof.id+"-media",kind:"media-intake",title:"Photo/video intake",body:"Take/attach photo or video in the ELF app; previews on device, never uploaded, no cloud vision."});
 r.push({id:prof.id+"-network",kind:"network",title:"Network",body:"Singularity main AI, Jobs, Maker"+(prof.legal?", Law Library, Legal ELF":"")+". Registry: singularity-registry.json"});
 return r;}
function searchDb(records,q){q=(q||"").toLowerCase();var words=q.split(/[^a-z0-9]+/).filter(function(w){return w.length>2;});
 return records.map(function(r){var s=0,h=(r.kind+" "+r.title+" "+r.body).toLowerCase();words.forEach(function(w){if(h.indexOf(w)>-1)s++;});return{r:r,s:s};})
 .filter(function(x){return x.s>0;}).sort(function(a,b){return b.s-a.s;}).map(function(x){return x.r;});}
var api={recordsFor:recordsFor,searchDb:searchDb};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.ProfessionDB=api;
if(typeof document==="undefined")return;
var D=root.ELF_PROFESSIONS,params=new URLSearchParams(location.search),id=params.get("id")||"plumber";
var prof=D.professions.filter(function(p){return p.id===id;})[0]||D.professions[0];
var fld=D.fields[prof.field],records=recordsFor(prof,fld);
function $(i){return document.getElementById(i);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
document.title=prof.name+" ELF Database";
$("title").textContent=prof.name+" ELF Database"+(/database-original/.test(location.pathname)?" (original)":" 2.0");
$("sub").textContent=records.length+" records: issues, guided steps, records, calculator, guardrails, escalation, media intake, network. Own database for this profession, networked to all profession ELFs and Singularity AI.";
$("elfLink").href="elf.html?id="+prof.id;$("origLink").href="original.html?id="+prof.id;
var dbo=$("dbOrig");if(dbo)dbo.href="database-original.html?id="+prof.id;
var ml=$("manifestLink");if(ml)ml.href="manifests/"+prof.id+"-2.0.webmanifest";
var kinds=[...new Set(records.map(function(r){return r.kind;}))];
kinds.forEach(function(k){var o=document.createElement("option");o.value=k;o.textContent=k;$("kind").appendChild(o);});
function render(){var f=$("filter").value.toLowerCase(),k=$("kind").value;
 $("records").innerHTML=records.filter(function(r){return(!k||r.kind===k)&&(!f||(r.title+" "+r.body).toLowerCase().indexOf(f)>-1);})
 .map(function(r){return '<article class="card" style="margin:8px 0"><small>'+esc(r.kind)+' · '+esc(r.id)+'</small><h3>'+esc(r.title)+'</h3><p class="mut">'+esc(r.body)+'</p></article>';}).join("")||"<p>No records match.</p>";}
$("filter").oninput=render;$("kind").onchange=render;render();
function say(t,me){var d=document.createElement("div");d.className="msg "+(me?"me":"elf");d.textContent=t;$("chat").appendChild(d);}
say("I am the "+prof.name+" database AI (local). Ask about an issue, steps, records, calculator or escalation and I will pull the matching records.");
$("ask").onclick=function(){var q=$("q").value.trim();if(!q)return;say(q,true);$("q").value="";
 var hits=searchDb(records,q).slice(0,4);
 say(hits.length?hits.map(function(r){return "• "+r.title+": "+r.body;}).join("\n"):"No record matched. Try an issue word like: "+prof.issues.join(", ")+". Or ask Singularity main AI from the top link.");};
$("dlDb").onclick=function(){var payload={database:prof.id+"-elf-database",profession:prof.name,field:prof.field,version:"2.0",author:"Anonymous of Peace",records:records};
 var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,1)],{type:"application/json"}));a.download=prof.id+"-elf-database.json";a.click();};
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
var deferred=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;});
var ib=$("installBtn");if(ib)ib.onclick=function(){if(deferred)deferred.prompt();else $("installNote").textContent="Use browser menu: Install app / Add to Home Screen.";};
})(typeof window!=="undefined"?window:globalThis);

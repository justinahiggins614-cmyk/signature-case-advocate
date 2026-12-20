/* ELF 2.0 navigation — tab routing (hash), keyboard shortcuts, breadcrumbs.
   Views: chat (default), case, evidence, packet, help. Hash keeps back button working. */
(function(){
'use strict';
var VIEWS=['chat','case','evidence','packet','help'];
function show(view,focus){
  if(VIEWS.indexOf(view)<0)view='chat';
  VIEWS.forEach(function(v){
    var p=document.getElementById('view-'+v);
    if(p)p.hidden=(v!==view);
    document.querySelectorAll('[data-nav="'+v+'"]').forEach(function(b){
      if(v===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
      if(b.getAttribute('role')==='tab')b.setAttribute('aria-selected',v===view?'true':'false');
    });
  });
  var crumb=document.getElementById('crumb-view');
  if(crumb)crumb.textContent=view.charAt(0).toUpperCase()+view.slice(1);
  if(location.hash!=='#'+view)history.replaceState(null,'','#'+view);
  if(focus){var h=document.querySelector('#view-'+view+' h2, #view-'+view+' h1');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}
  document.dispatchEvent(new CustomEvent('elf2:view',{detail:{view:view}}));
}
window.ELF2_NAV={show:show,views:VIEWS};
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-nav]');
  if(b){e.preventDefault();show(b.getAttribute('data-nav'),true);window.scrollTo({top:0,behavior:'smooth'});}
});
window.addEventListener('hashchange',function(){show(location.hash.replace('#','')||'chat',false);});
document.addEventListener('keydown',function(e){
  var tag=(e.target&&e.target.tagName)||'';
  var typing=/INPUT|TEXTAREA|SELECT/.test(tag)||e.target.isContentEditable;
  if(e.key==='/'&&!typing){e.preventDefault();var s=document.getElementById('global-search');if(s){show('case',false);s.focus();}}
  if(e.key==='Escape'){document.querySelectorAll('dialog[open]').forEach(function(d){d.close();});}
});
document.addEventListener('DOMContentLoaded',function(){show(location.hash.replace('#','')||'chat',false);});
})();

/* ELF 2.0 theme — dark/light remembered on this device (elf2: namespace). */
(function(){
'use strict';
var KEY='elf2:theme';
function stored(){try{return localStorage.getItem(KEY);}catch(e){return null;}}
function apply(t){
  document.documentElement.setAttribute('data-theme',t);
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',t==='light'?'#f4f6fc':'#060b18');
  document.querySelectorAll('[data-theme-toggle]').forEach(function(b){
    b.setAttribute('aria-label','Switch to '+(t==='light'?'dark':'light')+' theme');
    b.setAttribute('aria-pressed',t==='light'?'true':'false');
  });
}
var initial=stored()||(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
apply(initial);
window.ELF2_THEME={
  get:function(){return document.documentElement.getAttribute('data-theme');},
  toggle:function(){
    var next=this.get()==='light'?'dark':'light';
    try{localStorage.setItem(KEY,next);}catch(e){}
    apply(next);return next;
  },
  set:function(t){try{localStorage.setItem(KEY,t);}catch(e){}apply(t);}
};
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-theme-toggle]');
  if(b)window.ELF2_THEME.toggle();
});
})();

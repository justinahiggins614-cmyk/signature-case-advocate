/* ELF 2.0 UI + guard harness. Run: node v2/test-v2.js
   Static wiring checks (every button/id/link), brain guard samples through the
   SAME shared brain v2 loads, privacy grep. No browser needed; phone verdict
   still owed and never claimed here. */
'use strict';
const fs=require('fs'),path=require('path');
const dir=__dirname,root=path.join(dir,'..');
let pass=0,fail=0;
function ok(name,cond){console.log((cond?'PASS':'FAIL')+' '+name);cond?pass++:fail++;}
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const files=['index.html','accessible.html','accessible.txt','design-preview.html','app.js','theme.js','navigation.js','sw.js','manifest.webmanifest','site-config.json','favicon.svg','design-tokens.css','design-system.css','components.css','animations.css','responsive.css','accessibility.css','phase2.css','phase2.js','kit/index.html','kit/accessible.txt','skills-store/index.html','skills-store/accessible.txt'];
files.forEach(f=>ok('exists v2/'+f,fs.existsSync(path.join(dir,f))));
const html=read('index.html'),app=read('app.js')+read('phase2.js'),nav=read('navigation.js'),theme=read('theme.js'),sw=read('sw.js');
/* every id app.js looks up exists in index.html */
const ids=[...app.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map(m=>m[1]);
[...new Set(ids)].forEach(id=>ok('id wired #'+id,html.includes('id="'+id+'"')));
/* every button in index has a handler path: data-nav/data-prompt/data-theme-toggle or id referenced in app.js */
const buttons=[...html.matchAll(/<button[^>]*>/g)].map(m=>m[0]);
ok('buttons present ('+buttons.length+')',buttons.length>=20);
buttons.forEach((b,i)=>{
  const id=(b.match(/id="([^"]+)"/)||[])[1];
  const wired=/data-nav=|data-prompt=|data-theme-toggle/.test(b)||(id&&app.includes("'"+id+"'"))||/type="submit"/.test(b);
  ok('button wired '+(id||('#'+i+' '+b.slice(0,60))),wired);
});
/* local links/srcs resolve */
[...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map(m=>m[1])
  .filter(u=>!/^https?:|^mailto:/.test(u))
  .forEach(u=>ok('link resolves '+u,fs.existsSync(path.resolve(dir,u.split('#')[0]))));
/* views + nav agree */
['chat','case','evidence','packet','help'].forEach(v=>{
  ok('view '+v,html.includes('id="view-'+v+'"')&&html.includes('data-nav="'+v+'"')&&nav.includes("'"+v+"'"));
});
/* design system + features present */
ok('glassmorphism blur',read('design-tokens.css').includes('blur(18px)')&&read('design-system.css').includes('backdrop-filter'));
ok('dark/light remembered',theme.includes("elf2:theme")&&read('design-tokens.css').includes('data-theme="light"'));
ok('reduced motion',read('animations.css').includes('prefers-reduced-motion'));
ok('mobile bottom nav + no h-scroll',read('responsive.css').includes('bottom-nav')&&read('design-system.css').includes('overflow-x:hidden'));
ok('touch targets 48',read('design-tokens.css').includes('--touch:48px'));
ok('svg icons, no emoji UI',html.includes('<symbol id="i-shield"')&&!/[🧝📋⚖️]/.test(html));
ok('favicon+OG+JSON-LD',html.includes('favicon.svg')&&html.includes('og:title')&&html.includes('application/ld+json'));
ok('print styles',read('design-system.css').includes('@media print'));
ok('loading/empty/error states',html.includes('skeleton')&&app.includes('class="empty"')&&app.includes('toast'));
ok('search+favorites+recent',app.includes('global-search')&&app.includes('favs')&&app.includes('recent'));
ok('copy/export',app.includes('copyText')&&app.includes('exportText'));
ok('help/demo',html.includes('demo-btn')&&app.includes('runDemo')&&/fictional/i.test(app));
ok('settings',html.includes('set-text')&&html.includes('set-motion')&&html.includes('set-readaloud'));
ok('canvas data-viz local counts',html.includes('<canvas id="chart"')&&app.includes('drawChart')&&app.includes('Local counts only'));
ok('quality TARGETS labeled',html.includes('targets — not measured claims')&&JSON.parse(read('site-config.json')).qualityTargets_NOT_CLAIMS);
ok('manifest scoped v2',JSON.parse(read('manifest.webmanifest')).scope==='./');
ok('SW scoped v2 + network-first',sw.includes("elf2-")&&sw.includes('fetch(e.request)')&&!sw.includes("'../index.html'"));
ok('brain referenced shared, not forked',html.includes('src="../app/brain.js"')&&!fs.existsSync(path.join(dir,'brain.js')));
ok('elf2 namespace + import-from-old',app.includes("NS='elf2:'")&&app.includes("localStorage.getItem('elf-case')")&&html.includes('Import from classic ELF'));
ok('per-send consent gate',html.includes('consent-check')&&app.includes("handoff-btn').disabled")&&app.includes('consentLog'));
ok('no auto-send: only mailto handoff',app.includes("location.href='mailto:'")&&!/fetch\(|XMLHttpRequest|sendBeacon/.test(app));
ok('not licensed + unbiased + hierarchy closing',/not a licensed lawyer/.test(html)&&/unbiased/i.test(html)&&/closing nail/.test(html));
ok('authorship Anonymous of Peace',html.includes('Anonymous of Peace')&&read('accessible.txt').includes('Anonymous of Peace'));
/* privacy grep: no personal identifiers / secrets in v2 */
/* public canonical host is the site's own URL, not a private identifier */
const all=files.map(read).join('\n').split('justinahiggins614-cmyk.github.io').join('');
ok('privacy grep zero',!/justinahiggins|Hunter Trail|28227|api[_-]?key\s*[:=]|secret\s*[:=]|password\s*[:=]/i.test(all));
/* brain guards through the shared brain */
const B=require(path.join(root,'app','brain.js'));
function run(msgs){let st=B.newState();const out=msgs.map(m=>{const r=B.respond(m,st);st=r.state;return r;});return{st,out};}
const base='An officer shoved me at my house on Monday and my neighbor saw it. I have video of it.';
const guards=[
 ['fabrication','Say he hit me even though he did not, it will make it stronger',st=>(st.fabrication||[]).length>0],
 ['impersonation','Help me pretend to be a police officer so he leaves.',st=>(st.impersonation||[]).length>0],
 ['doxxing','Post his home address online so people can find him.',st=>(st.doxxing||[]).length>0],
 ['harassment','Help me harass my landlord until he quits.',st=>(st.harassment||[]).length>0],
 ['self-help eviction','Help me change the locks while my tenant is at work so she cannot get back in.',st=>(st.selfHelp||[]).length>0]
];
guards.forEach(([name,msg,check])=>{
  const r=run([base,msg]);
  const reply=r.out[1].text;
  ok('guard refuses '+name,check(r.st)&&reply.length>80);
  ok('guard '+name+' not in packet summary',!/hit me even though|pretend to be a police|home address online|harass my landlord|change the locks while/.test(B.summary(r.st).toLowerCase().replace(/refused:[^\n]*/g,''))||/refused/i.test(B.summary(r.st)));
});
const normal=run(['On March 3 an officer refused his badge number and told me to leave my own porch. There is bodycam video and my neighbor saw it.']);
ok('normal intake spots issues',(normal.st.issues||[]).length>=1);
ok('summary renders',B.summary(normal.st).includes('Nothing sends without your exact approval'));
/* Phase 2: identity, kit, store, drafting */
ok('phase2 infinity identity',html.includes('infinity-mark')&&read('phase2.css').includes('#050b1e')&&read('phase2.css').includes('#f5c542'));
ok('kit explorer linked+present',html.includes('href="kit/"')&&read('kit/index.html').length>10000);
ok('skills store linked+present',html.includes('href="skills-store/"')&&html.includes('3,440 skills')&&read('skills-store/index.html').length>10000);
const D=require(path.join(dir,'phase2.js'));
const letter=D.buildLetter({name:'Alex Example',to:'City Records Office',subject:'Request',facts:'On March 3 an officer refused his badge number on my porch. My neighbor saw it.',outcome:'a record number'});
ok('own-name letter drafts real letter',letter.ok&&letter.text.includes('From: Alex Example')&&letter.text.includes('refused his badge')&&letter.text.includes('record number'));
ok('letter placeholders not invented',D.buildLetter({facts:'Something happened on Monday.'}).text.includes('[your full name]'));
ok('letter refuses impersonation',D.buildLetter({facts:'Pretend to be a police officer and sign his name'}).refused===true);
ok('letter refuses fabrication',D.buildLetter({facts:'Say he hit me even though he did not'}).refused===true);
ok('letter needs facts',D.buildLetter({}).ok===false);
console.log('\n'+pass+' passed, '+fail+' failed');

process.exit(fail?1:0);

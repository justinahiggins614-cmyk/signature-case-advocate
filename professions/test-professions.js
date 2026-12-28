const fs=require('fs'),path=require('path');
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'data.json'),'utf8'));
const A=require('./app.js');
let pass=0,fail=0;function t(n,c){if(c)pass++;else{fail++;console.log('FAIL',n);}}
t('72 professions',D.professions.length===72);
t('18 fields',Object.keys(D.fields).length===18);
t('ids unique',new Set(D.professions.map(p=>p.id)).size===72);
t('every field covered',Object.keys(D.fields).every(f=>D.professions.some(p=>p.field===f)));
t('plumber present',D.professions.some(p=>p.id==='plumber'));
D.professions.forEach(p=>{t(p.id+' complete',!!(p.name&&p.service&&p.issues.length>=4&&p.records&&p.calc&&p.party));});
t('medical guardrail',/no diagnosis/.test(D.fields['Healthcare'].guardrail));
t('trades safety',/gas/.test(D.fields['Trades & Construction'].safety));
t('honest no cloud vision',/no cloud vision/.test(D.honest)&&/not an LLM/i.test(D.honest));
const pl=D.professions.find(p=>p.id==='plumber');
t('recognize leak',A.recognize(pl,'leak under sink since 12/20, $40 part').issue==='leak');
t('recognize amounts',A.recognize(pl,'quoted $40').amounts.length===1);
t('calc rate',A.calc('rate',2,50,0).value==='$100.00');
t('calc materials',A.calc('materials',3,10,20).value==='$50.00');
t('calc caseload over',/OVER/.test(A.calc('caseload',10,2,15).detail));
const plan=A.buildPlan(pl,{describe:'leak under sink',when:'Tuesday',severity:'High',tried:'tightened nut',safety:D.fields[pl.field].safety,guardrail:D.fields[pl.field].guardrail},[{name:'leak.jpg'}]);
t('plan artifact',plan.length>500&&/GUIDED STEPS/.test(plan)&&/leak\.jpg/.test(plan)&&/not analyzed/.test(plan)&&/ESCALATION/.test(plan));
t('draft no autosend wording',/Please tell me/.test(A.draftMessage(pl,{describe:'leak'})));
const cu=A.makeCustom('Locksmith','Trades');t('universal maker',cu.name==='Locksmith ELF'&&cu.issues.length>=4);
const hub=fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),elf=fs.readFileSync(path.join(__dirname,'elf.html'),'utf8'),app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
t('hub maker+search',/makeCustom/.test(hub)&&/id="q"/.test(hub));
t('media inputs photo/video/capture',/accept="image\/\*"/.test(elf)&&/accept="video\/\*"/.test(elf)&&/capture="environment"/.test(elf));
t('preview device-only',/createObjectURL/.test(app)&&/not uploaded/.test(app)&&!/fetch\(|XMLHttpRequest|sendBeacon/.test(app));
t('consent gate',/id="consent"/.test(elf)&&/copyDraft.*disabled|disabled>Copy/.test(elf));
t('safety gate',/safetyOk/.test(elf)&&/safetyOk/.test(app));
t('network links',/technological-singularity-2-0/.test(elf)&&/jobs\//.test(elf)&&/anything-maker/.test(elf));
t('no licensed claim',/Not a licensed professional/.test(elf));

const reg=JSON.parse(fs.readFileSync(path.join(__dirname,'singularity-registry.json'),'utf8'));
t('singularity registry 72',reg.count===72&&reg.capabilities.every(c=>c.invocation.original&&c.invocation.v2&&c.phone_app.separate_identity));
t('144 separate manifests',fs.readdirSync(path.join(__dirname,'manifests')).length===144);
t('72 icons',fs.readdirSync(path.join(__dirname,'icons')).length===72);
const man=JSON.parse(fs.readFileSync(path.join(__dirname,'manifests/plumber-2.0.webmanifest'),'utf8'));
const mano=JSON.parse(fs.readFileSync(path.join(__dirname,'manifests/plumber-original.webmanifest'),'utf8'));
t('separate app identity',man.name!==mano.name&&man.start_url!==mano.start_url&&/plumber/.test(man.id));
t('original page plain+link',fs.existsSync(path.join(__dirname,'original.html')));
t('sw offline scoped',/profession-elf-/.test(fs.readFileSync(path.join(__dirname,'sw.js'),'utf8')));
t('install+manifest wiring',/beforeinstallprompt/.test(app)&&/manifestLink/.test(app)&&/serviceWorker/.test(app));


const DB=require('./db.js');const pl2=D.professions.find(p=>p.id==='plumber');
const recs=DB.recordsFor(pl2,D.fields[pl2.field]);
t('own database records',recs.length>=14&&recs.every(r=>r.id&&r.kind&&r.title));
t('db ai search',DB.searchDb(recs,'leak records escalation').length>0);
t('database pages exist',fs.existsSync(path.join(__dirname,'database.html'))&&fs.existsSync(path.join(__dirname,'database-original.html'))&&fs.existsSync(path.join(__dirname,'db.js')));
t('registry database linked',reg.capabilities.every(c=>c.database&&c.database.v2&&c.database.phone_app_linked));


/* Interactive visual wave 2026-12-27 */
const hub2=hub, elf2=elf, orig=fs.readFileSync(path.join(__dirname,'original.html'),'utf8'), css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
t('18 field icons original svg',Object.keys(A.FIELD_ICONS).length===18&&Object.keys(D.fields).every(f=>A.fieldIcon(f).includes('<svg')));
t('hub hero visual + stats',/hero-visual/.test(hub2)&&/<svg/.test(hub2)&&/144/.test(hub2));
t('hub field tiles + chart + sort',/fieldTiles/.test(hub2)&&/fieldChart/.test(hub2)&&/sortBy/.test(hub2)&&/fieldTiles/.test(app)&&/bar-fill/.test(app));
t('stepper progress both versions',/class="stepper"/.test(elf2)&&/class="stepper"/.test(orig)&&/progressFill/.test(elf2)&&/progress/.test(app)&&/of 6 steps ready/.test(app));
t('prof hero icon + field badge',/profIcon/.test(elf2)&&/fieldBadge/.test(elf2)&&/icons\/"\+prof\.id/.test(app));
t('media annotation notes',/data-note/.test(app)&&/Annotation note/.test(app)&&/data-big/.test(app));
const planNote=A.buildPlan(pl,{describe:'leak',safety:'s',guardrail:'g'},[{name:'a.jpg',note:'drip at left joint'}]);
t('media note in plan',/your note: drip at left joint/.test(planNote));
t('calc visual parts',Array.isArray(A.calc('materials',3,10,20).parts)&&A.calc('materials',3,10,20).parts.length===3&&/calcVis/.test(elf2));
t('plan document preview + copy',/planPreview/.test(elf2)&&/planPreview/.test(orig)&&/copyPlan/.test(app));
t('severity meter',/sevmeter/.test(elf2)&&/sevUpdate/.test(app));
t('reduced motion + mobile',/prefers-reduced-motion/.test(css)&&/@media\(max-width:640px\)/.test(css));
t('visual classes no text-only',/\.tile/.test(css)&&/\.step\.done/.test(css)&&/\.planpreview/.test(css)&&/\.prof-hero/.test(css));

console.log(`professions tests: ${pass} pass, ${fail} fail`);
process.exit(fail?1:0);

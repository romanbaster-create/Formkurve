const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const catalogue=n=>JSON.parse(html.match(new RegExp('const '+n+' = (.*);\\n'))[1]);
const recipes=catalogue('AUSSIE_RECIPES'),old=catalogue('HIGH_PROTEIN_COLLECTION'),more=catalogue('HIGH_PROTEIN_MORE');
const ledger=JSON.parse(fs.readFileSync(path.join(root,'Aussie-Fitness_Sichtungsstand.json'),'utf8'));
const ru=JSON.parse(html.match(/const AUSSIE_RECIPES = .*;\nObject.assign\(I18N_RU,(.*)\);\n/)[1]);
function fn(name){const start=html.indexOf(`function ${name}(`);assert(start>=0,name);const tail=html.slice(start);const m=/\n(?=(?:async )?function |const |let |\/\*|\/\/)/.exec(tail);return m?tail.slice(0,m.index):tail;}
for(const [i,m] of [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].entries())new vm.Script(m[1],{filename:'inline-'+i});
const ctx={console,assert,URL,recipes,ru,old,more};vm.createContext(ctx);
let code=`
let LANG='de';const AUSSIE_RECIPES=recipes,HIGH_PROTEIN_COLLECTION=old,HIGH_PROTEIN_MORE=more;
const PHOTO=new Map(),HP_ART_NAMES=old.map(r=>r.n),HP_MORE_ART_NAMES=more.map(r=>r.n),AUSSIE_ART_NAMES=recipes.map(r=>r.n);
const HP_ART_FILE='./hp-art-f018e5156aea.png',HP_MORE_ART_FILE='./hp-more-67e695187391.png',AUSSIE_ART_FILE='./aussie-art-6f25b7f9a3d8.png';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');const imgGet=()=>'';
const fmt=(n,d=0)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:d});
const entryVals=e=>({k:e.g*e.k100/100,p:e.g*e.p100/100,c:e.g*e.c100/100,f:e.g*e.f100/100});
const allRecipes=()=>[...old,...more,...recipes];
`;
for(const name of ['recTotals','normalPortionKcal','highProteinSourceHTML','generatedRecipeArt','recipePhotoHTML','recipeCardPhoto','wholeEggAmount','recMatch','aussieGuideHTML','highProteinGuideHTML','recipePublicTags'])code+='\n'+fn(name);
vm.runInContext(code,ctx);
vm.runInContext(`
const original=JSON.stringify(recipes);
assert.equal(recipes.length,24);assert(recipes[0].tags.includes('wraps')&&!recipes[0].tags.includes('pasta'));assert(recipes.filter(r=>r.tags.includes('pasta')).every(r=>r.ing.some(e=>/Nudeln/.test(e.n))));assert.equal(new Set([...old,...more,...recipes].map(r=>r.n)).size,70);
assert.equal(new Set([...old,...more,...recipes].map(r=>r.hpSource.url.replace('/p/','/reel/').split('/').filter(Boolean).at(-1))).size,70,'no source duplicated in sourced collections');
assert.equal(recipes.filter(r=>r.cat==='s').length,4);assert.equal(recipes.filter(r=>recMatch(r,'high protein')).length,18);
assert.equal(allRecipes().filter(r=>recMatch(r,'aussiefitness')).length,33);
assert.equal(allRecipes().filter(r=>recMatch(r,'aussie-main')).length,29);
assert.equal(allRecipes().filter(r=>recMatch(r,'aussie-dessert')).length,4);
assert(aussieGuideHTML().includes('33 Aussie-Rezepte'));assert(aussieGuideHTML().includes('24 neu'));assert(highProteinGuideHTML().includes('64 recherchierte'));
for(const [i,r] of recipes.entries()){
 const T=recTotals(r),k=T.k/r.serv,p=T.p/r.serv;
 assert(r.ing.every(e=>['g','k100','p100','c100','f100'].every(a=>Number.isFinite(e[a])&&e[a]>=0)));
 assert(r.ing.every(e=>!/(gekocht|gebraten|gegart|Eiklar|Eigelb|Eiweiß,)/i.test(e.n)),'raw-only ingredient references');
 if(r.cat==='s'){assert(k<400&&p>=20&&p<35);assert(r.serv===4);assert(r.ing.find(e=>e.n==='Ganze Eier').g/r.serv===50);}
 else {assert(k>=500&&k<700);assert(T.g/r.serv<600);}
 for(const e of r.ing.filter(e=>e.n==='Ganze Eier')){assert(e.g%50===0);assert.equal(e.por,50);assert(/Ei|Eier/.test(wholeEggAmount(e,e.g)));}
 assert(ru[r.n]);assert(r.steps.length===4&&r.steps.every(t=>ru[t]&&ru[t]!==t),'DE/RU instructions');
 assert(r.hpSource.url.startsWith('https://www.instagram.com/_aussiefitness/reel/'));assert(highProteinSourceHTML(r).includes(r.hpSource.url));
 assert(!recipePublicTags(r).some(t=>t==='aussie-neu'||t==='aussiefitness'||t.startsWith('hp-')));
 const art=recipePhotoHTML(r);assert(generatedRecipeArt(r).index===i);assert(art.includes('background-size:400% 600%'));assert(art.includes('background-position:'+i%4*100/3+'% '+Math.floor(i/4)*20+'%'));assert(art.includes('KI-generiertes Servierbild'));
 for(const budget of [0,150,240,350,490,570,750,900]){const n=normalPortionKcal(r,budget);assert(n<=budget+1e-8&&n<=k+1e-8);}
}
const r=recipes[0];PHOTO.set(r.n,'blob:my-photo');assert(recipePhotoHTML(r).includes('blob:my-photo'));assert(!recipePhotoHTML(r).includes('hp-art'));
LANG='ru';assert(aussieGuideHTML().includes('33 рецепта'));assert(highProteinSourceHTML(r).includes(r.hpSource.adaptationRu));
for(const url of ['javascript:alert(1)','https://www.instagram.com.evil.example/x','https://evil@www.instagram.com/x'])assert.equal(highProteinSourceHTML({...r,hpSource:{url}}),'');
assert.equal(JSON.stringify(recipes),original,'viewing/filtering leaves catalogue unchanged');
`,ctx);
assert.equal(ledger.reviewedCount,69);assert.equal(ledger.entries.length,69);assert.equal(new Set(ledger.entries.map(x=>x.postId)).size,69);
assert.equal(ledger.entries.filter(x=>x.status==='imported_this_batch').length,24);assert.equal(ledger.entries.filter(x=>x.status==='already_present').length,9);
assert.deepEqual(recipes,JSON.parse(fs.readFileSync(path.join(root,'Aussie-Fitness-24_Rezepte.json'),'utf8')));
assert(html.includes('HIGH_PROTEIN_MORE,AUSSIE_RECIPES,BEEF_RECIPES'));
assert(html.includes('recCat === "aussiefitness" ? AUSSIE_SUB : REC_SUB'));
assert(html.includes('recF === "aussie-dessert") lsSet(browseKey("protein"),0)'));
assert(html.includes('if(key==="aussiefitness"&&!imgGet("c:"+key))return recipePhotoHTML'));
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert(sw.includes('itogo-v93-aussie-recipe-categories'));assert(sw.includes('./aussie-art-6f25b7f9a3d8.png'));
console.log('PASS: 69 source posts, 24 new recipes, no duplicate sources; 18 >60g meals, two normal smaller pizzas/calzoni and four small desserts; raw weights, whole eggs, DE/RU, photo coordinates, user photo priority, numeric filters, creator categories, immutable data and offline image.');

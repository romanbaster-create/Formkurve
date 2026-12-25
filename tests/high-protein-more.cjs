const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const catalogue=name=>JSON.parse(html.match(new RegExp('const '+name+' = (.*);\\n'))[1]);
const recipes=catalogue('HIGH_PROTEIN_MORE'),old=catalogue('HIGH_PROTEIN_COLLECTION'),aussie=catalogue('AUSSIE_RECIPES');
function fn(name){const start=html.indexOf(`function ${name}(`);assert(start>=0,name);const tail=html.slice(start);const m=/\n(?=(?:async )?function |const |let |\/\*|\/\/)/.exec(tail);return m?tail.slice(0,m.index):tail;}
const ru=JSON.parse(html.match(/const HIGH_PROTEIN_MORE = .*;\nObject.assign\(I18N_RU,(.*)\);\n/)[1]);
const ctx={console,assert,URL,recipes,ru,old,aussie};vm.createContext(ctx);
let code=`
let LANG='de';const PHOTO=new Map(),HP_ART_NAMES=old.map(r=>r.n),HP_MORE_ART_NAMES=recipes.map(r=>r.n);
const HP_ART_FILE='./hp-art-f018e5156aea.png',HP_MORE_ART_FILE=${JSON.stringify('./'+fs.readdirSync(root).find(n=>/^hp-more-.*\.png$/.test(n)))};
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=(n,d=0)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:d});const imgGet=()=>'';
const entryVals=e=>({k:e.g*e.k100/100,p:e.g*e.p100/100,c:e.g*e.c100/100,f:e.g*e.f100/100});
const RECIPE_RAW={}; const HIGH_PROTEIN_COLLECTION=old,HIGH_PROTEIN_MORE=recipes,AUSSIE_RECIPES=aussie; const roundG=g=>g<20?Math.round(g):g<200?Math.round(g/5)*5:Math.round(g/10)*10;const r1=x=>Math.round(x*10)/10;
`;
for(const name of ['recTotals','normalPortionKcal','highProteinSourceHTML','generatedRecipeArt','recipePhotoHTML','recipeCardPhoto','wholeEggAmount','highProteinGuideHTML'])code+='\n'+fn(name);
code+='\n'+html.match(/const recipeGrams = .*;/)[0];
vm.runInContext(code,ctx);
vm.runInContext(`
assert(highProteinGuideHTML().includes('64 recherchierte'));assert(highProteinGuideHTML().includes('18 neue'));assert.equal(recipeGrams({g:.4},.5),.2);assert.equal(fmt(recipeGrams({g:.4},.5),2),'0,2');assert.equal(recipeGrams({g:300},.51),155);
assert.equal(recipes.length,16);assert.equal(new Set([...old,...recipes].map(r=>r.n)).size,46);
assert.equal(new Set(recipes.map(r=>r.hpSource.profile)).size,5);
const original=JSON.stringify(recipes);
for(const [i,r] of recipes.entries()){
 const T=recTotals(r),k=T.k/r.serv,p=T.p/r.serv;
 assert(p>60 && p<75,r.n+' protein');assert(k>=500&&k<725,r.n+' kcal');
 assert(T.g/r.serv<=700,r.n+' practical raw mass');
 assert(r.ing.every(e=>['g','k100','p100','c100','f100'].every(a=>Number.isFinite(e[a])&&e[a]>=0)));
 assert(r.ing.every(e=>!/(gekocht|gebraten|gegart|Eiklar|Eiweiß,|Eigelb)/i.test(e.n)),'raw-only references');
 for(const e of r.ing.filter(e=>/ei|egg/i.test(e.n)&&e.n==='Ganze Eier')){
  assert.equal(e.por,50);assert.equal(e.g%50,0);assert(/Ei|Eier/.test(wholeEggAmount(e,e.g)));
 }
 assert.equal(r.steps.length,4);assert(ru[r.n]);assert(r.steps.every(t=>ru[t]&&ru[t]!==t),'Russian instructions');
 const src=highProteinSourceHTML(r);assert(src.includes(r.hpSource.url));assert(src.includes(r.hpSource.label));assert(!src.includes('@'+r.hpSource.label));
 assert.equal(generatedRecipeArt(r).index,i);const art=recipePhotoHTML(r);assert(art.includes('background-size:400% 400%'));assert(art.includes('KI-generiertes Servierbild'));
 assert(art.includes('background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%'));
 for(const budget of [0,150,350,490,570,750,900]){
  const amount=normalPortionKcal(r,budget);assert(amount<=budget+1e-8);assert(amount<=k+1e-8);
  assert(Math.abs(amount-k*Math.min(1,budget/k))<1e-8);
 }
 const one=JSON.parse(JSON.stringify(r));one.ing[0].g+=10;assert.equal(JSON.stringify(recipes),original,'separate recipe edit cannot alter catalogue');
}
const base=recipes[0];PHOTO.set(base.n,'blob:own');assert(recipePhotoHTML(base).includes('blob:own'));assert(!recipePhotoHTML(base).includes('hp-art'));
for(const url of ['javascript:alert(1)','http://mealprepmanual.com/x','https://mealprepmanual.com.evil.example/x','https://evil.example/','https://evil@mealprepmanual.com/x','https://mealprepmanual.com@evil.example/x'])assert.equal(highProteinSourceHTML({...base,hpSource:{url}}),'');
LANG='ru';assert(highProteinSourceHTML(recipes[1]).includes(recipes[1].hpSource.adaptationRu));
assert.equal(JSON.stringify(recipes),original);
`,ctx);
assert(html.includes('HIGH_PROTEIN_COLLECTION,HIGH_PROTEIN_MORE,AUSSIE_RECIPES,BEEF_RECIPES'));
assert(html.includes('["hp-neu-dezember","🆕 Neu: 16 Rezepte"]'));
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert(sw.includes('itogo-v93-aussie-recipe-categories'));
for(const f of fs.readdirSync(root).filter(n=>/^hp-(art|more)-.*\.png$/.test(n)))assert(sw.includes('./'+f));
assert.deepEqual(recipes,JSON.parse(fs.readFileSync(path.join(root,'High-Protein-16_Rezepte.json'),'utf8')));
console.log('PASS: 16 distinct recipes from 5 sources; >60g protein, 500–725 kcal, raw ingredients, whole eggs, DE/RU, photo coordinates, own photo priority, safe links, offline assets and bounded portions.');

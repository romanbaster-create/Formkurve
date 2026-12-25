const path=require('node:path'),ROOT=path.join(__dirname,'..');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
function fn(name){const start=html.indexOf(`function ${name}(`);assert(start>=0,name);const tail=html.slice(start);const m=/\n(?=(?:async )?function |const |let |\/\*|\/\/)/.exec(tail);return m?tail.slice(0,m.index):tail;}
const ctx={console,assert,recipes:JSON.parse(fs.readFileSync(path.join(ROOT,'Aussie-Fitness-24_Rezepte.json'),'utf8'))};vm.createContext(ctx);
let code=`
const I18N_RU={}; let profile={person:'Roman'}, daily=1630, used=0, planStore={}, day='2026-12-24',storage={};
const P=()=>profile, K={get plan(){return planStore}}, MEAL_SHARE={b:.25,l:.35,d:.30,s:.1},CAT={h:['Hauptgericht',.35,'l']};
const MEALS=[['b','Frühstück'],['l','Mittagessen'],['d','Abendessen'],['s','Snacks']];
const lsGet=k=>storage[k];const lsSet=(k,v)=>storage[k]=v;
const S={date:day,days:{}};const todayISO=()=>day;const kitDiff=d=>0;const whenDay=w=>day;const weekOf=()=>1;
const macroGoals=()=>({k:daily,p:150,c:100,f:50}); const household=()=>[];
const foodTotals=()=>({k:used,m:{b:{k:used},l:{k:used},d:{k:used},s:{k:used}}});
const kitLive=()=>Object.values(planStore);const allRecipes=()=>recipes;
const entryVals=e=>({k:e.g*e.k100/100,p:e.g*e.p100/100,c:e.g*e.c100/100,f:e.g*e.f100/100});
const mealKcalGoal=(daily,meal)=>Math.round(daily*MEAL_SHARE[meal]/10)*10;
const browseKey=name=>'formkurve.recipeBrowse.'+P().person+'.'+name;
const PHOTO=new Map(),esc=x=>String(x),imgGet=()=>'',HP_ART_FILE='./hp-art-f018e5156aea.png',HP_ART_NAMES=[],HP_MORE_ART_FILE='./unused.png',HP_MORE_ART_NAMES=[],AUSSIE_ART_FILE='./aussie-art-6f25b7f9a3d8.png',AUSSIE_ART_NAMES=recipes.map(r=>r.n);
`;
for(const name of ['normalPortionKcal','pendingNutrition','unplannedMealAvailable','recTotals','mealBudget','planRecipe','planCourse','recipeCourse','recipePlanAt','applyPlanPeople','plannedKcal','mealPlanAmounts','cookPeople','cookPlan','recipeBrowseContext','recipeServingPreview','browseMeal','browseProtein','generatedRecipeArt','recipePhotoHTML','recipeCardPhoto'])code+='\n'+fn(name);
code+='\nconst MEAL_COURSES={main:"Hauptgericht",side:"Beilage",dessert:"Dessert"};';
vm.runInContext(code,ctx);
vm.runInContext(`
const original=JSON.stringify(recipes);
for(const person of ['Roman','Alina']){
 profile={person};daily=person==='Roman'?1630:1450;
 for(const meal of ['b','l','d','s']){
 storage[browseKey('meal')]=meal;
 for(const already of [0,100,10000]){
  used=already;
  for(const r of recipes){
   const preview=recipeServingPreview(r), target=Math.min(recTotals(r).k/r.serv,mealBudget(day,meal).left);
   assert(Math.abs(preview.k-target)<1e-8);
   const people=cookPeople(r,{o:0,m:meal,recipePortion:false});
   const cooked=cookPlan(r,people,'pot',{}).plates[0];
   assert(Math.abs(preview.p-(cooked?.p||0))<1e-8,'card protein equals cooking portion');
   assert(Math.abs(preview.k-(cooked?.k||0))<1e-8,'card kcal equals cooking portion');
  }
 }
 }
}
profile={person:'Roman'};daily=1630;used=0;storage[browseKey('meal')]='l';
const r=recipes[0], saved={...r,ing:r.ing.map((e,i)=>({...e,g:e.g*(i===0?1.2:1)}))};
planStore={p1:{id:'p1',r:r.n,d:day,m:'l',e:['Roman'],batch:{recipe:saved,portions:[{n:'Roman',c:1,k:425}],factor:425/recTotals(saved).k}}};
const v=recipeServingPreview(r);
assert.equal(v.plan.id,'p1');assert(Math.abs(v.k-425)<1e-8);assert(Math.abs(v.p-recTotals(saved).p*425/recTotals(saved).k)<1e-8);
assert.equal(v.r.ing[0].g,saved.ing[0].g,'saved ingredient snapshot used');
planStore={};
const people=cookPeople(r,{o:0,m:'l'});assert.equal(people[0].k,570,'reference serving is never implicit');
assert.equal(cookPeople(r,{o:0,m:'l',recipePortion:true})[0].k,recTotals(r).k/r.serv,'explicit full serving retained');
for(const [i,recipe] of recipes.entries()){
 const art=recipePhotoHTML(recipe);assert(art.includes('hp-art'));assert(art.includes('background-position:'+i%4*100/3+'% '+Math.floor(i/4)*20+'%'));
}
PHOTO.set(r.n,'blob:my-photo');assert(recipePhotoHTML(r).includes('blob:my-photo'));assert(!recipePhotoHTML(r).includes('hp-art'));
assert.equal(JSON.stringify(recipes),original,'preview never mutates recipe data');
profile={person:'Alina'};assert.equal(browseMeal(),'s');profile={person:'Roman'};assert.equal(browseMeal(),'l','selection is per profile');
console.log('PASS: 24 Aussie recipes × 2 people × 4 meals × 3 budget states; saved plan snapshot, opt-in full portion, 24 art coordinates, own photo priority, no mutations.');
`,ctx);
assert(html.includes('openBrowseRecipe(list['));assert(html.includes('pre.preview && !session'));assert(html.includes('ck-serving-summary'));
assert(fs.readFileSync(path.join(ROOT,'sw.js'),'utf8').includes('./hp-art-f018e5156aea.png'));

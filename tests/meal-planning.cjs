const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=fs.existsSync('app/index.html')?'app/':'';
const html=fs.readFileSync(root+'index.html','utf8');
function catalogue(name){const prefix='const '+name+' = ';const start=html.indexOf(prefix)+prefix.length;assert(start>=prefix.length,name);const end=html.indexOf(';\n',start);return JSON.parse(html.slice(start,end));}
const fixtures=Object.fromEntries(['HIGH_PROTEIN_COLLECTION','HIGH_PROTEIN_MORE','AUSSIE_RECIPES','PROTEIN_RECIPES','MENU_RECIPES'].map(n=>[n,catalogue(n)]));
function fn(name){const start=html.indexOf(`function ${name}(`);assert(start>=0,name);const tail=html.slice(start);const m=/\n(?=(?:async )?function |const |let |\/\*|\/\/)/.exec(tail);return m?tail.slice(0,m.index):tail;}
const ctx={assert,console,fixtures};vm.createContext(ctx);
let code=`
const I18N_RU={},MEAL_SHARE={b:.25,l:.35,d:.30,s:.1},MEAL_COURSES={main:'Hauptgericht',side:'Beilage',dessert:'Dessert'};
const MEALS=[['b','Frühstück'],['l','Mittagessen'],['d','Abendessen'],['s','Snacks']];
let profile={person:'Roman'},dailyK=2140,dailyP=165,seq=0;
const day='2026-12-24',S={date:day,days:{}};const K={plan:{}};
const P=()=>profile,macroGoals=()=>({k:dailyK,p:dailyP}),weekOf=()=>1;
const allRecipes=()=>recipes;const kitLive=()=>Object.values(K.plan).filter(x=>!x.del);
const kitRO=()=>false,kitId=()=>String(++seq),kitPut=(col,row)=>{K.plan[row.id]={...row,t:seq,by:P().person};};
const entryVals=e=>({k:e.g*e.k100/100,p:e.g*e.p100/100,c:e.g*e.c100/100,f:e.g*e.f100/100});
const mealKcalGoal=(k,m)=>Math.round(k*MEAL_SHARE[m]/10)*10;
let recipes=[...fixtures.HIGH_PROTEIN_COLLECTION,...fixtures.HIGH_PROTEIN_MORE,...fixtures.AUSSIE_RECIPES,...fixtures.MENU_RECIPES,...fixtures.PROTEIN_RECIPES];
`;
for(const name of ['recTotals','foodTotals','mealBudget','planRecipe','planBatch','recipeCourse','planCourse','recipePlanAt','mealPlanAmounts','plannedKcal','normalPortionKcal','pendingNutrition','unplannedMealAvailable','mealPlanningState','scaledMealPart','mealCombinationOptions','combinationPlanRows','saveMealCombination'])code+='\n'+fn(name);
vm.runInContext(code,ctx);
vm.runInContext(`
const shake=recipes.find(r=>r.n==='Beeren-Quarkshake mit Sojadrink');
assert.equal(normalPortionKcal(shake,750),392,'750 kcal budget never doubles the shake');
assert.equal(normalPortionKcal(shake,200),200,'small budgets shrink portions');
assert.equal(normalPortionKcal(shake,0),0);
let count=0;
for(const daily of [1450,1630,2140,3000]){
 dailyK=daily;
 for(const meal of ['l','d']){
  const state=mealPlanningState(day,meal);
  for(const main of recipes.filter(r=>r.cat==='h'&&!r.tags?.includes('beilagensalate'))){
   const before=JSON.stringify(main);
   for(const salad of [true,false]){
    const options=mealCombinationOptions(main,state,salad,true);
    for(const option of options){
     assert(option.k<=state.available+1e-8,'combined kcal within available budget');
     assert(option.parts[0].factor<=1/main.serv+1e-8,'main never enlarged');
     assert.equal(option.parts.some(p=>p.role==='side'),salad,'salad preference respected');
     for(const part of option.parts){
      assert(part.factor>0);if(part.role==='dessert')assert(!part.r.ing.some(e=>/hähnchen|pute|thunfisch|lachs|rind|schwein|schinken|garnelen|kabeljau|eiklar|eigelb|ganze eier|^ei(?:,|$)/i.test(e.n)),'supplement is a simple dairy dish');if(part.role!=='main')assert(part.g<=200+1e-8,'small side/add-on');
      assert(part.factor<=1/part.r.serv+1e-8,'no hidden enlargement');
     }
     assert(Math.abs(option.p-option.parts.reduce((a,p)=>a+recTotals(p.r).p*p.factor,0))<1e-8);
     count++;
    }
   }
   assert.equal(JSON.stringify(main),before,'suggestions never mutate recipes');
  }
 }
}
dailyK=2140;dailyP=165;
const main=recipes.find(r=>r.n==='Kabeljau-Garnelen-Pfanne mit Gemüse und Skyr');
assert.equal(mealPlanningState(day,'d').proteinTarget,49.5,'missing earlier logs never inflate dinner protein target');
let state=mealPlanningState(day,'l');
let option=mealCombinationOptions(main,state,true,true)[0];assert(option);assert(option.parts.some(p=>p.role==='side'));
const result=saveMealCombination(option,state);assert(result.ok);assert(result.rows.length>=2);
for(const [i,row] of result.rows.entries()){
 assert.equal(row.e.join(','),'Roman');assert.equal(row.batch.portions.length,1);
 assert.equal(row.batch.recipe.n,option.parts[i].r.n);
 assert.equal(row.batch.factor,option.parts[i].factor);
 assert(Math.abs(plannedKcal(row,'Roman',state.recipes)-option.parts[i].k)<1e-8);
}
const saved=JSON.stringify(K.plan);const duplicate=saveMealCombination(option,state);assert(!duplicate.ok);assert.equal(JSON.stringify(K.plan),saved,'duplicate tap never adds plans');
let pending=pendingNutrition(day,'Roman',state.recipes);
assert(Math.abs(pending.reduce((a,x)=>a+x.p,0)-option.p)<1e-8,'pending protein counts snapshot once');
const rows=Object.values(K.plan);rows[0].batch.portions[0].c=2;
assert.equal(pendingNutrition(day,'Roman',state.recipes)[0].p,pending[0].p,'tomorrow box not counted as eaten today');
const loggedRow=rows[0],T=recTotals(loggedRow.batch.recipe),portion=loggedRow.batch.portions[0];
S.days[day]={food:[{n:loggedRow.r,m:'l',src:'recipe',mealPlanId:loggedRow.id,g:100,k100:portion.k,p100:T.p*portion.k/T.k,c100:0,f100:0}]};
const after=mealPlanningState(day,'l');assert.equal(after.pending.length,rows.length-1,'logged plan is not counted twice');
assert(Math.abs(after.logged.p+after.planned.p-option.p)<1e-8);
// A different household member's meal never reserves this person's budget.
K.plan.other={id:'other',r:main.n,d:day,m:'l',e:['Alina'],batch:planBatch(main,[{n:'Alina',c:1,k:450}],450/recTotals(main).k)};
assert.equal(pendingNutrition(day,'Roman',state.recipes).length,rows.length-1);
// Saved snapshots remain stable even after goal edits.
dailyK=1450;assert.equal(plannedKcal(loggedRow,'Roman',state.recipes),portion.k);
// Stale proposals cannot overbook a newly filled budget.
const otherMain=recipes.find(r=>r.cat==='h'&&!recipePlanAt(r.n,day,'d'));
S.days[day]={};Object.keys(K.plan).forEach(k=>delete K.plan[k]);dailyK=2140;
state=mealPlanningState(day,'d');option=mealCombinationOptions(otherMain,state,false,true)[0];assert(option);
S.days[day]={food:[{n:'Bereits gegessen',m:'d',g:100,k100:2100,p100:100,c100:0,f100:0}]};
assert(!saveMealCombination(option,state).ok,'budget checked again before saving');
assert.deepEqual(mealCombinationOptions(otherMain,mealPlanningState(day,'d'),true,true),[]);
console.log('PASS:',count,'bounded combinations; 392 kcal shake cap, protein sums, immutable recipes, stored portions, duplicate/stale guards, household isolation and logged-plan deduplication.');
`,ctx);

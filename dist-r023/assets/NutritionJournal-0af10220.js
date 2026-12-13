import{r as W,j as x,R as La,g as Ql,c as kr}from"./spline-3d2e1144.js";import{E as bi,ih as W1,ii as q1,cz as Bn,du as Un,dr as vi,ds as wi,by as G1,dw as H1,eg as K1,ef as X1,kQ as tn,bx as eh,c1 as Ba,cR as Wr,dt as Y1,p_ as xi,pZ as th,dA as pt,hB as Ua,tW as Vn,tX as Z1,mb as qr,tY as nh,tZ as J1,t_ as Q1,t$ as ev,bs as yr,eu as vn,bt as ks,dy as Ss,u0 as Ni,ci as ns,pb as Gr,bu as kt,br as ze,I as _i,u1 as tv,o$ as ki,u2 as nv,d$ as rv,u3 as sv,cZ as av,c0 as pl,u4 as ov,u5 as iv,u6 as Na,u7 as Si,G as lr,kX as uv,bG as cv,e3 as lv}from"./index-9d3d3c64.js";import{B as hv}from"./Badge-cd4b7f96.js";import{D as rh}from"./droplet-32aab972.js";import{F as dv}from"./index.esm-a8c8ae12.js";import{P as Va}from"./pen-a73b7a29.js";import{C as zn}from"./camera-5492da76.js";import{S as _a}from"./search-5443d497.js";import{U as fv}from"./upload-34e2a480.js";import"./three-01e9bd06.js";import"./inheritsLoose-07f3216b.js";function pv(n,e){for(var t=0;t<e.length;t++){const s=e[t];if(typeof s!="string"&&!Array.isArray(s)){for(const r in s)if(r!=="default"&&!(r in n)){const a=Object.getOwnPropertyDescriptor(s,r);a&&Object.defineProperty(n,r,a.get?a:{enumerable:!0,get:()=>s[r]})}}}return Object.freeze(Object.defineProperty(n,Symbol.toStringTag,{value:"Module"}))}const mv={dailyMeals:"nutrition_dailyMeals",dailyMeal:"nutrition_dailyMeals",meals:"nutrition_meals",meal:"nutrition_meals",programs:"nutrition_programs",program:"nutrition_programs",favoriteFoods:"nutrition_favoriteFoods",favoriteFood:"nutrition_favoriteFoods",foods:"nutrition_favoriteFoods",food:"nutrition_favoriteFoods",hydrationLog:"nutrition_hydrationLog",hydration:"nutrition_hydrationLog",mealPhotos:"nutrition_mealPhotos",mealPhoto:"nutrition_mealPhotos",gamification:"nutrition_gamification",shareLinks:"nutrition_shareLinks",shareLink:"nutrition_shareLinks",progressPhotos:"nutrition_progressPhotos",progressPhoto:"nutrition_progressPhotos",mlModels:"nutrition_mlModels",mlModel:"nutrition_mlModels",apiCache:"nutrition_apiCache"};function xs(n){if(!n||typeof n!="string"||n.startsWith("nutrition_"))return n;const e=mv[n];return e||n}const gv=bi("Keyboard",[["rect",{width:"20",height:"16",x:"2",y:"4",rx:"2",ry:"2",key:"15u882"}],["path",{d:"M6 8h.001",key:"1ej0i3"}],["path",{d:"M10 8h.001",key:"1x2st2"}],["path",{d:"M14 8h.001",key:"1vkmyp"}],["path",{d:"M18 8h.001",key:"kfsenl"}],["path",{d:"M8 12h.001",key:"1sjpby"}],["path",{d:"M12 12h.001",key:"al75ts"}],["path",{d:"M16 12h.001",key:"931bgk"}],["path",{d:"M7 16h10",key:"wp8him"}]]),ya=bi("Mic",[["path",{d:"M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z",key:"131961"}],["path",{d:"M19 10v2a7 7 0 0 1-14 0v-2",key:"1vc78b"}],["line",{x1:"12",x2:"12",y1:"19",y2:"22",key:"x3vr5v"}]]),ml=bi("Utensils",[["path",{d:"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2",key:"cjf0a3"}],["path",{d:"M7 2v20",key:"1473qp"}],["path",{d:"M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7",key:"1ogz0v"}]]),xo=({value:n,max:e,color:t="blue",className:s=""})=>{const r=e>0?Math.min(n/e*100,100):0,[a,o]=W.useState(()=>W1().nutritionAccent);W.useEffect(()=>q1(g=>{o(g.nutritionAccent)}),[]);const i={blue:"bg-blue-500",green:null,orange:"bg-orange-500",red:"bg-red-500"},u=typeof t=="string"&&t.startsWith("#"),l=u?"":i[t]||i.blue,f={width:`${r}%`,...t==="green"?{backgroundColor:a}:null,...u?{backgroundColor:t}:null};return x.jsx("div",{className:`w-full bg-slate-700 rounded-full h-2 overflow-hidden ${s}`,children:x.jsx("div",{className:`h-full ${l||""} transition-all duration-300`,style:f,role:"progressbar","aria-valuenow":n,"aria-valuemin":0,"aria-valuemax":e,"aria-label":`Progression: ${Math.round(r)}%`})})},fa=La.memo(({actual:n,target:e,unit:t="",showTarget:s=!0})=>{const r=n-e,a=e>0?Math.round(n/e*100):0,o=r>0,i=Math.abs(r)<=e*.1;return x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsxs("span",{className:"text-white font-semibold",children:[n.toLocaleString("fr-FR")," ",t]}),s&&x.jsxs(x.Fragment,{children:[x.jsx("span",{className:"text-slate-400",children:"/"}),x.jsxs("span",{className:"text-slate-300",children:[e.toLocaleString("fr-FR")," ",t]}),x.jsxs("span",{className:`text-sm font-medium ${i?"text-green-400":o?"text-orange-400":"text-red-400"}`,children:["(",o?"+":"",r.toLocaleString("fr-FR")," ",t,")"]}),x.jsxs("span",{className:"text-slate-500 text-sm",children:["(",a,"%)"]})]})]})},(n,e)=>n.actual===e.actual&&n.target===e.target&&n.unit===e.unit&&n.showTarget===e.showTarget);function yv(n,e,t=null){if(n===e)return!0;if(n==null||e==null||typeof n!="object"||typeof e!="object")return!1;const s=t||Object.keys(n);for(const r of s)if(!(r in e)||n[r]!==e[r])return!1;return!0}function gl(n,e,t=null){return n===e?!0:n==null||e==null||!Array.isArray(n)||!Array.isArray(e)||n.length!==e.length?!1:t?n.every((s,r)=>t(s,e[r])):n.every((s,r)=>s===e[r])}function bv(n,e,t={}){const{paths:s=[],maxDepth:r=2}=t;if(n===e)return!0;if(n==null||e==null)return n===e;if(s.length===0)return yv(n,e);for(const a of s){const o=a.split(".");let i=n,u=e,l=0;for(const f of o){if(l>=r)break;if(i=i==null?void 0:i[f],u=u==null?void 0:u[f],l++,!(i===void 0&&u===void 0)&&!(i===null&&u===null)&&i!==u)return!1}}return!0}function vv(n={}){const{primitiveProps:e=[],objectProps:t=[],arrayProps:s=[],deepPaths:r={},ignoreProps:a=[]}=n;return(o,i)=>{var u;for(const l of e)if(!a.includes(l)&&o[l]!==i[l])return!1;for(const l of t){if(a.includes(l))continue;const f=o[l],g=i[l];if(!(f==null&&g==null)){if(f==null||g==null)return!1;if(r[l]){if(!bv(f,g,{paths:r[l]}))return!1}else if(f!==g)return!1}}for(const l of s){if(a.includes(l))continue;const f=o[l],g=i[l],b=(u=n.arrayComparators)==null?void 0:u[l];if(b){if(!gl(f,g,b))return!1}else if(!gl(f,g))return!1}return!0}}function wv(n,e){return n===e?!0:!n||!e?!1:n.id===e.id&&n.type===e.type&&n.totalCalories===e.totalCalories&&n.totalProtein===e.totalProtein&&n.totalCarbs===e.totalCarbs&&n.totalFat===e.totalFat&&n.timestamp===e.timestamp}const xv=La.memo(({dailyMeal:n,activeProgram:e,garminData:t,dateStr:s,nutritionData:r})=>{if(!n||!n.dailyTotals)return x.jsx(Bn,{variant:"sport",children:x.jsx(Un,{className:"p-6 text-center text-slate-400",children:"Aucune donnée pour ce jour"})});const a=n.dailyTotals,o=e!==null,i=W.useMemo(()=>r.calculateCaloricBalance(a.calories,t,s),[a.calories,t,s,r]);return x.jsxs(Bn,{variant:"sport",children:[x.jsx(vi,{children:x.jsxs(wi,{className:"flex items-center gap-2",children:[x.jsx(G1,{size:24,className:"text-teal-300"}),"Totaux du jour"]})}),x.jsxs(Un,{className:"space-y-6",children:[o&&x.jsxs("div",{className:"bg-slate-900/50 rounded-lg p-4 border border-slate-700/50",children:[x.jsxs("div",{className:"flex items-center justify-between mb-2",children:[x.jsx("span",{className:"text-slate-300 font-medium",children:"Score de conformité"}),x.jsxs(hv,{className:`${a.complianceScore>=80?"bg-green-500/20 text-green-400":a.complianceScore>=60?"bg-orange-500/20 text-orange-400":"bg-red-500/20 text-red-400"}`,children:[a.complianceScore,"%"]})]}),x.jsx(xo,{value:a.complianceScore,max:100,color:a.complianceScore>=80?"green":a.complianceScore>=60?"orange":"red"})]}),x.jsxs("div",{className:"space-y-2",children:[x.jsxs("div",{className:"flex items-center justify-between",children:[x.jsx("span",{className:"text-slate-300 font-medium",children:"Calories"}),x.jsx(fa,{actual:a.calories,target:a.targetCalories,unit:"kcal",showTarget:o})]}),o&&x.jsx(xo,{value:a.calories,max:a.targetCalories,color:a.calories>a.targetCalories*1.2?"red":a.calories>a.targetCalories?"orange":a.calories<a.targetCalories*.8?"red":"green"})]}),x.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-4",children:[x.jsxs("div",{className:"bg-slate-900/50 rounded-lg p-4 border border-slate-700/50",children:[x.jsxs("div",{className:"flex items-center justify-between mb-2",children:[x.jsx("span",{className:"text-slate-400 text-sm",children:"Protéines"}),x.jsxs("span",{className:"text-blue-400 font-semibold",children:[a.proteinPercent,"%"]})]}),x.jsx(fa,{actual:a.protein,target:a.targetProtein,unit:"g",showTarget:o})]}),x.jsxs("div",{className:"bg-slate-900/50 rounded-lg p-4 border border-slate-700/50",children:[x.jsxs("div",{className:"flex items-center justify-between mb-2",children:[x.jsx("span",{className:"text-slate-400 text-sm",children:"Glucides"}),x.jsxs("span",{className:"text-green-400 font-semibold",children:[a.carbsPercent,"%"]})]}),x.jsx(fa,{actual:a.carbs,target:a.targetCarbs,unit:"g",showTarget:o})]}),x.jsxs("div",{className:"bg-slate-900/50 rounded-lg p-4 border border-slate-700/50",children:[x.jsxs("div",{className:"flex items-center justify-between mb-2",children:[x.jsx("span",{className:"text-slate-400 text-sm",children:"Lipides"}),x.jsxs("span",{className:"text-orange-400 font-semibold",children:[a.fatPercent,"%"]})]}),x.jsx(fa,{actual:a.fat,target:a.targetFat,unit:"g",showTarget:o})]})]}),t&&x.jsxs("div",{className:"bg-slate-900/50 rounded-lg p-4 border border-slate-700/50",children:[x.jsxs("div",{className:"flex items-center justify-between mb-2",children:[x.jsx("span",{className:"text-slate-300 font-medium",children:"Bilan calorique"}),x.jsxs("div",{className:"flex items-center gap-2",children:[i.classification==="surplus"&&x.jsx(H1,{size:18,className:"text-orange-400"}),i.classification==="deficit"&&x.jsx(K1,{size:18,className:"text-blue-400"}),i.classification==="maintien"&&x.jsx(X1,{size:18,className:"text-green-400"}),x.jsxs("span",{className:`font-semibold ${i.classification==="surplus"?"text-orange-400":i.classification==="deficit"?"text-blue-400":"text-green-400"}`,children:[i.balance>0?"+":"",i.balance.toLocaleString("fr-FR")," kcal"]})]})]}),x.jsxs("div",{className:"text-sm text-slate-400 space-y-1",children:[x.jsxs("div",{className:"flex justify-between",children:[x.jsx("span",{children:"Consommé :"}),x.jsxs("span",{className:"text-white",children:[i.consumed.toLocaleString("fr-FR")," kcal"]})]}),x.jsxs("div",{className:"flex justify-between",children:[x.jsx("span",{children:"Dépensé (Garmin) :"}),x.jsxs("span",{className:"text-white",children:[i.burned.toLocaleString("fr-FR")," kcal"]})]})]})]}),x.jsxs("div",{className:"bg-slate-900/50 rounded-lg p-4 border border-slate-700/50",children:[x.jsxs("div",{className:"flex items-center justify-between mb-2",children:[x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx(rh,{size:18,className:"text-blue-400"}),x.jsx("span",{className:"text-slate-300 font-medium",children:"Hydratation"})]}),x.jsxs("span",{className:"text-white font-semibold",children:[a.waterIntake||0," ml / ",a.targetWater||2e3," ml"]})]}),x.jsx(xo,{value:a.waterIntake||0,max:a.targetWater||2e3,color:"blue"}),(!a.waterIntake||a.waterIntake===0)&&x.jsx("p",{className:"text-xs text-slate-400 mt-2 text-center",children:"Utilisez le suivi d'hydratation ci-dessous pour ajouter de l'eau"})]}),!o&&x.jsx("div",{className:"bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center",children:x.jsx("p",{className:"text-blue-400 text-sm",children:"💡 Créez un programme nutritionnel pour suivre votre conformité"})})]})]})},vv({primitiveProps:["dateStr"],objectProps:["dailyMeal","activeProgram","garminData","nutritionData"],deepPaths:{dailyMeal:["date","dailyTotals.calories","dailyTotals.protein","dailyTotals.carbs","dailyTotals.fat","dailyTotals.complianceScore","dailyTotals.waterIntake","dailyTotals.targetCalories","dailyTotals.targetProtein","dailyTotals.targetCarbs","dailyTotals.targetFat"],activeProgram:["id"],garminData:["calories"]},ignoreProps:["nutritionData"]})),Nv=La.memo(({meals:n,onEdit:e,onDelete:t,onAdd:s})=>{const r={breakfast:{label:"Petit-déjeuner",icon:"🌅",order:1},lunch:{label:"Déjeuner",icon:"🍽️",order:2},dinner:{label:"Dîner",icon:"🌙",order:3},snack:{label:"Collation",icon:"🍎",order:4}},a=W.useMemo(()=>{const E={};return n.forEach(I=>{const T=I.type||"snack";E[T]||(E[T]=[]),E[T].push(I)}),Object.keys(E).forEach(I=>{E[I].sort((T,F)=>{const M=T.timestamp?new Date(T.timestamp).getTime():0,D=F.timestamp?new Date(F.timestamp).getTime():0;return M-D})}),E},[n]),o=W.useCallback(E=>E?new Date(E).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"",[]),i=tn.performance.virtualScrollThreshold,u=tn.performance.virtualScrollItemHeight,l=tn.performance.virtualScrollOverscan,f=400,g=W.useCallback(E=>x.jsxs("div",{className:"rounded-lg border border-[#0F4C5C]/40 bg-black p-4 transition-all hover:border-[#0F5C45]/55",children:[x.jsxs("div",{className:"flex items-start justify-between mb-3",children:[x.jsxs("div",{className:"flex items-center gap-3",children:[x.jsx(eh,{size:16,className:"text-teal-600/90"}),x.jsx("span",{className:"text-teal-200/75 text-sm",children:o(E.timestamp)})]}),x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx("button",{type:"button",onClick:()=>e(E),className:"gradient-button-premium gradient-button-premium-sm gradient-button-premium-variant rounded-lg p-2",children:x.jsx(Va,{size:16})}),x.jsx("button",{type:"button",onClick:()=>t(E.id),className:"gradient-button-premium gradient-button-premium-sm rounded-lg p-2",children:x.jsx(Ba,{size:16})})]})]}),E.foods&&E.foods.length>0?x.jsx("div",{className:"space-y-2 mb-3",children:E.foods.map((I,T)=>x.jsxs("div",{className:"flex items-center justify-between text-sm",children:[x.jsx("span",{className:"text-teal-50/95",children:I.name}),x.jsxs("span",{className:"text-teal-200/70",children:[I.quantity," ",I.unit]})]},I.id||T))}):x.jsx("p",{className:"text-teal-700 text-sm italic mb-3",children:"Aucun aliment"}),x.jsx("div",{className:"flex items-center justify-between pt-3 border-t border-[#0F4C5C]/35",children:x.jsxs("div",{className:"flex items-center gap-4 text-sm",children:[x.jsxs("span",{className:"text-teal-200/80",children:[x.jsx("span",{className:"text-white font-semibold",children:Math.round(E.totalCalories||0)})," kcal"]}),x.jsx("span",{className:"text-slate-500",children:"•"}),x.jsxs("span",{className:"text-slate-400",children:["P: ",x.jsx("span",{className:"text-blue-400",children:Math.round(E.totalProtein||0)}),"g"]}),x.jsx("span",{className:"text-slate-500",children:"•"}),x.jsxs("span",{className:"text-slate-400",children:["G: ",x.jsx("span",{className:"text-green-400",children:Math.round(E.totalCarbs||0)}),"g"]}),x.jsx("span",{className:"text-slate-500",children:"•"}),x.jsxs("span",{className:"text-slate-400",children:["L: ",x.jsx("span",{className:"text-orange-400",children:Math.round(E.totalFat||0)}),"g"]})]})}),E.notes&&x.jsx("div",{className:"mt-2 pt-2 border-t border-[#0F4C5C]/30",children:x.jsx("p",{className:"text-teal-700/90 text-xs italic",children:E.notes})})]},E.id),[o,e,t]),b=W.useCallback(({index:E,style:I,data:T})=>{const F=T.meals[E];return F?x.jsx("div",{style:I,children:x.jsx("div",{className:"px-1 pb-3",children:T.renderMeal(F)})}):null},[]),N=W.useCallback(E=>({meals:E,renderMeal:g}),[g]);return n.length===0?x.jsx(Bn,{variant:"sport",children:x.jsxs(Un,{className:"p-8 text-center",children:[x.jsx(ml,{size:48,className:"mx-auto text-[#0F4C5C]/90 mb-4"}),x.jsx("p",{className:"text-teal-200/75 mb-4",children:"Aucun repas enregistré pour ce jour"}),x.jsxs("button",{type:"button",onClick:()=>s(),className:"gradient-button-premium gradient-button-premium-md rounded-lg flex items-center gap-2 mx-auto",children:[x.jsx(Wr,{size:18}),"Ajouter un repas"]})]})}):x.jsxs(Bn,{variant:"sport",children:[x.jsx(vi,{children:x.jsxs(wi,{className:"flex items-center gap-2",children:[x.jsx(ml,{size:24,className:"text-teal-300"}),"Repas du jour (",n.length,")"]})}),x.jsxs(Un,{className:"space-y-6",children:[Object.entries(r).sort(([,E],[,I])=>E.order-I.order).map(([E,I])=>{const T=a[E]||[];return T.length===0?null:x.jsxs("div",{className:"space-y-3",children:[x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx("span",{className:"text-2xl",children:I.icon}),x.jsx("h3",{className:`${Y1.presets.h4} text-white`,children:I.label}),x.jsxs("span",{className:"text-teal-700/90 text-sm",children:["(",T.length,")"]})]}),T.length>i?x.jsx("div",{className:"border border-slate-700/50 rounded-lg overflow-hidden",style:{height:Math.min(T.length*u,f),maxHeight:f},children:x.jsx(dv,{height:Math.min(T.length*u,f),itemCount:T.length,itemSize:u,width:"100%",overscanCount:l,itemData:N(T),children:b})}):x.jsx("div",{className:"space-y-3",children:T.map(F=>g(F))})]},E)}),x.jsx("div",{className:"pt-4 border-t border-slate-700/50",children:x.jsxs("button",{type:"button",onClick:()=>s(),className:"gradient-button-premium gradient-button-premium-md gradient-button-premium-variant rounded-lg w-full flex items-center justify-center gap-2",children:[x.jsx(Wr,{size:18}),"Ajouter un repas"]})})]})]})},(n,e)=>n.meals.length!==e.meals.length?!1:n.meals.every((t,s)=>wv(t,e.meals[s]))),Te=pt.module("openFoodFactsService");class _v{constructor(){this.tokenBucket=new th(10,6e4),this.maxRequests=10,this.interval=6e4}async throttle(){await this.tokenBucket.consume()}async request(e,t={}){await this.throttle();try{const s=await fetch(e,{...t,headers:{"User-Agent":"WorkoutTracker/1.0 (Nutrition)",...t.headers}});if(!s.ok)throw new Error(`HTTP ${s.status}: ${s.statusText}`);return await s.json()}catch(s){throw Te.error("Erreur requête OpenFoodFacts:",s),s}}}const sh=new _v,ys=new xi(100),Ei=async(n,e="openfoodfacts")=>{try{const t=`${e}_${n}`;if(ys.has(t)){const o=ys.get(t);if(Date.now()-o.timestamp<o.ttl*1e3)return Te.debug(`Cache L1 hit: ${n}`),o.data;ys.delete(t)}const s=await Ua();if(!s)return null;const a=s.transaction([Vn],"readonly").objectStore(Vn);return new Promise((o,i)=>{const u=a.get(`${e}_${n}`);u.onsuccess=()=>{const l=u.result;if(!l){o(null);return}const f=Date.now()-l.timestamp,g=(l.ttl||86400)*1e3;if(f>g){Te.debug(`Cache expiré: ${n} (âge: ${Math.round(f/1e3/60)} min)`),o(null);return}ys.set(t,{data:l.data,timestamp:l.timestamp,ttl:l.ttl}),Te.debug(`Cache L2 hit: ${n}`),o(l.data)},u.onerror=()=>{Te.warn("Erreur lecture cache:",u.error),o(null)}})}catch(t){return Te.error("Erreur getCachedProduct:",t),null}},ah=async(n,e,t="openfoodfacts",s=86400)=>{try{const r=`${t}_${n}`,a=`${t}_${n}`;ys.set(r,{data:e,timestamp:Date.now(),ttl:s});const o=await Ua();if(!o)return;const u=o.transaction([Vn],"readwrite").objectStore(Vn);await new Promise((l,f)=>{const g=u.put({key:a,source:t,data:e,timestamp:Date.now(),ttl:s});g.onsuccess=()=>{Te.debug(`Produit mis en cache: ${n}`),l()},g.onerror=()=>{Te.warn("Erreur sauvegarde cache:",g.error),l()}})}catch(r){Te.error("Erreur cacheProduct:",r)}},kv=n=>{if(!n)return null;if(n["energy-kcal_100g"])return n["energy-kcal_100g"];if(n["energy-kcal"]){const e=n.product_quantity||100;return n["energy-kcal"]/e*100}if(n.energy_100g)return n.energy_100g/4.184;if(n.energy){const e=n.product_quantity||100,t=n.energy/e*100;return t>1e3?t/4.184:t}return null},oh=n=>{if(!n||!n.code)return null;const e=n.nutriments||{};return{id:n.code,name:n.product_name_fr||n.product_name||"Produit inconnu",brand:n.brands||"",nutritionPer100:{calories:kv(e),protein:e.proteins_100g||e.proteins||0,carbs:e.carbohydrates_100g||e.carbohydrates||0,fat:e.fat_100g||e.fat||0,fiber:e.fiber_100g||e.fiber||0,sugar:e.sugars_100g||e.sugars||0,sodium:e.sodium_100g||(e.sodium?e.sodium*1e3:0)},nutriScore:n.nutriscore_grade||null,novaGroup:n.nova_group||null,ecoScore:n.ecoscore_grade||null,allergens:(n.allergens_tags||[]).map(t=>t.replace(/^en:/,"")),additives:n.additives_tags||[],imageUrl:n.image_url||n.image_front_url||null,quantity:n.product_quantity||100,source:"openfoodfacts",sourceId:n.code,categories:n.categories_tags||[],labels:n.labels_tags||[],packaging:n.packaging_tags||[]}},Sv=async(n,e={})=>{if(!n||n.trim().length<2)return[];const{pageSize:t=tn.api.pageSize,useCache:s=!0}=e,r=n.trim().toLowerCase();try{if(s){const l=await Ei(`search_${r}`,"openfoodfacts");if(l)return Te.debug(`Recherche depuis cache: ${n}`),l}const a=`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(n)}&search_simple=1&action=process&json=1&page_size=${t}`,o=await sh.request(a);let i;try{i=Z1(o)}catch(l){if(l instanceof qr)return Te.error("[searchOpenFoodFacts] Erreur validation réponse API:",l.errors),[];throw l}if(!i.products||!Array.isArray(i.products))return Te.warn("Réponse OpenFoodFacts invalide (pas de produits)"),[];const u=i.products.map(l=>{var f;try{const g=oh(l);return g?nh(g):null}catch(g){return g instanceof qr?(Te.warn("[searchOpenFoodFacts] Produit invalide après formatage:",(f=g.errors[0])==null?void 0:f.message),null):(Te.warn("[searchOpenFoodFacts] Erreur formatage produit:",g),null)}}).filter(l=>{var f,g;return l!==null&&((f=l.nutritionPer100)==null?void 0:f.calories)!==null&&((g=l.nutritionPer100)==null?void 0:g.calories)!==void 0});return s&&u.length>0&&await ah(`search_${r}`,u,"openfoodfacts",3600),Te.debug(`Recherche OpenFoodFacts: ${u.length} produits trouvés pour "${n}"`),u}catch(a){return Te.error("Erreur recherche OpenFoodFacts:",a),[]}},ih=async(n,e={})=>{var s;if(!n||!/^\d{8,13}$/.test(n))return Te.warn(`Code-barres invalide: ${n}`),null;const{useCache:t=!0}=e;try{if(t){const i=await Ei(n,"openfoodfacts");if(i)return Te.debug(`Produit depuis cache: ${n}`),i}const r=`https://world.openfoodfacts.org/api/v2/product/${n}.json`,a=await sh.request(r);let o;try{o=J1(a)}catch(i){if(i instanceof qr)return Te.error("[getProductByBarcode] Erreur validation réponse API:",i.errors),null;throw i}if(o.status===0||!o.product)return Te.debug(`Produit non trouvé: ${n}`),null;try{const i=oh(o.product);if(!i)return Te.warn(`Produit non formatable: ${n}`),null;const u=nh(i);return t&&await ah(n,u,"openfoodfacts",86400),Te.debug(`Produit trouvé: ${n} - ${u.name}`),u}catch(i){return i instanceof qr?(Te.warn(`[getProductByBarcode] Produit invalide après formatage (${n}):`,(s=i.errors[0])==null?void 0:s.message),null):(Te.warn(`[getProductByBarcode] Erreur formatage produit (${n}):`,i),null)}}catch(r){return Te.error("Erreur recherche code-barres:",r),null}},Ti=async(n,e={})=>{if(!n||n.trim().length<2)return[];const{searchInFavorites:t,searchUSDA:s}=e;try{if(t&&typeof t=="function"){const a=await t(n);if(a&&a.length>0)return Te.debug(`Favoris trouvés: ${a.length} pour "${n}"`),a}const r=await Ei(`search_${n.trim().toLowerCase()}`,"openfoodfacts");if(r)return Te.debug(`Cache hit pour: "${n}"`),r;try{const a=await Sv(n,{useCache:!0});if(a&&a.length>0)return a}catch(a){Te.warn("Erreur OpenFoodFacts, tentative fallback USDA:",a)}if(s&&typeof s=="function")try{const a=await s(n);if(a&&a.length>0)return Te.debug(`Fallback USDA: ${a.length} résultats pour "${n}"`),a}catch(a){Te.warn("Erreur USDA fallback:",a)}return[]}catch(r){return Te.error("Erreur searchFoodWithFallback:",r),[]}},St=pt.module("usdaService"),Ev="usda_api_keys",uh="usda_current_key_index",Ai=()=>{try{const n=localStorage.getItem(Ev);if(n){const e=JSON.parse(n);return Array.isArray(e)&&e.length>0?e:["DEMO_KEY"]}}catch(n){St.warn("Erreur lecture clés API USDA:",n)}return["DEMO_KEY"]},ch=()=>{try{const n=localStorage.getItem(uh);return n?parseInt(n,10):0}catch{return 0}},yl=()=>{const n=Ai(),e=ch(),t=(e+1)%n.length;return localStorage.setItem(uh,t.toString()),St.debug(`Rotation clé API: ${e} → ${t}`),t},No=()=>{const n=Ai(),e=ch();return n[e]||n[0]||"DEMO_KEY"};class Tv{constructor(){this.tokenBucket=new th(30,6e4,{multiBucket:!0}),this.maxRequests=30,this.interval=6e4}async throttle(e){const t=e||"default";await this.tokenBucket.consume(t)}async request(e,t={}){let s=No(),r=Ai().length;for(;r>0;)try{await this.throttle(s);const a=`${e}${e.includes("?")?"&":"?"}api_key=${s}`,o=await fetch(a,{...t,headers:{"Content-Type":"application/json",...t.headers}});if(o.status===403||o.status===429){St.warn(`Clé API USDA bloquée (${o.status}), rotation...`),yl(),s=No(),r--;continue}if(!o.ok)throw new Error(`HTTP ${o.status}: ${o.statusText}`);return await o.json()}catch(a){if(r>1){St.warn(`Erreur requête USDA, essai clé suivante... (${r-1} restants)`),yl(),s=No(),r--;continue}throw St.error("Erreur requête USDA:",a),a}throw new Error("Toutes les clés API USDA ont échoué")}}const Av=new Tv,bs=new xi(100),$v=async n=>{try{const e=`usda_${n}`;if(bs.has(e)){const a=bs.get(e);if(Date.now()-a.timestamp<a.ttl*1e3)return a.data;bs.delete(e)}const t=await Ua();if(!t)return null;const r=t.transaction([Vn],"readonly").objectStore(Vn);return new Promise(a=>{const o=r.get(`usda_${n}`);o.onsuccess=()=>{const i=o.result;if(!i){a(null);return}const u=Date.now()-i.timestamp,l=(i.ttl||86400)*1e3;if(u>l){a(null);return}bs.set(e,{data:i.data,timestamp:i.timestamp,ttl:i.ttl}),a(i.data)},o.onerror=()=>a(null)})}catch(e){return St.error("Erreur getCachedFood:",e),null}},Iv=async(n,e,t=86400)=>{try{const s=`usda_${n}`,r=`usda_${n}`;bs.set(s,{data:e,timestamp:Date.now(),ttl:t});const a=await Ua();if(!a)return;const i=a.transaction([Vn],"readwrite").objectStore(Vn);await new Promise(u=>{const l=i.put({key:r,source:"usda",data:e,timestamp:Date.now(),ttl:t});l.onsuccess=()=>u(),l.onerror=()=>u()})}catch(s){St.error("Erreur cacheFood:",s)}},Cv={energy:{key:"calories",unit:"kcal"},"energy (kcal)":{key:"calories",unit:"kcal"},protein:{key:"protein",unit:"g"},"carbohydrate, by difference":{key:"carbs",unit:"g"},"total lipid (fat)":{key:"fat",unit:"g"},"fiber, total dietary":{key:"fiber",unit:"g"},"sugars, total including nlea":{key:"sugar",unit:"g"},"sodium, na":{key:"sodium",unit:"mg"},"vitamin c, total ascorbic acid":{key:"vitaminC",unit:"mg"},"calcium, ca":{key:"calcium",unit:"mg"},"iron, fe":{key:"iron",unit:"mg"},"vitamin a, rae":{key:"vitaminA",unit:"mcg"},"vitamin d (d2 + d3)":{key:"vitaminD",unit:"mcg"},"vitamin e (alpha-tocopherol)":{key:"vitaminE",unit:"mg"},"vitamin k (phylloquinone)":{key:"vitaminK",unit:"mcg"},thiamin:{key:"thiamin",unit:"mg"},riboflavin:{key:"riboflavin",unit:"mg"},niacin:{key:"niacin",unit:"mg"},"vitamin b-6":{key:"vitaminB6",unit:"mg"},"folate, total":{key:"folate",unit:"mcg"},"vitamin b-12":{key:"vitaminB12",unit:"mcg"},"magnesium, mg":{key:"magnesium",unit:"mg"},"phosphorus, p":{key:"phosphorus",unit:"mg"},"potassium, k":{key:"potassium",unit:"mg"},"zinc, zn":{key:"zinc",unit:"mg"}},Ov=n=>{if(!n||!Array.isArray(n))return{};const e={calories:null,protein:null,carbs:null,fat:null,fiber:null,sugar:null,sodium:null,vitaminC:null,calcium:null,iron:null,vitaminA:null,vitaminD:null,vitaminE:null,vitaminK:null,thiamin:null,riboflavin:null,niacin:null,vitaminB6:null,folate:null,vitaminB12:null,magnesium:null,phosphorus:null,potassium:null,zinc:null};return n.forEach(t=>{const s=(t.nutrientName||"").toLowerCase(),r=t.value;(t.unitName||"").toLowerCase();const a=Cv[s];a&&e[a.key]!==void 0&&(e[a.key]=r||0)}),e},jv=async(n,e={})=>{if(!n||n.trim().length<2)return[];const{pageSize:t=tn.api.pageSize,useCache:s=!0}=e,r=n.trim().toLowerCase();try{if(s){const l=await $v(`search_${r}`);if(l)return St.debug(`Recherche USDA depuis cache: ${n}`),l}const a=`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(n)}&pageSize=${t}`,o=await Av.request(a);let i;try{i=Q1(o)}catch(l){if(l instanceof qr)return St.error("[searchUSDA] Erreur validation réponse API:",l.errors),[];throw l}if(!i.foods||!Array.isArray(i.foods))return St.warn("Réponse USDA invalide (pas d'aliments)"),[];const u=i.foods.map(l=>{var f,g;if(!l||!l.fdcId)return null;try{const b={id:`usda_${l.fdcId}`,name:l.description||"Aliment inconnu",brand:l.brandOwner||"",nutritionPer100:Ov(l.foodNutrients),category:((f=l.foodCategory)==null?void 0:f.description)||"",source:"usda",sourceId:l.fdcId.toString(),dataType:l.dataType||null,publicationDate:l.publicationDate||null};return ev(b)}catch(b){return b instanceof qr?(St.warn("[searchUSDA] Aliment invalide après formatage:",(g=b.errors[0])==null?void 0:g.message),null):(St.warn("[searchUSDA] Erreur formatage aliment:",b),null)}}).filter(l=>{var f,g;return l!==null&&((f=l.nutritionPer100)==null?void 0:f.calories)!==null&&((g=l.nutritionPer100)==null?void 0:g.calories)!==void 0});return s&&u.length>0&&await Iv(`search_${r}`,u,3600),St.debug(`Recherche USDA: ${u.length} aliments trouvés pour "${n}"`),u}catch(a){return St.error("Erreur recherche USDA:",a),[]}};var lh={exports:{}};(function(n,e){(function(t,s){n.exports=s()})(window,function(){return function(t){var s={};function r(a){if(s[a])return s[a].exports;var o=s[a]={i:a,l:!1,exports:{}};return t[a].call(o.exports,o,o.exports,r),o.l=!0,o.exports}return r.m=t,r.c=s,r.d=function(a,o,i){r.o(a,o)||Object.defineProperty(a,o,{enumerable:!0,get:i})},r.r=function(a){typeof Symbol<"u"&&Symbol.toStringTag&&Object.defineProperty(a,Symbol.toStringTag,{value:"Module"}),Object.defineProperty(a,"__esModule",{value:!0})},r.t=function(a,o){if(1&o&&(a=r(a)),8&o||4&o&&typeof a=="object"&&a&&a.__esModule)return a;var i=Object.create(null);if(r.r(i),Object.defineProperty(i,"default",{enumerable:!0,value:a}),2&o&&typeof a!="string")for(var u in a)r.d(i,u,(function(l){return a[l]}).bind(null,u));return i},r.n=function(a){var o=a&&a.__esModule?function(){return a.default}:function(){return a};return r.d(o,"a",o),o},r.o=function(a,o){return Object.prototype.hasOwnProperty.call(a,o)},r.p="/",r(r.s=90)}([function(t,s,r){var a=r(68);t.exports=function(o,i,u){return(i=a(i))in o?Object.defineProperty(o,i,{value:u,enumerable:!0,configurable:!0,writable:!0}):o[i]=u,o},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){function r(a){return t.exports=r=Object.setPrototypeOf?Object.getPrototypeOf.bind():function(o){return o.__proto__||Object.getPrototypeOf(o)},t.exports.__esModule=!0,t.exports.default=t.exports,r(a)}t.exports=r,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r,a){if(!(r instanceof a))throw new TypeError("Cannot call a class as a function")},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(68);function o(i,u){for(var l=0;l<u.length;l++){var f=u[l];f.enumerable=f.enumerable||!1,f.configurable=!0,"value"in f&&(f.writable=!0),Object.defineProperty(i,a(f.key),f)}}t.exports=function(i,u,l){return u&&o(i.prototype,u),l&&o(i,l),Object.defineProperty(i,"prototype",{writable:!1}),i},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(9).default,o=r(150);t.exports=function(i,u){if(u&&(a(u)=="object"||typeof u=="function"))return u;if(u!==void 0)throw new TypeError("Derived constructors may only return object or undefined");return o(i)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(38);t.exports=function(o,i){if(typeof i!="function"&&i!==null)throw new TypeError("Super expression must either be null or a function");o.prototype=Object.create(i&&i.prototype,{constructor:{value:o,writable:!0,configurable:!0}}),Object.defineProperty(o,"prototype",{writable:!1}),i&&a(o,i)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(146)();t.exports=a;try{regeneratorRuntime=a}catch{typeof globalThis=="object"?globalThis.regeneratorRuntime=a:Function("r","regeneratorRuntime = r")(a)}},function(t,s){function r(a,o,i,u,l,f,g){try{var b=a[f](g),N=b.value}catch(E){return void i(E)}b.done?o(N):Promise.resolve(N).then(u,l)}t.exports=function(a){return function(){var o=this,i=arguments;return new Promise(function(u,l){var f=a.apply(o,i);function g(N){r(f,u,l,g,b,"next",N)}function b(N){r(f,u,l,g,b,"throw",N)}g(void 0)})}},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(46),o=typeof self=="object"&&self&&self.Object===Object&&self,i=a||o||Function("return this")();t.exports=i},function(t,s){function r(a){return t.exports=r=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(o){return typeof o}:function(o){return o&&typeof Symbol=="function"&&o.constructor===Symbol&&o!==Symbol.prototype?"symbol":typeof o},t.exports.__esModule=!0,t.exports.default=t.exports,r(a)}t.exports=r,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r){var a=typeof r;return r!=null&&(a=="object"||a=="function")}},function(t,s){t.exports=function(r){return r!=null&&typeof r=="object"}},function(t,s){var r=Array.isArray;t.exports=r},function(t,s,r){var a=r(151);function o(){return t.exports=o=typeof Reflect<"u"&&Reflect.get?Reflect.get.bind():function(i,u,l){var f=a(i,u);if(f){var g=Object.getOwnPropertyDescriptor(f,u);return g.get?g.get.call(arguments.length<3?i:l):g.value}},t.exports.__esModule=!0,t.exports.default=t.exports,o.apply(null,arguments)}t.exports=o,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(102),o=r(108);t.exports=function(i,u){var l=o(i,u);return a(l)?l:void 0}},function(t,s,r){var a=r(91),o=r(134)(function(i,u,l){a(i,u,l)});t.exports=o},function(t,s,r){var a=r(152),o=r(153),i=r(66),u=r(154);t.exports=function(l){return a(l)||o(l)||i(l)||u()},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(19),o=r(104),i=r(105),u=a?a.toStringTag:void 0;t.exports=function(l){return l==null?l===void 0?"[object Undefined]":"[object Null]":u&&u in Object(l)?o(l):i(l)}},function(t,s,r){var a=r(60),o=r(29);t.exports=function(i,u,l,f){var g=!l;l||(l={});for(var b=-1,N=u.length;++b<N;){var E=u[b],I=f?f(l[E],i[E],E,l,i):void 0;I===void 0&&(I=i[E]),g?o(l,E,I):a(l,E,I)}return l}},function(t,s,r){var a=r(8).Symbol;t.exports=a},function(t,s,r){var a=r(61),o=r(132),i=r(26);t.exports=function(u){return i(u)?a(u,!0):o(u)}},function(t,s,r){var a=r(92),o=r(93),i=r(94),u=r(95),l=r(96);function f(g){var b=-1,N=g==null?0:g.length;for(this.clear();++b<N;){var E=g[b];this.set(E[0],E[1])}}f.prototype.clear=a,f.prototype.delete=o,f.prototype.get=i,f.prototype.has=u,f.prototype.set=l,t.exports=f},function(t,s,r){var a=r(23);t.exports=function(o,i){for(var u=o.length;u--;)if(a(o[u][0],i))return u;return-1}},function(t,s){t.exports=function(r,a){return r===a||r!=r&&a!=a}},function(t,s,r){var a=r(14)(Object,"create");t.exports=a},function(t,s,r){var a=r(117);t.exports=function(o,i){var u=o.__data__;return a(i)?u[typeof i=="string"?"string":"hash"]:u.map}},function(t,s,r){var a=r(28),o=r(56);t.exports=function(i){return i!=null&&o(i.length)&&!a(i)}},function(t,s,r){var a=r(14)(r(8),"Map");t.exports=a},function(t,s,r){var a=r(17),o=r(10);t.exports=function(i){if(!o(i))return!1;var u=a(i);return u=="[object Function]"||u=="[object GeneratorFunction]"||u=="[object AsyncFunction]"||u=="[object Proxy]"}},function(t,s,r){var a=r(50);t.exports=function(o,i,u){i=="__proto__"&&a?a(o,i,{configurable:!0,enumerable:!0,value:u,writable:!0}):o[i]=u}},function(t,s){t.exports=function(r){return r.webpackPolyfill||(r.deprecate=function(){},r.paths=[],r.children||(r.children=[]),Object.defineProperty(r,"loaded",{enumerable:!0,get:function(){return r.l}}),Object.defineProperty(r,"id",{enumerable:!0,get:function(){return r.i}}),r.webpackPolyfill=1),r}},function(t,s,r){var a=r(124);t.exports=function(o){var i=new o.constructor(o.byteLength);return new a(i).set(new a(o)),i}},function(t,s,r){var a=r(55)(Object.getPrototypeOf,Object);t.exports=a},function(t,s){var r=Object.prototype;t.exports=function(a){var o=a&&a.constructor;return a===(typeof o=="function"&&o.prototype||r)}},function(t,s,r){var a=r(126),o=r(11),i=Object.prototype,u=i.hasOwnProperty,l=i.propertyIsEnumerable,f=a(function(){return arguments}())?a:function(g){return o(g)&&u.call(g,"callee")&&!l.call(g,"callee")};t.exports=f},function(t,s,r){(function(a){var o=r(8),i=r(128),u=s&&!s.nodeType&&s,l=u&&typeof a=="object"&&a&&!a.nodeType&&a,f=l&&l.exports===u?o.Buffer:void 0,g=(f?f.isBuffer:void 0)||i;a.exports=g}).call(this,r(30)(t))},function(t,s){t.exports=function(r){return function(a){return r(a)}}},function(t,s,r){(function(a){var o=r(46),i=s&&!s.nodeType&&s,u=i&&typeof a=="object"&&a&&!a.nodeType&&a,l=u&&u.exports===i&&o.process,f=function(){try{var g=u&&u.require&&u.require("util").types;return g||l&&l.binding&&l.binding("util")}catch{}}();a.exports=f}).call(this,r(30)(t))},function(t,s){function r(a,o){return t.exports=r=Object.setPrototypeOf?Object.setPrototypeOf.bind():function(i,u){return i.__proto__=u,i},t.exports.__esModule=!0,t.exports.default=t.exports,r(a,o)}t.exports=r,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(61),o=r(159),i=r(26);t.exports=function(u){return i(u)?a(u):o(u)}},function(t,s,r){var a=r(163),o=r(75),i=Object.prototype.propertyIsEnumerable,u=Object.getOwnPropertySymbols,l=u?function(f){return f==null?[]:(f=Object(f),a(u(f),function(g){return i.call(f,g)}))}:o;t.exports=l},function(t,s){t.exports=function(r,a){for(var o=-1,i=a.length,u=r.length;++o<i;)r[u+o]=a[o];return r}},function(t,s,r){var a=r(166),o=r(27),i=r(167),u=r(168),l=r(169),f=r(17),g=r(47),b=g(a),N=g(o),E=g(i),I=g(u),T=g(l),F=f;(a&&F(new a(new ArrayBuffer(1)))!="[object DataView]"||o&&F(new o)!="[object Map]"||i&&F(i.resolve())!="[object Promise]"||u&&F(new u)!="[object Set]"||l&&F(new l)!="[object WeakMap]")&&(F=function(M){var D=f(M),C=D=="[object Object]"?M.constructor:void 0,U=C?g(C):"";if(U)switch(U){case b:return"[object DataView]";case N:return"[object Map]";case E:return"[object Promise]";case I:return"[object Set]";case T:return"[object WeakMap]"}return D}),t.exports=F},function(t,s,r){var a=r(12),o=r(180),i=r(181),u=r(184);t.exports=function(l,f){return a(l)?l:o(l,f)?[l]:i(u(l))}},function(t,s,r){var a=r(17),o=r(11);t.exports=function(i){return typeof i=="symbol"||o(i)&&a(i)=="[object Symbol]"}},function(t,s,r){var a=r(21),o=r(97),i=r(98),u=r(99),l=r(100),f=r(101);function g(b){var N=this.__data__=new a(b);this.size=N.size}g.prototype.clear=o,g.prototype.delete=i,g.prototype.get=u,g.prototype.has=l,g.prototype.set=f,t.exports=g},function(t,s,r){(function(a){var o=typeof a=="object"&&a&&a.Object===Object&&a;t.exports=o}).call(this,r(103))},function(t,s){var r=Function.prototype.toString;t.exports=function(a){if(a!=null){try{return r.call(a)}catch{}try{return a+""}catch{}}return""}},function(t,s,r){var a=r(109),o=r(116),i=r(118),u=r(119),l=r(120);function f(g){var b=-1,N=g==null?0:g.length;for(this.clear();++b<N;){var E=g[b];this.set(E[0],E[1])}}f.prototype.clear=a,f.prototype.delete=o,f.prototype.get=i,f.prototype.has=u,f.prototype.set=l,t.exports=f},function(t,s,r){var a=r(29),o=r(23);t.exports=function(i,u,l){(l!==void 0&&!o(i[u],l)||l===void 0&&!(u in i))&&a(i,u,l)}},function(t,s,r){var a=r(14),o=function(){try{var i=a(Object,"defineProperty");return i({},"",{}),i}catch{}}();t.exports=o},function(t,s,r){(function(a){var o=r(8),i=s&&!s.nodeType&&s,u=i&&typeof a=="object"&&a&&!a.nodeType&&a,l=u&&u.exports===i?o.Buffer:void 0,f=l?l.allocUnsafe:void 0;a.exports=function(g,b){if(b)return g.slice();var N=g.length,E=f?f(N):new g.constructor(N);return g.copy(E),E}}).call(this,r(30)(t))},function(t,s,r){var a=r(31);t.exports=function(o,i){var u=i?a(o.buffer):o.buffer;return new o.constructor(u,o.byteOffset,o.length)}},function(t,s){t.exports=function(r,a){var o=-1,i=r.length;for(a||(a=Array(i));++o<i;)a[o]=r[o];return a}},function(t,s,r){var a=r(125),o=r(32),i=r(33);t.exports=function(u){return typeof u.constructor!="function"||i(u)?{}:a(o(u))}},function(t,s){t.exports=function(r,a){return function(o){return r(a(o))}}},function(t,s){t.exports=function(r){return typeof r=="number"&&r>-1&&r%1==0&&r<=9007199254740991}},function(t,s,r){var a=r(17),o=r(32),i=r(11),u=Function.prototype,l=Object.prototype,f=u.toString,g=l.hasOwnProperty,b=f.call(Object);t.exports=function(N){if(!i(N)||a(N)!="[object Object]")return!1;var E=o(N);if(E===null)return!0;var I=g.call(E,"constructor")&&E.constructor;return typeof I=="function"&&I instanceof I&&f.call(I)==b}},function(t,s,r){var a=r(129),o=r(36),i=r(37),u=i&&i.isTypedArray,l=u?o(u):a;t.exports=l},function(t,s){t.exports=function(r,a){if((a!=="constructor"||typeof r[a]!="function")&&a!="__proto__")return r[a]}},function(t,s,r){var a=r(29),o=r(23),i=Object.prototype.hasOwnProperty;t.exports=function(u,l,f){var g=u[l];i.call(u,l)&&o(g,f)&&(f!==void 0||l in u)||a(u,l,f)}},function(t,s,r){var a=r(131),o=r(34),i=r(12),u=r(35),l=r(62),f=r(58),g=Object.prototype.hasOwnProperty;t.exports=function(b,N){var E=i(b),I=!E&&o(b),T=!E&&!I&&u(b),F=!E&&!I&&!T&&f(b),M=E||I||T||F,D=M?a(b.length,String):[],C=D.length;for(var U in b)!N&&!g.call(b,U)||M&&(U=="length"||T&&(U=="offset"||U=="parent")||F&&(U=="buffer"||U=="byteLength"||U=="byteOffset")||l(U,C))||D.push(U);return D}},function(t,s){var r=/^(?:0|[1-9]\d*)$/;t.exports=function(a,o){var i=typeof a;return!!(o=o??9007199254740991)&&(i=="number"||i!="symbol"&&r.test(a))&&a>-1&&a%1==0&&a<o}},function(t,s){t.exports=function(r){return r}},function(t,s,r){var a=r(136),o=Math.max;t.exports=function(i,u,l){return u=o(u===void 0?i.length-1:u,0),function(){for(var f=arguments,g=-1,b=o(f.length-u,0),N=Array(b);++g<b;)N[g]=f[u+g];g=-1;for(var E=Array(u+1);++g<u;)E[g]=f[g];return E[u]=l(N),a(i,this,E)}}},function(t,s,r){var a=r(137),o=r(139)(a);t.exports=o},function(t,s,r){var a=r(67);t.exports=function(o,i){if(o){if(typeof o=="string")return a(o,i);var u={}.toString.call(o).slice(8,-1);return u==="Object"&&o.constructor&&(u=o.constructor.name),u==="Map"||u==="Set"?Array.from(o):u==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(u)?a(o,i):void 0}},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r,a){(a==null||a>r.length)&&(a=r.length);for(var o=0,i=Array(a);o<a;o++)i[o]=r[o];return i},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(9).default,o=r(145);t.exports=function(i){var u=o(i,"string");return a(u)=="symbol"?u:u+""},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r,a){this.v=r,this.k=a},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(71);function o(){/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */var i,u,l=typeof Symbol=="function"?Symbol:{},f=l.iterator||"@@iterator",g=l.toStringTag||"@@toStringTag";function b(C,U,G,ee){var re=U&&U.prototype instanceof E?U:E,Z=Object.create(re.prototype);return a(Z,"_invoke",function(se,V,Y){var q,H,ae,te=0,ce=Y||[],ge=!1,he={p:0,n:0,v:i,a:$e,f:$e.bind(i,4),d:function(Oe,qe){return q=Oe,H=0,ae=i,he.n=qe,N}};function $e(Oe,qe){for(H=Oe,ae=qe,u=0;!ge&&te&&!He&&u<ce.length;u++){var He,Pe=ce[u],bt=he.p,It=Pe[2];Oe>3?(He=It===qe)&&(ae=Pe[(H=Pe[4])?5:(H=3,3)],Pe[4]=Pe[5]=i):Pe[0]<=bt&&((He=Oe<2&&bt<Pe[1])?(H=0,he.v=qe,he.n=Pe[1]):bt<It&&(He=Oe<3||Pe[0]>qe||qe>It)&&(Pe[4]=Oe,Pe[5]=qe,he.n=It,H=0))}if(He||Oe>1)return N;throw ge=!0,qe}return function(Oe,qe,He){if(te>1)throw TypeError("Generator is already running");for(ge&&qe===1&&$e(qe,He),H=qe,ae=He;(u=H<2?i:ae)||!ge;){q||(H?H<3?(H>1&&(he.n=-1),$e(H,ae)):he.n=ae:he.v=ae);try{if(te=2,q){if(H||(Oe="next"),u=q[Oe]){if(!(u=u.call(q,ae)))throw TypeError("iterator result is not an object");if(!u.done)return u;ae=u.value,H<2&&(H=0)}else H===1&&(u=q.return)&&u.call(q),H<2&&(ae=TypeError("The iterator does not provide a '"+Oe+"' method"),H=1);q=i}else if((u=(ge=he.n<0)?ae:se.call(V,he))!==N)break}catch(Pe){q=i,H=1,ae=Pe}finally{te=1}}return{value:u,done:ge}}}(C,G,ee),!0),Z}var N={};function E(){}function I(){}function T(){}u=Object.getPrototypeOf;var F=[][f]?u(u([][f]())):(a(u={},f,function(){return this}),u),M=T.prototype=E.prototype=Object.create(F);function D(C){return Object.setPrototypeOf?Object.setPrototypeOf(C,T):(C.__proto__=T,a(C,g,"GeneratorFunction")),C.prototype=Object.create(M),C}return I.prototype=T,a(M,"constructor",T),a(T,"constructor",I),I.displayName="GeneratorFunction",a(T,g,"GeneratorFunction"),a(M),a(M,g,"Generator"),a(M,f,function(){return this}),a(M,"toString",function(){return"[object Generator]"}),(t.exports=o=function(){return{w:b,m:D}},t.exports.__esModule=!0,t.exports.default=t.exports)()}t.exports=o,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){function r(a,o,i,u){var l=Object.defineProperty;try{l({},"",{})}catch{l=0}t.exports=r=function(f,g,b,N){function E(I,T){r(f,I,function(F){return this._invoke(I,T,F)})}g?l?l(f,g,{value:b,enumerable:!N,configurable:!N,writable:!N}):f[g]=b:(E("next",0),E("throw",1),E("return",2))},t.exports.__esModule=!0,t.exports.default=t.exports,r(a,o,i,u)}t.exports=r,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(70),o=r(73);t.exports=function(i,u,l,f,g){return new o(a().w(i,u,l,f),g||Promise)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(69),o=r(71);t.exports=function i(u,l){function f(b,N,E,I){try{var T=u[b](N),F=T.value;return F instanceof a?l.resolve(F.v).then(function(M){f("next",M,E,I)},function(M){f("throw",M,E,I)}):l.resolve(F).then(function(M){T.value=M,E(T)},function(M){return f("throw",M,E,I)})}catch(M){I(M)}}var g;this.next||(o(i.prototype),o(i.prototype,typeof Symbol=="function"&&Symbol.asyncIterator||"@asyncIterator",function(){return this})),o(this,"_invoke",function(b,N,E){function I(){return new l(function(T,F){f(b,E,T,F)})}return g=g?g.then(I,I):I()},!0)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r,a){for(var o=-1,i=r==null?0:r.length,u=Array(i);++o<i;)u[o]=a(r[o],o,r);return u}},function(t,s){t.exports=function(){return[]}},function(t,s,r){var a=r(41),o=r(32),i=r(40),u=r(75),l=Object.getOwnPropertySymbols?function(f){for(var g=[];f;)a(g,i(f)),f=o(f);return g}:u;t.exports=l},function(t,s,r){var a=r(41),o=r(12);t.exports=function(i,u,l){var f=u(i);return o(i)?f:a(f,l(i))}},function(t,s,r){var a=r(77),o=r(76),i=r(20);t.exports=function(u){return a(u,i,o)}},function(t,s,r){var a=r(44);t.exports=function(o){if(typeof o=="string"||a(o))return o;var i=o+"";return i=="0"&&1/o==-1/0?"-0":i}},function(t,s,r){var a=r(142),o=r(143),i=r(66),u=r(144);t.exports=function(l,f){return a(l)||o(l,f)||i(l,f)||u()},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(155);t.exports=function(o,i){if(o==null)return{};var u,l,f=a(o,i);if(Object.getOwnPropertySymbols){var g=Object.getOwnPropertySymbols(o);for(l=0;l<g.length;l++)u=g[l],i.indexOf(u)===-1&&{}.propertyIsEnumerable.call(o,u)&&(f[u]=o[u])}return f},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(74),o=r(156),i=r(179),u=r(43),l=r(18),f=r(190),g=r(191),b=r(78),N=g(function(E,I){var T={};if(E==null)return T;var F=!1;I=a(I,function(D){return D=u(D,E),F||(F=D.length>1),D}),l(E,b(E),T),F&&(T=o(T,7,f));for(var M=I.length;M--;)i(T,I[M]);return T});t.exports=N},function(t,s,r){var a=r(1),o=r(38),i=r(195),u=r(196);function l(f){var g=typeof Map=="function"?new Map:void 0;return t.exports=l=function(b){if(b===null||!i(b))return b;if(typeof b!="function")throw new TypeError("Super expression must either be null or a function");if(g!==void 0){if(g.has(b))return g.get(b);g.set(b,N)}function N(){return u(b,arguments,a(this).constructor)}return N.prototype=Object.create(b.prototype,{constructor:{value:N,enumerable:!1,writable:!0,configurable:!0}}),o(N,b)},t.exports.__esModule=!0,t.exports.default=t.exports,l(f)}t.exports=l,t.exports.__esModule=!0,t.exports.default=t.exports},,,,,,,function(t,s,r){t.exports=r(198)},function(t,s,r){var a=r(45),o=r(49),i=r(121),u=r(123),l=r(10),f=r(20),g=r(59);t.exports=function b(N,E,I,T,F){N!==E&&i(E,function(M,D){if(F||(F=new a),l(M))u(N,E,D,I,b,T,F);else{var C=T?T(g(N,D),M,D+"",N,E,F):void 0;C===void 0&&(C=M),o(N,D,C)}},f)}},function(t,s){t.exports=function(){this.__data__=[],this.size=0}},function(t,s,r){var a=r(22),o=Array.prototype.splice;t.exports=function(i){var u=this.__data__,l=a(u,i);return!(l<0)&&(l==u.length-1?u.pop():o.call(u,l,1),--this.size,!0)}},function(t,s,r){var a=r(22);t.exports=function(o){var i=this.__data__,u=a(i,o);return u<0?void 0:i[u][1]}},function(t,s,r){var a=r(22);t.exports=function(o){return a(this.__data__,o)>-1}},function(t,s,r){var a=r(22);t.exports=function(o,i){var u=this.__data__,l=a(u,o);return l<0?(++this.size,u.push([o,i])):u[l][1]=i,this}},function(t,s,r){var a=r(21);t.exports=function(){this.__data__=new a,this.size=0}},function(t,s){t.exports=function(r){var a=this.__data__,o=a.delete(r);return this.size=a.size,o}},function(t,s){t.exports=function(r){return this.__data__.get(r)}},function(t,s){t.exports=function(r){return this.__data__.has(r)}},function(t,s,r){var a=r(21),o=r(27),i=r(48);t.exports=function(u,l){var f=this.__data__;if(f instanceof a){var g=f.__data__;if(!o||g.length<199)return g.push([u,l]),this.size=++f.size,this;f=this.__data__=new i(g)}return f.set(u,l),this.size=f.size,this}},function(t,s,r){var a=r(28),o=r(106),i=r(10),u=r(47),l=/^\[object .+?Constructor\]$/,f=Function.prototype,g=Object.prototype,b=f.toString,N=g.hasOwnProperty,E=RegExp("^"+b.call(N).replace(/[\\^$.*+?()[\]{}|]/g,"\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g,"$1.*?")+"$");t.exports=function(I){return!(!i(I)||o(I))&&(a(I)?E:l).test(u(I))}},function(t,s){var r;r=function(){return this}();try{r=r||new Function("return this")()}catch{typeof window=="object"&&(r=window)}t.exports=r},function(t,s,r){var a=r(19),o=Object.prototype,i=o.hasOwnProperty,u=o.toString,l=a?a.toStringTag:void 0;t.exports=function(f){var g=i.call(f,l),b=f[l];try{f[l]=void 0;var N=!0}catch{}var E=u.call(f);return N&&(g?f[l]=b:delete f[l]),E}},function(t,s){var r=Object.prototype.toString;t.exports=function(a){return r.call(a)}},function(t,s,r){var a,o=r(107),i=(a=/[^.]+$/.exec(o&&o.keys&&o.keys.IE_PROTO||""))?"Symbol(src)_1."+a:"";t.exports=function(u){return!!i&&i in u}},function(t,s,r){var a=r(8)["__core-js_shared__"];t.exports=a},function(t,s){t.exports=function(r,a){return r==null?void 0:r[a]}},function(t,s,r){var a=r(110),o=r(21),i=r(27);t.exports=function(){this.size=0,this.__data__={hash:new a,map:new(i||o),string:new a}}},function(t,s,r){var a=r(111),o=r(112),i=r(113),u=r(114),l=r(115);function f(g){var b=-1,N=g==null?0:g.length;for(this.clear();++b<N;){var E=g[b];this.set(E[0],E[1])}}f.prototype.clear=a,f.prototype.delete=o,f.prototype.get=i,f.prototype.has=u,f.prototype.set=l,t.exports=f},function(t,s,r){var a=r(24);t.exports=function(){this.__data__=a?a(null):{},this.size=0}},function(t,s){t.exports=function(r){var a=this.has(r)&&delete this.__data__[r];return this.size-=a?1:0,a}},function(t,s,r){var a=r(24),o=Object.prototype.hasOwnProperty;t.exports=function(i){var u=this.__data__;if(a){var l=u[i];return l==="__lodash_hash_undefined__"?void 0:l}return o.call(u,i)?u[i]:void 0}},function(t,s,r){var a=r(24),o=Object.prototype.hasOwnProperty;t.exports=function(i){var u=this.__data__;return a?u[i]!==void 0:o.call(u,i)}},function(t,s,r){var a=r(24);t.exports=function(o,i){var u=this.__data__;return this.size+=this.has(o)?0:1,u[o]=a&&i===void 0?"__lodash_hash_undefined__":i,this}},function(t,s,r){var a=r(25);t.exports=function(o){var i=a(this,o).delete(o);return this.size-=i?1:0,i}},function(t,s){t.exports=function(r){var a=typeof r;return a=="string"||a=="number"||a=="symbol"||a=="boolean"?r!=="__proto__":r===null}},function(t,s,r){var a=r(25);t.exports=function(o){return a(this,o).get(o)}},function(t,s,r){var a=r(25);t.exports=function(o){return a(this,o).has(o)}},function(t,s,r){var a=r(25);t.exports=function(o,i){var u=a(this,o),l=u.size;return u.set(o,i),this.size+=u.size==l?0:1,this}},function(t,s,r){var a=r(122)();t.exports=a},function(t,s){t.exports=function(r){return function(a,o,i){for(var u=-1,l=Object(a),f=i(a),g=f.length;g--;){var b=f[r?g:++u];if(o(l[b],b,l)===!1)break}return a}}},function(t,s,r){var a=r(49),o=r(51),i=r(52),u=r(53),l=r(54),f=r(34),g=r(12),b=r(127),N=r(35),E=r(28),I=r(10),T=r(57),F=r(58),M=r(59),D=r(130);t.exports=function(C,U,G,ee,re,Z,se){var V=M(C,G),Y=M(U,G),q=se.get(Y);if(q)a(C,G,q);else{var H=Z?Z(V,Y,G+"",C,U,se):void 0,ae=H===void 0;if(ae){var te=g(Y),ce=!te&&N(Y),ge=!te&&!ce&&F(Y);H=Y,te||ce||ge?g(V)?H=V:b(V)?H=u(V):ce?(ae=!1,H=o(Y,!0)):ge?(ae=!1,H=i(Y,!0)):H=[]:T(Y)||f(Y)?(H=V,f(V)?H=D(V):I(V)&&!E(V)||(H=l(Y))):ae=!1}ae&&(se.set(Y,H),re(H,Y,ee,Z,se),se.delete(Y)),a(C,G,H)}}},function(t,s,r){var a=r(8).Uint8Array;t.exports=a},function(t,s,r){var a=r(10),o=Object.create,i=function(){function u(){}return function(l){if(!a(l))return{};if(o)return o(l);u.prototype=l;var f=new u;return u.prototype=void 0,f}}();t.exports=i},function(t,s,r){var a=r(17),o=r(11);t.exports=function(i){return o(i)&&a(i)=="[object Arguments]"}},function(t,s,r){var a=r(26),o=r(11);t.exports=function(i){return o(i)&&a(i)}},function(t,s){t.exports=function(){return!1}},function(t,s,r){var a=r(17),o=r(56),i=r(11),u={};u["[object Float32Array]"]=u["[object Float64Array]"]=u["[object Int8Array]"]=u["[object Int16Array]"]=u["[object Int32Array]"]=u["[object Uint8Array]"]=u["[object Uint8ClampedArray]"]=u["[object Uint16Array]"]=u["[object Uint32Array]"]=!0,u["[object Arguments]"]=u["[object Array]"]=u["[object ArrayBuffer]"]=u["[object Boolean]"]=u["[object DataView]"]=u["[object Date]"]=u["[object Error]"]=u["[object Function]"]=u["[object Map]"]=u["[object Number]"]=u["[object Object]"]=u["[object RegExp]"]=u["[object Set]"]=u["[object String]"]=u["[object WeakMap]"]=!1,t.exports=function(l){return i(l)&&o(l.length)&&!!u[a(l)]}},function(t,s,r){var a=r(18),o=r(20);t.exports=function(i){return a(i,o(i))}},function(t,s){t.exports=function(r,a){for(var o=-1,i=Array(r);++o<r;)i[o]=a(o);return i}},function(t,s,r){var a=r(10),o=r(33),i=r(133),u=Object.prototype.hasOwnProperty;t.exports=function(l){if(!a(l))return i(l);var f=o(l),g=[];for(var b in l)(b!="constructor"||!f&&u.call(l,b))&&g.push(b);return g}},function(t,s){t.exports=function(r){var a=[];if(r!=null)for(var o in Object(r))a.push(o);return a}},function(t,s,r){var a=r(135),o=r(140);t.exports=function(i){return a(function(u,l){var f=-1,g=l.length,b=g>1?l[g-1]:void 0,N=g>2?l[2]:void 0;for(b=i.length>3&&typeof b=="function"?(g--,b):void 0,N&&o(l[0],l[1],N)&&(b=g<3?void 0:b,g=1),u=Object(u);++f<g;){var E=l[f];E&&i(u,E,f,b)}return u})}},function(t,s,r){var a=r(63),o=r(64),i=r(65);t.exports=function(u,l){return i(o(u,l,a),u+"")}},function(t,s){t.exports=function(r,a,o){switch(o.length){case 0:return r.call(a);case 1:return r.call(a,o[0]);case 2:return r.call(a,o[0],o[1]);case 3:return r.call(a,o[0],o[1],o[2])}return r.apply(a,o)}},function(t,s,r){var a=r(138),o=r(50),i=r(63),u=o?function(l,f){return o(l,"toString",{configurable:!0,enumerable:!1,value:a(f),writable:!0})}:i;t.exports=u},function(t,s){t.exports=function(r){return function(){return r}}},function(t,s){var r=Date.now;t.exports=function(a){var o=0,i=0;return function(){var u=r(),l=16-(u-i);if(i=u,l>0){if(++o>=800)return arguments[0]}else o=0;return a.apply(void 0,arguments)}}},function(t,s,r){var a=r(23),o=r(26),i=r(62),u=r(10);t.exports=function(l,f,g){if(!u(g))return!1;var b=typeof f;return!!(b=="number"?o(g)&&i(f,g.length):b=="string"&&f in g)&&a(g[f],l)}},function(t,s){typeof window<"u"&&(window.requestAnimationFrame||(window.requestAnimationFrame=window.webkitRequestAnimationFrame||window.mozRequestAnimationFrame||window.oRequestAnimationFrame||window.msRequestAnimationFrame||function(r){window.setTimeout(r,1e3/60)})),typeof Math.imul!="function"&&(Math.imul=function(r,a){var o=65535&r,i=65535&a;return o*i+((r>>>16&65535)*i+o*(a>>>16&65535)<<16>>>0)|0}),typeof Object.assign!="function"&&(Object.assign=function(r){if(r===null)throw new TypeError("Cannot convert undefined or null to object");for(var a=Object(r),o=1;o<arguments.length;o++){var i=arguments[o];if(i!==null)for(var u in i)Object.prototype.hasOwnProperty.call(i,u)&&(a[u]=i[u])}return a})},function(t,s){t.exports=function(r){if(Array.isArray(r))return r},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r,a){var o=r==null?null:typeof Symbol<"u"&&r[Symbol.iterator]||r["@@iterator"];if(o!=null){var i,u,l,f,g=[],b=!0,N=!1;try{if(l=(o=o.call(r)).next,a===0){if(Object(o)!==o)return;b=!1}else for(;!(b=(i=l.call(o)).done)&&(g.push(i.value),g.length!==a);b=!0);}catch(E){N=!0,u=E}finally{try{if(!b&&o.return!=null&&(f=o.return(),Object(f)!==f))return}finally{if(N)throw u}}return g}},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(9).default;t.exports=function(o,i){if(a(o)!="object"||!o)return o;var u=o[Symbol.toPrimitive];if(u!==void 0){var l=u.call(o,i||"default");if(a(l)!="object")return l;throw new TypeError("@@toPrimitive must return a primitive value.")}return(i==="string"?String:Number)(o)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(69),o=r(70),i=r(147),u=r(72),l=r(73),f=r(148),g=r(149);function b(){var N=o(),E=N.m(b),I=(Object.getPrototypeOf?Object.getPrototypeOf(E):E.__proto__).constructor;function T(D){var C=typeof D=="function"&&D.constructor;return!!C&&(C===I||(C.displayName||C.name)==="GeneratorFunction")}var F={throw:1,return:2,break:3,continue:3};function M(D){var C,U;return function(G){C||(C={stop:function(){return U(G.a,2)},catch:function(){return G.v},abrupt:function(ee,re){return U(G.a,F[ee],re)},delegateYield:function(ee,re,Z){return C.resultName=re,U(G.d,g(ee),Z)},finish:function(ee){return U(G.f,ee)}},U=function(ee,re,Z){G.p=C.prev,G.n=C.next;try{return ee(re,Z)}finally{C.next=G.n}}),C.resultName&&(C[C.resultName]=G.v,C.resultName=void 0),C.sent=G.v,C.next=G.n;try{return D.call(this,C)}finally{G.p=C.prev,G.n=C.next}}}return(t.exports=b=function(){return{wrap:function(D,C,U,G){return N.w(M(D),C,U,G&&G.reverse())},isGeneratorFunction:T,mark:N.m,awrap:function(D,C){return new a(D,C)},AsyncIterator:l,async:function(D,C,U,G,ee){return(T(C)?u:i)(M(D),C,U,G,ee)},keys:f,values:g}},t.exports.__esModule=!0,t.exports.default=t.exports)()}t.exports=b,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(72);t.exports=function(o,i,u,l,f){var g=a(o,i,u,l,f);return g.next().then(function(b){return b.done?b.value:g.next()})},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r){var a=Object(r),o=[];for(var i in a)o.unshift(i);return function u(){for(;o.length;)if((i=o.pop())in a)return u.value=i,u.done=!1,u;return u.done=!0,u}},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(9).default;t.exports=function(o){if(o!=null){var i=o[typeof Symbol=="function"&&Symbol.iterator||"@@iterator"],u=0;if(i)return i.call(o);if(typeof o.next=="function")return o;if(!isNaN(o.length))return{next:function(){return o&&u>=o.length&&(o=void 0),{value:o&&o[u++],done:!o}}}}throw new TypeError(a(o)+" is not iterable")},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r){if(r===void 0)throw new ReferenceError("this hasn't been initialised - super() hasn't been called");return r},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(1);t.exports=function(o,i){for(;!{}.hasOwnProperty.call(o,i)&&(o=a(o))!==null;);return o},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(67);t.exports=function(o){if(Array.isArray(o))return a(o)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r){if(typeof Symbol<"u"&&r[Symbol.iterator]!=null||r["@@iterator"]!=null)return Array.from(r)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(){throw new TypeError(`Invalid attempt to spread non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){t.exports=function(r,a){if(r==null)return{};var o={};for(var i in r)if({}.hasOwnProperty.call(r,i)){if(a.indexOf(i)!==-1)continue;o[i]=r[i]}return o},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(45),o=r(157),i=r(60),u=r(158),l=r(161),f=r(51),g=r(53),b=r(162),N=r(164),E=r(165),I=r(78),T=r(42),F=r(170),M=r(171),D=r(54),C=r(12),U=r(35),G=r(175),ee=r(10),re=r(177),Z=r(39),se=r(20),V={};V["[object Arguments]"]=V["[object Array]"]=V["[object ArrayBuffer]"]=V["[object DataView]"]=V["[object Boolean]"]=V["[object Date]"]=V["[object Float32Array]"]=V["[object Float64Array]"]=V["[object Int8Array]"]=V["[object Int16Array]"]=V["[object Int32Array]"]=V["[object Map]"]=V["[object Number]"]=V["[object Object]"]=V["[object RegExp]"]=V["[object Set]"]=V["[object String]"]=V["[object Symbol]"]=V["[object Uint8Array]"]=V["[object Uint8ClampedArray]"]=V["[object Uint16Array]"]=V["[object Uint32Array]"]=!0,V["[object Error]"]=V["[object Function]"]=V["[object WeakMap]"]=!1,t.exports=function Y(q,H,ae,te,ce,ge){var he,$e=1&H,Oe=2&H,qe=4&H;if(ae&&(he=ce?ae(q,te,ce,ge):ae(q)),he!==void 0)return he;if(!ee(q))return q;var He=C(q);if(He){if(he=F(q),!$e)return g(q,he)}else{var Pe=T(q),bt=Pe=="[object Function]"||Pe=="[object GeneratorFunction]";if(U(q))return f(q,$e);if(Pe=="[object Object]"||Pe=="[object Arguments]"||bt&&!ce){if(he=Oe||bt?{}:D(q),!$e)return Oe?N(q,l(he,q)):b(q,u(he,q))}else{if(!V[Pe])return ce?q:{};he=M(q,Pe,$e)}}ge||(ge=new a);var It=ge.get(q);if(It)return It;ge.set(q,he),re(q)?q.forEach(function(ke){he.add(Y(ke,H,ae,ke,q,ge))}):G(q)&&q.forEach(function(ke,be){he.set(be,Y(ke,H,ae,be,q,ge))});var de=He?void 0:(qe?Oe?I:E:Oe?se:Z)(q);return o(de||q,function(ke,be){de&&(ke=q[be=ke]),i(he,be,Y(ke,H,ae,be,q,ge))}),he}},function(t,s){t.exports=function(r,a){for(var o=-1,i=r==null?0:r.length;++o<i&&a(r[o],o,r)!==!1;);return r}},function(t,s,r){var a=r(18),o=r(39);t.exports=function(i,u){return i&&a(u,o(u),i)}},function(t,s,r){var a=r(33),o=r(160),i=Object.prototype.hasOwnProperty;t.exports=function(u){if(!a(u))return o(u);var l=[];for(var f in Object(u))i.call(u,f)&&f!="constructor"&&l.push(f);return l}},function(t,s,r){var a=r(55)(Object.keys,Object);t.exports=a},function(t,s,r){var a=r(18),o=r(20);t.exports=function(i,u){return i&&a(u,o(u),i)}},function(t,s,r){var a=r(18),o=r(40);t.exports=function(i,u){return a(i,o(i),u)}},function(t,s){t.exports=function(r,a){for(var o=-1,i=r==null?0:r.length,u=0,l=[];++o<i;){var f=r[o];a(f,o,r)&&(l[u++]=f)}return l}},function(t,s,r){var a=r(18),o=r(76);t.exports=function(i,u){return a(i,o(i),u)}},function(t,s,r){var a=r(77),o=r(40),i=r(39);t.exports=function(u){return a(u,i,o)}},function(t,s,r){var a=r(14)(r(8),"DataView");t.exports=a},function(t,s,r){var a=r(14)(r(8),"Promise");t.exports=a},function(t,s,r){var a=r(14)(r(8),"Set");t.exports=a},function(t,s,r){var a=r(14)(r(8),"WeakMap");t.exports=a},function(t,s){var r=Object.prototype.hasOwnProperty;t.exports=function(a){var o=a.length,i=new a.constructor(o);return o&&typeof a[0]=="string"&&r.call(a,"index")&&(i.index=a.index,i.input=a.input),i}},function(t,s,r){var a=r(31),o=r(172),i=r(173),u=r(174),l=r(52);t.exports=function(f,g,b){var N=f.constructor;switch(g){case"[object ArrayBuffer]":return a(f);case"[object Boolean]":case"[object Date]":return new N(+f);case"[object DataView]":return o(f,b);case"[object Float32Array]":case"[object Float64Array]":case"[object Int8Array]":case"[object Int16Array]":case"[object Int32Array]":case"[object Uint8Array]":case"[object Uint8ClampedArray]":case"[object Uint16Array]":case"[object Uint32Array]":return l(f,b);case"[object Map]":return new N;case"[object Number]":case"[object String]":return new N(f);case"[object RegExp]":return i(f);case"[object Set]":return new N;case"[object Symbol]":return u(f)}}},function(t,s,r){var a=r(31);t.exports=function(o,i){var u=i?a(o.buffer):o.buffer;return new o.constructor(u,o.byteOffset,o.byteLength)}},function(t,s){var r=/\w*$/;t.exports=function(a){var o=new a.constructor(a.source,r.exec(a));return o.lastIndex=a.lastIndex,o}},function(t,s,r){var a=r(19),o=a?a.prototype:void 0,i=o?o.valueOf:void 0;t.exports=function(u){return i?Object(i.call(u)):{}}},function(t,s,r){var a=r(176),o=r(36),i=r(37),u=i&&i.isMap,l=u?o(u):a;t.exports=l},function(t,s,r){var a=r(42),o=r(11);t.exports=function(i){return o(i)&&a(i)=="[object Map]"}},function(t,s,r){var a=r(178),o=r(36),i=r(37),u=i&&i.isSet,l=u?o(u):a;t.exports=l},function(t,s,r){var a=r(42),o=r(11);t.exports=function(i){return o(i)&&a(i)=="[object Set]"}},function(t,s,r){var a=r(43),o=r(186),i=r(187),u=r(79);t.exports=function(l,f){return f=a(f,l),(l=i(l,f))==null||delete l[u(o(f))]}},function(t,s,r){var a=r(12),o=r(44),i=/\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/,u=/^\w*$/;t.exports=function(l,f){if(a(l))return!1;var g=typeof l;return!(g!="number"&&g!="symbol"&&g!="boolean"&&l!=null&&!o(l))||u.test(l)||!i.test(l)||f!=null&&l in Object(f)}},function(t,s,r){var a=r(182),o=/[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g,i=/\\(\\)?/g,u=a(function(l){var f=[];return l.charCodeAt(0)===46&&f.push(""),l.replace(o,function(g,b,N,E){f.push(N?E.replace(i,"$1"):b||g)}),f});t.exports=u},function(t,s,r){var a=r(183);t.exports=function(o){var i=a(o,function(l){return u.size===500&&u.clear(),l}),u=i.cache;return i}},function(t,s,r){var a=r(48);function o(i,u){if(typeof i!="function"||u!=null&&typeof u!="function")throw new TypeError("Expected a function");var l=function(){var f=arguments,g=u?u.apply(this,f):f[0],b=l.cache;if(b.has(g))return b.get(g);var N=i.apply(this,f);return l.cache=b.set(g,N)||b,N};return l.cache=new(o.Cache||a),l}o.Cache=a,t.exports=o},function(t,s,r){var a=r(185);t.exports=function(o){return o==null?"":a(o)}},function(t,s,r){var a=r(19),o=r(74),i=r(12),u=r(44),l=a?a.prototype:void 0,f=l?l.toString:void 0;t.exports=function g(b){if(typeof b=="string")return b;if(i(b))return o(b,g)+"";if(u(b))return f?f.call(b):"";var N=b+"";return N=="0"&&1/b==-1/0?"-0":N}},function(t,s){t.exports=function(r){var a=r==null?0:r.length;return a?r[a-1]:void 0}},function(t,s,r){var a=r(188),o=r(189);t.exports=function(i,u){return u.length<2?i:a(i,o(u,0,-1))}},function(t,s,r){var a=r(43),o=r(79);t.exports=function(i,u){for(var l=0,f=(u=a(u,i)).length;i!=null&&l<f;)i=i[o(u[l++])];return l&&l==f?i:void 0}},function(t,s){t.exports=function(r,a,o){var i=-1,u=r.length;a<0&&(a=-a>u?0:u+a),(o=o>u?u:o)<0&&(o+=u),u=a>o?0:o-a>>>0,a>>>=0;for(var l=Array(u);++i<u;)l[i]=r[i+a];return l}},function(t,s,r){var a=r(57);t.exports=function(o){return a(o)?void 0:o}},function(t,s,r){var a=r(192),o=r(64),i=r(65);t.exports=function(u){return i(o(u,void 0,a),u+"")}},function(t,s,r){var a=r(193);t.exports=function(o){return o!=null&&o.length?a(o,1):[]}},function(t,s,r){var a=r(41),o=r(194);t.exports=function i(u,l,f,g,b){var N=-1,E=u.length;for(f||(f=o),b||(b=[]);++N<E;){var I=u[N];l>0&&f(I)?l>1?i(I,l-1,f,g,b):a(b,I):g||(b[b.length]=I)}return b}},function(t,s,r){var a=r(19),o=r(34),i=r(12),u=a?a.isConcatSpreadable:void 0;t.exports=function(l){return i(l)||o(l)||!!(u&&l&&l[u])}},function(t,s){t.exports=function(r){try{return Function.toString.call(r).indexOf("[native code]")!==-1}catch{return typeof r=="function"}},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){var a=r(197),o=r(38);t.exports=function(i,u,l){if(a())return Reflect.construct.apply(null,arguments);var f=[null];f.push.apply(f,u);var g=new(i.bind.apply(i,f));return l&&o(g,l.prototype),g},t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s){function r(){try{var a=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return(t.exports=r=function(){return!!a},t.exports.__esModule=!0,t.exports.default=t.exports)()}t.exports=r,t.exports.__esModule=!0,t.exports.default=t.exports},function(t,s,r){r.r(s),r.d(s,"BarcodeDecoder",function(){return bo}),r.d(s,"Readers",function(){return u}),r.d(s,"CameraAccess",function(){return ua}),r.d(s,"ImageDebug",function(){return ho}),r.d(s,"ImageWrapper",function(){return zt}),r.d(s,"ResultCollector",function(){return Zc});var a={};r.r(a),r.d(a,"create",function(){return re}),r.d(a,"clone",function(){return Z}),r.d(a,"copy",function(){return se}),r.d(a,"identity",function(){return V}),r.d(a,"fromValues",function(){return Y}),r.d(a,"set",function(){return q}),r.d(a,"transpose",function(){return H}),r.d(a,"invert",function(){return ae}),r.d(a,"adjoint",function(){return te}),r.d(a,"determinant",function(){return ce}),r.d(a,"multiply",function(){return ge}),r.d(a,"rotate",function(){return he}),r.d(a,"scale",function(){return $e}),r.d(a,"fromRotation",function(){return Oe}),r.d(a,"fromScaling",function(){return qe}),r.d(a,"str",function(){return He}),r.d(a,"frob",function(){return Pe}),r.d(a,"LDU",function(){return bt}),r.d(a,"add",function(){return It}),r.d(a,"subtract",function(){return de}),r.d(a,"exactEquals",function(){return ke}),r.d(a,"equals",function(){return be}),r.d(a,"multiplyScalar",function(){return Qe}),r.d(a,"multiplyScalarAndAdd",function(){return is}),r.d(a,"mul",function(){return Ar}),r.d(a,"sub",function(){return H0});var o={};r.r(o),r.d(o,"create",function(){return Yu}),r.d(o,"clone",function(){return K0}),r.d(o,"fromValues",function(){return X0}),r.d(o,"copy",function(){return Y0}),r.d(o,"set",function(){return Z0}),r.d(o,"add",function(){return J0}),r.d(o,"subtract",function(){return Zu}),r.d(o,"multiply",function(){return Ju}),r.d(o,"divide",function(){return Qu}),r.d(o,"ceil",function(){return Q0}),r.d(o,"floor",function(){return ey}),r.d(o,"min",function(){return ty}),r.d(o,"max",function(){return ny}),r.d(o,"round",function(){return ry}),r.d(o,"scale",function(){return sy}),r.d(o,"scaleAndAdd",function(){return ay}),r.d(o,"distance",function(){return ec}),r.d(o,"squaredDistance",function(){return tc}),r.d(o,"length",function(){return nc}),r.d(o,"squaredLength",function(){return rc}),r.d(o,"negate",function(){return oy}),r.d(o,"inverse",function(){return iy}),r.d(o,"normalize",function(){return uy}),r.d(o,"dot",function(){return cy}),r.d(o,"cross",function(){return ly}),r.d(o,"lerp",function(){return hy}),r.d(o,"random",function(){return dy}),r.d(o,"transformMat2",function(){return fy}),r.d(o,"transformMat2d",function(){return py}),r.d(o,"transformMat3",function(){return my}),r.d(o,"transformMat4",function(){return gy}),r.d(o,"rotate",function(){return yy}),r.d(o,"angle",function(){return by}),r.d(o,"signedAngle",function(){return vy}),r.d(o,"zero",function(){return wy}),r.d(o,"str",function(){return xy}),r.d(o,"exactEquals",function(){return Ny}),r.d(o,"equals",function(){return _y}),r.d(o,"len",function(){return ky}),r.d(o,"sub",function(){return Sy}),r.d(o,"mul",function(){return Ey}),r.d(o,"div",function(){return Ty}),r.d(o,"dist",function(){return Ay}),r.d(o,"sqrDist",function(){return $y}),r.d(o,"sqrLen",function(){return Iy}),r.d(o,"forEach",function(){return Cy});var i={};r.r(i),r.d(i,"create",function(){return sc}),r.d(i,"clone",function(){return Oy}),r.d(i,"length",function(){return ac}),r.d(i,"fromValues",function(){return jy}),r.d(i,"copy",function(){return Dy}),r.d(i,"set",function(){return Ry}),r.d(i,"add",function(){return Fy}),r.d(i,"subtract",function(){return oc}),r.d(i,"multiply",function(){return ic}),r.d(i,"divide",function(){return uc}),r.d(i,"ceil",function(){return Py}),r.d(i,"floor",function(){return My}),r.d(i,"min",function(){return zy}),r.d(i,"max",function(){return Ly}),r.d(i,"round",function(){return By}),r.d(i,"scale",function(){return Uy}),r.d(i,"scaleAndAdd",function(){return Vy}),r.d(i,"distance",function(){return cc}),r.d(i,"squaredDistance",function(){return lc}),r.d(i,"squaredLength",function(){return hc}),r.d(i,"negate",function(){return Wy}),r.d(i,"inverse",function(){return qy}),r.d(i,"normalize",function(){return Gy}),r.d(i,"dot",function(){return io}),r.d(i,"cross",function(){return Hy}),r.d(i,"lerp",function(){return Ky}),r.d(i,"slerp",function(){return Xy}),r.d(i,"hermite",function(){return Yy}),r.d(i,"bezier",function(){return Zy}),r.d(i,"random",function(){return Jy}),r.d(i,"transformMat4",function(){return Qy}),r.d(i,"transformMat3",function(){return eb}),r.d(i,"transformQuat",function(){return tb}),r.d(i,"rotateX",function(){return nb}),r.d(i,"rotateY",function(){return rb}),r.d(i,"rotateZ",function(){return sb}),r.d(i,"angle",function(){return ab}),r.d(i,"zero",function(){return ob}),r.d(i,"str",function(){return ib}),r.d(i,"exactEquals",function(){return ub}),r.d(i,"equals",function(){return cb}),r.d(i,"sub",function(){return lb}),r.d(i,"mul",function(){return hb}),r.d(i,"div",function(){return db}),r.d(i,"dist",function(){return fb}),r.d(i,"sqrDist",function(){return pb}),r.d(i,"len",function(){return mb}),r.d(i,"sqrLen",function(){return gb}),r.d(i,"forEach",function(){return yb});var u={};r.r(u),r.d(u,"BarcodeReader",function(){return cn}),r.d(u,"TwoOfFiveReader",function(){return bc}),r.d(u,"NewCodabarReader",function(){return wc}),r.d(u,"Code128Reader",function(){return xc}),r.d(u,"Code32Reader",function(){return _c}),r.d(u,"Code39Reader",function(){return ra}),r.d(u,"Code39VINReader",function(){return kc}),r.d(u,"Code93Reader",function(){return Ec}),r.d(u,"EAN2Reader",function(){return Cc}),r.d(u,"EAN5Reader",function(){return Oc}),r.d(u,"EAN8Reader",function(){return jc}),r.d(u,"EANReader",function(){return Sn}),r.d(u,"I2of5Reader",function(){return Dc}),r.d(u,"PharmacodeReader",function(){return yo}),r.d(u,"UPCEReader",function(){return Lc}),r.d(u,"UPCReader",function(){return Bc});var l=r(9),f=r.n(l),g=r(15),b=r.n(g),N=(r(141),r(80)),E=r.n(N),I=r(2),T=r.n(I),F=r(3),M=r.n(F),D=r(0),C=r.n(D),U=typeof Float32Array<"u"?Float32Array:Array,G=Math.random;function ee(h){return h>=0?Math.round(h):h%.5==0?Math.floor(h):Math.round(h)}function re(){var h=new U(4);return U!=Float32Array&&(h[1]=0,h[2]=0),h[0]=1,h[3]=1,h}function Z(h){var p=new U(4);return p[0]=h[0],p[1]=h[1],p[2]=h[2],p[3]=h[3],p}function se(h,p){return h[0]=p[0],h[1]=p[1],h[2]=p[2],h[3]=p[3],h}function V(h){return h[0]=1,h[1]=0,h[2]=0,h[3]=1,h}function Y(h,p,c,d){var m=new U(4);return m[0]=h,m[1]=p,m[2]=c,m[3]=d,m}function q(h,p,c,d,m){return h[0]=p,h[1]=c,h[2]=d,h[3]=m,h}function H(h,p){if(h===p){var c=p[1];h[1]=p[2],h[2]=c}else h[0]=p[0],h[1]=p[2],h[2]=p[1],h[3]=p[3];return h}function ae(h,p){var c=p[0],d=p[1],m=p[2],y=p[3],v=c*y-m*d;return v?(v=1/v,h[0]=y*v,h[1]=-d*v,h[2]=-m*v,h[3]=c*v,h):null}function te(h,p){var c=p[0];return h[0]=p[3],h[1]=-p[1],h[2]=-p[2],h[3]=c,h}function ce(h){return h[0]*h[3]-h[2]*h[1]}function ge(h,p,c){var d=p[0],m=p[1],y=p[2],v=p[3],_=c[0],S=c[1],k=c[2],$=c[3];return h[0]=d*_+y*S,h[1]=m*_+v*S,h[2]=d*k+y*$,h[3]=m*k+v*$,h}function he(h,p,c){var d=p[0],m=p[1],y=p[2],v=p[3],_=Math.sin(c),S=Math.cos(c);return h[0]=d*S+y*_,h[1]=m*S+v*_,h[2]=d*-_+y*S,h[3]=m*-_+v*S,h}function $e(h,p,c){var d=p[0],m=p[1],y=p[2],v=p[3],_=c[0],S=c[1];return h[0]=d*_,h[1]=m*_,h[2]=y*S,h[3]=v*S,h}function Oe(h,p){var c=Math.sin(p),d=Math.cos(p);return h[0]=d,h[1]=c,h[2]=-c,h[3]=d,h}function qe(h,p){return h[0]=p[0],h[1]=0,h[2]=0,h[3]=p[1],h}function He(h){return"mat2("+h[0]+", "+h[1]+", "+h[2]+", "+h[3]+")"}function Pe(h){return Math.sqrt(h[0]*h[0]+h[1]*h[1]+h[2]*h[2]+h[3]*h[3])}function bt(h,p,c,d){return h[2]=d[2]/d[0],c[0]=d[0],c[1]=d[1],c[3]=d[3]-h[2]*c[1],[h,p,c]}function It(h,p,c){return h[0]=p[0]+c[0],h[1]=p[1]+c[1],h[2]=p[2]+c[2],h[3]=p[3]+c[3],h}function de(h,p,c){return h[0]=p[0]-c[0],h[1]=p[1]-c[1],h[2]=p[2]-c[2],h[3]=p[3]-c[3],h}function ke(h,p){return h[0]===p[0]&&h[1]===p[1]&&h[2]===p[2]&&h[3]===p[3]}function be(h,p){var c=h[0],d=h[1],m=h[2],y=h[3],v=p[0],_=p[1],S=p[2],k=p[3];return Math.abs(c-v)<=1e-6*Math.max(1,Math.abs(c),Math.abs(v))&&Math.abs(d-_)<=1e-6*Math.max(1,Math.abs(d),Math.abs(_))&&Math.abs(m-S)<=1e-6*Math.max(1,Math.abs(m),Math.abs(S))&&Math.abs(y-k)<=1e-6*Math.max(1,Math.abs(y),Math.abs(k))}function Qe(h,p,c){return h[0]=p[0]*c,h[1]=p[1]*c,h[2]=p[2]*c,h[3]=p[3]*c,h}function is(h,p,c,d){return h[0]=p[0]+c[0]*d,h[1]=p[1]+c[1]*d,h[2]=p[2]+c[2]*d,h[3]=p[3]+c[3]*d,h}var Ar=ge,H0=de;function Yu(){var h=new U(2);return U!=Float32Array&&(h[0]=0,h[1]=0),h}function K0(h){var p=new U(2);return p[0]=h[0],p[1]=h[1],p}function X0(h,p){var c=new U(2);return c[0]=h,c[1]=p,c}function Y0(h,p){return h[0]=p[0],h[1]=p[1],h}function Z0(h,p,c){return h[0]=p,h[1]=c,h}function J0(h,p,c){return h[0]=p[0]+c[0],h[1]=p[1]+c[1],h}function Zu(h,p,c){return h[0]=p[0]-c[0],h[1]=p[1]-c[1],h}function Ju(h,p,c){return h[0]=p[0]*c[0],h[1]=p[1]*c[1],h}function Qu(h,p,c){return h[0]=p[0]/c[0],h[1]=p[1]/c[1],h}function Q0(h,p){return h[0]=Math.ceil(p[0]),h[1]=Math.ceil(p[1]),h}function ey(h,p){return h[0]=Math.floor(p[0]),h[1]=Math.floor(p[1]),h}function ty(h,p,c){return h[0]=Math.min(p[0],c[0]),h[1]=Math.min(p[1],c[1]),h}function ny(h,p,c){return h[0]=Math.max(p[0],c[0]),h[1]=Math.max(p[1],c[1]),h}function ry(h,p){return h[0]=ee(p[0]),h[1]=ee(p[1]),h}function sy(h,p,c){return h[0]=p[0]*c,h[1]=p[1]*c,h}function ay(h,p,c,d){return h[0]=p[0]+c[0]*d,h[1]=p[1]+c[1]*d,h}function ec(h,p){var c=p[0]-h[0],d=p[1]-h[1];return Math.sqrt(c*c+d*d)}function tc(h,p){var c=p[0]-h[0],d=p[1]-h[1];return c*c+d*d}function nc(h){var p=h[0],c=h[1];return Math.sqrt(p*p+c*c)}function rc(h){var p=h[0],c=h[1];return p*p+c*c}function oy(h,p){return h[0]=-p[0],h[1]=-p[1],h}function iy(h,p){return h[0]=1/p[0],h[1]=1/p[1],h}function uy(h,p){var c=p[0],d=p[1],m=c*c+d*d;return m>0&&(m=1/Math.sqrt(m)),h[0]=p[0]*m,h[1]=p[1]*m,h}function cy(h,p){return h[0]*p[0]+h[1]*p[1]}function ly(h,p,c){var d=p[0]*c[1]-p[1]*c[0];return h[0]=h[1]=0,h[2]=d,h}function hy(h,p,c,d){var m=p[0],y=p[1];return h[0]=m+d*(c[0]-m),h[1]=y+d*(c[1]-y),h}function dy(h,p){p=p===void 0?1:p;var c=2*G()*Math.PI;return h[0]=Math.cos(c)*p,h[1]=Math.sin(c)*p,h}function fy(h,p,c){var d=p[0],m=p[1];return h[0]=c[0]*d+c[2]*m,h[1]=c[1]*d+c[3]*m,h}function py(h,p,c){var d=p[0],m=p[1];return h[0]=c[0]*d+c[2]*m+c[4],h[1]=c[1]*d+c[3]*m+c[5],h}function my(h,p,c){var d=p[0],m=p[1];return h[0]=c[0]*d+c[3]*m+c[6],h[1]=c[1]*d+c[4]*m+c[7],h}function gy(h,p,c){var d=p[0],m=p[1];return h[0]=c[0]*d+c[4]*m+c[12],h[1]=c[1]*d+c[5]*m+c[13],h}function yy(h,p,c,d){var m=p[0]-c[0],y=p[1]-c[1],v=Math.sin(d),_=Math.cos(d);return h[0]=m*_-y*v+c[0],h[1]=m*v+y*_+c[1],h}function by(h,p){var c=h[0],d=h[1],m=p[0],y=p[1];return Math.abs(Math.atan2(d*m-c*y,c*m+d*y))}function vy(h,p){var c=h[0],d=h[1],m=p[0],y=p[1];return Math.atan2(c*y-d*m,c*m+d*y)}function wy(h){return h[0]=0,h[1]=0,h}function xy(h){return"vec2("+h[0]+", "+h[1]+")"}function Ny(h,p){return h[0]===p[0]&&h[1]===p[1]}function _y(h,p){var c=h[0],d=h[1],m=p[0],y=p[1];return Math.abs(c-m)<=1e-6*Math.max(1,Math.abs(c),Math.abs(m))&&Math.abs(d-y)<=1e-6*Math.max(1,Math.abs(d),Math.abs(y))}var er,ky=nc,Sy=Zu,Ey=Ju,Ty=Qu,Ay=ec,$y=tc,Iy=rc,Cy=(er=Yu(),function(h,p,c,d,m,y){var v,_;for(p||(p=2),c||(c=0),_=d?Math.min(d*p+c,h.length):h.length,v=c;v<_;v+=p)er[0]=h[v],er[1]=h[v+1],m(er,er,y),h[v]=er[0],h[v+1]=er[1];return h});function sc(){var h=new U(3);return U!=Float32Array&&(h[0]=0,h[1]=0,h[2]=0),h}function Oy(h){var p=new U(3);return p[0]=h[0],p[1]=h[1],p[2]=h[2],p}function ac(h){var p=h[0],c=h[1],d=h[2];return Math.sqrt(p*p+c*c+d*d)}function jy(h,p,c){var d=new U(3);return d[0]=h,d[1]=p,d[2]=c,d}function Dy(h,p){return h[0]=p[0],h[1]=p[1],h[2]=p[2],h}function Ry(h,p,c,d){return h[0]=p,h[1]=c,h[2]=d,h}function Fy(h,p,c){return h[0]=p[0]+c[0],h[1]=p[1]+c[1],h[2]=p[2]+c[2],h}function oc(h,p,c){return h[0]=p[0]-c[0],h[1]=p[1]-c[1],h[2]=p[2]-c[2],h}function ic(h,p,c){return h[0]=p[0]*c[0],h[1]=p[1]*c[1],h[2]=p[2]*c[2],h}function uc(h,p,c){return h[0]=p[0]/c[0],h[1]=p[1]/c[1],h[2]=p[2]/c[2],h}function Py(h,p){return h[0]=Math.ceil(p[0]),h[1]=Math.ceil(p[1]),h[2]=Math.ceil(p[2]),h}function My(h,p){return h[0]=Math.floor(p[0]),h[1]=Math.floor(p[1]),h[2]=Math.floor(p[2]),h}function zy(h,p,c){return h[0]=Math.min(p[0],c[0]),h[1]=Math.min(p[1],c[1]),h[2]=Math.min(p[2],c[2]),h}function Ly(h,p,c){return h[0]=Math.max(p[0],c[0]),h[1]=Math.max(p[1],c[1]),h[2]=Math.max(p[2],c[2]),h}function By(h,p){return h[0]=ee(p[0]),h[1]=ee(p[1]),h[2]=ee(p[2]),h}function Uy(h,p,c){return h[0]=p[0]*c,h[1]=p[1]*c,h[2]=p[2]*c,h}function Vy(h,p,c,d){return h[0]=p[0]+c[0]*d,h[1]=p[1]+c[1]*d,h[2]=p[2]+c[2]*d,h}function cc(h,p){var c=p[0]-h[0],d=p[1]-h[1],m=p[2]-h[2];return Math.sqrt(c*c+d*d+m*m)}function lc(h,p){var c=p[0]-h[0],d=p[1]-h[1],m=p[2]-h[2];return c*c+d*d+m*m}function hc(h){var p=h[0],c=h[1],d=h[2];return p*p+c*c+d*d}function Wy(h,p){return h[0]=-p[0],h[1]=-p[1],h[2]=-p[2],h}function qy(h,p){return h[0]=1/p[0],h[1]=1/p[1],h[2]=1/p[2],h}function Gy(h,p){var c=p[0],d=p[1],m=p[2],y=c*c+d*d+m*m;return y>0&&(y=1/Math.sqrt(y)),h[0]=p[0]*y,h[1]=p[1]*y,h[2]=p[2]*y,h}function io(h,p){return h[0]*p[0]+h[1]*p[1]+h[2]*p[2]}function Hy(h,p,c){var d=p[0],m=p[1],y=p[2],v=c[0],_=c[1],S=c[2];return h[0]=m*S-y*_,h[1]=y*v-d*S,h[2]=d*_-m*v,h}function Ky(h,p,c,d){var m=p[0],y=p[1],v=p[2];return h[0]=m+d*(c[0]-m),h[1]=y+d*(c[1]-y),h[2]=v+d*(c[2]-v),h}function Xy(h,p,c,d){var m=Math.acos(Math.min(Math.max(io(p,c),-1),1)),y=Math.sin(m),v=Math.sin((1-d)*m)/y,_=Math.sin(d*m)/y;return h[0]=v*p[0]+_*c[0],h[1]=v*p[1]+_*c[1],h[2]=v*p[2]+_*c[2],h}function Yy(h,p,c,d,m,y){var v=y*y,_=v*(2*y-3)+1,S=v*(y-2)+y,k=v*(y-1),$=v*(3-2*y);return h[0]=p[0]*_+c[0]*S+d[0]*k+m[0]*$,h[1]=p[1]*_+c[1]*S+d[1]*k+m[1]*$,h[2]=p[2]*_+c[2]*S+d[2]*k+m[2]*$,h}function Zy(h,p,c,d,m,y){var v=1-y,_=v*v,S=y*y,k=_*v,$=3*y*_,j=3*S*v,z=S*y;return h[0]=p[0]*k+c[0]*$+d[0]*j+m[0]*z,h[1]=p[1]*k+c[1]*$+d[1]*j+m[1]*z,h[2]=p[2]*k+c[2]*$+d[2]*j+m[2]*z,h}function Jy(h,p){p=p===void 0?1:p;var c=2*G()*Math.PI,d=2*G()-1,m=Math.sqrt(1-d*d)*p;return h[0]=Math.cos(c)*m,h[1]=Math.sin(c)*m,h[2]=d*p,h}function Qy(h,p,c){var d=p[0],m=p[1],y=p[2],v=c[3]*d+c[7]*m+c[11]*y+c[15];return v=v||1,h[0]=(c[0]*d+c[4]*m+c[8]*y+c[12])/v,h[1]=(c[1]*d+c[5]*m+c[9]*y+c[13])/v,h[2]=(c[2]*d+c[6]*m+c[10]*y+c[14])/v,h}function eb(h,p,c){var d=p[0],m=p[1],y=p[2];return h[0]=d*c[0]+m*c[3]+y*c[6],h[1]=d*c[1]+m*c[4]+y*c[7],h[2]=d*c[2]+m*c[5]+y*c[8],h}function tb(h,p,c){var d=c[0],m=c[1],y=c[2],v=c[3],_=p[0],S=p[1],k=p[2],$=m*k-y*S,j=y*_-d*k,z=d*S-m*_;return $+=$,j+=j,z+=z,h[0]=_+v*$+m*z-y*j,h[1]=S+v*j+y*$-d*z,h[2]=k+v*z+d*j-m*$,h}function nb(h,p,c,d){var m=[],y=[];return m[0]=p[0]-c[0],m[1]=p[1]-c[1],m[2]=p[2]-c[2],y[0]=m[0],y[1]=m[1]*Math.cos(d)-m[2]*Math.sin(d),y[2]=m[1]*Math.sin(d)+m[2]*Math.cos(d),h[0]=y[0]+c[0],h[1]=y[1]+c[1],h[2]=y[2]+c[2],h}function rb(h,p,c,d){var m=[],y=[];return m[0]=p[0]-c[0],m[1]=p[1]-c[1],m[2]=p[2]-c[2],y[0]=m[2]*Math.sin(d)+m[0]*Math.cos(d),y[1]=m[1],y[2]=m[2]*Math.cos(d)-m[0]*Math.sin(d),h[0]=y[0]+c[0],h[1]=y[1]+c[1],h[2]=y[2]+c[2],h}function sb(h,p,c,d){var m=[],y=[];return m[0]=p[0]-c[0],m[1]=p[1]-c[1],m[2]=p[2]-c[2],y[0]=m[0]*Math.cos(d)-m[1]*Math.sin(d),y[1]=m[0]*Math.sin(d)+m[1]*Math.cos(d),y[2]=m[2],h[0]=y[0]+c[0],h[1]=y[1]+c[1],h[2]=y[2]+c[2],h}function ab(h,p){var c=h[0],d=h[1],m=h[2],y=p[0],v=p[1],_=p[2],S=Math.sqrt((c*c+d*d+m*m)*(y*y+v*v+_*_)),k=S&&io(h,p)/S;return Math.acos(Math.min(Math.max(k,-1),1))}function ob(h){return h[0]=0,h[1]=0,h[2]=0,h}function ib(h){return"vec3("+h[0]+", "+h[1]+", "+h[2]+")"}function ub(h,p){return h[0]===p[0]&&h[1]===p[1]&&h[2]===p[2]}function cb(h,p){var c=h[0],d=h[1],m=h[2],y=p[0],v=p[1],_=p[2];return Math.abs(c-y)<=1e-6*Math.max(1,Math.abs(c),Math.abs(y))&&Math.abs(d-v)<=1e-6*Math.max(1,Math.abs(d),Math.abs(v))&&Math.abs(m-_)<=1e-6*Math.max(1,Math.abs(m),Math.abs(_))}var lb=oc,hb=ic,db=uc,fb=cc,pb=lc,mb=ac,gb=hc,yb=function(){var h=sc();return function(p,c,d,m,y,v){var _,S;for(c||(c=3),d||(d=0),S=m?Math.min(m*c+d,p.length):p.length,_=d;_<S;_+=c)h[0]=p[_],h[1]=p[_+1],h[2]=p[_+2],y(h,h,v),p[_]=h[0],p[_+1]=h[1],p[_+2]=h[2];return p}}(),$r=function(h,p){h.fill(p)},bb=function(h){for(var p=0,c=0;c<h.length;c++)h[c]>h[p]&&(p=c);return p},uo=function(h){for(var p=h.length,c=0;p--;)c+=h[p];return c},vb=function(h,p){var c=[],d={rad:0,vec:o.clone([0,0])},m={};function y(_){m[_.id]=_,c.push(_)}function v(){var _,S=0;for(_=0;_<c.length;_++)S+=c[_].rad;d.rad=S/c.length,d.vec=o.clone([Math.cos(d.rad),Math.sin(d.rad)])}return y(h),v(),{add:function(_){m[_.id]||(y(_),v())},fits:function(_){return Math.abs(o.dot(_.point.vec,d.vec))>p},getPoints:function(){return c},getCenter:function(){return d}}},wb=function(h,p,c){return{rad:h[c],point:h,id:p}};function co(h,p){return{x:h,y:p,toVec2:function(){return o.clone([this.x,this.y])},toVec3:function(){return i.clone([this.x,this.y,1])},round:function(){return this.x=this.x>0?Math.floor(this.x+.5):Math.floor(this.x-.5),this.y=this.y>0?Math.floor(this.y+.5):Math.floor(this.y-.5),this}}}function xb(h,p){p||(p=8);for(var c=h.data,d=c.length,m=8-p,y=new Int32Array(1<<p);d--;)y[c[d]>>m]++;return y}function Nb(h,p){var c=function(d){var m,y=arguments.length>1&&arguments[1]!==void 0?arguments[1]:8,v=8-y;function _(j,z){for(var B=0,X=j;X<=z;X++)B+=m[X];return B}function S(j,z){for(var B=0,X=j;X<=z;X++)B+=X*m[X];return B}function k(){var j,z,B,X,L=[0],K=(1<<y)-1;m=xb(d,y);for(var J=1;J<K;J++)(B=(j=_(0,J))*(z=_(J+1,K)))===0&&(B=1),X=S(0,J)*z-S(J+1,K)*j,L[J]=X*X/B;return bb(L)}var $=k();return $<<v}(h);return function(d,m,y){y||(y=d);for(var v=d.data,_=v.length,S=y.data;_--;)S[_]=v[_]<m?1:0}(h,c,p),c}function _b(h,p,c){var d=h.length/4|0;if(c&&c.singleChannel===!0)for(var m=0;m<d;m++){var y=h[4*m+3];p[m]=y===0?255:h[4*m+0]}else for(var v=0;v<d;v++){var _=h[4*v+3];p[v]=_===0?255:.299*h[4*v+0]+.587*h[4*v+1]+.114*h[4*v+2]}}function kb(h){var p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:[0,0,0],c=h[0],d=h[1],m=h[2],y=m*d,v=y*(1-Math.abs(c/60%2-1)),_=m-y,S=0,k=0,$=0;return c<60?(S=y,k=v):c<120?(S=v,k=y):c<180?(k=y,$=v):c<240?(k=v,$=y):c<300?(S=v,$=y):c<360&&(S=y,$=v),p[0]=255*(S+_)|0,p[1]=255*(k+_)|0,p[2]=255*($+_)|0,p}function ea(h){if(!Number.isFinite(h)||h<1)return[];for(var p=[],c=[],d=Math.sqrt(h),m=1;m<=d;m++)h%m==0&&(c.push(m),m!==h/m&&p.unshift(Math.floor(h/m)));return c.concat(p)}function dc(h,p){var c,d=ea(p.x),m=ea(p.y),y=Math.max(p.x,p.y),v=function(B,X){for(var L=0,K=0,J=[];L<B.length&&K<X.length;)B[L]===X[K]?(J.push(B[L]),L++,K++):B[L]>X[K]?K++:L++;return J}(d,m),_=[8,10,15,20,32,60,80],S={"x-small":5,small:4,medium:3,large:2,"x-large":1},k=S[h]||S.medium,$=_[k],j=Math.floor(y/$);function z(B){for(var X=0,L=B[Math.floor(B.length/2)];X<B.length-1&&B[X]<j;)X++;return X>0&&(L=Math.abs(B[X]-j)>Math.abs(B[X-1]-j)?B[X-1]:B[X]),j/L<_[k+1]/_[k]&&j/L>_[k-1]/_[k]?{x:L,y:L}:null}return(c=z(v))||(c=z(ea(y)))||(c=z(ea(j*$))),c||(c={x:Math.max(1,p.x),y:Math.max(1,p.y)}),c}var fc={top:function(h,p){return h.unit==="%"?Math.floor(p.height*(h.value/100)):null},right:function(h,p){return h.unit==="%"?Math.floor(p.width-p.width*(h.value/100)):null},bottom:function(h,p){return h.unit==="%"?Math.floor(p.height-p.height*(h.value/100)):null},left:function(h,p){return h.unit==="%"?Math.floor(p.width*(h.value/100)):null}};function Sb(h,p,c){var d={width:h,height:p},m=Object.keys(c).reduce(function(y,v){if(!fc[v])return y;var _=function(k){return{value:parseFloat(k),unit:(k.indexOf("%"),k.length,"%")}}(c[v]),S=fc[v](_,d);return y[v]=S,y},{});return{sx:m.left,sy:m.top,sw:m.right-m.left,sh:m.bottom-m.top}}function lo(h){if(h<0)throw new Error("expected positive number, received ".concat(h))}var zt=function(){return M()(function h(p,c){var d=arguments.length>2&&arguments[2]!==void 0?arguments[2]:Uint8Array,m=arguments.length>3?arguments[3]:void 0;T()(this,h),C()(this,"data",void 0),C()(this,"size",void 0),C()(this,"indexMapping",void 0),c?this.data=c:(this.data=new d(p.x*p.y),m&&$r(this.data,0)),this.size=p},[{key:"inImageWithBorder",value:function(h){var p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:0;return lo(p),h.x>=0&&h.y>=0&&h.x<this.size.x+2*p&&h.y<this.size.y+2*p}},{key:"subImageAsCopy",value:function(h,p){lo(p.x),lo(p.y);for(var c=h.size,d=c.x,m=c.y,y=0;y<d;y++)for(var v=0;v<m;v++)h.data[v*d+y]=this.data[(p.y+v)*this.size.x+p.x+y];return h}},{key:"get",value:function(h,p){return this.data[p*this.size.x+h]}},{key:"getSafe",value:function(h,p){if(!this.indexMapping){this.indexMapping={x:[],y:[]};for(var c=0;c<this.size.x;c++)this.indexMapping.x[c]=c,this.indexMapping.x[c+this.size.x]=c;for(var d=0;d<this.size.y;d++)this.indexMapping.y[d]=d,this.indexMapping.y[d+this.size.y]=d}return this.data[this.indexMapping.y[p+this.size.y]*this.size.x+this.indexMapping.x[h+this.size.x]]}},{key:"set",value:function(h,p,c){return this.data[p*this.size.x+h]=c,delete this.indexMapping,this}},{key:"zeroBorder",value:function(){for(var h=this.size,p=h.x,c=h.y,d=0;d<p;d++)this.data[d]=this.data[(c-1)*p+d]=0;for(var m=1;m<c-1;m++)this.data[m*p]=this.data[m*p+(p-1)]=0;return delete this.indexMapping,this}},{key:"moments",value:function(h){var p,c,d,m,y,v,_,S,k,$,j=this.data,z=this.size.y,B=this.size.x,X=[],L=[],K=Math.PI,J=K/4;if(h<=0)return L;for(y=0;y<h;y++)X[y]={m00:0,m01:0,m10:0,m11:0,m02:0,m20:0,theta:0,rad:0};for(c=0;c<z;c++)for(m=c*c,p=0;p<B;p++)(d=j[c*B+p])>0&&((v=X[d-1]).m00+=1,v.m01+=c,v.m10+=p,v.m11+=p*c,v.m02+=m,v.m20+=p*p);for(y=0;y<h;y++)v=X[y],isNaN(v.m00)||v.m00===0||(S=v.m10/v.m00,k=v.m01/v.m00,_=v.m11/v.m00-S*k,$=(v.m02/v.m00-k*k-(v.m20/v.m00-S*S))/(2*_),$=.5*Math.atan($)+(_>=0?J:-J)+K,v.theta=(180*$/K+90)%180-90,v.theta<0&&(v.theta+=180),v.rad=$>K?$-K:$,v.vec=o.clone([Math.cos($),Math.sin($)]),L.push(v));return L}},{key:"getAsRGBA",value:function(){for(var h=arguments.length>0&&arguments[0]!==void 0?arguments[0]:1,p=new Uint8ClampedArray(4*this.size.x*this.size.y),c=0;c<this.size.y;c++)for(var d=0;d<this.size.x;d++){var m=c*this.size.x+d,y=this.get(d,c)*h;p[4*m+0]=y,p[4*m+1]=y,p[4*m+2]=y,p[4*m+3]=255}return p}},{key:"show",value:function(h){var p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:1;console.warn("* imagewrapper show getcontext 2d");var c=h.getContext("2d");if(!c)throw new Error("Unable to get canvas context");var d=c.getImageData(0,0,h.width,h.height),m=this.getAsRGBA(p);h.width=this.size.x,h.height=this.size.y;var y=new ImageData(m,d.width,d.height);c.putImageData(y,0,0)}},{key:"overlay",value:function(h,p,c){var d=p<0||p>360?360:p,m=[0,1,1],y=[0,0,0],v=[255,255,255],_=[0,0,0];console.warn("* imagewrapper overlay getcontext 2d");var S=h.getContext("2d");if(!S)throw new Error("Unable to get canvas context");for(var k=S.getImageData(c.x,c.y,this.size.x,this.size.y),$=k.data,j=this.data.length;j--;){m[0]=this.data[j]*d;var z=4*j,B=m[0]<=0?v:m[0]>=360?_:kb(m,y),X=E()(B,3);$[z]=X[0],$[z+1]=X[1],$[z+2]=X[2],$[z+3]=255}S.putImageData(k,c.x,c.y)}}])}(),Eb=r(7),un=r.n(Eb),Tb=r(6),et=r.n(Tb),ho={drawRect:function(h,p,c,d){c.strokeStyle=d.color,c.fillStyle=d.color,c.lineWidth=d.lineWidth||1,c.beginPath(),c.strokeRect(h.x,h.y,p.x,p.y)},drawPath:function(h,p,c,d){c.strokeStyle=d.color,c.fillStyle=d.color,c.lineWidth=d.lineWidth,c.beginPath(),c.moveTo(h[0][p.x],h[0][p.y]);for(var m=1;m<h.length;m++)c.lineTo(h[m][p.x],h[m][p.y]);c.closePath(),c.stroke()},drawImage:function(h,p,c){var d=c.getImageData(0,0,p.x,p.y),m=d.data,y=m.length,v=h.length;if(y/v!=4)return!1;for(;v--;){var _=h[v];m[--y]=255,m[--y]=_,m[--y]=_,m[--y]=_}return c.putImageData(d,0,0),!0}},Ab=r(4),st=r.n(Ab),$b=r(1),xe=r.n($b),Ib=r(5),ut=r.n(Ib),pc=function(h){return h[h.Forward=1]="Forward",h[h.Reverse=-1]="Reverse",h}({}),mc=function(){return M()(function h(p,c){T()(this,h),C()(this,"_row",[]),C()(this,"config",{}),C()(this,"supplements",[]),C()(this,"SINGLE_CODE_ERROR",0),C()(this,"FORMAT","unknown"),C()(this,"CONFIG_KEYS",{}),this._row=[],this.config=p||{},c&&(this.supplements=c)},[{key:"_nextUnset",value:function(h){for(var p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:0,c=p;c<h.length;c++)if(!h[c])return c;return h.length}},{key:"_matchPattern",value:function(h,p){for(var c=arguments.length>2&&arguments[2]!==void 0?arguments[2]:this.SINGLE_CODE_ERROR||1,d=0,m=0,y=0,v=0,_=0,S=0,k=0,$=0;$<h.length;$++)y+=h[$],v+=p[$];if(y<v)return Number.MAX_VALUE;c*=_=y/v;for(var j=0;j<h.length;j++){if(S=h[j],k=p[j]*_,(m=Math.abs(S-k)/k)>c)return Number.MAX_VALUE;d+=m}return d/v}},{key:"_nextSet",value:function(h){for(var p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:0,c=p;c<h.length;c++)if(h[c])return c;return h.length}},{key:"_correctBars",value:function(h,p,c){for(var d=c.length,m=0;d--;)(m=h[c[d]]*(1-(1-p)/2))>1&&(h[c[d]]=m)}},{key:"decodePattern",value:function(h){this._row=h;var p=this.decode();return p===null?(this._row.reverse(),(p=this.decode())&&(p.direction=pc.Reverse,p.start=this._row.length-p.start,p.end=this._row.length-p.end)):p.direction=pc.Forward,p&&(p.format=this.FORMAT),p}},{key:"_matchRange",value:function(h,p,c){var d;for(d=h=h<0?0:h;d<p;d++)if(this._row[d]!==c)return!1;return!0}},{key:"_fillCounters",value:function(){var h=arguments.length>0&&arguments[0]!==void 0?arguments[0]:this._nextUnset(this._row),p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:this._row.length,c=!(arguments.length>2&&arguments[2]!==void 0)||arguments[2],d=[],m=0;d[m]=0;for(var y=h;y<p;y++)this._row[y]^(c?1:0)?d[m]++:(d[++m]=1,c=!c);return d}},{key:"_toCounters",value:function(h,p){var c=p.length,d=this._row.length,m=!this._row[h],y=0;$r(p,0);for(var v=h;v<d;v++)if(this._row[v]^(m?1:0))p[y]++;else{if(++y===c)break;p[y]=1,m=!m}return p}},{key:"decodeImage",value:function(h){return null}}],[{key:"Exception",get:function(){return{StartNotFoundException:"Start-Info was not found!",CodeNotFoundException:"Code could not be found!",PatternNotFoundException:"Pattern could not be found!"}}}])}();C()(mc,"adjacentLineValidationMatches",0);var cn=mc;function Cb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var gc=[3,1,3,1,1,1],Ob=[3,1,1,1,3],yc=[[1,1,3,3,1],[3,1,1,1,3],[1,3,1,1,3],[3,3,1,1,1],[1,1,3,1,3],[3,1,3,1,1],[1,3,3,1,1],[1,1,1,3,3],[3,1,1,3,1],[1,3,1,3,1]],jb=gc.reduce(function(h,p){return h+p},0),bc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Cb(this,p,[].concat(m)),C()(c,"barSpaceRatio",[1,1]),C()(c,"FORMAT","2of5"),C()(c,"SINGLE_CODE_ERROR",.78),C()(c,"AVG_CODE_ERROR",.3),c}return ut()(p,h),M()(p,[{key:"_findPattern",value:function(c,d){var m=arguments.length>2&&arguments[2]!==void 0&&arguments[2],y=arguments.length>3&&arguments[3]!==void 0&&arguments[3],v=[],_=0,S={error:Number.MAX_VALUE,code:-1,start:0,end:0},k=0,$=0,j=this.AVG_CODE_ERROR;d||(d=this._nextSet(this._row));for(var z=0;z<c.length;z++)v[z]=0;for(var B=d;B<this._row.length;B++)if(this._row[B]^(m?1:0))v[_]++;else{if(_===v.length-1){k=0;for(var X=0;X<v.length;X++)k+=v[X];if(($=this._matchPattern(v,c))<j)return S.error=$,S.start=B-k,S.end=B,S;if(!y)return null;for(var L=0;L<v.length-2;L++)v[L]=v[L+2];v[v.length-2]=0,v[v.length-1]=0,_--}else _++;v[_]=1,m=!m}return null}},{key:"_findStart",value:function(){for(var c=null,d=this._nextSet(this._row),m=1,y=0;!c;){if(!(c=this._findPattern(gc,d,!1,!0)))return null;if(m=Math.floor((c.end-c.start)/jb),(y=c.start-5*m)>=0&&this._matchRange(y,c.start,0))return c;d=c.end,c=null}return c}},{key:"_verifyTrailingWhitespace",value:function(c){var d=c.end+(c.end-c.start)/2;return d<this._row.length&&this._matchRange(c.end,d,0)?c:null}},{key:"_findEnd",value:function(){this._row.reverse();var c=this._nextSet(this._row),d=this._findPattern(Ob,c,!1,!0);if(this._row.reverse(),d===null)return null;var m=d.start;return d.start=this._row.length-d.end,d.end=this._row.length-m,d!==null?this._verifyTrailingWhitespace(d):null}},{key:"_verifyCounterLength",value:function(c){return c.length%10==0}},{key:"_decodeCode",value:function(c){for(var d=this.AVG_CODE_ERROR,m={error:Number.MAX_VALUE,code:-1,start:0,end:0},y=0;y<yc.length;y++){var v=this._matchPattern(c,yc[y]);v<m.error&&(m.code=y,m.error=v)}return m.error<d?m:null}},{key:"_decodePayload",value:function(c,d,m){for(var y=0,v=c.length,_=[0,0,0,0,0],S=null;y<v;){for(var k=0;k<5;k++)_[k]=c[y]*this.barSpaceRatio[0],y+=2;if(!(S=this._decodeCode(_)))return null;d.push("".concat(S.code)),m.push(S)}return S}},{key:"decode",value:function(c,d){var m=this._findStart();if(!m)return null;var y=this._findEnd();if(!y)return null;var v=this._fillCounters(m.end,y.start,!1);if(!this._verifyCounterLength(v))return null;var _=[];_.push(m);var S=[];return this._decodePayload(v,S,_)?S.length<5?null:(_.push(y),{code:S.join(""),start:m.start,end:y.end,startInfo:m,decodedCodes:_,format:this.FORMAT}):null}}])}(cn);function Db(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var fo=[48,49,50,51,52,53,54,55,56,57,45,36,58,47,46,43,65,66,67,68],po=[3,6,9,96,18,66,33,36,48,72,12,24,69,81,84,21,26,41,11,14],vc=[26,41,11,14],wc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Db(this,p,[].concat(m)),C()(c,"_counters",[]),C()(c,"FORMAT","codabar"),c}return ut()(p,h),M()(p,[{key:"_computeAlternatingThreshold",value:function(c,d){for(var m=Number.MAX_VALUE,y=0,v=0,_=c;_<d;_+=2)(v=this._counters[_])>y&&(y=v),v<m&&(m=v);return(m+y)/2|0}},{key:"_toPattern",value:function(c){var d=c+7;if(d>this._counters.length)return-1;for(var m=this._computeAlternatingThreshold(c,d),y=this._computeAlternatingThreshold(c+1,d),v=64,_=0,S=0,k=0;k<7;k++)_=1&k?y:m,this._counters[c+k]>_&&(S|=v),v>>=1;return S}},{key:"_isStartEnd",value:function(c){for(var d=0;d<vc.length;d++)if(vc[d]===c)return!0;return!1}},{key:"_sumCounters",value:function(c,d){for(var m=0,y=c;y<d;y++)m+=this._counters[y];return m}},{key:"_findStart",value:function(){for(var c=this._nextUnset(this._row),d=1;d<this._counters.length;d++){var m=this._toPattern(d);if(m!==-1&&this._isStartEnd(m))return{start:c+=this._sumCounters(0,d),end:c+this._sumCounters(d,d+8),startCounter:d,endCounter:d+8}}return null}},{key:"_patternToChar",value:function(c){for(var d=0;d<po.length;d++)if(po[d]===c)return String.fromCharCode(fo[d]);return null}},{key:"_calculatePatternLength",value:function(c){for(var d=0,m=c;m<c+7;m++)d+=this._counters[m];return d}},{key:"_verifyWhitespace",value:function(c,d){return(c-1<=0||this._counters[c-1]>=this._calculatePatternLength(c)/2)&&(d+8>=this._counters.length||this._counters[d+7]>=this._calculatePatternLength(d)/2)}},{key:"_charToPattern",value:function(c){for(var d=c.charCodeAt(0),m=0;m<fo.length;m++)if(fo[m]===d)return po[m];return 0}},{key:"_thresholdResultPattern",value:function(c,d){for(var m,y={space:{narrow:{size:0,counts:0,min:0,max:Number.MAX_VALUE},wide:{size:0,counts:0,min:0,max:Number.MAX_VALUE}},bar:{narrow:{size:0,counts:0,min:0,max:Number.MAX_VALUE},wide:{size:0,counts:0,min:0,max:Number.MAX_VALUE}}},v=d,_=0;_<c.length;_++){m=this._charToPattern(c[_]);for(var S=6;S>=0;S--){var k=(1&S)==2?y.bar:y.space,$=(1&m)==1?k.wide:k.narrow;$.size+=this._counters[v+S],$.counts++,m>>=1}v+=8}return["space","bar"].forEach(function(j){var z=y[j];z.wide.min=Math.floor((z.narrow.size/z.narrow.counts+z.wide.size/z.wide.counts)/2),z.narrow.max=Math.ceil(z.wide.min),z.wide.max=Math.ceil((2*z.wide.size+1.5)/z.wide.counts)}),y}},{key:"_validateResult",value:function(c,d){for(var m,y=this._thresholdResultPattern(c,d),v=d,_=0;_<c.length;_++){m=this._charToPattern(c[_]);for(var S=6;S>=0;S--){var k=1&S?y.space:y.bar,$=(1&m)==1?k.wide:k.narrow,j=this._counters[v+S];if(j<$.min||j>$.max)return!1;m>>=1}v+=8}return!0}},{key:"decode",value:function(c,d){if(this._counters=this._fillCounters(),!(d=this._findStart()))return null;var m,y=d.startCounter,v=[];do{if((m=this._toPattern(y))<0)return null;var _=this._patternToChar(m);if(_===null)return null;if(v.push(_),y+=8,v.length>1&&this._isStartEnd(m))break}while(y<this._counters.length);if(v.length-2<4||!this._isStartEnd(m)||!this._verifyWhitespace(d.startCounter,y-8)||!this._validateResult(v,d.startCounter))return null;y=y>this._counters.length?this._counters.length:y;var S=d.start+this._sumCounters(d.startCounter,y-8);return{code:v.join(""),start:d.start,end:S,startInfo:d,decodedCodes:v,format:this.FORMAT}}}])}(cn);function Rb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var xc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Rb(this,p,[].concat(m)),C()(c,"CODE_SHIFT",98),C()(c,"CODE_C",99),C()(c,"CODE_B",100),C()(c,"CODE_A",101),C()(c,"FNC1",102),C()(c,"START_CODE_A",103),C()(c,"START_CODE_B",104),C()(c,"START_CODE_C",105),C()(c,"STOP_CODE",106),C()(c,"FNC1_CHAR",String.fromCharCode(29)),C()(c,"CODE_PATTERN",[[2,1,2,2,2,2],[2,2,2,1,2,2],[2,2,2,2,2,1],[1,2,1,2,2,3],[1,2,1,3,2,2],[1,3,1,2,2,2],[1,2,2,2,1,3],[1,2,2,3,1,2],[1,3,2,2,1,2],[2,2,1,2,1,3],[2,2,1,3,1,2],[2,3,1,2,1,2],[1,1,2,2,3,2],[1,2,2,1,3,2],[1,2,2,2,3,1],[1,1,3,2,2,2],[1,2,3,1,2,2],[1,2,3,2,2,1],[2,2,3,2,1,1],[2,2,1,1,3,2],[2,2,1,2,3,1],[2,1,3,2,1,2],[2,2,3,1,1,2],[3,1,2,1,3,1],[3,1,1,2,2,2],[3,2,1,1,2,2],[3,2,1,2,2,1],[3,1,2,2,1,2],[3,2,2,1,1,2],[3,2,2,2,1,1],[2,1,2,1,2,3],[2,1,2,3,2,1],[2,3,2,1,2,1],[1,1,1,3,2,3],[1,3,1,1,2,3],[1,3,1,3,2,1],[1,1,2,3,1,3],[1,3,2,1,1,3],[1,3,2,3,1,1],[2,1,1,3,1,3],[2,3,1,1,1,3],[2,3,1,3,1,1],[1,1,2,1,3,3],[1,1,2,3,3,1],[1,3,2,1,3,1],[1,1,3,1,2,3],[1,1,3,3,2,1],[1,3,3,1,2,1],[3,1,3,1,2,1],[2,1,1,3,3,1],[2,3,1,1,3,1],[2,1,3,1,1,3],[2,1,3,3,1,1],[2,1,3,1,3,1],[3,1,1,1,2,3],[3,1,1,3,2,1],[3,3,1,1,2,1],[3,1,2,1,1,3],[3,1,2,3,1,1],[3,3,2,1,1,1],[3,1,4,1,1,1],[2,2,1,4,1,1],[4,3,1,1,1,1],[1,1,1,2,2,4],[1,1,1,4,2,2],[1,2,1,1,2,4],[1,2,1,4,2,1],[1,4,1,1,2,2],[1,4,1,2,2,1],[1,1,2,2,1,4],[1,1,2,4,1,2],[1,2,2,1,1,4],[1,2,2,4,1,1],[1,4,2,1,1,2],[1,4,2,2,1,1],[2,4,1,2,1,1],[2,2,1,1,1,4],[4,1,3,1,1,1],[2,4,1,1,1,2],[1,3,4,1,1,1],[1,1,1,2,4,2],[1,2,1,1,4,2],[1,2,1,2,4,1],[1,1,4,2,1,2],[1,2,4,1,1,2],[1,2,4,2,1,1],[4,1,1,2,1,2],[4,2,1,1,1,2],[4,2,1,2,1,1],[2,1,2,1,4,1],[2,1,4,1,2,1],[4,1,2,1,2,1],[1,1,1,1,4,3],[1,1,1,3,4,1],[1,3,1,1,4,1],[1,1,4,1,1,3],[1,1,4,3,1,1],[4,1,1,1,1,3],[4,1,1,3,1,1],[1,1,3,1,4,1],[1,1,4,1,3,1],[3,1,1,1,4,1],[4,1,1,1,3,1],[2,1,1,4,1,2],[2,1,1,2,1,4],[2,1,1,2,3,2],[2,3,3,1,1,1,2]]),C()(c,"SINGLE_CODE_ERROR",.64),C()(c,"AVG_CODE_ERROR",.3),C()(c,"FORMAT","code_128"),C()(c,"MODULE_INDICES",{bar:[0,2,4],space:[1,3,5]}),c}return ut()(p,h),M()(p,[{key:"_decodeCode",value:function(c,d){for(var m={error:Number.MAX_VALUE,code:-1,start:c,end:c,correction:{bar:1,space:1}},y=[0,0,0,0,0,0],v=c,_=!this._row[v],S=0,k=v;k<this._row.length;k++)if(this._row[k]^(_?1:0))y[S]++;else{if(S===y.length-1){d&&this._correct(y,d);for(var $=0;$<this.CODE_PATTERN.length;$++){var j=this._matchPattern(y,this.CODE_PATTERN[$]);j<m.error&&(m.code=$,m.error=j)}return m.end=k,m.code===-1||m.error>this.AVG_CODE_ERROR?null:(this.CODE_PATTERN[m.code]&&(m.correction.bar=this.calculateCorrection(this.CODE_PATTERN[m.code],y,this.MODULE_INDICES.bar),m.correction.space=this.calculateCorrection(this.CODE_PATTERN[m.code],y,this.MODULE_INDICES.space)),m)}y[++S]=1,_=!_}return null}},{key:"_correct",value:function(c,d){this._correctBars(c,d.bar,this.MODULE_INDICES.bar),this._correctBars(c,d.space,this.MODULE_INDICES.space)}},{key:"_findStart",value:function(){for(var c=[0,0,0,0,0,0],d=this._nextSet(this._row),m={error:Number.MAX_VALUE,code:-1,start:0,end:0,correction:{bar:1,space:1}},y=!1,v=0,_=d;_<this._row.length;_++)if(this._row[_]^(y?1:0))c[v]++;else{if(v===c.length-1){for(var S=c.reduce(function(z,B){return z+B},0),k=this.START_CODE_A;k<=this.START_CODE_C;k++){var $=this._matchPattern(c,this.CODE_PATTERN[k]);$<m.error&&(m.code=k,m.error=$)}if(m.error<this.AVG_CODE_ERROR)return m.start=_-S,m.end=_,m.correction.bar=this.calculateCorrection(this.CODE_PATTERN[m.code],c,this.MODULE_INDICES.bar),m.correction.space=this.calculateCorrection(this.CODE_PATTERN[m.code],c,this.MODULE_INDICES.space),m;for(var j=0;j<4;j++)c[j]=c[j+2];c[4]=0,c[5]=0,v--}else v++;c[v]=1,y=!y}return null}},{key:"decode",value:function(c,d){var m=this,y=this._findStart();if(y===null)return null;var v={code:y.code,start:y.start,end:y.end,correction:{bar:y.correction.bar,space:y.correction.space}},_=[];_.push(v);for(var S=v.code,k=function(J){switch(J){case m.START_CODE_A:return m.CODE_A;case m.START_CODE_B:return m.CODE_B;case m.START_CODE_C:return m.CODE_C;default:return null}}(v.code),$=!1,j=!1,z=j,B=!0,X=0,L=[],K=[];!$;){if(z=j,j=!1,(v=this._decodeCode(v.end,v.correction))!==null)switch(v.code!==this.STOP_CODE&&(B=!0),v.code!==this.STOP_CODE&&(L.push(v.code),S+=++X*v.code),_.push(v),k){case this.CODE_A:if(v.code<64)K.push(String.fromCharCode(32+v.code));else if(v.code<96)K.push(String.fromCharCode(v.code-64));else switch(v.code!==this.STOP_CODE&&(B=!1),v.code){case this.CODE_SHIFT:j=!0,k=this.CODE_B;break;case this.CODE_B:k=this.CODE_B;break;case this.CODE_C:k=this.CODE_C;break;case this.FNC1:K.push(this.FNC1_CHAR);break;case this.STOP_CODE:$=!0}break;case this.CODE_B:if(v.code<96)K.push(String.fromCharCode(32+v.code));else switch(v.code!==this.STOP_CODE&&(B=!1),v.code){case this.CODE_SHIFT:j=!0,k=this.CODE_A;break;case this.CODE_A:k=this.CODE_A;break;case this.CODE_C:k=this.CODE_C;break;case this.FNC1:K.push(this.FNC1_CHAR);break;case this.STOP_CODE:$=!0}break;case this.CODE_C:if(v.code<100)K.push(v.code<10?"0"+v.code:v.code);else switch(v.code!==this.STOP_CODE&&(B=!1),v.code){case this.CODE_A:k=this.CODE_A;break;case this.CODE_B:k=this.CODE_B;break;case this.FNC1:K.push(this.FNC1_CHAR);break;case this.STOP_CODE:$=!0}}else $=!0;z&&(k=k===this.CODE_A?this.CODE_B:this.CODE_A)}return v===null?null:(v.end=this._nextUnset(this._row,v.end),this._verifyTrailingWhitespace(v)?(S-=X*L[L.length-1])%103!==L[L.length-1]?null:K.length?(B&&K.splice(K.length-1,1),{code:K.join(""),start:y.start,end:v.end,codeset:k,startInfo:y,decodedCodes:_,endInfo:v,format:this.FORMAT}):null:null)}},{key:"_verifyTrailingWhitespace",value:function(c){var d;return(d=c.end+(c.end-c.start)/2)<this._row.length&&this._matchRange(c.end,d,0)?c:null}},{key:"calculateCorrection",value:function(c,d,m){for(var y=m.length,v=0,_=0;y--;)_+=c[m[y]],v+=d[m[y]];return _/v}}])}(cn),Fb=r(13),ta=r.n(Fb),Pb=r(16),na=r.n(Pb);function Mb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var zb=new Uint16Array(na()("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. *$/+%").map(function(h){return h.charCodeAt(0)})),Nc=new Uint16Array([52,289,97,352,49,304,112,37,292,100,265,73,328,25,280,88,13,268,76,28,259,67,322,19,274,82,7,262,70,22,385,193,448,145,400,208,133,388,196,148,168,162,138,42]),ra=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Mb(this,p,[].concat(m)),C()(c,"FORMAT","code_39"),c}return ut()(p,h),M()(p,[{key:"_findStart",value:function(){for(var c=this._nextSet(this._row),d=c,m=new Uint16Array([0,0,0,0,0,0,0,0,0]),y=0,v=!1,_=c;_<this._row.length;_++)if(this._row[_]^(v?1:0))m[y]++;else{if(y===m.length-1){if(this._toPattern(m)===148){var S=Math.floor(Math.max(0,d-(_-d)/4));if(this._matchRange(S,d,0))return{start:d,end:_}}d+=m[0]+m[1];for(var k=0;k<7;k++)m[k]=m[k+2];m[7]=0,m[8]=0,y--}else y++;m[y]=1,v=!v}return null}},{key:"_toPattern",value:function(c){for(var d=c.length,m=0,y=d,v=0;y>3;){m=this._findNextWidth(c,m),y=0;for(var _=0,S=0;S<d;S++)c[S]>m&&(_|=1<<d-1-S,y++,v+=c[S]);if(y===3){for(var k=0;k<d&&y>0;k++)if(c[k]>m&&(y--,2*c[k]>=v))return-1;return _}}return-1}},{key:"_findNextWidth",value:function(c,d){for(var m=Number.MAX_VALUE,y=0;y<c.length;y++)c[y]<m&&c[y]>d&&(m=c[y]);return m}},{key:"_patternToChar",value:function(c){for(var d=0;d<Nc.length;d++)if(Nc[d]===c)return String.fromCharCode(zb[d]);return null}},{key:"_verifyTrailingWhitespace",value:function(c,d,m){var y=uo(m);return 3*(d-c-y)>=y}},{key:"decode",value:function(){var c=new Uint16Array([0,0,0,0,0,0,0,0,0]),d=[],m=this._findStart();if(!m)return null;var y,v,_=this._nextSet(this._row,m.end);do{c=this._toCounters(_,c);var S=this._toPattern(c);if(S<0||(y=this._patternToChar(S))===null)return null;d.push(y),v=_,_+=uo(c),_=this._nextSet(this._row,_)}while(y!=="*");return d.pop(),d.length&&this._verifyTrailingWhitespace(v,_,c)?{code:d.join(""),start:m.start,end:_,startInfo:m,decodedCodes:d,format:this.FORMAT}:null}}])}(cn);function Lb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Bb=/[AEIO]/g,_c=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Lb(this,p,[].concat(m)),C()(c,"FORMAT","code_32_reader"),c}return ut()(p,h),M()(p,[{key:"_decodeCode32",value:function(c){if(/[^0-9BCDFGHJKLMNPQRSTUVWXYZ]/.test(c))return null;for(var d=0,m=0;m<c.length;m++)d=32*d+"0123456789BCDFGHJKLMNPQRSTUVWXYZ".indexOf(c[m]);var y="".concat(d);return y.length<9&&(y=("000000000"+y).slice(-9)),"A"+y}},{key:"_checkChecksum",value:function(c){return!!c}},{key:"decode",value:function(){var c,d,m,y,v,_=(c=p,d="decode",m=this,y=3,v=ta()(xe()(1&y?c.prototype:c),d,m),2&y&&typeof v=="function"?function($){return v.apply(m,$)}:v)([]);if(!_)return null;var S=_.code;if(!S||(S=S.replace(Bb,""),!this._checkChecksum(S)))return null;var k=this._decodeCode32(S);return k?(_.code=k,_):null}}])}(ra);function Ub(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Vb=/[IOQ]/g,Wb=/[A-Z0-9]{17}/,kc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Ub(this,p,[].concat(m)),C()(c,"FORMAT","code_39_vin"),c}return ut()(p,h),M()(p,[{key:"_checkChecksum",value:function(c){return!!c}},{key:"decode",value:function(){var c,d,m,y,v,_=(c=p,d="decode",m=this,y=3,v=ta()(xe()(1&y?c.prototype:c),d,m),2&y&&typeof v=="function"?function(k){return v.apply(m,k)}:v)([]);if(!_)return null;var S=_.code;return S&&(S=S.replace(Vb,"")).match(Wb)&&this._checkChecksum(S)?(_.code=S,_):null}}])}(ra);function qb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var mo=new Uint16Array(na()("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%abcd*").map(function(h){return h.charCodeAt(0)})),Sc=new Uint16Array([276,328,324,322,296,292,290,336,274,266,424,420,418,404,402,394,360,356,354,308,282,344,332,326,300,278,436,434,428,422,406,410,364,358,310,314,302,468,466,458,366,374,430,294,474,470,306,350]),Ec=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=qb(this,p,[].concat(m)),C()(c,"FORMAT","code_93"),c}return ut()(p,h),M()(p,[{key:"_patternToChar",value:function(c){for(var d=0;d<Sc.length;d++)if(Sc[d]===c)return String.fromCharCode(mo[d]);return null}},{key:"_toPattern",value:function(c){for(var d=c.length,m=c.reduce(function(k,$){return k+$},0),y=0,v=0;v<d;v++){var _=Math.round(9*c[v]/m);if(_<1||_>4)return-1;if(1&v)y<<=_;else for(var S=0;S<_;S++)y=y<<1|1}return y}},{key:"_findStart",value:function(){for(var c=this._nextSet(this._row),d=c,m=new Uint16Array([0,0,0,0,0,0]),y=0,v=!1,_=c;_<this._row.length;_++)if(this._row[_]^(v?1:0))m[y]++;else{if(y===m.length-1){if(this._toPattern(m)===350){var S=Math.floor(Math.max(0,d-(_-d)/4));if(this._matchRange(S,d,0))return{start:d,end:_}}d+=m[0]+m[1];for(var k=0;k<4;k++)m[k]=m[k+2];m[4]=0,m[5]=0,y--}else y++;m[y]=1,v=!v}return null}},{key:"_verifyEnd",value:function(c,d){return!(c===d||!this._row[d])}},{key:"_decodeExtended",value:function(c){for(var d=c.length,m=[],y=0;y<d;y++){var v=c[y];if(v>="a"&&v<="d"){if(y>d-2)return null;var _=c[++y],S=_.charCodeAt(0),k=void 0;switch(v){case"a":if(!(_>="A"&&_<="Z"))return null;k=String.fromCharCode(S-64);break;case"b":if(_>="A"&&_<="E")k=String.fromCharCode(S-38);else if(_>="F"&&_<="J")k=String.fromCharCode(S-11);else if(_>="K"&&_<="O")k=String.fromCharCode(S+16);else if(_>="P"&&_<="S")k=String.fromCharCode(S+43);else{if(!(_>="T"&&_<="Z"))return null;k=String.fromCharCode(127)}break;case"c":if(_>="A"&&_<="O")k=String.fromCharCode(S-32);else{if(_!=="Z")return null;k=":"}break;case"d":if(!(_>="A"&&_<="Z"))return null;k=String.fromCharCode(S+32);break;default:return console.warn("* code_93_reader _decodeExtended hit default case, this may be an error",k),null}m.push(k)}else m.push(v)}return m}},{key:"_matchCheckChar",value:function(c,d,m){var y=c.slice(0,d),v=y.length,_=y.reduce(function(S,k,$){return S+((-1*$+(v-1))%m+1)*mo.indexOf(k.charCodeAt(0))},0);return mo[_%47]===c[d].charCodeAt(0)}},{key:"_verifyChecksums",value:function(c){return this._matchCheckChar(c,c.length-2,20)&&this._matchCheckChar(c,c.length-1,15)}},{key:"decode",value:function(c,d){if(!(d=this._findStart()))return null;var m,y,v=new Uint16Array([0,0,0,0,0,0]),_=[],S=this._nextSet(this._row,d.end);do{v=this._toCounters(S,v);var k=this._toPattern(v);if(k<0||(y=this._patternToChar(k))===null)return null;_.push(y),m=S,S+=uo(v),S=this._nextSet(this._row,S)}while(y!=="*");return _.pop(),_.length&&this._verifyEnd(m,S)&&this._verifyChecksums(_)?(_=_.slice(0,_.length-2),(_=this._decodeExtended(_))===null?null:{code:_.join(""),start:d.start,end:S,startInfo:d,decodedCodes:_,format:this.FORMAT}):null}}])}(cn);function Tc(h,p){var c=Object.keys(h);if(Object.getOwnPropertySymbols){var d=Object.getOwnPropertySymbols(h);p&&(d=d.filter(function(m){return Object.getOwnPropertyDescriptor(h,m).enumerable})),c.push.apply(c,d)}return c}function go(h){for(var p=1;p<arguments.length;p++){var c=arguments[p]!=null?arguments[p]:{};p%2?Tc(Object(c),!0).forEach(function(d){C()(h,d,c[d])}):Object.getOwnPropertyDescriptors?Object.defineProperties(h,Object.getOwnPropertyDescriptors(c)):Tc(Object(c)).forEach(function(d){Object.defineProperty(h,d,Object.getOwnPropertyDescriptor(c,d))})}return h}function Gb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Hb=[1,1,1],Ac=[1,1,1,1,1],Kb=[1,1,2],$c=[[3,2,1,1],[2,2,2,1],[2,1,2,2],[1,4,1,1],[1,1,3,2],[1,2,3,1],[1,1,1,4],[1,3,1,2],[1,2,1,3],[3,1,1,2],[1,1,2,3],[1,2,2,2],[2,2,1,2],[1,1,4,1],[2,3,1,1],[1,3,2,1],[4,1,1,1],[2,1,3,1],[3,1,2,1],[2,1,1,3]],Ic=[0,11,13,14,19,25,28,21,22,26],Sn=function(h){function p(c,d){var m;return T()(this,p),m=Gb(this,p,[b()({supplements:[]},c),d]),C()(m,"FORMAT","ean_13"),C()(m,"SINGLE_CODE_ERROR",.7),C()(m,"STOP_PATTERN",[1,1,1]),m}return ut()(p,h),M()(p,[{key:"_findPattern",value:function(c,d,m,y){var v=new Array(c.length).fill(0),_={error:Number.MAX_VALUE,start:0,end:0},S=0;d||(d=this._nextSet(this._row));for(var k=!1,$=d;$<this._row.length;$++)if(this._row[$]^(m?1:0))v[S]+=1;else{if(S===v.length-1){var j=this._matchPattern(v,c);if(j<.48&&_.error&&j<_.error)return k=!0,_.error=j,_.start=$-v.reduce(function(B,X){return B+X},0),_.end=$,_;if(y){for(var z=0;z<v.length-2;z++)v[z]=v[z+2];v[v.length-2]=0,v[v.length-1]=0,S--}}else S++;v[S]=1,m=!m}return k?_:null}},{key:"_decodeCode",value:function(c,d){var m=[0,0,0,0],y=c,v={error:Number.MAX_VALUE,code:-1,start:c,end:c},_=!this._row[y],S=0;d||(d=$c.length);for(var k=y;k<this._row.length;k++)if(this._row[k]^(_?1:0))m[S]++;else{if(S===m.length-1){for(var $=0;$<d;$++){var j=this._matchPattern(m,$c[$]);v.end=k,j<v.error&&(v.code=$,v.error=j)}return v.error>.48?null:v}m[++S]=1,_=!_}return null}},{key:"_findStart",value:function(){for(var c=this._nextSet(this._row),d=null;!d;){if(!(d=this._findPattern(Hb,c,!1,!0)))return null;var m=d.start-(d.end-d.start);if(m>=0&&this._matchRange(m,d.start,0))return d;c=d.end,d=null}return null}},{key:"_calculateFirstDigit",value:function(c){for(var d=0;d<Ic.length;d++)if(c===Ic[d])return d;return null}},{key:"_decodePayload",value:function(c,d,m){for(var y=go({},c),v=0,_=0;_<6;_++){if(!(y=this._decodeCode(y.end)))return null;y.code>=10?(y.code-=10,v|=1<<5-_):v|=0<<5-_,d.push(y.code),m.push(y)}var S=this._calculateFirstDigit(v);if(S===null)return null;d.unshift(S);var k=this._findPattern(Ac,y.end,!0,!1);if(k===null||!k.end)return null;m.push(k);for(var $=0;$<6;$++){if(!(k=this._decodeCode(k.end,10)))return null;m.push(k),d.push(k.code)}return k}},{key:"_verifyTrailingWhitespace",value:function(c){var d=c.end+(c.end-c.start);return d<this._row.length&&this._matchRange(c.end,d,0)?c:null}},{key:"_findEnd",value:function(c,d){var m=this._findPattern(this.STOP_PATTERN,c,d,!1);return m!==null?this._verifyTrailingWhitespace(m):null}},{key:"_checksum",value:function(c){for(var d=0,m=c.length-2;m>=0;m-=2)d+=c[m];d*=3;for(var y=c.length-1;y>=0;y-=2)d+=c[y];return d%10==0}},{key:"_decodeExtensions",value:function(c){var d=this._nextSet(this._row,c),m=this._findPattern(Kb,d,!1,!1);if(m===null)return null;for(var y=0;y<this.supplements.length;y++)try{var v=this.supplements[y].decode(this._row,m.end);if(v!==null)return{code:v.code,start:d,startInfo:m,end:v.end,decodedCodes:v.decodedCodes,format:this.supplements[y].FORMAT}}catch(_){console.error("* decodeExtensions error in ",this.supplements[y],": ",_)}return null}},{key:"decode",value:function(c,d){var m=new Array,y=new Array,v={},_=this._findStart();if(!_)return null;var S={start:_.start,end:_.end};if(y.push(S),!(S=this._decodePayload(S,m,y))||!(S=this._findEnd(S.end,!1))||(y.push(S),!this._checksum(m)))return null;if(this.supplements.length>0){var k=this._decodeExtensions(S.end);if(!k||!k.decodedCodes)return null;var $=k.decodedCodes[k.decodedCodes.length-1],j={start:$.start+(($.end-$.start)/2|0),end:$.end};if(!this._verifyTrailingWhitespace(j))return null;v={supplement:k,code:m.join("")+k.code}}return go(go({code:m.join(""),start:_.start,end:S.end,startInfo:_,decodedCodes:y},v),{},{format:this.FORMAT})}}])}(cn);function Xb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Cc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Xb(this,p,[].concat(m)),C()(c,"FORMAT","ean_2"),c}return ut()(p,h),M()(p,[{key:"decode",value:function(c,d){c&&(this._row=c);var m=0,y=d,v=this._row.length,_=[],S=[],k=null;if(y===void 0)return null;for(var $=0;$<2&&y<v;$++){if(!(k=this._decodeCode(y)))return null;S.push(k),_.push(k.code%10),k.code>=10&&(m|=1<<1-$),$!==1&&(y=this._nextSet(this._row,k.end),y=this._nextUnset(this._row,y))}if(_.length!==2||parseInt(_.join(""))%4!==m)return null;var j=this._findStart();return{code:_.join(""),decodedCodes:S,end:k.end,format:this.FORMAT,startInfo:j,start:j.start}}}])}(Sn);function Yb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Zb=[24,20,18,17,12,6,3,10,9,5],Oc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Yb(this,p,[].concat(m)),C()(c,"FORMAT","ean_5"),c}return ut()(p,h),M()(p,[{key:"decode",value:function(c,d){if(d===void 0)return null;c&&(this._row=c);for(var m=0,y=d,v=this._row.length,_=null,S=[],k=[],$=0;$<5&&y<v;$++){if(!(_=this._decodeCode(y)))return null;k.push(_),S.push(_.code%10),_.code>=10&&(m|=1<<4-$),$!==4&&(y=this._nextSet(this._row,_.end),y=this._nextUnset(this._row,y))}if(S.length!==5||function(z){for(var B=z.length,X=0,L=B-2;L>=0;L-=2)X+=z[L];X*=3;for(var K=B-1;K>=0;K-=2)X+=z[K];return(X*=3)%10}(S)!==function(z){for(var B=0;B<10;B++)if(z===Zb[B])return B;return null}(m))return null;var j=this._findStart();return{code:S.join(""),decodedCodes:k,end:_.end,format:this.FORMAT,startInfo:j,start:j.start}}}])}(Sn);function Jb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var jc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=Jb(this,p,[].concat(m)),C()(c,"FORMAT","ean_8"),c}return ut()(p,h),M()(p,[{key:"_decodePayload",value:function(c,d,m){for(var y=c,v=0;v<4;v++){if(!(y=this._decodeCode(y.end,10)))return null;d.push(y.code),m.push(y)}if((y=this._findPattern(Ac,y.end,!0,!1))===null)return null;m.push(y);for(var _=0;_<4;_++){if(!(y=this._decodeCode(y.end,10)))return null;m.push(y),d.push(y.code)}return y}}])}(Sn);function Qb(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Dc=function(h){function p(c){var d;return T()(this,p),d=Qb(this,p,[b()({normalizeBarSpaceWidth:!1},c)]),C()(d,"barSpaceRatio",[1,1]),C()(d,"SINGLE_CODE_ERROR",.78),C()(d,"AVG_CODE_ERROR",.38),C()(d,"START_PATTERN",[1,1,1,1]),C()(d,"STOP_PATTERN",[1,1,3]),C()(d,"CODE_PATTERN",[[1,1,3,3,1],[3,1,1,1,3],[1,3,1,1,3],[3,3,1,1,1],[1,1,3,1,3],[3,1,3,1,1],[1,3,3,1,1],[1,1,1,3,3],[3,1,1,3,1],[1,3,1,3,1]]),C()(d,"MAX_CORRECTION_FACTOR",5),C()(d,"FORMAT","i2of5"),c.normalizeBarSpaceWidth&&(d.SINGLE_CODE_ERROR=.38,d.AVG_CODE_ERROR=.09),d.config=c,st()(d,d)}return ut()(p,h),M()(p,[{key:"_matchPattern",value:function(c,d){if(this.config.normalizeBarSpaceWidth){for(var m=[0,0],y=[0,0],v=[0,0],_=this.MAX_CORRECTION_FACTOR,S=1/_,k=0;k<c.length;k++)m[k%2]+=c[k],y[k%2]+=d[k];v[0]=y[0]/m[0],v[1]=y[1]/m[1],v[0]=Math.max(Math.min(v[0],_),S),v[1]=Math.max(Math.min(v[1],_),S),this.barSpaceRatio=v;for(var $=0;$<c.length;$++)c[$]*=this.barSpaceRatio[$%2]}return(j=p,z="_matchPattern",B=this,X=3,L=ta()(xe()(1&X?j.prototype:j),z,B),2&X&&typeof L=="function"?function(K){return L.apply(B,K)}:L)([c,d]);var j,z,B,X,L}},{key:"_findPattern",value:function(c,d){var m=arguments.length>2&&arguments[2]!==void 0&&arguments[2],y=arguments.length>3&&arguments[3]!==void 0&&arguments[3],v=new Array(c.length).fill(0),_=0,S={error:Number.MAX_VALUE,start:0,end:0},k=this.AVG_CODE_ERROR;m=m||!1,y=y||!1,d||(d=this._nextSet(this._row));for(var $=d;$<this._row.length;$++)if(this._row[$]^(m?1:0))v[_]++;else{if(_===v.length-1){var j=v.reduce(function(X,L){return X+L},0),z=this._matchPattern(v,c);if(z<k)return S.error=z,S.start=$-j,S.end=$,S;if(!y)return null;for(var B=0;B<v.length-2;B++)v[B]=v[B+2];v[v.length-2]=0,v[v.length-1]=0,_--}else _++;v[_]=1,m=!m}return null}},{key:"_findStart",value:function(){for(var c=0,d=this._nextSet(this._row),m=null,y=1;!m;){if(!(m=this._findPattern(this.START_PATTERN,d,!1,!0)))return null;if(y=Math.floor((m.end-m.start)/4),(c=m.start-10*y)>=0&&this._matchRange(c,m.start,0))return m;d=m.end,m=null}return null}},{key:"_verifyTrailingWhitespace",value:function(c){var d=c.end+(c.end-c.start)/2;return d<this._row.length&&this._matchRange(c.end,d,0)?c:null}},{key:"_findEnd",value:function(){this._row.reverse();var c=this._findPattern(this.STOP_PATTERN);if(this._row.reverse(),c===null)return null;var d=c.start;return c.start=this._row.length-c.end,c.end=this._row.length-d,c!==null?this._verifyTrailingWhitespace(c):null}},{key:"_decodePair",value:function(c){for(var d=[],m=0;m<c.length;m++){var y=this._decodeCode(c[m]);if(!y)return null;d.push(y)}return d}},{key:"_decodeCode",value:function(c){for(var d=this.AVG_CODE_ERROR,m={error:Number.MAX_VALUE,code:-1,start:0,end:0},y=0;y<this.CODE_PATTERN.length;y++){var v=this._matchPattern(c,this.CODE_PATTERN[y]);v<m.error&&(m.code=y,m.error=v)}return m.error<d?m:null}},{key:"_decodePayload",value:function(c,d,m){for(var y=0,v=c.length,_=[[0,0,0,0,0],[0,0,0,0,0]],S=null;y<v;){for(var k=0;k<5;k++)_[0][k]=c[y]*this.barSpaceRatio[0],_[1][k]=c[y+1]*this.barSpaceRatio[1],y+=2;if(!(S=this._decodePair(_)))return null;for(var $=0;$<S.length;$++)d.push(S[$].code+""),m.push(S[$])}return S}},{key:"_verifyCounterLength",value:function(c){return c.length%10==0}},{key:"decode",value:function(c,d){var m=new Array,y=new Array,v=this._findStart();if(!v)return null;y.push(v);var _=this._findEnd();if(!_)return null;var S=this._fillCounters(v.end,_.start,!1);return this._verifyCounterLength(S)&&this._decodePayload(S,m,y)?m.length%2!=0||m.length<6?null:(y.push(_),{code:m.join(""),start:v.start,end:_.end,startInfo:v,decodedCodes:y,format:this.FORMAT}):null}}])}(cn);function us(h,p){var c=typeof Symbol<"u"&&h[Symbol.iterator]||h["@@iterator"];if(!c){if(Array.isArray(h)||(c=function(S,k){if(S){if(typeof S=="string")return Rc(S,k);var $={}.toString.call(S).slice(8,-1);return $==="Object"&&S.constructor&&($=S.constructor.name),$==="Map"||$==="Set"?Array.from(S):$==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test($)?Rc(S,k):void 0}}(h))||p&&h&&typeof h.length=="number"){c&&(h=c);var d=0,m=function(){};return{s:m,n:function(){return d>=h.length?{done:!0}:{done:!1,value:h[d++]}},e:function(S){throw S},f:m}}throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}var y,v=!0,_=!1;return{s:function(){c=c.call(h)},n:function(){var S=c.next();return v=S.done,S},e:function(S){_=!0,y=S},f:function(){try{v||c.return==null||c.return()}finally{if(_)throw y}}}}function Rc(h,p){(p==null||p>h.length)&&(p=h.length);for(var c=0,d=Array(p);c<p;c++)d[c]=h[c];return d}function e1(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Fc=[2,2.5,3],Pc=function(h){function p(){var c,d=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};return T()(this,p),c=e1(this,p,[d]),C()(c,"FORMAT","pharmacode"),C()(c,"SINGLE_CODE_ERROR",.7),C()(c,"AVG_CODE_ERROR",.48),c}return ut()(p,h),M()(p,[{key:"_findStart",value:function(){for(var c=0;c<this._row.length;){var d=this._nextSet(this._row,c);if(d>=this._row.length)return null;for(var m=d;m<this._row.length&&this._row[m];)m++;var y=m-d;if(y<5)c=m+1;else{var v=d-Math.max(2*y,20);if(v<0)c=m+1;else if(this._matchRange(v,d,0)){var _=Math.max(10*y,50),S=this._nextSet(this._row,m);if(S>=this._row.length)c=m+1;else{if(!(S-m>_))return{start:d,end:m};c=m+1}}else c=m+1}}return null}},{key:"_smoothBarWidths",value:function(c){if(c.length<=2)return c;for(var d=c.slice(),m=1;m<d.length-1;m++){var y=d[m-1],v=d[m],_=[y,v,d[m+1]].sort(function(k,$){return k-$})[1],S=Math.abs(v-_);S>0&&S<=3&&(d[m]=_)}return d}},{key:"_extractBarsAndSpaces",value:function(c){for(var d=[],m=[],y=c,v=0,_=!1;y<this._row.length&&this._row[y];)v++,y++;if(v===0)return null;for(d.push(v),v=0;y<this._row.length&&!this._row[y];)v++,y++;if(v===0||y>=this._row.length)return null;m.push(v);for(var S=6*(d[0]<m[0]?d[0]:.8*m[0]),k=2.5*m[0];y<this._row.length&&d.length<16;){for(v=0;y<this._row.length&&this._row[y];)v++,y++;if(v===0)break;d.push(v),v=0;for(var $=y;y<this._row.length&&!this._row[y];)v++,y++;if(v===0)break;if(v>=S){_=!0,y=$;break}if(d.length>=2&&v>=k){_=!0,y=$;break}if(y>=this._row.length){_=!0,y=$;break}m.push(v),m.length>=2&&(k=2*(m.reduce(function(j,z){return j+z},0)/m.length))}return _?d.length<2||d.length>16||m.length!==d.length-1?null:this._validateSpaces(m)&&this._validateBarSizeCount(d)?{bars:this._smoothBarWidths(d),spaces:m,end:y}:null:null}},{key:"_validateBarSizeCount",value:function(c){if(c.length===0)return!1;var d,m=[],y=us(c);try{for(y.s();!(d=y.n()).done;){var v,_=d.value,S=!1,k=us(m);try{for(k.s();!(v=k.n()).done;){var $=v.value,j=$.reduce(function(z,B){return z+B},0)/$.length;if(Math.abs(_-j)<=.35*j){$.push(_),S=!0;break}}}catch(z){k.e(z)}finally{k.f()}S||m.push([_])}}catch(z){y.e(z)}finally{y.f()}return!(m.length>2)}},{key:"_validateSpaces",value:function(c){if(c.length===0)return!0;var d=c.reduce(function(y,v){return y+v},0)/c.length;if(d===0)return!1;var m=c.reduce(function(y,v){return y+Math.pow(v-d,2)},0)/c.length;return Math.sqrt(m)/d<=.35}},{key:"_validateBarRatios",value:function(c,d){var m=c.reduce(function(Ee,at){return Ee+at},0)/c.length,y=c.reduce(function(Ee,at){return Ee+Math.abs(at-m)},0)/c.length;if((m===0?0:y/m)<=.1){var v=d.length>0?d.reduce(function(Ee,at){return Ee+at},0)/d.length:0;return v>0&&v/m<.7?{narrowWidth:m/2.5,wideRatio:2.5}:{narrowWidth:m,wideRatio:2}}var _=Array.from(new Set(c.slice().sort(function(Ee,at){return Ee-at})));if(_.length<2)return{narrowWidth:c.reduce(function(Ee,at){return Ee+at},0)/c.length,wideRatio:2};for(var S=[],k=0;k<_.length-1;k++){var $,j=(_[k]+_[k+1])/2,z=[],B=[],X=us(c);try{for(X.s();!($=X.n()).done;){var L=$.value;L<j?z.push(L):B.push(L)}}catch(Ee){X.e(Ee)}finally{X.f()}if(z.length!==0&&B.length!==0){for(var K=z.reduce(function(Ee,at){return Ee+at},0)/z.length,J=B.reduce(function(Ee,at){return Ee+at},0)/B.length,Q=J/K,le=Fc[0],ue=Math.abs(Q-le),fe=0,we=Fc;fe<we.length;fe++){var ye=we[fe],Ne=Math.abs(Q-ye);Ne<ue&&(ue=Ne,le=ye)}S.push({threshold:j,narrowBars:z,wideBars:B,avgN:K,avgW:J,ratio:Q,ratioDiff:ue,matchedRatio:le})}}S.sort(function(Ee,at){return Ee.ratioDiff-at.ratioDiff});for(var Ot=0,Lt=S;Ot<Lt.length;Ot++){var Ye=Lt[Ot],fs=.05*Ye.matchedRatio;if(!(Math.abs(Ye.ratio-Ye.matchedRatio)>fs)){var hn,An=.15*Ye.avgN,$n=.15*Ye.avgW,dn=!0,Me=us(Ye.narrowBars);try{for(Me.s();!(hn=Me.n()).done;){var Bt=hn.value;if(Math.abs(Bt-Ye.avgN)>An){dn=!1;break}}}catch(Ee){Me.e(Ee)}finally{Me.f()}if(dn){var ps,In=us(Ye.wideBars);try{for(In.s();!(ps=In.n()).done;){var Jt=ps.value;if(Math.abs(Jt-Ye.avgW)>$n){dn=!1;break}}}catch(Ee){In.e(Ee)}finally{In.f()}if(dn)return{narrowWidth:Ye.avgN,wideRatio:Ye.matchedRatio}}}}return null}},{key:"_validatePeriodicity",value:function(c,d){if(c.length>0){var m=c.reduce(function($,j){return $+j},0)/c.length,y=c.reduce(function($,j){return $+Math.pow(j-m,2)},0)/c.length,v=Math.sqrt(y);if((m!==0?v/m:0)>.65)return!1}if(d.length>0){var _=d.reduce(function($,j){return $+j},0)/d.length,S=d.reduce(function($,j){return $+Math.pow(j-_,2)},0)/d.length,k=Math.sqrt(S);if((_!==0?k/_:0)>.55)return!1}return!0}},{key:"_validateQuietZones",value:function(c,d,m){var y=1*d;if(c.start>=2&&c.start<y)return!1;var v=this._row.length-m;return v<6||!(v<y)}},{key:"_decodeBars",value:function(c,d){for(var m=1.6*(d??Math.min.apply(Math,na()(c))),y=0,v=c.slice().reverse(),_=0;_<v.length;_++)y+=v[_]>m?Math.pow(2,_+1):Math.pow(2,_);for(var S="",k=v.length-1;k>=0;k--)S+=v[k]>m?"W":"N";return{value:y,pattern:S}}},{key:"_verifyTrailingWhitespace",value:function(c,d){var m=Math.min(c+2*d,this._row.length);return this._matchRange(c,m,0)}},{key:"_validatePatternConsistency",value:function(c,d){for(var m=c.start,y=0,v=0,_=0,S=[-2,-1,1,2];_<S.length;_++){var k=m+S[_];if(!(k<0||k>=this._row.length)){v++;var $=this._extractBarsAndSpaces(k);if($&&$.bars.length===d.length){for(var j=!0,z=0;z<d.length;z++)if(Math.abs($.bars[z]-d[z])/Math.max(d[z],1)>.25){j=!1;break}j&&y++}}}return v>0&&y>=.5*v}},{key:"decode",value:function(c,d){var m=this._findStart();if(!m||m.start>.5*this._row.length)return null;var y=this._extractBarsAndSpaces(m.start);if(!y)return null;var v=y.bars,_=y.spaces,S=y.end;if(v.reduce(function(X,L){return X+L},0)+_.reduce(function(X,L){return X+L},0)<20||this._row.length-S<0||!this._validateSpaces(_)||!this._validatePeriodicity(v,_)||!this._validatePatternConsistency(m,v))return null;var k=this._validateBarRatios(v,_);if(!k||!this._validateQuietZones(m,k.narrowWidth,S))return null;var $=this._decodeBars(v,k.narrowWidth);if(!$)return null;var j=$.value;if(j<3||j>131070)return null;var z=v.reduce(function(X,L){return X+L},0)/v.length;this._verifyTrailingWhitespace(S,z);var B=v.map(function(X,L){return{code:X>1.6*Math.min.apply(Math,na()(v))?1:0,start:0,end:0,error:0}});return{code:j.toString(),start:m.start,end:S,startInfo:m,decodedCodes:B,pattern:$.pattern,format:this.FORMAT}}}])}(cn);C()(Pc,"adjacentLineValidationMatches",1);var yo=Pc;function Mc(h,p){var c=Object.keys(h);if(Object.getOwnPropertySymbols){var d=Object.getOwnPropertySymbols(h);p&&(d=d.filter(function(m){return Object.getOwnPropertyDescriptor(h,m).enumerable})),c.push.apply(c,d)}return c}function t1(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}function zc(h,p,c,d){var m=ta()(xe()(1&d?h.prototype:h),p,c);return 2&d&&typeof m=="function"?function(y){return m.apply(c,y)}:m}var Lc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=t1(this,p,[].concat(m)),C()(c,"CODE_FREQUENCY",[[56,52,50,49,44,38,35,42,41,37],[7,11,13,14,19,25,28,21,22,26]]),C()(c,"STOP_PATTERN",[1/6*7,1/6*7,1/6*7,1/6*7,1/6*7,1/6*7]),C()(c,"FORMAT","upc_e"),c}return ut()(p,h),M()(p,[{key:"_decodePayload",value:function(c,d,m){for(var y=function(S){for(var k=1;k<arguments.length;k++){var $=arguments[k]!=null?arguments[k]:{};k%2?Mc(Object($),!0).forEach(function(j){C()(S,j,$[j])}):Object.getOwnPropertyDescriptors?Object.defineProperties(S,Object.getOwnPropertyDescriptors($)):Mc(Object($)).forEach(function(j){Object.defineProperty(S,j,Object.getOwnPropertyDescriptor($,j))})}return S}({},c),v=0,_=0;_<6;_++){if(!(y=this._decodeCode(y.end)))return null;y.code>=10&&(y.code=y.code-10,v|=1<<5-_),d.push(y.code),m.push(y)}return this._determineParity(v,d)?y:null}},{key:"_determineParity",value:function(c,d){for(var m=0;m<this.CODE_FREQUENCY.length;m++)for(var y=0;y<this.CODE_FREQUENCY[m].length;y++)if(c===this.CODE_FREQUENCY[m][y])return d.unshift(m),d.push(y),!0;return!1}},{key:"_convertToUPCA",value:function(c){var d=[c[0]],m=c[c.length-2];return(d=m<=2?d.concat(c.slice(1,3)).concat([m,0,0,0,0]).concat(c.slice(3,6)):m===3?d.concat(c.slice(1,4)).concat([0,0,0,0,0]).concat(c.slice(4,6)):m===4?d.concat(c.slice(1,5)).concat([0,0,0,0,0,c[5]]):d.concat(c.slice(1,6)).concat([0,0,0,0,m])).push(c[c.length-1]),d}},{key:"_checksum",value:function(c){return zc(p,"_checksum",this,3)([this._convertToUPCA(c)])}},{key:"_findEnd",value:function(c,d){return zc(p,"_findEnd",this,3)([c,!0])}},{key:"_verifyTrailingWhitespace",value:function(c){var d=c.end+(c.end-c.start)/2;return d<this._row.length&&this._matchRange(c.end,d,0)?c:null}}])}(Sn);function n1(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var Bc=function(h){function p(){var c;T()(this,p);for(var d=arguments.length,m=new Array(d),y=0;y<d;y++)m[y]=arguments[y];return c=n1(this,p,[].concat(m)),C()(c,"FORMAT","upc_a"),c}return ut()(p,h),M()(p,[{key:"decode",value:function(c,d){var m=Sn.prototype.decode.call(this);return m&&m.code&&m.code.length===13&&m.code.charAt(0)==="0"?(m.code=m.code.substring(1),m):null}}])}(Sn),sa={},aa={UP:1,DOWN:-1};sa.getBarcodeLine=function(h,p,c){var d,m,y,v,_,S=0|p.x,k=0|p.y,$=0|c.x,j=0|c.y,z=Math.abs(j-k)>Math.abs($-S),B=[],X=h.data,L=h.size.x,K=255,J=0;function Q(we,ye){_=X[ye*L+we],K=_<K?_:K,J=_>J?_:J,B.push(_)}z&&(y=S,S=k,k=y,y=$,$=j,j=y),S>$&&(y=S,S=$,$=y,y=k,k=j,j=y);var le=$-S,ue=Math.abs(j-k);d=le/2|0,m=k;var fe=k<j?1:-1;for(v=S;v<$;v++)z?Q(m,v):Q(v,m),(d-=ue)<0&&(m+=fe,d+=le);return{line:B,min:K,max:J}},sa.toBinaryLine=function(h){var p,c,d,m,y,v,_=h.min,S=h.max,k=h.line,$=_+(S-_)/2,j=[],z=(S-_)/12,B=-z;for(d=k[0]>$?aa.UP:aa.DOWN,j.push({pos:0,val:k[0]}),y=0;y<k.length-2;y++)d!==(m=(p=k[y+1]-k[y])+(c=k[y+2]-k[y+1])<B&&k[y+1]<1.5*$?aa.DOWN:p+c>z&&k[y+1]>.5*$?aa.UP:d)&&(j.push({pos:y,val:k[y]}),d=m);for(j.push({pos:k.length,val:k[k.length-1]}),v=j[0].pos;v<j[1].pos;v++)k[v]=k[v]>$?0:1;for(y=1;y<j.length-1;y++)for(z=j[y+1].val>j[y].val?j[y].val+(j[y+1].val-j[y].val)/3*2|0:j[y+1].val+(j[y].val-j[y+1].val)/3|0,v=j[y].pos;v<j[y+1].pos;v++)k[v]=k[v]>z?0:1;return{line:k,threshold:z}},sa.debug={printFrequency:function(h,p){var c,d=p.getContext("2d");for(p.width=h.length,p.height=256,d.beginPath(),d.strokeStyle="blue",c=0;c<h.length;c++)d.moveTo(c,255),d.lineTo(c,255-h[c]);d.stroke(),d.closePath()},printPattern:function(h,p){var c,d=p.getContext("2d");for(p.width=h.length,d.fillColor="black",c=0;c<h.length;c++)h[c]===1&&d.fillRect(c,0,1,100)}};var oa=sa;function r1(h,p){var c=typeof Symbol<"u"&&h[Symbol.iterator]||h["@@iterator"];if(!c){if(Array.isArray(h)||(c=function(S,k){if(S){if(typeof S=="string")return Uc(S,k);var $={}.toString.call(S).slice(8,-1);return $==="Object"&&S.constructor&&($=S.constructor.name),$==="Map"||$==="Set"?Array.from(S):$==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test($)?Uc(S,k):void 0}}(h))||p&&h&&typeof h.length=="number"){c&&(h=c);var d=0,m=function(){};return{s:m,n:function(){return d>=h.length?{done:!0}:{done:!1,value:h[d++]}},e:function(S){throw S},f:m}}throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}var y,v=!0,_=!1;return{s:function(){c=c.call(h)},n:function(){var S=c.next();return v=S.done,S},e:function(S){_=!0,y=S},f:function(){try{v||c.return==null||c.return()}finally{if(_)throw y}}}}function Uc(h,p){(p==null||p>h.length)&&(p=h.length);for(var c=0,d=Array(p);c<p;c++)d[c]=h[c];return d}var cs={code_128_reader:xc,ean_reader:Sn,ean_5_reader:Oc,ean_2_reader:Cc,ean_8_reader:jc,code_39_reader:ra,code_39_vin_reader:kc,codabar_reader:wc,upc_reader:Bc,upc_e_reader:Lc,i2of5_reader:Dc,"2of5_reader":bc,code_93_reader:Ec,code_32_reader:_c,pharmacode_reader:yo},bo={registerReader:function(h,p){cs[h]=p},create:function(h,p){var c=[];function d(){h.readers.forEach(function(S){var k,$={},j=[];f()(S)==="object"?(k=S.format,$=S.config):typeof S=="string"&&(k=S),$.supplements&&(j=$.supplements.map(function(B){return new cs[B]}));try{var z=new cs[k]($,j);c.push(z)}catch(B){throw console.error("* Error constructing reader ",k,B),B}})}function m(S){var k,$=null,j=oa.getBarcodeLine(p,S[0],S[1]);oa.toBinaryLine(j);var z=-1;for(k=0;k<c.length&&$===null;k++)typeof c[k].setImageWrapper=="function"&&c[k].setImageWrapper(p),($=c[k].decodePattern(j.line))!==null&&(z=k);return $===null||z>=0&&c[z]instanceof yo&&!function(B,X,L,K){var J=Math.round(B[1].y),Q=X.start,le=L.constructor,ue=le&&le.adjacentLineValidationMatches||0;if(ue<=0)return!0;for(var fe=0,we=!1,ye=0,Ne=[1,2,3];ye<Ne.length;ye++){var Ot=Ne[ye];if(we)break;for(var Lt=0,Ye=[-1,1];Lt<Ye.length;Lt++){var fs=Ye[Lt];if(we)break;var hn=J+Ot*fs;if(!(hn<0||hn>=K.size.y)){var An={x:B[0].x,y:hn},$n={x:B[1].x,y:hn};try{var dn=oa.getBarcodeLine(K,An,$n);oa.toBinaryLine(dn),L._row=dn.line;var Me=L._findStart();if(Me!==null&&Me.start===Q&&++fe>=ue){we=!0;break}}catch{}}}}return fe>=ue}(S,$,c[z],p)?null:{codeResult:$,barcodeLine:j}}function y(S){return v.apply(this,arguments)}function v(){return(v=un()(et.a.mark(function S(k){var $,j,z,B,X;return et.a.wrap(function(L){for(;;)switch(L.prev=L.next){case 0:$=null,j=r1(c),L.prev=1,j.s();case 2:if((z=j.n()).done){L.next=5;break}if(!(B=z.value).decodeImage){L.next=4;break}return L.next=3,B.decodeImage(k);case 3:if(!($=L.sent)){L.next=4;break}return L.abrupt("continue",5);case 4:L.next=2;break;case 5:L.next=7;break;case 6:L.prev=6,X=L.catch(1),j.e(X);case 7:return L.prev=7,j.f(),L.finish(7);case 8:return L.abrupt("return",$);case 9:case"end":return L.stop()}},S,null,[[1,6,7,8]])}))).apply(this,arguments)}function _(S){var k,$,j=function(B){return Math.sqrt(Math.pow(Math.abs(B[1].y-B[0].y),2)+Math.pow(Math.abs(B[1].x-B[0].x),2))}(k=function(B){return[{x:(B[1][0]-B[0][0])/2+B[0][0],y:(B[1][1]-B[0][1])/2+B[0][1]},{x:(B[3][0]-B[2][0])/2+B[2][0],y:(B[3][1]-B[2][1])/2+B[2][1]}]}(S)),z=Math.atan2(k[1].y-k[0].y,k[1].x-k[0].x);return(k=function(B,X,L){function K(J){var Q=J*Math.sin(X),le=J*Math.cos(X);B[0].y-=Q,B[0].x-=le,B[1].y+=Q,B[1].x+=le}for(K(L);L>1&&(!p.inImageWithBorder(B[0])||!p.inImageWithBorder(B[1]));)K(-(L-=Math.ceil(L/2)));return B}(k,z,Math.floor(.1*j)))===null?null:(($=m(k))===null&&($=function(B,X,L){var K,J,Q,le=Math.sqrt(Math.pow(B[1][0]-B[0][0],2)+Math.pow(B[1][1]-B[0][1],2)),ue=null,fe=Math.sin(L),we=Math.cos(L);for(K=1;K<16&&ue===null;K++)Q={y:(J=le/16*K*(K%2==0?-1:1))*fe,x:J*we},X[0].y+=Q.x,X[0].x-=Q.y,X[1].y+=Q.x,X[1].x-=Q.y,ue=m(X);return ue}(S,k,z)),$===null?null:{codeResult:$.codeResult,line:k,angle:z,pattern:$.barcodeLine.line,threshold:$.barcodeLine.threshold})}return d(),{decodeFromBoundingBox:function(S){return _(S)},decodeFromBoundingBoxes:function(S){var k,$,j=[],z=h.multiple;for(k=0;k<S.length;k++){var B=S[k];if(($=_(B)||{}).box=B,z)j.push($);else if($.codeResult)return $}return{barcodes:j}},decodeFromImage:function(S){return un()(et.a.mark(function k(){var $;return et.a.wrap(function(j){for(;;)switch(j.prev=j.next){case 0:return j.next=1,y(S);case 1:return $=j.sent,j.abrupt("return",$);case 2:case"end":return j.stop()}},k)}))()},registerReader:function(S,k){if(cs[S])throw new Error("cannot register existing reader",S);cs[S]=k},setReaders:function(S){h.readers=S,c.length=0,d()}}}},tr=function(){var h={};function p(m){return h[m]||(h[m]={subscribers:[]}),h[m]}function c(m,y){m.async?setTimeout(function(){m.callback(y)},4):m.callback(y)}function d(m,y,v){var _;if(typeof y=="function")_={callback:y,async:v};else if(!(_=y).callback)throw new Error("Callback was not specified on options");p(m).subscribers.push(_)}return{subscribe:function(m,y,v){return d(m,y,v)},publish:function(m,y){var v=p(m),_=v.subscribers;_.filter(function(S){return!!S.once}).forEach(function(S){c(S,y)}),v.subscribers=_.filter(function(S){return!S.once}),v.subscribers.forEach(function(S){c(S,y)})},once:function(m,y){var v=arguments.length>2&&arguments[2]!==void 0&&arguments[2];d(m,{callback:y,async:v,once:!0})},unsubscribe:function(m,y){if(m){var v=p(m);v.subscribers=v&&y?v.subscribers.filter(function(_){return _.callback!==y}):[]}else h={}}}}(),s1=r(81),a1=r.n(s1),o1=r(82),i1=r.n(o1),u1=r(83);function c1(h,p,c){return p=xe()(p),st()(h,function(){try{var d=!Boolean.prototype.valueOf.call(Reflect.construct(Boolean,[],function(){}))}catch{}return function(){return!!d}()}()?Reflect.construct(p,c||[],xe()(h).constructor):p.apply(h,c))}var vo=function(h){function p(c,d){var m;return T()(this,p),m=c1(this,p,[c]),C()(m,"code",void 0),m.code=d,Object.setPrototypeOf(m,p.prototype),m}return ut()(p,h),M()(p,[{key:"toJSON",value:function(){return{name:this.name,message:this.message,code:this.code}}}])}(r.n(u1)()(Error)),Vc="This may mean that the user has declined camera access, or the browser does not support media APIs. If you are running in iOS, you must use Safari.";function l1(){try{return navigator.mediaDevices.enumerateDevices()}catch{var h=new vo("enumerateDevices is not defined. ".concat(Vc),-1);return Promise.reject(h)}}function Wc(h){try{return navigator.mediaDevices.getUserMedia(h)}catch{var p=new vo("getUserMedia is not defined. ".concat(Vc),-1);return Promise.reject(p)}}var nr,h1=["deviceId"];function qc(h,p){var c=Object.keys(h);if(Object.getOwnPropertySymbols){var d=Object.getOwnPropertySymbols(h);p&&(d=d.filter(function(m){return Object.getOwnPropertyDescriptor(h,m).enumerable})),c.push.apply(c,d)}return c}function Gc(h){for(var p=1;p<arguments.length;p++){var c=arguments[p]!=null?arguments[p]:{};p%2?qc(Object(c),!0).forEach(function(d){C()(h,d,c[d])}):Object.getOwnPropertyDescriptors?Object.defineProperties(h,Object.getOwnPropertyDescriptors(c)):qc(Object(c)).forEach(function(d){Object.defineProperty(h,d,Object.getOwnPropertyDescriptor(c,d))})}return h}function d1(h,p){var c=typeof Symbol<"u"&&h[Symbol.iterator]||h["@@iterator"];if(!c){if(Array.isArray(h)||(c=function(S,k){if(S){if(typeof S=="string")return Hc(S,k);var $={}.toString.call(S).slice(8,-1);return $==="Object"&&S.constructor&&($=S.constructor.name),$==="Map"||$==="Set"?Array.from(S):$==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test($)?Hc(S,k):void 0}}(h))||p&&h&&typeof h.length=="number"){c&&(h=c);var d=0,m=function(){};return{s:m,n:function(){return d>=h.length?{done:!0}:{done:!1,value:h[d++]}},e:function(S){throw S},f:m}}throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}var y,v=!0,_=!1;return{s:function(){c=c.call(h)},n:function(){var S=c.next();return v=S.done,S},e:function(S){_=!0,y=S},f:function(){try{v||c.return==null||c.return()}finally{if(_)throw y}}}}function Hc(h,p){(p==null||p>h.length)&&(p=h.length);for(var c=0,d=Array(p);c<p;c++)d[c]=h[c];return d}function f1(h){return new Promise(function(p,c){var d=10;(function m(){d>0?h.videoWidth>10&&h.videoHeight>10?p():window.setTimeout(m,500):c(new vo("Unable to play video stream. Is webcam working?",-1)),d--})()})}function p1(h,p){return Kc.apply(this,arguments)}function Kc(){return(Kc=un()(et.a.mark(function h(p,c){var d;return et.a.wrap(function(m){for(;;)switch(m.prev=m.next){case 0:return m.next=1,Wc(c);case 1:if(d=m.sent,nr=d,!p){m.next=2;break}return p.setAttribute("autoplay","true"),p.setAttribute("muted","true"),p.setAttribute("playsinline","true"),p.srcObject=d,p.addEventListener("loadedmetadata",function(){p.play().catch(function(y){console.warn("* Error while trying to play video stream:",y)})}),m.abrupt("return",f1(p));case 2:return m.abrupt("return",Promise.resolve());case 3:case"end":return m.stop()}},h)}))).apply(this,arguments)}function Xc(h){var p=i1()(h,["facing","minAspectRatio","maxAspectRatio"]);return h.minAspectRatio!==void 0&&h.minAspectRatio>0&&(p.aspectRatio=h.minAspectRatio,console.log("WARNING: Constraint 'minAspectRatio' is deprecated; Use 'aspectRatio' instead")),h.facing!==void 0&&(p.facingMode=h.facing,console.log("WARNING: Constraint 'facing' is deprecated. Use 'facingMode' instead'")),p}function m1(){var h=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{},p=Xc(h);return p&&p.deviceId&&p.facingMode&&delete p.facingMode,Promise.resolve({audio:!1,video:p})}function Yc(){return(Yc=un()(et.a.mark(function h(p){var c,d,m,y,v,_,S,k,$,j;return et.a.wrap(function(z){for(;;)switch(z.prev=z.next){case 0:return z.next=1,l1();case 1:if(c=z.sent,d=c.filter(function(B){return B.kind==="videoinput"}),p){z.next=2;break}return z.abrupt("return",d);case 2:m=[],y=Xc(p),y.deviceId,v=a1()(y,h1),_=d1(d),z.prev=3,_.s();case 4:if((S=_.n()).done){z.next=9;break}return k=S.value,z.prev=5,$={audio:!1,video:Gc(Gc({},v),{},{deviceId:{exact:k.deviceId}})},z.next=6,Wc($);case 6:z.sent.getTracks().forEach(function(B){return B.stop()}),m.push(k),z.next=8;break;case 7:z.prev=7,z.catch(5);case 8:z.next=4;break;case 9:z.next=11;break;case 10:z.prev=10,j=z.catch(3),_.e(j);case 11:return z.prev=11,_.f(),z.finish(11);case 12:return z.abrupt("return",m);case 13:case"end":return z.stop()}},h,null,[[3,10,11,12],[5,7]])}))).apply(this,arguments)}function ia(){if(!nr)return null;var h=nr.getVideoTracks();return h&&h!=null&&h.length?h[0]:null}var ls={requestedVideoElement:null,request:function(h,p){return un()(et.a.mark(function c(){var d;return et.a.wrap(function(m){for(;;)switch(m.prev=m.next){case 0:return ls.requestedVideoElement=h,m.next=1,m1(p);case 1:return d=m.sent,m.abrupt("return",p1(h,d));case 2:case"end":return m.stop()}},c)}))()},release:function(){var h=nr&&nr.getVideoTracks();return ls.requestedVideoElement!==null&&ls.requestedVideoElement.pause(),new Promise(function(p){setTimeout(function(){h&&h.length&&h.forEach(function(c){return c.stop()}),nr=null,ls.requestedVideoElement=null,p()},0)})},enumerateVideoDevices:function(h){return Yc.apply(this,arguments)},getActiveStream:function(){var h;return(h=nr)!==null&&h!==void 0?h:null},getActiveStreamLabel:function(){var h=ia();return h?h.label:""},getActiveTrack:ia,disableTorch:function(){return un()(et.a.mark(function h(){var p,c;return et.a.wrap(function(d){for(;;)switch(d.prev=d.next){case 0:if(!(p=ia())){d.next=4;break}return d.prev=1,d.next=2,p.applyConstraints({advanced:[{torch:!1}]});case 2:d.next=4;break;case 3:throw d.prev=3,(c=d.catch(1))instanceof OverconstrainedError&&console.warn("quagga2/CameraAccess: Torch not supported on this device"),c;case 4:case"end":return d.stop()}},h,null,[[1,3]])}))()},enableTorch:function(){return un()(et.a.mark(function h(){var p,c;return et.a.wrap(function(d){for(;;)switch(d.prev=d.next){case 0:if(!(p=ia())){d.next=4;break}return d.prev=1,d.next=2,p.applyConstraints({advanced:[{torch:!0}]});case 2:d.next=4;break;case 3:throw d.prev=3,(c=d.catch(1))instanceof OverconstrainedError&&console.warn("quagga2/CameraAccess: Torch not supported on this device"),c;case 4:case"end":return d.stop()}},h,null,[[1,3]])}))()}},ua=ls,Zc={create:function(h){var p,c=document.createElement("canvas"),d=c.getContext("2d",{willReadFrequently:!!h.willReadFrequently}),m=[],y=(p=h.capacity)!==null&&p!==void 0?p:20,v=h.capture===!0;function _(S){return!!y&&S&&!function(k,$){return $&&$.some(function(j){return Object.keys(j).every(function(z){return j[z]===k[z]})})}(S,h.blacklist)&&function(k,$){return typeof $!="function"||$(k)}(S,h.filter)}return{addResult:function(S,k,$){var j={};_($)&&(y--,j.codeResult=$,v&&(c.width=k.x,c.height=k.y,ho.drawImage(S,k,d),j.frame=c.toDataURL()),m.push(j))},getResults:function(){return m}}}},g1={inputStream:{type:"LiveStream",constraints:{width:640,height:480,facingMode:"environment"},area:{top:"0%",right:"0%",left:"0%",bottom:"0%"},singleChannel:!1},locate:!0,canvas:{createOverlay:!0},decoder:{readers:["code_128_reader"]},locator:{halfSample:!0,patchSize:"medium"}},Jc=Math.PI/180,Qc={};Qc.create=function(h,p){var c,d={},m=h.getConfig(),y=co(h.getRealWidth(),h.getRealHeight()),v=h.getCanvasSize(),_=co(h.getWidth(),h.getHeight()),S=h.getTopRight(),k=S.x,$=S.y,j=null,z=null,B=m.willReadFrequently;function X(L,K,J,Q,le){var ue=Math.floor(Q),fe=Math.floor(le),we=Math.min(ue+1,K-1),ye=Math.min(fe+1,J-1),Ne=Q-ue,Ot=le-fe;return(L[fe*K+ue]*(1-Ne)+L[fe*K+we]*Ne)*(1-Ot)+(L[ye*K+ue]*(1-Ne)+L[ye*K+we]*Ne)*Ot}return(c=p||document.createElement("canvas")).width=v.x,c.height=v.y,j=c.getContext("2d",{willReadFrequently:!!B}),z=new Uint8Array(_.x*_.y),d.attachData=function(L){z=L},d.getData=function(){return z},d.grab=function(){var L=m.halfSample,K=h.getFrame(),J=K,Q=0;if(J){if(function(Me,Bt,ps){Me.width!==Bt.x&&(Me.width=Bt.x),Me.height!==Bt.y&&(Me.height=Bt.y)}(c,v,m.debug),m.type==="ImageStream"&&(J=K.img,K.tags&&K.tags.orientation))switch(K.tags.orientation){case 6:Q=90*Jc;break;case 8:Q=-90*Jc}if(Q!==0?(j.translate(v.x/2,v.y/2),j.rotate(Q),j.drawImage(J,-v.y/2,-v.x/2,v.y,v.x),j.rotate(-Q),j.translate(-v.x/2,-v.y/2)):j.drawImage(J,0,0,v.x,v.y),L)(function(Me,Bt,ps){for(var In,Jt=0,Ee=Bt.x,at=Math.floor(Me.length/4),V1=Bt.x/2,dl=0,fl=Bt.x;Ee<at;){for(In=0;In<V1;In++)ps[dl]=(.299*Me[4*Jt+0]+.587*Me[4*Jt+1]+.114*Me[4*Jt+2]+(.299*Me[4*(Jt+1)+0]+.587*Me[4*(Jt+1)+1]+.114*Me[4*(Jt+1)+2])+(.299*Me[4*Ee+0]+.587*Me[4*Ee+1]+.114*Me[4*Ee+2])+(.299*Me[4*(Ee+1)+0]+.587*Me[4*(Ee+1)+1]+.114*Me[4*(Ee+1)+2]))/4,dl++,Jt+=2,Ee+=2;Jt+=fl,Ee+=fl}})(j.getImageData(k,$,_.x,_.y).data,_,z);else{var le=document.createElement("canvas");le.width=y.x,le.height=y.y;var ue=le.getContext("2d");Q!==0?(ue.translate(y.x/2,y.y/2),ue.rotate(Q),ue.drawImage(J,-y.y/2,-y.x/2,y.y,y.x)):ue.drawImage(J,0,0,y.x,y.y);var fe=ue.getImageData(0,0,y.x,y.y).data,we=new Uint8Array(y.x*y.y);_b(fe,we,m);for(var ye=new Uint8Array(v.x*v.y),Ne=y.x/v.x,Ot=y.y/v.y,Lt=0;Lt<v.y;Lt++)for(var Ye=0;Ye<v.x;Ye++){var fs=Ye*Ne,hn=Lt*Ot;ye[Lt*v.x+Ye]=0|X(we,y.x,y.y,fs,hn)}for(var An=0;An<_.y;An++)for(var $n=0;$n<_.x;$n++){var dn=(An+$)*v.x+($n+k);z[An*_.x+$n]=ye[dn]}}return!0}return!1},d.getSize=function(){return _},d};var y1=Qc,ca={274:"orientation"},el=Object.keys(ca).map(function(h){return ca[h]});function b1(h){return new Promise(function(p){var c=new FileReader;c.onload=function(d){return p(d.target.result)},c.readAsArrayBuffer(h)})}function v1(h){return new Promise(function(p,c){var d=new XMLHttpRequest;d.open("GET",h,!0),d.responseType="blob",d.onreadystatechange=function(){d.readyState!==XMLHttpRequest.DONE||d.status!==200&&d.status!==0||p(this.response)},d.onerror=c,d.send()})}function w1(h){var p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:el,c=new DataView(h),d=h.byteLength,m=p.reduce(function(v,_){var S=Object.keys(ca).filter(function(k){return ca[k]===_})[0];return S&&(v[S]=_),v},{}),y=2;if(c.getUint8(0)!==255||c.getUint8(1)!==216)return!1;for(;y<d;){if(c.getUint8(y)!==255)return!1;if(c.getUint8(y+1)===225)return x1(c,y+4,m);y+=2+c.getUint16(y+2)}return!1}function x1(h,p,c){if(function(v,_,S){for(var k="",$=_;$<_+S;$++)k+=String.fromCharCode(v.getUint8($));return k}(h,p,4)!=="Exif")return!1;var d,m=p+6;if(h.getUint16(m)===18761)d=!1;else{if(h.getUint16(m)!==19789)return!1;d=!0}if(h.getUint16(m+2,!d)!==42)return!1;var y=h.getUint32(m+4,!d);return!(y<8)&&function(v,_,S,k,$){for(var j=v.getUint16(S,!$),z={},B=0;B<j;B++){var X=S+12*B+2,L=k[v.getUint16(X,!$)];L&&(z[L]=N1(v,X,_,S,$))}return z}(h,m,m+y,c,d)}function N1(h,p,c,d,m){var y=h.getUint16(p+2,!m),v=h.getUint32(p+4,!m);switch(y){case 3:if(v===1)return h.getUint16(p+8,!m)}return null}function _1(h,p){return"".concat(h,"image-").concat(p.toString().padStart(3,"0"),".jpg")}var tl={};function k1(h,p){h.onload=function(){p.loaded(this)},h.onerror=function(){p.loaded(this)}}tl.load=function(h,p,c,d,m,y){var v,_,S,k=new Array(d),$=new Array(k.length);if(m===!1)k[0]=h;else for(v=0;v<k.length;v++)S=c+v,k[v]=_1(h,S);for($.notLoaded=[],$.addImage=function(j){$.notLoaded.push(j)},$.loaded=function(j){for(var z=$.notLoaded,B=0;B<z.length;B++)if(z[B]===j){z.splice(B,1);for(var X=0;X<k.length;X++){var L=encodeURI(k[X].substr(k[X].lastIndexOf("/")));if(j.src.lastIndexOf(L)!==-1){$[X]={img:j};break}}break}z.length===0&&(m===!1?function(K){var J=arguments.length>1&&arguments[1]!==void 0?arguments[1]:el;return/^blob:/i.test(K)?v1(K).then(b1).then(function(Q){return w1(Q,J)}):Promise.resolve(null)}(h,["orientation"]).then(function(K){$[0].tags=K,p($)}).catch(function(K){console.log(K),p($)}):p($))},v=0;v<k.length;v++)_=new Image,$.addImage(_),k1(_,$),_.src=k[v]};var S1=tl,nl={createVideoStream:function(h){console.warn("**** InputStreamBrowser createVideoStream");var p,c,d=null,m=["canrecord","ended"],y={},v={x:0,y:0,type:"Point"},_={x:0,y:0,type:"XYSize"},S={getRealWidth:function(){return h.videoWidth},getRealHeight:function(){return h.videoHeight},getWidth:function(){return p},getHeight:function(){return c},setWidth:function(k){p=k},setHeight:function(k){c=k},setInputStream:function(k){d=k,this.setAttribute("src",k.src!==void 0?k.src:"")},ended:function(){return h.ended},getConfig:function(){return d},setAttribute:function(k,$){h&&h.setAttribute(k,$)},pause:function(){h.pause()},play:function(){h.play()},setCurrentTime:function(k){var $;(($=d)===null||$===void 0?void 0:$.type)!=="LiveStream"&&this.setAttribute("currentTime",k.toString())},addEventListener:function(k,$,j){m.indexOf(k)!==-1?(y[k]||(y[k]=[]),y[k].push($)):h.addEventListener(k,$,j)},clearEventHandlers:function(){m.forEach(function(k){var $=y[k];$&&$.length>0&&$.forEach(function(j){h.removeEventListener(k,j)})})},trigger:function(k,$){var j,z,B,X,L,K=y[k];if(k==="canrecord"&&(X=h.videoWidth,L=h.videoHeight,p=(z=d)!==null&&z!==void 0&&z.size?X/L>1?d.size:Math.floor(X/L*d.size):X,c=(B=d)!==null&&B!==void 0&&B.size?X/L>1?Math.floor(L/X*d.size):d.size:L,_.x=p,_.y=c),K&&K.length>0)for(j=0;j<K.length;j++)K[j].apply(S,$)},setTopRight:function(k){v.x=k.x,v.y=k.y},getTopRight:function(){return v},setCanvasSize:function(k){_.x=k.x,_.y=k.y},getCanvasSize:function(){return _},getFrame:function(){return h}};return S},createLiveStream:function(h){console.warn("**** InputStreamBrowser createLiveStream"),h&&h.setAttribute("autoplay","true");var p=nl.createVideoStream(h);return p.ended=function(){return!1},p},createImageStream:function(){var h,p,c=null,d=0,m=0,y=0,v=!0,_=!1,S=null,k=0,$=null,j=!1,z=["canrecord","ended"],B={},X={x:0,y:0,type:"Point"},L={x:0,y:0,type:"XYSize"};function K(Q,le){var ue,fe=B[Q];if(fe&&fe.length>0)for(ue=0;ue<fe.length;ue++)fe[ue].apply(J,le)}var J={trigger:K,getWidth:function(){return h},getHeight:function(){return p},setWidth:function(Q){h=Q},setHeight:function(Q){p=Q},getRealWidth:function(){return d},getRealHeight:function(){return m},setInputStream:function(Q){var le;c=Q,Q.sequence===!1?($=Q.src,k=1):($=Q.src,k=Q.length),_=!1,S1.load($,function(ue){var fe,we;if(S=ue,ue[0].tags&&ue[0].tags.orientation)switch(ue[0].tags.orientation){case 6:case 8:d=ue[0].img.height,m=ue[0].img.width;break;default:d=ue[0].img.width,m=ue[0].img.height}else d=ue[0].img.width,m=ue[0].img.height;h=(fe=c)!==null&&fe!==void 0&&fe.size?d/m>1?c.size:Math.floor(d/m*c.size):d,p=(we=c)!==null&&we!==void 0&&we.size?d/m>1?Math.floor(m/d*c.size):c.size:m,L.x=h,L.y=p,_=!0,y=0,setTimeout(function(){K("canrecord",[])},0)},1,k,(le=c)===null||le===void 0?void 0:le.sequence,c)},ended:function(){return j},setAttribute:function(){},getConfig:function(){return c},pause:function(){v=!0},play:function(){v=!1},setCurrentTime:function(Q){y=Q},addEventListener:function(Q,le){z.indexOf(Q)!==-1&&(B[Q]||(B[Q]=[]),B[Q].push(le))},clearEventHandlers:function(){Object.keys(B).forEach(function(Q){return delete B[Q]})},setTopRight:function(Q){X.x=Q.x,X.y=Q.y},getTopRight:function(){return X},setCanvasSize:function(Q){L.x=Q.x,L.y=Q.y},getCanvasSize:function(){return L},getFrame:function(){var Q,le;return _?(v||(Q=(le=S)===null||le===void 0?void 0:le[y],y<k-1?y++:setTimeout(function(){j=!0,K("ended",[])},0)),Q):null}};return J}},E1=nl,la={searchDirections:[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]],create:function(h,p){var c,d=h.data,m=p.data,y=this.searchDirections,v=h.size.x;function _(k,$,j,z){var B,X,L;for(B=0;B<y.length;B++){if(X=k.cy+y[k.dir][0],L=k.cx+y[k.dir][1],d[c=X*v+L]===$&&(m[c]===0||m[c]===j))return m[c]=j,k.cy=X,k.cx=L,!0;m[c]===0&&(m[c]=z),k.dir=(k.dir+1)%8}return!1}function S(k,$,j){return{dir:j,x:k,y:$,next:null,prev:null}}return{trace:function(k,$,j,z){return _(k,$,j,z)},contourTracing:function(k,$,j,z,B){return function(X,L,K,J,Q){var le,ue,fe,we=null,ye={cx:L,cy:X,dir:0};if(_(ye,J,K,Q)){le=we=S(L,X,ye.dir),fe=ye.dir,(ue=S(ye.cx,ye.cy,0)).prev=le,le.next=ue,ue.next=null,le=ue;var Ne=h.size.x*h.size.y,Ot=0;do ye.dir=(ye.dir+6)%8,_(ye,J,K,Q),fe!==ye.dir?(le.dir=ye.dir,(ue=S(ye.cx,ye.cy,0)).prev=le,le.next=ue,ue.next=null,le=ue):(le.dir=fe,le.x=ye.cx,le.y=ye.cy),fe=ye.dir;while((ye.cx!==L||ye.cy!==X)&&++Ot<Ne);we.prev=le.prev,le.prev.next=we}return we}(k,$,j,z,B)}}}},vt={createContour2D:function(){return{dir:null,index:null,firstVertex:null,insideContours:null,nextpeer:null,prevpeer:null}},CONTOUR_DIR:{CW_DIR:0,CCW_DIR:1,UNKNOWN_DIR:2},DIR:{OUTSIDE_EDGE:-32767,INSIDE_EDGE:-32766},create:function(h,p){var c=h.data,d=p.data,m=h.size.x,y=h.size.y,v=la.create(h,p);return{rasterize:function(_){var S,k,$,j,z,B,X,L,K,J,Q,le,ue=[],fe=0;for(le=0;le<400;le++)ue[le]=0;for(ue[0]=c[0],K=null,B=1;B<y-1;B++)for(j=0,k=ue[0],z=1;z<m-1;z++)if(d[Q=B*m+z]===0)if((S=c[Q])!==k){if(j===0)ue[$=fe+1]=S,k=S,(X=v.contourTracing(B,z,$,S,vt.DIR.OUTSIDE_EDGE))!==null&&(fe++,j=$,(L=vt.createContour2D()).dir=vt.CONTOUR_DIR.CW_DIR,L.index=j,L.firstVertex=X,L.nextpeer=K,L.insideContours=null,K!==null&&(K.prevpeer=L),K=L);else if((X=v.contourTracing(B,z,vt.DIR.INSIDE_EDGE,S,j))!==null){for((L=vt.createContour2D()).firstVertex=X,L.insideContours=null,L.dir=_===0?vt.CONTOUR_DIR.CCW_DIR:vt.CONTOUR_DIR.CW_DIR,L.index=_,J=K;J!==null&&J.index!==j;)J=J.nextpeer;J!==null&&(L.nextpeer=J.insideContours,J.insideContours!==null&&(J.insideContours.prevpeer=L),J.insideContours=L)}}else d[Q]=j;else d[Q]===vt.DIR.OUTSIDE_EDGE||d[Q]===vt.DIR.INSIDE_EDGE?(j=0,k=d[Q]===vt.DIR.INSIDE_EDGE?c[Q]:ue[0]):k=ue[j=d[Q]];for(J=K;J!==null;)J.index=_,J=J.nextpeer;return{cc:K,count:fe}},debug:{drawContour:function(_,S){var k,$,j,z=_.getContext("2d"),B=S;for(z.strokeStyle="red",z.fillStyle="red",z.lineWidth=1,k=B!==null?B.insideContours:null;B!==null;){switch(k!==null?($=k,k=k.nextpeer):($=B,k=(B=B.nextpeer)!==null?B.insideContours:null),$.dir){case vt.CONTOUR_DIR.CW_DIR:z.strokeStyle="red";break;case vt.CONTOUR_DIR.CCW_DIR:z.strokeStyle="blue";break;case vt.CONTOUR_DIR.UNKNOWN_DIR:z.strokeStyle="green"}j=$.firstVertex,z.beginPath(),z.moveTo(j.x,j.y);do j=j.next,z.lineTo(j.x,j.y);while(j!==$.firstVertex);z.stroke()}}}}}},T1=vt;/* @preserve ASM END */var rr,ln,wo,Xt,ha,Ir,tt,En,Yt,ct,hs,rl,A1=function(h,p,c){var d=new h.Uint8Array(c),m=p.size|0,y=h.Math.imul;function v(L,K){L=L|0,K=K|0;var J=0,Q=0,le=0,ue=0,fe=0,we=0,ye=0,Ne=0;for(J=1;(J|0)<(m-1|0);J=J+1|0)for(Ne=Ne+m|0,Q=1;(Q|0)<(m-1|0);Q=Q+1|0)ue=Ne-m|0,fe=Ne+m|0,we=Q-1|0,ye=Q+1|0,le=(d[L+ue+we|0]|0)+(d[L+ue+ye|0]|0)+(d[L+Ne+Q|0]|0)+(d[L+fe+we|0]|0)+(d[L+fe+ye|0]|0)|0,(le|0)==5?d[K+Ne+Q|0]=1:d[K+Ne+Q|0]=0}function _(L,K,J){L=L|0,K=K|0,J=J|0;var Q=0;for(Q=y(m,m)|0;(Q|0)>0;)Q=Q-1|0,d[J+Q|0]=(d[L+Q|0]|0)-(d[K+Q|0]|0)|0}function S(L,K,J){L=L|0,K=K|0,J=J|0;var Q=0;for(Q=y(m,m)|0;(Q|0)>0;)Q=Q-1|0,d[J+Q|0]=d[L+Q|0]|0|(d[K+Q|0]|0)|0}function k(L){L=L|0;var K=0,J=0;for(J=y(m,m)|0;(J|0)>0;)J=J-1|0,K=(K|0)+(d[L+J|0]|0)|0;return K|0}function $(L,K){L=L|0,K=K|0;var J=0;for(J=y(m,m)|0;(J|0)>0;)J=J-1|0,d[L+J|0]=K}function j(L,K){L=L|0,K=K|0;var J=0,Q=0,le=0,ue=0,fe=0,we=0,ye=0,Ne=0;for(J=1;(J|0)<(m-1|0);J=J+1|0)for(Ne=Ne+m|0,Q=1;(Q|0)<(m-1|0);Q=Q+1|0)ue=Ne-m|0,fe=Ne+m|0,we=Q-1|0,ye=Q+1|0,le=(d[L+ue+we|0]|0)+(d[L+ue+ye|0]|0)+(d[L+Ne+Q|0]|0)+(d[L+fe+we|0]|0)+(d[L+fe+ye|0]|0)|0,(le|0)>0?d[K+Ne+Q|0]=1:d[K+Ne+Q|0]=0}function z(L,K){L=L|0,K=K|0;var J=0;for(J=y(m,m)|0;(J|0)>0;)J=J-1|0,d[K+J|0]=d[L+J|0]|0}function B(L){L=L|0;var K=0,J=0;for(K=0;(K|0)<(m-1|0);K=K+1|0)d[L+K|0]=0,d[L+J|0]=0,J=J+m-1|0,d[L+J|0]=0,J=J+1|0;for(K=0;(K|0)<(m|0);K=K+1|0)d[L+J|0]=0,J=J+1|0}function X(){var L=0,K=0,J=0,Q=0,le=0,ue=0;K=y(m,m)|0,J=K+K|0,Q=J+K|0,$(Q,0),B(L);do v(L,K),j(K,J),_(L,J,J),S(Q,J,Q),z(K,L),le=k(L)|0,ue=(le|0)==0|0;while(!ue)}return{skeletonize:X}},Cr={ctx:{binary:null},dom:{binary:null}},sr={x:0,y:0};function $1(h){var p,c,d,m,y,v,_,S=Yt.size.x,k=Yt.size.y,$=-Yt.size.x,j=-Yt.size.y;for(p=0,c=0;c<h.length;c++)p+=(m=h[c]).rad;for((p=(180*(p/=h.length)/Math.PI+90)%180-90)<0&&(p+=180),p=(180-p)*Math.PI/180,y=a.copy(a.create(),[Math.cos(p),Math.sin(p),-Math.sin(p),Math.cos(p)]),c=0;c<h.length;c++)for(m=h[c],d=0;d<4;d++)o.transformMat2(m.box[d],m.box[d],y);for(c=0;c<h.length;c++)for(m=h[c],d=0;d<4;d++)m.box[d][0]<S&&(S=m.box[d][0]),m.box[d][0]>$&&($=m.box[d][0]),m.box[d][1]<k&&(k=m.box[d][1]),m.box[d][1]>j&&(j=m.box[d][1]);for(v=[[S,k],[$,k],[$,j],[S,j]],_=rr.halfSample?2:1,y=a.invert(y,y),d=0;d<4;d++)o.transformMat2(v[d],v[d],y);for(d=0;d<4;d++)o.scale(v[d],v[d],_);return v}function I1(h){var p=function(y,v,_){var S,k,$,j,z=0,B=0,X=[];for(S=0;S<v;S++)X[S]={score:0,item:null};for(S=0;S<y.length;S++)if((k=_.apply(this,[y[S]]))>B)for(($=X[z]).score=k,$.item=y[S],B=Number.MAX_VALUE,j=0;j<v;j++)X[j].score<B&&(B=X[j].score,z=j);return X}(function(y,v,_){var S,k,$,j,z=[];function B(X){var L=!1;for(k=0;k<z.length;k++)($=z[k]).fits(X)&&($.add(X),L=!0);return L}for(_||(_="rad"),S=0;S<y.length;S++)B(j=wb(y[S],S,_))||z.push(vb(j,v));return z}(h,.9),1,function(y){return y.getPoints().length}),c=[],d=[];if(p.length===1){c=p[0].item.getPoints();for(var m=0;m<c.length;m++)d.push(c[m].point)}return d}function C1(h,p){Yt.subImageAsCopy(Xt,co(h,p)),rl.skeletonize()}function O1(h,p,c,d){var m,y,v,_,S=[],k=[],$=Math.ceil(ct.x/3);if(h.length>=2){for(m=0;m<h.length;m++)h[m].m00>$&&S.push(h[m]);if(S.length>=2){for(v=I1(S),y=0,m=0;m<v.length;m++){var j,z;y+=(j=(z=v[m])===null||z===void 0?void 0:z.rad)!==null&&j!==void 0?j:0}v.length>1&&v.length>=S.length/4*3&&v.length>h.length/4&&(y/=v.length,_={index:p[1]*sr.x+p[0],pos:{x:c,y:d},box:[o.clone([c,d]),o.clone([c+Xt.size.x,d]),o.clone([c+Xt.size.x,d+Xt.size.y]),o.clone([c,d+Xt.size.y])],moments:v,rad:y,vec:o.clone([Math.cos(y),Math.sin(y)])},k.push(_))}}return k}var j1=function(h,p){rr=p,hs=h,function(){ln=rr.halfSample?new zt({x:hs.size.x/2|0,y:hs.size.y/2|0}):hs,ct=dc(rr.patchSize,ln.size),sr.x=ln.size.x/ct.x|0,sr.y=ln.size.y/ct.y|0,Yt=new zt(ln.size,void 0,Uint8Array,!1),ha=new zt(ct,void 0,Array,!0);var c=ct.x*ct.y*4,d=Math.max(65536,Math.pow(2,Math.ceil(Math.log2(c)))),m=new ArrayBuffer(d);Xt=new zt(ct,new Uint8Array(m,0,ct.x*ct.y)),wo=new zt(ct,new Uint8Array(m,ct.x*ct.y*3,ct.x*ct.y),void 0,!0),rl=A1({Math,Uint8Array},{size:ct.x},m),En=new zt({x:ln.size.x/Xt.size.x|0,y:ln.size.y/Xt.size.y|0},void 0,Array,!0),Ir=new zt(En.size,void 0,void 0,!0),tt=new zt(En.size,void 0,Int32Array,!0)}(),function(){if(!rr.useWorker&&typeof document<"u"){Cr.dom.binary=document.createElement("canvas"),Cr.dom.binary.className="binaryBuffer";var c=!!rr.willReadFrequently;Cr.ctx.binary=Cr.dom.binary.getContext("2d",{willReadFrequently:c}),Cr.dom.binary.width=Yt.size.x,Cr.dom.binary.height=Yt.size.y}}()},D1=function(){rr.halfSample&&function(d,m){for(var y=d.data,v=d.size.x,_=m.data,S=0,k=v,$=y.length,j=v/2,z=0;k<$;){for(var B=0;B<j;B++)_[z]=Math.floor((y[S]+y[S+1]+y[k]+y[k+1])/4),z++,S+=2,k+=2;S+=v,k+=v}}(hs,ln),Nb(ln,Yt),Yt.zeroBorder();var h=function(){var d,m,y,v,_,S,k=[];for(d=0;d<sr.x;d++)for(m=0;m<sr.y;m++)C1(y=Xt.size.x*d,v=Xt.size.y*m),wo.zeroBorder(),$r(ha.data,0),S=T1.create(wo,ha).rasterize(0),_=ha.moments(S.count),k=k.concat(O1(_,[d,m],y,v));return k}();if(h.length<sr.x*sr.y*.05)return null;var p=function(d){var m,y,v=0,_=0;function S(){var $;for($=0;$<tt.data.length;$++)if(tt.data[$]===0&&Ir.data[$]===1)return $;return tt.data.length}function k($){var j,z,B,X,L,K=$%tt.size.x,J=$/tt.size.x|0;if($<tt.data.length)for(B=En.data[$],tt.data[$]=v,L=0;L<la.searchDirections.length;L++)z=J+la.searchDirections[L][0],j=K+la.searchDirections[L][1],X=z*tt.size.x+j,Ir.data[X]!==0?tt.data[X]===0&&Math.abs(o.dot(En.data[X].vec,B.vec))>.95&&k(X):tt.data[X]=Number.MAX_VALUE}for($r(Ir.data,0),$r(tt.data,0),$r(En.data,null),m=0;m<d.length;m++)y=d[m],En.data[y.index]=y,Ir.data[y.index]=1;for(Ir.zeroBorder();(_=S())<tt.data.length;)v++,k(_);return v}(h);if(p<1)return null;var c=function(d){var m,y,v=[];for(m=0;m<d;m++)v.push(0);for(y=tt.data.length;y--;)tt.data[y]>0&&v[tt.data[y]-1]++;return(v=v.map(function(_,S){return{val:_,label:S+1}})).sort(function(_,S){return S.val-_.val}),v.filter(function(_){return _.val>=5})}(p);return c.length===0?null:function(d,m){var y,v,_,S,k=[],$=[];for(y=0;y<d.length;y++){for(v=tt.data.length,k.length=0;v--;)tt.data[v]===d[y].label&&(_=En.data[v],k.push(_));(S=$1(k))&&$.push(S)}return $}(c)},R1=function(h,p){var c,d,m=h.getWidth(),y=h.getHeight(),v=p.halfSample?.5:1;h.getConfig().area&&(d=Sb(m,y,h.getConfig().area),h.setTopRight({x:d.sx,y:d.sy}),h.setCanvasSize({x:m,y}),m=d.sw,y=d.sh);var _={x:Math.floor(m*v),y:Math.floor(y*v)};if(c=dc(p.patchSize,_),h.setWidth(Math.max(Math.floor(Math.floor(_.x/c.x)*(1/v)*c.x),c.x)),h.setHeight(Math.max(Math.floor(Math.floor(_.y/c.y)*(1/v)*c.y),c.y)),h.getWidth()%c.x==0&&h.getHeight()%c.y==0)return!0;throw new Error("Image dimensions do not comply with the current settings: Width (".concat(m," )and height (").concat(y,") must a multiple of ").concat(c.x))},F1=M()(function h(){T()(this,h),C()(this,"config",void 0),C()(this,"inputStream",void 0),C()(this,"framegrabber",void 0),C()(this,"inputImageWrapper",void 0),C()(this,"stopped",!1),C()(this,"initAborted",!1),C()(this,"boxSize",void 0),C()(this,"resultCollector",void 0),C()(this,"decoder",void 0),C()(this,"workerPool",[]),C()(this,"onUIThread",!0),C()(this,"canvasContainer",new P1)}),sl=M()(function h(){T()(this,h),C()(this,"image",void 0),C()(this,"overlay",void 0)}),P1=M()(function h(){T()(this,h),C()(this,"ctx",void 0),C()(this,"dom",void 0),this.ctx=new sl,this.dom=new sl});function al(h){if(typeof document>"u")return null;if(h instanceof HTMLElement&&h.nodeName&&h.nodeType===1)return h;var p=typeof h=="string"?h:"#interactive.viewport";return document.querySelector(p)}function ol(h,p,c){var d=function(y,v){var _=document.querySelector(y);return _||((_=document.createElement("canvas")).className=v),_}(h,p),m=d.getContext("2d",{willReadFrequently:c.willReadFrequently});return{canvas:d,context:m}}function M1(h){var p,c,d,m,y,v,_,S,k,$,j=al(h==null||(p=h.config)===null||p===void 0||(c=p.inputStream)===null||c===void 0?void 0:c.target),z=h==null||(d=h.config)===null||d===void 0||(m=d.inputStream)===null||m===void 0?void 0:m.type;if(!z)return null;var B=(h==null||(y=h.config)===null||y===void 0||(v=y.canvas)===null||v===void 0?void 0:v.createOverlay)!==!1,X=function(K,J){var Q=J.willReadFrequently,le=J.createOverlay,ue=J.debug;if(typeof document<"u"){var fe=ol("canvas.imgBuffer","imgBuffer",{willReadFrequently:Q,debug:ue});fe.canvas.width=K.x,fe.canvas.height=K.y;var we={canvas:null,context:null};if(le){var ye=ol("canvas.drawingBuffer","drawingBuffer",{willReadFrequently:Q,debug:ue});ye.canvas.width=K.x,ye.canvas.height=K.y,we=ye}return{dom:{image:fe.canvas,overlay:we.canvas},ctx:{image:fe.context,overlay:we.context}}}return null}(h.inputStream.getCanvasSize(),{willReadFrequently:!(h==null||(_=h.config)===null||_===void 0||(S=_.inputStream)===null||S===void 0||!S.willReadFrequently),createOverlay:B,debug:h==null||(k=h.config)===null||k===void 0||($=k.locator)===null||$===void 0?void 0:$.debug});if(!X)return{dom:{image:null,overlay:null},ctx:{image:null,overlay:null}};var L=X.dom;return typeof document<"u"&&j&&(z!=="ImageStream"||j.contains(L.image)||j.appendChild(L.image),L.overlay&&!j.contains(L.overlay)&&j.appendChild(L.overlay)),X}function il(h,p){var c=Object.keys(h);if(Object.getOwnPropertySymbols){var d=Object.getOwnPropertySymbols(h);p&&(d=d.filter(function(m){return Object.getOwnPropertyDescriptor(h,m).enumerable})),c.push.apply(c,d)}return c}function da(h){for(var p=1;p<arguments.length;p++){var c=arguments[p]!=null?arguments[p]:{};p%2?il(Object(c),!0).forEach(function(d){C()(h,d,c[d])}):Object.getOwnPropertyDescriptors?Object.defineProperties(h,Object.getOwnPropertyDescriptors(c)):il(Object(c)).forEach(function(d){Object.defineProperty(h,d,Object.getOwnPropertyDescriptor(c,d))})}return h}var Zt=[];function z1(h){return da(da({},h),{},{inputStream:da(da({},h.inputStream),{},{target:null})})}function L1(h){if(h){var p=h().default;if(!p)return void self.postMessage({event:"error",message:"Quagga could not be created"})}var c;function d(y){self.postMessage({event:"processed",imageData:c.data,result:y},[c.data.buffer])}function m(){self.postMessage({event:"initialized",imageData:c.data},[c.data.buffer])}self.onmessage=function(y){if(y.data.cmd==="init"){var v=y.data.config;v.numOfWorkers=0,c=new p.ImageWrapper({x:y.data.size.x,y:y.data.size.y},new Uint8Array(y.data.imageData)),p.init(v,m,c),p.onProcessed(d)}else y.data.cmd==="process"?(c.data=new Uint8Array(y.data.imageData),p.start()):y.data.cmd==="setReaders"?p.setReaders(y.data.readers):y.data.cmd==="registerReader"&&p.registerReader(y.data.name,y.data.reader)}}function B1(h,p,c){var d,m,y=(typeof __factorySource__<"u"&&(m=__factorySource__),d=new Blob(["("+L1.toString()+")("+m+");"],{type:"text/javascript"}),window.URL.createObjectURL(d)),v={worker:new Worker(y),imageData:new Uint8Array(p.getWidth()*p.getHeight()),busy:!0};v.worker.onmessage=function(_){_.data.event==="initialized"?(URL.revokeObjectURL(y),v.busy=!1,v.imageData=new Uint8Array(_.data.imageData),c(v)):_.data.event==="processed"?(v.imageData=new Uint8Array(_.data.imageData),v.busy=!1,typeof publishResult<"u"&&publishResult(_.data.result,v.imageData)):_.data.event},v.worker.postMessage({cmd:"init",size:{x:p.getWidth(),y:p.getHeight()},imageData:v.imageData,config:z1(h)},[v.imageData.buffer])}function ul(h,p,c,d){var m=h-Zt.length;if(m===0&&d)d();else if(m<0)Zt.slice(m).forEach(function(_){_.worker.terminate()}),Zt=Zt.slice(0,m),d&&d();else{var y=function(_){Zt.push(_),Zt.length>=h&&d&&d()};if(p)for(var v=0;v<m;v++)B1(p,c,y)}}function cl(h,p,c){for(var d=h.length;d--;)h[d][0]+=p,h[d][1]+=c}function U1(h,p,c){h[0].x+=p,h[0].y+=c,h[1].x+=p,h[1].y+=c}var ll=function(){return M()(function c(){var d=this;T()(this,c),C()(this,"context",new F1),C()(this,"canRecord",function(m){var y;d.context.initAborted?m(new Error("Initialization was aborted")):d.context.config?d.context.inputStream?(R1(d.context.inputStream,(y=d.context.config)===null||y===void 0?void 0:y.locator),d.initCanvas(),d.context.framegrabber=y1.create(d.context.inputStream,d.context.canvasContainer.dom.image),d.context.config.numOfWorkers===void 0&&(d.context.config.numOfWorkers=0),ul(d.context.config.numOfWorkers,d.context.config,d.context.inputStream,function(){var v;((v=d.context.config)===null||v===void 0?void 0:v.numOfWorkers)===0&&d.initializeData(),d.ready(m)})):m(new Error("Input stream not initialized")):m(new Error("Configuration not initialized"))}),C()(this,"update",function(){if(d.context.onUIThread){var m,y=(_=d.context.framegrabber,Zt.length?!!(S=Zt.filter(function(k){return!k.busy})[0])&&(_.attachData(S.imageData),_.grab()&&(S.busy=!0,S.worker.postMessage({cmd:"process",imageData:S.imageData},[S.imageData.buffer])),!0):null);y||(d.context.framegrabber.attachData((m=d.context.inputImageWrapper)===null||m===void 0?void 0:m.data),d.context.framegrabber.grab()&&(y||d.locateAndDecode()))}else{var v;d.context.framegrabber.attachData((v=d.context.inputImageWrapper)===null||v===void 0?void 0:v.data),d.context.framegrabber.grab(),d.locateAndDecode()}var _,S}),C()(this,"_cachedStyleValues",void 0),C()(this,"_resolvedStyle",void 0)},[{key:"initBuffers",value:function(c){if(this.context.config){var d=function(v,_,S){var k=_||new zt({x:v.getWidth(),y:v.getHeight(),type:"XYSize"}),$=[o.clone([0,0]),o.clone([0,k.size.y]),o.clone([k.size.x,k.size.y]),o.clone([k.size.x,0])];return j1(k,S),{inputImageWrapper:k,boxSize:$}}(this.context.inputStream,c,this.context.config.locator),m=d.inputImageWrapper,y=d.boxSize;this.context.inputImageWrapper=m,this.context.boxSize=y}}},{key:"initializeData",value:function(c){this.context.config&&(this.initBuffers(c),this.context.decoder=bo.create(this.context.config.decoder,this.context.inputImageWrapper))}},{key:"getViewPort",value:function(){return this.context.config&&this.context.config.inputStream?al(this.context.config.inputStream.target):null}},{key:"ready",value:function(c){this.context.inputStream.play(),c()}},{key:"initCanvas",value:function(){var c=M1(this.context);if(c){var d=c.ctx,m=c.dom;this.context.canvasContainer.dom.image=m.image,this.context.canvasContainer.dom.overlay=m.overlay,this.context.canvasContainer.ctx.image=d.image,this.context.canvasContainer.ctx.overlay=d.overlay}}},{key:"initInputStream",value:function(c){if(this.context.config&&this.context.config.inputStream){var d=this.context.config.inputStream,m=d.type,y=d.constraints,v=function(){var k=arguments.length>0&&arguments[0]!==void 0?arguments[0]:"LiveStream",$=arguments.length>1?arguments[1]:void 0,j=arguments.length>2?arguments[2]:void 0;switch(k){case"VideoStream":var z=document.createElement("video");return{video:z,inputStream:j.createVideoStream(z)};case"ImageStream":return{inputStream:j.createImageStream()};case"LiveStream":var B=null;return $&&((B=$.querySelector("video"))||(B=document.createElement("video"),$.appendChild(B))),{video:B,inputStream:j.createLiveStream(B)};default:return console.error("* setupInputStream invalid type ".concat(k)),{video:null,inputStream:null}}}(m,this.getViewPort(),E1),_=v.video,S=v.inputStream;m==="LiveStream"&&_&&ua.request(_,y).then(function(){return S.trigger("canrecord")}).catch(function(k){return c(k)}),S&&(S.setAttribute("preload","auto"),S.setInputStream(this.context.config.inputStream),S.addEventListener("canrecord",this.canRecord.bind(void 0,c))),this.context.inputStream=S}}},{key:"getBoundingBoxes",value:function(){var c;return(c=this.context.config)!==null&&c!==void 0&&c.locate?D1():[[o.clone(this.context.boxSize[0]),o.clone(this.context.boxSize[1]),o.clone(this.context.boxSize[2]),o.clone(this.context.boxSize[3])]]}},{key:"transformResult",value:function(c){var d=this,m=arguments.length>1&&arguments[1]!==void 0?arguments[1]:new Set,y=this.context.inputStream.getTopRight(),v=y.x,_=y.y;if((v!==0||_!==0)&&(c.barcodes&&c.barcodes.forEach(function(k){return d.transformResult(k,m)}),c.line&&c.line.length===2&&U1(c.line,v,_),c.box&&!m.has(c.box)&&(cl(c.box,v,_),m.add(c.box)),c.boxes&&c.boxes.length>0))for(var S=0;S<c.boxes.length;S++)m.has(c.boxes[S])||(cl(c.boxes[S],v,_),m.add(c.boxes[S]))}},{key:"addResult",value:function(c,d){var m=this;d&&this.context.resultCollector&&(c.barcodes?c.barcodes.filter(function(y){return y.codeResult}).forEach(function(y){return m.addResult(y,d)}):c.codeResult&&this.context.resultCollector.addResult(d,this.context.inputStream.getCanvasSize(),c.codeResult))}},{key:"hasCodeResult",value:function(c){return!(!c||!(c.barcodes?c.barcodes.some(function(d){return d.codeResult}):c.codeResult))}},{key:"publishResult",value:function(){var c,d,m=arguments.length>0&&arguments[0]!==void 0?arguments[0]:null,y=arguments.length>1?arguments[1]:void 0,v=m;m&&this.context.onUIThread&&(this.transformResult(m),this.addResult(m,y),v=(m==null||(d=m.barcodes)===null||d===void 0?void 0:d.length)>0?m.barcodes:m),tr.publish("processed",v),this.hasCodeResult(m)&&tr.publish("detected",v);var _=this.context.config;_&&_.locate===!1&&(c=_.inputStream)!==null&&c!==void 0&&c.area&&this.drawScannerArea()}},{key:"locateAndDecode",value:(p=un()(et.a.mark(function c(){var d,m,y,v,_,S;return et.a.wrap(function(k){for(;;)switch(k.prev=k.next){case 0:if(!(d=this.getBoundingBoxes())){k.next=3;break}return k.next=1,this.context.decoder.decodeFromBoundingBoxes(d);case 1:if(S=k.sent){k.next=2;break}S={};case 2:(y=S).boxes=d,this.publishResult(y,(m=this.context.inputImageWrapper)===null||m===void 0?void 0:m.data),k.next=5;break;case 3:return k.next=4,this.context.decoder.decodeFromImage(this.context.inputImageWrapper);case 4:(v=k.sent)?this.publishResult(v,(_=this.context.inputImageWrapper)===null||_===void 0?void 0:_.data):this.publishResult();case 5:case"end":return k.stop()}},c,this)})),function(){return p.apply(this,arguments)})},{key:"startContinuousUpdate",value:function(){var c,d=this,m=null,y=1e3/(((c=this.context.config)===null||c===void 0?void 0:c.frequency)||60);this.context.stopped=!1;var v=this.context,_=function(S){m=m||S,v.stopped||(S>=m&&(m+=y,d.update()),window.requestAnimationFrame(_))};_(performance.now())}},{key:"start",value:function(){var c,d;this.context.onUIThread&&((c=this.context.config)===null||c===void 0||(d=c.inputStream)===null||d===void 0?void 0:d.type)==="LiveStream"?this.startContinuousUpdate():this.update()}},{key:"stop",value:(h=un()(et.a.mark(function c(){var d,m;return et.a.wrap(function(y){for(;;)switch(y.prev=y.next){case 0:if(this.context.stopped=!0,this.context.framegrabber||(this.context.initAborted=!0),ul(0),(d=this.context.config)===null||d===void 0||!d.inputStream||this.context.config.inputStream.type!=="LiveStream"){y.next=2;break}return y.next=1,ua.release();case 1:(m=this.context.inputStream)===null||m===void 0||m.clearEventHandlers();case 2:case"end":return y.stop()}},c,this)})),function(){return h.apply(this,arguments)})},{key:"setReaders",value:function(c){this.context.decoder&&this.context.decoder.setReaders(c),function(d){Zt.forEach(function(m){return m.worker.postMessage({cmd:"setReaders",readers:d})})}(c)}},{key:"registerReader",value:function(c,d){bo.registerReader(c,d),this.context.decoder&&this.context.decoder.registerReader(c,d),function(m,y){Zt.forEach(function(v){return v.worker.postMessage({cmd:"registerReader",name:m,reader:y})})}(c,d)}},{key:"drawScannerArea",value:function(){var c,d,m,y=(c=this.context.config)===null||c===void 0||(d=c.inputStream)===null||d===void 0?void 0:d.area;if(y){var v=this.context.canvasContainer.ctx.overlay;if(v&&((m=this.context.config)===null||m===void 0?void 0:m.locate)===!1&&(y.borderColor!==void 0&&y.borderColor!==""||y.borderWidth!==void 0&&y.borderWidth>0||y.backgroundColor!==void 0&&y.backgroundColor!=="")&&this.context.boxSize){var _=this.context.inputStream.getTopRight(),S=_.x,k=_.y,$=this.context.boxSize,j=$[0],z=$[1],B=$[3],X=j[0]+S,L=j[1]+k,K=B[0]-j[0],J=z[1]-j[1];if(!this._cachedStyleValues||this._cachedStyleValues.borderColor!==y.borderColor||this._cachedStyleValues.borderWidth!==y.borderWidth||this._cachedStyleValues.backgroundColor!==y.backgroundColor){var Q,le;this._cachedStyleValues={borderColor:y.borderColor,borderWidth:y.borderWidth,backgroundColor:y.backgroundColor};var ue=y.borderColor!==void 0||y.borderWidth!==void 0,fe=(Q=y.borderColor)!==null&&Q!==void 0?Q:"rgba(0, 255, 0, 0.5)",we=ue?(le=y.borderWidth)!==null&&le!==void 0?le:2:0,ye=y.backgroundColor;this._resolvedStyle={color:fe,width:we,bg:ye}}var Ne=this._resolvedStyle;Ne.bg&&(v.fillStyle=Ne.bg,v.fillRect(X,L,K,J)),Ne.width>0&&(v.strokeStyle=Ne.color,v.lineWidth=Ne.width,v.strokeRect(X,L,K,J))}}}}]);var h,p}(),Tn=new ll,ds=Tn.context,hl={init:function(h,p,c){var d,m=arguments.length>3&&arguments[3]!==void 0?arguments[3]:Tn;return p||(d=new Promise(function(y,v){p=function(_){_?v(_):y()}})),m.context.initAborted=!1,m.context.config=b()({},g1,h),m.context.config.numOfWorkers>0&&(m.context.config.numOfWorkers=0),c?(m.context.onUIThread=!1,m.initializeData(c),p&&p()):m.initInputStream(p),d},start:function(h,p){var c;if(h)return p||(c=new Promise(function(d,m){p=function(y){y?m(y):d()}})),this.init(h,function(d){if(d)p(d);else try{Tn.start(),p()}catch(m){p(m)}}),c;if(!ds.framegrabber)throw new Error("start() was called before init() completed. Call init() first, or call start(config) to combine init and start.");return Tn.start()},stop:function(){return Tn.stop()},pause:function(){ds.stopped=!0},onDetected:function(h){h&&(typeof h=="function"||f()(h)==="object"&&h.callback)?tr.subscribe("detected",h):console.trace("* warning: Quagga.onDetected called with invalid callback, ignoring")},offDetected:function(h){tr.unsubscribe("detected",h)},onProcessed:function(h){h&&(typeof h=="function"||f()(h)==="object"&&h.callback)?tr.subscribe("processed",h):console.trace("* warning: Quagga.onProcessed called with invalid callback, ignoring")},offProcessed:function(h){tr.unsubscribe("processed",h)},setReaders:function(h){h?Tn.setReaders(h):console.trace("* warning: Quagga.setReaders called with no readers, ignoring")},registerReader:function(h,p){h?p?Tn.registerReader(h,p):console.trace("* warning: Quagga.registerReader called with no reader, ignoring"):console.trace("* warning: Quagga.registerReader called with no name, ignoring")},registerResultCollector:function(h){h&&typeof h.addResult=="function"&&(ds.resultCollector=h)},get canvas(){return ds.canvasContainer},drawScannerArea:function(){return Tn.drawScannerArea()},decodeSingle:function(h,p){var c=this,d=new ll;return(h=b()({inputStream:{type:"ImageStream",sequence:!1,size:800,src:h.src},numOfWorkers:1,locator:{halfSample:!1}},h)).numOfWorkers>0&&(h.numOfWorkers=0),h.numOfWorkers>0&&(typeof Blob>"u"||typeof Worker>"u")&&(console.warn("* no Worker and/or Blob support - forcing numOfWorkers to 0"),h.numOfWorkers=0),new Promise(function(m,y){try{c.init(h,function(){ds.canvasContainer=d.context.canvasContainer,tr.once("processed",function(v){d.stop(),p&&p.call(null,v),m(v)},!0),d.start()},null,d)}catch(v){y(v)}})},get default(){return hl},Readers:u,CameraAccess:ua,ImageDebug:ho,ImageWrapper:zt,ResultCollector:Zc};s.default=hl}]).default})})(lh);var Dv=lh.exports;const hr=Ql(Dv),gt=pt.module("barcodeScanner"),Rv=tn.scanner.timeout,bl={inputStream:{type:"LiveStream",constraints:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}}},decoder:{readers:["ean_reader","ean_8_reader","code_128_reader","code_39_reader","upc_reader"]},locate:!0,locator:{patchSize:"medium",halfSample:!0}};async function Fv(n,e={}){const{timeout:t=Rv,onDetected:s=null,onError:r=null}=e;if(!n)throw new Error("Élément vidéo requis pour le scan");let a,o=!1;return new Promise((i,u)=>{a=setTimeout(()=>{if(!o){o=!0,Do();const l=new Error(`Timeout scan (${t/1e3}s)`);gt.warn("Timeout scan code-barres:",l),r&&r(l),u(l)}},t),hr.init({...bl,inputStream:{...bl.inputStream,target:n}},l=>{if(l){clearTimeout(a),o=!0,gt.error("Erreur initialisation Quagga:",l),r&&r(l),u(l);return}hr.start(),gt.debug("Scan code-barres démarré")}),hr.onDetected(l=>{var g;if(o)return;const f=(g=l.codeResult)==null?void 0:g.code;f&&(o=!0,clearTimeout(a),Do(),gt.debug("Code-barres détecté:",f),s&&s(f),i(f))}),hr.onProcessed(l=>{l&&l.codeResult})})}function Do(){try{hr&&typeof hr.stop=="function"&&(hr.stop(),gt.debug("Scan code-barres arrêté"))}catch(n){gt.warn("Erreur arrêt scan:",n)}}async function Pv(n,e={}){try{const t=await Fv(n,e);if(!t)return null;gt.debug("Recherche produit pour code-barres:",t);const s=await ih(t,{useCache:!0,...e});return s||(gt.warn("Produit non trouvé pour code-barres:",t),null)}catch(t){return gt.error("Erreur scan + récupération produit:",t),null}}async function Mv(n=null){return new Promise(e=>{const t=prompt(`Scan automatique échoué.

Entrez le code-barres manuellement (8-13 chiffres) :`);if(!t){e(null);return}if(!/^\d{8,13}$/.test(t.trim())){alert("Format invalide. Le code-barres doit contenir 8 à 13 chiffres."),e(null);return}const r=t.trim();gt.debug("Code-barres saisi manuellement:",r),n&&n(r),e(r)})}async function zv(n,e={}){try{const s=await Pv(n,{...e,onError:r=>{gt.warn("Scan automatique échoué, passage au fallback manuel:",r)}});if(s)return s}catch(s){gt.warn("Scan automatique échoué:",s)}gt.debug("Activation fallback saisie manuelle");const t=await Mv();if(!t)return null;try{return await ih(t,{useCache:!0,...e})}catch(s){return gt.error("Erreur récupération produit (code-barres manuel):",s),null}}async function Lv(){try{return(await navigator.mediaDevices.enumerateDevices()).filter(t=>t.kind==="videoinput").length>0}catch(n){return gt.warn("Erreur vérification caméra:",n),!1}}const _o=pt.module("BarcodeScanner"),Bv=({onProductScanned:n,onClose:e,isOpen:t})=>{const s=W.useRef(null),r=W.useRef(null),[a,o]=W.useState(!1),[i,u]=W.useState(null),[l,f]=W.useState("idle"),[g,b]=W.useState(null),[N,E]=W.useState(10);W.useEffect(()=>{t&&I()},[t]),W.useEffect(()=>{t||F()},[t]),W.useEffect(()=>{if(a&&l==="scanning"){const D=setInterval(()=>{E(C=>C<=1?(clearInterval(D),0):C-1)},1e3);return()=>clearInterval(D)}else E(10)},[a,l]);const I=async()=>{await Lv()||(u("Caméra non disponible. Utilisez la saisie manuelle."),f("error"))},T=W.useCallback(async()=>{if(!s.current){u("Élément vidéo non disponible"),f("error");return}o(!0),f("scanning"),u(null),b(null),E(10);try{const D=await zv(s.current,{timeout:1e4,onDetected:C=>{b(C),f("detected")},onError:C=>{_o.warn("Erreur scan:",C),C.message&&C.message.includes("Timeout")?f("manual"):(u(C.message||"Erreur lors du scan"),f("error"))}});D?(_o.debug("Produit scanné:",D),n(D),setTimeout(()=>{F(),e()},500)):f("manual")}catch(D){_o.error("Erreur scan code-barres:",D),u(D.message||"Erreur lors du scan"),f("error")}finally{o(!1)}},[n,e]),F=W.useCallback(()=>{Do(),o(!1),f("idle"),u(null),b(null),E(10)},[]),M=W.useCallback(async()=>{f("manual"),await T()},[T]);return W.useEffect(()=>()=>{F()},[F]),t?x.jsx("div",{className:"fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm",children:x.jsxs("div",{className:"relative w-full max-w-2xl mx-4 bg-slate-900 rounded-xl border border-slate-700 shadow-2xl",children:[x.jsxs("div",{className:"flex items-center justify-between p-4 border-b border-slate-700",children:[x.jsxs("h3",{className:"text-lg font-semibold text-white flex items-center gap-2",children:[x.jsx(zn,{size:20,className:"text-blue-400"}),"Scanner un Code-Barres"]}),x.jsx("button",{onClick:()=>{F(),e()},className:"text-slate-400 hover:text-white transition-colors",children:x.jsx(yr,{size:20})})]}),x.jsxs("div",{className:"p-6",children:[x.jsxs("div",{className:"relative bg-black rounded-lg overflow-hidden mb-4",style:{aspectRatio:"16/9"},children:[x.jsx("video",{ref:s,className:"w-full h-full object-cover",autoPlay:!0,playsInline:!0,muted:!0}),x.jsx("canvas",{ref:r,className:"absolute inset-0 pointer-events-none"}),l==="scanning"&&x.jsx("div",{className:"absolute inset-0 flex items-center justify-center bg-black/50",children:x.jsxs("div",{className:"text-center text-white",children:[x.jsx(vn,{className:"animate-spin mx-auto mb-2",size:32}),x.jsx("p",{className:"text-sm",children:"Scan en cours..."}),x.jsx("p",{className:"text-xs text-slate-400 mt-1",children:N>0?`${N}s restantes`:"Timeout..."})]})}),l==="detected"&&g&&x.jsx("div",{className:"absolute inset-0 flex items-center justify-center bg-green-500/20",children:x.jsxs("div",{className:"text-center text-white",children:[x.jsx(ks,{className:"mx-auto mb-2",size:32}),x.jsx("p",{className:"text-sm font-semibold",children:"Code détecté !"}),x.jsx("p",{className:"text-xs text-slate-300 mt-1",children:g})]})}),l==="error"&&x.jsx("div",{className:"absolute inset-0 flex items-center justify-center bg-red-500/20",children:x.jsxs("div",{className:"text-center text-white",children:[x.jsx(Ss,{className:"mx-auto mb-2",size:32}),x.jsx("p",{className:"text-sm",children:i||"Erreur lors du scan"})]})})]}),x.jsx("div",{className:"mb-4 text-sm text-slate-400",children:x.jsxs("p",{className:"mb-2",children:[l==="scanning"&&"Pointez la caméra vers le code-barres du produit",l==="idle"&&'Cliquez sur "Démarrer le scan" pour commencer',l==="detected"&&"Produit détecté, recherche en cours...",l==="error"&&"Une erreur est survenue. Essayez la saisie manuelle.",l==="manual"&&"Scan automatique échoué. Utilisez la saisie manuelle ci-dessous."]})}),x.jsxs("div",{className:"flex items-center gap-3",children:[l==="idle"&&x.jsxs("button",{onClick:T,className:"flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors",children:[x.jsx(zn,{size:18}),"Démarrer le Scan"]}),l==="scanning"&&x.jsxs("button",{onClick:F,className:"flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors",children:[x.jsx(yr,{size:18}),"Arrêter"]}),(l==="error"||l==="manual")&&x.jsxs(x.Fragment,{children:[x.jsxs("button",{onClick:M,className:"flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-medium transition-colors",children:[x.jsx(gv,{size:18}),"Saisie Manuelle"]}),x.jsxs("button",{onClick:T,className:"flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors",children:[x.jsx(zn,{size:18}),"Réessayer"]})]}),x.jsx("button",{onClick:()=>{F(),e()},className:"px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors",children:"Annuler"})]}),x.jsxs("div",{className:"mt-4 p-3 bg-slate-800/50 rounded-lg text-xs text-slate-400",children:[x.jsxs("p",{className:"mb-1",children:["💡 ",x.jsx("strong",{children:"Astuce :"})]}),x.jsxs("ul",{className:"list-disc list-inside space-y-1 ml-2",children:[x.jsx("li",{children:"Assurez-vous que le code-barres soit bien éclairé"}),x.jsx("li",{children:"Maintenez la caméra à environ 15-20 cm du code-barres"}),x.jsx("li",{children:"Si le scan échoue, utilisez la saisie manuelle"})]})]})]})]})}):null},Ke=pt.module("nutritionVoiceInput"),hh=()=>typeof window<"u"&&("SpeechRecognition"in window||"webkitSpeechRecognition"in window),Uv=(n={})=>{if(!hh())return Ke.warn("[createSpeechRecognition] Web Speech API non supporté"),null;const{lang:e="fr-FR",continuous:t=!1,interimResults:s=!1,maxAlternatives:r=1}=n;try{const a=window.SpeechRecognition||window.webkitSpeechRecognition,o=new a;return o.lang=e,o.continuous=t,o.interimResults=s,o.maxAlternatives=r,Ke.debug("[createSpeechRecognition] Instance créée",{lang:e,continuous:t,interimResults:s}),o}catch(a){return Ke.error("[createSpeechRecognition] Erreur création instance:",a),null}},Vv=n=>n.toLowerCase().trim().replace(/\bgrammes?\b/gi,"g").replace(/\bgramme\b/gi,"g").replace(/\bmillilitres?\b/gi,"ml").replace(/\bmillilitre\b/gi,"ml").replace(/\bmilligrammes?\b/gi,"mg").replace(/\bkilogrammes?\b/gi,"kg").replace(/\bde\s+/gi," ").replace(/\bdu\s+/gi," ").replace(/\bdes\s+/gi," ").replace(/\s+/g," "),Wv=n=>{if(!n||typeof n!="string")return Ke.warn("[parseMealFromSpeech] Texte invalide:",n),[];const e=Vv(n);Ke.debug("[parseMealFromSpeech] Texte normalisé",{original:n,normalized:e});const t=[/(\d+(?:[,.]\d+)?)\s*(g|ml|mg|kg|grammes?|millilitres?|milligrammes?|kilogrammes?)?\s+([a-zàâäéèêëïîôùûüç\s]+)/gi,/(\d+(?:[,.]\d+)?)\s+([a-zàâäéèêëïîôùûüç\s]+)/gi],s=[],r=new Set;for(const a of t){let o;for(a.lastIndex=0;(o=a.exec(e))!==null;){const i=o.index,u=i+o[0].length,l=`${i}-${u}`;if(r.has(l))continue;r.add(l);const f=o[1].replace(",",".");let g=parseFloat(f);if(isNaN(g)||g<=0){Ke.warn("[parseMealFromSpeech] Quantité invalide:",f);continue}let b="g";if(o[2]){const T=o[2].toLowerCase();T==="ml"||T==="millilitres"||T==="millilitre"?b="ml":T==="mg"||T==="milligrammes"||T==="milligramme"?b="mg":((T==="kg"||T==="kilogrammes"||T==="kilogramme")&&(g=g*1e3),b="g")}const N=(o[3]||o[2]||"").trim().replace(/\b(et|avec|plus|ainsi)\b/gi,"").replace(/\s+/g," ").trim();if(!N||N.length<2){Ke.warn("[parseMealFromSpeech] Nom aliment invalide:",N);continue}let E=g,I=b;b==="mg"&&g>=1e3&&(E=g/1e3,I="g"),s.push({quantity:E,unit:I,name:N}),Ke.debug("[parseMealFromSpeech] Aliment parsé",{original:o[0],quantity:E,unit:I,name:N})}}if(s.length===0&&e.length>0){const o=/(\d+(?:[,.]\d+)?)\s+([a-zàâäéèêëïîôùûüç]+(?:\s+[a-zàâäéèêëïîôùûüç]+)*)/gi.exec(e);if(o){const i=o[1].replace(",","."),u=parseFloat(i),l=o[2].trim();!isNaN(u)&&u>0&&l.length>=2&&(s.push({quantity:u,unit:"g",name:l}),Ke.debug("[parseMealFromSpeech] Aliment parsé (fallback)",{quantity:u,name:l}))}}return Ke.debug("[parseMealFromSpeech] Résultat final",{original:n,foodsFound:s.length,foods:s}),s},qv=async n=>{try{const e=await Ni();if(!e||e.length===0)return null;const t=e.find(r=>r.name&&r.name.toLowerCase()===n.toLowerCase());if(t)return Ke.debug("[searchInFavorites] Match exact trouvé",{name:n,food:t.name}),t;const s=e.find(r=>r.name&&(r.name.toLowerCase().includes(n.toLowerCase())||n.toLowerCase().includes(r.name.toLowerCase())));return s?(Ke.debug("[searchInFavorites] Match partiel trouvé",{name:n,food:s.name}),s):null}catch(e){return Ke.error("[searchInFavorites] Erreur recherche favoris:",e),null}},Gv=async n=>{var t,s,r,a;if(!Array.isArray(n)||n.length===0)return Ke.warn("[searchFoodsFromVoice] Liste aliments vide"),[];Ke.debug("[searchFoodsFromVoice] Recherche aliments",{count:n.length});const e=[];for(const o of n)try{let i=await qv(o.name);if(!i){Ke.debug("[searchFoodsFromVoice] Recherche OpenFoodFacts",{name:o.name});const u=await Ti(o.name,{searchInFavorites:async l=>[]});u&&Array.isArray(u)&&u.length>0?i=u[0]:i=null}if(i){const u={id:i.id||`voice_${Date.now()}_${Math.random()}`,name:i.name||o.name,source:i.source||"voice",sourceId:i.sourceId||i.id,caloriesPer100:((t=i.nutritionPer100)==null?void 0:t.calories)||i.caloriesPer100||0,proteinPer100:((s=i.nutritionPer100)==null?void 0:s.protein)||i.proteinPer100||0,carbsPer100:((r=i.nutritionPer100)==null?void 0:r.carbs)||i.carbsPer100||0,fatPer100:((a=i.nutritionPer100)==null?void 0:a.fat)||i.fatPer100||0,quantity:o.quantity,unit:o.unit,nutriScore:i.nutriScore||null,imageUrl:i.imageUrl||null};e.push(u),Ke.debug("[searchFoodsFromVoice] Aliment trouvé",{originalName:o.name,foundName:u.name,quantity:o.quantity,unit:o.unit,source:u.source})}else Ke.warn("[searchFoodsFromVoice] Aliment non trouvé",{name:o.name}),e.push({id:`voice_notfound_${Date.now()}_${Math.random()}`,name:o.name,source:"voice",caloriesPer100:0,proteinPer100:0,carbsPer100:0,fatPer100:0,quantity:o.quantity,unit:o.unit,needsManualInput:!0})}catch(i){Ke.error("[searchFoodsFromVoice] Erreur recherche aliment",{food:o,error:i.message}),e.push({id:`voice_error_${Date.now()}_${Math.random()}`,name:o.name,source:"voice",caloriesPer100:0,proteinPer100:0,carbsPer100:0,fatPer100:0,quantity:o.quantity,unit:o.unit,needsManualInput:!0,error:i.message})}return Ke.debug("[searchFoodsFromVoice] Résultat final",{searched:n.length,found:e.filter(o=>!o.needsManualInput).length,notFound:e.filter(o=>o.needsManualInput).length,results:e}),e},Hv=n=>({"no-speech":"Aucune parole détectée. Veuillez réessayer.","audio-capture":"Impossible d'accéder au micro. Vérifiez vos permissions.","not-allowed":"Permission micro refusée. Veuillez autoriser l'accès au micro.",network:"Erreur réseau. Vérifiez votre connexion Internet.",aborted:"Reconnaissance vocale annulée.","service-not-allowed":"Service de reconnaissance vocale non disponible.","bad-grammar":"Erreur de grammaire (peut être ignoré).","language-not-supported":"Langue non supportée."})[n]||`Erreur reconnaissance vocale: ${n}`,ot=pt.module("useNutritionVoiceInput"),Kv=(n={})=>{const{lang:e="fr-FR",onFoodsParsed:t=null,autoSearch:s=!0}=n,[r,a]=W.useState(!1),[o,i]=W.useState(""),[u,l]=W.useState([]),[f,g]=W.useState([]),[b,N]=W.useState(!1),[E,I]=W.useState(null),[T,F]=W.useState(!1),M=W.useRef(null),D=W.useRef(null),C=W.useRef(!1);W.useEffect(()=>{const Z=hh();F(Z),Z||(ot.warn("[useNutritionVoiceInput] Web Speech API non supporté"),I("Reconnaissance vocale non supportée par votre navigateur"))},[]),W.useEffect(()=>()=>{if(M.current){try{M.current.stop(),M.current.abort()}catch{}M.current=null}D.current&&(clearTimeout(D.current),D.current=null)},[]);const U=W.useCallback(()=>{if(!T){ot.warn("[startListening] Web Speech API non supporté"),I("Reconnaissance vocale non supportée");return}if(C.current||D.current){ot.debug("[startListening] Déjà en cours ou timeout actif");return}D.current=setTimeout(()=>{D.current=null;try{if(!M.current){if(M.current=Uv({lang:e,continuous:!1,interimResults:!1,maxAlternatives:1}),!M.current)throw new Error("Impossible de créer instance SpeechRecognition");M.current.onstart=()=>{ot.debug("[startListening] Reconnaissance démarrée"),a(!0),C.current=!0,I(null),i("")},M.current.onresult=async Z=>{try{const V=Z.results[0][0].transcript;ot.debug("[startListening] Transcript reçu",{transcript:V}),i(V);const Y=Wv(V);if(l(Y),ot.debug("[startListening] Aliments parsés",{count:Y.length,foods:Y}),s&&Y.length>0){N(!0);try{const q=await Gv(Y);g(q),ot.debug("[startListening] Aliments recherchés",{count:q.length,found:q.filter(H=>!H.needsManualInput).length}),t&&t({foods:q,transcript:V,parsedFoods:Y})}catch(q){ot.error("[startListening] Erreur recherche aliments:",q),I("Erreur lors de la recherche des aliments"),t&&t({foods:Y.map(H=>({id:`voice_${Date.now()}_${Math.random()}`,name:H.name,source:"voice",quantity:H.quantity,unit:H.unit,caloriesPer100:0,proteinPer100:0,carbsPer100:0,fatPer100:0,needsManualInput:!0})),transcript:V,parsedFoods:Y})}finally{N(!1)}}else t&&Y.length>0&&t({foods:Y.map(q=>({id:`voice_${Date.now()}_${Math.random()}`,name:q.name,source:"voice",quantity:q.quantity,unit:q.unit,caloriesPer100:0,proteinPer100:0,carbsPer100:0,fatPer100:0,needsManualInput:!0})),transcript:V,parsedFoods:Y});G()}catch(se){ot.error("[startListening] Erreur parsing:",se),I("Erreur lors du traitement du texte"),G()}},M.current.onerror=Z=>{const se=Z.error,V=Hv(se);ot.warn("[startListening] Erreur reconnaissance",{error:se,message:V}),I(V),a(!1),C.current=!1,se!=="no-speech"&&G()},M.current.onend=()=>{ot.debug("[startListening] Reconnaissance terminée"),a(!1),C.current=!1}}M.current.start(),ot.debug("[startListening] Demande de démarrage envoyée")}catch(Z){ot.error("[startListening] Erreur démarrage:",Z),I(Z.message||"Erreur lors du démarrage de la reconnaissance vocale"),a(!1),C.current=!1,D.current=null}},300)},[T,e,s,t]),G=W.useCallback(()=>{if(D.current&&(clearTimeout(D.current),D.current=null),M.current&&C.current)try{M.current.stop(),M.current.abort()}catch(Z){ot.debug("[stopListening] Erreur arrêt (ignorée):",Z)}a(!1),C.current=!1,ot.debug("[stopListening] Reconnaissance arrêtée")},[]),ee=W.useCallback(()=>{i(""),l([]),g([]),I(null),ot.debug("[clearTranscript] Transcript réinitialisé")},[]),re=W.useCallback(()=>{if(G(),ee(),M.current){try{M.current.stop(),M.current.abort()}catch{}M.current=null}ot.debug("[reset] État réinitialisé complètement")},[G,ee]);return{isListening:r,transcript:o,parsedFoods:u,searchedFoods:f,searching:b,error:E,isSupported:T,startListening:U,stopListening:G,clearTranscript:ee,reset:re}},Or=pt.module("VoiceInput"),Ro=({onFoodsSelected:n,autoSearch:e=!0,lang:t="fr-FR",variant:s="button"})=>{const{showSuccess:r,showError:a,showWarning:o}=ns(),{isListening:i,transcript:u,parsedFoods:l,searchedFoods:f,searching:g,error:b,isSupported:N,startListening:E,stopListening:I,clearTranscript:T,reset:F}=Kv({lang:t,autoSearch:e,onFoodsParsed:null}),[M,D]=W.useState(!1),[C,U]=W.useState([]),[G,ee]=W.useState(null);W.useEffect(()=>{if(f.length>0)U(f),D(!0),Or.debug("[VoiceInput] Aliments trouvés, ouverture modal",{count:f.length});else if(l.length>0&&!e){const te=l.map(ce=>({id:`voice_${Date.now()}_${Math.random()}`,name:ce.name,source:"voice",quantity:ce.quantity,unit:ce.unit,caloriesPer100:0,proteinPer100:0,carbsPer100:0,fatPer100:0,needsManualInput:!0}));U(te),D(!0)}},[f,l,e]),W.useEffect(()=>{b&&(Or.warn("[VoiceInput] Erreur:",b),b.includes("Aucune parole détectée")?o("Aucune parole détectée","Parlez plus fort ou vérifiez votre micro"):b.includes("Permission micro")?a("Permission micro refusée","Veuillez autoriser l'accès au micro dans les paramètres du navigateur"):b.includes("non supportée")||a("Erreur reconnaissance vocale",b))},[b,a,o]);const re=W.useCallback(()=>{if(!N){a("Reconnaissance vocale non supportée","Votre navigateur ne supporte pas la reconnaissance vocale");return}T(),U([]),D(!1),E(),Or.debug("[VoiceInput] Démarrage enregistrement")},[N,E,T,a]),Z=W.useCallback(()=>{I(),Or.debug("[VoiceInput] Arrêt enregistrement")},[I]),se=W.useCallback(()=>{if(C.length===0){o("Aucun aliment à ajouter","Veuillez sélectionner ou ajouter des aliments");return}const te=C.filter(ce=>ce.name&&ce.name.trim().length>0);if(te.length===0){o("Aliments invalides","Veuillez renseigner le nom de tous les aliments");return}Or.debug("[VoiceInput] Confirmation aliments",{count:te.length}),n&&n(te),F(),D(!1),U([]),ee(null),r("Aliments ajoutés",`${te.length} aliment(s) ajouté(s) avec succès`)},[C,n,F,r,o]),V=W.useCallback(()=>{F(),D(!1),U([]),ee(null),Or.debug("[VoiceInput] Annulation")},[F]),Y=W.useCallback(te=>{ee(te)},[]),q=W.useCallback((te,ce,ge)=>{U(he=>he.map(($e,Oe)=>Oe===te?{...$e,[ce]:ge}:$e)),ee(null)},[]),H=W.useCallback(te=>{U(ce=>ce.filter((ge,he)=>he!==te)),ee(null)},[]);if(!N)return null;const ae=()=>{const te=x.jsx(x.Fragment,{children:i?x.jsxs(x.Fragment,{children:[x.jsxs("div",{className:"relative",children:[x.jsx(ya,{size:s==="icon"?18:20,className:"animate-pulse"}),x.jsx("div",{className:"absolute inset-0 rounded-full bg-red-500/20 animate-ping"})]}),s!=="icon"&&x.jsx("span",{children:g?"Recherche...":"Enregistrement..."})]}):x.jsxs(x.Fragment,{children:[x.jsx(ya,{size:s==="icon"?18:20}),s!=="icon"&&x.jsx("span",{children:"Parler"})]})});return s==="icon"?x.jsx(ze,{onClick:i?Z:re,variant:i?"danger":"outline",size:"sm",className:"flex items-center gap-2",title:i?"Arrêter l'enregistrement":"Saisir par la voix",children:te}):s==="full"?x.jsxs(ze,{onClick:i?Z:re,variant:i?"danger":"primary",size:"md",className:"w-full flex items-center justify-center gap-2",disabled:g,children:[te,g&&x.jsx(vn,{size:16,className:"animate-spin"})]}):x.jsxs(ze,{onClick:i?Z:re,variant:i?"danger":"outline",size:"sm",className:"flex items-center gap-2",disabled:g,children:[te,g&&x.jsx(vn,{size:16,className:"animate-spin"})]})};return x.jsxs(x.Fragment,{children:[ae(),x.jsx(Gr,{isOpen:M,onClose:V,title:"Confirmer les aliments (saisie vocale)",size:"lg",children:x.jsxs("div",{className:"p-6 space-y-4",children:[u&&x.jsx("div",{className:"p-3 bg-slate-800/50 rounded-lg border border-slate-700",children:x.jsxs("div",{className:"flex items-start gap-2",children:[x.jsx(ya,{size:16,className:"text-blue-400 mt-0.5 flex-shrink-0"}),x.jsxs("div",{className:"flex-1",children:[x.jsx("p",{className:"text-xs text-slate-400 mb-1",children:"Ce que vous avez dit :"}),x.jsxs("p",{className:"text-sm text-slate-200 italic",children:['"',u,'"']})]})]})}),g&&x.jsxs("div",{className:"flex items-center justify-center gap-2 p-4 bg-blue-900/20 rounded-lg border border-blue-700/30",children:[x.jsx(vn,{size:20,className:"animate-spin text-blue-400"}),x.jsx("span",{className:"text-sm text-slate-300",children:"Recherche des aliments en cours..."})]}),C.length>0&&!g&&x.jsxs("div",{className:"space-y-3",children:[x.jsxs("p",{className:"text-sm text-slate-400",children:[C.length," aliment(s) détecté(s). Vérifiez et modifiez si nécessaire :"]}),x.jsx("div",{className:"space-y-2 max-h-96 overflow-y-auto",children:C.map((te,ce)=>{const ge=G===ce,he=te.needsManualInput||!te.caloriesPer100;return x.jsx("div",{className:`p-4 rounded-lg border ${he?"bg-yellow-900/20 border-yellow-700/50":"border border-[#0F4C5C]/50 bg-black"}`,children:ge?x.jsxs("div",{className:"space-y-3",children:[x.jsxs("div",{children:[x.jsx("label",{className:"block text-xs text-slate-400 mb-1",children:"Nom de l'aliment"}),x.jsx(kt,{type:"text",value:te.name||"",onChange:$e=>q(ce,"name",$e.target.value),className:"bg-slate-900 border-slate-600 text-white text-sm",placeholder:"Ex: Poulet grillé"})]}),x.jsxs("div",{className:"grid grid-cols-3 gap-2",children:[x.jsxs("div",{className:"col-span-2",children:[x.jsx("label",{className:"block text-xs text-slate-400 mb-1",children:"Quantité"}),x.jsx(kt,{type:"number",value:te.quantity||0,onChange:$e=>q(ce,"quantity",parseFloat($e.target.value)||0),min:"0",step:"0.1",className:"bg-slate-900 border-slate-600 text-white text-sm"})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-xs text-slate-400 mb-1",children:"Unité"}),x.jsxs("select",{value:te.unit||"g",onChange:$e=>q(ce,"unit",$e.target.value),className:"w-full px-2 py-2 bg-slate-900 border border-slate-600 rounded text-white text-sm",children:[x.jsx("option",{value:"g",children:"g"}),x.jsx("option",{value:"ml",children:"ml"}),x.jsx("option",{value:"mg",children:"mg"}),x.jsx("option",{value:"kg",children:"kg"})]})]})]}),x.jsx("div",{className:"flex items-center gap-2 pt-2",children:x.jsxs(ze,{onClick:()=>ee(null),variant:"outline",size:"sm",className:"flex items-center gap-1",children:[x.jsx(ks,{size:14}),"Valider"]})})]}):x.jsx("div",{className:"space-y-2",children:x.jsxs("div",{className:"flex items-start justify-between gap-3",children:[x.jsxs("div",{className:"flex-1",children:[x.jsxs("div",{className:"flex items-center gap-2 mb-1",children:[x.jsx("h4",{className:"font-semibold text-white text-sm",children:te.name||"Aliment sans nom"}),he&&x.jsx("span",{className:"px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded",children:"Recherche manuelle"}),te.nutriScore&&x.jsxs("span",{className:`px-2 py-0.5 rounded text-xs font-semibold ${te.nutriScore==="A"?"bg-green-500/20 text-green-400":te.nutriScore==="B"?"bg-blue-500/20 text-blue-400":te.nutriScore==="C"?"bg-yellow-500/20 text-yellow-400":te.nutriScore==="D"?"bg-orange-500/20 text-orange-400":"bg-red-500/20 text-red-400"}`,children:["Nutri-Score ",te.nutriScore]})]}),x.jsxs("div",{className:"text-sm text-slate-400",children:[te.quantity," ",te.unit||"g"]}),!he&&te.caloriesPer100>0&&x.jsxs("div",{className:"text-xs text-slate-500 mt-1",children:["~",Math.round(te.caloriesPer100*te.quantity/100)," kcal • P: ",(te.proteinPer100*te.quantity/100).toFixed(1),"g • C: ",(te.carbsPer100*te.quantity/100).toFixed(1),"g • L: ",(te.fatPer100*te.quantity/100).toFixed(1),"g"]}),he&&x.jsxs("div",{className:"text-xs text-yellow-400 mt-1 flex items-center gap-1",children:[x.jsx(Ss,{size:12}),"Recherchez cet aliment manuellement pour obtenir les valeurs nutritionnelles"]})]}),x.jsxs("div",{className:"flex items-center gap-1",children:[x.jsx(ze,{onClick:()=>Y(ce),variant:"ghost",size:"sm",className:"p-1",title:"Modifier",children:x.jsx(Va,{size:14})}),x.jsx(ze,{onClick:()=>H(ce),variant:"ghost",size:"sm",className:"p-1 text-red-400 hover:text-red-300",title:"Supprimer",children:x.jsx(Ba,{size:14})})]})]})})},te.id||ce)})})]}),C.length===0&&!g&&u&&x.jsxs("div",{className:"p-4 bg-slate-800/50 rounded-lg border border-slate-700 text-center",children:[x.jsx(Ss,{size:24,className:"text-yellow-400 mx-auto mb-2"}),x.jsx("p",{className:"text-sm text-slate-300 mb-1",children:"Aucun aliment détecté"}),x.jsx("p",{className:"text-xs text-slate-400",children:'Essayez de reformuler : "150 grammes de poulet et 200 grammes de riz"'})]}),x.jsxs("div",{className:"flex items-center justify-end gap-3 pt-4 border-t border-slate-700",children:[x.jsx(ze,{onClick:V,variant:"outline",className:"text-slate-300 hover:text-white",children:"Annuler"}),x.jsxs(ze,{onClick:se,variant:"primary",disabled:C.length===0||g,className:"flex items-center gap-2",children:[x.jsx(ks,{size:16}),"Ajouter ",C.length>0&&`(${C.length})`]})]})]})})]})},fn=pt.module("FoodSearch"),ko=new Set(["manual","openfoodfacts","usda","favorite","unknown","custom","voice"]),Xv=W.memo(({onFoodSelected:n,onClose:e})=>{const t=_i(),[s,r]=W.useState(""),[a,o]=W.useState([]),[i,u]=W.useState(!1),[l,f]=W.useState(null),[g,b]=W.useState(-1),[N,E]=W.useState(!1),[I,T]=W.useState([]),[F,M]=W.useState(!1),D=W.useRef("");W.useEffect(()=>{(async()=>{try{const Y=await Ni({});T(Y),M(!0)}catch(Y){fn.warn("Erreur chargement favoris pour cache:",Y),M(!0)}})()},[]);const C=W.useCallback(async V=>{D.current=V;const Y=V;u(!0),f(null),o([]);try{const H=I.filter(te=>te.name.toLowerCase().includes(V.toLowerCase()));if(D.current!==Y){u(!1);return}if(H.length>0){const te=H.map(ce=>({id:ce.id,name:ce.name,brand:ce.brand||"",nutritionPer100:{calories:ce.caloriesPer100||0,protein:ce.proteinPer100||0,carbs:ce.carbsPer100||0,fat:ce.fatPer100||0,fiber:ce.fiberPer100||0,sugar:ce.sugarPer100||0,sodium:ce.sodiumPer100||0},source:"favorite",sourceId:ce.id,isFavorite:!0}));D.current===Y&&o(te),u(!1);return}const ae=await Ti(V,{searchInFavorites:async te=>I.filter(ce=>ce.name.toLowerCase().includes(te.toLowerCase())),searchUSDA:async te=>{try{return await jv(te,{useCache:!0})}catch(ce){return fn.warn("Erreur recherche USDA:",ce),[]}}});if(D.current!==Y){u(!1);return}ae&&ae.length>0?o(ae):f("Aucun aliment trouvé. Essayez un autre terme de recherche.")}catch(q){if(D.current!==Y){u(!1);return}fn.error("Erreur recherche aliments:",q),f("Erreur lors de la recherche. Veuillez réessayer.")}finally{D.current===Y&&u(!1)}},[I]),{debouncedCallback:U,isPending:G,cancel:ee}=tv(V=>{V.trim().length>=2?C(V.trim()):(o([]),f(null),u(!1))},500,[C]);W.useEffect(()=>{if(s.trim().length<2){o([]),f(null),u(!1),ee(),D.current="";return}U(s)},[s,U,ee]);const re=W.useCallback(V=>{if(!V||!V.nutritionPer100)return;const Y=V.source&&ko.has(V.source)?V.source:"unknown",q={id:`food_${Date.now()}_${Math.random()}`,name:V.name,quantity:100,unit:"g",caloriesPer100:V.nutritionPer100.calories||0,proteinPer100:V.nutritionPer100.protein||0,carbsPer100:V.nutritionPer100.carbs||0,fatPer100:V.nutritionPer100.fat||0,fiberPer100:V.nutritionPer100.fiber||0,sugarPer100:V.nutritionPer100.sugar||0,sodiumPer100:V.nutritionPer100.sodium||0,source:Y,...V.sourceId!=null&&String(V.sourceId).trim()!==""?{sourceId:String(V.sourceId)}:{},brand:V.brand||"",nutriScore:V.nutriScore||null};n(q),e&&e()},[n,e]);W.useEffect(()=>{const V=Y=>{Y.key==="ArrowDown"?(Y.preventDefault(),b(q=>q<a.length-1?q+1:q)):Y.key==="ArrowUp"?(Y.preventDefault(),b(q=>q>0?q-1:-1)):Y.key==="Enter"&&g>=0&&a[g]?(Y.preventDefault(),re(a[g])):Y.key==="Escape"&&e&&e()};return window.addEventListener("keydown",V),()=>window.removeEventListener("keydown",V)},[g,a,re,e]),W.useEffect(()=>{b(-1)},[a]);const Z=W.useCallback(V=>{var ae,te,ce,ge,he,$e,Oe;if(!V||!V.nutritionPer100){fn.warn("Produit scanné invalide:",V);return}const Y=V.source&&ko.has(V.source)?V.source:"openfoodfacts",q=V.sourceId??V.code,H={id:`food_${Date.now()}_${Math.random()}`,name:V.name||V.product_name||"Produit scanné",quantity:100,unit:"g",caloriesPer100:((ae=V.nutritionPer100)==null?void 0:ae.calories)||0,proteinPer100:((te=V.nutritionPer100)==null?void 0:te.protein)||0,carbsPer100:((ce=V.nutritionPer100)==null?void 0:ce.carbs)||0,fatPer100:((ge=V.nutritionPer100)==null?void 0:ge.fat)||0,fiberPer100:((he=V.nutritionPer100)==null?void 0:he.fiber)||0,sugarPer100:(($e=V.nutritionPer100)==null?void 0:$e.sugar)||0,sodiumPer100:((Oe=V.nutritionPer100)==null?void 0:Oe.sodium)||0,source:Y,...q!=null&&String(q).trim()!==""?{sourceId:String(q)}:{},brand:V.brand||V.brands||"",nutriScore:V.nutriScore||V.nutriscore_grade||null};fn.debug("Produit scanné sélectionné:",H),n(H),E(!1),e&&e()},[n,e]),se=W.useCallback(V=>{var Y;if(!Array.isArray(V)||V.length===0){fn.warn("[FoodSearch] Aliments voix vides ou invalides");return}if(fn.debug("[FoodSearch] Aliments sélectionnés depuis voix",{count:V.length}),V.length===1&&V[0]&&!V[0].needsManualInput&&V[0].caloriesPer100>0){const q=V[0],H=q.source&&ko.has(q.source)?q.source:"voice",ae={id:q.id||`food_${Date.now()}_${Math.random()}`,name:q.name,quantity:q.quantity||100,unit:q.unit||"g",caloriesPer100:q.caloriesPer100||0,proteinPer100:q.proteinPer100||0,carbsPer100:q.carbsPer100||0,fatPer100:q.fatPer100||0,fiberPer100:q.fiberPer100||0,sugarPer100:q.sugarPer100||0,sodiumPer100:q.sodiumPer100||0,source:H,...q.sourceId!=null&&String(q.sourceId).trim()!==""?{sourceId:String(q.sourceId)}:{},brand:q.brand||"",nutriScore:q.nutriScore||null};fn.debug("[FoodSearch] Ajout direct aliment voix",ae),n(ae),e&&e()}else{const q=((Y=V[0])==null?void 0:Y.name)||"";q&&(fn.debug("[FoodSearch] Mise à jour recherche avec:",q),r(q),V.length>1&&f(`Plusieurs aliments détectés. Recherche du premier : "${q}"`))}},[n,e]);return x.jsxs("div",{className:"space-y-4",children:[x.jsxs("div",{className:"relative flex items-center gap-2",children:[x.jsxs("div",{className:"relative flex-1",children:[x.jsx(_a,{className:"absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400",size:20}),x.jsx("input",{type:"text",value:s,onChange:V=>r(V.target.value),placeholder:t("nutrition.tooltips.foodSearch.placeholder"),className:"w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent",autoFocus:!0}),s&&x.jsx("button",{onClick:()=>{r(""),o([]),f(null),ee(),D.current=""},className:"absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white",children:x.jsx(yr,{size:18})})]}),x.jsxs("button",{type:"button",onClick:()=>E(!0),className:"gradient-button-premium gradient-button-premium-md rounded-lg flex items-center justify-center gap-2",title:t("nutrition.tooltips.foodSearch.scanBarcode"),children:[x.jsx(zn,{size:18}),x.jsx("span",{className:"hidden sm:inline",children:"Scanner"})]}),x.jsx(Ro,{onFoodsSelected:se,autoSearch:!0,lang:"fr-FR",variant:"icon"})]}),(i||G)&&x.jsxs("div",{className:"flex items-center justify-center py-8",children:[x.jsx(vn,{className:"animate-spin text-blue-400",size:24}),x.jsx("span",{className:"ml-3 text-slate-400",children:"Recherche en cours..."})]}),l&&!i&&!G&&x.jsxs("div",{className:"flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400",children:[x.jsx(Ss,{size:18}),x.jsx("span",{className:"text-sm",children:l})]}),!i&&!G&&!l&&a.length>0&&x.jsx("div",{className:"space-y-2 max-h-96 overflow-y-auto",children:a.map((V,Y)=>x.jsx(Yv,{product:V,isSelected:Y===g,onClick:()=>re(V)},`${V.source}_${V.sourceId||V.id}`))}),!i&&!G&&!l&&s.length>=2&&a.length===0&&x.jsxs("div",{className:"text-center py-8 text-slate-400",children:[x.jsxs("p",{children:['Aucun résultat pour "',s,'"']}),x.jsx("p",{className:"text-sm mt-2",children:"Essayez un autre terme de recherche"})]}),!i&&!G&&!l&&s.length<2&&x.jsxs("div",{className:"text-center py-8 text-slate-500 text-sm",children:[x.jsx("p",{children:"Commencez à taper pour rechercher un aliment"}),x.jsx("p",{className:"mt-2",children:"Recherche dans OpenFoodFacts et USDA"}),x.jsxs("p",{className:"mt-2 text-xs",children:["ou utilisez le bouton ",x.jsx(ya,{size:14,className:"inline mx-1"})," pour la saisie vocale ou le bouton ",x.jsx(zn,{size:14,className:"inline mx-1"})," pour scanner un code-barres"]})]}),x.jsx(Bv,{isOpen:N,onClose:()=>E(!1),onProductScanned:Z})]})},(n,e)=>n.onFoodSelected===e.onFoodSelected&&n.onClose===e.onClose),Yv=W.memo(({product:n,isSelected:e,onClick:t})=>{var i,u,l;const s=n.nutritionPer100||{},r=f=>{if(!f)return"bg-slate-600";const g=f.toUpperCase();return g==="A"?"bg-green-500":g==="B"?"bg-green-400":g==="C"?"bg-yellow-400":g==="D"?"bg-orange-500":g==="E"?"bg-red-500":"bg-slate-600"},o=(f=>f==="favorite"||n.isFavorite?{label:"⭐ Favori",color:"bg-yellow-500/20 text-yellow-400 border-yellow-500/30"}:f==="openfoodfacts"?{label:"OFF",color:"bg-blue-500/20 text-blue-400 border-blue-500/30"}:f==="usda"?{label:"USDA",color:"bg-green-500/20 text-green-400 border-green-500/30"}:{label:f||"?",color:"bg-slate-500/20 text-slate-400 border-slate-500/30"})(n.source);return x.jsx("button",{type:"button",onClick:t,className:`w-full text-left p-4 rounded-lg border transition-all ${e?"bg-blue-600/20 border-blue-500 ring-2 ring-blue-500":"border border-[#0F4C5C]/50 bg-black hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/10"}`,children:x.jsx("div",{className:"flex items-start justify-between gap-3",children:x.jsxs("div",{className:"flex-1 min-w-0",children:[x.jsxs("div",{className:"flex items-center gap-2 mb-1",children:[x.jsx("h4",{className:"font-medium text-white truncate",children:n.name}),n.brand&&x.jsxs("span",{className:"text-xs text-slate-400 truncate",children:["(",n.brand,")"]})]}),x.jsxs("div",{className:"flex items-center gap-2 mb-2",children:[x.jsx("span",{className:`text-xs px-2 py-0.5 rounded border ${o.color}`,children:o.label}),n.nutriScore&&x.jsxs("span",{className:`text-xs font-bold px-2 py-0.5 rounded text-white ${r(n.nutriScore)}`,children:["Nutri-Score ",n.nutriScore.toUpperCase()]})]}),x.jsxs("div",{className:"flex items-center gap-4 text-xs text-slate-400",children:[x.jsxs("span",{children:["🔥 ",Math.round(s.calories||0)," kcal"]}),x.jsxs("span",{children:["🥩 ",((i=s.protein)==null?void 0:i.toFixed(1))||0,"g protéines"]}),x.jsxs("span",{children:["🍞 ",((u=s.carbs)==null?void 0:u.toFixed(1))||0,"g glucides"]}),x.jsxs("span",{children:["🧈 ",((l=s.fat)==null?void 0:l.toFixed(1))||0,"g lipides"]})]})]})})})},(n,e)=>{var t,s;return((t=n.product)==null?void 0:t.id)===((s=e.product)==null?void 0:s.id)&&n.isSelected===e.isSelected&&n.onClick===e.onClick});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Zv=1e-7,Jv=1e-4;class Qv{constructor(e,t){this.backend=e,this.dataMover=t,this.data=new WeakMap,this.dataIdsCount=0}get(e){return this.data.has(e)||this.dataMover.moveData(this.backend,e),this.data.get(e)}set(e,t){this.dataIdsCount++,this.data.set(e,t)}has(e){return this.data.has(e)}delete(e){return this.dataIdsCount--,this.data.delete(e)}numDataIds(){return this.dataIdsCount}}class dh{refCount(e){return wt("refCount")}incRef(e){return wt("incRef")}timerAvailable(){return!0}time(e){return wt("time")}read(e){return wt("read")}readSync(e){return wt("readSync")}readToGPU(e,t){return wt("readToGPU")}numDataIds(){return wt("numDataIds")}disposeData(e,t){return wt("disposeData")}write(e,t,s){return wt("write")}move(e,t,s,r,a){return wt("move")}createTensorFromGPUData(e,t,s){return wt("createTensorFromGPUData")}memory(){return wt("memory")}floatPrecision(){return wt("floatPrecision")}epsilon(){return this.floatPrecision()===32?Zv:Jv}dispose(){return wt("dispose")}}function wt(n){throw new Error(`'${n}' not yet implemented or not found in the registry. This kernel may not be supported by the tfjs backend you have chosen`)}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function fh(n){let e=n.length,t=0;for(;e>0;)t=Math.random()*e|0,e--,ka(n,e,t)}function ew(n,e){if(n.length!==e.length)throw new Error(`Array sizes must match to be shuffled together First array length was ${n.length}Second array length was ${e.length}`);let t=n.length,s=0;for(;t>0;)s=Math.random()*t|0,t--,ka(n,t,s),ka(e,t,s)}function Es(n,e,t){return Math.max(n,Math.min(e,t))}function tw(n){return n%2===0?n:n+1}function ka(n,e,t){const s=n[e];n[e]=n[t],n[t]=s}function nw(n){let e=0;for(let t=0;t<n.length;t++)e+=n[t];return e}function rw(n,e){const t=Math.random();return e*t+(1-t)*n}function sw(n,e){let t=0;for(let s=0;s<n.length;s++){const r=Number(n[s])-Number(e[s]);t+=r*r}return t}function O(n,e){if(!n)throw new Error(typeof e=="string"?e:e())}function mt(n,e,t=""){O(Gt(n,e),()=>t+` Shapes ${n} and ${e} must match`)}function Sr(n){O(n!=null,()=>"The input to the tensor constructor must be a non-null value.")}function Ce(n){if(n.length===0)return 1;let e=n[0];for(let t=1;t<n.length;t++)e*=n[t];return e}function aw(n){return n.length===0}function ph(n,e){if(n===e)return!0;if(n==null||e==null||n.length!==e.length)return!1;for(let t=0;t<n.length;t++)if(n[t]!==null&&e[t]!==null&&n[t]!==e[t])return!1;return!0}function Gt(n,e){if(n===e)return!0;if(n==null||e==null||n.length!==e.length)return!1;for(let t=0;t<n.length;t++)if(n[t]!==e[t])return!1;return!0}function Hr(n){return n%1===0}function ow(n){if(Math.tanh!=null)return Math.tanh(n);if(n===1/0)return 1;if(n===-1/0)return-1;{const e=Math.exp(2*n);return(e-1)/(e+1)}}function iw(n){const e=Math.ceil(Math.sqrt(n));return[e,Math.ceil(n/e)]}function uw(n){const e=new Uint32Array(n);for(let t=0;t<n;++t)e[t]=t;return fh(e),e}function Ns(n,e){return e<=n.length?n:n+" ".repeat(e-n.length)}function cw(n,e=r=>0,t,s){return new Promise((r,a)=>{let o=0;const i=()=>{if(n()){r();return}o++;const u=e(o);if(t!=null&&o>=t){a();return}s!=null?s(i,u):setTimeout(i,u)};i()})}function lw(n,e){let t=1,s=-1;for(let a=0;a<n.length;++a)if(n[a]>=0)t*=n[a];else if(n[a]===-1){if(s!==-1)throw Error(`Shapes can only have 1 implicit size. Found -1 at dim ${s} and dim ${a}`);s=a}else if(n[a]<0)throw Error(`Shapes can not be < 0. Found ${n[a]} at dim ${a}`);if(s===-1){if(e>0&&e!==t)throw Error(`Size(${e}) must match the product of shape ${n}`);return n}if(t===0)throw Error(`Cannot infer the missing size in [${n}] when there are 0 elements`);if(e%t!==0)throw Error(`The implicit shape can't be a fractional number. Got ${e} / ${t}`);const r=n.slice();return r[s]=e/t,r}function Ls(n,e){const t=e.length;return n=n==null?e.map((s,r)=>r):[].concat(n),O(n.every(s=>s>=-t&&s<t),()=>`All values in axis param must be in range [-${t}, ${t}) but got axis ${n}`),O(n.every(s=>Hr(s)),()=>`All values in axis param must be integers but got axis ${n}`),n.map(s=>s<0?t+s:s)}function mh(n,e){const t=[],s=[],r=e!=null&&Array.isArray(e)&&e.length===0,a=e==null||r?null:Ls(e,n).sort();let o=0;for(let i=0;i<n.length;++i){if(a!=null){if(a[o]===i&&n[i]!==1)throw new Error(`Can't squeeze axis ${i} since its dim '${n[i]}' is not 1`);(a[o]==null||a[o]>i)&&n[i]===1&&(t.push(n[i]),s.push(i)),a[o]<=i&&o++}n[i]!==1&&(t.push(n[i]),s.push(i))}return{newShape:t,keptDims:s}}function gh(n,e){return $i(n,e)}function $i(n,e){let t=null;if(n==null||n==="float32")t=new Float32Array(e);else if(n==="int32")t=new Int32Array(e);else if(n==="bool")t=new Uint8Array(e);else if(n==="string")t=new Array(e);else throw new Error(`Unknown data type ${n}`);return t}function yh(n,e){for(let t=0;t<n.length;t++){const s=n[t];if(isNaN(s)||!isFinite(s))throw Error(`A tensor of type ${e} being uploaded contains ${s}.`)}}function bh(n){return n==="bool"||n==="complex64"||n==="float32"||n==="int32"||n==="string"}function hw(n,e){return!(e==="complex64"||e==="float32"&&n!=="complex64"||e==="int32"&&n!=="float32"&&n!=="complex64"||e==="bool"&&n==="bool")}function Sa(n){if(n==="float32"||n==="int32")return 4;if(n==="complex64")return 8;if(n==="bool")return 1;throw new Error(`Unknown dtype ${n}`)}function vh(n){if(n==null)return 0;let e=0;return n.forEach(t=>e+=t.length),e}function Fn(n){return typeof n=="string"||n instanceof String}function wh(n){return typeof n=="boolean"}function xh(n){return typeof n=="number"}function Bs(n){return Array.isArray(n)?Bs(n[0]):n instanceof Float32Array?"float32":n instanceof Int32Array||n instanceof Uint8Array||n instanceof Uint8ClampedArray?"int32":xh(n)?"float32":Fn(n)?"string":wh(n)?"bool":"float32"}function Wn(n){return!!(n&&n.constructor&&n.call&&n.apply)}function Ea(n,e){for(let t=e;t<n;++t)if(n%t===0)return t;return n}function rs(n){const e=n.length;if(e<2)return[];const t=new Array(e-1);t[e-2]=n[e-1];for(let s=e-3;s>=0;--s)t[s]=t[s+1]*n[s+1];return t}function Nh(n,e,t,s=!1){const r=new Array;if(e.length===1){const a=e[0]*(s?2:1);for(let o=0;o<a;o++)r[o]=t[n+o]}else{const a=e[0],o=e.slice(1),i=o.reduce((u,l)=>u*l)*(s?2:1);for(let u=0;u<a;u++)r[u]=Nh(n+u*i,o,t,s)}return r}function pr(n,e,t=!1){if(n.length===0)return e[0];const s=n.reduce((r,a)=>r*a)*(t?2:1);if(s===0)return[];if(s!==e.length)throw new Error(`[${n}] does not match the input size ${e.length}${t?" for a complex tensor":""}.`);return Nh(0,n,e,t)}function dw(n,e){if(Array.isArray(n))return n;if(e==="float32")return n instanceof Float32Array?n:new Float32Array(n);if(e==="int32")return n instanceof Int32Array?n:new Int32Array(n);if(e==="bool"||e==="string")return Uint8Array.from(new Int32Array(n));throw new Error(`Unknown dtype ${e}`)}function Ii(n,e){const t=Wa(n,e);for(let s=0;s<t.length;s++)t[s]=1;return t}function Wa(n,e){if(e==null||e==="float32"||e==="complex64")return new Float32Array(n);if(e==="int32")return new Int32Array(n);if(e==="bool")return new Uint8Array(n);throw new Error(`Unknown data type ${e}`)}function fw(n,e){const t=n.reduce((s,r)=>s*r,1);if(e==null||e==="float32")return pr(n,new Float32Array(t));if(e==="int32")return pr(n,new Int32Array(t));if(e==="bool")return pr(n,new Uint8Array(t));throw new Error(`Unknown data type ${e}`)}function At(n){n.forEach(e=>{O(Number.isInteger(e)&&e>=0,()=>`Tensor must have a shape comprised of positive integers but got shape [${n}].`)})}function pw(n,e,t){if(e===0)return 0;if(e===1)return n[0];let s=n[n.length-1];for(let r=0;r<n.length-1;++r)s+=t[r]*n[r];return s}function mw(n,e,t){if(e===0)return[];if(e===1)return[n];const s=new Array(e);for(let r=0;r<s.length-1;++r)s[r]=Math.floor(n/t[r]),n-=s[r]*t[r];return s[s.length-1]=n,s}function qn(n){return n&&n.then&&typeof n.then=="function"}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const vl="tfjsflags";class _h{constructor(e){this.global=e,this.flags={},this.flagRegistry={},this.urlFlags={},this.getQueryParams=gw,this.populateURLFlags()}setPlatform(e,t){this.platform!=null&&(me().getBool("IS_TEST")||me().getBool("PROD")||console.warn(`Platform ${this.platformName} has already been set. Overwriting the platform with ${e}.`)),this.platformName=e,this.platform=t}registerFlag(e,t,s){if(this.flagRegistry[e]={evaluationFn:t,setHook:s},this.urlFlags[e]!=null){const r=this.urlFlags[e];me().getBool("IS_TEST")||me().getBool("PROD")||console.warn(`Setting feature override from URL ${e}: ${r}.`),this.set(e,r)}}async getAsync(e){return e in this.flags?this.flags[e]:(this.flags[e]=await this.evaluateFlag(e),this.flags[e])}get(e){if(e in this.flags)return this.flags[e];const t=this.evaluateFlag(e);if(qn(t))throw new Error(`Flag ${e} cannot be synchronously evaluated. Please use getAsync() instead.`);return this.flags[e]=t,this.flags[e]}getNumber(e){return this.get(e)}getBool(e){return this.get(e)}getString(e){return this.get(e)}getFlags(){return this.flags}get features(){return this.flags}set(e,t){if(this.flagRegistry[e]==null)throw new Error(`Cannot set flag ${e} as it has not been registered.`);this.flags[e]=t,this.flagRegistry[e].setHook!=null&&this.flagRegistry[e].setHook(t)}evaluateFlag(e){if(this.flagRegistry[e]==null)throw new Error(`Cannot evaluate flag '${e}': no evaluation function found.`);return this.flagRegistry[e].evaluationFn()}setFlags(e){this.flags=Object.assign({},e)}reset(){this.flags={},this.urlFlags={},this.populateURLFlags()}populateURLFlags(){if(typeof this.global>"u"||typeof this.global.location>"u"||typeof this.global.location.search>"u")return;const e=this.getQueryParams(this.global.location.search);vl in e&&e[vl].split(",").forEach(s=>{const[r,a]=s.split(":");this.urlFlags[r]=bw(r,a)})}}function gw(n){const e={};return n.replace(/[?&]([^=?&]+)(?:=([^&]*))?/g,(t,...s)=>(yw(e,s[0],s[1]),s.join("="))),e}function yw(n,e,t){n[decodeURIComponent(e)]=decodeURIComponent(t||"")}function bw(n,e){const t=e.toLowerCase();return t==="true"||t==="false"?t==="true":`${+t}`===t?+t:e}function me(){return Ci}let Ci=null;function vw(n){Ci=n}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */let So;function kh(){if(So==null){let n;if(typeof window<"u")n=window;else if(typeof global<"u")n=global;else if(typeof process<"u")n=process;else if(typeof self<"u")n=self;else throw new Error("Could not find a global object");So=n}return So}function ww(){const n=kh();return n._tfGlobals==null&&(n._tfGlobals=new Map),n._tfGlobals}function Oi(n,e){const t=ww();if(t.has(n))return t.get(n);{const s=e();return t.set(n,s),t.get(n)}}const Sh="Abs",Eh="Acos",Th="Acosh",ji="Add",Ah="AddN",$h="All",Ih="Any",Ch="ArgMax",Oh="ArgMin",jh="Asin",Dh="Asinh",Rh="Atan",Fh="Atanh",Ph="Atan2",Mh="AvgPool",xw="AvgPoolGrad",zh="AvgPool3D",Nw="AvgPool3DGrad",Lh="BatchMatMul",Bh="BatchToSpaceND",Uh="Bincount",Vh="BitwiseAnd",_w="BroadcastTo",Wh="BroadcastArgs",Di="Cast",qh="Ceil",Gh="ClipByValue",Hh="Complex",Kh="ComplexAbs",Xh="Concat",Yh="Conv2D",Zh="Conv2DBackpropFilter",Jh="Conv2DBackpropInput",Qh="Conv3D",kw="Conv3DBackpropFilterV2",ed="Conv3DBackpropInputV2",td="Cos",nd="Cosh",rd="Cumprod",sd="Cumsum",ad="CropAndResize",od="DenseBincount",id="DepthToSpace",ud="DepthwiseConv2dNative",cd="DepthwiseConv2dNativeBackpropFilter",ld="DepthwiseConv2dNativeBackpropInput",hd="Diag",dd="Dilation2D",Sw="Dilation2DBackpropInput",Ew="Dilation2DBackpropFilter",Ri="Draw",fd="RealDiv",pd="Einsum",md="Elu",Tw="EluGrad",gd="Erf",yd="Equal",bd="Exp",vd="ExpandDims",wd="Expm1",xd="FFT",Nd="Fill",_d="FlipLeftRight",kd="Floor",Sd="FloorDiv",Ed="FusedBatchNorm",Td="GatherV2",Ad="GatherNd",$d="Greater",Id="GreaterEqual",Fi="Identity",Cd="IFFT",Od="Imag",jd="IsFinite",Dd="IsInf",Rd="IsNan",Fd="LeakyRelu",Pd="Less",Md="LessEqual",zd="LinSpace",Ld="Log",Bd="Log1p",Ud="LogicalAnd",Vd="LogicalNot",Wd="LogicalOr",Aw="LogicalXor",$w="LogSoftmax",Iw="LowerBound",qd="LRN",Cw="LRNGrad",Ow="MatrixBandPart",Gd="Max",Hd="Maximum",Kd="MaxPool",jw="MaxPoolGrad",Xd="MaxPool3D",Dw="MaxPool3DGrad",Yd="MaxPoolWithArgmax",Zd="Mean",Jd="Min",Qd="Minimum",ef="MirrorPad",tf="Mod",nf="Multinomial",rf="Multiply",sf="Neg",af="NotEqual",of="NonMaxSuppressionV3",uf="NonMaxSuppressionV4",cf="NonMaxSuppressionV5",lf="OnesLike",hf="OneHot",df="Pack",ff="PadV2",Rw="Pool",pf="Pow",mf="Prelu",gf="Prod",yf="RaggedGather",bf="RaggedRange",vf="RaggedTensorToTensor",wf="Range",xf="Real",Nf="Reciprocal",_f="Relu",kf="Reshape",Sf="ResizeNearestNeighbor",Fw="ResizeNearestNeighborGrad",Ef="ResizeBilinear",Pw="ResizeBilinearGrad",Tf="Relu6",Af="Reverse",$f="Round",If="Rsqrt",Cf="ScatterNd",Of="TensorScatterUpdate",jf="SearchSorted",Df="Select",Rf="Selu",Ff="Slice",Pf="Sin",Mf="Sinh",zf="Sign",Lf="Sigmoid",Bf="Softplus",Uf="Sqrt",Vf="Sum",Wf="SpaceToBatchND",qf="SplitV",Gf="Softmax",Hf="SparseFillEmptyRows",Kf="SparseReshape",Xf="SparseSegmentMean",Yf="SparseSegmentSum",Zf="SparseToDense",Jf="SquaredDifference",Mw="Square",Qf="StaticRegexReplace",ep="StridedSlice",tp="StringNGrams",np="StringSplit",rp="StringToHashBucketFast",sp="Sub",ap="Tan",op="Tanh",Pi="Tile",ip="TopK",up="Transform",ba="Transpose",cp="Unique",lp="Unpack",hp="UnsortedSegmentSum",zw="UpperBound",dp="ZerosLike",fp="Step",Fo="FromPixels",pp="RotateWithOffset",Po="_FusedMatMul",Mo="FusedConv2D",zo="FusedDepthwiseConv2D";/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Dn(...n){me().getBool("IS_TEST")||me().getBool("PROD")||console.warn(...n)}function Lw(...n){me().getBool("IS_TEST")||me().getBool("PROD")||console.log(...n)}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Kr=Oi("kernelRegistry",()=>new Map),Ts=Oi("gradRegistry",()=>new Map);function As(n,e){const t=Mi(n,e);return Kr.get(t)}function Lo(n){return Ts.get(n)}function Ta(n){const e=Kr.entries(),t=[];for(;;){const{done:s,value:r}=e.next();if(s)break;const[a,o]=r,[i]=a.split("_");i===n&&t.push(o)}return t}function mp(n){const{kernelName:e,backendName:t}=n,s=Mi(e,t);Kr.has(s)&&Dn(`The kernel '${e}' for backend '${t}' is already registered`),Kr.set(s,n)}function Bw(n){const{kernelName:e}=n;Ts.has(e)&&me().getBool("DEBUG")&&Dn(`Overriding the gradient for '${e}'`),Ts.set(e,n)}function Uw(n,e){const t=Mi(n,e);if(!Kr.has(t))throw new Error(`The kernel '${n}' for backend '${e}' is not registered`);Kr.delete(t)}function Vw(n){if(!Ts.has(n))throw new Error(`The gradient '${n}' for backend is not registered`);Ts.delete(n)}function Ww(n,e){Ta(n).forEach(s=>{const r=Object.assign({},s,{backendName:e});mp(r)})}function Mi(n,e){return`${e}_${n}`}/**
 * @license
 * Copyright 2023 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function gp(n){return n instanceof Float32Array||n instanceof Int32Array||n instanceof Uint8Array||n instanceof Uint8ClampedArray}var yp=Le,Dt=null;try{Dt=new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array([0,97,115,109,1,0,0,0,1,13,2,96,0,1,127,96,4,127,127,127,127,1,127,3,7,6,0,1,1,1,1,1,6,6,1,127,1,65,0,11,7,50,6,3,109,117,108,0,1,5,100,105,118,95,115,0,2,5,100,105,118,95,117,0,3,5,114,101,109,95,115,0,4,5,114,101,109,95,117,0,5,8,103,101,116,95,104,105,103,104,0,0,10,191,1,6,4,0,35,0,11,36,1,1,126,32,0,173,32,1,173,66,32,134,132,32,2,173,32,3,173,66,32,134,132,126,34,4,66,32,135,167,36,0,32,4,167,11,36,1,1,126,32,0,173,32,1,173,66,32,134,132,32,2,173,32,3,173,66,32,134,132,127,34,4,66,32,135,167,36,0,32,4,167,11,36,1,1,126,32,0,173,32,1,173,66,32,134,132,32,2,173,32,3,173,66,32,134,132,128,34,4,66,32,135,167,36,0,32,4,167,11,36,1,1,126,32,0,173,32,1,173,66,32,134,132,32,2,173,32,3,173,66,32,134,132,129,34,4,66,32,135,167,36,0,32,4,167,11,36,1,1,126,32,0,173,32,1,173,66,32,134,132,32,2,173,32,3,173,66,32,134,132,130,34,4,66,32,135,167,36,0,32,4,167,11])),{}).exports}catch{}function Le(n,e,t){this.low=n|0,this.high=e|0,this.unsigned=!!t}Le.prototype.__isLong__;Object.defineProperty(Le.prototype,"__isLong__",{value:!0});function $t(n){return(n&&n.__isLong__)===!0}Le.isLong=$t;var wl={},xl={};function Er(n,e){var t,s,r;return e?(n>>>=0,(r=0<=n&&n<256)&&(s=xl[n],s)?s:(t=Be(n,(n|0)<0?-1:0,!0),r&&(xl[n]=t),t)):(n|=0,(r=-128<=n&&n<128)&&(s=wl[n],s)?s:(t=Be(n,n<0?-1:0,!1),r&&(wl[n]=t),t))}Le.fromInt=Er;function Rt(n,e){if(isNaN(n))return e?dr:Ft;if(e){if(n<0)return dr;if(n>=bp)return xp}else{if(n<=-_l)return Et;if(n+1>=_l)return wp}return n<0?Rt(-n,e).neg():Be(n%Xr|0,n/Xr|0,e)}Le.fromNumber=Rt;function Be(n,e,t){return new Le(n,e,t)}Le.fromBits=Be;var Aa=Math.pow;function zi(n,e,t){if(n.length===0)throw Error("empty string");if(n==="NaN"||n==="Infinity"||n==="+Infinity"||n==="-Infinity")return Ft;if(typeof e=="number"?(t=e,e=!1):e=!!e,t=t||10,t<2||36<t)throw RangeError("radix");var s;if((s=n.indexOf("-"))>0)throw Error("interior hyphen");if(s===0)return zi(n.substring(1),e,t).neg();for(var r=Rt(Aa(t,8)),a=Ft,o=0;o<n.length;o+=8){var i=Math.min(8,n.length-o),u=parseInt(n.substring(o,o+i),t);if(i<8){var l=Rt(Aa(t,i));a=a.mul(l).add(Rt(u))}else a=a.mul(r),a=a.add(Rt(u))}return a.unsigned=e,a}Le.fromString=zi;function Ht(n,e){return typeof n=="number"?Rt(n,e):typeof n=="string"?zi(n,e):Be(n.low,n.high,typeof e=="boolean"?e:n.unsigned)}Le.fromValue=Ht;var Nl=65536,qw=1<<24,Xr=Nl*Nl,bp=Xr*Xr,_l=bp/2,kl=Er(qw),Ft=Er(0);Le.ZERO=Ft;var dr=Er(0,!0);Le.UZERO=dr;var zr=Er(1);Le.ONE=zr;var vp=Er(1,!0);Le.UONE=vp;var Bo=Er(-1);Le.NEG_ONE=Bo;var wp=Be(-1,2147483647,!1);Le.MAX_VALUE=wp;var xp=Be(-1,-1,!0);Le.MAX_UNSIGNED_VALUE=xp;var Et=Be(0,-2147483648,!1);Le.MIN_VALUE=Et;var oe=Le.prototype;oe.toInt=function(){return this.unsigned?this.low>>>0:this.low};oe.toNumber=function(){return this.unsigned?(this.high>>>0)*Xr+(this.low>>>0):this.high*Xr+(this.low>>>0)};oe.toString=function(e){if(e=e||10,e<2||36<e)throw RangeError("radix");if(this.isZero())return"0";if(this.isNegative())if(this.eq(Et)){var t=Rt(e),s=this.div(t),r=s.mul(t).sub(this);return s.toString(e)+r.toInt().toString(e)}else return"-"+this.neg().toString(e);for(var a=Rt(Aa(e,6),this.unsigned),o=this,i="";;){var u=o.div(a),l=o.sub(u.mul(a)).toInt()>>>0,f=l.toString(e);if(o=u,o.isZero())return f+i;for(;f.length<6;)f="0"+f;i=""+f+i}};oe.getHighBits=function(){return this.high};oe.getHighBitsUnsigned=function(){return this.high>>>0};oe.getLowBits=function(){return this.low};oe.getLowBitsUnsigned=function(){return this.low>>>0};oe.getNumBitsAbs=function(){if(this.isNegative())return this.eq(Et)?64:this.neg().getNumBitsAbs();for(var e=this.high!=0?this.high:this.low,t=31;t>0&&!(e&1<<t);t--);return this.high!=0?t+33:t+1};oe.isZero=function(){return this.high===0&&this.low===0};oe.eqz=oe.isZero;oe.isNegative=function(){return!this.unsigned&&this.high<0};oe.isPositive=function(){return this.unsigned||this.high>=0};oe.isOdd=function(){return(this.low&1)===1};oe.isEven=function(){return(this.low&1)===0};oe.equals=function(e){return $t(e)||(e=Ht(e)),this.unsigned!==e.unsigned&&this.high>>>31===1&&e.high>>>31===1?!1:this.high===e.high&&this.low===e.low};oe.eq=oe.equals;oe.notEquals=function(e){return!this.eq(e)};oe.neq=oe.notEquals;oe.ne=oe.notEquals;oe.lessThan=function(e){return this.comp(e)<0};oe.lt=oe.lessThan;oe.lessThanOrEqual=function(e){return this.comp(e)<=0};oe.lte=oe.lessThanOrEqual;oe.le=oe.lessThanOrEqual;oe.greaterThan=function(e){return this.comp(e)>0};oe.gt=oe.greaterThan;oe.greaterThanOrEqual=function(e){return this.comp(e)>=0};oe.gte=oe.greaterThanOrEqual;oe.ge=oe.greaterThanOrEqual;oe.compare=function(e){if($t(e)||(e=Ht(e)),this.eq(e))return 0;var t=this.isNegative(),s=e.isNegative();return t&&!s?-1:!t&&s?1:this.unsigned?e.high>>>0>this.high>>>0||e.high===this.high&&e.low>>>0>this.low>>>0?-1:1:this.sub(e).isNegative()?-1:1};oe.comp=oe.compare;oe.negate=function(){return!this.unsigned&&this.eq(Et)?Et:this.not().add(zr)};oe.neg=oe.negate;oe.add=function(e){$t(e)||(e=Ht(e));var t=this.high>>>16,s=this.high&65535,r=this.low>>>16,a=this.low&65535,o=e.high>>>16,i=e.high&65535,u=e.low>>>16,l=e.low&65535,f=0,g=0,b=0,N=0;return N+=a+l,b+=N>>>16,N&=65535,b+=r+u,g+=b>>>16,b&=65535,g+=s+i,f+=g>>>16,g&=65535,f+=t+o,f&=65535,Be(b<<16|N,f<<16|g,this.unsigned)};oe.subtract=function(e){return $t(e)||(e=Ht(e)),this.add(e.neg())};oe.sub=oe.subtract;oe.multiply=function(e){if(this.isZero())return Ft;if($t(e)||(e=Ht(e)),Dt){var t=Dt.mul(this.low,this.high,e.low,e.high);return Be(t,Dt.get_high(),this.unsigned)}if(e.isZero())return Ft;if(this.eq(Et))return e.isOdd()?Et:Ft;if(e.eq(Et))return this.isOdd()?Et:Ft;if(this.isNegative())return e.isNegative()?this.neg().mul(e.neg()):this.neg().mul(e).neg();if(e.isNegative())return this.mul(e.neg()).neg();if(this.lt(kl)&&e.lt(kl))return Rt(this.toNumber()*e.toNumber(),this.unsigned);var s=this.high>>>16,r=this.high&65535,a=this.low>>>16,o=this.low&65535,i=e.high>>>16,u=e.high&65535,l=e.low>>>16,f=e.low&65535,g=0,b=0,N=0,E=0;return E+=o*f,N+=E>>>16,E&=65535,N+=a*f,b+=N>>>16,N&=65535,N+=o*l,b+=N>>>16,N&=65535,b+=r*f,g+=b>>>16,b&=65535,b+=a*l,g+=b>>>16,b&=65535,b+=o*u,g+=b>>>16,b&=65535,g+=s*f+r*l+a*u+o*i,g&=65535,Be(N<<16|E,g<<16|b,this.unsigned)};oe.mul=oe.multiply;oe.divide=function(e){if($t(e)||(e=Ht(e)),e.isZero())throw Error("division by zero");if(Dt){if(!this.unsigned&&this.high===-2147483648&&e.low===-1&&e.high===-1)return this;var t=(this.unsigned?Dt.div_u:Dt.div_s)(this.low,this.high,e.low,e.high);return Be(t,Dt.get_high(),this.unsigned)}if(this.isZero())return this.unsigned?dr:Ft;var s,r,a;if(this.unsigned){if(e.unsigned||(e=e.toUnsigned()),e.gt(this))return dr;if(e.gt(this.shru(1)))return vp;a=dr}else{if(this.eq(Et)){if(e.eq(zr)||e.eq(Bo))return Et;if(e.eq(Et))return zr;var o=this.shr(1);return s=o.div(e).shl(1),s.eq(Ft)?e.isNegative()?zr:Bo:(r=this.sub(e.mul(s)),a=s.add(r.div(e)),a)}else if(e.eq(Et))return this.unsigned?dr:Ft;if(this.isNegative())return e.isNegative()?this.neg().div(e.neg()):this.neg().div(e).neg();if(e.isNegative())return this.div(e.neg()).neg();a=Ft}for(r=this;r.gte(e);){s=Math.max(1,Math.floor(r.toNumber()/e.toNumber()));for(var i=Math.ceil(Math.log(s)/Math.LN2),u=i<=48?1:Aa(2,i-48),l=Rt(s),f=l.mul(e);f.isNegative()||f.gt(r);)s-=u,l=Rt(s,this.unsigned),f=l.mul(e);l.isZero()&&(l=zr),a=a.add(l),r=r.sub(f)}return a};oe.div=oe.divide;oe.modulo=function(e){if($t(e)||(e=Ht(e)),Dt){var t=(this.unsigned?Dt.rem_u:Dt.rem_s)(this.low,this.high,e.low,e.high);return Be(t,Dt.get_high(),this.unsigned)}return this.sub(this.div(e).mul(e))};oe.mod=oe.modulo;oe.rem=oe.modulo;oe.not=function(){return Be(~this.low,~this.high,this.unsigned)};oe.and=function(e){return $t(e)||(e=Ht(e)),Be(this.low&e.low,this.high&e.high,this.unsigned)};oe.or=function(e){return $t(e)||(e=Ht(e)),Be(this.low|e.low,this.high|e.high,this.unsigned)};oe.xor=function(e){return $t(e)||(e=Ht(e)),Be(this.low^e.low,this.high^e.high,this.unsigned)};oe.shiftLeft=function(e){return $t(e)&&(e=e.toInt()),(e&=63)===0?this:e<32?Be(this.low<<e,this.high<<e|this.low>>>32-e,this.unsigned):Be(0,this.low<<e-32,this.unsigned)};oe.shl=oe.shiftLeft;oe.shiftRight=function(e){return $t(e)&&(e=e.toInt()),(e&=63)===0?this:e<32?Be(this.low>>>e|this.high<<32-e,this.high>>e,this.unsigned):Be(this.high>>e-32,this.high>=0?0:-1,this.unsigned)};oe.shr=oe.shiftRight;oe.shiftRightUnsigned=function(e){if($t(e)&&(e=e.toInt()),e&=63,e===0)return this;var t=this.high;if(e<32){var s=this.low;return Be(s>>>e|t<<32-e,t>>>e,this.unsigned)}else return e===32?Be(t,0,this.unsigned):Be(t>>>e-32,0,this.unsigned)};oe.shru=oe.shiftRightUnsigned;oe.shr_u=oe.shiftRightUnsigned;oe.toSigned=function(){return this.unsigned?Be(this.low,this.high,!1):this};oe.toUnsigned=function(){return this.unsigned?this:Be(this.low,this.high,!0)};oe.toBytes=function(e){return e?this.toBytesLE():this.toBytesBE()};oe.toBytesLE=function(){var e=this.high,t=this.low;return[t&255,t>>>8&255,t>>>16&255,t>>>24,e&255,e>>>8&255,e>>>16&255,e>>>24]};oe.toBytesBE=function(){var e=this.high,t=this.low;return[e>>>24,e>>>16&255,e>>>8&255,e&255,t>>>24,t>>>16&255,t>>>8&255,t&255]};Le.fromBytes=function(e,t,s){return s?Le.fromBytesLE(e,t):Le.fromBytesBE(e,t)};Le.fromBytesLE=function(e,t){return new Le(e[0]|e[1]<<8|e[2]<<16|e[3]<<24,e[4]|e[5]<<8|e[6]<<16|e[7]<<24,t)};Le.fromBytesBE=function(e,t){return new Le(e[4]<<24|e[5]<<16|e[6]<<8|e[7],e[0]<<24|e[1]<<16|e[2]<<8|e[3],t)};const Np=Ql(yp),Gw=pv({__proto__:null,default:Np},[yp]);/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const ir=Np||Gw;function Us(n){return ir.fromString(n,!0,16)}const _p=Us("c3a5c85c97cb3127"),or=Us("b492b66fbe98f273"),ht=Us("9ae16a3b2f90404f");function Uo(n){return n.xor(n.shru(47))}function kp(n,e,t){const s=n.slice(e,e+t);return ir.fromBytes(Array.from(s),!0,!0)}function De(n,e){return kp(n,e,8)}function Sl(n,e){return kp(n,e,4)}function Ze(n,e){return e===0?n:n.shru(e).or(n.shl(64-e))}function Ln(n,e,t=Us("9ddfea08eb382d69")){let s=n.xor(e).mul(t);s=s.xor(s.shru(47));let r=e.xor(s).mul(t);return r=r.xor(r.shru(47)),r=r.mul(t),r}function Hw(n,e,t,s,r,a){r=r.add(n),a=Ze(a.add(r).add(s),21);const o=r;return r=r.add(e),r=r.add(t),a=a.add(Ze(r,44)),[r.add(s),a.add(o)]}function pa(n,e,t,s){return Hw(De(n,e),De(n,e+8),De(n,e+16),De(n,e+24),t,s)}function Kw(n,e=n.length){if(e>=8){const t=ht.add(e*2),s=De(n,0).add(ht),r=De(n,e-8),a=Ze(r,37).mul(t).add(s),o=Ze(s,25).add(r).mul(t);return Ln(a,o,t)}if(e>=4){const t=ht.add(e*2),s=Sl(n,0);return Ln(s.shl(3).add(e),Sl(n,e-4),t)}if(e>0){const t=n[0],s=n[e>>1],r=n[e-1],a=t+(s<<8),o=e+(r<<2);return Uo(ht.mul(a).xor(_p.mul(o))).mul(ht)}return ht}function Xw(n,e=n.length){const t=ht.add(e*2),s=De(n,0).mul(or),r=De(n,8),a=De(n,e-8).mul(t),o=De(n,e-16).mul(ht);return Ln(Ze(s.add(r),43).add(Ze(a,30)).add(o),s.add(Ze(r.add(ht),18)).add(a),t)}function Yw(n,e=n.length){const t=ht.add(e*2),s=De(n,0).mul(ht),r=De(n,8),a=De(n,e-8).mul(t),o=De(n,e-16).mul(ht),i=Ze(s.add(r),43).add(Ze(a,30)).add(o),u=Ln(i,s.add(Ze(r.add(ht),18)).add(a),t),l=De(n,16).mul(t),f=De(n,24),g=i.add(De(n,e-32)).mul(t),b=u.add(De(n,e-24)).mul(t);return Ln(Ze(l.add(f),43).add(Ze(g,30)).add(b),l.add(Ze(f.add(s),18)).add(g),t)}function Zw(n,e=n.length){const t=ir.fromNumber(81,!0);if(e<=32)return e<=16?Kw(n,e):Xw(n,e);if(e<=64)return Yw(n,e);let s=t,r=t.mul(or).add(113),a=Uo(r.mul(ht).add(113)).mul(ht),o=[ir.UZERO,ir.UZERO],i=[ir.UZERO,ir.UZERO];s=s.mul(ht).add(De(n,0));let u=0;const l=(e-1>>6)*64,f=l+(e-1&63)-63;do s=Ze(s.add(r).add(o[0]).add(De(n,u+8)),37).mul(or),r=Ze(r.add(o[1]).add(De(n,u+48)),42).mul(or),s=s.xor(i[1]),r=r.add(o[0]).add(De(n,u+40)),a=Ze(a.add(i[0]),33).mul(or),o=pa(n,u,o[1].mul(or),s.add(i[0])),i=pa(n,u+32,a.add(i[1]),r.add(De(n,u+16))),[a,s]=[s,a],u+=64;while(u!==l);const g=or.add(a.and(255).shl(1));return u=f,i[0]=i[0].add(e-1&63),o[0]=o[0].add(i[0]),i[0]=i[0].add(o[0]),s=Ze(s.add(r).add(o[0]).add(De(n,u+8)),37).mul(g),r=Ze(r.add(o[1]).add(De(n,u+48)),42).mul(g),s=s.xor(i[1].mul(9)),r=r.add(o[0].mul(9).add(De(n,u+40))),a=Ze(a.add(i[0]),33).mul(g),o=pa(n,u,o[1].mul(g),s.add(i[0])),i=pa(n,u+32,a.add(i[1]),r.add(De(n,u+16))),[a,s]=[s,a],Ln(Ln(o[0],i[0],g).add(Uo(r).mul(_p)).add(a),Ln(o[1],i[1],g).add(s),g)}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Jw(n,e){return e==="string"?Vs(n):qa([n],e)}function Qw(n,e){return n instanceof Float32Array&&e==="float32"||n instanceof Int32Array&&e==="int32"||n instanceof Uint8Array&&e==="bool"}function qa(n,e){if(e==="string")throw new Error("Cannot convert a string[] to a TypedArray");if(Array.isArray(n)&&(n=Gn(n)),me().getBool("DEBUG")&&yh(n,e),Qw(n,e))return n;if(e==null||e==="float32"||e==="complex64")return new Float32Array(n);if(e==="int32")return new Int32Array(n);if(e==="bool"){const t=new Uint8Array(n.length);for(let s=0;s<t.length;++s)Math.round(n[s])!==0&&(t[s]=1);return t}else throw new Error(`Unknown data type ${e}`)}function $s(){return me().platform.now()}function ex(n,e){return me().platform.fetch(n,e)}function Vs(n,e="utf-8"){return e=e||"utf-8",me().platform.encode(n,e)}function $a(n,e="utf-8"){return e=e||"utf-8",me().platform.decode(n,e)}function Je(n){return me().platform.isTypedArray!=null?me().platform.isTypedArray(n):gp(n)}function Gn(n,e=[],t=!1){if(e==null&&(e=[]),typeof n=="boolean"||typeof n=="number"||typeof n=="string"||qn(n)||n==null||Je(n)&&t)e.push(n);else if(Array.isArray(n)||Je(n))for(let s=0;s<n.length;++s)Gn(n[s],e,t);else{let s=-1;for(const r of Object.keys(n))/^([1-9]+[0-9]*|0)$/.test(r)&&(s=Math.max(s,Number(r)));for(let r=0;r<=s;r++)Gn(n[r],e,t)}return e}const tx=Object.freeze(Object.defineProperty({__proto__:null,arraysEqual:Gt,arraysEqualWithNull:ph,assert:O,assertNonNegativeIntegerDimensions:At,assertNonNull:Sr,assertShapesMatch:mt,bytesFromStringArray:vh,bytesPerElement:Sa,checkConversionForErrors:yh,clamp:Es,computeStrides:rs,convertBackendValuesAndArrayBuffer:dw,createScalarValue:Jw,createShuffledIndices:uw,decodeString:$a,distSquared:sw,encodeString:Vs,fetch:ex,fingerPrint64:Zw,flatten:Gn,getArrayFromDType:$i,getTypedArrayFromDType:gh,hasEncodingLoss:hw,hexToLong:Us,indexToLoc:mw,inferDtype:Bs,inferFromImplicitShape:lw,isBoolean:wh,isFunction:Wn,isInt:Hr,isNumber:xh,isPromise:qn,isScalarShape:aw,isString:Fn,isTypedArray:Je,isValidDtype:bh,locToIndex:pw,makeOnesTypedArray:Ii,makeZerosNestedTypedArray:fw,makeZerosTypedArray:Wa,nearestDivisor:Ea,nearestLargerEven:tw,now:$s,parseAxisParam:Ls,randUniform:rw,repeatedTry:cw,rightPad:Ns,shuffle:fh,shuffleCombo:ew,sizeFromShape:Ce,sizeToSquarishShape:iw,squeezeShape:mh,sum:nw,swap:ka,tanh:ow,toNestedArray:pr,toTypedArray:qa},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class nx{constructor(e,t){this.backendTimer=e,this.logger=t,t==null&&(this.logger=new sx)}profileKernel(e,t,s){let r;const a=()=>{r=s()};let o;const i=$s();if(this.backendTimer.timerAvailable())o=this.backendTimer.time(a);else{a();for(const l of r)l.dataSync();o=Promise.resolve({kernelMs:$s()-i})}if(me().getBool("CHECK_COMPUTATION_FOR_ERRORS"))for(let l=0;l<r.length;l++){const f=r[l];f.data().then(g=>{rx(g,f.dtype,e)})}return{kernelName:e,outputs:r,inputs:t,timeMs:o.then(l=>l.kernelMs),extraInfo:o.then(l=>l.getExtraProfileInfo!=null?l.getExtraProfileInfo():"")}}logKernelProfile(e){const{kernelName:t,outputs:s,timeMs:r,inputs:a,extraInfo:o}=e;s.forEach(i=>{Promise.all([i.data(),r,o]).then(u=>{this.logger.logKernelProfile(t,i,u[0],u[1],a,u[2])})})}}function rx(n,e,t){if(e!=="float32")return!1;for(let s=0;s<n.length;s++){const r=n[s];if(isNaN(r)||!isFinite(r))return console.warn(`Found ${r} in the result of '${t}'`),!0}return!1}class sx{logKernelProfile(e,t,s,r,a,o){const i=typeof r=="number"?Ns(`${r}ms`,9):r.error,u=Ns(e,25),l=t.rank,f=t.size,g=Ns(t.shape.toString(),14);let b="";for(const N in a){const E=a[N];if(E!=null){const I=E.shape||t.shape,T=I.length;b+=`${N}: ${T}D ${T>0?I:""} `}}console.log(`%c${u}	%c${i}	%c${l}D ${g}	%c${f}	%c${b}	%c${o}`,"font-weight:bold","color:red","color:blue","color: orange","color: green","color: steelblue")}}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ax(n,e,t){const s={},r={};for(let u=0;u<e.length;u++)s[e[u].id]=!0;for(let u=0;u<n.length;u++){const l=n[u],f=l.inputs;for(const g in f){const b=f[g];let N=!1;for(let E=0;E<e.length;E++)if(s[b.id]){l.outputs.forEach(I=>s[I.id]=!0),N=!0,r[l.id]=!0;break}if(N)break}}const a={};a[t.id]=!0;const o={};for(let u=n.length-1;u>=0;u--){const l=n[u],f=l.inputs;for(let g=0;g<l.outputs.length;g++)if(a[l.outputs[g].id]){for(const b in f)a[f[b].id]=!0,o[l.id]=!0;break}}const i=[];for(let u=0;u<n.length;u++){const l=n[u];if(r[l.id]&&o[l.id]){const f={};for(const b in l.inputs){const N=l.inputs[b];s[N.id]&&(f[b]=N)}const g=Object.assign({},l);g.inputs=f,g.outputs=l.outputs,i.push(g)}}return i}function ox(n,e,t,s){for(let r=e.length-1;r>=0;r--){const a=e[r],o=[];if(a.outputs.forEach(u=>{const l=n[u.id];l!=null?o.push(l):o.push(null)}),a.gradient==null)throw new Error(`Cannot compute gradient: gradient function not found for ${a.kernelName}.`);const i=a.gradient(o);for(const u in a.inputs){if(!(u in i))throw new Error(`Cannot backprop through input ${u}. Available gradients found: ${Object.keys(i)}.`);const l=t(()=>i[u]());if(l.dtype!=="float32")throw new Error(`Error in gradient for op ${a.kernelName}. The gradient of input ${u} must have 'float32' dtype, but has '${l.dtype}'`);const f=a.inputs[u];if(!Gt(l.shape,f.shape))throw new Error(`Error in gradient for op ${a.kernelName}. The gradient of input '${u}' has shape '${l.shape}', which does not match the shape of the input '${f.shape}'`);if(n[f.id]==null)n[f.id]=l;else{const g=n[f.id];n[f.id]=s(g,l),g.dispose()}}}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const El=20,ms=3,Eo=7;function ix(n,e,t,s){const r=rs(e),a=ux(n,e,t,r),o=e.length,i=va(n,e,t,r,a),u=["Tensor"];return s&&(u.push(`  dtype: ${t}`),u.push(`  rank: ${o}`),u.push(`  shape: [${e}]`),u.push("  values:")),u.push(i.map(l=>"    "+l).join(`
`)),u.join(`
`)}function ux(n,e,t,s){const r=Ce(e),a=s[s.length-1],o=new Array(a).fill(0),i=e.length,u=t==="complex64"?ws(n):n;if(i>1)for(let l=0;l<r/a;l++){const f=l*a;for(let g=0;g<a;g++)o[g]=Math.max(o[g],vs(u[f+g],0,t).length)}return o}function vs(n,e,t){let s;return Array.isArray(n)?s=`${parseFloat(n[0].toFixed(Eo))} + ${parseFloat(n[1].toFixed(Eo))}j`:Fn(n)?s=`'${n}'`:t==="bool"?s=Sp(n):s=parseFloat(n.toFixed(Eo)).toString(),Ns(s,e)}function Sp(n){return n===0?"false":"true"}function va(n,e,t,s,r,a=!0){const o=t==="complex64"?2:1,i=e[0],u=e.length;if(u===0){if(t==="complex64"){const I=ws(n);return[vs(I[0],0,t)]}return t==="bool"?[Sp(n[0])]:[n[0].toString()]}if(u===1){if(i>El){const T=ms*o;let F=Array.from(n.slice(0,T)),M=Array.from(n.slice((i-ms)*o,i*o));return t==="complex64"&&(F=ws(F),M=ws(M)),["["+F.map((D,C)=>vs(D,r[C],t)).join(", ")+", ..., "+M.map((D,C)=>vs(D,r[i-ms+C],t)).join(", ")+"]"]}return["["+(t==="complex64"?ws(n):Array.from(n)).map((T,F)=>vs(T,r[F],t)).join(", ")+"]"]}const l=e.slice(1),f=s.slice(1),g=s[0]*o,b=[];if(i>El){for(let I=0;I<ms;I++){const T=I*g,F=T+g;b.push(...va(n.slice(T,F),l,t,f,r,!1))}b.push("...");for(let I=i-ms;I<i;I++){const T=I*g,F=T+g;b.push(...va(n.slice(T,F),l,t,f,r,I===i-1))}}else for(let I=0;I<i;I++){const T=I*g,F=T+g;b.push(...va(n.slice(T,F),l,t,f,r,I===i-1))}const N=u===2?",":"";b[0]="["+(i>0?b[0]+N:"");for(let I=1;I<b.length-1;I++)b[I]=" "+b[I]+N;let E=`,
`;for(let I=2;I<u;I++)E+=`
`;return b[b.length-1]=" "+b[b.length-1]+"]"+(a?"":E),b}function ws(n){const e=[];for(let t=0;t<n.length;t+=2)e.push([n[t],n[t+1]]);return e}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Ia{constructor(e,t,s){if(this.dtype=t,this.shape=e.slice(),this.size=Ce(e),s!=null){const r=s.length;O(r===this.size,()=>`Length of values '${r}' does not match the size inferred by the shape '${this.size}'.`)}if(t==="complex64")throw new Error("complex64 dtype TensorBuffers are not supported. Please create a TensorBuffer for the real and imaginary parts separately and call tf.complex(real, imag).");this.values=s||$i(t,this.size),this.strides=rs(e)}set(e,...t){t.length===0&&(t=[0]),O(t.length===this.rank,()=>`The number of provided coordinates (${t.length}) must match the rank (${this.rank})`);const s=this.locToIndex(t);this.values[s]=e}get(...e){e.length===0&&(e=[0]);let t=0;for(const r of e){if(r<0||r>=this.shape[t]){const a=`Requested out of range element at ${e}.   Buffer shape=${this.shape}`;throw new Error(a)}t++}let s=e[e.length-1];for(let r=0;r<e.length-1;++r)s+=this.strides[r]*e[r];return this.values[s]}locToIndex(e){if(this.rank===0)return 0;if(this.rank===1)return e[0];let t=e[e.length-1];for(let s=0;s<e.length-1;++s)t+=this.strides[s]*e[s];return t}indexToLoc(e){if(this.rank===0)return[];if(this.rank===1)return[e];const t=new Array(this.shape.length);for(let s=0;s<t.length-1;++s)t[s]=Math.floor(e/this.strides[s]),e-=t[s]*this.strides[s];return t[t.length-1]=e,t}get rank(){return this.shape.length}toTensor(){return Ut().makeTensor(this.values,this.shape,this.dtype)}}let Ut=null,Rr=null;function cx(n){Ut=n}function lx(n){Rr=n}class Ve{constructor(e,t,s,r){this.kept=!1,this.isDisposedInternal=!1,this.shape=e.slice(),this.dtype=t||"float32",this.size=Ce(e),this.strides=rs(e),this.dataId=s,this.id=r,this.rankType=this.rank<5?this.rank.toString():"higher"}get rank(){return this.shape.length}async buffer(){const e=await this.data();return Rr.buffer(this.shape,this.dtype,e)}bufferSync(){return Rr.buffer(this.shape,this.dtype,this.dataSync())}async array(){const e=await this.data();return pr(this.shape,e,this.dtype==="complex64")}arraySync(){return pr(this.shape,this.dataSync(),this.dtype==="complex64")}async data(){this.throwIfDisposed();const e=Ut().read(this.dataId);if(this.dtype==="string"){const t=await e;try{return t.map(s=>$a(s))}catch{throw new Error("Failed to decode the string bytes into utf-8. To get the original bytes, call tensor.bytes().")}}return e}dataToGPU(e){return this.throwIfDisposed(),Ut().readToGPU(this.dataId,e)}dataSync(){this.throwIfDisposed();const e=Ut().readSync(this.dataId);if(this.dtype==="string")try{return e.map(t=>$a(t))}catch{throw new Error("Failed to decode the string bytes into utf-8. To get the original bytes, call tensor.bytes().")}return e}async bytes(){this.throwIfDisposed();const e=await Ut().read(this.dataId);return this.dtype==="string"?e:new Uint8Array(e.buffer)}dispose(){this.isDisposed||(this.kerasMask&&this.kerasMask.dispose(),Ut().disposeTensor(this),this.isDisposedInternal=!0)}get isDisposed(){return this.isDisposedInternal}throwIfDisposed(){if(this.isDisposed)throw new Error("Tensor is disposed.")}print(e=!1){return Rr.print(this,e)}clone(){return this.throwIfDisposed(),Rr.clone(this)}toString(e=!1){const t=this.dataSync();return ix(t,this.shape,this.dtype,e)}cast(e){return this.throwIfDisposed(),Rr.cast(this,e)}variable(e=!0,t,s){return this.throwIfDisposed(),Ut().makeVariable(this,e,t,s)}}Object.defineProperty(Ve,Symbol.hasInstance,{value:n=>!!n&&n.data!=null&&n.dataSync!=null&&n.throwIfDisposed!=null});function Ep(){return Oi("Tensor",()=>Ve)}Ep();class Is extends Ve{constructor(e,t,s,r){super(e.shape,e.dtype,e.dataId,r),this.trainable=t,this.name=s}assign(e){if(e.dtype!==this.dtype)throw new Error(`dtype of the new value (${e.dtype}) and previous value (${this.dtype}) must match`);if(!Gt(e.shape,this.shape))throw new Error(`shape of the new value (${e.shape}) and previous value (${this.shape}) must match`);Ut().disposeTensor(this),this.dataId=e.dataId,Ut().incRef(this,null)}dispose(){Ut().disposeVariable(this),this.isDisposedInternal=!0}}Object.defineProperty(Is,Symbol.hasInstance,{value:n=>n instanceof Ve&&n.assign!=null&&n.assign instanceof Function});/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */var Vo;(function(n){n.R0="R0",n.R1="R1",n.R2="R2",n.R3="R3",n.R4="R4",n.R5="R5",n.R6="R6"})(Vo||(Vo={}));var Wo;(function(n){n.float32="float32",n.int32="int32",n.bool="int32",n.complex64="complex64"})(Wo||(Wo={}));var qo;(function(n){n.float32="float32",n.int32="int32",n.bool="bool",n.complex64="complex64"})(qo||(qo={}));var Go;(function(n){n.float32="float32",n.int32="float32",n.bool="float32",n.complex64="complex64"})(Go||(Go={}));var Ho;(function(n){n.float32="complex64",n.int32="complex64",n.bool="complex64",n.complex64="complex64"})(Ho||(Ho={}));const hx={float32:Go,int32:Wo,bool:qo,complex64:Ho};function Ga(n,e){if(n==="string"||e==="string"){if(n==="string"&&e==="string")return"string";throw new Error(`Can not upcast ${n} with ${e}`)}return hx[n][e]}function dx(n){return Ga(n,"int32")}function Tp(n){return n!=null&&typeof n=="object"&&"texture"in n&&n.texture instanceof WebGLTexture}function Ap(n){return typeof GPUBuffer<"u"&&n!=null&&typeof n=="object"&&"buffer"in n&&n.buffer instanceof GPUBuffer}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function We(n,e){if(n.dtype===e.dtype)return[n,e];const t=Ga(n.dtype,e.dtype);return[n.cast(t),e.cast(t)]}function $p(n,e){O(n.dtype===e.dtype,()=>`The dtypes of the first(${n.dtype}) and second(${e.dtype}) input must match`)}function fx(n,e){return e.some(t=>t.id===n.id)}function Li(n){const e=[];return Ip(n,e,new Set),e}function Ip(n,e,t){if(n==null)return;if(n instanceof Ve){e.push(n);return}if(!px(n))return;const s=n;for(const r in s){const a=s[r];t.has(a)||(t.add(a),Ip(a,e,t))}}function px(n){return Array.isArray(n)||typeof n=="object"}const mx=Object.freeze(Object.defineProperty({__proto__:null,assertTypesMatch:$p,getTensorsInContainer:Li,isTensorInList:fx,makeTypesMatch:We},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function To(n){return n.kernelName!=null}class Tl{constructor(){this.registeredVariables={},this.nextTapeNodeId=0,this.numBytes=0,this.numTensors=0,this.numStringTensors=0,this.numDataBuffers=0,this.gradientDepth=0,this.kernelDepth=0,this.scopeStack=[],this.numDataMovesStack=[],this.nextScopeId=0,this.tensorInfo=new WeakMap,this.profiling=!1,this.activeProfile={newBytes:0,newTensors:0,peakBytes:0,kernels:[],result:null,get kernelNames(){return Array.from(new Set(this.kernels.map(e=>e.name)))}}}dispose(){for(const e in this.registeredVariables)this.registeredVariables[e].dispose()}}class Yr{constructor(e){this.ENV=e,this.registry={},this.registryFactory={},this.pendingBackendInitId=0,this.state=new Tl}async ready(){if(this.pendingBackendInit!=null)return this.pendingBackendInit.then(()=>{});if(this.backendInstance!=null)return;const e=this.getSortedBackends();for(let t=0;t<e.length;t++){const s=e[t];if(await this.initializeBackend(s).success){await this.setBackend(s);return}}throw new Error("Could not initialize any backends, all backend initializations failed.")}get backend(){if(this.pendingBackendInit!=null)throw new Error(`Backend '${this.backendName}' has not yet been initialized. Make sure to await tf.ready() or await tf.setBackend() before calling other methods`);if(this.backendInstance==null){const{name:e,asyncInit:t}=this.initializeBackendsAndReturnBest();if(t)throw new Error(`The highest priority backend '${e}' has not yet been initialized. Make sure to await tf.ready() or await tf.setBackend() before calling other methods`);this.setBackend(e)}return this.backendInstance}backendNames(){return Object.keys(this.registryFactory)}findBackend(e){if(!(e in this.registry))if(e in this.registryFactory){const{asyncInit:t}=this.initializeBackend(e);if(t)return null}else return null;return this.registry[e]}findBackendFactory(e){return e in this.registryFactory?this.registryFactory[e].factory:null}registerBackend(e,t,s=1){return e in this.registryFactory?(Dn(`${e} backend was already registered. Reusing existing backend factory.`),!1):(this.registryFactory[e]={factory:t,priority:s},!0)}async setBackend(e){if(this.registryFactory[e]==null)throw new Error(`Backend name '${e}' not found in registry`);if(this.backendName=e,this.registry[e]==null){this.backendInstance=null;const{success:t,asyncInit:s}=this.initializeBackend(e);if(!(s?await t:t))return!1}return this.backendInstance=this.registry[e],this.setupRegisteredKernels(),this.profiler=new nx(this.backendInstance),!0}setupRegisteredKernels(){Ta(this.backendName).forEach(t=>{t.setupFunc!=null&&t.setupFunc(this.backendInstance)})}disposeRegisteredKernels(e){Ta(e).forEach(s=>{s.disposeFunc!=null&&s.disposeFunc(this.registry[e])})}initializeBackend(e){const t=this.registryFactory[e];if(t==null)throw new Error(`Cannot initialize backend ${e}, no registration found.`);try{const s=t.factory();if(s&&!(s instanceof dh)&&typeof s.then=="function"){const r=++this.pendingBackendInitId,a=s.then(o=>r<this.pendingBackendInitId?!1:(this.registry[e]=o,this.pendingBackendInit=null,!0)).catch(o=>(r<this.pendingBackendInitId||(this.pendingBackendInit=null,Dn(`Initialization of backend ${e} failed`),Dn(o.stack||o.message)),!1));return this.pendingBackendInit=a,{success:a,asyncInit:!0}}else return this.registry[e]=s,{success:!0,asyncInit:!1}}catch(s){return Dn(`Initialization of backend ${e} failed`),Dn(s.stack||s.message),{success:!1,asyncInit:!1}}}removeBackend(e){if(!(e in this.registryFactory))throw new Error(`${e} backend not found in registry`);this.backendName===e&&this.pendingBackendInit!=null&&this.pendingBackendInitId++,e in this.registry&&(this.disposeRegisteredKernels(e),this.registry[e].dispose(),delete this.registry[e]),delete this.registryFactory[e],this.backendName===e&&(this.pendingBackendInit=null,this.backendName=null,this.backendInstance=null)}getSortedBackends(){if(Object.keys(this.registryFactory).length===0)throw new Error("No backend found in registry.");return Object.keys(this.registryFactory).sort((e,t)=>this.registryFactory[t].priority-this.registryFactory[e].priority)}initializeBackendsAndReturnBest(){const e=this.getSortedBackends();for(let t=0;t<e.length;t++){const s=e[t],{success:r,asyncInit:a}=this.initializeBackend(s);if(a||r)return{name:s,asyncInit:a}}throw new Error("Could not initialize any backends, all backend initializations failed.")}moveData(e,t){const s=this.state.tensorInfo.get(t),r=s.backend,a=this.readSync(t),o=r.refCount(t);r.disposeData(t,!0),s.backend=e,e.move(t,a,s.shape,s.dtype,o),this.shouldCheckForMemLeaks()&&this.state.numDataMovesStack[this.state.numDataMovesStack.length-1]++}tidy(e,t){let s=null;if(t==null){if(typeof e!="function")throw new Error("Please provide a function to tidy()");t=e}else{if(typeof e!="string"&&!(e instanceof String))throw new Error("When calling with two arguments, the first argument to tidy() must be a string");if(typeof t!="function")throw new Error("When calling with two arguments, the 2nd argument to tidy() must be a function");s=e}let r;return this.scopedRun(()=>this.startScope(s),()=>this.endScope(r),()=>(r=t(),r instanceof Promise&&console.error("Cannot return a Promise inside of tidy."),r))}scopedRun(e,t,s){e();try{const r=s();return t(),r}catch(r){throw t(),r}}nextTensorId(){return Yr.nextTensorId++}nextVariableId(){return Yr.nextVariableId++}clone(e){const t=P.runKernel(Fi,{x:e}),s={x:e},r=o=>({x:()=>{const i="float32",u={x:o},l={dtype:i};return P.runKernel(Di,u,l)}}),a=[];return this.addTapeNode(this.state.activeScope.name,s,[t],r,a,{}),t}runKernel(e,t,s){if(this.backendName==null&&this.backend,!(As(e,this.backendName)!=null))throw new Error(`Kernel '${e}' not registered for backend '${this.backendName}'`);return this.runKernelFunc({kernelName:e,inputs:t,attrs:s})}shouldCheckForMemLeaks(){return this.ENV.getBool("IS_TEST")}checkKernelForMemLeak(e,t,s){const r=this.backend.numDataIds();let a=0;s.forEach(u=>{a+=u.dtype==="complex64"?3:1});const o=this.state.numDataMovesStack[this.state.numDataMovesStack.length-1],i=r-t-a-o;if(i>0)throw new Error(`Backend '${this.backendName}' has an internal memory leak (${i} data ids) after running '${e}'`)}runKernelFunc(e){let t,s=[];const r=this.isTapeOn(),a=this.state.numBytes,o=this.state.numTensors;this.shouldCheckForMemLeaks()&&this.state.numDataMovesStack.push(0);let i;this.backendName==null&&this.backend;let u;const l=To(e)?e.kernelName:this.state.activeScope!=null?this.state.activeScope.name:"";if(To(e)){const{kernelName:E,inputs:I,attrs:T}=e;this.backendName==null&&this.backend;const F=As(E,this.backendName);O(F!=null,()=>`Cannot find registered kernel '${E}' for backend '${this.backendName}'`),i=()=>{const M=this.backend.numDataIds();u=F.kernelFunc({inputs:I,attrs:T,backend:this.backend});const D=Array.isArray(u)?u:[u];this.shouldCheckForMemLeaks()&&this.checkKernelForMemLeak(E,M,D);const C=D.map(U=>U.rank!=null?U:this.makeTensorFromTensorInfo(U));if(r){const U=this.getTensorsForGradient(E,I,C);s=this.saveTensorsForBackwardMode(U)}return C}}else{const{forwardFunc:E}=e,I=T=>{r&&(s=T.map(F=>this.keep(this.clone(F))))};i=()=>{const T=this.backend.numDataIds();u=this.tidy(()=>E(this.backend,I));const F=Array.isArray(u)?u:[u];return this.shouldCheckForMemLeaks()&&this.checkKernelForMemLeak(l,T,F),F}}const{inputs:f,attrs:g}=e,b=To(e)?null:e.backwardsFunc;let N;return this.scopedRun(()=>this.state.kernelDepth++,()=>this.state.kernelDepth--,()=>{!this.ENV.getBool("DEBUG")&&!this.state.profiling?t=i():(N=this.profiler.profileKernel(l,f,()=>i()),this.ENV.getBool("DEBUG")&&this.profiler.logKernelProfile(N),t=N.outputs)}),r&&this.addTapeNode(l,f,t,b,s,g),this.state.profiling&&this.state.activeProfile.kernels.push({name:l,bytesAdded:this.state.numBytes-a,totalBytesSnapshot:this.state.numBytes,tensorsAdded:this.state.numTensors-o,totalTensorsSnapshot:this.state.numTensors,inputShapes:Object.keys(f).map(E=>f[E]!=null?f[E].shape:null),outputShapes:t.map(E=>E.shape),kernelTimeMs:N.timeMs,extraInfo:N.extraInfo}),Array.isArray(u)?t:t[0]}saveTensorsForBackwardMode(e){return e.map(s=>this.keep(this.clone(s)))}getTensorsForGradient(e,t,s){const r=Lo(e);if(r!=null){const a=r.inputsToSave||[],o=r.outputsToSave||[];let i;r.saveAllInputs?(O(Array.isArray(t),()=>"saveAllInputs is true, expected inputs to be an array."),i=Object.keys(t).map(l=>t[l])):i=a.map(l=>t[l]);const u=s.filter((l,f)=>o[f]);return i.concat(u)}return[]}makeTensor(e,t,s,r){if(e==null)throw new Error("Values passed to engine.makeTensor() are null");s=s||"float32",r=r||this.backend;let a=e;s==="string"&&Fn(e[0])&&(a=e.map(u=>Vs(u)));const o=r.write(a,t,s),i=new Ve(t,s,o,this.nextTensorId());if(this.trackTensor(i,r),s==="string"){const u=this.state.tensorInfo.get(o),l=vh(a);this.state.numBytes+=l-u.bytes,u.bytes=l}return i}makeTensorFromDataId(e,t,s,r){s=s||"float32";const a={dataId:e,shape:t,dtype:s};return this.makeTensorFromTensorInfo(a,r)}makeTensorFromTensorInfo(e,t){const{dataId:s,shape:r,dtype:a}=e,o=new Ve(r,a,s,this.nextTensorId());return this.trackTensor(o,t),o}makeVariable(e,t=!0,s,r){s=s||this.nextVariableId().toString(),r!=null&&r!==e.dtype&&(e=e.cast(r));const a=new Is(e,t,s,this.nextTensorId());if(this.state.registeredVariables[a.name]!=null)throw new Error(`Variable with name ${a.name} was already registered`);return this.state.registeredVariables[a.name]=a,this.incRef(a,this.backend),a}trackTensor(e,t){this.state.numTensors++,e.dtype==="string"&&this.state.numStringTensors++;let s=0;e.dtype!=="complex64"&&e.dtype!=="string"&&(s=e.size*Sa(e.dtype)),this.state.numBytes+=s,this.state.tensorInfo.has(e.dataId)||(this.state.numDataBuffers++,this.state.tensorInfo.set(e.dataId,{backend:t||this.backend,dtype:e.dtype,shape:e.shape,bytes:s})),e instanceof Is||this.track(e)}incRef(e,t){this.trackTensor(e,t),this.backend.incRef(e.dataId)}removeDataId(e,t){this.state.tensorInfo.has(e)&&this.state.tensorInfo.get(e).backend===t&&(this.state.tensorInfo.delete(e),this.state.numDataBuffers--)}disposeTensor(e){if(!this.state.tensorInfo.has(e.dataId))return;const t=this.state.tensorInfo.get(e.dataId);if(this.state.numTensors--,e.dtype==="string"&&(this.state.numStringTensors--,this.state.numBytes-=t.bytes),e.dtype!=="complex64"&&e.dtype!=="string"){const s=e.size*Sa(e.dtype);this.state.numBytes-=s}t.backend.disposeData(e.dataId)&&this.removeDataId(e.dataId,t.backend)}disposeVariables(){for(const e in this.state.registeredVariables){const t=this.state.registeredVariables[e];this.disposeVariable(t)}}disposeVariable(e){this.disposeTensor(e),this.state.registeredVariables[e.name]!=null&&delete this.state.registeredVariables[e.name]}memory(){const e=this.backend.memory();return e.numTensors=this.state.numTensors,e.numDataBuffers=this.state.numDataBuffers,e.numBytes=this.state.numBytes,this.state.numStringTensors>0&&(e.unreliable=!0,e.reasons==null&&(e.reasons=[]),e.reasons.push("Memory usage by string tensors is approximate (2 bytes per character)")),e}async profile(e){this.state.profiling=!0;const t=this.state.numBytes,s=this.state.numTensors;this.state.activeProfile.kernels=[],this.state.activeProfile.result=await e(),this.state.profiling=!1,this.state.activeProfile.peakBytes=Math.max(...this.state.activeProfile.kernels.map(r=>r.totalBytesSnapshot)),this.state.activeProfile.newBytes=this.state.numBytes-t,this.state.activeProfile.newTensors=this.state.numTensors-s;for(const r of this.state.activeProfile.kernels)r.kernelTimeMs=await r.kernelTimeMs,r.extraInfo=await r.extraInfo;return this.state.activeProfile}isTapeOn(){return this.state.gradientDepth>0&&this.state.kernelDepth===0}addTapeNode(e,t,s,r,a,o){const i={id:this.state.nextTapeNodeId++,kernelName:e,inputs:t,outputs:s,saved:a},u=Lo(e);u!=null&&(r=u.gradFunc),r!=null&&(i.gradient=l=>(l=l.map((f,g)=>{if(f==null){const b=s[g],N=Wa(b.size,b.dtype);return this.makeTensor(N,b.shape,b.dtype)}return f}),r(l.length>1?l:l[0],a,o))),this.state.activeTape.push(i)}keep(e){return e.kept=!0,e}startTape(){this.state.gradientDepth===0&&(this.state.activeTape=[]),this.state.gradientDepth++}endTape(){this.state.gradientDepth--}startScope(e){const t={track:[],name:"unnamed scope",id:this.state.nextScopeId++};e&&(t.name=e),this.state.scopeStack.push(t),this.state.activeScope=t}endScope(e){const t=Li(e),s=new Set(t.map(a=>a.id));for(let a=0;a<this.state.activeScope.track.length;a++){const o=this.state.activeScope.track[a];!o.kept&&!s.has(o.id)&&o.dispose()}const r=this.state.scopeStack.pop();this.state.activeScope=this.state.scopeStack.length===0?null:this.state.scopeStack[this.state.scopeStack.length-1],t.forEach(a=>{!a.kept&&a.scopeId===r.id&&this.track(a)})}gradients(e,t,s,r=!1){if(O(t.length>0,()=>"gradients() received an empty list of xs."),s!=null&&s.dtype!=="float32")throw new Error(`dy must have 'float32' dtype, but has '${s.dtype}'`);const a=this.scopedRun(()=>this.startTape(),()=>this.endTape(),()=>this.tidy("forward",e));O(a instanceof Ve,()=>"The result y returned by f() must be a tensor.");const o=ax(this.state.activeTape,t,a);if(!r&&o.length===0&&t.length>0)throw new Error("Cannot compute gradient of y=f(x) with respect to x. Make sure that the f you passed encloses all operations that lead from x to y.");return this.tidy("backward",()=>{const i={};i[a.id]=s??gx(a.shape),ox(i,o,l=>this.tidy(l),yx);const u=t.map(l=>i[l.id]);return this.state.gradientDepth===0&&(this.state.activeTape.forEach(l=>{for(const f of l.saved)f.dispose()}),this.state.activeTape=null),{value:a,grads:u}})}customGrad(e){return O(Wn(e),()=>"The f passed in customGrad(f) must be a function."),(...t)=>{O(t.every(i=>i instanceof Ve),()=>"The args passed in customGrad(f)(x1, x2,...) must all be tensors");let s;const r={};t.forEach((i,u)=>{r[u]=i});const a=(i,u)=>(s=e(...t,u),O(s.value instanceof Ve,()=>"The function f passed in customGrad(f) must return an object where `obj.value` is a tensor"),O(Wn(s.gradFunc),()=>"The function f passed in customGrad(f) must return an object where `obj.gradFunc` is a function."),s.value),o=(i,u)=>{const l=s.gradFunc(i,u),f=Array.isArray(l)?l:[l];O(f.length===t.length,()=>"The function f passed in customGrad(f) must return an object where `obj.gradFunc` is a function that returns the same number of tensors as inputs passed to f(...)."),O(f.every(b=>b instanceof Ve),()=>"The function f passed in customGrad(f) must return an object where `obj.gradFunc` is a function that returns a list of only tensors.");const g={};return f.forEach((b,N)=>{g[N]=()=>b}),g};return this.runKernelFunc({forwardFunc:a,backwardsFunc:o,inputs:r})}}readSync(e){return this.state.tensorInfo.get(e).backend.readSync(e)}read(e){return this.state.tensorInfo.get(e).backend.read(e)}readToGPU(e,t){return this.state.tensorInfo.get(e).backend.readToGPU(e,t)}async time(e){const t=$s(),s=await this.backend.time(e);return s.wallMs=$s()-t,s}track(e){return this.state.activeScope!=null&&(e.scopeId=this.state.activeScope.id,this.state.activeScope.track.push(e)),e}get registeredVariables(){return this.state.registeredVariables}reset(){this.pendingBackendInitId++,this.state.dispose(),this.ENV.reset(),this.state=new Tl;for(const e in this.registry)this.disposeRegisteredKernels(e),this.registry[e].dispose(),delete this.registry[e];this.backendName=null,this.backendInstance=null,this.pendingBackendInit=null}}Yr.nextTensorId=0;Yr.nextVariableId=0;function gx(n){const e=Ii(Ce(n),"float32");return P.makeTensor(e,n,"float32")}function Cp(){const n=kh();if(n._tfengine==null){const e=new _h(n);n._tfengine=new Yr(e)}return vw(n._tfengine.ENV),cx(()=>n._tfengine),n._tfengine}const P=Cp();function yx(n,e){const t={a:n,b:e};return P.runKernel(ji,t)}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function bx(){return typeof navigator<"u"&&navigator!=null}let Ko;function vx(n){Ko=n}function wx(n){if(Ko!==void 0)return Ko;if(n||bx()){if(n||(n=navigator),n.product==="ReactNative")return!0;const e=n.userAgent||n.vendor||(typeof window<"u"?window.opera:"");if(!e){const t=n;return t.userAgentData&&t.userAgentData.mobile}return/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i.test(e)||/1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(e.substr(0,4))}return!1}function Op(){return typeof window<"u"&&window.document!=null||typeof WorkerGlobalScope<"u"}const xx=Object.freeze(Object.defineProperty({__proto__:null,isBrowser:Op,isMobile:wx,mockIsMobile:vx},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const yt=me();yt.registerFlag("DEBUG",()=>!1,n=>{n&&console.warn("Debugging mode is ON. The output of every math call will be downloaded to CPU and checked for NaNs. This significantly impacts performance.")});yt.registerFlag("IS_BROWSER",()=>Op());yt.registerFlag("IS_NODE",()=>typeof process<"u"&&typeof process.versions<"u"&&typeof process.versions.node<"u");yt.registerFlag("IS_CHROME",()=>typeof navigator<"u"&&navigator!=null&&navigator.userAgent!=null&&/Chrome/.test(navigator.userAgent)&&/Google Inc/.test(navigator.vendor));yt.registerFlag("IS_SAFARI",()=>typeof navigator<"u"&&navigator!=null&&navigator.userAgent!=null&&/Safari/.test(navigator.userAgent)&&/Apple/.test(navigator.vendor));yt.registerFlag("PROD",()=>!1);yt.registerFlag("TENSORLIKE_CHECK_SHAPE_CONSISTENCY",()=>yt.getBool("DEBUG"));yt.registerFlag("DEPRECATION_WARNINGS_ENABLED",()=>!0);yt.registerFlag("IS_TEST",()=>!1);yt.registerFlag("CHECK_COMPUTATION_FOR_ERRORS",()=>yt.getBool("DEBUG"));yt.registerFlag("WRAP_TO_IMAGEBITMAP",()=>!1);yt.registerFlag("CANVAS2D_WILL_READ_FREQUENTLY_FOR_GPU",()=>!1);yt.registerFlag("USE_SETTIMEOUTCUSTOM",()=>!1);/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function nn(n,e){let t=n;if(Je(n))return e==="string"?[]:[n.length];if(Tp(n)){const r=n.channels||"RGBA";return[n.height,n.width*r.length]}else if(Ap(n))return[n.buffer.size/(e==null?4:Sa(e))];if(!Array.isArray(n))return[];const s=[];for(;Array.isArray(t)||Je(t)&&e!=="string";)s.push(t.length),t=t[0];return Array.isArray(n)&&me().getBool("TENSORLIKE_CHECK_SHAPE_CONSISTENCY")&&jp(n,s,[]),s}function jp(n,e,t){if(t=t||[],!Array.isArray(n)&&!Je(n)){O(e.length===0,()=>`Element arr[${t.join("][")}] is a primitive, but should be an array/TypedArray of ${e[0]} elements`);return}O(e.length>0,()=>`Element arr[${t.join("][")}] should be a primitive, but is an array of ${n.length} elements`),O(n.length===e[0],()=>`Element arr[${t.join("][")}] should have ${e[0]} elements, but has ${n.length} elements`);const s=e.slice(1);for(let r=0;r<n.length;++r)jp(n[r],s,t.concat(r))}function Al(n,e,t,s){if(n!=="string_or_numeric"){if(n==null)throw new Error("Expected dtype cannot be null.");if(n!=="numeric"&&n!==e||n==="numeric"&&e==="string")throw new Error(`Argument '${t}' passed to '${s}' must be ${n} tensor, but got ${e} tensor`)}}function A(n,e,t,s="numeric"){if(n instanceof Ep())return Al(s,n.dtype,e,t),n;let r=Bs(n);if(r!=="string"&&["bool","int32","float32"].indexOf(s)>=0&&(r=s),Al(s,r,e,t),n==null||!Je(n)&&!Array.isArray(n)&&typeof n!="number"&&typeof n!="boolean"&&typeof n!="string"){const u=n==null?"null":n.constructor.name;throw new Error(`Argument '${e}' passed to '${t}' must be a Tensor or TensorLike, but got '${u}'`)}const a=nn(n,r);!Je(n)&&!Array.isArray(n)&&(n=[n]);const i=r!=="string"?qa(n,r):Gn(n,[],!0);return P.makeTensor(i,a,r)}function Cs(n,e,t,s="numeric"){if(!Array.isArray(n))throw new Error(`Argument ${e} passed to ${t} must be a \`Tensor[]\` or \`TensorLike[]\``);return n.map((a,o)=>A(a,`${e}[${o}]`,t,s))}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Bi="__op";function R(n){const e=Object.keys(n);if(e.length!==1)throw new Error(`Please provide an object with a single key (operation name) mapping to a function. Got an object with ${e.length} keys.`);let t=e[0];const s=n[t];t.endsWith("_")&&(t=t.substring(0,t.length-1)),t=t+Bi;const r=(...a)=>{P.startScope(t);try{const o=s(...a);return qn(o)&&console.error("Cannot return a Promise inside of tidy."),P.endScope(o),o}catch(o){throw P.endScope(null),o}};return Object.defineProperty(r,"name",{value:t,configurable:!0}),r}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Nx(n,e){const t=A(n,"real","complex"),s=A(e,"imag","complex");mt(t.shape,s.shape,`real and imag shapes, ${t.shape} and ${s.shape}, must match in call to tf.complex().`);const r={real:t,imag:s};return P.runKernel(Hh,r)}const Nn=R({complex_:Nx});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Zn(n,e,t,s){if(s==null)s=Bs(n);else if(s==="complex64")throw new Error("Cannot construct a complex64 tensor directly. Please use tf.complex(real, imag).");if(Ap(n)||Tp(n)){if(s!=="float32"&&s!=="int32")throw new Error(`Creating tensor from GPU data only supports 'float32'|'int32' dtype, while the dtype is ${s}.`);return P.backend.createTensorFromGPUData(n,e||t,s)}if(!Je(n)&&!Array.isArray(n)&&typeof n!="number"&&typeof n!="boolean"&&typeof n!="string")throw new Error("values passed to tensor(values) must be a number/boolean/string or an array of numbers/booleans/strings, or a TypedArray");if(e!=null){At(e);const r=Ce(e),a=Ce(t);O(r===a,()=>`Based on the provided shape, [${e}], the tensor should have ${r} values but has ${a}`);for(let o=0;o<t.length;++o){const i=t[o],u=o===t.length-1?i!==Ce(e.slice(o)):!0;O(t[o]===e[o]||!u,()=>`Error creating a new Tensor. Inferred shape (${t}) does not match the provided shape (${e}). `)}}return!Je(n)&&!Array.isArray(n)&&(n=[n]),e=e||t,n=s!=="string"?qa(n,s):Gn(n,[],!0),P.makeTensor(n,e,s)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Wt(n,e,t){const s=nn(n,t);return Zn(n,e,s,t)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const br={float32:4,float16:2,int32:4,uint16:2,uint8:1,bool:1,complex64:8};class Kt{static join(e){return new Kt(e).slice()}constructor(e){if(this.shards=[],this.previousShardIndex=0,e==null||(e instanceof Array||(e=[e]),e=e.map(s=>Je(s)?s.buffer:s),e.length===0))return;this.bufferUniformSize=e[0].byteLength;let t=0;for(let s=0;s<e.length;s++){const r=e[s];s!==e.length-1&&r.byteLength!==this.bufferUniformSize&&(this.bufferUniformSize=void 0);const a=t+r.byteLength;this.shards.push({buffer:r,start:t,end:a}),t=a}this.shards.length===0&&(this.byteLength=0),this.byteLength=this.shards[this.shards.length-1].end}slice(e=0,t=this.byteLength){if(this.shards.length===0)return new ArrayBuffer(0);if(e=isNaN(Number(e))?0:e,t=isNaN(Number(t))?0:t,e=Math.max(0,e),t=Math.min(this.byteLength,t),t<=e)return new ArrayBuffer(0);const s=this.findShardForByte(e);if(s===-1)throw new Error(`Could not find start shard for byte ${e}`);const r=t-e,a=new ArrayBuffer(r),o=new Uint8Array(a);let i=0;for(let u=s;u<this.shards.length;u++){const l=this.shards[u],g=e+i-l.start,b=i,E=Math.min(t,l.end)-l.start,I=new Uint8Array(l.buffer,g,E-g);if(o.set(I,b),i+=I.length,t<l.end)break}return a}findShardForByte(e){if(this.shards.length===0||e<0||e>=this.byteLength)return-1;if(this.bufferUniformSize!=null)return this.previousShardIndex=Math.floor(e/this.bufferUniformSize),this.previousShardIndex;function t(r){return e<r.start?-1:e>=r.end?1:0}if(t(this.shards[this.previousShardIndex])===0)return this.previousShardIndex;const s=_x(this.shards,t);return s===-1?-1:(this.previousShardIndex=s,this.previousShardIndex)}}function _x(n,e){let t=0,s=n.length;for(;t<=s;){const r=Math.floor((s-t)/2)+t,a=e(n[r]);if(a===0)return r;a<0?s=r:t=r+1}return-1}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function kx(){me().set("PROD",!0)}function Sx(){me().set("DEBUG",!0)}function Ex(){me().set("DEPRECATION_WARNINGS_ENABLED",!1),console.warn("TensorFlow.js deprecation warnings have been disabled.")}function Tx(n){me().getBool("DEPRECATION_WARNINGS_ENABLED")&&console.warn(n+" You can disable deprecation warnings with tf.disableDeprecationWarnings().")}function Ax(){P.disposeVariables()}function $x(){return P}function Ix(){return P.memory()}function Cx(n){return P.profile(n)}function Se(n,e){return P.tidy(n,e)}function ft(n){Li(n).forEach(t=>t.dispose())}function Vt(n){return P.keep(n)}function Ox(n){return P.time(n)}function jx(n){return P.setBackend(n)}function Dx(){return P.ready()}function Dp(){return P.backendName}function Rx(n){P.removeBackend(n)}function Fx(n){return P.findBackend(n)}function Px(n){return P.findBackendFactory(n)}function Mx(n,e,t=1){return P.registerBackend(n,e,t)}function Rp(){return P.backend}function zx(n,e){me().setPlatform(n,e)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Hn=4;async function Lx(n,e){const t=[],s=[],r=Array.isArray(n)?n.map(o=>o.name):Object.keys(n);for(let o=0;o<r.length;++o){const i=r[o],u=Array.isArray(n)?n[o].tensor:n[i];if(u.dtype!=="float32"&&u.dtype!=="int32"&&u.dtype!=="bool"&&u.dtype!=="string"&&u.dtype!=="complex64")throw new Error(`Unsupported dtype in weight '${i}': ${u.dtype}`);const l={name:i,shape:u.shape,dtype:u.dtype};if(u.dtype==="string"){const f=new Promise(async g=>{const b=await u.bytes(),N=b.reduce((T,F)=>T+F.length,0)+Hn*b.length,E=new Uint8Array(N);let I=0;for(let T=0;T<b.length;T++){const F=b[T],M=new Uint8Array(new Uint32Array([F.length]).buffer);E.set(M,I),I+=Hn,E.set(F,I),I+=F.length}g(E)});s.push(f)}else s.push(u.data());e!=null&&(l.group=e),t.push(l)}const a=await Promise.all(s);return{data:Vx(a),specs:t}}function Fp(n,e){const t=new Kt(n),s={};let r=0;for(const a of e){const o=Bx(a,(i,u)=>t.slice(r+i,r+u));s[a.name]=Pp(a,t.slice(r,r+o)),r+=o}return s}function Bx(n,e){const t=Ce(n.shape);let s;if("quantization"in n){const r=n.quantization;s=br[r.dtype]}else if(n.dtype==="string"){let r=0;for(let a=0;a<t;a++)r+=Hn+new Uint32Array(e(r,r+Hn))[0];return r}else s=br[n.dtype];return t*s}async function Ux(n,e){const t=Ce(n.shape);let s;if("quantization"in n){const r=n.quantization;s=br[r.dtype]}else if(n.dtype==="string"){let r=0;for(let a=0;a<t;a++)r+=Hn+new Uint32Array(await e(r,r+Hn))[0];return r}else s=br[n.dtype];return t*s}function Pp(n,e){const t=n.name,s=n.dtype,r=n.shape,a=Ce(r);let o,i=0;if("quantization"in n){const u=n.quantization;if(u.dtype==="uint8"||u.dtype==="uint16"){if(!("min"in u&&"scale"in u))throw new Error(`Weight ${n.name} with quantization ${u.dtype} doesn't have corresponding metadata min and scale.`)}else if(u.dtype==="float16"){if(s!=="float32")throw new Error(`Weight ${n.name} is quantized with ${u.dtype} which only supports weights of type float32 not ${s}.`)}else throw new Error(`Weight ${n.name} has unknown quantization dtype ${u.dtype}. Supported quantization dtypes are: 'uint8', 'uint16', and 'float16'.`);const l=br[u.dtype],f=u.dtype==="uint8"?new Uint8Array(e):new Uint16Array(e);if(s==="float32")if(u.dtype==="uint8"||u.dtype==="uint16"){o=new Float32Array(f.length);for(let g=0;g<f.length;g++){const b=f[g];o[g]=b*u.scale+u.min}}else if(u.dtype==="float16")o=Yx()(f);else throw new Error(`Unsupported quantization type ${u.dtype} for weight type float32.`);else if(s==="int32"){if(u.dtype!=="uint8"&&u.dtype!=="uint16")throw new Error(`Unsupported quantization type ${u.dtype} for weight type int32.`);o=new Int32Array(f.length);for(let g=0;g<f.length;g++){const b=f[g];o[g]=Math.round(b*u.scale+u.min)}}else throw new Error(`Unsupported dtype in weight '${t}': ${s}`);i+=a*l}else if(s==="string"){const u=Ce(n.shape);o=[];for(let l=0;l<u;l++){const f=new Uint32Array(e.slice(i,i+Hn))[0];i+=Hn;const g=new Uint8Array(e.slice(i,i+f));o.push(g),i+=f}}else{const u=br[s];if(s==="float32")o=new Float32Array(e);else if(s==="int32")o=new Int32Array(e);else if(s==="bool")o=new Uint8Array(e);else if(s==="complex64"){o=new Float32Array(e);const l=new Float32Array(o.length/2),f=new Float32Array(o.length/2);for(let E=0;E<l.length;E++)l[E]=o[E*2],f[E]=o[E*2+1];const g=Wt(l,r,"float32"),b=Wt(f,r,"float32"),N=Nn(g,b);return g.dispose(),b.dispose(),N}else throw new Error(`Unsupported dtype in weight '${t}': ${s}`);i+=a*u}return Wt(o,r,s)}async function $l(n,e,t){let s=new Uint8Array(e);for(;s.byteLength<t;){const{done:r,value:a}=await n.read();if(r&&a==null){const i=t-s.byteLength;throw new Error(`Reader is done but ${i} bytes are still expected`)}const o=new Uint8Array(s.length+a.byteLength);o.set(s,0),o.set(new Uint8Array(a),s.length),s=o}return s.buffer}async function Mp(n,e){const t={},s=n.getReader();let r=new ArrayBuffer(0);for(const a of e){const o=await Ux(a,async(l,f)=>(r=await $l(s,r,f),r.slice(l,f)));r=await $l(s,r,o);const i=r.slice(0,o);r=r.slice(o);const u=Pp(a,i);if(t[a.name]=u,Dp()==="webgpu"){const l=Rp();"uploadToGPU"in l&&Ce(u.shape)>=me().get("WEBGPU_CPU_HANDOFF_SIZE_THRESHOLD")&&l.uploadToGPU(u.dataId)}}return t}function Vx(n){if(n===null)throw new Error(`Invalid input value: ${JSON.stringify(n)}`);let e=0;const t=[];n.forEach(a=>{if(e+=a.byteLength,t.push(a.byteLength===a.buffer.byteLength?a:new a.constructor(a)),!(a instanceof Float32Array||a instanceof Int32Array||a instanceof Uint8Array))throw new Error(`Unsupported TypedArray subtype: ${a.constructor.name}`)});const s=new Uint8Array(e);let r=0;return t.forEach(a=>{s.set(new Uint8Array(a.buffer),r),r+=a.byteLength}),s.buffer}const Ui=typeof Buffer<"u"&&(typeof Blob>"u"||typeof atob>"u"||typeof btoa>"u");function Il(n){return Ui?Buffer.byteLength(n,"utf8"):new Blob([n]).size}function Wx(n){if(Ui)return Buffer.from(n).toString("base64");const e=new Uint8Array(n);let t="";for(let s=0,r=e.length;s<r;s++)t+=String.fromCharCode(e[s]);return btoa(t)}function qx(n){if(Ui){const s=Buffer.from(n,"base64");return s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength)}const e=atob(n),t=new Uint8Array(e.length);for(let s=0;s<e.length;++s)t.set([e.charCodeAt(s)],s);return t.buffer}function Gx(n){return Kt.join(n)}function Cl(n){const e="/";for(n=n.trim();n.endsWith(e);)n=n.slice(0,n.length-1);const t=n.split(e);return t[t.length-1]}function zp(n,e){const t={modelTopology:n.modelTopology,format:n.format,generatedBy:n.generatedBy,convertedBy:n.convertedBy,weightsManifest:e};return n.signature!=null&&(t.signature=n.signature),n.userDefinedMetadata!=null&&(t.userDefinedMetadata=n.userDefinedMetadata),n.modelInitializer!=null&&(t.modelInitializer=n.modelInitializer),n.initializerSignature!=null&&(t.initializerSignature=n.initializerSignature),n.trainingConfig!=null&&(t.trainingConfig=n.trainingConfig),t}function Lp(n,e,t){const s={modelTopology:n.modelTopology,format:n.format,generatedBy:n.generatedBy,convertedBy:n.convertedBy};if(n.trainingConfig!=null&&(s.trainingConfig=n.trainingConfig),n.weightsManifest!=null){if(!e)throw new Error("modelJSON has weightsManifest but weightSpecs is null");if(!t)throw new Error("modelJSON has weightsManifest but weightData is null");s.weightSpecs=e,s.weightData=t}return n.signature!=null&&(s.signature=n.signature),n.userDefinedMetadata!=null&&(s.userDefinedMetadata=n.userDefinedMetadata),n.modelInitializer!=null&&(s.modelInitializer=n.modelInitializer),n.initializerSignature!=null&&(s.initializerSignature=n.initializerSignature),s}async function Vi(n,e){let t,s;return n.weightsManifest!=null&&([t,s]=await e(n.weightsManifest)),Lp(n,t,s)}function Ws(n){if(n.modelTopology instanceof ArrayBuffer)throw new Error("Expected JSON model topology, received ArrayBuffer.");return{dateSaved:new Date,modelTopologyType:"JSON",modelTopologyBytes:n.modelTopology==null?0:Il(JSON.stringify(n.modelTopology)),weightSpecsBytes:n.weightSpecs==null?0:Il(JSON.stringify(n.weightSpecs)),weightDataBytes:n.weightData==null?0:new Kt(n.weightData).byteLength}}function Xo(n){const e=[];for(const t of n)e.push(...t.weights);return e}function Hx(){const n=t=>{let s=t<<13,r=0;for(;!(s&8388608);)r-=8388608,s<<=1;return s&=-8388609,r+=947912704,s|r},e=new Uint32Array(2048);e[0]=0;for(let t=1;t<1024;t++)e[t]=n(t);for(let t=1024;t<2048;t++)e[t]=939524096+(t-1024<<13);return e}function Kx(){const n=new Uint32Array(64);n[0]=0,n[31]=1199570944,n[32]=2147483648,n[63]=3347054592;for(let e=1;e<31;e++)n[e]=e<<23;for(let e=33;e<63;e++)n[e]=2147483648+(e-32<<23);return n}function Xx(){const n=new Uint32Array(64);for(let e=0;e<64;e++)n[e]=1024;return n[0]=n[32]=0,n}function Yx(){const n=Hx(),e=Kx(),t=Xx();return s=>{const r=new ArrayBuffer(4*s.length),a=new Uint32Array(r);for(let o=0;o<s.length;o++){const i=s[o],u=n[t[i>>10]+(i&1023)]+e[i>>10];a[o]=u}return new Float32Array(r)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Ue{constructor(){this.saveRouters=[],this.loadRouters=[]}static getInstance(){return Ue.instance==null&&(Ue.instance=new Ue),Ue.instance}static registerSaveRouter(e){Ue.getInstance().saveRouters.push(e)}static registerLoadRouter(e){Ue.getInstance().loadRouters.push(e)}static getSaveHandlers(e){return Ue.getHandlers(e,"save")}static getLoadHandlers(e,t){return Ue.getHandlers(e,"load",t)}static getHandlers(e,t,s){const r=[];return(t==="load"?Ue.getInstance().loadRouters:Ue.getInstance().saveRouters).forEach(o=>{const i=o(e,s);i!==null&&r.push(i)}),r}}const Zx=n=>Ue.registerSaveRouter(n),Jx=n=>Ue.registerLoadRouter(n),Qx=n=>Ue.getSaveHandlers(n),e2=(n,e)=>Ue.getLoadHandlers(n,e);/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Yo="tensorflowjs",Zo=1,fr="models_store",Pn="model_info_store";function Bp(){if(!me().getBool("IS_BROWSER"))throw new Error("Failed to obtain IndexedDB factory because the current environmentis not a web browser.");const n=typeof window>"u"?self:window,e=n.indexedDB||n.mozIndexedDB||n.webkitIndexedDB||n.msIndexedDB||n.shimIndexedDB;if(e==null)throw new Error("The current browser does not appear to support IndexedDB.");return e}function Jo(n){const e=n.result;e.createObjectStore(fr,{keyPath:"modelPath"}),e.createObjectStore(Pn,{keyPath:"modelPath"})}class vr{constructor(e){if(this.indexedDB=Bp(),e==null||!e)throw new Error("For IndexedDB, modelPath must not be null, undefined or empty.");this.modelPath=e}async save(e){if(e.modelTopology instanceof ArrayBuffer)throw new Error("BrowserLocalStorage.save() does not support saving model topology in binary formats yet.");return this.databaseAction(this.modelPath,e)}async load(){return this.databaseAction(this.modelPath)}databaseAction(e,t){return new Promise((s,r)=>{const a=this.indexedDB.open(Yo,Zo);a.onupgradeneeded=()=>Jo(a),a.onsuccess=()=>{const o=a.result;if(t==null){const i=o.transaction(fr,"readonly"),l=i.objectStore(fr).get(this.modelPath);l.onsuccess=()=>{if(l.result==null)return o.close(),r(new Error(`Cannot find model with path '${this.modelPath}' in IndexedDB.`));s(l.result.modelArtifacts)},l.onerror=f=>(o.close(),r(l.error)),i.oncomplete=()=>o.close()}else{t.weightData=Kt.join(t.weightData);const i=Ws(t),u=o.transaction(Pn,"readwrite");let l=u.objectStore(Pn),f;try{f=l.put({modelPath:this.modelPath,modelArtifactsInfo:i})}catch(b){return r(b)}let g;f.onsuccess=()=>{g=o.transaction(fr,"readwrite");const b=g.objectStore(fr);let N;try{N=b.put({modelPath:this.modelPath,modelArtifacts:t,modelArtifactsInfo:i})}catch(E){return r(E)}N.onsuccess=()=>s({modelArtifactsInfo:i}),N.onerror=E=>{l=u.objectStore(Pn);const I=l.delete(this.modelPath);I.onsuccess=()=>(o.close(),r(N.error)),I.onerror=T=>(o.close(),r(N.error))}},f.onerror=b=>(o.close(),r(f.error)),u.oncomplete=()=>{g==null?o.close():g.oncomplete=()=>o.close()}}},a.onerror=o=>r(a.error)})}}vr.URL_SCHEME="indexeddb://";const Up=n=>me().getBool("IS_BROWSER")&&!Array.isArray(n)&&n.startsWith(vr.URL_SCHEME)?t2(n.slice(vr.URL_SCHEME.length)):null;Ue.registerSaveRouter(Up);Ue.registerLoadRouter(Up);function t2(n){return new vr(n)}function n2(n){return n.startsWith(vr.URL_SCHEME)?n.slice(vr.URL_SCHEME.length):n}class r2{constructor(){this.indexedDB=Bp()}async listModels(){return new Promise((e,t)=>{const s=this.indexedDB.open(Yo,Zo);s.onupgradeneeded=()=>Jo(s),s.onsuccess=()=>{const r=s.result,a=r.transaction(Pn,"readonly"),i=a.objectStore(Pn).getAll();i.onsuccess=()=>{const u={};for(const l of i.result)u[l.modelPath]=l.modelArtifactsInfo;e(u)},i.onerror=u=>(r.close(),t(i.error)),a.oncomplete=()=>r.close()},s.onerror=r=>t(s.error)})}async removeModel(e){return e=n2(e),new Promise((t,s)=>{const r=this.indexedDB.open(Yo,Zo);r.onupgradeneeded=()=>Jo(r),r.onsuccess=()=>{const a=r.result,o=a.transaction(Pn,"readwrite"),i=o.objectStore(Pn),u=i.get(e);let l;u.onsuccess=()=>{if(u.result==null)return a.close(),s(new Error(`Cannot find model with path '${e}' in IndexedDB.`));{const f=i.delete(e),g=()=>{l=a.transaction(fr,"readwrite");const N=l.objectStore(fr).delete(e);N.onsuccess=()=>t(u.result.modelArtifactsInfo),N.onerror=E=>s(u.error)};f.onsuccess=g,f.onerror=b=>(g(),a.close(),s(u.error))}},u.onerror=f=>(a.close(),s(u.error)),o.oncomplete=()=>{l==null?a.close():l.oncomplete=()=>a.close()}},r.onerror=a=>s(r.error)})}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const bn="/",Fr="tensorflowjs_models",Vp="info",s2="model_topology",a2="weight_specs",o2="weight_data",i2="model_metadata";function Wp(n){return{info:[Fr,n,Vp].join(bn),topology:[Fr,n,s2].join(bn),weightSpecs:[Fr,n,a2].join(bn),weightData:[Fr,n,o2].join(bn),modelMetadata:[Fr,n,i2].join(bn)}}function qp(n){for(const e of Object.values(n))window.localStorage.removeItem(e)}function u2(n){const e=n.split(bn);if(e.length<3)throw new Error(`Invalid key format: ${n}`);return e.slice(1,e.length-1).join(bn)}function c2(n){return n.startsWith(wr.URL_SCHEME)?n.slice(wr.URL_SCHEME.length):n}class wr{constructor(e){if(!me().getBool("IS_BROWSER")||typeof window>"u"||typeof window.localStorage>"u")throw new Error("The current environment does not support local storage.");if(this.LS=window.localStorage,e==null||!e)throw new Error("For local storage, modelPath must not be null, undefined or empty.");this.modelPath=e,this.keys=Wp(this.modelPath)}async save(e){if(e.modelTopology instanceof ArrayBuffer)throw new Error("BrowserLocalStorage.save() does not support saving model topology in binary formats yet.");{const t=JSON.stringify(e.modelTopology),s=JSON.stringify(e.weightSpecs),r=Ws(e),a=Kt.join(e.weightData);try{this.LS.setItem(this.keys.info,JSON.stringify(r)),this.LS.setItem(this.keys.topology,t),this.LS.setItem(this.keys.weightSpecs,s),this.LS.setItem(this.keys.weightData,Wx(a));const o={format:e.format,generatedBy:e.generatedBy,convertedBy:e.convertedBy,signature:e.signature!=null?e.signature:void 0,userDefinedMetadata:e.userDefinedMetadata!=null?e.userDefinedMetadata:void 0,modelInitializer:e.modelInitializer!=null?e.modelInitializer:void 0,initializerSignature:e.initializerSignature!=null?e.initializerSignature:void 0,trainingConfig:e.trainingConfig!=null?e.trainingConfig:void 0};return this.LS.setItem(this.keys.modelMetadata,JSON.stringify(o)),{modelArtifactsInfo:r}}catch{throw qp(this.keys),new Error(`Failed to save model '${this.modelPath}' to local storage: size quota being exceeded is a possible cause of this failure: modelTopologyBytes=${r.modelTopologyBytes}, weightSpecsBytes=${r.weightSpecsBytes}, weightDataBytes=${r.weightDataBytes}.`)}}}async load(){const e=JSON.parse(this.LS.getItem(this.keys.info));if(e==null)throw new Error(`In local storage, there is no model with name '${this.modelPath}'`);if(e.modelTopologyType!=="JSON")throw new Error("BrowserLocalStorage does not support loading non-JSON model topology yet.");const t={},s=JSON.parse(this.LS.getItem(this.keys.topology));if(s==null)throw new Error(`In local storage, the topology of model '${this.modelPath}' is missing.`);t.modelTopology=s;const r=JSON.parse(this.LS.getItem(this.keys.weightSpecs));if(r==null)throw new Error(`In local storage, the weight specs of model '${this.modelPath}' are missing.`);t.weightSpecs=r;const a=this.LS.getItem(this.keys.modelMetadata);if(a!=null){const i=JSON.parse(a);t.format=i.format,t.generatedBy=i.generatedBy,t.convertedBy=i.convertedBy,i.signature!=null&&(t.signature=i.signature),i.userDefinedMetadata!=null&&(t.userDefinedMetadata=i.userDefinedMetadata),i.modelInitializer!=null&&(t.modelInitializer=i.modelInitializer),i.initializerSignature!=null&&(t.initializerSignature=i.initializerSignature),i.trainingConfig!=null&&(t.trainingConfig=i.trainingConfig)}const o=this.LS.getItem(this.keys.weightData);if(o==null)throw new Error(`In local storage, the binary weight values of model '${this.modelPath}' are missing.`);return t.weightData=qx(o),t}}wr.URL_SCHEME="localstorage://";const Gp=n=>me().getBool("IS_BROWSER")&&!Array.isArray(n)&&n.startsWith(wr.URL_SCHEME)?l2(n.slice(wr.URL_SCHEME.length)):null;Ue.registerSaveRouter(Gp);Ue.registerLoadRouter(Gp);function l2(n){return new wr(n)}class h2{constructor(){O(me().getBool("IS_BROWSER"),()=>"Current environment is not a web browser"),O(typeof window>"u"||typeof window.localStorage<"u",()=>"Current browser does not appear to support localStorage"),this.LS=window.localStorage}async listModels(){const e={},t=Fr+bn,s=bn+Vp;for(let r=0;r<this.LS.length;++r){const a=this.LS.key(r);if(a.startsWith(t)&&a.endsWith(s)){const o=u2(a);e[o]=JSON.parse(this.LS.getItem(a))}}return e}async removeModel(e){e=c2(e);const t=Wp(e);if(this.LS.getItem(t.info)==null)throw new Error(`Cannot find model at path '${e}'`);const s=JSON.parse(this.LS.getItem(t.info));return qp(t),s}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Lr="://";class lt{constructor(){this.managers={}}static getInstance(){return lt.instance==null&&(lt.instance=new lt),lt.instance}static registerManager(e,t){O(e!=null,()=>"scheme must not be undefined or null."),e.endsWith(Lr)&&(e=e.slice(0,e.indexOf(Lr))),O(e.length>0,()=>"scheme must not be an empty string.");const s=lt.getInstance();O(s.managers[e]==null,()=>`A model store manager is already registered for scheme '${e}'.`),s.managers[e]=t}static getManager(e){const t=lt.getInstance().managers[e];if(t==null)throw new Error(`Cannot find model manager for scheme '${e}'`);return t}static getSchemes(){return Object.keys(lt.getInstance().managers)}}function wa(n){if(n.indexOf(Lr)===-1)throw new Error(`The url string provided does not contain a scheme. Supported schemes are: ${lt.getSchemes().join(",")}`);return{scheme:n.split(Lr)[0],path:n.split(Lr)[1]}}async function Hp(n,e,t=!1){O(n!==e,()=>`Old path and new path are the same: '${n}'`);const s=Ue.getLoadHandlers(n);O(s.length>0,()=>`Copying failed because no load handler is found for source URL ${n}.`),O(s.length<2,()=>`Copying failed because more than one (${s.length}) load handlers for source URL ${n}.`);const r=s[0],a=Ue.getSaveHandlers(e);O(a.length>0,()=>`Copying failed because no save handler is found for destination URL ${e}.`),O(a.length<2,()=>`Copying failed because more than one (${s.length}) save handlers for destination URL ${e}.`);const o=a[0],i=wa(n).scheme,u=wa(n).path,l=i===wa(n).scheme,f=await r.load();t&&l&&await lt.getManager(i).removeModel(u);const g=await o.save(f);return t&&!l&&await lt.getManager(i).removeModel(u),g.modelArtifactsInfo}async function d2(){const n=lt.getSchemes(),e={};for(const t of n){const s=await lt.getManager(t).listModels();for(const r in s){const a=t+Lr+r;e[a]=s[r]}}return e}async function f2(n){const e=wa(n);return lt.getManager(e.scheme).removeModel(e.path)}async function p2(n,e){return Hp(n,e,!1)}async function m2(n,e){return Hp(n,e,!0)}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class g2{constructor(){this.messageName="setTimeoutCustom",this.functionRefs=[],this.handledMessageCount=0,this.hasEventListener=!1}fetch(e,t){return fetch(e,t)}now(){return performance.now()}encode(e,t){if(t!=="utf-8"&&t!=="utf8")throw new Error(`Browser's encoder only supports utf-8, but got ${t}`);return this.textEncoder==null&&(this.textEncoder=new TextEncoder),this.textEncoder.encode(e)}decode(e,t){return new TextDecoder(t).decode(e)}setTimeoutCustom(e,t){if(typeof window>"u"||!me().getBool("USE_SETTIMEOUTCUSTOM")){setTimeout(e,t);return}this.functionRefs.push(e),setTimeout(()=>{window.postMessage({name:this.messageName,index:this.functionRefs.length-1},"*")},t),this.hasEventListener||(this.hasEventListener=!0,window.addEventListener("message",s=>{if(s.source===window&&s.data.name===this.messageName){s.stopPropagation();const r=this.functionRefs[s.data.index];r(),this.handledMessageCount++,this.handledMessageCount===this.functionRefs.length&&(this.functionRefs=[],this.handledMessageCount=0)}},!0))}isTypedArray(e){return gp(e)}}if(me().get("IS_BROWSER")){me().setPlatform("browser",new g2);try{lt.registerManager(wr.URL_SCHEME,new h2)}catch{}try{lt.registerManager(vr.URL_SCHEME,new r2)}catch{}}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const y2={importFetch:()=>ki};let Ao;class b2{constructor(){this.util=ki,this.textEncoder=new this.util.TextEncoder}fetch(e,t){return me().global.fetch!=null?me().global.fetch(e,t):(Ao==null&&(Ao=y2.importFetch()),Ao(e,t))}now(){const e=process.hrtime();return e[0]*1e3+e[1]/1e6}encode(e,t){if(t!=="utf-8"&&t!=="utf8")throw new Error(`Node built-in encoder only supports utf-8, but got ${t}`);return this.textEncoder.encode(e)}decode(e,t){return e.length===0?"":new this.util.TextDecoder(t).decode(e)}isTypedArray(e){return this.util.types.isFloat32Array(e)||this.util.types.isInt32Array(e)||this.util.types.isUint8Array(e)||this.util.types.isUint8ClampedArray(e)}}me().get("IS_NODE")&&!me().get("IS_BROWSER")&&me().setPlatform("node",new b2);/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function rn(n,e="float32",t){return e=e||"float32",At(n),new Ia(n,e,t)}/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function v2(n,e){const t=A(n,"x","cast");if(!bh(e))throw new Error(`Failed to cast to unknown dtype ${e}`);if(e==="string"&&t.dtype!=="string"||e!=="string"&&t.dtype==="string")throw new Error("Only strings can be casted to strings");const s={x:t},r={dtype:e};return P.runKernel(Di,s,r)}const je=R({cast_:v2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function w2(n){const t={x:A(n,"x","clone","string_or_numeric")};return P.runKernel(Fi,t)}const wn=R({clone_:w2});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Wi(n,e=!1){console.log(n.toString(e))}/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */Cp();const x2={buffer:rn,cast:je,clone:wn,print:Wi};lx(x2);/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function N2(n,e){let t=A(n,"a","add"),s=A(e,"b","add");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(ji,r)}const pe=R({add_:N2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function _2(n,e){let t=A(n,"a","floorDiv"),s=A(e,"b","floorDiv");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(Sd,r)}const qi=R({floorDiv_:_2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function k2(n,e){let t=A(n,"a","div"),s=A(e,"b","div");if([t,s]=We(t,s),t.dtype==="int32"&&s.dtype==="int32")return qi(t,s);const r={a:t,b:s},a={};return P.runKernel(fd,r,a)}const Fe=R({div_:k2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function S2(n,e){let t=A(n,"a","mul"),s=A(e,"b","mul");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(rf,r)}const ie=R({mul_:S2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function E2(n){const e=A(n,"x","abs");if(e.dtype==="complex64"){const t={x:e};return P.runKernel(Kh,t)}else{const t={x:e};return P.runKernel(Sh,t)}}const _t=R({abs_:E2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function T2(n){const t={x:A(n,"x","acos")};return P.runKernel(Eh,t)}const Kp=R({acos_:T2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function A2(n){const t={x:A(n,"x","acosh")};return P.runKernel(Th,t)}const Xp=R({acosh_:A2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function $2(n){O(Array.isArray(n),()=>"The argument passed to tf.addN() must be a list of tensors"),O(n.length>=1,()=>`Must pass at least one tensor to tf.addN(), but got ${n.length}`);const e=n.map((r,a)=>A(r,`tensors${a}`,"addN")),t=e[0];e.forEach(r=>{if(r.dtype!==t.dtype)throw new Error("All tensors passed to tf.addN() must have the same dtype")}),e.forEach(r=>{if(!Gt(r.shape,t.shape))throw new Error("All tensors passed to tf.addN() must have the same shape")});const s=e;return P.runKernel(Ah,s)}const Yp=R({addN_:$2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function I2(n,e=null,t=!1){const r={x:A(n,"x","all","bool")},a={axis:e,keepDims:t};return P.runKernel($h,r,a)}const Zp=R({all_:I2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function C2(n,e=null,t=!1){const r={x:A(n,"x","any","bool")},a={axis:e,keepDims:t};return P.runKernel(Ih,r,a)}const Jp=R({any_:C2});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function O2(n,e=0){const s={x:A(n,"x","argMax")},r={axis:e};return P.runKernel(Ch,s,r)}const Qp=R({argMax_:O2});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function j2(n,e=0){const s={x:A(n,"x","argMin")},r={axis:e};return P.runKernel(Oh,s,r)}const em=R({argMin_:j2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function D2(n){const t={x:A(n,"x","asin")};return P.runKernel(jh,t)}const tm=R({asin_:D2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function R2(n){const t={x:A(n,"x","asinh")};return P.runKernel(Dh,t)}const nm=R({asinh_:R2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function F2(n){const t={x:A(n,"x","atan")};return P.runKernel(Rh,t)}const rm=R({atan_:F2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function P2(n,e){let t=A(n,"a","atan2"),s=A(e,"b","atan2");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(Ph,r)}const sm=R({atan2_:P2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function M2(n){const t={x:A(n,"x","atanh")};return P.runKernel(Fh,t)}const am=R({atanh_:M2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function z2(n,e,t,s,r="NHWC",a){const o=n[3],i=[...e,o],u=um(r);return qs(n,i,t,a,s,null,null,u)}function om(n,e,t,s,r,a,o="channelsLast"){const[i,u]=Os(e);let l;if(o==="channelsLast")l=[i,u,n[3],n[3]];else if(o==="channelsFirst")l=[i,u,n[1],n[1]];else throw new Error(`Unknown dataFormat ${o}`);return qs(n,l,t,s,r,a,!1,o)}function L2(n,e,t,s,r,a,o="NDHWC"){const[i,u,l]=Qo(e);let f,g;if(o==="NDHWC")g="channelsLast",f=[i,u,l,n[4],n[4]];else if(o==="NCDHW")g="channelsFirst",f=[i,u,l,n[1],n[1]];else throw new Error(`Unknown dataFormat ${o}`);return im(n,f,t,s,r,!1,g,a)}function qs(n,e,t,s,r,a,o=!1,i="channelsLast"){let[u,l,f,g]=[-1,-1,-1,-1];if(i==="channelsLast")[u,l,f,g]=n;else if(i==="channelsFirst")[u,g,l,f]=n;else throw new Error(`Unknown dataFormat ${i}`);const[b,N,,E]=e,[I,T]=Os(t),[F,M]=Os(s),D=Br(b,F),C=Br(N,M),{padInfo:U,outHeight:G,outWidth:ee}=V2(r,l,f,I,T,D,C,a,i),re=o?E*g:E;let Z;return i==="channelsFirst"?Z=[u,re,G,ee]:i==="channelsLast"&&(Z=[u,G,ee,re]),{batchSize:u,dataFormat:i,inHeight:l,inWidth:f,inChannels:g,outHeight:G,outWidth:ee,outChannels:re,padInfo:U,strideHeight:I,strideWidth:T,filterHeight:b,filterWidth:N,effectiveFilterHeight:D,effectiveFilterWidth:C,dilationHeight:F,dilationWidth:M,inShape:n,outShape:Z,filterShape:e}}function im(n,e,t,s,r,a=!1,o="channelsLast",i){let[u,l,f,g,b]=[-1,-1,-1,-1,-1];if(o==="channelsLast")[u,l,f,g,b]=n;else if(o==="channelsFirst")[u,b,l,f,g]=n;else throw new Error(`Unknown dataFormat ${o}`);const[N,E,I,,T]=e,[F,M,D]=Qo(t),[C,U,G]=Qo(s),ee=Br(N,C),re=Br(E,U),Z=Br(I,G),{padInfo:se,outDepth:V,outHeight:Y,outWidth:q}=W2(r,l,f,g,F,M,D,ee,re,Z,i),H=a?T*b:T;let ae;return o==="channelsFirst"?ae=[u,H,V,Y,q]:o==="channelsLast"&&(ae=[u,V,Y,q,H]),{batchSize:u,dataFormat:o,inDepth:l,inHeight:f,inWidth:g,inChannels:b,outDepth:V,outHeight:Y,outWidth:q,outChannels:H,padInfo:se,strideDepth:F,strideHeight:M,strideWidth:D,filterDepth:N,filterHeight:E,filterWidth:I,effectiveFilterDepth:ee,effectiveFilterHeight:re,effectiveFilterWidth:Z,dilationDepth:C,dilationHeight:U,dilationWidth:G,inShape:n,outShape:ae,filterShape:e}}function B2(n,e,t,s,r){s==null&&(s=Gi(n,e,t));const a=n[0],o=n[1],i=js((a-e+2*s)/t+1,r),u=js((o-e+2*s)/t+1,r);return[i,u]}function U2(n,e,t,s,r,a){r==null&&(r=Gi(n,e[0],s[0]));const o=[0,0,0,t];for(let i=0;i<3;i++)n[i]+2*r>=e[i]&&(o[i]=js((n[i]-e[i]+2*r)/s[i]+1,a));return o}function Gi(n,e,t,s=1){const r=Br(e,s);return Math.floor((n[0]*(t-1)-t+r)/2)}function Os(n){return typeof n=="number"?[n,n,n]:n.length===2?[n[0],n[1],1]:n}function Qo(n){return typeof n=="number"?[n,n,n]:n}function Br(n,e){return e<=1?n:n+(n-1)*(e-1)}function V2(n,e,t,s,r,a,o,i,u){let l,f,g;if(typeof n=="number"){l={top:n,bottom:n,left:n,right:n,type:n===0?"VALID":"NUMBER"};const N=B2([e,t],a,s,n,i);f=N[0],g=N[1]}else if(n==="same"){f=Math.ceil(e/s),g=Math.ceil(t/r);const b=Math.max(0,(f-1)*s+a-e),N=Math.max(0,(g-1)*r+o-t),E=Math.floor(b/2),I=b-E,T=Math.floor(N/2),F=N-T;l={top:E,bottom:I,left:T,right:F,type:"SAME"}}else if(n==="valid")l={top:0,bottom:0,left:0,right:0,type:"VALID"},f=Math.ceil((e-a+1)/s),g=Math.ceil((t-o+1)/r);else if(typeof n=="object"){const b=u==="channelsLast"?n[1][0]:n[2][0],N=u==="channelsLast"?n[1][1]:n[2][1],E=u==="channelsLast"?n[2][0]:n[3][0],I=u==="channelsLast"?n[2][1]:n[3][1];l={top:b,bottom:N,left:E,right:I,type:b===0&&N===0&&E===0&&I===0?"VALID":"EXPLICIT"},f=js((e-a+b+N)/s+1,i),g=js((t-o+E+I)/r+1,i)}else throw Error(`Unknown padding parameter: ${n}`);return{padInfo:l,outHeight:f,outWidth:g}}function W2(n,e,t,s,r,a,o,i,u,l,f){let g,b,N,E;if(n==="valid"&&(n=0),typeof n=="number"){g={top:n,bottom:n,left:n,right:n,front:n,back:n,type:n===0?"VALID":"NUMBER"};const T=U2([e,t,s,1],[i,u,l],1,[r,a,o],n,f);b=T[0],N=T[1],E=T[2]}else if(n==="same"){b=Math.ceil(e/r),N=Math.ceil(t/a),E=Math.ceil(s/o);const I=(b-1)*r+i-e,T=(N-1)*a+u-t,F=(E-1)*o+l-s,M=Math.floor(I/2),D=I-M,C=Math.floor(T/2),U=T-C,G=Math.floor(F/2),ee=F-G;g={top:C,bottom:U,left:G,right:ee,front:M,back:D,type:"SAME"}}else throw Error(`Unknown padding parameter: ${n}`);return{padInfo:g,outDepth:b,outHeight:N,outWidth:E}}function js(n,e){if(!e)return Math.trunc(n);switch(e){case"round":return Math.round(n);case"ceil":return Math.ceil(n);case"floor":return Math.floor(n);default:throw new Error(`Unknown roundingMode ${e}`)}}function Ds(n){const[e,t,s]=Os(n);return e===1&&t===1&&s===1}function _n(n,e){return Ds(n)||Ds(e)}function xr(n){return Os(n).every(e=>e>0)}function um(n){if(n==="NHWC")return"channelsLast";if(n==="NCHW")return"channelsFirst";throw new Error(`Unknown dataFormat ${n}`)}function Mt(n,e,t){if(t!=null){if(typeof e=="string")throw Error(`Error in ${n}: pad must be an integer when using dimRoundingMode ${t} but got pad ${e}.`);if(typeof e=="number")O(Hr(e),()=>`Error in ${n}: pad must be an integer when using dimRoundingMode ${t} but got pad ${e}.`);else if(typeof e=="object")e.forEach(s=>{s.forEach(r=>{O(Hr(r),()=>`Error in ${n}: pad must be an integer when using dimRoundingMode ${t} but got pad ${r}.`)})});else throw Error(`Error in ${n}: Unknown padding parameter: ${e}`)}}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function q2(n,e){const s={x:A(n,"x","reshape","string_or_numeric")},r={shape:e};return P.runKernel(kf,s,r)}const ne=R({reshape_:q2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function G2(n,e,t,s,r){const a=A(n,"x","avgPool","float32"),o=1;O(_n(t,o),()=>`Error in avgPool: Either strides or dilations must be 1. Got strides ${t} and dilations '${o}'`);let i=a,u=!1;a.rank===3&&(u=!0,i=ne(a,[1,a.shape[0],a.shape[1],a.shape[2]])),O(i.rank===4,()=>`Error in avgPool: x must be rank 4 but got rank ${i.rank}.`),Mt("avgPool",s,r);const l={x:i},f={filterSize:e,strides:t,pad:s,dimRoundingMode:r};let g=P.runKernel(Mh,l,f);return g=je(g,a.dtype),u?ne(g,[g.shape[1],g.shape[2],g.shape[3]]):g}const Hi=R({avgPool_:G2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function H2(n,e,t,s,r,a="NDHWC"){const o=A(n,"x","avgPool3d","float32");let i=o,u=!1;o.rank===4&&(u=!0,i=ne(o,[1,o.shape[0],o.shape[1],o.shape[2],o.shape[3]])),O(i.rank===5,()=>`Error in avgPool3d: x must be rank 5 but got rank ${i.rank}.`),O(a==="NDHWC",()=>`Error in avgPool3d: Only NDHWC is currently supported, but got dataFormat of ${a}`),O(typeof t=="number"&&t>0||Array.isArray(t)&&t[0]>0&&t[1]>0&&t[2]>0,()=>`Error in avgPool3d: Stride must be > 0, but got '${t}'`),Mt("avgPool3d",s,r);const l={x:i},f={filterSize:e,strides:t,pad:s,dimRoundingMode:r,dataFormat:a};let g=P.runKernel(zh,l,f);return g=je(g,i.dtype),u?ne(g,[g.shape[1],g.shape[2],g.shape[3],g.shape[4]]):g}const cm=R({avgPool3d_:H2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function K2(n,e=0){O(n.length>=1,()=>"Pass at least one tensor to concat");const t=Cs(n,"tensors","concat","string_or_numeric");if(t[0].dtype==="complex64"&&t.forEach(a=>{if(a.dtype!=="complex64")throw new Error(`Cannot concatenate complex64 tensors with a tensor
          with dtype ${a.dtype}. `)}),t.length===1)return wn(t[0]);const s=t,r={axis:e};return P.runKernel(Xh,s,r)}const it=R({concat_:K2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function X2(n,e,t=!1,s=!1){let r=A(n,"a","matMul"),a=A(e,"b","matMul");[r,a]=We(r,a);const o={a:r,b:a},i={transposeA:t,transposeB:s};return P.runKernel(Lh,o,i)}const Ae=R({matMul_:X2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Y2(n){const t={x:A(n,"x","sigmoid","float32")};return P.runKernel(Lf,t)}const mr=R({sigmoid_:Y2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Z2(n,e,t){const s=A(n,"x","slice","string_or_numeric");if(s.rank===0)throw new Error("Slicing scalar is not possible");const r={x:s},a={begin:e,size:t};return P.runKernel(Ff,r,a)}const Ie=R({slice_:Z2});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function J2(n){const t={x:A(n,"x","tanh","float32")};return P.runKernel(op,t)}const Ca=R({tanh_:J2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Q2(n,e,t,s,r,a){const o=A(n,"forgetBias","basicLSTMCell"),i=A(e,"lstmKernel","basicLSTMCell"),u=A(t,"lstmBias","basicLSTMCell"),l=A(s,"data","basicLSTMCell"),f=A(r,"c","basicLSTMCell"),g=A(a,"h","basicLSTMCell"),b=it([l,g],1),N=Ae(b,i),E=pe(N,u),I=E.shape[0],T=E.shape[1]/4,F=[I,T],M=Ie(E,[0,0],F),D=Ie(E,[0,T],F),C=Ie(E,[0,T*2],F),U=Ie(E,[0,T*3],F),G=pe(ie(mr(M),Ca(D)),ie(f,mr(pe(o,C)))),ee=ie(Ca(G),mr(U));return[G,ee]}const lm=R({basicLSTMCell_:Q2});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function eN(n,e,t){const s=A(n,"x","batchToSpaceND"),r=e.reduce((i,u)=>i*u);O(s.rank>=1+e.length,()=>`input rank is ${s.rank} but should be > than blockShape.length ${e.length}`),O(t.length===e.length,()=>`crops.length is ${t.length} but should be equal to blockShape.length  ${e.length}`),O(s.shape[0]%r===0,()=>`input tensor batch is ${s.shape[0]} but is not divisible by the product of the elements of blockShape ${e.join(" * ")} === ${r}`);const a={x:s},o={blockShape:e,crops:t};return P.runKernel(Bh,a,o)}const Ki=R({batchToSpaceND_:eN});function tN(n){let e;return n.rank===0||n.rank===1?e=ne(n,[1,1,1,n.size]):n.rank===2?e=ne(n,[1,1,n.shape[0],n.shape[1]]):n.rank===3?e=ne(n,[1,n.shape[0],n.shape[1],n.shape[2]]):e=n,e}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function nN(n,e,t,s,r,a){a==null&&(a=.001);const o=A(n,"x","batchNorm"),i=A(e,"mean","batchNorm"),u=A(t,"variance","batchNorm");let l;r!=null&&(l=A(r,"scale","batchNorm"));let f;s!=null&&(f=A(s,"offset","batchNorm")),O(i.rank===u.rank,()=>"Batch normalization gradient requires mean and variance to have equal ranks."),O(f==null||i.rank===f.rank,()=>"Batch normalization gradient requires mean and offset to have equal ranks."),O(l==null||i.rank===l.rank,()=>"Batch normalization gradient requires mean and scale to have equal ranks.");const b={x:tN(o),scale:l,offset:f,mean:i,variance:u},N={varianceEpsilon:a},E=P.runKernel(Ed,b,N);return ne(E,o.shape)}const Gs=R({batchNorm_:nN});function rN(n,e,t,s,r,a){const o=A(n,"x","batchNorm"),i=A(e,"mean","batchNorm"),u=A(t,"variance","batchNorm");let l;r!=null&&(l=A(r,"scale","batchNorm"));let f;return s!=null&&(f=A(s,"offset","batchNorm")),O(o.rank===2,()=>`Error in batchNorm2D: x must be rank 2 but got rank ${o.rank}.`),O(i.rank===2||i.rank===1,()=>`Error in batchNorm2D: mean must be rank 2 or rank 1 but got rank ${i.rank}.`),O(u.rank===2||u.rank===1,()=>`Error in batchNorm2D: variance must be rank 2 or rank 1 but got rank ${u.rank}.`),l!=null&&O(l.rank===2||l.rank===1,()=>`Error in batchNorm2D: scale must be rank 2 or rank 1 but got rank ${l.rank}.`),f!=null&&O(f.rank===2||f.rank===1,()=>`Error in batchNorm2D: offset must be rank 2 or rank 1 but got rank ${f.rank}.`),Gs(o,i,u,f,l,a)}const hm=R({batchNorm2d_:rN});function sN(n,e,t,s,r,a){const o=A(n,"x","batchNorm"),i=A(e,"mean","batchNorm"),u=A(t,"variance","batchNorm");let l;r!=null&&(l=A(r,"scale","batchNorm"));let f;return s!=null&&(f=A(s,"offset","batchNorm")),O(o.rank===3,()=>`Error in batchNorm3D: x must be rank 3 but got rank ${o.rank}.`),O(i.rank===3||i.rank===1,()=>`Error in batchNorm3D: mean must be rank 3 or rank 1 but got rank ${i.rank}.`),O(u.rank===3||u.rank===1,()=>`Error in batchNorm3D: variance must be rank 3 or rank 1 but got rank ${u.rank}.`),l!=null&&O(l.rank===3||l.rank===1,()=>`Error in batchNorm3D: scale must be rank 3 or rank 1 but got rank ${l.rank}.`),f!=null&&O(f.rank===3||f.rank===1,()=>`Error in batchNorm3D: offset must be rank 3 or rank 1 but got rank ${f.rank}.`),Gs(o,i,u,f,l,a)}const dm=R({batchNorm3d_:sN});function aN(n,e,t,s,r,a){const o=A(n,"x","batchNorm"),i=A(e,"mean","batchNorm"),u=A(t,"variance","batchNorm");let l;r!=null&&(l=A(r,"scale","batchNorm"));let f;return s!=null&&(f=A(s,"offset","batchNorm")),O(o.rank===4,()=>`Error in batchNorm4D: x must be rank 4 but got rank ${o.rank}.`),O(i.rank===4||i.rank===1,()=>`Error in batchNorm4D: mean must be rank 4 or rank 1 but got rank ${i.rank}.`),O(u.rank===4||u.rank===1,()=>`Error in batchNorm4D: variance must be rank 4 or rank 1 but got rank ${u.rank}.`),l!=null&&O(l.rank===4||l.rank===1,()=>`Error in batchNorm4D: scale must be rank 4 or rank 1 but got rank ${l.rank}.`),f!=null&&O(f.rank===4||f.rank===1,()=>`Error in batchNorm4D: offset must be rank 4 or rank 1 but got rank ${f.rank}.`),Gs(o,i,u,f,l,a)}const fm=R({batchNorm4d_:aN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function oN(n,e,t){const s=A(n,"x","bincount"),r=A(e,"weights","bincount");O(s.dtype==="int32",()=>`Error in bincount: input dtype must be int32, but got ${s.dtype}`),O(t>=0,()=>`size must be non-negative, but got ${t}.`),O(r.size===s.size||r.size===0,()=>`Error in bincount: weights must have the same size as input or0-length, but got input shape: ${s.shape}, weights shape: ${r.shape}.`);const a={x:s,weights:r},o={size:t};return P.runKernel(Uh,a,o)}const Xi=R({bincount_:oN});/**
 * @license
 * Copyright 2023 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function iN(n,e){const t=A(n,"x","bitwiseAnd"),s=A(e,"y","bitwiseAnd");if(!Gt(t.shape,s.shape))throw new Error(`BitwiseAnd: Tensors must have the same shape. x: ${t.shape}, y: ${s.shape}`);if(t.dtype!=="int32"||s.dtype!=="int32")throw new Error(`BitwiseAnd: Only supports 'int32' values in tensor, found type of x: ${t.dtype} and type of y: ${s.dtype}`);const r={a:t,b:s};return P.runKernel(Vh,r)}const pm=R({bitwiseAnd_:iN});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function uN(n,e){const t=A(n,"s0","broadcastArgs","int32"),s=A(e,"s1","broadcastArgs","int32");if(t.rank!==1)throw new Error(`broadcastArgs(): first input must be a vector (rank=1). Has rank ${t.rank}`);if(s.rank!==1)throw new Error(`broadcastArgs(): second input must be a vector (rank=1). Has rank ${s.rank}`);const r={s0:t,s1:s};return P.runKernel(Wh,r)}const mm=R({broadcastArgs_:uN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function cN(n,e){let t=A(n,"broadcastTo","x");const s=t.shape;if(At(e),e.length<t.rank)throw new Error(`broadcastTo(): shape.length=${e.length} < input.rank=${t.rank}.`);if(e.length>t.rank){const l=t.shape.slice();for(;l.length<e.length;)l.unshift(1);t=ne(t,l)}const r=t.shape,a=Array.from(e);for(let l=e.length-1;l>=0;l--)if(r[l]===e[l])a[l]=1;else if(t.shape[l]!==1)throw new Error(`broadcastTo(): [${s}] cannot be broadcast to [${e}].`);if(a.map((l,f)=>l>1?f:-1).filter(l=>l>=0).length===0)return wn(t);const i={x:t},u={reps:a};return P.runKernel(Pi,i,u)}const _s=R({broadcastTo_:cN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function lN(n){const t={x:A(n,"x","ceil","float32")};return P.runKernel(qh,t)}const gm=R({ceil_:lN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ss(n,e,t){At(n),t=t||Bs(e);const s={shape:n,value:e,dtype:t};return P.runKernel(Nd,{},s)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function hN(n,e,t){const s=A(n,"x","clipByValue");if(O(e<=t,()=>`Error in clip: min (${e}) must be less than or equal to max (${t}).`),e===t)return ss(s.shape,e,s.dtype);const r={x:s},a={clipValueMin:e,clipValueMax:t};return P.runKernel(Gh,r,a)}const ym=R({clipByValue_:hN});function dN(n){return it(n,0)}const bm=R({concat1d_:dN});function fN(n,e){return it(n,e)}const vm=R({concat2d_:fN});function pN(n,e){return it(n,e)}const wm=R({concat3d_:pN});function mN(n,e){return it(n,e)}const xm=R({concat4d_:mN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function gN(n,e,t,s,r="NHWC",a=[1,1],o){const i=A(n,"x","conv2d","float32"),u=A(e,"filter","conv2d","float32");let l=i,f=!1;i.rank===3&&(f=!0,l=ne(i,[1,i.shape[0],i.shape[1],i.shape[2]])),O(l.rank===4,()=>`Error in conv2d: input must be rank 4, but got rank ${l.rank}.`),O(u.rank===4,()=>`Error in conv2d: filter must be rank 4, but got rank ${u.rank}.`),Mt("conv2d",s,o);const g=r==="NHWC"?l.shape[3]:l.shape[1];O(g===u.shape[2],()=>`Error in conv2d: depth of input (${g}) must match input depth for filter ${u.shape[2]}.`),O(_n(t,a),()=>`Error in conv2D: Either strides or dilations must be 1. Got strides ${t} and dilations '${a}'`),O(xr(a),()=>"Error in conv2D: Dilated rates should be larger than 0."),O(xr(t),()=>"Error in conv2D: Strides should be larger than 0.");const b={x:l,filter:u},N={strides:t,pad:s,dataFormat:r,dilations:a,dimRoundingMode:o},E=P.runKernel(Yh,b,N);return f?ne(E,[E.shape[1],E.shape[2],E.shape[3]]):E}const Hs=R({conv2d_:gN});function yN(n,e,t,s,r="NWC",a=1,o){const i=A(n,"x","conv1d"),u=A(e,"filter","conv1d");let l=i,f=!1;i.rank===2&&(f=!0,l=ne(i,[1,i.shape[0],i.shape[1]])),O(l.rank===3,()=>`Error in conv1d: input must be rank 3, but got rank ${l.rank}.`),O(u.rank===3,()=>`Error in conv1d: filter must be rank 3, but got rank ${u.rank}.`),Mt("conv1d",s,o),O(l.shape[2]===u.shape[1],()=>`Error in conv1d: depth of input (${l.shape[2]}) must match input depth for filter ${u.shape[1]}.`),O(_n(t,a),()=>`Error in conv1D: Either stride or dilation must be 1. Got stride ${t} and dilation '${a}'`),O(xr(a),()=>"Error in conv1D: Dilated rates should be larger than 0."),O(xr(t),()=>"Error in conv1D: Stride should be larger than 0."),O(r==="NWC",()=>`Error in conv1d: got dataFormat of ${r} but only NWC is currently supported.`);const g=ne(u,[1,u.shape[0],u.shape[1],u.shape[2]]),b=ne(l,[l.shape[0],1,l.shape[1],l.shape[2]]),T=Hs(b,g,[1,t],s,"NHWC",[1,a],o);return f?ne(T,[T.shape[2],T.shape[3]]):ne(T,[T.shape[0],T.shape[2],T.shape[3]])}const Nm=R({conv1d_:yN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function bN(n,e,t,s,r,a="NHWC",o){O(n.length===e.rank,()=>`Length of inShape (${n.length}) and rank of dy (${e.rank}) must match`);let i=n,u=e,l=!1;e.rank===3&&(l=!0,u=ne(e,[1,e.shape[0],e.shape[1],e.shape[2]]),i=[1,n[0],n[1],n[2]]),O(i.length===4,()=>`Error in conv2dDerInput: inShape must be length 4, but got length ${i.length}.`),O(u.rank===4,()=>`Error in conv2dDerInput: dy must be rank 4, but got rank ${u.rank}`),O(t.rank===4,()=>`Error in conv2dDerInput: filter must be rank 4, but got rank ${t.rank}`);const f=a==="NHWC"?i[3]:i[1],g=a==="NHWC"?u.shape[3]:u.shape[1];O(f===t.shape[2],()=>`Error in conv2dDerInput: depth of input (${f}) must match input depth for filter ${t.shape[2]}.`),O(g===t.shape[3],()=>`Error in conv2dDerInput: depth of output (${g}) must match output depth for filter ${t.shape[3]}.`),Mt("conv2dDerInput",r,o);const b={dy:u,filter:t},N={strides:s,pad:r,dataFormat:a,dimRoundingMode:o,inputShape:i},E=P.runKernel(Jh,b,N);return l?ne(E,[E.shape[1],E.shape[2],E.shape[3]]):E}const _m=R({conv2DBackpropInput_:bN});function vN(n,e,t,s,r,a){const o=A(n,"x","conv2dTranspose"),i=A(e,"filter","conv2dTranspose");return _m(t,o,i,s,r,"NHWC",a)}const km=R({conv2dTranspose_:vN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function wN(n,e,t,s,r="NDHWC",a=[1,1,1]){const o=A(n,"x","conv3d"),i=A(e,"filter","conv3d");let u=o,l=!1;o.rank===4&&(l=!0,u=ne(o,[1,o.shape[0],o.shape[1],o.shape[2],o.shape[3]])),O(u.rank===5,()=>`Error in conv3d: input must be rank 5, but got rank ${u.rank}.`),O(i.rank===5,()=>`Error in conv3d: filter must be rank 5, but got rank ${i.rank}.`),O(u.shape[4]===i.shape[3],()=>`Error in conv3d: depth of input (${u.shape[4]}) must match input depth for filter ${i.shape[3]}.`),O(_n(t,a),()=>`Error in conv3D: Either strides or dilations must be 1. Got strides ${t} and dilations '${a}'`),O(r==="NDHWC",()=>`Error in conv3d: got dataFormat of ${r} but only NDHWC is currently supported.`),O(xr(a),()=>"Error in conv3D: Dilated rates should be larger than 0."),O(xr(t),()=>"Error in conv3D: Strides should be larger than 0.");const f={x:u,filter:i},g={strides:t,pad:s,dataFormat:r,dilations:a},b=P.runKernel(Qh,f,g);return l?ne(b,[b.shape[1],b.shape[2],b.shape[3],b.shape[4]]):b}const Sm=R({conv3d_:wN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function xN(n,e,t,s,r){O(n.length===e.rank,()=>`Length of inShape (${n.length}) and rank of dy (${e.rank}) must match`);let a=n,o=e,i=!1;e.rank===4&&(i=!0,o=ne(e,[1,e.shape[0],e.shape[1],e.shape[2],e.shape[3]]),a=[1,n[0],n[1],n[2],n[3]]);const u=a[4],l=o.shape[4];O(a.length===5,()=>`Error in conv3dDerInput: inShape must be length 5, but got length ${a.length}.`),O(o.rank===5,()=>`Error in conv3dDerInput: dy must be rank 5, but got rank ${o.rank}`),O(t.rank===5,()=>`Error in conv3dDerInput: filter must be rank 5, but got rank ${t.rank}`),O(u===t.shape[3],()=>`Error in conv3dDerInput: depth of input (${u}) must match input depth for filter ${t.shape[3]}.`),O(l===t.shape[4],()=>`Error in conv3dDerInput: depth of output (${l}) must match output depth for filter ${t.shape[4]}.`);const f={dy:o,filter:t},g={pad:r,strides:s,inputShape:a},b=P.runKernel(ed,f,g);return i?ne(b,[b.shape[1],b.shape[2],b.shape[3],b.shape[4]]):b}const NN=R({conv3DBackpropInput_:xN});function _N(n,e,t,s,r){const a=A(n,"x","conv3dTranspose"),o=A(e,"filter","conv3dTranspose");return NN(t,a,o,s,r)}const Em=R({conv3dTranspose_:_N});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function kN(n){const t={x:A(n,"x","cos","float32")};return P.runKernel(td,t)}const Tm=R({cos_:kN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function SN(n){const t={x:A(n,"x","cosh","float32")};return P.runKernel(nd,t)}const Am=R({cosh_:SN});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the 'License');
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an 'AS IS' BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function EN(n,e=0,t=!1,s=!1){const a={x:A(n,"x","cumprod")},o={axis:e,exclusive:t,reverse:s};return P.runKernel(rd,a,o)}const $m=R({cumprod_:EN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function TN(n,e=0,t=!1,s=!1){const a={x:A(n,"x","cumsum")},o={axis:e,exclusive:t,reverse:s};return P.runKernel(sd,a,o)}const Im=R({cumsum_:TN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function AN(n,e,t,s=!1){const r=A(n,"x","denseBincount"),a=A(e,"weights","denseBincount");O(r.dtype==="int32",()=>`Error in denseBincount: input dtype must be int32, but got ${r.dtype}`),O(r.rank<=2,()=>`Error in denseBincount: input must be at most rank 2, but got rank ${r.rank}.`),O(t>=0,()=>`size must be non-negative, but got ${t}.`),O(a.size===r.size||a.size===0,()=>`Error in denseBincount: weights must have the same shape as x or 0-length, but got x shape: ${r.shape}, weights shape: ${a.shape}.`);const o={x:r,weights:a},i={size:t,binaryOutput:s};return P.runKernel(od,o,i)}const Cm=R({denseBincount_:AN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function $N(n,e,t="NHWC"){const s=A(n,"x","depthToSpace","float32"),r=t==="NHWC"?s.shape[1]:s.shape[2],a=t==="NHWC"?s.shape[2]:s.shape[3],o=t==="NHWC"?s.shape[3]:s.shape[1];O(e>1,()=>`blockSize should be > 1 for depthToSpace, but was: ${e}`),O(r*e>=0,()=>`Negative dimension size caused by overflow when multiplying
    ${r} and ${e}  for depthToSpace with input shape
    ${s.shape}`),O(a*e>=0,()=>`Negative dimension size caused by overflow when multiplying
    ${a} and ${e} for depthToSpace with input shape
        ${s.shape}`),O(o%(e*e)===0,()=>`Dimension size must be evenly divisible by ${e*e} but is ${o} for depthToSpace with input shape ${s.shape}`);const i={x:s},u={blockSize:e,dataFormat:t};return P.runKernel(id,i,u)}const Om=R({depthToSpace_:$N});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function IN(n,e,t,s,r="NHWC",a=[1,1],o){const i=A(n,"x","depthwiseConv2d","float32"),u=A(e,"filter","depthwiseConv2d","float32");let l=i,f=!1;i.rank===3&&(f=!0,l=ne(i,[1,i.shape[0],i.shape[1],i.shape[2]])),O(l.rank===4,()=>`Error in depthwiseConv2d: input must be rank 4, but got rank ${l.rank}.`),O(u.rank===4,()=>`Error in depthwiseConv2d: filter must be rank 4, but got rank ${u.rank}.`);const g=r==="NHWC"?l.shape[3]:l.shape[1];O(g===u.shape[2],()=>`Error in depthwiseConv2d: number of input channels (${g}) must match the inChannels dimension in filter ${u.shape[2]}.`),Mt("depthwiseConv2d",s,o);const b={x:l,filter:u},N={strides:t,pad:s,dataFormat:r,dilations:a,dimRoundingMode:o},E=P.runKernel(ud,b,N);return f?ne(E,[E.shape[1],E.shape[2],E.shape[3]]):E}const Ha=R({depthwiseConv2d_:IN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function CN(n){const t={x:A(n,"x","diag")};return P.runKernel(hd,t)}const jm=R({diag_:CN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ON(n,e,t,s,r=[1,1],a="NHWC"){const o=A(n,"x","dilation2d"),i=A(e,"filter","dilation2d");O(o.rank===3||o.rank===4,()=>`Error in dilation2d: input must be rank 3 or 4, but got rank ${o.rank}.`),O(i.rank===3,()=>`Error in dilation2d: filter must be rank 3, but got rank ${i.rank}.`),O(a==="NHWC",()=>`Error in dilation2d: Only NHWC is currently supported, but got dataFormat of ${a}`);let u=o,l=!1;o.rank===3&&(u=ne(o,[1,o.shape[0],o.shape[1],o.shape[2]]),l=!0),O(u.shape[3]===i.shape[2],()=>`Error in dilation2d:  input and filter must have the same depth: ${u.shape[3]} vs ${i.shape[2]}`);const f={x:u,filter:i},g={strides:t,pad:s,dilations:r},b=P.runKernel(dd,f,g);return l?ne(b,[b.shape[1],b.shape[2],b.shape[3]]):b}const Dm=R({dilation2d_:ON});/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Rm(n,e){const t=n.length,s=[];for(let r=0;r<t;r++){const a=t-1-r,o=n[a]||1;(e[e.length-1-r]||1)>1&&o===1&&s.unshift(a)}return s}function Yi(n,e){const t=[];for(let s=0;s<e.length;s++){const r=n[n.length-s-1],a=e.length-s-1,o=e[a];(r==null||r===1&&o>1)&&t.unshift(a)}return t}function Ge(n,e){const t=Math.max(n.length,e.length),s=new Array(t);for(let r=0;r<t;r++){let a=n[n.length-r-1];a==null&&(a=1);let o=e[e.length-r-1];if(o==null&&(o=1),a===1)s[t-r-1]=o;else if(o===1)s[t-r-1]=a;else if(a!==o){const i=`Operands could not be broadcast together with shapes ${n} and ${e}.`;throw Error(i)}else s[t-r-1]=a}return s}const jN=Object.freeze(Object.defineProperty({__proto__:null,assertAndGetBroadcastShape:Ge,getBroadcastDims:Rm,getReductionAxes:Yi},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function DN(n,e){let t=A(n,"a","equal","string_or_numeric"),s=A(e,"b","equal","string_or_numeric");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(yd,r)}const Zi=R({equal_:DN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function RN(n,e,t){const s=A(e,"a","where"),r=A(t,"b","where"),a=A(n,"condition","where","bool"),o=Ge(Ge(a.shape,s.shape),r.shape),i=_s(a,o),u=_s(s,o),l=_s(r,o),f={condition:i,t:u,e:l};return P.runKernel(Df,f)}const xn=R({where_:RN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function FN(n){const t={x:A(n,"x","zerosLike")};return P.runKernel(dp,t)}const Tt=R({zerosLike_:FN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function PN(n,e){let t=A(n,"a","div"),s=A(e,"b","div");[t,s]=We(t,s);const r=Fe(t,s),a=Tt(r),o=Zi(s,a);return xn(o,a,r)}const Fm=R({divNoNan_:PN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function MN(n,e){const t=A(n,"t1","dot"),s=A(e,"t2","dot");O((t.rank===1||t.rank===2)&&(s.rank===1||s.rank===2),()=>`Error in dot: inputs must all be rank 1 or 2, but got ranks ${t.rank} and ${s.rank}.`);const r=t.rank===1?t.size:t.shape[1],a=s.rank===1?s.size:s.shape[0];if(O(r===a,()=>`Error in dot: inner dimensions of inputs must match, but got ${r} and ${a}.`),t.rank===1&&s.rank===1){const o=ne(t,[1,-1]),i=ne(s,[-1,1]),u=Ae(o,i);return ne(u,[])}else if(t.rank===1&&s.rank===2){const o=ne(t,[1,-1]),i=ne(s,[s.shape[0],s.shape[1]]),u=Ae(o,i);return ne(u,[u.size])}else if(t.rank===2&&s.rank===1){const o=ne(s,[-1,1]),i=Ae(t,o);return ne(i,[i.size])}else{const o=ne(s,[s.shape[0],s.shape[1]]);return Ae(t,o)}}const Pm=R({dot_:MN});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function zN(n,...e){const t=e.map((r,a)=>A(r,`tensors${a}`,"einsum")),s={equation:n};return P.runKernel(pd,t,s)}const ur=R({einsum_:zN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function LN(n){const t={x:A(n,"x","elu","float32")};return P.runKernel(md,t)}const Ji=R({elu_:LN});/**
 * @license
 * Copyright 2023 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function BN(n,e){const t=A(n,"x","ensureShape","string_or_numeric");if(!ph(t.shape,e))throw new Error(`EnsureShape: Shape of tensor ${t.shape} is not compatible with expected shape ${e}`);return n}const Mm=R({ensureShape_:BN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function UN(n){let e=A(n,"x","erf");O(e.dtype==="int32"||e.dtype==="float32",()=>"Input dtype must be `int32` or `float32`."),e.dtype==="int32"&&(e=je(e,"float32"));const t={x:e};return P.runKernel(gd,t)}const zm=R({erf_:UN});/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Qi(n,e){for(let t=0;t<n.length;++t)if(n[n.length-t-1]!==e-1-t)return!1;return!0}function Lm(n,e,t){const s=n.length+e.length,r=[];let a=0,o=0;for(let i=0;i<s;i++)t.indexOf(i)===-1?r.push(n[a++]):r.push(e[o++]);return r}function VN(n,e){const t=[],s=n.length;for(let a=0;a<s;a++)e.indexOf(a)===-1&&t.push(n[a]);const r=e.map(a=>n[a]);return[t,r]}function Ks(n,e){const t=e.map(s=>1);return Lm(n,t,e)}function WN(n,e,t){O(Qi(e,t),()=>`${n} supports only inner-most axes for now. Got axes ${e} and rank-${t} input.`)}function qN(n,e){if(Qi(n,e))return null;const t=[];for(let s=0;s<e;++s)n.indexOf(s)===-1&&t.push(s);return n.forEach(s=>t.push(s)),t}function GN(n){return n.map((e,t)=>[t,e]).sort((e,t)=>e[1]-t[1]).map(e=>e[0])}function HN(n,e){const t=[];for(let s=e-n;s<e;++s)t.push(s);return t}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function KN(n,e=null,t=!1){const r={x:A(n,"x","max")},a={reductionIndices:e,keepDims:t};return P.runKernel(Gd,r,a)}const gr=R({max_:KN});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function XN(n,e=null,t=!1){const r={x:A(n,"x","min")},a={axis:e,keepDims:t};return P.runKernel(Jd,r,a)}const Oa=R({min_:XN});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function YN(n,e){let t=A(n,"base","pow"),s=A(e,"exp","pow");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(pf,r)}const Zr=R({pow_:YN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function _e(n,e){if((Je(n)&&e!=="string"||Array.isArray(n))&&e!=="complex64")throw new Error("Error creating a new Scalar: value must be a primitive (number|boolean|string)");if(e==="string"&&Je(n)&&!(n instanceof Uint8Array))throw new Error("When making a scalar from encoded string, the value must be `Uint8Array`.");return Zn(n,[],[],e)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ZN(n){const t={x:A(n,"x","sqrt","float32")};return P.runKernel(Uf,t)}const sn=R({sqrt_:ZN});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function JN(n){const e=A(n,"x","square"),t={};return P.runKernel("Square",{x:e},t)}const Pt=R({square_:JN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function QN(n,e=null,t=!1){let s=A(n,"x","sum");s.dtype==="bool"&&(s=je(s,"int32"));const r={x:s},a={axis:e,keepDims:t};return P.runKernel(Vf,r,a)}const Re=R({sum_:QN});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function e_(n,e="euclidean",t=null,s=!1){n=A(n,"x","norm");const r=Bm(n,e,t);let a=r.shape;if(s){const o=Ls(t,n.shape);a=Ks(r.shape,o)}return ne(r,a)}function Bm(n,e,t=null){if(n.rank===0)return _t(n);if(n.rank!==1&&t===null)return Bm(ne(n,[-1]),e,t);if(n.rank===1||typeof t=="number"||Array.isArray(t)&&t.length===1){if(e===1)return Re(_t(n),t);if(e===1/0)return gr(_t(n),t);if(e===-1/0)return Oa(_t(n),t);if(e==="euclidean"||e===2)return sn(Re(Zr(_t(n),_e(2,"int32")),t));throw new Error(`Error in norm: invalid ord value: ${e}`)}if(Array.isArray(t)&&t.length===2){if(e===1)return gr(Re(_t(n),t[0]),t[1]-1);if(e===1/0)return gr(Re(_t(n),t[1]),t[0]);if(e===-1/0)return Oa(Re(_t(n),t[1]),t[0]);if(e==="fro"||e==="euclidean")return sn(Re(Pt(n),t));throw new Error(`Error in norm: invalid ord value: ${e}`)}throw new Error(`Error in norm: invalid axis: ${t}`)}const Xs=R({norm_:e_});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function t_(n,e=null,t=!1){return Xs(n,"euclidean",e,t)}const Um=R({euclideanNorm_:t_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function n_(n){const t={x:A(n,"x","exp")};return P.runKernel(bd,t)}const Kn=R({exp_:n_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function r_(n,e=0){const t=A(n,"x","expandDims","string_or_numeric");O(e<=t.rank,()=>"Axis must be <= rank of the tensor");const s={input:t},r={dim:e};return P.runKernel(vd,s,r)}const mn=R({expandDims_:r_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function s_(n){const t={x:A(n,"x","expm1")};return P.runKernel(wd,t)}const Vm=R({expm1_:s_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function a_(n,e){const t=A(n,"x","tile","string_or_numeric");O(t.rank===e.length,()=>`Error in transpose: rank of input ${t.rank} must match length of reps ${e}.`);const s={x:t},r={reps:e};return P.runKernel(Pi,s,r)}const Ur=R({tile_:a_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function o_(n,e,t,s="float32"){e==null&&(e=n);const r=rn([n,e],s),a=n<=e?n:e;for(let i=0;i<a;++i)r.set(1,i,i);const o=ne(r.toTensor(),[n,e]);if(t==null)return o;if(t.length===1)return Ur(mn(o,0),[t[0],1,1]);if(t.length===2)return Ur(mn(mn(o,0),0),[t[0],t[1],1,1]);if(t.length===3)return Ur(mn(mn(mn(o,0),0),0),[t[0],t[1],t[2],1,1]);throw new Error(`eye() currently supports only 1D and 2D batchShapes, but received ${t.length}D.`)}const eu=R({eye_:o_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function i_(n){const t={x:A(n,"x","floor","float32")};return P.runKernel(kd,t)}const tu=R({floor_:i_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function u_(n,e,t=0,s=0){const r=A(n,"x","gather"),a=A(e,"indices","gather","int32"),o={x:r,indices:a},i={axis:t,batchDims:s};return P.runKernel(Td,o,i)}const nu=R({gather_:u_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function c_(n,e){let t=A(n,"a","greater","string_or_numeric"),s=A(e,"b","greater","string_or_numeric");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel($d,r)}const Ys=R({greater_:c_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function l_(n,e){let t=A(n,"a","greaterEqual","string_or_numeric"),s=A(e,"b","greaterEqual","string_or_numeric");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Id,r)}const ru=R({greaterEqual_:l_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function h_(n){const t={input:A(n,"input","imag")};return P.runKernel(Od,t)}const Zs=R({imag_:h_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function d_(n){const t={x:A(n,"x","isFinite")};return P.runKernel(jd,t)}const Wm=R({isFinite_:d_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function f_(n){const t={x:A(n,"x","isInf")};return P.runKernel(Dd,t)}const qm=R({isInf_:f_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function p_(n){const t={x:A(n,"x","isNaN")};return P.runKernel(Rd,t)}const Gm=R({isNaN_:p_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function m_(n,e=.2){const s={x:A(n,"x","leakyRelu")},r={alpha:e};return P.runKernel(Fd,s,r)}const su=R({leakyRelu_:m_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function g_(n,e){let t=A(n,"a","less","string_or_numeric"),s=A(e,"b","less","string_or_numeric");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Pd,r)}const ja=R({less_:g_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function y_(n,e){let t=A(n,"a","lessEqual","string_or_numeric"),s=A(e,"b","lessEqual","string_or_numeric");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Md,r)}const Ka=R({lessEqual_:y_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Hm(n,e,t){if(t<=0)throw new Error("The number of values should be positive.");const s={start:n,stop:e,num:t};return P.runKernel(zd,{},s)}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function b_(n,e=5,t=1,s=1,r=.5){const a=A(n,"x","localResponseNormalization");O(a.rank===4||a.rank===3,()=>`Error in localResponseNormalization: x must be rank 3 or 4 but got
               rank ${a.rank}.`),O(Hr(e),()=>`Error in localResponseNormalization: depthRadius must be an integer but got depthRadius ${e}.`);let o=a,i=!1;a.rank===3&&(i=!0,o=ne(a,[1,a.shape[0],a.shape[1],a.shape[2]]));const u={x:o},l={depthRadius:e,bias:t,alpha:s,beta:r},f=P.runKernel(qd,u,l);return i?ne(f,[f.shape[1],f.shape[2],f.shape[3]]):f}const Km=R({localResponseNormalization_:b_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function v_(n){const t={x:A(n,"x","log","float32")};return P.runKernel(Ld,t)}const Jr=R({log_:v_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function w_(n){const t={x:A(n,"x","log1p")};return P.runKernel(Bd,t)}const au=R({log1p_:w_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function x_(n){return O(Wn(n),()=>"The f passed in grad(f) must be a function"),(e,t)=>{const s=A(e,"x","tf.grad","string_or_numeric"),r=t!=null?A(t,"dy","tf.grad"):null;return P.tidy(()=>{const{value:a,grads:o}=P.gradients(()=>n(s),[s],r);return r!=null&&mt(a.shape,r.shape,"The shape of dy passed in grad(f)(x, dy) must match the shape returned by f(x)"),Xa(o),o[0]})}}function N_(n){return O(Wn(n),()=>"The f passed in grads(f) must be a function"),(e,t)=>{O(Array.isArray(e),()=>"The args passed in grads(f)(args) must be an array of `Tensor`s or `TensorLike`s");const s=Cs(e,"args","tf.grads","string_or_numeric"),r=t!=null?A(t,"dy","tf.grads"):null;return P.tidy(()=>{const{value:a,grads:o}=P.gradients(()=>n(...s),s,r);return r!=null&&mt(a.shape,r.shape,"The shape of dy passed in grads(f)([x1,...], dy) must match the shape returned by f([x1,...])"),Xa(o),o})}}function __(n){return O(Wn(n),()=>"The f passed in valueAndGrad(f) must be a function"),(e,t)=>{O(e instanceof Ve,()=>"The x passed in valueAndGrad(f)(x) must be a tensor"),O(t==null||t instanceof Ve,()=>"The dy passed in valueAndGrad(f)(x, dy) must be a tensor");const{grads:s,value:r}=P.gradients(()=>n(e),[e],t);return Xa(s),{grad:s[0],value:r}}}function k_(n){return O(Wn(n),()=>"The f passed in valueAndGrads(f) must be a function"),(e,t)=>{O(Array.isArray(e)&&e.every(r=>r instanceof Ve),()=>"The args passed in valueAndGrads(f)(args) must be array of tensors"),O(t==null||t instanceof Ve,()=>"The dy passed in valueAndGrads(f)(args, dy) must be a tensor");const s=P.gradients(()=>n(...e),e,t);return t!=null&&mt(s.value.shape,t.shape,"The shape of dy passed in valueAndGrads(f)([x1,...], dy) must match the shape returned by f([x1,...])"),Xa(s.grads),s}}function Xm(n,e){O(Wn(n),()=>"The f passed in variableGrads(f) must be a function"),O(e==null||Array.isArray(e)&&e.every(l=>l instanceof Is),()=>"The varList passed in variableGrads(f, varList) must be an array of variables");const t=e!=null;if(!t){e=[];for(const l in P.registeredVariables)e.push(P.registeredVariables[l])}const s=t?e.filter(l=>!l.trainable):null,r=e.length;e=e.filter(l=>l.trainable),O(e.length>0,()=>`variableGrads() expects at least one of the input variables to be trainable, but none of the ${r} variables is trainable.`);const a=!0,{value:o,grads:i}=P.gradients(n,e,null,a);O(i.some(l=>l!=null),()=>"Cannot find a connection between any variable and the result of the loss function y=f(x). Please make sure the operations that use variables are inside the function f passed to minimize()."),O(o.rank===0,()=>`The f passed in variableGrads(f) must return a scalar, but it returned a rank-${o.rank} tensor`);const u={};return e.forEach((l,f)=>{i[f]!=null&&(u[l.name]=i[f])}),s!=null&&s.forEach(l=>u[l.name]=null),{value:o,grads:u}}function an(n){return P.customGrad(n)}function Xa(n){if(n.filter(t=>t==null).length>0)throw new Error(`Cannot compute gradient of y=f(x) with respect to x. Make sure that
    the f you passed encloses all operations that lead from x to y.`)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function S_(n){const t={x:A(n,"x","neg")};return P.runKernel(sf,t)}const qt=R({neg_:S_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function E_(n){const t={x:A(n,"x","softplus")};return P.runKernel(Bf,t)}const ou=R({softplus_:E_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function T_(n){const e=A(n,"x","logSigmoid");return an(s=>({value:qt(ou(qt(s))),gradFunc:o=>ie(o,mr(qt(s)))}))(e)}const Ym=R({logSigmoid_:T_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function A_(n,e){let t=A(n,"a","sub"),s=A(e,"b","sub");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(sp,r)}const ve=R({sub_:A_});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function $_(n,e=-1){const t=A(n,"logits","logSoftmax");if(e===-1&&(e=t.rank-1),e!==t.rank-1)throw Error(`Log Softmax along a non-last dimension is not yet supported. Logits was rank ${t.rank} and axis was ${e}`);return an((r,a)=>{const i=gr(r,e,!0),u=ve(r,i),l=ve(je(u,"float32"),Jr(Re(Kn(u),e,!0)));return a([l]),{value:l,gradFunc:(g,b)=>{const[N]=b,E=!0,I=Kn(N);return ve(g,ie(Re(g,e,E),I))}}})(t)}const Zm=R({logSoftmax_:$_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function I_(n,e=null,t=!1){const s=A(n,"x","logSumExp"),r=Ls(e,s.shape),a=gr(s,r,!0),o=ve(s,a),i=Kn(o),u=Re(i,r),l=Jr(u),f=pe(ne(a,l.shape),l);if(t){const g=Ks(f.shape,r);return ne(f,g)}return f}const iu=R({logSumExp_:I_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function C_(n,e){const t=A(n,"a","logicalAnd","bool"),s=A(e,"b","logicalAnd","bool");Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Ud,r)}const Rs=R({logicalAnd_:C_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function O_(n){const t={x:A(n,"x","logicalNot","bool")};return P.runKernel(Vd,t)}const uu=R({logicalNot_:O_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function j_(n,e){const t=A(n,"a","logicalOr","bool"),s=A(e,"b","logicalOr","bool");Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Wd,r)}const cu=R({logicalOr_:j_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function D_(n,e){const t=A(n,"a","logicalXor","bool"),s=A(e,"b","logicalXor","bool");return Ge(t.shape,s.shape),Rs(cu(n,e),uu(Rs(n,e)))}const Jm=R({logicalXor_:D_});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const ma=2147483648;function R_(n,e,t="left"){const s=A(n,"sortedSequence","searchSorted"),r=A(e,"values","searchSorted"),a=s.shape[s.shape.length-1],o=r.shape[r.shape.length-1],i=ne(s,[-1,a]),u=ne(r,[-1,o]);if(i.rank<2)throw new Error("Sorted input argument must be at least 2-dimensional");if(i.shape[0]!==u.shape[0])throw new Error("Leading dimension of 'sortedSequence' and 'values' must match.");if(Ce(u.shape)>=ma)throw new Error(`values tensor size must less than ${ma}`);if(i.shape[1]>=ma)throw new Error(`trailing dim_size must less than ${ma} for int32 output type, was ${i.shape[1]}`);const l={sortedSequence:i,values:u},f={side:t};return P.runKernel(jf,l,f)}const Ya=R({searchSorted_:R_});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Qm(n,e){return Ya(n,e,"left")}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function F_(n,e,t,s,r){const a=A(n,"x","maxPool"),o=1;let i=a,u=!1;a.rank===3&&(u=!0,i=ne(a,[1,a.shape[0],a.shape[1],a.shape[2]])),O(i.rank===4,()=>`Error in maxPool: input must be rank 4 but got rank ${i.rank}.`),O(_n(t,o),()=>`Error in maxPool: Either strides or dilations must be 1. Got strides ${t} and dilations '${o}'`),Mt("maxPool",s,r);const l={x:i},f={filterSize:e,strides:t,pad:s,dimRoundingMode:r},g=P.runKernel(Kd,l,f);return u?ne(g,[g.shape[1],g.shape[2],g.shape[3]]):g}const lu=R({maxPool_:F_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function P_(n,e=[1,1,1],t,s,r,a="NDHWC"){const o=A(n,"x","maxPool3d");let i=o,u=!1;o.rank===4&&(u=!0,i=ne(o,[1,o.shape[0],o.shape[1],o.shape[2],o.shape[3]])),O(i.rank===5,()=>`Error in maxPool3d: x must be rank 5 but got rank ${i.rank}.`),O(a==="NDHWC",()=>`Error in maxPool3d: Only NDHWC is currently supported, but got dataFormat of ${a}`),Mt("maxPool3d",s,r);const l={x:i},f={filterSize:e,strides:t,pad:s,dimRoundingMode:r,dataFormat:a},g=P.runKernel(Xd,l,f);return u?ne(g,[g.shape[1],g.shape[2],g.shape[3],g.shape[4]]):g}const eg=R({maxPool3d_:P_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function M_(n,e,t,s,r=!1){const o={x:A(n,"x","maxPoolWithArgmax")},i={filterSize:e,strides:t,pad:s,includeBatchInIndex:r},u=P.runKernel(Yd,o,i);return{result:u[0],indexes:u[1]}}const tg=R({maxPoolWithArgmax_:M_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function z_(n,e){let t=A(n,"a","maximum"),s=A(e,"b","maximum");[t,s]=We(t,s),t.dtype==="bool"&&(t=je(t,"int32"),s=je(s,"int32")),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Hd,r)}const hu=R({maximum_:z_});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function L_(n,e=null,t=!1){const r={x:A(n,"x","mean")},a={axis:e,keepDims:t};return P.runKernel(Zd,r,a)}const Fs=R({mean_:L_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Xn(n,e="float32"){if(At(n),e==="complex64"){const s=Xn(n,"float32"),r=Xn(n,"float32");return Nn(s,r)}const t=Wa(Ce(n),e);return P.makeTensor(t,n,e)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Mn(n,e="float32"){if(At(n),e==="complex64"){const s=Mn(n,"float32"),r=Xn(n,"float32");return Nn(s,r)}const t=Ii(Ce(n),e);return P.makeTensor(t,n,e)}/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ng(n,e,{indexing:t="xy"}={}){if(t!=="xy"&&t!=="ij")throw new TypeError(`${t} is not a valid third argument to meshgrid`);if(n===void 0)return[];let s=A(n,"x","meshgrid",n instanceof Ve?n.dtype:"float32");if(e===void 0)return[s];let r=A(e,"y","meshgrid",e instanceof Ve?e.dtype:"float32");const a=Ce(s.shape),o=Ce(r.shape);return t==="xy"?(s=ne(s,[1,-1]),r=ne(r,[-1,1]),[Ae(Mn([o,1],s.dtype),s),Ae(r,Mn([1,a],r.dtype))]):(s=ne(s,[-1,1]),r=ne(r,[1,-1]),[Ae(s,Mn([1,o],s.dtype)),Ae(Mn([a,1],r.dtype),r)])}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function B_(n,e){let t=A(n,"a","minimum"),s=A(e,"b","minimum");[t,s]=We(t,s),t.dtype==="bool"&&(t=je(t,"int32"),s=je(s,"int32")),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(Qd,r)}const Ps=R({minimum_:B_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function U_(n,e,t){O(t==="reflect"||t==="symmetric",()=>`Invalid mode. Mode must be either reflect or symmetric. Got ${t}.`);const s=A(n,"x","mirrorPad");if(s.rank===0)throw new Error("mirrorPad(scalar) is not defined. Pass non-scalar to mirrorPad");O(e.length===s.rank,()=>`Padding doesn't match input. Must be ${s.rank}. Got ${e.length}.`);const r=t==="reflect"?1:0;for(let i=0;i<s.rank;i++)O(e[i].length===2,()=>"Invalid number of paddings. Must be length of 2 each."),O(e[i][0]>=0&&e[i][0]<=s.shape[i]-r&&e[i][1]>=0&&e[i][1]<=s.shape[i]-r,()=>`Padding in dimension ${i} cannot be greater than or equal to ${s.shape[i]-r} or less than 0 for input of shape ${s.shape}`);const a={paddings:e,mode:t},o={x:s};return P.runKernel(ef,o,a)}const rg=R({mirrorPad_:U_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function V_(n,e){let t=A(n,"a","mod"),s=A(e,"b","mod");[t,s]=We(t,s);const r={a:t,b:s};return P.runKernel(tf,r)}const sg=R({mod_:V_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function W_(n,e=null,t=!1){n=A(n,"x","moments");const s=Ls(e,n.shape),r=Fs(n,s,t);let a=r.shape;t||(a=Ks(r.shape,s));const o=Pt(ve(je(n,"float32"),ne(r,a))),i=Fs(o,s,t);return{mean:r,variance:i}}const ag=R({moments_:W_});function q_(n,e,t,s){const r=A(e,"data","multiRNNCell"),a=Cs(t,"c","multiRNNCell"),o=Cs(s,"h","multiRNNCell");let i=r;const u=[];for(let g=0;g<n.length;g++){const b=n[g](i,a[g],o[g]);u.push(b[0]),u.push(b[1]),i=b[1]}const l=[],f=[];for(let g=0;g<u.length;g+=2)l.push(u[g]),f.push(u[g+1]);return[l,f]}const og=R({multiRNNCell_:q_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function G_(n,e,t,s=!1){const r=A(n,"logits","multinomial"),a=r.size,o=r.rank;if(a<2)throw new Error(`Error in multinomial: you need at least 2 outcomes, but got ${a}.`);if(o>2)throw new Error(`Rank of probabilities must be 1 or 2, but is ${o}`);t=t||Math.random();const u={logits:o===1?ne(r,[1,-1]):r},l={numSamples:e,seed:t,normalized:s},f=P.runKernel(nf,u,l);return o===1?ne(f,[f.size]):f}const ig=R({multinomial_:G_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function H_(n,e){let t=A(n,"a","notEqual","string_or_numeric"),s=A(e,"b","notEqual","string_or_numeric");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s};return P.runKernel(af,r)}const du=R({notEqual_:H_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function K_(n,e,t=1,s=0,r="int32"){if(e<2)throw new Error(`Error in oneHot: depth must be >=2, but it is ${e}`);const o={indices:A(n,"indices","oneHot","int32")},i={dtype:r,depth:e,onValue:t,offValue:s};return P.runKernel(hf,o,i)}const Da=R({oneHot_:K_});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function X_(n){const t={x:A(n,"x","onesLike")};return P.runKernel(lf,t)}const ug=R({onesLike_:X_});function Y_(n,e){const t=A(n,"v1","outerProduct"),s=A(e,"v2","outerProduct");O(t.rank===1&&s.rank===1,()=>`Error in outerProduct: inputs must be rank 1, but got ranks ${t.rank} and ${s.rank}.`);const r=ne(t,[-1,1]),a=ne(s,[1,-1]);return Ae(r,a)}const cg=R({outerProduct_:Y_});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Z_(n,e,t=0){const s=A(n,"x","pad");if(s.rank===0)throw new Error("pad(scalar) is not defined. Pass non-scalar to pad");const r={paddings:e,constantValue:t},a={x:s};return P.runKernel(ff,a,r)}const as=R({pad_:Z_});function J_(n,e,t=0){return O(e.length===2,()=>"Invalid number of paddings. Must be length of 2."),as(n,[e],t)}const lg=R({pad1d_:J_});function Q_(n,e,t=0){return O(e.length===2&&e[0].length===2&&e[1].length===2,()=>"Invalid number of paddings. Must be length of 2 each."),as(n,e,t)}const hg=R({pad2d_:Q_});function ek(n,e,t=0){return O(e.length===3&&e[0].length===2&&e[1].length===2&&e[2].length===2,()=>"Invalid number of paddings. Must be length of 2 each."),as(n,e,t)}const dg=R({pad3d_:ek});function tk(n,e,t=0){return O(e.length===4&&e[0].length===2&&e[1].length===2&&e[2].length===2&&e[3].length===2,()=>"Invalid number of paddings. Must be length of 2 each."),as(n,e,t)}const fg=R({pad4d_:tk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function nk(n,e,t){const s=A(n,"x","spaceToBatchND");O(s.rank>=1+e.length,()=>`input rank ${s.rank} should be > than [blockShape] ${e.length}`),O(t.length===e.length,()=>`paddings.shape[0] ${t.length} must be equal to [blockShape] ${e.length}`),O(s.shape.reduce((o,i,u)=>u>0&&u<=e.length?o&&(i+t[u-1][0]+t[u-1][1])%e[u-1]===0:o,!0),()=>`input spatial dimensions ${s.shape.slice(1)} with paddings ${t.toString()} must be divisible by blockShapes ${e.toString()}`);const r={x:s},a={blockShape:e,paddings:t};return P.runKernel(Wf,r,a)}const fu=R({spaceToBatchND_:nk});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function rk(n,e,t,s,r,a,o){r==null&&(r=[1,1]),a==null&&(a=1),s===0&&(s="valid");const i=A(n,"x","maxPool");let u=i,l=!1;i.rank===3&&(l=!0,u=ne(i,[1,i.shape[0],i.shape[1],i.shape[2]])),O(_n(a,r),()=>`Error in pool: Either strides or dilations must be 1. Got strides ${a} and dilations '${r}'`);const f=om(u.shape,e,a,r,s),g=[f.dilationHeight,f.dilationWidth];let b;s==="same"?b=ak([f.filterHeight,f.filterWidth],g):b=[[0,0],[0,0]];const N=g[0]===1&&g[1]===1,[E,I]=sk([f.inHeight,f.inWidth],g,b),T=N?s:"valid",F=N?u:fu(u,g,E),D=(t==="avg"?()=>Hi(F,e,a,T,o):()=>lu(F,e,a,T,o))(),C=N?D:Ki(D,g,I);return l?ne(C,[C.shape[1],C.shape[2],C.shape[3]]):C}function sk(n,e,t){const s=t.map(f=>f[0]),r=t.map(f=>f[1]),a=n.concat(s,r),o=e.map((f,g)=>(f-a[g]%f)%f),i=r.map((f,g)=>f+o[g]),u=e.map((f,g)=>[s[g],i[g]]),l=e.map((f,g)=>[0,o[g]]);return[u,l]}function ak(n,e){const s=n.map((o,i)=>o+(o-1)*(e[i]-1)).map(o=>o-1),r=s.map(o=>Math.floor(o/2)),a=s.map((o,i)=>o-r[i]);return s.map((o,i)=>[r[i],a[i]])}const pg=R({pool_:rk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ok(n,e){const t=A(n,"x","prelu"),s=A(e,"alpha","prelu"),r={x:t,alpha:s};return P.runKernel(mf,r)}const pu=R({prelu_:ok});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ik(n,e=null,t=!1){let s=A(n,"x","prod");s.dtype==="bool"&&(s=je(s,"int32"));const r={x:s},a={axis:e,keepDims:t};return P.runKernel(gf,r,a)}const mg=R({prod_:ik});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function uk(n,e,t,s){const r=n.map((f,g)=>A(f,`tensors${g}`,"raggedGather","int32")),a=A(e,"paramsDenseValues","raggedGather"),o=A(t,"indices","raggedGather","int32"),i={paramsNestedSplits:r,paramsDenseValues:a,indices:o},u={outputRaggedRank:s},l=P.runKernel(yf,i,u);return{outputNestedSplits:l.slice(0,l.length-1),outputDenseValues:l[l.length-1]}}const gg=R({raggedGather_:uk});/**
 * @license
 * Copyright 2022 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ck(n,e,t){const s=A(n,"starts","raggedRange"),r=A(e,"limits","raggedRange",s.dtype),a=A(t,"deltas","raggedRange",s.dtype),o={starts:s,limits:r,deltas:a},i=P.runKernel(bf,o);return{rtNestedSplits:i[0],rtDenseValues:i[1]}}const yg=R({raggedRange_:ck});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function lk(n,e,t,s,r){const a=A(n,"shape","raggedTensorToTensor","int32"),o=A(e,"values","raggedTensorToTensor"),i=A(t,"defaultValue","raggedTensorToTensor",o.dtype),u=s.map((g,b)=>A(g,`tensors${b}`,"raggedTensorToTensor","int32")),l={shape:a,values:o,defaultValue:i,rowPartitionTensors:u},f={rowPartitionTypes:r};return P.runKernel(vf,l,f)}const bg=R({raggedTensorToTensor_:lk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function hk(n,e,t){At(n);const s=Ce(n);let r=null;if(t==null||t==="float32")r=new Float32Array(s);else if(t==="int32")r=new Int32Array(s);else if(t==="bool")r=new Uint8Array(s);else throw new Error(`Unknown data type ${t}`);for(let a=0;a<s;a++)r[a]=e();return P.makeTensor(r,n,t)}const vg=R({rand_:hk});var mu={exports:{}};mu.exports;(function(n){(function(e,t,s){function r(u){var l=this,f=i();l.next=function(){var g=2091639*l.s0+l.c*23283064365386963e-26;return l.s0=l.s1,l.s1=l.s2,l.s2=g-(l.c=g|0)},l.c=1,l.s0=f(" "),l.s1=f(" "),l.s2=f(" "),l.s0-=f(u),l.s0<0&&(l.s0+=1),l.s1-=f(u),l.s1<0&&(l.s1+=1),l.s2-=f(u),l.s2<0&&(l.s2+=1),f=null}function a(u,l){return l.c=u.c,l.s0=u.s0,l.s1=u.s1,l.s2=u.s2,l}function o(u,l){var f=new r(u),g=l&&l.state,b=f.next;return b.int32=function(){return f.next()*4294967296|0},b.double=function(){return b()+(b()*2097152|0)*11102230246251565e-32},b.quick=b,g&&(typeof g=="object"&&a(g,f),b.state=function(){return a(f,{})}),b}function i(){var u=4022871197,l=function(f){f=String(f);for(var g=0;g<f.length;g++){u+=f.charCodeAt(g);var b=.02519603282416938*u;u=b>>>0,b-=u,b*=u,u=b>>>0,b-=u,u+=b*4294967296}return(u>>>0)*23283064365386963e-26};return l}t&&t.exports?t.exports=o:s&&s.amd?s(function(){return o}):this.alea=o})(kr,n,!1)})(mu);var dk=mu.exports,gu={exports:{}};gu.exports;(function(n){(function(e,t,s){function r(i){var u=this,l="";u.x=0,u.y=0,u.z=0,u.w=0,u.next=function(){var g=u.x^u.x<<11;return u.x=u.y,u.y=u.z,u.z=u.w,u.w^=u.w>>>19^g^g>>>8},i===(i|0)?u.x=i:l+=i;for(var f=0;f<l.length+64;f++)u.x^=l.charCodeAt(f)|0,u.next()}function a(i,u){return u.x=i.x,u.y=i.y,u.z=i.z,u.w=i.w,u}function o(i,u){var l=new r(i),f=u&&u.state,g=function(){return(l.next()>>>0)/4294967296};return g.double=function(){do var b=l.next()>>>11,N=(l.next()>>>0)/4294967296,E=(b+N)/(1<<21);while(E===0);return E},g.int32=l.next,g.quick=g,f&&(typeof f=="object"&&a(f,l),g.state=function(){return a(l,{})}),g}t&&t.exports?t.exports=o:s&&s.amd?s(function(){return o}):this.xor128=o})(kr,n,!1)})(gu);var fk=gu.exports,yu={exports:{}};yu.exports;(function(n){(function(e,t,s){function r(i){var u=this,l="";u.next=function(){var g=u.x^u.x>>>2;return u.x=u.y,u.y=u.z,u.z=u.w,u.w=u.v,(u.d=u.d+362437|0)+(u.v=u.v^u.v<<4^(g^g<<1))|0},u.x=0,u.y=0,u.z=0,u.w=0,u.v=0,i===(i|0)?u.x=i:l+=i;for(var f=0;f<l.length+64;f++)u.x^=l.charCodeAt(f)|0,f==l.length&&(u.d=u.x<<10^u.x>>>4),u.next()}function a(i,u){return u.x=i.x,u.y=i.y,u.z=i.z,u.w=i.w,u.v=i.v,u.d=i.d,u}function o(i,u){var l=new r(i),f=u&&u.state,g=function(){return(l.next()>>>0)/4294967296};return g.double=function(){do var b=l.next()>>>11,N=(l.next()>>>0)/4294967296,E=(b+N)/(1<<21);while(E===0);return E},g.int32=l.next,g.quick=g,f&&(typeof f=="object"&&a(f,l),g.state=function(){return a(l,{})}),g}t&&t.exports?t.exports=o:s&&s.amd?s(function(){return o}):this.xorwow=o})(kr,n,!1)})(yu);var pk=yu.exports,bu={exports:{}};bu.exports;(function(n){(function(e,t,s){function r(i){var u=this;u.next=function(){var f=u.x,g=u.i,b,N;return b=f[g],b^=b>>>7,N=b^b<<24,b=f[g+1&7],N^=b^b>>>10,b=f[g+3&7],N^=b^b>>>3,b=f[g+4&7],N^=b^b<<7,b=f[g+7&7],b=b^b<<13,N^=b^b<<9,f[g]=N,u.i=g+1&7,N};function l(f,g){var b,N=[];if(g===(g|0))N[0]=g;else for(g=""+g,b=0;b<g.length;++b)N[b&7]=N[b&7]<<15^g.charCodeAt(b)+N[b+1&7]<<13;for(;N.length<8;)N.push(0);for(b=0;b<8&&N[b]===0;++b);for(b==8?N[7]=-1:N[b],f.x=N,f.i=0,b=256;b>0;--b)f.next()}l(u,i)}function a(i,u){return u.x=i.x.slice(),u.i=i.i,u}function o(i,u){i==null&&(i=+new Date);var l=new r(i),f=u&&u.state,g=function(){return(l.next()>>>0)/4294967296};return g.double=function(){do var b=l.next()>>>11,N=(l.next()>>>0)/4294967296,E=(b+N)/(1<<21);while(E===0);return E},g.int32=l.next,g.quick=g,f&&(f.x&&a(f,l),g.state=function(){return a(l,{})}),g}t&&t.exports?t.exports=o:s&&s.amd?s(function(){return o}):this.xorshift7=o})(kr,n,!1)})(bu);var mk=bu.exports,vu={exports:{}};vu.exports;(function(n){(function(e,t,s){function r(i){var u=this;u.next=function(){var f=u.w,g=u.X,b=u.i,N,E;return u.w=f=f+1640531527|0,E=g[b+34&127],N=g[b=b+1&127],E^=E<<13,N^=N<<17,E^=E>>>15,N^=N>>>12,E=g[b]=E^N,u.i=b,E+(f^f>>>16)|0};function l(f,g){var b,N,E,I,T,F=[],M=128;for(g===(g|0)?(N=g,g=null):(g=g+"\0",N=0,M=Math.max(M,g.length)),E=0,I=-32;I<M;++I)g&&(N^=g.charCodeAt((I+32)%g.length)),I===0&&(T=N),N^=N<<10,N^=N>>>15,N^=N<<4,N^=N>>>13,I>=0&&(T=T+1640531527|0,b=F[I&127]^=N+T,E=b==0?E+1:0);for(E>=128&&(F[(g&&g.length||0)&127]=-1),E=127,I=4*128;I>0;--I)N=F[E+34&127],b=F[E=E+1&127],N^=N<<13,b^=b<<17,N^=N>>>15,b^=b>>>12,F[E]=N^b;f.w=T,f.X=F,f.i=E}l(u,i)}function a(i,u){return u.i=i.i,u.w=i.w,u.X=i.X.slice(),u}function o(i,u){i==null&&(i=+new Date);var l=new r(i),f=u&&u.state,g=function(){return(l.next()>>>0)/4294967296};return g.double=function(){do var b=l.next()>>>11,N=(l.next()>>>0)/4294967296,E=(b+N)/(1<<21);while(E===0);return E},g.int32=l.next,g.quick=g,f&&(f.X&&a(f,l),g.state=function(){return a(l,{})}),g}t&&t.exports?t.exports=o:s&&s.amd?s(function(){return o}):this.xor4096=o})(kr,n,!1)})(vu);var gk=vu.exports,wu={exports:{}};wu.exports;(function(n){(function(e,t,s){function r(i){var u=this,l="";u.next=function(){var g=u.b,b=u.c,N=u.d,E=u.a;return g=g<<25^g>>>7^b,b=b-N|0,N=N<<24^N>>>8^E,E=E-g|0,u.b=g=g<<20^g>>>12^b,u.c=b=b-N|0,u.d=N<<16^b>>>16^E,u.a=E-g|0},u.a=0,u.b=0,u.c=-1640531527,u.d=1367130551,i===Math.floor(i)?(u.a=i/4294967296|0,u.b=i|0):l+=i;for(var f=0;f<l.length+20;f++)u.b^=l.charCodeAt(f)|0,u.next()}function a(i,u){return u.a=i.a,u.b=i.b,u.c=i.c,u.d=i.d,u}function o(i,u){var l=new r(i),f=u&&u.state,g=function(){return(l.next()>>>0)/4294967296};return g.double=function(){do var b=l.next()>>>11,N=(l.next()>>>0)/4294967296,E=(b+N)/(1<<21);while(E===0);return E},g.int32=l.next,g.quick=g,f&&(typeof f=="object"&&a(f,l),g.state=function(){return a(l,{})}),g}t&&t.exports?t.exports=o:s&&s.amd?s(function(){return o}):this.tychei=o})(kr,n,!1)})(wu);var yk=wu.exports,wg={exports:{}};(function(n){(function(e,t,s){var r=256,a=6,o=52,i="random",u=s.pow(r,a),l=s.pow(2,o),f=l*2,g=r-1,b;function N(C,U,G){var ee=[];U=U==!0?{entropy:!0}:U||{};var re=F(T(U.entropy?[C,D(t)]:C??M(),3),ee),Z=new E(ee),se=function(){for(var V=Z.g(a),Y=u,q=0;V<l;)V=(V+q)*r,Y*=r,q=Z.g(1);for(;V>=f;)V/=2,Y/=2,q>>>=1;return(V+q)/Y};return se.int32=function(){return Z.g(4)|0},se.quick=function(){return Z.g(4)/4294967296},se.double=se,F(D(Z.S),t),(U.pass||G||function(V,Y,q,H){return H&&(H.S&&I(H,Z),V.state=function(){return I(Z,{})}),q?(s[i]=V,Y):V})(se,re,"global"in U?U.global:this==s,U.state)}function E(C){var U,G=C.length,ee=this,re=0,Z=ee.i=ee.j=0,se=ee.S=[];for(G||(C=[G++]);re<r;)se[re]=re++;for(re=0;re<r;re++)se[re]=se[Z=g&Z+C[re%G]+(U=se[re])],se[Z]=U;(ee.g=function(V){for(var Y,q=0,H=ee.i,ae=ee.j,te=ee.S;V--;)Y=te[H=g&H+1],q=q*r+te[g&(te[H]=te[ae=g&ae+Y])+(te[ae]=Y)];return ee.i=H,ee.j=ae,q})(r)}function I(C,U){return U.i=C.i,U.j=C.j,U.S=C.S.slice(),U}function T(C,U){var G=[],ee=typeof C,re;if(U&&ee=="object")for(re in C)try{G.push(T(C[re],U-1))}catch{}return G.length?G:ee=="string"?C:C+"\0"}function F(C,U){for(var G=C+"",ee,re=0;re<G.length;)U[g&re]=g&(ee^=U[g&re]*19)+G.charCodeAt(re++);return D(U)}function M(){try{var C;return b&&(C=b.randomBytes)?C=C(r):(C=new Uint8Array(r),(e.crypto||e.msCrypto).getRandomValues(C)),D(C)}catch{var U=e.navigator,G=U&&U.plugins;return[+new Date,e,G,e.screen,D(t)]}}function D(C){return String.fromCharCode.apply(0,C)}if(F(s.random(),t),n.exports){n.exports=N;try{b=ki}catch{}}else s["seed"+i]=N})(typeof self<"u"?self:kr,[],Math)})(wg);var bk=wg.exports,vk=dk,wk=fk,xk=pk,Nk=mk,_k=gk,kk=yk,Tr=bk;Tr.alea=vk;Tr.xor128=wk;Tr.xorwow=xk;Tr.xorshift7=Nk;Tr.xor4096=_k;Tr.tychei=kk;var xu=Tr;/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Sk=.001,xg=.1;function Ek(n,e,t){return t==null&&(t=Nu()),ei(n,e,(s,r)=>_u(s,r,t))}function Nu(){return P.backend.floatPrecision()===32?Sk:xg}function ei(n,e,t){let s=!0;if((Je(n)||Je(e))&&(s=!1),Je(n)&&Je(e)&&(s=!0),s){const o=n.constructor.name,i=e.constructor.name;if(o!==i)throw new Error(`Arrays are of different type. Actual: ${o}. Expected: ${i}`)}if(Array.isArray(n)&&Array.isArray(e)){const o=nn(n),i=nn(e);if(!Gt(o,i))throw new Error(`Arrays have different shapes. Actual: [${o}]. Expected: [${i}]`)}const r=Je(n)?n:Gn(n),a=Je(e)?e:Gn(e);if(r.length!==a.length)throw new Error(`Arrays have different lengths actual: ${r.length} vs expected: ${a.length}.
Actual:   ${r}.
Expected: ${a}.`);for(let o=0;o<a.length;++o){const i=r[o],u=a[o];if(!t(i,u))throw new Error(`Arrays differ: actual[${o}] = ${i}, expected[${o}] = ${u}.
Actual:   ${r}.
Expected: ${a}.`)}typeof expect<"u"&&expect().nothing()}function Tk(n,e){n().then(()=>e.fail(),()=>e()),typeof expect<"u"&&expect().nothing()}function Ak(n,e){const t=typeof e=="string"||typeof e=="number"||typeof e=="boolean"?[e]:e;return Fn(n)||Fn(n[0])||Fn(e)||Fn(e[0])?ei(n,t,(s,r)=>s==r):ei(n,e,(s,r)=>_u(s,r,0))}function $k(n,e,t){if(t==null&&(t=Nu()),!_u(n,e,t))throw new Error(`Numbers differ: actual === ${n}, expected === ${e}`);typeof expect<"u"&&expect().nothing()}function _u(n,e,t){return!isFinite(n)&&!isFinite(e)?!0:!(isNaN(n)||isNaN(e)||Math.abs(n-e)>t)}function Ik(n,e,t){for(let s=0;s<n.length;s++)if(n[s]<e||n[s]>t)throw new Error(`Value out of range:${n[s]} low: ${e}, high: ${t}`)}function Ck(n,e){const t=new Float32Array(n),s=new Float32Array(e);if(t.length!==s.length)throw new Error(`Expected ArrayBuffer to be of length ${s.length}, but it was ${t.length}`);for(let r=0;r<s.length;r++)if(t[r]!==s[r])throw new Error(`Expected ArrayBuffer value at ${r} to be ${s[r]} but got ${t[r]} instead`)}function Ng(n){for(let e=0;e<n.length;e++){const t=n[e];Array.isArray(t)?Ng(t):n[e]=Vs(t)}return n}function Ok(n){const e=document.createElement("video");return"playsInline"in e&&(e.playsInline=!0),e.muted=!0,e.loop=!0,e.style.position="fixed",e.style.left="0px",e.style.top="0px",e.preload="auto",e.appendChild(n),new Promise(t=>{e.addEventListener("loadeddata",s=>t(e)),e.load()})}async function jk(n){await n.play(),"requestVideoFrameCallback"in n&&await new Promise(e=>{n.requestVideoFrameCallback(e)})}const Dk=Object.freeze(Object.defineProperty({__proto__:null,TEST_EPSILON_FLOAT16:xg,createVideoElement:Ok,encodeStrings:Ng,expectArrayBuffersEqual:Ck,expectArraysClose:Ek,expectArraysEqual:Ak,expectNumbersClose:$k,expectPromiseToFail:Tk,expectValuesInRange:Ik,play:jk,testEpsilon:Nu},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class ku{constructor(e,t,s,r,a){this.mean=e,this.stdDev=t,this.dtype=s,this.nextVal=NaN,this.truncated=r,this.truncated&&(this.upper=this.mean+this.stdDev*2,this.lower=this.mean-this.stdDev*2);const o=a||Math.random();this.random=xu.alea(o.toString())}nextValue(){if(!isNaN(this.nextVal)){const r=this.nextVal;return this.nextVal=NaN,r}let e,t,s=!1;for(;!s;){let r,a,o;do r=2*this.random()-1,a=2*this.random()-1,o=r*r+a*a;while(o>=1||o===0);const i=Math.sqrt(-2*Math.log(o)/o);e=this.mean+this.stdDev*r*i,t=this.mean+this.stdDev*a*i,(!this.truncated||this.isValidTruncated(e))&&(s=!0)}return(!this.truncated||this.isValidTruncated(t))&&(this.nextVal=this.convertValue(t)),this.convertValue(e)}convertValue(e){return this.dtype==null||this.dtype==="float32"?e:Math.round(e)}isValidTruncated(e){return e<=this.upper&&e>=this.lower}}class Rk{constructor(e,t,s,r){this.alpha=e,this.beta=1/t,this.dtype=s;const a=r||Math.random();this.randu=xu.alea(a.toString()),this.randn=new ku(0,1,s,!1,this.randu()),e<1?this.d=e+2/3:this.d=e-1/3,this.c=1/Math.sqrt(9*this.d)}nextValue(){let e,t,s,r,a,o;for(;;){do r=this.randn.nextValue(),o=1+this.c*r;while(o<=0);if(o*=o*o,e=r*r,t=1-.331*e*e,s=.5*e+this.d*(1-o+Math.log(o)),a=this.randu(),a<t||Math.log(a)<s)break}return o=1/this.beta*this.d*o,this.alpha<1&&(o*=Math.pow(this.randu(),1/this.alpha)),this.convertValue(o)}convertValue(e){return this.dtype==="float32"?e:Math.round(e)}}class Fk{constructor(e=0,t=1,s,r){if(this.canReturnFloat=()=>this.dtype==null||this.dtype==="float32",this.min=e,this.range=t-e,this.dtype=s,r==null&&(r=Math.random()),typeof r=="number"&&(r=r.toString()),!this.canReturnFloat()&&this.range<=1)throw new Error(`The difference between ${e} - ${t} <= 1 and dtype is not float`);this.random=xu.alea(r)}convertValue(e){return this.canReturnFloat()?e:Math.round(e)}nextValue(){return this.convertValue(this.min+this.range*this.random())}}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Pk(n,e,t=1,s="float32",r){if(At(n),t==null&&(t=1),s==null&&(s="float32"),s!=="float32"&&s!=="int32")throw new Error(`Unsupported data type ${s}`);const a=new Rk(e,t,s,r),o=rn(n,s);for(let i=0;i<o.values.length;i++)o.values[i]=a.nextValue();return o.toTensor()}const _g=R({randomGamma_:Pk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Mk(n,e=0,t=1,s,r){if(At(n),s!=null&&s==="bool")throw new Error(`Unsupported data type ${s}`);const a=new ku(e,t,s,!1,r),o=rn(n,s);for(let i=0;i<o.values.length;i++)o.values[i]=a.nextValue();return o.toTensor()}const Su=R({randomNormal_:Mk});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function zk(n,e,t){if(e!=null&&e==="bool")throw new Error(`Unsupported data type ${e}`);return Su(n,0,1,e,t)}const kg=R({randomStandardNormal_:zk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Lk(n,e=0,t=1,s="float32",r){At(n);const a=rn(n,s),o=new Fk(e,t,null,r);for(let i=0;i<a.values.length;i++)a.values[i]=o.nextValue();return a.toTensor()}const Za=R({randomUniform_:Lk});/**
 * @license
 * Copyright 2023 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Bk(n,e,t,s){return Za(n,e,t,"int32",s)}const Sg=R({randomUniformInt_:Bk});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Qr(n,e,t=1,s="float32"){if(t===0)throw new Error("Cannot have a step of zero");const r={start:n,stop:e,step:t,dtype:s};return P.runKernel(wf,{},r)}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Uk(n){const t={input:A(n,"input","real")};return P.runKernel(xf,t)}const es=R({real_:Uk});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Vk(n){const t={x:A(n,"x","reciprocal")};return P.runKernel(Nf,t)}const Eg=R({reciprocal_:Vk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Wk(n){const t={x:A(n,"x","relu")};return P.runKernel(_f,t)}const Js=R({relu_:Wk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function qk(n){const t={x:A(n,"x","relu6")};return P.runKernel(Tf,t)}const Eu=R({relu6_:qk});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Gk(n,e){const s={x:A(n,"x","reverse")},r={dims:e};return P.runKernel(Af,s,r)}const Yn=R({reverse_:Gk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Hk(n){const e=A(n,"x","reverse");return O(e.rank===1,()=>`Error in reverse1D: x must be rank 1 but got rank ${e.rank}.`),Yn(e,0)}const Tg=R({reverse1d_:Hk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Kk(n,e){const t=A(n,"x","reverse");return O(t.rank===2,()=>`Error in reverse2D: x must be rank 2 but got rank ${t.rank}.`),Yn(t,e)}const Ag=R({reverse2d_:Kk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Xk(n,e){const t=A(n,"x","reverse");return O(t.rank===3,()=>`Error in reverse3D: x must be rank 3 but got rank ${t.rank}.`),Yn(t,e)}const $g=R({reverse3d_:Xk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Yk(n,e){const t=A(n,"x","reverse");return O(t.rank===4,()=>`Error in reverse4D: x must be rank 4 but got rank ${t.rank}.`),Yn(t,e)}const Ig=R({reverse4d_:Yk});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Zk(n){const t={x:A(n,"x","round")};return P.runKernel($f,t)}const Tu=R({round_:Zk});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Jk(n){const t={x:A(n,"x","rsqrt","float32")};return P.runKernel(If,t)}const Cg=R({rsqrt_:Jk});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Qk(n){const t={x:A(n,"x","selu")};return P.runKernel(Rf,t)}const Og=R({selu_:Qk});function eS(n,e,t,s,r,a=[1,1],o="NHWC"){const i=A(n,"x","separableConv2d"),u=A(e,"depthwiseFilter","separableConv2d"),l=A(t,"pointwiseFilter","separableConv2d");let f=i,g=!1;if(i.rank===3&&(g=!0,f=ne(i,[1,i.shape[0],i.shape[1],i.shape[2]])),o==="NCHW")throw new Error("separableConv2d currently does not support dataFormat NCHW; only NHWC is supported");O(f.rank===4,()=>`Error in separableConv2d: input must be rank 4, but got rank ${f.rank}.`),O(u.rank===4,()=>`Error in separableConv2d: depthwise filter must be rank 4, but got rank ${u.rank}.`),O(l.rank===4,()=>`Error in separableConv2d: pointwise filter must be rank 4, but got rank ${u.rank}.`),O(l.shape[0]===1,()=>`Error in separableConv2d: the first dimension of pointwise filter  must be 1, but got ${l.shape[0]}.`),O(l.shape[1]===1,()=>`Error in separableConv2d: the second dimension of pointwise filter must be 1, but got ${l.shape[1]}.`);const b=u.shape[2],N=u.shape[3];O(l.shape[2]===b*N,()=>`Error in separableConv2d: the third dimension of pointwise filter must be ${b*N}, but got ${l.shape[2]}.`);const E=Ha(f,u,s,r,o,a),T=Hs(E,l,1,"valid",o);return g?ne(T,[T.shape[1],T.shape[2],T.shape[3]]):T}const jg=R({separableConv2d_:eS});/**
 * @license
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function tS(n,e){const t=A(n,"x","setdiff1d"),s=A(e,"y","setdiff1d");O(t.dtype===s.dtype,()=>`x and y should have the same dtype, but got x (${t.dtype}) and y (${s.dtype}).`),O(t.rank===1,()=>`x should be 1D tensor, but got x (${t.shape}).`),O(s.rank===1,()=>`y should be 1D tensor, but got y (${s.shape}).`);const r=await t.data(),a=await s.data(),o=new Set(a);let i=0;for(let f=0;f<r.length;f++)o.has(r[f])||i++;const u=new Ia([i],t.dtype),l=new Ia([i],"int32");for(let f=0,g=0;f<r.length;f++)o.has(r[f])||(u.values[g]=r[f],l.values[g]=f,g++);return[u.toTensor(),l.toTensor()]}const Dg=tS;/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function nS(n){const t={x:A(n,"x","sign")};return P.runKernel(zf,t)}const Rg=R({sign_:nS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function rS(n){const t={x:A(n,"x","sin","float32")};return P.runKernel(Pf,t)}const Fg=R({sin_:rS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function sS(n){const t={x:A(n,"x","sinh")};return P.runKernel(Mf,t)}const Pg=R({sinh_:sS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function aS(n,e,t){const s=A(n,"x","slice1d");return O(s.rank===1,()=>`slice1d expects a rank-1 tensor, but got a rank-${s.rank} tensor`),Ie(s,[e],[t])}const Mg=R({slice1d_:aS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function oS(n,e,t){const s=A(n,"x","slice2d");return O(s.rank===2,()=>`slice2d expects a rank-2 tensor, but got a rank-${s.rank} tensor`),Ie(s,e,t)}const zg=R({slice2d_:oS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function iS(n,e,t){const s=A(n,"x","slice3d");return O(s.rank===3,()=>`slice3d expects a rank-3 tensor, but got a rank-${s.rank} tensor`),Ie(s,e,t)}const Lg=R({slice3d_:iS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function uS(n,e,t){const s=A(n,"x","slice4d");return O(s.rank===4,()=>`slice4d expects a rank-4 tensor, but got a rank-${s.rank} tensor`),Ie(s,e,t)}const Bg=R({slice4d_:uS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function cS(n,e=-1){const t=A(n,"logits","softmax","float32");if(e===-1&&(e=t.rank-1),e!==t.rank-1)throw Error(`Softmax along a non-last dimension is not yet supported. Logits was rank ${t.rank} and dim was ${e}`);const s={logits:t},r={dim:e};return P.runKernel(Gf,s,r)}const Au=R({softmax_:cS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function lS(n){O(n.dtype==="complex64",()=>`The dtype for tf.spectral.fft() must be complex64 but got ${n.dtype}.`);const e={input:n};return P.runKernel(xd,e)}const Ja=R({fft_:lS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function hS(n){O(n.dtype==="complex64",()=>`The dtype for tf.spectral.ifft() must be complex64 but got ${n.dtype}.`);const e={input:n};return P.runKernel(Cd,e)}const Ms=R({ifft_:hS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function dS(n){const e=n.shape[n.shape.length-1],t=n.size/e;let s;if(e<=2){const r=ne(n,[t,e]);s=Ms(r)}else{const r=[t,2*(e-1)],a=ne(es(n),[t,e]),o=ne(Zs(n),[t,e]),i=Yn(Ie(a,[0,1],[t,e-2]),1),u=ie(Yn(Ie(o,[0,1],[t,e-2]),1),_e(-1)),l=it([a,i],1),f=it([o,u],1),g=ne(Nn(l,f),[r[0],r[1]]);s=Ms(g)}if(s=es(s),n.rank===3&&n.shape[0]!==0){const r=s,a=n.shape[0];s=ne(s,[a,s.shape[0]/a,s.shape[1]]),r.dispose()}return s}const $u=R({irfft_:dS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function fS(n,e,t=0){const r={x:A(n,"x","split")},a={numOrSizeSplits:e,axis:t};return P.runKernel(qf,r,a)}const ts=R({split_:fS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function pS(n,e){O(n.dtype==="float32",()=>`The dtype for rfft() must be real value but got ${n.dtype}`);let t=n.shape[n.shape.length-1];const s=n.size/t;let r;if(e!=null&&e<t){const E=n.shape.map(T=>0),I=n.shape.map(T=>T);I[n.shape.length-1]=e,r=Ie(n,E,I),t=e}else if(e!=null&&e>t){const E=n.shape.map(I=>I);E[n.shape.length-1]=e-t,r=it([n,Xn(E)],n.shape.length-1),t=e}else r=n;const a=Tt(r),o=ne(Nn(r,a),[s,t]),i=Ja(o),u=Math.floor(t/2)+1,l=es(i),f=Zs(i),g=ts(l,[u,t-u],l.shape.length-1),b=ts(f,[u,t-u],f.shape.length-1),N=r.shape.slice();return N[r.shape.length-1]=u,ne(Nn(g[0],b[0]),N)}const Qa=R({rfft_:pS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function mS(n,e){let t=A(n,"a","squaredDifference"),s=A(e,"b","squaredDifference");[t,s]=We(t,s),Ge(t.shape,s.shape);const r={a:t,b:s},a={};return P.runKernel(Jf,r,a)}const Iu=R({squaredDifference_:mS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function gS(n,e){const t=A(n,"x","squeeze","string_or_numeric");return ne(t,mh(t.shape,e).newShape)}const Qs=R({squeeze_:gS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function yS(n,e=0){const t=Cs(n,"tensors","stack","string_or_numeric");O(t.length>=1,()=>"Pass at least one tensor to tf.stack"),t.length>0&&O(e<=t[0].rank,()=>"Axis must be <= rank of the tensor");const s=t,r={axis:e};return P.runKernel(df,s,r)}const on=R({stack_:yS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function bS(n,e=0){const s={x:A(n,"x","step")},r={alpha:e};return P.runKernel(fp,s,r)}const Cu=R({step_:bS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function vS(n,e,t,s,r=0,a=0,o=0,i=0,u=0){const f={x:A(n,"x","stridedSlice","string_or_numeric")},g={begin:e,end:t,strides:s,beginMask:r,endMask:a,ellipsisMask:o,newAxisMask:i,shrinkAxisMask:u};return P.runKernel(ep,f,g)}const Ug=R({stridedSlice_:vS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function wS(n){const t={x:A(n,"x","tan","float32")};return P.runKernel(ap,t)}const Vg=R({tan_:wS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Ct(n,e){Sr(n);const t=nn(n,e);if(t.length!==1)throw new Error("tensor1d() requires values to be a flat/TypedArray");return Zn(n,null,t,e)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Vr(n,e,t){if(Sr(n),e!=null&&e.length!==2)throw new Error("tensor2d() requires shape to have two numbers");const s=nn(n,t);if(s.length!==2&&s.length!==1)throw new Error("tensor2d() requires values to be number[][] or flat/TypedArray");if(s.length===1&&e==null)throw new Error("tensor2d() requires shape to be provided when `values` are a flat/TypedArray");return Zn(n,e,s,t)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Ou(n,e,t){if(Sr(n),e!=null&&e.length!==3)throw new Error("tensor3d() requires shape to have three numbers");const s=nn(n,t);if(s.length!==3&&s.length!==1)throw new Error("tensor3d() requires values to be number[][][] or flat/TypedArray");if(s.length===1&&e==null)throw new Error("tensor3d() requires shape to be provided when `values` are a flat array");return Zn(n,e,s,t)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Wg(n,e,t){if(Sr(n),e!=null&&e.length!==4)throw new Error("tensor4d() requires shape to have four numbers");const s=nn(n,t);if(s.length!==4&&s.length!==1)throw new Error("tensor4d() requires values to be number[][][][] or flat/TypedArray");if(s.length===1&&e==null)throw new Error("tensor4d() requires shape to be provided when `values` are a flat array");return Zn(n,e,s,t)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function qg(n,e,t){if(Sr(n),e!=null&&e.length!==5)throw new Error("tensor5d() requires shape to have five numbers");const s=nn(n,t);if(s.length!==5&&s.length!==1)throw new Error("tensor5d() requires values to be number[][][][][] or flat/TypedArray");if(s.length===1&&e==null)throw new Error("tensor5d() requires shape to be provided when `values` are a flat array");return Zn(n,e,s,t)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Gg(n,e,t){if(Sr(n),e!=null&&e.length!==6)throw new Error("tensor6d() requires shape to have six numbers");const s=nn(n,t);if(s.length!==6&&s.length!==1)throw new Error("tensor6d() requires values to be number[][][][][][] or flat/TypedArray");if(s.length===1&&e==null)throw new Error("tensor6d() requires shape to be provided when `values` are a flat array");return e=e||s,Zn(n,e,s,t)}function ju(n,e,t){const s=e.rank>1?e.shape[e.rank-1]:1,r=e.rank>1?e.rank-1:1,a=`Must have updates.shape = indices.shape[:batchDim] + shape[sliceDim:], got updates.shape: ${t.shape}, indices.shape: ${e.shape}, shape: ${n}, sliceDim: ${s}, and batchDim: ${r}.`;if(t.rank<r)throw new Error(a+` update.rank < ${r}. `);if(n.length<s+(t.rank-r))throw new Error(a+` Output shape length < ${s+(t.rank-r)}`);if(t.rank!==r+n.length-s)throw new Error(a+` update.rank != ${r+n.length-s}`);for(let o=0;o<r;++o)if(t.shape[o]!==e.shape[o])throw new Error(a+` updates.shape[${o}] (${t.shape[o]}) != indices.shape[${o}] (${e.shape[o]}).`);for(let o=0;o<t.rank-r;++o)if(t.shape[o+r]!==n[o+s])throw new Error(a+` updates.shape[${o+r}] (${t.shape[o+r]}) != shape[${o+r}] (${n[o+r]})`)}function eo(n,e,t){if(e.rank<1)throw new Error(`tf.scatterND() expects the indices to be rank 1 or higher, but the rank was ${e.rank}.`);if(n.rank<1)throw new Error(`tf.scatterND() expects the updates to be rank 1 or higher, but the rank was ${n.rank}.`);if(e.dtype!=="int32")throw new Error(`The dtype of 'indices' should be int32, but got dtype: ${e.dtype}`);if(t.length<1)throw new Error(`Output rank must be greater or equal to 1, but got shape: ${t}`);if(t.length===0){if(e.size===0)throw new Error(`Indices specified for empty output. indices shape: ${e.shape}`);if(n.size===0)throw new Error(`Updates specified for empty output. updates shape: ${n.shape}`)}ju(t,e,n)}function Hg(n,e,t){const s=e.shape.length,r=s>1?e.shape[s-1]:1,a=t.length;let o=1;for(let g=r;g<a;++g)o*=t[g];const i=r<1?1:r,u=Ce(e.shape)/i,l=[...rs(t.slice(0,r)),1],f=Ce(t);return{sliceRank:r,numUpdates:u,sliceSize:o,strides:l,outputSize:f}}const xS=Object.freeze(Object.defineProperty({__proto__:null,calculateShapes:Hg,validateInput:eo,validateUpdateShape:ju},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function NS(n,e,t){const s=A(n,"tensor","tensorScatterupdate"),r=A(e,"indices","tensorScatterupdate","int32"),a=A(t,"updates","tensorScatterupdate");if(eo(a,r,s.shape),s.dtype!==a.dtype)throw new Error(`tensor and updates must have the same dtype, instead they are ${s.dtype} and ${a.dtype}.`);const o={tensor:s,indices:r,updates:a},i={};return P.runKernel(Of,o,i)}const Kg=R({tensorScatterUpdate_:NS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function _S(n,e=1,t=!0){const s=A(n,"x","topk");if(s.rank===0)throw new Error("topk() expects the input to be of rank 1 or higher");const r=s.shape[s.shape.length-1];if(e<0)throw new Error(`'k' passed to topk() must be >= 0 but got ${e}`);if(e>r)throw new Error(`'k' passed to topk() must be <= the last dimension (${r}) but got ${e}`);const a={x:s},o={k:e,sorted:t},[i,u]=P.runKernel(ip,a,o);return{values:i,indices:u}}const Xg=R({topk_:_S});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function kS(n,e=0,t=1,s,r){if(At(n),s!=null&&s==="bool")throw new Error("Unsupported data type $ { dtype }");const a=new ku(e,t,s,!0,r),o=rn(n,s);for(let i=0;i<o.values.length;i++)o.values[i]=a.nextValue();return o.toTensor()}const Yg=R({truncatedNormal_:kS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function SS(n,e=0){const t=A(n,"x","unique","string_or_numeric");O(t.rank>0,()=>"The input tensor must be at least 1D");const s={x:t},r={axis:e},[a,o]=P.runKernel(cp,s,r);return{values:a,indices:o}}const Zg=R({unique_:SS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ES(n,e,t){const s=A(n,"x","unsortedSegmentSum"),r=A(e,"segmentIds","unsortedSegmentSum","int32");O(Hr(t),()=>"numSegments must be of dtype int");const a={x:s,segmentIds:r},o={numSegments:t};return P.runKernel(hp,a,o)}const Jg=R({unsortedSegmentSum_:ES});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function TS(n,e=0){const t=A(n,"x","unstack","string_or_numeric");O(e>=-t.shape.length&&e<t.shape.length,()=>`Axis = ${e} is not in [-${t.shape.length}, ${t.shape.length})`);const s={value:t},r={axis:e};return P.runKernel(lp,s,r)}const Jn=R({unstack_:TS});/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Qg(n,e){return Ya(n,e,"right")}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function e0(n,e=!0,t,s){return P.makeVariable(n,e,t,s)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function t0(n,e){const t=[];for(let a=0;a<e.length;a++)e[a]&&t.push(a);const s=rn(n,"int32"),r=rn([t.length,n.length],"int32");for(let a=0;a<t.length;a++){const o=s.indexToLoc(t[a]),i=a*n.length;r.values.set(o,i)}return r.toTensor()}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function AS(n){const e=A(n,"condition","whereAsync","bool"),t=await e.data(),s=t0(e.shape,t);return n!==e&&e.dispose(),s}const Du=AS;/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function $S(n,e,t){const s=A(n,"tensor","boolMask"),r=A(e,"mask","boolMask","bool"),a=t??0,o=r.rank,i=s.shape;O(o>0,()=>"mask cannot be scalar"),mt(i.slice(a,a+o),r.shape,"mask's shape must match the first K dimensions of tensor's shape,");let u=1;for(let I=a;I<a+o;I++)u*=i[I];const l=i.slice(0,a).concat([u],i.slice(a+o)),f=ne(s,l),g=ne(r,[-1]),b=await Du(g),N=Qs(b,[1]),E=nu(f,N,a);return n!==s&&s.dispose(),e!==r&&r.dispose(),N.dispose(),f.dispose(),g.dispose(),b.dispose(),E}const n0=$S;/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function IS(n,e,t){const s=A(n,"x","transpose");if(e==null&&(e=s.shape.map((o,i)=>i).reverse()),O(s.rank===e.length,()=>`Error in transpose: rank of input ${s.rank} must match length of perm ${e}.`),e.forEach(o=>{O(o>=0&&o<s.rank,()=>`All entries in 'perm' must be between 0 and ${s.rank-1} but got ${e}`)}),s.rank<=1)return s.clone();const r={x:s},a={perm:e};return s.dtype==="complex64"?Se(()=>{let o=es(s),i=Zs(s);return o=P.runKernel(ba,{x:o},a),i=P.runKernel(ba,{x:i},a),t&&(i=qt(i)),Nn(o,i)}):P.runKernel(ba,r,a)}const zs=R({transpose_:IS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function CS(n,e,t,s,r=!0){const a=A(n,"v","movingAverage"),o=A(e,"x","movingAverage"),i=A(t,"decay","movingAverage");$p(a,o),O(Gt(a.shape,o.shape),()=>"Shape mismatch in v and x");const u=_e(1),l=ve(u,i);let f=ie(ve(o,a),l);if(r){O(s!=null,()=>"When using zeroDebias: true, step is required.");const g=A(s,"step","movingAverage");f=Fe(f,ve(u,Zr(i,g)))}return pe(a,f)}const r0=R({movingAverage_:CS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function OS(n,e,t){At(t);const s=A(n,"indices","scatterND","int32"),r=A(e,"updates","scatterND");eo(r,s,t);const a={indices:s,updates:r},o={shape:t};return P.runKernel(Cf,a,o)}const s0=R({scatterND_:OS});function jS(n,e,t,s){if(n.dtype!=="int32")throw new Error(`tf.sparseToDense() expects the indices to be int32 type, but the dtype was ${n.dtype}.`);if(n.rank>2)throw new Error(`sparseIndices should be a scalar, vector, or matrix, but got shape ${n.shape}.`);const r=n.rank>0?n.shape[0]:1,a=n.rank>1?n.shape[1]:1;if(t.length!==a)throw new Error(`outputShape has incorrect number of elements:, ${t.length}, should be: ${a}.`);const o=e.size;if(!(e.rank===0||e.rank===1&&o===r))throw new Error(`sparseValues has incorrect shape ${e.shape}, should be [] or [${r}]`);if(e.dtype!==s.dtype)throw new Error("sparseValues.dtype must match defaultValues.dtype")}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function DS(n,e,t,s=0){At(t);const r=A(n,"sparseIndices","sparseToDense","int32"),a=A(e,"sparseValues","sparseToDense","string_or_numeric"),o=A(s,"defaultValue","sparseToDense",a.dtype);jS(r,a,t,o);const i={sparseIndices:r,sparseValues:a,defaultValue:o},u={outputShape:t};return P.runKernel(Zf,i,u)}const a0=R({sparseToDense_:DS});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function RS(n,e){const t=A(e,"indices","gatherND","int32"),r={params:A(n,"x","gatherND","string_or_numeric"),indices:t};return P.runKernel(Ad,r)}const o0=R({gatherND_:RS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function FS(n,e){if(e==null)return n.shape.slice();if(Gt(n.shape,e))return e;if(n.shape.length===e.length){const t=[];for(let s=0;s<n.shape.length;s++)e[s]==null&&n.shape[s]!=null?t.push(n.shape[s]):t.push(e[s]);return t}return e}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function PS(n,e,t,s){const r=A(n,"x","dropout");if(O(r.dtype==="float32",()=>`x has to be a floating point tensor since it's going to be scaled, but got a ${r.dtype} tensor instead.`),O(e>=0&&e<1,()=>`rate must be a float in the range [0, 1), but got ${e}.`),e===0)return n instanceof Ve?r.clone():r;const a=FS(r,t),o=1-e,i=Fe(tu(pe(Za(a,0,1,"float32",s),o)),o);return ie(r,i)}const i0=R({dropout_:PS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Ru(n){return Math.floor(Math.pow(2,Math.ceil(Math.log(n)/Math.log(2))))}function to(n,e,t){const s=1-n%2,r=new Float32Array(n);for(let a=0;a<n;++a){const o=2*Math.PI*a/(n+s-1);r[a]=e-t*Math.cos(o)}return Ct(r,"float32")}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function MS(n,e,t=1){const s=A(n,"predictions","inTopK"),r=A(e,"targets","inTopK");O(s.rank>1,()=>`inTopK() expects the predictions to be of rank 2 or higher, but got ${s.rank}`),O(s.rank-1===r.rank,()=>`predictions rank should be 1 larger than targets rank, but got predictions rank ${s.rank} and targets rank ${r.rank}`),mt(s.shape.slice(0,s.shape.length-1),r.shape,"predictions's shape should be align with the targets' shape, except the last dimension.");const a=s.shape[s.shape.length-1];O(t>0&&t<=a,()=>`'k' passed to inTopK() must be > 0 && <= the predictions last dimension (${a}), but got ${t}`);const o=await s.data(),i=await r.data(),[u,l]=[o.length/a,a],f=gh("bool",u);for(let g=0;g<u;g++){const b=g*l,N=o.subarray(b,b+l),E=[];for(let I=0;I<N.length;I++)E.push({value:N[I],index:I});E.sort((I,T)=>T.value-I.value),f[g]=0;for(let I=0;I<t;I++)if(E[I].index===i[g]){f[g]=1;break}}return n!==s&&s.dispose(),e!==r&&r.dispose(),Wt(f,r.shape,"bool")}const u0=MS;/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function zS(n,e,t,s,r,a="NHWC",o){let i=n;n.rank===3&&(i=ne(n,[1,n.shape[0],n.shape[1],n.shape[2]]));let u=e;u.rank===3&&(u=ne(e,[1,e.shape[0],e.shape[1],e.shape[2]])),O(i.rank===4,()=>`Error in conv2dDerFilter: input must be rank 4, but got shape ${i.shape}.`),O(u.rank===4,()=>`Error in conv2dDerFilter: dy must be rank 4, but got shape ${u.shape}.`),O(t.length===4,()=>`Error in conv2dDerFilter: filterShape must be length 4, but got ${t}.`);const l=a==="NHWC"?i.shape[3]:i.shape[1],f=a==="NHWC"?u.shape[3]:u.shape[1];O(l===t[2],()=>`Error in conv2dDerFilter: depth of input ${l}) must match input depth in filter (${t[2]}.`),O(f===t[3],()=>`Error in conv2dDerFilter: depth of dy (${f}) must match output depth for filter (${t[3]}).`),Mt("conv2dDerFilter",r,o);const g={x:i,dy:u},b={strides:s,pad:r,dataFormat:a,dimRoundingMode:o,filterShape:t};return P.runKernel(Zh,g,b)}const LS=R({conv2DBackpropFilter_:zS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function no(n,e,t){if(t==null||t==="linear")return n;if(t==="relu")return ie(n,Cu(e));throw new Error(`Cannot compute gradient for fused activation ${t}.`)}function ro(n,e){let t=e;const s=Yi(n.shape,e.shape);return s.length>0&&(t=Re(t,s)),ne(t,n.shape)}function so(n,e,t,s){if(e==="linear")return n;if(e==="relu")return Js(n);if(e==="elu")return Ji(n);if(e==="relu6")return Eu(n);if(e==="prelu")return pu(n,t);if(e==="leakyrelu")return su(n,s);if(e==="sigmoid")return mr(n);throw new Error(`Unknown fused activation ${e}.`)}const ao=(n,e)=>!(n>0)||e==="linear";/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function BS({x:n,filter:e,strides:t,pad:s,dataFormat:r="NHWC",dilations:a=[1,1],dimRoundingMode:o,bias:i,activation:u="linear",preluActivationWeights:l,leakyreluAlpha:f}){if(u=u||"linear",ao(P.state.gradientDepth,u)===!1){O(r==="NHWC",()=>`Error in fused conv2d: got dataFormat of ${r} but only NHWC is currently supported for the case of gradient depth is 0 and the activation is not linear.`);let G=Hs(n,e,t,s,r,a,o);return i!=null&&(G=pe(G,i)),so(G,u,l,f)}const g=A(n,"x","conv2d","float32"),b=A(e,"filter","conv2d","float32");let N=g,E=!1;g.rank===3&&(E=!0,N=ne(g,[1,g.shape[0],g.shape[1],g.shape[2]])),O(N.rank===4,()=>`Error in fused conv2d: input must be rank 4, but got rank ${N.rank}.`),O(b.rank===4,()=>`Error in fused conv2d: filter must be rank 4, but got rank ${b.rank}.`),Mt("fused conv2d",s,o);const I=r==="NHWC"?N.shape[3]:N.shape[1];O(b.shape[2]===I,()=>`Error in conv2d: depth of input (${I}) must match input depth for filter ${b.shape[2]}.`),O(_n(t,a),()=>`Error in conv2D: Either strides or dilations must be 1. Got strides ${t} and dilations '${a}'`);const T=qs(N.shape,b.shape,t,a,s,o);let F;i!=null&&(F=A(i,"bias","fused conv2d"),[F]=We(F,g),r==="NHWC"?Ge(T.outShape,F.shape):(O(F.shape.length<=1,()=>`Error in fused conv2d: only supports scalar or 1-D Tensor bias for NCHW format but got the bias of rank-${F.shape.length}.`),O(F.shape.length===0||F.shape[0]===T.outChannels||F.shape[0]===1,()=>`Error in fused conv2d: bias shape (${F.shape}) is not compatible with the number of output channels (${T.outChannels})`)));let M;if(l!=null){const G=l.shape;if(O(G.length<=1||G.length===3,()=>`Error in fused conv2d: only supports scalar, 1-D Tensor or 3-D Tensor PReLU activation weights but got a tensor of rank-${G.length}.`),G.length===1)O(G[0]===1||G[0]===T.outChannels,()=>`Error in fused conv2d: PReLU activation weights (${G}) is not compatible with the number of output channels (${T.outChannels}).`);else if(G.length===3)try{Ge(G,T.outShape)}catch{const re=`Error in fused conv2d: PReLU activation weights (${G}) is not compatible with the output shape of the conv2d (${T.outShape}).`;throw Error(re)}M=A(l,"prelu weights","fused conv2d")}const D=(G,ee)=>{O(r==="NHWC",()=>`Error in gradient of fused conv2D: got dataFormat of ${r} but only NHWC is currently supported.`);const[re,Z,se,V]=ee,Y=no(G,se,u);O(Ds(a),()=>`Error in gradient of fused conv2D: dilation rates greater than 1 are not yet supported in gradients. Got dilations '${a}'`);const q=_m(Z.shape,Y,re,t,s),H=LS(Z,Y,re.shape,t,s),ae=[q,H];if(V!=null){const te=ro(V,Y);ae.push(te)}return ae},C={x:N,filter:b,bias:F,preluActivationWeights:M},U={strides:t,pad:s,dataFormat:r,dilations:a,dimRoundingMode:o,activation:u,leakyreluAlpha:f};return i==null?an((ee,re,Z)=>{let se=P.runKernel(Mo,C,U);return Z([re,ee,se]),E&&(se=ne(se,[se.shape[1],se.shape[2],se.shape[3]])),{value:se,gradFunc:D}})(N,b):an((ee,re,Z,se)=>{let V=P.runKernel(Mo,C,U);return se([re,ee,V,Z]),E&&(V=ne(V,[V.shape[1],V.shape[2],V.shape[3]])),{value:V,gradFunc:D}})(N,b,F)}const US=R({fusedConv2d_:BS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function VS(n,e,t,s,r,a=[1,1],o){let i=n;n.rank===3&&(i=ne(n,[1,n.shape[0],n.shape[1],n.shape[2]]));let u=e;u.rank===3&&(u=ne(e,[1,e.shape[0],e.shape[1],e.shape[2]]));const l={x:i,dy:u},f={strides:s,pad:r,dimRoundingMode:o,dilations:a,filterShape:t};return P.runKernel(cd,l,f)}const WS=R({depthwiseConv2dNativeBackpropFilter_:VS});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function qS(n,e,t,s,r,a=[1,1],o){let i=e,u=!1;e.rank===3&&(u=!0,i=ne(e,[1,e.shape[0],e.shape[1],e.shape[2]]));const l={dy:i,filter:t},f={strides:s,pad:r,dimRoundingMode:o,dilations:a,inputShape:n},g=P.runKernel(ld,l,f);return u?ne(g,[g.shape[1],g.shape[2],g.shape[3]]):g}const GS=R({depthwiseConv2dNativeBackpropInput_:qS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function HS({x:n,filter:e,strides:t,pad:s,dataFormat:r="NHWC",dilations:a=[1,1],dimRoundingMode:o,bias:i,activation:u="linear",preluActivationWeights:l,leakyreluAlpha:f}){if(ao(P.state.gradientDepth,u)===!1){let U=Ha(n,e,t,s,r,a,o);return i!=null&&(U=pe(U,i)),so(U,u,l,f)}const g=A(n,"x","depthwiseConv2d","float32"),b=A(e,"filter","depthwiseConv2d","float32");let N=g,E=!1;g.rank===3&&(E=!0,N=ne(g,[1,g.shape[0],g.shape[1],g.shape[2]])),O(N.rank===4,()=>`Error in fused depthwiseConv2d: input must be rank 4, but got rank ${N.rank}.`),O(b.rank===4,()=>`Error in fused depthwiseConv2d: filter must be rank 4, but got rank ${b.rank}.`),O(N.shape[3]===b.shape[2],()=>`Error in fused depthwiseConv2d: number of input channels (${N.shape[3]}) must match the inChannels dimension in filter ${b.shape[2]}.`),a==null&&(a=[1,1]),O(_n(t,a),()=>`Error in fused depthwiseConv2d: Either strides or dilations must be 1. Got strides ${t} and dilations '${a}'`),Mt("fused depthwiseConv2d",s,o);const I=qs(N.shape,b.shape,t,a,s,o,!0);let T;i!=null&&(T=A(i,"bias","fused conv2d"),[T]=We(T,g),Ge(I.outShape,T.shape));let F;l!=null&&(F=A(l,"prelu weights","fused depthwiseConv2d"));const M=(U,G)=>{O(Ds(a),()=>`Error in gradient of fused depthwiseConv2d: dilation rates greater than 1 are not yet supported. Got dilations '${a}'`);const[ee,re,Z,se]=G,V=no(U,Z,u),Y=GS(re.shape,V,ee,t,s,a,o),q=WS(re,V,ee.shape,t,s,a,o);if(se!=null){const H=ro(T,V);return[Y,q,H]}return[Y,q]},D={x:N,filter:b,bias:T,preluActivationWeights:F},C={strides:t,pad:s,dataFormat:r,dilations:a,dimRoundingMode:o,activation:u,leakyreluAlpha:f};return i==null?an((G,ee,re)=>{let Z=P.runKernel(zo,D,C);return re([ee,G,Z]),E&&(Z=ne(Z,[Z.shape[1],Z.shape[2],Z.shape[3]])),{value:Z,gradFunc:M}})(N,b):an((G,ee,re,Z)=>{let se=P.runKernel(zo,D,C);return Z([ee,G,se,re]),E&&(se=ne(se,[se.shape[1],se.shape[2],se.shape[3]])),{value:se,gradFunc:M}})(N,b,T)}const KS=R({fusedDepthwiseConv2d_:HS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function XS({a:n,b:e,transposeA:t=!1,transposeB:s=!1,bias:r,activation:a="linear",preluActivationWeights:o,leakyreluAlpha:i=.2}){if(ao(P.state.gradientDepth,a)===!1){let V=Ae(n,e,t,s);return r!=null&&(V=pe(V,r)),so(V,a,o,i)}let u=A(n,"a","fused matMul"),l=A(e,"b","fused matMul");[u,l]=We(u,l);const f=t?u.shape[u.rank-2]:u.shape[u.rank-1],g=s?l.shape[l.rank-1]:l.shape[l.rank-2],b=t?u.shape[u.rank-1]:u.shape[u.rank-2],N=s?l.shape[l.rank-2]:l.shape[l.rank-1],E=u.shape.slice(0,-2),I=l.shape.slice(0,-2),T=Ce(E),F=Ce(I);O(f===g,()=>`Error in fused matMul: inner shapes (${f}) and (${g}) of Tensors with shapes ${u.shape} and ${l.shape} and transposeA=${t} and transposeB=${s} must match.`);const D=Ge(u.shape.slice(0,-2),l.shape.slice(0,-2)).concat([b,N]),C=t?ne(u,[T,f,b]):ne(u,[T,b,f]),U=s?ne(l,[F,N,g]):ne(l,[F,g,N]);let G;r!=null&&(G=A(r,"bias","fused matMul"),[G]=We(G,u),Ge(D,G.shape));let ee;o!=null&&(ee=A(o,"prelu weights","fused matMul"));const re=(V,Y)=>{const[q,H,ae,te]=Y,ce=no(ne(V,ae.shape),ae,a);let ge,he;if(!t&&!s?(ge=Ae(ce,H,!1,!0),he=Ae(q,ce,!0,!1)):!t&&s?(ge=Ae(ce,H,!1,!1),he=Ae(ce,q,!0,!1)):t&&!s?(ge=Ae(H,ce,!1,!0),he=Ae(q,ce,!1,!1)):(ge=Ae(H,ce,!0,!0),he=Ae(ce,q,!0,!0)),r!=null){const $e=ro(te,ce);return[ge,he,$e]}else return[ge,he]},Z={a:C,b:U,bias:G,preluActivationWeights:ee},se={transposeA:t,transposeB:s,activation:a,leakyreluAlpha:i};return r==null?an((Y,q,H)=>{const ae=P.runKernel(Po,Z,se);return H([Y,q,ae]),{value:ne(ae,D),gradFunc:re}})(C,U):an((Y,q,H,ae)=>{const te=P.runKernel(Po,Z,se);return ae([Y,q,te,H]),{value:ne(te,D),gradFunc:re}})(C,U,G)}const YS=R({fusedMatMul_:XS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const c0=Object.freeze(Object.defineProperty({__proto__:null,conv2d:US,depthwiseConv2d:KS,matMul:YS},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ZS(n){return to(n,.54,.46)}const JS=R({hammingWindow_:ZS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function QS(n){return to(n,.5,.5)}const l0=R({hannWindow_:QS});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function eE(n,e,t,s=!1,r=0){let a=0;const o=[];for(;a+e<=n.size;)o.push(Ie(n,a,e)),a+=t;if(s)for(;a<n.size;){const i=a+e-n.size,u=it([Ie(n,a,e-i),ss([i],r)]);o.push(u),a+=t}return o.length===0?Vr([],[0,e]):ne(it(o),[o.length,e])}const h0=R({frame_:eE});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function tE(n,e,t,s,r=l0){s==null&&(s=Ru(e));const a=h0(n,e,t),o=ie(a,r(e));return Qa(o,s)}const nE=R({stft_:tE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function rE(n,e,t,s,r="bilinear",a=0){const o=A(n,"image","cropAndResize"),i=A(e,"boxes","cropAndResize","float32"),u=A(t,"boxInd","cropAndResize","int32"),l=i.shape[0];O(o.rank===4,()=>`Error in cropAndResize: image must be rank 4,but got rank ${o.rank}.`),O(i.rank===2&&i.shape[1]===4,()=>`Error in cropAndResize: boxes must be have size [${l},4] but had shape ${i.shape}.`),O(u.rank===1&&u.shape[0]===l,()=>`Error in cropAndResize: boxInd must be have size [${l}] but had shape ${i.shape}.`),O(s.length===2,()=>`Error in cropAndResize: cropSize must be of length 2, but got length ${s.length}.`),O(s[0]>=1&&s[1]>=1,()=>`cropSize must be atleast [1,1], but was ${s}`),O(r==="bilinear"||r==="nearest",()=>`method must be bilinear or nearest, but was ${r}`);const f={image:o,boxes:i,boxInd:u},g={method:r,extrapolationValue:a,cropSize:s};return P.runKernel(ad,f,g)}const sE=R({cropAndResize_:rE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function aE(n){const e=A(n,"image","flipLeftRight","float32");O(e.rank===4,()=>`Error in flipLeftRight: image must be rank 4,but got rank ${e.rank}.`);const t={image:e};return P.runKernel(_d,t,{})}const oE=R({flipLeftRight_:aE});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function iE(n){const e=A(n,"image","grayscaleToRGB"),t=e.rank-1,s=e.shape[t];O(e.rank>=2,()=>`Error in grayscaleToRGB: images must be at least rank 2, but got rank ${e.rank}.`),O(s===1,()=>`Error in grayscaleToRGB: last dimension of a grayscale image should be size 1, but got size ${s}.`);const r=new Array(e.rank);return r.fill(1,0,t),r[t]=3,Ur(e,r)}const uE=R({grayscaleToRGB_:iE});/**
 * @license
 * Copyright 2023 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function cE(n){const e=A(n,"image","RGBToGrayscale"),t=e.rank-1,s=e.shape[t];O(e.rank>=2,()=>`Error in RGBToGrayscale: images must be at least rank 2, but got rank ${e.rank}.`),O(s===3,()=>`Error in RGBToGrayscale: last dimension of an RGB image should be size 3, but got size ${s}.`);const r=e.dtype,a=je(e,"float32"),o=Ct([.2989,.587,.114]);let i;switch(e.rank){case 2:i=ur("ij,j->i",a,o);break;case 3:i=ur("ijk,k->ij",a,o);break;case 4:i=ur("ijkl,l->ijk",a,o);break;case 5:i=ur("ijklm,m->ijkl",a,o);break;case 6:i=ur("ijklmn,n->ijklm",a,o);break;default:throw new Error("Not a valid tensor rank.")}return i=mn(i,-1),je(i,r)}const lE=R({rgbToGrayscale_:cE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function hE(n,e,t=0,s=.5){const r=A(n,"image","rotateWithOffset","float32");O(r.rank===4,()=>`Error in rotateWithOffset: image must be rank 4,but got rank ${r.rank}.`);const a={image:r},o={radians:e,fillValue:t,center:s};return P.runKernel(pp,a,o)}const dE=R({rotateWithOffset_:hE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function os(n,e,t,s,r,a){s==null&&(s=.5),r==null&&(r=Number.NEGATIVE_INFINITY),a==null&&(a=0);const o=n.shape[0];return t=Math.min(t,o),O(0<=s&&s<=1,()=>`iouThreshold must be in [0, 1], but was '${s}'`),O(n.rank===2,()=>`boxes must be a 2D tensor, but was of rank '${n.rank}'`),O(n.shape[1]===4,()=>`boxes must have 4 columns, but 2nd dimension was ${n.shape[1]}`),O(e.rank===1,()=>"scores must be a 1D tensor"),O(e.shape[0]===o,()=>`scores has incompatible shape with boxes. Expected ${o}, but was ${e.shape[0]}`),O(0<=a&&a<=1,()=>`softNmsSigma must be in [0, 1], but was '${a}'`),{maxOutputSize:t,iouThreshold:s,scoreThreshold:r,softNmsSigma:a}}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function fE(n,e,t,s=.5,r=Number.NEGATIVE_INFINITY){const a=A(n,"boxes","nonMaxSuppression","float32"),o=A(e,"scores","nonMaxSuppression","float32"),i=os(a,o,t,s,r);t=i.maxOutputSize,s=i.iouThreshold,r=i.scoreThreshold;const u={maxOutputSize:t,iouThreshold:s,scoreThreshold:r};return P.runKernel(of,{boxes:a,scores:o},u)}const pE=R({nonMaxSuppression_:fE});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function mE(n,e,t){const s=gE(n,e,t),r=s<0?-(s+1):s;n.splice(r,0,e)}function gE(n,e,t){return bE(n,e,t||yE)}function yE(n,e){return n>e?1:n<e?-1:0}function bE(n,e,t){let s=0,r=n.length,a=0,o=!1;for(;s<r;){a=s+(r-s>>>1);const i=t(e,n[a]);i>0?s=a+1:(r=a,o=!i)}return o?s:-s-1}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function d0(n,e,t,s,r){return Fu(n,e,t,s,r,0)}function f0(n,e,t,s,r,a){return Fu(n,e,t,s,r,0,!1,a,!0)}function p0(n,e,t,s,r,a){return Fu(n,e,t,s,r,a,!0)}function Fu(n,e,t,s,r,a,o=!1,i=!1,u=!1){const l=[];for(let T=0;T<e.length;T++)e[T]>r&&l.push({score:e[T],boxIndex:T,suppressBeginIndex:0});l.sort(Ol);const f=a>0?-.5/a:0,g=[],b=[];for(;g.length<t&&l.length>0;){const T=l.pop(),{score:F,boxIndex:M,suppressBeginIndex:D}=T;if(F<r)break;let C=!1;for(let U=g.length-1;U>=D;--U){const G=vE(n,M,g[U]);if(G>=s){C=!0;break}if(T.score=T.score*wE(s,f,G),T.score<=r)break}T.suppressBeginIndex=g.length,C||(T.score===F?(g.push(M),b.push(T.score)):T.score>r&&mE(l,T,Ol))}const N=g.length,E=t-N;i&&E>0&&(g.push(...new Array(E).fill(0)),b.push(...new Array(E).fill(0)));const I={selectedIndices:g};return o&&(I.selectedScores=b),u&&(I.validOutputs=N),I}function vE(n,e,t){const s=n.subarray(e*4,e*4+4),r=n.subarray(t*4,t*4+4),a=Math.min(s[0],s[2]),o=Math.min(s[1],s[3]),i=Math.max(s[0],s[2]),u=Math.max(s[1],s[3]),l=Math.min(r[0],r[2]),f=Math.min(r[1],r[3]),g=Math.max(r[0],r[2]),b=Math.max(r[1],r[3]),N=(i-a)*(u-o),E=(g-l)*(b-f);if(N<=0||E<=0)return 0;const I=Math.max(a,l),T=Math.max(o,f),F=Math.min(i,g),M=Math.min(u,b),D=Math.max(F-I,0)*Math.max(M-T,0);return D/(N+E-D)}function wE(n,e,t){const s=Math.exp(e*t*t);return t<=n?s:0}function Ol(n,e){return n.score-e.score||n.score===e.score&&e.boxIndex-n.boxIndex}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function xE(n,e,t,s=.5,r=Number.NEGATIVE_INFINITY){const a=A(n,"boxes","nonMaxSuppressionAsync"),o=A(e,"scores","nonMaxSuppressionAsync"),i=os(a,o,t,s,r);t=i.maxOutputSize,s=i.iouThreshold,r=i.scoreThreshold;const u=await Promise.all([a.data(),o.data()]),l=u[0],f=u[1],{selectedIndices:g}=d0(l,f,t,s,r);return a!==n&&a.dispose(),o!==e&&o.dispose(),Ct(g,"int32")}const NE=xE;/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function _E(n,e,t,s=.5,r=Number.NEGATIVE_INFINITY,a=0){const o=A(n,"boxes","nonMaxSuppression"),i=A(e,"scores","nonMaxSuppression"),u=os(o,i,t,s,r,a);t=u.maxOutputSize,s=u.iouThreshold,r=u.scoreThreshold,a=u.softNmsSigma;const l={boxes:o,scores:i},f={maxOutputSize:t,iouThreshold:s,scoreThreshold:r,softNmsSigma:a},g=P.runKernel(cf,l,f);return{selectedIndices:g[0],selectedScores:g[1]}}const kE=R({nonMaxSuppressionWithScore_:_E});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function SE(n,e,t,s=.5,r=Number.NEGATIVE_INFINITY,a=0){const o=A(n,"boxes","nonMaxSuppressionAsync"),i=A(e,"scores","nonMaxSuppressionAsync"),u=os(o,i,t,s,r,a);t=u.maxOutputSize,s=u.iouThreshold,r=u.scoreThreshold,a=u.softNmsSigma;const l=await Promise.all([o.data(),i.data()]),f=l[0],g=l[1],{selectedIndices:b,selectedScores:N}=p0(f,g,t,s,r,a);return o!==n&&o.dispose(),i!==e&&i.dispose(),{selectedIndices:Ct(b,"int32"),selectedScores:Ct(N)}}const EE=SE;/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function TE(n,e,t,s=.5,r=Number.NEGATIVE_INFINITY,a=!1){const o=A(n,"boxes","nonMaxSuppression"),i=A(e,"scores","nonMaxSuppression"),u=os(o,i,t,s,r,null),l=u.maxOutputSize,f=u.iouThreshold,g=u.scoreThreshold,b={boxes:o,scores:i},N={maxOutputSize:l,iouThreshold:f,scoreThreshold:g,padToMaxOutputSize:a},E=P.runKernel(uf,b,N);return{selectedIndices:E[0],validOutputs:E[1]}}const AE=R({nonMaxSuppressionPadded_:TE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function $E(n,e,t,s=.5,r=Number.NEGATIVE_INFINITY,a=!1){const o=A(n,"boxes","nonMaxSuppressionAsync"),i=A(e,"scores","nonMaxSuppressionAsync"),u=os(o,i,t,s,r,null),l=u.maxOutputSize,f=u.iouThreshold,g=u.scoreThreshold,[b,N]=await Promise.all([o.data(),i.data()]),{selectedIndices:E,validOutputs:I}=f0(b,N,l,f,g,a);return o!==n&&o.dispose(),i!==e&&i.dispose(),{selectedIndices:Ct(E,"int32"),validOutputs:_e(I,"int32")}}const IE=$E;/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function CE(n,e,t=!1,s=!1){const r=A(n,"images","resizeBilinear");O(r.rank===3||r.rank===4,()=>`Error in resizeBilinear: x must be rank 3 or 4, but got rank ${r.rank}.`),O(e.length===2,()=>`Error in resizeBilinear: new shape must 2D, but got shape ${e}.`),O(s===!1||t===!1,()=>"Error in resizeBilinear: If halfPixelCenters is true, alignCorners must be false.");let a=r,o=!1;r.rank===3&&(o=!0,a=ne(r,[1,r.shape[0],r.shape[1],r.shape[2]]));const i={images:a},u={alignCorners:t,halfPixelCenters:s,size:e},l=P.runKernel(Ef,i,u);return o?ne(l,[l.shape[1],l.shape[2],l.shape[3]]):l}const OE=R({resizeBilinear_:CE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function jE(n,e,t=!1,s=!1){const r=A(n,"images","resizeNearestNeighbor");O(r.rank===3||r.rank===4,()=>`Error in resizeNearestNeighbor: x must be rank 3 or 4, but got rank ${r.rank}.`),O(e.length===2,()=>`Error in resizeNearestNeighbor: new shape must 2D, but got shape ${e}.`),O(r.dtype==="float32"||r.dtype==="int32",()=>"`images` must have `int32` or `float32` as dtype"),O(s===!1||t===!1,()=>"Error in resizeNearestNeighbor: If halfPixelCenters is true, alignCorners must be false.");let a=r,o=!1;r.rank===3&&(o=!0,a=ne(r,[1,r.shape[0],r.shape[1],r.shape[2]]));const i={images:a},u={alignCorners:t,halfPixelCenters:s,size:e},l=P.runKernel(Sf,i,u);return o?ne(l,[l.shape[1],l.shape[2],l.shape[3]]):l}const DE=R({resizeNearestNeighbor_:jE});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function RE(n,e="binary",t=!1,s=.5){const r=A(n,"image","threshold"),a=.2989,o=.587,i=.114,u=r.shape[0]*r.shape[1];let l=ie(Ct([s]),255),f,g,b,N;if(O(r.rank===3,()=>`Error in threshold: image must be rank 3,but got rank ${r.rank}.`),O(r.shape[2]===3||r.shape[2]===1,()=>`Error in threshold: image color channel must be equal to 3 or 1but got ${r.shape[2]}.`),O(r.dtype==="int32"||r.dtype==="float32",()=>`Error in dtype: image dtype must be int32 or float32,but got dtype ${r.dtype}.`),O(e==="otsu"||e==="binary",()=>`Method must be binary or otsu, but was ${e}`),r.shape[2]===3){[f,g,b]=ts(r,[1,1,1],-1);const T=ie(f,a),F=ie(g,o),M=ie(b,i);N=pe(pe(T,F),M)}else N=n;if(e==="otsu"){const T=Xi(je(Tu(N),"int32"),Wt([]),256);l=FE(T,u)}const E=t?Ka(N,l):Ys(N,l);return je(ie(E,255),"int32")}function FE(n,e){let t=Ct([-1]),s=Ct([0]),r=Ct([0]),a,o,i,u,l,f;for(let g=0;g<n.size-1;g++){a=Ie(n,0,g+1),o=Ie(n,g+1),l=Fe(Re(a),e),f=Fe(Re(o),e);const b=Re(ie(a,Qr(0,a.size)));i=Fe(b,Re(a));const N=ss(o.shape,a.size),E=pe(Qr(0,o.size),N),I=ie(o,E);u=Fe(Re(I),Re(o));const T=ve(i,u),F=ve(i,u),M=ie(l,f);r=ie(ie(M,T),F);const D=Ys(r,s);s=xn(D,r,s),t=xn(D,Ct([g]),t)}return t}const PE=R({threshold_:RE});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ME(n,e,t="nearest",s="constant",r=0,a){const o=A(n,"image","transform","float32"),i=A(e,"transforms","transform","float32");O(o.rank===4,()=>`Error in transform: image must be rank 4,but got rank ${o.rank}.`),O(i.rank===2&&(i.shape[0]===o.shape[0]||i.shape[0]===1)&&i.shape[1]===8,()=>"Error in transform: Input transform should be batch x 8 or 1 x 8"),O(a==null||a.length===2,()=>`Error in transform: outputShape must be [height, width] or null, but got ${a}.`);const u={image:o,transforms:i},l={interpolation:t,fillMode:s,fillValue:r,outputShape:a};return P.runKernel(up,u,l)}const zE=R({transform_:ME});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function LE(n,e,t){const s=A(n,"a","bandPart");O(s.rank>=2,()=>`bandPart(): Rank must be at least 2, got ${s.rank}.`);const r=s.shape,[a,o]=s.shape.slice(-2);let i,u;typeof e=="number"?(O(e%1===0,()=>`bandPart(): numLower must be an integer, got ${e}.`),O(e<=a,()=>`bandPart(): numLower (${e}) must not be greater than the number of rows (${a}).`),i=A(e<0?a:e,"numLower","bandPart")):(O(e.dtype==="int32",()=>"bandPart(): numLower's dtype must be an int32."),i=xn(ja(e,0),a,Ps(e,a))),typeof t=="number"?(O(t%1===0,()=>`bandPart(): numUpper must be an integer, got ${t}.`),O(t<=o,()=>`bandPart(): numUpper (${t}) must not be greater than the number of columns (${o}).`),u=A(t<0?o:t,"numUpper","bandPart")):(O(t.dtype==="int32",()=>"bandPart(): numUpper's dtype must be an int32."),u=xn(ja(t,0),o,Ps(t,o)));const l=ne(Qr(0,a,1,"int32"),[-1,1]),f=Qr(0,o,1,"int32"),g=ve(l,f),b=Rs(Ka(g,i),ru(g,qt(u))),N=Xn([a,o],s.dtype);return ne(on(Jn(ne(s,[-1,a,o])).map(E=>xn(b,E,N))),r)}const BE=R({bandPart_:LE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function UE(n){let e;if(Array.isArray(n)){e=!1,O(n!=null&&n.length>0,()=>"Gram-Schmidt process: input must not be null, undefined, or empty");const r=n[0].shape[0];for(let a=1;a<n.length;++a)O(n[a].shape[0]===r,()=>`Gram-Schmidt: Non-unique lengths found in the input vectors: (${n[a].shape[0]} vs. ${r})`)}else e=!0,n=ts(n,n.shape[0],0).map(r=>Qs(r,[0]));O(n.length<=n[0].shape[0],()=>`Gram-Schmidt: Number of vectors (${n.length}) exceeds number of dimensions (${n[0].shape[0]}).`);const t=[],s=n;for(let r=0;r<n.length;++r)t.push(P.tidy(()=>{let a=s[r];if(r>0)for(let o=0;o<r;++o){const i=ie(Re(ie(t[o],a)),t[o]);a=ve(a,i)}return Fe(a,Xs(a,"euclidean"))}));return e?on(t,0):t}const VE=R({gramSchmidt_:UE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function WE(n,e=!1){if(O(n.rank>=2,()=>`qr() requires input tensor to have a rank >= 2, but got rank ${n.rank}`),n.rank===2)return jl(n,e);{const t=n.shape.slice(0,n.shape.length-2).reduce((u,l)=>u*l),s=Jn(ne(n,[t,n.shape[n.shape.length-2],n.shape[n.shape.length-1]]),0),r=[],a=[];s.forEach(u=>{const[l,f]=jl(u,e);r.push(l),a.push(f)});const o=ne(on(r,0),n.shape),i=ne(on(a,0),n.shape);return[o,i]}}function jl(n,e=!1){return P.tidy(()=>{O(n.shape.length===2,()=>`qr2d() requires a 2D Tensor, but got a ${n.shape.length}D Tensor.`);const t=n.shape[0],s=n.shape[1];let r=eu(t),a=wn(n);const o=Vr([[1]],[1,1]);let i=wn(o);const u=t>=s?s:t;for(let l=0;l<u;++l){const f=a,g=i,b=r;[i,a,r]=P.tidy(()=>{const N=Ie(a,[l,l],[t-l,1]),E=Xs(N),I=Ie(a,[l,l],[1,1]),T=xn(Ys(I,0),Vr([[-1]]),Vr([[1]])),F=ve(I,ie(T,E)),M=Fe(N,F);M.shape[0]===1?i=wn(o):i=it([o,Ie(M,[1,0],[M.shape[0]-1,M.shape[1]])],0);const D=qt(Fe(Ae(T,F),E)),C=Ie(a,[l,0],[t-l,s]),U=ie(D,i),G=zs(i);if(l===0)a=ve(C,Ae(U,Ae(G,C)));else{const Z=ve(C,Ae(U,Ae(G,C)));a=it([Ie(a,[0,0],[l,s]),Z],0)}const ee=zs(U),re=Ie(r,[0,l],[t,r.shape[1]-l]);if(l===0)r=ve(re,Ae(Ae(re,i),ee));else{const Z=ve(re,Ae(Ae(re,i),ee));r=it([Ie(r,[0,0],[t,l]),Z],1)}return[i,a,r]}),ft([f,g,b])}return!e&&t>s&&(r=Ie(r,[0,0],[t,s]),a=Ie(a,[0,0],[s,s])),[r,a]})}const qE=R({qr_:WE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */var dt;(function(n){n[n.NONE=0]="NONE",n[n.MEAN=1]="MEAN",n[n.SUM=2]="SUM",n[n.SUM_BY_NONZERO_WEIGHTS=3]="SUM_BY_NONZERO_WEIGHTS"})(dt||(dt={}));function GE(n,e,t=dt.SUM_BY_NONZERO_WEIGHTS){const s=A(n,"losses","computeWeightedLoss");let r=null;e!=null&&(r=A(e,"weights","computeWeightedLoss"));const a=r==null?s:ie(s,r);if(t===dt.NONE)return a;if(t===dt.SUM)return Re(a);if(t===dt.MEAN){if(r==null)return Fs(a);{const o=s.size/r.size,i=Fe(Re(a),Re(r));return o>1?Fe(i,_e(o)):i}}if(t===dt.SUM_BY_NONZERO_WEIGHTS){if(r==null)return Fe(Re(a),_e(s.size));{const o=ie(r,Mn(s.shape)),i=je(Re(du(o,_e(0))),"float32");return Fe(Re(a),i)}}throw Error(`Unknown reduction: ${t}`)}const kn=R({computeWeightedLoss_:GE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function HE(n,e,t,s=dt.SUM_BY_NONZERO_WEIGHTS){const r=A(n,"labels","absoluteDifference"),a=A(e,"predictions","absoluteDifference");let o=null;t!=null&&(o=A(t,"weights","absoluteDifference")),mt(r.shape,a.shape,"Error in absoluteDifference: ");const i=_t(ve(r,a));return kn(i,o,s)}const KE=R({absoluteDifference_:HE});function XE(n,e,t,s,r=dt.SUM_BY_NONZERO_WEIGHTS){const a=A(n,"labels","cosineDistance"),o=A(e,"predictions","cosineDistance");let i=null;s!=null&&(i=A(s,"weights","cosineDistance")),mt(a.shape,o.shape,"Error in cosineDistance: ");const u=_e(1),l=ve(u,Re(ie(a,o),t,!0));return kn(l,i,r)}const YE=R({cosineDistance_:XE});function ZE(n,e,t,s=dt.SUM_BY_NONZERO_WEIGHTS){let r=A(n,"labels","hingeLoss");const a=A(e,"predictions","hingeLoss");let o=null;t!=null&&(o=A(t,"weights","hingeLoss")),mt(r.shape,a.shape,"Error in hingeLoss: ");const i=_e(1);r=ve(ie(_e(2),r),i);const u=Js(ve(i,ie(r,a)));return kn(u,o,s)}const JE=R({hingeLoss_:ZE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function QE(n,e,t,s=1,r=dt.SUM_BY_NONZERO_WEIGHTS){const a=A(n,"labels","huberLoss"),o=A(e,"predictions","huberLoss");let i=null;t!=null&&(i=A(t,"weights","huberLoss")),mt(a.shape,o.shape,"Error in huberLoss: ");const u=_e(s),l=_t(ve(o,a)),f=Ps(l,u),g=ve(l,f),b=pe(ie(_e(.5),Pt(f)),ie(u,g));return kn(b,i,r)}const eT=R({huberLoss_:QE});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function tT(n,e,t,s=1e-7,r=dt.SUM_BY_NONZERO_WEIGHTS){const a=A(n,"labels","logLoss"),o=A(e,"predictions","logLoss");let i=null;t!=null&&(i=A(t,"weights","logLoss")),mt(a.shape,o.shape,"Error in logLoss: ");const u=_e(1),l=_e(s),f=qt(ie(a,Jr(pe(o,l)))),g=ie(ve(u,a),Jr(pe(ve(u,o),l))),b=ve(f,g);return kn(b,i,r)}const nT=R({logLoss_:tT});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function rT(n,e,t,s=dt.SUM_BY_NONZERO_WEIGHTS){const r=A(n,"labels","meanSquaredError"),a=A(e,"predictions","meanSquaredError");let o=null;t!=null&&(o=A(t,"weights","meanSquaredError")),mt(r.shape,a.shape,"Error in meanSquaredError: ");const i=Iu(r,a);return kn(i,o,s)}const sT=R({meanSquaredError_:rT});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function aT(n,e){const t=A(n,"labels","sigmoidCrossEntropyWithLogits"),s=A(e,"logits","sigmoidCrossEntropyWithLogits");mt(t.shape,s.shape,"Error in sigmoidCrossEntropyWithLogits: ");const r=Js(s),a=ie(s,t),o=au(Kn(qt(_t(s))));return pe(ve(r,a),o)}function oT(n,e,t,s=0,r=dt.SUM_BY_NONZERO_WEIGHTS){let a=A(n,"multiClassLabels","sigmoidCrossEntropy");const o=A(e,"logits","sigmoidCrossEntropy");let i=null;if(t!=null&&(i=A(t,"weights","sigmoidCrossEntropy")),mt(a.shape,o.shape,"Error in sigmoidCrossEntropy: "),s>0){const l=_e(s),f=_e(1),g=_e(.5);a=pe(ie(a,ve(f,l)),ie(g,l))}const u=aT(a,o);return kn(u,i,r)}const iT=R({sigmoidCrossEntropy_:oT});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function uT(n,e,t=-1){if(t===-1&&(t=e.rank-1),t!==e.rank-1)throw Error(`Softmax cross entropy along a non-last dimension is not yet supported. Labels / logits was rank ${e.rank} and dim was ${t}`);return an((r,a,o)=>{const u=iu(a,[t],!0),l=ve(je(a,"float32"),u);o([r,l]);const f=qt(ie(l,r));return{value:Re(f,[t]),gradFunc:(N,E)=>{const[I,T]=E,F=Ks(N.shape,[t]);return[ie(ne(N,F),ve(je(I,"float32"),Kn(T))),ie(ne(N,F),ve(Kn(T),je(I,"float32")))]}}})(n,e)}function cT(n,e,t,s=0,r=dt.SUM_BY_NONZERO_WEIGHTS){let a=A(n,"onehotLabels","softmaxCrossEntropy");const o=A(e,"logits","softmaxCrossEntropy");let i=null;if(t!=null&&(i=A(t,"weights","softmaxCrossEntropy")),mt(a.shape,o.shape,"Error in softmaxCrossEntropy: "),s>0){const l=_e(s),f=_e(1),g=_e(a.shape[1]);a=pe(ie(a,ve(f,l)),Fe(l,g))}const u=uT(a,o);return kn(u,i,r)}const lT=R({softmaxCrossEntropy_:cT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function hT(n,e,t,s){const r=A(n,"indices","sparseFillEmptyRows","int32"),a=A(e,"values","sparseFillEmptyRows"),o=A(t,"denseShape","sparseFillEmptyRows","int32"),i=A(s,"defaultValue","sparseFillEmptyRows",a.dtype);if(r.rank!==2)throw new Error(`Indices should be Tensor2D but received shape
        ${r.shape}`);if(a.rank!==1)throw new Error(`Values should be Tensor1D but received shape ${a.shape}`);if(o.rank!==1)throw new Error(`Dense shape should be Tensor1D but received shape ${o.shape}`);if(i.rank!==0)throw new Error(`Default value should be a scalar but received shape ${i.shape}`);const u={indices:r,values:a,denseShape:o,defaultValue:i},l=P.runKernel(Hf,u);return{outputIndices:l[0],outputValues:l[1],emptyRowIndicator:l[2],reverseIndexMap:l[3]}}const dT=R({sparseFillEmptyRows_:hT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function fT(n,e,t){const s=A(n,"inputIndices","sparseReshape","int32"),r=A(e,"inputShape","sparseReshape","int32"),a=A(t,"newShape","sparseReshape","int32");if(s.rank!==2)throw new Error(`Input indices should be Tensor2D but received shape
        ${s.shape}`);if(r.rank!==1)throw new Error(`Input shape should be Tensor1D but received shape ${r.shape}`);if(a.rank!==1)throw new Error(`New shape should be Tensor1D but received shape ${a.shape}`);const o={inputIndices:s,inputShape:r,newShape:a},i=P.runKernel(Kf,o);return{outputIndices:i[0],outputShape:i[1]}}const pT=R({sparseReshape_:fT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function mT(n,e,t){const s=A(n,"data","sparseSegmentMean"),r=A(e,"indices","sparseSegmentMean","int32"),a=A(t,"segmentIds","sparseSegmentMean","int32");if(s.rank<1)throw new Error("Data should be at least 1 dimensional but received scalar");if(r.rank!==1)throw new Error(`Indices should be Tensor1D but received shape
          ${r.shape}`);if(a.rank!==1)throw new Error(`Segment ids should be Tensor1D but received shape
          ${a.shape}`);const o={data:s,indices:r,segmentIds:a};return P.runKernel(Xf,o)}const gT=R({sparseSegmentMean_:mT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function yT(n,e,t){const s=A(n,"data","sparseSegmentSum"),r=A(e,"indices","sparseSegmentSum","int32"),a=A(t,"segmentIds","sparseSegmentSum","int32");if(s.rank<1)throw new Error("Data should be at least 1 dimensional but received scalar");if(r.rank!==1)throw new Error(`Indices should be Tensor1D but received shape
         ${r.shape}`);if(a.rank!==1)throw new Error(`Segment ids should be Tensor1D but received shape
         ${a.shape}`);const o={data:s,indices:r,segmentIds:a};return P.runKernel(Yf,o)}const bT=R({sparseSegmentSum_:yT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function vT(n,e,t,s,r,a,o,i){const u=A(n,"data","stringNGrams","string");if(u.dtype!=="string")throw new Error("Data must be of datatype string");if(u.shape.length!==1)throw new Error(`Data must be a vector, saw: ${u.shape}`);const l=A(e,"dataSplits","stringNGrams");if(l.dtype!=="int32")throw new Error("Data splits must be of datatype int32");const f={separator:t,nGramWidths:s,leftPad:r,rightPad:a,padWidth:o,preserveShortSequences:i},g={data:u,dataSplits:l},b=P.runKernel(tp,g,f);return{nGrams:b[0],nGramsSplits:b[1]}}const wT=R({stringNGrams_:vT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function xT(n,e,t=!0){const s=A(n,"input","stringSplit","string"),r=A(e,"delimiter","stringSplit","string");if(s.rank!==1)throw new Error(`Input should be Tensor1D but received shape ${s.shape}`);if(r.rank!==0)throw new Error(`Delimiter should be a scalar but received shape ${r.shape}`);const a={skipEmpty:t},o={input:s,delimiter:r},i=P.runKernel(np,o,a);return{indices:i[0],values:i[1],shape:i[2]}}const NT=R({stringSplit_:xT});/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function _T(n,e){const t=A(n,"input","stringToHashBucketFast","string"),s={numBuckets:e};if(e<=0)throw new Error("Number of buckets must be at least 1");const r={input:t};return P.runKernel(rp,r,s)}const kT=R({stringToHashBucketFast_:_T});/**
 * @license
 * Copyright 2023 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ST(n,e,t,s=!0){const r=A(n,"input","staticRegexReplace","string"),a={pattern:e,rewrite:t,replaceGlobal:s};return P.runKernel(Qf,{x:r},a)}const ET=R({staticRegexReplace_:ST});/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const m0={fft:Ja,ifft:Ms,rfft:Qa,irfft:$u},g0={hammingWindow:JS,hannWindow:l0,frame:h0,stft:nE},Pu={flipLeftRight:oE,grayscaleToRGB:uE,resizeNearestNeighbor:DE,resizeBilinear:OE,rgbToGrayscale:lE,rotateWithOffset:dE,cropAndResize:sE,nonMaxSuppression:pE,nonMaxSuppressionAsync:NE,nonMaxSuppressionWithScore:kE,nonMaxSuppressionWithScoreAsync:EE,nonMaxSuppressionPadded:AE,nonMaxSuppressionPaddedAsync:IE,threshold:PE,transform:zE},y0={bandPart:BE,gramSchmidt:VE,qr:qE},b0={absoluteDifference:KE,computeWeightedLoss:kn,cosineDistance:YE,hingeLoss:JE,huberLoss:eT,logLoss:nT,meanSquaredError:sT,sigmoidCrossEntropy:iT,softmaxCrossEntropy:lT},v0={sparseFillEmptyRows:dT,sparseReshape:pT,sparseSegmentMean:gT,sparseSegmentSum:bT},w0={stringNGrams:wT,stringSplit:NT,stringToHashBucketFast:kT,staticRegexReplace:ET};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const TT=new Map,ti=new Map;class x0{getClassName(){return this.constructor.className}static fromConfig(e,t){return new e(t)}}class Rn{constructor(){this.classNameMap={}}static getMap(){return Rn.instance==null&&(Rn.instance=new Rn),Rn.instance}static register(e){Rn.getMap().classNameMap[e.className]=[e,e.fromConfig]}}function N0(n,e,t){O(n.className!=null,()=>"Class being registered does not have the static className property defined."),O(typeof n.className=="string",()=>"className is required to be a string, but got type "+typeof n.className),O(n.className.length>0,()=>"Class being registered has an empty-string as its className, which is disallowed."),typeof e>"u"&&(e="Custom"),typeof t>"u"&&(t=n.className);const s=t,r=e+">"+s;return Rn.register(n),TT.set(r,n),ti.set(n,r),n}function AT(n){return ti.has(n)?ti.get(n):n.className}const $T=Object.freeze(Object.defineProperty({__proto__:null,Serializable:x0,SerializationMap:Rn,getRegisteredName:AT,registerClass:N0},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Qn extends x0{minimize(e,t=!1,s){const{value:r,grads:a}=this.computeGradients(e,s);if(s!=null){const o=s.map(i=>({name:i.name,tensor:a[i.name]}));this.applyGradients(o)}else this.applyGradients(a);return ft(a),t?r:(r.dispose(),null)}get iterations(){return this.iterations_==null&&(this.iterations_=0),this.iterations_}incrementIterations(){this.iterations_=this.iterations+1}computeGradients(e,t){return Xm(e,t)}dispose(){this.iterations_!=null&&ft(this.iterations_)}async saveIterations(){return this.iterations_==null&&(this.iterations_=0),{name:"iter",tensor:_e(this.iterations_,"int32")}}async getWeights(){throw new Error("getWeights() is not implemented for this optimizer yet.")}async setWeights(e){throw new Error(`setWeights() is not implemented for this optimizer class ${this.getClassName()}`)}async extractIterations(e){return this.iterations_=(await e[0].tensor.data())[0],e.slice(1)}}Object.defineProperty(Qn,Symbol.hasInstance,{value:n=>n.minimize!=null&&n.computeGradients!=null&&n.applyGradients!=null});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Mu extends Qn{static get className(){return"Adadelta"}constructor(e,t,s=null){super(),this.learningRate=e,this.rho=t,this.epsilon=s,this.accumulatedGrads=[],this.accumulatedUpdates=[],s==null&&(this.epsilon=P.backend.epsilon())}applyGradients(e){(Array.isArray(e)?e.map(s=>s.name):Object.keys(e)).forEach((s,r)=>{const a=P.registeredVariables[s],o=!1;this.accumulatedGrads[r]==null&&(this.accumulatedGrads[r]={originalName:`${s}/accum_grad`,variable:Se(()=>Tt(a).variable(o))}),this.accumulatedUpdates[r]==null&&(this.accumulatedUpdates[r]={originalName:`${s}/accum_var`,variable:Se(()=>Tt(a).variable(o))});const i=Array.isArray(e)?e[r].tensor:e[s];if(i==null)return;const u=this.accumulatedGrads[r].variable,l=this.accumulatedUpdates[r].variable;Se(()=>{const f=pe(ie(u,this.rho),ie(Pt(i),1-this.rho)),g=ie(Fe(sn(pe(l,this.epsilon)),sn(pe(u,this.epsilon))),i),b=pe(ie(l,this.rho),ie(Pt(g),1-this.rho));u.assign(f),l.assign(b);const N=pe(ie(g,-this.learningRate),a);a.assign(N)})}),this.incrementIterations()}dispose(){this.accumulatedUpdates!=null&&(ft(this.accumulatedGrads.map(e=>e.variable)),ft(this.accumulatedUpdates.map(e=>e.variable)))}async getWeights(){const e=[...this.accumulatedGrads,...this.accumulatedUpdates];return[await this.saveIterations()].concat(e.map(t=>({name:t.originalName,tensor:t.variable})))}async setWeights(e){e=await this.extractIterations(e);const t=e.length/2,s=!1;this.accumulatedGrads=e.slice(0,t).map(r=>({originalName:r.name,variable:r.tensor.variable(s)})),this.accumulatedUpdates=e.slice(t,t*2).map(r=>({originalName:r.name,variable:r.tensor.variable(s)}))}getConfig(){return{learningRate:this.learningRate,rho:this.rho,epsilon:this.epsilon}}static fromConfig(e,t){return new e(t.learningRate,t.rho,t.epsilon)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class zu extends Qn{static get className(){return"Adagrad"}constructor(e,t=.1){super(),this.learningRate=e,this.initialAccumulatorValue=t,this.accumulatedGrads=[]}applyGradients(e){(Array.isArray(e)?e.map(s=>s.name):Object.keys(e)).forEach((s,r)=>{const a=P.registeredVariables[s];this.accumulatedGrads[r]==null&&(this.accumulatedGrads[r]={originalName:`${s}/accumulator`,variable:Se(()=>ss(a.shape,this.initialAccumulatorValue).variable(!1))});const o=Array.isArray(e)?e[r].tensor:e[s];if(o==null)return;const i=this.accumulatedGrads[r].variable;Se(()=>{const u=pe(i,Pt(o));i.assign(u);const l=pe(ie(Fe(o,sn(pe(u,P.backend.epsilon()))),-this.learningRate),a);a.assign(l)})}),this.incrementIterations()}dispose(){this.accumulatedGrads!=null&&ft(this.accumulatedGrads.map(e=>e.variable))}async getWeights(){return[await this.saveIterations()].concat(this.accumulatedGrads.map(e=>({name:e.originalName,tensor:e.variable})))}async setWeights(e){e=await this.extractIterations(e);const t=!1;this.accumulatedGrads=e.map(s=>({originalName:s.name,variable:s.tensor.variable(t)}))}getConfig(){return{learningRate:this.learningRate,initialAccumulatorValue:this.initialAccumulatorValue}}static fromConfig(e,t){return new e(t.learningRate,t.initialAccumulatorValue)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Lu extends Qn{static get className(){return"Adam"}constructor(e,t,s,r=null){super(),this.learningRate=e,this.beta1=t,this.beta2=s,this.epsilon=r,this.accumulatedFirstMoment=[],this.accumulatedSecondMoment=[],Se(()=>{this.accBeta1=_e(t).variable(),this.accBeta2=_e(s).variable()}),r==null&&(this.epsilon=P.backend.epsilon())}applyGradients(e){const t=Array.isArray(e)?e.map(s=>s.name):Object.keys(e);Se(()=>{const s=ve(1,this.accBeta1),r=ve(1,this.accBeta2);t.forEach((a,o)=>{const i=P.registeredVariables[a],u=!1;this.accumulatedFirstMoment[o]==null&&(this.accumulatedFirstMoment[o]={originalName:`${a}/m`,variable:Se(()=>Tt(i).variable(u))}),this.accumulatedSecondMoment[o]==null&&(this.accumulatedSecondMoment[o]={originalName:`${a}/v`,variable:Se(()=>Tt(i).variable(u))});const l=Array.isArray(e)?e[o].tensor:e[a];if(l==null)return;const f=this.accumulatedFirstMoment[o].variable,g=this.accumulatedSecondMoment[o].variable,b=pe(ie(f,this.beta1),ie(l,1-this.beta1)),N=pe(ie(g,this.beta2),ie(Pt(l),1-this.beta2)),E=Fe(b,s),I=Fe(N,r);f.assign(b),g.assign(N);const T=pe(ie(Fe(E,pe(sn(I),this.epsilon)),-this.learningRate),i);i.assign(T)}),this.accBeta1.assign(ie(this.accBeta1,this.beta1)),this.accBeta2.assign(ie(this.accBeta2,this.beta2))}),this.incrementIterations()}dispose(){this.accBeta1.dispose(),this.accBeta2.dispose(),this.accumulatedFirstMoment!=null&&ft(this.accumulatedFirstMoment.map(e=>e.variable)),this.accumulatedSecondMoment!=null&&ft(this.accumulatedSecondMoment.map(e=>e.variable))}async getWeights(){const e=[...this.accumulatedFirstMoment,...this.accumulatedSecondMoment];return[await this.saveIterations()].concat(e.map(t=>({name:t.originalName,tensor:t.variable})))}async setWeights(e){e=await this.extractIterations(e),Se(()=>{this.accBeta1.assign(Zr(this.beta1,this.iterations_+1)),this.accBeta2.assign(Zr(this.beta2,this.iterations_+1))});const t=e.length/2,s=!1;this.accumulatedFirstMoment=e.slice(0,t).map(r=>({originalName:r.name,variable:r.tensor.variable(s)})),this.accumulatedSecondMoment=e.slice(t,t*2).map(r=>({originalName:r.name,variable:r.tensor.variable(s)}))}getConfig(){return{learningRate:this.learningRate,beta1:this.beta1,beta2:this.beta2,epsilon:this.epsilon}}static fromConfig(e,t){return new e(t.learningRate,t.beta1,t.beta2,t.epsilon)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Bu extends Qn{static get className(){return"Adamax"}constructor(e,t,s,r=null,a=0){super(),this.learningRate=e,this.beta1=t,this.beta2=s,this.epsilon=r,this.decay=a,this.accumulatedFirstMoment=[],this.accumulatedWeightedInfNorm=[],Se(()=>{this.iteration=_e(0).variable(),this.accBeta1=_e(t).variable()}),r==null&&(this.epsilon=P.backend.epsilon())}applyGradients(e){const t=Array.isArray(e)?e.map(s=>s.name):Object.keys(e);Se(()=>{const s=ve(1,this.accBeta1),r=Fe(-this.learningRate,pe(ie(this.iteration,this.decay),1));t.forEach((a,o)=>{const i=P.registeredVariables[a],u=!1;this.accumulatedFirstMoment[o]==null&&(this.accumulatedFirstMoment[o]={originalName:`${a}/m`,variable:Tt(i).variable(u)}),this.accumulatedWeightedInfNorm[o]==null&&(this.accumulatedWeightedInfNorm[o]={originalName:`${a}/v`,variable:Tt(i).variable(u)});const l=Array.isArray(e)?e[o].tensor:e[a];if(l==null)return;const f=this.accumulatedFirstMoment[o].variable,g=this.accumulatedWeightedInfNorm[o].variable,b=pe(ie(f,this.beta1),ie(l,1-this.beta1)),N=ie(g,this.beta2),E=_t(l),I=hu(N,E);f.assign(b),g.assign(I);const T=pe(ie(Fe(r,s),Fe(b,pe(I,this.epsilon))),i);i.assign(T)}),this.iteration.assign(pe(this.iteration,1)),this.accBeta1.assign(ie(this.accBeta1,this.beta1))}),this.incrementIterations()}dispose(){this.accBeta1.dispose(),this.iteration.dispose(),this.accumulatedFirstMoment!=null&&ft(this.accumulatedFirstMoment.map(e=>e.variable)),this.accumulatedWeightedInfNorm!=null&&ft(this.accumulatedWeightedInfNorm.map(e=>e.variable))}async getWeights(){throw new Error("getWeights() is not implemented for Adamax yet.")}async setWeights(e){throw new Error("setWeights() is not implemented for Adamax yet.")}getConfig(){return{learningRate:this.learningRate,beta1:this.beta1,beta2:this.beta2,epsilon:this.epsilon,decay:this.decay}}static fromConfig(e,t){return new e(t.learningRate,t.beta1,t.beta2,t.epsilon,t.decay)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class oo extends Qn{static get className(){return"SGD"}constructor(e){super(),this.learningRate=e,this.setLearningRate(e)}applyGradients(e){(Array.isArray(e)?e.map(s=>s.name):Object.keys(e)).forEach((s,r)=>{const a=Array.isArray(e)?e[r].tensor:e[s];if(a==null)return;const o=P.registeredVariables[s];Se(()=>{const i=pe(ie(this.c,a),o);o.assign(i)})}),this.incrementIterations()}setLearningRate(e){this.learningRate=e,this.c!=null&&this.c.dispose(),this.c=Vt(_e(-e))}dispose(){this.c.dispose()}async getWeights(){return[await this.saveIterations()]}async setWeights(e){if(e=await this.extractIterations(e),e.length!==0)throw new Error("SGD optimizer does not have settable weights.")}getConfig(){return{learningRate:this.learningRate}}static fromConfig(e,t){return new e(t.learningRate)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Uu extends oo{static get className(){return"Momentum"}constructor(e,t,s=!1){super(e),this.learningRate=e,this.momentum=t,this.useNesterov=s,this.accumulations=[],this.m=_e(this.momentum)}applyGradients(e){(Array.isArray(e)?e.map(s=>s.name):Object.keys(e)).forEach((s,r)=>{const a=P.registeredVariables[s];this.accumulations[r]==null&&(this.accumulations[r]={originalName:`${s}/momentum`,variable:Se(()=>Tt(a).variable(!1))});const o=this.accumulations[r].variable,i=Array.isArray(e)?e[r].tensor:e[s];i!=null&&Se(()=>{let u;const l=pe(ie(this.m,o),i);this.useNesterov?u=pe(ie(this.c,pe(i,ie(l,this.m))),a):u=pe(ie(this.c,l),a),o.assign(l),a.assign(u)})}),this.incrementIterations()}dispose(){this.m.dispose(),this.accumulations!=null&&ft(this.accumulations.map(e=>e.variable))}setMomentum(e){this.momentum=e}async getWeights(){return[await this.saveIterations()].concat(this.accumulations.map(e=>({name:e.originalName,tensor:e.variable})))}async setWeights(e){e=await this.extractIterations(e);const t=!1;this.accumulations=e.map(s=>({originalName:s.name,variable:s.tensor.variable(t)}))}getConfig(){return{learningRate:this.learningRate,momentum:this.momentum,useNesterov:this.useNesterov}}static fromConfig(e,t){return new e(t.learningRate,t.momentum,t.useNesterov)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Vu extends Qn{static get className(){return"RMSProp"}constructor(e,t=.9,s=0,r=null,a=!1){if(super(),this.learningRate=e,this.decay=t,this.momentum=s,this.epsilon=r,this.accumulatedMeanSquares=[],this.accumulatedMoments=[],this.accumulatedMeanGrads=[],this.centered=a,r==null&&(this.epsilon=P.backend.epsilon()),e==null)throw new Error("learningRate for RMSPropOptimizer must be defined.")}applyGradients(e){(Array.isArray(e)?e.map(s=>s.name):Object.keys(e)).forEach((s,r)=>{const a=P.registeredVariables[s],o=!1;this.accumulatedMeanSquares[r]==null&&(this.accumulatedMeanSquares[r]={originalName:`${s}/rms`,variable:Se(()=>Tt(a).variable(o))}),this.accumulatedMoments[r]==null&&(this.accumulatedMoments[r]={originalName:`${s}/momentum`,variable:Se(()=>Tt(a).variable(o))}),this.accumulatedMeanGrads[r]==null&&this.centered&&(this.accumulatedMeanGrads[r]={originalName:`${s}/mg`,variable:Se(()=>Tt(a).variable(o))});const i=Array.isArray(e)?e[r].tensor:e[s];if(i==null)return;const u=this.accumulatedMeanSquares[r].variable,l=this.accumulatedMoments[r].variable;Se(()=>{const f=pe(ie(u,this.decay),ie(Pt(i),1-this.decay));if(this.centered){const g=this.accumulatedMeanGrads[r].variable,b=pe(ie(g,this.decay),ie(i,1-this.decay)),N=Fe(ie(i,this.learningRate),sn(ve(f,pe(Pt(b),this.epsilon)))),E=pe(ie(l,this.momentum),N);u.assign(f),g.assign(b),l.assign(E);const I=ve(a,E);a.assign(I)}else{const g=pe(ie(u,this.decay),ie(Pt(i),1-this.decay)),b=pe(ie(l,this.momentum),Fe(ie(i,this.learningRate),sn(pe(g,this.epsilon))));u.assign(g),l.assign(b);const N=ve(a,b);a.assign(N)}})}),this.incrementIterations()}dispose(){this.accumulatedMeanSquares!=null&&ft(this.accumulatedMeanSquares.map(e=>e.variable)),this.accumulatedMeanGrads!=null&&this.centered&&ft(this.accumulatedMeanGrads.map(e=>e.variable)),this.accumulatedMoments!=null&&ft(this.accumulatedMoments.map(e=>e.variable))}async getWeights(){const e=[...this.accumulatedMeanSquares,...this.accumulatedMoments];return this.centered&&e.push(...this.accumulatedMeanGrads),[await this.saveIterations()].concat(e.map(t=>({name:t.originalName,tensor:t.variable})))}async setWeights(e){e=await this.extractIterations(e);const t=this.centered?e.length/3:e.length/2,s=!1;this.accumulatedMeanSquares=e.slice(0,t).map(r=>({originalName:r.name,variable:r.tensor.variable(s)})),this.accumulatedMoments=e.slice(t,t*2).map(r=>({originalName:r.name,variable:r.tensor.variable(s)})),this.centered&&(this.accumulatedMeanGrads=e.slice(t*2,t*3).map(r=>({originalName:r.name,variable:r.tensor.variable(s)})))}getConfig(){return{learningRate:this.learningRate,decay:this.decay,momentum:this.momentum,epsilon:this.epsilon,centered:this.centered}}static fromConfig(e,t){return new e(t.learningRate,t.decay,t.momentum,t.epsilon,t.centered)}}/**
 * @license
 * Copyright 2022 Google LLC.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const IT=[Mu,zu,Lu,Bu,Uu,Vu,oo];function CT(){for(const n of IT)N0(n)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const OT="model",jT=".json",DT=".weights.bin";function Dl(n){return new Promise(e=>setTimeout(e)).then(n)}class Nr{constructor(e){if(!me().getBool("IS_BROWSER"))throw new Error("browserDownloads() cannot proceed because the current environment is not a browser.");e.startsWith(Nr.URL_SCHEME)&&(e=e.slice(Nr.URL_SCHEME.length)),(e==null||e.length===0)&&(e=OT),this.modelJsonFileName=e+jT,this.weightDataFileName=e+DT}async save(e){if(typeof document>"u")throw new Error("Browser downloads are not supported in this environment since `document` is not present");const t=Kt.join(e.weightData),s=window.URL.createObjectURL(new Blob([t],{type:"application/octet-stream"}));if(e.modelTopology instanceof ArrayBuffer)throw new Error("BrowserDownloads.save() does not support saving model topology in binary formats yet.");{const r=[{paths:["./"+this.weightDataFileName],weights:e.weightSpecs}],a=zp(e,r),o=window.URL.createObjectURL(new Blob([JSON.stringify(a)],{type:"application/json"})),i=this.modelJsonAnchor==null?document.createElement("a"):this.modelJsonAnchor;if(i.download=this.modelJsonFileName,i.href=o,await Dl(()=>i.dispatchEvent(new MouseEvent("click"))),e.weightData!=null){const u=this.weightDataAnchor==null?document.createElement("a"):this.weightDataAnchor;u.download=this.weightDataFileName,u.href=s,await Dl(()=>u.dispatchEvent(new MouseEvent("click")))}return{modelArtifactsInfo:Ws(e)}}}}Nr.URL_SCHEME="downloads://";class RT{constructor(e){if(e==null||e.length<1)throw new Error(`When calling browserFiles, at least 1 file is required, but received ${e}`);this.jsonFile=e[0],this.weightsFiles=e.slice(1)}async load(){return new Promise((e,t)=>{const s=new FileReader;s.onload=r=>{const a=JSON.parse(r.target.result),o=a.modelTopology;if(o==null){t(new Error(`modelTopology field is missing from file ${this.jsonFile.name}`));return}if(a.weightsManifest==null){t(new Error(`weightManifest field is missing from file ${this.jsonFile.name}`));return}if(this.weightsFiles.length===0){e({modelTopology:o});return}const u=Vi(a,l=>this.loadWeights(l));e(u)},s.onerror=r=>t(`Failed to read model topology and weights manifest JSON from file '${this.jsonFile.name}'. BrowserFiles supports loading Keras-style tf.Model artifacts only.`),s.readAsText(this.jsonFile)})}loadWeights(e){const t=[],s=[];for(const o of e)t.push(...o.weights),s.push(...o.paths);const r=this.checkManifestAndWeightFiles(e),a=s.map(o=>this.loadWeightsFile(o,r[o]));return Promise.all(a).then(o=>[t,o])}loadWeightsFile(e,t){return new Promise((s,r)=>{const a=new FileReader;a.onload=o=>{const i=o.target.result;s(i)},a.onerror=o=>r(`Failed to weights data from file of path '${e}'.`),a.readAsArrayBuffer(t)})}checkManifestAndWeightFiles(e){const t=[],s=this.weightsFiles.map(a=>Cl(a.name)),r={};for(const a of e)a.paths.forEach(o=>{const i=Cl(o);if(t.indexOf(i)!==-1)throw new Error(`Duplicate file basename found in weights manifest: '${i}'`);if(t.push(i),s.indexOf(i)===-1)throw new Error(`Weight file with basename '${i}' is not provided.`);r[o]=this.weightsFiles[s.indexOf(i)]});if(t.length!==this.weightsFiles.length)throw new Error(`Mismatch in the number of files in weights manifest (${t.length}) and the number of weight files provided (${this.weightsFiles.length}).`);return r}}const FT=n=>me().getBool("IS_BROWSER")&&!Array.isArray(n)&&n.startsWith(Nr.URL_SCHEME)?PT(n.slice(Nr.URL_SCHEME.length)):null;Ue.registerSaveRouter(FT);function PT(n="model"){return new Nr(n)}function MT(n){return new RT(n)}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Rl(n,e,t,s){o(n),t=t??0,s=s??1,i(t,s);let r=0;const a=u=>(u.then(l=>{const f=t+ ++r/n.length*(s-t);return e(f),l}),u);function o(u){O(u!=null&&Array.isArray(u)&&u.length>0,()=>"promises must be a none empty array")}function i(u,l){O(u>=0&&u<=1,()=>`Progress fraction must be in range [0, 1], but got startFraction ${u}`),O(l>=0&&l<=1,()=>`Progress fraction must be in range [0, 1], but got endFraction ${l}`),O(l>=u,()=>`startFraction must be no more than endFraction, but got startFraction ${u} and endFraction ${l}`)}return Promise.all(n.map(a))}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */async function _0(n,e){e==null&&(e={});const t=e.fetchFunc==null?me().platform.fetch:e.fetchFunc,s=n.map(g=>t(g,e.requestInit,{isBinary:!0})),r=0,a=.5,i=(e.onProgress==null?await Promise.all(s):await Rl(s,e.onProgress,r,a)).map(g=>g.arrayBuffer()),u=.5,l=1;return e.onProgress==null?await Promise.all(i):await Rl(i,e.onProgress,u,l)}function zT(n,e){var t;const s=e.fetchFunc==null?me().platform.fetch:e.fetchFunc;let r=0,a;return(t=e.onProgress)===null||t===void 0||t.call(e,0),new ReadableStream({pull:async o=>{for(var i;r<n.length;){a||(a=(await s(n[r],e.requestInit,{isBinary:!0})).body.getReader());const{done:u,value:l}=await a.read();if(u){r++,a=void 0,(i=e.onProgress)===null||i===void 0||i.call(e,r/n.length);continue}o.enqueue(l);return}o.close()}})}async function LT(n,e="",t,s){return k0(o=>_0(o,{requestInit:s}))(n,e,t)}function k0(n){return async(e,t="",s)=>{const r=e.map(()=>!1),a={},o=s!=null?s.map(()=>!1):[],i=[];if(e.forEach((N,E)=>{let I=0;N.weights.forEach(T=>{const F="quantization"in T?T.quantization.dtype:T.dtype,M=br[F]*Ce(T.shape),D=()=>{r[E]=!0,a[E]==null&&(a[E]=[]),a[E].push({manifestEntry:T,groupOffset:I,sizeBytes:M})};s!=null?s.forEach((C,U)=>{C===T.name&&(D(),o[U]=!0)}):D(),i.push(T.name),I+=M})}),!o.every(N=>N)){const N=s.filter((E,I)=>!o[I]);throw new Error(`Could not find weights in manifest with names: ${N.join(", ")}. 
Manifest JSON has weights with names: ${i.join(", ")}.`)}const u=r.reduce((N,E,I)=>(E&&N.push(I),N),[]),l=[];u.forEach(N=>{e[N].paths.forEach(E=>{const I=t+(t.endsWith("/")?"":"/")+E;l.push(I)})});const f=await n(l),g={};let b=0;return u.forEach(N=>{const E=e[N].paths.length,I=new Kt(f.slice(b,b+E));a[N].forEach(F=>{const M=I.slice(F.groupOffset,F.groupOffset+F.sizeBytes),D=Fp(M,[F.manifestEntry]);for(const C in D)g[C]=D[C]}),b+=E}),g}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const BT="application/octet-stream",UT="application/json";class Wu{constructor(e,t){if(this.DEFAULT_METHOD="POST",t==null&&(t={}),this.weightPathPrefix=t.weightPathPrefix,this.weightUrlConverter=t.weightUrlConverter,t.fetchFunc!=null?(O(typeof t.fetchFunc=="function",()=>"Must pass a function that matches the signature of `fetch` (see https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)"),this.fetch=t.fetchFunc):this.fetch=me().platform.fetch,O(e!=null&&e.length>0,()=>"URL path for http must not be null, undefined or empty."),Array.isArray(e)&&O(e.length===2,()=>`URL paths for http must have a length of 2, (actual length is ${e.length}).`),this.path=e,t.requestInit!=null&&t.requestInit.body!=null)throw new Error("requestInit is expected to have no pre-existing body, but has one.");this.requestInit=t.requestInit||{},this.loadOptions=t}async save(e){if(e.modelTopology instanceof ArrayBuffer)throw new Error("BrowserHTTPRequest.save() does not support saving model topology in binary formats yet.");const t=Object.assign({method:this.DEFAULT_METHOD},this.requestInit);t.body=new FormData;const s=[{paths:["./model.weights.bin"],weights:e.weightSpecs}],r=zp(e,s);if(t.body.append("model.json",new Blob([JSON.stringify(r)],{type:UT}),"model.json"),e.weightData!=null){const o=Kt.join(e.weightData);t.body.append("model.weights.bin",new Blob([o],{type:BT}),"model.weights.bin")}const a=await this.fetch(this.path,t);if(a.ok)return{modelArtifactsInfo:Ws(e),responses:[a]};throw new Error(`BrowserHTTPRequest.save() failed due to HTTP response status ${a.status}.`)}async loadModelJSON(){const e=await this.fetch(this.path,this.requestInit);if(!e.ok)throw new Error(`Request to ${this.path} failed with status code ${e.status}. Please verify this URL points to the model JSON of the model to load.`);let t;try{t=await e.json()}catch{let o=`Failed to parse model JSON of response from ${this.path}.`;throw this.path.endsWith(".pb")?o+=" Your path contains a .pb file extension. Support for .pb models have been removed in TensorFlow.js 1.0 in favor of .json models. You can re-convert your Python TensorFlow model using the TensorFlow.js 1.0 conversion scripts or you can convert your.pb models with the 'pb2json'NPM script in the tensorflow/tfjs-converter repository.":o+=" Please make sure the server is serving valid JSON for this request.",new Error(o)}const s=t.modelTopology,r=t.weightsManifest;if(s==null&&r==null)throw new Error(`The JSON from HTTP path ${this.path} contains neither model topology or manifest for weights.`);return t}async load(){if(this.loadOptions.streamWeights)return this.loadStream();const e=await this.loadModelJSON();return Vi(e,t=>this.loadWeights(t))}async loadStream(){const e=await this.loadModelJSON(),t=await this.getWeightUrls(e.weightsManifest),s=Xo(e.weightsManifest),r=()=>zT(t,this.loadOptions);return Object.assign(Object.assign({},e),{weightSpecs:s,getWeightStream:r})}async getWeightUrls(e){const t=Array.isArray(this.path)?this.path[1]:this.path,[s,r]=VT(t),a=this.weightPathPrefix||s,o=[],i=[];for(const u of e)for(const l of u.paths)this.weightUrlConverter!=null?i.push(this.weightUrlConverter(l)):o.push(a+l+r);return this.weightUrlConverter&&o.push(...await Promise.all(i)),o}async loadWeights(e){const t=await this.getWeightUrls(e),s=Xo(e),r=await _0(t,this.loadOptions);return[s,r]}}Wu.URL_SCHEME_REGEX=/^https?:\/\//;function VT(n){const e=n.lastIndexOf("/"),t=n.lastIndexOf("?"),s=n.substring(0,e),r=t>e?n.substring(t):"";return[s+"/",r]}function ni(n){return n.match(Wu.URL_SCHEME_REGEX)!=null}const S0=(n,e)=>{if(typeof fetch>"u"&&(e==null||e.fetchFunc==null))return null;{let t=!0;if(Array.isArray(n)?t=n.every(s=>ni(s)):t=ni(n),t)return qu(n,e)}return null};Ue.registerSaveRouter(S0);Ue.registerLoadRouter(S0);function qu(n,e){return new Wu(n,e)}function WT(n,e){return qu(n,e)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class $o{constructor(e){this.modelArtifacts=e}load(){return this.modelArtifacts}}class E0{constructor(e){this.saveHandler=e}save(e){return this.saveHandler(e)}}class qT{constructor(e){e.load&&(this.load=()=>Promise.resolve(e.load())),e.save&&(this.save=t=>Promise.resolve(e.save(t)))}}function GT(n,e,t,s){const r=arguments;return new qT(T0(...r))}function T0(n,e,t,s){return arguments.length===1?n.modelTopology!=null||n.weightSpecs!=null?new $o(n):(console.warn("Please call tf.io.fromMemory() with only one argument. The argument should be of type ModelArtifacts. The multi-argument signature of tf.io.fromMemory() has been deprecated and will be removed in a future release."),new $o({modelTopology:n})):(console.warn("Please call tf.io.fromMemory() with only one argument. The argument should be of type ModelArtifacts. The multi-argument signature of tf.io.fromMemory() has been deprecated and will be removed in a future release."),new $o({modelTopology:n,weightSpecs:e,weightData:t,trainingConfig:s}))}function HT(n){return new E0(n)}function KT(n){return new E0(n)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Gu=Object.freeze(Object.defineProperty({__proto__:null,CompositeArrayBuffer:Kt,browserFiles:MT,browserHTTPRequest:WT,concatenateArrayBuffers:Gx,copyModel:p2,decodeWeights:Fp,decodeWeightsStream:Mp,encodeWeights:Lx,fromMemory:GT,fromMemorySync:T0,getLoadHandlers:e2,getModelArtifactsForJSON:Vi,getModelArtifactsForJSONSync:Lp,getModelArtifactsInfoForJSON:Ws,getSaveHandlers:Qx,getWeightSpecs:Xo,http:qu,isHTTPScheme:ni,listModels:d2,loadWeights:LT,moveModel:m2,registerLoadRouter:Jx,registerSaveRouter:Zx,removeModel:f2,weightsLoaderFactory:k0,withSaveHandler:HT,withSaveHandlerSync:KT},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function XT(n,e,t){const s=A(n,"labels","confusionMatrix"),r=A(e,"predictions","confusionMatrix");O(t==null||t>0&&Number.isInteger(t),()=>`If provided, numClasses must be a positive integer, but got ${t}`),O(s.rank===1,()=>`Expected the rank of labels to be 1, but got ${s.rank}`),O(r.rank===1,()=>`Expected the rank of predictions to be 1, but got ${r.rank}`),O(s.shape[0]===r.shape[0],()=>`Mismatch in the number of examples: ${s.shape[0]} vs. ${r.shape[0]}. Labels and predictions should have the same number of elements.`),O(t>0&&Number.isInteger(t),()=>`numClasses is required to be a positive integer, but got ${t}`);const a=Da(je(s,"int32"),t),o=Da(je(r,"int32"),t),i=zs(a),u=Ae(i,o);return je(u,"int32")}const YT=R({confusionMatrix_:XT});/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const ZT=Object.freeze(Object.defineProperty({__proto__:null,confusionMatrix:YT},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */let ar,Fl=!1;function A0(n,e=3){if(e>4)throw new Error("Cannot construct Tensor with more than 4 channels from pixels.");if(n==null)throw new Error("pixels passed to tf.browser.fromPixels() can not be null");let t=!1,s=!1,r=!1,a=!1,o=!1,i=!1;if(n.data instanceof Uint8Array)t=!0;else if(typeof ImageData<"u"&&n instanceof ImageData)s=!0;else if(typeof HTMLVideoElement<"u"&&n instanceof HTMLVideoElement)r=!0;else if(typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement)a=!0;else if(n.getContext!=null)o=!0;else if(typeof ImageBitmap<"u"&&n instanceof ImageBitmap)i=!0;else throw new Error(`pixels passed to tf.browser.fromPixels() must be either an HTMLVideoElement, HTMLImageElement, HTMLCanvasElement, ImageData in browser, or OffscreenCanvas, ImageData in webworker or {data: Uint32Array, width: number, height: number}, but was ${n.constructor.name}`);if(As(Fo,P.backendName)!=null){const E={pixels:n},I={numChannels:e};return P.runKernel(Fo,E,I)}const[l,f]=r?[n.videoWidth,n.videoHeight]:[n.width,n.height];let g;if(o)g=n.getContext("2d").getImageData(0,0,l,f).data;else if(s||t)g=n.data;else if(a||r||i){if(ar==null)if(typeof document>"u")if(typeof OffscreenCanvas<"u"&&typeof OffscreenCanvasRenderingContext2D<"u")ar=new OffscreenCanvas(1,1).getContext("2d");else throw new Error("Cannot parse input in current context. Reason: OffscreenCanvas Context2D rendering is not supported.");else ar=document.createElement("canvas").getContext("2d",{willReadFrequently:!0});ar.canvas.width=l,ar.canvas.height=f,ar.drawImage(n,0,0,l,f),g=ar.getImageData(0,0,l,f).data}let b;if(e===4)b=new Int32Array(g);else{const E=l*f;b=new Int32Array(E*e);for(let I=0;I<E;I++)for(let T=0;T<e;++T)b[I*e+T]=g[I*4+T]}return Ou(b,[f,l,e],"int32")}function JT(n){return n!=null&&n.data instanceof Uint8Array}function QT(){return typeof window<"u"&&typeof ImageBitmap<"u"&&window.hasOwnProperty("createImageBitmap")}function e3(n){return n!=null&&n.width!==0&&n.height!==0}function t3(n){return QT()&&!(n instanceof ImageBitmap)&&e3(n)&&!JT(n)}async function n3(n,e=3){let t=null;if(me().getBool("WRAP_TO_IMAGEBITMAP")&&t3(n)){let s;try{s=await createImageBitmap(n,{premultiplyAlpha:"none"})}catch{s=null}s!=null&&s.width===n.width&&s.height===n.height?t=s:t=n}else t=n;return A0(t,e)}function $0(n){if(n.rank!==2&&n.rank!==3)throw new Error(`toPixels only supports rank 2 or 3 tensors, got rank ${n.rank}.`);const e=n.rank===2?1:n.shape[2];if(e>4||e===2)throw new Error(`toPixels only supports depth of size 1, 3 or 4 but got ${e}`);if(n.dtype!=="float32"&&n.dtype!=="int32")throw new Error(`Unsupported type for toPixels: ${n.dtype}. Please use float32 or int32 tensors.`)}function r3(n){const e=(n==null?void 0:n.alpha)||1;if(e>1||e<0)throw new Error(`Alpha value ${e} is suppoed to be in range [0 - 1].`)}async function s3(n,e){let t=A(n,"img","toPixels");if(!(n instanceof Ve)){const l=t;t=je(l,"int32"),l.dispose()}$0(t);const[s,r]=t.shape.slice(0,2),a=t.rank===2?1:t.shape[2],o=await t.data(),i=t.dtype==="float32"?255:1,u=new Uint8ClampedArray(r*s*4);for(let l=0;l<s*r;++l){const f=[0,0,0,255];for(let b=0;b<a;b++){const N=o[l*a+b];if(t.dtype==="float32"){if(N<0||N>1)throw new Error(`Tensor values for a float32 Tensor must be in the range [0 - 1] but encountered ${N}.`)}else if(t.dtype==="int32"&&(N<0||N>255))throw new Error(`Tensor values for a int32 Tensor must be in the range [0 - 255] but encountered ${N}.`);a===1?(f[0]=N*i,f[1]=N*i,f[2]=N*i):f[b]=N*i}const g=l*4;u[g+0]=Math.round(f[0]),u[g+1]=Math.round(f[1]),u[g+2]=Math.round(f[2]),u[g+3]=Math.round(f[3])}if(e!=null){Fl||As(Ri,P.backendName)!=null&&(console.warn("tf.browser.toPixels is not efficient to draw tensor on canvas. Please try tf.browser.draw instead."),Fl=!0),e.width=r,e.height=s;const l=e.getContext("2d"),f=new ImageData(u,r,s);l.putImageData(f,0,0)}return t!==n&&t.dispose(),u}function a3(n,e,t){let s=A(n,"img","draw");if(!(n instanceof Ve)){const o=s;s=je(o,"int32"),o.dispose()}$0(s),r3(t==null?void 0:t.imageOptions);const r={image:s},a={canvas:e,options:t};P.runKernel(Ri,r,a)}const I0=R({fromPixels_:A0}),o3=Object.freeze(Object.defineProperty({__proto__:null,draw:a3,fromPixels:I0,fromPixelsAsync:n3,toPixels:s3},Symbol.toStringTag,{value:"Module"}));function C0(n,e){const t=n.shape.length,s=e.shape.length;if(t<1)throw new Error(`tf.gatherND() expects the input to be rank 1 or higher, but the rank was ${t}.`);if(s<1)throw new Error(`tf.gatherND() expects the indices to be rank 1 or higher, but the rank was ${s}.`);if(e.dtype!=="int32")throw new Error(`tf.gatherND() expects the indices to be int32 type, but the dtype was ${e.dtype}.`);if(e.shape[s-1]>t)throw new Error(`index innermost dimension length must be <= tensor rank; saw: ${e.shape[s-1]} vs. ${t}`);if(Ce(n.shape)===0)throw new Error(`Requested more than 0 entries, but input is empty. Input shape: ${n.shape}.`);const r=e.shape,a=r[r.length-1];let o=1;for(let g=0;g<r.length-1;++g)o*=r[g];const i=n.shape,u=r.slice();u.pop();let l=1;for(let g=a;g<t;++g)l*=i[g],u.push(i[g]);const f=[...rs(n.shape).map(g=>g/l),1].slice(0,a);return[u,o,l,f]}const i3=Object.freeze(Object.defineProperty({__proto__:null,prepareAndValidate:C0},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const ri=-2,u3=-1;function c3(n,e,t){const s=n.shape.length;O(s===e.length,()=>`Error in slice${s}D: Length of begin ${e} must match the rank of the array (${s}).`),O(s===t.length,()=>`Error in slice${s}D: Length of size ${t} must match the rank of the array (${s}).`);for(let r=0;r<s;++r)O(e[r]+t[r]<=n.shape[r],()=>`Error in slice${s}D: begin[${r}] + size[${r}] (${e[r]+t[r]}) would overflow input.shape[${r}] (${n.shape[r]})`)}function l3(n){const e=[];let t=0;for(;n>0;)n&1&&e.push(t),n/=2,t++;return e}function h3(n,e,t){const s=[];for(let r=0;r<n.length;r++)s[r]=Math.ceil((e[r]-n[r])/t[r]);return s}function O0(n,e,t,s){const r=[...n];for(let a=r.length;a<s.length;a++)r.push(1);for(let a=0;a<t;a++)a===0?r[e]=1:(r.splice(e,0,1),r.pop());return r}function j0(n,e,t){return t<=n?t:t-(e-1)}function D0(n,e){const t=[];for(let s=0;s<n;s++)t.push(e+s);return t}function d3(n,e,t,s,r,a,o,i,u){const l=n.length;let f=new Array(l),g=new Array(l),b=new Array(l);if(e.length&&t>0){const N=e[0],E=t+1;f=R0(o,N,E,s,n),g=F0(i,N,E,r,n),b=O0(a,N,E,n)}else for(let N=0;N<l;N++)f[N]=M0(o,s,a,n,N,u),g[N]=z0(i,r,a,n,N,u),b[N]=P0(a,N,u);return{begin:f,end:g,strides:b}}function R0(n,e,t,s,r){const a=[...r],o=D0(t,e);for(let i=0;i<a.length;i++)if(o.indexOf(i)>-1)a[i]=0;else{const u=j0(e,t,i);let l=s[u];n&1<<u&&(l=0),a[i]=l}return a}function F0(n,e,t,s,r){const a=[...r],o=D0(t,e);for(let i=0;i<a.length;i++)if(o.indexOf(i)>-1)a[i]=Number.MAX_SAFE_INTEGER;else{const u=j0(e,t,i);let l=s[u];n&1<<u&&(l=Number.MAX_SAFE_INTEGER),a[i]=l}for(let i=0;i<a.length;i++){const u=r[i];a[i]<0&&(a[i]+=u),a[i]=Es(0,a[i],r[i])}return a}function P0(n,e,t){let s=n[e];return(t&1<<e||s==null)&&(s=1),s}function M0(n,e,t,s,r,a){let o=e[r];const i=t[r]||1;(n&1<<r||a&1<<r||o==null)&&(i>0?o=Number.MIN_SAFE_INTEGER:o=Number.MAX_SAFE_INTEGER);const u=s[r];return o<0&&(o+=u),o=Es(0,o,u-1),o}function z0(n,e,t,s,r,a){let o=e[r];const i=t[r]||1;(n&1<<r||a&1<<r||o==null)&&(i>0?o=Number.MAX_SAFE_INTEGER:o=Number.MIN_SAFE_INTEGER);const u=s[r];return o<0&&(o+=u),i>0?o=Es(0,o,u):o=Es(-1,o,u-1),o}function f3(n,e,t){let s=t.length;for(let r=0;r<t.length;r++)if(t[r]>1){s=r;break}for(let r=s+1;r<t.length;r++)if(e[r]>0||t[r]!==n[r])return!1;return!0}function p3(n,e){let t=n.length>0?n[n.length-1]:1;for(let s=0;s<n.length-1;s++)t+=n[s]*e[s];return t}function m3(n,e,t){let s;const r=n.shape.length;typeof e=="number"?s=[e,...new Array(r-1).fill(0)]:e.length<r?s=e.concat(new Array(r-e.length).fill(0)):s=e.slice(),s.forEach(o=>{O(o!==-1,()=>"slice() does not support negative begin indexing.")});let a;return t==null?a=new Array(r).fill(-1):typeof t=="number"?a=[t,...new Array(r-1).fill(-1)]:t.length<r?a=t.concat(new Array(r-t.length).fill(-1)):a=t,a=a.map((o,i)=>o>=0?o:(O(o===-1,()=>`Negative size values should be exactly -1 but got ${o} for the slice() size at index ${i}.`),n.shape[i]-s[i])),[s,a]}function g3(n,e,t,s,r,a,o,i,u){let l;if(s==null?(l=new Array(e.length),l.fill(1)):l=s,o!=null&&o&o-1)throw new Error("Multiple ellipses in slice is not allowed.");let f=!1;const g={dims:l.length,numAddAxisAfterEllipsis:0,begin:e.slice(),end:t.slice(),strides:l.slice(),beginMask:r,endMask:a,ellipsisMask:o,newAxisMask:i,shrinkAxisMask:u};for(let D=0;D<g.dims;D++)f&&1<<D&i&&g.numAddAxisAfterEllipsis++,1<<D&o&&(f=!0);f||(g.ellipsisMask|=1<<g.dims,g.dims++);const b={dims:n.length,beginMask:0,endMask:0,beginValid:!1,endValid:!1};y3(g,b);let N=!0,E=!0,I=!0;const T=[],F=[];for(let D=0;D<n.length;++D){if(b.strides[D]===0)throw Error(`strides[${D}] must be non-zero`);const C=!!(b.shrinkAxisMask&1<<D),U=n[D];if(U===-1){T.push(C?1:-1);continue}const G=[b.beginMask&1<<D,b.endMask&1<<D],ee=[b.strides[D]>0?0:-1,b.strides[D]>0?U:U-1];if(C&&b.strides[D]<=0)throw Error("only stride 1 allowed on non-range indexing.");I=I&&b.strides[D]===1;const re=!!(b.beginMask&1<<D&&b.endMask&1<<D);if(b.beginValid&&b.endValid){if(C){const Y=b.begin[D]<0?U+b.begin[D]:b.begin[D];if(b.begin[D]=Y,b.end[D]=b.begin[D]+1,Y<0||Y>=U)throw Error(`slice index ${b.begin[D]} of dimension ${D} out of bounds.`)}else b.begin[D]=Pl(b.begin[D],0,b.strides[D],U,G,ee),b.end[D]=Pl(b.end[D],1,b.strides[D],U,G,ee);const V=b.strides[D]===1&&b.begin[D]===0&&b.end[D]===U;N=N&&V,E=E&&(D===0&&b.strides[D]===1||V)}else N=N&&b.strides[D]===1&&re,E=E&&(D===0&&b.strides[D]===1||re);let Z,se=!1;if(b.beginValid&&b.endValid?(Z=b.end[D]-b.begin[D],se=!0):C?(Z=1,se=!0):re&&U>=0&&(b.strides[D]<0?Z=-U:Z=U,se=!0),se){let V;Z===0||Z<0!=b.strides[D]<0?V=0:V=Math.trunc(Z/b.strides[D])+(Z%b.strides[D]!==0?1:0),T.push(V)}else T.push(-1)}for(let D=0;D<b.finalShapeGatherIndices.length;++D){const C=b.finalShapeGatherIndices[D];C>=0?F.push(T[C]):C===ri&&F.push(1)}return{finalShapeSparse:F.filter((D,C)=>b.finalShapeGatherIndices[C]!==ri),finalShape:F,isIdentity:N,sliceDim0:E,isSimpleSlice:I,begin:b.begin,end:b.end,strides:b.strides}}function y3(n,e){e.beginMask=0,e.endMask=0,e.shrinkAxisMask=0;let t=0;e.beginValid=n.begin!=null,e.endValid=n.end!=null,e.begin=new Array(e.dims),e.end=new Array(e.dims),e.strides=new Array(e.dims),e.finalShapeGatherIndices=[],e.finalShapeGatherIndicesSparse=[],e.inputShapeGatherIndicesSparse=new Array(e.dims);for(let s=0;s<n.dims;s++)if(1<<s&n.ellipsisMask){const r=Math.min(e.dims-(n.dims-s)+1+n.numAddAxisAfterEllipsis,e.dims);for(;t<r;t++)e.begin[t]=0,e.end[t]=0,e.strides[t]=1,e.beginMask|=1<<t,e.endMask|=1<<t,e.finalShapeGatherIndices.push(t),e.finalShapeGatherIndicesSparse.push(-1),e.inputShapeGatherIndicesSparse[t]=s}else if(1<<s&n.newAxisMask)e.finalShapeGatherIndices.push(ri),e.finalShapeGatherIndicesSparse.push(-1);else{if(t===e.begin.length)throw Error(`Index out of range using input dim ${t}; input has only ${e.dims} dims, ${e.begin.length}.`);n.begin!=null&&(e.begin[t]=n.begin[s]),n.end!=null&&(e.end[t]=n.end[s]),e.strides[t]=n.strides[s],n.beginMask&1<<s&&(e.beginMask|=1<<t),n.endMask&1<<s&&(e.endMask|=1<<t),n.shrinkAxisMask&1<<s?(e.finalShapeGatherIndices.push(u3),e.finalShapeGatherIndicesSparse.push(-1),e.shrinkAxisMask|=1<<t):(e.finalShapeGatherIndices.push(t),e.finalShapeGatherIndicesSparse.push(s)),e.inputShapeGatherIndicesSparse[t]=s,t++}}function Pl(n,e,t,s,r,a){if(r[e])return t>0?a[e]:a[e+1&1];{const o=n<0?s+n:n;return o<a[0]?a[0]:o>a[1]?a[1]:o}}const L0=Object.freeze(Object.defineProperty({__proto__:null,assertParamsValid:c3,computeFlatOffset:p3,computeOutShape:h3,getNormalizedAxes:d3,isSliceContinous:f3,maskToAxes:l3,parseSliceParams:m3,sliceInfo:g3,startForAxis:M0,startIndicesWithElidedDims:R0,stopForAxis:z0,stopIndicesWithElidedDims:F0,stridesForAxis:P0,stridesWithElidedDims:O0},Symbol.toStringTag,{value:"Module"}));/** @license See the LICENSE file. */const b3="4.22.0";/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class B0{static sgd(e){return new oo(e)}static momentum(e,t,s=!1){return new Uu(e,t,s)}static rmsprop(e,t=.9,s=0,r=null,a=!1){return new Vu(e,t,s,r,a)}static adam(e=.001,t=.9,s=.999,r=null){return new Lu(e,t,s,r)}static adadelta(e=.001,t=.95,s=null){return new Mu(e,t,s)}static adamax(e=.002,t=.9,s=.999,r=null,a=0){return new Bu(e,t,s,r,a)}static adagrad(e,t=.1){return new zu(e,t)}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const v3=B0;/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const w3=(()=>typeof requestAnimationFrame<"u"?requestAnimationFrame:typeof setImmediate<"u"?setImmediate:n=>n())();function x3(){return new Promise(n=>w3(()=>n()))}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function N3(n,e){const t=n[0].length;n.forEach((r,a)=>{O(r.length===t,()=>`Error in concat${t}D: rank of tensors[${a}] must be the same as the rank of the rest (${t})`)}),O(e>=0&&e<t,()=>`Error in concat${t}D: axis must be between 0 and ${t-1}.`);const s=n[0];n.forEach((r,a)=>{for(let o=0;o<t;o++)O(o===e||r[o]===s[o],()=>`Error in concat${t}D: Shape of tensors[${a}] (${r}) does not match the shape of the rest (${s}) along the non-concatenated axis ${a}.`)})}function _3(n,e){const t=n[0].slice();for(let s=1;s<n.length;s++)t[e]+=n[s][e];return t}/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */var en;(function(n){n[n.FIRST_DIM_SIZE=0]="FIRST_DIM_SIZE",n[n.VALUE_ROWIDS=1]="VALUE_ROWIDS",n[n.ROW_LENGTHS=2]="ROW_LENGTHS",n[n.ROW_SPLITS=3]="ROW_SPLITS",n[n.ROW_LIMITS=4]="ROW_LIMITS",n[n.ROW_STARTS=5]="ROW_STARTS"})(en||(en={}));function k3(n,e,t){let s=new Array;if(t==null&&e==null)return s;if(e==null)for(;s.length<n+t.length;)s.push(-1);else s=e.slice();if(t==null)return s;if(n+t.length!==s.length)throw new Error(`rt input.shape and shape=${e} are incompatible: rt input.rank = ${n+t.length}, but shape.rank = ${s.length}`);for(let r=1;r<t.length;++r){const a=t[r],o=s[s.length-t.length+r],i=s[o];if(a>=0)if(i>=0){if(i!==a)throw new Error(`rt input.shape and shape=${e} are incompatible: rt input.shape[${r+n}] = ${a} but shape[${r+n}] = ${i}`)}else s[o]=a}return s}function S3(n){const e={FIRST_DIM_SIZE:en.FIRST_DIM_SIZE,VALUE_ROWIDS:en.VALUE_ROWIDS,ROW_LENGTHS:en.ROW_LENGTHS,ROW_SPLITS:en.ROW_SPLITS,ROW_LIMITS:en.ROW_LIMITS,ROW_STARTS:en.ROW_STARTS},t=[];for(const s of n)if(s in e)t.push(e[s]);else break;return t}function E3(n){return n.length===0?0:n[0]===en.FIRST_DIM_SIZE?n.length-1:n.length}function T3(n,e){if(n==null||e==null)return;const t=n.length,s=e.length;if(t>=s)throw new Error(`defaultValue.shape=${n} and ragged tensor flatValues.shape=${e}, are incompatible: defaultValue.rank = ${t} must be less than ragged tensor input flatValues.rank = ${s})`);for(let r=0;r<Math.min(t,s-1);++r){const a=n[r],o=e[r+1];if(a>=0&&o>=0&&a!==1&&a!==o)throw new Error(`defaultValue.shape=${n}, and ragged tensor input flatValues.shape=${e} are incompatible: defaultValue.shape[${r-n.length}] = ${a} but ragged tensor input.flatValues.shape[${r-n.length}] = ${o}`)}}/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Hu=30;function A3(n){return n<=Hu?n:Ea(n,Math.floor(Math.sqrt(n)))}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function $3(n,e,t){const s=t*(typeof n=="number"?n:n[0]),r=e*(typeof n=="number"?n:n[1]);return[s,r]}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function I3(n,e,t,s=!0){let r=[];if(s)r=r.concat(e.slice(0)),r.push(n[0]/t),r=r.concat(n.slice(1));else{r=r.concat(n[0]);const a=e.length;for(let o=0;o<a;++o)r=r.concat([n[o+1]/e[o],e[o]]);r=r.concat(n.slice(a+1))}return r}function C3(n,e,t=!0){const s=[];if(t){s.push(e);for(let r=e+1;r<n;++r)r<=2*e?(s.push(r),s.push(r-(e+1))):s.push(r)}else{const r=[],a=[];for(let o=1;o<n;++o)o>=e*2+1||o%2===1?a.push(o):r.push(o);s.push(...r),s.push(0),s.push(...a)}return s}function O3(n,e,t,s=!0){const r=[];s?r.push(n[0]/t):r.push(n[0]*t);for(let a=1;a<n.length;++a)a<=e.length?s?r.push(e[a-1]*n[a]):r.push(n[a]/e[a-1]):r.push(n[a]);return r}function j3(n,e){const t=[0];for(let s=0;s<e;++s)t.push(n[s][0]);return t}function D3(n,e,t){const s=n.slice(0,1);for(let r=0;r<t;++r)s.push(n[r+1]-e[r][0]-e[r][1]);return s}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const R3=1.7580993408473768,F3=1.0507009873554805;/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const P3=.3275911,M3=.254829592,z3=-.284496736,L3=1.421413741,B3=-1.453152027,U3=1.061405429;/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function V3(n,e){if(n.length!==e.length)throw new Error(`Cannot merge real and imag arrays of different lengths. real:${n.length}, imag: ${e.length}.`);const t=new Float32Array(n.length*2);for(let s=0;s<t.length;s+=2)t[s]=n[s/2],t[s+1]=e[s/2];return t}function W3(n){const e=new Float32Array(n.length/2),t=new Float32Array(n.length/2);for(let s=0;s<n.length;s+=2)e[s/2]=n[s],t[s/2]=n[s+1];return{real:e,imag:t}}function q3(n){const e=Math.ceil(n.length/4),t=new Float32Array(e),s=new Float32Array(e);for(let r=0;r<n.length;r+=4)t[Math.floor(r/4)]=n[r],s[Math.floor(r/4)]=n[r+1];return{real:t,imag:s}}function G3(n){const e=Math.floor(n.length/4),t=new Float32Array(e),s=new Float32Array(e);for(let r=2;r<n.length;r+=4)t[Math.floor(r/4)]=n[r],s[Math.floor(r/4)]=n[r+1];return{real:t,imag:s}}function H3(n,e){const t=n[e*2],s=n[e*2+1];return{real:t,imag:s}}function K3(n,e,t,s){n[s*2]=e,n[s*2+1]=t}function X3(n,e){const t=new Float32Array(n/2),s=new Float32Array(n/2);for(let r=0;r<Math.ceil(n/2);r++){const a=(e?2:-2)*Math.PI*(r/n);t[r]=Math.cos(a),s[r]=Math.sin(a)}return{real:t,imag:s}}function Y3(n,e,t){const s=(t?2:-2)*Math.PI*(n/e),r=Math.cos(s),a=Math.sin(s);return{real:r,imag:a}}/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Io="->",Z3=/->/g,Ml=",",zl="...";function J3(n,e){n=n.replace(/\s/g,"");const t=(n.length-n.replace(Z3,"").length)/Io.length;if(t<1)throw new Error("Equations without an arrow are not supported.");if(t>1)throw new Error(`Equation must contain exactly one arrow ("${Io}").`);const[s,r]=n.split(Io);O(s.indexOf(zl)===-1,()=>`The ellipsis notation ("${zl}") is not supported yet.`);const a=s.split(Ml),o=a.length;if(e!==o)throw new Error(`Expected ${o} input tensors, received ${e}`);if(o>2)throw new Error("Support for more than 2 input tensors is not implemented yet.");const i=[];for(let b=0;b<r.length;++b){const N=r[b];if(!a.some(E=>E.indexOf(N)!==-1))throw new Error(`Output subscripts contain the label ${N} not present in the input subscripts.`);i.indexOf(N)===-1&&i.push(N)}for(let b=0;b<s.length;++b){const N=s[b];i.indexOf(N)===-1&&N!==Ml&&i.push(N)}const u=new Array(a.length);for(let b=0;b<o;++b){if(new Set(a[b].split("")).size!==a[b].length)throw new Error(`Found duplicate axes in input component ${a[b]}. Support for duplicate axes in input is not implemented yet.`);u[b]=[];for(let N=0;N<a[b].length;++N)u[b].push(i.indexOf(a[b][N]))}const l=i.length,f=r.length,g=[];for(let b=f;b<l;++b)g.push(b);return{allDims:i,summedDims:g,idDims:u}}function Q3(n,e){let t=new Array(n);t.fill(-1);for(let r=0;r<e.length;++r)t[e[r]]=r;const s=[];for(let r=0;r<n;++r)t[r]===-1&&s.push(r);return t=t.filter(r=>r!==-1),{permutationIndices:t,expandDims:s}}function eA(n,e,t){const s=new Array(n);for(let r=0;r<t.length;++r){const a=t[r].shape;for(let o=0;o<e[r].length;++o)s[e[r][o]]===void 0?s[e[r][o]]=a[o]:O(s[e[r][o]]===a[o],()=>`Expected dimension ${s[e[r][o]]} at axis ${o} of input shaped ${JSON.stringify(a)}, but got dimension ${a[o]}`)}}function tA(n,e){const t=n,s=[];let r=0;n.length===0&&t.push(-1),r=n.length+1;for(let o=0;o<r;++o)s.push([]);const a=[];for(let o=0;o<t.length;++o){const i=t[o],u=rA(e,i);for(const l of u)a.indexOf(l)===-1&&(s[o].push(l),a.push(l))}return{path:t,steps:s}}function nA(n){return n.every((e,t)=>e===t)}function rA(n,e){const t=[];for(let s=0;s<n.length;++s)(n[s].length===0||n[s].indexOf(e)!==-1||e===-1)&&t.push(s);return t}function sA(n,e,t=0){let s=[];if(typeof e=="number")O(n.shape[t]%e===0,()=>"Number of splits must evenly divide the axis."),s=new Array(e).fill(n.shape[t]/e);else{const r=e.reduce((o,i)=>(i===-1&&(o+=1),o),0);O(r<=1,()=>"There should be only one negative value in split array.");const a=e.indexOf(-1);if(a!==-1){const o=e.reduce((i,u)=>u>0?i+u:i);e[a]=n.shape[t]-o}O(n.shape[t]===e.reduce((o,i)=>o+i),()=>"The sum of sizes must match the size of the axis dimension."),s=e}return s}/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function aA(n){return`Received SparseTensor with denseShape[0] = 0 but
  indices.shape[0] = ${n}`}function oA(n,e){return`indices(${n}, 0) is invalid: ${e} < 0`}function iA(n,e,t){return`indices(${n}, 0) is invalid: ${e} >= ${t}`}/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function uA(n,e){return`only one output dimension may be -1, not both ${n} and ${e}`}function cA(n,e){return`size ${n} must be non-negative, not ${e}`}function lA(){return"reshape cannot infer the missing input size for an empty tensor unless all specified input sizes are non-zero"}function hA(n,e){const t=Ce(n),s=Ce(e);return`Input to reshape is a SparseTensor with ${t}
  dense values, but the requested shape requires a multiple of ${s}. inputShape=${n} outputShape= ${e}`}function dA(n,e){const t=Ce(n),s=Ce(e);return`Input to reshape is a tensor with ${t} dense values, but the requested shape has ${s}. inputShape=${n} outputShape=${e}`}/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function fA(){return"segment ids must be >= 0"}function pA(){return"segment ids are not increasing"}function mA(n,e){return`Segment id ${n} out of range [0, ${e}), possibly because segmentIds input is not sorted.`}function gA(n,e,t){return`Bad: indices[${n}] == ${e} out of range [0, ${t})`}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function yA(n,e){let t=!1,s;for(n<=Hu?(s=n,t=!0):s=Ea(n,Math.floor(Math.sqrt(n)));!t;)s>e||s===n?t=!0:s=Ea(n,s+1);return s}function bA(n,e,t){const s=[],r=n.length;for(let a=0;a<r;a++)a!==e?s.push(n[a]):s.push(t);return s}function vA(n,e,t,s){const r=e.shape.length,a=n.shape.length;if(s!==0&&(s<-r||s>r))throw new Error(`Expect batchDims in the range of [-${r}, ${r}], but got ${s}`);if(s<0&&(s+=r),s>a)throw new Error(`batchDims (${s}) must be less than rank(x) (
    ${a}).`);if(t<s)throw new Error(`batchDims (${s}) must be less than or equal to axis (${t}).`);for(let g=0;g<s;++g)if(n.shape[g]!==e.shape[g])throw new Error(`x.shape[${g}]: ${n.shape[g]} should be equal to indices.shape[${g}]: ${e.shape[g]}.`);const o=n.shape[t],i=[];let u=1,l=1,f=1;for(let g=0;g<s;++g)i.push(n.shape[g]),u*=n.shape[g];for(let g=s;g<t;g++)i.push(n.shape[g]),l*=n.shape[g];for(let g=s;g<r;g++)i.push(e.shape[g]);for(let g=t+1;g<a;g++)i.push(n.shape[g]),f*=n.shape[g];return{batchSize:u,sliceSize:f,outerSize:l,dimSize:o,outputShape:i}}const wA=Object.freeze(Object.defineProperty({__proto__:null,collectGatherOpShapeInfo:vA,computeOutShape:bA,segOpComputeOptimalWindowSize:yA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function xA(n){try{return n.map(e=>$a(e))}catch(e){throw new Error(`Failed to decode encoded string bytes into utf-8, error: ${e}`)}}function NA(n){return n.map(e=>Vs(e))}const _A=Object.freeze(Object.defineProperty({__proto__:null,ERF_A1:M3,ERF_A2:z3,ERF_A3:L3,ERF_A4:B3,ERF_A5:U3,ERF_P:P3,PARALLELIZE_THRESHOLD:Hu,get RowPartitionType(){return en},SELU_SCALE:F3,SELU_SCALEALPHA:R3,applyActivation:so,assertAndGetBroadcastShape:Ge,assertAxesAreInnerMostDims:WN,assertParamsConsistent:N3,assignToTypedArray:K3,axesAreInnerMostDims:Qi,calculateShapes:Hg,checkEinsumDimSizes:eA,checkPadOnDimRoundingMode:Mt,combineLocations:Lm,combineRaggedTensorToTensorShapes:k3,complexWithEvenIndex:q3,complexWithOddIndex:G3,computeConv2DInfo:qs,computeConv3DInfo:im,computeDefaultPad:Gi,computeDilation2DInfo:z2,computeOptimalWindowSize:A3,computeOutAndReduceShapes:VN,computeOutShape:_3,computePool2DInfo:om,computePool3DInfo:L2,convertConv2DDataFormat:um,decodeEinsumEquation:J3,eitherStridesOrDilationsAreOne:_n,expandShapeToKeepDim:Ks,exponent:Y3,exponents:X3,fromStringArrayToUint8:NA,fromUint8ToStringArray:xA,getAxesPermutation:qN,getBroadcastDims:Rm,getComplexWithIndex:H3,getEinsumComputePath:tA,getEinsumPermutation:Q3,getFusedBiasGradient:ro,getFusedDyActivation:no,getImageCenter:$3,getInnerMostAxes:HN,getPermuted:C3,getRaggedRank:E3,getReductionAxes:Yi,getReshaped:I3,getReshapedPermuted:O3,getRowPartitionTypesHelper:S3,getSliceBeginCoords:j3,getSliceSize:D3,getSparseFillEmptyRowsIndicesDenseShapeMismatch:aA,getSparseFillEmptyRowsNegativeIndexErrorMessage:oA,getSparseFillEmptyRowsOutOfRangeIndexErrorMessage:iA,getSparseReshapeEmptyTensorZeroOutputDimErrorMessage:lA,getSparseReshapeInputOutputMismatchErrorMessage:dA,getSparseReshapeInputOutputMultipleErrorMessage:hA,getSparseReshapeMultipleNegativeOneOutputDimErrorMessage:uA,getSparseReshapeNegativeOutputDimErrorMessage:cA,getSparseSegmentReductionIndicesOutOfRangeErrorMessage:gA,getSparseSegmentReductionNegativeSegmentIdsErrorMessage:fA,getSparseSegmentReductionNonIncreasingSegmentIdsErrorMessage:pA,getSparseSegmentReductionSegmentIdOutOfRangeErrorMessage:mA,getUndoAxesPermutation:GN,isIdentityPermutation:nA,log:Lw,mergeRealAndImagArrays:V3,prepareAndValidate:C0,prepareSplitSize:sA,segment_util:wA,shouldFuse:ao,slice_util:L0,splitRealAndImagArrays:W3,stridesOrDilationsArePositive:xr,tupleValuesAreOne:Ds,upcastType:Ga,validateDefaultValueShape:T3,validateInput:eo,validateUpdateShape:ju,warn:Dn},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const kA=Object.freeze(Object.defineProperty({__proto__:null,nonMaxSuppressionV3Impl:d0,nonMaxSuppressionV4Impl:f0,nonMaxSuppressionV5Impl:p0,whereImpl:t0},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2017 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */CT();const SA=Object.freeze(Object.defineProperty({__proto__:null,Abs:Sh,Acos:Eh,Acosh:Th,AdadeltaOptimizer:Mu,AdagradOptimizer:zu,AdamOptimizer:Lu,AdamaxOptimizer:Bu,Add:ji,AddN:Ah,All:$h,Any:Ih,ArgMax:Ch,ArgMin:Oh,Asin:jh,Asinh:Dh,Atan:Rh,Atan2:Ph,Atanh:Fh,AvgPool:Mh,AvgPool3D:zh,AvgPool3DGrad:Nw,AvgPoolGrad:xw,BatchMatMul:Lh,BatchToSpaceND:Bh,Bincount:Uh,BitwiseAnd:Vh,BroadcastArgs:Wh,BroadcastTo:_w,Cast:Di,Ceil:qh,ClipByValue:Gh,Complex:Hh,ComplexAbs:Kh,Concat:Xh,Conv2D:Yh,Conv2DBackpropFilter:Zh,Conv2DBackpropInput:Jh,Conv3D:Qh,Conv3DBackpropFilterV2:kw,Conv3DBackpropInputV2:ed,Cos:td,Cosh:nd,CropAndResize:ad,Cumprod:rd,Cumsum:sd,DataStorage:Qv,DenseBincount:od,DepthToSpace:id,DepthwiseConv2dNative:ud,DepthwiseConv2dNativeBackpropFilter:cd,DepthwiseConv2dNativeBackpropInput:ld,Diag:hd,Dilation2D:dd,Dilation2DBackpropFilter:Ew,Dilation2DBackpropInput:Sw,Draw:Ri,get ENV(){return Ci},Einsum:pd,Elu:md,EluGrad:Tw,Environment:_h,Equal:yd,Erf:gd,Exp:bd,ExpandDims:vd,Expm1:wd,FFT:xd,Fill:Nd,FlipLeftRight:_d,Floor:kd,FloorDiv:Sd,FromPixels:Fo,FusedBatchNorm:Ed,FusedConv2D:Mo,FusedDepthwiseConv2D:zo,GatherNd:Ad,GatherV2:Td,Greater:$d,GreaterEqual:Id,IFFT:Cd,Identity:Fi,Imag:Od,IsFinite:jd,IsInf:Dd,IsNan:Rd,KernelBackend:dh,LRN:qd,LRNGrad:Cw,LeakyRelu:Fd,Less:Pd,LessEqual:Md,LinSpace:zd,Log:Ld,Log1p:Bd,LogSoftmax:$w,LogicalAnd:Ud,LogicalNot:Vd,LogicalOr:Wd,LogicalXor:Aw,LowerBound:Iw,MatrixBandPart:Ow,Max:Gd,MaxPool:Kd,MaxPool3D:Xd,MaxPool3DGrad:Dw,MaxPoolGrad:jw,MaxPoolWithArgmax:Yd,Maximum:Hd,Mean:Zd,Min:Jd,Minimum:Qd,MirrorPad:ef,Mod:tf,MomentumOptimizer:Uu,Multinomial:nf,Multiply:rf,Neg:sf,NonMaxSuppressionV3:of,NonMaxSuppressionV4:uf,NonMaxSuppressionV5:cf,NotEqual:af,OP_SCOPE_SUFFIX:Bi,OneHot:hf,OnesLike:lf,Optimizer:Qn,OptimizerConstructors:B0,Pack:df,PadV2:ff,Pool:Rw,Pow:pf,Prelu:mf,Prod:gf,RMSPropOptimizer:Vu,RaggedGather:yf,RaggedRange:bf,RaggedTensorToTensor:vf,Range:wf,get Rank(){return Vo},Real:xf,RealDiv:fd,Reciprocal:Nf,get Reduction(){return dt},Relu:_f,Relu6:Tf,Reshape:kf,ResizeBilinear:Ef,ResizeBilinearGrad:Pw,ResizeNearestNeighbor:Sf,ResizeNearestNeighborGrad:Fw,Reverse:Af,RotateWithOffset:pp,Round:$f,Rsqrt:If,SGDOptimizer:oo,ScatterNd:Cf,SearchSorted:jf,Select:Df,Selu:Rf,Sigmoid:Lf,Sign:zf,Sin:Pf,Sinh:Mf,Slice:Ff,Softmax:Gf,Softplus:Bf,SpaceToBatchND:Wf,SparseFillEmptyRows:Hf,SparseReshape:Kf,SparseSegmentMean:Xf,SparseSegmentSum:Yf,SparseToDense:Zf,SplitV:qf,Sqrt:Uf,Square:Mw,SquaredDifference:Jf,StaticRegexReplace:Qf,Step:fp,StridedSlice:ep,StringNGrams:tp,StringSplit:np,StringToHashBucketFast:rp,Sub:sp,Sum:Vf,Tan:ap,Tanh:op,Tensor:Ve,TensorBuffer:Ia,TensorScatterUpdate:Of,Tile:Pi,TopK:ip,Transform:up,Transpose:ba,Unique:cp,Unpack:lp,UnsortedSegmentSum:hp,UpperBound:zw,Variable:Is,ZerosLike:dp,_FusedMatMul:Po,abs:_t,acos:Kp,acosh:Xp,add:pe,addN:Yp,all:Zp,any:Jp,argMax:Qp,argMin:em,asin:tm,asinh:nm,atan:rm,atan2:sm,atanh:am,avgPool:Hi,avgPool3d:cm,backend:Rp,backend_util:_A,basicLSTMCell:lm,batchNorm:Gs,batchNorm2d:hm,batchNorm3d:dm,batchNorm4d:fm,batchToSpaceND:Ki,bincount:Xi,bitwiseAnd:pm,booleanMaskAsync:n0,broadcastArgs:mm,broadcastTo:_s,broadcast_util:jN,browser:o3,buffer:rn,cast:je,ceil:gm,clipByValue:ym,clone:wn,complex:Nn,concat:it,concat1d:bm,concat2d:vm,concat3d:wm,concat4d:xm,conv1d:Nm,conv2d:Hs,conv2dTranspose:km,conv3d:Sm,conv3dTranspose:Em,copyRegisteredKernels:Ww,cos:Tm,cosh:Am,cosineWindow:to,cumprod:$m,cumsum:Im,customGrad:an,denseBincount:Cm,deprecationWarn:Tx,depthToSpace:Om,depthwiseConv2d:Ha,device_util:xx,diag:jm,dilation2d:Dm,disableDeprecationWarnings:Ex,dispose:ft,disposeVariables:Ax,div:Fe,divNoNan:Fm,dot:Pm,dropout:i0,einsum:ur,elu:Ji,enableDebugMode:Sx,enableProdMode:kx,enclosingPowerOfTwo:Ru,engine:$x,ensureShape:Mm,env:me,equal:Zi,erf:zm,euclideanNorm:Um,exp:Kn,expandDims:mn,expm1:Vm,eye:eu,fft:Ja,fill:ss,findBackend:Fx,findBackendFactory:Px,floor:tu,floorDiv:qi,fused:c0,gather:nu,gatherND:o0,gather_util:i3,getBackend:Dp,getGradient:Lo,getKernel:As,getKernelsForBackend:Ta,grad:x_,grads:N_,greater:Ys,greaterEqual:ru,ifft:Ms,imag:Zs,image:Pu,inTopKAsync:u0,io:Gu,irfft:$u,isFinite:Wm,isInf:qm,isNaN:Gm,keep:Vt,kernel_impls:kA,leakyRelu:su,less:ja,lessEqual:Ka,linalg:y0,linspace:Hm,localResponseNormalization:Km,log:Jr,log1p:au,logSigmoid:Ym,logSoftmax:Zm,logSumExp:iu,logicalAnd:Rs,logicalNot:uu,logicalOr:cu,logicalXor:Jm,losses:b0,lowerBound:Qm,matMul:Ae,math:ZT,max:gr,maxPool:lu,maxPool3d:eg,maxPoolWithArgmax:tg,maximum:hu,mean:Fs,memory:Ix,meshgrid:ng,min:Oa,minimum:Ps,mirrorPad:rg,mod:sg,moments:ag,movingAverage:r0,mul:ie,multiRNNCell:og,multinomial:ig,neg:qt,nextFrame:x3,norm:Xs,notEqual:du,oneHot:Da,ones:Mn,onesLike:ug,op:R,outerProduct:cg,pad:as,pad1d:lg,pad2d:hg,pad3d:dg,pad4d:fg,pool:pg,pow:Zr,prelu:pu,print:Wi,prod:mg,profile:Cx,raggedGather:gg,raggedRange:yg,raggedTensorToTensor:bg,rand:vg,randomGamma:_g,randomNormal:Su,randomStandardNormal:kg,randomUniform:Za,randomUniformInt:Sg,range:Qr,ready:Dx,real:es,reciprocal:Eg,registerBackend:Mx,registerGradient:Bw,registerKernel:mp,relu:Js,relu6:Eu,removeBackend:Rx,reshape:ne,reverse:Yn,reverse1d:Tg,reverse2d:Ag,reverse3d:$g,reverse4d:Ig,rfft:Qa,round:Tu,rsqrt:Cg,scalar:_e,scatterND:s0,scatter_util:xS,searchSorted:Ya,selu:Og,separableConv2d:jg,serialization:$T,setBackend:jx,setPlatform:zx,setdiff1dAsync:Dg,sigmoid:mr,sign:Rg,signal:g0,sin:Fg,sinh:Pg,slice:Ie,slice1d:Mg,slice2d:zg,slice3d:Lg,slice4d:Bg,slice_util:L0,softmax:Au,softplus:ou,spaceToBatchND:fu,sparse:v0,sparseToDense:a0,spectral:m0,split:ts,sqrt:sn,square:Pt,squaredDifference:Iu,squeeze:Qs,stack:on,step:Cu,stridedSlice:Ug,string:w0,sub:ve,sum:Re,sumOutType:dx,tan:Vg,tanh:Ca,tensor:Wt,tensor1d:Ct,tensor2d:Vr,tensor3d:Ou,tensor4d:Wg,tensor5d:qg,tensor6d:Gg,tensorScatterUpdate:Kg,tensor_util:mx,test_util:Dk,tidy:Se,tile:Ur,time:Ox,topk:Xg,train:v3,transpose:zs,truncatedNormal:Yg,unique:Zg,unregisterGradient:Vw,unregisterKernel:Uw,unsortedSegmentSum:Jg,unstack:Jn,upcastType:Ga,upperBound:Qg,util:tx,valueAndGrad:__,valueAndGrads:k_,variable:e0,variableGrads:Xm,version_core:b3,where:xn,whereAsync:Du,zeros:Xn,zerosLike:Tt},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const EA=me();EA.registerFlag("KEEP_INTERMEDIATE_TENSORS",()=>!1,n=>{n&&console.warn("Keep intermediate tensors is ON. This will print the values of all intermediate tensors during model inference. Not all models support this mode. For details, check e2e/benchmarks/ model_config.js. This significantly impacts performance.")});/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * =============================================================================
 */var xt;(function(n){n[n.DT_INVALID=0]="DT_INVALID",n[n.DT_FLOAT=1]="DT_FLOAT",n[n.DT_DOUBLE=2]="DT_DOUBLE",n[n.DT_INT32=3]="DT_INT32",n[n.DT_UINT8=4]="DT_UINT8",n[n.DT_INT16=5]="DT_INT16",n[n.DT_INT8=6]="DT_INT8",n[n.DT_STRING=7]="DT_STRING",n[n.DT_COMPLEX64=8]="DT_COMPLEX64",n[n.DT_INT64=9]="DT_INT64",n[n.DT_BOOL=10]="DT_BOOL",n[n.DT_QINT8=11]="DT_QINT8",n[n.DT_QUINT8=12]="DT_QUINT8",n[n.DT_QINT32=13]="DT_QINT32",n[n.DT_BFLOAT16=14]="DT_BFLOAT16",n[n.DT_QINT16=15]="DT_QINT16",n[n.DT_QUINT16=16]="DT_QUINT16",n[n.DT_UINT16=17]="DT_UINT16",n[n.DT_COMPLEX128=18]="DT_COMPLEX128",n[n.DT_HALF=19]="DT_HALF",n[n.DT_RESOURCE=20]="DT_RESOURCE",n[n.DT_VARIANT=21]="DT_VARIANT",n[n.DT_UINT32=22]="DT_UINT32",n[n.DT_UINT64=23]="DT_UINT64",n[n.DT_FLOAT_REF=101]="DT_FLOAT_REF",n[n.DT_DOUBLE_REF=102]="DT_DOUBLE_REF",n[n.DT_INT32_REF=103]="DT_INT32_REF",n[n.DT_UINT8_REF=104]="DT_UINT8_REF",n[n.DT_INT16_REF=105]="DT_INT16_REF",n[n.DT_INT8_REF=106]="DT_INT8_REF",n[n.DT_STRING_REF=107]="DT_STRING_REF",n[n.DT_COMPLEX64_REF=108]="DT_COMPLEX64_REF",n[n.DT_INT64_REF=109]="DT_INT64_REF",n[n.DT_BOOL_REF=110]="DT_BOOL_REF",n[n.DT_QINT8_REF=111]="DT_QINT8_REF",n[n.DT_QUINT8_REF=112]="DT_QUINT8_REF",n[n.DT_QINT32_REF=113]="DT_QINT32_REF",n[n.DT_BFLOAT16_REF=114]="DT_BFLOAT16_REF",n[n.DT_QINT16_REF=115]="DT_QINT16_REF",n[n.DT_QUINT16_REF=116]="DT_QUINT16_REF",n[n.DT_UINT16_REF=117]="DT_UINT16_REF",n[n.DT_COMPLEX128_REF=118]="DT_COMPLEX128_REF",n[n.DT_HALF_REF=119]="DT_HALF_REF",n[n.DT_RESOURCE_REF=120]="DT_RESOURCE_REF",n[n.DT_VARIANT_REF=121]="DT_VARIANT_REF",n[n.DT_UINT32_REF=122]="DT_UINT32_REF",n[n.DT_UINT64_REF=123]="DT_UINT64_REF"})(xt||(xt={}));var Ll;(function(n){(function(e){e[e.LEGACY=0]="LEGACY",e[e.V1=1]="V1",e[e.V2=2]="V2"})(n.CheckpointFormatVersion||(n.CheckpointFormatVersion={}))})(Ll||(Ll={}));/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const TA={};function U0(n){return TA[n]}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function w(n,e,t,s,r){const a=e.inputParams[n];if(a&&a.inputIndexStart!==void 0){const i=a.inputIndexStart,u=a.inputIndexEnd===0?void 0:a.inputIndexEnd===void 0?i+1:a.inputIndexEnd,l=i<0?e.inputNames.length+i:i;if(a.type==="tensor")return nt(e.inputNames[l],t,s,r);if(a.type==="tensors"){const b=e.inputs.slice(i,u);return e.inputNames.slice(i,u).filter((E,I)=>{var T;return((T=b[I])===null||T===void 0?void 0:T.op)!=="NoOp"}).map(E=>nt(E,t,s,r))}const f=nt(e.inputNames[l],t,s,r),g=f.dataSync();return a.type==="number"?g[0]:pr(f.shape,g)}const o=e.attrParams[n];return o&&o.value}function nt(n,e,t,s){const[r,a]=Nt(n,t);if(s!=null){const i=s.getHashTableHandleByName(r);if(i!=null)return i}const o=t.currentContextIds.find(i=>!!e[Ra(r,i)]);return o!==void 0?e[Ra(r,o)][a]:void 0}function Bl(n,e,t){return e[Ra(n,t.currentContextId)]}function gn(n,e){const[t,s,r]=Nt(n,e);return[Ra(t,e&&e.currentContextId),s,r]}function Ra(n,e){return e?`${n}-${e}`:n}function Nt(n,e){if(n==="")return["",0,void 0];const t=e!=null&&e.parseNodeNameCache!=null;if(t){const a=e.parseNodeNameCache.get(n);if(a!=null)return a}const s=n.split(":");let r;if(s.length===1)r=[n,0,void 0];else{const a=s[0],o=s.length===3?s[1]:void 0,i=Number(s[s.length-1]);r=[a,i,o]}return t&&e.parseNodeNameCache.set(n,r),r}function xa(n,e,t){let s=w("pad",n,e,t);if(s==="explicit"){s=w("explicitPaddings",n,e,t);const r=[[0,0],[0,0],[0,0],[0,0]];for(let a=0;a<4;a++)r[a][0]=s[a*2],r[a][1]=s[a*2+1];return r}return s}function yn(n){return n.kept?n:wn(n)}/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const AA=[{tfOpName:"Add",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"AddV2",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"AddN",category:"arithmetic",inputs:[{start:0,end:0,name:"tensors",type:"tensors"}]},{tfOpName:"BiasAdd",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0}]},{tfOpName:"Sub",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"RealDiv",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Div",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"DivNoNan",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"FloorDiv",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Mul",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Maximum",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Minimum",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Pow",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"SquaredDifference",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Mod",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"FloorMod",category:"arithmetic",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]}],$A=Object.freeze(Object.defineProperty({__proto__:null,json:AA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const IA=[{tfOpName:"Abs",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Acos",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Asin",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Atan",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Atan2",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"y",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Ceil",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"ClipByValue",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"clipValueMin",type:"number"},{start:2,name:"clipValueMax",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Complex",category:"basic_math",inputs:[{start:0,name:"real",type:"tensor"},{start:1,name:"imag",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"ComplexAbs",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Cos",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Cosh",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Elu",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Exp",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Floor",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Log",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Imag",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"Tout",name:"outputType",type:"dtype",notSupported:!0}]},{tfOpName:"Neg",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Real",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"Tout",name:"outputType",type:"dtype",notSupported:!0}]},{tfOpName:"Prelu",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"alpha",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Relu",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Relu6",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Selu",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Sigmoid",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Sin",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Sinh",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Sqrt",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Rsqrt",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Square",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Tan",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Tanh",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Sign",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Round",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Expm1",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Log1p",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Reciprocal",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Softplus",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Asinh",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Acosh",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Atanh",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Erf",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"LeakyRelu",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"alpha",name:"alpha",type:"number",defaultValue:.2},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"IsNan",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"IsFinite",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"IsInf",category:"basic_math",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]}],CA=Object.freeze(Object.defineProperty({__proto__:null,json:IA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const OA=[{tfOpName:"EmptyTensorList",category:"control",inputs:[{start:0,name:"elementShape",type:"shape"},{start:1,name:"maxNumElements",type:"number"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"LoopCond",category:"control",inputs:[{start:0,name:"pred",type:"tensor"}]},{tfOpName:"Switch",category:"control",inputs:[{start:0,name:"data",type:"tensor"},{start:1,name:"pred",type:"tensor"}]},{tfOpName:"Merge",category:"control",inputs:[{start:0,end:0,name:"tensors",type:"tensors"}]},{tfOpName:"Enter",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"frame_name",name:"frameName",type:"string"},{tfName:"is_constant",name:"isConstant",type:"bool"}]},{tfOpName:"Exit",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"NextIteration",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"TensorArrayV3",category:"control",inputs:[{start:0,name:"size",type:"number"}],attrs:[{tfName:"dtype",name:"dtype",type:"dtype"},{tfName:"element_shape",name:"elementShape",type:"shape"},{tfName:"dynamic_size",name:"dynamicSize",type:"bool"},{tfName:"clear_after_read",name:"clearAfterRead",type:"bool"},{tfName:"identical_element_shapes",name:"identicalElementShapes",type:"bool"},{tfName:"tensor_array_name",name:"name",type:"string"}]},{tfOpName:"TensorArrayWriteV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"index",type:"number"},{start:2,name:"tensor",type:"tensor"},{start:3,name:"flowIn",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"TensorArrayReadV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"index",type:"number"},{start:2,name:"flowIn",type:"number"}],attrs:[{tfName:"dtype",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"TensorArrayGatherV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"indices",type:"number[]"},{start:2,name:"flowIn",type:"number"}],attrs:[{tfName:"dtype",name:"dtype",type:"dtype"},{tfName:"element_shape",name:"elementShape",type:"shape"}]},{tfOpName:"TensorArrayScatterV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"indices",type:"number[]"},{start:2,name:"tensor",type:"tensor"},{start:3,name:"flowIn",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"TensorArrayConcatV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"flowIn",type:"number"}],attrs:[{tfName:"dtype",name:"dtype",type:"dtype"},{tfName:"element_shape_except0",name:"elementShapeExcept0",type:"shape",notSupported:!0}]},{tfOpName:"TensorArraySplitV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"tensor",type:"tensor"},{start:2,name:"lengths",type:"number[]"},{start:3,name:"flowIn",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"TensorArraySizeV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"},{start:1,name:"flowIn",type:"number"}]},{tfOpName:"TensorArrayCloseV3",category:"control",inputs:[{start:0,name:"tensorArrayId",type:"tensor"}]},{tfOpName:"StatelessIf",category:"control",inputs:[{start:0,name:"cond",type:"tensor"},{start:1,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"then_branch",name:"thenBranch",type:"func"},{tfName:"else_branch",name:"elseBranch",type:"func"}]},{tfOpName:"If",category:"control",inputs:[{start:0,name:"cond",type:"tensor"},{start:1,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"then_branch",name:"thenBranch",type:"func"},{tfName:"else_branch",name:"elseBranch",type:"func"}]},{tfOpName:"StatelessWhile",category:"control",inputs:[{start:0,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"cond",name:"cond",type:"func"},{tfName:"body",name:"body",type:"func"}]},{tfOpName:"While",category:"control",inputs:[{start:0,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"cond",name:"cond",type:"func"},{tfName:"body",name:"body",type:"func"}]},{tfOpName:"TensorListScatter",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"},{start:1,name:"indices",type:"number[]"},{start:2,name:"elementShape",type:"shape"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListScatterV2",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"},{start:1,name:"indices",type:"number[]"},{start:2,name:"elementShape",type:"shape"},{start:3,name:"numElements",type:"number"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListGather",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"indices",type:"number[]"},{start:2,name:"elementShape",type:"shape"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListGetItem",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"index",type:"number"},{start:2,name:"elementShape",type:"shape"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListSetItem",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"index",type:"number"},{start:2,name:"tensor",type:"tensor"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListReserve",category:"control",inputs:[{start:0,name:"elementShape",type:"shape"},{start:1,name:"numElements",type:"number"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListFromTensor",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"},{start:1,name:"elementShape",type:"shape"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListStack",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"elementShape",type:"shape"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"},{tfName:"num_elements",name:"numElements",type:"dtype"}]},{tfOpName:"TensorListSplit",category:"control",inputs:[{start:0,name:"tensor",type:"tensor"},{start:1,name:"elementShape",type:"shape"},{start:2,name:"lengths",type:"number[]"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListConcat",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"}],attrs:[{tfName:"element_shape",name:"elementShape",type:"shape"},{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListConcatV2",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"}],attrs:[{tfName:"element_shape",name:"elementShape",type:"shape"},{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListPopBack",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"elementShape",type:"shape"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListPushBack",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"tensor",type:"tensor"}],attrs:[{tfName:"element_dtype",name:"elementDType",type:"dtype"}]},{tfOpName:"TensorListLength",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"}]},{tfOpName:"TensorListResize",category:"control",inputs:[{start:0,name:"tensorListId",type:"tensor"},{start:1,name:"size",type:"number"}]}],jA=Object.freeze(Object.defineProperty({__proto__:null,json:OA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const DA=[{tfOpName:"AvgPool",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0},{tfName:"ksize",name:"kernelSize",type:"number[]"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"MaxPool",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0},{tfName:"ksize",name:"kernelSize",type:"number[]"},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[],notSupported:!0},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"MaxPoolWithArgmax",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"ksize",name:"kernelSize",type:"number[]"},{tfName:"include_batch_in_index",name:"includeBatchInIndex",type:"bool"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"AvgPool3D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0},{tfName:"ksize",name:"kernelSize",type:"number[]"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"MaxPool3D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0},{tfName:"ksize",name:"kernelSize",type:"number[]"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Conv1D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"}],attrs:[{tfName:"stride",name:"stride",type:"number"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NWC"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"dilation",name:"dilation",type:"number",defaultValue:1}]},{tfOpName:"Conv2D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"useCudnnOnGpu",name:"useCudnnOnGpu",type:"bool"},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NHWC"},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[]},{tfName:"dilations",name:"dilations",type:"number[]"}]},{tfOpName:"_FusedConv2D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"},{start:2,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"num_args",name:"numArgs",type:"number"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[]},{tfName:"use_cudnn_on_gpu",name:"useCudnnOnGpu",type:"bool",defaultValue:!0},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NHWC"},{tfName:"dilations",name:"dilations",type:"number[]",defaultValue:[1,1,1,1]},{tfName:"fused_ops",name:"fusedOps",type:"string[]",defaultValue:[]},{tfName:"epsilon",name:"epsilon",type:"number",defaultValue:1e-4},{tfName:"leakyrelu_alpha",name:"leakyreluAlpha",type:"number",defaultValue:.2}]},{tfOpName:"Conv2DBackpropInput",category:"convolution",inputs:[{start:2,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"},{start:0,name:"outputShape",type:"number[]"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[]},{tfName:"dilations",name:"dilations",type:"number[]",notSupported:!0}]},{tfOpName:"DepthwiseConv2d",category:"convolution",inputs:[{start:0,name:"input",type:"tensor"},{start:1,name:"filter",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NHWC"},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[]},{tfName:"dilations",name:"dilations",type:"number[]"}]},{tfOpName:"DepthwiseConv2dNative",category:"convolution",inputs:[{start:0,name:"input",type:"tensor"},{start:1,name:"filter",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NHWC"},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[]},{tfName:"dilations",name:"dilations",type:"number[]"}]},{tfOpName:"FusedDepthwiseConv2dNative",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"},{start:2,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"num_args",name:"numArgs",type:"number"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NHWC"},{tfName:"dilations",name:"dilations",type:"number[]",defaultValue:[1,1,1,1]},{tfName:"fused_ops",name:"fusedOps",type:"string[]",defaultValue:[]},{tfName:"explicit_paddings",name:"explicitPaddings",type:"number[]",defaultValue:[]}]},{tfOpName:"Conv3D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"padding",name:"pad",type:"string"},{tfName:"data_format",name:"dataFormat",type:"string",defaultValue:"NHWC"},{tfName:"dilations",name:"dilations",type:"number[]"}]},{tfOpName:"Dilation2D",category:"convolution",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"filter",type:"tensor"}],attrs:[{tfName:"strides",name:"strides",type:"number[]"},{tfName:"rates",name:"dilations",type:"number[]"},{tfName:"padding",name:"pad",type:"string"}]}],RA=Object.freeze(Object.defineProperty({__proto__:null,json:DA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const FA=[{tfOpName:"Fill",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"},{start:1,name:"value",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"LinSpace",category:"creation",inputs:[{start:0,name:"start",type:"number"},{start:1,name:"stop",type:"number"},{start:2,name:"num",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"OneHot",category:"creation",inputs:[{start:0,name:"indices",type:"tensor"},{start:1,name:"depth",type:"number"},{start:2,name:"onValue",type:"number",defaultValue:1},{start:3,name:"offValue",type:"number",defaultValue:0}],attrs:[{tfName:"axis",name:"axis",type:"number",notSupported:!0},{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"Ones",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"}],attrs:[{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"OnesLike",category:"creation",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"dtype",name:"dtype",type:"dtype"}]},{tfOpName:"RandomStandardNormal",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"}],attrs:[{tfName:"seed",name:"seed",type:"number",defaultValue:0},{tfName:"seed2",name:"seed2",type:"number",defaultValue:0,notSupported:!0},{tfName:"dtype",name:"dtype",type:"dtype"},{tfName:"T",name:"T",type:"number",notSupported:!0}]},{tfOpName:"RandomUniform",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"}],attrs:[{tfName:"minval",name:"minval",type:"number",defaultValue:0},{tfName:"maxval",name:"maxval",type:"number",defaultValue:1},{tfName:"dtype",name:"dtype",type:"dtype"},{tfName:"seed",name:"seed",type:"number",defaultValue:0},{tfName:"seed2",name:"seed2",type:"number",defaultValue:0,notSupported:!0},{tfName:"T",name:"T",type:"number",notSupported:!0}]},{tfOpName:"RandomUniformInt",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"}],attrs:[{tfName:"minval",name:"minval",type:"number"},{tfName:"maxval",name:"maxval",type:"number"},{tfName:"seed",name:"seed",type:"number",defaultValue:0},{tfName:"seed2",name:"seed2",type:"number",defaultValue:0,notSupported:!0}]},{tfOpName:"Range",category:"creation",inputs:[{start:0,name:"start",type:"number"},{start:1,name:"stop",type:"number"},{start:2,name:"step",type:"number",defaultValue:0}],attrs:[{tfName:"Tidx",name:"dtype",type:"dtype"}]},{tfOpName:"TruncatedNormal",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"}],attrs:[{tfName:"means",name:"mean",type:"number",defaultValue:0},{tfName:"stddev",name:"stdDev",type:"number",defaultValue:1},{tfName:"seed",name:"seed",type:"number"},{tfName:"seed2",name:"seed2",type:"number",defaultValue:0,notSupported:!0},{tfName:"dtype",name:"dtype",type:"dtype"},{tfName:"T",name:"T",type:"number",notSupported:!0}]},{tfOpName:"Zeros",category:"creation",inputs:[{start:0,name:"shape",type:"number[]"}],attrs:[{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"ZerosLike",category:"creation",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"Multinomial",category:"creation",inputs:[{start:0,name:"logits",type:"tensor"},{start:1,name:"numSamples",type:"number"}],attrs:[{tfName:"seed",name:"seed",type:"number"},{tfName:"seed2",name:"seed2",type:"number"},{tfName:"T",name:"dtype",type:"dtype"},{tfName:"output_dtype",name:"output_dtype",type:"dtype"}]}],PA=Object.freeze(Object.defineProperty({__proto__:null,json:FA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const MA=[{tfOpName:"NonMaxSuppressionV2",category:"dynamic",inputs:[{start:0,name:"boxes",type:"tensor"},{start:1,name:"scores",type:"tensor"},{start:2,name:"maxOutputSize",type:"number"},{start:3,name:"iouThreshold",type:"number"}]},{tfOpName:"NonMaxSuppressionV3",category:"dynamic",inputs:[{start:0,name:"boxes",type:"tensor"},{start:1,name:"scores",type:"tensor"},{start:2,name:"maxOutputSize",type:"number"},{start:3,name:"iouThreshold",type:"number"},{start:4,name:"scoreThreshold",type:"number"}]},{tfOpName:"NonMaxSuppressionV4",category:"dynamic",inputs:[{start:0,name:"boxes",type:"tensor"},{start:1,name:"scores",type:"tensor"},{start:2,name:"maxOutputSize",type:"number"},{start:3,name:"iouThreshold",type:"number"},{start:4,name:"scoreThreshold",type:"number"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0},{tfName:"T_threshold",name:"threshold",type:"dtype",notSupported:!0},{tfName:"pad_to_max_output_size",name:"padToMaxOutputSize",type:"bool"}]},{tfOpName:"NonMaxSuppressionV5",category:"dynamic",inputs:[{start:0,name:"boxes",type:"tensor"},{start:1,name:"scores",type:"tensor"},{start:2,name:"maxOutputSize",type:"number"},{start:3,name:"iouThreshold",type:"number"},{start:4,name:"scoreThreshold",type:"number"},{start:5,name:"softNmsSigma",type:"number"}]},{tfOpName:"Where",category:"dynamic",inputs:[{start:0,name:"condition",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"ListDiff",category:"dynamic",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"y",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]}],zA=Object.freeze(Object.defineProperty({__proto__:null,json:MA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const LA=[{tfOpName:"LowerBound",category:"evaluation",inputs:[{start:0,name:"sortedSequence",type:"tensor"},{start:1,name:"values",type:"tensor"}]},{tfOpName:"TopKV2",category:"evaluation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"k",type:"number"}],attrs:[{tfName:"sorted",name:"sorted",type:"bool"}]},{tfOpName:"UpperBound",category:"evaluation",inputs:[{start:0,name:"sortedSequence",type:"tensor"},{start:1,name:"values",type:"tensor"}]},{tfOpName:"Unique",category:"evaluation",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"UniqueV2",category:"evaluation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number"}]}],BA=Object.freeze(Object.defineProperty({__proto__:null,json:LA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const UA=[{tfOpName:"PlaceholderWithDefault",category:"graph",inputs:[{start:0,name:"default",type:"tensor"}],attrs:[{tfName:"shape",name:"shape",type:"shape"},{tfName:"dtype",name:"dtype",type:"dtype"}]},{tfOpName:"Placeholder",category:"graph",attrs:[{tfName:"shape",name:"shape",type:"shape"},{tfName:"dtype",name:"dtype",type:"dtype"}]},{tfOpName:"Const",category:"graph"},{tfOpName:"Identity",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"IdentityN",category:"graph",inputs:[{start:0,end:0,name:"x",type:"tensors"}]},{tfOpName:"Snapshot",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"Rank",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"Size",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"Shape",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"ShapeN",category:"graph",inputs:[{start:0,end:0,name:"x",type:"tensors"}]},{tfOpName:"Print",category:"graph",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"data",type:"tensors"}],attrs:[{tfName:"message",name:"message",type:"string"},{tfName:"first_n",name:"firstN",type:"number",notSupported:!0},{tfName:"summarize",name:"summarize",type:"number",defaultValue:3}]},{tfOpName:"NoOp",category:"graph",inputs:[]},{tfOpName:"StopGradient",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"FakeQuantWithMinMaxVars",category:"graph",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"min",name:"min",type:"number"},{tfName:"max",name:"max",type:"number"}]}],VA=Object.freeze(Object.defineProperty({__proto__:null,json:UA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const WA=[{tfOpName:"HashTable",category:"hash_table",inputs:[],attrs:[{tfName:"shared_name",name:"sharedName",type:"string"},{tfName:"use_node_name_sharing",name:"useNodeNameSharing",type:"bool"},{tfName:"key_dtype",name:"keyDType",type:"dtype"},{tfName:"value_dtype",name:"valueDType",type:"dtype"}]},{tfOpName:"HashTableV2",category:"hash_table",inputs:[],attrs:[{tfName:"shared_name",name:"sharedName",type:"string"},{tfName:"use_node_name_sharing",name:"useNodeNameSharing",type:"bool"},{tfName:"key_dtype",name:"keyDType",type:"dtype"},{tfName:"value_dtype",name:"valueDType",type:"dtype"}]},{tfOpName:"LookupTableImport",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"},{start:1,name:"keys",type:"tensor"},{start:2,name:"values",type:"tensor"}],attrs:[{tfName:"Tin",name:"tIn",type:"dtype",notSupported:!0},{tfName:"Tout",name:"tOut",type:"dtype",notSupported:!0}]},{tfOpName:"LookupTableImportV2",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"},{start:1,name:"keys",type:"tensor"},{start:2,name:"values",type:"tensor"}],attrs:[{tfName:"Tin",name:"tIn",type:"dtype",notSupported:!0},{tfName:"Tout",name:"tOut",type:"dtype",notSupported:!0}]},{tfOpName:"LookupTableFind",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"},{start:1,name:"keys",type:"tensor"},{start:2,name:"defaultValue",type:"tensor"}],attrs:[{tfName:"Tin",name:"tIn",type:"dtype",notSupported:!0},{tfName:"Tout",name:"tOut",type:"dtype",notSupported:!0}]},{tfOpName:"LookupTableFindV2",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"},{start:1,name:"keys",type:"tensor"},{start:2,name:"defaultValue",type:"tensor"}],attrs:[{tfName:"Tin",name:"tIn",type:"dtype",notSupported:!0},{tfName:"Tout",name:"tOut",type:"dtype",notSupported:!0}]},{tfOpName:"LookupTableSize",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"}]},{tfOpName:"LookupTableSizeV2",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"}]},{tfOpName:"InitializeTable",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"},{start:1,name:"keys",type:"tensor"},{start:2,name:"values",type:"tensor"}]},{tfOpName:"InitializeTableV2",category:"hash_table",inputs:[{start:0,name:"tableHandle",type:"tensor"},{start:1,name:"keys",type:"tensor"},{start:2,name:"values",type:"tensor"}]}],qA=Object.freeze(Object.defineProperty({__proto__:null,json:WA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const GA=[{tfOpName:"ResizeBilinear",category:"image",inputs:[{start:0,name:"images",type:"tensor"},{start:1,name:"size",type:"number[]"}],attrs:[{tfName:"align_corners",name:"alignCorners",type:"bool"},{tfName:"half_pixel_centers",name:"halfPixelCenters",type:"bool"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"ResizeNearestNeighbor",category:"image",inputs:[{start:0,name:"images",type:"tensor"},{start:1,name:"size",type:"number[]"}],attrs:[{tfName:"align_corners",name:"alignCorners",type:"bool"},{tfName:"half_pixel_centers",name:"halfPixelCenters",type:"bool"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"CropAndResize",category:"image",inputs:[{start:0,name:"image",type:"tensor"},{start:1,name:"boxes",type:"tensor"},{start:2,name:"boxInd",type:"tensor"},{start:3,name:"cropSize",type:"number[]"}],attrs:[{tfName:"method",name:"method",type:"string"},{tfName:"extrapolation_value",name:"extrapolationValue",type:"number"}]},{tfOpName:"ImageProjectiveTransformV3",category:"image",inputs:[{start:0,name:"images",type:"tensor"},{start:1,name:"transforms",type:"tensor"},{start:2,name:"outputShape",type:"number[]"},{start:3,name:"fillValue",type:"number"}],attrs:[{tfName:"interpolation",name:"interpolation",type:"string"},{tfName:"fill_mode",name:"fillMode",type:"string"}]}],HA=Object.freeze(Object.defineProperty({__proto__:null,json:GA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const KA=[{tfOpName:"Equal",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"NotEqual",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Greater",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"GreaterEqual",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Less",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"LessEqual",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"LogicalAnd",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"LogicalNot",category:"logical",inputs:[{start:0,name:"a",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"LogicalOr",category:"logical",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Select",category:"logical",inputs:[{start:0,name:"condition",type:"tensor"},{start:1,name:"a",type:"tensor"},{start:2,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"SelectV2",category:"logical",inputs:[{start:0,name:"condition",type:"tensor"},{start:1,name:"a",type:"tensor"},{start:2,name:"b",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"BitwiseAnd",category:"logical",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"y",type:"tensor"}]}],XA=Object.freeze(Object.defineProperty({__proto__:null,json:KA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const YA=[{tfOpName:"_FusedMatMul",category:"matrices",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"},{start:2,end:0,name:"args",type:"tensors"}],attrs:[{tfName:"num_args",name:"numArgs",type:"number"},{tfName:"fused_ops",name:"fusedOps",type:"string[]",defaultValue:[]},{tfName:"epsilon",name:"epsilon",type:"number",defaultValue:1e-4},{tfName:"transpose_a",name:"transposeA",type:"bool",defaultValue:!1},{tfName:"transpose_b",name:"transposeB",type:"bool",defaultValue:!1},{tfName:"leakyrelu_alpha",name:"leakyreluAlpha",type:"number",defaultValue:.2},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"MatMul",category:"matrices",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"transpose_a",name:"transposeA",type:"bool",defaultValue:!1},{tfName:"transpose_b",name:"transposeB",type:"bool",defaultValue:!1},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"BatchMatMul",category:"matrices",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"adj_x",name:"transposeA",type:"bool",defaultValue:!1},{tfName:"adj_y",name:"transposeB",type:"bool",defaultValue:!1},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"BatchMatMulV2",category:"matrices",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"b",type:"tensor"}],attrs:[{tfName:"adj_x",name:"transposeA",type:"bool",defaultValue:!1},{tfName:"adj_y",name:"transposeB",type:"bool",defaultValue:!1},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Transpose",category:"matrices",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"perm",type:"number[]"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Einsum",category:"matrices",inputs:[{start:0,end:0,name:"tensors",type:"tensors"}],attrs:[{tfName:"equation",name:"equation",type:"string"},{tfName:"N",name:"n",type:"number",defaultValue:2},{tfName:"T",name:"dtype",type:"dtype"}]},{tfOpName:"MatrixBandPart",category:"matrices",inputs:[{start:0,name:"a",type:"tensor"},{start:1,name:"numLower",type:"tensor"},{start:1,name:"numUpper",type:"tensor"}]}],ZA=Object.freeze(Object.defineProperty({__proto__:null,json:YA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const JA=[{tfOpName:"EuclideanNorm",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool",defaultValue:!1}]},{tfOpName:"FusedBatchNorm",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"scale",type:"tensor"},{start:2,name:"offset",type:"tensor"},{start:3,name:"mean",type:"tensor"},{start:4,name:"variance",type:"tensor"}],attrs:[{tfName:"epsilon",name:"epsilon",type:"number",defaultValue:.001},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0}]},{tfOpName:"FusedBatchNormV2",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"scale",type:"tensor"},{start:2,name:"offset",type:"tensor"},{start:3,name:"mean",type:"tensor"},{start:4,name:"variance",type:"tensor"}],attrs:[{tfName:"epsilon",name:"epsilon",type:"number",defaultValue:.001},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0}]},{tfOpName:"FusedBatchNormV3",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"scale",type:"tensor"},{start:2,name:"offset",type:"tensor"},{start:3,name:"mean",type:"tensor"},{start:4,name:"variance",type:"tensor"}],attrs:[{tfName:"epsilon",name:"epsilon",type:"number",defaultValue:.001},{tfName:"data_format",name:"dataFormat",type:"string",notSupported:!0}]},{tfOpName:"LRN",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"depth_radius",name:"radius",type:"number",defaultValue:5},{tfName:"bias",name:"bias",type:"number",defaultValue:1},{tfName:"alpha",name:"alpha",type:"number",defaultValue:1},{tfName:"beta",name:"beta",type:"number",defaultValue:.5}]},{tfOpName:"Softmax",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"LogSoftmax",category:"normalization",inputs:[{start:0,name:"x",type:"tensor"}]}],QA=Object.freeze(Object.defineProperty({__proto__:null,json:JA},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const e$=[{tfOpName:"Bincount",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"size",type:"number"},{start:2,name:"weights",type:"tensor"}]},{tfOpName:"DenseBincount",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"size",type:"number"},{start:2,name:"weights",type:"tensor"}],attrs:[{tfName:"binary_output",name:"binaryOutput",type:"bool"}]},{tfOpName:"Max",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"}]},{tfOpName:"Mean",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"}]},{tfOpName:"Min",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"}]},{tfOpName:"Sum",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"}]},{tfOpName:"All",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"}]},{tfOpName:"Any",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"}]},{tfOpName:"ArgMax",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number"}]},{tfOpName:"ArgMin",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number"}]},{tfOpName:"Prod",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}],attrs:[{tfName:"keep_dims",name:"keepDims",type:"bool"},{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"Cumprod",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number"}],attrs:[{tfName:"exclusive",name:"exclusive",type:"bool"},{tfName:"reverse",name:"reverse",type:"bool"}]},{tfOpName:"Cumsum",category:"reduction",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number"}],attrs:[{tfName:"exclusive",name:"exclusive",type:"bool"},{tfName:"reverse",name:"reverse",type:"bool"}]}],t$=Object.freeze(Object.defineProperty({__proto__:null,json:e$},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const n$=[{tfOpName:"ConcatV2",category:"slice_join",inputs:[{start:0,end:-1,name:"tensors",type:"tensors"},{start:-1,name:"axis",type:"number"}],attrs:[{tfName:"N",name:"n",type:"number",defaultValue:2}]},{tfOpName:"Concat",category:"slice_join",inputs:[{start:1,end:0,name:"tensors",type:"tensors"},{start:0,name:"axis",type:"number"}],attrs:[{tfName:"N",name:"n",type:"number",defaultValue:2}]},{tfOpName:"GatherV2",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"indices",type:"tensor"},{start:2,name:"axis",type:"number",defaultValue:0}],attrs:[{tfName:"batch_dims",name:"batchDims",type:"number",defaultValue:0}]},{tfOpName:"Gather",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"indices",type:"tensor"}],attrs:[{tfName:"validate_indices",name:"validateIndices",type:"bool",notSupported:!0}]},{tfOpName:"Reverse",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"dims",type:"bool[]"}]},{tfOpName:"ReverseV2",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number[]"}]},{tfOpName:"Slice",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"begin",type:"number[]"},{start:2,name:"size",type:"number[]"}]},{tfOpName:"StridedSlice",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"begin",type:"number[]"},{start:2,name:"end",type:"number[]"},{start:3,name:"strides",type:"number[]"}],attrs:[{tfName:"begin_mask",name:"beginMask",type:"number",defaultValue:0},{tfName:"end_mask",name:"endMask",type:"number",defaultValue:0},{tfName:"new_axis_mask",name:"newAxisMask",type:"number",defaultValue:0},{tfName:"ellipsis_mask",name:"ellipsisMask",type:"number",defaultValue:0},{tfName:"shrink_axis_mask",name:"shrinkAxisMask",type:"number",defaultValue:0}]},{tfOpName:"Pack",category:"slice_join",inputs:[{start:0,end:0,name:"tensors",type:"tensors"}],attrs:[{tfName:"axis",name:"axis",type:"number",defaultValue:0}]},{tfOpName:"Unpack",category:"slice_join",inputs:[{start:0,name:"tensor",type:"tensor"}],attrs:[{tfName:"axis",name:"axis",type:"number",defaultValue:0},{tfName:"num",name:"num",type:"number",defaultValue:0,notSupported:!0}]},{tfOpName:"Tile",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"reps",type:"number[]"}]},{tfOpName:"Split",category:"slice_join",inputs:[{start:0,name:"axis",type:"number",defaultValue:0},{start:1,name:"x",type:"tensor"}],attrs:[{tfName:"num_split",name:"numOrSizeSplits",type:"number",defaultValue:1}]},{tfOpName:"SplitV",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"numOrSizeSplits",type:"number[]"},{start:2,name:"axis",type:"number",defaultValue:0}]},{tfOpName:"ScatterNd",category:"slice_join",inputs:[{start:0,name:"indices",type:"tensor"},{start:1,name:"values",type:"tensor"},{start:2,name:"shape",type:"number[]"}]},{tfOpName:"GatherNd",category:"slice_join",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"indices",type:"tensor"}]},{tfOpName:"SparseToDense",category:"slice_join",inputs:[{start:0,name:"sparseIndices",type:"tensor"},{start:1,name:"outputShape",type:"number[]"},{start:2,name:"sparseValues",type:"tensor"},{start:3,name:"defaultValue",type:"tensor"}],attrs:[{tfName:"validate_indices",name:"validateIndices",type:"bool",defaultValue:!1,notSupported:!0}]},{tfOpName:"TensorScatterUpdate",category:"slice_join",inputs:[{start:0,name:"tensor",type:"tensor"},{start:1,name:"indices",type:"tensor"},{start:2,name:"values",type:"tensor"}]}],r$=Object.freeze(Object.defineProperty({__proto__:null,json:n$},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const s$=[{tfOpName:"SparseFillEmptyRows",category:"sparse",inputs:[{start:0,name:"indices",type:"tensor"},{start:1,name:"values",type:"tensor"},{start:2,name:"denseShape",type:"tensor"},{start:3,name:"defaultValue",type:"tensor"}]},{tfOpName:"SparseReshape",category:"sparse",inputs:[{start:0,name:"inputIndices",type:"tensor"},{start:1,name:"inputShape",type:"tensor"},{start:2,name:"newShape",type:"tensor"}],attrs:[{tfName:"T",name:"dtype",type:"dtype",notSupported:!0}]},{tfOpName:"SparseSegmentMean",category:"sparse",inputs:[{start:0,name:"data",type:"tensor"},{start:1,name:"indices",type:"tensor"},{start:2,name:"segmentIds",type:"tensor"}]},{tfOpName:"SparseSegmentSum",category:"sparse",inputs:[{start:0,name:"data",type:"tensor"},{start:1,name:"indices",type:"tensor"},{start:2,name:"segmentIds",type:"tensor"}]}],a$=Object.freeze(Object.defineProperty({__proto__:null,json:s$},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const o$=[{tfOpName:"FFT",category:"spectral",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"IFFT",category:"spectral",inputs:[{start:0,name:"x",type:"tensor"}]},{tfOpName:"RFFT",category:"spectral",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"fft_length",type:"number",notSupported:!0}]},{tfOpName:"IRFFT",category:"spectral",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"fft_length",type:"number",notSupported:!0}]}],i$=Object.freeze(Object.defineProperty({__proto__:null,json:o$},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const u$=[{tfOpName:"StaticRegexReplace",category:"string",inputs:[{start:0,name:"input",type:"tensor"}],attrs:[{tfName:"pattern",name:"pattern",type:"string"},{tfName:"rewrite",name:"rewrite",type:"string"},{tfName:"replace_global",name:"replaceGlobal",type:"bool"}]},{tfOpName:"StringNGrams",category:"string",inputs:[{start:0,name:"data",type:"tensor"},{start:1,name:"dataSplits",type:"tensor"}],attrs:[{tfName:"separator",name:"separator",type:"string"},{tfName:"ngram_widths",name:"nGramWidths",type:"number[]"},{tfName:"left_pad",name:"leftPad",type:"string"},{tfName:"right_pad",name:"rightPad",type:"string"},{tfName:"pad_width",name:"padWidth",type:"number"},{tfName:"preserve_short_sequences",name:"preserveShortSequences",type:"bool"}],outputs:["ngrams","ngrams_splits"]},{tfOpName:"StringSplit",category:"string",inputs:[{start:0,name:"input",type:"tensor"},{start:1,name:"delimiter",type:"tensor"}],attrs:[{tfName:"skip_empty",name:"skipEmpty",type:"bool"}],outputs:["indices","values","shape"]},{tfOpName:"StringToHashBucketFast",category:"string",inputs:[{start:0,name:"input",type:"tensor"}],attrs:[{tfName:"num_buckets",name:"numBuckets",type:"number"}]}],c$=Object.freeze(Object.defineProperty({__proto__:null,json:u$},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2023 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const l$=[{tfOpName:"Cast",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"SrcT",name:"sdtype",type:"dtype",notSupported:!0},{tfName:"DstT",name:"dtype",type:"dtype"}]},{tfOpName:"ExpandDims",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"axis",type:"number"}]},{tfOpName:"MirrorPad",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"padding",type:"number[]"}],attrs:[{tfName:"mode",name:"mode",type:"string"}]},{tfOpName:"Pad",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"padding",type:"number[]"}],attrs:[{tfName:"constant_value",name:"constantValue",type:"number",defaultValue:0}]},{tfOpName:"PadV2",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"padding",type:"number[]"},{start:2,name:"constantValue",type:"number",defaultValue:0}]},{tfOpName:"Reshape",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"shape",type:"number[]"}]},{tfOpName:"EnsureShape",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"shape",type:"number[]"}]},{tfOpName:"Squeeze",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"axis",tfDeprecatedName:"squeeze_dims",name:"axis",type:"number[]"}]},{tfOpName:"SpaceToBatchND",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"blockShape",type:"number[]"},{start:2,name:"paddings",type:"number[]"}]},{tfOpName:"BatchToSpaceND",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"blockShape",type:"number[]"},{start:2,name:"crops",type:"number[]"}]},{tfOpName:"DepthToSpace",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"}],attrs:[{tfName:"block_size",name:"blockSize",type:"number"},{tfName:"data_format",name:"dataFormat",type:"string"}]},{tfOpName:"BroadcastTo",category:"transformation",inputs:[{start:0,name:"x",type:"tensor"},{start:1,name:"shape",type:"number[]"}],attrs:[]},{tfOpName:"BroadcastArgs",category:"transformation",inputs:[{start:0,name:"s0",type:"tensor"},{start:1,name:"s1",type:"tensor"}],attrs:[]}],h$=Object.freeze(Object.defineProperty({__proto__:null,json:l$},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Ul{static get Instance(){return this._instance||(this._instance=new this)}constructor(){const e=[$A,CA,jA,RA,PA,zA,BA,VA,qA,HA,XA,ZA,QA,t$,r$,a$,i$,c$,h$],t=[].concat(...e.map(s=>s.json));this.opMappers=t.reduce((s,r)=>(s[r.tfOpName]=r,s),{})}transformGraph(e,t={}){const s=e.node,r=[],a=[],o=[],i=s.reduce((I,T)=>(I[T.name]=this.mapNode(T),T.op.startsWith("Placeholder")?r.push(I[T.name]):T.op==="Const"?a.push(I[T.name]):(T.input==null||T.input.length===0)&&o.push(I[T.name]),I),{});let u=[];const l=[];let f={},g={};t!=null&&(f=this.mapSignatureEntries(t.inputs),g=this.mapSignatureEntries(t.outputs));const b=Object.keys(i);b.forEach(I=>{const T=i[I];T.inputNames.forEach((F,M)=>{const[D,,C]=gn(F),U=i[D];if(U.outputs!=null){const G=U.outputs.indexOf(C);if(G!==-1){const ee=`${D}:${G}`;T.inputNames[M]=ee}}T.inputs.push(U),U.children.push(T)})}),Object.keys(g).length===0?b.forEach(I=>{const T=i[I];T.children.length===0&&l.push(T)}):Object.keys(g).forEach(I=>{const[T]=gn(I),F=i[T];F!=null&&(F.signatureKey=g[I],l.push(F))}),Object.keys(f).length>0?Object.keys(f).forEach(I=>{const[T]=gn(I),F=i[T];F&&(F.signatureKey=f[I],u.push(F))}):u=r;let N={};e.library!=null&&e.library.function!=null&&(N=e.library.function.reduce((I,T)=>(I[T.signature.name]=this.mapFunction(T),I),{}));const E={nodes:i,inputs:u,outputs:l,weights:a,placeholders:r,signature:t,functions:N};return o.length>0&&(E.initNodes=o),E}mapSignatureEntries(e){return Object.keys(e||{}).reduce((t,s)=>(t[e[s].name]=s,t),{})}mapNode(e){const t=U0(e.op)||this.opMappers[e.op]||{};e.attr==null&&(e.attr={});const s={name:e.name,op:e.op,category:t.category,inputNames:(e.input||[]).map(r=>r.startsWith("^")?r.slice(1):r),inputs:[],children:[],inputParams:{},attrParams:{},rawAttrs:e.attr,outputs:t.outputs};return t.inputs!=null&&(s.inputParams=t.inputs.reduce((r,a)=>(r[a.name]={type:a.type,inputIndexStart:a.start,inputIndexEnd:a.end},r),{})),t.attrs!=null&&(s.attrParams=t.attrs.reduce((r,a)=>{const o=a.type;let i;switch(a.type){case"string":i=si(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=si(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"string[]":i=hi(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=hi(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"number":i=oi(e.attr,a.tfName,a.defaultValue||0),i===void 0&&a.tfDeprecatedName&&(i=oi(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"number[]":i=li(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=li(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"bool":i=ai(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=ai(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"bool[]":i=fi(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=fi(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"shape":i=ci(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=ci(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"shape[]":i=di(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=di(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"dtype":i=ii(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=ii(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"dtype[]":i=ui(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=ui(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"func":i=Vl(e.attr,a.tfName,a.defaultValue),i===void 0&&a.tfDeprecatedName&&(i=Vl(e.attr,a.tfDeprecatedName,a.defaultValue));break;case"tensor":case"tensors":break;default:throw new Error(`Unsupported param type: ${a.type} for op: ${e.op}`)}return r[a.name]={value:i,type:o},r},{})),s}mapFunction(e){const t=e.nodeDef,s=[],r=[];let a={};t!=null&&(a=t.reduce((g,b)=>(g[b.name]=this.mapNode(b),b.op==="Const"&&r.push(g[b.name]),g),{}));const o=[],i=[];e.signature.inputArg.forEach(g=>{const[b]=gn(g.name),N={name:b,op:"Placeholder",inputs:[],inputNames:[],category:"graph",inputParams:{},attrParams:{dtype:{value:Ku(g.type),type:"dtype"}},children:[]};N.signatureKey=g.name,o.push(N),a[b]=N}),Object.keys(a).forEach(g=>{const b=a[g];b.inputNames.forEach((N,E)=>{const[I,,T]=gn(N),F=a[I];if(F.outputs!=null){const M=F.outputs.indexOf(T);if(M!==-1){const D=`${I}:${M}`;b.inputNames[E]=D}}b.inputs.push(F),F.children.push(b)})});const l=e.ret;e.signature.outputArg.forEach(g=>{const[b,N]=gn(l[g.name]),E=a[b];E!=null&&(E.defaultOutput=N,i.push(E))});const f=this.mapArgsToSignature(e);return{nodes:a,inputs:o,outputs:i,weights:r,placeholders:s,signature:f}}mapArgsToSignature(e){return{methodName:e.signature.name,inputs:e.signature.inputArg.reduce((t,s)=>(t[s.name]=this.mapArgToTensorInfo(s),t),{}),outputs:e.signature.outputArg.reduce((t,s)=>(t[s.name]=this.mapArgToTensorInfo(s,e.ret),t),{})}}mapArgToTensorInfo(e,t){let s=e.name;return t!=null&&(s=t[s]),{name:s,dtype:e.type}}}function d$(n){const e=me().global;if(typeof e.atob<"u")return e.atob(n);if(typeof Buffer<"u")return new Buffer(n,"base64").toString();throw new Error("Unable to decode base64 in this environment. Missing built-in atob() or Buffer()")}function V0(n,e){const t=Array.isArray(n)?String.fromCharCode.apply(null,n):d$(n);return e?t:t.toLowerCase()}function si(n,e,t,s=!1){const r=n[e];return r!=null?V0(r.s,s):t}function ai(n,e,t){const s=n[e];return s?s.b:t}function oi(n,e,t){const s=n[e]||{},r=s.i!=null?s.i:s.f!=null?s.f:t;return typeof r=="number"?r:parseInt(r,10)}function Ku(n){switch(typeof n=="string"&&(n=xt[n]),n){case xt.DT_FLOAT:case xt.DT_HALF:return"float32";case xt.DT_INT32:case xt.DT_INT64:case xt.DT_INT8:case xt.DT_UINT8:return"int32";case xt.DT_BOOL:return"bool";case xt.DT_DOUBLE:return"float32";case xt.DT_STRING:return"string";case xt.DT_COMPLEX64:case xt.DT_COMPLEX128:return"complex64";default:return null}}function Vl(n,e,t){const s=n[e];return s&&s.func?s.func.name:t}function ii(n,e,t){const s=n[e];return s&&s.type?Ku(s.type):t}function ui(n,e,t){const s=n[e];return s&&s.list&&s.list.type?s.list.type.map(r=>Ku(r)):t}function W0(n){if(!n.unknownRank)return n.dim!=null?n.dim.map(e=>typeof e.size=="number"?e.size:parseInt(e.size,10)):[]}function ci(n,e,t){const s=n[e];return s&&s.shape?W0(s.shape):t}function li(n,e,t){const s=n[e];return s?((s.list.f&&s.list.f.length?s.list.f:s.list.i)||[]).map(r=>typeof r=="number"?r:parseInt(r,10)):t}function hi(n,e,t,s=!1){const r=n[e];return r&&r.list&&r.list.s?r.list.s.map(a=>V0(a,s)):t}function di(n,e,t){const s=n[e];return s&&s.list&&s.list.shape?s.list.shape.map(r=>W0(r)):t}function fi(n,e,t){const s=n[e];return s&&s.list&&s.list.b?s.list.b:t}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class f${constructor(e,t,s){this.node=e,this.tensorMap=t,this.context=s,this.inputs=[],this.attrs={},this.inputs=e.inputNames.map(r=>this.getInput(r)),e.rawAttrs!=null&&(this.attrs=Object.keys(e.rawAttrs).reduce((r,a)=>(r[a]=this.getAttr(a),r),{}))}getInput(e){return nt(e,this.tensorMap,this.context)}getAttr(e,t){const s=this.node.rawAttrs[e];if(s.tensor!=null)return nt(e,this.tensorMap,this.context);if(s.i!=null||s.f!=null)return oi(this.node.rawAttrs,e,t);if(s.s!=null)return si(this.node.rawAttrs,e,t);if(s.b!=null)return ai(this.node.rawAttrs,e,t);if(s.shape!=null)return ci(this.node.rawAttrs,e,t);if(s.type!=null)return ii(this.node.rawAttrs,e,t);if(s.list!=null){if(s.list.i!=null||s.list.f!=null)return li(this.node.rawAttrs,e,t);if(s.list.s!=null)return hi(this.node.rawAttrs,e,t);if(s.list.shape!=null)return di(this.node.rawAttrs,e,t);if(s.list.b!=null)return fi(this.node.rawAttrs,e,t);if(s.list.type!=null)return ui(this.node.rawAttrs,e,t)}return t}}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const rt=Object.freeze(Object.defineProperty({__proto__:null,OP_SCOPE_SUFFIX:Bi,abs:_t,acos:Kp,acosh:Xp,add:pe,addN:Yp,all:Zp,any:Jp,argMax:Qp,argMin:em,asin:tm,asinh:nm,atan:rm,atan2:sm,atanh:am,avgPool:Hi,avgPool3d:cm,basicLSTMCell:lm,batchNorm:Gs,batchNorm2d:hm,batchNorm3d:dm,batchNorm4d:fm,batchToSpaceND:Ki,bincount:Xi,bitwiseAnd:pm,booleanMaskAsync:n0,broadcastArgs:mm,broadcastTo:_s,buffer:rn,cast:je,ceil:gm,clipByValue:ym,clone:wn,complex:Nn,concat:it,concat1d:bm,concat2d:vm,concat3d:wm,concat4d:xm,conv1d:Nm,conv2d:Hs,conv2dTranspose:km,conv3d:Sm,conv3dTranspose:Em,cos:Tm,cosh:Am,cosineWindow:to,cumprod:$m,cumsum:Im,denseBincount:Cm,depthToSpace:Om,depthwiseConv2d:Ha,diag:jm,dilation2d:Dm,div:Fe,divNoNan:Fm,dot:Pm,dropout:i0,einsum:ur,elu:Ji,enclosingPowerOfTwo:Ru,ensureShape:Mm,equal:Zi,erf:zm,euclideanNorm:Um,exp:Kn,expandDims:mn,expm1:Vm,eye:eu,fft:Ja,fill:ss,floor:tu,floorDiv:qi,fused:c0,gather:nu,gatherND:o0,greater:Ys,greaterEqual:ru,ifft:Ms,imag:Zs,image:Pu,inTopKAsync:u0,irfft:$u,isFinite:Wm,isInf:qm,isNaN:Gm,leakyRelu:su,less:ja,lessEqual:Ka,linalg:y0,linspace:Hm,localResponseNormalization:Km,log:Jr,log1p:au,logSigmoid:Ym,logSoftmax:Zm,logSumExp:iu,logicalAnd:Rs,logicalNot:uu,logicalOr:cu,logicalXor:Jm,losses:b0,lowerBound:Qm,matMul:Ae,max:gr,maxPool:lu,maxPool3d:eg,maxPoolWithArgmax:tg,maximum:hu,mean:Fs,meshgrid:ng,min:Oa,minimum:Ps,mirrorPad:rg,mod:sg,moments:ag,movingAverage:r0,mul:ie,multiRNNCell:og,multinomial:ig,neg:qt,norm:Xs,notEqual:du,oneHot:Da,ones:Mn,onesLike:ug,op:R,outerProduct:cg,pad:as,pad1d:lg,pad2d:hg,pad3d:dg,pad4d:fg,pool:pg,pow:Zr,prelu:pu,print:Wi,prod:mg,raggedGather:gg,raggedRange:yg,raggedTensorToTensor:bg,rand:vg,randomGamma:_g,randomNormal:Su,randomStandardNormal:kg,randomUniform:Za,randomUniformInt:Sg,range:Qr,real:es,reciprocal:Eg,relu:Js,relu6:Eu,reshape:ne,reverse:Yn,reverse1d:Tg,reverse2d:Ag,reverse3d:$g,reverse4d:Ig,rfft:Qa,round:Tu,rsqrt:Cg,scalar:_e,scatterND:s0,searchSorted:Ya,selu:Og,separableConv2d:jg,setdiff1dAsync:Dg,sigmoid:mr,sign:Rg,signal:g0,sin:Fg,sinh:Pg,slice:Ie,slice1d:Mg,slice2d:zg,slice3d:Lg,slice4d:Bg,softmax:Au,softplus:ou,spaceToBatchND:fu,sparse:v0,sparseToDense:a0,spectral:m0,split:ts,sqrt:sn,square:Pt,squaredDifference:Iu,squeeze:Qs,stack:on,step:Cu,stridedSlice:Ug,string:w0,sub:ve,sum:Re,tan:Vg,tanh:Ca,tensor:Wt,tensor1d:Ct,tensor2d:Vr,tensor3d:Ou,tensor4d:Wg,tensor5d:qg,tensor6d:Gg,tensorScatterUpdate:Kg,tile:Ur,topk:Xg,transpose:zs,truncatedNormal:Yg,unique:Zg,unsortedSegmentSum:Jg,unstack:Jn,upperBound:Qg,variable:e0,where:xn,whereAsync:Du,zeros:Xn,zerosLike:Tt},Symbol.toStringTag,{value:"Module"}));/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const p$=(n,e,t,s=rt)=>{switch(n.op){case"BiasAdd":case"AddV2":case"Add":return[s.add(w("a",n,e,t),w("b",n,e,t))];case"AddN":return[s.addN(w("tensors",n,e,t))];case"FloorMod":case"Mod":return[s.mod(w("a",n,e,t),w("b",n,e,t))];case"Mul":return[s.mul(w("a",n,e,t),w("b",n,e,t))];case"RealDiv":case"Div":return[s.div(w("a",n,e,t),w("b",n,e,t))];case"DivNoNan":return[s.divNoNan(w("a",n,e,t),w("b",n,e,t))];case"FloorDiv":return[s.floorDiv(w("a",n,e,t),w("b",n,e,t))];case"Sub":return[s.sub(w("a",n,e,t),w("b",n,e,t))];case"Minimum":return[s.minimum(w("a",n,e,t),w("b",n,e,t))];case"Maximum":return[s.maximum(w("a",n,e,t),w("b",n,e,t))];case"Pow":return[s.pow(w("a",n,e,t),w("b",n,e,t))];case"SquaredDifference":return[s.squaredDifference(w("a",n,e,t),w("b",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const m$=(n,e,t,s=rt)=>{switch(n.op){case"Abs":case"ComplexAbs":return[s.abs(w("x",n,e,t))];case"Acos":return[s.acos(w("x",n,e,t))];case"Acosh":return[s.acosh(w("x",n,e,t))];case"Asin":return[s.asin(w("x",n,e,t))];case"Asinh":return[s.asinh(w("x",n,e,t))];case"Atan":return[s.atan(w("x",n,e,t))];case"Atan2":return[s.atan2(w("x",n,e,t),w("y",n,e,t))];case"Atanh":return[s.atanh(w("x",n,e,t))];case"Ceil":return[s.ceil(w("x",n,e,t))];case"Complex":return[s.complex(w("real",n,e,t),w("imag",n,e,t))];case"Cos":return[s.cos(w("x",n,e,t))];case"Cosh":return[s.cosh(w("x",n,e,t))];case"Elu":return[s.elu(w("x",n,e,t))];case"Erf":return[s.erf(w("x",n,e,t))];case"Exp":return[s.exp(w("x",n,e,t))];case"Expm1":return[s.expm1(w("x",n,e,t))];case"Floor":return[s.floor(w("x",n,e,t))];case"Log":return[s.log(w("x",n,e,t))];case"Log1p":return[s.log1p(w("x",n,e,t))];case"Imag":return[s.imag(w("x",n,e,t))];case"Neg":return[s.neg(w("x",n,e,t))];case"Reciprocal":return[s.reciprocal(w("x",n,e,t))];case"Real":return[s.real(w("x",n,e,t))];case"Relu":return[s.relu(w("x",n,e,t))];case"Round":return[s.round(w("x",n,e,t))];case"Selu":return[s.selu(w("x",n,e,t))];case"Sigmoid":return[s.sigmoid(w("x",n,e,t))];case"Sin":return[s.sin(w("x",n,e,t))];case"Sign":return[s.sign(w("x",n,e,t))];case"Sinh":return[s.sinh(w("x",n,e,t))];case"Softplus":return[s.softplus(w("x",n,e,t))];case"Sqrt":return[s.sqrt(w("x",n,e,t))];case"Square":return[s.square(w("x",n,e,t))];case"Tanh":return[s.tanh(w("x",n,e,t))];case"Tan":return[s.tan(w("x",n,e,t))];case"ClipByValue":return[s.clipByValue(w("x",n,e,t),w("clipValueMin",n,e,t),w("clipValueMax",n,e,t))];case"Relu6":return[s.relu6(w("x",n,e,t))];case"Rsqrt":return[s.rsqrt(nt(n.inputNames[0],e,t))];case"LeakyRelu":return[s.leakyRelu(w("x",n,e,t),w("alpha",n,e,t))];case"Prelu":return[s.prelu(w("x",n,e,t),w("alpha",n,e,t))];case"IsNan":return[s.isNaN(nt(n.inputNames[0],e,t))];case"IsInf":return[s.isInf(nt(n.inputNames[0],e,t))];case"IsFinite":return[s.isFinite(nt(n.inputNames[0],e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function jt(n,e,t=""){if(!(typeof n=="number"||typeof e=="number")){O(n.length===e.length,()=>t+` Shapes ${n} and ${e} must match`);for(let s=0;s<n.length;s++){const r=n[s],a=e[s];O(r<0||a<0||r===a,()=>t+` Shapes ${n} and ${e} must match`)}}}function Wl(n){return!(typeof n=="number"||n.some(e=>e<0))}function gs(n,e,t){let s=pi(n,t);const r=!Wl(s);if(r&&e.length===0)throw new Error(`Tried to calculate elements of an empty list with non-fully-defined elementShape: ${s}`);if(r&&e.forEach(a=>{s=pi(a.shape,s)}),!Wl(s))throw new Error(`Non-fully-defined elementShape: ${s}`);return s}function pi(n,e){if(typeof n=="number")return e;if(typeof e=="number")return n;if(n.length!==e.length)throw new Error(`Incompatible ranks during merge: ${n} vs. ${e}`);const t=[];for(let s=0;s<n.length;++s){const r=n[s],a=e[s];if(r>=0&&a>=0&&r!==a)throw new Error(`Incompatible shape during merge: ${n} vs. ${e}`);t[s]=r>=0?r:a}return t}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class g${constructor(e,t,s,r,a,o,i){this.name=e,this.dtype=t,this.maxSize=s,this.elementShape=r,this.identicalElementShapes=a,this.dynamicSize=o,this.clearAfterRead=i,this.tensors=[],this.closed_=!1,this.idTensor=_e(0),Vt(this.idTensor)}get id(){return this.idTensor.id}get closed(){return this.closed_}clearAndClose(e){this.tensors.forEach(t=>{(e==null||!e.has(t.tensor.id))&&t.tensor.dispose()}),this.tensors=[],this.closed_=!0,this.idTensor.dispose()}size(){return this.tensors.length}read(e){if(this.closed_)throw new Error(`TensorArray ${this.name} has already been closed.`);if(e<0||e>=this.size())throw new Error(`Tried to read from index ${e}, but array size is: ${this.size()}`);const t=this.tensors[e];if(t.cleared)throw new Error(`TensorArray ${this.name}: Could not read index ${e} twice because it was cleared after a previous read (perhaps try setting clear_after_read = false?).`);return this.clearAfterRead&&(t.cleared=!0),t.read=!0,t.tensor}readMany(e){return e.map(t=>this.read(t))}write(e,t){if(this.closed_)throw new Error(`TensorArray ${this.name} has already been closed.`);if(e<0||!this.dynamicSize&&e>=this.maxSize)throw new Error(`Tried to write to index ${e}, but array is not resizeable and size is: ${this.maxSize}`);const s=this.tensors[e]||{};if(t.dtype!==this.dtype)throw new Error(`TensorArray ${this.name}: Could not write to TensorArray index ${e},
          because the value dtype is ${t.dtype}, but TensorArray dtype is ${this.dtype}.`);if(this.size()===0&&(this.elementShape==null||this.elementShape.length===0)&&(this.elementShape=t.shape),jt(this.elementShape,t.shape,`TensorArray ${this.name}: Could not write to TensorArray index ${e}.`),s.read)throw new Error(`TensorArray ${this.name}: Could not write to TensorArray index ${e}, because it has already been read.`);if(s.written)throw new Error(`TensorArray ${this.name}: Could not write to TensorArray index ${e}, because it has already been written.`);s.tensor=t,Vt(t),s.written=!0,this.tensors[e]=s}writeMany(e,t){if(e.length!==t.length)throw new Error(`TensorArray ${this.name}: could not write multiple tensors,because the index size: ${e.length} is not the same as tensors size: ${t.length}.`);e.forEach((s,r)=>this.write(s,t[r]))}gather(e,t){if(t&&t!==this.dtype)throw new Error(`TensorArray dtype is ${this.dtype} but gather requested dtype ${t}`);if(e)e=e.slice(0,this.size());else{e=[];for(let r=0;r<this.size();r++)e.push(r)}if(e.length===0)return Wt([],[0].concat(this.elementShape));const s=this.readMany(e);return jt(this.elementShape,s[0].shape,"TensorArray shape mismatch: "),on(s,0)}concat(e){if(e&&e!==this.dtype)throw new Error(`TensorArray dtype is ${this.dtype} but concat requested dtype ${e}`);if(this.size()===0)return Wt([],[0].concat(this.elementShape));const t=[];for(let r=0;r<this.size();r++)t.push(r);const s=this.readMany(t);return jt(this.elementShape,s[0].shape,`TensorArray shape mismatch: tensor array shape (${this.elementShape}) vs first tensor shape (${s[0].shape})`),it(s,0)}scatter(e,t){if(t.dtype!==this.dtype)throw new Error(`TensorArray dtype is ${this.dtype} but tensor has dtype ${t.dtype}`);if(e.length!==t.shape[0])throw new Error(`Expected len(indices) == tensor.shape[0], but saw: ${e.length} vs. ${t.shape[0]}`);const s=Math.max(...e);if(!this.dynamicSize&&s>=this.maxSize)throw new Error(`Max index must be < array size (${s}  vs. ${this.maxSize})`);this.writeMany(e,Jn(t,0))}split(e,t){if(t.dtype!==this.dtype)throw new Error(`TensorArray dtype is ${this.dtype} but tensor has dtype ${t.dtype}`);let s=0;const r=e.map(u=>(s+=u,s));if(s!==t.shape[0])throw new Error(`Expected sum of lengths to be equal to
          tensor.shape[0], but sum of lengths is
        ${s}, and tensor's shape is: ${t.shape}`);if(!this.dynamicSize&&e.length!==this.maxSize)throw new Error(`TensorArray's size is not equal to the size of lengths (${this.maxSize} vs. ${e.length}), and the TensorArray is not marked as dynamically resizeable`);const a=s===0?0:t.size/s,o=[];Se(()=>{t=ne(t,[1,s,a]);for(let u=0;u<e.length;++u){const f=[0,u===0?0:r[u-1],0],g=[1,e[u],a];o[u]=ne(Ie(t,f,g),this.elementShape)}return o});const i=[];for(let u=0;u<e.length;u++)i[u]=u;this.writeMany(i,o)}}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class _r{get id(){return this.idTensor.id}constructor(e,t,s,r=-1){this.tensors=e,this.elementShape=t,this.elementDtype=s,e!=null&&e.forEach(a=>{if(s!==a.dtype)throw new Error(`Invalid data types; op elements ${s}, but list elements ${a.dtype}`);jt(t,a.shape,"TensorList shape mismatch: "),Vt(a)}),this.idTensor=_e(0),this.maxNumElements=r,Vt(this.idTensor)}copy(){return new _r([...this.tensors],this.elementShape,this.elementDtype)}clearAndClose(e){this.tensors.forEach(t=>{(e==null||!e.has(t.id))&&t.dispose()}),this.tensors.length=0,this.idTensor.dispose()}size(){return this.tensors.length}stack(e,t,s=-1){if(t!==this.elementDtype)throw new Error(`Invalid data types; op elements ${t}, but list elements ${this.elementDtype}`);if(s!==-1&&this.tensors.length!==s)throw new Error(`Operation expected a list with ${s} elements but got a list with ${this.tensors.length} elements.`);jt(e,this.elementShape,"TensorList shape mismatch: ");const r=gs(this.elementShape,this.tensors,e);return Se(()=>{const a=this.tensors.map(o=>ne(o,r));return on(a,0)})}popBack(e,t){if(t!==this.elementDtype)throw new Error(`Invalid data types; op elements ${t}, but list elements ${this.elementDtype}`);if(this.size()===0)throw new Error("Trying to pop from an empty list.");const s=gs(this.elementShape,this.tensors,e),r=this.tensors.pop();return r.kept=!1,jt(r.shape,e,"TensorList shape mismatch: "),ne(r,s)}pushBack(e){if(e.dtype!==this.elementDtype)throw new Error(`Invalid data types; op elements ${e.dtype}, but list elements ${this.elementDtype}`);if(jt(e.shape,this.elementShape,"TensorList shape mismatch: "),this.maxNumElements===this.size())throw new Error("Trying to push element into a full list.");Vt(e),this.tensors.push(e)}resize(e){if(e<0)throw new Error(`TensorListResize expects size to be non-negative. Got: ${e}`);if(this.maxNumElements!==-1&&e>this.maxNumElements)throw new Error(`TensorListResize input size ${e} is greater maxNumElement ${this.maxNumElements}.`);const t=new _r([],this.elementShape,this.elementDtype,this.maxNumElements);t.tensors.length=e;for(let s=0;s<Math.min(this.tensors.length,e);++s)t.tensors[s]=this.tensors[s];return t}getItem(e,t,s){if(s!==this.elementDtype)throw new Error(`Invalid data types; op elements ${s}, but list elements ${this.elementDtype}`);if(e<0||e>this.tensors.length)throw new Error(`Trying to access element ${e} in a list with ${this.tensors.length} elements.`);if(this.tensors[e]==null)throw new Error(`element at index ${e} is null.`);jt(this.tensors[e].shape,t,"TensorList shape mismatch: ");const r=gs(this.elementShape,this.tensors,t);return ne(this.tensors[e],r)}setItem(e,t){if(t.dtype!==this.elementDtype)throw new Error(`Invalid data types; op elements ${t.dtype}, but list elements ${this.elementDtype}`);if(e<0||this.maxNumElements!==-1&&e>=this.maxNumElements)throw new Error(`Trying to set element ${e} in a list with max ${this.maxNumElements} elements.`);jt(this.elementShape,t.shape,"TensorList shape mismatch: "),Vt(t),this.tensors[e]!=null&&(this.tensors[e].kept=!1),this.tensors[e]=t}gather(e,t,s){if(t!==this.elementDtype)throw new Error(`Invalid data types; op elements ${t}, but list elements ${this.elementDtype}`);jt(this.elementShape,s,"TensorList shape mismatch: "),e=e.slice(0,this.size());const r=gs(this.elementShape,this.tensors,s);return e.length===0?Wt([],[0].concat(r)):Se(()=>{const a=e.map(o=>ne(this.tensors[o],r));return on(a,0)})}concat(e,t){if(e&&e!==this.elementDtype)throw new Error(`TensorList dtype is ${this.elementDtype} but concat requested dtype ${e}`);jt(this.elementShape,t,"TensorList shape mismatch: ");const s=gs(this.elementShape,this.tensors,t);return this.size()===0?Wt([],[0].concat(s)):Se(()=>{const r=this.tensors.map(a=>ne(a,s));return it(r,0)})}}function y$(n,e,t){const s=n.dtype;if(n.shape.length<1)throw new Error(`Tensor must be at least a vector, but saw shape: ${n.shape}`);if(n.dtype!==t)throw new Error(`Invalid data types; op elements ${n.dtype}, but list elements ${t}`);const r=n.shape.slice(1);jt(r,e,"TensorList shape mismatch: ");const a=Jn(n);return new _r(a,e,s)}function b$(n,e,t,s){return new _r([],n,e,s)}function v$(n,e,t,s){if(e.length!==n.shape[0])throw new Error(`Expected len(indices) == tensor.shape[0], but saw: ${e.length} vs. ${n.shape[0]}`);const r=Math.max(...e);if(s!=null&&s!==-1&&r>=s)throw new Error(`Max index must be < array size (${r}  vs. ${s})`);const a=new _r([],t,n.dtype,s),o=Jn(n,0);return e.forEach((i,u)=>{a.setItem(i,o[u])}),a}function w$(n,e,t){let s=0;const r=e.map(f=>(s+=f,s));if(s!==n.shape[0])throw new Error(`Expected sum of lengths to be equal to
          tensor.shape[0], but sum of lengths is
        ${s}, and tensor's shape is: ${n.shape}`);const a=n.shape.slice(1),o=pi(a,t),i=s===0?0:n.size/s,u=Se(()=>{const f=[];n=ne(n,[1,s,i]);for(let g=0;g<e.length;++g){const N=[0,g===0?0:r[g-1],0],E=[1,e[g],i];f[g]=ne(Ie(n,N,E),o)}return n.dispose(),f}),l=new _r([],t,n.dtype,e.length);for(let f=0;f<u.length;f++)l.setItem(f,u[f]);return l}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const x$=async(n,e,t)=>{switch(n.op){case"If":case"StatelessIf":{const s=w("thenBranch",n,e,t),r=w("elseBranch",n,e,t),a=w("cond",n,e,t),o=w("args",n,e,t);return(await a.data())[0]?t.functionMap[s].executeFunctionAsync(o,t.tensorArrayMap,t.tensorListMap):t.functionMap[r].executeFunctionAsync(o,t.tensorArrayMap,t.tensorListMap)}case"While":case"StatelessWhile":{const s=w("body",n,e,t),r=w("cond",n,e,t),a=w("args",n,e,t),o=await t.functionMap[r].executeFunctionAsync(a,t.tensorArrayMap,t.tensorListMap),i=a.map(f=>f.id);let u=await o[0].data();o.forEach(f=>{!f.kept&&i.indexOf(f.id)===-1&&f.dispose()});let l=a;for(;u[0];){const f=l;l=await t.functionMap[s].executeFunctionAsync(l,t.tensorArrayMap,t.tensorListMap);const g=l.map(N=>N.id);f.forEach(N=>{!N.kept&&i.indexOf(N.id)===-1&&g.indexOf(N.id)===-1&&N.dispose()});const b=await t.functionMap[r].executeFunctionAsync(l,t.tensorArrayMap,t.tensorListMap);u=await b[0].data(),b.forEach(N=>{!N.kept&&i.indexOf(N.id)===-1&&g.indexOf(N.id)===-1&&N.dispose()})}return l}case"LoopCond":{const s=w("pred",n,e,t);return[yn(s)]}case"Switch":{const s=w("pred",n,e,t);let r=w("data",n,e,t);return r.kept||(r=yn(r)),(await s.data())[0]?[void 0,r]:[r,void 0]}case"Merge":{const s=n.inputNames.find(r=>nt(r,e,t)!==void 0);if(s){const r=nt(s,e,t);return[yn(r)]}return}case"Enter":{const s=w("frameName",n,e,t),r=w("tensor",n,e,t);return t.enterFrame(s),[yn(r)]}case"Exit":{const s=w("tensor",n,e,t);return t.exitFrame(),[yn(s)]}case"NextIteration":{const s=w("tensor",n,e,t);return t.nextIteration(),[yn(s)]}case"TensorArrayV3":{const s=w("size",n,e,t),r=w("dtype",n,e,t),a=w("elementShape",n,e,t),o=w("dynamicSize",n,e,t),i=w("clearAfterRead",n,e,t),u=w("identicalElementShapes",n,e,t),l=w("name",n,e,t),f=new g$(l,r,s,a,u,o,i);return t.addTensorArray(f),[f.idTensor,_e(1)]}case"TensorArrayWriteV3":{const s=w("tensorArrayId",n,e,t),r=w("index",n,e,t),a=w("tensor",n,e,t),o=t.getTensorArray(s.id);return o.write(r,a),[o.idTensor]}case"TensorArrayReadV3":{const s=w("tensorArrayId",n,e,t),r=w("index",n,e,t);return[t.getTensorArray(s.id).read(r)]}case"TensorArrayGatherV3":{const s=w("tensorArrayId",n,e,t),r=w("indices",n,e,t),a=w("dtype",n,e,t);return[t.getTensorArray(s.id).gather(r,a)]}case"TensorArrayScatterV3":{const s=w("tensorArrayId",n,e,t),r=w("indices",n,e,t),a=w("tensor",n,e,t),o=t.getTensorArray(s.id);return o.scatter(r,a),[o.idTensor]}case"TensorArrayConcatV3":{const s=w("tensorArrayId",n,e,t),r=t.getTensorArray(s.id),a=w("dtype",n,e,t);return[r.concat(a)]}case"TensorArraySplitV3":{const s=w("tensorArrayId",n,e,t),r=w("tensor",n,e,t),a=w("lengths",n,e,t),o=t.getTensorArray(s.id);return o.split(a,r),[o.idTensor]}case"TensorArraySizeV3":{const s=w("tensorArrayId",n,e,t),r=t.getTensorArray(s.id);return[_e(r.size(),"int32")]}case"TensorArrayCloseV3":{const s=w("tensorArrayId",n,e,t),r=t.getTensorArray(s.id);return r.clearAndClose(),[r.idTensor]}case"TensorListSetItem":{const s=w("tensorListId",n,e,t),r=w("index",n,e,t),a=w("tensor",n,e,t),o=t.getTensorList(s.id);return o.setItem(r,a),[o.idTensor]}case"TensorListGetItem":{const s=w("tensorListId",n,e,t),r=w("index",n,e,t),a=w("elementShape",n,e,t),o=w("elementDType",n,e,t);return[t.getTensorList(s.id).getItem(r,a,o)]}case"TensorListScatterV2":case"TensorListScatter":{const s=w("indices",n,e,t),r=w("tensor",n,e,t),a=w("elementShape",n,e,t),o=w("numElements",n,e,t),i=v$(r,s,a,o);return t.addTensorList(i),[i.idTensor]}case"TensorListReserve":case"EmptyTensorList":{const s=w("elementShape",n,e,t),r=w("elementDType",n,e,t);let a;n.op==="TensorListReserve"?a="numElements":a="maxNumElements";const o=w(a,n,e,t),i=n.op==="TensorListReserve"?-1:o,u=b$(s,r,o,i);return t.addTensorList(u),[u.idTensor]}case"TensorListGather":{const s=w("tensorListId",n,e,t),r=w("indices",n,e,t),a=w("elementShape",n,e,t),o=w("elementDType",n,e,t);return[t.getTensorList(s.id).gather(r,o,a)]}case"TensorListStack":{const s=w("tensorListId",n,e,t),r=w("elementShape",n,e,t),a=w("elementDType",n,e,t),o=w("numElements",n,e,t);return[t.getTensorList(s.id).stack(r,a,o)]}case"TensorListFromTensor":{const s=w("tensor",n,e,t),r=w("elementShape",n,e,t),a=w("elementDType",n,e,t),o=y$(s,r,a);return t.addTensorList(o),[o.idTensor]}case"TensorListConcat":case"TensorListConcatV2":{const s=w("tensorListId",n,e,t),r=t.getTensorList(s.id),a=w("dtype",n,e,t),o=w("elementShape",n,e,t);return[r.concat(a,o)]}case"TensorListPushBack":{const s=w("tensorListId",n,e,t),r=w("tensor",n,e,t),a=t.getTensorList(s.id);return a.pushBack(r),[a.idTensor]}case"TensorListPopBack":{const s=w("tensorListId",n,e,t),r=w("elementShape",n,e,t),a=w("elementDType",n,e,t);return[t.getTensorList(s.id).popBack(r,a)]}case"TensorListSplit":{const s=w("tensor",n,e,t),r=w("elementShape",n,e,t),a=w("lengths",n,e,t),o=w$(s,a,r);return t.addTensorList(o),[o.idTensor]}case"TensorListLength":{const s=w("tensorListId",n,e,t),r=t.getTensorList(s.id);return[_e(r.size(),"int32")]}case"TensorListResize":{const s=w("tensorListId",n,e,t),r=w("size",n,e,t),o=t.getTensorList(s.id).resize(r);return t.addTensorList(o),[o.idTensor]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function ql(n,e,t){const[s,r]=w("fusedOps",n,e,t),a=s==="biasadd",o=!a,i=r==="prelu",u=s==="fusedbatchnorm",l=w("numArgs",n,e,t);if(a){if(i&&l!==2)throw new Error("FusedConv2d and DepthwiseConv2d with BiasAdd and Prelu must have two extra arguments: bias and alpha.");if(!i&&a&&l!==1)throw new Error("FusedConv2d and DepthwiseConv2d with BiasAdd must have one extra argument: bias.")}if(u)throw new Error("FusedConv2d and DepthwiseConv2d with FusedBatchNorm is not supported");const f=w("strides",n,e,t),g=xa(n,e,t),b=w("dataFormat",n,e,t).toUpperCase(),N=w("dilations",n,e,t);let[E,I]=w("args",n,e,t);o&&(I=E,E=void 0);const T=w("leakyreluAlpha",n,e,t);return{stride:f,pad:g,dataFormat:b,dilations:N,biasArg:E,preluArg:I,activationFunc:r,leakyreluAlpha:T}}const N$=(n,e,t,s=rt)=>{switch(n.op){case"Conv1D":{const r=w("stride",n,e,t),a=w("pad",n,e,t),o=w("dataFormat",n,e,t).toUpperCase(),i=w("dilation",n,e,t);return[s.conv1d(w("x",n,e,t),w("filter",n,e,t),r,a,o,i)]}case"Conv2D":{const r=w("strides",n,e,t),a=xa(n,e,t),o=w("dataFormat",n,e,t).toUpperCase(),i=w("dilations",n,e,t);return[s.conv2d(w("x",n,e,t),w("filter",n,e,t),[r[1],r[2]],a,o,[i[1],i[2]])]}case"_FusedConv2D":{const{stride:r,pad:a,dataFormat:o,dilations:i,biasArg:u,preluArg:l,activationFunc:f,leakyreluAlpha:g}=ql(n,e,t);return[s.fused.conv2d({x:w("x",n,e,t),filter:w("filter",n,e,t),strides:[r[1],r[2]],pad:a,dataFormat:o,dilations:[i[1],i[2]],bias:u,activation:f,preluActivationWeights:l,leakyreluAlpha:g})]}case"FusedDepthwiseConv2dNative":{const{stride:r,pad:a,dataFormat:o,dilations:i,biasArg:u,preluArg:l,activationFunc:f,leakyreluAlpha:g}=ql(n,e,t);return[s.fused.depthwiseConv2d({x:w("x",n,e,t),filter:w("filter",n,e,t),strides:[r[1],r[2]],pad:a,dataFormat:o,dilations:[i[1],i[2]],bias:u,activation:f,preluActivationWeights:l,leakyreluAlpha:g})]}case"Conv2DBackpropInput":case"Conv2dTranspose":{const r=w("outputShape",n,e,t),a=w("strides",n,e,t),o=xa(n,e,t);return[s.conv2dTranspose(w("x",n,e,t),w("filter",n,e,t),r,[a[1],a[2]],o)]}case"DepthwiseConv2dNative":case"DepthwiseConv2d":{const r=w("strides",n,e,t),a=xa(n,e,t),o=w("dilations",n,e,t),i=w("dataFormat",n,e,t).toUpperCase();return[s.depthwiseConv2d(w("input",n,e,t),w("filter",n,e,t),[r[1],r[2]],a,i,[o[1],o[2]])]}case"Conv3D":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("dataFormat",n,e,t).toUpperCase(),i=w("dilations",n,e,t);return[s.conv3d(w("x",n,e,t),w("filter",n,e,t),[r[1],r[2],r[3]],a,o,[i[1],i[2],i[3]])]}case"AvgPool":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("kernelSize",n,e,t);return[s.avgPool(w("x",n,e,t),[o[1],o[2]],[r[1],r[2]],a)]}case"MaxPool":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("kernelSize",n,e,t);return[s.maxPool(w("x",n,e,t),[o[1],o[2]],[r[1],r[2]],a)]}case"MaxPoolWithArgmax":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("kernelSize",n,e,t),i=w("includeBatchInIndex",n,e,t),{result:u,indexes:l}=s.maxPoolWithArgmax(w("x",n,e,t),[o[1],o[2]],[r[1],r[2]],a,i);return[u,l]}case"AvgPool3D":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("kernelSize",n,e,t);return[s.avgPool3d(w("x",n,e,t),[o[1],o[2],o[3]],[r[1],r[2],r[3]],a)]}case"MaxPool3D":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("kernelSize",n,e,t);return[s.maxPool3d(w("x",n,e,t),[o[1],o[2],o[3]],[r[1],r[2],r[3]],a)]}case"Dilation2D":{const r=w("strides",n,e,t),a=w("pad",n,e,t),o=w("dilations",n,e,t),i=r[1],u=r[2],l=o[1],f=o[2];return[s.dilation2d(w("x",n,e,t),w("filter",n,e,t),[i,u],a,[l,f],"NHWC")]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const _$=(n,e,t,s=rt)=>{switch(n.op){case"Fill":{const r=w("shape",n,e,t),a=w("dtype",n,e,t),o=w("value",n,e,t);return[s.fill(r,o,a)]}case"LinSpace":{const r=w("start",n,e,t),a=w("stop",n,e,t),o=w("num",n,e,t);return[s.linspace(r,a,o)]}case"Multinomial":{const r=w("logits",n,e,t),a=w("numSamples",n,e,t),o=w("seed",n,e,t);return[s.multinomial(r,a,o)]}case"OneHot":{const r=w("indices",n,e,t),a=w("depth",n,e,t),o=w("onValue",n,e,t),i=w("offValue",n,e,t),u=w("dtype",n,e,t);return[s.oneHot(r,a,o,i,u)]}case"Ones":return[s.ones(w("shape",n,e,t),w("dtype",n,e,t))];case"OnesLike":return[s.onesLike(w("x",n,e,t))];case"RandomStandardNormal":return[s.randomStandardNormal(w("shape",n,e,t),w("dtype",n,e,t),w("seed",n,e,t))];case"RandomUniform":return[s.randomUniform(w("shape",n,e,t),w("minval",n,e,t),w("maxval",n,e,t),w("dtype",n,e,t))];case"RandomUniformInt":return[s.randomUniformInt(w("shape",n,e,t),w("minval",n,e,t),w("maxval",n,e,t),w("seed",n,e,t))];case"Range":{const r=w("start",n,e,t),a=w("stop",n,e,t),o=w("step",n,e,t);return[s.range(r,a,o,w("dtype",n,e,t))]}case"TruncatedNormal":{const r=w("shape",n,e,t),a=w("mean",n,e,t),o=w("stdDev",n,e,t),i=w("seed",n,e,t);return[s.truncatedNormal(r,a,o,w("dtype",n,e,t),i)]}case"Zeros":return[s.zeros(w("shape",n,e,t),w("dtype",n,e,t))];case"ZerosLike":return[s.zerosLike(w("x",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Co(n,e,t){const s=w("boxes",n,e,t),r=w("scores",n,e,t),a=w("maxOutputSize",n,e,t),o=w("iouThreshold",n,e,t),i=w("scoreThreshold",n,e,t),u=w("softNmsSigma",n,e,t);return{boxes:s,scores:r,maxOutputSize:a,iouThreshold:o,scoreThreshold:i,softNmsSigma:u}}const k$=async(n,e,t,s,r=rt)=>{switch(n.op){case"NonMaxSuppressionV5":{const{boxes:a,scores:o,maxOutputSize:i,iouThreshold:u,scoreThreshold:l,softNmsSigma:f}=Co(n,e,t),g=await r.image.nonMaxSuppressionWithScoreAsync(a,o,i,u,l,f);return[g.selectedIndices,g.selectedScores]}case"NonMaxSuppressionV4":{const{boxes:a,scores:o,maxOutputSize:i,iouThreshold:u,scoreThreshold:l}=Co(n,e,t),f=w("padToMaxOutputSize",n,e,t),g=await r.image.nonMaxSuppressionPaddedAsync(a,o,i,u,l,f);return[g.selectedIndices,g.validOutputs]}case"NonMaxSuppressionV3":case"NonMaxSuppressionV2":{const{boxes:a,scores:o,maxOutputSize:i,iouThreshold:u,scoreThreshold:l}=Co(n,e,t);return[await r.image.nonMaxSuppressionAsync(a,o,i,u,l)]}case"Where":{const a=r.cast(w("condition",n,e,t),"bool"),o=[await r.whereAsync(a)];return a.dispose(),o}case"ListDiff":return r.setdiff1dAsync(w("x",n,e,t),w("y",n,e,t));default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const S$=(n,e,t,s=rt)=>{switch(n.op){case"LowerBound":{const r=w("sortedSequence",n,e,t),a=w("values",n,e,t);return[s.lowerBound(r,a)]}case"TopKV2":{const r=w("x",n,e,t),a=w("k",n,e,t),o=w("sorted",n,e,t),i=s.topk(r,a,o);return[i.values,i.indices]}case"UpperBound":{const r=w("sortedSequence",n,e,t),a=w("values",n,e,t);return[s.upperBound(r,a)]}case"Unique":{const r=w("x",n,e,t),a=s.unique(r);return[a.values,a.indices]}case"UniqueV2":{const r=w("x",n,e,t),a=w("axis",n,e,t),o=s.unique(r,a);return[o.values,o.indices]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const E$=(n,e,t,s=rt)=>{switch(n.op){case"Const":return e[n.name];case"PlaceholderWithDefault":const r=w("default",n,e,t);return[nt(n.name,e,t)||r];case"Placeholder":return[nt(n.name,e,t)];case"Identity":case"StopGradient":case"FakeQuantWithMinMaxVars":{const f=w("x",n,e,t);return[yn(f)]}case"IdentityN":return w("x",n,e,t).map(f=>yn(f));case"Snapshot":const a=w("x",n,e,t);return[yn(a)];case"Shape":return[s.tensor1d(w("x",n,e,t).shape,"int32")];case"ShapeN":return w("x",n,e,t).map(f=>s.tensor1d(f.shape));case"Size":return[s.scalar(w("x",n,e,t).size,"int32")];case"Rank":return[s.scalar(w("x",n,e,t).rank,"int32")];case"NoOp":return[s.scalar(1)];case"Print":const o=w("x",n,e,t),i=w("data",n,e,t),u=w("message",n,e,t),l=w("summarize",n,e,t);console.warn("The graph has a tf.print() operation,usually used for debugging, which slows down performance."),console.log(u);for(let f=0;f<i.length;f++)console.log(Array.prototype.slice.call(i[f].dataSync()).slice(0,l));return[o];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class T${get id(){return this.handle.id}constructor(e,t){this.keyDType=e,this.valueDType=t,this.handle=_e(0),this.tensorMap=new Map,Vt(this.handle)}clearAndClose(){this.tensorMap.forEach(e=>e.dispose()),this.tensorMap.clear(),this.handle.dispose()}size(){return this.tensorMap.size}tensorSize(){return _e(this.size(),"int32")}async import(e,t){this.checkKeyAndValueTensor(e,t);const s=await e.data();return this.tensorMap.forEach(r=>r.dispose()),this.tensorMap.clear(),Se(()=>{const r=Jn(t),a=s.length,o=r.length;O(a===o,()=>`The number of elements doesn't match, keys has ${a} elements, the values has ${o} elements.`);for(let i=0;i<a;i++){const u=s[i],l=r[i];Vt(l),this.tensorMap.set(u,l)}return this.handle})}async find(e,t){this.checkKeyAndValueTensor(e,t);const s=await e.data();return Se(()=>{const r=[];for(let a=0;a<s.length;a++){const o=s[a],i=this.findWithDefault(o,t);r.push(i)}return on(r)})}findWithDefault(e,t){const s=this.tensorMap.get(e);return s??t}checkKeyAndValueTensor(e,t){if(e.dtype!==this.keyDType)throw new Error(`Expect key dtype ${this.keyDType}, but got ${e.dtype}`);if(t.dtype!==this.valueDType)throw new Error(`Expect value dtype ${this.valueDType}, but got ${t.dtype}`)}}/**
 * @license
 * Copyright 2020 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const A$=async(n,e,t,s)=>{switch(n.op){case"HashTable":case"HashTableV2":{const r=s.getHashTableHandleByName(n.name);if(r!=null)return[r];{const a=w("keyDType",n,e,t),o=w("valueDType",n,e,t),i=new T$(a,o);return s.addHashTable(n.name,i),[i.handle]}}case"InitializeTable":case"InitializeTableV2":case"LookupTableImport":case"LookupTableImportV2":{const r=w("tableHandle",n,e,t,s),a=w("keys",n,e,t),o=w("values",n,e,t);return[await s.getHashTableById(r.id).import(a,o)]}case"LookupTableFind":case"LookupTableFindV2":{const r=w("tableHandle",n,e,t,s),a=w("keys",n,e,t),o=w("defaultValue",n,e,t);return[await s.getHashTableById(r.id).find(a,o)]}case"LookupTableSize":case"LookupTableSizeV2":{const r=w("tableHandle",n,e,t,s);return[s.getHashTableById(r.id).tensorSize()]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const $$=(n,e,t,s=rt)=>{switch(n.op){case"ResizeBilinear":{const r=w("images",n,e,t),a=w("size",n,e,t),o=w("alignCorners",n,e,t),i=w("halfPixelCenters",n,e,t);return[s.image.resizeBilinear(r,[a[0],a[1]],o,i)]}case"ResizeNearestNeighbor":{const r=w("images",n,e,t),a=w("size",n,e,t),o=w("alignCorners",n,e,t),i=w("halfPixelCenters",n,e,t);return[s.image.resizeNearestNeighbor(r,[a[0],a[1]],o,i)]}case"CropAndResize":{const r=w("image",n,e,t),a=w("boxes",n,e,t),o=w("boxInd",n,e,t),i=w("cropSize",n,e,t),u=w("method",n,e,t),l=w("extrapolationValue",n,e,t);return[s.image.cropAndResize(r,a,o,i,u,l)]}case"ImageProjectiveTransformV3":{const r=w("images",n,e,t),a=w("transforms",n,e,t),o=w("outputShape",n,e,t),i=w("fillValue",n,e,t),u=w("interpolation",n,e,t),l=w("fillMode",n,e,t);return[s.image.transform(r,a,u.toLowerCase(),l.toLowerCase(),i,o)]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const I$=(n,e,t,s=rt)=>{switch(n.op){case"Equal":return[s.equal(w("a",n,e,t),w("b",n,e,t))];case"NotEqual":return[s.notEqual(w("a",n,e,t),w("b",n,e,t))];case"Greater":return[s.greater(w("a",n,e,t),w("b",n,e,t))];case"GreaterEqual":return[s.greaterEqual(w("a",n,e,t),w("b",n,e,t))];case"Less":return[s.less(w("a",n,e,t),w("b",n,e,t))];case"LessEqual":return[s.lessEqual(w("a",n,e,t),w("b",n,e,t))];case"LogicalAnd":return[s.logicalAnd(w("a",n,e,t),w("b",n,e,t))];case"LogicalNot":return[s.logicalNot(w("a",n,e,t))];case"LogicalOr":return[s.logicalOr(w("a",n,e,t),w("b",n,e,t))];case"Select":case"SelectV2":return[s.where(w("condition",n,e,t),w("a",n,e,t),w("b",n,e,t))];case"BitwiseAnd":return[s.bitwiseAnd(w("a",n,e,t),w("b",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const C$=(n,e,t,s=rt)=>{switch(n.op){case"BatchMatMul":case"BatchMatMulV2":case"MatMul":return[s.matMul(w("a",n,e,t),w("b",n,e,t),w("transposeA",n,e,t),w("transposeB",n,e,t))];case"Einsum":return[s.einsum(w("equation",n,e,t),...w("tensors",n,e,t))];case"Transpose":return[s.transpose(w("x",n,e,t),w("perm",n,e,t))];case"_FusedMatMul":const[r,a]=w("fusedOps",n,e,t),o=r==="biasadd",i=a==="prelu",u=w("numArgs",n,e,t),l=w("leakyreluAlpha",n,e,t);if(o){if(i&&u!==2)throw new Error("Fused MatMul with BiasAdd and Prelu must have two extra arguments: bias and alpha.");if(!i&&u!==1)throw new Error("Fused MatMul with BiasAdd must have one extra argument: bias.")}const[f,g]=w("args",n,e,t);return[s.fused.matMul({a:w("a",n,e,t),b:w("b",n,e,t),transposeA:w("transposeA",n,e,t),transposeB:w("transposeB",n,e,t),bias:f,activation:a,preluActivationWeights:g,leakyreluAlpha:l})];case"MatrixBandPart":return[s.linalg.bandPart(w("a",n,e,t),w("numLower",n,e,t),w("numUpper",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const O$=(n,e,t,s=rt)=>{switch(n.op){case"EuclideanNorm":return[s.euclideanNorm(w("x",n,e,t),w("axis",n,e,t),w("keepDims",n,e,t))];case"FusedBatchNorm":case"FusedBatchNormV2":return[s.batchNorm(w("x",n,e,t),w("mean",n,e,t),w("variance",n,e,t),w("offset",n,e,t),w("scale",n,e,t),w("epsilon",n,e,t))];case"FusedBatchNormV3":return[s.batchNorm(w("x",n,e,t),w("mean",n,e,t),w("variance",n,e,t),w("offset",n,e,t),w("scale",n,e,t),w("epsilon",n,e,t))];case"LRN":return[s.localResponseNormalization(w("x",n,e,t),w("radius",n,e,t),w("bias",n,e,t),w("alpha",n,e,t),w("beta",n,e,t))];case"Softmax":return[s.softmax(w("x",n,e,t))];case"LogSoftmax":return[s.logSoftmax(w("x",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2022 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const j$=(n,e,t,s=rt)=>{switch(n.op){case"RaggedGather":{const{outputNestedSplits:r,outputDenseValues:a}=s.raggedGather(w("paramsNestedSplits",n,e,t),w("paramsDenseValues",n,e,t),w("indices",n,e,t),w("outputRaggedRank",n,e,t));return r.concat(a)}case"RaggedRange":{const{rtNestedSplits:r,rtDenseValues:a}=s.raggedRange(w("starts",n,e,t),w("limits",n,e,t),w("splits",n,e,t));return[r,a]}case"RaggedTensorToTensor":return[s.raggedTensorToTensor(w("shape",n,e,t),w("values",n,e,t),w("defaultValue",n,e,t),w("rowPartitionTensors",n,e,t),w("rowPartitionTypes",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const D$=(n,e,t,s=rt)=>{switch(n.op){case"Max":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.max(w("x",n,e,t),i,u)]}case"Mean":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.mean(w("x",n,e,t),i,u)]}case"Min":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.min(w("x",n,e,t),i,u)]}case"Sum":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.sum(w("x",n,e,t),i,u)]}case"All":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.all(w("x",n,e,t),i,u)]}case"Any":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.any(w("x",n,e,t),i,u)]}case"ArgMax":{const i=w("axis",n,e,t);return[s.argMax(w("x",n,e,t),i)]}case"ArgMin":{const i=w("axis",n,e,t);return[s.argMin(w("x",n,e,t),i)]}case"Prod":{const i=w("axis",n,e,t),u=w("keepDims",n,e,t);return[s.prod(w("x",n,e,t),i,u)]}case"Cumprod":{const i=w("axis",n,e,t),u=w("exclusive",n,e,t),l=w("reverse",n,e,t);return[s.cumprod(w("x",n,e,t),i,u,l)]}case"Cumsum":{const i=w("axis",n,e,t),u=w("exclusive",n,e,t),l=w("reverse",n,e,t);return[s.cumsum(w("x",n,e,t),i,u,l)]}case"Bincount":const r=w("x",n,e,t),a=w("weights",n,e,t),o=w("size",n,e,t);return[s.bincount(r,a,o)];case"DenseBincount":{const i=w("x",n,e,t),u=w("weights",n,e,t),l=w("size",n,e,t),f=w("binaryOutput",n,e,t);return[s.denseBincount(i,u,l,f)]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const R$=(n,e,t,s=rt)=>{switch(n.op){case"ConcatV2":case"Concat":{const r=w("n",n,e,t),a=w("axis",n,e,t);let o=w("tensors",n,e,t);return o=o.slice(0,r),[s.concat(o,a)]}case"Gather":{const r=w("x",n,e,t),a=w("indices",n,e,t);return[s.gather(r,s.cast(a,"int32"),0)]}case"GatherV2":{const r=w("axis",n,e,t),a=w("batchDims",n,e,t),o=w("x",n,e,t),i=w("indices",n,e,t);return[s.gather(o,s.cast(i,"int32"),r,a)]}case"Reverse":{const r=w("dims",n,e,t),a=[];for(let i=0;i<r.length;i++)r[i]&&a.push(i);const o=w("x",n,e,t);return[s.reverse(o,a)]}case"ReverseV2":{const r=w("axis",n,e,t),a=w("x",n,e,t);return[s.reverse(a,r)]}case"Slice":{const r=w("begin",n,e,t),a=w("size",n,e,t);return[s.slice(w("x",n,e,t),r,a)]}case"StridedSlice":{const r=w("begin",n,e,t),a=w("end",n,e,t),o=w("strides",n,e,t),i=w("beginMask",n,e,t),u=w("endMask",n,e,t),l=w("ellipsisMask",n,e,t),f=w("newAxisMask",n,e,t),g=w("shrinkAxisMask",n,e,t),b=w("x",n,e,t);return[s.stridedSlice(b,r,a,o,i,u,l,f,g)]}case"Pack":return Se(()=>{const r=w("axis",n,e,t),a=w("tensors",n,e,t),o=a[0].shape,i=s.squeeze(a[0]).shape,u=a.map(l=>{const f=Gt(l.shape,o);if(!f&&!Gt(s.squeeze(l).shape,i))throw new Error("the input tensors shape does not match");return f?l:s.reshape(l,o)});return[s.stack(u,r)]});case"Unpack":{const r=w("axis",n,e,t),a=w("tensor",n,e,t);return s.unstack(a,r)}case"Tile":{const r=w("reps",n,e,t);return[s.tile(w("x",n,e,t),r)]}case"Split":case"SplitV":{const r=w("axis",n,e,t),a=w("numOrSizeSplits",n,e,t),o=w("x",n,e,t);return s.split(o,a,r)}case"ScatterNd":{const r=w("indices",n,e,t),a=w("values",n,e,t),o=w("shape",n,e,t);return[s.scatterND(r,a,o)]}case"GatherNd":{const r=w("x",n,e,t),a=w("indices",n,e,t);return[s.gatherND(r,a)]}case"SparseToDense":{const r=w("sparseIndices",n,e,t),a=w("outputShape",n,e,t),o=w("sparseValues",n,e,t),i=w("defaultValue",n,e,t);return[s.sparseToDense(r,o,a,o.dtype===i.dtype?i:s.cast(i,o.dtype))]}case"TensorScatterUpdate":{const r=w("indices",n,e,t),a=w("values",n,e,t),o=w("tensor",n,e,t);return[s.tensorScatterUpdate(o,r,a)]}default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const F$=(n,e,t,s=rt)=>{switch(n.op){case"SparseFillEmptyRows":{const{outputIndices:r,outputValues:a,emptyRowIndicator:o,reverseIndexMap:i}=s.sparse.sparseFillEmptyRows(w("indices",n,e,t),w("values",n,e,t),w("denseShape",n,e,t),w("defaultValue",n,e,t));return[r,a,o,i]}case"SparseReshape":{const{outputIndices:r,outputShape:a}=s.sparse.sparseReshape(w("inputIndices",n,e,t),w("inputShape",n,e,t),w("newShape",n,e,t));return[r,a]}case"SparseSegmentMean":return[s.sparse.sparseSegmentMean(w("data",n,e,t),w("indices",n,e,t),w("segmentIds",n,e,t))];case"SparseSegmentSum":return[s.sparse.sparseSegmentSum(w("data",n,e,t),w("indices",n,e,t),w("segmentIds",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const P$=(n,e,t,s=rt)=>{switch(n.op){case"FFT":return[s.fft(w("x",n,e,t))];case"IFFT":return[s.ifft(w("x",n,e,t))];case"RFFT":return[s.rfft(w("x",n,e,t))];case"IRFFT":return[s.irfft(w("x",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2021 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const M$=(n,e,t,s=rt)=>{switch(n.op){case"StaticRegexReplace":return[s.string.staticRegexReplace(w("input",n,e,t),w("pattern",n,e,t),w("rewrite",n,e,t),w("replaceGlobal",n,e,t))];case"StringNGrams":{const{nGrams:r,nGramsSplits:a}=s.string.stringNGrams(w("data",n,e,t),w("dataSplits",n,e,t),w("separator",n,e,t),w("nGramWidths",n,e,t),w("leftPad",n,e,t),w("rightPad",n,e,t),w("padWidth",n,e,t),w("preserveShortSequences",n,e,t));return[r,a]}case"StringSplit":{const{indices:r,values:a,shape:o}=s.string.stringSplit(w("input",n,e,t),w("delimiter",n,e,t),w("skipEmpty",n,e,t));return[r,a,o]}case"StringToHashBucketFast":return[s.string.stringToHashBucketFast(w("input",n,e,t),w("numBuckets",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const z$=(n,e,t,s=rt)=>{switch(n.op){case"Cast":return[s.cast(w("x",n,e,t),w("dtype",n,e,t))];case"ExpandDims":{const r=w("axis",n,e,t);return[s.expandDims(w("x",n,e,t),r)]}case"Squeeze":{const r=w("axis",n,e,t);return[s.squeeze(w("x",n,e,t),r)]}case"Reshape":return[s.reshape(w("x",n,e,t),w("shape",n,e,t))];case"EnsureShape":return[s.ensureShape(w("x",n,e,t),w("shape",n,e,t))];case"MirrorPad":return[s.mirrorPad(w("x",n,e,t),w("padding",n,e,t),w("mode",n,e,t))];case"PadV2":case"Pad":return[s.pad(w("x",n,e,t),w("padding",n,e,t),w("constantValue",n,e,t))];case"SpaceToBatchND":{const r=w("blockShape",n,e,t),a=w("paddings",n,e,t);return[s.spaceToBatchND(w("x",n,e,t),r,a)]}case"BatchToSpaceND":{const r=w("blockShape",n,e,t),a=w("crops",n,e,t);return[s.batchToSpaceND(w("x",n,e,t),r,a)]}case"DepthToSpace":{const r=w("blockSize",n,e,t),a=w("dataFormat",n,e,t).toUpperCase();return[s.depthToSpace(w("x",n,e,t),r,a)]}case"BroadcastTo":return[s.broadcastTo(w("x",n,e,t),w("shape",n,e,t))];case"BroadcastArgs":return[s.broadcastArgs(w("s0",n,e,t),w("s1",n,e,t))];default:throw TypeError(`Node type ${n.op} is not implemented`)}};/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Gl(n,e,t,s,r=Se){const a=((o,i,u)=>{switch(o.category){case"arithmetic":return r(()=>p$(o,i,u));case"basic_math":return r(()=>m$(o,i,u));case"control":return x$(o,i,u);case"convolution":return r(()=>N$(o,i,u));case"creation":return r(()=>_$(o,i,u));case"dynamic":return k$(o,i,u);case"evaluation":return r(()=>S$(o,i,u));case"image":return r(()=>$$(o,i,u));case"graph":return r(()=>E$(o,i,u));case"logical":return r(()=>I$(o,i,u));case"matrices":return r(()=>C$(o,i,u));case"normalization":return r(()=>O$(o,i,u));case"ragged":return r(()=>j$(o,i,u));case"reduction":return r(()=>D$(o,i,u));case"slice_join":return r(()=>R$(o,i,u));case"sparse":return r(()=>F$(o,i,u));case"spectral":return r(()=>P$(o,i,u));case"string":return r(()=>M$(o,i,u));case"transformation":return r(()=>z$(o,i,u));case"hash_table":return A$(o,i,u,s);case"custom":const l=U0(o.op);if(l&&l.customExecutor)return l.customExecutor(new f$(o,i,u));throw TypeError(`Custom op ${o.op} is not registered.`);default:throw TypeError(`Unknown op '${o.op}'. File an issue at https://github.com/tensorflow/tfjs/issues so we can add it, or register a custom execution with tf.registerOp()`)}})(n,e,t);return qn(a)?a.then(o=>[].concat(o)):[].concat(a)}class Hl{constructor(e={},t={},s={},r={},a){this.weightMap=e,this.tensorArrayMap=t,this.tensorListMap=s,this.functionMap=r,this.parseNodeNameCache=a,this.rootContext={id:0,frameName:"",iterationId:0},this.contexts=[this.rootContext],this.lastId=0,this.generateCurrentContextIds()}newFrame(e,t){return{id:e,frameName:t,iterationId:0}}set currentContext(e){this.contexts!==e&&(this.contexts=e,this.generateCurrentContextIds())}get currentContext(){return this.contexts}get currentContextId(){return this._currentContextIds[0]}get currentContextIds(){return this._currentContextIds}generateCurrentContextIds(){const e=[];for(let t=0;t<this.contexts.length-1;t++){const s=this.contexts.slice(0,this.contexts.length-t);e.push(this.contextIdforContexts(s))}e.push(""),this._currentContextIds=e}contextIdforContexts(e){return e?e.map(t=>t.id===0&&t.iterationId===0?"":`${t.frameName}-${t.iterationId}`).join("/"):""}enterFrame(e){this.contexts&&(this.lastId++,this.contexts=this.contexts.slice(),this.contexts.push(this.newFrame(this.lastId,e)),this._currentContextIds.unshift(this.contextIdforContexts(this.contexts)))}exitFrame(){if(this.contexts&&this.contexts.length>1)this.contexts=this.contexts.slice(),this.contexts.splice(-1),this.currentContextIds.shift();else throw new Error("Cannot exit frame, the context is empty")}nextIteration(){if(this.contexts&&this.contexts.length>0){this.contexts=this.contexts.slice(),this.lastId++;const e=Object.assign({},this.contexts[this.contexts.length-1]);e.iterationId+=1,e.id=this.lastId,this.contexts.splice(-1,1,e),this._currentContextIds.splice(0,1,this.contextIdforContexts(this.contexts))}else throw new Error("Cannot increase frame iteration, the context is empty")}getWeight(e){return this.weightMap[e]}addTensorArray(e){this.tensorArrayMap[e.id]=e}getTensorArray(e){return this.tensorArrayMap[e]}addTensorList(e){this.tensorListMap[e.id]=e}getTensorList(e){return this.tensorListMap[e]}dispose(e){for(const t in this.tensorArrayMap)this.tensorArrayMap[t].clearAndClose(e);for(const t in this.tensorListMap)this.tensorListMap[t].clearAndClose(e)}}/**
 * @license
 * Copyright 2019 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */function Kl(n,e,t,s){const r=new Set,a=[];let o=null,i=null;const u=new Set,l=new Set(Object.keys(n).map(b=>Nt(b)[0]));s=s||[];const f=new Set(s.map(b=>Nt(b.name)[0])),g=[...e];for(;g.length>0;){const b=g.pop();if((cr(b)||H$(b)||K$(b))&&o==null&&(o=b,i=o.children.map(N=>N.name).filter(N=>r.has(N))),r.add(b.name),t[b.name]==null&&!l.has(b.name)&&!f.has(b.name)){if(b.inputs.length===0){a.push(b.name);continue}b.inputs.forEach(N=>{u.has(N.name)||(u.add(N.name),g.push(N))})}}return{inputs:n,outputs:e,usedNodes:r,missingInputs:a,dynamicNode:o,syncInputs:i}}function L$(n,e){const{usedNodes:t,inputs:s}=e,r=Object.keys(s).map(T=>Nt(T)[0]).map(T=>n.nodes[T]),a=n.initNodes||[],o=T=>t.has(typeof T=="string"?T:T.name);function i(T){return[...new Map(T.map(F=>[F.name,F])).values()]}const u=i([...r,...n.weights,...a]).filter(o),l=i([...u,...Object.values(n.nodes)]).filter(o),f=new Map(l.map(T=>[T.name,T])),g={};for(const T of l){g[T.name]=g[T.name]||0;for(const F of T.children)o(F)||(g[F.name]=Number.POSITIVE_INFINITY),g[F.name]=(g[F.name]||0)+1}const b=Object.entries(g).filter(([,T])=>T===0).map(([T])=>T),N=[...b];for(;b.length>0;){const T=b.pop(),F=f.get(T);for(const M of F.children.filter(o))--g[M.name]===0&&(N.push(M.name),b.push(M.name))}const E=N.map(T=>f.get(T)),I=B$(E,u);return U$(I,u),I}function B$(n,e){const t=new Map(n.map(o=>[o.name,o])),s=e.map(o=>o.name),r=new Set(s);for(;s.length>0;){const o=s.pop(),i=t.get(o);for(const u of i.children)!t.has(u.name)||r.has(u.name)||(r.add(u.name),s.push(u.name))}return n.filter(o=>r.has(o.name))}class ga extends Error{constructor(e){super(`NodesExecutionOrderError: ${e}`)}}function U$(n,e){const t=new Map(n.map((i,u)=>[i.name,u])),s=new Set(e.map(i=>i.name)),r=i=>s.has(typeof i=="string"?i:i.name),a=new Set(n.map(i=>i.name)),o=i=>a.has(typeof i=="string"?i:i.name);for(const i of n){for(const u of i.children.filter(o)){if(!t.has(u.name))throw new ga(`Child ${u.name} of node ${i.name} is unreachable.`);if(t.get(i.name)>t.get(u.name))throw new ga(`Node ${i.name} is scheduled to run after its child ${u.name}.`)}if(!r(i))for(const u of i.inputs){if(!t.has(u.name))throw new ga(`Input ${u.name} of node ${i.name} is unreachable.`);if(t.get(u.name)>t.get(i.name))throw new ga(`Node ${i.name} is scheduled to run before its input ${u.name}.`)}}}function V$(n){const e=new Map(n.map((i,u)=>[i.name,u])),t=Number.MAX_SAFE_INTEGER,s=n.map((i,u)=>cr(i)?t:u),r=i=>{const u=s[e.get(i.name)];return u??-1},a=n.map((i,u)=>i.children.map(r).reduce((l,f)=>Math.max(l,f),s[u])),o=new Map;for(let i=0;i<n.length;++i){const u=a[i];if(u===t)continue;const l=n[i],f=n[u];o.has(f.name)||o.set(f.name,[]),o.get(f.name).push(l)}return o}const W$=new Set(["Switch","Merge","Enter","Exit","NextIteration","StatelessIf","StatelessWhile","if","While"]),q$=new Set(["NonMaxSuppressionV2","NonMaxSuppressionV3","NonMaxSuppressionV5","Where"]),G$=new Set(["HashTable","HashTableV2","LookupTableImport","LookupTableImportV2","LookupTableFind","LookupTableFindV2","LookupTableSize","LookupTableSizeV2"]);function cr(n){return W$.has(n.op)}function H$(n){return q$.has(n.op)}function K$(n){return G$.has(n.op)}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */class Fa{get weightIds(){return this.parent?this.parent.weightIds:this._weightIds}get functionExecutorMap(){return this.parent?this.parent.functionExecutorMap:this._functionExecutorMap}get weightMap(){return this.parent?this.parent.weightMap:this._weightMap}set weightMap(e){const t=Object.keys(e).map(s=>e[s].map(r=>r.id));this._weightIds=[].concat(...t),this._weightMap=e}set resourceManager(e){this._resourceManager=e}get inputs(){return this._inputs.map(e=>({name:e.name,shape:e.attrParams.shape?e.attrParams.shape.value:void 0,dtype:e.attrParams.dtype?e.attrParams.dtype.value:void 0}))}get outputs(){return this._outputs.map(e=>({name:e.name,shape:e.attrParams.shape?e.attrParams.shape.value:void 0,dtype:e.attrParams.dtype?e.attrParams.dtype.value:void 0}))}get inputNodes(){return this._inputs.map(e=>e.signatureKey||e.name)}get outputNodes(){return this._outputs.map(e=>{const t=e.signatureKey||e.name;return e.defaultOutput?`${t}:${e.defaultOutput}`:t})}get functions(){return Object.keys(this._functions).reduce((e,t)=>(e[t]=this._functions[t].signature,e),{})}constructor(e,t){this.graph=e,this.parent=t,this.compiledMap=new Map,this.parseNodeNameCache=new Map,this._weightMap={},this.SEPARATOR=",",this._functions={},this._functionExecutorMap={},this.keepIntermediateTensors=!1,this._outputs=e.outputs,this._inputs=e.inputs,this._initNodes=e.initNodes,this._signature=e.signature,this._functions=e.functions,e.functions!=null&&Object.keys(e.functions).forEach(s=>{this._functionExecutorMap[s]=new Fa(e.functions[s],this)})}getCompilationKey(e,t){const s=e.map(a=>a.name).sort(),r=t.map(a=>a.name).sort();return s.join(this.SEPARATOR)+"--"+r.join(this.SEPARATOR)}compile(e,t){const s=Kl(e,t,this.weightMap,this._initNodes),{missingInputs:r,dynamicNode:a,syncInputs:o}=s;if(a!=null)throw new Error(`This execution contains the node '${a.name}', which has the dynamic op '${a.op}'. Please use model.executeAsync() instead. Alternatively, to avoid the dynamic ops, specify the inputs [${o}]`);if(r.length>0){const l=t.map(g=>g.name),f=Object.keys(e);throw new Error(`Cannot compute the outputs [${l}] from the provided inputs [${f}]. Missing the following inputs: [${r}]`)}const i=L$(this.graph,s),u=V$(i);return{orderedNodes:i,nodeLiveUntilMap:u}}cloneAndKeepTensor(e){if(e==null)return null;const t=e.clone();return Vt(t),t}cloneTensorList(e){return e?e.map(s=>this.cloneAndKeepTensor(s)):null}cloneTensorMap(e){return Object.fromEntries(Object.entries(e).map(([t,s])=>[t,this.cloneTensorList(s)]))}execute(e,t){this.disposeIntermediateTensors(),e=this.mapInputs(e);const s=Object.keys(e).sort();this.checkInputs(e),this.checkInputShapeAndType(e),t=this.mapOutputs(t),this.checkOutputs(t);const r=s.map(b=>this.graph.nodes[Nt(b)[0]]),a=t.map(b=>Nt(b)[0]),o=new Set(a);let i=a.map(b=>this.graph.nodes[b]);i.length===0&&(i=this._outputs);const u=this.getCompilationKey(r,i);let l=this.compiledMap.get(u);l==null&&(l=this.compile(e,i),this.compiledMap.set(u,l));try{this.keepIntermediateTensors=me().getBool("KEEP_INTERMEDIATE_TENSORS")}catch(b){this.keepIntermediateTensors=!1,console.warn(b.message)}const f={},g={};return Se(()=>{const b=new Hl(this.weightMap,f,g,this.functionExecutorMap,this.parseNodeNameCache),N=Object.assign({},this.weightMap);this.keepIntermediateTensors&&(this.clonedTensorsMap=this.cloneTensorMap(this.weightMap)),Object.keys(e).forEach(F=>{const[M,D]=Nt(F,b),C=[];C[D]=e[F],N[M]=C,this.keepIntermediateTensors&&(this.clonedTensorsMap[M]=this.cloneTensorList(C))});const E=this.getFrozenTensorIds(N),{orderedNodes:I,nodeLiveUntilMap:T}=l;for(const F of I){if(N[F.name])continue;const M=Gl(F,N,b,this._resourceManager);if(qn(M))throw new Error(`The execution of the op '${F.op}' returned a promise. Please use model.executeAsync() instead.`);N[F.name]=M,this.keepIntermediateTensors&&(this.clonedTensorsMap[F.name]=this.cloneTensorList(M)),this.checkTensorForDisposalWithNodeLiveUntilInfo(F,N,b,E,o,T.get(F.name))}return this.parent==null&&b.dispose(E),t.map(F=>nt(F,N,b))})}getFrozenTensorIds(e){const t=[].concat.apply([],Object.keys(e).map(s=>e[s]).map(s=>s.map(r=>r.id)));return new Set(t)}checkTensorForDisposal(e,t,s,r,a,o,i){if(!(cr(t)||o.has(e))){for(const u of s[e])u!=null&&(i[u.id]=(i[u.id]||0)+t.children.length);for(const u of t.inputs){if(cr(u))continue;const l=Bl(u.name,s,r);if(l!=null)for(const f of l){if(!f||f.kept||a.has(f.id))continue;const g=i[f.id];g===1?(f.dispose(),delete i[f.id]):g!=null&&i[f.id]--}}}}checkTensorForDisposalWithNodeLiveUntilInfo(e,t,s,r,a,o){function i(u){return cr(u)||a.has(u.name)}if(!(cr(e)||o==null))for(const u of o){if(i(u))continue;const l=Bl(u.name,t,s);for(const f of l)!f||f.kept||r.has(f.id)||f.dispose()}}async executeAsync(e,t){return this._executeAsync(e,t)}disposeIntermediateTensors(){this.clonedTensorsMap&&(Object.values(this.clonedTensorsMap).forEach(e=>{for(const t of e)t&&!t.isDisposed&&t.dispose()}),this.clonedTensorsMap=null)}getIntermediateTensors(){return this.clonedTensorsMap}async _executeAsync(e,t,s=!1,r={},a={}){this.disposeIntermediateTensors(),s||(e=this.mapInputs(e),this.checkInputs(e),this.checkInputShapeAndType(e),t=this.mapOutputs(t),this.checkOutputs(t));try{this.keepIntermediateTensors=me().getBool("KEEP_INTERMEDIATE_TENSORS")}catch(b){this.keepIntermediateTensors=!1,console.warn(b.message)}const o=new Hl(this.weightMap,r,a,this.functionExecutorMap,this.parseNodeNameCache);this.keepIntermediateTensors&&(this.clonedTensorsMap=this.cloneTensorMap(this.weightMap));const i=await this.executeWithControlFlow(e,o,t,s),u=t.map(b=>nt(b,i,o)),l=u.map(b=>b.id),f=Object.keys(e).map(b=>e[b].id),g=new Set([...l,...f,...this.weightIds]);return Object.values(i).forEach(b=>{b.forEach(N=>{N&&!N.isDisposed&&!g.has(N.id)&&N.dispose()})}),this.parent==null&&o.dispose(g),u}async executeFunctionAsync(e,t,s){const r=e.reduce((a,o,i)=>(a[this.inputs[i].name]=o,a),{});return this._executeAsync(r,this.outputNodes,!0,t,s)}async executeWithControlFlow(e,t,s,r){const a=Object.keys(e),o=a.map(C=>this.graph.nodes[Nt(C)[0]]),i=s.map(C=>Nt(C)[0]),u=new Set(i);let l=i.map(C=>this.graph.nodes[C]);l.length===0&&(l=this._outputs);const{usedNodes:f,missingInputs:g,dynamicNode:b,syncInputs:N}=Kl(e,l,this.weightMap,this._initNodes),E=[...o,...this.graph.weights,...this._initNodes||[]].map(C=>({node:C,contexts:t.currentContext})),I=Object.assign({},this.weightMap);Object.keys(e).forEach(C=>{const[U,G]=Nt(C),ee=[];ee[G]=e[C],I[U]=ee});const T={},F=this.getFrozenTensorIds(I),M={};for(;E.length>0;){const C=this.processStack(o,E,t,I,M,F,u,T,f);await Promise.all(C)}b==null&&!r&&console.warn("This model execution did not contain any nodes with control flow or dynamic output shapes. You can use model.execute() instead.");const D=l.filter(C=>!cr(C)&&!nt(C.name,I,t)).map(C=>C.name);if(D.length>0){let C="";throw b!=null&&(C=`Alternatively, to avoid the dynamic ops, use model.execute() and specify the inputs [${N}]`),new Error(`Cannot compute the outputs [${D}] from the provided inputs [${a}]. Consider providing the following inputs: [${g}]. ${C}`)}return I}processStack(e,t,s,r,a,o,i,u,l){const f=[];for(;t.length>0;){const g=t.pop();s.currentContext=g.contexts;let b="";if(g.node.op==="Enter"&&w("isConstant",g.node,r,s)&&([b]=gn(g.node.name,s)),r[g.node.name]==null){const N=Gl(g.node,r,s,this._resourceManager);b||([b]=gn(g.node.name,s));const E=s.currentContext;qn(N)?f.push(N.then(I=>(r[b]=I,this.keepIntermediateTensors&&(this.clonedTensorsMap[b]=this.cloneTensorList(I)),s.currentContext=E,this.checkTensorForDisposal(b,g.node,r,s,o,i,u),this.processChildNodes(g.node,t,s,r,a,l),I))):(r[b]=N,this.keepIntermediateTensors&&(this.clonedTensorsMap[b]=this.cloneTensorList(N)),this.checkTensorForDisposal(b,g.node,r,s,o,i,u),this.processChildNodes(g.node,t,s,r,a,l))}else this.processChildNodes(g.node,t,s,r,a,l)}return f}processChildNodes(e,t,s,r,a,o){e.children.forEach(i=>{const[u]=gn(i.name,s);a[u]||!o.has(i.name)||(i.op==="Merge"?i.inputNames.some(l=>!!nt(l,r,s))&&(a[u]=!0,t.push({contexts:s.currentContext,node:i})):i.inputNames.every(l=>!!nt(l,r,s))&&(a[u]=!0,t.push({contexts:s.currentContext,node:i})))})}dispose(){Object.keys(this.weightMap).forEach(e=>this.weightMap[e].forEach(t=>t.dispose()))}checkInputShapeAndType(e){Object.keys(e).forEach(t=>{const s=e[t],[r]=Nt(t),a=this.graph.nodes[r];if(a.attrParams.shape&&a.attrParams.shape.value){const o=a.attrParams.shape.value,i=o.length===s.shape.length&&s.shape.every((u,l)=>o[l]===-1||o[l]===u);O(i,()=>`The shape of dict['${a.name}'] provided in model.execute(dict) must be [${o}], but was [${s.shape}]`)}a.attrParams.dtype&&a.attrParams.dtype.value&&O(s.dtype===a.attrParams.dtype.value,()=>`The dtype of dict['${a.name}'] provided in model.execute(dict) must be ${a.attrParams.dtype.value}, but was ${s.dtype}`)})}mapInputs(e){var t,s;const r={};for(const a in e){const o=(s=(t=this._signature)===null||t===void 0?void 0:t.inputs)===null||s===void 0?void 0:s[a];o!=null?r[o.name]=e[a]:r[a]=e[a]}return r}checkInputs(e){const t=Object.keys(e).filter(s=>{const[r]=Nt(s);return this.graph.nodes[r]==null});if(t.length>0)throw new Error(`The dict provided in model.execute(dict) has keys: [${t}] that are not part of graph`)}mapOutputs(e){return e.map(t=>{var s,r;const a=(r=(s=this._signature)===null||s===void 0?void 0:s.outputs)===null||r===void 0?void 0:r[t];return a!=null?a.name:t},{})}checkOutputs(e){e.forEach(t=>{const[s]=Nt(t);if(!this.graph.nodes[s])throw new Error(`The output '${t}' is not found in the graph`)})}}class X${constructor(e={},t={}){this.hashTableNameToHandle=e,this.hashTableMap=t}addHashTable(e,t){this.hashTableNameToHandle[e]=t.handle,this.hashTableMap[t.id]=t}getHashTableHandleByName(e){return this.hashTableNameToHandle[e]}getHashTableById(e){return this.hashTableMap[e]}dispose(){for(const e in this.hashTableMap)this.hashTableMap[e].clearAndClose(),delete this.hashTableMap[e];for(const e in this.hashTableNameToHandle)this.hashTableNameToHandle[e].dispose(),delete this.hashTableNameToHandle[e]}}/**
 * @license
 * Copyright 2018 Google LLC. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * =============================================================================
 */const Y$="?tfjs-format=file",Z$="model.json";class J${get modelVersion(){return this.version}get inputNodes(){return this.executor.inputNodes}get outputNodes(){return this.executor.outputNodes}get inputs(){return this.executor.inputs}get outputs(){return this.executor.outputs}get weights(){return this.executor.weightMap}get metadata(){return this.artifacts.userDefinedMetadata}get modelSignature(){return this.signature}get modelStructuredOutputKeys(){return this.structuredOutputKeys}constructor(e,t={},s=Gu){this.modelUrl=e,this.loadOptions=t,this.version="n/a",this.io=s,t==null&&(this.loadOptions={}),this.resourceManager=new X$}findIOHandler(){const e=this.modelUrl;if(e.load!=null)this.handler=e;else if(this.loadOptions.requestInit!=null)this.handler=this.io.browserHTTPRequest(e,this.loadOptions);else{const t=this.io.getLoadHandlers(e,this.loadOptions);if(t.length===0)t.push(this.io.browserHTTPRequest(e,this.loadOptions));else if(t.length>1)throw new Error(`Found more than one (${t.length}) load handlers for URL '${[e]}'`);this.handler=t[0]}}load(){if(this.findIOHandler(),this.handler.load==null)throw new Error("Cannot proceed with model loading because the IOHandler provided does not have the `load` method implemented.");const e=this.handler.load();return qn(e)?e.then(t=>t.getWeightStream==null?this.loadSync(t):this.loadStreaming(t)):this.loadSync(e)}loadSync(e){const t=this.io.decodeWeights(e.weightData,e.weightSpecs);return this.loadWithWeightMap(e,t)}async loadStreaming(e){if(e.getWeightStream==null)throw new Error("Model artifacts missing streamWeights function");const t=await Mp(e.getWeightStream(),e.weightSpecs);return this.loadWithWeightMap(e,t)}loadWithWeightMap(e,t){this.artifacts=e;const s=this.artifacts.modelTopology;let r=this.artifacts.signature;if(this.artifacts.userDefinedMetadata!=null){const a=this.artifacts.userDefinedMetadata;a.signature!=null&&(r=a.signature),a.structuredOutputKeys!=null&&(this.structuredOutputKeys=a.structuredOutputKeys)}if(this.signature=r,this.version=`${s.versions.producer}.${s.versions.minConsumer}`,this.executor=new Fa(Ul.Instance.transformGraph(s,this.signature)),this.executor.weightMap=this.convertTensorMapToTensorsMap(t),this.executor.resourceManager=this.resourceManager,e.modelInitializer!=null&&e.modelInitializer.node!=null){const a=Ul.Instance.transformGraph(e.modelInitializer);this.initializer=new Fa(a),this.initializer.weightMap=this.executor.weightMap,this.initializer.resourceManager=this.resourceManager,this.initializerSignature=e.initializerSignature}return!0}async save(e,t){if(typeof e=="string"){const s=this.io.getSaveHandlers(e);if(s.length===0)throw new Error(`Cannot find any save handlers for URL '${e}'`);if(s.length>1)throw new Error(`Found more than one (${s.length}) save handlers for URL '${e}'`);e=s[0]}if(e.save==null)throw new Error("GraphModel.save() cannot proceed because the IOHandler provided does not have the `save` attribute defined.");return e.save(this.artifacts)}addStructuredOutputNames(e){if(this.structuredOutputKeys){const t=e instanceof Ve?[e]:e,s={};return t.forEach((r,a)=>s[this.structuredOutputKeys[a]]=r),s}return e}predict(e,t){const s=this.execute(e,this.outputNodes);return this.addStructuredOutputNames(s)}async predictAsync(e,t){const s=await this.executeAsync(e,this.outputNodes);return this.addStructuredOutputNames(s)}normalizeInputs(e){var t;if(!(e instanceof Ve)&&!Array.isArray(e)){const a=(t=this.signature)===null||t===void 0?void 0:t.inputs;if(a!=null)for(const o in a){const i=a[o];i.resourceId!=null&&(e[o]=this.resourceIdToCapturedInput[i.resourceId])}return e}e=Array.isArray(e)?e:[e];const s=Object.keys(this.resourceIdToCapturedInput).length;if(e.length+s!==this.inputNodes.length)throw new Error(`Input tensor count mismatch, the graph model has ${this.inputNodes.length-s} non-resource placeholders, while there are ${e.length} input tensors provided.`);let r=0;return this.inputNodes.reduce((a,o)=>{var i,u,l;const f=(l=(u=(i=this.signature)===null||i===void 0?void 0:i.inputs)===null||u===void 0?void 0:u[o])===null||l===void 0?void 0:l.resourceId;return f!=null?a[o]=this.resourceIdToCapturedInput[f]:a[o]=e[r++],a},{})}normalizeOutputs(e){return e=e||this.outputNodes,Array.isArray(e)?e:[e]}executeInitializerGraph(){return this.initializer==null?[]:this.initializerSignature==null?this.initializer.execute({},[]):this.initializer.execute({},Object.keys(this.initializerSignature.outputs))}async executeInitializerGraphAsync(){return this.initializer==null?[]:this.initializerSignature==null?this.initializer.executeAsync({},[]):this.initializer.executeAsync({},Object.keys(this.initializerSignature.outputs))}setResourceIdToCapturedInput(e){if(this.resourceIdToCapturedInput={},this.initializerSignature){const t=this.initializerSignature.outputs,s=Object.keys(t);for(let r=0;r<s.length;r++){const a=s[r],o=t[a];this.resourceIdToCapturedInput[o.resourceId]=e[r]}}}execute(e,t){this.resourceIdToCapturedInput==null&&this.setResourceIdToCapturedInput(this.executeInitializerGraph()),e=this.normalizeInputs(e),t=this.normalizeOutputs(t);const s=this.executor.execute(e,t);return s.length>1?s:s[0]}async executeAsync(e,t){this.resourceIdToCapturedInput==null&&this.setResourceIdToCapturedInput(await this.executeInitializerGraphAsync()),e=this.normalizeInputs(e),t=this.normalizeOutputs(t);const s=await this.executor.executeAsync(e,t);return s.length>1?s:s[0]}getIntermediateTensors(){return this.executor.getIntermediateTensors()}disposeIntermediateTensors(){this.executor.disposeIntermediateTensors()}convertTensorMapToTensorsMap(e){return Object.keys(e).reduce((t,s)=>(t[s]=[e[s]],t),{})}dispose(){this.executor.dispose(),this.initializer&&(this.initializer.dispose(),this.resourceIdToCapturedInput&&ft(this.resourceIdToCapturedInput)),this.resourceManager.dispose()}}async function Xl(n,e={},t=Gu){if(n==null)throw new Error("modelUrl in loadGraphModel() cannot be null. Please provide a url or an IOHandler that loads the model");e==null&&(e={}),e.fromTFHub&&typeof n=="string"&&(n=Q$(n));const s=new J$(n,e,t);return await s.load(),s}function Q$(n){return n.endsWith("/")||(n=n+"/"),`${n}${Z$}${Y$}`}/**
    * @license
    * Copyright 2023 Google LLC. All Rights Reserved.
    * Licensed under the Apache License, Version 2.0 (the "License");
    * you may not use this file except in compliance with the License.
    * You may obtain a copy of the License at
    *
    * http://www.apache.org/licenses/LICENSE-2.0
    *
    * Unless required by applicable law or agreed to in writing, software
    * distributed under the License is distributed on an "AS IS" BASIS,
    * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    * See the License for the specific language governing permissions and
    * limitations under the License.
    * =============================================================================
    */function Pa(n,e,t,s){return new(t||(t=Promise))(function(r,a){function o(l){try{u(s.next(l))}catch(f){a(f)}}function i(l){try{u(s.throw(l))}catch(f){a(f)}}function u(l){var f;l.done?r(l.value):(f=l.value,f instanceof t?f:new t(function(g){g(f)})).then(o,i)}u((s=s.apply(n,e||[])).next())})}function Ma(n,e){var t,s,r,a,o={label:0,sent:function(){if(1&r[0])throw r[1];return r[1]},trys:[],ops:[]};return a={next:i(0),throw:i(1),return:i(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function i(u){return function(l){return function(f){if(t)throw new TypeError("Generator is already executing.");for(;o;)try{if(t=1,s&&(r=2&f[0]?s.return:f[0]?s.throw||((r=s.return)&&r.call(s),0):s.next)&&!(r=r.call(s,f[1])).done)return r;switch(s=0,r&&(f=[2&f[0],r.value]),f[0]){case 0:case 1:r=f;break;case 4:return o.label++,{value:f[1],done:!1};case 5:o.label++,s=f[1],f=[0];continue;case 7:f=o.ops.pop(),o.trys.pop();continue;default:if(!(r=(r=o.trys).length>0&&r[r.length-1])&&(f[0]===6||f[0]===2)){o=0;continue}if(f[0]===3&&(!r||f[1]>r[0]&&f[1]<r[3])){o.label=f[1];break}if(f[0]===6&&o.label<r[1]){o.label=r[1],r=f;break}if(r&&o.label<r[2]){o.label=r[2],o.ops.push(f);break}r[2]&&o.ops.pop(),o.trys.pop();continue}f=e.call(n,o)}catch(g){f=[6,g],s=0}finally{t=r=0}if(5&f[0])throw f[1];return{value:f[0]?f[1]:void 0,done:!0}}([u,l])}}}var eI={0:"tench, Tinca tinca",1:"goldfish, Carassius auratus",2:"great white shark, white shark, man-eater, man-eating shark, Carcharodon carcharias",3:"tiger shark, Galeocerdo cuvieri",4:"hammerhead, hammerhead shark",5:"electric ray, crampfish, numbfish, torpedo",6:"stingray",7:"cock",8:"hen",9:"ostrich, Struthio camelus",10:"brambling, Fringilla montifringilla",11:"goldfinch, Carduelis carduelis",12:"house finch, linnet, Carpodacus mexicanus",13:"junco, snowbird",14:"indigo bunting, indigo finch, indigo bird, Passerina cyanea",15:"robin, American robin, Turdus migratorius",16:"bulbul",17:"jay",18:"magpie",19:"chickadee",20:"water ouzel, dipper",21:"kite",22:"bald eagle, American eagle, Haliaeetus leucocephalus",23:"vulture",24:"great grey owl, great gray owl, Strix nebulosa",25:"European fire salamander, Salamandra salamandra",26:"common newt, Triturus vulgaris",27:"eft",28:"spotted salamander, Ambystoma maculatum",29:"axolotl, mud puppy, Ambystoma mexicanum",30:"bullfrog, Rana catesbeiana",31:"tree frog, tree-frog",32:"tailed frog, bell toad, ribbed toad, tailed toad, Ascaphus trui",33:"loggerhead, loggerhead turtle, Caretta caretta",34:"leatherback turtle, leatherback, leathery turtle, Dermochelys coriacea",35:"mud turtle",36:"terrapin",37:"box turtle, box tortoise",38:"banded gecko",39:"common iguana, iguana, Iguana iguana",40:"American chameleon, anole, Anolis carolinensis",41:"whiptail, whiptail lizard",42:"agama",43:"frilled lizard, Chlamydosaurus kingi",44:"alligator lizard",45:"Gila monster, Heloderma suspectum",46:"green lizard, Lacerta viridis",47:"African chameleon, Chamaeleo chamaeleon",48:"Komodo dragon, Komodo lizard, dragon lizard, giant lizard, Varanus komodoensis",49:"African crocodile, Nile crocodile, Crocodylus niloticus",50:"American alligator, Alligator mississipiensis",51:"triceratops",52:"thunder snake, worm snake, Carphophis amoenus",53:"ringneck snake, ring-necked snake, ring snake",54:"hognose snake, puff adder, sand viper",55:"green snake, grass snake",56:"king snake, kingsnake",57:"garter snake, grass snake",58:"water snake",59:"vine snake",60:"night snake, Hypsiglena torquata",61:"boa constrictor, Constrictor constrictor",62:"rock python, rock snake, Python sebae",63:"Indian cobra, Naja naja",64:"green mamba",65:"sea snake",66:"horned viper, cerastes, sand viper, horned asp, Cerastes cornutus",67:"diamondback, diamondback rattlesnake, Crotalus adamanteus",68:"sidewinder, horned rattlesnake, Crotalus cerastes",69:"trilobite",70:"harvestman, daddy longlegs, Phalangium opilio",71:"scorpion",72:"black and gold garden spider, Argiope aurantia",73:"barn spider, Araneus cavaticus",74:"garden spider, Aranea diademata",75:"black widow, Latrodectus mactans",76:"tarantula",77:"wolf spider, hunting spider",78:"tick",79:"centipede",80:"black grouse",81:"ptarmigan",82:"ruffed grouse, partridge, Bonasa umbellus",83:"prairie chicken, prairie grouse, prairie fowl",84:"peacock",85:"quail",86:"partridge",87:"African grey, African gray, Psittacus erithacus",88:"macaw",89:"sulphur-crested cockatoo, Kakatoe galerita, Cacatua galerita",90:"lorikeet",91:"coucal",92:"bee eater",93:"hornbill",94:"hummingbird",95:"jacamar",96:"toucan",97:"drake",98:"red-breasted merganser, Mergus serrator",99:"goose",100:"black swan, Cygnus atratus",101:"tusker",102:"echidna, spiny anteater, anteater",103:"platypus, duckbill, duckbilled platypus, duck-billed platypus, Ornithorhynchus anatinus",104:"wallaby, brush kangaroo",105:"koala, koala bear, kangaroo bear, native bear, Phascolarctos cinereus",106:"wombat",107:"jelly fish",108:"sea anemone, anemone",109:"brain coral",110:"flatworm, platyhelminth",111:"nematode, nematode worm, roundworm",112:"conch",113:"snail",114:"slug",115:"sea slug, nudibranch",116:"chiton, coat-of-mail shell, sea cradle, polyplacophore",117:"chambered nautilus, pearly nautilus, nautilus",118:"Dungeness crab, Cancer magister",119:"rock crab, Cancer irroratus",120:"fiddler crab",121:"king crab, Alaska crab, Alaskan king crab, Alaska king crab, Paralithodes camtschatica",122:"American lobster, Northern lobster, Maine lobster, Homarus americanus",123:"spiny lobster, langouste, rock lobster, crawfish, crayfish, sea crawfish",124:"crayfish, crawfish, crawdad, crawdaddy",125:"hermit crab",126:"isopod",127:"white stork, Ciconia ciconia",128:"black stork, Ciconia nigra",129:"spoonbill",130:"flamingo",131:"little blue heron, Egretta caerulea",132:"American egret, great white heron, Egretta albus",133:"bittern",134:"crane",135:"limpkin, Aramus pictus",136:"European gallinule, Porphyrio porphyrio",137:"American coot, marsh hen, mud hen, water hen, Fulica americana",138:"bustard",139:"ruddy turnstone, Arenaria interpres",140:"red-backed sandpiper, dunlin, Erolia alpina",141:"redshank, Tringa totanus",142:"dowitcher",143:"oystercatcher, oyster catcher",144:"pelican",145:"king penguin, Aptenodytes patagonica",146:"albatross, mollymawk",147:"grey whale, gray whale, devilfish, Eschrichtius gibbosus, Eschrichtius robustus",148:"killer whale, killer, orca, grampus, sea wolf, Orcinus orca",149:"dugong, Dugong dugon",150:"sea lion",151:"Chihuahua",152:"Japanese spaniel",153:"Maltese dog, Maltese terrier, Maltese",154:"Pekinese, Pekingese, Peke",155:"Shih-Tzu",156:"Blenheim spaniel",157:"papillon",158:"toy terrier",159:"Rhodesian ridgeback",160:"Afghan hound, Afghan",161:"basset, basset hound",162:"beagle",163:"bloodhound, sleuthhound",164:"bluetick",165:"black-and-tan coonhound",166:"Walker hound, Walker foxhound",167:"English foxhound",168:"redbone",169:"borzoi, Russian wolfhound",170:"Irish wolfhound",171:"Italian greyhound",172:"whippet",173:"Ibizan hound, Ibizan Podenco",174:"Norwegian elkhound, elkhound",175:"otterhound, otter hound",176:"Saluki, gazelle hound",177:"Scottish deerhound, deerhound",178:"Weimaraner",179:"Staffordshire bullterrier, Staffordshire bull terrier",180:"American Staffordshire terrier, Staffordshire terrier, American pit bull terrier, pit bull terrier",181:"Bedlington terrier",182:"Border terrier",183:"Kerry blue terrier",184:"Irish terrier",185:"Norfolk terrier",186:"Norwich terrier",187:"Yorkshire terrier",188:"wire-haired fox terrier",189:"Lakeland terrier",190:"Sealyham terrier, Sealyham",191:"Airedale, Airedale terrier",192:"cairn, cairn terrier",193:"Australian terrier",194:"Dandie Dinmont, Dandie Dinmont terrier",195:"Boston bull, Boston terrier",196:"miniature schnauzer",197:"giant schnauzer",198:"standard schnauzer",199:"Scotch terrier, Scottish terrier, Scottie",200:"Tibetan terrier, chrysanthemum dog",201:"silky terrier, Sydney silky",202:"soft-coated wheaten terrier",203:"West Highland white terrier",204:"Lhasa, Lhasa apso",205:"flat-coated retriever",206:"curly-coated retriever",207:"golden retriever",208:"Labrador retriever",209:"Chesapeake Bay retriever",210:"German short-haired pointer",211:"vizsla, Hungarian pointer",212:"English setter",213:"Irish setter, red setter",214:"Gordon setter",215:"Brittany spaniel",216:"clumber, clumber spaniel",217:"English springer, English springer spaniel",218:"Welsh springer spaniel",219:"cocker spaniel, English cocker spaniel, cocker",220:"Sussex spaniel",221:"Irish water spaniel",222:"kuvasz",223:"schipperke",224:"groenendael",225:"malinois",226:"briard",227:"kelpie",228:"komondor",229:"Old English sheepdog, bobtail",230:"Shetland sheepdog, Shetland sheep dog, Shetland",231:"collie",232:"Border collie",233:"Bouvier des Flandres, Bouviers des Flandres",234:"Rottweiler",235:"German shepherd, German shepherd dog, German police dog, alsatian",236:"Doberman, Doberman pinscher",237:"miniature pinscher",238:"Greater Swiss Mountain dog",239:"Bernese mountain dog",240:"Appenzeller",241:"EntleBucher",242:"boxer",243:"bull mastiff",244:"Tibetan mastiff",245:"French bulldog",246:"Great Dane",247:"Saint Bernard, St Bernard",248:"Eskimo dog, husky",249:"malamute, malemute, Alaskan malamute",250:"Siberian husky",251:"dalmatian, coach dog, carriage dog",252:"affenpinscher, monkey pinscher, monkey dog",253:"basenji",254:"pug, pug-dog",255:"Leonberg",256:"Newfoundland, Newfoundland dog",257:"Great Pyrenees",258:"Samoyed, Samoyede",259:"Pomeranian",260:"chow, chow chow",261:"keeshond",262:"Brabancon griffon",263:"Pembroke, Pembroke Welsh corgi",264:"Cardigan, Cardigan Welsh corgi",265:"toy poodle",266:"miniature poodle",267:"standard poodle",268:"Mexican hairless",269:"timber wolf, grey wolf, gray wolf, Canis lupus",270:"white wolf, Arctic wolf, Canis lupus tundrarum",271:"red wolf, maned wolf, Canis rufus, Canis niger",272:"coyote, prairie wolf, brush wolf, Canis latrans",273:"dingo, warrigal, warragal, Canis dingo",274:"dhole, Cuon alpinus",275:"African hunting dog, hyena dog, Cape hunting dog, Lycaon pictus",276:"hyena, hyaena",277:"red fox, Vulpes vulpes",278:"kit fox, Vulpes macrotis",279:"Arctic fox, white fox, Alopex lagopus",280:"grey fox, gray fox, Urocyon cinereoargenteus",281:"tabby, tabby cat",282:"tiger cat",283:"Persian cat",284:"Siamese cat, Siamese",285:"Egyptian cat",286:"cougar, puma, catamount, mountain lion, painter, panther, Felis concolor",287:"lynx, catamount",288:"leopard, Panthera pardus",289:"snow leopard, ounce, Panthera uncia",290:"jaguar, panther, Panthera onca, Felis onca",291:"lion, king of beasts, Panthera leo",292:"tiger, Panthera tigris",293:"cheetah, chetah, Acinonyx jubatus",294:"brown bear, bruin, Ursus arctos",295:"American black bear, black bear, Ursus americanus, Euarctos americanus",296:"ice bear, polar bear, Ursus Maritimus, Thalarctos maritimus",297:"sloth bear, Melursus ursinus, Ursus ursinus",298:"mongoose",299:"meerkat, mierkat",300:"tiger beetle",301:"ladybug, ladybeetle, lady beetle, ladybird, ladybird beetle",302:"ground beetle, carabid beetle",303:"long-horned beetle, longicorn, longicorn beetle",304:"leaf beetle, chrysomelid",305:"dung beetle",306:"rhinoceros beetle",307:"weevil",308:"fly",309:"bee",310:"ant, emmet, pismire",311:"grasshopper, hopper",312:"cricket",313:"walking stick, walkingstick, stick insect",314:"cockroach, roach",315:"mantis, mantid",316:"cicada, cicala",317:"leafhopper",318:"lacewing, lacewing fly",319:"dragonfly, darning needle, devil's darning needle, sewing needle, snake feeder, snake doctor, mosquito hawk, skeeter hawk",320:"damselfly",321:"admiral",322:"ringlet, ringlet butterfly",323:"monarch, monarch butterfly, milkweed butterfly, Danaus plexippus",324:"cabbage butterfly",325:"sulphur butterfly, sulfur butterfly",326:"lycaenid, lycaenid butterfly",327:"starfish, sea star",328:"sea urchin",329:"sea cucumber, holothurian",330:"wood rabbit, cottontail, cottontail rabbit",331:"hare",332:"Angora, Angora rabbit",333:"hamster",334:"porcupine, hedgehog",335:"fox squirrel, eastern fox squirrel, Sciurus niger",336:"marmot",337:"beaver",338:"guinea pig, Cavia cobaya",339:"sorrel",340:"zebra",341:"hog, pig, grunter, squealer, Sus scrofa",342:"wild boar, boar, Sus scrofa",343:"warthog",344:"hippopotamus, hippo, river horse, Hippopotamus amphibius",345:"ox",346:"water buffalo, water ox, Asiatic buffalo, Bubalus bubalis",347:"bison",348:"ram, tup",349:"bighorn, bighorn sheep, cimarron, Rocky Mountain bighorn, Rocky Mountain sheep, Ovis canadensis",350:"ibex, Capra ibex",351:"hartebeest",352:"impala, Aepyceros melampus",353:"gazelle",354:"Arabian camel, dromedary, Camelus dromedarius",355:"llama",356:"weasel",357:"mink",358:"polecat, fitch, foulmart, foumart, Mustela putorius",359:"black-footed ferret, ferret, Mustela nigripes",360:"otter",361:"skunk, polecat, wood pussy",362:"badger",363:"armadillo",364:"three-toed sloth, ai, Bradypus tridactylus",365:"orangutan, orang, orangutang, Pongo pygmaeus",366:"gorilla, Gorilla gorilla",367:"chimpanzee, chimp, Pan troglodytes",368:"gibbon, Hylobates lar",369:"siamang, Hylobates syndactylus, Symphalangus syndactylus",370:"guenon, guenon monkey",371:"patas, hussar monkey, Erythrocebus patas",372:"baboon",373:"macaque",374:"langur",375:"colobus, colobus monkey",376:"proboscis monkey, Nasalis larvatus",377:"marmoset",378:"capuchin, ringtail, Cebus capucinus",379:"howler monkey, howler",380:"titi, titi monkey",381:"spider monkey, Ateles geoffroyi",382:"squirrel monkey, Saimiri sciureus",383:"Madagascar cat, ring-tailed lemur, Lemur catta",384:"indri, indris, Indri indri, Indri brevicaudatus",385:"Indian elephant, Elephas maximus",386:"African elephant, Loxodonta africana",387:"lesser panda, red panda, panda, bear cat, cat bear, Ailurus fulgens",388:"giant panda, panda, panda bear, coon bear, Ailuropoda melanoleuca",389:"barracouta, snoek",390:"eel",391:"coho, cohoe, coho salmon, blue jack, silver salmon, Oncorhynchus kisutch",392:"rock beauty, Holocanthus tricolor",393:"anemone fish",394:"sturgeon",395:"gar, garfish, garpike, billfish, Lepisosteus osseus",396:"lionfish",397:"puffer, pufferfish, blowfish, globefish",398:"abacus",399:"abaya",400:"academic gown, academic robe, judge's robe",401:"accordion, piano accordion, squeeze box",402:"acoustic guitar",403:"aircraft carrier, carrier, flattop, attack aircraft carrier",404:"airliner",405:"airship, dirigible",406:"altar",407:"ambulance",408:"amphibian, amphibious vehicle",409:"analog clock",410:"apiary, bee house",411:"apron",412:"ashcan, trash can, garbage can, wastebin, ash bin, ash-bin, ashbin, dustbin, trash barrel, trash bin",413:"assault rifle, assault gun",414:"backpack, back pack, knapsack, packsack, rucksack, haversack",415:"bakery, bakeshop, bakehouse",416:"balance beam, beam",417:"balloon",418:"ballpoint, ballpoint pen, ballpen, Biro",419:"Band Aid",420:"banjo",421:"bannister, banister, balustrade, balusters, handrail",422:"barbell",423:"barber chair",424:"barbershop",425:"barn",426:"barometer",427:"barrel, cask",428:"barrow, garden cart, lawn cart, wheelbarrow",429:"baseball",430:"basketball",431:"bassinet",432:"bassoon",433:"bathing cap, swimming cap",434:"bath towel",435:"bathtub, bathing tub, bath, tub",436:"beach wagon, station wagon, wagon, estate car, beach waggon, station waggon, waggon",437:"beacon, lighthouse, beacon light, pharos",438:"beaker",439:"bearskin, busby, shako",440:"beer bottle",441:"beer glass",442:"bell cote, bell cot",443:"bib",444:"bicycle-built-for-two, tandem bicycle, tandem",445:"bikini, two-piece",446:"binder, ring-binder",447:"binoculars, field glasses, opera glasses",448:"birdhouse",449:"boathouse",450:"bobsled, bobsleigh, bob",451:"bolo tie, bolo, bola tie, bola",452:"bonnet, poke bonnet",453:"bookcase",454:"bookshop, bookstore, bookstall",455:"bottlecap",456:"bow",457:"bow tie, bow-tie, bowtie",458:"brass, memorial tablet, plaque",459:"brassiere, bra, bandeau",460:"breakwater, groin, groyne, mole, bulwark, seawall, jetty",461:"breastplate, aegis, egis",462:"broom",463:"bucket, pail",464:"buckle",465:"bulletproof vest",466:"bullet train, bullet",467:"butcher shop, meat market",468:"cab, hack, taxi, taxicab",469:"caldron, cauldron",470:"candle, taper, wax light",471:"cannon",472:"canoe",473:"can opener, tin opener",474:"cardigan",475:"car mirror",476:"carousel, carrousel, merry-go-round, roundabout, whirligig",477:"carpenter's kit, tool kit",478:"carton",479:"car wheel",480:"cash machine, cash dispenser, automated teller machine, automatic teller machine, automated teller, automatic teller, ATM",481:"cassette",482:"cassette player",483:"castle",484:"catamaran",485:"CD player",486:"cello, violoncello",487:"cellular telephone, cellular phone, cellphone, cell, mobile phone",488:"chain",489:"chainlink fence",490:"chain mail, ring mail, mail, chain armor, chain armour, ring armor, ring armour",491:"chain saw, chainsaw",492:"chest",493:"chiffonier, commode",494:"chime, bell, gong",495:"china cabinet, china closet",496:"Christmas stocking",497:"church, church building",498:"cinema, movie theater, movie theatre, movie house, picture palace",499:"cleaver, meat cleaver, chopper",500:"cliff dwelling",501:"cloak",502:"clog, geta, patten, sabot",503:"cocktail shaker",504:"coffee mug",505:"coffeepot",506:"coil, spiral, volute, whorl, helix",507:"combination lock",508:"computer keyboard, keypad",509:"confectionery, confectionary, candy store",510:"container ship, containership, container vessel",511:"convertible",512:"corkscrew, bottle screw",513:"cornet, horn, trumpet, trump",514:"cowboy boot",515:"cowboy hat, ten-gallon hat",516:"cradle",517:"crane",518:"crash helmet",519:"crate",520:"crib, cot",521:"Crock Pot",522:"croquet ball",523:"crutch",524:"cuirass",525:"dam, dike, dyke",526:"desk",527:"desktop computer",528:"dial telephone, dial phone",529:"diaper, nappy, napkin",530:"digital clock",531:"digital watch",532:"dining table, board",533:"dishrag, dishcloth",534:"dishwasher, dish washer, dishwashing machine",535:"disk brake, disc brake",536:"dock, dockage, docking facility",537:"dogsled, dog sled, dog sleigh",538:"dome",539:"doormat, welcome mat",540:"drilling platform, offshore rig",541:"drum, membranophone, tympan",542:"drumstick",543:"dumbbell",544:"Dutch oven",545:"electric fan, blower",546:"electric guitar",547:"electric locomotive",548:"entertainment center",549:"envelope",550:"espresso maker",551:"face powder",552:"feather boa, boa",553:"file, file cabinet, filing cabinet",554:"fireboat",555:"fire engine, fire truck",556:"fire screen, fireguard",557:"flagpole, flagstaff",558:"flute, transverse flute",559:"folding chair",560:"football helmet",561:"forklift",562:"fountain",563:"fountain pen",564:"four-poster",565:"freight car",566:"French horn, horn",567:"frying pan, frypan, skillet",568:"fur coat",569:"garbage truck, dustcart",570:"gasmask, respirator, gas helmet",571:"gas pump, gasoline pump, petrol pump, island dispenser",572:"goblet",573:"go-kart",574:"golf ball",575:"golfcart, golf cart",576:"gondola",577:"gong, tam-tam",578:"gown",579:"grand piano, grand",580:"greenhouse, nursery, glasshouse",581:"grille, radiator grille",582:"grocery store, grocery, food market, market",583:"guillotine",584:"hair slide",585:"hair spray",586:"half track",587:"hammer",588:"hamper",589:"hand blower, blow dryer, blow drier, hair dryer, hair drier",590:"hand-held computer, hand-held microcomputer",591:"handkerchief, hankie, hanky, hankey",592:"hard disc, hard disk, fixed disk",593:"harmonica, mouth organ, harp, mouth harp",594:"harp",595:"harvester, reaper",596:"hatchet",597:"holster",598:"home theater, home theatre",599:"honeycomb",600:"hook, claw",601:"hoopskirt, crinoline",602:"horizontal bar, high bar",603:"horse cart, horse-cart",604:"hourglass",605:"iPod",606:"iron, smoothing iron",607:"jack-o'-lantern",608:"jean, blue jean, denim",609:"jeep, landrover",610:"jersey, T-shirt, tee shirt",611:"jigsaw puzzle",612:"jinrikisha, ricksha, rickshaw",613:"joystick",614:"kimono",615:"knee pad",616:"knot",617:"lab coat, laboratory coat",618:"ladle",619:"lampshade, lamp shade",620:"laptop, laptop computer",621:"lawn mower, mower",622:"lens cap, lens cover",623:"letter opener, paper knife, paperknife",624:"library",625:"lifeboat",626:"lighter, light, igniter, ignitor",627:"limousine, limo",628:"liner, ocean liner",629:"lipstick, lip rouge",630:"Loafer",631:"lotion",632:"loudspeaker, speaker, speaker unit, loudspeaker system, speaker system",633:"loupe, jeweler's loupe",634:"lumbermill, sawmill",635:"magnetic compass",636:"mailbag, postbag",637:"mailbox, letter box",638:"maillot",639:"maillot, tank suit",640:"manhole cover",641:"maraca",642:"marimba, xylophone",643:"mask",644:"matchstick",645:"maypole",646:"maze, labyrinth",647:"measuring cup",648:"medicine chest, medicine cabinet",649:"megalith, megalithic structure",650:"microphone, mike",651:"microwave, microwave oven",652:"military uniform",653:"milk can",654:"minibus",655:"miniskirt, mini",656:"minivan",657:"missile",658:"mitten",659:"mixing bowl",660:"mobile home, manufactured home",661:"Model T",662:"modem",663:"monastery",664:"monitor",665:"moped",666:"mortar",667:"mortarboard",668:"mosque",669:"mosquito net",670:"motor scooter, scooter",671:"mountain bike, all-terrain bike, off-roader",672:"mountain tent",673:"mouse, computer mouse",674:"mousetrap",675:"moving van",676:"muzzle",677:"nail",678:"neck brace",679:"necklace",680:"nipple",681:"notebook, notebook computer",682:"obelisk",683:"oboe, hautboy, hautbois",684:"ocarina, sweet potato",685:"odometer, hodometer, mileometer, milometer",686:"oil filter",687:"organ, pipe organ",688:"oscilloscope, scope, cathode-ray oscilloscope, CRO",689:"overskirt",690:"oxcart",691:"oxygen mask",692:"packet",693:"paddle, boat paddle",694:"paddlewheel, paddle wheel",695:"padlock",696:"paintbrush",697:"pajama, pyjama, pj's, jammies",698:"palace",699:"panpipe, pandean pipe, syrinx",700:"paper towel",701:"parachute, chute",702:"parallel bars, bars",703:"park bench",704:"parking meter",705:"passenger car, coach, carriage",706:"patio, terrace",707:"pay-phone, pay-station",708:"pedestal, plinth, footstall",709:"pencil box, pencil case",710:"pencil sharpener",711:"perfume, essence",712:"Petri dish",713:"photocopier",714:"pick, plectrum, plectron",715:"pickelhaube",716:"picket fence, paling",717:"pickup, pickup truck",718:"pier",719:"piggy bank, penny bank",720:"pill bottle",721:"pillow",722:"ping-pong ball",723:"pinwheel",724:"pirate, pirate ship",725:"pitcher, ewer",726:"plane, carpenter's plane, woodworking plane",727:"planetarium",728:"plastic bag",729:"plate rack",730:"plow, plough",731:"plunger, plumber's helper",732:"Polaroid camera, Polaroid Land camera",733:"pole",734:"police van, police wagon, paddy wagon, patrol wagon, wagon, black Maria",735:"poncho",736:"pool table, billiard table, snooker table",737:"pop bottle, soda bottle",738:"pot, flowerpot",739:"potter's wheel",740:"power drill",741:"prayer rug, prayer mat",742:"printer",743:"prison, prison house",744:"projectile, missile",745:"projector",746:"puck, hockey puck",747:"punching bag, punch bag, punching ball, punchball",748:"purse",749:"quill, quill pen",750:"quilt, comforter, comfort, puff",751:"racer, race car, racing car",752:"racket, racquet",753:"radiator",754:"radio, wireless",755:"radio telescope, radio reflector",756:"rain barrel",757:"recreational vehicle, RV, R.V.",758:"reel",759:"reflex camera",760:"refrigerator, icebox",761:"remote control, remote",762:"restaurant, eating house, eating place, eatery",763:"revolver, six-gun, six-shooter",764:"rifle",765:"rocking chair, rocker",766:"rotisserie",767:"rubber eraser, rubber, pencil eraser",768:"rugby ball",769:"rule, ruler",770:"running shoe",771:"safe",772:"safety pin",773:"saltshaker, salt shaker",774:"sandal",775:"sarong",776:"sax, saxophone",777:"scabbard",778:"scale, weighing machine",779:"school bus",780:"schooner",781:"scoreboard",782:"screen, CRT screen",783:"screw",784:"screwdriver",785:"seat belt, seatbelt",786:"sewing machine",787:"shield, buckler",788:"shoe shop, shoe-shop, shoe store",789:"shoji",790:"shopping basket",791:"shopping cart",792:"shovel",793:"shower cap",794:"shower curtain",795:"ski",796:"ski mask",797:"sleeping bag",798:"slide rule, slipstick",799:"sliding door",800:"slot, one-armed bandit",801:"snorkel",802:"snowmobile",803:"snowplow, snowplough",804:"soap dispenser",805:"soccer ball",806:"sock",807:"solar dish, solar collector, solar furnace",808:"sombrero",809:"soup bowl",810:"space bar",811:"space heater",812:"space shuttle",813:"spatula",814:"speedboat",815:"spider web, spider's web",816:"spindle",817:"sports car, sport car",818:"spotlight, spot",819:"stage",820:"steam locomotive",821:"steel arch bridge",822:"steel drum",823:"stethoscope",824:"stole",825:"stone wall",826:"stopwatch, stop watch",827:"stove",828:"strainer",829:"streetcar, tram, tramcar, trolley, trolley car",830:"stretcher",831:"studio couch, day bed",832:"stupa, tope",833:"submarine, pigboat, sub, U-boat",834:"suit, suit of clothes",835:"sundial",836:"sunglass",837:"sunglasses, dark glasses, shades",838:"sunscreen, sunblock, sun blocker",839:"suspension bridge",840:"swab, swob, mop",841:"sweatshirt",842:"swimming trunks, bathing trunks",843:"swing",844:"switch, electric switch, electrical switch",845:"syringe",846:"table lamp",847:"tank, army tank, armored combat vehicle, armoured combat vehicle",848:"tape player",849:"teapot",850:"teddy, teddy bear",851:"television, television system",852:"tennis ball",853:"thatch, thatched roof",854:"theater curtain, theatre curtain",855:"thimble",856:"thresher, thrasher, threshing machine",857:"throne",858:"tile roof",859:"toaster",860:"tobacco shop, tobacconist shop, tobacconist",861:"toilet seat",862:"torch",863:"totem pole",864:"tow truck, tow car, wrecker",865:"toyshop",866:"tractor",867:"trailer truck, tractor trailer, trucking rig, rig, articulated lorry, semi",868:"tray",869:"trench coat",870:"tricycle, trike, velocipede",871:"trimaran",872:"tripod",873:"triumphal arch",874:"trolleybus, trolley coach, trackless trolley",875:"trombone",876:"tub, vat",877:"turnstile",878:"typewriter keyboard",879:"umbrella",880:"unicycle, monocycle",881:"upright, upright piano",882:"vacuum, vacuum cleaner",883:"vase",884:"vault",885:"velvet",886:"vending machine",887:"vestment",888:"viaduct",889:"violin, fiddle",890:"volleyball",891:"waffle iron",892:"wall clock",893:"wallet, billfold, notecase, pocketbook",894:"wardrobe, closet, press",895:"warplane, military plane",896:"washbasin, handbasin, washbowl, lavabo, wash-hand basin",897:"washer, automatic washer, washing machine",898:"water bottle",899:"water jug",900:"water tower",901:"whiskey jug",902:"whistle",903:"wig",904:"window screen",905:"window shade",906:"Windsor tie",907:"wine bottle",908:"wing",909:"wok",910:"wooden spoon",911:"wool, woolen, woollen",912:"worm fence, snake fence, snake-rail fence, Virginia fence",913:"wreck",914:"yawl",915:"yurt",916:"web site, website, internet site, site",917:"comic book",918:"crossword puzzle, crossword",919:"street sign",920:"traffic light, traffic signal, stoplight",921:"book jacket, dust cover, dust jacket, dust wrapper",922:"menu",923:"plate",924:"guacamole",925:"consomme",926:"hot pot, hotpot",927:"trifle",928:"ice cream, icecream",929:"ice lolly, lolly, lollipop, popsicle",930:"French loaf",931:"bagel, beigel",932:"pretzel",933:"cheeseburger",934:"hotdog, hot dog, red hot",935:"mashed potato",936:"head cabbage",937:"broccoli",938:"cauliflower",939:"zucchini, courgette",940:"spaghetti squash",941:"acorn squash",942:"butternut squash",943:"cucumber, cuke",944:"artichoke, globe artichoke",945:"bell pepper",946:"cardoon",947:"mushroom",948:"Granny Smith",949:"strawberry",950:"orange",951:"lemon",952:"fig",953:"pineapple, ananas",954:"banana",955:"jackfruit, jak, jack",956:"custard apple",957:"pomegranate",958:"hay",959:"carbonara",960:"chocolate sauce, chocolate syrup",961:"dough",962:"meat loaf, meatloaf",963:"pizza, pizza pie",964:"potpie",965:"burrito",966:"red wine",967:"espresso",968:"cup",969:"eggnog",970:"alp",971:"bubble",972:"cliff, drop, drop-off",973:"coral reef",974:"geyser",975:"lakeside, lakeshore",976:"promontory, headland, head, foreland",977:"sandbar, sand bar",978:"seashore, coast, seacoast, sea-coast",979:"valley, vale",980:"volcano",981:"ballplayer, baseball player",982:"groom, bridegroom",983:"scuba diver",984:"rapeseed",985:"daisy",986:"yellow lady's slipper, yellow lady-slipper, Cypripedium calceolus, Cypripedium parviflorum",987:"corn",988:"acorn",989:"hip, rose hip, rosehip",990:"buckeye, horse chestnut, conker",991:"coral fungus",992:"agaric",993:"gyromitra",994:"stinkhorn, carrion fungus",995:"earthstar",996:"hen-of-the-woods, hen of the woods, Polyporus frondosus, Grifola frondosa",997:"bolete",998:"ear, spike, capitulum",999:"toilet tissue, toilet paper, bathroom tissue"},tI="2.1.1",Cn=224,nI={"1.00":"module_apply_default/MobilenetV1/Logits/global_pool","2.00":"module_apply_default/MobilenetV2/Logits/AvgPool"},Pr={"1.00":{.25:{url:"https://tfhub.dev/google/imagenet/mobilenet_v1_025_224/classification/1",inputRange:[0,1]},"0.50":{url:"https://tfhub.dev/google/imagenet/mobilenet_v1_050_224/classification/1",inputRange:[0,1]},.75:{url:"https://tfhub.dev/google/imagenet/mobilenet_v1_075_224/classification/1",inputRange:[0,1]},"1.00":{url:"https://tfhub.dev/google/imagenet/mobilenet_v1_100_224/classification/1",inputRange:[0,1]}},"2.00":{"0.50":{url:"https://tfhub.dev/google/imagenet/mobilenet_v2_050_224/classification/2",inputRange:[0,1]},.75:{url:"https://tfhub.dev/google/imagenet/mobilenet_v2_075_224/classification/2",inputRange:[0,1]},"1.00":{url:"https://tfhub.dev/google/imagenet/mobilenet_v2_100_224/classification/2",inputRange:[0,1]}}};function Xu(n){return n===void 0&&(n={version:1,alpha:1}),Pa(this,void 0,void 0,function(){var e,t,s,r,a,o,i;return Ma(this,function(u){switch(u.label){case 0:if(SA==null)throw new Error("Cannot find TensorFlow.js. If you are using a <script> tag, please also include @tensorflow/tfjs on the page before using this model.");if(e=n.version.toFixed(2),t=n.alpha?n.alpha.toFixed(2):"",s=-1,r=1,n.modelUrl==null){if(!(e in Pr))throw new Error("Invalid version of MobileNet. Valid versions are: "+Object.keys(Pr));if(!(t in Pr[e]))throw new Error("MobileNet constructed with invalid alpha "+n.alpha+". Valid multipliers for this version are: "+Object.keys(Pr[e])+".");o=Pr[e][t].inputRange,s=o[0],r=o[1]}return n.inputRange!=null&&(i=n.inputRange,s=i[0],r=i[1]),[4,(a=new rI(e,t,n.modelUrl,s,r)).load()];case 1:return u.sent(),[2,a]}})})}var rI=function(){function n(e,t,s,r,a){r===void 0&&(r=-1),a===void 0&&(a=1),this.version=e,this.alpha=t,this.modelUrl=s,this.inputMin=r,this.inputMax=a,this.normalizationConstant=(a-r)/255}return n.prototype.load=function(){return Pa(this,void 0,void 0,function(){var e,t,s,r,a=this;return Ma(this,function(o){switch(o.label){case 0:return this.modelUrl?(e=this,[4,Xl(this.modelUrl)]):[3,2];case 1:return e.model=o.sent(),[3,4];case 2:return t=Pr[this.version][this.alpha].url,s=this,[4,Xl(t,{fromTFHub:!0})];case 3:s.model=o.sent(),o.label=4;case 4:return[4,(r=Se(function(){return a.model.predict(Xn([1,Cn,Cn,3]))})).data()];case 5:return o.sent(),r.dispose(),[2]}})})},n.prototype.infer=function(e,t){var s=this;return t===void 0&&(t=!1),Se(function(){e instanceof Ve||(e=I0(e));var r=pe(ie(je(e,"float32"),s.normalizationConstant),s.inputMin),a=r;(e.shape[0]!==Cn||e.shape[1]!==Cn)&&(a=Pu.resizeBilinear(r,[Cn,Cn],!0));var o,i=ne(a,[-1,Cn,Cn,3]);if(t){var u=nI[s.version],l=s.model.execute(i,u);o=Qs(l,[1,2])}else{var f=s.model.predict(i);o=Ie(f,[0,1],[-1,1e3])}return o})},n.prototype.classify=function(e,t){return t===void 0&&(t=3),Pa(this,void 0,void 0,function(){var s,r;return Ma(this,function(a){switch(a.label){case 0:return[4,sI(s=this.infer(e),t)];case 1:return r=a.sent(),s.dispose(),[2,r]}})})},n}();function sI(n,e){return Pa(this,void 0,void 0,function(){var t,s,r,a,o,i,u;return Ma(this,function(l){switch(l.label){case 0:return[4,(t=Au(n)).data()];case 1:for(s=l.sent(),t.dispose(),r=[],u=0;u<s.length;u++)r.push({value:s[u],index:u});for(r.sort(function(f,g){return g.value-f.value}),a=new Float32Array(e),o=new Int32Array(e),u=0;u<e;u++)a[u]=r[u].value,o[u]=r[u].index;for(i=[],u=0;u<o.length;u++)i.push({className:eI[o[u]],probability:a[u]});return[2,i]}})})}const aI=Object.freeze(Object.defineProperty({__proto__:null,load:Xu,version:tI},Symbol.toStringTag,{value:"Module"})),Xe=pt.module("nutritionFoodRecognition"),oI=.3,iI=5,uI=800,mi=new xi(50),gi={apple:"Pomme",banana:"Banane",orange:"Orange",strawberry:"Fraise",grapes:"Raisins",watermelon:"Pastèque",pineapple:"Ananas",mango:"Mangue",pear:"Poire",peach:"Pêche",broccoli:"Brocoli",carrot:"Carotte",cucumber:"Concombre",lettuce:"Laitue",potato:"Pomme de terre",tomato:"Tomate",onion:"Oignon",mushroom:"Champignon",pepper:"Poivron",corn:"Maïs",cheese:"Fromage",yogurt:"Yaourt",milk:"Lait",butter:"Beurre","ice cream":"Glace",steak:"Steak",hamburger:"Hamburger","hot dog":"Hot-dog",pizza:"Pizza",sandwich:"Sandwich",chicken:"Poulet",fish:"Poisson",salmon:"Saumon",tuna:"Thon",shrimp:"Crevette",bread:"Pain",bagel:"Bagel",croissant:"Croissant",pasta:"Pâtes",rice:"Riz",noodles:"Nouilles",spaghetti:"Spaghetti",donut:"Donut",cookie:"Cookie",cake:"Gâteau",chocolate:"Chocolat",candy:"Bonbon","french fries":"Frites",popcorn:"Popcorn",coffee:"Café",wine:"Vin",beer:"Bière",cocktail:"Cocktail",soda:"Soda",juice:"Jus",salad:"Salade",soup:"Soupe",egg:"Œuf",omelette:"Omelette",sushi:"Sushi",taco:"Taco",burrito:"Burrito",pancake:"Crêpe",waffle:"Gaufre"};let On=null,Mr=null;const q0=()=>typeof window<"u"&&typeof aI<"u"&&typeof Xu=="function",yi=async()=>q0()?On||Mr||(Mr=(async()=>{try{Xe.debug("[loadFoodModel] Chargement modèle MobileNet..."),await nv(),On=await Xu({version:2,alpha:.5,quantizationBytes:1});const n=rv();if(Xe.info("[loadFoodModel] Modèle MobileNet chargé avec succès",{backend:n}),n==="webgl")try{const e=sv([224,224,3]);await On.classify(e,1),e.dispose(),Xe.debug("[loadFoodModel] Warm-up WebGL terminé (shaders compilés)")}catch(e){Xe.debug("[loadFoodModel] Warm-up WebGL échoué (non critique, premier appel sera lent):",e)}else Xe.debug("[loadFoodModel] Warm-up non nécessaire (backend CPU, pas de shaders)");return On}catch(n){throw Xe.error("[loadFoodModel] Erreur chargement modèle:",n),On=null,Mr=null,n}})(),Mr):(Xe.warn("[loadFoodModel] TensorFlow.js non supporté"),null),cI=()=>{On&&(On=null,Mr=null,Xe.debug("[unloadFoodModel] Modèle déchargé"))},lI=async n=>new Promise((e,t)=>{const s=new Image;if(s.crossOrigin="anonymous",s.onload=()=>e(s),s.onerror=r=>{Xe.error("[loadImageFile] Erreur chargement image:",r),t(new Error("Erreur chargement image"))},n instanceof File){const r=new FileReader;r.onload=a=>{s.src=a.target.result},r.onerror=t,r.readAsDataURL(n)}else s.src=n}),hI=async(n,e=uI)=>new Promise(t=>{const s=document.createElement("canvas"),r=Math.min(e/n.width,e/n.height,1);s.width=n.width*r,s.height=n.height*r,s.getContext("2d").drawImage(n,0,0,s.width,s.height);const o=new Image;o.onload=()=>t(o),o.src=s.toDataURL("image/jpeg",.8)}),dI=async n=>{const e=document.createElement("canvas");e.width=32,e.height=32;const t=e.getContext("2d");t.drawImage(n,0,0,32,32);const r=t.getImageData(0,0,32,32).data;let a=0;for(let o=0;o<r.length;o+=4)a+=r[o]+r[o+1]+r[o+2];return`${e.width}x${e.height}_${a}`},fI=n=>{if(!n||typeof n!="string")return n||"Aliment inconnu";const e=n.toLowerCase().trim();return gi[e]?gi[e]:n.charAt(0).toUpperCase()+n.slice(1)},pI=n=>{if(!n)return!1;const e=n.toLowerCase();return gi[e]?!0:["food","meal","dish","snack","dessert","fruit","vegetable","meat","fish","cheese","bread","pasta","rice","soup","salad"].some(s=>e.includes(s))},G0=async(n,e={})=>{const{minConfidence:t=oI,topK:s=iI,useCache:r=!0,compress:a=!0}=e;try{const o=await yi();if(!o)throw new Error("Modèle MobileNet non disponible");let i=await lI(n);a&&(i=await hI(i));let u=null;if(r){u=await dI(i);const g=mi.get(u);if(g)return Xe.debug("[analyzeFoodImage] Résultat depuis cache"),g}Xe.debug("[analyzeFoodImage] Analyse image en cours...");const f=(await o.classify(i,s)).filter(g=>g.probability>=t&&pI(g.className)).map(g=>({className:g.className,name:fI(g.className),confidence:g.probability,originalClassName:g.className}));return Xe.debug("[analyzeFoodImage] Aliments détectés",{count:f.length}),r&&f.length>0&&u&&mi.set(u,f),f}catch(o){throw Xe.error("[analyzeFoodImage] Erreur analyse image:",o),o}},mI=async n=>{if(!Array.isArray(n)||n.length===0)return[];Xe.debug("[enrichFoodsWithNutrition] Enrichissement",{count:n.length});const e=await Ni(),t=[];let s=0;for(const r of n)try{let a=e.find(i=>{var u,l;return((u=i.name)==null?void 0:u.toLowerCase().includes(r.name.toLowerCase()))||((l=i.name)==null?void 0:l.toLowerCase().includes(r.className.toLowerCase()))});if(!a){Xe.debug("[enrichFoodsWithNutrition] Recherche OpenFoodFacts",{name:r.name});const i=await Ti(r.name,{searchInFavorites:async()=>[]});i&&Array.isArray(i)&&i.length>0&&(a=i[0])}const o=a?a.nutritionPer100||a.nutrition||{}:{};t.push({id:`detected_${Date.now()}_${s++}_${Math.random().toString(36).substr(2,9)}`,name:r.name,className:r.className,confidence:r.confidence,caloriesPer100:o.calories||0,proteinPer100:o.protein||0,carbsPer100:o.carbs||o.carbohydrates||0,fatPer100:o.fat||0,quantity:100,unit:"g",source:a&&a.source||"detection",sourceId:a?a.sourceId||a.id:null,imageUrl:a&&a.imageUrl||null,estimatedPortion:100,estimatedCalories:o.calories||0}),a||Xe.debug("[enrichFoodsWithNutrition] Aliment non trouvé dans DB",{name:r.name})}catch(a){Xe.error("[enrichFoodsWithNutrition] Erreur enrichissement aliment",{food:r,error:a})}return Xe.debug("[enrichFoodsWithNutrition] Enrichissement terminé",{count:t.length,withNutrition:t.filter(r=>r.caloriesPer100>0).length}),t},gI=async(n,e={})=>{try{const t=await G0(n,e);return t.length===0?[]:await mI(t)}catch(t){throw Xe.error("[analyzeFoodImageComplete] Erreur analyse complète:",t),t}},yI=()=>{mi.clear(),Xe.debug("[clearPredictionCache] Cache nettoyé")},pn=pt.module("useNutritionFoodRecognition"),bI=(n={})=>{const{onFoodsDetected:e=null,autoEnrich:t=!0,minConfidence:s=.3,useCache:r=!0}=n,{showSuccess:a,showError:o}=ns(),[i,u]=W.useState(!1),[l,f]=W.useState(!1),[g,b]=W.useState([]),[N,E]=W.useState([]),[I,T]=W.useState(null),[F,M]=W.useState(!1),[D,C]=W.useState(!1),U=W.useRef(!1),G=W.useRef(null);W.useEffect(()=>{const Y=q0();M(Y),Y||(pn.warn("[useNutritionFoodRecognition] TensorFlow.js non supporté"),T("Reconnaissance photo non supportée par votre navigateur"))},[]);const ee=W.useCallback(async()=>{if(!(!F||D||G.current))try{f(!0),G.current=yi(),await G.current,C(!0),pn.debug("[useNutritionFoodRecognition] Modèle préchargé")}catch(Y){pn.error("[useNutritionFoodRecognition] Erreur préchargement modèle:",Y),T("Erreur chargement modèle de reconnaissance")}finally{f(!1),G.current=null}},[F,D]);W.useEffect(()=>()=>{U.current&&(U.current=!1)},[]);const re=W.useCallback(async Y=>{if(!F){const q="Reconnaissance photo non supportée";T(q),o(q);return}if(U.current){pn.warn("[useNutritionFoodRecognition] Analyse déjà en cours");return}if(!Y){const q="Image non fournie";T(q),o(q);return}try{U.current=!0,u(!0),T(null),b([]),E([]),pn.debug("[useNutritionFoodRecognition] Analyse photo démarrée"),!D&&!G.current?(f(!0),G.current=yi(),await G.current,C(!0),f(!1),G.current=null):G.current&&(await G.current,C(!0),f(!1),G.current=null);const q=t?await gI(Y,{minConfidence:s,useCache:r}):await G0(Y,{minConfidence:s,topK:5,useCache:r});if(!U.current)return;if(pn.debug("[useNutritionFoodRecognition] Analyse terminée",{count:q.length}),q.length===0){T("Aucun aliment détecté dans l'image"),o("Aucun aliment détecté. Essayez avec une photo plus claire.");return}b(q),E(q),e&&e({foods:q}),a(`${q.length} aliment${q.length>1?"s":""} détecté${q.length>1?"s":""}`)}catch(q){pn.error("[useNutritionFoodRecognition] Erreur analyse photo:",q);const H=q.message||"Erreur lors de l'analyse de l'image";T(H),o(H),b([]),E([])}finally{u(!1),f(!1),U.current=!1}},[F,D,s,r,t,e,a,o]),Z=W.useCallback(()=>{b([]),E([]),T(null),u(!1),U.current=!1},[]),se=W.useCallback(()=>{yI(),pn.debug("[useNutritionFoodRecognition] Cache nettoyé")},[]),V=W.useCallback(()=>{cI(),C(!1),G.current=null,pn.debug("[useNutritionFoodRecognition] Modèle déchargé")},[]);return{isAnalyzing:i,isLoadingModel:l,detectedFoods:g,enrichedFoods:N,error:I,isSupported:F,modelLoaded:D,analyzePhoto:re,reset:Z,clearCache:se,preloadModel:ee,unloadModel:V}},jr=pt.module("FoodPhotoScanner"),Yl=({onFoodsSelected:n,autoEnrich:e=!0,minConfidence:t=.3,variant:s="button"})=>{const{showSuccess:r,showError:a,showWarning:o}=ns(),i=W.useRef(null),u=W.useRef(null),l=W.useRef(null),{isAnalyzing:f,isLoadingModel:g,detectedFoods:b,enrichedFoods:N,error:E,isSupported:I,modelLoaded:T,analyzePhoto:F,reset:M,preloadModel:D}=bI({autoEnrich:e,minConfidence:t,onFoodsDetected:null}),[C,U]=W.useState(!1),[G,ee]=W.useState(!1),[re,Z]=W.useState(null),[se,V]=W.useState(null),[Y,q]=W.useState([]),[H,ae]=W.useState(null);W.useEffect(()=>{N.length>0&&(q(N),ee(!0),U(!1),jr.debug("[FoodPhotoScanner] Aliments détectés, ouverture modal",{count:N.length}))},[N]),W.useEffect(()=>{E&&E!=="Aucun aliment détecté dans l'image"&&jr.warn("[FoodPhotoScanner] Erreur:",E)},[E]),W.useEffect(()=>()=>{l.current&&l.current.startsWith("blob:")&&(URL.revokeObjectURL(l.current),l.current=null)},[]);const te=W.useCallback(()=>{if(!I){a("Reconnaissance photo non supportée","Votre navigateur ne supporte pas TensorFlow.js");return}i.current&&i.current.click()},[I,a]),ce=W.useCallback(async de=>{var be;const ke=(be=de.target.files)==null?void 0:be[0];if(ke){if(!ke.type.startsWith("image/")){a("Format non supporté","Veuillez sélectionner une image (JPEG, PNG)");return}if(ke.size>10*1024*1024){a("Fichier trop volumineux","Veuillez sélectionner une image de moins de 10MB");return}try{l.current&&l.current.startsWith("blob:")&&URL.revokeObjectURL(l.current);const Qe=URL.createObjectURL(ke);l.current=Qe,V(Qe),Z(ke),U(!0),q([]),ee(!1),jr.debug("[FoodPhotoScanner] Analyse photo démarrée"),await F(ke)}catch(Qe){jr.error("[FoodPhotoScanner] Erreur traitement fichier:",Qe),a("Erreur lors du traitement de l'image",Qe.message)}finally{i.current&&(i.current.value="")}}},[F,a]),ge=W.useCallback(async()=>{if(re){M(),q([]),ee(!1);try{await F(re)}catch(de){jr.error("[FoodPhotoScanner] Erreur réanalyse:",de),a("Erreur lors de la réanalyse",de.message)}}},[re,F,M,a]),he=W.useCallback(()=>{U(!1),M(),q([]),setTimeout(()=>{l.current&&l.current.startsWith("blob:")&&(URL.revokeObjectURL(l.current),l.current=null),V(null),Z(null)},300)},[M]),$e=W.useCallback(de=>{ae(de)},[]),Oe=W.useCallback(de=>{q(ke=>ke.map(be=>be.id===de.id?de:be)),ae(null)},[]),qe=W.useCallback(de=>{q(ke=>ke.filter(be=>be.id!==de))},[]),He=W.useCallback((de,ke,be)=>{q(Qe=>Qe.map(is=>{if(is.id===de){const Ar={...is,[ke]:be};return ke==="quantity"&&Ar.caloriesPer100&&(Ar.caloriesPer100=Ar.caloriesPer100*be/100),Ar}return is}))},[]),Pe=W.useCallback(()=>{if(Y.length===0){o("Aucun aliment à ajouter","Veuillez sélectionner ou ajouter des aliments");return}const de=Y.filter(ke=>ke.name&&ke.name.trim().length>0);if(de.length===0){o("Aliments invalides","Veuillez renseigner le nom de tous les aliments");return}jr.debug("[FoodPhotoScanner] Confirmation aliments",{count:de.length}),n&&n(de),M(),ee(!1),q([]),ae(null),he(),r("Aliments ajoutés",`${de.length} aliment(s) ajouté(s) avec succès`)},[Y,n,M,r,o,he]),bt=W.useCallback(()=>{M(),ee(!1),q([]),ae(null),he()},[M,he]);if(!I&&s!=="full")return null;const It=()=>s==="icon"?x.jsx("button",{onClick:te,disabled:f||g,className:"flex items-center justify-center p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed",title:"Scanner une photo d'aliments",children:f||g?x.jsx(vn,{size:18,className:"animate-spin"}):x.jsx(zn,{size:18})}):s==="button"?x.jsx(ze,{type:"button",variant:"default",size:"sm",onClick:te,disabled:f||g,className:"bg-blue-600 hover:bg-blue-700 text-white",children:f||g?x.jsxs(x.Fragment,{children:[x.jsx(vn,{size:16,className:"mr-2 animate-spin"}),"Analyse..."]}):x.jsxs(x.Fragment,{children:[x.jsx(zn,{size:16,className:"mr-2"}),"Scanner photo"]})}):x.jsxs("div",{className:"w-full",children:[x.jsx(ze,{type:"button",variant:"default",size:"md",onClick:te,disabled:f||g,className:"w-full bg-blue-600 hover:bg-blue-700 text-white",children:f||g?x.jsxs(x.Fragment,{children:[x.jsx(vn,{size:18,className:"mr-2 animate-spin"}),"Analyse en cours..."]}):x.jsxs(x.Fragment,{children:[x.jsx(zn,{size:18,className:"mr-2"}),"Scanner une photo d'aliments"]})}),x.jsx("p",{className:"text-xs text-slate-400 mt-2 text-center",children:"Prenez une photo de votre assiette pour détecter automatiquement les aliments"})]});return x.jsxs(x.Fragment,{children:[x.jsx("input",{ref:i,type:"file",accept:"image/*",capture:"environment",onChange:ce,className:"hidden"}),It(),x.jsx(Gr,{isOpen:C,onClose:he,title:"Scanner Photo Aliments",size:"lg",children:x.jsxs("div",{className:"space-y-4",children:[se&&x.jsxs("div",{className:"relative w-full h-64 rounded-lg overflow-hidden bg-slate-800",children:[x.jsx("img",{ref:u,src:se,alt:"Preview",className:"w-full h-full object-contain"}),f&&x.jsx("div",{className:"absolute inset-0 bg-black/60 flex items-center justify-center",children:x.jsxs("div",{className:"text-center",children:[x.jsx(vn,{className:"w-12 h-12 mx-auto mb-2 animate-spin text-blue-400"}),x.jsx("p",{className:"text-white font-medium",children:g?"Chargement modèle...":"Analyse en cours..."}),x.jsx("p",{className:"text-sm text-slate-300 mt-1",children:"Détection des aliments dans l'image"})]})})]}),x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsxs(ze,{type:"button",variant:"outline",size:"sm",onClick:te,disabled:f||g,className:"border-slate-600 text-slate-300 hover:bg-slate-700",children:[x.jsx(fv,{size:16,className:"mr-2"}),"Changer photo"]}),re&&!f&&x.jsxs(ze,{type:"button",variant:"outline",size:"sm",onClick:ge,className:"border-slate-600 text-slate-300 hover:bg-slate-700",children:[x.jsx(_a,{size:16,className:"mr-2"}),"Réanalyser"]})]}),E&&E.includes("Aucun aliment")&&x.jsxs("div",{className:"p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 text-sm",children:[x.jsx(Ss,{size:16,className:"inline mr-2"}),E]})]})}),x.jsx(Gr,{isOpen:G,onClose:bt,title:"Aliments Détectés",size:"lg",children:x.jsxs("div",{className:"space-y-4",children:[x.jsxs("p",{className:"text-slate-300 text-sm",children:[Y.length," aliment",Y.length>1?"s":""," détecté",Y.length>1?"s":""," dans l'image. Vérifiez et ajustez les quantités si nécessaire."]}),x.jsx("div",{className:"space-y-3 max-h-96 overflow-y-auto",children:Y.map(de=>x.jsx("div",{className:"p-3 rounded-lg bg-slate-800 border border-slate-700",children:(H==null?void 0:H.id)===de.id?x.jsxs("div",{className:"space-y-2",children:[x.jsx(kt,{value:de.name||"",onChange:ke=>He(de.id,"name",ke.target.value),placeholder:"Nom de l'aliment",className:"bg-slate-900 border-slate-600 text-slate-100"}),x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx(kt,{type:"number",value:de.quantity||100,onChange:ke=>He(de.id,"quantity",parseFloat(ke.target.value)||0),placeholder:"Quantité",className:"bg-slate-900 border-slate-600 text-slate-100"}),x.jsxs("select",{value:de.unit||"g",onChange:ke=>He(de.id,"unit",ke.target.value),className:"px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-slate-100 text-sm",children:[x.jsx("option",{value:"g",children:"g"}),x.jsx("option",{value:"ml",children:"ml"}),x.jsx("option",{value:"unité",children:"unité"})]})]}),x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsxs(ze,{type:"button",variant:"default",size:"sm",onClick:()=>Oe(de),className:"bg-green-600 hover:bg-green-700 text-white",children:[x.jsx(ks,{size:14,className:"mr-1"}),"Valider"]}),x.jsxs(ze,{type:"button",variant:"outline",size:"sm",onClick:()=>ae(null),className:"border-slate-600 text-slate-300 hover:bg-slate-700",children:[x.jsx(yr,{size:14,className:"mr-1"}),"Annuler"]})]})]}):x.jsxs("div",{className:"flex items-start justify-between",children:[x.jsxs("div",{className:"flex-1",children:[x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx("h4",{className:"font-medium text-slate-100",children:de.name}),de.confidence&&x.jsxs("span",{className:"text-xs text-slate-400",children:["(",Math.round(de.confidence*100),"% confiance)"]})]}),x.jsxs("div",{className:"mt-1 text-sm text-slate-400",children:[de.quantity," ",de.unit,de.caloriesPer100>0&&x.jsxs("span",{className:"ml-2",children:["• ",Math.round(de.caloriesPer100*de.quantity/100)," kcal"]})]}),de.caloriesPer100>0&&x.jsxs("div",{className:"mt-1 text-xs text-slate-500",children:[de.caloriesPer100," kcal/100g • ",de.proteinPer100,"g protéines • ",de.carbsPer100,"g glucides • ",de.fatPer100,"g lipides"]}),de.caloriesPer100===0&&x.jsx("div",{className:"mt-1 text-xs text-yellow-400",children:"Données nutritionnelles non disponibles"})]}),x.jsxs("div",{className:"flex items-center gap-1",children:[x.jsx("button",{onClick:()=>$e(de),className:"p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200",title:"Modifier",children:x.jsx(Va,{size:14})}),x.jsx("button",{onClick:()=>qe(de.id),className:"p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400",title:"Supprimer",children:x.jsx(Ba,{size:14})})]})]})},de.id))}),x.jsxs("div",{className:"flex items-center justify-end gap-2 pt-4 border-t border-slate-700",children:[x.jsxs(ze,{type:"button",variant:"outline",size:"sm",onClick:bt,className:"border-slate-600 text-slate-300 hover:bg-slate-700",children:[x.jsx(yr,{size:16,className:"mr-2"}),"Annuler"]}),x.jsxs(ze,{type:"button",variant:"default",size:"sm",onClick:Pe,className:"bg-green-600 hover:bg-green-700 text-white",disabled:Y.length===0,children:[x.jsx(ks,{size:16,className:"mr-2"}),"Ajouter ",Y.length>0&&`(${Y.length})`]})]})]})})]})},Oo=pt.component("MealEntryForm"),vI=(n,e)=>{var t,s;return n===e?!0:!n||!e?!1:n.id===e.id&&n.type===e.type&&n.timestamp===e.timestamp&&n.lastModified===e.lastModified&&(((t=n.foods)==null?void 0:t.length)||0)===(((s=e.foods)==null?void 0:s.length)||0)},wI=W.memo(({isOpen:n,onClose:e,meal:t,dateStr:s,onSave:r,nutritionData:a})=>{const{showError:o}=ns(),[i,u]=W.useState("breakfast"),[l,f]=W.useState([]),[g,b]=W.useState(""),[N,E]=W.useState(""),[I,T]=W.useState(!1),[F,M]=W.useState(!1),D=_i(),C=[{value:"breakfast",label:"Petit-déjeuner",icon:"🌅"},{value:"lunch",label:"Déjeuner",icon:"🍽️"},{value:"dinner",label:"Dîner",icon:"🌙"},{value:"snack",label:"Collation",icon:"🍎"}];W.useEffect(()=>{t?(u(t.type||"breakfast"),f(t.foods||[]),b(t.notes||""),E(t.timestamp||new Date().toISOString())):(u("breakfast"),f([]),b(""),E(new Date().toISOString()))},[t,n]);const U=W.useCallback(()=>{f(H=>[...H,{id:`food_${Date.now()}_${Math.random()}`,name:"",quantity:100,unit:"g",caloriesPer100:0,proteinPer100:0,carbsPer100:0,fatPer100:0}])},[]),G=W.useCallback(H=>{f(ae=>[...ae,H]),M(!1)},[]),ee=W.useCallback(H=>{!Array.isArray(H)||H.length===0||(f(ae=>[...ae,...H]),Oo.debug("[MealEntryForm] Aliments ajoutés depuis voix",{count:H.length}))},[]),re=W.useCallback(H=>{!Array.isArray(H)||H.length===0||(f(ae=>[...ae,...H]),Oo.debug("[MealEntryForm] Aliments ajoutés depuis photo",{count:H.length}))},[]),Z=W.useCallback(H=>{f(ae=>ae.filter(te=>te.id!==H))},[]),se=W.useCallback((H,ae,te)=>{f(ce=>ce.map(ge=>ge.id===H?{...ge,[ae]:te}:ge))},[]),V=W.useCallback(H=>{const ae=H.quantity/100;return{calories:(H.caloriesPer100||0)*ae,protein:(H.proteinPer100||0)*ae,carbs:(H.carbsPer100||0)*ae,fat:(H.fatPer100||0)*ae}},[]),Y=W.useMemo(()=>l.reduce((H,ae)=>{const te=V(ae);return{calories:H.calories+te.calories,protein:H.protein+te.protein,carbs:H.carbs+te.carbs,fat:H.fat+te.fat}},{calories:0,protein:0,carbs:0,fat:0}),[l,V]),q=W.useCallback(async()=>{if(l.length===0){o("Repas vide","Veuillez ajouter au moins un aliment");return}if(l.filter(ae=>!ae.name||ae.name.trim()==="").length>0){o("Aliments invalides","Veuillez renseigner le nom de tous les aliments");return}T(!0);try{const ae={id:(t==null?void 0:t.id)||a.generateMealId(),dailyMealId:s,date:s,type:i,timestamp:N||new Date().toISOString(),foods:l.map(te=>({...te,calories:V(te).calories,protein:V(te).protein,carbs:V(te).carbs,fat:V(te).fat})),totalCalories:Math.round(Y.calories),totalProtein:Math.round(Y.protein*10)/10,totalCarbs:Math.round(Y.carbs*10)/10,totalFat:Math.round(Y.fat*10)/10,notes:g.trim()||null};await r(ae)}catch(ae){Oo.error("Erreur sauvegarde",ae),o("Erreur sauvegarde","Erreur lors de la sauvegarde du repas")}finally{T(!1)}},[l,t,s,i,N,g,Y,a,r,o]);return x.jsxs(Gr,{isOpen:n,onClose:e,title:D(t?"nutrition.tooltips.mealEntry.editMeal":"nutrition.tooltips.mealEntry.addMeal"),size:"lg",children:[x.jsxs("div",{className:"p-6 space-y-6",children:[x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-300 font-medium mb-2",children:"Type de repas"}),x.jsx("div",{className:"grid grid-cols-4 gap-2",children:C.map(H=>x.jsxs("button",{type:"button",onClick:()=>u(H.value),className:`p-3 rounded-lg border transition-all ${i===H.value?"bg-blue-600 border-blue-500 text-white":"bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700"}`,children:[x.jsx("div",{className:"text-2xl mb-1",children:H.icon}),x.jsx("div",{className:"text-xs",children:H.label})]},H.value))})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-300 font-medium mb-2",children:"Heure"}),x.jsx(kt,{type:"datetime-local",value:N?new Date(N).toISOString().slice(0,16):"",onChange:H=>E(new Date(H.target.value).toISOString()),className:"bg-slate-800 border-slate-600 text-white"})]}),x.jsxs("div",{children:[x.jsxs("div",{className:"flex items-center justify-between mb-3",children:[x.jsx("label",{className:"block text-slate-300 font-medium",children:"Aliments"}),x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsxs("button",{type:"button",onClick:()=>M(!0),className:"gradient-button-premium gradient-button-premium-sm rounded-lg flex items-center gap-2",children:[x.jsx(_a,{size:16}),"Rechercher"]}),x.jsx(Ro,{onFoodsSelected:ee,autoSearch:!0,lang:"fr-FR",variant:"button"}),x.jsx(Yl,{onFoodsSelected:re,autoEnrich:!0,minConfidence:.3,variant:"button"}),x.jsxs(ze,{type:"button",variant:"outline",size:"sm",onClick:U,className:"border-slate-600 text-slate-300 hover:bg-slate-700",children:[x.jsx(Wr,{size:16,className:"mr-2"}),"Ajouter manuellement"]})]})]}),l.length===0?x.jsxs("div",{className:"bg-slate-800/50 rounded-lg p-6 text-center border border-slate-700 space-y-4",children:[x.jsx("p",{className:"text-slate-400",children:"Aucun aliment ajouté"}),x.jsxs("div",{className:"flex items-center justify-center gap-3 flex-wrap",children:[x.jsxs(ze,{type:"button",variant:"default",onClick:()=>M(!0),className:"bg-blue-600 hover:bg-blue-700 text-white",children:[x.jsx(_a,{size:16,className:"mr-2"}),"Rechercher"]}),x.jsx(Ro,{onFoodsSelected:ee,autoSearch:!0,lang:"fr-FR",variant:"button"}),x.jsx(Yl,{onFoodsSelected:re,autoEnrich:!0,minConfidence:.3,variant:"button"}),x.jsxs(ze,{type:"button",variant:"outline",onClick:U,className:"border-slate-600 text-slate-300",children:[x.jsx(Wr,{size:16,className:"mr-2"}),"Ajouter manuellement"]})]})]}):x.jsx("div",{className:"space-y-3",children:l.map((H,ae)=>x.jsxs("div",{className:"bg-slate-800/50 rounded-lg p-4 border border-slate-700 space-y-3",children:[x.jsxs("div",{className:"flex items-center justify-between",children:[x.jsxs("span",{className:"text-slate-400 text-sm font-medium",children:["Aliment #",ae+1]}),x.jsx(ze,{type:"button",variant:"ghost",size:"sm",onClick:()=>Z(H.id),className:"text-red-400 hover:text-red-500 hover:bg-red-500/10",children:x.jsx(Ba,{size:16})})]}),x.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[x.jsxs("div",{className:"col-span-2",children:[x.jsx("label",{className:"block text-slate-400 text-sm mb-1",children:"Nom de l'aliment *"}),x.jsx(kt,{type:"text",value:H.name,onChange:te=>se(H.id,"name",te.target.value),placeholder:D("nutrition.tooltips.mealEntry.foodNamePlaceholder"),className:"bg-slate-900 border-slate-600 text-white"})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-400 text-sm mb-1",children:"Quantité"}),x.jsx(kt,{type:"number",value:H.quantity,onChange:te=>se(H.id,"quantity",parseFloat(te.target.value)||0),min:"0",step:"0.1",className:"bg-slate-900 border-slate-600 text-white"})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-400 text-sm mb-1",children:"Unité"}),x.jsxs("select",{value:H.unit,onChange:te=>se(H.id,"unit",te.target.value),className:"w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500",children:[x.jsx("option",{value:"g",children:"g (grammes)"}),x.jsx("option",{value:"ml",children:"ml (millilitres)"}),x.jsx("option",{value:"unité",children:"unité"}),x.jsx("option",{value:"tasse",children:"tasse"}),x.jsx("option",{value:"cuillère",children:"cuillère"})]})]})]}),x.jsxs("div",{className:"grid grid-cols-4 gap-2 pt-2 border-t border-slate-700",children:[x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-400 text-xs mb-1",children:"Calories/100"}),x.jsx(kt,{type:"number",value:H.caloriesPer100||0,onChange:te=>se(H.id,"caloriesPer100",parseFloat(te.target.value)||0),min:"0",step:"0.1",className:"bg-slate-900 border-slate-600 text-white text-sm"})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-400 text-xs mb-1",children:"Protéines/100"}),x.jsx(kt,{type:"number",value:H.proteinPer100||0,onChange:te=>se(H.id,"proteinPer100",parseFloat(te.target.value)||0),min:"0",step:"0.1",className:"bg-slate-900 border-slate-600 text-white text-sm"})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-400 text-xs mb-1",children:"Glucides/100"}),x.jsx(kt,{type:"number",value:H.carbsPer100||0,onChange:te=>se(H.id,"carbsPer100",parseFloat(te.target.value)||0),min:"0",step:"0.1",className:"bg-slate-900 border-slate-600 text-white text-sm"})]}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-400 text-xs mb-1",children:"Lipides/100"}),x.jsx(kt,{type:"number",value:H.fatPer100||0,onChange:te=>se(H.id,"fatPer100",parseFloat(te.target.value)||0),min:"0",step:"0.1",className:"bg-slate-900 border-slate-600 text-white text-sm"})]})]}),H.quantity>0&&(()=>{const te=V(H);return x.jsx("div",{className:"pt-2 border-t border-slate-700",children:x.jsxs("div",{className:"flex items-center justify-between text-sm",children:[x.jsxs("span",{className:"text-slate-400",children:["Totaux pour ",H.quantity," ",H.unit," :"]}),x.jsxs("div",{className:"flex items-center gap-3",children:[x.jsxs("span",{className:"text-white",children:[Math.round(te.calories)," kcal"]}),x.jsxs("span",{className:"text-blue-400",children:["P: ",Math.round(te.protein*10)/10,"g"]}),x.jsxs("span",{className:"text-green-400",children:["G: ",Math.round(te.carbs*10)/10,"g"]}),x.jsxs("span",{className:"text-orange-400",children:["L: ",Math.round(te.fat*10)/10,"g"]})]})]})})})()]},H.id))})]}),l.length>0&&x.jsx("div",{className:"bg-blue-500/10 border border-blue-500/30 rounded-lg p-4",children:x.jsxs("div",{className:"flex items-center justify-between",children:[x.jsx("span",{className:"text-blue-400 font-medium",children:"Totaux du repas :"}),x.jsxs("div",{className:"flex items-center gap-4",children:[x.jsxs("span",{className:"text-white font-semibold",children:[Math.round(Y.calories)," kcal"]}),x.jsxs("span",{className:"text-blue-400",children:["P: ",Math.round(Y.protein*10)/10,"g"]}),x.jsxs("span",{className:"text-green-400",children:["G: ",Math.round(Y.carbs*10)/10,"g"]}),x.jsxs("span",{className:"text-orange-400",children:["L: ",Math.round(Y.fat*10)/10,"g"]})]})]})}),x.jsxs("div",{children:[x.jsx("label",{className:"block text-slate-300 font-medium mb-2",children:"Notes (optionnel)"}),x.jsx("textarea",{value:g,onChange:H=>b(H.target.value),placeholder:D("nutrition.tooltips.mealEntry.notesPlaceholder"),rows:3,className:"w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"})]}),x.jsxs("div",{className:"flex items-center justify-end gap-3 pt-4 border-t border-slate-700",children:[x.jsx(ze,{type:"button",variant:"ghost",onClick:e,className:"text-slate-300 hover:text-white",children:"Annuler"}),x.jsxs(ze,{type:"button",onClick:q,disabled:I||l.length===0,className:"bg-blue-600 hover:bg-blue-700 text-white",children:[x.jsx(av,{size:18,className:"mr-2"}),I?"Sauvegarde...":"Sauvegarder"]})]})]}),x.jsx(Gr,{isOpen:F,onClose:()=>M(!1),title:D("nutrition.tooltips.mealEntry.searchFood"),size:"lg",children:x.jsx("div",{className:"p-4",children:x.jsx(Xv,{onFoodSelected:G,onClose:()=>M(!1)})})})]})},(n,e)=>{var t,s;return n.isOpen===e.isOpen&&n.dateStr===e.dateStr&&((t=n.meal)==null?void 0:t.id)===((s=e.meal)==null?void 0:s.id)},(n,e)=>!(n.isOpen!==e.isOpen||n.dateStr!==e.dateStr||n.onClose!==e.onClose||n.onSave!==e.onSave||!vI(n.meal,e.meal))),jo=pt.module("HydrationTracker"),xI=La.memo(({date:n,nutritionData:e,onUpdate:t})=>{const{showError:s}=ns(),[r,a]=W.useState(null),[o,i]=W.useState(!0),[u,l]=W.useState(!1),[f,g]=W.useState(""),[b,N]=W.useState(!1),E=[{label:"250ml",value:250,icon:"🥤"},{label:"500ml",value:500,icon:"💧"},{label:"750ml",value:750,icon:"🍶"},{label:"1L",value:1e3,icon:"🚰"}];W.useEffect(()=>{I()},[n,e.dbReady]);const I=W.useCallback(async()=>{if(!e.dbReady){i(!1);return}try{i(!0);const Z=await e.getHydrationLog(n);a(Z||{date:n,waterIntake:0,targetWater:2e3,entries:[],notes:""})}catch(Z){jo.error("Erreur chargement hydratation:",Z),a({date:n,waterIntake:0,targetWater:2e3,entries:[],notes:""})}finally{i(!1)}},[n,e.dbReady,e.getHydrationLog]),T=W.useCallback(async Z=>{if(!(!Z||Z<=0))try{await e.addWaterIntake(n,Z,{entryType:"manual",notes:""})&&(await I(),t&&t())}catch(se){jo.error("Erreur ajout eau:",se)}},[n,e,I,t]),F=W.useCallback(async()=>{if(!r)return;const Z=parseInt(f)||r.targetWater;if(Z<=0||Z>1e4){s("Objectif invalide","L'objectif doit être entre 1ml et 10L");return}try{const se={...r,targetWater:Z};await e.saveHydrationLog(se)&&(l(!1),g(""),await I(),t&&t())}catch(se){jo.error("Erreur sauvegarde objectif:",se)}},[r,f,e,I,t,s]),M=W.useCallback(async()=>{const Z=parseInt(f);if(!Z||Z<=0||Z>5e3){s("Quantité invalide","La quantité doit être entre 1ml et 5L");return}await T(Z),g(""),N(!1)},[f,T,s]);if(o)return x.jsx(Bn,{variant:"sport",children:x.jsxs(Un,{className:"p-6 text-center",children:[x.jsx("div",{className:"animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"}),x.jsx("p",{className:"text-slate-400 mt-2",children:"Chargement..."})]})});if(!r)return null;const{waterIntake:D,targetWater:C,entries:U}=r,G=C>0?Math.min(D/C*100,100):0,ee=Math.max(C-D,0),re=()=>G>=100?"bg-green-500":G>=75?"bg-blue-500":G>=50?"bg-blue-400":"bg-blue-300";return x.jsxs(Bn,{variant:"sport",children:[x.jsx(vi,{children:x.jsxs(wi,{className:"flex items-center justify-between",children:[x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx(rh,{size:24,className:"text-blue-400"}),x.jsx("span",{children:"Hydratation"})]}),u?x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx(kt,{type:"number",value:f,onChange:Z=>g(Z.target.value),placeholder:"Objectif (ml)",className:"w-24 h-8 text-sm",min:"1",max:"10000"}),x.jsx("button",{onClick:F,className:"text-green-400 hover:text-green-300 transition-colors",title:"Valider",children:x.jsx(pl,{size:18})}),x.jsx("button",{onClick:()=>{l(!1),g("")},className:"text-red-400 hover:text-red-300 transition-colors",title:"Annuler",children:x.jsx(yr,{size:18})})]}):x.jsx("button",{onClick:()=>{l(!0),g(C.toString())},className:"text-slate-400 hover:text-white transition-colors",title:"Modifier l'objectif",children:x.jsx(Va,{size:18})})]})}),x.jsxs(Un,{className:"space-y-4",children:[x.jsxs("div",{className:"space-y-2",children:[x.jsxs("div",{className:"flex items-center justify-between text-sm",children:[x.jsxs("span",{className:"text-slate-300",children:[D.toLocaleString("fr-FR")," ml / ",C.toLocaleString("fr-FR")," ml"]}),x.jsxs("span",{className:`font-semibold ${G>=100?"text-green-400":G>=75?"text-blue-400":G>=50?"text-blue-300":"text-slate-400"}`,children:[G.toFixed(0),"%"]})]}),x.jsx("div",{className:"w-full bg-slate-700 rounded-full h-3 overflow-hidden",children:x.jsx("div",{className:`h-full ${re()} transition-all duration-500 ease-out`,style:{width:`${G}%`}})}),ee>0&&x.jsxs("p",{className:"text-xs text-slate-400 text-center",children:[ee.toLocaleString("fr-FR")," ml restants"]}),G>=100&&x.jsx("p",{className:"text-xs text-green-400 text-center font-medium",children:"✓ Objectif atteint !"})]}),x.jsx("div",{className:"grid grid-cols-4 gap-2",children:E.map(({label:Z,value:se,icon:V})=>x.jsxs(ze,{onClick:()=>T(se),variant:"secondary",size:"sm",className:"flex flex-col items-center gap-1 py-2 bg-slate-700 hover:bg-slate-600 text-white",children:[x.jsx("span",{className:"text-lg",children:V}),x.jsx("span",{className:"text-xs",children:Z})]},se))}),b?x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx(kt,{type:"number",value:f,onChange:Z=>g(Z.target.value),placeholder:"Quantité (ml)",className:"flex-1",min:"1",max:"5000",autoFocus:!0}),x.jsx(ze,{onClick:M,variant:"secondary",size:"sm",disabled:!f||parseInt(f)<=0,children:x.jsx(pl,{size:16})}),x.jsx(ze,{onClick:()=>{N(!1),g("")},variant:"ghost",size:"sm",children:x.jsx(yr,{size:16})})]}):x.jsxs(ze,{onClick:()=>N(!0),variant:"outline",size:"sm",className:"w-full",children:[x.jsx(Wr,{size:16,className:"mr-2"}),"Quantité personnalisée"]}),U&&U.length>0&&x.jsxs("div",{className:"mt-4 pt-4 border-t border-slate-700",children:[x.jsxs("h4",{className:"text-sm font-medium text-slate-300 mb-2 flex items-center gap-2",children:[x.jsx(eh,{size:14}),"Historique du jour"]}),x.jsx("div",{className:"space-y-1 max-h-32 overflow-y-auto",children:U.slice().reverse().map(Z=>x.jsxs("div",{className:"flex items-center justify-between text-xs bg-slate-900/50 rounded px-2 py-1",children:[x.jsx("span",{className:"text-slate-400",children:new Date(Z.timestamp).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}),x.jsxs("span",{className:"text-white font-medium",children:["+",Z.amount," ml"]})]},Z.id))})]})]})]})},(n,e)=>n.date===e.date),jn=pt.module("useRepositoryObserver"),NI=(n,e,t={})=>{const{initialValue:s=null,onChange:r=null,subscribeToAll:a=!1,enabled:o=!0}=t,[i,u]=W.useState(s),[l,f]=W.useState(o),[g,b]=W.useState(null),N=W.useRef(null),E=W.useRef(null),I=W.useRef(!0),T=W.useRef(!1),F=W.useCallback(()=>{const D=xs(n);return a?`${D}:*`:e==null?`${D}:*`:`${D}:${e}`},[n,e,a]),M=W.useCallback(async()=>{T.current=!1;try{f(!0),b(null);const D=xs(n),C=await Na();if(a||e===null||e===void 0){const U=await C.getAll(D,{operationName:`useRepositoryObserver:getAll:${n}`,quiet:!0});I.current&&(u(U||[]),T.current=!0,f(!1))}else{const U=await C.get(D,e,{operationName:`useRepositoryObserver:get:${n}:${e}`,quiet:!0});I.current&&(u(U),T.current=!0,f(!1))}}catch(D){jn.error("[useRepositoryObserver] Erreur refresh:",D),I.current&&(b(D),u(s),f(!1),T.current=!0)}},[n,e,a,s]);return W.useEffect(()=>{if(!o){f(!1),T.current=!0;return}T.current=!1,I.current=!0;let D=!1;(async()=>{try{f(!0),b(null);const G=xs(n);let ee;try{const re=new Promise((Z,se)=>{setTimeout(()=>se(new Error("Timeout: Repository initialization took too long")),3e3)});ee=await Promise.race([Na(),re])}catch(re){jn.error("[useRepositoryObserver] Erreur obtention repository:",re),!D&&I.current&&(b(re),u(s),f(!1),T.current=!0);return}if(!ee){jn.error("[useRepositoryObserver] Repository est null"),!D&&I.current&&(b(new Error("Repository non disponible")),u(s),f(!1),T.current=!0);return}if(a||e===null||e===void 0){const re=await ee.getAll(G,{operationName:`useRepositoryObserver:getAll:${n}`,quiet:!0});!D&&I.current&&(u(re||[]),T.current=!0,f(!1))}else{const re=await ee.get(G,e,{operationName:`useRepositoryObserver:get:${n}:${e}`,quiet:!0});!D&&I.current&&(u(re),T.current=!0,f(!1))}}catch(G){jn.error("[useRepositoryObserver] Erreur chargement initial:",G),!D&&I.current&&(b(G),u(s),f(!1),T.current=!0)}})();const U=setTimeout(()=>{!D&&I.current&&T.current===!1&&(jn.warn("[useRepositoryObserver] Timeout fallback: Forcer loading à false",{store:n,key:e}),f(!1),u(s),T.current=!0)},1e4);return()=>{D=!0,I.current=!1,clearTimeout(U)}},[n,e,a,s,o]),W.useEffect(()=>{if(!o)return;I.current=!0;const D=Si();N.current=D;const C=F(),U=ee=>{if(I.current)try{u(ee),b(null),r&&typeof r=="function"&&r(ee)}catch(re){jn.error("[useRepositoryObserver] Erreur dans handleChange:",re),I.current&&b(re)}},G=D.subscribe(C,U);return E.current=G,()=>{I.current=!1,E.current&&typeof E.current=="function"&&E.current()}},[n,e,F,r,o]),[i,M,{loading:l,error:g}]},_I=(n,e={})=>NI("dailyMeals",n,e),kI=(n,e={})=>{const{enabled:t=!0,onChange:s=null}=e,[r,a]=W.useState([]),[o,i]=W.useState(t),[u,l]=W.useState(null),f=W.useRef(!0),g=W.useCallback(async()=>{if(!t||!n){a([]),i(!1);return}try{i(!0),l(null);const b=await ov(n);if(!f.current)return;const N=Array.isArray(b)?b:[];a(N),s==null||s(N)}catch(b){jn.error("[useMealsByDate] Erreur chargement:",b),f.current&&(l(b),a([]))}finally{f.current&&i(!1)}},[n,t,s]);return W.useEffect(()=>{if(f.current=!0,!t){i(!1);return}g();const b=Si(),N=`${xs("meals")}:*`,E=b.subscribe(N,()=>{g()});return()=>{f.current=!1,typeof E=="function"&&E()}},[t,g]),[r,g,{loading:o,error:u}]},SI=(n={})=>{const{enabled:e=!0,onChange:t=null}=n,[s,r]=W.useState(null),[a,o]=W.useState(e),[i,u]=W.useState(null),l=W.useRef(!0),f=W.useCallback(async()=>{if(!e){r(null),o(!1);return}try{o(!0),u(null);const g=await iv({skipCache:!0});if(!l.current)return;r(g||null),t==null||t(g||null)}catch(g){jn.error("[useActiveProgram] Erreur chargement:",g),l.current&&(u(g),r(null))}finally{l.current&&o(!1)}},[e,t]);return W.useEffect(()=>{if(l.current=!0,!e){o(!1);return}f();const g=Si(),b=`${xs("programs")}:*`,N=g.subscribe(b,()=>{f()});return()=>{l.current=!1,typeof N=="function"&&N()}},[e,f]),[s,f,{loading:a,error:i}]},Qt=pt.module("usePrefetchNutritionDays");let za;typeof window<"u"&&window.IDBKeyRange?za=window.IDBKeyRange:typeof global<"u"&&global.IDBKeyRange&&(za=global.IDBKeyRange);const Dr={initialDelay:tn.performance.prefetchInitialDelay,idleTimeout:tn.performance.prefetchIdleTimeout,daysRange:tn.performance.prefetchDaysRange,minIdleTime:tn.performance.prefetchMinIdleTime,prefetchActiveProgram:!1,verbose:!1};function Zl(n,e){if(!n||typeof n!="string")return null;try{const t=new Date(n+"T00:00:00");return isNaN(t.getTime())?null:(t.setDate(t.getDate()+e),lr.toYYYYMMDD(t))}catch{return null}}function Jl(n,e=1){if(!n)return[];const t=[];for(let s=e;s>=1;s--){const r=Zl(n,-s);r&&t.push(r)}for(let s=1;s<=e;s++){const r=Zl(n,s);r&&t.push(r)}return t}const EI=({selectedDate:n,config:e={}})=>{const{initialDelay:t=Dr.initialDelay,idleTimeout:s=Dr.idleTimeout,daysRange:r=Dr.daysRange,minIdleTime:a=Dr.minIdleTime,prefetchActiveProgram:o=Dr.prefetchActiveProgram,verbose:i=Dr.verbose}=e,u=W.useRef(new Set),[l,f]=W.useState(!1),g=W.useRef(null),b=W.useRef(null),N=W.useCallback(async M=>{if(!(!M||u.current.has(M)))try{const D=await Na(),C=[D.get("dailyMeals",M,{operationName:`prefetch:dailyMeal:${M}`,quiet:!0}).catch(U=>{i&&Qt.warn("[usePrefetchNutritionDays] Erreur préchargement dailyMeal",{dateStr:M,err:U})}),(za?D.query("meals","date",za.only(M),{operationName:`prefetch:meals:${M}`,quiet:!0}):D.getAll("meals",{operationName:`prefetch:meals:${M}`,quiet:!0,filters:U=>U.date===M})).catch(U=>{i&&Qt.warn("[usePrefetchNutritionDays] Erreur préchargement meals",{dateStr:M,err:U})})];await Promise.all(C),u.current.add(M),i&&Qt.debug("[usePrefetchNutritionDays] Date préchargée",{dateStr:M})}catch(D){i&&Qt.warn("[usePrefetchNutritionDays] Erreur préchargement date",{dateStr:M,error:D})}},[i]),E=W.useCallback(async()=>{if(o)try{await(await Na()).getAll("programs",{operationName:"prefetch:activeProgram",quiet:!0}).catch(D=>{i&&Qt.warn("[usePrefetchNutritionDays] Erreur préchargement activeProgram",{err:D})})}catch(M){i&&Qt.warn("[usePrefetchNutritionDays] Erreur préchargement activeProgram",{error:M})}},[o,i]),I=W.useCallback(async M=>{if(l)return;const D=typeof n=="string"?n:lr.toYYYYMMDD(n);if(!D)return;const C=Jl(D,r);if(C.length!==0){f(!0);try{o&&await E();for(const U of C){if(M&&typeof M.timeRemaining=="function"){const G=M.timeRemaining();if(G<a){i&&Qt.debug("[usePrefetchNutritionDays] Pas assez de temps, arrêt préchargement",{timeRemaining:G,remainingDates:C.length-C.indexOf(U)});break}}await N(U)}i&&Qt.debug("[usePrefetchNutritionDays] Préchargement terminé",{dates:Array.from(u.current)})}catch(U){Qt.error("[usePrefetchNutritionDays] Erreur préchargement dates adjacentes",{error:U})}finally{f(!1)}}},[n,r,a,N,E,o,i,l]),T=W.useCallback(()=>{(typeof n=="string"?n:lr.toYYYYMMDD(n))&&(g.current&&(typeof cancelIdleCallback<"u"?cancelIdleCallback(g.current):typeof window<"u"&&window.cancelIdleCallback&&window.cancelIdleCallback(g.current),g.current=null),b.current=setTimeout(()=>{typeof requestIdleCallback<"u"?g.current=requestIdleCallback(D=>{I(D)},{timeout:s}):typeof window<"u"&&window.requestIdleCallback?g.current=window.requestIdleCallback(D=>{I(D)},{timeout:s}):setTimeout(()=>{I({timeRemaining:()=>50})},100)},t))},[n,t,s,I]),F=W.useCallback(()=>{const M=typeof n=="string"?n:lr.toYYYYMMDD(n);if(!M){u.current.clear();return}const D=new Set(Jl(M,r)),C=[];u.current.forEach(U=>{D.has(U)||C.push(U)}),C.forEach(U=>{u.current.delete(U)}),C.length>0&&i&&Qt.debug("[usePrefetchNutritionDays] Dates nettoyées",{count:C.length})},[n,r,i]);return W.useEffect(()=>{if(typeof n=="string"?n:lr.toYYYYMMDD(n))return F(),T(),()=>{b.current&&(clearTimeout(b.current),b.current=null),g.current&&(typeof cancelIdleCallback<"u"?cancelIdleCallback(g.current):typeof window<"u"&&window.cancelIdleCallback&&window.cancelIdleCallback(g.current),g.current=null)}},[n,T,F]),{isPrefetching:l,prefetchedDates:Array.from(u.current),prefetchDate:M=>N(M)}},TI=pt.component("NutritionJournal"),zI=({selectedDate:n,onDateChange:e,nutritionData:t,garminData:s,isVisible:r=!0})=>{const{showError:a}=ns(),o=lr.toYYYYMMDD(n)||lr.getTodayLocal(),i=W.useMemo(()=>uv(),[]),u=i.features.enablePrefetching??!0,l=W.useMemo(()=>({enabled:r}),[r]),[f,g,{loading:b,error:N}]=_I(o,l),[E,I,{loading:T,error:F}]=kI(o,l),[M,D,{loading:C,error:U}]=SI(l),G=W.useMemo(()=>!u||!r?{daysRange:0}:{initialDelay:i.performance.prefetchInitialDelay,idleTimeout:i.performance.prefetchIdleTimeout,daysRange:i.performance.prefetchDaysRange,minIdleTime:i.performance.prefetchMinIdleTime,verbose:!1},[u,r,i]);EI({selectedDate:o,config:G});const[ee,re]=W.useState(!1),[Z,se]=W.useState(null),[V,Y]=W.useState(!1),[q,H]=W.useState(null),ae=_i(),te=W.useMemo(()=>{const be=Math.min(3,Array.isArray(E)?E.length:0);return be<=0?"":be===1?"ring-1 ring-[#0F5C45]/25 shadow-[inset_0_0_20px_rgba(15,76,69,0.05)]":be===2?"ring-1 ring-[#0F5C45]/38 shadow-[inset_0_0_26px_rgba(15,76,69,0.075)]":"ring-1 ring-[#0F5C45]/48 shadow-[inset_0_0_30px_rgba(15,76,69,0.095)]"},[E]),ce=b||T||C,ge=W.useCallback(async()=>{try{const be=await t.getDailyMeal(o,{recalculateTotals:!0});g()}catch(be){console.error("[NutritionJournal] Erreur refresh dailyMeal:",be),g()}},[o,t.getDailyMeal,g]),he=W.useCallback(async be=>{try{await t.saveMeal(be,!0)?(await ge(),re(!1),se(null)):a("Enregistrement impossible","Les données n’ont pas pu être sauvegardées. Réessayez.")}catch(Qe){console.error("[NutritionJournal] Erreur sauvegarde repas:",Qe),I(),g()}},[t.saveMeal,ge,I,g,a]),$e=W.useCallback(be=>{H(be),Y(!0)},[]),Oe=W.useCallback(async()=>{if(q)try{await t.deleteMeal(q)&&await ge()}catch(be){console.error("[NutritionJournal] Erreur suppression repas:",be),I(),g()}finally{Y(!1),H(null)}},[t.deleteMeal,ge,I,g,q]),qe=W.useCallback(()=>{Y(!1),H(null)},[]),He=W.useCallback((be=null)=>{se(null),re(!0)},[]),Pe=W.useCallback(be=>{se(be),re(!0)},[]),bt=W.useCallback(be=>{const Qe=new Date(n);Qe.setDate(Qe.getDate()+be),e(Qe)},[n,e]),It=W.useCallback(be=>{const Qe=new Date(be.target.value);e(Qe)},[e]),de=W.useMemo(()=>n.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}),[n]),ke=W.useCallback(()=>{re(!1),se(null)},[]);return W.useEffect(()=>{(N||F||U)&&TI.warn("Erreurs chargement (observer)",{errorDailyMeal:N,errorMeals:F,errorProgram:U})},[N,F,U]),ce&&!f&&!E&&!M?x.jsx(Bn,{variant:"sport",children:x.jsxs(Un,{className:"text-center py-12",children:[x.jsx("div",{className:"animate-spin rounded-full h-12 w-12 border-2 border-[#0F4C5C]/50 border-t-[#0F5C45] mx-auto"}),x.jsx("p",{className:"text-slate-400 mt-4",children:"Chargement des données..."}),(N||F||U)&&x.jsx("p",{className:"text-red-400 mt-2 text-sm",children:"Erreur de chargement - Affichage avec données par défaut"})]})}):x.jsxs("div",{className:"space-y-6",children:[x.jsx(Bn,{variant:"sport",className:`transition-shadow duration-300 ${te}`,children:x.jsx(Un,{className:"p-4",children:x.jsxs("div",{className:"flex items-center justify-between gap-4",children:[x.jsxs("div",{className:"flex items-center gap-3",children:[x.jsx("button",{type:"button",onClick:()=>bt(-1),className:"gradient-button-premium gradient-button-premium-sm rounded-lg",children:"←"}),x.jsxs("div",{className:"flex items-center gap-2",children:[x.jsx(cv,{size:20,className:"text-teal-300"}),x.jsx(kt,{type:"date",value:o,onChange:It,className:"bg-black border-[#0F4C5C]/55 text-teal-50 placeholder:text-teal-800"}),x.jsx("span",{className:"text-teal-100/85 text-sm",children:de})]}),x.jsx("button",{type:"button",onClick:()=>bt(1),className:"gradient-button-premium gradient-button-premium-sm rounded-lg",children:"→"})]}),x.jsxs("button",{type:"button",onClick:()=>He(),className:"gradient-button-premium gradient-button-premium-md rounded-lg flex items-center gap-2",children:[x.jsx(Wr,{size:18}),"Ajouter un repas"]})]})})}),f&&x.jsx(xv,{dailyMeal:f,activeProgram:M,garminData:s,dateStr:o,nutritionData:t}),x.jsx(xI,{date:o,nutritionData:t,onUpdate:ge}),x.jsx(Nv,{meals:E,onEdit:Pe,onDelete:$e,onAdd:He}),ee&&x.jsx(wI,{isOpen:ee,onClose:ke,meal:Z,dateStr:o,onSave:he,nutritionData:t}),x.jsx(Gr,{isOpen:V,onClose:qe,title:ae("nutrition.tooltips.journal.confirmDelete"),size:"sm",showCloseButton:!0,children:x.jsxs("div",{className:"p-6 space-y-4",children:[x.jsxs("div",{className:"flex items-start gap-4",children:[x.jsx("div",{className:"flex-shrink-0",children:x.jsx(lv,{className:"text-yellow-500",size:24})}),x.jsxs("div",{className:"flex-1",children:[x.jsx("p",{className:"text-slate-200 mb-2",children:"Êtes-vous sûr de vouloir supprimer ce repas ?"}),x.jsx("p",{className:"text-sm text-slate-400",children:"Cette action est irréversible."})]})]}),x.jsxs("div",{className:"flex justify-end gap-3 pt-4 border-t border-slate-700/50",children:[x.jsx("button",{type:"button",onClick:qe,className:"gradient-button-premium gradient-button-premium-md gradient-button-premium-variant rounded-lg",children:"Annuler"}),x.jsx("button",{type:"button",onClick:Oe,className:"gradient-button-premium gradient-button-premium-md rounded-lg",children:"Supprimer"})]})]})})]})};export{zI as default};

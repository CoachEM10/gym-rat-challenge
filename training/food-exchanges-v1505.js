// Gym Club V150.6 — calorie-equivalent editorial food groups; numerical comparisons only, not clinical advice.
const t=(...ids)=>ids.map(id=>'taco-'+id);
const family=(ids,tags=[])=>({ids,tags});
const group=families=>({families});
const groups=[
 group([family(['168878',...t(3,5)]),family(['169704',...t(1)]),family(t(88)),family(t(91)),family(t(129)),family(t(86)),family(t(102)),family(t(37),['trigo','gluten']),family(t(136),['trigo','gluten'])]),
 group([family(t(53),['trigo','gluten']),family(t(52),['trigo','gluten']),family(t(533)),family(t(551),['leite','lactose','laticinio','laticinios']),family(['173904',...t(7)],['aveia','gluten']),family(t(88)),family(t(140),['leite','lactose','laticinio','laticinios','ovo']),family(t(63),['trigo','gluten']),family(t(48),['trigo','gluten','aveia']),family(t(21,22)),family(t(51),['trigo','gluten']),family(t(54),['trigo','gluten'])]),
 group([family(['171477',...t(408,410,398,404,413)],['frango','aves']),family(t(377,328,326,337,346,349,351,358,359,363,370,371,374,378,383),['carne bovina','carne vermelha','boi']),family(t(301),['peixe','pescado']),family(t(273,274,276),['peixe','pescado']),family(t(293,294),['peixe','pescado']),family(t(317,315),['peixe','pescado']),family(t(318),['peixe','pescado']),family(t(488),['ovo','ovos']),family(t(486),['ovo','ovos']),family(t(584),['soja'])]),
 group([family(['173735',...t(567)]),family(t(561)),family(t(577)),family(t(563)),family(t(565)),family(t(569,571,573)),family(t(560))]),
 group([family(['173944',...t(175,177,178,179,180,181,182)]),family(t(221,222)),family(t(225,226)),family(t(208,210,212,214,216)),family(t(228,229,231)),family(t(256,257)),family(t(235)),family(t(239)),family(t(164)),family(t(242,243)),family(t(236)),family(t(207)),family(t(197,200)),family(t(237,238,251)),family(t(172,244)),family(t(169,186,189,194,201,203,204,205,206,240,246,247,249,254))]),
 group([family(['169967',...t(100)]),family(t(70)),family(t(109)),family(t(112)),family(t(118)),family(t(97)),family(t(95)),family(t(64))]),
 group([family(t(77,78,79,80)),family(t(157,161)),family(t(142)),family(t(152)),family(t(75)),family(t(110)),family(t(149,150)),family(t(74)),family(t(101)),family(t(117))]),
 group([family(['171284',...t(448)],['leite','lactose','laticinio','laticinios']),family(['171265',...t(458)],['leite','lactose','laticinio','laticinios']),family(t(449),['leite','lactose','laticinio','laticinios']),family(t(457),['leite','lactose','laticinio','laticinios'])]),
 group([family(t(461),['leite','lactose','laticinio','laticinios']),family(t(469),['leite','lactose','laticinio','laticinios']),family(['NDB01026',...t(463)],['leite','lactose','laticinio','laticinios']),family(t(462,467),['leite','lactose','laticinio','laticinios'])]),
 group([family(['171413',...t(260)]),family(t(268)),family(t(269)),family(t(270)),family(t(272),['soja'])]),
 group([family(['171705',...t(163)]),family(t(597),['nozes','castanhas','oleaginosas','frutos secos']),family(t(589),['castanhas','oleaginosas','frutos secos']),family(t(594),['sementes']),family(t(593),['gergelim','sementes'])])
];
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const number=v=>v===null||v===undefined||String(v).trim()===''?NaN:Number(v);
const findGroup=id=>groups.find(g=>g.families.some(f=>f.ids.includes(id)));
export function exchangeMetricLabel(metric){return ({carbs:'Carboidratos',protein:'Proteínas',kcal:'Calorias',fat:'Gorduras',weight:'Mesmo peso (não equivale em nutrientes)'})[metric]||metric}
// One representative per culinary family. Exact food IDs keep raw/prepared foods and unrelated categories apart.
export function suggestFoodExchanges(item,catalog,{terms=[],limit=8}={}){
 if(!item?.food?.id||!Number.isFinite(item.grams)||item.grams<=0||!item.food.source||item.food.basis!=='g')return [];
 const g=findGroup(item.food.id);if(!g)return [];
 const origin=g.families.find(f=>f.ids.includes(item.food.id)),byId=new Map(catalog.map(f=>[f.id,f])),excluded=terms.map(normalize).filter(Boolean);
 const blocked=(food,f)=>{const search=[food.name,...f.tags].map(normalize);return excluded.some(term=>search.some(x=>x.includes(term)))};
 if(blocked(item.food,origin))return [];
 const metric='kcal',base=number(item.food.values?.kcal);if(!(base>0))return [];
 const out=[];
 for(const fam of g.families){if(fam===origin)continue;for(const id of fam.ids){
   const food=byId.get(id);if(!food?.source||food.basis!=='g'||blocked(food,fam))continue;
   const value=number(food.values?.kcal);if(!(value>0))continue;
   const ratio=base/value,grams=item.grams*ratio;if(!Number.isFinite(grams)||grams<.01||grams>2000||ratio<.1||ratio>4)continue;
   out.push({food:structuredClone(food),grams,amount:grams,unit:'g',metric});break
  }if(out.length>=Math.max(1,Math.min(12,limit)))break}
 return out;
}
export function foodPortionEnergy(item){const kcal=number(item?.food?.values?.kcal),grams=number(item?.grams);return Number.isFinite(kcal)&&kcal>=0&&grams>0&&Number.isFinite(grams)?kcal*grams/100:null}
export function sameCalorieExchange(item,alternative){const a=foodPortionEnergy(item),b=foodPortionEnergy(alternative);return alternative?.metric==='kcal'&&a!==null&&b!==null&&Math.abs(a-b)<=.11}
export function appendFoodExchanges(item,catalog,options={}){
 const existing=Array.isArray(item.alternatives)?item.alternatives:[];
 const used=new Set(existing.map(a=>a.food?.id));
 return [...existing,...suggestFoodExchanges(item,catalog,options).filter(a=>!used.has(a.food.id))];
}
export function withDraftFoodExchanges(meals,catalog,options={}){
 return meals.map(m=>({...m,items:m.items.map(it=>({...it,alternatives:appendFoodExchanges(it,catalog,options)}))}));
}

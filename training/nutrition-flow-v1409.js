/* Gym Club — quick planning, deterministic draft adjustments only. */
import {optimizeMeals,compareEquivalent,costReview} from './em-smart-diet-v130.js?v=13000';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function goalCoverage(value,target,complete=true){
 if(!complete||!Number.isFinite(value)||!Number.isFinite(target)||target<=0)return null;
 const percent=value/target*100;return {percent,bar:Math.max(0,Math.min(100,percent)),delta:value-target,near:Math.abs(percent-100)<=5};
}
export function confirmedTerms(value){return [...new Set(String(value??'').split(';').map(norm).filter(Boolean))].slice(0,30)}
export function preferenceRank(food,terms){const name=' '+norm(food?.name).replace(/[^a-z0-9]+/g,' ')+' ';return terms.some(t=>name.includes(' '+t.replace(/[^a-z0-9]+/g,' ').trim()+' '))?1:0}
export function budgetAmount(value){const x=String(value??'').trim().replace(/^R\$\s*/i,'').replace(',','.');return /^\d+(?:\.\d{1,2})?$/.test(x)&&Number(x)<=100000?Number(x):null}
export function quickRecalculate(meals,targets,{change=25,terms=[]}={}){
 const result=optimizeMeals(meals,targets,{change,terms}),before=meals.flatMap(m=>m.items),after=result.meals.flatMap(m=>m.items);let alternativesRemoved=0;
 for(let i=0;i<after.length;i++){const a=after[i],b=before[i];if(a.locked||Math.abs(a.grams-b.grams)<1e-8)continue;
   alternativesRemoved+=(b.alternatives||[]).length;
   const u=b.unit||'g',d=u==='g'?1:u==='ml'?b.food.density:b.food.measures?.[u];
   if(Number.isFinite(d)&&d>0){a.unit=u;a.amount=a.grams/d}
 }
 return {...result,alternativesRemoved};
}
export function quickSwap(original,food,metric){
 const r=compareEquivalent(original,food,metric);return {...r,item:{food:structuredClone(food),grams:r.grams,amount:r.grams,unit:'g',locked:!!original.locked,alternatives:[]}};
}
export function costAgainstBudget(meals,prices,days,budget){
 const r=costReview(meals,prices,days);const limit=Number.isFinite(budget)&&budget>=0?budget:null;
 return {...r,budget:limit,remaining:r.complete&&limit!==null?limit-r.total:null};
}
export function duplicateRoutine(meals,from,to){
 return structuredClone(meals).map(m=>from===to?m:{...m,time:''});
}
export async function downloadDietPDF({title,athlete,professional,crn,routine,meals,notes,published},total,nutrients){
 const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');const pdf=new jsPDF({compress:true});
 let y=34;const header=()=>{pdf.setFillColor(38,24,28);pdf.rect(0,0,210,23,'F');pdf.setTextColor(230,211,177);pdf.setFontSize(16);pdf.text('GYM CLUB',14,14);pdf.setTextColor(255);pdf.setFontSize(10);pdf.text(published?'PLANO ALIMENTAR':'RASCUNHO PARA REVISÃO',196,14,{align:'right'});pdf.setTextColor(30);y=34};
 const line=(t,size=11,bold=false)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);for(const l of pdf.splitTextToSize(String(t),182)){if(y>278){pdf.addPage();header()}pdf.text(l,14,y);y+=size<11?5:7}};
 const values=items=>{const t=total(items);return nutrients.slice(0,4).map(([k,l,u])=>l+': '+(t[k].value===null?'—':t[k].value.toLocaleString('pt-BR',{maximumFractionDigits:1})+' '+u)+(t[k].complete?'':' (parcial)')).join(' | ')};
 header();line(title||'Plano alimentar',17,true);line('Paciente: '+(athlete||'Aluno'));line('Rotina: '+routine);line('Responsável: '+professional+' · CRN '+crn,10);line('Total planejado: '+values(meals.flatMap(m=>m.items)),10,true);y+=3;
 for(const m of meals){if(y>258){pdf.addPage();header()}line(m.name+(m.time?' · '+m.time:''),14,true);for(const it of m.items){line(it.food.name+' — '+it.grams.toLocaleString('pt-BR',{maximumFractionDigits:1})+' g'+(it.unit&&it.unit!=='g'&&Number.isFinite(it.amount)?' ('+it.amount.toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+it.unit+')':''));line(values([it]),9);for(const a of it.alternatives||[])line('Alternativa revisada: '+a.food.name+' — '+a.grams.toLocaleString('pt-BR',{maximumFractionDigits:1})+' g',9)}line('Total da refeição: '+values(m.items),10,true);if(m.instructions)line(m.instructions,10);y+=4}
 if(notes)line('Orientações: '+notes);if(!published)line('Rascunho não liberado. Sujeito à revisão pelo profissional responsável.',10,true);pdf.save('Gym_Club_Plano_Alimentar.pdf');
}

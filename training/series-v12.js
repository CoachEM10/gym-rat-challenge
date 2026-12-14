/* Gym Club V12: per-set prescription, backward compatible with existing JSON plans. */
export const intensities={
 default:['Padrão','Siga a orientação geral do exercício.'],
 light:['Leve','Carga leve para preparar a musculatura.'],
 moderate:['Moderada','Aumente o esforço gradualmente, com boa técnica.'],
 main:['Carga principal','Utilize carga desafiadora, mantendo a técnica e o RIR.'],
 high:['Carga elevada','Esforço elevado, sem ultrapassar o RIR prescrito.'],
 backoff:['Back-off','Reduza a carga em relação à série principal.']
};
export function seriesPlan(x,i){
 const a=x.seriesPlan?.[i]||{},intensity=Object.hasOwn(intensities,a.intensity)?a.intensity:'default';
 return {reps:a.reps||x.reps,rest:a.rest??x.rest,rir:a.rir??x.rir,seriesType:a.seriesType||x.seriesType||'valid',intensity,method:a.method||'',note:a.note||''};
}
export function seriesText(x,i){
 const s=seriesPlan(x,i);
 return ['Série '+(i+1),s.reps+' reps','RIR '+(s.rir??'—'),s.rest+' s',intensities[s.intensity][0],s.intensity==='default'?'':intensities[s.intensity][1],s.method,s.note].filter(Boolean).join(' · ');
}
export function validCount(x){
 return Array.from({length:Math.max(0,Math.min(20,+x.sets||0))},(_,i)=>seriesPlan(x,i)).filter(s=>s.seriesType==='valid').length;
}
export function editSeries(x,{el,btn,field,sel,onSave}){
 const dialog=el('dialog',null,document.body);dialog.style.maxWidth='min(95vw,620px)';dialog.style.maxHeight='85dvh';dialog.style.overflow='auto';
 el('h3','Prescrição por série · '+x.name,dialog);
 el('small','Aquecimento e preparatórias não entram no volume de séries válidas. Campos independentes; sem porcentagens obrigatórias.',dialog);
 const rows=Array.from({length:+x.sets},(_,i)=>{
 const s=seriesPlan(x,i),p=el('article',null,dialog);el('h4','Série '+(i+1),p);
 const reps=field(p,'Repetições','text',s.reps),intensity=sel(p,'Intensidade',Object.entries(intensities).map(([k,v])=>[k,v[0]])),type=sel(p,'Tipo',[['valid','Trabalho'],['warmup','Aquecimento'],['prep','Preparatória']]);
 intensity.value=s.intensity;type.value=s.seriesType;
 const rest=field(p,'Descanso (s)','number',s.rest),rir=field(p,'RIR','number',s.rir??''),method=field(p,'Método específico','text',s.method),note=field(p,'Observação adicional','text',s.note),auto=el('small',intensities[s.intensity][1],p);
 intensity.onchange=()=>{auto.textContent=intensities[intensity.value][1];if(intensity.value==='light')type.value='warmup';else if(intensity.value==='moderate')type.value='prep';else if(['main','high','backoff'].includes(intensity.value))type.value='valid'};
 return {reps,intensity,type,rest,rir,method,note};
 });
 btn(dialog,'Salvar séries',()=>{const list=rows.map(r=>{if(!r.reps.value.trim()||r.rest.value===''||!Number.isInteger(+r.rest.value)||+r.rest.value<0||+r.rest.value>3600||r.rir.value===''||!Number.isInteger(+r.rir.value)||+r.rir.value<0||+r.rir.value>10)throw Error('Confira repetições, descanso e RIR.');return {reps:r.reps.value.trim(),intensity:r.intensity.value,seriesType:r.type.value,rest:+r.rest.value,rir:+r.rir.value,method:r.method.value.trim(),note:r.note.value.trim()}});onSave(list);dialog.close()});
 btn(dialog,'Cancelar',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
}

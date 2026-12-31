/* V24.1: original visual tempo guide and actual logged exercise history. */
const NS='http://www.w3.org/2000/svg';
const fmt=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
const number=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isFinite(+x);
const svg=(tag,attrs,parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(parent)parent.append(n);return n};
export function parseTempo(raw){
 const m=String(raw||'').trim().match(/^(\d+(?:[.,]\d+)?)\s*[-–/:]\s*(\d+(?:[.,]\d+)?)\s*[-–/:]\s*(\d+(?:[.,]\d+)?)\s*[-–/:]\s*(\d+(?:[.,]\d+)?)$/);
 if(!m)return null;const [ecc,bottom,con,top]=m.slice(1).map(v=>Number(v.replace(',','.')));
 if(ecc<.25||ecc>10||con<.25||con>10||bottom<0||bottom>10||top<0||top>10)return null;
 return {ecc,bottom,con,top};
}
export function tempoPoint(t,tempo,start='con'){
 const {ecc,bottom,con,top}=tempo;const cycle=ecc+bottom+con+top;const elapsed=Math.max(0,t),rep=Math.floor(elapsed/cycle),within=elapsed%cycle;
 const phases=start==='ecc'?[['ecc',ecc,1,0],['bottom',bottom,0,0],['con',con,0,1],['top',top,1,1]]:[['con',con,0,1],['top',top,1,1],['ecc',ecc,1,0],['bottom',bottom,0,0]];
 let offset=0;for(const [phase,seconds,from,to] of phases){if(seconds>0&&within<offset+seconds){const u=(within-offset)/seconds;const eased=u*u*(3-2*u);return {rep,phase,value:from+(to-from)*eased,within,cycle}}offset+=seconds}
 return {rep,phase:phases[0][0],value:phases[0][2],within,cycle};
}
export function exerciseTrend(history,id){
 if(!id)return [];const out=[];
 for(const row of history){if(!Array.isArray(row.sets)||!Number.isFinite(Date.parse(row.performed_at)))continue;
 const sets=row.sets.filter(s=>s.exercise_id===id&&s.kind!=='cardio'&&!s.extra&&(!s.seriesType||s.seriesType==='valid')&&number(s.kg)&&+s.kg>=0&&number(s.reps)&&Number.isInteger(+s.reps)&&+s.reps>0);
 if(!sets.length)continue;
 const peak=Math.max(...sets.map(s=>+s.kg));const repsAtPeak=Math.max(...sets.filter(s=>+s.kg===peak).map(s=>+s.reps));
 out.push({date:row.performed_at,kg:peak,reps:repsAtPeak,volume:sets.reduce((n,s)=>n+Number(s.kg)*Number(s.reps),0),sets:sets.length})}
 return out.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).slice(-12)
}
export function renderExerciseTrend(parent,{el,btn,sel,history,exercise}){
 const points=exerciseTrend(history,exercise.exercise_id);
 const details=el('details',null,parent);details.className='gc241-trend';el('summary','Evolução deste exercício',details);
 if(!points.length){el('small','Ainda não há séries de trabalho registradas no histórico deste exercício. As séries prescritas não foram alteradas. Registre e finalize o treino para acompanhar sua evolução.',details);return details}
 const latest=points.at(-1),first=points[0];const cards=el('div',null,details);cards.className='gc241-metrics';
 for(const [label,value] of [['Última carga',fmt(latest.kg)+' kg'],['Melhor carga · período',fmt(Math.max(...points.map(p=>p.kg)))+' kg'],['Reps na última carga',fmt(latest.reps)]]){const c=el('div',null,cards);el('small',label,c);el('strong',value,c)}
 const choose=sel(details,'Indicador',[['kg','Carga máxima por sessão (kg)'],['reps','Repetições na maior carga'],['volume','Carga × reps (kg)']]);const area=el('div',null,details);
 function draw(){area.replaceChildren();const k=choose.value,vals=points.map(p=>p[k]),max=Math.max(1,...vals),min=0,w=320,h=152,left=38,right=304,top=15,bottom=116;
 const graph=svg('svg',{viewBox:'0 0 320 152',role:'img','aria-label':choose.options[choose.selectedIndex].textContent+' nas últimas '+points.length+' sessões'},area);
 const y=v=>bottom-(v-min)/(max-min)*(bottom-top);const x=i=>points.length===1?(left+right)/2:left+i*(right-left)/(points.length-1);
 for(let i=0;i<=4;i++){const v=max*i/4;svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'currentColor',opacity:.15},graph);const t=svg('text',{x:left-4,y:y(v)+3,'text-anchor':'end',fill:'currentColor','font-size':9},graph);t.textContent=fmt(v)}
 svg('polyline',{points:vals.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'#a45b70','stroke-width':2.5,'stroke-linejoin':'round'},graph);
 vals.forEach((v,i)=>{const c=svg('circle',{cx:x(i),cy:y(v),r:3.5,fill:'#dcc6a8',stroke:'#783f49','stroke-width':1},graph);svg('title',{},c).textContent=fmt(v)+' · '+new Date(points[i].date).toLocaleDateString('pt-BR')});
 for(const i of new Set([0,points.length-1])){const t=svg('text',{x:x(i),y:136,fill:'currentColor','font-size':9,'text-anchor':i===0?'start':'end'},graph);t.textContent=new Date(points[i].date).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}
 const delta=latest[k]-first[k];el('p',points.length>1?'Primeira → última: '+fmt(first[k])+' → '+fmt(latest[k])+' ('+(delta>0?'+':'')+fmt(delta)+')':'Uma sessão registrada.',area);
 el('small','Até 12 sessões com séries válidas. Carga máxima e repetições não comprovam melhora de força isoladamente; confira amplitude, técnica e esforço. Não inclui extras ou aquecimento.',area);
 const table=el('details',null,area);el('summary','Ver valores registrados',table);for(const p of points)el('p',new Date(p.date).toLocaleDateString('pt-BR')+' · '+fmt(p.kg)+' kg × '+p.reps+' reps na maior carga · '+p.sets+' séries · volume '+fmt(p.volume)+' kg',table)}
 choose.onchange=draw;draw();return details
}
export function renderTempoGuide(parent,{el,btn,field,sel,exercise,onStart}){
 const details=el('details',null,parent);details.className='gc241-tempo';el('summary','Cadência guiada',details);
 const parsed=parseTempo(exercise.tempo);el('small',parsed?'Cadência prescrita: '+exercise.tempo+' (excêntrica – pausa em alongamento – concêntrica – pausa em contração).':'Sem cadência numérica prescrita. Exemplo ajustável de 3 s excêntrica e 1 s concêntrica; confirme com seu treinador.',details);
 const controls=el('div',null,details);controls.className='gc241-metrics';const defaults=parsed||{ecc:3,bottom:0,con:1,top:0};const fields={};
 for(const [k,label] of [['con','Concêntrica (s)'],['top','Pausa contraída (s)'],['ecc','Excêntrica (s)'],['bottom','Pausa alongada (s)']]){const group=el('div',null,controls);const f=field(group,label,'number',String(defaults[k]));f.min=['con','ecc'].includes(k)?.25:0;f.max=10;f.step='any';fields[k]=f}
 const startPhase=sel(details,'Iniciar pela fase',[['con','Concêntrica'],['ecc','Excêntrica']]);const target=field(details,'Repetições do guia','number',String((String(exercise.reps||'').match(/^\s*(\d+)/)||[])[1]||10));target.min=1;target.max=100;target.step=1;
 const graph=svg('svg',{viewBox:'0 0 320 132',role:'img','aria-label':'Curva de cadência alvo, não medição de movimento'},details);const path=svg('path',{fill:'none',stroke:'#783f49','stroke-width':17,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.55},graph);const line=svg('path',{fill:'none',stroke:'#dcc6a8','stroke-width':2,'stroke-linecap':'round'},graph);const ball=svg('circle',{r:6,fill:'#f3dfc2',stroke:'#783f49','stroke-width':2},graph);
 const status=el('p','Pronto para guiar o ritmo.',details);status.setAttribute('role','status');const reps=el('strong','0 repetições guiadas',details);
 let timer=null,elapsed=0,last=0,config=null,limit=0,started=false,phaseBefore='';
 function getConfig(){const vals=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,Number(f.value)]));if(Object.values(fields).some(f=>f.value===''||!f.checkValidity()))throw Error('Confira os tempos de cada fase.');return vals}
 function paint(t){const p=tempoPoint(t,config||getConfig(),startPhase.value);const cycle=p.cycle,px=v=>14+292*v/(cycle*2),py=v=>105-80*v;
 const signature=JSON.stringify([config||getConfig(),startPhase.value]);if(path.dataset.signature!==signature){path.dataset.signature=signature;const parts=[];for(let i=0;i<=160;i++){const sec=cycle*2*i/160;parts.push((i?'L':'M')+px(sec).toFixed(2)+' '+py(tempoPoint(sec,config||getConfig(),startPhase.value).value).toFixed(2))}
 path.setAttribute('d',parts.join(' '));line.setAttribute('d',parts.join(' '))}const pos=t%(cycle*2);ball.setAttribute('cx',px(pos));ball.setAttribute('cy',py(p.value));const n=Math.min(limit||Number(target.value)||0,p.rep);reps.textContent=n+' repetições guiadas';const phase=({con:'Concêntrica',ecc:'Excêntrica',top:'Pausa contraída',bottom:'Pausa alongada'})[p.phase];if(phase!==phaseBefore){phaseBefore=phase;status.textContent=phase}return p}
 function pause(message='Pausado'){if(timer!==null){cancelAnimationFrame(timer);timer=null}status.textContent=message}
 function reset(){pause('Pronto para guiar o ritmo.');elapsed=0;started=false;config=null;limit=0;phaseBefore='';try{paint(0)}catch{}status.textContent='Pronto para guiar o ritmo.';reps.textContent='0 repetições guiadas'}
 function frame(ts){if(!details.isConnected||!details.open||details.closest('details:not([open])')||details.closest('[hidden]')||document.hidden){pause('Pausado ao sair do guia.');return}const gap=(ts-last)/1000;if(gap>1){pause('Pausado por interrupção da tela. Continue quando estiver pronto.');return}elapsed+=Math.max(0,gap);last=ts;const duration=(config.ecc+config.bottom+config.con+config.top)*limit;if(elapsed>=duration){elapsed=duration;paint(elapsed);pause('Guia concluído. Registre a execução real manualmente.');started=false;return}paint(elapsed);timer=requestAnimationFrame(frame)}
 btn(details,'Iniciar / continuar',()=>{if(timer!==null)return;if(!started){config=getConfig();limit=Number(target.value);if(!target.checkValidity()||!Number.isInteger(limit)||limit<1||limit>100)throw Error('Informe repetições de 1 a 100.');elapsed=0;started=true}onStart?.();last=performance.now();timer=requestAnimationFrame(frame)});
 btn(details,'Pausar',()=>pause());btn(details,'Reiniciar',reset);for(const f of [...Object.values(fields),target,startPhase])f.onchange=reset;details.addEventListener('toggle',()=>{if(!details.open)pause()});
 el('small','A bolinha é um metrônomo visual, não um sensor. Não mede amplitude, velocidade real, técnica ou repetições executadas; nenhuma série é concluída automaticamente. Use apenas quando seguro visualizar a tela.',details);reset();return {details,pause,reset}
}

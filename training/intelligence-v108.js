/* Gym Club 10.8 — consolidated, read-only decision support. */
import {composition,MEASURES,comparison} from './assessment-v102.js?v=1060';
import {buildReport} from './anam-report-v104.js?v=1060';
const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const fmt=(v,d=1)=>num(v)===null?'—':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:d});
const day=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
const date=d=>String(d).slice(0,10).split('-').reverse().join('/');
const valid=x=>x&&x.kind!=='cardio'&&(!x.seriesType||x.seriesType==='valid')&&num(x.kg)!==null&&Number(x.kg)>=0&&num(x.reps)!==null&&Number(x.reps)>0;
const key=x=>x.exercise_id||x.name;
export function exerciseHistory(sessions,id){return sessions.map(r=>{const sets=(r.sets||[]).filter(x=>valid(x)&&key(x)===id);if(!sets.length)return null;return {date:day(r.performed_at),load:Math.max(...sets.map(x=>+x.kg)),sets:sets.length,reps:sets.reduce((a,x)=>a+Number(x.reps),0),volume:sets.reduce((a,x)=>a+x.kg*x.reps,0),detail:sets.map(x=>fmt(x.kg)+' kg × '+x.reps+(x.rir==null?'':' · RIR '+x.rir)).join(' / ')}}).filter(Boolean).reverse()}
export function reviewSignals(sessions,cycles,asOf=new Date()){
 const weekly=cycles.filter(r=>r.kind==='weekly'&&r.submitted_at&&r.period_end<=day(asOf)).sort((a,b)=>b.period_end.localeCompare(a.period_end));
 const last=weekly[0],prev=weekly[1],a=last?.answers||{},b=prev?.answers||{},signals=[];
 if(last&&a.pain==='Sim')signals.push({level:2,title:'Dor relatada',detail:'Check-in de '+date(last.period_end)+'. Investigue antes de progredir; se houver sintomas intensos ou agudos, oriente avaliação adequada.'});
 if(last&&prev)for(const [k,n] of [['sleep','Sono'],['energy','Disposição'],['recovery','Recuperação']]){const x=num(a[k]),y=num(b[k]);if(x!==null&&y!==null&&x<=y-2)signals.push({level:1,title:n+' em queda',detail:fmt(y)+' → '+fmt(x)+'/10. Critério operacional: queda de 2 pontos ou mais, não corte clínico.'})}
 if(last&&num(a.planned)>0&&num(a.done)!==null&&+a.done<+a.planned)signals.push({level:1,title:'Dias de treino abaixo do planejado',detail:a.done+' de '+a.planned+' dias autorrelatados. Investigue barreiras.'});
 if(cycles.some(r=>!r.submitted_at&&r.period_end<day(asOf)))signals.push({level:1,title:'Acompanhamento pendente',detail:'Há formulário de período encerrado ainda sem resposta.'});
 const recent=sessions.filter(r=>Date.parse(r.performed_at)>=+asOf-7*86400000&&Date.parse(r.performed_at)<=+asOf);
 if(!recent.length)signals.push({level:1,title:'Sem sessão registrada nos últimos 7 dias',detail:'Pode ser descanso, férias ou treino não registrado. Não presumir ausência.'});
 // Compare comparable work sets, not warm-ups or changes in exercise.
 const byExercise=new Map();
 for(const session of sessions){if(!Number.isFinite(Date.parse(session.performed_at))||Date.parse(session.performed_at)>+asOf||Date.parse(session.performed_at)<+asOf-56*86400000)continue;
  const groups=new Map();for(const x of (session.sets||[]).filter(x=>valid(x)&&!x.extra&&+x.kg>0)){const id=key(x);if(!id)continue;const k=String(id)+':'+x.reps+':'+(x.rir??'?');if(!groups.has(k))groups.set(k,{name:x.name||String(id),load:+x.kg});else groups.get(k).load=Math.max(groups.get(k).load,+x.kg)}
  for(const [k,v] of groups){if(!byExercise.has(k))byExercise.set(k,[]);byExercise.get(k).push({...v,date:day(session.performed_at)})}
 }
 let flags=0;
 for(const points of byExercise.values()){if(flags>=5)break;const p=[...new Map(points.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[x.date,x])).values()];if(p.length<3)continue;const end=p.slice(-3),latest=end[2],before=Math.max(end[0].load,end[1].load);
  if(latest.load<=before*.9){signals.push({level:1,title:latest.name+' · redução de carga',detail:'Carga em séries com mesmas repetições e RIR caiu pelo menos 10%. Confira técnica, equipamento e recuperação; não prova fadiga.'});flags++}
  else if(p.length>=4&&p.slice(-4).every(v=>v.load===latest.load)){signals.push({level:1,title:latest.name+' · carga estável',detail:'Quatro datas comparáveis sem alteração de carga. Verifique objetivo do bloco e progressão de repetições; não é diagnóstico de estagnação.'});flags++}
 }
 if(last&&[a.sleep,a.energy,a.recovery].filter(x=>num(x)!==null&&+x<=4).length>=2)signals.push({level:1,title:'Revisar recuperação e bloco',detail:'Dois ou mais indicadores autorrelatados ≤4/10. Considere revisar estímulo, descanso ou deload individualmente, sem alterar automaticamente o treino.'});
 return signals.sort((a,b)=>b.level-a.level);
}
export function sessionCompare(r){const actual=(r.sets||[]).filter(valid).length;const p=num(r.performance?.prescribedValidSets);return {actual,planned:p!==null&&p>=0?p:null}}
function chart(p,rows,series,el,range=null){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 340 150');svg.setAttribute('role','img');svg.setAttribute('aria-label','Histórico: '+series.map(s=>s[1]).join(', '));svg.classList.add('gc-intel-chart');p.append(svg);
 const node=(t,attrs,txt)=>{const n=document.createElementNS(ns,t);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!=null)n.textContent=txt;svg.append(n);return n};
 const vals=rows.flatMap(r=>series.map(s=>num(r[s[0]]))).filter(v=>v!==null);if(!vals.length){svg.remove();el('p','Sem dados registrados.',p);return}
 const lo=range?range[0]:Math.max(0,Math.min(...vals)-Math.max(.5,(Math.max(...vals)-Math.min(...vals))*.15)),hi=range?range[1]:Math.max(lo+1,Math.max(...vals)+Math.max(.5,(Math.max(...vals)-Math.min(...vals))*.15));
 const times=rows.map(r=>Date.parse(r.date+'T12:00:00Z')),t0=Math.min(...times),t1=Math.max(...times);
 const x=i=>t1===t0?185:44+276*(times[i]-t0)/(t1-t0),y=v=>120-98*(v-lo)/(hi-lo);
 for(let i=0;i<4;i++){let v=lo+(hi-lo)*i/3;node('line',{x1:44,x2:320,y1:y(v),y2:y(v),stroke:'currentColor','stroke-opacity':'.15'});node('text',{x:39,y:y(v)+3,'text-anchor':'end','font-size':9,fill:'currentColor'},fmt(v,2))}
 const colors=['#a75e70','#c7a879','#438c9e'];series.forEach((s,j)=>{let line=[];const flush=()=>{if(line.length>1)node('polyline',{points:line.join(' '),fill:'none',stroke:colors[j%3],'stroke-width':2.5});line=[]};rows.forEach((r,i)=>{let v=num(r[s[0]]);if(v===null){flush();return}line.push(x(i)+','+y(v));const dot=node('circle',{cx:x(i),cy:y(v),r:3.5,fill:colors[j%3]});const title=document.createElementNS(ns,'title');title.textContent=date(r.date)+' · '+s[1]+' '+fmt(v,2);dot.append(title)});flush()});
 for(const i of [...new Set([0,rows.length-1])])node('text',{x:x(i),y:140,'font-size':10,'text-anchor':'middle',fill:'currentColor'},date(rows[i].date).slice(0,5));const legend=el('div',null,p);legend.className='gc-intel-legend';series.forEach((s,j)=>{const n=el('span',s[1],legend);n.style.borderLeft='4px solid '+colors[j%3]})
}
function metric(p,el,items){let grid=el('div',null,p);grid.className='gc-cycle-stats';for(const [n,v] of items){let c=el('div',null,grid);el('strong',String(v),c);el('small',n,c)}}
export async function intelligencePage({db,run,el,btn,sel,field,sec,user,coach,people,selected,show}){
 const s=sec(coach?'Gym Club Intelligence':'Minha evolução integrada');el('p','Avaliação, treinamento e recuperação em um só lugar. Sugestões para revisão humana; nenhuma ficha é alterada automaticamente.',s);
 let seq=0;
 const pick=coach?sel(s,'Aluno',[['','Visão geral'],...people.map(p=>[p.id,p.name])]):null;if(pick&&people.some(p=>p.id===selected))pick.value=selected;
 const range=sel(s,'Período do acompanhamento',[['30','Últimos 30 dias'],['90','Últimos 90 dias'],['180','Últimos 180 dias']]);range.value='30';const area=el('div',null,s);
 async function load(){
  let token=++seq,id=coach?pick.value:user.id;area.replaceChildren();el('p','Carregando dados…',area);
  const period=Number(range.value);const since=new Date(Date.now()-period*86400000).toISOString();
  if(!id){
   const [sessions,cycles]=await Promise.all([run(db.from('gr6_sessions').select('athlete,performed_at').gte('performed_at',new Date(Date.now()-7*86400000).toISOString()).limit(1000)),run(db.from('gc_cycle_checkins').select('athlete,kind,period_end,submitted_at,reviewed_at,answers').gte('period_end',since.slice(0,10)).order('period_end',{ascending:false}).limit(1000))]);
   if(token!==seq||!s.isConnected)return;area.replaceChildren();el('h3','Prioridades da equipe',area);el('small','Sessões dos últimos 7 dias e check-ins do período escolhido. Sem diagnóstico. Até 1.000 registros por fonte.',area);
   const summaries=people.map(p=>({p,signals:reviewSignals(sessions.filter(r=>r.athlete===p.id),cycles.filter(r=>r.athlete===p.id))})).sort((a,b)=>(b.signals[0]?.level||0)-(a.signals[0]?.level||0)||b.signals.length-a.signals.length);
   metric(area,el,[['Dor relatada',summaries.filter(x=>x.signals.some(v=>v.level===2)).length],['Outras revisões',summaries.filter(x=>x.signals.length&&!x.signals.some(v=>v.level===2)).length],['Sem sinal pelas regras',summaries.filter(x=>!x.signals.length).length]]);
   for(const {p,signals} of summaries){const c=el('article',null,area);el('h3',p.name,c);for(const sig of signals){const n=el('p',sig.title+' — '+sig.detail,c);n.className=sig.level===2?'gc-intel-priority':'gc-intel-review'}if(!signals.length)el('p','Nenhum sinal pelas regras atuais; não indica ausência de problemas.',c);btn(c,'Abrir acompanhamento',()=>{pick.value=p.id;return load()})}return
  }
  const [assess,anam,sessions,cycles]=await Promise.all([
   run(db.from('gc_assessments').select('id,assessed_on,created_at,protocol,age,weight,height,measures,folds').eq('athlete',id).order('assessed_on',{ascending:true}).order('created_at',{ascending:true}).limit(1000)),
   run(db.from('gr6_anamneses').select('created_at,answers').eq('athlete',id).order('created_at',{ascending:false}).limit(1)),
   run(db.from('gr6_sessions').select('id,performed_at,sets,performance').eq('athlete',id).gte('performed_at',since).order('performed_at',{ascending:false}).limit(1000)),
   run(db.from('gc_cycle_checkins').select('kind,period_end,submitted_at,reviewed_at,answers').eq('athlete',id).gte('period_end',since.slice(0,10)).order('period_end',{ascending:false}).limit(1000))
  ]);
  if(token!==seq||!s.isConnected)return;area.replaceChildren();const name=coach?people.find(p=>p.id===id)?.name||'Aluno':'Minha evolução';el('h3',name,area);if([assess,sessions,cycles].some(x=>x.length>=1000)){el('p','Limite de registros atingido. Reduza o período; relatório e indicadores não serão calculados com dados truncados.',area);return;}const quick=el('div',null,area);quick.className='actions';for(const [label,target] of [['Comparar fotos e medidas','Avaliação'],['Check-ins','Acompanhamento'],['Plano alimentar','Nutrição'],...(coach?[['Revisar prescrição','Prescrição'],['Periodização','Periodização']]:[])])btn(quick,label,()=>show(target,'Todos',id));
  const signals=reviewSignals(sessions,cycles);const priority=el('article',null,area);el('h3','Prioridades de revisão',priority);for(const sig of signals){let n=el('p',sig.title+' — '+sig.detail,priority);n.className=sig.level===2?'gc-intel-priority':'gc-intel-review'}if(!signals.length)el('p','Nenhum sinal pelas regras atuais.',priority);
  const body=el('article',null,area);el('h3','EM Evolution · avaliação e anamnese',body);
  let latest=assess.at(-1),initial=assess[0],ar=anam[0]?buildReport(anam[0].answers):null;
  if(ar){el('small','Anamnese autorrelatada · '+date(day(anam[0].created_at)),body);metric(body,el,[['Peso',fmt(ar.w)+' kg'],['Cintura',fmt(ar.waist)+' cm'],['RCA',ar.waist!=null&&ar.h>0?fmt(ar.waist/ar.h,2):'—']]);if(ar.symptomReview)el('p','Resposta de segurança da anamnese precisa de revisão.',body)}
  if(latest){const c=composition(latest);el('small','Avaliação medida · '+date(latest.assessed_on)+' (não misturada à anamnese)',body);metric(body,el,[['Peso',fmt(c.weight)+' kg'],['Gordura estimada',fmt(c.fat)+'%'],['Massa gorda',fmt(c.fatMass)+' kg'],['Massa livre de gordura',fmt(c.lean)+' kg']]);const map=el('details',null,body);el('summary','Mapa de medidas corporais',map);bodyMap(map,latest,el);const chosen=sel(body,'Indicador de evolução',[['weight','Peso (kg)'],['waist','Cintura (cm)'],['fat','Gordura estimada (%)']]);const trends=el('div',null,body);function draw(){trends.replaceChildren();const rr=assess.map(r=>({date:r.assessed_on,weight:r.weight,waist:r.measures?.[2],fat:r.protocol===latest.protocol?composition(r).fat:null}));chart(trends,rr,[[chosen.value,chosen.options[chosen.selectedIndex].textContent]],el);if(assess.length>1){const m=comparison(initial,latest).find(m=>m.key===(chosen.value==='waist'?'m2':chosen.value));if(m?.delta!=null)el('p','Variação inicial → atual: '+(m.delta>0?'+':'')+fmt(m.delta,2)+' '+(m.unit==='%'?'p.p.':m.unit),trends)}}chosen.onchange=draw;draw();btn(body,'Abrir avaliação física',()=>show('Avaliação','Todos',id))}else el('p','Nenhuma avaliação física medida registrada.',body);
  btn(body,'Abrir anamnese',()=>show('Anamnese','Todos',id));
  const train=el('article',null,area);el('h3','EM Performance · últimos '+period+' dias',train);const exercises=new Map();for(const r of sessions)for(const x of r.sets||[])if(valid(x)&&key(x))exercises.set(key(x),x.name||String(key(x)));
  if(exercises.size){const select=sel(train,'Exercício',[...exercises].sort((a,b)=>a[1].localeCompare(b[1])));const graph=el('div',null,train);function draw(){graph.replaceChildren();const rows=exerciseHistory(sessions,select.value),last=rows.at(-1),prev=rows.at(-2);metric(graph,el,[['Última maior carga',fmt(last.load)+' kg'],['Séries válidas',last.sets],['Volume externo',fmt(last.volume)+' kg']]);chart(graph,rows,[['load','Maior carga registrada (kg)']],el);if(prev&&prev.load>0)el('p','Última sessão vs anterior: '+fmt((last.load/prev.load-1)*100)+'% de variação na maior carga. Compare repetições, RIR e técnica antes de progredir.',graph);const d=el('details',null,graph);el('summary','Histórico de séries',d);for(const r of rows.slice().reverse())el('p',date(r.date)+' · '+r.detail,d)}select.onchange=draw;draw()}else el('p','Nenhuma série válida registrada nesse período.',train);
  const latestSessions=sessions.slice(0,10);const adherence=el('details',null,train);el('summary','Séries prescritas × realizadas (10 sessões recentes)',adherence);for(const r of latestSessions){const c=sessionCompare(r);el('p',date(day(r.performed_at))+' · '+c.actual+' realizadas / '+(c.planned===null?'prescrição histórica não registrada':c.planned+' previstas'),adherence)}el('small','Somente sessões com snapshot da prescrição permitem comparação. Séries extras contam no realizado; cardio não entra.',adherence);
  const recovery=el('article',null,area);el('h3','EM Performance · recuperação autorrelatada',recovery);const week=cycles.filter(r=>r.kind==='weekly'&&r.submitted_at).reverse().map(r=>({date:r.period_end,sleep:r.answers?.sleep,energy:r.answers?.energy,recovery:r.answers?.recovery}));chart(recovery,week,[['sleep','Sono'],['energy','Disposição'],['recovery','Recuperação']],el,[0,10]);el('small','Notas subjetivas, sem corte clínico. Compare a evolução individual.',recovery);btn(recovery,'Abrir check-ins',()=>show('Acompanhamento'));
  if(coach){const report=el('article',null,area);el('h3','EM Reports · relatório integrado (PDF)',report);el('small','Inclui avaliação, treino e recuperação do período escolhido. Fotografias e dados alimentares privados não são incluídos neste PDF.',report);const sign=field(report,'Nome do profissional','text'),cref=field(report,'CREF (opcional)','text'),note=field(report,'Parecer e próximos passos','text');const consent=el('label',null,report),ok=el('input',null,consent);ok.type='checkbox';ok.style.width='auto';consent.append(' Revisei os dados e posso compartilhar com este aluno.');btn(report,'Baixar PDF integrado',async()=>{if(!ok.checked||!sign.value.trim())throw Error('Confirme a revisão e informe seu nome.');await exportPDF({name,latest,initial,ar,anam:anam[0],sessions,cycles,signals,period,sign:sign.value,cref:cref.value,note:note.value})})}
 }
 if(pick)pick.onchange=()=>load().catch(e=>alert(e.message));range.onchange=()=>load().catch(e=>alert(e.message));await load();
}
function bodyMap(p,r,el){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 240');svg.classList.add('gc-intel-chart');svg.setAttribute('role','img');svg.setAttribute('aria-label','Mapa esquemático das medidas corporais');p.append(svg);
 function n(t,a,txt){const v=document.createElementNS(ns,t);for(const [k,x] of Object.entries(a))v.setAttribute(k,x);if(txt!=null)v.textContent=txt;svg.append(v)}
 n('circle',{cx:150,cy:21,r:13,fill:'#a75e70'});n('path',{d:'M150 42 L150 122 M150 45 L113 83 L102 112 M150 45 L187 83 L198 112 M150 122 L127 170 L120 220 M150 122 L173 170 L180 220',stroke:'#a75e70','stroke-width':17,'stroke-linecap':'round',fill:'none'});
 for(const [i,y,left] of [[0,47,true],[1,62,false],[2,91,true],[3,103,false],[4,122,true],[5,77,true],[6,77,false],[7,112,true],[8,112,false],[9,152,true],[10,152,false],[11,195,true],[12,195,false]]){let x=left?70:230;let start=left?138:162;if([5,7,9,11].includes(i))start=116;if([6,8,10,12].includes(i))start=184;n('line',{x1:start,x2:x,y1:y,y2:y,stroke:'#c7a879','stroke-width':1.5});n('text',{x:left?5:295,y:y-2,'text-anchor':left?'start':'end','font-size':9,fill:'currentColor'},fmt(r.measures?.[i])+(r.measures?.[i]!=null?' cm':''))}
 el('small','Esquema frontal, lado direito do aluno à esquerda da figura. Consulte os valores por região abaixo.',p);for(let i=0;i<MEASURES.length;i++)el('p',MEASURES[i]+': '+fmt(r.measures?.[i])+' cm',p)
}
async function exportPDF({name,latest,initial,ar,anam,sessions,cycles,signals,period,sign,cref,note}){
 const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');const pdf=new jsPDF({compress:true});let y;
 function header(){pdf.setFillColor(81,35,46);pdf.rect(0,0,210,25,'F');pdf.setFont('helvetica','bold');pdf.setTextColor(255);pdf.setFontSize(15);pdf.text('EM SQUAD | GYM CLUB',14,16);y=36}
 function line(t,size=10,bold=false){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);for(const l of pdf.splitTextToSize(String(t),181)){if(y>275){pdf.addPage();header();pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size)}pdf.setTextColor(35,31,32);pdf.text(l,14,y);y+=size*.43+2}}
 header();line('Relatório integrado de evolução',17,true);line(name+' · '+date(day(new Date())),12,true);
 if(ar){line('Anamnese autorrelatada · '+date(day(anam.created_at)),12,true);line('Objetivo: '+ar.goal);for(const c of ar.cards)line(c.name+': '+c.value+' | '+c.status,9)}
 if(latest){line('Avaliação física medida · '+date(latest.assessed_on),12,true);for(const m of comparison(initial,latest))line(m.name+': '+fmt(m.y,2)+' '+m.unit+(initial.id!==latest.id&&m.delta!==null?' | variação '+(m.delta>0?'+':'')+fmt(m.delta,2)+' '+(m.unit==='%'?'p.p.':m.unit):''),9)}
 line('Treinamento · últimos '+period+' dias',12,true);line(sessions.length+' sessões registradas; '+sessions.reduce((n,r)=>n+(r.sets||[]).filter(valid).length,0)+' séries válidas. Registros não comprovam toda a atividade realizada.');
 const week=cycles.find(r=>r.kind==='weekly'&&r.submitted_at);if(week){line('Último acompanhamento semanal · '+date(week.period_end),12,true);line('Dias treinados: '+week.answers.done+' de '+week.answers.planned+' | Sono '+week.answers.sleep+'/10 | Disposição '+week.answers.energy+'/10 | Recuperação '+week.answers.recovery+'/10')}
 line('Prioridades para revisão',12,true);for(const sig of signals)line(sig.title+': '+sig.detail);if(!signals.length)line('Nenhum sinal pelas regras utilizadas.');
 line('Parecer profissional',12,true);line(note||'Sem parecer adicional.');line(sign+(cref?' | CREF '+cref:''),11,true);line('Indicadores de triagem e autorrelato. Não é diagnóstico. Estimativas de composição corporal por Jackson/Pollock e Siri; massa livre de gordura não é massa muscular. Não inclui fotos. Documento individual e confidencial.',9);
 const pages=pdf.getNumberOfPages();for(let i=1;i<=pages;i++){pdf.setPage(i);pdf.setFontSize(8);pdf.setTextColor(91,80,84);pdf.text('GYM CLUB | Confidencial',14,288);pdf.text(i+' / '+pages,196,288,{align:'right'})}pdf.save('Gym-Club-evolucao-integrada.pdf')
}

import {currentPlans,currentItems} from './current-workout-v188.js?v=18900';
import {clubToday} from './periodization-v110.js?v=15700';
import {sequencePreference,nextSequence} from './gc-upgrades-v150.js?v=15000';
import {renderExerciseTrend,renderTempoGuide,parseTempo} from './personal-tempo-v241.js?v=18700';
import {renderStudentWorkout} from './student-workout-v187.js?v=18900';
import {watchDrafts,readLocal,draftKey} from './session-drafts.js?v=18900';
import {seriesPlan} from './series-v12.js?v=1200';
const day=t=>new Date(t).toLocaleDateString('sv-SE'), now=()=>day(Date.now())
const date=t=>new Date(t).toLocaleDateString('pt-BR')
const fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:1})
const labels=['Sono','Disposição','Recuperação muscular','Bem-estar','Motivação']
const key=x=>x.exercise_id||x.name
const valid=x=>x.kind!=='cardio'&&(!x.seriesType||x.seriesType==='valid')
function total(rows){
 const sets=rows.flatMap(r=>r.sets).filter(valid)
 return {volume:sets.reduce((a,x)=>a+x.kg*x.reps,0),reps:sets.reduce((a,x)=>a+Number(x.reps),0),sets:sets.length,days:new Set(rows.map(r=>day(r.performed_at))).size}
}
function target(x,history){
 const last=history.map(r=>(r.sets||[]).filter(y=>valid(y)&&key(y)===key(x)&&!y.extra)).find(a=>a.length)
 if(!last)return ''
 const prior=last.map(y=>fmt(+y.kg)+' × '+y.reps).join(' / ')
 if(x.seriesPlan?.length){const ideas=[];for(let i=0;i<x.sets;i++){const p=seriesPlan(x,i);if(p.seriesType!=='valid')continue;const y=last.find(y=>y.series===i+1);const range=String(p.reps).match(/^(\d+)(?:\s*[-–a]\s*(\d+))?$/);if(!y||!range||y.rir==null||p.rir==null||+y.rir<+p.rir)continue;const cap=+(range[2]||range[1]);if(y.reps>=cap)ideas.push('Série '+(i+1)+': avaliar menor incremento de carga');else if(y.reps>=+range[1])ideas.push('Série '+(i+1)+': avaliar mais uma repetição')};return 'Anterior (kg × reps) · '+prior+' — '+(ideas.join('; ')||'Revisar execução e esforço.')+' Confirme com o treinador.'}
 if(!valid(x))return ''
 const range=String(x.reps).match(/^(\d+)(?:\s*[-–a]\s*(\d+))?$/)
 let idea='Revisar execução e esforço antes de progredir.'
 if(range&&last.length===+x.sets&&last.every(y=>y.rir!=null&&x.rir!=null&&+y.rir>=+x.rir&&y.reps>=+range[1])){
 const cap=+(range[2]||range[1]);idea=last.every(y=>y.reps>=cap)?'Avaliar o menor incremento de carga disponível.':'Tentar mais uma repetição em uma série abaixo de '+cap+', mantendo a carga.'
 }
 return 'Anterior (kg × reps) · '+prior+' — '+idea+' Confirmar técnica e disposição com o treinador.'
}
function angle([a,b,c]){
 if(!c)return null
 const u=Math.atan2(a.y-b.y,a.x-b.x),v=Math.atan2(c.y-b.y,c.x-b.x)
 return Math.round(Math.acos(Math.cos(u-v))*180/Math.PI)
}
export function performanceClub({modality,startImmediately=false,el,btn,field,sel,sec,run,db,main,coach,user,plans,people,ex,execute,show,showVideo,hasVideo,onRoute=()=>{}}){
 let startPending=startImmediately;
 const bucket=db.storage.from('gc-private')
 const box=(p,c,t='',tag='div')=>{let n=el(tag,t,p);n.className=c;return n}
 const group=(p,t)=>{let n=el('details',null,p);el('summary',t,n);return n}
 const action=(p,t,f)=>{let n=btn(p,t,f);n.className='go';return n}
 const signed=async path=>(await run(bucket.createSignedUrl(path,1800))).signedUrl
 async function open(id=coach?'':user.id,plan,letter,month=now().slice(0,7)){
 onRoute({id,plan,letter,month});main.replaceChildren();window.scrollTo(0,0)
 const s=sec(coach?(modality==='personal'?'Personal':'Consultoria'):'Meu treino');s.className='gc gc-focused';if(!coach)s.classList.add('gc187-student-preview')
 const hero=box(s,'lead')
 hero.classList.add('gc-modality-header')
 const personal=modality==='personal'
 if(coach)el('h3',personal?'Central de treino presencial':'Acompanhamento online',hero);else hero.hidden=true
 const types=startPending?(coach?people.filter(p=>p.id===id&&p.modality).map(p=>({athlete:p.id,modality:p.modality})):[]):await run(db.from('gc_attendance').select('athlete,modality')).catch(e=>{if(coach)throw e;return []})
 if(!s.isConnected)return
 const assigned=new Map(types.map(t=>[t.athlete,t.modality]))
 if(coach&&!startPending){
 const eligible=people.filter(p=>assigned.get(p.id)===modality)
 if(id&&!eligible.some(p=>p.id===id))id=''
 if(!eligible.length){
 el('p',personal?'Nenhum aluno classificado como Personal.':'Nenhum aluno classificado como Consultoria.',hero)
 btn(hero,'Classificar alunos',()=>show('Alunos','Sem modalidade'))
 return
 }
 let pick=sel(hero,'Aluno',[['','Selecione o aluno'],...eligible.map(p=>[p.id,p.name])]);pick.classList.add('gc-athlete-select')
 pick.value=id;pick.onchange=()=>open(pick.value).catch(e=>alert(e.message))
 if(!id)return
 }
 const mine=plans.filter(p=>p.athlete===id)
 const optional=(q,fallback)=>{const read=run(q).catch(e=>{if(coach&&!startPending)throw e;return fallback});if(!startPending)return read;return new Promise(resolve=>{const timeout=setTimeout(()=>resolve(fallback),4000);read.then(value=>{clearTimeout(timeout);resolve(value)},()=>{clearTimeout(timeout);resolve(fallback)})})};
 const [historyRead,events,evals,profile]=await Promise.all([
 optional(db.from('gr6_sessions').select('*').eq('athlete',id).order('performed_at',{ascending:false}),null),
 optional(db.from('gc_followup').select('*').eq('athlete',id).order('created_at',{ascending:false}),[]),
 startPending?Promise.resolve([]):optional(db.from('gr6_anamneses').select('created_at,answers').eq('athlete',id).order('created_at',{ascending:false}),[]),
 startPending?Promise.resolve(people.find(p=>p.id===id)||null):optional(db.from('profiles').select('name,avatar_url').eq('id',id).maybeSingle(),null)])
 const history=historyRead||[]
 if(!s.isConnected)return
 const again=()=>open(id,plan,letter,month)
 const save=(kind,payload)=>run(db.from('gc_followup').insert({athlete:id,kind,payload}))
 const list=k=>events.filter(e=>e.kind===k)
 const check=list('check').find(e=>day(e.created_at)===now())?.payload
 const name=profile?.name||'Aluno'
 el('p',name+' · '+(history.length?'Última sessão em '+date(history[0].performed_at):'Primeira sessão por registrar'),hero)
 watchDrafts({db,athlete:id,author:user.id,parent:s,el})
 const ch=group(s,check?'Disposição · registrada':'Registrar disposição de hoje')
 ch.open=false
 const scores=labels.map((t,i)=>Number(check?.scores?.[i])||0)
 labels.forEach((t,i)=>{
 let row=box(ch,'stars');el('span',t,row);let stars=el('div',null,row)
 function paint(){[...stars.children].forEach((b,j)=>{b.classList.toggle('lit',j<scores[i]);b.setAttribute('aria-pressed',j+1===scores[i])})}
 for(let j=1;j<=5;j++)btn(stars,'★',()=>{scores[i]=j;paint()}).setAttribute('aria-label',t+' '+j+' de 5')
 paint()
 })
 let context=field(ch,'O que precisamos ajustar hoje?','text',check?.context||'')
 action(ch,'Salvar disposição',async()=>{if(scores.includes(0))throw Error('Avalie os cinco itens.');await save('check',{scores,context:context.value});return open(id,plan,letter,month)})
 if(check?.scores?.length===5)el('p',labels.map((l,i)=>l+' '+check.scores[i]+'/5').join(' · ')+' — '+(check.context||'')+(check.scores.some(v=>v<=2)?' Converse sobre os itens baixos antes de iniciar.':''),s)
 let start=box(s,'lead');start.classList.add('gc-today');if(coach){el('h3','Treino do dia',start);s.insertBefore(start,ch)}else s.insertBefore(start,hero)
 const resolvedMode=assigned.get(id)||(!coach?modality:undefined);const mode=resolvedMode==='personal'?'Presencial':resolvedMode==='consultoria'?'Online':'Sem modalidade'
 if(coach)el('p','Atendimento · '+mode,start)
 const daily=list('review').find(r=>r.payload.forDay===now())?.payload
 const goal=coach?field(start,'Objetivo do dia','text',daily?.goal||''):{value:daily?.goal||''}
 if(coach)btn(start,'Enviar objetivo do dia',async()=>{
 if(!goal.value.trim())throw Error('Escreva a orientação de hoje.')
 await save('review',{forDay:now(),goal:goal.value});el('p','Objetivo disponível na próxima abertura pelo aluno.',start)
 })
 if(daily)el('p','Orientação do treinador · '+daily.goal,start)
 if(startPending){startPending=false;if((coach?!people.some(p=>p.id===id):id!==user.id)||!currentPlans(mine,id,clubToday()).some(p=>p.id===plan?.id)||!currentItems(plan,clubToday()).some(x=>x.day===letter))throw Error('Treino não disponível nesta ficha.');return execute(plan,letter,{id,history,name,open:()=>coach?show('Aluno','Treinos',id):show('Treinar','Ficha'),switchDay:(other,d)=>performanceClub({modality,startImmediately:true,el,btn,field,sel,sec,run,db,main,coach,user,plans,people,ex,execute,show,showVideo,hasVideo,onRoute})(id,other,d,month),availablePlans:currentPlans(mine,id,clubToday()).filter(p=>currentItems(p,clubToday()).length),media:parent=>media(parent),data:{mode,goal:goal.value,day:letter,check:check||null},historyAvailable:historyRead!==null})}
 const conversation=group(start,'Orientações e correções')
 if(coach){
 const feedback=field(conversation,'Feedback técnico')
 btn(conversation,'Enviar feedback',async()=>{if(!feedback.value.trim())throw Error('Escreva o feedback.');await save('review',{feedback:feedback.value});el('p','Enviado · '+feedback.value,conversation);feedback.value=''})
 }
 for(let f of list('review').filter(r=>r.payload.feedback))el('p',date(f.created_at)+' · '+f.payload.feedback,conversation)
 if(!coach&&!list('review').some(r=>r.payload.feedback))el('p','As orientações do treinador aparecerão aqui.',conversation)

 const available=plan?[plan]:mine.filter(p=>p.starts<=now()&&p.ends>=now())
 if(coach&&!plan&&available.length){let schedule=box(start,'weekly-session');let wp=available[0],today=new Date(),offset=(today.getDay()+6)%7;let monday=new Date(today);monday.setDate(today.getDate()-offset);let agenda=wp.days[0]?.week||[];for(let i=0;i<7;i++){let dateOf=new Date(monday);dateOf.setDate(monday.getDate()+i);let d=agenda[i];let b=btn(schedule,['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]+' '+dateOf.getDate()+' · '+(d||'—'),()=>open(id,wp,d,month));if(!d||d==='Descanso')b.disabled=true;if(i===offset)b.setAttribute('aria-current','date')}}

 const personalGuides=[];let count=0;
 if(!coach){
  for(const p of available){
   const items=p.days.filter(x=>!x.phaseStart||(x.phaseStart<=now()&&x.phaseEnd>=now()));
   const scheduled=p.days.find(x=>Array.isArray(x.week))?.week?.[(new Date().getDay()+6)%7];
   const todayLetter=sequencePreference(user.id)?nextSequence(p,history):scheduled;
   count+=renderStudentWorkout(start,{el,btn,sel,plan:p,items,initialDay:letter,todayLetter,history,catalog:ex,hasDraft:d=>!!readLocal(draftKey(user.id,id,p.id,d)),showVideo,hasVideo,onStart:d=>{
    if(!check&&!confirm('Iniciar sem registrar a disposição de hoje?'))return;
    return execute(p,d,{id,history,name,open:()=>open(id,p,d,month),media:parent=>media(parent),data:{mode,goal:goal.value,day:d,check:check||null}})
   }});
  }
  start.append(conversation);
 }else for(let p of available){
 const items=p.days.filter(x=>!x.phaseStart||(x.phaseStart<=now()&&x.phaseEnd>=now()))
 const calendarLetter=p.days.find(x=>Array.isArray(x.week))?.week?.[(new Date().getDay()+6)%7];const todayLetter=!coach&&!letter&&sequencePreference(user.id)?nextSequence(p,history):calendarLetter;const ordered=[...new Set(items.map(x=>x.day))].sort((a,b)=>Number(b===todayLetter)-Number(a===todayLetter));if(personal&&!letter&&(!todayLetter||todayLetter==='Descanso'||!ordered.includes(todayLetter)))el('small','Sem treino previsto para hoje nesta ficha. Você pode consultar os outros treinos.',start);
 for(let d of ordered){
 if(letter&&d!==letter)continue
 count++
 let a=group(start,p.title+' · Treino '+d);a.open=!!letter||(personal?d===todayLetter:count===1);if(personal&&d===todayLetter)el('strong',!coach&&sequencePreference(user.id)?'Próximo na sequência':'Previsto para hoje',a)
 const previous=history.find(r=>r.plan_id===p.id&&r.performance?.day===d);
 if(previous){let report=group(a,'Treino anterior · '+date(previous.performed_at));report.className='previous-workout';report.open=!personal;el('p',fmt(total([previous]).volume)+' kg de volume válido',report);for(let x of previous.sets||[])el('small',x.name+' · '+(x.kind==='cardio'?Math.round(x.seconds/60)+' min':x.reps+' reps × '+x.kg+' kg'),box(report,'history-line'));}

 for(let x of items.filter(x=>x.day===d)){
 el('h3',x.name,a);el('small',x.kind==='cardio'?'Cardio':x.sets+' × '+x.reps+' · RIR '+(x.rir??'—')+' '+target(x,history),a);if(personal&&x.kind!=='cardio'){renderExerciseTrend(a,{el,btn,sel,history,exercise:x});if(parseTempo(x.tempo)){let guide;guide=renderTempoGuide(a,{el,btn,field,sel,exercise:x,onStart:()=>{for(const other of personalGuides)if(other!==guide)other.pause()}});personalGuides.push(guide)}}
 }
 action(a,(readLocal(draftKey(user.id,id,p.id,d))?'Continuar treino ':'Iniciar treino ')+d,()=>{
 for(const guide of personalGuides)guide.pause();
 if(!check&&!confirm('Iniciar sem registrar a disposição de hoje?'))return
 return execute(p,d,{id,history,name,open:again,media:parent=>media(parent),data:{mode,goal:goal.value,day:d,check:check||null}})
 })
 }}
 if(!count){el('p','Nenhuma ficha ativa para hoje.',start);if(coach)btn(start,'Criar prescrição',()=>show('Prescrição','Todos',id))}
 function media(parent){
 const panel=group(parent,'Vídeos, fotos e correções')
 el('p','Use imagens autorizadas. Acesso restrito ao aluno e ao treinador. Até 50 MB por arquivo.',panel)
 const note=field(panel,'Exercício ou descrição')
 const library=el('div',null,panel)
 const files=events.filter(e=>['video','photo','audio'].includes(e.kind)&&e.payload.path?.startsWith(id+'/'))
 const consent=el('label',null,panel),ok=el('input',null,consent);ok.type='checkbox';ok.style.width='auto';consent.append(' Tenho autorização para enviar esta mídia.')
 async function upload(file,kind){
 if(!ok.checked)throw Error('Confirme a autorização de uso da mídia.')
 if(!file||file.size>52428800)throw Error('Selecione um arquivo de até 50 MB.')
 const path=id+'/'+crypto.randomUUID()
 await run(bucket.upload(path,file,{contentType:file.type}))
 try{await save(kind,{path,note:note.value})}catch(e){await bucket.remove([path]);throw e}
 const data=await run(db.from('gc_followup').select('*').eq('athlete',id).order('created_at',{ascending:false}))
 events.splice(0,events.length,...data);files.splice(0,files.length,...data.filter(e=>['video','photo','audio'].includes(e.kind)&&e.payload.path?.startsWith(id+'/')))
 draw();ok.checked=false;note.value=''
 }
 function uploader(kind,title,accept,capture){
 const input=el('input',null,panel);input.type='file';input.accept=accept;input.hidden=true
 if(capture)input.setAttribute('capture',capture)
 const b=btn(panel,title,()=>input.click())
 input.onchange=async()=>{if(!input.files.length)return;b.disabled=true;try{await upload(input.files[0],kind)}catch(e){alert(e.message)}finally{input.value='';b.disabled=false}}
 }
 uploader('video','Gravar série','video/*','environment');uploader('video','Enviar vídeo','video/*');uploader('photo','Foto de evolução','image/jpeg,image/png,image/webp')
 if(coach){
 uploader('audio','Enviar áudio','audio/*','user')
 if(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia){
 let recorder
 const record=btn(panel,'Gravar feedback',async()=>{
 if(recorder?.state==='recording'){recorder.stop();return}
 if(!ok.checked)throw Error('Confirme a autorização de uso da mídia.')
 const stream=await navigator.mediaDevices.getUserMedia({audio:true})
 const stop=()=>stream.getTracks().forEach(t=>t.stop())
 try{
 const chunks=[]
 recorder=new MediaRecorder(stream)
 recorder.ondataavailable=e=>chunks.push(e.data)
 recorder.onstop=async()=>{stop();clearInterval(watch);record.textContent='Gravar feedback'
 if(!panel.isConnected)return
 const file=new Blob(chunks,{type:recorder.mimeType.split(';')[0]})
 const player=el('audio',null,panel);player.controls=true;player.src=window.URL.createObjectURL(file)
 const clear=()=>{window.URL.revokeObjectURL(player.src);player.remove();send.remove();cancel.remove()}
 const send=btn(panel,'Enviar gravação',async()=>{await upload(file,'audio');clear()})
 const cancel=btn(panel,'Descartar',clear)
 }
 recorder.start();record.textContent='Parar gravação'
 const startTime=Date.now()
 const watch=setInterval(()=>{if((!panel.isConnected||!panel.open||Date.now()-startTime>120000)&&recorder.state==='recording')recorder.stop()},400)
 }catch(e){stop();throw e}
 })
 }
 }
 panel.append(library)
 function draw(){
 library.replaceChildren()
 const stage=el('div',null,library),pair=box(stage,'pair')
 const slots=[el('div',null,pair),el('div',null,pair)]
 async function display(f,index){
 const p=slots[index],src=await signed(f.payload.path);p.replaceChildren()
 el('small',f.payload.note||date(f.created_at),p)
 if(f.kind!=='video'){let m=el(f.kind==='photo'?'img':'audio',null,p);m.src=src;m.controls=true;return}
 const wrap=el('div',null,p);wrap.style.position='relative'
 const v=el('video',null,wrap);v.src=src;v.controls=true;v.playsInline=true
 const c=el('canvas',null,wrap);c.hidden=true;let points=[]
 const info=el('p','',p)
 function paint(){
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle='#e8d6b8';ctx.fillStyle='white';ctx.lineWidth=Math.max(3,c.width/160);ctx.beginPath()
 for(let pt of points){ctx.lineTo(pt.x,pt.y);ctx.fillRect(pt.x-5,pt.y-5,10,10)}ctx.stroke()
 info.textContent=points.length===3?'Ângulo 2D ≈ '+angle(points)+'°':'Toque em três pontos. O segundo é o vértice.'
 }
 function reset(){if(!v.videoWidth)throw Error('Aguarde o vídeo carregar.');v.pause();c.width=v.videoWidth;c.height=v.videoHeight;wrap.style.aspectRatio=c.width+'/'+c.height;v.style.maxHeight='none';points=[];c.hidden=false;paint()}
 c.onclick=e=>{if(points.length===3)points=[];points.push({x:e.offsetX*c.width/c.clientWidth,y:e.offsetY*c.height/c.clientHeight});paint()}
 btn(p,'0,5× / 1×',()=>{v.playbackRate=v.playbackRate===1?.5:1})
 btn(p,'Marcar ângulo',reset);btn(p,'Reproduzir',()=>{c.hidden=true;info.textContent='';return v.play()})
 if(coach)btn(p,'Salvar marcação',async()=>{if(points.length!==3||c.hidden)throw Error('Marque os três pontos.');const payload={path:f.payload.path,time:v.currentTime,points,note:note.value};await save('mark',payload);btn(p,'Ver '+angle(points)+'° · '+payload.note,()=>{reset();v.currentTime=payload.time;points=payload.points;paint()});info.textContent='Marcação salva · '+angle(points)+'°'})
 for(let m of list('mark').filter(m=>m.payload.path===f.payload.path))btn(p,'Ver '+angle(m.payload.points)+'° · '+(m.payload.note||''),()=>{reset();v.currentTime=m.payload.time;points=m.payload.points;paint()})
 }
 for(let f of files){
 const row=el('article',null,library);el('p',date(f.created_at)+' · '+({video:'Vídeo',audio:'Áudio',photo:'Foto'})[f.kind]+' · '+(f.payload.note||''),row)
 btn(row,'Abrir',()=>display(f,0));if(f.kind!=='audio')btn(row,'Comparar',()=>display(f,1))
 btn(row,'Excluir',async()=>{if(!confirm('Excluir esta mídia e suas marcações?'))return
 await run(bucket.remove([f.payload.path]));const ids=[f.id,...list('mark').filter(m=>m.payload.path===f.payload.path).map(m=>m.id)]
 await run(db.from('gc_followup').delete().in('id',ids));files.splice(files.indexOf(f),1);events.splice(0,events.length,...events.filter(e=>!ids.includes(e.id)));draw()})
 }}
 draw()
 }
 media(s)
 const recent=list('check').filter(e=>day(e.created_at).startsWith(month))
 if(recent.length){const hist=group(s,'Histórico de disposição · '+month);for(let e of recent)el('p',date(e.created_at)+' · '+labels.map((l,i)=>l+' '+e.payload.scores?.[i]).join(' / ')+' · '+(e.payload.context||''),hist)}
 const reportHost=coach?s:group(s,'Acompanhamento e evolução');const dash=box(reportHost,'lead');if(coach)box(dash,'eyebrow','04   /   EVOLUÇÃO MENSAL')
 const pick=field(dash,'Mês de referência','month',month)
 pick.onchange=()=>{if(pick.value)open(id,undefined,undefined,pick.value).catch(e=>alert(e.message))}
 const first=month+'-01',end=new Date(first+'T12:00:00');end.setMonth(end.getMonth()+1)
 const rows=history.filter(r=>day(r.performed_at).startsWith(month))
 const previous=new Date(first+'T12:00:00');previous.setMonth(previous.getMonth()-1)
 const prev=history.filter(r=>day(r.performed_at).startsWith(day(previous).slice(0,7)))
 const a=total(rows),b=total(prev),muscles=new Map(),best=new Map(),records=new Set(),exercises=new Map()
 for(const r of [...history].reverse()){
 const current=rows.includes(r)
 for(const x of r.sets.filter(valid)){
 const k=key(x),old=best.get(k)
 if(current){
 const m=x.muscle||ex.find(e=>e.id===x.exercise_id)?.muscle||'Sem grupo'
 muscles.set(m,(muscles.get(m)||0)+1)
 if(old!=null&&x.kg>old)records.add(x.name)
 const item=exercises.get(k)||{name:x.name,first:x,last:x};item.last=x;exercises.set(k,item)
 }
 best.set(k,Math.max(old??0,x.kg))
 }}
 const planned=new Set()
 for(let t=new Date(first+'T12:00:00');t<end&&day(t)<=now();t.setDate(t.getDate()+1)){
 const d=day(t)
 if(mine.some(p=>p.starts<=d&&p.ends>=d&&p.days.some(x=>x.week?.[(t.getDay()+6)%7]===x.day&&(!x.phaseStart||(x.phaseStart<=d&&x.phaseEnd>=d)))))planned.add(d)
 }
 const met=new Set(rows.map(r=>day(r.performed_at)).filter(d=>planned.has(d))).size
 const metrics=[['Volume',fmt(a.volume)+' kg',fmt(b.volume)+' kg'],['Repetições',a.reps,b.reps],['Séries válidas',a.sets,b.sets],['Dias treinados',a.days,b.days],['Dias previstos cumpridos',planned.size?met+' / '+planned.size:'Sem treino previsto'],['Recordes de carga',records.size]]
 const tiles=box(dash,'tiles')
 for(let [l,n,o] of metrics){let tile=box(tiles,'tile');el('small',l,tile);el('b',n,tile);if(o!=null)el('small',prev.length?'Mês anterior · '+o:'Sem mês anterior',tile)}
 if(!rows.length)el('p','Ainda não há sessões neste mês.',dash)
 if(records.size)el('p','Nova maior carga · '+[...records].join(', '),dash)
 const lines=metrics.map(([l,n,o])=>l+'   '+n+(o!=null&&prev.length?'   /   anterior '+o:''))
 if(records.size)lines.push('Recordes: '+[...records].join(', '))
 function chart(title,entries){
 if(!entries.length)return
 el('h3',title,dash);lines.push(title)
 const max=Math.max(1,...entries.map(x=>x[1]))
 for(let [label,n] of entries){
 el('small',label+' · '+fmt(n),dash);box(box(dash,'track'),'bar').style.width=n/max*100+'%';lines.push(label+'   '+fmt(n))
 }}
 chart('Séries por grupo muscular',[...muscles]);chart('Volume por sessão (kg)',[...rows].reverse().map(r=>[date(r.performed_at),total([r]).volume]))
 const summary=group(dash,'Cargas e repetições · primeira e última série')
 lines.push('Primeira e última série do mês')
 for(let {name,first:x,last:y} of exercises.values()){let t=name+'   '+x.kg+' kg × '+x.reps+'   /   '+y.kg+' kg × '+y.reps;el('p',t,summary);lines.push(t)}
 for(let r of rows){const h=group(dash,date(r.performed_at)+' · '+(r.performance?.mode||'Treino')+' '+(r.performance?.day||''))
 el('p',[r.performance?.goal,r.notes,r.performance?.recovery].filter(Boolean).join(' · '),h)
 for(let x of r.sets)el('p',x.name+' · '+(x.kind==='cardio'?Math.round(x.seconds/60)+' min':x.kg+' kg × '+x.reps+' · RIR '+(x.rir??'—')),h)}
 const measures=evals.filter(e=>new Date(e.created_at)<end&&e.answers?.Medidas)
 if(measures.length){
 el('h3','Avaliações até o fim do mês',dash);lines.push('Medidas · avaliação anterior / última')
 for(let e of measures.slice(0,2).reverse()){
 const t=date(e.created_at)+' · '+Object.entries(e.answers.Medidas).filter(([,v])=>v).map(([k,v])=>k+' '+v).join(' | ')
 el('p',t,dash);lines.push(t)
 }}
 const reviews=list('review').filter(e=>e.payload.month===month)
 const review=reviews[0]?.payload
 el('h3','Parecer e próximo ciclo',reportHost)
 if(coach){
 const text=field(s,'Parecer do treinador','text',review?.text||''),next=field(s,'Próximas metas','text',review?.next||'')
 action(s,'Salvar e liberar para o aluno',async()=>{if(!text.value.trim()&&!next.value.trim())throw Error('Preencha o parecer ou a meta.');await save('review',{month,text:text.value,next:next.value});await again()})
 }
 for(let r of reviews)el('p',date(r.created_at)+' · '+r.payload.text+' · '+r.payload.next,reportHost)
 if(!reviews.length)el('p','Parecer ainda não publicado.',reportHost)
 lines.push('Parecer do treinador',review?.text||'Pendente','Próximo ciclo',review?.next||'A definir')
 const photos=list('photo').filter(e=>new Date(e.created_at)<end)
 const include=el('input',null,reportHost);include.type='checkbox';include.id='photos';include.style.width='auto'
 el('label',' Incluir fotos privadas no PDF',reportHost).htmlFor='photos'
 action(reportHost,'Baixar relatório mensal em PDF',async()=>{
 const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm')
 const pdf=new jsPDF();let y
 function header(){pdf.setFillColor(66,26,38);pdf.rect(0,0,210,29,'F');pdf.setTextColor(255,255,255);pdf.setFontSize(17);pdf.text('EM SQUAD    /    PERFORMANCE',14,13);pdf.setFontSize(10);pdf.text(name.slice(0,55)+'    |    '+month,14,22);pdf.setTextColor(45,28,33);y=41}
 header()
 for(let line of lines)for(let part of pdf.splitTextToSize(String(line),177)){
 if(y>278){pdf.addPage();header()}
 pdf.text(part,14,y);y+=7
 }
 if(include.checked){
 const images=[]
 if(profile.avatar_url)images.push(['Perfil',(await run(db.storage.from('avatars').createSignedUrl(profile.avatar_url,300))).signedUrl])
 for(let f of [...new Set([photos.at(-1),photos[0]])].filter(Boolean))images.push([date(f.created_at),await signed(f.payload.path)])
 if(images.length){pdf.addPage();header()}
 for(let [title,url] of images){
 const im=new Image();im.crossOrigin='anonymous';im.src=url;await im.decode()
 const canvas=document.createElement('canvas'),ratio=Math.min(105/im.width,68/im.height)
 canvas.width=im.width*ratio*8;canvas.height=im.height*ratio*8;canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height)
 pdf.text(title,14,y);pdf.addImage(canvas.toDataURL('image/jpeg',.85),'JPEG',14,y+3,im.width*ratio,im.height*ratio);y+=80
 }}
 pdf.save('EM-Squad-'+month+'.pdf')
 })
 }
 return open
}
export {target,total,angle}

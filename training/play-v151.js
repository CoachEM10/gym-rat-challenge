/* Gym Club Play — isolated, member-only guided sessions and coach content studio. */
export const CATEGORIES=['Full Body','Em casa','Glúteos e pernas','Abdômen','Cardio','Mobilidade'];
export const LEVELS=['Iniciante','Intermediário','Todos os níveis'];
export const fmtTime=n=>Math.floor(Math.max(0,n)/60)+':'+String(Math.max(0,n)%60).padStart(2,'0');
export const durationOf=steps=>Math.max(1,Math.ceil(steps.reduce((s,v)=>s+v.seconds,0)/60));
export const progressKey=(lesson,program='',slot=0)=>JSON.stringify([program,slot,lesson]);
export function parseSteps(text){
 return text.split(/\n/).map(s=>s.trim()).filter(Boolean).map((line,i)=>{
  const [raw,title,...guide]=line.split('|').map(s=>s.trim()), seconds=Number(raw);
  if(!Number.isInteger(seconds)||seconds<5||seconds>1800||!title||title.length>160)throw Error('Etapa '+(i+1)+': use segundos (5–1800) | nome | orientação.');
  return {seconds,title,guide:guide.join(' | ').slice(0,600)};
 }).map((s,i,a)=>{if(a.length>100)throw Error('Use até 100 etapas.');return s});
}
export function classifyVideo(value){
 const u=new URL(value.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error('Use um link HTTPS válido.');
 let id=null;
 if(u.hostname==='youtu.be')id=u.pathname.split('/')[1];
 else if(['www.youtube.com','youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){
  id=u.searchParams.get('v')||(/^\/(embed|shorts)\/([^/]+)$/.exec(u.pathname)||[])[2];
 }
 if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return {kind:'youtube',src:'https://www.youtube-nocookie.com/embed/'+id};
 if(/\.(mp4|webm)$/i.test(u.pathname))return {kind:'video',src:u.href};
 throw Error('Use um vídeo do YouTube ou um link direto MP4/WebM.');
}
export function programProgress(program,lessons,keys){
 return program.lesson_ids.reduce((acc,id,i)=>acc+(lessons.has(id)&&keys.has(progressKey(id,program.id,i+1))?1:0),0);
}
export function remainingSeconds(deadline,now=Date.now()){return Math.max(0,Math.ceil((deadline-now)/1000))}
const titleize=s=>String(s??'').trim();
const checked=(node,value)=>{node.type='checkbox';node.checked=!!value;return node};
const accessText=x=>x==='play'?'Play Premium':'Incluído na conta';
const lessonLabel=l=>l.video_kind==='none'?'Treino guiado':l.video_kind==='exercise'?'Treino + demonstração':'Videoaula';
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});

export async function playPage({db,run,el,btn,sec,user,coach}){
 const root=sec('');root.id='gc-play';root.replaceChildren();
 let tab=coach?'studio':'catalog',category='Tudo',level='Todos',query='',model=null,cleanup=()=>{};
 const create=(tag,t,p=root,c)=>{const n=el(tag,t,p);if(c)n.className=c;return n};
 const action=(p,t,fn,c)=>{const b=btn(p,t,fn);if(c)b.className=c;return b};
 const box=(p,c='play-panel')=>create('div',null,p,c);
 const input=(p,label,value='',type='text')=>{const labelEl=create('label',label,p);const n=create('input',null,labelEl);n.type=type;n.value=value??'';return n};
 const select=(p,label,options,value)=>{const labelEl=create('label',label,p),n=create('select',null,labelEl);for(const [id,name] of options){const o=create('option',name,n);o.value=id}n.value=value??options[0]?.[0];return n};
 const area=(p,label,value='')=>{const lab=create('label',label,p),n=create('textarea',null,lab);n.value=value??'';n.rows=4;return n};
 const flag=(p,label,value)=>{const lab=create('label',null,p,'play-check');const n=checked(create('input',null,lab),value);create('span',label,lab);return n};
 function empty(p,t){create('p',t,p,'play-empty')}
 const pairs=arr=>arr.map(x=>[x,x]);
 const keyset=()=>new Set(model.progress.filter(p=>p.athlete===user.id).map(p=>progressKey(p.lesson_id,p.program_id,p.slot)));
 const lessonMap=()=>new Map(model.lessons.map(l=>[l.id,l]));
 async function refresh(){
  const [lessons,programs,progress]=await Promise.all([
    run(db.from('gc_play_lessons').select('*').order('title')),
    run(db.from('gc_play_programs').select('*').order('title')),
    coach?Promise.resolve([]):run(db.from('gc_play_progress').select('athlete,lesson_id,program_id,slot,completed_at').eq('athlete',user.id).limit(1000))
  ]);
  model={lessons,programs,progress};return model;
 }
 function reset(){cleanup();cleanup=()=>{};root.replaceChildren()}
 function heading(label,sub){const p=box(root,'play-heading');create('h2',label,p);if(sub)create('p',sub,p);return p}
 function menu(){
  const nav=box(root,'play-tabs');
  for(const [k,label] of coach?[['studio','Gerenciar'],['catalog','Prévia do aluno'],['access','Acessos'],['stats','Progresso']]:[['catalog','Explorar'],['progress','Meu progresso']]){
   const b=action(nav,label,()=>{tab=k;render()},'play-tab');b.setAttribute('aria-pressed',String(tab===k));
  }
 }
 function hero(){
  const p=box(root,'play-hero');create('small','TEMPORADA DE VERÃO',p);create('h2','Gym Club Play',p);
  create('p','Treine no seu ritmo, em casa ou na academia.',p);
  const count=model.lessons.filter(x=>x.published).length;
  create('span',count+' aulas disponíveis',p,'play-pill');
 }
 function tiles(p,list){
  if(!list.length)return empty(p,'Nenhuma aula encontrada. Experimente outro filtro.');
  const grid=box(p,'play-grid');
  for(const l of list){const c=box(grid,'play-card');const visual=box(c,'play-cover');visual.dataset.category=l.category;create('span','▶',visual,'play-symbol');create('small',l.category,visual);
   create('h3',l.title,c);create('p',[l.duration_min+' min',l.level,lessonLabel(l)].join(' · '),c,'play-meta');
   if(l.equipment)create('small',l.equipment,c);
   const complete=keyset().has(progressKey(l.id));action(c,complete?'Repetir aula':'Abrir aula',()=>openLesson(l),'play-primary');
   if(complete)create('small','✓ Concluída',c,'play-done');
  }
 }
 function programCards(p){
  const all=model.programs.filter(x=>x.published);
  if(!all.length)return;
  create('h3','Programas de treinamento',p);
  const grid=box(p,'play-grid');
  for(const pr of all){const c=box(grid,'play-program');create('span',pr.weeks+' semanas · '+pr.lesson_ids.length+' sessões',c,'play-pill');create('h3',pr.title,c);create('p',pr.description,c);
   const done=programProgress(pr,lessonMap(),keyset()),bar=create('progress',null,c);bar.max=pr.lesson_ids.length;bar.value=done;bar.setAttribute('aria-label','Progresso de '+pr.title);
   create('small',done+' de '+pr.lesson_ids.length+' sessões concluídas',c);
   action(c,done?'Continuar programa':'Ver programa',()=>openProgram(pr),'play-primary');
  }
 }
 function catalog(){
  hero();const library=box(root,'play-panel');programCards(library);
  create('h3','Todas as aulas',library);
  const filters=box(library,'play-filters');
  const search=input(filters,'Buscar aula',query,'search');search.placeholder='Ex.: glúteos, casa, mobilidade';
  const cat=select(filters,'Categoria',pairs(['Tudo',...CATEGORIES]),category);
  const lvl=select(filters,'Nível',pairs(['Todos',...LEVELS]),level);
  const results=box(library,'play-results');
  function draw(){category=cat.value;level=lvl.value;query=search.value;results.replaceChildren();const s=query.toLocaleLowerCase('pt-BR');tiles(results,model.lessons.filter(l=>l.published&&(category==='Tudo'||l.category===category)&&(level==='Todos'||l.level===level)&&[l.title,l.category,l.equipment,l.description].join(' ').toLocaleLowerCase('pt-BR').includes(s)))}
  search.oninput=draw;cat.onchange=draw;lvl.onchange=draw;draw();
 }
 function openProgram(pr){
  reset();action(root,'‹ Voltar aos programas',()=>render(),'play-back');const shell=heading(pr.title,pr.description);
  const done=programProgress(pr,lessonMap(),keyset()),bar=create('progress',null,shell);bar.max=pr.lesson_ids.length;bar.value=done;create('small',done+' de '+pr.lesson_ids.length+' sessões concluídas',shell);
  const perWeek=Math.ceil(pr.lesson_ids.length/pr.weeks);
  for(let week=0;week<pr.weeks;week++){
   const ids=pr.lesson_ids.slice(week*perWeek,(week+1)*perWeek);if(!ids.length)break;
   const p=box(root,'play-panel');create('h3','Semana '+(week+1),p);
   ids.forEach((id,i)=>{const slot=week*perWeek+i+1,l=lessonMap().get(id),complete=keyset().has(progressKey(id,pr.id,slot));
    const r=box(p,'play-list-row');const info=box(r,'play-info');create('strong','Sessão '+slot+' · '+(l?.title||'Aula indisponível'),info);if(l)create('small',l.duration_min+' min · '+(complete?'Concluída':l.level),info);
    if(l&&l.published)action(r,complete?'Repetir':'Abrir',()=>openLesson(l,pr,slot),'play-secondary');else create('small','Acesso não disponível',r);
   });
  }
 }
 async function attachVideo(p,l){
  if(l.video_kind==='none')return;
  try{
   let src,kind='video';
   if(l.video_kind==='external'){const result=classifyVideo(l.video_ref);src=result.src;kind=result.kind;}
   else{const bucket=l.video_kind==='exercise'?'gr6-exercise-videos':'gc-play-videos';const signed=await run(db.storage.from(bucket).createSignedUrl(l.video_ref,3600));src=signed.signedUrl}
   if(!p.isConnected)return;
   if(l.video_kind==='exercise')create('small','Demonstração de exercício (não é a videoaula completa).',p);
   if(kind==='youtube'){const frame=create('iframe',null,p,'play-video');frame.src=src;frame.title='Vídeo da aula';frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';}
   else{const v=create('video',null,p,'play-video');v.src=src;v.controls=true;v.playsInline=true;v.preload='metadata';v.onerror=()=>{if(p.isConnected)create('p','Não foi possível reproduzir o vídeo. Tente abrir a aula novamente.',p,'play-empty')}}
  }catch(e){if(p.isConnected)create('p','Vídeo indisponível. Abra novamente ou fale com seu treinador.',p,'play-empty')}
 }
 function openLesson(l,pr=null,slot=0){
  reset();action(root,'‹ Voltar',()=>pr?openProgram(pr):render(),'play-back');heading(l.title,l.category+' · '+l.level+' · '+l.duration_min+' min');
  const p=box(root,'play-panel');create('p',l.description,p);if(l.equipment)create('small','Equipamentos: '+l.equipment,p);
  create('small','Faça no seu ritmo. Se sentir dor, mal-estar ou tontura, interrompa. Descanse sempre que precisar.',p,'play-safety');
  if(l.video_kind!=='none'){const vid=box(root,'play-panel');create('h3',l.video_kind==='exercise'?'Demonstração':'Videoaula',vid);attachVideo(vid,l)}
  const save=async()=>{
    if(coach){create('p','Prévia do treinador — sem registrar conclusão.',p,'play-done');return}
    const row={athlete:user.id,lesson_id:l.id,program_id:pr?.id||'',slot};
    await run(db.from('gc_play_progress').upsert(row,{onConflict:'athlete,program_id,slot,lesson_id',ignoreDuplicates:true}));
    await refresh();reset();const success=heading('Aula concluída!','Seu progresso foi salvo na sua conta.');
    create('p','Bom trabalho respeitando seu ritmo.',success);action(success,pr?'Voltar ao programa':'Explorar mais aulas',()=>pr?openProgram(pr):render(),'play-primary');
  };
  const steps=(Array.isArray(l.steps)?l.steps:[]).filter(s=>s&&Number.isInteger(s.seconds)&&s.seconds>=5&&s.seconds<=1800&&typeof s.title==='string');
  if(!steps.length){const panel=box(root,'play-panel');action(panel,coach?'Concluir prévia':'Concluir aula',save,'play-primary');return}
  const panel=box(root,'play-timer');const stateLine=create('small','',panel);const name=create('h3','',panel);const guide=create('p','',panel);const timer=create('div','',panel,'play-clock');timer.setAttribute('role','timer');const progress=create('progress',null,panel);progress.setAttribute('aria-label','Etapas da aula');
  const controls=box(panel,'play-controls');let pos=0,left=steps[0].seconds,interval=null,deadline=0;
  const back=action(controls,'Etapa anterior',()=>{pause();if(pos>0)pos--;left=steps[pos].seconds;paint()},'play-secondary');
  const start=action(controls,'Iniciar',()=>{if(interval){pause();paint();return}if(left===0)left=steps[pos].seconds;deadline=Date.now()+left*1000;interval=setInterval(()=>{if(!root.isConnected||document.hidden){pause();if(root.isConnected)paint();return}left=remainingSeconds(deadline);if(left===0)pause();paint()},200);paint()},'play-primary');
  const next=action(controls,'Próxima etapa',async()=>{pause();if(pos===steps.length-1){await save();return}pos++;left=steps[pos].seconds;paint()},'play-secondary');
  function pause(){if(interval){clearInterval(interval);interval=null;left=remainingSeconds(deadline)}}
  cleanup=pause;
  function paint(){const st=steps[pos];stateLine.textContent='Etapa '+(pos+1)+' de '+steps.length;name.textContent=st.title;guide.textContent=st.guide||'';timer.textContent=fmtTime(left);progress.max=steps.length;progress.value=pos+(1-left/st.seconds);back.disabled=pos===0;start.textContent=interval?'Pausar':left===0?'Reiniciar etapa':left===st.seconds?'Iniciar':'Continuar';next.textContent=pos===steps.length-1?(coach?'Concluir prévia':'Concluir aula'):'Próxima etapa';}
  paint();
  const details=create('details',null,root,'play-panel');create('summary','Ver sequência completa',details);const list=create('ol',null,details);steps.forEach(s=>create('li',s.title+' · '+fmtTime(s.seconds),list));
 }
 function myProgress(){heading('Meu progresso','Aulas concluídas e programas em andamento.');const p=box(root,'play-panel');const count=model.progress.length;create('strong',count+' '+(count===1?'sessão concluída':'sessões concluídas'),p,'play-count');create('small','Registro de conclusão informado por você.',p);
  programCards(p);create('h3','Histórico recente',p);if(!count)return empty(p,'Quando concluir uma aula, ela aparecerá aqui.');
  for(const row of [...model.progress].sort((a,b)=>b.completed_at.localeCompare(a.completed_at)).slice(0,30)){const r=box(p,'play-list-row');create('strong',lessonMap().get(row.lesson_id)?.title||'Aula anterior',r);create('small',new Date(row.completed_at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'}),r)}
 }
 function studio(){
  heading('Estúdio Gym Club Play','Publique aulas, vídeos e programas para seus alunos.');const tools=box(root,'play-toolbar');
  action(tools,'+ Nova aula',()=>editLesson(),'play-primary');action(tools,'+ Novo programa',()=>editProgram(),'play-secondary');
  const p=box(root,'play-panel');create('h3','Aulas · '+model.lessons.length,p);
  for(const l of model.lessons){const r=box(p,'play-list-row');const info=box(r,'play-info');create('strong',l.title,info);create('small',l.category+' · '+l.duration_min+' min · '+(l.published?'Publicada':'Rascunho')+' · '+accessText(l.access),info);
   action(r,'Editar',()=>editLesson(l),'play-secondary');
  }
  const progs=box(root,'play-panel');create('h3','Programas · '+model.programs.length,progs);
  for(const pr of model.programs){const r=box(progs,'play-list-row');const info=box(r,'play-info');create('strong',pr.title,info);create('small',pr.weeks+' semanas · '+pr.lesson_ids.length+' sessões · '+(pr.published?'Publicado':'Rascunho'),info);action(r,'Editar',()=>editProgram(pr),'play-secondary')}
 }
 async function editLesson(old={}){
  reset();action(root,'‹ Voltar ao estúdio',()=>render(),'play-back');heading(old.id?'Editar aula':'Nova aula');
  const p=box(root,'play-panel'),title=input(p,'Título',old.title),cat=select(p,'Categoria',pairs(CATEGORIES),old.category),lvl=select(p,'Nível',pairs(LEVELS),old.level),equip=input(p,'Equipamentos',old.equipment),desc=area(p,'Descrição',old.description);
  const kind=select(p,'Formato de vídeo',[['none','Somente treino guiado'],['upload','Arquivo próprio MP4/WebM'],['external','Link YouTube ou MP4/WebM'],['exercise','Reutilizar demonstração da biblioteca']],old.video_kind);
  const media=box(p,'play-media-fields');let file=null,external=null,exercise=null;
  const oldKind=old.video_kind,oldRef=old.video_ref;const exercises=await run(db.from('gr6_exercises').select('name,video_path').not('video_path','is',null).order('name')).catch(()=>[]);
  if(!p.isConnected)return;
  function mediaFields(){media.replaceChildren();file=external=exercise=null;
   if(kind.value==='upload'){file=input(media,'Vídeo (até 50 MB)','','file');file.accept='video/mp4,video/webm';if(oldKind==='upload')create('small','Deixe o campo vazio para manter o vídeo atual.',media)}
   else if(kind.value==='external'){external=input(media,'Link HTTPS',oldKind==='external'?oldRef:'','url');create('small','Links externos seguem as permissões da plataforma de vídeo; não servem como proteção de conteúdo privado.',media)}
   else if(kind.value==='exercise'){exercise=select(media,'Exercício',[['','Selecione'],...exercises.map(x=>[x.video_path,x.name])],oldKind==='exercise'?oldRef:'');create('small','Este vídeo é uma demonstração. Acrescente etapas de treino guiado.',media)}
  }
  kind.onchange=mediaFields;mediaFields();
  const mins=input(p,'Duração da videoaula (minutos)',old.duration_min||15,'number');mins.min=1;mins.max=180;
  const steps=area(p,'Etapas (segundos | exercício | orientação)',(old.steps||[]).map(s=>[s.seconds,s.title,s.guide].join(' | ')).join('\n'));steps.placeholder='60 | Preparação | Comece devagar\n30 | Pausa | Respire';
  create('small','Nos treinos guiados, a duração é calculada automaticamente a partir das etapas.',p);
  const access=select(p,'Acesso',[['members','Todos os alunos aprovados'],['play','Somente Play Premium liberado']],old.access);
  const published=flag(p,'Publicar para alunos',old.published);
  action(p,'Salvar aula',async()=>{
   const cleaned=titleize(title.value);if(!cleaned||cleaned.length>160)throw Error('Informe um título de até 160 caracteres.');
   const parsed=parseSteps(steps.value),duration=parsed.length?durationOf(parsed):Number(mins.value);if(!Number.isInteger(duration)||duration<1||duration>180)throw Error('Informe uma duração entre 1 e 180 minutos.');
   if(kind.value==='none'||kind.value==='exercise')if(!parsed.length)throw Error('Acrescente pelo menos uma etapa guiada.');
   let ref=null,newUpload=null;
   if(kind.value==='external'){if(!external.value.trim())throw Error('Informe o link do vídeo.');classifyVideo(external.value);ref=external.value.trim();}
   if(kind.value==='exercise'){ref=exercise.value;if(!ref)throw Error('Selecione um exercício com vídeo.')}
   if(kind.value==='upload'){const f=file.files[0];if(f){if(!['video/mp4','video/webm'].includes(f.type)||f.size>52428800)throw Error('Use MP4 ou WebM de até 50 MB.');newUpload=user.id+'/'+crypto.randomUUID()+'.'+(f.type==='video/mp4'?'mp4':'webm');await run(db.storage.from('gc-play-videos').upload(newUpload,f,{contentType:f.type,upsert:false}));ref=newUpload;}else if(oldKind==='upload')ref=oldRef;else throw Error('Selecione o arquivo de vídeo.')}
   const row={id:old.id||crypto.randomUUID(),title:cleaned,category:cat.value,level:lvl.value,equipment:equip.value.trim(),description:desc.value.trim(),duration_min:duration,steps:parsed,video_kind:kind.value,video_ref:ref,access:access.value,published:published.checked};
   try{await run(db.from('gc_play_lessons').upsert(row))}catch(e){if(newUpload)await db.storage.from('gc-play-videos').remove([newUpload]);throw e}
   await refresh();tab='studio';render();
  },'play-primary');
 }
 function editProgram(old={}){
  reset();action(root,'‹ Voltar ao estúdio',()=>render(),'play-back');heading(old.id?'Editar programa':'Novo programa');const p=box(root,'play-panel');
  const title=input(p,'Nome',old.title),desc=area(p,'Descrição',old.description),weeks=input(p,'Número de semanas',old.weeks||4,'number');weeks.min=1;weeks.max=12;
  const ids=[...(old.lesson_ids||[])],pick=select(p,'Adicionar aula',[['','Selecione'],...model.lessons.map(l=>[l.id,l.title+(l.published?'':' (rascunho)')])]);const list=box(p,'play-order');
  function draw(){list.replaceChildren();ids.forEach((id,i)=>{const r=box(list,'play-list-row');create('strong',(i+1)+'. '+(lessonMap().get(id)?.title||id),r);const controls=box(r,'play-mini-actions');if(i>0)action(controls,'↑',()=>{[ids[i-1],ids[i]]=[ids[i],ids[i-1]];draw()});if(i<ids.length-1)action(controls,'↓',()=>{[ids[i+1],ids[i]]=[ids[i],ids[i+1]];draw()});action(controls,'Remover',()=>{ids.splice(i,1);draw()});})}
  action(p,'Adicionar à sequência',()=>{if(!pick.value)throw Error('Selecione uma aula.');if(ids.length>=36)throw Error('Limite de 36 sessões.');ids.push(pick.value);draw()},'play-secondary');draw();
  const access=select(p,'Acesso',[['members','Todos os alunos aprovados'],['play','Somente Play Premium liberado']],old.access),published=flag(p,'Publicar para alunos',old.published);
  action(p,'Salvar programa',async()=>{const n=Number(weeks.value);if(!title.value.trim()||title.value.trim().length>160||!Number.isInteger(n)||n<1||n>12||!ids.length||ids.length<n)throw Error('Informe título, 1–12 semanas e ao menos uma sessão por semana.');if(published.checked&&ids.some(id=>{const l=lessonMap().get(id);return !l?.published||(access.value==='members'&&l.access==='play')}))throw Error('Publique as aulas e confira se o acesso é compatível com o programa.');
   await run(db.from('gc_play_programs').upsert({id:old.id||crypto.randomUUID(),title:title.value.trim(),description:desc.value.trim(),weeks:n,lesson_ids:ids,access:access.value,published:published.checked}));await refresh();render();
  },'play-primary');
 }
 async function accessPage(){
  heading('Acessos Play Premium','Liberar e revogar acesso manualmente. Nenhum pagamento é processado nesta tela.');
  const [profiles,accesses]=await Promise.all([run(db.from('profiles').select('id,name').eq('coach',false).order('name')),run(db.from('gc_play_access').select('*'))]);if(tab!=='access'||!root.isConnected)return;
  const p=box(root,'play-panel'),pick=select(p,'Aluno',[['','Selecione'],...profiles.map(a=>[a.id,a.name])]),expiry=input(p,'Validade (opcional)','','date');expiry.min=today();
  action(p,'Liberar acesso',async()=>{if(!pick.value)throw Error('Selecione o aluno.');if(expiry.value&&expiry.value<today())throw Error('A data deve ser hoje ou futura.');await run(db.from('gc_play_access').upsert({athlete:pick.value,expires_on:expiry.value||null}));render()},'play-primary');
  create('h3','Acessos cadastrados',p);if(!accesses.length)empty(p,'Nenhuma liberação cadastrada.');
  for(const row of accesses){const profile=profiles.find(x=>x.id===row.athlete),r=box(p,'play-list-row'),info=box(r,'play-info');create('strong',profile?.name||'Aluno',info);create('small',row.expires_on?(row.expires_on>=today()?'Válido até ':'Expirado em ')+row.expires_on:'Sem vencimento',info);
   action(r,'Revogar',async()=>{if(!confirm('Revogar este acesso Play Premium?'))return;await run(db.from('gc_play_access').delete().eq('athlete',row.athlete));render()},'play-secondary')}
 }
 async function stats(){
  heading('Acompanhamento Play','Conclusões informadas pelos alunos nos últimos 30 dias.');
  const [rows,profiles]=await Promise.all([run(db.from('gc_play_progress').select('athlete,lesson_id,completed_at').gte('completed_at',new Date(Date.now()-30*86400000).toISOString()).order('completed_at',{ascending:false}).limit(1000)),run(db.from('profiles').select('id,name').eq('coach',false))]);if(tab!=='stats'||!root.isConnected)return;
  const p=box(root,'play-panel');create('strong',rows.length+' conclusões · '+new Set(rows.map(r=>r.athlete)).size+' alunos',p,'play-count');if(rows.length===1000)create('small','Exibindo até os 1.000 registros mais recentes.',p);
  if(!rows.length)return empty(p,'Nenhuma aula concluída ainda.');
  for(const profile of profiles){const n=rows.filter(r=>r.athlete===profile.id).length;if(n){const r=box(p,'play-list-row');create('strong',profile.name,r);create('span',n+' sessões',r)}}
 }
 function render(){reset();menu();if(tab==='catalog')catalog();else if(tab==='progress')myProgress();else if(tab==='studio')studio();else if(tab==='access')accessPage().catch(e=>empty(root,e.message));else if(tab==='stats')stats().catch(e=>empty(root,e.message));}
 try{await refresh();if(root.isConnected)render()}catch(e){if(root.isConnected){heading('Gym Club Play','Não foi possível carregar as aulas.');action(root,'Tentar novamente',async()=>{await refresh();render()},'play-primary')}}
}

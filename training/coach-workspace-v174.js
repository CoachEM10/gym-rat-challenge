// Counts only distinct profiles from a complete read; no data is written.
export function coachRosterMetrics(people,plans,today,deadline){
  if(!Array.isArray(people)||!Array.isArray(plans))throw Error('Consulta incompleta');
  const roster=new Set(people.map(p=>p.id));
  const active=new Set(),expiring=new Set();
  for(const p of plans){
    if(!roster.has(p.athlete)||p.starts>today||p.ends<today||!p.starts||!p.ends)continue;
    active.add(p.athlete);
    if(p.ends<=deadline)expiring.add(p.athlete);
  }
  return {total:roster.size,active:active.size,expiring:expiring.size,without:roster.size-active.size};
}

export function renderCoachOverview(hero,access,{el,btn,read,open,show}){
  const root=el('div',null,hero);root.className='gc174-overview';hero.insertBefore(root,access);
  el('h3','Situação dos alunos',root);
  const cards=el('div',null,root);cards.className='gc174-metrics';
  const entries=[
    ['total','Alunos cadastrados','Todos'],
    ['active','Com ficha ativa','Ativos'],
    ['expiring','Ficha a vencer em 7 dias','Vencimento'],
    ['without','Sem ficha ativa','Sem treino']
  ];
  const values=new Map();
  for(const [key,label,filter] of entries){
    const b=btn(cards,'',()=>open(filter));
    b.setAttribute('aria-label',label);
    const number=el('strong','—',b);el('small',label,b);
    values.set(key,{number,b,label});
  }
  const status=el('small','Consultando fichas…',root);status.setAttribute('role','status');
  const quick=el('div',null,root);quick.className='gc174-primary-actions';
  btn(quick,'Montar treino',()=>show('Prescrição'));
  btn(quick,'Central de atendimentos',()=>show('Prioridades'));
  btn(quick,'Biblioteca de exercícios',()=>show('Exercícios'));
  const heading=el('h3','Áreas de trabalho',hero);heading.className='gc174-area-heading';hero.insertBefore(heading,access);
  Promise.resolve().then(read).then(metrics=>{
    if(!root.isConnected)return;
    for(const [key,{number,b,label}] of values){
      number.textContent=String(metrics[key]);b.setAttribute('aria-label',label+': '+metrics[key]);
      if((key==='expiring'||key==='without')&&metrics[key]>0)b.setAttribute('data-gc-attention','');
    }
    status.textContent='Ficha ativa: treino dentro do período de validade.';
  }).catch(()=>{
    if(root.isConnected)status.textContent='Indicadores indisponíveis. Consulte Alunos para conferir as fichas.';
  });
}

export function groupCoachFields(parent,fields,{el,manual=false}){
  const grid=el('div',null,parent);grid.className='gc174-fields'+(manual?' gc174-manual-fields':'');
  for(const [control,wide] of fields){
    const label=control.previousElementSibling;
    const cell=el('div',null,grid);cell.className='gc174-field'+(wide?' gc174-wide':'');
    if(label?.tagName==='LABEL')cell.append(label);
    cell.append(control);
  }
  return grid;
}

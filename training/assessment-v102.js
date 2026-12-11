/* Gym Club 10.2 — private anthropometry, Jackson/Pollock + Siri */
export const FOLDS=['Peitoral','Axilar média','Tricipital','Subescapular','Abdominal','Suprailíaca','Coxa'];
export const MEASURES=['Ombros','Tórax','Cintura','Abdômen','Quadril','Braço direito','Braço esquerdo','Antebraço direito','Antebraço esquerdo','Coxa direita','Coxa esquerda','Panturrilha direita','Panturrilha esquerda'];
const POSES=['Frente','Costas','Perfil'];
const bucket='gc-assessment-photos';
const today=()=>new Date().toLocaleDateString('sv-SE');
const fmt=(v,d=1)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const dateLabel=d=>d.split('-').reverse().join('/');
const inRange=(v,min,max)=>v!==null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
export function composition(r){
 const weight=Number(r.weight),height=Number(r.height),age=Number(r.age);
 const out={weight,height,bmi:weight/(height/100)**2,sum:null,density:null,fat:null,fatMass:null,lean:null};
 if(!Array.isArray(r.folds)||r.folds.length!==7||!r.folds.every(x=>inRange(x,0.1,100)))return out;
 out.sum=r.folds.reduce((n,x)=>n+Number(x),0);
 if(!Number.isInteger(age)||age<18||!['M','F'].includes(r.protocol)||age>(r.protocol==='M'?61:55))return out;
 const s=out.sum;
 const density=r.protocol==='M'?1.112-0.00043499*s+0.00000055*s*s-0.00028826*age:1.097-0.00046971*s+0.00000056*s*s-0.00012828*age;
 const fat=495/density-450;
 // Outside the monotonic portion of the fitted equation, avoid misleading extrapolation.
 if(s>(r.protocol==='M'?0.00043499/(2*0.00000055):0.00046971/(2*0.00000056))||!Number.isFinite(fat)||fat<=0||fat>=100)return out;
 return {...out,density,fat,fatMass:weight*fat/100,lean:weight*(1-fat/100)};
}
export function validateAssessment(r){
 if(!['M','F'].includes(r.protocol)||!Number.isInteger(r.age)||!inRange(r.age,18,110)||!inRange(r.weight,20,500)||!inRange(r.height,90,250))throw Error('Confira protocolo, idade adulta, peso e altura.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(r.assessed_on)||r.assessed_on>today()||!Number.isFinite(Date.parse(r.assessed_on)))throw Error('Informe uma data de avaliação válida, não futura.');
 if(r.measures.length!==13||r.measures.some(v=>v!==null&&!inRange(v,0.1,350)))throw Error('Confira as circunferências (cm).');
 if(r.folds!==null){if(r.folds.length!==7||!r.folds.every(v=>inRange(v,0.1,100)))throw Error('Preencha as sete dobras em mm ou deixe todas vazias.');if(composition(r).fat===null)throw Error('O protocolo não é aplicável a essa idade ou combinação de dobras. Revise os dados ou salve sem dobras.')}
 if(r.notes.length>4000)throw Error('Limite de 4.000 caracteres nas observações.');
 return r;
}
const metrics=[['weight','Peso','kg',r=>Number(r.weight)],['bmi','IMC','kg/m²',r=>composition(r).bmi],['fat','Gordura corporal','%',r=>composition(r).fat],['fatMass','Massa gorda','kg',r=>composition(r).fatMass],['lean','Massa livre de gordura','kg',r=>composition(r).lean],['sum','Soma das 7 dobras','mm',r=>composition(r).sum],...MEASURES.map((n,i)=>['m'+i,n,'cm',r=>r.measures?.[i]??null]),...FOLDS.map((n,i)=>['f'+i,n+' (dobra)','mm',r=>r.folds?.[i]??null])];
const compositionKeys=new Set(['fat','fatMass','lean']);
export function comparison(a,b){return metrics.map(([key,name,unit,get])=>{const x=get(a),y=get(b),compatible=!compositionKeys.has(key)||a.protocol===b.protocol;return {key,name,unit,x,y,delta:x==null||y==null||!compatible?null:Number(y)-Number(x)}})}
function graph(parent,rows,series,el){
 const box=el('div',null,parent);box.className='gc-assess-chart';
 const points=rows.map(r=>({r,values:series.map(s=>s[3](r))}));
 const nums=points.flatMap(p=>p.values).filter(x=>x!=null&&Number.isFinite(Number(x))).map(Number);
 if(!nums.length){el('p','Sem medidas disponíveis para este gráfico.',box);return}
 const min=Math.min(...nums),max=Math.max(...nums),pad=Math.max((max-min)*.12,0.5),lo=Math.max(0,min-pad),hi=max+pad;
 const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 340 180');svg.setAttribute('role','img');svg.setAttribute('aria-label','Evolução por avaliação: '+series.map(s=>s[1]).join(', '));box.append(svg);
 const node=(name,attrs,txt)=>{const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!=null)n.textContent=txt;svg.append(n);return n};
 const xx=i=>points.length===1?190:42+i*280/(points.length-1), yy=v=>144-(Number(v)-lo)/(hi-lo)*123;
 for(let i=0;i<4;i++){const v=lo+(hi-lo)*i/3,y=yy(v);node('line',{x1:42,x2:322,y1:y,y2:y,stroke:'currentColor','stroke-opacity':'.15'});node('text',{x:36,y:y+3,'text-anchor':'end',fill:'currentColor','font-size':9},fmt(v))}
 const colors=['#a75e70','#c7a879'];
 series.forEach((s,j)=>{
  let segment=[];
  const flush=()=>{if(segment.length>1)node('polyline',{points:segment.map(p=>p.join(',')).join(' '),fill:'none',stroke:colors[j%2],'stroke-width':2.5});segment=[]};
  let lastProtocol=null;
  points.forEach((p,i)=>{let v=p.values[j];if(v==null||!Number.isFinite(Number(v))){flush();lastProtocol=null;return}if(compositionKeys.has(s[0])&&lastProtocol&&lastProtocol!==p.r.protocol)flush();lastProtocol=p.r.protocol;const x=xx(i),y=yy(v);segment.push([x,y]);const c=node('circle',{cx:x,cy:y,r:3.4,fill:colors[j%2]});const title=document.createElementNS(ns,'title');title.textContent=dateLabel(p.r.assessed_on)+' • '+s[1]+' '+fmt(v)+' '+s[2];c.append(title)});flush();
 });
 const labels=[...new Set([0,Math.floor((points.length-1)/2),points.length-1])];for(const i of labels)node('text',{x:xx(i),y:163,'text-anchor':'middle',fill:'currentColor','font-size':9},dateLabel(points[i].r.assessed_on).slice(0,5));
 const legend=el('div',null,box);legend.className='gc-assess-legend';series.forEach((s,j)=>{const label=el('span',s[1]+' ('+s[2]+')',legend);label.style.borderLeft='4px solid '+colors[j%2]});
}
async function report(name,a,b){
 const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');const pdf=new jsPDF();
 let y=18;function line(t,size=10,bold=false){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(20,20,20);for(const l of pdf.splitTextToSize(String(t),178)){if(y>275){pdf.addPage();y=18}pdf.text(l,16,y);y+=size*.42+3}}
 pdf.setFillColor(81,35,46);pdf.rect(0,0,210,27,'F');pdf.setTextColor(255,255,255);pdf.setFont('helvetica','bold');pdf.setFontSize(17);pdf.text('EM SQUAD | GYM CLUB',16,17);y=38;
 line('Avaliação Física Pro',17,true);line(name,13,true);line(dateLabel(a.assessed_on)+'  a  '+dateLabel(b.assessed_on));line('Protocolo: '+(b.protocol==='M'?'masculino':'feminino')+' | Idade: '+b.age+' anos | Altura: '+fmt(b.height)+' cm');
 line('Indicador | Inicial | Atual | Diferença',11,true);
 for(const m of comparison(a,b)){line(m.name+': '+fmt(m.x)+' / '+fmt(m.y)+' '+m.unit+' | '+(m.delta==null?'—':(m.delta>0?'+':'')+fmt(m.delta)+' '+(m.unit==='%'?'p.p.':m.unit)))}
 line('Observações do treinador',12,true);line(b.notes||'Sem observações.');
 line('Composição estimada por Jackson & Pollock (1978) ou Jackson, Pollock & Ward (1980), com conversão de Siri. Massa livre de gordura não equivale à massa muscular. Resultados não são diagnóstico. Fotos não incluídas por privacidade.',9);
 pdf.save('Gym-Club-avaliacao-'+b.assessed_on+'.pdf');
}
export async function assessmentPage({db,run,el,btn,field,sel,sec,main,user,coach,people,selected,show}){
 const root=sec('Avaliação Física Pro');root.className='gc-assess';
 el('small','Antropometria · Jackson & Pollock · histórico',root);
 const pick=coach?sel(root,'Aluno',[['','Selecione'],...people.map(p=>[p.id,p.name])]):null;
 if(pick&&people.some(p=>p.id===selected))pick.value=selected;
 const content=el('div',null,root);let sequence=0;
 const getName=id=>people.find(p=>p.id===id)?.name||'Minha avaliação';
 async function load(){
  const token=++sequence,id=coach?pick.value:user.id;content.replaceChildren();if(!id){el('p','Selecione um aluno para acessar as avaliações.',content);return}
  const status=el('p','Carregando avaliações…',content);
  try{
   const rows=await run(db.from('gc_assessments').select('*').eq('athlete',id).order('assessed_on',{ascending:true}).order('created_at',{ascending:true}));
   if(token!==sequence||!root.isConnected)return;
   status.remove();
   const tools=el('div',null,content);tools.className='gc-assess-tabs';
   const area=el('div',null,content);
   let tab='Evolução';
   const buttons={};
   const tabs=coach?['Evolução','Histórico','Nova avaliação']:['Evolução','Histórico'];
   function switchTab(t){tab=t;for(const [key,b] of Object.entries(buttons)){b.classList.toggle('active',key===t);b.setAttribute('aria-pressed',String(key===t))}area.replaceChildren();if(t==='Nova avaliação')editor(area,id,null);else if(t==='Histórico')history();else evolution()}
   for(const t of tabs)buttons[t]=btn(tools,t,()=>switchTab(t));
   function summary(parent,r){
    const result=composition(r);const grid=el('div',null,parent);grid.className='gc-assess-metrics';
    for(const [name,value,unit] of [['Peso',result.weight,'kg'],['Gordura corporal',result.fat,'%'],['Massa gorda',result.fatMass,'kg'],['Massa livre de gordura',result.lean,'kg'],['IMC',result.bmi,'kg/m²'],['Soma das dobras',result.sum,'mm'],['Densidade corporal',result.density,'g/cm³']]){
     const card=el('article',null,grid);el('strong',fmt(value,name==='Densidade corporal'?4:1)+(value==null?'':' '+unit),card);el('small',name,card);
    }
    el('small','Estimativas de composição corporal; massa livre de gordura não é massa muscular.',parent);
   }
   function evolution(){
    if(!rows.length){el('p','Nenhuma avaliação registrada.',area);if(coach)btn(area,'+ Nova avaliação',()=>switchTab('Nova avaliação'));return}
    const latest=rows.at(-1);el('h3','Última avaliação · '+dateLabel(latest.assessed_on),area);summary(area,latest);
    const charts=el('article',null,area);el('h3','Evolução',charts);const chartPick=sel(charts,'Indicador',[['fat','Percentual de gordura'],['composition','Composição corporal (kg)'],...metrics.filter(m=>m[0]!=='fat').map(m=>[m[0],m[1]+' ('+m[2]+')'])]);const graphArea=el('div',null,charts);function draw(){graphArea.replaceChildren();const m=chartPick.value==='composition'?metrics.filter(m=>['fatMass','lean'].includes(m[0])):metrics.filter(m=>m[0]===chartPick.value);graph(graphArea,rows,m,el)}chartPick.onchange=draw;draw();
    const comp=el('article',null,area);el('h3','Comparar avaliações',comp);
    const opts=rows.map((r,i)=>[r.id,dateLabel(r.assessed_on)+' · '+(i+1)]);
    const first=sel(comp,'Inicial',opts),last=sel(comp,'Atual',opts);first.value=rows[0].id;last.value=latest.id;
    const result=el('div',null,comp);const photos=el('div',null,comp);
    const getPair=()=>[rows.find(r=>r.id===first.value),rows.find(r=>r.id===last.value)];
    function drawCompare(){
     result.replaceChildren();photos.replaceChildren();const [a,b]=getPair();
     if(a.protocol!==b.protocol)el('p','Protocolos diferentes: a variação da composição corporal não será calculada.',result);
     const table=el('table',null,result);table.className='gc-assess-table';const head=el('tr',null,table);for(const h of ['Indicador','Inicial','Atual','Δ'])el('th',h,head);
     for(const m of comparison(a,b)){const row=el('tr',null,table);el('td',m.name+' ('+m.unit+')',row);el('td',fmt(m.x),row);el('td',fmt(m.y),row);el('td',m.delta==null?'—':(m.delta>0?'+':'')+fmt(m.delta)+(m.unit==='%'?' p.p.':''),row)}
     const bars=el('details',null,result);el('summary','Comparativo visual das circunferências',bars);
     for(const m of comparison(a,b).filter(x=>x.key.startsWith('m')&&x.x!=null&&x.y!=null)){const row=el('div',null,bars);el('small',m.name,row);const max=Math.max(Number(m.x),Number(m.y),1)*1.1;for(const [v,color] of [[m.x,'#c7a879'],[m.y,'#783f49']]){const wrap=el('div',null,row);wrap.className='gc-assess-bar';const bar=el('span',null,wrap);bar.style.width=(Number(v)/max*100)+'%';bar.style.background=color;el('small',fmt(v)+' cm',wrap)}}
     const asym=el('details',null,result);el('summary','Assimetria direita × esquerda',asym);for(const [n,i,j] of [['Braços',5,6],['Antebraços',7,8],['Coxas',9,10],['Panturrilhas',11,12]]){const x=b.measures?.[i],y=b.measures?.[j];el('p',n+': '+(x==null||y==null?'—':fmt(Math.abs(Number(x)-Number(y)))+' cm')+' de diferença absoluta',asym)}
    }
    first.onchange=last.onchange=drawCompare;drawCompare();
    btn(comp,'Comparar fotos',async()=>{const [a,b]=getPair();photos.replaceChildren();await photoCompare(photos,a,b)});
    btn(comp,'Baixar relatório PDF',()=>report(getName(id),...getPair()));
   }
   function history(){
    if(!rows.length)el('p','Nenhuma avaliação registrada.',area);
    for(const r of [...rows].reverse()){
     const card=el('article',null,area);el('h3',dateLabel(r.assessed_on),card);const c=composition(r);el('p',fmt(r.weight)+' kg · '+(c.fat==null?'Sem estimativa de gordura':fmt(c.fat)+'% gordura'),card);
     const d=el('details',null,card);el('summary','Ver medidas e resultado',d);summary(d,r);
     el('p','Protocolo: '+(r.protocol==='M'?'Masculino':'Feminino')+' · '+r.age+' anos · '+fmt(r.height)+' cm',d);
     for(let i=0;i<MEASURES.length;i++)el('p',MEASURES[i]+': '+fmt(r.measures?.[i])+' cm',d);
     for(let i=0;i<FOLDS.length;i++)el('p',FOLDS[i]+': '+fmt(r.folds?.[i])+' mm',d);
     if(r.notes)el('p',r.notes,d);
     btn(card,'PDF',()=>report(getName(id),r,r));
     if(Object.keys(r.photos||{}).length){const photos=el('div',null,card);btn(card,'Ver fotos',()=>photoCompare(photos,r,null))}
     if(coach&&r.author===user.id)btn(card,'Editar avaliação',()=>{area.replaceChildren();editor(area,id,r)});
    }
   }
   async function photoCompare(parent,a,b){
    parent.replaceChildren();el('h3','Comparação de fotos',parent);
    for(const pose of POSES){
     const row=el('div',null,parent);row.className='gc-assess-photo-row';el('b',pose,row);
     const columns=el('div',null,row);columns.className='gc-assess-photo-grid';
     for(const r of [a,b].filter(Boolean)){
      const cell=el('div',null,columns);el('small',dateLabel(r.assessed_on),cell);const path=r.photos?.[pose];if(!path){el('p','Sem foto',cell);continue}
      if(!path.startsWith(r.athlete+'/'+r.id+'/')){el('p','Foto indisponível.',cell);continue}
      try{const signed=await run(db.storage.from(bucket).createSignedUrl(path,300));if(!parent.isConnected)return;const img=el('img',null,cell);img.src=signed.signedUrl;img.alt=pose+' — '+dateLabel(r.assessed_on);img.loading='lazy';img.referrerPolicy='no-referrer'}catch{el('p','Não foi possível carregar a foto.',cell)}
     }
    }
   }
   function editor(parent,id,existing){
    if(!coach)return;const form=el('article',null,parent);form.className='gc-assess-editor';
    el('h3',existing?'Editar avaliação':'Nova avaliação',form);
    const stepTabs=el('div',null,form);stepTabs.className='gc-assess-tabs';
    const steps={};for(const t of ['Dados','Medidas','7 dobras','Resultado','Fotos']){const box=el('div',null,form);steps[t]=box}
    const stepBtns={};function step(t){for(const [k,box] of Object.entries(steps))box.hidden=k!==t;for(const [k,b] of Object.entries(stepBtns)){b.classList.toggle('active',k===t);b.setAttribute('aria-pressed',String(k===t))}if(t==='Resultado')preview()}
    for(const t of Object.keys(steps))stepBtns[t]=btn(stepTabs,t,()=>step(t));
    const d=steps.Dados,date=field(d,'Data da avaliação','date',existing?.assessed_on||today());date.max=today();
    const protocol=sel(d,'Protocolo Jackson & Pollock',[['','Selecione'],['M','Masculino (18–61 anos)'],['F','Feminino (18–55 anos)']]);protocol.value=existing?.protocol||'';
    const age=field(d,'Idade (anos)','number',existing?.age??'');age.min=18;age.max=110;age.step='1';
    function num(p,label,value,min,max){const input=field(p,label,'number',value??'');input.min=min;input.max=max;input.step='0.1';input.inputMode='decimal';return input}
    const weight=num(d,'Peso (kg)',existing?.weight,20,500),height=num(d,'Altura (cm)',existing?.height,90,250);
    el('small','Para adultos fora da faixa original do protocolo, registre peso e medidas sem estimativa de gordura.',d);
    btn(d,'Continuar',()=>step('Medidas'));
    const measures=MEASURES.map((n,i)=>num(steps.Medidas,n+' (cm)',existing?.measures?.[i],0.1,350));el('small','Medidas opcionais. Deixe em branco quando não aferidas.',steps.Medidas);btn(steps.Medidas,'Continuar',()=>step('7 dobras'));
    const folds=FOLDS.map((n,i)=>num(steps['7 dobras'],n+' (mm)',existing?.folds?.[i],0.1,100));el('small','As sete dobras são necessárias para calcular a composição. Use o mesmo procedimento de aferição entre avaliações.',steps['7 dobras']);
    btn(steps['7 dobras'],'Calcular',()=>step('Resultado'));
    const result=el('div',null,steps.Resultado);const notes=el('textarea',null,steps.Resultado);notes.maxLength=4000;notes.placeholder='Observações técnicas do treinador';notes.value=existing?.notes||'';notes.setAttribute('aria-label','Observações técnicas do treinador');
    btn(steps.Resultado,'Continuar',()=>step('Fotos'));
    const photoInputs=POSES.map(p=>{el('label',p,steps.Fotos);const input=el('input',null,steps.Fotos);input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Foto '+p);if(existing?.photos?.[p])el('small','Foto registrada; escolha um arquivo apenas para substituir.',steps.Fotos);return [p,input]});
    const consentLabel=el('label',null,steps.Fotos);const consent=el('input',null,consentLabel);consent.type='checkbox';consentLabel.className='gc-assess-consent';consentLabel.append(' Confirmo a autorização do aluno para registrar os dados e, se incluídas, as fotos privadas.');
    const message=el('p','',steps.Fotos);message.setAttribute('role','status');
    const record=()=>({athlete:id,assessed_on:date.value,protocol:protocol.value,age:Number(age.value),weight:Number(weight.value),height:Number(height.value),measures:measures.map(i=>i.value===''?null:Number(i.value)),folds:folds.every(i=>i.value==='')?null:folds.map(i=>i.value===''?null:Number(i.value)),notes:notes.value.trim()});
    function preview(){result.replaceChildren();try{const r=validateAssessment(record());summary(result,r);if(r.folds===null)el('p','Sem dobras: estimativa de gordura não calculada.',result)}catch(e){el('p',e.message,result)}}
    btn(steps.Fotos,'Salvar avaliação',async()=>{
     const r=validateAssessment(record());if(!consent.checked)throw Error('Confirme a autorização do aluno.');
     if(!root.isConnected||token!==sequence)throw Error('Reabra a avaliação antes de salvar.');
     const rid=existing?.id||crypto.randomUUID(),photos={...(existing?.photos||{})},uploaded=[];
     for(const [,input] of photoInputs){const file=input.files[0];if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024))throw Error('Fotos em JPG, PNG ou WebP, até 8 MB por arquivo.')}
     try{
      message.textContent='Salvando avaliação…';
      for(const [pose,input] of photoInputs){const file=input.files[0];if(!file)continue;const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type],path=id+'/'+rid+'/'+POSES.indexOf(pose)+'-'+crypto.randomUUID()+'.'+ext;
       await run(db.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false,cacheControl:'60'}));uploaded.push(path);photos[pose]=path;
      }
      const payload={...r,photos};
      if(existing){const {athlete,...changes}=payload;await run(db.from('gc_assessments').update(changes).eq('id',rid).eq('athlete',id).select('id').single());}
      else await run(db.from('gc_assessments').insert({...payload,id:rid,author:user.id}).select('id').single());
     }catch(e){if(uploaded.length)await db.storage.from(bucket).remove(uploaded).catch(()=>{});message.textContent='Não foi possível salvar.';throw e}
     message.textContent='Avaliação salva.';
     await load();
    });
    btn(form,'Voltar sem salvar',()=>{if(confirm('Descartar alterações não salvas?'))switchTab('Evolução')});step('Dados');
   }
   switchTab(rows.length||!coach?'Evolução':'Nova avaliação');
  }catch(e){if(token===sequence&&root.isConnected)status.textContent='Não foi possível carregar: '+e.message}
 }
 if(pick)pick.onchange=()=>load();
 await load();
}

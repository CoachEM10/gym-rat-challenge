/* Gym Club: evidence-based anamnesis report, calculated locally from saved answers. */
const refs=[
 ['CDC (2024) — Adult BMI Categories','https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html'],
 ['OMS (2011) — Waist circumference and waist-hip ratio','https://www.who.int/publications/i/item/9789241501491'],
 ['OPAS — Waist-to-Hip Ratio (classificação de risco)','https://recursos.opas.org.br/en/tools/waist-to-hip-ratio'],
 ['OMS (2020) — Physical activity and sedentary behaviour','https://www.who.int/publications/i/item/9789240015128'],
 ['NICE NG246 — Relação cintura-altura','https://www.nice.org.uk/guidance/ng246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity'],
 ['CDC (2024) — About sleep (faixas etárias)','https://www.cdc.gov/sleep/about/'],
 ['Watson et al. (2015) — AASM/SRS, Sleep 38:843–844','https://pubmed.ncbi.nlm.nih.gov/26039963/'],
 ['Blazey et al. (2023) — Revisão sistemática, IJBNPA 20:133','https://doi.org/10.1186/s12966-023-01532-z']
];
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const f=(v,d=1)=>v==null?'Não informado':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
function read(x,min,max,units=''){
 const m=norm(x).match(new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*(?:'+(units||'')+')?$','i'));
 if(!m)return null;const v=Number(m[1].replace(',','.'));return v>=min&&v<=max?v:null;
}
export function buildReport(answers={}){
 const get=(g,k)=>answers?.[g]?.[k]??'';
 const age=read(get('Dados pessoais','Idade'),0,120,'anos?'),adult=age!==null&&age>=20,adultActivity=age!==null&&age>=18;
 const sex=norm(get('Dados pessoais','Referência antropométrica (opcional)'));
 const special=norm(get('Saúde','Gestação atual (opcional)'));
 const pregnant=special==='sim';
 const useAdult=adult&&!pregnant;
 const w=read(get('Medidas','Peso (kg)'),20,500,'kg'),h=read(get('Medidas','Altura (cm)'),90,250,'cm'),waist=read(get('Medidas','Cintura (cm)'),25,250,'cm'),hip=read(get('Medidas','Quadril (cm)'),25,300,'cm');
 const bmi=w!==null&&h!==null?w/(h/100)**2:null,wh=waist!==null&&hip!==null?waist/hip:null;
 const sleep=read(get('Sono','Horas de sono'),0,24,'h|horas?'),quality=read(get('Sono','Qualidade do sono (0 a 10)'),0,10,'/10');
 const strength=read(get('Treino','Dias de musculação por semana (0 a 7)'),0,7,'dias?'),moderate=read(get('Treino','Minutos de aeróbico moderado por semana'),0,10080,'min|minutos?'),vigorous=read(get('Treino','Minutos de aeróbico vigoroso por semana'),0,10080,'min|minutos?');
 const aero=moderate!==null&&vigorous!==null?moderate+2*vigorous:null;
 const meals=read(get('Dieta','Número de refeições'),1,20,'refeicoes?|refeicao'),stress=read(get('Comportamento','Nível de estresse (0 a 10)'),0,10,'/10'),motivation=read(get('Comportamento','Motivação (0 a 10)'),0,10,'/10');
 const missing='Completar ou confirmar a informação antes de interpretar.';
 const cards=[];
 function add(name,value,status,detail,bar=null,kind='neutral'){cards.push({name,value,status,detail,bar,kind})}
 const bmiLabel=bmi===null?'':bmi<18.5?'Abaixo da faixa de referência':bmi<25?'Faixa de referência':bmi<30?'Sobrepeso':bmi<35?'Obesidade classe I':bmi<40?'Obesidade classe II':'Obesidade classe III';
 add('IMC',bmi===null?'—':f(bmi)+' kg/m²',bmi===null?'Sem dados':!useAdult?'Sem classificação automática':bmiLabel,bmi===null?missing:!useAdult?'Referências adultas a partir de 20 anos; gestação exige avaliação específica.':'Triagem, não diagnóstico; não distingue músculo e gordura. Interpretar junto de medidas e contexto.',bmi===null?null:{value:bmi,max:45,target:null,unit:'kg/m²'},bmi===null||!useAdult?'neutral':bmi>=18.5&&bmi<25?'good':'review');
 const cutoff=sex==='masculina'?0.90:sex==='feminina'?0.85:null,high=sex==='masculina'?1.00:sex==='feminina'?0.90:null;
 const rcqPurpose='A relação cintura-quadril (RCQ) é calculada dividindo a medida da cintura pela do quadril. Ela ajuda a entender a distribuição da gordura corporal, especialmente na região abdominal, além do que o peso sozinho mostra.';
 const rcqHealth='Por que acompanhar? A concentração de gordura abdominal está associada a maior risco de diabetes tipo 2, pressão alta e doenças cardiovasculares. O objetivo é acompanhar a saúde ao longo do tempo e orientar a avaliação de outros fatores de risco.';
 const rcqInterpretation=wh===null?'Para interpretar o resultado, informe as medidas da cintura e do quadril.':!useAdult||cutoff===null?'Sem classificação automática: confirme idade, referência antropométrica e condições de medida.':'Seu resultado: '+(wh>=high?'a RCQ está na faixa de risco substancialmente aumentado deste indicador. É recomendável conversar com um profissional de saúde para avaliar também pressão arterial, glicemia e colesterol.':wh>=cutoff?'a RCQ está na faixa de risco aumentado deste indicador. Acompanhe as medidas e converse com um profissional de saúde sobre outros fatores de risco.':'a RCQ está na faixa de menor risco deste indicador. Continue acompanhando a saúde; essa faixa não exclui outros fatores de risco.');
 const rcqDetail=[rcqPurpose,rcqHealth,rcqInterpretation,'A RCQ é um indicador de triagem, não um diagnóstico nem uma medida direta de gordura visceral.'].join('\n');
 add('RCQ',wh===null?'—':f(wh,2),wh===null?'Sem dados':!useAdult||cutoff===null?'Sem classificação automática':wh>=high?'Risco substancialmente aumentado':wh>=cutoff?'Risco aumentado':'Faixa de menor risco',rcqDetail,wh===null?null:{value:wh,max:1.3,target:useAdult?cutoff:null,unit:''},wh===null||!useAdult||cutoff===null?'neutral':wh>=cutoff?'review':'good');
 if(useAdult&&bmi!==null)cards[0].scale={value:bmi,min:10,max:50,digits:1,segments:[
 {to:18.5,color:'#D9A13C',label:'Baixo peso',range:'< 18,5'},
 {to:25,color:'#32915E',label:'Referência',range:'18,5 a < 25'},
 {to:30,color:'#E5C34D',label:'Sobrepeso',range:'25 a < 30'},
 {to:35,color:'#E59136',label:'Obesidade I',range:'30 a < 35'},
 {to:40,color:'#C94B43',label:'Obesidade II',range:'35 a < 40'},
 {to:50,color:'#8F263C',label:'Obesidade III',range:'≥ 40'}],note:'Faixa de referência: 18,5 a < 25 kg/m². Limites da régua são apenas visuais.'};
 if(useAdult&&wh!==null&&cutoff!==null)cards[1].scale={value:wh,min:.5,max:1.2,digits:2,segments:[
 {to:cutoff,color:'#32915E',label:'Menor risco',range:'< '+f(cutoff,2)},
 {to:high,color:'#E5B344',label:'Risco aumentado',range:f(cutoff,2)+' a < '+f(high,2)},
 {to:1.2,color:'#C94B43',label:'Risco substancialmente aumentado',range:'≥ '+f(high,2)}],note:'Referência '+sex+' (OPAS). Não há limite mínimo ideal universal; limites da régua são visuais.'};
 let sleepMin=age===null||age<18?null:age>=65?7:7;
 add('Sono — duração',sleep===null?'—':f(sleep)+' h/noite',sleep===null?'Sem dados':sleepMin===null?'Sem referência etária':sleep<sleepMin?'Abaixo da referência mínima':'Atinge a referência mínima',sleep===null?missing:'Adultos: em geral pelo menos 7 horas; necessidades variam com idade, recuperação e saúde. Duração isolada não garante sono adequado.',sleep===null?null:{value:sleep,max:12,target:sleepMin,unit:'h'},sleep===null||sleepMin===null?'neutral':sleep<sleepMin?'review':'good');
 add('Sono — qualidade percebida',quality===null?'—':f(quality,0)+'/10','Autorrelato, sem corte clínico',quality===null?missing:'Investigar despertares, sonolência e regularidade; a escala não é instrumento clínico validado.',quality===null?null:{value:quality,max:10,target:null,unit:'/10'});
 add('Musculação',strength===null?'—':f(strength,0)+' dias/sem',strength===null?'Sem dados':!adultActivity?'Sem referência adulta':strength>=2?'Atinge frequência de referência':'Abaixo da frequência de referência',strength===null?missing:'OMS: fortalecer grandes grupos musculares em 2 ou mais dias/semana, com intensidade adequada. Frequência não comprova volume ou qualidade.',strength===null?null:{value:strength,max:7,target:adultActivity?2:null,unit:'dias'},strength===null||!adultActivity?'neutral':strength>=2?'good':'review');
 add('Atividade aeróbica',aero===null?'—':f(aero,0)+' min eq./sem',aero===null?'Sem dados completos':!adultActivity?'Sem referência adulta':aero>=150?'Atinge mínimo de referência':'Abaixo do mínimo de referência',aero===null?'Informe minutos moderados e vigorosos, inclusive zero quando não realizados. Não somamos tempo de musculação como aeróbico.':'OMS: 150–300 min moderados ou 75–150 vigorosos/semana. Minutos equivalentes = moderados + 2 × vigorosos.',aero===null?null:{value:aero,max:Math.max(300,aero),target:adultActivity?150:null,unit:'min'},aero===null||!adultActivity?'neutral':aero>=150?'good':'review');
 add('Refeições',meals===null?'—':f(meals,0)+' por dia','Contexto alimentar, sem nota',meals===null?missing:'O número isolado não define qualidade da dieta ou adequação energética. Considerar rotina, ingestão e acompanhamento de nutricionista.',meals===null?null:{value:meals,max:Math.max(6,meals),target:null,unit:'refeições'});
 for(const [n,v] of [['Estresse percebido',stress],['Motivação',motivation]])add(n,v===null?'—':f(v,0)+'/10','Autorrelato, sem corte clínico',v===null?missing:'Explorar barreiras e preferências com o aluno; não equivale a diagnóstico.',v===null?null:{value:v,max:10,target:null,unit:'/10'});
 // Reference minimum only: do not invent an upper danger threshold for exercise or sleep.
 if(adultActivity&&sleep!==null)cards[2].scale={value:sleep,min:0,max:Math.max(12,sleep),digits:0,segments:[{to:7,color:'#E5B344',label:'Abaixo da referência mínima',range:'< 7 h'},{to:Math.max(12,sleep),color:'#32915E',label:'Atinge mínimo',range:'≥ 7 h'}],note:'Duração isolada não mede qualidade; não há zona de perigo universal nesta régua.'};
 if(adultActivity&&strength!==null)cards[4].scale={value:strength,min:0,max:7,digits:0,segments:[{to:2,color:'#E5B344',label:'Abaixo do mínimo',range:'< 2 dias'},{to:7,color:'#32915E',label:'Atinge mínimo',range:'≥ 2 dias'}],note:'Frequência não determina volume, intensidade ou recuperação.'};
 if(adultActivity&&aero!==null)cards[5].scale={value:aero,min:0,max:Math.max(360,aero+30),digits:0,segments:[{to:150,color:'#E5B344',label:'Abaixo do mínimo',range:'< 150 min'},{to:300,color:'#32915E',label:'Faixa recomendada',range:'150 a < 300 min'},{to:Math.max(360,aero+30),color:'#649B88',label:'Acima da faixa básica',range:'≥ 300 min'}],note:'Minutos equivalentes por semana; acima de 300 não significa perigo.'};
 const rca=waist!==null&&h!==null?waist/h:null;
 const rcaApplicable=useAdult&&bmi!==null&&bmi<35;
 const rcaStatus=rca===null?'Sem dados':!rcaApplicable||rca<.4?'Sem classificação automática':rca<.5?'Faixa de referência':rca<.6?'Risco aumentado':'Risco mais elevado';
 add('RCA — cintura-altura',rca===null?'—':f(rca,2),rcaStatus,'Cintura dividida pela altura (mesma unidade). NICE NG246: classificação em adultos com IMC abaixo de 35; não classificar gestação ou valores abaixo de 0,40. Não é diagnóstico.',null,rca===null||!rcaApplicable||rca<.4?'neutral':rca<.5?'good':'review');
 if(rca!==null&&rcaApplicable)cards.at(-1).scale={value:rca,min:.25,max:.9,digits:2,segments:[{to:.4,color:'#8A747C',label:'Sem classificação',range:'< 0,40'},{to:.5,color:'#32915E',label:'Referência',range:'0,40 a < 0,50'},{to:.6,color:'#E5B344',label:'Risco aumentado',range:'0,50 a < 0,60'},{to:.9,color:'#C94B43',label:'Risco mais elevado',range:'≥ 0,60'}],note:'NICE NG246 · Adultos com IMC < 35. Não indica emergência.'};
 const symptoms=norm(get('Saúde','Dor no peito, desmaios ou falta de ar incomum'));
 const negative=/^(nao|nenhum|nenhuma|nunca|nao tenho|nao sinto|nao apresento|sem sintomas)[.!]?$/.test(symptoms);
 const symptomReview=!!symptoms&&!negative;
 const attention=cards.filter(c=>c.kind==='review').map(c=>c.name);
 const priorities=[];
 if(symptomReview)priorities.push('Revisar resposta de segurança antes de intensificar treino; se houver dor no peito, desmaio ou falta de ar intensa agora, procurar atendimento de urgência.');
 else if(!symptoms)priorities.push('Completar triagem de sintomas e restrições antes de progredir o treino.');
 if(pregnant)priorities.push('Gestação declarada: avaliação e orientações específicas com profissional de saúde.');
 if(attention.length)priorities.push('Indicadores para revisar com o treinador: '+attention.join(', ')+'.');
 if(cards.some(c=>c.value==='—'))priorities.push('Completar dados ausentes ou ambíguos; respostas em texto livre não são convertidas em números por suposição.');
 priorities.push('Alinhar metas realistas à rotina, progressão de treino, sono e acompanhamento nutricional quando necessário.');
 return {age,w,h,waist,hip,cards,priorities,refs,symptomReview,goal:String(get('Dados pessoais','Objetivo principal')||'Não informado').slice(0,300),dateMeasure:String(get('Medidas','Data e condições da avaliação')||'Não informadas').slice(0,200)};
}
const palette={good:'#22734b',review:'#a46721',neutral:'#8a747c'};
function makeIcon(parent,el){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 76 110');svg.setAttribute('aria-hidden','true');svg.style.cssText='width:55px;height:80px;flex:none';svg.innerHTML='<circle cx="38" cy="15" r="11" fill="#783f49"/><path d="M38 30 L38 65 M17 47 L38 32 L59 47 M38 65 L23 98 M38 65 L53 98" fill="none" stroke="#783f49" stroke-width="10" stroke-linecap="round"/><path d="M23 54h30M21 70h34" stroke="#c7a879" stroke-width="3" stroke-dasharray="4 3"/>';parent.append(svg)}
const scalePosition=(value,scale)=>Math.max(0,Math.min(1,(value-scale.min)/(scale.max-scale.min)));
function riskScale(parent,scale,el){
 const block=el('div',null,parent);block.className='gc-risk-scale';
 const track=el('div',null,block);track.className='gc-risk-track';
 let prev=scale.min;for(const seg of scale.segments){const n=el('span',null,track);n.style.width=(seg.to-prev)/(scale.max-scale.min)*100+'%';n.style.background=seg.color;prev=seg.to}
 const marker=el('i',null,track);marker.className='gc-risk-marker';marker.style.left=scalePosition(scale.value,scale)*100+'%';marker.title='Resultado: '+f(scale.value,Math.max(scale.digits,1));track.setAttribute('role','img');track.setAttribute('aria-label','Resultado '+f(scale.value,Math.max(scale.digits,1))+'; '+scale.segments.map(seg=>seg.label+' '+seg.range).join('; '));
 const ticks=el('div',null,block);ticks.className='gc-risk-ticks';if(scale.segments.length===3)ticks.classList.add('gc-risk-ticks-stagger');for(const seg of scale.segments.slice(0,-1)){const t=el('span',f(seg.to,scale.digits),ticks);t.style.left=scalePosition(seg.to,scale)*100+'%'}
 const legend=el('div',null,block);legend.className='gc-risk-legend';for(const seg of scale.segments){const item=el('div',null,legend);const swatch=el('i',null,item);swatch.style.background=seg.color;el('span',seg.label+' · '+seg.range,item)}
 el('small',scale.note,block);
}
function bar(parent,c,el){if(c.scale){riskScale(parent,c.scale,el);return}if(!c.bar)return;const b=c.bar;const track=el('div',null,parent);track.className='gc-report-track';const fill=el('span',null,track);fill.style.width=Math.min(100,b.value/b.max*100)+'%';fill.style.background=palette[c.kind];if(b.target!=null){const marker=el('i',null,track);marker.style.left=Math.min(100,b.target/b.max*100)+'%';marker.title='Referência: '+f(b.target,2)+' '+b.unit}el('small', '0 — '+f(b.max, b.max<2?2:0)+' '+b.unit+(b.target==null?'':' · referência '+f(b.target,b.target<2?2:0)),parent)}
// PDF rendered entirely on the device; no answers are sent to an external PDF service.
const pdfColors={wine:[120,63,73],deep:[81,35,46],gold:[232,214,184],ink:[35,31,32],muted:[91,80,84],paper:[248,245,241],line:[222,209,210],white:[255,255,255],good:[34,115,75],review:[151,88,25],neutral:[107,97,103]};
const pdfLabels={good:'Dentro da referência',review:'Revisar',neutral:'Contexto / dados pendentes'};
export async function createReportPDF(report,name,date,notes=''){
 const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 pdf.setProperties({title:'Gym Club | Relatório de acompanhamento',subject:'Indicadores da anamnese',author:'EM Squad | Gym Club'});
 const C=pdfColors;let y=0,section='';
 const fill=c=>pdf.setFillColor(...c),stroke=c=>pdf.setDrawColor(...c),ink=c=>pdf.setTextColor(...c);
 function lines(t,w,size=10,bold=false){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);return pdf.splitTextToSize(String(t??''),w)}
 function write(t,x,yy,{size=10,bold=false,color=C.ink,align='left'}={}){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);ink(color);pdf.text(String(t),x,yy,{align});}
 function round(x,yy,w,h,c,border=null){fill(c);if(border){stroke(border);pdf.setLineWidth(.3)}pdf.roundedRect(x,yy,w,h,2.5,2.5,border?'FD':'F')}
 function header(title,sub){
  section=title;fill(C.paper);pdf.rect(0,0,210,297,'F');fill(C.deep);pdf.rect(0,0,210,34,'F');fill(C.gold);pdf.rect(0,34,210,1.2,'F');
  write('GC',14,17,{size:24,bold:true,color:C.gold});write('GYM CLUB',41,12,{size:12,bold:true,color:C.white});write('EM SQUAD  |  ACOMPANHAMENTO INDIVIDUAL',41,19,{size:8,color:C.gold});
  write(title,14,29,{size:11,bold:true,color:C.white});write(sub,14,43,{size:9,color:C.muted});y=51;
 }
 function page(title,sub='Relatório de anamnese • uso individual'){pdf.addPage();header(title,sub)}
 function ensure(h){if(y+h>274)page(section+' (continuação)')}
 function paragraph(t,{size=10,bold=false,color=C.ink,space=3}={}){const l=lines(t,182,size,bold);for(const x of l){ensure(6);write(x,14,y,{size,bold,color});y+=size*.43+1}y+=space}
 function heading(t){ensure(14);y+=3;write(t,14,y,{size:13,bold:true,color:C.deep});y+=6}
 function key(x,yy,w,label,val){round(x,yy,w,23,C.white,C.line);write(label,x+4,yy+7,{size:8,bold:true,color:C.muted});write(val,x+4,yy+17,{size:15,bold:true,color:C.deep})}
 function person(x,yy){
  fill(C.wine);pdf.circle(x,yy+7,4.6,'F');stroke(C.wine);pdf.setLineWidth(3.8);pdf.setLineCap('round');pdf.line(x,yy+15,x,yy+35);pdf.line(x,yy+16,x-12,yy+25);pdf.line(x,yy+16,x+12,yy+25);pdf.line(x,yy+35,x-8,yy+52);pdf.line(x,yy+35,x+8,yy+52);stroke(C.gold);pdf.setLineWidth(1);pdf.line(x-8,yy+28,x+8,yy+28);pdf.line(x-9,yy+36,x+9,yy+36);pdf.setLineCap('butt');
 }
 function card(c){
  const detail=lines(c.detail,172,9),status=lines(c.status,172,9,true),scaleNote=c.scale?lines(c.scale.note,169,8):[],barH=c.scale?18+c.scale.segments.length*4+scaleNote.length*4:c.bar?13:0;
  const h=23+status.length*4+detail.length*4+barH;ensure(h+5);
  round(14,y,182,h,C.white,C.line);fill(C[c.kind]||C.neutral);pdf.rect(14,y+4,2.2,h-8,'F');
  write(c.name,20,y+7,{size:11,bold:true,color:C.deep});write(c.value,20,y+16,{size:16,bold:true});
  let pos=y+22;for(const l of status){write(l,20,pos,{size:9,bold:true,color:C[c.kind]||C.neutral});pos+=4}
  if(c.scale){
   const b=c.scale,w=169,x=20;let prev=b.min;
   for(const seg of b.segments){fill(seg.color.slice(1).match(/../g).map(t=>parseInt(t,16)));pdf.rect(x+w*scalePosition(prev,b),pos+2,w*(seg.to-prev)/(b.max-b.min),4,'F');prev=seg.to}
   const marker=x+w*scalePosition(b.value,b);stroke(C.ink);pdf.setLineWidth(.7);pdf.line(marker,pos,marker,pos+8);fill(C.ink);pdf.triangle(marker-1.7,pos-1,marker+1.7,pos-1,marker,pos+2,'F');
   for(const seg of b.segments.slice(0,-1))write(f(seg.to,b.digits),x+w*scalePosition(seg.to,b),pos+11,{size:8,color:C.muted,align:'center'});
   pos+=17;
   for(const seg of b.segments){fill(seg.color.slice(1).match(/../g).map(t=>parseInt(t,16)));pdf.rect(x,pos-2.5,3,3,'F');write(seg.label+' | '+seg.range,x+5,pos,{size:8,color:C.ink});pos+=4}
   for(const l of scaleNote){write(l,x,pos,{size:8,color:C.muted});pos+=4}
   pos+=1;
  }else if(c.bar){const b=c.bar,w=169;round(20,pos,w,3,C.line);fill(C[c.kind]||C.neutral);pdf.rect(20,pos,w*Math.max(0,Math.min(1,b.value/b.max)),3,'F');if(b.target!=null){stroke(C.ink);pdf.setLineWidth(.45);const x=20+w*Math.min(1,b.target/b.max);pdf.line(x,pos-1.5,x,pos+4.5)}pos+=8;write('Escala: 0 a '+f(b.max,b.max<2?2:0)+' '+b.unit+(b.target==null?'':' | Referência: '+f(b.target,b.target<2?2:0)),20,pos,{size:8,color:C.muted});pos+=5}
  for(const l of detail){write(l,20,pos,{size:9,color:C.muted});pos+=4}y+=h+5;
 }
 header('01 / PERFIL E ANTROPOMETRIA','Dados informados na anamnese de '+date);
 paragraph(name,{size:19,bold:true,color:C.deep,space:2});
 paragraph('Objetivo: '+report.goal,{size:10,space:4});
 ensure(66);const top=y;round(14,top,182,64,C.white,C.line);person(36,top+4);
 key(57,top+5,65,'PESO',report.w==null?'—':f(report.w)+' kg');key(126,top+5,65,'ALTURA',report.h==null?'—':f(report.h,0)+' cm');key(57,top+31,65,'CINTURA',report.waist==null?'—':f(report.waist)+' cm');key(126,top+31,65,'QUADRIL',report.hip==null?'—':f(report.hip)+' cm');y=top+70;
 paragraph('Condições da medida: '+report.dateMeasure,{size:9,color:C.muted});
 heading('Indicadores antropométricos');[...report.cards.slice(0,2),...report.cards.filter(c=>c.name.startsWith('RCA'))].forEach(card);
 page('02 / SONO, TREINO E RECUPERAÇÃO');
 report.cards.slice(2,6).forEach(card);
 page('03 / HÁBITOS E ACOMPANHAMENTO');
 report.cards.slice(6).filter(c=>!c.name.startsWith('RCA')).forEach(card);
 heading('Prioridades do acompanhamento');for(let i=0;i<report.priorities.length;i++)paragraph((i+1)+'. '+report.priorities[i],{size:10,space:2});
 if(notes.trim()){heading('Parecer do treinador');paragraph(notes.trim(),{size:11})}
 page('04 / REFERÊNCIAS E CRITÉRIOS');
 paragraph('Leitura dos resultados',{size:13,bold:true,color:C.deep});paragraph('Verde: faixa de referência ou menor risco. Amarelo, laranja e vermelho: categorias de atenção crescente conforme o indicador; baixo peso também merece revisão. Cinza: informação contextual, insuficiente ou sem corte validado. As cores não indicam emergência, diagnóstico ou escore geral de saúde.');
 paragraph('Dados autorrelatados, sujeitos a confirmação. O IMC não distingue músculo de gordura. O RCQ depende de medidas corretas e da referência antropométrica aplicável. Não prescreve dieta, não atesta aptidão e não substitui avaliação clínica.',{size:10});
 heading('Fontes científicas');for(let i=0;i<refs.length;i++){paragraph((i+1)+'. '+refs[i][0],{size:10,bold:true,space:0});paragraph(refs[i][1],{size:8,color:C.muted,space:3})}
 const count=pdf.getNumberOfPages();for(let i=1;i<=count;i++){pdf.setPage(i);stroke(C.line);pdf.setLineWidth(.3);pdf.line(14,283,196,283);write('GYM CLUB  |  Documento individual e confidencial',14,289,{size:8,color:C.muted});write(String(i).padStart(2,'0')+' / '+String(count).padStart(2,'0'),196,289,{size:8,color:C.muted,align:'right'})}
 return pdf;
}
export function renderAnamReport(parent,{row,name,el,btn,student=false}){
 parent.replaceChildren();if(!row){el('p','O relatório será gerado automaticamente assim que uma anamnese for salva.',parent);return}
 const report=buildReport(row.answers),date=new Date(row.created_at).toLocaleDateString('pt-BR');
 const h=el('div',null,parent);h.className='gc-report-intro';makeIcon(h,el);const copy=el('div',null,h);el('h3','Relatório científico de acompanhamento',copy);el('p',name+' · '+date,copy);el('small','Triagem por indicadores, não diagnóstico ou atestado de condição física.',copy);
 el('p','Objetivo: '+report.goal,parent);
 el('small','Dados da própria anamnese · '+report.dateMeasure,parent);
 const levels=el('div',null,parent);levels.className='gc14-report-levels';const grid=el('div',null,parent);grid.className='gc-report-grid';const levelCards=[];
 for(const c of report.cards){const card=el('article',null,grid);el('h4',c.name==='IMC'?'IMC · índice de massa corporal':c.name==='RCQ'?'RCQ · relação cintura/quadril':c.name,card);el('strong',c.value,card);const status=el('p',c.status,card);status.className='gc-report-status';status.style.borderLeft='4px solid '+palette[c.kind];const detail=el('details',null,card);el('summary','Entenda este resultado',detail);bar(detail,c,el);if(c.name==='RCQ'){const meaning=el('div',null,detail);meaning.className='gc-rcq-explanation';for(const paragraph of c.detail.split('\n'))el('p',paragraph,meaning)}else el('small',c.detail,detail);levelCards.push({card,detail,c})}
 const priorities=el('details',null,parent);el('summary','Pontos para revisar com o aluno',priorities);const list=el('ul',null,priorities);for(const p of report.priorities)el('li',p,list);
 const sources=el('details',null,parent);el('summary','Referências e critérios científicos',sources);for(const [label,url] of refs){const p=el('p',null,sources);const a=el('a',label,p);a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
 const options=[];function selectLevel(level){for(let i=0;i<levelCards.length;i++){const {card,detail}=levelCards[i];card.hidden=level==='Resumo'&&i>=4;detail.open=level==='Científico'}priorities.hidden=level==='Resumo';sources.hidden=level!=='Científico';sources.open=level==='Científico';for(const b of options)b.setAttribute('aria-pressed',String(b.textContent===level))}for(const level of ['Resumo','Detalhado','Científico']){const b=btn(levels,level,()=>selectLevel(level));options.push(b)}selectLevel('Resumo');el('p','Confira as medidas e o contexto antes de compartilhar. Nenhuma resposta ausente é presumida. Não gera dieta.',parent);
 const exportBox=el('details',null,parent);el('summary',student?'Baixar meu relatório':'Baixar ou compartilhar relatório com o aluno',exportBox);el('label',student?'Minhas observações (opcional, somente neste PDF)':'Parecer do treinador (opcional, somente neste PDF)',exportBox);const notes=el('textarea',null,exportBox);notes.maxLength=2500;notes.placeholder='Observações e próximos passos';notes.setAttribute('aria-label','Parecer do treinador');
 const reviewed=el('label',null,exportBox);const check=el('input',null,reviewed);check.type='checkbox';check.style.width='auto';reviewed.append(student?' Confirmo que desejo exportar meu relatório.':' Revisei os resultados e confirmo que posso compartilhar o relatório com este aluno.');
 const actions=el('div',null,exportBox);actions.className='gc-report-actions';
 const status=el('p','Revise os dados para preparar o PDF individual.',actions);status.setAttribute('role','status');
 let prepared=null;let version=0;
 const safeName=String(name||'aluno').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'aluno';
 const filename='Gym-Club-Relatorio-'+safeName+'-'+date.replace(/\//g,'-')+'.pdf';
 function invalidate(){version++;prepared=null;download.disabled=true;share.disabled=true;status.textContent='Revise os dados e prepare o PDF novamente.'}
 const prepare=btn(actions,'Preparar relatório em PDF',async()=>{if(!check.checked)throw Error('Revise o relatório antes de exportar.');const v=++version;prepared=null;download.disabled=true;share.disabled=true;status.textContent='Gerando relatório…';try{const pdf=await createReportPDF(report,name,date,notes.value);if(v!==version||!parent.isConnected||!check.checked)return;const blob=pdf.output('blob');const file=new File([blob],filename,{type:'application/pdf'});prepared={pdf,file};download.disabled=false;share.disabled=!(typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]}));status.textContent=share.disabled?'PDF pronto. Baixe o arquivo e envie pelo WhatsApp ou e-mail.':'PDF pronto. Baixe ou compartilhe o arquivo pelo menu do celular.'}catch(e){status.textContent='Não foi possível gerar o PDF. Tente novamente com conexão à internet.';throw e}});
 const download=btn(actions,'Baixar PDF',()=>{if(!check.checked||!prepared)throw Error('Prepare o relatório primeiro.');prepared.pdf.save(filename)});
 const share=btn(actions,'Compartilhar PDF',async()=>{if(!check.checked||!prepared)throw Error('Prepare o relatório primeiro.');try{await navigator.share({files:[prepared.file],title:'Gym Club — Relatório individual'});status.textContent='Arquivo encaminhado ao aplicativo de compartilhamento.'}catch(e){if(e.name==='AbortError')return;status.textContent='Compartilhamento indisponível. Baixe o PDF e anexe no WhatsApp.'}});
 download.disabled=true;share.disabled=true;notes.addEventListener('input',invalidate);check.addEventListener('change',invalidate);
 el('small','O arquivo não é enviado automaticamente. Selecione a aluna correta no WhatsApp ou no aplicativo de sua preferência.',actions);
}

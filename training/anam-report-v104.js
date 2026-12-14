/* Gym Club: evidence-based anamnesis report, calculated locally from saved answers. */
const refs=[
 ['CDC (2024) — Adult BMI Categories','https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html'],
 ['OMS (2011) — Waist circumference and waist-hip ratio','https://www.who.int/publications/i/item/9789241501491'],
 ['OMS (2020) — Physical activity and sedentary behaviour','https://www.who.int/publications/i/item/9789240015128'],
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
 const bmiLabel=bmi===null?'':bmi<18.5?'Abaixo da faixa de referência':bmi<25?'Faixa de referência':bmi<30?'Sobrepeso (classificação IMC)':'Faixa de obesidade (IMC)';
 add('IMC',bmi===null?'—':f(bmi)+' kg/m²',bmi===null?'Sem dados':!useAdult?'Sem classificação automática':bmiLabel,bmi===null?missing:!useAdult?'Referências adultas a partir de 20 anos; gestação exige avaliação específica.':'Triagem, não diagnóstico; não distingue músculo e gordura. Interpretar junto de medidas e contexto.',bmi===null?null:{value:bmi,max:45,target:null,unit:'kg/m²'},bmi===null||!useAdult?'neutral':bmi>=18.5&&bmi<25?'good':'review');
 const cutoff=sex==='masculina'?0.90:sex==='feminina'?0.85:null;
 add('RCQ',wh===null?'—':f(wh,2),wh===null?'Sem dados':!useAdult||cutoff===null?'Sem classificação automática':wh>=cutoff?'Acima do limiar de triagem':'Abaixo do limiar de triagem',wh===null?missing:!useAdult||cutoff===null?'Confirme idade, referência antropométrica e condições de medida; não inferimos sexo.':'Cintura ÷ quadril. Limiar OMS '+f(cutoff,2)+'; risco varia com população e contexto. Não é diagnóstico.',wh===null?null:{value:wh,max:1.3,target:useAdult?cutoff:null,unit:''},wh===null||!useAdult||cutoff===null?'neutral':wh>=cutoff?'review':'good');
 let sleepMin=age===null||age<18?null:age>=65?7:7;
 add('Sono — duração',sleep===null?'—':f(sleep)+' h/noite',sleep===null?'Sem dados':sleepMin===null?'Sem referência etária':sleep<sleepMin?'Abaixo da referência mínima':'Atinge a referência mínima',sleep===null?missing:'Adultos: em geral pelo menos 7 horas; necessidades variam com idade, recuperação e saúde. Duração isolada não garante sono adequado.',sleep===null?null:{value:sleep,max:12,target:sleepMin,unit:'h'},sleep===null||sleepMin===null?'neutral':sleep<sleepMin?'review':'good');
 add('Sono — qualidade percebida',quality===null?'—':f(quality,0)+'/10','Autorrelato, sem corte clínico',quality===null?missing:'Investigar despertares, sonolência e regularidade; a escala não é instrumento clínico validado.',quality===null?null:{value:quality,max:10,target:null,unit:'/10'});
 add('Musculação',strength===null?'—':f(strength,0)+' dias/sem',strength===null?'Sem dados':!adultActivity?'Sem referência adulta':strength>=2?'Atinge frequência de referência':'Abaixo da frequência de referência',strength===null?missing:'OMS: fortalecer grandes grupos musculares em 2 ou mais dias/semana, com intensidade adequada. Frequência não comprova volume ou qualidade.',strength===null?null:{value:strength,max:7,target:adultActivity?2:null,unit:'dias'},strength===null||!adultActivity?'neutral':strength>=2?'good':'review');
 add('Atividade aeróbica',aero===null?'—':f(aero,0)+' min eq./sem',aero===null?'Sem dados completos':!adultActivity?'Sem referência adulta':aero>=150?'Atinge mínimo de referência':'Abaixo do mínimo de referência',aero===null?'Informe minutos moderados e vigorosos, inclusive zero quando não realizados. Não somamos tempo de musculação como aeróbico.':'OMS: 150–300 min moderados ou 75–150 vigorosos/semana. Minutos equivalentes = moderados + 2 × vigorosos.',aero===null?null:{value:aero,max:Math.max(300,aero),target:adultActivity?150:null,unit:'min'},aero===null||!adultActivity?'neutral':aero>=150?'good':'review');
 add('Refeições',meals===null?'—':f(meals,0)+' por dia','Contexto alimentar, sem nota',meals===null?missing:'O número isolado não define qualidade da dieta ou adequação energética. Considerar rotina, ingestão e acompanhamento de nutricionista.',meals===null?null:{value:meals,max:Math.max(6,meals),target:null,unit:'refeições'});
 for(const [n,v] of [['Estresse percebido',stress],['Motivação',motivation]])add(n,v===null?'—':f(v,0)+'/10','Autorrelato, sem corte clínico',v===null?missing:'Explorar barreiras e preferências com o aluno; não equivale a diagnóstico.',v===null?null:{value:v,max:10,target:null,unit:'/10'});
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
function bar(parent,c,el){if(!c.bar)return;const b=c.bar;const track=el('div',null,parent);track.className='gc-report-track';const fill=el('span',null,track);fill.style.width=Math.min(100,b.value/b.max*100)+'%';fill.style.background=palette[c.kind];if(b.target!=null){const marker=el('i',null,track);marker.style.left=Math.min(100,b.target/b.max*100)+'%';marker.title='Referência: '+f(b.target,2)+' '+b.unit}el('small', '0 — '+f(b.max, b.max<2?2:0)+' '+b.unit+(b.target==null?'':' · referência '+f(b.target,b.target<2?2:0)),parent)}
async function downloadPDF(report,name,date,notes){
 const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');
 const pdf=new jsPDF();let y=0;
 const header=()=>{pdf.setFillColor(81,35,46);pdf.rect(0,0,210,22,'F');pdf.setTextColor(255);pdf.setFont('helvetica','bold');pdf.setFontSize(14);pdf.text('EM SQUAD | GYM CLUB',13,14);y=32};
 const ensure=h=>{if(y+h>281){pdf.addPage();header()}};
 function text(t,size=10,bold=false,color=[25,25,25]){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...color);for(const line of pdf.splitTextToSize(String(t),184)){ensure(size*.43+2);pdf.text(line,13,y);y+=size*.43+2}}
 header();pdf.setFillColor(120,63,73);pdf.circle(187,32,3,'F');pdf.setDrawColor(120,63,73);pdf.setLineWidth(2.5);pdf.line(187,37,187,48);pdf.line(187,38,181,43);pdf.line(187,38,193,43);pdf.line(187,48,182,56);pdf.line(187,48,192,56);pdf.setDrawColor(199,168,121);pdf.setLineWidth(.7);pdf.line(180,45,194,45);text('Relatório de anamnese',15,true);text('Triagem e acompanhamento',10);text(name+' · '+date,11,true);y=Math.max(y,61);text('Objetivo: '+report.goal);text('Medidas autorrelatadas: '+report.dateMeasure);
 text('Peso: '+f(report.w)+' kg | Altura: '+f(report.h)+' cm | Cintura: '+f(report.waist)+' cm | Quadril: '+f(report.hip)+' cm');
 text('Indicadores individuais',13,true);
 for(const c of report.cards){ensure(43);text(c.name+'  |  '+c.value,12,true,[81,35,46]);text(c.status,10,true);if(c.bar){let b=c.bar;pdf.setFillColor(234,229,225);pdf.roundedRect(13,y,184,3,1,1,'F');const rgb=c.kind==='good'?[34,115,75]:c.kind==='review'?[164,103,33]:[138,116,124];pdf.setFillColor(...rgb);pdf.rect(13,y,184*Math.min(1,b.value/b.max),3,'F');if(b.target!=null){pdf.setDrawColor(20);const x=13+184*Math.min(1,b.target/b.max);pdf.line(x,y-1,x,y+4)}y+=8;text('Escala: 0 a '+f(b.max,b.max<2?2:0)+' '+b.unit+(b.target==null?'':' | Referência '+f(b.target,b.target<2?2:0)),8)}text(c.detail,9);y+=3}
 text('Prioridades de acompanhamento',13,true);for(const p of report.priorities)text('• '+p);
 if(notes.trim()){text('Parecer do treinador',13,true);text(notes.trim())}
 text('Limitações',13,true);text('Gerado de respostas autorrelatadas. Sem diagnóstico, escore global de saúde ou prescrição alimentar. Não substitui avaliação clínica. Classificações adultas não se aplicam automaticamente a crianças e gestantes. Medidas e protocolos devem ser confirmados.');
 text('Referências científicas',13,true);for(const [label,url] of refs){text(label,9,true);text(url,8);y+=1}
 pdf.save('Gym-Club-relatorio-anamnese.pdf');
}
export function renderAnamReport(parent,{row,name,el,btn}){
 parent.replaceChildren();if(!row){el('p','O relatório será gerado automaticamente assim que uma anamnese for salva.',parent);return}
 const report=buildReport(row.answers),date=new Date(row.created_at).toLocaleDateString('pt-BR');
 const h=el('div',null,parent);h.className='gc-report-intro';makeIcon(h,el);const copy=el('div',null,h);el('h3','Relatório científico de acompanhamento',copy);el('p',name+' · '+date,copy);el('small','Triagem por indicadores, não diagnóstico ou atestado de condição física.',copy);
 el('p','Objetivo: '+report.goal,parent);
 el('small','Dados da própria anamnese · '+report.dateMeasure,parent);
 const grid=el('div',null,parent);grid.className='gc-report-grid';
 for(const c of report.cards){const card=el('article',null,grid);el('h4',c.name,card);el('strong',c.value,card);const status=el('p',c.status,card);status.className='gc-report-status';status.style.borderLeft='4px solid '+palette[c.kind];bar(card,c,el);el('small',c.detail,card)}
 el('h3','Prioridades para revisão do treinador',parent);const list=el('ul',null,parent);for(const p of report.priorities)el('li',p,list);
 const sources=el('details',null,parent);el('summary','Referências e critérios científicos',sources);for(const [label,url] of refs){const p=el('p',null,sources);const a=el('a',label,p);a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
 el('p','Confira as medidas e o contexto antes de compartilhar. Nenhuma resposta ausente é presumida. Não gera dieta.',parent);
 el('label','Parecer do treinador (opcional, somente neste PDF)',parent);const notes=el('textarea',null,parent);notes.maxLength=2500;notes.placeholder='Observações e próximos passos';notes.setAttribute('aria-label','Parecer do treinador');
 const reviewed=el('label',null,parent);const check=el('input',null,reviewed);check.type='checkbox';check.style.width='auto';reviewed.append(' Revisei os resultados e confirmo que posso compartilhar o relatório com este aluno.');
 btn(parent,'Baixar relatório científico (PDF)',async()=>{if(!check.checked)throw Error('Revise o relatório antes de exportar.');await downloadPDF(report,name,date,notes.value)});
}

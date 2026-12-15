import {renderScience} from './em-science-v33.js?v=3302';
/* EM 33: reviewed reference index and deterministic professional tools. No external calls. */
export const evidence=[
 {id:'acsm26',title:'ACSM — Resistance Training Prescription (2026)',url:'https://pubmed.ncbi.nlm.nih.gov/41843416/',scope:'Adultos saudáveis; força, hipertrofia e desempenho.',note:'Treino resistido progressivo; volume e carga podem influenciar resultados de modo específico ao objetivo. Não existe configuração universal.'},
 {id:'rir24',title:'Robinson et al. — Proximity to Failure (2024)',url:'https://pubmed.ncbi.nlm.nih.gov/38970765/',scope:'Meta-regressões com RIR estimado.',note:'Proximidade da falha pode influenciar hipertrofia; estimativas e relação dose-resposta têm incerteza.'},
 {id:'failure23',title:'Refalo et al. — Proximity-to-Failure (2023)',url:'https://pubmed.ncbi.nlm.nih.gov/36334240/',scope:'Revisão sistemática e meta-análise.',note:'Falha momentânea não é requisito demonstrado para hipertrofia; compare esforço e volume.'},
 {id:'issn17',title:'ISSN — Protein and Exercise (2017)',url:'https://pubmed.ncbi.nlm.nih.gov/28642676/',scope:'Pessoas saudáveis fisicamente ativas.',note:'Revisar ingestão proteica total e distribuição junto ao nutricionista, sem definir meta individual nesta ferramenta.'},
 {id:'ioc23',title:'IOC — REDs consensus (2023)',url:'https://bjsm.bmj.com/content/57/17/1073',scope:'Atletas; disponibilidade energética e saúde.',note:'Baixa disponibilidade energética problemática pode prejudicar saúde e desempenho; avaliação individual por equipe qualificada.'}
];
const movement=[
 ['squat','Agachamento','Dominante de joelho e quadril','Quadríceps / glúteos','Carga livre ou guiada; estabilidade variável'],
 ['press','Leg press','Dominante de joelho e quadril','Quadríceps / glúteos','Apoio externo; geometria depende da máquina'],
 ['extension','Cadeira extensora','Extensão de joelho','Quadríceps','Apoio externo; alavanca da máquina'],
 ['hinge','Levantamento romeno','Dobradiça de quadril','Posteriores / glúteos','Controle do tronco e quadril'],
 ['curl','Flexora','Flexão de joelho','Posteriores','Apoio externo; posição e máquina variam'],
 ['thrust','Elevação pélvica','Extensão de quadril','Glúteos','Apoio no tronco; carga e amplitude variáveis'],
 ['row','Remada','Tração horizontal','Dorsais / upper back','Apoio depende da variante'],
 ['pulldown','Puxada','Tração vertical','Dorsais','Apoio externo e pegada variável'],
 ['bench','Supino','Empurrar horizontal','Peitoral / tríceps','Apoio e estabilidade dependem da variante'],
 ['lateral','Elevação lateral','Abdução de ombro','Deltoide lateral','Perfil de resistência varia com equipamento']
];
export function compareMovement(a,b){const x=movement.find(r=>r[0]===a),y=movement.find(r=>r[0]===b);if(!x||!y||a===b)return null;return {first:x,second:y,samePattern:x[2]===y[2],sameTarget:x[3]===y[3]}}
export function readMethodPrefs(user,storage=globalThis.localStorage){const defaults={style:'balanced',methods:'conservative'};try{const x=JSON.parse(storage.getItem('gc.em33.preferences:'+user)||'null');return {style:['balanced','simple','volume'].includes(x?.style)?x.style:defaults.style,methods:['conservative','optional'].includes(x?.methods)?x.methods:defaults.methods}}catch{return defaults}}
export function renderEM33(parent,{el,btn,sel,show,user}){
 const root=el('details',null,parent);root.className='gc-simple-module';el('summary','EM Lab · ciência e ferramentas profissionais',root);
 const refs=el('details',null,root);el('summary','Biblioteca científica · 5 referências verificadas',refs);el('small','Seleção inicial revisada em 15/12/2026; não é revisão sistemática própria nem atualização automática.',refs);
 for(const r of evidence){const c=el('article',null,refs);const a=el('a',r.title,c);a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';el('small',r.scope,c);el('p',r.note,c)}
 renderScience(root,{el,sel});
 const bio=el('details',null,root);el('summary','EM Biomechanics · comparar movimentos',bio);const choices=movement.map(x=>[x[0],x[1]]),a=sel(bio,'Exercício de referência',choices),b=sel(bio,'Possível alternativa',choices);b.value='press';const out=el('div',null,bio);
 function draw(){out.replaceChildren();const r=compareMovement(a.value,b.value);if(!r){el('p','Selecione movimentos diferentes.',out);return}for(const x of [r.first,r.second]){el('h3',x[1],out);el('p',x[2]+' · '+x[3],out);el('small',x[4],out)}el('p',r.samePattern?'Padrão geral semelhante; confira diferenças individuais.':'Padrões diferentes; não são equivalentes automáticos.',out);el('small','Comparação qualitativa, sem estimar torque, ativação, segurança individual ou percentual de recrutamento. Confira técnica, equipamento, amplitude tolerada e objetivo.',out)}a.onchange=b.onchange=draw;draw();
 const nutrition=el('details',null,root);el('summary','EM Nutrition · roteiro educacional',nutrition);for(const line of ['Verificar fontes, porções e dados ausentes na tabela nutricional.','Revisar ingestão, rotina, preferências e disponibilidade energética com nutricionista.','Não estimar adesão real apenas pelo diário; não diagnosticar REDs.','Plano individual, ajustes e publicação permanecem no fluxo autorizado de nutrição.'])el('p',line,nutrition);btn(nutrition,'Abrir módulo nutricional',()=>show('Nutrição'));
 const prefs=el('details',null,root);el('summary','Metodologia · preferências deste treinador',prefs);el('small','Preferências locais deste navegador, não treinamento do modelo nem autorização para substituir avaliação individual.',prefs);
 const current=readMethodPrefs(user.id),style=sel(prefs,'Prioridade de apresentação',[['balanced','Equilíbrio entre detalhes e praticidade'],['simple','Rascunho objetivo'],['volume','Ênfase na revisão de volume']]),methods=sel(prefs,'Técnicas avançadas',[['conservative','Conservador'],['optional','Opções quando justificadas']]);style.value=current.style;methods.value=current.methods;
 btn(prefs,'Salvar preferências',()=>{localStorage.setItem('gc.em33.preferences:'+user.id,JSON.stringify({style:style.value,methods:methods.value}));el('small','Preferências salvas neste navegador.',prefs)});
 const tools=el('details',null,root);el('summary','Fichas e evolução',tools);el('p','O motor de prescrição existente gera rascunho editável após selecionar aluno e revisar avaliação. A IA externa não importa fichas automaticamente.',tools);btn(tools,'Abrir prescrição inteligente',()=>show('Prescrição'));btn(tools,'Abrir evolução integrada',()=>show('Inteligência'));return root;
}

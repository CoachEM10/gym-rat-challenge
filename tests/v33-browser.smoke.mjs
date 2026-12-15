import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
const base=process.cwd();
const html=await readFile(resolve(base,'training/index.html'),'utf8');
const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(x=>x[1]).join('\n');
const fixture=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><body><main id="main"></main><script type="module">
import {renderCoachAI} from '/training/em-coach-ai-v32.js';
import {renderEM33} from '/training/em-lab-v33.js';
import {renderNutritionReview} from '/training/em-tools-v40.js';
const main=document.querySelector('main');
const el=(tag,text,parent=main)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;parent.append(n);return n};
const field=(p,t,type,value='')=>{const l=el('label',t,p),n=el('input',null,l);n.type=type;n.value=value;return n};
const btn=(p,t,fn)=>{const n=el('button',t,p);n.onclick=async()=>{try{await fn()}catch(e){window.lastError=e.message}};return n};
const sel=(p,t,opts)=>{const l=el('label',t,p),n=el('select',null,l);for(const [v,t] of opts){const o=el('option',t,n);o.value=v}return n};
window.requests=[];window.routes=[];window.mode='ok';
const db={functions:{invoke:async(name,opts)=>{window.requests.push({name,body:opts.body});if(window.mode==='quota')return {error:{context:{status:429}}};return {data:{draft:{summary:'Rascunho fictício',proposal:['Proposta de teste'],review:['Revisar'],limitations:['Limites']},methodology:'EM-33.0',referenceIds:['acsm26']}}}}};
const opts={db,el,btn,sel,user:{id:'synthetic-coach'},show:(...a)=>window.routes.push(a),externalAllowed:new URLSearchParams(location.search).has('mockExternal')};
renderCoachAI(main,opts);renderEM33(main,opts);renderNutritionReview(main,{el,btn,field,authorized:false,getMeals:()=>[{name:'Refeição teste',time:'17:00'}],getTotals:()=>({fiber:{value:null,known:0,count:1,complete:false}})});window.ready=true;
</script></body></html>`;
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fixture);return}const file=resolve(base,'.'+p);if(!file.startsWith(base+sep)||!p.startsWith('/training/')||!p.endsWith('.js')){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(await readFile(file));}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:393,height:852},{width:1440,height:900}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready===true);
  await page.getByText('EM Coach IA · assistente de treino',{exact:true}).click();
  await page.getByRole('button',{name:'Gerar roteiro gratuito'}).click();
  await page.getByText('Roteiro local gerado — revisão profissional obrigatória.',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Gerar sugestão de IA'}).count(),0);
  assert.equal(await page.evaluate(()=>window.requests.length),0);
  await page.goto('http://127.0.0.1:'+server.address().port+'/?mockExternal');await page.waitForFunction(()=>window.ready===true);
  await page.getByText('EM Coach IA · assistente de treino',{exact:true}).click();
  const send=page.getByRole('button',{name:'Gerar sugestão de IA'});
  await send.click();assert.equal(await page.evaluate(()=>window.requests.length),0);
  await page.getByLabel('Autorizo enviar apenas este cenário genérico',{exact:false}).check();await send.click();
  await page.getByText('Rascunho fictício',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.requests.length),1);
  const body=await page.evaluate(()=>window.requests[0].body);assert.deepEqual(Object.keys(body).sort(),['confirmed','days','equipment','focus','goal','level','methodsPreference','minutes','style','task'].sort());assert.ok(!JSON.stringify(body).includes('synthetic-coach'));
  await page.getByText('Referências de contexto enviadas à IA',{exact:true}).click();await page.getByRole('link',{name:'ACSM — Resistance Training Prescription (2026)'}).waitFor();
  await page.evaluate(()=>window.mode='quota');await page.getByLabel('Autorizo enviar apenas este cenário genérico',{exact:false}).check();await send.click();await page.getByText('Limite diário de consultas atingido.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Preparar rascunho editável no motor local'}).click();
  assert.deepEqual(await page.evaluate(()=>window.routes.at(-1)),['Prescrição']);const preset=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('gc.em33.draft:synthetic-coach')));assert.equal(preset.frequency,4);
  await page.getByText('EM Lab · ciência e ferramentas profissionais',{exact:true}).click();await page.getByText('EM Biomechanics · comparar movimentos',{exact:true}).click();
  await page.getByText('Padrão geral semelhante; confira diferenças individuais.',{exact:true}).waitFor();await page.getByLabel('Possível alternativa').selectOption('extension');await page.getByText('Padrões diferentes; não são equivalentes automáticos.',{exact:true}).waitFor();
  await page.getByText('Metodologia · preferências deste treinador',{exact:true}).click();await page.getByLabel('Prioridade de apresentação').selectOption('volume');await page.getByRole('button',{name:'Salvar preferências'}).click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.em33.preferences:synthetic-coach')).style),'volume');
  await page.getByText('EM Metabolism · crononutrição e qualidade dos dados',{exact:true}).click();await page.getByRole('button',{name:'Revisar horários e nutrientes'}).click();await page.getByText('Refeição teste · 17:00 · 60 min antes do início do treino',{exact:true}).waitFor();assert.equal(await page.getByText('Disponibilidade energética · estimativa profissional',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert.equal(overflow,false,'horizontal overflow at '+viewport.width);
  console.log('PASS synthetic Chromium UI '+viewport.width+'x'+viewport.height);await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}

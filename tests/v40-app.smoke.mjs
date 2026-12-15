import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
const base=process.cwd();
const bank=await import('data:text/javascript;base64,'+Buffer.from(await readFile(resolve(base,'training/programs-v16.js'),'utf8')).toString('base64'));
const catalog=Object.entries(bank.exerciseBank).map(([id,names])=>({id,name:names[0],muscle:'Não classificado',equipment:'Academia'}));
const mock=`
export function createClient(){
 const coach=new URLSearchParams(location.search).get('role')==='coach',id=coach?'test-coach':'test-student';
 const people=[{id:'test-student',name:'Aluno sintético',coach:false},{id:'test-other',name:'Outro aluno sintético',coach:false}];
 window.mockTables=[];window.mockMutations=[];
 class Query{
 constructor(table){this.table=table;this.filters={};this.single=false;window.mockTables.push(table)}
 select(){return this}eq(k,v){this.filters[k]=v;return this}neq(){return this}order(){return this}gte(){return this}gt(){return this}lte(){return this}lt(){return this}is(){return this}not(){return this}in(){return this}or(){return this}limit(){return this}range(){return this}maybeSingle(){this.single=true;return this}single(){this.single=true;return this}
 then(ok,fail){let data=[];if(this.table==='profiles'){data=this.single?{id,coach,name:coach?'Treinador sintético':'Aluno sintético',avatar_url:null}:people;}else if(this.table==='gc_attendance'){data=this.single?{modality:'consultoria'}:[{athlete:'test-student',modality:'consultoria'},{athlete:'test-other',modality:'personal'}];}else if(this.table==='gr6_exercises'){data=${JSON.stringify(catalog)};}else if(this.table==='gc_nutrition_professionals'){data=this.single?null:[];}else if(this.single)data=null;return Promise.resolve({data,error:null}).then(ok,fail)}
 insert(){window.mockMutations.push(this.table);throw Error('Mutation blocked in synthetic smoke')}update(){return this.insert()}delete(){return this.insert()}upsert(){return this.insert()}
 }
 return {auth:{getSession:async()=>({data:{session:{user:{id,email:'fixture@example.invalid'}}}})},from:t=>new Query(t),rpc:async()=>({data:[],error:null}),storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null})})},functions:{invoke:()=>{window.mockMutations.push('external-ai');throw Error('External AI disabled')}}}
}`;
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');let p=u.pathname;if(p==='/')p='/training/index.html';if(p==='/training/')p='/training/index.html';if(p==='/config.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end("export const URL='https://example.invalid',KEY='synthetic';");return}const file=resolve(base,'.'+p);if(!file.startsWith(base+sep)){res.writeHead(403).end();return}const body=await readFile(file);const mime=p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.png')?'image/png':'application/octet-stream';res.writeHead(200,{'Content-Type':mime});res.end(body)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
try{browser=await chromium.launch({headless:true});
 for(const role of ['coach','student'])for(const viewport of [{width:393,height:852},{width:1440,height:900}]){
 const page=await browser.newPage({viewport,serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const url=route.request().url();if(url.startsWith('https://esm.sh/@supabase/supabase-js@2'))return route.fulfill({contentType:'text/javascript',body:mock});if(url.startsWith(origin+'/'))return route.continue();return route.abort();});
 await page.goto(origin+'/training/?role='+role);await page.waitForFunction(()=>document.documentElement.dataset.gcCentralReady==='true');
 assert.equal(await page.locator('html').getAttribute('data-gc-role'),role);
 await page.getByRole('heading',{name:role==='coach'?'Bem-vindo, Treinador':'Sua evolução começa aqui'}).waitFor();
 if(role==='coach'){await page.getByText('EM Coach IA · assistente de treino',{exact:true}).click();await page.getByRole('button',{name:'Gerar roteiro gratuito'}).click();await page.getByText('Roteiro local gerado — revisão profissional obrigatória.',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Gerar sugestão de IA'}).count(),0);await page.getByText('EM Workflow · fila de revisão do treinador',{exact:true}).waitFor();await page.locator('button[data-tab="Prescrição"]').evaluate(b=>b.click());await page.getByText('EM Smart Prescription · estação de trabalho',{exact:true}).waitFor();await page.locator('main section').first().locator('select').first().selectOption('test-student');await page.waitForFunction(()=>document.querySelector('main section select')?.disabled===true);await page.getByText('EM Smart Prescription · estação de trabalho',{exact:true}).waitFor();const engine=page.locator('.gc51-engine');assert.equal(await engine.evaluate(e=>e.open),true);assert.equal(await engine.locator('.gc51-days').isVisible(),false);assert.equal(await page.locator('.gc51-manual').evaluate(e=>e.open),false);await engine.locator('input[type=checkbox]').last().check();await engine.getByRole('button',{name:'Gerar treino',exact:true}).click();await engine.getByRole('heading',{name:'3. Confira e use o rascunho'}).waitFor();await engine.getByRole('button',{name:'Carregar rascunho editável'}).waitFor();const load=engine.getByRole('button',{name:'Carregar rascunho editável'});assert.equal(await load.isEnabled(),true);page.once('dialog',d=>d.accept());await load.click();await page.locator('.plan-list [data-em-day]').first().waitFor();assert.equal(await page.locator('.plan-list [data-em-day]').count()>0,true);await page.locator('.gc50-workstation > summary').click();await page.getByRole('button',{name:'Análise científica',exact:true}).click();await page.getByText('EM Science · qualidade da distribuição muscular',{exact:true}).waitFor();assert.equal(await page.locator('.gc50-metrics').count(),1);}
 else{assert.equal(await page.getByText('EM Coach IA · assistente de treino',{exact:true}).count(),0);assert.equal(await page.getByText('EM Workflow · fila de revisão do treinador',{exact:true}).count(),0);await page.getByRole('heading',{name:'Meu dia'}).waitFor();}
 assert.deepEqual(await page.evaluate(()=>window.mockMutations),[]);assert.deepEqual(errors,[]);console.log('PASS full training page synthetic '+role+' '+viewport.width+'x'+viewport.height);await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}

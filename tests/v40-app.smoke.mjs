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
 const params=new URLSearchParams(location.search),coach=params.get('role')==='coach',id=coach?'test-coach':'test-student',nutritionFixture=params.get('nutrition')==='1',feedbackFixture=params.get('feedback')==='1';
 const people=[{id:'test-student',name:'Aluno sintético',coach:false},{id:'test-other',name:'Outro aluno sintético',coach:false}];
 window.mockTables=[];window.mockMutations=[];window.mockFeedbackWrites=[];const mockMessages=[];
 class Query{
 constructor(table){this.table=table;this.filters={};this.single=false;window.mockTables.push(table)}
 select(){return this}eq(k,v){this.filters[k]=v;return this}neq(){return this}order(){return this}gte(){return this}gt(){return this}lte(){return this}lt(){return this}is(){return this}not(){return this}in(){return this}or(){return this}limit(){return this}range(){return this}maybeSingle(){this.single=true;return this}single(){this.single=true;return this}
 then(ok,fail){let data=[];if(this.table==='profiles'){data=this.single?{id,coach,name:coach?'Treinador sintético':'Aluno sintético',avatar_url:null}:people;}else if(this.table==='gc_attendance'){data=this.single?{modality:'consultoria'}:[{athlete:'test-student',modality:'consultoria'},{athlete:'test-other',modality:'personal'}];}else if(this.table==='gr6_exercises'){data=${JSON.stringify(catalog)};}else if(this.table==='gc_nutrition_professionals'){data=this.single?(nutritionFixture&&coach?{name:'Nutricionista sintético',crn:'TESTE',active:true}:null):[];}
 else if(nutritionFixture&&this.table==='gc_nutrition_consent'){data=this.single?{allowed:true}:[{athlete:'test-student',allowed:true}];}
 else if(nutritionFixture&&this.table==='gr6_anamneses'){data=this.single?null:[{id:'test-anam',created_at:'2026-12-01T12:00:00Z',answers:{'Dados pessoais':{Idade:'30','Referência antropométrica (opcional)':'Feminina','Profissão e rotina de trabalho':'Enfermeira plantonista','Objetivo principal':'Hipertrofia'},Dieta:{'Número de refeições':'5','Organização das refeições':'Marmitas'},Nutrição:{'Gestação ou lactação':'Não'},Sono:{'Trabalho em turnos':'Sim'},Medidas:{'Peso (kg)':'65','Altura (cm)':'165'}}}];}
 else if(nutritionFixture&&this.table==='gc_nutrition_plans'&&!coach){data=[{id:'test-plan',professional:'test-coach',title:'Plano alimentar sintético',created_at:'2026-12-01T12:00:00Z',payload:{routine:'standard',author:'Nutricionista sintético',crn:'TESTE',meals:[{name:'Refeição de teste',time:'12:00',items:[{food:{id:'fixture-food',name:'Alimento sintético',values:{kcal:80,protein:5,carbs:10,fat:2}},grams:100}]}]}}];}
 else if(feedbackFixture&&this.table==='gc_messages')data=mockMessages.filter(m=>m.athlete===this.filters.athlete).slice().reverse();else if(this.single)data=null;return Promise.resolve({data,error:null}).then(ok,fail)}
 insert(row){if(feedbackFixture&&this.table==='gc_messages'){for(const r of Array.isArray(row)?row:[row]){window.mockFeedbackWrites.push(r);mockMessages.push({...r,id:'test-msg-'+mockMessages.length,sender:id,created_at:new Date().toISOString()});}return Promise.resolve({data:null,error:null})}window.mockMutations.push(this.table);throw Error('Mutation blocked in synthetic smoke')}update(){return this.insert()}delete(){return this.insert()}upsert(){return this.insert()}
 }
 return {channel:()=>({on(){return this},subscribe(){return this}}),removeChannel:()=>{},auth:{getSession:async()=>({data:{session:{user:{id,email:'fixture@example.invalid'}}}})},from:t=>new Query(t),rpc:async()=>({data:[],error:null}),storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null})})},functions:{invoke:()=>{window.mockMutations.push('external-ai');throw Error('External AI disabled')}}}
}`;
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');let p=u.pathname;if(p==='/')p='/training/index.html';if(p==='/training/')p='/training/index.html';if(p==='/config.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end("export const URL='https://example.invalid',KEY='synthetic';");return}const file=resolve(base,'.'+p);if(!file.startsWith(base+sep)){res.writeHead(403).end();return}const body=await readFile(file);const mime=p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.png')?'image/png':p.endsWith('.svg')?'image/svg+xml':'application/octet-stream';res.writeHead(200,{'Content-Type':mime});res.end(body)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
try{browser=await chromium.launch({headless:true});
 for(const role of ['coach','student'])for(const viewport of [{width:393,height:852},{width:1440,height:900}]){
 const page=await browser.newPage({viewport,serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const url=route.request().url();if(url.startsWith('https://esm.sh/@supabase/supabase-js@2'))return route.fulfill({contentType:'text/javascript',body:mock});if(url.startsWith(origin+'/'))return route.continue();return route.abort();});
 await page.goto(origin+'/training/?role='+role);await page.waitForFunction(()=>document.documentElement.dataset.gcCentralReady==='true');
 assert.equal(await page.locator('html').getAttribute('data-gc-role'),role);
 await page.getByRole('heading',{name:role==='coach'?'Bem-vindo, Treinador':'Sua evolução começa aqui'}).waitFor();
 const desktop=viewport.width>=851;
 await page.waitForFunction(()=>document.querySelector('.club-logo img')?.complete);
 assert.equal(await page.locator('.club-logo img').evaluate((e,isDesktop)=>e.currentSrc.includes(isDesktop?'club-monogram.svg':'club-icon.svg'),desktop),true);
 if(desktop){
   for(const theme of ['light','dark']){
     await page.evaluate(theme=>window.GymClubAppearance.set(theme),theme);
     const layout=await page.evaluate(()=>{
       const logo=document.querySelector('.club-logo img'),side=document.querySelector('aside'),main=document.querySelector('main'),card=document.querySelector('.gc-central-hero .gc-access-card');
       return {logoWidth:logo.getBoundingClientRect().width,logoHeight:logo.getBoundingClientRect().height,side:side.getBoundingClientRect().width,main:main.getBoundingClientRect().width,bodyWidth:document.body.scrollWidth,viewport:innerWidth,ink:getComputedStyle(main).color,navFont:parseFloat(getComputedStyle(document.querySelector('#nav button')).fontSize),card:card?getComputedStyle(card).backgroundColor:null};
     });
     assert.equal(layout.logoWidth,76);assert.equal(layout.logoHeight,37);
     assert.ok(layout.side>=188&&layout.side<=218);assert.ok(layout.main>800);
     assert.ok(layout.bodyWidth<=layout.viewport+1);assert.equal(layout.navFont,12);
     assert.equal(layout.ink,theme==='light'?'rgb(0, 0, 0)':'rgb(255, 255, 255)');
     if(layout.card)assert.equal(layout.card,theme==='light'?'rgb(247, 245, 242)':'rgb(12, 12, 14)');
   }
 }

 if(desktop){
   // Use the actual app in a compact laptop viewport and intentionally create
   // independent scroll ranges. The test fixtures are removed before role checks.
   await page.setViewportSize({width:1024,height:640});
   const initial=await page.evaluate(()=>{
     const sidebar=document.querySelector('aside'),main=document.querySelector('main');
     const spacer=(id,parent)=>{const element=document.createElement('div');element.id=id;element.style.height='1600px';parent.append(element)};
     spacer('desktop-test-main-spacer',main);spacer('desktop-test-nav-spacer',sidebar);
     window.scrollTo(0,0);sidebar.scrollTop=0;
     return {position:getComputedStyle(sidebar).position,top:sidebar.getBoundingClientRect().top,right:sidebar.getBoundingClientRect().right,mainLeft:main.getBoundingClientRect().left,sidebarHeight:sidebar.getBoundingClientRect().height,overflow:getComputedStyle(sidebar).overflowY,overscroll:getComputedStyle(sidebar).overscrollBehaviorY};
   });
   assert.equal(initial.position,'fixed');assert.equal(initial.top,0);assert.equal(initial.sidebarHeight,640);
   assert.ok(initial.mainLeft>=initial.right-1);assert.equal(initial.overflow,'auto');assert.equal(initial.overscroll,'contain');
   await page.evaluate(()=>window.scrollTo({top:430,behavior:'instant'}));
   await page.waitForFunction(()=>window.scrollY>=400);
   const afterMain=await page.evaluate(()=>({pageY:window.scrollY,sideY:document.querySelector('aside').getBoundingClientRect().top,sideScroll:document.querySelector('aside').scrollTop}));
   assert.equal(afterMain.sideY,0);assert.equal(afterMain.sideScroll,0);
   await page.mouse.move(70,500);await page.mouse.wheel(0,360);
   await page.waitForFunction(()=>document.querySelector('aside').scrollTop>0);
   assert.equal(await page.evaluate(()=>window.scrollY),afterMain.pageY);
   assert.equal(await page.locator('aside').evaluate(e=>e.getBoundingClientRect().top),0);
   await page.evaluate(()=>{document.getElementById('desktop-test-main-spacer').remove();document.getElementById('desktop-test-nav-spacer').remove();document.querySelector('aside').scrollTop=0;window.scrollTo({top:0,behavior:'instant'})});
   await page.setViewportSize(viewport);await page.mouse.move(viewport.width-5,5);
 }else{
   assert.notEqual(await page.locator('aside').evaluate(e=>getComputedStyle(e).position),'fixed');
 }
  if(role==='coach'){assert.deepEqual((await page.locator('.gc-coach-main-nav > button').allTextContents()).map(t=>t.trim()),['Alunos','Treino','Nutrição','Avaliação','Feedbacks','Gestão']);assert.equal(await page.locator('.gc-coach-nav-results').evaluate(e=>e.hidden),true);assert.equal(await page.locator('.gc133-central .gc-access-card').count(),6);assert.equal(await page.locator('main .metrics').count(),0);assert.equal(await page.getByText('EM Coach IA · assistente de treino',{exact:true}).count(),0);assert.ok(!(await page.evaluate(()=>window.mockTables)).includes('gr6_sessions'));await page.locator('button[data-tab="Alunos"]').evaluate(b=>b.click());await page.getByRole('heading',{name:'Meus alunos',exact:true}).waitFor();const metrics=page.locator('.gc133-student-metrics');assert.equal(await metrics.locator('button').count(),4);await metrics.getByRole('button',{name:'Sem ficha ativa: 2',exact:true}).click();await page.getByText('Aluno sintético',{exact:true}).waitFor();await page.locator('main input[type=search]').fill('outro');assert.equal(await page.locator('.student-card').count(),1);await page.getByRole('button',{name:'Abrir perfil de Outro aluno sintético',exact:true}).click();await page.getByRole('heading',{name:'Outro aluno sintético',exact:true}).waitFor();const areas=page.locator('.gc135-student-area');assert.equal(await areas.count(),6);assert.deepEqual(await areas.locator('h3').allTextContents(),['Treino','Nutrição','Avaliação','Evolução','Feedbacks','Gestão']);await areas.getByRole('button',{name:'Anamnese e relatório',exact:true}).click();await page.getByRole('tablist',{name:'Seções da anamnese'}).waitFor();assert.equal(await page.locator('main section').first().locator('select').first().inputValue(),'test-other');assert.equal(await page.locator('main section').first().locator('select').first().isDisabled(),true);await page.getByRole('tabpanel').getByLabel('Quantos anos você tem?',{exact:true}).fill('30');page.once('dialog',d=>d.dismiss());await page.locator('button[data-tab="Alunos"]').evaluate(b=>b.click());await page.getByRole('tabpanel').waitFor();assert.equal(await page.getByRole('tabpanel').getByLabel('Quantos anos você tem?',{exact:true}).inputValue(),'30');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Voltar à tela anterior',exact:true}).click();await areas.first().waitFor();await page.getByRole('button',{name:'Voltar à tela anterior',exact:true}).click();await page.getByRole('heading',{name:'Meus alunos',exact:true}).waitFor();assert.equal(await page.getByRole('searchbox',{name:'Buscar aluno'}).inputValue(),'outro');assert.equal(await page.locator('.gc133-student-metrics button[aria-pressed="true"]').getAttribute('aria-label'),'Sem ficha ativa: 2');assert.equal(await page.locator('.student-card').count(),1);await page.getByRole('button',{name:'Voltar à tela anterior',exact:true}).click();await page.locator('.gc133-central').waitFor();await page.locator('button[data-tab="Prescrição"]').evaluate(b=>b.click());await page.getByText('Inteligência e ferramentas de prescrição',{exact:true}).click();await page.getByText('EM Coach IA · assistente de treino',{exact:true}).click();await page.getByRole('button',{name:'Gerar roteiro gratuito'}).click();await page.getByText('Roteiro local gerado — revisão profissional obrigatória.',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Gerar sugestão de IA'}).count(),0);await page.getByText('Inteligência e ferramentas de prescrição',{exact:true}).click();await page.getByText('EM Smart Prescription · estação de trabalho',{exact:true}).waitFor();await page.locator('main section').first().locator('select').first().selectOption('test-student');await page.waitForFunction(()=>document.querySelector('main section select')?.disabled===true);await page.getByText('EM Smart Prescription · estação de trabalho',{exact:true}).waitFor();const engine=page.locator('.gc51-engine');assert.equal(await engine.evaluate(e=>e.open),true);assert.equal(await engine.locator('.gc51-days').isVisible(),false);assert.equal(await page.locator('.gc51-manual').evaluate(e=>e.open),false);await engine.locator('.gc52-priorities > summary').click();await engine.getByRole('checkbox',{name:'Glúteos',exact:true}).check();await engine.getByRole('checkbox',{name:'Dorsais e upper back',exact:true}).check();assert.equal(await engine.getByRole('checkbox',{name:'Geral · sem prioridade',exact:true}).isChecked(),false);await engine.locator('.gc52-priorities > summary').click();await engine.locator('input[type=number]').fill('120');await engine.locator('input[type=checkbox]').last().check();await engine.getByRole('button',{name:'Gerar treino',exact:true}).click();await engine.getByRole('heading',{name:'3. Confira e use o rascunho'}).waitFor();await engine.getByRole('button',{name:'Carregar rascunho editável'}).waitFor();const firstDay=engine.locator('.gc53-day').first();await firstDay.locator('button[aria-label^="Editar "]').first().click();await page.getByRole('button',{name:'Salvar exercício',exact:true}).click();await firstDay.locator('button[aria-label^="Substituir "]').first().click();await page.getByRole('button',{name:'Cancelar',exact:true}).click();const choices=firstDay.locator('input[aria-label$="para combinação"]');await choices.nth(0).check();await choices.nth(1).check();await firstDay.getByRole('button',{name:'⛓ Combinar exercícios'}).click();await page.getByRole('button',{name:'Aplicar combinação'}).click();await firstDay.locator('button[aria-label^="Desfazer combinação"]').first().click();const load=engine.getByRole('button',{name:'Carregar rascunho editável'});assert.equal(await load.isEnabled(),true);page.once('dialog',d=>d.accept());await load.click();await page.locator('.plan-list [data-em-day]').first().waitFor();assert.equal(await page.locator('.plan-list [data-em-day]').count()>0,true);await page.locator('.gc50-workstation > summary').click();await page.getByRole('button',{name:'Análise científica',exact:true}).click();await page.getByText('EM Science · qualidade da distribuição muscular',{exact:true}).waitFor();assert.equal(await page.locator('.gc50-metrics').count(),1);page.once('dialog',d=>d.accept());await page.locator('button[data-tab="Nutrição"]').evaluate(b=>b.click());const unified=page.locator('.gc-nutrition-unified');await unified.waitFor();assert.equal(await page.getByRole('tablist',{name:'Nutrição',exact:true}).count(),0);const generalEntry=unified.locator('.gc-diet-entry');assert.ok(await generalEntry.getByRole('button',{name:'Montar dieta',exact:true}).isVisible());assert.match(await generalEntry.locator('.gc-diet-entry-notice').innerText(),/modelos gerais/);await generalEntry.getByRole('button',{name:'Montar dieta',exact:true}).click();const generalEditor=unified.locator('.gc-nutrition-editor > details').first();assert.equal(await generalEditor.locator('.gc-diet-flow > .gc-energy-calculator').evaluate(e=>e.open),true);assert.equal(await generalEditor.locator('.gc-diet-flow > details').count(),2);assert.ok(await page.getByRole('button',{name:'Adicionar ingrediente',exact:true}).isVisible());assert.equal(await page.getByRole('button',{name:'Liberar plano revisado',exact:true}).count(),0);assert.equal(await generalEntry.getByRole('button',{name:'Planos salvos',exact:true}).count(),0);await page.getByText('Análises opcionais e referências',{exact:true}).click();await page.getByText('EM Nutrition Advanced · análise do planejamento',{exact:true}).waitFor();assert.equal(await page.getByText('EM Food Intelligence · buscar por nutriente',{exact:true}).count(),1);assert.equal(await page.getByText('EM Smart Diet · otimizar porções e revisar',{exact:true}).count(),0);assert.equal(await page.getByText('Estimativa de sudorese (medição manual)',{exact:true}).count(),0);const back=page.getByRole('button',{name:'Voltar à tela anterior',exact:true});await back.click();await page.locator('.plan-list [data-em-day]').first().waitFor();assert.equal(await page.locator('main section').first().locator('select').first().inputValue(),'test-student');assert.equal(await page.locator('main section').first().locator('select').first().isDisabled(),true);await back.click();await page.getByRole('heading',{name:'Bem-vindo, Treinador'}).waitFor();assert.equal(await back.isVisible(),false);}
 else{assert.equal(await page.getByText('EM Coach IA · assistente de treino',{exact:true}).count(),0);assert.equal(await page.getByText('EM Workflow · fila de revisão do treinador',{exact:true}).count(),0);await page.getByRole('heading',{name:'Meu dia'}).waitFor();}
 await page.locator('button[data-tab="Anamnese"]').evaluate(b=>b.click());await page.getByRole('heading',{name:'Anamnese — conhecendo você',exact:true}).waitFor();if(role==='coach')await page.locator('main section').first().locator('select').first().selectOption('test-student');const tabs=page.getByRole('tablist',{name:'Seções da anamnese'});await tabs.waitFor();assert.equal(await tabs.getByRole('tab').count(),12);const panel=page.getByRole('tabpanel');await panel.getByLabel('Quantos anos você tem?',{exact:true}).fill('28');await tabs.getByRole('tab',{name:'Medicamentos',exact:true}).click();await panel.getByLabel('Você usa algum remédio? Qual?',{exact:true}).fill('Resposta sintética');await panel.getByLabel('Você usa alguma caneta ou medicamento para emagrecer ou controlar o peso?',{exact:true}).selectOption('Sim');await panel.getByLabel('Qual medicamento você usa?',{exact:true}).selectOption('Mounjaro (tirzepatida)');await panel.getByLabel('Tem prescrição e acompanhamento médico?',{exact:true}).selectOption('Sim');assert.equal(await tabs.getByRole('tab',{name:'Medicamentos',exact:true}).getAttribute('aria-selected'),'true');await tabs.getByRole('tab',{name:'Dados pessoais',exact:true}).click();assert.equal(await panel.getByLabel('Quantos anos você tem?',{exact:true}).inputValue(),'28');await tabs.getByRole('tab',{name:'Medicamentos',exact:true}).click();assert.equal(await panel.getByLabel('Você usa algum remédio? Qual?',{exact:true}).inputValue(),'Resposta sintética');assert.equal(await panel.getByLabel('Qual medicamento você usa?',{exact:true}).inputValue(),'Mounjaro (tirzepatida)');await tabs.getByRole('tab',{name:'Exames',exact:true}).click();await panel.getByLabel('Tem resultados de exames ou orientações profissionais relevantes que queira informar?',{exact:true}).waitFor();assert.ok(await tabs.isVisible());assert.equal(await page.getByText('Analisar exames nesta sessão',{exact:true}).count(),role==='student'?1:0);assert.equal(await page.locator('.gc131-anam-history').evaluate(d=>d.open),false);assert.deepEqual(await page.evaluate(()=>window.mockMutations),[]);assert.deepEqual(errors,[]);console.log('PASS full training page synthetic '+role+' '+viewport.width+'x'+viewport.height);await page.close();
 }



 // Professional navigation and feedback use isolated synthetic records only.
  {
   const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{const url=route.request().url();if(url.startsWith('https://esm.sh/@supabase/supabase-js@2'))return route.fulfill({contentType:'text/javascript',body:mock});if(url.startsWith(origin+'/'))return route.continue();return route.abort();});
   await page.goto(origin+'/training/?role=coach&feedback=1');await page.waitForFunction(()=>document.documentElement.dataset.gcCentralReady==='true');
   const nav=page.locator('.gc-coach-main-nav');
   assert.deepEqual((await nav.locator('button').allTextContents()).map(x=>x.trim()),['Alunos','Treino','Nutrição','Avaliação','Feedbacks','Gestão']);
   await nav.getByRole('button',{name:'Treino',exact:true}).click();await page.getByRole('heading',{name:'Treino',exact:true}).waitFor();
   for(const label of ['Montar treino','Exercícios','Periodização','Personal','Consultoria','Histórico de treinos'])assert.ok(await page.locator('.gc-coach-hub').getByRole('button',{name:label,exact:true}).isVisible());
   await nav.getByRole('button',{name:'Avaliação',exact:true}).click();await page.getByRole('heading',{name:'Avaliação',exact:true}).waitFor();assert.ok(await page.getByRole('button',{name:'Anamnese',exact:true}).isVisible());assert.ok(await page.getByRole('button',{name:'Avaliação física',exact:true}).isVisible());
   await nav.getByRole('button',{name:'Gestão',exact:true}).click();await page.getByRole('heading',{name:'Gestão',exact:true}).waitFor();assert.ok(await page.locator('.gc-coach-hub').getByRole('button',{name:'Financeiro',exact:true}).isVisible());
   const search=page.getByRole('searchbox',{name:'Buscar função'});await search.fill('periodização');assert.ok(await page.locator('.gc-coach-nav-results').getByRole('button',{name:'Periodização',exact:true}).isVisible());await search.fill('');assert.equal(await page.locator('.gc-coach-nav-results').isVisible(),false);
   await nav.getByRole('button',{name:'Feedbacks',exact:true}).click();await page.getByRole('heading',{name:'Feedbacks e mensagens',exact:true}).waitFor();await page.locator('main section select').first().selectOption('test-student');
   const type=page.locator('.gc-feedback-compose select');await type.waitFor();
   for(const [kind,label] of [['weekly','Feedback semanal'],['fortnightly','Feedback quinzenal'],['training','Feedback de troca de treino']]){await type.selectOption(kind);await page.getByRole('textbox',{name:'Mensagem',exact:true}).fill('Mensagem sintética '+kind);await page.getByRole('button',{name:'Enviar feedback',exact:true}).click();await page.waitForFunction(label=>window.mockFeedbackWrites.some(x=>x.body.startsWith(label+'\n\n')),label);}
   assert.deepEqual((await page.evaluate(()=>window.mockFeedbackWrites)).map(x=>x.athlete),['test-student','test-student','test-student']);
   await type.selectOption('workout');await page.getByRole('textbox',{name:'Mensagem',exact:true}).fill('Aviso sintético');await page.getByRole('button',{name:'Enviar aviso',exact:true}).click();await page.waitForFunction(()=>window.mockFeedbackWrites.some(x=>x.body.startsWith('Aviso · Treino')));
   await page.getByText('Comunicado coletivo',{exact:true}).click();const broadcast=page.locator('details').filter({has:page.locator('summary',{hasText:'Comunicado coletivo'})}).first();await broadcast.locator('select').first().selectOption('all');await broadcast.getByRole('textbox',{name:'Comunicado coletivo'}).fill('Comunicado sintético');page.once('dialog',d=>d.accept());await broadcast.getByRole('button',{name:'Enviar comunicado',exact:true}).click();await page.getByText(/Comunicado enviado a/).waitFor();
   assert.deepEqual(await page.evaluate(()=>window.mockMutations),[]);assert.deepEqual(errors,[]);console.log('PASS professional navigation and feedback types');await page.close();
  }

  // Exercise the authenticated nutrition layout with synthetic professional and
 // student accounts. No database or external service writes are permitted.
 for(const role of ['coach','student']){
   const page=await browser.newPage({viewport:{width:role==='coach'?1366:393,height:role==='coach'?768:852},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{const url=route.request().url();if(url.startsWith('https://esm.sh/@supabase/supabase-js@2'))return route.fulfill({contentType:'text/javascript',body:mock});if(url.startsWith(origin+'/'))return route.continue();return route.abort()});
   await page.goto(origin+'/training/?role='+role+'&nutrition=1');await page.waitForFunction(()=>document.documentElement.dataset.gcCentralReady==='true');
   if(role==='coach'){
     await page.locator('button[data-tab="Alunos"]').evaluate(b=>b.click());await page.getByRole('button',{name:'Abrir perfil de Aluno sintético',exact:true}).click();
     assert.ok(await page.getByRole('button',{name:'Plano alimentar e anamnese',exact:true}).isVisible());await page.getByRole('button',{name:'Montar dieta',exact:true}).click();
     const unified=page.locator('.gc-nutrition-unified');await unified.waitFor();
     assert.equal(await page.getByRole('tablist',{name:'Nutrição',exact:true}).count(),0);
     assert.equal(await page.getByRole('tablist',{name:'Etapas do plano alimentar',exact:true}).count(),0);
     await page.getByText('Aluno: Aluno sintético',{exact:true}).waitFor();
     const entry=unified.locator('.gc-diet-entry');assert.ok(await entry.getByRole('button',{name:'Montar dieta',exact:true}).isVisible());assert.equal(await entry.locator('.gc-diet-entry-notice').count(),0);
     assert.equal(await entry.getByRole('button',{name:'Gasto energético',exact:true}).count(),0);assert.equal(await entry.getByRole('button',{name:'Metas nutricionais',exact:true}).count(),0);assert.ok(await entry.getByRole('button',{name:'Modelos de alimentação',exact:true}).isVisible());assert.ok(await entry.getByRole('button',{name:'Planos salvos',exact:true}).isVisible());await entry.getByRole('button',{name:'Montar dieta',exact:true}).click();
     const editor=unified.locator('.gc-nutrition-editor > details').first();const data=editor.locator('.gc-nutrition-context');
     const boards=editor.locator('.gc-diet-boards');assert.equal(await boards.locator(':scope > details').count(),4);assert.deepEqual(await boards.locator(':scope > details > summary').allTextContents(),['Gasto energético','Objetivo e meta calórica','Macronutrientes','Escolher modelo de alimentação']);assert.ok(await editor.getByRole('button',{name:'Utilizar dados da anamnese',exact:true}).isVisible());assert.equal(await boards.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);if(!await data.evaluate(e=>e.open))await data.locator(':scope > summary').click();
     assert.equal(await data.locator('select').first().inputValue(),'test-student');assert.ok(await data.locator('select').first().isDisabled());
     const energy=editor.locator('.gc-diet-boards > .gc-energy-calculator');assert.equal(await energy.evaluate(e=>e.open),true);await editor.getByRole('button',{name:'Utilizar dados da anamnese',exact:true}).click();await energy.locator('.gc-energy-card').first().waitFor();assert.equal(await energy.getByRole('button',{name:'Calcular gasto energético',exact:true}).isVisible(),false);assert.match(await energy.locator('.gc-energy-card').first().innerText(),/1\.370/);
     assert.equal(await energy.getByLabel('Idade',{exact:true}).inputValue(),'30');assert.equal(await energy.getByLabel('Peso (kg)',{exact:true}).inputValue(),'65');assert.equal(await energy.getByLabel('Altura (cm)',{exact:true}).inputValue(),'165');
     assert.equal(await energy.getByLabel('Gestação ou lactação',{exact:true}).isVisible(),false);assert.equal(await editor.locator('.gc-diet-objective').getByLabel('Objetivo informado').inputValue(),'hypertrophy');assert.equal(await editor.locator('.gc-diet-model').getByLabel('Modelo de dieta').inputValue(),'hypertrophy');
     assert.equal(await energy.locator('.gc-energy-card').count(),3);assert.equal(await energy.getByRole('button',{name:'Usar GET como referência no editor'}).isDisabled(),true);
     await energy.getByLabel('Fator de atividade (PAL)',{exact:true}).selectOption('1.6');
     assert.match(await energy.locator('.gc-energy-total').innerText(),/2\.\d{3}/);assert.equal(await energy.locator('.gc-energy-segment').count(),2);assert.match(await editor.locator('.gc-macro-distribution-status').innerText(),/Distribuição inicial do modelo/);assert.equal(await editor.locator('.gc-meal-results > .gc-meal-card').count(),0);
     assert.ok(await energy.getByRole('button',{name:'Usar GET como referência no editor'}).isEnabled());
     await energy.getByLabel('Fator de atividade (PAL)',{exact:true}).selectOption('custom');assert.ok(await energy.getByLabel('Fator personalizado',{exact:true}).isVisible());
     await energy.getByLabel('Fator personalizado',{exact:true}).fill('1.75');assert.ok(await energy.locator('.gc-energy-visual').isVisible());await energy.getByRole('button',{name:'Usar GET como referência no editor'}).click();
     const model=editor.locator('.gc-diet-model'),objective=editor.locator('.gc-diet-objective'),goals=editor.locator('.gc-diet-macro-goals');
     assert.ok(await model.evaluate(e=>e.open));assert.equal(await model.getByLabel('Rotina a considerar',{exact:true}).inputValue(),'shift');assert.ok(await goals.evaluate(e=>e.open));assert.match(await objective.locator('.gc-diet-reference[role=status]').innerText(),/GET estimado:/);
     const kcal=objective.getByLabel('Meta diária de energia definida pelo nutricionista (kcal)',{exact:true});assert.ok(Number(await kcal.inputValue())>0);await kcal.fill('2000');
     const sliders=goals.locator('input[type=range]');assert.equal(await sliders.count(),3);assert.ok(await goals.locator('.gc-macro-pie').isVisible());
     const vals=async()=>sliders.evaluateAll(es=>es.map(x=>Number(x.value)));
     const move=async(i,v)=>{await sliders.nth(i).evaluate((e,value)=>{e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}))},v)};
     const v0=await vals();await move(0,55);const v1=await vals();assert.equal(v1[0],55);assert.ok(v1[1]<v0[1]&&v1[2]<v0[2]);assert.ok(Math.abs(v1.reduce((a,b)=>a+b,0)-100)<.01);
     await move(1,35);const v2=await vals();assert.equal(v2[1],35);assert.ok(v2[0]<v1[0]&&v2[2]<v1[2]);await move(2,30);const v3=await vals();assert.equal(v3[2],30);assert.ok(v3[0]<v2[0]&&v3[1]<v2[1]);assert.ok(Math.abs(v3.reduce((a,b)=>a+b,0)-100)<.01);
     await goals.getByText('Ajustar valores em gramas',{exact:true}).click();const carbs=goals.getByLabel('Meta de carboidrato (g/dia)',{exact:true}),protein=goals.getByLabel('Meta de proteína (g/dia)',{exact:true}),fat=goals.getByLabel('Meta de lipídios (g/dia)',{exact:true});assert.ok(Math.abs(Number(await carbs.inputValue())*4+Number(await protein.inputValue())*4+Number(await fat.inputValue())*9-2000)<.02);
     await goals.getByText('Ajustar valores em gramas',{exact:true}).click();
     await energy.getByText('Comparar estimativas das equações',{exact:true}).click();assert.ok(await energy.locator('.gc-energy-comparison-row').count()>=3);
     await page.setViewportSize({width:393,height:852});assert.equal(await boards.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);assert.ok(await goals.evaluate(e=>e.scrollWidth<=e.clientWidth+2));assert.equal(await energy.locator('.gc-energy-total').evaluate(e=>getComputedStyle(e).gridColumn),'1 / -1');assert.ok(await energy.evaluate(e=>e.scrollWidth<=e.clientWidth+2));await page.setViewportSize({width:1366,height:768});
     await energy.getByText('Dados para o cálculo',{exact:true}).click();await energy.getByLabel('Peso (kg)',{exact:true}).fill('66');assert.equal(await energy.locator('.gc-energy-results').count(),0);
     await data.locator(':scope > summary').click();
     const mealsPanel=page.locator('.gc-nutrition-editor > details').first();assert.ok(await mealsPanel.getByRole('button',{name:'Adicionar ingrediente',exact:true}).isVisible());
     await mealsPanel.getByText('Receitas e cálculo por porção',{exact:true}).click();
     await mealsPanel.getByRole('button',{name:'Exemplo: pizza caseira de frigideira',exact:true}).click();
     const summary=page.locator('.gc-nutrition-macrobar');assert.ok((await summary.locator('strong').first().innerText()).includes('kcal'));
     assert.ok(!(await summary.locator('strong').first().innerText()).startsWith('—'));
     assert.ok((await summary.locator('.gc-nutrition-macro-status').innerText()).includes('prévia'));
     const before=await summary.locator('strong').allTextContents();
     await mealsPanel.locator('.gc-nutrition-ingredient input[type=number]').first().fill('90');
     const totals=await summary.locator('strong').allTextContents();assert.notDeepEqual(totals,before);
     await mealsPanel.getByRole('button',{name:'Salvar refeição no conjunto',exact:true}).click();
     assert.deepEqual(await summary.locator('strong').allTextContents(),totals);
     assert.ok(!(await summary.locator('.gc-nutrition-macro-status').innerText()).includes('prévia'));
     const mealCard=mealsPanel.locator('.gc-meal-results > .gc-meal-card').first();
     assert.equal(await mealCard.locator('.gc-meal-header h4').count(),1);
     assert.equal(await mealCard.locator(':scope > .gc-meal-food-list > .gc-meal-food-row').count(),4);
     assert.ok(await mealCard.locator(':scope > .gc-meal-food-list > .gc-meal-food-row > .gc-meal-food-name').first().isVisible());
     assert.ok(await mealCard.locator(':scope > .gc-meal-food-list > .gc-meal-food-row > .gc-meal-food-quantity').first().isVisible());
     assert.equal(await mealCard.locator(':scope > .gc-meal-macros > .gc-meal-macro').count(),4);
     const mapped=mealCard.locator('details.gc-meal-adjust').first();assert.equal(await mapped.evaluate(e=>e.open),false);
     await mapped.locator(':scope > summary').click();const savedQty=mapped.getByLabel('Quantidade',{exact:true}).first();const originalQty=await savedQty.inputValue();await savedQty.fill(String(Number(originalQty)+1));
     assert.notDeepEqual(await summary.locator('strong').allTextContents(),totals);
     await savedQty.fill(originalQty);assert.deepEqual(await summary.locator('strong').allTextContents(),totals);
     await mapped.locator(':scope > summary').click();
     await page.setViewportSize({width:393,height:852});assert.ok(await mealCard.evaluate(e=>e.scrollWidth<=e.clientWidth+2));assert.equal(await mealCard.locator(':scope > .gc-meal-macros').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
     await page.setViewportSize({width:1366,height:768});
     assert.equal(await mealsPanel.getByLabel('Refeição ou receita',{exact:true}).inputValue(),'');
     
     await mealsPanel.getByRole('button',{name:'Alimentos, receitas favoritas e modelos',exact:true}).click();
     assert.ok(await page.getByText('Banco de refeições e receitas favoritas',{exact:true}).isVisible());assert.ok(await mealsPanel.isVisible());
     await page.getByText('Análises opcionais e referências',{exact:true}).click();await page.getByText('EM Smart Diet · otimizar porções e revisar',{exact:true}).waitFor();
     assert.deepEqual(await summary.locator('strong').allTextContents(),totals);
     await page.getByText('Revisar e salvar dieta',{exact:true}).click();
     assert.ok(await page.getByRole('button',{name:'Salvar rascunho privado',exact:true}).isVisible());assert.ok(await page.getByRole('button',{name:'Liberar plano revisado',exact:true}).isVisible());
     assert.ok(await model.getByLabel('Modelo de dieta',{exact:true}).isVisible());await kcal.fill('2100');
     await model.getByLabel('Modelo de dieta',{exact:true}).selectOption('hypertrophy');assert.equal(await editor.locator('.gc-meal-results > .gc-meal-card').count(),1);page.once('dialog',d=>d.accept());await model.getByRole('button',{name:'Criar dieta',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.gc-meal-results > .gc-meal-card').length===5);
     const loaded=editor.locator('.gc-meal-results > .gc-meal-card');assert.equal(await loaded.first().locator('.gc-meal-header h4').innerText(),'Antes do plantão');assert.equal(await loaded.last().locator('.gc-meal-header h4').innerText(),'Após o plantão');assert.equal(await loaded.locator('.gc-meal-time').count(),0);assert.equal(await kcal.inputValue(),'2100');assert.match(await model.locator('.gc-diet-model-active').innerText(),/Hipertrofia/);assert.ok(await loaded.first().locator('.gc-meal-food-nutrient-kcal').first().isVisible());assert.match(await loaded.first().locator('.gc-meal-food-nutrient-kcal strong').first().innerText(),/kcal/);assert.ok(await loaded.first().getByRole('button',{name:'Editar quantidades',exact:true}).isVisible());
     const planActions=editor.locator('.gc-plan-actions');assert.ok(await planActions.getByRole('button',{name:'Recalcular dieta',exact:true}).isVisible());
     assert.equal(await page.locator('.gc-goal-percent').count(),4);
     const firstMeal=loaded.first();const quantities=firstMeal.locator('details.gc-meal-adjust').first();await quantities.locator(':scope > summary').click();const locked=quantities.locator('input[type=checkbox]').first();await locked.check();const lockedQty=await quantities.getByLabel('Quantidade',{exact:true}).first().inputValue();assert.ok(await firstMeal.getByText('Quantidade fixada',{exact:true}).isVisible());
     await planActions.getByRole('button',{name:'Recalcular dieta',exact:true}).click();const recalc=editor.locator('.gc-quick-recalc');await recalc.locator('.gc-recalc-grid').waitFor();assert.equal(await recalc.locator('.gc-recalc-grid > div').count(),4);assert.equal(await quantities.getByLabel('Quantidade',{exact:true}).first().inputValue(),lockedQty);
     await planActions.getByRole('button',{name:'Lista de compras',exact:true}).click();assert.ok(await editor.locator('summary').filter({hasText:'Lista de compras'}).isVisible());assert.ok(await editor.getByText(/porção comestível\/estado cadastrado/).first().isVisible());
     await planActions.getByRole('button',{name:'Custo alimentar',exact:true}).click();assert.ok(await editor.getByLabel('Orçamento semanal (R$)',{exact:true}).isVisible());
     assert.ok(await firstMeal.getByRole('button',{name:'Trocar alimento',exact:true}).first().isVisible());await firstMeal.getByRole('button',{name:'Trocar alimento',exact:true}).first().click();const swap=firstMeal.locator('.gc-quick-swap');assert.ok(await swap.getByLabel('Novo alimento',{exact:true}).isVisible());await swap.getByLabel('Novo alimento',{exact:true}).selectOption('173944');await swap.getByRole('button',{name:'Aplicar troca',exact:true}).waitFor();
     await planActions.getByRole('button',{name:'Duplicar plano',exact:true}).click();assert.ok(await page.getByLabel('Nova rotina',{exact:true}).isVisible());

     
   }else{
     await page.locator('button[data-tab="Nutrição"]').evaluate(b=>b.click());const menu=page.getByRole('tablist',{name:'Minha alimentação',exact:true});await menu.waitFor();
     assert.equal(await page.getByRole('button',{name:'Montar dieta',exact:true}).count(),0);
     assert.deepEqual(await menu.getByRole('tab').allTextContents(),['Hoje','Acompanhamento','Opções']);assert.equal(await menu.getByRole('tab',{name:'Hoje',exact:true}).getAttribute('aria-selected'),'true');
     await page.getByRole('heading',{name:'Plano alimentar sintético',exact:true}).waitFor();assert.ok(await page.getByText(/Refeição de teste/).first().isVisible());
     assert.equal(await page.getByText('Privacidade e autorização',{exact:true}).isVisible(),false);
     await menu.getByRole('tab',{name:'Acompanhamento',exact:true}).click();assert.ok(await page.getByText('Água e bem-estar · hoje',{exact:true}).isVisible());await page.getByText('Água e bem-estar · hoje',{exact:true}).click();await page.getByText('Histórico de hidratação · 7, 14 e 30 dias',{exact:true}).click();await page.getByRole('combobox',{name:'Período de hidratação'}).selectOption('30');await page.waitForFunction(()=>document.querySelectorAll('.gc140-hydration-row').length===30);
     await menu.getByRole('tab',{name:'Opções',exact:true}).click();assert.ok(await page.getByText('Privacidade e autorização',{exact:true}).isVisible());assert.ok(await page.getByText('Dieta sem internet',{exact:true}).isVisible());await page.getByText('Receitas fitness e preparações',{exact:true}).click();await page.getByRole('searchbox',{name:'Buscar receita'}).fill('banana');await page.getByText('Aveia com banana e iogurte',{exact:true}).click();assert.ok(await page.getByRole('button',{name:'Baixar receita em PDF',exact:true}).first().isVisible());
     assert.equal(await page.getByRole('button',{name:'Liberar plano revisado',exact:true}).count(),0);
   }
   assert.deepEqual(await page.evaluate(()=>window.mockMutations),[]);assert.deepEqual(errors,[]);await page.close();console.log('PASS nutrition workspace '+role);
 }
 const appSource=await readFile(resolve(base,'app.js'),'utf8');
 assert.ok(!appSource.includes('/EM_Squad_original_4K.png'));
 assert.ok(!appSource.includes('club-photo-banner'));
 assert.ok(appSource.includes('header.append(controls)'));
 const toolbarMarker='/* Compact account toolbar — no promotional photograph. */';
 const toolbarSource=appSource.slice(appSource.indexOf(toolbarMarker));
 const toolbarCss=toolbarSource.split('style.textContent=`')[1].split('`;document.head.append(style);')[0];
 for(const viewport of [{width:1366,height:768},{width:393,height:852}]){
   const shell=await browser.newPage({viewport});
   await shell.setContent(`<!doctype html><html data-gc-theme="dark" data-gc-preference="dark"><head><link rel="stylesheet" href="${origin}/appearance.css"><link rel="stylesheet" href="${origin}/desktop-v135.css"><style>body{margin:auto;padding:18px}#gym-premium-header:not([hidden]){display:block!important;overflow:visible!important}body.club-central-mode #app>iframe{height:calc(100dvh - 180px)!important;min-height:480px}#club-profile-menu{position:absolute;left:8px;top:100%;width:250px}</style><style>${toolbarCss}</style></head><body class="club-central-mode"><header id="gym-premium-header"><div class="club-header-controls"><button aria-label="Abrir meu perfil">P</button><button aria-label="Abrir notificações">N</button></div><div id="club-profile-menu">Aparência</div></header><div id="app"><iframe src="about:blank"></iframe></div></body></html>`);
   for(const theme of ['light','dark']){
     await shell.evaluate(theme=>document.documentElement.dataset.gcTheme=theme,theme);
     const bounds=await shell.evaluate(()=>{const header=document.querySelector('#gym-premium-header'),frame=document.querySelector('iframe'),menu=document.querySelector('#club-profile-menu'),controls=document.querySelector('.club-header-controls');return{headerHeight:header.getBoundingClientRect().height,frameBottom:frame.getBoundingClientRect().bottom,frameHeight:frame.getBoundingClientRect().height,headerOverflow:getComputedStyle(header).overflow,menuTop:menu.getBoundingClientRect().top,headerBottom:header.getBoundingClientRect().bottom,headerRight:header.getBoundingClientRect().right,controlRight:controls.getBoundingClientRect().right,buttons:controls.querySelectorAll('button').length,photos:header.querySelectorAll('img').length,display:getComputedStyle(header).display}});
     assert.ok(bounds.headerHeight<=52);assert.equal(bounds.headerOverflow,'visible');assert.equal(bounds.display,'flex');
     assert.equal(bounds.buttons,2);assert.equal(bounds.photos,0);assert.ok(bounds.headerRight-bounds.controlRight<=10);
     assert.ok(bounds.menuTop>=bounds.headerBottom);
     if(viewport.width>=851){assert.ok(bounds.frameBottom<=viewport.height);assert.ok(bounds.frameHeight>=680)}
     assert.ok(await shell.getByRole('button',{name:'Abrir meu perfil'}).isVisible());assert.ok(await shell.getByRole('button',{name:'Abrir notificações'}).isVisible());
   }
   await shell.close();console.log('PASS photo-free account toolbar '+viewport.width+'x'+viewport.height);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}

/* Full training page at mobile and desktop widths using synthetic accounts only.
   No production Supabase requests; the test route rejects every external request. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {exerciseBank} from '../training/programs-v16.js';
import {presetCardio} from '../training/cardio-protocols-v168.js';
import {clubDate,shiftClubDate} from '../training/launch-v169.js';
const base=process.cwd(),today=clubDate(),dayIndex=(new Date(today+'T12:00:00Z').getUTCDay()+6)%7;
const exercise={id:'ex-test',name:'Agachamento controlado',equipment:'Peso corporal',muscle:'Quadríceps',instructions:'Execução sintética para teste.'};
const week=Array(7).fill('Descanso');for(const i of [dayIndex,(dayIndex+2)%7,(dayIndex+4)%7])week[i]='A';
const strength={day:'A',exercise_id:exercise.id,name:exercise.name,sets:3,reps:'10',rest:60,rir:2,seriesPlan:[{seriesType:'warmup',reps:'15',rest:45,rir:4},{seriesType:'valid',reps:'10',rest:60,rir:2},{seriesType:'valid',reps:'10',rest:60,rir:2}],primaryMuscle:'Quadríceps',technique:'Tradicional',week,split:'A'};
const plan={id:'plan-test',athlete:'test-student',title:'Ficha sintética',starts:shiftClubDate(today,-10),ends:shiftClubDate(today,30),days:[strength,presetCardio('tabata-marcha',{day:'A'})]};
const fixture={profiles:[{id:'test-student',name:'Aluna sintética',coach:false},{id:'test-coach',name:'Treinador sintético',coach:true}],gr6_exercises:[exercise,...Object.entries(exerciseBank).map(([key,names])=>({id:'synthetic-'+key,name:names[0],equipment:'Equipamento sintético',muscle:'Quadríceps'}))],gr6_plans:[plan],gr6_sessions:[],gc_attendance:[{athlete:'test-student',modality:'consultoria'}],gr6_anamneses:[{id:'test-anam',athlete:'test-student',created_at:new Date().toISOString(),answers:{'Dados pessoais':{'Objetivo principal':'Hipertrofia'},Treino:{'Dias disponíveis':'segunda, quarta e sexta','Duração disponível por sessão':'45 min','Experiência com musculação':'Intermediário'}}}]};
const mock=`
export function createClient(){
 const fixture=${JSON.stringify(fixture)},params=new URLSearchParams(location.search),coach=params.get('role')==='coach',guest=params.get('role')==='guest',id=coach?'test-coach':'test-student';
 const current={id,user_metadata:{gc_welcome_v158_seen:{student:true,coach:true}}};
 window.launchWrites=[];window.launchReads=[];window.launchAuthRequests=[];
 class Q{
  constructor(table){this.table=table;this.filters=[];this.singleRow=false;this.first=0;this.last=9999;this.orderBy=null;window.launchReads.push(table)}
  select(){return this}eq(k,v){this.filters.push(r=>r[k]===v);return this}neq(k,v){this.filters.push(r=>r[k]!==v);return this}in(k,v){this.filters.push(r=>v.includes(r[k]));return this}
  gte(k,v){this.filters.push(r=>r[k]>=v);return this}lte(k,v){this.filters.push(r=>r[k]<=v);return this}gt(){return this}lt(){return this}is(){return this}not(){return this}or(){return this}like(){return this}
  order(k,o={}){this.orderBy=[k,o.ascending!==false];return this}range(a,b){this.first=a;this.last=b;return this}limit(n){this.last=n-1;return this}maybeSingle(){this.singleRow=true;return this}single(){return this.maybeSingle()}
  then(ok,fail){let rows=(fixture[this.table]||[]).filter(r=>this.filters.every(fn=>fn(r)));if(this.orderBy){const [k,asc]=this.orderBy;rows.sort((a,b)=>String(a[k]??'').localeCompare(String(b[k]??''))*(asc?1:-1))}
   const count=rows.length;rows=rows.slice(this.first,this.last+1);return Promise.resolve({data:this.singleRow?rows[0]||null:rows,count,error:null}).then(ok,fail)}
  insert(){window.launchWrites.push(this.table);throw Error('Escrita bloqueada no teste sintético')}update(){return this.insert()}upsert(){return this.insert()}delete(){return this.insert()}
 }
 return {auth:{getSession:async()=>({data:{session:guest?null:{user:current}},error:null}),getUser:async()=>({data:{user:guest?null:current},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),updateUser:async()=>({data:{user:current},error:null}),signInWithPassword:async()=>({data:null,error:{message:'Invalid login credentials'}}),resetPasswordForEmail:async email=>{window.launchAuthRequests.push(email);return {data:{},error:null}}},from:t=>new Q(t),rpc:async()=>({data:false,error:null}),channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null})})},functions:{invoke:async()=>({error:{message:'Serviço externo bloqueado no teste'}})}}
}`;
const server=createServer(async(req,res)=>{try{let p=new URL(req.url,'http://localhost').pathname;if(p==='/')p='/index.html';if(p==='/training/')p='/training/index.html';if(p==='/config.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end("export const URL='https://synthetic.invalid',KEY='synthetic';")}const f=resolve(base,'.'+p);if(!f.startsWith(base+sep))return res.writeHead(403).end();const data=await readFile(f);const types={js:'text/javascript',css:'text/css',html:'text/html; charset=utf-8',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg'};res.writeHead(200,{'Content-Type':types[p.split('.').at(-1)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.GC_CHROMIUM_PATH?{executablePath:process.env.GC_CHROMIUM_PATH}:{})});
 for(const viewport of [{width:393,height:852},{width:1440,height:900}]){
  for(const role of ['coach','student']){
   const page=await browser.newPage({viewport,serviceWorkers:'block'}),errors=[],dialogs=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async d=>{dialogs.push(d.message());await d.accept()});
   await page.route('**/*',async route=>{const u=route.request().url();if(u.startsWith('https://esm.sh/@supabase/supabase-js@2'))return route.fulfill({contentType:'text/javascript',body:mock});if(u.startsWith(origin+'/'))return route.continue();return route.abort()});
   await page.goto(origin+'/training/?role='+role);await page.waitForFunction(()=>document.documentElement.dataset.gcCentralReady==='true');assert.equal(await page.locator('html').getAttribute('data-gc-role'),role);
   if(role==='coach'){
    const overview=page.locator('.gc174-overview');
    await overview.getByRole('button',{name:'Alunos cadastrados: 1',exact:true}).waitFor();
    await overview.getByRole('button',{name:'Com ficha ativa: 1',exact:true}).click();
    await page.getByRole('heading',{name:'Meus alunos',exact:true}).waitFor();
    await page.getByRole('button',{name:'Abrir perfil de Aluna sintética',exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'directory overflow '+viewport.width);
    const directory=page.locator('.gc181-directory');
    await directory.getByText(/Semana 2\/6/).waitFor();
    await directory.getByRole('button',{name:'Atenção: 1',exact:true}).click();
    assert.equal(await directory.locator('.student-card').count(),1);
    await directory.getByRole('searchbox',{name:'Buscar aluno'}).fill('Não existe');
    await directory.getByText('Nenhum aluno encontrado',{exact:true}).waitFor();
    await directory.getByRole('button',{name:'Limpar filtros',exact:true}).click();
    await directory.getByRole('button',{name:'Abrir perfil de Aluna sintética',exact:true}).click();
    const profile=page.locator('.gc181-profile');
    await profile.getByRole('heading',{name:'Aluna sintética',exact:true}).waitFor();
    const profileTabs=profile.getByRole('tablist',{name:'Ficha do aluno'});
    await profileTabs.getByRole('tab',{name:'Treinos',exact:true}).click();
    await profile.getByRole('button',{name:'Remontagem de treino',exact:true}).waitFor();
    await profileTabs.getByRole('tab',{name:'Anamnese',exact:true}).click();
    await profile.getByRole('button',{name:'Anamnese e relatório',exact:true}).waitFor();
    await profileTabs.getByRole('tab',{name:'Plano',exact:true}).click();
    await profile.getByRole('button',{name:'Mensalidades',exact:true}).waitFor();
    await profileTabs.getByRole('tab',{name:'Visão geral',exact:true}).click();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'profile overflow '+viewport.width);
    assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
    await profile.getByRole('button',{name:'Voltar para alunos',exact:true}).click();
    await directory.getByRole('button',{name:'Abrir perfil de Aluna sintética',exact:true}).waitFor();
    await page.locator('#nav button[data-tab="Central"]').click();
    await page.locator('[data-tour-target="Gestão"]').click();await page.getByRole('button',{name:'Preparação de lançamento',exact:true}).click();
    await page.getByRole('heading',{name:'Selecionar cinco alunos',exact:true}).waitFor();await page.getByText(/0\/5 selecionados · 1 com ficha vigente/).waitFor();assert.ok(await page.getByRole('button',{name:'Iniciar piloto de 7 dias',exact:true}).isDisabled());
    await page.getByRole('button',{name:'Sugerir alunos com ficha vigente',exact:true}).click();await page.getByText(/1\/5 selecionados/).waitFor();
    assert.ok(await page.getByRole('button',{name:'Iniciar piloto de 7 dias',exact:true}).isDisabled());await page.getByText('Materiais de divulgação e tutorial',{exact:true}).click();
    if(viewport.width===393){const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar arte para Stories',exact:true}).click();const file=await downloaded;assert.equal(file.suggestedFilename(),'Gym_Club_Lancamento_Stories_1080x1920.png');const bytes=await readFile(await file.path());assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),1920)}
    await page.getByRole('button',{name:'Abrir biblioteca de exercícios',exact:true}).click();await page.getByRole('heading',{name:'Biblioteca de exercícios',exact:true}).waitFor();await page.getByText('Revisão de lançamento',{exact:true}).waitFor();await page.getByText(/referências externas com título localizado publicamente/).waitFor();
    await page.locator('#nav button[data-tab="Central"]').click();await page.locator('[data-tour-target="Treino"]').waitFor();console.log('PASS private pilot, media review and kit '+viewport.width+'px');
    await page.locator('[data-tour-target="Treino"]').click();await page.locator('.gc-coach-hub').getByRole('button',{name:'Montar treino',exact:true}).click();
    await page.getByLabel('Pesquisar aluna',{exact:true}).fill('sintética');assert.equal(await page.getByRole('combobox',{name:'Aluno',exact:true}).count(),0);
    await page.getByRole('button',{name:'Aluna sintética',exact:true}).click();await page.getByRole('button',{name:'Montagem inteligente',exact:true}).click();
    await page.getByText(/Anamnese carregada/).waitFor();await page.getByRole('combobox',{name:'Divisão para 3 dias'}).selectOption('lower');
    await page.getByRole('checkbox',{name:/Revisei avaliação/}).check();await page.getByRole('button',{name:'Gerar treino',exact:true}).click();
    const tabs=page.getByRole('tablist',{name:'Treinos da ficha'});await tabs.getByRole('tab',{name:/Treino A/}).waitFor();assert.equal(await tabs.getByRole('tab').count(),3);
    await tabs.getByRole('tab',{name:/Treino B/}).click();const bPanel=page.getByRole('tabpanel',{name:/Treino B/});await bPanel.waitFor();const firstB=bPanel.locator('.gc175-exercise-card').first();assert.equal(await firstB.locator('.gc182-exercise-fold').evaluate(e=>e.open),false);assert.equal(await firstB.getByRole('button',{name:'+ série válida',exact:true}).isVisible(),false);await firstB.locator('.gc182-exercise-summary').click();await bPanel.getByRole('button',{name:'+ série válida',exact:true}).first().click();const after=await bPanel.locator('.gc175-exercise-card').first().innerText();
    await tabs.getByRole('tab',{name:/Treino C/}).click();await page.getByRole('tabpanel',{name:/Treino C/}).waitFor();await tabs.getByRole('tab',{name:/Treino B/}).click();assert.equal(await bPanel.locator('.gc175-exercise-card').first().innerText(),after);
    await tabs.getByRole('tab',{name:/Treino A/}).click();await page.getByRole('button',{name:'Prescrição individual',exact:true}).click();await page.getByRole('combobox',{name:'Divisão de treino',exact:true}).selectOption('ABCD');assert.equal(await tabs.getByRole('tab').count(),4);const tabRects=await tabs.getByRole('tab').evaluateAll(es=>es.map(e=>({top:e.getBoundingClientRect().top,right:e.getBoundingClientRect().right,left:e.getBoundingClientRect().left})));assert.ok(tabRects.every(r=>Math.abs(r.top-tabRects[0].top)<2));assert.ok(tabRects.every((r,i)=>!i||r.left>=tabRects[i-1].right));await tabs.getByRole('tab',{name:'Treino D',exact:true}).click();await page.getByRole('tabpanel',{name:'Treino D',exact:true}).getByText('Nenhum exercício. Use + Adicionar exercício.',{exact:true}).waitFor();const dPanel=page.getByRole('tabpanel',{name:'Treino D',exact:true}),library=page.locator('.gc183-library');assert.equal(await library.evaluate(e=>e.open),viewport.width>=1050);if(viewport.width<1050)await library.locator('summary').click();const librarySearch=library.getByRole('searchbox',{name:'Buscar exercício, músculo ou equipamento'});await librarySearch.fill('agachamento controlado');await library.getByRole('button',{name:'Adicionar Agachamento controlado da biblioteca',exact:true}).click();let quickAdd=page.getByRole('dialog');assert.equal(await quickAdd.getByLabel('Exercício',{exact:true}).inputValue(),'ex-test');await quickAdd.getByRole('button',{name:'Adicionar à ficha',exact:true}).click();await dPanel.locator('.gc175-exercise-card').first().waitFor();const secondExercise=fixture.gr6_exercises.find(e=>e.id!=='ex-test'&&e.name!=='Agachamento controlado');await librarySearch.fill(secondExercise.name);await library.getByRole('button',{name:'Adicionar '+secondExercise.name+' da biblioteca',exact:true}).first().click();await page.getByRole('dialog').getByRole('button',{name:'Adicionar à ficha',exact:true}).click();assert.equal(await dPanel.locator('.gc175-exercise-card').count(),2);
    const dFirst=dPanel.locator('.gc175-exercise-card').first();await dFirst.locator('.gc182-exercise-summary').click();await dFirst.getByRole('button',{name:'Editar séries',exact:true}).click();const inline=dFirst.locator('.gc183-inline-series');await inline.getByLabel('Repetições — série 1',{exact:true}).fill('12–14');await inline.getByRole('button',{name:'Salvar séries',exact:true}).click();assert.equal(await dFirst.locator('.gc183-inline-series').count(),0);await dFirst.locator('.gc175-series>summary').click();await dFirst.getByText('12–14',{exact:true}).first().waitFor();await dFirst.getByRole('button',{name:'Editar séries',exact:true}).click();await dFirst.locator('.gc183-inline-series').getByRole('button',{name:'Cancelar edição de séries',exact:true}).click();assert.ok(await dFirst.getByRole('button',{name:'Editar séries',exact:true}).isEnabled());
    assert.equal(await dPanel.locator('input[data-draft]:visible').count(),0);await dPanel.getByRole('button',{name:'Selecionar',exact:true}).click();assert.equal(await dPanel.locator('input[data-draft]:visible').count(),2);const bulk=page.locator('.gc183-bulk');assert.equal(await bulk.getByLabel('RIR (vazio mantém)',{exact:true}).isVisible(),false);await bulk.getByRole('button',{name:'Selecionar todos',exact:true}).click();await bulk.getByLabel('RIR (vazio mantém)',{exact:true}).fill('3');await bulk.getByRole('checkbox',{name:/Aplicar repetições/}).check();await bulk.getByRole('button',{name:'Aplicar aos selecionados',exact:true}).click();assert.equal(await bulk.isVisible(),false);assert.equal(await dPanel.locator('input[data-draft]:visible').count(),0);
    if(viewport.width>=1050){const firstName=await dPanel.locator('.gc175-exercise-card h4').first().innerText(),secondName=await dPanel.locator('.gc175-exercise-card h4').last().innerText();if(await dPanel.locator('.gc182-exercise-fold').first().evaluate(e=>e.open))await dPanel.locator('.gc182-exercise-summary').first().click();const source=dPanel.locator('.gc183-grip').first(),destination=dPanel.locator('.gc182-exercise-summary').last();await destination.scrollIntoViewIfNeeded();await source.scrollIntoViewIfNeeded();const sb=await source.boundingBox(),db=await destination.boundingBox();assert.ok(sb&&db);await page.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2);await page.mouse.down();await page.mouse.move(db.x+db.width/2,db.y+db.height/2,{steps:12});await page.mouse.up();assert.equal(await dPanel.locator('.gc175-exercise-card h4').first().innerText(),secondName);assert.equal(await dPanel.locator('.gc175-exercise-card h4').last().innerText(),firstName);const l=await library.boundingBox(),p=await dPanel.boundingBox();assert.ok(l.x>=p.x+p.width-2,'library is beside exercises on desktop');}else await library.locator('summary').click();
    await page.getByText('Reaproveitar ficha ou modelo',{exact:true}).waitFor();assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
    await tabs.getByRole('tab',{name:'Treino A',exact:true}).click();await page.locator('.gc182-notes>summary').click();await page.getByLabel('Orientações para toda a ficha').fill('Observação de teste');assert.equal(await page.getByLabel('Orientações para toda a ficha').inputValue(),'Observação de teste');assert.equal(await page.locator('.gc51-manual').count(),0);
    await page.locator('.gc182-cardio>summary').click();const panel=page.locator('.gc176-section .gc168-presets').last();await panel.getByLabel('Protocolo pronto').selectOption('tabata-marcha');await panel.getByText('Aquecimento · 5 min',{exact:true}).waitFor();await panel.getByRole('button',{name:'Adicionar à ficha',exact:true}).click();await page.locator('.gc182-cardio .gc175-cardio summary h4').first().waitFor();
    assert.equal(await page.getByText('Adicionar ou editar exercício',{exact:true}).count(),0);const aPanel=page.getByRole('tabpanel',{name:'Treino A',exact:true});await aPanel.getByRole('button',{name:'+ Adicionar exercício',exact:true}).click();const addDialog=page.getByRole('dialog');await addDialog.getByLabel('Exercício',{exact:true}).selectOption('ex-test');await addDialog.getByLabel('Séries válidas',{exact:true}).fill('3');await addDialog.getByRole('button',{name:'Adicionar à ficha',exact:true}).click();assert.equal(await page.locator('.gc51-manual').count(),0);
    const card=page.locator('.gc175-exercise-card:not(.gc175-cardio)').filter({has:page.locator('h4').filter({hasText:/^Agachamento controlado$/})}).first();
    await card.locator('.gc182-exercise-summary').waitFor();assert.equal(await card.locator('.gc175-exercise-metrics').isVisible(),false);await card.locator('.gc182-exercise-summary').click();
    await card.getByRole('button',{name:'Editar exercício',exact:true}).waitFor();
    await card.getByRole('button',{name:'Editar séries',exact:true}).waitFor();
    assert.equal(await card.locator('.gc175-exercise-metric').count(),4);
    assert.equal(await card.locator('.gc175-series').evaluate(e=>e.open),false);
    assert.equal(await card.locator('.gc175-options').evaluate(e=>e.open),false);
    await card.locator('.gc175-series>summary').click();
    assert.equal(await card.locator('.gc175-series-entry').count(),3);
    await card.locator('.gc175-options>summary').click();
    await card.getByRole('button',{name:'Substituir Agachamento controlado',exact:true}).waitFor();
    await card.getByRole('button',{name:'+ série válida',exact:true}).click();
    await card.getByText('Séries válidas: 4 de 4',{exact:true}).waitFor();assert.equal(await card.locator('.gc182-exercise-fold').evaluate(e=>e.open),true);await card.getByRole('button',{name:'Editar exercício',exact:true}).click();await card.locator('.gc51-manual').getByLabel('Repetições',{exact:true}).waitFor();await card.locator('.gc51-manual').getByRole('button',{name:'Salvar alteração',exact:true}).click();assert.equal(await card.locator('.gc182-exercise-fold').evaluate(e=>e.open),true);assert.equal(await page.locator('.gc51-manual').count(),0);await card.getByRole('button',{name:'Editar exercício',exact:true}).click();await card.locator('.gc51-manual').getByRole('button',{name:'Cancelar edição',exact:true}).click();assert.equal(await page.locator('.gc51-manual').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'prescription cards overflow '+viewport.width);
    assert.equal(await page.getByText('Renovar ficha anterior',{exact:true}).isVisible(),false);
    await page.locator('#nav button[data-tab="Central"]').click();await page.locator('[data-tour-target="Treino"]').click();await page.locator('.gc-coach-hub').getByRole('button',{name:'Remontagem de treino',exact:true}).click();await page.getByRole('button',{name:'Aluna sintética',exact:true}).click();
    await page.getByText('Renovar ficha anterior',{exact:true}).click();const renew=page.locator('.gc168-renewal');await renew.locator('summary').first().click();await renew.getByText(/Treino anterior: 6 séries válidas/).waitFor();await renew.getByLabel('Alteração semanal').selectOption('1');await renew.getByText(/6 → 6 séries\/semana/).waitFor(); // repeated three days: +1 cannot fit; the actual weekly result is not invented
    assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
   }else{
    await page.getByText('Minha semana',{exact:true}).waitFor();assert.equal(await page.locator('.gc169-days>div').count(),7);
    assert.equal(await page.getByRole('button',{name:'Preparação de lançamento',exact:true}).count(),0);
    await page.getByRole('button',{name:'Como usar o Gym Club',exact:true}).click();await page.locator('#gc-student-tour').waitFor();await page.getByRole('button',{name:'Etapa 2: Seu treino',exact:true}).click();await page.getByText('Etapa 2 de 9',{exact:true}).waitFor();await page.getByRole('button',{name:'Pular',exact:true}).click();await page.locator('#gc-student-tour').waitFor({state:'detached'});
    await page.locator('[data-tour-target="Histórico"]').click();await page.waitForFunction(()=>document.querySelector('#nav .more-toggle')?.getAttribute('aria-label')==='Mais · Histórico');assert.equal(await page.locator('#nav .more-toggle').getAttribute('aria-current'),'page');await page.locator('#nav button[data-tab="Central"]').click();await page.locator('[data-tour-target="Play"]').waitFor();console.log('PASS accessible tutorial and active overflow '+viewport.width+'px');
    await page.locator('[data-tour-target="Play"]').click();await page.locator('#gc-play').waitFor();const intro=page.getByRole('button',{name:'Pular abertura',exact:true});if(await intro.isVisible())await intro.click();
    await page.getByText('Treinos guiados',{exact:true}).waitFor();await page.locator('.gc165-lesson').first().click();const dialog=page.locator('.gc165-dialog');await dialog.waitFor({state:'visible'});assert.match(await dialog.getByRole('link',{name:'Se não reproduzir, abrir no YouTube'}).getAttribute('href'),/^https:\/\/www\.youtube\.com\/watch\?v=/);await dialog.getByRole('button',{name:'Tentar carregar vídeo novamente',exact:true}).waitFor();await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
    await page.locator('#nav button[data-tab="Central"]').click();await page.locator('[data-tour-target="Desafio"]').click();await page.getByRole('heading',{name:'Gym Rat Challenge',exact:true}).waitFor();await page.getByRole('button',{name:'Abrir desafio',exact:true}).waitFor();await page.locator('#nav button[data-tab="Central"]').click();await page.getByText('Minha semana',{exact:true}).waitFor();console.log('PASS Play and challenge links '+viewport.width+'px');
    await page.getByRole('button',{name:'Abrir minha ficha',exact:true}).click();await page.getByRole('heading',{name:'Ficha sintética',exact:true}).waitFor();assert.equal(await page.locator('.gc168-presets').count(),0);assert.equal(await page.locator('.gc168-renewal').count(),0);assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+role+' '+viewport.width);assert.deepEqual(errors,[]);assert.ok(dialogs.every(x=>/rascunho|alterações|sair|descartar/i.test(x)),dialogs.join(' | '));console.log('PASS authenticated synthetic '+role+' '+viewport.width+'px');await page.close();
  }
 }
 // Root sign-in and recovery: synthetic endpoint, no email sent.
 const guestPage=await browser.newPage({viewport:{width:393,height:852},serviceWorkers:'block'}),guestErrors=[];guestPage.on('pageerror',e=>guestErrors.push(e.message));
 await guestPage.route('**/*',async route=>{const u=route.request().url();if(u.startsWith('https://esm.sh/@supabase/supabase-js@2'))return route.fulfill({contentType:'text/javascript',body:mock});if(u.startsWith(origin+'/'))return route.continue();return route.abort()});
 await guestPage.goto(origin+'/?role=guest');const skipSplash=guestPage.getByRole('button',{name:'Pular abertura',exact:true});if(await skipSplash.isVisible())await skipSplash.click();
 await guestPage.locator('#app input[type=email]').first().fill('sintetico@example.invalid');await guestPage.locator('#app input[type=password]').first().fill('synthetic-pass');
 await guestPage.locator('#app section button.gym-neon-enter').click();await guestPage.getByText('E-mail ou senha incorretos. Confira os dados ou recupere sua senha.',{exact:true}).waitFor();
 await guestPage.getByRole('button',{name:'Esqueci minha senha',exact:true}).click();await guestPage.getByRole('heading',{name:'Recuperar senha',exact:true}).waitFor();assert.equal(await guestPage.getByLabel('E-mail cadastrado',{exact:true}).inputValue(),'sintetico@example.invalid');await guestPage.getByRole('button',{name:'Enviar link de recuperação',exact:true}).click();await guestPage.getByText(/Se o e-mail estiver cadastrado, você receberá um link/).waitFor();assert.deepEqual(await guestPage.evaluate(()=>window.launchAuthRequests),['sintetico@example.invalid']);assert.deepEqual(guestErrors,[]);console.log('PASS synthetic authentication and recovery form');await guestPage.close();
 // Actual offline HTML: synthetic password-protected pack + protocol instructions.
 const page=await browser.newPage({viewport:{width:393,height:852},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/offline-workout.html');await page.evaluate(async ({plan,origin})=>{const {seal,PACK_KEY}=await import(origin+'/training/offline-pack-v14.js?v=16900');localStorage.setItem(PACK_KEY,await seal({author:'test-student',createdAt:new Date().toISOString(),plans:[plan],media:{}},'synthetic-pass'))},{plan,origin});await page.reload();
 await page.getByPlaceholder('Senha offline').fill('synthetic-pass');await page.getByRole('button',{name:'Abrir minha ficha',exact:true}).click();await page.getByRole('button',{name:'Treino A',exact:true}).click();await page.getByRole('button',{name:'Próximo ›',exact:true}).click();await page.getByText('Aquecimento · 5 min',{exact:true}).waitFor();await page.getByRole('button',{name:'Iniciar / continuar',exact:true}).click();await page.getByRole('button',{name:'Pausar cardio',exact:true}).click();assert.deepEqual(errors,[]);console.log('PASS encrypted offline cardio screen');await page.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}

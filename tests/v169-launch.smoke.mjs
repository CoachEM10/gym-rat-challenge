/* Full training page at mobile and desktop widths using synthetic accounts only.
   No production Supabase requests; the test route rejects every external request. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {presetCardio} from '../training/cardio-protocols-v168.js';
import {clubDate,shiftClubDate} from '../training/launch-v169.js';
const base=process.cwd(),today=clubDate(),dayIndex=(new Date(today+'T12:00:00Z').getUTCDay()+6)%7;
const exercise={id:'ex-test',name:'Agachamento controlado',equipment:'Peso corporal',muscle:'Quadríceps',instructions:'Execução sintética para teste.'};
const week=Array(7).fill('Descanso');for(const i of [dayIndex,(dayIndex+2)%7,(dayIndex+4)%7])week[i]='A';
const strength={day:'A',exercise_id:exercise.id,name:exercise.name,sets:3,reps:'10',rest:60,rir:2,seriesPlan:[{seriesType:'warmup',reps:'15',rest:45,rir:4},{seriesType:'valid',reps:'10',rest:60,rir:2},{seriesType:'valid',reps:'10',rest:60,rir:2}],primaryMuscle:'Quadríceps',technique:'Tradicional',week,split:'A'};
const plan={id:'plan-test',athlete:'test-student',title:'Ficha sintética',starts:shiftClubDate(today,-10),ends:shiftClubDate(today,30),days:[strength,presetCardio('tabata-marcha',{day:'A'})]};
const fixture={profiles:[{id:'test-student',name:'Aluna sintética',coach:false},{id:'test-coach',name:'Treinador sintético',coach:true}],gr6_exercises:[exercise],gr6_plans:[plan],gr6_sessions:[],gc_attendance:[{athlete:'test-student',modality:'consultoria'}],gr6_anamneses:[{id:'test-anam',athlete:'test-student',created_at:new Date().toISOString(),answers:{'Dados pessoais':{'Objetivo principal':'Hipertrofia'},Treino:{'Dias disponíveis':'segunda, quarta e sexta','Duração disponível por sessão':'45 min','Experiência com musculação':'Intermediário'}}}]};
const mock=`
export function createClient(){
 const fixture=${JSON.stringify(fixture)},params=new URLSearchParams(location.search),coach=params.get('role')==='coach',id=coach?'test-coach':'test-student';
 const current={id,user_metadata:{gc_welcome_v158_seen:{student:true,coach:true}}};
 window.launchWrites=[];window.launchReads=[];
 class Q{
  constructor(table){this.table=table;this.filters=[];this.singleRow=false;this.first=0;this.last=9999;this.orderBy=null;window.launchReads.push(table)}
  select(){return this}eq(k,v){this.filters.push(r=>r[k]===v);return this}neq(k,v){this.filters.push(r=>r[k]!==v);return this}in(k,v){this.filters.push(r=>v.includes(r[k]));return this}
  gte(k,v){this.filters.push(r=>r[k]>=v);return this}lte(k,v){this.filters.push(r=>r[k]<=v);return this}gt(){return this}lt(){return this}is(){return this}not(){return this}or(){return this}like(){return this}
  order(k,o={}){this.orderBy=[k,o.ascending!==false];return this}range(a,b){this.first=a;this.last=b;return this}limit(n){this.last=n-1;return this}maybeSingle(){this.singleRow=true;return this}single(){return this.maybeSingle()}
  then(ok,fail){let rows=(fixture[this.table]||[]).filter(r=>this.filters.every(fn=>fn(r)));if(this.orderBy){const [k,asc]=this.orderBy;rows.sort((a,b)=>String(a[k]??'').localeCompare(String(b[k]??''))*(asc?1:-1))}
   const count=rows.length;rows=rows.slice(this.first,this.last+1);return Promise.resolve({data:this.singleRow?rows[0]||null:rows,count,error:null}).then(ok,fail)}
  insert(){window.launchWrites.push(this.table);throw Error('Escrita bloqueada no teste sintético')}update(){return this.insert()}upsert(){return this.insert()}delete(){return this.insert()}
 }
 return {auth:{getSession:async()=>({data:{session:{user:current}},error:null}),getUser:async()=>({data:{user:current},error:null})},from:t=>new Q(t),rpc:async()=>({data:false,error:null}),channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null})})},functions:{invoke:async()=>({error:{message:'Serviço externo bloqueado no teste'}})}}
}`;
const server=createServer(async(req,res)=>{try{let p=new URL(req.url,'http://localhost').pathname;if(p==='/training/')p='/training/index.html';if(p==='/config.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end("export const URL='https://synthetic.invalid',KEY='synthetic';")}const f=resolve(base,'.'+p);if(!f.startsWith(base+sep))return res.writeHead(403).end();const data=await readFile(f);const types={js:'text/javascript',css:'text/css',html:'text/html; charset=utf-8',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg'};res.writeHead(200,{'Content-Type':types[p.split('.').at(-1)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404).end()}});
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
    await page.locator('[data-tour-target="Treino"]').click();await page.locator('.gc-coach-hub').getByRole('button',{name:'Montar treino',exact:true}).click();
    const select=page.getByLabel('Aluno',{exact:true}).first();await select.selectOption('test-student');await page.waitForFunction(()=>{const el=[...document.querySelectorAll('#main label')].find(l=>l.textContent==='Aluno');return el?.control?.disabled&&el.control.value==='test-student'});await page.locator('.gc51-engine').waitFor();
    const intake=page.getByRole('button',{name:'Utilizar dados da anamnese',exact:true});await intake.waitFor({state:'visible'});await intake.click();await page.getByText(/Preenchido: 3 dias\/semana · 45 min\/sessão/).waitFor();await page.getByRole('button',{name:'Prescrição individual / manual',exact:true}).click();assert.ok(await page.locator('.gc51-manual').evaluate(e=>e.open));
    const panel=page.locator('.gc168-presets').first();await panel.locator('summary').first().click();await panel.getByLabel('Protocolo pronto').selectOption('tabata-marcha');await panel.getByText('Aquecimento · 5 min',{exact:true}).waitFor();await panel.getByRole('button',{name:'Adicionar à ficha',exact:true}).click();await page.getByText(/8 intervalos · 20 s \/ 10 s/).first().waitFor();
    const renew=page.locator('.gc168-renewal');await renew.locator('summary').first().click();await renew.getByText(/Treino anterior: 6 séries válidas/).waitFor();await renew.getByLabel('Alteração semanal').selectOption('1');await renew.getByText(/6 → 6 séries\/semana/).waitFor(); // repeated three days: +1 cannot fit; the actual weekly result is not invented
    assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
   }else{
    await page.getByText('Minha semana',{exact:true}).waitFor();assert.equal(await page.locator('.gc169-days>div').count(),7);
    await page.locator('[data-tour-target="Play"]').click();await page.locator('#gc-play').waitFor();const intro=page.getByRole('button',{name:'Pular abertura',exact:true});if(await intro.isVisible())await intro.click();
    await page.getByText('Treinos guiados',{exact:true}).waitFor();await page.locator('.gc165-lesson').first().click();const dialog=page.locator('.gc165-dialog');await dialog.waitFor({state:'visible'});assert.match(await dialog.getByRole('link',{name:'Se não reproduzir, abrir no YouTube'}).getAttribute('href'),/^https:\/\/www\.youtube\.com\/watch\?v=/);await dialog.getByRole('button',{name:'Tentar carregar vídeo novamente',exact:true}).waitFor();await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
    await page.locator('#nav button[data-tab="Central"]').click();await page.locator('[data-tour-target="Desafio"]').click();await page.getByRole('heading',{name:'Gym Rat Challenge',exact:true}).waitFor();await page.getByRole('button',{name:'Abrir desafio',exact:true}).waitFor();await page.locator('#nav button[data-tab="Central"]').click();await page.getByText('Minha semana',{exact:true}).waitFor();console.log('PASS Play and challenge links '+viewport.width+'px');
    await page.getByRole('button',{name:'Abrir minha ficha',exact:true}).click();await page.getByRole('heading',{name:'Ficha sintética',exact:true}).waitFor();assert.equal(await page.locator('.gc168-presets').count(),0);assert.equal(await page.locator('.gc168-renewal').count(),0);assert.deepEqual(await page.evaluate(()=>window.launchWrites),[]);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+role+' '+viewport.width);assert.deepEqual(errors,[]);assert.deepEqual(dialogs,[]);console.log('PASS authenticated synthetic '+role+' '+viewport.width+'px');await page.close();
  }
 }
 // Actual offline HTML: synthetic password-protected pack + protocol instructions.
 const page=await browser.newPage({viewport:{width:393,height:852},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/offline-workout.html');await page.evaluate(async ({plan,origin})=>{const {seal,PACK_KEY}=await import(origin+'/training/offline-pack-v14.js?v=16900');localStorage.setItem(PACK_KEY,await seal({author:'test-student',createdAt:new Date().toISOString(),plans:[plan],media:{}},'synthetic-pass'))},{plan,origin});await page.reload();
 await page.getByPlaceholder('Senha offline').fill('synthetic-pass');await page.getByRole('button',{name:'Abrir minha ficha',exact:true}).click();await page.getByRole('button',{name:'Treino A',exact:true}).click();await page.getByRole('button',{name:'Próximo ›',exact:true}).click();await page.getByText('Aquecimento · 5 min',{exact:true}).waitFor();await page.getByRole('button',{name:'Iniciar / continuar',exact:true}).click();await page.getByRole('button',{name:'Pausar cardio',exact:true}).click();assert.deepEqual(errors,[]);console.log('PASS encrypted offline cardio screen');await page.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}

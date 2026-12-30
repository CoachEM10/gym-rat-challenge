import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {readSessionUser,SessionUnavailableError,singleFlight,isTemporaryWorkoutError}=await import('data:text/javascript;base64,'+Buffer.from(read('stability-v154.js')).toString('base64'));

test('distinguishes an authenticated user and a genuinely missing session',async()=>{
 const user={id:'synthetic-aluno'};
 assert.equal(await readSessionUser({getSession:async()=>({data:{session:{user}},error:null})}),user);
 assert.equal(await readSessionUser({getSession:async()=>({data:{session:null},error:null})}),null);
 for(const error of [{name:'AuthSessionMissingError'},{code:'session_not_found'},{code:'refresh_token_not_found'}]){
  assert.equal(await readSessionUser({getSession:async()=>({data:{session:null},error})}),null);
 }
});
test('network or unexpected auth failures are not reported as signed out',async()=>{
 const auth={getSession:async()=>({data:{session:null},error:{name:'AuthRetryableFetchError',message:'secret debug text'}})};
 await assert.rejects(()=>readSessionUser(auth),error=>error instanceof SessionUnavailableError&&!error.message.includes('secret debug text'));
 await assert.rejects(()=>readSessionUser({getSession:async()=>{throw Error('Failed to fetch')}}),SessionUnavailableError);
 await assert.rejects(()=>readSessionUser({getSession:async()=>({data:null})}),SessionUnavailableError);
 await assert.rejects(()=>readSessionUser({getSession:async()=>({data:{session:{}}})}),SessionUnavailableError);
});
test('concurrent startup or replay joins one operation and can run again after completion',async()=>{
 let calls=0,resolve;
 const gate=singleFlight(()=>{calls++;return new Promise(r=>{resolve=r})});
 const a=gate(),b=gate();assert.equal(a,b);
 await Promise.resolve();assert.equal(calls,1);resolve('ok');
 assert.equal(await a,'ok');assert.equal(await b,'ok');
 const c=gate();await Promise.resolve();assert.equal(calls,2);resolve('again');assert.equal(await c,'again');
});
test('retry is enabled after a rejected operation',async()=>{
 let calls=0;
 const gate=singleFlight(async()=>{if(++calls===1)throw Error('temporary');return 42});
 await assert.rejects(gate(),/temporary/);assert.equal(await gate(),42);
});
test('outbox is offered for predictable transient failures even when the device reports online',()=>{
 for(const error of [{name:'AuthRetryableFetchError'},{status:503},{statusCode:504},{status:408},{status:429},{code:'PGRST001'},{message:'TypeError: Failed to fetch'},{message:'Network request failed'},{message:'Connection timed out'}]){
  assert.equal(isTemporaryWorkoutError(error,true),true,JSON.stringify(error));
 }
 assert.equal(isTemporaryWorkoutError(new Error('unknown'),false),true);
 assert.equal(isTemporaryWorkoutError(new Error('unexpected bug'),true),false);
});
test('authorization, validation and conflict failures never enter the offline retry path',()=>{
 for(const error of [{status:401},{status:403},{status:409},{status:422},{code:'42501'},{code:'23505'},{code:'PGRST301'},{code:'refresh_token_not_found'},{message:'new row violates row-level security policy'},{message:'Entre na conta que registrou este treino.'},{message:'ID de sessão em conflito.'}]){
  assert.equal(isTemporaryWorkoutError(error,true),false,JSON.stringify(error));
  assert.equal(isTemporaryWorkoutError(error,false),false,JSON.stringify(error));
 }
});
test('root and training page share guarded session lookup, retry controls and one replay gate',()=>{
 const app=read('app.js'),training=read('training/index.html'),root=read('index.html');
 assert.match(app,/readSessionUser\(db\.auth\)/);
 assert.match(app,/start=singleFlight\(async/);
 assert.match(app,/btn\(panel,'Tentar novamente',start\)/);
 assert.match(app,/e\.autocomplete='username';p\.autocomplete='current-password'/);
 assert.match(app,/event\.key==='Enter'&&!event\.isComposing&&!enter\.disabled/);
 assert.match(training,/readSessionUser\(db\.auth\)/);
 assert.match(training,/isTemporaryWorkoutError\(e,navigator\.onLine\)&&confirm/);
 assert.match(training,/const replayWorkouts=singleFlight/);
 assert.equal((training.match(/flushWorkouts\(db,/g)||[]).length,1);
 assert.match(training,/btn\(retryPanel,'Tentar novamente',\(\)=>location\.reload\(\)\)/);
 assert.match(root,/app\.js\?v=club-18200/);
 for(const [file,source] of [['app.js',app],['stability-v154.js',read('stability-v154.js')],['training/index.html',training.match(/<script type="module">([\s\S]*?)<\/script>/)[1]]]){
  const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});assert.equal(result.status,0,file+' '+result.stderr);
 }
});

import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {validateProfessionalRequest}=await import('data:text/javascript;base64,'+Buffer.from(read('training/professionals-v1413.js')).toString('base64'));
test('normalize registration without accepting professional approval attributes',()=>{
 const row=validateProfessionalRequest({name:'  Nutricionista   Exemplo ',email:' USER@EXAMPLE.INVALID ',region:'4',number:'12345/p',status:'verified',professional_id:'fake'});
 assert.deepEqual(row,{name:'Nutricionista Exemplo',email:'user@example.invalid',crn_region:4,crn_number:'12345/P'});
 for(const changes of [{name:''},{email:'bad-email'},{region:0},{region:4.2},{number:'abc'},{number:'1'}])assert.throws(()=>validateProfessionalRequest({...{name:'Nutricionista Exemplo',email:'user@example.invalid',region:4,number:'12345'},...changes}));
});
test('request SQL isolates rows and does not grant client approval',()=>{
 const sql=read('sql/v1413-professional-requests.sql');
 assert.match(sql,/enable row level security/i);assert.match(sql,/grant insert \(name,email,crn_region,crn_number\)/i);assert.match(sql,/grant update \(status\)/i);assert.match(sql,/requested_by = \(select auth.uid\(\)\)/i);assert.match(sql,/status = 'cancelled'/i);assert.doesNotMatch(sql,/insert into public\.gc_nutrition_professionals/i);assert.doesNotMatch(sql,/grant .* on (?:table )?public\.gc_nutrition_professionals/i);
 const index=read('training/index.html');assert.match(index,/Profissionais.*Cadastrar nutricionistas/);assert.match(index,/if\(tab==='Profissionais'&&coach\)/);
});

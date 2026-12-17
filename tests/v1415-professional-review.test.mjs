import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('manual approval uses authenticated identity, explicit reviewer grant and accepted account; no trainer promotion',()=>{
 const sql=read('sql/v1415-professional-review.sql');
 assert.match(sql,/auth\.uid\(\) is null or p_reviewer is distinct from auth\.uid\(\)/);
 assert.match(sql,/r.accepted_by=p_reviewer/);
 assert.match(sql,/requested_by=p_reviewer for update/);
 assert.match(sql,/u.email_confirmed_at is null/);
 assert.match(sql,/values\(r.accepted_by,r.name,false\)/);
 assert.match(sql,/professional_id=r.accepted_by/);
 assert.match(sql,/reviewed_by=p_reviewer/);
 assert.match(sql,/revoke all on function gc_private\.gc_approve_nutrition_professional/);
 assert.doesNotMatch(sql,/set coach\s*=\s*true/);
 assert.doesNotMatch(sql,/grant update .* to authenticated/i);
 const ui=read('training/professionals-v1413.js');
 assert.match(ui,/Validar CRN e habilitar conta/);assert.match(ui,/p_attested:true/);
 assert.match(ui,/confirm\('Confirma que consultou o CFN\/CRN oficial/);
});

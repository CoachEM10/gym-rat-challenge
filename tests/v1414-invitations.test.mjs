import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {professionalInviteLink}=await import('data:text/javascript;base64,'+Buffer.from(read('training/professionals-v1413.js')).toString('base64'));
test('invitation links contain opaque UUID in fragment and reject arbitrary values',()=>{
 globalThis.location={origin:'https://gym.example.invalid'};
 assert.equal(professionalInviteLink('11111111-1111-4111-8111-111111111111'),'https://gym.example.invalid/professional-invite.html#invite=11111111-1111-4111-8111-111111111111');
 for(const invalid of [null,'', 'https://example.invalid','../admin','name@example.invalid'])assert.equal(professionalInviteLink(invalid),null);
});
test('invitation acceptance requires confirmed matching account and does not grant roles',()=>{
 const api=read('supabase/functions/gc-professional-invite/index.ts');
 assert.match(api,/user\.email_confirmed_at/);
 assert.match(api,/normalized\(user.email\)!==r.email/);
 assert.match(api,/update\(\{accepted_by:user.id,accepted_at:now\}\)/);
 assert.match(api,/is\('accepted_at',null\)\.gt\('invite_expires_at',now\)/);
 assert.match(api,/caller.from\(table\)/);
 assert.match(api,/RESEND_API_KEY/);
 assert.doesNotMatch(api,/update\(\{(?:coach|status:'verified'|professional_id):/);
 const migration=read('sql/v1414-professional-invitations.sql');
 assert.match(migration,/unique index .*invite_token/);
 assert.doesNotMatch(migration,/grant update/i);
 const landing=read('professional-invite.js');
 assert.match(landing,/signUp\(/);assert.match(landing,/signInWithPassword\(/);assert.doesNotMatch(landing,/\.from\(/);
});

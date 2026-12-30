import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('student picker retains IDs internally and offers one search with direct results',()=>{const s=read('training/index.html');assert.match(s,/a.hidden=true;studentStep.append\(a\)/);assert.match(s,/field\(studentStep,'Pesquisar aluna','search'\)/);assert.match(s,/normalizeStudentName\(p.name\).includes\(q\)/);assert.match(s,/btn\(studentResults,p.name,\(\)=>chooseStudent\(p.id\)\)/);assert.match(s,/show\('Prescrição',routeFilter,id\)/)});
test('central does not expose the redundant create-workout shortcut; training hub still has it',()=>{assert.doesNotMatch(read('training/coach-workspace-v174.js'),/btn\(quick,'Montar treino'/);assert.match(read('training/index.html'),/'Treino':\[\['Montar treino','Crie uma nova ficha','Prescrição'\]/)});

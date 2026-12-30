import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeStudentName,generalNotesOf} from '../training/builder-v176.js';
import {readFileSync} from 'node:fs';
test('student search is insensitive to accents and case',()=>assert.equal(normalizeStudentName('  Patrícia LÓPES '),'patricia lopes'));
test('general notes stay optional and are recovered from published plan items',()=>{assert.equal(generalNotesOf([]),'');assert.equal(generalNotesOf([{name:'A'},{generalNotes:'Orientação da ficha'}]),'Orientação da ficha')});
test('both modes share cardio and notes with existing publish and local persistence',()=>{const src=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');for(const token of ['Montagem inteligente','Prescrição individual','Pesquisar aluna','Prescrição de cárdio','Observações gerais','days:draft,generalNotes,builderMode','generalNotes:generalNotes.trim()','generalNotesOf(p.days)'])assert.ok(src.includes(token),token)});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weeklyCardioMinutes,draftSummary} from '../training/em-workstation-v50.js';
import {presetCardio} from '../training/cardio-protocols-v168.js';
test('shared review calculates actual cardio minutes using the weekly schedule',()=>{const cardio=presetCardio('tabata-marcha',{day:'A'});assert.equal(weeklyCardioMinutes([cardio],['A','Descanso','A','Descanso','A','Descanso','Descanso']),42);assert.equal(weeklyCardioMinutes([cardio],Array(7).fill('Descanso')),0);assert.equal(draftSummary([cardio],['A'],()=>0).sessions,1)});
test('intelligent generation opens the shared editable review and supports undo',()=>{const s=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');assert.match(s,/emUndo.push\(snapshot\(\)\);draft=\[\.\.\.items,\.\.\.cardios\]/);assert.match(s,/enginePanel.open=false;draw\(\);selectWorkout\(letters\(\)\[0\]\);station.resetFilter\(\);station.root.scrollIntoView/);assert.match(s,/workoutSection.append\(planHeading,station.root,tabHost,manual,quick,list\)/);assert.match(s,/station.renewal.append\(renewalPanel\)/);assert.match(s,/station\?\.analysisHost\|\|list/)});
test('Smart Prescription no longer appears as a separate work station',()=>{const s=readFileSync(new URL('../training/em-workstation-v50.js',import.meta.url),'utf8');assert.doesNotMatch(s,/EM Smart Prescription · estação de trabalho/);assert.match(s,/Resumo da ficha/);assert.match(s,/Renovar ficha anterior/);assert.match(s,/Planejamento e progressão/)});

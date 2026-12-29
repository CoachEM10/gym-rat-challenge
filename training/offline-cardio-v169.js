import {cardioStages,guideLines} from './cardio-protocols-v168.js?v=16800';
// Pure clock, shared by offline UI. It intentionally advances at most one
// stage on a delayed tick: time away from the app never fabricates intervals.
export function createCardioClock(z,now=()=>Date.now()){
 const stages=cardioStages(z).filter(s=>Number.isFinite(s[1])&&s[1]>0);
 if(!stages.length)throw Error('Protocolo sem duração válida.');
 let index=0,left=stages[0][1]*1000,elapsed=0,completed=0,running=false,last=0;
 const state=()=>({index,label:stages[index]?.[0]||'Cardio concluído',left:Math.ceil(left/1000),elapsed:Math.floor(elapsed/1000),completed,running,done:index>=stages.length});
 function tick(){if(!running)return state();const t=now(),delta=Math.max(0,Math.min(t-last,left));last=t;elapsed+=delta;left-=delta;if(left<=0){if(stages[index][0].startsWith('Esforço'))completed++;index++;left=(stages[index]?.[1]||0)*1000;if(index>=stages.length)running=false}return state()}
 return {state,tick,start(){if(!running&&index<stages.length){running=true;last=now()}return state()},pause(){tick();running=false;return state()},reset(){index=0;left=stages[0][1]*1000;elapsed=0;completed=0;running=false;return state()}};
}
export function offlineCardioRecord(x,state){
 if(!state||(!state.completed&&!state.elapsed))return null;
 return {kind:'cardio',name:x.name,exercise_id:null,kg:0,reps:0,seconds:state.elapsed,intervals:state.completed,protocol:x.cardio.model};
}
export function renderOfflineCardio(parent,x,{el,btn}){
 const z=x.cardio||{},clock=createCardioClock(z),title=el('strong','',parent),time=el('p','',parent);title.setAttribute('role','status');time.className='gc169-offline-clock';
 for(const [heading,body] of guideLines(z)){el('strong',heading,parent);el('p',body,parent)}
 if(!z.guide){el('p',z.seq.length+' intervalos · '+z.seq.join('/')+' s de esforço · '+z.rest+' s de recuperação · '+z.warm+' min de aquecimento · '+z.cool+' min de volta à calma',parent);if(z.note)el('p',z.note,parent)}
 let timer=null;function stop(){if(timer!==null){clearInterval(timer);timer=null}}
 function paint(){const s=clock.state();title.textContent=s.label;time.textContent=String(Math.floor(s.left/60)).padStart(2,'0')+':'+String(s.left%60).padStart(2,'0')+' · '+s.completed+'/'+z.seq.length+' intervalos';if(s.done)stop()}
 btn(parent,'Iniciar / continuar',()=>{if(clock.state().done)return;clock.start();if(timer===null)timer=setInterval(()=>{if(!parent.isConnected){clock.pause();stop();return}clock.tick();paint()},200);paint()});
 btn(parent,'Pausar cardio',()=>{clock.pause();stop();paint()});btn(parent,'Reiniciar cardio',()=>{if(!confirm('Reiniciar? O registro deste cardio será zerado.'))return;stop();clock.reset();paint()});
 paint();
 return {pause(){clock.pause();stop();paint()},record(){return offlineCardioRecord(x,clock.state())},done:()=>clock.state().done};
}

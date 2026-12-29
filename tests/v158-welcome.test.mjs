import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const m=await import('data:text/javascript;base64,'+Buffer.from(read('training/welcome-v158.js')).toString('base64'));
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}};
test('first-access marker is scoped to the authenticated account and role',async()=>{
 const s=storage(),student={id:'a'},other={id:'b'};
 assert.equal(m.hasSeenWelcome(student,false,s),false);
 assert.equal(m.hasSeenWelcome(null,false,s),true);
 let request;const auth={updateUser:async body=>{request=body;return {data:{}}}};
 assert.equal(await m.rememberWelcome(student,false,{storage:s,auth}),true);
 assert.equal(m.hasSeenWelcome(student,false,s),true);
 assert.equal(m.hasSeenWelcome(other,false,s),false);
 assert.equal(m.hasSeenWelcome(student,true,s),false);
 assert.deepEqual(request.data[m.WELCOME_META],{student:true,coach:false});
 assert.equal(m.hasSeenWelcome({id:'a',user_metadata:request.data},false,storage()),true);
});
test('offline fallback preserves completion without throwing or requiring login again',async()=>{
 const s=storage(),user={id:'a'};
 assert.equal(await m.rememberWelcome(user,false,{storage:s,auth:{updateUser:async()=>{throw Error('offline')}}}),false);
 assert.equal(m.hasSeenWelcome(user,false,s),true);
 assert.equal(await m.rememberWelcome(null,false,{storage:s}),false);
});
test('real narration must be configured before automatic first-access guide opens',()=>{
 const length=m.WELCOME_STEPS.student.length;
 assert.equal(length,5);assert.equal(m.validWelcomeMedia(m.WELCOME_MEDIA.student,m.WELCOME_STEPS.student),false);
 const media={src:'/training/welcome-student-v158.mp3?v=15800',cues:[0,6,15,24,33]};
 assert.equal(m.validWelcomeMedia(media,m.WELCOME_STEPS.student),true);
 assert.equal(m.validWelcomeMedia({...media,cues:[0,6,4,24,33]},m.WELCOME_STEPS.student),false);
 assert.equal(m.validWelcomeMedia({...media,src:'https://unknown.example/audio.mp3'},m.WELCOME_STEPS.student),false);
 assert.equal(m.welcomeChapterAt(media.cues,0),0);assert.equal(m.welcomeChapterAt(media.cues,24),3);assert.equal(m.welcomeChapterAt(media.cues,99),4);
});
test('app entrance must be gone before onboarding can start',()=>{
 let splash=true,mutation,started=0,disconnected=0,timer;const doc={getElementById:()=>splash?{}:null,body:{}};
 const parent={document:doc};const win={parent,document:{},MutationObserver:class{constructor(f){mutation=f}observe(){}disconnect(){disconnected++}},setTimeout:f=>{timer=f;return 1},clearTimeout:()=>{}};
 m.afterAppEntrance(()=>started++,win);assert.equal(started,0);
 splash=false;mutation();assert.equal(started,1);assert.equal(disconnected,1);
 timer();assert.equal(started,1);
});
test('student welcome describes actual student features, not unassigned plans',()=>{
 const words=m.WELCOME_STEPS.student.map(s=>s.text).join(' ');
 for(const text of ['Gym Club','cargas','check-ins','Gym Club Play','ranking','Disciplina constrói lendas'])assert.ok(words.includes(text));
 assert.ok(words.includes('quando disponibilizado pelo profissional'));
 assert.ok(words.includes('quando estiver participando'));
 assert.ok(m.WELCOME_STEPS.coach.some(s=>s.text.includes('periodização')));
});
test('integration keeps app entrance, has replay, photo and protected first access',()=>{
 const s=read('training/welcome-v158.js'),html=read('training/index.html'),css=read('training/welcome-v158.css'),root=read('index.html');
 assert.match(html,/spotlight-v158\.js\?v=16700/);assert.match(html,/welcome-v158\.css\?v=15800/);
 assert.match(html,/await show\(new URLSearchParams\(location.search\).*?;installStudentTour\(\{user,coach,auth:db.auth,menu,nav,main,show\}\)/);
 assert.match(s,/if\(!preview&&!user\?\.id\)return null/);assert.match(s,/Conhecer o Gym Club/);assert.match(s,/Pular apresentação/);
 assert.match(s,/if\(validWelcomeMedia\(media,WELCOME_STEPS\[role\]\)/);
 assert.match(s,/win\.addEventListener\('pagehide',onPageHide/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/max-height:calc\(100dvh - 20px\)/);
 assert.match(root,/ENTRY_SOUND_URL='\/training\/play-intro-v1571\.mp3/);
 const image=readFileSync(new URL('../training/welcome-coach-v158.png',import.meta.url));assert.equal(image.subarray(1,4).toString(),'PNG');assert.ok(image.length>10000);
});
function fakePage(){
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.open=false;this.hidden=false;this.className='';this.classList={toggle(){}}}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  setAttribute(k,v){this.attrs[k]=String(v)}
  addEventListener(t,f){this.listeners[t]=f}
  removeEventListener(t){delete this.listeners[t]}
  click(){this.listeners.click?.({preventDefault(){}})}
  showModal(){this.open=true}
  close(){this.open=false;this.listeners.close?.()}
  focus(){}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
 }
 const body=new Node('body'),find=(node,check)=>check(node)?node:node.children.map(n=>find(n,check)).find(Boolean);
 const doc={body,hidden:false,createElement:t=>new Node(t),getElementById:id=>find(body,n=>n.id===id),addEventListener(){},removeEventListener(){}};
 const win={addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})};
 const byClass=(root,name)=>find(root,n=>n.className===name);
 return {doc,win,body,byClass};
}
test('portrait, accessible modal and chapter controls work in a text-only preview',()=>{
 const {doc,win,body,byClass}=fakePage();
 const d=m.openWelcome({preview:true,doc,win});assert.ok(d.open);
 assert.equal(d.attrs['aria-labelledby'],'gc-welcome-title');
 assert.equal(doc.getElementById('gc-welcome-title').textContent,'Boas-vindas ao Gym Club');
 assert.equal(byClass(d,'gc-welcome-portrait').children[0].src,m.WELCOME_AVATAR);
 assert.equal(byClass(d,'gc-welcome-audio').hidden,true);
 const next=byClass(d,'gc-welcome-next'),previous=byClass(d,'gc-welcome-back');
 assert.equal(previous.disabled,true);next.click();assert.equal(doc.getElementById('gc-welcome-title').textContent,'Seu treino, do seu jeito');
 previous.click();assert.equal(doc.getElementById('gc-welcome-title').textContent,'Boas-vindas ao Gym Club');
 for(let i=0;i<4;i++)next.click();
 assert.equal(next.textContent,'Começar a usar');next.click();assert.equal(body.children.length,0);
});
test('manual replay of the incomplete draft does not write first-access metadata',async()=>{
 const {doc,win,byClass}=fakePage();let writes=0;
 const d=m.openWelcome({user:{id:'a'},manual:true,doc,win,auth:{updateUser:async()=>{writes++;return {}}}});
 assert.ok(d.open);
 byClass(d,'gc-welcome-skip').click();
 await Promise.resolve();assert.equal(writes,0);
});

import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {URL,KEY} from './config.js';
const db=createClient(URL,KEY), root=document.querySelector('#app');
const kinds=['Musculação','Cardio','Alimentação','Hidratação','Recuperação','Check-in','Missão especial'];
let user,profile; const el=(tag,txt,parent=root)=>{let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;parent.append(x);return x};
const field=(p,type='text',placeholder='')=>{let x=el('input',undefined,p);x.type=type;x.placeholder=placeholder;return x};
const run=async q=>{let {data,error}=await q;if(error)throw Error(error.message);return data};
const btn=(p,t,fn)=>{let b=el('button',t,p);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}};return b};
const select=(p,values)=>{let s=el('select',undefined,p);for(let [v,t] of values){let o=el('option',t,s);o.value=v}return s};
const section=t=>{let s=el('section');el('h2',t,s);return s};
async function start(){root.replaceChildren();user=(await db.auth.getSession()).data.session?.user;if(!user){let s=section('Acesso individual'),e=field(s,'email','E-mail'),p=field(s,'password','Senha');btn(s,'Entrar',async()=>{await run(db.auth.signInWithPassword({email:e.value,password:p.value}));await start()});btn(s,'Primeiro acesso / recuperar senha',async()=>{await run(db.auth.resetPasswordForEmail(e.value,{redirectTo:location.origin+location.pathname}));alert('Confira seu e-mail')});return}profile=await run(db.from('profiles').select('*').eq('id',user.id).maybeSingle());if(!profile){el('p','Aguardando cadastro pelo treinador.');btn(root,'Sair',async()=>{await db.auth.signOut();start()});return}await home()}
async function home(){root.replaceChildren();el('h2',profile.name);btn(root,'Sair',async()=>{await db.auth.signOut();start()});btn(root,'Atualizar',home);let season=await run(db.from('season').select('*').single());let s=section('Temporada');el('p',season.starts?'Início: '+season.starts:'Data a definir',s);el('p',season.announcement,s);el('p',season.prizes,s);if(profile.coach){let date=field(s,'date');date.value=season.starts||'';let msg=el('textarea',undefined,s);msg.value=season.announcement;let prize=field(s);prize.value=season.prizes;btn(s,'Salvar temporada',async()=>{await run(db.from('season').update({starts:date.value||null,announcement:msg.value,prizes:prize.value}).eq('id',1));home()});await admin()}else await athlete();await ranking();await premium(season);await feed()}
async function athlete(){let s=section('Check-in de hoje'),k=select(s,kinds.map(x=>[x,x])),photo=field(s,'file');photo.accept='image/jpeg,image/png,image/webp';el('small','Foto obrigatória para musculação e cardio. Prazo: 23h59 de Brasília.',s);btn(s,'Enviar',async()=>{let path=null;if(photo.files[0]){let f=photo.files[0];path=user.id+'/'+crypto.randomUUID();await run(db.storage.from('proofs').upload(path,f,{contentType:f.type}))}await run(db.rpc('submit_checkin',{k:k.value,p:path}));await home()});let goals=await run(db.from('goals').select('*'));for(let g of goals)el('p',`Fase ${g.phase} · ${g.kind}: ${g.target} registros`,s);let h=section('Histórico');for(let c of await run(db.from('checkins').select('*').order('day',{ascending:false})))el('p',`${c.day} · ${c.kind} · ${ {pending:'Pendente',approved:'Aprovado',returned:'Devolvido'}[c.status]}`,h)}
async function admin(){let s=section('Prescrição individual'),people=await run(db.from('profiles').select('*').eq('coach',false)),a=select(s,people.map(p=>[p.id,p.name])),f=select(s,[1,2,3,4].map(x=>[x,'Fase '+x])),k=select(s,kinds.map(x=>[x,x])),t=field(s,'number','Meta de registros');btn(s,'Salvar meta',async()=>{await run(db.from('goals').upsert({athlete:a.value,phase:+f.value,kind:k.value,target:+t.value}));alert('Meta salva')});let q=section('Validação');for(let c of await run(db.from('checkins').select('*').eq('status','pending'))){let p=el('section',undefined,q);el('p',`${people.find(x=>x.id===c.athlete)?.name} · ${c.day} · ${c.kind}`,p);if(c.photo)btn(p,'Ver foto privada',async()=>{let d=await run(db.storage.from('proofs').createSignedUrl(c.photo,60));let im=el('img',undefined,p);im.src=d.signedUrl});for(let [status,label] of [['approved','Aprovar'],['returned','Devolver']])btn(p,label,async()=>{await run(db.from('checkins').update({status}).eq('id',c.id));home()})}}
async function ranking(){let s=section('Leaderboard'),rows=await run(db.rpc('ranking'));let last=null,pos=0;rows.forEach((r,i)=>{if(r.xp!==last)pos=i+1;last=r.xp;let x=Number(r.xp);el('p',`${pos}º · ${r.name} · ${x.toFixed(1)} XP · ${x>=3600?'LEGEND':x>=3000?'ELITE':x>=2000?'WARRIOR':x>=1000?'IRON':'ROOKIE'}`,s);let bar=el('progress',undefined,s);bar.max=4000;bar.value=x});}
async function feed(){let s=section('Comunidade'),body=el('textarea',undefined,s);body.placeholder='Compartilhe sua evolução';btn(s,'Publicar',async()=>{await run(db.from('posts').insert({athlete:user.id,body:body.value}));home()});let names=await run(db.from('profiles').select('id,name'));let name=id=>names.find(n=>n.id===id)?.name||'Atleta';for(let p of await run(db.from('posts').select('*,likes(*),comments(*)').order('created',{ascending:false}))){let b=el('section',undefined,s);el('strong',name(p.athlete),b);el('p',p.body,b);let liked=p.likes.some(l=>l.athlete===user.id);btn(b,`${liked?'Descurtir':'Curtir'} (${p.likes.length})`,async()=>{await run(liked?db.from('likes').delete().eq('post',p.id).eq('athlete',user.id):db.from('likes').insert({post:p.id,athlete:user.id}));home()});for(let c of p.comments){el('p',name(c.athlete)+': '+c.body,b);if(profile.coach||c.athlete===user.id)btn(b,'Excluir comentário',async()=>{await run(db.from('comments').delete().eq('id',c.id));home()})}let c=field(b,'text','Comentar');btn(b,'Enviar comentário',async()=>{await run(db.from('comments').insert({post:p.id,athlete:user.id,body:c.value}));home()});if(profile.coach||p.athlete===user.id)btn(b,'Excluir publicação',async()=>{await run(db.from('posts').delete().eq('id',p.id));home()})}}
db.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY')setTimeout(()=>{root.replaceChildren();let s=section('Definir senha'),p=field(s,'password','Nova senha');btn(s,'Salvar',async()=>{await run(db.auth.updateUser({password:p.value}));start()})},0)});start().catch(e=>el('p','Configuração necessária: '+e.message));

async function premium(season){
 const rows=await run(db.rpc('ranking')), me=rows.find(r=>r.id===user.id), xp=Number(me?.xp||0);
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const day=season.starts?Math.round((Date.parse(today)-Date.parse(season.starts))/86400000)+1:null;
 const n=section('Central de notificações');
 el('p',day===null?'Aguardando início':day<1?`Faltam ${1-day} dias`:day>30?'Temporada encerrada':`Dia ${day} de 30 · Fase ${Math.min(4,Math.ceil(day/7))}`,n);
 if(season.announcement)el('p','📣 '+season.announcement,n);
 if(!profile.coach){
 const records=await run(db.from('checkins').select('*').eq('athlete',user.id).order('day',{ascending:false}));
 if(day>=1&&day<=30)el('p','🔔 Registre apenas as atividades prescritas para hoje até 23h59.',n);
 for(const c of records.slice(0,10))el('p',`${c.status==='approved'?'✓ Aprovado':c.status==='returned'?'↩ Devolvido':'⏳ Pendente'} · ${c.kind} · ${c.day}`,n);
 const a=section('Perfil e conquistas');const key='avatar:'+user.id;const av=select(a,['🔥','⚡','🛡️','🏆','🐀'].map(v=>[v,v]));av.value=localStorage.getItem(key)||'🔥';av.onchange=()=>localStorage.setItem(key,av.value);
 el('h2',`${xp.toFixed(1)} XP`,a);const bar=el('progress',undefined,a);bar.max=4000;bar.value=xp;
 for(const [label,ok] of [['FIRST BLOOD',records.some(c=>c.kind==='Musculação'&&c.status==='approved')],['IRON MIND',xp>=1000],['WARRIOR',xp>=2000],['ELITE',xp>=3000],['LEGEND',xp>=3600]])el('p',`${ok?'🏅':'🔒'} ${label}`,a);
 const sound=btn(a,'Testar som de conquista',()=>{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C();[440,660,880].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(ctx.destination);const t=ctx.currentTime+i*.12;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.start(t);o.stop(t+.2)});setTimeout(()=>ctx.close(),800)});
 const cert=section('Certificado de conclusão');el('p',day>30&&xp>=3200?'Elegível para certificado.':'Disponível após encerramento, com pelo menos 3.200 XP.',cert);
 if(day>30&&xp>=3200)btn(cert,'Gerar certificado / salvar PDF',()=>{const c=document.createElement('article');c.className='certificate';for(const [tag,t] of [['h1','GYM RAT CHALLENGE'],['h2','CERTIFICADO • SEASON 01'],['p','Certificamos que'],['h2',profile.name],['p','Concluiu o desafio de 30 dias com disciplina e constância.'],['p',`${xp.toFixed(1)} XP · ${season.starts}`]])el(tag,t,c);document.body.append(c);window.print();c.remove()});
 }
 const pod=section('Pódio • modo Stories');const story=el('div',undefined,pod);story.className='story';el('h2','GYM RAT / LEADERBOARD',story);let pos=0,last=null;rows.slice(0,3).forEach((r,i)=>{if(r.xp!==last)pos=i+1;last=r.xp;el('h2',`${pos}º · ${r.name}`,story);el('p',`${Number(r.xp).toFixed(1)} XP`,story)});el('small','Capture a tela somente com autorização das atletas.',pod);
}
// GYM RAT V5 - Menu de navegação
const gymNavigation = new MutationObserver(() => {
  const sections = Array.from(root.children)
    .filter(s => s.tagName === 'SECTION');

  const items = sections.map(s => ({
    section: s,
    title: s.querySelector('h2')?.textContent
  })).filter(s => s.title);

  if (!items.some(s => s.title === 'Leaderboard')) return;

  const signature = items.map(s => s.title).join('|');
  let menu = document.getElementById('gym-navigation');

  if (menu?.dataset.signature === signature) return;
  if (menu) menu.remove();

  menu = document.createElement('nav');
  menu.id = 'gym-navigation';
  menu.dataset.signature = signature;
  menu.style.cssText = `
    display:flex;
    flex-wrap:wrap;
    gap:5px;
    padding:12px;
    background:#181818;
    border:1px solid #f04a23;
    border-radius:12px;
    margin:12px 0;
  `;

  items.forEach(item => {
    const button = document.createElement('button');
    button.textContent = item.title;
    button.style.flex = '1 1 auto';
    button.onclick = () => {
      item.section.scrollIntoView({
        behavior:'smooth',
        block:'start'
      });
    };
    menu.appendChild(button);

    if (
      item.title === 'Validação' &&
      item.section.children.length === 1
    ) {
      el('p','Nenhum treino pendente de aprovação.',
        item.section);
    }
  });

  root.insertBefore(menu, sections[0]);
});

gymNavigation.observe(root, {
  childList:true,
  subtree:true
});
// GYM RAT V5 - Check-in inteligente
const originalAthlete = athlete;

athlete = async function () {
  await originalAthlete();

  const sections = Array.from(root.children);
  const panel = sections.find(s =>
    s.querySelector('h2')?.textContent ===
    'Check-in de hoje'
  );

  if (!panel) return;

  const menu = panel.querySelector('select');
  const send = panel.querySelector('button');

  if (!menu || !send) return;

  send.disabled = true;

  try {
    const season = await run(
      db.from('season').select('*').single()
    );

    const today = new Intl.DateTimeFormat(
      'en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }
    ).format(new Date());

    const day = season.starts
      ? Math.round(
          (Date.parse(today) -
          Date.parse(season.starts)) / 86400000
        ) + 1
      : 0;

    const phase = Math.min(4, Math.ceil(day / 7));

    const goals = await run(
      db.from('goals')
        .select('*')
        .eq('athlete', user.id)
        .eq('phase', phase)
    );

    menu.replaceChildren();

    const allowed = day >= 1 && day <= 30
      ? goals.filter(g => g.target > 0)
      : [];

    allowed.forEach(g => {
      const option = document.createElement('option');
      option.value = g.kind;
      option.textContent = g.kind;
      menu.appendChild(option);
    });

    menu.disabled = allowed.length === 0;
    send.disabled = allowed.length === 0;

    const notice = el('p',
      allowed.length
        ? 'Fase ' + phase +
          ' - Atividades prescritas pelo treinador.'
        : 'Nenhuma atividade disponível nesta fase.',
      panel
    );

    notice.style.color = '#f04a23';

  } catch (error) {
    send.disabled = true;
    el('p',
      'Não foi possível consultar suas metas.',
      panel
    );
  }
};
// GYM RAT V5 - Perfil Premium
const originalPremium = premium;

premium = async function(season) {
  await originalPremium(season);

  if (profile.coach) return;

  const panel = Array.from(root.children).find(s =>
    s.querySelector('h2')?.textContent ===
    'Perfil e conquistas'
  );

  if (!panel) return;

  const oldAvatar = panel.querySelector('select');
  if (oldAvatar) oldAvatar.remove();

  const rows = await run(db.rpc('ranking'));
  const me = rows.find(r => r.id === user.id);
  const xp = Number(me?.xp || 0);

  const level =
    xp >= 3600 ? ['LEGEND','#eab308'] :
    xp >= 3000 ? ['ELITE','#a855f7'] :
    xp >= 2000 ? ['WARRIOR','#f04a23'] :
    xp >= 1000 ? ['IRON','#c0c0c0'] :
    ['ROOKIE','#929292'];

  const area = document.createElement('div');
  area.style.cssText =
    'text-align:center;padding:20px 0';

  const avatar = el('div',undefined,area);

  avatar.style.cssText = `
    width:110px;
    height:110px;
    margin:10px auto;
    border:4px solid ${level[1]};
    border-radius:50%;
    overflow:hidden;
    display:grid;
    place-items:center;
    background:#111;
    font-size:45px;
    box-shadow:0 0 15px ${level[1]}66;
  `;

  avatar.textContent = '🐀';

  if (profile.avatar_url) {
    const {data} = await db.storage
      .from('avatars')
      .createSignedUrl(profile.avatar_url,3600);

    if (data?.signedUrl) {
      avatar.textContent = '';
      const img = el('img',undefined,avatar);
      img.src = data.signedUrl;
      img.style.cssText =
        'width:100%;height:100%;object-fit:cover';
    }
  }

  el('h2',profile.name,area);

  const rank = el('strong',level[0],area);
  rank.style.color = level[1];

  const photo = field(area,'file');
  photo.accept = 'image/jpeg,image/png,image/webp';
  photo.style.display = 'none';

  btn(area,'📷 Alterar foto de perfil',()=>{
    photo.click();
  });

  photo.onchange = async () => {
    const file = photo.files[0];
    if (!file) return;

    if (file.size > 5242880) {
      alert('A foto deve ter até 5 MB.');
      return;
    }

    if (!['image/jpeg','image/png','image/webp']
      .includes(file.type)) {
      alert('Formato de imagem inválido.');
      return;
    }

    const path = user.id+'/'+crypto.randomUUID();
    const previous = profile.avatar_url;

    try {
      await run(db.storage.from('avatars')
        .upload(path,file,{contentType:file.type}));

      try {
        await run(db.rpc('set_avatar',{
          p_path:path
        }));
      } catch(error) {
        await db.storage.from('avatars')
          .remove([path]);
        throw error;
      }

      profile.avatar_url = path;

      if (previous) {
        await db.storage.from('avatars')
          .remove([previous]);
      }

      alert('Foto atualizada com sucesso!');
      await home();

    } catch(error) {
      alert(error.message);
    }
  };

  btn(area,'Remover foto',async()=>{
    if (!profile.avatar_url) return;

    if (!confirm('Deseja remover sua foto?')) return;

    const previous = profile.avatar_url;

    await run(db.rpc('set_avatar',{
      p_path:null
    }));

    profile.avatar_url = null;

    await db.storage.from('avatars')
      .remove([previous]);

    await home();
  });

  panel.insertBefore(area,panel.children[1]);
};
// GYM RAT V5 - Editor de foto de perfil

function gymCropPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = window.URL.createObjectURL(file)
    const img = new Image();

    img.onerror = () => {
      window.URL.revokeObjectURL(url)
      reject(new Error('Imagem inválida.'));
    };

    img.onload = () => {
      let zoom = 1, angle = 0, x = 0, y = 0;
      let drag = null;

      const modal = document.createElement('div');

      modal.style.cssText = `
        position:fixed;
        inset:0;
        z-index:99999;
        background:#090909f5;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:15px;
        overflow:auto;
      `;

      const panel = el('div',undefined,modal);

      panel.style.cssText = `
        width:100%;
        max-width:380px;
        max-height:95vh;
        overflow:auto;
        padding:20px;
        background:#181818;
        border:1px solid #f04a23;
        border-radius:18px;
        text-align:center;
        color:white;
        box-sizing:border-box;
      `;

      const title = el('h2',
        'AJUSTAR FOTO DE PERFIL',panel);
      title.style.color = '#f04a23';

      const canvas = el('canvas',undefined,panel);
      canvas.width = 512;
      canvas.height = 512;

      canvas.style.cssText = `
        width:100%;
        max-width:260px;
        aspect-ratio:1;
        border-radius:50%;
        border:3px solid #f04a23;
        touch-action:none;
        cursor:grab;
        background:#111;
      `;

      const ctx = canvas.getContext('2d');

      function draw() {
        ctx.fillStyle = '#111111';
        ctx.fillRect(0,0,512,512);

        const base = Math.max(
          512/img.naturalWidth,
          512/img.naturalHeight
        );

        ctx.save();
        ctx.translate(256+x,256+y);
        ctx.rotate(angle*Math.PI/180);
        ctx.scale(base*zoom,base*zoom);

        ctx.drawImage(
          img,
          -img.naturalWidth/2,
          -img.naturalHeight/2
        );

        ctx.restore();
      }

      el('p','Arraste para centralizar a foto',panel);

      const label = el('p','Zoom: 100%',panel);

      const range = el('input',undefined,panel);
      range.type = 'range';
      range.min = '0.5';
      range.max = '3';
      range.step = '0.01';
      range.value = '1';
      range.style.cssText =
        'width:100%;accent-color:#f04a23';

      range.oninput = () => {
        zoom = Number(range.value);
        label.textContent =
          'Zoom: '+Math.round(zoom*100)+'%';
        draw();
      };

      canvas.onpointerdown = e => {
        drag = {
          x:e.clientX,
          y:e.clientY,
          oldX:x,
          oldY:y
        };

        canvas.setPointerCapture(e.pointerId);
      };

      canvas.onpointermove = e => {
        if (!drag) return;

        const ratio =
          512/canvas.getBoundingClientRect().width;

        x = drag.oldX+(e.clientX-drag.x)*ratio;
        y = drag.oldY+(e.clientY-drag.y)*ratio;

        draw();
      };

      canvas.onpointerup = () => drag = null;
      canvas.onpointercancel = () => drag = null;

      btn(panel,'↶ Girar foto',()=>{
        angle -= 90;
        draw();
      });

      btn(panel,'Restaurar enquadramento',()=>{
        zoom = 1;
        angle = 0;
        x = 0;
        y = 0;
        range.value = '1';
        label.textContent = 'Zoom: 100%';
        draw();
      });

      function close() {
  modal.remove();
  window.URL.revokeObjectURL(url);
      }

      const save = btn(panel,'SALVAR FOTO',async()=>{
        const blob = await new Promise(r =>
          canvas.toBlob(r,'image/jpeg',0.92)
        );

        if (!blob) {
          alert('Não foi possível gerar a foto.');
          return;
        }

        const result = new File(
          [blob],
          'avatar.jpg',
          {type:'image/jpeg'}
        );

        close();
        resolve(result);
      });

      save.style.cssText = `
        background:#f04a23;
        color:white;
        width:100%;
        padding:14px;
        font-weight:bold;
        margin-top:12px;
      `;

      btn(panel,'Cancelar',()=>{
        close();
        resolve(null);
      });

      document.body.appendChild(modal);
      draw();
    };

    img.src = url;
  });
}

const gymPremiumWithPhoto = premium;

premium = async function(season) {
  await gymPremiumWithPhoto(season);

  if (profile.coach) return;

  const panel = Array.from(root.children).find(s =>
    s.querySelector('h2')?.textContent ===
    'Perfil e conquistas'
  );

  if (!panel) return;

  const input = panel.querySelector(
    'input[type="file"]'
  );

  if (!input) return;

  const originalUpload = input.onchange;

  input.onchange = async () => {
    const file = input.files[0];

    if (!file) return;

    try {
      const edited = await gymCropPhoto(file);

      if (!edited) {
        input.value = '';
        return;
      }

      const transfer = new DataTransfer();
      transfer.items.add(edited);
      input.files = transfer.files;

      await originalUpload.call(input);

    } catch(error) {
      alert(error.message);
    }
  };
};
// GYM RAT V5 - Ranking e Podio Premium

function gymRankLevel(xp) {
  return xp >= 3600 ? ['LEGEND','#eab308'] :
    xp >= 3000 ? ['ELITE','#a855f7'] :
    xp >= 2000 ? ['WARRIOR','#f04a23'] :
    xp >= 1000 ? ['IRON','#c0c0c0'] :
    ['ROOKIE','#929292'];
}

async function gymRankingData() {
  const rows = await run(db.rpc('ranking'));

  const people = await run(
    db.from('profiles')
      .select('id,name,avatar_url')
  );

  let last = null;
  let position = 0;

  return Promise.all(rows.map(async (r,i) => {
    const xp = Number(r.xp);

    if (xp !== last) position = i+1;
    last = xp;

    const pos = position;
    const person = people.find(p => p.id === r.id);

    let photo = null;

    if (person?.avatar_url) {
      const {data} = await db.storage
        .from('avatars')
        .createSignedUrl(person.avatar_url,3600);

      photo = data?.signedUrl || null;
    }

    return {
      ...r,
      xp,
      pos,
      photo,
      level:gymRankLevel(xp)
    };
  }));
}

function gymRankAvatar(parent,r,size) {
  const avatar = el('div',undefined,parent);

  avatar.style.cssText = `
    width:${size}px;
    height:${size}px;
    min-width:${size}px;
    border:3px solid ${r.level[1]};
    border-radius:50%;
    overflow:hidden;
    background:#252525;
    display:grid;
    place-items:center;
    font-size:${size/2}px;
    box-shadow:0 0 10px ${r.level[1]}55;
    box-sizing:border-box;
  `;

  avatar.textContent = '🐀';

  if (r.photo) {
    avatar.textContent = '';
    const img = el('img',undefined,avatar);

    img.src = r.photo;
    img.alt = 'Foto de '+r.name;

    img.style.cssText =
      'width:100%;height:100%;object-fit:cover';

    img.onerror = () => {
      avatar.textContent = '🐀';
    };
  }

  return avatar;
}

const gymPreviousRanking = ranking;

ranking = async function() {
  await gymPreviousRanking();

  const panel = Array.from(root.children)
    .find(s =>
      s.querySelector('h2')?.textContent ===
      'Leaderboard'
    );

  if (!panel) return;

  let rows;

  try {
    rows = await gymRankingData();
  } catch(error) {
    console.warn(error);
    return;
  }

  const heading = panel.querySelector('h2');
  panel.replaceChildren(heading);

  el('p','🔥 DISCIPLINA • FOCO • EVOLUÇÃO',panel);

  for (const r of rows) {
    const card = el('div',undefined,panel);

    card.style.cssText = `
      display:flex;
      align-items:center;
      gap:10px;
      padding:12px 8px;
      margin:8px 0;
      background:#191919;
      border:1px solid #333;
      border-radius:12px;
    `;

    const position = el('strong',r.pos+'º',card);
    position.style.color = '#f04a23';

    gymRankAvatar(card,r,52);

    const info = el('div',undefined,card);
    info.style.cssText = 'flex:1;min-width:0';

    el('strong',r.name,info);

    const level = el('div',r.level[0],info);
    level.style.cssText =
      'font-size:11px;color:'+r.level[1];

    const progress = el('progress',undefined,info);
    progress.max = 4000;
    progress.value = r.xp;
    progress.style.width = '100%';

    const score = el('strong',
      r.xp.toFixed(1)+' XP',card);

    score.style.cssText =
      'color:#f04a23;font-size:13px;white-space:nowrap';
  }
};

const gymPreviousPremium = premium;

premium = async function(season) {
  await gymPreviousPremium(season);

  const panel = Array.from(root.children)
    .find(s =>
      s.querySelector('h2')?.textContent ===
      'Pódio • modo Stories'
    );

  if (!panel) return;

  let rows;

  try {
    rows = await gymRankingData();
  } catch(error) {
    console.warn(error);
    return;
  }

  const heading = panel.querySelector('h2');
  panel.replaceChildren(heading);

  const story = el('div',undefined,panel);
  story.className = 'story';

  story.style.cssText = `
    background:linear-gradient(160deg,#080808,#242424);
    border:1px solid #f04a23;
    border-radius:16px;
    padding:20px 8px;
    text-align:center;
    color:white;
  `;

  const title = el('h2','GYM RAT CHALLENGE',story);
  title.style.color = '#f04a23';

  el('p','🏆 TOP 3 • SEASON 01',story);

  const podium = el('div',undefined,story);

  podium.style.cssText = `
    display:flex;
    justify-content:center;
    align-items:flex-end;
    gap:6px;
    margin:25px 0;
  `;

  const top = rows.slice(0,3);
  const order = [1,0,2];

  for (const index of order) {
    const r = top[index];
    if (!r) continue;

    const color = r.pos === 1 ? '#eab308' :
      r.pos === 2 ? '#c0c0c0' : '#cd7f32';

    const medal = r.pos === 1 ? '🥇' :
      r.pos === 2 ? '🥈' : '🥉';

    const item = el('div',undefined,podium);

    item.style.cssText = `
      flex:1;
      min-width:0;
      display:flex;
      flex-direction:column;
      align-items:center;
      gap:7px;
    `;

    el('h2',medal,item);

    gymRankAvatar(item,r,r.pos===1?78:60);

    const name = el('strong',r.name,item);
    name.style.cssText =
      'font-size:12px;overflow-wrap:anywhere';

    const level = el('small',r.level[0],item);
    level.style.color = r.level[1];

    const xp = el('strong',
      r.xp.toFixed(1)+' XP',item);

    xp.style.cssText =
      'color:#f04a23;font-size:12px';

    const base = el('div',r.pos+'º',item);

    base.style.cssText = `
      width:100%;
      height:${r.pos===1?100:r.pos===2?75:55}px;
      background:linear-gradient(0deg,#111,${color});
      border:1px solid ${color};
      border-radius:8px 8px 0 0;
      display:grid;
      place-items:center;
      font-size:26px;
      font-weight:bold;
      color:white;
    `;
  }

  el('p','DISCIPLINA CONSTRÓI LENDAS',story);

  el('small',
    'Compartilhe somente com autorização dos atletas.',
    panel);
};
// GYM RAT V5 - Exportar Podio para Stories

async function gymStoryImage(src) {
  return new Promise(resolve => {
    if (!src) return resolve(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function gymCreateStory() {
  const rows = (await gymRankingData()).slice(0,3);

  if (!rows.length) {
    throw new Error('Nenhum atleta no ranking.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;

  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(
    0,0,1080,1920
  );

  gradient.addColorStop(0,'#080808');
  gradient.addColorStop(0.5,'#242424');
  gradient.addColorStop(1,'#080808');

  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1080,1920);

  ctx.strokeStyle = '#f04a23';
  ctx.lineWidth = 6;
  ctx.strokeRect(45,45,990,1830);

  function text(value,x,y,size,color) {
    ctx.fillStyle = color;
    ctx.font = 'bold '+size+'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(value,x,y,960);
  }

  text('GYM RAT',540,220,110,'#f04a23');
  text('CHALLENGE',540,310,75,'#ffffff');
  text('SEASON 01',540,410,38,'#aaaaaa');
  text('TOP 3 • LEADERBOARD',540,530,48,'#ffffff');

  const positions = [540,200,880];

  for (let i=0;i<rows.length;i++) {
    const r = rows[i];
    const x = positions[i];
    const y = i===0 ? 780 : 960;
    const radius = i===0 ? 145 : 115;

    const color = r.pos===1 ? '#eab308' :
      r.pos===2 ? '#c0c0c0' : '#cd7f32';

    const img = await gymStoryImage(r.photo);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.clip();

    ctx.fillStyle = '#303030';
    ctx.fillRect(
      x-radius,y-radius,radius*2,radius*2
    );

    if (img) {
      const scale = Math.max(
        radius*2/img.width,
        radius*2/img.height
      );

      const w = img.width*scale;
      const h = img.height*scale;

      ctx.drawImage(img,x-w/2,y-h/2,w,h);
    } else {
      text('🐀',x,y+40,100,'#ffffff');
    }

    ctx.restore();

    ctx.beginPath();
    ctx.arc(x,y,radius+7,0,Math.PI*2);
    ctx.strokeStyle = r.level[1];
    ctx.lineWidth = 12;
    ctx.stroke();

    text(r.pos+'º',x,y-radius-40,65,color);

    ctx.font = 'bold 30px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';

    ctx.fillText(
      r.name.toUpperCase(),
      x,y+radius+65,290
    );

    text(r.level[0],x,y+radius+115,
      28,r.level[1]);

    text(r.xp.toFixed(1)+' XP',
      x,y+radius+170,35,'#f04a23');

    const baseY = 1510;
    const height = i===0 ? 180 :
      i===1 ? 130 : 90;

    const base = ctx.createLinearGradient(
      x,baseY-height,x,baseY
    );

    base.addColorStop(0,color);
    base.addColorStop(1,'#161616');

    ctx.fillStyle = base;
    ctx.fillRect(x-145,baseY-height,290,height);

    text(r.pos+'º',x,
      baseY-height/2+20,65,'#ffffff');
  }

  text('DISCIPLINA CONSTRÓI',540,1680,
    48,'#ffffff');

  text('LENDAS',540,1760,75,'#f04a23');

  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve,'image/png')
  );

  if (!blob) {
    throw new Error('Falha ao gerar imagem.');
  }

  return new File(
    [blob],
    'GYM-RAT-PODIO.png',
    {type:'image/png'}
  );
}

function gymDownloadStory(file) {
  const url = window.URL.createObjectURL(file);

  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(()=>{
    window.URL.revokeObjectURL(url);
  },60000);
}

const gymPremiumStory = premium;

premium = async function(season) {
  await gymPremiumStory(season);

  const panel = Array.from(root.children)
    .find(s =>
      s.querySelector('h2')?.textContent ===
      'Pódio • modo Stories'
    );

  if (!panel) return;

  const generate = btn(
    panel,'🏆 Gerar imagem para Stories',
    async()=>{

      if (!confirm(
        'Você possui autorização dos atletas '+
        'para compartilhar suas fotos e resultados?'
      )) return;

      const file = await gymCreateStory();

      const old = panel.querySelector(
        '.gym-story-export'
      );

      if (old) old.remove();

      const area = el('div',undefined,panel);
      area.className = 'gym-story-export';

      el('p','Imagem pronta! 1080 × 1920',area);

      btn(area,'⬇ Baixar imagem',()=>{
        gymDownloadStory(file);
      });

      btn(area,'📲 Compartilhar imagem',async()=>{
        const data = {files:[file]};

        if (navigator.canShare?.(data)) {
          try {
            await navigator.share(data);
          } catch(error) {
            if (error.name !== 'AbortError') {
              alert('Use a opção Baixar imagem.');
            }
          }
        } else {
          gymDownloadStory(file);
        }
      });
    }
  );

  generate.style.cssText = `
    background:#f04a23;
    color:white;
    font-weight:bold;
    width:100%;
    padding:15px;
    margin-top:15px;
    border-radius:10px;
  `;
};

import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {URL,KEY} from './config.js';
import {readSessionUser,singleFlight,SessionUnavailableError} from './stability-v154.js?v=15401';
// Capture the callback before Supabase consumes the URL fragment.
const gcAuthHash=new URLSearchParams(location.hash.slice(1));
const gcAuthQuery=new URLSearchParams(location.search);
let gcRecoveryMode=gcAuthHash.get('type')==='recovery'||gcAuthQuery.get('type')==='recovery';
let gcAuthCallbackError=gcAuthHash.has('error')||gcAuthHash.has('error_code')||gcAuthQuery.has('error')||gcAuthQuery.has('error_code');
let gcRecoveryToken=gcRecoveryMode?gcAuthHash.get('access_token'):null;
let gcRecoveryUser=null;
const db=createClient(URL,KEY), root=document.querySelector('#app');
const kinds=['Musculação','Cardio','Alimentação','Hidratação','Recuperação','Check-in','Missão especial'];
let user,profile; const el=(tag,txt,parent=root)=>{let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;parent.append(x);return x};
const field=(p,type='text',placeholder='')=>{let x=el('input',undefined,p);x.type=type;x.placeholder=placeholder;return x};
const run=async q=>{let {data,error}=await q;if(error)throw Error(error.message);return data};
const btn=(p,t,fn)=>{let b=el('button',t,p);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}};return b};
const select=(p,values)=>{let s=el('select',undefined,p);for(let [v,t] of values){let o=el('option',t,s);o.value=v}return s};
const section=t=>{let s=el('section');el('h2',t,s);return s};
function gcAuthError(error){
 const msg=String(error?.message||'');
 if(/rate limit|too many|security purposes|seconds|over_email_send_rate_limit/i.test(msg))return 'Aguarde alguns minutos antes de solicitar outro e-mail.';
 if(/invalid login credentials|invalid credentials|invalid_grant/i.test(msg))return 'E-mail ou senha incorretos. Confira os dados ou recupere sua senha.';
 if(/email not confirmed|email_not_confirmed/i.test(msg))return 'Confirme seu e-mail pelo link de cadastro antes de entrar.';
 if(/same password|different from the old/i.test(msg))return 'Escolha uma senha diferente da anterior.';
 if(/weak password|password.*(least|characters)|password should/i.test(msg))return 'Escolha uma senha mais forte, com pelo menos 8 caracteres.';
 if(/expired|session missing|invalid.*token|otp_expired|refresh token|not authenticated/i.test(msg))return 'O link expirou ou a sessão não é válida. Solicite um novo e-mail.';
 return 'Não foi possível concluir. Verifique sua conexão e tente novamente.';
}
function gcClearAuthURL(){
 const url=new globalThis.URL(location.href);for(const k of ['type','error','error_code','error_description','code','token_hash','access_token','refresh_token','expires_in','expires_at','token_type'])url.searchParams.delete(k);
 url.hash='';history.replaceState(null,'',url.pathname+url.search);
}
function gcAuthPanel(title){
 document.body.classList.remove('club-central-mode','club-challenge-mode');document.body.classList.add('gym-recovery-mode');root.replaceChildren();profile=null;user=null;
 const s=section(title);s.classList.add('gc-recovery-panel');root.dataset.gcReady='recovery';return s;
}
async function gcRequestRecovery(email=''){
 gcRecoveryMode=false;gcAuthCallbackError=false;gcRecoveryToken=null;gcRecoveryUser=null;gcClearAuthURL();
 const s=gcAuthPanel('Recuperar senha');el('p','Informe o e-mail cadastrado no Gym Club.',s);
 const input=field(s,'email','E-mail cadastrado');input.setAttribute('aria-label','E-mail cadastrado');input.value=email;input.autocomplete='email';input.required=true;
 const status=el('p','',s);status.setAttribute('role','status');
 btn(s,'Enviar link de recuperação',async()=>{
  const address=input.value.trim();if(!address||!input.checkValidity()){status.textContent='Informe um e-mail válido.';return}
  const {error}=await db.auth.resetPasswordForEmail(address,{redirectTo:location.origin+'/'});
  status.textContent=error&&!/user not found|user_not_found|email not found/i.test(String(error.message||''))?gcAuthError(error):'Se o e-mail estiver cadastrado, você receberá um link para criar sua nova senha. Verifique também a pasta Spam. Use apenas o link mais recente.';
 });
 btn(s,'Voltar para entrar',async()=>{document.body.classList.remove('gym-recovery-mode');await start()});
}
async function gcRecoveryScreen(){
 const {data,error}=await db.auth.getSession();const session=data?.session;
 const verified=!error&&!gcAuthCallbackError&&!!session&&(gcRecoveryUser===session.user.id||(gcRecoveryToken&&session.access_token===gcRecoveryToken));
 if(!verified){await gcRequestRecovery();const status=root.querySelector('.gc-recovery-panel [role=status]');if(status)status.textContent='Link inválido ou expirado. Solicite um novo e-mail de recuperação.';return}
 const id=session.user.id;
 gcRecoveryUser=id;gcRecoveryToken=null;gcClearAuthURL();
 const s=gcAuthPanel('Criar nova senha');el('p','Defina e confirme sua nova senha do Gym Club.',s);
 const password=field(s,'password','Nova senha');password.autocomplete='new-password';
 const confirmPassword=field(s,'password','Confirmar nova senha');confirmPassword.autocomplete='new-password';
 for(const f of [password,confirmPassword]){f.minLength=8;f.required=true;f.setAttribute('aria-label',f.placeholder)}
 const status=el('p','',s);status.setAttribute('role','status');
 const save=btn(s,'Salvar nova senha',async()=>{
  if(password.value.length<8){status.textContent='Use pelo menos 8 caracteres.';return}
  if(password.value!==confirmPassword.value){status.textContent='As senhas não coincidem.';return}
  const {data:current,error:sessionError}=await db.auth.getUser();
  if(sessionError||current?.user?.id!==id){status.textContent='Sua sessão expirou. Solicite outro link.';return}
  const {error:updateError}=await db.auth.updateUser({password:password.value});
  if(updateError){status.textContent=gcAuthError(updateError);return}
  gcRecoveryMode=false;gcRecoveryUser=null;gcRecoveryToken=null;gcAuthCallbackError=false;gcClearAuthURL();
  password.value='';confirmPassword.value='';
  const {error:logoutError}=await db.auth.signOut({scope:'local'});
  s.replaceChildren();el('h2','Senha alterada com sucesso!',s);el('p','Agora você pode entrar com sua nova senha.',s);
  btn(s,'Entrar',async()=>{if(logoutError){const {error}=await db.auth.signOut({scope:'local'});if(error)throw Error('Senha alterada. Feche o aplicativo e entre novamente.')}document.body.classList.remove('gym-recovery-mode');await start()});
 });
 btn(s,'Solicitar novo link',async()=>{const {error}=await db.auth.signOut({scope:'local'});if(error)throw Error('Não foi possível encerrar a sessão. Tente novamente.');await gcRequestRecovery(session.user.email||'')});
}
async function start(){delete root.dataset.gcReady;document.body.classList.remove('gym-recovery-mode');document.body.classList.remove('club-central-mode','club-challenge-mode');root.replaceChildren();profile=null;user=await readSessionUser(db.auth);if(!user){let s=section('Acesso individual'),e=field(s,'email','E-mail'),p=field(s,'password','Senha');e.autocomplete='username';p.autocomplete='current-password';e.required=p.required=true;e.setAttribute('aria-label','E-mail');p.setAttribute('aria-label','Senha');const loginStatus=el('p','',s);loginStatus.className='gc173-login-status';loginStatus.setAttribute('role','status');const enter=btn(s,'Entrar',async()=>{loginStatus.textContent='';if(!e.value.trim()||!p.value){loginStatus.textContent='Informe o e-mail e a senha.';return}if(!e.checkValidity()){loginStatus.textContent='Informe um e-mail válido.';return}try{await run(db.auth.signInWithPassword({email:e.value.trim(),password:p.value}));await start()}catch(error){loginStatus.textContent=gcAuthError(error)}});for(const input of [e,p])input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&!enter.disabled){event.preventDefault();enter.click()}});btn(s,'Esqueci minha senha',()=>gcRequestRecovery(e.value.trim()));return}profile=await run(db.from('profiles').select('*').eq('id',user.id).maybeSingle());if(!profile){el('p','Aguardando cadastro pelo treinador.');btn(root,'Sair',async()=>{await db.auth.signOut();start()});return}await home()}
let gymHomeLoading = false;

async function home(){
  if(gymHomeLoading) return;
  gymHomeLoading = true;

  try {
    root.replaceChildren();
    el('h2',profile.name);
    btn(root,'Sair',async()=>{
      await db.auth.signOut();
      start();
    });
    btn(root,'Atualizar',home);

    let season=await run(db.from('season').select('*').single());
    let s=section('Temporada');

    el('p',season.starts?'Início: '+season.starts:'Data a definir',s);
    el('p',season.announcement,s);
    el('p',season.prizes,s);

    if(profile.coach){
      let date=field(s,'date');
      date.value=season.starts||'';
      let msg=el('textarea',undefined,s);
      msg.value=season.announcement;
      let prize=field(s);
      prize.value=season.prizes;

      btn(s,'Salvar temporada',async()=>{
        await run(db.from('season').update({
          starts:date.value||null,
          announcement:msg.value,
          prizes:prize.value
        }).eq('id',1));
        home();
      });

      await admin();
    }else{
      await athlete();
    }

    await ranking();
    await premium(season);
    await feed();

  }finally{
    gymHomeLoading = false;
  }
}
async function athlete(){let s=section('Check-in de hoje'),k=select(s,kinds.map(x=>[x,x])),photo=field(s,'file');photo.accept='image/jpeg,image/png,image/webp';el('small','Foto obrigatória para musculação e cardio. Prazo: 23h59 de Brasília.',s);btn(s,'Enviar',async()=>{let path=null;if(photo.files[0]){let f=photo.files[0];path=user.id+'/'+crypto.randomUUID();await run(db.storage.from('proofs').upload(path,f,{contentType:f.type}))}await run(db.rpc('submit_checkin',{k:k.value,p:path}));await home()});let goals=await run(db.from('goals').select('*'));for(let g of goals)el('p',`Fase ${g.phase} · ${g.kind}: ${g.target} registros`,s);let h=section('Histórico');for(let c of await run(db.from('checkins').select('*').order('day',{ascending:false})))el('p',`${c.day} · ${c.kind} · ${ {pending:'Pendente',approved:'Aprovado',returned:'Devolvido'}[c.status]}`,h)}
async function admin(){let s=section('Prescrição individual'),people=await run(db.from('profiles').select('*,gc_challenge_members!inner(active)').eq('coach',false).eq('gc_challenge_members.active',true)),a=select(s,people.map(p=>[p.id,p.name])),f=select(s,[1,2,3].map(x=>[x,'Fase '+x])),k=select(s,kinds.map(x=>[x,x])),t=field(s,'number','Meta de registros');btn(s,'Salvar meta',async()=>{await run(db.from('goals').upsert({athlete:a.value,phase:+f.value,kind:k.value,target:+t.value}));alert('Meta salva')});let q=section('Validação');for(let c of await run(db.from('checkins').select('*').eq('status','pending'))){let p=el('section',undefined,q);el('p',`${people.find(x=>x.id===c.athlete)?.name} · ${c.day} · ${c.kind}`,p);if(c.photo)btn(p,'Ver foto privada',async()=>{let d=await run(db.storage.from('proofs').createSignedUrl(c.photo,60));let im=el('img',undefined,p);im.src=d.signedUrl});for(let [status,label] of [['approved','Aprovar'],['returned','Devolver']])btn(p,label,async()=>{await run(db.from('checkins').update({status}).eq('id',c.id));home()})}}
async function ranking(){let s=section('Leaderboard'),rows=await run(db.rpc('ranking'));let last=null,pos=0;rows.forEach((r,i)=>{if(r.xp!==last)pos=i+1;last=r.xp;let x=Number(r.xp);el('p',`${pos}º · ${r.name} · ${x.toFixed(1)} XP · ${x>=3600?'LEGEND':x>=3000?'ELITE':x>=2000?'WARRIOR':x>=1000?'IRON':'ROOKIE'}`,s);let bar=el('progress',undefined,s);bar.max=1800;bar.value=x});}
async function feed(){let s=section('Comunidade'),body=el('textarea',undefined,s);body.placeholder='Compartilhe sua evolução';btn(s,'Publicar',async()=>{await run(db.from('posts').insert({athlete:user.id,body:body.value}));home()});let names=await run(db.from('profiles').select('id,name'));let name=id=>names.find(n=>n.id===id)?.name||'Atleta';for(let p of await run(db.from('posts').select('*,likes(*),comments(*)').order('created',{ascending:false}))){let b=el('section',undefined,s);el('strong',name(p.athlete),b);el('p',p.body,b);let liked=p.likes.some(l=>l.athlete===user.id);btn(b,`${liked?'Descurtir':'Curtir'} (${p.likes.length})`,async()=>{await run(liked?db.from('likes').delete().eq('post',p.id).eq('athlete',user.id):db.from('likes').insert({post:p.id,athlete:user.id}));home()});for(let c of p.comments){el('p',name(c.athlete)+': '+c.body,b);if(profile.coach||c.athlete===user.id)btn(b,'Excluir comentário',async()=>{await run(db.from('comments').delete().eq('id',c.id));home()})}let c=field(b,'text','Comentar');btn(b,'Enviar comentário',async()=>{await run(db.from('comments').insert({post:p.id,athlete:user.id,body:c.value}));home()});if(profile.coach||p.athlete===user.id)btn(b,'Excluir publicação',async()=>{await run(db.from('posts').delete().eq('id',p.id));home()})}}
db.auth.onAuthStateChange((event,session)=>{
 if(event==='PASSWORD_RECOVERY'&&session?.user){gcRecoveryMode=true;gcRecoveryUser=session.user.id;gcAuthCallbackError=false;
  // A recovery callback must take priority over the normal startup.
  setTimeout(()=>{if(gcRecoveryMode&&!root.querySelector('.gc-recovery-panel'))gcRecoveryScreen().catch(()=>gcRequestRecovery())},0);
 }
})
                                                                                                                                                                                                                                                                                           
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   

async function premium(season){
 const rows=await run(db.rpc('ranking')), me=rows.find(r=>r.id===user.id), xp=Number(me?.xp||0);
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const day=season.starts?Math.round((Date.parse(today)-Date.parse(season.starts))/86400000)+1:null;
 const n=section('Central de notificações');
 el('p',day===null?'Aguardando início':day<1?`Faltam ${1-day} dias`:day>90?'Temporada encerrada':`Dia ${day} de 90 · Fase ${Math.min(3,Math.ceil(day/30))}`,n);
 if(season.announcement)el('p','📣 '+season.announcement,n);
 if(!profile.coach){
 const records=await run(db.from('checkins').select('*').eq('athlete',user.id).order('day',{ascending:false}));
 if(day>=1&&day<=90)el('p','🔔 Registre apenas as atividades prescritas para hoje até 23h59.',n);
 for(const c of records.slice(0,10))el('p',`${c.status==='approved'?'✓ Aprovado':c.status==='returned'?'↩ Devolvido':'⏳ Pendente'} · ${c.kind} · ${c.day}`,n);
 const a=section('Perfil e conquistas');const key='avatar:'+user.id;const av=select(a,['🔥','⚡','🛡️','🏆','🐀'].map(v=>[v,v]));av.value=localStorage.getItem(key)||'🔥';av.onchange=()=>localStorage.setItem(key,av.value);
 el('h2',`${xp.toFixed(1)} XP`,a);const bar=el('progress',undefined,a);bar.max=1800;bar.value=xp;
 for(const [label,ok] of [['FIRST BLOOD',records.some(c=>c.kind==='Musculação'&&c.status==='approved')],['IRON MIND',xp>=450],['WARRIOR',xp>=900],['ELITE',xp>=1350],['LEGEND',xp>=1620]])el('p',`${ok?'🏅':'🔒'} ${label}`,a);
 const sound=btn(a,'Testar som de conquista',()=>{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C();[440,660,880].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(ctx.destination);const t=ctx.currentTime+i*.12;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.start(t);o.stop(t+.2)});setTimeout(()=>ctx.close(),800)});
 const cert=section('Certificado de conclusão');el('p',day>90&&xp>=1440?'Elegível para certificado.':'Disponível após encerramento, com pelo menos 1.440 XP.',cert);
 if(day>90&&xp>=1440)btn(cert,'Gerar certificado / salvar PDF',()=>{const c=document.createElement('article');c.className='certificate';for(const [tag,t] of [['h1','GYM RAT CHALLENGE'],['h2','CERTIFICADO • SEASON 01'],['p','Certificamos que'],['h2',profile.name],['p','Concluiu o desafio de 90 dias com disciplina e constância.'],['p',`${xp.toFixed(1)} XP · ${season.starts}`]])el(tag,t,c);document.body.append(c);window.print();c.remove()});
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

    const phase = Math.min(3, Math.ceil(day / 30));

    const goals = await run(
      db.from('goals')
        .select('*')
        .eq('athlete', user.id)
        .eq('phase', phase)
    );

    menu.replaceChildren();

    const allowed = day >= 1 && day <= 90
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
    xp >= 1620 ? ['LEGEND','#eab308'] :
    xp >= 1350 ? ['ELITE','#a855f7'] :
    xp >= 900 ? ['WARRIOR','#f04a23'] :
    xp >= 450 ? ['IRON','#c0c0c0'] :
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
  return xp >= 1620 ? ['LEGEND','#eab308'] :
    xp >= 1350 ? ['ELITE','#a855f7'] :
    xp >= 900 ? ['WARRIOR','#f04a23'] :
    xp >= 450 ? ['IRON','#c0c0c0'] :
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
    progress.max = 1800;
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
// GYM RAT - PODIO PREMIUM V2

const gymPodiumColors = {
  1: ['#fff1a0','#eab308','#795000'],
  2: ['#ffffff','#bfc7d5','#505965'],
  3: ['#ffcc98','#cd7f32','#713a19']
};

gymCreateStory = async function() {

  const rows = (await gymRankingData()).slice(0,3);

  if (!rows.length) {
    throw new Error('Nenhum atleta no ranking.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;

  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0,0,1080,1920);
  bg.addColorStop(0,'#050505');
  bg.addColorStop(0.5,'#191919');
  bg.addColorStop(1,'#050505');

  ctx.fillStyle = bg;
  ctx.fillRect(0,0,1080,1920);

  const glow = ctx.createRadialGradient(
    540,850,20,540,850,700
  );

  glow.addColorStop(0,'#f04a2338');
  glow.addColorStop(1,'#f04a2300');

  ctx.fillStyle = glow;
  ctx.fillRect(0,0,1080,1920);

  // Textura esportiva

  ctx.strokeStyle = '#ffffff09';
  ctx.lineWidth = 2;

  for(let i=-1920;i<1080;i+=55){
    ctx.beginPath();
    ctx.moveTo(i,0);
    ctx.lineTo(i+1920,1920);
    ctx.stroke();
  }

  // Particulas

  for(let i=0;i<180;i++){
    ctx.fillStyle = i%3===0 ?
      '#ff9b4670' : '#f04a2330';

    ctx.beginPath();
    ctx.arc(
      Math.random()*1080,
      Math.random()*1920,
      1+Math.random()*3,
      0,Math.PI*2
    );
    ctx.fill();
  }

  function txt(value,x,y,size,color,max=960){
    ctx.font = '900 '+size+'px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(value,x,y,max);
  }

  function metal(x,y,w,h,colors){
    const g = ctx.createLinearGradient(
      x,y,x+w,y+h
    );

    g.addColorStop(0,colors[2]);
    g.addColorStop(0.3,colors[0]);
    g.addColorStop(0.55,colors[1]);
    g.addColorStop(1,colors[2]);

    ctx.fillStyle = g;
    ctx.fillRect(x,y,w,h);
  }

  // Identidade visual

  ctx.fillStyle = '#f04a23';
  ctx.fillRect(65,220,12,190);
  ctx.fillRect(1003,220,12,190);

  txt('GYM RAT',540,310,115,'#f04a23');
  txt('CHALLENGE',540,395,75,'#ffffff');

  txt('SEASON 01',540,475,34,'#aaaaaa');

  ctx.fillStyle = '#f04a23';
  ctx.fillRect(230,510,620,5);

  txt('HALL OF CHAMPIONS',540,590,48,'#ffffff');

  const positions = rows.length===1 ?
    [540] : rows.length===2 ?
    [720,360] : [540,190,890];

  for(let i=0;i<rows.length;i++){

    const r = rows[i];
    const x = positions[i];
    const champion = r.pos===1;

    const colors = gymPodiumColors[r.pos] ||
      gymPodiumColors[3];

    const y = rows.length===1 ?
      880 : i===0 ? 830 : 1010;

    const radius = rows.length===1 ?
      185 : i===0 ? 145 : 105;

    const img = await gymStoryImage(r.photo);

    // Brilho da foto

    ctx.save();
    ctx.shadowColor = colors[1];
    ctx.shadowBlur = 35;

    ctx.beginPath();
    ctx.arc(x,y,radius+12,0,Math.PI*2);
    ctx.fillStyle = colors[1];
    ctx.fill();
    ctx.restore();

    // Foto circular

    ctx.save();
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.clip();

    ctx.fillStyle = '#242424';
    ctx.fillRect(
      x-radius,y-radius,radius*2,radius*2
    );

    if(img){
      const scale = Math.max(
        radius*2/img.width,
        radius*2/img.height
      );

      const w = img.width*scale;
      const h = img.height*scale;

      ctx.drawImage(img,x-w/2,y-h/2,w,h);

    }else{
      txt('🐀',x,y+40,100,'#ffffff');
    }

    ctx.restore();

    // Moldura evolutiva por XP

    ctx.beginPath();
    ctx.arc(x,y,radius+5,0,Math.PI*2);
    ctx.strokeStyle = r.level[1];
    ctx.lineWidth = 10;
    ctx.stroke();

    // Medalha metalica

    const my = y-radius-58;

    ctx.save();
    ctx.shadowColor = colors[1];
    ctx.shadowBlur = 18;

    const medal = ctx.createLinearGradient(
      x-40,my-40,x+40,my+40
    );

    medal.addColorStop(0,colors[0]);
    medal.addColorStop(0.5,colors[1]);
    medal.addColorStop(1,colors[2]);

    ctx.beginPath();
    ctx.arc(x,my,43,0,Math.PI*2);
    ctx.fillStyle = medal;
    ctx.fill();
    ctx.restore();

    txt(r.pos+'º',x,my+15,42,'#111111');

    // Coroa do campeao

    if(champion){
      txt('♛',x,my-52,78,colors[1]);
    }

    // Dados do atleta

    txt(
      r.name.toUpperCase(),
      x,y+radius+65,
      rows.length===1?48:30,
      '#ffffff',
      rows.length===1?850:290
    );

    txt(
      r.level[0],
      x,y+radius+110,
      30,r.level[1],290
    );

    txt(
      r.xp.toFixed(1)+' XP',
      x,y+radius+165,
      rows.length===1?60:36,
      '#f04a23',290
    );

    // Base metalica do podio

    const width = rows.length===1?450:290;

    const height = rows.length===1?
      160 : i===0?180:i===1?125:90;

    const baseY = 1540;

    metal(
      x-width/2,
      baseY-height,
      width,height,colors
    );

    ctx.fillStyle = colors[0];
    ctx.fillRect(
      x-width/2,
      baseY-height,width,7
    );

    txt(
      r.pos+'º',
      x,baseY-height/2+24,
      70,'#ffffff'
    );

  }

  txt(
    'DISCIPLINA CONSTRÓI',
    540,1630,45,'#ffffff'
  );

  txt('LENDAS',540,1710,85,'#f04a23');

  const blob = await new Promise(resolve=>
    canvas.toBlob(resolve,'image/png')
  );

  if(!blob){
    throw new Error('Falha ao gerar imagem.');
  }

  return new File(
    [blob],
    'GYM-RAT-PREMIUM-V2.png',
    {type:'image/png'}
  );
};

// Aprimoramento visual dentro do aplicativo

const gymPremiumV2 = premium;

premium = async function(season){

  await gymPremiumV2(season);

  const panel = Array.from(root.children)
    .find(s=>
      s.querySelector('h2')?.textContent===
      'Pódio • modo Stories'
    );

  if(!panel)return;

  const story = panel.querySelector('.story');

  if(!story)return;

  story.style.background = `
    radial-gradient(
      ellipse at center,
      #512014 0%,
      #171717 50%,
      #050505 100%
    )
  `;

  story.style.border = '2px solid #f04a23';
  story.style.boxShadow = '0 0 20px #f04a2340';
  story.style.borderRadius = '18px';
  story.style.padding = '25px 10px';

  const title = story.querySelector('h2');

  if(title){
    title.style.fontWeight = '900';
    title.style.letterSpacing = '2px';
    title.style.textShadow = '0 0 15px #f04a2380';
  }

  const subtitles = story.querySelectorAll('p');

  if(subtitles[0]){
    subtitles[0].textContent =
      '🏆 HALL OF CHAMPIONS';
  }

  const podium = Array.from(story.children)
    .find(e=>e.style.alignItems==='flex-end');

  if(podium){

    for(const item of podium.children){

      const base = item.lastElementChild;
      if(!base)continue;

      const pos = parseInt(base.textContent);

      const colors = gymPodiumColors[pos] ||
        gymPodiumColors[3];

      base.style.background = `
        linear-gradient(
          135deg,
          ${colors[2]},
          ${colors[0]},
          ${colors[1]},
          ${colors[2]}
        )
      `;

      base.style.boxShadow =
        '0 0 18px '+colors[1]+'55';

      base.style.textShadow =
        '0 2px 5px #000000';

      base.style.borderTop =
        '4px solid '+colors[0];

      if(pos===1){
        const medal = item.querySelector('h2');
        if(medal)medal.textContent='👑';
      }
    }
  }
};
// GYM RAT - PODIO PREMIUM V3

gymCreateStory = async function(){

  const rows = (await gymRankingData()).slice(0,3);

  if(!rows.length){
    throw new Error('Nenhum atleta no ranking.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;

  const ctx = canvas.getContext('2d');

  // Fundo premium

  const bg = ctx.createLinearGradient(0,0,1080,1920);
  bg.addColorStop(0,'#050505');
  bg.addColorStop(0.5,'#20130e');
  bg.addColorStop(1,'#050505');

  ctx.fillStyle = bg;
  ctx.fillRect(0,0,1080,1920);

  // Iluminacao de arena

  for(const x of [100,980]){

    const light = ctx.createRadialGradient(
      x,600,10,x,600,700
    );

    light.addColorStop(0,'#f04a2345');
    light.addColorStop(1,'#f04a2300');

    ctx.fillStyle = light;
    ctx.fillRect(0,0,1080,1920);
  }

  // Textura diagonal

  ctx.strokeStyle = '#ffffff08';
  ctx.lineWidth = 2;

  for(let i=-1920;i<1080;i+=60){
    ctx.beginPath();
    ctx.moveTo(i,0);
    ctx.lineTo(i+1920,1920);
    ctx.stroke();
  }

  // Particulas luminosas

  for(let i=0;i<140;i++){
    ctx.fillStyle = i%3===0 ?
      '#ffad5060' : '#f04a2330';

    ctx.beginPath();
    ctx.arc(
      Math.random()*1080,
      Math.random()*1920,
      1+Math.random()*3,
      0,Math.PI*2
    );
    ctx.fill();
  }

  function txt(value,x,y,size,color,max=960){

    ctx.font = '900 '+size+'px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(value,x,y,max);
  }

  function polygon(points,color){

    ctx.beginPath();

    points.forEach(([x,y],i)=>{
      if(i===0)ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    });

    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Cabecalho

  txt('GYM RAT',540,285,115,'#f04a23');
  txt('CHALLENGE',540,370,75,'#ffffff');
  txt('SEASON 01',540,445,34,'#aaaaaa');

  ctx.fillStyle = '#f04a23';
  ctx.fillRect(220,480,640,5);

  txt(
    'HALL OF CHAMPIONS',
    540,555,46,'#ffffff'
  );

  const positions = rows.length===1 ?
    [540] : rows.length===2 ?
    [780,300] : [540,190,890];

  for(let i=0;i<rows.length;i++){

    const r = rows[i];
    const x = positions[i];
    const single = rows.length===1;

    const colors = gymPodiumColors[r.pos] ||
      gymPodiumColors[3];

    const y = single ?
      900 : i===0 ? 850 : 1010;

    const radius = single ?
      170 : i===0 ? 130 : 100;

    // Coroa sem sobreposicao

    if(r.pos===1){

      ctx.save();
      ctx.shadowColor = '#eab308';
      ctx.shadowBlur = 20;

      txt(
        '♛',
        x,y-radius-45,
        90,colors[1]
      );

      ctx.restore();

    }else{

      txt(
        r.pos===2?'🥈':'🥉',
        x,y-radius-35,
        65,colors[1]
      );
    }

    // Halo luminoso

    ctx.save();

    ctx.shadowColor = colors[1];
    ctx.shadowBlur = 45;

    ctx.beginPath();
    ctx.arc(x,y,radius+12,0,Math.PI*2);
    ctx.fillStyle = colors[1];
    ctx.fill();

    ctx.restore();

    // Foto do atleta

    const img = await gymStoryImage(r.photo);

    ctx.save();

    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.clip();

    ctx.fillStyle = '#222222';

    ctx.fillRect(
      x-radius,y-radius,
      radius*2,radius*2
    );

    if(img){

      const scale = Math.max(
        radius*2/img.width,
        radius*2/img.height
      );

      const w = img.width*scale;
      const h = img.height*scale;

      ctx.drawImage(
        img,x-w/2,y-h/2,w,h
      );

    }else{

      txt('🐀',x,y+35,90,'#ffffff');
    }

    ctx.restore();

    // Moldura por nivel de XP

    ctx.beginPath();
    ctx.arc(x,y,radius+5,0,Math.PI*2);

    ctx.strokeStyle = r.level[1];
    ctx.lineWidth = 9;
    ctx.stroke();

    // Nome e pontuacao

    txt(
      r.name.toUpperCase(),
      x,y+radius+58,
      single?48:30,
      '#ffffff',
      single?850:290
    );

    txt(
      r.level[0],
      x,y+radius+100,
      29,r.level[1],290
    );

    txt(
      r.xp.toFixed(1)+' XP',
      x,y+radius+155,
      single?58:36,
      '#f04a23',290
    );

    // Podio tridimensional

    const width = single?440:270;
    const height = single?145:
      i===0?210:i===1?120:95;

    const bottom = 1500;
    const top = bottom-height;

    const left = x-width/2;
    const right = x+width/2;
    const depth = 24;

    // Sombra no chao

    ctx.save();

    ctx.shadowColor = colors[1];
    ctx.shadowBlur = 35;

    ctx.fillStyle = '#111111';

    ctx.fillRect(
      left,bottom-10,width,15
    );

    ctx.restore();

    // Face lateral

    polygon([
      [right,top],
      [right+depth,top-depth],
      [right+depth,bottom-depth],
      [right,bottom]
    ],colors[2]);

    // Face superior

    polygon([
      [left,top],
      [left+depth,top-depth],
      [right+depth,top-depth],
      [right,top]
    ],colors[0]);

    // Face frontal metalica

    const metal = ctx.createLinearGradient(
      left,top,right,bottom
    );

    metal.addColorStop(0,colors[2]);
    metal.addColorStop(0.3,colors[0]);
    metal.addColorStop(0.55,colors[1]);
    metal.addColorStop(1,colors[2]);

    ctx.fillStyle = metal;

    ctx.fillRect(
      left,top,width,height
    );

    ctx.fillStyle = colors[0];
    ctx.fillRect(left,top,width,5);

    // Classificacao unica

    ctx.save();

    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 8;

    txt(
      r.pos+'º',
      x,top+height/2+25,
      76,'#ffffff'
    );

    ctx.restore();
  }

  // Assinatura GYM RAT

  ctx.fillStyle = '#f04a23';
  ctx.fillRect(300,1560,480,3);

  txt(
    'DISCIPLINA CONSTRÓI',
    540,1640,45,'#ffffff'
  );

  txt(
    'LENDAS',
    540,1720,85,'#f04a23'
  );

  const blob = await new Promise(resolve=>
    canvas.toBlob(resolve,'image/png')
  );

  if(!blob){
    throw new Error('Falha ao gerar imagem.');
  }

  return new File(
    [blob],
    'GYM-RAT-PREMIUM-V3.png',
    {type:'image/png'}
  );
};
// GYM RAT V5 - Consistencia Premium

function gymStreakStats(start, today, records) {
  const first = Date.parse(start+'T00:00:00Z');
  const now = Date.parse(today+'T00:00:00Z');
  const step = 86400000;

  const count = Math.max(0, Math.min(90,
    Math.floor((now-first)/step)+1));

  const approved = new Set(
    records.filter(c=>c.status==='approved')
    .map(c=>c.day)
  );

  const pending = new Set(
    records.filter(c=>c.status==='pending')
    .map(c=>c.day)
  );

  const days = Array.from({length:count},
    (_,i)=>new Date(first+i*step)
    .toISOString().slice(0,10));

  let best=0, current=0;

  for(const day of days){
    if(approved.has(day)) current++;
    else if(day!==today) current=0;

    best=Math.max(best,current);
  }

  return {days,approved,pending,current,best};
}

const gymPremiumBeforeStreak = premium;

premium = async function(season){

  await gymPremiumBeforeStreak(season);

  if(profile.coach) return;

  const panel=Array.from(root.children)
    .find(s=>s.querySelector('h2')?.textContent
      ==='Perfil e conquistas');

  if(!panel) return;

  const card=el('div',undefined,panel);

  card.style.cssText=`
    background:#181818;
    border:1px solid #f04a23;
    border-radius:16px;
    padding:14px;
    margin:15px 0;
    color:white;
  `;

  el('h3','🔥 GYM RAT STREAK',card)
    .style.color='#f04a23';

  if(!season.starts){
    el('p','Aguardando início da temporada.',card);
    return;
  }

  try {

    const parts=new Intl.DateTimeFormat('en-CA',{
      timeZone:'America/Sao_Paulo',
      year:'numeric',
      month:'2-digit',
      day:'2-digit'
    }).formatToParts(new Date());

    const part=k=>parts.find(p=>p.type===k).value;

    const today=part('year')+'-'+
      part('month')+'-'+part('day');

    const records=await run(
      db.from('checkins')
        .select('day,status')
        .eq('athlete',user.id)
        .gte('day',season.starts)
        .lte('day',today)
    );

    const s=gymStreakStats(
      season.starts,today,records
    );

    el('h2',s.current+' dias consecutivos',card)
      .style.color='#f04a23';

    el('p','🏅 Recorde pessoal na temporada: '+
      s.best+' dias',card);

    const grid=el('div',undefined,card);

    grid.style.cssText=`
      display:grid;
      grid-template-columns:repeat(7,minmax(0,1fr));
      gap:5px;
      text-align:center;
    `;

    for(const day of s.days.slice(-7)){

      const ok=s.approved.has(day);
      const wait=s.pending.has(day);

      const cell=el('div',undefined,grid);

      el('small',
        day.slice(8)+'/'+day.slice(5,7),cell);

      const mark=el('div',
        ok?'✓':wait?'…':'–',cell);

      mark.style.cssText=`
        padding:8px 0;
        border-radius:8px;
        background:${ok?'#f04a23':wait?'#665020':'#333'};
      `;
    }

    el('small',
      '✓ Aprovado · … Pendente · – Sem aprovação',
      card);

    for(const n of [7,14,30]){
      el('p',(s.best>=n?'🏅':'🔒')+
        ' STREAK '+n+' DIAS',card);
    }

    el('small',
      'Uma atividade aprovada por dia é suficiente. Respeite seu descanso e a prescrição do treinador.',
      card);

    if(!s.days.length){
      el('p','A temporada ainda não começou.',card);
    }else if(today>s.days[s.days.length-1]){
      el('p','Temporada encerrada. Resultado final.',card);
    }

  }catch(error){

    el('p',
      'Não foi possível consultar a consistência. Tente atualizar.',
      card);

    console.warn(error);
  }
};
// GYM RAT V5 - PERFORMANCE CENTER

const gymPremiumBeforePerformance = premium;

premium = async function(season){

  await gymPremiumBeforePerformance(season);

  if(profile.coach) return;

  const panel = section('Minha evolução');

  const card = el('div',undefined,panel);

  card.style.cssText = `
    background:linear-gradient(145deg,#101010,#242424);
    border:1px solid #f04a23;
    border-radius:16px;
    padding:15px;
    color:white;
  `;

  const title = el('h3','PERFORMANCE CENTER',card);
  title.style.cssText = `
    color:#f04a23;
    font-weight:900;
    letter-spacing:2px;
    text-align:center;
  `;

  try {

    const rows = await run(db.rpc('ranking'));

    const me = rows.find(r=>r.id===user.id);

    const xp = Number(me?.xp||0);

    const position = me
      ? rows.filter(r=>Number(r.xp)>xp).length+1
      : null;

    const goals = await run(
      db.from('goals')
        .select('*')
        .eq('athlete',user.id)
    );

    const records = await run(
      db.from('checkins')
        .select('*')
        .eq('athlete',user.id)
    );

    const today = new Intl.DateTimeFormat(
      'sv-SE',{
        timeZone:'America/Sao_Paulo',
        year:'numeric',
        month:'2-digit',
        day:'2-digit'
      }
    ).format(new Date());

    const start = season.starts
      ? Date.parse(season.starts+'T00:00:00Z')
      : NaN;

    const now = Date.parse(today+'T00:00:00Z');

    const day = Math.floor(
      (now-start)/86400000
    )+1;

    const phase = day>=1
      ? Math.min(3,Math.ceil(day/30))
      : 0;

    const seasonRecords = records.filter(r=>{
      const d = Math.floor(
        (Date.parse(r.day+'T00:00:00Z')-start)
        /86400000
      )+1;

      return d>=1 && d<=90 && r.day<=today;
    });

    const approved = seasonRecords.filter(
      r=>r.status==='approved'
    );

    const pending = seasonRecords.filter(
      r=>r.status==='pending'
    );

    const returned = seasonRecords.filter(
      r=>r.status==='returned'
    );

    const activeGoals = goals.filter(g=>
      Number(g.phase)===phase &&
      Number(g.target)>0
    );

    const progress = activeGoals.map(g=>{

      const completed = approved.filter(r=>{

        const d = Math.floor(
          (Date.parse(r.day+'T00:00:00Z')-start)
          /86400000
        )+1;

        const p = Math.min(3,Math.ceil(d/30));

        return p===phase && r.kind===g.kind;

      }).length;

      return {
        kind:g.kind,
        target:Number(g.target),
        completed,
        percent:Math.min(100,
          Math.round(completed/Number(g.target)*100))
      };

    });

    const totalTarget = progress.reduce(
      (sum,g)=>sum+g.target,0
    );

    const totalCompleted = progress.reduce(
      (sum,g)=>sum+Math.min(g.completed,g.target),0
    );

    const percent = totalTarget
      ? Math.round(totalCompleted/totalTarget*100)
      : 0;

    const streak = season.starts
      ? gymStreakStats(
          season.starts,today,seasonRecords
        ).current
      : 0;

    const grid = el('div',undefined,card);

    grid.style.cssText = `
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:8px;
      margin:15px 0;
    `;

    function metric(label,value){

      const box = el('div',undefined,grid);

      box.style.cssText = `
        background:#111;
        border:1px solid #333;
        border-radius:12px;
        padding:12px 6px;
        text-align:center;
      `;

      el('small',label,box)
        .style.color='#aaa';

      const number = el('h2',value,box);

      number.style.cssText = `
        color:#f04a23;
        margin:8px 0;
        font-size:22px;
      `;
    }

    metric('XP TOTAL',xp.toFixed(1));

    metric('RANKING',position
      ? position+'º'
      : '—');

    metric('METAS DA FASE',totalTarget
      ? percent+'%'
      : '—');

    metric('CONSISTÊNCIA',streak+' dias');

    el('h3','🎯 Metas individuais',card);

    el('p',phase
      ? 'Fase '+phase
      : 'Aguardando temporada',card);

    for(const g of progress){

      const item = el('div',undefined,card);

      item.style.cssText = `
        background:#111;
        padding:12px;
        border-radius:10px;
        margin:10px 0;
      `;

      el('strong',g.kind,item);

      el('p',
        g.completed+' / '+g.target+
        ' registros aprovados',item);

      const track = el('div',undefined,item);

      track.style.cssText = `
        height:10px;
        background:#333;
        border-radius:10px;
        overflow:hidden;
      `;

      const fill = el('div',undefined,track);

      fill.style.cssText = `
        height:100%;
        width:${g.percent}%;
        background:linear-gradient(90deg,#a92c12,#ff692f);
        border-radius:10px;
      `;

      el('small',g.percent+'% concluído',item)
        .style.color='#f04a23';

      if(g.percent===100){
        el('p','🏆 META CONCLUÍDA',item)
          .style.color='#eab308';
      }

    }

    if(!progress.length){
      el('p','Nenhuma meta disponível nesta fase.',card);
    }

    el('h3','📊 Resumo da temporada',card);

    for(const [label,value,color] of [
      ['Aprovadas',approved.length,'#22c55e'],
      ['Pendentes',pending.length,'#eab308'],
      ['Devolvidas',returned.length,'#ef4444']
    ]){

      const line = el('p',label+': '+value,card);
      line.style.color=color;

    }

    const footer = el('p',
      'DISCIPLINA • CONSISTÊNCIA • EVOLUÇÃO',card);

    footer.style.cssText = `
      color:#f04a23;
      text-align:center;
      font-weight:bold;
      font-size:11px;
      margin-top:20px;
    `;

  }catch(error){

    el('p',
      'Não foi possível carregar seu desempenho.',
      card);

    console.warn(error);

  }

};
// GYM RAT V5 - PERFORMANCE CHARTS

const gymPremiumBeforeCharts = premium;

premium = async function(season){

  await gymPremiumBeforeCharts(season);

  if(profile.coach) return;

  const panel = Array.from(root.children)
    .find(s=>s.querySelector('h2')?.textContent
      ==='Minha evolução');

  if(!panel) return;

  const card = el('div',undefined,panel);

  card.style.cssText = `
    background:#141414;
    border:1px solid #f04a23;
    border-radius:16px;
    padding:15px;
    margin-top:15px;
    color:white;
  `;

  el('h3','📈 EVOLUÇÃO DE DESEMPENHO',card)
    .style.color='#f04a23';

  if(!season.starts){
    el('p','Aguardando início da temporada.',card);
    return;
  }

  try {

    const today = new Intl.DateTimeFormat(
      'sv-SE',{
        timeZone:'America/Sao_Paulo',
        year:'numeric',
        month:'2-digit',
        day:'2-digit'
      }
    ).format(new Date());

    const start = Date.parse(
      season.starts+'T00:00:00Z'
    );

    const records = await run(
      db.from('checkins')
        .select('day,kind,status')
        .eq('athlete',user.id)
        .gte('day',season.starts)
        .lte('day',today)
    );

    const dayNumber = date =>
      Math.floor(
        (Date.parse(date+'T00:00:00Z')-start)
        /86400000
      )+1;

    const approved = records.filter(r=>
      r.status==='approved' &&
      dayNumber(r.day)>=1 &&
      dayNumber(r.day)<=90
    );

    // GRAFICO POR FASE

    el('h3','Atividades aprovadas por fase',card);

    const counts = [0,0,0];

    approved.forEach(r=>{
      const phase = Math.min(
        3,Math.ceil(dayNumber(r.day)/30)
      );

      counts[phase-1]++;
    });

    const chart = el('div',undefined,card);

    chart.style.cssText = `
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:10px;
      margin:20px 0;
      text-align:center;
    `;

    const max = Math.max(1,...counts);

    counts.forEach((value,i)=>{

      const column = el('div',undefined,chart);

      const area = el('div',undefined,column);

      area.style.cssText = `
        height:150px;
        display:flex;
        flex-direction:column;
        justify-content:flex-end;
        align-items:center;
      `;

      el('strong',String(value),area);

      const bar = el('div',undefined,area);

      bar.style.cssText = `
        width:75%;
        height:${value/max*120}px;
        background:linear-gradient(0deg,#a92c12,#ff713d);
        border-radius:6px 6px 0 0;
        margin-top:5px;
        box-shadow:0 0 10px #f04a2330;
      `;

      el('small','Fase '+(i+1),column);
    });

    // DISTRIBUICAO DAS ATIVIDADES

    el('h3','Distribuição das atividades',card);

    const colors = [
      '#f04a23','#ff963d','#eab308',
      '#22c55e','#38bdf8','#a855f7','#aaaaaa'
    ];

    const distribution = kinds.map((kind,i)=>({
      kind,
      count:approved.filter(r=>r.kind===kind).length,
      color:colors[i]
    })).filter(r=>r.count>0);

    const total = distribution.reduce(
      (sum,r)=>sum+r.count,0
    );

    let offset = 0;

    const segments = distribution.map(r=>{

      const from = offset;

      offset += r.count/total*100;

      return r.color+' '+from+'% '+offset+'%';
    });

    const ring = el('div',undefined,card);

    ring.style.cssText = `
      width:180px;
      height:180px;
      margin:20px auto;
      border-radius:50%;
      display:grid;
      place-items:center;
      background:${total
        ? 'conic-gradient('+segments.join(',')+')'
        : '#333'};
    `;

    const center = el('div',undefined,ring);

    center.style.cssText = `
      width:135px;
      height:135px;
      background:#141414;
      border-radius:50%;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
    `;

    el('h2',String(total),center)
      .style.color='#f04a23';

    el('small','Atividades',center);

    distribution.forEach(r=>{

      const line = el('div',undefined,card);

      line.style.cssText = `
        display:flex;
        align-items:center;
        gap:8px;
        margin:8px 0;
      `;

      const dot = el('span',undefined,line);

      dot.style.cssText = `
        width:10px;
        height:10px;
        border-radius:50%;
        background:${r.color};
        flex-shrink:0;
      `;

      el('span',r.kind,line)
        .style.flex='1';

      el('strong',
        r.count+' · '+
        Math.round(r.count/total*100)+'%',
        line);
    });

    if(!total){
      el('p','Nenhuma atividade aprovada ainda.',card);
    }

    // CALENDARIO DE CONSISTENCIA

    el('h3','🔥 Consistência da temporada',card);

    const calendar = el('div',undefined,card);

    calendar.style.cssText = `
      display:grid;
      grid-template-columns:repeat(7,minmax(0,1fr));
      gap:5px;
      margin:15px 0;
    `;

    const approvedDays = new Set(
      approved.map(r=>r.day)
    );

    const pendingDays = new Set(
      records.filter(r=>r.status==='pending')
        .map(r=>r.day)
    );

    for(let i=0;i<90;i++){

      const date = new Date(
        start+i*86400000
      ).toISOString().slice(0,10);

      const future = date>today;
      const ok = approvedDays.has(date);
      const pending = pendingDays.has(date);

      const color = future?'#222':
        ok?'#f04a23':
        pending?'#80621d':'#444';

      const cell = el('div',String(i+1),calendar);

      cell.style.cssText = `
        background:${color};
        color:${future?'#777':'white'};
        border-radius:6px;
        text-align:center;
        padding:10px 0;
        font-weight:bold;
        font-size:12px;
      `;

      cell.title = date;
    }

    for(const [label,color] of [
      ['Atividade aprovada','#f04a23'],
      ['Aguardando aprovação','#80621d'],
      ['Sem atividade aprovada','#444'],
      ['Dia futuro','#222']
    ]){

      const legend = el('p',undefined,card);

      legend.style.cssText = `
        display:flex;
        align-items:center;
        gap:8px;
        font-size:12px;
        margin:5px 0;
      `;

      const dot = el('span',undefined,legend);

      dot.style.cssText = `
        width:12px;
        height:12px;
        background:${color};
        border-radius:3px;
      `;

      el('span',label,legend);
    }

    el('p',
      'DISCIPLINA CONSTRÓI LENDAS',card)
      .style.cssText=`
        color:#f04a23;
        font-weight:900;
        text-align:center;
        margin-top:20px;
      `;

  }catch(error){

    el('p',
      'Não foi possível carregar os gráficos.',
      card);

    console.warn(error);
  }

};
// GYM RAT V5 - COLLAPSIBLE SECTIONS

(function(){

  const style = document.createElement('style');

  style.textContent = `
    .gym-collapse-header {
      display:flex !important;
      align-items:center;
      justify-content:space-between;
      gap:12px;
    }

    .gym-collapse-button {
      background:#f04a2315 !important;
      color:#f04a23 !important;
      border:1px solid #f04a2350 !important;
      border-radius:10px !important;
      width:36px;
      height:36px;
      padding:0 !important;
      flex-shrink:0;
      font-size:22px;
      cursor:pointer;
      transition:transform .25s ease;
    }

    .gym-collapsed > :not(.gym-collapse-header) {
      display:none !important;
    }

    .gym-collapsed .gym-collapse-button {
      transform:rotate(180deg);
    }

    .gym-collapsed {
      min-height:0 !important;
    }

    .gym-collapse-header {
      margin-bottom:12px;
    }

    .gym-collapsed .gym-collapse-header {
      margin-bottom:0 !important;
    }

    @keyframes gymSectionOpen {
      from {opacity:0;transform:translateY(-5px);}
      to {opacity:1;transform:translateY(0);}
    }

    .gym-section-open > :not(.gym-collapse-header) {
      animation:gymSectionOpen .25s ease;
    }
  `;

  document.head.appendChild(style);

  function gymEnableCollapse(){

    if(!root || !user) return;

    Array.from(root.children).forEach(panel=>{

      const heading = Array.from(panel.children)
        .find(child=>child.tagName==='H2');

      if(!heading) return;

      if(heading.dataset.gymCollapseReady) return;

      const title = heading.textContent.trim();

      if(!title) return;

      heading.dataset.gymCollapseReady='true';

      heading.classList.add('gym-collapse-header');

      const key =
        'gym-rat-collapse:'+user.id+':'+title;

      const button = document.createElement('button');

      button.type='button';

      button.className='gym-collapse-button';

      button.innerHTML=`
        <svg width="22" height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M6 15l6-6 6 6"/>
        </svg>
      `;

      function apply(collapsed){

        panel.classList.toggle(
          'gym-collapsed',collapsed
        );

        panel.classList.toggle(
          'gym-section-open',!collapsed
        );

        button.setAttribute(
          'aria-expanded',String(!collapsed)
        );

        button.setAttribute(
          'aria-label',
          (collapsed?'Expandir ':'Minimizar ')+title
        );

        button.title =
          collapsed?'Expandir':'Minimizar';
      }

      let collapsed=false;

      try {
        collapsed=localStorage.getItem(key)==='1';
      }catch(e){}

      apply(collapsed);

      button.addEventListener('click',event=>{

        event.preventDefault();

        event.stopPropagation();

        collapsed=!panel.classList.contains(
          'gym-collapsed'
        );

        apply(collapsed);

        try {
          localStorage.setItem(
            key,collapsed?'1':'0'
          );
        }catch(e){}

      });

      heading.appendChild(button);

    });

  }

  let scheduled=false;

  const observer=new MutationObserver(()=>{

    if(scheduled) return;

    scheduled=true;

    requestAnimationFrame(()=>{

      scheduled=false;

      gymEnableCollapse();

    });

  });

  observer.observe(root,{
    childList:true,
    subtree:true
  });

  gymEnableCollapse();

})();
// GYM RAT V5 - PREMIUM UI DESIGN

(function(){

  const style = document.createElement('style');

  style.textContent = `

    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

    body, button, input, select, textarea {
      font-family:'Inter',system-ui,sans-serif !important;
    }

    body {
      background:#101010 !important;
      color:#f5f5f5;
      font-size:14px;
      -webkit-font-smoothing:antialiased;
    }

    .gym-premium-panel {
      background:#1b1b1b !important;
      border:1px solid #393939 !important;
      border-radius:16px !important;
      padding:16px !important;
      margin-bottom:10px !important;
      box-shadow:none !important;
    }

    .gym-collapse-header {
      display:flex !important;
      align-items:center !important;
      justify-content:flex-start !important;
      gap:12px !important;
      font-family:'Inter',system-ui,sans-serif !important;
      font-size:16px !important;
      font-weight:500 !important;
      line-height:24px !important;
      letter-spacing:-0.3px !important;
      color:#f5f5f5 !important;
      cursor:pointer;
      min-height:28px;
      margin-top:0 !important;
    }

    .gym-collapse-button {
      background:transparent !important;
      border:0 !important;
      box-shadow:none !important;
      color:#f04a23 !important;
      width:28px !important;
      height:28px !important;
      margin-left:auto !important;
      display:grid !important;
      place-items:center;
    }

    .gym-collapse-button svg {
      width:18px;
      height:18px;
    }

    .gym-premium-icon {
      display:inline-flex;
      align-items:center;
      justify-content:center;
      color:#f04a23;
      width:22px;
      height:22px;
      flex-shrink:0;
    }

    .gym-premium-panel h3 {
      font-size:15px !important;
      font-weight:600 !important;
      letter-spacing:-0.3px;
    }

    .gym-premium-panel small {
      font-size:12px !important;
      color:#a3a3a3;
    }

    .gym-premium-panel p {
      font-size:13px;
      line-height:1.6;
    }

    .gym-premium-panel button {
      font-family:'Inter',system-ui,sans-serif;
    }

    .gym-premium-panel.gym-collapsed {
      padding:14px 16px !important;
    }

    .gym-premium-panel:not(.gym-collapsed)
    > .gym-collapse-header {
      padding-bottom:14px;
      border-bottom:1px solid #393939;
    }

  `;

  document.head.appendChild(style);

  const icons = {

    profile:
      '<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',

    target:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',

    check:
      '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="m8 12 3 3 5-6"/>',

    trophy:
      '<path d="M8 3h8v8a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 15v5M8 21h8"/>',

    chart:
      '<path d="M3 3v18h18M7 15l5-5 4 3 5-7"/>',

    activity:
      '<path d="M2 12h5l3-8 4 16 3-8h5"/>',

    settings:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',

    default:
      '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 9h8M8 14h8"/>'

  };

  function chooseIcon(title){

    title = title.toLowerCase();

    if(/perfil|avatar/.test(title))
      return icons.profile;

    if(/meta|objetivo|prescri/.test(title))
      return icons.target;

    if(/check|registro|aprova/.test(title))
      return icons.check;

    if(/ranking|pódio|podio|conquista/.test(title))
      return icons.trophy;

    if(/evolução|desempenho|performance/.test(title))
      return icons.chart;

    if(/feed|atividade|treino/.test(title))
      return icons.activity;

    if(/config|temporada|admin/.test(title))
      return icons.settings;

    return icons.default;

  }

  function applyPremiumDesign(){

    document.querySelectorAll(
      '.gym-collapse-header'
    ).forEach(header=>{

      if(header.dataset.gymPremiumDesign)
        return;

      const button = header.querySelector(
        '.gym-collapse-button'
      );

      if(!button) return;

      const title = header.textContent.trim();

      header.dataset.gymPremiumDesign='true';

      header.parentElement.classList.add(
        'gym-premium-panel'
      );

      const icon = document.createElement('span');

      icon.className='gym-premium-icon';

      icon.setAttribute('aria-hidden','true');

      icon.innerHTML=`
        <svg width="22" height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round">
          ${chooseIcon(title)}
        </svg>
      `;

      header.prepend(icon);

      header.addEventListener('click',event=>{

        if(event.target.closest('button,a,input,select'))
          return;

        button.click();

      });

    });

  }

  let scheduled=false;

  const observer=new MutationObserver(()=>{

    if(scheduled) return;

    scheduled=true;

    requestAnimationFrame(()=>{

      scheduled=false;

      applyPremiumDesign();

    });

  });

  observer.observe(root,{
    childList:true,
    subtree:true
  });

  applyPremiumDesign();

})();
// GYM RAT V5 - SIGNATURE DASHBOARD

(function(){

  const style = document.createElement('style');

  style.textContent = `

    #gym-navigation {
      display:none !important;
    }

    body {
      background:#0d0d0d !important;
      padding:16px !important;
      font-family:'Inter',system-ui,sans-serif !important;
    }

    body > h1 {
      font-size:clamp(28px,8vw,48px);
      font-weight:800;
      font-style:italic;
      letter-spacing:-1.5px;
      text-align:center;
      margin:24px 0 8px;
      color:#f5f5f5;
    }

    .gym-brand-version {
      color:#f04a23;
    }

    body > small {
      display:block;
      text-align:center;
      font-size:10px;
      font-weight:500;
      letter-spacing:2px;
      color:#b9b9b9;
      margin-bottom:24px;
    }

    #app > .gym-premium-panel {
      background:linear-gradient(
        135deg,#1d1d1d,#141414
      ) !important;
      border:1px solid #393939 !important;
      border-radius:16px !important;
      padding:14px !important;
      margin:10px 0 !important;
      transition:border-color .25s,
        box-shadow .25s;
    }

    #app > .gym-premium-panel:not(.gym-collapsed) {
      border-color:#f04a23 !important;
      box-shadow:0 0 16px #f04a2320 !important;
    }

    #app > .gym-premium-panel.gym-collapsed:hover {
      border-color:#f04a2370 !important;
    }

    #app > .gym-premium-panel > .gym-collapse-header {
      gap:12px !important;
      font-size:16px !important;
      font-weight:700 !important;
      line-height:1.3 !important;
      letter-spacing:-0.35px !important;
      min-height:48px;
      margin:0 !important;
    }

    #app > .gym-premium-panel:not(.gym-collapsed)
    > .gym-collapse-header {
      margin-bottom:14px !important;
      padding-bottom:14px !important;
    }

    .gym-collapse-header .gym-premium-icon {
      width:46px !important;
      height:46px !important;
      border-radius:13px;
      background:linear-gradient(
        145deg,#492417,#241713
      );
      border:1px solid #a64120;
      box-sizing:border-box;
      box-shadow:inset 0 0 10px #f04a2315;
      color:#ff632c;
    }

    .gym-collapse-header .gym-premium-icon svg {
      width:25px;
      height:25px;
    }

    .gym-signature-label {
      flex:1;
      min-width:0;
      overflow-wrap:anywhere;
      color:#f5f5f5;
    }

    .gym-signature-label::after {
      content:attr(data-description);
      display:block;
      color:#b9b9b9;
      font-size:12px;
      font-weight:400;
      line-height:1.45;
      letter-spacing:0;
      margin-top:4px;
    }

    .gym-collapse-header .gym-collapse-button {
      width:32px !important;
      height:44px !important;
      flex-shrink:0;
      margin:0 !important;
      color:#ff632c !important;
    }

    .gym-collapse-header .gym-collapse-button svg {
      width:21px;
      height:21px;
    }

    @media(prefers-reduced-motion:reduce){
      .gym-collapse-button {
        transition:none !important;
      }
    }

  `;

  document.head.appendChild(style);

  // IDENTIDADE VISUAL

  const brand = document.querySelector('body > h1');

  if(brand){

    brand.textContent='GYM RAT ';

    const version=document.createElement('span');

    version.className='gym-brand-version';

    version.textContent='V5';

    brand.appendChild(version);

  }

  const tagline=document.querySelector('body > small');

  if(tagline){

    tagline.textContent=
      'DISCIPLINA CONSTRÓI LENDAS';

  }

  // DESCRICOES DOS CARTOES

  const descriptions={

    'Temporada':
      'Veja os detalhes do desafio',

    'Minhas metas':
      'Veja seus objetivos da temporada',

    'Check-in de hoje':
      'Registre suas atividades',

    'Histórico':
      'Consulte seus registros',

    'Prescrição individual':
      'Gerencie as metas das atletas',

    'Validação':
      'Revise as atividades enviadas',

    'Leaderboard':
      'Confira sua posição no desafio',

    'Ranking':
      'Confira sua posição no desafio',

    'Comunidade':
      'Veja as atividades da equipe',

    'Central de notificações':
      'Acompanhe suas atualizações',

    'Perfil e conquistas':
      'Seus dados e suas conquistas',

    'Certificado de conclusão':
      'Acompanhe sua certificação',

    'Pódio • modo Stories':
      'Compartilhe o pódio do desafio',

    'Minha evolução':
      'Acompanhe seu desempenho'

  };

  function gymSignatureDashboard(){

    if(!user || !profile) return;

    root.querySelectorAll(
      '.gym-collapse-header'
    ).forEach(header=>{

      if(header.querySelector(
        '.gym-signature-label'
      )) return;

      if(!header.querySelector(
        '.gym-premium-icon'
      )) return;

      const nodes=Array.from(
        header.childNodes
      ).filter(node=>
        node.nodeType===3 &&
        node.textContent.trim()
      );

      if(!nodes.length) return;

      const title=nodes.map(
        node=>node.textContent
      ).join('').trim();

      const label=document.createElement('span');

      label.className='gym-signature-label';

      label.dataset.description=
        descriptions[title]||
        'Toque para visualizar';

      header.insertBefore(label,nodes[0]);

      nodes.forEach(node=>label.appendChild(node));

      const button=header.querySelector(
        '.gym-collapse-button'
      );

      if(!button) return;

      const key=
        'gym-rat-collapse:'+user.id+':'+title;

      const accessPanel=
        /^(Acesso individual|Definir senha)$/
        .test(title);

      if(accessPanel){

        if(header.parentElement.classList.contains(
          'gym-collapsed'
        )) button.click();

        button.style.display='none';

        return;

      }

      try{

        if(
          localStorage.getItem(key)===null &&
          !header.parentElement.classList.contains(
            'gym-collapsed'
          )
        ){

          button.click();

        }

      }catch(error){}

    });

  }

  let scheduled=false;

  const observer=new MutationObserver(()=>{

    if(scheduled) return;

    scheduled=true;

    requestAnimationFrame(()=>{

      scheduled=false;

      gymSignatureDashboard();

    });

  });

  observer.observe(root,{
    childList:true,
    subtree:true
  });

  gymSignatureDashboard();

})();
// GYM RAT V5 - BLACK NEON EDITION
(function(){

  const style=document.createElement('style');

  style.textContent=`
    body {
      background:#000 !important;
      font-family:'Inter',system-ui,sans-serif !important;
      color:#f5f5f5;
    }

    .gym-black-logo {
      display:block;
      width:100%;
      max-width:340px;
      height:auto;
      margin:20px auto 26px;
    }

    body.gym-login-mode .gym-black-logo {
      max-width:290px;
      margin:45px auto 30px;
    }

    body.gym-login-mode #app {
      max-width:290px !important;
      margin:0 auto !important;
    }

    .gym-neon-login {
      background:#000 !important;
      border:1px solid #ff681f !important;
      border-radius:18px !important;
      padding:20px 16px !important;
      box-shadow:0 0 12px #ff550025 !important;
      position:relative;
    }

    .gym-neon-login::before,
    .gym-neon-login::after {
      content:'';
      position:absolute;
      left:25%;
      width:50%;
      height:1px;
      background:linear-gradient(
        90deg,transparent,#ffb46b,transparent
      );
      box-shadow:0 0 8px #ff6200;
      pointer-events:none;
    }

    .gym-neon-login::before {top:0}
    .gym-neon-login::after {bottom:0}

    .gym-neon-login h2 {
      font-size:19px !important;
      font-weight:600 !important;
      text-align:center;
      margin:0 0 8px !important;
    }

    .gym-login-subtitle {
      font-size:12px !important;
      color:#aaa;
      text-align:center;
      margin:0 0 20px;
    }

    .gym-neon-login input {
      box-sizing:border-box;
      width:100% !important;
      background:#050505 !important;
      color:#fff !important;
      border:1px solid #444 !important;
      border-radius:10px !important;
      font-size:14px !important;
      padding:12px !important;
      min-height:44px;
      margin:6px 0 !important;
    }

    .gym-neon-login input:focus {
      outline:none;
      border-color:#ff681f !important;
      box-shadow:0 0 8px #ff550025;
    }

    .gym-neon-login button {
      font-size:12px !important;
      border-radius:10px !important;
      min-height:42px;
    }

    .gym-neon-enter {
      width:100% !important;
      background:linear-gradient(
        180deg,#ff681f,#b52b00
      ) !important;
      border:1px solid #ff914d !important;
      box-shadow:0 0 10px #ff550045 !important;
      color:#fff !important;
      font-weight:600 !important;
      margin-top:12px !important;
    }

    #app > .gym-premium-panel {
      background:#050505 !important;
      border:1px solid #343434 !important;
      border-radius:13px !important;
      padding:12px !important;
      box-shadow:none !important;
    }

    #app > .gym-premium-panel:not(.gym-collapsed) {
      border:1px solid #ff681f !important;
      box-shadow:0 0 10px #ff550025 !important;
    }

    .gym-collapse-header {
      font-size:14px !important;
      font-weight:600 !important;
      min-height:38px !important;
    }

    .gym-signature-label::after {
      font-size:11px !important;
      color:#aaa !important;
    }

    .gym-collapse-header .gym-premium-icon {
      background:transparent !important;
      border:none !important;
      box-shadow:none !important;
      width:34px !important;
      height:34px !important;
      color:#ff681f !important;
    }

    .gym-collapse-header .gym-premium-icon svg {
      width:25px;
      height:25px;
    }

    .gym-elite-footer {
      text-align:center;
      font-size:9px;
      letter-spacing:2px;
      color:#ccc;
      margin:32px auto;
    }

    .gym-elite-footer span {
      color:#ff681f;
    }
  `;

  document.head.appendChild(style);

  const brand=document.querySelector('body > h1');

  const logo=document.createElement('img');

  logo.src='/club-icon.svg';

  logo.className='gym-black-logo';

  logo.alt='Gym Club';

  if(brand){

    brand.before(logo);

    logo.onload=()=>{

      brand.style.display='none';

      const tagline=document.querySelector(
        'body > small'
      );

      if(tagline) tagline.style.display='none';

    };

    logo.onerror=()=>{

      logo.style.display='none';

      brand.style.display='';

    };

  }

  const footer=document.createElement('div');

  footer.className='gym-elite-footer';

  footer.innerHTML=
    'ELITE EXPERIENCE <span>•</span> SEASON 01';

  root.after(footer);

  function applyBlackNeon(){

    const loginMode=!user;

    document.body.classList.toggle(
      'gym-login-mode',loginMode
    );

    if(!loginMode) return;

    const panels=Array.from(root.children);

    panels.forEach(panel=>{

      const email=panel.querySelector(
        'input[type="email"]'
      );

      const password=panel.querySelector(
        'input[type="password"]'
      );

      if(!email || !password || panel.querySelector('#gym-registration-form')) return;

      panel.classList.add('gym-neon-login');

      panel.classList.remove('gym-collapsed');

      const heading=panel.querySelector('h2');

      if(heading && !heading.dataset.neonReady){

        heading.dataset.neonReady='1';

        heading.textContent='Bem-vinda, atleta!';

        const subtitle=document.createElement('p');

        subtitle.className='gym-login-subtitle';

        subtitle.textContent=
          'Sua evolução começa aqui.';

        heading.after(subtitle);

      }

      email.placeholder='E-mail';

      password.placeholder='Senha';

      panel.querySelectorAll(':scope > button')
        .forEach(button=>{

          if(/^(entrar|login|acessar)$/i.test(
            button.textContent.trim()
          )){

            button.classList.add('gym-neon-enter');

            if(button.textContent!=='Entrar')button.textContent='Entrar';

          }

        });

    });

  }

  let scheduled=false;

  new MutationObserver(()=>{

    if(scheduled) return;

    scheduled=true;

    requestAnimationFrame(()=>{

      scheduled=false;

      applyBlackNeon();

    });

  }).observe(root,{
    childList:true,
    subtree:true
  });

  applyBlackNeon();

})();

// GYM RAT V5 - PREMIUM LOGIN ICONS
(function(){

  const css = document.createElement('style');

  css.textContent = `
    .gym-input-wrap {
      position:relative;
      width:100%;
      display:flex;
      align-items:center;
    }

    .gym-input-wrap input {
      padding-left:40px !important;
      padding-right:40px !important;
    }

    .gym-field-icon {
      position:absolute;
      left:12px;
      color:#ff681f;
      width:18px;
      height:18px;
      pointer-events:none;
    }

    .gym-password-eye {
      position:absolute;
      right:8px;
      background:transparent !important;
      border:none !important;
      box-shadow:none !important;
      color:#999 !important;
      padding:5px !important;
      margin:0 !important;
      display:flex;
      align-items:center;
      justify-content:center;
    }

    .gym-password-eye.active {
      color:#ff681f !important;
    }

    .gym-password-eye svg {
      width:19px;
      height:19px;
    }
  `;

  document.head.appendChild(css);

  const icons = {
    email:`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>`,

    lock:`<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>`,

    eye:`<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>`,

    eyeOff:`<path d="m3 3 18 18M10 5c7-1 12 7 12 7a20 20 0 0 1-4 4M6 6a20 20 0 0 0-4 6s4 7 10 7c2 0 4-1 5-2"/>`
  };

  function svg(icon){
    return `<svg viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round">
      ${icons[icon]}
    </svg>`;
  }

  function decorate(input, type){

    if(input.dataset.gymIcon) return;

    input.dataset.gymIcon = '1';

    const wrap = document.createElement('div');
    wrap.className = 'gym-input-wrap';

    input.before(wrap);
    wrap.appendChild(input);

    const icon = document.createElement('span');
    icon.className = 'gym-field-icon';
    icon.innerHTML = svg(type);

    wrap.appendChild(icon);

    if(type === 'lock'){

      const eye = document.createElement('button');

      eye.type = 'button';
      eye.className = 'gym-password-eye';
      eye.innerHTML = svg('eye');

      eye.setAttribute(
        'aria-label','Mostrar senha'
      );

      eye.onclick = function(){

        const visible = input.type === 'password';

        input.type = visible ? 'text' : 'password';

        eye.innerHTML = svg(
          visible ? 'eyeOff' : 'eye'
        );

        eye.classList.toggle('active',visible);

        eye.setAttribute(
          'aria-label',
          visible ? 'Ocultar senha' : 'Mostrar senha'
        );

      };

      wrap.appendChild(eye);

    }

  }

  function premiumLogin(){

    if(user) return;

    const email = root.querySelector(
      'input[type="email"]'
    );

    const password = root.querySelector(
      'input[type="password"]'
    );

    if(email) decorate(email,'email');

    if(password) decorate(password,'lock');

  }

  new MutationObserver(premiumLogin)
    .observe(root,{
      childList:true,
      subtree:true
    });

  premiumLogin();

})();
// GYM RAT V5 - BLACK NEON NAVIGATION
(function(){

  if(document.getElementById('gym-bottom-nav')) return;

  const css = document.createElement('style');

  css.textContent = `
    body.gym-nav-active {
      padding-bottom:100px !important;
    }

    #gym-bottom-nav {
      position:fixed;
      bottom:0;
      left:50%;
      transform:translateX(-50%);
      width:100%;
      max-width:736px;
      box-sizing:border-box;
      display:flex;
      align-items:center;
      justify-content:space-around;
      background:#050505f5;
      backdrop-filter:blur(18px);
      border-top:1px solid #353535;
      padding:8px 4px calc(10px + env(safe-area-inset-bottom));
      z-index:9999;
      box-shadow:0 -5px 25px #0008;
    }

    #gym-bottom-nav[hidden] {
      display:none !important;
    }

    #gym-bottom-nav button {
      position:relative;
      flex:1;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:5px;
      min-height:49px;
      background:transparent !important;
      border:none !important;
      box-shadow:none !important;
      color:#888 !important;
      margin:0 !important;
      padding:7px 0 !important;
      font-size:10px !important;
      font-weight:500;
      transition:color .2s,transform .2s;
    }

    #gym-bottom-nav button svg {
      width:23px;
      height:23px;
    }

    #gym-bottom-nav button.active {
      color:#ff681f !important;
    }

    #gym-bottom-nav button.active::before {
      content:'';
      position:absolute;
      top:-8px;
      width:28px;
      height:2px;
      border-radius:4px;
      background:#ff681f;
      box-shadow:0 0 10px #ff681f;
    }

    #gym-bottom-nav button.active svg {
      filter:drop-shadow(0 0 5px #ff681f55);
    }

    #gym-bottom-nav button:active {
      transform:scale(.92);
    }

    #gym-bottom-nav button:disabled {
      opacity:.3;
    }

    #app > section {
      scroll-margin-top:20px;
      scroll-margin-bottom:100px;
    }
  `;

  document.head.appendChild(css);

  const icons = {

    home:`<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-8h6v8"/>`,

    workout:`<path d="m6 7 11 11M4 9l5-5M15 20l5-5M2 7l5-5M17 22l5-5"/>`,

    trophy:`<path d="M8 3h8v7a4 4 0 0 1-8 0Z"/><path d="M8 5H4v3a4 4 0 0 0 4 4M16 5h4v3a4 4 0 0 1-4 4M12 14v6M8 21h8"/>`,

    chart:`<path d="M3 3v18h18M7 15l5-5 4 3 5-7M16 6h5v5"/>`,

    profile:`<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>`

  };

  const items = [
    {id:'home',label:'Início'},
    {id:'workout',label:'Check-in',
      match:/check.in de hoje|prescrição individual/i},
    {id:'trophy',label:'Ranking',
      match:/leaderboard|ranking/i},
    {id:'chart',label:'Evolução',
      match:/minha evolução|centro de performance/i},
    {id:'profile',label:'Perfil',
      match:/perfil e conquistas|meu perfil|perfil premium/i}
  ];

  const nav = document.createElement('nav');

  nav.id = 'gym-bottom-nav';
  nav.hidden = true;

  nav.setAttribute(
    'aria-label','Navegação principal'
  );

  document.body.appendChild(nav);

  function findPanel(item){

    if(!item.match) return null;

    return Array.from(root.children).find(panel=>{

      const heading = panel.querySelector(
        ':scope > h2, :scope > .gym-collapse-header'
      );

      return heading &&
        item.match.test(heading.textContent);

    });

  }

  function selectTab(id){

    nav.querySelectorAll('button').forEach(b=>{

      const active = b.dataset.tab === id;

      b.classList.toggle('active',active);

      if(active){
        b.setAttribute('aria-current','location');
      }else{
        b.removeAttribute('aria-current');
      }

    });

  }

  items.forEach(item=>{

    const b = document.createElement('button');

    b.type = 'button';
    b.dataset.tab = item.id;

    b.innerHTML = `
      <svg viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round">
        ${icons[item.id]}
      </svg>
      <span>${item.label}</span>
    `;

    b.onclick = ()=>{

      if(item.id === 'home'){

        selectTab(item.id);

        window.scrollTo({
          top:0,
          behavior:'smooth'
        });

        return;
      }

      const panel = findPanel(item);

      if(!panel) return;

      if(panel.classList.contains('gym-collapsed')){

        const toggle = panel.querySelector(
          '.gym-collapse-button'
        );

        if(toggle) toggle.click();

      }

      selectTab(item.id);

      requestAnimationFrame(()=>{

        panel.scrollIntoView({
          behavior:'smooth',
          block:'start'
        });

      });

    };

    nav.appendChild(b);

  });

  selectTab('home');

  function syncNav(){

    const recovery = Array.from(
      root.querySelectorAll('h2')
    ).some(h=>/definir senha/i.test(h.textContent));

    const visible = Boolean(user) && !recovery;

    nav.hidden = !visible;

    document.body.classList.toggle(
      'gym-nav-active',visible
    );

    items.forEach(item=>{

      const button = nav.querySelector(
        `[data-tab="${item.id}"]`
      );

      button.disabled = item.id !== 'home' &&
        !findPanel(item);

    });

    if(!visible) selectTab('home');

  }

  let scheduled = false;

  new MutationObserver(()=>{

    if(scheduled) return;

    scheduled = true;

    requestAnimationFrame(()=>{

      scheduled = false;
      syncNav();

    });

  }).observe(root,{
    childList:true,
    subtree:true
  });

  syncNav();

})();
// GYM RAT V5 - PREMIUM HEADER
(function(){

  if(document.getElementById('gym-premium-header')) return;

  const css = document.createElement('style');

  css.textContent = `
    #gym-premium-header {
      display:grid;
      grid-template-columns:44px minmax(0,1fr) 44px;
      align-items:center;
      gap:10px;
      width:100%;
      max-width:700px;
      margin:8px auto 18px;
      padding:8px 0 14px;
      border-bottom:1px solid #292929;
      box-sizing:border-box;
    }

    #gym-premium-header[hidden] {
      display:none !important;
    }

    body.gym-header-active > .gym-black-logo {
      display:none !important;
    }

    #gym-premium-header .gym-header-logo {
      display:block;
      width:100%;
      max-width:220px;
      margin:auto;
      object-fit:contain;
    }

    #gym-premium-header button {
      width:44px;
      height:44px;
      padding:0 !important;
      margin:0 !important;
      background:#080808 !important;
      border:1px solid #343434 !important;
      color:#ff681f !important;
      border-radius:50% !important;
      display:flex;
      align-items:center;
      justify-content:center;
      position:relative;
      box-shadow:none !important;
      transition:transform .2s;
    }

    #gym-premium-header button:active {
      transform:scale(.90);
    }

    #gym-premium-header .gym-header-avatar {
      border:1px solid #ff681f !important;
      box-shadow:0 0 10px #ff681f25 !important;
      overflow:hidden;
    }

    .gym-header-avatar img {
      width:100%;
      height:100%;
      object-fit:cover;
      border-radius:50%;
    }

    #gym-premium-header svg {
      width:22px;
      height:22px;
    }

    #gym-premium-header button:disabled {
      opacity:.4;
    }

    @media(max-width:380px){
      #gym-premium-header {
        grid-template-columns:40px minmax(0,1fr) 40px;
        gap:7px;
      }

      #gym-premium-header button {
        width:40px;
        height:40px;
      }
    }
  `;

  document.head.appendChild(css);

  const header = document.createElement('header');

  header.id = 'gym-premium-header';
  header.hidden = true;

  const avatar = document.createElement('button');

  avatar.type = 'button';
  avatar.className = 'gym-header-avatar';

  avatar.setAttribute(
    'aria-label','Abrir meu perfil'
  );

  const avatarIcon = `
    <svg viewBox="0 0 24 24"
      fill="none" stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round">
      <circle cx="12" cy="8" r="4"/>
      <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
    </svg>
  `;

  avatar.innerHTML = avatarIcon;

  const bell = document.createElement('button');

  bell.type = 'button';

  bell.setAttribute(
    'aria-label','Abrir notificações'
  );

  bell.innerHTML = `
    <svg viewBox="0 0 24 24"
      fill="none" stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round">
      <path d="M18 8a6 6 0 0 0-12 0
        c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
      <path d="M10 21h4"/>
    </svg>
  `;

  const controls = document.createElement('div'); controls.className='club-header-controls'; controls.append(avatar,bell); header.append(controls);

  root.before(header);

  function findHeaderPanel(pattern){

    return Array.from(root.children).find(panel=>{

      const h = panel.querySelector(
        ':scope > h2, :scope > .gym-collapse-header'
      );

      return h && pattern.test(h.textContent);

    });

  }

  const profilePattern =
    /perfil e conquistas|meu perfil|perfil premium/i;

  const notificationPattern =
    /central de notifica/i;

  function openHeaderPanel(pattern){

    const panel = findHeaderPanel(pattern);

    if(!panel) return;

    if(panel.classList.contains('gym-collapsed')){

      panel.querySelector(
        '.gym-collapse-button'
      )?.click();

    }

    requestAnimationFrame(()=>{

      panel.scrollIntoView({
        behavior:'smooth',
        block:'start'
      });

    });

  }

  avatar.onclick = ()=>{
    const old=document.getElementById('club-profile-menu');if(old){old.remove();return}
    const menu=document.createElement('div');menu.id='club-profile-menu';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Meu perfil');
    const title=document.createElement('strong');title.textContent=profile?.name||'Meu perfil';menu.append(title);
    const email=document.createElement('small');email.textContent=user?.email||'';menu.append(email);
    const action=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;menu.append(b)};
    action('Meu perfil e foto',async()=>{menu.remove();const go=document.querySelector('#gr6-switch button');if(go&&document.body.classList.contains('club-central-mode'))await go.onclick();openHeaderPanel(profilePattern)});
    action('Aparência',()=>{menu.remove();window.GymClubAppearance.open()});
    action('Alterar senha',async()=>{try{const {error}=await db.auth.resetPasswordForEmail(user.email,{redirectTo:location.origin+'/'});if(error)throw error;alert('Confira o e-mail cadastrado e abra o link mais recente para definir a nova senha.')}catch(e){alert(gcAuthError(e))}});
    action('Sair do aplicativo',async()=>{const {error}=await db.auth.signOut();if(error){alert(error.message);return}location.assign('/')});
    action('Fechar',()=>menu.remove());header.append(menu);
  };

  bell.onclick = ()=>{
    if(document.body.classList.contains('club-central-mode')){
      const frame=root.querySelector('iframe');
      try{const panel=frame?.contentDocument?.querySelector('.gc10-alerts');if(panel){panel.scrollIntoView({behavior:'smooth',block:'start'});return}}catch{}
      return;
    }
    openHeaderPanel(notificationPattern);
  };

  let avatarKey = null;
  let avatarExpires = 0;
  let avatarRequest = 0;

  async function updateHeaderAvatar(){

    const path = profile?.avatar_url;

    const key = user
      ? user.id + ':' + (path || '')
      : '';

    if(
      key === avatarKey &&
      Date.now() < avatarExpires
    ) return;

    avatarKey = key;
    avatarExpires = Date.now() + 3000000;

    const request = ++avatarRequest;

    avatar.innerHTML = avatarIcon;

    if(!user || !path) return;

    try{

      const {data,error} = await db.storage
        .from('avatars')
        .createSignedUrl(path,3600);

      if(request !== avatarRequest) return;

      if(error || !data?.signedUrl){
        avatarExpires = 0;
        return;
      }

      const img = document.createElement('img');

      img.alt = 'Foto do perfil';

      img.onload = ()=>{

        if(request !== avatarRequest) return;

        avatar.replaceChildren(img);

      };

      img.onerror = ()=>{

        if(request !== avatarRequest) return;

        avatar.innerHTML = avatarIcon;
        avatarExpires = 0;

      };

      img.src = data.signedUrl;

    }catch(error){

      console.warn('Avatar:',error);
      avatarExpires = 0;

    }

  }

  function syncHeader(){

    const recovery = Array.from(
      root.querySelectorAll('h2')
    ).some(h=>/definir senha/i.test(h.textContent));

    const visible = Boolean(user) && !recovery;

    header.hidden = !visible;

    document.body.classList.toggle(
      'gym-header-active',visible
    );

    avatar.disabled = !profile || (!document.body.classList.contains('club-central-mode') && !findHeaderPanel(profilePattern));

    bell.disabled = !profile || (!document.body.classList.contains('club-central-mode') && !findHeaderPanel(notificationPattern));

    if(!visible){

      avatarRequest++;
      avatarKey = null;
      avatar.innerHTML = avatarIcon;

      return;

    }

    updateHeaderAvatar();

  }

  let scheduled = false;

  new MutationObserver(()=>{

    if(scheduled) return;

    scheduled = true;

    requestAnimationFrame(()=>{

      scheduled = false;
      syncHeader();

    });

  }).observe(root,{
    childList:true,
    subtree:true
  });

  window.addEventListener('focus',syncHeader);

  syncHeader();

})();
// GYM RAT V5 - SMART NOTIFICATIONS
(function(){

  const css = document.createElement('style');

  css.textContent = `
    .gym-notification-card {
      display:flex !important;
      align-items:center;
      gap:12px;
      background:#090909 !important;
      border:1px solid #303030;
      border-radius:12px;
      padding:13px !important;
      margin:8px 0 !important;
      font-size:12px !important;
      line-height:1.5;
    }

    .gym-notification-card.unread {
      border-color:#ff681f55;
    }

    .gym-notification-icon {
      flex-shrink:0;
      width:32px;
      height:32px;
      display:flex;
      align-items:center;
      justify-content:center;
      border-radius:9px;
      background:#161616;
    }

    .gym-notification-icon svg {
      width:19px;
      height:19px;
    }

    .gym-notification-content {
      flex:1;
      min-width:0;
      overflow-wrap:anywhere;
    }

    .gym-notification-title {
      display:block;
      color:#eee !important;
      font-size:12px;
      margin-bottom:3px;
    }

    .gym-notification-description {
      color:#aaa;
      font-size:11px;
    }

    .gym-notification-dot {
      width:7px;
      height:7px;
      flex-shrink:0;
      border-radius:50%;
      background:#ff681f;
      box-shadow:0 0 7px #ff681f66;
    }

    .gym-notification-badge {
      position:absolute;
      top:-4px;
      right:-4px;
      min-width:18px;
      height:18px;
      padding:0 4px;
      box-sizing:border-box;
      border-radius:20px;
      background:#ff681f;
      color:white;
      font-size:10px;
      font-weight:700;
      display:flex;
      align-items:center;
      justify-content:center;
      border:2px solid #000;
      pointer-events:none;
    }

    .gym-notification-badge[hidden] {
      display:none !important;
    }

    .gym-read-all {
      display:block;
      width:100%;
      color:#ff681f !important;
      background:transparent !important;
      border:1px solid #ff681f44 !important;
      font-size:11px !important;
      margin:12px 0 0 !important;
    }
  `;

  document.head.appendChild(css);

  const icons = {

    announcement:`<path d="m3 9 18-5v16L3 15Z"/>
      <path d="m7 16 2 5h4l-2-4"/>`,

    approved:`<circle cx="12" cy="12" r="9"/>
      <path d="m8 12 3 3 5-6"/>`,

    returned:`<circle cx="12" cy="12" r="9"/>
      <path d="M12 7v6M12 17h.01"/>`,

    pending:`<circle cx="12" cy="12" r="9"/>
      <path d="M12 7v5l3 2"/>`,

    season:`<path d="m13 2-9 12h7l-1 8 10-12h-7Z"/>`

  };

  function getPanel(){

    return Array.from(root.children).find(p=>{

      const h = p.querySelector(
        ':scope > h2, :scope > .gym-collapse-header'
      );

      return h &&
        /central de notifica/i.test(h.textContent);

    });

  }

  function storageKey(){

    return 'gym-notifications-read:' + user.id;

  }

  function getRead(){

    try{

      return new Set(
        JSON.parse(
          localStorage.getItem(storageKey()) || '[]'
        )
      );

    }catch{

      return new Set();

    }

  }

  function saveRead(read){

    try{

      localStorage.setItem(
        storageKey(),
        JSON.stringify(Array.from(read).slice(-500))
      );

    }catch(error){

      console.warn(error);

    }

  }

  function classify(text){

    if(/📣/.test(text)) return {
      title:'Comunicado do treinador',
      icon:'announcement',
      color:'#ff681f'
    };

    if(/aprovado/i.test(text)) return {
      title:'Check-in aprovado',
      icon:'approved',
      color:'#46c98a'
    };

    if(/devolvido/i.test(text)) return {
      title:'Check-in devolvido',
      icon:'returned',
      color:'#ff5656'
    };

    if(/pendente/i.test(text)) return {
      title:'Aguardando validação',
      icon:'pending',
      color:'#ffb34d'
    };

    if(/registre/i.test(text)) return {
      title:'Lembrete diário',
      icon:'pending',
      color:'#ffb34d'
    };

    return {
      title:'Temporada',
      icon:'season',
      color:'#ff681f'
    };

  }

  function notificationId(text){

    const daily = /registre/i.test(text);

    const date = daily
      ? new Intl.DateTimeFormat('en-CA',{
          timeZone:'America/Sao_Paulo',
          year:'numeric',
          month:'2-digit',
          day:'2-digit'
        }).format(new Date())
      : '';

    return date + ':' + text;

  }

  function updateBadge(count){

    const bell = document.querySelector(
      '#gym-premium-header button[aria-label="Abrir notificações"]'
    );

    if(!bell) return;

    let badge = bell.querySelector(
      '.gym-notification-badge'
    );

    if(!badge){

      badge = document.createElement('span');

      badge.className =
        'gym-notification-badge';

      bell.appendChild(badge);

    }

    const value = count > 99
      ? '99+'
      : String(count);

    if(badge.textContent !== value){
      badge.textContent = value;
    }

    badge.hidden = count === 0;

  }

  function decorateNotifications(){

    if(!user){

      updateBadge(0);
      return;

    }

    const panel = getPanel();

    if(!panel){

      updateBadge(0);
      return;

    }

    const read = getRead();

    const messages = Array.from(
      panel.querySelectorAll(':scope > p')
    );

    messages.forEach(p=>{

      if(p.dataset.gymNotification) return;

      const text = p.textContent.trim();

      if(!text) return;

      const info = classify(text);

      p.dataset.gymNotification =
        notificationId(text);

      p.classList.add(
        'gym-notification-card'
      );

      p.replaceChildren();

      const icon = document.createElement('span');

      icon.className =
        'gym-notification-icon';

      icon.style.color = info.color;

      icon.innerHTML = `
        <svg viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round">
          ${icons[info.icon]}
        </svg>
      `;

      const content = document.createElement('span');

      content.className =
        'gym-notification-content';

      const title = document.createElement('strong');

      title.className =
        'gym-notification-title';

      title.textContent = info.title;

      const description =
        document.createElement('span');

      description.className =
        'gym-notification-description';

      description.textContent = text;

      content.append(title,description);

      p.append(icon,content);

    });

    let count = 0;

    messages.forEach(p=>{

      const id = p.dataset.gymNotification;

      if(!id) return;

      const unread = !read.has(id);

      p.classList.toggle('unread',unread);

      let dot = p.querySelector(
        '.gym-notification-dot'
      );

      if(unread){

        count++;

        if(!dot){

          dot = document.createElement('span');

          dot.className =
            'gym-notification-dot';

          p.appendChild(dot);

        }

      }else{

        dot?.remove();

      }

    });

    let mark = panel.querySelector(
      '.gym-read-all'
    );

    if(!mark){

      mark = document.createElement('button');

      mark.type = 'button';
      mark.className = 'gym-read-all';

      mark.textContent =
        'Marcar todas como lidas';

      mark.onclick = ()=>{

        const currentRead = getRead();

        panel.querySelectorAll(
          '[data-gym-notification]'
        ).forEach(p=>{

          currentRead.add(
            p.dataset.gymNotification
          );

        });

        saveRead(currentRead);

        decorateNotifications();

      };

      panel.appendChild(mark);

    }

    mark.disabled = count === 0;

    updateBadge(count);

  }

  let scheduled = false;

  new MutationObserver(()=>{

    if(scheduled) return;

    scheduled = true;

    requestAnimationFrame(()=>{

      scheduled = false;

      decorateNotifications();

    });

  }).observe(root,{
    childList:true,
    subtree:true
  });

  window.addEventListener(
    'focus',decorateNotifications
  );

  decorateNotifications();

})();
// GYM RAT V5 - MOTION EXPERIENCE
(function(){

  if(document.getElementById('gym-motion-style')) return;

  const css = document.createElement('style');

  css.id = 'gym-motion-style';

  css.textContent = `

    @keyframes gymMotionRise {
      from {
        opacity:0;
        transform:translateY(10px);
      }
      to {
        opacity:1;
        transform:translateY(0);
      }
    }

    @keyframes gymMotionLogo {
      from {
        opacity:0;
        transform:scale(.96);
      }
      to {
        opacity:1;
        transform:scale(1);
      }
    }

    @keyframes gymMotionBadge {
      0% {transform:scale(.65)}
      65% {transform:scale(1.15)}
      100% {transform:scale(1)}
    }

    @keyframes gymMotionLoading {
      0%,100% {opacity:.65}
      50% {opacity:1}
    }

    .gym-motion-enter {
      animation:gymMotionRise .32s ease-out both;
    }

    .gym-black-logo,
    .gym-header-logo {
      animation:gymMotionLogo .45s ease-out both;
    }

    #app > section {
      transition:
        border-color .25s ease,
        box-shadow .25s ease,
        background-color .25s ease !important;
    }

    #app button,
    #gym-bottom-nav button,
    #gym-premium-header button {
      transition:
        transform .15s ease,
        background-color .2s ease,
        border-color .2s ease,
        box-shadow .2s ease,
        color .2s ease !important;

      -webkit-tap-highlight-color:transparent;
      touch-action:manipulation;
    }

    #app button:active:not(:disabled),
    #gym-bottom-nav button:active:not(:disabled),
    #gym-premium-header button:active:not(:disabled) {
      transform:scale(.96);
    }

    #app button:disabled {
      cursor:not-allowed;
    }

    #app button.gym-motion-busy:disabled {
      animation:gymMotionLoading 1s ease-in-out infinite;
    }

    #app input,
    #app textarea,
    #app select {
      transition:
        border-color .2s ease,
        box-shadow .2s ease;
    }

    #app input:focus,
    #app textarea:focus,
    #app select:focus {
      border-color:#ff681f !important;
      box-shadow:0 0 9px #ff681f22;
    }

    .gym-collapse-button svg {
      transition:transform .25s ease;
    }

    .gym-motion-content {
      animation:gymMotionRise .25s ease-out both;
    }

    .gym-motion-badge {
      animation:gymMotionBadge .3s ease-out;
    }

    #gym-bottom-nav button.active svg {
      filter:drop-shadow(0 0 6px #ff681f66);
    }

    @media(hover:hover){

      #app button:hover:not(:disabled) {
        border-color:#ff681f !important;
        filter:brightness(1.1);
      }

      #gym-premium-header button:hover {
        border-color:#ff681f !important;
      }

    }

    @media(prefers-reduced-motion:reduce){

      .gym-motion-enter,
      .gym-motion-content,
      .gym-motion-badge,
      .gym-black-logo,
      .gym-header-logo,
      .gym-motion-busy {
        animation:none !important;
      }

      #app *,
      #gym-bottom-nav *,
      #gym-premium-header * {
        transition:none !important;
      }

    }

  `;

  document.head.appendChild(css);

  const animated = new WeakSet();

  function animatePanels(){

    const panels = Array.from(root.children)
      .filter(p=>p.tagName === 'SECTION');

    panels.forEach((panel,index)=>{

      if(animated.has(panel)) return;

      animated.add(panel);

      panel.style.animationDelay =
        Math.min(index * 35,180) + 'ms';

      panel.classList.add('gym-motion-enter');

      setTimeout(()=>{

        panel.classList.remove('gym-motion-enter');
        panel.style.animationDelay = '';

      },600);

    });

  }

  const panelStates = new WeakMap();

  function animateExpansion(panel){

    const collapsed = panel.classList.contains(
      'gym-collapsed'
    );

    const previous = panelStates.get(panel);

    panelStates.set(panel,collapsed);

    if(previous !== true || collapsed) return;

    Array.from(panel.children)
      .filter(child=>
        !child.classList.contains(
          'gym-collapse-header'
        )
      )
      .forEach(child=>{

        child.classList.add('gym-motion-content');

        setTimeout(()=>{

          child.classList.remove(
            'gym-motion-content'
          );

        },300);

      });

  }

  const observer = new MutationObserver(records=>{

    let refresh = false;

    records.forEach(record=>{

      if(record.type === 'childList'){
        refresh = true;
      }

      if(
        record.type === 'attributes' &&
        record.attributeName === 'class' &&
        record.target.tagName === 'SECTION'
      ){

        animateExpansion(record.target);

      }

      if(
        record.type === 'attributes' &&
        record.attributeName === 'disabled' &&
        record.target.tagName === 'BUTTON'
      ){

        const b = record.target;

        if(b.disabled && b.dataset.gymPressed){

          b.classList.add('gym-motion-busy');

        }else{

          b.classList.remove('gym-motion-busy');

        }

      }

    });

    if(refresh){

      animatePanels();

      Array.from(root.children)
        .filter(p=>p.tagName === 'SECTION')
        .forEach(p=>{

          if(!panelStates.has(p)){

            panelStates.set(
              p,p.classList.contains('gym-collapsed')
            );

          }

        });

    }

  });

  observer.observe(root,{
    childList:true,
    subtree:true,
    attributes:true,
    attributeFilter:['class','disabled']
  });

  root.addEventListener('click',event=>{

    const button = event.target.closest('button');

    if(!button) return;

    button.dataset.gymPressed = '1';

    setTimeout(()=>{

      delete button.dataset.gymPressed;

      button.classList.remove('gym-motion-busy');

    },15000);

  },true);

  let lastBadge = '';

  function animateBadge(){

    const badge = document.querySelector(
      '.gym-notification-badge'
    );

    if(!badge) return;

    const value = badge.textContent;

    if(value === lastBadge) return;

    lastBadge = value;

    if(badge.hidden) return;

    badge.classList.remove('gym-motion-badge');

    void badge.offsetWidth;

    badge.classList.add('gym-motion-badge');

  }

  const header = document.getElementById(
    'gym-premium-header'
  );

  if(header){

    new MutationObserver(animateBadge)
      .observe(header,{
        childList:true,
        subtree:true,
        characterData:true
      });

  }

  animatePanels();

  Array.from(root.children)
    .filter(p=>p.tagName === 'SECTION')
    .forEach(p=>panelStates.set(
      p,p.classList.contains('gym-collapsed')
    ));

  animateBadge();

})();
// GYM RAT V5 - MOBILE EXPERIENCE
(function(){

  if(document.getElementById('gym-mobile-style')) return;

  let viewport = document.querySelector(
    'meta[name="viewport"]'
  );

  if(!viewport){

    viewport = document.createElement('meta');
    viewport.name = 'viewport';
    document.head.appendChild(viewport);

  }

  viewport.content =
    'width=device-width, initial-scale=1, viewport-fit=cover';

  const css = document.createElement('style');

  css.id = 'gym-mobile-style';

  css.textContent = `

    html {
      width:100%;
      -webkit-text-size-adjust:100%;
      scroll-padding-top:16px;
      scroll-padding-bottom:100px;
    }

    body {
      box-sizing:border-box;
      width:100%;
      margin-left:auto !important;
      margin-right:auto !important;
    }

    #app {
      width:100%;
      min-width:0;
      box-sizing:border-box;
    }

    #app > section {
      min-width:0;
      max-width:100%;
      box-sizing:border-box;
      overflow-wrap:anywhere;
    }

    #app img,
    #app video {
      max-width:100%;
    }

    #app canvas {
      max-width:100%;
    }

    #app input,
    #app select,
    #app textarea {
      max-width:100%;
      min-width:0;
      box-sizing:border-box;
    }

    #app progress {
      max-width:100%;
    }

    #app table {
      display:block;
      max-width:100%;
      overflow-x:auto;
    }

    #app button {
      touch-action:manipulation;
    }

    @media(max-width:600px){

      body {
        padding-left:12px !important;
        padding-right:12px !important;
        padding-top:max(
          12px,env(safe-area-inset-top)
        ) !important;
      }

      body.gym-nav-active {
        padding-bottom:calc(
          90px + env(safe-area-inset-bottom)
        ) !important;
      }

      #app > section {
        margin-top:10px !important;
        margin-bottom:10px !important;
      }

      #app > .gym-premium-panel {
        border-radius:14px !important;
      }

      #app .gym-collapse-header {
        min-height:48px;
        box-sizing:border-box;
        gap:9px;
      }

      #app .gym-collapse-button {
        min-width:36px;
        min-height:44px;
        flex-shrink:0;
      }

      #app input:not([type="checkbox"])
      :not([type="radio"]) {
        font-size:16px;
      }

      #app input:not([type="checkbox"]):not([type="radio"]),
      #app select,
      #app textarea {
        font-size:16px !important;
        min-height:46px;
      }

      #app textarea {
        min-height:90px;
        resize:vertical;
      }

      #app button:not(.gym-collapse-button) {
        min-height:44px;
      }

      #app p {
        line-height:1.5;
      }

      #gym-bottom-nav {
        padding-left:max(
          4px,env(safe-area-inset-left)
        );

        padding-right:max(
          4px,env(safe-area-inset-right)
        );
      }

      #gym-bottom-nav button {
        min-width:0;
        min-height:50px;
      }

      #gym-premium-header {
        margin-top:4px;
        margin-bottom:14px;
      }

      .gym-notification-card {
        padding:11px !important;
        gap:9px;
      }

    }

    @media(max-width:360px){

      body {
        padding-left:9px !important;
        padding-right:9px !important;
      }

      #gym-bottom-nav button {
        font-size:9px !important;
      }

      #gym-bottom-nav button svg {
        width:21px;
        height:21px;
      }

      #app .gym-collapse-header {
        font-size:14px !important;
      }

    }

    body.gym-keyboard-open #gym-bottom-nav {
      display:none !important;
    }

    body.gym-keyboard-open {
      padding-bottom:24px !important;
    }

  `;

  document.head.appendChild(css);

  function keyboardCheck(){

    const active = document.activeElement;

    const editing = active && (
      active.matches(
        'textarea,input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"])'
      )
      || active.isContentEditable
    );

    const vv = window.visualViewport;

    const keyboardVisible = vv
      ? window.innerHeight - vv.height > 130
      : Boolean(editing);

    const mobile = window.innerWidth <= 768;

    document.body.classList.toggle(
      'gym-keyboard-open',
      Boolean(editing && keyboardVisible && mobile)
    );

  }

  document.addEventListener(
    'focusin',()=>{

      setTimeout(keyboardCheck,250);
      setTimeout(keyboardCheck,500);

    }
  );

  document.addEventListener(
    'focusout',()=>{

      setTimeout(keyboardCheck,250);

    }
  );

  if(window.visualViewport){

    window.visualViewport.addEventListener(
      'resize',keyboardCheck
    );

  }

  window.addEventListener(
    'resize',keyboardCheck
  );

  keyboardCheck();

})();
// GYM RAT V5 - PWA INSTALLATION
(function(){

  if('serviceWorker' in navigator){
    navigator.serviceWorker
      .register('/sw.js')
      .catch(error=>console.warn('PWA:',error));
  }

  let deferredPrompt = null;

  window.addEventListener('beforeinstallprompt',event=>{

    event.preventDefault();
    deferredPrompt = event;

    if(document.getElementById('gym-install')) return;

    const button = document.createElement('button');

    button.id = 'gym-install';
    button.textContent = 'Baixe o Gym Club';

    button.style.cssText = `
      position:fixed;
      bottom:100px;
      left:50%;
      transform:translateX(-50%);
      width:85%;
      max-width:320px;
      background:#783f49;
      color:white;
      border:1px solid #783f49;
      border-radius:12px;
      padding:15px;
      font-size:12px;
      font-weight:700;
      box-shadow:0 4px 16px #783f4933;
      z-index:99999;
    `;

    button.onclick = async()=>{

      if(!deferredPrompt) return;

      const prompt = deferredPrompt;
      deferredPrompt = null;
      button.disabled = true;

      try{
        await prompt.prompt();
        await prompt.userChoice;
      }finally{
        button.remove();
      }

    };

    document.body.appendChild(button);

  });

  window.addEventListener('appinstalled',()=>{

    deferredPrompt = null;
    document.getElementById('gym-install')?.remove();

  });

})();
// GYM RAT V5.1 - CADASTRO INTELIGENTE

(function(){

  const originalStart = start;

  function registrationForm(panel, logged){

    const form = el('div',undefined,panel);

    form.id = 'gym-registration-form';

    el('h2','Crie sua conta',form);

    const name = field(form,'text','Nome completo');
    const phone = field(form,'tel','WhatsApp');

    name.maxLength = 120;
    phone.maxLength = 30;

    if(logged){

      btn(form,'SOLICITAR CADASTRO',async()=>{

        await run(db.rpc('gym_request_registration',{
          p_name:name.value,
          p_whatsapp:phone.value
        }));

        await start();

      });

      return;

    }

    const email = field(form,'email','E-mail');
    email.autocomplete='email';email.required=true;email.setAttribute('aria-label','E-mail');
    const password = field(form,'password','Criar senha');
    const confirm = field(form,'password','Confirmar senha');
    for(const f of [password,confirm]){f.autocomplete='new-password';f.required=true;f.minLength=8;f.setAttribute('aria-label',f.placeholder)}

    btn(form,'Cadastrar-se',async()=>{

      if(name.value.trim().length < 3){
        throw Error('Informe seu nome completo');
      }

      if(!email.value.trim()||!email.checkValidity()){
        throw Error('Informe um e-mail válido');
      }

      if(password.value.length < 8){
        throw Error('Use pelo menos 8 caracteres na senha');
      }

      if(password.value !== confirm.value){
        throw Error('As senhas nao coincidem');
      }

      const data = await run(db.auth.signUp({
        email:email.value.trim(),
        password:password.value,
        options:{
          emailRedirectTo:location.origin,
          data:{
            gym_name:name.value.trim(),
            gym_whatsapp:phone.value.trim()
          }
        }
      }));

      if(data.session){
        await start();
      }else{
        alert('Confira seu e-mail para confirmar a conta. Depois entre no aplicativo.');
        await start();
      }

    });

    btn(form,'VOLTAR AO LOGIN',async()=>{
      await start();
    });

  }

  start = async function(){

    if(gcRecoveryMode||gcAuthCallbackError){await gcRecoveryScreen();return;}
    await originalStart();
    if(gcRecoveryMode||gcAuthCallbackError){await gcRecoveryScreen();return;}

    if(!user){

      const panel = root.querySelector('section');

      if(!panel) return;

      const register = btn(
        panel,
        'Cadastrar-se',
        async()=>{

          panel.replaceChildren();

          registrationForm(panel,false);

        }
      );

      register.dataset.gcRegister='true';
      register.style.cssText = `
        width:100%;
        background:transparent;
        color:#ff681f;
        border:1px solid #ff681f;
        border-radius:12px;
        padding:14px;
        font-weight:700;
      `;

      if(new URLSearchParams(location.search).get('cadastro')==='1'){
        const url=new globalThis.URL(location.href);url.searchParams.delete('cadastro');history.replaceState(null,'',url.pathname+url.search+url.hash);register.click();
      }
      return;

    }

    if(profile) return;

    let request = await run(
      db.from('registration_requests')
        .select('*')
        .eq('id',user.id)
        .maybeSingle()
    );

    const metadata = user.user_metadata || {};

    if(!request && metadata.gym_name && user.email_confirmed_at){

      await run(db.rpc('gym_request_registration',{
        p_name:metadata.gym_name,
        p_whatsapp:metadata.gym_whatsapp || ''
      }));

      request = await run(
        db.from('registration_requests')
          .select('*')
          .eq('id',user.id)
          .maybeSingle()
      );

    }

    root.replaceChildren();

    const panel = section('Cadastro Gym Club');root.dataset.gcReady='registration';

    if(!request){

      registrationForm(panel,true);

    }else if(request.status === 'pending'){

      el('h2','Cadastro em análise',panel);

      el('p','Ola, '+request.name+'!',panel);

      el('p','Seu cadastro foi recebido. Após a aprovação do treinador, entre no Gym Club e responda à anamnese na Central.',panel);

      btn(panel,'VERIFICAR APROVACAO',start);

    }else if(request.status === 'rejected'){

      el('h2','CADASTRO NAO APROVADO',panel);

      el('p','Entre em contato com seu treinador.',panel);

    }else{

      el('p','Atualize para acessar seu perfil.',panel);

      btn(panel,'ATUALIZAR',start);

    }

    btn(panel,'SAIR',async()=>{
      await db.auth.signOut();
      await start();
    });

  };

  const loadAccess=start;
  start=singleFlight(async()=>{
    try{await loadAccess()}catch(error){
      // Preserve the existing auth session on transient profile/startup failures.
      user=null;profile=null;root.replaceChildren();
      document.body.classList.remove('club-central-mode','club-challenge-mode','gym-recovery-mode');
      const panel=section('Não foi possível abrir o Gym Club');
      const message=el('p',error instanceof SessionUnavailableError?error.message:'Confira sua conexão e tente novamente para carregar seu acesso.',panel);message.setAttribute('role','status');
      btn(panel,'Tentar novamente',start);root.dataset.gcReady='error';
    }
  });
  start();

})();
// GYM RAT V5.1 - CENTRAL DE APROVACAO

(function(){

  const originalAdmin = admin;

  admin = async function(){

    await originalAdmin();

    if(!profile?.coach) return;

    const panel = section('Cadastro de atletas');

    const requests = await run(
      db.from('registration_requests')
        .select('*')
        .order('created_at',{ascending:false})
    );

    const pending = requests.filter(
      r=>r.status === 'pending'
    );

    el('p',pending.length+' solicitacoes pendentes',panel);

    if(!pending.length){
      el('p','Nenhuma nova solicitacao.',panel);
    }

    for(const request of pending){

      const card = el('div',undefined,panel);

      card.style.cssText = `
        background:#080808;
        border:1px solid #ff681f;
        border-radius:14px;
        padding:16px;
        margin:12px 0;
      `;

      el('h3',request.name,card);
      el('p',request.email,card);
      el('p','WhatsApp: '+(request.whatsapp || 'Nao informado'),card);

      el('small','AGUARDANDO APROVACAO',card);

      const typeLabel=el('label','Modalidade de atendimento',card);
      const modality=el('select',undefined,typeLabel);
      modality.style.cssText='display:block;width:100%;padding:12px;color:white;background:#572737;border:1px solid #b67a89;border-radius:10px;margin:8px 0';
      for(const [value,label] of [['','Escolha a modalidade'],['personal','Personal'],['consultoria','Consultoria']]){
        el('option',label,modality).value=value;
      }
      const actions = el('div',undefined,card);

      const approve = btn(
        actions,
        'APROVAR ATLETA',
        async()=>{

          if(!modality.value)throw Error('Escolha Personal ou Consultoria.');
          if(!confirm('Aprovar '+request.name+' em '+modality.selectedOptions[0].textContent+'?')) return;

          await run(db.rpc('gc_approve',{
            p_id:request.id,
            p_modality:modality.value
          }));

          alert('Atleta aprovada com sucesso!');

          await home();

        }
      );

      approve.style.background = '#167744';

      const reject = btn(
        actions,
        'RECUSAR',
        async()=>{

          if(!confirm('Recusar '+request.name+'?')) return;

          await run(db.rpc('gym_review_registration',{
            p_id:request.id,
            p_approve:false
          }));

          await home();

        }
      );

      reject.style.background = '#912b2b';

    }

    const history = el('details',undefined,panel);

    el('summary','Historico de cadastros',history);

    for(const request of requests.filter(
      r=>r.status !== 'pending'
    )){

      el('p',
        request.name+' - '+
        (request.status === 'approved'
          ? 'APROVADA'
          : 'RECUSADA'),
        history
      );

    }

  };

})();
// GYM RAT V5.2 - SMART LOGIN

(function(){

  const css = document.createElement('style');

  css.textContent = `
    .gym-auth-tabs {
      display:flex;
      gap:5px;
      padding:4px;
      background:#101010;
      border:1px solid #292929;
      border-radius:14px;
      margin-bottom:20px;
    }

    .gym-auth-tabs button {
      flex:1;
      width:50% !important;
      margin:0 !important;
      padding:13px 5px !important;
      border:0 !important;
      border-radius:10px !important;
      background:transparent !important;
      color:#888 !important;
      box-shadow:none !important;
      font-size:13px !important;
      font-weight:700 !important;
    }

    .gym-auth-tabs button.active {
      background:#ff681f !important;
      color:#fff !important;
    }

    .gym-auth-recovery {
      background:transparent !important;
      border:0 !important;
      color:#ff681f !important;
      box-shadow:none !important;
      font-size:12px !important;
      text-align:right !important;
    }

    #gym-registration-form {
      display:flex;
      flex-direction:column;
      gap:10px;
    }

    #gym-registration-form h2 {
      font-size:20px;
      text-align:center;
    }
  `;

  document.head.appendChild(css);

  function smartLogin(){

    if(user) return;

    const panel = root.querySelector('section');

    if(!panel) return;

    const registration = panel.querySelector(
      '#gym-registration-form'
    );

    const buttons = Array.from(
      panel.querySelectorAll('button')
    );

    const register = buttons.find(b=>
      b.dataset.gcRegister==='true'
    );

    const back = buttons.find(b=>
      b.textContent.trim() === 'VOLTAR AO LOGIN'
    );

    if(!registration && !register) return;

    if(panel.querySelector('.gym-auth-tabs')) return;

    const tabs = document.createElement('div');

    tabs.className = 'gym-auth-tabs';

    const loginTab = document.createElement('button');

    loginTab.textContent = 'Entrar';
    loginTab.type = 'button';

    const registerTab = document.createElement('button');

    registerTab.textContent = 'Cadastrar-se';
    registerTab.type = 'button';

    tabs.append(loginTab,registerTab);

    panel.prepend(tabs);

    if(registration){

      registerTab.classList.add('active');

      loginTab.onclick = ()=>back?.click();

      if(back) back.style.display = 'none';

      const heading = registration.querySelector('h2');

      if(heading){
        heading.textContent = 'Crie sua conta';
        heading.dataset.neonReady = '1';
      }

      const passwords = registration.querySelectorAll(
        'input[type="password"]'
      );

      if(passwords[0]){
        passwords[0].placeholder = 'Criar senha';
        passwords[0].autocomplete = 'new-password';
      }

      if(passwords[1]){
        passwords[1].placeholder = 'Confirmar senha';
        passwords[1].autocomplete = 'new-password';
      }

    }else{

      loginTab.classList.add('active');

      registerTab.onclick = ()=>register.click();

      register.style.display = 'none';

      const recovery = buttons.find(b=>
        /recuperar senha|esqueci minha senha/i.test(b.textContent)
      );

      const enter = buttons.find(b=>
        /^entrar$/i.test(
          b.textContent.trim()
        )
      );

      if(recovery){

        recovery.textContent = 'Esqueci minha senha';

        recovery.classList.add('gym-auth-recovery');

        if(enter) enter.before(recovery);

      }

    }

  }

  let scheduled = false;

  new MutationObserver(()=>{

    if(scheduled) return;

    scheduled = true;

    requestAnimationFrame(()=>{

      scheduled = false;

      smartLogin();

    });

  }).observe(root,{
    childList:true,
    subtree:true
  });

  smartLogin();

})();
// GYM RAT V5 - METAS COLETIVAS MULTIPLAS

(function(){

  const previousAdmin = admin;

  admin = async function(){

    await previousAdmin();

    if(!profile?.coach) return;

    const s = section('Metas coletivas');

    el('p','Prescrição coletiva em massa',s);

    const t = field(s,'number','Quantidade');

    t.min = 1;
    t.max = 30;
    t.value = 30;

    function multi(title,items){

      el('h3',title,s);

      const selected = new Set();
      const controls = [];

      const area = document.createElement('div');

      area.style.cssText =
        'display:grid;grid-template-columns:'+
        'repeat(2,minmax(0,1fr));gap:8px;'+
        'margin:10px 0;';

      s.appendChild(area);

      function refresh(){

        controls.forEach(({button,value})=>{

          const active = selected.has(value);

          button.style.background =
            active ? '#35190d' : '#111';

          button.style.borderColor =
            active ? '#ff591f' : '#444';

          button.style.color =
            active ? '#ff591f' : '#fff';

          button.textContent =
            (active ? '✓ ' : '○ ') + value;

        });

      }

      items.forEach(value=>{

        const button =
          document.createElement('button');

        button.type = 'button';

        button.style.cssText =
          'padding:12px 6px;border:1px solid;'+
          'border-radius:8px;font-size:13px;'+
          'cursor:pointer;';

        button.onclick = ()=>{

          if(selected.has(value)){
            selected.delete(value);
          }else{
            selected.add(value);
          }

          refresh();

        };

        controls.push({button,value});

        area.appendChild(button);

      });

      const all =
        document.createElement('button');

      all.type = 'button';

      all.textContent = 'Selecionar / limpar todas';

      all.style.cssText =
        'width:100%;padding:10px;'+
        'background:#171717;color:#ff591f;'+
        'border:1px solid #ff591f;'+
        'border-radius:8px;';

      all.onclick = ()=>{

        if(selected.size === items.length){

          selected.clear();

        }else{

          items.forEach(x=>selected.add(x));

        }

        refresh();

      };

      s.appendChild(all);

      refresh();

      return selected;

    }

    const phases = multi(
      'Selecionar fases',
      ['Fase 1','Fase 2','Fase 3']
    );

    const activities = multi(
      'Selecionar atividades',
      [
        'Musculação',
        'Cardio',
        'Alimentação',
        'Hidratação',
        'Recuperação',
        'Check-in',
        'Missão especial'
      ]
    );

    el('h3','Modo de aplicação',s);

    const mode = select(s,[
      ['preserve','Preservar metas existentes'],
      ['replace','Substituir metas selecionadas']
    ]);

    let saving = false;

    btn(s,'SALVAR METAS COLETIVAS',async()=>{

      if(saving) return;

      const target = Number(t.value);

      if(!Number.isInteger(target)
        || target < 1 || target > 30){

        alert('Informe uma meta de 1 a 30.');
        return;

      }

      if(!phases.size || !activities.size){

        alert('Selecione fases e atividades.');
        return;

      }

      const collective = [];

      for(const phaseName of phases){

        const phase = Number(
          phaseName.replace('Fase ','')
        );

        for(const kind of activities){

          collective.push({
            phase,
            kind,
            target
          });

        }

      }

      if(!confirm(
        'Salvar '+collective.length+
        ' metas coletivas de '+target+
        ' registros cada?'+
        (mode.value === 'replace'
          ? '\nA pontuação atual poderá mudar.'
          : '')
      )) return;

      saving = true;

      try{

        const people = await run(
          db.from('profiles')
            .select('id,gc_challenge_members!inner(active)')
            .eq('coach',false).eq('gc_challenge_members.active',true)
        );

        const rows = [];

        for(const p of people){

          for(const g of collective){

            rows.push({
              athlete:p.id,
              phase:g.phase,
              kind:g.kind,
              target:g.target
            });

          }

        }

        await run(
          db.from('collective_goals')
            .upsert(collective,{
              onConflict:'phase,kind'
            })
        );

        if(rows.length){

          await run(
            db.from('goals').upsert(rows,{
              onConflict:'athlete,phase,kind',
              ignoreDuplicates:
                mode.value === 'preserve'
            })
          );

        }

        alert(
          collective.length+
          ' metas coletivas salvas!'
        );

        await home();

      }catch(error){

        alert(
          'Erro ao salvar: '+
          (error.message || String(error))
        );

      }finally{

        saving = false;

      }

    });

    el('h3','Metas cadastradas',s);

    const goals = await run(
      db.from('collective_goals')
        .select('*')
        .order('phase')
        .order('kind')
    );

    for(const g of goals){

      el('p',
        'Fase '+g.phase+' · '+
        g.kind+' · '+g.target+' registros',
        s
      );

    }

  };

})();

/* V6: unified authenticated navigation; training preview remains local. */
(function(){
 const previousHome=home;
 home=async function(){
   if(!user||!profile)return;
   window.GymClubAppearance?.setAccount(user.id);
   document.body.classList.toggle('gc-student-shell',!profile.coach);
   const wantsChallenge=new URLSearchParams(location.search).get('module')==='challenge';
   if(wantsChallenge){const {data:allowed,error}=await db.rpc('gc_challenge_access');if(error||allowed!==true){document.body.classList.remove('club-central-mode','club-challenge-mode');root.replaceChildren();const panel=section('Gym Rat Challenge');el('p',error?'Não foi possível verificar sua participação.':'O desafio é uma função do Gym Club. Sua participação precisa ser liberada pelo treinador.',panel);btn(panel,'Voltar à Central',async()=>{history.replaceState(null,'','/');await home()});root.dataset.gcReady='challenge-restricted';return;}}
   delete root.dataset.gcReady;
   document.body.classList.toggle('club-central-mode',!wantsChallenge);
   document.body.classList.toggle('club-challenge-mode',wantsChallenge);
   if(wantsChallenge){await previousHome()}else{root.replaceChildren()}
   if(root.querySelector('#gr6-switch'))return;
   const nav=document.createElement('div');nav.id='gr6-switch';
   nav.style.cssText='display:flex;gap:8px;margin:12px 0;flex-wrap:wrap';
   const challenge=document.createElement('button'),training=document.createElement('button');
   challenge.textContent='Gym Rats Challenge';training.textContent='← Voltar à Central';
   nav.append(challenge,training);root.prepend(nav);
   const frame=document.createElement('iframe');frame.title='Gym Club';frame.setAttribute('allow','web-share; fullscreen; picture-in-picture');frame.allowFullscreen=true;frame.style.cssText='width:100%;height:80vh;border:0;border-radius:14px;display:none';
   nav.after(frame);
   // The inner fixed navigation must fit in the actual visible viewport.
   let frameObserver, resizeQueued=false;
   function fitFrame(){
     if(resizeQueued)return;resizeQueued=true;
     requestAnimationFrame(()=>{resizeQueued=false;
       if(!frame.isConnected||frame.style.display==='none')return;
       frame.style.removeProperty('--gc-frame-height');
     });
   }
   window.addEventListener('resize',fitFrame);
   window.visualViewport?.addEventListener('resize',fitFrame);
   if(window.ResizeObserver){frameObserver=new ResizeObserver(fitFrame);frameObserver.observe(document.body);frameObserver.observe(root)}
   const cleanFrame=new MutationObserver(()=>{if(!frame.isConnected){frameObserver?.disconnect();cleanFrame.disconnect();window.removeEventListener('resize',fitFrame);window.visualViewport?.removeEventListener('resize',fitFrame)}});
   cleanFrame.observe(root,{childList:true});
   frame.addEventListener('load',fitFrame);
   const onCentralReady=event=>{
     if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='gc-central-ready'||!frame.isConnected)return;
     root.dataset.gcReady='central';
     fitFrame();
     window.removeEventListener('message',onCentralReady);
   };
   window.addEventListener('message',onCentralReady);
   const removeReadyListener=new MutationObserver(()=>{if(!frame.isConnected){window.removeEventListener('message',onCentralReady);removeReadyListener.disconnect()}});
   removeReadyListener.observe(root,{childList:true});
   const toggle=active=>{document.body.classList.toggle('club-central-mode',active);document.body.classList.toggle('club-challenge-mode',!active);for(const child of root.children){if(child!==nav&&child!==frame){if(active){child.dataset.gr6Display=child.style.display;child.style.display='none'}else if('gr6Display' in child.dataset){child.style.display=child.dataset.gr6Display;delete child.dataset.gr6Display}}}frame.style.display=active?'block':'none';if(active)fitFrame()};
   training.onclick=()=>{const cycleLink=new URLSearchParams(location.search).get('acompanhamento')==='1';history.replaceState(null,'','/');if(frame.style.display==='block')return;delete root.dataset.gcReady;frame.src='/training/?v=18900&desktop=14000&mode='+(profile.coach?'coach':'athlete')+(cycleLink?'&view=checkin':'');toggle(true)};
   challenge.onclick=async()=>{
     if(document.body.classList.contains('club-challenge-mode'))return;
     history.replaceState(null,'','/?module=challenge');
     await home();
   };
   if(!wantsChallenge)training.click();else{toggle(false);root.dataset.gcReady='challenge'}
 };
})();

/* Gym Club palette overrides legacy login styling */
{const s=document.createElement('style');s.textContent='body{background:#f7f3ed!important;color:#222!important;max-width:none!important} #app{max-width:none!important} #app:has(input[type=password]){max-width:440px!important;margin:auto!important} #app:has(input[type=password]) section{background:#fffaf8!important;color:#222!important;border:1px solid #d5b8be!important;box-shadow:none!important} #app:has(input[type=password]) input{background:white!important;color:#222!important;border:1px solid #d5b8be!important} #app:has(input[type=password]) h2{color:#783f49!important} .gym-auth-tabs button.active{background:#783f49!important;color:white!important} .gym-auth-recovery{color:#783f49!important} #gr6-switch button{background:#783f49!important;color:white!important;border:0!important;box-shadow:none!important}';document.head.append(s);}

{const s=document.createElement('style');s.textContent='.gym-black-logo,.gym-header-logo{display:none!important}.club-brand{display:block!important}#gym-install{background:#783f49!important;color:#fff!important;border-color:#783f49!important;box-shadow:0 4px 16px #783f4933!important}';document.head.append(s);}

{const s=document.createElement('style');s.textContent='#gym-premium-header{position:relative!important;background:#f7f3ed!important;border-color:#e2d8d1!important}#gym-premium-header button{background:#783f49!important;color:#fff!important;border-color:#783f49!important;box-shadow:none!important}#gym-premium-header button svg{stroke:#fff!important}#club-profile-menu{position:absolute;left:8px;top:100%;z-index:100000;background:#fffaf8;color:#222;border:1px solid #d5b8be;border-radius:14px;padding:16px;width:min(280px,85vw);box-shadow:0 8px 30px #51232e22;display:grid;gap:8px}#club-profile-menu button{width:100%!important;height:auto!important;border-radius:8px!important;padding:12px!important;text-align:left!important}#club-profile-menu strong,#club-profile-menu small{color:#783f49!important}';document.head.append(s);}

{const s=document.createElement('style');s.textContent='body.club-central-mode #gym-bottom-nav,body.club-central-mode .gym-elite-footer{display:none!important}body.club-central-mode{padding-bottom:0!important}body.club-central-mode #gr6-switch{display:none!important}body.club-central-mode #app>iframe{height:calc(100dvh - 180px)!important;min-height:480px}';document.head.append(s);}

/* Enforce module separation independently of legacy navigation observers. */
{const s=document.createElement('style');s.textContent='body:has(#gr6-switch + iframe[style*="display: block"]) #gym-bottom-nav,body.club-central-mode #gym-bottom-nav{display:none!important;visibility:hidden!important;pointer-events:none!important}body.club-central-mode #gym-install{position:static!important;transform:none!important;margin:12px auto!important;display:block;max-width:240px!important}';document.head.append(s);}

/* Keep challenge navigation mobile-only and installation in the header. */
{const s=document.createElement('style');s.textContent='body.club-central-mode #gym-bottom-nav,body:has(#gr6-switch+iframe[style*="display: block"]) #gym-bottom-nav{display:none!important} @media(min-width:851px){body.club-central-mode{padding-bottom:0!important}} #gym-install{position:static!important;transform:none!important;width:auto!important;max-width:100%!important;margin:8px auto!important;display:block!important;padding:12px 24px!important;z-index:auto!important} #club-install-slot{display:flex;justify-content:center;align-items:center;margin:0 0 12px}';document.head.append(s);const place=()=>{const b=document.getElementById('gym-install');if(!b)return;let slot=document.getElementById('club-install-slot');if(!slot){slot=document.createElement('div');slot.id='club-install-slot';root.before(slot)}if(b.parentNode!==slot)slot.append(b)};new MutationObserver(place).observe(document.body,{childList:true,subtree:true});place();}

{const s=document.createElement('style');s.textContent='body.club-challenge-mode #gr6-switch button:first-child{display:none!important}body.club-challenge-mode #gym-bottom-nav:not([hidden]){display:flex!important}body.club-central-mode #gym-bottom-nav{display:none!important}';document.head.append(s);}

/* Unified Gym Club challenge navigation palette */
{const s=document.createElement('style');s.textContent='body.club-challenge-mode #gym-bottom-nav{background:#51232e!important;border-color:#783f49!important;box-shadow:0 -4px 20px #51232e22!important}body.club-challenge-mode #gym-bottom-nav button{color:#f7e9ed!important;background:transparent!important}body.club-challenge-mode #gym-bottom-nav button.active{color:#fff!important;background:#783f49!important}body.club-challenge-mode #gym-bottom-nav button.active::before{background:#e9a5b6!important}body.club-challenge-mode #gym-bottom-nav button svg{stroke:currentColor!important}';document.head.append(s);}

{const s=document.createElement('style');s.textContent='#gym-premium-header{display:flex!important;justify-content:flex-end!important;align-items:center!important;gap:12px!important;padding:12px 18px!important}#gym-premium-header[hidden]{display:none!important}#gym-premium-header .gym-notification-badge{background:#e9a5b6!important;color:#51232e!important;border-color:#f7f3ed!important}#club-profile-menu{left:auto!important;right:12px!important}';document.head.append(s);}

/* Compact account toolbar — no promotional photograph. */
{const style=document.createElement('style');style.textContent=`html[data-gc-theme] body #gym-premium-header:not([hidden]){display:flex!important;justify-content:flex-end!important;align-items:center!important;width:100%!important;max-width:none!important;min-height:44px;padding:3px 6px!important;margin:0 auto 6px!important;border:0!important;position:relative!important;background:var(--gc-bg)!important;box-sizing:border-box;overflow:visible!important}#gym-premium-header .club-header-controls{position:static!important;display:flex!important;gap:8px;align-items:center;z-index:2}#gym-premium-header .club-header-controls>button{flex:none;background:#783f49!important;color:#fff!important;border:1px solid #783f49!important;min-height:36px;width:36px;height:36px;border-radius:8px!important}body.gym-header-active .club-brand{display:none!important}#gym-premium-header[hidden]{display:none!important}@media(max-width:600px){#gym-premium-header .club-header-controls{gap:5px}#gym-premium-header .club-header-controls svg{width:18px;height:18px}}`;document.head.append(style);}

/* Fit mobile training to visible space instead of a fixed minimum of 480px. */
{const style=document.createElement('style');style.textContent='@media(max-width:850px){body.club-central-mode{padding:8px 10px 0!important}body.club-central-mode #app>iframe{height:var(--gc-frame-height,calc(100dvh - 180px))!important;min-height:180px!important;max-width:100%!important;vertical-align:top}body.club-central-mode #gym-premium-header:not([hidden]){margin-bottom:6px!important}body.club-central-mode #club-install-slot{margin:0!important}body.club-central-mode #gym-install{margin:4px auto!important;padding:7px 18px!important;min-height:36px!important}}';document.head.append(style);}

/* Keep the password recovery form independent of the legacy challenge/login decoration. */
{const style=document.createElement('style');style.textContent='body.gym-recovery-mode #gym-bottom-nav,body.gym-recovery-mode #gym-premium-header{display:none!important}body.gym-recovery-mode #app{max-width:420px!important;margin:0 auto!important}#app .gc-recovery-panel{padding:18px!important;border:1px solid #783f49!important;border-radius:14px!important}#app .gc-recovery-panel button{background:#783f49!important;color:#fff!important;border:1px solid #783f49!important;min-height:44px!important;width:100%!important}#app .gc-recovery-panel input{min-height:44px!important;width:100%!important}#app .gc-recovery-panel [role=status]{font-size:13px;line-height:1.5}';document.head.append(style);}

/* 10.3.1: mobile student shell — one scrolling surface, stable footer. */
{const style=document.createElement('style');style.textContent=`
@media screen and (max-width:850px){
html:has(body.club-central-mode.gc-student-shell){height:100%;overflow:hidden;overscroll-behavior:none}
html body.club-central-mode.gc-student-shell{display:flex!important;flex-direction:column!important;box-sizing:border-box!important;height:100vh!important;height:100dvh!important;min-height:0!important;max-height:100dvh!important;overflow:hidden!important;overscroll-behavior:none;padding:8px 10px env(safe-area-inset-bottom,0px)!important;margin:0!important}
body.club-central-mode.gc-student-shell>#gym-premium-header,body.club-central-mode.gc-student-shell>#club-install-slot,body.club-central-mode.gc-student-shell>.club-brand{flex:0 0 auto!important}
body.club-central-mode.gc-student-shell>.club-brand{display:none!important}
body.club-central-mode.gc-student-shell>#app{display:flex!important;flex:1 1 0%!important;flex-direction:column;min-height:0!important;min-width:0!important;width:100%!important;height:auto!important;margin:0!important;padding:0!important;overflow:hidden!important}
body.club-central-mode.gc-student-shell>#app>iframe{display:block;flex:1 1 0%!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;border-radius:0!important}
body.gc-student-shell.club-challenge-mode #gym-bottom-nav{position:fixed!important;bottom:env(safe-area-inset-bottom,0px)!important;transition:none!important}
}
`;document.head.append(style);}

/* V166: shared mobile shell for coach and student; one internal scrolling surface. */
{const style=document.createElement('style');style.textContent=`
@media screen and (max-width:850px){
html:has(body.club-central-mode){height:100%;overflow:hidden;overscroll-behavior:none}
html[data-gc-theme] body.club-central-mode,html body.club-central-mode{display:flex!important;flex-direction:column!important;box-sizing:border-box!important;height:100vh!important;height:100dvh!important;min-height:0!important;max-height:100dvh!important;overflow:hidden!important;padding:0!important;margin:0!important;gap:0!important;background:var(--gc-bg,#000)!important}
body.club-central-mode>.club-brand{display:none!important}
html[data-gc-theme] body.club-central-mode>#gym-premium-header:not([hidden]){flex:0 0 auto!important;min-height:48px!important;margin:0!important;padding:4px 12px!important;border:0!important;border-bottom:1px solid var(--gc-border)!important}
body.club-central-mode>#club-install-slot{flex:0 0 auto!important;margin:0!important}
body.club-central-mode>#club-install-slot:empty{display:none!important}
html[data-gc-theme] body.club-central-mode>#club-install-slot #gym-install{min-height:34px!important;padding:5px 15px!important;margin:3px auto!important;font-size:12px!important}
html[data-gc-theme] body.club-central-mode>#app,html body.club-central-mode>#app{display:flex!important;flex:1 1 0%!important;flex-direction:column!important;min-height:0!important;min-width:0!important;width:100%!important;height:auto!important;max-width:100%!important;margin:0!important;padding:0!important;overflow:hidden!important}
html[data-gc-theme] body.club-central-mode>#app>iframe,html body.club-central-mode>#app>iframe{display:block;flex:1 1 0%!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;border-radius:0!important;vertical-align:top}
}
`;document.head.append(style);}

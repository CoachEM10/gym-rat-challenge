import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {URL,KEY} from './config.js';
const byId=id=>document.getElementById(id);
const message=byId('message'),form=byId('auth-form'),account=byId('account'),accept=byId('accept'),refresh=byId('refresh'),login=byId('login'),signup=byId('signup'),logout=byId('logout');
const params=new URLSearchParams(location.hash.slice(1));
const incoming=params.get('invite'),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let invite=null;
try{
 if(incoming&&uuid.test(incoming)){sessionStorage.setItem('gc-professional-invite',incoming);history.replaceState(null,'',location.pathname+location.search)}
 invite=incoming||sessionStorage.getItem('gc-professional-invite');
}catch{invite=incoming}
const db=createClient(URL,KEY);
function show(text){message.textContent=text}
async function action(name){
 try{
 const {data,error}=await db.functions.invoke('gc-professional-invite',{body:{action:name,invite_token:invite}});
 if(error||!data?.status)throw Error();
 show(data.message);
 accept.hidden=data.status!=='ready';
 refresh.hidden=!['ready','accepted','verified'].includes(data.status);
 }catch{show('Não foi possível consultar o convite. Verifique a conexão e tente novamente.');refresh.hidden=false;accept.hidden=true}
}
async function check(){
 if(!uuid.test(String(invite))){show('Abra o link individual recebido do profissional que fez o cadastro.');return}
 const {data,error}=await db.auth.getUser();
 const user=data?.user;
 if(error||!user){form.hidden=false;account.hidden=true;show('Entre ou crie uma conta usando o e-mail do convite.');return}
 form.hidden=true;account.hidden=false;byId('current-email').textContent='Conta: '+(user.email||'');
 if(!user.email_confirmed_at){show('Confirme seu e-mail antes de aceitar o convite. Depois reabra o link recebido.');refresh.hidden=false;accept.hidden=true;return}
 await action('check')
}
async function busy(button,fn){button.disabled=true;try{await fn()}catch{show('Não foi possível concluir. Confira a conexão e tente novamente.')}finally{button.disabled=false}}
form.addEventListener('submit',event=>{event.preventDefault();busy(login,async()=>{
 const {error}=await db.auth.signInWithPassword({email:byId('email').value.trim(),password:byId('password').value});
 if(error){show('Não foi possível entrar. Confira seus dados e confirme o e-mail da conta.');return}
 await check();
})});
signup.onclick=()=>{if(!form.reportValidity())return;busy(signup,async()=>{
 const {data,error}=await db.auth.signUp({email:byId('email').value.trim(),password:byId('password').value,options:{emailRedirectTo:location.origin+'/professional-invite.html'}});
 if(error){show('Não foi possível criar a conta ou enviar a confirmação. Tente entrar se já tiver conta. Se o e-mail não chegar, contate o responsável pelo Gym Club.');return}
 if(data.session){await check();return}
 show('Se o cadastro foi concluído, confirme seu e-mail e depois reabra o convite original. Se não chegar, verifique o spam e solicite ajuda ao responsável pelo Gym Club.');
})};
accept.onclick=()=>busy(accept,()=>action('accept'));
refresh.onclick=()=>busy(refresh,check);
logout.onclick=()=>busy(logout,async()=>{await db.auth.signOut({scope:'local'});accept.hidden=true;refresh.hidden=true;await check()});
check().catch(()=>show('Não foi possível carregar o convite. Tente novamente.'));

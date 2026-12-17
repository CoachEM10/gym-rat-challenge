import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const origin='https://gym-rat-challenge.nazireunv.workers.dev';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const table='gc_nutrition_professional_requests';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply=(status:string,message:string)=>new Response(JSON.stringify({status,message}),{headers});
const normalized=(s:string|null|undefined)=>String(s||'').trim().toLowerCase();
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
 if(req.method!=='POST')return reply('error','Método inválido.');
 try{
  const url=Deno.env.get('SUPABASE_URL')!;
  const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
  const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if(!token)return reply('error','Entre na sua conta para continuar.');
  const {data:auth,error:authError}=await admin.auth.getUser(token);
  const user=auth.user;
  if(authError||!user)return reply('error','Sessão inválida. Entre novamente.');
  const body=await req.json();
  const action=body?.action;
  const unavailable=()=>reply('error','Convite inválido, vencido ou incompatível com o e-mail confirmado desta conta.');
  if(action==='accept'||action==='check'){
   if(!uuid.test(String(body.invite_token))||!user.email_confirmed_at)return unavailable();
   const {data:r,error}=await admin.from(table).select('id,email,status,invite_expires_at,accepted_by,accepted_at,professional_id').eq('invite_token',body.invite_token).maybeSingle();
   if(error||!r||normalized(user.email)!==r.email||['cancelled','rejected'].includes(r.status)||(r.accepted_at&&r.accepted_by!==user.id))return unavailable();
   if(r.accepted_by===user.id&&r.accepted_at)return r.status==='verified'&&r.professional_id===user.id?reply('verified','Habilitação verificada. Consulte o responsável pelo seu vínculo profissional.'):reply('accepted','Convite aceito. A verificação do CRN ainda é necessária.');
   if(r.status!=='pending'||Date.parse(r.invite_expires_at)<=Date.now())return unavailable();
   if(action==='check')return reply('ready','Convite disponível. Confirme que deseja aceitar a solicitação.');
   const now=new Date().toISOString();
   const {data:accepted,error:e}=await admin.from(table).update({accepted_by:user.id,accepted_at:now}).eq('id',r.id).eq('invite_token',body.invite_token).eq('status','pending').is('accepted_at',null).gt('invite_expires_at',now).select('id').maybeSingle();
   if(e||!accepted)return unavailable();
   return reply('accepted','Convite aceito. A verificação do CRN ainda é necessária.');
  }
  if(!['send_invite','renew','send_approval'].includes(action)||!uuid.test(String(body.request_id)))return reply('error','Solicitação inválida.');
  // Use caller-scoped RLS, including the coach check, before any service-role write.
  const caller=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:r,error:readError}=await caller.from(table).select('*').eq('id',body.request_id).eq('requested_by',user.id).maybeSingle();
  if(readError||!r)return reply('error','Solicitação indisponível.');
  const approval=action==='send_approval';
  if(approval?(r.status!=='verified'||!r.accepted_at||r.accepted_by!==r.professional_id):(r.status!=='pending'||r.accepted_at))return reply('error','Esta ação não está disponível nesta etapa.');
  if(action==='renew'){
   if(Date.parse(r.invite_expires_at)>Date.now())return reply('error','O convite atual ainda é válido.');
   const {data:updated,error}=await admin.from(table).update({invite_token:crypto.randomUUID(),invite_expires_at:new Date(Date.now()+7*86400000).toISOString(),invite_email_status:'not_sent',invite_email_attempted_at:null,invite_email_sent_at:null}).eq('id',r.id).eq('invite_token',r.invite_token).eq('status','pending').is('accepted_at',null).select('id').maybeSingle();
   return error||!updated?reply('error','Não foi possível renovar. Atualize a lista.'):reply('renewed','Novo link disponível por 7 dias.');
  }
  if(!approval&&Date.parse(r.invite_expires_at)<=Date.now())return reply('error','O convite venceu. Renove o link antes de enviar.');
  const prefix=approval?'approval_email':'invite_email';
  const statusField=prefix+'_status',attemptField=prefix+'_attempted_at',sentField=prefix+'_sent_at';
  const now=new Date().toISOString();
  const apiKey=Deno.env.get('RESEND_API_KEY'),from=Deno.env.get('GYM_CLUB_FROM_EMAIL');
  // Claim one send per request per minute, even when two clients click simultaneously.
  let claim=admin.from(table).update({[statusField]:apiKey&&from?'sending':'not_configured',[attemptField]:now}).eq('id',r.id).eq('status',r.status).eq('invite_token',r.invite_token).or(attemptField+'.is.null,'+attemptField+'.lt.'+new Date(Date.now()-60000).toISOString());
  if(!approval)claim=claim.is('accepted_at',null).gt('invite_expires_at',now);
  const {data:claimed,error:claimError}=await claim.select('id').maybeSingle();
  if(claimError||!claimed)return reply('wait','Aguarde 1 minuto antes de tentar novamente ou atualize a lista.');
  if(!apiKey||!from)return reply('not_configured','Remetente de e-mail ainda não configurado. Compartilhe o link do convite pelo WhatsApp ou copie-o.');
  const link=origin+'/professional-invite.html#invite='+r.invite_token;
  let status='failed';
  try{
   const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':r.id+'/'+prefix+'/'+now},body:JSON.stringify({from,to:[r.email],subject:approval?'Gym Club — habilitação verificada':'Gym Club — convite para nutricionista',text:approval?'Sua solicitação de habilitação foi verificada. Consulte o responsável pelo vínculo no Gym Club. O acesso a fichas continua sujeito à autorização e ao vínculo.':'Você recebeu um convite para cadastrar sua conta de nutricionista no Gym Club. Abra o link, entre ou crie uma conta com o e-mail destinatário, confirme seu e-mail e aceite o convite. O CRN será verificado separadamente. Link válido por 7 dias: '+link}),signal:AbortSignal.timeout(15000)});
   if(result.ok)status='sent';
  }catch{/* status recorded; never expose provider payload or credentials */}
  const {error:finishError}=await admin.from(table).update({[statusField]:status,...(status==='sent'?{[sentField]:new Date().toISOString()}: {})}).eq('id',r.id).eq(attemptField,now);
  if(finishError)return reply('error','Não foi possível registrar o resultado. Confira o status antes de reenviar.');
  return status==='sent'?reply('sent','Envio aceito pelo provedor de e-mail. A entrega na caixa de entrada ainda não é confirmada.'):reply('failed','Não foi possível enviar o e-mail. Confira o endereço, tente novamente ou compartilhe o link.');
 }catch{return reply('error','Não foi possível concluir a ação. Tente novamente.')}
});

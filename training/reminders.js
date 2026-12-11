/* Gym Club 10.1: browser push preferences */
export async function reminderSettings({db,run,el,btn,user,coach,parent}){
 const panel=el('details',null,parent);panel.className='gc-reminder-settings';el('summary','Configurar lembretes',panel);
 const status=el('p','Carregando preferências…',panel);status.setAttribute('role','status');
 const defaults={enabled:false,daily:false,before_60:false,before_30:true,before_15:true,changes:true};
 let prefs={...defaults,...(await run(db.from('gc_reminder_preferences').select('enabled,daily,before_60,before_30,before_15,changes').eq('user_id',user.id).maybeSingle())||{})};
 const supported=window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 let reg=null,subscription=null;
 const call=async(action,extra={})=>{const {data,error}=await db.functions.invoke('gc-push',{body:{action,...extra}});if(error)throw Error(data?.error||'Servidor de notificações indisponível. Tente novamente.');if(data?.error)throw Error(data.error);return data};
 async function worker(){
  if(!supported)throw Error('Este navegador não permite push. No iPhone, instale o Gym Club na tela de início.');
  reg=await navigator.serviceWorker.register('/sw.js');await reg.update().catch(()=>{});
  if(!reg.active){await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Não foi possível ativar o serviço de notificações.')),12000))]);}
  reg=await navigator.serviceWorker.getRegistration('/');return reg;
 }
 async function save(){await run(db.from('gc_reminder_preferences').upsert({user_id:user.id,...prefs},{onConflict:'user_id'}))}
 const options=[...(coach?[['daily','Resumo diário às 06h (Brasília)']]:[]),['before_60','60 minutos antes'],['before_30','30 minutos antes'],['before_15','15 minutos antes'],['changes','Cancelamento ou alteração de horário']];
 for(const [key,label] of options){const row=el('label',null,panel);row.className='gc-reminder-option';const input=el('input',null,row);input.type='checkbox';input.checked=!!prefs[key];row.append(label);input.onchange=async()=>{const previous=prefs[key];prefs[key]=input.checked;input.disabled=true;try{await save();status.textContent='Preferências salvas.'}catch(e){prefs[key]=previous;input.checked=previous;status.textContent=e.message}finally{input.disabled=false}}}
 const activate=btn(panel,'Ativar neste celular',async()=>{
  if(!supported)throw Error('Notificações indisponíveis neste navegador.');
  const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Permita notificações nas configurações do navegador.');
  await worker();const {publicKey}=await call('key');
  const padded=publicKey+'='.repeat((4-publicKey.length%4)%4);const key=Uint8Array.from(atob(padded.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  subscription=await reg.pushManager.getSubscription();
  if(subscription){const current=subscription.options.applicationServerKey;if(current&&Array.from(new Uint8Array(current)).join(',')!==Array.from(key).join(',')){await subscription.unsubscribe();subscription=null}}
  if(!subscription)subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  await call('register',{subscription:subscription.toJSON()});prefs.enabled=true;await save();status.textContent='Lembretes ativados neste dispositivo. Envie um teste para conferir.';
 });
 btn(panel,'Enviar notificação de teste',async()=>{await worker();subscription=await reg.pushManager.getSubscription();if(!subscription)throw Error('Ative neste celular primeiro.');await call('test',{endpoint:subscription.endpoint});status.textContent='Teste enviado ao serviço push. Confira a barra de notificações.'});
 btn(panel,'Desativar todos os lembretes',async()=>{prefs.enabled=false;await save();if(supported){await worker();subscription=await reg.pushManager.getSubscription();if(subscription){await call('unregister',{endpoint:subscription.endpoint});await subscription.unsubscribe()}}status.textContent='Lembretes desativados.'});
 activate.disabled=!supported;
 status.textContent=!supported?'Este navegador não oferece notificações push. No iPhone, use o aplicativo instalado na tela de início.':prefs.enabled?'Lembretes ativos na conta. Ative neste dispositivo para receber.':'Lembretes desativados. Escolha suas preferências e ative neste celular.';
 el('small','Cada aluno ativa os próprios avisos. A entrega depende da permissão do celular e da conexão. Horário dos avisos: Brasília.',panel);
}

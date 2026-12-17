/* Gym Club V141.5 — manual CRN review restricted to appointed administrators. */
export function validateProfessionalRequest(input){
 const name=String(input.name??'').trim().replace(/\s+/g,' '),email=String(input.email??'').trim().toLowerCase(),region=Number(input.region),number=String(input.number??'').trim().toUpperCase().replace(/\s+/g,'');
 if(name.length<3||name.length>150)throw Error('Informe o nome completo do nutricionista.');
 if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2)throw Error('Informe um e-mail válido da conta profissional.');
 if(!Number.isInteger(region)||region<1||region>99)throw Error('Informe a região do CRN (ex.: 4).');
 if(number.length<2||number.length>24||!/^\d[0-9A-Z/-]+$/.test(number))throw Error('Informe o número do CRN conforme o registro.');
 return {name,email,crn_region:region,crn_number:number};
}
const statusNames={pending:'Aguardando verificação',verified:'Habilitação verificada',rejected:'Não aprovado',cancelled:'Cancelado'};
const columns='id,name,email,crn_region,crn_number,status,created_at,reviewed_at,review_note,invite_token,invite_expires_at,accepted_at,invite_email_status,invite_email_sent_at,approval_email_status,approval_email_sent_at';
const mailNames={not_sent:'Ainda não enviado',sending:'Envio em andamento',sent:'Envio aceito pelo provedor',failed:'Falha no envio',not_configured:'Remetente não configurado'};
export function professionalInviteLink(token){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(token)))return null;return new URL('/professional-invite.html#invite='+token,location.origin).href;}
export async function professionalsPage({db,run,el,btn,field,sec,user,coach}){
 const root=sec('Profissionais');root.className='gc-professional-registry';
 if(!coach){el('p','Esta área é reservada a contas profissionais.',root);return}
 const registration=el('article',null,root);registration.className='gc-professional-panel';
 el('h3','Cadastrar nutricionista',registration);el('p','Envie um convite para a conta própria do nutricionista. Acompanhe o aceite e a verificação do CRN em um só lugar.',registration);
 const form=el('div',null,registration);form.className='gc-professional-fields';
 function control(name,type,id,hint){const box=el('div',null,form);box.className='gc-professional-field';const input=field(box,name,type);input.id=id;input.previousElementSibling.htmlFor=id;input.required=true;if(hint)input.placeholder=hint;return input}
 const name=control('Nome completo','text','gc-prof-name','Nome do nutricionista');name.autocomplete='name';name.maxLength=150;
 const email=control('E-mail da conta profissional','email','gc-prof-email','nome@exemplo.com');email.autocomplete='email';email.maxLength=254;
 const region=control('Região do CRN','number','gc-prof-region','Ex.: 4');region.min='1';region.max='99';region.step='1';region.inputMode='numeric';
 const number=control('Número do CRN','text','gc-prof-number','Ex.: 12345');number.maxLength=24;number.autocomplete='off';
 const actions=el('div',null,registration);actions.className='gc-professional-actions';
 const lookup=el('a','Consultar registro no CFN',actions);lookup.href='https://cnn.cfn.org.br/application/index/consulta-nacional';lookup.target='_blank';lookup.rel='noopener noreferrer';
 const notice=el('p','',registration);notice.className='gc-professional-notice';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
 const listPanel=el('article',null,root);listPanel.className='gc-professional-panel';const listHead=el('div',null,listPanel);listHead.className='gc-professional-list-heading';el('h3','Solicitações de habilitação',listHead);const list=el('div',null,listPanel);list.className='gc-professional-list';
 let seq=0;
 let canReview=false;
 async function refreshReviewer(){try{const r=await run(db.from('gc_nutrition_reviewers').select('active').eq('reviewer',user.id).maybeSingle());canReview=r?.active===true}catch{canReview=false}}
 async function approve(item){
  if(!confirm('Confirma que consultou o CFN/CRN oficial e conferiu o nome, número de registro e inscrição ativa de '+item.name+'? A validação será registrada em sua conta administrativa.'))return;
  try{
   const result=await run(db.rpc('gc_approve_nutrition_professional',{p_reviewer:user.id,p_request:item.id,p_attested:true}));
   if(!['verified','already_verified'].includes(result))throw Error(({forbidden:'Sua conta não tem autorização para validar.',unavailable:'Solicitação não encontrada.',not_ready:'O convite precisa ser aceito pela própria nutricionista.',account_mismatch:'O e-mail confirmado não corresponde ao cadastro.',invalid_name:'Nome do registro precisa ser revisado.',credential_conflict:'Esse CRN ou conta já possui um vínculo conflitante.'})[result]||'Não foi possível validar a solicitação.');
   showStatus('CRN validado. Conta profissional habilitada. Acesso aos alunos depende dos vínculos e autorizações.');
   await load();
  }catch(e){showStatus(e.message||'Não foi possível validar a solicitação.',true)}
 }
 function showStatus(message,error=false){notice.textContent=message;notice.dataset.error=String(error)}
 async function inviteAction(action,id){
  try{
   const {data,error}=await db.functions.invoke('gc-professional-invite',{body:{action,request_id:id}});
   if(error||!data?.status)throw Error('Serviço de envio temporariamente indisponível.');
   return data;
  }catch{return {status:'error',message:'Não foi possível conectar ao serviço de convite. O link continua disponível para compartilhamento.'}}
 }
 async function changeInvite(action,id){const result=await inviteAction(action,id);showStatus(result.message,['error','failed','not_configured','wait'].includes(result.status));await load()}
 async function load(){
  const token=++seq;list.replaceChildren();el('p','Consultando solicitações…',list);
  try{
   await refreshReviewer();
   const rows=await run(db.from('gc_nutrition_professional_requests').select(columns).eq('requested_by',user.id).order('created_at',{ascending:false}).limit(50));
   if(!root.isConnected||token!==seq)return;
   list.replaceChildren();
   if(!rows.length){el('p','Nenhum nutricionista cadastrado ainda.',list);return}
   const approvalNotices=[];
   for(const item of rows){
    const card=el('div',null,list);card.className='gc-professional-request';
    const header=el('div',null,card);header.className='gc-professional-request-header';el('strong',item.name,header);const badge=el('span',statusNames[item.status]||'Status indisponível',header);badge.className='gc-professional-status';badge.dataset.status=item.status;
    el('p','CRN-'+item.crn_region+' · '+item.crn_number,card);el('small',item.email,card);
    if(item.created_at)el('small','Solicitado em '+new Date(item.created_at).toLocaleDateString('pt-BR'),card);
    if(item.review_note)el('p',item.review_note,card);
    if(item.reviewed_at)el('small','Validado em '+new Date(item.reviewed_at).toLocaleString('pt-BR'),card);
    if(item.status==='pending'||item.status==='verified'){
     const track=el('div',null,card);track.className='gc-professional-track';
     el('small','E-mail: '+(mailNames[item.invite_email_status]||mailNames.not_sent),track);
     if(item.invite_email_sent_at)el('small','Último envio: '+new Date(item.invite_email_sent_at).toLocaleString('pt-BR'),track);
     el('small',item.accepted_at?'Convite aceito em '+new Date(item.accepted_at).toLocaleString('pt-BR'):'Aguardando aceite do convite',track);
     if(item.status==='pending'&&!item.accepted_at){
      const link=professionalInviteLink(item.invite_token),expired=Date.parse(item.invite_expires_at)<=Date.now();
      if(link&&!expired){
       el('small','Convite válido até '+new Date(item.invite_expires_at).toLocaleString('pt-BR'),track);
       const group=el('div',null,card);group.className='gc-professional-share';
       const input=el('input',null,group);input.value=link;input.readOnly=true;input.setAttribute('aria-label','Link individual do convite');input.onclick=()=>input.select();
       const row=el('div',null,group);row.className='gc-professional-actions';
       btn(row,'Copiar convite',async()=>{try{await navigator.clipboard.writeText(link);showStatus('Link copiado. Envie apenas ao nutricionista convidado.')}catch{input.focus();input.select();showStatus('Selecione e copie o link do campo acima.')}}).className='gc-professional-secondary';
       const wa=el('a','Enviar pelo WhatsApp',row);wa.href='https://wa.me/?text='+encodeURIComponent('Olá! Você recebeu um convite para sua conta de nutricionista no Gym Club. Entre com o seu e-mail cadastrado, confirme-o e aceite o convite: '+link);wa.target='_blank';wa.rel='noopener noreferrer';wa.className='gc-professional-whatsapp';
       btn(row,item.invite_email_status==='not_sent'?'Enviar e-mail':'Reenviar e-mail',()=>changeInvite('send_invite',item.id)).className='gc-professional-secondary';
      }else if(expired){el('small','O link venceu.',track);btn(card,'Renovar convite',()=>changeInvite('renew',item.id)).className='gc-professional-secondary'}
     }
     if(item.status==='pending'&&item.accepted_at){
      if(canReview){
       const review=el('div',null,card);review.className='gc-professional-review';el('strong','Pronto para validação',review);el('small','Confirme a inscrição ativa na consulta oficial antes de concluir.',review);
       btn(review,'Validar CRN e habilitar conta',()=>approve(item)).className='gc-professional-primary';
      }else{el('small','Aguardando validação da administração.',track)}
     }
     if(item.status==='verified'&&item.accepted_at){
      el('small','Aviso de habilitação: '+(mailNames[item.approval_email_status]||mailNames.not_sent),track);
      btn(card,'Enviar aviso de habilitação',()=>changeInvite('send_approval',item.id)).className='gc-professional-secondary';
      if(item.approval_email_status==='not_sent')approvalNotices.push(item.id);
     }
    }
    if(item.status==='pending')btn(card,'Cancelar solicitação',async()=>{
      if(!confirm('Cancelar a solicitação de habilitação de '+item.name+'?'))return;
      try{const updated=await run(db.from('gc_nutrition_professional_requests').update({status:'cancelled'}).eq('id',item.id).eq('requested_by',user.id).eq('status','pending').select('id').maybeSingle());showStatus(updated?'Solicitação cancelada.':'A solicitação já foi atualizada.');await load()}catch(e){showStatus('Não foi possível cancelar. '+e.message,true)}
    }).className='gc-professional-secondary';
   }
   if(approvalNotices.length){let changed=false;for(const id of approvalNotices){const result=await inviteAction('send_approval',id);if(['sent','failed','not_configured'].includes(result.status))changed=true}if(changed&&root.isConnected&&token===seq)await load()}
  }catch(e){if(root.isConnected&&token===seq){list.replaceChildren();el('p','Não foi possível consultar solicitações. Use Atualizar para tentar novamente.',list)}}
 }
 const submit=btn(actions,'Solicitar habilitação',async()=>{
   showStatus('');
   try{
    const data=validateProfessionalRequest({name:name.value,email:email.value,region:region.value,number:number.value});
    const request=await run(db.from('gc_nutrition_professional_requests').insert(data).select('id').single());
    for(const field of [name,email,region,number])field.value='';
    showStatus('Solicitação registrada. Preparando convite…');
    const result=await inviteAction('send_invite',request.id);
    showStatus('Solicitação registrada. '+result.message,['error','failed','not_configured','wait'].includes(result.status));
    await load()
   }catch(e){showStatus(e.message?.includes('duplicate key')?'Já existe uma solicitação pendente para esse CRN.':e.message||'Não foi possível enviar a solicitação.',true)}
 });submit.className='gc-professional-primary';
 btn(listHead,'Atualizar',load).className='gc-professional-secondary';
 el('small','Nenhum aluno é compartilhado ao enviar uma solicitação. O acesso à ficha e à prescrição depende da habilitação da conta, da autorização do aluno e dos vínculos da plataforma.',listPanel).className='gc-professional-footnote';
 await load();
}

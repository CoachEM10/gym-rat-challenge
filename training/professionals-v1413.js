/* Gym Club V141.3 — private registration requests; approval is not a client-side action. */
export function validateProfessionalRequest(input){
 const name=String(input.name??'').trim().replace(/\s+/g,' '),email=String(input.email??'').trim().toLowerCase(),region=Number(input.region),number=String(input.number??'').trim().toUpperCase().replace(/\s+/g,'');
 if(name.length<3||name.length>150)throw Error('Informe o nome completo do nutricionista.');
 if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2)throw Error('Informe um e-mail válido da conta profissional.');
 if(!Number.isInteger(region)||region<1||region>99)throw Error('Informe a região do CRN (ex.: 4).');
 if(number.length<2||number.length>24||!/^\d[0-9A-Z/-]+$/.test(number))throw Error('Informe o número do CRN conforme o registro.');
 return {name,email,crn_region:region,crn_number:number};
}
const statusNames={pending:'Aguardando verificação',verified:'Habilitação verificada',rejected:'Não aprovado',cancelled:'Cancelado'};
const columns='id,name,email,crn_region,crn_number,status,created_at,reviewed_at,review_note';
export async function professionalsPage({db,run,el,btn,field,sec,user,coach}){
 const root=sec('Profissionais');root.className='gc-professional-registry';
 if(!coach){el('p','Esta área é reservada a contas profissionais.',root);return}
 const registration=el('article',null,root);registration.className='gc-professional-panel';
 el('h3','Cadastrar nutricionista',registration);el('p','Solicite a habilitação de um nutricionista com conta própria. O registro será verificado antes de liberar a prescrição individual.',registration);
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
 function showStatus(message,error=false){notice.textContent=message;notice.dataset.error=String(error)}
 async function load(){
  const token=++seq;list.replaceChildren();el('p','Consultando solicitações…',list);
  try{
   const rows=await run(db.from('gc_nutrition_professional_requests').select(columns).eq('requested_by',user.id).order('created_at',{ascending:false}).limit(50));
   if(!root.isConnected||token!==seq)return;
   list.replaceChildren();
   if(!rows.length){el('p','Nenhum nutricionista cadastrado ainda.',list);return}
   for(const item of rows){
    const card=el('div',null,list);card.className='gc-professional-request';
    const header=el('div',null,card);header.className='gc-professional-request-header';el('strong',item.name,header);const badge=el('span',statusNames[item.status]||'Status indisponível',header);badge.className='gc-professional-status';badge.dataset.status=item.status;
    el('p','CRN-'+item.crn_region+' · '+item.crn_number,card);el('small',item.email,card);
    if(item.created_at)el('small','Solicitado em '+new Date(item.created_at).toLocaleDateString('pt-BR'),card);
    if(item.review_note)el('p',item.review_note,card);
    if(item.status==='pending')btn(card,'Cancelar solicitação',async()=>{
      if(!confirm('Cancelar a solicitação de habilitação de '+item.name+'?'))return;
      try{const updated=await run(db.from('gc_nutrition_professional_requests').update({status:'cancelled'}).eq('id',item.id).eq('requested_by',user.id).eq('status','pending').select('id').maybeSingle());showStatus(updated?'Solicitação cancelada.':'A solicitação já foi atualizada.');await load()}catch(e){showStatus('Não foi possível cancelar. '+e.message,true)}
    }).className='gc-professional-secondary';
   }
  }catch(e){if(root.isConnected&&token===seq){list.replaceChildren();el('p','Não foi possível consultar solicitações. Use Atualizar para tentar novamente.',list)}}
 }
 const submit=btn(actions,'Solicitar habilitação',async()=>{
   showStatus('');
   try{
    const data=validateProfessionalRequest({name:name.value,email:email.value,region:region.value,number:number.value});
    await run(db.from('gc_nutrition_professional_requests').insert(data).select('id').single());
    for(const field of [name,email,region,number])field.value='';
    showStatus('Solicitação registrada. A habilitação depende da validação do CRN e da conta profissional.');
    await load()
   }catch(e){showStatus(e.message?.includes('duplicate key')?'Já existe uma solicitação pendente para esse CRN.':e.message||'Não foi possível enviar a solicitação.',true)}
 });submit.className='gc-professional-primary';
 btn(listHead,'Atualizar',load).className='gc-professional-secondary';
 el('small','Nenhum aluno é compartilhado ao enviar uma solicitação. O acesso à ficha e à prescrição depende da habilitação da conta, da autorização do aluno e dos vínculos da plataforma.',listPanel).className='gc-professional-footnote';
 await load();
}

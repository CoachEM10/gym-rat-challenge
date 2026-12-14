/* Explicit offline workout outbox. Never store or replay another account's record. */
const prefix='gc.finished.v12:';
const storageKey=(author,id)=>prefix+author+':'+id;
export function pendingWorkout(author,id){try{const x=JSON.parse(localStorage.getItem(storageKey(author,id))||'null');return x?.author===author&&x?.payload?.id===id?x:null}catch{return null}}
export function queueWorkout(author,payload){if(!author||!payload?.id)throw Error('Sessão inválida.');const key=storageKey(author,payload.id),old=pendingWorkout(author,payload.id);if(old)return old;const entry={author,payload,createdAt:new Date().toISOString()};localStorage.setItem(key,JSON.stringify(entry));if(!pendingWorkout(author,payload.id))throw Error('Falha no armazenamento local.');return entry}
export async function submitWorkout(db,author,payload){
 const {data:auth,error:authError}=await db.auth.getUser();if(authError)throw authError;if(auth.user?.id!==author)throw Error('Entre na conta que registrou este treino.');
 const check=()=>db.from('gr6_sessions').select('id,athlete,plan_id').eq('id',payload.id).maybeSingle();
 const same=x=>x&&x.athlete===payload.athlete&&x.plan_id===payload.plan_id;
 let {data:existing,error}=await check();if(error)throw error;if(existing&&!same(existing))throw Error('ID de sessão em conflito.');
 if(!existing){const result=await db.from('gr6_sessions').insert(payload);if(result.error){const retry=await check();if(retry.error||!same(retry.data))throw result.error}}
}
export async function flushWorkouts(db,author,report=()=>{}){
 if(!author||!navigator.onLine)return;let keys;try{keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix+author+':'))}catch{return}
 for(const key of keys){let entry;try{entry=JSON.parse(localStorage.getItem(key)||'null')}catch{continue}if(!entry||entry.author!==author||key!==storageKey(author,entry.payload?.id))continue;
 try{await submitWorkout(db,author,entry.payload);localStorage.removeItem(key);try{await db.from('gc_session_drafts').update({finalized:true,updated_at:new Date().toISOString()}).eq('id',entry.payload.id).eq('author',author)}catch{}report('Treino pendente sincronizado.',entry.payload.id)}catch{report('Envio pendente. Não exclua os dados deste dispositivo.',entry.payload.id);}}
}

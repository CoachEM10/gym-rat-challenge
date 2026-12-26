/* Gym Club — access startup and workout delivery reliability. */
export class SessionUnavailableError extends Error {
 constructor(){super('Não foi possível verificar sua sessão. Confira a conexão e tente novamente.');this.name='SessionUnavailableError'}
}
const missingSession=error=>error?.name==='AuthSessionMissingError'||['session_not_found','refresh_token_not_found','invalid_refresh_token'].includes(String(error?.code||'').toLowerCase());

// A connection failure is not a signed-out session. Do not clear or replace credentials.
export async function readSessionUser(auth){
 let result;
 try{result=await auth.getSession()}catch(error){if(missingSession(error))return null;throw new SessionUnavailableError()}
 if(result?.error){if(missingSession(result.error))return null;throw new SessionUnavailableError()}
 if(!result?.data||!Object.hasOwn(result.data,'session'))throw new SessionUnavailableError();
 if(result.data.session===null)return null;
 const user=result.data.session?.user;
 if(!user?.id)throw new SessionUnavailableError();
 return user;
}

// Avoid duplicate initialization/replays. A completed or rejected operation can be retried.
export function singleFlight(operation){
 let active=null;
 return (...args)=>{
  if(active)return active;
  active=Promise.resolve().then(()=>operation(...args)).finally(()=>{active=null});
  return active;
 };
}

// Only offer the existing, user-confirmed local outbox on genuinely transient failures.
// A rejected account, access policy, conflict or invalid payload is not an offline retry.
export function isTemporaryWorkoutError(error,online=true){
 const status=Number(error?.status??error?.statusCode),code=String(error?.code||'').toLowerCase();
 const message=String(error?.message??'');
 if([400,401,403,404,409,422].includes(status)||/^(22|23|28|42)\d{3}$/.test(code)||/^pgrst30[123]$/.test(code)
  ||missingSession(error)||/invalid_credentials|permission_denied|not_authorized|insufficient_privilege/.test(code)
  ||/permission denied|row.level security|not authorized|unauthorized|forbidden|jwt expired|id de sessão em conflito|entre na conta que registrou/i.test(message))return false;
 if(error?.name==='AuthRetryableFetchError'||[408,429,502,503,504].includes(status)||/^pgrst00[0-3]$/.test(code))return true;
 if(/failed to fetch|fetch failed|networkerror|network request failed|network error|load failed|connection (?:reset|timed out|refused)|econnreset|etimedout|timeout|timed out/i.test(message))return true;
 return online===false;
}

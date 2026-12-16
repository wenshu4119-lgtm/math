const PRIVACY = {'Cache-Control':'private, no-store', Vary:'Cookie, X-Mrxu-Preference-Scope'};
const roles = new Set(['student','teacher','parent','admin']);
const owns = (role,key) => key==='notices' || (role==='student'&&key==='practiceMinutes') ||
  (role==='teacher'&&key==='agenda');

function valid(key,value) {
  if (typeof value!=='string') return false;
  if (key==='practiceMinutes') return ['5','15','30'].includes(value);
  if (key==='agenda') return ['today','recent'].includes(value);
  return key==='notices' && (value==='open' || /^closed:[a-f0-9]{64}$/.test(value));
}

// Browser scope is a stale-tab check only. Database keys come from the live
// cookie session, never from URL or body. No anonymous or shared-code writes.
export async function workspacePreferences(request,env,url,{readJsonBody,sameOrigin,reply},actor) {
  const respond=(data,status=200,headers)=>reply(data,status,{...PRIVACY,...headers});
  const fail=(error,status)=>respond({error},status);
  const {method}=request;
  if(!['GET','POST'].includes(method))return respond({error:'method_not_allowed'},405,{Allow:'GET, POST'});
  if(!sameOrigin(request,url)||request.headers.get('Sec-Fetch-Site')==='cross-site')
    return fail('origin_not_allowed',403);
  if(!actor?.sessionAccount || actor.trial || actor.shared || !actor.accountId || !roles.has(actor.role))
    return fail('login_required',401);
  const {accountId,role}=actor;
  const scope=role+'.'+accountId;
  if(request.headers.get('X-Mrxu-Preference-Scope')!==scope)return fail('account_changed',409);
  if(url.search)return fail('unexpected_parameters',400);
  const db=env.DB;
  const read=async()=>{
    const rows=(await db.prepare('SELECT setting, setting_value, revision FROM account_workspace_preferences WHERE account_id=? AND role=?')
      .bind(accountId,role).all()).results;
    const settings={};
    for(const row of rows)if(owns(role,row.setting)&&valid(row.setting,row.setting_value))
      settings[row.setting]={value:row.setting_value,revision:row.revision};
    return {ok:true,scope,settings};
  };
  if(method==='GET')return respond(await read());
  const input=await readJsonBody(request,1024);
  if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).some(k=>!['key','value','revision'].includes(k)) ||
    typeof input.key!=='string' || !Number.isSafeInteger(input.revision) || input.revision<0)
    return fail('invalid_preference',400);
  const {key,value,revision}=input;
  if(!owns(role,key))return fail('preference_not_allowed',403);
  if(!valid(key,value))return fail('invalid_preference',422);
  const now=new Date().toISOString();
  // Each field advances independently. Two attempts against the same revision
  // cannot both win. A replay of the same value only returns its current version.
  const stored=revision===0?
    await db.prepare('INSERT INTO account_workspace_preferences(account_id,role,setting,setting_value,revision,updated_at) '+
      'VALUES (?,?,?,?,1,?) ON CONFLICT(account_id,role,setting) DO NOTHING RETURNING revision')
      .bind(accountId,role,key,value,now).first():
    await db.prepare('UPDATE account_workspace_preferences SET setting_value=?, revision=revision+1, updated_at=? '+
      'WHERE account_id=? AND role=? AND setting=? AND revision=? AND setting_value<>? RETURNING revision')
      .bind(value,now,accountId,role,key,revision,value).first();
  if(stored)return respond({ok:true,scope,settings:{[key]:{value,revision:stored.revision}}});
  const current=await read();
  if(current.settings[key]?.value===value)return respond(current);
  return respond({...current,ok:false,error:'preference_changed'},409);
}

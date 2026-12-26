// D1 Fetch adapter. The caller provides the binding and the authorized question catalog.
// No production binding, Worker entry, scheduler client or upload transport.
import {cookieSession} from '../unified-account-api.mjs';
import {createCockpitWorker} from '../cockpit-phase1/worker.mjs';
import {ApiError} from '../cockpit-phase1/config.mjs';
import {check,context,timeAt,text} from './base.mjs';
import {capacity,conflicts,artSchedule,dayScope,editLesson,transfer} from './schedule.mjs';
import {material,writeMaterial,writeTask,withdraw,releaseBatch} from './tasks.mjs';
import {assignVariants,corrections,grade,submit,variantResult} from './grading.mjs';
import {stats,today,tasks,detail} from './stats.mjs';

const prefix='/api/v1/cockpit/';
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const sqlError=error=>{
  const msg=error.message+' '+(error.cause?.message??'');
  const guarded=msg.match(/\b(COMMAND_FAILED|TASK_LOCKED|STALE_VERSION|INVALID_VARIANT|CARD_RULE_REQUIRED|IDEMPOTENCY_CONFLICT|REVISION_LOCKED|HISTORY_LOCKED|CORRECTION_SCOPE)\b/);
  if(guarded)return [409,guarded[1]];
  if (/STALE_VERSION|cp_version/.test(msg)) return [409,'STALE_VERSION'];
  if (/SLOT_CONFLICT|CAMPUS_WINDOW_CONFLICT|TRACK_MISMATCH/.test(msg)) return [409,msg.match(/SLOT_CONFLICT|CAMPUS_WINDOW_CONFLICT|TRACK_MISMATCH/)[0]];
  if (/UNIQUE constraint failed|UNIQUE_COCKPIT_OWNER/.test(msg)) return [409,'DUPLICATE'];
  if (/CHECK constraint failed|FOREIGN KEY constraint failed/.test(msg)) return [422,'INVALID_INPUT'];
  if (/lesson_/.test(msg)) return [409,'BOOKING_CONFLICT'];
  if (/^[A-Z_]+$/.test(error.message) && error.message!=='D1_ERROR') return [409,error.message];
  return [500,'LOCAL_DB_ERROR'];
};

async function dispatch(c,method,parts,b) {
  const [root,id,action,caseId,sub,op]=parts;
  const path=parts.join('/');
  if (method==='GET') {
    if (path==='stats') return stats(c,b);
    if (path==='lessons/conflicts') return conflicts(c);
    if (path==='lessons/art') return artSchedule(c,b);
    if (root==='students' && parts.length===3) {
      if (action==='today') return today(c,{...b,sid:id});
      if (action==='availability') {
        if (c.role==='teacher') await c.scope(id,b.subject);
        if (c.role==='student') check(c.studentId===id,403,'SCOPE_DENIED');
        const day=b.date??c.config.today;
        await dayScope(c,id,day);
        return {...await capacity(c,id,day),scheduleVersion:c.scheduleVersion};
      }
    }
    if (root==='materials' && parts.length===2) return material(c,id);
    if (root==='tasks') {
      if (!id) return tasks(c,b);
      if (parts.length===2) return detail(c,id);
      if (parts.length===3 && action==='corrections') return corrections(c,id);
    }
  }
  if (method==='POST') {
    if (path==='days/release') return releaseBatch(c,b);
    if (path==='assignments/transfer') return transfer(c,b);
    if (path==='lessons/art') return editLesson(c,b);
    if (path==='materials') return writeMaterial(c,b);
    if (path==='tasks') return writeTask(c,b);
    if (root==='tasks' && parts.length===3) {
      if (action==='withdraw') return withdraw(c,id,b);
      if (action==='publish') return writeTask(c,b,id,true);
      if (action==='submissions') return submit(c,id,b);
      if (action==='grades') return grade(c,id,b);
    }
    if (root==='tasks' && action==='corrections' && sub==='variants') {
      if (parts.length===5) return assignVariants(c,id,caseId,b);
      if (parts.length===6 && ['grades','submissions'].includes(op)) return variantResult(c,id,caseId,b,op==='grades');
    }
  }
  if (method==='PATCH' && id && parts.length===2) {
    if (root==='tasks') return writeTask(c,b,id);
    if (root==='materials') return writeMaterial(c,b,id);
  }
  throw new ApiError(404,'NOT_FOUND');
}


import {planner,session,command,previous,commitOnce,fingerprint} from '../cockpit-phase1/d1.mjs';
export function createPhase2({DB,clock=Date.now,catalog,extension,local=false}) {
  const phase1=createCockpitWorker({local,clock,withTasks:true});
  async function handle(req) {
    const url=new URL(req.url),method=req.method;
    check(url.pathname.startsWith(prefix),404,'NOT_FOUND');
    const path=url.pathname.slice(prefix.length);
    const extended=extension?.matches(path);
    if (!extended && !/^(tasks|stats|materials|assignments|lessons|confirmations|days)(\/|$)/.test(path) &&
        !/^students\/[^/]+\/(today|availability)$/.test(path)) return phase1.fetch(req,{DB});
    const db=session(DB);
    const tx=await planner(db);
    const actor=await cookieSession(req,db,{readOnly:true});
    check(actor,401,'AUTH_REQUIRED');
    check(['teacher','admin','student'].includes(actor.role),403,'SCOPE_DENIED');
    let b=Object.fromEntries(url.searchParams);
    const write=method!=='GET';
    if (write) {
      check(req.headers.get('origin')===url.origin && req.headers.get('sec-fetch-site')!=='cross-site',403,'ORIGIN_DENIED');
      check(req.headers.get('content-type')?.split(';')[0]==='application/json',415,'JSON_REQUIRED');
      const raw=await req.text();
      check(raw.length<=64000,413,'BODY_TOO_LARGE');
      try {b=JSON.parse(raw);} catch {throw new ApiError(400,'INVALID_JSON');}
      check(b && typeof b==='object' && !Array.isArray(b),400,'INVALID_INPUT');
      const match=req.headers.get('if-match');
      if (match) {
        const version=Number(match.replaceAll('"',''));
        check(b.version===undefined||b.version===version,409,'STALE_VERSION');
        b.version=version;
      }
    }
    const configResult=await phase1.fetch(new Request(url.origin+prefix+'config',{headers:req.headers}),{DB});
    if (!configResult.ok) return configResult;
    const {data:config}=await configResult.json();
    check(config,503,'CONFIG_NOT_READY');
    const ms=clock();
    const now=timeAt(config.today)+Math.floor(((ms+8*3600000)%86400000)/1000);
    const key=req.headers.get('idempotency-key');

    const c=await context(tx,actor,config,now,catalog);
    if (extended) {
      let base;
      if(path==='overview'){
        const response=await phase1.fetch(req,{DB});
        if(!response.ok)return response;
        base=(await response.json()).data;
      }
      const result=await extension.run(c,{path,method,body:b,key,headers:req.headers,base});
      return reply(200,{data:result.data,meta:{today:config.today,asOf:now,
        configVersion:config.configVersion,replayed:!!result.replayed}});
    }
    const parts=path.split('/');
    const preview=method==='POST' && ['tasks/preview','confirmations'].includes(path);
    const {confirmToken,previewVersion,...payload}=b;
    const signature=await fingerprint([method,path,b]);
    const execute=write && !preview;
    let prior;
    if (execute) {
      check(text(key)&&key.length<=128&&!key.startsWith('lesson-start:'),428,'PRECONDITION_REQUIRED');
      prior=await previous(tx,c.id,key,signature);
    }
    const hydrate=async result=>{
      if(parts[0]==='materials')return material(c,result.materialId);
      if(parts[0]==='tasks' && (parts[2]==='grades'||parts[2]==='corrections')){
        const cases=await corrections(c,parts[1]);
        return parts.at(-1)==='variants'?cases:{...result,corrections:cases};
      }
      return result;
    };
    if(prior) {
      if (prior.taskId) await c.task(prior.taskId);
      if (prior.sid) await c.enabled(prior.sid,prior.subject);
      if (prior.subject && prior.sid && c.role==='teacher') await c.scope(prior.sid,prior.subject);
      return reply(200,{data:await hydrate(prior.data),meta:{asOf:now,replayed:true}});
    }
    if (write && b.scheduleVersion!=null)check(b.scheduleVersion===c.scheduleVersion,409,'STALE_VERSION');
    const operation=preview && path==='confirmations'?b.operation:null;
    const actionPath=operation==='withdraw'?'tasks/'+b.resourceId+'/withdraw':
      operation==='transfer'?'assignments/transfer':path;
    if (path==='confirmations')check(['transfer','withdraw'].includes(operation),400,'INVALID_OPERATION');
    let data;
    if (preview && path==='tasks/preview'){
      const {taskId,publish,...input}=b;
      data=await writeTask(c,input,taskId,publish===true);
    } else data=await dispatch(c,method,actionPath.split('/'),payload);
    if (preview) {
      const {operation:ignore,resourceId,taskId,publish,...input}=payload;
      const target=path==='confirmations'?actionPath:taskId?'tasks/'+taskId+(publish?'/publish':''):'tasks';
      const intent=target==='tasks/'+taskId?'PATCH':'POST';
      const token=await tx.ticket([c.id,target,intent,input],now);
      data.previewVersion=token;
      data.confirmToken=token;
      if (target==='tasks') delete data.taskId;
    } else if (execute) {
      if (data.warning || confirmToken || previewVersion || path.endsWith('/withdraw') || path==='assignments/transfer'){
        const token=confirmToken??previewVersion;
        check(token && await tx.ticket([c.id,path,method,payload],now,token),409,data.warning??'CONFIRMATION_REQUIRED');
      }
      const taskId=parts[0]==='tasks'?(data.taskId??parts[1]):null;
      const summary={data:parts[0]==='materials'?{materialId:data.materialId}:data,taskId,
        sid:payload.sid,subject:payload.subject};
      command(tx,c.id,key,path,signature,taskId??data.materialId??path,data.version??1,summary,now);
      const saved=await commitOnce(tx,c.id,key,signature,summary);
      data=await hydrate(saved.data);
    }
    return reply(200,{data,meta:{today:config.today,asOf:now,configVersion:config.configVersion}});
  }
  return {
    async fetch(req) {
      try {return await handle(req);}
      catch(error){
        const [status,code]=error instanceof ApiError?[error.status,error.message]:sqlError(error);
        return reply(status,{error:{code,...(error instanceof ApiError && error.details?{details:error.details}:{})}});
      }
    },
    async siteVariants(taskId,caseId,questionRefs) {
      const tx=await planner(session(DB)),ms=clock();
      const day=new Date(ms+8*3600000).toISOString().slice(0,10);
      const c=await context(tx,{role:'site'},{today:day},Math.floor(ms/1000),catalog);
      await assignVariants(c,taskId,caseId,{questionRefs},true);
      await tx.commit();
      return corrections(c,taskId);
    }
  };
}

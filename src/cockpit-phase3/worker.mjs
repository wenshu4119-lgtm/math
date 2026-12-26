import {commitOnce,command,fingerprint as hash} from '../cockpit-phase1/d1.mjs';
import {createPhase2} from '../cockpit-phase2/worker.mjs';
import {ApiError} from '../cockpit-phase1/config.mjs';
import {text,check} from '../cockpit-phase2/base.mjs';
import {freeze,lookup} from './lessons.mjs';
import {currentSql,readReport,listReports,submitReport,verify,fail} from './reports.mjs';
import {listIssues,remind,overview} from './issues.mjs';

const lessonRoute=/^lessons\/([^/]+)\/(report(?:\/preview)?|start)$/;
const reviewRoute=/^reports\/([^/]+)\/verify$/;

// Compute the complete write plan before the single command batch.
function extension() {
  async function run(c,{path,method,body:b,key,headers,base}) {
    c.allow('teacher','admin');
    const lesson=lessonRoute.exec(path),review=reviewRoute.exec(path);
    let l;
    if (lesson) {
      let lessonKey;
      try {lessonKey=decodeURIComponent(lesson[1]);} catch {throw new ApiError(400,'INVALID_KEY');}
      // After cancellation, voiding or a teacher correction, the original
      // report remains readable by admins, without restoring teacher access.
      if(c.role==='admin' && method==='GET' && lesson[2]==='report' && lessonKey.startsWith('manual:')){
        const saved=await c.one(currentSql+' WHERE r.lesson_key=?',lessonKey);
        if(saved){
          const original=JSON.parse(saved.booking_json);
          let current;
          try {current=await lookup(c,lessonKey);}
          catch(e){if(e.message!=='LESSON_NOT_FOUND')throw e;}
          return {data:{...await readReport(c,original),scheduleChanged:!current?.ownerValid||current.bookingVersion!==original.bookingVersion}};
        }
      }
      l=await lookup(c,lessonKey);
      if (l.mappingRequired && method!=='GET') fail(409,'MAPPING_REQUIRED',{mappingRequired:true});
      if (b.sid!=null || b.subject!=null)
        check((b.sid==null||b.sid===l.sid)&&(b.subject==null||b.subject===l.subject),403,'SCOPE_DENIED');
    }
    if (method==='GET') {
      if (path==='overview') return {data:await overview(c,base,b.date)};
      if (lesson?.[2]==='report') return {data:await readReport(c,l)};
      if (path==='reports') return {data:await listReports(c,b)};
      if (path==='issues') return {data:await listIssues(c,b)};
    }
    const preview=method==='POST' && lesson?.[2]==='report/preview';
    const operation=preview || (method==='PUT' && lesson?.[2]==='report')?'report':
      method!=='POST'?null:review?'verify':path==='reminders'?'remind':lesson?.[2]==='start'?'start':null;
    check(operation,405,'METHOD_NOT_ALLOWED');
    if (l) c.allow('teacher');
    if (review) c.allow('admin');
    if (!preview) check(text(key) && key.length<=128 && !key.startsWith('lesson-start:'),428,'PRECONDITION_REQUIRED');
    const entity=l?.lessonKey??review?.[1]??path;
    const fingerprint=await hash([operation,entity,b,headers.get('if-none-match')]);
    const prior=!preview && await c.one('SELECT * FROM cockpit_command WHERE actor_id=? AND request_key=?',c.id,key);
    if (prior) {
      check(prior.fingerprint===fingerprint,409,'IDEMPOTENCY_CONFLICT');
      const saved=JSON.parse(prior.summary_json);
      if (c.role==='teacher') for (const s of saved.scopes??[]) await c.scope(s.sid,s.subject);
      return {data:saved.data,replayed:true};
    }

    let data,scopes;
    if (operation==='report') {
      if (b.version===undefined) check(headers.get('if-none-match')==='*',428,'PRECONDITION_REQUIRED');
      else check(Number.isInteger(b.version) && b.version>0,409,'STALE_VERSION');
      data=await submitReport(c,l,b);
      const {confirmToken,...input}=b;
      const bound=await hash([c.id,entity,c.scheduleVersion,input]);
      if (preview) {
        const token=await c.ticket(bound,c.now);
        return {data:{checks:data.checks,missing:data.missing,affectedDates:data.affectedDates,
          warning:data.warning,confirmToken:token}};
      }
      if (data.warning || confirmToken) {
        check(confirmToken && await c.ticket(bound,c.now,confirmToken),409,data.warning??'INVALID_PREVIEW');
      }
    } else if (operation==='start') {
      check(b.bookingVersion===l.bookingVersion,409,'BOOKING_CHANGED');
      const s=await freeze(c,l);
      data={lessonKey:l.lessonKey,bookingVersion:l.bookingVersion,recommendedId:s.recommended?.slotId??null,
        snapshotSource:s.snapshotSource};
    } else if (operation==='verify') {
      data=await verify(c,review[1],b);
    } else {
      data=await remind(c,b);
      scopes=data.scopes;
      delete data.scopes;
    }
    const receipt={data,scopes,nonce:crypto.randomUUID()};
    command(c,c.id,key,operation,fingerprint,data.batchId??entity,data.version??1,receipt,c.now);
    const saved=await commitOnce(c,c.id,key,fingerprint,receipt);
    return {data:saved.data,replayed:saved.nonce!==receipt.nonce};
  }
  return {
    matches:path=>lessonRoute.test(path)||reviewRoute.test(path)||['overview','issues','reminders','reports'].includes(path),
    preview:(method,path)=>method==='POST' && lessonRoute.exec(path)?.[2]==='report/preview',
    run
  };
}

export function createPhase3(options) {
  return createPhase2({...options,extension:extension()});
}

import {requireThat,validateDate} from '../cockpit-phase1/config.mjs';
export const check=requireThat;
export const uuid=()=>crypto.randomUUID();
export const text=v=>typeof v==='string' && v.trim().length>0;
export const timeAt=(day,minute=0)=>Date.parse(validateDate(day)+'T00:00:00+08:00')/1000+minute*60;
export const tomorrow=day=>new Date(Date.parse(day)+86400000).toISOString().slice(0,10);
export const windowFits=(windows,start,end)=>Number.isInteger(start) && Number.isInteger(end) &&
  start<end && windows.some(([a,b])=>start>=a && end<=b);
export const sum=(rows,k)=>rows.reduce((n,x)=>n+x[k],0);


export async function context(tx,identity,config,now,catalog) {
  const {one,all}=tx;
  const {accountId:id,role,studentId}=identity;
  const allow=(...roles)=>check(roles.includes(role),403,'SCOPE_DENIED');
  if (role!=='site') {
    const active=await one("SELECT role,student_id FROM users WHERE id=? AND status='active'",id);
    check(active?.role===role && (role!=='student'||active.student_id===studentId),403,'SCOPE_DENIED');
    tx.assertSQL("EXISTS(SELECT 1 FROM users WHERE id=? AND role=? AND status='active')",id,role);
  }
  async function enabled(sid,subject=null) {
    check(text(sid),400,'SCOPE_REQUIRED');
    if(role==='student')check(sid===studentId,403,'SCOPE_DENIED');
    const row=await one('SELECT 1 FROM cp_subject WHERE student_id=? AND (? IS NULL OR subject=?)',sid,subject,subject);
    check(row,403,'COCKPIT_DISABLED_OR_UNSELECTED');
  }
  async function owner(sid,subject) {
    const rows=await all('SELECT teacher_id FROM cp_assignment WHERE student_id=? AND subject=?',sid,subject);
    check(rows.length===1,role==='admin'?409:403,rows.length?'OWNER_AMBIGUOUS':'OWNER_MISSING');
    return rows[0].teacher_id;
  }
  async function scope(sid,subject) {
    check(text(subject),400,'SCOPE_REQUIRED');
    await enabled(sid,subject);
    const tid=await owner(sid,subject);
    check(role!=='teacher'||tid===id,403,'SCOPE_DENIED');
    return tid;
  }
  async function task(taskId,write=false) {
    const t=await one('SELECT * FROM cockpit_task WHERE task_id=?',taskId);
    check(t,404,'NOT_FOUND');
    await enabled(t.student_id,t.subject);
    if (t.state==='draft') check(role==='teacher' && t.created_by===id,403,'PRIVATE_DRAFT');
    if (role==='student') check(t.state==='released',403,'SCOPE_DENIED');
    if (role==='teacher'||write) check(await scope(t.student_id,t.subject)===t.owner_id,403,'SCOPE_DENIED');
    return t;
  }
  function question(key,subject) {
    const q=catalog?.get(key);
    check(q && q.subject===subject && q.key===key && text(q.topic),422,'INVALID_QUESTION');
    return q;
  }
  return {...tx,id,role,studentId,allow,scope,enabled,task,owner,config,now,question,live:catalog?.verify?catalog:null,
    placements:new Map(),scheduleVersion:config.configVersion+'-'+config.today+'-'+tx.revision};
}

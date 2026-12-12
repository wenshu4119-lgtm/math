import {requireRoleStudent} from '../rbac-account-store.mjs';
import {loadFamilyReport} from '../family-report.mjs';
import {scopeForFamily} from './family-week.mjs';

export const followUpSchema=`CREATE TABLE IF NOT EXISTS family_followup_log (
 id TEXT PRIMARY KEY,student_id TEXT NOT NULL,parent_id TEXT NOT NULL,
 period_start TEXT NOT NULL,report_version TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('copied','contacted','replied')),
 operator_id TEXT NOT NULL,operator_name TEXT NOT NULL, recorded_at TEXT NOT NULL,
 next_contact TEXT,UNIQUE(student_id,parent_id,report_version,id))`;
const fail=(status,message)=>{throw Object.assign(new Error(message),{status,code:'family_followup_invalid'});};
const labels={pending:'待催签',copied:'已复制催签',contacted:'已联系',replied:'已回复',signed:'已签收'};
const priority=['pending','copied','contacted','replied','signed'];

async function latestReport(db,{studentId,parentId},time) {
  const parent={role:'parent',accountId:parentId,sessionAccount:/^acct_[0-9a-f]{32}$/.test(parentId)};
  const student=await requireRoleStudent(db,parent,studentId,'parent');
  const report=await loadFamilyReport(db,{...scopeForFamily(student),parentAccountId:parentId},time);
  const signed=report.parentSignatureHistory.find(row=>row.kind==='weekly'&&row.snapshotId===report.tokens.weekly);
  return {periodStart:report.week.start,periodEnd:report.week.end,reportVersion:report.tokens.weekly||null,signed,
    hasReceipt:report.parentSignatureHistory.some(r=>r.kind==='weekly'&&r.periodStart===report.week.start)};
}

export async function signingStatus(db,records,time=Date.now()) {
  if(!records.length)return {unsigned:[],signed:[]};
  const table=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='family_followup_log'").first();
  const history=table?(await db.prepare(`SELECT * FROM family_followup_log WHERE student_id IN
    (SELECT value FROM json_each(?)) ORDER BY recorded_at DESC,rowid DESC`)
    .bind(JSON.stringify([...new Set(records.map(row=>row.studentId))])).all()).results:[];
  const unsigned=[],signed=[];
  const seen=new Set();
  for(const row of records) {
    const key=JSON.stringify([row.studentId,row.parentId]);
    if(seen.has(key)) continue;
    seen.add(key);
    let report;
    try {report=await latestReport(db,row,time);}
    catch(error){if(error.status===403)continue;throw error;}
    if(!report.reportVersion)continue;
    const entries=history.filter(e=>e.parent_id===row.parentId&&e.student_id===row.studentId&&e.report_version===report.reportVersion);
    const best=entries.reduce((a,e)=>priority.indexOf(e.action)>priority.indexOf(a.action)?e:a,entries[0]||{action:'pending'});
    const action=report.signed?'signed':best.action;
    const follow={action,label:labels[action],operator:report.signed?.displayName||best.operator_name||'',
      at:report.signed?.recordedAt||best.recorded_at||null,nextContact:report.signed?null:best.next_contact||null,
      corrected:!report.signed&&report.hasReceipt};
    (report.signed?signed:unsigned).push({...row,periodStart:report.periodStart,periodEnd:report.periodEnd,
      reportVersion:report.reportVersion,follow});
  }
  return {unsigned,signed};
}

export async function saveFollowUp(db,actor,input,time=Date.now()) {
  const {studentId,parentId,action,id,reportVersion,periodStart,nextContact}=input;
  if(!actor?.sessionAccount||actor.role!=='admin'||!actor.accountId)fail(403,'需要教务权限。');
  if(!['copied','contacted','replied'].includes(action)||!/^[a-z0-9_-]{12,96}$/i.test(id||'')||
    !studentId||!parentId||!reportVersion||!periodStart)fail(400,'请核对孩子、家长和报告版本。');
  const iso=new Date(time).toISOString();
  if(nextContact&&(!Number.isFinite(Date.parse(nextContact))||Date.parse(nextContact)<time))fail(422,'下次跟进时间应晚于当前时间。');
  const report=await latestReport(db,{studentId,parentId},time);
  if (report.signed||report.reportVersion!==reportVersion||report.periodStart!==periodStart)fail(409,'周报已更正或已签收，请刷新待办。');
  await db.prepare(followUpSchema).run();
  const operator=actor.displayName||actor.username||actor.accountId;
  await db.prepare(`INSERT INTO family_followup_log
    (id,student_id,parent_id,period_start,report_version,action,operator_id,operator_name,recorded_at,next_contact)
    VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`)
    .bind(id,studentId,parentId,periodStart,reportVersion,action,actor.accountId,operator,iso,
      nextContact?new Date(nextContact).toISOString():null).run();
  const saved=await db.prepare(`SELECT id FROM family_followup_log WHERE id=? AND student_id=? AND parent_id=? AND
    report_version=? AND action=? AND operator_id=?`).bind(id,studentId,parentId,reportVersion,action,actor.accountId).first();
  if(!saved)fail(409,'记录编号重复，请重读待办。');
  return {ok:true,id,action,label:labels[action],operator,at:iso,nextContact:nextContact||null};
}

import {planner,previous,command,commitOnce,fingerprint} from './d1.mjs';
export class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
export function requireThat(condition, status, code) {
  if (!condition) throw new ApiError(status, code);
}

const DAY = 86400000;
export const windows = [[510,750],[840,1110],[1170,1230]];
const dayKey = ms => new Date(ms).toISOString().slice(0,10);
export const shanghaiDay = ms => dayKey(ms + 8*3600000);
export function validateDate(value) {
  requireThat(typeof value === 'string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && dayKey(Date.parse(value)) === value, 422, 'INVALID_DATE');
  return value;
}

export function calendar(today, firstEnd, examDate) {
  [today,examDate].forEach(validateDate);
  if(firstEnd!=null)validateDate(firstEnd);
  requireThat(firstEnd==null || firstEnd <= examDate, 422, 'INVALID_DATE_ORDER');
  const node = date => {
    const diff = (Date.parse(date) - Date.parse(today)) / DAY;
    return {days: Math.max(0,diff), ended: diff < 0, phase: diff < 0 ? 'past' : diff ? 'future' : 'today'};
  };
  const exam = Date.parse(examDate);
  return {today, firstEnd, examDate, first: firstEnd==null?null:node(firstEnd), exam: node(examDate),
    calendar: {start: dayKey(exam-120*DAY), endInclusive: dayKey(exam-DAY), endExclusive: examDate, days:120}};
}


export function defaultExam(today) {
  const june=today.slice(0,4)+'-06-07';
  return today<=june ? june : (Number(today.slice(0,4))+1)+'-06-07';
}
export function personal(config,plan) {
  return {...config,...calendar(config.today,plan.first_end,config.examDate),startOn:plan.start_on,
    planVersion:plan.version,cockpitEnabled:!!plan.cockpit_enabled};
}

function present(r,today) {
  return {...calendar(today,null,r.exam_date),configVersion:r.version,effectiveOn:r.effective_on,
    budget:r.budget,zone:r.zone,restIso:r.rest_iso,unitMinutes:JSON.parse(r.unit_json),
    windows,bufferMin:1,breaks:[[750,840],[1110,1170]],schoolMinutes:570};
}
function proposal(b,r,real,local,simulated) {
  const {simulatedToday=simulated,examDate=r?.exam_date??defaultExam(real),
    budget=r?.budget??80,effectiveOn=real,restIso=r?.rest_iso??1,
    unitMinutes=JSON.parse(r?.unit_json??'{"review":3,"recite":2,"practice":3}')}=b;
  if (simulatedToday!==null) {
    requireThat(local,403,'SIMULATION_DISABLED');
    validateDate(simulatedToday);
  }
  const today=simulatedToday??real;
  validateDate(examDate);
  requireThat(validateDate(effectiveOn)>=real,422,'BACKDATED_CONFIG');
  requireThat(Number.isInteger(budget)&&budget>0&&budget<=570,422,'INVALID_BUDGET');
  requireThat(Number.isInteger(restIso)&&restIso>=0&&restIso<=7,422,'INVALID_REST');
  requireThat((b.windows===undefined||JSON.stringify(b.windows)===JSON.stringify(windows))&&
    (b.bufferMin===undefined||b.bufferMin===1),422,'FIXED_WINDOWS');
  requireThat(unitMinutes && Object.keys(unitMinutes).length===3 &&
    ['review','recite','practice'].every(k=>Number.isInteger(unitMinutes[k])&&unitMinutes[k]>0&&unitMinutes[k]<=570),
    422,'INVALID_UNITS');
  return {today,simulatedToday,examDate,budget,effectiveOn,restIso,unitMinutes};
}

export function configService({local=false}={}) {
  let simulated=null;
  async function read(db,now) {
    const real=shanghaiDay(now),today=simulated??real;
    const row=await db.prepare(`SELECT c.*,h.head FROM
      (SELECT coalesce(max(version),0) head FROM cockpit_config) h LEFT JOIN cockpit_config c ON c.effective_on<=?
      ORDER BY c.effective_on DESC,c.version DESC LIMIT 1`).bind(real).first();
    return {today,head:row.head,row,config:row.version?
      {...present(row,today),...(local?{simulatedToday:simulated}:{})}:null};
  }

  async function write(db,actor,request,now,preview,sid=null) {
    requireThat(actor.role==='admin',403,'SCOPE_DENIED');
    requireThat(request.headers.get('origin')===new URL(request.url).origin &&
      request.headers.get('sec-fetch-site')!=='cross-site',403,'ORIGIN_DENIED');
    requireThat(request.headers.get('content-type')?.split(';')[0]==='application/json',415,'JSON_REQUIRED');
    const raw=await request.text();
    requireThat(raw.length<=8192,413,'BODY_TOO_LARGE');
    let body;
    try {body=JSON.parse(raw);} catch {throw new ApiError(400,'INVALID_JSON');}
    const fields=sid?['startOn','firstEnd','cockpitEnabled','budget','label','goalTotal','restIso']:
      ['examDate','effectiveOn','budget','restIso','unitMinutes','windows','bufferMin','simulatedToday'];
    if (!preview&&!sid) fields.push('previewVersion','confirmToken');
    requireThat(body && typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).every(k=>fields.includes(k)),422,'INVALID_CONFIG');
    const key=request.headers.get('idempotency-key'),id=actor.accountId;
    const tx=await planner(db);
    const op=sid?'plan':'config',sig=await fingerprint([op,sid,body,request.headers.get('if-match')]);
    if (!preview) {
      requireThat(key && key.length<=128 && !key.startsWith('lesson-start:'),428,'PRECONDITION_REQUIRED');
      const last=await previous(tx,id,key,sig);
      if (last) return last.data;
    }
    const current=await read(db,now);
    const stamp=Math.floor(now/1000);
    tx.assertSQL("EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin' AND status='active')",id);
    const match=request.headers.get('if-match')?.replaceAll('"','');
    let saved,version,simulation=simulated;
    if (sid) {
      requireThat(current.config,503,'CONFIG_NOT_READY');
      requireThat(await tx.one(`SELECT 1 FROM users u JOIN student_profiles p USING(student_id)
        WHERE u.student_id=? AND u.status='active' AND u.role='student' AND p.access_role='student'`,sid),404,'NOT_FOUND');
      const old=await tx.one('SELECT * FROM cockpit_plan WHERE student_id=?',sid);
      requireThat(old?match===String(old.version):request.headers.get('if-none-match')==='*',old?409:428,'STALE_VERSION');
      const {startOn=old?.start_on,cockpitEnabled=!!old?.cockpit_enabled,budget=old?.budget??null,
        label=old?.label??null,goalTotal=old?.goal_total??null,restIso=old?.rest_iso??null}=body;
      validateDate(startOn);
      const firstEnd=validateDate(body.firstEnd===undefined?
        old?.first_end??dayKey(Date.parse(startOn)+120*DAY):body.firstEnd);
      requireThat(typeof cockpitEnabled==='boolean' && (label===null||typeof label==='string') &&
        (budget===null||Number.isInteger(budget)&&budget>=1&&budget<=570) &&
        (goalTotal===null||Number.isInteger(goalTotal)&&goalTotal>0) &&
        (restIso===null||Number.isInteger(restIso)&&restIso>=0&&restIso<=7),422,'INVALID_PLAN');
      requireThat(firstEnd>=startOn && firstEnd<=current.config.examDate,422,'INVALID_DATE_ORDER');
      // A scheduled configuration must not invalidate a plan later, even when
      // the schedule and the individual plan were submitted in different requests.
      if (cockpitEnabled) requireThat(!await tx.one(`SELECT 1 FROM cockpit_config v
        WHERE v.effective_on>? AND v.exam_date<? AND v.version=(
          SELECT max(version) FROM cockpit_config WHERE effective_on=v.effective_on) LIMIT 1`,
        shanghaiDay(now),firstEnd),422,'PLAN_AFTER_EXAM');
      version=(old?.version??0)+1;
      const vals=[startOn,firstEnd,Number(cockpitEnabled),budget,label,goalTotal,restIso,id,stamp,version,sid];
      if (old) tx.change(`UPDATE cockpit_plan SET start_on=?,first_end=?,cockpit_enabled=?,budget=?,label=?,
        goal_total=?,rest_iso=?,updated_by=?,updated_at=?,version=? WHERE student_id=? AND version=?`,...vals,old.version);
      else tx.change(`INSERT INTO cockpit_plan(start_on,first_end,cockpit_enabled,budget,label,goal_total,
        rest_iso,updated_by,updated_at,version,student_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,...vals);
      saved={sid,version,cockpitEnabled,startOn,...calendar(current.today,firstEnd,current.config.examDate)};
    } else {
      const p=proposal(body,current.row,shanghaiDay(now),local,simulated);
      requireThat(!await tx.one('SELECT 1 FROM cockpit_plan WHERE cockpit_enabled=1 AND first_end>? LIMIT 1',p.examDate),
        422,'PLAN_AFTER_EXAM');
      const token=await tx.ticket([id,current.head,p],stamp);
      if (preview) return {...p,...calendar(p.today,null,p.examDate),previewVersion:current.head,confirmToken:token,
        windows,schoolMinutes:570,bufferMin:1};
      requireThat(match && body.confirmToken && Number.isInteger(body.previewVersion),428,'PRECONDITION_REQUIRED');
      requireThat(body.previewVersion===current.head && match===String(current.head),409,'STALE_VERSION');
      requireThat(await tx.ticket([id,current.head,p],stamp,body.confirmToken),409,'INVALID_PREVIEW');
      version=current.head+1;
      tx.change(`INSERT INTO cockpit_config(version,effective_on,exam_date,budget,rest_iso,unit_json,actor_id,created_at)
        SELECT ?,?,?,?,?,?,?,? WHERE (SELECT coalesce(max(version),0) FROM cockpit_config)=?`,
        version,p.effectiveOn,p.examDate,p.budget,p.restIso,JSON.stringify(p.unitMinutes),id,stamp,current.head);
      saved={version,effectiveOn:p.effectiveOn,today:p.today};
      simulation=p.simulatedToday;
    }
    command(tx,id,key,op,sig,sid??'global',version,{data:saved},stamp);
    const result=await commitOnce(tx,id,key,sig,{data:saved});
    simulated=simulation;
    return result.data;
  }
  return {read,write};
}

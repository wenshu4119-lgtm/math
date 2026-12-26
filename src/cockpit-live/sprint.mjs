import {shanghaiDay,requireThat as check} from '../cockpit-phase1/config.mjs';
import {mathPaper} from '../cockpit-phase1/paper.mjs';
import {manualSource,shiftDay} from './weekly-source.mjs';
import {project,periods,buckets,phasePool,currentPhase} from '../../frontend/components/sprint-model.js';

const DAY=86400000;
const one=(db,sql,...a)=>db.one?db.one(sql,...a):(a.length?db.prepare(sql).bind(...a):db.prepare(sql)).first();
const all=async(db,sql,...a)=>(await db.prepare(sql).bind(...a).all()).results;
const number=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const whole=(n,a,b)=>Number.isInteger(n)&&number(n,a,b);
export async function savedSprint(db,sid){
  if(!await one(db,"SELECT 1 FROM sqlite_schema WHERE type='table' AND name='cockpit_subject_sprint'"))return null;
  const row=await one(db,"SELECT settings_json,version FROM cockpit_subject_sprint WHERE student_id=? AND subject='math' AND paper='math-v1'",sid);
  if(!row)return null;
  const settings=JSON.parse(row.settings_json);
  if(await one(db,"SELECT 1 FROM sqlite_schema WHERE name='cp_roi_action'")){
    settings.roi=!!(await one(db,"SELECT coalesce((SELECT desk FROM cp_rollout WHERE student_id=?),(SELECT desk FROM cp_rollout WHERE student_id='*'),0) desk",sid)).desk;
    settings.zeroBase=settings.baseline==null;
  }
  return {settings,version:row.version};
}

export function focusSlots(slots,settings,today,firstEnd,exam){
  const phase=currentPhase(periods(settings.anchor,firstEnd||shiftDay(exam,-46),exam),today);
  return phase<0?[]:phasePool(buckets(slots,settings),phase);
}
export function prioritize(slots,focus){
  const order=new Map(focus.map((r,i)=>[r.slotId,i]));
  return slots.filter(s=>s.number!==19&&order.has(s.slotId)&&s.expected!==s.points)
    .sort((a,b)=>order.get(a.slotId)-order.get(b.slotId));
}

function occupied(list,start,end){
  let cursor=start,n=0;
  for(const {a,b} of list){
    if(a>=end)break;
    if(b<=cursor)continue;
    n+=Math.max(0,Math.min(end,b)-Math.max(cursor,a));
    cursor=Math.max(cursor,b);
  }
  return n;
}

// Dates use Beijing time. Count only future regular teaching; merge overlaps
// and use the same replacement/cancellation projection as the lesson ledger.
export async function calendarData(db,sid,today,exam,windows,restISO,now){
  const days=Math.max(0,Math.round((Date.parse(exam)-Date.parse(today))/DAY));
  check(days<=730,422,'INVALID_DATE_ORDER');
  const rows=await all(db,`SELECT lesson_date d,start_minute a,end_minute b,subject,lesson_type kind,status
    FROM ${manualSource(today,exam)} WHERE student_id=?1 AND lesson_date>=?2 AND lesson_date<?3 AND status<>'cancelled'
    UNION ALL SELECT lesson_date,start_minute,end_minute,subject,'regular','scheduled' FROM lesson_reservations
    WHERE student_id=?1 AND lesson_date>=?2 AND lesson_date<?3 ORDER BY d,a`,sid,today,exam);
  const off=new Set((await all(db,"SELECT day FROM cockpit_day WHERE student_id=? AND subject='math' AND day>=? AND day<? AND day_type<>'study'",sid,today,exam)).map(r=>r.day));
  const clock=Math.floor((now-Date.parse(today+'T00:00:00+08:00'))/60000);
  return Array.from({length:days},(_,i)=>{
    const date=shiftDay(today,i),start=i===0?clock:0;
    const current=rows.filter(r=>r.d===date);
    const lesson=occupied(current.filter(r=>r.subject==='math'&&r.kind==='regular'&&r.status==='scheduled'),start,1440);
    const capacity=from=>windows.reduce((n,[a,b])=>n+Math.max(0,b-Math.max(from,a)-occupied(current,Math.max(from,a),b)),0);
    return {date,lesson,net:capacity(0),free:capacity(start),off:off.has(date),restIndex:((new Date(date).getUTCDay()||7)-restISO+7)%7};
  });
}
async function source(db,sid,day){
  return one(db,`SELECT u.display_name name,p.first_end firstEnd,p.rest_iso personalRest,c.rest_iso restISO,c.exam_date exam,c.windows_json windows,
    a.target_score target,a.daily_minutes oldBudget,json_array_length(a.plan_json,'$.strategicSkipNodeIds') skipped,
    a.plan_json->>'$.subjectPlan.mockMinutes' mock,a.plan_json->>'$.subjectPlan.requiredGain' oldGain,
    a.plan_json->>'$.subjectPlan.requiredMinutes' cost,a.plan_json->>'$.subjectPlan.baseTopicMinutes' topicCost,
    (SELECT sum((x.value->>1)-(x.value->>0)) FROM cp_plan_item i,json_each(i.segments) x
      WHERE i.student_id=u.student_id AND day=?2 AND subject='math' AND paused=0) allocated,
    (SELECT count(*) FROM cp_subject s WHERE s.student_id=u.student_id) subjects,
    coalesce(r.minutes,p.budget,c.budget) budget,
    (SELECT count(*) FROM art_study_marks WHERE student_id=u.student_id AND subject_key='math' AND course IN ('100d','120d')) learned,
    (SELECT count(*) FROM art_100d_progress WHERE student_id=u.student_id AND subject_key='math' AND light='green') greenCards,
    (SELECT count(*) FROM art_120d_progress WHERE student_id=u.student_id AND subject_key='math' AND light='green') greenDrills,
    (SELECT count(*) FROM art_120d_progress WHERE student_id=u.student_id AND subject_key='math' AND light='red') redDrills
    FROM users u JOIN student_profiles f USING(student_id)
    LEFT JOIN student_admin_settings z ON z.student_id=u.student_id
    LEFT JOIN cockpit_plan p ON p.student_id=u.student_id LEFT JOIN cp_rollout r ON r.student_id=u.student_id
    LEFT JOIN user_subject_plans a ON a.user_id=u.student_id AND a.subject='math'
    JOIN cockpit_config c ON c.version=(SELECT version FROM cockpit_config WHERE effective_on<=?2 ORDER BY effective_on DESC,version DESC LIMIT 1)
    WHERE u.student_id=?1 AND u.role='student' AND u.status='active' AND f.access_role='student'
      AND EXISTS(SELECT 1 FROM json_each(coalesce(z.art_subjects_json,u.subject_keys_json,'[]')) WHERE value='math')`,sid,day);
}

export async function planningData(db,sid,now=Date.now(),board=null,stored=undefined){
  const today=shanghaiDay(now);
  const row=await source(db,sid,today);
  check(row,404,'NO_MATH_COURSE');
  board??=await mathPaper(db,sid,today);
  check(!board.unpublished&&board.slots.length,409,'PAPER_NOT_FOUND');
  const saved=stored===undefined?await savedSprint(db,sid):stored;
  const restISO=row.personalRest||row.restISO||1;
  const calendar=await calendarData(db,sid,today,row.exam,JSON.parse(row.windows),restISO,now);
  const net=calendar[0]?.net??0;
  // For an enrolled student without a cockpit plan, the existing board
  // has no cp_subject join. Apply the same formal-grade requirements here.
  let exam=board.exam??await one(db,`SELECT a.attempt_id id,a.score points,a.total_points AS "full",a.graded_at gradedAt,a.purpose
    FROM art_mock_attempts a LEFT JOIN art_mock_assignments g USING(assignment_id)
    WHERE a.student_id=? AND json_extract(coalesce(a.paper_json,g.paper_json),'$.subject')='math'
      AND a.status='graded' AND a.graded_by IS NOT NULL AND trim(a.graded_by) NOT IN ('','student_self')
      AND a.total_points>0 AND a.score BETWEEN 0 AND a.total_points AND julianday(a.graded_at)<julianday(?)
    ORDER BY julianday(a.graded_at) DESC,a.attempt_id DESC LIMIT 1`,sid,shiftDay(today,1)+'T00:00:00+08:00');
  const roi=!!await one(db,`SELECT 1 FROM sqlite_schema WHERE name='cp_roi_action' AND
    coalesce((SELECT desk FROM cp_rollout WHERE student_id=?),(SELECT desk FROM cp_rollout WHERE student_id='*'),0)=1`,sid);
  let pilot=null;
  if(roi){
    const seed=await one(db,"SELECT day,data FROM cp_roi_action WHERE student_id=? AND kind='seed' ORDER BY rowid LIMIT 1",sid);
    if(seed)pilot={day:seed.day,...JSON.parse(seed.data)};
    if(!exam){
      const record=await one(db,"SELECT version,confirmed,snapshot FROM cp_roi_week WHERE student_id=? AND kind='placement' ORDER BY confirmed DESC LIMIT 1",sid);
      if(record)exam={id:'paper-'+record.confirmed+'-'+record.version,purpose:'placement',full:150,points:JSON.parse(record.snapshot).earned,gradedAt:new Date(record.confirmed*1000).toISOString()};
    }
  }
  const real=exam?{score:Math.round(exam.points*150/exam.full*10)/10,date:exam.gradedAt,source:exam.purpose==='placement'?'正式摸底':'已批模考'}:null;
  const mock=Math.max(0,row.mock??120);
  const rate=row.oldGain>0&&row.cost>mock?Math.round((row.cost-mock)/row.oldGain*10)/10:null;
  const suggested=Math.round(row.budget/Math.max(1,row.subjects||6));
  const defaults={anchor:pilot?.day??today,goal:row.target??70,baseline:null,minutes:Math.min(net,pilot?.minutes??row.allocated??suggested),
    rest:1,rate:number(rate,1,1440)?rate:180,modes:{},ranges:[null,null,null,null],notes:{}};
  const settings=saved?{...saved.settings,minutes:Math.min(net,saved.settings.minutes)}:defaults;
  if(saved&&settings.examKey!==(exam?.id??null))settings.baseline=null;
  settings.examKey=exam?.id??null;
  if(roi){settings.roi=true;settings.zeroBase=!real;}
  const firstEnd=row.firstEnd||shiftDay(row.exam,-46);
  const slots=board.slots.map(({slotId,number,part,topic,skill,section,points,tier,light,expected,source})=>({slotId,number,part,topic,skill,section,points,tier,light,expected,source}));
  return {today,exam:row.exam,name:row.name,firstEnd,inferred:!row.firstEnd,net,calendar,slots,real,mock,
    academic:{learned:row.learned,greenCards:row.greenCards,greenDrills:row.greenDrills,redDrills:row.redDrills,skipped:row.skipped},
    basis:{cost:row.cost,gain:row.oldGain,allocated:row.allocated,restISO,rate,goal:row.target},
    settings,version:saved?.version??0};
}

function validate(data,b){
  const v=b.settings;
  check(b.version===data.version&&b.today===data.today&&v?.examKey===data.settings.examKey,409,'STALE_VERSION');
  check(v&&whole(v.minutes,0,data.net)&&whole(v.rest,0,7)&&number(v.goal,0,150)&&number(v.rate,1,1440)&&
    (v.baseline===null||number(v.baseline,0,150)),422,'INVALID_INPUT');
  check(Array.isArray(v.ranges)&&v.ranges.length===4&&v.ranges.every(r=>r===null||
    Array.isArray(r)&&r.length===2&&r.every(n=>number(n,0,150))&&r[0]<=r[1]),422,'INVALID_RANGE');
  const ids=new Set(data.slots.filter(s=>s.number!==19).map(s=>s.slotId));
  for(const field of ['modes','notes']){
    check(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]),422,'INVALID_INPUT');
    for(const [k,val] of Object.entries(v[field]))check(ids.has(k)&&(field==='modes'?['must','push','skip'].includes(val):
      typeof val==='string'&&val.length<=70),422,'INVALID_SLOT');
  }
  check(data.exam>data.today,409,'EXAM_ENDED');
  return {anchor:data.settings.anchor,goal:v.goal,baseline:v.baseline,examKey:data.settings.examKey,rest:v.rest,
    minutes:v.minutes,rate:v.rate,modes:v.modes,notes:v.notes,ranges:v.ranges};
}

export async function sprintApi(db,actor,req,url,inventory){
  const write=req.method==='POST',admin=actor.role==='admin';
  check(actor.sessionAccount&&(admin||actor.role==='teacher'&&!write),403,'SCOPE_DENIED');
  check(req.method==='GET'||write,405,'INVALID_METHOD');
  if(write)check(req.headers.get('origin')===url.origin&&req.headers.get('sec-fetch-site')!=='cross-site'&&
    req.headers.get('content-type')?.startsWith('application/json'),403,'SCOPE_DENIED');
  const sid=url.searchParams.get('sid');
  check(sid&&sid!=='*'&&url.searchParams.getAll('sid').length===1,400,'INVALID_INPUT');
  if(!admin){
    const teachers=await all(db,"SELECT teacher_id tid FROM cp_assignment WHERE student_id=? AND subject='math'",sid);
    check(teachers.length===1&&teachers[0].tid===actor.accountId,403,'SCOPE_DENIED');
  }
  const now=Date.now(),data=await planningData(db,sid,now);
  if(write){
    const raw=await req.text();
    check(raw.length<16000,413,'BODY_TOO_LARGE');
    const body=JSON.parse(raw);check(body&&typeof body==='object',422,'INVALID_INPUT');
    const settings=validate(data,body);
    const result=await db.prepare(`INSERT INTO cockpit_subject_sprint(student_id,subject,paper,settings_json,version,updated_by,updated_at)
      SELECT ?1,'math','math-v1',?2,1,?3,?4 WHERE EXISTS(SELECT 1 FROM users WHERE id=?3 AND role='admin' AND status='active')
      AND coalesce((SELECT version FROM cockpit_subject_sprint WHERE student_id=?1 AND subject='math'),0)=?5
      ON CONFLICT(student_id,subject) DO UPDATE SET settings_json=excluded.settings_json,
        version=version+1,updated_by=excluded.updated_by,updated_at=excluded.updated_at WHERE version=?5`)
      .bind(sid,JSON.stringify(settings),actor.accountId,Math.floor(now/1000),data.version).run();
    check(result.meta.changes===1,409,'STALE_VERSION');
    return {version:data.version+1,settings};
  }
  if(admin)await inventory(data.slots,sid);
  return {...data,canSave:admin};
}
export async function linkedSprint(db,sid,board){
  const saved=await savedSprint(db,sid);
  if(!saved)return null;
  const d=await planningData(db,sid,Date.now(),board,saved);
  const m=project(d,d.settings);
  return {goal:m.target,expected:m.expected,range:m.phases[m.active]?.range??null,phase:m.active,
    focus:m.focus,notes:Object.fromEntries(m.focus.filter(id=>d.settings.notes[id]).map(id=>[id,d.settings.notes[id]])),minutes:d.settings.minutes,rest:d.settings.rest,baseline:m.baseline,version:saved.version};
}

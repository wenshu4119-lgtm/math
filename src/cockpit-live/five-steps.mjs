import {savedSprint,focusSlots} from './sprint.mjs';
import {mathRule,cardVolume} from './math-slot-map.mjs';
import {artCycleAt,artStudyWeek} from '../art-study-cycle.mjs';
import {recitationSource,recitationProgressTable} from '../art-recitation-cycle.mjs';
import {TRAINING,TRAINING_DAYS} from '../art-training-calendar.mjs';
import {shanghaiDay} from '../cockpit-phase1/config.mjs';
import {planner,session} from '../cockpit-phase1/d1.mjs';
import {check,context,timeAt} from '../cockpit-phase2/base.mjs';
import {capacity} from '../cockpit-phase2/schedule.mjs';

// Chapter metadata can contain a verbatim answer. Only display the
// heading from the masked side of a card or its book name.
const safeChapter=`CASE WHEN substr(trim(student_test_content),1,1)='【'
  AND instr(student_test_content,'】') BETWEEN 3 AND 56
  THEN substr(trim(student_test_content),2,instr(trim(student_test_content),'】')-2)
  ELSE coalesce(nullif(volume,''),'背诵卡') END`;
const alias=k=>({physics:'phys',chemistry:'chem',biology:'bio'})[k]||k;
import {flags,rollout} from './five-rollout.mjs';
export {fiveDesk} from './five-rollout.mjs';

// Never create an enrollment or start an exam during a planning read.
async function facts(c,sid,day){
  const enrolled=await c.one(`SELECT (SELECT start_date FROM art_100d_enrollments WHERE student_id=?) cards,
    (SELECT start_date FROM art_120d_enrollments WHERE student_id=?) drills`,sid,sid);
  if(!enrolled.cards&&!enrolled.drills)return null;
  const cal=artCycleAt(enrolled.cards||enrolled.drills,day);
  const training=artCycleAt(enrolled.drills||enrolled.cards,day);
  const date=artStudyWeek(training.startDate,training.week).weeklyDate;
  const cardDay=enrolled.cards&&cal.phase==='round1'?cal.dayIndex:null;
  const drillDay=enrolled.drills&&training.dayIndex<=TRAINING_DAYS?training.dayIndex:null;
  const subjects=await c.all(`SELECT s.subject,CASE WHEN count(a.teacher_id)=1 THEN max(a.teacher_id) END owner
    FROM cp_subject s LEFT JOIN cp_assignment a USING(student_id,subject)
    WHERE s.student_id=? GROUP BY s.subject ORDER BY s.subject`,sid);
  const scope=new Set(subjects.map(s=>s.subject));
  const source=recitationSource(cardDay,sid);
  const firstDay=artStudyWeek(training.startDate,training.week).firstDay;
  const weekCards=enrolled.cards&&training.phase==='round1'&&c.role==='student'?(await c.all(`SELECT item_id id,subject_key k,day_index d,${safeChapter} label,min(sequence) seq
    FROM art_100d_items WHERE day_index BETWEEN ? AND ? GROUP BY subject_key,label ORDER BY subject_key,seq`,
    firstDay,firstDay+4)).filter(r=>scope.has(r.k)):[];
  const cards=cardDay?await c.all(`SELECT i.item_id id,i.subject_key k,i.sequence seq,i.volume,${safeChapter} label
    FROM ${source.from} WHERE ${source.where} ORDER BY ${source.sequence}`,...source.params):[];
  const drills=drillDay?await c.all(`SELECT question_id id,subject_key k,sequence seq,module label,training_day d
    FROM ${TRAINING} WHERE training_day BETWEEN ? AND ? ORDER BY training_day,sequence`,drillDay,drillDay+1):[];
  const marks=await c.all(`SELECT course,item_id FROM art_study_marks WHERE student_id=?
    AND ((course='100d' AND day_index=?) OR (course='120d' AND day_index BETWEEN ? AND ?))`,sid,cardDay,drillDay,drillDay==null?null:drillDay+1);
  const learned=new Set(marks.map(r=>r.course+':'+r.item_id));
  const grades=await c.all(`SELECT 1 step,subject_key k,light,total FROM ${recitationProgressTable(cardDay)}
      WHERE student_id=? AND day_index=?
    UNION ALL SELECT 2,subject_key,light,total FROM art_120d_progress WHERE student_id=? AND day_index=?`,sid,cardDay,sid,drillDay);
  const attempts=await c.all(`SELECT CASE course WHEN '120d' THEN 2 ELSE 1 END step,subject_key k,
    state,json_extract(result_json,'$.awaitingTeacher') waiting,json_extract(result_json,'$.pendingCount') pending
    FROM art_quiz_attempts WHERE student_id=? AND state<>'abandoned' AND
    ((course='100d' AND day_index=?) OR (course='120d' AND day_index=?)) AND json_extract(result_json,'$.short') IS NOT 1
    AND json_extract(result_json,'$.queueOnly') IS NOT 1
    UNION ALL SELECT 1,subject_key,state,json_extract(result_json,'$.awaitingTeacher'),json_extract(result_json,'$.pendingCount')
      FROM art_100d_review_attempts WHERE student_id=? AND day_index=? AND state<>'abandoned'
      AND json_extract(result_json,'$.queueOnly') IS NOT 1`,sid,cardDay,drillDay,sid,cardDay);
  const exams=await c.all(`SELECT subject_key k,status FROM art_weekly_exams WHERE student_id=? AND week_index=? AND practice=0`,sid,training.week);
  const wrong=await c.all(`SELECT m.id,m.subject,m.source,m.kind,m.slot,m.streak,m.last_on,
    (m.streak<2 AND m.pending_answer IS NULL AND max(m.last_on,coalesce(m.checked_on,''))<?) due,
    m.pending_answer IS NOT NULL waiting,
    EXISTS(SELECT 1 FROM cp_learning_event ev WHERE ev.student_id=m.student_id AND ev.subject=m.subject
      AND ev.kind='original_review' AND ev.source_key=CAST(m.id AS TEXT)) tracked,
    (SELECT j.value->>'$.unanswered' FROM art_quiz_attempts a,json_each(a.result_json,'$.items') j
      WHERE a.student_id=m.student_id AND a.attempt_id=m.attempt AND j.value->>'$.id'=m.item LIMIT 1) unanswered,
    q.sequence seq,q.module label,e.linked_cards_json links
    FROM art_mistakes m LEFT JOIN art_120d_questions q ON m.kind='120d' AND q.question_id=m.item
    LEFT JOIN art_120d_explanations e USING(question_id)
    WHERE m.student_id=? AND (m.streak<2 OR EXISTS(
      SELECT 1 FROM cp_learning_event ev WHERE ev.student_id=m.student_id AND ev.subject=m.subject
        AND ev.kind='original_review' AND ev.source_key=CAST(m.id AS TEXT)))
    ORDER BY m.last_on,m.id`,day,sid);
  const errors=wrong.filter(x=>scope.has(x.subject));
  const linked=new Set();
  for(const w of errors){
    // Completed legacy originals are not automatically equivalent to a verified
    // variant set. Only follow originals actually seen during the rollout.
    w.needsVariants=w.streak===2;
    w.links=JSON.parse(w.links||'[]').map(l=>l?.id).filter(id=>id?.startsWith('art-100d:')).map(id=>id.slice(9));
    w.links.forEach(k=>linked.add(k));
  }
  const lookup=linked.size?await c.all(`SELECT item_id id,subject_key k,day_index d,sequence seq,${safeChapter} label FROM art_100d_items
    WHERE item_id IN (SELECT value FROM json_each(?))`,JSON.stringify([...linked])):[];
  for(const w of errors)w.links=lookup.filter(l=>w.links.includes(l.id)&&l.k===w.subject);
  const tasks=(await c.all(`SELECT t.task_id id,t.title,t.subject,t.minutes,t.day,t.track,t.source,t.qty,t.due_at dueAt,
    t.owner_id owner,
    v.latest_grade grade,v.first_at IS NULL AND t.due_at<? overdue,
    (SELECT min(start_min) FROM cockpit_segment WHERE task_id=t.task_id) start,
    v.first_at IS NOT NULL submitted,v.cases_linked-v.cases_closed cases
    FROM cockpit_task t JOIN cockpit_v_daily v ON v.task_id=t.task_id
    WHERE t.student_id=? AND t.state='released' AND
      (t.day=? OR (t.day<? AND (v.cases_linked>v.cases_closed OR
        (t.track='teacher' AND (v.first_at IS NULL OR v.latest_grade IS NULL)))))
    ORDER BY t.day,start`,c.now,sid,day,day)).filter(x=>scope.has(x.subject));
  const series=[];
  for(const {subject,owner} of subjects){
    const mine=x=>alias(x.k)===subject;
    function course(step,rows,d){
      const pool=rows.filter(mine).map(x=>({...x,d:x.d??d,read:learned.has((step===1?'100d:':'120d:')+x.id)}));
      const refs=pool.filter(x=>x.d===d);
      if(!refs.length)return;
      const grade=grades.find(x=>x.step===step&&mine(x));
      const logs=attempts.filter(x=>x.step===step&&mine(x));
      const submitted=logs.some(x=>x.state==='submitted');
      const pending=logs.some(x=>x.waiting||x.pending||x.state==='active');
      series.push({step,subject,owner,d,pool,refs,learned:refs.filter(x=>x.read).length,
        submitted,active:logs.some(x=>x.state==='active'),passed:!!(submitted&&!pending&&grade?.light==='green'&&grade.total===refs.length)});
    }
    course(1,cards,cardDay);
    course(2,drills,drillDay);
    if(training.phase==='round1'){
      const status=exams.find(mine)?.status;
      series.push({subject,owner,step:4,refs:[{id:'week-'+training.week}],status,
        available:day>=date,submitted:['graded','awaiting_review'].includes(status)});
    }
    const refs=errors.filter(x=>x.subject===subject&&x.due).map(x=>({id:String(x.id)}));
    if(refs.length)series.push({subject,owner,step:5,refs});
  }
  series.push({subject:'*',owner:null,step:3,refs:[{id:'lights'}]});
  return {cal,training,cardDay,drillDay,date,series,errors,tasks,weekCards};
}

// Keep the reference list independent of the suggested minutes. A task may be
// partially suggested or have no free slot and still be available for study.
export function allocate(rows,cap,units,rotation){
  let left=Math.max(0,cap.budget-cap.used);
  const gaps=cap.gaps.flatMap(g=>g.free.map(pair=>[...pair]));
  const rotate=[...new Set(rows.map(x=>x.subject))].filter(k=>k!=='*').sort();
  const cycle=rotate.length||1;
  const rank=x=>(rotate.indexOf(x.subject)+cycle-rotation%cycle)%cycle;
  const priority=x=>x.pinned?0:x.step===5?1:x.step===4&&x.available?2:x.step===3?3:4;
  const spent=new Map();
  const queue=[...rows].sort((a,b)=>priority(a)-priority(b)||rank(a)-rank(b)||a.step-b.step);
  for(const r of queue){
    r.cost=[0,units.recite,units.practice,15,r.available?30:0,units.review][r.step];
    r.segments=[];r.suggested=0;
    if(r.paused||!r.cost)continue;
    for(const ref of r.refs){
      const gap=gaps.find(([a,b])=>b-a>=r.cost);
      const used=spent.get(r.subject)||0;
      if(left<r.cost||!gap||r.sprintLimit!=null&&(used+r.cost>r.sprintLimit||(r.focusCount>0&&r.suggested>=r.focusCount)))break;
      spent.set(r.subject,used+r.cost);
      r.suggested++;gap[0]+=r.cost;left-=r.cost;
    }
  }
  // Reserve scarce minutes for due reviews first, then place the selected
  // minutes in the student's five-step order without moving a booked lesson.
  const free=cap.gaps.flatMap(g=>g.free.map(pair=>[...pair]));
  for(const r of [...queue].sort((a,b)=>a.step-b.step)){
    let remaining=r.cost*r.suggested;
    r.segments=[];
    while(remaining>0){
      const gap=free.find(([a,b])=>b>a);
      const take=Math.min(remaining,gap[1]-gap[0]);
      r.segments.push([gap[0],gap[0]+take]);
      gap[0]+=take;
      remaining-=take;
    }
  }
  const minutes=rows.reduce((n,r)=>n+r.cost*r.suggested,0);
  const optional=rows.reduce((n,r)=>n+(r.paused||r.submitted?0:(r.refs.length-r.suggested)*r.cost),0);
  return {minutes,optional,net:cap.netStudyMinutes,budget:cap.budget,reserved:cap.used};
}

const ids=refs=>refs.map(x=>x.id);
const key=x=>x.step+':'+x.subject;
async function build(c,sid,day,settings,edit=null){
  const factsToday=await facts(c,sid,day);
  if(!factsToday)return null;
  const existing=await c.all('SELECT * FROM cp_plan_item WHERE student_id=? AND day=?',sid,day);
  const off=await c.all("SELECT subject FROM cockpit_day WHERE student_id=? AND day=? AND day_type<>'study'",sid,day);
  const excluded=new Set(off.map(r=>r.subject));
  const index=new Map(existing.map(r=>[key(r),r]));
  const {series,cal}=factsToday;
  const paused=new Set(existing.filter(x=>x.paused).map(x=>x.subject));
  if(edit){
    const {subject,step,version,action,note=''}=edit;
    check(typeof note==='string'&&note.length<=160,422,'INVALID_INPUT');
    const r=series.find(x=>x.subject===subject&&x.step===step);
    check(r&&r.owner===c.id,403,'SCOPE_DENIED');
    check((index.get(key(r))?.version||0)===version,409,'STALE_VERSION');
    if(action==='pause')paused.add(subject);
    else if(action==='resume')paused.delete(subject);
    else {
      check(action==='pick'&&r.pool&&Array.isArray(edit.ids)&&edit.ids.length&&
        new Set(edit.ids).size===edit.ids.length&&edit.ids.every(id=>r.pool.some(x=>x.id===id)),422,'INVALID_SELECTION');
      r.choice=edit.ids;
    }
  }
  for(const r of series){
    const old=index.get(key(r));
    r.version=old?.version||0;
    r.paused=paused.has(r.subject)||excluded.has(r.subject);
    r.pinned=!!(r.choice||old?.pinned);
    r.note=edit?.subject===r.subject&&r.choice?(edit.note||'').trim():old?.note||'';
    r.total=r.refs.length;
    if(r.pinned&&r.pool){
      const selected=r.choice||JSON.parse(old.refs);
      r.refs=selected.map(id=>r.pool.find(x=>x.id===id)).filter(Boolean);
      r.missing=selected.length-r.refs.length;
    }
    delete r.choice;
  }
  // Manual picks win. Only reorder the priority list; never shorten a
  // closed-book group, grant a pass, or hide regular course material.
  if(series.some(r=>r.subject==='math'&&r.pool)){
    const stored=await savedSprint(c,sid);
    if(stored){
      const settings=stored.settings;
      const config=await c.one(`SELECT p.first_end firstEnd,g.exam_date exam,coalesce(p.rest_iso,g.rest_iso,1) restISO
        FROM cockpit_plan p JOIN cockpit_config g ON g.version=? WHERE p.student_id=?`,c.config.configVersion,sid);
      const slots=await c.all("SELECT slot_id slotId,question_no number,part,tier,section FROM cockpit_slot WHERE paper='math-v1' AND subject='math' ORDER BY question_no,part");
      const focus=focusSlots(slots,settings,day,config.firstEnd,config.exam);
      const rules=focus.map(s=>mathRule(s.slotId)).filter(v=>v&&!v.blocked);
      const rest=((new Date(day).getUTCDay()||7)-config.restISO+7)%7<settings.rest;
      for(const row of series.filter(r=>r.subject==='math'&&r.pool&&!r.pinned)){
        const position=x=>rules.findIndex(r=>row.step===1?r.cards.includes(x.seq)&&cardVolume(x.seq)===x.volume:r.modules.includes(x.label));
        row.focusCount=row.refs.filter(x=>position(x)>=0).length;
        // No matching item today: keep the original course order and time cap.
        if(row.focusCount){
          const order=x=>position(x)<0?rules.length:position(x);
          row.refs.sort((a,b)=>order(a)-order(b));
        }
        row.sprintLimit=rest?0:settings.minutes;
      }
    }
  }
  // Always compute the whole local day. An hourly repair never moves a
  // previously suggested morning task just because the clock advanced.
  const cap=await capacity({...c,now:timeAt(day)},sid,day);
  cap.budget=settings.minutes??cap.budget;
  cap.used=Math.max(cap.used,factsToday.tasks.filter(t=>t.day===day).reduce((n,t)=>n+t.minutes,0));
  const summary=allocate(series,cap,c.config.units,cal.currentLearningDay||0);
  for(const r of series.filter(x=>x.pool)){
    // Read counts and closed-book results refer to the full original group.
    // A teacher selection may include material from a different learning day.
    const full=r.pool.filter(x=>x.d===r.d);
    r.chapters=[...new Set(full.map(x=>x.label).filter(Boolean))];
    r.selectedRead=r.refs.filter(x=>x.read).length;
    r.required=!r.paused&&r.refs.length>0&&(r.suggested>0||r.pinned);
  }
  return {...factsToday,summary,index};
}
// Roster and filter use the same distinct IDs. Only compute a live plan
// for enrolled students explicitly in scope, even before hourly repair.
export async function openDaily(c,{day,student,subject,teacher}){
  if(!await c.one("SELECT 1 FROM sqlite_schema WHERE name='cp_rollout'"))return null;
  const assigned=await c.all(`SELECT a.student_id sid,a.subject,coalesce(r.minutes,g.minutes) minutes
    FROM cp_assignment a JOIN cp_subject s USING(student_id,subject)
    LEFT JOIN cp_rollout r ON r.student_id=a.student_id LEFT JOIN cp_rollout g ON g.student_id='*'
    WHERE a.teacher_id=?1 AND (?2 IS NULL OR a.student_id=?2) AND (?3 IS NULL OR a.subject=?3)
      AND coalesce(r.desk,g.desk,0)=1 AND coalesce(r.daily,g.daily,0)=1
      AND 1=(SELECT count(*) FROM cp_assignment b WHERE b.student_id=a.student_id AND b.subject=a.subject)`,
    teacher,student,subject);
  if(!assigned.length)return null;
  const pending=await c.all(`SELECT DISTINCT v.student_id sid FROM cockpit_v_daily v
    JOIN cp_assignment a ON a.student_id=v.student_id AND a.subject=v.subject AND a.teacher_id=v.owner_id
    WHERE v.day=?1 AND v.owner_id=?2 AND v.track='system' AND v.first_at IS NULL
      AND (?3 IS NULL OR v.student_id=?3) AND (?4 IS NULL OR v.subject=?4)
      AND 1=(SELECT count(*) FROM cp_assignment b WHERE b.student_id=v.student_id AND b.subject=v.subject)`,day,teacher,student,subject);
  const ids=new Set(pending.map(x=>x.sid));
  const daily={...c,config:{...c.config,units:c.config.unitMinutes}};
  for(const [sid,settings] of new Map(assigned.map(a=>[a.sid,a]))){
    if(ids.has(sid))continue;
    const plan=await build(daily,sid,day,settings);
    if(plan?.series.some(r=>r.owner===teacher&&(!subject||r.subject===subject)&&r.required&&!r.submitted))ids.add(sid);
  }
  return [...ids];
}
function queueDay(c,sid,day,data){
  const {series,index}=data;
  const unseen=data.errors.filter(w=>!w.needsVariants&&!w.tracked);
  if(unseen.length)c.queue(`INSERT OR IGNORE INTO cp_learning_event(student_id,day,subject,kind,source_key,occurred_at)
    SELECT ?,?,j.value->>'$.s','original_review',j.value->>'$.i',? FROM json_each(?) j`,
    sid,day,c.now,JSON.stringify(unseen.map(w=>({s:w.subject,i:String(w.id)}))));
  for(const r of series){
    const old=index.get(key(r));
    const record={owner_id:r.owner,refs:JSON.stringify(ids(r.refs)),segments:JSON.stringify(r.segments),
      suggested:r.suggested,pinned:+r.pinned,paused:+r.paused,note:r.note};
    if(old&&Object.entries(record).every(([k,v])=>v===old[k]))continue;
    c.change(`INSERT INTO cp_plan_item(student_id,day,subject,step,owner_id,refs,segments,suggested,pinned,paused,note,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(student_id,day,subject,step) DO UPDATE SET
      owner_id=excluded.owner_id,refs=excluded.refs,segments=excluded.segments,suggested=excluded.suggested,
      pinned=excluded.pinned,paused=excluded.paused,note=excluded.note,updated_at=excluded.updated_at,version=cp_plan_item.version+1
      WHERE cp_plan_item.version=?`,sid,day,r.subject,r.step,...Object.values(record),c.now,r.version);
  }
  for(const old of index.values())if(!series.some(r=>key(r)===key(old))&&!old.pinned&&!old.paused)
    c.change('DELETE FROM cp_plan_item WHERE student_id=? AND day=? AND step=? AND subject=? AND version=?',
      sid,day,old.step,old.subject,old.version);
}
// Only actionable observations, once per subject/day, no clickstream.
async function signals(c,sid,day,data){
  const prev=await c.all(`SELECT * FROM cp_plan_item WHERE student_id=? AND day=date(?,'-1 day') AND step=5 AND paused=0`,sid,day);
  for(const r of data.series){
    if(r.paused||r.submitted)continue;
    const late=c.now>=timeAt(day,21*60)&&c.now<timeAt(day,22*60);
    const kind=r.step===1&&r.learned===r.total&&late?'read_without_quiz':
      r.step===5&&late&&prev.some(x=>x.subject===r.subject&&JSON.parse(x.refs).some(k=>r.refs.some(q=>q.id===k)))?'review_due':null;
    if(kind)c.queue(`INSERT OR IGNORE INTO cp_learning_event VALUES(?,?,?,?,?,?)`,sid,day,r.subject,kind,String(r.d||day),c.now);
  }
  const week=data.training.week-1;
  if(week>0&&week<=20&&data.training.weekDay===1)c.queue(`INSERT OR IGNORE INTO cp_learning_event
    SELECT student_id,?,subject,'week_late',?,? FROM cp_subject s WHERE student_id=?
    AND EXISTS(SELECT 1 FROM cp_plan_item prior WHERE prior.student_id=s.student_id AND prior.subject=s.subject
      AND prior.day=date(?,'-2 days') AND prior.step=4 AND prior.paused=0)
    AND NOT EXISTS(SELECT 1 FROM art_weekly_exams w WHERE w.student_id=s.student_id AND w.week_index=?
      AND w.practice=0 AND w.subject_key=s.subject AND w.status IN ('graded','awaiting_review'))`,
    artStudyWeek(data.training.startDate,week).weeklyDate,String(week),c.now,sid,day,week);
}
async function runtime(db,actor,now){
  const tx=await planner(db),today=shanghaiDay(now);
  const cfg=await tx.one('SELECT * FROM cockpit_config WHERE effective_on<=? ORDER BY effective_on DESC,version DESC LIMIT 1',today);
  check(cfg,409,'CONFIG_NOT_READY');
  return context(tx,actor,{today,windows:JSON.parse(cfg.windows_json),units:JSON.parse(cfg.unit_json),
    budget:cfg.budget,configVersion:cfg.version},Math.floor(now/1000));
}
export async function fiveCron(binding,now=Date.now()){
  const db=session(binding);
  const gate=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='cp_rollout'").first();
  if(!gate)return {planned:0,failed:0};
  const {results}=await db.prepare(`SELECT DISTINCT s.student_id FROM cp_subject s
    LEFT JOIN cp_rollout r ON r.student_id=s.student_id LEFT JOIN cp_rollout g ON g.student_id='*'
    WHERE coalesce(r.daily,g.daily,0)=1`).all();
  let planned=0,failed=0;
  for(const {student_id:sid} of results){
    try{
      const c=await runtime(db,{role:'site'},now);
      const settings=await rollout(db,sid);
      if(!settings.daily)continue;
      const day=c.config.today,data=await build(c,sid,day,settings);
      if(!data)continue;
      queueDay(c,sid,day,data);
      if(c.now>=timeAt(day,21*60))await signals(c,sid,day,data);
      await c.commit();
      planned++;
    }catch(e){failed++;console.warn('Daily schedule deferred',e.status||'DB');}
  }
  return {planned,failed};
}

export async function fiveApi(db,actor,req,path,p,now=Date.now()){
  const write=req.method==='POST';
  check(write||req.method==='GET',405,'INVALID_METHOD');
  if(write)check(req.headers.get('origin')===new URL(req.url).origin&&
    req.headers.get('content-type')?.startsWith('application/json'),403,'SCOPE_DENIED');
  const c=await runtime(db,actor,now);
  const b=write?await req.json():p;
  check(b&&typeof b==='object',400,'INVALID_INPUT');
  const sid=b.sid||actor.studentId,day=c.config.today;
  if(path==='five/flags'){
    c.allow('admin');
    if(sid!=='*')await c.enabled(sid);
    const current=await rollout(db,sid);
    if(!write){
      const unassigned=await c.all(`SELECT DISTINCT p.display_alias name,s.subject,e.kind,e.day FROM cp_learning_event e
        JOIN cp_subject s USING(student_id,subject) JOIN student_profiles p USING(student_id)
        JOIN cp_rollout r ON r.student_id=s.student_id AND r.signals=1
        WHERE e.kind IN ('week_late','review_due','read_without_quiz') AND e.day>=date(?,'-7 days') AND (?='*' OR s.student_id=?) AND
        (SELECT count(*) FROM cp_assignment a WHERE a.student_id=s.student_id AND a.subject=s.subject)<>1
        ORDER BY e.day DESC LIMIT 100`,day,sid,sid);
      return {...current,unassigned};
    }
    check(flags.every(k=>typeof b[k]==='boolean')&&(b.minutes===null||Number.isInteger(b.minutes)&&b.minutes>0&&b.minutes<=570),422,'INVALID_INPUT');
    check(current.version===b.version,409,'STALE_VERSION');
    if(b.inherit===true&&sid!=='*'&&current.version){
      c.change("DELETE FROM cp_rollout WHERE student_id=? AND version=?",sid,b.version);
      await c.commit();return {saved:true};
    }
    c.change(`INSERT INTO cp_rollout(student_id,desk,daily,signals,brief,minutes,updated_by,updated_at)
      VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(student_id) DO UPDATE SET desk=excluded.desk,daily=excluded.daily,
      signals=excluded.signals,brief=excluded.brief,minutes=excluded.minutes,updated_by=excluded.updated_by,
      updated_at=excluded.updated_at,version=version+1 WHERE version=?`,sid,...flags.map(k=>+b[k]),b.minutes,c.id,c.now,b.version);
    if(sid!=='*'&&b.daily){
      const data=await build(c,sid,day,b);
      if(data)queueDay(c,sid,day,data);
    }
    await c.commit();
    return {saved:true};
  }
  check(path==='five/day',404,'NOT_FOUND');
  c.allow('teacher','student');
  await c.enabled(sid);
  if(c.role==='teacher')await c.scope(sid,b.subject);
  if(write)c.allow('teacher');
  const settings=await rollout(db,sid);
  if((!settings.daily&&c.role==='teacher')||(!settings.desk&&c.role==='student')){
    check(!write,403,'SCOPE_DENIED');return null;
  }
  const data=await build(c,sid,day,settings,write?b:null);
  if(!data){check(!write,409,'CONFIG_NOT_READY');return null;}
  if(write){
    queueDay(c,sid,day,data);await c.commit();return {saved:true};
  }
  const {series,index,...rest}=data;
  for(const w of rest.errors)delete w.tracked;
  if(c.role==='teacher')return {day,summary:data.summary,
    series:series.filter(x=>x.subject===b.subject&&x.owner===c.id),
    homework:rest.tasks.filter(t=>t.subject===b.subject&&t.owner===c.id&&t.track==='teacher')
      .map(({id,submitted,grade,overdue,cases})=>({id,submitted,grade,overdue,cases}))};
  rest.tasks=rest.tasks.map(({owner,...task})=>task);
  return {day,...rest,daily:!!settings.daily,series:series.map(({pool,owner,note,version,...r})=>({...r,
    ...(!settings.daily?{paused:false,pinned:false,required:false,selectedRead:r.learned,segments:[],suggested:0,refs:pool?.filter(x=>x.d===r.d)||r.refs}:{})}))};
}

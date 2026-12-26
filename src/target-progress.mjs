// The original course and question-bank records own all scores. This module
// only joins their receipts to the day's recommendations.
import {artCycleAt} from './art-study-cycle.mjs';
import {TRAINING} from './art-training-calendar.mjs';
import {manualSource} from './cockpit-live/weekly-source.mjs';

export const short=k=>({physics:'phys',chemistry:'chem',biology:'bio'})[k]||k;
const parse=s=>{try{return JSON.parse(s)||[]}catch{return []}};
export const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const hour=(d,n)=>Date.parse(d+'T00:00:00+08:00')/1000+n*60;
const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const token=(k,id)=>k+':'+id;
export const origin=m=>JSON.stringify([m.mid??m.kind+':'+m.id,m.last,m.occurrences]);

export async function progress(all,sid,day,info){
  const [marks,attempts,bank,checks,events,edits,owners,week]=await Promise.all([
    all(`SELECT course,item_id,day_index,subject_key,date(learned_at,'+8 hours') learned
      FROM art_study_marks WHERE student_id=? AND course IN ('100d','120d')`,sid),
    all(`SELECT course,day_index d,subject_key k,mode,attempt_id id,submitted_at ts,
      date(submitted_at,'+8 hours') day,j.value->>'$.id' item,j.value->>'$.correct' correct,
      j.value->>'$.graded' graded,j.value->>'$.unanswered' blank,j.value->>'$.carriedForward' carry,
      result_json->>'$.short' short,result_json->>'$.queueOnly' queue,result_json->>'$.awaitingTeacher' pending,
      json_type(result_json,'$.selfDecisions') self
      FROM art_quiz_attempts a,json_each(a.result_json,'$.items') j WHERE student_id=? AND state='submitted'
      ORDER BY submitted_at`,sid),
    all(`SELECT question_id id,is_correct ok,grading_method method,practice_mode mode,submission_id receipt,
      created_at ts,date(created_at,'+8 hours') day FROM user_question_logs WHERE user_id=? ORDER BY created_at,rowid`,sid),
    all(`SELECT mistake_id mid,day,correct FROM art_mistake_checks WHERE student_id=? AND day=?`,sid,day),
    all(`SELECT e.kind,e.subject,e.day,e.source_key ref,e.occurred_at ts,
      EXISTS(SELECT 1 FROM user_qbank_submissions s WHERE s.user_id=e.student_id AND
        s.submission_id=CASE WHEN e.kind='target_round' THEN json_extract(e.source_key,'$[2]') END) submitted
      FROM cp_learning_event e WHERE e.student_id=?
      AND e.kind IN ('target_round','target_taught','week_late','review_due') ORDER BY occurred_at,rowid`,sid),
    all(`SELECT subject,step,paused,pinned,refs,owner_id FROM cp_plan_item WHERE student_id=? AND day=?`,sid,day),
    all('SELECT subject,count(*) n,max(teacher_id) tid FROM lesson_active_assignments WHERE student_id=? GROUP BY subject',sid),
    all(`SELECT subject_key k,week_index week FROM art_weekly_exams WHERE student_id=? AND practice=0 AND status IN ('graded','awaiting_review')`,sid)
  ]);
  const students=new Map(owners.filter(o=>o.n===1).map(o=>[short(o.subject),o.tid]));
  const active=edits.filter(x=>!x.owner_id||x.owner_id===students.get(x.subject));
  const paused=new Set(active.filter(x=>x.paused).map(x=>x.subject));
  const pinned=active.filter(x=>x.pinned&&!x.paused);
  const status=new Map(),done=new Set(),read=new Set(),rounds=new Map(),taught=new Set();
  const key=(course,id)=>token(course==='100d'?'card':'base',id);
  for(const x of marks){
    const id=key(x.course,x.item_id);
    read.add(id);
    if(x.learned===day)done.add(id);
    status.set(id,'已学未闭卷');
  }
  for(const x of attempts){
    if(!x.item||x.carry||x.short||x.queue)continue;
    const id=key(x.course,x.item);
    const pending=x.graded===0||x.pending||x.correct==null;
    status.set(id,pending?'待核验':x.blank?'未作答':x.correct?'已闭卷答对':'答错');
    if(x.day===day&&!x.blank)done.add(id);
  }
  const missed=new Set();
  for(const r of checks)missed.add(r.mid);
  const receipts=new Map();
  for(const x of bank){
    const id='bank:'+x.id;
    receipts.set(x.receipt+'|'+x.id,x);
    if(x.day===day)done.add(id);
    status.set(id,!['objective','smart','handwriting'].includes(x.method)?'待核验':x.ok?'已作答':'答错');
  }
  for(const event of events){
    if(event.kind==='target_taught')taught.add(parse(event.ref)[0]);
    if(event.kind!=='target_round')continue;
    const [src,id,receipt]=parse(event.ref);
    if(!src||!id)continue;
    const log=receipts.get(receipt+'|'+id);
    if(!rounds.has(src))rounds.set(src,new Map());
    const map=rounds.get(src);
    const verified=log&&log.mode==='online'&&['objective','smart'].includes(log.method)&&Date.parse(log.ts)>=event.ts*1000;
    // A same-day correction is practice only. A new miss always invalidates the pass.
    const last=map.get(id);
    if(verified&&log.ok&&last?.failed&&last.day===log.day)continue;
    if(log||event.submitted||!last)map.set(id,{passed:!!(verified&&log.ok),failed:!!(verified&&!log.ok),pending:!!event.submitted&&!verified,receipt,open:!event.submitted,day:log?.day||event.day});
  }
  const cycle=info.drills?artCycleAt(info.drills,day):null;
  const previous=cycle?.week-1;
  const issues=[];
  const issue=(subject,kind,title)=>{
    if(!issues.some(x=>x.subject===subject&&x.kind===kind))issues.push({subject,kind,title});
  };
  for(const m of marks){
    if(status.get(key(m.course,m.item_id))!=='已学未闭卷')continue;
    const start=m.course==='100d'?info.cards:info.drills;
    const current=start&&artCycleAt(start,day).currentLearningDay;
    if(current&&m.day_index<=current)issue(short(m.subject_key),'unclosed','已学未闭卷 · Day '+m.day_index);
  }
  for(const e of events){
    if(e.kind==='review_due'&&e.day>=shift(day,-1))issue(e.subject,e.kind,'连续两天漏做复盘');
    if(e.kind==='week_late'&&Number(e.ref)===previous&&!week.some(r=>short(r.k)===e.subject&&r.week===previous))
      issue(e.subject,e.kind,'第 '+previous+' 周周测逾期');
  }
  const past=await all(`SELECT day,step,subject,refs,suggested FROM cp_plan_item WHERE student_id=? AND day>=? AND day<?
    AND step IN (1,2,5) AND paused=0`,sid,shift(day,-7),day);
  const prior=past.filter(x=>x.step===5&&x.day===shift(day,-1));
  const owed=new Map();
  for(const r of past.filter(x=>x.step<3)){
    for(const id of parse(r.refs).slice(0,r.suggested)){
      const k=token(r.step===1?'card':'base',id);
      if(!status.has(k))owed.set(k,r.step===1?2:3);
    }
  }
  const arrears=[...owed.values()].reduce((a,b)=>a+b,0);
  return {status,done,read,checks:missed,rounds,taught,paused,pinned,students,issues,issue,week,previous,cycle,prior,arrears};
}

// Only an attempt linked to the same original and the authenticated learner
// can satisfy a round. A later failed grade supersedes a previous pass.
export function variantState(m,pool,progress){
  const rounds=progress.rounds.get(origin(m))||new Map();
  return pool.map(q=>{
    return {...q,...rounds.get(q.id),key:'bank:'+q.id};
  });
}

export async function fillCourse(all,sid,day,info,p,subjects,put){
  const cd=info.cards&&artCycleAt(info.cards,day).dayIndex;
  const pd=info.drills&&artCycleAt(info.drills,day).dayIndex;
  const ids=p.pinned.flatMap(r=>parse(r.refs));
  const horizon=subjects.size===1?30:subjects.size===2?15:7;
  const cards=cd||ids.length?await all(`SELECT item_id id,subject_key k,chapter label,sequence seq,day_index d,teacher_recite_content stem,teacher_images images
    FROM art_100d_items WHERE day_index BETWEEN ? AND ? OR item_id IN (SELECT value FROM json_each(?))
    ORDER BY day_index,sequence`,cd||0,cd?cd+horizon:0,JSON.stringify(ids)):[];
  const drills=pd||ids.length?await all(`SELECT question_id id,subject_key k,module label,sequence seq,training_day d,stem,images,options
    FROM ${TRAINING} WHERE training_day BETWEEN ? AND ? OR question_id IN (SELECT value FROM json_each(?))
    ORDER BY training_day,sequence`,pd||0,pd?pd+horizon:0,JSON.stringify(ids)):[];
  const queues=new Map();
  for(const [group,list,current] of [[0,cards,cd],[1,drills,pd]]){
    for(const r of list){
      const sub=short(r.k);
      if(subjects.size&&!subjects.has(sub)||p.paused.has(sub))continue;
      const key=(group?'base:':'card:')+r.id;
      const edit=p.pinned.find(x=>x.step===group+1&&x.subject===sub);
      if(edit&&!parse(edit.refs).includes(r.id))continue;
      const advance=r.d>current;
      if(!edit&&(!current||r.d<current||p.status.has(key)&&!p.done.has(key)))continue;
      const bucket=(edit?0:advance?2:1)+'/'+sub;
      if(!queues.has(bucket))queues.set(bucket,[]);
      queues.get(bucket).push({...r,key,group,sub,edit:!!edit,advance});
    }
  }
  for(const tier of [0,1,2]){
    const keys=[...queues.keys()].filter(k=>k.startsWith(tier+'/')).sort();
    if(!keys.length)continue;
    const offset=Math.floor(Date.parse(day)/86400000)%keys.length;
    const lanes=keys.slice(offset).concat(keys.slice(0,offset)).map(k=>{
      const q=queues.get(k),out=[],cards=q.filter(r=>!r.group),drills=q.filter(r=>r.group);
      while(cards.length||drills.length){if(cards.length)out.push(cards.shift());if(drills.length)out.push(drills.shift());}
      return out;
    });
    while(lanes.some(q=>q.length)){
      for(const lane of lanes){
        const r=lane.shift();
        if(!r)continue;
        if(put(r)===false)return;
      }
    }
  }
}

export function measure(plan,day,now){
  const {tasks,budget,reserved,issues,gaps,missing,exam,assignedDone,assignedMinutes}=plan;
  const core=tasks.filter(x=>!x.extra),finished=core.filter(x=>x.done);
  const minutes=core.reduce((n,x)=>n+x.minutes,0)+reserved;
  const actual=finished.reduce((n,x)=>n+x.minutes,0)+assignedMinutes;
  const days=Math.max(0,Math.ceil((Date.parse(exam)-Date.parse(day))/86400000));
  const elapsed=Math.min(1,Math.max(0,(now/1000-hour(day,510))/(12*3600)));
  const debt=Math.max(0,budget-actual);
  const catchUp=Math.ceil(plan.arrears/Math.max(1,Math.min(7,days)));
  const behind=plan.arrears>0||minutes<budget||actual+Math.max(3,budget*0.12)<budget*elapsed;
  const blocked=minutes<budget&&gaps.length>0;
  return {budget,minutes,actual,items:core.length+plan.assigned,finished:finished.length+assignedDone,
    debt,days,exam,arrears:plan.arrears,catchUp,pace:blocked?'缺题阻塞':behind?'落后需追赶':'正常',
    flags:[!actual||behind,issues.length>0,gaps.length>0,missing.length>0]};
}

export async function nextLesson(all,sid,subject,tid,day,now){
  const end=shift(day,120);
  const [row]=await all(`SELECT lesson_key id,lesson_date day,start_minute a,end_minute b FROM ${manualSource(day,end)}
    WHERE student_id=?1 AND subject=?2 AND teacher_id=?3 AND lesson_type='regular' AND status='scheduled'
    AND lesson_date BETWEEN ?4 AND ?5 AND (lesson_date>?4 OR start_minute>=?6)
    UNION ALL SELECT r.id,r.lesson_date,r.start_minute,r.end_minute FROM lesson_reservations r
    LEFT JOIN user_lesson_plans p ON p.lesson_id=r.lesson_id
    LEFT JOIN art_daily_tasks d ON d.task_id=r.task_id
    LEFT JOIN art_student_profiles f ON f.profile_id=d.profile_id
    WHERE r.student_id=?1 AND r.subject=?2 AND r.teacher_id=?3
    AND ((r.source='score' AND p.status<>'cancelled' AND p.user_id=r.student_id AND p.subject=r.subject AND p.lesson_date=r.lesson_date)
      OR (r.source='art' AND f.student_id=r.student_id AND f.is_demo=0 AND d.task_date=r.lesson_date))
    AND r.lesson_date BETWEEN ?4 AND ?5 AND (r.lesson_date>?4 OR r.start_minute>=?6)
    ORDER BY 2,3 LIMIT 1`,sid,subject,tid,day,end,Math.ceil((now/1000-hour(day,0))/60));
  return row?{id:row.id,label:row.day+' '+hh(row.a)+'–'+hh(row.b)}:null;
}

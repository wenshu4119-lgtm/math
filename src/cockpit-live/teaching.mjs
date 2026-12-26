import {manualSource,shiftDay} from './weekly-source.mjs';
import {check} from '../cockpit-phase2/base.mjs';
import {shanghaiDay} from '../cockpit-phase1/config.mjs';
import {planner} from '../cockpit-phase1/d1.mjs';
import {subjectScore,compareTotal} from './score-sources.mjs';

const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const parsed=(s,f=[])=>{try{return JSON.parse(s)??f}catch{return f}};
export const cleanText=v=>typeof v==='number'?String(v):typeof v==='string'?v.trim():
  Array.isArray(v)?v.map(cleanText).filter(Boolean).join('；'):
  v&&typeof v==='object'?['title','text','body','content','description','latex','runs','answer','formula','explanation','reason','detail','steps'].map(k=>cleanText(v[k])).filter(Boolean).join(' '):'';

// Use the same projection as the settlement ledger. Pick the next class for
// the student and subject BEFORE restricting the result to the requesting teacher.
export async function teachingRows(db,actor,now,sid=null,subject=null){
  check(actor.role==='teacher',403,'SCOPE_DENIED');
  return timetable(db,actor,now,sid,subject,false);
}

// The preview can read the timetable but receives no teacher capability,
// lesson token, staff identity key or preparation-library access.
export async function previewSchedule(db,actor,now,sid){
  check(actor.sessionAccount&&actor.role==='admin'&&!!sid,403,'SCOPE_DENIED');
  const rows=await timetable(db,actor,now,sid,null,true);
  return rows.map(r=>({subject:r.subject,label:r.label,minutes:r.minutes,teacher:r.teacherName}));
}

async function timetable(db,actor,now,sid,subject,preview){
  const owners=preview?'lesson_active_assignments':'cp_assignment';
  const today=shanghaiDay(now),end=shiftDay(today,366);
  const minute=Math.floor((now-Date.parse(today+'T00:00:00+08:00'))/60000);
  const {results}=await db.prepare(`WITH slots AS (
    SELECT m.student_id sid,m.subject,m.teacher_id teacher,m.lesson_key id,m.lesson_date day,
      m.start_minute a,m.end_minute b,m.status,m.version rev FROM ${manualSource(today,end)} m
    WHERE m.lesson_type='regular' AND (m.status='scheduled' OR (m.status='completed' AND m.lesson_date=?1))
    UNION ALL
    SELECT r.student_id,r.subject,r.teacher_id,r.id,r.lesson_date,r.start_minute,r.end_minute,'scheduled',r.version
    FROM lesson_reservations r LEFT JOIN user_lesson_plans p ON p.lesson_id=r.lesson_id
    LEFT JOIN art_daily_tasks d ON d.task_id=r.task_id LEFT JOIN art_student_profiles f ON f.profile_id=d.profile_id
    WHERE (r.source='score' AND p.status<>'cancelled' AND p.user_id=r.student_id AND p.subject=r.subject AND p.lesson_date=r.lesson_date)
       OR (r.source='art' AND f.student_id=r.student_id AND f.is_demo=0 AND d.task_date=r.lesson_date)
    ), eligible AS (
      SELECT x.*,g.signals,g.brief,g.version gate,p.display_alias name,t.display_name teacherName,
        (x.status='scheduled' AND (x.day>?1 OR x.b>?2)) pending,
        (SELECT count(*) FROM ${owners} a WHERE a.student_id=x.sid AND a.subject=x.subject) owners,
        (EXISTS(SELECT 1 FROM ${owners} a WHERE a.student_id=x.sid AND a.subject=x.subject AND a.teacher_id=x.teacher)
         OR EXISTS(SELECT 1 FROM cp_weekly_cover v WHERE v.lesson_key=x.id AND v.student_id=x.sid AND v.subject=x.subject AND v.teacher_id=x.teacher)
         OR EXISTS(SELECT 1 FROM cockpit_weekly_template w JOIN cp_weekly_ranges z USING(template_id)
           WHERE w.student_id=x.sid AND w.subject=x.subject AND w.teacher_id=x.teacher AND w.handover_key IS NOT NULL
             AND x.day BETWEEN w.effective_from AND z.last_day AND x.id='manual:'||w.series_id||'-'||strftime('%Y%m%d',date(x.day,'-6 days','weekday 1')))) valid
      FROM slots x ${preview?'LEFT ':''}JOIN cp_subject s ON s.student_id=x.sid AND s.subject=x.subject
      ${preview?'LEFT ':''}JOIN cp_rollout g ON g.student_id=x.sid JOIN student_profiles p ON p.student_id=x.sid
      JOIN users t ON t.id=x.teacher AND t.status='active' AND t.role='teacher'
      WHERE ${preview?'1':'(g.signals=1 OR g.brief=1)'} AND x.day BETWEEN ?1 AND ?3
        AND (?4 IS NULL OR x.sid=?4) AND (?5 IS NULL OR x.subject=?5)
    ), ranked AS (
      SELECT *,row_number() OVER(PARTITION BY sid,subject ORDER BY pending DESC,day,a,id) pos FROM eligible
    )
    SELECT * FROM ranked WHERE ${preview?'pos=1 AND pending=1':'teacher=?6'} AND owners=1 AND valid=1 ORDER BY day,a,id`)
    .bind(today,minute,end,sid,subject,...(preview?[]:[actor.accountId])).all();
  if(preview)return results.map(r=>({subject:r.subject,label:r.day+' '+hm(r.a)+'–'+hm(r.b),minutes:r.b-r.a,teacherName:r.teacherName}));
  return results.map(r=>({sid:r.sid,subject:r.subject,name:r.name,id:r.id,
    label:r.day+' '+hm(r.a)+'–'+hm(r.b),minutes:r.b-r.a,
    token:JSON.stringify([r.id,r.day,r.a,r.b,r.rev,r.teacher,r.gate]),
    next:r.pos===1&&!!r.pending,signals:!!r.signals,brief:!!r.brief}));
}

export async function teachingIndex(db,actor,req){
  check(req.method==='GET',405,'INVALID_METHOD');
  const rows=await teachingRows(db,actor,Date.now());
  return rows.filter(r=>r.brief||r.signals&&r.next);
}

export function scoreIssues(progress,sources,board){
  const scores=[];
  for(const item of sources.values()){
    const s=subjectScore(item.subject,item,board);
    scores.push({...s,subject:item.subject});
    if(s.alert)progress.issue(item.subject,'score-gap','人工预估和正式实测相差 '+Math.abs(s.delta)+' 分');
  }
  const total=compareTotal(scores);
  if(total.alert)for(const s of scores)if(s.delta!=null&&s.delta!==0)
    progress.issue(s.subject,'total-gap','可比科目合计预估和实测相差 '+Math.abs(total.delta)+' 分，复核本科。');
  for(const slot of board?.slots||[])if(slot.number!==19&&slot.alert)
    progress.issue('math','item-gap-'+slot.slotId,'第 '+slot.slotId+' 题预估 '+slot.manual+' 分，实测 '+slot.actual+' 分。');
}

export function studyText(s){
  const x=parsed(s,{});
  return cleanText(x.step_by_step||x.solutionSteps||x.solution_steps||x.steps||x.analysis||
    x.methods?.[0]?.steps||x.dimensions?.stepByStep||x.dim5?.steps||x.dim5||x.explanation);
}
export function answerOf(item){
  if(!item)return '';
  const parts=item.parts||[];
  if(parts.length)return parts.map(x=>cleanText(x.submitted)||'（空）').join('；');
  return cleanText(item.submitted);
}
export const media=(s,k)=>parsed(s).map(x=>String(x?.key||x?.url||x).split('/').at(-1))
 .filter(x=>/^[a-f0-9]{64}\.webp$/.test(x)).map(x=>'/api/v1/art-'+k+'/images/'+x);

// Only the exact task's submitted text is available for a free-form teacher
// assignment. Never turn a whole submission into invented per-question answers.
export async function teacherErrors(all,sid,p){
  const rows=await all(`SELECT c.case_id id,c.wrong_key source,t.subject,t.title,t.slot_id slot,c.red_at,
    s.answer_json raw, g.feedback, q.stem_text stem,q.options_json options,q.answer_text answer,
    q.analysis_text analysis,q.math_study_json study,q.manual_node_id node,q.question_type type,
    v.question_key variant,v.answer_text variantAnswer,v.completed_at failed,vq.stem_text variantStem,
    vq.answer_text variantKey,vq.analysis_text variantAnalysis
    FROM cockpit_correction c JOIN cockpit_task t ON t.task_id=c.task_id
    JOIN cockpit_v_correction cv ON cv.case_id=c.case_id
    LEFT JOIN cockpit_submission s ON s.task_id=c.task_id AND s.round_no=1
    LEFT JOIN cockpit_grade g ON g.task_id=c.task_id AND g.round_no=1
    LEFT JOIN question_bank q ON c.wrong_key LIKE 'bank:%' AND q.q_id=substr(c.wrong_key,6) AND q.subject_key=t.subject
    LEFT JOIN cockpit_variant v ON v.case_id=c.case_id AND v.light IN ('red','yellow')
    LEFT JOIN question_bank vq ON vq.q_id=substr(v.question_key,6) AND vq.subject_key=t.subject
    WHERE t.student_id=? AND t.state='released' AND t.track='teacher' AND cv.closed=0
      AND (t.slot_id IS NULL OR t.slot_id NOT LIKE '19%') ORDER BY c.red_at DESC`,sid);
  const result=new Map();
  for(const r of rows){
    const key='teacher:'+r.id;
    if(!result.has(key))result.set(key,{kind:'assignment',subject:r.subject,title:r.title,reason:'答错',why:'老师已标记为专项错题。',
      evidence:key,taught:p.taught.has(key),stem:r.stem||'请查阅原专项任务',options:parsed(r.options),
      response:cleanText(parsed(r.raw,{}).answer),whole:true,answer:r.answer,
      analysis:r.analysis||studyText(r.study),feedback:r.feedback,node:r.node,type:r.type,
      original:r.source,failedStems:[],failed:0,alternatives:[],cards:[]});
    if(r.variant){
      const id=JSON.stringify(['retry',r.id,r.variant,r.failed]);
      result.set(id,{kind:'variant',subject:r.subject,title:r.title+' · 变式再错',reason:'答错',why:'变式复练仍未达标。',
        evidence:id,taught:p.taught.has(id),stem:r.variantStem,response:r.variantAnswer,answer:r.variantKey,
        analysis:r.variantAnalysis,original:r.variant,failedStems:[],failed:1,cards:[],alternatives:[]});
    }
  }
  return [...result.values()];
}

export async function markExplained(db,actor,lesson,item,b,now,rev){
  check(item&&!item.taught&&b.lesson===lesson.id&&b.action==='taught'&&b.token===lesson.token,409,'STALE_VERSION');
  const tx=await planner(db);
  check(tx.revision===rev,409,'STALE_VERSION');
  const fresh=(await teachingRows(db,actor,now,lesson.sid,lesson.subject)).find(r=>r.token===lesson.token);
  check(fresh&&(fresh.brief||fresh.signals&&fresh.next),403,'SCOPE_DENIED');
  tx.assertSQL("EXISTS(SELECT 1 FROM users WHERE id=? AND role='teacher' AND status='active')",actor.accountId);
  tx.change(`INSERT INTO cp_learning_event(student_id,day,subject,kind,source_key,occurred_at)
    SELECT ?,?,?,'target_taught',?,? WHERE NOT EXISTS(SELECT 1 FROM cp_learning_event WHERE student_id=? AND subject=?
    AND kind='target_taught' AND json_extract(source_key,'$[0]')=?)`,
    lesson.sid,shanghaiDay(now),lesson.subject,JSON.stringify([item.evidence,lesson.id,actor.accountId]),Math.floor(now/1000),
    lesson.sid,lesson.subject,item.evidence);
  await tx.commit();
  return {saved:true};
}

// Published teacher preparation data is obtained through the existing protected
// GET handler. Only the learner's own attempt and document ID are looked up here.
export async function linkHandouts(env,req,actor,lesson,items){
  if(lesson.subject!=='math'||actor.trial||!env?.SENIOR_MATH_HANDOUT_DB)return false;
  const {handleSeniorMathHandouts}=await import('../senior-math-handouts.mjs');
  async function prep(path){
    const url=new URL('/api/teacher/prep/'+path,req.url);
    const request=new Request(url,{headers:{cookie:req.headers.get('cookie')||''}});
    const response=await handleSeniorMathHandouts(request,env,url,{});
    return response.ok?response.json():null;
  }
  try{
    const access=await prep('access');
    if(!access?.subjects?.includes('math'))return false;
    if(!items.some(x=>x.kind==='handout'))return true;
    const index=await prep('documents');
    if(!index?.runId)return false;
    const wanted=items.filter(x=>x.kind==='handout');
    const {results}=await env.SENIOR_MATH_HANDOUT_DB.prepare(`SELECT q.id,q.document_id,
      (SELECT a.answer_json FROM senior_math_handout_student_attempts a WHERE a.run_id=q.run_id AND a.student_id=?2
       AND a.question_id=q.id AND a.correct=0 ORDER BY a.rowid DESC LIMIT 1) answer
      FROM senior_math_handout_student_questions q WHERE q.run_id=?1 AND q.id IN (SELECT value FROM json_each(?3))`)
      .bind(index.runId,lesson.sid,JSON.stringify(wanted.map(x=>x.original))).all();
    const docs=new Map();
    for(const row of results){
      const item=wanted.find(x=>x.original===row.id);
      if(!item||!index.documents.some(x=>x.id===row.document_id))continue;
      if(!docs.has(row.document_id))docs.set(row.document_id,await prep('questions?'+new URLSearchParams({runId:index.runId,documentId:row.document_id})));
      const q=docs.get(row.document_id)?.questions?.find(x=>x.id===row.id);
      if(!q)continue;
      const attempt=parsed(row.answer,{});
      item.response=cleanText(attempt.answer||attempt.answers||attempt.working);
      if(item.response)item.reason='答错';
      item.title='讲义回填 · 第 '+q.ordinal+' 题';
      item.stem=cleanText(q.stem);item.options=q.options.map(x=>cleanText(x.runs));
      item.answer=q.answerText||cleanText(q.answer);
      item.analysis=q.explanation.map(x=>x.title+' '+cleanText(x.runs)).join('\n');
      item.pictures=q.stem.map(x=>x.url).filter(u=>u?.startsWith('/api/teacher/prep/assets/'));
      item.document=row.document_id;
    }
    return true;
  }catch{return false;}
}

export function makeBrief(lesson,must,issues,tasks,now,prep){
  const pending=must.filter(x=>!x.taught);
  const estimate=Math.min(lesson.minutes,pending.length*6+issues.length*2+(pending.length||tasks.length?10:0));
  const minutes=Math.min(estimate,issues.length*2);
  const practice=Math.min(10,estimate-minutes);
  const overview={wrong:pending.filter(x=>x.reason==='答错').length,
    blank:pending.filter(x=>x.reason==='未作答').length,unknown:pending.filter(x=>!['答错','未作答'].includes(x.reason)).length,
    pending:pending.length,estimate,process:minutes,explain:estimate-minutes-practice,practice};
  const seen=new Set();
  const drills=[];
  for(const m of pending){
    const same=m.alternatives.filter(q=>!seen.has(q.id)&&q.id!==m.original);
    const selected=same.slice(0,3);
    for(const v of selected)seen.add(v.id);
    drills.push({title:m.title,inClass:selected.length>=3?selected.shift():null,after:selected,short:selected.length<2});
  }
  const practiceOnly=tasks.filter(t=>t.group===1&&!t.done&&!seen.has(t.key.slice(5))&&t.content)
    .slice(0,3).map(x=>({title:x.title,stem:x.content,options:x.options,pictures:x.media}));
  return {lesson,overview,issues,must,drills,practiceOnly,prep,createdAt:now,
    sections:['本节学情与建议用时','过程问题清单','课上必讲错题包','当堂巩固与课后同类变式','课上已讲与复测']};
}


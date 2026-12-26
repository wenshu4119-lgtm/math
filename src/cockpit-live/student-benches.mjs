// Read models for the opted-in student only. Never take an owner from the URL.
import {MATH_SLOTS} from './math-slot-map.mjs';
import {getMembershipAccess,membershipAllows} from '../membership-api.mjs';
import {defaults} from './roi-engine.mjs';
import {canArchiveForStudent} from '../student-file-archive.mjs';
import {shanghaiDay} from '../cockpit-phase1/config.mjs';
const fail=()=>{throw Object.assign(Error('SCOPE_DENIED'),{status:403})};
const scope='SELECT subject FROM cp_subject WHERE student_id=?1';
const causes=['盲区丢分','回生丢分','执行损耗','策略损耗'];
const available='SELECT profile_id FROM art_student_profiles WHERE student_id=?1 AND is_demo=0';

async function materials(query){
 const slots=await query(`SELECT slot_id slot,tier FROM cockpit_slot WHERE paper='math-v1' AND subject='math'
   AND question_no<19 AND 'math' IN (${scope}) ORDER BY question_no,part`);
 const nodes=Object.create(null);
 for(const {slot,tier} of slots){
   const rule=MATH_SLOTS[slot];
   if(rule&&!rule.blocked)for(const id of rule.nodes)(nodes[id]??=[]).push({slot,tier});
 }
 const rates=await query(`WITH latest AS (
   SELECT node_id node,submission_id batch,is_correct ok,created_at at,
   dense_rank() OVER(PARTITION BY node_id ORDER BY created_at DESC,submission_id DESC) n
   FROM user_question_logs WHERE user_id=?1 AND practice_mode='online' AND grading_method IN ('objective','smart')
   AND is_correct IS NOT NULL AND subject IN (${scope}))
   SELECT node,sum(ok) correct,count(*) total FROM latest WHERE n=1 GROUP BY node`);
 return {nodes,rates};
}
async function papers(query,offset,db,actor){
 const access=await getMembershipAccess(db,actor);
 const canWrite=access.premium&&membershipAllows(access,'art_culture','all',{fullSprint:true});
 const [profile]=await query(`SELECT profile_id id FROM art_student_profiles WHERE student_id=?1 AND is_demo=0
   ORDER BY (substr(profile_id,1,6)='recit_'),updated_at DESC LIMIT 1`);
 const rows=await query(`SELECT * FROM (
    SELECT 'weekly' type,exam_id id,week_index week,subject_key subject,opens_on day,status,practice,
      NULL title,CASE WHEN status='graded' THEN json_extract(result_json,'$.points') END score,
      CASE WHEN status='graded' THEN json_extract(result_json,'$.total') END maximum
      FROM art_weekly_exams WHERE student_id=?1 AND subject_key IN (${scope}) AND status IN ('graded','awaiting_review','active','submitted')
    UNION ALL SELECT 'gaokao',attempt_id,week_index,subject_key,opens_on,status,0,title,
      CASE WHEN status='graded' THEN score END,total_points
      FROM art_gaokao_weekly_attempts WHERE student_id=?1 AND subject_key IN (${scope}) AND status<>'abandoned'
    UNION ALL SELECT 'mock',attempt_id,NULL,json_extract(paper_json,'$.subject'),
      substr(coalesce(graded_at,submitted_at,started_at),1,10),status,0,json_extract(paper_json,'$.title'),
      CASE WHEN status='graded' THEN score END,total_points
      FROM art_mock_attempts WHERE student_id=?1 AND status IN ('active','submitted','graded','awaiting_review')
       AND json_extract(paper_json,'$.subject') IN (${scope})
    UNION ALL SELECT 'external',mock_id,NULL,json_extract(subject_scores_json,'$[0].subjectKey'),scheduled_date,status,0,
      exam_title,total_score,max_total_score FROM art_mock_exams WHERE profile_id IN (${available})
       AND exam_mode='external_paper' AND json_extract(subject_scores_json,'$[0].subjectKey') IN (${scope})
    UNION ALL SELECT 'school',score_id,NULL,subject_key,exam_date,'graded',0,exam_name,score_obtained,max_score
      FROM school_exam_scores WHERE student_id=?1 AND subject_key IN (${scope})
  ) ORDER BY day DESC,id LIMIT 21 OFFSET ?2`,offset);
 return {profile:canWrite?profile?.id??null:null,hasProfile:!!profile,photo:canArchiveForStudent(actor),
   rows:rows.slice(0,20),more:rows.length>20};
}

async function practice(query,offset,day){
 const rows=await query(`SELECT t.task_id id,t.subject,t.slot_id slot,t.track,t.source,t.qty,t.minutes,t.day,t.due_at due,
     count(CASE WHEN t.track='teacher' AND u.role='teacher' THEN 1 END) OVER() teacherTotal,
     count(CASE WHEN t.track='teacher' AND u.role='teacher' AND v.first_at IS NOT NULL THEN 1 END) OVER() teacherDone,
     CASE WHEN t.version=1 THEN t.created_at END released,t.created_at created,u.role author,v.first_at submitted,
     v.latest_grade IS NOT NULL graded
   FROM cockpit_task t JOIN cockpit_v_daily v ON v.task_id=t.task_id AND v.student_id=t.student_id
   LEFT JOIN users u ON t.created_by=u.id
   WHERE t.student_id=?1 AND t.subject IN (${scope}) AND t.state='released' AND t.day<=?2
     AND (t.subject<>'math' OR t.slot_id IS NULL OR t.slot_id NOT LIKE '19%')
   ORDER BY v.first_at IS NOT NULL,t.day DESC,t.task_id LIMIT 21 OFFSET ?3`,day,offset);
 return {teacherTotal:rows[0]?.teacherTotal??0,teacherDone:rows[0]?.teacherDone??0,
   rows:rows.slice(0,20).map(({teacherTotal,teacherDone,...t})=>t),more:rows.length>20};
}

// Keep the original two-date check distinct from the subsequent verified variants.
export function reviewedVariants(attempts,checked,last,timed){
 const trials=attempts.filter(a=>a.kind==='start'&&a.submitted&&a.day>=last);
 const wins=trials.filter(a=>a.day>=checked&&a.ok===true);
 return new Set(wins.map(a=>a.item)).size>=2&&trials.every(a=>a.ok!=null)&&
   wins.some(a=>a.phase==='timed'&&a.seconds>0&&a.seconds<=timed*60)&&trials.at(-1)?.ok===true;
}
async function mistakes(query,offset,params,now,readEvents){
 const filters=['subject','source','reason','progress'].map(k=>params.get(k)||'');
 const originals=await query(`SELECT id,checked_on checked,last_on last FROM art_mistakes m
   WHERE student_id=?1 AND subject='math' AND kind='120d' AND streak>=2 AND checked_on IS NOT NULL
     AND pending_answer IS NULL AND subject IN (${scope}) AND
     (SELECT count(DISTINCT c.day) FROM art_mistake_checks c WHERE c.student_id=?1 AND c.mistake_id=m.id
       AND c.correct=1 AND c.day>m.last_on)>=2`);
 const passed=[];
 if(originals.length){
   const events=await readEvents();
   const timed=events.findLast(e=>e.kind==='policy')?.policy?.timed??defaults.timed;
   for(const m of originals)if(reviewedVariants(events.filter(a=>a.focus==='wrong:'+m.id),m.checked,m.last,timed))passed.push(m.id);
 }
 const list=await query(`WITH history AS (
    SELECT 'a'||m.id id,m.subject subject,m.last_on day,m.kind kind,
     CASE WHEN m.kind IN ('weekly','gaokao') THEN 'weekly' WHEN m.kind='mock' THEN 'mock'
       WHEN m.kind='handout' THEN 'handout' WHEN m.kind='100d' OR m.kind='classic' THEN 'recitation' ELSE m.source END source,
     m.slot place, NULL paperSlot, NULL reason, m.occurrences occurrences,
     CASE WHEN m.pending_answer IS NOT NULL THEN 'checking'
       WHEN m.id IN (SELECT value FROM json_each(?8)) THEN 'stable'
       WHEN m.streak>=2 THEN 'original' WHEN m.streak=1 THEN 'working'
       WHEN EXISTS(SELECT 1 FROM art_mistake_checks c WHERE c.student_id=?1 AND c.mistake_id=m.id AND c.correct=1) THEN 'again'
       WHEN m.checked_on IS NOT NULL THEN 'working' ELSE 'todo' END progress,
     CASE WHEN m.kind='120d' THEN (SELECT sequence FROM art_120d_questions WHERE question_id=m.item AND subject_key=m.subject)
       WHEN m.kind='100d' THEN (SELECT sequence FROM art_100d_items WHERE item_id=m.item AND subject_key=m.subject) END seq,
     CASE WHEN m.kind='120d' THEN (SELECT json_extract(i.value,'$.unanswered') FROM art_quiz_attempts a,json_each(a.result_json,'$.items') i
       WHERE a.student_id=?1 AND a.attempt_id=m.attempt AND json_extract(i.value,'$.id')=m.item LIMIT 1) END blank,
     NULL task
     FROM art_mistakes m WHERE m.student_id=?1 AND m.subject IN (${scope})
    UNION ALL
    SELECT 'c'||c.case_id,t.subject,date(c.red_at,'unixepoch','+8 hours'),'correction','homework',NULL,t.slot_id,NULL,1,
      CASE WHEN v.closed=1 THEN 'stable' WHEN c.corrected_at IS NOT NULL THEN 'working' ELSE 'todo' END,NULL,NULL,t.task_id
      FROM cockpit_task t JOIN cockpit_correction c USING(task_id) JOIN cockpit_v_correction v USING(case_id)
      WHERE t.student_id=?1 AND t.subject IN (${scope}) AND t.state='released'
    UNION ALL
    SELECT 'l'||t.task_id,t.subject,t.day,'late','overdue',NULL,t.slot_id,NULL,1,
      CASE WHEN v.first_at IS NULL THEN 'todo' ELSE 'submitted' END,NULL,NULL,t.task_id
      FROM cockpit_task t JOIN cockpit_v_daily v USING(task_id) WHERE t.student_id=?1 AND v.student_id=?1
      AND t.state='released' AND t.track='teacher' AND t.subject IN (${scope}) AND t.due_at<?2 AND (v.first_at IS NULL OR v.first_at>t.due_at)
    UNION ALL
    SELECT 'w'||w.week||':'||j.key,'math',w.week,'weekloss','weekly',NULL,j.value->>'$.slotId',j.value->>'$.reason',1,
      CASE WHEN j.value->>'$.reason'='回生丢分' THEN 'again' ELSE 'todo' END,NULL,NULL,NULL
      FROM cp_roi_week w,json_each(w.snapshot,'$.items') j WHERE w.student_id=?1 AND w.kind='weekly'
       AND 'math' IN (${scope}) AND j.value->>'$.earned'<j.value->>'$.full' AND j.value->>'$.slotId' NOT LIKE '19%'
    UNION ALL
    SELECT 'b'||w.wrong_id,w.subject_key,w.last_wrong_date,'book','practice',NULL,NULL,NULL,w.wrong_count,
      CASE WHEN w.pass_streak>=2 THEN 'original' WHEN w.pass_streak>0 THEN 'working' ELSE 'todo' END,NULL,NULL,NULL
      FROM art_wrong_book w WHERE w.profile_id IN (${available}) AND w.subject_key IN (${scope}) AND
       NOT EXISTS(SELECT 1 FROM art_mistakes m WHERE m.student_id=?1 AND m.subject=w.subject_key AND m.item=w.q_id)
  ) SELECT subject,day,kind,source,place,paperSlot,reason,occurrences,progress,seq,blank,task FROM history
    WHERE (?3='' OR subject=?3) AND (?4='' OR source=?4) AND (?5='' OR coalesce(nullif(reason,''),'unknown')=?5)
      AND (?6='' OR progress=?6) ORDER BY day DESC,id LIMIT 21 OFFSET ?7`,Math.floor(now/1000),...filters,offset,JSON.stringify(passed));
 return {rows:list.slice(0,20).map(r=>({...r,reason:causes.includes(r.reason)?r.reason:null})),more:list.length>20};
}

export async function readBench(db,actor,url,now,readEvents){
 const sid=actor.studentId;
 if(!sid||actor.role!=='student'||!actor.sessionAccount||!actor.accountId)fail();
 // Enforce the authenticated account again even when this helper is used by itself.
 const query=async(sql,...args)=>(await db.prepare(sql).bind(sid,...args).all()).results;
 const enrolled=await query(`SELECT s.subject FROM cp_subject s JOIN users u ON u.student_id=s.student_id
   JOIN cp_rollout r ON r.student_id=u.student_id AND r.desk=1
   WHERE s.student_id=?1 AND u.id=?2 AND u.status='active' AND u.role='student'`,actor.accountId);
 if(!enrolled.length)fail();
 const p=url.searchParams,kind=p.get('bench');
 const page=Number(p.get('page')||1);
 if(!Number.isSafeInteger(page)||page<1||page>100000)fail();
 const offset=(page-1)*20;
 const result=kind==='papers'?await papers(query,offset,db,actor):kind==='nodes'?await materials(query):
   kind==='practice'?await practice(query,offset,shanghaiDay(now)):kind==='review'?await mistakes(query,offset,p,now,()=>readEvents(db,sid,shanghaiDay(now))):fail();
 return {...result,subjects:enrolled.map(s=>s.subject),page};
}

import {EN_SLOTS_DEF} from './english-cockpit.mjs';

// Called only after handleSix has resolved the authenticated student and subject grants.
export async function subjectDay(db,sid,keys,day){
  const bind=(sql,...args)=>db.prepare(sql).bind(sid,JSON.stringify(keys),...args);
  const allowed='(SELECT value FROM json_each(?2))';
  const [tasks,errors,marks,pending,config]=await db.batch([
    bind(`SELECT t.subject,t.task_id id,t.title,t.minutes,t.day,t.due_at due,
        v.first_at IS NOT NULL submitted,v.latest_grade IS NOT NULL graded,
        v.cases_linked>v.cases_closed AND v.latest_grade IS NOT NULL correction
      FROM cockpit_task t JOIN cockpit_v_daily v ON t.task_id=v.task_id AND t.student_id=v.student_id
      WHERE t.student_id=?1 AND t.subject IN ${allowed} AND t.track='teacher' AND t.state='released'
        AND t.day<=?3 AND (t.subject<>'math' OR coalesce(t.slot_id,'') NOT LIKE '19%')
        AND (v.first_at IS NULL OR v.latest_grade IS NULL OR v.cases_linked>v.cases_closed
          OR date(v.first_at,'unixepoch','+8 hours')=?3)
      ORDER BY t.due_at,t.task_id`,day),
    bind(`SELECT subject,count(*) n FROM art_mistakes WHERE student_id=?1 AND subject IN ${allowed}
      AND streak<2 AND pending_answer IS NULL AND max(last_on,coalesce(checked_on,''))<?3 GROUP BY subject`,day),
    bind(`WITH scores(subject,day,score,total,source,priority,id) AS (
        SELECT 'math',week,json_extract(snapshot,'$.earned'),150,'确认周测',0,version FROM cp_roi_week
        WHERE student_id=?1 AND kind='weekly' AND json_valid(snapshot)
        UNION ALL SELECT subject_key,opens_on,json_extract(result_json,'$.points'),json_extract(result_json,'$.total'),'正式周考',1,exam_id
        FROM art_weekly_exams WHERE student_id=?1 AND practice=0 AND status='graded' AND json_valid(result_json)
        UNION ALL SELECT subject_key,opens_on,score,total_points,'高考周测',1,attempt_id
        FROM art_gaokao_weekly_attempts WHERE student_id=?1 AND status='graded' AND trim(graded_by) NOT IN ('','student_self')
        UNION ALL SELECT json_extract(paper_json,'$.subject'),date(graded_at,'+8 hours'),score,total_points,'已批模考',2,attempt_id
        FROM art_mock_attempts WHERE student_id=?1 AND status='graded' AND trim(graded_by) NOT IN ('','student_self') AND json_valid(paper_json)
        UNION ALL SELECT subject_key,exam_date,score_obtained,max_score,'校内考试',3,score_id
        FROM school_exam_scores WHERE student_id=?1 AND entered_by_role IN ('teacher','admin')
      ), ranked AS (
        SELECT *,row_number() OVER(PARTITION BY subject ORDER BY priority=0 DESC,day DESC,priority,id DESC) pos
        FROM scores WHERE subject IN ${allowed} AND date(day)<=?3 AND typeof(total) IN ('integer','real')
          AND typeof(score) IN ('integer','real') AND total>0 AND score BETWEEN 0 AND total
      ) SELECT subject,day,score,total,source FROM ranked WHERE pos=1`,day),
    bind(`WITH reports AS (
      SELECT json_extract(content_json,'$.payload.reported[0].subject') subject,
        json_extract(content_json,'$.payload.title') title,created_at,id
      FROM student_study_notes WHERE student_id=?1 AND note_type='sprint_pending' AND source_question_id='B03'
        AND json_valid(content_json) AND json_extract(content_json,'$.state')='pending'
        AND json_array_length(content_json,'$.payload.reported')=1
        AND json_extract(content_json,'$.profileId') IN (SELECT profile_id FROM art_student_profiles WHERE student_id=?1 AND is_demo=0)
    ) SELECT subject,title FROM (SELECT *,row_number() OVER(PARTITION BY subject ORDER BY created_at DESC,id DESC) pos
        FROM reports WHERE subject IN ${allowed}) WHERE pos=1`),
    db.prepare('SELECT exam_date FROM cockpit_config WHERE effective_on<=? ORDER BY effective_on DESC,version DESC LIMIT 1').bind(day)
  ]);
  const now=Math.floor(Date.now()/1000);
  return (subject,max,plan)=>{
    const mark=marks.results.find(x=>x.subject===subject);
    return {
      score_c:mark?Math.round(mark.score/mark.total*max):null,
      measuredBy:mark?mark.source+(mark.total===max/100?'':'折算'):null,
      examDay:config.results[0]?.exam_date??plan?.exam_date??null,
      pendingTitle:pending.results.find(x=>x.subject===subject)?.title??null,
      dailyMinutes:plan?.daily_minutes??null,
      dueReviews:errors.results.find(x=>x.subject===subject)?.n??0,
      homework:tasks.results.filter(x=>x.subject===subject).map(({due,...x})=>({...x,late:!x.submitted&&due<now})),
      ...(subject==='en'?{paperSlots:EN_SLOTS_DEF.map(({key,name,full})=>({key,name,full}))}:{})
    };
  };
}

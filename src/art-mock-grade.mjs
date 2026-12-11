import { gradeResult, fail, needsSelfScore, autoGrade } from './art-mock-data.mjs';
import { classroomLightForRate } from '../teacher-classroom-store.mjs';
import { QBANK_USABLE_SQL } from '../qbank-library.mjs';

export function autoScores(paper, answers, subject = paper.subject) {
  return Object.fromEntries(paper.questions.flatMap(question => {
    const score = autoGrade(question, answers[question.id], subject);
    return score === null ? [] : [[question.id, score]];
  }));
}

export function offlineResult(paper, input) {
  const questions = new Map(paper.questions.filter(q => q.kind !== 'group').map(q => [q.id, q]));
  const wrong = new Set(input.wrongIds || []);
  const deductions = input.deductions || {};
  if (typeof deductions !== 'object' || Array.isArray(deductions) ||
      [...wrong].some(id => !questions.has(id)) || Object.entries(deductions).some(([id, value]) => {
        const q = questions.get(id);
        return !q || !needsSelfScore(q) || !Number.isFinite(value) || value < 0 || value > q.points;
      })) {
    fail('offline_grading_invalid', '错题编号和主观题扣分须与这套试卷一致。', 422);
  }
  return gradeResult(paper, Object.fromEntries([...questions].map(([id, q]) => [
    id, Object.hasOwn(deductions, id) ? q.points - deductions[id] : wrong.has(id) ? 0 : q.points
  ])), classroomLightForRate);
}

export function selfResult(paper, prior, input) {
  const questions = paper.questions.filter(needsSelfScore);
  const ids = new Set(questions.map(q => q.id));
  const scores = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  if (Object.keys(scores).some(id => !ids.has(id)) || questions.some(q => !Object.hasOwn(scores, q.id))) {
    fail('self_scores_required', '请逐题核对并填写全部主观题或人工核对题的得分。', 422);
  }
  return gradeResult(paper, { ...prior, ...scores }, classroomLightForRate);
}

export function completeResult(paper, scores) {
  return gradeResult(paper, scores, classroomLightForRate);
}

// The attempt's fresh write token makes all downstream writes part of its single grading transaction.
export function gradeEffects(db, token) {
  const events = `SELECT a.*, p.subject_key, COALESCE(a.paper_json,c.paper_json) AS snapshot
    FROM art_mock_attempts a JOIN art_mock_papers p ON a.paper_id=p.paper_id
    LEFT JOIN art_mock_assignments c ON a.assignment_id=c.assignment_id
    WHERE a.write_token=? AND a.status='graded'`;
  const nodes = `SELECT e.attempt_id,e.student_id,e.profile_id,e.graded_at,e.subject_key,m.node_id,
      m.title node_title,m.sort_order,COALESCE(m.parent_id,'') chapter_id,COALESCE(parent.title,'') chapter_title,
      j.value->>'$.nextLight' light,j.value->>'$.accuracy' accuracy
    FROM events e JOIN json_each(e.nodes_json) j
    JOIN manual_nodes m ON m.node_id=j.value->>'$.nodeId' AND m.stage='senior' AND m.subject_key=e.subject_key
    LEFT JOIN manual_nodes parent ON parent.node_id=m.parent_id`;
  return [
    db.prepare(`WITH events AS (${events}), nodes AS (${nodes})
      INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status,need_teacher,is_passed,last_diagnosed_at,updated_at)
      SELECT n.attempt_id||':'||n.node_id,n.student_id,n.node_id,n.light,n.light='red',n.light='green',n.graded_at,n.graded_at
      FROM nodes n JOIN student_profiles p ON p.student_id=n.student_id WHERE 1
      ON CONFLICT(student_id,node_id) DO UPDATE SET light_status=excluded.light_status,need_teacher=excluded.need_teacher,
        is_passed=excluded.is_passed,last_diagnosed_at=excluded.last_diagnosed_at,updated_at=excluded.updated_at
      WHERE julianday(excluded.updated_at)>=COALESCE(julianday(student_manual_progress.updated_at),0)`).bind(token),
    db.prepare(`WITH events AS (${events}), nodes AS (${nodes})
      INSERT INTO art_node_light_table(profile_id,node_id,subject_key,chapter_id,chapter_title,node_title,sort_order,
        current_light,strategy_tag,cleared_at,variant_passed,need_teacher,red_since_at,review_queue_status,updated_at)
      SELECT n.profile_id,n.node_id,n.subject_key,n.chapter_id,n.chapter_title,n.node_title,n.sort_order,n.light,'大考核验',
        CASE WHEN n.light='green' THEN date(n.graded_at,'+8 hours') ELSE '' END,n.light='green',n.light='red',
        CASE WHEN n.light='red' THEN date(n.graded_at,'+8 hours') ELSE '' END,
        CASE WHEN n.light='green' THEN 'cleared' WHEN n.light='red' THEN 'second_review' ELSE 'none' END,n.graded_at
      FROM nodes n JOIN art_student_profiles p ON p.profile_id=n.profile_id AND p.student_id=n.student_id AND p.is_demo=0 WHERE 1
      ON CONFLICT(profile_id,node_id) DO UPDATE SET current_light=excluded.current_light,strategy_tag=excluded.strategy_tag,
        cleared_at=excluded.cleared_at,variant_passed=excluded.variant_passed,need_teacher=excluded.need_teacher,
        locked_gray=0,red_since_at=CASE WHEN excluded.current_light='red' AND art_node_light_table.current_light='red'
          THEN COALESCE(NULLIF(art_node_light_table.red_since_at,''),excluded.red_since_at) ELSE excluded.red_since_at END,
        review_queue_status=excluded.review_queue_status,updated_at=excluded.updated_at
      WHERE julianday(excluded.updated_at)>=COALESCE(julianday(art_node_light_table.updated_at),0)`).bind(token),
    db.prepare(`WITH events AS (${events})
      INSERT INTO art_mock_wrong_questions(attempt_id,student_id,wrong_key,paper_id,subject_key,question_id,question_json,score,graded_at)
      SELECT e.attempt_id,e.student_id,'jkj:'||e.paper_id||':'||s.key,e.paper_id,e.subject_key,s.key,q.value,s.value,e.graded_at
      FROM events e JOIN json_each(e.snapshot,'$.questions') q
      JOIN json_each(e.scores_json) s ON s.key=q.value->>'$.id'
      WHERE s.value < (q.value->>'$.points')
      ON CONFLICT(attempt_id,question_id) DO NOTHING`).bind(token),
    db.prepare(`WITH events AS (${events}), nodes AS (${nodes}), wrong AS (
        SELECT w.*,e.profile_id,COALESCE(n.node_id,'') node_id,COALESCE(n.node_title,'') node_title,n.light,
          date(e.graded_at,'+8 hours') day
        FROM events e JOIN art_mock_wrong_questions w ON w.attempt_id=e.attempt_id
        JOIN art_student_profiles p ON p.profile_id=e.profile_id AND p.student_id=e.student_id AND p.is_demo=0
        LEFT JOIN nodes n ON n.attempt_id=e.attempt_id AND n.node_id=w.question_json->>'$.nodeIds[0]'
      )
      INSERT INTO art_wrong_book(wrong_id,profile_id,q_id,subject_key,manual_node_id,node_title,first_wrong_date,last_wrong_date,
        status,history_json,source_task_id,variant_q_ids_json)
      SELECT attempt_id||':'||question_id,profile_id,wrong_key,subject_key,node_id,node_title,day,day,
        CASE WHEN light IN ('yellow','green') THEN 'exam_review' ELSE 'stubborn' END,
        json_array(json_object('date',day,'action','真题模考失分','detail',(question_json->>'$.number')||' 题')),
        attempt_id,(SELECT json_group_array(q_id) FROM (
          SELECT q.q_id FROM question_bank q WHERE q.stage='senior' AND q.subject_key=wrong.subject_key
            AND q.manual_node_id=wrong.node_id AND ${QBANK_USABLE_SQL}
            AND q.stem_text<>(wrong.question_json->>'$.stem')
          ORDER BY COALESCE(q.is_variant,0) DESC,q.q_id LIMIT 2
        ))
      FROM wrong WHERE 1
      ON CONFLICT(profile_id,q_id) DO UPDATE SET
        wrong_count=art_wrong_book.wrong_count+1,pass_streak=0,round1_orig_passed=0,round1_variant_passed=0,
        last_wrong_date=excluded.last_wrong_date,status=excluded.status,source_task_id=excluded.source_task_id,
        variant_q_ids_json=CASE WHEN json_array_length(art_wrong_book.variant_q_ids_json)>0
          THEN art_wrong_book.variant_q_ids_json ELSE excluded.variant_q_ids_json END,
        history_json=json_insert(art_wrong_book.history_json,'$[#]',json_extract(excluded.history_json,'$[0]')),
        updated_at=datetime('now')`).bind(token)
  ];
}

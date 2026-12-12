import { rejectOtherArtQuiz } from './art-study-locks.mjs';
import { membershipAllows } from './membership-api.mjs';
import { requireRoleStudent } from '../rbac-account-store.mjs';
import { classroomLightForRate } from '../teacher-classroom-store.mjs';
import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { artStudyWeek, getArtCycle } from './art-study-cycle.mjs';
import { gradedFillFeedback, gradeResult, needsSelfScore } from './art-mock-data.mjs';
import { autoScores, selfResult } from './art-mock-grade.mjs';
import { readArt120dDetails } from './art-120d-explanations.mjs';
import { GAOKAO_WEEKLY_BLUEPRINTS, selectGaokaoWeeklySubjects, weeklySubject } from './art-gaokao-weekly-blueprints.mjs';
import { allWeekly, assembleGaokaoWeekly, loadWeeklyPool, parseWeekly, weeklyAssetKey } from './art-gaokao-weekly-pool.mjs';
import { gaokaoWeeklyImageUrls } from './art-gaokao-weekly-review.mjs';

export const GAOKAO_WEEKLY_API_PREFIX = '/api/v1/art-gaokao-weekly/';
export const ADMIN_GAOKAO_WEEKLY_API_PREFIX = '/api/v1/admin/art-gaokao-weekly/';
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const METHODS = {
  student: { calendar: 'GET', start: 'POST', attempt: 'GET', save: 'POST', submit: 'POST', 'self-score': 'POST',
    'wrong-book': 'GET', images: 'GET, HEAD' },
  staff: { list: 'GET', attempt: 'GET', review: 'POST', images: 'GET, HEAD' }
};
const ID = /^[\w.:-]{1,200}$/u;
const HANDWRITING = /^data:image\/(?:png|jpeg|webp);base64,[\w+/]+={0,2}$/;
const MAX_HANDWRITING = 1_400_000;
const MAX_REQUEST = 1_850_000;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const bytes = value => new TextEncoder().encode(value).length;
const utcNow = () => new Date().toISOString();

function fail(code, message, status = 400, details = {}) {
  throw Object.assign(new Error(message), { code, status, details });
}

function validId(value) {
  if (typeof value !== 'string' || !ID.test(value)) fail('weekly_attempt_invalid', '请选择有效的周考答卷。');
  return value;
}

function weekNumber(value) {
  const week = typeof value === 'string' && /^\d{1,2}$/.test(value) ? Number(value) : value;
  if (!Number.isInteger(week) || week < 1 || week > 20) fail('weekly_week_invalid', '请选择一轮第 1–20 周。');
  return week;
}

async function studentAccountInfo(db, studentId) {
  return db.prepare(`SELECT s.student_id,u.user_scene,u.grade_band,u.id AS account_id,u.subject_keys_json,
      p.profile_id,p.selected_subjects_json
    FROM student_profiles s LEFT JOIN users u ON u.student_id=s.student_id
    LEFT JOIN art_student_profiles p ON p.profile_id=(SELECT profile_id FROM art_student_profiles
      WHERE student_id=s.student_id AND is_demo=0 AND study_mode='full_time'
      ORDER BY updated_at DESC,created_at DESC,profile_id DESC LIMIT 1)
    WHERE s.student_id=? AND (u.id IS NULL OR (u.role='student' AND u.status='active'))
      AND NOT EXISTS(SELECT 1 FROM rbac_accounts a WHERE a.student_id=s.student_id AND a.role='student' AND a.active=0)`)
    .bind(studentId).first();
}

function subjectsFrom(info, account) {
  return selectGaokaoWeeklySubjects(info?.subject_keys_json, info?.selected_subjects_json,
    account?.subjectKeys, account?.selectedSubjects);
}

export async function getGaokaoWeeklySubjects(db, studentId, account) {
  return subjectsFrom(await studentAccountInfo(db, studentId), account);
}

async function studentAccess(db, studentId, services, actor = null) {
  const [info, account] = await Promise.all([
    studentAccountInfo(db, studentId),
    services.loadSceneAccount ? services.loadSceneAccount(db, studentId) : null
  ]);
  const membership = actor?.membershipAccess;
  const internal = info?.profile_id || ['art_full','full_time'].includes(info?.user_scene) || account?.learnerCategory === 'art_full';
  const artTrack = ['art', 'art_culture'].includes(info?.grade_band) || account?.stage === 'art_culture' ||
    membership?.subscriptions?.some(grant => grant.allowedBand === 'art');
  const entitlement = internal ? null : Object.keys(GAOKAO_WEEKLY_BLUEPRINTS)
    .filter(subject => membershipAllows(membership, 'art', subject));
  if (!info || (!internal && (!artTrack || !entitlement.length))) {
    fail('art_scene_required', '请使用已开通艺考权益的学员账号参加全科周考。', 403);
  }
  return { studentId, profileId: info.profile_id, entitlement, ...subjectsFrom(info, account) };
}

function canAccessSubject(student, subject) {
  return !student.entitlement || student.entitlement.includes(subject);
}

function permitEntitlement(student, subject) {
  if (!canAccessSubject(student, subject)) fail('weekly_subject_not_entitled', '该科目的周考权益尚未开通。', 403);
}

function permitSubject(student, subject) {
  if (!student.configured || !student.subjectKeys.includes(subject)) {
    fail('weekly_subject_not_enrolled', '请先核对选科组合，再进入已选科目的答卷。', 403);
  }
  permitEntitlement(student, subject);
}

function windowFor(cycle, week) {
  return artStudyWeek(cycle.startDate, week);
}

function validWindow(target, today) {
  if (today < target.startDate || today > target.reviewDate) {
    fail('weekly_closed', '该周答卷可在开周周二至下周一 23:59（北京时间）提交。', 409,
      { opensOn: target.startDate, closesOn: target.reviewDate });
  }
}

function snapshot(row) {
  return parseWeekly(row.paper_json, {});
}

function publicQuestion(row, question, staff) {
  const { id, number, parentNumber, section, kind, points, stem, choices } = question;
  const publicFields = { id, number, parentNumber, section, kind, points, stem, choices,
    images: gaokaoWeeklyImageUrls(row, question, { staff }), needsSelfScore: needsSelfScore(question),
    blankCount: (stem.match(/\{\{blank\}\}/g) || []).length };
  if (row.status === 'active') return publicFields;
  return { ...publicFields, answer: question.answer, explanation: question.explanation,
    solutionImages: gaokaoWeeklyImageUrls(row, question, { staff, solution: true }), nodeIds: question.nodeIds };
}

function briefAttempt(row, paper = snapshot(row)) {
  return {
    id: row.attempt_id, attemptId: row.attempt_id, week: row.week_index, status: row.status, subjectKey: row.subject_key,
    subject: GAOKAO_WEEKLY_BLUEPRINTS[row.subject_key].title, title: row.title,
    totalPoints: row.total_points, score: row.graded_by==='student_self' ? null : row.score, gradedBy: row.graded_by,
    gradeSource: row.graded_by==='student_self' ? '学生自评' : row.graded_by==='automatic' ? '自动核验' : row.graded_by ? '教师复核' : '待核对',
    selfAssessed:row.graded_by==='student_self', submittedAt: row.submitted_at,
    pendingQuestionIds: row.status === 'submitted' ? paper.questions.filter(needsSelfScore).map(question => question.id) : []
  };
}

function attemptView(row, staff = false) {
  const paper = snapshot(row);
  const answers = parseWeekly(row.answers_json, {});
  const scores = parseWeekly(row.scores_json, {});
  return {
    attempt: {
      ...briefAttempt(row, paper), revision: row.revision, startedAt: row.started_at, savedAt: row.saved_at,
      opensOn: row.opens_on, closesOn: row.closes_on, answers,
      handwriting: parseWeekly(row.handwriting_json, {}), scores,
      ...(row.status !== 'active' ? { gradingFeedback: gradedFillFeedback(paper, answers, scores, row.subject_key) } : {}),
      nodes: parseWeekly(row.nodes_json, [])
    },
    paper: {
      id: row.attempt_id, title: row.title, subjectKey: row.subject_key,
      subject: GAOKAO_WEEKLY_BLUEPRINTS[row.subject_key].title, region: paper.region, note: paper.note,
      totalPoints: row.total_points, durationMinutes: row.duration_minutes, questionCount: paper.questionCount,
      questions: paper.questions.map(question => publicQuestion(row, question, staff))
    }
  };
}

async function attemptFor(db, attemptId, studentId) {
  const row = await db.prepare('SELECT * FROM art_gaokao_weekly_attempts WHERE attempt_id=? AND student_id=?')
    .bind(validId(attemptId), studentId).first();
  if (!row) fail('weekly_attempt_missing', '未找到该学员的周考答卷。', 404);
  return row;
}

async function calendar(db, student, cycle, week, availabilityKey) {
  const dates = windowFor(cycle, week);
  const rows = await allWeekly(db.prepare(`SELECT attempt_id,subject_key,status,score,submitted_at,graded_at
    FROM art_gaokao_weekly_attempts WHERE student_id=? AND week_index=?`).bind(student.studentId, week));
  const bySubject = new Map(rows.map(row => [row.subject_key, row]));
  const closed = cycle.today > dates.reviewDate;
  const upcoming = cycle.today < dates.startDate;
  const keys = [...new Set([...student.subjectKeys, ...bySubject.keys()])];
  const subjects = keys.map(subjectKey => {
    const blueprint = GAOKAO_WEEKLY_BLUEPRINTS[subjectKey];
    const allowed = canAccessSubject(student, subjectKey);
    const row = allowed ? bySubject.get(subjectKey) : null;
    const reason = upcoming ? '该教学周尚未开始。' : closed ? '本周交卷窗口已结束。'
      : !student.configured ? '请核对三门选考科目。' : !allowed ? '该科目的周考权益尚未开通。' : '';
    return { subjectKey, title: blueprint.title, totalPoints: blueprint.totalPoints, durationMinutes: blueprint.durationMinutes,
      questionCount: blueprint.questionCount, region: blueprint.region, note: blueprint.note,
      status: row?.status || (upcoming ? 'locked' : closed ? 'expired' : reason ? 'unavailable' : 'not_started'), attemptId: row?.attempt_id || null,
      score: row?.score ?? null, submittedAt: row?.submitted_at ?? null, gradedAt: row?.graded_at ?? null,
      canStart: !row && !reason, canSubmit: !closed && !upcoming, reason };
  });
  const requested = subjects.find(subject => subject.subjectKey === availabilityKey);
  if (requested?.canStart) {
    const target = { ...dates, subjectKey: requested.subjectKey };
    const pool = await loadWeeklyPool(db, student.studentId, cycle, target);
    const assembly = assembleGaokaoWeekly(target.subjectKey, pool);
    requested.coverage = { available: assembly.available, required: assembly.required, shortages: assembly.shortages };
    if (!assembly.ready) {
      requested.status = 'unavailable';
      requested.canStart = false;
      requested.reason = '已学习范围内的题目暂不足以组成这科标准卷。';
    }
  }
  return { week, today: cycle.today, currentWeek: cycle.week, opensOn: dates.startDate, closesOn: dates.reviewDate,
    total: 6, completed: rows.filter(row => canAccessSubject(student, row.subject_key) && ['submitted', 'graded'].includes(row.status)).length,
    selectionConfigured: student.configured, subjects };
}

async function startWeekly(db, student, cycle, body) {
  const week = weekNumber(body.week);
  const subjectKey = weeklySubject(body.subjectKey);
  permitSubject(student, subjectKey);
  const existing = await db.prepare(`SELECT * FROM art_gaokao_weekly_attempts
    WHERE student_id=? AND week_index=? AND subject_key=?`).bind(student.studentId, week, subjectKey).first();
  if (existing?.status === 'active') return attemptView(existing);
  await rejectOtherArtQuiz(db, student.studentId, '', cycle.today);
  if (existing) return attemptView(existing);
  const target = { ...windowFor(cycle, week), subjectKey };
  validWindow(target, cycle.today);
  const pool = await loadWeeklyPool(db, student.studentId, cycle, target);
  const assembly = assembleGaokaoWeekly(subjectKey, pool);
  if (!assembly.ready) fail('weekly_scope_insufficient', '已学习范围内的题目暂不足以组成这科标准卷。',
    409, { required: assembly.required, available: assembly.available, shortages: assembly.shortages });
  const blueprint = GAOKAO_WEEKLY_BLUEPRINTS[subjectKey];
  const started = utcNow();
  const details = await readArt120dDetails(db, assembly.questions
    .filter(question => question.sourceType === '120d' && question.kind === 'fill' && !needsSelfScore(question))
    .map(question => question.id.slice('120d:'.length)));
  const paper = JSON.stringify({
    id: 'weekly:' + week + ':' + subjectKey, region: blueprint.region, note: blueprint.note,
    questionCount: blueprint.questionCount, questions: assembly.questions.map(question => {
      const detail = question.sourceType === '120d' ? details?.get(question.id.slice('120d:'.length))?.detail : null;
      return { ...question, id: crypto.randomUUID(), ...(detail ? { detailAnalysis: { step_by_step: detail.step_by_step } } : {}) };
    })
  });
  if (bytes(paper) > 1_000_000) fail('weekly_paper_large', '本周试卷含超限素材，需先核对题库。', 422);
  await db.prepare(`INSERT INTO art_gaokao_weekly_attempts
    (attempt_id,student_id,profile_id,week_index,subject_key,opens_on,closes_on,title,total_points,duration_minutes,paper_json,started_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(student_id,week_index,subject_key) DO NOTHING`)
    .bind(crypto.randomUUID(), student.studentId, student.profileId, week, subjectKey, target.startDate, target.reviewDate,
      '第 ' + week + ' 周 · ' + blueprint.title, blueprint.totalPoints, blueprint.durationMinutes, paper, started).run();
  return attemptView(await db.prepare(`SELECT * FROM art_gaokao_weekly_attempts
    WHERE student_id=? AND week_index=? AND subject_key=?`).bind(student.studentId, week, subjectKey).first());
}

async function jsonBody(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_REQUEST) fail('weekly_body_large', '作答数据超过容量。', 413);
  const text = await request.text();
  if (bytes(text) > MAX_REQUEST) fail('weekly_body_large', '作答数据超过容量。', 413);
  const body = parseWeekly(text, null);
  if (!isRecord(body)) fail('weekly_body_invalid', '作答数据格式无效。');
  return body;
}

function mergedDraft(row, paper, body) {
  const { answers = {}, handwriting = {} } = body;
  if (!isRecord(answers) || !isRecord(handwriting)) fail('weekly_body_invalid', '作答记录格式无效。');
  const questions = new Map(paper.questions.filter(question => question.kind !== 'group').map(question => [question.id, question]));
  const single = entry => typeof entry === 'string' && entry.length <= 12_000;
  const valid = value => value === null || single(value) || Array.isArray(value) && value.length <= 30 &&
    value.every(entry => typeof entry === 'string' && entry.length <= 2_000);
  if (Object.entries(answers).some(([id, value]) => !questions.has(id) || !valid(value))) {
    fail('weekly_answers_invalid', '请核对题号或过长的作答。', 422);
  }
  if (Object.entries(handwriting).some(([id, value]) => !questions.has(id) || !needsSelfScore(questions.get(id)) ||
      (value !== null && (typeof value !== 'string' || (value && (!HANDWRITING.test(value) || value.length > 450_000)))))) {
    fail('weekly_handwriting_invalid', '主观题手写图片格式有误或体积过大。', 422);
  }
  const merged = { ...parseWeekly(row.answers_json, {}), ...answers };
  const drawings = { ...parseWeekly(row.handwriting_json, {}), ...handwriting };
  for (const id of Object.keys(merged)) if (merged[id] === null) delete merged[id];
  for (const id of Object.keys(drawings)) if (!drawings[id]) delete drawings[id];
  const serialized = JSON.stringify(drawings);
  if (bytes(serialized) > MAX_HANDWRITING || bytes(JSON.stringify(merged)) > 250_000) {
    fail('weekly_draft_large', '作答或手写图片超过本卷保存容量。', 413);
  }
  return { answers: merged, handwriting: serialized };
}

function requireRevision(row, body) {
  if (!Number.isInteger(body.revision) || body.revision !== row.revision) {
    fail('revision_conflict', '另一页面已保存更新的答卷。请重新打开并核对最新草稿。', 409, { revision: row.revision });
  }
}

function gradeEffects(db, token) {
  const events = `SELECT * FROM art_gaokao_weekly_attempts WHERE write_token=? AND status='graded'`;
  const nodes = `SELECT e.attempt_id,e.student_id,e.profile_id,e.submitted_at,e.subject_key,m.node_id,
      m.title AS node_title,m.sort_order,COALESCE(m.parent_id,'') AS chapter_id,COALESCE(parent.title,'') AS chapter_title,
      j.value->>'$.nextLight' AS light
    FROM events e JOIN json_each(e.nodes_json) j
    JOIN manual_nodes m ON m.node_id=j.value->>'$.nodeId' AND m.stage='senior' AND m.subject_key=e.subject_key
    LEFT JOIN manual_nodes parent ON parent.node_id=m.parent_id`;
  const losses = `SELECT e.attempt_id,e.student_id,e.profile_id,e.subject_key,e.graded_at,q.value AS entry,
      scores.value AS score,scores.key AS question_id,'gwk:'||e.attempt_id||':'||scores.key AS wrong_key
    FROM events e JOIN json_each(e.paper_json,'$.questions') q
    JOIN json_each(e.scores_json) scores ON scores.key=q.value->>'$.id'
    WHERE scores.value < (q.value->>'$.points')`;
  return [
    db.prepare(`WITH events AS (${events}), nodes AS (${nodes})
      INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status,need_teacher,is_passed,last_diagnosed_at,updated_at)
      SELECT n.attempt_id||':'||n.node_id,n.student_id,n.node_id,n.light,n.light='red',n.light='green',n.submitted_at,n.submitted_at
      FROM nodes n JOIN student_profiles p ON p.student_id=n.student_id WHERE 1
      ON CONFLICT(student_id,node_id) DO UPDATE SET light_status=excluded.light_status,need_teacher=excluded.need_teacher,
        is_passed=excluded.is_passed,last_diagnosed_at=excluded.last_diagnosed_at,updated_at=excluded.updated_at
      WHERE julianday(excluded.updated_at)>=COALESCE(julianday(student_manual_progress.updated_at),0)`).bind(token),
    db.prepare(`WITH events AS (${events}), nodes AS (${nodes})
      INSERT INTO art_node_light_table(profile_id,node_id,subject_key,chapter_id,chapter_title,node_title,sort_order,
        current_light,strategy_tag,cleared_at,variant_passed,need_teacher,red_since_at,review_queue_status,updated_at)
      SELECT n.profile_id,n.node_id,n.subject_key,n.chapter_id,n.chapter_title,n.node_title,n.sort_order,n.light,'大考核验',
        CASE WHEN n.light='green' THEN date(n.submitted_at,'+8 hours') ELSE '' END,n.light='green',n.light='red',
        CASE WHEN n.light='red' THEN date(n.submitted_at,'+8 hours') ELSE '' END,
        CASE WHEN n.light='green' THEN 'cleared' WHEN n.light='red' THEN 'second_review' ELSE 'none' END,n.submitted_at
      FROM nodes n JOIN art_student_profiles p ON p.profile_id=n.profile_id AND p.student_id=n.student_id AND p.is_demo=0 WHERE 1
      ON CONFLICT(profile_id,node_id) DO UPDATE SET current_light=excluded.current_light,strategy_tag=excluded.strategy_tag,
        cleared_at=excluded.cleared_at,variant_passed=excluded.variant_passed,need_teacher=excluded.need_teacher,
        locked_gray=0,red_since_at=CASE WHEN excluded.current_light='red' AND art_node_light_table.current_light='red'
          THEN COALESCE(NULLIF(art_node_light_table.red_since_at,''),excluded.red_since_at) ELSE excluded.red_since_at END,
        review_queue_status=excluded.review_queue_status,updated_at=excluded.updated_at
      WHERE julianday(excluded.updated_at)>=COALESCE(julianday(art_node_light_table.updated_at),0)`).bind(token),
    db.prepare(`WITH events AS (${events}), losses AS (${losses})
      DELETE FROM art_wrong_book WHERE q_id IN (SELECT w.wrong_key FROM art_gaokao_weekly_wrongs w
        JOIN events e ON e.attempt_id=w.attempt_id WHERE NOT EXISTS (SELECT 1 FROM losses l WHERE l.wrong_key=w.wrong_key))`).bind(token),
    db.prepare(`WITH events AS (${events}), losses AS (${losses})
      DELETE FROM art_gaokao_weekly_wrongs WHERE attempt_id IN (SELECT attempt_id FROM events)
        AND NOT EXISTS (SELECT 1 FROM losses l WHERE l.wrong_key=art_gaokao_weekly_wrongs.wrong_key)`).bind(token),
    db.prepare(`WITH events AS (${events}), losses AS (${losses})
      INSERT INTO art_gaokao_weekly_wrongs(attempt_id,student_id,subject_key,question_id,wrong_key,question_json,points,score,graded_at)
      SELECT attempt_id,student_id,subject_key,question_id,wrong_key,entry,entry->>'$.points',score,graded_at FROM losses WHERE 1
      ON CONFLICT(attempt_id,question_id) DO UPDATE SET score=excluded.score,graded_at=excluded.graded_at`).bind(token),
    db.prepare(`WITH events AS (${events}), losses AS (${losses}), nodes AS (${nodes})
      INSERT INTO art_wrong_book(wrong_id,profile_id,q_id,subject_key,manual_node_id,node_title,first_wrong_date,last_wrong_date,
        status,history_json,source_task_id,variant_q_ids_json)
      SELECT l.wrong_key,l.profile_id,l.wrong_key,l.subject_key,COALESCE(n.node_id,''),COALESCE(n.node_title,''),
        date(l.graded_at,'+8 hours'),date(l.graded_at,'+8 hours'),
        CASE WHEN n.light='red' THEN 'stubborn' ELSE 'exam_review' END,
        json_array(json_object('date',date(l.graded_at,'+8 hours'),'action','全科周考失分','detail',(l.entry->>'$.number')||' 题')),
        l.attempt_id,(SELECT json_group_array(q_id) FROM (
          SELECT q.q_id FROM question_bank q WHERE q.stage='senior' AND q.subject_key=l.subject_key
            AND q.manual_node_id=n.node_id AND q.review_status IN ('approved','verified')
            AND q.q_id<>COALESCE(l.entry->>'$.qbankId','') ORDER BY COALESCE(q.is_variant,0) DESC,q.q_id LIMIT 2))
      FROM losses l JOIN art_student_profiles p ON p.profile_id=l.profile_id AND p.is_demo=0 AND p.student_id=l.student_id
      LEFT JOIN nodes n ON n.attempt_id=l.attempt_id AND n.node_id=l.entry->>'$.nodeIds[0]' WHERE 1
      ON CONFLICT(profile_id,q_id) DO NOTHING`).bind(token)
  ];
}

async function writeDraft(db, row, body, today, submit) {
  if (row.status !== 'active') return attemptView(row);
  validWindow({ startDate: row.opens_on, reviewDate: row.closes_on }, today);
  requireRevision(row, body);
  const paper = snapshot(row);
  const draft = mergedDraft(row, paper, body);
  const timestamp = utcNow();
  const scores = submit ? autoScores(paper, draft.answers, row.subject_key) : {};
  const final = submit && !paper.questions.some(needsSelfScore);
  const result = final ? gradeResult(paper, scores, classroomLightForRate) : null;
  const status = final ? 'graded' : submit ? 'submitted' : 'active';
  const token = crypto.randomUUID();
  const write = db.prepare(`UPDATE art_gaokao_weekly_attempts
    SET answers_json=?,handwriting_json=?,saved_at=?,status=?,scores_json=?,nodes_json=?,score=?,submitted_at=?,graded_at=?,
      graded_by=?,revision=revision+1,write_token=? WHERE attempt_id=? AND revision=? AND status='active'`)
    .bind(JSON.stringify(draft.answers), draft.handwriting, timestamp, status, JSON.stringify(scores),
      JSON.stringify(result?.nodes || []), result?.score ?? null, submit ? timestamp : null, final ? timestamp : null,
      final ? 'automatic' : null, token, row.attempt_id, row.revision);
  const [changed] = final ? await db.batch([write, ...gradeEffects(db, token)]) : [await write.run()];
  const current = await attemptFor(db, row.attempt_id, row.student_id);
  if (!changed.meta?.changes && current.status === 'active') requireRevision(current, body);
  return attemptView(current);
}

async function markWeekly(db, row, body, teacher = null) {
  if (!teacher && row.status !== 'submitted') return attemptView(row);
  if (teacher && row.status === 'active') fail('weekly_not_submitted', '学员交卷后可复核主观题。', 409);
  const paper = snapshot(row);
  if (!paper.questions.some(needsSelfScore)) return attemptView(row, Boolean(teacher));
  if (body.revision !== undefined) requireRevision(row, body);
  const result = selfResult(paper, parseWeekly(row.scores_json, {}), body.scores);
  const token = crypto.randomUUID();
  if (!teacher) {
    if (row.graded_by === 'student_self') return attemptView(row);
    const saved = await db.prepare(`UPDATE art_gaokao_weekly_attempts SET scores_json=?, graded_by='student_self',revision=revision+1
      WHERE attempt_id=? AND revision=? AND status='submitted' AND graded_by IS NULL`)
      .bind(JSON.stringify(result.scores),row.attempt_id,row.revision).run();
    if (!saved.meta.changes) fail('revision_conflict','答卷已有更新，请刷新。',409);
    return attemptView(await attemptFor(db,row.attempt_id,row.student_id));
  }
  const gradedBy = teacher.accountId || teacher.studentId || 'teacher';
  const [change] = await db.batch([
    db.prepare(`UPDATE art_gaokao_weekly_attempts
      SET status='graded',scores_json=?,nodes_json=?,score=?,graded_at=?,graded_by=?,revision=revision+1,write_token=?
      WHERE attempt_id=? AND revision=? AND status IN ('submitted','graded')`)
      .bind(JSON.stringify(result.scores), JSON.stringify(result.nodes), result.score, utcNow(),
        gradedBy, token, row.attempt_id, row.revision),
    ...gradeEffects(db, token)
  ]);
  if (!change.meta?.changes) fail('revision_conflict', '该卷已有更新的复核记录，请刷新后再保存。', 409);
  return attemptView(await attemptFor(db, row.attempt_id, row.student_id), Boolean(teacher));
}

async function wrongBook(db, student) {
  const rows = await allWeekly(db.prepare(`SELECT w.*,a.title,a.status FROM art_gaokao_weekly_wrongs w
    JOIN art_gaokao_weekly_attempts a ON a.attempt_id=w.attempt_id AND a.student_id=w.student_id
    WHERE w.student_id=? ORDER BY w.graded_at DESC,w.attempt_id,w.question_id LIMIT 300`).bind(student.studentId));
  return { questions: rows.filter(row => canAccessSubject(student, row.subject_key)).map(row => ({
    ...publicQuestion(row, parseWeekly(row.question_json, {}), false), id: row.wrong_key, title: row.title,
    subject: GAOKAO_WEEKLY_BLUEPRINTS[row.subject_key].title, subjectKey: row.subject_key, score: row.score
  })) };
}

async function protectedPicture(request, env, row, url) {
  const id = validId(url.searchParams.get('questionId'));
  const role = url.searchParams.get('role');
  const index = url.searchParams.get('index');
  if ((role !== 'question' && role !== 'solution') || !/^\d{1,3}$/.test(index || '')) {
    fail('weekly_media_invalid', '试卷图片地址无效。', 404);
  }
  if (role === 'solution' && row.status === 'active') fail('weekly_media_private', '交卷后可查看答案解析。', 403);
  const question = snapshot(row).questions.find(item => item.id === id);
  const reference = question?.[role === 'solution' ? 'solutionImages' : 'images']?.[Number(index)];
  const key = weeklyAssetKey(reference);
  if (!key) fail('weekly_media_missing', '这张试卷图片不存在。', 404);
  const buckets = [env.ART_QUIZ_ANSWERS, env.DOWNLOADS_BUCKET];
  if (role === 'question') buckets.reverse();
  for (const bucket of buckets) {
    if (!bucket) continue;
    const asset = await (request.method === 'HEAD' ? bucket.head(key) : bucket.get(key));
    if (asset) return new Response(asset.body ?? null, {
      headers: { ...PRIVATE, 'Content-Type': 'image/webp', 'Content-Length': String(asset.size), 'X-Content-Type-Options': 'nosniff' }
    });
  }
  fail('weekly_media_missing', '这张试卷图片不存在。', 404);
}

async function staffWeekly(request, env, url, operation, actor) {
  const db = env.DB;
  if (!['teacher', 'admin'].includes(actor.role) || actor.shared || actor.trial) fail('weekly_staff_required', '请使用教师或管理员账号。', 403);
  const body = request.method === 'POST' ? await jsonBody(request) : {};
  const studentId = validId(body.studentId || url.searchParams.get('studentId'));
  if (actor.role === 'teacher') await requireRoleStudent(db, actor, studentId, 'teacher');
  if (operation === 'list') {
    const week = weekNumber(url.searchParams.get('week'));
    const rows = await allWeekly(db.prepare(`SELECT * FROM art_gaokao_weekly_attempts
      WHERE student_id=? AND week_index=? AND status IN ('submitted','graded') ORDER BY subject_key`).bind(studentId, week));
    const allowed = await Promise.all(rows.map(async row => {
      if (actor.role !== 'teacher') return row;
      try { await requireRoleStudent(db, actor, studentId, 'teacher', row.subject_key); return row; }
      catch (error) { if (error.status === 403) return null; throw error; }
    }));
    return { attempts: allowed.filter(Boolean).map(row => briefAttempt(row)) };
  }
  const row = await attemptFor(db, body.attemptId || url.searchParams.get('id') || url.searchParams.get('attemptId'), studentId);
  if (actor.role === 'teacher') await requireRoleStudent(db, actor, studentId, 'teacher', row.subject_key);
  if (operation === 'review') return markWeekly(db, row, body, actor);
  if (operation === 'images') return protectedPicture(request, env, row, url);
  return attemptView(row, true);
}

export async function handleArtGaokaoWeekly(request, env, url, services, today = defaultTodayShanghaiIso()) {
  const staff = url.pathname.startsWith(ADMIN_GAOKAO_WEEKLY_API_PREFIX);
  const prefix = staff ? ADMIN_GAOKAO_WEEKLY_API_PREFIX : GAOKAO_WEEKLY_API_PREFIX;
  const operation = url.pathname.slice(prefix.length);
  const method = METHODS[staff ? 'staff' : 'student'][operation];
  const reply = services.reply;
  if (!Object.hasOwn(METHODS[staff ? 'staff' : 'student'], operation)) return reply({ error: 'not_found' }, 404, PRIVATE);
  if (!method.split(', ').includes(request.method)) return reply({ error: 'method_not_allowed' }, 405, { ...PRIVATE, Allow: method });
  try {
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site' ||
        (request.method === 'POST' && services.sameOrigin && !services.sameOrigin(request, url))) {
      return reply({ error: 'origin_not_allowed' }, 403, PRIVATE);
    }
    const actor = await services.resolveAccessIdentity(request, env, url);
    if (!actor) fail('login_required', '请登录艺考学员账号。', 401);
    let payload;
    if (staff) {
      payload = await staffWeekly(request, env, url, operation, actor);
    } else {
      if (actor.role !== 'student' || !actor.studentId || actor.shared || actor.trial || actor.studentId === 'stu_v2_local') {
        fail('student_account_required', '请使用个人艺考学员账号。', 403);
      }
      const db = env.DB;
      const student = await studentAccess(db, actor.studentId, services, actor);
      if (operation === 'calendar' || operation === 'start') {
        const cycle = await getArtCycle(db, actor.studentId, today);
        payload = operation === 'calendar'
          ? await calendar(db, student, cycle, weekNumber(url.searchParams.get('week') || Math.min(cycle.week, 20)), weeklySubject(url.searchParams.get('availability')))
          : await startWeekly(db, student, cycle, await jsonBody(request));
      } else if (operation === 'wrong-book') {
        await rejectOtherArtQuiz(db, student.studentId, '', today);
        payload = await wrongBook(db, student);
      } else {
        const body = request.method === 'POST' ? await jsonBody(request) : {};
        const row = await attemptFor(db, body.attemptId || url.searchParams.get('id') || url.searchParams.get('attemptId'), student.studentId);
        permitEntitlement(student, row.subject_key);
        if (row.status !== 'active') await rejectOtherArtQuiz(db, student.studentId, '', today);
        if (operation === 'images') return protectedPicture(request, env, row, url).catch(error => {
          if (!error.status) throw error;
          return reply({ error: error.code, message: error.message }, error.status, PRIVATE);
        });
        if (operation === 'save' || operation === 'submit') payload = await writeDraft(db, row, body, today, operation === 'submit');
        else if (operation === 'self-score') payload = await markWeekly(db, row, body);
        else payload = attemptView(row);
      }
    }
    if (payload instanceof Response) return payload;
    return reply(payload, 200, PRIVATE);
  } catch (error) {
    if (!error.status && /quiz_in_progress/.test(error.message)) {
      return reply({ error: 'quiz_in_progress', message: '请先完成另一份闭卷答卷。' }, 409, PRIVATE);
    }
    if (!error.status) throw error;
    return reply({ error: error.code, message: error.message, ...error.details }, error.status, PRIVATE);
  }
}





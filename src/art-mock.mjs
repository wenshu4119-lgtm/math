import { listRoleStudents, requireRoleStudent, teacherAssignmentExistsSql } from '../rbac-account-store.mjs';
import { membershipAllows } from './membership-api.mjs';
import { getArtMockLights } from '../teacher-classroom-store.mjs';
import {
  MOCK_SUBJECTS, MOCK_DEFAULT_SUBJECTS, MOCK_KINDS, MOCK_ID, MOCK_ASSET_KEY, MOCK_IMAGE_PREFIX, fail, assetKey,
  assetKeys, subjectKey, parsed, paperFromRow, publicPaper, canSeeAsset, loadMockPaper, validateReadyPaper,
  gradedFillFeedback, needsSelfScore, wrongQuestionForReview
} from './art-mock-data.mjs';
import { autoScores, completeResult, offlineResult, selfResult, gradeEffects } from './art-mock-grade.mjs';
import { getArtCycle } from './art-study-cycle.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';

export const ART_MOCK_API_PREFIX = '/api/v1/art-mock/';
export const ADMIN_ART_MOCK_API_PREFIX = '/api/v1/admin/art-mock/';
const MAX_HANDWRITING = 1_400_000;
const IMAGE_DATA = /^data:image\/(?:png|jpeg|webp);base64,[\w+/]+={0,2}$/;
const SOLUTION_OBJECT = /^jinkaojuan\/private\/[a-f0-9]{64}\.bin$/;
const SOLUTION_IV_BYTES = 12;
const SOLUTION_TAG_BYTES = 16;
const ACTIVE_ATTEMPT = "status='in_progress'";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const readAll = async query => (await query.all()).results || [];
const nowIso = () => new Date().toISOString();
const shanghaiDate = (time = Date.now()) => new Date(time + 8 * 3_600_000).toISOString().slice(0, 10);
const freshId = () => crypto.randomUUID();
const object = value => value && typeof value === 'object' && !Array.isArray(value);

function validDate(value) {
  return DATE.test(value || '') && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}

function chosenSubjects(configured, profile) {
  const subjects = [configured, profile].map(list => parsed(list, []))
    .find(list => Array.isArray(list) && list.some(item => MOCK_SUBJECTS.includes(subjectKey(item))));
  return subjects ? MOCK_SUBJECTS.filter(key => subjects.some(item => subjectKey(item) === key)) : MOCK_DEFAULT_SUBJECTS;
}

const rosterSql = `WITH profiles AS (
  SELECT profile_id,student_id,selected_subjects_json,ROW_NUMBER() OVER(PARTITION BY student_id
    ORDER BY updated_at DESC,created_at DESC,profile_id DESC) rank
  FROM art_student_profiles WHERE is_demo=0 AND study_mode='full_time'
)
SELECT s.student_id,s.display_alias,u.user_scene,u.subject_keys_json,u.grade_band,u.id AS account_id,u.status,
  p.profile_id,p.selected_subjects_json
FROM student_profiles s LEFT JOIN profiles p ON p.student_id=s.student_id AND p.rank=1
LEFT JOIN users u ON u.student_id=s.student_id
WHERE (u.id IS NULL OR (u.role='student' AND u.status='active'))
  AND NOT EXISTS (SELECT 1 FROM rbac_accounts a WHERE a.student_id=s.student_id AND a.role='student' AND a.active=0)`;

function rosterStudent(row) {
  return {
    studentId: row.student_id, studentAlias: row.display_alias || '学员', profileId: row.profile_id || null,
    subjectKeys: chosenSubjects(row.subject_keys_json, row.selected_subjects_json)
  };
}

function isArtRosterStudent(row) {
  return row.profile_id || row.user_scene === 'art_full' || row.user_scene === 'full_time' || row.grade_band === 'art';
}

export async function getArtMockStudent(request, env, url, services) {
  const actor = await services.resolveAccessIdentity(request, env, url);
  if (!actor) fail('login_required', '请登录艺考学员账号。', 401);
  if (actor.role !== 'student' || !actor.studentId || actor.shared || actor.trial || actor.studentId === 'stu_v2_local') {
    fail('student_account_required', '请使用个人艺考全脱产学员账号。', 403);
  }
  const row = await env.DB.prepare(rosterSql + ' AND s.student_id=?').bind(actor.studentId).first();
  if (!row || !isArtRosterStudent(row) || !(row.profile_id || ['art_full','full_time'].includes(row.user_scene) ||
      (row.grade_band === 'art' && membershipAllows(actor.membershipAccess, 'art', '', { fullSprint: true })))) {
    fail('art_scene_required', '此考场开放给艺考全脱产学员。', 403);
  }
  return rosterStudent(row);
}

function checkSubject(student, subject) {
  if (!student.subjectKeys.includes(subject)) fail('subject_not_enrolled', '此科目不在当前选科范围内。', 403);
}

function creatorId(actor) {
  return actor.accountId || actor.studentId || 'admin';
}

const teacherLinkSql = (actor, student, subject) => actor.sessionAccount
  ? teacherAssignmentExistsSql(student, subject)
  : `EXISTS (SELECT 1 FROM rbac_student_links l
    JOIN rbac_accounts a ON a.account_id=l.teacher_account_id AND a.role='teacher' AND a.active=1
    WHERE l.teacher_account_id=? AND l.student_id=${student})`;

export async function staffRoster(db, actor, subject = '') {
  const [rows, linked] = await Promise.all([
    readAll(db.prepare(rosterSql + ' ORDER BY s.display_alias,s.student_id')),
    actor.role === 'teacher' ? listRoleStudents(db, actor, 'teacher') : null
  ]);
  const byId = new Map((linked || []).map(student => [student.studentId, student]));
  return rows.filter(isArtRosterStudent).map(rosterStudent).flatMap(student => {
    if (linked && !byId.has(student.studentId)) return [];
    const allowed = byId.get(student.studentId)?.assignedSubjectKeys;
    if (allowed) student.subjectKeys = student.subjectKeys.filter(key => allowed.includes(key));
    if (subject && !student.subjectKeys.includes(subject)) return [];
    return [student];
  });
}

function validateSubject(params) {
  const value = subjectKey(params.get('subject') || '');
  if (value && !MOCK_SUBJECTS.includes(value)) fail('subject_invalid', '请选择有效科目。');
  return value;
}

async function listPapers(db, params, { subjects, staff, drafts }) {
  const subject = validateSubject(params);
  const year = Number(params.get('year') || 0);
  if (year && (!Number.isInteger(year) || year < 2021 || year > 2025)) fail('year_invalid', '请选择 2021–2025 年。');
  const region = (params.get('region') || '').trim().slice(0, 100);
  const rows = await readAll(db.prepare(`SELECT p.*, (
      SELECT COUNT(*) FROM art_mock_paper_questions q WHERE q.paper_id=p.paper_id AND q.kind<>'group'
    ) question_count
    FROM art_mock_papers p WHERE (?=1 OR p.published=1)
      AND p.subject_key IN (SELECT value FROM json_each(?))
      AND (?=0 OR p.year=?) AND (?='' OR p.subject_key=?)
      AND (?='' OR instr(p.region,?)>0 OR instr(p.title,?)>0)
    ORDER BY p.year DESC,p.subject_key,p.region,p.paper_id`)
    .bind(Number(drafts), JSON.stringify(subjects), year, year, subject, subject, region, region, region));
  return {
    subjects,
    defaultSubjects: MOCK_DEFAULT_SUBJECTS,
    papers: rows.map(row => {
      const paper = paperFromRow(row);
      return staff ? { ...publicPaper(paper), source: paper.source } : publicPaper(paper);
    })
  };
}

function readDraftPatch(body, paper, before) {
  if (!object(body)) fail('attempt_payload_invalid', '作答记录格式无效。');
  const { answers = {}, handwriting = {} } = body;
  if (!object(answers) || !object(handwriting)) fail('attempt_payload_invalid', '作答记录格式无效。');
  const questions = new Map(paper.questions.filter(q => q.kind !== 'group').map(q => [q.id, q]));
  const texts = Array.isArray;
  if (Object.entries(answers).some(([id, value]) => !questions.has(id) ||
      (texts(value) ? value.length > 20 || value.some(item => typeof item !== 'string' || item.length > 2000)
        : typeof value !== 'string' || value.length > 12000))) {
    fail('answer_invalid', '请核对题号或缩短单题作答。', 422);
  }
  if (Object.entries(handwriting).some(([id, value]) => !questions.get(id) || !needsSelfScore(questions.get(id)) ||
      (value !== null && (typeof value !== 'string' || value.length > 350_000 || !IMAGE_DATA.test(value))))) {
    fail('handwriting_invalid', '手写内容无效或图片过大。', 422);
  }
  const combined = { ...parsed(before.images_json, {}), ...handwriting };
  for (const key of Object.keys(combined)) if (combined[key] === null) delete combined[key];
  const images = JSON.stringify(combined);
  if (images.length > MAX_HANDWRITING) fail('handwriting_too_large', '手写内容超出本次试卷容量。', 413);
  const merged = { ...parsed(before.answers_json, {}), ...answers };
  if (new TextEncoder().encode(JSON.stringify(merged)).length > 550_000) {
    fail('answers_too_large', '作答文字超出本次试卷容量。', 413);
  }
  return { merged, images };
}

function attemptView(row, paper, detail = true) {
  const base = {
    id: row.attempt_id, paperId: row.paper_id, assignmentId: row.assignment_id, purpose: row.purpose, mode: row.mode,
    title: paper.title, year: paper.year, region: paper.region, subject: paper.subject, status: row.status,
    startedAt: row.started_at, deadlineAt: row.deadline_at, submittedAt: row.submitted_at, gradedAt: row.graded_at,
    totalPoints: row.total_points, score: row.graded_by === 'student_self' ? null : row.score,
    gradeSource: row.graded_by === 'student_self' ? '学生自评' : row.graded_by === 'automatic' ? '自动核验' : row.graded_by ? '教师复核' : '待核对',
    selfAssessed: row.graded_by === 'student_self'
  };
  if (!detail) return base;
  const answers = parsed(row.answers_json, {});
  const scores = parsed(row.scores_json, {});
  return { ...base, revision: row.revision, answers, handwriting: parsed(row.images_json, {}),
    scores, nodes: parsed(row.nodes_json, []),
    ...(row.mode === 'online' && row.status !== 'in_progress' ? { gradingFeedback: gradedFillFeedback(paper, answers, scores) } : {}),
    pendingQuestionIds: row.status === 'submitted' ? paper.questions.filter(needsSelfScore).map(q => q.id) : [] };
}

async function loadAttempt(db, studentId, id) {
  const row = await db.prepare(`SELECT a.*,COALESCE(a.paper_json,c.paper_json) snapshot,h.images_json
    FROM art_mock_attempts a LEFT JOIN art_mock_assignments c ON c.assignment_id=a.assignment_id
    LEFT JOIN art_mock_attempt_handwriting h ON h.attempt_id=a.attempt_id
    WHERE a.attempt_id=? AND a.student_id=?`).bind(id, studentId).first();
  if (!row) fail('attempt_not_found', '找不到这份考试记录。', 404);
  return row;
}

function attemptResponse(row) {
  const paper = JSON.parse(row.snapshot);
  return {
    attempt: attemptView(row, paper),
    paper: publicPaper(paper, { content: true, solutions: row.status !== 'in_progress', attemptId: row.attempt_id })
  };
}

async function startAttempt(db, student, body) {
  if (!object(body) || !MOCK_ID.test(body.paperId || '') ||
      (body.assignmentId && !MOCK_ID.test(body.assignmentId)) ||
      (body.purpose && !['placement', 'stage'].includes(body.purpose))) {
    fail('attempt_target_invalid', '请选择有效试卷。');
  }
  const ids = [student.studentId, body.paperId];
  const assignment = body.assignmentId
    ? await db.prepare(`SELECT a.* FROM art_mock_assignments a JOIN art_mock_assignment_students s USING(assignment_id)
      WHERE s.student_id=? AND a.paper_id=? AND a.assignment_id=?`).bind(...ids, body.assignmentId).first()
    : null;
  if (body.assignmentId && !assignment) fail('assignment_not_found', '找不到这次模考安排。', 404);
  const requestedId = assignment?.assignment_id ?? null;
  const purpose = assignment?.purpose || body.purpose || 'stage';
  const existing = await db.prepare(`SELECT attempt_id FROM art_mock_attempts WHERE student_id=? AND paper_id=?
    AND assignment_id IS ? AND purpose=?`).bind(...ids, requestedId, purpose).first();
  if (existing) {
    const current = await loadAttempt(db, student.studentId, existing.attempt_id);
    if (current.status !== 'in_progress') await rejectOtherArtQuiz(db, student.studentId);
    return current;
  }
  if (purpose === 'stage') {
    const cycle = await getArtCycle(db, student.studentId, shanghaiDate());
    if (cycle.phase !== 'round2') fail('round_two_required', '阶段真题模考在二轮第 121–180 学习日开放。', 409);
    if (cycle.rest) fail('rest_day', '周一安排错题复盘，请在下一个学习日开启整卷模考。', 409);
  }
  await rejectOtherArtQuiz(db, student.studentId);
  if (!assignment && await db.prepare(`SELECT 1 FROM art_mock_assignments a
    JOIN art_mock_assignment_students s USING(assignment_id) WHERE s.student_id=? AND a.paper_id=?
    AND a.scheduled_date>=? LIMIT 1`).bind(...ids, shanghaiDate()).first()) {
    fail('scheduled_paper', '这套试卷已排为班级模考，请从老师安排进入。', 409);
  }
  if (assignment?.mode === 'offline') fail('offline_exam', '这场考试由老师线下组织并录入成绩。', 409);
  if (assignment && assignment.scheduled_date > shanghaiDate()) fail('not_open_yet', '这场模考尚未开考。', 409);
  const paper = assignment ? JSON.parse(assignment.paper_json) : await loadMockPaper(db, body.paperId);
  checkSubject(student, paper.subject);
  const snapshot = assignment ? null : validateReadyPaper(paper);
  const now = Date.now();
  const attemptId = freshId();
  const deadline = new Date(now + paper.durationMinutes * 60_000).toISOString();
  const write = await db.prepare(`INSERT INTO art_mock_attempts(attempt_id,paper_id,assignment_id,student_id,profile_id,
      paper_json,purpose,mode,status,started_at,deadline_at,total_points)
    SELECT ?,?,?,?,?,?,?,'online','in_progress',?,?,?
    WHERE ? IS NOT NULL OR EXISTS(SELECT 1 FROM art_mock_papers WHERE paper_id=? AND published=1 AND revision=?)
    ON CONFLICT DO NOTHING`).bind(attemptId, paper.id, requestedId, student.studentId, student.profileId,
    snapshot, purpose, new Date(now).toISOString(), deadline, paper.totalPoints,
    requestedId, paper.id, paper.revision).run();
  const finalId = write.meta?.changes ? attemptId : (await db.prepare(
    'SELECT attempt_id FROM art_mock_attempts WHERE student_id=? AND paper_id=? AND assignment_id IS ? AND purpose=?'
  ).bind(...ids, requestedId, purpose).first())?.attempt_id;
  if (!finalId) fail('paper_changed', '卷面已更新，请刷新后再开考。', 409);
  return loadAttempt(db, student.studentId, finalId);
}

async function saveOrSubmit(db, student, row, action, body) {
  if (row.status !== 'in_progress') {
    if (action === 'submit') return row;
    fail('answers_locked', '本次作答已锁定。', 409);
  }
  const now = nowIso();
  const expired = now >= row.deadline_at;
  if (action === 'save' && expired) fail('exam_time_up', '考试时间已到，请交卷。', 409);
  if (!expired && body.revision !== undefined && body.revision !== row.revision) {
    fail('answers_changed', '作答已在另一页面更新，请刷新本次考试。', 409);
  }
  const paper = JSON.parse(row.snapshot);
  const draft = readDraftPatch(expired ? {} : body, paper, row);
  const token = freshId();
  const submit = action === 'submit';
  const auto = submit ? autoScores(paper, draft.merged) : {};
  const finish = submit && !paper.questions.some(needsSelfScore);
  const result = finish ? completeResult(paper, auto) : null;
  const status = finish ? 'graded' : submit ? 'submitted' : 'in_progress';
  const statements = [
    db.prepare(`UPDATE art_mock_attempts SET answers_json=?, scores_json=?, nodes_json=?, status=?, submitted_at=?,
      graded_at=?, graded_by=?, score=?, profile_id=COALESCE(?,profile_id), revision=revision+1,write_token=?
      WHERE attempt_id=? AND revision=? AND ${ACTIVE_ATTEMPT}`).bind(JSON.stringify(draft.merged), JSON.stringify(auto),
      JSON.stringify(result?.nodes || []), status, submit ? now : null, finish ? now : null, finish ? 'automatic' : null,
      result?.score ?? null, student.profileId, token, row.attempt_id, row.revision),
    db.prepare(`INSERT INTO art_mock_attempt_handwriting(attempt_id,images_json)
      SELECT attempt_id,? FROM art_mock_attempts WHERE attempt_id=? AND write_token=? AND ?<>'{}'
      ON CONFLICT(attempt_id) DO UPDATE SET images_json=excluded.images_json`)
      .bind(draft.images, row.attempt_id, token, draft.images),
    db.prepare(`DELETE FROM art_mock_attempt_handwriting WHERE attempt_id=? AND ?='{}'
      AND EXISTS(SELECT 1 FROM art_mock_attempts WHERE attempt_id=? AND write_token=?)`)
      .bind(row.attempt_id, draft.images, row.attempt_id, token),
    ...(finish ? gradeEffects(db, token) : [])
  ];
  const [write] = await db.batch(statements);
  const updated = await loadAttempt(db, student.studentId, row.attempt_id);
  if (!write.meta?.changes && !(submit && updated.status !== 'in_progress')) {
    fail('answers_changed', '作答记录已更新，请刷新本次考试。', 409);
  }
  return updated;
}

async function selfScore(db, student, row, body) {
  if (row.status === 'graded') return row;
  if (row.status !== 'submitted') fail('submit_first', '先交卷，再核对主观题。', 409);
  const paper = JSON.parse(row.snapshot);
  const result = selfResult(paper, parsed(row.scores_json, {}), body.scores);
  if (row.graded_by === 'student_self') return row;
  await db.prepare(`UPDATE art_mock_attempts SET scores_json=?,graded_by='student_self',revision=revision+1
    WHERE attempt_id=? AND revision=? AND status='submitted' AND graded_by IS NULL`)
    .bind(JSON.stringify(result.scores),row.attempt_id,row.revision).run();
  return loadAttempt(db, student.studentId, row.attempt_id);
}

export async function verifyMockAttempt(db, studentId, teacher, attemptId, scores) {
  const row = await loadAttempt(db, studentId, attemptId);
  const paper = JSON.parse(row.snapshot);
  if (row.status !== 'submitted' || paper.subject !== teacher.subject) fail('mock_review_conflict','试卷已复核或科目不符。',409);
  const result = selfResult(paper, parsed(row.scores_json,{}), scores);
  const token = freshId();
  const [change] = await db.batch([
    db.prepare(`UPDATE art_mock_attempts SET status='graded',score=?,scores_json=?,nodes_json=?,graded_at=?,
      graded_by=?,revision=revision+1,write_token=? WHERE attempt_id=? AND revision=? AND status='submitted'`)
      .bind(result.score,JSON.stringify(result.scores),JSON.stringify(result.nodes),nowIso(),teacher.id,
        token,row.attempt_id,row.revision),
    ...gradeEffects(db, token)
  ]);
  if (!change.meta.changes) fail('mock_review_conflict','已被另一位老师复核，请重新读取。',409);
  return { score:result.score, gradeSource:'教师复核' };
}

function assignmentView(row, paper) {
  return {
    id: row.assignment_id, paperId: row.paper_id, title: paper.title, subject: paper.subject, year: paper.year,
    region: paper.region, scheduledDate: row.scheduled_date, totalPoints: paper.totalPoints, durationMinutes: paper.durationMinutes,
    purpose: row.purpose, mode: row.mode, studentCount: row.student_count ?? 1, gradedCount: row.graded_count ?? 0,
    status: row.status ?? undefined, attemptId: row.attempt_id || undefined
  };
}

const assignmentMetadata = `a.assignment_id,a.paper_id,a.scheduled_date,a.purpose,a.mode,a.created_at,a.created_by,
  a.paper_json->>'$.title' title,a.paper_json->>'$.subject' subject,a.paper_json->>'$.year' year,
  a.paper_json->>'$.region' region,a.paper_json->>'$.totalPoints' totalPoints,
  a.paper_json->>'$.durationMinutes' durationMinutes`;

async function listAssignments(db, actor, student) {
  if (student) {
    const rows = await readAll(db.prepare(`SELECT ${assignmentMetadata},e.attempt_id,COALESCE(e.status,'pending') status
      FROM art_mock_assignment_students s JOIN art_mock_assignments a USING(assignment_id)
      LEFT JOIN art_mock_attempts e ON e.assignment_id=a.assignment_id AND e.student_id=s.student_id
      WHERE s.student_id=? ORDER BY a.scheduled_date DESC,a.created_at DESC LIMIT 150`).bind(student.studentId));
    return rows.map(row => assignmentView(row, row));
  }
  const linked = actor.role === 'teacher' ? teacherLinkSql(actor, 's.student_id', "(a.paper_json->>'$.subject')") : '';
  const rows = await readAll(db.prepare(`SELECT ${assignmentMetadata},
      (SELECT COUNT(*) FROM art_mock_assignment_students s WHERE s.assignment_id=a.assignment_id) student_count,
      (SELECT COUNT(*) FROM art_mock_attempts e WHERE e.assignment_id=a.assignment_id AND e.status='graded') graded_count
    FROM art_mock_assignments a WHERE 1
      ${linked ? `AND NOT EXISTS(SELECT 1 FROM art_mock_assignment_students s
        WHERE s.assignment_id=a.assignment_id AND NOT ${linked})` : ''}
    ORDER BY a.scheduled_date DESC,a.created_at DESC LIMIT 200`).bind(...(linked ? [actor.accountId] : [])));
  return rows.map(row => assignmentView(row, row));
}

async function staffAssignment(db, actor, id) {
  const linked = actor.role === 'teacher' ? teacherLinkSql(actor, 's.student_id', "(a.paper_json->>'$.subject')") : '';
  const row = await db.prepare(`SELECT a.*,json_array_length(a.student_ids_json) student_count,
      (SELECT COUNT(*) FROM art_mock_attempts e WHERE e.assignment_id=a.assignment_id AND e.status='graded') graded_count
    FROM art_mock_assignments a WHERE a.assignment_id=?
      ${linked ? `AND NOT EXISTS(SELECT 1 FROM art_mock_assignment_students s
        WHERE s.assignment_id=a.assignment_id AND NOT ${linked})` : ''}`)
    .bind(id, ...(linked ? [actor.accountId] : [])).first();
  if (!row) fail('assignment_not_found', '找不到这次模考安排。', 404);
  return { row, paper: JSON.parse(row.paper_json) };
}

async function assignmentStudents(db, id) {
  const rows = await readAll(db.prepare(`SELECT s.student_id studentId,s.student_alias studentAlias,
    COALESCE(a.status,'pending') status,a.score,a.attempt_id attemptId,a.mode
    FROM art_mock_assignment_students s LEFT JOIN art_mock_attempts a
      ON a.assignment_id=s.assignment_id AND a.student_id=s.student_id
    WHERE s.assignment_id=? ORDER BY s.student_alias,s.student_id`).bind(id));
  return rows;
}

async function assignPaper(db, actor, body) {
  const { paperId, studentIds, scheduledDate, mode = 'either', purpose = 'stage' } = body;
  if (!Array.isArray(studentIds) || studentIds.length < 1 || studentIds.length > 100 ||
      new Set(studentIds).size !== studentIds.length || studentIds.some(id => !MOCK_ID.test(id)) ||
      !validDate(scheduledDate) || !['online','offline','either'].includes(mode) || !['placement','stage'].includes(purpose)) {
    fail('assignment_invalid', '请选择试卷、考试日期及 1–100 名学员。', 422);
  }
  const paper = await loadMockPaper(db, paperId);
  const available = new Map((await staffRoster(db, actor, paper.subject)).map(student => [student.studentId, student]));
  const selected = [...studentIds].sort().map(id => available.get(id));
  if (selected.some(student => !student)) fail('students_not_assigned', '请只选择有本科学习权限的学员。', 403);
  const snapshot = validateReadyPaper(paper);
  const id = freshId();
  const roster = JSON.stringify(studentIds.slice().sort());
  const linked = actor.role === 'teacher' ? teacherLinkSql(actor, 's.value', '?') : '';
  const bindings = linked ? [roster, actor.accountId, ...(actor.sessionAccount ? [paper.subject] : [])] : [];
  const [write] = await db.batch([
    db.prepare(`INSERT INTO art_mock_assignments(assignment_id,paper_id,scheduled_date,mode,purpose,created_by,
      paper_json,student_ids_json,created_at) SELECT ?,?,?,?,?,?,?,?,?
      WHERE EXISTS(SELECT 1 FROM art_mock_papers WHERE paper_id=? AND published=1 AND revision=?)
      ${linked ? `AND NOT EXISTS(SELECT 1 FROM json_each(?) s WHERE NOT ${linked})` : ''}
      ON CONFLICT DO NOTHING`).bind(id, paper.id, scheduledDate, mode, purpose, creatorId(actor), snapshot, roster, nowIso(),
      paper.id, paper.revision, ...bindings),
    db.prepare(`INSERT INTO art_mock_assignment_students(assignment_id,student_id,student_alias)
      SELECT a.assignment_id,s.value->>'$.studentId',s.value->>'$.studentAlias'
      FROM art_mock_assignments a,json_each(?) s WHERE a.assignment_id=?`).bind(JSON.stringify(selected), id)
  ]);
  const finalId = write.meta?.changes ? id : (await db.prepare(`SELECT assignment_id FROM art_mock_assignments
    WHERE paper_id=? AND scheduled_date=? AND mode=? AND purpose=? AND created_by=? AND student_ids_json=?`)
    .bind(paper.id, scheduledDate, mode, purpose, creatorId(actor), roster).first())?.assignment_id;
  if (!finalId) fail('assignment_changed', '卷面或授课范围已更新，请刷新后重新安排。', 409);
  const saved = await staffAssignment(db, actor, finalId);
  return assignmentView(saved.row, saved.paper);
}

async function gradeAssignment(db, actor, id, body) {
  const { row, paper } = await staffAssignment(db, actor, id);
  if (row.mode === 'online' || row.scheduled_date > shanghaiDate()) {
    fail('not_offline_exam', '只有已开考的线下模考安排可回填成绩。', 409);
  }
  if (!Array.isArray(body.students) || !body.students.length || body.students.length > 100 ||
      body.students.some(value => !object(value) || !MOCK_ID.test(value.studentId || '') ||
        (value.wrongIds !== undefined && (!Array.isArray(value.wrongIds) || value.wrongIds.length > paper.questions.length))) ||
      new Set(body.students.map(value => value.studentId)).size !== body.students.length) {
    fail('grades_invalid', '请选择有效的学员和错题号。', 422);
  }
  const enrolled = new Set(parsed(row.student_ids_json, []));
  if (body.students.some(value => !enrolled.has(value.studentId))) {
    fail('student_not_assigned', '仅可为本班次的学员回填成绩。', 403);
  }
  const input = body.students.map(student => {
    const result = offlineResult(paper, student);
    return { studentId: student.studentId, attemptId: freshId(), score: result.score, scores: result.scores, nodes: result.nodes };
  });
  const token = freshId();
  const now = nowIso();
  const payload = JSON.stringify(input);
  const linked = actor.role === 'teacher' ? teacherLinkSql(actor, 's.student_id', '?') : '';
  const links = linked ? [actor.accountId, ...(actor.sessionAccount ? [paper.subject] : [])] : [];
  const [write] = await db.batch([
    db.prepare(`UPDATE art_mock_assignments SET grading_token=? WHERE assignment_id=? AND NOT EXISTS(
      SELECT 1 FROM json_each(?) j JOIN art_mock_attempts a
        ON a.assignment_id=art_mock_assignments.assignment_id AND a.student_id=j.value->>'$.studentId'
      WHERE a.mode<>'offline' OR a.scores_json<>json(j.value->'$.scores'))
      ${linked ? `AND NOT EXISTS(SELECT 1 FROM art_mock_assignment_students s WHERE s.assignment_id=?
        AND NOT ${linked})` : ''}`).bind(token, id, payload, ...(linked ? [id, ...links] : [])),
    db.prepare(`INSERT INTO art_mock_attempts(attempt_id,paper_id,assignment_id,student_id,profile_id,purpose,mode,status,
      started_at,deadline_at,submitted_at,graded_at,graded_by,total_points,score,scores_json,nodes_json,write_token)
      SELECT j.value->>'$.attemptId',a.paper_id,a.assignment_id,j.value->>'$.studentId',
        (SELECT profile_id FROM art_student_profiles p WHERE p.student_id=j.value->>'$.studentId'
          AND p.is_demo=0 AND p.study_mode='full_time' ORDER BY p.updated_at DESC,p.profile_id DESC LIMIT 1),
        a.purpose,'offline','graded',?,?,?,?,?,a.paper_json->>'$.totalPoints',
        j.value->>'$.score',j.value->'$.scores',j.value->'$.nodes',?
      FROM art_mock_assignments a,json_each(?) j WHERE a.assignment_id=? AND a.grading_token=?
      ON CONFLICT(student_id,assignment_id) DO NOTHING`).bind(now, now, now, now, creatorId(actor), token, payload, id, token),
    ...gradeEffects(db, token)
  ]);
  if (!write.meta?.changes) fail('grades_conflict', '有学员已在线作答、已录入不同成绩，或授课范围已更新。请刷新成绩单。', 409);
  return assignmentStudents(db, id);
}

function stringField(value, max) {
  if (typeof value !== 'string' || value.length > max) fail('paper_field_invalid', '卷面文本格式错误或过长。', 422);
  return value;
}

function numberField(value, max, integer = false) {
  if (!Number.isFinite(value) || value < 0 || value > max || (integer && !Number.isInteger(value))) {
    fail('paper_field_invalid', '卷面中的时长或分值无效。', 422);
  }
  return value;
}

function editQuestion(current, patch, availableAssets) {
  const q = { ...current };
  for (const [key, max] of Object.entries({ number: 30,parentNumber: 30,section: 300,stem: 65000,explanation: 65000 })) {
    if (Object.hasOwn(patch, key)) q[key] = stringField(patch[key], max);
  }
  if (Object.hasOwn(patch, 'kind')) {
    if (!MOCK_KINDS.includes(patch.kind)) fail('question_kind_invalid', '请选择有效题型。', 422);
    q.kind = patch.kind;
  }
  if (Object.hasOwn(patch, 'points')) q.points = numberField(patch.points, 750);
  for (const key of ['images','solutionImages']) {
    if (!Object.hasOwn(patch, key)) continue;
    if (!Array.isArray(patch[key]) || patch[key].some(value => !availableAssets.has(assetKey(value)))) {
      fail('question_images_invalid', '只能引用这套试卷已有的图片。', 422);
    }
    q[key] = assetKeys(patch[key]);
  }
  if (Object.hasOwn(patch, 'choices')) {
    if (!Array.isArray(patch.choices) || patch.choices.length > 28 || patch.choices.some(item => {
      if (typeof item === 'string') return item.length > 5000;
      return !object(item) || !/^[A-Z]$/.test(item.key || '') || typeof item.text !== 'string' || item.text.length > 5000;
    })) fail('question_choices_invalid', '选项格式无效。', 422);
    q.choices = patch.choices;
  }
  if (Object.hasOwn(patch, 'answer')) {
    const a = patch.answer;
    if (a !== null && !(typeof a === 'string' && a.length <= 65000) &&
        !(Array.isArray(a) && a.length <= 30 && a.every(value => typeof value === 'string' && value.length <= 10000))) {
      fail('question_answer_invalid', '答案格式无效。', 422);
    }
    q.answer = a;
  }
  if (Object.hasOwn(patch, 'nodeIds')) {
    if (!Array.isArray(patch.nodeIds) || patch.nodeIds.length > 12 || patch.nodeIds.some(id => !MOCK_ID.test(id))) {
      fail('question_nodes_invalid', '请使用本学科的目录节点 ID。', 422);
    }
    q.nodeIds = [...new Set(patch.nodeIds)];
  }
  return q;
}

async function editPaper(db, id, body) {
  const paper = await loadMockPaper(db, id, { staff: true });
  const fields = body.paper || {};
  if (!object(fields) || (body.revision !== undefined && body.revision !== paper.revision)) {
    fail('paper_changed', '卷面已更新，请刷新后重新编辑。', 409);
  }
  const patch = body.questions || [];
  if (!Array.isArray(patch) || patch.length > 240 || patch.some(value => !object(value) || !MOCK_ID.test(value.id)) ||
      new Set(patch.map(value => value.id)).size !== patch.length) fail('question_edit_invalid', '题目修改格式无效。', 422);
  for (const key of ['title','region']) if (Object.hasOwn(fields, key)) paper[key] = stringField(fields[key], 250).trim();
  if (Object.hasOwn(fields, 'year')) {
    if (!Number.isInteger(fields.year) || fields.year < 2021 || fields.year > 2025) fail('year_invalid', '请选择 2021–2025 年。');
    paper.year = fields.year;
  }
  if (Object.hasOwn(fields, 'durationMinutes')) paper.durationMinutes = numberField(fields.durationMinutes, 360, true);
  if (Object.hasOwn(fields, 'totalPoints')) paper.totalPoints = numberField(fields.totalPoints, 750);
  if (Object.hasOwn(fields, 'published')) {
    if (typeof fields.published !== 'boolean') fail('paper_status_invalid', '开放状态无效。');
    paper.published = fields.published;
  }
  const assets = new Set([
    ...paper.studentPages, ...paper.answerPages, ...paper.questions.flatMap(q => [...q.images, ...q.solutionImages])
  ]);
  const questions = new Map(paper.questions.map(question => [question.id, question]));
  const changed = patch.map(update => {
    const initial = questions.get(update.id) || { id: update.id,number: '',parentNumber: '',section: '',kind: 'subjective',
      points: 0,stem: '',choices: [],answer: null,explanation: '',nodeIds: [],images: [],solutionImages: [],grading: {} };
    const edited = editQuestion(initial, update, assets);
    questions.set(edited.id, edited);
    return edited;
  });
  paper.questions = [...questions.values()];
  const nodes = [...new Set(changed.flatMap(question => question.nodeIds))];
  if (nodes.length) {
    const valid = await readAll(db.prepare(`SELECT node_id FROM manual_nodes WHERE stage='senior' AND subject_key=?
      AND node_id IN(SELECT value FROM json_each(?))`).bind(paper.subject, JSON.stringify(nodes)));
    if (valid.length !== nodes.length) fail('question_nodes_invalid', '请使用本学科的目录节点 ID。', 422);
  }
  if (paper.published) validateReadyPaper(paper);
  const token = freshId();
  const positions = new Map(paper.questions.map((item,index) => [item.id,index + 1]));
  const [write] = await db.batch([
    db.prepare(`UPDATE art_mock_papers SET title=?,region=?,year=?,duration_minutes=?,total_points=?,published=?,
      revision=revision+1,edit_token=?,updated_at=? WHERE paper_id=? AND revision=?`).bind(paper.title,paper.region,paper.year,
      paper.durationMinutes,paper.totalPoints,Number(paper.published),token,nowIso(),id,paper.revision),
    ...changed.map(q => db.prepare(`INSERT INTO art_mock_paper_questions(paper_id,question_id,position,question_number,parent_number,
      section,kind,points,stem,choices_json,answer_json,explanation,node_ids_json,images_json,solution_images_json,grading_json)
      SELECT p.paper_id,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? FROM art_mock_papers p WHERE p.paper_id=? AND p.edit_token=?
      ON CONFLICT(paper_id,question_id) DO UPDATE SET question_number=excluded.question_number,parent_number=excluded.parent_number,
        section=excluded.section,kind=excluded.kind,points=excluded.points,stem=excluded.stem,choices_json=excluded.choices_json,
        answer_json=excluded.answer_json,explanation=excluded.explanation,node_ids_json=excluded.node_ids_json,
        images_json=excluded.images_json,solution_images_json=excluded.solution_images_json,grading_json=excluded.grading_json`)
      .bind(q.id,positions.get(q.id),q.number,q.parentNumber,q.section,q.kind,q.points,q.stem,JSON.stringify(q.choices),
        JSON.stringify(q.answer),q.explanation,JSON.stringify(q.nodeIds),JSON.stringify(q.images),JSON.stringify(q.solutionImages),
        JSON.stringify(q.grading),id,token))
  ]);
  if (!write.meta?.changes) fail('paper_changed', '卷面已更新，请刷新后重新编辑。', 409);
  return loadMockPaper(db, id, { staff: true });
}

async function staffSubjectAccess(db, actor, subject) {
  if (actor.role === 'teacher' && !(await staffRoster(db, actor, subject)).length) {
    fail('subject_not_assigned', '当前没有此科目的授课学员。', 403);
  }
}

async function findSolutionAsset(db, key) {
  return db.prepare(`SELECT object_key,key_base64,plaintext_size
    FROM art_mock_solution_assets WHERE asset_key=?`).bind(key).first().catch(error => {
    if (String(error.message).includes('no such table: art_mock_solution_assets')) return null;
    throw error;
  });
}

function validateSolutionAsset(protectedAsset, image) {
  const { plaintext_size: plaintextSize } = protectedAsset;
  if (image.size !== plaintextSize + SOLUTION_IV_BYTES + SOLUTION_TAG_BYTES) {
    fail('image_storage_unavailable', '答案图片暂无法读取。', 503);
  }
  return plaintextSize;
}

async function decryptSolutionAsset(protectedAsset, image) {
  try {
    const keyBytes = Uint8Array.from(atob(protectedAsset.key_base64), char => char.charCodeAt(0));
    if (keyBytes.length !== 32) throw new Error('Invalid AES key');
    const cipher = new Uint8Array(await image.arrayBuffer());
    const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
    return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cipher.subarray(0, SOLUTION_IV_BYTES) },
      key, cipher.subarray(SOLUTION_IV_BYTES));
  } catch {
    fail('image_storage_unavailable', '答案图片暂无法读取。', 503);
  }
}

async function serveImage(request, env, url, services) {
  const key = url.pathname.slice(MOCK_IMAGE_PREFIX.length);
  const id = url.searchParams.get('paperId') || '';
  if (!MOCK_ASSET_KEY.test(key) || !MOCK_ID.test(id)) fail('image_not_found', '找不到这张卷面图片。', 404);
  const actor = await services.resolveAccessIdentity(request, env, url);
  const assignmentId = url.searchParams.get('assignmentId');
  let paper;
  let solutions;
  if (!actor?.shared && ['teacher', 'admin'].includes(actor?.role)) {
    paper = assignmentId ? (await staffAssignment(env.DB, actor, assignmentId)).paper
      : await loadMockPaper(env.DB, id, { staff: actor.role === 'admin' });
    await staffSubjectAccess(env.DB, actor, paper.subject);
    solutions = true;
  } else {
    const student = await getArtMockStudent(request, env, url, services);
    const attemptId = url.searchParams.get('attemptId') || '';
    if (!MOCK_ID.test(attemptId)) fail('image_not_found', '找不到这张卷面图片。', 404);
    const row = await loadAttempt(env.DB, student.studentId, attemptId);
    paper = JSON.parse(row.snapshot);
    solutions = row.status !== 'in_progress';
    if (solutions) await rejectOtherArtQuiz(env.DB, student.studentId);
  }
  if (paper.id !== id || !canSeeAsset(paper, key, solutions)) fail('image_not_found', '找不到这张卷面图片。', 404);
  const bucket = env.DOWNLOADS_BUCKET;
  if (!bucket) fail('image_storage_unavailable', '卷面图片服务暂不可用。', 503);
  const protectedAsset = await findSolutionAsset(env.DB, key);
  if (protectedAsset && !solutions) fail('image_not_found', '找不到这张卷面图片。', 404);
  const objectKey = protectedAsset?.object_key ?? key;
  if (protectedAsset && !SOLUTION_OBJECT.test(objectKey)) {
    fail('image_storage_unavailable', '答案图片暂无法读取。', 503);
  }
  const head = request.method === 'HEAD';
  const image = await (head ? bucket.head(objectKey) : bucket.get(objectKey));
  if (!image) fail('image_not_found', '找不到这张卷面图片。', 404);
  const size = protectedAsset ? validateSolutionAsset(protectedAsset, image) : image.size;
  const body = head ? null : protectedAsset ? await decryptSolutionAsset(protectedAsset, image) : image.body;
  return new Response(body, {
    headers: {
      'Content-Type': 'image/webp', 'Content-Length': String(size), 'ETag': image.httpEtag,
      'Cache-Control': protectedAsset ? PRIVATE['Cache-Control'] : 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

const catalogAttempt = `SELECT a.attempt_id,a.paper_id,a.assignment_id,a.purpose,a.mode,a.status,a.started_at,a.deadline_at,
  a.submitted_at,a.graded_at,a.total_points,a.score,a.graded_by,
  COALESCE(a.paper_json,c.paper_json)->>'$.title' title,COALESCE(a.paper_json,c.paper_json)->>'$.year' year,
  COALESCE(a.paper_json,c.paper_json)->>'$.region' region,COALESCE(a.paper_json,c.paper_json)->>'$.subject' subject
  FROM art_mock_attempts a LEFT JOIN art_mock_assignments c ON c.assignment_id=a.assignment_id`;

async function studentRoute(db, student, route, params, input) {
  const [resource, id, action] = route.split('/');
  if (resource === 'papers' && !id) return listPapers(db, params, { subjects: student.subjectKeys });
  if (resource === 'papers' && id) {
    const paper = await db.prepare(`SELECT * FROM art_mock_papers WHERE paper_id=? AND published=1`).bind(id).first();
    if (!paper) fail('paper_not_found', '找不到这套已开放的试卷。', 404);
    checkSubject(student, paper.subject_key);
    return { paper: publicPaper(paperFromRow(paper)) };
  }
  if (resource === 'assignments') return { assignments: await listAssignments(db, null, student) };
  if (resource === 'lights') {
    const rows = await getArtMockLights(db, student.studentId);
    return { lights: rows.filter(row => student.subjectKeys.includes(row.subject_key)).map(row => ({
      ...JSON.parse(row.result), subjectKey: row.subject_key, stage: row.stage, recordedAt: row.recorded_at
    })) };
  }
  if (resource === 'placement') {
    const rows = await readAll(db.prepare(`SELECT grades.* FROM (${catalogAttempt}
      WHERE a.student_id=? AND a.status='graded' AND a.graded_by IS NOT 'student_self' AND a.purpose='placement') grades ORDER BY graded_at DESC,attempt_id DESC`)
      .bind(student.studentId));
    const result = new Map();
    for (const row of rows) if (student.subjectKeys.includes(row.subject) && !result.has(row.subject)) {
      result.set(row.subject, { current: row.score, max: row.total_points, assessedAt: row.graded_at,
        source: 'jinkaojuan', attemptId: row.attempt_id });
    }
    return { scores: Object.fromEntries(result) };
  }
  if (resource === 'wrong-book') {
    const subject = validateSubject(params);
    const offset = Math.min(10000, Math.max(0, Math.floor(Number(params.get('offset')) || 0)));
    const rows = await readAll(db.prepare(`WITH latest AS (
      SELECT w.*,p.title,ROW_NUMBER() OVER(PARTITION BY wrong_key ORDER BY w.graded_at DESC,w.attempt_id DESC) rank
      FROM art_mock_wrong_questions w JOIN art_mock_papers p ON p.paper_id=w.paper_id
      WHERE w.student_id=? AND (?='' OR w.subject_key=?)
    ) SELECT * FROM latest WHERE rank=1 ORDER BY graded_at DESC,wrong_key LIMIT 61 OFFSET ?`)
      .bind(student.studentId,subject,subject,offset));
    return { questions: rows.slice(0,60).map(row => ({ ...wrongQuestionForReview(row), title: row.title })),
      nextOffset: rows.length > 60 ? offset + 60 : null };
  }
  if (!id && input) return attemptResponse(await startAttempt(db, student, input));
  if (!id) {
    const rows = await readAll(db.prepare(catalogAttempt + ' WHERE a.student_id=? ORDER BY a.started_at DESC LIMIT 200')
      .bind(student.studentId));
    return { attempts: rows.map(row => attemptView(row, row, false)) };
  }
  const row = await loadAttempt(db, student.studentId, id);
  if (row.status !== 'in_progress') await rejectOtherArtQuiz(db, student.studentId);
  if (action === 'save' || action === 'submit') return attemptResponse(await saveOrSubmit(db, student, row, action, input));
  if (action === 'self-score') return attemptResponse(await selfScore(db, student, row, input));
  return attemptResponse(row);
}

async function staffRoute(db, actor, route, params, input) {
  const [resource, id, action] = route.split('/');
  const admin = actor.role === 'admin';
  if (resource === 'papers' && !id) {
    const subjects = admin ? MOCK_SUBJECTS : [...new Set((await staffRoster(db, actor)).flatMap(student => student.subjectKeys))];
    return listPapers(db, params, { subjects, staff: true, drafts: admin });
  }
  if (resource === 'papers') {
    if (action === 'edit' && !admin) fail('admin_required', '仅管理员可修订试卷资产。', 403);
    const paper = action === 'edit' ? await editPaper(db, id, input) : await loadMockPaper(db, id, { staff: admin });
    await staffSubjectAccess(db, actor, paper.subject);
    return { paper: publicPaper(paper, { content: true, solutions: true, staff: true }) };
  }
  if (resource === 'roster') {
    const students = await staffRoster(db, actor, validateSubject(params));
    return { students: students.map(({ profileId, ...student }) => student) };
  }
  if (!id) return input ? { assignment: await assignPaper(db, actor, input) }
    : { assignments: await listAssignments(db, actor) };
  if (action === 'grade') return { students: await gradeAssignment(db, actor, id, input) };
  const { row, paper } = await staffAssignment(db, actor, id);
  return {
    assignment: assignmentView(row, paper), students: await assignmentStudents(db, id),
    paper: publicPaper(paper, { content: true, solutions: true, staff: true, assignmentId: id })
  };
}

function routeMethods(route, staff) {
  if (/^papers\/[A-Za-z0-9_.:-]+$/.test(route)) return ['GET'];
  if (route === 'papers') return ['GET'];
  if (route === 'assignments') return staff ? ['GET', 'POST'] : ['GET'];
  if (staff) {
    if (route === 'roster' || /^assignments\/[A-Za-z0-9_.:-]+$/.test(route)) return ['GET'];
    if (/^assignments\/[A-Za-z0-9_.:-]+\/grade$/.test(route) || /^papers\/[A-Za-z0-9_.:-]+\/edit$/.test(route)) return ['POST'];
    return [];
  }
  if (route === 'attempts') return ['GET', 'POST'];
  if (['placement', 'lights', 'wrong-book'].includes(route) || /^attempts\/[A-Za-z0-9_.:-]+$/.test(route)) return ['GET'];
  if (/^attempts\/[A-Za-z0-9_.:-]+\/(?:save|submit|self-score)$/.test(route)) return ['POST'];
  return [];
}

export async function handleArtMock(request, env, url, services) {
  const { reply } = services;
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503, PRIVATE);
  const staff = url.pathname.startsWith(ADMIN_ART_MOCK_API_PREFIX);
  const route = url.pathname.slice((staff ? ADMIN_ART_MOCK_API_PREFIX : ART_MOCK_API_PREFIX).length);
  const image = !staff && route.startsWith('images/');
  const methods = image ? ['GET', 'HEAD'] : routeMethods(route, staff);
  if (!methods.length) return reply({ error: 'route_not_found' }, 404, PRIVATE);
  if (!methods.includes(request.method)) return reply({ error: 'method_not_allowed' }, 405,
    { ...PRIVATE, Allow: methods.join(', ') });
  if (request.method === 'POST' && !services.sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403, PRIVATE);
  try {
    if (image) return await serveImage(request, env, url, services);
    const scope = staff ? await services.resolveAccessIdentity(request, env, url) : await getArtMockStudent(request, env, url, services);
    if (!scope) fail('login_required', '请登录考务账号。', 401);
    if (staff && (scope.shared || !['teacher', 'admin'].includes(scope.role))) fail('staff_required', '请使用教务或教师账号。', 403);
    let body = null;
    if (request.method === 'POST') {
      body = await services.readJsonBody(request, 2_100_000);
      if (!object(body)) fail('payload_invalid', '请提供有效的表单数据。');
    }
    const data = staff ? await staffRoute(env.DB, scope, route, url.searchParams, body)
      : await studentRoute(env.DB, scope, route, url.searchParams, body);
    return reply({ ok: true, ...data }, 200, PRIVATE);
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ error: 'payload_invalid', message: '数据格式无效。' }, 400, PRIVATE);
    if (!error.status && /quiz_in_progress/.test(error.message)) {
      return reply({ error: 'quiz_in_progress', message: '请完成或退出当前闭卷答卷。' }, 409, PRIVATE);
    }
    if (error.status) return reply({ error: error.code || error.message, message: error.message }, error.status, PRIVATE);
    console.error('art mock request failed', error?.name || 'Error', String(error?.message || '').split(':')[0]);
    return reply({ error: 'art_mock_unavailable', message: '真题模考暂不可用，请稍后重试。' }, 503, PRIVATE);
  }
}

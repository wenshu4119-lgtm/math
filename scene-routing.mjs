import { matchesJuniorMathAnswer } from './frontend/services/junior-math-answer.js';
import { FULL_MANUAL_CATALOG } from './manual-catalog.mjs';

export const LEARNER_CATEGORIES = Object.freeze({
  junior_burst: { label: '初中单科爆破', stage: 'junior', mode: 'weekend_burst' },
  senior_burst: { label: '高中单科爆破', stage: 'senior', mode: 'weekend_burst' },
  senior_full: { label: '高中全脱产', stage: 'senior', mode: 'full_time' },
  art_full: { label: '艺考生全脱产', stage: 'art_culture', mode: 'full_time' },
  zhongkao_full: { label: '中考冲刺全脱产', stage: 'junior', mode: 'full_time' },
  online_member: { label: '自主提分检测', stage: '', mode: 'online_member' },
  qbank_practice: { label: '九维题库自主刷题', stage: '', mode: 'qbank_practice' }
});
const LEGACY_SCENES = Object.freeze({ weekend_burst: 'senior_burst', full_time: 'art_full', gaokao_full: 'senior_full' });
export const USER_SCENES = new Set([...Object.keys(LEARNER_CATEGORIES), ...Object.keys(LEGACY_SCENES)]);
export const NORMALIZED_SCENE_SQL = `CASE u.user_scene WHEN 'weekend_burst' THEN 'senior_burst'
  WHEN 'full_time' THEN 'art_full' WHEN 'gaokao_full' THEN 'senior_full' ELSE COALESCE(u.user_scene,'online_member') END`;
const SUBJECT_KEYS = new Set(['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo']);
const SCENE_SUBJECTS = Object.freeze({
  junior: Object.freeze(['cn','math','en','phys','chem','politics','hist']),
  senior: Object.freeze([...SUBJECT_KEYS]),
  art_culture: Object.freeze([...SUBJECT_KEYS])
});
const BURST_SUBJECTS = Object.freeze({ junior_burst: SCENE_SUBJECTS.junior, senior_burst: SCENE_SUBJECTS.senior });
const STAGES = new Set(['junior', 'senior', 'art_culture']);

export function normalizeUserScene(scene) {
  return Object.hasOwn(LEARNER_CATEGORIES, scene) ? scene : Object.hasOwn(LEGACY_SCENES, scene) ? LEGACY_SCENES[scene] : '';
}

export function sceneCategory(scene) {
  return LEARNER_CATEGORIES[normalizeUserScene(scene) || 'online_member'];
}

function badScope(code, message) {
  throw Object.assign(new Error(message), { status: 403, code });
}

const bankStage = stage => stage === 'art_culture' ? 'senior' : stage;
const juniorRelatedMathNodes = Object.freeze(FULL_MANUAL_CATALOG.junior.math.flatNodes
  .filter(node => node.foundationBridge && node.bridge?.nodeIds?.length)
  .map(node => node.nodeId));
const juniorRelatedMathNodeSet = new Set(juniorRelatedMathNodes);

export function enforceSceneScope(account, stage, subject, { bridge = false, oneSubject = false, nodeId, nodeIds } = {}) {
  const locked = account?.lockedStage;
  const category = normalizeUserScene(account?.user_scene || account?.learnerCategory);
  const bound = account?.sceneMode === 'weekend_burst'
    ? account.allowedSubjectKeys || (category==='junior_burst' ? account.subjectKeys || ['math'] : BURST_SUBJECTS[category]) || account.subjectKeys : null;
  const subjectKey = subject || (bound && oneSubject ? account.subjectKeys?.[0] || bound[0] : '');
  const juniorBridge = Boolean(bridge && bankStage(locked) === 'senior' && stage === 'junior' && subjectKey === 'math');
  if (!juniorBridge && bound && ((!subjectKey && !bound.length) || (subjectKey && subjectKey !== 'all' && subjectKey !== 'total' && !bound.includes(subjectKey))
      || (oneSubject && !bound.includes(subjectKey)))) {
    badScope('subject_not_bound', '请选择当前爆破工作台支持的科目。');
  }
  if (locked && stage && bankStage(stage) !== bankStage(locked) && !juniorBridge) {
    badScope('stage_not_allowed', '当前学员类别已锁定学习学段。');
  }
  if (juniorBridge && ((nodeId !== undefined && !juniorRelatedMathNodeSet.has(nodeId))
      || (Array.isArray(nodeIds) && nodeIds.some(id => !juniorRelatedMathNodeSet.has(id))))) {
    badScope('related_node_not_allowed', '当前学员类别可查看初中关联知识补充中的对应考点。');
  }
  return { stage: juniorBridge ? 'junior' : locked || stage, subjectKey, bankStage: bankStage(juniorBridge ? 'junior' : locked || stage),
    allowedSubjects: juniorBridge ? ['math'] : bound, allowedNodeIds: juniorBridge ? juniorRelatedMathNodes : null };
}

function parseArray(raw) {
  try {
    const value = JSON.parse(raw || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function sceneAccount(row, studentId = '') {
  const targetScoreTier = Number(row?.target_score_tier || 400);
  const userScene = normalizeUserScene(row?.user_scene) || 'online_member';
  const category = sceneCategory(userScene);
  const configured = BURST_SUBJECTS[userScene] || [];
  const eligible = BURST_SUBJECTS[userScene] || SCENE_SUBJECTS[category.stage || row?.stage] || SCENE_SUBJECTS.senior;
  const keys = [...new Set(parseArray(row?.subject_keys_json))].filter(key => eligible.includes(key));
  const selected = category.mode==='weekend_burst' && !keys.length ? ['math'] : keys;
  const allowedSubjectKeys = userScene==='junior_burst' ? selected : configured;
  return {
    studentId: String(row?.student_id || studentId),
    user_scene: userScene, userScene, learnerCategory: userScene, categoryLabel: category.label,
    sceneMode: category.mode, studyMode: category.mode === 'full_time' ? 'full_time' : 'part_time',
    lockedStage: category.stage, allowJuniorMathBridge: bankStage(category.stage || row?.stage) === 'senior',
    canUseFaceToFace: category.mode === 'full_time' || category.mode === 'weekend_burst',
    subjectKeys: selected,
    enrolledSubjectKeys: keys,
    allowedSubjectKeys,
    studentAlias: row?.display_alias || '',
    targetScore: Number(row?.goal_target || targetScoreTier),
    lockedTargetScore: Number.isFinite(Number(row?.goal_target)) && Number(row.goal_target)>0 ? Math.round(Number(row.goal_target)) : null,
    targetScoreTier,
    stage: category.stage || row?.stage || ''
  };
}

export async function loadSceneAccount(db, studentId) {
  if (!db || !studentId) return sceneAccount(null, studentId);
  const row = await db.prepare(
    `SELECT p.student_id, p.display_alias, p.stage, p.target_score_tier,
       json_extract(CASE WHEN json_valid(p.workspace_state_json) THEN p.workspace_state_json ELSE '{}' END,
         '$.v2State.goalPlanning.targetScore') AS goal_target, u.user_scene, u.subject_keys_json
     FROM student_profiles p LEFT JOIN users u ON p.student_id = u.student_id
     WHERE p.student_id = ?`
  ).bind(studentId).first();
  return sceneAccount(row, studentId);
}

export async function listSceneAccounts(db, { query, offset, category, includeFamilyBinding = false }) {
  const term = String(query || '').trim().slice(0, 80);
  const start = Math.min(100000, Math.max(0, Math.trunc(Number(offset) || 0)));
  const normalized = category && category !== 'all' ? normalizeUserScene(category) : '';
  if (category && category !== 'all' && !normalized) throw Object.assign(new Error('请选择有效的学员类别。'), { status: 400 });
  const { results } = await db.prepare(
    `SELECT p.student_id, p.display_alias, p.stage, p.target_score_tier,
       json_extract(CASE WHEN json_valid(p.workspace_state_json) THEN p.workspace_state_json ELSE '{}' END,
         '$.v2State.goalPlanning.targetScore') AS goal_target, u.user_scene, u.subject_keys_json
         ${includeFamilyBinding ? ", CASE WHEN u.role='student' THEN u.id END AS student_account_id, CASE WHEN u.role='student' THEN u.bind_code END AS family_bind_code" : ''}
     FROM student_profiles p LEFT JOIN users u ON p.student_id = u.student_id
     WHERE (instr(p.student_id, ?) > 0 OR instr(p.display_alias, ?) > 0)
       ${normalized ? `AND ${NORMALIZED_SCENE_SQL} = ?` : ''}
     ORDER BY p.updated_at DESC, p.student_id ASC LIMIT 31 OFFSET ?`
  ).bind(term, term, ...(normalized ? [normalized] : []), start).all();
  const users = results.slice(0, 30).map(row => {
    const account = sceneAccount(row);
    return { ...account, userScene: account.user_scene, displayAlias: row.display_alias,
      ...(includeFamilyBinding ? { accountId: row.student_account_id || null, familyBindCode: row.family_bind_code || null } : {}) };
  });
  return { ok: true, users, hasMore: results.length > 30 };
}

export function configureLearnerCategory(scene, subjectKeys) {
  const normalized = normalizeUserScene(scene);
  if (!normalized) {
    throw Object.assign(new Error('请选择有效的学员场景。'), { status: 400 });
  }
  const config = sceneCategory(normalized);
  const supported = BURST_SUBJECTS[normalized];
  const eligible = supported || SCENE_SUBJECTS[config.stage] || SCENE_SUBJECTS.senior;
  const keys = Array.isArray(subjectKeys) ? [...new Set(subjectKeys)] : [];
  if (keys.some(key => !eligible.includes(key))) {
    throw Object.assign(new Error('请选择当前学员场景支持的学科。'), { status: 400 });
  }
  return { userScene: normalized, learnerCategory: normalized, categoryLabel: config.label,
    subjectKeys: supported && !keys.length ? ['math'] : keys, stage: bankStage(config.stage) };
}

export async function updateSceneAccount(db, { studentId, userScene, learnerCategory, category, subjectKeys }) {
  const preset = configureLearnerCategory(learnerCategory || userScene || category, subjectKeys);
  const sid = String(studentId || '').trim().slice(0, 64);
  const sceneChange = db.prepare(
    `INSERT INTO users (student_id, user_scene, subject_keys_json)
     SELECT student_id, ?, ? FROM student_profiles WHERE student_id = ?
     ON CONFLICT(student_id) DO UPDATE SET user_scene = excluded.user_scene,
       subject_keys_json = excluded.subject_keys_json, updated_at = datetime('now')`
  ).bind(preset.userScene, JSON.stringify(preset.subjectKeys), sid);
  const [result] = await db.batch(preset.stage ? [sceneChange, db.prepare(
    `UPDATE student_profiles SET stage=?, grade_label=CASE WHEN stage<>? THEN ? ELSE grade_label END,
      updated_at=datetime('now') WHERE student_id=? AND changes()=1`
  ).bind(preset.stage, preset.stage, preset.stage === 'junior' ? '初中' : '高中', sid)] : [sceneChange]);
  if (!result.meta?.changes) throw Object.assign(new Error('未找到学员档案。'), { status: 404 });
  const account = await loadSceneAccount(db, sid);
  return { ok: true, user: { ...account, userScene: account.user_scene, displayAlias: account.studentAlias } };
}

export async function ensureSceneAccount(db, studentId, memberLevel) {
  return db.prepare('INSERT OR IGNORE INTO users (student_id, user_scene) VALUES (?, ?)')
    .bind(studentId, memberLevel === 'camp_member' ? 'art_full' : 'online_member').run();
}

async function hashToken(token) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function resolveGuestToken(db, token) {
  if (!db || !/^PROFILE-[0-9a-f]{64}$/.test(token || '')) return null;
  const row = await db.prepare('SELECT student_id FROM guest_learning_profiles WHERE access_hash = ?')
    .bind(await hashToken(token)).first();
  return row?.student_id || null;
}

function normalizeAnswer(answer) {
  return String(answer ?? '').normalize('NFKC').replace(/\s+/g, '').toUpperCase();
}

function normalizeRecitation(answer) {
  return normalizeAnswer(answer).replace(/[，。；、！？：,.!?;:'"“”‘’$\\]/g, '');
}

function normalizeGuestChoice(answer) {
  return String(answer || '').normalize('NFKC').trim()
    .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1]
    ?.toUpperCase().replace(/[^A-H]/g, '').split('').sort().join('') || '';
}

export function checkSceneRumination(gate, payload) {
  if (payload?.date !== gate.ruminationDate || !Array.isArray(payload.wrongAnswers)
    || !Array.isArray(payload.recitationAnswers)) return false;

  const wrong = new Map(payload.wrongAnswers.map(item => [String(item?.id || ''), item]));
  const recitation = new Map(payload.recitationAnswers.map(item => [String(item?.id || ''), item]));
  return gate.wrongQuestions.every((question, index) => {
    const submission = wrong.get(String(question.qId || index));
    const key = question.options?.length
      ? String(question.answer || '').normalize('NFKC').trim().match(/^(?:答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1]
      : '';
    if (!key) return submission?.confirmed === true;
    return normalizeRecitation(submission?.answer).split('').sort().join('')
      === normalizeRecitation(key).split('').sort().join('');
  }) && gate.recitationClozeItems.every((item, index) => {
    const submission = recitation.get(String(item.itemId || index));
    if (!item.clozeAnswers?.length) return submission?.confirmed === true;
    return Array.isArray(submission?.answers) && item.clozeAnswers.every((answer, answerIndex) =>
      normalizeRecitation(answer?.answer ?? answer) === normalizeRecitation(submission.answers[answerIndex]));
  });
}

export async function saveGuestSceneProfile(db, { phone, stage, subjectKey, targetScore, answers }, quizForStage, prepareAttribution) {
  const mobile = String(phone || '').trim();
  const score = Number(targetScore);
  if (!/^1[3-9]\d{9}$/.test(mobile)) {
    throw Object.assign(new Error('请输入有效的 11 位手机号码。'), { status: 400 });
  }
  if (!STAGES.has(stage) || !SUBJECT_KEYS.has(subjectKey) || !Number.isInteger(score) || score < 1 || score > 900
    || !Array.isArray(answers) || answers.length < 5 || answers.length > 8) {
    throw Object.assign(new Error('请先完成本次快测再保存档案。'), { status: 400 });
  }
  const quiz = await quizForStage(db, { stage, subjectKey, count: answers.length, targetScoreTier: score });
  const responses = new Map(answers.map(row => [String(row?.questionId || row?.qId || ''), String(row?.answer || '').slice(0, 1000)]));
  if (quiz.questions.length !== answers.length || quiz.questions.some(question => !responses.get(String(question.qId))?.trim())) {
    throw Object.assign(new Error('快测题目已更新，请重新完成快测再保存。'), { status: 409 });
  }

  const sid = `trial_${crypto.randomUUID().replace(/-/g, '')}`;
  const token = `PROFILE-${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`;
  const timestamp = new Date().toISOString();
  const tested = quiz.questions.map(question => {
    const answer = responses.get(String(question.qId));
    const expectedChoice = question.options?.length ? normalizeGuestChoice(question.answer) : '';
    return {
      qId: question.qId,
      nodeId: question.manualNodeId,
      question: question.stem || question.stemText || '',
      answer,
      correct: Boolean(answer.trim()) && (expectedChoice
        ? normalizeGuestChoice(answer) === expectedChoice
        : question.manualNodeId?.startsWith('junior_math_pep_')
          ? matchesJuniorMathAnswer(answer, question.answer) : normalizeAnswer(answer) === normalizeAnswer(question.answer)),
      correctAnswer: question.answer
    };
  });
  const byNode = new Map();
  for (const question of tested) {
    if (!question.nodeId) continue;
    const stats = byNode.get(question.nodeId) || { attempts: 0, correct: 0 };
    stats.attempts += 1;
    stats.correct += Number(question.correct);
    byNode.set(question.nodeId, stats);
  }
  const nodeStats = Object.fromEntries([...byNode].map(([nodeId, test]) => [nodeId, {
    ...test,
    wrong: test.attempts - test.correct,
    source: 'quick_quiz',
    history: [{ at: timestamp, type: 'quick_quiz', total: test.attempts, wrong: test.attempts - test.correct }],
    lastUpdatedAt: timestamp,
    redSinceAt: test.correct === test.attempts ? '' : timestamp
  }]));
  const workspace = {
    studentId: sid, manualStage: stage === 'junior' ? 'junior' : 'senior', manualSubject: subjectKey,
    v2State: { stage, targetScoreTier: score, studyMode: 'part_time', nodeStats }
  };
  const attribution = prepareAttribution ? await prepareAttribution(sid, timestamp) : [];
  await db.batch([
    db.prepare(`INSERT INTO student_profiles (
      student_id, display_alias, stage, grade_label, enrollment_category, province,
      target_score_tier, workspace_state_json
    ) VALUES (?, '自检学员', ?, ?, 'graduation_sprint', '湖北省', ?, ?)`)
      .bind(sid, workspace.manualStage, stage === 'junior' ? '初中' : '高中', score, JSON.stringify(workspace)),
    db.prepare('INSERT INTO users (student_id) VALUES (?)').bind(sid),
    db.prepare(`INSERT INTO guest_learning_profiles (
      student_id, access_hash, phone, stage, subject_key, target_score, result_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(sid, await hashToken(token), mobile, stage, subjectKey, score, JSON.stringify(tested)),
    ...attribution
  ]);
  return { ok: true, verified: true, profileSaved: true, role: 'student', accessRole: 'student', trial: true,
    studentId: sid, studentAlias: '自检学员', user_scene: 'online_member', subjectKeys: [], stage, accessToken: token };
}

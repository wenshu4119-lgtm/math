import { findManualNodeById } from '../manual-catalog.mjs';
import { enforceSceneScope, loadSceneAccount } from '../scene-routing.mjs';
import { getTeacherClassroomLights } from '../teacher-classroom-store.mjs';
import { workspaceNodeLight } from '../combat-upgrade-engine.mjs';
import { getMembershipAccess, membershipSubjectKeys } from './membership-api.mjs';

const DAY_MS = 86_400_000;
const intervals = { green: 14, yellow: 3 };
const stages = new Set(['junior', 'senior', 'art', 'art_culture']);
const artSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'];

function eventTime(value) {
  if (typeof value !== 'string') return 0;
  const utc = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value) ? value.replace(' ', 'T') + 'Z' : value;
  return Date.parse(utc) || 0;
}

function parsedWorkspace(value) {
  try { return JSON.parse(value)?.v2State || {}; } catch { return {}; }
}

function workspaceActivity(record) {
  const history = Array.isArray(record.history) ? record.history : [];
  return history.reduce((latest, item) => Number(item?.total) > 0 ? Math.max(latest, eventTime(item.at)) : latest,
    Math.max(eventTime(record.lastDailyAt), eventTime(record.lastExamAt)));
}

export async function getStudentReviewQueue(db, { studentId, stage, allowedSubjects = null, now = Date.now() }) {
  if (allowedSubjects?.length === 0) return { items: [], activityByNode: {} };
  const bankStage = stage === 'art_culture' ? 'senior' : stage;
  const [profile, qbank, classroom, blind] = await Promise.all([
    db.prepare('SELECT workspace_state_json FROM student_profiles WHERE student_id=?').bind(studentId).first(),
    db.prepare('SELECT node_id, subject, light, last_attempt_at FROM user_qbank_node_progress WHERE user_id=? AND stage=?')
      .bind(studentId, bankStage).all(),
    getTeacherClassroomLights(db, studentId),
    db.prepare(`SELECT b.node_id,b.state,b.reviewed_at,b.passed_at,b.updated_at,
      (SELECT MAX(a.submitted_at) FROM student_blind_attempts a
        WHERE a.student_id=b.student_id AND a.node_id=b.node_id) AS last_attempt_at
      FROM student_blind_mastery b
      LEFT JOIN student_manual_progress m ON m.student_id=b.student_id AND m.node_id=b.node_id
      WHERE b.student_id=? AND b.stage=? AND b.state IN ('yellow','green')
        AND COALESCE(m.updated_at,'')=b.authority_updated_at
        AND COALESCE(m.light_status,'')=b.authority_light`).bind(studentId, bankStage).all().catch(error => {
      if (String(error.message).includes('no such table: student_blind_mastery')) return { results: [] };
      throw error;
    })
  ]);
  const workspace = parsedWorkspace(profile?.workspace_state_json);
  const progress = new Map();
  const add = (nodeId, light, observedAt, practicedAt, activityAt = observedAt) => {
    const node = findManualNodeById(nodeId);
    if (!observedAt || observedAt > now || !node || node.nodeId !== nodeId || node.stage !== bankStage ||
        (allowedSubjects && !allowedSubjects.includes(node.subjectKey)) ||
        (node.subjectKey === 'en' && (/^senior_en_c26(?:_|$)/.test(nodeId) ||
          /听力|听说考试|\blistening\b/i.test(`${node.title} ${node.chapterTitle}`)))) return;
    const prior = progress.get(nodeId);
    if (prior && prior.observedAt > observedAt) return;
    const lastPracticedAt = Math.max(prior?.practicedAt || 0, practicedAt);
    progress.set(nodeId, { node, light, observedAt, practicedAt: lastPracticedAt, activityAt: Math.max(activityAt, lastPracticedAt) });
  };
  for (const [nodeId, record] of Object.entries(workspace.nodeStats || {})) {
    if (!record || typeof record !== 'object') continue;
    const practicedAt = workspaceActivity(record);
    add(nodeId, workspaceNodeLight(record, workspace.thresholds || {}), Math.max(practicedAt, eventTime(record.lastUpdatedAt)), practicedAt);
  }
  for (const row of qbank.results || []) {
    const record = workspace.nodeStats?.[row.node_id];
    const time = eventTime(row.last_attempt_at);
    const light = record?.examOverride === 'red' ?
      (row.light === 'green' && time > eventTime(record.lastExamAt) ? 'yellow' : 'red') : row.light;
    add(row.node_id, light, time, time);
  }
  for (const row of blind.results || []) {
    const practicedAt = Math.max(eventTime(row.last_attempt_at), eventTime(row.passed_at));
    const time = Math.max(practicedAt, eventTime(row.updated_at));
    add(row.node_id, row.state, time, practicedAt, Math.max(eventTime(row.reviewed_at), practicedAt) || time);
  }
  for (const row of classroom) {
    if (row.stage !== bankStage) continue;
    const time = eventTime(row.recordedAt);
    add(row.nodeId, row.nextLight, time, time);
  }

  const items = [...progress.values()].flatMap(({ node, light, activityAt, practicedAt }) => {
    if (!Object.hasOwn(intervals, light)) return [];
    const intervalDays = intervals[light];
    const dueAt = activityAt + intervalDays * DAY_MS;
    if (now <= dueAt) return [];
    return [{
      nodeId: node.nodeId, subjectKey: node.subjectKey, subjectLabel: node.subjectLabel, title: node.title,
      light, intervalDays, daysSinceActivity: Math.floor((now - activityAt) / DAY_MS),
      lastPracticedAt: practicedAt ? new Date(practicedAt).toISOString() : null, dueAt: new Date(dueAt).toISOString()
    }];
  }).sort((left, right) => left.dueAt.localeCompare(right.dueAt) || left.nodeId.localeCompare(right.nodeId));
  const activityByNode = Object.fromEntries([...progress].map(([nodeId, record]) => [nodeId, record.observedAt]));
  return { items, activityByNode };
}

function scopedReview(account, identity, access, input) {
  const requestStage = input.get('stage');
  if (requestStage && !stages.has(requestStage)) {
    throw Object.assign(new Error('请选择有效的学习学段。'), { status: 400, code: 'invalid_stage' });
  }
  const picked = requestStage || account.lockedStage || identity.gradeBand || account.stage || 'senior';
  const stage = picked === 'art' || (picked === 'senior' && identity.gradeBand === 'art') ? 'art_culture' : picked;
  const subject = input.get('subject');
  const requestedSubject = subject && subject !== 'all' ? subject : '';
  const scoped = access.premium && access.unrestricted === false;
  const learner = scoped && account.sceneMode === 'weekend_burst' ? { ...account, sceneMode: 'online_member' } : account;
  const range = enforceSceneScope(learner, stage, requestedSubject);
  const scopes = [range.allowedSubjects,
    scoped ? membershipSubjectKeys(access, range.stage) : null,
    range.stage === 'art_culture' ? artSubjects : null,
    requestedSubject ? [requestedSubject] : null].filter(Array.isArray);
  const allowedSubjects = scopes.length ? scopes[0].filter(key => scopes.every(list => list.includes(key))) : null;
  return { stage: range.stage, allowedSubjects };
}

export async function handleStudentReviewQueue(request, env, url, { resolveAccessIdentity, reply, now = Date.now }) {
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  try {
    const identity = await resolveAccessIdentity(request, env, url);
    if (!identity) return reply({ error: 'login_required' }, 401);
    if (identity.role !== 'student' || !identity.studentId || identity.shared || identity.trial) {
      return reply({ error: 'student_account_required' }, 403);
    }
    const [account, access] = await Promise.all([
      loadSceneAccount(env.DB, identity.studentId), getMembershipAccess(env.DB, identity)
    ]);
    const scope = scopedReview(account, identity, access, url.searchParams);
    const queue = await getStudentReviewQueue(env.DB, { ...scope, studentId: identity.studentId, now: now() });
    return reply({ ok: true, ...queue, allowedSubjects: scope.allowedSubjects });
  } catch (error) {
    if (error.status) return reply({ error: error.code || 'review_queue_failed', message: error.message }, error.status);
    console.error('Student review queue unavailable', error?.name || 'Error');
    return reply({ error: 'review_queue_unavailable', message: '复盘队列暂时无法读取。' }, 503);
  }
}

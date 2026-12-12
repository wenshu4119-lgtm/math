import { addDaysIso, defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { verifySingleRecitationItem } from '../art-sprint-loops.mjs';
import { buildClozeForRecitationItem, enrichAndOrderRecitationEntry } from '../art-recitation-pack.mjs';
import { getPresetRecitation, withExplicitRecitationFields } from '../preset-recitation.mjs';
import { enforceSceneScope } from '../scene-routing.mjs';
import { gradeSmartFields } from '../public/shared/grade-answer-smart.mjs';

const subjects = ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo'];
const limit = 12;
const excludedEnglish = /听力|\blistening\b/i;


function stageFor(account) {
  return (account.lockedStage || account.stage) === 'junior' ? 'junior' : 'senior';
}

function availableSubjects(account) {
  return subjects.filter(subject => {
    if (Array.isArray(account.membershipSubjects) && !account.membershipSubjects.includes(subject)) return false;
    if (account.sceneMode === 'weekend_burst' && account.subjectKeys?.length && !account.subjectKeys.includes(subject)) return false;
    try { return enforceSceneScope(account, stageFor(account), subject, { oneSubject: true }).subjectKey === subject; }
    catch (error) { if (error.status === 403) return false; throw error; }
  });
}

function eligible(row, account, available) {
  const stage = row.manual_node_id ? (row.manual_node_id.startsWith('junior_') ? 'junior' : 'senior')
    : row.item_id ? 'senior' : stageFor(account);
  return stage === stageFor(account) && available.includes(row.subject_key) &&
    (row.subject_key !== 'en' || !excludedEnglish.test([row.category, row.title, row.content_text, row.manual_node_id].join(' ')));
}

export function canClaimRecitation(row, account) {
  return eligible(row, account, availableSubjects(account));
}

// No daily seeding or course-wide access check is needed to show an individual's counts.
export async function recitationSummary(db, studentId, account, date = defaultTodayShanghaiIso()) {
  const allowed = availableSubjects(account);
  const { results } = await db.prepare(`SELECT r.verify_status, r.subject_key, r.item_id, r.title,
      r.content_text, b.manual_node_id, b.category FROM art_recitation_logs r
    JOIN art_student_profiles p USING(profile_id)
    LEFT JOIN art_recitation_bank b ON b.item_id = r.item_id
    WHERE p.student_id = ? AND p.is_demo = 0 AND r.assigned_date = ?`).bind(studentId, date).all();
  const visible = results.filter(row => eligible(row, account, allowed));
  return { ok: true, date, total: visible.length, passed: visible.filter(row => row.verify_status === 'passed').length };
}

function material(row, ordinal) {
  const enriched = enrichAndOrderRecitationEntry({ itemId: row.item_id, subjectKey: row.subject_key,
    title: row.title, category: row.category, promptText: row.prompt_text, contentText: row.content_text,
    memoryTip: row.memory_tip, manualNodeId: row.manual_node_id }, ordinal);
  const cloze = getPresetRecitation(row) || buildClozeForRecitationItem(enriched);
  const answers = (cloze.answers || []).map(field => ({ label: field.label, answer: field.answer }))
    .filter(field => String(field.answer ?? '').trim());
  let prompt = cloze.clozeText;
  const memorizedSegment = !answers.length && String(row.content_text || '').match(/[\p{L}\p{N}][^\n；。;!?！？]{1,23}/u)?.[0]?.trim();
  if (memorizedSegment) {
    prompt = row.content_text.replace(memorizedSegment, '〔1〕____');
    answers.push({ label: '默写', answer: memorizedSegment });
  }
  return { logId: row.log_id, title: row.title, subjectKey: row.subject_key, status: row.verify_status,
    prompt, answers };
}

const assignedRows = `SELECT r.*, b.item_id AS bank_item_id, b.title AS bank_title, b.category, b.prompt_text,
  b.content_text AS bank_content, b.memory_tip, b.manual_node_id FROM art_recitation_logs r
  JOIN art_student_profiles p USING(profile_id) LEFT JOIN art_recitation_bank b ON b.item_id = r.item_id`;

function fromBank(row) {
  return row.bank_item_id ? { ...row, title: row.bank_title, content_text: row.bank_content } : row;
}

async function stableId(...parts) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(parts)));
  return Array.from(new Uint8Array(digest).slice(0, 16), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function seedDay(db, studentId, account, available, date) {
  const { results } = await db.prepare(`WITH history AS (
      SELECT r.item_id, MAX(r.assigned_date) AS last_seen FROM art_recitation_logs r
      JOIN art_student_profiles p USING(profile_id) WHERE p.student_id = ? AND r.assigned_date < ? GROUP BY r.item_id
    ), ranked AS (
      SELECT b.*, ROW_NUMBER() OVER (PARTITION BY b.subject_key ORDER BY h.last_seen, b.priority_weight DESC, b.item_id) AS position
      FROM art_recitation_bank b LEFT JOIN history h USING(item_id)
      WHERE b.subject_key IN (SELECT value FROM json_each(?))
        AND (substr(COALESCE(b.manual_node_id, ''), 1, 7) = 'junior_') = ?
    ) SELECT * FROM ranked WHERE position <= 16 ORDER BY position`)
    .bind(studentId, date, JSON.stringify(available), Number(stageFor(account) === 'junior')).all();
  const picked = available.flatMap(key => results.filter(row => row.subject_key === key && eligible(row, account, available)).slice(0, 2))
    .slice(0, limit);
  if (!picked.length) return;
  const owned = await db.prepare(`SELECT profile_id FROM art_student_profiles WHERE student_id = ? AND is_demo = 0
    ORDER BY (substr(profile_id,1,6) = 'recit_') ASC, updated_at DESC, profile_id LIMIT 1`).bind(studentId).first();
  const profileId = owned?.profile_id || `recit_${await stableId(studentId)}`;
  const writes = await Promise.all(picked.map(async item => db.prepare(`INSERT OR IGNORE INTO art_recitation_logs (
      log_id, profile_id, subject_key, item_id, track_type, title, content_text, source_q_id, assigned_date, verify_due_date
    ) SELECT ?, profile_id, ?, ?, 'regular', ?, ?, ?, ?, ? FROM art_student_profiles
      WHERE profile_id = ? AND student_id = ? AND is_demo = 0`)
    .bind(`recit_log_${await stableId(profileId, item.item_id, date)}`, item.subject_key, item.item_id,
      item.title, item.content_text, item.source_q_id || '', date, date, profileId, studentId)));
  if (!owned) writes.unshift(db.prepare(`INSERT OR IGNORE INTO art_student_profiles
    (profile_id, student_id, display_name, start_date, end_date, study_mode)
    SELECT ?, student_id, display_alias, ?, ?, 'part_time' FROM student_profiles WHERE student_id = ?`)
    .bind(profileId, date, addDaysIso(date, 1), studentId));
  await db.batch(writes);
}

export async function loadOfflineRecitationPack(db, studentId, account, date = defaultTodayShanghaiIso()) {
  const available = availableSubjects(account);
  async function loadRows() {
    const { results } = await db.prepare(`${assignedRows} WHERE p.student_id = ? AND p.is_demo = 0 AND r.assigned_date = ?
      ORDER BY r.is_red_light DESC, r.created_at ASC, r.log_id`).bind(studentId, date).all();
    return results.map(fromBank).filter(row => eligible(row, account, available)).slice(0, limit);
  }
  let rows = await loadRows();
  if (!rows.length && available.length) {
    await seedDay(db, studentId, account, available, date);
    rows = await loadRows();
  }
  const items = (await withExplicitRecitationFields(db, rows)).map(material).filter(item => item.answers.length);
  return { ok: true, date, items };
}

export async function getAssignedRecitationMaterial(db, logId) {
  const row = await db.prepare(assignableRecitationQuery).bind(logId).first();
  if (!row) return null;
  const [source] = await withExplicitRecitationFields(db, [fromBank(row)]);
  return { ...material(source, 0), fullAnswer: source.content_text };
}

const assignableRecitationQuery = assignedRows + ' WHERE r.log_id = ?';

export async function syncOfflineRecitation(db, studentId, account, body, onPassed, today = defaultTodayShanghaiIso(), { online = false } = {}) {
  const { logId, answers } = body || {};
  if (typeof logId !== 'string' || !logId || logId.length > 128 || !Array.isArray(answers) ||
    !answers.length || answers.length > 50 || answers.some(value => typeof value !== 'string' || value.length > 4000)) {
    return { error: 'invalid_recitation_answer', status: 400 };
  }
  const row = await db.prepare(`${assignableRecitationQuery} AND p.student_id = ? AND p.is_demo = 0
    ${online ? 'AND r.assigned_date <= ?' : 'AND r.assigned_date BETWEEN ? AND ?'}`)
    .bind(logId, studentId, ...(online ? [today] : [addDaysIso(today, -7), today])).first();
  if (!row || !eligible(fromBank(row), account, availableSubjects(account))) {
    return { error: 'recitation_not_found', status: 404 };
  }
  let grade;
  if (row.verify_status !== 'passed') {
    if (row.verify_status !== 'pending') return { error: 'recitation_already_verified', status: 409 };
    const [source] = await withExplicitRecitationFields(db, [fromBank(row)]);
    const current = material(source, 0);
    grade = gradeSmartFields(answers, current.answers, { subject: current.subjectKey, questionType: '填空', prompt: current.prompt });
    if (!grade.correct) return { error: 'incorrect_recitation_answer', status: 422, ...grade };
    const result = await verifySingleRecitationItem(db, { logId, status: 'passed', idempotentPass: true });
    if (result.status !== 'passed') return { error: 'recitation_already_verified', status: 409 };
    await onPassed?.(result.updated.profile_id);
  }
  return { ok: true, logId, passed: true, ...(grade ? { feedback: grade.feedback } : {}) };
}

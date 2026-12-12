import { defaultTodayShanghaiIso, addDaysIso } from './art-sprint-engine.mjs';
import { demoteNodesToRedInD1 } from './art-light-table.mjs';
import { pickHomologousVariantIdsForWrongQ } from './art-sprint-loops.mjs';
import { findManualNodeById } from './manual-catalog.mjs';
import { enforceSceneScope } from './scene-routing.mjs';
import { canClaimRecitation } from './src/offline-recitation.mjs';

async function keyFor(...parts) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(parts)));
  return Array.from(new Uint8Array(bytes).slice(0, 16), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function assignSceneRecitation(db, { studentId, profileId = '', itemId, account, selfClaim = false } = {}) {
  if (!studentId || !itemId) throw Object.assign(new Error('缺少学员或背诵条目。'), { status: 400 });
  const today = defaultTodayShanghaiIso();
  const [bankItem, owned] = await Promise.all([
    db.prepare(`SELECT * FROM art_recitation_bank WHERE item_id = ? AND subject_key IN ('cn','en','hist','politics','geo','phys','chem')`)
      .bind(itemId).first(),
    profileId ? db.prepare(`SELECT profile_id FROM art_student_profiles WHERE profile_id = ? AND student_id = ? AND is_demo = 0`)
      .bind(profileId, studentId).first() : db.prepare(
      `SELECT profile_id FROM art_student_profiles WHERE student_id = ? AND is_demo = 0
       AND substr(profile_id, 1, 6) <> 'recit_' ORDER BY updated_at DESC, profile_id DESC LIMIT 1`
    ).bind(studentId).first()
  ]);
  if (!bankItem || (profileId && !owned)) throw Object.assign(new Error('背诵条目或学员档案不存在。'), { status: 404 });
  if (selfClaim && !canClaimRecitation(bankItem, account)) {
    throw Object.assign(new Error('这条背诵不在当前学段或已开通学科内。'), { status: 403 });
  }
  const stage = bankItem.manual_node_id?.startsWith('junior_') ? 'junior' : findManualNodeById(bankItem.manual_node_id)?.stage || 'senior';
  enforceSceneScope(account, stage, bankItem.subject_key, { oneSubject: true });
  const targetId = owned?.profile_id || `recit_${await keyFor(studentId)}`;
  const existing = await db.prepare(
    `SELECT * FROM art_recitation_logs WHERE profile_id = ? AND item_id = ?
       AND assigned_date = ?
     ORDER BY (verify_status = 'pending') DESC, assigned_date DESC, log_id DESC LIMIT 1`
  ).bind(targetId, itemId, today).first();
  if (existing) return { profileId: targetId, item: existing };

  const statements = [];
  if (!owned) statements.push(db.prepare(
    `INSERT OR IGNORE INTO art_student_profiles (profile_id, student_id, display_name, start_date, end_date, study_mode)
     SELECT ?, student_id, display_alias, ?, ?, 'part_time' FROM student_profiles WHERE student_id = ?`
  ).bind(targetId, today, addDaysIso(today, 1), studentId));
  const logId = `recit_log_${await keyFor(targetId, itemId, today)}`;
  statements.push(db.prepare(
    `INSERT OR IGNORE INTO art_recitation_logs (
       log_id, profile_id, subject_key, item_id, track_type, title, content_text, source_q_id,
       assigned_date, verify_due_date, verify_status, is_red_light
     ) SELECT ?, profile_id, ?, ?, 'regular', ?, ?, ?, ?, ?, 'pending', 0
       FROM art_student_profiles WHERE profile_id = ? AND student_id = ? AND is_demo = 0`
  ).bind(logId, bankItem.subject_key, itemId, bankItem.title, bankItem.content_text, bankItem.source_q_id || '',
    today, today, targetId, studentId));
  await db.batch(statements);
  const item = await db.prepare('SELECT * FROM art_recitation_logs WHERE log_id = ?').bind(logId).first();
  if (!item) throw Object.assign(new Error('未找到可保存背诵记录的学员档案。'), { status: 404 });
  return { profileId: targetId, item };
}

export async function syncScenePracticeWrongs(db, { profileRow, taskRow, wrongQuestions = [] }) {
  if (!wrongQuestions.length) return null;
  const today = defaultTodayShanghaiIso();
  const statements = [];
  for (const question of wrongQuestions) {
    const nodeId = String(question.manualNodeId || '');
    const nodeTitle = question.manualNodeTitle || findManualNodeById(nodeId)?.title || '核心考点';
    const history = JSON.stringify([{ date: today.slice(5), taskId: taskRow.task_id,
      action: '练习回填出错', detail: `第 ${taskRow.day_index} 日练习` }]);
    const variants = await pickHomologousVariantIdsForWrongQ(db, {
      qId: question.qId, subjectKey: question.subjectKey || 'math', manualNodeId: nodeId, count: 2
    });
    statements.push(db.prepare(
      `INSERT INTO art_wrong_book (wrong_id, profile_id, q_id, subject_key, manual_node_id, node_title,
         first_wrong_date, last_wrong_date, status, variant_q_ids_json, history_json, source_task_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'stubborn', ?, ?, ?)
       ON CONFLICT(profile_id, q_id) DO UPDATE SET
         wrong_count = art_wrong_book.wrong_count + 1, pass_streak = 0, status = 'stubborn',
         round1_orig_passed = 0, round1_variant_passed = 0, last_wrong_date = excluded.last_wrong_date,
         source_task_id = excluded.source_task_id,
         history_json = json_insert(CASE WHEN json_valid(art_wrong_book.history_json) THEN art_wrong_book.history_json ELSE '[]' END,
           '$[#]', json_extract(excluded.history_json, '$[0]')), updated_at = datetime('now')
       WHERE art_wrong_book.source_task_id <> excluded.source_task_id
         AND NOT EXISTS (
           SELECT 1 FROM json_each(CASE WHEN json_valid(art_wrong_book.history_json) THEN art_wrong_book.history_json ELSE '[]' END) AS event
           WHERE event.type = 'object' AND json_extract(event.value, '$.taskId') = excluded.source_task_id
         )`
    ).bind(`wb_${await keyFor(profileRow.profile_id, question.qId)}`, profileRow.profile_id, question.qId,
      question.subjectKey || 'math', nodeId, nodeTitle, today, today, JSON.stringify(variants), history, taskRow.task_id));
  }
  // A replay after midnight, another task, or a successful retest must not add a
  // second mistake or demote a node that has since been cleared.
  const results = await db.batch(statements);
  const nodes = new Set(wrongQuestions.flatMap((question, i) =>
    results[i]?.meta?.changes && question.manualNodeId ? [question.manualNodeId] : []));
  return nodes.size ? demoteNodesToRedInD1(db, {
    profileRow, nodeIds: [...nodes], reasonLabel: '练习错题待巩固', preserveLockedGray: true
  }) : null;
}

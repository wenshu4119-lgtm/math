// Only the course handlers can select the student and the authorized worksheet.
// No prompts, correct answers or rubric data are written to the draft store.
function fail(code, message, status = 400) {
  throw Object.assign(new Error(message), { code, status });
}

export async function attachStudyMarks(db, course, studentId, day) {
  const { results } = await db.prepare(`SELECT subject_key,item_id,course,learned_at FROM art_study_marks
    WHERE student_id=? AND course IN (?,?) AND day_index=?`).bind(studentId, course, course + ':unmastered', day.dayIndex).all();
  const flags = results.filter(row => row.course !== course);
  const cleared = new Map();
  if (flags.length) {
    const table = course === '120d' ? 'art_120d' : day.dayIndex > 100 ? 'art_100d_review' : 'art_100d';
    const attempts = day.dayIndex > 100 && course === '100d' ? 'art_100d_review_attempts' : 'art_quiz_attempts';
    const rows = await db.prepare(`SELECT subject_key,max(day) AS day FROM (
      SELECT subject_key,last_attempt_on AS day FROM ${table}_progress WHERE student_id=? AND day_index=?
      UNION ALL SELECT subject_key,json_extract(result_json,'$.reviewedOn') FROM ${attempts}
      WHERE student_id=? AND day_index=? AND course=? AND state='submitted' AND json_extract(result_json,'$.queueOnly')=1
    ) GROUP BY subject_key`).bind(studentId,day.dayIndex,studentId,day.dayIndex,
      attempts === 'art_quiz_attempts' ? course : '100d-review').all();
    for (const row of rows.results) cleared.set(row.subject_key, row.day);
  }
  for (const group of day.subjects) {
    const ids = new Set(results.filter(row => row.course === course && row.subject_key === group.key).map(row => row.item_id));
    group.learnedIds = group.items.filter(item => ids.has(item.id)).map(item => item.id);
    group.unmasteredIds = flags.filter(row => row.subject_key === group.key && row.learned_at >= (cleared.get(group.key) || ''))
      .map(row => row.item_id).filter(id => group.items.some(item => item.id === id));
  }
  return day;
}

export async function markStudyItem(db, course, studentId, dayIndex, group, input, today) {
  const flag = input.unmastered === true && input.learned === undefined;
  if (!group || !group.items.some(item => item.id === input.itemId) || (!flag && typeof input.learned !== 'boolean')) {
    fail('invalid_study_item', '请选择当天已分配的学习内容。');
  }
  if (flag) {
    // An explicit flag is separate from the reversible "read" checkbox.
    await db.prepare(`INSERT INTO art_study_marks(student_id,course,day_index,subject_key,item_id,learned_at)
      VALUES (?,?,?,?,?,?) ON CONFLICT(student_id,course,day_index,subject_key,item_id)
      DO UPDATE SET learned_at=excluded.learned_at WHERE learned_at<excluded.learned_at`)
      .bind(studentId,course + ':unmastered',dayIndex,group.key,input.itemId,today).run();
    return {itemId:input.itemId,unmastered:true};
  }
  const sql = input.learned
    ? 'INSERT OR IGNORE INTO art_study_marks(student_id,course,day_index,subject_key,item_id) VALUES (?,?,?,?,?)'
    : 'DELETE FROM art_study_marks WHERE student_id=? AND course=? AND day_index=? AND subject_key=? AND item_id=?';
  await db.prepare(sql).bind(studentId, course, dayIndex, group.key, input.itemId).run();
  return { itemId: input.itemId, learned: input.learned };
}

export async function attachDraft(db, studentId, course, packet) {
  if (!packet || packet.submitted) return packet;
  const row = await db.prepare(`SELECT revision,saved_at,draft_json FROM art_quiz_drafts
    WHERE student_id=? AND course=? AND attempt_id=?`).bind(studentId, course, packet.attemptId ?? packet.id).first();
  if (row) packet.draft = { ...JSON.parse(row.draft_json), savedAt: row.saved_at, revision: row.revision };
  return packet;
}

function validDraft({ inputMode, answers, strokes, channels, sizes, inkSlots }, itemIds, course) {
  const selected = new Set(itemIds);
  const record = data => data && typeof data === 'object' && !Array.isArray(data) &&
    Object.keys(data).every(key => selected.has(key));
  const text = value => typeof value === 'string' && value.length <= 16_384;
  const point = p => Array.isArray(p) && p.length === 3 &&
    p.every(n => Number.isFinite(n) && Math.abs(n) <= 100_000) && p[2] >= 0 && p[2] <= 100;
  const validMode = inputMode === 'pen' ? course !== 'weekly' :
    inputMode === (course.startsWith('100d') ? 'type' : 'online');
  const modes=channels===undefined || course!=='weekly' && record(channels) &&
    Object.values(channels).every(mode=>['touch','pen','type'].includes(mode));
  const geometry=sizes===undefined||record(sizes)&&Object.values(sizes).every(pair=>
    Array.isArray(pair)&&pair.length===2&&pair.every(n=>Number.isSafeInteger(n)&&n>0&&n<=10000));
  return validMode && modes && geometry && record(answers) && record(strokes) &&
    Object.values(answers).every(answer => text(answer) || Array.isArray(answer) && answer.every(text)) &&
    Object.values(strokes).every(lines => Array.isArray(lines) && lines.every(line =>
      Array.isArray(line) && line.length && line.every(point))) &&
    (inkSlots === undefined || (course === '100d' || course === '100d-review') && record(inkSlots) &&
      Object.entries(inkSlots).every(([id, slot]) => {
        if (!slot || !Array.isArray(slot.counts) || !Array.isArray(answers[id]) ||
            Object.keys(slot).some(key => key !== 'active' && key !== 'counts')) return false;
        const { active, counts } = slot;
        const n = strokes[id]?.length || 0;
        return counts.length === answers[id].length && Number.isSafeInteger(active) && active >= 0 &&
          active < counts.length && (!n || sizes?.[id]) &&
          counts.every(k => Number.isSafeInteger(k) && k >= 0 && k <= n) &&
          counts.reduce((sum, k) => sum + k, 0) === n;
      }));
}

// Move only the last acknowledged recitation snapshot out of the live key.
// Run in the same D1 batch as abandonment. A key collision must abort both.
export function archiveRecitationDraft(db, studentId, course, attemptId) {
  const table = course === '100d-review' ? 'art_100d_review_attempts' : 'art_quiz_attempts';
  return db.prepare(`UPDATE art_quiz_drafts SET course='abandoned:' || course
    WHERE student_id=? AND course=? AND attempt_id=? AND EXISTS (
      SELECT 1 FROM ${table} WHERE student_id=? AND course=? AND attempt_id=? AND state='active'
    )`).bind(studentId, course, attemptId, studentId, course, attemptId);
}

export function staleDraft() {
  fail('draft_conflict', '答卷已在其他设备更改或提交。本页输入仍保留，请先复制，再重新打开答卷核对。', 409);
}

// Compare against the live version inside the scoring UPDATE/INSERT as well as
// on autosave. Older clients have no revision, so they may only commit when no
// draft was saved. A frozen 120-day sheet need not check again at self-review.
export function draftGuard(course, studentId, attemptId, revision) {
  if (!Number.isSafeInteger(revision ?? 0) || (revision ?? 0) < 0) fail('invalid_revision', '草稿版本无效。');
  return {
    sql: ` AND COALESCE((SELECT revision FROM art_quiz_drafts WHERE student_id=? AND course=? AND attempt_id=?),0)=?`,
    params: [studentId, course, attemptId, revision ?? 0]
  };
}

export async function saveDraft(db, studentId, course, attempt, input) {
  if (!attempt || attempt.state !== 'active' || attempt.result || attempt.attemptId !== input.attemptId) staleDraft();
  const { inputMode, answers, strokes, revision } = input;
  const payload = { inputMode, answers, strokes, channels:input.channels, sizes:input.sizes, inkSlots:input.inkSlots };
  if (!validDraft(payload, attempt.itemIds, course) || !Number.isSafeInteger(revision) || revision < 0) {
    fail('invalid_draft', '请只保存本次答卷的作答内容。');
  }
  const json = JSON.stringify(payload);
  if (new TextEncoder().encode(json).length > 1_400_000) fail('draft_too_large', '笔迹过多，尚未同步，请减少笔迹后保存。', 413);
  const table = course === 'weekly' ? 'art_weekly_exams' :
    course === '100d-review' ? 'art_100d_review_attempts' : 'art_quiz_attempts';
  const condition = course === 'weekly' ? "exam_id=? AND status='active'" : "attempt_id=? AND state='active'";
  const savedAt = new Date().toISOString();
  const guard = draftGuard(course, studentId, attempt.attemptId, revision);
  const result = await db.prepare(`INSERT INTO art_quiz_drafts(student_id,course,attempt_id,revision,saved_at,draft_json)
    SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM ${table} WHERE student_id=? AND ${condition} AND result_json IS NULL)
    ${guard.sql}
    ON CONFLICT(student_id,course,attempt_id) DO UPDATE SET
      revision=excluded.revision,saved_at=excluded.saved_at,draft_json=excluded.draft_json`)
    .bind(studentId, course, attempt.attemptId, revision + 1, savedAt, json, studentId, attempt.attemptId, ...guard.params).run();
  if (!result.meta?.changes) staleDraft();
  return { revision: revision + 1, savedAt };
}

export async function submissionDigest(input) {
  const sorted = data => Object.entries(data ?? {}).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const payload = [sorted(input.answers), sorted(input.handwritingImages)];
  if (Array.isArray(input.gaveUpIds) && input.gaveUpIds.length) {
    payload.push([...new Set(input.gaveUpIds)].sort());
  }
  const json = JSON.stringify(payload);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

export function checkReplay(result, digest) {
  if (result?.answerDigest && result.answerDigest !== digest) {
    fail('submission_conflict', '另一份作答已经提交，本次改动未计入成绩。请重新打开已交答卷查看。', 409);
  }
  return result;
}

// Main D1 writes the cleanup work and the minimal receipt in its guarded deletion
// transaction. Only committed work can reach the independent D1 database or R2.
const queue = 'student_cleanup_jobs';
const handoutTables = [
  'senior_math_handout_student_practice',
  'senior_math_handout_student_attempts',
  'senior_math_handout_student_progress'
];

export function cleanupReady(env) {
  return Boolean(env?.SENIOR_MATH_HANDOUT_DB?.batch && env.DOWNLOADS_BUCKET?.list && env.DOWNLOADS_BUCKET?.delete);
}

function objectManifest(tables) {
  const references = [];
  if (tables.has('user_download_files')) references.push(
    'SELECT r2_key AS key, user_id=?1 AS owned FROM user_download_files');
  if (tables.has('student_file_archives')) references.push(
    'SELECT r2_key AS key, student_id=?1 AS owned FROM student_file_archives');
  if (tables.has('exam_photo_diagnoses')) references.push(
    'SELECT f.value AS key, d.claimed_user_id IN (?1,?2,?3) AS owned FROM exam_photo_diagnoses d, json_each(d.image_keys_json) f');
  if (!references.length) return "'[]'";
  // Never delete files still referenced by another owner, including unclaimed diagnoses.
  return `(SELECT json_group_array(key) FROM (SELECT key FROM (${references.join(' UNION ALL ')})
    WHERE key<>'' GROUP BY key HAVING MIN(coalesce(owned,0))=1))`;
}

export async function enqueueStudentCleanup(db, statements, tables, guard, bindings, reason) {
  const jobId = crypto.randomUUID();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bindings[0])));
  const target = 'student:' + Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  if (!tables.has(queue)) await db.prepare(`CREATE TABLE IF NOT EXISTS ${queue} (
    job_id TEXT PRIMARY KEY, student_id TEXT NOT NULL UNIQUE, keys_json TEXT NOT NULL,
    cursor TEXT, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`).run();
  statements.push(
    db.prepare(`INSERT INTO ${queue}(job_id,student_id,keys_json)
      SELECT ?6,?1,${objectManifest(tables)} WHERE ${guard}`).bind(...bindings, jobId),
    db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
      SELECT ?6,?5,'student_cleanup_pending',?7,datetime('now') WHERE ${guard}`).bind(...bindings, jobId, target)
  );
  if (reason) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS account_action_reasons(
      audit_id TEXT PRIMARY KEY REFERENCES account_audit_log(id) ON DELETE CASCADE,reason TEXT NOT NULL)`).run();
    statements.push(db.prepare(`INSERT INTO account_action_reasons(audit_id,reason)
      SELECT id,? FROM account_audit_log WHERE id=? AND action='student_cleanup_pending'`).bind(reason,jobId));
  }
  return jobId;
}

// A queued job can outlive the original ownership check. Recheck all live
// indexes just before each R2 delete, including files linked during a retry.
async function removeUnreferencedFiles(db, bucket, keys) {
  if (!keys.length) return;
  const { results: tables } = await db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all();
  const live = new Set(tables.map(row => row.name));
  const queries = [];
  if (live.has('user_download_files')) queries.push('SELECT r2_key FROM user_download_files');
  if (live.has('student_file_archives')) queries.push('SELECT r2_key FROM student_file_archives');
  if (live.has('exam_photo_diagnoses')) queries.push(
    'SELECT f.value FROM exam_photo_diagnoses d, json_each(d.image_keys_json) f');
  if (!queries.length) throw new Error('cleanup_indexes_unavailable');
  const statement = db.prepare(`SELECT value AS key FROM json_each(?)
    EXCEPT SELECT * FROM (${queries.join(' UNION ALL ')})`);
  for (let offset = 0; offset < keys.length; offset += 500) {
    const { results } = await statement.bind(JSON.stringify(keys.slice(offset, offset + 500))).all();
    if (results.length) await bucket.delete(results.map(row => row.key));
  }
}

async function finishJob(db, env, job) {
  // A delayed retry must never remove another generation of the same student ID.
  const { results } = await db.prepare('SELECT 1 FROM student_profiles WHERE student_id=?').bind(job.student_id).all();
  if (results.length) throw new Error('cleanup_id_reused');
  const handouts = env.SENIOR_MATH_HANDOUT_DB;
  const bucket = env.DOWNLOADS_BUCKET;
  // Older deployments can finish queued cleanups before the additive migration.
  const hasSync = (await handouts.prepare(
    "SELECT name FROM sqlite_schema WHERE type='table' AND name='senior_math_handout_student_sync'").all()).results.length;
  const targets = hasSync ? ['senior_math_handout_student_sync', ...handoutTables] : handoutTables;
  const writes = await handouts.batch(targets.map(table =>
    handouts.prepare(`DELETE FROM ${table} WHERE student_id=?`).bind(job.student_id)));
  if (writes.length !== targets.length || writes.some(row => row.success === false)) throw new Error('cleanup_handouts');
  const keys = JSON.parse(job.keys_json);
  // The bucket also serves public course assets. Never accept arbitrary object paths.
  const prefixes = [`downloads/${job.student_id}/`, `downloads/${encodeURIComponent(job.student_id)}/`,
    'student-file-archives/v1/', 'vision/exam/v1/'];
  if (!keys.every(key => prefixes.some(prefix => key.startsWith(prefix)))) throw new Error('cleanup_key_scope');
  await removeUnreferencedFiles(db, bucket, keys);
  // Legacy handwritten work has no D1 object index. Its R2 custom metadata is the ownership record.
  let cursor = job.cursor || undefined;
  for (let page = 0; page < 20; page++) {
    const listing = await bucket.list({ prefix: 'handwriting/', cursor, include: ['customMetadata'], limit: 1000 });
    const owned = listing.objects.filter(object => object.key.startsWith('handwriting/') &&
      object.customMetadata?.studentId === job.student_id).map(object => object.key);
    if (owned.length) await bucket.delete(owned);
    if (!listing.truncated) {
      await db.batch([
        db.prepare("UPDATE account_audit_log SET action='student_deleted' WHERE id=? AND action='student_cleanup_pending'").bind(job.job_id),
        db.prepare(`DELETE FROM ${queue} WHERE job_id=?`).bind(job.job_id)
      ]);
      return true;
    }
    if (!listing.cursor) throw new Error('cleanup_listing_incomplete');
    cursor = listing.cursor;
  }
  await db.prepare(`UPDATE ${queue} SET cursor=?,updated_at=datetime('now') WHERE job_id=?`).bind(cursor, job.job_id).run();
  return false;
}

export async function resumeStudentCleanups(db, env, jobId) {
  if (!jobId) {
    const found = await db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").bind(queue).all();
    if (!found.results.length) return true;
  }
  const { results } = await (jobId
    ? db.prepare(`SELECT * FROM ${queue} WHERE job_id=?`).bind(jobId)
    : db.prepare(`SELECT * FROM ${queue} ORDER BY updated_at,job_id LIMIT 4`)).all();
  let done = true;
  for (const job of results) {
    try {
      if (!await finishJob(db, env, job)) done = false;
    } catch {
      done = false;
      await db.prepare(`UPDATE ${queue} SET updated_at=datetime('now') WHERE job_id=?`).bind(job.job_id).run();
    }
  }
  return done;
}

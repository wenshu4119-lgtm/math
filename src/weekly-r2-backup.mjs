const PREFIX = 'backups/';
const BACKUP_NAME = /^d1-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z\.json$/;
const CONTENT_TYPE = 'application/json; charset=utf-8';

export const WEEKLY_BACKUP_CRON = '0 19 * * 0';

// Deliberate allowlist. Live sessions, AI logs, and the teaching asset banks stay outside this snapshot.
export const SNAPSHOT_TABLES = Object.freeze([
  'users', 'rbac_accounts', 'rbac_student_links', 'student_registration_credentials',
  'student_profiles', 'parent_student_links', 'teacher_student_assignments',
  'membership_plans', 'activation_codes', 'membership_opening_requests', 'user_subscriptions',
  'member_activation_codes', 'member_activation_scene_presets',
  'student_manual_progress', 'user_qbank_node_progress', 'user_qbank_submissions',
  'user_question_logs', 'user_subject_plans', 'user_daily_tasks', 'user_plan_activity_logs',
  'user_lesson_plans', 'knowledge_card_state', 'art_student_profiles', 'art_node_light_table',
  'student_blind_mastery', 'student_blind_attempts',
  'paper_upload_records', 'exam_photo_diagnoses', 'enrollment_photo_attempts', 'enrollment_quick_assessments',
  'enrollment_funnel_touches', 'enrollment_funnel_registrations', 'enrollment_funnel_guest_leads',
  'school_exam_scores', 'teacher_classroom_assessments', 'teacher_lesson_feedback',
  'planning_reports', 'battle_reports', 'user_download_files', 'student_file_archives'
]);

function customerKey(env) {
  const key = env.R2_BACKUP_SSEC_KEY;
  return typeof key === 'string' && /^[a-f\d]{64}$/i.test(key) ? key : null;
}

export function isR2BackupApiPath(path) {
  return path === '/api/admin/backups' || path.startsWith('/api/admin/backups/');
}

export async function writeWeeklyD1Backup(env, scheduledTime) {
  const bucket = env.DOWNLOADS_BUCKET;
  const ssecKey = customerKey(env);
  if (!env.DB || !bucket || !ssecKey) throw new Error('Backup storage or encryption key is unavailable.');
  const scheduledAt = new Date(scheduledTime).toISOString();
  const fileName = `d1-${scheduledAt.replaceAll(':', '-')}.json`;
  const key = PREFIX + fileName;
  const existing = await bucket.head(key);
  if (existing?.ssecKeyMd5) return { fileName, reused: true };
  if (existing) throw new Error('The snapshot key already exists without customer-key encryption.');

  // D1 batch runs the reads in one transaction. A failed table aborts the entire snapshot.
  const results = await env.DB.batch(SNAPSHOT_TABLES.map(table => env.DB.prepare(`SELECT * FROM ${table}`)));
  if (results.length !== SNAPSHOT_TABLES.length ||
      results.some(result => result.success === false || !Array.isArray(result.results))) {
    throw new Error('D1 returned an incomplete snapshot.');
  }
  const tables = Object.fromEntries(SNAPSHOT_TABLES.map((table, index) => [table, results[index].results]));
  const tableCounts = Object.fromEntries(SNAPSHOT_TABLES.map(table => [table, tables[table].length]));
  const snapshot = JSON.stringify({
    version: 1, database: 'mingshi-planning-db', scheduledAt,
    exportedAt: new Date().toISOString(), tableCounts, tables
  });
  const object = await bucket.put(key, snapshot, {
    ssecKey,
    onlyIf: { etagDoesNotMatch: '*' },
    httpMetadata: { contentType: CONTENT_TYPE, cacheControl: 'private, no-store' }
  });
  if (!object) {
    const concurrent = await bucket.head(key);
    if (concurrent?.ssecKeyMd5) return { fileName, reused: true };
    throw new Error('The protected snapshot could not be confirmed.');
  }
  if (!object.ssecKeyMd5) throw new Error('R2 did not confirm customer-key encryption.');
  return { fileName, tableCounts };
}

export async function handleR2BackupApi(request, env, url, { resolveAccessIdentity, reply }) {
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });

  try {
    const identity = await resolveAccessIdentity(request, env, url);
    if (!identity) return reply({ error: 'login_required' }, 401);
    if (identity.role !== 'admin') return reply({ error: 'role_not_allowed' }, 403);

    const bucket = env.DOWNLOADS_BUCKET;
    const ssecKey = customerKey(env);
    if (!bucket || !ssecKey) return reply({ error: 'backups_unavailable' }, 503);

    if (url.pathname === '/api/admin/backups') {
      const cursor = url.searchParams.get('cursor') || undefined;
      if (cursor?.length > 4096) return reply({ error: 'invalid_cursor' }, 400);
      const page = await bucket.list({ prefix: PREFIX, limit: 1000, cursor });
      const backups = page.objects
        .filter(object => object.ssecKeyMd5 && BACKUP_NAME.test(object.key.slice(PREFIX.length)))
        .map(object => {
          const fileName = object.key.slice(PREFIX.length);
          return { fileName, size: object.size, uploadedAt: object.uploaded.toISOString(),
            downloadUrl: `/api/admin/backups/${encodeURIComponent(fileName)}` };
        }).reverse();
      return reply({ ok: true, backups, nextCursor: page.truncated ? page.cursor : null, cron: WEEKLY_BACKUP_CRON });
    }

    const fileName = url.pathname.slice('/api/admin/backups/'.length);
    if (!BACKUP_NAME.test(fileName)) return reply({ error: 'backup_not_found' }, 404);
    const key = PREFIX + fileName;
    if (!(await bucket.head(key))?.ssecKeyMd5) return reply({ error: 'backup_not_found' }, 404);
    const object = await bucket.get(key, { ssecKey });
    if (!object?.ssecKeyMd5 || !object.body) return reply({ error: 'backup_not_found' }, 404);
    return new Response(object.body, {
      headers: {
        'Content-Type': CONTENT_TYPE,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (error) {
    console.error('D1 backup request failed', error?.name || 'Error');
    return reply({ error: 'backups_unavailable' }, 503);
  }
}

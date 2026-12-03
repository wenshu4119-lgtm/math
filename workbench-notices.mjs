import { loadAdminPlacementQueue } from './admin-workbench.mjs';
import { loadPendingDispatchStudents } from './combat-upgrade-engine.mjs';
import { listRoleStudents } from './rbac-account-store.mjs';
import { SUBJECT_LABELS } from './art-sprint-engine.mjs';
import { listStudentFileArchives } from './src/student-file-archive.mjs';
import { listUnviewedTeacherLessons } from './teacher-portal.mjs';

const DAY_MS = 86_400_000;
const ARCHIVE_NOTICE_AGE = 30 * DAY_MS;
const ARCHIVE_NOTICE_LIMIT = 12;
const NOTIFIED_ARCHIVE_CATEGORIES = ['lesson_handout', 'practice_paper', 'pitfall_handbook'];
const BAND_LABELS = { senior: '高中', junior: '中考', art: '艺考' };
const ROLES = new Set(['admin', 'student', 'teacher', 'parent']);

function expiryName(grant) {
  if (grant.scopeType !== 'single_subject') return grant.title;
  const subject = SUBJECT_LABELS[grant.subject];
  return subject ? `${BAND_LABELS[grant.band] || ''}${subject}单科爆破` : grant.title;
}

async function expiringMemberships(db, now, accountIds) {
  if (accountIds?.length === 0) return [];
  const lower = new Date(now).toISOString();
  const upper = new Date(now + 7 * DAY_MS).toISOString();
  const scope = accountIds ? 'u.id IN (SELECT value FROM json_each(?3))' : "u.role='student'";
  const { results = [] } = await db.prepare(`
    WITH accounts AS (
      SELECT u.id,u.student_id AS studentId,COALESCE(p.display_alias,u.display_name) AS studentAlias,
        u.membership_status,u.membership_expires_at
      FROM users u LEFT JOIN student_profiles p ON p.student_id=u.student_id
      WHERE u.status='active' AND ${scope}
    ), grants AS (
      SELECT a.studentId,a.studentAlias,s.subscription_id AS grantId,p.title,s.expires_at AS expiresAt,
        COALESCE(s.scope_type,p.scope_type,'all_subjects') AS scopeType,
        COALESCE(s.allowed_band,p.track_band,'all') AS band,s.allowed_subject AS subject,
        ROW_NUMBER() OVER (
          PARTITION BY s.account_id,COALESCE(s.plan_code,p.plan_code,p.plan_id),
            COALESCE(s.allowed_band,p.track_band,'all'),s.allowed_subject
          ORDER BY s.expires_at DESC,s.subscription_id
        ) AS priority
      FROM user_subscriptions s JOIN membership_plans p ON p.plan_id=s.plan_id
      JOIN accounts a ON a.id=s.account_id
      WHERE s.revoked_at IS NULL AND s.expires_at>?1
        AND COALESCE(s.scope_type,p.scope_type,'all_subjects')<>'free'
    )
    SELECT studentId,studentAlias,grantId,title,expiresAt,scopeType,band,subject
    FROM grants WHERE priority=1 AND expiresAt<=?2
    UNION ALL
    SELECT studentId,studentAlias,'legacy:'||id,'学习套餐',membership_expires_at,'legacy',NULL,NULL
    FROM accounts WHERE membership_status='active' AND membership_expires_at>?1 AND membership_expires_at<=?2
    ORDER BY expiresAt,grantId
  `).bind(lower, upper, ...(accountIds ? [JSON.stringify(accountIds)] : [])).all();
  return results.map(row => ({ ...row, name: expiryName(row),
    days: Math.ceil((Date.parse(row.expiresAt) - now) / DAY_MS) }));
}

async function queueNotice(panel, message, versions, extra = {}) {
  const encoded = new TextEncoder().encode(JSON.stringify(versions.sort()));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoded));
  const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  return { id: `admin:${panel}:${hash}`, message, target: { kind: 'admin', panel, ...extra } };
}

async function adminNotices(db, now) {
  const [placement, dispatch, expiring] = await Promise.all([
    loadAdminPlacementQueue(db), loadPendingDispatchStudents(db), expiringMemberships(db, now)
  ]);
  const notices = [];
  if (placement.length) notices.push(await queueNotice('placement',
    `${placement.length} 名学员待建档，点击办理`, placement.map(row => row.studentId)));
  if (dispatch.length) notices.push(await queueNotice('dispatch',
    `${dispatch.length} 名学员待派单，点击处理`, dispatch.map(row => [row.studentId, row.latest])));
  if (expiring.length) {
    const students = [...new Map(expiring.filter(row => row.studentId).map(row => [row.studentId, row])).values()]
      .map(({ studentId, studentAlias, name, days, expiresAt }) => ({ studentId, studentAlias, name, days, expiresAt }));
    if (students.length) notices.push(await queueNotice('expiry',
      `${students.length} 名学员的权益将在 7 天内到期，点击查看`,
      expiring.map(row => [row.grantId, row.expiresAt]), { students }));
  }
  return notices;
}

async function teacherNotices(db, actor) {
  const lessons = await listUnviewedTeacherLessons(db, actor);
  return lessons.map((lesson, index) => ({
    id: `lesson:${lesson.lessonId}:${lesson.version}`,
    message: index === 0 ? `您有 ${lesson.total} 条新教学派单待查看`
      : `${lesson.studentAlias || '学员'}的第 ${lesson.lessonNumber} 课待备课`,
    target: { kind: 'lesson', studentId: lesson.studentId, lessonId: lesson.lessonId }
  }));
}

async function learnerNotices(db, actor, now) {
  const parent = actor.role === 'parent';
  const students = parent ? await listRoleStudents(db, actor, 'parent')
    : actor.studentId ? [actor] : [];
  const accountIds = [...new Set([actor.accountId, ...students.map(student => student.accountId)].filter(Boolean))];
  const [grants, ...lists] = await Promise.all([
    expiringMemberships(db, now, accountIds),
    ...students.map(student => listStudentFileArchives(db, actor, student.studentId, {
      categories: NOTIFIED_ARCHIVE_CATEGORIES, limit: ARCHIVE_NOTICE_LIMIT
    }))
  ]);
  const names = new Map(students.map(student => [student.studentId, student.displayAlias || student.studentAlias || '学员']));
  const archives = lists.flatMap(result => result.files)
    .filter(file => Date.parse(file.createdAt) >= now - ARCHIVE_NOTICE_AGE)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id))
    .slice(0, ARCHIVE_NOTICE_LIMIT);
  return [
    ...archives.map(file => ({
      id: `archive:${file.id}`,
      message: `${parent ? (names.get(file.studentId) || '学员') + '的' : ''}新讲义已归档：《${file.title}》，点击前往下载`,
      target: { kind: 'archive', studentId: file.studentId, fileId: file.id }
    })),
    ...grants.map(grant => ({
      id: `membership:${grant.grantId}:${grant.expiresAt}`,
      message: `${parent && grant.studentId ? (names.get(grant.studentId) || '学员') + '的' : '您的'}【${grant.name}】权益将在 ${grant.days} 天后到期，如需续期请联系老师`,
      target: { kind: 'membership', studentId: grant.studentId || '' }
    }))
  ];
}

export async function loadWorkbenchNotices(db, actor, now = Date.now()) {
  if (!actor || actor.shared || !ROLES.has(actor.role)) return null;
  const accountId = actor.accountId || (actor.role === 'admin' ? actor.studentId : '');
  if (!accountId) return null;
  const notices = actor.role === 'admin' ? await adminNotices(db, now)
    : actor.role === 'teacher' ? await teacherNotices(db, actor)
    : await learnerNotices(db, actor, now);
  return { ok: true, scope: `${actor.role}:${accountId}`, notices };
}

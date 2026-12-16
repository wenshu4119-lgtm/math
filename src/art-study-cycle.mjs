import { trialFor } from './trial-ownership.mjs';
import { addDaysIso, defaultTodayShanghaiIso, diffDaysIso, getIsoWeekday } from '../art-sprint-engine.mjs';

export const ART_STUDY_CYCLE_API = '/api/v1/art-study-cycle/status';
export const ART_LEARNING_DAYS = 6;
export const ART_ROUND_ONE_DAYS = 120;
export const ART_CYCLE_DAYS = 180;
const CALENDAR_WEEK = 7;
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const ENROLLMENTS = { '100d': 'art_100d_enrollments', '120d': 'art_120d_enrollments' };
const VALID_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function artTaskLights(assigned, progress) {
  const lights = { green: 0, yellow: 0, red: 0, gray: assigned };
  for (const row of progress) {
    if (row.light === 'green' || row.light === 'yellow' || row.light === 'red') {
      lights[row.light]++;
      lights.gray--;
    }
  }
  return lights;
}

export function artStudyAnchorDate(profileStart, fallback = null) {
  if (typeof profileStart !== 'string' || !VALID_DATE.test(profileStart) || !Number.isFinite(Date.parse(profileStart)) ||
    new Date(profileStart).toISOString().slice(0, 10) !== profileStart) return fallback;
  return addDaysIso(profileStart, 2 - getIsoWeekday(profileStart));
}

const profileAnchor = `date(p.start_date, printf('%+d days', 2 -
  CASE strftime('%w',p.start_date) WHEN '0' THEN 7 ELSE CAST(strftime('%w',p.start_date) AS INTEGER) END))`;

export const ART_PROFILE_ENROLLMENT_SQL = ['120d', '100d'].map(course => {
  const own = ENROLLMENTS[course];
  const other = ENROLLMENTS[course === '120d' ? '100d' : '120d'];
  return `WITH ranked AS (
    SELECT p.student_id,p.start_date,ROW_NUMBER() OVER(PARTITION BY p.student_id ORDER BY p.updated_at DESC,p.profile_id DESC) rank
    FROM art_student_profiles p JOIN student_profiles s USING(student_id)
    WHERE p.is_demo=0 AND p.study_mode='full_time'
  ) INSERT INTO ${own}(student_id,start_date)
  SELECT p.student_id,COALESCE(e.start_date,${profileAnchor}) FROM ranked p
  LEFT JOIN users u USING(student_id) LEFT JOIN ${other} e USING(student_id)
  WHERE p.rank=1 AND (u.student_id IS NULL OR (u.status='active' AND (u.id IS NULL OR u.role='student')))
    AND NOT EXISTS(SELECT 1 FROM rbac_accounts a WHERE a.student_id=p.student_id AND a.role='student' AND a.active=0)
    AND (e.start_date IS NOT NULL OR (date(p.start_date,'+0 days')=p.start_date AND p.start_date GLOB '????-??-??'))
  ON CONFLICT(student_id) DO NOTHING`;
});

export async function enrollArtProfileCohorts(db) {
  await db.batch(ART_PROFILE_ENROLLMENT_SQL.map(sql => db.prepare(sql)));
}

export function artStudyDate(startDate, dayIndex) {
  return addDaysIso(startDate, dayIndex - 1 + Math.floor((dayIndex - 1) / ART_LEARNING_DAYS));
}

export function artStudyDayAt(startDate, date) {
  const offset = diffDaysIso(startDate, date);
  if (offset < 0 || offset % CALENDAR_WEEK === ART_LEARNING_DAYS) return null;
  return Math.floor(offset / CALENDAR_WEEK) * ART_LEARNING_DAYS + offset % CALENDAR_WEEK + 1;
}

export function artStudyWeek(startDate, week) {
  const date = addDaysIso(startDate, (week - 1) * CALENDAR_WEEK);
  const firstDay = (week - 1) * ART_LEARNING_DAYS + 1;
  return { week, startDate: date, weeklyDate: addDaysIso(date, 5), reviewDate: addDaysIso(date, 6),
    firstDay, lastSourceDay: firstDay + 4, lastDay: firstDay + 5 };
}

export function artCycleAt(startDate, today) {
  const offset = diffDaysIso(startDate, today);
  const complete = offset >= ART_CYCLE_DAYS / ART_LEARNING_DAYS * CALENDAR_WEEK;
  const phase = offset < 0 ? 'upcoming' : complete ? 'complete' :
    offset >= ART_ROUND_ONE_DAYS / ART_LEARNING_DAYS * CALENDAR_WEEK ? 'round2' : 'round1';
  const week = Math.max(1, Math.min(30, Math.floor(offset / CALENDAR_WEEK) + 1));
  const rest = getIsoWeekday(today) === 1;
  const dayIndex = offset < 0 || complete ? null : artStudyDayAt(startDate, today);
  return { startDate, today, phase, dayIndex, week, weekDay: dayIndex === null ? null : offset % CALENDAR_WEEK + 1,
    currentLearningDay: phase === 'upcoming' ? 0 : dayIndex ?? week * ART_LEARNING_DAYS,
    rest, unlocksOn: artStudyDate(startDate, ART_ROUND_ONE_DAYS + 1) };
}

async function readEnrollment(db, table, studentId) {
  try {
    const row = await db.prepare(`SELECT start_date FROM ${table} WHERE student_id=?`).bind(studentId).first();
    return row?.start_date ?? null;
  } catch (error) {
    if (String(error.message).includes('no such table')) return null;
    throw error;
  }
}

async function enrollCourse(db, studentId, course, proposedStart) {
  const table = ENROLLMENTS[course];
  await db.prepare(`INSERT INTO ${table}(student_id,start_date) VALUES(?,?) ON CONFLICT(student_id) DO NOTHING`)
    .bind(studentId, proposedStart).run();
  return readEnrollment(db, table, studentId);
}

async function profileStart(db, studentId) {
  try {
    return (await db.prepare(`SELECT start_date FROM art_student_profiles WHERE student_id=? AND is_demo=0
      AND study_mode='full_time' ORDER BY updated_at DESC,profile_id DESC LIMIT 1`).bind(studentId).first())?.start_date;
  } catch (error) {
    if (String(error.message).includes('no such table')) return null;
    throw error;
  }
}

export async function ensureArtEnrollment(db, studentId, today, course) {
  const existing = await readEnrollment(db, ENROLLMENTS[course], studentId);
  if (existing) return existing;
  const cycle = await getArtCycle(db, studentId, today);
  return enrollCourse(db, studentId, course, cycle.startDate);
}

export async function getArtCycle(db, studentId, today, { enroll = false } = {}) {
  let [start100d, start120d] = await Promise.all(Object.values(ENROLLMENTS).map(table => readEnrollment(db, table, studentId)));
  const proposed = start120d ?? start100d ?? artStudyAnchorDate(await profileStart(db, studentId), artStudyAnchorDate(today));
  if (enroll) {
    start120d ??= await enrollCourse(db, studentId, '120d', proposed);
    start100d ??= await enrollCourse(db, studentId, '100d', start120d);
  }
  const startDate = start120d ?? start100d ?? proposed;
  return { ...artCycleAt(startDate, today), start100d: start100d ?? startDate, start120d: start120d ?? startDate };
}

async function hasConvertedTrial(db, accountId) {
  if (!accountId) return false;
  try {
    return Boolean(await trialFor(db,'account_id',accountId));
  } catch (error) {
    if (/no such table: guest_trial_sessions/u.test(String(error.message))) return false;
    throw error;
  }
}

export async function handleArtStudyCycle(request, env, url, { resolveAccessIdentity, loadSceneAccount, reply },
  today = defaultTodayShanghaiIso()) {
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { ...PRIVATE, Allow: 'GET' });
  const actor = await resolveAccessIdentity(request, env, url);
  if (!actor) return reply({ error: 'login_required' }, 401, PRIVATE);
  if (actor.role !== 'student' || !actor.studentId || actor.shared || actor.trial || actor.studentId === 'stu_v2_local') {
    return reply({ error: 'student_account_required' }, 403, PRIVATE);
  }
  const hasArtAccess = ['art', 'art_culture'].includes(actor.gradeBand) ||
    actor.membershipAccess?.subscriptions?.some(grant => grant.allowedBand === 'art');
  const account = hasArtAccess ? null : await loadSceneAccount(env.DB, actor.studentId);
  if (!hasArtAccess && account?.learnerCategory !== 'art_full' && account?.stage !== 'art_culture') {
    return reply({ error: 'art_scene_required' }, 403, PRIVATE);
  }
  const [cycle, hasTrialProgress] = await Promise.all([
    getArtCycle(env.DB, actor.studentId, today, { enroll: true }),
    hasConvertedTrial(env.DB, actor.accountId)
  ]);
  return reply({ ok: true, cycle, hasTrialProgress, ...(env.ART_COORDINATION==='1' && !actor.courseSandbox ? {artCoordination:true} : {}) }, 200, PRIVATE);
}

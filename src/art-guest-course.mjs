import { addDaysIso } from '../art-sprint-engine.mjs';
import { ART_100D_API_PREFIX, handleArt100d } from './art-100d.mjs';
import { ART_120D_API_PREFIX, handleArt120d } from './art-120d.mjs';
import { ART_STUDY_CYCLE_API, artStudyAnchorDate, artStudyDate, handleArtStudyCycle } from './art-study-cycle.mjs';
import { ART_WEEKLY_API_PREFIX, handleArtWeekly } from './art-weekly-exams.mjs';
import { GAOKAO_WEEKLY_API_PREFIX, handleArtGaokaoWeekly } from './art-gaokao-weekly.mjs';
import { ART_MOCK_API_PREFIX, handleArtMock } from './art-mock.mjs';
import { readArtGuestCourseSession } from './art-guest-trial.mjs';
import { guestCourseDatabase } from './art-guest-course-db.mjs';

export const ART_GUEST_COURSE_PREFIX = '/api/art/guest-trial/course';
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const DAY = 86_400_000;
const SHANGHAI_OFFSET = 8 * 3_600_000;
const shanghaiDate = time => new Date(time + SHANGHAI_OFFSET).toISOString().slice(0, 10);
const routes = new Map([
  [ART_100D_API_PREFIX, handleArt100d],
  [ART_120D_API_PREFIX, handleArt120d],
  [ART_STUDY_CYCLE_API, handleArtStudyCycle],
  [ART_WEEKLY_API_PREFIX, handleArtWeekly],
  [GAOKAO_WEEKLY_API_PREFIX, handleArtGaokaoWeekly],
  [ART_MOCK_API_PREFIX, handleArtMock]
]);

function guestPath(value) {
  if (typeof value !== 'string') return value;
  for (const prefix of routes.keys()) {
    if (value.startsWith(prefix)) return ART_GUEST_COURSE_PREFIX + value.slice(4);
  }
  return value;
}

function courseReply(data, status, headers) {
  return new Response(JSON.stringify(data, (_key, value) => guestPath(value)), {
    status,
    headers: { ...headers, ...PRIVATE, 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }
  });
}

async function ensureStudent(db, row, studentId, subjects) {
  const selected = JSON.stringify(subjects);
  const student = await db.prepare('SELECT subject_keys_json FROM users WHERE student_id=?').bind(studentId).first();
  if (student?.subject_keys_json === selected) return;
  const firstDate = shanghaiDate(row.started_at);
  const anchor = artStudyAnchorDate(firstDate);
  const startDate = anchor > firstDate ? addDaysIso(anchor, -7) : anchor;
  await db.batch([
    db.prepare(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,sprint_sub_type,
      province,study_rhythm,service_mode,course_enabled) VALUES (?,'体验学员','senior','高三','graduation_sprint',
      'gaokao_art','全国通用','full_time','enrolled_course',1) ON CONFLICT(student_id) DO NOTHING`).bind(studentId),
    db.prepare(`INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,selected_subjects_json)
      SELECT ?,?,'体验学员',?,?,? WHERE EXISTS
        (SELECT 1 FROM guest_trial_sessions WHERE trial_id=? AND selected_subjects=?)
      ON CONFLICT(profile_id) DO UPDATE SET selected_subjects_json=excluded.selected_subjects_json`)
      .bind(studentId, studentId, startDate, artStudyDate(startDate, 180), selected, row.trial_id, row.selected_subjects),
    db.prepare('INSERT INTO art_100d_enrollments(student_id,start_date) VALUES(?,?) ON CONFLICT(student_id) DO NOTHING')
      .bind(studentId, startDate),
    db.prepare('INSERT INTO art_120d_enrollments(student_id,start_date) VALUES(?,?) ON CONFLICT(student_id) DO NOTHING')
      .bind(studentId, startDate),
    db.prepare(`INSERT INTO users(student_id,user_scene,subject_keys_json,id,role,grade_band,status)
      SELECT ?,'art_full',?,?,'student','art','active' WHERE EXISTS
        (SELECT 1 FROM guest_trial_sessions WHERE trial_id=? AND selected_subjects=?)
      ON CONFLICT(student_id) DO UPDATE SET subject_keys_json=excluded.subject_keys_json`)
      .bind(studentId, selected, studentId, row.trial_id, row.selected_subjects)
  ]);
}

export async function handleArtGuestCourse(request, env, url, services) {
  const courseUrl = new URL(url);
  courseUrl.pathname = '/api' + url.pathname.slice(ART_GUEST_COURSE_PREFIX.length);
  const route = [...routes].find(([prefix]) => prefix.endsWith('/') ?
    courseUrl.pathname.startsWith(prefix) : courseUrl.pathname === prefix);
  if (!route || /^\/api\/v1\/art-(?:100d\/trial|120d\/trial-guide)(?:\/|$)/.test(courseUrl.pathname)) {
    return courseReply({ error: 'route_not_found' }, 404);
  }
  if (!services.sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return courseReply({ error: 'origin_not_allowed' }, 403);
  }
  if (!env.DB) return courseReply({ error: 'TRIAL_UNAVAILABLE', message: '体验课程暂不可用。' }, 503);
  try {
    const primary = env.DB.withSession?.('first-primary') ?? env.DB;
    const row = await readArtGuestCourseSession(request, env, url, primary);
    const now = services.now?.() ?? Date.now();
    if (!row.account_id && now > row.expires_at) {
      return courseReply({ error: 'TRIAL_3D_EXPIRED', code: 'TRIAL_3D_EXPIRED', message: '3 天免登录体验已结束，请用手机号注册继续使用。' }, 403);
    }
    if (JSON.parse(row.progress_json).active && !/\/(?:calendar|status)$/.test(courseUrl.pathname)) {
      return courseReply({ error: 'quiz_in_progress', message: '请先在 3 天体验记录中交卷或退出正在进行的闭卷检测。' }, 409);
    }
    if (request.method === 'POST' && env.ENROLLMENT_RATE_LIMITER && request.headers.get('CF-Connecting-IP') &&
        /\/(?:submit|self-score)$/.test(courseUrl.pathname)) {
      const { success } = await env.ENROLLMENT_RATE_LIMITER.limit({
        key: 'art-guest-course-grade:' + request.headers.get('CF-Connecting-IP')
      });
      if (!success) return courseReply({ error: 'rate_limited', message: '操作过于频繁，请稍后重试。' }, 429);
    }

    const db = guestCourseDatabase(primary);
    const subjects = ['cn', 'math', 'en', ...JSON.parse(row.selected_subjects)];
    const studentId = 'guest_course_' + row.trial_id;
    await ensureStudent(db, row, studentId, subjects);
    const actor = {
      role: 'student', studentId, gradeBand: 'art', courseSandbox: true,
      membershipAccess: {
        unrestricted: false, premium: true,
        subscriptions: subjects.map(allowedSubject => ({ allowedBand: 'art', allowedSubject, scopeType: 'single_subject' }))
      }
    };
    const sandbox = { ...env, DB: db, AI_BUDGET_DB: guestCourseDatabase(primary, { providerBudget: true }) };
    const courseServices = {
      ...services, resolveAccessIdentity: async () => actor, reply: courseReply
    };
    return await route[1](request, sandbox, courseUrl, courseServices, shanghaiDate(Math.min(now,row.expires_at)));
  } catch (error) {
    if (error.status) return courseReply({ error: error.code, message: error.message }, error.status);
    console.error('Guest art course unavailable', { course: route[0], error: error.message });
    return courseReply({ error: 'TRIAL_UNAVAILABLE', message: '体验课程暂不可用，请稍后重试。' }, 503);
  }
}

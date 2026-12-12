import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { getActiveQuiz, publicQuiz } from './art-quiz-session.mjs';

function compatible(query) {
  return query.catch(error => {
    if (String(error.message).includes('no such table')) return null;
    throw error;
  });
}

export async function getActiveRecitationQuiz(db, studentId) {
  const attempts = await Promise.all(['100d', '100d-review'].map(course => compatible(getActiveQuiz(db, course, studentId))));
  return attempts.find(Boolean) ?? null;
}

export async function rejectOtherArtQuiz(db, studentId, course = '', today = defaultTodayShanghaiIso()) {
  const daily = ['100d', '100d-review', '120d'].filter(item => item !== course);
  const guest = course === 'guest' ? null : compatible(db.prepare(`SELECT 1 FROM users u
    JOIN guest_trial_sessions s ON s.account_id=u.id
    JOIN guest_trial_attempts a ON a.trial_id=s.trial_id AND a.status='open'
    WHERE u.student_id=? LIMIT 1`).bind(studentId).first());
  if (course!=='guest' && !String(studentId).startsWith('guest_course_') && await compatible(db.prepare(`SELECT 1
    FROM guest_trial_claims c JOIN users u ON u.id=c.account_id JOIN guest_trial_attempts a ON a.trial_id=c.trial_id
    WHERE u.student_id=? AND a.status='open' LIMIT 1`).bind(studentId).first())) {
    throw Object.assign(new Error('请先返回体验页完成已开始的闭卷。'),{status:409,code:'quiz_in_progress'});
  }
  const [guestQuiz, weekly, gaokao, mock, ...attempts] = await Promise.all([
    guest,
    course === 'weekly' ? null : compatible(db.prepare("SELECT 1 FROM art_weekly_exams WHERE student_id=? AND status='active' LIMIT 1").bind(studentId).first()),
    compatible(db.prepare(`SELECT week_index,subject_key FROM art_gaokao_weekly_attempts
      WHERE student_id=? AND status='active' AND closes_on>=? LIMIT 1`).bind(studentId, today).first()),
    compatible(db.prepare(`SELECT 1 FROM art_mock_attempts
      WHERE student_id=? AND status='in_progress' AND datetime(deadline_at)>datetime('now') LIMIT 1`).bind(studentId).first()),
    ...daily.map(item => compatible(getActiveQuiz(db, item, studentId)))
  ]);
  if (guestQuiz) throw Object.assign(new Error('体验页还有一份闭卷，请返回艺考体验页交卷或退出。'), {
    code: 'quiz_in_progress', status: 409
  });
  if (gaokao || mock) throw Object.assign(new Error(gaokao
    ? `第 ${gaokao.week_index} 周全科周考仍在作答，请从「周考」继续并交卷后再学习。`
    : '模考仍在作答，请回到模考继续并交卷。'), { code: 'quiz_in_progress', status: 409 });
  const activeQuiz = attempts.find(Boolean);
  if (weekly || activeQuiz) throw Object.assign(new Error('当前正在闭卷，请先提交或退出本次答卷。'), {
    code: 'quiz_in_progress', status: 409, ...(activeQuiz ? { activeQuiz: publicQuiz(activeQuiz) } : {})
  });
}

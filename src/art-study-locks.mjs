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

export async function rejectOtherArtQuiz(db, studentId, course = '') {
  const daily = ['100d', '100d-review', '120d'].filter(item => item !== course);
  const guest = course === 'guest' ? null : compatible(db.prepare(`SELECT 1 FROM users u
    JOIN guest_trial_sessions s ON s.account_id=u.id
    JOIN guest_trial_attempts a ON a.trial_id=s.trial_id AND a.status='open'
    WHERE u.student_id=? LIMIT 1`).bind(studentId).first());
  const [guestQuiz, weekly, ...attempts] = await Promise.all([
    guest,
    compatible(db.prepare("SELECT 1 FROM art_weekly_exams WHERE student_id=? AND status='active' LIMIT 1").bind(studentId).first()),
    ...daily.map(item => compatible(getActiveQuiz(db, item, studentId)))
  ]);
  if (guestQuiz) throw Object.assign(new Error('体验页还有一份闭卷，请返回艺考体验页交卷或退出。'), {
    code: 'quiz_in_progress', status: 409
  });
  const activeQuiz = attempts.find(Boolean);
  if (weekly || activeQuiz) throw Object.assign(new Error('当前正在闭卷，请先提交或退出本次答卷。'), {
    code: 'quiz_in_progress', status: 409, ...(activeQuiz ? { activeQuiz: publicQuiz(activeQuiz) } : {})
  });
}

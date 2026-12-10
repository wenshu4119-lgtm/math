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
  const [weekly, ...attempts] = await Promise.all([
    compatible(db.prepare("SELECT 1 FROM art_weekly_exams WHERE student_id=? AND status='active' LIMIT 1").bind(studentId).first()),
    ...daily.map(item => compatible(getActiveQuiz(db, item, studentId)))
  ]);
  const activeQuiz = attempts.find(Boolean);
  if (weekly || activeQuiz) throw Object.assign(new Error('当前正在闭卷，请先提交或退出本次答卷。'), {
    code: 'quiz_in_progress', status: 409, ...(activeQuiz ? { activeQuiz: publicQuiz(activeQuiz) } : {})
  });
}

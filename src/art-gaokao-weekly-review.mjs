const STUDENT_IMAGE_API = '/api/v1/art-gaokao-weekly/images';
const STAFF_IMAGE_API = '/api/v1/admin/art-gaokao-weekly/images';

export function gaokaoWeeklyImageUrls(row, question, { staff = false, solution = false } = {}) {
  const refs = solution ? question.solutionImages : question.images;
  const path = staff ? STAFF_IMAGE_API : STUDENT_IMAGE_API;
  return (refs || []).map((_, index) => path + '?' + new URLSearchParams({
    attemptId: row.attempt_id, questionId: question.id, index: String(index),
    role: solution ? 'solution' : 'question', ...(staff ? { studentId: row.student_id } : {})
  }));
}

export function gaokaoWeeklyWrongQuestion(row, { staff = false } = {}) {
  const question = JSON.parse(row.question_json);
  return {
    ...question, qId: row.wrong_key, attemptId: row.attempt_id, subject: row.subject_key,
    score: row.score, gradedAt: row.graded_at, images: gaokaoWeeklyImageUrls(row, question, { staff }),
    solutionImages: gaokaoWeeklyImageUrls(row, question, { staff, solution: true })
  };
}

export async function getGaokaoWeeklyLights(db, studentId) {
  try {
    const { results } = await db.prepare(`WITH ranked AS (
      SELECT a.subject_key,a.submitted_at AS recorded_at,j.value AS result,
        ROW_NUMBER() OVER(PARTITION BY m.node_id ORDER BY a.submitted_at DESC,a.graded_at DESC,a.attempt_id DESC) AS rank
      FROM art_gaokao_weekly_attempts a JOIN json_each(a.nodes_json) j
      JOIN manual_nodes m ON m.node_id=j.value->>'$.nodeId' AND m.stage='senior' AND m.subject_key=a.subject_key
      WHERE a.student_id=? AND a.status='graded'
    ) SELECT subject_key,recorded_at,result,'senior' AS stage FROM ranked WHERE rank=1`).bind(studentId).all();
    return results || [];
  } catch (error) {
    if (String(error.message).includes('no such table: art_gaokao_weekly_attempts')) return [];
    throw error;
  }
}

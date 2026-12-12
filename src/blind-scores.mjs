import { accuracyLight } from './accuracy-light.mjs';

// Legacy state='yellow' means "challenge open", not a measured correct rate.
// During a retry the last graded attempt remains valid until another score supersedes it.
export function blindScore(row) {
  const total = Number(row.total);
  const correct = Number(row.correct_count);
  if (!row.submitted_at || !total) return null;
  return { nodeId: row.node_id, stage: row.stage, subjectKey: row.subject_key,
    light: accuracyLight(correct, total), correct, total, updatedAt: row.submitted_at,
    stable:!!row.passed_at && total>=2, passedAt: row.passed_at || '' };
}

export async function gradedBlindScores(db, studentId) {
  try {
    const { results } = await db.prepare(`SELECT b.node_id,b.stage,b.subject_key,
        CASE WHEN a.submitted_at=b.authority_updated_at AND b.authority_light='green' THEN a.submitted_at ELSE b.passed_at END AS passed_at,
        a.correct_count,json_array_length(a.question_ids_json) AS total,a.submitted_at
      FROM student_blind_mastery b
      JOIN student_blind_attempts a ON a.student_id=b.student_id AND a.node_id=b.node_id
        AND (a.challenge_id=b.challenge_id OR a.submitted_at=b.authority_updated_at)
      LEFT JOIN student_manual_progress p ON p.student_id=b.student_id AND p.node_id=b.node_id
      WHERE b.student_id=?
        AND COALESCE(p.updated_at,'')=b.authority_updated_at
        AND COALESCE(p.light_status,'')=b.authority_light
      ORDER BY a.submitted_at DESC,a.challenge_id=b.challenge_id DESC`).bind(studentId).all();
    const scores = new Map();
    for (const row of results || []) {
      const score = blindScore(row);
      if (score?.light==='green' && !score.stable) continue;
      if (score && !scores.has(row.node_id)) scores.set(row.node_id, score);
    }
    return [...scores.values()];
  } catch (error) {
    if (/no such table: student_blind_(?:mastery|attempts)/i.test(error.message)) return [];
    throw error;
  }
}

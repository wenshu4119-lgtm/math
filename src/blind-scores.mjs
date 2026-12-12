import {optionalRows} from './variant-store.mjs';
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
    return includeDelayed(db,studentId,scores);
  } catch (error) {
    if (/no such table: student_blind_(?:mastery|attempts)/i.test(error.message)) return includeDelayed(db,studentId,new Map());
    throw error;
  }
}

async function includeDelayed(db,studentId,scores) {
  const rows=await optionalRows(()=>db.prepare(`SELECT e.node_id,e.stage,e.subject_key,e.recorded_at,e.numerator,e.denominator,p.is_passed
    FROM mastery_evidence e JOIN student_manual_progress p ON p.student_id=e.student_id AND p.node_id=e.node_id
    AND p.updated_at=e.recorded_at WHERE e.student_id=? AND e.source_id LIKE 'cycle:%'
    AND e.kind='independent' AND e.denominator>0`).bind(studentId));
  for (const r of rows) {
    const old=scores.get(r.node_id);
    if(old&&old.updatedAt>=r.recorded_at)continue;
    const light=accuracyLight(r.numerator,r.denominator);
    const stable=light==='green'&&r.is_passed===1&&r.denominator>=2;
    if(light==='green'&&!stable)continue;
    scores.set(r.node_id,{nodeId:r.node_id,stage:r.stage,subjectKey:r.subject_key,light,
      correct:r.numerator,total:r.denominator,updatedAt:r.recorded_at,stable,passedAt:stable?r.recorded_at:''});
  }
  return [...scores.values()];
}

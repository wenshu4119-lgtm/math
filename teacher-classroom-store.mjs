import { accuracyLight } from './src/accuracy-light.mjs';
import { getGaokaoWeeklyLights } from './src/art-gaokao-weekly-review.mjs';

function parseResult(value) {
  try { return JSON.parse(value); } catch { return null; }
}

export function classroomLightForRate(accuracy, total = 100) {
  return accuracyLight(accuracy, total);
}

async function optionalRows(db, table, sql, ...args) {
  try {
    const { results } = await db.prepare(sql).bind(...args).all();
    return results || [];
  } catch (error) {
    if (String(error.message).includes('no such table: ' + table)) return [];
    throw error;
  }
}

export async function getArtMockLights(db, studentId) {
  return optionalRows(db, 'art_mock_attempts', `WITH ranked AS (
    SELECT p.subject_key,a.graded_at AS recorded_at,j.value AS result,
      ROW_NUMBER() OVER(PARTITION BY m.node_id ORDER BY a.graded_at DESC,a.attempt_id DESC) AS rank
    FROM art_mock_attempts a JOIN art_mock_papers p ON p.paper_id=a.paper_id JOIN json_each(a.nodes_json) j
    JOIN manual_nodes m ON m.node_id=(j.value->>'$.nodeId') AND m.stage='senior' AND m.subject_key=p.subject_key
    WHERE a.student_id=? AND a.status='graded'
  ) SELECT subject_key,recorded_at,result,'senior' AS stage FROM ranked WHERE rank=1`, studentId);
}

async function classroomRows(db, studentId, lessonId) {
  try {
    const query = `WITH outcomes AS (
      SELECT j.value AS result, a.stage, a.subject_key, a.recorded_at, a.rowid AS seq
      FROM teacher_classroom_assessments a, json_each(a.outcomes_json) j
      WHERE a.student_id=? ${lessonId ? 'AND a.lesson_id=?' : ''}
    ), ranked AS (
      SELECT result,stage,subject_key,recorded_at,
        ROW_NUMBER() OVER(PARTITION BY result->>'$.nodeId' ORDER BY recorded_at DESC,seq DESC) AS rank
      FROM outcomes
    ) SELECT result,stage,subject_key,recorded_at FROM ranked WHERE rank=1`;
    const { results } = await db.prepare(query).bind(studentId, ...(lessonId ? [lessonId] : [])).all();
    return (results || []).flatMap(row => {
      const item = parseResult(row.result);
      // Recompute historical results from retained scores, including half points.
      if (item?.questions?.length === 2 && item.questions.every(q => Number.isFinite(q.score))) {
        const earned = item.questions[0].score + item.questions[1].score;
        item.accuracy = earned / 2;
        item.nextLight = classroomLightForRate(earned, 200);
        item.passed = earned >= 160;
      }
      return item?.nodeId ? [{ ...item, stage: row.stage, subjectKey: row.subject_key, recordedAt: row.recorded_at }] : [];
    });
  } catch (error) {
    if (String(error.message).includes('no such table: teacher_classroom_assessments')) return [];
    throw error;
  }
}

export async function getTeacherClassroomLights(db, studentId) {
  const [graded, closures, mocks, weekly] = await Promise.all([
    classroomRows(db, studentId),
    optionalRows(db, 'teacher_lesson_closures', `SELECT c.stage,c.subject_key,c.recorded_at,j.value AS result
      FROM teacher_lesson_closures c,json_each(c.outcomes_json) j
      WHERE c.student_id=? ORDER BY c.recorded_at DESC,c.rowid DESC`, studentId),
    getArtMockLights(db, studentId),
    getGaokaoWeeklyLights(db, studentId)
  ]);
  const latest = new Map(graded.map(row => [row.nodeId, row]));
  for (const row of [...closures, ...mocks, ...weekly]) {
    const outcome = parseResult(row.result);
    const previous = latest.get(outcome?.nodeId);
    if (outcome?.nodeId && (!previous || row.recorded_at > previous.recordedAt)) {
      latest.set(outcome.nodeId, { ...outcome, stage: row.stage, subjectKey: row.subject_key, recordedAt: row.recorded_at });
    }
  }
  return [...latest.values()].map(({ nodeId, nextLight, accuracy, beforeLight, stage, subjectKey, recordedAt }) =>
    ({ nodeId, nextLight, accuracy, beforeLight, stage, subjectKey, recordedAt }));
}

export async function getTeacherLessonOutcomes(db, studentId, lessonId) {
  const rows = await classroomRows(db, studentId, lessonId);
  return Object.fromEntries(rows.map(row => [row.nodeId, row]));
}

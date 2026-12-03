function parseResult(value) {
  try { return JSON.parse(value); } catch { return null; }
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
      return item?.nodeId ? [{ ...item, stage: row.stage, subjectKey: row.subject_key, recordedAt: row.recorded_at }] : [];
    });
  } catch (error) {
    if (String(error.message).includes('no such table: teacher_classroom_assessments')) return [];
    throw error;
  }
}

export async function getTeacherClassroomLights(db, studentId) {
  const [graded, closures] = await Promise.all([
    classroomRows(db, studentId),
    db.prepare(`SELECT c.stage,c.subject_key,c.recorded_at,j.value AS result
      FROM teacher_lesson_closures c,json_each(c.outcomes_json) j
      WHERE c.student_id=? ORDER BY c.recorded_at DESC,c.rowid DESC`).bind(studentId).all().catch(error => {
      if (String(error.message).includes('no such table: teacher_lesson_closures')) return { results: [] };
      throw error;
    })
  ]);
  const latest = new Map(graded.map(row => [row.nodeId, row]));
  for (const row of closures.results || []) {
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

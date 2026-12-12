import {variantGuard} from './variant-store.mjs';
export async function guardLessonAnswers(db, studentId, ids) {
  if (!studentId || !ids.length) return;
  await variantGuard(db,studentId,ids);
  const blocked = await db.prepare(`SELECT 1 FROM lesson_material_deliveries d
    WHERE d.student_id=? AND (d.release_at IS NULL OR julianday(d.release_at)>julianday('now'))
    AND EXISTS (SELECT 1 FROM json_each(d.question_ids) WHERE value IN (SELECT value FROM json_each(?))) LIMIT 1`)
    .bind(studentId, JSON.stringify(ids)).first().catch(error => {
      if (/no such table: (?:main\.)?lesson_material_deliveries/i.test(error.message)) return null;
      throw error;
    });
  if (blocked) throw Object.assign(new Error('本题用于当堂验收，请等老师开放答案后再核对。'), {status:409, code:'lesson_answers_sealed'});
}

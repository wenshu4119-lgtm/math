// D1 stores import days. Only the assignment changes. Keep the immutable
// source day for reviewed curriculum, and never renumber a recorded quiz.
export const CALENDAR_DAYS = 120;
export const TRAINING_DAYS = CALENDAR_DAYS - Math.floor(CALENDAR_DAYS / 7);
const FROZEN_DAYS = 8; // last issued day at the December 17 cutover
const remaining = TRAINING_DAYS - FROZEN_DAYS;

// Rank lightweight keys only. Joining back by primary key avoids sorting
// image and solution payloads. Gaps in sequence do not affect the split.
function trainingSource(filter) {
  return `(
  SELECT original.*, slots.training_day
  FROM (
    SELECT question_id, CASE WHEN day_index <= ${FROZEN_DAYS} THEN day_index
      WHEN total < ${remaining} AND last_day <= ${TRAINING_DAYS} THEN day_index
      ELSE ${FROZEN_DAYS + 1} + (position - 1) * min(${remaining}, total) / total
    END AS training_day
    FROM (
      SELECT question_id, day_index,
        row_number() OVER (PARTITION BY subject_key, day_index > ${FROZEN_DAYS}
          ORDER BY sequence, question_id) AS position,
        max(day_index) OVER (PARTITION BY subject_key) AS last_day,
        count(*) OVER (PARTITION BY subject_key, day_index > ${FROZEN_DAYS}) AS total
      FROM art_120d_questions ${filter}
    )
  ) slots JOIN art_120d_questions original USING(question_id)
)`;
}
export const TRAINING = trainingSource('');

// Restrict whole partitions only. Ranking an already date-filtered set would
// reassign questions after the 8-day cutover.
const perSubject=trainingSource('WHERE subject_key IN (SELECT value FROM json_each(?1))');
export function weeklyTrainingSQL(days) {
  const frozen=days.every(d=>d<=FROZEN_DAYS);
  return `SELECT question_id,subject_key k,module label FROM ${frozen?'art_120d_questions':perSubject}
    WHERE ${frozen?'subject_key IN (SELECT value FROM json_each(?1)) AND day_index':'training_day'}
      IN (SELECT value FROM json_each(?2)) ORDER BY subject_key,sequence,question_id`;
}

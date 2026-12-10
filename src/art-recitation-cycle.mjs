export const RECITATION_NEW_DAYS = 100;
export const RECITATION_REVIEW_COURSE = '100d-review';

export function isArtRecitationReview(dayIndex) {
  return dayIndex > RECITATION_NEW_DAYS;
}

export function recitationProgressTable(dayIndex) {
  return isArtRecitationReview(dayIndex) ? 'art_100d_review_progress' : 'art_100d_progress';
}

export function recitationSource(dayIndex, studentId) {
  return isArtRecitationReview(dayIndex) ? {
    from: 'art_100d_review_items r JOIN art_100d_items i ON i.item_id=r.item_id',
    where: 'r.day_index=? AND r.student_id=?', params: [dayIndex, studentId], sequence: 'r.sequence'
  } : { from: 'art_100d_items i', where: 'i.day_index=?', params: [dayIndex], sequence: 'i.sequence' };
}

const reviewCandidates = `WITH params AS(SELECT ? student_id,? day_index,? first_day,? last_day),
    wrong_history AS (
      SELECT wrong.value item_id FROM art_100d_progress p,params,json_each(p.wrong_ids) wrong WHERE p.student_id=params.student_id
      UNION ALL SELECT wrong.value FROM art_quiz_attempts a,params,json_each(a.result_json,'$.wrongIds') wrong
        WHERE a.student_id=params.student_id AND a.course='100d' AND a.state='submitted'
      UNION ALL SELECT wrong.value FROM art_100d_review_attempts a,params,json_each(a.result_json,'$.wrongIds') wrong
        WHERE a.student_id=params.student_id AND a.day_index<params.day_index AND a.state='submitted'
    ), prior_errors AS (SELECT item_id,COUNT(*) frequency FROM wrong_history GROUP BY item_id), repeated AS (
      SELECT r.item_id FROM art_100d_review_items r,params WHERE r.student_id=params.student_id
        AND r.day_index BETWEEN params.day_index-2 AND params.day_index-1
    ), priority AS (
      SELECT i.item_id,i.subject_key,i.sequence,
        ROW_NUMBER() OVER(PARTITION BY i.subject_key ORDER BY e.frequency DESC,i.day_index DESC,i.sequence) rank
      FROM prior_errors e JOIN art_100d_items i USING(item_id) WHERE i.item_id NOT IN (SELECT item_id FROM repeated)
    ), pool AS (
      SELECT item_id,subject_key,sequence,0 source_priority,rank mix_order FROM priority WHERE rank<=4
      UNION ALL
      SELECT item_id,subject_key,sequence,1,ROW_NUMBER() OVER(PARTITION BY subject_key,i.day_index ORDER BY sequence)
        FROM art_100d_items i, params WHERE i.day_index BETWEEN first_day AND last_day
    ), ranked AS (
      SELECT item_id,subject_key,sequence,ROW_NUMBER() OVER(PARTITION BY subject_key
        ORDER BY MIN(source_priority),MIN(mix_order),sequence) variant_rank
      FROM pool GROUP BY item_id,subject_key,sequence
    )`;

function reviewParams(studentId, dayIndex) {
  const first = (dayIndex - RECITATION_NEW_DAYS - 1) * 5 + 1;
  return [studentId, dayIndex, first, first + 4];
}

export function artRecitationReviewStatement(db, studentId, dayIndex) {
  return db.prepare(`INSERT INTO art_100d_review_items(student_id,day_index,subject_key,item_id,sequence)
    ${reviewCandidates}
    SELECT params.student_id,params.day_index,ranked.subject_key,ranked.item_id,ranked.variant_rank FROM ranked,params
    WHERE variant_rank<=10 AND NOT EXISTS(SELECT 1 FROM art_100d_review_items r
      WHERE r.student_id=params.student_id AND r.day_index=params.day_index)
    ON CONFLICT DO NOTHING`).bind(...reviewParams(studentId, dayIndex));
}

export function artRecitationReviewTotalsStatement(db, studentId, dayIndex) {
  return db.prepare(`${reviewCandidates}, assignments AS (
      SELECT a.subject_key FROM art_100d_review_items a,params WHERE a.student_id=params.student_id
        AND a.day_index=params.day_index
      UNION ALL SELECT subject_key FROM ranked,params WHERE variant_rank<=10
        AND NOT EXISTS(SELECT 1 FROM art_100d_review_items a WHERE a.student_id=params.student_id AND a.day_index=params.day_index)
    ) SELECT subject_key,COUNT(*) AS total FROM assignments GROUP BY subject_key`)
    .bind(...reviewParams(studentId, dayIndex));
}

export async function ensureArtRecitationReview(db, studentId, dayIndex) {
  if (!isArtRecitationReview(dayIndex)) return;
  const existing = await db.prepare('SELECT 1 FROM art_100d_review_items WHERE student_id=? AND day_index=? LIMIT 1')
    .bind(studentId, dayIndex).first();
  if (!existing) await artRecitationReviewStatement(db, studentId, dayIndex).run();
}

export async function artRecitationAssignments(db, studentId, dayIndex) {
  await ensureArtRecitationReview(db, studentId, dayIndex);
  const source = recitationSource(dayIndex, studentId);
  return (await db.prepare(`SELECT i.*,${source.sequence} AS assigned_sequence FROM ${source.from}
    WHERE ${source.where} ORDER BY i.subject_key,${source.sequence}`).bind(...source.params).all()).results;
}

SELECT f.track, f.stage, f.subject_key, COUNT(*) AS indexed,
  SUM(f.authored) AS authored,
  SUM(CASE WHEN q.q_id IS NULL THEN 1 ELSE 0 END) AS missing_questions
FROM art_foundation_items f
LEFT JOIN question_bank q ON q.q_id = f.q_id AND q.stage = f.stage AND q.subject_key = f.subject_key
  AND COALESCE(q.manual_node_id, '') = f.node_id AND q.review_status IN ('approved', 'verified')
WHERE f.item_id GLOB 'art_foundation_v1_*'
GROUP BY f.track, f.stage, f.subject_key
ORDER BY f.track, f.subject_key;


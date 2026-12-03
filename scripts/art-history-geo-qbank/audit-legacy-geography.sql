-- 只读清洗盘点。保留原题及其历史作答，交付的新题使用独立批次。
WITH legacy AS (
  SELECT q_id, source_file_name, COALESCE(review_status,'unreviewed') AS status,
    trim(COALESCE(stem_text,'')) AS stem,
    trim(COALESCE(answer_text,'')) AS answer,
    trim(COALESCE(analysis_text,'')) AS analysis,
    question_type, options_json, COALESCE(text_hash,'') AS fingerprint, COALESCE(semantic_sig,'') AS signature
  FROM question_bank WHERE stage='senior' AND subject_key='geo' AND q_id NOT GLOB 'art_hubei_hg_v1_geo_*'
), checked AS (
  SELECT legacy.*, CASE WHEN NOT json_valid(options_json) THEN -1 WHEN json_type(options_json)<>'array' THEN -1
    ELSE COALESCE(json_array_length(options_json),-1) END AS options_count,
    ROW_NUMBER() OVER (PARTITION BY fingerprint ORDER BY CASE WHEN status IN ('approved','verified') THEN 0 ELSE 1 END,
      length(analysis) DESC, q_id) AS duplicate_order
  FROM legacy
)
SELECT q_id, source_file_name, status,
  CASE WHEN length(stem)=0 THEN '空题干' WHEN length(answer)=0 THEN '空答案'
    WHEN length(analysis)=0 THEN '空解析' WHEN analysis IN ('略','暂无','见答案','待补充','答案略') THEN '占位解析'
    WHEN instr(question_type,'选择')>0 AND options_count<4 THEN '选择题选项少于四项或 JSON 非法'
    WHEN fingerprint<>'' AND duplicate_order>1 THEN '现有完全相同指纹，优先保留已审核且解析完整的题目' END AS reason
FROM checked WHERE status NOT IN ('discarded','invalid_incomplete','rejected') AND (
  length(stem)=0 OR length(answer)=0 OR length(analysis)=0 OR analysis IN ('略','暂无','见答案','待补充','答案略')
  OR (instr(question_type,'选择')>0 AND options_count<4) OR (fingerprint<>'' AND duplicate_order>1))
ORDER BY status,q_id;

-- 签名相同仍可能是数值变式。此表用于人工对照和保留有价值的变式。
SELECT semantic_sig, COUNT(*) AS rows, group_concat(q_id, ' ') AS members
FROM question_bank WHERE stage='senior' AND subject_key='geo' AND length(COALESCE(semantic_sig,''))>=20
  AND q_id NOT GLOB 'art_hubei_hg_v1_geo_*' AND COALESCE(review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','rejected')
GROUP BY semantic_sig HAVING COUNT(*)>1 ORDER BY rows DESC,semantic_sig;

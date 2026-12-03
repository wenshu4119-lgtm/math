WITH fields(source, content) AS (
  SELECT 'question_bank',
    COALESCE(stem_text,'') || ' ' || COALESCE(options_json,'') || ' ' || COALESCE(answer_text,'') || ' ' ||
    COALESCE(analysis_text,'') || ' ' || COALESCE(source_label,'') || ' ' || COALESCE(source_file_name,'') || ' ' ||
    COALESCE(tags,'') || ' ' || COALESCE(diagram_svg,'') || ' ' || COALESCE(junior_study_json,'') || ' ' ||
    COALESCE(math_study_json,'') || ' ' || COALESCE(cn_study_json,'') || ' ' || COALESCE(en_study_json,'') || ' ' ||
    COALESCE(hist_study_json,'') || ' ' || COALESCE(politics_study_json,'')
  FROM question_bank WHERE q_id NOT GLOB 'zk_final_*'
  UNION ALL SELECT 'manual_nodes', COALESCE(title,'') || ' ' || COALESCE(subject_label,'') FROM manual_nodes
)
SELECT source, COUNT(*) AS scanned,
  SUM(CASE WHEN instr(content,char(20860,32844))>0 THEN 1 ELSE 0 END) AS wording_hits,
  SUM(CASE WHEN instr(content,char(35768,32769,24072))>0 THEN 1 ELSE 0 END) AS teacher_name_hits
FROM fields GROUP BY source;

SELECT COUNT(*) AS historical_rows,
  SUM(instr(COALESCE(source_file_name,''),char(35768,32769,24072))>0) AS source_filename_hits,
  SUM(instr(COALESCE(source_label,''),char(35768,32769,24072))>0) AS source_label_hits
FROM question_bank WHERE q_id NOT GLOB 'zk_final_*';


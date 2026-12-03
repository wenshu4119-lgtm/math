-- Two original, independent lesson-one checks on English count-noun plurals.
INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,source_file_name,text_hash,semantic_sig,review_status)
VALUES ('art_kickoff_check_en_count_plural_01', 'senior', 'en', 'senior_en_c1_i2', '基础', '选择', '选择正确的名词形式。 There are four ____ on the kitchen shelf. Each one is a different size.', '["A. bowl","B. bowls","C. bowlies","D. bowlful"]', 'B', 'four 后接可数名词复数。bowl 是规则可数名词，直接加 -s。each one 说明四件物品可分别计数。A 是单数，C 擅自改变词尾，D 表一碗的量。', '艺考英语首课闭卷验收补充', '55bc30b8310b1e52bbc2e6fb0182451ade18ad36ea1314c50a47b562aae5f83d', 'art_kickoff_v1:art_kickoff_check_en_count_plural_01', 'approved')
ON CONFLICT(q_id) DO NOTHING;

INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,source_file_name,text_hash,semantic_sig,review_status)
VALUES ('art_kickoff_check_en_count_plural_02', 'senior', 'en', 'senior_en_c1_i2', '基础', '选择', '选择正确的名词形式。 Our class hung six ____ from the school trip beside the noticeboard. All six show the same bridge.', '["A. photoes","B. photo","C. photos","D. photographing"]', 'C', 'six 修饰可数名词复数。photo 的复数为 photos，不能机械地把所有以 o 结尾的名词都加 -es。B 是单数，D 指拍照这一动作。', '艺考英语首课闭卷验收补充', 'f8548c8bf663afe53b8e7feab30b8a85011797c00de2b5b717e9e6170896d105', 'art_kickoff_v1:art_kickoff_check_en_count_plural_02', 'approved')
ON CONFLICT(q_id) DO NOTHING;

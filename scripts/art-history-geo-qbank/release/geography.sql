-- 高中地理 · art_hubei_hg_v1 · 8 套湖北风格原创模拟

-- 同批次同来源标识可重跑。既有不同来源的同题干指纹或跨批次同 ID 会跳过。

-- 题目先于对应默写条写入。请核对末尾语句返回的实际题量。

-- 湖北新高考风格原创模拟·高中地理·第01套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q01', 'senior', 'geo', 'senior_geo_c5_i6', '基础', '选择', '晴朗弱风日，长江口北岸某海洋观测组记录到14时沿岸裸地地表温度31℃、近海水面24℃。陆侧低层有扰动上升，近海低层有缓慢沉降；23时裸地温度降至21℃，海面仍为24℃。
14时若局地环流占主导，近地面气流方向最可能是？', '["A. 由海面吹向陆地","B. 由陆地吹向海面","C. 沿岸线吹向上游","D. 海陆两侧同时下沉"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的大气」所考的过程或区域联系。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：晴朗弱风日，长江口北岸某海洋观测组记录到14时沿岸裸地地表温度31℃、近海水面24℃。陆侧低层有扰动上升，近海低层有缓慢沉降；23时裸地温度降至21℃，海面仍为24℃。
14时若局地环流占主导，近地面气流方向最可能是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
海陆下垫面热容量不同 → 白天陆热海凉 → 近地面从海吹向陆。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。白天地面升温快，陆侧暖空气上升，海侧近地面空气补向陆侧。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜白天地面升温快，陆侧暖空气上升，海侧近地面空气补向陆侧。
B项｜因果倒置｜把夜间陆风的温差条件套到白天。
C项｜尺度错判｜题中只有海陆横向温差，不能推出沿岸风向。
D项｜条件忽略｜材料已指出陆侧存在上升运动。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第2节 大气受热过程和大气运动 · P34 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节大气受热过程和大气运动】知识3 大气热力环流」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。白天地面升温快，陆侧暖空气上升，海侧近地面空气补向陆侧。
14时暖陆面相对冷海面更容易使近地面空气________。｜参考：受热上升
白天局地海风的近地面来向是________。｜参考：海面

【相关知识点】
专题05 地球上的大气 · 【第二节大气受热过程和大气运动】知识3 大气热力环流。复盘可沿「海陆下垫面热容量不同」回到题干，比对其是否支持「近地面从海吹向陆」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_32df8285cf1c1cd9', '晴朗弱风日长江口北岸某海洋观测组记录到#时沿岸裸地地表温度#℃近海水面#℃陆侧低层有扰动上升近海低层有缓慢沉降#时裸地温度降至#℃海面仍为#℃#时若局地环流占主导近地面气流方向最可能是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_32df8285cf1c1cd9' AND q_id<>'art_hubei_hg_v1_geo_p01_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q01_r1', 'geo', '地理要素与采分默写', '知识3 大气热力环流 · 要点1', '14时暖陆面相对冷海面更容易使近地面空气________。', '14时暖陆面相对冷海面更容易使近地面空气受热上升。', '题目坐标：第1套第1题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i6', 'art_hubei_hg_v1_geo_p01_q01', 'art_hubei_hg_v1', '579a43fae67a7d7ecb9a27aa9361a7c2ef838f9da6633f32de5d2ccf9d1bf2e8'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_32df8285cf1c1cd9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='579a43fae67a7d7ecb9a27aa9361a7c2ef838f9da6633f32de5d2ccf9d1bf2e8' AND item_id<>'art_hubei_hg_v1_geo_p01_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q01_r2', 'geo', '地理要素与采分默写', '知识3 大气热力环流 · 要点2', '白天局地海风的近地面来向是________。', '白天局地海风的近地面来向是海面。', '题目坐标：第1套第1题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i6', 'art_hubei_hg_v1_geo_p01_q01', 'art_hubei_hg_v1', 'aad20388077985213848ec18b86376a0ff0e15360ef849ba1f3ed8c41e605aea'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_32df8285cf1c1cd9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='aad20388077985213848ec18b86376a0ff0e15360ef849ba1f3ed8c41e605aea' AND item_id<>'art_hubei_hg_v1_geo_p01_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q01_svg', 'senior', 'geo', 'senior_geo_c5_i6', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="白天海风剖面（箭头表示空气运动）"><title>白天海风剖面（箭头表示空气运动）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">白天海风剖面（箭头表示空气运动）</text><path d="M30 164H318V207H30Z" fill="#c9e8f2"/><path d="M318 164H581V207H318Z" fill="#dfcb97"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M30 164H581"/><path d="M112 147H473" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M474 143V61" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M460 58H114" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M107 62V141" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="56" y="191">较冷海面</text><text x="371" y="191">较暖陆面</text><text x="378" y="104">陆上空气上升</text><text x="236" y="136">近地面海风</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q02', 'senior', 'geo', 'senior_geo_c5_i10', '基础', '选择', '晴朗弱风日，长江口北岸某海洋观测组记录到14时沿岸裸地地表温度31℃、近海水面24℃。陆侧低层有扰动上升，近海低层有缓慢沉降；23时裸地温度降至21℃，海面仍为24℃。
只考虑该热力环流，在同一高度比较14时近地面两侧气压，判断正确的是？', '["A. 陆侧相对高、海侧相对低","B. 海侧相对高、陆侧相对低","C. 海侧任意高度压力均高于陆侧","D. 两处气压必相同"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的大气」所考的过程或区域联系。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：晴朗弱风日，长江口北岸某海洋观测组记录到14时沿岸裸地地表温度31℃、近海水面24℃。陆侧低层有扰动上升，近海低层有缓慢沉降；23时裸地温度降至21℃，海面仍为24℃。
只考虑该热力环流，在同一高度比较14时近地面两侧气压，判断正确的是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
陆侧受热上升 → 近地层相对低压 → 近海水平补气。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。空气在陆侧上升，海侧形成相对下沉的补偿支，同高度近地层海压相对高。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜把受热上升对应的近地面压力符号反接。
B项｜正确依据｜空气在陆侧上升，海侧形成相对下沉的补偿支，同高度近地层海压相对高。
C项｜尺度错判｜近地面与高处压差符号可以反转。
D项｜条件忽略｜局地环流的水平流动需要相对气压差。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第2节 大气受热过程和大气运动 · P34 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节大气受热过程和大气运动】拓展3 等压面图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。空气在陆侧上升，海侧形成相对下沉的补偿支，同高度近地层海压相对高。
判读环流气压差时必须比较________的两点。｜参考：同一高度
白天近地层陆侧在局地环流中表现为相对________。｜参考：低压

【相关知识点】
专题05 地球上的大气 · 【第二节大气受热过程和大气运动】拓展3 等压面图的判读。复盘可沿「陆侧受热上升」回到题干，比对其是否支持「近海水平补气」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_870284b231da0c9e', '晴朗弱风日长江口北岸某海洋观测组记录到#时沿岸裸地地表温度#℃近海水面#℃陆侧低层有扰动上升近海低层有缓慢沉降#时裸地温度降至#℃海面仍为#℃只考虑该热力环流在同一高度比较#时近地面两侧气压判断正确的是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_870284b231da0c9e' AND q_id<>'art_hubei_hg_v1_geo_p01_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q02_r1', 'geo', '地理要素与采分默写', '拓展3 等压面图的判读 · 要点1', '判读环流气压差时必须比较________的两点。', '判读环流气压差时必须比较同一高度的两点。', '题目坐标：第1套第2题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i10', 'art_hubei_hg_v1_geo_p01_q02', 'art_hubei_hg_v1', '0e69b752e6279f0c03816284c23ba4226da611b10472fd700bfa9383a8d2ef56'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_870284b231da0c9e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0e69b752e6279f0c03816284c23ba4226da611b10472fd700bfa9383a8d2ef56' AND item_id<>'art_hubei_hg_v1_geo_p01_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q02_r2', 'geo', '地理要素与采分默写', '拓展3 等压面图的判读 · 要点2', '白天近地层陆侧在局地环流中表现为相对________。', '白天近地层陆侧在局地环流中表现为相对低压。', '题目坐标：第1套第2题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i10', 'art_hubei_hg_v1_geo_p01_q02', 'art_hubei_hg_v1', '24002cb91c08521f5be7e082891f17d29d4cfc384f6e3ba173ab60c68085055a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_870284b231da0c9e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='24002cb91c08521f5be7e082891f17d29d4cfc384f6e3ba173ab60c68085055a' AND item_id<>'art_hubei_hg_v1_geo_p01_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q02_svg', 'senior', 'geo', 'senior_geo_c5_i10', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="白天海风剖面（箭头表示空气运动）"><title>白天海风剖面（箭头表示空气运动）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">白天海风剖面（箭头表示空气运动）</text><path d="M30 164H318V207H30Z" fill="#c9e8f2"/><path d="M318 164H581V207H318Z" fill="#dfcb97"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M30 164H581"/><path d="M112 147H473" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M474 143V61" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M460 58H114" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M107 62V141" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="56" y="191">较冷海面</text><text x="371" y="191">较暖陆面</text><text x="378" y="104">陆上空气上升</text><text x="236" y="136">近地面海风</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q03', 'senior', 'geo', 'senior_geo_c5_i6', '中等', '选择', '晴朗弱风日，长江口北岸某海洋观测组记录到14时沿岸裸地地表温度31℃、近海水面24℃。陆侧低层有扰动上升，近海低层有缓慢沉降；23时裸地温度降至21℃，海面仍为24℃。
如果夜间背景风保持很弱，23时会发生什么变化？', '["A. 半夜海风增强且仍由海吹陆","B. 海水绝对温度不变则水平风一定消失","C. 局地低层环流有反向趋势，改由陆吹海","D. 陆地升温较快导致夜风"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的大气」所考的过程或区域联系。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：晴朗弱风日，长江口北岸某海洋观测组记录到14时沿岸裸地地表温度31℃、近海水面24℃。陆侧低层有扰动上升，近海低层有缓慢沉降；23时裸地温度降至21℃，海面仍为24℃。
如果夜间背景风保持很弱，23时会发生什么变化？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
入夜裸地降温快 → 陆面温度降至海面以下 → 局地低层陆风形成。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。陆面比海面更冷，海侧相对暖的上升支使陆侧低层流向海面。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜观测温差已经倒转，不能沿用下午风向。
B项｜尺度错判｜环流由相对温差驱动，不需要海温发生变化。
C项｜正确依据｜陆面比海面更冷，海侧相对暖的上升支使陆侧低层流向海面。
D项｜条件忽略｜夜间实际为陆面散热较快，并没有升温。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第2节 大气受热过程和大气运动 · P34 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节大气受热过程和大气运动】知识3 大气热力环流」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。陆面比海面更冷，海侧相对暖的上升支使陆侧低层流向海面。
夜间相对于海水，裸地一般________更快。｜参考：降温
23时若无强背景风，沿岸低层有形成________的趋势。｜参考：陆风

【相关知识点】
专题05 地球上的大气 · 【第二节大气受热过程和大气运动】知识3 大气热力环流。复盘可沿「入夜裸地降温快」回到题干，比对其是否支持「局地低层陆风形成」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_6a683078d5011c6e', '晴朗弱风日长江口北岸某海洋观测组记录到#时沿岸裸地地表温度#℃近海水面#℃陆侧低层有扰动上升近海低层有缓慢沉降#时裸地温度降至#℃海面仍为#℃如果夜间背景风保持很弱#时会发生什么变化'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6a683078d5011c6e' AND q_id<>'art_hubei_hg_v1_geo_p01_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q03_r1', 'geo', '地理要素与采分默写', '知识3 大气热力环流 · 要点1', '夜间相对于海水，裸地一般________更快。', '夜间相对于海水，裸地一般降温更快。', '题目坐标：第1套第3题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i6', 'art_hubei_hg_v1_geo_p01_q03', 'art_hubei_hg_v1', 'ceb7c3b6bd7dfea6df23daa7c8e004204e99d79d559e7e4683b1de80b47ed5b6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_6a683078d5011c6e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ceb7c3b6bd7dfea6df23daa7c8e004204e99d79d559e7e4683b1de80b47ed5b6' AND item_id<>'art_hubei_hg_v1_geo_p01_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q03_r2', 'geo', '地理要素与采分默写', '知识3 大气热力环流 · 要点2', '23时若无强背景风，沿岸低层有形成________的趋势。', '23时若无强背景风，沿岸低层有形成陆风的趋势。', '题目坐标：第1套第3题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i6', 'art_hubei_hg_v1_geo_p01_q03', 'art_hubei_hg_v1', '6ae680c0b3f33f78da7c4fc890a169854e70c8e94ddfa311af758a3b3607dcce'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_6a683078d5011c6e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6ae680c0b3f33f78da7c4fc890a169854e70c8e94ddfa311af758a3b3607dcce' AND item_id<>'art_hubei_hg_v1_geo_p01_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q03_svg', 'senior', 'geo', 'senior_geo_c5_i6', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="白天海风剖面（箭头表示空气运动）"><title>白天海风剖面（箭头表示空气运动）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">白天海风剖面（箭头表示空气运动）</text><path d="M30 164H318V207H30Z" fill="#c9e8f2"/><path d="M318 164H581V207H318Z" fill="#dfcb97"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M30 164H581"/><path d="M112 147H473" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M474 143V61" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M460 58H114" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M107 62V141" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="56" y="191">较冷海面</text><text x="371" y="191">较暖陆面</text><text x="378" y="104">陆上空气上升</text><text x="236" y="136">近地面海风</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q04', 'senior', 'geo', 'senior_geo_c6_i3', '基础', '选择', '同一场短历时暴雨覆盖武汉某湖滨改造区。该轮水汽主要由东部海域输入；旧小区不透水面积约72%，新小区用下凹绿地和透水砖替换部分水泥场地。两小区坡度及雨前土壤含水量相近。排水口记录显示，新小区径流峰值较低且来得较晚。
哪项过程对新小区径流峰值下降解释最直接？', '["A. 滞蓄和入渗增加，使短时汇流量下降","B. 蒸发在暴雨期间立即耗去主要雨量","C. 地下径流短时沿管道增加","D. 透水砖提高大气输送速度"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的水」所考的过程或区域联系。 水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。

【图文信息解码（审题破局点）】
材料与设问：同一场短历时暴雨覆盖武汉某湖滨改造区。该轮水汽主要由东部海域输入；旧小区不透水面积约72%，新小区用下凹绿地和透水砖替换部分水泥场地。两小区坡度及雨前土壤含水量相近。排水口记录显示，新小区径流峰值较低且来得较晚。
哪项过程对新小区径流峰值下降解释最直接？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
透水面增加 → 雨水下渗及暂存增强 → 径流峰值降低。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。绿地可暂存地表水，透水面使更多雨水进入地表以下，两者均减小同步汇出强度。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜绿地可暂存地表水，透水面使更多雨水进入地表以下，两者均减小同步汇出强度。
B项｜因果倒置｜短时丰沛降雨下，蒸发并非对照差异的主要去向。
C项｜尺度错判｜地下径流和城市管道排水不是同一种环节。
D项｜条件忽略｜地面渗透改变局地下渗，对同一场雨的天气输送无直接控制。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第3章 地球上的水 · 第1节 水循环 · P46 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节水循环】拓展1 利用水循环原理解释地理现象」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。绿地可暂存地表水，透水面使更多雨水进入地表以下，两者均减小同步汇出强度。
透水砖直接增强水循环的________环节。｜参考：下渗
下凹绿地安置在径流路径上，可用________分散汇流高峰。｜参考：暂时滞蓄

【相关知识点】
专题06 地球上的水 · 【第一节水循环】拓展1 利用水循环原理解释地理现象。复盘可沿「透水面增加」回到题干，比对其是否支持「径流峰值降低」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_e1658bf678cb0160', '同一场短历时暴雨覆盖武汉某湖滨改造区该轮水汽主要由东部海域输入旧小区不透水面积约#%新小区用下凹绿地和透水砖替换部分水泥场地两小区坡度及雨前土壤含水量相近排水口记录显示新小区径流峰值较低且来得较晚哪项过程对新小区径流峰值下降解释最直接'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e1658bf678cb0160' AND q_id<>'art_hubei_hg_v1_geo_p01_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q04_r1', 'geo', '地理要素与采分默写', '拓展1 利用水循环原理解释地理现象 · 要点1', '透水砖直接增强水循环的________环节。', '透水砖直接增强水循环的下渗环节。', '题目坐标：第1套第4题，第1节 水循环 P46。', '基础', 75, 'senior_geo_c6_i3', 'art_hubei_hg_v1_geo_p01_q04', 'art_hubei_hg_v1', 'e45d36e269777a9876f41c4800c4fbde79f9adcf4be62d3e9a7d0ae0d06a26e1'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_e1658bf678cb0160')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e45d36e269777a9876f41c4800c4fbde79f9adcf4be62d3e9a7d0ae0d06a26e1' AND item_id<>'art_hubei_hg_v1_geo_p01_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q04_r2', 'geo', '地理要素与采分默写', '拓展1 利用水循环原理解释地理现象 · 要点2', '下凹绿地安置在径流路径上，可用________分散汇流高峰。', '下凹绿地安置在径流路径上，可用暂时滞蓄分散汇流高峰。', '题目坐标：第1套第4题，第1节 水循环 P46。', '基础', 75, 'senior_geo_c6_i3', 'art_hubei_hg_v1_geo_p01_q04', 'art_hubei_hg_v1', '7442a219ac06f8ee6a3f843651a1f038016261f6a5715299881b707b2e2534c1'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_e1658bf678cb0160')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7442a219ac06f8ee6a3f843651a1f038016261f6a5715299881b707b2e2534c1' AND item_id<>'art_hubei_hg_v1_geo_p01_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q04_svg', 'senior', 'geo', 'senior_geo_c6_i3', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="坡地降雨产流与下渗剖面"><title>坡地降雨产流与下渗剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">坡地降雨产流与下渗剖面</text><path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M48 95L416 167H568"/><path d="M161 45V103" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M244 61V118" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M182 124L239 135L313 149L400 166L526 166" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M190 126L182 194" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M290 147L282 203" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="104" y="44">降水</text><text x="205" y="183">下渗</text><text x="358" y="135">坡面径流入沟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q05', 'senior', 'geo', 'senior_geo_c6_i5', '基础', '选择', '同一场短历时暴雨覆盖武汉某湖滨改造区。该轮水汽主要由东部海域输入；旧小区不透水面积约72%，新小区用下凹绿地和透水砖替换部分水泥场地。两小区坡度及雨前土壤含水量相近。排水口记录显示，新小区径流峰值较低且来得较晚。
该湖水经河道汇入长江最终入海，与此相联系的那部分降水属于哪类循环？', '["A. 只属于海上内循环中的降水","B. 海陆间循环中的陆地降水环节","C. 属于陆地内循环且与海洋完全无关","D. 属于人为地下循环，因铺设透水砖发生"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的水」所考的过程或区域联系。 水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。

【图文信息解码（审题破局点）】
材料与设问：同一场短历时暴雨覆盖武汉某湖滨改造区。该轮水汽主要由东部海域输入；旧小区不透水面积约72%，新小区用下凹绿地和透水砖替换部分水泥场地。两小区坡度及雨前土壤含水量相近。排水口记录显示，新小区径流峰值较低且来得较晚。
该湖水经河道汇入长江最终入海，与此相联系的那部分降水属于哪类循环？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
湖滨降水 → 地表或地下水汇入湖和河 → 径流最终入海。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。题设给出了陆上降雨经河网入海这一联系，可将这部分作为海陆间循环的陆地段。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜降水地点在陆地且有陆地径流入海。
B项｜正确依据｜题设给出了陆上降雨经河网入海这一联系，可将这部分作为海陆间循环的陆地段。
C项｜尺度错判｜明确径流入海，不能把其循环空间封闭在陆地。
D项｜条件忽略｜工程改变了路径分配，但没有改变循环类型判据。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第3章 地球上的水 · 第1节 水循环 · P46 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节水循环】拓展3 判断水循环类型的方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。题设给出了陆上降雨经河网入海这一联系，可将这部分作为海陆间循环的陆地段。
判断海陆间循环应找陆地与________间的水分交换。｜参考：海洋
地表河网将陆地水输送入海，属于________环节。｜参考：地表径流

【相关知识点】
专题06 地球上的水 · 【第一节水循环】拓展3 判断水循环类型的方法。复盘可沿「湖滨降水」回到题干，比对其是否支持「径流最终入海」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_b2266f69e4cc220d', '同一场短历时暴雨覆盖武汉某湖滨改造区该轮水汽主要由东部海域输入旧小区不透水面积约#%新小区用下凹绿地和透水砖替换部分水泥场地两小区坡度及雨前土壤含水量相近排水口记录显示新小区径流峰值较低且来得较晚该湖水经河道汇入长江最终入海与此相联系的那部分降水属于哪类循环'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_b2266f69e4cc220d' AND q_id<>'art_hubei_hg_v1_geo_p01_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q05_r1', 'geo', '地理要素与采分默写', '拓展3 判断水循环类型的方法 · 要点1', '判断海陆间循环应找陆地与________间的水分交换。', '判断海陆间循环应找陆地与海洋间的水分交换。', '题目坐标：第1套第5题，第1节 水循环 P46。', '基础', 75, 'senior_geo_c6_i5', 'art_hubei_hg_v1_geo_p01_q05', 'art_hubei_hg_v1', 'c789e18913aeeaf8e156946ed74ff8658e88022c00e25215a2ce8012fdd3d1e9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_b2266f69e4cc220d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c789e18913aeeaf8e156946ed74ff8658e88022c00e25215a2ce8012fdd3d1e9' AND item_id<>'art_hubei_hg_v1_geo_p01_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q05_r2', 'geo', '地理要素与采分默写', '拓展3 判断水循环类型的方法 · 要点2', '地表河网将陆地水输送入海，属于________环节。', '地表河网将陆地水输送入海，属于地表径流环节。', '题目坐标：第1套第5题，第1节 水循环 P46。', '基础', 75, 'senior_geo_c6_i5', 'art_hubei_hg_v1_geo_p01_q05', 'art_hubei_hg_v1', '324ef2a39cefa94a76c90e523f1462b26d0050824b8b7d7d2a22f026eb6b80ad'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_b2266f69e4cc220d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='324ef2a39cefa94a76c90e523f1462b26d0050824b8b7d7d2a22f026eb6b80ad' AND item_id<>'art_hubei_hg_v1_geo_p01_q05_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q05_svg', 'senior', 'geo', 'senior_geo_c6_i5', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第5题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="坡地降雨产流与下渗剖面"><title>坡地降雨产流与下渗剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">坡地降雨产流与下渗剖面</text><path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M48 95L416 167H568"/><path d="M161 45V103" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M244 61V118" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M182 124L239 135L313 149L400 166L526 166" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M190 126L182 194" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M290 147L282 203" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="104" y="44">降水</text><text x="205" y="183">下渗</text><text x="358" y="135">坡面径流入沟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q05' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q05_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q06', 'senior', 'geo', 'senior_geo_c24_i1', '中等', '选择', '同一场短历时暴雨覆盖武汉某湖滨改造区。该轮水汽主要由东部海域输入；旧小区不透水面积约72%，新小区用下凹绿地和透水砖替换部分水泥场地。两小区坡度及雨前土壤含水量相近。排水口记录显示，新小区径流峰值较低且来得较晚。
以减轻周边住宅内涝为目标，湖滨湿地最直接体现的服务类型是？', '["A. 供给服务","B. 文化服务","C. 调节服务","D. 支撑服务"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境与人类社会」所考的过程或区域联系。 自然环境既提供资源与生态服务，也具有阈值。分析影响应区分直接用量与间接服务，结合材料说明何种利用方式改变了系统的自我调节能力。

【图文信息解码（审题破局点）】
材料与设问：同一场短历时暴雨覆盖武汉某湖滨改造区。该轮水汽主要由东部海域输入；旧小区不透水面积约72%，新小区用下凹绿地和透水砖替换部分水泥场地。两小区坡度及雨前土壤含水量相近。排水口记录显示，新小区径流峰值较低且来得较晚。
以减轻周边住宅内涝为目标，湖滨湿地最直接体现的服务类型是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
湿地低地具有蓄水空间 → 延迟并削减流量峰值 → 住宅受淹概率下降。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。湿地可暂时蓄水并拉长汇流过程，降低短期洪涝风险。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜此处考查的是洪峰调节，非直接获取鱼类等物质。
B项｜尺度错判｜游憩收益不解释本题观测所指的降峰。
C项｜正确依据｜湿地可暂时蓄水并拉长汇流过程，降低短期洪涝风险。
D项｜条件忽略｜生物栖息地是支撑机制，但内涝下降是直接获得的调节效果。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第1章 自然环境与人类社会 · 第1节 自然环境的服务功能 · P2 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节自然环境的服务功能】知识1 自然环境服务功能的概念、类型及特点」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。湿地可暂时蓄水并拉长汇流过程，降低短期洪涝风险。
湿地蓄洪带来的社会收益按自然环境服务分类属于________。｜参考：调节服务
若仅考查景观观赏价值，则归入________。｜参考：文化服务

【相关知识点】
专题24 自然环境与人类社会 · 【第一节自然环境的服务功能】知识1 自然环境服务功能的概念、类型及特点。复盘可沿「湿地低地具有蓄水空间」回到题干，比对其是否支持「住宅受淹概率下降」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_e942b21fd5ae47e1', '同一场短历时暴雨覆盖武汉某湖滨改造区该轮水汽主要由东部海域输入旧小区不透水面积约#%新小区用下凹绿地和透水砖替换部分水泥场地两小区坡度及雨前土壤含水量相近排水口记录显示新小区径流峰值较低且来得较晚以减轻周边住宅内涝为目标湖滨湿地最直接体现的服务类型是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e942b21fd5ae47e1' AND q_id<>'art_hubei_hg_v1_geo_p01_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q06_r1', 'geo', '地理要素与采分默写', '知识1 自然环境服务功能的概念、类型及特点 · 要点1', '湿地蓄洪带来的社会收益按自然环境服务分类属于________。', '湿地蓄洪带来的社会收益按自然环境服务分类属于调节服务。', '题目坐标：第1套第6题，第1节 自然环境的服务功能 P2。', '基础', 75, 'senior_geo_c24_i1', 'art_hubei_hg_v1_geo_p01_q06', 'art_hubei_hg_v1', '2c99d986a7cd14a2280ad731c12f6d04d8ca1def9fe3a6edccdb0a12453dff30'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_e942b21fd5ae47e1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2c99d986a7cd14a2280ad731c12f6d04d8ca1def9fe3a6edccdb0a12453dff30' AND item_id<>'art_hubei_hg_v1_geo_p01_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q06_r2', 'geo', '地理要素与采分默写', '知识1 自然环境服务功能的概念、类型及特点 · 要点2', '若仅考查景观观赏价值，则归入________。', '若仅考查景观观赏价值，则归入文化服务。', '题目坐标：第1套第6题，第1节 自然环境的服务功能 P2。', '基础', 75, 'senior_geo_c24_i1', 'art_hubei_hg_v1_geo_p01_q06', 'art_hubei_hg_v1', 'c61f81a87378f0bc570b1febbbbc416a88fb0192e73d1be06385acfd608693ba'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_e942b21fd5ae47e1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c61f81a87378f0bc570b1febbbbc416a88fb0192e73d1be06385acfd608693ba' AND item_id<>'art_hubei_hg_v1_geo_p01_q06_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q06_svg', 'senior', 'geo', 'senior_geo_c24_i1', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第6题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="坡地降雨产流与下渗剖面"><title>坡地降雨产流与下渗剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">坡地降雨产流与下渗剖面</text><path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M48 95L416 167H568"/><path d="M161 45V103" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M244 61V118" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M182 124L239 135L313 149L400 166L526 166" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M190 126L182 194" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M290 147L282 203" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="104" y="44">降水</text><text x="205" y="183">下渗</text><text x="358" y="135">坡面径流入沟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q06' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q06_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q07', 'senior', 'geo', 'senior_geo_c12_i14', '基础', '选择', '某城市规划对商业网点做对照试验。甲点位于地铁换乘站出口，300米内有三座写字楼；乙点位于货运园边缘，地租低但公共交通较稀；丙点紧邻社区学校，晚间周末家庭客流稳定。三点面积与可办理的经营项目相同。
经营工作日早餐、单杯外带饮品且要求不跨站配送，三个点中最适配的是？', '["A. 乙点，货运车辆多等同于购买人数最多","B. 丙点，晚间家庭客流稳定意味着早餐高峰最大","C. 三点一样，建筑面积相同即消费机会相同","D. 甲点，短时刚性需求与通勤人流叠加"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：某城市规划对商业网点做对照试验。甲点位于地铁换乘站出口，300米内有三座写字楼；乙点位于货运园边缘，地租低但公共交通较稀；丙点紧邻社区学校，晚间周末家庭客流稳定。三点面积与可办理的经营项目相同。
经营工作日早餐、单杯外带饮品且要求不跨站配送，三个点中最适配的是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
通勤流集中到出口 → 早餐消费时间窗口短 → 甲点最贴近即时市场。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。高峰早餐需要接近顾客，换乘和办公通勤提供互补客流。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜进出车辆不等同于步行即时消费客群。
B项｜尺度错判｜将另一个时间段的消费者特征替代工作日晨峰。
C项｜条件忽略｜相同供给面积没有消除客流与集散差异。
D项｜正确依据｜高峰早餐需要接近顾客，换乘和办公通勤提供互补客流。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第3节 服务业区位因素及其变化 · P71 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节服务业区位因素及其变化】知识1 服务业区位因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。高峰早餐需要接近顾客，换乘和办公通勤提供互补客流。
即时早餐的关键区位条件是接近________。｜参考：通勤客流
评估客流时应将营业时段与需求的________分布对应。｜参考：时间

【相关知识点】
专题12 产业区位因素 · 【第三节服务业区位因素及其变化】知识1 服务业区位因素。复盘可沿「通勤流集中到出口」回到题干，比对其是否支持「甲点最贴近即时市场」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_6acdde4d906617e7', '某城市规划对商业网点做对照试验甲点位于地铁换乘站出口#米内有三座写字楼乙点位于货运园边缘地租低但公共交通较稀丙点紧邻社区学校晚间周末家庭客流稳定三点面积与可办理的经营项目相同经营工作日早餐单杯外带饮品且要求不跨站配送三个点中最适配的是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6acdde4d906617e7' AND q_id<>'art_hubei_hg_v1_geo_p01_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q07_r1', 'geo', '地理要素与采分默写', '知识1 服务业区位因素 · 要点1', '即时早餐的关键区位条件是接近________。', '即时早餐的关键区位条件是接近通勤客流。', '题目坐标：第1套第7题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i14', 'art_hubei_hg_v1_geo_p01_q07', 'art_hubei_hg_v1', '8a593d5e453bef8cc240925f50661e720608c8a527f574630f08a5b4fa4ee120'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_6acdde4d906617e7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8a593d5e453bef8cc240925f50661e720608c8a527f574630f08a5b4fa4ee120' AND item_id<>'art_hubei_hg_v1_geo_p01_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q07_r2', 'geo', '地理要素与采分默写', '知识1 服务业区位因素 · 要点2', '评估客流时应将营业时段与需求的________分布对应。', '评估客流时应将营业时段与需求的时间分布对应。', '题目坐标：第1套第7题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i14', 'art_hubei_hg_v1_geo_p01_q07', 'art_hubei_hg_v1', 'c5296937bd4adfa875536fc9358f25600a78f54bfca8cf6685419f6aed0b9a78'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_6acdde4d906617e7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c5296937bd4adfa875536fc9358f25600a78f54bfca8cf6685419f6aed0b9a78' AND item_id<>'art_hubei_hg_v1_geo_p01_q07_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q08', 'senior', 'geo', 'senior_geo_c11_i7', '基础', '选择', '某城市规划对商业网点做对照试验。甲点位于地铁换乘站出口，300米内有三座写字楼；乙点位于货运园边缘，地租低但公共交通较稀；丙点紧邻社区学校，晚间周末家庭客流稳定。三点面积与可办理的经营项目相同。
若甲点地铁口长期关闭，其他条件不变，最合乎土地竞租机制的变化是？', '["A. 甲点住宅地租必为零","B. 依赖过站人流的商业租金承受力下降","C. 乙点地租立即超过全城中心","D. 甲点办公楼层数立即减少"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「乡村和城镇」所考的过程或区域联系。 观察居住和产业空间要比较通达性、土地成本和环境质量，同时判断公共服务的影响半径。功能区的划分根据主导用途，现实街区通常存在混合用地。

【图文信息解码（审题破局点）】
材料与设问：某城市规划对商业网点做对照试验。甲点位于地铁换乘站出口，300米内有三座写字楼；乙点位于货运园边缘，地租低但公共交通较稀；丙点紧邻社区学校，晚间周末家庭客流稳定。三点面积与可办理的经营项目相同。
若甲点地铁口长期关闭，其他条件不变，最合乎土地竞租机制的变化是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
站口关闭 → 过站客流与步行可达性下降 → 相应商业地租承受力降低。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。可达性减少使目标客流和盈利预期下降，商户在竞租中能承担的租金随之下降。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜一个出入口的关闭不会消除其他交通、居住和办公价值。
B项｜正确依据｜可达性减少使目标客流和盈利预期下降，商户在竞租中能承担的租金随之下降。
C项｜尺度错判｜缺少乙点可达性改善和需求骤增的证据。
D项｜条件忽略｜建筑存量是慢变量，可先发生的是人流和租金变化。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第2章 乡村和城镇 · 第1节 乡村和城镇空间结构 · P24 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节乡村和城镇空间结构】图表研读地租曲线图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。可达性减少使目标客流和盈利预期下降，商户在竞租中能承担的租金随之下降。
地租竞价受交通________与市场需求共同影响。｜参考：通达度
与楼层数量相比，站口关闭后可能先调整的是________。｜参考：租金承受力

【相关知识点】
专题11 乡村和城镇 · 【第一节乡村和城镇空间结构】图表研读地租曲线图的判读。复盘可沿「站口关闭」回到题干，比对其是否支持「相应商业地租承受力降低」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_82d2fe5a3506f738', '某城市规划对商业网点做对照试验甲点位于地铁换乘站出口#米内有三座写字楼乙点位于货运园边缘地租低但公共交通较稀丙点紧邻社区学校晚间周末家庭客流稳定三点面积与可办理的经营项目相同若甲点地铁口长期关闭其他条件不变最合乎土地竞租机制的变化是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_82d2fe5a3506f738' AND q_id<>'art_hubei_hg_v1_geo_p01_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q08_r1', 'geo', '地理要素与采分默写', '图表研读地租曲线图的判读 · 要点1', '地租竞价受交通________与市场需求共同影响。', '地租竞价受交通通达度与市场需求共同影响。', '题目坐标：第1套第8题，第1节 乡村和城镇空间结构 P24。', '基础', 75, 'senior_geo_c11_i7', 'art_hubei_hg_v1_geo_p01_q08', 'art_hubei_hg_v1', '3c6ddeb2b38c0e16e0b647b0dd83b16c3c7ee3c99235d1c44f1395ac4b6581e9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c11_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_82d2fe5a3506f738')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3c6ddeb2b38c0e16e0b647b0dd83b16c3c7ee3c99235d1c44f1395ac4b6581e9' AND item_id<>'art_hubei_hg_v1_geo_p01_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q08_r2', 'geo', '地理要素与采分默写', '图表研读地租曲线图的判读 · 要点2', '与楼层数量相比，站口关闭后可能先调整的是________。', '与楼层数量相比，站口关闭后可能先调整的是租金承受力。', '题目坐标：第1套第8题，第1节 乡村和城镇空间结构 P24。', '基础', 75, 'senior_geo_c11_i7', 'art_hubei_hg_v1_geo_p01_q08', 'art_hubei_hg_v1', '6f2b1f1a355b7bec12b1e3b78c258d3f4dbc92ff60bf7140945d1bea9cffddba'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c11_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_82d2fe5a3506f738')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6f2b1f1a355b7bec12b1e3b78c258d3f4dbc92ff60bf7140945d1bea9cffddba' AND item_id<>'art_hubei_hg_v1_geo_p01_q08_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q09', 'senior', 'geo', 'senior_geo_c12_i16', '中等', '选择', '某城市规划对商业网点做对照试验。甲点位于地铁换乘站出口，300米内有三座写字楼；乙点位于货运园边缘，地租低但公共交通较稀；丙点紧邻社区学校，晚间周末家庭客流稳定。三点面积与可办理的经营项目相同。
若商家改为网上接单，产品耐储运，配送范围覆盖全城，选择乙点作前置分拨中心的主要理由是？', '["A. 办公职工减少会令仓库必须靠学校","B. 在乙点可以让货物运输完全不受距离影响","C. 低租金和货运网络能支持仓配，前台客流权重下降","D. 把配送改为全城后地租从此无关紧要"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：某城市规划对商业网点做对照试验。甲点位于地铁换乘站出口，300米内有三座写字楼；乙点位于货运园边缘，地租低但公共交通较稀；丙点紧邻社区学校，晚间周末家庭客流稳定。三点面积与可办理的经营项目相同。
若商家改为网上接单，产品耐储运，配送范围覆盖全城，选择乙点作前置分拨中心的主要理由是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
线上接单替代部分线下交易 → 分拨功能依赖物流而非过站顾客 → 货运园区低租金适配。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。在线下单把展示和交易环节移走，配送便利与运营空间成为关键。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜学校并不是全城网站订单的仓储区位条件。
B项｜尺度错判｜网购分离交易地点不意味着物流时间和运费为零。
C项｜正确依据｜在线下单把展示和交易环节移走，配送便利与运营空间成为关键。
D项｜条件忽略｜仓储面积大，地租往往会成为成本权衡的一部分。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第3节 服务业区位因素及其变化 · P71 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节服务业区位因素及其变化】拓展1 服务业的发展变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。在线下单把展示和交易环节移走，配送便利与运营空间成为关键。
线上零售可将交易地点与________地点分开。｜参考：仓储配送
耐储货品作全城分拨时，应同时比较地租与________成本。｜参考：运输

【相关知识点】
专题12 产业区位因素 · 【第三节服务业区位因素及其变化】拓展1 服务业的发展变化。复盘可沿「线上接单替代部分线下交易」回到题干，比对其是否支持「货运园区低租金适配」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_7ef889beb2235c5e', '某城市规划对商业网点做对照试验甲点位于地铁换乘站出口#米内有三座写字楼乙点位于货运园边缘地租低但公共交通较稀丙点紧邻社区学校晚间周末家庭客流稳定三点面积与可办理的经营项目相同若商家改为网上接单产品耐储运配送范围覆盖全城选择乙点作前置分拨中心的主要理由是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7ef889beb2235c5e' AND q_id<>'art_hubei_hg_v1_geo_p01_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q09_r1', 'geo', '地理要素与采分默写', '拓展1 服务业的发展变化 · 要点1', '线上零售可将交易地点与________地点分开。', '线上零售可将交易地点与仓储配送地点分开。', '题目坐标：第1套第9题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i16', 'art_hubei_hg_v1_geo_p01_q09', 'art_hubei_hg_v1', '0d13151878c76a2ddd93b21b7f08f88b51a89f3397d0b85df30f3924b3c3c9b5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i16' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_7ef889beb2235c5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0d13151878c76a2ddd93b21b7f08f88b51a89f3397d0b85df30f3924b3c3c9b5' AND item_id<>'art_hubei_hg_v1_geo_p01_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q09_r2', 'geo', '地理要素与采分默写', '拓展1 服务业的发展变化 · 要点2', '耐储货品作全城分拨时，应同时比较地租与________成本。', '耐储货品作全城分拨时，应同时比较地租与运输成本。', '题目坐标：第1套第9题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i16', 'art_hubei_hg_v1_geo_p01_q09', 'art_hubei_hg_v1', 'db07950c89e591692e5b32b9a8bb5c033c570fb8cde4e4de73fa7926fda3b136'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i16' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_7ef889beb2235c5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='db07950c89e591692e5b32b9a8bb5c033c570fb8cde4e4de73fa7926fda3b136' AND item_id<>'art_hubei_hg_v1_geo_p01_q09_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q10', 'senior', 'geo', 'senior_geo_c12_i3', '基础', '选择', '鄂西某偏远河谷秋末日温变化大，试种草莓示范片用薄膜棚提前上市。村路拓宽，清晨采摘后的草莓可在两小时内送进冷链集配站。相较于无棚无冷链的地块，上市提前但本村采摘工价未明显变化。
试种片上市较早而采摘工价相近，其最直接的原因是？', '["A. 道路拓宽直接提高果树遗传早熟性","B. 冷藏使果实在地里更早成熟","C. 谷地劳动力价格降低使花期提前","D. 设施调节小气候，延长适宜生长期并提前成熟"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：鄂西某偏远河谷秋末日温变化大，试种草莓示范片用薄膜棚提前上市。村路拓宽，清晨采摘后的草莓可在两小时内送进冷链集配站。相较于无棚无冷链的地块，上市提前但本村采摘工价未明显变化。
试种片上市较早而采摘工价相近，其最直接的原因是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
设施棚阻隔部分辐射散热 → 生长期热量条件改善 → 成熟及上市提前。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。对照最主要的生产差异来自薄膜棚，而价格相同排除了工资影响。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜运输改变销售半径，不会直接改变植株的遗传性状。
B项｜尺度错判｜冷链作用在采收后，不决定田间生长阶段。
C项｜条件忽略｜题干说明工价并未明显变化，且工价不直接决定物候。
D项｜正确依据｜对照最主要的生产差异来自薄膜棚，而价格相同排除了工资影响。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第1节 农业区位因素及其变化 · P54 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「农业区位因素的变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。对照最主要的生产差异来自薄膜棚，而价格相同排除了工资影响。
设施农业以调节________改善露天生产条件。｜参考：小气候
上市提前首先应区分田间物候改变与采后________变化。｜参考：流通方式

【相关知识点】
专题12 产业区位因素 · 知识2 农业区位因素的变化。复盘可沿「设施棚阻隔部分辐射散热」回到题干，比对其是否支持「成熟及上市提前」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_aba02253babd8161', '鄂西某偏远河谷秋末日温变化大试种草莓示范片用薄膜棚提前上市村路拓宽清晨采摘后的草莓可在两小时内送进冷链集配站相较于无棚无冷链的地块上市提前但本村采摘工价未明显变化试种片上市较早而采摘工价相近其最直接的原因是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_aba02253babd8161' AND q_id<>'art_hubei_hg_v1_geo_p01_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q10_r1', 'geo', '地理要素与采分默写', '知识2 农业区位因素的变化 · 要点1', '设施农业以调节________改善露天生产条件。', '设施农业以调节小气候改善露天生产条件。', '题目坐标：第1套第10题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i3', 'art_hubei_hg_v1_geo_p01_q10', 'art_hubei_hg_v1', '6e349678e3423cbe2fb1f200147167f923458d6af2b74eba5a245f5f9b6552bb'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_aba02253babd8161')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6e349678e3423cbe2fb1f200147167f923458d6af2b74eba5a245f5f9b6552bb' AND item_id<>'art_hubei_hg_v1_geo_p01_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q10_r2', 'geo', '地理要素与采分默写', '知识2 农业区位因素的变化 · 要点2', '上市提前首先应区分田间物候改变与采后________变化。', '上市提前首先应区分田间物候改变与采后流通方式变化。', '题目坐标：第1套第10题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i3', 'art_hubei_hg_v1_geo_p01_q10', 'art_hubei_hg_v1', '63f832fbbd2261e67521a0281ffcac46b60d592c5f725c07c6c0beb17715147f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_aba02253babd8161')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='63f832fbbd2261e67521a0281ffcac46b60d592c5f725c07c6c0beb17715147f' AND item_id<>'art_hubei_hg_v1_geo_p01_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q11', 'senior', 'geo', 'senior_geo_c12_i5', '基础', '选择', '鄂西某偏远河谷秋末日温变化大，试种草莓示范片用薄膜棚提前上市。村路拓宽，清晨采摘后的草莓可在两小时内送进冷链集配站。相较于无棚无冷链的地块，上市提前但本村采摘工价未明显变化。
示范片计划把草莓销往更远城市，最需同时保障什么？', '["A. 预冷和全程控温及稳定的快速运输","B. 提高配送车辆载重，完全忽略周转用时","C. 改用低频长途散装运输","D. 只增加采摘人员供给，无需调整配送"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：鄂西某偏远河谷秋末日温变化大，试种草莓示范片用薄膜棚提前上市。村路拓宽，清晨采摘后的草莓可在两小时内送进冷链集配站。相较于无棚无冷链的地块，上市提前但本村采摘工价未明显变化。
示范片计划把草莓销往更远城市，最需同时保障什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
草莓采后易失水腐损 → 预冷和冷链保持品质 → 可达市场半径扩展。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。草莓易损易腐；缩短时间并控制温度能共同减少损耗。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜草莓易损易腐；缩短时间并控制温度能共同减少损耗。
B项｜因果倒置｜放大单车载重不能补偿易腐品长时间暴露。
C项｜尺度错判｜长等待和多挤压会加剧浆果损耗。
D项｜条件忽略｜采摘工不能替代流通环节的保鲜条件。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第1节 农业区位因素及其变化 · P54 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「农业区位因素的分析方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。草莓易损易腐；缩短时间并控制温度能共同减少损耗。
易腐鲜果拓展市场的运输条件包括时效和________。｜参考：保鲜温度
判断农业区位变化题，常把生产条件与________条件分开列出。｜参考：市场流通

【相关知识点】
专题12 产业区位因素 · 拓展2 农业区位因素的分析方法。复盘可沿「草莓采后易失水腐损」回到题干，比对其是否支持「可达市场半径扩展」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_7a233653a9870fcd', '鄂西某偏远河谷秋末日温变化大试种草莓示范片用薄膜棚提前上市村路拓宽清晨采摘后的草莓可在两小时内送进冷链集配站相较于无棚无冷链的地块上市提前但本村采摘工价未明显变化示范片计划把草莓销往更远城市最需同时保障什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7a233653a9870fcd' AND q_id<>'art_hubei_hg_v1_geo_p01_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q11_r1', 'geo', '地理要素与采分默写', '拓展2 农业区位因素的分析方法 · 要点1', '易腐鲜果拓展市场的运输条件包括时效和________。', '易腐鲜果拓展市场的运输条件包括时效和保鲜温度。', '题目坐标：第1套第11题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i5', 'art_hubei_hg_v1_geo_p01_q11', 'art_hubei_hg_v1', '1c256a581f99a867af2e995c559362307e1c3c553c4245b005d9d42cbfca4619'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_7a233653a9870fcd')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1c256a581f99a867af2e995c559362307e1c3c553c4245b005d9d42cbfca4619' AND item_id<>'art_hubei_hg_v1_geo_p01_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q11_r2', 'geo', '地理要素与采分默写', '拓展2 农业区位因素的分析方法 · 要点2', '判断农业区位变化题，常把生产条件与________条件分开列出。', '判断农业区位变化题，常把生产条件与市场流通条件分开列出。', '题目坐标：第1套第11题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i5', 'art_hubei_hg_v1_geo_p01_q11', 'art_hubei_hg_v1', '7f3974bc3b6ad8fd1c23737099d4b540df026bc0938f02b14702e5195b00b1db'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_7a233653a9870fcd')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7f3974bc3b6ad8fd1c23737099d4b540df026bc0938f02b14702e5195b00b1db' AND item_id<>'art_hubei_hg_v1_geo_p01_q11_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q12', 'senior', 'geo', 'senior_geo_c5_i8', '中等', '选择', '鄂西某偏远河谷秋末日温变化大，试种草莓示范片用薄膜棚提前上市。村路拓宽，清晨采摘后的草莓可在两小时内送进冷链集配站。相较于无棚无冷链的地块，上市提前但本村采摘工价未明显变化。
寒夜若棚内采取保温帘、减少缝隙并且暂停开窗，对防霜的最主要作用是？', '["A. 增强夜间太阳短波入射","B. 促进棚内暖空气向外交换","C. 减弱夜间热量散失，使近地与棚内空气降温变慢","D. 必须靠增加高空平流层温度"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的大气」所考的过程或区域联系。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：鄂西某偏远河谷秋末日温变化大，试种草莓示范片用薄膜棚提前上市。村路拓宽，清晨采摘后的草莓可在两小时内送进冷链集配站。相较于无棚无冷链的地块，上市提前但本村采摘工价未明显变化。
寒夜若棚内采取保温帘、减少缝隙并且暂停开窗，对防霜的最主要作用是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
夜间棚膜和地面向外失热 → 帘与封闭减少散热 → 棚内温度不易降到结霜阈值。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。覆盖和密闭能减少辐射及对流失热，有利于减少霜冻。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜夜间没有足以提供这项供热的太阳辐射。
B项｜尺度错判｜对流带走热量，方向与防霜目的相悖。
C项｜正确依据｜覆盖和密闭能减少辐射及对流失热，有利于减少霜冻。
D项｜条件忽略｜棚温改良发生在近地小环境，无需改变高空大气。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第2节 大气受热过程和大气运动 · P34 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节大气受热过程和大气运动】拓展1 大气热力作用在农业生产中的应用——农田覆盖技术」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。覆盖和密闭能减少辐射及对流失热，有利于减少霜冻。
田间防霜覆盖的直接思路是减少夜间________。｜参考：热量散失
开缝让暖空气外泄，所加强的主要热交换形式之一为________。｜参考：对流

【相关知识点】
专题05 地球上的大气 · 【第二节大气受热过程和大气运动】拓展1 大气热力作用在农业生产中的应用——农田覆盖技术。复盘可沿「夜间棚膜和地面向外失热」回到题干，比对其是否支持「棚内温度不易降到结霜阈值」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_fcd906d71e31298d', '鄂西某偏远河谷秋末日温变化大试种草莓示范片用薄膜棚提前上市村路拓宽清晨采摘后的草莓可在两小时内送进冷链集配站相较于无棚无冷链的地块上市提前但本村采摘工价未明显变化寒夜若棚内采取保温帘减少缝隙并且暂停开窗对防霜的最主要作用是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_fcd906d71e31298d' AND q_id<>'art_hubei_hg_v1_geo_p01_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q12_r1', 'geo', '地理要素与采分默写', '拓展1 大气热力作用在农业生产中的应用——农田覆盖技术 · 要点1', '田间防霜覆盖的直接思路是减少夜间________。', '田间防霜覆盖的直接思路是减少夜间热量散失。', '题目坐标：第1套第12题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i8', 'art_hubei_hg_v1_geo_p01_q12', 'art_hubei_hg_v1', 'e7ff4ad37131f8f9d8433ef3d43e7113dea8995ea35f1f3500050752f1db4fe1'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_fcd906d71e31298d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e7ff4ad37131f8f9d8433ef3d43e7113dea8995ea35f1f3500050752f1db4fe1' AND item_id<>'art_hubei_hg_v1_geo_p01_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q12_r2', 'geo', '地理要素与采分默写', '拓展1 大气热力作用在农业生产中的应用——农田覆盖技术 · 要点2', '开缝让暖空气外泄，所加强的主要热交换形式之一为________。', '开缝让暖空气外泄，所加强的主要热交换形式之一为对流。', '题目坐标：第1套第12题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i8', 'art_hubei_hg_v1_geo_p01_q12', 'art_hubei_hg_v1', '8dfff8bc7cddaf0f2ef00c5ec9c436a1c7f0b77f3054c45d3c9663ac5802032d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_fcd906d71e31298d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8dfff8bc7cddaf0f2ef00c5ec9c436a1c7f0b77f3054c45d3c9663ac5802032d' AND item_id<>'art_hubei_hg_v1_geo_p01_q12_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q12_svg', 'senior', 'geo', 'senior_geo_c5_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第12题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">夜间棚膜和地面向外失</text><text x="36" y="131">热</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">帘与封闭减少散热</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">棚内温度不易降到结霜</text><text x="418" y="131">阈值</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q12' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q12_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q13', 'senior', 'geo', 'senior_geo_c25_i9', '基础', '选择', '某省工业运行记录表明，冬季晚高峰用电需求大，而风电白天出力波动较大。电网增建储能站并把来自两条方向不同的输电通道接入同一区域。煤电机组同时保留应急调峰能力。
多一条异向输电通道对能源安全最直接的贡献是？', '["A. 使工业需求消失","B. 确保所有电价从此相同","C. 使一次能源的储量自动增加","D. 降低单一输入中断引起系统供能骤降的风险"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：某省工业运行记录表明，冬季晚高峰用电需求大，而风电白天出力波动较大。电网增建储能站并把来自两条方向不同的输电通道接入同一区域。煤电机组同时保留应急调峰能力。
多一条异向输电通道对能源安全最直接的贡献是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
输电来源通道分散 → 单一链路故障影响分散 → 区域供能韧性提升。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。两路独立通道提高备用能力，一路受阻时仍有替代路径。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜新增输电供给不消除已存在的用电需求。
B项｜尺度错判｜供电结构稳定不必然消除市场、时段和输配差价。
C项｜条件忽略｜通道改变可达供给，不增加煤或油等储量。
D项｜正确依据｜两路独立通道提高备用能力，一路受阻时仍有替代路径。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第2节 中国的能源安全 · P29 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节中国的能源安全】拓展1 我国能源安全与国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。两路独立通道提高备用能力，一路受阻时仍有替代路径。
供应保障常用框架之一是增加________多样性。｜参考：输送来源和通道
线路建设改变电力可达性，不等同于增加________储量。｜参考：一次能源

【相关知识点】
专题25 资源安全与国家安全 · 【第二节中国的能源安全】拓展1 我国能源安全与国家安全。复盘可沿「输电来源通道分散」回到题干，比对其是否支持「区域供能韧性提升」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_b600bd1626ea2a5e', '某省工业运行记录表明冬季晚高峰用电需求大而风电白天出力波动较大电网增建储能站并把来自两条方向不同的输电通道接入同一区域煤电机组同时保留应急调峰能力多一条异向输电通道对能源安全最直接的贡献是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_b600bd1626ea2a5e' AND q_id<>'art_hubei_hg_v1_geo_p01_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q13_r1', 'geo', '地理要素与采分默写', '拓展1 我国能源安全与国家安全 · 要点1', '供应保障常用框架之一是增加________多样性。', '供应保障常用框架之一是增加输送来源和通道多样性。', '题目坐标：第1套第13题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i9', 'art_hubei_hg_v1_geo_p01_q13', 'art_hubei_hg_v1', 'c1891814325e4a4b9c69606f7751874b2199c65cf04e026d091abd1ce81724ea'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_b600bd1626ea2a5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c1891814325e4a4b9c69606f7751874b2199c65cf04e026d091abd1ce81724ea' AND item_id<>'art_hubei_hg_v1_geo_p01_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q13_r2', 'geo', '地理要素与采分默写', '拓展1 我国能源安全与国家安全 · 要点2', '线路建设改变电力可达性，不等同于增加________储量。', '线路建设改变电力可达性，不等同于增加一次能源储量。', '题目坐标：第1套第13题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i9', 'art_hubei_hg_v1_geo_p01_q13', 'art_hubei_hg_v1', 'a66ba7e0e3aa8da3598ea902c6f65df2f42f4a67ddc5c41e8a49081fde86afed'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_b600bd1626ea2a5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a66ba7e0e3aa8da3598ea902c6f65df2f42f4a67ddc5c41e8a49081fde86afed' AND item_id<>'art_hubei_hg_v1_geo_p01_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q14', 'senior', 'geo', 'senior_geo_c25_i10', '基础', '选择', '某省工业运行记录表明，冬季晚高峰用电需求大，而风电白天出力波动较大。电网增建储能站并把来自两条方向不同的输电通道接入同一区域。煤电机组同时保留应急调峰能力。
储能站在白天有富余风电时充电、晚峰放电，作用是？', '["A. 转移电量供应时段以削峰填谷","B. 提高白天风速使风电更稳定","C. 使电能储放无任何损失","D. 让储能站成为不依赖来源的发电资源"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：某省工业运行记录表明，冬季晚高峰用电需求大，而风电白天出力波动较大。电网增建储能站并把来自两条方向不同的输电通道接入同一区域。煤电机组同时保留应急调峰能力。
储能站在白天有富余风电时充电、晚峰放电，作用是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
风电白天有富余 → 储能吸收并延迟释放 → 晚峰增加可供电量。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。将富余时段的电能转移到需求高峰使用，缓解供需不同步。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜将富余时段的电能转移到需求高峰使用，缓解供需不同步。
B项｜因果倒置｜储能改变电能时间配置，不改变当地风速。
C项｜尺度错判｜储放电存在效率和容量限制。
D项｜条件忽略｜储能站需要已有能源发出的电能进行充电。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第2节 中国的能源安全 · P29 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节中国的能源安全】拓展2 我国新能源开发及能源安全保障」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。将富余时段的电能转移到需求高峰使用，缓解供需不同步。
储能对白天富余电力和晚间高峰发挥________作用。｜参考：削峰填谷
使用储能判断供电能力时，除装机外还要考虑容量和________。｜参考：放电时长

【相关知识点】
专题25 资源安全与国家安全 · 【第二节中国的能源安全】拓展2 我国新能源开发及能源安全保障。复盘可沿「风电白天有富余」回到题干，比对其是否支持「晚峰增加可供电量」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_e03e29aacca8be32', '某省工业运行记录表明冬季晚高峰用电需求大而风电白天出力波动较大电网增建储能站并把来自两条方向不同的输电通道接入同一区域煤电机组同时保留应急调峰能力储能站在白天有富余风电时充电晚峰放电作用是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e03e29aacca8be32' AND q_id<>'art_hubei_hg_v1_geo_p01_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q14_r1', 'geo', '地理要素与采分默写', '拓展2 我国新能源开发及能源安全保障 · 要点1', '储能对白天富余电力和晚间高峰发挥________作用。', '储能对白天富余电力和晚间高峰发挥削峰填谷作用。', '题目坐标：第1套第14题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i10', 'art_hubei_hg_v1_geo_p01_q14', 'art_hubei_hg_v1', '3503f52f6e3ed1d9c23faf0a5694877734e36338d38cc58eee8f54559c308c33'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_e03e29aacca8be32')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3503f52f6e3ed1d9c23faf0a5694877734e36338d38cc58eee8f54559c308c33' AND item_id<>'art_hubei_hg_v1_geo_p01_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q14_r2', 'geo', '地理要素与采分默写', '拓展2 我国新能源开发及能源安全保障 · 要点2', '使用储能判断供电能力时，除装机外还要考虑容量和________。', '使用储能判断供电能力时，除装机外还要考虑容量和放电时长。', '题目坐标：第1套第14题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i10', 'art_hubei_hg_v1_geo_p01_q14', 'art_hubei_hg_v1', '13d995ab4bdcc7ed21f22079d95ee78655c28b378e4b6341ebfd8d6e486e0195'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_e03e29aacca8be32')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='13d995ab4bdcc7ed21f22079d95ee78655c28b378e4b6341ebfd8d6e486e0195' AND item_id<>'art_hubei_hg_v1_geo_p01_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q15', 'senior', 'geo', 'senior_geo_c27_i5', '中等', '选择', '某省工业运行记录表明，冬季晚高峰用电需求大，而风电白天出力波动较大。电网增建储能站并把来自两条方向不同的输电通道接入同一区域。煤电机组同时保留应急调峰能力。
保留应急煤电，同时发展清洁能源和储能，最符合怎样的能源政策？', '["A. 停止所有跨区联络以追求完全自给","B. 推动能源转型并保留必要的兜底调节能力","C. 只按某一时点的风电峰值规划全年","D. 因保留煤电就必须停止可再生项目"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「保障国家安全的资源、环境战略与行动」所考的过程或区域联系。 采取资源与环境战略时，同时考虑近期可实施性和长期恢复。措施宜明确空间单元及其管理对象，避免仅用不具操作对象的泛化口号。

【图文信息解码（审题破局点）】
材料与设问：某省工业运行记录表明，冬季晚高峰用电需求大，而风电白天出力波动较大。电网增建储能站并把来自两条方向不同的输电通道接入同一区域。煤电机组同时保留应急调峰能力。
保留应急煤电，同时发展清洁能源和储能，最符合怎样的能源政策？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
能源体系低碳调整 → 处理可再生波动并建立调峰 → 兼顾转型和供应安全。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。兼顾电力可靠性、不同能源的波动性和低碳方向。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜本题已有异向通道且其分担风险，自给不是唯一选择。
B项｜正确依据｜兼顾电力可靠性、不同能源的波动性和低碳方向。
C项｜尺度错判｜瞬时峰值不能代表连续供电能力。
D项｜条件忽略｜调峰保供与可再生扩展可同时存在。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第4章 保障国家安全的资源、环境战略与行动 · 第2节 国家战略与政策 · P99 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节国家战略与政策】知识1 保障资源领域国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。兼顾电力可靠性、不同能源的波动性和低碳方向。
能源转型既看能源结构，也应考虑连续________能力。｜参考：供电保障
短时出力与持续可供保障不能简单________。｜参考：等同

【相关知识点】
专题27 保障国家安全的资源、环境战略与行动 · 【第二节国家战略与政策】知识1 保障资源领域国家安全。复盘可沿「能源体系低碳调整」回到题干，比对其是否支持「兼顾转型和供应安全」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_908b662ceba40ca4', '某省工业运行记录表明冬季晚高峰用电需求大而风电白天出力波动较大电网增建储能站并把来自两条方向不同的输电通道接入同一区域煤电机组同时保留应急调峰能力保留应急煤电同时发展清洁能源和储能最符合怎样的能源政策'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_908b662ceba40ca4' AND q_id<>'art_hubei_hg_v1_geo_p01_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q15_r1', 'geo', '地理要素与采分默写', '知识1 保障资源领域国家安全 · 要点1', '能源转型既看能源结构，也应考虑连续________能力。', '能源转型既看能源结构，也应考虑连续供电保障能力。', '题目坐标：第1套第15题，第2节 国家战略与政策 P99。', '基础', 75, 'senior_geo_c27_i5', 'art_hubei_hg_v1_geo_p01_q15', 'art_hubei_hg_v1', '54da01ca12e3f3e20dd2e760bed40c718fcaae8b33b572e20fffff4f8f433d6b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_908b662ceba40ca4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='54da01ca12e3f3e20dd2e760bed40c718fcaae8b33b572e20fffff4f8f433d6b' AND item_id<>'art_hubei_hg_v1_geo_p01_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q15_r2', 'geo', '地理要素与采分默写', '知识1 保障资源领域国家安全 · 要点2', '短时出力与持续可供保障不能简单________。', '短时出力与持续可供保障不能简单等同。', '题目坐标：第1套第15题，第2节 国家战略与政策 P99。', '基础', 75, 'senior_geo_c27_i5', 'art_hubei_hg_v1_geo_p01_q15', 'art_hubei_hg_v1', 'bed861f679f50662617fd5765de52b214b67df6bbff0eb56e95aca969802def1'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_908b662ceba40ca4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='bed861f679f50662617fd5765de52b214b67df6bbff0eb56e95aca969802def1' AND item_id<>'art_hubei_hg_v1_geo_p01_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q16', 'senior', 'geo', 'senior_geo_c5_i6', '中等', '解答', '沿海港区在晴朗、背景风弱的夏日出现局地海陆风。
教学模拟记录：14时陆面31℃、海面25℃；2时陆面22℃、海面25℃。海岸近地面有海风观测塔，港内泊车区为深色硬化地，东侧有学校。
（1）写出14时陆、海近地面的相对气压和海岸近地面风向，解释升降气流。（6分）
（2）解释2时风向是否反转，从材料数据说明原因并写出补偿气流。（6分）
（3）为学校减少港区污染暴露提出三项具体做法。（6分）', '[]', '（1）14时陆面较暖，受热空气上升，海面相对冷却的空气下沉【2分】；相对于同一高度的海面一侧，陆面近地面形成相对低压【2分】；近地面空气从相对高压的海面吹向相对低压的陆地【2分】
（2）夜间陆地降温较快，陆地比海面冷【2分】；夜间陆侧近地面相对较高压，近地面由陆吹向海【2分】；夜间上空由较暖的海侧流向陆侧，闭合局地环流【2分】
（3）按小时监测局地风向和污染物，遇海风将排放吹向学校的时段启动预警【2分】；减少泊车车辆怠速并推广低排放车辆，降低近地面排放【2分】；把排气口及高排放作业移离学校，受影响时段调整学校室外活动【2分】', '【区域定位与空间尺度】
沿海港区在晴朗、背景风弱的夏日出现局地海陆风。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：沿海港区在晴朗、背景风弱的夏日出现局地海陆风。
教学模拟记录：14时陆面31℃、海面25℃；2时陆面22℃、海面25℃。海岸近地面有海风观测塔，港内泊车区为深色硬化地，东侧有学校。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
晴朗背景风弱时陆面比海面升温快 → 陆侧上升并形成相对低压，海侧近地面空气流向陆侧 → 白天形成海风，夜间海陆温差逆转后近地面风向可反转。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。晴朗背景风弱时陆面比海面升温快 → 陆侧上升并形成相对低压，海侧近地面空气流向陆侧 → 白天形成海风，夜间海陆温差逆转后近地面风向可反转

【评分细则拆解与踩点诊断】
第1问【6分】 写出14时陆、海近地面的相对气压和海岸近地面风向，解释升降气流。
陆面31℃、海面25℃ → 热力差异 → 14时陆面较暖，受热空气上升，海面相对冷却的空气下沉【2分】
海岸近地面 → 近地面气压梯度 → 相对于同一高度的海面一侧，陆面近地面形成相对低压【2分】
14时 → 海风 → 近地面空气从相对高压的海面吹向相对低压的陆地【2分】
第2问【6分】 解释2时风向是否反转，从材料数据说明原因并写出补偿气流。
2时陆面22℃、海面25℃ → 夜间热力反差 → 夜间陆地降温较快，陆地比海面冷【2分】
2时 → 陆风 → 夜间陆侧近地面相对较高压，近地面由陆吹向海【2分】
海陆风 → 高空补偿流 → 夜间上空由较暖的海侧流向陆侧，闭合局地环流【2分】
第3问【6分】 为学校减少港区污染暴露提出三项具体做法。
海风观测塔 → 气象监测 → 按小时监测局地风向和污染物，遇海风将排放吹向学校的时段启动预警【2分】
港内泊车区 → 源头治理 → 减少泊车车辆怠速并推广低排放车辆，降低近地面排放【2分】
东侧有学校 → 暴露防护 → 把排气口及高排放作业移离学校，受影响时段调整学校室外活动【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第2节 大气受热过程和大气运动 · P34 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节大气受热过程和大气运动】知识3 大气热力环流」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。晴朗背景风弱时陆面比海面升温快 → 陆侧上升并形成相对低压，海侧近地面空气流向陆侧 → 白天形成海风，夜间海陆温差逆转后近地面风向可反转
第1问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
白天从海洋吹到陆地的局地风称________｜参考：海风
热力环流中近地面空气从相对高压流向相对________｜参考：低压

【相关知识点】
专题05 地球上的大气 · 【第二节大气受热过程和大气运动】知识3 大气热力环流。复盘可沿「晴朗背景风弱时陆面比海面升温快」回到题干，比对其是否支持「白天形成海风，夜间海陆温差逆转后近地面风向可反转」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_30495ba6a4100510', '沿海港区在晴朗背景风弱的夏日出现局地海陆风教学模拟记录#时陆面#℃海面#℃#时陆面#℃海面#℃海岸近地面有海风观测塔港内泊车区为深色硬化地东侧有学校#写出#时陆海近地面的相对气压和海岸近地面风向解释升降气流#分#解释#时风向是否反转从材料数据说明原因并写出补偿气流#分#为学校减少港区污染暴露提出三项具体做法#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_30495ba6a4100510' AND q_id<>'art_hubei_hg_v1_geo_p01_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q16_r1', 'geo', '地理要素与采分默写', '知识3 大气热力环流 · 要点1', '白天从海洋吹到陆地的局地风称________', '白天从海洋吹到陆地的局地风称海风', '题目坐标：第1套第16题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i6', 'art_hubei_hg_v1_geo_p01_q16', 'art_hubei_hg_v1', '31e68d07896000b30ff21d79418a9238c20d6794e384e8c6934b3fe80d9e895e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_30495ba6a4100510')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='31e68d07896000b30ff21d79418a9238c20d6794e384e8c6934b3fe80d9e895e' AND item_id<>'art_hubei_hg_v1_geo_p01_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q16_r2', 'geo', '地理要素与采分默写', '知识3 大气热力环流 · 要点2', '热力环流中近地面空气从相对高压流向相对________', '热力环流中近地面空气从相对高压流向相对低压', '题目坐标：第1套第16题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i6', 'art_hubei_hg_v1_geo_p01_q16', 'art_hubei_hg_v1', '2afc49d1708e57e166cf2651f1f55467cbbd9e49a67d2bca63e0f46d4e9805e2'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_30495ba6a4100510')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2afc49d1708e57e166cf2651f1f55467cbbd9e49a67d2bca63e0f46d4e9805e2' AND item_id<>'art_hubei_hg_v1_geo_p01_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p01_q16_svg', 'senior', 'geo', 'senior_geo_c5_i6', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第01套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="14时弱背景风下的海风环流剖面">
  <title>14时弱背景风下的海风环流剖面</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><rect x="23" y="173" width="277" height="37" fill="#d8edf7"/><rect x="300" y="173" width="277" height="37" fill="#ead8b6"/>
     <path d="M119 149H460" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M490 144V58" fill="none" stroke="#ae472c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#warmArrow)"/><path d="M471 43H117" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M101 54V130" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/>
     <text x="194" y="33" fill="#183b4b">高空补偿气流由陆侧回到海侧</text><text x="204" y="140" fill="#183b4b">海风：近地面由海向陆</text>
     <text x="50" y="100" fill="#183b4b">下沉</text><text x="502" y="98" fill="#ae472c">上升</text><text x="67" y="197" fill="#183b4b">海面 25℃｜近地面较高气压</text><text x="330" y="197" fill="#183b4b">陆面 31℃｜近地面较低气压</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第01套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p01_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q17', 'senior', 'geo', 'senior_geo_c12_i3', '中等', '解答', '湖北山区高海拔山地在夏季生产冷凉蔬菜。
教学模拟对照：高处夏季均温较河谷低6℃，坡地亩产相对较低。过去汽车搬运到城市市场需12小时，现在合作社真空预冷、冷藏车和预购平台把送达时间减至6小时。
（1）评价高处蔬菜种植的自然条件。（6分）
（2）说明现代技术和组织如何改变农业区位。（6分）
（3）从生态、经营和市场三个角度提出可持续做法。（6分）', '[]', '（1）高处夏季较凉，满足冷凉蔬菜温度需求，可在低地高温期供货【2分】；坡面耕地分散且机械作业困难，整地修路可能增加水土流失【2分】；单位土地面积产出有限，应通过产品品质或错峰销售增加收益【2分】
（2）快速降温抑制呼吸，延长保鲜期【2分】；低温运输和送达提速降低损耗，扩大可供市场半径【2分】；订单信息降低供销错配，合作社整合集货并提高批量议价能力【2分】
（3）沿等高线组织耕作并保留草带，减小坡面侵蚀【2分】；按统一质量标准分级、集货、预冷，降低单户运营成本【2分】；依订单错季排产，并拓展多个城市渠道分散市场风险【2分】', '【区域定位与空间尺度】
湖北山区高海拔山地在夏季生产冷凉蔬菜。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：湖北山区高海拔山地在夏季生产冷凉蔬菜。
教学模拟对照：高处夏季均温较河谷低6℃，坡地亩产相对较低。过去汽车搬运到城市市场需12小时，现在合作社真空预冷、冷藏车和预购平台把送达时间减至6小时。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
高海拔山区夏季冷凉，坡地机械化受限 → 错峰种植结合预冷、冷藏运输和合作社集中组织 → 延长保鲜、扩大市场半径，坡耕需同步防止侵蚀。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。高海拔山区夏季冷凉，坡地机械化受限 → 错峰种植结合预冷、冷藏运输和合作社集中组织 → 延长保鲜、扩大市场半径，坡耕需同步防止侵蚀

【评分细则拆解与踩点诊断】
第1问【6分】 评价高处蔬菜种植的自然条件。
低6℃ → 温度优势 → 高处夏季较凉，满足冷凉蔬菜温度需求，可在低地高温期供货【2分】
坡地 → 地形约束 → 坡面耕地分散且机械作业困难，整地修路可能增加水土流失【2分】
亩产相对较低 → 产量局限 → 单位土地面积产出有限，应通过产品品质或错峰销售增加收益【2分】
第2问【6分】 说明现代技术和组织如何改变农业区位。
真空预冷 → 采后处理 → 快速降温抑制呼吸，延长保鲜期【2分】
冷藏车 → 运输区位改善 → 低温运输和送达提速降低损耗，扩大可供市场半径【2分】
预购平台 → 市场信息与组织 → 订单信息降低供销错配，合作社整合集货并提高批量议价能力【2分】
第3问【6分】 从生态、经营和市场三个角度提出可持续做法。
坡地 → 水土保持 → 沿等高线组织耕作并保留草带，减小坡面侵蚀【2分】
合作社 → 组织销售 → 按统一质量标准分级、集货、预冷，降低单户运营成本【2分】
预购平台 → 产销衔接 → 依订单错季排产，并拓展多个城市渠道分散市场风险【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第1节 农业区位因素及其变化 · P54 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「农业区位因素的变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。高海拔山区夏季冷凉，坡地机械化受限 → 错峰种植结合预冷、冷藏运输和合作社集中组织 → 延长保鲜、扩大市场半径，坡耕需同步防止侵蚀
第1问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
第2问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
缩短采后降温用以减少呼吸消耗的操作称________｜参考：预冷
错峰蔬菜市场扩大有赖于运输时效与________条件改善｜参考：冷链

【相关知识点】
专题12 产业区位因素 · 知识2 农业区位因素的变化。复盘可沿「高海拔山区夏季冷凉，坡地机械化受限」回到题干，比对其是否支持「延长保鲜、扩大市场半径，坡耕需同步防止侵蚀」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_b14965cdd94ea8f5', '湖北山区高海拔山地在夏季生产冷凉蔬菜教学模拟对照高处夏季均温较河谷低#℃坡地亩产相对较低过去汽车搬运到城市市场需#小时现在合作社真空预冷冷藏车和预购平台把送达时间减至#小时#评价高处蔬菜种植的自然条件#分#说明现代技术和组织如何改变农业区位#分#从生态经营和市场三个角度提出可持续做法#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_b14965cdd94ea8f5' AND q_id<>'art_hubei_hg_v1_geo_p01_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q17_r1', 'geo', '地理要素与采分默写', '知识2 农业区位因素的变化 · 要点1', '缩短采后降温用以减少呼吸消耗的操作称________', '缩短采后降温用以减少呼吸消耗的操作称预冷', '题目坐标：第1套第17题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i3', 'art_hubei_hg_v1_geo_p01_q17', 'art_hubei_hg_v1', '397b46f529001c5d0d5ab43a1a6660ab8f539b486f87cabeffd6681a71cccf8d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_b14965cdd94ea8f5')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='397b46f529001c5d0d5ab43a1a6660ab8f539b486f87cabeffd6681a71cccf8d' AND item_id<>'art_hubei_hg_v1_geo_p01_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q17_r2', 'geo', '地理要素与采分默写', '知识2 农业区位因素的变化 · 要点2', '错峰蔬菜市场扩大有赖于运输时效与________条件改善', '错峰蔬菜市场扩大有赖于运输时效与冷链条件改善', '题目坐标：第1套第17题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i3', 'art_hubei_hg_v1_geo_p01_q17', 'art_hubei_hg_v1', 'a46ea57d2106fc98e2b843b7052da45632fd879f06a3c4148a2478b4839bc5df'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_b14965cdd94ea8f5')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a46ea57d2106fc98e2b843b7052da45632fd879f06a3c4148a2478b4839bc5df' AND item_id<>'art_hubei_hg_v1_geo_p01_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p01_q18', 'senior', 'geo', 'senior_geo_c23_i1', '中等', '解答', '黄河某跨行政区支流是下游城市供水通道。
教学模拟记录：相同流量下，污染排口上游监测断面氨氮0.4 mg/L，下游0.8 mg/L；枯水期水量小。上游主要有企业排口和坡耕地，下游设集中取水口，两地开始同步采样。
（1）算出氨氮浓度相对上游的变化百分比，并写出枯水风险和下游受影响对象。（7分）
（2）区分工业点源、农业面源和流域传导，说明污染来源及传播。（6分）
（3）提出联合监测、源头控制和激励三项协同治理措施。（6分）', '[]', '（1）写出（0.8－0.4）÷0.4、得到100%、明确表述为上升，各1分【3分】；来水少，污染物被稀释和冲刷的能力较弱【2分】；污染沿支流下泄，可能影响下游城市取水【2分】
（2）排口集中排水，形成空间可定位的点源污染【2分】；降雨径流携带耕地氮肥等进入河流，污染分散【2分】；水流跨越行政区，污染沿河由上游向下游扩散，地方治理需合作【2分】
（3）两地统一监测断面、指标、时段并共享数据【2分】；工业排水达标监管和坡地减肥、生态缓冲带同步推进【2分】；受益下游可按水质考核向上游提供补偿，降低上游治理成本【2分】', '【区域定位与空间尺度】
黄河某跨行政区支流是下游城市供水通道。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：黄河某跨行政区支流是下游城市供水通道。
教学模拟记录：相同流量下，污染排口上游监测断面氨氮0.4 mg/L，下游0.8 mg/L；枯水期水量小。上游主要有企业排口和坡耕地，下游设集中取水口，两地开始同步采样。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
上游跨行政区支流接受企业和农业排放 → 污染沿河向下游转移；枯水期稀释能力下降 → 下游取水风险增加，需实行上下游联合监测和治理。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。上游跨行政区支流接受企业和农业排放 → 污染沿河向下游转移；枯水期稀释能力下降 → 下游取水风险增加，需实行上下游联合监测和治理

【评分细则拆解与踩点诊断】
第1问【7分】 算出氨氮浓度相对上游的变化百分比，并写出枯水风险和下游受影响对象。
上游监测断面氨氮0.4 mg/L，下游0.8 mg/L → 变化率 → 写出（0.8－0.4）÷0.4、得到100%、明确表述为上升，各1分【3分】
枯水期水量小 → 稀释能力下降 → 来水少，污染物被稀释和冲刷的能力较弱【2分】
集中取水口 → 饮用水安全 → 污染沿支流下泄，可能影响下游城市取水【2分】
第2问【6分】 区分工业点源、农业面源和流域传导，说明污染来源及传播。
企业排口 → 工业点源 → 排口集中排水，形成空间可定位的点源污染【2分】
坡耕地 → 农业面源 → 降雨径流携带耕地氮肥等进入河流，污染分散【2分】
黄河某跨行政区支流 → 流域整体性 → 水流跨越行政区，污染沿河由上游向下游扩散，地方治理需合作【2分】
第3问【6分】 提出联合监测、源头控制和激励三项协同治理措施。
同步采样 → 联合监测 → 两地统一监测断面、指标、时段并共享数据【2分】
企业排口和坡耕地 → 分类源头治理 → 工业排水达标监管和坡地减肥、生态缓冲带同步推进【2分】
下游城市供水通道 → 横向生态补偿 → 受益下游可按水质考核向上游提供补偿，降低上游治理成本【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第1节 流域内协调发展 · P60 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节流域内协调发展】知识1 流域内部水资源协作开发」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。上游跨行政区支流接受企业和农业排放 → 污染沿河向下游转移；枯水期稀释能力下降 → 下游取水风险增加，需实行上下游联合监测和治理
第1问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
输往下游的污染不因行政界变化，是流域________性的体现｜参考：整体
可通过水质考核与资金奖补协调上下游利益的机制是________｜参考：横向生态补偿

【相关知识点】
专题23 区际联系与区域协调发展 · 【第一节流域内协调发展】知识1 流域内部水资源协作开发。复盘可沿「上游跨行政区支流接受企业和农业排放」回到题干，比对其是否支持「下游取水风险增加，需实行上下游联合监测和治理」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第01套', '湖北原创模拟', 'approved', 'fp_66071945caed00d9', '黄河某跨行政区支流是下游城市供水通道教学模拟记录相同流量下污染排口上游监测断面氨氮#mg/l下游#mg/l枯水期水量小上游主要有企业排口和坡耕地下游设集中取水口两地开始同步采样#算出氨氮浓度相对上游的变化百分比并写出枯水风险和下游受影响对象#分#区分工业点源农业面源和流域传导说明污染来源及传播#分#提出联合监测源头控制和激励三项协同治理措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第01套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_66071945caed00d9' AND q_id<>'art_hubei_hg_v1_geo_p01_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q18_r1', 'geo', '地理要素与采分默写', '知识1 流域内部水资源协作开发 · 要点1', '输往下游的污染不因行政界变化，是流域________性的体现', '输往下游的污染不因行政界变化，是流域整体性的体现', '题目坐标：第1套第18题，第1节 流域内协调发展 P60。', '基础', 75, 'senior_geo_c23_i1', 'art_hubei_hg_v1_geo_p01_q18', 'art_hubei_hg_v1', '6b9a43c55cf993e2e28ac18881753d8fe8953f09da98a7cb4b1421b85914fa28'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_66071945caed00d9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6b9a43c55cf993e2e28ac18881753d8fe8953f09da98a7cb4b1421b85914fa28' AND item_id<>'art_hubei_hg_v1_geo_p01_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p01_q18_r2', 'geo', '地理要素与采分默写', '知识1 流域内部水资源协作开发 · 要点2', '可通过水质考核与资金奖补协调上下游利益的机制是________', '可通过水质考核与资金奖补协调上下游利益的机制是横向生态补偿', '题目坐标：第1套第18题，第1节 流域内协调发展 P60。', '基础', 75, 'senior_geo_c23_i1', 'art_hubei_hg_v1_geo_p01_q18', 'art_hubei_hg_v1', '7b117e0490e0da6ec5fe1d195c0baf57abfc65a6d6a9833b671cd544b0de5d5d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p01_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第01套' AND text_hash='fp_66071945caed00d9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p01_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p01_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7b117e0490e0da6ec5fe1d195c0baf57abfc65a6d6a9833b671cd544b0de5d5d' AND item_id<>'art_hubei_hg_v1_geo_p01_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第02套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q01', 'senior', 'geo', 'senior_geo_c17_i3', '基础', '选择', '鄂北某站一日08时温度为18℃，偏南风且气压缓慢下降；11时风向转为偏北，气温迅速跌至9℃，出现短时强降水；16时转为多云，气压较11时上升。各项记录均来自同一海拔地面站。
根据站点变化，11时通过的系统最可能是？', '["A. 暖锋过境后暖气团接替冷气团","B. 稳定反气旋中心过境不伴锋线","C. 赤道低压长期滞留","D. 向暖区推进的冷锋"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「大气的运动」所考的过程或区域联系。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：鄂北某站一日08时温度为18℃，偏南风且气压缓慢下降；11时风向转为偏北，气温迅速跌至9℃，出现短时强降水；16时转为多云，气压较11时上升。各项记录均来自同一海拔地面站。
根据站点变化，11时通过的系统最可能是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
冷空气推进 → 抬升锋线附近暖空气 → 短时降水并骤降温。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。风向变、温度骤降、短时降水，随后转为偏冷较高压的空气，符合冷锋过境过程。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜暖锋过后一般不是从18℃快速降至9℃。
B项｜尺度错判｜高压常抑制上升，难以解释转风、降雨和骤降温同时出现。
C项｜条件忽略｜鄂北位于中纬度，单日突变不能由该长期带状系统直接解释。
D项｜正确依据｜风向变、温度骤降、短时降水，随后转为偏冷较高压的空气，符合冷锋过境过程。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第1节 常见天气系统 · P42 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见天气系统】拓展1 冷锋与暖锋的判断方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。风向变、温度骤降、短时降水，随后转为偏冷较高压的空气，符合冷锋过境过程。
判断冷锋首先确认锋面移动过程中占主动的是________。｜参考：冷空气
冷锋过境后站点转入________控制。｜参考：冷气团

【相关知识点】
专题17 大气的运动 · 【第一节常见天气系统】拓展1 冷锋与暖锋的判断方法。复盘可沿「冷空气推进」回到题干，比对其是否支持「短时降水并骤降温」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_0ea8e3a444cceed0', '鄂北某站一日#时温度为#℃偏南风且气压缓慢下降#时风向转为偏北气温迅速跌至#℃出现短时强降水#时转为多云气压较#时上升各项记录均来自同一海拔地面站根据站点变化#时通过的系统最可能是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_0ea8e3a444cceed0' AND q_id<>'art_hubei_hg_v1_geo_p02_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q01_r1', 'geo', '地理要素与采分默写', '拓展1 冷锋与暖锋的判断方法 · 要点1', '判断冷锋首先确认锋面移动过程中占主动的是________。', '判断冷锋首先确认锋面移动过程中占主动的是冷空气。', '题目坐标：第2套第1题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i3', 'art_hubei_hg_v1_geo_p02_q01', 'art_hubei_hg_v1', 'aa65642680d26d3dc86552de99a6bd65469b44ec5c5d2ba1398b11d7ad1307b9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_0ea8e3a444cceed0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='aa65642680d26d3dc86552de99a6bd65469b44ec5c5d2ba1398b11d7ad1307b9' AND item_id<>'art_hubei_hg_v1_geo_p02_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q01_r2', 'geo', '地理要素与采分默写', '拓展1 冷锋与暖锋的判断方法 · 要点2', '冷锋过境后站点转入________控制。', '冷锋过境后站点转入冷气团控制。', '题目坐标：第2套第1题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i3', 'art_hubei_hg_v1_geo_p02_q01', 'art_hubei_hg_v1', '36032442945580ddf22b686433e54c80bf8a8b261643e29425d9c20faab3ec60'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_0ea8e3a444cceed0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='36032442945580ddf22b686433e54c80bf8a8b261643e29425d9c20faab3ec60' AND item_id<>'art_hubei_hg_v1_geo_p02_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q01_svg', 'senior', 'geo', 'senior_geo_c17_i3', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="冷锋侧视示意（冷空气向暖空气一侧推进）"><title>冷锋侧视示意（冷空气向暖空气一侧推进）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">冷锋侧视示意（冷空气向暖空气一侧推进）</text><path d="M35 88L348 157H35Z" fill="#d8eaf1"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M35 158H582M35 88L348 157"/><path d="M132 83l-10 35m36-26l-9 35m34-27l-9 36" stroke="#438aad" stroke-width="3"/><path d="M80 141H270" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M425 142Q340 127 287 107T205 64" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="63" y="126">冷空气</text><text x="413" y="115">暖空气爬升</text><text x="325" y="185">锋线</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q02', 'senior', 'geo', 'senior_geo_c17_i1', '基础', '选择', '鄂北某站一日08时温度为18℃，偏南风且气压缓慢下降；11时风向转为偏北，气温迅速跌至9℃，出现短时强降水；16时转为多云，气压较11时上升。各项记录均来自同一海拔地面站。
11时降水形成时，最关键的空气过程是？', '["A. 暖湿空气沿冷空气前缘抬升并绝热冷却","B. 整层暖湿空气下沉增温并凝结","C. 地面气压越高则水汽无需上升即可持续凝结","D. 冷干空气在同一高度直接蒸发成雨"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「大气的运动」所考的过程或区域联系。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：鄂北某站一日08时温度为18℃，偏南风且气压缓慢下降；11时风向转为偏北，气温迅速跌至9℃，出现短时强降水；16时转为多云，气压较11时上升。各项记录均来自同一海拔地面站。
11时降水形成时，最关键的空气过程是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
冷气团下楔 → 暖湿气流被抬升 → 降温达到饱和并凝结。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。较重冷空气向暖方楔入，轻暖空气被抬升，达到饱和后凝结成云雨。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜较重冷空气向暖方楔入，轻暖空气被抬升，达到饱和后凝结成云雨。
B项｜因果倒置｜下沉增温通常使相对湿度减小，抑制成云。
C项｜尺度错判｜气压数值不是凝结的直接触发条件。
D项｜条件忽略｜蒸发是液态向气态转变，不能直接形成降水。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第1节 常见天气系统 · P42 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见天气系统】知识1 锋与天气」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。较重冷空气向暖方楔入，轻暖空气被抬升，达到饱和后凝结成云雨。
锋面降水通常由________空气被迫抬升形成。｜参考：暖湿
暖气流抬升后经历膨胀________。｜参考：冷却

【相关知识点】
专题17 大气的运动 · 【第一节常见天气系统】知识1 锋与天气。复盘可沿「冷气团下楔」回到题干，比对其是否支持「降温达到饱和并凝结」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_718ace8e1ab68fe0', '鄂北某站一日#时温度为#℃偏南风且气压缓慢下降#时风向转为偏北气温迅速跌至#℃出现短时强降水#时转为多云气压较#时上升各项记录均来自同一海拔地面站#时降水形成时最关键的空气过程是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_718ace8e1ab68fe0' AND q_id<>'art_hubei_hg_v1_geo_p02_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q02_r1', 'geo', '地理要素与采分默写', '知识1 锋与天气 · 要点1', '锋面降水通常由________空气被迫抬升形成。', '锋面降水通常由暖湿空气被迫抬升形成。', '题目坐标：第2套第2题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i1', 'art_hubei_hg_v1_geo_p02_q02', 'art_hubei_hg_v1', '35fe4caa7d91e5c811640aa94087e694ce3d84072a408028667da3d7ebeee983'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_718ace8e1ab68fe0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='35fe4caa7d91e5c811640aa94087e694ce3d84072a408028667da3d7ebeee983' AND item_id<>'art_hubei_hg_v1_geo_p02_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q02_r2', 'geo', '地理要素与采分默写', '知识1 锋与天气 · 要点2', '暖气流抬升后经历膨胀________。', '暖气流抬升后经历膨胀冷却。', '题目坐标：第2套第2题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i1', 'art_hubei_hg_v1_geo_p02_q02', 'art_hubei_hg_v1', 'dafc6ede73b4766a7f695c419af538804893db691f7fc55707fe486a958dd7f5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_718ace8e1ab68fe0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='dafc6ede73b4766a7f695c419af538804893db691f7fc55707fe486a958dd7f5' AND item_id<>'art_hubei_hg_v1_geo_p02_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q02_svg', 'senior', 'geo', 'senior_geo_c17_i1', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="冷锋侧视示意（冷空气向暖空气一侧推进）"><title>冷锋侧视示意（冷空气向暖空气一侧推进）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">冷锋侧视示意（冷空气向暖空气一侧推进）</text><path d="M35 88L348 157H35Z" fill="#d8eaf1"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M35 158H582M35 88L348 157"/><path d="M132 83l-10 35m36-26l-9 35m34-27l-9 36" stroke="#438aad" stroke-width="3"/><path d="M80 141H270" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M425 142Q340 127 287 107T205 64" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="63" y="126">冷空气</text><text x="413" y="115">暖空气爬升</text><text x="325" y="185">锋线</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q03', 'senior', 'geo', 'senior_geo_c9_i6', '中等', '选择', '鄂北某站一日08时温度为18℃，偏南风且气压缓慢下降；11时风向转为偏北，气温迅速跌至9℃，出现短时强降水；16时转为多云，气压较11时上升。各项记录均来自同一海拔地面站。
若为育苗设施安排该时段防护，最恰当的是？', '["A. 雨后待地表结霜才开始准备防护","B. 过境前检查排水并在降温前覆盖保温","C. 大幅提高灌溉量应对预期干旱","D. 通宵敞开棚膜以促进热量流入"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然灾害」所考的过程或区域联系。 灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。

【图文信息解码（审题破局点）】
材料与设问：鄂北某站一日08时温度为18℃，偏南风且气压缓慢下降；11时风向转为偏北，气温迅速跌至9℃，出现短时强降水；16时转为多云，气压较11时上升。各项记录均来自同一海拔地面站。
若为育苗设施安排该时段防护，最恰当的是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
锋线短雨和阵风过境 → 之后冷空气压境 → 雨前排水且冷到前覆盖。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。短时雨强和骤冷分别对应排水与保温两个直接风险。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜推迟到霜冻后不能防止已发生的幼苗损伤。
B项｜正确依据｜短时雨强和骤冷分别对应排水与保温两个直接风险。
C项｜尺度错判｜记录指出短雨强和快速冷却，缺乏干旱依据。
D项｜条件忽略｜冷气团控制时开棚加快失热。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第6章 自然灾害 · 第1节 气象灾害 · P100 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节气象灾害】拓展2 我国气象灾害的特征及其影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。短时雨强和骤冷分别对应排水与保温两个直接风险。
设施农业遭遇短时强雨要优先保持________畅通。｜参考：排水
遭遇快速降温时防霜措施应在气温________前开展。｜参考：明显下降

【相关知识点】
专题09 自然灾害 · 【第一节气象灾害】拓展2 我国气象灾害的特征及其影响。复盘可沿「锋线短雨和阵风过境」回到题干，比对其是否支持「雨前排水且冷到前覆盖」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_cf902587f66b8585', '鄂北某站一日#时温度为#℃偏南风且气压缓慢下降#时风向转为偏北气温迅速跌至#℃出现短时强降水#时转为多云气压较#时上升各项记录均来自同一海拔地面站若为育苗设施安排该时段防护最恰当的是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_cf902587f66b8585' AND q_id<>'art_hubei_hg_v1_geo_p02_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q03_r1', 'geo', '地理要素与采分默写', '拓展2 我国气象灾害的特征及其影响 · 要点1', '设施农业遭遇短时强雨要优先保持________畅通。', '设施农业遭遇短时强雨要优先保持排水畅通。', '题目坐标：第2套第3题，第1节 气象灾害 P100。', '基础', 75, 'senior_geo_c9_i6', 'art_hubei_hg_v1_geo_p02_q03', 'art_hubei_hg_v1', 'c9ad3db806acf6cca2f734c9dd34f3a4caffba8b1340b41aa45a547632ff4e68'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_cf902587f66b8585')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c9ad3db806acf6cca2f734c9dd34f3a4caffba8b1340b41aa45a547632ff4e68' AND item_id<>'art_hubei_hg_v1_geo_p02_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q03_r2', 'geo', '地理要素与采分默写', '拓展2 我国气象灾害的特征及其影响 · 要点2', '遭遇快速降温时防霜措施应在气温________前开展。', '遭遇快速降温时防霜措施应在气温明显下降前开展。', '题目坐标：第2套第3题，第1节 气象灾害 P100。', '基础', 75, 'senior_geo_c9_i6', 'art_hubei_hg_v1_geo_p02_q03', 'art_hubei_hg_v1', '8082e555ac43ffeb66001269bbd2f65f2ffff5c632d511a3f0c8efc7a1edfcfc'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_cf902587f66b8585')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8082e555ac43ffeb66001269bbd2f65f2ffff5c632d511a3f0c8efc7a1edfcfc' AND item_id<>'art_hubei_hg_v1_geo_p02_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q03_svg', 'senior', 'geo', 'senior_geo_c9_i6', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="冷锋侧视示意（冷空气向暖空气一侧推进）"><title>冷锋侧视示意（冷空气向暖空气一侧推进）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">冷锋侧视示意（冷空气向暖空气一侧推进）</text><path d="M35 88L348 157H35Z" fill="#d8eaf1"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M35 158H582M35 88L348 157"/><path d="M132 83l-10 35m36-26l-9 35m34-27l-9 36" stroke="#438aad" stroke-width="3"/><path d="M80 141H270" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M425 142Q340 127 287 107T205 64" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="63" y="126">冷空气</text><text x="413" y="115">暖空气爬升</text><text x="325" y="185">锋线</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q04', 'senior', 'geo', 'senior_geo_c18_i13', '基础', '选择', '入江支流在连续无雨20天后流量显著下降，而排入库湾的营养盐总量变化不大。7月无风高温数日后，进水口湾内表层出现藻类聚集。随后一次低气温过程伴强风和增大的入流。
在营养盐输入量未减的条件下，低流量为何会增加库湾表层藻类聚集风险？', '["A. 水体流速慢就会消除营养物","B. 水量变化直接降低太阳辐射","C. 营养物等量意味着任意水量下浓度均相同","D. 更新水体速度减慢，营养物更易停留并累积"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：入江支流在连续无雨20天后流量显著下降，而排入库湾的营养盐总量变化不大。7月无风高温数日后，进水口湾内表层出现藻类聚集。随后一次低气温过程伴强风和增大的入流。
在营养盐输入量未减的条件下，低流量为何会增加库湾表层藻类聚集风险？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
连续无雨使入流偏小 → 湾内更新稀释减弱 → 营养盐滞留利于藻华。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。同样负荷在较少外排与稀释条件下容易维持较高浓度和停留时间。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜流动减弱不等于营养盐消失。
B项｜尺度错判｜局部降雨流量条件不控制上方太阳入射本身。
C项｜条件忽略｜混合水量与停留时间都影响浓度。
D项｜正确依据｜同样负荷在较少外排与稀释条件下容易维持较高浓度和停留时间。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第3节 海—气相互作用 · P72 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节海一气相互作用】拓展1 水量平衡及其影响的分析」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。同样负荷在较少外排与稀释条件下容易维持较高浓度和停留时间。
解释水库污染浓度，要同时看污染输入和________能力。｜参考：水体交换稀释
即使污染负荷不变，水量下降也可能使其________上升。｜参考：浓度

【相关知识点】
专题18 水的运动 · 【第三节海一气相互作用】拓展1 水量平衡及其影响的分析。复盘可沿「连续无雨使入流偏小」回到题干，比对其是否支持「营养盐滞留利于藻华」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_069cec13327cf705', '入江支流在连续无雨#天后流量显著下降而排入库湾的营养盐总量变化不大#月无风高温数日后进水口湾内表层出现藻类聚集随后一次低气温过程伴强风和增大的入流在营养盐输入量未减的条件下低流量为何会增加库湾表层藻类聚集风险'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_069cec13327cf705' AND q_id<>'art_hubei_hg_v1_geo_p02_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q04_r1', 'geo', '地理要素与采分默写', '拓展1 水量平衡及其影响的分析 · 要点1', '解释水库污染浓度，要同时看污染输入和________能力。', '解释水库污染浓度，要同时看污染输入和水体交换稀释能力。', '题目坐标：第2套第4题，第3节 海—气相互作用 P72。', '基础', 75, 'senior_geo_c18_i13', 'art_hubei_hg_v1_geo_p02_q04', 'art_hubei_hg_v1', '914c8c63069119c99acc010f9ce9b77e29155600db3b3bbc320e4afb46c26b92'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_069cec13327cf705')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='914c8c63069119c99acc010f9ce9b77e29155600db3b3bbc320e4afb46c26b92' AND item_id<>'art_hubei_hg_v1_geo_p02_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q04_r2', 'geo', '地理要素与采分默写', '拓展1 水量平衡及其影响的分析 · 要点2', '即使污染负荷不变，水量下降也可能使其________上升。', '即使污染负荷不变，水量下降也可能使其浓度上升。', '题目坐标：第2套第4题，第3节 海—气相互作用 P72。', '基础', 75, 'senior_geo_c18_i13', 'art_hubei_hg_v1_geo_p02_q04', 'art_hubei_hg_v1', 'b3e2a135fe897a5e7dfc6d5f6fa131930ab3a0e33169897e73400aef8eed9852'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_069cec13327cf705')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b3e2a135fe897a5e7dfc6d5f6fa131930ab3a0e33169897e73400aef8eed9852' AND item_id<>'art_hubei_hg_v1_geo_p02_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q04_svg', 'senior', 'geo', 'senior_geo_c18_i13', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">连续无雨使入流偏小</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">湾内更新稀释减弱</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">营养盐滞留利于藻华</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q05', 'senior', 'geo', 'senior_geo_c24_i10', '基础', '选择', '入江支流在连续无雨20天后流量显著下降，而排入库湾的营养盐总量变化不大。7月无风高温数日后，进水口湾内表层出现藻类聚集。随后一次低气温过程伴强风和增大的入流。
哪项干预有助于降低次年夏天水华复发的风险？', '["A. 控制上游面源氮磷并恢复滨岸植物带","B. 为提高湖景观感长期增加氮肥投放","C. 只在有藻时刮除并始终维持上游原负荷","D. 增加光照以使两岸景观水清"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境与人类社会」所考的过程或区域联系。 自然环境既提供资源与生态服务，也具有阈值。分析影响应区分直接用量与间接服务，结合材料说明何种利用方式改变了系统的自我调节能力。

【图文信息解码（审题破局点）】
材料与设问：入江支流在连续无雨20天后流量显著下降，而排入库湾的营养盐总量变化不大。7月无风高温数日后，进水口湾内表层出现藻类聚集。随后一次低气温过程伴强风和增大的入流。
哪项干预有助于降低次年夏天水华复发的风险？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
截留和减少流域氮磷 → 藻类可利用营养基质下降 → 复发风险降低。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。削减营养盐输入与拦截吸收兼顾，比只在藻华发生后短时清除更接近源头。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜削减营养盐输入与拦截吸收兼顾，比只在藻华发生后短时清除更接近源头。
B项｜因果倒置｜会增加可被藻类利用的营养负荷。
C项｜尺度错判｜只缓解眼前聚集，复发条件仍在。
D项｜条件忽略｜高光环境可促进部分藻类生长，不能作为一般抑藻措施。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第1章 自然环境与人类社会 · 第3节 环境问题及其危害 · P12 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节环境问题及其危害】知识1 环境问题的产生」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。削减营养盐输入与拦截吸收兼顾，比只在藻华发生后短时清除更接近源头。
流域农业施肥流失形成的污染通常属________污染。｜参考：面源
治理富营养化优先控制入水体的________负荷。｜参考：氮磷

【相关知识点】
专题24 自然环境与人类社会 · 【第三节环境问题及其危害】知识1 环境问题的产生。复盘可沿「截留和减少流域氮磷」回到题干，比对其是否支持「复发风险降低」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_e7b7c3042c17eb0e', '入江支流在连续无雨#天后流量显著下降而排入库湾的营养盐总量变化不大#月无风高温数日后进水口湾内表层出现藻类聚集随后一次低气温过程伴强风和增大的入流哪项干预有助于降低次年夏天水华复发的风险'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e7b7c3042c17eb0e' AND q_id<>'art_hubei_hg_v1_geo_p02_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q05_r1', 'geo', '地理要素与采分默写', '知识1 环境问题的产生 · 要点1', '流域农业施肥流失形成的污染通常属________污染。', '流域农业施肥流失形成的污染通常属面源污染。', '题目坐标：第2套第5题，第3节 环境问题及其危害 P12。', '基础', 75, 'senior_geo_c24_i10', 'art_hubei_hg_v1_geo_p02_q05', 'art_hubei_hg_v1', 'a0fdd3e6f60754dfa765a70bbc78ccf34d224bb865c6ba4e4be3ce4b347af0e6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_e7b7c3042c17eb0e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a0fdd3e6f60754dfa765a70bbc78ccf34d224bb865c6ba4e4be3ce4b347af0e6' AND item_id<>'art_hubei_hg_v1_geo_p02_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q05_r2', 'geo', '地理要素与采分默写', '知识1 环境问题的产生 · 要点2', '治理富营养化优先控制入水体的________负荷。', '治理富营养化优先控制入水体的氮磷负荷。', '题目坐标：第2套第5题，第3节 环境问题及其危害 P12。', '基础', 75, 'senior_geo_c24_i10', 'art_hubei_hg_v1_geo_p02_q05', 'art_hubei_hg_v1', '17812928b5612404d35d1842e8208df6b998de8b29a4bb34b662439af458bf7b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_e7b7c3042c17eb0e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='17812928b5612404d35d1842e8208df6b998de8b29a4bb34b662439af458bf7b' AND item_id<>'art_hubei_hg_v1_geo_p02_q05_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q06', 'senior', 'geo', 'senior_geo_c18_i2', '中等', '选择', '入江支流在连续无雨20天后流量显著下降，而排入库湾的营养盐总量变化不大。7月无风高温数日后，进水口湾内表层出现藻类聚集。随后一次低气温过程伴强风和增大的入流。
强风、增流后当天湾内藻斑减小，最稳妥的结论是？', '["A. 水华源头必然已经根除","B. 当日混合和冲刷可能减弱表层聚集，仍需跟踪长期变化","C. 无论水体条件如何，强风一定产出新藻","D. 藻斑面积和库湾全部藻类总量必然成正比"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：入江支流在连续无雨20天后流量显著下降，而排入库湾的营养盐总量变化不大。7月无风高温数日后，进水口湾内表层出现藻类聚集。随后一次低气温过程伴强风和增大的入流。
强风、增流后当天湾内藻斑减小，最稳妥的结论是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
风浪混合及入流冲刷 → 表层藻斑被重新分布 → 短期面积变化不等于污染源消失。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。观测是短时响应，不能直接证明营养负荷已经降低或系统恢复。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜没有营养输入变化的证据。
B项｜正确依据｜观测是短时响应，不能直接证明营养负荷已经降低或系统恢复。
C项｜尺度错判｜短期风混合可把藻团打散或重新分布。
D项｜条件忽略｜受藻类垂直混合和空间分布影响，二者不能直接等同。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第1节 陆地水体及其相互关系 · P64 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节陆地水体及其相互关系】知识2 陆地水体的相互关系」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。观测是短时响应，不能直接证明营养负荷已经降低或系统恢复。
不能仅凭表面藻斑面积推断整个水体的藻类________。｜参考：总量
判断治理成效须区分一次事件响应与长期________。｜参考：趋势

【相关知识点】
专题18 水的运动 · 【第一节陆地水体及其相互关系】知识2 陆地水体的相互关系。复盘可沿「风浪混合及入流冲刷」回到题干，比对其是否支持「短期面积变化不等于污染源消失」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_bcc71ed0399e422a', '入江支流在连续无雨#天后流量显著下降而排入库湾的营养盐总量变化不大#月无风高温数日后进水口湾内表层出现藻类聚集随后一次低气温过程伴强风和增大的入流强风增流后当天湾内藻斑减小最稳妥的结论是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_bcc71ed0399e422a' AND q_id<>'art_hubei_hg_v1_geo_p02_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q06_r1', 'geo', '地理要素与采分默写', '知识2 陆地水体的相互关系 · 要点1', '不能仅凭表面藻斑面积推断整个水体的藻类________。', '不能仅凭表面藻斑面积推断整个水体的藻类总量。', '题目坐标：第2套第6题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i2', 'art_hubei_hg_v1_geo_p02_q06', 'art_hubei_hg_v1', '95ba2a24afecd8461049b78dfb6db9680d0eb96f79c9ccf96aacdabaa8c8698a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_bcc71ed0399e422a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='95ba2a24afecd8461049b78dfb6db9680d0eb96f79c9ccf96aacdabaa8c8698a' AND item_id<>'art_hubei_hg_v1_geo_p02_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q06_r2', 'geo', '地理要素与采分默写', '知识2 陆地水体的相互关系 · 要点2', '判断治理成效须区分一次事件响应与长期________。', '判断治理成效须区分一次事件响应与长期趋势。', '题目坐标：第2套第6题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i2', 'art_hubei_hg_v1_geo_p02_q06', 'art_hubei_hg_v1', '575b1d648fc7337f6546abe47fa47984ce674dc8dbcdddad08a34084455636df'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_bcc71ed0399e422a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='575b1d648fc7337f6546abe47fa47984ce674dc8dbcdddad08a34084455636df' AND item_id<>'art_hubei_hg_v1_geo_p02_q06_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q06_svg', 'senior', 'geo', 'senior_geo_c18_i2', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第6题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">风浪混合及入流冲刷</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">表层藻斑被重新分布</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">短期面积变化不等于污</text><text x="418" y="131">染源消失</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q06' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q06_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q07', 'senior', 'geo', 'senior_geo_c10_i7', '基础', '选择', '某山区县统计常住人口为40万、净流出约3万。调查发现，许多18～35岁居民到外地就业并携配偶迁居，县内新增了对区域外游客开放的度假岗位。该县2010年及2020年年龄数据为：0～14岁占19%和15%，65岁以上占11%和17%。
最能解释题设青壮年长期迁居的直接拉力是？', '["A. 外地自然资源必定更丰富","B. 本县海拔降低引起出生增加","C. 外地就业机会和收入预期","D. 交通便利本身使全县人口都外迁"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「人口」所考的过程或区域联系。 人口问题先判断总量、增量还是比例。自然变动与机械变动要分开推断。若讨论迁移，应分别说明迁出动因、迁入吸引及限制条件。

【图文信息解码（审题破局点）】
材料与设问：某山区县统计常住人口为40万、净流出约3万。调查发现，许多18～35岁居民到外地就业并携配偶迁居，县内新增了对区域外游客开放的度假岗位。该县2010年及2020年年龄数据为：0～14岁占19%和15%，65岁以上占11%和17%。
最能解释题设青壮年长期迁居的直接拉力是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
外地岗位和预期收入 → 劳动人口及家庭搬迁 → 人口净流出。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。调查明确迁移个体到外地就业，外部岗位与收益是直接目的地拉力。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜材料未给出资源差异，也未说明青壮年为了开采而迁移。
B项｜尺度错判｜地形未改变，且出生不属于人口迁移的拉力。
C项｜正确依据｜调查明确迁移个体到外地就业，外部岗位与收益是直接目的地拉力。
D项｜条件忽略｜交通可降低迁移成本，但不能解释“为了就业”这一动机，更不能推及全县。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第1章 人口 · 第2节 人口迁移 · P8 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节人口迁移】知识2 影响人口迁移的因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。调查明确迁移个体到外地就业，外部岗位与收益是直接目的地拉力。
人口迁移解释中，目的地有利条件称为________。｜参考：拉力
人为人口流动只有包含一定的________变化才能判入迁移。｜参考：居住地

【相关知识点】
专题10 人口 · 【第二节人口迁移】知识2 影响人口迁移的因素。复盘可沿「外地岗位和预期收入」回到题干，比对其是否支持「人口净流出」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_128e1a6516fe0af1', '某山区县统计常住人口为#万净流出约#万调查发现许多#～#岁居民到外地就业并携配偶迁居县内新增了对区域外游客开放的度假岗位该县#年及#年年龄数据为#～#岁占#%和#%#岁以上占#%和#%最能解释题设青壮年长期迁居的直接拉力是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_128e1a6516fe0af1' AND q_id<>'art_hubei_hg_v1_geo_p02_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q07_r1', 'geo', '地理要素与采分默写', '知识2 影响人口迁移的因素 · 要点1', '人口迁移解释中，目的地有利条件称为________。', '人口迁移解释中，目的地有利条件称为拉力。', '题目坐标：第2套第7题，第2节 人口迁移 P8。', '基础', 75, 'senior_geo_c10_i7', 'art_hubei_hg_v1_geo_p02_q07', 'art_hubei_hg_v1', '02dab4cec8bb1ff623085842a7773ad50aac23790227ab2c5b186a2acc0a635a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_128e1a6516fe0af1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='02dab4cec8bb1ff623085842a7773ad50aac23790227ab2c5b186a2acc0a635a' AND item_id<>'art_hubei_hg_v1_geo_p02_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q07_r2', 'geo', '地理要素与采分默写', '知识2 影响人口迁移的因素 · 要点2', '人为人口流动只有包含一定的________变化才能判入迁移。', '人为人口流动只有包含一定的居住地变化才能判入迁移。', '题目坐标：第2套第7题，第2节 人口迁移 P8。', '基础', 75, 'senior_geo_c10_i7', 'art_hubei_hg_v1_geo_p02_q07', 'art_hubei_hg_v1', 'ec322b0fe933f4d71262619e8c9edcb928416dc565b863f407c12f898606271e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_128e1a6516fe0af1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ec322b0fe933f4d71262619e8c9edcb928416dc565b863f407c12f898606271e' AND item_id<>'art_hubei_hg_v1_geo_p02_q07_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q08', 'senior', 'geo', 'senior_geo_c10_i5', '基础', '选择', '某山区县统计常住人口为40万、净流出约3万。调查发现，许多18～35岁居民到外地就业并携配偶迁居，县内新增了对区域外游客开放的度假岗位。该县2010年及2020年年龄数据为：0～14岁占19%和15%，65岁以上占11%和17%。
对2010至2020年年龄结构变化的判断是？', '["A. 老年人口比重上升，年龄结构老化","B. 老年人口绝对数一定减少","C. 少儿比重上升趋向年轻化","D. 老人增长全是青壮年迁入造成"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「人口」所考的过程或区域联系。 人口问题先判断总量、增量还是比例。自然变动与机械变动要分开推断。若讨论迁移，应分别说明迁出动因、迁入吸引及限制条件。

【图文信息解码（审题破局点）】
材料与设问：某山区县统计常住人口为40万、净流出约3万。调查发现，许多18～35岁居民到外地就业并携配偶迁居，县内新增了对区域外游客开放的度假岗位。该县2010年及2020年年龄数据为：0～14岁占19%和15%，65岁以上占11%和17%。
对2010至2020年年龄结构变化的判断是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
携家迁出青壮年偏多 → 相对缩小本地年轻人口基数 → 老年比重提高。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。65岁及以上比重从11%升至17%，按结构指标可判为老化。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜65岁及以上比重从11%升至17%，按结构指标可判为老化。
B项｜因果倒置｜题干只给比重，未同时给出两年总人口作绝对量比较。
C项｜尺度错判｜少儿由19%降到15%，方向相反。
D项｜条件忽略｜材料的青壮年为外迁，即使掌握流量也不能排除寿命、生育等作用。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第1章 人口 · 第1节 人口分布 · P2 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节人口分布】图表研读人口统计图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。65岁及以上比重从11%升至17%，按结构指标可判为老化。
年龄结构老化通常看老年人口的________变化。｜参考：比重
由比重推算年龄人口绝对数，还须当年人口________。｜参考：总数

【相关知识点】
专题10 人口 · 【第一节人口分布】图表研读人口统计图的判读。复盘可沿「携家迁出青壮年偏多」回到题干，比对其是否支持「老年比重提高」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_b727727fc0f7b4d1', '某山区县统计常住人口为#万净流出约#万调查发现许多#～#岁居民到外地就业并携配偶迁居县内新增了对区域外游客开放的度假岗位该县#年及#年年龄数据为#～#岁占#%和#%#岁以上占#%和#%对#至#年年龄结构变化的判断是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_b727727fc0f7b4d1' AND q_id<>'art_hubei_hg_v1_geo_p02_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q08_r1', 'geo', '地理要素与采分默写', '图表研读人口统计图的判读 · 要点1', '年龄结构老化通常看老年人口的________变化。', '年龄结构老化通常看老年人口的比重变化。', '题目坐标：第2套第8题，第1节 人口分布 P2。', '基础', 75, 'senior_geo_c10_i5', 'art_hubei_hg_v1_geo_p02_q08', 'art_hubei_hg_v1', 'd797f6b37c767dad953cd9654903a899ddf6693cc06e46ed176501d8dd921c20'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_b727727fc0f7b4d1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d797f6b37c767dad953cd9654903a899ddf6693cc06e46ed176501d8dd921c20' AND item_id<>'art_hubei_hg_v1_geo_p02_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q08_r2', 'geo', '地理要素与采分默写', '图表研读人口统计图的判读 · 要点2', '由比重推算年龄人口绝对数，还须当年人口________。', '由比重推算年龄人口绝对数，还须当年人口总数。', '题目坐标：第2套第8题，第1节 人口分布 P2。', '基础', 75, 'senior_geo_c10_i5', 'art_hubei_hg_v1_geo_p02_q08', 'art_hubei_hg_v1', 'b907226604d4f10ab5a7b4af69f2e8c5491e88157e1f99395053c945264ead48'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_b727727fc0f7b4d1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b907226604d4f10ab5a7b4af69f2e8c5491e88157e1f99395053c945264ead48' AND item_id<>'art_hubei_hg_v1_geo_p02_q08_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q09', 'senior', 'geo', 'senior_geo_c12_i14', '中等', '选择', '某山区县统计常住人口为40万、净流出约3万。调查发现，许多18～35岁居民到外地就业并携配偶迁居，县内新增了对区域外游客开放的度假岗位。该县2010年及2020年年龄数据为：0～14岁占19%和15%，65岁以上占11%和17%。
若希望立足新增度假岗位而降低县域净流出，哪种产业配置更合题意？', '["A. 只增加同质观景标识，不增加任何运营组织","B. 发展本地住宿、交通接驳与文旅服务团队","C. 把所有岗位外包到相距很远的省会","D. 以减少就业服务来阻止家庭迁居"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：某山区县统计常住人口为40万、净流出约3万。调查发现，许多18～35岁居民到外地就业并携配偶迁居，县内新增了对区域外游客开放的度假岗位。该县2010年及2020年年龄数据为：0～14岁占19%和15%，65岁以上占11%和17%。
若希望立足新增度假岗位而降低县域净流出，哪种产业配置更合题意？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
目的地游客增加 → 餐饮住宿接驳等链条需要员工 → 县域就业吸纳增强。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。围绕游客消费形成更多稳定服务岗位，可增强对本地劳动人口的吸纳。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜景观设施本身不能确保岗位增加。
B项｜正确依据｜围绕游客消费形成更多稳定服务岗位，可增强对本地劳动人口的吸纳。
C项｜尺度错判｜当地就业收益外流，难增加县内留用机会。
D项｜条件忽略｜弱化本地岗位吸纳与目标背离。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第3节 服务业区位因素及其变化 · P71 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节服务业区位因素及其变化】知识1 服务业区位因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。围绕游客消费形成更多稳定服务岗位，可增强对本地劳动人口的吸纳。
旅游服务区位中，游客到达便利性受________条件影响。｜参考：交通
旅游资源要转成留人条件，需要在当地形成可持续的________。｜参考：就业岗位

【相关知识点】
专题12 产业区位因素 · 【第三节服务业区位因素及其变化】知识1 服务业区位因素。复盘可沿「目的地游客增加」回到题干，比对其是否支持「县域就业吸纳增强」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_3f8e60020070057e', '某山区县统计常住人口为#万净流出约#万调查发现许多#～#岁居民到外地就业并携配偶迁居县内新增了对区域外游客开放的度假岗位该县#年及#年年龄数据为#～#岁占#%和#%#岁以上占#%和#%若希望立足新增度假岗位而降低县域净流出哪种产业配置更合题意'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_3f8e60020070057e' AND q_id<>'art_hubei_hg_v1_geo_p02_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q09_r1', 'geo', '地理要素与采分默写', '知识1 服务业区位因素 · 要点1', '旅游服务区位中，游客到达便利性受________条件影响。', '旅游服务区位中，游客到达便利性受交通条件影响。', '题目坐标：第2套第9题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i14', 'art_hubei_hg_v1_geo_p02_q09', 'art_hubei_hg_v1', '2c1ecd47adfcb67060e105a3e7840fe68e4670f28e8c08c913cec14417afab49'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_3f8e60020070057e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2c1ecd47adfcb67060e105a3e7840fe68e4670f28e8c08c913cec14417afab49' AND item_id<>'art_hubei_hg_v1_geo_p02_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q09_r2', 'geo', '地理要素与采分默写', '知识1 服务业区位因素 · 要点2', '旅游资源要转成留人条件，需要在当地形成可持续的________。', '旅游资源要转成留人条件，需要在当地形成可持续的就业岗位。', '题目坐标：第2套第9题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i14', 'art_hubei_hg_v1_geo_p02_q09', 'art_hubei_hg_v1', '2fc4fe635d076b316fc5d4c10eac1132e567ffafafb3d33de17392f751cc5a7a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_3f8e60020070057e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2fc4fe635d076b316fc5d4c10eac1132e567ffafafb3d33de17392f751cc5a7a' AND item_id<>'art_hubei_hg_v1_geo_p02_q09_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q10', 'senior', 'geo', 'senior_geo_c12_i8', '基础', '选择', '两个候选工业园生产同样数量的饮料玻璃瓶。甲离石英砂矿12千米、距饮料灌装企业群190千米；乙距矿180千米、距灌装企业群15千米。两园能源、水、电价、人工基本相同。成品空瓶体积大、易碎，原砂运输按吨结算，题设测算成品单位距离折算运费与货损之和明显高于原砂。
按最小化公路运费和货损的目标，优先布局玻璃瓶厂在哪里？', '["A. 甲点，因为只要使用矿石就永远是原料导向","B. 乙点，因为电价便宜","C. 乙点，贴近需求企业群以缩短高综合物流成本成品的运输距离","D. 两点等效，因原砂和成品重量必然一样"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：两个候选工业园生产同样数量的饮料玻璃瓶。甲离石英砂矿12千米、距饮料灌装企业群190千米；乙距矿180千米、距灌装企业群15千米。两园能源、水、电价、人工基本相同。成品空瓶体积大、易碎，原砂运输按吨结算，题设测算成品单位距离折算运费与货损之和明显高于原砂。
按最小化公路运费和货损的目标，优先布局玻璃瓶厂在哪里？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
比较原料与成品折算运费 → 成品远运成本更高 → 靠近灌装企业群减少总成本。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。材料已给单位距离成本方向，优先节省高成本距离比机械贴近原矿更合理。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜忽略成品体积易碎及其运费较大的题设。
B项｜尺度错判｜材料明确两园电价相同。
C项｜正确依据｜材料已给单位距离成本方向，优先节省高成本距离比机械贴近原矿更合理。
D项｜条件忽略｜即使重量相当，容易损坏与包装空间也会改变运输成本。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第2节 工业区位因素及其变化 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节工业区位因素及其变化】知识1 工业区位因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。材料已给单位距离成本方向，优先节省高成本距离比机械贴近原矿更合理。
工业区位比较不能只看重量，还要看单位距离的________和货损。｜参考：运输成本
空玻璃瓶的体积与易碎性同时提高其________劣势。｜参考：远距离运输

【相关知识点】
专题12 产业区位因素 · 【第二节工业区位因素及其变化】知识1 工业区位因素。复盘可沿「比较原料与成品折算运费」回到题干，比对其是否支持「靠近灌装企业群减少总成本」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_e97a48e44b7c37d0', '两个候选工业园生产同样数量的饮料玻璃瓶甲离石英砂矿#千米距饮料灌装企业群#千米乙距矿#千米距灌装企业群#千米两园能源水电价人工基本相同成品空瓶体积大易碎原砂运输按吨结算题设测算成品单位距离折算运费与货损之和明显高于原砂按最小化公路运费和货损的目标优先布局玻璃瓶厂在哪里'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e97a48e44b7c37d0' AND q_id<>'art_hubei_hg_v1_geo_p02_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q10_r1', 'geo', '地理要素与采分默写', '知识1 工业区位因素 · 要点1', '工业区位比较不能只看重量，还要看单位距离的________和货损。', '工业区位比较不能只看重量，还要看单位距离的运输成本和货损。', '题目坐标：第2套第10题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i8', 'art_hubei_hg_v1_geo_p02_q10', 'art_hubei_hg_v1', 'ecaa61a637c9520de91e35a7854459741dd5a4e540fccabaa0c28b3504c81291'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_e97a48e44b7c37d0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ecaa61a637c9520de91e35a7854459741dd5a4e540fccabaa0c28b3504c81291' AND item_id<>'art_hubei_hg_v1_geo_p02_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q10_r2', 'geo', '地理要素与采分默写', '知识1 工业区位因素 · 要点2', '空玻璃瓶的体积与易碎性同时提高其________劣势。', '空玻璃瓶的体积与易碎性同时提高其远距离运输劣势。', '题目坐标：第2套第10题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i8', 'art_hubei_hg_v1_geo_p02_q10', 'art_hubei_hg_v1', '5a9a872d0e6b7730428d175846eada27750a3040f8980db820d458a7626065b0'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_e97a48e44b7c37d0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='5a9a872d0e6b7730428d175846eada27750a3040f8980db820d458a7626065b0' AND item_id<>'art_hubei_hg_v1_geo_p02_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q11', 'senior', 'geo', 'senior_geo_c12_i10', '基础', '选择', '两个候选工业园生产同样数量的饮料玻璃瓶。甲离石英砂矿12千米、距饮料灌装企业群190千米；乙距矿180千米、距灌装企业群15千米。两园能源、水、电价、人工基本相同。成品空瓶体积大、易碎，原砂运输按吨结算，题设测算成品单位距离折算运费与货损之和明显高于原砂。
瓶厂和灌装企业在乙点周边集聚后，哪项效应最直接？', '["A. 争夺耕地直接提高石英砂品位","B. 集聚后所有厂商会取消质量检验","C. 集聚一定使全部工业废物零排放","D. 上下游运输缩短并便于订单和供货协调"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：两个候选工业园生产同样数量的饮料玻璃瓶。甲离石英砂矿12千米、距饮料灌装企业群190千米；乙距矿180千米、距灌装企业群15千米。两园能源、水、电价、人工基本相同。成品空瓶体积大、易碎，原砂运输按吨结算，题设测算成品单位距离折算运费与货损之和明显高于原砂。
瓶厂和灌装企业在乙点周边集聚后，哪项效应最直接？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
上下游工序空间接近 → 运输和沟通的协调成本下降 → 供货效率提高。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。企业以产品投入产出互相关联，共址使瓶厂及时服务灌装需求。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜企业空间集聚无法改变矿石的化学组成。
B项｜尺度错判｜共享与协作并不使质检失去作用。
C项｜条件忽略｜若无治理，集聚还可能造成污染集中。
D项｜正确依据｜企业以产品投入产出互相关联，共址使瓶厂及时服务灌装需求。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第2节 工业区位因素及其变化 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节工业区位因素及其变化】拓展1 工业集聚」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。企业以产品投入产出互相关联，共址使瓶厂及时服务灌装需求。
工业垂直联系指上下游的________关系。｜参考：投入产出
工业集聚的正效应之一是共享基础设施和降低________成本。｜参考：交易协调

【相关知识点】
专题12 产业区位因素 · 【第二节工业区位因素及其变化】拓展1 工业集聚。复盘可沿「上下游工序空间接近」回到题干，比对其是否支持「供货效率提高」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_3b61407f41ea2fdd', '两个候选工业园生产同样数量的饮料玻璃瓶甲离石英砂矿#千米距饮料灌装企业群#千米乙距矿#千米距灌装企业群#千米两园能源水电价人工基本相同成品空瓶体积大易碎原砂运输按吨结算题设测算成品单位距离折算运费与货损之和明显高于原砂瓶厂和灌装企业在乙点周边集聚后哪项效应最直接'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_3b61407f41ea2fdd' AND q_id<>'art_hubei_hg_v1_geo_p02_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q11_r1', 'geo', '地理要素与采分默写', '拓展1 工业集聚 · 要点1', '工业垂直联系指上下游的________关系。', '工业垂直联系指上下游的投入产出关系。', '题目坐标：第2套第11题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i10', 'art_hubei_hg_v1_geo_p02_q11', 'art_hubei_hg_v1', '2d30a5938118853fc0879968a4a2b31195c7f4b2840ccb56bab88d5368def723'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_3b61407f41ea2fdd')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2d30a5938118853fc0879968a4a2b31195c7f4b2840ccb56bab88d5368def723' AND item_id<>'art_hubei_hg_v1_geo_p02_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q11_r2', 'geo', '地理要素与采分默写', '拓展1 工业集聚 · 要点2', '工业集聚的正效应之一是共享基础设施和降低________成本。', '工业集聚的正效应之一是共享基础设施和降低交易协调成本。', '题目坐标：第2套第11题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i10', 'art_hubei_hg_v1_geo_p02_q11', 'art_hubei_hg_v1', '8244083571432680daa0bd5fedef5653b3843041fd50e43b01bd88d502b68c5a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_3b61407f41ea2fdd')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8244083571432680daa0bd5fedef5653b3843041fd50e43b01bd88d502b68c5a' AND item_id<>'art_hubei_hg_v1_geo_p02_q11_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q12', 'senior', 'geo', 'senior_geo_c14_i8', '中等', '选择', '两个候选工业园生产同样数量的饮料玻璃瓶。甲离石英砂矿12千米、距饮料灌装企业群190千米；乙距矿180千米、距灌装企业群15千米。两园能源、水、电价、人工基本相同。成品空瓶体积大、易碎，原砂运输按吨结算，题设测算成品单位距离折算运费与货损之和明显高于原砂。
若园区开展绿色改造，哪项举措与循环经济的物质再利用最匹配？', '["A. 把碎玻璃集中填埋后不再跟进","B. 收集洁净碎玻璃分色后送回熔制环节","C. 安装更多照明并保持原排废方式","D. 只扩大原矿开采以免处理废料"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境与发展」所考的过程或区域联系。 分析人地关系关注资源利用强度、环境承载能力及反馈。措施要说明对象、作用方式与预期效果，并将局地改进与区域发展目标相联系。

【图文信息解码（审题破局点）】
材料与设问：两个候选工业园生产同样数量的饮料玻璃瓶。甲离石英砂矿12千米、距饮料灌装企业群190千米；乙距矿180千米、距灌装企业群15千米。两园能源、水、电价、人工基本相同。成品空瓶体积大、易碎，原砂运输按吨结算，题设测算成品单位距离折算运费与货损之和明显高于原砂。
若园区开展绿色改造，哪项举措与循环经济的物质再利用最匹配？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
碎玻璃分类回收 → 部分替代原生原料 → 减少矿料投入和固废。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。合格碎玻璃成为原料替代，形成生产过程外的物质回路。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜填埋不是把物质重新投入产品过程。
B项｜正确依据｜合格碎玻璃成为原料替代，形成生产过程外的物质回路。
C项｜尺度错判｜增加照明不改变废物利用流。
D项｜条件忽略｜线性增长不符合减量和资源化。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第5章 环境与发展 · 第2节 走向人地协调——可持续发展 · P101 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节走向人地协调——可持续发展】拓展2 发展循环经济的途径」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。合格碎玻璃成为原料替代，形成生产过程外的物质回路。
废弃物回到生产并成为再生原料，称为________利用。｜参考：资源化
玻璃回收后分色有利于控制成品________一致性。｜参考：颜色

【相关知识点】
专题14 环境与发展 · 【第二节走向人地协调——可持续发展】拓展2 发展循环经济的途径。复盘可沿「碎玻璃分类回收」回到题干，比对其是否支持「减少矿料投入和固废」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_96cc41dba72e8021', '两个候选工业园生产同样数量的饮料玻璃瓶甲离石英砂矿#千米距饮料灌装企业群#千米乙距矿#千米距灌装企业群#千米两园能源水电价人工基本相同成品空瓶体积大易碎原砂运输按吨结算题设测算成品单位距离折算运费与货损之和明显高于原砂若园区开展绿色改造哪项举措与循环经济的物质再利用最匹配'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_96cc41dba72e8021' AND q_id<>'art_hubei_hg_v1_geo_p02_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q12_r1', 'geo', '地理要素与采分默写', '拓展2 发展循环经济的途径 · 要点1', '废弃物回到生产并成为再生原料，称为________利用。', '废弃物回到生产并成为再生原料，称为资源化利用。', '题目坐标：第2套第12题，第2节 走向人地协调——可持续发展 P101。', '基础', 75, 'senior_geo_c14_i8', 'art_hubei_hg_v1_geo_p02_q12', 'art_hubei_hg_v1', '08750a6838e7a4aadbed013314ef4308ca03dab930d1086b3777c58e16e92e0a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_96cc41dba72e8021')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='08750a6838e7a4aadbed013314ef4308ca03dab930d1086b3777c58e16e92e0a' AND item_id<>'art_hubei_hg_v1_geo_p02_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q12_r2', 'geo', '地理要素与采分默写', '拓展2 发展循环经济的途径 · 要点2', '玻璃回收后分色有利于控制成品________一致性。', '玻璃回收后分色有利于控制成品颜色一致性。', '题目坐标：第2套第12题，第2节 走向人地协调——可持续发展 P101。', '基础', 75, 'senior_geo_c14_i8', 'art_hubei_hg_v1_geo_p02_q12', 'art_hubei_hg_v1', '033ced92b8d01f2e7f2cc73d3e6424b6480218e4a7b2e50ae2c210fc732d153a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_96cc41dba72e8021')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='033ced92b8d01f2e7f2cc73d3e6424b6480218e4a7b2e50ae2c210fc732d153a' AND item_id<>'art_hubei_hg_v1_geo_p02_q12_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q13', 'senior', 'geo', 'senior_geo_c21_i6', '基础', '选择', '北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地，地表裸露期延长。邻乡同坡向同土层，退耕地种耐旱草并划区轮牧，同时保留村集体饲草储备。两乡这一年多风日数相近。
两地多风日相近，试验乡风蚀却更突出，哪项归因最合理？', '["A. 两乡气候相似，所以风蚀必须相同","B. 强风由坡地耕作凭空产生","C. 扩大坡耕并增加裸地，使风更易搬运表土","D. 风蚀增强说明坡地原始土层有更多有机质"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源、环境与区域发展」所考的过程或区域联系。 资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。

【图文信息解码（审题破局点）】
材料与设问：北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地，地表裸露期延长。邻乡同坡向同土层，退耕地种耐旱草并划区轮牧，同时保留村集体饲草储备。两乡这一年多风日数相近。
两地多风日相近，试验乡风蚀却更突出，哪项归因最合理？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
坡地翻耕且盖度减少 → 土粒暴露易被起动 → 同等风力下风蚀加强。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。比较中风力气候条件近似，覆盖差异改变了土体抗蚀与可搬运物。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜不同土地利用可在同风力下产生不同损坏。
B项｜尺度错判｜耕作改变表面敏感性，不是大尺度强风来源。
C项｜正确依据｜比较中风力气候条件近似，覆盖差异改变了土体抗蚀与可搬运物。
D项｜条件忽略｜单凭侵蚀强度不能推断原土壤成分。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第2章 资源、环境与区域发展 · 第2节 生态脆弱区的综合治理 · P23 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节生态脆弱区的综合治理】知识2 北方农牧交错带土地退化及原因」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。比较中风力气候条件近似，覆盖差异改变了土体抗蚀与可搬运物。
风沙地土地退化常有自然触发与人为________双重因素。｜参考：干扰
比较风蚀需同时估计风力和地表________程度。｜参考：覆盖

【相关知识点】
专题21 资源、环境与区域发展 · 【第二节生态脆弱区的综合治理】知识2 北方农牧交错带土地退化及原因。复盘可沿「坡地翻耕且盖度减少」回到题干，比对其是否支持「同等风力下风蚀加强」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_0193ad27f4599291', '北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地地表裸露期延长邻乡同坡向同土层退耕地种耐旱草并划区轮牧同时保留村集体饲草储备两乡这一年多风日数相近两地多风日相近试验乡风蚀却更突出哪项归因最合理'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_0193ad27f4599291' AND q_id<>'art_hubei_hg_v1_geo_p02_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q13_r1', 'geo', '地理要素与采分默写', '知识2 北方农牧交错带土地退化及原因 · 要点1', '风沙地土地退化常有自然触发与人为________双重因素。', '风沙地土地退化常有自然触发与人为干扰双重因素。', '题目坐标：第2套第13题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i6', 'art_hubei_hg_v1_geo_p02_q13', 'art_hubei_hg_v1', '2aa1e72de25fe2122f301b12a90f7f1a3160edccb57cc795d3dda8f0d5cb6432'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_0193ad27f4599291')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2aa1e72de25fe2122f301b12a90f7f1a3160edccb57cc795d3dda8f0d5cb6432' AND item_id<>'art_hubei_hg_v1_geo_p02_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q13_r2', 'geo', '地理要素与采分默写', '知识2 北方农牧交错带土地退化及原因 · 要点2', '比较风蚀需同时估计风力和地表________程度。', '比较风蚀需同时估计风力和地表覆盖程度。', '题目坐标：第2套第13题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i6', 'art_hubei_hg_v1_geo_p02_q13', 'art_hubei_hg_v1', 'f1d6d6598d58e968c7b06bc770f809ca8d1414a0bdb50208a21454201a2f0320'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_0193ad27f4599291')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f1d6d6598d58e968c7b06bc770f809ca8d1414a0bdb50208a21454201a2f0320' AND item_id<>'art_hubei_hg_v1_geo_p02_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q14', 'senior', 'geo', 'senior_geo_c21_i7', '基础', '选择', '北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地，地表裸露期延长。邻乡同坡向同土层，退耕地种耐旱草并划区轮牧，同时保留村集体饲草储备。两乡这一年多风日数相近。
划区轮牧比全年定点自由放牧更有利于恢复的直接机制是？', '["A. 延长全年放牧时间以提高牧压","B. 彻底修改区域土壤母质","C. 让当地季节降水均等","D. 给部分草地休养时间以恢复叶片与根系"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源、环境与区域发展」所考的过程或区域联系。 资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。

【图文信息解码（审题破局点）】
材料与设问：北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地，地表裸露期延长。邻乡同坡向同土层，退耕地种耐旱草并划区轮牧，同时保留村集体饲草储备。两乡这一年多风日数相近。
划区轮牧比全年定点自由放牧更有利于恢复的直接机制是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
轮区交替放牧 → 被牧地获得恢复间隔 → 植被抗退化能力提高。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。延长恢复窗口避免同一区反复啃食踏压。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜提高持续牧压会使部分草地更难恢复。
B项｜尺度错判｜管理方式改变植被、土壤状态，不能直接改变成土母岩。
C项｜条件忽略｜轮牧是利用管理，对自然降水季节分配无直接控制。
D项｜正确依据｜延长恢复窗口避免同一区反复啃食踏压。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第2章 资源、环境与区域发展 · 第2节 生态脆弱区的综合治理 · P23 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节生态脆弱区的综合治理】知识3 北方农牧交错带土地退化的综合治理」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。延长恢复窗口避免同一区反复啃食踏压。
划区轮牧的目标是使采食干扰与植被________周期匹配。｜参考：恢复
草场允许的牲畜数量首先受饲草供给与草地________约束。｜参考：承载力

【相关知识点】
专题21 资源、环境与区域发展 · 【第二节生态脆弱区的综合治理】知识3 北方农牧交错带土地退化的综合治理。复盘可沿「轮区交替放牧」回到题干，比对其是否支持「植被抗退化能力提高」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_2a7066209ed60b34', '北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地地表裸露期延长邻乡同坡向同土层退耕地种耐旱草并划区轮牧同时保留村集体饲草储备两乡这一年多风日数相近划区轮牧比全年定点自由放牧更有利于恢复的直接机制是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_2a7066209ed60b34' AND q_id<>'art_hubei_hg_v1_geo_p02_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q14_r1', 'geo', '地理要素与采分默写', '知识3 北方农牧交错带土地退化的综合治理 · 要点1', '划区轮牧的目标是使采食干扰与植被________周期匹配。', '划区轮牧的目标是使采食干扰与植被恢复周期匹配。', '题目坐标：第2套第14题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i7', 'art_hubei_hg_v1_geo_p02_q14', 'art_hubei_hg_v1', '732ebc58155a4951a4077769d8e86c0b863d08f73f89a28f952205815b586bbf'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_2a7066209ed60b34')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='732ebc58155a4951a4077769d8e86c0b863d08f73f89a28f952205815b586bbf' AND item_id<>'art_hubei_hg_v1_geo_p02_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q14_r2', 'geo', '地理要素与采分默写', '知识3 北方农牧交错带土地退化的综合治理 · 要点2', '草场允许的牲畜数量首先受饲草供给与草地________约束。', '草场允许的牲畜数量首先受饲草供给与草地承载力约束。', '题目坐标：第2套第14题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i7', 'art_hubei_hg_v1_geo_p02_q14', 'art_hubei_hg_v1', 'c2b69d4c8c0aec5a5dac00bde0ebbb1d1a3a7eef4a28cbb5fc78622b6713abae'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_2a7066209ed60b34')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c2b69d4c8c0aec5a5dac00bde0ebbb1d1a3a7eef4a28cbb5fc78622b6713abae' AND item_id<>'art_hubei_hg_v1_geo_p02_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q15', 'senior', 'geo', 'senior_geo_c19_i3', '中等', '选择', '北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地，地表裸露期延长。邻乡同坡向同土层，退耕地种耐旱草并划区轮牧，同时保留村集体饲草储备。两乡这一年多风日数相近。
耐旱草地恢复后，预期与“自然环境整体性”一致的变化是？', '["A. 风速减小、细土损失下降、表土保水条件改善","B. 覆盖增加却必定让近地风更强","C. 固土效果只影响草叶，从不影响土层","D. 退化治理成功后从此无需考虑干旱"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境的整体性与差异性」所考的过程或区域联系。 地理要素变化要写出受到影响的其他环节。区域差异解释先判主导尺度，再排除局地条件；示意图表示一般过程，实地仍需与观测相互印证。

【图文信息解码（审题破局点）】
材料与设问：北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地，地表裸露期延长。邻乡同坡向同土层，退耕地种耐旱草并划区轮牧，同时保留村集体饲草储备。两乡这一年多风日数相近。
耐旱草地恢复后，预期与“自然环境整体性”一致的变化是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
植被盖度增加 → 消减近地风力并固定表土 → 表土保存改善保水与生长条件。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。植被增加粗糙度并固定土壤，可降低搬运，进而保护表土。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜植被增加粗糙度并固定土壤，可降低搬运，进而保护表土。
B项｜因果倒置｜植被通常增加表面摩擦而非减少。
C项｜尺度错判｜根系和地表覆盖直接影响土壤稳定性。
D项｜条件忽略｜气候与承载仍约束植被恢复进程。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第5章 自然环境的整体性与差异性 · 第1节 自然环境的整体性 · P80 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节自然环境的整体性】知识3 自然环境整体性的表现」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。植被增加粗糙度并固定土壤，可降低搬运，进而保护表土。
自然地理要素相互作用，体现地表环境的________。｜参考：整体性
植被通过增加地表粗糙度与根系固结来减轻________。｜参考：风蚀

【相关知识点】
专题19 自然环境的整体性与差异性 · 【第一节自然环境的整体性】知识3 自然环境整体性的表现。复盘可沿「植被盖度增加」回到题干，比对其是否支持「表土保存改善保水与生长条件」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_f09a50dc3dc26192', '北方农牧交错带某试验乡在多年少雨后仍扩大坡耕地地表裸露期延长邻乡同坡向同土层退耕地种耐旱草并划区轮牧同时保留村集体饲草储备两乡这一年多风日数相近耐旱草地恢复后预期与自然环境整体性一致的变化是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_f09a50dc3dc26192' AND q_id<>'art_hubei_hg_v1_geo_p02_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q15_r1', 'geo', '地理要素与采分默写', '知识3 自然环境整体性的表现 · 要点1', '自然地理要素相互作用，体现地表环境的________。', '自然地理要素相互作用，体现地表环境的整体性。', '题目坐标：第2套第15题，第1节 自然环境的整体性 P80。', '基础', 75, 'senior_geo_c19_i3', 'art_hubei_hg_v1_geo_p02_q15', 'art_hubei_hg_v1', '107fd6aed420e66fa9bfab47a106de73b1014cea6346969a09ef0aec5d87fcf2'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c19_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_f09a50dc3dc26192')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='107fd6aed420e66fa9bfab47a106de73b1014cea6346969a09ef0aec5d87fcf2' AND item_id<>'art_hubei_hg_v1_geo_p02_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q15_r2', 'geo', '地理要素与采分默写', '知识3 自然环境整体性的表现 · 要点2', '植被通过增加地表粗糙度与根系固结来减轻________。', '植被通过增加地表粗糙度与根系固结来减轻风蚀。', '题目坐标：第2套第15题，第1节 自然环境的整体性 P80。', '基础', 75, 'senior_geo_c19_i3', 'art_hubei_hg_v1_geo_p02_q15', 'art_hubei_hg_v1', 'b97ea6271c58a7750b696d3b28ccdb2c5d16006fe94a7228473cb9b3edfa9c17'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c19_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_f09a50dc3dc26192')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b97ea6271c58a7750b696d3b28ccdb2c5d16006fe94a7228473cb9b3edfa9c17' AND item_id<>'art_hubei_hg_v1_geo_p02_q15_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q15_svg', 'senior', 'geo', 'senior_geo_c19_i3', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第15题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">植被盖度增加</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">消减近地风力并固定表</text><text x="227" y="131">土</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">表土保存改善保水与生</text><text x="418" y="131">长条件</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q15' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q15_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q16', 'senior', 'geo', 'senior_geo_c17_i1', '中等', '解答', '冬季一股由西北向东南移动的冷空气经过江汉平原。
教学模拟站点观测：12时锋前19℃，暖湿偏南风；18时过境有降雨，气温降到10℃，转偏北风；次日气压回升，降雨停止。冷空气出现在暖空气的一侧，并向暖气团方向推进。
（1）判定锋面类型，解释温度和风向观测。（6分）
（2）说明降水成因以及气压与降水在过境后的变化。（6分）
（3）为公路货运、蔬菜保温和站点监测分别提出应对。（6分）', '[]', '（1）移动快的冷气团主动向暖气团推进，构成冷锋【2分】；冷气团占据原暖气团所在区域，气温下降【2分】；锋后来自西北的冷空气主导，近地面转偏北风【2分】
（2）冷空气楔入下方，使暖湿空气被迫抬升冷却形成锋面雨【2分】；密度较大的冷空气到达后，气压通常升高【2分】；锋面和抬升带移离，站点由相对干冷气团控制【2分】
（3）在降雨及降温时段发布湿滑预警，按能见度和路况限速【2分】；覆膜、加固棚舍并按夜温监测采取保温措施【2分】；监测风向、温度和气压同步变化，更新锋区位置【2分】', '【区域定位与空间尺度】
冬季一股由西北向东南移动的冷空气经过江汉平原。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：冬季一股由西北向东南移动的冷空气经过江汉平原。
教学模拟站点观测：12时锋前19℃，暖湿偏南风；18时过境有降雨，气温降到10℃，转偏北风；次日气压回升，降雨停止。冷空气出现在暖空气的一侧，并向暖气团方向推进。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
冬季西北冷气团主动向原暖湿地区推进 → 冷气楔入暖气团底部，暖湿空气被抬升凝结 → 过境降雨、降温并转偏北风，离境后气压回升和雨停。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。冬季西北冷气团主动向原暖湿地区推进 → 冷气楔入暖气团底部，暖湿空气被抬升凝结 → 过境降雨、降温并转偏北风，离境后气压回升和雨停

【评分细则拆解与踩点诊断】
第1问【6分】 判定锋面类型，解释温度和风向观测。
冷空气出现在暖空气的一侧，并向暖气团方向推进 → 冷锋 → 移动快的冷气团主动向暖气团推进，构成冷锋【2分】
气温降到10℃ → 气团替换 → 冷气团占据原暖气团所在区域，气温下降【2分】
转偏北风 → 风向转变 → 锋后来自西北的冷空气主导，近地面转偏北风【2分】
第2问【6分】 说明降水成因以及气压与降水在过境后的变化。
过境有降雨 → 锋面抬升 → 冷空气楔入下方，使暖湿空气被迫抬升冷却形成锋面雨【2分】
次日气压回升 → 锋后冷气团 → 密度较大的冷空气到达后，气压通常升高【2分】
降雨停止 → 天气转好 → 锋面和抬升带移离，站点由相对干冷气团控制【2分】
第3问【6分】 为公路货运、蔬菜保温和站点监测分别提出应对。
江汉平原 → 交通气象防护 → 在降雨及降温时段发布湿滑预警，按能见度和路况限速【2分】
冬季 → 农业低温防护 → 覆膜、加固棚舍并按夜温监测采取保温措施【2分】
模拟站点观测 → 锋面识别 → 监测风向、温度和气压同步变化，更新锋区位置【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第1节 常见天气系统 · P42 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见天气系统】知识1 锋与天气」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。冬季西北冷气团主动向原暖湿地区推进 → 冷气楔入暖气团底部，暖湿空气被抬升凝结 → 过境降雨、降温并转偏北风，离境后气压回升和雨停
第1问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
冷锋过境时，暖湿空气在锋面上方________而容易产生降水｜参考：被迫抬升
冷锋离开后，前述站点气温趋势总体________｜参考：下降

【相关知识点】
专题17 大气的运动 · 【第一节常见天气系统】知识1 锋与天气。复盘可沿「冬季西北冷气团主动向原暖湿地区推进」回到题干，比对其是否支持「过境降雨、降温并转偏北风，离境后气压回升和雨停」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_4569f63e2070bfe0', '冬季一股由西北向东南移动的冷空气经过江汉平原教学模拟站点观测#时锋前#℃暖湿偏南风#时过境有降雨气温降到#℃转偏北风次日气压回升降雨停止冷空气出现在暖空气的一侧并向暖气团方向推进#判定锋面类型解释温度和风向观测#分#说明降水成因以及气压与降水在过境后的变化#分#为公路货运蔬菜保温和站点监测分别提出应对#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_4569f63e2070bfe0' AND q_id<>'art_hubei_hg_v1_geo_p02_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q16_r1', 'geo', '地理要素与采分默写', '知识1 锋与天气 · 要点1', '冷锋过境时，暖湿空气在锋面上方________而容易产生降水', '冷锋过境时，暖湿空气在锋面上方被迫抬升而容易产生降水', '题目坐标：第2套第16题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i1', 'art_hubei_hg_v1_geo_p02_q16', 'art_hubei_hg_v1', 'ca4463318fe1ab9a35e7faa83ccbc2ef12993ced49cb212c1e6b20be28228b26'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_4569f63e2070bfe0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ca4463318fe1ab9a35e7faa83ccbc2ef12993ced49cb212c1e6b20be28228b26' AND item_id<>'art_hubei_hg_v1_geo_p02_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q16_r2', 'geo', '地理要素与采分默写', '知识1 锋与天气 · 要点2', '冷锋离开后，前述站点气温趋势总体________', '冷锋离开后，前述站点气温趋势总体下降', '题目坐标：第2套第16题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i1', 'art_hubei_hg_v1_geo_p02_q16', 'art_hubei_hg_v1', '14efb4a163e526b297890bb909a9d9b22692b4335a93b476940e89418f9b94c0'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_4569f63e2070bfe0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='14efb4a163e526b297890bb909a9d9b22692b4335a93b476940e89418f9b94c0' AND item_id<>'art_hubei_hg_v1_geo_p02_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p02_q16_svg', 'senior', 'geo', 'senior_geo_c17_i1', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第02套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="冷气团推进、暖湿空气抬升示意">
  <title>冷气团推进、暖湿空气抬升示意</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><path d="M31 70L300 157L461 179H31Z" fill="#d8edf7" stroke="#183b4b" stroke-width="2"/><path d="M31 57L301 143L461 179H566V31H31Z" fill="#fdeceb"/>
     <path d="M31 70L300 157L461 179" fill="none" stroke="#183b4b" stroke-width="3"/>
     <path d="M77 158H286" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M445 151Q385 142 295 105L231 71" fill="none" stroke="#ae472c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#warmArrow)"/>
     <path d="M236 83l-11 20m31-10l-11 25m33-16l-12 25m30-13l-12 25m29-14l-10 22" stroke="#387cac" stroke-width="3"/>
     <text x="55" y="118" fill="#183b4b">冷空气主动推进</text><text x="343" y="83" fill="#ae472c">暖湿空气沿锋面抬升</text><text x="164" y="59" fill="#183b4b">凝结成云雨</text><text x="343" y="203" fill="#183b4b">近地面锋线位于冷、暖气团交界</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第02套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p02_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q17', 'senior', 'geo', 'senior_geo_c13_i7', '中等', '解答', '武汉某近郊街道轨道交通建成后，站点周围的用地和通勤改变。
教学模拟资料：至主城的通勤时间由70分钟减至35分钟；站点600米内新增住宅和零售，站外围禁建的农田未被调为建设用地；洪涝低洼区本身仍存在排涝问题。
（1）说明线路开通对通勤、商业和居住布局产生的影响。（6分）
（2）解释站点内外的不同变化与农田保留。（6分）
（3）提出三项能够降低出行或用地风险的做法。（6分）', '[]', '（1）轨道交通改善到主城的时间距离，提高通勤便利性【2分】；通勤便利吸引住宅开发向站点步行范围集中【2分】；乘车换乘和新居民带来潜在客流，促进零售业布局【2分】
（2）距站较近换乘成本低，住宅及配套较易聚集【2分】；用地规划限制开发边界，交通改善不必然改变土地性质【2分】；排涝薄弱仍制约建设安全，可达性提高不能消除地形水文风险【2分】
（3）完善公交、骑行与步行连接，减少过度依赖小汽车接驳【2分】；严格执行建设边界，优先盘活建设用地【2分】；保留调蓄空间，完善排水管网和积涝监测【2分】', '【区域定位与空间尺度】
武汉某近郊街道轨道交通建成后，站点周围的用地和通勤改变。 交通影响要指出联系的是哪些节点、运输什么和通达性如何改变。线路布局兼顾需求、工程条件和环境约束，不能仅凭直线距离判断实际成本。

【图文信息解码（审题破局点）】
材料与设问：武汉某近郊街道轨道交通建成后，站点周围的用地和通勤改变。
教学模拟资料：至主城的通勤时间由70分钟减至35分钟；站点600米内新增住宅和零售，站外围禁建的农田未被调为建设用地；洪涝低洼区本身仍存在排涝问题。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
近郊轨道交通降低至主城通勤时间 → 站点客流与可步行服务范围增加，商业住宅向站点聚集 → 服务区布局重组，仍受耕地保护和洪涝风险约束。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。近郊轨道交通降低至主城通勤时间 → 站点客流与可步行服务范围增加，商业住宅向站点聚集 → 服务区布局重组，仍受耕地保护和洪涝风险约束

【评分细则拆解与踩点诊断】
第1问【6分】 说明线路开通对通勤、商业和居住布局产生的影响。
70分钟减至35分钟 → 可达性提高 → 轨道交通改善到主城的时间距离，提高通勤便利性【2分】
新增住宅 → 站点导向居住 → 通勤便利吸引住宅开发向站点步行范围集中【2分】
零售 → 消费客流集聚 → 乘车换乘和新居民带来潜在客流，促进零售业布局【2分】
第2问【6分】 解释站点内外的不同变化与农田保留。
站点600米内 → 步行服务范围 → 距站较近换乘成本低，住宅及配套较易聚集【2分】
禁建的农田 → 国土空间管控 → 用地规划限制开发边界，交通改善不必然改变土地性质【2分】
洪涝低洼区 → 自然条件约束 → 排涝薄弱仍制约建设安全，可达性提高不能消除地形水文风险【2分】
第3问【6分】 提出三项能够降低出行或用地风险的做法。
通勤时间 → 公交接驳 → 完善公交、骑行与步行连接，减少过度依赖小汽车接驳【2分】
农田未被调为建设用地 → 耕地保护 → 严格执行建设边界，优先盘活建设用地【2分】
排涝问题 → 防洪排涝 → 保留调蓄空间，完善排水管网和积涝监测【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第4章 交通运输布局与区域发展 · 第2节 交通运输布局对区域发展的影响 · P87 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节交通运输布局对区域发展的影响】知识2 影响聚落发展」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。近郊轨道交通降低至主城通勤时间 → 站点客流与可步行服务范围增加，商业住宅向站点聚集 → 服务区布局重组，仍受耕地保护和洪涝风险约束
第1问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
交通线路提高区域________后，站点周边更易集聚各类功能｜参考：可达性
近郊站点开发仍必须遵守________保护的用地边界｜参考：耕地

【相关知识点】
专题13 交通运输布局与区域发展 · 【第二节交通运输布局对区域发展的影响】知识2 影响聚落发展。复盘可沿「近郊轨道交通降低至主城通勤时间」回到题干，比对其是否支持「服务区布局重组，仍受耕地保护和洪涝风险约束」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_06dbd341f73af1ef', '武汉某近郊街道轨道交通建成后站点周围的用地和通勤改变教学模拟资料至主城的通勤时间由#分钟减至#分钟站点#米内新增住宅和零售站外围禁建的农田未被调为建设用地洪涝低洼区本身仍存在排涝问题#说明线路开通对通勤商业和居住布局产生的影响#分#解释站点内外的不同变化与农田保留#分#提出三项能够降低出行或用地风险的做法#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_06dbd341f73af1ef' AND q_id<>'art_hubei_hg_v1_geo_p02_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q17_r1', 'geo', '地理要素与采分默写', '知识2 影响聚落发展 · 要点1', '交通线路提高区域________后，站点周边更易集聚各类功能', '交通线路提高区域可达性后，站点周边更易集聚各类功能', '题目坐标：第2套第17题，第2节 交通运输布局对区域发展的影响 P87。', '基础', 75, 'senior_geo_c13_i7', 'art_hubei_hg_v1_geo_p02_q17', 'art_hubei_hg_v1', '87987ff875afa033b17d6af885484ee2080cac569cfcef4673e711cb0438be88'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_06dbd341f73af1ef')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='87987ff875afa033b17d6af885484ee2080cac569cfcef4673e711cb0438be88' AND item_id<>'art_hubei_hg_v1_geo_p02_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q17_r2', 'geo', '地理要素与采分默写', '知识2 影响聚落发展 · 要点2', '近郊站点开发仍必须遵守________保护的用地边界', '近郊站点开发仍必须遵守耕地保护的用地边界', '题目坐标：第2套第17题，第2节 交通运输布局对区域发展的影响 P87。', '基础', 75, 'senior_geo_c13_i7', 'art_hubei_hg_v1_geo_p02_q17', 'art_hubei_hg_v1', 'f3c6f968627ac3fa54fb849e90f9beb4499387835c61059f36ed97949bdb8015'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_06dbd341f73af1ef')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f3c6f968627ac3fa54fb849e90f9beb4499387835c61059f36ed97949bdb8015' AND item_id<>'art_hubei_hg_v1_geo_p02_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p02_q18', 'senior', 'geo', 'senior_geo_c26_i10', '中等', '解答', '沿海围垦池塘退塘后开展湿地修复，恢复鸟类迁徙停歇空间。
教学模拟记录：恢复区潮沟连通比例由40%增至70%，退水时部分滩面裸露，芦苇带和潮滩镶嵌。邻近村镇期待增加旅游收入，但繁殖季却出现车辆和近距离观鸟干扰。
（1）求潮沟连通比例提高多少个百分点，并说明两项有益水文结果。（7分）
（2）从食物、空间和文化服务评估修复效果。（6分）
（3）针对干扰、社区收益和长期运行各提一项保育措施。（6分）', '[]', '（1）写出70%－40%、数值30、单位百分点，各1分【3分】；疏通潮沟改善海水进退和流动，水体交换恢复【2分】；形成随涨落潮出现的淹水和裸滩交替【2分】
（2）裸滩有利于取食底栖生物的鸟类觅食【2分】；水陆梯度和多种植被提供不同鸟类利用的空间【2分】；保育与适度观鸟的结合可产生教育与生态旅游收益【2分】
（3）繁殖季设禁入缓冲区或限定车辆通行与观鸟距离【2分】；培训村民参与巡护和生态解说，兼顾就业收益【2分】；对鸟类数量、潮沟水文和植被长期监测，据成效调整管理【2分】', '【区域定位与空间尺度】
沿海围垦池塘退塘后开展湿地修复，恢复鸟类迁徙停歇空间。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：沿海围垦池塘退塘后开展湿地修复，恢复鸟类迁徙停歇空间。
教学模拟记录：恢复区潮沟连通比例由40%增至70%，退水时部分滩面裸露，芦苇带和潮滩镶嵌。邻近村镇期待增加旅游收入，但繁殖季却出现车辆和近距离观鸟干扰。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
退塘前人工阻隔降低潮沟连通 → 疏通潮沟，恢复淹水—出露节律和多类湿地空间 → 鸟类栖息觅食条件改善，旅游需避开繁殖区和繁殖期。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。退塘前人工阻隔降低潮沟连通 → 疏通潮沟，恢复淹水—出露节律和多类湿地空间 → 鸟类栖息觅食条件改善，旅游需避开繁殖区和繁殖期

【评分细则拆解与踩点诊断】
第1问【7分】 求潮沟连通比例提高多少个百分点，并说明两项有益水文结果。
40%增至70% → 百分点 → 写出70%－40%、数值30、单位百分点，各1分【3分】
潮沟连通 → 潮汐交换 → 疏通潮沟改善海水进退和流动，水体交换恢复【2分】
退水时部分滩面裸露 → 潮滩水文节律 → 形成随涨落潮出现的淹水和裸滩交替【2分】
第2问【6分】 从食物、空间和文化服务评估修复效果。
退水时部分滩面裸露 → 觅食地 → 裸滩有利于取食底栖生物的鸟类觅食【2分】
芦苇带和潮滩镶嵌 → 栖息地异质性 → 水陆梯度和多种植被提供不同鸟类利用的空间【2分】
旅游收入 → 生态文化服务 → 保育与适度观鸟的结合可产生教育与生态旅游收益【2分】
第3问【6分】 针对干扰、社区收益和长期运行各提一项保育措施。
繁殖季却出现车辆和近距离观鸟干扰 → 时空分区 → 繁殖季设禁入缓冲区或限定车辆通行与观鸟距离【2分】
邻近村镇 → 社区共管 → 培训村民参与巡护和生态解说，兼顾就业收益【2分】
恢复区 → 持续监测 → 对鸟类数量、潮沟水文和植被长期监测，据成效调整管理【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第3节 生态保护与国家安全 · P73 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节生态保护与国家安全】知识2 实施生态修复」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。退塘前人工阻隔降低潮沟连通 → 疏通潮沟，恢复淹水—出露节律和多类湿地空间 → 鸟类栖息觅食条件改善，旅游需避开繁殖区和繁殖期
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
修复潮沟可恢复湿地与外海之间的________交换｜参考：潮汐
为减少繁殖干扰可在核心区外围设置________｜参考：缓冲区

【相关知识点】
专题26 环境安全与国家安全 · 【第三节生态保护与国家安全】知识2 实施生态修复。复盘可沿「退塘前人工阻隔降低潮沟连通」回到题干，比对其是否支持「鸟类栖息觅食条件改善，旅游需避开繁殖区和繁殖期」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第02套', '湖北原创模拟', 'approved', 'fp_3758f9c45a0a2e6a', '沿海围垦池塘退塘后开展湿地修复恢复鸟类迁徙停歇空间教学模拟记录恢复区潮沟连通比例由#%增至#%退水时部分滩面裸露芦苇带和潮滩镶嵌邻近村镇期待增加旅游收入但繁殖季却出现车辆和近距离观鸟干扰#求潮沟连通比例提高多少个百分点并说明两项有益水文结果#分#从食物空间和文化服务评估修复效果#分#针对干扰社区收益和长期运行各提一项保育措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第02套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_3758f9c45a0a2e6a' AND q_id<>'art_hubei_hg_v1_geo_p02_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q18_r1', 'geo', '地理要素与采分默写', '知识2 实施生态修复 · 要点1', '修复潮沟可恢复湿地与外海之间的________交换', '修复潮沟可恢复湿地与外海之间的潮汐交换', '题目坐标：第2套第18题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i10', 'art_hubei_hg_v1_geo_p02_q18', 'art_hubei_hg_v1', 'f8696ce566cd51a66412920e7d66d11325a58240bdf797b15e8f6682618c92a6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_3758f9c45a0a2e6a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f8696ce566cd51a66412920e7d66d11325a58240bdf797b15e8f6682618c92a6' AND item_id<>'art_hubei_hg_v1_geo_p02_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p02_q18_r2', 'geo', '地理要素与采分默写', '知识2 实施生态修复 · 要点2', '为减少繁殖干扰可在核心区外围设置________', '为减少繁殖干扰可在核心区外围设置缓冲区', '题目坐标：第2套第18题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i10', 'art_hubei_hg_v1_geo_p02_q18', 'art_hubei_hg_v1', '5cab1d1d8c1b90b5bab70499090e904b715294ec4eb2838a9892fb02a23da73d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p02_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第02套' AND text_hash='fp_3758f9c45a0a2e6a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p02_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p02_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='5cab1d1d8c1b90b5bab70499090e904b715294ec4eb2838a9892fb02a23da73d' AND item_id<>'art_hubei_hg_v1_geo_p02_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第03套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q01', 'senior', 'geo', 'senior_geo_c7_i1', '基础', '选择', '一研学小组沿鄂西石灰岩区从山顶到峡谷行走。雨后山顶石沟片刻即无明显水流，坡腰可见裂隙和落水洞，下游多处泉水流量增大。山脊附近低凹处仍少有连通的地表沟道。
坡腰裂隙、落水洞和下游泉水联系最紧密的形成机制是？', '["A. 降水全部从山顶蒸发，泉水与坡体无关","B. 岩浆冷凝收缩是所有落水洞的原因","C. 含二氧化碳的水沿可溶岩缝隙溶蚀，地下排水形成","D. 地下通道由海浪直接冲蚀"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地貌」所考的过程或区域联系。 地貌判断要同时看形态、位置和物质来源。侵蚀、搬运和堆积常在同一河段或海岸系统先后发生，应指出哪种作用在观察点占主导。

【图文信息解码（审题破局点）】
材料与设问：一研学小组沿鄂西石灰岩区从山顶到峡谷行走。雨后山顶石沟片刻即无明显水流，坡腰可见裂隙和落水洞，下游多处泉水流量增大。山脊附近低凹处仍少有连通的地表沟道。
坡腰裂隙、落水洞和下游泉水联系最紧密的形成机制是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
弱酸水进入石灰岩裂隙 → 化学溶蚀扩大通道 → 地下水在下游出露为泉。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。石灰岩、裂隙导流及泉水构成溶蚀与地下汇流的证据链。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜雨后泉流增大和短时地表无水更符合地下输移。
B项｜尺度错判｜题设岩性为可溶沉积岩，缺乏岩浆岩冷却证据。
C项｜正确依据｜石灰岩、裂隙导流及泉水构成溶蚀与地下汇流的证据链。
D项｜条件忽略｜内陆山地与海浪过程不符。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第4章 地貌 · 第1节 常见地貌类型 · P66 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见地貌类型】知识1 喀斯特地貌」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。石灰岩、裂隙导流及泉水构成溶蚀与地下汇流的证据链。
喀斯特发育常具备可溶岩、裂隙和具有________作用的水。｜参考：溶蚀
地下水沿岩溶通道在地表出露可形成________。｜参考：泉

【相关知识点】
专题07 地貌 · 【第一节常见地貌类型】知识1 喀斯特地貌。复盘可沿「弱酸水进入石灰岩裂隙」回到题干，比对其是否支持「地下水在下游出露为泉」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_92c877c07abe8f1a', '一研学小组沿鄂西石灰岩区从山顶到峡谷行走雨后山顶石沟片刻即无明显水流坡腰可见裂隙和落水洞下游多处泉水流量增大山脊附近低凹处仍少有连通的地表沟道坡腰裂隙落水洞和下游泉水联系最紧密的形成机制是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_92c877c07abe8f1a' AND q_id<>'art_hubei_hg_v1_geo_p03_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q01_r1', 'geo', '地理要素与采分默写', '知识1 喀斯特地貌 · 要点1', '喀斯特发育常具备可溶岩、裂隙和具有________作用的水。', '喀斯特发育常具备可溶岩、裂隙和具有溶蚀作用的水。', '题目坐标：第3套第1题，第1节 常见地貌类型 P66。', '基础', 75, 'senior_geo_c7_i1', 'art_hubei_hg_v1_geo_p03_q01', 'art_hubei_hg_v1', 'c4755498c3c0b3f5e1603f14e5fcdaafb88b8dddfb8e4154e9cde841264d7ccb'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_92c877c07abe8f1a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c4755498c3c0b3f5e1603f14e5fcdaafb88b8dddfb8e4154e9cde841264d7ccb' AND item_id<>'art_hubei_hg_v1_geo_p03_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q01_r2', 'geo', '地理要素与采分默写', '知识1 喀斯特地貌 · 要点2', '地下水沿岩溶通道在地表出露可形成________。', '地下水沿岩溶通道在地表出露可形成泉。', '题目坐标：第3套第1题，第1节 常见地貌类型 P66。', '基础', 75, 'senior_geo_c7_i1', 'art_hubei_hg_v1_geo_p03_q01', 'art_hubei_hg_v1', 'b4bb84de0e3c29d04519f52f3a471128b40dab06b0cfd398c18b819874992a09'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_92c877c07abe8f1a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b4bb84de0e3c29d04519f52f3a471128b40dab06b0cfd398c18b819874992a09' AND item_id<>'art_hubei_hg_v1_geo_p03_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q01_svg', 'senior', 'geo', 'senior_geo_c7_i1', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">弱酸水进入石灰岩裂隙</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">化学溶蚀扩大通道</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">地下水在下游出露为泉</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q02', 'senior', 'geo', 'senior_geo_c7_i10', '基础', '选择', '一研学小组沿鄂西石灰岩区从山顶到峡谷行走。雨后山顶石沟片刻即无明显水流，坡腰可见裂隙和落水洞，下游多处泉水流量增大。山脊附近低凹处仍少有连通的地表沟道。
要判定“山顶到泉口”连通关系，最可靠的补充办法是？', '["A. 只比较岩壁颜色，颜色相同即连通","B. 只测一次山脊海拔便推出全部流向","C. 雨后任意选一口出水泉即确认连通","D. 用无害可检测示踪剂在指定落水洞施放并在泉口监测到达"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地貌」所考的过程或区域联系。 地貌判断要同时看形态、位置和物质来源。侵蚀、搬运和堆积常在同一河段或海岸系统先后发生，应指出哪种作用在观察点占主导。

【图文信息解码（审题破局点）】
材料与设问：一研学小组沿鄂西石灰岩区从山顶到峡谷行走。雨后山顶石沟片刻即无明显水流，坡腰可见裂隙和落水洞，下游多处泉水流量增大。山脊附近低凹处仍少有连通的地表沟道。
要判定“山顶到泉口”连通关系，最可靠的补充办法是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
设计示踪检验流路 → 实测泉口出现示踪信号 → 建立来源和出口联系。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。示踪可直接检验地下水是否沿某通道到达所选泉点。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜相同岩性或颜色不能证明通道对应。
B项｜尺度错判｜海拔线索不足以描述实际地下通道。
C项｜条件忽略｜多个降雨补给支路可同时令泉水变化。
D项｜正确依据｜示踪可直接检验地下水是否沿某通道到达所选泉点。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第4章 地貌 · 第2节 地貌的观察 · P76 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地貌的观察】知识2 地貌观察的内容」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。示踪可直接检验地下水是否沿某通道到达所选泉点。
研究地下排水连通，可用经许可的无害________试验。｜参考：示踪
地貌野外观察可结合相对高度、岩性与径流等多项________。｜参考：证据

【相关知识点】
专题07 地貌 · 【第二节地貌的观察】知识2 地貌观察的内容。复盘可沿「设计示踪检验流路」回到题干，比对其是否支持「建立来源和出口联系」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_0cf5fda56530a35f', '一研学小组沿鄂西石灰岩区从山顶到峡谷行走雨后山顶石沟片刻即无明显水流坡腰可见裂隙和落水洞下游多处泉水流量增大山脊附近低凹处仍少有连通的地表沟道要判定山顶到泉口连通关系最可靠的补充办法是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_0cf5fda56530a35f' AND q_id<>'art_hubei_hg_v1_geo_p03_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q02_r1', 'geo', '地理要素与采分默写', '知识2 地貌观察的内容 · 要点1', '研究地下排水连通，可用经许可的无害________试验。', '研究地下排水连通，可用经许可的无害示踪试验。', '题目坐标：第3套第2题，第2节 地貌的观察 P76。', '基础', 75, 'senior_geo_c7_i10', 'art_hubei_hg_v1_geo_p03_q02', 'art_hubei_hg_v1', '473304132a7c9fb50036fdbd3c0accc5d48d544a93e7f56d4fd2c4482ab65396'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_0cf5fda56530a35f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='473304132a7c9fb50036fdbd3c0accc5d48d544a93e7f56d4fd2c4482ab65396' AND item_id<>'art_hubei_hg_v1_geo_p03_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q02_r2', 'geo', '地理要素与采分默写', '知识2 地貌观察的内容 · 要点2', '地貌野外观察可结合相对高度、岩性与径流等多项________。', '地貌野外观察可结合相对高度、岩性与径流等多项证据。', '题目坐标：第3套第2题，第2节 地貌的观察 P76。', '基础', 75, 'senior_geo_c7_i10', 'art_hubei_hg_v1_geo_p03_q02', 'art_hubei_hg_v1', '42bef8333bd5fa8f587d15164e734b36bf8a8f9ac0db36486ca0c08843f1418e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_0cf5fda56530a35f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='42bef8333bd5fa8f587d15164e734b36bf8a8f9ac0db36486ca0c08843f1418e' AND item_id<>'art_hubei_hg_v1_geo_p03_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q02_svg', 'senior', 'geo', 'senior_geo_c7_i10', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">设计示踪检验流路</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">实测泉口出现示踪信号</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">建立来源和出口联系</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q03', 'senior', 'geo', 'senior_geo_c18_i2', '中等', '选择', '一研学小组沿鄂西石灰岩区从山顶到峡谷行走。雨后山顶石沟片刻即无明显水流，坡腰可见裂隙和落水洞，下游多处泉水流量增大。山脊附近低凹处仍少有连通的地表沟道。
假设新建道路将部分山顶雨水切入外流管，其他条件不变，峡谷泉水可能怎样变化？', '["A. 某些暴雨后的泉流峰值降低，地下补给减少","B. 任意季节地下水都立刻枯竭","C. 一定令峡谷泉水增大","D. 道路坡度决定泉水瞬间变成海水"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：一研学小组沿鄂西石灰岩区从山顶到峡谷行走。雨后山顶石沟片刻即无明显水流，坡腰可见裂隙和落水洞，下游多处泉水流量增大。山脊附近低凹处仍少有连通的地表沟道。
假设新建道路将部分山顶雨水切入外流管，其他条件不变，峡谷泉水可能怎样变化？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
山顶降雨原有下渗 → 工程外排改变来水分配 → 连通泉体的暴雨脉冲减弱。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。原可下渗的汇水被排走，会减少有连通条件区域的地下补给。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜原可下渗的汇水被排走，会减少有连通条件区域的地下补给。
B项｜因果倒置｜部分改道不代表补给全部消失，地下有缓冲。
C项｜尺度错判｜若水流外排，给原地下系统的水量不增。
D项｜条件忽略｜不存在与海水混合的空间条件。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第1节 陆地水体及其相互关系 · P64 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节陆地水体及其相互关系】知识2 陆地水体的相互关系」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。原可下渗的汇水被排走，会减少有连通条件区域的地下补给。
切断地下补给区部分来水，会改变泉水的流量________。｜参考：过程
地下水与地表水可通过________或出露相互转换。｜参考：下渗

【相关知识点】
专题18 水的运动 · 【第一节陆地水体及其相互关系】知识2 陆地水体的相互关系。复盘可沿「山顶降雨原有下渗」回到题干，比对其是否支持「连通泉体的暴雨脉冲减弱」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_ba30a5ccd23b559a', '一研学小组沿鄂西石灰岩区从山顶到峡谷行走雨后山顶石沟片刻即无明显水流坡腰可见裂隙和落水洞下游多处泉水流量增大山脊附近低凹处仍少有连通的地表沟道假设新建道路将部分山顶雨水切入外流管其他条件不变峡谷泉水可能怎样变化'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ba30a5ccd23b559a' AND q_id<>'art_hubei_hg_v1_geo_p03_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q03_r1', 'geo', '地理要素与采分默写', '知识2 陆地水体的相互关系 · 要点1', '切断地下补给区部分来水，会改变泉水的流量________。', '切断地下补给区部分来水，会改变泉水的流量过程。', '题目坐标：第3套第3题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i2', 'art_hubei_hg_v1_geo_p03_q03', 'art_hubei_hg_v1', 'c3ef5bf8d8e1f081dff875037ec7921d4979de22283d3a742673c0df2d59bf21'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ba30a5ccd23b559a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c3ef5bf8d8e1f081dff875037ec7921d4979de22283d3a742673c0df2d59bf21' AND item_id<>'art_hubei_hg_v1_geo_p03_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q03_r2', 'geo', '地理要素与采分默写', '知识2 陆地水体的相互关系 · 要点2', '地下水与地表水可通过________或出露相互转换。', '地下水与地表水可通过下渗或出露相互转换。', '题目坐标：第3套第3题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i2', 'art_hubei_hg_v1_geo_p03_q03', 'art_hubei_hg_v1', 'a65612c02135befdd273b25e21601cc3645a24f8ac8b4c4fa62f30af215247e5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ba30a5ccd23b559a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a65612c02135befdd273b25e21601cc3645a24f8ac8b4c4fa62f30af215247e5' AND item_id<>'art_hubei_hg_v1_geo_p03_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q03_svg', 'senior', 'geo', 'senior_geo_c18_i2', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">山顶降雨原有下渗</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">工程外排改变来水分配</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">连通泉体的暴雨脉冲减</text><text x="418" y="131">弱</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q04', 'senior', 'geo', 'senior_geo_c12_i14', '基础', '选择', '某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲58分钟、乙22分钟、丙17分钟。三个街道的现有社区门诊均可处理小病，但甲街道65岁以上占25%，明显高于另两地。拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道。
在“提高高频医疗服务获取的公平性”目标下，优先改造甲街道的依据是什么？', '["A. 丙距医院近就说明它最需要补充","B. 甲的空间距离必然最长","C. 出行时间长且老人需求强，利用增设功能可同时填补两类不足","D. 所有老人都仅需要住院治疗"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲58分钟、乙22分钟、丙17分钟。三个街道的现有社区门诊均可处理小病，但甲街道65岁以上占25%，明显高于另两地。拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道。
在“提高高频医疗服务获取的公平性”目标下，优先改造甲街道的依据是什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
医院交通时间长与老人占比高叠加 → 甲街道日常服务缺口大 → 升级近地门诊提高公平性。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。甲具有较大可达性缺口和更多潜在高频服务需求。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜按公平目标应优先补缺口而非巩固已可达优势。
B项｜尺度错判｜交通时间还受公交路线和道路通达性影响。
C项｜正确依据｜甲具有较大可达性缺口和更多潜在高频服务需求。
D项｜条件忽略｜社区高频门诊、检查和转诊都是题设需求，不能用住院替代。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第3节 服务业区位因素及其变化 · P71 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节服务业区位因素及其变化】知识1 服务业区位因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。甲具有较大可达性缺口和更多潜在高频服务需求。
公共服务评价可用出行所需________衡量交通可达性。｜参考：时间
在补齐空间服务差异时，除人口数量还应看需求人群的________构成。｜参考：年龄

【相关知识点】
专题12 产业区位因素 · 【第三节服务业区位因素及其变化】知识1 服务业区位因素。复盘可沿「医院交通时间长与老人占比高叠加」回到题干，比对其是否支持「升级近地门诊提高公平性」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_ec481f4d4c8740bb', '某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲#分钟乙#分钟丙#分钟三个街道的现有社区门诊均可处理小病但甲街道#岁以上占#%明显高于另两地拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道在提高高频医疗服务获取的公平性目标下优先改造甲街道的依据是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ec481f4d4c8740bb' AND q_id<>'art_hubei_hg_v1_geo_p03_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q04_r1', 'geo', '地理要素与采分默写', '知识1 服务业区位因素 · 要点1', '公共服务评价可用出行所需________衡量交通可达性。', '公共服务评价可用出行所需时间衡量交通可达性。', '题目坐标：第3套第4题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i14', 'art_hubei_hg_v1_geo_p03_q04', 'art_hubei_hg_v1', '7854fa75538b05ab6ea8762b859b52f99eebf4359ff1a1c57fde306f55642e47'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ec481f4d4c8740bb')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7854fa75538b05ab6ea8762b859b52f99eebf4359ff1a1c57fde306f55642e47' AND item_id<>'art_hubei_hg_v1_geo_p03_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q04_r2', 'geo', '地理要素与采分默写', '知识1 服务业区位因素 · 要点2', '在补齐空间服务差异时，除人口数量还应看需求人群的________构成。', '在补齐空间服务差异时，除人口数量还应看需求人群的年龄构成。', '题目坐标：第3套第4题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i14', 'art_hubei_hg_v1_geo_p03_q04', 'art_hubei_hg_v1', '6d240e971f0f23a076b09ff6bcbb67b287da1aa716d5f2cea97f3444f0d9b3e2'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ec481f4d4c8740bb')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6d240e971f0f23a076b09ff6bcbb67b287da1aa716d5f2cea97f3444f0d9b3e2' AND item_id<>'art_hubei_hg_v1_geo_p03_q04_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q05', 'senior', 'geo', 'senior_geo_c11_i11', '基础', '选择', '某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲58分钟、乙22分钟、丙17分钟。三个街道的现有社区门诊均可处理小病，但甲街道65岁以上占25%，明显高于另两地。拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道。
利用地理信息系统评价改造是否改善公平性，最适合作为同图层叠加的两项数据是？', '["A. 城区行政面积与全省年降水量","B. 经纬网与海底地形","C. 门诊营业执照的颜色和年龄人数总表","D. 道路公交出行时间网络与需服务人群分布"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「乡村和城镇」所考的过程或区域联系。 观察居住和产业空间要比较通达性、土地成本和环境质量，同时判断公共服务的影响半径。功能区的划分根据主导用途，现实街区通常存在混合用地。

【图文信息解码（审题破局点）】
材料与设问：某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲58分钟、乙22分钟、丙17分钟。三个街道的现有社区门诊均可处理小病，但甲街道65岁以上占25%，明显高于另两地。拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道。
利用地理信息系统评价改造是否改善公平性，最适合作为同图层叠加的两项数据是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
输入网络出行成本 → 叠加按街道细分需求分布 → 量化改造前后覆盖变化。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。路径成本用于算可达性，人口栅格用于辨别哪些需求得到覆盖。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜不直接计算人员到诊点的出行成本。
B项｜尺度错判｜没有以医院位置和居民分布为主题的数据。
C项｜条件忽略｜只掌握全县年龄总数不足以估计空间匹配。
D项｜正确依据｜路径成本用于算可达性，人口栅格用于辨别哪些需求得到覆盖。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第2章 乡村和城镇 · 第2节 城镇化 · P31 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节城镇化】知识4 地理信息技术在城市管理中的应用」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。路径成本用于算可达性，人口栅格用于辨别哪些需求得到覆盖。
GIS评价服务可达性常计算最短路径及其________。｜参考：时间成本
就医公平性评价需把服务范围与人口________匹配。｜参考：空间分布

【相关知识点】
专题11 乡村和城镇 · 【第二节城镇化】知识4 地理信息技术在城市管理中的应用。复盘可沿「输入网络出行成本」回到题干，比对其是否支持「量化改造前后覆盖变化」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_0c325b09c77ca5ed', '某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲#分钟乙#分钟丙#分钟三个街道的现有社区门诊均可处理小病但甲街道#岁以上占#%明显高于另两地拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道利用地理信息系统评价改造是否改善公平性最适合作为同图层叠加的两项数据是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_0c325b09c77ca5ed' AND q_id<>'art_hubei_hg_v1_geo_p03_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q05_r1', 'geo', '地理要素与采分默写', '知识4 地理信息技术在城市管理中的应用 · 要点1', 'GIS评价服务可达性常计算最短路径及其________。', 'GIS评价服务可达性常计算最短路径及其时间成本。', '题目坐标：第3套第5题，第2节 城镇化 P31。', '基础', 75, 'senior_geo_c11_i11', 'art_hubei_hg_v1_geo_p03_q05', 'art_hubei_hg_v1', '9543d18c374396886111405639f0192b43ea4cae6218295821426727dfb5017b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c11_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_0c325b09c77ca5ed')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9543d18c374396886111405639f0192b43ea4cae6218295821426727dfb5017b' AND item_id<>'art_hubei_hg_v1_geo_p03_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q05_r2', 'geo', '地理要素与采分默写', '知识4 地理信息技术在城市管理中的应用 · 要点2', '就医公平性评价需把服务范围与人口________匹配。', '就医公平性评价需把服务范围与人口空间分布匹配。', '题目坐标：第3套第5题，第2节 城镇化 P31。', '基础', 75, 'senior_geo_c11_i11', 'art_hubei_hg_v1_geo_p03_q05', 'art_hubei_hg_v1', 'd09becc7983e93a3bfa49f196fcf4758f5e0b7fc09184d34ac708cd535683247'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c11_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_0c325b09c77ca5ed')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d09becc7983e93a3bfa49f196fcf4758f5e0b7fc09184d34ac708cd535683247' AND item_id<>'art_hubei_hg_v1_geo_p03_q05_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q06', 'senior', 'geo', 'senior_geo_c22_i1', '中等', '选择', '某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲58分钟、乙22分钟、丙17分钟。三个街道的现有社区门诊均可处理小病，但甲街道65岁以上占25%，明显高于另两地。拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道。
县中心医院与改造后的街道门诊建立分级转诊，主要空间作用是？', '["A. 中心医院以专业能力辐射基层，基层承担高频通用服务","B. 要求所有街道门诊配置同级全科大型设备","C. 取消中心医院的复杂诊疗能力","D. 让偏远病人赴中心的交通问题永不再出现"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「城市、产业与区域发展」所考的过程或区域联系。 城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。

【图文信息解码（审题破局点）】
材料与设问：某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲58分钟、乙22分钟、丙17分钟。三个街道的现有社区门诊均可处理小病，但甲街道65岁以上占25%，明显高于另两地。拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道。
县中心医院与改造后的街道门诊建立分级转诊，主要空间作用是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
中心专业处理、基层日常处理 → 通过转诊联动机构 → 扩大中心功能辐射并减少普通出行。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。等级分工使专业资源继续集中而常见服务更接近居民。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜等级分工使专业资源继续集中而常见服务更接近居民。
B项｜因果倒置｜相同等级重复布置，忽略分工与规模条件。
C项｜尺度错判｜分工旨在保留而非取消高层级功能。
D项｜条件忽略｜不能以转诊取代需要到院的部分诊疗出行。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第3章 城市、产业与区域发展 · 第1节 城市的辐射功能 · P40 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节城市的辐射功能】知识1 城市在区域中的作用」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。等级分工使专业资源继续集中而常见服务更接近居民。
高等级城市服务通过交通和机构联系向周围地区________。｜参考：辐射
常见服务就近布局与高端服务适度________可同时采用。｜参考：集中

【相关知识点】
专题22 城市、产业与区域发展 · 【第一节城市的辐射功能】知识1 城市在区域中的作用。复盘可沿「中心专业处理、基层日常处理」回到题干，比对其是否支持「扩大中心功能辐射并减少普通出行」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_6ddc83e440c20ce8', '某县城区公共服务调查将各街道到最近综合医院的公共交通时间测得甲#分钟乙#分钟丙#分钟三个街道的现有社区门诊均可处理小病但甲街道#岁以上占#%明显高于另两地拟把一个具有转诊与常用检验能力的门诊改造额度放在一个街道县中心医院与改造后的街道门诊建立分级转诊主要空间作用是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6ddc83e440c20ce8' AND q_id<>'art_hubei_hg_v1_geo_p03_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q06_r1', 'geo', '地理要素与采分默写', '知识1 城市在区域中的作用 · 要点1', '高等级城市服务通过交通和机构联系向周围地区________。', '高等级城市服务通过交通和机构联系向周围地区辐射。', '题目坐标：第3套第6题，第1节 城市的辐射功能 P40。', '基础', 75, 'senior_geo_c22_i1', 'art_hubei_hg_v1_geo_p03_q06', 'art_hubei_hg_v1', '8cfa45f581776f57aeba8672aa48de881f4cc74e6f30b50c252d8abb0738d440'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_6ddc83e440c20ce8')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8cfa45f581776f57aeba8672aa48de881f4cc74e6f30b50c252d8abb0738d440' AND item_id<>'art_hubei_hg_v1_geo_p03_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q06_r2', 'geo', '地理要素与采分默写', '知识1 城市在区域中的作用 · 要点2', '常见服务就近布局与高端服务适度________可同时采用。', '常见服务就近布局与高端服务适度集中可同时采用。', '题目坐标：第3套第6题，第1节 城市的辐射功能 P40。', '基础', 75, 'senior_geo_c22_i1', 'art_hubei_hg_v1_geo_p03_q06', 'art_hubei_hg_v1', '2645d8a8b2bcf606d654dde0c79b5bbdbbd9fbc1120cd2f08afce4f392b9264b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_6ddc83e440c20ce8')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2645d8a8b2bcf606d654dde0c79b5bbdbbd9fbc1120cd2f08afce4f392b9264b' AND item_id<>'art_hubei_hg_v1_geo_p03_q06_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q07', 'senior', 'geo', 'senior_geo_c8_i8', '基础', '选择', '江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层，田间出现板结和产量下降。两块对照田相邻，土质起点相似，一块还田秸秆并避免湿土上重型机械，另一块维持原操作。
取土和混掺后，最直接失去的是哪项原有土壤特征？', '["A. 该地年积温的基本气候特征","B. 原有富有机质表层的连续性和物理结构","C. 地壳板块的位置","D. 地下水矿化度一定立即变为海水水平"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「植被与土壤」所考的过程或区域联系。 植被与土壤不能单凭颜色定位。结合水热、母质、地形和利用方式判断，明确物质或能量如何进入生态系统，最后落到可观察的土壤或群落变化。

【图文信息解码（审题破局点）】
材料与设问：江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层，田间出现板结和产量下降。两块对照田相邻，土质起点相似，一块还田秸秆并避免湿土上重型机械，另一块维持原操作。
取土和混掺后，最直接失去的是哪项原有土壤特征？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
表层土翻掺 → 厚度、有机质和孔隙分布改变 → 耕层质量下降。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。混掺打乱层次，土壤孔隙结构可能受压破坏，根系环境改变。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜两块田相邻，表土移动不改变区域积温。
B项｜正确依据｜混掺打乱层次，土壤孔隙结构可能受压破坏，根系环境改变。
C项｜尺度错判｜常规耕作取土不改变板块。
D项｜条件忽略｜缺少盐源和海水侵入条件。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第5章 植被与土壤 · 第2节 土壤 · P88 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节土壤】知识1 观察土壤」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。混掺打乱层次，土壤孔隙结构可能受压破坏，根系环境改变。
比较耕层土壤性质可以观察层位、颜色和________。｜参考：质地结构
富有机质表土被移走或混入深层会损害原有________。｜参考：耕层

【相关知识点】
专题08 植被与土壤 · 【第二节土壤】知识1 观察土壤。复盘可沿「表层土翻掺」回到题干，比对其是否支持「耕层质量下降」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_43f71438782c7958', '江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层田间出现板结和产量下降两块对照田相邻土质起点相似一块还田秸秆并避免湿土上重型机械另一块维持原操作取土和混掺后最直接失去的是哪项原有土壤特征'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_43f71438782c7958' AND q_id<>'art_hubei_hg_v1_geo_p03_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q07_r1', 'geo', '地理要素与采分默写', '知识1 观察土壤 · 要点1', '比较耕层土壤性质可以观察层位、颜色和________。', '比较耕层土壤性质可以观察层位、颜色和质地结构。', '题目坐标：第3套第7题，第2节 土壤 P88。', '基础', 75, 'senior_geo_c8_i8', 'art_hubei_hg_v1_geo_p03_q07', 'art_hubei_hg_v1', 'ea0c5da127dc2d7a250d3c6281adacddb5d040625ed99d6f81c23d24451e628d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c8_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_43f71438782c7958')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ea0c5da127dc2d7a250d3c6281adacddb5d040625ed99d6f81c23d24451e628d' AND item_id<>'art_hubei_hg_v1_geo_p03_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q07_r2', 'geo', '地理要素与采分默写', '知识1 观察土壤 · 要点2', '富有机质表土被移走或混入深层会损害原有________。', '富有机质表土被移走或混入深层会损害原有耕层。', '题目坐标：第3套第7题，第2节 土壤 P88。', '基础', 75, 'senior_geo_c8_i8', 'art_hubei_hg_v1_geo_p03_q07', 'art_hubei_hg_v1', '94a92bff5c06280ae7cd8c91b2ef26b60571e8c090b80cc6fba57fd112657cc9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c8_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_43f71438782c7958')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='94a92bff5c06280ae7cd8c91b2ef26b60571e8c090b80cc6fba57fd112657cc9' AND item_id<>'art_hubei_hg_v1_geo_p03_q07_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q07_svg', 'senior', 'geo', 'senior_geo_c8_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第7题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">表层土翻掺</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">厚度、有机质和孔隙分</text><text x="227" y="131">布改变</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">耕层质量下降</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q07' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q07_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q08', 'senior', 'geo', 'senior_geo_c8_i10', '基础', '选择', '江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层，田间出现板结和产量下降。两块对照田相邻，土质起点相似，一块还田秸秆并避免湿土上重型机械，另一块维持原操作。
还田并避免湿土上用重载机械，为何能作为一组联合措施？', '["A. 两项都只作用于温度，与土壤无关","B. 禁止湿耕是为了永久停止水循环","C. 秸秆还田后无论何种管理均会瞬时去掉全部板结","D. 前者可补有机物，后者减少再压实，两项针对不同损害"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「植被与土壤」所考的过程或区域联系。 植被与土壤不能单凭颜色定位。结合水热、母质、地形和利用方式判断，明确物质或能量如何进入生态系统，最后落到可观察的土壤或群落变化。

【图文信息解码（审题破局点）】
材料与设问：江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层，田间出现板结和产量下降。两块对照田相邻，土质起点相似，一块还田秸秆并避免湿土上重型机械，另一块维持原操作。
还田并避免湿土上用重载机械，为何能作为一组联合措施？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
补充土壤有机物并减小机械压实 → 保持和恢复土壤孔隙 → 水气交换及根系生长改善。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。秸秆在合理腐解条件下补充有机质，控制湿耕机械压力可保护孔隙。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜秸秆和轮压分别改变耕层有机物和结构。
B项｜尺度错判｜只是选择作业含水状态，不会停止循环。
C项｜条件忽略｜好转需要时间、合理操作和适度还田量。
D项｜正确依据｜秸秆在合理腐解条件下补充有机质，控制湿耕机械压力可保护孔隙。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第5章 植被与土壤 · 第2节 土壤 · P88 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节土壤】知识3 土壤的功能和养护」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。秸秆在合理腐解条件下补充有机质，控制湿耕机械压力可保护孔隙。
保持土壤团粒与孔隙有利于________和根部呼吸。｜参考：入渗通气
秸秆合理还田配合腐解，有助于补充土壤________。｜参考：有机质

【相关知识点】
专题08 植被与土壤 · 【第二节土壤】知识3 土壤的功能和养护。复盘可沿「补充土壤有机物并减小机械压实」回到题干，比对其是否支持「水气交换及根系生长改善」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_915b79b5f5aae3c7', '江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层田间出现板结和产量下降两块对照田相邻土质起点相似一块还田秸秆并避免湿土上重型机械另一块维持原操作还田并避免湿土上用重载机械为何能作为一组联合措施'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_915b79b5f5aae3c7' AND q_id<>'art_hubei_hg_v1_geo_p03_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q08_r1', 'geo', '地理要素与采分默写', '知识3 土壤的功能和养护 · 要点1', '保持土壤团粒与孔隙有利于________和根部呼吸。', '保持土壤团粒与孔隙有利于入渗通气和根部呼吸。', '题目坐标：第3套第8题，第2节 土壤 P88。', '基础', 75, 'senior_geo_c8_i10', 'art_hubei_hg_v1_geo_p03_q08', 'art_hubei_hg_v1', '3fd57fd5c4d42e61b8bd3518c0a4f2b41f46bf36e3cecee7f4cc51db465fd2b3'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c8_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_915b79b5f5aae3c7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3fd57fd5c4d42e61b8bd3518c0a4f2b41f46bf36e3cecee7f4cc51db465fd2b3' AND item_id<>'art_hubei_hg_v1_geo_p03_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q08_r2', 'geo', '地理要素与采分默写', '知识3 土壤的功能和养护 · 要点2', '秸秆合理还田配合腐解，有助于补充土壤________。', '秸秆合理还田配合腐解，有助于补充土壤有机质。', '题目坐标：第3套第8题，第2节 土壤 P88。', '基础', 75, 'senior_geo_c8_i10', 'art_hubei_hg_v1_geo_p03_q08', 'art_hubei_hg_v1', '9c38fdb417b8a042e899779772947af3bf262a3a0aaafff6d8c6a42c21fc6112'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c8_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_915b79b5f5aae3c7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9c38fdb417b8a042e899779772947af3bf262a3a0aaafff6d8c6a42c21fc6112' AND item_id<>'art_hubei_hg_v1_geo_p03_q08_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q08_svg', 'senior', 'geo', 'senior_geo_c8_i10', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第8题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">补充土壤有机物并减小</text><text x="36" y="131">机械压实</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">保持和恢复土壤孔隙</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">水气交换及根系生长改</text><text x="418" y="131">善</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q08' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q08_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q09', 'senior', 'geo', 'senior_geo_c25_i13', '中等', '选择', '江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层，田间出现板结和产量下降。两块对照田相邻，土质起点相似，一块还田秸秆并避免湿土上重型机械，另一块维持原操作。
该措施若推广至当地大范围基本农田，对粮食安全最重要的实际价值是？', '["A. 维护耕地质量和稳定产能，减轻对新增耕地的依赖","B. 粮食绝对不再受旱涝风险","C. 使粮食进口永远不再有必要","D. 只改变统计耕地面积、对地力无作用"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层，田间出现板结和产量下降。两块对照田相邻，土质起点相似，一块还田秸秆并避免湿土上重型机械，另一块维持原操作。
该措施若推广至当地大范围基本农田，对粮食安全最重要的实际价值是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
耕层养护 → 耕地地力与稳产能力维持 → 粮食生产抗冲击能力提高。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。保护现有有效产出能力是保障持续粮源的关键部分。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜保护现有有效产出能力是保障持续粮源的关键部分。
B项｜因果倒置｜土壤改良不能消除水文气象风险。
C项｜尺度错判｜区域稳产不等于全国各品类供需完全匹配。
D项｜条件忽略｜措施直接作用于现有土壤和地力。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第3节 中国的耕地资源与粮食安全 · P37 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节中国的耕地资源与粮食安全】知识2 实现粮食安全的途径」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。保护现有有效产出能力是保障持续粮源的关键部分。
守住耕地红线既看面积，也看耕地________。｜参考：质量
保障粮食生产的地力维护思路之一称为“藏粮于________”。｜参考：地

【相关知识点】
专题25 资源安全与国家安全 · 【第三节中国的耕地资源与粮食安全】知识2 实现粮食安全的途径。复盘可沿「耕层养护」回到题干，比对其是否支持「粮食生产抗冲击能力提高」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_a67fe9b808fb57cc', '江汉平原某稻区连年多年低强度取土挖沟使表层富腐殖质土被掺到深层田间出现板结和产量下降两块对照田相邻土质起点相似一块还田秸秆并避免湿土上重型机械另一块维持原操作该措施若推广至当地大范围基本农田对粮食安全最重要的实际价值是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a67fe9b808fb57cc' AND q_id<>'art_hubei_hg_v1_geo_p03_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q09_r1', 'geo', '地理要素与采分默写', '知识2 实现粮食安全的途径 · 要点1', '守住耕地红线既看面积，也看耕地________。', '守住耕地红线既看面积，也看耕地质量。', '题目坐标：第3套第9题，第3节 中国的耕地资源与粮食安全 P37。', '基础', 75, 'senior_geo_c25_i13', 'art_hubei_hg_v1_geo_p03_q09', 'art_hubei_hg_v1', '9a5db252d746173627bbd8b231012d6e899fb4bf21557b33bb3960de3c622422'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_a67fe9b808fb57cc')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9a5db252d746173627bbd8b231012d6e899fb4bf21557b33bb3960de3c622422' AND item_id<>'art_hubei_hg_v1_geo_p03_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q09_r2', 'geo', '地理要素与采分默写', '知识2 实现粮食安全的途径 · 要点2', '保障粮食生产的地力维护思路之一称为“藏粮于________”。', '保障粮食生产的地力维护思路之一称为“藏粮于地”。', '题目坐标：第3套第9题，第3节 中国的耕地资源与粮食安全 P37。', '基础', 75, 'senior_geo_c25_i13', 'art_hubei_hg_v1_geo_p03_q09', 'art_hubei_hg_v1', '25a549bacae41796b188559cb8ef12d5620a9cde8f22099e0a53de40937a988d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_a67fe9b808fb57cc')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='25a549bacae41796b188559cb8ef12d5620a9cde8f22099e0a53de40937a988d' AND item_id<>'art_hubei_hg_v1_geo_p03_q09_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q10', 'senior', 'geo', 'senior_geo_c18_i9', '基础', '选择', '南美某海岸夏季浮标记录表明，近岸强刮沿岸风时，表层水明显向外海搬运，近岸水温下降2℃而叶绿素较风前上升，渔获在数日后增加。邻近外海水温和降水变化不大。
渔获增加的主要作用链是什么？', '["A. 强风直接把鱼赶出整个深海体积","B. 深层水上涌带来营养盐，浮游生物增加再供养鱼类","C. 冷水上升后所有鱼立即出现","D. 海上降水明显增多令鱼繁殖"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：南美某海岸夏季浮标记录表明，近岸强刮沿岸风时，表层水明显向外海搬运，近岸水温下降2℃而叶绿素较风前上升，渔获在数日后增加。邻近外海水温和降水变化不大。
渔获增加的主要作用链是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
风将表层水输往外海 → 深水补偿上涌带来营养盐 → 浮游生物繁殖并支撑渔业。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。风将表层水向离岸搬运，深层补偿入上层使养分更可被利用。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜食物供给增加才能说明叶绿素先升及渔获滞后。
B项｜正确依据｜风将表层水向离岸搬运，深层补偿入上层使养分更可被利用。
C项｜尺度错判｜生态响应有生产和聚集过程，不能承诺所有鱼类立即增多。
D项｜条件忽略｜外海降水并未显著改变，记录中最关键是离岸输运。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第2节 洋流 · P68 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节洋流】拓展2 世界渔场形成的条件」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。风将表层水向离岸搬运，深层补偿入上层使养分更可被利用。
上升补偿流可把深层水中的________输送到表层。｜参考：营养盐
先出现表层叶绿素升高，提示水体初级生产者________增长。｜参考：浮游植物

【相关知识点】
专题18 水的运动 · 【第二节洋流】拓展2 世界渔场形成的条件。复盘可沿「风将表层水输往外海」回到题干，比对其是否支持「浮游生物繁殖并支撑渔业」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_ba7b8fa1baafb169', '南美某海岸夏季浮标记录表明近岸强刮沿岸风时表层水明显向外海搬运近岸水温下降#℃而叶绿素较风前上升渔获在数日后增加邻近外海水温和降水变化不大渔获增加的主要作用链是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ba7b8fa1baafb169' AND q_id<>'art_hubei_hg_v1_geo_p03_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q10_r1', 'geo', '地理要素与采分默写', '拓展2 世界渔场形成的条件 · 要点1', '上升补偿流可把深层水中的________输送到表层。', '上升补偿流可把深层水中的营养盐输送到表层。', '题目坐标：第3套第10题，第2节 洋流 P68。', '基础', 75, 'senior_geo_c18_i9', 'art_hubei_hg_v1_geo_p03_q10', 'art_hubei_hg_v1', '098d8775c4b430101fd39efb27bd5cb4b452ef20352c5e4554a4531df490b004'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ba7b8fa1baafb169')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='098d8775c4b430101fd39efb27bd5cb4b452ef20352c5e4554a4531df490b004' AND item_id<>'art_hubei_hg_v1_geo_p03_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q10_r2', 'geo', '地理要素与采分默写', '拓展2 世界渔场形成的条件 · 要点2', '先出现表层叶绿素升高，提示水体初级生产者________增长。', '先出现表层叶绿素升高，提示水体初级生产者浮游植物增长。', '题目坐标：第3套第10题，第2节 洋流 P68。', '基础', 75, 'senior_geo_c18_i9', 'art_hubei_hg_v1_geo_p03_q10', 'art_hubei_hg_v1', '065c4ab08a4b20f164de375c8fee8fa3ee99730744b37d1907cd59981522b83a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ba7b8fa1baafb169')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='065c4ab08a4b20f164de375c8fee8fa3ee99730744b37d1907cd59981522b83a' AND item_id<>'art_hubei_hg_v1_geo_p03_q10_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q10_svg', 'senior', 'geo', 'senior_geo_c18_i9', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第10题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="离岸输运与近岸上升流剖面"><title>离岸输运与近岸上升流剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">离岸输运与近岸上升流剖面</text><path d="M28 116H459L486 146L581 192H28Z" fill="#cfeaf3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M28 116H459L486 146L581 192"/><path d="M461 115L581 88V192L486 146Z" fill="#d5b980"/><path d="M425 104H144" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M264 175Q369 171 430 130" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="173" y="89">表层水离岸</text><text x="256" y="200">深层水上涌</text><text x="489" y="82">陆地</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q10' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q10_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q11', 'senior', 'geo', 'senior_geo_c18_i7', '基础', '选择', '南美某海岸夏季浮标记录表明，近岸强刮沿岸风时，表层水明显向外海搬运，近岸水温下降2℃而叶绿素较风前上升，渔获在数日后增加。邻近外海水温和降水变化不大。
上升流持续时，其他气象条件相近，沿岸湿空气穿过近岸冷水时首先发生什么？', '["A. 近水面空气因冷水强烈增温对流","B. 所有沿岸降水自动增强","C. 被海面冷却，低层稳定性增强","D. 湿空气温度只由远洋海温决定"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：南美某海岸夏季浮标记录表明，近岸强刮沿岸风时，表层水明显向外海搬运，近岸水温下降2℃而叶绿素较风前上升，渔获在数日后增加。邻近外海水温和降水变化不大。
上升流持续时，其他气象条件相近，沿岸湿空气穿过近岸冷水时首先发生什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
近岸表面水温降低 → 过境低层湿空气受冷 → 稳定性增强或形成平流雾。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。近水面空气底部降温，抑制对流，若达到饱和可能形成海雾。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜冷水不会直接给更暖的下层空气增热。
B项｜尺度错判｜空气相对稳定不利于深对流；雾和强降雨不同。
C项｜正确依据｜近水面空气底部降温，抑制对流，若达到饱和可能形成海雾。
D项｜条件忽略｜当地空气经过的近岸海面直接控制底部交换。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第2节 洋流 · P68 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节洋流】知识2 洋流对自然环境的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。近水面空气底部降温，抑制对流，若达到饱和可能形成海雾。
冷水面令上方湿暖空气近底部________。｜参考：降温
上升流对海岸气候影响可考虑降温以及对低层________的抑制。｜参考：对流

【相关知识点】
专题18 水的运动 · 【第二节洋流】知识2 洋流对自然环境的影响。复盘可沿「近岸表面水温降低」回到题干，比对其是否支持「稳定性增强或形成平流雾」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_8908d5fa9f3e4170', '南美某海岸夏季浮标记录表明近岸强刮沿岸风时表层水明显向外海搬运近岸水温下降#℃而叶绿素较风前上升渔获在数日后增加邻近外海水温和降水变化不大上升流持续时其他气象条件相近沿岸湿空气穿过近岸冷水时首先发生什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_8908d5fa9f3e4170' AND q_id<>'art_hubei_hg_v1_geo_p03_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q11_r1', 'geo', '地理要素与采分默写', '知识2 洋流对自然环境的影响 · 要点1', '冷水面令上方湿暖空气近底部________。', '冷水面令上方湿暖空气近底部降温。', '题目坐标：第3套第11题，第2节 洋流 P68。', '基础', 75, 'senior_geo_c18_i7', 'art_hubei_hg_v1_geo_p03_q11', 'art_hubei_hg_v1', '46b2900d62e0eb25debcd8063ef994a2eb03781761b8e1ff5170fd0209dba6af'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_8908d5fa9f3e4170')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='46b2900d62e0eb25debcd8063ef994a2eb03781761b8e1ff5170fd0209dba6af' AND item_id<>'art_hubei_hg_v1_geo_p03_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q11_r2', 'geo', '地理要素与采分默写', '知识2 洋流对自然环境的影响 · 要点2', '上升流对海岸气候影响可考虑降温以及对低层________的抑制。', '上升流对海岸气候影响可考虑降温以及对低层对流的抑制。', '题目坐标：第3套第11题，第2节 洋流 P68。', '基础', 75, 'senior_geo_c18_i7', 'art_hubei_hg_v1_geo_p03_q11', 'art_hubei_hg_v1', '21e4cf2f70c84297d3dbf9705646824207daca5e2643d8aa2fc96e5d7c3c3264'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_8908d5fa9f3e4170')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='21e4cf2f70c84297d3dbf9705646824207daca5e2643d8aa2fc96e5d7c3c3264' AND item_id<>'art_hubei_hg_v1_geo_p03_q11_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q11_svg', 'senior', 'geo', 'senior_geo_c18_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第11题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="离岸输运与近岸上升流剖面"><title>离岸输运与近岸上升流剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">离岸输运与近岸上升流剖面</text><path d="M28 116H459L486 146L581 192H28Z" fill="#cfeaf3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M28 116H459L486 146L581 192"/><path d="M461 115L581 88V192L486 146Z" fill="#d5b980"/><path d="M425 104H144" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M264 175Q369 171 430 130" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="173" y="89">表层水离岸</text><text x="256" y="200">深层水上涌</text><text x="489" y="82">陆地</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q11' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q11_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q12', 'senior', 'geo', 'senior_geo_c18_i12', '中等', '选择', '南美某海岸夏季浮标记录表明，近岸强刮沿岸风时，表层水明显向外海搬运，近岸水温下降2℃而叶绿素较风前上升，渔获在数日后增加。邻近外海水温和降水变化不大。
若某年赤道东太平洋异常升温且该区上升流显著减弱，短期渔业条件可能怎样变化？', '["A. 表层获得的深水营养盐减少，原有近岸渔场可能受损","B. 表层升温必能抵消全部养分减少","C. 渔场一定扩大到所有中高纬海域","D. 因海气异常变化完全不会影响已形成渔场"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：南美某海岸夏季浮标记录表明，近岸强刮沿岸风时，表层水明显向外海搬运，近岸水温下降2℃而叶绿素较风前上升，渔获在数日后增加。邻近外海水温和降水变化不大。
若某年赤道东太平洋异常升温且该区上升流显著减弱，短期渔业条件可能怎样变化？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
海气异常导致上升流减弱 → 表层营养盐补充下降 → 近岸渔业生产力可能下降。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。减弱的上升流限制营养盐补给，食物基础下降。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜减弱的上升流限制营养盐补给，食物基础下降。
B项｜因果倒置｜水温变化和养分供给作用不同，不能断言完全抵消。
C项｜尺度错判｜这里的局地变化不足以推断其他海域渔获。
D项｜条件忽略｜所给上升流变化直接影响生产力。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第3节 海—气相互作用 · P72 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节海一气相互作用】知识2 厄尔尼诺和拉尼娜现象」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。减弱的上升流限制营养盐补给，食物基础下降。
厄尔尼诺期间赤道中东太平洋通常表层水温偏________。｜参考：高
判断上升流型渔场变化，应重点看食物供给和________变化。｜参考：补偿上升流

【相关知识点】
专题18 水的运动 · 【第三节海一气相互作用】知识2 厄尔尼诺和拉尼娜现象。复盘可沿「海气异常导致上升流减弱」回到题干，比对其是否支持「近岸渔业生产力可能下降」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_e7cb3efb1548d0b5', '南美某海岸夏季浮标记录表明近岸强刮沿岸风时表层水明显向外海搬运近岸水温下降#℃而叶绿素较风前上升渔获在数日后增加邻近外海水温和降水变化不大若某年赤道东太平洋异常升温且该区上升流显著减弱短期渔业条件可能怎样变化'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e7cb3efb1548d0b5' AND q_id<>'art_hubei_hg_v1_geo_p03_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q12_r1', 'geo', '地理要素与采分默写', '知识2 厄尔尼诺和拉尼娜现象 · 要点1', '厄尔尼诺期间赤道中东太平洋通常表层水温偏________。', '厄尔尼诺期间赤道中东太平洋通常表层水温偏高。', '题目坐标：第3套第12题，第3节 海—气相互作用 P72。', '基础', 75, 'senior_geo_c18_i12', 'art_hubei_hg_v1_geo_p03_q12', 'art_hubei_hg_v1', '6b8ddb150279b65aa7e006cf5efe9f71ace90cf88cf697b0d1623d7b3eb83432'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_e7cb3efb1548d0b5')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6b8ddb150279b65aa7e006cf5efe9f71ace90cf88cf697b0d1623d7b3eb83432' AND item_id<>'art_hubei_hg_v1_geo_p03_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q12_r2', 'geo', '地理要素与采分默写', '知识2 厄尔尼诺和拉尼娜现象 · 要点2', '判断上升流型渔场变化，应重点看食物供给和________变化。', '判断上升流型渔场变化，应重点看食物供给和补偿上升流变化。', '题目坐标：第3套第12题，第3节 海—气相互作用 P72。', '基础', 75, 'senior_geo_c18_i12', 'art_hubei_hg_v1_geo_p03_q12', 'art_hubei_hg_v1', '443ea6f73677d91a38b65aec156d17b78d7f9d0468476a40c87f07228243cc75'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_e7cb3efb1548d0b5')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='443ea6f73677d91a38b65aec156d17b78d7f9d0468476a40c87f07228243cc75' AND item_id<>'art_hubei_hg_v1_geo_p03_q12_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q12_svg', 'senior', 'geo', 'senior_geo_c18_i12', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第12题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="离岸输运与近岸上升流剖面"><title>离岸输运与近岸上升流剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">离岸输运与近岸上升流剖面</text><path d="M28 116H459L486 146L581 192H28Z" fill="#cfeaf3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M28 116H459L486 146L581 192"/><path d="M461 115L581 88V192L486 146Z" fill="#d5b980"/><path d="M425 104H144" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M264 175Q369 171 430 130" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="173" y="89">表层水离岸</text><text x="256" y="200">深层水上涌</text><text x="489" y="82">陆地</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q12' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q12_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q13', 'senior', 'geo', 'senior_geo_c26_i17', '基础', '选择', '长江中游某县拟核算集中供热碳减排。方案甲仅把燃煤锅炉移至邻县，热耗煤量相同；方案乙改造保温管网，实测热损失减少20%；方案丙未来绿植增加，但效果受养护和土地竞争约束。计算暂忽略设备生产一次性排放。
以下哪项有题内证据表明可直接减少本地区供热全链条燃煤排放？', '["A. 甲，锅炉迁出本县等于生产环节零排放","B. 乙，热损失下降使等量供热所需锅炉热输出减少","C. 丙必然使一切煤炭排放归零","D. 甲乙丙肯定完全相同"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：长江中游某县拟核算集中供热碳减排。方案甲仅把燃煤锅炉移至邻县，热耗煤量相同；方案乙改造保温管网，实测热损失减少20%；方案丙未来绿植增加，但效果受养护和土地竞争约束。计算暂忽略设备生产一次性排放。
以下哪项有题内证据表明可直接减少本地区供热全链条燃煤排放？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
管网保温升级 → 单位供热的散失热量减少 → 锅炉耗煤和相关排放下降。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。在供热量、燃料类型与效率不变时，管损下降使燃煤需求下降。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜全链条算两县，材料明确耗煤相同。
B项｜正确依据｜在供热量、燃料类型与效率不变时，管损下降使燃煤需求下降。
C项｜尺度错判｜碳汇潜力受多条件约束，无法无条件抵消。
D项｜条件忽略｜乙有明确节能证据，三方案机理和效果不同。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第4节 全球气候变化与国家安全 · P81 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第四节全球气候变化与国家安全】拓展1 碳排放及其影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。在供热量、燃料类型与效率不变时，管损下降使燃煤需求下降。
全链条核算应计入产热端与输配端的________。｜参考：供能消耗
保温减排的机制不是移走排放点，而是降低________。｜参考：能量损失

【相关知识点】
专题26 环境安全与国家安全 · 【第四节全球气候变化与国家安全】拓展1 碳排放及其影响。复盘可沿「管网保温升级」回到题干，比对其是否支持「锅炉耗煤和相关排放下降」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_6dca347bd5d3f95f', '长江中游某县拟核算集中供热碳减排方案甲仅把燃煤锅炉移至邻县热耗煤量相同方案乙改造保温管网实测热损失减少#%方案丙未来绿植增加但效果受养护和土地竞争约束计算暂忽略设备生产一次性排放以下哪项有题内证据表明可直接减少本地区供热全链条燃煤排放'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6dca347bd5d3f95f' AND q_id<>'art_hubei_hg_v1_geo_p03_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q13_r1', 'geo', '地理要素与采分默写', '拓展1 碳排放及其影响 · 要点1', '全链条核算应计入产热端与输配端的________。', '全链条核算应计入产热端与输配端的供能消耗。', '题目坐标：第3套第13题，第4节 全球气候变化与国家安全 P81。', '基础', 75, 'senior_geo_c26_i17', 'art_hubei_hg_v1_geo_p03_q13', 'art_hubei_hg_v1', '4bd7526652aff91d8bb885469c2b22542515734f6da96052d60194a270f65f15'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i17' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_6dca347bd5d3f95f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4bd7526652aff91d8bb885469c2b22542515734f6da96052d60194a270f65f15' AND item_id<>'art_hubei_hg_v1_geo_p03_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q13_r2', 'geo', '地理要素与采分默写', '拓展1 碳排放及其影响 · 要点2', '保温减排的机制不是移走排放点，而是降低________。', '保温减排的机制不是移走排放点，而是降低能量损失。', '题目坐标：第3套第13题，第4节 全球气候变化与国家安全 P81。', '基础', 75, 'senior_geo_c26_i17', 'art_hubei_hg_v1_geo_p03_q13', 'art_hubei_hg_v1', '10c4d4f09ab7fdc91261ea3bca957e166043a8b0d462dd5920e8533db5b14576'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i17' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_6dca347bd5d3f95f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='10c4d4f09ab7fdc91261ea3bca957e166043a8b0d462dd5920e8533db5b14576' AND item_id<>'art_hubei_hg_v1_geo_p03_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q14', 'senior', 'geo', 'senior_geo_c26_i14', '基础', '选择', '长江中游某县拟核算集中供热碳减排。方案甲仅把燃煤锅炉移至邻县，热耗煤量相同；方案乙改造保温管网，实测热损失减少20%；方案丙未来绿植增加，但效果受养护和土地竞争约束。计算暂忽略设备生产一次性排放。
若只看本县行政边界的直接锅炉排放，方案甲数据下降说明什么？', '["A. 相邻县用煤必同时减半","B. 本县统计降低必然等于区域减排量","C. 可能是排放空间转移，须用固定边界重新核查实际总排放","D. 只更换地名等同于发展零碳能源"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：长江中游某县拟核算集中供热碳减排。方案甲仅把燃煤锅炉移至邻县，热耗煤量相同；方案乙改造保温管网，实测热损失减少20%；方案丙未来绿植增加，但效果受养护和土地竞争约束。计算暂忽略设备生产一次性排放。
若只看本县行政边界的直接锅炉排放，方案甲数据下降说明什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
锅炉位置转到外县 → 本县直接排放口径降低 → 跨县全链条总排放未必减少。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。迁厂不改变题给耗煤，边界变化可使局地数字下降但总量不变。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜题设已经说明耗煤量相同。
B项｜尺度错判｜局地行政口径不同于两县供热全链条口径。
C项｜正确依据｜迁厂不改变题给耗煤，边界变化可使局地数字下降但总量不变。
D项｜条件忽略｜没有能源类型切换。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第4节 全球气候变化与国家安全 · P81 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第四节全球气候变化与国家安全】知识1 全球气候变化与人为碳排放」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。迁厂不改变题给耗煤，边界变化可使局地数字下降但总量不变。
比较减排前后，应先统一核算空间________。｜参考：边界
生产环节搬到外地而排放未减，可称为排放________。｜参考：转移

【相关知识点】
专题26 环境安全与国家安全 · 【第四节全球气候变化与国家安全】知识1 全球气候变化与人为碳排放。复盘可沿「锅炉位置转到外县」回到题干，比对其是否支持「跨县全链条总排放未必减少」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_ddeb1b5a37d31f5e', '长江中游某县拟核算集中供热碳减排方案甲仅把燃煤锅炉移至邻县热耗煤量相同方案乙改造保温管网实测热损失减少#%方案丙未来绿植增加但效果受养护和土地竞争约束计算暂忽略设备生产一次性排放若只看本县行政边界的直接锅炉排放方案甲数据下降说明什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ddeb1b5a37d31f5e' AND q_id<>'art_hubei_hg_v1_geo_p03_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q14_r1', 'geo', '地理要素与采分默写', '知识1 全球气候变化与人为碳排放 · 要点1', '比较减排前后，应先统一核算空间________。', '比较减排前后，应先统一核算空间边界。', '题目坐标：第3套第14题，第4节 全球气候变化与国家安全 P81。', '基础', 75, 'senior_geo_c26_i14', 'art_hubei_hg_v1_geo_p03_q14', 'art_hubei_hg_v1', 'a488b0eae3aff6edae7a367a8056f470cca92dbaa6ea98d7b4feead2ad5f54da'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ddeb1b5a37d31f5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a488b0eae3aff6edae7a367a8056f470cca92dbaa6ea98d7b4feead2ad5f54da' AND item_id<>'art_hubei_hg_v1_geo_p03_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q14_r2', 'geo', '地理要素与采分默写', '知识1 全球气候变化与人为碳排放 · 要点2', '生产环节搬到外地而排放未减，可称为排放________。', '生产环节搬到外地而排放未减，可称为排放转移。', '题目坐标：第3套第14题，第4节 全球气候变化与国家安全 P81。', '基础', 75, 'senior_geo_c26_i14', 'art_hubei_hg_v1_geo_p03_q14', 'art_hubei_hg_v1', 'acda69426d69b8e81dfe0275f4095644e9a70c72c23a800d527515cb52a2ad42'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_ddeb1b5a37d31f5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='acda69426d69b8e81dfe0275f4095644e9a70c72c23a800d527515cb52a2ad42' AND item_id<>'art_hubei_hg_v1_geo_p03_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q15', 'senior', 'geo', 'senior_geo_c27_i12', '中等', '选择', '长江中游某县拟核算集中供热碳减排。方案甲仅把燃煤锅炉移至邻县，热耗煤量相同；方案乙改造保温管网，实测热损失减少20%；方案丙未来绿植增加，但效果受养护和土地竞争约束。计算暂忽略设备生产一次性排放。
若两个县要协作监管集中供热的减排实效，最合理的做法是？', '["A. 分别按完全不同口径报数后直接相加","B. 只统计两县辖区人口，不记录项目能源","C. 经协商后停止一切实地测量","D. 共享燃料购耗与热量数据，采用统一口径并定期复核"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「保障国家安全的资源、环境战略与行动」所考的过程或区域联系。 采取资源与环境战略时，同时考虑近期可实施性和长期恢复。措施宜明确空间单元及其管理对象，避免仅用不具操作对象的泛化口号。

【图文信息解码（审题破局点）】
材料与设问：长江中游某县拟核算集中供热碳减排。方案甲仅把燃煤锅炉移至邻县，热耗煤量相同；方案乙改造保温管网，实测热损失减少20%；方案丙未来绿植增加，但效果受养护和土地竞争约束。计算暂忽略设备生产一次性排放。
若两个县要协作监管集中供热的减排实效，最合理的做法是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
跨区供热共享数据信息 → 统一核算边界与能耗口径 → 识别真实减排并便于协作。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。跨界热网需要可比计量，才能发现节能而非转移。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜口径冲突会造成漏算、重复或误判。
B项｜尺度错判｜人口数据不能替代项目燃料和输出计量。
C项｜条件忽略｜缺乏监测无法验证项目减排。
D项｜正确依据｜跨界热网需要可比计量，才能发现节能而非转移。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第4章 保障国家安全的资源、环境战略与行动 · 第3节 国际合作 · P107 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节国际合作】拓展1 应对全球气候变化的国际合作」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。跨界热网需要可比计量，才能发现节能而非转移。
跨区域环境治理需要信息共享和________标准。｜参考：统一监测核算
评价供热效率可用有效供热量与燃料________之比。｜参考：投入

【相关知识点】
专题27 保障国家安全的资源、环境战略与行动 · 【第三节国际合作】拓展1 应对全球气候变化的国际合作。复盘可沿「跨区供热共享数据信息」回到题干，比对其是否支持「识别真实减排并便于协作」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_a93feb41a62103fd', '长江中游某县拟核算集中供热碳减排方案甲仅把燃煤锅炉移至邻县热耗煤量相同方案乙改造保温管网实测热损失减少#%方案丙未来绿植增加但效果受养护和土地竞争约束计算暂忽略设备生产一次性排放若两个县要协作监管集中供热的减排实效最合理的做法是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a93feb41a62103fd' AND q_id<>'art_hubei_hg_v1_geo_p03_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q15_r1', 'geo', '地理要素与采分默写', '拓展1 应对全球气候变化的国际合作 · 要点1', '跨区域环境治理需要信息共享和________标准。', '跨区域环境治理需要信息共享和统一监测核算标准。', '题目坐标：第3套第15题，第3节 国际合作 P107。', '基础', 75, 'senior_geo_c27_i12', 'art_hubei_hg_v1_geo_p03_q15', 'art_hubei_hg_v1', 'db8a2e0cdbc7ad252dce8914ecb3a88eba0ffba369903115b1f1cec9d937e65c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_a93feb41a62103fd')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='db8a2e0cdbc7ad252dce8914ecb3a88eba0ffba369903115b1f1cec9d937e65c' AND item_id<>'art_hubei_hg_v1_geo_p03_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q15_r2', 'geo', '地理要素与采分默写', '拓展1 应对全球气候变化的国际合作 · 要点2', '评价供热效率可用有效供热量与燃料________之比。', '评价供热效率可用有效供热量与燃料投入之比。', '题目坐标：第3套第15题，第3节 国际合作 P107。', '基础', 75, 'senior_geo_c27_i12', 'art_hubei_hg_v1_geo_p03_q15', 'art_hubei_hg_v1', 'd16284bc320fed90c92df92a98189818260c00e5de207d9d6cdc461267732b8d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_a93feb41a62103fd')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d16284bc320fed90c92df92a98189818260c00e5de207d9d6cdc461267732b8d' AND item_id<>'art_hubei_hg_v1_geo_p03_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q16', 'senior', 'geo', 'senior_geo_c7_i2', '中等', '解答', '太行山山口外侧，季节性河流从狭窄陡峻山谷进入平缓平原。
教学模拟剖面：谷口上游河床坡度15%，扇面平均坡度3%；扇顶砂砾粗，向扇缘泥沙变细。老村多在扇缘，近年有人在扇顶近河处新建仓库。
（1）判定谷口外地貌类型，并说明沉积开始的两项动力变化。（6分）
（2）描述扇面物质、河道和地形的空间变化。（6分）
（3）评价仓库与老村区位并提出合理避险措施。（6分）', '[]', '（1）水流出山口后在山前堆积并展开，形成冲积扇【2分】；坡降减小、河流流速整体下降，搬运能力降低【2分】；出山后水流横向散开，有利于携带物质沉积【2分】
（2）出山后先沉积较粗颗粒，扇顶近谷口【2分】；向下游剩余搬运物较细，沉积物总体向扇缘变细【2分】；洪水在谷口向较宽的山前平原分流，可能形成多股或易迁移水道【2分】
（3）位于出山水流集中段，山洪或泥石流可能冲击仓库【2分】；扇缘通常较缓，有利于聚居耕作，但仍需避开低洼积水处【2分】；按历史洪泛与泥石流范围限定建设，设置预警撤离路线【2分】', '【区域定位与空间尺度】
太行山山口外侧，季节性河流从狭窄陡峻山谷进入平缓平原。 地貌判断要同时看形态、位置和物质来源。侵蚀、搬运和堆积常在同一河段或海岸系统先后发生，应指出哪种作用在观察点占主导。

【图文信息解码（审题破局点）】
材料与设问：太行山山口外侧，季节性河流从狭窄陡峻山谷进入平缓平原。
教学模拟剖面：谷口上游河床坡度15%，扇面平均坡度3%；扇顶砂砾粗，向扇缘泥沙变细。老村多在扇缘，近年有人在扇顶近河处新建仓库。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
山区河流从陡窄谷口流入平缓平原 → 坡降和流速减小，泥沙沉积并在扇面分选 → 形成扇顶粗扇缘细的冲积扇，谷口仍有洪水风险。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。山区河流从陡窄谷口流入平缓平原 → 坡降和流速减小，泥沙沉积并在扇面分选 → 形成扇顶粗扇缘细的冲积扇，谷口仍有洪水风险

【评分细则拆解与踩点诊断】
第1问【6分】 判定谷口外地貌类型，并说明沉积开始的两项动力变化。
山谷进入平缓平原 → 冲积扇 → 水流出山口后在山前堆积并展开，形成冲积扇【2分】
15%，扇面平均坡度3% → 流速下降 → 坡降减小、河流流速整体下降，搬运能力降低【2分】
狭窄陡峻山谷 → 水面展宽 → 出山后水流横向散开，有利于携带物质沉积【2分】
第2问【6分】 描述扇面物质、河道和地形的空间变化。
扇顶砂砾粗 → 扇顶粗颗粒 → 出山后先沉积较粗颗粒，扇顶近谷口【2分】
向扇缘泥沙变细 → 沉积颗粒分选 → 向下游剩余搬运物较细，沉积物总体向扇缘变细【2分】
谷口 → 放射性分流 → 洪水在谷口向较宽的山前平原分流，可能形成多股或易迁移水道【2分】
第3问【6分】 评价仓库与老村区位并提出合理避险措施。
扇顶近河处 → 山洪冲刷风险 → 位于出山水流集中段，山洪或泥石流可能冲击仓库【2分】
老村多在扇缘 → 地形利用 → 扇缘通常较缓，有利于聚居耕作，但仍需避开低洼积水处【2分】
季节性河流 → 洪泛避让 → 按历史洪泛与泥石流范围限定建设，设置预警撤离路线【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第4章 地貌 · 第1节 常见地貌类型 · P66 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见地貌类型】知识2 河流地貌」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。山区河流从陡窄谷口流入平缓平原 → 坡降和流速减小，泥沙沉积并在扇面分选 → 形成扇顶粗扇缘细的冲积扇，谷口仍有洪水风险
第3问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
河流出山口、坡度下降后常形成________｜参考：冲积扇
冲积扇沉积颗粒总体从扇顶向扇缘________｜参考：变细

【相关知识点】
专题07 地貌 · 【第一节常见地貌类型】知识2 河流地貌。复盘可沿「山区河流从陡窄谷口流入平缓平原」回到题干，比对其是否支持「形成扇顶粗扇缘细的冲积扇，谷口仍有洪水风险」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_98b72a415a9df835', '太行山山口外侧季节性河流从狭窄陡峻山谷进入平缓平原教学模拟剖面谷口上游河床坡度#%扇面平均坡度#%扇顶砂砾粗向扇缘泥沙变细老村多在扇缘近年有人在扇顶近河处新建仓库#判定谷口外地貌类型并说明沉积开始的两项动力变化#分#描述扇面物质河道和地形的空间变化#分#评价仓库与老村区位并提出合理避险措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_98b72a415a9df835' AND q_id<>'art_hubei_hg_v1_geo_p03_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q16_r1', 'geo', '地理要素与采分默写', '知识2 河流地貌 · 要点1', '河流出山口、坡度下降后常形成________', '河流出山口、坡度下降后常形成冲积扇', '题目坐标：第3套第16题，第1节 常见地貌类型 P66。', '基础', 75, 'senior_geo_c7_i2', 'art_hubei_hg_v1_geo_p03_q16', 'art_hubei_hg_v1', '61dbe96106057e8f664ebe5dad47c6ba586fe2723cd510581dc0d7a255d5018f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_98b72a415a9df835')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='61dbe96106057e8f664ebe5dad47c6ba586fe2723cd510581dc0d7a255d5018f' AND item_id<>'art_hubei_hg_v1_geo_p03_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q16_r2', 'geo', '地理要素与采分默写', '知识2 河流地貌 · 要点2', '冲积扇沉积颗粒总体从扇顶向扇缘________', '冲积扇沉积颗粒总体从扇顶向扇缘变细', '题目坐标：第3套第16题，第1节 常见地貌类型 P66。', '基础', 75, 'senior_geo_c7_i2', 'art_hubei_hg_v1_geo_p03_q16', 'art_hubei_hg_v1', 'c13330172db315012abc317486d08ec4e83673452bc7ece7d1edb338a88d9a6c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_98b72a415a9df835')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c13330172db315012abc317486d08ec4e83673452bc7ece7d1edb338a88d9a6c' AND item_id<>'art_hubei_hg_v1_geo_p03_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p03_q16_svg', 'senior', 'geo', 'senior_geo_c7_i2', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第03套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="山口冲积扇的沉积粒径分选">
  <title>山口冲积扇的沉积粒径分选</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><path d="M222 15H378L333 61H267Z" fill="#c7b596" stroke="#183b4b" stroke-width="2"/><path d="M300 62Q213 82 108 193Q300 230 492 193Q389 86 300 62Z" fill="#ead8b6" stroke="#183b4b" stroke-width="2"/>
     <path d="M295 17L300 62Q302 110 362 165Q412 187 457 193M300 62Q266 89 231 125L178 193M300 64Q298 134 281 203" stroke="#246887" stroke-width="3" fill="none"/>
     <g fill="#856447"><circle cx="271" cy="84" r="9"/><circle cx="321" cy="91" r="7"/><circle cx="302" cy="110" r="6"/><circle cx="264" cy="122" r="5"/><circle cx="343" cy="122" r="5"/><circle cx="224" cy="166" r="3"/><circle cx="266" cy="179" r="2"/><circle cx="318" cy="181" r="3"/><circle cx="404" cy="192" r="2"/><circle cx="361" cy="196" r="2"/></g>
     <text x="391" y="40" fill="#183b4b">山谷狭窄陡峻</text><text x="382" y="92" fill="#183b4b">谷口｜扇顶较粗</text><text x="18" y="173" fill="#183b4b">扇缘颗粒较细</text><text x="17" y="207" fill="#183b4b">坡降减小，流水分散</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第03套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p03_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q17', 'senior', 'geo', 'senior_geo_c12_i10', '中等', '解答', '武汉一电子产业园由单一装配向研发、生产和检验配套转变。
教学模拟资料：园内拥有配套零件企业、检测中心和高校联合实验室，邻接高速互通；装配环节用工多，核心研发环节对工程师需求大，早晚进园通勤拥堵。
（1）说明产业园对供应、交通和技术三个方面的区位优势。（6分）
（2）对照装配与研发，解释区位因素作用不同及园区集聚效益。（6分）
（3）提出完善交通、留住人才和分散供应风险的措施。（6分）', '[]', '（1）邻近供应商缩短配套周转时间并降低协调、物流成本【2分】；便于成品对外运输和零件快速调入【2分】；科研合作便利技术转移，并提供工程技术人才来源【2分】
（2）装配一般更重视劳动力供给数量和成本【2分】；研发更加依赖高技能人才、实验条件和知识交流【2分】；集聚企业共用检测设备与技术服务，降低单家固定投入【2分】
（3）增设公交接驳、错峰通勤并提高步行接续【2分】；扩大产学研培养和生活服务供给，提高人才留存【2分】；识别关键部件并发展两地或多家供货来源，减少单点中断【2分】', '【区域定位与空间尺度】
武汉一电子产业园由单一装配向研发、生产和检验配套转变。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：武汉一电子产业园由单一装配向研发、生产和检验配套转变。
教学模拟资料：园内拥有配套零件企业、检测中心和高校联合实验室，邻接高速互通；装配环节用工多，核心研发环节对工程师需求大，早晚进园通勤拥堵。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
电子制造和研发对配件、检验与技术需求并存 → 产业园集聚供应商、物流与科研检测设施 → 降低配套成本并促进创新，通勤和单点供应风险仍需治理。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。电子制造和研发对配件、检验与技术需求并存 → 产业园集聚供应商、物流与科研检测设施 → 降低配套成本并促进创新，通勤和单点供应风险仍需治理

【评分细则拆解与踩点诊断】
第1问【6分】 说明产业园对供应、交通和技术三个方面的区位优势。
配套零件企业 → 产业联系 → 邻近供应商缩短配套周转时间并降低协调、物流成本【2分】
高速互通 → 运输条件 → 便于成品对外运输和零件快速调入【2分】
高校联合实验室 → 技术人才 → 科研合作便利技术转移，并提供工程技术人才来源【2分】
第2问【6分】 对照装配与研发，解释区位因素作用不同及园区集聚效益。
装配环节用工多 → 劳动力数量 → 装配一般更重视劳动力供给数量和成本【2分】
核心研发环节对工程师需求大 → 劳动力素质与技术 → 研发更加依赖高技能人才、实验条件和知识交流【2分】
检测中心 → 共享公共服务 → 集聚企业共用检测设备与技术服务，降低单家固定投入【2分】
第3问【6分】 提出完善交通、留住人才和分散供应风险的措施。
早晚进园通勤拥堵 → 交通治理 → 增设公交接驳、错峰通勤并提高步行接续【2分】
高校联合实验室 → 人才服务 → 扩大产学研培养和生活服务供给，提高人才留存【2分】
配套零件企业 → 供应链韧性 → 识别关键部件并发展两地或多家供货来源，减少单点中断【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第2节 工业区位因素及其变化 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节工业区位因素及其变化】拓展1 工业集聚」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。电子制造和研发对配件、检验与技术需求并存 → 产业园集聚供应商、物流与科研检测设施 → 降低配套成本并促进创新，通勤和单点供应风险仍需治理
第1问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
第2问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
配套企业和检测中心在空间集中，是________现象｜参考：工业集聚
高技术研发尤其依赖劳动力________和科研条件｜参考：素质

【相关知识点】
专题12 产业区位因素 · 【第二节工业区位因素及其变化】拓展1 工业集聚。复盘可沿「电子制造和研发对配件、检验与技术需求并存」回到题干，比对其是否支持「降低配套成本并促进创新，通勤和单点供应风险仍需治理」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_0071ad024015b9c4', '武汉一电子产业园由单一装配向研发生产和检验配套转变教学模拟资料园内拥有配套零件企业检测中心和高校联合实验室邻接高速互通装配环节用工多核心研发环节对工程师需求大早晚进园通勤拥堵#说明产业园对供应交通和技术三个方面的区位优势#分#对照装配与研发解释区位因素作用不同及园区集聚效益#分#提出完善交通留住人才和分散供应风险的措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_0071ad024015b9c4' AND q_id<>'art_hubei_hg_v1_geo_p03_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q17_r1', 'geo', '地理要素与采分默写', '拓展1 工业集聚 · 要点1', '配套企业和检测中心在空间集中，是________现象', '配套企业和检测中心在空间集中，是工业集聚现象', '题目坐标：第3套第17题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i10', 'art_hubei_hg_v1_geo_p03_q17', 'art_hubei_hg_v1', 'df5c622948ecf5d51171864ce4951b62a6eedf0b142e5f85dd827c29c76d51a3'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_0071ad024015b9c4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='df5c622948ecf5d51171864ce4951b62a6eedf0b142e5f85dd827c29c76d51a3' AND item_id<>'art_hubei_hg_v1_geo_p03_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q17_r2', 'geo', '地理要素与采分默写', '拓展1 工业集聚 · 要点2', '高技术研发尤其依赖劳动力________和科研条件', '高技术研发尤其依赖劳动力素质和科研条件', '题目坐标：第3套第17题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i10', 'art_hubei_hg_v1_geo_p03_q17', 'art_hubei_hg_v1', 'a9763a99dd4e45006f4b4747e215f80f55dc1c5495e6ac7f216f29ec898c8ee5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_0071ad024015b9c4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a9763a99dd4e45006f4b4747e215f80f55dc1c5495e6ac7f216f29ec898c8ee5' AND item_id<>'art_hubei_hg_v1_geo_p03_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p03_q18', 'senior', 'geo', 'senior_geo_c21_i9', '中等', '解答', '贵州某喀斯特坡地多年开垦后出现土层变薄、石块裸露。
教学模拟样区：恢复前后植被覆盖率分别为35%和55%；强降雨时薄土从坡面流失，部分水沿裂隙下渗。村庄需要维持基本耕地和生计。
（1）求植被覆盖率增加值（注明单位），再概括石块裸露的两个原因。（7分）
（2）说明治理怎样改变水土、生产及生态联系。（6分）
（3）从坡地恢复、耕地利用及农户收益三方面提出治理方案。（6分）', '[]', '（1）写出55%－35%、结果20、单位百分点，各1分【3分】；强降雨形成坡面径流，剥蚀本来较薄的土壤【2分】；陡坡反复耕作降低植被覆盖，土壤失去拦截和根系固土保护【2分】
（2）恢复植被后冠层和枯落物减缓地表径流，根系加固土壤【2分】；喀斯特地区渗漏较强，需结合小型集水设施缓解适度农业用水不足【2分】；坡土流失使耕作不稳，保护剩余土壤有助于减少贫困与继续开垦的恶性循环【2分】
（3）陡坡退耕恢复本地植被并避免新开垦【2分】；缓坡、谷地适度耕作，采取等高措施和小型蓄水【2分】；开展农技培训、发展适地林果并落实生态补偿，减少对陡坡开垦依赖【2分】', '【区域定位与空间尺度】
贵州某喀斯特坡地多年开垦后出现土层变薄、石块裸露。 资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。

【图文信息解码（审题破局点）】
材料与设问：贵州某喀斯特坡地多年开垦后出现土层变薄、石块裸露。
教学模拟样区：恢复前后植被覆盖率分别为35%和55%；强降雨时薄土从坡面流失，部分水沿裂隙下渗。村庄需要维持基本耕地和生计。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
喀斯特坡地土层薄、开垦和强雨增强侵蚀 → 植被减少导致保土能力下降，裂隙渗漏使地表供水有限 → 石漠化加重，分区恢复植被和适地生产可缓解退化。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。喀斯特坡地土层薄、开垦和强雨增强侵蚀 → 植被减少导致保土能力下降，裂隙渗漏使地表供水有限 → 石漠化加重，分区恢复植被和适地生产可缓解退化

【评分细则拆解与踩点诊断】
第1问【7分】 求植被覆盖率增加值（注明单位），再概括石块裸露的两个原因。
35%和55% → 覆盖率变化 → 写出55%－35%、结果20、单位百分点，各1分【3分】
薄土从坡面流失 → 地表径流侵蚀 → 强降雨形成坡面径流，剥蚀本来较薄的土壤【2分】
多年开垦 → 植被破坏 → 陡坡反复耕作降低植被覆盖，土壤失去拦截和根系固土保护【2分】
第2问【6分】 说明治理怎样改变水土、生产及生态联系。
植被覆盖率 → 保土截流 → 恢复植被后冠层和枯落物减缓地表径流，根系加固土壤【2分】
部分水沿裂隙下渗 → 地表供水有限 → 喀斯特地区渗漏较强，需结合小型集水设施缓解适度农业用水不足【2分】
石块裸露 → 生态生产反馈 → 坡土流失使耕作不稳，保护剩余土壤有助于减少贫困与继续开垦的恶性循环【2分】
第3问【6分】 从坡地恢复、耕地利用及农户收益三方面提出治理方案。
喀斯特坡地 → 分坡度保护 → 陡坡退耕恢复本地植被并避免新开垦【2分】
维持基本耕地 → 优化农业空间 → 缓坡、谷地适度耕作，采取等高措施和小型蓄水【2分】
村庄需要维持基本耕地和生计 → 生态生计 → 开展农技培训、发展适地林果并落实生态补偿，减少对陡坡开垦依赖【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第2章 资源、环境与区域发展 · 第2节 生态脆弱区的综合治理 · P23 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节生态脆弱区的综合治理】拓展2 我国区域生态环境问题的分析方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。喀斯特坡地土层薄、开垦和强雨增强侵蚀 → 植被减少导致保土能力下降，裂隙渗漏使地表供水有限 → 石漠化加重，分区恢复植被和适地生产可缓解退化
第1问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
喀斯特坡地土层流失、基岩大面积裸露的退化现象称________｜参考：石漠化
坡面植被根系增加可强化土壤的________作用｜参考：固持

【相关知识点】
专题21 资源、环境与区域发展 · 【第二节生态脆弱区的综合治理】拓展2 我国区域生态环境问题的分析方法。复盘可沿「喀斯特坡地土层薄、开垦和强雨增强侵蚀」回到题干，比对其是否支持「石漠化加重，分区恢复植被和适地生产可缓解退化」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第03套', '湖北原创模拟', 'approved', 'fp_bdc2699feac731a7', '贵州某喀斯特坡地多年开垦后出现土层变薄石块裸露教学模拟样区恢复前后植被覆盖率分别为#%和#%强降雨时薄土从坡面流失部分水沿裂隙下渗村庄需要维持基本耕地和生计#求植被覆盖率增加值注明单位再概括石块裸露的两个原因#分#说明治理怎样改变水土生产及生态联系#分#从坡地恢复耕地利用及农户收益三方面提出治理方案#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第03套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_bdc2699feac731a7' AND q_id<>'art_hubei_hg_v1_geo_p03_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q18_r1', 'geo', '地理要素与采分默写', '拓展2 我国区域生态环境问题的分析方法 · 要点1', '喀斯特坡地土层流失、基岩大面积裸露的退化现象称________', '喀斯特坡地土层流失、基岩大面积裸露的退化现象称石漠化', '题目坐标：第3套第18题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i9', 'art_hubei_hg_v1_geo_p03_q18', 'art_hubei_hg_v1', 'e0e913746569bb32f0a6b0832e67f1151bf5f16428ccb476cf707b26958a1f07'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_bdc2699feac731a7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e0e913746569bb32f0a6b0832e67f1151bf5f16428ccb476cf707b26958a1f07' AND item_id<>'art_hubei_hg_v1_geo_p03_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p03_q18_r2', 'geo', '地理要素与采分默写', '拓展2 我国区域生态环境问题的分析方法 · 要点2', '坡面植被根系增加可强化土壤的________作用', '坡面植被根系增加可强化土壤的固持作用', '题目坐标：第3套第18题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i9', 'art_hubei_hg_v1_geo_p03_q18', 'art_hubei_hg_v1', '75bc347ad9b7f5f05f82e498676aef8d17f08c9438c3f7625e03dcab584e29e0'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p03_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第03套' AND text_hash='fp_bdc2699feac731a7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p03_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p03_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='75bc347ad9b7f5f05f82e498676aef8d17f08c9438c3f7625e03dcab584e29e0' AND item_id<>'art_hubei_hg_v1_geo_p03_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第04套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q01', 'senior', 'geo', 'senior_geo_c16_i10', '基础', '选择', '沿一条公路横剖面发现同一套砂页岩层在甲处向上拱，两翼倾向远离轴部，甲核部老、现为空谷；乙处岩层下弯，两翼倾向轴部，核部新且地表高，调查见乙处岩层较坚硬。
判断甲、乙构造类型分别是什么？', '["A. 甲向斜、乙背斜","B. 甲背斜、乙向斜","C. 甲乙均属背斜，因为都见砂页岩","D. 甲乙均属断层，因为地势有差别"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：沿一条公路横剖面发现同一套砂页岩层在甲处向上拱，两翼倾向远离轴部，甲核部老、现为空谷；乙处岩层下弯，两翼倾向轴部，核部新且地表高，调查见乙处岩层较坚硬。
判断甲、乙构造类型分别是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
读两翼倾向和岩层新老 → 判上拱与下弯 → 识别背斜和向斜。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。上拱且核老翼新对应背斜，下弯且核新翼老对应向斜。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜用现今谷山反推岩层褶皱，忽略产状和新老。
B项｜正确依据｜上拱且核老翼新对应背斜，下弯且核新翼老对应向斜。
C项｜尺度错判｜岩石类别一致并不代表构造相同。
D项｜条件忽略｜岩层连续弯曲，未有断裂错动证据。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第2节 构造地貌的形成 · P26 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节构造地貌的形成】拓展1 地质构造的判读方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。上拱且核老翼新对应背斜，下弯且核新翼老对应向斜。
背斜常见核部________于翼部。｜参考：老
向斜的两翼倾向朝向________。｜参考：轴部

【相关知识点】
专题16 地表形态的塑造 · 【第二节构造地貌的形成】拓展1 地质构造的判读方法。复盘可沿「读两翼倾向和岩层新老」回到题干，比对其是否支持「识别背斜和向斜」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_a409215b4204d089', '沿一条公路横剖面发现同一套砂页岩层在甲处向上拱两翼倾向远离轴部甲核部老现为空谷乙处岩层下弯两翼倾向轴部核部新且地表高调查见乙处岩层较坚硬判断甲乙构造类型分别是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a409215b4204d089' AND q_id<>'art_hubei_hg_v1_geo_p04_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q01_r1', 'geo', '地理要素与采分默写', '拓展1 地质构造的判读方法 · 要点1', '背斜常见核部________于翼部。', '背斜常见核部老于翼部。', '题目坐标：第4套第1题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i10', 'art_hubei_hg_v1_geo_p04_q01', 'art_hubei_hg_v1', 'de9fa8ed1c5a89bac0406b0265ee8113731015d182a1d23d2c3d81660c7b141e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_a409215b4204d089')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='de9fa8ed1c5a89bac0406b0265ee8113731015d182a1d23d2c3d81660c7b141e' AND item_id<>'art_hubei_hg_v1_geo_p04_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q01_r2', 'geo', '地理要素与采分默写', '拓展1 地质构造的判读方法 · 要点2', '向斜的两翼倾向朝向________。', '向斜的两翼倾向朝向轴部。', '题目坐标：第4套第1题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i10', 'art_hubei_hg_v1_geo_p04_q01', 'art_hubei_hg_v1', 'f4adeb80791ae92ed3208efbc6bb7c39254a1c16c703b822aab40e2b50c7b242'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_a409215b4204d089')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f4adeb80791ae92ed3208efbc6bb7c39254a1c16c703b822aab40e2b50c7b242' AND item_id<>'art_hubei_hg_v1_geo_p04_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q01_svg', 'senior', 'geo', 'senior_geo_c16_i10', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="同一岩层褶皱剖面（形态与地势分开读）"><title>同一岩层褶皱剖面（形态与地势分开读）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">同一岩层褶皱剖面（形态与地势分开读）</text><path d="M18 137Q93 151 145 130T250 130Q323 150 360 114T578 139" stroke="#7d978a" stroke-width="3" fill="none"/><path d="M18 157Q100 159 150 105T260 151Q329 198 384 155T578 153" stroke="#345e74" stroke-width="3" fill="none"/><path d="M18 182Q100 184 151 131T261 175Q329 223 385 179T578 178" stroke="#ae7538" stroke-width="3" fill="none"/><path d="M156 49V150M326 49V188" stroke="#a73724" stroke-dasharray="5 4"/><text x="111" y="47">岩层上拱</text><text x="292" y="47">岩层下弯</text><text x="413" y="109">现今地表线</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q02', 'senior', 'geo', 'senior_geo_c16_i7', '基础', '选择', '沿一条公路横剖面发现同一套砂页岩层在甲处向上拱，两翼倾向远离轴部，甲核部老、现为空谷；乙处岩层下弯，两翼倾向轴部，核部新且地表高，调查见乙处岩层较坚硬。
甲形成谷、乙形成山的最合理解释是？', '["A. 向斜永远形成山且不受岩性影响","B. 甲核部老就说明整块地壳仍在主动抬升","C. 甲顶部容易破裂受侵蚀，乙坚硬岩层抗蚀，形成地形倒置","D. 现在乙海拔高就证明其岩层一定上拱"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：沿一条公路横剖面发现同一套砂页岩层在甲处向上拱，两翼倾向远离轴部，甲核部老、现为空谷；乙处岩层下弯，两翼倾向轴部，核部新且地表高，调查见乙处岩层较坚硬。
甲形成谷、乙形成山的最合理解释是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
顶部破碎、岩性不同 → 差异侵蚀 → 背斜谷与向斜山。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。褶皱类型和今日地势不必一致，差异风化侵蚀可重塑地貌。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜本题需考虑材料所给乙岩性较硬，不能以个例否定一般机制。
B项｜尺度错判｜相对新老用于构造判读，不能证明近期抬升。
C项｜正确依据｜褶皱类型和今日地势不必一致，差异风化侵蚀可重塑地貌。
D项｜条件忽略｜地势为外部地貌，岩层实际下弯。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第2节 构造地貌的形成 · P26 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节构造地貌的形成】知识1 地质构造与地貌」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。褶皱类型和今日地势不必一致，差异风化侵蚀可重塑地貌。
因差异侵蚀出现背斜谷和向斜山可称地形________。｜参考：倒置
地形起伏是内力和外力共同作用，需结合岩性的________。｜参考：抗蚀性

【相关知识点】
专题16 地表形态的塑造 · 【第二节构造地貌的形成】知识1 地质构造与地貌。复盘可沿「顶部破碎、岩性不同」回到题干，比对其是否支持「背斜谷与向斜山」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_f0afacc8cecdd414', '沿一条公路横剖面发现同一套砂页岩层在甲处向上拱两翼倾向远离轴部甲核部老现为空谷乙处岩层下弯两翼倾向轴部核部新且地表高调查见乙处岩层较坚硬甲形成谷乙形成山的最合理解释是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_f0afacc8cecdd414' AND q_id<>'art_hubei_hg_v1_geo_p04_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q02_r1', 'geo', '地理要素与采分默写', '知识1 地质构造与地貌 · 要点1', '因差异侵蚀出现背斜谷和向斜山可称地形________。', '因差异侵蚀出现背斜谷和向斜山可称地形倒置。', '题目坐标：第4套第2题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i7', 'art_hubei_hg_v1_geo_p04_q02', 'art_hubei_hg_v1', 'cd6c8de1aa6b6750cce50905e8be3804681c76d0bb85ffa84d0a415b540d5c71'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_f0afacc8cecdd414')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='cd6c8de1aa6b6750cce50905e8be3804681c76d0bb85ffa84d0a415b540d5c71' AND item_id<>'art_hubei_hg_v1_geo_p04_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q02_r2', 'geo', '地理要素与采分默写', '知识1 地质构造与地貌 · 要点2', '地形起伏是内力和外力共同作用，需结合岩性的________。', '地形起伏是内力和外力共同作用，需结合岩性的抗蚀性。', '题目坐标：第4套第2题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i7', 'art_hubei_hg_v1_geo_p04_q02', 'art_hubei_hg_v1', '24b96150e93aa4cb2983de346f9bea94fea73d5ae8255b96b6a90f9eb2dd674a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_f0afacc8cecdd414')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='24b96150e93aa4cb2983de346f9bea94fea73d5ae8255b96b6a90f9eb2dd674a' AND item_id<>'art_hubei_hg_v1_geo_p04_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q02_svg', 'senior', 'geo', 'senior_geo_c16_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="同一岩层褶皱剖面（形态与地势分开读）"><title>同一岩层褶皱剖面（形态与地势分开读）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">同一岩层褶皱剖面（形态与地势分开读）</text><path d="M18 137Q93 151 145 130T250 130Q323 150 360 114T578 139" stroke="#7d978a" stroke-width="3" fill="none"/><path d="M18 157Q100 159 150 105T260 151Q329 198 384 155T578 153" stroke="#345e74" stroke-width="3" fill="none"/><path d="M18 182Q100 184 151 131T261 175Q329 223 385 179T578 178" stroke="#ae7538" stroke-width="3" fill="none"/><path d="M156 49V150M326 49V188" stroke="#a73724" stroke-dasharray="5 4"/><text x="111" y="47">岩层上拱</text><text x="292" y="47">岩层下弯</text><text x="413" y="109">现今地表线</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q03', 'senior', 'geo', 'senior_geo_c16_i9', '中等', '选择', '沿一条公路横剖面发现同一套砂页岩层在甲处向上拱，两翼倾向远离轴部，甲核部老、现为空谷；乙处岩层下弯，两翼倾向轴部，核部新且地表高，调查见乙处岩层较坚硬。
修建公路若要评价穿山线路方案，除剖面构造外应优先详查哪组地质风险？', '["A. 全国海岸线长度与洋流流向","B. 游客平均消费和粮食市场价格","C. 砂岩颜色和沿线广告数量","D. 活动断裂、软弱含水夹层和滑坡体"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：沿一条公路横剖面发现同一套砂页岩层在甲处向上拱，两翼倾向远离轴部，甲核部老、现为空谷；乙处岩层下弯，两翼倾向轴部，核部新且地表高，调查见乙处岩层较坚硬。
修建公路若要评价穿山线路方案，除剖面构造外应优先详查哪组地质风险？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
确定地质构造 → 对照软弱带和含水层风险 → 优化避让与工程防护。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。涉及工程稳定、突水与边坡失稳风险，必须现场勘察。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜跟山地公路工程址的局地稳定性无关。
B项｜尺度错判｜可关系社会效益，但不直接判断施工地质灾害。
C项｜条件忽略｜颜色与广告不能替代力学、地下水条件调查。
D项｜正确依据｜涉及工程稳定、突水与边坡失稳风险，必须现场勘察。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第2节 构造地貌的形成 · P26 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节构造地貌的形成】知识3 山地对交通的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。涉及工程稳定、突水与边坡失稳风险，必须现场勘察。
山地道路选址不应只看最短距离，还应查明活动________。｜参考：断裂
评价边坡稳定性，可重点检查软弱夹层和________条件。｜参考：地下水

【相关知识点】
专题16 地表形态的塑造 · 【第二节构造地貌的形成】知识3 山地对交通的影响。复盘可沿「确定地质构造」回到题干，比对其是否支持「优化避让与工程防护」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_85680898ffbebe4e', '沿一条公路横剖面发现同一套砂页岩层在甲处向上拱两翼倾向远离轴部甲核部老现为空谷乙处岩层下弯两翼倾向轴部核部新且地表高调查见乙处岩层较坚硬修建公路若要评价穿山线路方案除剖面构造外应优先详查哪组地质风险'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_85680898ffbebe4e' AND q_id<>'art_hubei_hg_v1_geo_p04_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q03_r1', 'geo', '地理要素与采分默写', '知识3 山地对交通的影响 · 要点1', '山地道路选址不应只看最短距离，还应查明活动________。', '山地道路选址不应只看最短距离，还应查明活动断裂。', '题目坐标：第4套第3题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i9', 'art_hubei_hg_v1_geo_p04_q03', 'art_hubei_hg_v1', '5f6f896620d5e4389b976d1087917a24eaa6573f1d55621109046b2f8bedfa53'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_85680898ffbebe4e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='5f6f896620d5e4389b976d1087917a24eaa6573f1d55621109046b2f8bedfa53' AND item_id<>'art_hubei_hg_v1_geo_p04_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q03_r2', 'geo', '地理要素与采分默写', '知识3 山地对交通的影响 · 要点2', '评价边坡稳定性，可重点检查软弱夹层和________条件。', '评价边坡稳定性，可重点检查软弱夹层和地下水条件。', '题目坐标：第4套第3题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i9', 'art_hubei_hg_v1_geo_p04_q03', 'art_hubei_hg_v1', 'b3f6892fe2eb42e9d001800c3f14082c30c79157ce13bf800c79253a345dc891'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_85680898ffbebe4e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b3f6892fe2eb42e9d001800c3f14082c30c79157ce13bf800c79253a345dc891' AND item_id<>'art_hubei_hg_v1_geo_p04_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q03_svg', 'senior', 'geo', 'senior_geo_c16_i9', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="同一岩层褶皱剖面（形态与地势分开读）"><title>同一岩层褶皱剖面（形态与地势分开读）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">同一岩层褶皱剖面（形态与地势分开读）</text><path d="M18 137Q93 151 145 130T250 130Q323 150 360 114T578 139" stroke="#7d978a" stroke-width="3" fill="none"/><path d="M18 157Q100 159 150 105T260 151Q329 198 384 155T578 153" stroke="#345e74" stroke-width="3" fill="none"/><path d="M18 182Q100 184 151 131T261 175Q329 223 385 179T578 178" stroke="#ae7538" stroke-width="3" fill="none"/><path d="M156 49V150M326 49V188" stroke="#a73724" stroke-dasharray="5 4"/><text x="111" y="47">岩层上拱</text><text x="292" y="47">岩层下弯</text><text x="413" y="109">现今地表线</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q04', 'senior', 'geo', 'senior_geo_c15_i12', '基础', '选择', '北京时间对应120°E的地方时。某无云日从湖北110°E（甲）和东部125°E（乙）测太阳上中天现象。两地纬度相同，仅经度不同，忽略均时差。
当北京时间12:00时，甲、乙地方时分别约是多少？', '["A. 甲12:40、乙11:40","B. 甲11:20、乙12:20","C. 甲、乙均12:00","D. 甲11:00、乙13:00"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球的运动」所考的过程或区域联系。 使用地球运动规律时先确定半球、日期和当地经度。日变化、季节变化和地方时变化应分别判断，最后以空间位置或时间次序核对。

【图文信息解码（审题破局点）】
材料与设问：北京时间对应120°E的地方时。某无云日从湖北110°E（甲）和东部125°E（乙）测太阳上中天现象。两地纬度相同，仅经度不同，忽略均时差。
当北京时间12:00时，甲、乙地方时分别约是多少？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
辨基准120°E → 算东西经度差 → 按每度4分钟改正。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。甲比120°E偏西10°，地方时读数减40分钟；乙偏东5°，读数加20分钟。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜东西经加减方向反置。
B项｜正确依据｜甲比120°E偏西10°，地方时读数减40分钟；乙偏东5°，读数加20分钟。
C项｜尺度错判｜将标准时与各经线地方时混同。
D项｜条件忽略｜没有按1°经度相差4分钟计算。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第1章 地球的运动 · 第2节 地球运动的地理意义 · P7 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地球运动的地理意义】拓展1 时间的计算方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。甲比120°E偏西10°，地方时读数减40分钟；乙偏东5°，读数加20分钟。
地方时每差1°经度约差________分钟。｜参考：4
同一绝对时刻，东边经线上的地方时读数比西边________。｜参考：大

【相关知识点】
专题15 地球的运动 · 【第二节地球运动的地理意义】拓展1 时间的计算方法。复盘可沿「辨基准120°E」回到题干，比对其是否支持「按每度4分钟改正」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_d620177d7d891ac1', '北京时间对应#°e的地方时某无云日从湖北#°e甲和东部#°e乙测太阳上中天现象两地纬度相同仅经度不同忽略均时差当北京时间#:#时甲乙地方时分别约是多少'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_d620177d7d891ac1' AND q_id<>'art_hubei_hg_v1_geo_p04_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q04_r1', 'geo', '地理要素与采分默写', '拓展1 时间的计算方法 · 要点1', '地方时每差1°经度约差________分钟。', '地方时每差1°经度约差4分钟。', '题目坐标：第4套第4题，第2节 地球运动的地理意义 P7。', '基础', 75, 'senior_geo_c15_i12', 'art_hubei_hg_v1_geo_p04_q04', 'art_hubei_hg_v1', 'e8fe4ef05f15e7f8e62660e8a88d831637c9050234c0ed5d1fb2796fda285197'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c15_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_d620177d7d891ac1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e8fe4ef05f15e7f8e62660e8a88d831637c9050234c0ed5d1fb2796fda285197' AND item_id<>'art_hubei_hg_v1_geo_p04_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q04_r2', 'geo', '地理要素与采分默写', '拓展1 时间的计算方法 · 要点2', '同一绝对时刻，东边经线上的地方时读数比西边________。', '同一绝对时刻，东边经线上的地方时读数比西边大。', '题目坐标：第4套第4题，第2节 地球运动的地理意义 P7。', '基础', 75, 'senior_geo_c15_i12', 'art_hubei_hg_v1_geo_p04_q04', 'art_hubei_hg_v1', '343f75e9bb789b995985afa549f925981165d8db01b62899626662f0b83983da'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c15_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_d620177d7d891ac1')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='343f75e9bb789b995985afa549f925981165d8db01b62899626662f0b83983da' AND item_id<>'art_hubei_hg_v1_geo_p04_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q04_svg', 'senior', 'geo', 'senior_geo_c15_i12', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">辨基准120°E</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">算东西经度差</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">按每度4分钟改正</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q05', 'senior', 'geo', 'senior_geo_c15_i7', '基础', '选择', '北京时间对应120°E的地方时。某无云日从湖北110°E（甲）和东部125°E（乙）测太阳上中天现象。两地纬度相同，仅经度不同，忽略均时差。
同一天北京时间标记下，哪地太阳先上中天？', '["A. 甲地，因为它更靠西","B. 两地同步，因为同纬度","C. 乙地，乙所在经线更早迎来地方正午","D. 要按气温变化判断，无法仅凭经度讨论"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球的运动」所考的过程或区域联系。 使用地球运动规律时先确定半球、日期和当地经度。日变化、季节变化和地方时变化应分别判断，最后以空间位置或时间次序核对。

【图文信息解码（审题破局点）】
材料与设问：北京时间对应120°E的地方时。某无云日从湖北110°E（甲）和东部125°E（乙）测太阳上中天现象。两地纬度相同，仅经度不同，忽略均时差。
同一天北京时间标记下，哪地太阳先上中天？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
地球自西向东自转 → 东侧先迎太阳上中天 → 北京时间下乙地先出现正午。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。地球自西向东自转，东经度较大的经线先转到正午位置。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜与东边更早进入正午的规律相反。
B项｜尺度错判｜同纬度可有相同太阳高度及昼长，但正午时刻随经度变。
C项｜正确依据｜地球自西向东自转，东经度较大的经线先转到正午位置。
D项｜条件忽略｜题设已明确忽略均时差，地方正午与经度有关。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第1章 地球的运动 · 第2节 地球运动的地理意义 · P7 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地球运动的地理意义】知识1 昼夜交替和时差」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。地球自西向东自转，东经度较大的经线先转到正午位置。
太阳上中天所对应地方时约________时。｜参考：12
决定两地同一天正午出现先后的是经度和地球________。｜参考：自转方向

【相关知识点】
专题15 地球的运动 · 【第二节地球运动的地理意义】知识1 昼夜交替和时差。复盘可沿「地球自西向东自转」回到题干，比对其是否支持「北京时间下乙地先出现正午」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_e9128bf68c2dee9a', '北京时间对应#°e的地方时某无云日从湖北#°e甲和东部#°e乙测太阳上中天现象两地纬度相同仅经度不同忽略均时差同一天北京时间标记下哪地太阳先上中天'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e9128bf68c2dee9a' AND q_id<>'art_hubei_hg_v1_geo_p04_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q05_r1', 'geo', '地理要素与采分默写', '知识1 昼夜交替和时差 · 要点1', '太阳上中天所对应地方时约________时。', '太阳上中天所对应地方时约12时。', '题目坐标：第4套第5题，第2节 地球运动的地理意义 P7。', '基础', 75, 'senior_geo_c15_i7', 'art_hubei_hg_v1_geo_p04_q05', 'art_hubei_hg_v1', '6089ddfcf2e07064d7c03a594c9f19a0b513574b917c82a180bf55b831ffd67c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c15_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_e9128bf68c2dee9a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6089ddfcf2e07064d7c03a594c9f19a0b513574b917c82a180bf55b831ffd67c' AND item_id<>'art_hubei_hg_v1_geo_p04_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q05_r2', 'geo', '地理要素与采分默写', '知识1 昼夜交替和时差 · 要点2', '决定两地同一天正午出现先后的是经度和地球________。', '决定两地同一天正午出现先后的是经度和地球自转方向。', '题目坐标：第4套第5题，第2节 地球运动的地理意义 P7。', '基础', 75, 'senior_geo_c15_i7', 'art_hubei_hg_v1_geo_p04_q05', 'art_hubei_hg_v1', '167371cb9cc913bcda94093fedfc87d0305a6e41ca91352921f2752b14ceac78'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c15_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_e9128bf68c2dee9a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='167371cb9cc913bcda94093fedfc87d0305a6e41ca91352921f2752b14ceac78' AND item_id<>'art_hubei_hg_v1_geo_p04_q05_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q05_svg', 'senior', 'geo', 'senior_geo_c15_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第5题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">地球自西向东自转</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">东侧先迎太阳上中天</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">北京时间下乙地先出现</text><text x="418" y="131">正午</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q05' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q05_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q06', 'senior', 'geo', 'senior_geo_c15_i10', '中等', '选择', '北京时间对应120°E的地方时。某无云日从湖北110°E（甲）和东部125°E（乙）测太阳上中天现象。两地纬度相同，仅经度不同，忽略均时差。
在各自正午比较两地正午太阳高度，结论是什么？', '["A. 甲总更高，因为正午晚","B. 乙总更高，因为经度偏东","C. 必须知道白天云量才能求太阳高度","D. 近似相同，两地纬度相同且太阳赤纬当日相同"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球的运动」所考的过程或区域联系。 使用地球运动规律时先确定半球、日期和当地经度。日变化、季节变化和地方时变化应分别判断，最后以空间位置或时间次序核对。

【图文信息解码（审题破局点）】
材料与设问：北京时间对应120°E的地方时。某无云日从湖北110°E（甲）和东部125°E（乙）测太阳上中天现象。两地纬度相同，仅经度不同，忽略均时差。
在各自正午比较两地正午太阳高度，结论是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
同日同纬度 → 与太阳直射点纬度差相同 → 正午太阳高度近似一样。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。按公式90°减纬度差，不因二者地方正午钟表时刻不同而有明显差别。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜出现时间与太阳高度大小是不同空间关系。
B项｜尺度错判｜经度主要影响时刻，不是该公式的直接变量。
C项｜条件忽略｜太阳高度是几何角，不等于辐射强度。
D项｜正确依据｜按公式90°减纬度差，不因二者地方正午钟表时刻不同而有明显差别。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第1章 地球的运动 · 第2节 地球运动的地理意义 · P7 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地球运动的地理意义】知识4 正午太阳高度的变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。按公式90°减纬度差，不因二者地方正午钟表时刻不同而有明显差别。
正午太阳高度的主要几何变量包括观测地纬度和太阳________。｜参考：直射点纬度
高低关系判据与两地地方正午的出现________无关。｜参考：先后

【相关知识点】
专题15 地球的运动 · 【第二节地球运动的地理意义】知识4 正午太阳高度的变化。复盘可沿「同日同纬度」回到题干，比对其是否支持「正午太阳高度近似一样」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_472fb8ad92558b93', '北京时间对应#°e的地方时某无云日从湖北#°e甲和东部#°e乙测太阳上中天现象两地纬度相同仅经度不同忽略均时差在各自正午比较两地正午太阳高度结论是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_472fb8ad92558b93' AND q_id<>'art_hubei_hg_v1_geo_p04_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q06_r1', 'geo', '地理要素与采分默写', '知识4 正午太阳高度的变化 · 要点1', '正午太阳高度的主要几何变量包括观测地纬度和太阳________。', '正午太阳高度的主要几何变量包括观测地纬度和太阳直射点纬度。', '题目坐标：第4套第6题，第2节 地球运动的地理意义 P7。', '基础', 75, 'senior_geo_c15_i10', 'art_hubei_hg_v1_geo_p04_q06', 'art_hubei_hg_v1', 'b4a9c76a0c02c033a63bc77ffa9734bc151741b9124659b69a9d4979c0f03762'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c15_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_472fb8ad92558b93')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b4a9c76a0c02c033a63bc77ffa9734bc151741b9124659b69a9d4979c0f03762' AND item_id<>'art_hubei_hg_v1_geo_p04_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q06_r2', 'geo', '地理要素与采分默写', '知识4 正午太阳高度的变化 · 要点2', '高低关系判据与两地地方正午的出现________无关。', '高低关系判据与两地地方正午的出现先后无关。', '题目坐标：第4套第6题，第2节 地球运动的地理意义 P7。', '基础', 75, 'senior_geo_c15_i10', 'art_hubei_hg_v1_geo_p04_q06', 'art_hubei_hg_v1', '8602dd8089e184dabe0503e45f7a4ffb6ec51fe813a1915bfd2106575c47c5c6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c15_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_472fb8ad92558b93')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8602dd8089e184dabe0503e45f7a4ffb6ec51fe813a1915bfd2106575c47c5c6' AND item_id<>'art_hubei_hg_v1_geo_p04_q06_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q06_svg', 'senior', 'geo', 'senior_geo_c15_i10', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第6题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">同日同纬度</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">与太阳直射点纬度差相</text><text x="227" y="131">同</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">正午太阳高度近似一样</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q06' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q06_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q07', 'senior', 'geo', 'senior_geo_c13_i5', '基础', '选择', '两县拟联建山谷冷链物流点。方案甲占用低地洪水通道、紧靠既有高速连接线；方案乙退至高阶地并可接入货运支线，普通道路里程多5千米；方案丙上山后穿滑坡敏感带，距两县均较近。易腐货物要求全天通达且场站不宜受淹。
考虑风险与综合交通衔接，优先选择的方案是？', '["A. 乙，阶地避洪且可联通货运支线","B. 甲，只要临高速就不存在中断风险","C. 丙，几何距离近就足以抵消滑坡危险","D. 三处等效，只看两县直线距离"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「交通运输布局与区域发展」所考的过程或区域联系。 交通影响要指出联系的是哪些节点、运输什么和通达性如何改变。线路布局兼顾需求、工程条件和环境约束，不能仅凭直线距离判断实际成本。

【图文信息解码（审题破局点）】
材料与设问：两县拟联建山谷冷链物流点。方案甲占用低地洪水通道、紧靠既有高速连接线；方案乙退至高阶地并可接入货运支线，普通道路里程多5千米；方案丙上山后穿滑坡敏感带，距两县均较近。易腐货物要求全天通达且场站不宜受淹。
考虑风险与综合交通衔接，优先选择的方案是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
排除洪道和敏感坡带 → 比较陆路衔接与运输冗余 → 乙的可靠性和换装条件占优。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。5千米绕行成本小于洪水或滑坡中断风险，乙还保有换装条件。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜5千米绕行成本小于洪水或滑坡中断风险，乙还保有换装条件。
B项｜因果倒置｜场站低洼占洪道，风险约束仍在。
C项｜尺度错判｜全天可靠要求下，距离不是唯一判据。
D项｜条件忽略｜道路衔接与风险对场站都是必要约束。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第4章 交通运输布局与区域发展 · 第1节 区域发展对交通运输布局的影响 · P80 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节区域发展对交通运输布局的影响】拓展2 交通运输点的选址」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。5千米绕行成本小于洪水或滑坡中断风险，乙还保有换装条件。
运输站点选择要比较交通效率和自然灾害________。｜参考：风险
中低纬山谷考虑洪水侵淹宜选择相对________的平缓面。｜参考：较高阶地

【相关知识点】
专题13 交通运输布局与区域发展 · 【第一节区域发展对交通运输布局的影响】拓展2 交通运输点的选址。复盘可沿「排除洪道和敏感坡带」回到题干，比对其是否支持「乙的可靠性和换装条件占优」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_91c00ec79a001749', '两县拟联建山谷冷链物流点方案甲占用低地洪水通道紧靠既有高速连接线方案乙退至高阶地并可接入货运支线普通道路里程多#千米方案丙上山后穿滑坡敏感带距两县均较近易腐货物要求全天通达且场站不宜受淹考虑风险与综合交通衔接优先选择的方案是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_91c00ec79a001749' AND q_id<>'art_hubei_hg_v1_geo_p04_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q07_r1', 'geo', '地理要素与采分默写', '拓展2 交通运输点的选址 · 要点1', '运输站点选择要比较交通效率和自然灾害________。', '运输站点选择要比较交通效率和自然灾害风险。', '题目坐标：第4套第7题，第1节 区域发展对交通运输布局的影响 P80。', '基础', 75, 'senior_geo_c13_i5', 'art_hubei_hg_v1_geo_p04_q07', 'art_hubei_hg_v1', '210bb0eb214a39c801cfde294b9a177fe0e8c14a07f34adf8d5f0029a270683f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_91c00ec79a001749')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='210bb0eb214a39c801cfde294b9a177fe0e8c14a07f34adf8d5f0029a270683f' AND item_id<>'art_hubei_hg_v1_geo_p04_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q07_r2', 'geo', '地理要素与采分默写', '拓展2 交通运输点的选址 · 要点2', '中低纬山谷考虑洪水侵淹宜选择相对________的平缓面。', '中低纬山谷考虑洪水侵淹宜选择相对较高阶地的平缓面。', '题目坐标：第4套第7题，第1节 区域发展对交通运输布局的影响 P80。', '基础', 75, 'senior_geo_c13_i5', 'art_hubei_hg_v1_geo_p04_q07', 'art_hubei_hg_v1', 'f2371deb46e9251e4c312404a0facfafd1da3e724bfd95421b92e770a4cddf73'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_91c00ec79a001749')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f2371deb46e9251e4c312404a0facfafd1da3e724bfd95421b92e770a4cddf73' AND item_id<>'art_hubei_hg_v1_geo_p04_q07_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q08', 'senior', 'geo', 'senior_geo_c13_i4', '基础', '选择', '两县拟联建山谷冷链物流点。方案甲占用低地洪水通道、紧靠既有高速连接线；方案乙退至高阶地并可接入货运支线，普通道路里程多5千米；方案丙上山后穿滑坡敏感带，距两县均较近。易腐货物要求全天通达且场站不宜受淹。
乙点试营运时，少量急待送达县城的鲜鱼首先适合哪种运输组织？', '["A. 全部装满火车后才能发运","B. 只用内河散货船运输且无需制冷","C. 短程冷藏货车按需直送","D. 固定用航空作为所有县内件运输"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「交通运输布局与区域发展」所考的过程或区域联系。 交通影响要指出联系的是哪些节点、运输什么和通达性如何改变。线路布局兼顾需求、工程条件和环境约束，不能仅凭直线距离判断实际成本。

【图文信息解码（审题破局点）】
材料与设问：两县拟联建山谷冷链物流点。方案甲占用低地洪水通道、紧靠既有高速连接线；方案乙退至高阶地并可接入货运支线，普通道路里程多5千米；方案丙上山后穿滑坡敏感带，距两县均较近。易腐货物要求全天通达且场站不宜受淹。
乙点试营运时，少量急待送达县城的鲜鱼首先适合哪种运输组织？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
小批量、急件、易腐 → 要求低等待和门到门 → 短程公路冷运最合适。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。短距离、小批量和高时效适合公路门到门，并保持冷链。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜等待集货与两次倒装对少量急件不利。
B项｜尺度错判｜低时速与生鲜保鲜要求不符。
C项｜正确依据｜短距离、小批量和高时效适合公路门到门，并保持冷链。
D项｜条件忽略｜题内只有短程县城运输，手续与成本不匹配。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第4章 交通运输布局与区域发展 · 第1节 区域发展对交通运输布局的影响 · P80 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节区域发展对交通运输布局的影响】拓展1 交通运输方式的选择」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。短距离、小批量和高时效适合公路门到门，并保持冷链。
选择运输方式应看货类、运距和________。｜参考：时效
少量近程门到门运输最常用________。｜参考：公路运输

【相关知识点】
专题13 交通运输布局与区域发展 · 【第一节区域发展对交通运输布局的影响】拓展1 交通运输方式的选择。复盘可沿「小批量、急件、易腐」回到题干，比对其是否支持「短程公路冷运最合适」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_7d5c75bc99edd5d2', '两县拟联建山谷冷链物流点方案甲占用低地洪水通道紧靠既有高速连接线方案乙退至高阶地并可接入货运支线普通道路里程多#千米方案丙上山后穿滑坡敏感带距两县均较近易腐货物要求全天通达且场站不宜受淹乙点试营运时少量急待送达县城的鲜鱼首先适合哪种运输组织'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7d5c75bc99edd5d2' AND q_id<>'art_hubei_hg_v1_geo_p04_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q08_r1', 'geo', '地理要素与采分默写', '拓展1 交通运输方式的选择 · 要点1', '选择运输方式应看货类、运距和________。', '选择运输方式应看货类、运距和时效。', '题目坐标：第4套第8题，第1节 区域发展对交通运输布局的影响 P80。', '基础', 75, 'senior_geo_c13_i4', 'art_hubei_hg_v1_geo_p04_q08', 'art_hubei_hg_v1', 'bb9bc93a5d83003cbd78736c758590a881726cd39f8bafbb542d5fff0d348719'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_7d5c75bc99edd5d2')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='bb9bc93a5d83003cbd78736c758590a881726cd39f8bafbb542d5fff0d348719' AND item_id<>'art_hubei_hg_v1_geo_p04_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q08_r2', 'geo', '地理要素与采分默写', '拓展1 交通运输方式的选择 · 要点2', '少量近程门到门运输最常用________。', '少量近程门到门运输最常用公路运输。', '题目坐标：第4套第8题，第1节 区域发展对交通运输布局的影响 P80。', '基础', 75, 'senior_geo_c13_i4', 'art_hubei_hg_v1_geo_p04_q08', 'art_hubei_hg_v1', '97e2842aa5766f7aa307733218ec26aeb24396dd3741765f93c9b07d00a55020'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_7d5c75bc99edd5d2')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='97e2842aa5766f7aa307733218ec26aeb24396dd3741765f93c9b07d00a55020' AND item_id<>'art_hubei_hg_v1_geo_p04_q08_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q09', 'senior', 'geo', 'senior_geo_c13_i6', '中等', '选择', '两县拟联建山谷冷链物流点。方案甲占用低地洪水通道、紧靠既有高速连接线；方案乙退至高阶地并可接入货运支线，普通道路里程多5千米；方案丙上山后穿滑坡敏感带，距两县均较近。易腐货物要求全天通达且场站不宜受淹。
物流点建成后，两县农产品价格波动幅度下降的一个合理机制是？', '["A. 物流建设直接提高全国降水稳定性","B. 价格不再受任何天气灾害影响","C. 新场站使全部农户必须停止种植","D. 多渠道外销和短时低温储存分散鲜货集中上市冲击"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「交通运输布局与区域发展」所考的过程或区域联系。 交通影响要指出联系的是哪些节点、运输什么和通达性如何改变。线路布局兼顾需求、工程条件和环境约束，不能仅凭直线距离判断实际成本。

【图文信息解码（审题破局点）】
材料与设问：两县拟联建山谷冷链物流点。方案甲占用低地洪水通道、紧靠既有高速连接线；方案乙退至高阶地并可接入货运支线，普通道路里程多5千米；方案丙上山后穿滑坡敏感带，距两县均较近。易腐货物要求全天通达且场站不宜受淹。
物流点建成后，两县农产品价格波动幅度下降的一个合理机制是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
冷链和渠道改善 → 淡旺时间及空间分销更灵活 → 集中上市的跌价冲击可减弱。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。运输与储存提高供货调整余地，减少短时供需挤压。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜场站只改善货物运输和保存，不能控制全国尺度的降水波动。
B项｜尺度错判｜基础设施能缓冲，不能完全消除减产冲击。
C项｜条件忽略｜交通改善可促生产分工，不普遍意味着停止农业。
D项｜正确依据｜运输与储存提高供货调整余地，减少短时供需挤压。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第4章 交通运输布局与区域发展 · 第2节 交通运输布局对区域发展的影响 · P87 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节交通运输布局对区域发展的影响】知识1 促进区域经济发展」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。运输与储存提高供货调整余地，减少短时供需挤压。
冷链物流延长鲜货的________与可销售时间。｜参考：保质期
交通发展可通过扩展农产品________影响区域经济。｜参考：销售市场

【相关知识点】
专题13 交通运输布局与区域发展 · 【第二节交通运输布局对区域发展的影响】知识1 促进区域经济发展。复盘可沿「冷链和渠道改善」回到题干，比对其是否支持「集中上市的跌价冲击可减弱」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_09390f328c0afbf0', '两县拟联建山谷冷链物流点方案甲占用低地洪水通道紧靠既有高速连接线方案乙退至高阶地并可接入货运支线普通道路里程多#千米方案丙上山后穿滑坡敏感带距两县均较近易腐货物要求全天通达且场站不宜受淹物流点建成后两县农产品价格波动幅度下降的一个合理机制是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_09390f328c0afbf0' AND q_id<>'art_hubei_hg_v1_geo_p04_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q09_r1', 'geo', '地理要素与采分默写', '知识1 促进区域经济发展 · 要点1', '冷链物流延长鲜货的________与可销售时间。', '冷链物流延长鲜货的保质期与可销售时间。', '题目坐标：第4套第9题，第2节 交通运输布局对区域发展的影响 P87。', '基础', 75, 'senior_geo_c13_i6', 'art_hubei_hg_v1_geo_p04_q09', 'art_hubei_hg_v1', '8f1e5973254ed8ff0c32511865562bf831b466ae23e03d88d7382153e80756f2'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_09390f328c0afbf0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8f1e5973254ed8ff0c32511865562bf831b466ae23e03d88d7382153e80756f2' AND item_id<>'art_hubei_hg_v1_geo_p04_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q09_r2', 'geo', '地理要素与采分默写', '知识1 促进区域经济发展 · 要点2', '交通发展可通过扩展农产品________影响区域经济。', '交通发展可通过扩展农产品销售市场影响区域经济。', '题目坐标：第4套第9题，第2节 交通运输布局对区域发展的影响 P87。', '基础', 75, 'senior_geo_c13_i6', 'art_hubei_hg_v1_geo_p04_q09', 'art_hubei_hg_v1', '4993a4f58678458d311c2842ba03727dc8555b7ff65204197bfdde09a3c44914'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_09390f328c0afbf0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4993a4f58678458d311c2842ba03727dc8555b7ff65204197bfdde09a3c44914' AND item_id<>'art_hubei_hg_v1_geo_p04_q09_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q10', 'senior', 'geo', 'senior_geo_c12_i4', '基础', '选择', '鄂中稻区比较同田块两季育秧结果。早稻若直接露地播种，3月低温较常导致出苗不齐；试验户统一把秧盘放进保温育秧棚，4月气温稳定后集中移入大田。农户常遇4月连阴雨导致低洼田块积水多日。
采用棚内育秧的首要区位改良因素是？', '["A. 改善苗期热量与温度稳定性","B. 搬迁田块以寻找更远的批发市场","C. 提前使其在田间耐受长期深水","D. 因棚内机械耗工更大所以必有更多日照"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：鄂中稻区比较同田块两季育秧结果。早稻若直接露地播种，3月低温较常导致出苗不齐；试验户统一把秧盘放进保温育秧棚，4月气温稳定后集中移入大田。农户常遇4月连阴雨导致低洼田块积水多日。
采用棚内育秧的首要区位改良因素是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
早春天然热量不足 → 育秧棚提供更适宜温度 → 苗期低温限制减弱。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。育苗棚缓冲低温、减小温度突变，提高出苗整齐度。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜育苗棚缓冲低温、减小温度突变，提高出苗整齐度。
B项｜因果倒置｜问题出在苗期低温，不是销售位置。
C项｜尺度错判｜育苗保温不能替代后续排水与控灌。
D项｜条件忽略｜劳动力投入与日照不具这种因果。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第1节 农业区位因素及其变化 · P54 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「新型农业生产模式的推广」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。育苗棚缓冲低温、减小温度突变，提高出苗整齐度。
育秧棚能在一定程度上调整农业区位中的________条件。｜参考：热量
评价设施农业作用应明确其改变的是哪个生产________。｜参考：环节

【相关知识点】
专题12 产业区位因素 · 拓展1 新型农业生产模式的推广。复盘可沿「早春天然热量不足」回到题干，比对其是否支持「苗期低温限制减弱」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_de751a964417f5a4', '鄂中稻区比较同田块两季育秧结果早稻若直接露地播种#月低温较常导致出苗不齐试验户统一把秧盘放进保温育秧棚#月气温稳定后集中移入大田农户常遇#月连阴雨导致低洼田块积水多日采用棚内育秧的首要区位改良因素是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_de751a964417f5a4' AND q_id<>'art_hubei_hg_v1_geo_p04_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q10_r1', 'geo', '地理要素与采分默写', '拓展1 新型农业生产模式的推广 · 要点1', '育秧棚能在一定程度上调整农业区位中的________条件。', '育秧棚能在一定程度上调整农业区位中的热量条件。', '题目坐标：第4套第10题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i4', 'art_hubei_hg_v1_geo_p04_q10', 'art_hubei_hg_v1', '6dcc434cace02fd730d8803d775474356fd143879cc363d84e905228a25d9f36'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_de751a964417f5a4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6dcc434cace02fd730d8803d775474356fd143879cc363d84e905228a25d9f36' AND item_id<>'art_hubei_hg_v1_geo_p04_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q10_r2', 'geo', '地理要素与采分默写', '拓展1 新型农业生产模式的推广 · 要点2', '评价设施农业作用应明确其改变的是哪个生产________。', '评价设施农业作用应明确其改变的是哪个生产环节。', '题目坐标：第4套第10题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i4', 'art_hubei_hg_v1_geo_p04_q10', 'art_hubei_hg_v1', 'de05d8577697c4e07bd47fd3411072bca858559f72c21e7259cf37021200edc7'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_de751a964417f5a4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='de05d8577697c4e07bd47fd3411072bca858559f72c21e7259cf37021200edc7' AND item_id<>'art_hubei_hg_v1_geo_p04_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q11', 'senior', 'geo', 'senior_geo_c9_i1', '基础', '选择', '鄂中稻区比较同田块两季育秧结果。早稻若直接露地播种，3月低温较常导致出苗不齐；试验户统一把秧盘放进保温育秧棚，4月气温稳定后集中移入大田。农户常遇4月连阴雨导致低洼田块积水多日。
兼顾早稻作物喜水性与4月连阴雨，哪项田间措施最合理？', '["A. 所有田块长时间保持高水位越深越好","B. 疏通排水沟并分田块控制水深，雨后及时退水","C. 封堵出水口先让大田储满水","D. 每块水田提前深挖为常年鱼塘"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然灾害」所考的过程或区域联系。 灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。

【图文信息解码（审题破局点）】
材料与设问：鄂中稻区比较同田块两季育秧结果。早稻若直接露地播种，3月低温较常导致出苗不齐；试验户统一把秧盘放进保温育秧棚，4月气温稳定后集中移入大田。农户常遇4月连阴雨导致低洼田块积水多日。
兼顾早稻作物喜水性与4月连阴雨，哪项田间措施最合理？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
连续降雨积水过量 → 根部供氧不足 → 通沟排除超适宜水深。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。水稻喜水但长时深淹仍缺氧，低洼地需及时排出超量积水。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜忽视淹水与适宜灌溉的区别。
B项｜正确依据｜水稻喜水但长时深淹仍缺氧，低洼地需及时排出超量积水。
C项｜尺度错判｜连阴雨期间会令内涝风险进一步升高。
D项｜条件忽略｜改变了农业目标且不能管理当季秧田。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第6章 自然灾害 · 第1节 气象灾害 · P100 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节气象灾害】知识1 洪涝灾害」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。水稻喜水但长时深淹仍缺氧，低洼地需及时排出超量积水。
洪涝防范通常要求疏通田间________系统。｜参考：排水
水稻需水与适应长时间________并非同一条件。｜参考：深淹

【相关知识点】
专题09 自然灾害 · 【第一节气象灾害】知识1 洪涝灾害。复盘可沿「连续降雨积水过量」回到题干，比对其是否支持「通沟排除超适宜水深」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_35894a961ff70288', '鄂中稻区比较同田块两季育秧结果早稻若直接露地播种#月低温较常导致出苗不齐试验户统一把秧盘放进保温育秧棚#月气温稳定后集中移入大田农户常遇#月连阴雨导致低洼田块积水多日兼顾早稻作物喜水性与#月连阴雨哪项田间措施最合理'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_35894a961ff70288' AND q_id<>'art_hubei_hg_v1_geo_p04_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q11_r1', 'geo', '地理要素与采分默写', '知识1 洪涝灾害 · 要点1', '洪涝防范通常要求疏通田间________系统。', '洪涝防范通常要求疏通田间排水系统。', '题目坐标：第4套第11题，第1节 气象灾害 P100。', '基础', 75, 'senior_geo_c9_i1', 'art_hubei_hg_v1_geo_p04_q11', 'art_hubei_hg_v1', 'd01648d1a59b1be7e3319ba29d387f8afed6e8f665a13eefdb8ba95f817546e2'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_35894a961ff70288')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d01648d1a59b1be7e3319ba29d387f8afed6e8f665a13eefdb8ba95f817546e2' AND item_id<>'art_hubei_hg_v1_geo_p04_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q11_r2', 'geo', '地理要素与采分默写', '知识1 洪涝灾害 · 要点2', '水稻需水与适应长时间________并非同一条件。', '水稻需水与适应长时间深淹并非同一条件。', '题目坐标：第4套第11题，第1节 气象灾害 P100。', '基础', 75, 'senior_geo_c9_i1', 'art_hubei_hg_v1_geo_p04_q11', 'art_hubei_hg_v1', '39fee68556edcdeb779c43381aba9b11bd593a4cf47e79e1505a9439b8f22710'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_35894a961ff70288')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='39fee68556edcdeb779c43381aba9b11bd593a4cf47e79e1505a9439b8f22710' AND item_id<>'art_hubei_hg_v1_geo_p04_q11_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q11_svg', 'senior', 'geo', 'senior_geo_c9_i1', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第11题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">连续降雨积水过量</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">根部供氧不足</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">通沟排除超适宜水深</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q11' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q11_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q12', 'senior', 'geo', 'senior_geo_c25_i12', '中等', '选择', '鄂中稻区比较同田块两季育秧结果。早稻若直接露地播种，3月低温较常导致出苗不齐；试验户统一把秧盘放进保温育秧棚，4月气温稳定后集中移入大田。农户常遇4月连阴雨导致低洼田块积水多日。
这套“保温育苗+分田排水”对粮食安全的综合贡献是？', '["A. 当地自然灾害从此消失","B. 必须扩大耕地后才有效","C. 等同于把粮食全部转为海外进口","D. 提高早稻成功率并减小生产波动，同样耕地更稳产"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：鄂中稻区比较同田块两季育秧结果。早稻若直接露地播种，3月低温较常导致出苗不齐；试验户统一把秧盘放进保温育秧棚，4月气温稳定后集中移入大田。农户常遇4月连阴雨导致低洼田块积水多日。
这套“保温育苗+分田排水”对粮食安全的综合贡献是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
降低低温与淹水损失 → 提高单位耕地稳产能力 → 巩固区域粮食生产安全。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。技术兼顾低温和内涝两个关键风险。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜措施降低作物暴露与风险，不消除天气事件。
B项｜尺度错判｜试验与结论针对同田块。
C项｜条件忽略｜措施相关的是本地生产能力。
D项｜正确依据｜技术兼顾低温和内涝两个关键风险。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第3节 中国的耕地资源与粮食安全 · P37 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节中国的耕地资源与粮食安全】知识1 粮食生产安全的资源基础」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。技术兼顾低温和内涝两个关键风险。
粮食安全不仅靠种植面积，还需降低单位地块产量的________。｜参考：波动
粮食生产安全的资源基础包括耕地和适量________资源。｜参考：水

【相关知识点】
专题25 资源安全与国家安全 · 【第三节中国的耕地资源与粮食安全】知识1 粮食生产安全的资源基础。复盘可沿「降低低温与淹水损失」回到题干，比对其是否支持「巩固区域粮食生产安全」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_5ce7465917804701', '鄂中稻区比较同田块两季育秧结果早稻若直接露地播种#月低温较常导致出苗不齐试验户统一把秧盘放进保温育秧棚#月气温稳定后集中移入大田农户常遇#月连阴雨导致低洼田块积水多日这套保温育苗+分田排水对粮食安全的综合贡献是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_5ce7465917804701' AND q_id<>'art_hubei_hg_v1_geo_p04_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q12_r1', 'geo', '地理要素与采分默写', '知识1 粮食生产安全的资源基础 · 要点1', '粮食安全不仅靠种植面积，还需降低单位地块产量的________。', '粮食安全不仅靠种植面积，还需降低单位地块产量的波动。', '题目坐标：第4套第12题，第3节 中国的耕地资源与粮食安全 P37。', '基础', 75, 'senior_geo_c25_i12', 'art_hubei_hg_v1_geo_p04_q12', 'art_hubei_hg_v1', 'c06a30ab63da542cc59029969e0c7328d97b119220e875f4c27f7ed89ffba633'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_5ce7465917804701')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c06a30ab63da542cc59029969e0c7328d97b119220e875f4c27f7ed89ffba633' AND item_id<>'art_hubei_hg_v1_geo_p04_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q12_r2', 'geo', '地理要素与采分默写', '知识1 粮食生产安全的资源基础 · 要点2', '粮食生产安全的资源基础包括耕地和适量________资源。', '粮食生产安全的资源基础包括耕地和适量水资源。', '题目坐标：第4套第12题，第3节 中国的耕地资源与粮食安全 P37。', '基础', 75, 'senior_geo_c25_i12', 'art_hubei_hg_v1_geo_p04_q12', 'art_hubei_hg_v1', '8deea7d500093f702fe1c846802d46dd58f92075e44a52e5ffae53803377439e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_5ce7465917804701')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8deea7d500093f702fe1c846802d46dd58f92075e44a52e5ffae53803377439e' AND item_id<>'art_hubei_hg_v1_geo_p04_q12_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q13', 'senior', 'geo', 'senior_geo_c20_i1', '基础', '选择', '三处相连小流域的开发目标不同。甲是饮用水源上游林区，山坡陡，保水土功能突出；乙地近城，平整且大量现有工业用地待提效；丙地位于河湖季节性淹没区，迁徙鸟类停歇常见。县级规划要求防止无差别铺开用地。
依据生态保护与发展任务把三地进行功能划分，说明区域划分具有什么特点？', '["A. 可按不同目的与指标识别功能空间","B. 划出的所有区域边界都只能按行政区线","C. 不同目的只能划分相同区域","D. 任何地理空间划分与地表差异无关"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区域与区域发展」所考的过程或区域联系。 区域比较必须有相同的观察尺度和可比对象。区域属性取决于研究目的，应从自然和社会经济条件分析联系，而非把行政边界当成现象突变线。

【图文信息解码（审题破局点）】
材料与设问：三处相连小流域的开发目标不同。甲是饮用水源上游林区，山坡陡，保水土功能突出；乙地近城，平整且大量现有工业用地待提效；丙地位于河湖季节性淹没区，迁徙鸟类停歇常见。县级规划要求防止无差别铺开用地。
依据生态保护与发展任务把三地进行功能划分，说明区域划分具有什么特点？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
识别三地资源环境差异 → 按保护或产出目标设定划分指标 → 形成不同功能空间。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。题设以水源保护、产业提效和湿地保育为划分目标，依据不同任务赋予功能。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜题设以水源保护、产业提效和湿地保育为划分目标，依据不同任务赋予功能。
B项｜因果倒置｜河湖生态单元和水源上游边界往往不同于行政线。
C项｜尺度错判｜功能指标不同，所得到的区域空间可不同。
D项｜条件忽略｜实际要依据用途、自然条件、资源特征等差异。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第1章 区域与区域发展 · 第1节 多种多样的区域 · P2 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节多种多样的区域】知识1 不同类型的区域」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。题设以水源保护、产业提效和湿地保育为划分目标，依据不同任务赋予功能。
区域划分应先确定目的和划分________。｜参考：指标
生态功能区边界不必与普通________边界重合。｜参考：行政区

【相关知识点】
专题20 区域与区域发展 · 【第一节多种多样的区域】知识1 不同类型的区域。复盘可沿「识别三地资源环境差异」回到题干，比对其是否支持「形成不同功能空间」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_bf533ca0e86e8536', '三处相连小流域的开发目标不同甲是饮用水源上游林区山坡陡保水土功能突出乙地近城平整且大量现有工业用地待提效丙地位于河湖季节性淹没区迁徙鸟类停歇常见县级规划要求防止无差别铺开用地依据生态保护与发展任务把三地进行功能划分说明区域划分具有什么特点'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_bf533ca0e86e8536' AND q_id<>'art_hubei_hg_v1_geo_p04_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q13_r1', 'geo', '地理要素与采分默写', '知识1 不同类型的区域 · 要点1', '区域划分应先确定目的和划分________。', '区域划分应先确定目的和划分指标。', '题目坐标：第4套第13题，第1节 多种多样的区域 P2。', '基础', 75, 'senior_geo_c20_i1', 'art_hubei_hg_v1_geo_p04_q13', 'art_hubei_hg_v1', '6a3242e5606c64c0fd9b963edf609a3817e71ea3e0e0d4b5dab4cb15f4cadcee'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c20_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_bf533ca0e86e8536')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6a3242e5606c64c0fd9b963edf609a3817e71ea3e0e0d4b5dab4cb15f4cadcee' AND item_id<>'art_hubei_hg_v1_geo_p04_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q13_r2', 'geo', '地理要素与采分默写', '知识1 不同类型的区域 · 要点2', '生态功能区边界不必与普通________边界重合。', '生态功能区边界不必与普通行政区边界重合。', '题目坐标：第4套第13题，第1节 多种多样的区域 P2。', '基础', 75, 'senior_geo_c20_i1', 'art_hubei_hg_v1_geo_p04_q13', 'art_hubei_hg_v1', 'a0634db4f8f4aabfc3fae4c623e9d663511a422e4d4c586192688e4f4947e093'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c20_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_bf533ca0e86e8536')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a0634db4f8f4aabfc3fae4c623e9d663511a422e4d4c586192688e4f4947e093' AND item_id<>'art_hubei_hg_v1_geo_p04_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q14', 'senior', 'geo', 'senior_geo_c14_i11', '基础', '选择', '三处相连小流域的开发目标不同。甲是饮用水源上游林区，山坡陡，保水土功能突出；乙地近城，平整且大量现有工业用地待提效；丙地位于河湖季节性淹没区，迁徙鸟类停歇常见。县级规划要求防止无差别铺开用地。
若优先保护共有水环境且减少新增建设用地，现有工业首先应如何布局？', '["A. 把新增污染项目统一迁向上游甲林区","B. 优先盘活乙地存量用地并提高环保标准","C. 填平丙地季节湿地再无差别招商","D. 甲乙丙都按同等强度建设工业"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境与发展」所考的过程或区域联系。 分析人地关系关注资源利用强度、环境承载能力及反馈。措施要说明对象、作用方式与预期效果，并将局地改进与区域发展目标相联系。

【图文信息解码（审题破局点）】
材料与设问：三处相连小流域的开发目标不同。甲是饮用水源上游林区，山坡陡，保水土功能突出；乙地近城，平整且大量现有工业用地待提效；丙地位于河湖季节性淹没区，迁徙鸟类停歇常见。县级规划要求防止无差别铺开用地。
若优先保护共有水环境且减少新增建设用地，现有工业首先应如何布局？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
识别乙地存量和产能提效条件 → 避免新增占用重点保护地 → 实现有限开发与环境保护。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。乙已有合适工业用地，避免将建设扩张到源区或湿地。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜甲承担饮水防护，应降低污染与地表扰动。
B项｜正确依据｜乙已有合适工业用地，避免将建设扩张到源区或湿地。
C项｜尺度错判｜会损失长期生态与蓄洪功能。
D项｜条件忽略｜直接违背分区功能与承载差异。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第5章 环境与发展 · 第3节 中国国家发展战略举例 · P109 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节中国国家发展战略举例】知识1 建设主体功能区」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。乙已有合适工业用地，避免将建设扩张到源区或湿地。
主体功能划分支持把开发强度同环境________相匹配。｜参考：承载能力
工业改造可优先盘活既有________用地。｜参考：存量

【相关知识点】
专题14 环境与发展 · 【第三节中国国家发展战略举例】知识1 建设主体功能区。复盘可沿「识别乙地存量和产能提效条件」回到题干，比对其是否支持「实现有限开发与环境保护」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_8c0c72ada8dff051', '三处相连小流域的开发目标不同甲是饮用水源上游林区山坡陡保水土功能突出乙地近城平整且大量现有工业用地待提效丙地位于河湖季节性淹没区迁徙鸟类停歇常见县级规划要求防止无差别铺开用地若优先保护共有水环境且减少新增建设用地现有工业首先应如何布局'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_8c0c72ada8dff051' AND q_id<>'art_hubei_hg_v1_geo_p04_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q14_r1', 'geo', '地理要素与采分默写', '知识1 建设主体功能区 · 要点1', '主体功能划分支持把开发强度同环境________相匹配。', '主体功能划分支持把开发强度同环境承载能力相匹配。', '题目坐标：第4套第14题，第3节 中国国家发展战略举例 P109。', '基础', 75, 'senior_geo_c14_i11', 'art_hubei_hg_v1_geo_p04_q14', 'art_hubei_hg_v1', '8ca4af92da3c1b1669e5db0d9547d2f7451e57314f379b39e27eb6e1e761d3f6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_8c0c72ada8dff051')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8ca4af92da3c1b1669e5db0d9547d2f7451e57314f379b39e27eb6e1e761d3f6' AND item_id<>'art_hubei_hg_v1_geo_p04_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q14_r2', 'geo', '地理要素与采分默写', '知识1 建设主体功能区 · 要点2', '工业改造可优先盘活既有________用地。', '工业改造可优先盘活既有存量用地。', '题目坐标：第4套第14题，第3节 中国国家发展战略举例 P109。', '基础', 75, 'senior_geo_c14_i11', 'art_hubei_hg_v1_geo_p04_q14', 'art_hubei_hg_v1', 'f6ffb02597724dd6e7c74d9cd75c451e48f4ca03c2d9377fcb367b21bc38f5cf'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_8c0c72ada8dff051')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f6ffb02597724dd6e7c74d9cd75c451e48f4ca03c2d9377fcb367b21bc38f5cf' AND item_id<>'art_hubei_hg_v1_geo_p04_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q15', 'senior', 'geo', 'senior_geo_c26_i10', '中等', '选择', '三处相连小流域的开发目标不同。甲是饮用水源上游林区，山坡陡，保水土功能突出；乙地近城，平整且大量现有工业用地待提效；丙地位于河湖季节性淹没区，迁徙鸟类停歇常见。县级规划要求防止无差别铺开用地。
丙地已有废弃鱼塘，要恢复对迁徙鸟类的生态服务，最恰当的是？', '["A. 全区挖到同一深度并长期锁定水位","B. 在停歇管理期增设大规模夜间灯节","C. 恢复水位季节变化与浅滩带并控制关键时期干扰","D. 用封闭混凝土将所有湿地隔绝于来水"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：三处相连小流域的开发目标不同。甲是饮用水源上游林区，山坡陡，保水土功能突出；乙地近城，平整且大量现有工业用地待提效；丙地位于河湖季节性淹没区，迁徙鸟类停歇常见。县级规划要求防止无差别铺开用地。
丙地已有废弃鱼塘，要恢复对迁徙鸟类的生态服务，最恰当的是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
恢复水文节律和浅水滩地 → 提高生境异质性与栖息安全 → 缓解迁徙栖息缺口。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。涉禽需要对应觅食水深和停歇场所，保留水文节律与控制干扰更有效。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜消除时空水位梯度，减少生境类型。
B项｜尺度错判｜高光和人群会增加栖息扰动。
C项｜正确依据｜涉禽需要对应觅食水深和停歇场所，保留水文节律与控制干扰更有效。
D项｜条件忽略｜切断水文连通损害湿地维持条件。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第3节 生态保护与国家安全 · P73 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节生态保护与国家安全】知识2 实施生态修复」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。涉禽需要对应觅食水深和停歇场所，保留水文节律与控制干扰更有效。
湿地生态修复往往先恢复关键的________联系。｜参考：水文
涉禽停歇和觅食需要随水位变动形成不同的________深度。｜参考：浅水

【相关知识点】
专题26 环境安全与国家安全 · 【第三节生态保护与国家安全】知识2 实施生态修复。复盘可沿「恢复水文节律和浅水滩地」回到题干，比对其是否支持「缓解迁徙栖息缺口」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_b05ede4c7856c9a2', '三处相连小流域的开发目标不同甲是饮用水源上游林区山坡陡保水土功能突出乙地近城平整且大量现有工业用地待提效丙地位于河湖季节性淹没区迁徙鸟类停歇常见县级规划要求防止无差别铺开用地丙地已有废弃鱼塘要恢复对迁徙鸟类的生态服务最恰当的是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_b05ede4c7856c9a2' AND q_id<>'art_hubei_hg_v1_geo_p04_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q15_r1', 'geo', '地理要素与采分默写', '知识2 实施生态修复 · 要点1', '湿地生态修复往往先恢复关键的________联系。', '湿地生态修复往往先恢复关键的水文联系。', '题目坐标：第4套第15题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i10', 'art_hubei_hg_v1_geo_p04_q15', 'art_hubei_hg_v1', '1dc59b32b290d2b14320bed244ad0331ad66cb9f1c46a57969ad7f1341c77c00'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_b05ede4c7856c9a2')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1dc59b32b290d2b14320bed244ad0331ad66cb9f1c46a57969ad7f1341c77c00' AND item_id<>'art_hubei_hg_v1_geo_p04_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q15_r2', 'geo', '地理要素与采分默写', '知识2 实施生态修复 · 要点2', '涉禽停歇和觅食需要随水位变动形成不同的________深度。', '涉禽停歇和觅食需要随水位变动形成不同的浅水深度。', '题目坐标：第4套第15题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i10', 'art_hubei_hg_v1_geo_p04_q15', 'art_hubei_hg_v1', '511bca21dbd6b6b64edcd2354222b54ab0a4e8d9cf951427d53673c3993d438a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_b05ede4c7856c9a2')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='511bca21dbd6b6b64edcd2354222b54ab0a4e8d9cf951427d53673c3993d438a' AND item_id<>'art_hubei_hg_v1_geo_p04_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q16', 'senior', 'geo', 'senior_geo_c18_i7', '中等', '解答', '秘鲁西岸某季节吹平行海岸的向赤道风，海洋表层水离岸运动。
教学模拟资料：近岸表面20℃，离岸外海25℃；近岸浮游植物多，鱼获丰富。有一年近岸海水异常升温，浮游植物浓度和渔获均出现下降。
（1）解释近岸上升流形成及近岸水温低、浮游生物多的原因。（6分）
（2）解释异常年份水温和渔获共同变化的机制。（6分）
（3）提出监测与可持续捕捞措施，并说明一项产业响应。（6分）', '[]', '（1）风和地转偏向共同使表层水离岸，深水上升补偿【2分】；上泛的深水温度比外海表层水低，使近岸温度较低【2分】；深水带来营养盐，促进浮游植物生长【2分】
（2）暖表层增厚或上升流减弱，近岸表层水温上升【2分】；深层营养盐供应减少，初级生产降低，鱼类饵料减少【2分】；部分鱼类数量下降或改变分布，近岸渔获易减少【2分】
（3）定期监测海温、沿岸风和浮游植物变化以识别异常【2分】；随鱼群资源量修订配额并保护繁殖期，防止过捕【2分】；食品企业以跨区域多来源和适度库存应对单一近岸来源波动【2分】', '【区域定位与空间尺度】
秘鲁西岸某季节吹平行海岸的向赤道风，海洋表层水离岸运动。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：秘鲁西岸某季节吹平行海岸的向赤道风，海洋表层水离岸运动。
教学模拟资料：近岸表面20℃，离岸外海25℃；近岸浮游植物多，鱼获丰富。有一年近岸海水异常升温，浮游植物浓度和渔获均出现下降。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
沿岸风配合地转偏向使表层水离岸 → 富含营养盐的深层冷水上泛补给 → 低温近岸形成丰富饵料，异常暖化扰动渔获。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。沿岸风配合地转偏向使表层水离岸 → 富含营养盐的深层冷水上泛补给 → 低温近岸形成丰富饵料，异常暖化扰动渔获

【评分细则拆解与踩点诊断】
第1问【6分】 解释近岸上升流形成及近岸水温低、浮游生物多的原因。
海洋表层水离岸运动 → 沿岸上升流 → 风和地转偏向共同使表层水离岸，深水上升补偿【2分】
近岸表面20℃，离岸外海25℃ → 冷水补给 → 上泛的深水温度比外海表层水低，使近岸温度较低【2分】
近岸浮游植物多 → 营养盐补给 → 深水带来营养盐，促进浮游植物生长【2分】
第2问【6分】 解释异常年份水温和渔获共同变化的机制。
近岸海水异常升温 → 暖水影响 → 暖表层增厚或上升流减弱，近岸表层水温上升【2分】
浮游植物浓度和渔获均出现下降 → 营养与食物链 → 深层营养盐供应减少，初级生产降低，鱼类饵料减少【2分】
渔获均出现下降 → 渔场响应 → 部分鱼类数量下降或改变分布，近岸渔获易减少【2分】
第3问【6分】 提出监测与可持续捕捞措施，并说明一项产业响应。
近岸表面20℃ → 海洋监测 → 定期监测海温、沿岸风和浮游植物变化以识别异常【2分】
鱼获丰富 → 渔业资源管理 → 随鱼群资源量修订配额并保护繁殖期，防止过捕【2分】
渔获均出现下降 → 市场风险管理 → 食品企业以跨区域多来源和适度库存应对单一近岸来源波动【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第2节 洋流 · P68 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节洋流】知识2 洋流对自然环境的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。沿岸风配合地转偏向使表层水离岸 → 富含营养盐的深层冷水上泛补给 → 低温近岸形成丰富饵料，异常暖化扰动渔获
第1问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
洋面表层水离岸后，深水上泛补充表层形成________｜参考：上升流
深水上泛能为表层带来较多________并促进浮游生物生长｜参考：营养盐

【相关知识点】
专题18 水的运动 · 【第二节洋流】知识2 洋流对自然环境的影响。复盘可沿「沿岸风配合地转偏向使表层水离岸」回到题干，比对其是否支持「低温近岸形成丰富饵料，异常暖化扰动渔获」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_1861584cea40d214', '秘鲁西岸某季节吹平行海岸的向赤道风海洋表层水离岸运动教学模拟资料近岸表面#℃离岸外海#℃近岸浮游植物多鱼获丰富有一年近岸海水异常升温浮游植物浓度和渔获均出现下降#解释近岸上升流形成及近岸水温低浮游生物多的原因#分#解释异常年份水温和渔获共同变化的机制#分#提出监测与可持续捕捞措施并说明一项产业响应#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_1861584cea40d214' AND q_id<>'art_hubei_hg_v1_geo_p04_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q16_r1', 'geo', '地理要素与采分默写', '知识2 洋流对自然环境的影响 · 要点1', '洋面表层水离岸后，深水上泛补充表层形成________', '洋面表层水离岸后，深水上泛补充表层形成上升流', '题目坐标：第4套第16题，第2节 洋流 P68。', '基础', 75, 'senior_geo_c18_i7', 'art_hubei_hg_v1_geo_p04_q16', 'art_hubei_hg_v1', '6dbc77ddc08c3a4c96b3f0765f441a6359d59542f6bb3de613dc59fbdee1d56c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_1861584cea40d214')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6dbc77ddc08c3a4c96b3f0765f441a6359d59542f6bb3de613dc59fbdee1d56c' AND item_id<>'art_hubei_hg_v1_geo_p04_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q16_r2', 'geo', '地理要素与采分默写', '知识2 洋流对自然环境的影响 · 要点2', '深水上泛能为表层带来较多________并促进浮游生物生长', '深水上泛能为表层带来较多营养盐并促进浮游生物生长', '题目坐标：第4套第16题，第2节 洋流 P68。', '基础', 75, 'senior_geo_c18_i7', 'art_hubei_hg_v1_geo_p04_q16', 'art_hubei_hg_v1', 'fa017609bf5534f41d3446bf2a9c06b253dfac1035bf67d1b24cfb3815890cb6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_1861584cea40d214')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='fa017609bf5534f41d3446bf2a9c06b253dfac1035bf67d1b24cfb3815890cb6' AND item_id<>'art_hubei_hg_v1_geo_p04_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p04_q16_svg', 'senior', 'geo', 'senior_geo_c18_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第04套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="秘鲁沿岸表层离岸和深水上升补偿">
  <title>秘鲁沿岸表层离岸和深水上升补偿</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><rect x="93" y="91" width="484" height="114" fill="#d8edf7"/><path d="M23 201V71L78 70L131 91L180 142L268 206Z" fill="#ead8b6" stroke="#183b4b" stroke-width="2"/>
     <path d="M175 108H484" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M357 180H251Q174 176 163 123" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/>
     <text x="196" y="84" fill="#183b4b">表层水离岸 →</text><text x="265" y="153" fill="#183b4b">沿岸上升流携带深层营养盐</text><text x="27" y="51" fill="#183b4b">秘鲁西岸</text>
     <text x="179" y="127" fill="#183b4b">近岸 20℃</text><text x="473" y="127" fill="#183b4b">外海 25℃</text><text x="391" y="191" fill="#183b4b">较冷深层水补偿</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第04套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p04_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q17', 'senior', 'geo', 'senior_geo_c12_i15', '中等', '解答', '武汉电商企业在近郊布局生鲜前置仓，提供即时配送服务。
教学模拟资料：一仓位于高密居住区边缘，距主要顾客约2公里，临城市支路；另一仓靠高速互通、租金低，但离需求最密集社区约15公里。移动平台传回订单热区和时段。
（1）对照两处，说明前置仓选址的市场、交通与成本因素。（6分）
（2）解释信息技术怎样改变服务区位与经营关系。（6分）
（3）为减少噪声、冷链浪费和骑手交通冲突各提一项措施。（6分）', '[]', '（1）近距离缩短履约时间，适合对时效敏感的生鲜订单【2分】；支路便于接入社区配送网络，兼顾车辆抵近【2分】；远端仓节省租金但配送距离长，未必适合即时前置仓【2分】
（2）数字信息强化供需匹配，网点选择可按订单数据调整而非仅依经验【2分】；识别需求密集区域，前置仓布局与补货向实际热区细化【2分】；将补货与排班同高峰、低谷动态匹配，减少库存与人力错配【2分】
（3）靠近居民的仓站设置隔声、错开夜间高噪声装卸【2分】；优化分拣顺序与冷库门管理，避免反复开门和过量备货【2分】；设置独立装卸点和安全骑行接驳区，减少占道与人车混行【2分】', '【区域定位与空间尺度】
武汉电商企业在近郊布局生鲜前置仓，提供即时配送服务。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：武汉电商企业在近郊布局生鲜前置仓，提供即时配送服务。
教学模拟资料：一仓位于高密居住区边缘，距主要顾客约2公里，临城市支路；另一仓靠高速互通、租金低，但离需求最密集社区约15公里。移动平台传回订单热区和时段。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
生鲜订单时效高，顾客在密集居住区集聚 → 就近布置前置仓，并以订单热区安排备货配送 → 缩短履约但须治理邻里噪声和管理冷链能耗。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。生鲜订单时效高，顾客在密集居住区集聚 → 就近布置前置仓，并以订单热区安排备货配送 → 缩短履约但须治理邻里噪声和管理冷链能耗

【评分细则拆解与踩点诊断】
第1问【6分】 对照两处，说明前置仓选址的市场、交通与成本因素。
距主要顾客约2公里 → 市场邻近 → 近距离缩短履约时间，适合对时效敏感的生鲜订单【2分】
临城市支路 → 最后一公里交通 → 支路便于接入社区配送网络，兼顾车辆抵近【2分】
租金低 → 成本权衡 → 远端仓节省租金但配送距离长，未必适合即时前置仓【2分】
第2问【6分】 解释信息技术怎样改变服务区位与经营关系。
移动平台 → 信息区位 → 数字信息强化供需匹配，网点选择可按订单数据调整而非仅依经验【2分】
订单热区 → 配送范围重组 → 识别需求密集区域，前置仓布局与补货向实际热区细化【2分】
和时段 → 供货节奏 → 将补货与排班同高峰、低谷动态匹配，减少库存与人力错配【2分】
第3问【6分】 为减少噪声、冷链浪费和骑手交通冲突各提一项措施。
高密居住区边缘 → 环境邻避 → 靠近居民的仓站设置隔声、错开夜间高噪声装卸【2分】
生鲜前置仓 → 低耗冷链 → 优化分拣顺序与冷库门管理，避免反复开门和过量备货【2分】
临城市支路 → 交通组织 → 设置独立装卸点和安全骑行接驳区，减少占道与人车混行【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第3节 服务业区位因素及其变化 · P71 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节服务业区位因素及其变化】知识2 服务业区位因素的变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。生鲜订单时效高，顾客在密集居住区集聚 → 就近布置前置仓，并以订单热区安排备货配送 → 缩短履约但须治理邻里噪声和管理冷链能耗
第2问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
即时零售仓主要权衡市场距离、交通和房屋________｜参考：租金
通过大数据识别需求密集空间可获得订单________｜参考：热区

【相关知识点】
专题12 产业区位因素 · 【第三节服务业区位因素及其变化】知识2 服务业区位因素的变化。复盘可沿「生鲜订单时效高，顾客在密集居住区集聚」回到题干，比对其是否支持「缩短履约但须治理邻里噪声和管理冷链能耗」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_075e43409d23a416', '武汉电商企业在近郊布局生鲜前置仓提供即时配送服务教学模拟资料一仓位于高密居住区边缘距主要顾客约#公里临城市支路另一仓靠高速互通租金低但离需求最密集社区约#公里移动平台传回订单热区和时段#对照两处说明前置仓选址的市场交通与成本因素#分#解释信息技术怎样改变服务区位与经营关系#分#为减少噪声冷链浪费和骑手交通冲突各提一项措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_075e43409d23a416' AND q_id<>'art_hubei_hg_v1_geo_p04_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q17_r1', 'geo', '地理要素与采分默写', '知识2 服务业区位因素的变化 · 要点1', '即时零售仓主要权衡市场距离、交通和房屋________', '即时零售仓主要权衡市场距离、交通和房屋租金', '题目坐标：第4套第17题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i15', 'art_hubei_hg_v1_geo_p04_q17', 'art_hubei_hg_v1', 'ed29b9e4cc703b64739027f3f887bb96653ded75e4c233987b467cd1281fd6e7'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_075e43409d23a416')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ed29b9e4cc703b64739027f3f887bb96653ded75e4c233987b467cd1281fd6e7' AND item_id<>'art_hubei_hg_v1_geo_p04_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q17_r2', 'geo', '地理要素与采分默写', '知识2 服务业区位因素的变化 · 要点2', '通过大数据识别需求密集空间可获得订单________', '通过大数据识别需求密集空间可获得订单热区', '题目坐标：第4套第17题，第3节 服务业区位因素及其变化 P71。', '基础', 75, 'senior_geo_c12_i15', 'art_hubei_hg_v1_geo_p04_q17', 'art_hubei_hg_v1', 'a3edaf9fa412b8075fd58b56a6f4c33442d912fa97c284289db1058342fbca3b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_075e43409d23a416')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a3edaf9fa412b8075fd58b56a6f4c33442d912fa97c284289db1058342fbca3b' AND item_id<>'art_hubei_hg_v1_geo_p04_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p04_q18', 'senior', 'geo', 'senior_geo_c23_i11', '中等', '解答', '丹江口水库向北方受水区调水，需要兼顾库区和汉江下游。
教学模拟资料：某受水城市月供水中调水量由12增至18百万立方米，当地地下水开采下降。输水通道长，水源地面临面源污染风险，汉江下游需要维持生态流量。
（1）计算调水量增幅，说明两项缓解受水区水安全问题的作用。（7分）
（2）比较水源区、输水沿线和受水区风险。（6分）
（3）提出水源保护、下游补偿和受水区节水三个方面的措施。（6分）', '[]', '（1）写出（18－12）÷12、结果50%、写明增加，各1分【3分】；调水替代部分地下水，人为抽采压力减小【2分】；增加外部补给来源，降低对本地单一水源的依赖【2分】
（2）农业径流水体污染会影响调水水质【2分】；渠道或管线运行会受维修、污染事故等影响，保障难度提高【2分】；过度调出可能减少下游可用水量，损害河道生态【2分】
（3）水源地削减农业污染并建设植被缓冲带【2分】；明确下游生态流量底线、枯水分配与跨区补偿机制【2分】；防止调水替代节水，推广减漏、工业循环用水和节水定额【2分】', '【区域定位与空间尺度】
丹江口水库向北方受水区调水，需要兼顾库区和汉江下游。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：丹江口水库向北方受水区调水，需要兼顾库区和汉江下游。
教学模拟资料：某受水城市月供水中调水量由12增至18百万立方米，当地地下水开采下降。输水通道长，水源地面临面源污染风险，汉江下游需要维持生态流量。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
受水区水资源不足且过量抽取地下水 → 以长距离调水增加水源，并联动水源治理和下泄调度 → 降低受水区超采，但须兼顾水源水质及下游生态流量。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。受水区水资源不足且过量抽取地下水 → 以长距离调水增加水源，并联动水源治理和下泄调度 → 降低受水区超采，但须兼顾水源水质及下游生态流量

【评分细则拆解与踩点诊断】
第1问【7分】 计算调水量增幅，说明两项缓解受水区水安全问题的作用。
由12增至18百万立方米 → 增幅 → 写出（18－12）÷12、结果50%、写明增加，各1分【3分】
地下水开采下降 → 地下水压采 → 调水替代部分地下水，人为抽采压力减小【2分】
受水城市月供水 → 供水结构改善 → 增加外部补给来源，降低对本地单一水源的依赖【2分】
第2问【6分】 比较水源区、输水沿线和受水区风险。
水源地面临面源污染风险 → 供水源头风险 → 农业径流水体污染会影响调水水质【2分】
输水通道长 → 工程传输风险 → 渠道或管线运行会受维修、污染事故等影响，保障难度提高【2分】
汉江下游需要维持生态流量 → 上下游供需冲突 → 过度调出可能减少下游可用水量，损害河道生态【2分】
第3问【6分】 提出水源保护、下游补偿和受水区节水三个方面的措施。
面源污染风险 → 源头治理 → 水源地削减农业污染并建设植被缓冲带【2分】
生态流量 → 统一调度 → 明确下游生态流量底线、枯水分配与跨区补偿机制【2分】
受水城市 → 节水管理 → 防止调水替代节水，推广减漏、工业循环用水和节水定额【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第2节 资源跨区域调配 · P69 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节资源跨区域调配】拓展2 我国其他主要的资源跨区域调配工程」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。受水区水资源不足且过量抽取地下水 → 以长距离调水增加水源，并联动水源治理和下泄调度 → 降低受水区超采，但须兼顾水源水质及下游生态流量
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
跨区域调水结合当地压采可保护________资源｜参考：地下水
水量调度应保留下游河道的________下限｜参考：生态流量

【相关知识点】
专题23 区际联系与区域协调发展 · 【第二节资源跨区域调配】拓展2 我国其他主要的资源跨区域调配工程。复盘可沿「受水区水资源不足且过量抽取地下水」回到题干，比对其是否支持「降低受水区超采，但须兼顾水源水质及下游生态流量」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第04套', '湖北原创模拟', 'approved', 'fp_cc952581bf23da11', '丹江口水库向北方受水区调水需要兼顾库区和汉江下游教学模拟资料某受水城市月供水中调水量由#增至#百万立方米当地地下水开采下降输水通道长水源地面临面源污染风险汉江下游需要维持生态流量#计算调水量增幅说明两项缓解受水区水安全问题的作用#分#比较水源区输水沿线和受水区风险#分#提出水源保护下游补偿和受水区节水三个方面的措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第04套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_cc952581bf23da11' AND q_id<>'art_hubei_hg_v1_geo_p04_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q18_r1', 'geo', '地理要素与采分默写', '拓展2 我国其他主要的资源跨区域调配工程 · 要点1', '跨区域调水结合当地压采可保护________资源', '跨区域调水结合当地压采可保护地下水资源', '题目坐标：第4套第18题，第2节 资源跨区域调配 P69。', '基础', 75, 'senior_geo_c23_i11', 'art_hubei_hg_v1_geo_p04_q18', 'art_hubei_hg_v1', '10d493cbcc57e50632b8a0cfe5801ca3551becb77267903320e168ae8e7995ef'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_cc952581bf23da11')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='10d493cbcc57e50632b8a0cfe5801ca3551becb77267903320e168ae8e7995ef' AND item_id<>'art_hubei_hg_v1_geo_p04_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p04_q18_r2', 'geo', '地理要素与采分默写', '拓展2 我国其他主要的资源跨区域调配工程 · 要点2', '水量调度应保留下游河道的________下限', '水量调度应保留下游河道的生态流量下限', '题目坐标：第4套第18题，第2节 资源跨区域调配 P69。', '基础', 75, 'senior_geo_c23_i11', 'art_hubei_hg_v1_geo_p04_q18', 'art_hubei_hg_v1', '93f6997fefb4ddd97fe6c83c38ef3055ee3c9ac7b778a8e7b7acb5aaef4f91e4'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p04_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第04套' AND text_hash='fp_cc952581bf23da11')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p04_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p04_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='93f6997fefb4ddd97fe6c83c38ef3055ee3c9ac7b778a8e7b7acb5aaef4f91e4' AND item_id<>'art_hubei_hg_v1_geo_p04_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第05套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q01', 'senior', 'geo', 'senior_geo_c16_i15', '基础', '选择', '观测组比较某河口多年断面。在稳定来沙的旧阶段，入海水流离开狭窄河道后向浅海扩散，河口沙洲逐渐抬高并分出多条支汊。后来上游蓄水拦沙，径流季节差异减小，入海泥沙显著减少，近岸波浪和潮流搬运条件变化不大。
旧阶段沙洲抬高最直接的解释是什么？', '["A. 水流扩散减速，携带的部分泥沙在浅海沉降","B. 河水扩散后持续升温烧结岩石","C. 波浪作用变强必然全为增积","D. 河口来自山谷冰川首先堆积"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：观测组比较某河口多年断面。在稳定来沙的旧阶段，入海水流离开狭窄河道后向浅海扩散，河口沙洲逐渐抬高并分出多条支汊。后来上游蓄水拦沙，径流季节差异减小，入海泥沙显著减少，近岸波浪和潮流搬运条件变化不大。
旧阶段沙洲抬高最直接的解释是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
入海水流横向扩散 → 搬运能力下降 → 沙洲淤积抬高。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。入海河道约束减弱、流速下降，搬运能力减弱而堆积。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜入海河道约束减弱、流速下降，搬运能力减弱而堆积。
B项｜因果倒置｜不存在当场高温高压成岩条件。
C项｜尺度错判｜海洋动力既可搬运也可侵蚀。
D项｜条件忽略｜材料仅给河流和近岸水动力。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第3节 河流地貌的发育 · P33 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节河流地貌的发育】知识2 冲积平原」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。入海河道约束减弱、流速下降，搬运能力减弱而堆积。
河口有充足泥沙且水流减速，常发生________作用。｜参考：堆积
河流注入浅海后向两侧扩散，直接影响水流________。｜参考：流速

【相关知识点】
专题16 地表形态的塑造 · 【第三节河流地貌的发育】知识2 冲积平原。复盘可沿「入海水流横向扩散」回到题干，比对其是否支持「沙洲淤积抬高」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_7c207166049026a0', '观测组比较某河口多年断面在稳定来沙的旧阶段入海水流离开狭窄河道后向浅海扩散河口沙洲逐渐抬高并分出多条支汊后来上游蓄水拦沙径流季节差异减小入海泥沙显著减少近岸波浪和潮流搬运条件变化不大旧阶段沙洲抬高最直接的解释是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7c207166049026a0' AND q_id<>'art_hubei_hg_v1_geo_p05_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q01_r1', 'geo', '地理要素与采分默写', '知识2 冲积平原 · 要点1', '河口有充足泥沙且水流减速，常发生________作用。', '河口有充足泥沙且水流减速，常发生堆积作用。', '题目坐标：第5套第1题，第3节 河流地貌的发育 P33。', '基础', 75, 'senior_geo_c16_i15', 'art_hubei_hg_v1_geo_p05_q01', 'art_hubei_hg_v1', '3b6aa6755dfacc79ac9765d698db7663b18e574135b8c700f471fba996c61ffb'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_7c207166049026a0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3b6aa6755dfacc79ac9765d698db7663b18e574135b8c700f471fba996c61ffb' AND item_id<>'art_hubei_hg_v1_geo_p05_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q01_r2', 'geo', '地理要素与采分默写', '知识2 冲积平原 · 要点2', '河流注入浅海后向两侧扩散，直接影响水流________。', '河流注入浅海后向两侧扩散，直接影响水流流速。', '题目坐标：第5套第1题，第3节 河流地貌的发育 P33。', '基础', 75, 'senior_geo_c16_i15', 'art_hubei_hg_v1_geo_p05_q01', 'art_hubei_hg_v1', '53eb97fae8ca48d3d5d94de10582370d3e1ca4752c33c37e47a9d3b47c61c9f0'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_7c207166049026a0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='53eb97fae8ca48d3d5d94de10582370d3e1ca4752c33c37e47a9d3b47c61c9f0' AND item_id<>'art_hubei_hg_v1_geo_p05_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q01_svg', 'senior', 'geo', 'senior_geo_c16_i15', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="河口三角洲平面示意（非比例尺图）"><title>河口三角洲平面示意（非比例尺图）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">河口三角洲平面示意（非比例尺图）</text><path d="M29 87H359L580 62V205H30Z" fill="#cae9f4"/><path d="M30 41H364L500 110L529 177L348 185H30Z" fill="#d9bc85"/><path d="M30 108Q155 97 252 126Q318 150 474 114M254 128Q397 147 513 174M306 139Q372 157 394 179" fill="none" stroke="#246a88" stroke-width="9"/><path d="M49 107L224 120" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="82" y="83">河流带来泥沙</text><text x="306" y="71">分流河道</text><text x="441" y="57">近岸海域</text><text x="440" y="206">沙洲与浅滩</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q02', 'senior', 'geo', 'senior_geo_c7_i8', '基础', '选择', '观测组比较某河口多年断面。在稳定来沙的旧阶段，入海水流离开狭窄河道后向浅海扩散，河口沙洲逐渐抬高并分出多条支汊。后来上游蓄水拦沙，径流季节差异减小，入海泥沙显著减少，近岸波浪和潮流搬运条件变化不大。
沙洲由单体发展为多条支汊的主要作用关系是？', '["A. 支汊一多便必定全部恢复为单一深槽","B. 局部淤积阻隔直流，来水沿低处绕分，进一步塑造沙洲","C. 形状变化仅说明近岸盐度升高","D. 在河口河道不受地形高低影响"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地貌」所考的过程或区域联系。 地貌判断要同时看形态、位置和物质来源。侵蚀、搬运和堆积常在同一河段或海岸系统先后发生，应指出哪种作用在观察点占主导。

【图文信息解码（审题破局点）】
材料与设问：观测组比较某河口多年断面。在稳定来沙的旧阶段，入海水流离开狭窄河道后向浅海扩散，河口沙洲逐渐抬高并分出多条支汊。后来上游蓄水拦沙，径流季节差异减小，入海泥沙显著减少，近岸波浪和潮流搬运条件变化不大。
沙洲由单体发展为多条支汊的主要作用关系是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
床面局部抬高 → 水流绕分 → 多条河汊与新的堆积体形成。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。堆积改变地形，改变后的地形分配水流并影响后续沉积。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜河道变化取决于水沙动态，不是支汊数量单独决定。
B项｜正确依据｜堆积改变地形，改变后的地形分配水流并影响后续沉积。
C项｜尺度错判｜河道形态并非盐度普适指标。
D项｜条件忽略｜沙洲和槽道高差影响分流。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第4章 地貌 · 第1节 常见地貌类型 · P66 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见地貌类型】图表研读河流地貌示意图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。堆积改变地形，改变后的地形分配水流并影响后续沉积。
河口流态和沙洲形状属于相互________的两个量。｜参考：影响
泥沙形成较高的堆积体后，水流通常会寻找相对________的通道。｜参考：低

【相关知识点】
专题07 地貌 · 【第一节常见地貌类型】图表研读河流地貌示意图的判读。复盘可沿「床面局部抬高」回到题干，比对其是否支持「多条河汊与新的堆积体形成」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_7a76d6ef48242471', '观测组比较某河口多年断面在稳定来沙的旧阶段入海水流离开狭窄河道后向浅海扩散河口沙洲逐渐抬高并分出多条支汊后来上游蓄水拦沙径流季节差异减小入海泥沙显著减少近岸波浪和潮流搬运条件变化不大沙洲由单体发展为多条支汊的主要作用关系是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7a76d6ef48242471' AND q_id<>'art_hubei_hg_v1_geo_p05_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q02_r1', 'geo', '地理要素与采分默写', '图表研读河流地貌示意图的判读 · 要点1', '河口流态和沙洲形状属于相互________的两个量。', '河口流态和沙洲形状属于相互影响的两个量。', '题目坐标：第5套第2题，第1节 常见地貌类型 P66。', '基础', 75, 'senior_geo_c7_i8', 'art_hubei_hg_v1_geo_p05_q02', 'art_hubei_hg_v1', '3c3101d97e5624e24095fd529bdef2d12f6b301c54bccc12a9590301504510c3'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_7a76d6ef48242471')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3c3101d97e5624e24095fd529bdef2d12f6b301c54bccc12a9590301504510c3' AND item_id<>'art_hubei_hg_v1_geo_p05_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q02_r2', 'geo', '地理要素与采分默写', '图表研读河流地貌示意图的判读 · 要点2', '泥沙形成较高的堆积体后，水流通常会寻找相对________的通道。', '泥沙形成较高的堆积体后，水流通常会寻找相对低的通道。', '题目坐标：第5套第2题，第1节 常见地貌类型 P66。', '基础', 75, 'senior_geo_c7_i8', 'art_hubei_hg_v1_geo_p05_q02', 'art_hubei_hg_v1', '0fa8b7b603ac0f6a7517b586c081d69e61857c030655649e5a75016848404d67'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c7_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_7a76d6ef48242471')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0fa8b7b603ac0f6a7517b586c081d69e61857c030655649e5a75016848404d67' AND item_id<>'art_hubei_hg_v1_geo_p05_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q02_svg', 'senior', 'geo', 'senior_geo_c7_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="河口三角洲平面示意（非比例尺图）"><title>河口三角洲平面示意（非比例尺图）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">河口三角洲平面示意（非比例尺图）</text><path d="M29 87H359L580 62V205H30Z" fill="#cae9f4"/><path d="M30 41H364L500 110L529 177L348 185H30Z" fill="#d9bc85"/><path d="M30 108Q155 97 252 126Q318 150 474 114M254 128Q397 147 513 174M306 139Q372 157 394 179" fill="none" stroke="#246a88" stroke-width="9"/><path d="M49 107L224 120" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="82" y="83">河流带来泥沙</text><text x="306" y="71">分流河道</text><text x="441" y="57">近岸海域</text><text x="440" y="206">沙洲与浅滩</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q03', 'senior', 'geo', 'senior_geo_c16_i19', '中等', '选择', '观测组比较某河口多年断面。在稳定来沙的旧阶段，入海水流离开狭窄河道后向浅海扩散，河口沙洲逐渐抬高并分出多条支汊。后来上游蓄水拦沙，径流季节差异减小，入海泥沙显著减少，近岸波浪和潮流搬运条件变化不大。
蓄水拦沙阶段，最有证据支持的河口趋势是？', '["A. 上游拦沙使下游入海沙量增加","B. 沙洲增长必与蓄水量成正比加速","C. 三角洲继续向海外展的速度可能减慢，局部海岸可受侵蚀","D. 近岸波浪减少到零才会侵蚀"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：观测组比较某河口多年断面。在稳定来沙的旧阶段，入海水流离开狭窄河道后向浅海扩散，河口沙洲逐渐抬高并分出多条支汊。后来上游蓄水拦沙，径流季节差异减小，入海泥沙显著减少，近岸波浪和潮流搬运条件变化不大。
蓄水拦沙阶段，最有证据支持的河口趋势是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
上游工程拦沙 → 入海泥沙补给减少 → 航道及沙洲从淤积向平衡或侵蚀调整。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。泥沙输入显著减少，而带走泥沙的海洋动力未相应减弱。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜拦沙本身降低下游输沙。
B项｜尺度错判｜增长与实际输沙、潮流波浪平衡有关。
C项｜正确依据｜泥沙输入显著减少，而带走泥沙的海洋动力未相应减弱。
D项｜条件忽略｜材料给波浪近似不变，已有动力仍可搬运泥沙。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第3节 河流地貌的发育 · P33 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节河流地貌的发育】拓展3 河流地貌的判读方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。泥沙输入显著减少，而带走泥沙的海洋动力未相应减弱。
海岸演变要比较泥沙输入和海洋动力造成的泥沙________。｜参考：输出
三角洲遇入海来沙减少，向海扩展可能________。｜参考：减慢

【相关知识点】
专题16 地表形态的塑造 · 【第三节河流地貌的发育】拓展3 河流地貌的判读方法。复盘可沿「上游工程拦沙」回到题干，比对其是否支持「航道及沙洲从淤积向平衡或侵蚀调整」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_a0a551ff13062e4b', '观测组比较某河口多年断面在稳定来沙的旧阶段入海水流离开狭窄河道后向浅海扩散河口沙洲逐渐抬高并分出多条支汊后来上游蓄水拦沙径流季节差异减小入海泥沙显著减少近岸波浪和潮流搬运条件变化不大蓄水拦沙阶段最有证据支持的河口趋势是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a0a551ff13062e4b' AND q_id<>'art_hubei_hg_v1_geo_p05_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q03_r1', 'geo', '地理要素与采分默写', '拓展3 河流地貌的判读方法 · 要点1', '海岸演变要比较泥沙输入和海洋动力造成的泥沙________。', '海岸演变要比较泥沙输入和海洋动力造成的泥沙输出。', '题目坐标：第5套第3题，第3节 河流地貌的发育 P33。', '基础', 75, 'senior_geo_c16_i19', 'art_hubei_hg_v1_geo_p05_q03', 'art_hubei_hg_v1', '3a567b1a97e2031044a2c8fb8f59649eff3b8bcc382f123e873eec388c3eea61'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i19' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_a0a551ff13062e4b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3a567b1a97e2031044a2c8fb8f59649eff3b8bcc382f123e873eec388c3eea61' AND item_id<>'art_hubei_hg_v1_geo_p05_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q03_r2', 'geo', '地理要素与采分默写', '拓展3 河流地貌的判读方法 · 要点2', '三角洲遇入海来沙减少，向海扩展可能________。', '三角洲遇入海来沙减少，向海扩展可能减慢。', '题目坐标：第5套第3题，第3节 河流地貌的发育 P33。', '基础', 75, 'senior_geo_c16_i19', 'art_hubei_hg_v1_geo_p05_q03', 'art_hubei_hg_v1', 'b16fa8d2477e4edf92d682b987a79fa1f0ebb134fff3cff0fbe4255bbfa49cbf'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i19' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_a0a551ff13062e4b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b16fa8d2477e4edf92d682b987a79fa1f0ebb134fff3cff0fbe4255bbfa49cbf' AND item_id<>'art_hubei_hg_v1_geo_p05_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q03_svg', 'senior', 'geo', 'senior_geo_c16_i19', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="河口三角洲平面示意（非比例尺图）"><title>河口三角洲平面示意（非比例尺图）</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">河口三角洲平面示意（非比例尺图）</text><path d="M29 87H359L580 62V205H30Z" fill="#cae9f4"/><path d="M30 41H364L500 110L529 177L348 185H30Z" fill="#d9bc85"/><path d="M30 108Q155 97 252 126Q318 150 474 114M254 128Q397 147 513 174M306 139Q372 157 394 179" fill="none" stroke="#246a88" stroke-width="9"/><path d="M49 107L224 120" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><text x="82" y="83">河流带来泥沙</text><text x="306" y="71">分流河道</text><text x="441" y="57">近岸海域</text><text x="440" y="206">沙洲与浅滩</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q04', 'senior', 'geo', 'senior_geo_c4_i8', '基础', '选择', '神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站，甲坡面向南，乙坡面向北，仪器均平行坡面。两坡冬季晴天中午接收太阳总辐射差异显著。研究人员另记录到较高海拔点夏季气温比谷地低。
冬季晴天中午，甲点接收的太阳辐射往往较强，关键因素是什么？', '["A. 太阳位于南侧天空，南向坡面对辐射的入射角更有利","B. 甲的纬度一定远低于乙","C. 南坡必使太阳自身辐射能量增大","D. 高山冷空气越多，坡面接收太阳辐射越强"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「宇宙中的地球」所考的过程或区域联系。 宇宙环境题先分清观测位置、太阳辐射来源及天体层级。判断成因时扣住观测对象、尺度与材料信息，避免把短期天气同长期天文变化等同。

【图文信息解码（审题破局点）】
材料与设问：神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站，甲坡面向南，乙坡面向北，仪器均平行坡面。两坡冬季晴天中午接收太阳总辐射差异显著。研究人员另记录到较高海拔点夏季气温比谷地低。
冬季晴天中午，甲点接收的太阳辐射往往较强，关键因素是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
冬季太阳位于偏南天空 → 甲坡朝向直射方向 → 单位坡面积受光较多。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。同海拔同天气下坡向改变了坡面接收直射辐射的几何关系。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜同海拔同天气下坡向改变了坡面接收直射辐射的几何关系。
B项｜因果倒置｜题设同纬度，排除纬度差。
C项｜尺度错判｜坡向只改变接收，不改变热源输出。
D项｜条件忽略｜气温与太阳辐射接收受不同因素影响。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第1章 宇宙中的地球 · 第2节 太阳对地球的影响 · P8 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节太阳对地球的影响】图表研读太阳辐射图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。同海拔同天气下坡向改变了坡面接收直射辐射的几何关系。
北半球中纬山地向阳坡常朝________。｜参考：南
同海拔比较坡面直接辐射量，先检查坡向与太阳________的几何关系。｜参考：入射方向

【相关知识点】
专题04 宇宙中的地球 · 【第二节太阳对地球的影响】图表研读太阳辐射图的判读。复盘可沿「冬季太阳位于偏南天空」回到题干，比对其是否支持「单位坡面积受光较多」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_a89eefe2d5ed8b30', '神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站甲坡面向南乙坡面向北仪器均平行坡面两坡冬季晴天中午接收太阳总辐射差异显著研究人员另记录到较高海拔点夏季气温比谷地低冬季晴天中午甲点接收的太阳辐射往往较强关键因素是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a89eefe2d5ed8b30' AND q_id<>'art_hubei_hg_v1_geo_p05_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q04_r1', 'geo', '地理要素与采分默写', '图表研读太阳辐射图的判读 · 要点1', '北半球中纬山地向阳坡常朝________。', '北半球中纬山地向阳坡常朝南。', '题目坐标：第5套第4题，第2节 太阳对地球的影响 P8。', '基础', 75, 'senior_geo_c4_i8', 'art_hubei_hg_v1_geo_p05_q04', 'art_hubei_hg_v1', 'dfaa661683edf9f413ebfa74b1f9d6297d35ccb8e585cd3f5a4b6e6506f567c5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_a89eefe2d5ed8b30')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='dfaa661683edf9f413ebfa74b1f9d6297d35ccb8e585cd3f5a4b6e6506f567c5' AND item_id<>'art_hubei_hg_v1_geo_p05_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q04_r2', 'geo', '地理要素与采分默写', '图表研读太阳辐射图的判读 · 要点2', '同海拔比较坡面直接辐射量，先检查坡向与太阳________的几何关系。', '同海拔比较坡面直接辐射量，先检查坡向与太阳入射方向的几何关系。', '题目坐标：第5套第4题，第2节 太阳对地球的影响 P8。', '基础', 75, 'senior_geo_c4_i8', 'art_hubei_hg_v1_geo_p05_q04', 'art_hubei_hg_v1', 'fa033111e2a75dc5768102ee9bb682583f3f2d8d709453b377017dda3c34872c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_a89eefe2d5ed8b30')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='fa033111e2a75dc5768102ee9bb682583f3f2d8d709453b377017dda3c34872c' AND item_id<>'art_hubei_hg_v1_geo_p05_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q04_svg', 'senior', 'geo', 'senior_geo_c4_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">冬季太阳位于偏南天空</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">甲坡朝向直射方向</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">单位坡面积受光较多</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q05', 'senior', 'geo', 'senior_geo_c19_i8', '基础', '选择', '神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站，甲坡面向南，乙坡面向北，仪器均平行坡面。两坡冬季晴天中午接收太阳总辐射差异显著。研究人员另记录到较高海拔点夏季气温比谷地低。
若同一山坡由谷地向山顶出现阔叶林向针叶林再向灌草的过渡，首要判断依据是什么？', '["A. 跨越了大陆东、西岸","B. 海拔上升伴随水热条件变化，形成垂直自然带","C. 仅凭同一纬度即可排除植被更替","D. 所有过渡均能仅用经度决定"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境的整体性与差异性」所考的过程或区域联系。 地理要素变化要写出受到影响的其他环节。区域差异解释先判主导尺度，再排除局地条件；示意图表示一般过程，实地仍需与观测相互印证。

【图文信息解码（审题破局点）】
材料与设问：神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站，甲坡面向南，乙坡面向北，仪器均平行坡面。两坡冬季晴天中午接收太阳总辐射差异显著。研究人员另记录到较高海拔点夏季气温比谷地低。
若同一山坡由谷地向山顶出现阔叶林向针叶林再向灌草的过渡，首要判断依据是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
由谷向山顶海拔增加 → 气温与水分条件随高度变化 → 植被形成垂直带谱。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。材料给出夏温随海拔降低，垂直水热差异影响植被组成。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜同一山坡不涉及大陆经向变化。
B项｜正确依据｜材料给出夏温随海拔降低，垂直水热差异影响植被组成。
C项｜尺度错判｜海拔改变水热，能出现明显垂直地域分异。
D项｜条件忽略｜经度不是同坡海拔梯度的主要控制量。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第5章 自然环境的整体性与差异性 · 第2节 自然环境的地域差异性 · P86 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节自然环境的地域差异性】知识3 垂直地域分异规律」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。材料给出夏温随海拔降低，垂直水热差异影响植被组成。
沿同一山坡向不同海拔的自然带变化称为________。｜参考：垂直地域分异
山地垂直带调查需记录坡向与________，防止混淆控制因素。｜参考：海拔

【相关知识点】
专题19 自然环境的整体性与差异性 · 【第二节自然环境的地域差异性】知识3 垂直地域分异规律。复盘可沿「由谷向山顶海拔增加」回到题干，比对其是否支持「植被形成垂直带谱」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_c1d658f43b1941ba', '神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站甲坡面向南乙坡面向北仪器均平行坡面两坡冬季晴天中午接收太阳总辐射差异显著研究人员另记录到较高海拔点夏季气温比谷地低若同一山坡由谷地向山顶出现阔叶林向针叶林再向灌草的过渡首要判断依据是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_c1d658f43b1941ba' AND q_id<>'art_hubei_hg_v1_geo_p05_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q05_r1', 'geo', '地理要素与采分默写', '知识3 垂直地域分异规律 · 要点1', '沿同一山坡向不同海拔的自然带变化称为________。', '沿同一山坡向不同海拔的自然带变化称为垂直地域分异。', '题目坐标：第5套第5题，第2节 自然环境的地域差异性 P86。', '基础', 75, 'senior_geo_c19_i8', 'art_hubei_hg_v1_geo_p05_q05', 'art_hubei_hg_v1', '0954fd98a674595c104036c895b480fd28a07c524149c04d9d99f7d699de9c82'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c19_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_c1d658f43b1941ba')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0954fd98a674595c104036c895b480fd28a07c524149c04d9d99f7d699de9c82' AND item_id<>'art_hubei_hg_v1_geo_p05_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q05_r2', 'geo', '地理要素与采分默写', '知识3 垂直地域分异规律 · 要点2', '山地垂直带调查需记录坡向与________，防止混淆控制因素。', '山地垂直带调查需记录坡向与海拔，防止混淆控制因素。', '题目坐标：第5套第5题，第2节 自然环境的地域差异性 P86。', '基础', 75, 'senior_geo_c19_i8', 'art_hubei_hg_v1_geo_p05_q05', 'art_hubei_hg_v1', 'bf7b84ae3f1b9882f337d63a03c3841294abec4293a969f8810d5cec10dbba6e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c19_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_c1d658f43b1941ba')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='bf7b84ae3f1b9882f337d63a03c3841294abec4293a969f8810d5cec10dbba6e' AND item_id<>'art_hubei_hg_v1_geo_p05_q05_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q05_svg', 'senior', 'geo', 'senior_geo_c19_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第5题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">由谷向山顶海拔增加</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">气温与水分条件随高度</text><text x="227" y="131">变化</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">植被形成垂直带谱</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q05' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q05_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q06', 'senior', 'geo', 'senior_geo_c19_i12', '中等', '选择', '神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站，甲坡面向南，乙坡面向北，仪器均平行坡面。两坡冬季晴天中午接收太阳总辐射差异显著。研究人员另记录到较高海拔点夏季气温比谷地低。
若甲坡植被带上限比乙坡高，能否仅凭坡面冬季日照就下结论？', '["A. 可以，任何季节任意植被都只由一个时点日照决定","B. 不能，因为海拔完全不影响植被","C. 不能，还须核查年水热、积雪、土壤及扰动差异","D. 可以，因为不同坡向温度和水分总等同"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境的整体性与差异性」所考的过程或区域联系。 地理要素变化要写出受到影响的其他环节。区域差异解释先判主导尺度，再排除局地条件；示意图表示一般过程，实地仍需与观测相互印证。

【图文信息解码（审题破局点）】
材料与设问：神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站，甲坡面向南，乙坡面向北，仪器均平行坡面。两坡冬季晴天中午接收太阳总辐射差异显著。研究人员另记录到较高海拔点夏季气温比谷地低。
若甲坡植被带上限比乙坡高，能否仅凭坡面冬季日照就下结论？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
发现坡向辐射差 → 补测全年水热与积雪 → 综合解释同一植被带上限。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。冬季中午辐射只反映部分时间的能量差，带界由综合条件控制。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜单时点单因素不足以确定多年植被分布。
B项｜尺度错判｜否定海拔的生态作用错误。
C项｜正确依据｜冬季中午辐射只反映部分时间的能量差，带界由综合条件控制。
D项｜条件忽略｜坡向本身就可能造成环境差异。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第5章 自然环境的整体性与差异性 · 第2节 自然环境的地域差异性 · P86 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节自然环境的地域差异性】图表研读山地垂直自然带示意图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。冬季中午辐射只反映部分时间的能量差，带界由综合条件控制。
同种植被带坡间高度差可综合热量、水分及________。｜参考：地表条件
以冬季中午的一次观测推出全年带界容易忽略________尺度差。｜参考：时间

【相关知识点】
专题19 自然环境的整体性与差异性 · 【第二节自然环境的地域差异性】图表研读山地垂直自然带示意图的判读。复盘可沿「发现坡向辐射差」回到题干，比对其是否支持「综合解释同一植被带上限」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_98ab5509031b4e03', '神农架山地太阳能试验场在同一纬度和海拔设甲乙两个无遮挡台站甲坡面向南乙坡面向北仪器均平行坡面两坡冬季晴天中午接收太阳总辐射差异显著研究人员另记录到较高海拔点夏季气温比谷地低若甲坡植被带上限比乙坡高能否仅凭坡面冬季日照就下结论'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_98ab5509031b4e03' AND q_id<>'art_hubei_hg_v1_geo_p05_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q06_r1', 'geo', '地理要素与采分默写', '图表研读山地垂直自然带示意图的判读 · 要点1', '同种植被带坡间高度差可综合热量、水分及________。', '同种植被带坡间高度差可综合热量、水分及地表条件。', '题目坐标：第5套第6题，第2节 自然环境的地域差异性 P86。', '基础', 75, 'senior_geo_c19_i12', 'art_hubei_hg_v1_geo_p05_q06', 'art_hubei_hg_v1', '6266120488aa368c508dab61e39b486db3bb789a033c39cebb610d28cb665733'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c19_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_98ab5509031b4e03')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6266120488aa368c508dab61e39b486db3bb789a033c39cebb610d28cb665733' AND item_id<>'art_hubei_hg_v1_geo_p05_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q06_r2', 'geo', '地理要素与采分默写', '图表研读山地垂直自然带示意图的判读 · 要点2', '以冬季中午的一次观测推出全年带界容易忽略________尺度差。', '以冬季中午的一次观测推出全年带界容易忽略时间尺度差。', '题目坐标：第5套第6题，第2节 自然环境的地域差异性 P86。', '基础', 75, 'senior_geo_c19_i12', 'art_hubei_hg_v1_geo_p05_q06', 'art_hubei_hg_v1', 'a567d302f49064f477823256d8b76a085b80e6caf6506f332ac093ca31ea39dc'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c19_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_98ab5509031b4e03')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a567d302f49064f477823256d8b76a085b80e6caf6506f332ac093ca31ea39dc' AND item_id<>'art_hubei_hg_v1_geo_p05_q06_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q06_svg', 'senior', 'geo', 'senior_geo_c19_i12', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第6题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">发现坡向辐射差</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">补测全年水热与积雪</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">综合解释同一植被带上</text><text x="418" y="131">限</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q06' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q06_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q07', 'senior', 'geo', 'senior_geo_c22_i6', '基础', '选择', '襄阳周边某产业园过去以同类整机装配为主。新轨道交通开通后，园区在靠站一侧布设试验中心，吸引零部件企业共同定制，另一侧既有仓库改为中试和售后周转点。三年后研发与检测岗位、跨企业协作订单均上升，装配仍在生产。
园区观测最能说明哪种变化？', '["A. 第一产业已完全替代制造业","B. 所有装配企业已经整体停止生产","C. 土地出现变化必然源自海拔抬升","D. 产业链增加试验、定制和检测等环节，向更高附加值分工延伸"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「城市、产业与区域发展」所考的过程或区域联系。 城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。

【图文信息解码（审题破局点）】
材料与设问：襄阳周边某产业园过去以同类整机装配为主。新轨道交通开通后，园区在靠站一侧布设试验中心，吸引零部件企业共同定制，另一侧既有仓库改为中试和售后周转点。三年后研发与检测岗位、跨企业协作订单均上升，装配仍在生产。
园区观测最能说明哪种变化？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
改善要素联络 → 引入研发检测和定制 → 产业链职能增加并升级。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。新增职能与岗位说明结构在升级，装配环节并未全部退出。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜材料列出的仍是工业与生产性服务。
B项｜尺度错判｜材料最后一句说明装配仍在生产。
C项｜条件忽略｜此处用地调整原因是交通和产业链重新分工。
D项｜正确依据｜新增职能与岗位说明结构在升级，装配环节并未全部退出。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第3章 城市、产业与区域发展 · 第2节 地区产业结构变化 · P49 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地区产业结构变化】知识2 产业结构的升级」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。新增职能与岗位说明结构在升级，装配环节并未全部退出。
产业结构升级可以表现为增加研发、检验等高________职能。｜参考：附加值
零部件与整机联合定制体现产业链________协作。｜参考：上下游

【相关知识点】
专题22 城市、产业与区域发展 · 【第二节地区产业结构变化】知识2 产业结构的升级。复盘可沿「改善要素联络」回到题干，比对其是否支持「产业链职能增加并升级」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_1b431a42e919633e', '襄阳周边某产业园过去以同类整机装配为主新轨道交通开通后园区在靠站一侧布设试验中心吸引零部件企业共同定制另一侧既有仓库改为中试和售后周转点三年后研发与检测岗位跨企业协作订单均上升装配仍在生产园区观测最能说明哪种变化'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_1b431a42e919633e' AND q_id<>'art_hubei_hg_v1_geo_p05_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q07_r1', 'geo', '地理要素与采分默写', '知识2 产业结构的升级 · 要点1', '产业结构升级可以表现为增加研发、检验等高________职能。', '产业结构升级可以表现为增加研发、检验等高附加值职能。', '题目坐标：第5套第7题，第2节 地区产业结构变化 P49。', '基础', 75, 'senior_geo_c22_i6', 'art_hubei_hg_v1_geo_p05_q07', 'art_hubei_hg_v1', '38af0341a45a366b86714a26520f2aed355d3e5570d33db8e1e14e634803eb86'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_1b431a42e919633e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='38af0341a45a366b86714a26520f2aed355d3e5570d33db8e1e14e634803eb86' AND item_id<>'art_hubei_hg_v1_geo_p05_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q07_r2', 'geo', '地理要素与采分默写', '知识2 产业结构的升级 · 要点2', '零部件与整机联合定制体现产业链________协作。', '零部件与整机联合定制体现产业链上下游协作。', '题目坐标：第5套第7题，第2节 地区产业结构变化 P49。', '基础', 75, 'senior_geo_c22_i6', 'art_hubei_hg_v1_geo_p05_q07', 'art_hubei_hg_v1', '6dce9e569542644144761077fead70affc1bfdb0c799202fa0fd777f925a1dd5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_1b431a42e919633e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6dce9e569542644144761077fead70affc1bfdb0c799202fa0fd777f925a1dd5' AND item_id<>'art_hubei_hg_v1_geo_p05_q07_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q08', 'senior', 'geo', 'senior_geo_c12_i12', '基础', '选择', '襄阳周边某产业园过去以同类整机装配为主。新轨道交通开通后，园区在靠站一侧布设试验中心，吸引零部件企业共同定制，另一侧既有仓库改为中试和售后周转点。三年后研发与检测岗位、跨企业协作订单均上升，装配仍在生产。
靠轨道站布设试验中心的直接产业区位考虑最可能是？', '["A. 轨道站会提高附近矿床品位","B. 增进专业人员出行可达性和跨企业交流","C. 已知站侧一定是全园用地最便宜","D. 旧仓库改变表明轨道能替代全部货车"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：襄阳周边某产业园过去以同类整机装配为主。新轨道交通开通后，园区在靠站一侧布设试验中心，吸引零部件企业共同定制，另一侧既有仓库改为中试和售后周转点。三年后研发与检测岗位、跨企业协作订单均上升，装配仍在生产。
靠轨道站布设试验中心的直接产业区位考虑最可能是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
轨道改善人员可达性 → 跨公司技术交流便利 → 研发检测适于站侧集聚。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。研发检测对技术人员和企业面对面协作的可达性敏感。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜交通不能改变矿物组成。
B项｜正确依据｜研发检测对技术人员和企业面对面协作的可达性敏感。
C项｜尺度错判｜材料没有给出地租比较，车站附近也未必低租。
D项｜条件忽略｜不同运输和物流环节仍可分工。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第2节 工业区位因素及其变化 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节工业区位因素及其变化】拓展3 工业区位因素变化的分析」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。研发检测对技术人员和企业面对面协作的可达性敏感。
高技术职能区位常重视人才与交通________。｜参考：可达性
试验中心与生产企业缩短会面时间，可降低________成本。｜参考：沟通协作

【相关知识点】
专题12 产业区位因素 · 【第二节工业区位因素及其变化】拓展3 工业区位因素变化的分析。复盘可沿「轨道改善人员可达性」回到题干，比对其是否支持「研发检测适于站侧集聚」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_6817b3723322d9b6', '襄阳周边某产业园过去以同类整机装配为主新轨道交通开通后园区在靠站一侧布设试验中心吸引零部件企业共同定制另一侧既有仓库改为中试和售后周转点三年后研发与检测岗位跨企业协作订单均上升装配仍在生产靠轨道站布设试验中心的直接产业区位考虑最可能是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6817b3723322d9b6' AND q_id<>'art_hubei_hg_v1_geo_p05_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q08_r1', 'geo', '地理要素与采分默写', '拓展3 工业区位因素变化的分析 · 要点1', '高技术职能区位常重视人才与交通________。', '高技术职能区位常重视人才与交通可达性。', '题目坐标：第5套第8题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i12', 'art_hubei_hg_v1_geo_p05_q08', 'art_hubei_hg_v1', '190ff0161d617d8936bfcf81990c768eaacc7431ab42b090f6f914ba7fc10a1f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_6817b3723322d9b6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='190ff0161d617d8936bfcf81990c768eaacc7431ab42b090f6f914ba7fc10a1f' AND item_id<>'art_hubei_hg_v1_geo_p05_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q08_r2', 'geo', '地理要素与采分默写', '拓展3 工业区位因素变化的分析 · 要点2', '试验中心与生产企业缩短会面时间，可降低________成本。', '试验中心与生产企业缩短会面时间，可降低沟通协作成本。', '题目坐标：第5套第8题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i12', 'art_hubei_hg_v1_geo_p05_q08', 'art_hubei_hg_v1', 'f7b77761f983d38ec1ebb2e5a4887f0fedec03480a6283f9a0b953d43b213e5b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_6817b3723322d9b6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f7b77761f983d38ec1ebb2e5a4887f0fedec03480a6283f9a0b953d43b213e5b' AND item_id<>'art_hubei_hg_v1_geo_p05_q08_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q09', 'senior', 'geo', 'senior_geo_c22_i1', '中等', '选择', '襄阳周边某产业园过去以同类整机装配为主。新轨道交通开通后，园区在靠站一侧布设试验中心，吸引零部件企业共同定制，另一侧既有仓库改为中试和售后周转点。三年后研发与检测岗位、跨企业协作订单均上升，装配仍在生产。
未来如果中心城市研发机构与园区检测点形成常态化合作，其辐射效应表现为什么？', '["A. 必须将全部基层部门搬往中心城市","B. 中心城市影响只发生在行政区内","C. 技术、人才和高等级服务经交通网络向周边共享","D. 技术合作会完全停止货运和通勤"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「城市、产业与区域发展」所考的过程或区域联系。 城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。

【图文信息解码（审题破局点）】
材料与设问：襄阳周边某产业园过去以同类整机装配为主。新轨道交通开通后，园区在靠站一侧布设试验中心，吸引零部件企业共同定制，另一侧既有仓库改为中试和售后周转点。三年后研发与检测岗位、跨企业协作订单均上升，装配仍在生产。
未来如果中心城市研发机构与园区检测点形成常态化合作，其辐射效应表现为什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
中心集聚高等级职能 → 运输及协作网络传输服务 → 周边园区分享到技术能力。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。中心具优质要素，网络合作使其影响扩展到外围园区。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜辐射常通过合作和分工，并不要求全面搬迁。
B项｜尺度错判｜功能联系可跨行政界。
C项｜正确依据｜中心具优质要素，网络合作使其影响扩展到外围园区。
D项｜条件忽略｜联系加强通常增加特定要素流动。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第3章 城市、产业与区域发展 · 第1节 城市的辐射功能 · P40 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节城市的辐射功能】知识1 城市在区域中的作用」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。中心具优质要素，网络合作使其影响扩展到外围园区。
城市辐射是功能和要素通过________向周边扩展。｜参考：联系网络
中心城市的功能影响范围可越过________边界。｜参考：行政

【相关知识点】
专题22 城市、产业与区域发展 · 【第一节城市的辐射功能】知识1 城市在区域中的作用。复盘可沿「中心集聚高等级职能」回到题干，比对其是否支持「周边园区分享到技术能力」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_02b1a8ae2f13a8d0', '襄阳周边某产业园过去以同类整机装配为主新轨道交通开通后园区在靠站一侧布设试验中心吸引零部件企业共同定制另一侧既有仓库改为中试和售后周转点三年后研发与检测岗位跨企业协作订单均上升装配仍在生产未来如果中心城市研发机构与园区检测点形成常态化合作其辐射效应表现为什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_02b1a8ae2f13a8d0' AND q_id<>'art_hubei_hg_v1_geo_p05_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q09_r1', 'geo', '地理要素与采分默写', '知识1 城市在区域中的作用 · 要点1', '城市辐射是功能和要素通过________向周边扩展。', '城市辐射是功能和要素通过联系网络向周边扩展。', '题目坐标：第5套第9题，第1节 城市的辐射功能 P40。', '基础', 75, 'senior_geo_c22_i1', 'art_hubei_hg_v1_geo_p05_q09', 'art_hubei_hg_v1', '70fd2e8cfe1f94fde1c3b24455b4d6f774ef87c5cdda0b9c2880efed67cc4489'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_02b1a8ae2f13a8d0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='70fd2e8cfe1f94fde1c3b24455b4d6f774ef87c5cdda0b9c2880efed67cc4489' AND item_id<>'art_hubei_hg_v1_geo_p05_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q09_r2', 'geo', '地理要素与采分默写', '知识1 城市在区域中的作用 · 要点2', '中心城市的功能影响范围可越过________边界。', '中心城市的功能影响范围可越过行政边界。', '题目坐标：第5套第9题，第1节 城市的辐射功能 P40。', '基础', 75, 'senior_geo_c22_i1', 'art_hubei_hg_v1_geo_p05_q09', 'art_hubei_hg_v1', '1227e16ee3598597c29e8b132e52280a399e449963d15ef80b3ea45e0e1c0c14'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_02b1a8ae2f13a8d0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1227e16ee3598597c29e8b132e52280a399e449963d15ef80b3ea45e0e1c0c14' AND item_id<>'art_hubei_hg_v1_geo_p05_q09_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q10', 'senior', 'geo', 'senior_geo_c23_i7', '基础', '选择', '某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水，同时约定调出流域的最低生态下泄量。城市拟用处理后的再生水替代部分工业自来水。输水线路长且需跨越一处分水岭。
跨流域调水的直接出发点是什么？', '["A. 水资源供需全国各地完全一致","B. 只有饮用水质量是矛盾，无任何水量不足","C. 城市缺水意味着调出区永远不必评估内需","D. 水资源供需在地域和季节上不匹配"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区际联系与区域协调发展」所考的过程或区域联系。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水，同时约定调出流域的最低生态下泄量。城市拟用处理后的再生水替代部分工业自来水。输水线路长且需跨越一处分水岭。
跨流域调水的直接出发点是什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
调出侧特定季节有余量 → 输入侧需求超过当地供给 → 跨流域调配缓解不匹配。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。调水把丰水阶段可调余量输至供不应求地区。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜题设同时存在季节余量和缺水城市。
B项｜尺度错判｜题设明确城市季节缺水。
C项｜条件忽略｜上游生态用水和自身用水需优先纳入。
D项｜正确依据｜调水把丰水阶段可调余量输至供不应求地区。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第2节 资源跨区域调配 · P69 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节资源跨区域调配】知识1 资源跨区域调配与区域发展」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。调水把丰水阶段可调余量输至供不应求地区。
跨区域调配针对资源数量与需求的________错位。｜参考：空间或时序
确定可调水量应先扣除源区自身及下游的合理________需求。｜参考：用水

【相关知识点】
专题23 区际联系与区域协调发展 · 【第二节资源跨区域调配】知识1 资源跨区域调配与区域发展。复盘可沿「调出侧特定季节有余量」回到题干，比对其是否支持「跨流域调配缓解不匹配」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_c1c62dfb6975ca57', '某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水同时约定调出流域的最低生态下泄量城市拟用处理后的再生水替代部分工业自来水输水线路长且需跨越一处分水岭跨流域调水的直接出发点是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_c1c62dfb6975ca57' AND q_id<>'art_hubei_hg_v1_geo_p05_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q10_r1', 'geo', '地理要素与采分默写', '知识1 资源跨区域调配与区域发展 · 要点1', '跨区域调配针对资源数量与需求的________错位。', '跨区域调配针对资源数量与需求的空间或时序错位。', '题目坐标：第5套第10题，第2节 资源跨区域调配 P69。', '基础', 75, 'senior_geo_c23_i7', 'art_hubei_hg_v1_geo_p05_q10', 'art_hubei_hg_v1', 'eb0dc97565121d471e9a38d8f47e61147c6fc4cfb41967f2fee1338cca1eec45'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_c1c62dfb6975ca57')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='eb0dc97565121d471e9a38d8f47e61147c6fc4cfb41967f2fee1338cca1eec45' AND item_id<>'art_hubei_hg_v1_geo_p05_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q10_r2', 'geo', '地理要素与采分默写', '知识1 资源跨区域调配与区域发展 · 要点2', '确定可调水量应先扣除源区自身及下游的合理________需求。', '确定可调水量应先扣除源区自身及下游的合理用水需求。', '题目坐标：第5套第10题，第2节 资源跨区域调配 P69。', '基础', 75, 'senior_geo_c23_i7', 'art_hubei_hg_v1_geo_p05_q10', 'art_hubei_hg_v1', '4a5dc90363342323307c31dbcd7ff4736cc50c9b7bf6b25e51ff8c9401c3bcc7'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_c1c62dfb6975ca57')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4a5dc90363342323307c31dbcd7ff4736cc50c9b7bf6b25e51ff8c9401c3bcc7' AND item_id<>'art_hubei_hg_v1_geo_p05_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q11', 'senior', 'geo', 'senior_geo_c23_i1', '基础', '选择', '某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水，同时约定调出流域的最低生态下泄量。城市拟用处理后的再生水替代部分工业自来水。输水线路长且需跨越一处分水岭。
最低生态下泄量的约定主要保护什么？', '["A. 调出流域下游河道的基本水文和生态功能","B. 保证引水城市取用无限水量","C. 清空调出区下游水库提高枯水频率","D. 过线后只须监测调入地，不必监测上游下游"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区际联系与区域协调发展」所考的过程或区域联系。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水，同时约定调出流域的最低生态下泄量。城市拟用处理后的再生水替代部分工业自来水。输水线路长且需跨越一处分水岭。
最低生态下泄量的约定主要保护什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
上游取水改变下游流量 → 设最低下泄限制取水幅度 → 保护原流域生态及共同用水。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。避免上游调水后下游流量长期过低，维护水生态与必要生产生活用水。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜避免上游调水后下游流量长期过低，维护水生态与必要生产生活用水。
B项｜因果倒置｜生态约束反而限定可调余水。
C项｜尺度错判｜最低下泄相当于保底，方向相反。
D项｜条件忽略｜上下游协作需要多端流量共同核对。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第1节 流域内协调发展 · P60 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节流域内协调发展】知识1 流域内部水资源协作开发」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。避免上游调水后下游流量长期过低，维护水生态与必要生产生活用水。
调水工程常为原流域下游预留最低________流量。｜参考：生态
流域协作应统筹上下游和既有的________功能。｜参考：水生态

【相关知识点】
专题23 区际联系与区域协调发展 · 【第一节流域内协调发展】知识1 流域内部水资源协作开发。复盘可沿「上游取水改变下游流量」回到题干，比对其是否支持「保护原流域生态及共同用水」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_cf06d5f3c54e0a35', '某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水同时约定调出流域的最低生态下泄量城市拟用处理后的再生水替代部分工业自来水输水线路长且需跨越一处分水岭最低生态下泄量的约定主要保护什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_cf06d5f3c54e0a35' AND q_id<>'art_hubei_hg_v1_geo_p05_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q11_r1', 'geo', '地理要素与采分默写', '知识1 流域内部水资源协作开发 · 要点1', '调水工程常为原流域下游预留最低________流量。', '调水工程常为原流域下游预留最低生态流量。', '题目坐标：第5套第11题，第1节 流域内协调发展 P60。', '基础', 75, 'senior_geo_c23_i1', 'art_hubei_hg_v1_geo_p05_q11', 'art_hubei_hg_v1', '6cc91f0f6ae86719c6ea7a8cd10704298a42eb722d7015e7378f33b2e1b9ebd1'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_cf06d5f3c54e0a35')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6cc91f0f6ae86719c6ea7a8cd10704298a42eb722d7015e7378f33b2e1b9ebd1' AND item_id<>'art_hubei_hg_v1_geo_p05_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q11_r2', 'geo', '地理要素与采分默写', '知识1 流域内部水资源协作开发 · 要点2', '流域协作应统筹上下游和既有的________功能。', '流域协作应统筹上下游和既有的水生态功能。', '题目坐标：第5套第11题，第1节 流域内协调发展 P60。', '基础', 75, 'senior_geo_c23_i1', 'art_hubei_hg_v1_geo_p05_q11', 'art_hubei_hg_v1', '30c9ad55189f65fba6b9f8005eb83fa543c00eaa80bbcce8f188d8ae6de0b705'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_cf06d5f3c54e0a35')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='30c9ad55189f65fba6b9f8005eb83fa543c00eaa80bbcce8f188d8ae6de0b705' AND item_id<>'art_hubei_hg_v1_geo_p05_q11_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q12', 'senior', 'geo', 'senior_geo_c25_i4', '中等', '选择', '某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水，同时约定调出流域的最低生态下泄量。城市拟用处理后的再生水替代部分工业自来水。输水线路长且需跨越一处分水岭。
与跨岭增大引水相比，再生水替代的一项较直接作用是什么？', '["A. 完全放弃必要的水质分级","B. 新增再生水等于天然河水流入量增加","C. 减少工业对高品质新水的刚性取用，降低外调需求","D. 使跨区域输水无维护成本"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水，同时约定调出流域的最低生态下泄量。城市拟用处理后的再生水替代部分工业自来水。输水线路长且需跨越一处分水岭。
与跨岭增大引水相比，再生水替代的一项较直接作用是什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
再生水满足非饮用工序标准 → 替代部分新水用量 → 缓解供给压力与远距离输水需求。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。合格再生水用于适合的工序可减少需从远处调入的新水。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜再生水必须按用途满足标准。
B项｜尺度错判｜把本地使用后的水再利用与增加天然补给不同。
C项｜正确依据｜合格再生水用于适合的工序可减少需从远处调入的新水。
D项｜条件忽略｜节水可减需求，但工程仍有运维。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第1节 资源安全对国家安全的影响 · P22 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节资源安全对国家安全的影响】拓展 我国水资源与国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。合格再生水用于适合的工序可减少需从远处调入的新水。
工业用水再利用可减少取用的________。｜参考：新水
再生水配置应遵循按用途匹配________的原则。｜参考：水质

【相关知识点】
专题25 资源安全与国家安全 · 【第一节资源安全对国家安全的影响】拓展 我国水资源与国家安全。复盘可沿「再生水满足非饮用工序标准」回到题干，比对其是否支持「缓解供给压力与远距离输水需求」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_be262a313f07ecaf', '某水资源优化方案拟将有丰水期余量的上游流域向季节性缺水城市供水同时约定调出流域的最低生态下泄量城市拟用处理后的再生水替代部分工业自来水输水线路长且需跨越一处分水岭与跨岭增大引水相比再生水替代的一项较直接作用是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_be262a313f07ecaf' AND q_id<>'art_hubei_hg_v1_geo_p05_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q12_r1', 'geo', '地理要素与采分默写', '拓展 我国水资源与国家安全 · 要点1', '工业用水再利用可减少取用的________。', '工业用水再利用可减少取用的新水。', '题目坐标：第5套第12题，第1节 资源安全对国家安全的影响 P22。', '基础', 75, 'senior_geo_c25_i4', 'art_hubei_hg_v1_geo_p05_q12', 'art_hubei_hg_v1', '97fd96e432a1a4946b5307390ea91e1525abb434e6b392c1256e29fea7274225'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_be262a313f07ecaf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='97fd96e432a1a4946b5307390ea91e1525abb434e6b392c1256e29fea7274225' AND item_id<>'art_hubei_hg_v1_geo_p05_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q12_r2', 'geo', '地理要素与采分默写', '拓展 我国水资源与国家安全 · 要点2', '再生水配置应遵循按用途匹配________的原则。', '再生水配置应遵循按用途匹配水质的原则。', '题目坐标：第5套第12题，第1节 资源安全对国家安全的影响 P22。', '基础', 75, 'senior_geo_c25_i4', 'art_hubei_hg_v1_geo_p05_q12', 'art_hubei_hg_v1', 'c67a1006ce1c5d5689645c6b6069e8f7d5504a9a69bb861ea53c60736253f055'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_be262a313f07ecaf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c67a1006ce1c5d5689645c6b6069e8f7d5504a9a69bb861ea53c60736253f055' AND item_id<>'art_hubei_hg_v1_geo_p05_q12_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q13', 'senior', 'geo', 'senior_geo_c24_i8', '基础', '选择', '高海拔社区拟开发两处泉眼。甲泉流量大而矿化度超过饮用标准，规模养殖会占取其多数枯水流量；乙泉枯水流量小但矿化度较低，社区已经长期少量取饮。两处均向下游湿地补水。规划资料给出的数值均为题设。
以稳定饮用供水为目标，不能仅依据甲泉水量大决定接入，核心理由是？', '["A. 甲水量大即可直接判断矿化度一定低","B. 乙矿化度低所以必然可无限扩大供水","C. 任何泉水的质量都无法测量","D. 可用资源兼看用途标准、资源质量及生态约束"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境与人类社会」所考的过程或区域联系。 自然环境既提供资源与生态服务，也具有阈值。分析影响应区分直接用量与间接服务，结合材料说明何种利用方式改变了系统的自我调节能力。

【图文信息解码（审题破局点）】
材料与设问：高海拔社区拟开发两处泉眼。甲泉流量大而矿化度超过饮用标准，规模养殖会占取其多数枯水流量；乙泉枯水流量小但矿化度较低，社区已经长期少量取饮。两处均向下游湿地补水。规划资料给出的数值均为题设。
以稳定饮用供水为目标，不能仅依据甲泉水量大决定接入，核心理由是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
判断源区季节水量 → 按需核验水质并留生态水 → 确定可用水资源。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。原水水量并不等于达标水量，还需考虑湿地所需来水。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜材料指出矿化度较高，数量不能替代质量。
B项｜尺度错判｜乙枯水流量小并同时补给湿地。
C项｜条件忽略｜矿化度等可通过定量检测获得。
D项｜正确依据｜原水水量并不等于达标水量，还需考虑湿地所需来水。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第1章 自然环境与人类社会 · 第2节 自然资源及其利用 · P6 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节自然资源及其利用】拓展1 自然资源的数量特征和质量特征」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。原水水量并不等于达标水量，还需考虑湿地所需来水。
可用自然资源取决于数量、质量及可持续________边界。｜参考：利用
判断可饮水量时不能用未经处理的________直接替代。｜参考：原水流量

【相关知识点】
专题24 自然环境与人类社会 · 【第二节自然资源及其利用】拓展1 自然资源的数量特征和质量特征。复盘可沿「判断源区季节水量」回到题干，比对其是否支持「确定可用水资源」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_e974762ed25ede94', '高海拔社区拟开发两处泉眼甲泉流量大而矿化度超过饮用标准规模养殖会占取其多数枯水流量乙泉枯水流量小但矿化度较低社区已经长期少量取饮两处均向下游湿地补水规划资料给出的数值均为题设以稳定饮用供水为目标不能仅依据甲泉水量大决定接入核心理由是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e974762ed25ede94' AND q_id<>'art_hubei_hg_v1_geo_p05_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q13_r1', 'geo', '地理要素与采分默写', '拓展1 自然资源的数量特征和质量特征 · 要点1', '可用自然资源取决于数量、质量及可持续________边界。', '可用自然资源取决于数量、质量及可持续利用边界。', '题目坐标：第5套第13题，第2节 自然资源及其利用 P6。', '基础', 75, 'senior_geo_c24_i8', 'art_hubei_hg_v1_geo_p05_q13', 'art_hubei_hg_v1', 'd811d5bf62e941dc1c0c12bc853fc3c6a0fda58102044107f17484cc11f3cf2a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_e974762ed25ede94')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d811d5bf62e941dc1c0c12bc853fc3c6a0fda58102044107f17484cc11f3cf2a' AND item_id<>'art_hubei_hg_v1_geo_p05_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q13_r2', 'geo', '地理要素与采分默写', '拓展1 自然资源的数量特征和质量特征 · 要点2', '判断可饮水量时不能用未经处理的________直接替代。', '判断可饮水量时不能用未经处理的原水流量直接替代。', '题目坐标：第5套第13题，第2节 自然资源及其利用 P6。', '基础', 75, 'senior_geo_c24_i8', 'art_hubei_hg_v1_geo_p05_q13', 'art_hubei_hg_v1', '6c4774d699698302bf02b1e3e452c44132ae368e6d0f0c5c340d2414c44d336c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_e974762ed25ede94')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6c4774d699698302bf02b1e3e452c44132ae368e6d0f0c5c340d2414c44d336c' AND item_id<>'art_hubei_hg_v1_geo_p05_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q14', 'senior', 'geo', 'senior_geo_c24_i2', '基础', '选择', '高海拔社区拟开发两处泉眼。甲泉流量大而矿化度超过饮用标准，规模养殖会占取其多数枯水流量；乙泉枯水流量小但矿化度较低，社区已经长期少量取饮。两处均向下游湿地补水。规划资料给出的数值均为题设。
减少泉水下游湿地供水最直接影响哪几类服务？', '["A. 湿地水文调节及为水生生物提供栖息地","B. 只改善文化游憩，其他均无关","C. 必使整个大陆太阳能供应减少","D. 调节与支撑功能都会无条件增强"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然环境与人类社会」所考的过程或区域联系。 自然环境既提供资源与生态服务，也具有阈值。分析影响应区分直接用量与间接服务，结合材料说明何种利用方式改变了系统的自我调节能力。

【图文信息解码（审题破局点）】
材料与设问：高海拔社区拟开发两处泉眼。甲泉流量大而矿化度超过饮用标准，规模养殖会占取其多数枯水流量；乙泉枯水流量小但矿化度较低，社区已经长期少量取饮。两处均向下游湿地补水。规划资料给出的数值均为题设。
减少泉水下游湿地供水最直接影响哪几类服务？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
泉水被过量截取 → 湿地水位及水面缩减 → 调节与栖息支撑服务受损。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。来水维持水位、生境和蓄滞能力，可能影响调节与支撑服务。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜来水维持水位、生境和蓄滞能力，可能影响调节与支撑服务。
B项｜因果倒置｜缺水可能损害水文及栖息服务。
C项｜尺度错判｜局地泉流变化不能直接改变大陆辐射。
D项｜条件忽略｜减少补给可能使湿地萎缩。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第1章 自然环境与人类社会 · 第1节 自然环境的服务功能 · P2 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节自然环境的服务功能】知识2 可持续利用自然环境的服务」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。来水维持水位、生境和蓄滞能力，可能影响调节与支撑服务。
维持湿地生物生境属于生态系统的________服务。｜参考：支撑
湿地控制流量和旱涝风险属于________服务。｜参考：调节

【相关知识点】
专题24 自然环境与人类社会 · 【第一节自然环境的服务功能】知识2 可持续利用自然环境的服务。复盘可沿「泉水被过量截取」回到题干，比对其是否支持「调节与栖息支撑服务受损」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_eb1f96956a3f18c9', '高海拔社区拟开发两处泉眼甲泉流量大而矿化度超过饮用标准规模养殖会占取其多数枯水流量乙泉枯水流量小但矿化度较低社区已经长期少量取饮两处均向下游湿地补水规划资料给出的数值均为题设减少泉水下游湿地供水最直接影响哪几类服务'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_eb1f96956a3f18c9' AND q_id<>'art_hubei_hg_v1_geo_p05_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q14_r1', 'geo', '地理要素与采分默写', '知识2 可持续利用自然环境的服务 · 要点1', '维持湿地生物生境属于生态系统的________服务。', '维持湿地生物生境属于生态系统的支撑服务。', '题目坐标：第5套第14题，第1节 自然环境的服务功能 P2。', '基础', 75, 'senior_geo_c24_i2', 'art_hubei_hg_v1_geo_p05_q14', 'art_hubei_hg_v1', '3305d8b575e5cbcfd4dd0997ded5d9af1842e342689c5c5f23f31b2cdb63bca6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_eb1f96956a3f18c9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3305d8b575e5cbcfd4dd0997ded5d9af1842e342689c5c5f23f31b2cdb63bca6' AND item_id<>'art_hubei_hg_v1_geo_p05_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q14_r2', 'geo', '地理要素与采分默写', '知识2 可持续利用自然环境的服务 · 要点2', '湿地控制流量和旱涝风险属于________服务。', '湿地控制流量和旱涝风险属于调节服务。', '题目坐标：第5套第14题，第1节 自然环境的服务功能 P2。', '基础', 75, 'senior_geo_c24_i2', 'art_hubei_hg_v1_geo_p05_q14', 'art_hubei_hg_v1', 'd7a073e5824a44307bd0c765741a2967ba1c89f83cd704950afe5869a9c9b143'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c24_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_eb1f96956a3f18c9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d7a073e5824a44307bd0c765741a2967ba1c89f83cd704950afe5869a9c9b143' AND item_id<>'art_hubei_hg_v1_geo_p05_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q15', 'senior', 'geo', 'senior_geo_c27_i7', '中等', '选择', '高海拔社区拟开发两处泉眼。甲泉流量大而矿化度超过饮用标准，规模养殖会占取其多数枯水流量；乙泉枯水流量小但矿化度较低，社区已经长期少量取饮。两处均向下游湿地补水。规划资料给出的数值均为题设。
若开展社区水源治理，兼顾不增加不安全饮用水与保护下游，最合理的安排是？', '["A. 批准无限采泉并取消枯水监测","B. 持续监测水质、枯水限采并让社区参与监督","C. 只公布风景图不公布水质与生态数据","D. 鼓励所有家庭把高矿化度甲水直接当饮用水"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「保障国家安全的资源、环境战略与行动」所考的过程或区域联系。 采取资源与环境战略时，同时考虑近期可实施性和长期恢复。措施宜明确空间单元及其管理对象，避免仅用不具操作对象的泛化口号。

【图文信息解码（审题破局点）】
材料与设问：高海拔社区拟开发两处泉眼。甲泉流量大而矿化度超过饮用标准，规模养殖会占取其多数枯水流量；乙泉枯水流量小但矿化度较低，社区已经长期少量取饮。两处均向下游湿地补水。规划资料给出的数值均为题设。
若开展社区水源治理，兼顾不增加不安全饮用水与保护下游，最合理的安排是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
设立质量和取水阈值 → 公示监测并守住湿地生态需求 → 保障社区用水安全。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。分类使用、监测和总量约束能同时处理水质与萎缩风险。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜缺水时风险较高，不能撤除约束。
B项｜正确依据｜分类使用、监测和总量约束能同时处理水质与萎缩风险。
C项｜尺度错判｜无法监督饮水与限采是否兑现。
D项｜条件忽略｜未经相应处理存在不达标风险。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第4章 保障国家安全的资源、环境战略与行动 · 第2节 国家战略与政策 · P99 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节国家战略与政策】知识3 推动公众参与」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。分类使用、监测和总量约束能同时处理水质与萎缩风险。
生态治理公众参与常依赖信息公开与________。｜参考：监督
面向枯水季的取水指标应以关键期可供水量制定________。｜参考：上限

【相关知识点】
专题27 保障国家安全的资源、环境战略与行动 · 【第二节国家战略与政策】知识3 推动公众参与。复盘可沿「设立质量和取水阈值」回到题干，比对其是否支持「保障社区用水安全」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_9c1eafd703ea6451', '高海拔社区拟开发两处泉眼甲泉流量大而矿化度超过饮用标准规模养殖会占取其多数枯水流量乙泉枯水流量小但矿化度较低社区已经长期少量取饮两处均向下游湿地补水规划资料给出的数值均为题设若开展社区水源治理兼顾不增加不安全饮用水与保护下游最合理的安排是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_9c1eafd703ea6451' AND q_id<>'art_hubei_hg_v1_geo_p05_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q15_r1', 'geo', '地理要素与采分默写', '知识3 推动公众参与 · 要点1', '生态治理公众参与常依赖信息公开与________。', '生态治理公众参与常依赖信息公开与监督。', '题目坐标：第5套第15题，第2节 国家战略与政策 P99。', '基础', 75, 'senior_geo_c27_i7', 'art_hubei_hg_v1_geo_p05_q15', 'art_hubei_hg_v1', '1be59b42f64e153e6f60efd59d1bc95016a426ce003863fe4fcd365ef333a295'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_9c1eafd703ea6451')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1be59b42f64e153e6f60efd59d1bc95016a426ce003863fe4fcd365ef333a295' AND item_id<>'art_hubei_hg_v1_geo_p05_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q15_r2', 'geo', '地理要素与采分默写', '知识3 推动公众参与 · 要点2', '面向枯水季的取水指标应以关键期可供水量制定________。', '面向枯水季的取水指标应以关键期可供水量制定上限。', '题目坐标：第5套第15题，第2节 国家战略与政策 P99。', '基础', 75, 'senior_geo_c27_i7', 'art_hubei_hg_v1_geo_p05_q15', 'art_hubei_hg_v1', '14afc335d9f8f956c21fc24f846a8daf22134c121aa5d72967afad2d2ba8cca9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_9c1eafd703ea6451')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='14afc335d9f8f956c21fc24f846a8daf22134c121aa5d72967afad2d2ba8cca9' AND item_id<>'art_hubei_hg_v1_geo_p05_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q16', 'senior', 'geo', 'senior_geo_c16_i7', '中等', '解答', '某公路拟穿越受构造和侵蚀共同作用的山区。
教学模拟剖面：甲地岩层向上拱，地层中心比两侧老，拱顶节理发育，现为谷地。乙地岩层向下弯，中心比两侧新，中心岩层较坚实，现为山岭。公路可选择绕行或勘探后穿隧道。
（1）判定甲乙的地质构造，列出各自判据并说明识别原则。（6分）
（2）解释甲谷与乙岭并存的成因。（6分）
（3）为工程选址比较谷地、山岭并提出地质勘探要求。（6分）', '[]', '（1）甲是背斜，构造证据是岩层上拱且中心老【2分】；乙是向斜，构造证据是岩层下弯且中心新【2分】；构造须读岩层形态和相对年代，不能只按地表山谷判断【2分】
（2）背斜顶部受到张裂等作用，破碎岩层更易被外力剥蚀成谷【2分】；乙部岩层坚实，外力侵蚀较慢，保留成相对高地【2分】；差异侵蚀可使背斜成谷、向斜成岭，地貌与原始拱弯相反【2分】
（3）谷地可降低道路坡度，但需核查洪水、滑坡与碎裂带风险【2分】；隧道可缩短距离，但须评估埋深、围岩稳定及突水风险【2分】；钻探查明断裂、岩性和地下水，比较方案成本和灾害风险【2分】', '【区域定位与空间尺度】
某公路拟穿越受构造和侵蚀共同作用的山区。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：某公路拟穿越受构造和侵蚀共同作用的山区。
教学模拟剖面：甲地岩层向上拱，地层中心比两侧老，拱顶节理发育，现为谷地。乙地岩层向下弯，中心比两侧新，中心岩层较坚实，现为山岭。公路可选择绕行或勘探后穿隧道。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
水平挤压使地层形成背斜与向斜 → 顶部破裂与不同岩性抗蚀能力引发差异侵蚀 → 背斜可以变成谷、向斜可以成岭，工程须查明地层而非只看地形。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。水平挤压使地层形成背斜与向斜 → 顶部破裂与不同岩性抗蚀能力引发差异侵蚀 → 背斜可以变成谷、向斜可以成岭，工程须查明地层而非只看地形

【评分细则拆解与踩点诊断】
第1问【6分】 判定甲乙的地质构造，列出各自判据并说明识别原则。
甲地岩层向上拱 → 背斜 → 甲是背斜，构造证据是岩层上拱且中心老【2分】
乙地岩层向下弯 → 向斜 → 乙是向斜，构造证据是岩层下弯且中心新【2分】
中心比两侧老 → 岩层判读原则 → 构造须读岩层形态和相对年代，不能只按地表山谷判断【2分】
第2问【6分】 解释甲谷与乙岭并存的成因。
拱顶节理发育 → 张裂与侵蚀 → 背斜顶部受到张裂等作用，破碎岩层更易被外力剥蚀成谷【2分】
中心岩层较坚实 → 抗侵蚀能力 → 乙部岩层坚实，外力侵蚀较慢，保留成相对高地【2分】
现为谷地 → 地形倒置 → 差异侵蚀可使背斜成谷、向斜成岭，地貌与原始拱弯相反【2分】
第3问【6分】 为工程选址比较谷地、山岭并提出地质勘探要求。
现为谷地 → 走谷方案 → 谷地可降低道路坡度，但需核查洪水、滑坡与碎裂带风险【2分】
穿隧道 → 隧道围岩 → 隧道可缩短距离，但须评估埋深、围岩稳定及突水风险【2分】
勘探后穿隧道 → 工程勘探 → 钻探查明断裂、岩性和地下水，比较方案成本和灾害风险【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第2节 构造地貌的形成 · P26 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节构造地貌的形成】知识1 地质构造与地貌」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。水平挤压使地层形成背斜与向斜 → 顶部破裂与不同岩性抗蚀能力引发差异侵蚀 → 背斜可以变成谷、向斜可以成岭，工程须查明地层而非只看地形
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
中心岩层较两翼老且向上拱的构造为________｜参考：背斜
背斜成谷、向斜成岭常反映外力________的差异｜参考：侵蚀

【相关知识点】
专题16 地表形态的塑造 · 【第二节构造地貌的形成】知识1 地质构造与地貌。复盘可沿「水平挤压使地层形成背斜与向斜」回到题干，比对其是否支持「背斜可以变成谷、向斜可以成岭，工程须查明地层而非只看地形」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_ed09c208ca2447f4', '某公路拟穿越受构造和侵蚀共同作用的山区教学模拟剖面甲地岩层向上拱地层中心比两侧老拱顶节理发育现为谷地乙地岩层向下弯中心比两侧新中心岩层较坚实现为山岭公路可选择绕行或勘探后穿隧道#判定甲乙的地质构造列出各自判据并说明识别原则#分#解释甲谷与乙岭并存的成因#分#为工程选址比较谷地山岭并提出地质勘探要求#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ed09c208ca2447f4' AND q_id<>'art_hubei_hg_v1_geo_p05_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q16_r1', 'geo', '地理要素与采分默写', '知识1 地质构造与地貌 · 要点1', '中心岩层较两翼老且向上拱的构造为________', '中心岩层较两翼老且向上拱的构造为背斜', '题目坐标：第5套第16题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i7', 'art_hubei_hg_v1_geo_p05_q16', 'art_hubei_hg_v1', '335e08330ce8417e281bbe3ec7494cce7c7c1900a023bb4fb9402965ed456530'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_ed09c208ca2447f4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='335e08330ce8417e281bbe3ec7494cce7c7c1900a023bb4fb9402965ed456530' AND item_id<>'art_hubei_hg_v1_geo_p05_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q16_r2', 'geo', '地理要素与采分默写', '知识1 地质构造与地貌 · 要点2', '背斜成谷、向斜成岭常反映外力________的差异', '背斜成谷、向斜成岭常反映外力侵蚀的差异', '题目坐标：第5套第16题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i7', 'art_hubei_hg_v1_geo_p05_q16', 'art_hubei_hg_v1', '757ddd60eb034b631eb2de19cc8c17c2756b080b76dcb578a2c5f59c17500d99'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_ed09c208ca2447f4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='757ddd60eb034b631eb2de19cc8c17c2756b080b76dcb578a2c5f59c17500d99' AND item_id<>'art_hubei_hg_v1_geo_p05_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p05_q16_svg', 'senior', 'geo', 'senior_geo_c16_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第05套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="岩层构造判读与地形倒置剖面">
  <title>岩层构造判读与地形倒置剖面</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><rect x="25" y="43" width="265" height="144" fill="#f3e1c8" stroke="#183b4b"/><rect x="309" y="43" width="265" height="144" fill="#f3e1c8" stroke="#183b4b"/>
     <path d="M27 103Q157 2 288 103M27 132Q157 31 288 132M27 161Q157 60 288 161M311 69Q442 171 572 69M311 99Q442 201 572 99M311 128Q442 230 572 128" fill="none" stroke="#865926" stroke-width="3"/>
     <path d="M29 78L105 69L157 126L215 69L287 78M311 102L386 102L443 53L512 102L572 102" fill="none" stroke="#247a59" stroke-width="4"/>
     <text x="38" y="34" fill="#183b4b">甲 背斜岩层上拱，中心较老</text><text x="320" y="34" fill="#183b4b">乙 向斜岩层下弯，中心较新</text>
     <text x="38" y="208" fill="#183b4b">绿线为地表｜甲成谷</text><text x="320" y="208" fill="#183b4b">乙中心岩层较坚实，保留为岭</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第05套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p05_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q17', 'senior', 'geo', 'senior_geo_c10_i7', '中等', '解答', '某中部县由劳动力净外流逐步转向出现部分青年返乡定居。
教学模拟访谈：青年早年多迁往沿海制衣厂。近年本县建设物流园与加工园，部分就业收入仍低于沿海，但有靠近老人子女的优势；有工人只在春节短期回乡。
（1）归纳早年迁出与近年返乡的不同驱动力，并识别哪类活动不构成人口迁移。（6分）
（2）说明返乡对劳动力、公共服务和家庭三方面的影响。（6分）
（3）提出县域改善就业吸引力及公共服务的措施。（6分）', '[]', '（1）沿海工厂就业和收入机会吸引劳动力迁入【2分】；新增岗位吸引具经验的劳动力留居或返乡【2分】；短期探亲不改变长期居住地，不能判作人口迁移【2分】
（2）改善本地劳动力年龄结构，带回部分技能经验【2分】；返乡家庭增多会调整托幼、教育和养老等需求【2分】；减少家庭分离，便于照料老人和儿童【2分】
（3）围绕当地加工、物流岗位提供技能培训和就业匹配【2分】；发展附加值更高的加工与服务，提高综合报酬和岗位稳定性【2分】；合理规划通勤、医疗、托幼和教育供给，降低家庭定居成本【2分】', '【区域定位与空间尺度】
某中部县由劳动力净外流逐步转向出现部分青年返乡定居。 人口问题先判断总量、增量还是比例。自然变动与机械变动要分开推断。若讨论迁移，应分别说明迁出动因、迁入吸引及限制条件。

【图文信息解码（审题破局点）】
材料与设问：某中部县由劳动力净外流逐步转向出现部分青年返乡定居。
教学模拟访谈：青年早年多迁往沿海制衣厂。近年本县建设物流园与加工园，部分就业收入仍低于沿海，但有靠近老人子女的优势；有工人只在春节短期回乡。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
沿海原有岗位吸引县域青年迁出 → 县域物流加工岗位增加且家庭照料需求增强 → 一些青年返乡长期定居，改变劳动力结构和服务需求。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。沿海原有岗位吸引县域青年迁出 → 县域物流加工岗位增加且家庭照料需求增强 → 一些青年返乡长期定居，改变劳动力结构和服务需求

【评分细则拆解与踩点诊断】
第1问【6分】 归纳早年迁出与近年返乡的不同驱动力，并识别哪类活动不构成人口迁移。
迁往沿海制衣厂 → 就业拉力 → 沿海工厂就业和收入机会吸引劳动力迁入【2分】
本县建设物流园与加工园 → 本地产业拉力 → 新增岗位吸引具经验的劳动力留居或返乡【2分】
春节短期回乡 → 人口流动与迁移区分 → 短期探亲不改变长期居住地，不能判作人口迁移【2分】
第2问【6分】 说明返乡对劳动力、公共服务和家庭三方面的影响。
部分青年返乡定居 → 劳动力供给 → 改善本地劳动力年龄结构，带回部分技能经验【2分】
靠近老人子女 → 家庭公共服务需求 → 返乡家庭增多会调整托幼、教育和养老等需求【2分】
靠近老人子女 → 家庭陪伴 → 减少家庭分离，便于照料老人和儿童【2分】
第3问【6分】 提出县域改善就业吸引力及公共服务的措施。
加工园 → 技能培训 → 围绕当地加工、物流岗位提供技能培训和就业匹配【2分】
收入仍低于沿海 → 产业升级 → 发展附加值更高的加工与服务，提高综合报酬和岗位稳定性【2分】
老人子女 → 完善服务 → 合理规划通勤、医疗、托幼和教育供给，降低家庭定居成本【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第1章 人口 · 第2节 人口迁移 · P8 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节人口迁移】知识2 影响人口迁移的因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。沿海原有岗位吸引县域青年迁出 → 县域物流加工岗位增加且家庭照料需求增强 → 一些青年返乡长期定居，改变劳动力结构和服务需求
第2问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
判断人口迁移必须识别长期或永久________是否变更｜参考：居住地
由外地迁回原乡长期定居属于________迁移｜参考：返乡

【相关知识点】
专题10 人口 · 【第二节人口迁移】知识2 影响人口迁移的因素。复盘可沿「沿海原有岗位吸引县域青年迁出」回到题干，比对其是否支持「一些青年返乡长期定居，改变劳动力结构和服务需求」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_fd83d69ad7fe6d9c', '某中部县由劳动力净外流逐步转向出现部分青年返乡定居教学模拟访谈青年早年多迁往沿海制衣厂近年本县建设物流园与加工园部分就业收入仍低于沿海但有靠近老人子女的优势有工人只在春节短期回乡#归纳早年迁出与近年返乡的不同驱动力并识别哪类活动不构成人口迁移#分#说明返乡对劳动力公共服务和家庭三方面的影响#分#提出县域改善就业吸引力及公共服务的措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_fd83d69ad7fe6d9c' AND q_id<>'art_hubei_hg_v1_geo_p05_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q17_r1', 'geo', '地理要素与采分默写', '知识2 影响人口迁移的因素 · 要点1', '判断人口迁移必须识别长期或永久________是否变更', '判断人口迁移必须识别长期或永久居住地是否变更', '题目坐标：第5套第17题，第2节 人口迁移 P8。', '基础', 75, 'senior_geo_c10_i7', 'art_hubei_hg_v1_geo_p05_q17', 'art_hubei_hg_v1', '99eff6bf7eac0d3c74fd01380f5c9fc440e9cfd6732fbfae4e15410cf808f79c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_fd83d69ad7fe6d9c')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='99eff6bf7eac0d3c74fd01380f5c9fc440e9cfd6732fbfae4e15410cf808f79c' AND item_id<>'art_hubei_hg_v1_geo_p05_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q17_r2', 'geo', '地理要素与采分默写', '知识2 影响人口迁移的因素 · 要点2', '由外地迁回原乡长期定居属于________迁移', '由外地迁回原乡长期定居属于返乡迁移', '题目坐标：第5套第17题，第2节 人口迁移 P8。', '基础', 75, 'senior_geo_c10_i7', 'art_hubei_hg_v1_geo_p05_q17', 'art_hubei_hg_v1', '4e4ff6869e48c6272e70f5c7202bc02fcf8b9698309897dd4b1a4cb13cbc1119'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_fd83d69ad7fe6d9c')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4e4ff6869e48c6272e70f5c7202bc02fcf8b9698309897dd4b1a4cb13cbc1119' AND item_id<>'art_hubei_hg_v1_geo_p05_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p05_q18', 'senior', 'geo', 'senior_geo_c25_i4', '中等', '解答', '华北某县跨过两段连续少雨期，城镇、农业和河流生态之间的用水矛盾加重。
教学模拟资料：年用水总量100百万立方米，灌溉占70%，规划将灌溉用水降低10%；城区管网有漏损，枯水期河道生态断面来水不足。
（1）计算目标可减少的灌溉水量，指出两项水安全约束。（7分）
（2）解释用水竞争如何沿季节配置、地下水与河流生态传导。（6分）
（3）按生活、生产、生态分别提出具体配水方案。（6分）', '[]', '（1）完整写出100×70%×10%、得到7、单位百万立方米，各1分【3分】；连旱降低地表来水和地下补给，枯水可靠水源减少【2分】；漏损提高必要取水量，使已紧张的水量进一步增加【2分】
（2）枯水期供水减少，若农业与城镇高需求同时发生会加剧短缺【2分】；缺水时农业转向地下水可能引起超采、水位下降等问题【2分】；河道生态流量下降会加剧退化，水质和生态功能随之受影响【2分】
（3）及时修缮漏损并保持城乡饮用水优先保障【2分】；采用高效节水灌溉与适水种植，减少高峰取水【2分】；按流域来水设置生态下泄流量并监测执行【2分】', '【区域定位与空间尺度】
华北某县跨过两段连续少雨期，城镇、农业和河流生态之间的用水矛盾加重。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：华北某县跨过两段连续少雨期，城镇、农业和河流生态之间的用水矛盾加重。
教学模拟资料：年用水总量100百万立方米，灌溉占70%，规划将灌溉用水降低10%；城区管网有漏损，枯水期河道生态断面来水不足。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
连旱削弱自然补给，灌溉需求高而供水漏损 → 农业和城市取水竞争传导至地下水与河道生态 → 必须减漏、节灌并守住生态下泄底线。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。连旱削弱自然补给，灌溉需求高而供水漏损 → 农业和城市取水竞争传导至地下水与河道生态 → 必须减漏、节灌并守住生态下泄底线

【评分细则拆解与踩点诊断】
第1问【7分】 计算目标可减少的灌溉水量，指出两项水安全约束。
年用水总量100百万立方米 → 用水减量 → 完整写出100×70%×10%、得到7、单位百万立方米，各1分【3分】
两段连续少雨期 → 自然来水不足 → 连旱降低地表来水和地下补给，枯水可靠水源减少【2分】
城区管网有漏损 → 供水效率 → 漏损提高必要取水量，使已紧张的水量进一步增加【2分】
第2问【6分】 解释用水竞争如何沿季节配置、地下水与河流生态传导。
枯水期 → 季节错配 → 枯水期供水减少，若农业与城镇高需求同时发生会加剧短缺【2分】
灌溉占70% → 地下水抽采压力 → 缺水时农业转向地下水可能引起超采、水位下降等问题【2分】
生态断面来水不足 → 河流生态受损 → 河道生态流量下降会加剧退化，水质和生态功能随之受影响【2分】
第3问【6分】 按生活、生产、生态分别提出具体配水方案。
城区管网有漏损 → 生活供水保障 → 及时修缮漏损并保持城乡饮用水优先保障【2分】
灌溉用水 → 生产用水节约 → 采用高效节水灌溉与适水种植，减少高峰取水【2分】
河道生态断面来水不足 → 生态调度 → 按流域来水设置生态下泄流量并监测执行【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第1节 资源安全对国家安全的影响 · P22 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节资源安全对国家安全的影响】拓展 我国水资源与国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。连旱削弱自然补给，灌溉需求高而供水漏损 → 农业和城市取水竞争传导至地下水与河道生态 → 必须减漏、节灌并守住生态下泄底线
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
维持河流生态功能需保有最低________｜参考：生态流量
漏损下降意味着同样到户用水所需取水量________｜参考：减少

【相关知识点】
专题25 资源安全与国家安全 · 【第一节资源安全对国家安全的影响】拓展 我国水资源与国家安全。复盘可沿「连旱削弱自然补给，灌溉需求高而供水漏损」回到题干，比对其是否支持「必须减漏、节灌并守住生态下泄底线」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第05套', '湖北原创模拟', 'approved', 'fp_a18bc593e51de87f', '华北某县跨过两段连续少雨期城镇农业和河流生态之间的用水矛盾加重教学模拟资料年用水总量#百万立方米灌溉占#%规划将灌溉用水降低#%城区管网有漏损枯水期河道生态断面来水不足#计算目标可减少的灌溉水量指出两项水安全约束#分#解释用水竞争如何沿季节配置地下水与河流生态传导#分#按生活生产生态分别提出具体配水方案#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第05套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a18bc593e51de87f' AND q_id<>'art_hubei_hg_v1_geo_p05_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q18_r1', 'geo', '地理要素与采分默写', '拓展 我国水资源与国家安全 · 要点1', '维持河流生态功能需保有最低________', '维持河流生态功能需保有最低生态流量', '题目坐标：第5套第18题，第1节 资源安全对国家安全的影响 P22。', '基础', 75, 'senior_geo_c25_i4', 'art_hubei_hg_v1_geo_p05_q18', 'art_hubei_hg_v1', '514af683006808242c59acbf5535c50e96a91b8229539940affa7dff124a0088'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_a18bc593e51de87f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='514af683006808242c59acbf5535c50e96a91b8229539940affa7dff124a0088' AND item_id<>'art_hubei_hg_v1_geo_p05_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p05_q18_r2', 'geo', '地理要素与采分默写', '拓展 我国水资源与国家安全 · 要点2', '漏损下降意味着同样到户用水所需取水量________', '漏损下降意味着同样到户用水所需取水量减少', '题目坐标：第5套第18题，第1节 资源安全对国家安全的影响 P22。', '基础', 75, 'senior_geo_c25_i4', 'art_hubei_hg_v1_geo_p05_q18', 'art_hubei_hg_v1', '27409522da9c48414372496196ef0381425d8d79994793c5ae18f6c3fbad9757'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p05_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第05套' AND text_hash='fp_a18bc593e51de87f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p05_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p05_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='27409522da9c48414372496196ef0381425d8d79994793c5ae18f6c3fbad9757' AND item_id<>'art_hubei_hg_v1_geo_p05_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第06套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q01', 'senior', 'geo', 'senior_geo_c9_i8', '基础', '选择', '某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石。连续暴雨后，巡查发现沟壁局部坍滑，主沟下游突然出现夹巨石的高浓度泥浆流。居民点设在原冲沟出口低地。
下游泥浆夹巨石的现象最可能属于？', '["A. 滑坡单体整体在斜面缓慢平移","B. 普通洪水但不涉及固体颗粒","C. 风沙漫越沟谷","D. 泥石流"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然灾害」所考的过程或区域联系。 灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。

【图文信息解码（审题破局点）】
材料与设问：某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石。连续暴雨后，巡查发现沟壁局部坍滑，主沟下游突然出现夹巨石的高浓度泥浆流。居民点设在原冲沟出口低地。
下游泥浆夹巨石的现象最可能属于？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
震后形成大量松散物质 → 暴雨激发并进入陡沟 → 形成水土石混合的泥石流。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。具有大量松散物质、陡沟和暴雨水源，流体中明显夹带粗颗粒。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜题中突出的是沿沟下泄的水固混合流。
B项｜尺度错判｜巨石与高浓度泥浆与清水洪流不同。
C项｜条件忽略｜暴雨与水固混合流与风成搬运不同。
D项｜正确依据｜具有大量松散物质、陡沟和暴雨水源，流体中明显夹带粗颗粒。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第6章 自然灾害 · 第2节 地质灾害 · P106 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地质灾害】知识2 滑坡和泥石流」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。具有大量松散物质、陡沟和暴雨水源，流体中明显夹带粗颗粒。
泥石流危险区常包括物源坡、陡沟和沟口的________区。｜参考：堆积
判断泥石流应识别水和大量________共同运动。｜参考：固体颗粒

【相关知识点】
专题09 自然灾害 · 【第二节地质灾害】知识2 滑坡和泥石流。复盘可沿「震后形成大量松散物质」回到题干，比对其是否支持「形成水土石混合的泥石流」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_695ca60b55e13dbf', '某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石连续暴雨后巡查发现沟壁局部坍滑主沟下游突然出现夹巨石的高浓度泥浆流居民点设在原冲沟出口低地下游泥浆夹巨石的现象最可能属于'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_695ca60b55e13dbf' AND q_id<>'art_hubei_hg_v1_geo_p06_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q01_r1', 'geo', '地理要素与采分默写', '知识2 滑坡和泥石流 · 要点1', '泥石流危险区常包括物源坡、陡沟和沟口的________区。', '泥石流危险区常包括物源坡、陡沟和沟口的堆积区。', '题目坐标：第6套第1题，第2节 地质灾害 P106。', '基础', 75, 'senior_geo_c9_i8', 'art_hubei_hg_v1_geo_p06_q01', 'art_hubei_hg_v1', '0144061496afd76bfe39f03cc383e1a765c751fd6d323b0fd51fbaa3d3185586'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_695ca60b55e13dbf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0144061496afd76bfe39f03cc383e1a765c751fd6d323b0fd51fbaa3d3185586' AND item_id<>'art_hubei_hg_v1_geo_p06_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q01_r2', 'geo', '地理要素与采分默写', '知识2 滑坡和泥石流 · 要点2', '判断泥石流应识别水和大量________共同运动。', '判断泥石流应识别水和大量固体颗粒共同运动。', '题目坐标：第6套第1题，第2节 地质灾害 P106。', '基础', 75, 'senior_geo_c9_i8', 'art_hubei_hg_v1_geo_p06_q01', 'art_hubei_hg_v1', '0894c0c303adab983e68acf56a18cdc3753364fdfaee6f80d221c18a25d7d511'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_695ca60b55e13dbf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0894c0c303adab983e68acf56a18cdc3753364fdfaee6f80d221c18a25d7d511' AND item_id<>'art_hubei_hg_v1_geo_p06_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q01_svg', 'senior', 'geo', 'senior_geo_c9_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="坡地降雨产流与下渗剖面"><title>坡地降雨产流与下渗剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">坡地降雨产流与下渗剖面</text><path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M48 95L416 167H568"/><path d="M161 45V103" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M244 61V118" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M182 124L239 135L313 149L400 166L526 166" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M190 126L182 194" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M290 147L282 203" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="104" y="44">降水</text><text x="205" y="183">下渗</text><text x="358" y="135">坡面径流入沟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q02', 'senior', 'geo', 'senior_geo_c9_i11', '基础', '选择', '某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石。连续暴雨后，巡查发现沟壁局部坍滑，主沟下游突然出现夹巨石的高浓度泥浆流。居民点设在原冲沟出口低地。
材料体现了哪种灾害关联？', '["A. 地震先提供松散物源，暴雨再诱发坍滑和泥石流","B. 泥石流发生是诱发此前地震的充分条件","C. 只要发生地震就必然立即出现泥石流","D. 灾害之间没有任何依赖"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然灾害」所考的过程或区域联系。 灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。

【图文信息解码（审题破局点）】
材料与设问：某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石。连续暴雨后，巡查发现沟壁局部坍滑，主沟下游突然出现夹巨石的高浓度泥浆流。居民点设在原冲沟出口低地。
材料体现了哪种灾害关联？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
地震扰动坡体 → 强雨促坍滑与快速汇流 → 沟谷产生泥石流。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。地震、降雨和斜坡重力过程能串联形成复合灾害。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜地震、降雨和斜坡重力过程能串联形成复合灾害。
B项｜因果倒置｜因果与时序反过来。
C项｜尺度错判｜通常还需足够水源、地形和可搬运物。
D项｜条件忽略｜题设给出相互影响。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第6章 自然灾害 · 第2节 地质灾害 · P106 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地质灾害】拓展3 自然灾害的关联性」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。地震、降雨和斜坡重力过程能串联形成复合灾害。
地震造成松散物质后，强________常成为二次灾害触发因素。｜参考：降雨
灾害风险判读须区分物源预置条件与临时________因素。｜参考：触发

【相关知识点】
专题09 自然灾害 · 【第二节地质灾害】拓展3 自然灾害的关联性。复盘可沿「地震扰动坡体」回到题干，比对其是否支持「沟谷产生泥石流」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_7ab9b53b8f72d97b', '某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石连续暴雨后巡查发现沟壁局部坍滑主沟下游突然出现夹巨石的高浓度泥浆流居民点设在原冲沟出口低地材料体现了哪种灾害关联'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7ab9b53b8f72d97b' AND q_id<>'art_hubei_hg_v1_geo_p06_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q02_r1', 'geo', '地理要素与采分默写', '拓展3 自然灾害的关联性 · 要点1', '地震造成松散物质后，强________常成为二次灾害触发因素。', '地震造成松散物质后，强降雨常成为二次灾害触发因素。', '题目坐标：第6套第2题，第2节 地质灾害 P106。', '基础', 75, 'senior_geo_c9_i11', 'art_hubei_hg_v1_geo_p06_q02', 'art_hubei_hg_v1', '853b51749b8f3aefb2a8035601e06dea756daa468094975bfab3818e1c3d9305'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_7ab9b53b8f72d97b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='853b51749b8f3aefb2a8035601e06dea756daa468094975bfab3818e1c3d9305' AND item_id<>'art_hubei_hg_v1_geo_p06_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q02_r2', 'geo', '地理要素与采分默写', '拓展3 自然灾害的关联性 · 要点2', '灾害风险判读须区分物源预置条件与临时________因素。', '灾害风险判读须区分物源预置条件与临时触发因素。', '题目坐标：第6套第2题，第2节 地质灾害 P106。', '基础', 75, 'senior_geo_c9_i11', 'art_hubei_hg_v1_geo_p06_q02', 'art_hubei_hg_v1', '9b0b195d269007ea7f9035c0d977a6f67c6df3ef0ba3b3ac50af1f3cce597345'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_7ab9b53b8f72d97b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9b0b195d269007ea7f9035c0d977a6f67c6df3ef0ba3b3ac50af1f3cce597345' AND item_id<>'art_hubei_hg_v1_geo_p06_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q02_svg', 'senior', 'geo', 'senior_geo_c9_i11', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="坡地降雨产流与下渗剖面"><title>坡地降雨产流与下渗剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">坡地降雨产流与下渗剖面</text><path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M48 95L416 167H568"/><path d="M161 45V103" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M244 61V118" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M182 124L239 135L313 149L400 166L526 166" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M190 126L182 194" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M290 147L282 203" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="104" y="44">降水</text><text x="205" y="183">下渗</text><text x="358" y="135">坡面径流入沟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q03', 'senior', 'geo', 'senior_geo_c9_i12', '中等', '选择', '某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石。连续暴雨后，巡查发现沟壁局部坍滑，主沟下游突然出现夹巨石的高浓度泥浆流。居民点设在原冲沟出口低地。
有短临预警时，最合适的居民点行动是？', '["A. 所有人沿主沟跑向下游冲口避险","B. 向沟道侧上方稳固地带就近撤离，限制进入沟口","C. 为看清灾情在沟口低地集结","D. 仅清理门口地面等到流体到来再决定"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然灾害」所考的过程或区域联系。 灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。

【图文信息解码（审题破局点）】
材料与设问：某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石。连续暴雨后，巡查发现沟壁局部坍滑，主沟下游突然出现夹巨石的高浓度泥浆流。居民点设在原冲沟出口低地。
有短临预警时，最合适的居民点行动是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
预警指向沟谷风险 → 绕开行进和堆积路径 → 向侧高安全区有序撤离。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。沟道和堆积扇是冲击路径，撤往高侧稳定处可减少暴露。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜下游是泥石流行进主要方向。
B项｜正确依据｜沟道和堆积扇是冲击路径，撤往高侧稳定处可减少暴露。
C项｜尺度错判｜沟口是水固物集中堆积危险地带。
D项｜条件忽略｜沟口受泥石流直冲时逃生窗口短，等待流体到达会错过撤离时机。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第6章 自然灾害 · 第3节 防灾减灾 · P110 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节防灾减灾】知识1 防灾减灾手段」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。沟道和堆积扇是冲击路径，撤往高侧稳定处可减少暴露。
面临泥石流应避免沿沟向________方向逃生。｜参考：下游
风险管理中预警必须接续实际________行动。｜参考：转移避险

【相关知识点】
专题09 自然灾害 · 【第三节防灾减灾】知识1 防灾减灾手段。复盘可沿「预警指向沟谷风险」回到题干，比对其是否支持「向侧高安全区有序撤离」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_935c95a2af0676d6', '某震后山区一支沟坡脚岩土松散且沟内有大量散碎土石连续暴雨后巡查发现沟壁局部坍滑主沟下游突然出现夹巨石的高浓度泥浆流居民点设在原冲沟出口低地有短临预警时最合适的居民点行动是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_935c95a2af0676d6' AND q_id<>'art_hubei_hg_v1_geo_p06_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q03_r1', 'geo', '地理要素与采分默写', '知识1 防灾减灾手段 · 要点1', '面临泥石流应避免沿沟向________方向逃生。', '面临泥石流应避免沿沟向下游方向逃生。', '题目坐标：第6套第3题，第3节 防灾减灾 P110。', '基础', 75, 'senior_geo_c9_i12', 'art_hubei_hg_v1_geo_p06_q03', 'art_hubei_hg_v1', '08abb1e19ec4b42de8d5b7101d66eb62575349faac6d5ec9f446089d00643f3c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_935c95a2af0676d6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='08abb1e19ec4b42de8d5b7101d66eb62575349faac6d5ec9f446089d00643f3c' AND item_id<>'art_hubei_hg_v1_geo_p06_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q03_r2', 'geo', '地理要素与采分默写', '知识1 防灾减灾手段 · 要点2', '风险管理中预警必须接续实际________行动。', '风险管理中预警必须接续实际转移避险行动。', '题目坐标：第6套第3题，第3节 防灾减灾 P110。', '基础', 75, 'senior_geo_c9_i12', 'art_hubei_hg_v1_geo_p06_q03', 'art_hubei_hg_v1', 'e0f00be1fec1aad2276343e3a419f1167e2bfd31b7c8334c39527cbad0bf4615'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_935c95a2af0676d6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e0f00be1fec1aad2276343e3a419f1167e2bfd31b7c8334c39527cbad0bf4615' AND item_id<>'art_hubei_hg_v1_geo_p06_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q03_svg', 'senior', 'geo', 'senior_geo_c9_i12', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="坡地降雨产流与下渗剖面"><title>坡地降雨产流与下渗剖面</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">坡地降雨产流与下渗剖面</text><path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M48 95L416 167H568"/><path d="M161 45V103" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M244 61V118" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M182 124L239 135L313 149L400 166L526 166" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><path d="M190 126L182 194" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><path d="M290 147L282 203" stroke="#a73724" stroke-width="2.5" fill="none" marker-end="url(#tipr)"/><text x="104" y="44">降水</text><text x="205" y="183">下渗</text><text x="358" y="135">坡面径流入沟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q04', 'senior', 'geo', 'senior_geo_c5_i3', '基础', '选择', '冬晨某城市布设两台塔站，0～150米气温随高度每升高50米平均升高0.8℃，0～100米风速不足1米/秒。交通和供热排放仍在，近地颗粒物浓度高于当天午后。正午后日照明显增强，且风向风速适于扩散。
冬晨近地高浓度除了存在排放，还受哪类气象条件限制？', '["A. 正常递减率下地面加热很强","B. 只要风弱便会增加每辆车的排放量","C. 平流层对地面颗粒无限抽吸","D. 逆温加弱风，限制垂直混合和水平输送"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的大气」所考的过程或区域联系。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：冬晨某城市布设两台塔站，0～150米气温随高度每升高50米平均升高0.8℃，0～100米风速不足1米/秒。交通和供热排放仍在，近地颗粒物浓度高于当天午后。正午后日照明显增强，且风向风速适于扩散。
冬晨近地高浓度除了存在排放，还受哪类气象条件限制？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
冬晨近地逆温与风小 → 混合层浅及通风小 → 近地浓度高。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。下冷上暖的层结较稳，弱风也使污染物不易移出。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜材料描述气温随高度升高而升高，与正常递减相反。
B项｜尺度错判｜弱风改变扩散，不直接决定单位排放。
C项｜条件忽略｜观测范围是近地低层，不是平流层。
D项｜正确依据｜下冷上暖的层结较稳，弱风也使污染物不易移出。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第1节 大气的组成和垂直分层 · P28 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节大气的组成和垂直分层】拓展 逆温现象及其影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。下冷上暖的层结较稳，弱风也使污染物不易移出。
观测到气温随高度增大而升高称为________。｜参考：逆温
低风速首先减少污染物的________输送。｜参考：水平

【相关知识点】
专题05 地球上的大气 · 【第一节大气的组成和垂直分层】拓展 逆温现象及其影响。复盘可沿「冬晨近地逆温与风小」回到题干，比对其是否支持「近地浓度高」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_ae16b1c88c6969f4', '冬晨某城市布设两台塔站#～#米气温随高度每升高#米平均升高#℃#～#米风速不足#米/秒交通和供热排放仍在近地颗粒物浓度高于当天午后正午后日照明显增强且风向风速适于扩散冬晨近地高浓度除了存在排放还受哪类气象条件限制'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ae16b1c88c6969f4' AND q_id<>'art_hubei_hg_v1_geo_p06_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q04_r1', 'geo', '地理要素与采分默写', '拓展 逆温现象及其影响 · 要点1', '观测到气温随高度增大而升高称为________。', '观测到气温随高度增大而升高称为逆温。', '题目坐标：第6套第4题，第1节 大气的组成和垂直分层 P28。', '基础', 75, 'senior_geo_c5_i3', 'art_hubei_hg_v1_geo_p06_q04', 'art_hubei_hg_v1', '29faacbc26d5e8a8735847bf7520eab59370089bca9df48ed756eb72b44bbd94'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_ae16b1c88c6969f4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='29faacbc26d5e8a8735847bf7520eab59370089bca9df48ed756eb72b44bbd94' AND item_id<>'art_hubei_hg_v1_geo_p06_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q04_r2', 'geo', '地理要素与采分默写', '拓展 逆温现象及其影响 · 要点2', '低风速首先减少污染物的________输送。', '低风速首先减少污染物的水平输送。', '题目坐标：第6套第4题，第1节 大气的组成和垂直分层 P28。', '基础', 75, 'senior_geo_c5_i3', 'art_hubei_hg_v1_geo_p06_q04', 'art_hubei_hg_v1', 'c6f0b74fbf3ae7e10f3193c8cdeebf5a0df2e0c2578eeb94da53c47bb7262765'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_ae16b1c88c6969f4')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c6f0b74fbf3ae7e10f3193c8cdeebf5a0df2e0c2578eeb94da53c47bb7262765' AND item_id<>'art_hubei_hg_v1_geo_p06_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q04_svg', 'senior', 'geo', 'senior_geo_c5_i3', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">冬晨近地逆温与风小</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">混合层浅及通风小</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">近地浓度高</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q05', 'senior', 'geo', 'senior_geo_c5_i4', '基础', '选择', '冬晨某城市布设两台塔站，0～150米气温随高度每升高50米平均升高0.8℃，0～100米风速不足1米/秒。交通和供热排放仍在，近地颗粒物浓度高于当天午后。正午后日照明显增强，且风向风速适于扩散。
为何在一定条件下正午后的日照有助于破坏低层逆温？', '["A. 地面吸热后加热下层空气，增强对流混合","B. 太阳短波首先只加热近地空气且地面不起作用","C. 白天地面吸光越多就越变冷","D. 只需上层继续变暖即可破坏稳定层结"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的大气」所考的过程或区域联系。 比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。

【图文信息解码（审题破局点）】
材料与设问：冬晨某城市布设两台塔站，0～150米气温随高度每升高50米平均升高0.8℃，0～100米风速不足1米/秒。交通和供热排放仍在，近地颗粒物浓度高于当天午后。正午后日照明显增强，且风向风速适于扩散。
为何在一定条件下正午后的日照有助于破坏低层逆温？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
白天日照增强 → 地面加热近地大气 → 对流混合削弱逆温。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。低层底部较快变暖，温度随高度的异常分布有机会解体。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜低层底部较快变暖，温度随高度的异常分布有机会解体。
B项｜因果倒置｜近地大气主要借地面辐射和热交换获热。
C项｜尺度错判｜吸热会提升地温。
D项｜条件忽略｜上暖下冷加强稳定，不能用此机制解释。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第2章 地球上的大气 · 第2节 大气受热过程和大气运动 · P34 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节大气受热过程和大气运动】知识1 大气的受热过程」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。低层底部较快变暖，温度随高度的异常分布有机会解体。
近地大气的主要直接热源是________。｜参考：地面
逆温解体常伴随混合层高度________。｜参考：增加

【相关知识点】
专题05 地球上的大气 · 【第二节大气受热过程和大气运动】知识1 大气的受热过程。复盘可沿「白天日照增强」回到题干，比对其是否支持「对流混合削弱逆温」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_c1e8ecc63a29816c', '冬晨某城市布设两台塔站#～#米气温随高度每升高#米平均升高#℃#～#米风速不足#米/秒交通和供热排放仍在近地颗粒物浓度高于当天午后正午后日照明显增强且风向风速适于扩散为何在一定条件下正午后的日照有助于破坏低层逆温'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_c1e8ecc63a29816c' AND q_id<>'art_hubei_hg_v1_geo_p06_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q05_r1', 'geo', '地理要素与采分默写', '知识1 大气的受热过程 · 要点1', '近地大气的主要直接热源是________。', '近地大气的主要直接热源是地面。', '题目坐标：第6套第5题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i4', 'art_hubei_hg_v1_geo_p06_q05', 'art_hubei_hg_v1', '7e9e98aa22ab4527c378f091e0db8b9d6acc6c7a491d5f7d413c779abab3cf73'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_c1e8ecc63a29816c')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7e9e98aa22ab4527c378f091e0db8b9d6acc6c7a491d5f7d413c779abab3cf73' AND item_id<>'art_hubei_hg_v1_geo_p06_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q05_r2', 'geo', '地理要素与采分默写', '知识1 大气的受热过程 · 要点2', '逆温解体常伴随混合层高度________。', '逆温解体常伴随混合层高度增加。', '题目坐标：第6套第5题，第2节 大气受热过程和大气运动 P34。', '基础', 75, 'senior_geo_c5_i4', 'art_hubei_hg_v1_geo_p06_q05', 'art_hubei_hg_v1', '1e38bf9355982bc11f26abdc5345084c221d79aa80dc63b0612556b15dc3d883'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c5_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_c1e8ecc63a29816c')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1e38bf9355982bc11f26abdc5345084c221d79aa80dc63b0612556b15dc3d883' AND item_id<>'art_hubei_hg_v1_geo_p06_q05_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q05_svg', 'senior', 'geo', 'senior_geo_c5_i4', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第5题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">白天日照增强</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">地面加热近地大气</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">对流混合削弱逆温</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q05' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q05_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q06', 'senior', 'geo', 'senior_geo_c26_i4', '中等', '选择', '冬晨某城市布设两台塔站，0～150米气温随高度每升高50米平均升高0.8℃，0～100米风速不足1米/秒。交通和供热排放仍在，近地颗粒物浓度高于当天午后。正午后日照明显增强，且风向风速适于扩散。
评价分时段减排效果，哪项监测组合更可信？', '["A. 比较两个风速完全不同的时刻并把差别全归因于交通","B. 在相同扩散气象下比较排放计划前后浓度，兼测风和层结","C. 只查空气温度不测污染物浓度和排放","D. 任何时候只看手机照片的远景颜色"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：冬晨某城市布设两台塔站，0～150米气温随高度每升高50米平均升高0.8℃，0～100米风速不足1米/秒。交通和供热排放仍在，近地颗粒物浓度高于当天午后。正午后日照明显增强，且风向风速适于扩散。
评价分时段减排效果，哪项监测组合更可信？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
建立可比气象和排放条件 → 同步测定浓度与层结风场 → 区分减排和扩散贡献。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。能控制日照、风、层结差异混入污染政策效果。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜扩散条件同时变，不能作单因果判断。
B项｜正确依据｜能控制日照、风、层结差异混入污染政策效果。
C项｜尺度错判｜缺少因变量与暴露量指标。
D项｜条件忽略｜视觉受光照背景干扰，不能替代定量监测。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第2节 环境污染与国家安全 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节环境污染与国家安全】知识1 突发环境事件影响国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。能控制日照、风、层结差异混入污染政策效果。
评价污染治理需区分总排放减少与________改善。｜参考：扩散条件
浓度对照实验中应尽可能保持气象条件________。｜参考：可比

【相关知识点】
专题26 环境安全与国家安全 · 【第二节环境污染与国家安全】知识1 突发环境事件影响国家安全。复盘可沿「建立可比气象和排放条件」回到题干，比对其是否支持「区分减排和扩散贡献」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_4fd59b28113b6d18', '冬晨某城市布设两台塔站#～#米气温随高度每升高#米平均升高#℃#～#米风速不足#米/秒交通和供热排放仍在近地颗粒物浓度高于当天午后正午后日照明显增强且风向风速适于扩散评价分时段减排效果哪项监测组合更可信'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_4fd59b28113b6d18' AND q_id<>'art_hubei_hg_v1_geo_p06_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q06_r1', 'geo', '地理要素与采分默写', '知识1 突发环境事件影响国家安全 · 要点1', '评价污染治理需区分总排放减少与________改善。', '评价污染治理需区分总排放减少与扩散条件改善。', '题目坐标：第6套第6题，第2节 环境污染与国家安全 P63。', '基础', 75, 'senior_geo_c26_i4', 'art_hubei_hg_v1_geo_p06_q06', 'art_hubei_hg_v1', 'e18a7a30a48a8a9ec02ba7a13d6a3e04e77e6f6600d394d7e608a68a80ef1733'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_4fd59b28113b6d18')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e18a7a30a48a8a9ec02ba7a13d6a3e04e77e6f6600d394d7e608a68a80ef1733' AND item_id<>'art_hubei_hg_v1_geo_p06_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q06_r2', 'geo', '地理要素与采分默写', '知识1 突发环境事件影响国家安全 · 要点2', '浓度对照实验中应尽可能保持气象条件________。', '浓度对照实验中应尽可能保持气象条件可比。', '题目坐标：第6套第6题，第2节 环境污染与国家安全 P63。', '基础', 75, 'senior_geo_c26_i4', 'art_hubei_hg_v1_geo_p06_q06', 'art_hubei_hg_v1', '30d043f3b94cc1daf21ac00903704a6fba622930ca3d95da0f7153e50b209da8'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_4fd59b28113b6d18')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='30d043f3b94cc1daf21ac00903704a6fba622930ca3d95da0f7153e50b209da8' AND item_id<>'art_hubei_hg_v1_geo_p06_q06_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q07', 'senior', 'geo', 'senior_geo_c6_i7', '基础', '选择', '近岸采样表明，半封闭湾旱季表层盐度较高。雨季大江注入淡水后，最靠陆岸的站点出现表层盐度下降而底层变化较小。采样日湾内风弱，且外海盐度大致不变。
雨季近陆站盐度垂向分布发生这种变化，最直接原因是？', '["A. 外海盐度雨季突然大增","B. 高盐海水总是比淡水轻，先移至表面","C. 淡水密度较小，沿表层扩散，弱风下与底部海水混合有限","D. 江河携盐越多越使其表层盐度快速增大"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的水」所考的过程或区域联系。 水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。

【图文信息解码（审题破局点）】
材料与设问：近岸采样表明，半封闭湾旱季表层盐度较高。雨季大江注入淡水后，最靠陆岸的站点出现表层盐度下降而底层变化较小。采样日湾内风弱，且外海盐度大致不变。
雨季近陆站盐度垂向分布发生这种变化，最直接原因是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
江流补给低盐水 → 轻水覆盖表层并扩散 → 形成表低底高的盐度分层。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。淡水的浮托分层及低湍混合解释远强于海源盐度变化。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜题内外海盐度基本不变。
B项｜尺度错判｜相近温压下盐度增加使密度较大。
C项｜正确依据｜淡水的浮托分层及低湍混合解释远强于海源盐度变化。
D项｜条件忽略｜淡水入湾时标准效应为稀释表层盐度。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第3章 地球上的水 · 第2节 海水的性质 · P50 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节海水的性质】知识2 海水的盐度」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。淡水的浮托分层及低湍混合解释远强于海源盐度变化。
温度相近时，低盐水比高盐海水密度一般________。｜参考：小
河口出现表低底高的盐度，反映上层淡水________作用。｜参考：稀释

【相关知识点】
专题06 地球上的水 · 【第二节海水的性质】知识2 海水的盐度。复盘可沿「江流补给低盐水」回到题干，比对其是否支持「形成表低底高的盐度分层」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_38b6b1e53d57da85', '近岸采样表明半封闭湾旱季表层盐度较高雨季大江注入淡水后最靠陆岸的站点出现表层盐度下降而底层变化较小采样日湾内风弱且外海盐度大致不变雨季近陆站盐度垂向分布发生这种变化最直接原因是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_38b6b1e53d57da85' AND q_id<>'art_hubei_hg_v1_geo_p06_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q07_r1', 'geo', '地理要素与采分默写', '知识2 海水的盐度 · 要点1', '温度相近时，低盐水比高盐海水密度一般________。', '温度相近时，低盐水比高盐海水密度一般小。', '题目坐标：第6套第7题，第2节 海水的性质 P50。', '基础', 75, 'senior_geo_c6_i7', 'art_hubei_hg_v1_geo_p06_q07', 'art_hubei_hg_v1', '575c6fb7f24730927155fe051a04f1f522a9acdd5b85cfbb94806340ded40aca'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_38b6b1e53d57da85')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='575c6fb7f24730927155fe051a04f1f522a9acdd5b85cfbb94806340ded40aca' AND item_id<>'art_hubei_hg_v1_geo_p06_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q07_r2', 'geo', '地理要素与采分默写', '知识2 海水的盐度 · 要点2', '河口出现表低底高的盐度，反映上层淡水________作用。', '河口出现表低底高的盐度，反映上层淡水稀释作用。', '题目坐标：第6套第7题，第2节 海水的性质 P50。', '基础', 75, 'senior_geo_c6_i7', 'art_hubei_hg_v1_geo_p06_q07', 'art_hubei_hg_v1', '1453126c2b7fb6818b3136065b55a681d6ec38992f54a1a126ac7e714717fc28'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_38b6b1e53d57da85')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1453126c2b7fb6818b3136065b55a681d6ec38992f54a1a126ac7e714717fc28' AND item_id<>'art_hubei_hg_v1_geo_p06_q07_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q07_svg', 'senior', 'geo', 'senior_geo_c6_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第7题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">江流补给低盐水</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">轻水覆盖表层并扩散</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">形成表低底高的盐度分</text><text x="418" y="131">层</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q07' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q07_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q08', 'senior', 'geo', 'senior_geo_c6_i8', '基础', '选择', '近岸采样表明，半封闭湾旱季表层盐度较高。雨季大江注入淡水后，最靠陆岸的站点出现表层盐度下降而底层变化较小。采样日湾内风弱，且外海盐度大致不变。
如果随后出现强风，流量和外海背景不变，站点最可能先观察到什么？', '["A. 盐度垂向差异减小","B. 湾内外盐度全部绝对相同","C. 外海盐度变为淡水","D. 无论如何表层变得更淡、底层变得更咸"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的水」所考的过程或区域联系。 水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。

【图文信息解码（审题破局点）】
材料与设问：近岸采样表明，半封闭湾旱季表层盐度较高。雨季大江注入淡水后，最靠陆岸的站点出现表层盐度下降而底层变化较小。采样日湾内风弱，且外海盐度大致不变。
如果随后出现强风，流量和外海背景不变，站点最可能先观察到什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
强风搅动 → 垂直湍流交换增强 → 盐度的表底梯度变弱。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。风浪增加湍流，使表低底高的分层趋于混合。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜风浪增加湍流，使表低底高的分层趋于混合。
B项｜因果倒置｜局部短时混合不必然改变外湾空间差异。
C项｜尺度错判｜风混合主要在当地有限水体。
D项｜条件忽略｜加强垂直混合作用时不能支持此方向。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第3章 地球上的水 · 第2节 海水的性质 · P50 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节海水的性质】知识3 海水的密度」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。风浪增加湍流，使表低底高的分层趋于混合。
海水混合作用增强时，垂向盐度________倾向减小。｜参考：梯度
判断海水密度不能只记盐度，还需留意________。｜参考：温度

【相关知识点】
专题06 地球上的水 · 【第二节海水的性质】知识3 海水的密度。复盘可沿「强风搅动」回到题干，比对其是否支持「盐度的表底梯度变弱」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_0300c400b0c99c5e', '近岸采样表明半封闭湾旱季表层盐度较高雨季大江注入淡水后最靠陆岸的站点出现表层盐度下降而底层变化较小采样日湾内风弱且外海盐度大致不变如果随后出现强风流量和外海背景不变站点最可能先观察到什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_0300c400b0c99c5e' AND q_id<>'art_hubei_hg_v1_geo_p06_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q08_r1', 'geo', '地理要素与采分默写', '知识3 海水的密度 · 要点1', '海水混合作用增强时，垂向盐度________倾向减小。', '海水混合作用增强时，垂向盐度梯度倾向减小。', '题目坐标：第6套第8题，第2节 海水的性质 P50。', '基础', 75, 'senior_geo_c6_i8', 'art_hubei_hg_v1_geo_p06_q08', 'art_hubei_hg_v1', 'd4a2038190e37960d65a29e68ede3cbd94635aa84d3da1b2f161d8e59c730b89'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_0300c400b0c99c5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d4a2038190e37960d65a29e68ede3cbd94635aa84d3da1b2f161d8e59c730b89' AND item_id<>'art_hubei_hg_v1_geo_p06_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q08_r2', 'geo', '地理要素与采分默写', '知识3 海水的密度 · 要点2', '判断海水密度不能只记盐度，还需留意________。', '判断海水密度不能只记盐度，还需留意温度。', '题目坐标：第6套第8题，第2节 海水的性质 P50。', '基础', 75, 'senior_geo_c6_i8', 'art_hubei_hg_v1_geo_p06_q08', 'art_hubei_hg_v1', 'ddf908fc6ee3bd2820679231539fa3bb1151a5d14d97a2c4780370c131b805d6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_0300c400b0c99c5e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ddf908fc6ee3bd2820679231539fa3bb1151a5d14d97a2c4780370c131b805d6' AND item_id<>'art_hubei_hg_v1_geo_p06_q08_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q08_svg', 'senior', 'geo', 'senior_geo_c6_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第8题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">强风搅动</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">垂直湍流交换增强</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">盐度的表底梯度变弱</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q08' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q08_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q09', 'senior', 'geo', 'senior_geo_c18_i2', '中等', '选择', '近岸采样表明，半封闭湾旱季表层盐度较高。雨季大江注入淡水后，最靠陆岸的站点出现表层盐度下降而底层变化较小。采样日湾内风弱，且外海盐度大致不变。
若湾内布置淡水生态调查站，研究河水影响范围最适合怎样取样？', '["A. 在湾中心只取一份底层样并推定全湾","B. 自河口沿湾向外海布设测线，各点分层测盐度并配合流量","C. 只记录温度不留站点位置","D. 只用当地海岸线长度折算盐度"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：近岸采样表明，半封闭湾旱季表层盐度较高。雨季大江注入淡水后，最靠陆岸的站点出现表层盐度下降而底层变化较小。采样日湾内风弱，且外海盐度大致不变。
若湾内布置淡水生态调查站，研究河水影响范围最适合怎样取样？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
沿淡水输入方向构建测线 → 连续取得两维盐度变化 → 定位淡水羽流的边界。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。纵向测线识别淡水羽流水平范围，垂向取样查分层和混合。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜一个水深上的单点数据无法反映整个湾的三维分布。
B项｜正确依据｜纵向测线识别淡水羽流水平范围，垂向取样查分层和混合。
C项｜尺度错判｜不利于量化淡水范围。
D项｜条件忽略｜海岸线长度不反映水体混合。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第1节 陆地水体及其相互关系 · P64 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节陆地水体及其相互关系】知识2 陆地水体的相互关系」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。纵向测线识别淡水羽流水平范围，垂向取样查分层和混合。
监测河口淡水影响范围要有水平测线和________采样。｜参考：垂向分层
对不同站点做可比采样时应记录________及站位。｜参考：日期潮位

【相关知识点】
专题18 水的运动 · 【第一节陆地水体及其相互关系】知识2 陆地水体的相互关系。复盘可沿「沿淡水输入方向构建测线」回到题干，比对其是否支持「定位淡水羽流的边界」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_2dbfc6f88fe3e94e', '近岸采样表明半封闭湾旱季表层盐度较高雨季大江注入淡水后最靠陆岸的站点出现表层盐度下降而底层变化较小采样日湾内风弱且外海盐度大致不变若湾内布置淡水生态调查站研究河水影响范围最适合怎样取样'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_2dbfc6f88fe3e94e' AND q_id<>'art_hubei_hg_v1_geo_p06_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q09_r1', 'geo', '地理要素与采分默写', '知识2 陆地水体的相互关系 · 要点1', '监测河口淡水影响范围要有水平测线和________采样。', '监测河口淡水影响范围要有水平测线和垂向分层采样。', '题目坐标：第6套第9题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i2', 'art_hubei_hg_v1_geo_p06_q09', 'art_hubei_hg_v1', '31fc4355071dc3a54b1ac532fdd1228ba2c92b6d167240cf30858640b35b977f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_2dbfc6f88fe3e94e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='31fc4355071dc3a54b1ac532fdd1228ba2c92b6d167240cf30858640b35b977f' AND item_id<>'art_hubei_hg_v1_geo_p06_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q09_r2', 'geo', '地理要素与采分默写', '知识2 陆地水体的相互关系 · 要点2', '对不同站点做可比采样时应记录________及站位。', '对不同站点做可比采样时应记录日期潮位及站位。', '题目坐标：第6套第9题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i2', 'art_hubei_hg_v1_geo_p06_q09', 'art_hubei_hg_v1', 'bd19059d08168070d097d9dfe7f371d0fa2935c3aa545d571a7bbce338d898bb'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_2dbfc6f88fe3e94e')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='bd19059d08168070d097d9dfe7f371d0fa2935c3aa545d571a7bbce338d898bb' AND item_id<>'art_hubei_hg_v1_geo_p06_q09_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q09_svg', 'senior', 'geo', 'senior_geo_c18_i2', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第9题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">沿淡水输入方向构建测</text><text x="36" y="131">线</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">连续取得两维盐度变化</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">定位淡水羽流的边界</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q09' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q09_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q10', 'senior', 'geo', 'senior_geo_c10_i14', '基础', '选择', '西北某绿洲综合规划评估未来常住人口。甲方案新增大规模高耗水产业，预计经济收入较高，但枯水期当地地下水已持续下降；乙方案限制耗水产业，同时采用节水农业，仍留有生态水保障下游绿洲；两者面临同一天然降水背景。
在枯水风险评估中首先限制绿洲规划的因素是？', '["A. 餐饮消费水平的短时波动","B. 最高月旅游人次","C. 可持续可供水量","D. 纬度随着工业扩张降低"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「人口」所考的过程或区域联系。 人口问题先判断总量、增量还是比例。自然变动与机械变动要分开推断。若讨论迁移，应分别说明迁出动因、迁入吸引及限制条件。

【图文信息解码（审题破局点）】
材料与设问：西北某绿洲综合规划评估未来常住人口。甲方案新增大规模高耗水产业，预计经济收入较高，但枯水期当地地下水已持续下降；乙方案限制耗水产业，同时采用节水农业，仍留有生态水保障下游绿洲；两者面临同一天然降水背景。
在枯水风险评估中首先限制绿洲规划的因素是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
气候干旱且补给有限 → 地下水下降与生态需水约束 → 持续用水上限限制规模。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。地下水下降提示取水已接近或超过补给，水是硬约束。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜不会直接决定绿洲可供人口生产的水量。
B项｜尺度错判｜短期客流不能替代常住人口及其持续用水。
C项｜正确依据｜地下水下降提示取水已接近或超过补给，水是硬约束。
D项｜条件忽略｜产业布局不改变纬度。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第1章 人口 · 第3节 人口容量 · P16 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节人口容量】拓展2 资源环境的限制性」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。地下水下降提示取水已接近或超过补给，水是硬约束。
干旱绿洲常见人地容量的首要限制因子是________。｜参考：水资源
地下水持续下降意味着应比较取水量与长期________。｜参考：补给量

【相关知识点】
专题10 人口 · 【第三节人口容量】拓展2 资源环境的限制性。复盘可沿「气候干旱且补给有限」回到题干，比对其是否支持「持续用水上限限制规模」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_a6a930fccf2b1432', '西北某绿洲综合规划评估未来常住人口甲方案新增大规模高耗水产业预计经济收入较高但枯水期当地地下水已持续下降乙方案限制耗水产业同时采用节水农业仍留有生态水保障下游绿洲两者面临同一天然降水背景在枯水风险评估中首先限制绿洲规划的因素是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a6a930fccf2b1432' AND q_id<>'art_hubei_hg_v1_geo_p06_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q10_r1', 'geo', '地理要素与采分默写', '拓展2 资源环境的限制性 · 要点1', '干旱绿洲常见人地容量的首要限制因子是________。', '干旱绿洲常见人地容量的首要限制因子是水资源。', '题目坐标：第6套第10题，第3节 人口容量 P16。', '基础', 75, 'senior_geo_c10_i14', 'art_hubei_hg_v1_geo_p06_q10', 'art_hubei_hg_v1', '51560d938bf46dc3dacdd17d35b78fedd6586e668f09b9e55c359a3db6c0d5d4'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_a6a930fccf2b1432')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='51560d938bf46dc3dacdd17d35b78fedd6586e668f09b9e55c359a3db6c0d5d4' AND item_id<>'art_hubei_hg_v1_geo_p06_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q10_r2', 'geo', '地理要素与采分默写', '拓展2 资源环境的限制性 · 要点2', '地下水持续下降意味着应比较取水量与长期________。', '地下水持续下降意味着应比较取水量与长期补给量。', '题目坐标：第6套第10题，第3节 人口容量 P16。', '基础', 75, 'senior_geo_c10_i14', 'art_hubei_hg_v1_geo_p06_q10', 'art_hubei_hg_v1', 'c17c41e4d340fe5198df224a5e5e0b12afdb930659b1f01bad251bdca65447eb'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_a6a930fccf2b1432')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='c17c41e4d340fe5198df224a5e5e0b12afdb930659b1f01bad251bdca65447eb' AND item_id<>'art_hubei_hg_v1_geo_p06_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q11', 'senior', 'geo', 'senior_geo_c10_i13', '基础', '选择', '西北某绿洲综合规划评估未来常住人口。甲方案新增大规模高耗水产业，预计经济收入较高，但枯水期当地地下水已持续下降；乙方案限制耗水产业，同时采用节水农业，仍留有生态水保障下游绿洲；两者面临同一天然降水背景。
人口合理容量和区域资源环境承载力如何区分？', '["A. 一种估计越大就证明另一种估计越小","B. 合理容量只等于当日来访人数","C. 保持下游生态水不属合理容量考量","D. 前者还需兼顾生活质量和可持续目标，后者侧重可承受上限"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「人口」所考的过程或区域联系。 人口问题先判断总量、增量还是比例。自然变动与机械变动要分开推断。若讨论迁移，应分别说明迁出动因、迁入吸引及限制条件。

【图文信息解码（审题破局点）】
材料与设问：西北某绿洲综合规划评估未来常住人口。甲方案新增大规模高耗水产业，预计经济收入较高，但枯水期当地地下水已持续下降；乙方案限制耗水产业，同时采用节水农业，仍留有生态水保障下游绿洲；两者面临同一天然降水背景。
人口合理容量和区域资源环境承载力如何区分？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
查资源能够支撑的人口上限 → 附加生活质量和生态目标 → 确定更合理规模。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。两者相关，但适宜人口不应简单顶到极限。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜没有必然相反关系。
B项｜尺度错判｜讨论的是区域适宜人口规模。
C项｜条件忽略｜资源长期可持续是核心。
D项｜正确依据｜两者相关，但适宜人口不应简单顶到极限。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第1章 人口 · 第3节 人口容量 · P16 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节人口容量】拓展1 区分资源环境承载力与人口合理容量的方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。两者相关，但适宜人口不应简单顶到极限。
环境承载力更接近生存发展所能支撑的________。｜参考：上限
人口合理容量还考虑生活质量与长期________。｜参考：可持续发展

【相关知识点】
专题10 人口 · 【第三节人口容量】拓展1 区分资源环境承载力与人口合理容量的方法。复盘可沿「查资源能够支撑的人口上限」回到题干，比对其是否支持「确定更合理规模」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_7eea2a8d37607175', '西北某绿洲综合规划评估未来常住人口甲方案新增大规模高耗水产业预计经济收入较高但枯水期当地地下水已持续下降乙方案限制耗水产业同时采用节水农业仍留有生态水保障下游绿洲两者面临同一天然降水背景人口合理容量和区域资源环境承载力如何区分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7eea2a8d37607175' AND q_id<>'art_hubei_hg_v1_geo_p06_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q11_r1', 'geo', '地理要素与采分默写', '拓展1 区分资源环境承载力与人口合理容量的方法 · 要点1', '环境承载力更接近生存发展所能支撑的________。', '环境承载力更接近生存发展所能支撑的上限。', '题目坐标：第6套第11题，第3节 人口容量 P16。', '基础', 75, 'senior_geo_c10_i13', 'art_hubei_hg_v1_geo_p06_q11', 'art_hubei_hg_v1', '98fa5f386cd4d90cce63aa0620d81f1954c5668d25e3c9590002c251508b6e52'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_7eea2a8d37607175')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='98fa5f386cd4d90cce63aa0620d81f1954c5668d25e3c9590002c251508b6e52' AND item_id<>'art_hubei_hg_v1_geo_p06_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q11_r2', 'geo', '地理要素与采分默写', '拓展1 区分资源环境承载力与人口合理容量的方法 · 要点2', '人口合理容量还考虑生活质量与长期________。', '人口合理容量还考虑生活质量与长期可持续发展。', '题目坐标：第6套第11题，第3节 人口容量 P16。', '基础', 75, 'senior_geo_c10_i13', 'art_hubei_hg_v1_geo_p06_q11', 'art_hubei_hg_v1', '4b7372daf71e445177b35784d4a35b9ba6b96513d4f5ec80c22d5caa66fee74b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c10_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_7eea2a8d37607175')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4b7372daf71e445177b35784d4a35b9ba6b96513d4f5ec80c22d5caa66fee74b' AND item_id<>'art_hubei_hg_v1_geo_p06_q11_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q12', 'senior', 'geo', 'senior_geo_c21_i8', '中等', '选择', '西北某绿洲综合规划评估未来常住人口。甲方案新增大规模高耗水产业，预计经济收入较高，但枯水期当地地下水已持续下降；乙方案限制耗水产业，同时采用节水农业，仍留有生态水保障下游绿洲；两者面临同一天然降水背景。
若乙方案使农户单户耗水下降，却放任灌溉总面积迅速扩大，应特别核查什么？', '["A. 只要单户省水，全区总水量一定下降","B. 总取水量是否仍反弹并挤占生态水","C. 全区年降水将随面积马上上升","D. 节水面积扩大必使枯水期降水均匀"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源、环境与区域发展」所考的过程或区域联系。 资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。

【图文信息解码（审题破局点）】
材料与设问：西北某绿洲综合规划评估未来常住人口。甲方案新增大规模高耗水产业，预计经济收入较高，但枯水期当地地下水已持续下降；乙方案限制耗水产业，同时采用节水农业，仍留有生态水保障下游绿洲；两者面临同一天然降水背景。
若乙方案使农户单户耗水下降，却放任灌溉总面积迅速扩大，应特别核查什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
单位灌溉水耗下降 → 灌溉规模扩大可能抵消节水 → 按汇总取水和生态预留双控。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。单位效率提高不保证总量下降，规模扩张可能抵消节水。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜省水量乘以扩张后的规模才能判断。
B项｜正确依据｜单位效率提高不保证总量下降，规模扩张可能抵消节水。
C项｜尺度错判｜灌溉方案不能控制区域年降水。
D项｜条件忽略｜材料给定天然降水背景相同。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第2章 资源、环境与区域发展 · 第2节 生态脆弱区的综合治理 · P23 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节生态脆弱区的综合治理】拓展1 我国西北地区绿洲的“生态裂谷”」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。单位效率提高不保证总量下降，规模扩张可能抵消节水。
节水评价须同时看单位耗水与区域取水________。｜参考：总量
当灌溉面积扩大，效率收益可能被________效应抵消。｜参考：规模

【相关知识点】
专题21 资源、环境与区域发展 · 【第二节生态脆弱区的综合治理】拓展1 我国西北地区绿洲的“生态裂谷”。复盘可沿「单位灌溉水耗下降」回到题干，比对其是否支持「按汇总取水和生态预留双控」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_6e0f4a1c53d9858c', '西北某绿洲综合规划评估未来常住人口甲方案新增大规模高耗水产业预计经济收入较高但枯水期当地地下水已持续下降乙方案限制耗水产业同时采用节水农业仍留有生态水保障下游绿洲两者面临同一天然降水背景若乙方案使农户单户耗水下降却放任灌溉总面积迅速扩大应特别核查什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6e0f4a1c53d9858c' AND q_id<>'art_hubei_hg_v1_geo_p06_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q12_r1', 'geo', '地理要素与采分默写', '拓展1 我国西北地区绿洲的“生态裂谷” · 要点1', '节水评价须同时看单位耗水与区域取水________。', '节水评价须同时看单位耗水与区域取水总量。', '题目坐标：第6套第12题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i8', 'art_hubei_hg_v1_geo_p06_q12', 'art_hubei_hg_v1', '036cbdb344abb0b4b037188b307ec6b4225b9fedd98e9d1432b04107b8445244'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_6e0f4a1c53d9858c')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='036cbdb344abb0b4b037188b307ec6b4225b9fedd98e9d1432b04107b8445244' AND item_id<>'art_hubei_hg_v1_geo_p06_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q12_r2', 'geo', '地理要素与采分默写', '拓展1 我国西北地区绿洲的“生态裂谷” · 要点2', '当灌溉面积扩大，效率收益可能被________效应抵消。', '当灌溉面积扩大，效率收益可能被规模效应抵消。', '题目坐标：第6套第12题，第2节 生态脆弱区的综合治理 P23。', '基础', 75, 'senior_geo_c21_i8', 'art_hubei_hg_v1_geo_p06_q12', 'art_hubei_hg_v1', '61db9349342f0b408497388e572f85eb3bbce69f0eb26f6889fe0496c872aa2d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_6e0f4a1c53d9858c')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='61db9349342f0b408497388e572f85eb3bbce69f0eb26f6889fe0496c872aa2d' AND item_id<>'art_hubei_hg_v1_geo_p06_q12_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q13', 'senior', 'geo', 'senior_geo_c23_i12', '基础', '选择', '一家装配企业拟将部分配套工序从沿海搬到内陆节点城，内陆有可直达沿海港口的铁路，熟练工成本较低，关键研发仍在沿海，且当地要求污水统一达标处理后才能进入园区。
哪些条件最能解释内陆城承接配套工序？', '["A. 只有内陆城拥有海港，沿海没有海港","B. 研发布局与装配同质，必然全部内迁","C. 劳动力成本较低且有港铁联运网络连接原市场","D. 因为内陆海平面更低"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区际联系与区域协调发展」所考的过程或区域联系。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：一家装配企业拟将部分配套工序从沿海搬到内陆节点城，内陆有可直达沿海港口的铁路，熟练工成本较低，关键研发仍在沿海，且当地要求污水统一达标处理后才能进入园区。
哪些条件最能解释内陆城承接配套工序？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
配套工序更看重成本 → 内陆成本与运输出口条件组合 → 部分环节内迁。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。材料给出两项社会经济因子，兼顾成本与外部联系。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜材料说港口在沿海。
B项｜尺度错判｜分工环节要求不同，研发仍保留沿海。
C项｜正确依据｜材料给出两项社会经济因子，兼顾成本与外部联系。
D项｜条件忽略｜产业转移与该虚假自然条件无关。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第3节 产业转移 · P76 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节产业转移】知识1 影响产业转移的因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。材料给出两项社会经济因子，兼顾成本与外部联系。
产业转移可分环节外迁，区位敏感性因________而异。｜参考：生产环节
承接出口配套须维持与外地市场的________。｜参考：运输联系

【相关知识点】
专题23 区际联系与区域协调发展 · 【第三节产业转移】知识1 影响产业转移的因素。复盘可沿「配套工序更看重成本」回到题干，比对其是否支持「部分环节内迁」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_e600de105e04a0d0', '一家装配企业拟将部分配套工序从沿海搬到内陆节点城内陆有可直达沿海港口的铁路熟练工成本较低关键研发仍在沿海且当地要求污水统一达标处理后才能进入园区哪些条件最能解释内陆城承接配套工序'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e600de105e04a0d0' AND q_id<>'art_hubei_hg_v1_geo_p06_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q13_r1', 'geo', '地理要素与采分默写', '知识1 影响产业转移的因素 · 要点1', '产业转移可分环节外迁，区位敏感性因________而异。', '产业转移可分环节外迁，区位敏感性因生产环节而异。', '题目坐标：第6套第13题，第3节 产业转移 P76。', '基础', 75, 'senior_geo_c23_i12', 'art_hubei_hg_v1_geo_p06_q13', 'art_hubei_hg_v1', '26ea0935afc0f421e7254a544a83f7cb79dc976bb91e8634d76f06621a29d0cf'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_e600de105e04a0d0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='26ea0935afc0f421e7254a544a83f7cb79dc976bb91e8634d76f06621a29d0cf' AND item_id<>'art_hubei_hg_v1_geo_p06_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q13_r2', 'geo', '地理要素与采分默写', '知识1 影响产业转移的因素 · 要点2', '承接出口配套须维持与外地市场的________。', '承接出口配套须维持与外地市场的运输联系。', '题目坐标：第6套第13题，第3节 产业转移 P76。', '基础', 75, 'senior_geo_c23_i12', 'art_hubei_hg_v1_geo_p06_q13', 'art_hubei_hg_v1', '6ce6e7307fe6c2bf2e1b59ebe73b4e88a234f858668931a268bd3929c988cdb6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_e600de105e04a0d0')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6ce6e7307fe6c2bf2e1b59ebe73b4e88a234f858668931a268bd3929c988cdb6' AND item_id<>'art_hubei_hg_v1_geo_p06_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q14', 'senior', 'geo', 'senior_geo_c23_i14', '基础', '选择', '一家装配企业拟将部分配套工序从沿海搬到内陆节点城，内陆有可直达沿海港口的铁路，熟练工成本较低，关键研发仍在沿海，且当地要求污水统一达标处理后才能进入园区。
若要防止承接地变成污染转移地，哪项做法最合适？', '["A. 一律为转入项目豁免污水排放要求","B. 把污染数据限制在企业内部且无人监测","C. 只看新增就业，不评估排放","D. 坚持达标准入、园区集中处理、运行监测与排放责任"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区际联系与区域协调发展」所考的过程或区域联系。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：一家装配企业拟将部分配套工序从沿海搬到内陆节点城，内陆有可直达沿海港口的铁路，熟练工成本较低，关键研发仍在沿海，且当地要求污水统一达标处理后才能进入园区。
若要防止承接地变成污染转移地，哪项做法最合适？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
核查转入项目污染风险 → 设环保准入和集中治理 → 减缓污染转移并确保可持续承接。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。覆盖准入、运行和责任追踪，避免只追投资。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜增加污染风险，背离题设。
B项｜尺度错判｜无法追踪合规状况。
C项｜条件忽略｜转移收益不能自动消除环境成本。
D项｜正确依据｜覆盖准入、运行和责任追踪，避免只追投资。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第3节 产业转移 · P76 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节产业转移】知识3 东亚、东南亚产业转移对区域发展的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。覆盖准入、运行和责任追踪，避免只追投资。
承接产业同时要加强环保________与后续监督。｜参考：准入
统一收集处理还须定期监测实际________。｜参考：排放

【相关知识点】
专题23 区际联系与区域协调发展 · 【第三节产业转移】知识3 东亚、东南亚产业转移对区域发展的影响。复盘可沿「核查转入项目污染风险」回到题干，比对其是否支持「减缓污染转移并确保可持续承接」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_df6d67ac3c3a0a10', '一家装配企业拟将部分配套工序从沿海搬到内陆节点城内陆有可直达沿海港口的铁路熟练工成本较低关键研发仍在沿海且当地要求污水统一达标处理后才能进入园区若要防止承接地变成污染转移地哪项做法最合适'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_df6d67ac3c3a0a10' AND q_id<>'art_hubei_hg_v1_geo_p06_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q14_r1', 'geo', '地理要素与采分默写', '知识3 东亚、东南亚产业转移对区域发展的影响 · 要点1', '承接产业同时要加强环保________与后续监督。', '承接产业同时要加强环保准入与后续监督。', '题目坐标：第6套第14题，第3节 产业转移 P76。', '基础', 75, 'senior_geo_c23_i14', 'art_hubei_hg_v1_geo_p06_q14', 'art_hubei_hg_v1', 'd7844e4364feb3c6e81800073a576bb7012d40e96ab56dbe8b03b9f8177d2783'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_df6d67ac3c3a0a10')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d7844e4364feb3c6e81800073a576bb7012d40e96ab56dbe8b03b9f8177d2783' AND item_id<>'art_hubei_hg_v1_geo_p06_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q14_r2', 'geo', '地理要素与采分默写', '知识3 东亚、东南亚产业转移对区域发展的影响 · 要点2', '统一收集处理还须定期监测实际________。', '统一收集处理还须定期监测实际排放。', '题目坐标：第6套第14题，第3节 产业转移 P76。', '基础', 75, 'senior_geo_c23_i14', 'art_hubei_hg_v1_geo_p06_q14', 'art_hubei_hg_v1', 'e7f2b14bdcbc52ba495a8ed8f0dc9d54389d2a54898643c0872a1cef7d7fd09e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i14' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_df6d67ac3c3a0a10')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e7f2b14bdcbc52ba495a8ed8f0dc9d54389d2a54898643c0872a1cef7d7fd09e' AND item_id<>'art_hubei_hg_v1_geo_p06_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q15', 'senior', 'geo', 'senior_geo_c22_i5', '中等', '选择', '一家装配企业拟将部分配套工序从沿海搬到内陆节点城，内陆有可直达沿海港口的铁路，熟练工成本较低，关键研发仍在沿海，且当地要求污水统一达标处理后才能进入园区。
沿海研发留驻而内陆承接生产，体现的区域关系是？', '["A. 基于优势形成跨区功能分工与要素联动","B. 两地将无任何经济联系","C. 内陆城市会在一周内成为所有高端研发中心","D. 沿海和内陆产业结构必完全相同"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「城市、产业与区域发展」所考的过程或区域联系。 城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。

【图文信息解码（审题破局点）】
材料与设问：一家装配企业拟将部分配套工序从沿海搬到内陆节点城，内陆有可直达沿海港口的铁路，熟练工成本较低，关键研发仍在沿海，且当地要求污水统一达标处理后才能进入园区。
沿海研发留驻而内陆承接生产，体现的区域关系是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
不同环节需求不同 → 依托地区条件各自配置 → 形成区域功能互补。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。研发与生产通过订单、物流和技术服务相联。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜研发与生产通过订单、物流和技术服务相联。
B项｜因果倒置｜配套生产仍依赖研发和市场网络。
C项｜尺度错判｜只承接部分而非全面跃迁。
D项｜条件忽略｜环节不同，结构仍有差别。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第3章 城市、产业与区域发展 · 第2节 地区产业结构变化 · P49 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地区产业结构变化】知识1 地区产业结构」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。研发与生产通过订单、物流和技术服务相联。
跨区产业链以产品、技术和________订单建立关联。｜参考：服务
地区产业结构可以因承担的产业链________不同而不同。｜参考：环节

【相关知识点】
专题22 城市、产业与区域发展 · 【第二节地区产业结构变化】知识1 地区产业结构。复盘可沿「不同环节需求不同」回到题干，比对其是否支持「形成区域功能互补」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_8fa31282a1e87e22', '一家装配企业拟将部分配套工序从沿海搬到内陆节点城内陆有可直达沿海港口的铁路熟练工成本较低关键研发仍在沿海且当地要求污水统一达标处理后才能进入园区沿海研发留驻而内陆承接生产体现的区域关系是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_8fa31282a1e87e22' AND q_id<>'art_hubei_hg_v1_geo_p06_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q15_r1', 'geo', '地理要素与采分默写', '知识1 地区产业结构 · 要点1', '跨区产业链以产品、技术和________订单建立关联。', '跨区产业链以产品、技术和服务订单建立关联。', '题目坐标：第6套第15题，第2节 地区产业结构变化 P49。', '基础', 75, 'senior_geo_c22_i5', 'art_hubei_hg_v1_geo_p06_q15', 'art_hubei_hg_v1', '53e9e09705d790d9b8d1f9bf406fa66e13e2acf7c8f2d813ee3b87df8ef97ec8'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_8fa31282a1e87e22')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='53e9e09705d790d9b8d1f9bf406fa66e13e2acf7c8f2d813ee3b87df8ef97ec8' AND item_id<>'art_hubei_hg_v1_geo_p06_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q15_r2', 'geo', '地理要素与采分默写', '知识1 地区产业结构 · 要点2', '地区产业结构可以因承担的产业链________不同而不同。', '地区产业结构可以因承担的产业链环节不同而不同。', '题目坐标：第6套第15题，第2节 地区产业结构变化 P49。', '基础', 75, 'senior_geo_c22_i5', 'art_hubei_hg_v1_geo_p06_q15', 'art_hubei_hg_v1', '39ed7d27ca711823cc20070d277faa67c253b35f7730d4e448c6db136a99978c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_8fa31282a1e87e22')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='39ed7d27ca711823cc20070d277faa67c253b35f7730d4e448c6db136a99978c' AND item_id<>'art_hubei_hg_v1_geo_p06_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q16', 'senior', 'geo', 'senior_geo_c6_i3', '中等', '解答', '武汉某小流域上游新建硬化停车区，随后用透水铺装和下凹绿地进行改造。
教学模拟的两次雨强相近：改造前洪峰出现距降雨开始40分钟，改造后延至65分钟，两次雨前土壤含水相近。停车区邻接一条支沟，改造后增加浅凹绿地及溢流口。
（1）说明硬化地表如何影响下渗、汇流和洪峰。（6分）
（2）解释透水铺装、浅凹绿地及溢流设施如何配合改变过程。（6分）
（3）提出施工、养护、监测各一项可执行要求。（6分）', '[]', '（1）不透水面积增加限制入渗，降水更易转为地表径流【2分】；硬化面排水快速进入沟道，雨水更快汇集【2分】；降雨后快速产汇流，洪峰可能更早更集中【2分】
（2）路面材料允许雨水渗入地下，减小快速径流【2分】；截留并暂存积水，再缓慢入渗或排出，延后洪峰【2分】；降雨超出绿地承受能力时经安全通道溢流，避免局部积水加重【2分】
（3）对易受油污影响的区域结合沉淀与污染拦截后实施入渗【2分】；定期清扫堵塞孔隙并检修调蓄空间【2分】；持续比较相似雨强和土壤含水条件下流量及洪峰变化【2分】', '【区域定位与空间尺度】
武汉某小流域上游新建硬化停车区，随后用透水铺装和下凹绿地进行改造。 水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。

【图文信息解码（审题破局点）】
材料与设问：武汉某小流域上游新建硬化停车区，随后用透水铺装和下凹绿地进行改造。
教学模拟的两次雨强相近：改造前洪峰出现距降雨开始40分钟，改造后延至65分钟，两次雨前土壤含水相近。停车区邻接一条支沟，改造后增加浅凹绿地及溢流口。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
地表硬化减少下渗并缩短雨水汇流 → 改用透水铺装和下凹绿地滞蓄，溢流设施兜底 → 后期洪峰到达推迟，设施需养护和对照相似雨次。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。地表硬化减少下渗并缩短雨水汇流 → 改用透水铺装和下凹绿地滞蓄，溢流设施兜底 → 后期洪峰到达推迟，设施需养护和对照相似雨次

【评分细则拆解与踩点诊断】
第1问【6分】 说明硬化地表如何影响下渗、汇流和洪峰。
硬化停车区 → 下渗削弱 → 不透水面积增加限制入渗，降水更易转为地表径流【2分】
邻接一条支沟 → 汇流时间缩短 → 硬化面排水快速进入沟道，雨水更快汇集【2分】
改造前洪峰出现距降雨开始40分钟 → 洪峰提前 → 降雨后快速产汇流，洪峰可能更早更集中【2分】
第2问【6分】 解释透水铺装、浅凹绿地及溢流设施如何配合改变过程。
透水铺装 → 增加入渗 → 路面材料允许雨水渗入地下，减小快速径流【2分】
浅凹绿地 → 地表调蓄 → 截留并暂存积水，再缓慢入渗或排出，延后洪峰【2分】
溢流口 → 超标排水 → 降雨超出绿地承受能力时经安全通道溢流，避免局部积水加重【2分】
第3问【6分】 提出施工、养护、监测各一项可执行要求。
停车区 → 施工安全 → 对易受油污影响的区域结合沉淀与污染拦截后实施入渗【2分】
透水铺装 → 设施养护 → 定期清扫堵塞孔隙并检修调蓄空间【2分】
两次雨前土壤含水相近 → 监测控制变量 → 持续比较相似雨强和土壤含水条件下流量及洪峰变化【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第3章 地球上的水 · 第1节 水循环 · P46 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节水循环】拓展1 利用水循环原理解释地理现象」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。地表硬化减少下渗并缩短雨水汇流 → 改用透水铺装和下凹绿地滞蓄，溢流设施兜底 → 后期洪峰到达推迟，设施需养护和对照相似雨次
第1问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
硬地扩张往往使降水中快速地表________增加｜参考：径流
下凹绿地暂存雨水后缓慢排出，称为________｜参考：调蓄

【相关知识点】
专题06 地球上的水 · 【第一节水循环】拓展1 利用水循环原理解释地理现象。复盘可沿「地表硬化减少下渗并缩短雨水汇流」回到题干，比对其是否支持「后期洪峰到达推迟，设施需养护和对照相似雨次」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_fc56207d6b32ba69', '武汉某小流域上游新建硬化停车区随后用透水铺装和下凹绿地进行改造教学模拟的两次雨强相近改造前洪峰出现距降雨开始#分钟改造后延至#分钟两次雨前土壤含水相近停车区邻接一条支沟改造后增加浅凹绿地及溢流口#说明硬化地表如何影响下渗汇流和洪峰#分#解释透水铺装浅凹绿地及溢流设施如何配合改变过程#分#提出施工养护监测各一项可执行要求#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_fc56207d6b32ba69' AND q_id<>'art_hubei_hg_v1_geo_p06_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q16_r1', 'geo', '地理要素与采分默写', '拓展1 利用水循环原理解释地理现象 · 要点1', '硬地扩张往往使降水中快速地表________增加', '硬地扩张往往使降水中快速地表径流增加', '题目坐标：第6套第16题，第1节 水循环 P46。', '基础', 75, 'senior_geo_c6_i3', 'art_hubei_hg_v1_geo_p06_q16', 'art_hubei_hg_v1', '8644a2cf0f4ae64beeb32e9672cc218a4d96ac2db6e28df5a552743b45e1d094'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_fc56207d6b32ba69')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8644a2cf0f4ae64beeb32e9672cc218a4d96ac2db6e28df5a552743b45e1d094' AND item_id<>'art_hubei_hg_v1_geo_p06_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q16_r2', 'geo', '地理要素与采分默写', '拓展1 利用水循环原理解释地理现象 · 要点2', '下凹绿地暂存雨水后缓慢排出，称为________', '下凹绿地暂存雨水后缓慢排出，称为调蓄', '题目坐标：第6套第16题，第1节 水循环 P46。', '基础', 75, 'senior_geo_c6_i3', 'art_hubei_hg_v1_geo_p06_q16', 'art_hubei_hg_v1', '1e4db2507b436ba0fb75338fb9962d591c149e3d4126dd12a4202f0254ab0d46'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_fc56207d6b32ba69')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1e4db2507b436ba0fb75338fb9962d591c149e3d4126dd12a4202f0254ab0d46' AND item_id<>'art_hubei_hg_v1_geo_p06_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p06_q16_svg', 'senior', 'geo', 'senior_geo_c6_i3', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第06套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="硬化停车场与透水铺装的产流过程对照">
  <title>硬化停车场与透水铺装的产流过程对照</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><rect x="24" y="94" width="258" height="75" fill="#e0dcda" stroke="#183b4b"/><rect x="318" y="94" width="258" height="75" fill="#dce9cf" stroke="#183b4b"/>
     <path d="M26 94H279M320 94h72q28 56 56 0h125" stroke="#183b4b" stroke-width="3" fill="none"/>
     <path d="M67 54V82" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M138 52V82" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M54 101H237" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M349 52V82" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M439 54V114" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M422 125V158" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M493 55V82" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/>
     <text x="40" y="37" fill="#183b4b">改造前：不透水停车区</text><text x="330" y="37" fill="#183b4b">改造后：透水铺装和下凹绿地</text>
     <text x="117" y="141" fill="#183b4b">快速地表汇流</text><text x="415" y="184" fill="#183b4b">下渗、暂蓄及缓排</text><text x="40" y="204" fill="#183b4b">洪峰距雨起 40 分钟</text><text x="330" y="204" fill="#183b4b">洪峰距雨起 65 分钟</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第06套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p06_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q17', 'senior', 'geo', 'senior_geo_c12_i8', '中等', '解答', '某装配型工厂在中心城区租用老厂房，拟迁往连接两省市场的高速枢纽附近。
教学模拟资料：老厂周边住宅密、租金高但工人近；新址地价低、便于大货车进出，夜间公共交通少，距离一批零配件供货方更远。
（1）简述新址的地价、运输与劳动力条件。（6分）
（2）解释地址改变对生产成本、供应与居住环境的影响。（6分）
（3）提出上下游配套、通勤和物流噪声治理方案。（6分）', '[]', '（1）租购场地成本下降，有利于成规模布设车间【2分】；便于连接两省消费市场与组织大宗运输【2分】；离原居住地更远、班次少可能增加夜班工人通勤难度【2分】
（2）迁离高租金中心位置可减少厂房成本，但需计新址基础设施投入【2分】；零件运输时长与成本上涨，及时供货难度提高【2分】；迁出可减少中心居住区大型货车交通和工业噪声压力【2分】
（3）设安全库存并发展近邻替代供应商，提升保供韧性【2分】；增设轮班接驳，协调公交夜间运营与工人排班【2分】；建设货车专用进出通道，避开居住区与通勤高峰【2分】', '【区域定位与空间尺度】
某装配型工厂在中心城区租用老厂房，拟迁往连接两省市场的高速枢纽附近。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：某装配型工厂在中心城区租用老厂房，拟迁往连接两省市场的高速枢纽附近。
教学模拟资料：老厂周边住宅密、租金高但工人近；新址地价低、便于大货车进出，夜间公共交通少，距离一批零配件供货方更远。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
中心城区厂房租金高且邻近密集住宅 → 搬向高速枢纽改善货运和用地，同时延长工人和部分供应商距离 → 交通和环境成本重新分配，需通勤接驳和在地配套。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。中心城区厂房租金高且邻近密集住宅 → 搬向高速枢纽改善货运和用地，同时延长工人和部分供应商距离 → 交通和环境成本重新分配，需通勤接驳和在地配套

【评分细则拆解与踩点诊断】
第1问【6分】 简述新址的地价、运输与劳动力条件。
新址地价低 → 用地成本 → 租购场地成本下降，有利于成规模布设车间【2分】
便于大货车进出 → 公路交通 → 便于连接两省消费市场与组织大宗运输【2分】
夜间公共交通少 → 劳动力通勤不足 → 离原居住地更远、班次少可能增加夜班工人通勤难度【2分】
第2问【6分】 解释地址改变对生产成本、供应与居住环境的影响。
租金高 → 固定支出 → 迁离高租金中心位置可减少厂房成本，但需计新址基础设施投入【2分】
零配件供货方更远 → 供货风险 → 零件运输时长与成本上涨，及时供货难度提高【2分】
老厂周边住宅密 → 环境冲突缓解 → 迁出可减少中心居住区大型货车交通和工业噪声压力【2分】
第3问【6分】 提出上下游配套、通勤和物流噪声治理方案。
供货方更远 → 产业协同 → 设安全库存并发展近邻替代供应商，提升保供韧性【2分】
夜间公共交通少 → 出行服务 → 增设轮班接驳，协调公交夜间运营与工人排班【2分】
便于大货车进出 → 物流分流 → 建设货车专用进出通道，避开居住区与通勤高峰【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第2节 工业区位因素及其变化 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节工业区位因素及其变化】知识1 工业区位因素」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。中心城区厂房租金高且邻近密集住宅 → 搬向高速枢纽改善货运和用地，同时延长工人和部分供应商距离 → 交通和环境成本重新分配，需通勤接驳和在地配套
第1问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
第2问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
工厂选址除需求外，应对照用地成本与零部件________运输成本｜参考：供给
夜间班次不足可用通勤________改善劳动力到达条件｜参考：接驳

【相关知识点】
专题12 产业区位因素 · 【第二节工业区位因素及其变化】知识1 工业区位因素。复盘可沿「中心城区厂房租金高且邻近密集住宅」回到题干，比对其是否支持「交通和环境成本重新分配，需通勤接驳和在地配套」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_346291d935ff8089', '某装配型工厂在中心城区租用老厂房拟迁往连接两省市场的高速枢纽附近教学模拟资料老厂周边住宅密租金高但工人近新址地价低便于大货车进出夜间公共交通少距离一批零配件供货方更远#简述新址的地价运输与劳动力条件#分#解释地址改变对生产成本供应与居住环境的影响#分#提出上下游配套通勤和物流噪声治理方案#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_346291d935ff8089' AND q_id<>'art_hubei_hg_v1_geo_p06_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q17_r1', 'geo', '地理要素与采分默写', '知识1 工业区位因素 · 要点1', '工厂选址除需求外，应对照用地成本与零部件________运输成本', '工厂选址除需求外，应对照用地成本与零部件供给运输成本', '题目坐标：第6套第17题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i8', 'art_hubei_hg_v1_geo_p06_q17', 'art_hubei_hg_v1', 'f59c3833375eb813a5c176fc4c922b003ec72e71e60fb849e2ff57c5589369d7'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_346291d935ff8089')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f59c3833375eb813a5c176fc4c922b003ec72e71e60fb849e2ff57c5589369d7' AND item_id<>'art_hubei_hg_v1_geo_p06_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q17_r2', 'geo', '地理要素与采分默写', '知识1 工业区位因素 · 要点2', '夜间班次不足可用通勤________改善劳动力到达条件', '夜间班次不足可用通勤接驳改善劳动力到达条件', '题目坐标：第6套第17题，第2节 工业区位因素及其变化 P63。', '基础', 75, 'senior_geo_c12_i8', 'art_hubei_hg_v1_geo_p06_q17', 'art_hubei_hg_v1', 'd12228a022abbfc4d2c90a8d6c1571d9455898aa4d1e3cd2114433b0cfebc04f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_346291d935ff8089')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d12228a022abbfc4d2c90a8d6c1571d9455898aa4d1e3cd2114433b0cfebc04f' AND item_id<>'art_hubei_hg_v1_geo_p06_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p06_q18', 'senior', 'geo', 'senior_geo_c21_i11', '中等', '解答', '焦作等资源型城市探索以产业转型为主体的长期发展。
教学模拟县区样本：煤炭就业人数由8万人减至6万人，城区有老矿地与可利用工业遗产，部分矿区存在塌陷积水。当地培育装备维修、新材料和工业旅游。
（1）计算煤炭就业人数变化百分比，并说明两项转型压力。（7分）
（2）对照现有资源，说明三项新产业选择的区位依据。（6分）
（3）从土地、就业和城市产业结构提出三个转型建议。（6分）', '[]', '（1）写出（8－6）÷8、得到25%、写明下降，各1分【3分】；主要产业工作机会下降使职工就业和地方收入承压【2分】；土地安全和生态修复增加再开发成本【2分】
（2）利用既有矿山机械维修技能及企业配套，接续发展装备服务【2分】；结合工业基础提升产品附加值和相关技术能力【2分】；将有保护价值的厂矿遗存转为可解读景观，提高城市知名度【2分】
（3）先做地质安全和环境评估，可行区开展复绿或水系生态修复【2分】；培训和对接新产业岗位，降低劳动力技能错配【2分】；避免依赖单个替代行业，联动发展技术服务并加强产业链协作【2分】', '【区域定位与空间尺度】
焦作等资源型城市探索以产业转型为主体的长期发展。 资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。

【图文信息解码（审题破局点）】
材料与设问：焦作等资源型城市探索以产业转型为主体的长期发展。
教学模拟县区样本：煤炭就业人数由8万人减至6万人，城区有老矿地与可利用工业遗产，部分矿区存在塌陷积水。当地培育装备维修、新材料和工业旅游。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
矿业工作减少且老矿区环境受损 → 修复可再利用矿地，沿装备技能培育新产业 → 承接就业并降低对单一资源行业依赖。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。矿业工作减少且老矿区环境受损 → 修复可再利用矿地，沿装备技能培育新产业 → 承接就业并降低对单一资源行业依赖

【评分细则拆解与踩点诊断】
第1问【7分】 计算煤炭就业人数变化百分比，并说明两项转型压力。
由8万人减至6万人 → 就业降幅 → 写出（8－6）÷8、得到25%、写明下降，各1分【3分】
煤炭就业人数 → 产业单一风险 → 主要产业工作机会下降使职工就业和地方收入承压【2分】
塌陷积水 → 采矿环境遗留 → 土地安全和生态修复增加再开发成本【2分】
第2问【6分】 对照现有资源，说明三项新产业选择的区位依据。
装备维修 → 产业基础延续 → 利用既有矿山机械维修技能及企业配套，接续发展装备服务【2分】
新材料 → 产业升级 → 结合工业基础提升产品附加值和相关技术能力【2分】
工业遗产 → 旅游资源 → 将有保护价值的厂矿遗存转为可解读景观，提高城市知名度【2分】
第3问【6分】 从土地、就业和城市产业结构提出三个转型建议。
塌陷积水 → 分区修复 → 先做地质安全和环境评估，可行区开展复绿或水系生态修复【2分】
煤炭就业人数由8万人减至6万人 → 就业转岗 → 培训和对接新产业岗位，降低劳动力技能错配【2分】
装备维修、新材料和工业旅游 → 产业多元化 → 避免依赖单个替代行业，联动发展技术服务并加强产业链协作【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第2章 资源、环境与区域发展 · 第3节 资源枯竭型城市的转型发展 · P31 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节资源枯竭型城市的转型发展】知识2 焦作市的转型发展之路」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。矿业工作减少且老矿区环境受损 → 修复可再利用矿地，沿装备技能培育新产业 → 承接就业并降低对单一资源行业依赖
第2问 条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
降低单个行业波动冲击的策略是产业________｜参考：多元化
废弃矿区再利用前先开展安全和________评估｜参考：环境

【相关知识点】
专题21 资源、环境与区域发展 · 【第三节资源枯竭型城市的转型发展】知识2 焦作市的转型发展之路。复盘可沿「矿业工作减少且老矿区环境受损」回到题干，比对其是否支持「承接就业并降低对单一资源行业依赖」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第06套', '湖北原创模拟', 'approved', 'fp_c948cd055b5192a9', '焦作等资源型城市探索以产业转型为主体的长期发展教学模拟县区样本煤炭就业人数由#万人减至#万人城区有老矿地与可利用工业遗产部分矿区存在塌陷积水当地培育装备维修新材料和工业旅游#计算煤炭就业人数变化百分比并说明两项转型压力#分#对照现有资源说明三项新产业选择的区位依据#分#从土地就业和城市产业结构提出三个转型建议#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第06套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_c948cd055b5192a9' AND q_id<>'art_hubei_hg_v1_geo_p06_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q18_r1', 'geo', '地理要素与采分默写', '知识2 焦作市的转型发展之路 · 要点1', '降低单个行业波动冲击的策略是产业________', '降低单个行业波动冲击的策略是产业多元化', '题目坐标：第6套第18题，第3节 资源枯竭型城市的转型发展 P31。', '基础', 75, 'senior_geo_c21_i11', 'art_hubei_hg_v1_geo_p06_q18', 'art_hubei_hg_v1', 'f207ef21c1df02603508032b5569835d444480b43f5955aa9cf2b5dd8767b487'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_c948cd055b5192a9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f207ef21c1df02603508032b5569835d444480b43f5955aa9cf2b5dd8767b487' AND item_id<>'art_hubei_hg_v1_geo_p06_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p06_q18_r2', 'geo', '地理要素与采分默写', '知识2 焦作市的转型发展之路 · 要点2', '废弃矿区再利用前先开展安全和________评估', '废弃矿区再利用前先开展安全和环境评估', '题目坐标：第6套第18题，第3节 资源枯竭型城市的转型发展 P31。', '基础', 75, 'senior_geo_c21_i11', 'art_hubei_hg_v1_geo_p06_q18', 'art_hubei_hg_v1', 'bc1492a34361f64660b4c1c2f9aaa92450f44d60197225f9f9ecffe6f127ef76'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p06_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第06套' AND text_hash='fp_c948cd055b5192a9')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p06_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p06_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='bc1492a34361f64660b4c1c2f9aaa92450f44d60197225f9f9ecffe6f127ef76' AND item_id<>'art_hubei_hg_v1_geo_p06_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第07套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q01', 'senior', 'geo', 'senior_geo_c4_i5', '基础', '选择', '研学组选两处射电观测候选地。甲在远离城镇的天然凹地，附近移动通信频段干扰低且有道路可达；乙近机场和高楼群，交通更方便，但持续监测到更强的电磁背景。候选地点均处于同一纬度带。
若重点保障较弱的天文射电信号识别，选甲首要依据是？', '["A. 地势凹下必能除尽所有电磁波","B. 乙建设快所以信号本身一定更强","C. 远离人造电磁干扰源并有通达保障","D. 同纬度一概无差异"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「宇宙中的地球」所考的过程或区域联系。 宇宙环境题先分清观测位置、太阳辐射来源及天体层级。判断成因时扣住观测对象、尺度与材料信息，避免把短期天气同长期天文变化等同。

【图文信息解码（审题破局点）】
材料与设问：研学组选两处射电观测候选地。甲在远离城镇的天然凹地，附近移动通信频段干扰低且有道路可达；乙近机场和高楼群，交通更方便，但持续监测到更强的电磁背景。候选地点均处于同一纬度带。
若重点保障较弱的天文射电信号识别，选甲首要依据是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
观测对象信号微弱 → 甲背景干扰相对低 → 更易识别和质量控制。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。射电观测要从背景噪声中分辨微弱信号，安静环境优先。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜仍需防护射频干扰，凹地不是万能屏障。
B项｜尺度错判｜工程便捷不改变天体辐射到站强度。
C项｜正确依据｜射电观测要从背景噪声中分辨微弱信号，安静环境优先。
D项｜条件忽略｜人造背景干扰、地形与可达性不同。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第1章 宇宙中的地球 · 第1节 地球的宇宙环境 · P2 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节地球的宇宙环境】拓展3 “中国天眼”的选址」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。射电观测要从背景噪声中分辨微弱信号，安静环境优先。
射电望远镜站点应优先避开较强的________干扰。｜参考：电磁
选址仍需兼顾建设养护的________条件。｜参考：交通可达

【相关知识点】
专题04 宇宙中的地球 · 【第一节地球的宇宙环境】拓展3 “中国天眼”的选址。复盘可沿「观测对象信号微弱」回到题干，比对其是否支持「更易识别和质量控制」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_ed7469fa6835f7b2', '研学组选两处射电观测候选地甲在远离城镇的天然凹地附近移动通信频段干扰低且有道路可达乙近机场和高楼群交通更方便但持续监测到更强的电磁背景候选地点均处于同一纬度带若重点保障较弱的天文射电信号识别选甲首要依据是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ed7469fa6835f7b2' AND q_id<>'art_hubei_hg_v1_geo_p07_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q01_r1', 'geo', '地理要素与采分默写', '拓展3 “中国天眼”的选址 · 要点1', '射电望远镜站点应优先避开较强的________干扰。', '射电望远镜站点应优先避开较强的电磁干扰。', '题目坐标：第7套第1题，第1节 地球的宇宙环境 P2。', '基础', 75, 'senior_geo_c4_i5', 'art_hubei_hg_v1_geo_p07_q01', 'art_hubei_hg_v1', '1209ff135364e04453723de4a359dfc9497bd17bfeff61b171d3f747cdabe541'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_ed7469fa6835f7b2')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1209ff135364e04453723de4a359dfc9497bd17bfeff61b171d3f747cdabe541' AND item_id<>'art_hubei_hg_v1_geo_p07_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q01_r2', 'geo', '地理要素与采分默写', '拓展3 “中国天眼”的选址 · 要点2', '选址仍需兼顾建设养护的________条件。', '选址仍需兼顾建设养护的交通可达条件。', '题目坐标：第7套第1题，第1节 地球的宇宙环境 P2。', '基础', 75, 'senior_geo_c4_i5', 'art_hubei_hg_v1_geo_p07_q01', 'art_hubei_hg_v1', '451bee590423e29be75e6d3fd627735b1af7069acf4b3f3eadb943fb5f2c9c6d'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_ed7469fa6835f7b2')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='451bee590423e29be75e6d3fd627735b1af7069acf4b3f3eadb943fb5f2c9c6d' AND item_id<>'art_hubei_hg_v1_geo_p07_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q01_svg', 'senior', 'geo', 'senior_geo_c4_i5', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">观测对象信号微弱</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">甲背景干扰相对低</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">更易识别和质量控制</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q02', 'senior', 'geo', 'senior_geo_c4_i1', '基础', '选择', '研学组选两处射电观测候选地。甲在远离城镇的天然凹地，附近移动通信频段干扰低且有道路可达；乙近机场和高楼群，交通更方便，但持续监测到更强的电磁背景。候选地点均处于同一纬度带。
记录到位于银河系内的一个脉冲星，天体系统的包含关系正确的是？', '["A. 地月系包含银河系","B. 太阳系与地月系完全没有共同空间","C. 可观测宇宙是太阳系的一个局部","D. 银河系包含太阳系，太阳系包含地月系"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「宇宙中的地球」所考的过程或区域联系。 宇宙环境题先分清观测位置、太阳辐射来源及天体层级。判断成因时扣住观测对象、尺度与材料信息，避免把短期天气同长期天文变化等同。

【图文信息解码（审题破局点）】
材料与设问：研学组选两处射电观测候选地。甲在远离城镇的天然凹地，附近移动通信频段干扰低且有道路可达；乙近机场和高楼群，交通更方便，但持续监测到更强的电磁背景。候选地点均处于同一纬度带。
记录到位于银河系内的一个脉冲星，天体系统的包含关系正确的是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
由小到大排出地月系和太阳系 → 定位太阳系在银河系 → 理解天体系统层级。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。系统按空间尺度分级，太阳处在银河系恒星系统中。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜地月系仅为太阳系的一个局部，银河系还包含大量太阳系以外的恒星及其系统。
B项｜尺度错判｜地月系从属于太阳系。
C项｜条件忽略｜同样颠倒尺度关系。
D项｜正确依据｜系统按空间尺度分级，太阳处在银河系恒星系统中。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第1章 宇宙中的地球 · 第1节 地球的宇宙环境 · P2 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节地球的宇宙环境】知识1 地球在宇宙中的位置」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。系统按空间尺度分级，太阳处在银河系恒星系统中。
地球参与的较低级天体系统是________。｜参考：地月系
太阳及围绕太阳运行的天体组成________。｜参考：太阳系

【相关知识点】
专题04 宇宙中的地球 · 【第一节地球的宇宙环境】知识1 地球在宇宙中的位置。复盘可沿「由小到大排出地月系和太阳系」回到题干，比对其是否支持「理解天体系统层级」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_1c26f50dad47da5d', '研学组选两处射电观测候选地甲在远离城镇的天然凹地附近移动通信频段干扰低且有道路可达乙近机场和高楼群交通更方便但持续监测到更强的电磁背景候选地点均处于同一纬度带记录到位于银河系内的一个脉冲星天体系统的包含关系正确的是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_1c26f50dad47da5d' AND q_id<>'art_hubei_hg_v1_geo_p07_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q02_r1', 'geo', '地理要素与采分默写', '知识1 地球在宇宙中的位置 · 要点1', '地球参与的较低级天体系统是________。', '地球参与的较低级天体系统是地月系。', '题目坐标：第7套第2题，第1节 地球的宇宙环境 P2。', '基础', 75, 'senior_geo_c4_i1', 'art_hubei_hg_v1_geo_p07_q02', 'art_hubei_hg_v1', '0768e28926004506a39af239ecbcc64dd496cb9811bbcba54add5f851fa1f5fc'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_1c26f50dad47da5d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0768e28926004506a39af239ecbcc64dd496cb9811bbcba54add5f851fa1f5fc' AND item_id<>'art_hubei_hg_v1_geo_p07_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q02_r2', 'geo', '地理要素与采分默写', '知识1 地球在宇宙中的位置 · 要点2', '太阳及围绕太阳运行的天体组成________。', '太阳及围绕太阳运行的天体组成太阳系。', '题目坐标：第7套第2题，第1节 地球的宇宙环境 P2。', '基础', 75, 'senior_geo_c4_i1', 'art_hubei_hg_v1_geo_p07_q02', 'art_hubei_hg_v1', '5b58664e143697c84ce0c53c005836c5ce7462b4a773d2a497c0f37e064f466f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i1' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_1c26f50dad47da5d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='5b58664e143697c84ce0c53c005836c5ce7462b4a773d2a497c0f37e064f466f' AND item_id<>'art_hubei_hg_v1_geo_p07_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q02_svg', 'senior', 'geo', 'senior_geo_c4_i1', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">由小到大排出地月系和</text><text x="36" y="131">太阳系</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">定位太阳系在银河系</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">理解天体系统层级</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q03', 'senior', 'geo', 'senior_geo_c4_i7', '中等', '选择', '研学组选两处射电观测候选地。甲在远离城镇的天然凹地，附近移动通信频段干扰低且有道路可达；乙近机场和高楼群，交通更方便，但持续监测到更强的电磁背景。候选地点均处于同一纬度带。
若两地仪器在同一日同时出现大范围短波通信异常，且观测到太阳活动显著增强，最有必要核查？', '["A. 太阳扰动引起的电离层变化","B. 仅查询两站附近居民晚上用电照明","C. 只看某一站地下水位","D. 只要有太阳扰动即可认定所有通信故障都相同"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「宇宙中的地球」所考的过程或区域联系。 宇宙环境题先分清观测位置、太阳辐射来源及天体层级。判断成因时扣住观测对象、尺度与材料信息，避免把短期天气同长期天文变化等同。

【图文信息解码（审题破局点）】
材料与设问：研学组选两处射电观测候选地。甲在远离城镇的天然凹地，附近移动通信频段干扰低且有道路可达；乙近机场和高楼群，交通更方便，但持续监测到更强的电磁背景。候选地点均处于同一纬度带。
若两地仪器在同一日同时出现大范围短波通信异常，且观测到太阳活动显著增强，最有必要核查？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
太阳活动增强 → 地球高层电离环境可能扰动 → 短波通信传播异常。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。太阳高能辐射可扰动电离层，影响经电离层传播的部分短波。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜太阳高能辐射可扰动电离层，影响经电离层传播的部分短波。
B项｜因果倒置｜路灯光污染通常影响光学观测，不足以解释共同短波中断。
C项｜尺度错判｜地下水与当天大范围高空传播无直接因果。
D项｜条件忽略｜仍需与地面设备失效、区域气象等并排排查。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第1章 宇宙中的地球 · 第2节 太阳对地球的影响 · P8 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节太阳对地球的影响】知识2 太阳活动对地球的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。太阳高能辐射可扰动电离层，影响经电离层传播的部分短波。
太阳活动可改变大气的________状态，进而影响无线电。｜参考：电离层
归因共同通信异常时最好核对多个站点的________。｜参考：同步记录

【相关知识点】
专题04 宇宙中的地球 · 【第二节太阳对地球的影响】知识2 太阳活动对地球的影响。复盘可沿「太阳活动增强」回到题干，比对其是否支持「短波通信传播异常」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_e04c9b641b5e68c6', '研学组选两处射电观测候选地甲在远离城镇的天然凹地附近移动通信频段干扰低且有道路可达乙近机场和高楼群交通更方便但持续监测到更强的电磁背景候选地点均处于同一纬度带若两地仪器在同一日同时出现大范围短波通信异常且观测到太阳活动显著增强最有必要核查'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e04c9b641b5e68c6' AND q_id<>'art_hubei_hg_v1_geo_p07_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q03_r1', 'geo', '地理要素与采分默写', '知识2 太阳活动对地球的影响 · 要点1', '太阳活动可改变大气的________状态，进而影响无线电。', '太阳活动可改变大气的电离层状态，进而影响无线电。', '题目坐标：第7套第3题，第2节 太阳对地球的影响 P8。', '基础', 75, 'senior_geo_c4_i7', 'art_hubei_hg_v1_geo_p07_q03', 'art_hubei_hg_v1', '168e1b7313e779a49f7a2a47ae26766b793ef7a88224fd4e4be31985a4db26d9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_e04c9b641b5e68c6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='168e1b7313e779a49f7a2a47ae26766b793ef7a88224fd4e4be31985a4db26d9' AND item_id<>'art_hubei_hg_v1_geo_p07_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q03_r2', 'geo', '地理要素与采分默写', '知识2 太阳活动对地球的影响 · 要点2', '归因共同通信异常时最好核对多个站点的________。', '归因共同通信异常时最好核对多个站点的同步记录。', '题目坐标：第7套第3题，第2节 太阳对地球的影响 P8。', '基础', 75, 'senior_geo_c4_i7', 'art_hubei_hg_v1_geo_p07_q03', 'art_hubei_hg_v1', '3cf0329db49c61cd8cd0e0d047a430d17552e59afc9b669b8836bb31eda0d8d8'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_e04c9b641b5e68c6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3cf0329db49c61cd8cd0e0d047a430d17552e59afc9b669b8836bb31eda0d8d8' AND item_id<>'art_hubei_hg_v1_geo_p07_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q03_svg', 'senior', 'geo', 'senior_geo_c4_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">太阳活动增强</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">地球高层电离环境可能</text><text x="227" y="131">扰动</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">短波通信传播异常</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q04', 'senior', 'geo', 'senior_geo_c4_i11', '基础', '选择', '大别山南麓某剖面中，两层有可对比化石的沉积岩之间出现侵蚀间断面。上层岩体较平缓、下层倾斜。附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开。
判断两层中相近化石对应的相对时代，优先关注什么？', '["A. 只按岩石颜色判绝对年数","B. 全部按海拔从高到低定年龄无误","C. 比较具年代指示意义的化石组合，并结合层序及岩层关系","D. 只按露头距公路远近定年代"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「宇宙中的地球」所考的过程或区域联系。 宇宙环境题先分清观测位置、太阳辐射来源及天体层级。判断成因时扣住观测对象、尺度与材料信息，避免把短期天气同长期天文变化等同。

【图文信息解码（审题破局点）】
材料与设问：大别山南麓某剖面中，两层有可对比化石的沉积岩之间出现侵蚀间断面。上层岩体较平缓、下层倾斜。附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开。
判断两层中相近化石对应的相对时代，优先关注什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
识别化石组合 → 结合层序与接触关系 → 建立相对年代对比。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。化石提供相对年代线索，岩层接触和构造可校验原本堆叠顺序。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜颜色无法直接给出确切年代。
B项｜尺度错判｜构造与剥蚀可改变位置。
C项｜正确依据｜化石提供相对年代线索，岩层接触和构造可校验原本堆叠顺序。
D项｜条件忽略｜无地质时间因果联系。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第1章 宇宙中的地球 · 第3节 地球的历史 · P14 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节地球的历史】拓展 地质年代的判断方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。化石提供相对年代线索，岩层接触和构造可校验原本堆叠顺序。
化石主要可用于划分和对比岩层的________时代。｜参考：相对
岩层抬升和倾斜可能改变原来层序的空间________。｜参考：位置

【相关知识点】
专题04 宇宙中的地球 · 【第三节地球的历史】拓展 地质年代的判断方法。复盘可沿「识别化石组合」回到题干，比对其是否支持「建立相对年代对比」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_e982e880106e7c9a', '大别山南麓某剖面中两层有可对比化石的沉积岩之间出现侵蚀间断面上层岩体较平缓下层倾斜附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开判断两层中相近化石对应的相对时代优先关注什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e982e880106e7c9a' AND q_id<>'art_hubei_hg_v1_geo_p07_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q04_r1', 'geo', '地理要素与采分默写', '拓展 地质年代的判断方法 · 要点1', '化石主要可用于划分和对比岩层的________时代。', '化石主要可用于划分和对比岩层的相对时代。', '题目坐标：第7套第4题，第3节 地球的历史 P14。', '基础', 75, 'senior_geo_c4_i11', 'art_hubei_hg_v1_geo_p07_q04', 'art_hubei_hg_v1', '9277fc497672214cf60405b21b4888a0da0a82466246a380ac47b2ed425411e9'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_e982e880106e7c9a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9277fc497672214cf60405b21b4888a0da0a82466246a380ac47b2ed425411e9' AND item_id<>'art_hubei_hg_v1_geo_p07_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q04_r2', 'geo', '地理要素与采分默写', '拓展 地质年代的判断方法 · 要点2', '岩层抬升和倾斜可能改变原来层序的空间________。', '岩层抬升和倾斜可能改变原来层序的空间位置。', '题目坐标：第7套第4题，第3节 地球的历史 P14。', '基础', 75, 'senior_geo_c4_i11', 'art_hubei_hg_v1_geo_p07_q04', 'art_hubei_hg_v1', 'ea94f8e551cc6cdcb85cc48d349bff450eb6932f421f6ea4906bbaaddab4a68e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c4_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_e982e880106e7c9a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ea94f8e551cc6cdcb85cc48d349bff450eb6932f421f6ea4906bbaaddab4a68e' AND item_id<>'art_hubei_hg_v1_geo_p07_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q04_svg', 'senior', 'geo', 'senior_geo_c4_i11', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">识别化石组合</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">结合层序与接触关系</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">建立相对年代对比</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q05', 'senior', 'geo', 'senior_geo_c16_i4', '基础', '选择', '大别山南麓某剖面中，两层有可对比化石的沉积岩之间出现侵蚀间断面。上层岩体较平缓、下层倾斜。附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开。
侵蚀间断面形成的一种最可能先后过程是？', '["A. 上层沉积在先，下层随后从天而降将其抬高","B. 地表从未侵蚀，因两层色泽不同才有面","C. 两层同一刻绕同一轴等量转动","D. 下层沉积后受挤压或倾斜，再暴露侵蚀，后来覆盖较平缓沉积"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：大别山南麓某剖面中，两层有可对比化石的沉积岩之间出现侵蚀间断面。上层岩体较平缓、下层倾斜。附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开。
侵蚀间断面形成的一种最可能先后过程是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
下层变形倾斜 → 出露时期受到剥蚀 → 环境变化后上层覆盖。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。倾斜下层与平缓上层接触且有侵蚀面，表示中间经历了构造和剥蚀过程。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜与下层受侵蚀、上层覆盖顺序不合。
B项｜尺度错判｜材料明确界面存在侵蚀证据。
C项｜条件忽略｜难以解释下陡上缓和侵蚀间断。
D项｜正确依据｜倾斜下层与平缓上层接触且有侵蚀面，表示中间经历了构造和剥蚀过程。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第1节 塑造地表形态的力量 · P18 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节塑造地表形态的力量】拓展1 内力作用与地表形态」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。倾斜下层与平缓上层接触且有侵蚀面，表示中间经历了构造和剥蚀过程。
岩层沉积中断与被剥蚀可形成不________接触。｜参考：整合
剖面地层序列常包含内力变形和外力________两个阶段。｜参考：侵蚀

【相关知识点】
专题16 地表形态的塑造 · 【第一节塑造地表形态的力量】拓展1 内力作用与地表形态。复盘可沿「下层变形倾斜」回到题干，比对其是否支持「环境变化后上层覆盖」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_62a00a6ca94f7f48', '大别山南麓某剖面中两层有可对比化石的沉积岩之间出现侵蚀间断面上层岩体较平缓下层倾斜附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开侵蚀间断面形成的一种最可能先后过程是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_62a00a6ca94f7f48' AND q_id<>'art_hubei_hg_v1_geo_p07_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q05_r1', 'geo', '地理要素与采分默写', '拓展1 内力作用与地表形态 · 要点1', '岩层沉积中断与被剥蚀可形成不________接触。', '岩层沉积中断与被剥蚀可形成不整合接触。', '题目坐标：第7套第5题，第1节 塑造地表形态的力量 P18。', '基础', 75, 'senior_geo_c16_i4', 'art_hubei_hg_v1_geo_p07_q05', 'art_hubei_hg_v1', '85861ea8d840e9ee7ddb78745df302e89db203d6fc8315c4f524e4a1f867a016'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_62a00a6ca94f7f48')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='85861ea8d840e9ee7ddb78745df302e89db203d6fc8315c4f524e4a1f867a016' AND item_id<>'art_hubei_hg_v1_geo_p07_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q05_r2', 'geo', '地理要素与采分默写', '拓展1 内力作用与地表形态 · 要点2', '剖面地层序列常包含内力变形和外力________两个阶段。', '剖面地层序列常包含内力变形和外力侵蚀两个阶段。', '题目坐标：第7套第5题，第1节 塑造地表形态的力量 P18。', '基础', 75, 'senior_geo_c16_i4', 'art_hubei_hg_v1_geo_p07_q05', 'art_hubei_hg_v1', 'de7c9613df253e9764b87b6de876b303b6fafe05c753fd6b9edd4648f8e45f39'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_62a00a6ca94f7f48')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='de7c9613df253e9764b87b6de876b303b6fafe05c753fd6b9edd4648f8e45f39' AND item_id<>'art_hubei_hg_v1_geo_p07_q05_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q05_svg', 'senior', 'geo', 'senior_geo_c16_i4', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第5题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">下层变形倾斜</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">出露时期受到剥蚀</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">环境变化后上层覆盖</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q05' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q05_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q06', 'senior', 'geo', 'senior_geo_c16_i13', '中等', '选择', '大别山南麓某剖面中，两层有可对比化石的沉积岩之间出现侵蚀间断面。上层岩体较平缓、下层倾斜。附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开。
另一处连续岩层被切断且错开，最支持什么构造判断？', '["A. 断层，岩层破裂且两侧相对位移","B. 平缓向斜，岩层仅弯曲而连续","C. 河漫滩，仅由洪水重复堆积","D. 背斜构造，无需任何褶曲证据"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地表形态的塑造」所考的过程或区域联系。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：大别山南麓某剖面中，两层有可对比化石的沉积岩之间出现侵蚀间断面。上层岩体较平缓、下层倾斜。附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开。
另一处连续岩层被切断且错开，最支持什么构造判断？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
发现连续层位被切断 → 对应同层位错开 → 判定存在岩层断裂位移。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。相同岩层发生错开是识别断层区别于无明显位移裂隙的关键证据。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜相同岩层发生错开是识别断层区别于无明显位移裂隙的关键证据。
B项｜因果倒置｜材料明确有切断错位。
C项｜尺度错判｜地表堆积表面不能解释岩层结构被切断。
D项｜条件忽略｜题中具断裂位移证据。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第2节 构造地貌的形成 · P26 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节构造地貌的形成】D图表研读地质f面图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。相同岩层发生错开是识别断层区别于无明显位移裂隙的关键证据。
识别断层的关键是断裂及相对________。｜参考：位移
裂隙若只有张开而无明显剪切错位，不能简单判成________。｜参考：断层

【相关知识点】
专题16 地表形态的塑造 · 【第二节构造地貌的形成】D图表研读地质f面图的判读。复盘可沿「发现连续层位被切断」回到题干，比对其是否支持「判定存在岩层断裂位移」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_84da30898407a237', '大别山南麓某剖面中两层有可对比化石的沉积岩之间出现侵蚀间断面上层岩体较平缓下层倾斜附近另一处剖面发现连续岩层被一道界线切断且相同层位明显错开另一处连续岩层被切断且错开最支持什么构造判断'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_84da30898407a237' AND q_id<>'art_hubei_hg_v1_geo_p07_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q06_r1', 'geo', '地理要素与采分默写', 'D图表研读地质f面图的判读 · 要点1', '识别断层的关键是断裂及相对________。', '识别断层的关键是断裂及相对位移。', '题目坐标：第7套第6题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i13', 'art_hubei_hg_v1_geo_p07_q06', 'art_hubei_hg_v1', '301264cdb65f0ad41e7aae71e1f4d381fa7dfe61f9bbf87e07705d27326bdedb'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_84da30898407a237')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='301264cdb65f0ad41e7aae71e1f4d381fa7dfe61f9bbf87e07705d27326bdedb' AND item_id<>'art_hubei_hg_v1_geo_p07_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q06_r2', 'geo', '地理要素与采分默写', 'D图表研读地质f面图的判读 · 要点2', '裂隙若只有张开而无明显剪切错位，不能简单判成________。', '裂隙若只有张开而无明显剪切错位，不能简单判成断层。', '题目坐标：第7套第6题，第2节 构造地貌的形成 P26。', '基础', 75, 'senior_geo_c16_i13', 'art_hubei_hg_v1_geo_p07_q06', 'art_hubei_hg_v1', '4445f42f9c3567e7c5b189e1b145635905d16dc545e70296d81fd430f11164e5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_84da30898407a237')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4445f42f9c3567e7c5b189e1b145635905d16dc545e70296d81fd430f11164e5' AND item_id<>'art_hubei_hg_v1_geo_p07_q06_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q06_svg', 'senior', 'geo', 'senior_geo_c16_i13', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第6题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">发现连续层位被切断</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">对应同层位错开</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">判定存在岩层断裂位移</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q06' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q06_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q07', 'senior', 'geo', 'senior_geo_c17_i8', '基础', '选择', '某观测站在我国东部内陆平原。1月多次吹偏北风，天晴干冷；7月多吹偏南风，降水过程明显增多。沿同一偏南气流向北的路径，东部海岸至内陆平均水汽输送总体衰减；山地迎风坡又有局部增雨。
冬季与夏季风向出现显著转换，主要背景是什么？', '["A. 地球停止自转造成南北风交替","B. 海陆热力性质不同，季节变换引起海陆热压差反转和季风","C. 每个观测日必有同一锋面通过","D. 夏冬全球地面气压都恒定"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「大气的运动」所考的过程或区域联系。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：某观测站在我国东部内陆平原。1月多次吹偏北风，天晴干冷；7月多吹偏南风，降水过程明显增多。沿同一偏南气流向北的路径，东部海岸至内陆平均水汽输送总体衰减；山地迎风坡又有局部增雨。
冬季与夏季风向出现显著转换，主要背景是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
海陆热容量有别 → 季节海陆冷热对比变换 → 地表风向季节性转变。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。冬陆冷常出流，夏陆热易吸引海洋低层暖湿气流。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜地球自转既未停止，也不是该季节尺度最主要原因。
B项｜正确依据｜冬陆冷常出流，夏陆热易吸引海洋低层暖湿气流。
C项｜尺度错判｜季风为季节转换的平均风向，和单次过程层次不同。
D项｜条件忽略｜季节加热差使区域压力场改变。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第2节 气压带和风带 · P48 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节气压带和风带】拓展 季风环流」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。冬陆冷常出流，夏陆热易吸引海洋低层暖湿气流。
东亚季风成因的重要背景是海陆________差异。｜参考：热力性质
季风是盛行风的________变化，与一个暴雨日的风向不同。｜参考：季节性

【相关知识点】
专题17 大气的运动 · 【第二节气压带和风带】拓展 季风环流。复盘可沿「海陆热容量有别」回到题干，比对其是否支持「地表风向季节性转变」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_a088853204146cbe', '某观测站在我国东部内陆平原#月多次吹偏北风天晴干冷#月多吹偏南风降水过程明显增多沿同一偏南气流向北的路径东部海岸至内陆平均水汽输送总体衰减山地迎风坡又有局部增雨冬季与夏季风向出现显著转换主要背景是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a088853204146cbe' AND q_id<>'art_hubei_hg_v1_geo_p07_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q07_r1', 'geo', '地理要素与采分默写', '拓展 季风环流 · 要点1', '东亚季风成因的重要背景是海陆________差异。', '东亚季风成因的重要背景是海陆热力性质差异。', '题目坐标：第7套第7题，第2节 气压带和风带 P48。', '基础', 75, 'senior_geo_c17_i8', 'art_hubei_hg_v1_geo_p07_q07', 'art_hubei_hg_v1', 'f6a2c7ee5532fdfe7e5821ec6f97dde7a9107ffa83fb1f59653aa7f4d908ca0f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_a088853204146cbe')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f6a2c7ee5532fdfe7e5821ec6f97dde7a9107ffa83fb1f59653aa7f4d908ca0f' AND item_id<>'art_hubei_hg_v1_geo_p07_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q07_r2', 'geo', '地理要素与采分默写', '拓展 季风环流 · 要点2', '季风是盛行风的________变化，与一个暴雨日的风向不同。', '季风是盛行风的季节性变化，与一个暴雨日的风向不同。', '题目坐标：第7套第7题，第2节 气压带和风带 P48。', '基础', 75, 'senior_geo_c17_i8', 'art_hubei_hg_v1_geo_p07_q07', 'art_hubei_hg_v1', '2c5d3531a4d40377952f703a80f1b99ad844ccd13c5639baafd9bd39bc716632'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_a088853204146cbe')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2c5d3531a4d40377952f703a80f1b99ad844ccd13c5639baafd9bd39bc716632' AND item_id<>'art_hubei_hg_v1_geo_p07_q07_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q07_svg', 'senior', 'geo', 'senior_geo_c17_i8', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第7题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">海陆热容量有别</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">季节海陆冷热对比变换</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">地表风向季节性转变</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q07' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q07_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q08', 'senior', 'geo', 'senior_geo_c17_i7', '基础', '选择', '某观测站在我国东部内陆平原。1月多次吹偏北风，天晴干冷；7月多吹偏南风，降水过程明显增多。沿同一偏南气流向北的路径，东部海岸至内陆平均水汽输送总体衰减；山地迎风坡又有局部增雨。
为什么7月受偏南风影响时水汽更充足？', '["A. 地面高压区普遍强烈上升主动供水","B. 完全由当地河流蒸发，无海洋贡献","C. 只由山地融雪产生","D. 低层气流由海上向陆，海上蒸发水汽随风输送"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「大气的运动」所考的过程或区域联系。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：某观测站在我国东部内陆平原。1月多次吹偏北风，天晴干冷；7月多吹偏南风，降水过程明显增多。沿同一偏南气流向北的路径，东部海岸至内陆平均水汽输送总体衰减；山地迎风坡又有局部增雨。
为什么7月受偏南风影响时水汽更充足？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
夏季海洋暖湿低层气流陆进 → 向东部陆地输送水汽 → 利于形成降水。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。偏南气流在题内来自海洋方向，能够输送水汽。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜高压中心常以下沉为主，和夏季水汽来源不符。
B项｜尺度错判｜题中指出水汽沿东部海岸到内陆递减，有外源输入。
C项｜条件忽略｜夏季站点大气水汽来源不能用山地融雪一项解释。
D项｜正确依据｜偏南气流在题内来自海洋方向，能够输送水汽。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第2节 气压带和风带 · P48 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节气压带和风带】知识2 海陆分布对气压带和风带的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。偏南气流在题内来自海洋方向，能够输送水汽。
夏季海上湿空气带来的水分通过________输送进入大陆。｜参考：水汽平流
季风降雨必须同时考虑水汽来源和空气________条件。｜参考：抬升

【相关知识点】
专题17 大气的运动 · 【第二节气压带和风带】知识2 海陆分布对气压带和风带的影响。复盘可沿「夏季海洋暖湿低层气流陆进」回到题干，比对其是否支持「利于形成降水」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_9c41b7beb4244e12', '某观测站在我国东部内陆平原#月多次吹偏北风天晴干冷#月多吹偏南风降水过程明显增多沿同一偏南气流向北的路径东部海岸至内陆平均水汽输送总体衰减山地迎风坡又有局部增雨为什么#月受偏南风影响时水汽更充足'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_9c41b7beb4244e12' AND q_id<>'art_hubei_hg_v1_geo_p07_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q08_r1', 'geo', '地理要素与采分默写', '知识2 海陆分布对气压带和风带的影响 · 要点1', '夏季海上湿空气带来的水分通过________输送进入大陆。', '夏季海上湿空气带来的水分通过水汽平流输送进入大陆。', '题目坐标：第7套第8题，第2节 气压带和风带 P48。', '基础', 75, 'senior_geo_c17_i7', 'art_hubei_hg_v1_geo_p07_q08', 'art_hubei_hg_v1', '872f80cb86c8cba4d75922f5a1708a64c55f464fa1467262f45bd72e213e3b89'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9c41b7beb4244e12')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='872f80cb86c8cba4d75922f5a1708a64c55f464fa1467262f45bd72e213e3b89' AND item_id<>'art_hubei_hg_v1_geo_p07_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q08_r2', 'geo', '地理要素与采分默写', '知识2 海陆分布对气压带和风带的影响 · 要点2', '季风降雨必须同时考虑水汽来源和空气________条件。', '季风降雨必须同时考虑水汽来源和空气抬升条件。', '题目坐标：第7套第8题，第2节 气压带和风带 P48。', '基础', 75, 'senior_geo_c17_i7', 'art_hubei_hg_v1_geo_p07_q08', 'art_hubei_hg_v1', 'a7cac873eb2f9001a91666b9b914a0de1835b3c09a0e99d637a09833031e2365'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i7' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9c41b7beb4244e12')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a7cac873eb2f9001a91666b9b914a0de1835b3c09a0e99d637a09833031e2365' AND item_id<>'art_hubei_hg_v1_geo_p07_q08_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q08_svg', 'senior', 'geo', 'senior_geo_c17_i7', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第8题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">夏季海洋暖湿低层气流</text><text x="36" y="131">陆进</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">向东部陆地输送水汽</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">利于形成降水</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q08' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q08_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q09', 'senior', 'geo', 'senior_geo_c17_i10', '中等', '选择', '某观测站在我国东部内陆平原。1月多次吹偏北风，天晴干冷；7月多吹偏南风，降水过程明显增多。沿同一偏南气流向北的路径，东部海岸至内陆平均水汽输送总体衰减；山地迎风坡又有局部增雨。
对沿海至内陆总体递减而山地局部增加的解释是？', '["A. 水汽输送距离造成总体衰减，地形抬升可使迎风坡局部增雨","B. 整个内陆任何高度必然降水最多","C. 山地形成降水完全无需水汽","D. 与海洋远近完全无关，只有纬度控制"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「大气的运动」所考的过程或区域联系。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：某观测站在我国东部内陆平原。1月多次吹偏北风，天晴干冷；7月多吹偏南风，降水过程明显增多。沿同一偏南气流向北的路径，东部海岸至内陆平均水汽输送总体衰减；山地迎风坡又有局部增雨。
对沿海至内陆总体递减而山地局部增加的解释是？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
海洋水汽向内陆输送衰减 → 入山受地形抬升 → 山地迎风坡出现局地增雨。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。同一时段需要区分大尺度水汽供应与局地地形调节。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜同一时段需要区分大尺度水汽供应与局地地形调节。
B项｜因果倒置｜观测只有迎风山地局部转高。
C项｜尺度错判｜抬升需含水汽空气才可形成降水。
D项｜条件忽略｜题内给出了沿流路水汽变化。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第3节 气压带和风带对气候的影响 · P54 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节气压带和风带对气候的影响】知识1 气压带和风带对气候的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。同一时段需要区分大尺度水汽供应与局地地形调节。
地形雨多见于含水汽空气被强迫抬升的________坡。｜参考：迎风
总体海陆梯度与局地地形差异可同时控制________分布。｜参考：降水

【相关知识点】
专题17 大气的运动 · 【第三节气压带和风带对气候的影响】知识1 气压带和风带对气候的影响。复盘可沿「海洋水汽向内陆输送衰减」回到题干，比对其是否支持「山地迎风坡出现局地增雨」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_6858c3302412be52', '某观测站在我国东部内陆平原#月多次吹偏北风天晴干冷#月多吹偏南风降水过程明显增多沿同一偏南气流向北的路径东部海岸至内陆平均水汽输送总体衰减山地迎风坡又有局部增雨对沿海至内陆总体递减而山地局部增加的解释是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_6858c3302412be52' AND q_id<>'art_hubei_hg_v1_geo_p07_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q09_r1', 'geo', '地理要素与采分默写', '知识1 气压带和风带对气候的影响 · 要点1', '地形雨多见于含水汽空气被强迫抬升的________坡。', '地形雨多见于含水汽空气被强迫抬升的迎风坡。', '题目坐标：第7套第9题，第3节 气压带和风带对气候的影响 P54。', '基础', 75, 'senior_geo_c17_i10', 'art_hubei_hg_v1_geo_p07_q09', 'art_hubei_hg_v1', '6a2d37a14a98e31e8c133050f33f2b718cdc39a93b7fc50d0c9f59b0f88079d0'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_6858c3302412be52')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='6a2d37a14a98e31e8c133050f33f2b718cdc39a93b7fc50d0c9f59b0f88079d0' AND item_id<>'art_hubei_hg_v1_geo_p07_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q09_r2', 'geo', '地理要素与采分默写', '知识1 气压带和风带对气候的影响 · 要点2', '总体海陆梯度与局地地形差异可同时控制________分布。', '总体海陆梯度与局地地形差异可同时控制降水分布。', '题目坐标：第7套第9题，第3节 气压带和风带对气候的影响 P54。', '基础', 75, 'senior_geo_c17_i10', 'art_hubei_hg_v1_geo_p07_q09', 'art_hubei_hg_v1', 'ecff1f876d787662ca093a86a2308a62d8ccc83b7163ca18fcb4b1c6899d19f4'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_6858c3302412be52')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ecff1f876d787662ca093a86a2308a62d8ccc83b7163ca18fcb4b1c6899d19f4' AND item_id<>'art_hubei_hg_v1_geo_p07_q09_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q09_svg', 'senior', 'geo', 'senior_geo_c17_i10', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第9题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">海洋水汽向内陆输送衰</text><text x="36" y="131">减</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">入山受地形抬升</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">山地迎风坡出现局地增</text><text x="418" y="131">雨</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q09' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q09_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q10', 'senior', 'geo', 'senior_geo_c27_i10', '基础', '选择', '一省以三城工业链试点低碳合作。甲城风电占比高且常有消纳不足，乙城钢铁园用电峰值高，丙城有较成熟的储能和再生金属技术。三地计划联网共享监测标准和阶段绩效，项目成本和跨区输电损耗仍需核算。
制度安排中合作最能直接弥补哪种不足？', '["A. 三个城市从此气候完全一致","B. 资源与技术在空间上不均，区域互补可增强低碳技术和供能的可及性","C. 保证所有投资无成本无损耗","D. 只要合作就不再需要共同监测"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「保障国家安全的资源、环境战略与行动」所考的过程或区域联系。 采取资源与环境战略时，同时考虑近期可实施性和长期恢复。措施宜明确空间单元及其管理对象，避免仅用不具操作对象的泛化口号。

【图文信息解码（审题破局点）】
材料与设问：一省以三城工业链试点低碳合作。甲城风电占比高且常有消纳不足，乙城钢铁园用电峰值高，丙城有较成熟的储能和再生金属技术。三地计划联网共享监测标准和阶段绩效，项目成本和跨区输电损耗仍需核算。
制度安排中合作最能直接弥补哪种不足？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
识别风电、需求及技术空间错位 → 联网并共享技术 → 发挥互补和治理协同。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。不同地有能源、需求、技术优势，联动减少各自独立配置不足。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜政策不改变各城市自然气候差异。
B项｜正确依据｜不同地有能源、需求、技术优势，联动减少各自独立配置不足。
C项｜尺度错判｜材料明确成本和输电损耗须核算。
D项｜条件忽略｜没有监测就难比较绩效和辨识转移。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第4章 保障国家安全的资源、环境战略与行动 · 第3节 国际合作 · P107 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节国际合作】知识1 国际合作的必要性和途径」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。不同地有能源、需求、技术优势，联动减少各自独立配置不足。
跨区域合作可发挥资源、市场和技术的________。｜参考：互补性
为了评价各地共同绩效，应建立统一的________口径。｜参考：监测核算

【相关知识点】
专题27 保障国家安全的资源、环境战略与行动 · 【第三节国际合作】知识1 国际合作的必要性和途径。复盘可沿「识别风电、需求及技术空间错位」回到题干，比对其是否支持「发挥互补和治理协同」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_95b4a2a26465d2fa', '一省以三城工业链试点低碳合作甲城风电占比高且常有消纳不足乙城钢铁园用电峰值高丙城有较成熟的储能和再生金属技术三地计划联网共享监测标准和阶段绩效项目成本和跨区输电损耗仍需核算制度安排中合作最能直接弥补哪种不足'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_95b4a2a26465d2fa' AND q_id<>'art_hubei_hg_v1_geo_p07_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q10_r1', 'geo', '地理要素与采分默写', '知识1 国际合作的必要性和途径 · 要点1', '跨区域合作可发挥资源、市场和技术的________。', '跨区域合作可发挥资源、市场和技术的互补性。', '题目坐标：第7套第10题，第3节 国际合作 P107。', '基础', 75, 'senior_geo_c27_i10', 'art_hubei_hg_v1_geo_p07_q10', 'art_hubei_hg_v1', '05866c29e3497f53d25a6218035361a94ad079e6911ce03bce43e832e41003a5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_95b4a2a26465d2fa')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='05866c29e3497f53d25a6218035361a94ad079e6911ce03bce43e832e41003a5' AND item_id<>'art_hubei_hg_v1_geo_p07_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q10_r2', 'geo', '地理要素与采分默写', '知识1 国际合作的必要性和途径 · 要点2', '为了评价各地共同绩效，应建立统一的________口径。', '为了评价各地共同绩效，应建立统一的监测核算口径。', '题目坐标：第7套第10题，第3节 国际合作 P107。', '基础', 75, 'senior_geo_c27_i10', 'art_hubei_hg_v1_geo_p07_q10', 'art_hubei_hg_v1', '2a0f5ac217bb3787cdf422ffde6c83851306878de4e8a35dd20fb61152a0781c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_95b4a2a26465d2fa')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2a0f5ac217bb3787cdf422ffde6c83851306878de4e8a35dd20fb61152a0781c' AND item_id<>'art_hubei_hg_v1_geo_p07_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q11', 'senior', 'geo', 'senior_geo_c14_i10', '基础', '选择', '一省以三城工业链试点低碳合作。甲城风电占比高且常有消纳不足，乙城钢铁园用电峰值高，丙城有较成熟的储能和再生金属技术。三地计划联网共享监测标准和阶段绩效，项目成本和跨区输电损耗仍需核算。
结合丙城技术，哪项安排最符合减资源投入的循环经济机理？', '["A. 只把含金属废物从乙城运到丙城堆放","B. 让再生金属质量完全不检测","C. 以回收金属替代部分矿石作为冶炼原料","D. 增加废物焚烧量而关闭分类设施"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境与发展」所考的过程或区域联系。 分析人地关系关注资源利用强度、环境承载能力及反馈。措施要说明对象、作用方式与预期效果，并将局地改进与区域发展目标相联系。

【图文信息解码（审题破局点）】
材料与设问：一省以三城工业链试点低碳合作。甲城风电占比高且常有消纳不足，乙城钢铁园用电峰值高，丙城有较成熟的储能和再生金属技术。三地计划联网共享监测标准和阶段绩效，项目成本和跨区输电损耗仍需核算。
结合丙城技术，哪项安排最符合减资源投入的循环经济机理？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
分类回收废金属 → 再生成合格投入品 → 减少开采和不可利用固废。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。再生金属回用降低对原生矿并减少可利用废弃物。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜没有形成资源回用。
B项｜尺度错判｜仍需满足产品质量和工艺要求。
C项｜正确依据｜再生金属回用降低对原生矿并减少可利用废弃物。
D项｜条件忽略｜忽视金属循环回收路径。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第5章 环境与发展 · 第2节 走向人地协调——可持续发展 · P101 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节走向人地协调——可持续发展】图表研读循环经济关联图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。再生金属回用降低对原生矿并减少可利用废弃物。
工业循环经济的典型环节是废料的________回用。｜参考：资源化
在判断是否减资源消耗时，应检查是否有再生品对________原料的替代。｜参考：原生

【相关知识点】
专题14 环境与发展 · 【第二节走向人地协调——可持续发展】图表研读循环经济关联图的判读。复盘可沿「分类回收废金属」回到题干，比对其是否支持「减少开采和不可利用固废」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_e2e89913f6aaa1cf', '一省以三城工业链试点低碳合作甲城风电占比高且常有消纳不足乙城钢铁园用电峰值高丙城有较成熟的储能和再生金属技术三地计划联网共享监测标准和阶段绩效项目成本和跨区输电损耗仍需核算结合丙城技术哪项安排最符合减资源投入的循环经济机理'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e2e89913f6aaa1cf' AND q_id<>'art_hubei_hg_v1_geo_p07_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q11_r1', 'geo', '地理要素与采分默写', '图表研读循环经济关联图的判读 · 要点1', '工业循环经济的典型环节是废料的________回用。', '工业循环经济的典型环节是废料的资源化回用。', '题目坐标：第7套第11题，第2节 走向人地协调——可持续发展 P101。', '基础', 75, 'senior_geo_c14_i10', 'art_hubei_hg_v1_geo_p07_q11', 'art_hubei_hg_v1', '87da15e3a75ada56ef3748ccbb2db0217ac3f9141c089ea527e75e55d169d4bc'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_e2e89913f6aaa1cf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='87da15e3a75ada56ef3748ccbb2db0217ac3f9141c089ea527e75e55d169d4bc' AND item_id<>'art_hubei_hg_v1_geo_p07_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q11_r2', 'geo', '地理要素与采分默写', '图表研读循环经济关联图的判读 · 要点2', '在判断是否减资源消耗时，应检查是否有再生品对________原料的替代。', '在判断是否减资源消耗时，应检查是否有再生品对原生原料的替代。', '题目坐标：第7套第11题，第2节 走向人地协调——可持续发展 P101。', '基础', 75, 'senior_geo_c14_i10', 'art_hubei_hg_v1_geo_p07_q11', 'art_hubei_hg_v1', '58a77561ced68465042adf9d473da244aad3643178fdb8d677ac4a20660d01c8'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_e2e89913f6aaa1cf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='58a77561ced68465042adf9d473da244aad3643178fdb8d677ac4a20660d01c8' AND item_id<>'art_hubei_hg_v1_geo_p07_q11_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q12', 'senior', 'geo', 'senior_geo_c25_i10', '中等', '选择', '一省以三城工业链试点低碳合作。甲城风电占比高且常有消纳不足，乙城钢铁园用电峰值高，丙城有较成熟的储能和再生金属技术。三地计划联网共享监测标准和阶段绩效，项目成本和跨区输电损耗仍需核算。
判断甲城富余风电实际上是否能替代乙城化石电力，最必要的数据是什么？', '["A. 跨城输配能力和实际输电时段与乙城负荷的匹配","B. 甲城郊县的总行政面积","C. 乙城企业数量而不问各企业用电曲线","D. 只确认甲城风电装机，不查消纳与传输"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：一省以三城工业链试点低碳合作。甲城风电占比高且常有消纳不足，乙城钢铁园用电峰值高，丙城有较成熟的储能和再生金属技术。三地计划联网共享监测标准和阶段绩效，项目成本和跨区输电损耗仍需核算。
判断甲城富余风电实际上是否能替代乙城化石电力，最必要的数据是什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
核对风电时段与电网投送能力 → 匹配乙城负荷曲线 → 估算真实化石发电替代。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。只有网络可送达且时段对得上，富余风电才能增加乙地真实替代量。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜只有网络可送达且时段对得上，富余风电才能增加乙地真实替代量。
B项｜因果倒置｜面积不能给出电量供需关系。
C项｜尺度错判｜数量不能反映不同时段负荷。
D项｜条件忽略｜装机不等于可供并运达的电量。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第2节 中国的能源安全 · P29 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节中国的能源安全】拓展2 我国新能源开发及能源安全保障」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。只有网络可送达且时段对得上，富余风电才能增加乙地真实替代量。
能源代替量需以实际电量和________时段匹配测算。｜参考：供需
高风电装机并不自动等于高________量。｜参考：消纳

【相关知识点】
专题25 资源安全与国家安全 · 【第二节中国的能源安全】拓展2 我国新能源开发及能源安全保障。复盘可沿「核对风电时段与电网投送能力」回到题干，比对其是否支持「估算真实化石发电替代」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_62ea73a631c6f93a', '一省以三城工业链试点低碳合作甲城风电占比高且常有消纳不足乙城钢铁园用电峰值高丙城有较成熟的储能和再生金属技术三地计划联网共享监测标准和阶段绩效项目成本和跨区输电损耗仍需核算判断甲城富余风电实际上是否能替代乙城化石电力最必要的数据是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_62ea73a631c6f93a' AND q_id<>'art_hubei_hg_v1_geo_p07_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q12_r1', 'geo', '地理要素与采分默写', '拓展2 我国新能源开发及能源安全保障 · 要点1', '能源代替量需以实际电量和________时段匹配测算。', '能源代替量需以实际电量和供需时段匹配测算。', '题目坐标：第7套第12题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i10', 'art_hubei_hg_v1_geo_p07_q12', 'art_hubei_hg_v1', '8d149a2e95a7b0a80ced2e1680ff75802ef0951b2e208159863899acd6a2ef2b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_62ea73a631c6f93a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8d149a2e95a7b0a80ced2e1680ff75802ef0951b2e208159863899acd6a2ef2b' AND item_id<>'art_hubei_hg_v1_geo_p07_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q12_r2', 'geo', '地理要素与采分默写', '拓展2 我国新能源开发及能源安全保障 · 要点2', '高风电装机并不自动等于高________量。', '高风电装机并不自动等于高消纳量。', '题目坐标：第7套第12题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i10', 'art_hubei_hg_v1_geo_p07_q12', 'art_hubei_hg_v1', 'f926af02be0770119beca45d6b978b868778f5ea8c619400ba73fcf82fce6a15'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_62ea73a631c6f93a')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f926af02be0770119beca45d6b978b868778f5ea8c619400ba73fcf82fce6a15' AND item_id<>'art_hubei_hg_v1_geo_p07_q12_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q13', 'senior', 'geo', 'senior_geo_c21_i10', '基础', '选择', '鄂西某旧矿城的主井接近枯竭，失去就业岗位。工业遗址有文化价值但部分地块存在污染与沉陷。周边已出现面向矿山装备维护和地质灾害监测的中小企业，矿区附近城镇有职业学校。
转型起步时哪项路径最贴合禀赋并能降低单一依赖？', '["A. 全面恢复无资源储量保障的原有采掘规模","B. 以职业教育支持监测、修复与装备维护转型，分区保护利用遗址","C. 直接将污染沉陷地块全部开放给游客","D. 取消技能培训并要求所有岗位外迁"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源、环境与区域发展」所考的过程或区域联系。 资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。

【图文信息解码（审题破局点）】
材料与设问：鄂西某旧矿城的主井接近枯竭，失去就业岗位。工业遗址有文化价值但部分地块存在污染与沉陷。周边已出现面向矿山装备维护和地质灾害监测的中小企业，矿区附近城镇有职业学校。
转型起步时哪项路径最贴合禀赋并能降低单一依赖？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
识别资源枯竭和存留技能 → 将本地劳动力及装备运用到新职能 → 发展多路径产业。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。利用既有人员技能、配套企业与文化资产，同时降低矿产主业依赖。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜矿井接近枯竭，难持续。
B项｜正确依据｜利用既有人员技能、配套企业与文化资产，同时降低矿产主业依赖。
C项｜尺度错判｜地质和污染风险未排除。
D项｜条件忽略｜无法吸纳失业人员或形成新产业。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第2章 资源、环境与区域发展 · 第3节 资源枯竭型城市的转型发展 · P31 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节资源枯竭型城市的转型发展】知识1 资源枯竭型城市及其转型」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。利用既有人员技能、配套企业与文化资产，同时降低矿产主业依赖。
矿城转型要降低对单一________产业的依赖。｜参考：采掘
对工业遗址开发利用，需先评估污染和________风险。｜参考：沉陷

【相关知识点】
专题21 资源、环境与区域发展 · 【第三节资源枯竭型城市的转型发展】知识1 资源枯竭型城市及其转型。复盘可沿「识别资源枯竭和存留技能」回到题干，比对其是否支持「发展多路径产业」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_8839cdfc10987ddc', '鄂西某旧矿城的主井接近枯竭失去就业岗位工业遗址有文化价值但部分地块存在污染与沉陷周边已出现面向矿山装备维护和地质灾害监测的中小企业矿区附近城镇有职业学校转型起步时哪项路径最贴合禀赋并能降低单一依赖'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_8839cdfc10987ddc' AND q_id<>'art_hubei_hg_v1_geo_p07_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q13_r1', 'geo', '地理要素与采分默写', '知识1 资源枯竭型城市及其转型 · 要点1', '矿城转型要降低对单一________产业的依赖。', '矿城转型要降低对单一采掘产业的依赖。', '题目坐标：第7套第13题，第3节 资源枯竭型城市的转型发展 P31。', '基础', 75, 'senior_geo_c21_i10', 'art_hubei_hg_v1_geo_p07_q13', 'art_hubei_hg_v1', 'd2cba51239268d06ee82c41eaabd259101d4ef6d78bdc234bb08a49c3d5603c0'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_8839cdfc10987ddc')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='d2cba51239268d06ee82c41eaabd259101d4ef6d78bdc234bb08a49c3d5603c0' AND item_id<>'art_hubei_hg_v1_geo_p07_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q13_r2', 'geo', '地理要素与采分默写', '知识1 资源枯竭型城市及其转型 · 要点2', '对工业遗址开发利用，需先评估污染和________风险。', '对工业遗址开发利用，需先评估污染和沉陷风险。', '题目坐标：第7套第13题，第3节 资源枯竭型城市的转型发展 P31。', '基础', 75, 'senior_geo_c21_i10', 'art_hubei_hg_v1_geo_p07_q13', 'art_hubei_hg_v1', '5bdf1fc4f2175f1bb891dbdabfdf475e82837e9c3b89a9386a2b33477676653a'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c21_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_8839cdfc10987ddc')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='5bdf1fc4f2175f1bb891dbdabfdf475e82837e9c3b89a9386a2b33477676653a' AND item_id<>'art_hubei_hg_v1_geo_p07_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q14', 'senior', 'geo', 'senior_geo_c26_i10', '基础', '选择', '鄂西某旧矿城的主井接近枯竭，失去就业岗位。工业遗址有文化价值但部分地块存在污染与沉陷。周边已出现面向矿山装备维护和地质灾害监测的中小企业，矿区附近城镇有职业学校。
处置存在沉陷和污染的矿地，哪项先后更合理？', '["A. 先规模建设住房，之后再判断风险","B. 只增种植被而不调查地面塌陷","C. 风险调查与分区，再工程治理及复测，最后按等级安排利用","D. 更换行政区名即可消除风险"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：鄂西某旧矿城的主井接近枯竭，失去就业岗位。工业遗址有文化价值但部分地块存在污染与沉陷。周边已出现面向矿山装备维护和地质灾害监测的中小企业，矿区附近城镇有职业学校。
处置存在沉陷和污染的矿地，哪项先后更合理？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
监测划定风险区 → 分区修复和工程治理 → 按治理后的风险等级合理开发。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。先识别污染和地面安全类别，修复后才能确定用途。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜把人员置于安全不明的地块。
B项｜尺度错判｜生态措施不能替代必要地质排查。
C项｜正确依据｜先识别污染和地面安全类别，修复后才能确定用途。
D项｜条件忽略｜名称不能改变污染或结构稳定性。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第3节 生态保护与国家安全 · P73 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节生态保护与国家安全】知识2 实施生态修复」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。先识别污染和地面安全类别，修复后才能确定用途。
工业棕地再利用前须进行污染调查和风险________。｜参考：评估
存在沉陷与污染时要把生态手段和________措施结合。｜参考：工程

【相关知识点】
专题26 环境安全与国家安全 · 【第三节生态保护与国家安全】知识2 实施生态修复。复盘可沿「监测划定风险区」回到题干，比对其是否支持「按治理后的风险等级合理开发」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_9838e0d0b5faf2b8', '鄂西某旧矿城的主井接近枯竭失去就业岗位工业遗址有文化价值但部分地块存在污染与沉陷周边已出现面向矿山装备维护和地质灾害监测的中小企业矿区附近城镇有职业学校处置存在沉陷和污染的矿地哪项先后更合理'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_9838e0d0b5faf2b8' AND q_id<>'art_hubei_hg_v1_geo_p07_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q14_r1', 'geo', '地理要素与采分默写', '知识2 实施生态修复 · 要点1', '工业棕地再利用前须进行污染调查和风险________。', '工业棕地再利用前须进行污染调查和风险评估。', '题目坐标：第7套第14题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i10', 'art_hubei_hg_v1_geo_p07_q14', 'art_hubei_hg_v1', 'f55e3f5263d3e059c493f8bba631caaf156be63c60de03623c4eb49d31473627'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9838e0d0b5faf2b8')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f55e3f5263d3e059c493f8bba631caaf156be63c60de03623c4eb49d31473627' AND item_id<>'art_hubei_hg_v1_geo_p07_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q14_r2', 'geo', '地理要素与采分默写', '知识2 实施生态修复 · 要点2', '存在沉陷与污染时要把生态手段和________措施结合。', '存在沉陷与污染时要把生态手段和工程措施结合。', '题目坐标：第7套第14题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i10', 'art_hubei_hg_v1_geo_p07_q14', 'art_hubei_hg_v1', 'cd4147dceee6f60cb14ec8db84eff15372131e30043f146c8ed0f423a9d8f33f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i10' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9838e0d0b5faf2b8')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='cd4147dceee6f60cb14ec8db84eff15372131e30043f146c8ed0f423a9d8f33f' AND item_id<>'art_hubei_hg_v1_geo_p07_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q15', 'senior', 'geo', 'senior_geo_c22_i6', '中等', '选择', '鄂西某旧矿城的主井接近枯竭，失去就业岗位。工业遗址有文化价值但部分地块存在污染与沉陷。周边已出现面向矿山装备维护和地质灾害监测的中小企业，矿区附近城镇有职业学校。
为何配置职业学校的培训课程对转型效果较重要？', '["A. 可以直接创造原矿储量","B. 可让所有就业岗位仍只需要采矿工种","C. 教育投资能消灭一切外部需求波动","D. 培养工艺维护与监测技能，缓解新产业岗位错配"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「城市、产业与区域发展」所考的过程或区域联系。 城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。

【图文信息解码（审题破局点）】
材料与设问：鄂西某旧矿城的主井接近枯竭，失去就业岗位。工业遗址有文化价值但部分地块存在污染与沉陷。周边已出现面向矿山装备维护和地质灾害监测的中小企业，矿区附近城镇有职业学校。
为何配置职业学校的培训课程对转型效果较重要？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
原行业岗位减少 → 培训调整人力技能结构 → 新产业更易吸纳原从业者。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。采掘岗位转型涉及部分技能迁移及新技能获取。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜教育不会增加矿产储量。
B项｜尺度错判｜转型需要技能多样化。
C项｜条件忽略｜培训提高适配性，与市场风险不是同一概念。
D项｜正确依据｜采掘岗位转型涉及部分技能迁移及新技能获取。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第3章 城市、产业与区域发展 · 第2节 地区产业结构变化 · P49 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节地区产业结构变化】知识2 产业结构的升级」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。采掘岗位转型涉及部分技能迁移及新技能获取。
产业转型会改变岗位的________需求。｜参考：技能
再就业培训能缓解劳动力市场的岗位________。｜参考：错配

【相关知识点】
专题22 城市、产业与区域发展 · 【第二节地区产业结构变化】知识2 产业结构的升级。复盘可沿「原行业岗位减少」回到题干，比对其是否支持「新产业更易吸纳原从业者」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_9ccaf6c38eb24c5b', '鄂西某旧矿城的主井接近枯竭失去就业岗位工业遗址有文化价值但部分地块存在污染与沉陷周边已出现面向矿山装备维护和地质灾害监测的中小企业矿区附近城镇有职业学校为何配置职业学校的培训课程对转型效果较重要'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_9ccaf6c38eb24c5b' AND q_id<>'art_hubei_hg_v1_geo_p07_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q15_r1', 'geo', '地理要素与采分默写', '知识2 产业结构的升级 · 要点1', '产业转型会改变岗位的________需求。', '产业转型会改变岗位的技能需求。', '题目坐标：第7套第15题，第2节 地区产业结构变化 P49。', '基础', 75, 'senior_geo_c22_i6', 'art_hubei_hg_v1_geo_p07_q15', 'art_hubei_hg_v1', '7423f1add9ea2daa81188db9d1b799015a7ba47e404725b1eabe35bb998a1e34'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9ccaf6c38eb24c5b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7423f1add9ea2daa81188db9d1b799015a7ba47e404725b1eabe35bb998a1e34' AND item_id<>'art_hubei_hg_v1_geo_p07_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q15_r2', 'geo', '地理要素与采分默写', '知识2 产业结构的升级 · 要点2', '再就业培训能缓解劳动力市场的岗位________。', '再就业培训能缓解劳动力市场的岗位错配。', '题目坐标：第7套第15题，第2节 地区产业结构变化 P49。', '基础', 75, 'senior_geo_c22_i6', 'art_hubei_hg_v1_geo_p07_q15', 'art_hubei_hg_v1', 'b8696d85e8e2e683d869074c087ebda4162b6c8cd5d5cfac9b7e02ba73d8ed12'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9ccaf6c38eb24c5b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b8696d85e8e2e683d869074c087ebda4162b6c8cd5d5cfac9b7e02ba73d8ed12' AND item_id<>'art_hubei_hg_v1_geo_p07_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q16', 'senior', 'geo', 'senior_geo_c16_i15', '中等', '解答', '河流入海处形成三角洲。上游建库后，研究者关注岸线进退。
教学模拟观测：河流入海口水面展宽，涨落潮往复，当入海输沙量下降时，部分泥滩岸线退缩，潮水可进入岸上低地。上游水库拦蓄来水和泥沙。
（1）说明三角洲位置、流水动力变化和沉积结果。（6分）
（2）解释来沙量下降如何影响岸线、低地和沉积平衡。（6分）
（3）提出监测、土地利用与上下游调度三项应对。（6分）', '[]', '（1）入海口水体展宽、流速下降使泥沙搬运能力减弱【2分】；河流带来的泥沙在河口附近沉积积累形成低平地貌【2分】；潮流与波浪塑造沉积体形态，沉积结果取决于河流泥沙和海洋动力共同作用【2分】
（2）水库滞留部分泥沙，输送至河口的沉积物供应下降【2分】；海洋侵蚀占优时岸线退缩并可能丧失滩涂【2分】；河口沉积缓冲减弱使低地受潮淹和盐水侵入风险增加【2分】
（3）结合潮位、输沙和遥感记录长期判读海岸进退【2分】；在有潮淹风险的低地区保留缓冲带，限制永久建设【2分】；在防洪和供水约束下研究输沙调度与河口生态补偿【2分】', '【区域定位与空间尺度】
河流入海处形成三角洲。上游建库后，研究者关注岸线进退。 区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。

【图文信息解码（审题破局点）】
材料与设问：河流入海处形成三角洲。上游建库后，研究者关注岸线进退。
教学模拟观测：河流入海口水面展宽，涨落潮往复，当入海输沙量下降时，部分泥滩岸线退缩，潮水可进入岸上低地。上游水库拦蓄来水和泥沙。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
河口展宽和流速下降使所带泥沙堆积 → 上游拦沙后入海泥沙补给减少，海洋侵蚀可能占优 → 岸线退缩，潮淹与盐水侵入威胁低地。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。河口展宽和流速下降使所带泥沙堆积 → 上游拦沙后入海泥沙补给减少，海洋侵蚀可能占优 → 岸线退缩，潮淹与盐水侵入威胁低地

【评分细则拆解与踩点诊断】
第1问【6分】 说明三角洲位置、流水动力变化和沉积结果。
河流入海口水面展宽 → 河口动力减弱 → 入海口水体展宽、流速下降使泥沙搬运能力减弱【2分】
三角洲 → 河口沉积地貌 → 河流带来的泥沙在河口附近沉积积累形成低平地貌【2分】
涨落潮往复 → 河海相互作用 → 潮流与波浪塑造沉积体形态，沉积结果取决于河流泥沙和海洋动力共同作用【2分】
第2问【6分】 解释来沙量下降如何影响岸线、低地和沉积平衡。
水库拦蓄来水和泥沙 → 入海输沙减少 → 水库滞留部分泥沙，输送至河口的沉积物供应下降【2分】
部分泥滩岸线退缩 → 侵蚀沉积失衡 → 海洋侵蚀占优时岸线退缩并可能丧失滩涂【2分】
潮水可进入岸上低地 → 海潮侵入风险 → 河口沉积缓冲减弱使低地受潮淹和盐水侵入风险增加【2分】
第3问【6分】 提出监测、土地利用与上下游调度三项应对。
岸线退缩 → 监测河口变化 → 结合潮位、输沙和遥感记录长期判读海岸进退【2分】
岸上低地 → 限制风险暴露 → 在有潮淹风险的低地区保留缓冲带，限制永久建设【2分】
上游水库 → 流域联调 → 在防洪和供水约束下研究输沙调度与河口生态补偿【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第2章 地表形态的塑造 · 第3节 河流地貌的发育 · P33 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节河流地貌的发育】知识2 冲积平原」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。河口展宽和流速下降使所带泥沙堆积 → 上游拦沙后入海泥沙补给减少，海洋侵蚀可能占优 → 岸线退缩，潮淹与盐水侵入威胁低地
第2问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
河流入海流速降低后，泥沙可堆积形成________｜参考：三角洲
判断岸线进退需要对照泥沙供应与海洋________强度｜参考：侵蚀

【相关知识点】
专题16 地表形态的塑造 · 【第三节河流地貌的发育】知识2 冲积平原。复盘可沿「河口展宽和流速下降使所带泥沙堆积」回到题干，比对其是否支持「岸线退缩，潮淹与盐水侵入威胁低地」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_d17d114736d9e99f', '河流入海处形成三角洲上游建库后研究者关注岸线进退教学模拟观测河流入海口水面展宽涨落潮往复当入海输沙量下降时部分泥滩岸线退缩潮水可进入岸上低地上游水库拦蓄来水和泥沙#说明三角洲位置流水动力变化和沉积结果#分#解释来沙量下降如何影响岸线低地和沉积平衡#分#提出监测土地利用与上下游调度三项应对#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_d17d114736d9e99f' AND q_id<>'art_hubei_hg_v1_geo_p07_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q16_r1', 'geo', '地理要素与采分默写', '知识2 冲积平原 · 要点1', '河流入海流速降低后，泥沙可堆积形成________', '河流入海流速降低后，泥沙可堆积形成三角洲', '题目坐标：第7套第16题，第3节 河流地貌的发育 P33。', '基础', 75, 'senior_geo_c16_i15', 'art_hubei_hg_v1_geo_p07_q16', 'art_hubei_hg_v1', 'b1be2dc3a6766989d3d58bc8f93b05d1bfe115029290c95085e998c29c495322'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_d17d114736d9e99f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b1be2dc3a6766989d3d58bc8f93b05d1bfe115029290c95085e998c29c495322' AND item_id<>'art_hubei_hg_v1_geo_p07_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q16_r2', 'geo', '地理要素与采分默写', '知识2 冲积平原 · 要点2', '判断岸线进退需要对照泥沙供应与海洋________强度', '判断岸线进退需要对照泥沙供应与海洋侵蚀强度', '题目坐标：第7套第16题，第3节 河流地貌的发育 P33。', '基础', 75, 'senior_geo_c16_i15', 'art_hubei_hg_v1_geo_p07_q16', 'art_hubei_hg_v1', 'a80d46de963b132c4b8a975cdc94a8d7f13682c6e7fb53cc8840f02f0ef8bb5f'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c16_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_d17d114736d9e99f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a80d46de963b132c4b8a975cdc94a8d7f13682c6e7fb53cc8840f02f0ef8bb5f' AND item_id<>'art_hubei_hg_v1_geo_p07_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p07_q16_svg', 'senior', 'geo', 'senior_geo_c16_i15', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第07套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="入海泥沙减少后河口三角洲岸线后退">
  <title>入海泥沙减少后河口三角洲岸线后退</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><rect x="25" y="35" width="550" height="152" fill="#d8edf7"/><path d="M25 35H191L209 68L250 119L205 153L194 187H25Z" fill="#ead8b6" stroke="#183b4b" stroke-width="2"/>
     <path d="M36 88H135Q172 88 209 118M36 111H130Q166 109 196 140" fill="none" stroke="#246887" stroke-width="5"/>
     <path d="M224 44Q272 90 283 120Q265 146 227 171" stroke="#865926" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
     <path d="M117 104H173" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M395 117L273 117" fill="none" stroke="#ae472c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#warmArrow)"/><path d="M397 161L278 145" fill="none" stroke="#ae472c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#warmArrow)"/>
     <text x="33" y="71" fill="#183b4b">河流来沙减少</text><text x="305" y="74" fill="#183b4b">虚线为原岸线</text><text x="408" y="111" fill="#ae472c">海洋动力占优</text><text x="52" y="211" fill="#183b4b">泥沙补给减少 → 侵蚀占优时岸线向陆侧退缩</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第07套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p07_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q17', 'senior', 'geo', 'senior_geo_c11_i3', '中等', '解答', '武汉某城市片区从旧仓储园转向复合居住与商办功能。
教学模拟片区：主干道与轨道站交会区地租高，新商业集中；住宅主要在站点外圈，西侧仍有货场，夜间货车影响附近居民。规划设有沿江生态控制线。
（1）依据材料识别三类功能区及其主要布局特点。（6分）
（2）用付租能力、可达性与历史惯性解释空间分化。（6分）
（3）分别从环境、交通和生态边界提出优化建议。（6分）', '[]', '（1）换乘节点形成商业和服务功能高密片区【2分】；和轨道站保持适当距离布局居住，兼顾通勤和租售成本【2分】；旧货运设施延续在西侧承担仓储和转运【2分】
（2）商业支付能力较强，竞争少量高客流高可达空间【2分】；居住空间既享受交通又避开最高地价和最拥挤地带【2分】；现有仓储设施与专门运输网络使原功能在部分地块延续【2分】
（3）通过限时进出和隔音缓冲带降低夜间扰民【2分】；规划步行、自行车和公交接驳，降低商业居住区交通冲突【2分】；约束设施进入岸线生态带，保留行洪和公共生态空间【2分】', '【区域定位与空间尺度】
武汉某城市片区从旧仓储园转向复合居住与商办功能。 观察居住和产业空间要比较通达性、土地成本和环境质量，同时判断公共服务的影响半径。功能区的划分根据主导用途，现实街区通常存在混合用地。

【图文信息解码（审题破局点）】
材料与设问：武汉某城市片区从旧仓储园转向复合居住与商办功能。
教学模拟片区：主干道与轨道站交会区地租高，新商业集中；住宅主要在站点外圈，西侧仍有货场，夜间货车影响附近居民。规划设有沿江生态控制线。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
轨道换乘节点和旧货场空间服务需求不同 → 可达性、竞租和既有设施共同影响功能布局 → 商业、居住和仓储分化，需处理邻里噪声和生态边界。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。轨道换乘节点和旧货场空间服务需求不同 → 可达性、竞租和既有设施共同影响功能布局 → 商业、居住和仓储分化，需处理邻里噪声和生态边界

【评分细则拆解与踩点诊断】
第1问【6分】 依据材料识别三类功能区及其主要布局特点。
新商业集中 → 商业功能 → 换乘节点形成商业和服务功能高密片区【2分】
住宅主要在站点外圈 → 居住功能 → 和轨道站保持适当距离布局居住，兼顾通勤和租售成本【2分】
西侧仍有货场 → 交通仓储功能 → 旧货运设施延续在西侧承担仓储和转运【2分】
第2问【6分】 用付租能力、可达性与历史惯性解释空间分化。
主干道与轨道站交会区地租高 → 竞租与区位 → 商业支付能力较强，竞争少量高客流高可达空间【2分】
站点外圈 → 可达性与成本权衡 → 居住空间既享受交通又避开最高地价和最拥挤地带【2分】
仍有货场 → 历史继承和设施投入 → 现有仓储设施与专门运输网络使原功能在部分地块延续【2分】
第3问【6分】 分别从环境、交通和生态边界提出优化建议。
夜间货车影响附近居民 → 扰动隔离 → 通过限时进出和隔音缓冲带降低夜间扰民【2分】
主干道与轨道站交会区 → 慢行接驳 → 规划步行、自行车和公交接驳，降低商业居住区交通冲突【2分】
沿江生态控制线 → 开发边界 → 约束设施进入岸线生态带，保留行洪和公共生态空间【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第2章 乡村和城镇 · 第1节 乡村和城镇空间结构 · P24 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节乡村和城镇空间结构】知识3 城镇内部空间结构的形成和变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。轨道换乘节点和旧货场空间服务需求不同 → 可达性、竞租和既有设施共同影响功能布局 → 商业、居住和仓储分化，需处理邻里噪声和生态边界
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
城市商业往往偏好交通可达性________的地点｜参考：高
原货场等既有设施影响新的功能布局，属于土地利用的________继承｜参考：历史

【相关知识点】
专题11 乡村和城镇 · 【第一节乡村和城镇空间结构】知识3 城镇内部空间结构的形成和变化。复盘可沿「轨道换乘节点和旧货场空间服务需求不同」回到题干，比对其是否支持「商业、居住和仓储分化，需处理邻里噪声和生态边界」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_9c256d989bf362ea', '武汉某城市片区从旧仓储园转向复合居住与商办功能教学模拟片区主干道与轨道站交会区地租高新商业集中住宅主要在站点外圈西侧仍有货场夜间货车影响附近居民规划设有沿江生态控制线#依据材料识别三类功能区及其主要布局特点#分#用付租能力可达性与历史惯性解释空间分化#分#分别从环境交通和生态边界提出优化建议#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_9c256d989bf362ea' AND q_id<>'art_hubei_hg_v1_geo_p07_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q17_r1', 'geo', '地理要素与采分默写', '知识3 城镇内部空间结构的形成和变化 · 要点1', '城市商业往往偏好交通可达性________的地点', '城市商业往往偏好交通可达性高的地点', '题目坐标：第7套第17题，第1节 乡村和城镇空间结构 P24。', '基础', 75, 'senior_geo_c11_i3', 'art_hubei_hg_v1_geo_p07_q17', 'art_hubei_hg_v1', '29a85d1a1ca2f64d08bad3a524ecf1823784018d6ccd057d4eb575ab68e990a5'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c11_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9c256d989bf362ea')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='29a85d1a1ca2f64d08bad3a524ecf1823784018d6ccd057d4eb575ab68e990a5' AND item_id<>'art_hubei_hg_v1_geo_p07_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q17_r2', 'geo', '地理要素与采分默写', '知识3 城镇内部空间结构的形成和变化 · 要点2', '原货场等既有设施影响新的功能布局，属于土地利用的________继承', '原货场等既有设施影响新的功能布局，属于土地利用的历史继承', '题目坐标：第7套第17题，第1节 乡村和城镇空间结构 P24。', '基础', 75, 'senior_geo_c11_i3', 'art_hubei_hg_v1_geo_p07_q17', 'art_hubei_hg_v1', '1613599e8826c5b063b2e62bbd5d1308e7fa128d8ba031f91c78ddbb4458abf6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c11_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_9c256d989bf362ea')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='1613599e8826c5b063b2e62bbd5d1308e7fa128d8ba031f91c78ddbb4458abf6' AND item_id<>'art_hubei_hg_v1_geo_p07_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p07_q18', 'senior', 'geo', 'senior_geo_c26_i16', '中等', '解答', '某工业园结合同期产出指标，评估用能改造与气候风险。
教学模拟数据：全年总碳排放从20万吨减至16万吨，工业产出不变；园区夏季空调负荷高，部分生产设备利用余热，临河库房面临极端降雨风险。
（1）计算总碳排放降幅，并说明能源改造的两个理由。（7分）
（2）区分减缓和适应，对园区的技术、设施和监测作出分析。（6分）
（3）从源头、过程和外部合作提出三项长期方案。（6分）', '[]', '（1）写出（20－16）÷20、结果20%、写明下降，各1分【3分】；同等工业产出总排放更少，单位产出碳排放下降【2分】；降耗可降低夏季能源需求峰值与同时段电网压力【2分】
（2）回收生产余热降低新增燃料需求，从源头减少温室气体排放【2分】；抬高关键设备、完善排水和疏散通道，降低水灾损失【2分】；用年排放与产出结构持续对照评估改造实际效果【2分】
（3）改善建筑保温并替换高能耗制冷设备【2分】；以管线输送余热、优化不同生产单元时段匹配【2分】；与区域气象、应急和水务部门共享风险信息并组织联动演练【2分】', '【区域定位与空间尺度】
某工业园结合同期产出指标，评估用能改造与气候风险。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：某工业园结合同期产出指标，评估用能改造与气候风险。
教学模拟数据：全年总碳排放从20万吨减至16万吨，工业产出不变；园区夏季空调负荷高，部分生产设备利用余热，临河库房面临极端降雨风险。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
园区生产排放与极端降雨风险并存 → 回收余热等技术减排，同时改善临河仓储防洪 → 一方面减缓气候变化，一方面降低极端降雨带来的暴露。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。园区生产排放与极端降雨风险并存 → 回收余热等技术减排，同时改善临河仓储防洪 → 一方面减缓气候变化，一方面降低极端降雨带来的暴露

【评分细则拆解与踩点诊断】
第1问【7分】 计算总碳排放降幅，并说明能源改造的两个理由。
从20万吨减至16万吨 → 减排率 → 写出（20－16）÷20、结果20%、写明下降，各1分【3分】
工业产出不变 → 单位产出排放减少 → 同等工业产出总排放更少，单位产出碳排放下降【2分】
夏季空调负荷高 → 峰值供能压力 → 降耗可降低夏季能源需求峰值与同时段电网压力【2分】
第2问【6分】 区分减缓和适应，对园区的技术、设施和监测作出分析。
部分生产设备利用余热 → 减缓气候变化 → 回收生产余热降低新增燃料需求，从源头减少温室气体排放【2分】
临河库房面临极端降雨风险 → 气候适应 → 抬高关键设备、完善排水和疏散通道，降低水灾损失【2分】
全年总碳排放 → 排放核算 → 用年排放与产出结构持续对照评估改造实际效果【2分】
第3问【6分】 从源头、过程和外部合作提出三项长期方案。
夏季空调负荷高 → 源头能效 → 改善建筑保温并替换高能耗制冷设备【2分】
利用余热 → 园区能源协同 → 以管线输送余热、优化不同生产单元时段匹配【2分】
极端降雨风险 → 协同防灾 → 与区域气象、应急和水务部门共享风险信息并组织联动演练【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第4节 全球气候变化与国家安全 · P81 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第四节全球气候变化与国家安全】知识3 应对全球气候变化」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。园区生产排放与极端降雨风险并存 → 回收余热等技术减排，同时改善临河仓储防洪 → 一方面减缓气候变化，一方面降低极端降雨带来的暴露
通过提高能效减少温室气体排放，属于气候变化________措施｜参考：减缓
提升库房防洪能力以降低极端降雨损失，属于气候变化________措施｜参考：适应

【相关知识点】
专题26 环境安全与国家安全 · 【第四节全球气候变化与国家安全】知识3 应对全球气候变化。复盘可沿「园区生产排放与极端降雨风险并存」回到题干，比对其是否支持「一方面减缓气候变化，一方面降低极端降雨带来的暴露」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第07套', '湖北原创模拟', 'approved', 'fp_f09148d71a482fdf', '某工业园结合同期产出指标评估用能改造与气候风险教学模拟数据全年总碳排放从#万吨减至#万吨工业产出不变园区夏季空调负荷高部分生产设备利用余热临河库房面临极端降雨风险#计算总碳排放降幅并说明能源改造的两个理由#分#区分减缓和适应对园区的技术设施和监测作出分析#分#从源头过程和外部合作提出三项长期方案#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第07套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_f09148d71a482fdf' AND q_id<>'art_hubei_hg_v1_geo_p07_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q18_r1', 'geo', '地理要素与采分默写', '知识3 应对全球气候变化 · 要点1', '通过提高能效减少温室气体排放，属于气候变化________措施', '通过提高能效减少温室气体排放，属于气候变化减缓措施', '题目坐标：第7套第18题，第4节 全球气候变化与国家安全 P81。', '基础', 75, 'senior_geo_c26_i16', 'art_hubei_hg_v1_geo_p07_q18', 'art_hubei_hg_v1', '8da053b0b5be84a4a6add5766575ce2cbfe8918bc6d905ab860b112dd1c523e1'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i16' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_f09148d71a482fdf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8da053b0b5be84a4a6add5766575ce2cbfe8918bc6d905ab860b112dd1c523e1' AND item_id<>'art_hubei_hg_v1_geo_p07_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p07_q18_r2', 'geo', '地理要素与采分默写', '知识3 应对全球气候变化 · 要点2', '提升库房防洪能力以降低极端降雨损失，属于气候变化________措施', '提升库房防洪能力以降低极端降雨损失，属于气候变化适应措施', '题目坐标：第7套第18题，第4节 全球气候变化与国家安全 P81。', '基础', 75, 'senior_geo_c26_i16', 'art_hubei_hg_v1_geo_p07_q18', 'art_hubei_hg_v1', '798bcabb13b237287d8de5be2b4816004513643c5aa84f1861cb375b94e54521'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p07_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i16' AND source_file_name='湖北新高考风格原创模拟·高中地理·第07套' AND text_hash='fp_f09148d71a482fdf')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p07_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p07_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='798bcabb13b237287d8de5be2b4816004513643c5aa84f1861cb375b94e54521' AND item_id<>'art_hubei_hg_v1_geo_p07_q18_r2');

-- 湖北新高考风格原创模拟·高中地理·第08套

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q01', 'senior', 'geo', 'senior_geo_c18_i3', '基础', '选择', '河流A源于中高纬高山积雪区，3月下旬至5月升温明显且降水尚不多，A站在4月出现第一个流量峰。其下游支流B位于季风区，6月中旬入梅后洪峰显著。两站均为天然河道，未设置人工调节闸。
A站春季首峰最可能以哪类补给为主？', '["A. 梅雨集中补给","B. 季节性积雪融水补给","C. 恒定地下水补给直接引发尖峰","D. 台风暴雨补给"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：河流A源于中高纬高山积雪区，3月下旬至5月升温明显且降水尚不多，A站在4月出现第一个流量峰。其下游支流B位于季风区，6月中旬入梅后洪峰显著。两站均为天然河道，未设置人工调节闸。
A站春季首峰最可能以哪类补给为主？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
冬季高山积雪储水 → 春季增温开始融化 → 融水入河推升流量。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。升温时间与首峰一致且该时段雨量少，高山冬季积雪提供水源。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜6月入梅证据对应B，非4月A。
B项｜正确依据｜升温时间与首峰一致且该时段雨量少，高山冬季积雪提供水源。
C项｜尺度错判｜地下水补给通常较稳定，难单独解释季节性首峰。
D项｜条件忽略｜高山春季早峰无台风暴雨线索。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第1节 陆地水体及其相互关系 · P64 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节陆地水体及其相互关系】拓展1 分析河流补给类型及其特征的方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。升温时间与首峰一致且该时段雨量少，高山冬季积雪提供水源。
积雪融水作为补给常形成________汛。｜参考：春
春汛出现同时降水较少时，须核查气温上升和________消融。｜参考：积雪

【相关知识点】
专题18 水的运动 · 【第一节陆地水体及其相互关系】拓展1 分析河流补给类型及其特征的方法。复盘可沿「冬季高山积雪储水」回到题干，比对其是否支持「融水入河推升流量」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_4ce68eaaae8c67ca', '河流a源于中高纬高山积雪区#月下旬至#月升温明显且降水尚不多a站在#月出现第一个流量峰其下游支流b位于季风区#月中旬入梅后洪峰显著两站均为天然河道未设置人工调节闸a站春季首峰最可能以哪类补给为主'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q01' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_4ce68eaaae8c67ca' AND q_id<>'art_hubei_hg_v1_geo_p08_q01');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q01_r1', 'geo', '地理要素与采分默写', '拓展1 分析河流补给类型及其特征的方法 · 要点1', '积雪融水作为补给常形成________汛。', '积雪融水作为补给常形成春汛。', '题目坐标：第8套第1题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i3', 'art_hubei_hg_v1_geo_p08_q01', 'art_hubei_hg_v1', '819859302c5e31190f0fb5fbe3ab6c838033935dd0c3c71d246939c295c1ff98'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_4ce68eaaae8c67ca')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q01_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='819859302c5e31190f0fb5fbe3ab6c838033935dd0c3c71d246939c295c1ff98' AND item_id<>'art_hubei_hg_v1_geo_p08_q01_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q01_r2', 'geo', '地理要素与采分默写', '拓展1 分析河流补给类型及其特征的方法 · 要点2', '春汛出现同时降水较少时，须核查气温上升和________消融。', '春汛出现同时降水较少时，须核查气温上升和积雪消融。', '题目坐标：第8套第1题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i3', 'art_hubei_hg_v1_geo_p08_q01', 'art_hubei_hg_v1', 'e5e36b1ea3be98e663d18d2b37f70b461cad197fca425bdb34f7252441e723e8'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q01' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i3' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_4ce68eaaae8c67ca')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q01_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q01'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e5e36b1ea3be98e663d18d2b37f70b461cad197fca425bdb34f7252441e723e8' AND item_id<>'art_hubei_hg_v1_geo_p08_q01_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p08_q01_svg', 'senior', 'geo', 'senior_geo_c18_i3', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第08套第1题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">冬季高山积雪储水</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">春季增温开始融化</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">融水入河推升流量</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第08套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q01' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p08_q01_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q02', 'senior', 'geo', 'senior_geo_c18_i5', '基础', '选择', '河流A源于中高纬高山积雪区，3月下旬至5月升温明显且降水尚不多，A站在4月出现第一个流量峰。其下游支流B位于季风区，6月中旬入梅后洪峰显著。两站均为天然河道，未设置人工调节闸。
B站梅雨峰与A站首峰的区别体现为？', '["A. B峰全部由地下深层水上升引起","B. A与B在任意年份峰高一定完全相同","C. B峰更随降雨过程起伏，A首峰与春季热量变化更同步","D. A峰必须在B峰后出现"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「水的运动」所考的过程或区域联系。 用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。

【图文信息解码（审题破局点）】
材料与设问：河流A源于中高纬高山积雪区，3月下旬至5月升温明显且降水尚不多，A站在4月出现第一个流量峰。其下游支流B位于季风区，6月中旬入梅后洪峰显著。两站均为天然河道，未设置人工调节闸。
B站梅雨峰与A站首峰的区别体现为？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
区分春季融雪与初夏降雨 → 找各自主控量的时间联系 → 识别流量曲线不同响应。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。两峰不同的主要补给控制量不同。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜题设明确是入梅后的高峰。
B项｜尺度错判｜流域面积、雨雪量等可差异。
C项｜正确依据｜两峰不同的主要补给控制量不同。
D项｜条件忽略｜材料先后时间给反证。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第4章 水的运动 · 第1节 陆地水体及其相互关系 · P64 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节陆地水体及其相互关系】◎图表研读河流流量过程曲线图的判读」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。两峰不同的主要补给控制量不同。
分析降水型洪峰，要对照当期________过程线。｜参考：降雨
融雪型流量曲线可跟踪气温与化雪时段，不宜单看________。｜参考：降水量

【相关知识点】
专题18 水的运动 · 【第一节陆地水体及其相互关系】◎图表研读河流流量过程曲线图的判读。复盘可沿「区分春季融雪与初夏降雨」回到题干，比对其是否支持「识别流量曲线不同响应」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_2a88e5033c410053', '河流a源于中高纬高山积雪区#月下旬至#月升温明显且降水尚不多a站在#月出现第一个流量峰其下游支流b位于季风区#月中旬入梅后洪峰显著两站均为天然河道未设置人工调节闸b站梅雨峰与a站首峰的区别体现为'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q02' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_2a88e5033c410053' AND q_id<>'art_hubei_hg_v1_geo_p08_q02');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q02_r1', 'geo', '地理要素与采分默写', '◎图表研读河流流量过程曲线图的判读 · 要点1', '分析降水型洪峰，要对照当期________过程线。', '分析降水型洪峰，要对照当期降雨过程线。', '题目坐标：第8套第2题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i5', 'art_hubei_hg_v1_geo_p08_q02', 'art_hubei_hg_v1', 'dd610171f1c8c0898020a12168943bb56420a405761439616f94d513fe29aa1e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_2a88e5033c410053')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q02_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='dd610171f1c8c0898020a12168943bb56420a405761439616f94d513fe29aa1e' AND item_id<>'art_hubei_hg_v1_geo_p08_q02_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q02_r2', 'geo', '地理要素与采分默写', '◎图表研读河流流量过程曲线图的判读 · 要点2', '融雪型流量曲线可跟踪气温与化雪时段，不宜单看________。', '融雪型流量曲线可跟踪气温与化雪时段，不宜单看降水量。', '题目坐标：第8套第2题，第1节 陆地水体及其相互关系 P64。', '基础', 75, 'senior_geo_c18_i5', 'art_hubei_hg_v1_geo_p08_q02', 'art_hubei_hg_v1', 'cccbad2665c90231af438be010b0ede78c6529f4203ca7d6675e97ca1f6c8850'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q02' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c18_i5' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_2a88e5033c410053')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q02_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q02'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='cccbad2665c90231af438be010b0ede78c6529f4203ca7d6675e97ca1f6c8850' AND item_id<>'art_hubei_hg_v1_geo_p08_q02_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p08_q02_svg', 'senior', 'geo', 'senior_geo_c18_i5', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第08套第2题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">区分春季融雪与初夏降</text><text x="36" y="131">雨</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">找各自主控量的时间联</text><text x="227" y="131">系</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">识别流量曲线不同响应</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第08套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q02' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p08_q02_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q03', 'senior', 'geo', 'senior_geo_c9_i15', '中等', '选择', '河流A源于中高纬高山积雪区，3月下旬至5月升温明显且降水尚不多，A站在4月出现第一个流量峰。其下游支流B位于季风区，6月中旬入梅后洪峰显著。两站均为天然河道，未设置人工调节闸。
要分别开展预警，两站首要监测组合应是什么？', '["A. 两站只预报遥远海区洋流温度","B. A仅监测城市人口，B仅监测建筑颜色","C. 两站全部只看年平均温度，无需当日信息","D. A站积雪水当量与升温幅度，B站雨强、雨量及上游水位"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「自然灾害」所考的过程或区域联系。 灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。

【图文信息解码（审题破局点）】
材料与设问：河流A源于中高纬高山积雪区，3月下旬至5月升温明显且降水尚不多，A站在4月出现第一个流量峰。其下游支流B位于季风区，6月中旬入梅后洪峰显著。两站均为天然河道，未设置人工调节闸。
要分别开展预警，两站首要监测组合应是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
按流域补给证据设监测对象 → 识别关键触发时段 → 提前发布分站预警。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。预警指标应优先对应主要来水来源并监控汇流过程。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜不是当地首峰证据。
B项｜尺度错判｜没有水文过程指标。
C项｜条件忽略｜平均值不能描述关键触发窗口。
D项｜正确依据｜预警指标应优先对应主要来水来源并监控汇流过程。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第6章 自然灾害 · 第3节 防灾减灾 · P110 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节防灾减灾】拓展2 分析自然灾害分布、成因、影响及防御措施的方法」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。预警指标应优先对应主要来水来源并监控汇流过程。
积雪监测以覆盖、深度和________估计储水。｜参考：雪水当量
降雨型洪水预警宜组合雨情与河道________。｜参考：水情

【相关知识点】
专题09 自然灾害 · 【第三节防灾减灾】拓展2 分析自然灾害分布、成因、影响及防御措施的方法。复盘可沿「按流域补给证据设监测对象」回到题干，比对其是否支持「提前发布分站预警」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_7415744b2c582d9d', '河流a源于中高纬高山积雪区#月下旬至#月升温明显且降水尚不多a站在#月出现第一个流量峰其下游支流b位于季风区#月中旬入梅后洪峰显著两站均为天然河道未设置人工调节闸要分别开展预警两站首要监测组合应是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q03' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_7415744b2c582d9d' AND q_id<>'art_hubei_hg_v1_geo_p08_q03');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q03_r1', 'geo', '地理要素与采分默写', '拓展2 分析自然灾害分布、成因、影响及防御措施的方法 · 要点1', '积雪监测以覆盖、深度和________估计储水。', '积雪监测以覆盖、深度和雪水当量估计储水。', '题目坐标：第8套第3题，第3节 防灾减灾 P110。', '基础', 75, 'senior_geo_c9_i15', 'art_hubei_hg_v1_geo_p08_q03', 'art_hubei_hg_v1', '8f5378d57a815b9bb42ebbfe4ad7e30ae4b000c5fdfe796e881e8277babf2426'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_7415744b2c582d9d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q03_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8f5378d57a815b9bb42ebbfe4ad7e30ae4b000c5fdfe796e881e8277babf2426' AND item_id<>'art_hubei_hg_v1_geo_p08_q03_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q03_r2', 'geo', '地理要素与采分默写', '拓展2 分析自然灾害分布、成因、影响及防御措施的方法 · 要点2', '降雨型洪水预警宜组合雨情与河道________。', '降雨型洪水预警宜组合雨情与河道水情。', '题目坐标：第8套第3题，第3节 防灾减灾 P110。', '基础', 75, 'senior_geo_c9_i15', 'art_hubei_hg_v1_geo_p08_q03', 'art_hubei_hg_v1', '7696fa4082ca2dea00147283337f9169399acfc25c60795d9a4fce6d9c0d9257'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q03' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c9_i15' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_7415744b2c582d9d')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q03_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q03'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='7696fa4082ca2dea00147283337f9169399acfc25c60795d9a4fce6d9c0d9257' AND item_id<>'art_hubei_hg_v1_geo_p08_q03_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p08_q03_svg', 'senior', 'geo', 'senior_geo_c9_i15', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第08套第3题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">按流域补给证据设监测</text><text x="36" y="131">对象</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">识别关键触发时段</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">提前发布分站预警</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第08套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q03' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p08_q03_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q04', 'senior', 'geo', 'senior_geo_c6_i12', '基础', '选择', '长江某河口保护区已公告每日两个高潮和两个低潮。一日低潮时浅滩几乎全部露出，大量小型涉禽觅食；高潮时潮水覆盖浅滩，仅较高盐沼边缘仍露出。管理方计划分时开放观察步道，提高观鸟质量并减少干扰。
浅滩周期性没露的主因是什么？', '["A. 近岸洋流每小时改变海陆边界","B. 潮汐导致近岸海水水位发生周期变化","C. 沿岸板块每天抬升下沉两遍","D. 相邻居民抽水每天等量排空外海"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「地球上的水」所考的过程或区域联系。 水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。

【图文信息解码（审题破局点）】
材料与设问：长江某河口保护区已公告每日两个高潮和两个低潮。一日低潮时浅滩几乎全部露出，大量小型涉禽觅食；高潮时潮水覆盖浅滩，仅较高盐沼边缘仍露出。管理方计划分时开放观察步道，提高观鸟质量并减少干扰。
浅滩周期性没露的主因是什么？
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
天体引力等作用引起潮汐 → 外海潮位传播到河口 → 滩面周期性淹没或暴露。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。连续出现涨落周期与潮汐现象一致。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜洋流主要是海水大范围定向运动，不能代替该周期升降过程。
B项｜正确依据｜连续出现涨落周期与潮汐现象一致。
C项｜尺度错判｜内力地质运动不是该潮周期的主因。
D项｜条件忽略｜单区活动难产生规律性河口潮位涨落。

【人教版高中地理教材溯源】
人教版高中地理 必修第一册 · 第3章 地球上的水 · 第3节 海水的运动 · P57 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节海水的运动】知识2 潮汐」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。连续出现涨落周期与潮汐现象一致。
海水周期性涨落现象称为________。｜参考：潮汐
河口浅滩露出通常对应较低的________。｜参考：潮位

【相关知识点】
专题06 地球上的水 · 【第三节海水的运动】知识2 潮汐。复盘可沿「天体引力等作用引起潮汐」回到题干，比对其是否支持「滩面周期性淹没或暴露」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_9a760192128d0bae', '长江某河口保护区已公告每日两个高潮和两个低潮一日低潮时浅滩几乎全部露出大量小型涉禽觅食高潮时潮水覆盖浅滩仅较高盐沼边缘仍露出管理方计划分时开放观察步道提高观鸟质量并减少干扰浅滩周期性没露的主因是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q04' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_9a760192128d0bae' AND q_id<>'art_hubei_hg_v1_geo_p08_q04');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q04_r1', 'geo', '地理要素与采分默写', '知识2 潮汐 · 要点1', '海水周期性涨落现象称为________。', '海水周期性涨落现象称为潮汐。', '题目坐标：第8套第4题，第3节 海水的运动 P57。', '基础', 75, 'senior_geo_c6_i12', 'art_hubei_hg_v1_geo_p08_q04', 'art_hubei_hg_v1', '0dfe7b5933dcb45fb761b444eeef983f0dc4800d25a8a36be77c17c6128a4e87'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_9a760192128d0bae')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q04_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0dfe7b5933dcb45fb761b444eeef983f0dc4800d25a8a36be77c17c6128a4e87' AND item_id<>'art_hubei_hg_v1_geo_p08_q04_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q04_r2', 'geo', '地理要素与采分默写', '知识2 潮汐 · 要点2', '河口浅滩露出通常对应较低的________。', '河口浅滩露出通常对应较低的潮位。', '题目坐标：第8套第4题，第3节 海水的运动 P57。', '基础', 75, 'senior_geo_c6_i12', 'art_hubei_hg_v1_geo_p08_q04', 'art_hubei_hg_v1', 'df1832f3766b504283454153f98ede6916ba5cec59ef81364605dfded9213c6e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q04' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c6_i12' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_9a760192128d0bae')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q04_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q04'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='df1832f3766b504283454153f98ede6916ba5cec59ef81364605dfded9213c6e' AND item_id<>'art_hubei_hg_v1_geo_p08_q04_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p08_q04_svg', 'senior', 'geo', 'senior_geo_c6_i12', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第08套第4题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="自然地理要素传导示意"><title>自然地理要素传导示意</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c"><text x="15" y="24">自然地理要素传导示意</text><rect x="28" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="36" y="87">步骤 1</text><text x="36" y="112">天体引力等作用引起潮</text><text x="36" y="131">汐</text><path d="M202 112H216" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="219" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="227" y="87">步骤 2</text><text x="227" y="112">外海潮位传播到河口</text><path d="M393 112H407" stroke="#246a88" stroke-width="2.5" fill="none" marker-end="url(#tipb)"/><rect x="410" y="63" width="172" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/><text x="418" y="87">步骤 3</text><text x="418" y="112">滩面周期性淹没或暴露</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第08套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q04' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p08_q04_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q05', 'senior', 'geo', 'senior_geo_c26_i11', '基础', '选择', '长江某河口保护区已公告每日两个高潮和两个低潮。一日低潮时浅滩几乎全部露出，大量小型涉禽觅食；高潮时潮水覆盖浅滩，仅较高盐沼边缘仍露出。管理方计划分时开放观察步道，提高观鸟质量并减少干扰。
兼顾涉禽觅食及科普观察，应怎样安排步道开放？', '["A. 低潮允许游客自由进入核心滩面围观","B. 全年堵住高潮来水以固定观测景观","C. 根据潮位预报分时开放远距观察区，并在觅食滩设缓冲","D. 全天强光近距离照射盐沼"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：长江某河口保护区已公告每日两个高潮和两个低潮。一日低潮时浅滩几乎全部露出，大量小型涉禽觅食；高潮时潮水覆盖浅滩，仅较高盐沼边缘仍露出。管理方计划分时开放观察步道，提高观鸟质量并减少干扰。
兼顾涉禽觅食及科普观察，应怎样安排步道开放？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
读取潮时和目标鸟觅食规律 → 设置时空缓冲 → 平衡保护与科普。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。时段和距离管理既可让游客观鸟也避免低潮觅食受干扰。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜曝露觅食期正需要降低干扰。
B项｜尺度错判｜破坏潮间带水文条件。
C项｜正确依据｜时段和距离管理既可让游客观鸟也避免低潮觅食受干扰。
D项｜条件忽略｜会增加鸟类受到的扰动。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第3节 生态保护与国家安全 · P73 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节生态保护与国家安全】知识3 建立自然保护区」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。时段和距离管理既可让游客观鸟也避免低潮觅食受干扰。
潮间带观鸟宜把活动时间与________表核对。｜参考：潮汐
保护区核心觅食区周边应保持足够的________距离。｜参考：缓冲

【相关知识点】
专题26 环境安全与国家安全 · 【第三节生态保护与国家安全】知识3 建立自然保护区。复盘可沿「读取潮时和目标鸟觅食规律」回到题干，比对其是否支持「平衡保护与科普」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_cd507f9f619b3b63', '长江某河口保护区已公告每日两个高潮和两个低潮一日低潮时浅滩几乎全部露出大量小型涉禽觅食高潮时潮水覆盖浅滩仅较高盐沼边缘仍露出管理方计划分时开放观察步道提高观鸟质量并减少干扰兼顾涉禽觅食及科普观察应怎样安排步道开放'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q05' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_cd507f9f619b3b63' AND q_id<>'art_hubei_hg_v1_geo_p08_q05');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q05_r1', 'geo', '地理要素与采分默写', '知识3 建立自然保护区 · 要点1', '潮间带观鸟宜把活动时间与________表核对。', '潮间带观鸟宜把活动时间与潮汐表核对。', '题目坐标：第8套第5题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i11', 'art_hubei_hg_v1_geo_p08_q05', 'art_hubei_hg_v1', '127a3b47268f9fbef74a83b0e4662beefadc681b50fae9049a0735edbc84be56'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_cd507f9f619b3b63')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q05_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='127a3b47268f9fbef74a83b0e4662beefadc681b50fae9049a0735edbc84be56' AND item_id<>'art_hubei_hg_v1_geo_p08_q05_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q05_r2', 'geo', '地理要素与采分默写', '知识3 建立自然保护区 · 要点2', '保护区核心觅食区周边应保持足够的________距离。', '保护区核心觅食区周边应保持足够的缓冲距离。', '题目坐标：第8套第5题，第3节 生态保护与国家安全 P73。', '基础', 75, 'senior_geo_c26_i11', 'art_hubei_hg_v1_geo_p08_q05', 'art_hubei_hg_v1', '3a4c98823dc3fa587501bb81be99ffbaa1d96f8dbcb79dc7fe3524a0e006ed62'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q05' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i11' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_cd507f9f619b3b63')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q05_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q05'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3a4c98823dc3fa587501bb81be99ffbaa1d96f8dbcb79dc7fe3524a0e006ed62' AND item_id<>'art_hubei_hg_v1_geo_p08_q05_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q06', 'senior', 'geo', 'senior_geo_c25_i16', '中等', '选择', '长江某河口保护区已公告每日两个高潮和两个低潮。一日低潮时浅滩几乎全部露出，大量小型涉禽觅食；高潮时潮水覆盖浅滩，仅较高盐沼边缘仍露出。管理方计划分时开放观察步道，提高观鸟质量并减少干扰。
某道路规划跨过浅滩，但运营目标与保护冲突；哪项工程思路更能减缓影响？', '["A. 把全部潮沟填实以方便路基","B. 只增加观光牌，不评价道路破碎化","C. 任意使用最短路线，无需对照生态空间","D. 优先避让重要潮沟、觅食地和鸟类通道，必需跨越时保留水流连通"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：长江某河口保护区已公告每日两个高潮和两个低潮。一日低潮时浅滩几乎全部露出，大量小型涉禽觅食；高潮时潮水覆盖浅滩，仅较高盐沼边缘仍露出。管理方计划分时开放观察步道，提高观鸟质量并减少干扰。
某道路规划跨过浅滩，但运营目标与保护冲突；哪项工程思路更能减缓影响？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
划清潮沟和栖息地范围 → 优先避让并保持水文连通 → 降低建设对保护地干扰。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。避让和通水条件能降低潮动力改变与生境破碎化。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜切断通水并减少潮间生境。
B项｜尺度错判｜科普并不能替代规划阶段风险缓解。
C项｜条件忽略｜生态敏感约束需优先评估。
D项｜正确依据｜避让和通水条件能降低潮动力改变与生境破碎化。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第4节 海洋空间资源开发与国家安全 · P46 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第四节海洋空间资源开发与国家安全】知识1 海洋空间资源开发」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。避让和通水条件能降低潮动力改变与生境破碎化。
海岸工程规划应核对生态空间与水流________。｜参考：连通性
保护红线内若有交通需求，应优先比较可避免干扰的________方案。｜参考：绕避

【相关知识点】
专题25 资源安全与国家安全 · 【第四节海洋空间资源开发与国家安全】知识1 海洋空间资源开发。复盘可沿「划清潮沟和栖息地范围」回到题干，比对其是否支持「降低建设对保护地干扰」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_89b949b02effcc38', '长江某河口保护区已公告每日两个高潮和两个低潮一日低潮时浅滩几乎全部露出大量小型涉禽觅食高潮时潮水覆盖浅滩仅较高盐沼边缘仍露出管理方计划分时开放观察步道提高观鸟质量并减少干扰某道路规划跨过浅滩但运营目标与保护冲突哪项工程思路更能减缓影响'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q06' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_89b949b02effcc38' AND q_id<>'art_hubei_hg_v1_geo_p08_q06');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q06_r1', 'geo', '地理要素与采分默写', '知识1 海洋空间资源开发 · 要点1', '海岸工程规划应核对生态空间与水流________。', '海岸工程规划应核对生态空间与水流连通性。', '题目坐标：第8套第6题，第4节 海洋空间资源开发与国家安全 P46。', '基础', 75, 'senior_geo_c25_i16', 'art_hubei_hg_v1_geo_p08_q06', 'art_hubei_hg_v1', '01eaedd0ad687e263ca49af94f5c4d4d5a0c7d5714abd62ecc43e49e3551760c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i16' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_89b949b02effcc38')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q06_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='01eaedd0ad687e263ca49af94f5c4d4d5a0c7d5714abd62ecc43e49e3551760c' AND item_id<>'art_hubei_hg_v1_geo_p08_q06_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q06_r2', 'geo', '地理要素与采分默写', '知识1 海洋空间资源开发 · 要点2', '保护红线内若有交通需求，应优先比较可避免干扰的________方案。', '保护红线内若有交通需求，应优先比较可避免干扰的绕避方案。', '题目坐标：第8套第6题，第4节 海洋空间资源开发与国家安全 P46。', '基础', 75, 'senior_geo_c25_i16', 'art_hubei_hg_v1_geo_p08_q06', 'art_hubei_hg_v1', 'ce68b4095fcca88610d72833d1e9ece586319f148cb6d42abfe48de951206bc4'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q06' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i16' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_89b949b02effcc38')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q06_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q06'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='ce68b4095fcca88610d72833d1e9ece586319f148cb6d42abfe48de951206bc4' AND item_id<>'art_hubei_hg_v1_geo_p08_q06_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q07', 'senior', 'geo', 'senior_geo_c26_i4', '基础', '选择', '长江中游某支流发生一次化学仓库雨后泄漏。污染事件先在上游甲县监测到，下游乙县取水口约数小时后检出同类污染物。下游河段流速较慢，若支流来水突然增加则污染峰出现时刻会改变。
最紧迫的公共管理措施是什么？', '["A. 马上通报沿河下游与供水部门，启用应急供水并动态监测污染团","B. 等所有日常检测报告半年后再通知","C. 只通知仓库所在街道并按行政边界停止追踪","D. 未经水质监测马上恢复各取水点"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：长江中游某支流发生一次化学仓库雨后泄漏。污染事件先在上游甲县监测到，下游乙县取水口约数小时后检出同类污染物。下游河段流速较慢，若支流来水突然增加则污染峰出现时刻会改变。
最紧迫的公共管理措施是什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
上游突发污染进入河道 → 按水流传播威胁下游取水 → 跨区预警、监测和切换应急水源。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。上下游传播快，须先保护取水口并持续追踪位置。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜上下游传播快，须先保护取水口并持续追踪位置。
B项｜因果倒置｜事件传播为小时级，延迟会扩大暴露。
C项｜尺度错判｜河流上下游相连，污染团越过县界后仍会继续威胁下游的取水设施。
D项｜条件忽略｜污染团可能尚未通过，恢复有风险。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第2节 环境污染与国家安全 · P63 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节环境污染与国家安全】知识1 突发环境事件影响国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。上下游传播快，须先保护取水口并持续追踪位置。
突发环境事件需要跨区域及时________。｜参考：通报预警
饮水取水口受威胁时须准备合规________水源。｜参考：应急

【相关知识点】
专题26 环境安全与国家安全 · 【第二节环境污染与国家安全】知识1 突发环境事件影响国家安全。复盘可沿「上游突发污染进入河道」回到题干，比对其是否支持「跨区预警、监测和切换应急水源」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_b67019af20786439', '长江中游某支流发生一次化学仓库雨后泄漏污染事件先在上游甲县监测到下游乙县取水口约数小时后检出同类污染物下游河段流速较慢若支流来水突然增加则污染峰出现时刻会改变最紧迫的公共管理措施是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q07' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_b67019af20786439' AND q_id<>'art_hubei_hg_v1_geo_p08_q07');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q07_r1', 'geo', '地理要素与采分默写', '知识1 突发环境事件影响国家安全 · 要点1', '突发环境事件需要跨区域及时________。', '突发环境事件需要跨区域及时通报预警。', '题目坐标：第8套第7题，第2节 环境污染与国家安全 P63。', '基础', 75, 'senior_geo_c26_i4', 'art_hubei_hg_v1_geo_p08_q07', 'art_hubei_hg_v1', '9e1d23649600196c3fc2a22b1c185e5a32403a5f7013b431c89bb119b408ecce'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_b67019af20786439')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q07_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9e1d23649600196c3fc2a22b1c185e5a32403a5f7013b431c89bb119b408ecce' AND item_id<>'art_hubei_hg_v1_geo_p08_q07_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q07_r2', 'geo', '地理要素与采分默写', '知识1 突发环境事件影响国家安全 · 要点2', '饮水取水口受威胁时须准备合规________水源。', '饮水取水口受威胁时须准备合规应急水源。', '题目坐标：第8套第7题，第2节 环境污染与国家安全 P63。', '基础', 75, 'senior_geo_c26_i4', 'art_hubei_hg_v1_geo_p08_q07', 'art_hubei_hg_v1', '0b968ea42682a06d69fb061c692277bf4581cd5f18b874c530747a4e368c7616'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q07' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_b67019af20786439')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q07_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q07'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0b968ea42682a06d69fb061c692277bf4581cd5f18b874c530747a4e368c7616' AND item_id<>'art_hubei_hg_v1_geo_p08_q07_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q08', 'senior', 'geo', 'senior_geo_c23_i6', '基础', '选择', '长江中游某支流发生一次化学仓库雨后泄漏。污染事件先在上游甲县监测到，下游乙县取水口约数小时后检出同类污染物。下游河段流速较慢，若支流来水突然增加则污染峰出现时刻会改变。
只在甲县处理污染、不考虑乙县流量变动，最可能漏掉什么？', '["A. 上游县边界一定有净化作用","B. 乙县河流必为完全独立封闭水体","C. 污染团迁移到下游的速度和可能影响的取水窗口","D. 急救防护只与市场价格相关"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区际联系与区域协调发展」所考的过程或区域联系。 区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。

【图文信息解码（审题破局点）】
材料与设问：长江中游某支流发生一次化学仓库雨后泄漏。污染事件先在上游甲县监测到，下游乙县取水口约数小时后检出同类污染物。下游河段流速较慢，若支流来水突然增加则污染峰出现时刻会改变。
只在甲县处理污染、不考虑乙县流量变动，最可能漏掉什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
源区控制以后仍有存量污染团 → 下游流量影响迁移时间 → 上下游协作确定预警取水窗口。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。流域整体水系与来水重新决定污染到达时点。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜行政边界没有阻断自然水流。
B项｜尺度错判｜材料已检到同类污染物。
C项｜正确依据｜流域整体水系与来水重新决定污染到达时点。
D项｜条件忽略｜应急窗口取决于传播及下游暴露。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第4章 区际联系与区域协调发展 · 第1节 流域内协调发展 · P60 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节流域内协调发展】拓展3 长江流域的协作开发和环境保护」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。流域整体水系与来水重新决定污染到达时点。
流域协作须认识河网在行政区之间的________。｜参考：连通性
污染传播时段估计需结合实时水位、流速和支流________。｜参考：来水

【相关知识点】
专题23 区际联系与区域协调发展 · 【第一节流域内协调发展】拓展3 长江流域的协作开发和环境保护。复盘可沿「源区控制以后仍有存量污染团」回到题干，比对其是否支持「上下游协作确定预警取水窗口」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_631804f3848a203f', '长江中游某支流发生一次化学仓库雨后泄漏污染事件先在上游甲县监测到下游乙县取水口约数小时后检出同类污染物下游河段流速较慢若支流来水突然增加则污染峰出现时刻会改变只在甲县处理污染不考虑乙县流量变动最可能漏掉什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q08' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_631804f3848a203f' AND q_id<>'art_hubei_hg_v1_geo_p08_q08');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q08_r1', 'geo', '地理要素与采分默写', '拓展3 长江流域的协作开发和环境保护 · 要点1', '流域协作须认识河网在行政区之间的________。', '流域协作须认识河网在行政区之间的连通性。', '题目坐标：第8套第8题，第1节 流域内协调发展 P60。', '基础', 75, 'senior_geo_c23_i6', 'art_hubei_hg_v1_geo_p08_q08', 'art_hubei_hg_v1', 'e18f731c92270764132654b2783680fddd5f1fa5b17fa0947d7b8031b1a48091'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_631804f3848a203f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q08_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='e18f731c92270764132654b2783680fddd5f1fa5b17fa0947d7b8031b1a48091' AND item_id<>'art_hubei_hg_v1_geo_p08_q08_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q08_r2', 'geo', '地理要素与采分默写', '拓展3 长江流域的协作开发和环境保护 · 要点2', '污染传播时段估计需结合实时水位、流速和支流________。', '污染传播时段估计需结合实时水位、流速和支流来水。', '题目坐标：第8套第8题，第1节 流域内协调发展 P60。', '基础', 75, 'senior_geo_c23_i6', 'art_hubei_hg_v1_geo_p08_q08', 'art_hubei_hg_v1', '4520a736964477dd479ef6ccf3970098ac5782aa59386e43e603bd2da12f4631'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q08' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c23_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_631804f3848a203f')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q08_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q08'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4520a736964477dd479ef6ccf3970098ac5782aa59386e43e603bd2da12f4631' AND item_id<>'art_hubei_hg_v1_geo_p08_q08_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q09', 'senior', 'geo', 'senior_geo_c26_i2', '中等', '选择', '长江中游某支流发生一次化学仓库雨后泄漏。污染事件先在上游甲县监测到，下游乙县取水口约数小时后检出同类污染物。下游河段流速较慢，若支流来水突然增加则污染峰出现时刻会改变。
中长期改造哪项最有助于降低类似暴雨时泄漏风险？', '["A. 将容器搬到更靠河的露天低地","B. 切断区域所有污染事件通报","C. 固定年度观测一次并拆除事故池","D. 危险品储运做隔雨和围堰截流设施，结合联动应急演练"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境安全与国家安全」所考的过程或区域联系。 环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。

【图文信息解码（审题破局点）】
材料与设问：长江中游某支流发生一次化学仓库雨后泄漏。污染事件先在上游甲县监测到，下游乙县取水口约数小时后检出同类污染物。下游河段流速较慢，若支流来水突然增加则污染峰出现时刻会改变。
中长期改造哪项最有助于降低类似暴雨时泄漏风险？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
以遮雨和截流控制冲刷径流 → 泄漏物被限制在场内 → 降低进入河网的概率。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。同时减少泄漏入河通路，并提升发现和响应能力。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜暴雨冲入河道风险更大。
B项｜尺度错判｜降低早期响应速度。
C项｜条件忽略｜难以经受短时强雨突发风险。
D项｜正确依据｜同时减少泄漏入河通路，并提升发现和响应能力。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第3章 环境安全与国家安全 · 第1节 环境安全对国家安全的影响 · P58 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节环境安全对国家安全的影响】知识2 环境安全问题对国家安全的影响及其应对」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。同时减少泄漏入河通路，并提升发现和响应能力。
危险品场地雨污应分流，并设置封控和事故________设施。｜参考：截流收集
环境安全治理常同时包括源头防控、监测预警与应急________。｜参考：处置

【相关知识点】
专题26 环境安全与国家安全 · 【第一节环境安全对国家安全的影响】知识2 环境安全问题对国家安全的影响及其应对。复盘可沿「以遮雨和截流控制冲刷径流」回到题干，比对其是否支持「降低进入河网的概率」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_8bda18b0159e7090', '长江中游某支流发生一次化学仓库雨后泄漏污染事件先在上游甲县监测到下游乙县取水口约数小时后检出同类污染物下游河段流速较慢若支流来水突然增加则污染峰出现时刻会改变中长期改造哪项最有助于降低类似暴雨时泄漏风险'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q09' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_8bda18b0159e7090' AND q_id<>'art_hubei_hg_v1_geo_p08_q09');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q09_r1', 'geo', '地理要素与采分默写', '知识2 环境安全问题对国家安全的影响及其应对 · 要点1', '危险品场地雨污应分流，并设置封控和事故________设施。', '危险品场地雨污应分流，并设置封控和事故截流收集设施。', '题目坐标：第8套第9题，第1节 环境安全对国家安全的影响 P58。', '基础', 75, 'senior_geo_c26_i2', 'art_hubei_hg_v1_geo_p08_q09', 'art_hubei_hg_v1', '98ba0970347d66e9ce6c7d3943150b1fd0398e68687158dd41ff30f2eba94719'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_8bda18b0159e7090')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q09_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='98ba0970347d66e9ce6c7d3943150b1fd0398e68687158dd41ff30f2eba94719' AND item_id<>'art_hubei_hg_v1_geo_p08_q09_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q09_r2', 'geo', '地理要素与采分默写', '知识2 环境安全问题对国家安全的影响及其应对 · 要点2', '环境安全治理常同时包括源头防控、监测预警与应急________。', '环境安全治理常同时包括源头防控、监测预警与应急处置。', '题目坐标：第8套第9题，第1节 环境安全对国家安全的影响 P58。', '基础', 75, 'senior_geo_c26_i2', 'art_hubei_hg_v1_geo_p08_q09', 'art_hubei_hg_v1', '568afbcd5a99f6d77dd93f93aa999a44adde6d61fbd3446f435f4744c7d5f7e3'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q09' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c26_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_8bda18b0159e7090')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q09_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q09'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='568afbcd5a99f6d77dd93f93aa999a44adde6d61fbd3446f435f4744c7d5f7e3' AND item_id<>'art_hubei_hg_v1_geo_p08_q09_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q10', 'senior', 'geo', 'senior_geo_c20_i6', '基础', '选择', '一县农业发展调查发现，东部近中心城的镇群农产品能直接进入订单加工网络，西部山区同样产品一般就地零售；震后修复公路后，西镇与全县中心冷链点之间通行时间缩短，但高山上的适耕面积未增加。
两个子区域在初始阶段联系强度不同，主要证据是什么？', '["A. 产品进入加工网络的尺度不同，并与可达性差别对应","B. 两地产品不同所以无法比较","C. 山区适耕面积必定为零","D. 区域联系主要等同于经度差"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「区域与区域发展」所考的过程或区域联系。 区域比较必须有相同的观察尺度和可比对象。区域属性取决于研究目的，应从自然和社会经济条件分析联系，而非把行政边界当成现象突变线。

【图文信息解码（审题破局点）】
材料与设问：一县农业发展调查发现，东部近中心城的镇群农产品能直接进入订单加工网络，西部山区同样产品一般就地零售；震后修复公路后，西镇与全县中心冷链点之间通行时间缩短，但高山上的适耕面积未增加。
两个子区域在初始阶段联系强度不同，主要证据是什么？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
子区域可达性不同 → 跨区产销联系有强弱 → 形成差异化市场范围。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。近城地区更易连入中心加工销路，山区主要就地零售。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜近城地区更易连入中心加工销路，山区主要就地零售。
B项｜因果倒置｜材料明确同样产品。
C项｜尺度错判｜只给可达性差异和通路，没有无耕地的证据。
D项｜条件忽略｜实际跨区关系由交通、产业等决定。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第1章 区域与区域发展 · 第2节 区域整体性和关联性 · P7 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节区域整体性和关联性】知识2 区域差异与区域关联性」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。近城地区更易连入中心加工销路，山区主要就地零售。
区域关联性可通过货物流或人口流等________衡量。｜参考：要素联系
就地零售与进入区域网络反映产品的市场________不同。｜参考：范围

【相关知识点】
专题20 区域与区域发展 · 【第二节区域整体性和关联性】知识2 区域差异与区域关联性。复盘可沿「子区域可达性不同」回到题干，比对其是否支持「形成差异化市场范围」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_082f0c34de0c0800', '一县农业发展调查发现东部近中心城的镇群农产品能直接进入订单加工网络西部山区同样产品一般就地零售震后修复公路后西镇与全县中心冷链点之间通行时间缩短但高山上的适耕面积未增加两个子区域在初始阶段联系强度不同主要证据是什么'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q10' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_082f0c34de0c0800' AND q_id<>'art_hubei_hg_v1_geo_p08_q10');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q10_r1', 'geo', '地理要素与采分默写', '知识2 区域差异与区域关联性 · 要点1', '区域关联性可通过货物流或人口流等________衡量。', '区域关联性可通过货物流或人口流等要素联系衡量。', '题目坐标：第8套第10题，第2节 区域整体性和关联性 P7。', '基础', 75, 'senior_geo_c20_i6', 'art_hubei_hg_v1_geo_p08_q10', 'art_hubei_hg_v1', '50aa3499c4a710991af97e5082439ee74a3bfdf9c1776e87eb8a04204d5cf6b2'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c20_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_082f0c34de0c0800')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q10_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='50aa3499c4a710991af97e5082439ee74a3bfdf9c1776e87eb8a04204d5cf6b2' AND item_id<>'art_hubei_hg_v1_geo_p08_q10_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q10_r2', 'geo', '地理要素与采分默写', '知识2 区域差异与区域关联性 · 要点2', '就地零售与进入区域网络反映产品的市场________不同。', '就地零售与进入区域网络反映产品的市场范围不同。', '题目坐标：第8套第10题，第2节 区域整体性和关联性 P7。', '基础', 75, 'senior_geo_c20_i6', 'art_hubei_hg_v1_geo_p08_q10', 'art_hubei_hg_v1', '69061cba7e0e3e8039d7dc020047527459be6aa6eebe641f69c41eccfd25787b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q10' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c20_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_082f0c34de0c0800')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q10_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q10'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='69061cba7e0e3e8039d7dc020047527459be6aa6eebe641f69c41eccfd25787b' AND item_id<>'art_hubei_hg_v1_geo_p08_q10_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q11', 'senior', 'geo', 'senior_geo_c22_i4', '基础', '选择', '一县农业发展调查发现，东部近中心城的镇群农产品能直接进入订单加工网络，西部山区同样产品一般就地零售；震后修复公路后，西镇与全县中心冷链点之间通行时间缩短，但高山上的适耕面积未增加。
冷链点对西镇可产生哪类中心辐射作用？', '["A. 直接让西镇海拔降低","B. 向西镇提供收购、检测、周转等服务，连接外部市场","C. 要求所有果品必须在西镇停产","D. 农村不可能分享加工和配送资源"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「城市、产业与区域发展」所考的过程或区域联系。 城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。

【图文信息解码（审题破局点）】
材料与设问：一县农业发展调查发现，东部近中心城的镇群农产品能直接进入订单加工网络，西部山区同样产品一般就地零售；震后修复公路后，西镇与全县中心冷链点之间通行时间缩短，但高山上的适耕面积未增加。
冷链点对西镇可产生哪类中心辐射作用？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
城镇物流设施集聚 → 公路降低西镇通行时耗 → 高等级物流服务可达范围扩展。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。中心集中高层级流通服务，交通改善令其能服务更远地区。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜网络功能不改变地形。
B项｜正确依据｜中心集中高层级流通服务，交通改善令其能服务更远地区。
C项｜尺度错判｜辐射可帮助生产与扩大销路。
D项｜条件忽略｜交通好转和代理服务可以转移部分城镇职能。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修2《区域发展》 · 第3章 城市、产业与区域发展 · 第1节 城市的辐射功能 · P40 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节城市的辐射功能】拓展2 上海市的辐射功能」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。中心集中高层级流通服务，交通改善令其能服务更远地区。
中心城的物流职能向周边地区扩展属于________效应。｜参考：辐射
衡量山区是否连入物流网络可比较至集配点的________。｜参考：通达时间

【相关知识点】
专题22 城市、产业与区域发展 · 【第一节城市的辐射功能】拓展2 上海市的辐射功能。复盘可沿「城镇物流设施集聚」回到题干，比对其是否支持「高等级物流服务可达范围扩展」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_32f93b7d1141feff', '一县农业发展调查发现东部近中心城的镇群农产品能直接进入订单加工网络西部山区同样产品一般就地零售震后修复公路后西镇与全县中心冷链点之间通行时间缩短但高山上的适耕面积未增加冷链点对西镇可产生哪类中心辐射作用'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q11' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_32f93b7d1141feff' AND q_id<>'art_hubei_hg_v1_geo_p08_q11');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q11_r1', 'geo', '地理要素与采分默写', '拓展2 上海市的辐射功能 · 要点1', '中心城的物流职能向周边地区扩展属于________效应。', '中心城的物流职能向周边地区扩展属于辐射效应。', '题目坐标：第8套第11题，第1节 城市的辐射功能 P40。', '基础', 75, 'senior_geo_c22_i4', 'art_hubei_hg_v1_geo_p08_q11', 'art_hubei_hg_v1', '8c49a5612edb4bfbce4103e0a67735b0cda1042aab4e649b185119647fa57d1e'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_32f93b7d1141feff')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q11_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='8c49a5612edb4bfbce4103e0a67735b0cda1042aab4e649b185119647fa57d1e' AND item_id<>'art_hubei_hg_v1_geo_p08_q11_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q11_r2', 'geo', '地理要素与采分默写', '拓展2 上海市的辐射功能 · 要点2', '衡量山区是否连入物流网络可比较至集配点的________。', '衡量山区是否连入物流网络可比较至集配点的通达时间。', '题目坐标：第8套第11题，第1节 城市的辐射功能 P40。', '基础', 75, 'senior_geo_c22_i4', 'art_hubei_hg_v1_geo_p08_q11', 'art_hubei_hg_v1', '9d041ba398c24e70f08795b3127c68c4e60e786662d84f019702283d0cf79f1b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q11' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c22_i4' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_32f93b7d1141feff')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q11_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q11'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='9d041ba398c24e70f08795b3127c68c4e60e786662d84f019702283d0cf79f1b' AND item_id<>'art_hubei_hg_v1_geo_p08_q11_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q12', 'senior', 'geo', 'senior_geo_c12_i6', '中等', '选择', '一县农业发展调查发现，东部近中心城的镇群农产品能直接进入订单加工网络，西部山区同样产品一般就地零售；震后修复公路后，西镇与全县中心冷链点之间通行时间缩短，但高山上的适耕面积未增加。
交通改善后若计划扩大优质农产品供给，怎样与西镇自然条件匹配？', '["A. 把高风险陡坡全部开垦才可能增加销量","B. 扩大市场后完全不再考虑自然条件","C. 强制用鲜果原地长期常温不做保鲜","D. 优先提高既有适耕地质量与保鲜效率，避免为增产盲目上坡开垦"]', 'D', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「产业区位因素」所考的过程或区域联系。 产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。

【图文信息解码（审题破局点）】
材料与设问：一县农业发展调查发现，东部近中心城的镇群农产品能直接进入订单加工网络，西部山区同样产品一般就地零售；震后修复公路后，西镇与全县中心冷链点之间通行时间缩短，但高山上的适耕面积未增加。
交通改善后若计划扩大优质农产品供给，怎样与西镇自然条件匹配？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
销路变好但适耕面积稳定 → 对现有耕地提质、产后减损 → 不盲目扩大生态敏感区耕作。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。可达性改善不改变适宜耕地面积，应通过提质与减损满足市场。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜易造成侵蚀风险，流通改善本身可使商品量增大。
B项｜尺度错判｜耕作仍受坡度土层等约束。
C项｜条件忽略｜会削弱商品速运优势。
D项｜正确依据｜可达性改善不改变适宜耕地面积，应通过提质与减损满足市场。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第3章 产业区位因素 · 第1节 农业区位因素及其变化 · P54 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「农业区位选择的分析思路」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。可达性改善不改变适宜耕地面积，应通过提质与减损满足市场。
交通改善可扩大市场范围，却不会自动扩大________面积。｜参考：适耕地
山区农业扩产可优先考虑单位产量、品质及产后________。｜参考：减损

【相关知识点】
专题12 产业区位因素 · 拓展3 农业区位选择的分析思路。复盘可沿「销路变好但适耕面积稳定」回到题干，比对其是否支持「不盲目扩大生态敏感区耕作」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_80639a739aa28e8b', '一县农业发展调查发现东部近中心城的镇群农产品能直接进入订单加工网络西部山区同样产品一般就地零售震后修复公路后西镇与全县中心冷链点之间通行时间缩短但高山上的适耕面积未增加交通改善后若计划扩大优质农产品供给怎样与西镇自然条件匹配'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q12' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_80639a739aa28e8b' AND q_id<>'art_hubei_hg_v1_geo_p08_q12');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q12_r1', 'geo', '地理要素与采分默写', '拓展3 农业区位选择的分析思路 · 要点1', '交通改善可扩大市场范围，却不会自动扩大________面积。', '交通改善可扩大市场范围，却不会自动扩大适耕地面积。', '题目坐标：第8套第12题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i6', 'art_hubei_hg_v1_geo_p08_q12', 'art_hubei_hg_v1', '2b4018ada36402363ea7b62153f80e3047a97a990551f6f56ddcbf5fe9626246'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_80639a739aa28e8b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q12_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='2b4018ada36402363ea7b62153f80e3047a97a990551f6f56ddcbf5fe9626246' AND item_id<>'art_hubei_hg_v1_geo_p08_q12_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q12_r2', 'geo', '地理要素与采分默写', '拓展3 农业区位选择的分析思路 · 要点2', '山区农业扩产可优先考虑单位产量、品质及产后________。', '山区农业扩产可优先考虑单位产量、品质及产后减损。', '题目坐标：第8套第12题，第1节 农业区位因素及其变化 P54。', '基础', 75, 'senior_geo_c12_i6', 'art_hubei_hg_v1_geo_p08_q12', 'art_hubei_hg_v1', 'fffc655f6a15f806eaf88861e57076160e51fa24e7f2e28f5fb5bbcd40f26e92'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q12' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c12_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_80639a739aa28e8b')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q12_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q12'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='fffc655f6a15f806eaf88861e57076160e51fa24e7f2e28f5fb5bbcd40f26e92' AND item_id<>'art_hubei_hg_v1_geo_p08_q12_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q13', 'senior', 'geo', 'senior_geo_c25_i17', '基础', '选择', '一处沿海新区拟规划海堤以外的工程。甲方案通过新能源配套和储能为港区供电，施工区避让敏感滩涂；乙方案在渔场作业带全面围海并增设高耗能仓储；地区另准备建设海上生态监测与联合应急平台。
比较两方案，哪项最体现拓展海洋空间资源同时兼顾资源保障？', '["A. 甲依法组织适宜海域新能源并避让重要生境","B. 乙扩张围海面积越多则海洋资源越安全","C. 只需考虑地块价格，无需考查海洋动力","D. 所有海洋空间开发均与能源保障无关"]', 'A', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「资源安全与国家安全」所考的过程或区域联系。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：一处沿海新区拟规划海堤以外的工程。甲方案通过新能源配套和储能为港区供电，施工区避让敏感滩涂；乙方案在渔场作业带全面围海并增设高耗能仓储；地区另准备建设海上生态监测与联合应急平台。
比较两方案，哪项最体现拓展海洋空间资源同时兼顾资源保障？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
识别海域功能与敏感性 → 选址避让并配置储能 → 利用海洋空间且控制生态影响。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。海洋可提供空间和能量利用机会，敏感区避让降低开发代价。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜海洋可提供空间和能量利用机会，敏感区避让降低开发代价。
B项｜因果倒置｜可能破坏渔业生境，安全不是开发面积单一函数。
C项｜尺度错判｜围海工程会受潮汐、波浪和泥沙影响。
D项｜条件忽略｜海上利用可以为能源供给和设施布设提供机会。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第4节 海洋空间资源开发与国家安全 · P46 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第四节海洋空间资源开发与国家安全】知识2 对国家资源安全的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。海洋可提供空间和能量利用机会，敏感区避让降低开发代价。
海洋开发不仅利用资源本身，还占用重要的海域________。｜参考：空间
海上工程应把项目收益和对渔业生境的________纳入比较。｜参考：影响

【相关知识点】
专题25 资源安全与国家安全 · 【第四节海洋空间资源开发与国家安全】知识2 对国家资源安全的影响。复盘可沿「识别海域功能与敏感性」回到题干，比对其是否支持「利用海洋空间且控制生态影响」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_e280e36164da8599', '一处沿海新区拟规划海堤以外的工程甲方案通过新能源配套和储能为港区供电施工区避让敏感滩涂乙方案在渔场作业带全面围海并增设高耗能仓储地区另准备建设海上生态监测与联合应急平台比较两方案哪项最体现拓展海洋空间资源同时兼顾资源保障'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q13' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_e280e36164da8599' AND q_id<>'art_hubei_hg_v1_geo_p08_q13');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q13_r1', 'geo', '地理要素与采分默写', '知识2 对国家资源安全的影响 · 要点1', '海洋开发不仅利用资源本身，还占用重要的海域________。', '海洋开发不仅利用资源本身，还占用重要的海域空间。', '题目坐标：第8套第13题，第4节 海洋空间资源开发与国家安全 P46。', '基础', 75, 'senior_geo_c25_i17', 'art_hubei_hg_v1_geo_p08_q13', 'art_hubei_hg_v1', '54c212a39502314baddb3964c8d9ceff640907e98e582f9016ad82ff0b2a6305'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i17' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_e280e36164da8599')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q13_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='54c212a39502314baddb3964c8d9ceff640907e98e582f9016ad82ff0b2a6305' AND item_id<>'art_hubei_hg_v1_geo_p08_q13_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q13_r2', 'geo', '地理要素与采分默写', '知识2 对国家资源安全的影响 · 要点2', '海上工程应把项目收益和对渔业生境的________纳入比较。', '海上工程应把项目收益和对渔业生境的影响纳入比较。', '题目坐标：第8套第13题，第4节 海洋空间资源开发与国家安全 P46。', '基础', 75, 'senior_geo_c25_i17', 'art_hubei_hg_v1_geo_p08_q13', 'art_hubei_hg_v1', 'faeee50d6cb603109ce9f112f71996caee6e32f5f67f8d7e64e365c606968b40'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q13' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i17' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_e280e36164da8599')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q13_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q13'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='faeee50d6cb603109ce9f112f71996caee6e32f5f67f8d7e64e365c606968b40' AND item_id<>'art_hubei_hg_v1_geo_p08_q13_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q14', 'senior', 'geo', 'senior_geo_c14_i13', '基础', '选择', '一处沿海新区拟规划海堤以外的工程。甲方案通过新能源配套和储能为港区供电，施工区避让敏感滩涂；乙方案在渔场作业带全面围海并增设高耗能仓储；地区另准备建设海上生态监测与联合应急平台。
监测结合应急平台，最有利于实现哪种发展方向？', '["A. 放弃联合应急使产业推进更快更安全","B. 发展蓝色经济并强化生态和突发风险监管","C. 海域经济只需捕捞单一项目","D. 新建设施必然保证近岸生物终身无影响"]', 'B', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「环境与发展」所考的过程或区域联系。 分析人地关系关注资源利用强度、环境承载能力及反馈。措施要说明对象、作用方式与预期效果，并将局地改进与区域发展目标相联系。

【图文信息解码（审题破局点）】
材料与设问：一处沿海新区拟规划海堤以外的工程。甲方案通过新能源配套和储能为港区供电，施工区避让敏感滩涂；乙方案在渔场作业带全面围海并增设高耗能仓储；地区另准备建设海上生态监测与联合应急平台。
监测结合应急平台，最有利于实现哪种发展方向？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
海洋产业利用空间资源 → 平台提升监测与联动 → 平衡海域发展和生态安全。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。经济设施与区域公共监测共同布局，有助于长期治理。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜减少应急能力不保证安全。
B项｜正确依据｜经济设施与区域公共监测共同布局，有助于长期治理。
C项｜尺度错判｜海洋开发还有交通、能源等方向。
D项｜条件忽略｜需要监测与跟踪管理，不能作绝对判断。

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第5章 环境与发展 · 第3节 中国国家发展战略举例 · P109 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第三节中国国家发展战略举例】知识3 拓展蓝色经济空间」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。经济设施与区域公共监测共同布局，有助于长期治理。
蓝色经济发展应兼顾海洋资源利用和环境________。｜参考：保护
沿海高风险项目需要监测、早期预警与________机制。｜参考：联合应急

【相关知识点】
专题14 环境与发展 · 【第三节中国国家发展战略举例】知识3 拓展蓝色经济空间。复盘可沿「海洋产业利用空间资源」回到题干，比对其是否支持「平衡海域发展和生态安全」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_f980cd366e203fbe', '一处沿海新区拟规划海堤以外的工程甲方案通过新能源配套和储能为港区供电施工区避让敏感滩涂乙方案在渔场作业带全面围海并增设高耗能仓储地区另准备建设海上生态监测与联合应急平台监测结合应急平台最有利于实现哪种发展方向'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q14' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_f980cd366e203fbe' AND q_id<>'art_hubei_hg_v1_geo_p08_q14');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q14_r1', 'geo', '地理要素与采分默写', '知识3 拓展蓝色经济空间 · 要点1', '蓝色经济发展应兼顾海洋资源利用和环境________。', '蓝色经济发展应兼顾海洋资源利用和环境保护。', '题目坐标：第8套第14题，第3节 中国国家发展战略举例 P109。', '基础', 75, 'senior_geo_c14_i13', 'art_hubei_hg_v1_geo_p08_q14', 'art_hubei_hg_v1', 'b07adecc6e25dae69e04b4773c70847ebaef104dbcf62e5729d226ed2022a502'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_f980cd366e203fbe')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q14_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='b07adecc6e25dae69e04b4773c70847ebaef104dbcf62e5729d226ed2022a502' AND item_id<>'art_hubei_hg_v1_geo_p08_q14_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q14_r2', 'geo', '地理要素与采分默写', '知识3 拓展蓝色经济空间 · 要点2', '沿海高风险项目需要监测、早期预警与________机制。', '沿海高风险项目需要监测、早期预警与联合应急机制。', '题目坐标：第8套第14题，第3节 中国国家发展战略举例 P109。', '基础', 75, 'senior_geo_c14_i13', 'art_hubei_hg_v1_geo_p08_q14', 'art_hubei_hg_v1', '45d174a38d6b82358d0e0f03193ebc842f0fa86ecb56164026fbe4dc9ea20497'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q14' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c14_i13' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_f980cd366e203fbe')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q14_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q14'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='45d174a38d6b82358d0e0f03193ebc842f0fa86ecb56164026fbe4dc9ea20497' AND item_id<>'art_hubei_hg_v1_geo_p08_q14_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q15', 'senior', 'geo', 'senior_geo_c27_i9', '中等', '选择', '一处沿海新区拟规划海堤以外的工程。甲方案通过新能源配套和储能为港区供电，施工区避让敏感滩涂；乙方案在渔场作业带全面围海并增设高耗能仓储；地区另准备建设海上生态监测与联合应急平台。
若上游与邻近沿海地区也共享污染应急协议，其最直接价值是？', '["A. 让河流从此无法入海","B. 用行政边界代替实时监测","C. 跨界信息通报和处置联动，减少突发事件沿水体扩散的损失","D. 自动取消企业的源头责任"]', 'C', '【区域定位与空间尺度】
以题干给出的观察范围为准，落到「保障国家安全的资源、环境战略与行动」所考的过程或区域联系。 采取资源与环境战略时，同时考虑近期可实施性和长期恢复。措施宜明确空间单元及其管理对象，避免仅用不具操作对象的泛化口号。

【图文信息解码（审题破局点）】
材料与设问：一处沿海新区拟规划海堤以外的工程。甲方案通过新能源配套和储能为港区供电，施工区避让敏感滩涂；乙方案在渔场作业带全面围海并增设高耗能仓储；地区另准备建设海上生态监测与联合应急平台。
若上游与邻近沿海地区也共享污染应急协议，其最直接价值是？
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
跨域事件影响可能外溢 → 提前设置联合监测和通报 → 减少上下游及近岸暴露。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。污染可随河流海域跨界，联动可缩短响应时间。

【选项逐一诊断与命题陷阱拆解】
A项｜因果倒置｜协议不改变自然水系。
B项｜尺度错判｜污染不会因为行政边界停止。
C项｜正确依据｜污染可随河流海域跨界，联动可缩短响应时间。
D项｜条件忽略｜联动不替代污染方责任。

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第4章 保障国家安全的资源、环境战略与行动 · 第2节 国家战略与政策 · P99 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节国家战略与政策】拓展2 保护环境领域国家安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。污染可随河流海域跨界，联动可缩短响应时间。
跨区域污染防控的核心做法之一是事前约定________流程。｜参考：信息通报
应急联动要明确处置职责、资源调配和监测________。｜参考：分工

【相关知识点】
专题27 保障国家安全的资源、环境战略与行动 · 【第二节国家战略与政策】拓展2 保护环境领域国家安全。复盘可沿「跨域事件影响可能外溢」回到题干，比对其是否支持「减少上下游及近岸暴露」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_93fecaa91c11b793', '一处沿海新区拟规划海堤以外的工程甲方案通过新能源配套和储能为港区供电施工区避让敏感滩涂乙方案在渔场作业带全面围海并增设高耗能仓储地区另准备建设海上生态监测与联合应急平台若上游与邻近沿海地区也共享污染应急协议其最直接价值是'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q15' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_93fecaa91c11b793' AND q_id<>'art_hubei_hg_v1_geo_p08_q15');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q15_r1', 'geo', '地理要素与采分默写', '拓展2 保护环境领域国家安全 · 要点1', '跨区域污染防控的核心做法之一是事前约定________流程。', '跨区域污染防控的核心做法之一是事前约定信息通报流程。', '题目坐标：第8套第15题，第2节 国家战略与政策 P99。', '基础', 75, 'senior_geo_c27_i9', 'art_hubei_hg_v1_geo_p08_q15', 'art_hubei_hg_v1', 'edf200b365ab453471771aa0e0b269abd037d65e145bb2d15fc847c5a2fc4cb6'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_93fecaa91c11b793')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q15_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='edf200b365ab453471771aa0e0b269abd037d65e145bb2d15fc847c5a2fc4cb6' AND item_id<>'art_hubei_hg_v1_geo_p08_q15_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q15_r2', 'geo', '地理要素与采分默写', '拓展2 保护环境领域国家安全 · 要点2', '应急联动要明确处置职责、资源调配和监测________。', '应急联动要明确处置职责、资源调配和监测分工。', '题目坐标：第8套第15题，第2节 国家战略与政策 P99。', '基础', 75, 'senior_geo_c27_i9', 'art_hubei_hg_v1_geo_p08_q15', 'art_hubei_hg_v1', '3b953b7b5ad599556be403bc0efc212abb31280855b9aabe3ba3ef8c34839234'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q15' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c27_i9' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_93fecaa91c11b793')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q15_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q15'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='3b953b7b5ad599556be403bc0efc212abb31280855b9aabe3ba3ef8c34839234' AND item_id<>'art_hubei_hg_v1_geo_p08_q15_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q16', 'senior', 'geo', 'senior_geo_c17_i2', '中等', '解答', '江汉平原某日受到北半球温带低压系统影响。
教学模拟天气资料：近地面等压线为闭合圈，中心996 hPa，外围1008 hPa；中心附近多云有雨，空气总体由外围向中心流入。系统移走后气压回升，雨势减弱。
（1）判定系统名称，说明近地面气流的旋转和水平运动。（6分）
（2）解读中心附近的升降气流、降水及系统移出后的变化。（6分）
（3）给农业作业、城市预警和站网监测各提出一项合理做法。（6分）', '[]', '（1）闭合等压线中心气压低于外围，判为低压系统【2分】；受地转偏向影响，北半球气旋近地面逆时针旋转【2分】；摩擦使风斜穿等压线，由外围流向中心【2分】
（2）近地面气流辐合被迫上升、冷却凝结成云，条件合适可降水【2分】；低压中心移动离开后，站点气压回升【2分】；低压辐合抬升作用移开，雨势削弱【2分】
（3）提前清理农田排水沟，调整采收与喷药时间【2分】；按降雨实况和地势风险发布低洼积水预警【2分】；按时次比较气压中心和风场变化，追踪系统移动【2分】', '【区域定位与空间尺度】
江汉平原某日受到北半球温带低压系统影响。 先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。

【图文信息解码（审题破局点）】
材料与设问：江汉平原某日受到北半球温带低压系统影响。
教学模拟天气资料：近地面等压线为闭合圈，中心996 hPa，外围1008 hPa；中心附近多云有雨，空气总体由外围向中心流入。系统移走后气压回升，雨势减弱。
过程图用于串联因果。观察条件、方位与数值以原题为准。

【地理过程与因果链推演（综合思维）】
闭合等压线中心气压较低 → 北半球近地风逆时针辐合，空气上升冷却 → 有云雨，系统移走后气压回升和雨势减弱。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。闭合等压线中心气压较低 → 北半球近地风逆时针辐合，空气上升冷却 → 有云雨，系统移走后气压回升和雨势减弱

【评分细则拆解与踩点诊断】
第1问【6分】 判定系统名称，说明近地面气流的旋转和水平运动。
中心996 hPa，外围1008 hPa → 低压中心 → 闭合等压线中心气压低于外围，判为低压系统【2分】
北半球温带低压系统 → 逆时针旋转 → 受地转偏向影响，北半球气旋近地面逆时针旋转【2分】
由外围向中心流入 → 近地面辐合 → 摩擦使风斜穿等压线，由外围流向中心【2分】
第2问【6分】 解读中心附近的升降气流、降水及系统移出后的变化。
中心附近多云有雨 → 上升绝热冷却 → 近地面气流辐合被迫上升、冷却凝结成云，条件合适可降水【2分】
系统移走后气压回升 → 低压离境 → 低压中心移动离开后，站点气压回升【2分】
雨势减弱 → 天气响应 → 低压辐合抬升作用移开，雨势削弱【2分】
第3问【6分】 给农业作业、城市预警和站网监测各提出一项合理做法。
多云有雨 → 雨前排水 → 提前清理农田排水沟，调整采收与喷药时间【2分】
江汉平原 → 短时强雨预警 → 按降雨实况和地势风险发布低洼积水预警【2分】
等压线为闭合圈 → 气压站网 → 按时次比较气压中心和风场变化，追踪系统移动【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修1《自然地理基础》 · 第3章 大气的运动 · 第1节 常见天气系统 · P42 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第一节常见天气系统】知识2 低气压(气旋)与高气压(反气旋)」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。闭合等压线中心气压较低 → 北半球近地风逆时针辐合，空气上升冷却 → 有云雨，系统移走后气压回升和雨势减弱
北半球气旋近地面气流为________旋转并向中心辐合｜参考：逆时针
气旋中心附近的垂直空气运动以________为主｜参考：上升

【相关知识点】
专题17 大气的运动 · 【第一节常见天气系统】知识2 低气压(气旋)与高气压(反气旋)。复盘可沿「闭合等压线中心气压较低」回到题干，比对其是否支持「有云雨，系统移走后气压回升和雨势减弱」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_ddc74b271ffa5f65', '江汉平原某日受到北半球温带低压系统影响教学模拟天气资料近地面等压线为闭合圈中心#hpa外围#hpa中心附近多云有雨空气总体由外围向中心流入系统移走后气压回升雨势减弱#判定系统名称说明近地面气流的旋转和水平运动#分#解读中心附近的升降气流降水及系统移出后的变化#分#给农业作业城市预警和站网监测各提出一项合理做法#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q16' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_ddc74b271ffa5f65' AND q_id<>'art_hubei_hg_v1_geo_p08_q16');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q16_r1', 'geo', '地理要素与采分默写', '知识2 低气压(气旋)与高气压(反气旋) · 要点1', '北半球气旋近地面气流为________旋转并向中心辐合', '北半球气旋近地面气流为逆时针旋转并向中心辐合', '题目坐标：第8套第16题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i2', 'art_hubei_hg_v1_geo_p08_q16', 'art_hubei_hg_v1', '0e37096b6ebb90b15ce4b157ad00eb3536670cfe6fb4e5234a58299b7664102c'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_ddc74b271ffa5f65')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q16_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0e37096b6ebb90b15ce4b157ad00eb3536670cfe6fb4e5234a58299b7664102c' AND item_id<>'art_hubei_hg_v1_geo_p08_q16_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q16_r2', 'geo', '地理要素与采分默写', '知识2 低气压(气旋)与高气压(反气旋) · 要点2', '气旋中心附近的垂直空气运动以________为主', '气旋中心附近的垂直空气运动以上升为主', '题目坐标：第8套第16题，第1节 常见天气系统 P42。', '基础', 75, 'senior_geo_c17_i2', 'art_hubei_hg_v1_geo_p08_q16', 'art_hubei_hg_v1', 'a059155c92e2cff9746ca0d23a54f3fce6cca1e11aa8e9fd271e7ac6612e8ced'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q16' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c17_i2' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_ddc74b271ffa5f65')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q16_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q16'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='a059155c92e2cff9746ca0d23a54f3fce6cca1e11aa8e9fd271e7ac6612e8ced' AND item_id<>'art_hubei_hg_v1_geo_p08_q16_r2');

INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
SELECT 'kb_art_hubei_hg_v1_geo_p08_q16_svg', 'senior', 'geo', 'senior_geo_c17_i2', '地理过程图解', '湖北新高考风格原创模拟·高中地理·第08套第16题 · 过程图解', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="北半球低压的逆时针辐合与上升气流">
  <title>北半球低压的逆时针辐合与上升气流</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#246887"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ae472c"/></marker></defs>
  <g font-size="14" font-family="sans-serif"><circle cx="224" cy="114" r="81" fill="none" stroke="#88a5ad"/><circle cx="224" cy="114" r="57" fill="none" stroke="#88a5ad"/>
     <circle cx="224" cy="114" r="22" fill="#d8edf7" stroke="#183b4b"/>
     <path d="M251 44Q200 34 177 69" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M295 136Q305 82 268 66" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M195 184Q247 195 270 159" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/><path d="M153 92Q143 144 180 168" fill="none" stroke="#246887" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#blueArrow)"/>
     <text x="216" y="120" fill="#183b4b">低</text><path d="M386 161V78" fill="none" stroke="#ae472c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#warmArrow)"/><text x="402" y="104" fill="#ae472c">气流上升冷却</text>
     <text x="372" y="54" fill="#183b4b">中心气压 996 hPa</text><text x="373" y="185" fill="#183b4b">外围气压 1008 hPa</text><text x="116" y="214" fill="#183b4b">逆时针辐合</text></g></svg>', '湖北新高考风格原创模拟·高中地理·第08套'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q16' AND stage='senior' AND subject_key='geo' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套')
AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id='kb_art_hubei_hg_v1_geo_p08_q16_svg' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'));

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q17', 'senior', 'geo', 'senior_geo_c13_i8', '中等', '解答', '湖北某丘陵县接入高铁后观察车站、县城和乡镇间的发展变化。
教学模拟资料：到核心城市出行时间由150分钟减至55分钟，车站位于县城东侧；县城旅游商家增加，但远离站点的乡镇班车频率低，一些居民倾向去中心城市购物。
（1）指出高铁开通对时间、县城旅游和站点布局的三项作用。（6分）
（2）解释县城和远站乡镇收益差异与虹吸效应。（6分）
（3）从城乡交通、地方产品和县域空间规划提出措施。（6分）', '[]', '（1）高铁提升县域与核心城市的人员联系和可达性【2分】；游客来访更便利，住宿、餐饮、游览等需求可能增加【2分】；东侧站点周边成为新的出行和部分服务集聚节点【2分】
（2）乡镇接驳不便削弱高铁节省的出行时间【2分】；中心城市服务规模和品质优势可吸走部分县域消费【2分】；靠近车站地点更易获得客流和投资，不能推断全县同等受益【2分】
（3）组织乡镇公交和高铁时刻衔接，改善换乘覆盖【2分】；突出地方产品、文化和景观体验，提高客流留存【2分】；按建设边界安排站点及交通配套，防止沿线低效扩张【2分】', '【区域定位与空间尺度】
湖北某丘陵县接入高铁后观察车站、县城和乡镇间的发展变化。 交通影响要指出联系的是哪些节点、运输什么和通达性如何改变。线路布局兼顾需求、工程条件和环境约束，不能仅凭直线距离判断实际成本。

【图文信息解码（审题破局点）】
材料与设问：湖北某丘陵县接入高铁后观察车站、县城和乡镇间的发展变化。
教学模拟资料：到核心城市出行时间由150分钟减至55分钟，车站位于县城东侧；县城旅游商家增加，但远离站点的乡镇班车频率低，一些居民倾向去中心城市购物。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
高铁缩短与核心城市的出行时间 → 站点客流带动县城服务，接驳条件造成区域差异 → 部分需求流入县城，另一些被中心城市吸引形成虹吸。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。高铁缩短与核心城市的出行时间 → 站点客流带动县城服务，接驳条件造成区域差异 → 部分需求流入县城，另一些被中心城市吸引形成虹吸

【评分细则拆解与踩点诊断】
第1问【6分】 指出高铁开通对时间、县城旅游和站点布局的三项作用。
150分钟减至55分钟 → 时间距离缩短 → 高铁提升县域与核心城市的人员联系和可达性【2分】
县城旅游商家增加 → 客流带动 → 游客来访更便利，住宿、餐饮、游览等需求可能增加【2分】
车站位于县城东侧 → 枢纽集聚 → 东侧站点周边成为新的出行和部分服务集聚节点【2分】
第2问【6分】 解释县城和远站乡镇收益差异与虹吸效应。
远离站点的乡镇班车频率低 → 末端可达性差异 → 乡镇接驳不便削弱高铁节省的出行时间【2分】
一些居民倾向去中心城市购物 → 虹吸效应 → 中心城市服务规模和品质优势可吸走部分县域消费【2分】
车站位于县城东侧 → 空间收益不均 → 靠近车站地点更易获得客流和投资，不能推断全县同等受益【2分】
第3问【6分】 从城乡交通、地方产品和县域空间规划提出措施。
班车频率低 → 城乡接驳 → 组织乡镇公交和高铁时刻衔接，改善换乘覆盖【2分】
县城旅游商家增加 → 本地差异化经营 → 突出地方产品、文化和景观体验，提高客流留存【2分】
车站位于县城东侧 → 空间统筹 → 按建设边界安排站点及交通配套，防止沿线低效扩张【2分】

【人教版高中地理教材溯源】
人教版高中地理 必修第二册 · 第4章 交通运输布局与区域发展 · 第2节 交通运输布局对区域发展的影响 · P87 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节交通运输布局对区域发展的影响】拓展1 交通运输布局对区域发展的影响」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。高铁缩短与核心城市的出行时间 → 站点客流带动县城服务，接驳条件造成区域差异 → 部分需求流入县城，另一些被中心城市吸引形成虹吸
第2问 原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。
第3问 措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。
高铁车站对乡镇的服务效果取决于末端公交________｜参考：接驳
更高等级城市吸引周边消费和要素集中，可形成________效应｜参考：虹吸

【相关知识点】
专题13 交通运输布局与区域发展 · 【第二节交通运输布局对区域发展的影响】拓展1 交通运输布局对区域发展的影响。复盘可沿「高铁缩短与核心城市的出行时间」回到题干，比对其是否支持「部分需求流入县城，另一些被中心城市吸引形成虹吸」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_a167c392d772adb6', '湖北某丘陵县接入高铁后观察车站县城和乡镇间的发展变化教学模拟资料到核心城市出行时间由#分钟减至#分钟车站位于县城东侧县城旅游商家增加但远离站点的乡镇班车频率低一些居民倾向去中心城市购物#指出高铁开通对时间县城旅游和站点布局的三项作用#分#解释县城和远站乡镇收益差异与虹吸效应#分#从城乡交通地方产品和县域空间规划提出措施#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q17' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_a167c392d772adb6' AND q_id<>'art_hubei_hg_v1_geo_p08_q17');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q17_r1', 'geo', '地理要素与采分默写', '拓展1 交通运输布局对区域发展的影响 · 要点1', '高铁车站对乡镇的服务效果取决于末端公交________', '高铁车站对乡镇的服务效果取决于末端公交接驳', '题目坐标：第8套第17题，第2节 交通运输布局对区域发展的影响 P87。', '基础', 75, 'senior_geo_c13_i8', 'art_hubei_hg_v1_geo_p08_q17', 'art_hubei_hg_v1', 'f93536488bc4c4017f1a8e3cbf68d0e1b682d02a82c732b11cad358069d703ea'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_a167c392d772adb6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q17_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='f93536488bc4c4017f1a8e3cbf68d0e1b682d02a82c732b11cad358069d703ea' AND item_id<>'art_hubei_hg_v1_geo_p08_q17_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q17_r2', 'geo', '地理要素与采分默写', '拓展1 交通运输布局对区域发展的影响 · 要点2', '更高等级城市吸引周边消费和要素集中，可形成________效应', '更高等级城市吸引周边消费和要素集中，可形成虹吸效应', '题目坐标：第8套第17题，第2节 交通运输布局对区域发展的影响 P87。', '基础', 75, 'senior_geo_c13_i8', 'art_hubei_hg_v1_geo_p08_q17', 'art_hubei_hg_v1', '4b9794666dccb581a8cb54c99228173747b6cc5a6bdb0acd1ba71824519638d4'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q17' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c13_i8' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_a167c392d772adb6')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q17_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q17'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='4b9794666dccb581a8cb54c99228173747b6cc5a6bdb0acd1ba71824519638d4' AND item_id<>'art_hubei_hg_v1_geo_p08_q17_r2');

INSERT OR REPLACE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, paper_region, review_status, text_hash, semantic_sig)
SELECT 'art_hubei_hg_v1_geo_p08_q18', 'senior', 'geo', 'senior_geo_c25_i6', '中等', '解答', '某石油进口区域面临供应来源及运输通道集中风险。
教学模拟年度表：总进口量500单位，最大单一来源国供应200单位；海运主要经过一处关键海峡；本地运输车辆石油消耗高，已有若干库存地与管道。
（1）算最大来源国进口份额，并说明两项供给暴露。（7分）
（2）分别解释来源中断、通道延误及消费结构对安全的影响。（6分）
（3）从进口部署、储备和消费转型三个方面提出方案。（6分）', '[]', '（1）写出200÷500、结果40%、写明占总进口比例，各1分【3分】；一国供应比例较高，其减供会大幅影响进口总量【2分】；海峡阻塞或灾害将同时波及多批运油船【2分】
（2）政治、贸易及生产变化可影响进口可得量和采购成本【2分】；绕航延长运程，推高运费和到货不确定性【2分】；运输行业耗油高，短期替代困难，使供应冲击扩散到经济运行【2分】
（3）发展多来源和多通道，利用管道与海运互补【2分】；建立合理库存和应急周转制度，缓冲短期中断【2分】；提高交通运输能效，推进电动化等替代方案，降低长期依赖【2分】', '【区域定位与空间尺度】
某石油进口区域面临供应来源及运输通道集中风险。 资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。

【图文信息解码（审题破局点）】
材料与设问：某石油进口区域面临供应来源及运输通道集中风险。
教学模拟年度表：总进口量500单位，最大单一来源国供应200单位；海运主要经过一处关键海峡；本地运输车辆石油消耗高，已有若干库存地与管道。
从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。

【地理过程与因果链推演（综合思维）】
石油进口来源和输入通道集中，交通耗油较高 → 供应波动或通道受阻通过物流向消费环节传递 → 多元来源、战略储备与降低需求依赖可提高能源韧性。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。石油进口来源和输入通道集中，交通耗油较高 → 供应波动或通道受阻通过物流向消费环节传递 → 多元来源、战略储备与降低需求依赖可提高能源韧性

【评分细则拆解与踩点诊断】
第1问【7分】 算最大来源国进口份额，并说明两项供给暴露。
总进口量500单位，最大单一来源国供应200单位 → 占比 → 写出200÷500、结果40%、写明占总进口比例，各1分【3分】
最大单一来源国 → 来源集中 → 一国供应比例较高，其减供会大幅影响进口总量【2分】
主要经过一处关键海峡 → 通道集中 → 海峡阻塞或灾害将同时波及多批运油船【2分】
第2问【6分】 分别解释来源中断、通道延误及消费结构对安全的影响。
最大单一来源国 → 外部风险传导 → 政治、贸易及生产变化可影响进口可得量和采购成本【2分】
关键海峡 → 物流时间波动 → 绕航延长运程，推高运费和到货不确定性【2分】
运输车辆石油消耗高 → 需求刚性 → 运输行业耗油高，短期替代困难，使供应冲击扩散到经济运行【2分】
第3问【6分】 从进口部署、储备和消费转型三个方面提出方案。
已有若干库存地与管道 → 进口多元化 → 发展多来源和多通道，利用管道与海运互补【2分】
库存地 → 战略储备 → 建立合理库存和应急周转制度，缓冲短期中断【2分】
运输车辆石油消耗高 → 消费结构转型 → 提高交通运输能效，推进电动化等替代方案，降低长期依赖【2分】

【人教版高中地理教材溯源】
人教版高中地理 选择性必修3《资源、环境与国家安全》 · 第2章 资源安全与国家安全 · 第2节 中国的能源安全 · P29 · 国家平台人教版高中地理。教材印刷页码，所列课或节的起始页。教材概念用来解释材料中「【第二节中国的能源安全】知识2 石油供需与我国能源安全」的变化。

【高考名师延展与思维升华】
授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。石油进口来源和输入通道集中，交通耗油较高 → 供应波动或通道受阻通过物流向消费环节传递 → 多元来源、战略储备与降低需求依赖可提高能源韧性
第2问 作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。
可缓冲石油短期断供的国家级库存措施称________｜参考：战略储备
避免过度依赖一个海峡需推进运输通道________｜参考：多元化

【相关知识点】
专题25 资源安全与国家安全 · 【第二节中国的能源安全】知识2 石油供需与我国能源安全。复盘可沿「石油进口来源和输入通道集中，交通耗油较高」回到题干，比对其是否支持「多元来源、战略储备与降低需求依赖可提高能源韧性」。若换了材料，需要重新确认主导条件。', '湖北新高考风格原创模拟·高中地理·第08套', '湖北原创模拟', 'approved', 'fp_afc21c616b260ae7', '某石油进口区域面临供应来源及运输通道集中风险教学模拟年度表总进口量#单位最大单一来源国供应#单位海运主要经过一处关键海峡本地运输车辆石油消耗高已有若干库存地与管道#算最大来源国进口份额并说明两项供给暴露#分#分别解释来源中断通道延误及消费结构对安全的影响#分#从进口部署储备和消费转型三个方面提出方案#分'
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q18' AND (stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT '湖北新高考风格原创模拟·高中地理·第08套'))
AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='geo' AND text_hash='fp_afc21c616b260ae7' AND q_id<>'art_hubei_hg_v1_geo_p08_q18');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q18_r1', 'geo', '地理要素与采分默写', '知识2 石油供需与我国能源安全 · 要点1', '可缓冲石油短期断供的国家级库存措施称________', '可缓冲石油短期断供的国家级库存措施称战略储备', '题目坐标：第8套第18题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i6', 'art_hubei_hg_v1_geo_p08_q18', 'art_hubei_hg_v1', '0947195fb2faa7ef110371b696d815aa5d939d70abc0e0752b1738396c7d7a48'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_afc21c616b260ae7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q18_r1' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='0947195fb2faa7ef110371b696d815aa5d939d70abc0e0752b1738396c7d7a48' AND item_id<>'art_hubei_hg_v1_geo_p08_q18_r1');

INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash)
SELECT 'art_hubei_hg_v1_geo_p08_q18_r2', 'geo', '地理要素与采分默写', '知识2 石油供需与我国能源安全 · 要点2', '避免过度依赖一个海峡需推进运输通道________', '避免过度依赖一个海峡需推进运输通道多元化', '题目坐标：第8套第18题，第2节 中国的能源安全 P29。', '基础', 75, 'senior_geo_c25_i6', 'art_hubei_hg_v1_geo_p08_q18', 'art_hubei_hg_v1', '34b294df60727b6b3e3d9ab12b07a5f978ebd50403e3cd83fb8388c1e425da4b'
WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id='art_hubei_hg_v1_geo_p08_q18' AND stage='senior' AND subject_key='geo' AND manual_node_id='senior_geo_c25_i6' AND source_file_name='湖北新高考风格原创模拟·高中地理·第08套' AND text_hash='fp_afc21c616b260ae7')
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id='art_hubei_hg_v1_geo_p08_q18_r2' AND (subject_key<>'geo' OR source_type<>'art_hubei_hg_v1' OR source_q_id<>'art_hubei_hg_v1_geo_p08_q18'))
AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash='34b294df60727b6b3e3d9ab12b07a5f978ebd50403e3cd83fb8388c1e425da4b' AND item_id<>'art_hubei_hg_v1_geo_p08_q18_r2');

SELECT source_file_name,COUNT(*) AS questions FROM question_bank WHERE stage='senior' AND subject_key='geo' AND q_id GLOB 'art_hubei_hg_v1_geo_p*_q*' GROUP BY source_file_name ORDER BY source_file_name;

SELECT count(*) AS recitation_items FROM art_recitation_bank WHERE source_type='art_hubei_hg_v1' AND subject_key='geo';

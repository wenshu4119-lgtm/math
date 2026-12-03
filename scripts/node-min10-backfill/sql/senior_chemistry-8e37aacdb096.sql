INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_chemistry_senior_chem_c26_i1_2500985380385656909','senior','chem','senior_chem_c26_i1','压轴','多选','甲是干燥固体，只有熔融后才明显导电，且检出构成离子为 NH₄⁺ 与 Cl⁻。乙为气体，光谱显示由 HCl 分子组成。下列对键型的判读正确的有（ ）','["A. 乙分子里的 H—Cl 是极性共价键","B. 甲内部存在 N—H 共价键","C. 乙和甲均含 Cl，所以气态乙也应由 Cl⁻ 构成","D. 甲的构成离子之间存在离子键"]','ABD','【4+2 实战解析 · 题眼切入】
联用熔融导电、构成离子和光谱三条证据

【公式／定理选用】
按“晶体的构成离子”“多原子离子内部”“气体分子内部”分别分析。

【步骤拆解】
甲中 NH₄⁺ 和 Cl⁻ 之间是离子键；NH₄⁺ 内的 N—H 以共用电子对成键。乙中 H、Cl 在分子内共享电子对且偏向 Cl，所以 H—Cl 是极性共价键。

【易错陷阱】
判定是离子化合物后，仍要继续判断多原子离子的内部；气态乙无需假设有自由 Cl⁻。

【同源变式】
若将甲换成 NaCl，甲仍有离子键，但不再含多原子离子内部的共价键。

【微笔记】
先按证据分层，再分类。

【教材溯源】
人教版《化学 必修第一册》第113–115页

【教材来源】人教版《化学 必修第一册》第 113–115 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf#page=118','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="联用熔融导电、构成离子和光谱三条证据"><text x="12" y="21" fill="#103447" font-size="14">联用熔融导电、构成离子和光谱三条证据</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">甲：熔体导电</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">乙：分子气体</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">按粒子分层</text></g></svg>','高中考点过关手册原创练习','fp_97f857a60a3c0798','甲是干燥固体只有熔融后才明显导电且检出构成离子为nh₄⁺与cl⁻乙为气体光谱显示由hcl分子组成下列对键型的判读正确的有','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='chem'
  AND n.node_id='senior_chem_c26_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND q.manual_node_id='senior_chem_c26_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND (q.text_hash='fp_97f857a60a3c0798' OR trim(q.stem_text)='甲是干燥固体，只有熔融后才明显导电，且检出构成离子为 NH₄⁺ 与 Cl⁻。乙为气体，光谱显示由 HCl 分子组成。下列对键型的判读正确的有（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_chemistry_senior_chem_c26_i1_16196493046655714917','senior','chem','senior_chem_c26_i1','基础','选择','从构成微粒和相互作用判断，氯化钾晶体中 K⁺ 与 Cl⁻ 之间主要存在（ ）','["A. 非极性共价键","B. 极性共价键","C. 离子键","D. 分子间作用力"]','C','【4+2 实战解析 · 题眼切入】
先辨认晶体中参与成键的微粒

【公式／定理选用】
在高中教材的分类中，阴、阳离子间的相互作用形成离子键。

【步骤拆解】
KCl 晶体中基本结构单元是正负离子排列，K⁺ 与 Cl⁻ 间的相互作用按离子键处理。

【易错陷阱】
KCl 表示离子个数比，不能读作独立的 KCl 分子。

【同源变式】
把 KCl 换成 MgCl₂，问键型是否改变。答：仍按离子键处理。

【微笔记】
先辨微粒，再判作用类型。

【教材溯源】
人教版《化学 必修第一册》第113–115页

【教材来源】人教版《化学 必修第一册》第 113–115 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf#page=118','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="先辨认晶体中参与成键的微粒"><text x="12" y="21" fill="#103447" font-size="14">先辨认晶体中参与成键的微粒</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">KCl 晶体</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">K⁺ 与 Cl⁻</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">辨认作用类型</text></g></svg>','高中考点过关手册原创练习','fp_3d96325b03cfec49','从构成微粒和相互作用判断氯化钾晶体中k⁺与cl⁻之间主要存在','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='chem'
  AND n.node_id='senior_chem_c26_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND q.manual_node_id='senior_chem_c26_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND (q.text_hash='fp_3d96325b03cfec49' OR trim(q.stem_text)='从构成微粒和相互作用判断，氯化钾晶体中 K⁺ 与 Cl⁻ 之间主要存在（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_chemistry_senior_chem_c3_i1_11101505314566407731','senior','chem','senior_chem_c3_i1','压轴','解答','已知纯 Cu₂O 在足量稀硫酸中按 Cu₂O + H₂SO₄ → CuSO₄ + Cu + H₂O 完全反应。取 0.40 mol Cu₂O，求得到的 CuSO₄、Cu 的物质的量及按价态变化计的电子转移量，并说明稀硫酸是否是该反应的氧化剂。','[]','CuSO₄ 为 0.40 mol，Cu 为 0.40 mol，电子转移量为 0.40 mol。稀硫酸未作为氧化剂。','【4+2 实战解析 · 题眼切入】
同一个化合物中两个 Cu 原子的价态走向不同

【公式／定理选用】
按照计量系数求产物量，并独立用 Cu 的两个变化方向校验电子。

【步骤拆解】
每 1 mol Cu₂O 对应 2 mol +1 价的 Cu，1 mol 升到 +2、1 mol 降到 0。0.40 mol Cu₂O 生成 0.40 mol CuSO₄ 与 0.40 mol Cu，共转移 0.40 mol 电子。H₂SO₄ 中 S 保持 +6，稀硫酸提供酸性及硫酸根，承担降价的是 Cu₂O 中一部分 Cu。

【易错陷阱】
起始 Cu 原子总量 0.80 mol，只有其中一半降价。电子得到与失去两边各为 0.40 mol，不能重复相加。

【同源变式】
若有 0.10 mol CuSO₄ 生成，则同机制下有 0.10 mol Cu 同时生成。

【微笔记】
同价态歧化时，用化合价与化学计量交叉检验。

【教材溯源】
人教版《化学 必修第一册》第22–27页

【教材来源】人教版《化学 必修第一册》第 22–27 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf#page=27','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="同一个化合物中两个 Cu 原子的价态走向不同"><text x="12" y="21" fill="#103447" font-size="14">同一个化合物中两个 Cu 原子的价态走向不同</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">0.40mol Cu₂O</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">看两个含铜产物</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">检查 H₂SO₄ 中 S</text></g></svg>','高中考点过关手册原创练习','fp_1b4a3f1e216ab96a','已知纯cu₂o在足量稀硫酸中按cu₂o+h₂so₄→cuso₄+cu+h₂o完全反应取#molcu₂o求得到的cuso₄cu的物质的量及按价态变化计的电子转移量并说明稀硫酸是否是该反应的氧化剂','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='chem'
  AND n.node_id='senior_chem_c3_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND q.manual_node_id='senior_chem_c3_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND (q.text_hash='fp_1b4a3f1e216ab96a' OR trim(q.stem_text)='已知纯 Cu₂O 在足量稀硫酸中按 Cu₂O + H₂SO₄ → CuSO₄ + Cu + H₂O 完全反应。取 0.40 mol Cu₂O，求得到的 CuSO₄、Cu 的物质的量及按价态变化计的电子转移量，并说明稀硫酸是否是该反应的氧化剂。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_chemistry_senior_chem_c3_i1_14962738353164324414','senior','chem','senior_chem_c3_i1','基础','选择','在 Zn + CuSO₄ → ZnSO₄ + Cu 中，锌的化合价变化是（ ）','["A. 由 +2 降至 0","B. 由 0 降至 −2","C. 由 0 升至 +2","D. 始终为 +2"]','C','【4+2 实战解析 · 题眼切入】
比较单质锌与盐中的锌

【公式／定理选用】
单质元素化合价为 0，常规硫酸盐中的硫酸根带 2 个单位负电荷。

【步骤拆解】
锌单质中的 Zn 为 0 价；ZnSO₄ 中 Zn 为 +2 价，所以锌失电子、被氧化。

【易错陷阱】
不要把铜的变化方向记到锌身上。

【同源变式】
若转而跟踪 Cu，变化是 +2 降至 0。

【微笔记】
跟踪同一种元素在式子两侧的价态。

【教材溯源】
人教版《化学 必修第一册》第22–27页

【教材来源】人教版《化学 必修第一册》第 22–27 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf#page=27','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 290 81" role="img" aria-label="比较单质锌与盐中的锌"><text x="12" y="21" fill="#103447" font-size="14">比较单质锌与盐中的锌</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">比较式子两边</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">始终跟踪 Zn</text></g></svg>','高中考点过关手册原创练习','fp_63bde6a0f05b0692','在zn+cuso₄→znso₄+cu中锌的化合价变化是','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='chem'
  AND n.node_id='senior_chem_c3_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND q.manual_node_id='senior_chem_c3_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND (q.text_hash='fp_63bde6a0f05b0692' OR trim(q.stem_text)='在 Zn + CuSO₄ → ZnSO₄ + Cu 中，锌的化合价变化是（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_chemistry_senior_chem_c3_i1_9455601899993877716','senior','chem','senior_chem_c3_i1','基础','选择','根据 CuO + 2HCl → CuCl₂ + H₂O，判断该反应的类型（ ）','["A. 置换反应，其中氢被还原","B. 复分解反应，且没有元素的化合价改变","C. 化合反应，其中铜被还原","D. 分解反应，其中氯被氧化"]','B','【4+2 实战解析 · 题眼切入】
氧化物变成盐时先比较铜的价态

【公式／定理选用】
氧化还原的判据是元素的化合价改变。

【步骤拆解】
CuO 与 CuCl₂ 中 Cu 都是 +2 价；H 为 +1，O 为 −2，Cl 为 −1，反应前后均未变。反应为碱性氧化物与酸生成盐和水。

【易错陷阱】
物质名称含氧化物，不能直接据此判为氧化还原。

【同源变式】
把反应中的碱性氧化物换为 MgO 时，同样可逐元素核查反应前后的价态。

【微笔记】
价态没变化时不要硬判氧化剂或还原剂。

【教材溯源】
人教版《化学 必修第一册》第22–27页

【教材来源】人教版《化学 必修第一册》第 22–27 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf#page=27','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 290 81" role="img" aria-label="氧化物变成盐时先比较铜的价态"><text x="12" y="21" fill="#103447" font-size="14">氧化物变成盐时先比较铜的价态</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">读完整反应式</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">标四种元素价态</text></g></svg>','高中考点过关手册原创练习','fp_95ee8fbff81c19b3','根据cuo+#hcl→cucl₂+h₂o判断该反应的类型','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='chem'
  AND n.node_id='senior_chem_c3_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND q.manual_node_id='senior_chem_c3_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='chem'
  AND (q.text_hash='fp_95ee8fbff81c19b3' OR trim(q.stem_text)='根据 CuO + 2HCl → CuCl₂ + H₂O，判断该反应的类型（ ）'));

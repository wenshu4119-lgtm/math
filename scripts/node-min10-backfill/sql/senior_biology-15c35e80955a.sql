INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_biology_senior_bio_c1_i3_9904890634935836588','senior','bio','senior_bio_c1_i3','压轴','解答','两个废弃采石坑相距十米，均有同种柳树。调查只在甲坑登记 47 株柳树。随后把调查边界扩到两个坑并确认乙坑也有该种柳树。另建池塘模型时，将甲坑内全部生物、积水和岩石纳入。分别判定：①原调查对象层次；②扩大边界后原 47 株能否代表新区内该物种的整个种群；③池塘模型层次。','[]','①若 47 株是甲坑内该种柳树全部个体，原调查对象是甲坑该柳树种群。②不能，需把乙坑该种柳树也纳入。③生态系统。','【4+2 实战解析 · 题眼切入】
生物层次会随空间边界和组分选择而改变

【公式／定理选用】
种群要同时限定物种、区域和全部个体。生态系统需要生物群落及其无机环境。

【步骤拆解】
甲坑内的个体全集在原边界可构成种群；新区还含乙坑同种个体，新空间中原样本有缺漏。积水和岩石属于无机环境，与全部生物共同组成系统。

【易错陷阱】
“同种”只满足了一个条件。扩大空间边界后必须重新核实“全部个体”。

【同源变式】
若模型只保留甲坑内全部生物，判为群落。

【微笔记】
先画调查边界，再判断是否纳入无机环境。

【教材溯源】
人教版《生物学 必修1 分子与细胞》第6–8页

【教材来源】人教版《生物学 必修1 分子与细胞》第 6–8 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/9d522562-b529-446c-9b5b-084812beee6e.pkg/pdf.pdf#page=15','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="生物层次会随空间边界和组分选择而改变"><text x="12" y="21" fill="#103447" font-size="14">生物层次会随空间边界和组分选择而改变</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">原范围：甲坑</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">新区：甲、乙两坑</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">模型含积水岩石</text></g></svg>','高中考点过关手册原创练习','fp_666a6cfb947eb601','两个废弃采石坑相距十米均有同种柳树调查只在甲坑登记#株柳树随后把调查边界扩到两个坑并确认乙坑也有该种柳树另建池塘模型时将甲坑内全部生物积水和岩石纳入分别判定①原调查对象层次②扩大边界后原#株能否代表新区内该物种的整个种群③池塘模型层次','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='bio'
  AND n.node_id='senior_bio_c1_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='bio'
  AND q.manual_node_id='senior_bio_c1_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='bio'
  AND (q.text_hash='fp_666a6cfb947eb601' OR trim(q.stem_text)='两个废弃采石坑相距十米，均有同种柳树。调查只在甲坑登记 47 株柳树。随后把调查边界扩到两个坑并确认乙坑也有该种柳树。另建池塘模型时，将甲坑内全部生物、积水和岩石纳入。分别判定：①原调查对象层次；②扩大边界后原 47 株能否代表新区内该物种的整个种群；③池塘模型层次。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_biology_senior_bio_c1_i3_619617992630017847','senior','bio','senior_bio_c1_i3','中等','多选','比较一株油菜和一只家兔的结构层次。以下说法正确的有（ ）','["A. 家兔的消化系统由多个相关器官组成","B. 油菜一片完整叶和家兔一颗完整心脏都属于器官","C. 油菜的根、茎、叶必依次组成一个与家兔器官系统等同的教材层次","D. 家兔一块心肌组织由多个心脏组成"]','AB','【4+2 实战解析 · 题眼切入】
植物与高等动物的个体结构层次差异

【公式／定理选用】
高中教材常见层次：高等植物由器官构成个体，多细胞动物通常还列器官系统层次。

【步骤拆解】
一片叶和一颗心脏都有多种组织，均是器官；家兔消化系统包括胃、肠等器官。组织在器官之下，不能由多个心脏组成。

【易错陷阱】
比较层次须基于组织关系，不能拿形态上的复杂程度直接配对。

【同源变式】
要配对保护组织和家兔表皮时，看二者的组织层次和承担的保护作用。

【微笔记】
器官由组织组成，动物的系统由器官组成。

【教材溯源】
人教版《生物学 必修1 分子与细胞》第6–8页

【教材来源】人教版《生物学 必修1 分子与细胞》第 6–8 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/9d522562-b529-446c-9b5b-084812beee6e.pkg/pdf.pdf#page=15','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="植物与高等动物的个体结构层次差异"><text x="12" y="21" fill="#103447" font-size="14">植物与高等动物的个体结构层次差异</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">完整油菜叶</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">家兔完整心脏</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">比较构成关系</text></g></svg>','高中考点过关手册原创练习','fp_c85a09e8adf70526','比较一株油菜和一只家兔的结构层次以下说法正确的有','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='bio'
  AND n.node_id='senior_bio_c1_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='bio'
  AND q.manual_node_id='senior_bio_c1_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='bio'
  AND (q.text_hash='fp_c85a09e8adf70526' OR trim(q.stem_text)='比较一株油菜和一只家兔的结构层次。以下说法正确的有（ ）'));

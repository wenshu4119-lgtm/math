INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_physics_senior_phys_c3_i8_11943512455973462781','senior','phys','senior_phys_c3_i8','基础','填空','木箱在粗糙水平地板上保持静止，水平方向除地板作用外，只受向右的 12 N 推力。木箱所受静摩擦力的大小为________ N。','[]','12','【4+2 实战解析 · 题眼切入】
箱静止且水平只有两个力

【公式／定理选用】
静止时水平方向合力为零。

【步骤拆解】
静摩擦力向左，与向右的推力平衡，故大小为 12 N。

【易错陷阱】
静摩擦力大小由当前平衡条件确定，不能直接用动摩擦因数乘正压力。

【同源变式】
推力减至 7 N 且箱仍静止时，静摩擦力变成 7 N。

【微笔记】
静摩擦力在允许范围内随平衡要求调整。

【教材溯源】
人教版《物理 必修第一册》第63–66页

【教材来源】人教版《物理 必修第一册》第 63–66 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=68','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 136" role="img" aria-label="接触面与水平方向受力示意图"><text x="12" y="20" font-size="14" fill="#103447">纸箱保持静止（仅示水平力）</text><path d="M72 99H360m-260 2-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9" stroke="#437084" fill="none"/><rect x="182" y="56" width="66" height="42" rx="4" fill="#e8f6fb" stroke="#17647a"/><g text-anchor="middle" font-size="13" fill="#103447"><text x="215" y="82">物块</text><text x="215" y="126">粗糙地板</text><g stroke="#a63723" stroke-width="1.5"><path d="M248 73H343m-7-5 7 5-7 5"/><text x="305" y="64">F=12 N</text></g></g></svg>','高中考点过关手册原创练习','fp_9f7bc3c53be8ee67','木箱在粗糙水平地板上保持静止水平方向除地板作用外只受向右的#n推力木箱所受静摩擦力的大小为n','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='phys'
  AND n.node_id='senior_phys_c3_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND q.manual_node_id='senior_phys_c3_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND (q.text_hash='fp_9f7bc3c53be8ee67' OR trim(q.stem_text)='木箱在粗糙水平地板上保持静止，水平方向除地板作用外，只受向右的 12 N 推力。木箱所受静摩擦力的大小为________ N。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_physics_senior_phys_c3_i8_6812582912363462721','senior','phys','senior_phys_c3_i8','基础','选择','在水平粗糙台面上，木块以某一初速度向东滑行，随后手已松开。忽略空气阻力，此时台面对木块的摩擦力为（ ）','["A. 向东的滑动摩擦力","B. 向西的静摩擦力","C. 向西的滑动摩擦力","D. 零"]','C','【4+2 实战解析 · 题眼切入】
滑行时木块相对台面移动

【公式／定理选用】
滑动摩擦力方向与接触点相对滑动方向相反。

【步骤拆解】
木块相对固定台面向东运动。接触面发生相对滑动，台面对木块的滑动摩擦力向西。

【易错陷阱】
手松开只撤去了手的力，粗糙台面仍可提供摩擦力。

【同源变式】
若木块静止且水平无其他作用，摩擦力为零。

【微笔记】
先辨相对滑动，再判力的方向。

【教材溯源】
人教版《物理 必修第一册》第63–66页

【教材来源】人教版《物理 必修第一册》第 63–66 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=68','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 136" role="img" aria-label="接触面与水平方向受力示意图"><text x="12" y="20" font-size="14" fill="#103447">木块向东滑行（仅示水平力）</text><path d="M72 99H360m-260 2-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9" stroke="#437084" fill="none"/><rect x="182" y="56" width="66" height="42" rx="4" fill="#e8f6fb" stroke="#17647a"/><g text-anchor="middle" font-size="13" fill="#103447"><text x="215" y="82">物块</text><text x="215" y="126">固定粗糙台面</text><g stroke="#a63723" stroke-width="1.5"></g></g></svg>','高中考点过关手册原创练习','fp_1754be58a043f67e','在水平粗糙台面上木块以某一初速度向东滑行随后手已松开忽略空气阻力此时台面对木块的摩擦力为','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='phys'
  AND n.node_id='senior_phys_c3_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND q.manual_node_id='senior_phys_c3_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND (q.text_hash='fp_1754be58a043f67e' OR trim(q.stem_text)='在水平粗糙台面上，木块以某一初速度向东滑行，随后手已松开。忽略空气阻力，此时台面对木块的摩擦力为（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_physics_senior_phys_c3_i8_14587754940680793538','senior','phys','senior_phys_c3_i8','基础','填空','重 30 N 的物块正在水平粗糙面上滑动，且没有其他竖直方向的力。动摩擦因数为 0.20。滑动摩擦力的大小为________ N。','[]','6','【4+2 实战解析 · 题眼切入】
先由竖直平衡找正压力

【公式／定理选用】
滑动摩擦力 fₖ=μₖN。

【步骤拆解】
竖直方向合力为零，台面对物块的支持力 N=30 N，因此 fₖ=0.20×30 N=6 N。

【易错陷阱】
μₖ 所乘的是接触面的正压力，只因本题的受力条件才与重力数值相等。

【同源变式】
若同时施加竖直向下的 10 N 压力，fₖ 会增至 8 N。

【微笔记】
用 fₖ=μₖN 前先确定 N。

【教材溯源】
人教版《物理 必修第一册》第63–66页

【教材来源】人教版《物理 必修第一册》第 63–66 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=68','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="先由竖直平衡找正压力"><text x="12" y="21" fill="#103447" font-size="14">先由竖直平衡找正压力</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">物块重 30 N</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">动摩擦因数0.20</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">检查竖直受力</text></g></svg>','高中考点过关手册原创练习','fp_10596265dbb19181','重#n的物块正在水平粗糙面上滑动且没有其他竖直方向的力动摩擦因数为#滑动摩擦力的大小为n','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='phys'
  AND n.node_id='senior_phys_c3_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND q.manual_node_id='senior_phys_c3_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND (q.text_hash='fp_10596265dbb19181' OR trim(q.stem_text)='重 30 N 的物块正在水平粗糙面上滑动，且没有其他竖直方向的力。动摩擦因数为 0.20。滑动摩擦力的大小为________ N。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_physics_senior_phys_c3_i8_6087598980956211418','senior','phys','senior_phys_c3_i8','基础','选择','一个纸箱静置在粗糙水平桌面上，纸箱的水平方向没有外加推拉力，也没有其他水平接触。桌面对纸箱的静摩擦力大小为（ ）','["A. 0","B. 等于纸箱的重力","C. 等于纸箱与桌面间的最大静摩擦力","D. 等于动摩擦因数与桌面支持力的乘积"]','A','【4+2 实战解析 · 题眼切入】
判断是否有滑动趋势

【公式／定理选用】
粗糙并不足以产生非零摩擦力，静摩擦力还需要相对运动趋势。

【步骤拆解】
物块水平方向没有其他作用且保持静止，水平合力为零，因此静摩擦力为零。

【易错陷阱】
最大静摩擦力是可能达到的上限，不能直接用于静置状态。

【同源变式】
若向左施加 3 N 的水平力且箱仍静止，静摩擦力改为 3 N 向右。

【微笔记】
粗糙接触允许摩擦，不保证摩擦力非零。

【教材溯源】
人教版《物理 必修第一册》第63–66页

【教材来源】人教版《物理 必修第一册》第 63–66 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=68','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 136" role="img" aria-label="接触面与水平方向受力示意图"><text x="12" y="20" font-size="14" fill="#103447">纸箱平放静止（仅示水平力）</text><path d="M72 99H360m-260 2-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9m24-9-9 9" stroke="#437084" fill="none"/><rect x="182" y="56" width="66" height="42" rx="4" fill="#e8f6fb" stroke="#17647a"/><g text-anchor="middle" font-size="13" fill="#103447"><text x="215" y="82">物块</text><text x="215" y="126">粗糙桌面</text><g stroke="#a63723" stroke-width="1.5"></g></g></svg>','高中考点过关手册原创练习','fp_f4ad1e707d1c0fe4','一个纸箱静置在粗糙水平桌面上纸箱的水平方向没有外加推拉力也没有其他水平接触桌面对纸箱的静摩擦力大小为','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='phys'
  AND n.node_id='senior_phys_c3_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND q.manual_node_id='senior_phys_c3_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND (q.text_hash='fp_f4ad1e707d1c0fe4' OR trim(q.stem_text)='一个纸箱静置在粗糙水平桌面上，纸箱的水平方向没有外加推拉力，也没有其他水平接触。桌面对纸箱的静摩擦力大小为（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_physics_senior_phys_c3_i8_15295402624271136618','senior','phys','senior_phys_c3_i8','基础','多选','一个物块在水平地面上由静止开始受到逐渐增大的水平拉力，拉力未达到最大静摩擦力。忽略其他水平作用。以下说法正确的有（ ）','["A. 摩擦力方向始终与拉力同向","B. 静摩擦力随拉力同步增大","C. 物块保持静止","D. 在这个阶段都应按 f=μₖN 计算摩擦力"]','BC','【4+2 实战解析 · 题眼切入】
外拉力始终未达到启动阈值

【公式／定理选用】
不滑动时由水平平衡决定静摩擦力。

【步骤拆解】
水平拉力小于最大静摩擦力，地面可用等大反向的静摩擦力维持静止，因此静摩擦力随拉力增大。

【易错陷阱】
只有相对滑动时才把动摩擦因数代入公式。

【同源变式】
若拉力超过最大静摩擦力，物块开始滑动后用滑动摩擦模型。

【微笔记】
先判是否滑动，后选模型。

【教材溯源】
人教版《物理 必修第一册》第63–66页

【教材来源】人教版《物理 必修第一册》第 63–66 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=68','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="外拉力始终未达到启动阈值"><text x="12" y="21" fill="#103447" font-size="14">外拉力始终未达到启动阈值</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">水平拉力渐增</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">未达静摩擦上限</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">检查运动状态</text></g></svg>','高中考点过关手册原创练习','fp_d5cb1df4d9793f90','一个物块在水平地面上由静止开始受到逐渐增大的水平拉力拉力未达到最大静摩擦力忽略其他水平作用以下说法正确的有','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='phys'
  AND n.node_id='senior_phys_c3_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND q.manual_node_id='senior_phys_c3_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND (q.text_hash='fp_d5cb1df4d9793f90' OR trim(q.stem_text)='一个物块在水平地面上由静止开始受到逐渐增大的水平拉力，拉力未达到最大静摩擦力。忽略其他水平作用。以下说法正确的有（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_physics_senior_phys_c3_i8_13371496319442647027','senior','phys','senior_phys_c3_i8','中等','填空','滑块在水平长木板上正在向右滑。已知木板对该滑块的支持力为 50 N，滑动摩擦力为 15 N。若在保持它仍向右滑的时段，另向上施加 10 N 的竖直力，滑块无竖直加速度，新滑动摩擦力为________ N。','[]','12','【4+2 实战解析 · 题眼切入】
附加竖直力改变支持力

【公式／定理选用】
同一接触条件 μₖ=fₖ/N，新的支持力由竖直平衡给出。

【步骤拆解】
原 μₖ=15/50=0.30。加 10 N 向上的力后，新支持力为 50−10=40 N；新 fₖ=0.30×40=12 N，方向仍向左。

【易错陷阱】
附加力指向上，故正压力减小。摩擦力方向仍取决于相对滑动。

【同源变式】
若反向施加 10 N 向下的力，滑动摩擦力增至 18 N。

【微笔记】
μₖ 是接触面性质，N 可以变化。

【教材溯源】
人教版《物理 必修第一册》第63–66页

【教材来源】人教版《物理 必修第一册》第 63–66 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=68','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="附加竖直力改变支持力"><text x="12" y="21" fill="#103447" font-size="14">附加竖直力改变支持力</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">原支持力 50 N</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">原滑动摩擦15 N</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">新增竖直向上力</text></g></svg>','高中考点过关手册原创练习','fp_f202d962a75db2fc','滑块在水平长木板上正在向右滑已知木板对该滑块的支持力为#n滑动摩擦力为#n若在保持它仍向右滑的时段另向上施加#n的竖直力滑块无竖直加速度新滑动摩擦力为n','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='phys'
  AND n.node_id='senior_phys_c3_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND q.manual_node_id='senior_phys_c3_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='phys'
  AND (q.text_hash='fp_f202d962a75db2fc' OR trim(q.stem_text)='滑块在水平长木板上正在向右滑。已知木板对该滑块的支持力为 50 N，滑动摩擦力为 15 N。若在保持它仍向右滑的时段，另向上施加 10 N 的竖直力，滑块无竖直加速度，新滑动摩擦力为________ N。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_2548629794236287170','senior','math','senior_math_c2_i1','基础','选择','设 x 为实数。p 表示 x＞4，q 表示 x＞1。 p 是 q 的什么条件？','["A. 充分而不必要","B. 必要而不充分","C. 既充分又必要","D. 既不充分也不必要"]','A','【4+2 实战解析】
【题眼切入】两条命题都给出实数下界，比较它们约束的强弱。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】由 x＞4 可推出 x＞1。取 x＝2，q 为真而 p 为假，反向不成立。 所以 p 是 q 的充分而不必要条件。
【易错陷阱】同时成立的一个例子只验证两集合有交集，验证正向蕴含要覆盖所有满足 p 的值。
【快速核验】用 x＝2 核验反向失败，用两个下界的大小核验正向。
【迁移练习】若把 p 的下界改成 0，两条命题的蕴含方向会交换。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_3c71bbec5f920466','设x为实数p表示x＞#q表示x＞#p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_3c71bbec5f920466' OR trim(q.stem_text)='设 x 为实数。p 表示 x＞4，q 表示 x＞1。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_453194493822820880','senior','math','senior_math_c2_i1','基础','选择','设 n 为整数。p 表示 n 是偶数，q 表示 n 是 6 的整数倍。 p 是 q 的什么条件？','["A. 必要而不充分","B. 既充分又必要","C. 既不充分也不必要","D. 充分而不必要"]','A','【4+2 实战解析】
【题眼切入】判定整除关系时，可将“是 6 的倍数”改写成 n＝6k。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】由 q 得 n＝6k＝2(3k)，所以 q⇒p。取 n＝8，它是偶数但不是 6 的倍数，故 p 不能推出 q。 所以 p 是 q 的必要而不充分条件。
【易错陷阱】把“6 是偶数”错读成“每个偶数都是 6 的倍数”，会颠倒蕴含方向。
【快速核验】用 8 检验 p 为真、q 为假，用任意整数 k 的形式检验 q⇒p。
【迁移练习】若 q 改为 n 是 2 的整数倍，p 与 q 双向等价。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_47d0b958ca409ee2','设n为整数p表示n是偶数q表示n是#的整数倍p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_47d0b958ca409ee2' OR trim(q.stem_text)='设 n 为整数。p 表示 n 是偶数，q 表示 n 是 6 的整数倍。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_12336921584397188788','senior','math','senior_math_c2_i1','基础','选择','设 x 为实数。p 表示 |x|＝3，q 表示 x²＝9。 p 是 q 的什么条件？','["A. 既充分又必要","B. 既不充分也不必要","C. 充分而不必要","D. 必要而不充分"]','A','【4+2 实战解析】
【题眼切入】平方和绝对值描述了同一距离条件，要检查负数支。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】由 |x|＝3 得 x²＝|x|²＝9。反过来，x²＝9 导出 x＝3 或 x＝−3，两值都满足 |x|＝3。 所以 p 是 q 的既充分又必要条件。
【易错陷阱】开平方以后只写 x＝3，会误判 q 不能推出 p，x＝−3 也满足原式。
【快速核验】分别求两个真值集合，二者都是 {−3,3}。
【迁移练习】把 p 改为 x＝3 后，q 的额外解 x＝−3 将阻断反向。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_e2158c3354fe131b','设x为实数p表示|x|＝#q表示x²＝#p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_e2158c3354fe131b' OR trim(q.stem_text)='设 x 为实数。p 表示 |x|＝3，q 表示 x²＝9。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_1784692161372928792','senior','math','senior_math_c2_i1','基础','选择','设 x 为实数。p 表示 x＞0，q 表示 x＜0。 p 是 q 的什么条件？','["A. 既不充分也不必要","B. 充分而不必要","C. 必要而不充分","D. 既充分又必要"]','A','【4+2 实战解析】
【题眼切入】分别在原点两边挑一个点，可以检验两个蕴含方向。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】x＝1 使命题 p 真、q 假，所以 p⇏q；x＝−1 使 q 真、p 假，所以 q⇏p。 所以 p 是 q 的既不充分也不必要条件。
【易错陷阱】不能把“p 和 q 不能同时为真”直接换成“互为必要条件”。充分和必要需要分别验证。
【快速核验】核查两个反例的真值组合分别为 (真,假) 与 (假,真)。
【迁移练习】若 q 改成 x≥0，两个区间开始重叠且有包含，结论随之变化。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_ffff14dd7d6d0de1','设x为实数p表示x＞#q表示x＜#p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_ffff14dd7d6d0de1' OR trim(q.stem_text)='设 x 为实数。p 表示 x＞0，q 表示 x＜0。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_18432362895916561492','senior','math','senior_math_c2_i1','中等','选择','设 x 为实数。p 表示 (x−1)(x−3)＜0，q 表示 1≤x＜3。 p 是 q 的什么条件？','["A. 充分而不必要","B. 必要而不充分","C. 既充分又必要","D. 既不充分也不必要"]','A','【4+2 实战解析】
【题眼切入】两根把数轴分成三段，临界点取舍决定是否能反推。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】p 的解集是 (1,3)，q 的解集是 [1,3)。前者包含在后者中；取 x＝1 可见 q 真、p 假。 所以 p 是 q 的充分而不必要条件。
【易错陷阱】看到两个边界值相同就判断充要，会漏掉不等号在 x＝1 处的差别。
【快速核验】取中间点 2 两式均真，取左端点 1 仅 q 真，取右端点 3 两式均假。
【迁移练习】若将 q 改为 1＜x＜3，则两个真值集合完全相同。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_6167be8bc919c68f','设x为实数p表示x−#x−#＜#q表示#≤x＜#p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_6167be8bc919c68f' OR trim(q.stem_text)='设 x 为实数。p 表示 (x−1)(x−3)＜0，q 表示 1≤x＜3。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_13209985030303054135','senior','math','senior_math_c2_i1','中等','选择','设 x、y 为实数。p 表示 x＋y＝0，q 表示 x²＝y²。 p 是 q 的什么条件？','["A. 必要而不充分","B. 既充分又必要","C. 既不充分也不必要","D. 充分而不必要"]','D','【4+2 实战解析】
【题眼切入】把平方相等改写成一个乘积为零，分清反向有几种分支。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】由 p 得 x＝−y，平方后得 q。由 q 得 (x−y)(x＋y)＝0，可能 x＝y。取 x＝y＝1，则 q 成立但 p 不成立。 所以 p 是 q 的充分而不必要条件。
【易错陷阱】只从 x²＝y² 写 x＋y＝0，会漏掉 x−y＝0 的分支。
【快速核验】在坐标平面中，p 表示斜率为 −1 的直线，q 表示斜率为 1 与 −1 的两条直线。
【迁移练习】若另规定 x 与 y 异号，q 的 x＝y 分支便被排除。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_3bac89d33d6afe01','设xy为实数p表示x＋y＝#q表示x²＝y²p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_3bac89d33d6afe01' OR trim(q.stem_text)='设 x、y 为实数。p 表示 x＋y＝0，q 表示 x²＝y²。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c2_i1_6074930932618428931','senior','math','senior_math_c2_i1','中等','选择','设 a、b 都为正实数。p 表示 ab＝1，q 表示 a＋b≥2。 p 是 q 的什么条件？','["A. 既充分又必要","B. 既不充分也不必要","C. 充分而不必要","D. 必要而不充分"]','C','【4+2 实战解析】
【题眼切入】正数乘积固定后，可以用平均值关系给出和的下界。
【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。
【步骤拆解】若 ab＝1，则 a＋b≥2√(ab)＝2，故 p⇒q。取 a＝b＝2 时 a＋b＝4 而 ab＝4，故 q⇏p。 所以 p 是 q 的充分而不必要条件。
【易错陷阱】将 a＋b≥2 代进 a＋b≥2√(ab)，两个共同下界之间没有必然比较关系。
【快速核验】正向结论包含 a＝b＝1 的等号情况，反例 a＝b＝2 满足变量的正值限制。
【迁移练习】若把 q 改成 a＋b＝2，取 a＝2、b＝1/2 能检验正向是否还成立。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 31–34 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_27749baa9619f4d6','设ab都为正实数p表示ab＝#q表示a＋b≥#p是q的什么条件','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"31–34","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c2_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c2_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_27749baa9619f4d6' OR trim(q.stem_text)='设 a、b 都为正实数。p 表示 ab＝1，q 表示 a＋b≥2。 p 是 q 的什么条件？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i5_923798385323781004','senior','math','senior_math_c1_i5','压轴','选择','设 A=[−2,3)，Bₘ=[m−1,m+1]，C=(−3,4]。若 A∩Bₘ=∅，则符合条件的实数 m 所组成的集合与 C 的交集是（ ）','["A. {4}","B. ∅","C. {−3,4}","D. (−3,−2]∪[3,4]"]','A','【4+2 实战解析 · 题眼切入】
滑动区间在两侧的临界差异

【公式／定理选用】
两区间不交须满足右端在左侧或左端在右侧，并按 A 的开闭处理等号。

【步骤拆解】
在左侧需 m+1<−2，故 m<−3。右侧允许 m−1≥3，故 m≥4。把两段与 C 取交，前段为空，后段只留下 4。

【易错陷阱】
A 的左端封闭、右端开放，两端等号各异；最后还要与 C 比较。

【同源变式】
若把 A 改为 (−2,3] 且保持 C 不变，不交条件改为 m≤−3 或 m>4，与 C 的交集为空。

【微笔记】
参数端点先列范围，再单独带回复查等号。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第15–19页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 15–19 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="滑动区间在两侧的临界差异"><text x="12" y="21" fill="#103447" font-size="14">滑动区间在两侧的临界差异</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">固定区间 A</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">移动区间 Bₘ</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">把 m 限在 C</text></g></svg>','高中考点过关手册原创练习','fp_f4826a51e72275bf','设a=−#,#bₘ=m−#,m+#c=−#,#若a∩bₘ=∅则符合条件的实数m所组成的集合与c的交集是','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 438 81\" role=\"img\" aria-label=\"滑动区间在两侧的临界差异\"><text x=\"12\" y=\"21\" fill=\"#103447\" font-size=\"14\">滑动区间在两侧的临界差异</text><g fill=\"#103447\" font-size=\"12\"><rect x=\"12\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"71\" y=\"55\" text-anchor=\"middle\">左碰−2保留</text><path d=\"M131 51H155m-6-4 6 4-6 4\" stroke=\"#166b84\" fill=\"none\"/><rect x=\"160\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"219\" y=\"55\" text-anchor=\"middle\">右碰3排除</text><path d=\"M279 51H303m-6-4 6 4-6 4\" stroke=\"#166b84\" fill=\"none\"/><rect x=\"308\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"367\" y=\"55\" text-anchor=\"middle\">再与 C 取交</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"15–19","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i5' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i5' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_f4826a51e72275bf' OR trim(q.stem_text)='设 A=[−2,3)，Bₘ=[m−1,m+1]，C=(−3,4]。若 A∩Bₘ=∅，则符合条件的实数 m 所组成的集合与 C 的交集是（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i5_15330550532465516048','senior','math','senior_math_c1_i5','中等','选择','设全集 U={1,2,3,4,5,6,7,8}，A={2,4,6,8}，B={3,6}。A∪B 在 U 中的补集是（ ）','["A. {1,5,7}","B. {1,3,5,7}","C. {2,3,4,6,8}","D. {2,4,8}"]','A','【4+2 实战解析 · 题眼切入】
用整除规则作双重归类

【公式／定理选用】
按“只在 A、两者都有、只在 B、两者均无”列四区。

【步骤拆解】
两者都有的是 6，只在 B 是 3，只在 A 是 2、4、8，两者均无是 1、5、7，最后一区即为所求补集。

【易错陷阱】
并集计数不要把 6 算两次，补集也不能放入已在 B 中的 3。

【同源变式】
若 B 换成 4 的倍数组成的集合 {4,8}，并集变为 A，补集是 {1,3,5,7}。

【微笔记】
四区分割能同时读出交、并、补。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第15–19页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 15–19 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 156" role="img" aria-label="集合 A、B 的分区示意图"><rect x="8" y="8" width="384" height="140" rx="6" fill="#fff" stroke="#437084"/><circle cx="151" cy="77" r="57" fill="#cceaf2" fill-opacity=".76" stroke="#17647a"/><circle cx="236" cy="77" r="57" fill="#f4e1a3" fill-opacity=".63" stroke="#695428"/><g fill="#153c4c" font-size="14" text-anchor="middle"><text x="129" y="50">A</text><text x="258" y="50">B</text><text x="136" y="87"></text><text x="194" y="87"></text><text x="250" y="87"></text><text x="337" y="119"></text></g></svg>','高中考点过关手册原创练习','fp_b13a2ab2a79352c6','设全集u=#,#,#,#,#,#,#,#a=#,#,#,#b=#,#a∪b在u中的补集是','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 156\" role=\"img\" aria-label=\"集合 A、B 的分区示意图\"><rect x=\"8\" y=\"8\" width=\"384\" height=\"140\" rx=\"6\" fill=\"#fff\" stroke=\"#437084\"/><circle cx=\"151\" cy=\"77\" r=\"57\" fill=\"#cceaf2\" fill-opacity=\".76\" stroke=\"#17647a\"/><circle cx=\"236\" cy=\"77\" r=\"57\" fill=\"#f4e1a3\" fill-opacity=\".63\" stroke=\"#695428\"/><g fill=\"#153c4c\" font-size=\"14\" text-anchor=\"middle\"><text x=\"129\" y=\"50\">A</text><text x=\"258\" y=\"50\">B</text><text x=\"136\" y=\"87\">2,4,8</text><text x=\"194\" y=\"87\">6</text><text x=\"250\" y=\"87\">3</text><text x=\"337\" y=\"119\">1,5,7</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"15–19","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i5' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i5' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_b13a2ab2a79352c6' OR trim(q.stem_text)='设全集 U={1,2,3,4,5,6,7,8}，A={2,4,6,8}，B={3,6}。A∪B 在 U 中的补集是（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i5_11425499377853765003','senior','math','senior_math_c1_i5','中等','填空','设 A=(−∞,1]∪(3,5)，B=[0,4]，则 A∩B=________。','[]','[0,1]∪(3,4]','【4+2 实战解析 · 题眼切入】
A 是两段区间的并

【公式／定理选用】
交对并有分配性，先分别与 B 取交再归并。

【步骤拆解】
B 与第一段相交得 [0,1]，与第二段相交得 (3,4]。两段之间存在间隔，故保留两个区间。

【易错陷阱】
3 不在 A，4 同时在 A 与 B，两个端点的符号不同。

【同源变式】
若 B=[1,3]，结果为 {1}。

【微笔记】
分段求交时分别核对四个端点。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第15–19页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 15–19 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="A 是两段区间的并"><text x="12" y="21" fill="#103447" font-size="14">A 是两段区间的并</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">A 含两段</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">分别与 B 对照</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">比较开闭端点</text></g></svg>','高中考点过关手册原创练习','fp_5a685d2deb160caf','设a=−∞,#∪#,#b=#,#则a∩b=','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 438 81\" role=\"img\" aria-label=\"A 是两段区间的并\"><text x=\"12\" y=\"21\" fill=\"#103447\" font-size=\"14\">A 是两段区间的并</text><g fill=\"#103447\" font-size=\"12\"><rect x=\"12\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"71\" y=\"55\" text-anchor=\"middle\">第一段交B</text><path d=\"M131 51H155m-6-4 6 4-6 4\" stroke=\"#166b84\" fill=\"none\"/><rect x=\"160\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"219\" y=\"55\" text-anchor=\"middle\">第二段交B</text><path d=\"M279 51H303m-6-4 6 4-6 4\" stroke=\"#166b84\" fill=\"none\"/><rect x=\"308\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"367\" y=\"55\" text-anchor=\"middle\">两段再取并</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"15–19","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i5' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i5' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_5a685d2deb160caf' OR trim(q.stem_text)='设 A=(−∞,1]∪(3,5)，B=[0,4]，则 A∩B=________。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c12_i2_7234322348684544439','senior','math','senior_math_c12_i2','基础','填空','已知一次函数 f(x)=4x−m 的零点为 3，则 m=________。','[]','12','【4+2 实战解析 · 题眼切入】
零点是使函数值等于零的自变量

【公式／定理选用】
令 x₀ 为零点，必有 f(x₀)=0。

【步骤拆解】
代入 3 得 f(3)=4×3−m=0，故 m=12。

【易错陷阱】
零点等于 3 指横坐标是 3，纵坐标是 0。

【同源变式】
若零点改为 −1，参数改为 −4。

【微笔记】
已知零点，直接代入 f(x₀)=0。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第118–124页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 118–124 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="零点是使函数值等于零的自变量"><text x="12" y="21" fill="#103447" font-size="14">零点是使函数值等于零的自变量</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">横坐标 x=3</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">函数 f(x)</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">观察横轴条件</text></g></svg>','高中考点过关手册原创练习','fp_93ac4031a1f34fa5','已知一次函数fx=#x−m的零点为#则m=','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 355 201\" role=\"img\" aria-label=\"零点位于 (3,0)\"><text x=\"12\" y=\"20\" fill=\"#103447\" font-size=\"14\">零点位于 (3,0)</text><g font-size=\"12\" fill=\"#103447\"><path d=\"M25 95.18181818181819H332\" stroke=\"#437084\"/><text x=\"334\" y=\"99.18181818181819\">x</text><path d=\"M25 36V173\" stroke=\"#437084\"/><polyline points=\"25.00,166.09 30.00,164.12 35.00,162.15 40.00,160.18 45.00,158.21 50.00,156.24 55.00,154.27 60.00,152.30 65.00,150.33 70.00,148.36 75.00,146.39 80.00,144.42 85.00,142.45 90.00,140.48 95.00,138.52 100.00,136.55 105.00,134.58 110.00,132.61 115.00,130.64 120.00,128.67 125.00,126.70 130.00,124.73 135.00,122.76 140.00,120.79 145.00,118.82 150.00,116.85 155.00,114.88 160.00,112.91 165.00,110.94 170.00,108.97 175.00,107.00 180.00,105.03 185.00,103.06 190.00,101.09 195.00,99.12 200.00,97.15 205.00,95.18 210.00,93.21 215.00,91.24 220.00,89.27 225.00,87.30 230.00,85.33 235.00,83.36 240.00,81.39 245.00,79.42 250.00,77.45 255.00,75.48 260.00,73.52 265.00,71.55 270.00,69.58 275.00,67.61 280.00,65.64 285.00,63.67 290.00,61.70 295.00,59.73 300.00,57.76 305.00,55.79 310.00,53.82 315.00,51.85 320.00,49.88 325.00,47.91\" stroke=\"#08728a\" stroke-width=\"2.4\" fill=\"none\"/><text x=\"24\" y=\"190\">0</text><text x=\"317\" y=\"190\">5</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"118–124","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_93ac4031a1f34fa5' OR trim(q.stem_text)='已知一次函数 f(x)=4x−m 的零点为 3，则 m=________。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c12_i2_2324267968957307855','senior','math','senior_math_c12_i2','基础','选择','使 f(x)=x²+m 恰有一个实零点的 m 为（ ）','["A. 任意正数","B. 0","C. 任意负数","D. 任意实数"]','B','【4+2 实战解析 · 题眼切入】
二次函数与 x 轴只相切一次

【公式／定理选用】
把零点问题转化为 x²=−m 的实根个数。

【步骤拆解】
−m 为正时有两个根，为负时无根，为零时只有 x=0。故 m=0。

【易错陷阱】
重根 0 作为不同的零点只数一次。

【同源变式】
要求恰有两个不同零点，则 m<0。

【微笔记】
先分清一个实根和两个不同实根。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第118–124页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 118–124 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="二次函数与 x 轴只相切一次"><text x="12" y="21" fill="#103447" font-size="14">二次函数与 x 轴只相切一次</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">函数 x²+m</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">与横轴交点</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">统计交点数</text></g></svg>','高中考点过关手册原创练习','fp_103f033e61aa3ac4','使fx=x²+m恰有一个实零点的m为','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 355 201\" role=\"img\" aria-label=\"m 取临界值时与横轴相切\"><text x=\"12\" y=\"20\" fill=\"#103447\" font-size=\"14\">m 取临界值时与横轴相切</text><g font-size=\"12\" fill=\"#103447\"><path d=\"M25 150.33333333333334H332\" stroke=\"#437084\"/><text x=\"334\" y=\"154.33333333333334\">x</text><path d=\"M175 36V173\" stroke=\"#437084\"/><polyline points=\"25.00,63.67 30.00,69.35 35.00,74.84 40.00,80.13 45.00,85.24 50.00,90.15 55.00,94.87 60.00,99.39 65.00,103.73 70.00,107.87 75.00,111.81 80.00,115.57 85.00,119.13 90.00,122.50 95.00,125.68 100.00,128.67 105.00,131.46 110.00,134.06 115.00,136.47 120.00,138.68 125.00,140.70 130.00,142.53 135.00,144.17 140.00,145.61 145.00,146.87 150.00,147.93 155.00,148.79 160.00,149.47 165.00,149.95 170.00,150.24 175.00,150.33 180.00,150.24 185.00,149.95 190.00,149.47 195.00,148.79 200.00,147.93 205.00,146.87 210.00,145.61 215.00,144.17 220.00,142.53 225.00,140.70 230.00,138.68 235.00,136.47 240.00,134.06 245.00,131.46 250.00,128.67 255.00,125.68 260.00,122.50 265.00,119.13 270.00,115.57 275.00,111.81 280.00,107.87 285.00,103.73 290.00,99.39 295.00,94.87 300.00,90.15 305.00,85.24 310.00,80.13 315.00,74.84 320.00,69.35 325.00,63.67\" stroke=\"#08728a\" stroke-width=\"2.4\" fill=\"none\"/><text x=\"24\" y=\"190\">-2</text><text x=\"317\" y=\"190\">2</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"118–124","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_103f033e61aa3ac4' OR trim(q.stem_text)='使 f(x)=x²+m 恰有一个实零点的 m 为（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c12_i2_8120342684846135607','senior','math','senior_math_c12_i2','基础','选择','函数 f(x)=m−2x 在开区间 (1,4) 上有零点的充要条件为（ ）','["A. 2<m<8","B. 2≤m≤8","C. m<2 或 m>8","D. 1<m<4"]','A','【4+2 实战解析 · 题眼切入】
开区间限制的是零点横坐标

【公式／定理选用】
当一次项系数非零时，先解出唯一零点。

【步骤拆解】
由 m−2x=0 得 x=m/2，故 1<m/2<4，化为 2<m<8。

【易错陷阱】
m=2 或 8 时，零点落在被排除的端点。

【同源变式】
区间改为 [1,4) 时，范围变为 2≤m<8。

【微笔记】
横坐标区间的端点资格要带回检查。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第118–124页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 118–124 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="开区间限制的是零点横坐标"><text x="12" y="21" fill="#103447" font-size="14">开区间限制的是零点横坐标</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">m−2x</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">区间（1,4）</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">检查开端点</text></g></svg>','高中考点过关手册原创练习','fp_793237e0af808a10','函数fx=m−#x在开区间#,#上有零点的充要条件为','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 438 81\" role=\"img\" aria-label=\"开区间限制的是零点横坐标\"><text x=\"12\" y=\"21\" fill=\"#103447\" font-size=\"14\">开区间限制的是零点横坐标</text><g fill=\"#103447\" font-size=\"12\"><rect x=\"12\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"71\" y=\"55\" text-anchor=\"middle\">解 x＝m÷2</text><path d=\"M131 51H155m-6-4 6 4-6 4\" stroke=\"#166b84\" fill=\"none\"/><rect x=\"160\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"219\" y=\"55\" text-anchor=\"middle\">令 1＜x＜4</text><path d=\"M279 51H303m-6-4 6 4-6 4\" stroke=\"#166b84\" fill=\"none\"/><rect x=\"308\" y=\"35\" width=\"118\" height=\"32\" rx=\"5\" fill=\"#e8f6fb\" stroke=\"#166b84\"/><text x=\"367\" y=\"55\" text-anchor=\"middle\">得 2＜m＜8</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"118–124","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_793237e0af808a10' OR trim(q.stem_text)='函数 f(x)=m−2x 在开区间 (1,4) 上有零点的充要条件为（ ）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c12_i2_2560327861272693096','senior','math','senior_math_c12_i2','基础','填空','函数 f(x)=(x−1)(x−4)+m 的图象经过横轴上的点 (2,0)，则 m=________。','[]','2','【4+2 实战解析 · 题眼切入】
横轴上点的纵坐标为零

【公式／定理选用】
把点的坐标代入函数。

【步骤拆解】
0=(2−1)(2−4)+m=−2+m，所以 m=2。

【易错陷阱】
不能把 x=2 代入两个因式中的一个就直接令它为零。

【同源变式】
若给点 (3,0)，由抛物线对称性仍得到 m=2。

【微笔记】
给定截距条件可以直接建立参数方程。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第118–124页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 118–124 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="横轴上点的纵坐标为零"><text x="12" y="21" fill="#103447" font-size="14">横轴上点的纵坐标为零</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">给定点（2,0）</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">代入 f(x)</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">得到参数条件</text></g></svg>','高中考点过关手册原创练习','fp_15a15e851f085235','函数fx=x−#x−#+m的图象经过横轴上的点#,#则m=','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 355 201\" role=\"img\" aria-label=\"过 (2,0) 与 (3,0) 的抛物线\"><text x=\"12\" y=\"20\" fill=\"#103447\" font-size=\"14\">过 (2,0) 与 (3,0) 的抛物线</text><g font-size=\"12\" fill=\"#103447\"><path d=\"M25 155.75H332\" stroke=\"#437084\"/><text x=\"334\" y=\"159.75\">x</text><path d=\"M25 36V173\" stroke=\"#437084\"/><polyline points=\"25.00,58.25 30.00,64.91 35.00,71.34 40.00,77.55 45.00,83.53 50.00,89.28 55.00,94.81 60.00,100.12 65.00,105.19 70.00,110.05 75.00,114.67 80.00,119.07 85.00,123.25 90.00,127.20 95.00,130.92 100.00,134.42 105.00,137.69 110.00,140.74 115.00,143.56 120.00,146.16 125.00,148.53 130.00,150.67 135.00,152.59 140.00,154.28 145.00,155.75 150.00,156.99 155.00,158.01 160.00,158.80 165.00,159.36 170.00,159.70 175.00,159.81 180.00,159.70 185.00,159.36 190.00,158.80 195.00,158.01 200.00,156.99 205.00,155.75 210.00,154.28 215.00,152.59 220.00,150.67 225.00,148.53 230.00,146.16 235.00,143.56 240.00,140.74 245.00,137.69 250.00,134.42 255.00,130.92 260.00,127.20 265.00,123.25 270.00,119.07 275.00,114.67 280.00,110.05 285.00,105.19 290.00,100.12 295.00,94.81 300.00,89.28 305.00,83.53 310.00,77.55 315.00,71.34 320.00,64.91 325.00,58.25\" stroke=\"#08728a\" stroke-width=\"2.4\" fill=\"none\"/><text x=\"24\" y=\"190\">0</text><text x=\"317\" y=\"190\">5</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"118–124","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_15a15e851f085235' OR trim(q.stem_text)='函数 f(x)=(x−1)(x−4)+m 的图象经过横轴上的点 (2,0)，则 m=________。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c12_i2_1649592329541985307','senior','math','senior_math_c12_i2','基础','选择','在 x≥0 上，函数 f(x)=(x+1)²−m 存在零点的实数 m 范围为（ ）','["A. m>1","B. m≥0","C. m≥1","D. m≤1"]','C','【4+2 实战解析 · 题眼切入】
把参数孤立成定义域内的值域

【公式／定理选用】
有零点等价于方程 m=(x+1)² 在 x≥0 有解。

【步骤拆解】
当 x≥0 时 x+1≥1，平方最小为 1，且后续取到所有大于 1 的值。

【易错陷阱】
m=1 使 x=0，定义域包含 0。

【同源变式】
若定义域变成 x>0，m 的条件改为 m>1。

【微笔记】
参数等于函数值，找到值域即可。

【教材溯源】
人教B版（2019年版）《数学 必修第一册》第118–124页

【本题分值】5 分

【教材来源】人教B版（2019年版）《数学 必修第一册》第 118–124 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 438 81" role="img" aria-label="把参数孤立成定义域内的值域"><text x="12" y="21" fill="#103447" font-size="14">把参数孤立成定义域内的值域</text><g fill="#103447" font-size="12"><rect x="12" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="71" y="55" text-anchor="middle">定义域 x≥0</text><path d="M131 51H155m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="160" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="219" y="55" text-anchor="middle">考察 (x+1)²</text><path d="M279 51H303m-6-4 6 4-6 4" stroke="#166b84" fill="none"/><rect x="308" y="35" width="118" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="367" y="55" text-anchor="middle">注意端点</text></g></svg>','高中考点过关手册原创练习','fp_a045022a7235345e','在x≥#上函数fx=x+#²−m存在零点的实数m范围为','approved','{"dim5_standardSolution":{"diagramSvg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 355 201\" role=\"img\" aria-label=\"(x+1)² 从 1 开始递增\"><text x=\"12\" y=\"20\" fill=\"#103447\" font-size=\"14\">(x+1)² 从 1 开始递增</text><g font-size=\"12\" fill=\"#103447\"><path d=\"M25 164.77777777777777H332\" stroke=\"#437084\"/><text x=\"334\" y=\"168.77777777777777\">x</text><path d=\"M25 36V173\" stroke=\"#437084\"/><path d=\"M25 157.55555555555554H325\" stroke=\"#a63723\" stroke-dasharray=\"5 4\"/><text x=\"266\" y=\"151.55555555555554\">y=1</text><polyline points=\"25.00,157.56 30.00,156.82 35.00,156.04 40.00,155.23 45.00,154.38 50.00,153.49 55.00,152.57 60.00,151.62 65.00,150.62 70.00,149.59 75.00,148.53 80.00,147.43 85.00,146.29 90.00,145.12 95.00,143.91 100.00,142.66 105.00,141.38 110.00,140.06 115.00,138.71 120.00,137.32 125.00,135.89 130.00,134.43 135.00,132.93 140.00,131.39 145.00,129.82 150.00,128.22 155.00,126.57 160.00,124.89 165.00,123.18 170.00,121.43 175.00,119.64 180.00,117.82 185.00,115.96 190.00,114.06 195.00,112.13 200.00,110.16 205.00,108.16 210.00,106.12 215.00,104.04 220.00,101.93 225.00,99.78 230.00,97.59 235.00,95.37 240.00,93.12 245.00,90.82 250.00,88.49 255.00,86.13 260.00,83.73 265.00,81.29 270.00,78.82 275.00,76.31 280.00,73.76 285.00,71.18 290.00,68.56 295.00,65.91 300.00,63.22 305.00,60.49 310.00,57.73 315.00,54.93 320.00,52.09 325.00,49.22\" stroke=\"#08728a\" stroke-width=\"2.4\" fill=\"none\"/><text x=\"24\" y=\"190\">0</text><text x=\"317\" y=\"190\">3</text></g></svg>","diagramCaption":"解题过程示意图"},"textbookReference":{"edition":"人教B版（2019年版）","volume":"数学 必修第一册","page":"118–124","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_a045022a7235345e' OR trim(q.stem_text)='在 x≥0 上，函数 f(x)=(x+1)²−m 存在零点的实数 m 范围为（ ）'));

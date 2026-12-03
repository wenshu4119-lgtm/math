INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_14188193236555888945','senior','math','senior_math_c1_i1','基础','填空','用列举法表示集合 A＝{x∈ℤ｜−5＜2x≤3}。','[]','{−2,−1,0,1}','【4+2 实战解析】
【题眼切入】竖线左侧限定元素是整数，右侧给出筛选条件。
【公式或定理选用】不等式各项同除以正数时，两个不等号方向都保持。
【步骤拆解】先得 −2.5＜x≤1.5。依次取这一范围内的四个整数，写成 A＝{−2,−1,0,1}。
【易错陷阱】端点 −2.5 与 1.5 均不属于整数，不能写进列表。
【快速核验】最外侧两个整数 −2 和 1 代回都成立，−3 和 2 分别越界。
【迁移练习】若改成 x∈ℝ，应用区间表示，无需列出所有元素。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">−5＜2x≤3</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">消去 x 的系数</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">按整数范围筛选</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_81afc8890727547f','用列举法表示集合a＝x∈ℤ｜−#＜#x≤#','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_81afc8890727547f' OR trim(q.stem_text)='用列举法表示集合 A＝{x∈ℤ｜−5＜2x≤3}。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_3574959884344965428','senior','math','senior_math_c1_i1','基础','选择','集合 M 由 30 的正因数中大于 5 的数组成。下列哪一项与 M 相等？','["A. {10,15,30}","B. {5,6,10,15,30}","C. {6,10,15,30}","D. {6,12,15,30}"]','C','【4+2 实战解析】
【题眼切入】两个限制同时成立，即是正因数且大于 5。
【公式或定理选用】用乘积等于 30 查找因数对，再按大小筛选。
【步骤拆解】30＝1×30＝2×15＝3×10＝5×6。保留大于 5 的 6、10、15、30，选 C。
【易错陷阱】A 漏掉 6；B 把边界 5 加进来；D 混入所有整数倍的思路，12 不整除 30。
【快速核验】每个保留值除 30 都得到正整数商，四对因数已覆盖。
【迁移练习】若条件改成不小于 5，还须补上 5。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">列因数对</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">筛出大于 5 的数</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">写成列举式</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_922db1e7933ba1ef','集合m由#的正因数中大于#的数组成下列哪一项与m相等','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_922db1e7933ba1ef' OR trim(q.stem_text)='集合 M 由 30 的正因数中大于 5 的数组成。下列哪一项与 M 相等？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_1551809535724484440','senior','math','senior_math_c1_i1','基础','填空','设 T＝{(x,y)｜x∈{0,2}, y＝x−1}。用列举法表示 T。','[]','{(0,−1),(2,1)}','【4+2 实战解析】
【题眼切入】每个元素都是有序数对。先取横坐标，再按等式求纵坐标。
【公式或定理选用】(x,y) 和 (y,x) 一般代表不同的点，集合中的元素是完整数对。
【步骤拆解】x＝0 时 y＝−1，x＝2 时 y＝1。故 T＝{(0,−1),(2,1)}。
【易错陷阱】写成 {−1,0,1,2} 会把两个有序数对拆成四个数。
【快速核验】将两个坐标点分别代入 y＝x−1，纵坐标都一致。
【迁移练习】若将元素改为满足条件的 y 值，得到的是另一个集合 {−1,1}。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">取横坐标 0、2</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">代入 y＝x−1</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">整理元素列表</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_a34409b2c965801c','设t＝x,y｜x∈#,#,y＝x−#用列举法表示t','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_a34409b2c965801c' OR trim(q.stem_text)='设 T＝{(x,y)｜x∈{0,2}, y＝x−1}。用列举法表示 T。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_4833399852667473348','senior','math','senior_math_c1_i1','中等','选择','设 S＝{n²−4n｜n∈{0,1,2,3,4,5}}。S 中不同元素的个数是（ ）。','["A. 3","B. 4","C. 5","D. 6"]','B','【4+2 实战解析】
【题眼切入】集合里的元素是式子的取值，六个自变量可能给出同一个值。
【公式或定理选用】配成 (n−2)²−4，可以利用到对称轴距离相同得到同值。
【步骤拆解】距离 |n−2| 依次为 2、1、0、1、2、3，去重得 0、1、2、3。对应取值为 −4、−3、0、5，共 4 个。
【易错陷阱】A 误去掉 −4，C 或 D 都会把重复输出算作新元素。
【快速核验】直接代入依次得 0、−3、−4、−3、0、5，与配方法结果一致。
【迁移练习】若把 5 改为 6，新增距对称轴 4 的位置，集合新增 12。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">整理成平方差</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">按距对称轴分组</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">合并相同输出</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_5f606bdf9a5a745b','设s＝n²−#n｜n∈#,#,#,#,#,#s中不同元素的个数是','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_5f606bdf9a5a745b' OR trim(q.stem_text)='设 S＝{n²−4n｜n∈{0,1,2,3,4,5}}。S 中不同元素的个数是（ ）。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_79961407619771745','senior','math','senior_math_c1_i1','中等','选择','数轴上到 −2 与 4 两点距离相等的实数，记为集合 D。下列描述法中，哪一项表达了题设的距离约束？','["A. {x∈ℝ｜|x＋2|＋|x−4|＝6}","B. {x∈ℝ｜|x−2|＝|x−4|}","C. {x∈ℝ｜|x＋2|＝4}","D. {x∈ℝ｜|x＋2|＝|x−4|}"]','D','【4+2 实战解析】
【题眼切入】同一个点到两个已知点的距离相等。待表示的元素是实数坐标。
【公式或定理选用】数轴上 x 与 a 的距离是 |x−a|。
【步骤拆解】到 −2 的距离写成 |x＋2|，到 4 的距离写成 |x−4|。令两者相等，得 D＝{x∈ℝ｜|x＋2|＝|x−4|}。
【易错陷阱】A 限制的是距离之和，B 写成到 2 的距离，C 把距离等于另一个点的坐标。
【快速核验】两点的中点是 1，代回 D 项得两侧同为 3。
【迁移练习】如果原条件改为两距离之和为 6，区间 [−2,4] 内的每个点都满足。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">使用数轴距离</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">两式写成绝对值</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">相等转成描述式</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_843d294c450591e4','数轴上到−#与#两点距离相等的实数记为集合d下列描述法中哪一项表达了题设的距离约束','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_843d294c450591e4' OR trim(q.stem_text)='数轴上到 −2 与 4 两点距离相等的实数，记为集合 D。下列描述法中，哪一项表达了题设的距离约束？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_14620629435190603891','senior','math','senior_math_c1_i1','中等','填空','集合 B＝{k/12｜k∈ℤ, 1≤k≤11, 把 k/12 化成最简分数后分母为 4}。用列举法表示 B。','[]','{1/4,3/4}','【4+2 实战解析】
【题眼切入】判断分母需要先约分，约去的因数由分子与分母的最大公因数决定。
【公式或定理选用】约分后分母为 12/gcd(k,12)，因此要找 gcd(k,12)＝3 的 k。
【步骤拆解】候选 k 是 3、6、9。k＝6 会约去 6，排除。k＝3、9 约去的恰好是 3，得 1/4 与 3/4。
【易错陷阱】只筛选 3 的倍数会把约分后分母为 2 的 6/12 也列进去。
【快速核验】分子 1、3 都与 4 互质，且可分别从原式的 k＝3、9 得到。
【迁移练习】若要求分母为 6，则应改找 gcd(k,12)＝2 的整数。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">写出约分后分母</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">比较最大公因数</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">保留约分后的值</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_5ab9defae311cf20','集合b＝k/#｜k∈ℤ,#≤k≤#,把k/#化成最简分数后分母为#用列举法表示b','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_5ab9defae311cf20' OR trim(q.stem_text)='集合 B＝{k/12｜k∈ℤ, 1≤k≤11, 把 k/12 化成最简分数后分母为 4}。用列举法表示 B。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i1_17559280685012476780','senior','math','senior_math_c1_i1','中等','选择','设 A＝{(a,b)｜a,b∈ℤ，a＋b＝−1，ab＝−6}。下列哪一项是 A 的列举式？','["A. {(−3,2),(2,−3)}","B. {(−3,2)}","C. {(3,−2),(−2,3)}","D. {−3,2}"]','A','【4+2 实战解析】
【题眼切入】待求的是一对坐标，同时满足两个对称关系。
【公式或定理选用】根与系数的关系把和与积编码进同一个二次方程。
【步骤拆解】a、b 是 t²＋t−6＝0 的根。分解得 (t＋3)(t−2)＝0，两个根为 −3 与 2。两个顺序均满足，取 A 项。
【易错陷阱】B 漏一组顺序；C 的和为 1；D 把根当作集合元素，遗漏数对结构。
【快速核验】两组坐标的和均为 −1、积均为 −6。
【迁移练习】若题干加 a＜b，则只保留 (−3,2)。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 6–9 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">由和积写方程</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">分解得到两个根</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">逐一写出两种顺序</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_79ae70ba4c47a3d8','设a＝a,b｜a,b∈ℤa＋b＝−#ab＝−#下列哪一项是a的列举式','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"6–9","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=13"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_79ae70ba4c47a3d8' OR trim(q.stem_text)='设 A＝{(a,b)｜a,b∈ℤ，a＋b＝−1，ab＝−6}。下列哪一项是 A 的列举式？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_14062773300772076020','senior','math','senior_math_c1_i4','压轴','填空','对实数 a，设 A＝{x∈ℝ｜(x−a)(x−a²)≤0}，B＝[1,4]。若 B⊆A，求 a 的取值范围。','[]','(−∞,−2]','【4+2 实战解析】
【题眼切入】根 a 与 a² 的大小取决于 a，集合 A 是两根之间的闭区间。B 被包含等价于 A 左端至多为 1、右端至少为 4。
【公式或定理选用】同号二次因式的乘积在两根外非负，在两根内非正。分情况比较两根顺序。
【步骤拆解】若 a≤a²，需 a≤1 且 a²≥4，故只可能 a≤−2，且这些 a 确实满足根的次序。若 a＞a²，则 0＜a＜1，两根都小于 1，不能覆盖 4。综上 a≤−2。
【易错陷阱】误把 a² 始终看成右端会漏掉 0＜a＜1 的次序讨论。即使 a²≥4，也须排除大于等于 2 的正数 a。
【快速核验】a＝−2 得 A＝[−2,4]，能覆盖 B。a＝2 时 A＝[2,4]，点 1 已越界。
【迁移练习】若将 B 改为 [−1,4]，负支仍须满足右端条件 a²≥4，左端条件在该支自动满足。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">比较 a 与 a²</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">检查两个端点</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">合并成立情形</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_72b8f8e2ddaa7e8a','对实数a设a＝x∈ℝ｜x−ax−a²≤#b＝#,#若b⊆a求a的取值范围','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_72b8f8e2ddaa7e8a' OR trim(q.stem_text)='对实数 a，设 A＝{x∈ℝ｜(x−a)(x−a²)≤0}，B＝[1,4]。若 B⊆A，求 a 的取值范围。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_16804654482011207486','senior','math','senior_math_c1_i4','基础','选择','已知 A＝{1,4}、B＝{1,2,4}。下列集合关系正确的是（ ）。','["A. A∈B","B. A 是 B 的真子集","C. B⊆A","D. A＝B"]','B','【4+2 实战解析】
【题眼切入】比较两个集合时，检查较小集合的每个元素是否都出现在较大集合。
【公式或定理选用】A 是 B 的真子集，当且仅当 A⊆B 且 A≠B。
【步骤拆解】1 和 4 都在 B 里，故 A⊆B。又有 2∈B 且 2∉A，故 A 为 B 的真子集。
【易错陷阱】A 项把集合当元素；C 项写反方向；D 项忽略了元素 2。
【快速核验】真子集成立需要一个在大集合而不在小集合的见证元素，本题取 2。
【迁移练习】若从 B 删除 2，得到 A＝B，普通子集关系保留，真子集关系消失。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">先比较元素</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">再核对差异</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">选择关系符号</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_6d606ca77e82efb3','已知a＝#,#b＝#,#,#下列集合关系正确的是','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_6d606ca77e82efb3' OR trim(q.stem_text)='已知 A＝{1,4}、B＝{1,2,4}。下列集合关系正确的是（ ）。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_6494333818046223534','senior','math','senior_math_c1_i4','基础','选择','给定 A＝{∅,{2}}。以下哪一个判断正确？','["A. 2∈A","B. {2}⊆A","C. {∅}∈A","D. {∅}⊆A"]','D','【4+2 实战解析】
【题眼切入】分清集合中的成员与该集合可能包含的子集，两种判断对象不同。
【公式或定理选用】x∈A 要检查 x 是否在列表中；B⊆A 要检查 B 的每个元素。
【步骤拆解】A 的两个元素是 ∅ 与 {2}。{∅} 的唯一元素 ∅ 属于 A，因此 {∅}⊆A。
【易错陷阱】A 项的 2 不在外层列表；B 项里集合 {2} 的元素是 2；C 项把空集与只含空集的集合混为一谈。
【快速核验】逐层拆大括号。∅ 是 A 的成员并不意味着 {∅} 也是成员。
【迁移练习】另有 {{2}}⊆A，其唯一元素是 {2}。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">定位最外层集合</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">读取 ∅ 与 {2}</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">逐个核对子集</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_f0a464bd00b1676b','给定a＝∅,#以下哪一个判断正确','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_f0a464bd00b1676b' OR trim(q.stem_text)='给定 A＝{∅,{2}}。以下哪一个判断正确？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_14657429011111388100','senior','math','senior_math_c1_i4','基础','选择','若 A＝(−3,2]，B＝[−3,2]，下列判断正确的是（ ）。','["A. A＝B","B. B⊆A","C. A 是 B 的真子集","D. B 是 A 的真子集"]','C','【4+2 实战解析】
【题眼切入】两个区间只在左端点的归属上有差异。
【公式或定理选用】圆括号表示端点不归入区间，方括号表示归入。
【步骤拆解】任一 x∈A 均满足 −3≤x≤2，所以 A⊆B。取 x＝−3，可知属于 B 而不属于 A，故 A 是 B 的真子集。
【易错陷阱】A、B 两项都忽略了左端点归属，D 项将包含方向反写。
【快速核验】右端点 2 被同时包含，因而不能用右端点区分两集合。
【迁移练习】仅改 A 的左括号为方括号后，两集合相等。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">比较端点范围</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">逐一检查括号</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">判断集合关系</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_8fed823a5baf5b90','若a＝−#,#b＝−#,#下列判断正确的是','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_8fed823a5baf5b90' OR trim(q.stem_text)='若 A＝(−3,2]，B＝[−3,2]，下列判断正确的是（ ）。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_13254112841032618139','senior','math','senior_math_c1_i4','中等','选择','已知 A＝{x∈ℝ｜x²−5x＋6＝0}，B＝{1,t,6}，且 A⊆B。这样的实数 t 有几个？','["A. 0","B. 1","C. 2","D. 无数个"]','A','【4+2 实战解析】
【题眼切入】先求 A 的全部元素，再检查 B 有几个位置可以承接它们。
【公式或定理选用】子集关系要求 A 中的每个不同元素都被 B 接纳。
【步骤拆解】因 (x−2)(x−3)＝0，A＝{2,3}。B 的 1 和 6 均无法接纳 2 或 3，唯一变量 t 不可能同时取两个值。
【易错陷阱】B 项可能把 t＝2 当作足够条件；C 项把 2 与 3 当成两种均满足条件的答案；D 项忽略固定元素。
【快速核验】分别代 t＝2、t＝3，每次仍缺 A 中一个元素。
【迁移练习】若将 B 的固定元素 1 改成 2，则 t＝3 恰好满足条件。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">求 A 的元素</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">标出 B 的固定项</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">比较可用空位</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_48236d4cb7798f14','已知a＝x∈ℝ｜x²−#x＋#＝#b＝#,t,#且a⊆b这样的实数t有几个','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_48236d4cb7798f14' OR trim(q.stem_text)='已知 A＝{x∈ℝ｜x²−5x＋6＝0}，B＝{1,t,6}，且 A⊆B。这样的实数 t 有几个？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_14740365442609461779','senior','math','senior_math_c1_i4','中等','选择','设 A＝[a,a＋3)，B＝(−2,5]。若 A⊆B，则 a 的取值范围是（ ）。','["A. [−2,2]","B. (−2,2]","C. (−2,2)","D. [−2,2)"]','B','【4+2 实战解析】
【题眼切入】左端点 a 属于 A，右端点 a＋3 本身不属于 A，但其左邻域仍有 A 中的点。
【公式或定理选用】区间包含要比较两个端点，端点相等时单独判断开闭。
【步骤拆解】因 a∈A，必须 a＞−2。若 a＋3＞5，则在 max(a,5) 与 a＋3 之间可取属于 A 而不属于 B 的点，故须 a＋3≤5。两条件合并为 −2＜a≤2。
【易错陷阱】A 错收 −2；C 错排 a＝2；D 忽略左端点不能与 B 的空心端点重合。
【快速核验】代 a＝2 得 [2,5)⊆(−2,5]，代 a＝−2 即有反例 −2。
【迁移练习】若 A 的左端改成开区间，a＝−2 可以纳入。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">比较左端点</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">比较右端点</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">再分别验边界</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_2b1973b7be6152fb','设a＝a,a＋#b＝−#,#若a⊆b则a的取值范围是','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_2b1973b7be6152fb' OR trim(q.stem_text)='设 A＝[a,a＋3)，B＝(−2,5]。若 A⊆B，则 a 的取值范围是（ ）。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i4_15450492288540878751','senior','math','senior_math_c1_i4','中等','选择','设 A＝{1,3}。若 {1}⊆M⊆{1,2,3,4} 且 A 不是 M 的子集，满足条件的集合 M 的个数是（ ）。','["A. 2","B. 3","C. 4","D. 8"]','C','【4+2 实战解析】
【题眼切入】必选元素 1 已知，判断 A 不是 M 的子集还要控制 3 的归属。
【公式或定理选用】A⊆M 等价于 A 的两个元素都属于 M。剩余元素独立决定取舍。
【步骤拆解】因 1∈M，A 不是 M 的子集意味着 3∉M。2 与 4 各有选取、舍去两种，共 2×2＝4 种。
【易错陷阱】A 只保留了两个极端；B 少算了两元素均不选或均选的情形之一；D 将 3 也作为自由选项。
【快速核验】四个结果为 {1}、{1,2}、{1,4}、{1,2,4}。
【迁移练习】若再要求 M 恰有两个元素，只能二选一，共两种。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 10–14 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 82" role="img"><title>解题推演图</title><rect x="8" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="81.5" y="47" text-anchor="middle" font-size="14" fill="#182948">提取必选元素</text><rect x="172" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="245.5" y="47" text-anchor="middle" font-size="14" fill="#182948">判断剩余限制</text><rect x="336" y="19" width="147" height="46" rx="7" fill="#edf2ff" stroke="#2759a5"/><text x="409.5" y="47" text-anchor="middle" font-size="14" fill="#182948">对自由元素计数</text><path d="M157 42h13l-5 -4m5 4l-5 4M321 42h13l-5 -4m5 4l-5 4" stroke="#2759a5" fill="none"/></svg>','高中考点过关手册原创练习','fp_35783e233f831203','设a＝#,#若#⊆m⊆#,#,#,#且a不是m的子集满足条件的集合m的个数是','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":"10–14","source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i4' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i4' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_35783e233f831203' OR trim(q.stem_text)='设 A＝{1,3}。若 {1}⊆M⊆{1,2,3,4} 且 A 不是 M 的子集，满足条件的集合 M 的个数是（ ）。'));

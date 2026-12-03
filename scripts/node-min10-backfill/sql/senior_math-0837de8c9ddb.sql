INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_9115159467304752565','senior','math','senior_math_c1_i2','压轴','填空','设 a∈ℝ。令 S＝{a,a＋2,a²,a²＋2}。若 S 恰有两个不同元素，求 a 的所有取值。请从小到大用英文逗号隔开填写。','[]','0,1','【4+2 实战解析】
【题眼切入】把四个表达式分作两个数对。每一对内部相差 2，因此已经分别包含两个不同的数。
【公式或定理选用】若它们合并后仍为两个值，则两对的较小值相等，较大值也相等。
【步骤拆解】a＜a＋2 且 a²＜a²＋2，因此集合相等时 a＝a²，解得 a＝0 或 a＝1。两值代入，第二对都与第一对相同。
【易错陷阱】将 a 与 a²＋2 认作同一值，同时将 a＋2 与 a² 认作同一值，会违反两对内部的大小次序。
【快速核验】a＝0 时 S＝{0,2}，a＝1 时 S＝{1,3}，都恰有两个元素。
【迁移练习】若把第四项换成 a²＋3，两对间距不同，合并后就不可能只剩两个各不相同的值。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_f623a43f81faf457','设a∈ℝ令s＝a,a＋#,a²,a²＋#若s恰有两个不同元素求a的所有取值请从小到大用英文逗号隔开填写','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_f623a43f81faf457' OR trim(q.stem_text)='设 a∈ℝ。令 S＝{a,a＋2,a²,a²＋2}。若 S 恰有两个不同元素，求 a 的所有取值。请从小到大用英文逗号隔开填写。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_18065434343450014336','senior','math','senior_math_c1_i2','基础','选择','下列哪一组对象符合集合元素的确定性？','["A. 本地漂亮的贝壳","B. 小于 40 且能被 7 整除的正整数","C. 速度很快的自行车","D. 有意思的文章"]','B','【4+2 实战解析】
【题眼切入】审查每一组对象是否存在可重复执行的客观判据。
【公式或定理选用】对任一对象，能明确判断是否属于该集合，才能满足确定性。
【步骤拆解】B 项只要检查整数除以 7 的余数、整数与 40 的大小，就有唯一结果。A 的“漂亮”、C 的“速度很快”、D 的“有意思”都没有给出判定标准。
【易错陷阱】对象很多不妨碍判定。问题在于对同一个对象能否得到确定的归属。
【快速核验】代入 21 和 42，前者满足条件，后者有一条不满足。
【迁移练习】把 A 改为“长度不少于 12 cm 的贝壳”，就为判断增加了明确标准。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_c13d3e2be2742d7b','下列哪一组对象符合集合元素的确定性','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_c13d3e2be2742d7b' OR trim(q.stem_text)='下列哪一组对象符合集合元素的确定性？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_6944728659838858926','senior','math','senior_math_c1_i2','基础','填空','设 S＝{−4,4,√16}。集合 S 中共有几个不同元素？','[]','2','【4+2 实战解析】
【题眼切入】先看不同符号是否表示同一个数。
【公式或定理选用】集合按实际元素取值去重。√16 指 16 的非负平方根。
【步骤拆解】√16＝4，故两个写法归入同一元素。−4 与 4 不同，有 S＝{−4,4}。
【易错陷阱】把根号理解成正负两个根，或者按符号个数计数，都会忽视实际取值。
【快速核验】4²＝16 且 4≥0，故 √16 唯一等于 4。
【迁移练习】若另加 |−4|，集合里的不同元素仍是两个。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_b995c70a8f4813ba','设s＝−#,#,√#集合s中共有几个不同元素','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_b995c70a8f4813ba' OR trim(q.stem_text)='设 S＝{−4,4,√16}。集合 S 中共有几个不同元素？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_15236443327528342050','senior','math','senior_math_c1_i2','基础','选择','设 A＝{(1,2),(3,4)}。下列哪个集合与 A 相等？','["A. {(2,1),(3,4)}","B. {(1,2),(4,3)}","C. {(3,4),(1,2)}","D. {1,2,3,4}"]','C','【4+2 实战解析】
【题眼切入】区分两个层次的次序。外层集合顺序可以换，有序数对内部坐标不能随意换。
【公式或定理选用】两个集合相等，须包含完全相同的元素。
【步骤拆解】C 只交换两个有序数对在集合中的位置，仍包含 (1,2) 与 (3,4)。A 和 B 各交换了一个数对内部的坐标。D 将坐标拆成四个单独的数。
【易错陷阱】集合的无序性作用于集合的元素，不作用于元素自己的内部结构。
【快速核验】按 (1,2)、(3,4) 逐个查找，只有 C 两个都包含。
【迁移练习】若点的对象改成不区分先后的二元集合，那么内部交换会得到相等对象。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_c1ba49d73d1a17e3','设a＝#,#,#,#下列哪个集合与a相等','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_c1ba49d73d1a17e3' OR trim(q.stem_text)='设 A＝{(1,2),(3,4)}。下列哪个集合与 A 相等？'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_10410331203824484068','senior','math','senior_math_c1_i2','中等','填空','设 S＝{a＋1,2a−3,7}，其中 a∈ℝ。若 S 恰有三个不同元素，则 a 不能取哪些值？请从小到大用英文逗号隔开填写。','[]','4,5,6','【4+2 实战解析】
【题眼切入】元素数从三减少的原因是某一对表达式取值相同。
【公式或定理选用】三项互不相同等价于任何一对都不相等。
【步骤拆解】令 a＋1＝2a−3 得 a＝4。令 2a−3＝7 得 a＝5。令 a＋1＝7 得 a＝6。去除这三个值后，所有两项相等的可能性都排除。
【易错陷阱】只检查带 a 的两项是否相同，会漏掉它们分别与常数 7 相等的情况。
【快速核验】代 4 得前两项都是 5，代 5 得第二项是 7，代 6 得第一项是 7。
【迁移练习】若把第三项改成另一个常数，仍用三对相等找禁值。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_a3c5738ca669b680','设s＝a＋#,#a−#,#其中a∈ℝ若s恰有三个不同元素则a不能取哪些值请从小到大用英文逗号隔开填写','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_a3c5738ca669b680' OR trim(q.stem_text)='设 S＝{a＋1,2a−3,7}，其中 a∈ℝ。若 S 恰有三个不同元素，则 a 不能取哪些值？请从小到大用英文逗号隔开填写。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_3050328670147620245','senior','math','senior_math_c1_i2','中等','填空','已知 T＝{p²,2p,0} 恰有两个不同元素，求 p。','[]','2','【4+2 实战解析】
【题眼切入】三个表达式恰产生两个值，必须有一对重合，同时排除三个全相同。
【公式或定理选用】可分别讨论哪些表达式相等。若 p² 或 2p 化成零，两者就同时为零。
【步骤拆解】p＝0 时，集合仅有一个元素。p≠0 时 p² 和 2p 都非零，要使元素数等于 2，必须 p²＝2p，得 p＝2。
【易错陷阱】将 p(p−2)＝0 的两个根都保留，会把元素数为 1 的情形当作满足题意。
【快速核验】p＝2 时两个非零项都等于 4，T＝{0,4}。
【迁移练习】若改问恰有三个不同元素，只需排除 p＝0 和 p＝2。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_86550eb4c5591fcc','已知t＝p²,#p,#恰有两个不同元素求p','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_86550eb4c5591fcc' OR trim(q.stem_text)='已知 T＝{p²,2p,0} 恰有两个不同元素，求 p。'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,math_study_json)
SELECT 'min10_bf_senior_math_senior_math_c1_i2_4115727609372992795','senior','math','senior_math_c1_i2','中等','选择','设 x 为实数。若 {x²,(x−2)²}＝{1,9}，则 x 可能取哪些值？','["A. 仅 −1","B. 仅 3","C. −3 或 1","D. −1 或 3"]','D','【4+2 实战解析】
【题眼切入】等式右侧由两个不同值组成，左侧需要分别命中，顺序可互换。
【公式或定理选用】同一个集合的列举顺序不影响相等，两项都必须落入目标集合。
【步骤拆解】x²＝1 时，x＝1 给出重复的 1，x＝−1 给出另一项 9。x²＝9 时，x＝−3 给出 25，x＝3 给出 1，故 x＝−1 或 3。
【易错陷阱】A 和 B 都只验证了一种排列。C 的两个值分别使第二项为 1 或 25，均无法组成 {1,9}。
【快速核验】x＝−1 与 x＝3 会分别使两项取 (1,9) 和 (9,1)。
【迁移练习】也可以用对称 x↔2−x 检验两个答案互换表达式。

【本题分值】5 分

【教材来源】人教B版（2019年版）《高中数学 必修第一册》第 4 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 76" role="img"><title>判断集合元素</title><g fill="#eef3ff" stroke="#2759a5"><rect x="10" y="18" width="125" height="41" rx="6"/><rect x="159" y="18" width="126" height="41" rx="6"/><rect x="309" y="18" width="130" height="41" rx="6"/></g><g fill="#14284b" text-anchor="middle" font-size="14"><text x="72" y="44">识别元素对象</text><text x="222" y="44">核对归属或取值</text><text x="374" y="44">比较不同元素</text></g><path d="M138 38h18l-5-4m5 4l-5 4M288 38h18l-5-4m5 4l-5 4" fill="none" stroke="#2759a5"/></svg>','高中考点过关手册原创练习','fp_253acdfb063cf4ef','设x为实数若x²,x−#²＝#,#则x可能取哪些值','approved','{"textbookReference":{"edition":"人教B版（2019年版）","volume":"高中数学 必修第一册","page":4,"source_url":"https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=11"},"score":5}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='math'
  AND n.node_id='senior_math_c1_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND q.manual_node_id='senior_math_c1_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='math'
  AND (q.text_hash='fp_253acdfb063cf4ef' OR trim(q.stem_text)='设 x 为实数。若 {x²,(x−2)²}＝{1,9}，则 x 可能取哪些值？'));

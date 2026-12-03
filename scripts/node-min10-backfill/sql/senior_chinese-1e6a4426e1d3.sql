INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c6_i10_14682621895805556160','senior','cn','senior_cn_c6_i10','压轴','解答','校刊报道社区修补日，原稿写道：“这张工作台是一本翻开的旧日记。扳手记得哪只车轮颠过石路，针线记得谁把雨衣借给过邻居。等最后一粒纽扣回家，活动室才熄灯。”

这段文字把哪两个层次的修辞联结起来？“最后一粒纽扣回家”中“回家”如何收束这一联结？（6分）','[]','先以旧日记暗喻工作台，再拟人化扳手和针线，把修补物件的过程写成翻阅邻里往事。纽扣“回家”即被缝回原衣，以物件拟人承接上文，既交代活动结束的契机，也写出修补对生活记忆的珍惜。','【教材定位】统编版《语文必修上册》第129页·第八单元·词义的辨析和词语的使用

【题型信号】“联结”和“收束”要求说明跨句的修辞链，需交代意象关系与主题落点。

【原文定位】“工作台是一本翻开的旧日记”建立总喻；“扳手记得”“针线记得”推进喻意；“纽扣回家”落到修补的完成。

【三步踩分公式】
1. 第一句用暗喻把工作台比作旧日记，建立“物件留存经历”的对应。（2分）
2. 让扳手、针线具备人的记忆，展开总喻，把石路、借雨衣这两件生活小事写成被工具记下的往事。（2分）
3. “回家”把纽扣缝回原处写成归家，承接物件的人格化，并以最后一件修补完成引出熄灯，表现修补中的珍惜和人情。（2分）

【教材来源】统编版《语文必修上册》第 129 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=136','','高中考点过关手册原创练习','fp_996b8fa80e6a9c58','校刊报道社区修补日原稿写道这张工作台是一本翻开的旧日记扳手记得哪只车轮颠过石路针线记得谁把雨衣借给过邻居等最后一粒纽扣回家活动室才熄灯这段文字把哪两个层次的修辞联结起来最后一粒纽扣回家中回家如何收束这一联结#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":129,"section":"第八单元·词义的辨析和词语的使用","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=136"},"group":{"key":"语言文字运用","text":"校刊报道社区修补日，原稿写道：“这张工作台是一本翻开的旧日记。扳手记得哪只车轮颠过石路，针线记得谁把雨衣借给过邻居。等最后一粒纽扣回家，活动室才熄灯。”","translation":[]},"question":{"points":6,"ask":"这段文字把哪两个层次的修辞联结起来？“最后一粒纽扣回家”中“回家”如何收束这一联结？","signal":"“联结”和“收束”要求说明跨句的修辞链，需交代意象关系与主题落点。","evidence":"“工作台是一本翻开的旧日记”建立总喻；“扳手记得”“针线记得”推进喻意；“纽扣回家”落到修补的完成。","scoring":[{"points":2,"text":"第一句用暗喻把工作台比作旧日记，建立“物件留存经历”的对应。"},{"points":2,"text":"让扳手、针线具备人的记忆，展开总喻，把石路、借雨衣这两件生活小事写成被工具记下的往事。"},{"points":2,"text":"“回家”把纽扣缝回原处写成归家，承接物件的人格化，并以最后一件修补完成引出熄灯，表现修补中的珍惜和人情。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":129,"section":"第八单元·词义的辨析和词语的使用","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=136"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c6_i10' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c6_i10' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_996b8fa80e6a9c58' OR trim(q.stem_text)='校刊报道社区修补日，原稿写道：“这张工作台是一本翻开的旧日记。扳手记得哪只车轮颠过石路，针线记得谁把雨衣借给过邻居。等最后一粒纽扣回家，活动室才熄灯。”

这段文字把哪两个层次的修辞联结起来？“最后一粒纽扣回家”中“回家”如何收束这一联结？（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i5_17600412895979171621','senior','cn','senior_cn_c12_i5','压轴','解答','阅读下面的原创拟古短诗，完成题目。
《城西旧埠》
断缆苔痕上石矶，旧时灯火到船扉。
黄昏未尽无人渡，独有修桥木屑飞。

有人把全诗读成对旧渡口衰败的单纯惋惜。按“时间层次—细节反证—情意修正”的顺序评析。（6分）','[]','分清昔日灯火延及船门的繁忙与今日断缆长苔、无人过渡的冷落。
末句有修桥的木屑飞动，显示此地仍有劳动和新通行方式正在形成，景象并非一味停滞。
惋惜可以解释旧埠冷落，但全诗还容纳对新旧更替的复杂观察；材料只写修桥，不能断言诗人欣喜或改造已成。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】“单纯”提示检验解释能否覆盖尾句，先辨回望与现见。

【原文定位】“旧时”明示回忆，“断缆”“无人渡”是今日所见，“修桥木屑飞”是未被原解说明的新细节。

【逐句白话直译与实虚词采分】
断缆苔痕上石矶，旧时灯火到船扉。
直译：断缆旁的青苔渐渐爬上石滩；从前岸边灯火一直照到船门。
采分词：上：向上生长；矶：水边突出的岩石；扉：门扇。
黄昏未尽无人渡，独有修桥木屑飞。
直译：黄昏还没有过去，已没有人在此渡河；只有修桥时的木屑仍在飞扬。
采分词：未：还没有；渡：过河；独：只有。

【三步踩分公式】
1. 分清昔日灯火延及船门的繁忙与今日断缆长苔、无人过渡的冷落。（2分）
2. 末句有修桥的木屑飞动，显示此地仍有劳动和新通行方式正在形成，景象并非一味停滞。（2分）
3. 惋惜可以解释旧埠冷落，但全诗还容纳对新旧更替的复杂观察；材料只写修桥，不能断言诗人欣喜或改造已成。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_8633538e48b6b2ce','阅读下面的原创拟古短诗完成题目城西旧埠断缆苔痕上石矶旧时灯火到船扉黄昏未尽无人渡独有修桥木屑飞有人把全诗读成对旧渡口衰败的单纯惋惜按时间层次细节反证情意修正的顺序评析#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《城西旧埠》\n断缆苔痕上石矶，旧时灯火到船扉。\n黄昏未尽无人渡，独有修桥木屑飞。","translation":[{"original":"断缆苔痕上石矶，旧时灯火到船扉。","plain":"断缆旁的青苔渐渐爬上石滩；从前岸边灯火一直照到船门。","notes":"上：向上生长；矶：水边突出的岩石；扉：门扇。"},{"original":"黄昏未尽无人渡，独有修桥木屑飞。","plain":"黄昏还没有过去，已没有人在此渡河；只有修桥时的木屑仍在飞扬。","notes":"未：还没有；渡：过河；独：只有。"}]},"question":{"points":6,"ask":"有人把全诗读成对旧渡口衰败的单纯惋惜。按“时间层次—细节反证—情意修正”的顺序评析。","signal":"“单纯”提示检验解释能否覆盖尾句，先辨回望与现见。","evidence":"“旧时”明示回忆，“断缆”“无人渡”是今日所见，“修桥木屑飞”是未被原解说明的新细节。","scoring":[{"points":2,"text":"分清昔日灯火延及船门的繁忙与今日断缆长苔、无人过渡的冷落。"},{"points":2,"text":"末句有修桥的木屑飞动，显示此地仍有劳动和新通行方式正在形成，景象并非一味停滞。"},{"points":2,"text":"惋惜可以解释旧埠冷落，但全诗还容纳对新旧更替的复杂观察；材料只写修桥，不能断言诗人欣喜或改造已成。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i5' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i5' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_8633538e48b6b2ce' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《城西旧埠》
断缆苔痕上石矶，旧时灯火到船扉。
黄昏未尽无人渡，独有修桥木屑飞。

有人把全诗读成对旧渡口衰败的单纯惋惜。按“时间层次—细节反证—情意修正”的顺序评析。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i5_155430164002494572','senior','cn','senior_cn_c12_i5','基础','解答','阅读下面的原创拟古短诗，完成题目。
《渡口望归》
暮水平沙阔，寒芦隐客舟。
倚门人未返，一雁过西洲。

按“景物—动作—情感”的顺序概括诗意。（6分）','[]','暮水、平沙、寒芦写出渡口空旷而清冷。
倚门是等人归来的动作，舟被遮掩、远人未返。
一雁过洲反衬等候者身边无人，表现思念与盼归。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】题目规定鉴赏路径，应将描写层和情感层逐一对应。

【原文定位】前联“暮水”“寒芦”写渡口；后联“倚门”“未返”“一雁”写等待。

【逐句白话直译与实虚词采分】
暮水平沙阔，寒芦隐客舟。
直译：傍晚水面平静、沙滩开阔，带着寒意的芦苇遮住了远行人的舟。
采分词：暮：傍晚；隐：遮蔽。
倚门人未返，一雁过西洲。
直译：我倚门等候，那个人还没有回来；只有一只雁飞过西边的洲渚。
采分词：未：尚未；洲：水中陆地。

【三步踩分公式】
1. 暮水、平沙、寒芦写出渡口空旷而清冷。（2分）
2. 倚门是等人归来的动作，舟被遮掩、远人未返。（2分）
3. 一雁过洲反衬等候者身边无人，表现思念与盼归。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_74e89f8a50beff24','阅读下面的原创拟古短诗完成题目渡口望归暮水平沙阔寒芦隐客舟倚门人未返一雁过西洲按景物动作情感的顺序概括诗意#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《渡口望归》\n暮水平沙阔，寒芦隐客舟。\n倚门人未返，一雁过西洲。","translation":[{"original":"暮水平沙阔，寒芦隐客舟。","plain":"傍晚水面平静、沙滩开阔，带着寒意的芦苇遮住了远行人的舟。","notes":"暮：傍晚；隐：遮蔽。"},{"original":"倚门人未返，一雁过西洲。","plain":"我倚门等候，那个人还没有回来；只有一只雁飞过西边的洲渚。","notes":"未：尚未；洲：水中陆地。"}]},"question":{"points":6,"ask":"按“景物—动作—情感”的顺序概括诗意。","signal":"题目规定鉴赏路径，应将描写层和情感层逐一对应。","evidence":"前联“暮水”“寒芦”写渡口；后联“倚门”“未返”“一雁”写等待。","scoring":[{"points":2,"text":"暮水、平沙、寒芦写出渡口空旷而清冷。"},{"points":2,"text":"倚门是等人归来的动作，舟被遮掩、远人未返。"},{"points":2,"text":"一雁过洲反衬等候者身边无人，表现思念与盼归。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i5' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i5' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_74e89f8a50beff24' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《渡口望归》
暮水平沙阔，寒芦隐客舟。
倚门人未返，一雁过西洲。

按“景物—动作—情感”的顺序概括诗意。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i5_3650905717324102946','senior','cn','senior_cn_c12_i5','基础','解答','阅读下面的原创拟古短诗，完成题目。
《山寺晓望》
隔竹初闻磬，开扉露满苔。
不知云外日，已上半山来。

抓住两处时间词，说明视听线索怎样帮助读者把握诗的进程。（6分）','[]','“初”点出最初的感知，诗人隔竹听到磬声。
继而开门见露苔，由室内隔竹听声转为对近处的观察。
“已”写发现太阳升高的结果，视线由近移远，显出早晨景色在不知不觉间展开。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】“时间词”“进程”要求先定观察时序，再梳理由听到看的变化。

【原文定位】“初闻”引出清晨最早的感知，“已上”写随后看到的晨光。

【逐句白话直译与实虚词采分】
隔竹初闻磬，开扉露满苔。
直译：隔着竹林刚听见磬声，推开门扇，看见青苔上满是露水。
采分词：初：刚；扉：门扇。
不知云外日，已上半山来。
直译：不觉云层外的太阳已经升到了半山。
采分词：已：已经；上：升至。

【三步踩分公式】
1. “初”点出最初的感知，诗人隔竹听到磬声。（2分）
2. 继而开门见露苔，由室内隔竹听声转为对近处的观察。（2分）
3. “已”写发现太阳升高的结果，视线由近移远，显出早晨景色在不知不觉间展开。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_d1291c21d0def859','阅读下面的原创拟古短诗完成题目山寺晓望隔竹初闻磬开扉露满苔不知云外日已上半山来抓住两处时间词说明视听线索怎样帮助读者把握诗的进程#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《山寺晓望》\n隔竹初闻磬，开扉露满苔。\n不知云外日，已上半山来。","translation":[{"original":"隔竹初闻磬，开扉露满苔。","plain":"隔着竹林刚听见磬声，推开门扇，看见青苔上满是露水。","notes":"初：刚；扉：门扇。"},{"original":"不知云外日，已上半山来。","plain":"不觉云层外的太阳已经升到了半山。","notes":"已：已经；上：升至。"}]},"question":{"points":6,"ask":"抓住两处时间词，说明视听线索怎样帮助读者把握诗的进程。","signal":"“时间词”“进程”要求先定观察时序，再梳理由听到看的变化。","evidence":"“初闻”引出清晨最早的感知，“已上”写随后看到的晨光。","scoring":[{"points":2,"text":"“初”点出最初的感知，诗人隔竹听到磬声。"},{"points":2,"text":"继而开门见露苔，由室内隔竹听声转为对近处的观察。"},{"points":2,"text":"“已”写发现太阳升高的结果，视线由近移远，显出早晨景色在不知不觉间展开。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i5' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i5' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_d1291c21d0def859' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《山寺晓望》
隔竹初闻磬，开扉露满苔。
不知云外日，已上半山来。

抓住两处时间词，说明视听线索怎样帮助读者把握诗的进程。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i2_16778916871357150530','senior','cn','senior_cn_c12_i2','压轴','解答','阅读下面的原创拟古短诗，完成题目。
《访故园不入》
半壁藤阴封旧径，柴门依约识当年。
我来不敢轻推户，恐动檐前燕子眠。

“依约”与“不敢”怎样共同构造诗的抒情分寸？请辨析“怯于面对”和“怜惜环境”两种理解的证据与限度。（6分）','[]','“依约”说明旧园可辨却难以全然复原，记忆与眼前有距离；“不敢”落实为停在门外的迟疑。
藤阴盖径和“识当年”支持对物是人非的怯意，但诗里没有交代具体人事，不能断言祸事。
“恐动”直接点明对燕子的爱惜，也让强烈感怀转为克制的动作，两个层面可并存。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】词语比较结合解释边界，不能把读者联想写成确定的往事。

【原文定位】“依约识当年”并置记忆与模糊的现实；“恐动檐前燕子眠”明说推门顾虑。

【逐句白话直译与实虚词采分】
半壁藤阴封旧径，柴门依约识当年。
直译：半面墙下的藤荫盖住了旧路，我隐约从柴门辨认出当年的样子。
采分词：半壁：半面墙；封：覆盖；依约：隐约。
我来不敢轻推户，恐动檐前燕子眠。
直译：我来到这里不敢轻易推门，怕惊醒屋檐前睡着的燕子。
采分词：轻：轻易；户：门；恐：担心；动：惊动。

【三步踩分公式】
1. “依约”说明旧园可辨却难以全然复原，记忆与眼前有距离；“不敢”落实为停在门外的迟疑。（2分）
2. 藤阴盖径和“识当年”支持对物是人非的怯意，但诗里没有交代具体人事，不能断言祸事。（2分）
3. “恐动”直接点明对燕子的爱惜，也让强烈感怀转为克制的动作，两个层面可并存。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_3e218d00f65edcdc','阅读下面的原创拟古短诗完成题目访故园不入半壁藤阴封旧径柴门依约识当年我来不敢轻推户恐动檐前燕子眠依约与不敢怎样共同构造诗的抒情分寸请辨析怯于面对和怜惜环境两种理解的证据与限度#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《访故园不入》\n半壁藤阴封旧径，柴门依约识当年。\n我来不敢轻推户，恐动檐前燕子眠。","translation":[{"original":"半壁藤阴封旧径，柴门依约识当年。","plain":"半面墙下的藤荫盖住了旧路，我隐约从柴门辨认出当年的样子。","notes":"半壁：半面墙；封：覆盖；依约：隐约。"},{"original":"我来不敢轻推户，恐动檐前燕子眠。","plain":"我来到这里不敢轻易推门，怕惊醒屋檐前睡着的燕子。","notes":"轻：轻易；户：门；恐：担心；动：惊动。"}]},"question":{"points":6,"ask":"“依约”与“不敢”怎样共同构造诗的抒情分寸？请辨析“怯于面对”和“怜惜环境”两种理解的证据与限度。","signal":"词语比较结合解释边界，不能把读者联想写成确定的往事。","evidence":"“依约识当年”并置记忆与模糊的现实；“恐动檐前燕子眠”明说推门顾虑。","scoring":[{"points":2,"text":"“依约”说明旧园可辨却难以全然复原，记忆与眼前有距离；“不敢”落实为停在门外的迟疑。"},{"points":2,"text":"藤阴盖径和“识当年”支持对物是人非的怯意，但诗里没有交代具体人事，不能断言祸事。"},{"points":2,"text":"“恐动”直接点明对燕子的爱惜，也让强烈感怀转为克制的动作，两个层面可并存。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_3e218d00f65edcdc' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《访故园不入》
半壁藤阴封旧径，柴门依约识当年。
我来不敢轻推户，恐动檐前燕子眠。

“依约”与“不敢”怎样共同构造诗的抒情分寸？请辨析“怯于面对”和“怜惜环境”两种理解的证据与限度。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i2_14810932938857108934','senior','cn','senior_cn_c12_i2','基础','解答','阅读下面的原创拟古短诗，完成题目。
《窗前夕照》
远岫吞残照，疏帘漏浅金。
移书临案坐，微暖在衣襟。

“吞”在诗中比“挡”多传达了什么意思？（6分）','[]','“吞”写山峰似乎把余晖一点点收没，形成消逝的动态。
“吞”赋予山峰主动性，使远景既形象又有逐渐暗下去的时间感。
“挡”侧重静态遮隔，较难呼应帘缝漏光、衣上只余微暖的衰减过程。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】比较替换字应写出动词的动态方向和原字效果。

【原文定位】“远岫吞残照”处于傍晚环境，“残”写日光将尽。

【逐句白话直译与实虚词采分】
远岫吞残照，疏帘漏浅金。
直译：远处山峰遮去了剩余的夕阳，稀疏的帘缝里透进淡金色的光。
采分词：岫：山峰；残照：将尽的日光；漏：从缝隙透过。
移书临案坐，微暖在衣襟。
直译：我把书移到桌旁坐下，衣襟上还有一点暖意。
采分词：临：靠近；案：桌。

【三步踩分公式】
1. “吞”写山峰似乎把余晖一点点收没，形成消逝的动态。（2分）
2. “吞”赋予山峰主动性，使远景既形象又有逐渐暗下去的时间感。（2分）
3. “挡”侧重静态遮隔，较难呼应帘缝漏光、衣上只余微暖的衰减过程。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_00de98601789d634','阅读下面的原创拟古短诗完成题目窗前夕照远岫吞残照疏帘漏浅金移书临案坐微暖在衣襟吞在诗中比挡多传达了什么意思#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《窗前夕照》\n远岫吞残照，疏帘漏浅金。\n移书临案坐，微暖在衣襟。","translation":[{"original":"远岫吞残照，疏帘漏浅金。","plain":"远处山峰遮去了剩余的夕阳，稀疏的帘缝里透进淡金色的光。","notes":"岫：山峰；残照：将尽的日光；漏：从缝隙透过。"},{"original":"移书临案坐，微暖在衣襟。","plain":"我把书移到桌旁坐下，衣襟上还有一点暖意。","notes":"临：靠近；案：桌。"}]},"question":{"points":6,"ask":"“吞”在诗中比“挡”多传达了什么意思？","signal":"比较替换字应写出动词的动态方向和原字效果。","evidence":"“远岫吞残照”处于傍晚环境，“残”写日光将尽。","scoring":[{"points":2,"text":"“吞”写山峰似乎把余晖一点点收没，形成消逝的动态。"},{"points":2,"text":"“吞”赋予山峰主动性，使远景既形象又有逐渐暗下去的时间感。"},{"points":2,"text":"“挡”侧重静态遮隔，较难呼应帘缝漏光、衣上只余微暖的衰减过程。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_00de98601789d634' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《窗前夕照》
远岫吞残照，疏帘漏浅金。
移书临案坐，微暖在衣襟。

“吞”在诗中比“挡”多传达了什么意思？（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i2_2970710568195760268','senior','cn','senior_cn_c12_i2','基础','解答','阅读下面的原创拟古短诗，完成题目。
《雨夜读书》
檐雨滴还滴，孤灯明复明。
童眠书未掩，窗纸渐闻莺。

解释“滴还滴”和“明复明”的共同表达效果。（6分）','[]','两个短语用近似结构复现“滴”和“明”，强调雨滴持续、灯火未息。
同样的节奏把滴雨与孤灯并置，写出夜深仍读的现场。
照应孩子已眠、窗外渐有鸟鸣，表现读书经历的时间延续。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】先解释反复的样态，再把反复与雨夜到晨时的跨度联系。

【原文定位】“滴还滴”“明复明”都重复动作或状态，结尾“渐闻莺”提示将晓。

【逐句白话直译与实虚词采分】
檐雨滴还滴，孤灯明复明。
直译：屋檐上的雨水一滴接一滴落下，孤灯仍然亮着。
采分词：还、复：都表示又，突出重复。
童眠书未掩，窗纸渐闻莺。
直译：孩子睡着了，书还没有合上；隔着纸窗渐渐听见黄莺。
采分词：未：没有；掩：合上；渐：渐渐。

【三步踩分公式】
1. 两个短语用近似结构复现“滴”和“明”，强调雨滴持续、灯火未息。（2分）
2. 同样的节奏把滴雨与孤灯并置，写出夜深仍读的现场。（2分）
3. 照应孩子已眠、窗外渐有鸟鸣，表现读书经历的时间延续。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_8b3d00dd218a8433','阅读下面的原创拟古短诗完成题目雨夜读书檐雨滴还滴孤灯明复明童眠书未掩窗纸渐闻莺解释滴还滴和明复明的共同表达效果#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《雨夜读书》\n檐雨滴还滴，孤灯明复明。\n童眠书未掩，窗纸渐闻莺。","translation":[{"original":"檐雨滴还滴，孤灯明复明。","plain":"屋檐上的雨水一滴接一滴落下，孤灯仍然亮着。","notes":"还、复：都表示又，突出重复。"},{"original":"童眠书未掩，窗纸渐闻莺。","plain":"孩子睡着了，书还没有合上；隔着纸窗渐渐听见黄莺。","notes":"未：没有；掩：合上；渐：渐渐。"}]},"question":{"points":6,"ask":"解释“滴还滴”和“明复明”的共同表达效果。","signal":"先解释反复的样态，再把反复与雨夜到晨时的跨度联系。","evidence":"“滴还滴”“明复明”都重复动作或状态，结尾“渐闻莺”提示将晓。","scoring":[{"points":2,"text":"两个短语用近似结构复现“滴”和“明”，强调雨滴持续、灯火未息。"},{"points":2,"text":"同样的节奏把滴雨与孤灯并置，写出夜深仍读的现场。"},{"points":2,"text":"照应孩子已眠、窗外渐有鸟鸣，表现读书经历的时间延续。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_8b3d00dd218a8433' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《雨夜读书》
檐雨滴还滴，孤灯明复明。
童眠书未掩，窗纸渐闻莺。

解释“滴还滴”和“明复明”的共同表达效果。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i2_10129698868068254551','senior','cn','senior_cn_c12_i2','基础','解答','阅读下面的原创拟古短诗，完成题目。
《野渡归舟》
归舟疑不动，岸柳退如流。
低首看新水，青山满一瓯。

诗中“退”字应从谁的视角理解？结合首联说清它写出了什么。（6分）','[]','“退”从归舟上观察者的视角写出。
观察者与船同向前行，感觉身边的船似乎不动；静止的岸柳因参照变化看似向后。
“如流”强化连续而迅疾的观感，使船速由岸景的变化间接呈现。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】一个动词似乎违背常识时，先确定观察者的位置与参照物。

【原文定位】“归舟疑不动”写舟中人相对舟的感受，“岸柳退如流”写视野中岸上景物的逆向运动。

【逐句白话直译与实虚词采分】
归舟疑不动，岸柳退如流。
直译：回航的小船仿佛没有移动，岸边的柳树却像流水一样飞快往后退。
采分词：疑：似乎；退：向后移；如：好像。
低首看新水，青山满一瓯。
直译：低下头去看新取的水，一只杯里映满青山。
采分词：首：头；瓯：小杯。

【三步踩分公式】
1. “退”从归舟上观察者的视角写出。（2分）
2. 观察者与船同向前行，感觉身边的船似乎不动；静止的岸柳因参照变化看似向后。（2分）
3. “如流”强化连续而迅疾的观感，使船速由岸景的变化间接呈现。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_b8468987e45f1145','阅读下面的原创拟古短诗完成题目野渡归舟归舟疑不动岸柳退如流低首看新水青山满一瓯诗中退字应从谁的视角理解结合首联说清它写出了什么#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《野渡归舟》\n归舟疑不动，岸柳退如流。\n低首看新水，青山满一瓯。","translation":[{"original":"归舟疑不动，岸柳退如流。","plain":"回航的小船仿佛没有移动，岸边的柳树却像流水一样飞快往后退。","notes":"疑：似乎；退：向后移；如：好像。"},{"original":"低首看新水，青山满一瓯。","plain":"低下头去看新取的水，一只杯里映满青山。","notes":"首：头；瓯：小杯。"}]},"question":{"points":6,"ask":"诗中“退”字应从谁的视角理解？结合首联说清它写出了什么。","signal":"一个动词似乎违背常识时，先确定观察者的位置与参照物。","evidence":"“归舟疑不动”写舟中人相对舟的感受，“岸柳退如流”写视野中岸上景物的逆向运动。","scoring":[{"points":2,"text":"“退”从归舟上观察者的视角写出。"},{"points":2,"text":"观察者与船同向前行，感觉身边的船似乎不动；静止的岸柳因参照变化看似向后。"},{"points":2,"text":"“如流”强化连续而迅疾的观感，使船速由岸景的变化间接呈现。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i2' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i2' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_b8468987e45f1145' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《野渡归舟》
归舟疑不动，岸柳退如流。
低首看新水，青山满一瓯。

诗中“退”字应从谁的视角理解？结合首联说清它写出了什么。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i3_12179349564672490446','senior','cn','senior_cn_c12_i3','压轴','解答','阅读下面的原创拟古短诗，完成题目。
《夜补堤》
隔岸万窗灯欲灭，泥深一火守低堤。
鸡鸣始见人收锸，袖带秋潮过柳西。

首联的“万”与“一”及“灯守低堤”分别用了什么手法？末联怎样回收首联留下的人物线索？（6分）','[]','“万”与“一”，以及将灭与仍亮构成强反差，突出堤灯的独存。
“一火守低堤”把人的守堤动作先赋给灯火，用拟人写景并以灯提示人物。
鸡鸣才收锸揭明彻夜补堤，袖上潮痕写劳作艰辛；由先见灯到后见人，关注落在守护一堤的劳动者。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】一题多手法，分别定位数量关系、谓语移置与叙事揭示。

【原文定位】“万窗”将灭与“一火”独亮形成对照；“守”原可写人；“人收锸”“袖带秋潮”补足熬夜劳动者。

【逐句白话直译与实虚词采分】
隔岸万窗灯欲灭，泥深一火守低堤。
直译：对岸千家万户的灯将要熄灭，深泥里却有一盏灯守在低矮的堤上。
采分词：隔：隔着河；欲：将要；火：灯火。
鸡鸣始见人收锸，袖带秋潮过柳西。
直译：鸡鸣时才看见那人收起铁锹，袖上带着秋潮的水痕走过柳树西边。
采分词：始：才；锸：锹；带：沾带。

【三步踩分公式】
1. “万”与“一”，以及将灭与仍亮构成强反差，突出堤灯的独存。（2分）
2. “一火守低堤”把人的守堤动作先赋给灯火，用拟人写景并以灯提示人物。（2分）
3. 鸡鸣才收锸揭明彻夜补堤，袖上潮痕写劳作艰辛；由先见灯到后见人，关注落在守护一堤的劳动者。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_dc14a3a813a7d84e','阅读下面的原创拟古短诗完成题目夜补堤隔岸万窗灯欲灭泥深一火守低堤鸡鸣始见人收锸袖带秋潮过柳西首联的万与一及灯守低堤分别用了什么手法末联怎样回收首联留下的人物线索#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《夜补堤》\n隔岸万窗灯欲灭，泥深一火守低堤。\n鸡鸣始见人收锸，袖带秋潮过柳西。","translation":[{"original":"隔岸万窗灯欲灭，泥深一火守低堤。","plain":"对岸千家万户的灯将要熄灭，深泥里却有一盏灯守在低矮的堤上。","notes":"隔：隔着河；欲：将要；火：灯火。"},{"original":"鸡鸣始见人收锸，袖带秋潮过柳西。","plain":"鸡鸣时才看见那人收起铁锹，袖上带着秋潮的水痕走过柳树西边。","notes":"始：才；锸：锹；带：沾带。"}]},"question":{"points":6,"ask":"首联的“万”与“一”及“灯守低堤”分别用了什么手法？末联怎样回收首联留下的人物线索？","signal":"一题多手法，分别定位数量关系、谓语移置与叙事揭示。","evidence":"“万窗”将灭与“一火”独亮形成对照；“守”原可写人；“人收锸”“袖带秋潮”补足熬夜劳动者。","scoring":[{"points":2,"text":"“万”与“一”，以及将灭与仍亮构成强反差，突出堤灯的独存。"},{"points":2,"text":"“一火守低堤”把人的守堤动作先赋给灯火，用拟人写景并以灯提示人物。"},{"points":2,"text":"鸡鸣才收锸揭明彻夜补堤，袖上潮痕写劳作艰辛；由先见灯到后见人，关注落在守护一堤的劳动者。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_dc14a3a813a7d84e' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《夜补堤》
隔岸万窗灯欲灭，泥深一火守低堤。
鸡鸣始见人收锸，袖带秋潮过柳西。

首联的“万”与“一”及“灯守低堤”分别用了什么手法？末联怎样回收首联留下的人物线索？（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i3_1162734291426225560','senior','cn','senior_cn_c12_i3','基础','解答','阅读下面的原创拟古短诗，完成题目。
《溪桥晚坐》
晚云连野静，溪影抱桥斜。
一橹穿深绿，惊开两岸花。

后联怎样运用动静关系来写溪景？（6分）','[]','首联用晚云、静野和斜桥倒影建构安静的背景。
后联以船橹破开深绿水面，促使岸花的倒影波动，动感集中于瞬间。
微动衬托周围原先的宁静，同时让傍晚溪景显得鲜活。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】先指出静景，再说明动态进入后改变了什么。

【原文定位】“野静”“溪影”是静景；一橹掠过打散倒映花影，是局部短暂的动态。

【逐句白话直译与实虚词采分】
晚云连野静，溪影抱桥斜。
直译：晚云与静静的野地相连，溪水里的影子绕着桥斜斜地延伸。
采分词：抱：环绕；斜：倾斜。
一橹穿深绿，惊开两岸花。
直译：一支船橹划过深绿色的水面，水波荡开两岸花朵的倒影。
采分词：橹：拨水行舟的器具；惊开：惊动并使其散开。

【三步踩分公式】
1. 首联用晚云、静野和斜桥倒影建构安静的背景。（2分）
2. 后联以船橹破开深绿水面，促使岸花的倒影波动，动感集中于瞬间。（2分）
3. 微动衬托周围原先的宁静，同时让傍晚溪景显得鲜活。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_0b51ac8db0ee3ba9','阅读下面的原创拟古短诗完成题目溪桥晚坐晚云连野静溪影抱桥斜一橹穿深绿惊开两岸花后联怎样运用动静关系来写溪景#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《溪桥晚坐》\n晚云连野静，溪影抱桥斜。\n一橹穿深绿，惊开两岸花。","translation":[{"original":"晚云连野静，溪影抱桥斜。","plain":"晚云与静静的野地相连，溪水里的影子绕着桥斜斜地延伸。","notes":"抱：环绕；斜：倾斜。"},{"original":"一橹穿深绿，惊开两岸花。","plain":"一支船橹划过深绿色的水面，水波荡开两岸花朵的倒影。","notes":"橹：拨水行舟的器具；惊开：惊动并使其散开。"}]},"question":{"points":6,"ask":"后联怎样运用动静关系来写溪景？","signal":"先指出静景，再说明动态进入后改变了什么。","evidence":"“野静”“溪影”是静景；一橹掠过打散倒映花影，是局部短暂的动态。","scoring":[{"points":2,"text":"首联用晚云、静野和斜桥倒影建构安静的背景。"},{"points":2,"text":"后联以船橹破开深绿水面，促使岸花的倒影波动，动感集中于瞬间。"},{"points":2,"text":"微动衬托周围原先的宁静，同时让傍晚溪景显得鲜活。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_0b51ac8db0ee3ba9' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《溪桥晚坐》
晚云连野静，溪影抱桥斜。
一橹穿深绿，惊开两岸花。

后联怎样运用动静关系来写溪景？（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i3_4960230324968083354','senior','cn','senior_cn_c12_i3','基础','解答','阅读下面的原创拟古短诗，完成题目。
《山村闻笛》
归樵过石径，炊雾入篱门。
何处横笛起，清声到远村。

比较前联与后联的描写角度，说说这种组合的作用。（6分）','[]','前联着重写樵夫归家和炊雾进门的视觉画面。
后联写从不明来源到远处可闻的笛声，是听觉描写。
由近处可见的日常田园描写拓展到远处可闻的声音，使山村有空间层次也有生活气息。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】“角度”要求指明感官以及各自的具体内容。

【原文定位】“过石径”“入篱门”入眼，“横笛”“清声”入耳。

【逐句白话直译与实虚词采分】
归樵过石径，炊雾入篱门。
直译：归来的樵夫走过石径，做饭的烟气飘进了篱笆门。
采分词：樵：樵夫；炊：做饭；入：进入。
何处横笛起，清声到远村。
直译：不知何处响起笛声，清越的声音一直传到远处村庄。
采分词：何处：哪里；清：清越。

【三步踩分公式】
1. 前联着重写樵夫归家和炊雾进门的视觉画面。（2分）
2. 后联写从不明来源到远处可闻的笛声，是听觉描写。（2分）
3. 由近处可见的日常田园描写拓展到远处可闻的声音，使山村有空间层次也有生活气息。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_0123a3e74f656c3d','阅读下面的原创拟古短诗完成题目山村闻笛归樵过石径炊雾入篱门何处横笛起清声到远村比较前联与后联的描写角度说说这种组合的作用#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《山村闻笛》\n归樵过石径，炊雾入篱门。\n何处横笛起，清声到远村。","translation":[{"original":"归樵过石径，炊雾入篱门。","plain":"归来的樵夫走过石径，做饭的烟气飘进了篱笆门。","notes":"樵：樵夫；炊：做饭；入：进入。"},{"original":"何处横笛起，清声到远村。","plain":"不知何处响起笛声，清越的声音一直传到远处村庄。","notes":"何处：哪里；清：清越。"}]},"question":{"points":6,"ask":"比较前联与后联的描写角度，说说这种组合的作用。","signal":"“角度”要求指明感官以及各自的具体内容。","evidence":"“过石径”“入篱门”入眼，“横笛”“清声”入耳。","scoring":[{"points":2,"text":"前联着重写樵夫归家和炊雾进门的视觉画面。"},{"points":2,"text":"后联写从不明来源到远处可闻的笛声，是听觉描写。"},{"points":2,"text":"由近处可见的日常田园描写拓展到远处可闻的声音，使山村有空间层次也有生活气息。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_0123a3e74f656c3d' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《山村闻笛》
归樵过石径，炊雾入篱门。
何处横笛起，清声到远村。

比较前联与后联的描写角度，说说这种组合的作用。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i3_12803788965925531685','senior','cn','senior_cn_c12_i3','基础','解答','阅读下面的原创拟古短诗，完成题目。
《小院初雪》
梅枝初着雪，似系素丝轻。
犬踏阶前过，疏痕入月明。

“似系素丝轻”运用了什么手法？请写出本体、喻体和相似点。（6分）','[]','这是明喻，本体为梅枝上刚附着的薄雪。
喻体是系在枝上的白色丝线。
两者都显白而纤细轻盈，借可触的丝线把初雪的薄与轻写出来。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】有“似”还需找出两个名物与共通特征，避免只抄手法名。

【原文定位】比较“枝上初着的雪”与“系于枝上的素丝”，两者同在梅枝这一承载面。

【逐句白话直译与实虚词采分】
梅枝初着雪，似系素丝轻。
直译：梅树枝条刚粘上雪，像轻轻系上了白色丝线。
采分词：着：附着；似：好像；素：白色。
犬踏阶前过，疏痕入月明。
直译：狗从台阶前踏过，几枚稀疏的脚印留在明亮的月光下。
采分词：阶：台阶；疏：稀。

【三步踩分公式】
1. 这是明喻，本体为梅枝上刚附着的薄雪。（2分）
2. 喻体是系在枝上的白色丝线。（2分）
3. 两者都显白而纤细轻盈，借可触的丝线把初雪的薄与轻写出来。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_f39e9c3880101060','阅读下面的原创拟古短诗完成题目小院初雪梅枝初着雪似系素丝轻犬踏阶前过疏痕入月明似系素丝轻运用了什么手法请写出本体喻体和相似点#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《小院初雪》\n梅枝初着雪，似系素丝轻。\n犬踏阶前过，疏痕入月明。","translation":[{"original":"梅枝初着雪，似系素丝轻。","plain":"梅树枝条刚粘上雪，像轻轻系上了白色丝线。","notes":"着：附着；似：好像；素：白色。"},{"original":"犬踏阶前过，疏痕入月明。","plain":"狗从台阶前踏过，几枚稀疏的脚印留在明亮的月光下。","notes":"阶：台阶；疏：稀。"}]},"question":{"points":6,"ask":"“似系素丝轻”运用了什么手法？请写出本体、喻体和相似点。","signal":"有“似”还需找出两个名物与共通特征，避免只抄手法名。","evidence":"比较“枝上初着的雪”与“系于枝上的素丝”，两者同在梅枝这一承载面。","scoring":[{"points":2,"text":"这是明喻，本体为梅枝上刚附着的薄雪。"},{"points":2,"text":"喻体是系在枝上的白色丝线。"},{"points":2,"text":"两者都显白而纤细轻盈，借可触的丝线把初雪的薄与轻写出来。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_f39e9c3880101060' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《小院初雪》
梅枝初着雪，似系素丝轻。
犬踏阶前过，疏痕入月明。

“似系素丝轻”运用了什么手法？请写出本体、喻体和相似点。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status,cn_study_json)
SELECT 'min10_bf_senior_chinese_senior_cn_c12_i3_9804890007736785743','senior','cn','senior_cn_c12_i3','基础','解答','阅读下面的原创拟古短诗，完成题目。
《新晴》
昨夜篷窗暗雨敲，今朝新日满溪桥。
儿童争放纸鸢去，一线牵开碧海潮。

结合时间词，指出首句与次句的主要手法及其作用。（6分）','[]','前两句用跨时对比，先写昨夜暗雨，再写今朝日光。
窗内昏暗与全桥照亮相映，突出雨过天晴后豁然明亮。
为后联儿童趁晴放风筝提供背景，也预先转出明快情绪。','【教材定位】统编版《语文必修上册》第69页·第三单元·单元学习任务与文学短评

【题型信号】聚焦前两句，不把末句的想象当作首联技法。

【原文定位】“昨夜”与“今朝”并列，“暗雨”与“新日”相反。

【逐句白话直译与实虚词采分】
昨夜篷窗暗雨敲，今朝新日满溪桥。
直译：昨夜雨点敲打着昏暗的篷窗，今早新的日光洒满溪桥。
采分词：篷窗：船篷的窗；今朝：今早；满：铺满。
儿童争放纸鸢去，一线牵开碧海潮。
直译：孩子们争着把纸风筝放上天，一条细线仿佛牵开了碧蓝天空中的潮水。
采分词：鸢：风筝；碧海：这里指形似海面的蓝天。

【三步踩分公式】
1. 前两句用跨时对比，先写昨夜暗雨，再写今朝日光。（2分）
2. 窗内昏暗与全桥照亮相映，突出雨过天晴后豁然明亮。（2分）
3. 为后联儿童趁晴放风筝提供背景，也预先转出明快情绪。（2分）

【教材来源】统编版《语文必修上册》第 69 页（印刷页码）
https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76','','高中考点过关手册原创练习','fp_117d6bb6f8a19738','阅读下面的原创拟古短诗完成题目新晴昨夜篷窗暗雨敲今朝新日满溪桥儿童争放纸鸢去一线牵开碧海潮结合时间词指出首句与次句的主要手法及其作用#分','approved','{"version":1,"textbookTrace":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"},"group":{"key":"古代诗歌阅读","text":"阅读下面的原创拟古短诗，完成题目。\n《新晴》\n昨夜篷窗暗雨敲，今朝新日满溪桥。\n儿童争放纸鸢去，一线牵开碧海潮。","translation":[{"original":"昨夜篷窗暗雨敲，今朝新日满溪桥。","plain":"昨夜雨点敲打着昏暗的篷窗，今早新的日光洒满溪桥。","notes":"篷窗：船篷的窗；今朝：今早；满：铺满。"},{"original":"儿童争放纸鸢去，一线牵开碧海潮。","plain":"孩子们争着把纸风筝放上天，一条细线仿佛牵开了碧蓝天空中的潮水。","notes":"鸢：风筝；碧海：这里指形似海面的蓝天。"}]},"question":{"points":6,"ask":"结合时间词，指出首句与次句的主要手法及其作用。","signal":"聚焦前两句，不把末句的想象当作首联技法。","evidence":"“昨夜”与“今朝”并列，“暗雨”与“新日”相反。","scoring":[{"points":2,"text":"前两句用跨时对比，先写昨夜暗雨，再写今朝日光。"},{"points":2,"text":"窗内昏暗与全桥照亮相映，突出雨过天晴后豁然明亮。"},{"points":2,"text":"为后联儿童趁晴放风筝提供背景，也预先转出明快情绪。"}],"optionDiagnostics":[]},"textbookReference":{"edition":"统编版","volume":"语文必修上册","page":69,"section":"第三单元·单元学习任务与文学短评","source_url":"https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=76"}}'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='cn'
  AND n.node_id='senior_cn_c12_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND q.manual_node_id='senior_cn_c12_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='cn'
  AND (q.text_hash='fp_117d6bb6f8a19738' OR trim(q.stem_text)='阅读下面的原创拟古短诗，完成题目。
《新晴》
昨夜篷窗暗雨敲，今朝新日满溪桥。
儿童争放纸鸢去，一线牵开碧海潮。

结合时间词，指出首句与次句的主要手法及其作用。（6分）'));

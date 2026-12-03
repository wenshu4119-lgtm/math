INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c12_i1_5859177733486999872','senior','geo','senior_geo_c12_i1','基础','选择','某山间县原以销售耐储运的杂粮为主。新建预冷站后，合作社可将当地种植的草莓在当晚用冷藏车送抵大城市。连续两年，合作社草莓种植面积明显增加，水源和种植地的坡度未变。导致该合作社农业区位选择变化的关键是（　　）','["A. 保鲜运输条件改善，城市鲜果市场对种植的拉动增强","B. 水源更稳定，灌溉开始替代天然降水","C. 坡耕地平整使草莓地首次能够机械化","D. 杂粮自身更耐运输，因此最能解释草莓扩种"]','A','【区域定位与空间尺度】把分析范围限定为给定县的生产端和相连城市的销售端。建设前后相隔时间短，水源与土地条件稳定，可作为对照的背景条件。

【图文信息解码（审题破局点）】抓住条件变化发生的先后次序。草莓过去在长途运输中易面临品质损失，预冷及冷藏车解决了易腐产品进入城市市场的现实限制。

【地理过程与因果链推演（综合思维）】田头预冷配套冷藏运输 → 运输过程中的品质损失降低 → 进入城市鲜果市场的范围扩大 → 合作社调整种植面积。当地具备草莓生长条件。过去产品难以保质到达远端市场，预期收益因损耗而受限。预冷与当晚运输使保鲜条件及到达时间改善，因而在同等自然条件下，草莓面积有扩大动力。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜「保鲜运输条件改善，城市鲜果市场对种植的拉动增强」变化发生于预冷、长途保质和销售环节。草莓能在城市销售，给合作社调整种植结构提供收益条件。
B项｜忽略控制条件｜「水源更稳定，灌溉开始替代天然降水」材料对水源条件给出建设前后稳定这一前提，没有新增灌溉工程。生产面积变化无法由水源变化解释。
C项｜虚构地块改造｜「坡耕地平整使草莓地首次能够机械化」材料明示坡度未变。平整地块与机械化均缺乏依据，且无法解释鲜果当晚抵城。
D项｜误用背景条件｜「杂粮自身更耐运输，因此最能解释草莓扩种」杂粮耐储运说明旧结构形成背景。预冷站降低的是草莓的销售限制，由此可解释新的收益差。

【人教版高中地理教材溯源】高中地理必修第二册 第三章第一节 农业区位因素及其变化 P54–59（印刷页码）。农业区位受到水热、地形、土壤等自然条件以及市场、交通、技术等条件共同制约。改善运输和冷藏能扩大易腐产品的市场范围。
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/8452d2cf-1a23-4656-84b9-26616cbd2eff.pkg/pdf.pdf#page=59

【高考名师延展与思维升华】延伸到生鲜乳或鲜切花时，比较运输前后的可售比例和到货期限，再说明哪一环拓展了市场。若改问当地生产优势，要同时指出生产地的供货条件。

【相关知识点】第一节农业区位因素及其变化。交通改变空间可达性和运输成本，保鲜改变每批货在途中的净损失。农业品类随之调整时还要看当地能否生产、外地是否有需求。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第二册》第 54–59 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/8452d2cf-1a23-4656-84b9-26616cbd2eff.pkg/pdf.pdf#page=59','','高中考点过关手册原创练习','fp_33f0d78b144eb055','某山间县原以销售耐储运的杂粮为主新建预冷站后合作社可将当地种植的草莓在当晚用冷藏车送抵大城市连续两年合作社草莓种植面积明显增加水源和种植地的坡度未变导致该合作社农业区位选择变化的关键是','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c12_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c12_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_33f0d78b144eb055' OR trim(q.stem_text)='某山间县原以销售耐储运的杂粮为主。新建预冷站后，合作社可将当地种植的草莓在当晚用冷藏车送抵大城市。连续两年，合作社草莓种植面积明显增加，水源和种植地的坡度未变。导致该合作社农业区位选择变化的关键是（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c13_i8_13404868127621608949','senior','geo','senior_geo_c13_i8','基础','选择','甲县开通通往乙市中心医院附近车站的定时接驳线，县城到该医院的公交换乘时间由55分钟降到20分钟。医生数量与挂号制度均维持原状。最直接的地理效应是（　　）','["A. 甲县居民就医的跨地时间成本下降","B. 乙市中心医院增加了医疗人员供给","C. 甲县对外的大宗货物运价同步下降","D. 县域原有公共服务从此全部撤并"]','A','【区域定位与空间尺度】两地位于同一城市群的通勤尺度，题干考查的是枢纽与县域之间衔接改善产生的影响。先分清客流联系和围绕货运产生的产业联系。

【图文信息解码（审题破局点）】将“换乘时间缩短”与“医生数量和挂号制度维持原状”分别标注。新线路改变了到达服务点的阻力，因此先判断跨地服务联系。

【地理过程与因果链推演（综合思维）】县城至医院换乘时间缩短 → 异地就医的出行成本降低 → 乙市医疗服务覆盖范围有望扩大。在相同的就医服务配置下，接驳使更多居民可以在可接受时间内到达同一医院。交通首先改变时间可达性，由此可能改变实际服务联系的空间范围。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜「甲县居民就医的跨地时间成本下降」公交换乘缩短35分钟，材料直接观测的是到达医院的时间条件改善。
B项｜混淆供给与交通｜「乙市中心医院增加了医疗人员供给」题干给定医生数量保持稳定。可达性提高可影响需求流动，无法据此推出医疗人员增加。
C项｜错置运输对象｜「甲县对外的大宗货物运价同步下降」定时接驳线连通居民与医院，为客运服务。货运价格还需要依据货运线路和运力等条件。
D项｜夸大影响程度｜「县域原有公共服务从此全部撤并」相邻医院的通达性变化可以影响使用方向。本地设施是否调整还取决于部门决策和需求。

【人教版高中地理教材溯源】高中地理必修第二册 第四章第二节 交通运输布局对区域发展的影响 P87–91（印刷页码）。交通运输布局改变人口和货物流动的成本与范围。通达性改善能够扩大服务设施的辐射范围，也可能改变区域活动所依托的交通节点。
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/8452d2cf-1a23-4656-84b9-26616cbd2eff.pkg/pdf.pdf#page=92

【高考名师延展与思维升华】换成县域工人跨城通勤或外地消费者购物时，可先算缩短的时间，再找目的地属于哪类服务。判断空间影响时说明哪一方的可达性改变。

【相关知识点】【第二节交通运输布局对区域发展的影响】拓展1 交通运输布局对区域发展的影响。干线开通与接驳改善发生在不同层级。干线改变枢纽之间的移动时间，接驳改变居民到枢纽的时间。次级城市是否受惠还要结合站点位置和班次。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第二册》第 87–91 页（印刷页码）
https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/8452d2cf-1a23-4656-84b9-26616cbd2eff.pkg/pdf.pdf#page=92','','高中考点过关手册原创练习','fp_5bf59253d43e1a33','甲县开通通往乙市中心医院附近车站的定时接驳线县城到该医院的公交换乘时间由#分钟降到#分钟医生数量与挂号制度均维持原状最直接的地理效应是','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c13_i8' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c13_i8' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_5bf59253d43e1a33' OR trim(q.stem_text)='甲县开通通往乙市中心医院附近车站的定时接驳线，县城到该医院的公交换乘时间由55分钟降到20分钟。医生数量与挂号制度均维持原状。最直接的地理效应是（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c16_i3_8769917434483633018','senior','geo','senior_geo_c16_i3','基础','选择','某地层剖面显示，灰色花岗岩体切穿一套石灰岩层，接触带石灰岩已成为大理岩。晚期河谷中的砾石层同时含两类岩块，覆盖在接触带上。对图中关系的判断正确的是（　　）','["A. 大理岩的出现说明部分石灰岩发生了变质","B. 石灰岩形成时间晚于花岗岩体的侵入","C. 砾石层记录了岩浆在河谷上空直接凝固","D. 大理岩和砾石层均属于岩浆岩"]','A','【区域定位与空间尺度】按局地剖面尺度观察三段证据。岩性与接触位置均可用于推断过程。先分别识别原岩、接触带及河谷堆积，再判断发生顺序。

【图文信息解码（审题破局点）】“切穿”可用于判断两岩体的相对先后，“接触带”可定位受热的位置，“砾石覆盖”可用于判断晚期地表破碎和沉积。

【地理过程与因果链推演（综合思维）】石灰岩层已形成 → 岩浆侵入并与围岩发生热交换 → 接触带石灰岩发生变质 → 后期风化侵蚀和堆积形成砾石层。石灰岩先于切穿它的岩浆侵入事件。接触带大理岩指示固态石灰岩受热变质。砾石层覆盖接触带，说明岩石先形成，后在地表受到外力破碎、搬运及堆积。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜「大理岩的出现说明部分石灰岩发生了变质」大理岩位于石灰岩与花岗岩体相接处，围岩受高温影响发生固态矿物与结构变化。
B项｜倒置相对年龄｜「石灰岩形成时间晚于花岗岩体的侵入」花岗岩切过石灰岩层，古老被切穿、年轻切穿者的原则给出相反的形成次序。
C项｜混淆内外力过程｜「砾石层记录了岩浆在河谷上空直接凝固」砾石是已有岩石破碎、搬运后的堆积物。岩浆凝固可形成岩体，两过程中的物质来源不同。
D项｜忽略岩性与成岩条件｜「大理岩和砾石层均属于岩浆岩」大理岩为变质岩。题目描述的砾石层是外力堆积物，材料尚未交代已固结成岩。

【人教版高中地理教材溯源】高中地理选择性必修1《自然地理基础》 第二章第一节 塑造地表形态的力量 P22–23（印刷页码）。岩浆冷却形成岩浆岩。已有岩石可在温度和压力作用下变质，出露地表后可被风化侵蚀而成为碎屑，碎屑埋藏并成岩后形成沉积岩。
https://www.jiaocaixiazai.com/read/373d48bd-c1b4-4edd-b148-628713692ba3/27.html

【高考名师延展与思维升华】剖面阅读先查切穿、覆盖和转变边界，再为每一处判断附上具体的地质过程。遇见碎屑堆积时，继续查看材料是否说明已发生埋藏压实和胶结。

【相关知识点】【第一节塑造地表形态的力量】知识3 岩石圈的物质循环。成岩作用把已沉积的物质固结成岩，变质作用使固态岩石的矿物或结构在温压条件下改变。若出现熔融和冷却，需分析岩浆活动。

【教材来源】人民教育出版社·普通高中教科书《高中地理选择性必修1《自然地理基础》》第 22–23 页（印刷页码）
https://www.jiaocaixiazai.com/read/373d48bd-c1b4-4edd-b148-628713692ba3/27.html','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 296" width="580" height="296" role="img" aria-label="地理要素传导链">
    <rect width="580" height="296" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">剖面记录</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">花岗岩体切穿石灰岩层</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">两者之间存在大理岩接触带</text>
      <path d="M290 200v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="216" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="246" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">砾石层同时含两类岩块</text>
      
  </svg>','高中考点过关手册原创练习','fp_8ace8bbc68941c38','某地层剖面显示灰色花岗岩体切穿一套石灰岩层接触带石灰岩已成为大理岩晚期河谷中的砾石层同时含两类岩块覆盖在接触带上对图中关系的判断正确的是','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c16_i3' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c16_i3' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_8ace8bbc68941c38' OR trim(q.stem_text)='某地层剖面显示，灰色花岗岩体切穿一套石灰岩层，接触带石灰岩已成为大理岩。晚期河谷中的砾石层同时含两类岩块，覆盖在接触带上。对图中关系的判断正确的是（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c17_i1_343437870044882897','senior','geo','senior_geo_c17_i1','基础','选择','某站3小时观测示例如图。14时气温22℃、气压1007百帕、偏南风。16时短暂降雨并转偏北风。17时气温12℃、气压1014百帕、雨停。区域天气图另显示北方冷空气正南下。最合理的解释是（　　）','["A. 冷锋过境，测站由较暖气团环境转为冷气团控制","B. 暖锋过境，暖空气在17时已接替冷空气","C. 准静止锋长期停留造成连续多日降水","D. 仅因当日夜间地面辐射降温而出现这些变化"]','A','【区域定位与空间尺度】材料为北半球某地面站在一个天气尺度内的连续记录。对同一测站按时间比较，可观察天气系统通过所带来的局地变化。

【图文信息解码（审题破局点）】气温下降10℃、气压上升7百帕，与风向偏北的变化应合并使用。区域图交代冷空气主动运动方向，给出辨别锋面性质的独立证据。

【地理过程与因果链推演（综合思维）】冷空气主动南下 → 暖空气在锋面附近被迫抬升 → 短时降雨伴随风向改变 → 冷气团过境后控制测站。偏南风和较高气温表明过境前相对暖。冷空气向南推进使暖空气在交界面附近被抬升，出现降水条件。过境后降温、升压及偏北风持续，与冷气团抵达一致。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜「冷锋过境，测站由较暖气团环境转为冷气团控制」冷空气主动南下、过境性降雨及显著降温升压形成一致证据。
B项｜错判主动气团｜「暖锋过境，暖空气在17时已接替冷空气」材料提供冷空气主动南下，测站在后期降温且偏北风，与暖气团接替的解释不符。
C项｜错用时间尺度｜「准静止锋长期停留造成连续多日降水」时间记录仅跨3小时，且雨已停止，运动空间线索说明锋面发生了通过。
D项｜只用一个变量｜「仅因当日夜间地面辐射降温而出现这些变化」测站变化发生于下午，并有冷空气南下、风向转变和明显升压。夜间辐射降温无法同时说明所列现象。

【人教版高中地理教材溯源】高中地理选择性必修1《自然地理基础》 第三章第一节 常见天气系统 P42–44（印刷页码）。常见锋面包括冷锋、暖锋和准静止锋。冷锋通过时常伴云雨及风向转变，过境后在冷气团控制下气温下降、气压上升。
https://www.jiaocaixiazai.com/read/373d48bd-c1b4-4edd-b148-628713692ba3/47.html

【高考名师延展与思维升华】锋面通过的判断按先核对过境前后气温和气压，再核对风向与天气图的次序进行。若材料另给海拔站列，应把不同地点的比较放在相同时间。

【相关知识点】【第一节常见天气系统】知识1 锋与天气。单一时刻的降雨既可能来自锋面，也可能由局地对流等过程引发。要把气压、气温、风向和降水的顺序性证据合在一起分析。

【教材来源】人民教育出版社·普通高中教科书《高中地理选择性必修1《自然地理基础》》第 42–44 页（印刷页码）
https://www.jiaocaixiazai.com/read/373d48bd-c1b4-4edd-b148-628713692ba3/47.html','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 228" width="580" height="228" role="img" aria-label="地理要素传导链">
    <rect width="580" height="228" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">14时　22℃｜1007百帕｜偏南风</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">16时　短时降雨｜转偏北风</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">17时　12℃｜1014百帕｜雨停</text>
      
  </svg>','高中考点过关手册原创练习','fp_a76acf33f973a935','某站#小时观测示例如图#时气温#℃气压#百帕偏南风#时短暂降雨并转偏北风#时气温#℃气压#百帕雨停区域天气图另显示北方冷空气正南下最合理的解释是','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c17_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c17_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_a76acf33f973a935' OR trim(q.stem_text)='某站3小时观测示例如图。14时气温22℃、气压1007百帕、偏南风。16时短暂降雨并转偏北风。17时气温12℃、气压1014百帕、雨停。区域天气图另显示北方冷空气正南下。最合理的解释是（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c18_i13_2914585398659074941','senior','geo','senior_geo_c18_i13','基础','解答','一座无地表出流的湖泊分两年观测。第一年湖面降水、入湖径流、湖面蒸发分别为12、35、50，第二年分别为15、35、48。各数单位均为百万立方米。两年地下水净交换量均为0。示意图给出计算的控制边界。
计算两年的湖泊储水变化量，并说明第二年收支相对前一年变化的来由。（8分）','[]','第一年降水12、径流35、蒸发50体现水量收入减去水量支出。计算12＋35－50＝－3，年末相对年初储水净减少300万立方米。【2分】
第二年降水15、径流35、蒸发48体现封闭湖水量平衡。计算15＋35－48＝2，年末相对年初储水净增加200万立方米。【2分】
湖面降水增加、蒸发减少，径流不变体现储水净变化的收支分项分析。输入增加300万立方米且输出减少200万立方米，合使第二年的净变化比第一年增加500万立方米。两年累计储水仍减少100万立方米。【4分】','【区域定位与空间尺度】把研究对象限定为封闭湖及以湖岸为控制边界的全年水量。湖外流域产生的径流已计入入湖量，湖面降水和蒸发均已换算为同单位体积。

【图文信息解码（审题破局点）】入湖径流与湖面降水是两项输入。湖泊无地表出流、地下水净交换为0，输出项仅为蒸发。比较两个年份时先逐年算净收支，再算单项变化。

【地理过程与因果链推演（综合思维）】选定湖泊控制边界和一年时段 → 分开列输入与输出 → 求净储水变化量 → 用单项收支增量解释跨年变化。第一年输入12＋35＝47，输出50，净变化为负3。第二年输入15＋35＝50，输出48，净变化为正2。净变化高于上一年5，其中降水多3，蒸发少2，径流保持不变。

【评分细则拆解与踩点诊断】
材料关键词「第一年降水12、径流35、蒸发50」 → 学科术语「水量收入减去水量支出」 → 作答「第一年降水12、径流35、蒸发50体现水量收入减去水量支出。计算12＋35－50＝－3，年末相对年初储水净减少300万立方米。」【2分】
材料关键词「第二年降水15、径流35、蒸发48」 → 学科术语「封闭湖水量平衡」 → 作答「第二年降水15、径流35、蒸发48体现封闭湖水量平衡。计算15＋35－48＝2，年末相对年初储水净增加200万立方米。」【2分】
材料关键词「湖面降水增加、蒸发减少，径流不变」 → 学科术语「储水净变化的收支分项分析」 → 作答「湖面降水增加、蒸发减少，径流不变体现储水净变化的收支分项分析。输入增加300万立方米且输出减少200万立方米，合使第二年的净变化比第一年增加500万立方米。两年累计储水仍减少100万立方米。」【4分】

【人教版高中地理教材溯源】高中地理选择性必修1《自然地理基础》 第四章第三节 海—气相互作用 P73（印刷页码）。水量平衡考查给定时段、给定范围的各项收入和支出。储水变化量由收支差额确定。跨流域调入和自然径流都按越过控制边界的方向入账。
https://www.jiaocaixiazai.com/read/373d48bd-c1b4-4edd-b148-628713692ba3/78.html

【高考名师延展与思维升华】若题目改用毫米记录湖面降水深度和蒸发深度，需要先乘相应湖面面积统一为体积。若把控制范围扩大为全流域，入湖径流会成为系统内部流动。

【相关知识点】【第三节海一气相互作用】拓展1 水量平衡及其影响的分析。降水量是系统获得的来水，储水量是当期各项来水与去水的净结果。同一个增长量可以由不同收入项补出，判断归因要结合各项数据及未给出的因素。

【教材来源】人民教育出版社·普通高中教科书《高中地理选择性必修1《自然地理基础》》第 73 页（印刷页码）
https://www.jiaocaixiazai.com/read/373d48bd-c1b4-4edd-b148-628713692ba3/78.html','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 296" width="580" height="296" role="img" aria-label="地理要素传导链">
    <rect width="580" height="296" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">计算范围：以湖岸为边界的湖泊</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">湖面降水与入湖河流经过边界进入</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">湖面蒸发离开；无地表出流</text>
      <path d="M290 200v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="216" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="246" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">观测时段：逐年合计</text>
      
  </svg>','高中考点过关手册原创练习','fp_e99ce0b81b5bf494','一座无地表出流的湖泊分两年观测第一年湖面降水入湖径流湖面蒸发分别为#第二年分别为#各数单位均为百万立方米两年地下水净交换量均为#示意图给出计算的控制边界计算两年的湖泊储水变化量并说明第二年收支相对前一年变化的来由#分','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c18_i13' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c18_i13' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_e99ce0b81b5bf494' OR trim(q.stem_text)='一座无地表出流的湖泊分两年观测。第一年湖面降水、入湖径流、湖面蒸发分别为12、35、50，第二年分别为15、35、48。各数单位均为百万立方米。两年地下水净交换量均为0。示意图给出计算的控制边界。
计算两年的湖泊储水变化量，并说明第二年收支相对前一年变化的来由。（8分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c7_i1_15834918223516705702','senior','geo','senior_geo_c7_i1','基础','选择','某科考小组在石灰岩高地沿示意路线巡测，见坡面有狭长沟槽，一个落水洞在降雨时有水流进入，山脚泉口则在同次降雨后出现流量高峰。哪一过程最能把这些观测联系起来（　　）','["A. 石灰岩受水溶蚀，部分地表径流转为地下水流","B. 冰川磨蚀形成沟槽，融水主要在地表顺坡外流","C. 风力搬运砂粒，阻断所有坡面裂隙","D. 泉口水量变化只说明溶解物质已在坡面全部沉积"]','A','【区域定位与空间尺度】把岩溶地貌放在同一片石灰岩山地的地表、裂隙和地下空间中考查。各位置水与岩石接触和运动的条件不同，形成的形态应分别解释。

【图文信息解码（审题破局点）】材料同时给出石灰岩及坡面、落水点和泉口三种空间位置，又交代雨后水流响应。要用统一的地貌机制说明地表形态和水量变化。

【地理过程与因果链推演（综合思维）】降水在可溶岩区沿裂隙下渗 → 水对石灰岩发生溶蚀 → 部分水汇入地下通道 → 低处出露为泉且流量随降雨增大。石灰岩在有水流接触的裂隙和沟槽处可受溶蚀。雨水汇入落水点，经地下通道运移，能在山脚泉口形成流量响应。确认具体水路还可对落水口和泉口做合法的水文示踪。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜「石灰岩受水溶蚀，部分地表径流转为地下水流」岩性允许形成溶蚀地貌。落水洞进水及泉口响应共同支持存在地下运移通道。
B项｜错置外力条件｜「冰川磨蚀形成沟槽，融水主要在地表顺坡外流」题面没有冰川及冰川堆积证据，落水洞进水还表明存在向地下的水流。
C项｜用过程否定观测｜「风力搬运砂粒，阻断所有坡面裂隙」材料未提供砂粒搬运与堵塞线索，雨时有水进入落水洞，表明有相通的进水路径。
D项｜混淆水量与溶质量｜「泉口水量变化只说明溶解物质已在坡面全部沉积」泉口流量反映水量和通道补给，不能由流量直接判定溶质沉积量。

【人教版高中地理教材溯源】高中地理必修第一册 第四章第一节 常见地貌类型·喀斯特地貌 P66–68（印刷页码）。可溶性岩石遇适当水文条件，可因溶蚀形成沟槽与地下洞穴。溶解物质在一定条件下能重新沉积，洞顶下伸和洞底上长的堆积体位置不同。
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=71

【高考名师延展与思维升华】做岩溶区水路分析时，可先画雨水进入地下的断面，再标出低处泉口。若设问要求确认具体两点互通，须进一步观察流量响应及可追踪证据。

【相关知识点】【第一节常见地貌类型】知识1 喀斯特地貌。溶蚀使当地岩石物质沿水流迁出，沉积使水携物质在某处累积。答题需明确观察位置，并交代材料所给的可溶岩与水的活动路径。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第一册》第 66–68 页（印刷页码）
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=71','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 228" width="580" height="228" role="img" aria-label="地理要素传导链">
    <rect width="580" height="228" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">石灰岩高地坡面：狭长沟槽</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">坡面下部：落水洞雨天进水</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">山脚：泉口雨后流量出现高峰</text>
      
  </svg>','高中考点过关手册原创练习','fp_1c6f9836530d8094','某科考小组在石灰岩高地沿示意路线巡测见坡面有狭长沟槽一个落水洞在降雨时有水流进入山脚泉口则在同次降雨后出现流量高峰哪一过程最能把这些观测联系起来','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c7_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c7_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_1c6f9836530d8094' OR trim(q.stem_text)='某科考小组在石灰岩高地沿示意路线巡测，见坡面有狭长沟槽，一个落水洞在降雨时有水流进入，山脚泉口则在同次降雨后出现流量高峰。哪一过程最能把这些观测联系起来（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c7_i1_13674879448059327243','senior','geo','senior_geo_c7_i1','中等','解答','在一处石灰岩洞穴的同一竖直线上，甲由顶板向下延伸，乙由地面向上隆起。雨季以后，调查员看到甲端偶有水滴落向乙的顶端。洞顶与洞底记录见示意图。
分别判断甲乙地貌并解释其形成过程。说明二者接合后可能形成的地貌。（6分）','[]','顶板下垂的甲体现洞顶碳酸钙沉积形成石钟乳。含溶解物质的水到达洞顶后部分矿物析出，并在滴水位置不断累积。【2分】
洞底隆起的乙体现洞底碳酸钙沉积形成石笋。由上部滴落的水到达洞底后继续析出矿物，使滴水点逐步向上堆积。【2分】
两者位于相近竖直线上体现石钟乳与石笋接合可形成石柱。在后续滴水、沉积持续及相向生长的情况下，两者可生长相接。【2分】','【区域定位与空间尺度】把岩溶地貌放在同一片石灰岩山地的地表、裂隙和地下空间中考查。各位置水与岩石接触和运动的条件不同，形成的形态应分别解释。

【图文信息解码（审题破局点）】甲、乙的位置和延伸方向是判读的两项证据。滴水方向给出沉积物如何从上部到达下部的线索。题目需要回答物质迁移和沉积场所。

【地理过程与因果链推演（综合思维）】含溶解物质的水沿裂隙到达洞顶 → 部分矿物在滴水处析出 → 余下滴水落在洞底并继续沉积 → 上下堆积体增长后可能接合。顶板滴水处析出物质，逐渐形成向下延伸的石钟乳。滴落的水还能在洞底沉积，形成上长的石笋。同一滴水线的两个堆积体若继续生长并接合，可形成石柱。

【评分细则拆解与踩点诊断】
材料关键词「顶板下垂的甲」 → 学科术语「洞顶碳酸钙沉积形成石钟乳」 → 作答「顶板下垂的甲体现洞顶碳酸钙沉积形成石钟乳。含溶解物质的水到达洞顶后部分矿物析出，并在滴水位置不断累积。」【2分】
材料关键词「洞底隆起的乙」 → 学科术语「洞底碳酸钙沉积形成石笋」 → 作答「洞底隆起的乙体现洞底碳酸钙沉积形成石笋。由上部滴落的水到达洞底后继续析出矿物，使滴水点逐步向上堆积。」【2分】
材料关键词「两者位于相近竖直线上」 → 学科术语「石钟乳与石笋接合可形成石柱」 → 作答「两者位于相近竖直线上体现石钟乳与石笋接合可形成石柱。在后续滴水、沉积持续及相向生长的情况下，两者可生长相接。」【2分】

【人教版高中地理教材溯源】高中地理必修第一册 第四章第一节 常见地貌类型·喀斯特地貌 P66–68（印刷页码）。可溶性岩石遇适当水文条件，可因溶蚀形成沟槽与地下洞穴。溶解物质在一定条件下能重新沉积，洞顶下伸和洞底上长的堆积体位置不同。
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=71

【高考名师延展与思维升华】区分洞穴的形成与洞内堆积体的形成。围岩物质被溶解迁出使洞穴扩大，水中物质在洞中重新析出可形成钟乳石、石笋等堆积地貌。

【相关知识点】【第一节常见地貌类型】知识1 喀斯特地貌。溶蚀使当地岩石物质沿水流迁出，沉积使水携物质在某处累积。答题需明确观察位置，并交代材料所给的可溶岩与水的活动路径。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第一册》第 66–68 页（印刷页码）
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=71','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 228" width="580" height="228" role="img" aria-label="地理要素传导链">
    <rect width="580" height="228" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">洞顶：甲从顶板下伸</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">甲的末端存在间歇滴水</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">洞底：乙朝向甲的末端隆起</text>
      
  </svg>','高中考点过关手册原创练习','fp_8c62c705fa17fec9','在一处石灰岩洞穴的同一竖直线上甲由顶板向下延伸乙由地面向上隆起雨季以后调查员看到甲端偶有水滴落向乙的顶端洞顶与洞底记录见示意图分别判断甲乙地貌并解释其形成过程说明二者接合后可能形成的地貌#分','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c7_i1' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c7_i1' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_8c62c705fa17fec9' OR trim(q.stem_text)='在一处石灰岩洞穴的同一竖直线上，甲由顶板向下延伸，乙由地面向上隆起。雨季以后，调查员看到甲端偶有水滴落向乙的顶端。洞顶与洞底记录见示意图。
分别判断甲乙地貌并解释其形成过程。说明二者接合后可能形成的地貌。（6分）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c8_i9_2676936099032493909','senior','geo','senior_geo_c8_i9','基础','选择','教学调查在同一缓坡设两个相邻样方，母质与排水条件相近。多年后，甲样方保留草木，表土较暗，实测有机质含量高；乙样方每年清除植株和落叶，有机质含量偏低。两处差别最直接反映哪组成土因素（　　）','["A. 生物条件改变有机质的输入过程","B. 成土母质的矿物组成差异首先决定有机碳差别","C. 地貌差使两处出现相反的坡面搬运过程","D. 两处土壤的发育年限必然不同"]','A','【区域定位与空间尺度】局地对照需尽可能固定母质、气候或坡位中的一部分条件。题面给出的变量改变应先匹配到土壤具体属性，再判断该变量主要通过哪条途径作用。

【图文信息解码（审题破局点）】同坡位、相近母质和排水用于限制其他解释，植株和残体是唯一明示的长期差异。对比结果是有机质实测量，有据可查。

【地理过程与因果链推演（综合思维）】植被残体进入表层土壤 → 微生物分解残体 → 部分有机质转化并积累 → 表土有机质含量出现差别。植被提供残体，土壤微生物再分解和转化这些有机物。甲保留草木，持续存在有机物输入。乙定期清除植株和落叶，减少输入，故差异对应该生物途径。

【选项逐一诊断与命题陷阱拆解】
A项｜正确依据｜「生物条件改变有机质的输入过程」两样方植被与残体的处置不同，实测有机质变化指向植物提供有机质和微生物转化的过程。
B项｜忽略相近条件｜「成土母质的矿物组成差异首先决定有机碳差别」题干给两地母质相近。材料中可核实的长期差别是植物残体是否留在地上。
C项｜虚构地形差异｜「地貌差使两处出现相反的坡面搬运过程」两个样方位于同一缓坡，排水相近，题干没有相反坡位与地表流向信息。
D项｜外推无关变量｜「两处土壤的发育年限必然不同」时间有助于土层分化，题面所给观测是在同一考查时段内实施。没有一处发育时间更长的记录。

【人教版高中地理教材溯源】高中地理必修第一册 第五章第二节 土壤·土壤的主要形成因素 P91–92（印刷页码）。成土母质为土壤提供基础矿物，生物过程参与有机质输入分解，气候影响水热和风化，地貌影响重力与水流驱动的物质搬运，发育时长影响土层分异。
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=96

【高考名师延展与思维升华】若改为用土色判断，最好同时有有机质实测，因为矿物成分也可能影响颜色。按题设控制变量寻找主导因素之后，再解释对应的成土过程。

【相关知识点】【第二节土壤】知识2 土壤的主要形成因素。有机质来源和无机矿物来源不同。母质接近不能保证有机质储量相同，地貌差异也会改变颗粒和水的重新分布。归因时要说明控制条件和直接证据。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第一册》第 91–92 页（印刷页码）
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=96','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 296" width="580" height="296" role="img" aria-label="地理要素传导链">
    <rect width="580" height="296" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">同一缓坡：母质及排水相近</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">甲样方：长期保留草木及落叶</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">乙样方：每年清除植株与落叶</text>
      <path d="M290 200v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="216" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="246" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">多年后分别检测两处表土</text>
      
  </svg>','高中考点过关手册原创练习','fp_e1d17f0514258f67','教学调查在同一缓坡设两个相邻样方母质与排水条件相近多年后甲样方保留草木表土较暗实测有机质含量高乙样方每年清除植株和落叶有机质含量偏低两处差别最直接反映哪组成土因素','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c8_i9' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c8_i9' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_e1d17f0514258f67' OR trim(q.stem_text)='教学调查在同一缓坡设两个相邻样方，母质与排水条件相近。多年后，甲样方保留草木，表土较暗，实测有机质含量高；乙样方每年清除植株和落叶，有机质含量偏低。两处差别最直接反映哪组成土因素（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c8_i9_11100920401188588061','senior','geo','senior_geo_c8_i9','基础','选择','同一母岩的山坡设置两个观察点，雨后记录见图。甲位于裸露凸坡，雨后细颗粒减少，土层偏薄。乙位于坡脚低平地，雨后有新细颗粒覆盖地面，土层偏厚。该剖面最适合用来说明（　　）','["A. 相同母岩必然形成厚度相同的土壤","B. 乙处细颗粒全部来自更长时间的原地风化","C. 地貌经水流搬运和沉积影响成土物质分布","D. 甲薄乙厚主要由两地区的纬度变化引起"]','C','【区域定位与空间尺度】局地对照需尽可能固定母质、气候或坡位中的一部分条件。题面给出的变量改变应先匹配到土壤具体属性，再判断该变量主要通过哪条途径作用。

【图文信息解码（审题破局点）】题面说明同一母岩，主要对照落在不同坡位及同次雨后颗粒增减。由此优先考虑坡面水流及地形位置如何重分配成土物质。

【地理过程与因果链推演（综合思维）】降雨形成坡面径流 → 凸坡细颗粒遭冲洗搬运 → 低平坡脚速度减小并接受沉积 → 长期侵蚀与堆积使土层分异。位置较高、坡面裸露的甲发生物质流失。到乙处地势较平，径流输沙能力降低，细颗粒易积累。相同母岩条件下，坡面过程使两个位置的土层厚度和颗粒组成出现区别。

【选项逐一诊断与命题陷阱拆解】
A项｜把单因素绝对化｜「相同母岩必然形成厚度相同的土壤」两地起始母岩相同，坡面搬运对土层厚度仍能产生差异，题面直接给出厚薄不同。
B项｜忽略外来供给｜「乙处细颗粒全部来自更长时间的原地风化」雨后观察到新增颗粒覆盖，同时上方坡面有颗粒减少，说明存在外来搬运途径。
C项｜正确依据｜「地貌经水流搬运和沉积影响成土物质分布」甲的颗粒流失与乙的补给方向一致，两处位置差异控制重力及坡面径流的作用。
D项｜尺度混用｜「甲薄乙厚主要由两地区的纬度变化引起」两点在同一山坡，记录直接关联坡位和同一次降雨，纬度的局地差别不足以解释现象。

【人教版高中地理教材溯源】高中地理必修第一册 第五章第二节 土壤·土壤的主要形成因素 P91–92（印刷页码）。成土母质为土壤提供基础矿物，生物过程参与有机质输入分解，气候影响水热和风化，地貌影响重力与水流驱动的物质搬运，发育时长影响土层分异。
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=96

【高考名师延展与思维升华】分析坡面物质重新分配可从“哪里减少、沿什么路径、哪里增加”三个环节作答。若地表植被或积水不同，应把这些因素纳入局地作用链。

【相关知识点】【第二节土壤】知识2 土壤的主要形成因素。有机质来源和无机矿物来源不同。母质接近不能保证有机质储量相同，地貌差异也会改变颗粒和水的重新分布。归因时要说明控制条件和直接证据。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第一册》第 91–92 页（印刷页码）
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=96','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 228" width="580" height="228" role="img" aria-label="地理要素传导链">
    <rect width="580" height="228" rx="10" fill="#f3f8f9"/>
    <rect x="28" y="12" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="42" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">甲：裸露凸坡，雨后细颗粒减少</text>
      <path d="M290 64v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="80" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="110" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">沿坡下行至低平处</text>
      <path d="M290 132v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/><rect x="28" y="148" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="178" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">乙：雨后增加细颗粒覆盖</text>
      
  </svg>','高中考点过关手册原创练习','fp_099d2dda8f984686','同一母岩的山坡设置两个观察点雨后记录见图甲位于裸露凸坡雨后细颗粒减少土层偏薄乙位于坡脚低平地雨后有新细颗粒覆盖地面土层偏厚该剖面最适合用来说明','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c8_i9' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c8_i9' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_099d2dda8f984686' OR trim(q.stem_text)='同一母岩的山坡设置两个观察点，雨后记录见图。甲位于裸露凸坡，雨后细颗粒减少，土层偏薄。乙位于坡脚低平地，雨后有新细颗粒覆盖地面，土层偏厚。该剖面最适合用来说明（　　）'));

INSERT OR IGNORE INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,diagram_svg,source_file_name,text_hash,semantic_sig,review_status)
SELECT 'min10_bf_senior_geography_senior_geo_c12_i7_15558247256834066131','senior','geo','senior_geo_c12_i7','基础','解答','某地两块坡向、坡度和土壤相近的坡耕地种植同类作物。甲沿顺坡开行并清除田间秸秆，乙沿等高线开行且保留适量秸秆覆盖。强降雨后两地排水口均出现径流，乙排水口所接泥沙量较低。
结合耕作措施说明乙地向下游输出泥沙较少的两个原因，并指出对耕地质量的一项影响。（6分）','[]','耕作行沿等高线布置体现减慢坡面径流速度并提高坡面滞留。沿坡直接下泄的水流受阻，径流携带土粒的能力减弱。【2分】
保留适量秸秆覆盖体现削弱雨滴溅蚀并增加地表粗糙度。覆盖物隔开雨滴与裸露土壤，土粒被打散和随水搬运的量降低。【2分】
乙地排水口泥沙输出较低体现减少耕作层表土流失。保护较富有机质的表层土壤，有利于维持耕作层厚度和肥力。【2分】','【区域定位与空间尺度】以同一降雨事件、同类型坡地和相邻汇水范围为比较单元。农业措施的影响从田块开始，可能向坡脚的沟渠和水体传导。

【图文信息解码（审题破局点）】两地相近的坡度、坡向和土壤是控制条件。等高线耕作和秸秆覆盖分别作用于坡面径流和雨滴冲击，需要写清两条不同机制。

【地理过程与因果链推演（综合思维）】农业活动改变坡面微地形和覆盖 → 径流及溅蚀受到阻滞 → 土粒脱离与向坡外输送减少 → 有助于保留表层耕作土壤。等高线方向形成的耕作行可阻滞下坡径流。秸秆可减轻雨滴直接击打，也能减缓地表水流。两项措施共同降低泥沙外流，有助维持耕作层完整性。

【评分细则拆解与踩点诊断】
材料关键词「耕作行沿等高线布置」 → 学科术语「减慢坡面径流速度并提高坡面滞留」 → 作答「耕作行沿等高线布置体现减慢坡面径流速度并提高坡面滞留。沿坡直接下泄的水流受阻，径流携带土粒的能力减弱。」【2分】
材料关键词「保留适量秸秆覆盖」 → 学科术语「削弱雨滴溅蚀并增加地表粗糙度」 → 作答「保留适量秸秆覆盖体现削弱雨滴溅蚀并增加地表粗糙度。覆盖物隔开雨滴与裸露土壤，土粒被打散和随水搬运的量降低。」【2分】
材料关键词「乙地排水口泥沙输出较低」 → 学科术语「减少耕作层表土流失」 → 作答「乙地排水口泥沙输出较低体现减少耕作层表土流失。保护较富有机质的表层土壤，有利于维持耕作层厚度和肥力。」【2分】

【人教版高中地理教材溯源】高中地理必修第一册 第五章第二节 土壤·土壤的功能和养护 P92–94（印刷页码）。土壤养护需要维护表土结构与肥力。农业覆盖及耕作方式可通过改变降雨对地表的直接冲击和径流条件影响侵蚀，作物生产又受保水保土效果影响。
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=97

【高考名师延展与思维升华】分析农业环境影响时写出措施作用的具体环节。从源头、传输路径到接收地逐层说明，避免只写改善环境。若更换坡度和降雨强度，需重新分析效果。

【相关知识点】拓展4 农业生产对地理环境影响的分析方法。侵蚀是土粒从原地脱离并迁移，出沟输沙还取决于坡面到沟渠的连接程度。监测时可以分开记录田块表土变化和沟渠泥沙量。

【教材来源】人民教育出版社·普通高中教科书《高中地理必修第一册》第 92–94 页（印刷页码）
https://downloads.planetgis.cn/book/dili-2019-bx1.pdf#page=97','','高中考点过关手册原创练习','fp_26837e178e2e6515','某地两块坡向坡度和土壤相近的坡耕地种植同类作物甲沿顺坡开行并清除田间秸秆乙沿等高线开行且保留适量秸秆覆盖强降雨后两地排水口均出现径流乙排水口所接泥沙量较低结合耕作措施说明乙地向下游输出泥沙较少的两个原因并指出对耕地质量的一项影响#分','approved'
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key='geo'
  AND n.node_id='senior_geo_c12_i7' AND NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = n.stage AND child.subject_key = n.subject_key AND child.parent_id = n.node_id) AND NOT (n.subject_key = 'en' AND (n.node_id GLOB 'senior_en_c26*' OR n.title LIKE '%听力%')))
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND q.manual_node_id='senior_geo_c12_i7' AND COALESCE(q.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (q.subject_key <> 'politics' OR q.review_status = 'approved')
    AND length(trim(COALESCE(q.stem_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.answer_text,''), char(9)||char(10)||char(13)||' ')) > 0 AND length(trim(COALESCE(q.analysis_text,''), char(9)||char(10)||char(13)||' ')) > 0
    AND NOT (q.subject_key = 'en' AND (q.question_type LIKE '%听力%' OR lower(q.question_type) LIKE '%listening%'
    OR COALESCE(q.manual_node_id,'') GLOB 'senior_en_c26*'
    OR length(trim(COALESCE(q.listening_audio_url,''), char(9)||char(10)||char(13)||' ')) > 0 OR length(trim(COALESCE(q.listening_script,''), char(9)||char(10)||char(13)||' ')) > 0))) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key='geo'
  AND (q.text_hash='fp_26837e178e2e6515' OR trim(q.stem_text)='某地两块坡向、坡度和土壤相近的坡耕地种植同类作物。甲沿顺坡开行并清除田间秸秆，乙沿等高线开行且保留适量秸秆覆盖。强降雨后两地排水口均出现径流，乙排水口所接泥沙量较低。
结合耕作措施说明乙地向下游输出泥沙较少的两个原因，并指出对耕地质量的一项影响。（6分）'));

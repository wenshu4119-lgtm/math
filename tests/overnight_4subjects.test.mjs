import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import { inspectSeniorGeoEnrichmentQuality } from '../question-quality-gate.mjs';
import { computeFourSubjectsDiagnostic } from '../overnight-subject-bank.mjs';

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => sqliteDb.prepare(sql).get(...bound) ?? null,
        all: async () => ({ results: sqliteDb.prepare(sql).all(...bound) }),
        run: async () => {
          const info = sqliteDb.prepare(sql).run(...bound);
          return { meta: { changes: Number(info.changes || 0) } };
        }
      };
    };
    return {
      bind: (...args) => execWithBinds(args),
      first: async () => execWithBinds([]).first(),
      all: async () => execWithBinds([]).all(),
      run: async () => execWithBinds([]).run()
    };
  }
  return {
    prepare: (sql) => makePrepared(sql),
    batch: async (preparedList) => {
      const results = [];
      for (const p of preparedList) results.push(await p.run());
      return results;
    }
  };
}

function makeOpenAiOkResponse(payloadObj) {
  return new Response(JSON.stringify({
    id: 'resp_test_mock',
    output_text: JSON.stringify(payloadObj),
    output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(payloadObj) }] }],
    usage: { input_tokens: 900, output_tokens: 1400, output_tokens_details: { reasoning_tokens: 80 } }
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function makeRichPoliticsMockPayload() {
  return {
    questionType: '选择',
    difficulty: '中等',
    sourceLabel: '2026新课标原创母题',
    stem: '某省深入实施“人工智能+制造”行动，出台《智能工厂梯次培育方案》，通过财政贴息引导中小企业数字化改造并健全数据要素市场交易规范。该省举措推动产业升级的合理传导路径是（  ）\n①完善数据交易规范 → 激发数据要素潜能\n②实施财政贴息引导 → 降低企业融资改造门槛\n③加强传统产业淘汰 → 消除市场竞争盲目性\n④培育智能示范工厂 → 塑造全行业高质量发展新优势',
    options: ['A. ①②③', 'B. ①②④', 'C. ①③④', 'D. ②③④'],
    answer: 'B',
    politicsStudy: {
      problemBreaking: {
        module: '必修2《经济与社会》',
        questionCategory: '推导类选择题',
        coreSubject: '省政府、中小企业、数据要素市场',
        materialClues: '题干从财政政策工具与要素市场制度建设双轮切入，强调通过数字化改造推动产业高端化智能化转型，需准确识别因果先后关系与常见夸大陷阱。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修2《经济与社会》',
        unit: '第一单元 生产资料所有制与经济体制',
        lesson: '第二课 我国的社会主义市场经济体制',
        frame: '第二框 更好发挥政府作用',
        approxPage: '统编版教材第21-25页',
        corePrinciples: '科学的宏观调控与有效的政府治理是发挥社会主义市场经济体制优势的内在要求；有效市场与有为政府相结合，能够推动资源优化配置和现代化产业体系建设。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '健全数据要素市场交易规范能够明确产权归属与交易规则，从而充分激发数据要素赋能制造业发展的乘数效应。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '财政贴息属于稳健积极的财政政策工具，有助于缓解中小企业智能化改造面临的资金压力与利息负担，调动技改积极性。' },
          { label: '题肢③', status: 'wrong', trapType: '知识性错误', analysis: '题肢③中“消除市场竞争盲目性”表述绝对且错误；市场调节固有的自发性、盲目性、滞后性弊病只能通过宏观调控加以弥补和克服，不能彻底消除。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '梯次培育智能示范工厂能够形成标杆带动效应，促进全行业生产效率跃升，助力打造高质量发展新优势。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '传导类选择题紧扣“源头举措→直接效应→终极目标”，重点结合新质生产力与数字经济热点排查“消除市场缺陷”“直接决定利润”等绝对化错肢。'
      },
      confusableAndRelated: [
        { title: '财政政策工具 vs 货币政策工具', distinction: '财政贴息、税收优惠、国债发行由财政部门主导属于财政政策；降准、降息、再贷款由中国人民银行主导属于货币政策，切勿混淆行为主体。' }
      ],
      recitationSummary: [
        { title: '必背原理1 · 有效市场与有为政府相结合', content: '充分发挥市场在资源配置中的**决定性作用**，更好发挥**政府作用**，推动有效市场和有为政府更好结合，激发各类市场主体活力。' },
        { title: '必背原理2 · 推动经济高质量发展与现代化产业体系', content: '坚持把发展经济的着力点放在**实体经济**上，推进**新型工业化**，促进数字经济和实体经济深度融合，加快培育**新质生产力**。' }
      ]
    }
  };
}

function makeRichGeoMockPayload() {
  return {
    questionType: '选择',
    difficulty: '中等',
    sourceLabel: '2026新课标原创母题',
    stem: '下表为我国西北某内流盆地边缘绿洲区（约39°N，98°E，海拔1350米）1995年与2020年下垫面及水热观测数据统计表：1995年耕地占比14%、滴灌比例8%、年均风沙日数46天；2020年耕地占比29%、滴灌比例84%、年均风沙日数22天，地下水位由埋深4.2米下降至9.8米。据此分析该绿洲生态演变的主导原因及潜在风险是（  ）',
    options: [
      'A. 降水显著增多，绿洲风沙日减少且水资源储量充裕',
      'B. 节水滴灌普及提升单方水利用率，但耕地扩建仍加剧地下水超采',
      'C. 冰雪融水持续暴增彻底逆转干旱本底特征并抬升地下水位',
      'D. 耕地扩建直接阻断盛行风向，故风沙日减半且水位持续上升'
    ],
    answer: 'B',
    analysis: [
      '【区域定位与空间尺度】\n根据题干给出的经纬度（39°N，98°E，海拔约1350米）及“西北内流盆地边缘绿洲区”，可定位该区位于我国河西走廊西部（疏勒河/黑河流域走廊边缘地带），地处温带大陆性气候区，深居内陆降水稀少，水源主要依赖祁连山高山冰雪融水与出山地下水补给。分析绿洲内部滴灌效益需放在绿洲内部农业尺度，而地下水位长期下滑则需从全流域水量收支平衡尺度审视。',
      '【图文信息解码（审题破局点）】\n对比表中两个时间断面数据可见：1995年至2020年滴灌普及率由8%大幅跃升至84%，耕地面积比重由14%翻倍扩张至29%，同期年均风沙日数从46天降至22天，说明农田林网和植被覆被度有所提升；但核心警示信号在于地下水位埋深从4.2米显著加深至9.8米，反映区域耗水总量远超天然补给量，出现显著的水资源赤字。',
      '【地理过程与因果链推演（综合思维）】\n在干旱内流区，节水农业技术（滴灌普及）虽大幅降低单位面积田间渗漏与无效蒸发，理应节约单方灌溉用水；然而单方水效率提升降低了扩耕边际成本，反而刺激当地将节余水量用于大规模开荒扩种（耕地占比从14%扩至29%），这就是典型的“节水灌溉悖论”：全区总耗水总量不降反增→出山地表径流与下游补给急剧减少→地下水位埋深持续加大→长期面临绿洲边缘植被衰败与次生盐渍化/荒漠化回弹风险。',
      '【选项逐一诊断与陷阱拆解】\nA项错误。西北温带大陆性气候区降水量极少且水位埋深大幅下降，并不存在“降水显著增多、水资源储量充裕”的事实。\nB项正确。准确抓住了滴灌普及（单方水效率提高）与耕地倍增导致地下水深埋（总耗水量扩大并引发超采）之间的真实地理过程逻辑。\nC项错误。材料明确给出地下水位由4.2米下降至9.8米，“抬升地下水位”与题中核心数据直接矛盾。\nD项错误。风沙日下降与农田防护及植被微环境改善有关，耕地扩建本身无法阻断宏观大气环流风向，且地下水位并未上升。',
      '【人教版高中地理教材溯源】\n本题紧扣人教版高中地理选择性必修2《区域发展》第二章第二节“生态脆弱区的综合治理”及必修第一册“水循环过程及其地理意义”主干知识，考查节水工程与区域水资源承载力红线的协调关系，落实“人地协调观”和“综合思维”核心素养。',
      '【高考名师延展与思维升华】\n大题踩分答题模板：①干旱区绿洲演化归因=天然补给条件（冰川融水/降水）＋人类活动规模（耕地/人口扩张+灌溉方式）；②生态风险评价=水量平衡是否突破阈值＋地下水位变化＋潜在次生盐碱化/荒漠化趋势。\n高频易错点预警：切忌看到“滴灌/喷灌普及”就直接惯性推导出“区域水资源一定富余、地下水位必定回升”，必须核实灌溉面积是否同步扩张（警惕耗水总量反弹效应）。',
      '【相关知识点】\n流域水资源统筹分配与红线控制、绿洲农田防风固沙与生态退耕、干旱区农业技术节水与总水量节水的辨析。'
    ].join('\n\n')
  };
}

function makeRichHistMockPayload() {
  return {
    questionType: '选择',
    difficulty: '中等',
    sourceLabel: '2026新课标原创母题',
    stem: '宋代政府设立市舶司统领海外贸易，“凡海舶至，十先征其一”，并专门开辟“蕃坊”供外商聚居，还允许市舶官员赴南海招徕商旅，“自是诸国仰望朝廷，商贩络绎不绝”。这主要反映出宋代（  ）',
    options: [
      'A. 闭关锁国政策已被完全确立',
      'B. 政府重视并以制度规范海外贸易管理',
      'C. 朝贡体制成为当时唯一对外途径',
      'D. 重农抑商政策在宋代彻底废除'
    ],
    answer: 'B',
    histStudy: {
      reasoningType: '时空+事件双维推理',
      thinkingSteps: {
        step1Clues: '题干明确指向宋代设立市舶司抽解征税、划设蕃坊及主动派员招徕海商等举措，凸显官府在海外贸易中的制度建设与积极鼓励倾向，需抓住“设机构、立税率、设居区、重招徕”四个史实信号。',
        step2Era: '两宋时期北方陆上丝绸之路受战乱阻隔，南方经济重心南移完成且造船与指南针航海技术显著进步，海外贸易税成为两宋政府财政收入的重要支柱之一。',
        step3Options: 'B项正确，设市舶司征税、设蕃坊聚居并派遣官员招徕海商，直接体现宋代政府以专门机构和制度管理并推动海外贸易发展。A项错误，闭关锁国海禁政策推行于明清时期，与宋代积极招徕外商相悖；C项错误，宋代私人海外商贸空前兴盛，“唯一途径”说法绝对化；D项错误，古代王朝始终坚持重农抑商本位，宋代只是商业环境相对宽松，“彻底废除”不符合历史事实。'
      },
      timeline: [
        { year: '唐代开元年间', event: '广州设市舶使', significance: '开启中国古代专门管理海外贸易的官方机构先声' },
        { year: '北宋初期', event: '广设市舶司并颁布《市舶条法》', significance: '海外贸易管理走向制度化与法制化，税收地位大增' },
        { year: '南宋时期', event: '市舶收入岁达两百万贯以上', significance: '海贸成为南宋支撑财政与军费的重要经济来源' },
        { year: '明清时期', event: '实行海禁与广州一口通商', significance: '对照凸显宋代海外贸易政策的开放积极特征' }
      ],
      coreOverview: {
        background: '两宋时期西北陆路交通受辽、西夏、金阻断，经济重心南移至江南地区，同时手工业、指南针及海船制造技术成熟，亟须通过海上商贸拓展国家财源。',
        figures: '两宋朝廷及广州、泉州、明州等口岸市舶使司官员与广大中外海商。',
        measures: '在主要港口设立市舶司征税抽解、颁布系统市舶条法、划定蕃坊实行自治协管，并给予招徕外商功劳显著的官员以升迁奖励。',
        impact: '极大促进了宋代海上丝绸之路繁荣，海外贸易税成为国家财政重要支柱，有力推动中外经济与科技文化双向交流。'
      },
      textbookTrace: {
        book: '《中外历史纲要（上）》',
        unit: '第三单元 辽宋夏金多民族政权的并立与元朝的统一',
        lesson: '第11课 辽宋夏金元的经济与社会',
        subheading: '商业和城市的繁荣',
        approxPage: '约第63-64页（以统编版教材为准）',
        quote: '海外贸易非常繁荣，外贸税收成为宋元两朝国库的重要财源，主要港口有广州、泉州、明州等。'
      },
      stickyNotes: [
        { title: '高频陷阱·宋代重农抑商政策松动≠彻底废除', content: '高考遇到“宋代抑商政策被彻底废除”“不再重农”等绝对化措辞一律判错；宋代本质上是“商业管理规则放宽、海贸税制规范”，小农经济仍占统治地位。' }
      ]
    }
  };
}

test('地理质量门禁 inspectSeniorGeoEnrichmentQuality 正反用例精确校验', () => {
  const validGeo = makeRichGeoMockPayload();
  const passRes = inspectSeniorGeoEnrichmentQuality({
    stage: 'senior',
    subject_key: 'geo',
    question_type: '选择',
    stem_text: validGeo.stem,
    options: validGeo.options,
    answer_text: validGeo.answer,
    analysis_text: validGeo.analysis
  });
  assert.equal(passRes.pass, true, `Expected valid geo to pass: ${passRes.reasons.join(';')}`);

  const shortGeo = inspectSeniorGeoEnrichmentQuality({
    stage: 'senior',
    subject_key: 'geo',
    question_type: '选择',
    stem_text: validGeo.stem,
    options: validGeo.options,
    answer_text: 'B',
    analysis_text: '【区域定位与空间尺度】略。'
  });
  assert.equal(shortGeo.pass, false);
  assert.ok(shortGeo.reasons.length >= 3);
});

test('computeFourSubjectsDiagnostic 严格按覆盖率升序排出优先级队列并统计薄弱占比', () => {
  const rows = [
    { subject_key: 'hist', manual_node_id: 'senior_hist_c1_i1', stem_head: '史题1', hasHistStudy: 1 },
    { subject_key: 'hist', manual_node_id: 'senior_hist_c1_i1', stem_head: '史题2', hasHistStudy: 1 },
    { subject_key: 'hist', manual_node_id: 'senior_hist_c1_i2', stem_head: '史题3', hasHistStudy: 1 },
    { subject_key: 'geo', manual_node_id: 'senior_geo_c1_i1', stem_head: '地题1', hasGeoDeep: 1 },
    { subject_key: 'politics', manual_node_id: 'senior_politics_c1_i1', stem_head: '政题1', hasPoliticsStudy: 1 }
  ];
  const diag = computeFourSubjectsDiagnostic(rows);
  assert.equal(diag.priorityQueue.length, 4);
  // math has 0 rows in this sample -> 0%; politics 1/512=0.2%; geo 1/386=0.26%; hist 2/470=0.43%
  assert.equal(diag.priorityQueue[0].subjectKey, 'math');
  assert.equal(diag.priorityQueue[1].subjectKey, 'politics');
  assert.equal(diag.priorityQueue[2].subjectKey, 'geo');
  assert.equal(diag.priorityQueue[3].subjectKey, 'hist');
  const histStat = diag.priorityQueue[3];
  assert.equal(histStat.coveredDeep, 2);
  assert.equal(histStat.oneQNodes, 1);
  assert.equal(histStat.twoQNodes, 1);
  assert.equal(histStat.weakRatioPct, 50);
});

test('四科通宵流水线后端 API：鉴权拦截、诊断接口、三科生题入库与防重闭环', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = {
    DB: createSqliteD1Adapter(sqlite),
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'true',
    AI_ROUTING_MODE: 'openai_first',
    OPENAI_API_KEY: 'sk-test-mock',
    OPENAI_SITE_BUDGET_USD: '50',
    OPENAI_RESERVE_BUFFER_USD: '5',
    OPENAI_BUDGET_VERSION: 'test-overnight-v1',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') },
    __AI_FETCH__: async (_url, init) => {
      const body = JSON.parse(init.body);
      const sys = JSON.stringify(body.input || body.messages || '');
      if (sys.includes('政治')) return makeOpenAiOkResponse(makeRichPoliticsMockPayload());
      if (sys.includes('地理')) return makeOpenAiOkResponse(makeRichGeoMockPayload());
      return makeOpenAiOkResponse(makeRichHistMockPayload());
    }
  };

  // 1. /api/v1/bootstrap 仍严格 401；普通学员调用 4subjects-inventory 返回 403
  assert.equal((await worker.fetch(new Request('https://mrxu.uk/api/v1/bootstrap'), env)).status, 401);
  const stuAttempt = await worker.fetch(new Request('https://mrxu.uk/api/v1/admin/bank/4subjects-inventory', {
    headers: { 'X-Paper-Access-Code': 'stu-pass' }
  }), env);
  assert.equal(stuAttempt.status, 403);

  // 2. 分别用 mock OpenAI 生成政/地/史 3 科母题+深解，并用 commit-subject-batch 写入 D1
  const targets = [
    ['politics', 'senior_politics_c1_i1'],
    ['geo', 'senior_geo_c1_i1'],
    ['hist', 'senior_hist_c1_i1']
  ];
  const entries = [];
  for (const [sk, nid] of targets) {
    const gRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/admin/bank/generate-subject-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Paper-Access-Code': 'adm-pass' },
      body: JSON.stringify({ subjectKey: sk, targetNodeId: nid, questionTypePreference: '选择' })
    }), env);
    assert.equal(gRes.status, 200, `generate-subject-question failed for ${sk}`);
    const gData = await gRes.json();
    assert.equal(gData.generated, true);
    assert.equal(gData.manualNodeId, nid);
    entries.push({ subjectKey: sk, manualNodeId: nid, ...gData.question });
  }

  const cRes1 = await worker.fetch(new Request('https://mrxu.uk/api/v1/admin/bank/commit-subject-batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Paper-Access-Code': 'adm-pass' },
    body: JSON.stringify({ entries })
  }), env);
  assert.equal(cRes1.status, 200);
  const cData1 = await cRes1.json();
  assert.equal(cData1.committed, 3);
  assert.equal(cData1.failed, 0);

  // 重复提交同一批应自动识别 text_hash 去重跳过
  const cRes2 = await worker.fetch(new Request('https://mrxu.uk/api/v1/admin/bank/commit-subject-batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Paper-Access-Code': 'adm-pass' },
    body: JSON.stringify({ entries })
  }), env);
  const cData2 = await cRes2.json();
  assert.equal(cData2.committed, 0);
  assert.equal(cData2.skippedDuplicate, 3);

  // 3. 验证 4subjects-inventory 返回新覆盖统计与预算余额
  const invRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/admin/bank/4subjects-inventory', {
    headers: { 'X-Paper-Access-Code': 'adm-pass' }
  }), env);
  assert.equal(invRes.status, 200);
  const inv = await invRes.json();
  assert.equal(inv.ok, true);
  assert.equal(inv.nodeMapsBySubject.politics['senior_politics_c1_i1'].count, 1);
  assert.equal(inv.nodeMapsBySubject.geo['senior_geo_c1_i1'].count, 1);
  assert.equal(inv.nodeMapsBySubject.hist['senior_hist_c1_i1'].count, 1);
  assert.ok(inv.budget?.estimatedEffectiveRemainingUsd > 0);
});

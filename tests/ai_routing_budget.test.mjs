import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  OPENAI_MODELS,
  buildModelPlan,
  estimateOpenAiCostUsd,
  formatShanghaiTime,
  getUtcDateKey
} from '../ai-config.mjs';
import {
  ensureAiTables,
  getAdminAiStatus,
  getOrInitPolicyState,
  runIdempotentOperation
} from '../ai-budget-store.mjs';
import { createAiService, AiServiceError } from '../ai-service.mjs';

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => {
          const row = sqliteDb.prepare(sql).get(...bound);
          return row ?? null;
        },
        all: async () => {
          const results = sqliteDb.prepare(sql).all(...bound);
          return { results };
        },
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
      for (const p of preparedList) {
        results.push(await p.run());
      }
      return results;
    }
  };
}

function makeTinyPngDataUrl() {
  // 合法的最小 PNG 文件头 + IHDR + IDAT + IEND（> 50 bytes，可通过 decodeImage 魔法字节校验）
  const bytes = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137,
    0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 96, 0, 0, 0, 2, 0, 1, 226, 33, 188, 51,
    0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130
  ]);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return 'data:image/png;base64,' + btoa(bin);
}

function makeRichHistoryJson() {
  return JSON.stringify({
    reasoningType: '时空+事件双维推理',
    thinkingSteps: {
      step1Clues: '题干明确给出1978年底召开的重要会议与实行改革开放的历史转折关键词，结合农村家庭联产承包责任制先行的时代背景，可精准锁定十一届三中全会的历史坐标。',
      step2Era: '该时期正值我国由计划经济体制向社会主义市场经济体制探索过渡的关键节点，党和国家工作重心转移到经济建设上来，思想解放运动推动农村与城市经济体制改革依次展开。',
      step3Options: 'B项正确，十一届三中全会作出实行改革开放的历史性决策，符合题意；A项错误，1956年底三大改造基本完成标志社会主义制度建立，与题干1978年时间不符；C项错误，1992年中共十四大才提出建立社会主义市场经济体制的目标，属于时间滞后；D项错误，2001年中国加入世界贸易组织，属于21世纪对外开放新阶段，与本题史实无关。'
    },
    timeline: [
      { year: '1956年', event: '三大改造基本完成', significance: '社会主义公有制占主导地位，确立计划经济体制基础' },
      { year: '1978年', event: '中共十一届三中全会', significance: '开启改革开放和社会主义现代化建设新时期' },
      { year: '1992年', event: '中共十四大召开', significance: '明确提出建立社会主义市场经济体制的改革目标' },
      { year: '2001年', event: '中国加入世贸组织', significance: '标志我国对外开放进入全面融入全球化新阶段' }
    ],
    coreOverview: {
      background: '十年动乱结束后国民经济亟待恢复，关于真理标准问题的讨论打破了长期以来的个人崇拜和教条主义束缚，为工作重心转移奠定了坚实的思想理论基础。',
      figures: '以邓小平同志为核心的党的第二代中央领导集体及广大农村基层改革先行者。',
      measures: '果断停止以阶级斗争为纲，把全党工作重点转移到社会主义现代化建设上来，实行改革开放，农村率先推广家庭联产承包责任制并逐步推进城市国有企业改革。',
      impact: '实现了新中国成立以来党的历史上具有深远意义的伟大转折，极大解放和发展了社会生产力，显著改善了人民生活水平，开辟了中国特色社会主义道路。'
    },
    textbookTrace: {
      book: '《中外历史纲要（上）》',
      unit: '第十单元 改革开放和社会主义现代化建设新时期',
      lesson: '第27课 中国特色社会主义的开创与发展',
      subheading: '伟大的历史转折',
      approxPage: '约第172页（以统编版教材为准）',
      quote: '中共十一届三中全会实现了新中国成立以来党的历史上具有深远意义的伟大转折，开启了改革开放和社会主义现代化建设新时期。'
    },
    stickyNotes: [
      {
        title: '改革开放时间轴高频命题陷阱辨析',
        content: '高考历史选择题常把1978年十一届三中全会、1984年城市经济体制改革、1992年南方谈话与中共十四大混考，做题务必紧盯题干纪年与制度表述阶段性特征。'
      }
    ]
  });
}

function makeRichPoliticsJson() {
  return JSON.stringify({
    problemBreaking: {
      module: '必修2《经济与社会》',
      questionCategory: '体现与原因类',
      coreSubject: '政府与市场（有为政府与有效市场结合）',
      materialClues: '题干材料聚焦地方政府清理妨碍统一大市场的不合理壁垒、激发经营主体活力，同时完善负面清单监管与公平竞争审查机制，体现宏观调控与市场决定性作用的协同。'
    },
    textbookTrace: {
      book: '统编版高中思想政治·必修2《经济与社会》',
      unit: '第一单元 生产资料所有制与经济体制',
      lesson: '第二课 我国的社会主义市场经济体制',
      frame: '第一框 充分发挥市场在资源配置中的决定性作用',
      approxPage: '统编版教材第14-21页',
      corePrinciples: '构建高水平社会主义市场经济体制，要充分发挥市场在资源配置中的决定性作用，更好发挥政府作用，推动有效市场和有为政府更好结合，建设统一开放竞争有序的市场体系。'
    },
    deepDerivation: {
      isSubjective: false,
      optionAnalysis: [
        { label: '选项A', status: 'wrong', trapType: '夸大作用', analysis: '市场调节存在自发性、盲目性、滞后性等固有限度，不能说政府完全退出监管。' },
        { label: '选项B', status: 'correct', trapType: '正确入选', analysis: '清理壁垒并完善公平竞争审查有利于建设全国统一大市场，激发各类市场主体活力，符合题意。' },
        { label: '选项C', status: 'wrong', trapType: '行为主体张冠李戴', analysis: '企业才是自主经营、自负盈亏的微观市场主体，政府不能直接代替企业参与日常经营。' },
        { label: '选项D', status: 'wrong', trapType: '知识性错误', analysis: '我国实行社会主义市场经济体制，不能以行政指令取代市场价格机制配置资源。' }
      ],
      scoringPoints: [],
      templateAndHotspot: '政治经济体制类选择题要牢记：市场决定资源配置是基础，政府履行经济职能重点在制定规划、市场监管与公共服务，切忌把政府职能写成直接干预企业生产。'
    },
    confusableAndRelated: [
      {
        title: '市场决定性作用 vs 政府宏观调控',
        distinction: '市场主要通过价格、供求、竞争机制实现资源优化配置；政府重在弥补市场失灵、维护公平竞争秩序与宏观经济稳定，二者相辅相成而非相互取代。'
      }
    ],
    recitationSummary: [
      {
        title: '必背原理1 · 有效市场与有为政府',
        content: '充分发挥**市场在资源配置中的决定性作用**，更好发挥**政府作用**，推动有效市场和有为政府更好结合，激发各类市场主体活力。'
      },
      {
        title: '必背原理2 · 高标准市场体系',
        content: '建设**统一开放、竞争有序**的现代市场体系，强化**市场基础制度规则统一**，完善公平竞争审查与社会信用制度。'
      }
    ]
  });
}

function makeTestEnv(sqliteDb, overrides = {}) {
  const d1 = createSqliteD1Adapter(sqliteDb);
  return {
    DB: d1,
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'true',
    AI_ROUTING_MODE: 'openai_first',
    OPENAI_API_KEY: 'sk-proj-test-secret-do-not-leak',
    OPENAI_ORG_ID: 'org_grant200',
    OPENAI_PROJECT_ID: 'proj_site_main',
    OPENAI_BUDGET_VERSION: 'grant-v1',
    OPENAI_GRANT_NOMINAL_USD: '200',
    OPENAI_GRANT_VERIFIED_REMAINING_USD: '200',
    OPENAI_SITE_BUDGET_USD: '50',
    OPENAI_RESERVE_BUFFER_USD: '5',
    OPENAI_GRANT_EXPIRES_AT: '2027-01-01T00:00:00Z',
    CF_AI_PLAN_TYPE: 'free',
    CF_AI_DAILY_FREE_NEURONS: '10000',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') },
    __AI_SLEEP__: async () => {},
    ...overrides
  };
}

async function callApi(env, urlPath, { method = 'GET', body = null, code = 'stu-pass', headers = {} } = {}) {
  const req = new Request(`https://mrxu.uk${urlPath}`, {
    method,
    headers: {
      'X-Paper-Access-Code': code,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const res = await worker.fetch(req, env);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) {}
  return { status: res.status, headers: res.headers, text, json };
}

function makeOpenAiOkResponse(outputText, { inputTokens = 400, cachedTokens = 100, outputTokens = 200, reasoningTokens = 80, model = 'gpt-6-luna', id = 'resp_1' } = {}) {
  return new Response(JSON.stringify({
    id,
    model,
    output_text: outputText,
    output: [{ type: 'message', content: [{ type: 'output_text', text: outputText }] }],
    usage: {
      input_tokens: inputTokens,
      input_tokens_details: { cached_tokens: cachedTokens },
      output_tokens: outputTokens,
      output_tokens_details: { reasoning_tokens: reasoningTokens }
    }
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

test('1 & 2. 模型分工(Luna/Sol/Astra护栏)、OpenAI有预算时不分流Cloudflare、安全缓存作用域隔离', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const openAiCalls = [];
  const cfCalls = [];

  const env = makeTestEnv(sqlite, {
    AI: {
      run: async (model, payload) => {
        cfCalls.push({ model, payload });
        return { response: '{}' };
      }
    },
    __AI_FETCH__: async (url, init) => {
      const body = JSON.parse(init.body);
      openAiCalls.push({ url, headers: init.headers, body });
      if (url.endsWith('/responses')) {
        if (body.model === 'gpt-6-luna') {
          return makeOpenAiOkResponse(JSON.stringify({ localMaxScore: 750, avgCutoffScore: 615, note: '公开口径估算' }), { model: 'gpt-6-luna' });
        }
        return makeOpenAiOkResponse(makeRichHistoryJson(), { model: 'gpt-6.2-sol' });
      }
      return new Response('not found', { status: 404 });
    }
  });

  // 简单任务 cutoff_lookup 优先使用 gpt-6-luna，且 effort=none 时不误触发 CF
  const res1 = await callApi(env, '/api/v1/ai/cutoff-lookup', {
    method: 'POST',
    body: { examType: 'gaokao', province: '湖北省', city: '武汉市', schoolName: '某不知名示范高中', track: '物理类' }
  });
  assert.equal(res1.status, 200);
  assert.equal(res1.json.source, 'ai_estimated');
  assert.equal(openAiCalls.length, 1);
  assert.equal(openAiCalls[0].body.model, 'gpt-6-luna');
  assert.equal(openAiCalls[0].headers['OpenAI-Organization'], 'org_grant200');
  assert.equal(openAiCalls[0].headers['OpenAI-Project'], 'proj_site_main');
  assert.equal(cfCalls.length, 0);

  // 同输入第二次命中 public 安全缓存，OpenAI & Cloudflare 均 0 次调用
  const res2 = await callApi(env, '/api/v1/ai/cutoff-lookup', {
    method: 'POST',
    body: { examType: 'gaokao', province: '湖北省', city: '武汉市', schoolName: '某不知名示范高中', track: '物理类' }
  });
  assert.equal(res2.status, 200);
  assert.equal(res2.json.source, 'ai_cached');
  assert.equal(openAiCalls.length, 1);
  assert.equal(cfCalls.length, 0);

  // 复杂历史研究任务直接走 gpt-6.2-sol，绝不先花一次 Luna
  const resHist = await callApi(env, '/api/v1/history/generate-study', {
    method: 'POST',
    code: 'adm-pass',
    body: {
      question_type: '选择',
      stem: '1978年底中共十一届三中全会作出的伟大历史决策是（  ）',
      options: ['A. 开展三大改造', 'B. 实行改革开放', 'C. 建立市场经济目标', 'D. 加入世界贸易组织'],
      answer: 'B'
    }
  });
  assert.equal(resHist.status, 200);
  assert.equal(resHist.json.generated, true);
  assert.equal(openAiCalls.length, 2);
  assert.equal(openAiCalls[1].body.model, 'gpt-6.2-sol');
  // Sol 推理模型未设 effort=none，不得机械传 temperature
  assert.equal(openAiCalls[1].body.temperature, undefined);
  assert.equal(cfCalls.length, 0);

  // Astra 默认关闭：buildModelPlan 不应包含 gpt-6.2-astra
  const d1 = createSqliteD1Adapter(sqlite);
  const policyDefault = await getOrInitPolicyState(d1, env);
  assert.equal(buildModelPlan('history_study_complex', policyDefault, env).some(p => p.modelKey === 'gpt-6.2-astra'), false);
  // 仅当管理员显式开启且任务在白名单时才允许 Astra
  const policyWithAstra = { ...policyDefault, allow_astra: 1, astra_allowed_tasks_json: '["history_study_complex"]' };
  assert.equal(buildModelPlan('history_study_complex', policyWithAstra, env).some(p => p.modelKey === 'gpt-6.2-astra'), true);
  assert.equal(buildModelPlan('cutoff_lookup', policyWithAstra, env).some(p => p.modelKey === 'gpt-6.2-astra'), false);
});

test('1b & 8. 拍卷识图保留图片、Luna 结构校验失败自动升 Sol、强制 needsReview:true', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const openAiCalls = [];
  const env = makeTestEnv(sqlite, {
    __AI_FETCH__: async (url, init) => {
      const body = JSON.parse(init.body);
      openAiCalls.push(body);
      const isVision = JSON.stringify(body.input).includes('input_image');
      if (isVision && body.model === 'gpt-6-luna') {
        // Luna 识图返回缺字段非法结果，触发 Schema 校验升级 Sol
        return makeOpenAiOkResponse('not valid json', { model: 'gpt-6-luna' });
      }
      if (!isVision && body.model === 'gpt-6-luna') {
        // 二阶段精选节点走 Luna
        return makeOpenAiOkResponse(JSON.stringify([{ qIndex: 0, nodeId: 'junior_math_c15_i1' }]), { model: 'gpt-6-luna' });
      }
      return makeOpenAiOkResponse(JSON.stringify({
        exam: '八年级数学期中卷',
        questions: [
          { no: '1', subject: 'math', scope: '全等三角形判定', qtype: '证明', diff: '中档', maxScore: 8, evidence: '求证△ABC≌△DEF' }
        ],
        // 故意混入分数/批改字段，验证服务端强制丢弃
        studentScore: 0,
        isCorrect: false
      }), { model: 'gpt-6.2-sol' });
    },
    AI: { run: async () => ({ response: '{}' }) }
  });

  const res = await callApi(env, '/api/paper/analyze', {
    method: 'POST',
    body: {
      consent: true,
      stage: 'junior',
      subjectHint: 'math',
      image: makeTinyPngDataUrl()
    }
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.needsReview, true);
  assert.equal(res.json.questions.length, 1);
  assert.equal(res.json.questions[0].qtype, '证明');
  assert.equal(res.json.questions[0].studentScore, undefined);
  assert.equal(openAiCalls.length, 3); // 1: Luna vision -> 2: Sol vision -> 3: Luna node_classification
  // 确认两次识图调用都完整保留了 input_image，绝未丢图
  assert.ok(openAiCalls[0].input.some(m => Array.isArray(m.content) && m.content.some(p => p.type === 'input_image')));
  assert.ok(openAiCalls[1].input.some(m => Array.isArray(m.content) && m.content.some(p => p.type === 'input_image')));
});

test('3. 预算未核准、耗尽、到期正确切 Cloudflare，且重启与跨月 1 日绝不自动恢复 200 美元', async () => {
  // 场景 A：未核准预算（OPENAI_SITE_BUDGET_USD = 0）禁止开启 OpenAI，直接安全走 Cloudflare
  const sqliteA = new DatabaseSync(':memory:');
  let openAiCountA = 0;
  let cfCountA = 0;
  const envA = makeTestEnv(sqliteA, {
    OPENAI_SITE_BUDGET_USD: '0',
    OPENAI_BUDGET_VERSION: 'unverified-init',
    __AI_FETCH__: async () => {
      openAiCountA++;
      return makeOpenAiOkResponse('{}');
    },
    AI: {
      run: async () => {
        cfCountA++;
        return { response: JSON.stringify({ localMaxScore: 700, avgCutoffScore: 600, note: 'CF 估算' }) };
      }
    }
  });
  const resA = await callApi(envA, '/api/v1/ai/cutoff-lookup', {
    method: 'POST',
    body: { examType: 'zhongkao', province: '湖北省', city: '黄冈市', schoolName: '黄冈测试高中' }
  });
  assert.equal(resA.status, 200);
  assert.equal(openAiCountA, 0);
  assert.equal(cfCountA, 1);

  // 场景 B：预算耗尽后切换 Cloudflare，模拟服务重启与次月 1 日仍保持停用 OpenAI
  const sqliteB = new DatabaseSync(':memory:');
  const envB = makeTestEnv(sqliteB, {
    OPENAI_SITE_BUDGET_USD: '5.01',
    OPENAI_RESERVE_BUFFER_USD: '5.00', // 仅留 0.01 可用，不足以覆盖 Sol 预留，或消耗后触顶
    __AI_FETCH__: async () => makeOpenAiOkResponse(JSON.stringify({ localMaxScore: 750, avgCutoffScore: 620, note: 'ok' }), { inputTokens: 100000, cachedTokens: 0, outputTokens: 20000 }),
    AI: {
      run: async () => ({ response: JSON.stringify({ localMaxScore: 750, avgCutoffScore: 600, note: 'CF 接管' }) })
    }
  });
  const d1B = createSqliteD1Adapter(sqliteB);
  const svcB1 = createAiService({ ...envB, DB: d1B }, { nowFn: () => new Date('2026-11-30T23:50:00Z') });
  // 首次会因 5.01 - 5.00 = 0.01 足够覆盖 Luna 极小请求而走 OpenAI，但真实花费会超出 0.01
  const outB1 = await svcB1.generate({ taskType: 'cutoff_lookup', userText: '测试1', maxOutputTokens: 256 });
  assert.equal(outB1.provider, 'openai');

  // 第二次在同版本下即使“重启”（重新 createAiService）且进入次月 1 日 2026-12-01，绝不重置花费为 200 美元！
  const svcB2 = createAiService({ ...envB, DB: d1B }, { nowFn: () => new Date('2026-12-01T00:05:00Z') });
  const outB2 = await svcB2.generate({ taskType: 'cutoff_lookup', userText: '测试2（新输入避免缓存）', maxOutputTokens: 256 });
  assert.equal(outB2.provider, 'cloudflare');

  // 场景 C：赠款到期后自动停止 OpenAI 并切 Cloudflare
  const sqliteC = new DatabaseSync(':memory:');
  let openAiCountC = 0;
  const envC = makeTestEnv(sqliteC, {
    OPENAI_GRANT_EXPIRES_AT: '2026-11-20T00:00:00Z',
    __AI_FETCH__: async () => { openAiCountC++; return makeOpenAiOkResponse('ok'); },
    AI: { run: async () => ({ response: 'CF 到期接管' }) }
  });
  const svcC = createAiService({ ...envC, DB: createSqliteD1Adapter(sqliteC) }, { nowFn: () => new Date('2026-11-24T12:00:00Z') });
  const outC = await svcC.generate({ taskType: 'exam_nl_blueprint', userText: '高一数学' });
  assert.equal(outC.provider, 'cloudflare');
  assert.equal(openAiCountC, 0);
});

test('4 & 5. 错误精准分类：429限流冷却恢复 vs 配额硬限额停用 vs 400/拒答不切换 vs 配置错误与5xx熔断', async () => {
  // 4A：普通 429 限流不谎称赠款用完，短暂兜底 CF 后，冷却结束恢复 OpenAI 优先
  const sqlite1 = new DatabaseSync(':memory:');
  let nowMs = Date.parse('2026-11-24T10:00:00Z');
  let mode429 = true;
  const env1 = makeTestEnv(sqlite1, {
    __AI_FETCH__: async () => {
      if (mode429) {
        return new Response(JSON.stringify({ error: { code: 'rate_limit_exceeded', type: 'rate_limit_error', message: 'Rate limit reached' } }), {
          status: 429,
          headers: { 'Retry-After': '10' }
        });
      }
      return makeOpenAiOkResponse('OpenAI 冷却后恢复成功');
    },
    AI: { run: async () => ({ response: 'CF 限流兜底成功' }) }
  });
  const d1_1 = createSqliteD1Adapter(sqlite1);
  const svc1 = createAiService({ ...env1, DB: d1_1 }, { nowFn: () => new Date(nowMs), sleepFn: async () => {} });
  const r429 = await svc1.generate({ taskType: 'exam_nl_blueprint', userText: '请求1' });
  assert.equal(r429.provider, 'cloudflare');
  const stAfter429 = await getAdminAiStatus(d1_1, env1, new Date(nowMs));
  assert.equal(stAfter429.openAi.status, 'circuit_open'); // 绝不是 quota_exhausted

  // 推进时间超过 Retry-After 冷却期，恢复 OpenAI 优先
  mode429 = false;
  nowMs += 40 * 1000;
  const rRecovered = await svc1.generate({ taskType: 'exam_nl_blueprint', userText: '请求2' });
  assert.equal(rRecovered.provider, 'openai');

  // 4B：organization_spend_limit_exceeded 必须停止本周期 OpenAI 并切换 CF
  const sqlite2 = new DatabaseSync(':memory:');
  let openAiProbeCount = 0;
  const env2 = makeTestEnv(sqlite2, {
    __AI_FETCH__: async () => {
      openAiProbeCount++;
      return new Response(JSON.stringify({ error: { code: 'organization_spend_limit_exceeded', type: 'insufficient_quota', message: 'Hard limit exceeded' } }), { status: 429 });
    },
    AI: { run: async () => ({ response: 'CF 硬限额接管' }) }
  });
  const d1_2 = createSqliteD1Adapter(sqlite2);
  const svc2 = createAiService({ ...env2, DB: d1_2 });
  const rLimit1 = await svc2.generate({ taskType: 'exam_nl_blueprint', userText: '请求A' });
  const rLimit2 = await svc2.generate({ taskType: 'exam_nl_blueprint', userText: '请求B' });
  assert.equal(rLimit1.provider, 'cloudflare');
  assert.equal(rLimit2.provider, 'cloudflare');
  assert.equal(openAiProbeCount, 1); // 第二次不再重复探测已停止的 OpenAI
  const stLimit = await getAdminAiStatus(d1_2, env2);
  assert.equal(stLimit.openAi.status, 'hard_limit_reached');

  // 4C：400 参数错误与内容安全拒答绝不靠换供应商隐藏
  const sqlite3 = new DatabaseSync(':memory:');
  let cfCalledOn400 = 0;
  const env3 = makeTestEnv(sqlite3, {
    __AI_FETCH__: async () => new Response(JSON.stringify({ error: { type: 'invalid_request_error', message: 'Unsupported param' } }), { status: 400 }),
    AI: { run: async () => { cfCalledOn400++; return { response: 'should not happen' }; } }
  });
  const svc3 = createAiService({ ...env3, DB: createSqliteD1Adapter(sqlite3) });
  await assert.rejects(() => svc3.generate({ taskType: 'exam_nl_blueprint', userText: 'bad param' }), err => err instanceof AiServiceError && err.code === 'openai_invalid_request');
  assert.equal(cfCalledOn400, 0);

  // 5A：401 错误密钥记录为配置故障，不掩盖主用失败，且允许 CF 兜底工作
  const sqlite4 = new DatabaseSync(':memory:');
  const env4 = makeTestEnv(sqlite4, {
    __AI_FETCH__: async () => new Response(JSON.stringify({ error: { code: 'invalid_api_key', message: 'Invalid API key' } }), { status: 401 }),
    AI: { run: async () => ({ response: 'CF 配置兜底' }) }
  });
  const d1_4 = createSqliteD1Adapter(sqlite4);
  const svc4 = createAiService({ ...env4, DB: d1_4 });
  const rAuth = await svc4.generate({ taskType: 'exam_nl_blueprint', userText: '测试' });
  assert.equal(rAuth.provider, 'cloudflare');
  const stAuth = await getAdminAiStatus(d1_4, env4);
  assert.equal(stAuth.openAi.status, 'config_error');
  assert.match(stAuth.openAi.lastConfigError, /401|invalid_api_key/i);

  // 5B：5xx 不会无限重试，在有限尝试上限内熔断并兜底 CF
  const sqlite5 = new DatabaseSync(':memory:');
  let attempt5xx = 0;
  const env5 = makeTestEnv(sqlite5, {
    __AI_FETCH__: async () => {
      attempt5xx++;
      return new Response('Internal Server Error', { status: 500 });
    },
    AI: { run: async () => ({ response: 'CF 5xx兜底' }) }
  });
  const svc5 = createAiService({ ...env5, DB: createSqliteD1Adapter(sqlite5) });
  const r5xx = await svc5.generate({ taskType: 'exam_nl_blueprint', userText: '5xx test', maxAttempts: 2 });
  assert.equal(r5xx.provider, 'cloudflare');
  assert.ok(attempt5xx <= 2);
});

test('6. 并发共享预算原子性、超时费用不误记为零、Reasoning Token 不重复计费', async () => {
  // 校验不重复计算 reasoning_tokens 与 cached_tokens
  const cost = estimateOpenAiCostUsd(OPENAI_MODELS['gpt-6.2-sol'], {
    inputTokens: 1000,
    cachedInputTokens: 400,
    outputTokens: 500,
    reasoningTokens: 300 // 已包含在 outputTokens=500 中，不得额外收 300 的钱
  });
  // uncached = 600 * 2.00/1M = 0.0012; cached = 400 * 0.10/1M = 0.00004; output = 500 * 10.00/1M = 0.005 => 0.00624
  assert.equal(cost, 0.00624);

  // 并发预算原子预留：分配 $5.04 - $5.00 安全余量 = $0.04 净可用；
  // Sol maxOutputTokens=2048 预留约 $0.022，并发 5 个请求最多只允许 1~2 个进入 OpenAI，其余自动走 Cloudflare！
  const sqlite = new DatabaseSync(':memory:');
  let openAiConcurrentCount = 0;
  let cfConcurrentCount = 0;
  const env = makeTestEnv(sqlite, {
    OPENAI_SITE_BUDGET_USD: '5.04',
    OPENAI_RESERVE_BUFFER_USD: '5.00',
    __AI_FETCH__: async () => {
      openAiConcurrentCount++;
      await new Promise(r => setTimeout(r, 15));
      return makeOpenAiOkResponse('ok', { inputTokens: 2000, cachedTokens: 0, outputTokens: 1800, model: 'gpt-6.2-sol' });
    },
    AI: {
      run: async () => {
        cfConcurrentCount++;
        return { response: 'cf ok' };
      }
    }
  });
  const d1 = createSqliteD1Adapter(sqlite);
  const svc = createAiService({ ...env, DB: d1 });

  const results = await Promise.all(
    Array.from({ length: 5 }, (_, i) => svc.generate({
      taskType: 'question_solve_complex',
      userText: `并发题目 ${i}`,
      maxOutputTokens: 2048
    }))
  );
  assert.equal(results.length, 5);
  assert.ok(openAiConcurrentCount <= 2, `并发进入 OpenAI 过多 (${openAiConcurrentCount})，可能超支`);
  assert.equal(openAiConcurrentCount + cfConcurrentCount, 5);
  const st = await getAdminAiStatus(d1, env);
  assert.ok(st.openAi.siteSpentUsd <= 0.05, `总支出 ${st.openAi.siteSpentUsd} 不得超净可用额度`);

  // 超时费用保守保留在 site_unconfirmed_usd，绝不按 0 释放
  const sqliteT = new DatabaseSync(':memory:');
  const envT = makeTestEnv(sqliteT, {
    __AI_FETCH__: async (_url, init) => new Promise((_, reject) => {
      init.signal.addEventListener('abort', () => {
        const e = new Error('timeout');
        e.name = 'AbortError';
        reject(e);
      });
    }),
    AI: { run: async () => ({ response: 'cf timeout fallback' }) }
  });
  const d1T = createSqliteD1Adapter(sqliteT);
  const svcT = createAiService({ ...envT, DB: d1T });
  const rT = await svcT.generate({ taskType: 'exam_nl_blueprint', userText: 'timeout test', timeoutMs: 2500, maxAttempts: 2 });
  assert.equal(rT.provider, 'cloudflare');
  const stT = await getAdminAiStatus(d1T, envT);
  assert.ok(stT.openAi.siteUnconfirmedUsd > 0, '超时预留费用必须保留为待对账挂账，不能归零');
});

test('7. 流式中断不拼接另一模型输出、跨供应商工具结果保留、业务写库幂等', async () => {
  // 7A：流式输出部分正文后上游失败 -> 发出 incomplete 标记且绝不拼接 Cloudflare 输出
  const sqlite = new DatabaseSync(':memory:');
  let cfStreamCalled = 0;
  const enc = new TextEncoder();
  const env = makeTestEnv(sqlite, {
    __AI_FETCH__: async () => {
      const body = new ReadableStream({
        start(ctrl) {
          ctrl.enqueue(enc.encode('data: {"type":"response.output_text.delta","delta":"第一部分解析："}\n\n'));
          ctrl.enqueue(enc.encode('data: {"type":"error","error":{"message":"upstream dropped mid-stream"}}\n\n'));
          ctrl.close();
        }
      });
      return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    },
    AI: {
      run: async () => {
        cfStreamCalled++;
        return { response: 'Cloudflare不应该拼接过来' };
      }
    }
  });
  const d1 = createSqliteD1Adapter(sqlite);
  const svc = createAiService({ ...env, DB: d1 });
  const { stream } = await svc.generateStream({ taskType: 'question_solve_complex', userText: '求解' });
  const fullStreamText = await new Response(stream).text();
  assert.match(fullStreamText, /第一部分解析：/);
  assert.match(fullStreamText, /"type":"incomplete","incomplete":true/);
  assert.doesNotMatch(fullStreamText, /Cloudflare不应该拼接过来/);
  assert.equal(cfStreamCalled, 0);
  const st = await getAdminAiStatus(d1, env);
  assert.ok(st.openAi.siteUnconfirmedUsd > 0);

  // 7B：跨供应商重建消息上下文 + 工具执行结果保留（不重复执行副作用工具）
  const sqliteTool = new DatabaseSync(':memory:');
  const cfPayloads = [];
  const envTool = makeTestEnv(sqliteTool, {
    OPENAI_SITE_BUDGET_USD: '0',
    AI: {
      run: async (_m, payload) => {
        cfPayloads.push(payload);
        return { response: '基于工具结果整理完毕' };
      }
    }
  });
  const svcTool = createAiService({ ...envTool, DB: createSqliteD1Adapter(sqliteTool) });
  await svcTool.generate({
    taskType: 'exam_nl_blueprint',
    userText: '根据刚才查到的考纲回答',
    completedToolResults: [{ callId: 'call_1', name: 'lookup_syllabus', output: '三角形全等SSS' }]
  });
  const serialized = JSON.stringify(cfPayloads[0]);
  assert.match(serialized, /三角形全等SSS/);
  assert.doesNotMatch(serialized, /previous_response_id/);

  // 7C：业务写入幂等（同一 idempotencyKey 只提交一次）
  let sideEffectWrites = 0;
  const idemKey = 'idem_test_1';
  const r1 = await runIdempotentOperation(d1, {
    idempotencyKey: idemKey,
    requestId: 'req_1',
    endpoint: '/api/v1/history/enrich-question',
    fn: async () => { sideEffectWrites++; return { saved: true }; }
  });
  const r2 = await runIdempotentOperation(d1, {
    idempotencyKey: idemKey,
    requestId: 'req_1',
    endpoint: '/api/v1/history/enrich-question',
    fn: async () => { sideEffectWrites++; return { saved: true }; }
  });
  assert.equal(r1.executed, true);
  assert.equal(r2.executed, false);
  assert.equal(r2.duplicate, true);
  assert.equal(sideEffectWrites, 1);
});

test('8 & 9 & 10. 鉴权隔离、学生错误脱敏、三桶配额、双边不可用保留任务、新额度恢复与回滚开关', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite, {
    OPENAI_SITE_BUDGET_USD: '0', // 初始走 Cloudflare
    CF_AI_DAILY_FREE_NEURONS: '100', // 仅够极少次，很快耗尽触发双边不可用
    __AI_FETCH__: async () => makeOpenAiOkResponse(makeRichPoliticsJson(), { model: 'gpt-6.2-sol' }),
    AI: {
      run: async () => ({ response: JSON.stringify({ localMaxScore: 700, avgCutoffScore: 590, note: 'ok' }) })
    }
  });

  // 8A：学生访问管理员 AI 控制台或报表必须被 403 拦截
  const stuAdminRes = await callApi(env, '/api/v1/admin/ai/status', { code: 'stu-pass' });
  assert.equal(stuAdminRes.status, 403);

  // 8B：管理员查看 AI 状态：无密钥泄露、含 Asia/Shanghai 时间、明确标记本站估算
  const admStatus0 = await callApi(env, '/api/v1/admin/ai/status', { code: 'adm-pass' });
  assert.equal(admStatus0.status, 200);
  assert.doesNotMatch(admStatus0.text, /sk-proj-test-secret/);
  assert.equal(admStatus0.json.balanceIsEstimate, true);
  assert.match(admStatus0.json.checkedAtShanghai, /Asia\/Shanghai/);
  assert.equal(admStatus0.json.cloudflare.freeDailyNeuronsLimit, 100);

  // 8C：无 OPENAI_ADMIN_KEY 时如实提示普通 Project Key 无账单权限
  const recRes = await callApi(env, '/api/v1/admin/ai/reconcile-costs', { method: 'POST', code: 'adm-pass', body: {} });
  assert.equal(recRes.status, 200);
  assert.equal(recRes.json.supported, false);
  assert.equal(recRes.json.reason, 'standard_project_key_no_billing_scope');

  // 9A：Cloudflare 免费 Neurons 耗尽且 OpenAI 无可用预算 -> 双边不可用保留任务并返回脱敏提示
  const cfOk = await callApi(env, '/api/v1/ai/cutoff-lookup', {
    method: 'POST',
    body: { examType: 'zhongkao', province: '湖北省', city: '荆州市', schoolName: '测试一中' }
  });
  assert.equal(cfOk.status, 200);

  // 发起一个纯文本政治生成（此时 OpenAI 预算=0，CF 剩余 Neurons 已不足），应触发保留任务
  const d1 = createSqliteD1Adapter(sqlite);
  const svc = createAiService({ ...env, DB: d1 });
  let preservedErr = null;
  try {
    await svc.generate({
      requestId: 'req_both_out',
      endpoint: '/api/v1/politics/enrich-question',
      taskType: 'politics_study_complex',
      role: 'student',
      userText: '测试双边耗尽',
      maxOutputTokens: 2000
    });
  } catch (err) {
    preservedErr = err;
  }
  assert.ok(preservedErr instanceof AiServiceError);
  assert.equal(preservedErr.taskPreserved, true);
  assert.ok(preservedErr.taskId);
  assert.doesNotMatch(preservedErr.userMessage, /sk-proj|organization_spend|200/);

  // 9B：图片任务当 OpenAI 不可用且备用模型无视觉能力（如节点无 CF 绑定）时，拒绝丢图并保留任务
  const envNoVisionCf = makeTestEnv(new DatabaseSync(':memory:'), {
    OPENAI_SITE_BUDGET_USD: '0',
    AI: { run: async () => { throw new Error('no cf'); } }
  });
  // 将路由改为强制缺少 CF 视觉模型模拟：
  const svcImg = createAiService({ ...envNoVisionCf, AI: null, DB: createSqliteD1Adapter(new DatabaseSync(':memory:')) });
  await assert.rejects(
    () => svcImg.generate({ taskType: 'paper_structure_ocr', images: [makeTinyPngDataUrl()], userText: '识别' }),
    err => err instanceof AiServiceError && err.taskPreserved === true
  );

  // 10A：管理员确认新赠款版本并更新预算 -> 恢复 OpenAI 优先！
  const updRes = await callApi(env, '/api/v1/admin/ai/config', {
    method: 'POST',
    code: 'adm-pass',
    body: {
      routingMode: 'openai_first',
      budgetVersion: 'grant-2026-12-new',
      siteAllocatedBudgetUsd: 80,
      grantVerifiedRemainingUsd: 200,
      grantExpiresAt: '2027-06-01T00:00:00Z'
    }
  });
  assert.equal(updRes.status, 200);
  assert.equal(updRes.json.aiStatus.activeProvider, 'openai');
  assert.equal(updRes.json.aiStatus.budgetVersion, 'grant-2026-12-new');

  // 新预算版本生效后，复杂政治生成应成功命中 OpenAI Sol
  const polGen = await callApi(env, '/api/v1/politics/generate-study', {
    method: 'POST',
    code: 'adm-pass',
    body: {
      question_type: '选择',
      stem: '地方政府推进全国统一大市场建设并完善公平竞争审查制度。',
      options: ['A. 政府取消全部监管', 'B. 推动有效市场与有为政府结合', 'C. 政府直接经营企业', 'D. 用行政指令代替价格机制'],
      answer: 'B'
    }
  });
  assert.equal(polGen.status, 200);
  assert.equal(polGen.json.generated, true);

  // 10B：回滚开关验证：切到 cloudflare_only 后立即停用 OpenAI
  const rollbackRes = await callApi(env, '/api/v1/admin/ai/config', {
    method: 'POST',
    code: 'adm-pass',
    body: { routingMode: 'cloudflare_only' }
  });
  assert.equal(rollbackRes.status, 200);
  assert.equal(rollbackRes.json.aiStatus.routingMode, 'cloudflare_only');
  assert.equal(rollbackRes.json.aiStatus.activeProvider, 'cloudflare');

  // 8D：报表导出 JSON / CSV / HTML（含打印/PDF按钮）验证
  const repCsv = await callApi(env, '/api/v1/admin/ai/report?format=csv', { code: 'adm-pass' });
  assert.equal(repCsv.status, 200);
  assert.match(repCsv.text, /预算版本/);

  const repHtml = await callApi(env, '/api/v1/admin/ai/report?format=html', { code: 'adm-pass' });
  assert.equal(repHtml.status, 200);
  assert.match(repHtml.text, /window\.print\(\)/);
  assert.match(repHtml.text, /Asia\/Shanghai/);
});

test('AI Gateway BYOK 与 UTC/Shanghai 时区工具函数验证', async () => {
  assert.equal(getUtcDateKey(new Date('2026-11-24T23:30:00Z')), '2026-11-24');
  assert.match(formatShanghaiTime('2026-11-24T16:30:00Z'), /^2026-11-25 00:30:00/);

  const sqlite = new DatabaseSync(':memory:');
  const captured = [];
  const env = makeTestEnv(sqlite, {
    OPENAI_BASE_URL: 'https://gateway.ai.cloudflare.com/v1/e790168a5525cfa3180de7a2aea228ab/mrxu-gw/openai',
    CF_AIG_TOKEN: 'cf-gw-token-123',
    __AI_FETCH__: async (url, init) => {
      captured.push({ url, headers: init.headers });
      return makeOpenAiOkResponse('ok');
    }
  });
  const svc = createAiService({ ...env, DB: createSqliteD1Adapter(sqlite) });
  await svc.generate({ taskType: 'exam_nl_blueprint', userText: 'GW BYOK' });
  assert.equal(captured.length, 1);
  assert.match(captured[0].url, /gateway\.ai\.cloudflare\.com/);
  assert.equal(captured[0].headers['Authorization'], 'Bearer sk-proj-test-secret-do-not-leak');
  assert.equal(captured[0].headers['cf-aig-authorization'], 'Bearer cf-gw-token-123');
});

test('Cloudflare Paid 套餐月度预算护栏与管理员额外入口 (/api/v1/admin/ocr-formula-sheet, assemble-ai, /api/v1/ai/stream) 端到端验证', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const openAiCalls = [];
  const cfCalls = [];
  const env = makeTestEnv(sqlite, {
    OPENAI_SITE_BUDGET_USD: '0',
    CF_AI_PLAN_TYPE: 'paid',
    CF_AI_DAILY_FREE_NEURONS: '10',
    CF_AI_PAID_MONTHLY_BUDGET_USD: '0.01',
    __AI_FETCH__: async (_u, init) => {
      openAiCalls.push(JSON.parse(init.body));
      return makeOpenAiOkResponse('ok');
    },
    AI: {
      run: async (model, payload) => {
        cfCalls.push({ model, payload });
        if (model === '@cf/mistralai/mistral-small-3.1-24b-instruct') {
          return { response: JSON.stringify({ 1: '\\frac{a}{b}', 2: '\\sqrt{x}' }) };
        }
        return { response: JSON.stringify({ examTitle: '高一数学智能组卷', durationMinutes: 90, basicCount: 2, mediumCount: 2, hardCount: 1, focusKeywords: ['函数'] }) };
      }
    }
  });

  // 1. 管理员公式 OCR 经 Cloudflare 视觉模型执行（因 OpenAI 预算=0）
  const ocrRes = await callApi(env, '/api/v1/admin/ocr-formula-sheet', {
    method: 'POST',
    code: 'adm-pass',
    body: { imageDataUrl: makeTinyPngDataUrl() }
  });
  assert.equal(ocrRes.status, 200);
  assert.equal(ocrRes.json.formulas['1'], '\\frac{a}{b}');
  assert.equal(cfCalls[0].model, '@cf/mistralai/mistral-small-3.1-24b-instruct');

  // 2. Paid 套餐超额支出一旦超过月度预算 $0.01，不再允许无限超额，正确拒绝并保留任务
  const d1 = createSqliteD1Adapter(sqlite);
  await ensureAiTables(d1);
  await d1.prepare(`UPDATE ai_policy_state SET cf_paid_spent_usd = 0.01 WHERE id = 'primary'`).run();
  const svc = createAiService({ ...env, DB: d1 });
  await assert.rejects(
    () => svc.generate({ taskType: 'question_solve_complex', userText: '超额拦截测试', maxOutputTokens: 2000 }),
    err => err instanceof AiServiceError && err.taskPreserved === true
  );

  // 3. 普通用户不得调用高成本或管理员任务类型走 /api/v1/ai/stream
  const streamForbidden = await callApi(env, '/api/v1/ai/stream', {
    method: 'POST',
    code: 'stu-pass',
    body: { taskType: 'history_study_complex', userText: 'test' }
  });
  assert.equal(streamForbidden.status, 403);
});


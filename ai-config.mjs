// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 集中式 AI 模型规格、定价、能力边界与任务路由配置（OpenAI 优先 + Cloudflare 兜底）

export const CF_PAID_USD_PER_1000_NEURONS = 0.011;
export const CF_FREE_DAILY_NEURONS = 10000;

export const OPENAI_MODELS = Object.freeze({
  'gpt-6-luna': Object.freeze({
    key: 'gpt-6-luna',
    id: 'gpt-6-luna',
    envOverrideKey: 'OPENAI_MODEL_LUNA',
    label: 'GPT-6 Luna',
    tier: 'standard',
    provider: 'openai',
    api: 'responses',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: true,
      streaming: true,
      tools: true,
      reasoning: true
    }),
    pricingUsdPer1M: Object.freeze({
      input: 0.10,
      cachedInput: 0.01,
      cacheWrite: 0.125,
      output: 0.50
    }),
    longContextThreshold: 272000,
    longContextMultipliers: Object.freeze({
      input: 2,
      cachedInput: 2,
      cacheWrite: 2,
      output: 1.5
    }),
    defaultReasoningEffort: 'low',
    supportedReasoningEfforts: Object.freeze(['none', 'low', 'medium', 'high', 'xhigh', 'max']),
    maxOutputTokens: 16384,
    contextWindow: 1050000,
    autoEscalationEnabled: true
  }),
  'gpt-6.2-sol': Object.freeze({
    key: 'gpt-6.2-sol',
    id: 'gpt-6.2-sol',
    envOverrideKey: 'OPENAI_MODEL_SOL',
    label: 'GPT-6.2 Sol',
    tier: 'complex',
    provider: 'openai',
    api: 'responses',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: true,
      streaming: true,
      tools: true,
      reasoning: true
    }),
    pricingUsdPer1M: Object.freeze({
      input: 2.00,
      cachedInput: 0.10,
      cacheWrite: 2.50,
      output: 10.00
    }),
    longContextThreshold: 272000,
    longContextMultipliers: Object.freeze({
      input: 2,
      cachedInput: 2,
      cacheWrite: 2,
      output: 1.5
    }),
    defaultReasoningEffort: 'medium',
    supportedReasoningEfforts: Object.freeze(['none', 'low', 'medium', 'high', 'xhigh', 'max']),
    maxOutputTokens: 16384,
    contextWindow: 1050000,
    autoEscalationEnabled: true
  }),
  'gpt-6.2-astra': Object.freeze({
    key: 'gpt-6.2-astra',
    id: 'gpt-6.2-astra',
    envOverrideKey: 'OPENAI_MODEL_ASTRA',
    label: 'GPT-6.2 Astra',
    tier: 'flagship',
    provider: 'openai',
    api: 'responses',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: true,
      streaming: true,
      tools: true,
      reasoning: true
    }),
    pricingUsdPer1M: Object.freeze({
      input: 8.00,
      cachedInput: 0.40,
      cacheWrite: 10.00,
      output: 40.00
    }),
    longContextThreshold: 272000,
    longContextMultipliers: Object.freeze({
      input: 2,
      cachedInput: 2,
      cacheWrite: 2,
      output: 1.5
    }),
    defaultReasoningEffort: 'high',
    supportedReasoningEfforts: Object.freeze(['none', 'low', 'medium', 'high', 'xhigh', 'max']),
    maxOutputTokens: 16384,
    contextWindow: 1050000,
    // 默认严格关闭自动升级到最高成本档，须管理员显式配置允许任务与独立预算
    autoEscalationEnabled: false
  })
});

export const CLOUDFLARE_MODELS = Object.freeze({
  '@cf/mistralai/mistral-small-3.1-24b-instruct': Object.freeze({
    id: '@cf/mistralai/mistral-small-3.1-24b-instruct',
    provider: 'cloudflare',
    label: 'Mistral Small 3.1 24B Vision',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: true,
      streaming: true,
      tools: false
    }),
    text: true,
    json: true,
    vision: true,
    streaming: true,
    tools: false,
    estimatedNeuronsPer1kInput: 32,
    estimatedNeuronsPer1kOutput: 50,
    maxOutputTokens: 16384
  }),
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': Object.freeze({
    id: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    provider: 'cloudflare',
    label: 'Llama 3.3 70B Instruct FP8 Fast',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: false,
      streaming: true,
      tools: true
    }),
    text: true,
    json: true,
    vision: false,
    streaming: true,
    tools: true,
    estimatedNeuronsPer1kInput: 27,
    estimatedNeuronsPer1kOutput: 205,
    maxOutputTokens: 4096
  }),
  '@cf/meta/llama-3.1-8b-instruct': Object.freeze({
    id: '@cf/meta/llama-3.1-8b-instruct',
    provider: 'cloudflare',
    label: 'Llama 3.1 8B Instruct',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: false,
      streaming: true,
      tools: true
    }),
    text: true,
    json: true,
    vision: false,
    streaming: true,
    tools: true,
    estimatedNeuronsPer1kInput: 25,
    estimatedNeuronsPer1kOutput: 75,
    maxOutputTokens: 2048
  }),
  '@cf/meta/llama-3.1-8b-instruct-fp8': Object.freeze({
    id: '@cf/meta/llama-3.1-8b-instruct-fp8',
    provider: 'cloudflare',
    label: 'Llama 3.1 8B Instruct FP8',
    capabilities: Object.freeze({
      text: true,
      json: true,
      vision: false,
      streaming: true,
      tools: true
    }),
    text: true,
    json: true,
    vision: false,
    streaming: true,
    tools: true,
    estimatedNeuronsPer1kInput: 14,
    estimatedNeuronsPer1kOutput: 26,
    maxOutputTokens: 2048
  })
});

export const TASK_ROUTES = Object.freeze({
  cutoff_lookup: Object.freeze({
    taskType: 'cutoff_lookup',
    description: '未收录校名分数线参考估算',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'none',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: true,
    cacheScope: 'public',
    cacheTtlSeconds: 86400,
    timeoutMs: 20000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.05
  }),
  exam_nl_blueprint: Object.freeze({
    taskType: 'exam_nl_blueprint',
    description: '一句话自然语言智能组卷需求解析',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.1-8b-instruct']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 15000,
    maxAttempts: 2,
    maxRequestCostUsd: 0.05
  }),
  node_classification: Object.freeze({
    taskType: 'node_classification',
    description: 'Top-15 考点过关手册节点分类精选',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze([
      '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      '@cf/meta/llama-3.1-8b-instruct-fp8'
    ]),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 25000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.08
  }),
  question_split: Object.freeze({
    taskType: 'question_split',
    description: '长文本智能切题分段',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze(['gpt-6.2-sol']),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 20000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.10
  }),
  paper_structure_ocr: Object.freeze({
    taskType: 'paper_structure_ocr',
    description: '拍卷识图题干结构提取（保留图片输入，严禁丢图）',
    requiresVision: true,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze(['gpt-6.2-sol']),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/mistralai/mistral-small-3.1-24b-instruct']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 90000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.25
  }),
  formula_ocr: Object.freeze({
    taskType: 'formula_ocr',
    description: '图片公式网格表 OCR 转 LaTeX',
    requiresVision: true,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze(['gpt-6.2-sol']),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/mistralai/mistral-small-3.1-24b-instruct']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 50000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.20
  }),
  handwriting_ocr: Object.freeze({
    taskType: 'handwriting_ocr',
    description: '背诵默写和数学选填的手写文字提取',
    requiresVision: true,
    requiresTools: false,
    cloudflareOnly: true,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'none',
    outputTokenLimit: 50,
    cfFallbacks: Object.freeze(['@cf/mistralai/mistral-small-3.1-24b-instruct']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 20000,
    maxAttempts: 1
  }),
  handwriting_subjective: Object.freeze({
    taskType: 'handwriting_subjective',
    description: '数学解答题手写步骤与结果核验',
    requiresVision: true,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'medium',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/mistralai/mistral-small-3.1-24b-instruct']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 45000,
    maxAttempts: 2,
    maxRequestCostUsd: 0.08
  }),
  english_vocab_json: Object.freeze({
    taskType: 'english_vocab_json',
    description: '英语核心词汇微讲义 JSON 结构提取',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze(['gpt-6.2-sol']),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 45000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.15
  }),
  english_enrich_simple: Object.freeze({
    taskType: 'english_enrich_simple',
    description: '英语单选/短填空即时精讲与词汇讲义（质量不达标升 Sol）',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'medium',
    escalateTo: Object.freeze(['gpt-6.2-sol']),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 65000,
    maxAttempts: 4,
    maxRequestCostUsd: 0.35
  }),
  english_enrich_complex: Object.freeze({
    taskType: 'english_enrich_complex',
    description: '英语长篇阅读/完形/七选五/语法填空深度精讲',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 65000,
    maxAttempts: 4,
    maxRequestCostUsd: 0.40
  }),
  english_passage_solve: Object.freeze({
    taskType: 'english_passage_solve',
    description: '英语完整语篇套题答案补全与逐空精析',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 65000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.40
  }),
  english_3d9m_section: Object.freeze({
    taskType: 'english_3d9m_section',
    description: '高中英语三大维度·九大子模块样板深解',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'medium',
    escalateTo: Object.freeze([]),
    astraEligible: true,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 65000,
    maxAttempts: 4,
    maxRequestCostUsd: 0.50
  }),
  art_120d_detail: Object.freeze({
    taskType: 'art_120d_detail',
    description: '120 天基础题交卷后的结构化精讲',
    requiresVision: true,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/mistralai/mistral-small-3.1-24b-instruct']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    outputTokenLimit: 1800,
    timeoutMs: 22000,
    maxAttempts: 1,
    maxRequestCostUsd: 0.08
  }),
  tutor_light: Object.freeze({
    taskType: 'tutor_light',
    primaryModel: 'gpt-6-luna', reasoningEffort: 'low', astraEligible: false,
    requiresVision: false, requiresTools: false, escalateTo: Object.freeze([]),
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.1-8b-instruct-fp8','@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false, cacheScope: 'private', cacheTtlSeconds: 0,
    timeoutMs: 60000, maxAttempts: 3, maxRequestCostUsd: 0.05
  }),
  question_solve_complex: Object.freeze({
    taskType: 'question_solve_complex',
    description: '全科复杂题严谨求解与分步精讲',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'medium',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 60000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.45
  }),
  history_study_complex: Object.freeze({
    taskType: 'history_study_complex',
    description: '高中历史六维一体深度解析与教研门禁生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'medium',
    escalateTo: Object.freeze([]),
    astraEligible: true,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 70000,
    maxAttempts: 4,
    maxRequestCostUsd: 0.50
  }),
  politics_study_complex: Object.freeze({
    taskType: 'politics_study_complex',
    description: '高中政治四维旗舰解析与教研门禁生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'medium',
    escalateTo: Object.freeze([]),
    astraEligible: true,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 70000,
    maxAttempts: 4,
    maxRequestCostUsd: 0.50
  }),
  math_study_9dim: Object.freeze({
    taskType: 'math_study_9dim',
    description: '高中数学九维阶梯式深度学习解析、目录纠偏与精准SVG生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 85000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.60
  }),
  overnight_politics_gen: Object.freeze({
    taskType: 'overnight_politics_gen',
    description: '通宵批量：高中政治新课标母题与五维旗舰深度解析一体化生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze([]),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 85000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.45
  }),
  overnight_geo_gen: Object.freeze({
    taskType: 'overnight_geo_gen',
    description: '通宵批量：高中地理新课标母题与七板块深度解析一体化生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze([]),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 85000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.45
  }),
  overnight_hist_gen: Object.freeze({
    taskType: 'overnight_hist_gen',
    description: '通宵批量：高中历史新课标母题与六维一体深度解析一体化生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6.2-sol',
    reasoningEffort: 'low',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze([]),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 85000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.45
  }),
  art_recitation_chinese: Object.freeze({
    taskType: 'art_recitation_chinese',
    description: '艺考生语文高频必背卡片（古诗文易错句/成语病句/作文素材金句）轻量生成',
    requiresVision: false,
    requiresTools: false,
    primaryModel: 'gpt-6-luna',
    reasoningEffort: 'none',
    escalateTo: Object.freeze([]),
    astraEligible: false,
    cfFallbacks: Object.freeze(['@cf/meta/llama-3.3-70b-instruct-fp8-fast']),
    cacheable: false,
    cacheScope: 'private',
    cacheTtlSeconds: 0,
    timeoutMs: 45000,
    maxAttempts: 3,
    maxRequestCostUsd: 0.05
  })
});

export function resolveModelSpec(modelKeyOrId, env = {}) {
  const rawKey = String(modelKeyOrId || '').trim();
  const base = OPENAI_MODELS[rawKey];
  if (base) {
    const override = base.envOverrideKey && env ? String(env[base.envOverrideKey] || '').trim() : '';
    return {
      ...base,
      id: override || base.id
    };
  }
  const cf = CLOUDFLARE_MODELS[rawKey];
  if (cf) return { ...cf };

  // 支持按 env 覆盖后的 ID 反查基础规格
  for (const spec of Object.values(OPENAI_MODELS)) {
    const override = spec.envOverrideKey && env ? String(env[spec.envOverrideKey] || '').trim() : '';
    if (override && override === rawKey) {
      return { ...spec, id: override };
    }
  }
  return null;
}

export function getTaskRoute(taskType) {
  return TASK_ROUTES[taskType] || TASK_ROUTES.question_solve_complex;
}

/**
 * 基于业务类型与管理员显式白名单，确定性地构造允许的 OpenAI 模型尝试计划（不调用大模型路由）。
 */
export function buildModelPlan(taskType, policyState = null, env = {}) {
  const route = getTaskRoute(taskType);
  if (route.cloudflareOnly && policyState?.balance_source !== 'provider_credit') return [];
  const plan = [
    {
      modelKey: route.primaryModel,
      spec: resolveModelSpec(route.primaryModel, env),
      reasoningEffort: route.reasoningEffort,
      isEscalation: false,
      isAstra: route.primaryModel === 'gpt-6.2-astra'
    }
  ];

  for (const escKey of route.escalateTo || []) {
    if (escKey === 'gpt-6.2-astra') continue;
    plan.push({
      modelKey: escKey,
      spec: resolveModelSpec(escKey, env),
      reasoningEffort: resolveModelSpec(escKey, env)?.defaultReasoningEffort || 'medium',
      isEscalation: true,
      isAstra: false
    });
  }

  // gpt-6.2-astra 默认禁止自动升级；仅在管理员显式开启且本任务在白名单时加入末端升级路径
  if (
    route.astraEligible &&
    policyState &&
    Number(policyState.allow_astra) === 1
  ) {
    let allowedTasks = [];
    try {
      const parsed = JSON.parse(policyState.astra_allowed_tasks_json || '[]');
      if (Array.isArray(parsed)) allowedTasks = parsed.map(String);
    } catch (_) {
      allowedTasks = [];
    }
    if (allowedTasks.includes(taskType) || allowedTasks.includes('*')) {
      const astraSpec = resolveModelSpec('gpt-6.2-astra', env);
      plan.push({
        modelKey: 'gpt-6.2-astra',
        spec: astraSpec,
        reasoningEffort: astraSpec?.defaultReasoningEffort || 'high',
        isEscalation: true,
        isAstra: true
      });
    }
  }

  return plan.filter(item => item.spec);
}

/**
 * 依据 OpenAI 官方标准费率计算真实费用（USD）。
 * 注意：Responses API 的 output_tokens 已包含 reasoning_tokens，绝不重复叠加计费；
 * input_tokens 已包含 cachedInputTokens，需扣除后再按未命中缓存单价计费。
 */
export function estimateOpenAiCostUsd(modelSpec, usage = {}) {
  const spec = typeof modelSpec === 'string' ? OPENAI_MODELS[modelSpec] : modelSpec;
  if (!spec || !spec.pricingUsdPer1M) return 0;

  const rates = spec.pricingUsdPer1M;
  const rawInput = Math.max(0, Number(usage.inputTokens ?? usage.input_tokens ?? 0));
  const rawCached = Math.max(
    0,
    Number(
      usage.cachedInputTokens ??
      usage.cached_tokens ??
      usage.input_tokens_details?.cached_tokens ??
      0
    )
  );
  const rawCacheWrite = Math.max(0, Number(usage.cacheWriteTokens ?? usage.cache_creation_input_tokens ?? 0));
  const rawOutput = Math.max(0, Number(usage.outputTokens ?? usage.output_tokens ?? 0));
  const toolCostUsd = Math.max(0, Number(usage.toolCostUsd ?? 0));

  const boundedCached = Math.min(rawInput, rawCached);
  const boundedCacheWrite = Math.min(Math.max(0, rawInput - boundedCached), rawCacheWrite);
  const uncachedInput = Math.max(0, rawInput - boundedCached - boundedCacheWrite);

  const isLongContext = spec.longContextThreshold && rawInput > spec.longContextThreshold;
  const multIn = isLongContext ? (spec.longContextMultipliers?.input ?? 2) : 1;
  const multCached = isLongContext ? (spec.longContextMultipliers?.cachedInput ?? 2) : 1;
  const multWrite = isLongContext ? (spec.longContextMultipliers?.cacheWrite ?? 2) : 1;
  const multOut = isLongContext ? (spec.longContextMultipliers?.output ?? 1.5) : 1;

  const cost =
    (uncachedInput / 1_000_000) * rates.input * multIn +
    (boundedCached / 1_000_000) * (rates.cachedInput ?? rates.input) * multCached +
    (boundedCacheWrite / 1_000_000) * (rates.cacheWrite ?? rates.input) * multWrite +
    (rawOutput / 1_000_000) * rates.output * multOut +
    toolCostUsd;

  return Number(cost.toFixed(8));
}

export function estimateRequestReservationUsd(
  modelSpec,
  { estimatedInputTokens = 1000, maxOutputTokens = 2048, hasImages = false, imageCount = 0, estimatedToolCostUsd = 0 } = {}
) {
  const spec = typeof modelSpec === 'string' ? OPENAI_MODELS[modelSpec] : modelSpec;
  if (!spec || !spec.pricingUsdPer1M) return 0.01;
  const imgTokens = hasImages ? Math.max(1, Number(imageCount || 1)) * 1200 : 0;
  const inputTokens = Math.max(100, Number(estimatedInputTokens || 0)) + imgTokens;
  const outTokens = Math.max(128, Math.min(spec.maxOutputTokens || 16384, Number(maxOutputTokens || 2048)));
  const est = estimateOpenAiCostUsd(spec, {
    inputTokens,
    outputTokens: outTokens,
    toolCostUsd: estimatedToolCostUsd
  });
  return Math.max(0.0001, Number(est.toFixed(6)));
}

export function estimateCloudflareNeurons(cfModelId, { inputTokens = 800, outputTokens = 800, hasImages = false } = {}) {
  const spec = CLOUDFLARE_MODELS[cfModelId] || CLOUDFLARE_MODELS['@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
  const effectiveInput = Math.max(50, Number(inputTokens || 0)) + (hasImages ? 1000 : 0);
  const effectiveOutput = Math.max(50, Number(outputTokens || 0));
  const neurons =
    (effectiveInput / 1000) * (spec.estimatedNeuronsPer1kInput || 30) +
    (effectiveOutput / 1000) * (spec.estimatedNeuronsPer1kOutput || 80);
  return Math.max(1, Math.ceil(neurons));
}

export function getUtcDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toISOString().slice(0, 10);
}

export function formatShanghaiTime(isoOrDate) {
  if (!isoOrDate) return null;
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(d);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second} (Asia/Shanghai)`;
  } catch (_) {
    const sh = new Date(d.getTime() + 8 * 3600 * 1000);
    return sh.toISOString().replace('T', ' ').slice(0, 19) + ' (Asia/Shanghai)';
  }
}

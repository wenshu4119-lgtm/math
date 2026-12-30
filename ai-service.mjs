// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 统一 AI 生成服务层：安全缓存 -> OpenAI Responses API (Luna/Sol/可选Astra) -> Cloudflare Workers AI 兜底 -> 保留待处理任务

import {
  CLOUDFLARE_MODELS,
  buildModelPlan,
  estimateCloudflareNeurons,
  estimateOpenAiCostUsd,
  estimateRequestReservationUsd,
  getTaskRoute
} from './ai-config.mjs';

import {
  computeCacheKey,
  getCachedAiResponse,
  getOrInitPolicyState,
  holdOpenAiUnconfirmed,
  markOpenAiStopped,
  recordAiUsageLog,
  recordOpenAiTransientFailure,
  releaseOpenAiNoCharge,
  reserveCloudflareBudget,
  reserveOpenAiBudget,
  resetOpenAiTransientCounter,
  savePendingAiTask,
  setCachedAiResponse,
  settleCloudflareReservation,
  settleOpenAiReservation
} from './ai-budget-store.mjs';

export class AiServiceError extends Error {
  constructor({
    code = 'ai_failed',
    httpStatus = 502,
    userMessage = 'AI 服务暂时不可用，请稍后重试。',
    taskPreserved = false,
    taskId = null,
    retryable = true,
    reasons = [],
    attempts = []
  } = {}) {
    super(userMessage);
    this.name = 'AiServiceError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.userMessage = userMessage;
    this.taskPreserved = taskPreserved;
    this.taskId = taskId;
    this.retryable = retryable;
    this.reasons = reasons;
    this.attempts = attempts;
  }
}

export function parseRetryAfterMs(headers) {
  if (!headers) return 0;
  const raw = typeof headers.get === 'function' ? headers.get('Retry-After') : (headers['Retry-After'] || headers['retry-after']);
  if (!raw) return 0;
  const trimmed = String(raw).trim();
  if (/^\d+$/.test(trimmed)) {
    return Math.min(120000, Number(trimmed) * 1000);
  }
  const dt = Date.parse(trimmed);
  if (!Number.isNaN(dt)) {
    return Math.max(0, Math.min(120000, dt - Date.now()));
  }
  return 0;
}

/**
 * 精准错误分类：严格区分普通 429 限流、余额耗尽/硬消费限额、超时/5xx、配置错误、参数错误与内容拒答。
 */
export function classifyProviderError(provider, err, { httpStatus = null, errorBody = null, headers = null } = {}) {
  const errObj = errorBody?.error || (typeof errorBody === 'object' ? errorBody : null);
  const errCode = String(errObj?.code || err?.errorCode || err?.code || '').toLowerCase();
  const errType = String(errObj?.type || err?.errorType || '').toLowerCase();
  const msg = String(errObj?.message || err?.message || errorBody || '').trim();
  const lower = msg.toLowerCase();
  const retryAfterMs = parseRetryAfterMs(headers);

  if (err?.code === 'capability_mismatch') {
    return {
      category: 'capability_mismatch',
      code: 'capability_mismatch',
      httpStatus: 503,
      retryable: false,
      switchProvider: false,
      stopRequest: false,
      unconfirmedBilling: false,
      safeAdminMessage: msg
    };
  }

  if (err?.name === 'AbortError' && err?.callerAborted) {
    return {
      category: 'aborted',
      code: 'request_cancelled',
      httpStatus: 499,
      retryable: false,
      switchProvider: false,
      stopRequest: true,
      unconfirmedBilling: true,
      safeAdminMessage: '请求已由调用方取消'
    };
  }

  // 内容安全拒绝：绝不通过切换模型/供应商来绕过
  if (
    errCode === 'content_policy_violation' ||
    errCode === 'content_filter' ||
    errType === 'content_policy_violation' ||
    err?.code === 'content_policy_refusal' ||
    /content[_\s-]?policy|safety[_\s-]?system|refusal/i.test(lower)
  ) {
    return {
      category: 'content_policy_refusal',
      code: 'content_policy_refusal',
      httpStatus: 422,
      retryable: false,
      switchProvider: false,
      stopRequest: true,
      unconfirmedBilling: false,
      safeAdminMessage: '内容触发安全审核策略拒绝'
    };
  }

  if (provider === 'openai') {
    const quotaCodes = new Set([
      'insufficient_quota',
      'credit_balance_exhausted',
      'billing_hard_limit_reached',
      'organization_spend_limit_exceeded',
      'project_spend_limit_exceeded',
      'spend_limit_exceeded',
      'billing_not_active',
      'account_deactivated'
    ]);
    const isRateLimitCode = !quotaCodes.has(errCode) && (errCode === 'rate_limit_exceeded' || errType === 'rate_limit_error');
    const isHardLimit =
      !isRateLimitCode && (
        ['billing_hard_limit_reached', 'organization_spend_limit_exceeded', 'project_spend_limit_exceeded', 'spend_limit_exceeded'].includes(errCode) ||
        /billing[_\s]?hard[_\s]?limit|spend[_\s]?limit|organization_spend_limit_exceeded|project_spend_limit_exceeded/i.test(lower)
      );
    const isQuota =
      !isRateLimitCode && (
        httpStatus === 402 ||
        quotaCodes.has(errCode) ||
        errType === 'insufficient_quota' || errType === 'credit_balance_exhausted' ||
        /insufficient[_\s]?quota|exceeded your current quota|you exceeded your current quota|credit balance is too low|grant.*expired/i.test(lower)
      );

    if (isQuota || isHardLimit) {
      return {
        category: 'quota_or_hard_limit',
        code: isHardLimit ? 'openai_hard_limit_reached' : 'openai_quota_exhausted',
        openAiStatus: isHardLimit ? 'hard_limit_reached' : 'quota_exhausted',
        httpStatus: httpStatus || 429,
        retryable: false,
        switchProvider: true,
        stopOpenAiCycle: true,
        unconfirmedBilling: false,
        safeAdminMessage: `OpenAI ${errCode || errType || 'quota/limit'}: ${msg.slice(0, 180)}`
      };
    }

    if (
      httpStatus === 401 ||
      httpStatus === 403 ||
      httpStatus === 404 ||
      ['invalid_api_key', 'incorrect_api_key', 'model_not_found', 'invalid_org', 'permission_denied'].includes(errCode)
    ) {
      return {
        category: 'config_or_auth_error',
        code: httpStatus === 404 || errCode === 'model_not_found' ? 'openai_model_not_found' : 'openai_auth_or_permission_error',
        openAiStatus: 'config_error',
        httpStatus: httpStatus || 401,
        retryable: false,
        switchProvider: true,
        stopOpenAiCycle: true,
        unconfirmedBilling: false,
        safeAdminMessage: `OpenAI 配置故障 (${httpStatus || errCode}): ${msg.slice(0, 180)}`
      };
    }

    // 普通 429 请求/Token 限流：绝不能谎称赠款耗尽，必须遵守 Retry-After 并支持冷却后恢复 OpenAI 优先
    if (httpStatus === 429 || errCode === 'rate_limit_exceeded' || errType === 'rate_limit_error') {
      return {
        category: 'rate_limit',
        code: 'openai_rate_limited',
        httpStatus: 429,
        retryAfterMs: retryAfterMs || 1500,
        retryable: true,
        switchProvider: true,
        stopOpenAiCycle: false,
        unconfirmedBilling: false,
        safeAdminMessage: `OpenAI 请求/TPM 限流 (HTTP 429): ${msg.slice(0, 160)}`
      };
    }

    if (httpStatus === 400 || httpStatus === 422 || errType === 'invalid_request_error') {
      return {
        category: 'invalid_request_error',
        code: 'openai_invalid_request',
        httpStatus: httpStatus || 400,
        retryable: false,
        switchProvider: false,
        stopRequest: true,
        unconfirmedBilling: false,
        safeAdminMessage: `OpenAI 参数适配错误 (${errCode || httpStatus}): ${msg.slice(0, 180)}`
      };
    }
  }

  if (provider === 'cloudflare') {
    if (
      /license|agree|acceptable use/i.test(lower) ||
      httpStatus === 401 ||
      httpStatus === 403
    ) {
      return {
        category: 'config_or_auth_error',
        code: /license|agree|acceptable use/i.test(lower) ? 'model_license_required' : 'cloudflare_auth_error',
        httpStatus: httpStatus || 403,
        retryable: false,
        switchProvider: false,
        unconfirmedBilling: false,
        safeAdminMessage: `Cloudflare AI 许可或凭证异常: ${msg.slice(0, 180)}`
      };
    }
    if (httpStatus === 402 || /4006|daily limit|allocation|quota|paid plan|insufficient credits/i.test(lower)) {
      return {
        category: 'cloudflare_quota',
        code: 'cf_quota_exhausted',
        httpStatus: 429,
        retryable: false,
        switchProvider: false,
        unconfirmedBilling: false,
        safeAdminMessage: `Cloudflare AI 配额不足: ${msg.slice(0, 180)}`
      };
    }
    if (httpStatus === 429 || /3040|capacity temporarily exceeded|temporarily overloaded|temporarily unavailable/i.test(lower)) {
      return {
        category: 'rate_limit',
        code: 'cf_temporarily_busy',
        httpStatus: 429,
        retryAfterMs: retryAfterMs || 1200,
        retryable: true,
        switchProvider: false,
        unconfirmedBilling: false,
        safeAdminMessage: `Cloudflare AI 临时限流/容量紧张: ${msg.slice(0, 160)}`
      };
    }
  }

  const isTimeout = err?.name === 'AbortError' || /timeout|timed out/i.test(lower) || httpStatus === 408 || httpStatus === 504;
  return {
    category: 'transient_upstream',
    code: isTimeout ? 'upstream_timeout' : 'upstream_5xx_or_network',
    httpStatus: httpStatus || (isTimeout ? 504 : 502),
    retryable: true,
    switchProvider: true,
    stopOpenAiCycle: false,
    unconfirmedBilling: isTimeout,
    safeAdminMessage: `${provider} 上游短暂异常: ${msg.slice(0, 180)}`
  };
}

/**
 * 统一规范化上下文并重建可跨供应商消息列表（绝不向 Cloudflare 传递 OpenAI previous_response_id）。
 */
export function normalizeMessagesForProvider({
  systemPrompt = '',
  messages = null,
  userText = '',
  images = [],
  completedToolResults = []
} = {}) {
  const normalized = [];

  if (Array.isArray(messages) && messages.length > 0) {
    for (const m of messages) {
      if (!m || typeof m !== 'object') continue;
      const role = m.role === 'assistant' ? 'assistant' : (m.role === 'system' || m.role === 'developer' ? 'system' : 'user');
      normalized.push({
        role,
        content: m.content,
        images: Array.isArray(m.images) ? m.images : []
      });
    }
  } else {
    normalized.push({
      role: 'user',
      content: String(userText || ''),
      images: Array.isArray(images) ? images : []
    });
  }

  // 若已有工具执行结果（跨重试或跨供应商兜底时保留结果，绝不重复触发副作用工具）
  if (Array.isArray(completedToolResults) && completedToolResults.length > 0) {
    const toolSummary = completedToolResults
      .map(t => `- 工具 ${t.name || t.callId || 'tool'} 已执行完毕，输出：${typeof t.output === 'string' ? t.output : JSON.stringify(t.output)}`)
      .join('\n');
    normalized.push({
      role: 'user',
      content: `[已完成工具调用结果（服务端已锁定结果，禁止重复执行有副作用的工具），请直接基于此结果继续作答]\n${toolSummary}`,
      images: []
    });
  }

  const cleanSystem = String(systemPrompt || '').trim();
  return { systemPrompt: cleanSystem, turns: normalized };
}

function buildOpenAiResponsesInput({ systemPrompt, turns }) {
  const input = [];
  // GPT-6.2 推荐将系统提示作为首条 developer 消息放入 input，提高前缀缓存命中率
  if (systemPrompt) {
    input.push({
      role: 'developer',
      content: [{ type: 'input_text', text: systemPrompt }]
    });
  }

  for (const turn of turns) {
    if (turn.role === 'system') {
      input.push({
        role: 'developer',
        content: [{ type: 'input_text', text: typeof turn.content === 'string' ? turn.content : JSON.stringify(turn.content) }]
      });
      continue;
    }

    if (turn.role === 'assistant') {
      const txt = typeof turn.content === 'string' ? turn.content : JSON.stringify(turn.content);
      input.push({
        role: 'assistant',
        content: [{ type: 'output_text', text: txt }]
      });
      continue;
    }

    const parts = [];
    if (Array.isArray(turn.content)) {
      for (const p of turn.content) {
        if (p?.type === 'text' || p?.type === 'input_text') {
          parts.push({ type: 'input_text', text: String(p.text || '') });
        } else if (p?.type === 'image_url' || p?.type === 'input_image') {
          const imgUrl = typeof p.image_url === 'string' ? p.image_url : p.image_url?.url;
          if (imgUrl) parts.push({ type: 'input_image', image_url: imgUrl, detail: 'auto' });
        }
      }
    } else if (String(turn.content || '').trim()) {
      parts.push({ type: 'input_text', text: String(turn.content) });
    }

    for (const img of (turn.images || [])) {
      const imgUrl = typeof img === 'string' ? img : img?.url;
      if (imgUrl) parts.push({ type: 'input_image', image_url: imgUrl, detail: 'auto' });
    }

    if (parts.length > 0) {
      input.push({ role: 'user', content: parts });
    }
  }

  return input;
}

function buildCloudflareMessages({ systemPrompt, turns }) {
  const msgs = [];
  if (systemPrompt) {
    msgs.push({ role: 'system', content: systemPrompt });
  }
  for (const turn of turns) {
    const role = turn.role === 'system' ? 'system' : (turn.role === 'assistant' ? 'assistant' : 'user');
    const imgs = turn.images || [];
    if (imgs.length > 0 && role === 'user') {
      const content = [];
      if (typeof turn.content === 'string' && turn.content) {
        content.push({ type: 'text', text: turn.content });
      } else if (Array.isArray(turn.content)) {
        for (const p of turn.content) {
          if (p?.type === 'text' || p?.type === 'input_text') {
            content.push({ type: 'text', text: String(p.text || '') });
          }
        }
      }
      for (const img of imgs) {
        const imgUrl = typeof img === 'string' ? img : img?.url;
        if (imgUrl) content.push({ type: 'image_url', image_url: { url: imgUrl } });
      }
      msgs.push({ role, content });
    } else {
      const txt = typeof turn.content === 'string'
        ? turn.content
        : (Array.isArray(turn.content)
          ? turn.content.map(p => p?.text || '').filter(Boolean).join('\n')
          : JSON.stringify(turn.content));
      msgs.push({ role, content: txt });
    }
  }
  return msgs;
}

function extractOpenAiResponseTextAndTools(data) {
  let text = typeof data?.output_text === 'string' ? data.output_text : '';
  const toolCalls = [];
  let refusalText = '';

  if (Array.isArray(data?.output)) {
    const collected = [];
    for (const item of data.output) {
      if (item?.type === 'message' && Array.isArray(item.content)) {
        for (const part of item.content) {
          if (part?.type === 'refusal') {
            refusalText = String(part.refusal || '内容拒绝生成');
          } else if (part?.type === 'output_text' && typeof part.text === 'string') {
            collected.push(part.text);
          }
        }
      } else if (item?.type === 'function_call') {
        toolCalls.push({
          callId: item.call_id || item.id || '',
          name: item.name || '',
          arguments: item.arguments || '{}'
        });
      }
    }
    if (!text && collected.length > 0) {
      text = collected.join('');
    }
  }

  if (refusalText && !text) {
    const refErr = new Error(refusalText);
    refErr.code = 'content_policy_refusal';
    throw refErr;
  }

  const rawUsage = data?.usage || {};
  const usage = {
    inputTokens: Number(rawUsage.input_tokens || 0),
    cachedInputTokens: Number(rawUsage.input_tokens_details?.cached_tokens || 0),
    cacheWriteTokens: Number(rawUsage.input_tokens_details?.cache_creation_tokens || rawUsage.cache_creation_input_tokens || 0),
    outputTokens: Number(rawUsage.output_tokens || 0),
    reasoningTokens: Number(rawUsage.output_tokens_details?.reasoning_tokens || 0),
    toolCostUsd: 0
  };

  return {
    text,
    toolCalls,
    usage,
    responseId: data?.id || null,
    model: data?.model || null
  };
}

function buildOpenAiPayload({
  modelSpec,
  reasoningEffort,
  normalized,
  maxOutputTokens,
  temperature,
  jsonMode,
  tools,
  stream = false
}) {
  const input = buildOpenAiResponsesInput(normalized);
  const payload = {
    model: modelSpec.id,
    input,
    max_output_tokens: Math.min(modelSpec.maxOutputTokens || 16384, Math.max(64, Number(maxOutputTokens || 2048))),
    store: false
  };
  if (stream) payload.stream = true;

  if (modelSpec.capabilities?.reasoning && reasoningEffort) {
    payload.reasoning = { effort: reasoningEffort };
  }
  // GPT-6 推理模型仅在 reasoning.effort === 'none' 时允许传 temperature，不机械复制旧参数
  if (temperature !== undefined && (!modelSpec.capabilities?.reasoning || reasoningEffort === 'none')) {
    payload.temperature = temperature;
  }
  if (jsonMode) {
    const combined = `${normalized.systemPrompt} ${normalized.turns.map(t => typeof t.content === 'string' ? t.content : '').join(' ')}`;
    if (/json/i.test(combined)) {
      payload.text = { format: { type: 'json_object' } };
    }
  }
  if (Array.isArray(tools) && tools.length > 0) {
    payload.tools = tools;
  }
  return payload;
}

function combineSignals(callerSignal, timeoutMs) {
  const controller = new AbortController();
  let callerAborted = false;
  let timer;

  const onCallerAbort = () => {
    callerAborted = true;
    controller.abort(Object.assign(new Error('caller_aborted'), { name: 'AbortError', callerAborted: true }));
  };
  if (callerSignal) {
    if (callerSignal.aborted) {
      onCallerAbort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      const err = new Error(`upstream_timeout_${timeoutMs}ms`);
      err.name = 'AbortError';
      controller.abort(err);
    }, timeoutMs);
  }
  return {
    signal: controller.signal,
    isCallerAborted: () => callerAborted,
    cleanup: () => {
      clearTimeout(timer);
      if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
    }
  };
}

export async function callOpenAiResponses({
  env,
  fetchImpl,
  modelSpec,
  reasoningEffort,
  normalized,
  maxOutputTokens,
  temperature,
  jsonMode,
  tools,
  timeoutMs,
  signal: callerSignal
}) {
  const apiKey = String(env.OPENAI_API_KEY || '').trim();
  if (!apiKey) {
    throw Object.assign(new Error('missing_openai_api_key'), { httpStatus: 401, code: 'invalid_api_key' });
  }
  const baseUrl = String(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
  const endpoint = `${baseUrl}/responses`;
  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  };
  if (env.OPENAI_ORG_ID) headers['OpenAI-Organization'] = String(env.OPENAI_ORG_ID).trim();
  if (env.OPENAI_PROJECT_ID) headers['OpenAI-Project'] = String(env.OPENAI_PROJECT_ID).trim();
  // 若经由 Cloudflare AI Gateway 转发，显式携带用户自己的 OpenAI Key（上面 Authorization）防止静默回退到 Unified Billing
  if (baseUrl.includes('gateway.ai.cloudflare.com') && env.CF_AIG_TOKEN) {
    headers['cf-aig-authorization'] = `Bearer ${String(env.CF_AIG_TOKEN).trim()}`;
  }

  const payload = buildOpenAiPayload({
    modelSpec,
    reasoningEffort,
    normalized,
    maxOutputTokens,
    temperature,
    jsonMode,
    tools,
    stream: false
  });

  const sig = combineSignals(callerSignal, timeoutMs);
  try {
    const resp = await fetchImpl(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: sig.signal
    });

    if (!resp.ok) {
      let errBody = null;
      const rawText = await resp.text().catch(() => '');
      try { errBody = JSON.parse(rawText); } catch (_) { errBody = rawText; }
      const err = new Error(errBody?.error?.message || `OpenAI HTTP ${resp.status}`);
      err.httpStatus = resp.status;
      err.errorBody = errBody;
      err.headers = resp.headers;
      throw err;
    }

    const data = await resp.json();
    if (data?.status === 'incomplete' && data.incomplete_details?.reason === 'content_filter') {
      throw Object.assign(new Error('filtered'), {code:'content_policy_refusal'});
    }
    if (data?.status === 'failed' && data.error) {
      throw Object.assign(new Error('OpenAI response failed'), { errorBody: {error:data.error}, httpStatus:502 });
    }
    return extractOpenAiResponseTextAndTools(data);
  } catch (err) {
    if (sig.isCallerAborted()) {
      err.name = 'AbortError';
      err.callerAborted = true;
    }
    throw err;
  } finally {
    sig.cleanup();
  }
}

export async function callCloudflareWorkersAi({
  env,
  cfModelId,
  normalized,
  hasImages = false,
  hasTools = false,
  maxOutputTokens = 2048,
  outputTokenLimit = Infinity,
  temperature = 0.15,
  tools = null,
  timeoutMs = 60000,
  signal: callerSignal
}) {
  if (!env.AI) {
    throw Object.assign(new Error('cloudflare_ai_not_bound'), { code: 'capability_mismatch' });
  }
  const spec = CLOUDFLARE_MODELS[cfModelId];
  if (!spec) {
    throw Object.assign(new Error(`unknown_cloudflare_model:${cfModelId}`), { code: 'capability_mismatch' });
  }
  if (hasImages && !spec.capabilities.vision) {
    throw Object.assign(new Error(`Cloudflare 模型 ${cfModelId} 不支持图片输入，拒绝静默丢图`), { code: 'capability_mismatch' });
  }
  if (hasTools && !spec.capabilities.tools) {
    throw Object.assign(new Error(`Cloudflare 模型 ${cfModelId} 不支持工具调用，拒绝静默丢工具`), { code: 'capability_mismatch' });
  }

  const messages = buildCloudflareMessages(normalized);
  const payload = {
    messages,
    max_tokens: Math.min(outputTokenLimit, spec.maxOutputTokens || 4096, Math.max(64, Number(maxOutputTokens || 2048))),
    temperature: temperature ?? 0.15
  };
  if (hasTools && Array.isArray(tools) && tools.length > 0) {
    payload.tools = tools;
  }

  let timer;
  let onAbort;
  try {
    const racePromises = [env.AI.run(cfModelId, payload)];
    if (timeoutMs > 0) {
      racePromises.push(
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(Object.assign(new Error('cloudflare_timeout'), { name: 'AbortError' })), timeoutMs);
        })
      );
    }
    if (callerSignal) {
      racePromises.push(
        new Promise((_, reject) => {
          if (callerSignal.aborted) {
            reject(Object.assign(new Error('caller_aborted'), { name: 'AbortError', callerAborted: true }));
            return;
          }
          onAbort = () => reject(Object.assign(new Error('caller_aborted'), { name: 'AbortError', callerAborted: true }));
          callerSignal.addEventListener('abort', onAbort, { once: true });
        })
      );
    }

    const res = await Promise.race(racePromises);
    const finishReason = res?.choices?.[0]?.finish_reason ?? res?.finish_reason ?? null;
    if (finishReason === 'content_filter') {
      throw Object.assign(new Error('Cloudflare AI 内容安全拒绝'), { code: 'content_policy_refusal' });
    }
    const text = typeof res?.response === 'string'
      ? res.response
      : (res?.response && typeof res.response === 'object'
        ? JSON.stringify(res.response)
        : (res?.choices?.[0]?.message?.content ?? ''));
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('invalid_cloudflare_model_response');
    }
    const usage = {
      inputTokens: Number(res?.usage?.prompt_tokens || 0),
      outputTokens: Number(res?.usage?.completion_tokens || 0),
      cachedInputTokens: 0,
      reasoningTokens: 0
    };
    const toolCalls = Array.isArray(res?.tool_calls) ? res.tool_calls : [];
    return { text, toolCalls, usage, model: cfModelId, finishReason };
  } finally {
    clearTimeout(timer);
    if (callerSignal && onAbort) callerSignal.removeEventListener('abort', onAbort);
  }
}

function estimateTokensRough(normalized) {
  let chars = (normalized.systemPrompt || '').length;
  for (const t of normalized.turns || []) {
    chars += typeof t.content === 'string' ? t.content.length : JSON.stringify(t.content || '').length;
  }
  return Math.max(80, Math.ceil(chars * 0.7));
}

function fallbackModels(route, policy) {
  if (route.cfFallbacks?.length) return route.cfFallbacks;
  return policy.balance_source === 'provider_credit' && !route.requiresVision
    ? ['@cf/meta/llama-3.3-70b-instruct-fp8-fast'] : [];
}

export function createAiService(env = {}, { fetchImpl = null, nowFn = () => new Date(), sleepFn = null } = {}) {
  const actualFetch = fetchImpl || env.__AI_FETCH__ || globalThis.fetch.bind(globalThis);
  const actualSleep = sleepFn || env.__AI_SLEEP__ || (ms => new Promise(r => setTimeout(r, ms)));
  const db = env.AI_BUDGET_DB || env.DB || null;

  function isAvailable() {
    return env.PAPER_AI_ENABLED === 'true' && (Boolean(env.OPENAI_API_KEY) || Boolean(env.AI));
  }

  async function preserveTaskAndThrow({
    requestId,
    endpoint,
    taskType,
    role,
    reason,
    userMessage,
    code = 'ai_both_unavailable',
    httpStatus = 503,
    payloadSummary = {},
    attempts = [],
    reasons = []
  }) {
    const taskId = await savePendingAiTask(db, {
      requestId,
      endpoint,
      taskType,
      callerRole: role,
      reason,
      payloadSummary,
      nowDate: nowFn()
    }).catch(() => null);

    throw new AiServiceError({
      code,
      httpStatus,
      userMessage,
      taskPreserved: Boolean(taskId),
      taskId,
      retryable: true,
      reasons,
      attempts
    });
  }

  async function generate(options = {}) {
    const {
      requestId = `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      endpoint = '/api/v1/ai',
      taskType = 'question_solve_complex',
      role = 'student',
      systemPrompt = '',
      messages = null,
      userText = '',
      images = [],
      tools = null,
      completedToolResults = [],
      maxOutputTokens: requestedMaxOutputTokens = 2048,
      temperature,
      jsonMode = false,
      promptVersion = 'v1',
      cacheScope = 'private',
      cacheKeyData = null,
      validateFn = null,
      retryHintBuilder = null,
      signal = null,
      timeoutMs = null,
      maxAttempts = null,
      payloadSummary = {}
    } = options;

    const route = getTaskRoute(taskType);
    const maxOutputTokens = route.outputTokenLimit ?? requestedMaxOutputTokens;
    const hasImages = Boolean((images && images.length > 0) || (Array.isArray(messages) && messages.some(m => m?.images?.length)));
    const hasTools = Boolean(Array.isArray(tools) && tools.length > 0);
    const requestTimeoutMs = Math.max(2000, Number(timeoutMs || route.timeoutMs || 60000));
    const maxTotalAttempts = route.cloudflareOnly ? route.maxAttempts : Math.max(1, Number(maxAttempts || route.maxAttempts || 3));
    const maxRequestCostUsd = Number(route.maxRequestCostUsd || 0.50);
    const startMs = Date.now();
    const deadlineMs = startMs + requestTimeoutMs * 2;
    const callNonce = Math.random().toString(36).slice(2, 7);
    let totalAttemptsUsed = 0;
    let totalRequestOpenAiUsd = 0;
    const attemptsTrace = [];
    let lastValidationReasons = [];
    let lastSwitchReason = '';

    // 1. 仅对明确公共可复用、非图片、无隐私数据的任务检查安全缓存
    const canUseCache = Boolean(
      db &&
      route.cacheable &&
      route.cacheScope === 'public' &&
      cacheScope === 'public' &&
      !hasImages &&
      !hasTools &&
      cacheKeyData !== null
    );
    let cacheKey = null;
    if (canUseCache) {
      cacheKey = await computeCacheKey({
        scope: 'public',
        taskType,
        model: route.primaryModel,
        promptVersion,
        input: cacheKeyData
      });
      const cached = await getCachedAiResponse(db, cacheKey, nowFn()).catch(() => null);
      if (cached) {
        await recordAiUsageLog(db, {
          requestId,
          attemptId: `${requestId}_cache`,
          endpoint,
          taskType,
          provider: 'cache',
          modelId: cached.modelId,
          bucket: 'public_cache',
          status: 'cache_hit',
          estimatedCostUsd: 0,
          latencyMs: Date.now() - startMs
        }, nowFn());
        return {
          ...cached.payload,
          cached: true,
          provider: 'cache',
          model: cached.modelId,
          requestId
        };
      }
    }

    const baseNormalized = normalizeMessagesForProvider({
      systemPrompt,
      messages,
      userText,
      images,
      completedToolResults
    });
    const estimatedInputTokens = estimateTokensRough(baseNormalized);
    const policy = await getOrInitPolicyState(db, env, nowFn());

    if (policy.routing_mode === 'disabled') {
      return preserveTaskAndThrow({
        requestId,
        endpoint,
        taskType,
        role,
        reason: 'ai_disabled_by_admin',
        userMessage: 'AI 服务当前已被管理员暂停，任务已保留，请稍后再试或使用人工模式。',
        payloadSummary,
        attempts: attemptsTrace
      });
    }

    // 2. OpenAI 主路径（仅当配置了用户自己的 OPENAI_API_KEY 且策略允许 OpenAI 优先）
    let needCloudflareFallback = false;
    if (policy.routing_mode === 'cloudflare_only') {
      needCloudflareFallback = true;
      lastSwitchReason = 'admin_forced_cloudflare';
    } else if (route.cloudflareOnly && policy.balance_source !== 'provider_credit') {
      needCloudflareFallback = true;
      lastSwitchReason = 'task_cloudflare_only';
    } else if (!env.OPENAI_API_KEY) {
      needCloudflareFallback = true;
      lastSwitchReason = 'missing_openai_api_key';
    } else {
      const modelPlan = buildModelPlan(taskType, policy, env);
      let planIdx = 0;

      while (planIdx < modelPlan.length && totalAttemptsUsed < maxTotalAttempts && Date.now() < deadlineMs) {
        const planItem = modelPlan[planIdx];
        const modelSpec = planItem.spec;
        if (hasImages && !modelSpec.capabilities?.vision) {
          planIdx++;
          continue;
        }
        if (hasTools && !modelSpec.capabilities?.tools) {
          planIdx++;
          continue;
        }

        const attemptId = `${requestId}_${callNonce}_a${totalAttemptsUsed + 1}`;
        const attemptStart = Date.now();
        const reservedUsd = estimateRequestReservationUsd(modelSpec, {
          estimatedInputTokens,
          maxOutputTokens,
          hasImages,
          imageCount: images?.length || 1
        });

        if (totalRequestOpenAiUsd + reservedUsd > maxRequestCostUsd && totalAttemptsUsed > 0) {
          lastSwitchReason = 'request_cost_cap_reached';
          break;
        }

        const resBudget = await reserveOpenAiBudget(db, env, {
          requestId,
          attemptId,
          taskType,
          modelId: modelSpec.id,
          reservedUsd,
          isAstra: planItem.isAstra,
          nowDate: nowFn()
        });

        if (!resBudget.ok) {
          lastSwitchReason = resBudget.reason;
          needCloudflareFallback = true;
          await recordAiUsageLog(db, {
            requestId,
            attemptId,
            endpoint,
            taskType,
            provider: 'openai',
            modelId: modelSpec.id,
            bucket: 'openai_site_grant',
            status: 'quota_switched',
            switchReason: resBudget.reason,
            budgetVersion: policy.budget_version
          }, nowFn());
          break;
        }

        totalAttemptsUsed++;
        let retryHint = '';
        if (lastValidationReasons.length > 0 && typeof retryHintBuilder === 'function') {
          retryHint = retryHintBuilder(lastValidationReasons);
        }
        const effectiveNormalized = retryHint
          ? {
              systemPrompt: baseNormalized.systemPrompt,
              turns: [
                ...baseNormalized.turns.slice(0, -1),
                {
                  ...baseNormalized.turns[baseNormalized.turns.length - 1],
                  content: typeof baseNormalized.turns[baseNormalized.turns.length - 1]?.content === 'string'
                    ? `${baseNormalized.turns[baseNormalized.turns.length - 1].content}\n\n${retryHint}`
                    : baseNormalized.turns[baseNormalized.turns.length - 1]?.content
                }
              ]
            }
          : baseNormalized;

        const remainingTimeMs = Math.max(1500, Math.min(requestTimeoutMs, deadlineMs - Date.now()));
        try {
          const out = await callOpenAiResponses({
            env,
            fetchImpl: actualFetch,
            modelSpec,
            reasoningEffort: planItem.reasoningEffort,
            normalized: effectiveNormalized,
            maxOutputTokens,
            temperature,
            jsonMode,
            tools,
            timeoutMs: remainingTimeMs,
            signal
          });

          const actualUsd = estimateOpenAiCostUsd(modelSpec, out.usage);
          totalRequestOpenAiUsd += actualUsd;
          await settleOpenAiReservation(db, { attemptId, actualUsd, nowDate: nowFn() });
          await resetOpenAiTransientCounter(db, nowFn(), resBudget.probeUntil);

          if (typeof validateFn === 'function') {
            const check = await validateFn(out.text, out);
            const passed = check === true || check?.ok === true;
            if (!passed) {
              const reasons = Array.isArray(check?.reasons) ? check.reasons : ['模型输出未通过质量校验'];
              lastValidationReasons = reasons;
              attemptsTrace.push({ provider: 'openai', model: modelSpec.id, status: 'validation_failed', reasons });
              await recordAiUsageLog(db, {
                requestId,
                attemptId,
                endpoint,
                taskType,
                provider: 'openai',
                modelId: modelSpec.id,
                bucket: 'openai_site_grant',
                status: 'failed',
                errorCategory: 'validation_failed',
                inputTokens: out.usage.inputTokens,
                cachedInputTokens: out.usage.cachedInputTokens,
                outputTokens: out.usage.outputTokens,
                reasoningTokens: out.usage.reasoningTokens,
                estimatedCostUsd: actualUsd,
                latencyMs: Date.now() - attemptStart,
                budgetVersion: resBudget.budgetVersion
              }, nowFn());

              if (planIdx + 1 < modelPlan.length) {
                planIdx++;
              }
              continue;
            }
            const validatedValue = check?.value !== undefined ? check.value : out.text;
            await recordAiUsageLog(db, {
              requestId,
              attemptId,
              endpoint,
              taskType,
              provider: 'openai',
              modelId: modelSpec.id,
              bucket: 'openai_site_grant',
              status: 'success',
              inputTokens: out.usage.inputTokens,
              cachedInputTokens: out.usage.cachedInputTokens,
              outputTokens: out.usage.outputTokens,
              reasoningTokens: out.usage.reasoningTokens,
              estimatedCostUsd: actualUsd,
              latencyMs: Date.now() - attemptStart,
              budgetVersion: resBudget.budgetVersion
            }, nowFn());

            const resultPayload = {
              text: out.text,
              value: validatedValue,
              toolCalls: out.toolCalls,
              usage: out.usage,
              estimatedCostUsd: actualUsd,
              provider: 'openai',
              model: modelSpec.id,
              requestId,
              attemptId,
              cached: false
            };
            if (canUseCache && cacheKey) {
              await setCachedAiResponse(db, {
                cacheKey,
                scope: 'public',
                taskType,
                modelId: modelSpec.id,
                promptVersion,
                payload: { value: validatedValue, text: out.text },
                ttlSeconds: route.cacheTtlSeconds,
                nowDate: nowFn()
              }).catch(() => {});
            }
            return resultPayload;
          }

          await recordAiUsageLog(db, {
            requestId,
            attemptId,
            endpoint,
            taskType,
            provider: 'openai',
            modelId: modelSpec.id,
            bucket: 'openai_site_grant',
            status: 'success',
            inputTokens: out.usage.inputTokens,
            cachedInputTokens: out.usage.cachedInputTokens,
            outputTokens: out.usage.outputTokens,
            reasoningTokens: out.usage.reasoningTokens,
            estimatedCostUsd: actualUsd,
            latencyMs: Date.now() - attemptStart,
            budgetVersion: resBudget.budgetVersion
          }, nowFn());

          const resultPayload = {
            text: out.text,
            value: out.text,
            toolCalls: out.toolCalls,
            usage: out.usage,
            estimatedCostUsd: actualUsd,
            provider: 'openai',
            model: modelSpec.id,
            requestId,
            attemptId,
            cached: false
          };
          if (canUseCache && cacheKey) {
            await setCachedAiResponse(db, {
              cacheKey,
              scope: 'public',
              taskType,
              modelId: modelSpec.id,
              promptVersion,
              payload: { value: out.text, text: out.text },
              ttlSeconds: route.cacheTtlSeconds,
              nowDate: nowFn()
            }).catch(() => {});
          }
          return resultPayload;
        } catch (err) {
          const info = classifyProviderError('openai', err, {
            httpStatus: err?.httpStatus || null,
            errorBody: err?.errorBody || null,
            headers: err?.headers || null
          });

          if (info.unconfirmedBilling) {
            totalRequestOpenAiUsd += reservedUsd;
            await holdOpenAiUnconfirmed(db, {
              attemptId,
              errorCategory: info.code,
              httpStatus: info.httpStatus,
              nowDate: nowFn()
            });
          } else {
            await releaseOpenAiNoCharge(db, {
              attemptId,
              errorCategory: info.code,
              httpStatus: info.httpStatus,
              nowDate: nowFn()
            });
          }

          attemptsTrace.push({ provider: 'openai', model: modelSpec.id, status: info.category, code: info.code });
          await recordAiUsageLog(db, {
            requestId,
            attemptId,
            endpoint,
            taskType,
            provider: 'openai',
            modelId: modelSpec.id,
            bucket: 'openai_site_grant',
            status: info.unconfirmedBilling ? 'timeout' : (info.stopOpenAiCycle ? 'quota_switched' : 'failed'),
            errorCategory: info.code,
            switchReason: info.switchProvider ? info.code : '',
            httpStatus: info.httpStatus,
            estimatedCostUsd: info.unconfirmedBilling ? reservedUsd : 0,
            latencyMs: Date.now() - attemptStart,
            budgetVersion: resBudget.budgetVersion
          }, nowFn());

          if (info.stopRequest) {
            throw new AiServiceError({
              code: info.code,
              httpStatus: info.httpStatus,
              userMessage: info.category === 'content_policy_refusal'
                ? '当前内容触发安全策略限制，无法生成结果。'
                : 'AI 请求参数校验未通过，请联系管理员检查接口适配。',
              taskPreserved: false,
              retryable: false,
              attempts: attemptsTrace
            });
          }

          if (info.stopOpenAiCycle) {
            await markOpenAiStopped(db, {
              status: info.openAiStatus,
              reason: info.code,
              configErrorMessage: info.category === 'config_or_auth_error' ? info.safeAdminMessage : '',
              nowDate: nowFn()
            });
            lastSwitchReason = info.code;
            needCloudflareFallback = true;
            break;
          }

          if (info.category === 'rate_limit') {
            const waitMs = Math.min(info.retryAfterMs || 1500, 3000);
            if (totalAttemptsUsed < maxTotalAttempts && Date.now() + waitMs < deadlineMs && info.retryAfterMs <= 3000) {
              await actualSleep(waitMs);
              continue;
            }
            await recordOpenAiTransientFailure(db, {
              reason: 'openai_rate_limited',
              cooldownSeconds: Math.max(20, Math.ceil((info.retryAfterMs || 30000) / 1000)),
              forceOpenCircuit: true,
              nowDate: nowFn()
            });
            lastSwitchReason = 'openai_rate_limited';
            needCloudflareFallback = true;
            break;
          }

          // transient_upstream：有限重试，达到阈值或仅余最后一次机会且有备用模型时熔断/切换兜底
          const circuit = await recordOpenAiTransientFailure(db, {
            reason: info.code,
            cooldownSeconds: 60,
            circuitThreshold: 3,
            nowDate: nowFn()
          });
          const reserveSlotForCf = Boolean(env.AI) && maxTotalAttempts >= 2 ? 1 : 0;
          if (circuit.circuitOpened || totalAttemptsUsed >= (maxTotalAttempts - reserveSlotForCf) || Date.now() >= deadlineMs) {
            lastSwitchReason = info.code;
            needCloudflareFallback = true;
            break;
          }
        }
      }

      if (!needCloudflareFallback && lastValidationReasons.length > 0) {
        throw new AiServiceError({
          code: 'ai_incomplete_output',
          httpStatus: 502,
          userMessage: `AI 返回内容未达到教研质量要求（${lastValidationReasons.slice(0, 3).join('；')}），请重试一次。`,
          taskPreserved: false,
          retryable: true,
          reasons: lastValidationReasons,
          attempts: attemptsTrace
        });
      }
    }

    // 3. Cloudflare 备用路径（仅在确认应切换或 OpenAI 故障兜底时调用，正常有预算时不分流）
    if (needCloudflareFallback) {
      if (!env.AI) {
        return preserveTaskAndThrow({
          requestId,
          endpoint,
          taskType,
          role,
          reason: lastSwitchReason || 'openai_unavailable_and_no_cf_binding',
          userMessage: '主用 AI 额度或服务暂不可用，且未配置备用模型，任务已保留，请稍后重试。',
          payloadSummary,
          attempts: attemptsTrace
        });
      }

      const cfCandidates = fallbackModels(route, policy).filter(id => {
        const spec = CLOUDFLARE_MODELS[id];
        if (!spec) return false;
        if (hasImages && !spec.capabilities.vision) return false;
        if (hasTools && !spec.capabilities.tools) return false;
        return true;
      });

      if (cfCandidates.length === 0) {
        return preserveTaskAndThrow({
          requestId,
          endpoint,
          taskType,
          role,
          reason: 'cf_capability_mismatch',
          code: 'ai_capability_unavailable',
          userMessage: '当前任务需要图片理解或专用工具能力，备用模型暂不支持，任务已保留，请稍后重试。',
          payloadSummary,
          attempts: attemptsTrace
        });
      }

      let cfIdx = 0;
      const cfMaxAttempts = Math.max(maxTotalAttempts, totalAttemptsUsed + 1);
      const cfDeadlineMs = Math.max(deadlineMs, Date.now() + Math.min(15000, requestTimeoutMs));
      while (cfIdx < cfCandidates.length && totalAttemptsUsed < cfMaxAttempts && Date.now() < cfDeadlineMs) {
        const cfModelId = cfCandidates[cfIdx];
        const attemptId = `${requestId}_${callNonce}_cf${totalAttemptsUsed + 1}`;
        const attemptStart = Date.now();
        const estNeurons = estimateCloudflareNeurons(cfModelId, {
          inputTokens: estimatedInputTokens,
          outputTokens: Math.min(maxOutputTokens, CLOUDFLARE_MODELS[cfModelId]?.maxOutputTokens || 4096),
          hasImages
        });

        const cfBudget = await reserveCloudflareBudget(db, env, {
          requestId,
          attemptId,
          taskType,
          modelId: cfModelId,
          estimatedNeurons: estNeurons,
          nowDate: nowFn()
        });

        if (!cfBudget.ok) {
          attemptsTrace.push({ provider: 'cloudflare', model: cfModelId, status: 'quota_rejected', code: cfBudget.reason });
          return preserveTaskAndThrow({
            requestId,
            endpoint,
            taskType,
            role,
            reason: `${lastSwitchReason || 'openai_unavailable'}+${cfBudget.reason}`,
            userMessage: '当前主用与备用 AI 额度均已用尽或暂停，任务已保留，请等待额度重置或联系老师处理。',
            payloadSummary,
            attempts: attemptsTrace
          });
        }

        totalAttemptsUsed++;
        let retryHint = '';
        if (lastValidationReasons.length > 0 && typeof retryHintBuilder === 'function') {
          retryHint = retryHintBuilder(lastValidationReasons);
        }
        const effectiveNormalized = retryHint
          ? {
              systemPrompt: baseNormalized.systemPrompt,
              turns: [
                ...baseNormalized.turns.slice(0, -1),
                {
                  ...baseNormalized.turns[baseNormalized.turns.length - 1],
                  content: typeof baseNormalized.turns[baseNormalized.turns.length - 1]?.content === 'string'
                    ? `${baseNormalized.turns[baseNormalized.turns.length - 1].content}\n\n${retryHint}`
                    : baseNormalized.turns[baseNormalized.turns.length - 1]?.content
                }
              ]
            }
          : baseNormalized;

        try {
          const out = await callCloudflareWorkersAi({
            env,
            cfModelId,
            normalized: effectiveNormalized,
            hasImages,
            hasTools,
            maxOutputTokens,
            outputTokenLimit: route.outputTokenLimit,
            temperature: temperature ?? 0.15,
            tools,
            timeoutMs: Math.max(2000, Math.min(requestTimeoutMs, deadlineMs - Date.now())),
            signal
          });

          const actualNeurons = estNeurons;
          await settleCloudflareReservation(db, {
            attemptId,
            actualNeurons,
            nowDate: nowFn()
          });

          const truncated = route.outputTokenLimit && (
            out.finishReason === 'length' || (!out.finishReason && out.usage.outputTokens >= route.outputTokenLimit)
          );
          if (truncated || typeof validateFn === 'function') {
            const check = truncated ? { ok: false, reasons: ['手写识别结果未完整输出'] } : await validateFn(out.text, out);
            const passed = check === true || check?.ok === true;
            if (!passed) {
              const reasons = Array.isArray(check?.reasons) ? check.reasons : ['备用模型输出未通过质量校验'];
              lastValidationReasons = reasons;
              attemptsTrace.push({ provider: 'cloudflare', model: cfModelId, status: 'validation_failed', reasons });
              await recordAiUsageLog(db, {
                requestId,
                attemptId,
                endpoint,
                taskType,
                provider: 'cloudflare',
                modelId: cfModelId,
                bucket: cfBudget.bucket,
                status: 'failed',
                errorCategory: 'validation_failed',
                switchReason: lastSwitchReason,
                neuronsUsed: actualNeurons,
                estimatedCostUsd: cfBudget.reservedUsd || 0,
                latencyMs: Date.now() - attemptStart,
                budgetVersion: policy.budget_version
              }, nowFn());
              if (cfIdx + 1 < cfCandidates.length) cfIdx++;
              continue;
            }
            const validatedValue = check?.value !== undefined ? check.value : out.text;
            await recordAiUsageLog(db, {
              requestId,
              attemptId,
              endpoint,
              taskType,
              provider: 'cloudflare',
              modelId: cfModelId,
              bucket: cfBudget.bucket,
              status: 'fallback_success',
              switchReason: lastSwitchReason,
              neuronsUsed: actualNeurons,
              estimatedCostUsd: cfBudget.reservedUsd || 0,
              latencyMs: Date.now() - attemptStart,
              budgetVersion: policy.budget_version
            }, nowFn());

            const resultPayload = {
              text: out.text,
              value: validatedValue,
              toolCalls: out.toolCalls,
              usage: out.usage,
              neuronsUsed: actualNeurons,
              provider: 'cloudflare',
              model: cfModelId,
              bucket: cfBudget.bucket,
              switchReason: lastSwitchReason,
              requestId,
              attemptId,
              cached: false
            };
            if (canUseCache && cacheKey) {
              await setCachedAiResponse(db, {
                cacheKey,
                scope: 'public',
                taskType,
                modelId: cfModelId,
                promptVersion,
                payload: { value: validatedValue, text: out.text },
                ttlSeconds: route.cacheTtlSeconds,
                nowDate: nowFn()
              }).catch(() => {});
            }
            return resultPayload;
          }

          await recordAiUsageLog(db, {
            requestId,
            attemptId,
            endpoint,
            taskType,
            provider: 'cloudflare',
            modelId: cfModelId,
            bucket: cfBudget.bucket,
            status: 'fallback_success',
            switchReason: lastSwitchReason,
            neuronsUsed: actualNeurons,
            estimatedCostUsd: cfBudget.reservedUsd || 0,
            latencyMs: Date.now() - attemptStart,
            budgetVersion: policy.budget_version
          }, nowFn());

          return {
            text: out.text,
            value: out.text,
            toolCalls: out.toolCalls,
            usage: out.usage,
            neuronsUsed: actualNeurons,
            provider: 'cloudflare',
            model: cfModelId,
            bucket: cfBudget.bucket,
            switchReason: lastSwitchReason,
            requestId,
            attemptId,
            cached: false
          };
        } catch (err) {
          const info = classifyProviderError('cloudflare', err, {
            httpStatus: err?.httpStatus || null,
            errorBody: err?.errorBody || null,
            headers: err?.headers || null
          });
          await settleCloudflareReservation(db, {
            attemptId,
            actualNeurons: info.unconfirmedBilling ? estNeurons : 0,
            failedNoCharge: !info.unconfirmedBilling,
            errorCategory: info.code,
            httpStatus: info.httpStatus,
            nowDate: nowFn()
          });
          attemptsTrace.push({ provider: 'cloudflare', model: cfModelId, status: info.category, code: info.code });
          await recordAiUsageLog(db, {
            requestId,
            attemptId,
            endpoint,
            taskType,
            provider: 'cloudflare',
            modelId: cfModelId,
            bucket: cfBudget.bucket,
            status: info.unconfirmedBilling ? 'timeout' : 'failed',
            errorCategory: info.code,
            switchReason: lastSwitchReason,
            httpStatus: info.httpStatus,
            latencyMs: Date.now() - attemptStart,
            budgetVersion: policy.budget_version
          }, nowFn());

          if (info.category === 'content_policy_refusal') {
            throw new AiServiceError({
              code: info.code,
              httpStatus: 422,
              userMessage: '当前内容触发安全策略限制，无法生成结果。',
              taskPreserved: false,
              retryable: false,
              attempts: attemptsTrace
            });
          }
          if (info.category === 'cloudflare_quota' || info.category === 'config_or_auth_error') {
            return preserveTaskAndThrow({
              requestId,
              endpoint,
              taskType,
              role,
              reason: `${lastSwitchReason}+${info.code}`,
              userMessage: info.code === 'model_license_required'
                ? '备用模型需管理员在控制台确认许可，任务已保留，请稍后重试。'
                : '主用与备用 AI 额度或配置均不可用，任务已保留，请稍后重试。',
              payloadSummary,
              attempts: attemptsTrace
            });
          }
          cfIdx++;
        }
      }

      if (lastValidationReasons.length > 0) {
        throw new AiServiceError({
          code: 'ai_incomplete_output',
          httpStatus: 502,
          userMessage: `AI 返回内容未达到教研质量要求（${lastValidationReasons.slice(0, 3).join('；')}），请重试一次。`,
          taskPreserved: false,
          retryable: true,
          reasons: lastValidationReasons,
          attempts: attemptsTrace
        });
      }
    }

    return preserveTaskAndThrow({
      requestId,
      endpoint,
      taskType,
      role,
      reason: lastSwitchReason || 'ai_unavailable',
      userMessage: '当前 AI 服务不可用，任务已保留，请稍后重试。',
      payloadSummary,
      attempts: attemptsTrace
    });
  }

  /**
   * 统一流式输出：
   *  1. 未输出正文前发生故障/限额：允许切换供应商后完整重试；
   *  2. 已向前端输出部分正文后中断：严禁拼接另一模型答案，发出 incomplete 标记并保留待对账挂账。
   */
  async function generateStream(options = {}) {
    const {
      requestId = `sreq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      endpoint = '/api/v1/ai/stream',
      taskType = 'question_solve_complex',
      role = 'student',
      systemPrompt = '',
      messages = null,
      userText = '',
      images = [],
      tools = null,
      completedToolResults = [],
      maxOutputTokens: requestedMaxOutputTokens = 2048,
      temperature,
      jsonMode = false,
      signal = null,
      timeoutMs = null,
      payloadSummary = {}
    } = options;

    const route = getTaskRoute(taskType);
    const maxOutputTokens = route.outputTokenLimit ?? requestedMaxOutputTokens;
    const hasImages = Boolean(images && images.length > 0);
    const hasTools = Boolean(Array.isArray(tools) && tools.length > 0);
    const requestTimeoutMs = Math.max(2000, Number(timeoutMs || route.timeoutMs || 60000));
    const normalized = normalizeMessagesForProvider({
      systemPrompt,
      messages,
      userText,
      images,
      completedToolResults
    });
    const estimatedInputTokens = estimateTokensRough(normalized);
    const encoder = new TextEncoder();
    const accounting = {};

    const stream = new ReadableStream({
      async start(controller) {
        let emittedChars = 0;
        let currentProvider = '';
        let currentModel = '';
        let currentAttemptId = '';
        const emit = obj => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        };

        try {
          const policy = await getOrInitPolicyState(db, env, nowFn());
          const adminCloudflareOnly = policy.routing_mode === 'cloudflare_only';
          let tryCloudflare = adminCloudflareOnly || (route.cloudflareOnly && policy.balance_source !== 'provider_credit') || !env.OPENAI_API_KEY;
          let switchReason = adminCloudflareOnly ? 'admin_forced_cloudflare' : (route.cloudflareOnly && policy.balance_source !== 'provider_credit' ? 'task_cloudflare_only' : '');

          if (policy.routing_mode === 'disabled') {
            const taskId = await savePendingAiTask(db, { requestId, endpoint, taskType, callerRole: role, reason: 'ai_disabled_by_admin', payloadSummary, nowDate: nowFn() });
            emit({ type: 'error', code: 'ai_both_unavailable', taskPreserved: true, taskId, message: 'AI 服务已暂停，任务已保留。' });
            controller.close();
            return;
          }

          if (!tryCloudflare) {
            const plan = buildModelPlan(taskType, policy, env);
            const planItem = plan[0];
            const modelSpec = planItem.spec;
            currentProvider = 'openai';
            currentModel = modelSpec.id;
            currentAttemptId = `${requestId}_${Math.random().toString(36).slice(2, 7)}_s1`;
            const reservedUsd = estimateRequestReservationUsd(modelSpec, { estimatedInputTokens, maxOutputTokens, hasImages });
            const resBudget = await reserveOpenAiBudget(db, env, {
              requestId,
              attemptId: currentAttemptId,
              taskType,
              modelId: modelSpec.id,
              reservedUsd,
              isAstra: planItem.isAstra,
              nowDate: nowFn()
            });

            if (!resBudget.ok) {
              tryCloudflare = true;
              switchReason = resBudget.reason;
            } else {
              const apiKey = String(env.OPENAI_API_KEY || '').trim();
              const baseUrl = String(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
              const headers = { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
              if (env.OPENAI_ORG_ID) headers['OpenAI-Organization'] = String(env.OPENAI_ORG_ID).trim();
              if (env.OPENAI_PROJECT_ID) headers['OpenAI-Project'] = String(env.OPENAI_PROJECT_ID).trim();
              if (baseUrl.includes('gateway.ai.cloudflare.com') && env.CF_AIG_TOKEN) {
                headers['cf-aig-authorization'] = `Bearer ${String(env.CF_AIG_TOKEN).trim()}`;
              }

              const payload = buildOpenAiPayload({
                modelSpec,
                reasoningEffort: planItem.reasoningEffort,
                normalized,
                maxOutputTokens,
                temperature,
                jsonMode,
                tools,
                stream: true
              });

              const sig = combineSignals(signal, requestTimeoutMs);
              const attemptStart = Date.now();
              try {
                const resp = await actualFetch(`${baseUrl}/responses`, {
                  method: 'POST',
                  headers,
                  body: JSON.stringify(payload),
                  signal: sig.signal
                });

                if (!resp.ok) {
                  let errBody = null;
                  const rawText = await resp.text().catch(() => '');
                  try { errBody = JSON.parse(rawText); } catch (_) { errBody = rawText; }
                  const err = new Error(errBody?.error?.message || `OpenAI HTTP ${resp.status}`);
                  err.httpStatus = resp.status;
                  err.errorBody = errBody;
                  err.headers = resp.headers;
                  throw err;
                }

                const reader = resp.body.getReader();
                const decoder = new TextDecoder();
                let buf = '';
                let completedUsage = null, receivedCompletion = false;
                let fullText = '';

                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  buf += decoder.decode(value, { stream: true });
                  const lines = buf.split(/\r?\n/);
                  buf = lines.pop() || '';
                  for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed.startsWith('data:')) continue;
                    const dataStr = trimmed.slice(5).trim();
                    if (!dataStr || dataStr === '[DONE]') continue;
                    let evt;
                    try { evt = JSON.parse(dataStr); } catch (_) { continue; }
                    if (evt.type === 'response.refusal.delta' || evt.type === 'response.refusal.done' ||
                        (evt.type === 'response.incomplete' && evt.response?.incomplete_details?.reason === 'content_filter')) {
                      throw Object.assign(new Error('filtered'), {code:'content_policy_refusal'});
                    }
                    if (evt.type === 'response.output_text.delta' && typeof evt.delta === 'string' && evt.delta.length > 0) {
                      emittedChars += evt.delta.length;
                      fullText += evt.delta;
                      emit({ type: 'delta', text: evt.delta, provider: 'openai', model: modelSpec.id, requestId, attemptId: currentAttemptId });
                    } else if (evt.type === 'response.completed') {
                      receivedCompletion = true;
                      if (!evt.response?.usage) continue;
                      completedUsage = {
                        inputTokens: Number(evt.response.usage.input_tokens || 0),
                        cachedInputTokens: Number(evt.response.usage.input_tokens_details?.cached_tokens || 0),
                        outputTokens: Number(evt.response.usage.output_tokens || 0),
                        reasoningTokens: Number(evt.response.usage.output_tokens_details?.reasoning_tokens || 0)
                      };
                    } else if (evt.type === 'error' || evt.type === 'response.failed') {
                      const errMsg = evt.error?.message || evt.response?.error?.message || 'stream_upstream_failed';
                      throw Object.assign(new Error(errMsg), {
                        httpStatus: 502,
                        errorBody: { error: evt.error || evt.response?.error || { message: errMsg, code: evt.code } }
                      });
                    }
                  }
                }

                if (options.requireComplete && (!receivedCompletion || !emittedChars)) {
                  throw new Error('incomplete_stream');
                }
                const finalUsage = completedUsage || {
                  inputTokens: estimatedInputTokens,
                  cachedInputTokens: 0,
                  outputTokens: Math.max(1, Math.ceil(fullText.length * 0.75)),
                  reasoningTokens: 0
                };
                const actualUsd = estimateOpenAiCostUsd(modelSpec, finalUsage);
                await settleOpenAiReservation(db, { attemptId: currentAttemptId, actualUsd, nowDate: nowFn() });
                await resetOpenAiTransientCounter(db, nowFn(), resBudget.probeUntil);
                await recordAiUsageLog(db, {
                  requestId,
                  attemptId: currentAttemptId,
                  endpoint,
                  taskType,
                  provider: 'openai',
                  modelId: modelSpec.id,
                  bucket: 'openai_site_grant',
                  status: 'success',
                  inputTokens: finalUsage.inputTokens,
                  cachedInputTokens: finalUsage.cachedInputTokens,
                  outputTokens: finalUsage.outputTokens,
                  reasoningTokens: finalUsage.reasoningTokens,
                  estimatedCostUsd: actualUsd,
                  latencyMs: Date.now() - attemptStart,
                  budgetVersion: resBudget.budgetVersion
                }, nowFn());
                Object.assign(accounting, {model:modelSpec.id, estimatedCostUsd:actualUsd});
                emit({ type: 'done', provider: 'openai', model: modelSpec.id, requestId, attemptId: currentAttemptId });
                controller.close();
                return;
              } catch (err) {
                if (sig.isCallerAborted()) {
                  err.name = 'AbortError';
                  err.callerAborted = true;
                }
                const info = classifyProviderError('openai', err, {
                  httpStatus: err?.httpStatus || null,
                  errorBody: err?.errorBody || null,
                  headers: err?.headers || null
                });
                const mustHold = emittedChars > 0 || info.unconfirmedBilling || info.category === 'aborted';
                if (mustHold) {
                  await holdOpenAiUnconfirmed(db, { attemptId: currentAttemptId, errorCategory: info.code, httpStatus: info.httpStatus, nowDate: nowFn() });
                } else {
                  await releaseOpenAiNoCharge(db, { attemptId: currentAttemptId, errorCategory: info.code, httpStatus: info.httpStatus, nowDate: nowFn() });
                }

                if (info.stopOpenAiCycle) {
                  await markOpenAiStopped(db, { status: info.openAiStatus, reason: info.code, configErrorMessage: info.safeAdminMessage, nowDate: nowFn() });
                }

                // 关键规则：若已向前端输出部分正文，严禁拼接另一个模型答案！必须明确标记不完整并结束流
                if (emittedChars > 0) {
                  await recordAiUsageLog(db, {
                    requestId,
                    attemptId: currentAttemptId,
                    endpoint,
                    taskType,
                    provider: currentProvider,
                    modelId: currentModel,
                    bucket: 'openai_site_grant',
                    status: 'incomplete',
                    errorCategory: info.code,
                    estimatedCostUsd: reservedUsd,
                    latencyMs: Date.now() - attemptStart,
                    budgetVersion: resBudget.budgetVersion
                  }, nowFn());
                  emit({
                    type: 'incomplete',
                    incomplete: true,
                    requestId,
                    attemptId: currentAttemptId,
                    provider: currentProvider,
                    model: currentModel,
                    reason: info.code,
                    retryable: true,
                    message: '输出在传输中途中断，本次内容不完整，请发起全新重试（严禁拼接不同模型输出）。'
                  });
                  controller.close();
                  return;
                }

                if (info.stopRequest) {
                  emit({ type: 'error', code: info.code, incomplete: false, retryable: false, message: '请求被取消或触发安全/参数限制。' });
                  controller.close();
                  return;
                }

                // 尚未输出任何正文，允许切换 Cloudflare 完整重试
                tryCloudflare = true;
                switchReason = info.code;
              } finally {
                sig.cleanup();
              }
            }
          }

          if (tryCloudflare && emittedChars === 0) {
            const cfModelId = fallbackModels(route, policy).find(id => {
              const s = CLOUDFLARE_MODELS[id];
              return s && (!hasImages || s.capabilities.vision) && (!hasTools || s.capabilities.tools);
            });
            if (!cfModelId || !env.AI) {
              const taskId = await savePendingAiTask(db, { requestId, endpoint, taskType, callerRole: role, reason: switchReason || 'no_cf_model', payloadSummary, nowDate: nowFn() });
              emit({ type: 'error', code: 'ai_both_unavailable', taskPreserved: true, taskId, message: '主备 AI 均暂不可用，任务已保留。' });
              controller.close();
              return;
            }
            const cfAttemptId = `${requestId}_scf1`;
            const estNeurons = estimateCloudflareNeurons(cfModelId, { inputTokens: estimatedInputTokens, outputTokens: maxOutputTokens, hasImages });
            const cfBudget = await reserveCloudflareBudget(db, env, {
              requestId,
              attemptId: cfAttemptId,
              taskType,
              modelId: cfModelId,
              estimatedNeurons: estNeurons,
              nowDate: nowFn()
            });
            if (!cfBudget.ok) {
              const taskId = await savePendingAiTask(db, { requestId, endpoint, taskType, callerRole: role, reason: `${switchReason}+${cfBudget.reason}`, payloadSummary, nowDate: nowFn() });
              emit({ type: 'error', code: 'ai_both_unavailable', taskPreserved: true, taskId, message: '主备 AI 额度均已用尽，任务已保留。' });
              controller.close();
              return;
            }
            const cfOut = await callCloudflareWorkersAi({
              env,
              cfModelId,
              normalized,
              hasImages,
              hasTools,
              maxOutputTokens,
              outputTokenLimit: route.outputTokenLimit,
              temperature: temperature ?? 0.15,
              tools,
              timeoutMs: requestTimeoutMs,
              signal
            });
            await settleCloudflareReservation(db, { attemptId: cfAttemptId, actualNeurons: estNeurons, nowDate: nowFn() });
            await recordAiUsageLog(db, {
              requestId,
              attemptId: cfAttemptId,
              endpoint,
              taskType,
              provider: 'cloudflare',
              modelId: cfModelId,
              bucket: cfBudget.bucket,
              status: 'fallback_success',
              switchReason,
              neuronsUsed: estNeurons
            }, nowFn());
            Object.assign(accounting, {model:cfModelId, neuronsUsed:estNeurons});
            emittedChars += cfOut.text.length;
            emit({ type: 'delta', text: cfOut.text, provider: 'cloudflare', model: cfModelId, requestId, attemptId: cfAttemptId });
            emit({ type: 'done', provider: 'cloudflare', model: cfModelId, switchReason, requestId, attemptId: cfAttemptId });
            controller.close();
          }
        } catch (err) {
          emit({
            type: emittedChars > 0 ? 'incomplete' : 'error',
            incomplete: emittedChars > 0,
            requestId,
            message: err?.message || 'stream_failed'
          });
          controller.close();
        }
      }
    });

    return { stream, requestId, accounting };
  }

  /**
   * 仅当显式配置了 OPENAI_ADMIN_KEY 时调用官方 Costs 接口核对组织消耗；普通项目 Key 明确提示无账单权限。
   */
  async function reconcileOpenAiCosts({ days = 30 } = {}) {
    if (!env.OPENAI_ADMIN_KEY) {
      return {
        supported: false,
        reason: 'standard_project_key_no_billing_scope',
        message: '未配置 OPENAI_ADMIN_KEY。普通 API Project Key 无权调用 OpenAI /v1/organization/costs 账单接口（系统绝不调用未公开网页接口或要求 Cookie）；当前使用“管理员核对预算 + 本站用量台账 + 保守余量”估算。'
      };
    }
    const baseUrl = String(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    const now = nowFn();
    const startTime = Math.floor((now.getTime() - Math.max(1, days) * 86400 * 1000) / 1000);
    const headers = {
      'Authorization': `Bearer ${String(env.OPENAI_ADMIN_KEY).trim()}`,
      'Content-Type': 'application/json'
    };
    if (env.OPENAI_ORG_ID) headers['OpenAI-Organization'] = String(env.OPENAI_ORG_ID).trim();

    const resp = await actualFetch(`${baseUrl}/organization/costs?start_time=${startTime}&bucket_width=1d`, {
      method: 'GET',
      headers
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      return {
        supported: false,
        httpStatus: resp.status,
        reason: 'costs_api_rejected',
        message: `OpenAI Costs 接口返回 HTTP ${resp.status}：${txt.slice(0, 180)}`
      };
    }
    const data = await resp.json();
    let totalReportedUsd = 0;
    for (const bucket of (data?.data || [])) {
      for (const res of (bucket?.results || [])) {
        totalReportedUsd += Number(res?.amount?.value || 0);
      }
    }
    if (db) {
      const nowIso = now.toISOString();
      await db.prepare(
        `UPDATE ai_policy_state
         SET balance_source = CASE WHEN balance_source='provider_credit' THEN balance_source ELSE 'openai_costs_api_reconciled' END,
             verified_at = ?,
             updated_at = ?
         WHERE id = 'primary'`
      ).bind(nowIso, nowIso).run().catch(() => {});
    }
    return {
      supported: true,
      reconciledAtUtc: now.toISOString(),
      windowDays: days,
      reportedOrgSpendUsd: Number(totalReportedUsd.toFixed(6)),
      note: 'OpenAI Costs 接口仅返回组织已产生费用，不包含赠送额度有效期或剩余赠款总额，请结合后台账单页确认有效期与总额。'
    };
  }

  return {
    isAvailable,
    generate,
    generateStream,
    reconcileOpenAiCosts
  };
}

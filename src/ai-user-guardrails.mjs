import { CF_PAID_USD_PER_1000_NEURONS } from '../ai-config.mjs';

export const USD_TO_CNY_RATE = 7.2;
export const LIGHT_WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8';
export const SOFT_WARN_MAX_OUTPUT_TOKENS = 1200;
export const USER_AI_RATE_LIMIT_PER_MIN = 6;
export const HARD_CAP_MESSAGE = '本月 AI 深度额度已用完，基础刷题、错题复盘与查看解析不受影响。';
export const RATE_LIMIT_MESSAGE = '提问太快，请稍后再试。';

export const DEFAULT_TIER_QUOTAS = Object.freeze({
  free: Object.freeze({
    tierKey: 'free',
    tierLabel: '体验版',
    monthlyAskLimit: 15,
    monthlyVisionLimit: 5,
    monthlyCostLimitCny: 2.0,
    softWarnRatio: 0.70
  }),
  single_subject: Object.freeze({
    tierKey: 'single_subject',
    tierLabel: '单科版',
    monthlyAskLimit: 80,
    monthlyVisionLimit: 30,
    monthlyCostLimitCny: 12.0,
    softWarnRatio: 0.70
  }),
  all_subjects: Object.freeze({
    tierKey: 'all_subjects',
    tierLabel: '全科标准版',
    monthlyAskLimit: 150,
    monthlyVisionLimit: 60,
    monthlyCostLimitCny: 25.0,
    softWarnRatio: 0.70
  }),
  full_sprint: Object.freeze({
    tierKey: 'full_sprint',
    tierLabel: '全脱产冲刺版',
    monthlyAskLimit: 260,
    monthlyVisionLimit: 100,
    monthlyCostLimitCny: 40.0,
    softWarnRatio: 0.70
  })
});

const TIER_KEYS = ['free', 'single_subject', 'all_subjects', 'full_sprint'];
const TIER_RANK = { free: 0, single_subject: 1, all_subjects: 2, full_sprint: 3 };
const ensuredDbs = new WeakSet();
const missingTable = err => /no such table|no such column/i.test(String(err?.message || ''));

function fail(status, code, message, extra = {}) {
  throw Object.assign(new Error(message), { status, code, ...extra });
}

export function currentShanghaiMonth(nowMs = Date.now()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date(nowMs)).slice(0, 7);
}

const GUARDRAIL_DDL = [
  `CREATE TABLE IF NOT EXISTS ai_tier_quota_defaults (
    tier_key TEXT PRIMARY KEY NOT NULL CHECK (tier_key IN ('free', 'single_subject', 'all_subjects', 'full_sprint')),
    tier_label TEXT NOT NULL,
    monthly_ask_limit INTEGER NOT NULL CHECK (monthly_ask_limit >= 0),
    monthly_vision_limit INTEGER NOT NULL CHECK (monthly_vision_limit >= 0),
    monthly_cost_limit_cny REAL NOT NULL CHECK (monthly_cost_limit_cny >= 0),
    soft_warn_ratio REAL NOT NULL DEFAULT 0.70 CHECK (soft_warn_ratio > 0 AND soft_warn_ratio <= 1),
    updated_by TEXT NOT NULL DEFAULT 'system',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS ai_user_quota_overrides (
    user_id TEXT PRIMARY KEY NOT NULL,
    monthly_ask_limit INTEGER CHECK (monthly_ask_limit IS NULL OR monthly_ask_limit >= 0),
    monthly_vision_limit INTEGER CHECK (monthly_vision_limit IS NULL OR monthly_vision_limit >= 0),
    monthly_cost_limit_cny REAL CHECK (monthly_cost_limit_cny IS NULL OR monthly_cost_limit_cny >= 0),
    soft_warn_ratio REAL CHECK (soft_warn_ratio IS NULL OR (soft_warn_ratio > 0 AND soft_warn_ratio <= 1)),
    note TEXT NOT NULL DEFAULT '',
    updated_by TEXT NOT NULL DEFAULT 'admin',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS ai_user_monthly_usage (
    user_id TEXT NOT NULL,
    year_month TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    ask_count INTEGER NOT NULL DEFAULT 0 CHECK (ask_count >= 0),
    vision_count INTEGER NOT NULL DEFAULT 0 CHECK (vision_count >= 0),
    cache_hit_count INTEGER NOT NULL DEFAULT 0 CHECK (cache_hit_count >= 0),
    estimated_cost_usd REAL NOT NULL DEFAULT 0 CHECK (estimated_cost_usd >= 0),
    estimated_cost_cny REAL NOT NULL DEFAULT 0 CHECK (estimated_cost_cny >= 0),
    neurons_used INTEGER NOT NULL DEFAULT 0 CHECK (neurons_used >= 0),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, year_month)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_user_monthly_usage_month ON ai_user_monthly_usage(year_month, estimated_cost_cny DESC)`,
  `CREATE TABLE IF NOT EXISTS ai_node_explain_cache (
    cache_key TEXT PRIMARY KEY NOT NULL,
    stage TEXT NOT NULL,
    subject_key TEXT NOT NULL,
    node_id TEXT NOT NULL DEFAULT '',
    question_key TEXT NOT NULL DEFAULT '',
    mode TEXT NOT NULL DEFAULT 'standard' CHECK (mode IN ('standard', 'simplify')),
    markdown TEXT NOT NULL,
    sections_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(sections_json)),
    model_id TEXT NOT NULL DEFAULT '',
    hit_count INTEGER NOT NULL DEFAULT 0 CHECK (hit_count >= 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_node_explain_cache_node ON ai_node_explain_cache(stage, subject_key, node_id)`,
  `CREATE TABLE IF NOT EXISTS ai_user_rate_windows (
    rate_key TEXT PRIMARY KEY NOT NULL,
    window_minute INTEGER NOT NULL,
    window_count INTEGER NOT NULL DEFAULT 0 CHECK (window_count >= 0),
    last_call_ms INTEGER NOT NULL DEFAULT 0
  )`
];

export async function ensureAiUserGuardrailTables(db) {
  if (!db || ensuredDbs.has(db)) return;
  for (const sql of GUARDRAIL_DDL) {
    await db.prepare(sql).run();
  }
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO ai_tier_quota_defaults
      (tier_key, tier_label, monthly_ask_limit, monthly_vision_limit, monthly_cost_limit_cny, soft_warn_ratio, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, 'system')`
  );
  for (const t of Object.values(DEFAULT_TIER_QUOTAS)) {
    await stmt.bind(t.tierKey, t.tierLabel, t.monthlyAskLimit, t.monthlyVisionLimit, t.monthlyCostLimitCny, t.softWarnRatio).run();
  }
  ensuredDbs.add(db);
}

export async function resolveUserTierKey(db, { userId, role = 'student', trial = false, membershipStatus = '' } = {}) {
  if (role === 'admin' || role === 'teacher') {
    return { tierKey: 'staff', tierLabel: role === 'admin' ? '管理员' : '教师', exempt: true };
  }
  if (trial || !userId || !db) {
    return { tierKey: 'free', tierLabel: DEFAULT_TIER_QUOTAS.free.tierLabel, exempt: false };
  }
  let best = 'free';
  try {
    const { results } = await db.prepare(
      `SELECT COALESCE(s.scope_type, p.scope_type, 'free') AS scope_type
       FROM user_subscriptions s
       LEFT JOIN membership_plans p ON p.plan_id = s.plan_id
       LEFT JOIN users u ON u.id = s.account_id
       WHERE (s.account_id = ?1 OR u.student_id = ?1)
         AND s.revoked_at IS NULL
         AND (s.expires_at IS NULL OR s.expires_at > datetime('now'))`
    ).bind(userId).all();
    for (const row of results || []) {
      const k = row.scope_type;
      if (Object.hasOwn(TIER_RANK, k) && TIER_RANK[k] > TIER_RANK[best]) best = k;
    }
    if (best === 'free') {
      const stu = await db.prepare(
        `SELECT membership_status, membership_plan_name, user_scene FROM users WHERE student_id = ?1 OR id = ?1 LIMIT 1`
      ).bind(userId).first().catch(() => null);
      if (stu?.membership_status === 'active') {
        best = ['art_full', 'full_time', 'senior_full', 'zhongkao_full'].includes(stu.user_scene)
          ? 'full_sprint'
          : (stu.user_scene === 'junior_burst' || stu.user_scene === 'senior_burst' || stu.user_scene === 'weekend_burst')
            ? 'single_subject'
            : 'all_subjects';
      }
    }
  } catch (err) {
    if (!missingTable(err)) throw err;
    if (membershipStatus === 'active') best = 'all_subjects';
  }
  return {
    tierKey: best,
    tierLabel: DEFAULT_TIER_QUOTAS[best]?.tierLabel || '体验版',
    exempt: false
  };
}

function tierRowToQuota(row, tierKey) {
  const fb = DEFAULT_TIER_QUOTAS[tierKey] || DEFAULT_TIER_QUOTAS.free;
  if (!row) return { ...fb };
  return {
    tierKey: row.tier_key || fb.tierKey,
    tierLabel: row.tier_label || fb.tierLabel,
    monthlyAskLimit: Number(row.monthly_ask_limit ?? fb.monthlyAskLimit),
    monthlyVisionLimit: Number(row.monthly_vision_limit ?? fb.monthlyVisionLimit),
    monthlyCostLimitCny: Number(row.monthly_cost_limit_cny ?? fb.monthlyCostLimitCny),
    softWarnRatio: Number(row.soft_warn_ratio ?? fb.softWarnRatio),
    updatedBy: row.updated_by || 'system',
    updatedAt: row.updated_at || null
  };
}

export async function getEffectiveUserQuota(db, userId, { role = 'student', trial = false, membershipStatus = '', yearMonth = currentShanghaiMonth() } = {}) {
  if (!db) return null;
  await ensureAiUserGuardrailTables(db);
  const resolved = await resolveUserTierKey(db, { userId, role, trial, membershipStatus });
  const tierKey = resolved.exempt ? 'full_sprint' : resolved.tierKey;

  const [tierRow, overrideRow, usageRow] = await Promise.all([
    db.prepare('SELECT * FROM ai_tier_quota_defaults WHERE tier_key = ?').bind(tierKey).first(),
    userId ? db.prepare('SELECT * FROM ai_user_quota_overrides WHERE user_id = ?').bind(userId).first() : null,
    userId ? db.prepare('SELECT * FROM ai_user_monthly_usage WHERE user_id = ? AND year_month = ?').bind(userId, yearMonth).first() : null
  ]);

  const tierDefault = tierRowToQuota(tierRow, tierKey);
  const limits = {
    monthlyAskLimit: overrideRow?.monthly_ask_limit != null ? Number(overrideRow.monthly_ask_limit) : tierDefault.monthlyAskLimit,
    monthlyVisionLimit: overrideRow?.monthly_vision_limit != null ? Number(overrideRow.monthly_vision_limit) : tierDefault.monthlyVisionLimit,
    monthlyCostLimitCny: overrideRow?.monthly_cost_limit_cny != null ? Number(overrideRow.monthly_cost_limit_cny) : tierDefault.monthlyCostLimitCny,
    softWarnRatio: overrideRow?.soft_warn_ratio != null ? Number(overrideRow.soft_warn_ratio) : tierDefault.softWarnRatio
  };

  const askCount = Number(usageRow?.ask_count || 0);
  const visionCount = Number(usageRow?.vision_count || 0);
  const cacheHitCount = Number(usageRow?.cache_hit_count || 0);
  const estimatedCostUsd = Number(Number(usageRow?.estimated_cost_usd || 0).toFixed(6));
  const estimatedCostCny = Number(Number(usageRow?.estimated_cost_cny || 0).toFixed(4));
  const neuronsUsed = Number(usageRow?.neurons_used || 0);

  const askRatio = limits.monthlyAskLimit > 0 ? askCount / limits.monthlyAskLimit : (askCount > 0 ? 1 : 0);
  const visionRatio = limits.monthlyVisionLimit > 0 ? visionCount / limits.monthlyVisionLimit : (visionCount > 0 ? 1 : 0);
  const costRatio = limits.monthlyCostLimitCny > 0 ? estimatedCostCny / limits.monthlyCostLimitCny : (estimatedCostCny > 0 ? 1 : 0);

  const askCapped = !resolved.exempt && askCount >= limits.monthlyAskLimit;
  const visionCapped = !resolved.exempt && visionCount >= limits.monthlyVisionLimit;
  const costCapped = !resolved.exempt && estimatedCostCny >= limits.monthlyCostLimitCny;
  const maxRatio = Math.max(askRatio, visionRatio, costRatio);
  const hardCapped = askCapped || visionCapped || costCapped;
  const softWarning = !resolved.exempt && !hardCapped && maxRatio >= limits.softWarnRatio;

  return {
    userId: userId || '',
    yearMonth,
    tierKey: resolved.tierKey,
    tierLabel: resolved.tierLabel,
    exempt: resolved.exempt,
    hasOverride: Boolean(overrideRow),
    overrideNote: overrideRow?.note || '',
    currency: 'CNY',
    usdToCnyRate: USD_TO_CNY_RATE,
    limits,
    tierDefault,
    override: overrideRow ? {
      monthlyAskLimit: overrideRow.monthly_ask_limit != null ? Number(overrideRow.monthly_ask_limit) : null,
      monthlyVisionLimit: overrideRow.monthly_vision_limit != null ? Number(overrideRow.monthly_vision_limit) : null,
      monthlyCostLimitCny: overrideRow.monthly_cost_limit_cny != null ? Number(overrideRow.monthly_cost_limit_cny) : null,
      softWarnRatio: overrideRow.soft_warn_ratio != null ? Number(overrideRow.soft_warn_ratio) : null,
      note: overrideRow.note || '',
      updatedBy: overrideRow.updated_by || 'admin',
      updatedAt: overrideRow.updated_at || null
    } : null,
    usage: {
      askCount,
      visionCount,
      cacheHitCount,
      estimatedCostUsd,
      estimatedCostCny,
      neuronsUsed
    },
    remaining: {
      ask: resolved.exempt ? null : Math.max(0, limits.monthlyAskLimit - askCount),
      vision: resolved.exempt ? null : Math.max(0, limits.monthlyVisionLimit - visionCount),
      costCny: resolved.exempt ? null : Number(Math.max(0, limits.monthlyCostLimitCny - estimatedCostCny).toFixed(4))
    },
    ratios: { askRatio, visionRatio, costRatio, maxRatio },
    softWarning,
    askCapped,
    visionCapped,
    costCapped,
    hardCapped
  };
}

export async function checkUserRateLimit(db, { userId, action = 'ai', nowMs = Date.now(), maxPerMinute = USER_AI_RATE_LIMIT_PER_MIN } = {}) {
  if (!db || !userId) return { count: 0, limited: false };
  await ensureAiUserGuardrailTables(db);
  const windowMinute = Math.floor(nowMs / 60000);
  const rateKey = `${userId}:${action}`;
  const row = await db.prepare(
    `INSERT INTO ai_user_rate_windows (rate_key, window_minute, window_count, last_call_ms)
     VALUES (?, ?, 1, ?)
     ON CONFLICT(rate_key) DO UPDATE SET
       window_count = CASE WHEN window_minute = excluded.window_minute THEN window_count + 1 ELSE 1 END,
       window_minute = excluded.window_minute,
       last_call_ms = excluded.last_call_ms
     RETURNING window_count`
  ).bind(rateKey, windowMinute, nowMs).first();
  const count = Number(row?.window_count || 1);
  if (count > maxPerMinute) {
    fail(429, 'ai_rate_limited', RATE_LIMIT_MESSAGE);
  }
  return { count, limited: false };
}

export async function checkAndGuardUserAi(db, { userId, role = 'student', trial = false, membershipStatus = '', action = 'ask', nowMs = Date.now(), skipRateLimit = false } = {}) {
  if (!db || !userId) {
    return { allowed: true, softWarning: false, maxOutputTokensCap: null, preferLightModel: false, quota: null };
  }
  if (!skipRateLimit && role === 'student') {
    await checkUserRateLimit(db, { userId, action: 'ai', nowMs });
  }
  const quota = await getEffectiveUserQuota(db, userId, { role, trial, membershipStatus, yearMonth: currentShanghaiMonth(nowMs) });
  if (!quota || quota.exempt) {
    return { allowed: true, softWarning: false, maxOutputTokensCap: null, preferLightModel: false, quota };
  }
  const blocked = quota.costCapped || (action === 'vision' ? quota.visionCapped : quota.askCapped);
  if (blocked) {
    fail(429, 'ai_monthly_quota_exceeded', HARD_CAP_MESSAGE, { quota });
  }
  return {
    allowed: true,
    softWarning: quota.softWarning,
    maxOutputTokensCap: quota.softWarning ? SOFT_WARN_MAX_OUTPUT_TOKENS : null,
    preferLightModel: quota.softWarning,
    quota
  };
}

export async function recordUserAiUsage(db, { userId, role = 'student', action = 'ask', neuronsUsed = 0, estimatedCostUsd = null, yearMonth = currentShanghaiMonth() } = {}) {
  if (!db || !userId) return;
  await ensureAiUserGuardrailTables(db);
  const neurons = Math.max(0, Math.round(Number(neuronsUsed) || 0));
  const usd = action === 'cache_hit'
    ? 0
    : estimatedCostUsd != null
      ? Math.max(0, Number(estimatedCostUsd) || 0)
      : (neurons / 1000) * CF_PAID_USD_PER_1000_NEURONS;
  const cny = Number((usd * USD_TO_CNY_RATE).toFixed(6));
  const askInc = action === 'ask' ? 1 : 0;
  const visionInc = action === 'vision' ? 1 : 0;
  const cacheInc = action === 'cache_hit' ? 1 : 0;

  await db.prepare(
    `INSERT INTO ai_user_monthly_usage
      (user_id, year_month, role, ask_count, vision_count, cache_hit_count, estimated_cost_usd, estimated_cost_cny, neurons_used, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, year_month) DO UPDATE SET
       role = excluded.role,
       ask_count = ask_count + excluded.ask_count,
       vision_count = vision_count + excluded.vision_count,
       cache_hit_count = cache_hit_count + excluded.cache_hit_count,
       estimated_cost_usd = ROUND(estimated_cost_usd + excluded.estimated_cost_usd, 6),
       estimated_cost_cny = ROUND(estimated_cost_cny + excluded.estimated_cost_cny, 6),
       neurons_used = neurons_used + excluded.neurons_used,
       updated_at = datetime('now')`
  ).bind(userId, yearMonth, role || 'student', askInc, visionInc, cacheInc, Number(usd.toFixed(6)), cny, neurons).run();
}

export function buildNodeExplainCacheKey({ stage = '', subjectKey = '', nodeId = '', questionId = '', simplify = false, previous = null, hasImage = false, hasFiles = false, studentPrompt = '', nodeTitle = '' } = {}) {
  if (previous || hasImage || hasFiles) return '';
  const targetId = String(nodeId || '').trim();
  const qKey = String(questionId || '').trim();
  if (!targetId && !qKey) return '';
  const prompt = String(studentPrompt || '').trim();
  const cleanTitle = String(nodeTitle || '').trim();
  const defaultPrompt = !prompt || (cleanTitle && prompt === cleanTitle) || /^请讲清[「“"].+?[」”"]的考点与解题方法[。.]?$/.test(prompt);
  if (!defaultPrompt) return '';
  const mode = simplify ? 'simplify' : 'standard';
  const itemKey = targetId ? (qKey ? `${targetId}:${qKey}` : targetId) : `q:${qKey}`;
  return `${stage}|${subjectKey}|${itemKey}|${mode}`;
}

export async function readNodeExplainCache(db, cacheKey) {
  if (!db || !cacheKey) return null;
  await ensureAiUserGuardrailTables(db);
  const row = await db.prepare('SELECT * FROM ai_node_explain_cache WHERE cache_key = ?').bind(cacheKey).first();
  if (!row) return null;
  let sections = [];
  try {
    const parsed = JSON.parse(row.sections_json || '[]');
    if (Array.isArray(parsed)) sections = parsed;
  } catch { sections = []; }
  if (!sections.length) return null;
  await db.prepare(
    "UPDATE ai_node_explain_cache SET hit_count = hit_count + 1, updated_at = datetime('now') WHERE cache_key = ?"
  ).bind(cacheKey).run().catch(() => {});
  return {
    cacheKey: row.cache_key,
    markdown: row.markdown,
    sections,
    modelId: row.model_id || 'cache',
    hitCount: Number(row.hit_count || 0) + 1
  };
}

export async function writeNodeExplainCache(db, { cacheKey, stage, subjectKey, nodeId = '', questionKey = '', simplify = false, markdown = '', sections = [], modelId = '' } = {}) {
  if (!db || !cacheKey || !markdown || !Array.isArray(sections) || !sections.length) return;
  await ensureAiUserGuardrailTables(db);
  const mode = simplify ? 'simplify' : 'standard';
  await db.prepare(
    `INSERT INTO ai_node_explain_cache
      (cache_key, stage, subject_key, node_id, question_key, mode, markdown, sections_json, model_id, hit_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'), datetime('now'))
     ON CONFLICT(cache_key) DO UPDATE SET
       markdown = excluded.markdown,
       sections_json = excluded.sections_json,
       model_id = excluded.model_id,
       updated_at = datetime('now')`
  ).bind(cacheKey, stage || 'senior', subjectKey || 'math', nodeId || '', questionKey || '', mode, markdown, JSON.stringify(sections), modelId || '').run();
}

export async function listAdminTierQuotas(db) {
  await ensureAiUserGuardrailTables(db);
  const { results } = await db.prepare('SELECT * FROM ai_tier_quota_defaults').all();
  const byKey = new Map((results || []).map(r => [r.tier_key, r]));
  return TIER_KEYS.map(key => tierRowToQuota(byKey.get(key), key));
}

function assertPositiveInt(value, max, label) {
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0 || n > max) {
    fail(400, 'invalid_quota_value', `${label} 须为 0 至 ${max} 之间的整数。`);
  }
  return n;
}

function assertCostLimit(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 10000) {
    fail(400, 'invalid_quota_value', '月度估算费用上限须在 0 至 10000 元之间。');
  }
  return Number(n.toFixed(2));
}

function assertSoftRatio(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 1) {
    fail(400, 'invalid_quota_value', '软警戒比例须大于 0 且不超过 1（如 0.70）。');
  }
  return Number(n.toFixed(2));
}

export async function saveAdminTierQuota(db, actorId, body) {
  await ensureAiUserGuardrailTables(db);
  const tierKey = String(body?.tierKey || '').trim();
  if (!TIER_KEYS.includes(tierKey)) fail(400, 'invalid_tier_key', '套餐档位标识无效。');
  const existing = (await listAdminTierQuotas(db)).find(t => t.tierKey === tierKey);
  const askLimit = body.monthlyAskLimit !== undefined ? assertPositiveInt(body.monthlyAskLimit, 100000, '月度讲题次数上限') : existing.monthlyAskLimit;
  const visionLimit = body.monthlyVisionLimit !== undefined ? assertPositiveInt(body.monthlyVisionLimit, 100000, '月度识图次数上限') : existing.monthlyVisionLimit;
  const costLimit = body.monthlyCostLimitCny !== undefined ? assertCostLimit(body.monthlyCostLimitCny) : existing.monthlyCostLimitCny;
  const softRatio = body.softWarnRatio !== undefined ? assertSoftRatio(body.softWarnRatio) : existing.softWarnRatio;
  await db.prepare(
    `UPDATE ai_tier_quota_defaults
     SET monthly_ask_limit = ?, monthly_vision_limit = ?, monthly_cost_limit_cny = ?, soft_warn_ratio = ?, updated_by = ?, updated_at = datetime('now')
     WHERE tier_key = ?`
  ).bind(askLimit, visionLimit, costLimit, softRatio, String(actorId || 'admin'), tierKey).run();
  return listAdminTierQuotas(db);
}

export async function getAdminStudentQuota(db, studentId) {
  const cleanId = String(studentId || '').trim();
  if (!cleanId) fail(400, 'invalid_student_id', '缺少学员编号。');
  return getEffectiveUserQuota(db, cleanId, { role: 'student' });
}

export async function saveAdminStudentQuotaOverride(db, actorId, studentId, body) {
  await ensureAiUserGuardrailTables(db);
  const cleanId = String(studentId || '').trim();
  if (!cleanId) fail(400, 'invalid_student_id', '缺少学员编号。');
  if (body?.reset === true) {
    await db.prepare('DELETE FROM ai_user_quota_overrides WHERE user_id = ?').bind(cleanId).run();
    return getAdminStudentQuota(db, cleanId);
  }
  const askLimit = body?.monthlyAskLimit == null || body?.monthlyAskLimit === ''
    ? null : assertPositiveInt(body.monthlyAskLimit, 100000, '月度讲题次数上限');
  const visionLimit = body?.monthlyVisionLimit == null || body?.monthlyVisionLimit === ''
    ? null : assertPositiveInt(body.monthlyVisionLimit, 100000, '月度识图次数上限');
  const costLimit = body?.monthlyCostLimitCny == null || body?.monthlyCostLimitCny === ''
    ? null : assertCostLimit(body.monthlyCostLimitCny);
  const softRatio = body?.softWarnRatio == null || body?.softWarnRatio === ''
    ? null : assertSoftRatio(body.softWarnRatio);
  const note = String(body?.note || '').trim().slice(0, 200);

  if (askLimit === null && visionLimit === null && costLimit === null && softRatio === null) {
    await db.prepare('DELETE FROM ai_user_quota_overrides WHERE user_id = ?').bind(cleanId).run();
    return getAdminStudentQuota(db, cleanId);
  }
  await db.prepare(
    `INSERT INTO ai_user_quota_overrides
      (user_id, monthly_ask_limit, monthly_vision_limit, monthly_cost_limit_cny, soft_warn_ratio, note, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       monthly_ask_limit = excluded.monthly_ask_limit,
       monthly_vision_limit = excluded.monthly_vision_limit,
       monthly_cost_limit_cny = excluded.monthly_cost_limit_cny,
       soft_warn_ratio = excluded.soft_warn_ratio,
       note = excluded.note,
       updated_by = excluded.updated_by,
       updated_at = datetime('now')`
  ).bind(cleanId, askLimit, visionLimit, costLimit, softRatio, note, String(actorId || 'admin')).run();
  return getAdminStudentQuota(db, cleanId);
}

// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 共享存储（Cloudflare D1 / SQLite）原子预算预留、结算、防篡改缓存、待处理任务与幂等账本

import {
  CF_FREE_DAILY_NEURONS,
  CF_PAID_USD_PER_1000_NEURONS,
  formatShanghaiTime,
  getUtcDateKey
} from './ai-config.mjs';

export const AI_D1_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS ai_policy_state (
    id TEXT PRIMARY KEY,
    routing_mode TEXT NOT NULL DEFAULT 'openai_first',
    budget_version TEXT NOT NULL DEFAULT 'unverified-init',
    balance_source TEXT NOT NULL DEFAULT 'unverified',
    grant_nominal_usd REAL NOT NULL DEFAULT 200.0,
    grant_verified_remaining_usd REAL,
    grant_expires_at TEXT,
    verified_at TEXT,
    site_allocated_budget_usd REAL NOT NULL DEFAULT 0.0,
    site_spent_usd REAL NOT NULL DEFAULT 0.0,
    site_spent_at_verify_usd REAL NOT NULL DEFAULT 0.0,
    site_reserved_usd REAL NOT NULL DEFAULT 0.0,
    site_unconfirmed_usd REAL NOT NULL DEFAULT 0.0,
    other_projects_spend_usd REAL NOT NULL DEFAULT 0.0,
    reserve_buffer_usd REAL NOT NULL DEFAULT 5.0,
    allow_astra INTEGER NOT NULL DEFAULT 0,
    astra_allowed_tasks_json TEXT NOT NULL DEFAULT '[]',
    astra_budget_usd REAL NOT NULL DEFAULT 0.0,
    astra_spent_usd REAL NOT NULL DEFAULT 0.0,
    astra_reserved_usd REAL NOT NULL DEFAULT 0.0,
    openai_status TEXT NOT NULL DEFAULT 'active',
    openai_paused_reason TEXT DEFAULT '',
    openai_cooldown_until TEXT,
    consecutive_transient_errors INTEGER NOT NULL DEFAULT 0,
    last_switch_reason TEXT DEFAULT '',
    last_switch_at TEXT,
    last_config_error TEXT DEFAULT '',
    cf_plan_type TEXT NOT NULL DEFAULT 'free',
    cf_daily_free_neurons INTEGER NOT NULL DEFAULT 10000,
    cf_paid_monthly_budget_usd REAL NOT NULL DEFAULT 0.0,
    cf_paid_spent_usd REAL NOT NULL DEFAULT 0.0,
    cf_paid_reserved_usd REAL NOT NULL DEFAULT 0.0,
    cf_paid_period_utc TEXT NOT NULL DEFAULT '',
    cf_gateway_prepaid_budget_usd REAL NOT NULL DEFAULT 0.0,
    cf_gateway_prepaid_spent_usd REAL NOT NULL DEFAULT 0.0,
    cf_gateway_prepaid_reserved_usd REAL NOT NULL DEFAULT 0.0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS ai_budget_reservations (
    attempt_id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    budget_version TEXT NOT NULL,
    provider TEXT NOT NULL,
    bucket TEXT NOT NULL,
    task_type TEXT NOT NULL,
    model_id TEXT NOT NULL,
    is_astra INTEGER NOT NULL DEFAULT 0,
    reserved_usd REAL NOT NULL DEFAULT 0.0,
    actual_usd REAL,
    reserved_neurons INTEGER NOT NULL DEFAULT 0,
    actual_neurons INTEGER,
    utc_date TEXT DEFAULT '',
    status TEXT NOT NULL,
    error_category TEXT DEFAULT '',
    http_status INTEGER,
    created_at TEXT NOT NULL,
    settled_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_res_req ON ai_budget_reservations(request_id, status)`,
  `CREATE TABLE IF NOT EXISTS ai_cf_daily_usage (
    utc_date TEXT PRIMARY KEY,
    free_neurons_used INTEGER NOT NULL DEFAULT 0,
    free_neurons_reserved INTEGER NOT NULL DEFAULT 0,
    paid_overage_neurons INTEGER NOT NULL DEFAULT 0,
    paid_overage_usd REAL NOT NULL DEFAULT 0.0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ai_usage_logs (
    log_id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    attempt_id TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    task_type TEXT NOT NULL,
    provider TEXT NOT NULL,
    model_id TEXT NOT NULL,
    bucket TEXT NOT NULL,
    status TEXT NOT NULL,
    error_category TEXT DEFAULT '',
    switch_reason TEXT DEFAULT '',
    http_status INTEGER,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    cached_input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    reasoning_tokens INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd REAL NOT NULL DEFAULT 0.0,
    neurons_used INTEGER NOT NULL DEFAULT 0,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    budget_version TEXT DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_logs_created ON ai_usage_logs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_ai_logs_provider_status ON ai_usage_logs(provider, status, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS ai_response_cache (
    cache_key TEXT PRIMARY KEY,
    scope TEXT NOT NULL,
    task_type TEXT NOT NULL,
    model_id TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    response_json TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_cache_exp ON ai_response_cache(expires_at)`,
  `CREATE TABLE IF NOT EXISTS ai_pending_tasks (
    task_id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    task_type TEXT NOT NULL,
    caller_role TEXT NOT NULL DEFAULT 'student',
    reason TEXT NOT NULL,
    payload_summary_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_pending_status ON ai_pending_tasks(status, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS ai_idempotency_keys (
    idem_key TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    status TEXT NOT NULL,
    result_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`
];

const initializedDbs = new WeakSet();

export async function ensureAiTables(db) {
  if (!db || db.aiSchemaReady || initializedDbs.has(db)) return;
  await db.batch(AI_D1_SCHEMA_STATEMENTS.map(sql => db.prepare(sql)));
  // 兼容早期建表补齐列
  await db.prepare('ALTER TABLE ai_policy_state ADD COLUMN site_spent_at_verify_usd REAL NOT NULL DEFAULT 0.0').run().catch(() => {});
  await db.prepare('ALTER TABLE ai_policy_state ADD COLUMN astra_reserved_usd REAL NOT NULL DEFAULT 0.0').run().catch(() => {});
  await db.prepare('ALTER TABLE ai_policy_state ADD COLUMN cf_paid_reserved_usd REAL NOT NULL DEFAULT 0.0').run().catch(() => {});
  await db.prepare('ALTER TABLE ai_policy_state ADD COLUMN cf_paid_period_utc TEXT NOT NULL DEFAULT ""').run().catch(() => {});
  await db.prepare('ALTER TABLE ai_policy_state ADD COLUMN cf_gateway_prepaid_reserved_usd REAL NOT NULL DEFAULT 0.0').run().catch(() => {});
  initializedDbs.add(db);
}

function parseOptionalNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseIsoOrNull(val) {
  if (!val) return null;
  const s = String(val).trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function buildSeedFromEnv(env = {}, nowIso) {
  const routingMode = ['openai_first', 'cloudflare_only', 'disabled'].includes(env.AI_ROUTING_MODE)
    ? env.AI_ROUTING_MODE
    : 'openai_first';
  const siteAllocated = Math.max(0, Number(parseOptionalNumber(env.OPENAI_SITE_BUDGET_USD) ?? 0));
  const grantNominal = Math.max(0, Number(parseOptionalNumber(env.OPENAI_GRANT_NOMINAL_USD) ?? 200));
  const grantVerified = parseOptionalNumber(env.OPENAI_GRANT_VERIFIED_REMAINING_USD);
  const grantExpiresAt = parseIsoOrNull(env.OPENAI_GRANT_EXPIRES_AT);
  const otherProjectsSpend = Math.max(0, Number(parseOptionalNumber(env.OPENAI_OTHER_PROJECTS_SPEND_USD) ?? 0));
  const reserveBuffer = Math.max(0, Number(parseOptionalNumber(env.OPENAI_RESERVE_BUFFER_USD) ?? 5));
  const budgetVersion = String(env.OPENAI_BUDGET_VERSION || '').trim() || (siteAllocated > 0 ? 'env-configured-v1' : 'unverified-init');
  const balanceSource = siteAllocated > 0 || grantVerified !== null ? 'admin_estimated' : 'unverified';
  const allowAstra = String(env.OPENAI_ALLOW_ASTRA || '0') === '1' || env.OPENAI_ALLOW_ASTRA === 'true' ? 1 : 0;
  let astraAllowedTasksJson = '[]';
  if (env.OPENAI_ASTRA_ALLOWED_TASKS) {
    const raw = String(env.OPENAI_ASTRA_ALLOWED_TASKS).trim();
    if (raw.startsWith('[')) {
      astraAllowedTasksJson = raw;
    } else {
      astraAllowedTasksJson = JSON.stringify(raw.split(',').map(s => s.trim()).filter(Boolean));
    }
  }
  const astraBudget = Math.max(0, Number(parseOptionalNumber(env.OPENAI_ASTRA_BUDGET_USD) ?? 0));
  const cfPlanType = env.CF_AI_PLAN_TYPE === 'paid' ? 'paid' : 'free';
  const cfDailyFreeNeurons = Math.max(0, Math.floor(Number(parseOptionalNumber(env.CF_AI_DAILY_FREE_NEURONS) ?? CF_FREE_DAILY_NEURONS)));
  const cfPaidMonthlyBudget = Math.max(0, Number(parseOptionalNumber(env.CF_AI_PAID_MONTHLY_BUDGET_USD) ?? 0));
  const cfGatewayPrepaidBudget = Math.max(0, Number(parseOptionalNumber(env.CF_AI_GATEWAY_PREPAID_BUDGET_USD) ?? 0));
  const verifiedAt = balanceSource === 'admin_estimated' ? nowIso : null;
  const utcMonth = nowIso.slice(0, 7);

  return {
    routingMode,
    budgetVersion,
    balanceSource,
    grantNominal,
    grantVerified,
    grantExpiresAt,
    verifiedAt,
    siteAllocated,
    otherProjectsSpend,
    reserveBuffer,
    allowAstra,
    astraAllowedTasksJson,
    astraBudget,
    cfPlanType,
    cfDailyFreeNeurons,
    cfPaidMonthlyBudget,
    cfGatewayPrepaidBudget,
    utcMonth
  };
}

/**
 * 读取或初始化全局 AI 路由与预算策略（严禁重启或每月 1 日自动重置 OpenAI 累计花费）。
 */
export async function getOrInitPolicyState(db, env = {}, nowDate = new Date()) {
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  if (!db) {
    return {
      id: 'primary',
      noSharedStore: true,
      routing_mode: env.AI_ROUTING_MODE === 'disabled' ? 'disabled' : (env.AI ? 'cloudflare_only' : 'disabled'),
      budget_version: 'no-shared-d1',
      balance_source: 'unverified',
      grant_nominal_usd: 200,
      grant_verified_remaining_usd: null,
      grant_expires_at: null,
      verified_at: null,
      site_allocated_budget_usd: 0,
      site_spent_usd: 0,
      site_spent_at_verify_usd: 0,
      site_reserved_usd: 0,
      site_unconfirmed_usd: 0,
      other_projects_spend_usd: 0,
      reserve_buffer_usd: 5,
      allow_astra: 0,
      astra_allowed_tasks_json: '[]',
      astra_budget_usd: 0,
      astra_spent_usd: 0,
      astra_reserved_usd: 0,
      openai_status: 'budget_exhausted',
      openai_paused_reason: 'missing_shared_d1_store',
      openai_cooldown_until: null,
      consecutive_transient_errors: 0,
      last_switch_reason: 'missing_shared_d1_store',
      last_switch_at: nowIso,
      last_config_error: '',
      cf_plan_type: env.CF_AI_PLAN_TYPE === 'paid' ? 'paid' : 'free',
      cf_daily_free_neurons: CF_FREE_DAILY_NEURONS,
      cf_paid_monthly_budget_usd: 0,
      cf_paid_spent_usd: 0,
      cf_paid_reserved_usd: 0,
      cf_paid_period_utc: nowIso.slice(0, 7),
      cf_gateway_prepaid_budget_usd: 0,
      cf_gateway_prepaid_spent_usd: 0,
      cf_gateway_prepaid_reserved_usd: 0,
      updated_at: nowIso
    };
  }

  await ensureAiTables(db);
  let row = await db.prepare('SELECT * FROM ai_policy_state WHERE id = ?').bind('primary').first();
  if (!row) {
    const seed = buildSeedFromEnv(env, nowIso);
    await db.prepare(
      `INSERT OR IGNORE INTO ai_policy_state (
        id, routing_mode, budget_version, balance_source,
        grant_nominal_usd, grant_verified_remaining_usd, grant_expires_at, verified_at,
        site_allocated_budget_usd, site_spent_usd, site_spent_at_verify_usd, site_reserved_usd, site_unconfirmed_usd,
        other_projects_spend_usd, reserve_buffer_usd,
        allow_astra, astra_allowed_tasks_json, astra_budget_usd, astra_spent_usd, astra_reserved_usd,
        openai_status, openai_paused_reason,
        cf_plan_type, cf_daily_free_neurons, cf_paid_monthly_budget_usd, cf_paid_period_utc, cf_gateway_prepaid_budget_usd,
        updated_at
      ) VALUES ('primary', ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      seed.routingMode,
      seed.budgetVersion,
      seed.balanceSource,
      seed.grantNominal,
      seed.grantVerified,
      seed.grantExpiresAt,
      seed.verifiedAt,
      seed.siteAllocated,
      seed.otherProjectsSpend,
      seed.reserveBuffer,
      seed.allowAstra,
      seed.astraAllowedTasksJson,
      seed.astraBudget,
      seed.siteAllocated > 0 ? 'active' : 'budget_exhausted',
      seed.siteAllocated > 0 ? '' : 'openai_budget_unverified_or_zero',
      seed.cfPlanType,
      seed.cfDailyFreeNeurons,
      seed.cfPaidMonthlyBudget,
      seed.utcMonth,
      seed.cfGatewayPrepaidBudget,
      nowIso
    ).run();
    row = await db.prepare('SELECT * FROM ai_policy_state WHERE id = ?').bind('primary').first();
  } else {
    // 仅当管理员显式在环境变量更新了新 budget_version 且分配了 >0 预算时，才允许受控切换新周期
    const envVersion = String(env.OPENAI_BUDGET_VERSION || '').trim();
    const envSiteBudget = parseOptionalNumber(env.OPENAI_SITE_BUDGET_USD);
    if (
      envVersion &&
      envVersion !== row.budget_version &&
      envSiteBudget !== null &&
      envSiteBudget > 0 &&
      !['admin_manual_override','provider_credit'].includes(row.balance_source)
    ) {
      const seed = buildSeedFromEnv(env, nowIso);
      await db.prepare(
        `UPDATE ai_policy_state
         SET budget_version = ?,
             balance_source = ?,
             grant_nominal_usd = ?,
             grant_verified_remaining_usd = ?,
             grant_expires_at = ?,
             verified_at = ?,
             site_allocated_budget_usd = ?,
             site_spent_usd = 0,
             site_spent_at_verify_usd = 0,
             site_reserved_usd = 0,
             site_unconfirmed_usd = 0,
             other_projects_spend_usd = ?,
             reserve_buffer_usd = ?,
             astra_spent_usd = 0,
             astra_reserved_usd = 0,
             openai_status = 'active',
             openai_paused_reason = '',
             openai_cooldown_until = NULL,
             consecutive_transient_errors = 0,
             last_switch_reason = 'new_budget_version_activated',
             last_switch_at = ?,
             updated_at = ?
         WHERE id = 'primary' AND budget_version = ?`
      ).bind(
        seed.budgetVersion,
        seed.balanceSource,
        seed.grantNominal,
        seed.grantVerified,
        seed.grantExpiresAt,
        nowIso,
        seed.siteAllocated,
        seed.otherProjectsSpend,
        seed.reserveBuffer,
        nowIso,
        nowIso,
        row.budget_version
      ).run();
      row = await db.prepare('SELECT * FROM ai_policy_state WHERE id = ?').bind('primary').first();
    }
  }
  return row;
}

function computeEstimatedRemainingOpenAiUsd(state) {
  const spent = Number(state.site_spent_usd || 0);
  const spentAtVerify = Number(state.site_spent_at_verify_usd || 0);
  const reserved = Number(state.site_reserved_usd || 0);
  const unconfirmed = Number(state.site_unconfirmed_usd || 0);
  const buffer = Number(state.reserve_buffer_usd || 0);
  const siteAllocated = Number(state.site_allocated_budget_usd || 0);
  const siteRemaining = Math.max(0, Number((siteAllocated - spent - reserved - unconfirmed - buffer).toFixed(6)));

  if (state.grant_verified_remaining_usd === null || state.grant_verified_remaining_usd === undefined) {
    return { siteRemaining, orgGrantRemaining: null, effectiveRemaining: siteRemaining };
  }
  const grantBaseline = Number(state.grant_verified_remaining_usd);
  const otherSpend = Number(state.other_projects_spend_usd || 0);
  const deltaSiteSinceVerify = Math.max(0, spent - spentAtVerify) + reserved + unconfirmed;
  const orgGrantRemaining = Math.max(
    0,
    Number((grantBaseline - deltaSiteSinceVerify - otherSpend - buffer).toFixed(6))
  );
  return {
    siteRemaining,
    orgGrantRemaining,
    effectiveRemaining: Math.min(siteRemaining, orgGrantRemaining)
  };
}

/**
 * 原子预留 OpenAI 预算；共享存储 SQL 条件更新防止并发请求超额。
 */
export async function reserveOpenAiBudget(
  db,
  env,
  { requestId, attemptId, taskType, modelId, reservedUsd, isAstra = false, nowDate = new Date() }
) {
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const state = await getOrInitPolicyState(db, env, nowDate);
  if (!db || state.noSharedStore) {
    return { ok: false, reason: 'no_shared_budget_store' };
  }

  if (state.routing_mode === 'cloudflare_only') {
    return { ok: false, reason: 'admin_forced_cloudflare' };
  }
  if (state.routing_mode === 'disabled') {
    return { ok: false, reason: 'ai_disabled_by_admin' };
  }

  if (Number(state.site_allocated_budget_usd || 0) <= 0) {
    return { ok: false, reason: 'openai_budget_unverified_or_zero' };
  }

  // Only the explicitly selected provider-credit policy follows the API's funding decision.
  // Keep all legacy budget checks for manual policies, and never mint a new billing period.
  const providerCredit = state.balance_source === 'provider_credit';
  if (!providerCredit && state.grant_expires_at && nowIso >= state.grant_expires_at) {
    await db.prepare(
      `UPDATE ai_policy_state
       SET openai_status = 'grant_expired',
           openai_paused_reason = 'openai_grant_expired',
           last_switch_reason = 'openai_grant_expired',
           last_switch_at = ?,
           updated_at = ?
       WHERE id = 'primary' AND openai_status != 'grant_expired' AND balance_source <> 'provider_credit'`
    ).bind(nowIso, nowIso).run();
    return { ok: false, reason: 'openai_grant_expired' };
  }

  const hardStoppedStatuses = new Set([
    'budget_exhausted',
    'grant_expired',
    'quota_exhausted',
    'hard_limit_reached',
    'config_error',
    'disabled_by_admin'
  ]);
  const probe = providerCredit && state.openai_status === 'quota_exhausted' &&
    state.openai_cooldown_until && state.openai_cooldown_until <= nowIso;
  if (!probe && hardStoppedStatuses.has(state.openai_status)) {
    return { ok: false, reason: state.openai_paused_reason || state.openai_status };
  }

  if (state.openai_status === 'circuit_open') {
    if (state.openai_cooldown_until && nowIso < state.openai_cooldown_until) {
      return { ok: false, reason: 'openai_circuit_open_cooldown' };
    }
    await db.prepare(
      `UPDATE ai_policy_state
       SET openai_status = 'active',
           openai_paused_reason = '',
           openai_cooldown_until = NULL,
           consecutive_transient_errors = 0,
           updated_at = ?
       WHERE id = 'primary' AND openai_status = 'circuit_open'`
    ).bind(nowIso).run();
  }

  if (isAstra) {
    if (Number(state.allow_astra) !== 1) {
      return { ok: false, reason: 'astra_not_enabled' };
    }
    let allowedTasks = [];
    try {
      allowedTasks = JSON.parse(state.astra_allowed_tasks_json || '[]');
    } catch (_) {
      allowedTasks = [];
    }
    if (!Array.isArray(allowedTasks) || (!allowedTasks.includes(taskType) && !allowedTasks.includes('*'))) {
      return { ok: false, reason: 'astra_task_not_allowed' };
    }
  }

  const safeReserve = Math.max(0.0001, Number(Number(reservedUsd || 0.01).toFixed(6)));
  const astraFlag = isAstra ? 1 : 0;
  // Claim exactly one normal request after cooldown. A failed or lost probe expires on its own.
  const probeUntil = probe ? new Date(Date.parse(nowIso) + 15 * 60000).toISOString() : null;

  const upd = await db.prepare(
    `UPDATE ai_policy_state
     SET site_reserved_usd = ROUND(site_reserved_usd + ?, 6),
         astra_reserved_usd = ROUND(astra_reserved_usd + ?, 6),
         openai_cooldown_until = COALESCE(?, openai_cooldown_until),
         updated_at = ?
     WHERE id = 'primary'
       AND routing_mode = 'openai_first'
       AND ((openai_status = 'active' AND ? IS NULL)
         OR (balance_source = 'provider_credit' AND openai_status = 'quota_exhausted'
             AND ? IS NOT NULL AND openai_cooldown_until <= ?))
       AND budget_version = ? AND balance_source = ?
       AND site_allocated_budget_usd > 0
       AND (balance_source = 'provider_credit' OR (
         (grant_expires_at IS NULL OR grant_expires_at > ?)
       AND (site_spent_usd + site_reserved_usd + site_unconfirmed_usd + reserve_buffer_usd + ?) <= site_allocated_budget_usd
       AND (
         grant_verified_remaining_usd IS NULL
         OR ((CASE WHEN site_spent_usd > site_spent_at_verify_usd THEN site_spent_usd - site_spent_at_verify_usd ELSE 0 END)
             + site_reserved_usd + site_unconfirmed_usd + other_projects_spend_usd + reserve_buffer_usd + ?) <= grant_verified_remaining_usd
       )))
       AND (
         ? = 0
         OR (allow_astra = 1 AND (astra_spent_usd + astra_reserved_usd + ?) <= astra_budget_usd)
       )`
  ).bind(
    safeReserve,
    isAstra ? safeReserve : 0,
    probeUntil, nowIso,
    probeUntil, probeUntil, nowIso,
    state.budget_version, state.balance_source,
    nowIso,
    safeReserve,
    safeReserve,
    astraFlag,
    safeReserve
  ).run();

  if (Number(upd?.meta?.changes || 0) !== 1) {
    const fresh = await db.prepare('SELECT * FROM ai_policy_state WHERE id = ?').bind('primary').first();
    if (fresh) {
      if (isAstra && (Number(fresh.astra_spent_usd || 0) + Number(fresh.astra_reserved_usd || 0) + safeReserve > Number(fresh.astra_budget_usd || 0))) {
        return { ok: false, reason: 'astra_budget_exhausted' };
      }
      if (fresh.balance_source === 'provider_credit') {
        return { ok: false, reason: fresh.openai_paused_reason || 'policy_changed' };
      }
      const rem = computeEstimatedRemainingOpenAiUsd(fresh);
      // 当已花费+未确认+安全余量已无法容纳下一次请求（无在途预留虚占）时，锁定本周期停止探测 OpenAI
      if (Number(fresh.site_reserved_usd || 0) <= 0.000001 && rem.effectiveRemaining < safeReserve) {
        await db.prepare(
          `UPDATE ai_policy_state
           SET openai_status = 'budget_exhausted',
               openai_paused_reason = 'openai_budget_exhausted',
               last_switch_reason = 'openai_budget_exhausted',
               last_switch_at = ?,
               updated_at = ?
           WHERE id = 'primary' AND openai_status = 'active' AND balance_source <> 'provider_credit'`
        ).bind(nowIso, nowIso).run();
      }
    }
    return { ok: false, reason: 'openai_budget_exhausted' };
  }

  await db.prepare(
    `INSERT INTO ai_budget_reservations (
      attempt_id, request_id, budget_version, provider, bucket, task_type, model_id,
      is_astra, reserved_usd, status, created_at
    ) VALUES (?, ?, ?, 'openai', 'openai_site_grant', ?, ?, ?, ?, 'reserved', ?)`
  ).bind(attemptId, requestId, state.budget_version, taskType, modelId, astraFlag, safeReserve, nowIso).run();

  return { ok: true, budgetVersion: state.budget_version, reservedUsd: safeReserve, probeUntil };
}

export async function settleOpenAiReservation(
  db,
  { attemptId, actualUsd, nowDate = new Date() }
) {
  if (!db) return;
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const row = await db.prepare('SELECT * FROM ai_budget_reservations WHERE attempt_id = ?').bind(attemptId).first();
  if (!row || row.status !== 'reserved') return;

  const reserved = Number(row.reserved_usd || 0);
  const actual = Math.max(0, Number(Number(actualUsd || 0).toFixed(6)));
  const isAstra = Number(row.is_astra) === 1;

  await db.prepare(
    `UPDATE ai_policy_state
     SET site_reserved_usd = MAX(0, ROUND(site_reserved_usd - ?, 6)),
         site_spent_usd = ROUND(site_spent_usd + ?, 6),
         astra_reserved_usd = MAX(0, ROUND(astra_reserved_usd - ?, 6)),
         astra_spent_usd = ROUND(astra_spent_usd + ?, 6),
         updated_at = ?
     WHERE id = 'primary'`
  ).bind(reserved, actual, isAstra ? reserved : 0, isAstra ? actual : 0, nowIso).run();

  await db.prepare(
    `UPDATE ai_budget_reservations
     SET status = 'settled', actual_usd = ?, settled_at = ?
     WHERE attempt_id = ? AND status = 'reserved'`
  ).bind(actual, nowIso, attemptId).run();
}

/**
 * 超时、取消或断流时绝不直接按 0 费用释放，保守转为待对账挂账（site_unconfirmed_usd）。
 */
export async function holdOpenAiUnconfirmed(
  db,
  { attemptId, errorCategory = 'timeout', httpStatus = null, nowDate = new Date() }
) {
  if (!db) return;
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const row = await db.prepare('SELECT * FROM ai_budget_reservations WHERE attempt_id = ?').bind(attemptId).first();
  if (!row || row.status !== 'reserved') return;

  const reserved = Number(row.reserved_usd || 0);
  const isAstra = Number(row.is_astra) === 1;

  await db.prepare(
    `UPDATE ai_policy_state
     SET site_reserved_usd = MAX(0, ROUND(site_reserved_usd - ?, 6)),
         site_unconfirmed_usd = ROUND(site_unconfirmed_usd + ?, 6),
         astra_reserved_usd = MAX(0, ROUND(astra_reserved_usd - ?, 6)),
         astra_spent_usd = ROUND(astra_spent_usd + ?, 6),
         updated_at = ?
     WHERE id = 'primary'`
  ).bind(reserved, reserved, isAstra ? reserved : 0, isAstra ? reserved : 0, nowIso).run();

  await db.prepare(
    `UPDATE ai_budget_reservations
     SET status = 'unconfirmed_hold', actual_usd = ?, error_category = ?, http_status = ?, settled_at = ?
     WHERE attempt_id = ? AND status = 'reserved'`
  ).bind(reserved, errorCategory, httpStatus, nowIso, attemptId).run();
}

/**
 * 仅在明确未产生上游推理计费的请求拒绝（如 401/403/404/400/429限流未受理）时释放预留。
 */
export async function releaseOpenAiNoCharge(
  db,
  { attemptId, errorCategory = 'rejected_before_inference', httpStatus = null, nowDate = new Date() }
) {
  if (!db) return;
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const row = await db.prepare('SELECT * FROM ai_budget_reservations WHERE attempt_id = ?').bind(attemptId).first();
  if (!row || row.status !== 'reserved') return;

  const reserved = Number(row.reserved_usd || 0);
  const isAstra = Number(row.is_astra) === 1;

  await db.prepare(
    `UPDATE ai_policy_state
     SET site_reserved_usd = MAX(0, ROUND(site_reserved_usd - ?, 6)),
         astra_reserved_usd = MAX(0, ROUND(astra_reserved_usd - ?, 6)),
         updated_at = ?
     WHERE id = 'primary'`
  ).bind(reserved, isAstra ? reserved : 0, nowIso).run();

  await db.prepare(
    `UPDATE ai_budget_reservations
     SET status = 'failed_no_charge', actual_usd = 0, error_category = ?, http_status = ?, settled_at = ?
     WHERE attempt_id = ? AND status = 'reserved'`
  ).bind(errorCategory, httpStatus, nowIso, attemptId).run();
}

export async function markOpenAiStopped(
  db,
  { status, reason, configErrorMessage = '', nowDate = new Date() }
) {
  if (!db) return;
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  await ensureAiTables(db);
  await db.prepare(
    `UPDATE ai_policy_state
     SET openai_status = ?,
         openai_cooldown_until = CASE WHEN balance_source='provider_credit' AND ?='quota_exhausted' THEN ? ELSE NULL END,
         openai_paused_reason = ?,
         last_switch_reason = ?,
         last_switch_at = ?,
         last_config_error = CASE WHEN ? != '' THEN ? ELSE last_config_error END,
         updated_at = ?
     WHERE id = 'primary'`
  ).bind(status, status, new Date(Date.parse(nowIso) + 15 * 60000).toISOString(), reason, reason, nowIso, configErrorMessage, configErrorMessage, nowIso).run();
}

export async function recordOpenAiTransientFailure(
  db,
  { reason, cooldownSeconds = 60, circuitThreshold = 3, forceOpenCircuit = false, nowDate = new Date() }
) {
  if (!db) return { circuitOpened: false };
  const now = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const nowIso = now.toISOString();
  const cooldownUntil = new Date(now.getTime() + Math.max(5, cooldownSeconds) * 1000).toISOString();
  await ensureAiTables(db);

  await db.prepare(
    `UPDATE ai_policy_state
     SET consecutive_transient_errors = consecutive_transient_errors + 1,
         openai_status = CASE WHEN (? = 1 OR consecutive_transient_errors + 1 >= ?) THEN 'circuit_open' ELSE openai_status END,
         openai_paused_reason = CASE WHEN (? = 1 OR consecutive_transient_errors + 1 >= ?) THEN ? ELSE openai_paused_reason END,
         openai_cooldown_until = CASE WHEN (? = 1 OR consecutive_transient_errors + 1 >= ?) THEN ? ELSE openai_cooldown_until END,
         last_switch_reason = CASE WHEN (? = 1 OR consecutive_transient_errors + 1 >= ?) THEN ? ELSE last_switch_reason END,
         last_switch_at = CASE WHEN (? = 1 OR consecutive_transient_errors + 1 >= ?) THEN ? ELSE last_switch_at END,
         updated_at = ?
     WHERE id = 'primary' AND openai_status IN ('active', 'circuit_open')`
  ).bind(
    forceOpenCircuit ? 1 : 0, circuitThreshold,
    forceOpenCircuit ? 1 : 0, circuitThreshold, reason,
    forceOpenCircuit ? 1 : 0, circuitThreshold, cooldownUntil,
    forceOpenCircuit ? 1 : 0, circuitThreshold, reason,
    forceOpenCircuit ? 1 : 0, circuitThreshold, nowIso,
    nowIso
  ).run();

  const row = await db.prepare('SELECT openai_status, consecutive_transient_errors, openai_cooldown_until FROM ai_policy_state WHERE id = ?').bind('primary').first();
  return {
    circuitOpened: row?.openai_status === 'circuit_open',
    consecutiveErrors: Number(row?.consecutive_transient_errors || 0),
    cooldownUntil: row?.openai_cooldown_until || null
  };
}

export async function resetOpenAiTransientCounter(db, nowDate = new Date(), probeUntil = null) {
  if (!db) return;
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  await db.prepare(
    `UPDATE ai_policy_state
     SET consecutive_transient_errors = 0,
         openai_cooldown_until = NULL,
         openai_paused_reason = '',
         openai_status = 'active',
         last_switch_reason = CASE WHEN openai_status='quota_exhausted' THEN 'openai_credit_restored' ELSE last_switch_reason END,
         last_switch_at = CASE WHEN openai_status='quota_exhausted' THEN ? ELSE last_switch_at END,
         updated_at = ?
     WHERE id = 'primary' AND (openai_status IN ('active','circuit_open')
       OR (balance_source='provider_credit' AND openai_status='quota_exhausted' AND openai_cooldown_until=?))`
  ).bind(nowIso, nowIso, probeUntil).run();
}

/**
 * Cloudflare 三桶独立配额原子预留：
 *  1. cf_workers_free_neurons (每日 00:00 UTC 重置)
 *  2. cf_workers_paid_overage (Paid 套餐超额美元上限保护，严禁无限制超额)
 *  3. cf_ai_gateway_prepaid (AI Gateway 预付美元额度，与 Workers AI 分开核算)
 */
export async function reserveCloudflareBudget(
  db,
  env,
  { requestId, attemptId, taskType, modelId, estimatedNeurons = 150, useGatewayPrepaid = false, estimatedUsd = 0, nowDate = new Date() }
) {
  const now = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const nowIso = now.toISOString();
  const utcDate = getUtcDateKey(now);
  const utcMonth = utcDate.slice(0, 7);

  if (!db) {
    return { ok: false, reason: 'no_shared_budget_store' };
  }

  const state = await getOrInitPolicyState(db, env, now);
  if (state.routing_mode === 'disabled') {
    return { ok: false, reason: 'ai_disabled_by_admin' };
  }

  if (useGatewayPrepaid) {
    const safeUsd = Math.max(0.0001, Number(Number(estimatedUsd || 0.005).toFixed(6)));
    const gwUpd = await db.prepare(
      `UPDATE ai_policy_state
       SET cf_gateway_prepaid_reserved_usd = ROUND(cf_gateway_prepaid_reserved_usd + ?, 6),
           updated_at = ?
       WHERE id = 'primary'
         AND cf_gateway_prepaid_budget_usd > 0
         AND (cf_gateway_prepaid_spent_usd + cf_gateway_prepaid_reserved_usd + ?) <= cf_gateway_prepaid_budget_usd`
    ).bind(safeUsd, nowIso, safeUsd).run();
    if (Number(gwUpd?.meta?.changes || 0) !== 1) {
      return { ok: false, reason: 'cf_gateway_prepaid_exhausted' };
    }
    await db.prepare(
      `INSERT INTO ai_budget_reservations (
        attempt_id, request_id, budget_version, provider, bucket, task_type, model_id,
        reserved_usd, utc_date, status, created_at
      ) VALUES (?, ?, ?, 'cloudflare', 'cf_ai_gateway_prepaid', ?, ?, ?, ?, 'reserved', ?)`
    ).bind(attemptId, requestId, state.budget_version, taskType, modelId, safeUsd, utcDate, nowIso).run();
    return { ok: true, bucket: 'cf_ai_gateway_prepaid', reservedUsd: safeUsd, reservedNeurons: 0, utcDate };
  }

  // 若跨入新的 UTC 月份，刷新 Workers Paid 月度超额计数器
  if (state.cf_paid_period_utc !== utcMonth) {
    await db.prepare(
      `UPDATE ai_policy_state
       SET cf_paid_period_utc = ?, cf_paid_spent_usd = 0, cf_paid_reserved_usd = 0, updated_at = ?
       WHERE id = 'primary' AND cf_paid_period_utc != ?`
    ).bind(utcMonth, nowIso, utcMonth).run();
  }

  await db.prepare(
    `INSERT OR IGNORE INTO ai_cf_daily_usage (utc_date, free_neurons_used, free_neurons_reserved, paid_overage_neurons, paid_overage_usd, updated_at)
     VALUES (?, 0, 0, 0, 0, ?)`
  ).bind(utcDate, nowIso).run();

  const neurons = Math.max(1, Math.ceil(Number(estimatedNeurons || 150)));
  const dailyFreeLimit = Math.max(0, Number(state.cf_daily_free_neurons ?? CF_FREE_DAILY_NEURONS));

  const freeUpd = await db.prepare(
    `UPDATE ai_cf_daily_usage
     SET free_neurons_reserved = free_neurons_reserved + ?,
         updated_at = ?
     WHERE utc_date = ?
       AND (free_neurons_used + free_neurons_reserved + ?) <= ?`
  ).bind(neurons, nowIso, utcDate, neurons, dailyFreeLimit).run();

  if (Number(freeUpd?.meta?.changes || 0) === 1) {
    await db.prepare(
      `INSERT INTO ai_budget_reservations (
        attempt_id, request_id, budget_version, provider, bucket, task_type, model_id,
        reserved_neurons, utc_date, status, created_at
      ) VALUES (?, ?, ?, 'cloudflare', 'cf_workers_free_neurons', ?, ?, ?, ?, 'reserved', ?)`
    ).bind(attemptId, requestId, state.budget_version, taskType, modelId, neurons, utcDate, nowIso).run();
    return { ok: true, bucket: 'cf_workers_free_neurons', reservedNeurons: neurons, reservedUsd: 0, utcDate };
  }

  // 免费每日 Neurons 用满后，只有付费套餐且存在明确分配的 Paid 超额预算时才可走付费桶
  if (state.cf_plan_type !== 'paid') {
    return { ok: false, reason: 'cf_daily_free_neurons_exhausted' };
  }
  const estOverageUsd = Math.max(0.00001, Number(((neurons / 1000) * CF_PAID_USD_PER_1000_NEURONS).toFixed(6)));
  const paidUpd = await db.prepare(
    `UPDATE ai_policy_state
     SET cf_paid_reserved_usd = ROUND(cf_paid_reserved_usd + ?, 6),
         updated_at = ?
     WHERE id = 'primary'
       AND cf_plan_type = 'paid'
       AND cf_paid_monthly_budget_usd > 0
       AND (cf_paid_spent_usd + cf_paid_reserved_usd + ?) <= cf_paid_monthly_budget_usd`
  ).bind(estOverageUsd, nowIso, estOverageUsd).run();

  if (Number(paidUpd?.meta?.changes || 0) !== 1) {
    return { ok: false, reason: 'cf_paid_budget_exhausted' };
  }

  await db.prepare(
    `INSERT INTO ai_budget_reservations (
      attempt_id, request_id, budget_version, provider, bucket, task_type, model_id,
      reserved_usd, reserved_neurons, utc_date, status, created_at
    ) VALUES (?, ?, ?, 'cloudflare', 'cf_workers_paid_overage', ?, ?, ?, ?, ?, 'reserved', ?)`
  ).bind(attemptId, requestId, state.budget_version, taskType, modelId, estOverageUsd, neurons, utcDate, nowIso).run();

  return { ok: true, bucket: 'cf_workers_paid_overage', reservedNeurons: neurons, reservedUsd: estOverageUsd, utcDate };
}

export async function settleCloudflareReservation(
  db,
  { attemptId, actualNeurons = null, actualUsd = null, failedNoCharge = false, errorCategory = '', httpStatus = null, nowDate = new Date() }
) {
  if (!db) return;
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const row = await db.prepare('SELECT * FROM ai_budget_reservations WHERE attempt_id = ?').bind(attemptId).first();
  if (!row || row.status !== 'reserved') return;

  const bucket = row.bucket;
  const utcDate = row.utc_date || getUtcDateKey(nowDate);
  const resNeurons = Number(row.reserved_neurons || 0);
  const resUsd = Number(row.reserved_usd || 0);
  const finalNeurons = failedNoCharge ? 0 : Math.max(0, Number(actualNeurons ?? resNeurons));

  if (bucket === 'cf_workers_free_neurons') {
    await db.prepare(
      `UPDATE ai_cf_daily_usage
       SET free_neurons_reserved = MAX(0, free_neurons_reserved - ?),
           free_neurons_used = free_neurons_used + ?,
           updated_at = ?
       WHERE utc_date = ?`
    ).bind(resNeurons, finalNeurons, nowIso, utcDate).run();
  } else if (bucket === 'cf_workers_paid_overage') {
    const finalUsd = failedNoCharge
      ? 0
      : Math.max(0, Number(actualUsd ?? ((finalNeurons / 1000) * CF_PAID_USD_PER_1000_NEURONS)));
    await db.prepare(
      `UPDATE ai_policy_state
       SET cf_paid_reserved_usd = MAX(0, ROUND(cf_paid_reserved_usd - ?, 6)),
           cf_paid_spent_usd = ROUND(cf_paid_spent_usd + ?, 6),
           updated_at = ?
       WHERE id = 'primary'`
    ).bind(resUsd, finalUsd, nowIso).run();
    if (finalNeurons > 0) {
      await db.prepare(
        `UPDATE ai_cf_daily_usage
         SET paid_overage_neurons = paid_overage_neurons + ?,
             paid_overage_usd = ROUND(paid_overage_usd + ?, 6),
             updated_at = ?
         WHERE utc_date = ?`
      ).bind(finalNeurons, finalUsd, nowIso, utcDate).run();
    }
  } else if (bucket === 'cf_ai_gateway_prepaid') {
    const finalUsd = failedNoCharge ? 0 : Math.max(0, Number(actualUsd ?? resUsd));
    await db.prepare(
      `UPDATE ai_policy_state
       SET cf_gateway_prepaid_reserved_usd = MAX(0, ROUND(cf_gateway_prepaid_reserved_usd - ?, 6)),
           cf_gateway_prepaid_spent_usd = ROUND(cf_gateway_prepaid_spent_usd + ?, 6),
           updated_at = ?
       WHERE id = 'primary'`
    ).bind(resUsd, finalUsd, nowIso).run();
  }

  await db.prepare(
    `UPDATE ai_budget_reservations
     SET status = ?, actual_neurons = ?, actual_usd = ?, error_category = ?, http_status = ?, settled_at = ?
     WHERE attempt_id = ? AND status = 'reserved'`
  ).bind(
    failedNoCharge ? 'failed_no_charge' : 'settled',
    finalNeurons,
    failedNoCharge ? 0 : Number(actualUsd ?? resUsd),
    errorCategory,
    httpStatus,
    nowIso,
    attemptId
  ).run();
}

export async function computeCacheKey({ scope, taskType, model, promptVersion = 'v1', input }) {
  const canonical = JSON.stringify({ scope, taskType, model, promptVersion, input });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function getCachedAiResponse(db, cacheKey, nowDate = new Date()) {
  if (!db || !cacheKey) return null;
  await ensureAiTables(db);
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const row = await db.prepare(
    `SELECT response_json, model_id, prompt_version, expires_at
     FROM ai_response_cache
     WHERE cache_key = ? AND expires_at > ? LIMIT 1`
  ).bind(cacheKey, nowIso).first();
  if (!row) return null;
  try {
    return {
      payload: JSON.parse(row.response_json),
      modelId: row.model_id,
      promptVersion: row.prompt_version
    };
  } catch (_) {
    return null;
  }
}

export async function setCachedAiResponse(
  db,
  { cacheKey, scope, taskType, modelId, promptVersion = 'v1', payload, ttlSeconds = 86400, nowDate = new Date() }
) {
  if (!db || !cacheKey || scope !== 'public') return;
  await ensureAiTables(db);
  const now = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const nowIso = now.toISOString();
  const expIso = new Date(now.getTime() + Math.max(60, Number(ttlSeconds || 86400)) * 1000).toISOString();
  await db.prepare(
    `INSERT INTO ai_response_cache (cache_key, scope, task_type, model_id, prompt_version, response_json, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       response_json = excluded.response_json,
       expires_at = excluded.expires_at,
       model_id = excluded.model_id`
  ).bind(cacheKey, scope, taskType, modelId, promptVersion, JSON.stringify(payload), expIso, nowIso).run();
}

export async function savePendingAiTask(
  db,
  { requestId, endpoint, taskType, callerRole = 'student', reason, payloadSummary = {}, nowDate = new Date() }
) {
  const taskId = `aitask_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  if (!db) return taskId;
  await ensureAiTables(db);
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  // 仅保存脱敏摘要元数据，不记录完整学生文本或私密图片
  const safeSummary = {};
  if (payloadSummary && typeof payloadSummary === 'object') {
    for (const [k, v] of Object.entries(payloadSummary)) {
      if (/image|dataUrl|base64|secret|key|token|password|code/i.test(k)) continue;
      safeSummary[k] = typeof v === 'string' ? v.slice(0, 120) : v;
    }
  }
  await db.prepare(
    `INSERT INTO ai_pending_tasks (task_id, request_id, endpoint, task_type, caller_role, reason, payload_summary_json, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
  ).bind(taskId, requestId, endpoint, taskType, callerRole, String(reason || 'ai_unavailable'), JSON.stringify(safeSummary), nowIso, nowIso).run();
  return taskId;
}

export async function recordAiUsageLog(db, entry, nowDate = new Date()) {
  if (!db) return;
  try {
    await ensureAiTables(db);
    const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
    const logId = `ailog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    await db.prepare(
      `INSERT INTO ai_usage_logs (
        log_id, request_id, attempt_id, endpoint, task_type, provider, model_id, bucket,
        status, error_category, switch_reason, http_status,
        input_tokens, cached_input_tokens, output_tokens, reasoning_tokens,
        estimated_cost_usd, neurons_used, latency_ms, budget_version, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      logId,
      String(entry.requestId || ''),
      String(entry.attemptId || ''),
      String(entry.endpoint || ''),
      String(entry.taskType || ''),
      String(entry.provider || ''),
      String(entry.modelId || ''),
      String(entry.bucket || ''),
      String(entry.status || 'success'),
      String(entry.errorCategory || ''),
      String(entry.switchReason || ''),
      entry.httpStatus ?? null,
      Math.max(0, Math.floor(Number(entry.inputTokens || 0))),
      Math.max(0, Math.floor(Number(entry.cachedInputTokens || 0))),
      Math.max(0, Math.floor(Number(entry.outputTokens || 0))),
      Math.max(0, Math.floor(Number(entry.reasoningTokens || 0))),
      Number(Number(entry.estimatedCostUsd || 0).toFixed(6)),
      Math.max(0, Math.floor(Number(entry.neuronsUsed || 0))),
      Math.max(0, Math.floor(Number(entry.latencyMs || 0))),
      String(entry.budgetVersion || ''),
      nowIso
    ).run();
  } catch (_) {
    // 日志写入异常不反向破坏业务主响应
  }
}

/**
 * 业务写操作幂等保障：重试/切换供应商可产生多次模型调用，但同一 idempotencyKey 的业务落库只提交一次。
 */
export async function runIdempotentOperation(db, { idempotencyKey, requestId = '', endpoint = '', fn, nowDate = new Date() }) {
  if (!db || !idempotencyKey) {
    const result = await fn();
    return { executed: true, duplicate: false, result };
  }
  await ensureAiTables(db);
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const ins = await db.prepare(
    `INSERT OR IGNORE INTO ai_idempotency_keys (idem_key, request_id, endpoint, status, created_at, updated_at)
     VALUES (?, ?, ?, 'in_progress', ?, ?)`
  ).bind(idempotencyKey, requestId, endpoint, nowIso, nowIso).run();

  if (Number(ins?.meta?.changes || 0) === 1) {
    try {
      const result = await fn();
      await db.prepare(
        `UPDATE ai_idempotency_keys
         SET status = 'completed', result_json = ?, updated_at = ?
         WHERE idem_key = ?`
      ).bind(JSON.stringify(result ?? null), nowIso, idempotencyKey).run();
      return { executed: true, duplicate: false, result };
    } catch (err) {
      await db.prepare(`DELETE FROM ai_idempotency_keys WHERE idem_key = ? AND status = 'in_progress'`).bind(idempotencyKey).run().catch(() => {});
      throw err;
    }
  }

  const existing = await db.prepare('SELECT status, result_json FROM ai_idempotency_keys WHERE idem_key = ?').bind(idempotencyKey).first();
  if (existing?.status === 'completed') {
    let parsed = null;
    try { parsed = JSON.parse(existing.result_json || 'null'); } catch (_) {}
    return { executed: false, duplicate: true, result: parsed };
  }
  return { executed: false, duplicate: true, inProgress: true, result: null };
}

export async function getAdminAiStatus(db, env = {}, nowDate = new Date()) {
  const now = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const utcDate = getUtcDateKey(now);
  const state = await getOrInitPolicyState(db, env, now);
  const rem = computeEstimatedRemainingOpenAiUsd(state);

  let cfDaily = { utc_date: utcDate, free_neurons_used: 0, free_neurons_reserved: 0, paid_overage_neurons: 0, paid_overage_usd: 0 };
  let summary = { totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0, totalCachedTokens: 0, totalReasoningTokens: 0, totalEstimatedCostUsd: 0, totalNeuronsUsed: 0, errorCount: 0, cacheHitCount: 0 };
  let byProviderModel = [];
  let recentSwitches = [];
  let pendingTaskCount = 0;

  if (db) {
    const cfRow = await db.prepare('SELECT * FROM ai_cf_daily_usage WHERE utc_date = ?').bind(utcDate).first().catch(() => null);
    if (cfRow) cfDaily = cfRow;

    const sumRow = await db.prepare(
      `SELECT COUNT(*) AS total_requests,
              COALESCE(SUM(input_tokens), 0) AS total_input_tokens,
              COALESCE(SUM(output_tokens), 0) AS total_output_tokens,
              COALESCE(SUM(cached_input_tokens), 0) AS total_cached_tokens,
              COALESCE(SUM(reasoning_tokens), 0) AS total_reasoning_tokens,
              COALESCE(SUM(estimated_cost_usd), 0) AS total_cost_usd,
              COALESCE(SUM(neurons_used), 0) AS total_neurons,
              SUM(CASE WHEN status IN ('failed', 'timeout', 'aborted', 'incomplete') THEN 1 ELSE 0 END) AS error_count,
              SUM(CASE WHEN status = 'cache_hit' THEN 1 ELSE 0 END) AS cache_hit_count
       FROM ai_usage_logs`
    ).first().catch(() => null);

    if (sumRow) {
      summary = {
        totalRequests: Number(sumRow.total_requests || 0),
        totalInputTokens: Number(sumRow.total_input_tokens || 0),
        totalOutputTokens: Number(sumRow.total_output_tokens || 0),
        totalCachedTokens: Number(sumRow.total_cached_tokens || 0),
        totalReasoningTokens: Number(sumRow.total_reasoning_tokens || 0),
        totalEstimatedCostUsd: Number(Number(sumRow.total_cost_usd || 0).toFixed(6)),
        totalNeuronsUsed: Number(sumRow.total_neurons || 0),
        errorCount: Number(sumRow.error_count || 0),
        cacheHitCount: Number(sumRow.cache_hit_count || 0)
      };
    }

    const pmRes = await db.prepare(
      `SELECT provider, model_id,
              COUNT(*) AS requests,
              COALESCE(SUM(input_tokens), 0) AS input_tokens,
              COALESCE(SUM(output_tokens), 0) AS output_tokens,
              COALESCE(SUM(estimated_cost_usd), 0) AS estimated_cost_usd,
              COALESCE(SUM(neurons_used), 0) AS neurons_used,
              SUM(CASE WHEN status IN ('failed', 'timeout', 'aborted', 'incomplete') THEN 1 ELSE 0 END) AS errors
       FROM ai_usage_logs
       GROUP BY provider, model_id
       ORDER BY requests DESC`
    ).all().catch(() => ({ results: [] }));
    byProviderModel = pmRes?.results || [];

    const swRes = await db.prepare(
      `SELECT request_id, endpoint, task_type, provider, model_id, switch_reason, error_category, created_at
       FROM ai_usage_logs
       WHERE switch_reason != '' OR error_category != ''
       ORDER BY created_at DESC LIMIT 12`
    ).all().catch(() => ({ results: [] }));
    recentSwitches = (swRes?.results || []).map(r => ({
      ...r,
      createdAtShanghai: formatShanghaiTime(r.created_at)
    }));

    const pendRow = await db.prepare("SELECT COUNT(*) AS cnt FROM ai_pending_tasks WHERE status = 'pending'").first().catch(() => ({ cnt: 0 }));
    pendingTaskCount = Number(pendRow?.cnt || 0);
  }

  let astraAllowedTasks = [];
  try {
    astraAllowedTasks = JSON.parse(state.astra_allowed_tasks_json || '[]');
  } catch (_) {}

  const dailyFreeLimit = Number(state.cf_daily_free_neurons ?? CF_FREE_DAILY_NEURONS);
  const dailyFreeUsed = Number(cfDaily.free_neurons_used || 0);
  const dailyFreeReserved = Number(cfDaily.free_neurons_reserved || 0);
  const dailyFreeRemaining = Math.max(0, dailyFreeLimit - dailyFreeUsed - dailyFreeReserved);

  const activeProvider =
    state.routing_mode === 'disabled'
      ? 'disabled'
      : (state.routing_mode === 'cloudflare_only' || state.openai_status !== 'active' || !env.OPENAI_API_KEY || Number(state.site_allocated_budget_usd || 0) <= 0
        ? (env.AI ? 'cloudflare' : 'unavailable')
        : 'openai');

  return {
    routingMode: state.routing_mode,
    activeProvider,
    budgetVersion: state.budget_version,
    balanceSource: state.balance_source,
    followsProviderCredit: state.balance_source === 'provider_credit',
    balanceIsEstimate: state.balance_source !== 'openai_costs_api_reconciled',
    openAiKeyConfigured: Boolean(env.OPENAI_API_KEY),
    openAiAdminKeyConfigured: Boolean(env.OPENAI_ADMIN_KEY),
    openAiOrgConfigured: Boolean(env.OPENAI_ORG_ID),
    openAiProjectConfigured: Boolean(env.OPENAI_PROJECT_ID),
    cloudflareAiBound: Boolean(env.AI),
    openAi: {
      status: state.openai_status,
      pausedReason: state.openai_paused_reason || '',
      cooldownUntilUtc: state.openai_cooldown_until || null,
      cooldownUntilShanghai: formatShanghaiTime(state.openai_cooldown_until),
      grantNominalUsd: Number(state.grant_nominal_usd || 200),
      grantVerifiedRemainingUsd: state.grant_verified_remaining_usd === null ? null : Number(state.grant_verified_remaining_usd),
      grantExpiresAtUtc: state.grant_expires_at || null,
      grantExpiresAtShanghai: formatShanghaiTime(state.grant_expires_at),
      verifiedAtUtc: state.verified_at || null,
      verifiedAtShanghai: formatShanghaiTime(state.verified_at),
      siteAllocatedBudgetUsd: Number(state.site_allocated_budget_usd || 0),
      siteSpentUsd: Number(state.site_spent_usd || 0),
      siteReservedUsd: Number(state.site_reserved_usd || 0),
      siteUnconfirmedUsd: Number(state.site_unconfirmed_usd || 0),
      otherProjectsSpendUsd: Number(state.other_projects_spend_usd || 0),
      reserveBufferUsd: Number(state.reserve_buffer_usd || 0),
      estimatedSiteRemainingUsd: rem.siteRemaining,
      estimatedOrgGrantRemainingUsd: rem.orgGrantRemaining,
      estimatedEffectiveRemainingUsd: state.balance_source === 'provider_credit' ? null : rem.effectiveRemaining,
      lastSwitchReason: state.last_switch_reason || '',
      lastSwitchAtUtc: state.last_switch_at || null,
      lastSwitchAtShanghai: formatShanghaiTime(state.last_switch_at),
      lastConfigError: state.last_config_error || '',
      consecutiveTransientErrors: Number(state.consecutive_transient_errors || 0),
      astra: {
        enabled: Number(state.allow_astra) === 1,
        allowedTasks: astraAllowedTasks,
        budgetUsd: Number(state.astra_budget_usd || 0),
        spentUsd: Number(state.astra_spent_usd || 0),
        reservedUsd: Number(state.astra_reserved_usd || 0)
      }
    },
    cloudflare: {
      planType: state.cf_plan_type || 'free',
      utcDate,
      nextFreeResetUtc: `${getUtcDateKey(new Date(now.getTime() + 86400000))}T00:00:00.000Z`,
      nextFreeResetShanghai: formatShanghaiTime(`${getUtcDateKey(new Date(now.getTime() + 86400000))}T00:00:00.000Z`),
      freeDailyNeuronsLimit: dailyFreeLimit,
      freeDailyNeuronsUsed: dailyFreeUsed,
      freeDailyNeuronsReserved: dailyFreeReserved,
      freeDailyNeuronsRemaining: dailyFreeRemaining,
      paidMonthlyBudgetUsd: Number(state.cf_paid_monthly_budget_usd || 0),
      paidPeriodUtc: state.cf_paid_period_utc || utcDate.slice(0, 7),
      paidSpentUsd: Number(state.cf_paid_spent_usd || 0),
      paidReservedUsd: Number(state.cf_paid_reserved_usd || 0),
      paidOverageNeuronsToday: Number(cfDaily.paid_overage_neurons || 0),
      gatewayPrepaidBudgetUsd: Number(state.cf_gateway_prepaid_budget_usd || 0),
      gatewayPrepaidSpentUsd: Number(state.cf_gateway_prepaid_spent_usd || 0),
      gatewayPrepaidReservedUsd: Number(state.cf_gateway_prepaid_reserved_usd || 0)
    },
    usage: summary,
    byProviderModel,
    recentSwitches,
    pendingTaskCount,
    checkedAtUtc: now.toISOString(),
    checkedAtShanghai: formatShanghaiTime(now)
  };
}

/**
 * 管理员更新预算、核对新赠款、切换回滚开关或核销挂账费用。
 */
export async function updateAdminAiConfig(db, env, updates = {}, nowDate = new Date()) {
  if (!db) throw Object.assign(new Error('d1_not_configured'), { status: 503 });
  const nowIso = (nowDate instanceof Date ? nowDate : new Date(nowDate)).toISOString();
  const current = await getOrInitPolicyState(db, env, nowDate);

  const routingMode = updates.routingMode !== undefined
    ? (['openai_first', 'cloudflare_only', 'disabled'].includes(updates.routingMode) ? updates.routingMode : current.routing_mode)
    : current.routing_mode;

  const newVersion = updates.budgetVersion !== undefined ? String(updates.budgetVersion).trim().slice(0, 64) : current.budget_version;
  const versionChanged = Boolean(newVersion && newVersion !== current.budget_version);

  const siteAllocated = updates.siteAllocatedBudgetUsd !== undefined
    ? Math.max(0, Number(updates.siteAllocatedBudgetUsd))
    : Number(current.site_allocated_budget_usd || 0);
  const grantNominal = updates.grantNominalUsd !== undefined
    ? Math.max(0, Number(updates.grantNominalUsd))
    : Number(current.grant_nominal_usd || 200);
  const grantVerifiedProvided = updates.grantVerifiedRemainingUsd !== undefined;
  const grantVerified = grantVerifiedProvided
    ? parseOptionalNumber(updates.grantVerifiedRemainingUsd)
    : (current.grant_verified_remaining_usd === null ? null : Number(current.grant_verified_remaining_usd));
  const grantExpiresAt = updates.grantExpiresAt !== undefined
    ? parseIsoOrNull(updates.grantExpiresAt)
    : current.grant_expires_at;
  const otherProjectsSpend = updates.otherProjectsSpendUsd !== undefined
    ? Math.max(0, Number(updates.otherProjectsSpendUsd))
    : Number(current.other_projects_spend_usd || 0);
  const reserveBuffer = updates.reserveBufferUsd !== undefined
    ? Math.max(0, Number(updates.reserveBufferUsd))
    : Number(current.reserve_buffer_usd || 5);

  const allowAstra = updates.allowAstra !== undefined ? (updates.allowAstra ? 1 : 0) : Number(current.allow_astra || 0);
  const astraAllowedTasksJson = Array.isArray(updates.astraAllowedTasks)
    ? JSON.stringify(updates.astraAllowedTasks.map(String))
    : current.astra_allowed_tasks_json;
  const astraBudget = updates.astraBudgetUsd !== undefined
    ? Math.max(0, Number(updates.astraBudgetUsd))
    : Number(current.astra_budget_usd || 0);

  const cfPlanType = updates.cfPlanType !== undefined
    ? (updates.cfPlanType === 'paid' ? 'paid' : 'free')
    : current.cf_plan_type;
  const cfDailyFreeNeurons = updates.cfDailyFreeNeurons !== undefined
    ? Math.max(0, Math.floor(Number(updates.cfDailyFreeNeurons)))
    : Number(current.cf_daily_free_neurons ?? CF_FREE_DAILY_NEURONS);
  const cfPaidMonthlyBudget = updates.cfPaidMonthlyBudgetUsd !== undefined
    ? Math.max(0, Number(updates.cfPaidMonthlyBudgetUsd))
    : Number(current.cf_paid_monthly_budget_usd || 0);
  const cfGatewayPrepaidBudget = updates.cfGatewayPrepaidBudgetUsd !== undefined
    ? Math.max(0, Number(updates.cfGatewayPrepaidBudgetUsd))
    : Number(current.cf_gateway_prepaid_budget_usd || 0);

  let nextSiteSpent = versionChanged ? 0 : Number(current.site_spent_usd || 0);
  let nextSiteReserved = versionChanged ? 0 : Number(current.site_reserved_usd || 0);
  let nextSiteUnconfirmed = versionChanged ? 0 : Number(current.site_unconfirmed_usd || 0);
  let nextAstraSpent = versionChanged ? 0 : Number(current.astra_spent_usd || 0);
  let nextAstraReserved = versionChanged ? 0 : Number(current.astra_reserved_usd || 0);
  let nextSpentAtVerify = versionChanged
    ? 0
    : (grantVerifiedProvided ? nextSiteSpent : Number(current.site_spent_at_verify_usd || 0));

  // 可选：管理员对挂账（超时/断流）对账转正式支出或释放
  if (!versionChanged && updates.reconcileUnconfirmedAction === 'confirm_spent') {
    nextSiteSpent = Number((nextSiteSpent + nextSiteUnconfirmed).toFixed(6));
    nextSiteUnconfirmed = 0;
  } else if (!versionChanged && updates.reconcileUnconfirmedAction === 'release_zero') {
    nextSiteUnconfirmed = 0;
  }

  let nextOpenAiStatus = current.openai_status;
  let nextPausedReason = current.openai_paused_reason || '';
  let nextSwitchReason = current.last_switch_reason || '';
  let nextSwitchAt = current.last_switch_at;
  let nextCooldown = current.openai_cooldown_until;
  let nextErrCount = Number(current.consecutive_transient_errors || 0);

  const fundingChanged = versionChanged || grantVerifiedProvided || updates.siteAllocatedBudgetUsd !== undefined ||
    updates.grantExpiresAt !== undefined || updates.reserveBufferUsd !== undefined;
  const nextBalanceSource = current.balance_source === 'provider_credit' && !fundingChanged
    ? 'provider_credit'
    : ((updates.balanceSource && updates.balanceSource !== 'provider_credit' ? updates.balanceSource : null) ||
       (siteAllocated > 0 || grantVerified !== null ? 'admin_manual_override' : current.balance_source));
  const shouldRestoreOpenAi = Boolean(
    versionChanged ||
    updates.restoreOpenAiPriority === true ||
    (routingMode === 'openai_first' && updates.routingMode === 'openai_first' && current.routing_mode !== 'openai_first')
  );

  if (routingMode === 'cloudflare_only') {
    nextSwitchReason = 'admin_rollback_cloudflare_only';
    nextSwitchAt = nowIso;
  } else if (routingMode === 'disabled') {
    nextSwitchReason = 'admin_disabled_ai';
    nextSwitchAt = nowIso;
  } else if (shouldRestoreOpenAi) {
    const expired = nextBalanceSource !== 'provider_credit' && grantExpiresAt && nowIso >= grantExpiresAt;
    if (siteAllocated <= 0) {
      nextOpenAiStatus = 'budget_exhausted';
      nextPausedReason = 'openai_budget_unverified_or_zero';
    } else if (expired) {
      nextOpenAiStatus = 'grant_expired';
      nextPausedReason = 'openai_grant_expired';
    } else {
      nextOpenAiStatus = 'active';
      nextPausedReason = '';
      nextCooldown = null;
      nextErrCount = 0;
      nextSwitchReason = versionChanged ? 'new_budget_version_activated' : 'admin_restored_openai_first';
      nextSwitchAt = nowIso;
    }
  }



  await db.prepare(
    `UPDATE ai_policy_state
     SET routing_mode = ?,
         budget_version = ?,
         balance_source = ?,
         grant_nominal_usd = ?,
         grant_verified_remaining_usd = ?,
         grant_expires_at = ?,
         verified_at = ?,
         site_allocated_budget_usd = ?,
         site_spent_usd = ?,
         site_spent_at_verify_usd = ?,
         site_reserved_usd = ?,
         site_unconfirmed_usd = ?,
         other_projects_spend_usd = ?,
         reserve_buffer_usd = ?,
         allow_astra = ?,
         astra_allowed_tasks_json = ?,
         astra_budget_usd = ?,
         astra_spent_usd = ?,
         astra_reserved_usd = ?,
         openai_status = ?,
         openai_paused_reason = ?,
         openai_cooldown_until = ?,
         consecutive_transient_errors = ?,
         last_switch_reason = ?,
         last_switch_at = ?,
         cf_plan_type = ?,
         cf_daily_free_neurons = ?,
         cf_paid_monthly_budget_usd = ?,
         cf_gateway_prepaid_budget_usd = ?,
         updated_at = ?
     WHERE id = 'primary'`
  ).bind(
    routingMode,
    newVersion || current.budget_version,
    nextBalanceSource,
    grantNominal,
    grantVerified,
    grantExpiresAt,
    nowIso,
    siteAllocated,
    nextSiteSpent,
    nextSpentAtVerify,
    nextSiteReserved,
    nextSiteUnconfirmed,
    otherProjectsSpend,
    reserveBuffer,
    allowAstra,
    astraAllowedTasksJson,
    astraBudget,
    nextAstraSpent,
    nextAstraReserved,
    nextOpenAiStatus,
    nextPausedReason,
    nextCooldown,
    nextErrCount,
    nextSwitchReason,
    nextSwitchAt,
    cfPlanType,
    cfDailyFreeNeurons,
    cfPaidMonthlyBudget,
    cfGatewayPrepaidBudget,
    nowIso
  ).run();

  return getAdminAiStatus(db, env, nowDate);
}

export async function getAdminAiReportData(db, env = {}, { limit = 200, nowDate = new Date() } = {}) {
  const status = await getAdminAiStatus(db, env, nowDate);
  let logs = [];
  if (db) {
    const res = await db.prepare(
      `SELECT log_id, request_id, attempt_id, endpoint, task_type, provider, model_id, bucket,
              status, error_category, switch_reason, http_status,
              input_tokens, cached_input_tokens, output_tokens, reasoning_tokens,
              estimated_cost_usd, neurons_used, latency_ms, budget_version, created_at
       FROM ai_usage_logs ORDER BY created_at DESC LIMIT ?`
    ).bind(Math.min(1000, Math.max(1, Number(limit || 200)))).all().catch(() => ({ results: [] }));
    logs = (res?.results || []).map(r => ({
      ...r,
      createdAtShanghai: formatShanghaiTime(r.created_at)
    }));
  }
  return {
    generatedAtUtc: status.checkedAtUtc,
    generatedAtShanghai: status.checkedAtShanghai,
    status,
    logs
  };
}

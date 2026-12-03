const encoder = new TextEncoder();
const studentSessionPrefix = 'MXU5-';
const usernamePattern = /^[a-z0-9][a-z0-9_.-]{2,47}$/;
const activationPattern = /^KDXD-(?:[0-9A-F]{4}-){5}[0-9A-F]{4}$/;
const day = 86_400_000;
const membershipPath = '/api/v1/membership';

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function unhex(value) {
  return Uint8Array.from(value.match(/.{2}/g) || [], byte => Number.parseInt(byte, 16));
}

function randomHex(size) {
  return hex(crypto.getRandomValues(new Uint8Array(size)));
}

async function hash(context, value) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(`mrxu:${context}:${value}`)));
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: unhex(salt), iterations: 100_000, hash: 'SHA-256'
  }, key, 256));
}

function constantTimeEqual(left, right) {
  const a = unhex(left);
  const b = unhex(right);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ (b[i] || 0);
  return mismatch === 0;
}

function normalizedUsername(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function requireMainHost(url) {
  if (/^(junior|senior|art)\.mrxu\.uk$/.test(url.hostname)) {
    fail(403, 'main_site_required', '请前往主站注册、登录和办理会员。');
  }
}

async function rateLimit(env, request, scope, key) {
  const ip = request.headers.get('CF-Connecting-IP');
  const group = key || ip;
  if (group && env.PAPER_RATE_LIMITER && !(await env.PAPER_RATE_LIMITER.limit({ key: `membership:${scope}:${group}` })).success) {
    fail(429, 'membership_rate_limited', '请求过于频繁，请稍后重试。');
  }
}

async function newSession(db, accountId) {
  const accessCode = studentSessionPrefix + randomHex(32);
  const statement = db.prepare('INSERT INTO student_login_sessions (token_hash,account_id,expires_at) VALUES (?,?,?)')
    .bind(await hash('student-session', accessCode), accountId, new Date(Date.now() + 7 * day).toISOString());
  return { accessCode, statement };
}

export function isRegisteredStudentToken(value) {
  return typeof value === 'string' && value.startsWith(studentSessionPrefix);
}

export async function resolveRegisteredStudent(db, accessCode) {
  if (!db || !/^MXU5-[a-f0-9]{64}$/.test(accessCode)) return null;
  const row = await db.prepare(`SELECT a.account_id,a.login_name,a.display_name,a.student_id
    FROM student_login_sessions s JOIN rbac_accounts a ON a.account_id=s.account_id
    WHERE s.token_hash=? AND s.expires_at>? AND a.active=1 AND a.role='student'`)
    .bind(await hash('student-session', accessCode), new Date().toISOString()).first();
  return row ? registeredIdentity(row) : null;
}

function registeredIdentity(row) {
  return { role: 'student', accountId: row.account_id, studentId: row.student_id,
    loginName: row.login_name, displayName: row.display_name, selfRegistered: true };
}

async function hasRegistration(db, identity) {
  if (identity?.selfRegistered) return true;
  if (!db || identity?.role !== 'student' || !identity.accountId) return false;
  try {
    return Boolean(await db.prepare('SELECT 1 FROM student_registration_credentials WHERE account_id=?')
      .bind(identity.accountId).first());
  } catch (error) {
    if (/no such table.*student_registration_credentials/i.test(error.message)) return false;
    throw error;
  }
}

async function activeSubscription(db, accountId) {
  if (!db || !accountId) return null;
  try {
    const row = await db.prepare(`SELECT p.plan_id,p.title,s.granted_at,s.expires_at
      FROM user_subscriptions s JOIN membership_plans p ON p.plan_id=s.plan_id
      WHERE s.account_id=? AND s.expires_at>? ORDER BY s.expires_at DESC LIMIT 1`)
      .bind(accountId, new Date().toISOString()).first();
    return row && { planId: row.plan_id, title: row.title, grantedAt: row.granted_at, expiresAt: row.expires_at };
  } catch (error) {
    if (/no such table.*user_subscriptions/i.test(error.message)) return null;
    throw error;
  }
}

export async function getMembershipAccess(db, identity) {
  if (identity?.sessionAccount) {
    const learner = ['student', 'parent'].includes(identity.role);
    const premium = identity.role === 'admin' || (learner && identity.membershipStatus === 'active');
    return { selfRegistered: learner, premium, subscription: premium && identity.membershipExpiresAt
      ? { expiresAt: identity.membershipExpiresAt } : null };
  }
  const selfRegistered = await hasRegistration(db, identity);
  const subscription = selfRegistered ? await activeSubscription(db, identity.accountId) : null;
  const premium = selfRegistered ? Boolean(subscription) :
    !identity?.trial && ['admin', 'student'].includes(identity?.role);
  return { selfRegistered, premium, subscription };
}

async function createRegisteredStudent(db, input) {
  const loginName = normalizedUsername(input.loginName);
  const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : '';
  if (!usernamePattern.test(loginName) || !displayName || [...displayName].length > 50 || /[\u0000-\u001f]/.test(displayName)) {
    fail(400, 'invalid_account_name', '账号名须为 3–48 位字母、数字或 ._-，昵称须为 1–50 个字符。');
  }
  if (typeof input.password !== 'string' || input.password.length < 10 || input.password.length > 128) {
    fail(400, 'invalid_password', '请设置 10–128 位密码。');
  }
  const stage = ['junior', 'senior', 'art_culture'].includes(input.stage) ? input.stage : 'senior';
  const gradeLabel = { junior: '初中', senior: '高中', art_culture: '艺考文化课' }[stage];
  const accountId = 'acct_' + randomHex(16);
  const studentId = 'stu_' + randomHex(16);
  const salt = randomHex(16);
  const now = new Date().toISOString();
  const [digest, session] = await Promise.all([passwordHash(input.password, salt), newSession(db, accountId)]);
  try {
    await db.batch([
      db.prepare(`INSERT INTO student_profiles
        (student_id,display_alias,access_role,stage,grade_label,enrollment_category,province)
        VALUES (?,?,'student',?,?,'graduation_sprint','湖北省')`).bind(studentId, displayName, stage, gradeLabel),
      db.prepare(`INSERT INTO users (student_id,user_scene) VALUES (?,'online_member')`).bind(studentId),
      db.prepare(`INSERT INTO rbac_accounts
        (account_id,login_name,display_name,role,student_id,credential_hash,created_at,updated_at)
        VALUES (?,?,?,'student',?,?,?,?)`).bind(accountId, loginName, displayName, studentId, randomHex(32), now, now),
      db.prepare(`INSERT INTO student_registration_credentials (account_id,password_salt,password_hash)
        VALUES (?,?,?)`).bind(accountId, salt, digest),
      session.statement
    ]);
  } catch (error) {
    if (/UNIQUE constraint.*login_name/i.test(error.message)) fail(409, 'account_already_exists', '该账号名已使用。');
    throw error;
  }
  return { accessCode: session.accessCode, identity: { role: 'student', accountId, studentId,
    loginName, displayName, selfRegistered: true } };
}

async function loginRegisteredStudent(db, input) {
  const loginName = normalizedUsername(input.loginName);
  const password = typeof input.password === 'string' && input.password.length <= 128 ? input.password : '';
  if (!usernamePattern.test(loginName) || !password) fail(401, 'invalid_credentials', '账号或密码错误。');
  const row = await db.prepare(`SELECT a.account_id,a.student_id,a.login_name,a.display_name,c.password_hash,c.password_salt
    FROM student_registration_credentials c JOIN rbac_accounts a ON a.account_id=c.account_id
    WHERE a.login_name=? AND a.role='student' AND a.active=1`).bind(loginName).first();
  const digest = await passwordHash(password, row?.password_salt || '0'.repeat(32));
  if (!constantTimeEqual(digest, row?.password_hash || '0'.repeat(64)) || !row) {
    fail(401, 'invalid_credentials', '账号或密码错误。');
  }
  const session = await newSession(db, row.account_id);
  await db.batch([
    db.prepare('DELETE FROM student_login_sessions WHERE account_id=? AND expires_at<=?')
      .bind(row.account_id, new Date().toISOString()),
    session.statement
  ]);
  return { accessCode: session.accessCode, identity: registeredIdentity(row) };
}

function requireStudent(identity) {
  if (!identity) fail(401, 'login_required', '请先注册或登录学员账号。');
  if (identity.role !== 'student' || !identity.accountId || identity.trial) {
    fail(403, 'student_account_required', '请使用独立学员账号办理会员。');
  }
}

function requireAdmin(identity) {
  if (!identity) fail(401, 'login_required', '请先登录教务管理员账号。');
  if (identity.role !== 'admin') fail(403, 'admin_required', '只有教务管理员可管理会员。');
}

function planView(row) {
  return { planId: row.plan_id, title: row.title, description: row.description, durationDays: row.duration_days,
    priceCents: row.price_cents, active: Boolean(row.active) };
}

async function listPlans(db) {
  const { results } = await db.prepare('SELECT * FROM membership_plans ORDER BY display_order').all();
  return results.map(planView);
}

async function selectPaidPlan(db, id) {
  const plan = await db.prepare('SELECT * FROM membership_plans WHERE plan_id=? AND active=1 AND duration_days>0')
    .bind(typeof id === 'string' ? id : '').first();
  if (!plan) fail(400, 'invalid_membership_plan', '请选择可办理的会员套餐。');
  return plan;
}

async function redeemActivationCode(db, identity, input) {
  const code = typeof input.code === 'string' ? input.code.trim().toUpperCase() : '';
  if (!activationPattern.test(code)) fail(400, 'invalid_activation_code', '请输入有效的套餐激活码。');
  const now = new Date().toISOString();
  const digest = await hash('membership-activation', code);
  const result = await db.prepare(`UPDATE activation_codes SET redeemed_by_account_id=?, redeemed_at=?
    WHERE code_hash=? AND redeemed_at IS NULL AND revoked_at IS NULL AND expires_at>?
      AND (assigned_account_id IS NULL OR assigned_account_id=?) RETURNING code_id`)
    .bind(identity.accountId, now, digest, now, identity.accountId).first();
  const alreadyRedeemed = result || await db.prepare(`SELECT code_id FROM activation_codes
    WHERE code_hash=? AND redeemed_by_account_id=?`).bind(digest, identity.accountId).first();
  if (!alreadyRedeemed) fail(409, 'activation_unavailable', '激活码无效、已使用、已作废或已过期。');
  return { ok: true, ...await getMembershipAccess(db, identity), subscription: await activeSubscription(db, identity.accountId) };
}

function paymentEndpoint(env) {
  if (typeof env.MEMBERSHIP_PAYMENT_SECRET !== 'string' || env.MEMBERSHIP_PAYMENT_SECRET.length < 32) return null;
  try {
    const url = new URL(env.MEMBERSHIP_PAYMENT_URL);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

async function requestOpening(env, identity, input) {
  const db = env.DB;
  const plan = await selectPaidPlan(db, input.planId);
  if (!['online', 'offline'].includes(input.channel)) fail(400, 'invalid_opening_channel', '请选择办理方式。');
  const online = input.channel === 'online';
  const checkout = online ? paymentEndpoint(env) : null;
  if (online && (!checkout || !plan.price_cents)) fail(503, 'online_payment_unavailable', '此套餐可通过激活码或线下办理。');
  const requestId = 'mem_' + randomHex(16);
  const now = new Date().toISOString();
  const inserted = await db.prepare(`INSERT INTO membership_opening_requests
    (request_id,account_id,plan_id,duration_days,channel,amount_cents,created_at)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(account_id,plan_id,channel) WHERE status='pending' DO NOTHING
    RETURNING request_id,amount_cents`).bind(requestId, identity.accountId, plan.plan_id, plan.duration_days,
    input.channel, online ? plan.price_cents : null, now).first();
  const order = inserted || await db.prepare(`SELECT request_id,amount_cents FROM membership_opening_requests
    WHERE account_id=? AND plan_id=? AND channel=? AND status='pending'`)
    .bind(identity.accountId, plan.plan_id, input.channel).first();
  if (!order) fail(409, 'opening_request_changed', '订单状态已更新，请刷新会员状态。');
  if (checkout) {
    checkout.searchParams.set('order_id', order.request_id);
    checkout.searchParams.set('amount_cents', String(order.amount_cents));
    checkout.searchParams.set('currency', 'CNY');
  }
  return { ok: true, requestId: order.request_id, ...(checkout ? { paymentUrl: checkout.href } : {}) };
}

async function receivePayment(request, env) {
  const secret = env.MEMBERSHIP_PAYMENT_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) fail(503, 'payment_unconfigured', '支付回调尚未配置。');
  const timestamp = request.headers.get('X-Payment-Timestamp') || '';
  const signature = request.headers.get('X-Payment-Signature') || '';
  if (!/^\d{10}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp) * 1000) > 300_000 ||
      !/^[a-f0-9]{64}$/i.test(signature)) fail(401, 'invalid_payment_signature', '支付回调签名无效。');
  const reader = request.body?.getReader();
  const chunks = [];
  let bytes = 0;
  while (reader) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 8192) {
      await reader.cancel();
      fail(413, 'payment_body_too_large', '支付回调请求过长。');
    }
    chunks.push(value);
  }
  const signedBody = new Uint8Array(timestamp.length + 1 + bytes);
  signedBody.set(encoder.encode(timestamp + '.'));
  let offset = timestamp.length + 1;
  for (const chunk of chunks) {
    signedBody.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('HMAC', key, unhex(signature), signedBody)) {
    fail(401, 'invalid_payment_signature', '支付回调签名无效。');
  }
  let event;
  try { event = JSON.parse(new TextDecoder().decode(signedBody.subarray(timestamp.length + 1))); }
  catch { fail(400, 'invalid_payment_event', '支付回调数据无效。'); }
  if (!event || !/^mem_[a-f0-9]{32}$/.test(event.orderId || '') || !/^[a-zA-Z0-9_.:-]{1,128}$/.test(event.eventId || '') ||
      event.currency !== 'CNY' || event.status !== 'paid' || !Number.isSafeInteger(event.amountCents) || event.amountCents < 1) {
    fail(400, 'invalid_payment_event', '支付回调数据无效。');
  }
  const now = new Date().toISOString();
  const changed = await env.DB.prepare(`UPDATE membership_opening_requests SET status='approved',completed_at=?,
    completed_by='payment_callback',provider_event_id=?
    WHERE request_id=? AND channel='online' AND status='pending' AND amount_cents=?
      AND NOT EXISTS (SELECT 1 FROM membership_opening_requests WHERE provider_event_id=?)
    RETURNING request_id`).bind(now, event.eventId, event.orderId, event.amountCents, event.eventId).first();
  if (changed) return { ok: true };
  const duplicate = await env.DB.prepare(`SELECT 1 FROM membership_opening_requests
    WHERE request_id=? AND provider_event_id=? AND amount_cents=? AND status='approved'`)
    .bind(event.orderId, event.eventId, event.amountCents).first();
  if (!duplicate) fail(409, 'payment_order_mismatch', '订单和支付确认信息不匹配。');
  return { ok: true };
}

async function createActivationCodes(db, identity, input) {
  const plan = await selectPaidPlan(db, input.planId);
  const count = Number(input.count ?? 1);
  if (!Number.isInteger(count) || count < 1 || count > 10) fail(400, 'invalid_code_count', '每批请选择 1–10 个激活码。');
  const loginName = normalizedUsername(input.loginName);
  let assigned = null;
  if (loginName) {
    assigned = await db.prepare(`SELECT account_id FROM rbac_accounts WHERE login_name=? AND role='student' AND active=1`)
      .bind(loginName).first();
    if (!assigned) fail(404, 'student_account_not_found', '未找到该学员账号。');
  }
  const now = new Date().toISOString();
  const expiry = new Date(Date.now() + 365 * day).toISOString();
  const codes = await Promise.all(Array.from({ length: count }, async () => {
    const groups = randomHex(12).toUpperCase().match(/.{4}/g);
    const code = 'KDXD-' + groups.join('-');
    return { code, statement: db.prepare(`INSERT INTO activation_codes
      (code_id,code_hash,code_suffix,plan_id,duration_days,assigned_account_id,created_by,created_at,expires_at)
      VALUES (?,?,?,?,?,?,?,?,?)`).bind('act_' + randomHex(16), await hash('membership-activation', code),
      groups.at(-1), plan.plan_id, plan.duration_days, assigned?.account_id || null,
      identity.accountId || 'admin', now, expiry) };
  }));
  await db.batch(codes.map(entry => entry.statement));
  return { ok: true, codes: codes.map(entry => entry.code) };
}

async function revokeActivationCode(db, input) {
  const codeId = typeof input.codeId === 'string' ? input.codeId : '';
  const changed = await db.prepare(`UPDATE activation_codes SET revoked_at=?
    WHERE code_id=? AND redeemed_at IS NULL AND revoked_at IS NULL RETURNING code_id`)
    .bind(new Date().toISOString(), codeId).first();
  if (!changed) fail(409, 'activation_unavailable', '该激活码已兑换、已作废或不存在。');
  return { ok: true };
}

async function editPlan(db, input) {
  const planId = typeof input.planId === 'string' ? input.planId : '';
  const duration = Number(input.durationDays);
  const price = input.priceCents;
  if (!Number.isInteger(duration) || duration < 1 || duration > 1095 || typeof input.active !== 'boolean' ||
      (price !== null && (!Number.isInteger(price) || price < 1 || price > 100_000_000))) {
    fail(400, 'invalid_plan_settings', '请输入有效的套餐天数、金额与启用状态。');
  }
  const row = await db.prepare(`UPDATE membership_plans SET duration_days=?,price_cents=?,active=?
    WHERE plan_id=? AND duration_days>0 RETURNING *`).bind(duration, price, Number(input.active), planId).first();
  if (!row) fail(404, 'plan_not_found', '未找到可管理的付费套餐。');
  return { ok: true, plan: planView(row) };
}

async function editOpeningRequest(db, identity, input) {
  const requestId = typeof input.requestId === 'string' ? input.requestId : '';
  const action = input.action;
  if (!['approved', 'cancelled'].includes(action)) fail(400, 'invalid_opening_action', '请选择有效的办理操作。');
  const completed = await db.prepare(`UPDATE membership_opening_requests SET status=?,completed_at=?,completed_by=?
    WHERE request_id=? AND status='pending' AND channel='offline'
      AND (?='cancelled' OR EXISTS (SELECT 1 FROM rbac_accounts
        WHERE rbac_accounts.account_id=membership_opening_requests.account_id AND active=1 AND role='student'))
    RETURNING request_id`).bind(action, new Date().toISOString(), identity.accountId || 'admin', requestId, action).first();
  if (!completed) fail(409, 'opening_request_unavailable', '该线下办理申请已处理或对应账号已停用。');
  return { ok: true };
}

async function adminOverview(db) {
  const [plans, codes, requests] = await Promise.all([
    listPlans(db),
    db.prepare(`SELECT c.code_id,c.code_suffix,c.plan_id,c.duration_days,c.created_at,c.expires_at,c.revoked_at,c.redeemed_at,
      assigned.login_name AS assigned_login, redeemed.login_name AS redeemed_login
      FROM activation_codes c LEFT JOIN rbac_accounts assigned ON assigned.account_id=c.assigned_account_id
      LEFT JOIN rbac_accounts redeemed ON redeemed.account_id=c.redeemed_by_account_id ORDER BY c.created_at DESC LIMIT 80`).all(),
    db.prepare(`SELECT r.request_id,r.plan_id,r.channel,r.status,r.amount_cents,r.created_at,r.completed_at,a.login_name,a.display_name
      FROM membership_opening_requests r JOIN rbac_accounts a ON a.account_id=r.account_id
      ORDER BY CASE WHEN r.status='pending' THEN 0 ELSE 1 END,r.created_at DESC LIMIT 80`).all()
  ]);
  return { ok: true, plans, codes: codes.results, requests: requests.results };
}

export async function handleMembershipRequest(request, env, url, services) {
  const { resolveAccessIdentity, getSessionAccount, ensureD1Tables, readJsonBody, sameOrigin, reply,
    claimEnrollmentFromRequest } = services;
  requireMainHost(url);
  if (!env.DB) fail(503, 'd1_not_configured', '账号和会员服务暂不可用。');
  const path = url.pathname;
  const method = request.method;
  if (path === membershipPath + '/payment-callback' && method === 'POST') return reply(await receivePayment(request, env));
  if (method === 'POST' && !sameOrigin(request, url)) fail(403, 'origin_not_allowed', '请从主站发起请求。');
  if (path === '/api/v1/auth/logout' && method === 'POST') {
    const accessCode = request.headers.get('X-Paper-Access-Code') || '';
    if (isRegisteredStudentToken(accessCode) && /^MXU5-[a-f0-9]{64}$/.test(accessCode)) {
      await env.DB.prepare('DELETE FROM student_login_sessions WHERE token_hash=?')
        .bind(await hash('student-session', accessCode)).run();
    }
    return reply({ ok: true });
  }
  if (['/api/v1/auth/register', '/api/v1/auth/login'].includes(path) && method === 'POST') {
    const register = path.endsWith('/register');
    await rateLimit(env, request, register ? 'register' : 'login');
    const input = await readJsonBody(request, 4096);
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_account_input', '请填写账号资料。');
    if (register) await ensureD1Tables(env.DB);
    const result = register ? await createRegisteredStudent(env.DB, input) : await loginRegisteredStudent(env.DB, input);
    const claim = register ? await claimEnrollmentFromRequest(env.DB, request, result.identity.studentId, input.diagId).catch(() => null) : null;
    return reply({ ...await getSessionAccount(env, result.identity), accessCode: result.accessCode,
      ...(claim ? { diagnosisClaimed: claim } : {}) }, register ? 201 : 200, { 'Cache-Control': 'private, no-store' });
  }
  const identity = await resolveAccessIdentity(request, env, url);
  if (path === membershipPath && method === 'GET') {
    const plans = (await listPlans(env.DB)).filter(plan => plan.active);
    const access = await getMembershipAccess(env.DB, identity);
    return reply({ ok: true, plans, ...access, ...(identity?.role !== 'student' ? {} : {
      canUpgrade: Boolean(identity.accountId && !identity.trial),
      subscription: access.subscription || await activeSubscription(env.DB, identity.accountId)
    }), paymentConfigured: Boolean(paymentEndpoint(env)) });
  }
  if (path.startsWith(membershipPath + '/admin')) {
    requireAdmin(identity);
    if (path === membershipPath + '/admin' && method === 'GET') return reply(await adminOverview(env.DB));
    if (method === 'POST') {
      const input = await readJsonBody(request, 4096);
      if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_membership_input', '请输入有效的办理信息。');
      if (path.endsWith('/codes')) return reply(await createActivationCodes(env.DB, identity, input), 201);
      if (path.endsWith('/revoke')) return reply(await revokeActivationCode(env.DB, input));
      if (path.endsWith('/plan')) return reply(await editPlan(env.DB, input));
      if (path.endsWith('/opening')) return reply(await editOpeningRequest(env.DB, identity, input));
    }
  }
  if (method === 'POST' && [membershipPath + '/redeem', membershipPath + '/opening'].includes(path)) {
    requireStudent(identity);
    await rateLimit(env, request, path.endsWith('/redeem') ? 'redeem' : 'opening', identity.accountId);
    const input = await readJsonBody(request, 4096);
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_membership_input', '请输入有效的办理信息。');
    return reply(path.endsWith('/redeem') ? await redeemActivationCode(env.DB, identity, input)
      : await requestOpening(env, identity, input));
  }
  return reply({ error: 'membership_route_not_found' }, 404);
}

export function membershipRequired(reply) {
  return reply({ error: 'membership_required', message: '开通会员后可查看精细解析、在线练习、使用答疑和下载讲义。',
    upgradeUrl: 'https://mrxu.uk/?module=member' }, 403);
}

export function isMembershipProtectedRoute(path, method) {
  return path.startsWith('/api/v1/deeptutor/') || path === '/api/v1/vision/ocr' ||
    path.startsWith('/api/v1/downloads/') || path.startsWith('/api/v1/exams/') ||
    path.startsWith('/api/v1/packs/') || path === '/api/v1/manual/node-questions' ||
    path.startsWith('/api/v1/combat/scene-handout/') || path.startsWith('/api/v1/combat/wrong-book/') ||
    path === '/api/v1/combat/member/redeem' ||
    /^\/api\/plan\/(?:complete-activity|lesson-|recitation)/.test(path) ||
    /^\/api\/v1\/art-sprint\/(?:question-search|question-study|node-study|targeted-handout|recitation\/verify-item|yesterday-hub\/verify-question)/.test(path) ||
    (path.endsWith('/enrich-question') && method === 'POST') || /\/(?:handout-docx|lesson-handout-docx)$/.test(path) ||
    path === '/api/verify-handwriting';
}

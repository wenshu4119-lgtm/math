const COOKIE = 'mrxu_trial_quota';
const COOKIE_AGE = 365 * 24 * 3600;
const BOOTSTRAP_AGE = 5;
const IP_WINDOWS = [[600, 16], [86400, 48]];
const HOSTS = new Set(['mrxu.uk', 'junior.mrxu.uk', 'senior.mrxu.uk', 'art.mrxu.uk']);
const STAGES = new Set(['junior', 'senior', 'art']);
const MODULES = new Set(['question_analysis', 'knowledge_card', 'study_guide', 'exam_diagnose', 'quick_assessment']);
const SUBJECT_LABELS = new Map(Object.entries({
  cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物',
  politics: '政治', hist: '历史', geo: '地理'
}));
const SUBJECTS = new Set(SUBJECT_LABELS.values());
const TOKEN = /^v1\.([0-9a-f]{32})\.(\d{1,12})\.([0-9a-f]{64})$/;
const encoder = new TextEncoder();
const PRIVATE = { 'Cache-Control': 'private, no-store' };

function errorResponse(status, body, headers = {}) {
  return { response: Response.json(body, { status, headers: { ...PRIVATE, ...headers } }) };
}

function hex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('');
}

function message(purpose, value) {
  return encoder.encode('mrxu:trial-allowance:' + purpose + ':' + value);
}

async function sign(key, purpose, value) {
  return hex(await crypto.subtle.sign('HMAC', key, message(purpose, value)));
}

async function signingKey(env) {
  const secret = env.TRIAL_QUOTA_SECRET || env.QBANK_PROOF_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) return null;
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function readVisitor(request, key, now) {
  const prefix = COOKIE + '=';
  const values = (request.headers.get('Cookie') || '').split(';')
    .map(entry => entry.trim()).filter(entry => entry.startsWith(prefix));
  const token = values.length === 1 && TOKEN.exec(values[0].slice(prefix.length));
  if (!token || Number(token[2]) <= now || !await crypto.subtle.verify(
    'HMAC', key, Uint8Array.from(token[3].match(/../g), byte => Number.parseInt(byte, 16)),
    message('cookie', token[1] + '.' + token[2])
  )) return null;
  return { id: token[1], expiresAt: Number(token[2]) };
}

async function visitorCookie(request, key, visitor, now) {
  const url = new URL(request.url);
  const payload = visitor.id + '.' + visitor.expiresAt;
  const signature = await sign(key, 'cookie', payload);
  const domain = HOSTS.has(url.hostname) ? '; Domain=mrxu.uk' : '';
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return COOKIE + '=v1.' + payload + '.' + signature + '; Path=/; Max-Age=' + (visitor.expiresAt - now) +
    '; HttpOnly; SameSite=Lax' + domain + secure;
}

function sourceNetwork(request) {
  const ip = (request.headers.get('CF-Connecting-IP') || 'unknown').toLowerCase();
  if (!ip.includes(':')) return ip;
  const [before, after] = ip.split('::');
  const left = before.split(':').filter(Boolean);
  const right = (after || '').split(':').filter(Boolean);
  // Expand :: before taking the IPv6 /64, so rotating interface addresses share a limit.
  const groups = after === undefined ? left : [
    ...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right
  ];
  return groups.slice(0, 4).map(group => group.replace(/^0+(?=.)/, '')).join(':');
}

async function throttleNewVisitor(db, ipHash, now) {
  const windows = IP_WINDOWS.map(([seconds, max]) => ({
    seconds, max, start: Math.floor(now / seconds) * seconds
  }));
  const results = await db.batch(windows.map(({ seconds, max, start }) => db.prepare(`
    INSERT INTO trial_ip_rates (ip_hash, window_seconds, window_start, attempts)
    VALUES (?, ?, ?, 1)
    ON CONFLICT (ip_hash, window_seconds, window_start) DO UPDATE SET attempts=attempts+1
    WHERE attempts<? RETURNING attempts`
  ).bind(ipHash, seconds, start, max)));
  const blockedWindows = windows.filter((_, index) => !results[index].results?.length);
  return Math.max(0, ...blockedWindows.map(({ seconds, start }) => start + seconds - now));
}

async function cleanExpiredGuestRows(db, now) {
  const removals = [
    ['trial_guest_usage', 'expires_at', now],
    ['trial_guest_bootstrap', 'expires_at', now],
    ['trial_ip_rates', 'window_start', now - 2 * 86400]
  ];
  await db.batch(removals.map(([table, field, cutoff]) => db.prepare(
    'DELETE FROM ' + table + ' WHERE rowid IN (SELECT rowid FROM ' + table + ' WHERE ' + field + '<=? LIMIT 512)'
  ).bind(cutoff)));
}

async function newGuestVisitor(request, db, key, now) {
  const network = sourceNetwork(request);
  const userAgent = (request.headers.get('User-Agent') || '').slice(0, 512);
  const fingerprint = await sign(key, 'bootstrap', network + '\n' + userAgent);
  const recent = await db.prepare(`
    SELECT visitor_id, expires_at FROM trial_guest_bootstrap WHERE fingerprint=? AND expires_at>?`
  ).bind(fingerprint, now).first();
  if (recent) return { id: recent.visitor_id, expiresAt: recent.expires_at - BOOTSTRAP_AGE + COOKIE_AGE };

  const ipHash = await sign(key, 'ip-rate', network);
  const retryAfter = await throttleNewVisitor(db, ipHash, now);
  if (retryAfter) return errorResponse(429, { code: 'TRIAL_RATE_LIMITED' }, { 'Retry-After': String(retryAfter) });

  // Concurrent requests from an uninitialized browser must claim against the same signed visitor ID.
  const candidate = crypto.randomUUID().replaceAll('-', '');
  const { visitor_id: id, expires_at: expires } = await db.prepare(`
    INSERT INTO trial_guest_bootstrap (fingerprint, visitor_id, expires_at)
    VALUES (?, ?, ?)
    ON CONFLICT (fingerprint) DO UPDATE SET
      visitor_id=CASE WHEN expires_at<=? THEN excluded.visitor_id ELSE visitor_id END,
      expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
    RETURNING visitor_id, expires_at`
  ).bind(fingerprint, candidate, now + BOOTSTRAP_AGE, now, now).first();
  if (candidate === id && candidate.startsWith('00')) {
    await cleanExpiredGuestRows(db, now).catch(() => {});
  }
  return { id, expiresAt: expires - BOOTSTRAP_AGE + COOKIE_AGE };
}

// Previously the sample and five-question screen could use the real upload allowance.
// Only these server-generated identifiers may be superseded, atomically, by a genuine report.
const oldSample = (dimension,id) => dimension.endsWith(':exam_diagnose') &&
  (id === 'photo-sample' || typeof id === 'string' && id.startsWith('quick-'));

function guestClaim(db, visitor, dimension) {
  return db.prepare('SELECT item_id FROM trial_guest_usage WHERE visitor_id=? AND dimension=?')
    .bind(visitor.id, dimension);
}

async function claimForGuest(db, visitor, dimension, itemId) {
  const read = guestClaim(db, visitor, dimension);
  const existing = await read.first();
  if (existing && !oldSample(dimension,existing.item_id)) return existing.item_id;
  const inserted = await db.prepare(`
    INSERT INTO trial_guest_usage (visitor_id, dimension, item_id, expires_at)
    VALUES (?, ?, ?, ?) ON CONFLICT (visitor_id, dimension) DO UPDATE SET item_id=excluded.item_id,expires_at=excluded.expires_at
    WHERE excluded.dimension LIKE '%:exam_diagnose' AND (trial_guest_usage.item_id='photo-sample' OR trial_guest_usage.item_id LIKE 'quick-%') RETURNING item_id`
  ).bind(visitor.id, dimension, itemId, visitor.expiresAt).first();
  return (inserted || await read.first())?.item_id;
}

function accountClaim(db, account, path) {
  return db.prepare('SELECT json_extract(trial_usage_json, ?) AS item_id FROM users WHERE ' +
    account.column + "=? AND status='active'").bind(path, account.id);
}

async function claimForAccount(db, account, visitor, dimension, itemId, now) {
  const path = '$."' + dimension + '"';
  const read = accountClaim(db, account, path);
  const existing = await read.first();
  if (!existing || existing.item_id != null && !oldSample(dimension,existing.item_id)) return existing?.item_id;
  const saved = await db.prepare(`
    UPDATE users SET trial_usage_json=json_set(trial_usage_json, ?, COALESCE(
      (SELECT item_id FROM trial_guest_usage WHERE visitor_id=? AND dimension=? AND expires_at>?
        AND NOT (dimension LIKE '%:exam_diagnose' AND (item_id='photo-sample' OR item_id LIKE 'quick-%'))), ?
    ))
    WHERE ` + account.column + `=? AND status='active' AND (json_type(trial_usage_json, ?) IS NULL OR (?=1 AND json_extract(trial_usage_json,?)=?))
    RETURNING json_extract(trial_usage_json, ?) AS item_id`
  ).bind(path, visitor.id, dimension, now, itemId, account.id, path,Number(oldSample(dimension,existing.item_id)),path,existing.item_id ?? null,path).first();
  return (saved || await read.first())?.item_id;
}

async function existingClaim(db, account, visitor, dimension) {
  if (account) {
    const record = await accountClaim(db, account, '$."' + dimension + '"').first();
    if (record?.item_id != null && !oldSample(dimension,record.item_id)) return record.item_id;
  }
  const id = visitor ? (await guestClaim(db, visitor, dimension).first())?.item_id : null;
  return oldSample(dimension,id) ? null : id;
}

function exhausted(label, module, cookie = '') {
  return errorResponse(403, { code: 'TRIAL_EXHAUSTED', subject: label, module }, cookie ? { 'Set-Cookie': cookie } : {});
}

/**
 * Call after resolving the authoritative item, stage, subject and paid entitlement on the server.
 * Pass the authenticated users.id, or the verified legacy self-registered users.student_id.
 */
export async function checkTrialAllowance(request, env, {
  stage, subject, subjectKey, module, itemId, accountId, studentId, paid = false,
  peekOnly = false, revisitOnly = false, now = Date.now()
}) {
  if (paid) return { trial: false };
  const canonicalStage = stage === 'art_culture' ? 'art' : stage;
  const subjectValue = subject || subjectKey;
  const subjectLabel = SUBJECT_LABELS.get(subjectValue) || subjectValue;
  const isJuniorPolitics = canonicalStage === 'junior' && ['政治', '道法', '道德与法治'].includes(subjectLabel);
  const label = isJuniorPolitics ? '道法' : subjectLabel;
  if (!STAGES.has(canonicalStage) || !(isJuniorPolitics || SUBJECTS.has(label)) || !MODULES.has(module) ||
    typeof itemId !== 'string' || !itemId.trim() || itemId.length > 512) {
    return errorResponse(400, { code: 'INVALID_TRIAL_SCOPE' });
  }
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return errorResponse(403, { code: 'TRIAL_CROSS_SITE' });
  }

  const nowSeconds = Math.floor(now / 1000);
  const dimension = canonicalStage + ':' + label + ':' + module;
  const account = accountId ? { column: 'id', id: accountId } : studentId ? { column: 'student_id', id: studentId } : null;
  try {
    const key = env.DB && await signingKey(env);
    if (!key) return errorResponse(503, { code: 'TRIAL_UNAVAILABLE' });
    const previous = await readVisitor(request, key, nowSeconds);
    if (peekOnly || revisitOnly) {
      const claimedId = await existingClaim(env.DB, account, previous, dimension);
      if (claimedId != null && claimedId !== itemId) return exhausted(label, module);
      if (claimedId == null && revisitOnly) return errorResponse(403, { code: 'TRIAL_ITEM_REQUIRED' });
      return { trial: claimedId != null };
    }
    let visitor = previous;
    if (!visitor) {
      visitor = account
        ? { id: (await sign(key, 'account-browser', account.column + ':' + account.id)).slice(0, 32), expiresAt: nowSeconds + COOKIE_AGE }
        : await newGuestVisitor(request, env.DB, key, nowSeconds);
      if (visitor.response) return visitor;
    }
    const cookie = previous ? '' : await visitorCookie(request, key, visitor, nowSeconds);
    const claimedId = account
      ? await claimForAccount(env.DB, account, visitor, dimension, itemId, nowSeconds)
      : await claimForGuest(env.DB, visitor, dimension, itemId);
    if (claimedId == null) return errorResponse(503, { code: 'TRIAL_UNAVAILABLE' });
    if (claimedId !== itemId) return exhausted(label, module, cookie);
    return { trial: true, cookie };
  } catch {
    return errorResponse(503, { code: 'TRIAL_UNAVAILABLE' });
  }
}

export function withTrialAllowance(response, allowance) {
  if (!allowance?.trial || !response.ok) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', PRIVATE['Cache-Control']);
  headers.set('X-Mrxu-Trial', '1');
  if (allowance.cookie) headers.append('Set-Cookie', allowance.cookie);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

import {periodOperations} from './enrollment-ledger.mjs';
const DEVICE_COOKIE = 'mrxu_enrollment_device';
const SALES_COOKIE = 'mrxu_enrollment_sales';
const DEVICE_ID = /^[A-Za-z0-9_-]{16,96}$/u;
const SALES_TAG = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,47}$/u;
const SITES = ['main', 'junior', 'senior', 'art'];
const DAY_MS = 864e5;

export const QUICK_FUNNEL_PATH = '/api/public/enrollment/quick-complete';

function cookie(request, name) {
  const prefix = name + '=';
  for (const piece of (request.headers.get('Cookie') || '').split(';')) {
    const value = piece.trim();
    if (!value.startsWith(prefix)) continue;
    try { return decodeURIComponent(value.slice(prefix.length)); } catch { return ''; }
  }
  return '';
}

export function funnelDevice(request) {
  const value = cookie(request, DEVICE_COOKIE);
  return DEVICE_ID.test(value) ? value : '';
}

export function enrollmentSite(url) {
  return /^(junior|senior|art)\.mrxu\.uk$/u.exec(url.hostname)?.[1] || 'main';
}

function funnelTag(request) {
  const candidate = cookie(request, SALES_COOKIE).normalize('NFKC').toLowerCase();
  return SALES_TAG.test(candidate) ? candidate : '';
}

async function hashDevice(env, fingerprint) {
  const secret = env.ENROLLMENT_RATE_LIMIT_SECRET || env.VISION_PHOTO_SECRET || env.QBANK_PROOF_SECRET;
  if (!fingerprint || !secret) return '';
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode('enrollment:device:' + fingerprint));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function photoFunnelStatement(db, request, url, row) {
  return db.prepare(`INSERT INTO enrollment_funnel_touches
    (touch_id, site, sales_tag, kind, device_hash, student_id, occurred_at)
    SELECT diag_id, ?, ?, 'photo', device_fingerprint, claimed_user_id, created_at
    FROM exam_photo_diagnoses WHERE diag_id = ?`).bind(enrollmentSite(url), funnelTag(request), row.diagId);
}

export async function recordFunnelRegistration(env, request, studentId) {
  const deviceHash = await hashDevice(env, funnelDevice(request));
  if (!deviceHash || !studentId) return;
  await env.DB.prepare(`INSERT OR IGNORE INTO enrollment_funnel_registrations
    (device_hash, student_id, registered_at)
    SELECT ?, student_id, created_at FROM users WHERE role='student' AND student_id=?`).bind(deviceHash, studentId).run();
}

function quickStatement(db, request, url, deviceHash, occurredAt, studentId = null) {
  const site = enrollmentSite(url);
  const tag = funnelTag(request);
  const touchId = ['quick', site, occurredAt.slice(0, 10), deviceHash, studentId, tag].join(':');
  return db.prepare(`INSERT OR IGNORE INTO enrollment_funnel_touches
    (touch_id, site, sales_tag, kind, device_hash, student_id, occurred_at)
    VALUES (?,?,?,'quick',?,?,?)`).bind(touchId, site, tag, deviceHash, studentId, occurredAt);
}

export async function prepareGuestFunnelLead(env, request, url, guestId, timestamp) {
  const deviceHash = await hashDevice(env, funnelDevice(request));
  if (!deviceHash) return [];
  return [
    quickStatement(env.DB, request, url, deviceHash, timestamp),
    env.DB.prepare(`INSERT INTO enrollment_funnel_guest_leads (guest_id, device_hash, lead_at)
      VALUES (?,?,?)`).bind(guestId, deviceHash, timestamp)
  ];
}

export async function recordQuickFunnelTouch(request, env, url, { resolveAccessIdentity, sameOrigin, reply }) {
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
  if (!sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return reply({ error: 'origin_not_allowed' }, 403);
  }
  const deviceHash = await hashDevice(env, funnelDevice(request));
  if (!deviceHash) return reply({ error: 'enrollment_device_required' }, 400);
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip && env.ENROLLMENT_RATE_LIMITER?.limit) {
    const result = await env.ENROLLMENT_RATE_LIMITER.limit({ key: 'funnel-quick:' + ip });
    if (!result.success) return reply({ error: 'enrollment_busy' }, 429, { 'Retry-After': '60' });
  }
  const identity = await resolveAccessIdentity(request, env, url);
  const studentId = identity?.sessionAccount && identity.role === 'student' ? identity.studentId : null;
  await quickStatement(env.DB, request, url, deviceHash, new Date().toISOString(), studentId).run();
  return reply({ ok: true });
}

export async function prepareAssessmentFunnelTouch(env, request, url, id, answerHash) {
  const deviceHash = await hashDevice(env, funnelDevice(request));
  if (!deviceHash) return null;
  return env.DB.prepare(`INSERT OR IGNORE INTO enrollment_funnel_touches
    (touch_id, site, sales_tag, kind, device_hash, student_id, occurred_at)
    SELECT 'assessment:' || assessment_id, ?, ?, 'quick', ?, NULL, strftime('%Y-%m-%dT%H:%M:%fZ',submitted_at)
    FROM enrollment_quick_assessments WHERE assessment_id=? AND answer_hash=?`)
    .bind(enrollmentSite(url), funnelTag(request), deviceHash, id, answerHash);
}

const ASSESSMENT_SOURCE = `
  SELECT 'assessment:' || a.assessment_id AS assessment_id,
    CASE a.origin_host
      WHEN 'junior.mrxu.uk' THEN 'junior'
      WHEN 'senior.mrxu.uk' THEN 'senior'
      WHEN 'art.mrxu.uk' THEN 'art'
      ELSE 'main'
    END AS site,
    COALESCE(t.device_hash, 'legacy-assessment:' || a.contact_phone || ':' || a.track, 'assessment:' || a.assessment_id) AS device_hash,
    strftime('%Y-%m-%dT%H:%M:%fZ',a.submitted_at) AS submitted_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',a.booked_at) AS lead_at, a.contact_phone AS phone, a.track AS grade_band,
    t.touch_id IS NOT NULL AS has_touch
  FROM enrollment_quick_assessments a
  LEFT JOIN enrollment_funnel_touches t ON t.touch_id='assessment:' || a.assessment_id
  WHERE strftime('%Y-%m-%dT%H:%M:%fZ',a.submitted_at) BETWEEN ?1 AND ?2`;

const EMPTY_ASSESSMENT_SOURCE = 'SELECT NULL AS assessment_id, NULL AS site, NULL AS device_hash, NULL AS submitted_at,'
  + ' NULL AS lead_at, NULL AS phone, NULL AS grade_band, NULL AS has_touch WHERE 0';

const FUNNEL_SQL = assessmentSource => `
WITH assessments AS (${assessmentSource}),
legacy_guests AS (
  SELECT g.student_id AS guest_id, 'legacy-guest:' || g.phone || ':' || g.stage AS device_hash,
    strftime('%Y-%m-%dT%H:%M:%fZ',g.created_at) AS lead_at
  FROM guest_learning_profiles g
  WHERE strftime('%Y-%m-%dT%H:%M:%fZ',g.created_at) BETWEEN ?1 AND ?2
    AND NOT EXISTS (SELECT 1 FROM enrollment_funnel_guest_leads recent WHERE recent.guest_id=g.student_id)
),
guest_devices AS (
  SELECT guest_id, device_hash, lead_at FROM enrollment_funnel_guest_leads
  WHERE lead_at BETWEEN ?1 AND ?2
  UNION ALL
  SELECT guest_id, device_hash, lead_at FROM legacy_guests
),
contact_leads AS (
  SELECT d.guest_id AS lead_id, d.device_hash, d.lead_at, p.phone,
    CASE WHEN p.stage='art_culture' THEN 'art' ELSE p.stage END AS grade_band
  FROM guest_devices d JOIN guest_learning_profiles p ON p.student_id=d.guest_id
  UNION ALL
  SELECT assessment_id, device_hash, lead_at, phone, grade_band FROM assessments WHERE lead_at BETWEEN ?1 AND ?2
),
touches AS (
  SELECT t.touch_id, t.site, t.sales_tag, t.kind, t.device_hash, t.occurred_at,
    COALESCE(u.student_id, t.student_id) AS student_id, d.claimed_at
  FROM enrollment_funnel_touches t
  LEFT JOIN exam_photo_diagnoses d ON t.kind='photo' AND d.diag_id=t.touch_id
  LEFT JOIN users u ON u.role='student' AND (u.student_id=d.claimed_user_id OR u.id=d.claimed_user_id)
  WHERE t.occurred_at BETWEEN ?1 AND ?2
  UNION ALL
  SELECT d.diag_id, d.subdomain, '', 'photo', d.device_fingerprint, d.created_at,
    u.student_id, d.claimed_at
  FROM exam_photo_diagnoses d
  LEFT JOIN users u ON u.role='student' AND (u.student_id=d.claimed_user_id OR u.id=d.claimed_user_id)
  WHERE d.created_at BETWEEN ?1 AND ?2
    AND NOT EXISTS (SELECT 1 FROM enrollment_funnel_touches t WHERE t.touch_id=d.diag_id)
  UNION ALL
  SELECT guest_id, 'main', '', 'quick', device_hash, lead_at, NULL, NULL FROM legacy_guests
  UNION ALL
  SELECT assessment_id, site, '', 'quick', device_hash, submitted_at, NULL, NULL FROM assessments WHERE NOT has_touch
),
guest_accounts AS (
  SELECT g.device_hash, g.lead_at, g.lead_id, u.student_id
  FROM contact_leads g
  LEFT JOIN users u ON u.role='student' AND u.phone=g.phone AND u.grade_band=g.grade_band
  UNION
  SELECT g.device_hash, g.lead_at, g.lead_id, u.student_id
  FROM contact_leads g
  JOIN users guardian ON guardian.role='parent' AND guardian.phone=g.phone
  JOIN parent_student_links link ON link.parent_id=guardian.id
  JOIN users u ON u.role='student' AND u.id=link.student_id AND u.grade_band=g.grade_band
),
guest_leads AS (
  SELECT device_hash, lead_at, CASE WHEN COUNT(DISTINCT student_id)=1 THEN MIN(student_id) END AS student_id
  FROM guest_accounts GROUP BY lead_id,device_hash,lead_at
),
identified AS (
  SELECT device_hash, student_id FROM touches WHERE student_id IS NOT NULL
  UNION
  SELECT device_hash, student_id FROM guest_leads WHERE student_id IS NOT NULL
  UNION
  SELECT device_hash, student_id FROM enrollment_funnel_registrations
  WHERE registered_at BETWEEN ?1 AND ?2
),
devices AS (
  SELECT device_hash, CASE WHEN COUNT(DISTINCT student_id)=1 THEN MIN(student_id) END AS student_id
  FROM identified GROUP BY device_hash
),
stitched AS (
  SELECT t.*, COALESCE(t.student_id, d.student_id) AS learner_id
  FROM touches t LEFT JOIN devices d USING (device_hash)
),
ranked AS (
  SELECT *, COALESCE('student:' || learner_id, 'device:' || device_hash) AS visitor,
    ROW_NUMBER() OVER (PARTITION BY COALESCE('student:' || learner_id, 'device:' || device_hash)
      ORDER BY occurred_at, touch_id) AS attribution_rank
  FROM stitched
),
leads AS (
  SELECT student_id, MIN(lead_at) AS lead_at
  FROM (
    SELECT student_id, registered_at AS lead_at
    FROM enrollment_funnel_registrations WHERE registered_at BETWEEN ?1 AND ?2
    UNION ALL
    SELECT student_id, claimed_at FROM touches WHERE claimed_at > occurred_at AND claimed_at <= ?2
  )
  WHERE student_id IS NOT NULL
  GROUP BY student_id
),
cohort AS (
  SELECT visitor, MAX(kind='photo') AS has_photo, MAX(kind='quick') AS has_quick
  FROM ranked GROUP BY visitor
),
guest_stages AS (
  SELECT r.visitor, MIN(g.lead_at) AS lead_at
  FROM ranked r JOIN guest_leads g ON g.device_hash=r.device_hash
    AND (g.student_id IS NULL OR g.student_id=r.learner_id)
  JOIN ranked first ON first.visitor=r.visitor AND first.attribution_rank=1
  WHERE g.lead_at>=first.occurred_at
  GROUP BY r.visitor
),
stages AS (
  SELECT r.site, r.sales_tag, c.has_photo, c.has_quick,
    CASE
      WHEN g.lead_at IS NULL THEN l.lead_at
      WHEN l.lead_at IS NULL THEN g.lead_at
      ELSE MIN(l.lead_at,g.lead_at)
    END AS lead_at,
    (SELECT MIN(s.granted_at) FROM user_subscriptions s
      JOIN users u ON u.id=s.account_id AND u.role='student'
      WHERE u.student_id=r.learner_id AND COALESCE(s.plan_code,s.plan_id) NOT IN ('free','trial')) AS opened_at
  FROM ranked r JOIN cohort c USING (visitor)
  LEFT JOIN guest_stages g USING (visitor)
  LEFT JOIN leads l ON l.student_id=r.learner_id AND l.lead_at>=r.occurred_at
  WHERE r.attribution_rank=1
)
SELECT site, sales_tag, COUNT(*) AS diagnosed_count, SUM(has_photo) AS photo_count,
  SUM(has_quick) AS quick_count, COUNT(lead_at) AS lead_count,
  SUM(CASE WHEN opened_at BETWEEN lead_at AND ?2 THEN 1 ELSE 0 END) AS opened_count
FROM stages GROUP BY site,sales_tag ORDER BY site,sales_tag`;

function rate(numerator, denominator) {
  return denominator ? Math.round(numerator / denominator * 10000) / 100 : null;
}

function totals(rows) {
  const stages = { diagnosedCount: 0, photoCount: 0, quickCount: 0, leadCount: 0, openedCount: 0 };
  for (const row of rows) {
    stages.diagnosedCount += Number(row.diagnosed_count);
    stages.photoCount += Number(row.photo_count);
    stages.quickCount += Number(row.quick_count);
    stages.leadCount += Number(row.lead_count);
    stages.openedCount += Number(row.opened_count);
  }
  return { ...stages, touchToLead: rate(stages.leadCount, stages.diagnosedCount),
    leadToOpened: rate(stages.openedCount, stages.leadCount), touchToOpened: rate(stages.openedCount, stages.diagnosedCount) };
}

export async function enrollmentFunnelSummary(db, date = new Date()) {
  const asOf = date.toISOString();
  const assessmentTable = await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='enrollment_quick_assessments'").first();
  const sql = FUNNEL_SQL(assessmentTable ? ASSESSMENT_SOURCE : EMPTY_ASSESSMENT_SOURCE);
  const windows = await Promise.all([7, 30].map(async days => {
    const since = new Date(date.getTime() - days * DAY_MS).toISOString();
    const { results = [] } = await db.prepare(sql).bind(since, asOf).all();
    const operations=await periodOperations(db,since,asOf);
    return { days, since, operations, totals: totals(results), sites: SITES.map(site => {
      const rows = results.filter(row => row.site === site);
      return { site, ...totals(rows), tags: rows.map(row => ({ tag: row.sales_tag || null, ...totals([row]) })) };
    }) };
  }));
  return { ok: true, asOf, windows };
}

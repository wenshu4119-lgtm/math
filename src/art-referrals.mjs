import { referralTrialCards, referralTrialQuestions } from './referral-trial-data.mjs';
import { renderReferralHandout } from './referral-handout.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';

const PUBLIC = '/api/public/referrals/';
const ADMIN = '/api/admin/referrals';
const ART = 'art.mrxu.uk';
const BASE = 'https://art.mrxu.uk/';
const COOKIE = '__Host-art-referral';
const HANDOUT = PUBLIC + 'handout';
const TTL = 90 * 86400;
const REVISION = 1;
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const codePattern = /^[A-Z][A-Z0-9_-]{2,23}$/;
const idPattern = /^[A-Za-z0-9_-]{22}$/;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const publicActions = new Set(['session', 'diagnose', 'trial', 'grade', 'share', 'lead']);
const selectSubjects = new Set(['geo', 'politics', 'chem', 'bio']);
const leadStatuses = new Set(['pending', 'visited', 'enrolled']);
const developmentHosts = new Set(['localhost', '127.0.0.1']);
const hex = value => Array.from(new Uint8Array(value), byte => byte.toString(16).padStart(2, '0')).join('');

export function isArtReferralPath(path) {
  return path.startsWith(PUBLIC) || path === ADMIN || path.startsWith(ADMIN + '/');
}

function randomKey(size) {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(size))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function tokenHash(value) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function text(value, maximum, label, required = true) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if ((required && !clean) || Array.from(clean).length > maximum || /[\u0000-\u001f\u007f]/.test(clean)) {
    fail(400, 'invalid_fields', '请检查' + label + '。');
  }
  return clean;
}

function chosenSubjects(subjects) {
  if (!Array.isArray(subjects) || subjects.length !== 3 || new Set(subjects).size !== 3 ||
      subjects.filter(key => key === 'hist' || key === 'phys').length !== 1 ||
      subjects.filter(key => selectSubjects.has(key)).length !== 2) {
    fail(400, 'invalid_subjects', '请从物理、历史选一科，再从其余四科选两科。');
  }
  return subjects;
}

function score(value, optional) {
  if (optional && (value === null || value === undefined || value === '')) return null;
  if (!Number.isInteger(value) || value < 0 || value > 750) {
    fail(400, 'invalid_score', '请输入 0 至 750 的整数总分。');
  }
  return value;
}

function scores(body, optional = false) {
  const currentScore = score(body.currentScore, optional);
  const targetScore = score(body.targetScore, optional);
  if ((currentScore === null) !== (targetScore === null) || targetScore < currentScore) {
    fail(400, 'invalid_score', '请同时填写当前总分和目标总分，目标须不低于当前总分。');
  }
  return { currentScore, targetScore };
}

function currentToken(request) {
  const candidates = (request.headers.get('Cookie') || '').split(';').map(piece => piece.trim())
    .filter(piece => piece.startsWith(COOKIE + '='));
  const value = candidates.length === 1 ? candidates[0].slice(COOKIE.length + 1) : '';
  return tokenPattern.test(value) ? value : null;
}

async function lookupVisitor(db, token, now) {
  if (!token) return null;
  return db.prepare(`SELECT visitor_id,channel_code,via_visitor_id,expires_at
    FROM referral_visitors WHERE token_hash=? AND expires_at>?`).bind(await tokenHash(token), now).first();
}

export function readArtReferralVisitor(db, request, now) {
  return lookupVisitor(db, currentToken(request), now);
}

function visitStatement(db, visitor, event, meta = {}) {
  return db.prepare(`INSERT INTO referral_events(id,channel_code,via_visitor_id,visitor_id,event_type,meta_json)
    SELECT ?,channel_code,via_visitor_id,visitor_id,?,? FROM referral_visitors WHERE visitor_id=?
    ON CONFLICT DO NOTHING`).bind(randomKey(16), event, JSON.stringify(meta), visitor.visitor_id);
}

export async function activeArtReferralCode(db, value) {
  const requested = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!codePattern.test(requested)) return null;
  const channel = await db.prepare("SELECT channel_code FROM referral_channels WHERE channel_code=? AND status='active'")
    .bind(requested).first();
  return channel?.channel_code ?? null;
}

async function establishVisitor(db, request, body, now) {
  let token = currentToken(request);
  let visitor = await lookupVisitor(db, token, now);
  const origin = visitor?.channel_code ? null : await activeArtReferralCode(db, body.ref);
  const via = origin && typeof body.via === 'string' && idPattern.test(body.via) && await db.prepare(`SELECT visitor_id FROM referral_visitors
    WHERE visitor_id=? AND channel_code=? AND expires_at>?`).bind(body.via, origin, now).first();
  if (!visitor) {
    token = randomKey(32);
    const visitorId = randomKey(16);
    await db.prepare(`INSERT INTO referral_visitors(visitor_id,token_hash,channel_code,via_visitor_id,expires_at)
      VALUES(?,?,?,?,?)`).bind(visitorId, await tokenHash(token), origin, via?.visitor_id ?? null, now + TTL).run();
    visitor = await lookupVisitor(db, token, now);
  } else if (origin) {
    await db.prepare(`UPDATE referral_visitors SET
      channel_code=(SELECT channel_code FROM referral_channels WHERE channel_code=? AND status='active'),
      via_visitor_id=?,expires_at=?
      WHERE visitor_id=? AND channel_code IS NULL AND EXISTS
        (SELECT 1 FROM referral_channels WHERE channel_code=? AND status='active')`)
      .bind(origin, via?.visitor_id ?? null, now + TTL, visitor.visitor_id, origin).run();
    visitor = await lookupVisitor(db, token, now);
  }
  const channel = visitor.channel_code ? await db.prepare(`SELECT channel_code AS code, org_name AS orgName
    FROM referral_channels WHERE channel_code=?`).bind(visitor.channel_code).first() : null;
  await visitStatement(db, visitor, 'visit').run();
  return { body: { visitorId: visitor.visitor_id, originRef: visitor.channel_code, channel },
    cookie: `${COOKIE}=${token}; Max-Age=${visitor.expires_at - now}; Path=/; HttpOnly; Secure; SameSite=Lax` };
}

function trialSource(kind, subject) {
  return kind === 'questions' ? referralTrialQuestions[subject] : referralTrialCards;
}

function publicItem(item) {
  const { id, prompt, options, title, context, lesson } = item;
  return { id, prompt, options, ...(title && { title, context, lesson }) };
}

async function openTrial(db, visitor, body) {
  const { kind } = body;
  if (kind !== 'questions' && kind !== 'cards') fail(400, 'invalid_trial', '请选择指定体验。');
  const subject = kind === 'cards' ? '' : body.subject;
  if (kind === 'questions' && (typeof subject !== 'string' || !Object.hasOwn(referralTrialQuestions, subject))) {
    fail(400, 'invalid_trial', '请选择体验科目。');
  }
  const rows = trialSource(kind, subject);
  const params = [visitor.visitor_id, kind, subject, REVISION];
  await db.prepare(`INSERT INTO referral_trials(id,visitor_id,kind,subject,revision)
    VALUES(?,?,?,?,?) ON CONFLICT(visitor_id,kind,subject,revision) DO NOTHING`).bind(randomKey(16), ...params).run();
  const attempt = await db.prepare(`SELECT id,result_json FROM referral_trials
    WHERE visitor_id=? AND kind=? AND subject=? AND revision=?`).bind(...params).first();
  return { attemptId: attempt.id, items: rows.map(publicItem),
    ...(attempt.result_json && { result: JSON.parse(attempt.result_json) }) };
}

async function gradeTrial(db, visitor, body) {
  if (!idPattern.test(body.attemptId || '')) fail(400, 'invalid_trial', '请重新打开体验。');
  const attempt = await db.prepare(`SELECT id,kind,subject,revision,result_json FROM referral_trials
    WHERE id=? AND visitor_id=?`).bind(body.attemptId, visitor.visitor_id).first();
  if (!attempt || attempt.revision !== REVISION) fail(404, 'trial_not_found', '请重新打开体验。');
  if (attempt.result_json) return { result: JSON.parse(attempt.result_json) };
  const rows = trialSource(attempt.kind, attempt.subject);
  const answers = body.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers) || Object.keys(answers).length !== rows.length ||
      rows.some(item => !Object.hasOwn(answers, item.id) || !Number.isInteger(answers[item.id]) ||
        answers[item.id] < 0 || answers[item.id] >= item.options.length)) {
    fail(400, 'invalid_answers', '请选择每道题的答案。');
  }
  const items = rows.map(({ id, answer, options, hook, model, steps, card, reason }) => ({
    id, selected: answers[id], answer,
    correct: gradeAnswerSmart(String.fromCharCode(65 + answers[id]), String.fromCharCode(65 + answer), {
      choice: true, maxChoice: String.fromCharCode(64 + options.length)
    }).correct,
    ...(attempt.kind === 'questions' ? { detail: { hook, model, steps, card } } : { reason })
  }));
  const result = { total: rows.length, correct: items.filter(item => item.correct).length, items };
  await db.batch([db.prepare(`UPDATE referral_trials SET result_json=? WHERE id=? AND visitor_id=? AND result_json IS NULL`)
    .bind(JSON.stringify(result), attempt.id, visitor.visitor_id),
  visitStatement(db, visitor, attempt.kind === 'questions' ? 'trial_question' : 'trial_card', { subject: attempt.subject })]);
  const committed = await db.prepare('SELECT result_json FROM referral_trials WHERE id=? AND visitor_id=?')
    .bind(attempt.id, visitor.visitor_id).first();
  return { result: JSON.parse(committed.result_json) };
}

async function diagnose(db, visitor, body) {
  const subjects = chosenSubjects(body.subjects);
  const { currentScore, targetScore } = scores(body);
  const gap = targetScore - currentScore;
  const first = Math.round(gap * 2 / 3);
  await visitStatement(db, visitor, 'diagnose', { subjects }).run();
  return { plan: { subjects, currentScore, targetScore, gap,
    rounds: [{ days: 120, gain: first, score: currentScore + first }, { days: 60, gain: gap - first, score: targetScore }] } };
}

async function share(db, visitor, body) {
  const audience = body.audience;
  if (audience !== 'child' && audience !== 'parent') fail(400, 'invalid_share', '请选择分享方式。');
  const link = new URL(BASE);
  if (visitor.channel_code) {
    link.searchParams.set('ref', visitor.channel_code);
    link.searchParams.set('via', visitor.visitor_id);
  }
  if (audience === 'child') link.hash = 'trial';
  await visitStatement(db, visitor, 'share_click', { audience }).run();
  const message = audience === 'child' ? '先试做 3 道艺考文化课基础题，交卷就能看分步讲解。' :
    '给艺考家庭的文化课消灯体验。可测算提分路径、试做基础题，也能看家长日报和周报样张。';
  return { url: link.href, copy: message + '\n' + link.href };
}

async function captureLead(db, visitor, body) {
  const student = text(body.studentName, 32, '学生称呼');
  const subjects = chosenSubjects(body.subjects);
  const { currentScore, targetScore } = scores(body, true);
  const phone = typeof body.parentPhone === 'string' ? body.parentPhone.trim() : '';
  if (!/^1[3-9]\d{9}$/.test(phone)) fail(400, 'invalid_phone', '请输入有效的 11 位手机号。');
  await db.batch([db.prepare(`INSERT INTO referral_leads
    (id,channel_code,via_visitor_id,visitor_id,student_name,selected_subjects,current_score,target_score,parent_phone)
    SELECT ?,channel_code,via_visitor_id,visitor_id,?,?,?,?,? FROM referral_visitors WHERE visitor_id=?
    ON CONFLICT(visitor_id) DO NOTHING`).bind(randomKey(16), student, JSON.stringify(subjects), currentScore,
    targetScore, phone, visitor.visitor_id), visitStatement(db, visitor, 'lead_submit')]);
  const lead = await db.prepare('SELECT id FROM referral_leads WHERE visitor_id=?').bind(visitor.visitor_id).first();
  return { leadId: lead.id, handoutUrl: HANDOUT };
}

const handlers = { diagnose, trial: openTrial, grade: gradeTrial, share, lead: captureLead };

function mapChannel(row) {
  return {
    id: row.id, code: row.channel_code ?? 'DIRECT', teacherName: row.teacher_name, orgName: row.org_name,
    remark: row.remark, status: row.status, createdAt: row.created_at, isDirect: row.channel_code === null,
    stats: Object.fromEntries(['visit','diagnose','trial_card','trial_question','share_click','secondary','lead_submit','enrolled',
      'trial_3d_visit','trial_3d_secondary','trial_3d_register']
      .map(key => [key, Number(row[key] || 0)]))
  };
}

async function channels(db) {
  const { results } = await db.prepare(`WITH events AS (
    SELECT channel_code, SUM(event_type='visit') visit, SUM(event_type='diagnose') diagnose,
      SUM(event_type='trial_card') trial_card, SUM(event_type='trial_question') trial_question,
      SUM(event_type='share_click') share_click, SUM(event_type='visit' AND via_visitor_id IS NOT NULL) secondary
    FROM referral_events GROUP BY channel_code
  ), leads AS (
    SELECT channel_code,COUNT(*) lead_submit,SUM(follow_status='enrolled') enrolled FROM referral_leads GROUP BY channel_code
  ), channels AS (
    SELECT id,channel_code,teacher_name,org_name,remark,status,created_at FROM referral_channels
    UNION ALL SELECT 'direct',NULL,'自然到访','艺考招生页','','active',NULL
  ) SELECT c.*, e.visit,e.diagnose,e.trial_card,e.trial_question,e.share_click,e.secondary,l.lead_submit,l.enrolled
    FROM channels c LEFT JOIN events e ON e.channel_code IS c.channel_code LEFT JOIN leads l ON l.channel_code IS c.channel_code
    ORDER BY c.created_at DESC,c.id DESC`).all();
  let guestTrials = [];
  try {
    ({ results: guestTrials } = await db.prepare(`SELECT channel_code, COUNT(*) AS trial_3d_visit,
      COUNT(via_visitor_id) AS trial_3d_secondary, COUNT(registered_at) AS trial_3d_register
      FROM guest_trial_sessions GROUP BY channel_code`).all());
  } catch (error) {
    if (!/no such table.*guest_trial_sessions/i.test(error.message || '')) throw error;
  }
  const byCode = new Map(guestTrials.map(row => [row.channel_code, row]));
  return results.map(row => mapChannel({ ...row, ...byCode.get(row.channel_code) }));
}

const PAGE = 30;
async function leadsFor(db, code, offset) {
  const { results } = await db.prepare(`SELECT * FROM referral_leads WHERE channel_code IS ?
    ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`).bind(code, PAGE + 1, offset).all();
  const leads = results.slice(0, PAGE);
  if (!leads.length) return { leads: [], hasMore: false };
  const parents = JSON.stringify(leads.filter(row => row.via_visitor_id).map(row => [row.id, row.via_visitor_id]));
  const chain = parents === '[]' ? { results: [] } : await db.prepare(`WITH RECURSIVE chain(lead_id,visitor_id,depth) AS (
    SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),1 FROM json_each(?)
    UNION ALL SELECT c.lead_id,v.via_visitor_id,c.depth+1 FROM chain c JOIN referral_visitors v ON v.visitor_id=c.visitor_id
      WHERE c.depth<20 AND v.via_visitor_id IS NOT NULL AND v.channel_code IS ?
  ) SELECT c.lead_id,c.visitor_id,c.depth,l.student_name AS name FROM chain c
    LEFT JOIN referral_leads l ON l.visitor_id=c.visitor_id AND l.channel_code IS ? ORDER BY depth DESC`).bind(parents, code, code).all();
  return { hasMore: results.length > PAGE, leads: leads.map(row => {
    const route = chain.results.filter(item => item.lead_id === row.id);
    return { id: row.id, studentName: row.student_name, subjects: JSON.parse(row.selected_subjects),
      currentScore: row.current_score, targetScore: row.target_score, parentPhone: row.parent_phone,
      status: row.follow_status, createdAt: row.created_at, viaVisitorId: row.via_visitor_id,
      viaName: route.at(-1)?.name ?? null, viaSequence: route.length,
      chain: route.map(item => ({ visitorId: item.visitor_id, name: item.name })) };
  }) };
}

async function adminRequest(request, env, url, db, services, respond) {
  const actor = await services.resolveAccessIdentity(request, env, url);
  if (!actor || actor.role !== 'admin' || actor.trial || actor.shared) {
    return respond({ error: 'admin_required' }, actor ? 403 : 401);
  }
  if (url.pathname === ADMIN && request.method === 'GET') {
    const list = await channels(db);
    const selectedCode = url.searchParams.get('channel');
    if (!selectedCode) return respond({ ok: true, channels: list });
    const channel = list.find(item => item.code === selectedCode);
    if (!channel) return respond({ error: 'channel_not_found' }, 404);
    const offset = url.searchParams.get('offset') || '0';
    if (!/^\d{1,6}$/.test(offset)) return respond({ error: 'invalid_offset' }, 400);
    return respond({ ok: true, channels: list, channel, ...(await leadsFor(db, channel.isDirect ? null : channel.code, Number(offset))) });
  }
  if (url.pathname === ADMIN && request.method === 'POST') {
    const body = await services.readJsonBody(request, 4096);
    const teacherName = text(body?.teacherName, 32, '老师姓名');
    const orgName = text(body?.orgName, 64, '学校或画室名');
    const remark = text(body?.remark, 180, '备注', false);
    const id = randomKey(16);
    const code = 'T_' + hex(crypto.getRandomValues(new Uint8Array(5))).toUpperCase();
    await db.prepare(`INSERT INTO referral_channels(id,channel_code,teacher_name,org_name,remark)
      VALUES(?,?,?,?,?)`).bind(id, code, teacherName, orgName, remark).run();
    return respond({ ok: true, channel: { id, code, teacherName, orgName, remark, status: 'active' } }, 201);
  }
  const leadId = /^\/api\/admin\/referrals\/leads\/([A-Za-z0-9_-]{22})$/.exec(url.pathname)?.[1];
  if (leadId && request.method === 'PATCH') {
    const body = await services.readJsonBody(request, 2048);
    if (!leadStatuses.has(body?.status)) return respond({ error: 'invalid_status' }, 400);
    const write = await db.prepare('UPDATE referral_leads SET follow_status=? WHERE id=?').bind(body.status, leadId).run();
    return write.meta.changes ? respond({ ok: true, status: body.status }) : respond({ error: 'lead_not_found' }, 404);
  }
  return respond({ error: 'route_not_found' }, 404);
}

export async function handleArtReferral(request, env, url, services) {
  const respond = (body, status = 200, headers = {}) => services.reply(body, status, { ...PRIVATE, ...headers });
  const publicRequest = url.pathname.startsWith(PUBLIC);
  if (!(developmentHosts.has(url.hostname) || url.hostname === (publicRequest ? ART : 'mrxu.uk'))) {
    return respond({ error: 'route_not_found' }, 404);
  }
  if (!services.sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return respond({ error: 'origin_not_allowed' }, 403);
  }
  if (!env.DB) return respond({ error: 'referral_unavailable' }, 503);
  const db = env.DB.withSession?.('first-primary') ?? env.DB;
  try {
    if (!publicRequest) return await adminRequest(request, env, url, db, services, respond);
    if (url.pathname === HANDOUT) {
      if (!['GET','HEAD'].includes(request.method)) return respond({ error: 'method_not_allowed' }, 405, { Allow: 'GET, HEAD' });
      const visitor = await lookupVisitor(db, currentToken(request), Math.floor(Date.now() / 1000));
      const lead = visitor && await db.prepare('SELECT 1 FROM referral_leads WHERE visitor_id=?').bind(visitor.visitor_id).first();
      if (!lead) return respond({ error: 'referral_lead_required', message: '请先提交预约。' }, 401);
      return new Response(request.method === 'HEAD' ? null : renderReferralHandout(), {
        headers: { ...PRIVATE, 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'" }
      });
    }
    const action = url.pathname.slice(PUBLIC.length);
    if (!publicActions.has(action)) return respond({ error: 'route_not_found' }, 404);
    if (request.method !== 'POST') return respond({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
    if (!/^application\/json(?:[;\s]|$)/i.test(request.headers.get('Content-Type') || '')) {
      return respond({ error: 'invalid_content_type' }, 415);
    }
    const source = request.headers.get('CF-Connecting-IP') || 'unavailable';
    const limit = env.ENROLLMENT_RATE_LIMITER;
    if (limit && !(await limit.limit({ key: 'art-referral:' + action + ':' + source })).success) {
      return respond({ error: 'rate_limited', message: '操作过于频繁，请稍后重试。' }, 429, { 'Retry-After': '60' });
    }
    const now = Math.floor(Date.now() / 1000);
    const body = await services.readJsonBody(request, 4096);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return respond({ error: 'invalid_fields' }, 400);
    if (action === 'session') {
      const assigned = await establishVisitor(db, request, body, now);
      return respond({ ok: true, ...assigned.body }, 200, { 'Set-Cookie': assigned.cookie });
    }
    const visitor = await lookupVisitor(db, currentToken(request), now);
    if (!visitor) return respond({ error: 'referral_session_required', message: '请重新打开体验页。' }, 401);
    return respond({ ok: true, ...await handlers[action](db, visitor, body) });
  } catch (error) {
    if (error instanceof SyntaxError) return respond({ error: 'invalid_json', message: '请检查输入。' }, 400);
    if (Number.isSafeInteger(error.status) && error.status < 500) {
      return respond({ error: error.code || 'invalid_request', message: error.code ? error.message : '请检查输入。' }, error.status);
    }
    console.error('Art referral request failed', error?.name ?? 'Error');
    return respond({ error: 'referral_unavailable', message: '体验暂不可用，请稍后再试。' }, 503);
  }
}

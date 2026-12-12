import { ownershipSchema, linkTrialStatements, trialFor } from './trial-ownership.mjs';
import { guestCourseDatabase } from './art-guest-course-db.mjs';
import * as defaultContent from './art-guest-trial-content.mjs';
import { activeArtReferralCode, readArtReferralVisitor } from './art-referrals.mjs';
import { cookieSession, sessionCookie } from './unified-account-api.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';
import { registerAccount } from '../unified-account-store.mjs';

const PREFIX = '/api/art/guest-trial/';
const REGISTER = '/api/auth/register-from-trial';
const COOKIE = 'mrxu_art_trial';
const DAY = 86_400_000;
const ATTRIBUTION_DAYS = 90;
const HOSTS = new Set(['art.mrxu.uk', 'mrxu.uk', 'localhost', '127.0.0.1']);
const DAILY = { recitation: 6, foundation: 9 };
const INITIAL_UNSTARTED_POINTS = 1861;
const EXAMS = new Set(['recitation', 'foundation', 'review', 'weekly', 'mock']);
const ACTIONS = new Set(['session', 'begin', 'bind', 'subjects', 'study', 'learned', 'start', 'submit', 'cancel']);
const DEFAULT_SUBJECTS = ['hist', 'geo', 'politics'];
const REQUIRED_SUBJECTS = ['cn', 'math', 'en'];
const ELECTIVES = ['geo', 'politics', 'chem', 'bio'];
const PRIVATE = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
const encoder = new TextEncoder();
const hasExpired = (row, now) => now > row.expires_at;
const trialIdValid = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);
const validRecovery = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
const newId = () => crypto.randomUUID().replaceAll('-', '');
const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const newVisitorId = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
  .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

export function isArtGuestTrialPath(path) {
  return path === REGISTER || path.startsWith(PREFIX);
}

export async function serveArtGuestTrial(request, env, url) {
  if (url.hostname === 'art.mrxu.uk' && ['/', '/index.html'].includes(url.pathname) &&
      ['GET', 'HEAD'].includes(request.method) && (url.searchParams.has('report') || url.searchParams.has('sample'))) {
    const target = new URL('https://mrxu.uk/exam-photo-diagnosis?track=art');
    const key = url.searchParams.has('report') ? 'report' : 'sample';
    target.searchParams.set(key, url.searchParams.get(key));
    return new Response(null, { status: 302, headers: { ...PRIVATE, Location: target.href } });
  }
  const localOrMain = url.hostname !== 'art.mrxu.uk' && HOSTS.has(url.hostname);
  const entry = localOrMain ? /^\/art\/?$/.test(url.pathname)
    : ['/', '/index.html', '/art', '/art/'].includes(url.pathname);
  if (!HOSTS.has(url.hostname) || !entry || !['GET', 'HEAD'].includes(request.method) || !env.ASSETS?.fetch ||
      ['login', 'register'].includes(url.searchParams.get('mode'))) return null;
  const asset = await env.ASSETS.fetch(new Request(new URL('/public/art-guest-trial', url), { method: request.method }));
  if (!asset.ok) return asset;
  const headers = new Headers(asset.headers);
  for (const [name, value] of Object.entries(PRIVATE)) headers.set(name, value);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; script-src 'self' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; font-src https://cdnjs.cloudflare.com; img-src 'self' blob: data:; connect-src 'self' https://cdnjs.cloudflare.com; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  headers.delete('ETag');
  headers.delete('Last-Modified');
  return new Response(request.method === 'HEAD' ? null : asset.body, { status: asset.status, headers });
}

function fail(status, code, message, extra = {}) {
  throw Object.assign(new Error(message), { status, code, extra });
}

function selectedSubjects(subjects) {
  if (!Array.isArray(subjects) || subjects.length !== 3 || new Set(subjects).size !== 3 ||
      subjects.filter(key => key === 'hist' || key === 'phys').length !== 1 ||
      subjects.filter(key => ELECTIVES.includes(key)).length !== 2) {
    fail(400, 'invalid_subjects', '请从历史、物理中选一科，再从其余四科中选两科。');
  }
  return [subjects.find(key => key === 'hist' || key === 'phys'), ...ELECTIVES.filter(key => subjects.includes(key))];
}

async function digest(value) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function signingKey(env) {
  const secret = env.ART_GUEST_TRIAL_SECRET || env.QBANK_PROOF_SECRET;
  if (!secret) fail(503, 'TRIAL_UNAVAILABLE', '体验暂时无法开启，请稍后再试。');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function signedData(id) {
  return encoder.encode('art-guest-trial:v1:' + id);
}

async function readTrialCookie(request, env) {
  const values = (request.headers.get('Cookie') || '').split(';').map(part => part.trim())
    .filter(part => part.startsWith(COOKIE + '=')).map(part => part.slice(COOKIE.length + 1));
  if (values.length !== 1) return null;
  const [id, signature, extra] = values[0].split('.');
  if (extra !== undefined || !trialIdValid(id) || !validRecovery(signature)) return null;
  const key = await signingKey(env);
  const bytes = Uint8Array.from(signature.match(/../g), pair => Number.parseInt(pair, 16));
  return await crypto.subtle.verify('HMAC', key, bytes, signedData(id)) ? id : null;
}

async function trialCookie(env, url, id) {
  const key = await signingKey(env);
  const signature = hex(await crypto.subtle.sign('HMAC', key, signedData(id)));
  const domain = url.hostname.endsWith('mrxu.uk') ? '; Domain=mrxu.uk' : '';
  const secure = domain || url.protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${id}.${signature}; Path=/; Max-Age=${ATTRIBUTION_DAYS * 86_400}; HttpOnly; SameSite=Lax${domain}${secure}`;
}

async function rateLimit(request, env, key) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!env.ENROLLMENT_RATE_LIMITER || !ip) return;
  const { success } = await env.ENROLLMENT_RATE_LIMITER.limit({ key: `art-guest-${key}:${ip}` });
  if (!success) fail(429, 'TRIAL_RATE_LIMITED', '操作过于频繁，请稍后再试。');
}

async function attribution(db, request, body, now) {
  const legacy = await readArtReferralVisitor(db, request, Math.floor(now / 1000));
  const channelCode = legacy?.channel_code || await activeArtReferralCode(db, body.ref);
  const via = typeof body.via === 'string' ? body.via : '';
  if (legacy?.channel_code) return { channelCode, viaVisitorId: legacy.via_visitor_id || null };
  const parent = channelCode && /^[A-Za-z0-9_-]{22}$/.test(via) ? await db.prepare(`SELECT visitor_id
    FROM referral_visitors WHERE visitor_id=? AND channel_code=? AND expires_at>?`)
    .bind(via, channelCode, Math.floor(now / 1000)).first() : null;
  return { channelCode, viaVisitorId: parent?.visitor_id || null };
}

const byTrial = (db, trialId) => trialFor(db,'trial_id',trialId);
const byAccount = (db, accountId) => trialFor(db,'account_id',accountId);
const byRecovery = (db, hash) => trialFor(db,'recovery_hash',hash);
const byAttempt = (db, row, attemptId) => db.prepare('SELECT * FROM guest_trial_attempts WHERE trial_id=? AND attempt_id=?')
  .bind(row.trial_id, attemptId).first();

export async function readArtGuestCourseSession(request, env, url, db) {
  if (!HOSTS.has(url.hostname)) fail(404, 'route_not_found', '找不到体验课程。');
  const cookieId = await readTrialCookie(request, env);
  const actor = await cookieSession(request, db);
  const row = (actor?.role === 'student' ? await byAccount(db, actor.accountId) : null) ||
    (cookieId ? await byTrial(db, cookieId) : null);
  if (!row) fail(401, 'TRIAL_SESSION_REQUIRED', '请重新打开体验页。');
  if (row.account_id && row.account_id !== actor?.accountId) {
    fail(401, 'TRIAL_LOGIN_REQUIRED', '请使用已注册的手机号和密码登录。');
  }
  return row;
}

async function hasSubmittedTrial(db,id) {
  if (await db.prepare("SELECT 1 FROM guest_trial_attempts WHERE trial_id=? AND status='submitted' LIMIT 1").bind(id).first()) return true;
  try {
    return Boolean(await db.prepare(`SELECT 1 FROM guest_course_art_quiz_attempts WHERE student_id=?
      AND result_json IS NOT NULL AND state IN ('active','submitted') LIMIT 1`).bind('guest_course_'+id).first());
  } catch (error) {
    if (/no such table: guest_course_art_quiz_attempts/i.test(error.message)) return false;
    throw error;
  }
}

async function linkExistingTrial(db,row,actor,now) {
  if (!actor?.accountId || actor.role!=='student' || actor.shared || actor.trial)
    fail(401,'TRIAL_LOGIN_REQUIRED','请先登录学生账号。');
  if (row.account_id) {
    if (row.account_id!==actor.accountId) fail(409,'TRIAL_BIND_CONFLICT','这份体验已绑定另一账号。');
    return row;
  }
  await db.prepare(ownershipSchema).run();
  await db.batch(linkTrialStatements(db,{trialId:row.trial_id,now,selectedSubjects:JSON.parse(row.selected_subjects)},actor.accountId));
  return byTrial(db,row.trial_id);
}

async function establish(db, request, env, body, now, row, begin) {
  if (body.recovery !== undefined && !validRecovery(body.recovery)) fail(400, 'invalid_recovery', '体验凭据格式无效。');
  const recoveryHash = body.recovery ? await digest('art-guest-recovery:' + body.recovery) : null;
  if (!row && recoveryHash) row = await byRecovery(db, recoveryHash);
  if (!row && !begin) return null;
  if (!row) {
    await rateLimit(request, env, 'new');
    await signingKey(env);
    const id = newId();
    const visitorId = newVisitorId();
    const lock = now + ATTRIBUTION_DAYS * DAY;
    const { channelCode, viaVisitorId } = await attribution(db, request, body, now);
    try {
      await db.batch([
        db.prepare(`INSERT INTO referral_visitors(visitor_id,token_hash,channel_code,via_visitor_id,expires_at)
          VALUES(?,?,?,?,?)`).bind(visitorId, randomToken(), channelCode, viaVisitorId, Math.ceil(lock / 1000)),
        db.prepare(`INSERT INTO guest_trial_sessions(trial_id,recovery_hash,started_at,expires_at,locked_until,
          visitor_id,channel_code,via_visitor_id,selected_subjects) VALUES(?,?,?,?,?,?,?,?,?)`)
          .bind(id, recoveryHash, now, now + 3 * DAY, lock, visitorId, channelCode, viaVisitorId, JSON.stringify(DEFAULT_SUBJECTS))
      ]);
    } catch (error) {
      if (!recoveryHash || !/UNIQUE.*guest_trial_sessions\.recovery_hash/i.test(error.message || '')) throw error;
      return byRecovery(db, recoveryHash);
    }
    return byTrial(db, id);
  }
  if (!begin || row.account_id || row.channel_code || now >= row.locked_until || !body.ref) return row;
  const { channelCode, viaVisitorId } = await attribution(db, request, body, now);
  if (!channelCode || viaVisitorId === row.visitor_id) return row;
  await db.batch([
    db.prepare(`UPDATE guest_trial_sessions SET channel_code=?,via_visitor_id=?,revision=revision+1
      WHERE trial_id=? AND channel_code IS NULL AND account_id IS NULL AND locked_until>?`)
      .bind(channelCode, viaVisitorId, row.trial_id, now),
    db.prepare(`UPDATE referral_visitors SET channel_code=?,via_visitor_id=? WHERE visitor_id=? AND channel_code IS NULL
      AND EXISTS (SELECT 1 FROM guest_trial_sessions WHERE trial_id=? AND channel_code=? AND via_visitor_id IS ?)`)
      .bind(channelCode, viaVisitorId, row.visitor_id, row.trial_id, channelCode, viaVisitorId)
  ]);
  return byTrial(db, row.trial_id);
}

function getProgress(row) {
  return { days: {}, lights: {}, wrong: {}, active: null, lastDay: 1, ...JSON.parse(row.progress_json) };
}

function currentDay(row, progress, now) {
  if (row.account_id) return Math.min(3, (progress.registeredDay || progress.lastDay) + Math.max(0, Math.floor((now - row.registered_at) / DAY)));
  if (hasExpired(row, now)) return progress.lastDay;
  return Math.max(1, Math.min(3, 1 + Math.floor((now - row.started_at) / DAY)));
}

function dayKey(row, day) {
  return day + ':' + JSON.parse(row.selected_subjects).slice().sort().join(',');
}

function state(row, now, actor, progress = getProgress(row)) {
  const day = currentDay(row, progress, now);
  const counts = { green: 0, yellow: 0, red: 0, gray: INITIAL_UNSTARTED_POINTS };
  for (const value of Object.values(progress.lights)) {
    // Legacy trial records used yellow for reading a single point without an answer.
    if (value !== 'red' && value !== 'green') continue;
    counts[value]++;
    counts.gray--;
  }
  const daily = progress.days[dayKey(row, day)] || {};
  return {
    trialId: row.trial_id, visitorId: row.visitor_id, channelCode: row.channel_code,
    selectedSubjects: JSON.parse(row.selected_subjects), startedAt: row.started_at, expiresAt: row.expires_at, serverNow: now,
    status: row.account_id ? 'registered' : hasExpired(row, now) ? 'expired' : 'active', day, lights: counts,
    tasks: Object.fromEntries(Object.entries(DAILY).map(([kind, total]) => [kind,
      { passed: daily[kind]?.passed || 0, total, learned: !!daily[kind]?.learned }])),
    wrongCount: Object.keys(progress.wrong).length, wrongCardCount: Object.values(progress.wrong).filter(item => item.kind === 'recitation').length,
    activeAttempt: progress.active &&
      { attemptId: progress.active.id, kind: progress.active.kind, ...(progress.active.onlyCards && { onlyCards: true }) },
    ...(row.account_id && actor && { account: { accountId: actor.accountId, studentId: actor.studentId, studentName: actor.displayName } })
  };
}

function requireNoAttempt(progress) {
  if (progress.active) fail(409, 'ASSESSMENT_IN_PROGRESS', '请先交卷或退出正在进行的闭卷检测。', {
    attemptId: progress.active.id, kind: progress.active.kind
  });
}

function rejectSandboxQuiz(db, row) {
  return rejectOtherArtQuiz(guestCourseDatabase(db), 'guest_course_' + row.trial_id, 'guest');
}

async function checkGuestStudyAccess(db, row, actor) {
  const latest = await byTrial(db, row.trial_id);
  if (!latest) fail(401, 'TRIAL_SESSION_REQUIRED', '请重新打开体验页。');
  requireNoAttempt(getProgress(latest));
  await rejectSandboxQuiz(db, row);
  if (actor?.studentId) await rejectOtherArtQuiz(db, actor.studentId, 'guest');
}

function updateProgress(db, row, progress) {
  return db.prepare(`UPDATE guest_trial_sessions SET progress_json=?,revision=revision+1 WHERE trial_id=? AND revision=?`)
    .bind(JSON.stringify(progress), row.trial_id, row.revision);
}

function checkWrite(result) {
  if (!result?.meta?.changes) fail(409, 'TRIAL_STATE_CHANGED', '学习进度已更新，请刷新后重试。');
}

function changeAttempt(db, row, attempt, status, result, now) {
  return db.prepare(`UPDATE guest_trial_attempts SET status=?,result_json=?,submitted_at=?
    WHERE trial_id=? AND attempt_id=? AND status='open' AND EXISTS
      (SELECT 1 FROM guest_trial_sessions WHERE trial_id=? AND revision=?)`)
    .bind(status, result ? JSON.stringify(result) : null, status === 'submitted' ? now : null,
      row.trial_id, attempt.attempt_id, row.trial_id, row.revision);
}

const pointId = item => item.pointId || item.id;

function rememberGrade(progress, items, result, attempt, key, day) {
  const source = new Map(items.map(item => [item.id, item]));
  for (const item of result.items) {
    const original = source.get(item.id);
    if (item.correct) delete progress.wrong[item.id];
    else progress.wrong[item.id] = { id: item.id, kind: original.kind, pointId: pointId(original), attemptId: attempt.attempt_id };
    progress.lights[pointId(original)] = item.correct ? 'green' : 'red';
  }
  for (const item of Object.values(progress.wrong)) progress.lights[pointId(item)] = 'red';
  const outcomes = Object.fromEntries(result.items.map(item => [item.id, item.correct]));
  if (Object.hasOwn(DAILY, attempt.kind)) {
    const daily = progress.days[key] ||= {};
    daily[attempt.kind] = { ...daily[attempt.kind], outcomes };
  }
  for (const daily of Object.values(progress.days)) {
    for (const task of Object.values(daily)) {
      if (!task.outcomes) continue;
      for (const id of Object.keys(task.outcomes)) {
        if (Object.hasOwn(outcomes, id)) task.outcomes[id] = outcomes[id];
      }
      task.passed = Object.values(task.outcomes).filter(Boolean).length;
    }
  }
  progress.lastDay = day;
}

async function loadWrongItems(db, row, entries) {
  if (!entries.length) return [];
  const ids = [...new Set(entries.map(entry => entry.attemptId))];
  const { results } = await db.prepare(`SELECT attempt_id,items_json FROM guest_trial_attempts
    WHERE trial_id=? AND status='submitted' AND attempt_id IN (SELECT value FROM json_each(?))`)
    .bind(row.trial_id, JSON.stringify(ids)).all();
  const snapshots = new Map(results.map(attempt => [attempt.attempt_id,
    new Map(JSON.parse(attempt.items_json).items.map(item => [item.id, item]))]));
  return entries.map(entry => snapshots.get(entry.attemptId)?.get(entry.id)).filter(Boolean);
}

async function loadPacket(content, db, row, day) {
  return content.loadArtGuestTrialPacket(db, { selectedSubjects: JSON.parse(row.selected_subjects), day });
}

async function serveMedia(request, env, db, row, day, progress, path, content, actor) {
  const match = /^media\/([A-Za-z0-9_.:-]{1,120})\/(prompt|solution)\/([1-9]\d?)$/.exec(path);
  if (!match) return new Response(null, { status: 404, headers: PRIVATE });
  const [, itemId, side, index] = match;
  let item;
  if (progress.active) {
    if (side === 'prompt') {
      const attempt = await byAttempt(db, row, progress.active.id);
      if (attempt?.status === 'open') item = JSON.parse(attempt.items_json).items.find(candidate => candidate.id === itemId);
    }
  } else {
    if (progress.wrong[itemId]) [item] = await loadWrongItems(db, row, [progress.wrong[itemId]]);
    if (!item && progress.lastResult) {
      const attempt = await byAttempt(db, row, progress.lastResult);
      if (attempt?.status === 'submitted') item = JSON.parse(attempt.items_json).items.find(candidate => candidate.id === itemId);
    }
    if (!item) {
      const packet = await loadPacket(content, db, row, day);
      item = [...packet.recitation, ...packet.foundation].find(candidate => candidate.id === itemId);
    }
  }
  const media = item && content.guestTrialMedia?.(item, side, Number(index));
  if (!media || !/^art-(?:100|120)d\/[a-f0-9]{64}\.webp$/.test(media.key) ||
      !['DOWNLOADS_BUCKET', 'ART_QUIZ_ANSWERS'].includes(media.bucket) ||
      (side === 'prompt' && (media.bucket !== 'DOWNLOADS_BUCKET' || await env.ART_QUIZ_ANSWERS?.head(media.key)))) {
    return new Response(null, { status: 404, headers: PRIVATE });
  }
  const object = await env[media.bucket]?.get(media.key);
  if (!object) return new Response(null, { status: 404, headers: PRIVATE });
  if (side === 'solution') {
    try {
      await checkGuestStudyAccess(db, row, actor);
    } catch (error) {
      await object.body?.cancel?.();
      throw error;
    }
  }
  return new Response(request.method === 'HEAD' ? null : object.body, { headers: { ...PRIVATE,
    'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff' } });
}

async function runAction(action, body, db, row, now, actor, content) {
  const progress = getProgress(row);
  const day = currentDay(row, progress, now);
  const key = dayKey(row, day);
  const payload = extra => ({ state: state(row, now, actor, progress), ...extra });
  if (action === 'subjects') {
    requireNoAttempt(progress);
    const json = JSON.stringify(selectedSubjects(body.selectedSubjects));
    if (row.selected_subjects !== json) {
      const statement = db.prepare(`UPDATE guest_trial_sessions SET selected_subjects=?,revision=revision+1
        WHERE trial_id=? AND revision=?`).bind(json, row.trial_id, row.revision);
      checkWrite(await statement.run());
      row.selected_subjects = json;
    }
    return payload();
  }
  if (action === 'submit' || action === 'cancel') {
    if (!trialIdValid(body.attemptId)) fail(400, 'invalid_attempt', '请重新打开这次检测。');
    const attempt = await byAttempt(db, row, body.attemptId);
    if (attempt?.status === 'submitted' && action === 'submit' && !progress.active) {
      await checkGuestStudyAccess(db, row, actor);
      return payload({ result: JSON.parse(attempt.result_json) });
    }
    if (attempt?.status === 'canceled' && action === 'cancel' && !progress.active) return payload();
    if (attempt?.status !== 'open' || progress.active?.id !== body.attemptId) fail(404, 'invalid_attempt', '请重新打开这次检测。');
    const { items, day: attemptDay, dayKey: attemptDayKey } = JSON.parse(attempt.items_json);
    const result = action === 'submit' ? content.gradeGuestItems(items, body.answers) : null;
    if (result) {
      rememberGrade(progress, items, result, attempt, attemptDayKey, attemptDay);
      progress.lastResult = attempt.attempt_id;
    }
    progress.active = null;
    const writes = await db.batch([changeAttempt(db, row, attempt, result ? 'submitted' : 'canceled', result, now),
      updateProgress(db, row, progress)]);
    checkWrite(writes[0]);
    checkWrite(writes[1]);
    return payload(result ? { result } : {});
  }
  const { kind } = body;
  const dailyKind = Object.hasOwn(DAILY, kind);
  if (action === 'study' || action === 'learned') {
    requireNoAttempt(progress);
    if (!dailyKind && !(action === 'study' && ['review', 'wrong-cards'].includes(kind))) {
      fail(400, 'invalid_kind', '请选择对应的学习任务。');
    }
    if (!dailyKind) {
      const wrong = Object.values(progress.wrong).filter(item => kind !== 'wrong-cards' || item.kind === 'recitation');
      const items = content.guestStudyItems(await loadWrongItems(db, row, wrong));
      await checkGuestStudyAccess(db, row, actor);
      return payload({ items });
    }
    const packet = await loadPacket(content, db, row, day);
    if (action === 'study') {
      await checkGuestStudyAccess(db, row, actor);
      return payload({ items: content.guestStudyItems(packet[kind]),
        ...(kind === 'foundation' && { handout: packet.handout || [] }) });
    }
    const daily = progress.days[key] ||= {};
    if (!daily[kind]?.learned) {
      daily[kind] = { ...daily[kind], learned: true };
      progress.lastDay = day;
      checkWrite(await updateProgress(db, row, progress).run());
    }
    return payload();
  }
  if (!EXAMS.has(kind)) fail(400, 'invalid_kind', '请选择对应的闭卷任务。');
  const onlyCards = kind === 'review' && body.onlyCards === true;
  if (progress.active?.kind === kind && Boolean(progress.active.onlyCards) === onlyCards) {
    const attempt = await byAttempt(db, row, progress.active.id);
    if (attempt?.status === 'open') return payload({ attemptId: attempt.attempt_id,
      items: content.guestClosedItems(JSON.parse(attempt.items_json).items) });
  }
  requireNoAttempt(progress);
  if (dailyKind && !progress.days[key]?.[kind]?.learned) fail(409, 'STUDY_REQUIRED', '请先学习并标记已学，再开始闭卷。');
  const items = kind === 'review' ? await loadWrongItems(db, row,
    Object.values(progress.wrong).filter(item => !onlyCards || item.kind === 'recitation').slice(0, 18))
    : (await loadPacket(content, db, row, day))[kind];
  if (!items?.length) fail(409, 'NO_ASSESSMENT_ITEMS', kind === 'review' ? '当前没有待重测的错题。' : '这份试题暂未就绪。');
  const id = newId();
  progress.active = { id, kind, ...(onlyCards && { onlyCards }) };
  progress.lastDay = day;
  const writes = await db.batch([
    db.prepare(`INSERT INTO guest_trial_attempts(attempt_id,trial_id,kind,status,items_json,created_at)
      SELECT ?,trial_id,?,'open',?,? FROM guest_trial_sessions WHERE trial_id=? AND revision=?`)
      .bind(id, kind, JSON.stringify({ items, day, dayKey: key }), now, row.trial_id, row.revision),
    updateProgress(db, row, progress)
  ]);
  checkWrite(writes[0]);
  checkWrite(writes[1]);
  return payload({ attemptId: id, items: content.guestClosedItems(items) });
}

export async function handleArtGuestTrial(request, env, url, services) {
  const reply = (body, status = 200, headers = {}) => services.reply(body, status, { ...PRIVATE, ...headers });
  if (!HOSTS.has(url.hostname)) return reply({ code: 'route_not_found' }, 404);
  const action = url.pathname === REGISTER ? 'register' : url.pathname.slice(PREFIX.length);
  const media = action.startsWith('media/');
  if (!media && action !== 'register' && !ACTIONS.has(action)) return reply({ code: 'route_not_found' }, 404);
  const allowed = media ? ['GET', 'HEAD'] : ['POST'];
  if (!allowed.includes(request.method)) return reply({ code: 'method_not_allowed' }, 405, { Allow: allowed.join(', ') });
  if (!services.sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return reply({ code: 'origin_not_allowed' }, 403);
  if (!env.DB) return reply({ code: 'TRIAL_UNAVAILABLE', message: '体验暂时无法开启，请稍后再试。' }, 503);
  const db = env.DB.withSession?.('first-primary') ?? env.DB;
  const now = services.now?.() ?? Date.now();
  const content = services.content || defaultContent;
  try {
    const readBody = async () => {
      const input = await services.readJsonBody(request, action === 'submit' ? 65_536 : 4_096);
      if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_fields', '请检查填写内容。');
      return input;
    };
    const actor = await (services.cookieSession || cookieSession)(request, db);
    const cookieId = await readTrialCookie(request, env);
    const owned = actor?.role === 'student' ? await byAccount(db,actor.accountId) : null;
    let row = owned;
    if (cookieId && (!row || action==='bind')) row=await byTrial(db,cookieId);
    if (action==='session' || action==='begin') {
      const input=await readBody();
      row=await establish(db,request,env,input,now,row,action==='begin');
      if (!row) return reply({ready:true,signedIn:actor?.role==='student',serverNow:now},200,PRIVATE);
      if (action==='begin' && input.bind===true && !row.account_id && actor?.role==='student') {
        row=await linkExistingTrial(db,row,actor,now);
      }
    }
    if (action==='bind') {
      const input=await readBody();
      if (!row || !cookieId || row.trial_id!==input.trialId || input.confirmBind!==true)
        fail(400,'TRIAL_BIND_CONFIRM','请核对本机体验记录后再确认绑定。');
      if (owned && owned.trial_id!==row.trial_id)
        fail(409,'TRIAL_BIND_CONFLICT','该账号已有另一份体验记录。两份进度均已保留，未覆盖。');
      row=await linkExistingTrial(db,row,actor,now);
      return reply({state:state(row,now,actor)},200,PRIVATE);
    }
    if (!row) fail(401, 'TRIAL_SESSION_REQUIRED', '请重新打开体验页。');
    if (row.account_id && row.account_id !== actor?.accountId) fail(401, 'TRIAL_LOGIN_REQUIRED', '请使用已注册的手机号和密码登录。');
    if (action === 'session' || action === 'begin') return reply({ state: state(row, now, actor), signedIn: actor?.role==='student',
      hasWork:!row.account_id && await hasSubmittedTrial(db,row.trial_id) }, 200,
      cookieId !== row.trial_id && !row.account_id ? { 'Set-Cookie': await trialCookie(env, url, row.trial_id) } : {});
    if (action === 'register') {
      if (row.account_id) return reply({ state: state(row, now, actor) });
      const body = await readBody();
      const early=!hasExpired(row,now);
      if (early && (body.confirmBind!==true || !await hasSubmittedTrial(db,row.trial_id)))
        fail(409,'TRIAL_FIRST_SUBMISSION','完成首次交卷后即可注册并保存进度。');
      if (actor) fail(409,'TRIAL_SIGNED_IN','已有登录账号，请使用绑定当前账号。');
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const studentName = typeof body.studentName === 'string' ? body.studentName.trim() : '';
      if (!/^1[3-9]\d{9}$/.test(phone)) fail(400, 'invalid_phone', '请输入有效的 11 位中国大陆手机号。');
      if (!studentName || [...studentName].length > 50 || /[\u0000-\u001f\u007f]/.test(studentName)) fail(400, 'invalid_account_name', '请输入有效的学生姓名。');
      const subjects = selectedSubjects(body.selectedSubjects);
      await rateLimit(request, env, 'register');
      if (early) await db.prepare(ownershipSchema).run();
      const result = await registerAccount(db, { role: 'student', phone, displayName: studentName,
        gradeBand: 'art', password: body.password }, { artTrial: { trialId: row.trial_id, now, early,
          selectedSubjects: subjects, subjectKeys: [...REQUIRED_SUBJECTS, ...subjects] } });
      const registered = await byTrial(db, row.trial_id);
      return reply({ state: state(registered, now, result.identity) }, 201, { 'Set-Cookie': sessionCookie(url, result.token) });
    }
    if (!row.account_id && hasExpired(row, now)) fail(403, 'TRIAL_3D_EXPIRED', '3 天免登录体验已结束，请用手机号注册继续使用',
      { state: state(row, now, actor) });
    if (media) {
      const progress = getProgress(row);
      return await serveMedia(request, env, db, row, currentDay(row, progress, now), progress, action, content, actor);
    }
    if (['learned', 'start'].includes(action) && !getProgress(row).active) await rejectSandboxQuiz(db, row);
    if (actor?.studentId && ['start', 'submit'].includes(action)) await rejectOtherArtQuiz(db, actor.studentId, 'guest');
    return reply(await runAction(action, await readBody(), db, row, now, actor, content));
  } catch (error) {
    if (error.status) return reply({ code: error.code || 'invalid_request', message: error.message, ...error.extra }, error.status);
    if (/guest_trial_conversion_conflict|constraint failed: guest_trial_claims/i.test(error.message || '')) return reply({ code: 'TRIAL_LOGIN_REQUIRED',
      message: '这次体验已注册，请使用手机号和密码登录。' }, 401);
    console.error('Art guest trial request failed', action.split('/')[0], error?.name || 'Error',
      /no such table/.test(error?.message || '') ? 'missing_table' : '');
    return reply({ code: 'TRIAL_UNAVAILABLE', message: '服务暂时不可用，请稍后再试。' }, 503);
  }
}

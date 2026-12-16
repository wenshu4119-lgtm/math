import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { handleArtGuestTrial } from '../src/art-guest-trial.mjs';
import { handleArtGuestCourse } from '../src/art-guest-course.mjs';
import { guestCourseDatabase } from '../src/art-guest-course-db.mjs';
import { loadSceneAccount } from '../scene-routing.mjs';
import { handleArtReferral } from '../src/art-referrals.mjs';
import { abandonQuiz, openQuiz } from '../src/art-quiz-session.mjs';
import { rejectOtherArtQuiz } from '../src/art-study-locks.mjs';
import { handleArtStudyCycle } from '../src/art-study-cycle.mjs';
import { resolveAccountSession } from '../unified-account-store.mjs';

const trial = '/api/art/guest-trial/';
const registration = '/api/auth/register-from-trial';
const art = 'https://art.mrxu.uk';
const main = 'https://mrxu.uk';
const life = 72 * 60 * 60 * 1000;
const referralLife = 90 * 24 * 60 * 60 * 1000;
const defaults = ['hist', 'geo', 'politics'];
const password = randomUUID();
const promptImage = 'a'.repeat(64) + '.webp';
const solutionImage = 'b'.repeat(64) + '.webp';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../migrations/20270104_art_study_progress.sql', import.meta.url), 'utf8'));
  t.after(() => sqlite.close());
  sqlite.exec(read('schema.sql'));
  for (const file of [
    '20261204_four_role_accounts', '20261216_unified_accounts', '20261211_art_referrals', '20261211_free_signup_origin',
    '20261210_art_100d_universal', '20261210_art_120d_foundation', '20261211_art_120d_explanations',
    '20261210_art_closed_quiz', '20261211_art_guest_trial', '20261211_art_guest_trial_exact_expiry'
  ]) sqlite.exec(read(`migrations/${file}.sql`));
  sqlite.exec(`INSERT INTO referral_channels(id,channel_code,teacher_name,org_name)
    VALUES ('teacher-a','T_FIRST','验收老师甲','验收画室甲'),('teacher-b','T_NEXT','验收老师乙','验收画室乙')`);
  const card = sqlite.prepare(`INSERT INTO art_100d_items
    (item_id, subject_key,day_index,sequence,chapter,teacher_recite_content,student_test_content,answers,answer_mode)
    VALUES (?,?,1,?,'测试单元',?,'根据课文填写 {{blank}}',?,'auto')`);
  for (const subject of ['cn', 'math', 'en', ...defaults]) {
    for (let sequence = 1; sequence <= 6; sequence++) {
      const answer = `答案标记${sequence}`;
      card.run(`local_${subject}_${sequence}`, subject, sequence, `完整原文 ${answer}`, JSON.stringify([answer]));
    }
  }
  sqlite.prepare(`INSERT INTO art_120d_questions
    (question_id,subject_key,day_index,sequence,module,stem,options,answer,images,solution_images,grading_mode)
    VALUES ('local_figure_choice','math',1,1,'数形结合','{{image:1}}',?,'B',?,?,'choice')`)
    .run(JSON.stringify(['A. 1','B. 2','C. 3']), JSON.stringify([promptImage]), JSON.stringify([solutionImage]));
  sqlite.prepare(`INSERT INTO art_120d_explanations(question_id,detail_analysis_json,linked_cards_json)
    VALUES ('local_figure_choice',?,?)`).run(JSON.stringify({ hook_line: '先从图中找到交点',
    formula_or_model: '横纵坐标分别记录交点的位置。', step_by_step: [{ step_title: '定位', action: '从左向右找到第一个交点。', pitfall: '区分横纵轴。' },
      { step_title: '取值', action: '读取交点对应的纵坐标。', pitfall: '注意刻度。' }], prerequisite_basics: ['直角坐标系'] }),
    JSON.stringify([{ title: '读坐标' }]));

  const run = (source, values) => {
    const query = sqlite.prepare(source);
    if (query.columns().length) return { results: query.all(...values), meta: { changes: sqlite.prepare('SELECT changes() AS n').get().n } };
    return { meta: { changes: Number(query.run(...values).changes) } };
  };
  const prepare = (source, ...values) => ({
    bind: (...args) => prepare(source, ...args),
    first: async (column) => {
      const row = sqlite.prepare(source).get(...values);
      return (column ? row?.[column] : row) ?? null;
    },
    all: async () => ({ results: sqlite.prepare(source).all(...values) }),
    run: async () => run(source, values),
    execute: () => run(source, values)
  });
  const DB = { prepare, async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const results = statements.map(statement => statement.execute());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  } };
  let currentTime = Date.now();
  const env = { DB, ART_GUEST_TRIAL_SECRET: 'local-test-only-trial-signing-key',
    DOWNLOADS_BUCKET: { get: async key => key.endsWith(promptImage) ? { body: 'prompt bytes' } : null },
    ART_QUIZ_ANSWERS: {
      head: async key => key.endsWith(solutionImage) ? {} : null,
      get: async key => key.endsWith(solutionImage) ? { body: 'protected bytes' } : null
    }
  };
  const services = {
    now: () => currentTime,
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    sameOrigin: (request, url) => !request.headers.has('Origin') || request.headers.get('Origin') === url.origin,
    readJsonBody: request => request.json()
  };
  async function request(action, body = {}, { cookie, host = art, origin = host } = {}) {
    const url = new URL(action.startsWith('/') ? action : trial + action, host);
    const headers = new Headers({ 'Content-Type': 'application/json', Origin: origin });
    if (cookie) headers.set('Cookie', cookie);
    const response = await handleArtGuestTrial(new Request(url, { method: 'POST', headers, body: JSON.stringify(body) }), env, url, services);
    const rawCookies = response.headers.getSetCookie();
    return { status: response.status, data: await response.json(), headers: response.headers,
      cookie: rawCookies.map(value => value.split(';')[0]).join('; '), rawCookies };
  }
  const get = (target, cookie) => {
    const url = new URL(target, art);
    return handleArtGuestTrial(new Request(url, { headers: { Cookie: cookie } }), env, url, services);
  };
  async function referralStats(code) {
    const url = new URL('/api/admin/referrals?channel=' + code, main);
    const response = await handleArtReferral(new Request(url), env, url, {
      ...services, resolveAccessIdentity: async () => ({ role: 'admin' })
    });
    assert.equal(response.status, 200);
    return (await response.json()).channel.stats;
  }
  async function formalCycle(identity) {
    const url = new URL('/api/v1/art-study-cycle/status', main);
    return handleArtStudyCycle(new Request(url), env, url, {
      ...services, resolveAccessIdentity: async () => identity
    }, '2026-12-11');
  }
  async function course(action, { cookie, host = art, origin = host, body } = {}) {
    const url = new URL(trial + 'course/v1/art-' + action, host);
    const headers = new Headers({ Origin: origin });
    if (cookie) headers.set('Cookie', cookie);
    const response = await handleArtGuestCourse(new Request(url, {
      headers, ...(body !== undefined && { method: 'POST', body: JSON.stringify(body) })
    }), env, url, { ...services, loadSceneAccount });
    const data = response.headers.get('Content-Type')?.includes('json') ? await response.json() : null;
    return { status: response.status, data };
  }
  return { sqlite, DB, request, get, referralStats, formalCycle, course, now: time => { currentTime = time; } };
}

function assertClosed(items) {
  assert.ok(Array.isArray(items) && items.length > 0);
  const protectedKeys = /^(?:answer(?:s|Text|Assets|Images|Html|Key|Index)?|expected(?:Answer)?|acceptedAnswers|referenceAnswer|analysis(?:Text|Html|Images)?|detail(?:s|Analysis|Explanation)?|explanation(?:s|Html)?|solution(?:Images|Text)?|linkedCards|linkedGuides|reference|back|backSide|teacherContent|teacher_recite_content|teacher_images|grade)$/i;
  function check(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      assert.doesNotMatch(key, protectedKeys, key);
      check(child);
    }
  }
  check(items);
  assert.doesNotMatch(JSON.stringify(items), /答案标记/);
}

function assertState(response, status) {
  assert.ok(response.status >= 200 && response.status < 300, JSON.stringify(response.data));
  assert.equal(response.data.state.status, status);
  return response.data.state;
}

function callWith(request, cookie) {
  return (action, body, options) => request(action, body, { cookie, ...options });
}

test('guest course reuses enrollment, calendar, grading and weekly handlers across both hosts in its own tables', async t => {
  const { sqlite, DB, request, course, now } = fixture(t);
  sqlite.exec(read('migrations/20261210_art_mock_papers.sql'));
  sqlite.exec(read('migrations/20261211_guest_course_sandbox.sql'));
  sqlite.exec("INSERT INTO art_120d_release(id,question_count,subject_day_count) VALUES (1,120,120)");
  now(Date.parse('2026-12-08T09:00:00+08:00'));
  assert.equal((await course('100d/calendar')).status, 401);
  const session = await request('begin');
  const { cookie } = session;
  const call = async (action, options = {}) => {
    const response = await course(action, { cookie, ...options });
    assert.equal(response.status, 200, JSON.stringify(response.data));
    return response.data;
  };
  const recitation = await call('100d/calendar');
  const foundation = await call('120d/calendar', { host: main });
  // The partially published fixture has six Day 1 subjects and one matching
  // five-day review window. Neither board borrows the legacy trial point total.
  assert.deepEqual(recitation.lights, { green:0, yellow:0, red:0, gray:12 });
  assert.deepEqual(foundation.lights, { green:0, yellow:0, red:0, gray:1 });
  assert.equal(session.data.state.lights.gray, 1861);
  for (const calendar of [recitation, foundation]) {
    assert.equal(calendar.startDate, '2026-12-08');
    assert.equal(calendar.current.dayIndex, 1);
    assert.equal(calendar.calendar.length, 140);
  }
  assert.equal((await call('study-cycle/status')).cycle.startDate, recitation.startDate);
  const weekly = await call('gaokao-weekly/calendar?week=1');
  assert.equal(weekly.opensOn, recitation.startDate);
  assert.equal(weekly.subjects.length, 6);
  assert.equal((await call('mock/papers')).subjects.length, 6);

  const subject = 'day=1&subject=cn';
  await request('learned', { kind: 'recitation' }, { cookie });
  const legacy = await request('start', { kind: 'recitation' }, { cookie });
  assert.equal((await course('100d/quiz?' + subject, { cookie })).data.error, 'quiz_in_progress');
  assert.equal((await request('cancel', { attemptId: legacy.data.attemptId }, { cookie })).status, 200);
  const quiz = await call('100d/quiz?' + subject);
  assertClosed(quiz.items);
  assert.equal((await request('start', { kind: 'recitation' }, { cookie })).data.code, 'quiz_in_progress');
  assert.equal((await course('100d/day?day=1&stage=recite', { cookie })).status, 409);
  const draft = { attemptId: quiz.attemptId, revision:0, inputMode:'type',
    answers:{ [quiz.items[0].id]: ['未交的草稿'] }, strokes:{} };
  assert.equal((await call('100d/quiz/draft', { body:draft })).revision, 1);
  const resumed = (await call('100d/quiz/active', { host:main })).activeQuiz;
  assert.deepEqual(resumed.draft.answers, draft.answers);
  assertClosed(resumed.items);
  const marked = await call('100d/submit', { host: main, body: { attemptId: quiz.attemptId, revision:1, answers: {} } });
  assert.equal(marked.light, 'red');
  assert.equal(marked.canRetest, false);
  assert.deepEqual((await call('100d/review?stage=test')).groups, []);
  assert.deepEqual(await call('100d/review?queue=1&summary=1'), { count: 6 });
  assert.equal((await call('100d/review?queue=1&stage=recite')).groups[0].canGrade, false);
  now(Date.parse('2026-12-09T09:00:00+08:00'));
  const review = await call('100d/review?stage=test');
  assert.equal(review.groups[0].items.length, 6);
  const retry = await call('100d/quiz?' + subject + '&mode=wrong_only');
  const answers = Object.fromEntries(retry.items.map((item, index) => [item.id, ['答案标记' + (index + 1)]]));
  assert.equal((await call('100d/submit', { body: { attemptId: retry.attemptId, answers } })).light, 'green');
  assert.equal((await call('100d/calendar')).lights.green, 1);
  assert.deepEqual(await call('100d/review?queue=1&summary=1'), { count: 0 });
  await call('120d/study-mark', {body:{dayIndex:1,subjectKey:'math',itemId:'local_figure_choice',unmastered:true}});
  assert.deepEqual(await call('120d/review?queue=1&summary=1'), {count:1});
  assert.equal((await call('120d/review?queue=1')).groups[0].items[0].id, 'local_figure_choice');
  assert.equal(sqlite.prepare('SELECT count(*) n FROM art_study_marks').get().n, 0);

  const training = await call('120d/quiz?day=1&subject=math', { host: main });
  assertClosed(training.items);
  assert.match(training.items[0].images[0], /^\/api\/art\/guest-trial\/course\/v1\/art-120d\/images\//);
  assert.equal((await call('120d/submit', { body: { attemptId: training.attemptId, answers: { local_figure_choice: 'B' } } })).light, 'green');
  assert.equal((await call('120d/calendar')).lights.green, 1);

  const other = await request('begin');
  assert.equal((await course('100d/result?' + subject + '&attemptId=' + retry.attemptId, { cookie: other.cookie })).status, 404);
  assert.equal((await course('100d/calendar', { cookie, origin: 'https://outside.test' })).status, 403);
  now(Date.parse('2026-12-11T09:00:00.000+08:00'));
  assert.equal((await course('100d/calendar', { cookie })).status, 200);
  now(Date.parse('2026-12-11T09:00:00.001+08:00'));
  const expiredCourse = await course('100d/calendar', { cookie });
  assert.equal(expiredCourse.status, 403);
  assert.equal(expiredCourse.data.code, 'TRIAL_3D_EXPIRED');
  for (const table of ['student_profiles', 'art_100d_enrollments', 'art_120d_enrollments', 'art_quiz_attempts',
    'art_100d_progress', 'art_120d_progress']) {
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n, 0, table);
  }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM guest_course_art_quiz_attempts').get().n, 3);
  const registered = await request(registration, { phone: '13900000129', studentName: '课程体验学生',
    password, selectedSubjects: defaults }, { cookie });
  assertState(registered, 'registered');
  const accountCookie = registered.rawCookies.find(value => value.startsWith('mrxu_session='))?.split(';')[0];
  assert.ok(accountCookie);
  for (const kind of ['100d', '120d']) {
    const restored = await course(kind + '/calendar', { host: main, cookie: accountCookie });
    assert.equal(restored.status, 200, JSON.stringify(restored.data));
    assert.equal(restored.data.lights.green, 1, kind);
    assert.equal(restored.data.startDate, recitation.startDate, kind);
  }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM guest_course_art_quiz_attempts').get().n, 3);
  const db = guestCourseDatabase(DB);
  for (const sql of ['WITH x AS (SELECT 1) UPDATE art_100d_items SET chapter=\'bad\'',
    'DELETE FROM main.users', 'DROP TABLE users', 'SELECT * FROM users; DELETE FROM users']) {
    assert.throws(() => db.prepare(sql), /unsupported statement/);
  }
});

test('passes the same recitation with or without punctuation on either host', async t => {
  const { request, sqlite, referralStats } = fixture(t);
  const id = 'local_cn_1';
  const expected = '交代背景，说明变化';
  sqlite.prepare('UPDATE art_100d_items SET answers=?, teacher_recite_content=? WHERE item_id=?')
    .run(JSON.stringify([expected]), expected, id);
  const guest = await request('begin');
  const call = callWith(request, guest.cookie);
  assertState(await call('learned', { kind: 'recitation' }), 'active');
  for (const [text, host] of [[expected, art], ['交代背景说明变化', main], ['交代背景\n说明变化', art]]) {
    const attempt = await call('start', { kind: 'recitation' }, { host, origin: host });
    assertClosed(attempt.data.items);
    const response = await call('submit', { attemptId: attempt.data.attemptId, answers: { [id]: [text] } }, { host, origin: host });
    assertState(response, 'active');
    const item = response.data.result.items.find(entry => entry.id === id);
    assert.equal(item?.correct, true, text);
    if (text !== expected) assert.match(item.parts[0].feedback, /关键步骤与核心内容正确/);
  }
  const attempt = await call('start', { kind: 'recitation' });
  const incorrect = await call('submit', { attemptId: attempt.data.attemptId, answers: { [id]: '交代背景' } });
  const result = incorrect.data.result.items.find(item => item.id === id);
  assert.equal(result.correct, false);
  assert.ok(result.parts[0].missing.includes('说明变化'));
});

test('auto-starts exactly 72 hours and shares the first-touch teacher and via across hosts', async t => {
  const { request, sqlite, referralStats } = fixture(t);
  const recovery = 'c'.repeat(64);
  const first = await request('begin', { ref: 'T_FIRST', recovery });
  const start = assertState(first, 'active');
  assert.equal(start.expiresAt - start.startedAt, life);
  assert.equal(start.channelCode, 'T_FIRST');
  assert.deepEqual(start.selectedSubjects, defaults);
  assert.deepEqual(start.lights, { green: 0, yellow: 0, red: 0, gray: 1861 });
  assert.equal(start.tasks.recitation.total, 6);
  assert.equal(start.tasks.foundation.total, 9);
  assert.match(first.headers.get('Cache-Control'), /no-store/);
  assert.match(first.rawCookies.join('; '), /HttpOnly/i);
  assert.match(first.rawCookies.join('; '), /Secure/i);
  assert.match(first.rawCookies.join('; '), /Domain=\.?mrxu\.uk/i);
  const row = sqlite.prepare('SELECT locked_until, recovery_hash FROM guest_trial_sessions WHERE trial_id=?').get(start.trialId);
  assert.equal(row.locked_until - start.startedAt, referralLife);
  assert.notEqual(row.recovery_hash, recovery);

  const alternate = await request('begin', { ref: 'T_NEXT' }, { cookie: first.cookie, host: main });
  assert.equal(assertState(alternate, 'active').trialId, start.trialId);
  assert.equal(alternate.data.state.channelCode, 'T_FIRST');
  const recovered = await request('begin', { ref: 'T_NEXT', recovery });
  assert.equal(assertState(recovered, 'active').trialId, start.trialId);
  assert.equal(recovered.data.state.expiresAt, start.expiresAt);
  const [child, mismatched] = await Promise.all([
    request('begin', { ref: 'T_FIRST', via: start.visitorId }), request('begin', { ref: 'T_NEXT', via: start.visitorId })
  ]);
  const visitor = sqlite.prepare('SELECT via_visitor_id, channel_code FROM guest_trial_sessions WHERE trial_id=?');
  assert.deepEqual({ ...visitor.get(assertState(child, 'active').trialId) }, { via_visitor_id: start.visitorId, channel_code: 'T_FIRST' });
  assert.deepEqual({ ...visitor.get(assertState(mismatched, 'active').trialId) }, { via_visitor_id: null, channel_code: 'T_NEXT' });
  const funnel = await referralStats('T_FIRST');
  assert.equal(funnel.trial_3d_visit, 2);
  assert.equal(funnel.trial_3d_secondary, 1);
  assert.equal(funnel.trial_3d_register, 0);
  const forged = await request('study', { kind: 'recitation' }, { cookie: first.cookie.replace(/(=.)./, '$1!') });
  assert.ok(forged.status >= 400 && forged.status < 500);
  assert.equal((await request('subjects', { selectedSubjects: defaults }, { cookie: first.cookie, origin: 'https://example.org' })).status, 403);
});

test('keeps each of the three card assessments closed, grades server-side, and queues incorrect work', async t => {
  const { request, get } = fixture(t);
  const anonymous = await request('begin');
  const call = callWith(request, anonymous.cookie);
  const beforeLearning = await call('start', { kind: 'recitation' });
  assert.ok(beforeLearning.status >= 400 && beforeLearning.status < 500);
  const switched = await call('subjects', { selectedSubjects: ['phys', 'chem', 'bio'] });
  assert.deepEqual(assertState(switched, 'active').selectedSubjects, ['phys', 'chem', 'bio']);
  assert.equal((await call('subjects', { selectedSubjects: ['phys', 'hist', 'chem'] })).status, 400);
  const recitationStudy = await call('study', { kind: 'recitation' });
  const foundationStudy = await call('study', { kind: 'foundation' });
  assertState(recitationStudy, 'active');
  assertState(foundationStudy, 'active');
  assert.equal(recitationStudy.data.items.length, 6);
  assert.equal(foundationStudy.data.items.length, 9);
  assert.deepEqual(new Set(recitationStudy.data.items.map(item => item.subject)), new Set(['cn','math','en','phys','chem','bio']));
  assert.deepEqual(new Set(foundationStudy.data.items.map(item => item.subject)), new Set(['cn','math','en','phys','chem','bio']));
  assert.ok(recitationStudy.data.items.every(item => item.back && item.knowledge.length > 0));
  assert.ok(foundationStudy.data.items.every(({ explanation }) => explanation.hook && explanation.model && explanation.steps.length && explanation.basics));
  const sourceItem = foundationStudy.data.items.find(item => item.id === 'local_figure_choice');
  assert.equal(sourceItem.knowledge[0].title, '读坐标');
  assert.equal(await (await get(sourceItem.solutionImages[0], anonymous.cookie)).text(), 'protected bytes');
  assert.deepEqual(assertState(await call('learned', { kind: 'recitation' }), 'active').lights,
    { green: 0, yellow: 0, red: 0, gray: 1861 });
  assertState(await call('learned', { kind: 'foundation' }), 'active');
  const sibling = await request('begin');

  for (const kind of ['recitation', 'foundation', 'weekly', 'mock']) {
    const started = await call('start', { kind });
    assertState(started, 'active');
    const { attemptId, items } = started.data;
    assertClosed(items);
    if (kind === 'foundation') {
      const prompt = items.find(item => item.id === sourceItem.id);
      assert.equal(await (await get(prompt.images[0], anonymous.cookie)).text(), 'prompt bytes');
      assert.equal((await get(sourceItem.solutionImages[0], anonymous.cookie)).status, 404);
    }
    assert.match(started.headers.get('Cache-Control'), /no-store/);
    const outsider = await request('submit', { attemptId, answers: {} }, { cookie: sibling.cookie });
    assert.ok(outsider.status >= 400 && outsider.status < 500);
    const solutionDuringAttempt = await call('study', { kind: kind === 'recitation' ? 'recitation' : 'foundation' });
    assert.equal(solutionDuringAttempt.status, 409);
    assert.equal(solutionDuringAttempt.data.code, 'ASSESSMENT_IN_PROGRESS');
    const answers = Object.fromEntries(items.map(item => [item.id, item.options?.length ? item.options[0].key : '故意错答']));
    const submitted = await call('submit', { attemptId, answers });
    const state = assertState(submitted, 'active');
    assert.equal(submitted.data.result.total, items.length);
    assert.ok(submitted.data.result.items.length > 0);
    if (kind === 'foundation') {
      assert.equal(await (await get(sourceItem.solutionImages[0], anonymous.cookie)).text(), 'protected bytes');
    }
    assert.ok(state.lights.red > 0);
    assert.ok(state.wrongCount > 0);
    const repeated = await call('submit', { attemptId, answers });
    assert.deepEqual(repeated.data.result, submitted.data.result);
  }
  const wrong = await call('study', { kind: 'review' });
  assertState(wrong, 'active');
  assert.ok(wrong.data.items.length > 0);
  const wrongCards = await call('study', { kind: 'wrong-cards' });
  const cardsOnly = await call('start', { kind: 'review', onlyCards: true });
  assertState(cardsOnly, 'active');
  assertClosed(cardsOnly.data.items);
  assert.deepEqual(cardsOnly.data.items.map(item => item.id), wrongCards.data.items.map(item => item.id));
  assert.equal((await call('session')).data.state.activeAttempt.onlyCards, true);
  assert.equal((await call('start', { kind: 'review', onlyCards: true })).data.attemptId, cardsOnly.data.attemptId);
  assert.equal((await call('start', { kind: 'review' })).status, 409);
  assertState(await call('cancel', { attemptId: cardsOnly.data.attemptId }), 'active');
  const review = await call('start', { kind: 'review' });
  assertState(review, 'active');
  assertClosed(review.data.items);
  const studyAnswers = new Map(wrong.data.items.map(item => [item.id, item.answer]));
  const corrected = await call('submit', { attemptId: review.data.attemptId,
    answers: Object.fromEntries(review.data.items.map(item => [item.id, studyAnswers.get(item.id)])) });
  assert.equal(assertState(corrected, 'active').wrongCount, wrong.data.state.wrongCount - review.data.items.length);
  assert.equal(corrected.data.result.correct, review.data.items.length);
  assert.ok(corrected.data.state.lights.green > wrong.data.state.lights.green);
  assert.equal(corrected.data.state.tasks.recitation.passed, 6);
  assert.equal(corrected.data.state.tasks.foundation.passed, 9);
  const reopen = await call('start', { kind: 'weekly' });
  assertState(await call('cancel', { attemptId: reopen.data.attemptId }), 'active');
});

test('enforces the millisecond expiry boundary and registers a unique mainland phone with the entire trial', async t => {
  const { request, get, sqlite, DB, now, referralStats, formalCycle } = fixture(t);
  const session = await request('begin', { ref: 'T_FIRST' });
  const started = assertState(session, 'active');
  const call = callWith(request, session.cookie);
  await call('study', { kind: 'recitation' });
  await call('learned', { kind: 'recitation' });
  const quiz = await call('start', { kind: 'recitation' });
  const outcome = await call('submit', { attemptId: quiz.data.attemptId,
    answers: Object.fromEntries(quiz.data.items.map(item => [item.id, '故意错答'])) });
  assert.ok(assertState(outcome, 'active').wrongCount > 0);
  const backup = sqlite.prepare('SELECT progress_json FROM guest_trial_sessions WHERE trial_id=?');
  const persisted = JSON.parse(backup.get(started.trialId).progress_json);
  const storedAttempt = sqlite.prepare('SELECT result_json FROM guest_trial_attempts WHERE attempt_id=?').get(quiz.data.attemptId).result_json;
  const payload = { phone: '13900000128', studentName: '本地体验学生', password, selectedSubjects: defaults };
  assert.ok((await call(registration, payload)).status >= 400);
  now(started.expiresAt);
  assertState(await call('session'), 'active');
  assertState(await call('study', { kind: 'review' }), 'active');
  now(started.expiresAt + 1);
  const expired = assertState(await call('session'), 'expired');
  assert.deepEqual(expired.lights, outcome.data.state.lights);
  for (const [action, body] of [
    ['subjects', { selectedSubjects: defaults }], ['study', { kind: 'review' }], ['learned', { kind: 'recitation' }],
    ['start', { kind: 'mock' }], ['submit', { attemptId: quiz.data.attemptId, answers: {} }], ['cancel', { attemptId: quiz.data.attemptId }]
  ]) {
    const blocked = await call(action, body);
    assert.equal(blocked.status, 403, action);
    assert.equal(blocked.data.code, 'TRIAL_3D_EXPIRED', action);
  }
  const blockedMedia = await get(`${trial}media/local_figure_choice/prompt/1`, session.cookie);
  assert.equal(blockedMedia.status, 403);
  assert.equal((await blockedMedia.json()).code, 'TRIAL_3D_EXPIRED');
  for (const invalid of [
    { phone: '' }, { phone: '12345678901' }, { phone: '1390000012' }, { phone: '139000001281' },
    { studentName: '' }, { password: '12345' }, { selectedSubjects: ['hist', 'geo', 'geo'] }
  ]) assert.equal((await call(registration, { ...payload, ...invalid })).status, 400, JSON.stringify(invalid));

  const registered = await call(registration, payload);
  const state = assertState(registered, 'registered');
  assert.equal(state.trialId, started.trialId);
  assert.equal(state.channelCode, 'T_FIRST');
  assert.deepEqual(state.lights, expired.lights);
  assert.equal(state.wrongCount, expired.wrongCount);
  const user = sqlite.prepare('SELECT id, student_id, origin_ref, subject_keys_json, grade_band, password_hash FROM users WHERE phone=?').get(payload.phone);
  assert.ok(user);
  assert.equal(user.origin_ref, 'T_FIRST');
  assert.equal(user.grade_band, 'art');
  assert.deepEqual(JSON.parse(user.subject_keys_json), ['cn', 'math', 'en', ...defaults]);
  assert.notEqual(user.password_hash, password);
  assert.equal(sqlite.prepare('SELECT account_id FROM guest_trial_sessions WHERE trial_id=?').get(started.trialId).account_id, user.id);
  const { registeredDay, ...updatedProgress } = JSON.parse(backup.get(started.trialId).progress_json);
  assert.equal(registeredDay, persisted.lastDay);
  assert.deepEqual(updatedProgress, persisted);
  assert.equal(sqlite.prepare('SELECT result_json FROM guest_trial_attempts WHERE attempt_id=?').get(quiz.data.attemptId).result_json, storedAttempt);
  const signedIn = registered.rawCookies.find(cookie => cookie.startsWith('mrxu_session='));
  assert.ok(signedIn);
  const sessionToken = signedIn.split(';')[0].split('=')[1];
  const identity = await resolveAccountSession(DB, sessionToken);
  assert.equal(identity?.accountId, user.id);
  const accountOnly = assertState(await request('session', {}, { cookie: signedIn.split(';')[0], host: art }), 'registered');
  assert.equal(accountOnly.trialId, started.trialId);
  const formal = await formalCycle(identity);
  assert.equal(formal.status, 200);
  assert.equal((await formal.json()).hasTrialProgress, true);
  assert.equal((await (await formalCycle({ ...identity, accountId: 'another-account' })).json()).hasTrialProgress, false);

  const signedCall = callWith(request, signedIn.split(';')[0]);
  const guestQuiz = await signedCall('start', { kind: 'review' });
  assertClosed(guestQuiz.data.items);
  await assert.rejects(rejectOtherArtQuiz(DB, user.student_id), { code: 'quiz_in_progress' });
  await signedCall('cancel', { attemptId: guestQuiz.data.attemptId });
  const formalQuiz = await openQuiz(DB, { course: '100d', studentId: user.student_id,
    dayIndex: 1, subjectKey: 'cn', mode: 'initial', itemIds: ['local_cn_1'], progressVersion: 0 });
  assert.equal((await signedCall('study', { kind: 'review' })).data.code, 'quiz_in_progress');
  assert.equal((await signedCall('start', { kind: 'review' })).data.code, 'quiz_in_progress');
  await abandonQuiz(DB, '100d', user.student_id, formalQuiz.attemptId);
  assertState(await signedCall('study', { kind: 'review' }), 'registered');

  const funnel = await referralStats('T_FIRST');
  assert.equal(funnel.trial_3d_visit, 1);
  assert.equal(funnel.trial_3d_register, 1);

  const second = await request('begin', { ref: 'T_FIRST' });
  const other = assertState(second, 'active');
  now(other.expiresAt + 1);
  assert.equal((await request(registration, payload, { cookie: second.cookie })).status, 409);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM users WHERE phone=?').get(payload.phone).n, 1);
});

test('打开试学页不创建记录，主动开始才计时，首次交卷后可注册并跨端取回原答卷',async t=>{
  const {request,sqlite,now}=fixture(t);
  const recovery='7'.repeat(64);
  for (let i=0;i<2;i++) {
    const preview=await request('session',{recovery});
    assert.equal(preview.data.ready,true);
    assert.equal(preview.cookie,'');
    assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM guest_trial_sessions').get().n,0);
  }
  const instant=Date.parse('2026-12-12T13:15:00+08:00');
  now(instant);
  const started=await request('begin',{recovery});
  const state=assertState(started,'active');
  assert.equal(state.startedAt,instant);
  assert.equal(state.expiresAt-instant,3*86400000);
  const call=callWith(request,started.cookie);
  const payload={confirmBind:true,phone:'13900000030',studentName:'试学甲',password,selectedSubjects:defaults};
  assert.equal((await call(registration,payload)).data.code,'TRIAL_FIRST_SUBMISSION');
  await call('learned',{kind:'recitation'});
  const opened=await call('start',{kind:'recitation'});
  const grade=await call('submit',{attemptId:opened.data.attemptId,answers:{}});
  assert.equal(grade.status,200);
  const created=await call(registration,payload);
  const registered=assertState(created,'registered');
  assert.equal(registered.trialId,state.trialId);
  const account=created.rawCookies.find(cookie=>cookie.startsWith('mrxu_session=')).split(';')[0];
  const restored=assertState(await request('session',{}, {cookie:account,host:main}),'registered');
  assert.equal(restored.wrongCount,grade.data.state.wrongCount);
  assert.equal(restored.startedAt,instant);
  assert.equal((await call('session')).status,401);
  assert.equal((await request('session',{recovery})).status,401);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM guest_trial_claims').get().n,1);
  assert.equal((await request('begin',{bind:true},{cookie:account})).data.state.trialId,state.trialId);
});

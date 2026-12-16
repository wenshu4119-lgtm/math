import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { ART_120D_API_PREFIX, handleArt120d, scoreQuizQuestions } from '../src/art-120d.mjs';
import { buildStoredExplanationForQuestion, loadArt120dDetailReferences, validateArt120dDetail,
  validateGeneratedArt120dDetail } from '../src/art-120d-explanations.mjs';
import { checkTrialAllowance, withTrialAllowance } from '../src/trial-allowance.mjs';

const start = '2026-12-08';
const tomorrow = '2026-12-09';
const dayThree = '2026-12-10';
const monday = '2026-12-14';
const image = 'a'.repeat(64) + '.webp';
const solutionImage = 'b'.repeat(64) + '.webp';
const subjects = ['cn', 'math', 'en', 'physics', 'chemistry', 'biology', 'hist', 'politics'];

function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../migrations/20270104_art_study_progress.sql', import.meta.url), 'utf8'));
  const migration = readFileSync(new URL('../migrations/20261210_art_120d_foundation.sql', import.meta.url), 'utf8');
  sqlite.exec(migration);
  sqlite.exec(migration);
  sqlite.exec(readFileSync(new URL('../migrations/20261210_art_100d_universal.sql', import.meta.url), 'utf8'));
  sqlite.exec(readFileSync(new URL('../migrations/20261210_art_closed_quiz.sql', import.meta.url), 'utf8'));
  sqlite.exec(readFileSync(new URL('../migrations/20261211_art_120d_explanations.sql', import.meta.url), 'utf8'));
  const insert = sqlite.prepare('INSERT INTO art_120d_questions (question_id, subject_key, day_index, sequence,' +
    ' module, stem, options, answer, analysis, images, grading_mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  for (const subject of subjects) {
    let sequence = 0;
    for (let day = 1; day <= 120; day++) {
      for (let item = 1; item <= (day === 1 && subject === 'math' ? 10 : 1); item++) {
        const choice = subject !== 'math';
        insert.run([subject, day, item].join('-'), subject, day, ++sequence, '第一章', '练习题 {{image:1}}',
          choice ? '["A. 正确项","B. 干扰项"]' : '[]', choice ? 'A' : '$\\frac{1}{2}$', '标准解析',
          JSON.stringify([{ key: 'art-120d/' + image }]), choice ? 'choice' : 'exact');
      }
    }
  }
  let beforeRun;
  const prepare = (sql, values = []) => ({
    bind: (...values) => prepare(sql, values),
    first: async () => sqlite.prepare(sql).get(...values) || null,
    all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
    async run() {
      await beforeRun?.(sql);
      return { meta: sqlite.prepare(sql).run(...values) };
    },
    execute() {
      const statement = sqlite.prepare(sql);
      return /^\s*(?:INSERT|UPDATE|DELETE)\b/i.test(sql) && !/RETURNING\b/i.test(sql)
        ? { results: [], meta: statement.run(...values) }
        : { results: statement.all(...values) };
    }
  });
  const db = { prepare, async batch(statements) {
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
  const webp = number => new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80, number]);
  const get = async key => {
    const index = [image, solutionImage].findIndex(filename => key === 'art-120d/' + filename);
    if (index < 0) return null;
    const bytes = webp(index);
    return { size: bytes.length, body: bytes, arrayBuffer: async () => bytes.buffer };
  };
  const env = { DB: db, DOWNLOADS_BUCKET: { get, head: get } };
  const publish = () => sqlite.exec('INSERT INTO art_120d_release (id,question_count,subject_day_count) VALUES (1,969,960)');
  const services = {
    checkTrialAllowance, withTrialAllowance,
    resolveAccessIdentity(request) {
      const id = request.headers.get('X-Identity');
      if (!id) return null;
      if (id === 'teacher') return { role: 'teacher' };
      return { studentId: id, role: 'student', gradeBand: id === 'other' || id === 'art-scene' ? 'senior' : 'art',
        trial: id === 'trial', shared: id === 'shared' };
    },
    loadSceneAccount: async (_db, id) => ({ learnerCategory: id === 'art-scene' ? 'art_full' : 'senior_full' }),
    sameOrigin: (request, url) => !request.headers.get('Origin') || request.headers.get('Origin') === url.origin,
    reply: (value, status = 200, headers = {}) => Response.json(value, { status, headers }),
    readJsonBody: request => request.json(),
    decodeImage: () => ({ mime: 'image/png' }),
    validateHandwritingGrade: raw => {
      const score = JSON.parse(raw);
      return { ok: true, value: { passed: score.passed, recognizedText: score.recognizedText, feedback: score.feedback } };
    }
  };
  async function request(route, { id = 'student', today = start, body, method = body ? 'POST' : 'GET', headers = {},
    trustedPaperGrader = true, waitUntil } = {}) {
    const url = new URL('https://mrxu.uk' + ART_120D_API_PREFIX + route);
    const req = new Request(url, {
      method, body: body ? JSON.stringify(body) : undefined, headers: { ...(id ? { 'X-Identity': id } : {}), ...headers }
    });
    const response = await handleArt120d(req, env, url, { ...services, trustedPaperGrader, waitUntil }, today);
    const data = response.headers.get('Content-Type')?.includes('json') ? await response.json() : null;
    return { response, data };
  }
  return { env, publish, request, services, sqlite, onBeforeRun(visitor) { beforeRun = visitor; } };
}

function isolateAnswerImage(env) {
  const original = env.DOWNLOADS_BUCKET;
  const isAnswer = key => key === 'art-120d/' + solutionImage;
  env.DOWNLOADS_BUCKET = {
    get: key => isAnswer(key) ? null : original.get(key),
    head: key => isAnswer(key) ? null : original.head(key)
  };
  env.ART_QUIZ_ANSWERS = {
    get: key => isAnswer(key) ? original.get(key) : null,
    head: key => isAnswer(key) ? original.head(key) : null
  };
}

test('120 天要求过程但只有结论的答卷必须待评，不能直接写分', async () => {
  const { env, publish, request, services, sqlite } = fixture();
  publish();
  sqlite.prepare("UPDATE art_120d_questions SET stem='请给出必要计算过程',answer='4' WHERE question_id='math-1-1'").run();
  const rows = sqlite.prepare("SELECT * FROM art_120d_questions WHERE question_id='math-1-1'").all();
  const [item] = await scoreQuizQuestions(rows, { answers: { 'math-1-1': '4' } }, env, null, 'student', services);
  assert.equal(item.graded, false);
  assert.equal(item.correct, null);
  assert.match(item.parts[0].feedback, /结论正确、过程待评/);
  const opened = (await request('quiz?day=1&subject=math')).data;
  const result = (await request('submit', { body: { attemptId: opened.attemptId, answers: { 'math-1-1': '4' } } })).data;
  assert.equal(result.pendingCount, 1);
  assert.equal(result.light, 'pending');
  assert.equal(sqlite.prepare('SELECT count(*) n FROM art_120d_progress').get().n, 0);
  const review = body => request('self-score', { body: { attemptId: opened.attemptId, wrongIds: [], ...body } });
  assert.equal((await review({})).data.error, 'process_review_required');
  const complete = (await review({ processRight: ['math-1-1'] })).data;
  assert.equal(complete.correct, 0);
  assert.equal(complete.pendingCount,1);
  assert.equal(complete.canSelfScore,false);
  assert.equal(complete.awaitingTeacher,true);
  assert.equal(complete.items[0].gradeSource, '学生自评');
  assert.equal(sqlite.prepare('SELECT count(*) n FROM art_120d_progress').get().n,0);
  const {verifyDailyAttempt}=await import('../src/teacher-review.mjs');
  const reviewed=await verifyDailyAttempt(env.DB,'student',opened.attemptId,'teacher',{'math-1-1':1},start);
  assert.equal(reviewed.correct,1);
  assert.equal(reviewed.reviewSource,'teacher');
  assert.equal(sqlite.prepare('SELECT count(*) n FROM art_120d_progress').get().n,1);
  await assert.rejects(verifyDailyAttempt(env.DB,'student',opened.attemptId,'teacher',{'math-1-1':0},start),/已处理/);
});

test('art guide trial claims the approved subject and item before exposing answer images', async () => {
  const { env, publish, request, sqlite } = fixture();
  env.TRIAL_QUOTA_SECRET = crypto.randomUUID() + crypto.randomUUID();
  sqlite.exec('CREATE TABLE users (id TEXT PRIMARY KEY, status TEXT)');
  sqlite.exec(readFileSync(new URL('../migrations/20261211_trial_allowance.sql', import.meta.url), 'utf8'));
  const guest = (path, headers) => request(path, { id: '', headers });
  assert.equal((await guest('trial-guide?subject=physics')).response.status, 503);
  publish();
  isolateAnswerImage(env);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify(['art-120d/' + solutionImage]), 'physics-1-1');
  sqlite.prepare("UPDATE art_120d_questions SET solution_images=? WHERE question_id IN ('physics-3-1','physics-4-1')")
    .run(JSON.stringify([{ key: 'art-120d/' + 'c'.repeat(64) + '.webp' }]));
  const listing = await guest('trial-guide?subject=physics');
  assert.ok(listing.data.items.every(item => !['physics-3-1', 'physics-4-1'].includes(item.id)));
  assert.equal((await guest('trial-guide?subject=physics&id=physics-3-1')).response.status, 404);
  const assets = 'trial-guide/images/' + solutionImage + '?subject=physics&id=physics-1-1';
  assert.equal((await guest(assets)).data.code, 'TRIAL_ITEM_REQUIRED');
  const firstPath = 'trial-guide?subject=physics&id=physics-1-1';
  const first = await guest(firstPath);
  assert.equal(first.response.status, 200);
  assert.equal(first.data.item.answer, 'A');
  assert.equal(first.data.item.analysis, '标准解析');
  assert.equal(first.data.item.answer_image_url, ART_120D_API_PREFIX + assets);
  const headers = { Cookie: first.response.headers.get('Set-Cookie').split(';')[0] };
  assert.equal((await guest(firstPath, headers)).response.status, 200);
  assert.equal((await guest(assets, headers)).response.status, 200);
  assert.deepEqual((await guest('trial-guide?subject=physics&id=physics-2-1', headers)).data, {
    code: 'TRIAL_EXHAUSTED', subject: '物理', module: 'study_guide'
  });
  assert.equal((await guest('trial-guide?subject=math&id=math-2-1', headers)).response.status, 200);
  assert.ok((await request('quiz?day=1&subject=physics')).data.attemptId);
  assert.equal((await request(firstPath)).data.error, 'quiz_in_progress');
  assert.equal((await request(assets)).data.error, 'quiz_in_progress');
});

test('published calendar attaches all eligible students and includes every Monday through week 20', async () => {
  const { publish, request, sqlite } = fixture();
  assert.equal((await request('calendar', { id: '' })).response.status, 401);
  assert.equal((await request('calendar')).data.error, 'curriculum_unavailable');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS records FROM art_120d_enrollments').get().records, 0);
  publish();
  for (const id of ['other', 'trial', 'shared', 'teacher']) assert.equal((await request('calendar', { id })).response.status, 403);
  const { data } = await request('calendar', { id: 'art-scene' });
  assert.equal(data.startDate, start);
  assert.equal(data.calendar.filter(entry => !entry.rest).length, 120);
  assert.equal(data.calendar.filter(entry => entry.rest).length, 20);
  assert.ok(data.calendar.filter(entry => entry.rest).every(entry => new Date(entry.date).getUTCDay() === 1));
  assert.equal(data.calendar.at(-2).dayIndex, 120);
  assert.equal(data.calendar.at(-1).restDate, '2027-04-26');
  assert.deepEqual(data.subjects.map(subject => subject.key), subjects);
  const joinedOnMonday = (await request('calendar', { today: monday })).data;
  assert.equal(joinedOnMonday.startDate, '2026-12-15');
  assert.equal(joinedOnMonday.current.rest, true);
  assert.equal((await request('calendar', { today: '2026-12-20' })).data.startDate, '2026-12-15');
});

test('released geography appears on the training calendar and keeps maps and answer images separate through a retake', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  assert.equal((await request('day?day=1')).data.subjects.some(subject => subject.key === 'geo'), false);
  sqlite.exec(readFileSync(new URL('../migrations/20261210_geo_120d.sql', import.meta.url), 'utf8'));
  isolateAnswerImage(env);
  const insert = sqlite.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,
    options,answer,analysis,images,solution_images,grading_mode)
    VALUES (?,'geo',?,?,'等高线地形图','据图判断坡度。 {{image:1}}','["A. 甲","B. 乙"]','A','等高线越密坡度越陡。',?,?,'choice')`);
  for (let day = 1; day <= 120; day++) {
    insert.run('geo-' + day, day, day, JSON.stringify([{ key: 'art-120d/' + image }]),
      JSON.stringify([{ key: 'art-120d/' + solutionImage }]));
  }
  assert.deepEqual((await request('calendar')).data.subjects.find(subject => subject.key === 'geo'), { key: 'geo', label: '地理' });
  assert.equal((await request('day?day=120')).data.subjects.find(subject => subject.key === 'geo').items[0].id, 'geo-120');
  assert.equal((await request('images/' + solutionImage)).response.status, 404);
  const daily = (await request('day?day=1')).data.subjects.find(subject => subject.key === 'geo');
  assert.equal(daily.items[0].images[0], ART_120D_API_PREFIX + 'images/' + image);
  const quiz = (await request('quiz?day=1&subject=geo')).data;
  assert.equal(quiz.subjectKey, 'geo');
  assert.equal(quiz.items[0].selectionMode, 'single');
  assert.equal(quiz.items[0].multipleChoice, false);
  for (const item of [...daily.items, ...quiz.items]) {
    for (const key of ['answer', 'teacher_content', 'teacherContent', 'analysis', 'answer_image_url', 'solutionImages']) {
      assert.ok(!Object.hasOwn(item, key), key);
    }
  }
  assert.equal((await request('images/' + image)).response.status, 200);
  assert.equal((await request('images/' + solutionImage)).response.status, 409);
  const result = (await request('submit', { body: { attemptId: quiz.attemptId, answers: { 'geo-1': 'B' } } })).data;
  assert.deepEqual(result.wrongIds, ['geo-1']);
  assert.equal(result.items[0].answer, 'A');
  assert.equal(result.items[0].analysis, '等高线越密坡度越陡。');
  assert.equal(result.items[0].answer_image_url, result.items[0].solutionImages[0]);
  assert.equal((await request(result.items[0].solutionImages[0].slice(ART_120D_API_PREFIX.length))).response.status, 200);
  const retryUrl = `quiz?day=1&subject=geo&mode=wrong_only&attemptId=${quiz.attemptId}`;
  assert.equal(result.nextReviewAt, tomorrow);
  assert.equal(result.canRetest, false);
  assert.equal((await request(retryUrl)).data.error, 'review_not_open');
  assert.equal((await request('result?day=1&subject=geo', { today: tomorrow })).data.canRetest, true);
  const retry = (await request(retryUrl, { today: tomorrow })).data;
  assert.deepEqual(retry.items.map(item => item.id), ['geo-1']);
  const corrected = (await request('submit', { today: tomorrow, body: { attemptId: retry.attemptId, answers: { 'geo-1': 'A' } } })).data;
  assert.equal(corrected.light, 'green');
  assert.equal(corrected.attemptCount, 2);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM art_120d_progress WHERE subject_key <> 'geo'").get().n, 0);
});

test('keeps solutions separate, serves authenticated WebP and protects grading routes', async () => {
  const { publish, request } = fixture();
  publish();
  const { data } = await request('day?day=1');
  assert.equal(data.subjects[0].items[0].images[0], ART_120D_API_PREFIX + 'images/' + image);
  assert.ok(!JSON.stringify(data).includes('标准解析'));
  assert.equal((await request('solutions?day=1')).data.error, 'quiz_not_submitted');
  assert.equal((await request('solutions?day=1', { id: 'teacher' })).data.subjects[0].items[0].analysis, '标准解析');
  assert.equal((await request('grade', { trustedPaperGrader: false,
    body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] } })).data.error, 'teacher_paper_required');
  assert.equal((await request('solutions?day=1', { id: 'other' })).response.status, 403);
  assert.equal((await request('images/' + image, { id: '' })).response.status, 401);
  const { response } = await request('images/' + image, { method: 'HEAD' });
  assert.equal(response.headers.get('Content-Type'), 'image/webp');
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(await response.text(), '');
  assert.equal((await request('images/invalid')).response.status, 404);
  assert.equal((await request('day?day=121')).response.status, 400);
  assert.equal((await request('grade', { body: { dayIndex: 2, subjectKey: 'cn', wrongIds: [] } })).data.error, 'day_not_open');
  assert.equal((await request('grade', { body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] }, today: monday })).data.error, 'rest_day');
  assert.equal((await request('grade', { body: {}, headers: { Origin: 'https://untrusted.example' } })).response.status, 403);
});

test('a solution hash cannot be exposed as a question image even when a stem also references it', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  isolateAnswerImage(env);
  const asset = name => ({ key: 'art-120d/' + name });
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify([asset(solutionImage)]), 'cn-1-1');
  sqlite.prepare('UPDATE art_120d_questions SET images=? WHERE question_id=?')
    .run(JSON.stringify([asset(image), asset(solutionImage)]), 'math-1-1');

  const privateGet = env.ART_QUIZ_ANSWERS.get;
  const publicGet = env.DOWNLOADS_BUCKET.get;
  let solutionReads = 0;
  env.ART_QUIZ_ANSWERS.get = key => { solutionReads++; return privateGet(key); };
  env.DOWNLOADS_BUCKET.get = key => {
    assert.notEqual(key, 'art-120d/' + solutionImage);
    return publicGet(key);
  };

  const assetRoute = 'images/' + solutionImage;
  assert.equal((await request(assetRoute)).response.status, 404);
  const math = (await request('quiz?day=1&subject=math')).data;
  assert.equal(math.items[0].question_image_url, ART_120D_API_PREFIX + 'images/' + image);
  assert.equal((await request(assetRoute)).response.status, 409);
  assert.equal(solutionReads, 0);
  await request('quiz/abandon', { body: { attemptId: math.attemptId } });

  const cn = (await request('quiz?day=1&subject=cn')).data;
  assert.equal((await request(assetRoute)).response.status, 409);
  const result = (await request('submit', { body: { attemptId: cn.attemptId, answers: { 'cn-1-1': 'B' } } })).data;
  assert.equal(result.items[0].answer_image_url, ART_120D_API_PREFIX + assetRoute);
  assert.equal((await request(assetRoute)).response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(solutionReads, 1);
  assert.equal((await request(assetRoute, { id: 'student-2' })).response.status, 404);
  assert.equal(solutionReads, 1);

  env.ART_QUIZ_ANSWERS.get = async key => {
    assert.equal((await request('quiz?day=1&subject=cn&mode=full_retry', { today: tomorrow })).response.status, 200);
    return privateGet(key);
  };
  assert.equal((await request(assetRoute, { today: tomorrow })).response.status, 409, 'opening a retake during R2 read must re-lock the answer');
});

test('moves red to green through just the wrong questions, and seals only after every subject clears', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  isolateAnswerImage(env);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify([{ key: 'art-120d/' + solutionImage }]), 'math-1-1');
  const math = { dayIndex: 1, subjectKey: 'math' };
  const red = { ...math, wrongIds: ['math-1-1', 'math-1-2', 'math-1-3'] };
  const first = await request('grade', { body: red });
  assert.equal(first.data.progress.light, 'red');
  assert.equal(first.data.progress.correct, 7);
  assert.equal((await request('grade', { body: { ...red, wrongIds: [...red.wrongIds].reverse() } })).data.progress.version, 1);
  const wrongOwner = (await request('review', { id: 'student-2' })).data;
  assert.equal(wrongOwner.groups.length, 0);
  const { data } = await request('review', { today: monday });
  assert.equal(data.rest, true);
  assert.equal(data.groups[0].thisWeek, true);
  assert.deepEqual(data.groups[0].items.map(item => item.id), red.wrongIds);
  assert.equal(data.groups[0].items[0].answer, '$\\frac{1}{2}$');
  assert.equal(data.groups[0].items[0].analysis, '标准解析');
  assert.equal(data.groups[0].items[0].answer_image_url, ART_120D_API_PREFIX + 'images/' + solutionImage);
  assert.equal((await request('images/' + solutionImage, { today: monday })).response.status, 200);
  assert.equal((await request('images/' + solutionImage, { id: 'student-2', today: monday })).response.status, 404);
  const sameDayRetry = { ...math, version: 1, wrongIds: red.wrongIds.slice(0, 2) };
  assert.equal((await request('review', { body: sameDayRetry })).data.error, 'review_not_open');
  const next = await request('review', { body: sameDayRetry, today: tomorrow });
  assert.equal(next.data.progress.light, 'yellow');
  assert.equal(next.data.progress.reviewOpenOn, dayThree);
  const grade = { ...math, version: 2, wrongIds: red.wrongIds.slice(0, 1) };
  assert.equal((await request('review', { body: grade, today: tomorrow })).data.error, 'review_not_open');
  assert.equal((await request('review', { body: grade, today: dayThree })).data.progress.light, 'green');
  assert.equal((await request('review', { body: grade, today: dayThree })).data.progress.version, 3);
  assert.equal((await request('review', { body: { ...math, version: 2, wrongIds: [] } })).response.status, 409);
  assert.equal((await request('review')).data.groups.length, 0);
  assert.equal((await request('day?day=1')).data.sealed, false);
  for (const subjectKey of subjects.filter(subject => subject !== 'math')) {
    await request('grade', { body: { dayIndex: 1, subjectKey, wrongIds: [] } });
  }
  assert.equal((await request('day?day=1')).data.sealed, true);
  assert.equal((await request('calendar')).data.calendar[0].sealed, true);
});

test('grades letter choices and math equivalents at closed submission and delays a legacy yellow review', async () => {
  const { publish, request, sqlite } = fixture();
  publish();
  sqlite.prepare('UPDATE art_120d_questions SET answer=? WHERE question_id=?').run('AB', 'cn-1-1');
  const cn = (await request('quiz?day=1&subject=cn')).data;
  assert.equal(cn.items[0].selectionMode, 'multiple');
  assert.equal(cn.items[0].multipleChoice, true);
  assert.equal((await request('submit', { body: { attemptId: cn.attemptId, answers: { 'cn-1-1': 'Ｂ、A' } } })).data.light, 'green');
  const math = (await request('quiz?day=1&subject=math')).data;
  const answers = Object.fromEntries(math.items.slice(0, 8).map(item => [item.id, '0.5']));
  const response = (await request('submit', { body: { attemptId: math.attemptId, answers } })).data;
  assert.equal(response.light, 'yellow');
  assert.equal(response.correct, 8);
  assert.equal((await request('day?day=1')).data.subjects.find(subject => subject.key === 'math').progress.reviewOpenOn, '2026-12-09');
  assert.equal((await request('review')).data.groups.length, 0);
  assert.equal((await request('review', { today: '2026-12-09' })).data.groups.length, 1);
  assert.equal((await request('review', { today: monday })).data.groups.length, 1);
});

test('the shared automatic grader still scores handwritten and open-response answers against stored references', async () => {
  const { env, publish, request, services, sqlite } = fixture();
  publish();
  isolateAnswerImage(env);
  const calls = [];
  const modelResponses = [
    'A',
    '{"results":[{"id":"en-1-1","passed":true,"referenceReadable":true}]}',
    '{"passed":true,"referenceReadable":true,"recognizedText":"订正答案","feedback":"主要得分点正确"}',
    '{"results":[{"id":"physics-1-1","passed":false,"referenceReadable":false}]}'
  ];
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true',
    CF_AI_PLAN_TYPE: 'free',
    CF_AI_DAILY_FREE_NEURONS: '10000',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    AI: {
      async run(_, payload) {
        calls.push(payload);
        return { response: modelResponses.shift() };
      }
    }
  });
  const open = async subject => (await request('quiz?day=1&subject=' + subject)).data.attemptId;
  const score = (id, input) => scoreQuizQuestions(
    [sqlite.prepare('SELECT * FROM art_120d_questions WHERE question_id=?').get(id)],
    input, env, new Request('https://mrxu.uk'), 'student', services);
  const inkData = 'data:image/png;base64,iVBORw0KGgo=';
  const cnAttemptId = await open('cn');
  const { data: objective } = await request('submit', {
    body: { attemptId: cnAttemptId, handwritingImages: { 'cn-1-1': inkData } }
  });
  assert.equal(objective.light, 'green');
  assert.equal(objective.items[0].parts[0].submitted, 'A');
  const rubric = sqlite.prepare("UPDATE art_120d_questions SET grading_mode='rubric', answer='见教师版原书答案'," +
    " analysis='{{image:1}}', solution_images=?, source=? WHERE question_id=?");
  for (const id of ['en-1-1', 'hist-1-1', 'physics-1-1', 'politics-1-1']) {
    rubric.run(JSON.stringify([{ key: 'art-120d/' + solutionImage }]),
      JSON.stringify({ printed_number: 7, analysis_scope: 'module' }), id);
  }
  const [result] = await score('en-1-1', { answers: { 'en-1-1': '说明结论及其依据' } });
  assert.equal(result.correct, true);
  const [stem, standard, response] = calls[1].messages.slice(1);
  assert.match(stem.content[0].text, /原题.*[\s\S]*"printedNumber":7/);
  assert.match(standard.content[0].text, /标准答案.*[\s\S]*"scope":"module"/);
  assert.match(stem.content[1].image_url.url, /^data:image\/webp;base64,/);
  assert.match(standard.content[1].image_url.url, /^data:image\/webp;base64,/);
  assert.notEqual(stem.content[1].image_url.url, standard.content[1].image_url.url);
  assert.match(response.content, /说明结论及其依据/);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify(Array.from({ length: 18 }, () => ({ key: 'art-120d/' + solutionImage }))), 'hist-1-1');
  const [handRubric] = await score('hist-1-1', { handwritingImages: { 'hist-1-1': inkData } });
  assert.equal(handRubric.correct, true);
  assert.equal(handRubric.parts[0].submitted, '订正答案');
  assert.equal(calls[2].messages[1].content.filter(part => part.type === 'image_url').length, 1);
  assert.equal(calls[2].messages[2].content.filter(part => part.type === 'image_url').length, 18);
  assert.match(calls[2].messages.at(-1).content[1].image_url.url, /^data:image\/png;base64,/);
  const missingSource = { status: 503, code: 'grading_source_unavailable' };
  await assert.rejects(score('physics-1-1', { answers: { 'physics-1-1': '答题内容' } }), missingSource);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify([{ key: 'art-120d/' + 'c'.repeat(64) + '.webp' }]), 'politics-1-1');
  await assert.rejects(score('politics-1-1', { answers: { 'politics-1-1': '答题内容' } }), missingSource);
  assert.equal(calls.length, 4);
});

test('Day 3 subjective submission unlocks only its protected solutions and can be resumed and self-scored without AI', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  isolateAnswerImage(env);
  const today = '2026-12-10';
  const questionId = 'cn-3-1';
  const standard = '文章先交代背景，然后说明变化。';
  const analysis = '概括结构时应包括“交代背景”和“说明变化”。{{image:1}}';
  const otherImage = 'c'.repeat(64) + '.webp';
  const files = name => JSON.stringify([{ key: 'art-120d/' + name }]);
  sqlite.prepare(`UPDATE art_120d_questions SET grading_mode='rubric', options='[]',
    answer=?, analysis=?, solution_images=? WHERE question_id=?`).run(standard, analysis, files(solutionImage), questionId);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?').run(files(otherImage), 'physics-3-1');
  let answerReads = 0;
  const getAnswer = env.ART_QUIZ_ANSWERS.get;
  env.ART_QUIZ_ANSWERS.get = key => { answerReads++; return getAnswer(key); };
  await request('calendar');
  const { data: quiz } = await request('quiz?day=3&subject=cn', { today });
  const { attemptId } = quiz;
  const answerRoute = 'images/' + solutionImage;
  const resultRoute = 'result?day=3&subject=cn&attemptId=' + attemptId;
  const selfScore = wrongIds => request('self-score', { today, body: { attemptId, wrongIds } });
  assert.deepEqual(quiz.items[0].images, [ART_120D_API_PREFIX + 'images/' + image]);
  for (const key of ['answer', 'teacherContent', 'analysis', 'answer_image_url', 'solutionImages']) {
    assert.ok(!Object.hasOwn(quiz.items[0], key), key);
  }
  assert.equal((await request(answerRoute)).response.status, 409);
  assert.equal((await request(resultRoute)).response.status, 404);
  assert.equal((await selfScore([])).response.status, 404);
  assert.equal(answerReads, 0);

  const response = await request('submit', { today, body: { attemptId, answers: { [questionId]: '交代背景，说明变化' } } });
  assert.equal(response.response.status, 200);
  assert.equal(response.response.headers.get('Cache-Control'), 'private, no-store');
  const pending = response.data;
  assert.equal(pending.light, 'pending');
  assert.equal(pending.pendingCount, 1);
  assert.equal(pending.canSelfScore, true);
  assert.equal(pending.items[0].graded, false);
  assert.equal(pending.items[0].answer, standard);
  assert.equal(pending.items[0].analysis, analysis);
  assert.equal(pending.items[0].answer_image_url, ART_120D_API_PREFIX + answerRoute);
  assert.equal(answerReads, 0);
  assert.equal((await request(answerRoute)).response.headers.get('Content-Type'), 'image/webp');
  const publicGet = env.DOWNLOADS_BUCKET.get;
  env.DOWNLOADS_BUCKET.get = key => {
    assert.notEqual(key, 'art-120d/' + solutionImage, 'answer delivery must never query the public bucket');
    return publicGet(key);
  };
  env.ART_QUIZ_ANSWERS.get = async () => null;
  assert.equal((await request(answerRoute)).response.status, 404);
  assert.equal((await request(answerRoute, { id: 'teacher' })).response.status, 404);
  env.ART_QUIZ_ANSWERS.get = getAnswer;
  assert.equal((await request(answerRoute, { id: '' })).response.status, 401);
  assert.equal((await request(answerRoute, { id: 'student-2' })).response.status, 404);
  assert.equal((await request('images/' + otherImage)).response.status, 409);
  assert.equal((await request(resultRoute, { id: 'student-2' })).response.status, 404);
  assert.deepEqual((await request(resultRoute)).data, pending);
  assert.deepEqual((await request('quiz/active')).data.activeQuiz,
    { attemptId, dayIndex: 3, subjectKey: 'cn', mode: 'initial', submitted: true });
  assert.equal((await request('submit', { body: { attemptId, answers: { [questionId]: '不可修改' } } })).data.error, 'submission_conflict');
  assert.deepEqual((await request(resultRoute)).data, pending);
  assert.equal((await request('quiz/abandon', { body: { attemptId } })).data.error, 'quiz_already_submitted');
  assert.equal((await selfScore(['physics-3-1'])).data.error, 'invalid_wrong_ids');
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM art_120d_progress').get().count, 0);

  const scored = (await selfScore([questionId])).data;
  assert.equal(scored.light, 'red');
  assert.deepEqual(scored.wrongIds, [questionId]);
  assert.equal(scored.items[0].graded, true);
  assert.deepEqual((await selfScore([questionId])).data, scored);
  assert.equal((await request(answerRoute)).response.headers.get('Content-Type'), 'image/webp');
  const retryDay = '2026-12-11';
  const retryUrl = `quiz?day=3&subject=cn&mode=wrong_only&attemptId=${attemptId}`;
  assert.equal((await request(retryUrl, { today })).data.error, 'review_not_open');
  const retry = (await request(retryUrl, { today: retryDay })).data;
  assert.equal((await request(answerRoute)).response.status, 409);
  const hand = (await request('submit', { today: retryDay, body: { attemptId: retry.attemptId,
    handwritingImages: { [questionId]: 'data:image/png;base64,iVBORw0KGgo=' } } })).data;
  assert.equal(hand.items[0].parts[0].submitted, '手写作答');
  assert.equal(hand.items[0].graded, false);
  const restored = await request('result?day=3&subject=cn&attemptId=' + retry.attemptId, { today: retryDay });
  assert.equal(restored.data.items[0].reviewInk, 'data:image/png;base64,iVBORw0KGgo=');
  const review = rightIds => request('self-score', { today: retryDay, body: { attemptId: retry.attemptId, wrongIds: [], rightIds } });
  assert.equal((await review([])).data.error, 'process_review_required');
  const graded = (await review([questionId])).data;
  assert.equal(graded.light, 'pending');
  assert.equal(graded.items[0].reviewSource, 'student');
  assert.equal(Object.hasOwn(graded.items[0], 'reviewInk'), false);
  assert.deepEqual((await review([questionId])).data, graded);
  const changed = await request('self-score', { today:retryDay,
    body:{ attemptId:retry.attemptId, wrongIds:[questionId], rightIds:[] } });
  assert.equal(changed.response.status, 409);
  assert.equal(changed.data.error, 'review_conflict');
  assert.equal((await request('result?day=3&subject=cn&attemptId=' + retry.attemptId, { today:retryDay })).data.light, 'pending');
});

test('closed training grades a text rubric and reports scoring phrases', async () => {
  const { publish, request, sqlite } = fixture();
  publish();
  const id = 'cn-1-1';
  const scanId = 'cn-1-2';
  const reference = '交代事件背景，说明观点变化';
  sqlite.prepare(`INSERT INTO art_120d_questions
    (question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,images,grading_mode)
    SELECT ?,subject_key,day_index,1000,module,stem,options,answer,analysis,images,grading_mode
    FROM art_120d_questions WHERE question_id=?`).run(scanId, id);
  const update = sqlite.prepare("UPDATE art_120d_questions SET grading_mode='rubric', options='[]', solution_images=?, answer=? WHERE question_id=?");
  update.run('[]', reference, id);
  update.run(JSON.stringify([{ key: 'art-120d/' + solutionImage }]), reference, scanId);
  sqlite.prepare('INSERT INTO art_120d_explanations (question_id,detail_analysis_json) VALUES (?,?)')
    .run(scanId, JSON.stringify(finalAction(testedDetail, '结论：' + reference + '。')));
  const first = (await request('quiz?day=1&subject=cn')).data;
  assert.equal(Object.hasOwn(first.items[0], 'answer'), false);
  assert.equal(Object.hasOwn(first.items[1], 'detail_analysis_json'), false);
  const typed = '说明观点变化\n交代事件背景';
  const result = (await request('submit', {
    body: { attemptId: first.attemptId, answers: { [id]: typed, [scanId]: typed } }
  })).data;
  for (const entry of result.items.slice(0, 2)) {
    assert.equal(entry.correct, true);
    assert.match(entry.parts[0].feedback, /关键步骤与核心内容正确/);
  }
});

test('closed training self-reviews manually verified subjective answers without a solution image', async () => {
  const { publish, request, sqlite } = fixture();
  publish();
  const questionId = 'cn-1-1';
  const answer = '奖赏民众探勘和报告矿藏；扶助民间采矿冶炼；政府严管矿产品买卖。';
  const analysis = '从探矿报矿、开采冶炼和矿产品交易三个环节归纳。';
  const source = JSON.stringify({ answer_provenance: { requires_rubric_review: true } });
  sqlite.prepare(`UPDATE art_120d_questions SET grading_mode='rubric', options='[]', solution_images='[]',
    answer=?, analysis=?, source=? WHERE question_id=?`).run(answer, analysis, source, questionId);

  const { data: quiz } = await request('quiz?day=1&subject=cn');
  assert.equal(Object.hasOwn(quiz.items[0], 'answer'), false);
  const response = await request('submit', { body: { attemptId: quiz.attemptId,
    answers: { [questionId]: '鼓励民间报告矿藏，扶持民间开采冶炼，严格控制矿产品交易。' } } });
  assert.equal(response.response.status, 200);
  const { data: pending } = response;
  assert.equal(pending.canSelfScore, true);
  assert.equal(pending.pendingCount, 1);
  assert.equal(pending.items[0].graded, false);
  assert.equal(pending.items[0].answer, answer);
  assert.equal(pending.items[0].analysis, analysis);
  assert.deepEqual(pending.items[0].solutionImages, []);
  assert.equal(pending.items[0].answer_image_url, null);

  const unchecked = await request('self-score', { body: { attemptId: quiz.attemptId, wrongIds: [] } });
  assert.equal(unchecked.data.error, 'process_review_required');
  const scored = await request('self-score', { body: { attemptId: quiz.attemptId, wrongIds: [], rightIds: [questionId] } });
  assert.equal(scored.response.status, 200);
  assert.equal(scored.data.items[0].graded, false);
  assert.equal(scored.data.items[0].correct, null);
});

test('closed training seals solutions and paper writes until submission or abandonment', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  isolateAnswerImage(env);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify([{ key: 'art-120d/' + solutionImage }]), 'math-1-1');
  assert.equal((await request('quiz?day=2&subject=math')).data.error, 'day_not_open');
  assert.equal((await request('quiz?day=1&subject=math&mode=wrong_only')).data.error, 'retry_not_available');
  const quiz = (await request('quiz?day=1&subject=math')).data;
  const attemptId = quiz.attemptId;
  assert.ok(attemptId);
  assert.equal(quiz.total, 10);
  assert.equal(quiz.mode, 'initial');
  assert.ok(quiz.items.every(item => item.content === item.stem && !('answer' in item) && !('analysis' in item) && !('solutionImages' in item)));
  assert.equal((await request('quiz?day=1&subject=math')).data.attemptId, attemptId);
  assert.equal((await request('quiz/active')).data.activeQuiz.attemptId, attemptId);
  const occupied = await request('quiz?day=1&subject=cn');
  assert.equal(occupied.data.error, 'quiz_in_progress');
  assert.equal(occupied.data.activeQuiz.attemptId, attemptId);
  const resultUrl = 'result?day=1&subject=math&attemptId=' + attemptId;
  assert.equal((await request(resultUrl)).response.status, 404);
  assert.equal((await request('submit', { id: 'student-2', body: { attemptId, answers: {} } })).response.status, 404);
  assert.equal((await request('solutions?day=1')).response.status, 409);
  assert.equal((await request('solutions?day=1', { id: 'teacher' })).response.status, 200);
  assert.equal((await request('review')).response.status, 409);
  assert.equal((await request('images/' + solutionImage)).response.status, 409);
  assert.equal((await request('images/' + solutionImage, { id: 'teacher' })).response.status, 200);
  assert.equal((await request('images/' + solutionImage, { id: 'teacher', method: 'HEAD' })).response.status, 200);
  assert.equal((await request('images/' + image, { method: 'HEAD' })).response.status, 200);
  assert.equal((await request('handwriting', { body: { dayIndex: 1, subjectKey: 'math', itemId: 'math-1-1' } })).data.error, 'quiz_in_progress');
  assert.equal((await request('grade', { body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] } })).response.status, 409);
  assert.equal((await request('submit', { body: { attemptId, wrongIds: [] } })).data.error, 'invalid_answers');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM art_120d_progress').get().total, 0);
  assert.deepEqual((await request('quiz/abandon', { body: { attemptId } })).data, { ok: true });
  assert.equal((await request('images/' + solutionImage)).response.status, 404);
  assert.equal((await request('solutions?day=1')).response.status, 403);
  for (const route of ['grade', 'review', 'handwriting']) {
    const denied = await request(route, { body: { dayIndex: 1, subjectKey: 'cn', answers: { 'cn-1-1': 'A' } } });
    assert.equal(denied.response.status, 409);
    assert.equal(denied.data.error, 'quiz_required');
  }
  assert.equal((await request('grade', { body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] } })).response.status, 200);
});

test('closed submission reports every item and retains earlier scores on wrong-only retry', async () => {
  const { publish, request, sqlite } = fixture();
  publish();
  let date = start;
  const startQuiz = mode => request('quiz?day=1&subject=math&mode=' + mode, { today: date });
  const first = (await startQuiz('initial')).data;
  const submit = body => request('submit', { today: date, body });
  const answers = Object.fromEntries(first.items.slice(0, 7).map(item => [item.id, '0.5']));
  const completion = await submit({ attemptId: first.attemptId, answers });
  assert.equal(completion.response.status, 200);
  const result = completion.data;
  assert.equal(result.attemptCount, 1);
  assert.equal(result.light, 'red');
  assert.equal(result.total, 10);
  assert.equal(result.correct, 7);
  assert.deepEqual(result.wrongIds, ['math-1-8', 'math-1-9', 'math-1-10']);
  const { submitted, expected, correct, feedback } = result.items[0].parts[0];
  assert.deepEqual({ submitted, expected, correct }, { submitted: '0.5', expected: '$\\frac{1}{2}$', correct: true });
  assert.match(feedback, /关键步骤与核心内容正确/);
  assert.deepEqual(result.items[9].parts[0], { submitted: null, expected: '$\\frac{1}{2}$', correct: false });
  assert.equal(result.items[9].analysis, '标准解析');
  assert.deepEqual((await request('result?day=1&subject=math')).data, result);
  assert.deepEqual((await submit({ attemptId: first.attemptId, answers })).data, result);
  for (const mode of ['wrong_only', 'full_retry']) {
    assert.equal((await startQuiz(mode)).data.error, 'review_not_open');
  }
  assert.equal(sqlite.prepare('SELECT attempt_count FROM art_120d_progress').get().attempt_count, 1);
  date = tomorrow;
  const retry = (await startQuiz('wrong_only')).data;
  assert.deepEqual(retry.items.map(item => item.id), result.wrongIds);
  assert.equal((await request('result?day=1&subject=math&attemptId=' + first.attemptId)).response.status, 409);
  const retried = (await submit({
    attemptId: retry.attemptId, answers: { 'math-1-8': '0.5', 'math-1-9': '0.5' }
  })).data;
  assert.equal(retried.attemptCount, 2);
  assert.equal(retried.light, 'green');
  assert.equal(retried.correct, 9);
  assert.equal(retried.items[0].carriedForward, true);
  assert.equal(retried.items[0].parts[0].submitted, '0.5');
  assert.equal(retried.items[0].parts[0].expected, '$\\frac{1}{2}$');
  assert.equal(retried.items[0].analysis, '标准解析');
  assert.deepEqual(retried.wrongIds, ['math-1-10']);
  assert.equal((await startQuiz('full_retry')).data.error, 'review_not_open');
  date = dayThree;
  const full = (await startQuiz('full_retry')).data;
  assert.equal(full.total, 10);
  assert.equal((await submit({ attemptId: full.attemptId, answers: {} })).data.correct, 0);
  const progress = sqlite.prepare('SELECT version,attempt_count,wrong_item_ids_json FROM art_120d_progress').get();
  assert.equal(progress.version, 3);
  assert.equal(progress.attempt_count, 3);
  assert.equal(JSON.parse(progress.wrong_item_ids_json).length, 10);
});

test('closed handwriting is graded only by final submission and shares one rate reservation', async () => {
  const { env, publish, request } = fixture();
  publish();
  let reservations = 0;
  let modelCalls = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    PAPER_RATE_LIMITER: { limit: async () => { reservations++; return { success: true }; } },
    AI: { async run() { modelCalls++; return { response: ['0.5', '[[UNREADABLE]]'][modelCalls - 1] }; } }
  });
  const quiz = (await request('quiz?day=1&subject=math')).data;
  const raw = 'data:image/png;base64,iVBORw0KGgo=';
  assert.equal((await request('handwriting', { body: { dayIndex: 1, subjectKey: 'math', itemId: 'math-1-1', imageBase64: raw } })).response.status, 409);
  assert.equal(modelCalls, 0);
  const graded = await request('submit', { body: {
    attemptId: quiz.attemptId, handwritingImages: { 'math-1-1': raw, 'math-1-2': raw },
    answers: { 'math-1-3': '0.5' }
  } });
  assert.equal(graded.response.status, 200);
  assert.equal(graded.data.correct, 2);
  assert.equal(graded.data.items[0].parts[0].submitted, '0.5');
  assert.equal(graded.data.items[1].parts[0].submitted, null);
  assert.equal(graded.data.items[1].parts[0].correct, false);
  assert.equal(modelCalls, 2);
  assert.equal(reservations, 1);
});

test('an earlier paper backfill cannot write progress after a quiz opens before the write', async () => {
  const { onBeforeRun, publish, request, sqlite } = fixture();
  publish();
  const writeStarted = Promise.withResolvers();
  const allowWrite = Promise.withResolvers();
  onBeforeRun(async sql => {
    if (!sql.startsWith('INSERT INTO art_120d_progress ')) return;
    writeStarted.resolve();
    await allowWrite.promise;
  });
  const pendingLegacy = request('grade', { body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] } });
  await writeStarted.promise;
  const quiz = await request('quiz?day=1&subject=cn');
  allowWrite.resolve();
  assert.equal(quiz.response.status, 200);
  const legacy = await pendingLegacy;
  assert.equal(legacy.response.status, 409);
  assert.equal(legacy.data.error, 'quiz_in_progress');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM art_120d_progress').get().total, 0);
  assert.equal((await request('quiz/active')).data.activeQuiz.attemptId, quiz.data.attemptId);
});

const testedDetail = {
  hook_line: '先找文章中的转折词，再看观点怎么变。',
  formula_or_model: '用转折词前后两处材料归纳作者的主要观点。',
  step_by_step: [
    { step_title: '找转折', action: '对照题干在材料中圈出转折词。', pitfall: '不能仅凭最后一句作答。' },
    { step_title: '归纳依据', action: '用自己的话总结前后观点，保留转折因果。', pitfall: '不要把例子写成全文观点。' }
  ],
  prerequisite_basics: ['转折复句']
};

function finalAction(detail, action) {
  return { ...detail, step_by_step: detail.step_by_step.map((step, index) =>
    index === detail.step_by_step.length - 1 ? { ...step, action } : step) };
}

test('reference reader tests WebP signatures without interpreting the binary RIFF length as UTF-8', async () => {
  const bytes = new Uint8Array(241620);
  bytes.set([0x52, 0x49, 0x46, 0x46, 0xcc, 0xaf, 0x03, 0x00, 0x57, 0x45, 0x42, 0x50]);
  const row = { options: '[]', answer: 'A', analysis: '', source: '{}', module: '', stem: '题干 {{image:1}}',
    images: JSON.stringify(['art-120d/' + image]), solution_images: '[]' };
  const bucket = { get: async () => ({ size: bytes.length, arrayBuffer: async () => bytes.buffer }) };
  const references = await loadArt120dDetailReferences({ DOWNLOADS_BUCKET: bucket }, row);
  assert.match(references[0].images[0], /^data:image\/webp;base64,UklGRsyvAwBXRUJQ/);
});

test('detail accepts one complete fenced JSON object and rejects broken fields or ambiguous outputs', () => {
  const block = '\x60\x60\x60json\n' + JSON.stringify(testedDetail) + '\n\x60\x60\x60';
  assert.deepEqual(validateArt120dDetail('参考结构如下。\n' + block + '\n请逐项核对。').value, testedDetail);
  assert.deepEqual(validateArt120dDetail(block + '\n' + block).reasons, ['detail_invalid_json']);
  assert.deepEqual(validateArt120dDetail({ ...testedDetail, formula_or_model: '公式 $x+\x0crac{1}{2}$' }).reasons,
    ['detail_invalid_formula_or_model']);
  assert.deepEqual(validateArt120dDetail({ ...testedDetail, reference_unreadable: true }).reasons, ['detail_source_unreadable']);
});

test('detail detects HTML tags without swallowing KaTeX inequalities', () => {
  const detail = finalAction(testedDetail, '若 $0<a<1$，解集为 $(a,1)$。若 $a>1$，解集为 $(1,a)$。');
  assert.equal(validateArt120dDetail(detail).ok, true);
  assert.deepEqual(validateArt120dDetail(finalAction(testedDetail, '请看 <a href="/answers">这段原文</a>。')).reasons,
    ['detail_invalid_steps']);
});

test('known TeX command escapes can be repaired inside math spans without repairing incomplete JSON', () => {
  const detail = { ...testedDetail, formula_or_model: '速度比用 $\\frac{v}{\\sqrt{g}}$，条件是 $g>0$。' };
  const correctlyEscaped = JSON.stringify(detail);
  const singleEscapes = correctlyEscaped.replace('\\\\frac', '\\frac').replace('\\\\sqrt', '\\sqrt');
  assert.deepEqual(validateArt120dDetail(correctlyEscaped).value, detail);
  assert.deepEqual(validateArt120dDetail(singleEscapes).value, detail);
  assert.deepEqual(validateArt120dDetail(singleEscapes.slice(0,-1)).reasons, ['detail_invalid_json']);
});

test('new explanations reject generic teaching and require the complete authoritative choice in the last step', () => {
  const row = { subject_key: 'biology', grading_mode: 'choice', answer: 'A、C' };
  const concrete = { ...testedDetail, hook_line: '看到酵母先找细胞核，再和细菌对照。' };
  const one = finalAction(concrete, '酵母和霉菌有细胞核。结论：选 A。');
  const other = finalAction(concrete, '酵母和霉菌有细胞核。结论：选 B、C。');
  const complete = finalAction(concrete, '酵母和霉菌都有成形的细胞核。结论：选 C、A。');
  assert.deepEqual(validateGeneratedArt120dDetail(one, row).reasons, ['detail_choice_conclusion_mismatch']);
  assert.deepEqual(validateGeneratedArt120dDetail(other, row).reasons, ['detail_choice_conclusion_mismatch']);
  assert.equal(validateGeneratedArt120dDetail(complete, row).ok, true);
  assert.equal(validateGeneratedArt120dDetail(finalAction(concrete,
    '酵母和霉菌都有成形的细胞核。因此应选 C、A。'), row).ok, true);
  assert.equal(validateGeneratedArt120dDetail(finalAction(concrete,
    '酵母和霉菌都有成形的细胞核。因此应选 B、A。'), row).ok, false);
  const generic = finalAction({ ...concrete, hook_line: '微生物的分类，你真的了解吗？' },
    '验证每种微生物的分类结果，确保没有遗漏或错误。结论：选 A、C。');
  assert.deepEqual(validateGeneratedArt120dDetail(generic, row).reasons, ['detail_generic_hook', 'detail_generic_action']);
  assert.equal(validateArt120dDetail(generic).ok, true);
  const emptyChem = finalAction({ ...concrete, hook_line: '化学变化和物理变化的区别很关键！' },
    '找出不涉及化学变化的选项。结论：选 A、C。');
  assert.deepEqual(validateGeneratedArt120dDetail(emptyChem, row).reasons, ['detail_generic_hook', 'detail_generic_action']);
  assert.equal(validateGeneratedArt120dDetail({ ...complete, hook_line: '凌家滩文化和红山文化的玉器有啥秘密？' }, row).ok, false);
});

test('an unambiguously numbered English crop must conclude with every answer in the right order', () => {
  const row = { subject_key: 'en', grading_mode: 'rubric', module: '话题1生活与成长 · 汉译英',
    source: '{"analysis_scope":"question"}', analysis: '{{image:1}}\n1.carried;through 2.lookingforward t0' };
  const partial = finalAction(testedDetail, '过去式从题干动词确定。结论：第1小题填 carried、through。');
  const wrong = finalAction(testedDetail, '识别固定搭配。结论：第1小题填 carried、through；第2小题填 look forward to。');
  const merged = finalAction(testedDetail, '识别固定搭配。结论：第1小题填 carried through；第2小题填 looking forward to。');
  const complete = finalAction(testedDetail, '用动词当谓语并匹配持续状态。结论：第1小题填 carried、through；第2小题填 looking forward to。');
  assert.deepEqual(validateGeneratedArt120dDetail(partial, row).reasons, ['detail_english_conclusion_incomplete']);
  assert.deepEqual(validateGeneratedArt120dDetail(wrong, row).reasons, ['detail_english_conclusion_incomplete']);
  assert.deepEqual(validateGeneratedArt120dDetail(merged, row).reasons, ['detail_english_conclusion_incomplete']);
  assert.equal(validateGeneratedArt120dDetail(complete, row).ok, true);
  assert.equal(validateGeneratedArt120dDetail(partial, { ...row, source: '{"analysis_scope":"module"}' }).ok, true);
  const translation = {...row, stem: '原题第 1 题\n这道单句翻译题有两个空。\n{{image:1}}',
    source:'{"analysis_scope":"question","printed_number":1}'};
  assert.equal(validateGeneratedArt120dDetail(partial, translation).ok, true);
  assert.equal(validateGeneratedArt120dDetail(partial, {...translation, module:'语法填空'}).ok, false);
});

test('detail and verified knowledge previews are limited to the owner after submission and during eligible wrong review', async () => {
  const { publish, request, sqlite } = fixture();
  publish();
  sqlite.exec(`CREATE TABLE knowledge_base (kb_id TEXT,subject_key TEXT,title TEXT,textbook_ref TEXT,
    plain_definition TEXT,formula_or_template TEXT)`);
  sqlite.exec(`INSERT INTO knowledge_base VALUES
    ('turn','cn','转折复句','语文语法','前句和后句语意逆转。','虽然 A，但是 B。'),
    ('unrelated','cn','并列复句','语文语法','前句和后句意义并列。','一方面 A，另一方面 B。')`);
  sqlite.prepare(`INSERT INTO art_120d_explanations (question_id,detail_analysis_json,linked_cards_json,linked_guides_json)
    VALUES (?,?,?,'[]')`).run('cn-1-1', JSON.stringify(testedDetail), '[{"id":"legacy:turn","title":"转折复句"}]');
  sqlite.exec(readFileSync(new URL('../migrations/20261211_art_120d_question_details.sql', import.meta.url), 'utf8'));
  const mirrored = () => sqlite.prepare('SELECT detail_analysis_json FROM art_120d_questions WHERE question_id=?').get('cn-1-1').detail_analysis_json;
  assert.deepEqual(JSON.parse(mirrored()), { ...testedDetail,
    linked_cards: [{ id: 'legacy:turn', title: '转折复句' }], linked_guides: [] });
  const { data: quiz } = await request('quiz?day=1&subject=cn');
  const route = `knowledge-preview?attemptId=${quiz.attemptId}&questionId=cn-1-1&type=card&id=legacy:turn`;
  assert.ok(!Object.hasOwn(quiz.items[0], 'detail_analysis_json'));
  assert.ok(!Object.hasOwn((await request('quiz/active')).data.activeQuiz.items[0], 'detail_analysis_json'));
  assert.ok(!Object.hasOwn((await request('day?day=1')).data.subjects[0].items[0], 'detail_analysis_json'));
  assert.equal((await request(route)).response.status, 409);
  const { data: result } = await request('submit', { body: { attemptId: quiz.attemptId, answers: { 'cn-1-1': 'B' } } });
  assert.equal(result.items[0].detail_analysis_status, 'ready');
  assert.equal(result.items[0].detail_analysis_json.hook_line, testedDetail.hook_line);
  assert.deepEqual(result.items[0].detail_analysis_json.linked_cards, [{ id: 'legacy:turn', title: '转折复句' }]);
  assert.equal((await request(route, { id: '' })).response.status, 401);
  assert.equal((await request(route, { id: 'other-student' })).response.status, 404);
  assert.equal((await request(route.replace('legacy:turn', 'legacy:unrelated'))).response.status, 404);
  assert.equal((await request(route.replace('cn-1-1', 'cn-2-1'))).response.status, 404);
  const preview = await request(route);
  assert.equal(preview.response.headers.get('Cache-Control'), 'private, no-store');
  assert.match(preview.data.content, /虽然 A，但是 B/);
  assert.equal(preview.data.subject, 'cn');
  assert.equal((await request('review')).data.groups.length, 0);
  const wrong = (await request('review', { today: tomorrow })).data.groups[0];
  assert.equal(wrong.attemptId, quiz.attemptId);
  assert.equal(wrong.items[0].detail_analysis_status, 'ready');
  assert.equal((await request('knowledge-preview?day=1&subject=cn&questionId=cn-1-1&type=card&id=legacy:turn', { today: tomorrow })).response.status, 200);
  sqlite.prepare('UPDATE art_120d_explanations SET detail_analysis_json=NULL WHERE question_id=?').run('cn-1-1');
  assert.equal(mirrored(), null);
  const withoutDetail = (await request('result?day=1&subject=cn')).data.items[0];
  assert.equal(withoutDetail.detail_analysis_status, 'unavailable');
  assert.deepEqual(withoutDetail.detail_analysis_links.linked_cards, [{ id: 'legacy:turn', title: '转折复句' }]);
  assert.equal((await request(route)).response.status, 200);
  await request('quiz?day=1&subject=cn&mode=wrong_only', { today: tomorrow });
  assert.equal((await request(route)).response.status, 409);
  assert.equal((await request('review')).response.status, 409);
});

test('learning aggregates topics, allows linked previews and uses an independent example without exposing test references', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  const learningJobs = [];
  let modelCalls = 0;
  Object.assign(env, { PAPER_AI_ENABLED: 'true', AI: { async run() { modelCalls++; throw new Error('unexpected generation'); } } });
  sqlite.exec(`CREATE TABLE knowledge_base (kb_id TEXT,subject_key TEXT,title TEXT,textbook_ref TEXT,
    plain_definition TEXT,formula_or_template TEXT);
    INSERT INTO knowledge_base VALUES ('set','math','集合常用运算','数学','交集保留共同元素。','交集运算');
    UPDATE art_120d_questions SET module='专题一集合 · 考点1集合', answer='REAL-ANSWER-ONLY',
      analysis='REAL-ANALYSIS-ONLY' WHERE subject_key='math' AND day_index=1;
    INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
      VALUES ('math-1-1','[{"id":"legacy:set","title":"集合常用运算"}]','[]');`);
  sqlite.prepare('UPDATE art_120d_explanations SET detail_analysis_json=? WHERE question_id=?')
    .run(JSON.stringify({ ...testedDetail, hook_line: 'REAL-HOOK-ONLY' }), 'math-1-1');
  const { response, data } = await request('learn?day=1', { waitUntil: task => learningJobs.push(task) });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  const { items } = data.subjects.find(subject => subject.key === 'math');
  assert.equal(items.length, 1);
  assert.equal(items[0].topic, '集合');
  assert.equal(items[0].studyCards[0].id, 'legacy:set');
  assert.match(items[0].example.stem, /交集|cap/);
  assert.equal(items[0].example.workedExampleAnalysis.step_by_step.length, 2);
  assert.doesNotMatch(JSON.stringify(data), /REAL-ANSWER-ONLY|REAL-ANALYSIS-ONLY|REAL-HOOK-ONLY|detail_analysis_json/);
  assert.equal(learningJobs.length, 0);
  assert.equal(modelCalls, 0);
  const preview = 'knowledge-preview?stage=learn&day=1&subject=math&questionId=math-1-1&type=card&id=legacy:set';
  assert.equal((await request(preview)).response.status, 200);
  assert.equal((await request(preview.replace('subject=math', 'subject=cn'))).response.status, 404);
  assert.equal((await request('learn?day=2')).data.error, 'day_not_open');
  assert.equal((await request(preview.replace('day=1', 'day=2'))).data.error, 'day_not_open');
  assert.deepEqual((await request('review?summary=1')).data, { count: 0 });
  const quiz = await request('quiz?day=1&subject=cn');
  assert.equal(quiz.response.status, 200);
  assert.equal((await request('learn?day=1')).data.error, 'quiz_in_progress');
  assert.equal((await request(preview)).data.error, 'quiz_in_progress');
  assert.equal((await request('review?summary=1')).data.error, 'quiz_in_progress');
  await request('submit', { body: { attemptId: quiz.data.attemptId, answers: { 'cn-1-1': 'B' } } });
  assert.deepEqual((await request('review?summary=1')).data, { count: 0 });
  assert.deepEqual((await request('review?summary=1', { today: tomorrow })).data, { count: 1 });
});

test('the study guide scopes standard answers and linked cards to learning, then restores review after submission', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  isolateAnswerImage(env);
  sqlite.exec(`CREATE TABLE knowledge_base (kb_id TEXT,subject_key TEXT,title TEXT,textbook_ref TEXT,
    plain_definition TEXT,formula_or_template TEXT);
    INSERT INTO knowledge_base VALUES ('turn','cn','转折复句','语文语法','前后语意相反。','虽然 A，但是 B。');`);
  sqlite.prepare('UPDATE art_120d_questions SET solution_images=? WHERE question_id=?')
    .run(JSON.stringify([{ key: 'art-120d/' + solutionImage }]), 'cn-1-1');
  sqlite.prepare(`INSERT INTO art_120d_explanations (question_id,detail_analysis_json,linked_cards_json,linked_guides_json)
    VALUES (?,?,?,'[]')`).run('cn-1-1', JSON.stringify(testedDetail), '[{"id":"legacy:turn","title":"转折复句"}]');

  const route = 'study-guide?day=1&subject=cn';
  const preview = 'knowledge-preview?stage=learn&day=1&subject=cn&questionId=cn-1-1&type=card&id=legacy:turn';
  assert.equal((await request(route, { id: '' })).response.status, 401);
  assert.equal((await request(route, { id: 'teacher' })).response.status, 403);
  assert.equal((await request(route.replace('day=1', 'day=2'))).data.error, 'day_not_open');

  const { response, data } = await request(route);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.deepEqual(data.subjects.map(subject => subject.key), ['cn']);
  const [{ items: [question], microGuides }] = data.subjects;
  assert.ok(microGuides.length > 0);
  assert.equal(question.stem, '练习题 {{image:1}}');
  assert.equal(question.images[0], ART_120D_API_PREFIX + 'images/' + image);
  assert.equal(question.answer, 'A');
  assert.equal(question.answer_image_url, question.solutionImages[0]);
  assert.deepEqual(question.detail_analysis_json, { ...testedDetail,
    linked_cards: [{ id: 'legacy:turn', title: '转折复句' }], linked_guides: [] });
  const imageRoute = question.answer_image_url.slice(ART_120D_API_PREFIX.length);
  const before = await request(imageRoute);
  assert.equal(before.response.status, 200);
  assert.equal(before.response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(before.response.headers.get('Content-Type'), 'image/webp');
  assert.equal((await request(imageRoute, { id: '' })).response.status, 401);
  assert.equal((await request(imageRoute.replace('subject=cn', 'subject=math'))).response.status, 404);
  assert.equal((await request('images/' + solutionImage)).response.status, 404);
  assert.match((await request(preview)).data.content, /虽然 A，但是 B/);

  const { data: quiz } = await request('quiz?day=1&subject=cn');
  const { data: active } = await request('quiz/active');
  for (const item of [quiz.items[0], active.activeQuiz.items[0]]) {
    for (const key of ['answer', 'analysis', 'solutionImages', 'answer_image_url', 'detail_analysis_json']) {
      assert.equal(Object.hasOwn(item, key), false, key);
    }
  }
  for (const locked of [route, preview, imageRoute]) {
    assert.equal((await request(locked)).response.status, 409, locked);
  }
  assert.equal((await request('result?day=1&subject=cn')).response.status, 404);
  const { data: result } = await request('submit', { body: { attemptId: quiz.attemptId, answers: { 'cn-1-1': 'B' } } });
  assert.deepEqual(result.wrongIds, ['cn-1-1']);
  assert.equal(result.items[0].answer, 'A');
  assert.equal(result.items[0].detail_analysis_json.hook_line, testedDetail.hook_line);
  assert.equal((await request(result.items[0].answer_image_url.slice(ART_120D_API_PREFIX.length))).response.status, 200);
  const retest = await request('quiz?day=1&subject=cn&mode=wrong_only', { today: tomorrow });
  assert.equal(Object.hasOwn(retest.data.items[0], 'detail_analysis_json'), false);
  assert.equal((await request('review')).response.status, 409);
});

test('a cold study guide generates once and retains the validated result in D1', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  sqlite.exec(`INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
    VALUES ('cn-1-1','[]','[]');`);
  let modelCalls = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    AI: { async run() {
      modelCalls++;
      return { response: JSON.stringify(finalAction(testedDetail, '保留题设讨论的转折关系。结论：选 A。')) };
    } }
  });

  const route = 'study-guide?subject=cn';
  const first = await request(route);
  assert.equal(first.response.status, 200);
  assert.equal(first.data.dayIndex, 1);
  assert.equal(first.data.subjects[0].items[0].detail_analysis_status, 'ready');
  assert.equal(first.data.subjects[0].items[0].detail_analysis_json.hook_line, testedDetail.hook_line);
  const stored = sqlite.prepare('SELECT detail_analysis_json, source_hash FROM art_120d_explanations WHERE question_id=?').get('cn-1-1');
  assert.equal(JSON.parse(stored.detail_analysis_json).hook_line, testedDetail.hook_line);
  assert.equal(stored.source_hash.length, 64);
  assert.deepEqual((await request(route)).data, first.data);
  assert.equal(modelCalls, 1);
});

test('a quiz opened during study generation blocks the pending response', { timeout: 5000 }, async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  sqlite.exec(`INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
    VALUES ('cn-1-1','[]','[]');`);
  const modelStarted = Promise.withResolvers();
  const modelFinished = Promise.withResolvers();
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    AI: { async run() {
      modelStarted.resolve();
      await modelFinished.promise;
      return { response: JSON.stringify(finalAction(testedDetail, '保留题设讨论的转折关系。结论：选 A。')) };
    } }
  });

  const studying = request('study-guide?day=1&subject=cn');
  try {
    const event = await Promise.race([modelStarted.promise.then(() => 'generating'), studying.then(() => 'returned')]);
    assert.equal(event, 'generating');
    assert.equal((await request('quiz?day=1&subject=cn')).response.status, 200);
  } finally {
    modelFinished.resolve();
  }
  const blocked = await studying;
  assert.equal(blocked.response.status, 409);
  assert.equal(blocked.data.error, 'quiz_in_progress');
  assert.equal(Object.hasOwn(blocked.data, 'subjects'), false);
});

test('first learning schedules uncached analysis and keeps it out of the learning response', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  sqlite.exec(`DELETE FROM art_120d_questions WHERE day_index=16 AND question_id<>'math-16-1';
    INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
      VALUES ('math-16-1','[]','[]');`);
  const programs = [];
  Object.assign(env, { PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    AI: { async run() { return { response: JSON.stringify(testedDetail) }; } } });
  await request('calendar', { today: start });
  const lesson = await request('learn?day=16', {
    today: '2026-12-25', waitUntil: task => programs.push(task)
  });
  assert.equal(lesson.response.status, 200);
  assert.equal(programs.length, 1);
  assert.equal(lesson.data.subjects[0].items[0].example, null);
  assert.doesNotMatch(JSON.stringify(lesson.data), /转折词|标准解析/);
  await Promise.all(programs);
  const detail = sqlite.prepare("SELECT detail_analysis_json FROM art_120d_explanations WHERE question_id='math-16-1'").get();
  assert.equal(JSON.parse(detail.detail_analysis_json).hook_line, testedDetail.hook_line);
});

test('learning avoids reusing a previous example with a scan shared by a current exam question', async () => {
  const { publish, request, sqlite } = fixture();
  publish();
  sqlite.prepare("INSERT INTO art_120d_explanations (question_id,detail_analysis_json) VALUES ('cn-1-1',?)")
    .run(JSON.stringify(testedDetail));
  sqlite.exec("UPDATE art_120d_questions SET stem='另一道训练题' WHERE question_id='cn-2-1'");
  const quiz = await request('quiz?day=1&subject=cn');
  await request('submit', { body: { attemptId: quiz.data.attemptId, answers: { 'cn-1-1': 'A' } } });
  const today = '2026-12-09';
  const wrapped = result => result.data.subjects.find(subject => subject.key === 'cn').items[0].example;
  assert.equal(wrapped(await request('learn?day=2', { today })), null);
  sqlite.exec("UPDATE art_120d_questions SET images='[]' WHERE question_id='cn-2-1'");
  assert.equal(wrapped(await request('learn?day=2', { today })).id, 'cn-1-1');
});

test('submission returns while a single leased generation runs and a later review reads its permanent result', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  sqlite.prepare(`INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
    VALUES ('cn-1-1','[]','[]')`).run();
  const enteredModel = Promise.withResolvers();
  const finishModel = Promise.withResolvers();
  const jobs = [];
  let modelCalls = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    AI: { async run() {
      modelCalls++;
      enteredModel.resolve();
      await finishModel.promise;
      return { response: JSON.stringify(finalAction(testedDetail, '保留题设讨论的转折关系。结论：选 A。')) };
    } }
  });
  const waitUntil = task => jobs.push(task);
  const { data: quiz } = await request('quiz?day=1&subject=cn', { waitUntil });
  assert.equal(jobs.length, 0);
  const { data: submitted } = await request('submit', { waitUntil, body: { attemptId: quiz.attemptId, answers: {} } });
  assert.equal(submitted.items[0].detail_analysis_status, 'pending');
  assert.equal(submitted.items[0].answer, 'A');
  await enteredModel.promise;
  assert.equal(jobs.length, 1);
  assert.equal((await request('result?day=1&subject=cn', { waitUntil })).data.items[0].detail_analysis_status, 'pending');
  assert.equal(jobs.length, 1);
  finishModel.resolve();
  await Promise.all(jobs);
  const { data: ready } = await request('result?day=1&subject=cn', { waitUntil });
  assert.equal(ready.items[0].detail_analysis_status, 'ready');
  assert.equal(ready.items[0].detail_analysis_json.step_by_step[1].step_title, '归纳依据');
  assert.equal(modelCalls, 1);
  assert.equal(sqlite.prepare('SELECT length(source_hash) n FROM art_120d_explanations').get().n, 64);
  assert.ok(!Object.hasOwn(JSON.parse(sqlite.prepare('SELECT result_json FROM art_quiz_attempts').get().result_json).items[0],
    'detail_analysis_json'));
  assert.equal(validateArt120dDetail({ ...testedDetail, hook_line: '长'.repeat(36) }).ok, false);
  assert.equal(validateArt120dDetail({ ...testedDetail, step_by_step: testedDetail.step_by_step.slice(0, 1) }).ok, false);
});

test('a failed generation keeps original review available and suppresses immediate duplicate charges', async () => {
  const { env, publish, request, sqlite } = fixture();
  publish();
  sqlite.prepare(`INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
    VALUES ('cn-1-1','[]','[]')`).run();
  let modelCalls = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    AI: { async run() {
      modelCalls++;
      return { response: JSON.stringify({ reference_unreadable: true }) };
    } }
  });
  const jobs = [];
  const waitUntil = task => jobs.push(task);
  const { data: quiz } = await request('quiz?day=1&subject=cn', { waitUntil });
  const submitted = await request('submit', { waitUntil, body: { attemptId: quiz.attemptId, answers: {} } });
  assert.equal(submitted.response.status, 200);
  await Promise.all(jobs);
  const { data: review } = await request('result?day=1&subject=cn', { waitUntil });
  assert.equal(review.items[0].detail_analysis_status, 'unavailable');
  assert.equal(review.items[0].detail_analysis_json, null);
  assert.equal(review.items[0].answer, 'A');
  assert.equal(review.items[0].analysis, '标准解析');
  assert.equal(modelCalls, 1);
  assert.equal(jobs.length, 1);
  const failure = sqlite.prepare('SELECT failure_count,lease_until,retry_after FROM art_120d_explanations').get();
  assert.equal(failure.failure_count, 1);
  assert.equal(failure.lease_until, null);
  assert.ok(failure.retry_after > Date.now() / 1000);
});

test('bulk generation gets a quota rejection code without invoking the model', async () => {
  const { env, publish, sqlite } = fixture();
  publish();
  sqlite.prepare(`INSERT INTO art_120d_explanations(question_id,linked_cards_json,linked_guides_json)
    VALUES ('cn-1-1','[]','[]')`).run();
  let modelCalls = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '0',
    AI: { async run() { modelCalls++; return { response: '{}' }; } }
  });
  assert.deepEqual(await buildStoredExplanationForQuestion(env.DB, env, 'cn-1-1'),
    { questionId: 'cn-1-1', status: 'failed', reason: 'quota_rejected' });
  assert.equal(modelCalls, 0);
});

test('120 天学习记录按人隔离，草稿拒绝旧版本和越卷写入，提交重放有明确结果', async () => {
  const { publish, request } = fixture();
  publish();
  const mark = { dayIndex: 1, subjectKey: 'cn', itemId: 'cn-1-1', learned: true };
  assert.equal((await request('study-mark', { body: mark })).response.status, 200);
  assert.equal((await request('study-mark', { body: { ...mark, dayIndex: 2 } })).response.status, 409);
  const guide = 'study-guide?day=1&subject=cn';
  assert.deepEqual((await request(guide)).data.subjects[0].learnedIds, ['cn-1-1']);
  assert.deepEqual((await request(guide, { id: 'student-2' })).data.subjects[0].learnedIds, []);
  const { attemptId } = (await request('quiz?day=1&subject=cn')).data;
  assert.equal((await request('study-mark', { body: mark })).data.error, 'quiz_in_progress');
  const answers = { 'cn-1-1': 'A' };
  const draft = { attemptId, inputMode: 'online', revision: 0, answers, strokes: {} };
  const post = (fields, id) => request('quiz/draft', { id, body: { ...draft, ...fields } });
  assert.equal((await post({}, 'student-2')).response.status, 409);
  assert.equal((await post({ answers: { 'cn-2-1': 'A' } })).response.status, 400);
  assert.equal((await post({})).data.revision, 1);
  assert.equal((await post({})).data.error, 'draft_conflict');
  const resumed = (await request('quiz/active')).data.activeQuiz;
  assert.deepEqual(resumed.draft.answers, answers);
  assert.ok(!Object.hasOwn(resumed.items[0], 'answer'));
  const submit = (revision, value = 'A') => request('submit', { body: { attemptId, revision, answers: { 'cn-1-1': value } } });
  assert.equal((await submit(0)).data.error, 'draft_conflict');
  const accepted = (await submit(1)).data;
  assert.equal(accepted.light, 'green');
  assert.deepEqual((await submit(1)).data, accepted);
  assert.equal((await submit(1, 'B')).data.error, 'submission_conflict');
  assert.equal((await post({ revision: 1 })).response.status, 409);
});

const trainingQueue = 'review?queue=1';
const trainingCount = 'review?queue=1&summary=1';

test('基础错题队列：待自评时先收已判错的客观题，逐题保存手写自评，整科和教师复核补收漏项', async t => {
  const { env, publish, request, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  sqlite.prepare(`UPDATE art_120d_questions SET grading_mode='rubric',source=?
    WHERE question_id IN ('math-1-2','math-1-3','math-1-4')`)
    .run(JSON.stringify({ answer_provenance: { requires_rubric_review: true } }));
  const quiz = (await request('quiz?day=1&subject=math')).data;
  const { attemptId } = quiz;
  const answers = Object.fromEntries(quiz.items.slice(4).map(item => [item.id, '0.5']));
  Object.assign(answers, { 'math-1-1': '0.75', 'math-1-3': '手算结果为三分之一', 'math-1-4': '我的过程保留在草稿纸上' });
  const body = { attemptId, answers, handwritingImages: { 'math-1-2': 'data:image/png;base64,iVBORw0KGgo=' } };
  const frozen = (await request('submit', { body })).data;
  assert.equal(frozen.pendingCount, 3);
  assert.deepEqual(frozen.wrongIds, ['math-1-1']);
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
  const decide = (itemId, decision, id) => request('self-score', { id, body: { attemptId, itemId, decision } });
  for (const [itemId, owner] of [['math-1-2', 'student-2'], ['math-1-1'], ['cn-1-1']]) {
    const { response } = await decide(itemId, 'wrong', owner);
    assert.ok(response.status >= 400 && response.status < 500);
  }
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
  for (let i = 0; i < 2; i++) {
    assert.deepEqual((await decide('math-1-2', 'wrong')).data, { itemId: 'math-1-2', decision: 'wrong' });
    assert.deepEqual((await request(trainingCount)).data, { count: 2 });
  }
  assert.deepEqual((await decide('math-1-4', 'right')).data, { itemId: 'math-1-4', decision: 'right' });
  assert.equal((await request('quiz/active')).data.activeQuiz.attemptId, attemptId);
  assert.equal((await request('submit', { body })).data.attemptId, attemptId);
  assert.deepEqual((await request(trainingCount)).data, { count: 2 });
  assert.deepEqual((await request(trainingCount, { id: 'student-2' })).data, { count: 0 });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_120d_progress').get().n, 0);

  // The third item was never sent through the single-item route.
  const final = { attemptId, wrongIds: ['math-1-2', 'math-1-3'], rightIds: ['math-1-4'] };
  const held = (await request('self-score', { body: final })).data;
  assert.equal(held.awaitingTeacher, true);
  assert.equal(held.pendingCount, 1);
  assert.equal((await request('self-score', { body: final })).data.awaitingTeacher, true);
  assert.deepEqual((await request(trainingCount)).data, { count: 3 });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_120d_progress').get().n, 0);
  const { verifyDailyAttempt } = await import('../src/teacher-review.mjs');
  await verifyDailyAttempt(env.DB, 'student', attemptId, 'teacher', { 'math-1-4': 0 }, start);
  assert.deepEqual((await request(trainingCount)).data, { count: 4 });
  const queue = (await request(trainingQueue)).data;
  assert.equal(queue.groups.length, 1);
  assert.deepEqual(queue.groups[0].items.map(item => item.id).sort(), ['math-1-1', 'math-1-2', 'math-1-3', 'math-1-4']);
  assert.equal(queue.groups[0].progress.canRetest, false);
});

test('基础错题队列：未掌握和退出草稿分开，按科复测时只消答对的题，不冒充整科通过', async t => {
  const { publish, request, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  const mark = (subjectKey, itemId) => request('study-mark', { body: { dayIndex: 1, subjectKey, itemId, unmastered: true } });
  assert.equal((await mark('cn', 'cn-1-1')).response.status, 200);
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
  for (const id of ['math-1-1', 'math-1-7', 'math-1-7']) {
    assert.equal((await mark('math', id)).response.status, 200);
  }
  assert.deepEqual((await request(trainingCount)).data, { count: 3 });
  assert.deepEqual((await request(trainingCount, { id: 'student-2' })).data, { count: 0 });
  const groups = (await request(trainingQueue)).data.groups;
  assert.deepEqual(Object.fromEntries(groups.map(group => [group.subjectKey, group.items.map(item => item.id).sort()])),
    { cn: ['cn-1-1'], math: ['math-1-1', 'math-1-7'] });
  const retry = 'quiz?day=1&subject=math&mode=wrong_only';
  assert.equal((await request(retry)).data.error, 'review_not_open');
  const { attemptId } = (await request('quiz?day=1&subject=math')).data;
  const draft = { attemptId, revision: 0, inputMode: 'online', answers: { 'math-1-8': '999' }, strokes: {} };
  assert.equal((await request('quiz/draft', { body: draft })).data.revision, 1);
  assert.equal((await request(trainingQueue)).data.error, 'quiz_in_progress');
  assert.equal((await request('quiz/abandon', { body: { attemptId } })).data.ok, true);
  assert.deepEqual((await request(trainingCount)).data, { count: 3 });

  const opened = (await request(retry, { today: tomorrow })).data;
  assert.deepEqual(opened.items.map(item => item.id).sort(), ['math-1-1', 'math-1-7']);
  assert.doesNotMatch(JSON.stringify(opened), /标准解析|teacherContent|expected|solutionImages/);
  const body = { attemptId: opened.attemptId, answers: { 'math-1-1': '0.5', 'math-1-7': '0.75' } };
  const result = (await request('submit', { today: tomorrow, body })).data;
  assert.equal(result.queueOnly, true);
  assert.equal(result.correct, 1);
  assert.deepEqual(result.wrongIds, ['math-1-7']);
  assert.equal((await request('submit', { today: tomorrow, body })).data.queueOnly, true);
  assert.deepEqual((await request(trainingCount, { today: tomorrow })).data, { count: 2 });
  const left = (await request(trainingQueue, { today: tomorrow })).data.groups;
  assert.deepEqual(Object.fromEntries(left.map(group => [group.subjectKey, group.items.map(item => item.id)])),
    { cn: ['cn-1-1'], math: ['math-1-7'] });
  assert.equal(left.find(group => group.subjectKey === 'math').progress.canRetest, false);
  assert.equal(left.find(group => group.subjectKey === 'cn').progress.canRetest, true);
  assert.equal((await request(retry, { today: tomorrow })).data.error, 'review_not_open');
  const last = (await request(retry, { today: dayThree })).data;
  assert.deepEqual(last.items.map(item => item.id), ['math-1-7']);
  assert.equal((await request('submit', { today: dayThree, body: {
    attemptId: last.attemptId, answers: { 'math-1-7': '0.5' }
  } })).data.queueOnly, true);
  assert.deepEqual((await request(trainingCount, { today: dayThree })).data, { count: 1 });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_120d_progress').get().n, 0);
  assert.equal((await request('quiz?day=1&subject=math', { today: dayThree })).data.total, 10);
});

test('基础错题队列：整科绿灯仍收九对一错的残题，隔日复测答对后旧交卷重放不会重新点亮', async t => {
  const { publish, request, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  const quiz = (await request('quiz?day=1&subject=math')).data;
  const answers = Object.fromEntries(quiz.items.map(item => [item.id, '0.5']));
  answers['math-1-10'] = '0.75';
  const body = { attemptId: quiz.attemptId, answers };
  const result = (await request('submit', { body })).data;
  assert.equal(result.correct, 9);
  assert.equal(result.light, 'green');
  assert.equal((await request('submit', { body })).data.attemptCount, 1);
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
  assert.deepEqual((await request('review')).data.groups, []);
  const group = (await request(trainingQueue)).data.groups[0];
  assert.equal(group.subjectKey, 'math');
  assert.deepEqual(group.items.map(item => item.id), ['math-1-10']);
  assert.equal(group.progress.canRetest, false);
  const retry = 'quiz?day=1&subject=math&mode=wrong_only';
  assert.equal((await request(retry)).data.error, 'review_not_open');
  const next = (await request(retry, { today: tomorrow })).data;
  assert.deepEqual(next.items.map(item => item.id), ['math-1-10']);
  const fixed = (await request('submit', { today: tomorrow, body: {
    attemptId: next.attemptId, answers: { 'math-1-10': '0.5' }
  } })).data;
  assert.equal(fixed.correct, 10);
  assert.equal(fixed.attemptCount, 2);
  assert.equal((await request('submit', { today: tomorrow, body })).data.attemptCount, 1);
  assert.deepEqual((await request(trainingCount, { today: tomorrow })).data, { count: 0 });
  assert.deepEqual((await request(trainingQueue, { today: tomorrow })).data.groups, []);
});

test('基础错题队列：手写错题单独复测，学生自评正确需待老师核验后才消题', async t => {
  const { env, publish, request, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  const itemId = 'math-1-3';
  sqlite.prepare("UPDATE art_120d_questions SET grading_mode='rubric',source=? WHERE question_id=?")
    .run(JSON.stringify({ answer_provenance: { requires_rubric_review: true } }), itemId);
  const mark = { dayIndex: 1, subjectKey: 'math', itemId, unmastered: true };
  assert.equal((await request('study-mark', { body: mark })).response.status, 200);
  const { attemptId } = (await request('quiz?day=1&subject=math&mode=wrong_only', { today: tomorrow })).data;
  const body = { attemptId, handwritingImages: { [itemId]: 'data:image/png;base64,iVBORw0KGgo=' } };
  const pending = (await request('submit', { today: tomorrow, body })).data;
  assert.equal(pending.pendingCount, 1);
  assert.deepEqual((await request(trainingCount, { today: tomorrow })).data, { count: 1 });
  const held = (await request('self-score', { today: tomorrow, body: { attemptId, rightIds: [itemId], wrongIds: [] } })).data;
  assert.equal(held.awaitingTeacher, true);
  assert.deepEqual((await request(trainingCount, { today: tomorrow })).data, { count: 1 });
  const { verifyDailyAttempt } = await import('../src/teacher-review.mjs');
  const verified = await verifyDailyAttempt(env.DB, 'student', attemptId, 'teacher', { [itemId]: 1 }, tomorrow);
  assert.equal(verified.queueOnly, true);
  assert.deepEqual((await request(trainingCount, { today: tomorrow })).data, { count: 0 });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_120d_progress').get().n, 0);
});

test('基础错题队列兼容旧卷：另一设备的过期自评不能覆盖已保存的单题判错', async t => {
  const { request, publish, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  const itemId = 'cn-1-1';
  sqlite.prepare("UPDATE art_120d_questions SET grading_mode='rubric',options='[]',source=? WHERE question_id=?")
    .run(JSON.stringify({ answer_provenance: { requires_rubric_review: true } }), itemId);
  const { attemptId } = (await request('quiz?day=1&subject=cn')).data;
  const frozen = (await request('submit', { body: { attemptId, answers: { [itemId]: '我的答案' } } })).data;
  assert.equal(frozen.pendingCount, 1);
  const decision = { itemId, decision: 'wrong' };
  assert.deepEqual((await request('self-score', { body: { attemptId, ...decision } })).data, decision);
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
  const stale = await request('self-score', { body: { attemptId, wrongIds: [], rightIds: [itemId] } });
  assert.equal(stale.response.status, 409);
  assert.equal(stale.data.error, 'review_conflict');
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
  const resumed = (await request('result?day=1&subject=cn&attemptId=' + attemptId)).data;
  assert.equal(resumed.canSelfScore, true);
  assert.deepEqual(resumed.selfDecisions, { [itemId]: 'wrong' });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_120d_progress').get().n, 0);
  const confirmed = (await request('self-score', { body: { attemptId, wrongIds: [itemId], rightIds: [] } })).data;
  assert.deepEqual(confirmed.wrongIds, [itemId]);
  assert.deepEqual((await request(trainingCount)).data, { count: 1 });
});

test('基础错题队列换科：不再展示或新开原科错题，恢复分配后可接续', async t => {
  const { request, publish, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  const flag = { dayIndex: 1, subjectKey: 'cn', itemId: 'cn-1-1', unmastered: true };
  assert.equal((await request('study-mark', { body: flag })).response.status, 200);
  sqlite.exec(`CREATE TABLE student_admin_settings (student_id TEXT PRIMARY KEY, art_subjects_json TEXT);
    INSERT INTO student_admin_settings VALUES ('student','["math"]')`);
  assert.deepEqual((await request('day?day=1')).data.subjects.map(group => group.key), ['math']);
  assert.deepEqual((await request(trainingCount)).data, { count: 0 });
  assert.deepEqual((await request(trainingQueue)).data.groups, []);
  const path = 'quiz?day=1&subject=cn&mode=wrong_only';
  assert.equal((await request(path, { today: tomorrow })).response.status, 403);
  assert.equal((await request('quiz/active')).data.activeQuiz, null);
  sqlite.exec(`UPDATE student_admin_settings SET art_subjects_json='["cn","math"]'`);
  assert.deepEqual((await request(trainingCount, { today: tomorrow })).data, { count: 1 });
  assert.deepEqual((await request(path, { today: tomorrow })).data.items.map(item => item.id), [flag.itemId]);
});

test('基础错题队列纸笔复测：旧纸卷未包含的未掌握项保留，复测重放不影响数量', async t => {
  const { request, publish, sqlite } = fixture();
  t.after(() => sqlite.close());
  publish();
  const scope = { dayIndex: 1, subjectKey: 'math' };
  const wrongIds = ['math-1-1', 'math-1-2', 'math-1-3'];
  assert.equal((await request('grade', { body: { ...scope, wrongIds } })).response.status, 200);
  const flag = { ...scope, itemId: 'math-1-6', unmastered: true };
  assert.equal((await request('study-mark', { today: tomorrow, body: flag })).response.status, 200);
  const paper = (await request('review', { today: dayThree })).data.groups[0];
  assert.deepEqual(paper.items.map(item => item.id), wrongIds);
  assert.deepEqual((await request(trainingCount, { today: dayThree })).data, { count: 4 });
  const body = { ...scope, version: 1, wrongIds: [] };
  assert.equal((await request('review', { today: dayThree, body })).response.status, 200);
  assert.equal((await request('review', { today: dayThree, body })).data.progress.version, 2);
  const left = (await request(trainingQueue, { today: dayThree })).data.groups;
  assert.deepEqual(left.flatMap(group => group.items.map(item => item.id)), [flag.itemId]);
  assert.deepEqual((await request(trainingCount, { today: dayThree })).data, { count: 1 });
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { ART_120D_API_PREFIX, handleArt120d, scoreQuizQuestions } from '../src/art-120d.mjs';

const start = '2026-12-08';
const monday = '2026-12-14';
const image = 'a'.repeat(64) + '.webp';
const solutionImage = 'b'.repeat(64) + '.webp';
const subjects = ['cn', 'math', 'en', 'physics', 'chemistry', 'biology', 'hist', 'politics'];

function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  const migration = readFileSync(new URL('../migrations/20261210_art_120d_foundation.sql', import.meta.url), 'utf8');
  sqlite.exec(migration);
  sqlite.exec(migration);
  sqlite.exec(readFileSync(new URL('../migrations/20261210_art_100d_universal.sql', import.meta.url), 'utf8'));
  sqlite.exec(readFileSync(new URL('../migrations/20261210_art_closed_quiz.sql', import.meta.url), 'utf8'));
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
      return /^\s*(?:INSERT|UPDATE|DELETE)\b/i.test(sql)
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
    trustedPaperGrader = true } = {}) {
    const url = new URL('https://mrxu.uk' + ART_120D_API_PREFIX + route);
    const req = new Request(url, {
      method, body: body ? JSON.stringify(body) : undefined, headers: { ...(id ? { 'X-Identity': id } : {}), ...headers }
    });
    const response = await handleArt120d(req, env, url, { ...services, trustedPaperGrader }, today);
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
  const retry = (await request(`quiz?day=1&subject=geo&mode=wrong_only&attemptId=${quiz.attemptId}`)).data;
  assert.deepEqual(retry.items.map(item => item.id), ['geo-1']);
  const corrected = (await request('submit', { body: { attemptId: retry.attemptId, answers: { 'geo-1': 'A' } } })).data;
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

test('moves red to green through just the wrong questions, and seals only after every subject clears', async () => {
  const { publish, request } = fixture();
  publish();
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
  const sameDayRetry = { ...math, version: 1, wrongIds: red.wrongIds.slice(0, 2) };
  assert.equal((await request('review', { body: sameDayRetry })).data.progress.light, 'yellow');
  const grade = { ...math, version: 2, wrongIds: red.wrongIds.slice(0, 1) };
  assert.equal((await request('review', { body: grade })).data.progress.light, 'green');
  assert.equal((await request('review', { body: grade })).data.progress.version, 3);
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
  assert.deepEqual((await request('submit', { body: { attemptId, answers: { [questionId]: '不可修改' } } })).data, pending);
  assert.equal((await request('quiz/abandon', { body: { attemptId } })).data.error, 'quiz_already_submitted');
  assert.equal((await selfScore(['physics-3-1'])).data.error, 'invalid_wrong_ids');
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM art_120d_progress').get().count, 0);

  const scored = (await selfScore([questionId])).data;
  assert.equal(scored.light, 'red');
  assert.deepEqual(scored.wrongIds, [questionId]);
  assert.equal(scored.items[0].graded, true);
  assert.deepEqual((await selfScore([questionId])).data, scored);
  assert.equal((await request(answerRoute)).response.headers.get('Content-Type'), 'image/webp');
  const retry = (await request(`quiz?day=3&subject=cn&mode=wrong_only&attemptId=${attemptId}`, { today })).data;
  assert.equal((await request(answerRoute)).response.status, 409);
  const hand = (await request('submit', { today, body: { attemptId: retry.attemptId,
    handwritingImages: { [questionId]: 'data:image/png;base64,iVBORw0KGgo=' } } })).data;
  assert.equal(hand.items[0].parts[0].submitted, '手写作答');
  assert.equal(hand.items[0].graded, false);
  assert.equal((await request('self-score', { today, body: { attemptId: retry.attemptId, wrongIds: [] } })).data.light, 'green');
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
  const startQuiz = mode => request('quiz?day=1&subject=math&mode=' + mode);
  const first = (await startQuiz('initial')).data;
  const submit = body => request('submit', { body });
  const answers = Object.fromEntries(first.items.slice(0, 7).map(item => [item.id, '0.5']));
  const completion = await submit({ attemptId: first.attemptId, answers });
  assert.equal(completion.response.status, 200);
  const result = completion.data;
  assert.equal(result.attemptCount, 1);
  assert.equal(result.light, 'red');
  assert.equal(result.total, 10);
  assert.equal(result.correct, 7);
  assert.deepEqual(result.wrongIds, ['math-1-8', 'math-1-9', 'math-1-10']);
  assert.deepEqual(result.items[0].parts[0], { submitted: '0.5', expected: '$\\frac{1}{2}$', correct: true });
  assert.deepEqual(result.items[9].parts[0], { submitted: null, expected: '$\\frac{1}{2}$', correct: false });
  assert.equal(result.items[9].analysis, '标准解析');
  assert.deepEqual((await request('result?day=1&subject=math')).data, result);
  assert.deepEqual((await submit({ attemptId: first.attemptId, answers })).data, result);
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

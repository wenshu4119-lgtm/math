import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { ART_100D_API_PREFIX, handleArt100d } from '../src/art-100d.mjs';
import { artCycleAt, artStudyDate, artStudyWeek } from '../src/art-study-cycle.mjs';
import { checkTrialAllowance, withTrialAllowance } from '../src/trial-allowance.mjs';

const subjects = ['cn', 'math', 'en', 'hist', 'geo', 'politics'];
const tuesday = '2026-12-08';
const monday = '2026-12-14';
const nextTuesday = '2026-12-15';
const imageName = 'a'.repeat(64) + '.webp';
const imageUrl = 'https://art.mrxu.uk' + ART_100D_API_PREFIX + 'images/' + imageName;
const teacherImage = 'b'.repeat(64) + '.webp';
const teacherImageUrl = 'https://mrxu.uk' + ART_100D_API_PREFIX + 'images/' + teacherImage;

function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../migrations/20270104_art_study_progress.sql', import.meta.url), 'utf8'));
  const migration = readFileSync(new URL('../migrations/20261210_art_100d_universal.sql', import.meta.url), 'utf8');
  sqlite.exec(migration);
  sqlite.exec(migration);
  for (const file of ['20261210_art_120d_foundation.sql', '20261210_art_closed_quiz.sql', '20261210_art_recitation_review.sql']) {
    sqlite.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  const seed = sqlite.prepare('INSERT INTO art_100d_items VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  for (let day = 1; day <= 100; day++) {
    for (const subject of subjects) {
      for (let item = 1; item <= (day === 1 ? 10 : 1); item++) {
        const sequence = day === 1 ? item : day + 9;
        const answer = subject === 'math' ? '$\\frac{1}{2}$' : '标准答案';
        seed.run([subject, day, item].join('-'), subject, day, sequence, '必修', '第一课', answer + ' {{image:1}}',
          '{{blank}} {{image:1}}', JSON.stringify([answer]), JSON.stringify([imageUrl]), JSON.stringify([imageUrl]),
          item === 10 ? 'manual' : 'auto');
      }
    }
  }
  let beforeProgressWrite;
  const prepare = (sql, params = []) => ({
    selects: /^\s*(?:SELECT|WITH)\b/i.test(sql) || /RETURNING\b/i.test(sql),
    bind: (...bound) => prepare(sql, bound),
    first: async () => sqlite.prepare(sql).get(...params) || null,
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => {
      if (beforeProgressWrite && /^(?:INSERT INTO|UPDATE) art_100d_progress\b/.test(sql)) {
        const replace = beforeProgressWrite;
        beforeProgressWrite = undefined;
        replace(sqlite);
      }
      return { meta: sqlite.prepare(sql).run(...params) };
    }
  });
  const db = {
    prepare,
    async batch(statements) {
      const values = [];
      for (const statement of statements) values.push(await (statement.selects ? statement.all() : statement.run()));
      return values;
    }
  };
  const webp = new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]);
  const object = { body: webp, size: webp.byteLength, httpEtag: '"sample-etag"' };
  const lookupObject = async key => ['art-100d/' + imageName, 'art-100d/' + teacherImage].includes(key) ? object : null;
  const env = { DB: db, DOWNLOADS_BUCKET: { get: lookupObject, head: lookupObject } };
  const services = {
    checkTrialAllowance, withTrialAllowance,
    resolveAccessIdentity: request => {
      const id = request.headers.get('X-Test-Student');
      if (!id) return null;
      if (id === 'teacher') return { role: 'teacher' };
      if (id === 'free-art') return {
        role: 'student', studentId: id, accountId: id, sessionAccount: true, gradeBand: 'art',
        membershipAccess: { selfRegistered: true, premium: false, unrestricted: false, subscriptions: [] }
      };
      return { studentId: id, role: 'student', gradeBand: id === 'other' ? 'senior' : 'art' };
    },
    loadSceneAccount: async () => ({ learnerCategory: 'senior_full' }),
    sameOrigin: (request, url) => !request.headers.get('Origin') || request.headers.get('Origin') === url.origin,
    reply: (data, status = 200, headers = {}) => Response.json(data, { status, headers }),
    readJsonBody: request => request.json(),
    decodeImage: data => {
      if (!data.startsWith('data:image/png;base64,')) throw new Error('Invalid fixture image');
      return { mime: 'image/png' };
    }
  };
  async function request(path, { body, today = tuesday, id = 'first-student', host = 'mrxu.uk',
    method = body == null ? 'GET' : 'POST', headers = {}, trustedPaperGrader = true } = {}) {
    const url = new URL('https://' + host + ART_100D_API_PREFIX + path);
    const req = new Request(url, { method, body: body == null ? undefined : JSON.stringify(body),
      headers: { ...(id ? { 'X-Test-Student': id } : {}), ...headers } });
    const response = await handleArt100d(req, env, url, { ...services, trustedPaperGrader }, today);
    const data = response.headers.get('Content-Type')?.startsWith('application/json') && method !== 'HEAD'
      ? await response.json() : null;
    return { response, data };
  }
  return { env, request, sqlite, beforeProgressWrite: callback => { beforeProgressWrite = callback; } };
}

test('art card trial serves one full card, only its images, and blocks direct access to the closed course', async () => {
  const { env, request, sqlite } = fixture();
  env.TRIAL_QUOTA_SECRET = crypto.randomUUID() + crypto.randomUUID();
  sqlite.exec("CREATE TABLE users (id TEXT PRIMARY KEY, status TEXT); INSERT INTO users VALUES ('free-art','active')");
  sqlite.exec(readFileSync(new URL('../migrations/20261211_trial_allowance.sql', import.meta.url), 'utf8'));
  sqlite.prepare("UPDATE art_100d_items SET teacher_images=? WHERE item_id IN ('math-1-3','math-1-4')")
    .run(JSON.stringify([teacherImageUrl]));
  const guest = (path, headers) => request(path, { id: null, headers });
  const listing = await guest('trial?subject=math');
  assert.deepEqual(Object.keys(listing.data.items[0]), ['id', 'title']);
  assert.ok(listing.data.items.every(item => !['math-1-3', 'math-1-4'].includes(item.id)));
  assert.equal((await guest('trial?subject=math&id=math-1-3')).response.status, 404);
  const [first, second] = listing.data.items;
  const url = item => 'trial?subject=math&id=' + item.id;
  const asset = filename => 'trial/images/' + filename + '?subject=math&id=' + first.id;
  assert.equal((await guest(asset(imageName))).data.code, 'TRIAL_ITEM_REQUIRED');
  const open = await guest(url(first));
  assert.equal(open.response.status, 200);
  assert.equal(open.response.headers.get('X-Mrxu-Trial'), '1');
  assert.equal(open.data.item.frontContent, '{{blank}} {{image:1}}');
  assert.match(open.data.item.content, /frac/);
  assert.equal(open.data.item.images[0], ART_100D_API_PREFIX + asset(imageName));
  const headers = { Cookie: open.response.headers.get('Set-Cookie').split(';')[0] };
  assert.equal((await guest(url(first), headers)).response.status, 200);
  assert.equal((await guest(asset(imageName), headers)).response.status, 200);
  assert.equal((await guest(asset(teacherImage), headers)).response.status, 404);
  assert.deepEqual((await guest(url(second), headers)).data, {
    code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'knowledge_card'
  });
  assert.equal((await guest('trial?subject=en&id=en-1-1', headers)).response.status, 200);
  assert.equal((await request('calendar', { id: 'free-art' })).response.status, 403);
  assert.equal((await request(url(first), { id: 'free-art' })).response.status, 200);
  assert.equal((await request(url(second), { id: 'free-art' })).data.code, 'TRIAL_EXHAUSTED');
  assert.equal((await request(url(first))).response.headers.get('X-Mrxu-Trial'), null);
  assert.equal((await request(url(second))).response.status, 200);
});

test('enrollment is private and the calendar includes 100 new days, 20 review days and 20 Mondays', async () => {
  const { request, sqlite } = fixture();
  assert.equal((await request('calendar', { id: null })).response.status, 401);
  assert.equal((await request('enroll', { body: {}, headers: { Origin: 'https://other.example' } })).response.status, 403);
  assert.equal((await request('enroll', { body: {}, host: 'mrxu.uk', id: 'other' })).response.status, 403);
  assert.equal((await request('calendar')).data.active, false);
  const { data } = await request('enroll', { body: {} });
  assert.equal(data.startDate, '2026-12-08');
  assert.equal(data.calendar.length, 140);
  assert.equal(data.calendar.filter(entry => entry.rest).length, 20);
  assert.equal(data.calendar.filter(entry => !entry.rest).length, 120);
  assert.equal(data.calendar.filter(entry => entry.review).length, 20);
  assert.ok(data.calendar.filter(entry => entry.rest).every(entry => new Date(entry.date).getUTCDay() === 1));
  assert.deepEqual(data.subjects.map(subject => subject.key), subjects);
  assert.equal(data.calendar[6].weekDay, null);
  assert.equal(data.calendar[6].dayIndex, null);
  assert.equal(data.calendar[7].dayIndex, 7);
  assert.equal(data.calendar.at(-2).dayIndex, 120);
  assert.equal(data.calendar.at(-1).week, 20);
  assert.equal(data.calendar.at(-1).rest, true);
  assert.equal((await request('enroll', { body: {}, today: nextTuesday })).data.startDate, tuesday);
  const mondayJoin = await request('enroll', { body: {}, id: 'second-student', today: monday });
  assert.equal(mondayJoin.data.startDate, nextTuesday);
  assert.equal(mondayJoin.data.current.rest, true);
  assert.equal(mondayJoin.data.current.dayIndex, null);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM art_100d_enrollments').get().count, 2);
});

test('Day 101 has persistent personalized review cards and an independently graded closed worksheet', async () => {
  const { request, sqlite } = fixture();
  const today = artStudyDate(tuesday, 101);
  await request('enroll', { body: {} });
  const initial = await request('quiz?day=1&subject=cn');
  await request('submit', { body: { attemptId: initial.data.attemptId, answers: {
    ...Object.fromEntries(initial.data.items.slice(0, 9).map(item => [item.id, ['标准答案']]))
  } } });
  assert.equal((await request('day?day=101')).data.error, 'day_not_open');
  const review = await request('day?day=101', { today });
  assert.equal(review.data.review, true);
  assert.equal(review.data.subjects[0].items[0].id, 'cn-1-10');
  assert.ok(review.data.subjects[0].items.every(item => !item.content.includes('标准答案')));
  assert.equal((await request('grade', { today, trustedPaperGrader: false, body: { dayIndex: 101 } })).data.error, 'teacher_paper_required');
  const opened = await request('quiz?day=101&subject=cn', { today });
  assert.equal(opened.data.items.length, 10);
  assert.equal((await request('day?day=101&stage=recite', { today })).data.error, 'quiz_in_progress');
  const result = await request('submit', { today, body: { attemptId: opened.data.attemptId,
    answers: Object.fromEntries(opened.data.items.map(item => [item.id, ['标准答案']])) } });
  assert.equal(result.data.light, 'green');
  assert.equal(result.data.correct, opened.data.items.length);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM art_100d_review_progress WHERE day_index=101').get().n, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM art_100d_progress WHERE day_index=101').get().n, 0);
  const fifthSunday = artStudyWeek(tuesday, 20);
  assert.equal(fifthSunday.lastSourceDay, 119);
  assert.equal(fifthSunday.lastDay, 120);
  assert.equal(artCycleAt(tuesday, fifthSunday.reviewDate).phase, 'round1');
  assert.equal(artCycleAt(tuesday, artStudyDate(tuesday, 121)).phase, 'round2');
  assert.equal(artCycleAt(tuesday, artStudyDate(tuesday, 181)).phase, 'complete');
});

test('背诵盖章以当日实际分配且有背诵内容的学科计算，回填与日历相同', async () => {
  const { request, sqlite } = fixture();
  sqlite.exec(`CREATE TABLE student_admin_settings (student_id TEXT PRIMARY KEY, art_subjects_json TEXT);
    INSERT INTO student_admin_settings VALUES ('first-student', '["cn","math","en","phys","chem","bio"]')`);
  await request('enroll', { body:{} });
  const { data: day } = await request('day?day=1&stage=test');
  assert.deepEqual(day.subjects.map(row => row.key), ['cn','math','en']);
  for (const [i, { key, worksheetToken }] of day.subjects.entries()) {
    const marked = await request('grade', { body:{ dayIndex:1, subjectKey:key, worksheetToken, wrongIds:[] } });
    assert.equal(marked.data.sealed, i === day.subjects.length - 1);
  }
  assert.equal((await request('calendar')).data.calendar[0].sealed, true);
  sqlite.exec(`UPDATE student_admin_settings SET art_subjects_json='["phys"]'`);
  assert.equal((await request('calendar')).data.calendar[0].sealed, false);
  sqlite.close();
});

test('P1-16 / P1-37 缺课日只计有内容且被分配的学科，背诵、回填、日历共用范围', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  sqlite.exec(`CREATE TABLE student_admin_settings (student_id TEXT PRIMARY KEY, art_subjects_json TEXT);
    INSERT INTO student_admin_settings VALUES ('first-student', '["cn","math","phys"]')`);
  const calendar = (await request('enroll', { body:{} })).data;
  assert.deepEqual(calendar.lights, { gray:240, green:0, yellow:0, red:0 });
  sqlite.exec("DELETE FROM art_100d_items WHERE day_index=1 AND subject_key='math'");
  const day = (await request('day?day=1&stage=test')).data;
  assert.deepEqual(day.subjects.map(subject => subject.key), ['cn']);
  const marked = (await request('grade', { body: { dayIndex:1, subjectKey:'cn',
    worksheetToken:day.subjects[0].worksheetToken, wrongIds:[] } })).data;
  assert.equal(marked.sealed, true);
  const updated = (await request('calendar')).data;
  assert.equal(updated.current.sealed, true);
  assert.deepEqual(updated.lights, { gray:238, green:1, yellow:0, red:0 });
  assert.equal((await request('day?day=1&stage=recite')).data.sealed, true);
  sqlite.exec(`UPDATE student_admin_settings SET art_subjects_json='["phys"]'`);
  const empty = (await request('calendar')).data;
  assert.equal(empty.current.sealed, false);
  assert.deepEqual(empty.lights, { gray:0, green:0, yellow:0, red:0 });
});

test('keeps answers in recitation and enforces date, ownership, grading thresholds and all-subject seal', async () => {
  const { request, sqlite } = fixture();
  const setAnswer = sqlite.prepare('UPDATE art_100d_items SET answers = ? WHERE item_id = ?');
  setAnswer.run(JSON.stringify(['$' + '{N}^{*}$']), 'math-1-2');
  setAnswer.run(JSON.stringify(['$' + '{x}_{1}\\le \\alpha$']), 'math-1-3');
  await request('enroll', { body: {} });
  const { data: recite } = await request('day?day=1&stage=recite');
  let { data: study } = await request('day?day=1&stage=test');
  assert.equal(recite.subjects[0].items[0].content, '标准答案 {{image:1}}');
  assert.deepEqual(recite.subjects[0].items[0].highlights, ['标准答案']);
  assert.equal(study.subjects[0].items[0].content, '{{blank}} {{image:1}}');
  assert.equal(study.subjects[0].items[0].blankCount, 1);
  assert.deepEqual(study.subjects[0].items[0].images, [imageUrl.replace('art.mrxu.uk', 'mrxu.uk')]);
  assert.equal(recite.subjects[0].items[0].frontContent, study.subjects[0].items[0].content);
  assert.deepEqual(recite.subjects[0].items[0].frontImages, study.subjects[0].items[0].images);
  assert.ok(!Object.hasOwn(study.subjects[0].items[0], 'frontContent'));
  assert.ok(!JSON.stringify(study).includes('标准答案'));
  const tokens = Object.fromEntries(study.subjects.map(subject => [subject.key, subject.worksheetToken]));
  assert.match(tokens.cn, /^[0-9a-f]{64}$/);
  assert.equal(recite.subjects[0].worksheetToken, tokens.cn);
  assert.equal((await request('day?day=100')).data.canGrade, false);
  assert.equal((await request('grade', { body: { dayIndex: 2, subjectKey: 'cn', wrongIds: [] } })).data.error, 'day_not_open');
  assert.equal((await request('grade', { body: { dayIndex: 1, subjectKey: 'cn', worksheetToken: tokens.cn,
    wrongIds: ['en-1-3'] } })).data.error, 'invalid_wrong_ids');
  assert.equal((await request('day?day=1&stage=recite', { today: monday })).data.error, 'rest_day');
  assert.equal((await request('grade', { body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] }, today: monday })).data.error, 'rest_day');
  const initial = { dayIndex: 1, subjectKey: 'cn', worksheetToken: tokens.cn, wrongIds: ['cn-1-1', 'cn-1-2', 'cn-1-3'] };
  const red = await request('grade', { body: initial });
  assert.equal(red.data.progress.light, 'red');
  assert.equal(red.data.progress.correct, 7);
  assert.equal(red.data.sealed, false);
  assert.equal((await request('grade', { body: initial })).data.progress.version, 1);
  assert.equal((await request('grade', { body: { ...initial, wrongIds: [] } })).data.error, 'grade_already_recorded');
  assert.equal((await request('review')).data.groups.length, 0);
  const mathAnswers = Object.fromEntries(Array.from({ length: 9 }, (_, index) => ['math-1-' + (index + 1), [index < 8 ? '0.5' : '0.6']]));
  mathAnswers['math-1-2'] = ['N^*'];
  mathAnswers['math-1-3'] = ['x_1≤α'];
  mathAnswers['math-1-10'] = ['0.5'];
  const direct = { dayIndex: 1, subjectKey: 'math', worksheetToken: tokens.math, answers: mathAnswers };
  assert.equal((await request('grade', { body: direct })).data.error, 'quiz_required');
  assert.equal((await request('review', { body: { ...direct, version: 1 } })).data.error, 'quiz_required');
  const { data: mathQuiz } = await request('quiz?day=1&subject=math');
  const green = await request('submit', { body: { attemptId: mathQuiz.attemptId, answers: mathAnswers } });
  assert.equal(green.data.correct, 9);
  assert.equal(green.data.light, 'green');
  assert.deepEqual(green.data.wrongIds, ['math-1-9']);
  for (const subjectKey of subjects.slice(2)) {
    await request('grade', { body: { dayIndex: 1, subjectKey, worksheetToken: tokens[subjectKey], wrongIds: [] } });
  }

  const wednesday = '2026-12-09';
  const group = (await request('review', { today: wednesday })).data.groups[0];
  assert.equal(group.items.length, 3);
  assert.equal(group.worksheetToken, tokens.cn);
  const dropOne = { dayIndex: 1, subjectKey: 'cn', version: 1, worksheetToken: group.worksheetToken,
    wrongIds: ['cn-1-1', 'cn-1-2'] };
  const yellow = await request('review', { body: dropOne, today: wednesday });
  assert.equal(yellow.data.progress.light, 'yellow');
  assert.equal(yellow.data.progress.correct, 8);
  assert.equal(yellow.data.sealed, false);
  assert.equal((await request('review', { body: dropOne, today: wednesday })).data.progress.version, 2);
  assert.equal((await request('review', { body: { ...dropOne, wrongIds: [] }, today: wednesday })).data.error, 'stale_progress');
  const mondayReview = await request('review?stage=recite', { today: monday });
  assert.equal(mondayReview.data.rest, true);
  assert.equal(mondayReview.data.groups[0].items.length, 2);
  assert.equal(mondayReview.data.groups[0].items[0].content, '标准答案 {{image:1}}');
  assert.deepEqual(mondayReview.data.groups[0].items[0].highlights, ['标准答案']);
  assert.equal((await request('review', { today: '2026-12-21' })).data.groups.length, 0);
  assert.equal((await request('review', { today: nextTuesday })).data.groups.length, 1);
  const clear = await request('review', { body: { ...dropOne, version: 2, wrongIds: ['cn-1-1'] }, today: monday });
  assert.equal(clear.data.progress.correct, 9);
  assert.equal(clear.data.progress.light, 'green');
  assert.deepEqual(clear.data.progress.pendingIds, []);
  assert.equal(clear.data.sealed, true);
  assert.equal((await request('calendar', { today: monday })).data.calendar[0].sealed, true);
  assert.equal((await request('review', { today: monday })).data.groups.length, 0);
  await request('enroll', { body: {}, id: 'second-student' });
  study = (await request('day?day=1&stage=test', { id: 'second-student' })).data;
  assert.equal(study.sealed, false);
  assert.equal(study.subjects[0].progress.light, 'pending');
});

test('red and yellow both delay scored retakes until the day after the latest paper submission', async () => {
  const { request } = fixture();
  await request('enroll', { body: {} });
  const { data: study } = await request('day?day=1');
  const tokens = Object.fromEntries(study.subjects.map(subject => [subject.key, subject.worksheetToken]));
  const yellow = await request('grade', { body: { dayIndex: 1, subjectKey: 'en', worksheetToken: tokens.en,
    wrongIds: ['en-1-1', 'en-1-2'] } });
  assert.equal(yellow.data.progress.light, 'yellow');
  const initial = { dayIndex: 1, subjectKey: 'cn', worksheetToken: tokens.cn, wrongIds: ['cn-1-1', 'cn-1-2', 'cn-1-3'] };
  await request('grade', { body: initial });
  assert.deepEqual((await request('review')).data.groups, []);
  const body = { ...initial, version: 1, wrongIds: ['cn-1-1', 'cn-1-2'] };
  assert.equal((await request('review', { body })).data.error, 'review_not_open');
  const firstRetry = await request('review', { today: '2026-12-09', body });
  assert.equal(firstRetry.data.progress.light, 'yellow');
  const clear = { ...initial, version: 2, wrongIds: [] };
  assert.equal((await request('review', { today: '2026-12-09', body: clear })).data.error, 'review_not_open');
  const secondRetry = await request('review', { today: '2026-12-10', body: clear });
  assert.equal(secondRetry.data.progress.light, 'green');
  assert.equal((await request('review')).data.groups.length, 0);
  assert.deepEqual((await request('review', { today: '2026-12-09' })).data.groups.map(group => group.subjectKey), ['en']);
});

test('requires the current worksheet even when paper marks all cards correct, and guards concurrent replacement', async () => {
  const { request, sqlite, beforeProgressWrite } = fixture();
  await request('enroll', { body: {} });
  const { data: initial } = await request('day?day=1');
  const oldToken = initial.subjects[0].worksheetToken;
  const paper = { dayIndex: 1, subjectKey: 'cn', wrongIds: [] };
  assert.equal((await request('grade', { body: paper })).data.error, 'stale_worksheet');
  const replaceWorksheet = db => db.exec("BEGIN; DELETE FROM art_100d_progress; " +
    "UPDATE art_100d_items SET item_id = 'new-' || item_id WHERE day_index = 1 AND subject_key = 'cn'; COMMIT;");
  beforeProgressWrite(replaceWorksheet);
  assert.equal((await request('grade', { body: { ...paper, worksheetToken: oldToken } })).data.error, 'stale_worksheet');
  assert.equal((await request('grade', { body: { ...paper, worksheetToken: oldToken } })).data.error, 'stale_worksheet');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM art_100d_progress').get().total, 0);

  const { data: changed } = await request('day?day=1');
  const newWorksheetToken = changed.subjects[0].worksheetToken;
  assert.notEqual(newWorksheetToken, oldToken);
  const grade = await request('grade', { body: { ...paper, worksheetToken: newWorksheetToken,
    wrongIds: ['new-cn-1-1', 'new-cn-1-2', 'new-cn-1-3'] } });
  assert.equal(grade.data.progress.light, 'red');

  const { data: review } = await request('review', { today: '2026-12-09' });
  const currentToken = review.groups[0].worksheetToken;
  assert.notEqual(currentToken, oldToken);
  assert.equal((await request('review', { body: { ...paper, worksheetToken: oldToken, version: 1 } })).data.error, 'stale_worksheet');
  beforeProgressWrite(replaceWorksheet);
  assert.equal((await request('review', { today: '2026-12-09', body: { ...paper, worksheetToken: currentToken, version: 1 } })).data.error, 'stale_worksheet');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM art_100d_progress').get().total, 0);
  assert.equal(sqlite.prepare('SELECT start_date FROM art_100d_enrollments').get().start_date, tuesday);
});

test('scores a full card once and checks every ordered blank with long text and wrapping tolerance', async () => {
  const { request, sqlite } = fixture();
  const expected = '混合句：' + '较长的班级课上材料。'.repeat(445);
  assert.ok(expected.length > 4096);
  const setBlanks = sqlite.prepare('UPDATE art_100d_items SET student_test_content = ?, answers = ? WHERE item_id = ?');
  for (const id of ['cn-1-1', 'cn-1-2']) {
    setBlanks.run('完整题卡先答 {{blank}}，再答 {{blank}}。', JSON.stringify([expected, '独立得分点']), id);
  }
  await request('enroll', { body: {} });
  const { data: attempt } = await request('quiz?day=1&subject=cn');
  assert.equal(attempt.items[0].blankCount, 2);
  const answers = Object.fromEntries(attempt.items.map(item => [item.id, ['标准答案']]));
  answers['cn-1-1'] = [expected.replace('句：', '句:\n'), '独 立得分点'];
  answers['cn-1-2'] = [expected, '缺少独立得分点'];
  const output = await request('submit', { body: { attemptId: attempt.attemptId, answers } });
  assert.equal(output.data.total, 10);
  assert.equal(output.data.correct, 9);
  assert.deepEqual(output.data.wrongIds, ['cn-1-2']);
});

test('only content-addressed images are served with WebP metadata', async () => {
  const { request } = fixture();
  const path = 'images/' + imageName;
  assert.equal((await request(path, { id: null })).response.status, 401);
  assert.equal((await request(path, { id: 'other' })).response.status, 403);
  const { response } = await request(path);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Content-Type'), 'image/webp');
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal((await response.bytes()).byteLength, 12);
  const head = await request(path, { method: 'HEAD' });
  assert.equal(head.response.headers.get('Content-Length'), '12');
  assert.equal((await head.response.bytes()).byteLength, 0);
  assert.equal((await request(path, { headers: { 'If-None-Match': 'W/"sample-etag"' } })).response.status, 200);
  assert.equal((await request('images/other/private.webp', { id: null })).response.status, 404);
});

test('looks up answer-only pictures in private R2 after a public miss and retains quiz authorization', async () => {
  const { request, env } = fixture();
  const publicBucket = env.DOWNLOADS_BUCKET;
  const key = 'art-100d/' + teacherImage;
  const reads = [];
  for (const method of ['get', 'head']) {
    const read = publicBucket[method];
    publicBucket[method] = name => {
      reads.push('shared:' + method);
      return name === key ? null : read(name);
    };
    env.ART_QUIZ_ANSWERS ||= {};
    env.ART_QUIZ_ANSWERS[method] = name => {
      reads.push('private:' + method);
      return read(name);
    };
  }
  const path = 'images/' + teacherImage;
  assert.equal((await request(path, { id: null })).response.status, 401);
  assert.deepEqual(reads, []);
  const head = await request(path, { method: 'HEAD' });
  assert.equal(head.response.status, 200);
  assert.equal(head.response.headers.get('Cache-Control'), 'private, no-store');
  assert.deepEqual(reads, ['shared:head', 'private:head']);
  await request('enroll', { body: {} });
  await request('quiz?day=1&subject=cn');
  assert.equal((await request(path)).data.error, 'quiz_in_progress');
  assert.deepEqual(reads, ['shared:head', 'private:head']);
  assert.equal((await request(path, { id: 'teacher' })).response.status, 200);
  assert.deepEqual(reads, ['shared:head', 'private:head', 'shared:get', 'private:get']);
});

test('closed recitation accepts punctuation variants and reports a missing fill-in phrase', async () => {
  const { request, sqlite } = fixture();
  await request('enroll', { body: {} });
  sqlite.prepare('UPDATE art_100d_items SET answers=?, teacher_recite_content=? WHERE item_id=?')
    .run(JSON.stringify(['交代背景，说明变化']), '交代背景，说明变化', 'cn-1-1');
  const first = (await request('quiz?day=1&subject=cn')).data;
  const checked = await request('submit', { body: { attemptId: first.attemptId, answers: { 'cn-1-1': ['交代背景说明变化'] } } });
  assert.equal(checked.data.items[0].correct, true);
  assert.match(checked.data.items[0].parts[0].feedback, /关键步骤与核心内容正确/);
  assert.equal((await request('quiz?day=1&subject=cn&mode=full_retry')).data.error, 'review_not_open');
  const retry = (await request('quiz?day=1&subject=cn&mode=full_retry', { today: '2026-12-09' })).data;
  const wrong = await request('submit', { today: '2026-12-09', body: { attemptId: retry.attemptId, answers: { 'cn-1-1': ['交代背景'] } } });
  assert.equal(wrong.data.items[0].correct, false);
  assert.ok(wrong.data.items[0].parts[0].missing.includes('说明变化'));
});

test('closed 100d session hides all reference content until owned submission, and supports both retakes', async () => {
  const { request, sqlite } = fixture();
  await request('enroll', { body: {} });
  await request('enroll', { body: {}, id: 'other-student' });
  sqlite.prepare('UPDATE art_100d_items SET teacher_images=? WHERE item_id=?').run(JSON.stringify([teacherImageUrl]), 'cn-1-1');
  sqlite.prepare('UPDATE art_100d_items SET student_test_content=?, answers=? WHERE item_id=?')
    .run('含两空 {{blank}} {{blank}} {{image:1}}', '["标准答案","另一得分点"]', 'cn-1-10');
  const day = 'day?day=1';
  const group = (await request(day)).data.subjects[0];
  const start = 'quiz?day=1&subject=cn&mode=initial';
  assert.equal((await request(start, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).response.status, 403);
  assert.equal((await request('quiz?day=2&subject=cn&mode=initial')).data.error, 'day_not_open');
  const { data: active } = await request(start);
  const { attemptId } = active;
  assert.equal(active.total, 10);
  assert.equal(active.items[9].blankCount, 2);
  assert.equal(active.items[9].answerMode, 'auto');
  assert.doesNotMatch(JSON.stringify(active), /标准答案|另一得分点|teacherContent|expected|solutionImages/);
  assert.equal((await request(start)).data.attemptId, attemptId);
  assert.equal((await request('quiz/active')).data.activeQuiz.attemptId, attemptId);
  assert.equal((await request('quiz?day=1&subject=math&mode=initial')).data.error, 'quiz_in_progress');
  assert.equal((await request(day + '&stage=recite')).data.error, 'quiz_in_progress');
  assert.equal((await request('review?stage=recite')).data.error, 'quiz_in_progress');
  assert.equal((await request('result?day=1&subject=cn')).data.error, 'quiz_in_progress');
  assert.equal((await request('grade', { body: { dayIndex: 1, subjectKey: 'cn', worksheetToken: group.worksheetToken,
    wrongIds: [] } })).data.error, 'quiz_in_progress');
  assert.equal((await request('submit', { id: 'other-student', body: { attemptId, answers: {} } })).response.status, 404);
  assert.equal((await request('quiz/abandon', { id: 'other-student', body: { attemptId } })).response.status, 404);
  assert.equal((await request('images/' + teacherImage)).data.error, 'quiz_in_progress');
  assert.equal((await request('images/' + teacherImage, { id: 'teacher' })).response.status, 200);
  assert.equal((await request('images/' + imageName)).response.status, 200);
  const answers = Object.fromEntries(active.items.map(item => [item.id, ['标准答案']]));
  const report = (await request('submit', { body: { attemptId, answers } })).data;
  assert.equal(report.attemptCount, 1);
  assert.equal(report.light, 'green');
  assert.equal(report.correct, 9);
  assert.deepEqual(report.wrongIds, ['cn-1-10']);
  assert.deepEqual(report.blankStats, { correct: 10, wrong: 1, unknown: 0, total: 11 });
  assert.deepEqual(report.items[9].parts[1], { submitted: null, expected: '另一得分点', correct: false });
  assert.equal(report.items[0].solutionImages[0], teacherImageUrl);
  assert.equal((await request(day)).data.subjects[0].latestAttemptId, attemptId);
  assert.equal((await request('result?day=1&subject=cn')).data.attemptId, attemptId);
  assert.equal((await request('result?day=1&subject=cn', { id: 'other-student' })).response.status, 404);
  assert.equal((await request('images/' + teacherImage)).response.status, 200);
  assert.equal((await request('submit', { body: { attemptId, answers } })).data.attemptCount, 1);
  assert.equal((await request('quiz?day=1&subject=cn&mode=wrong_only&attemptId=' + attemptId)).data.error, 'review_not_open');
  const repair = (await request('quiz?day=1&subject=cn&mode=wrong_only&attemptId=' + attemptId, { today: '2026-12-09' })).data;
  assert.deepEqual(repair.items.map(item => item.id), ['cn-1-10']);
  assert.equal((await request('result?day=1&subject=cn&attemptId=' + attemptId)).data.error, 'quiz_in_progress');
  const repaired = (await request('submit', { today: '2026-12-09', body: { attemptId: repair.attemptId, answers: { 'cn-1-10': ['标准答案', '另一得分点'] } } })).data;
  assert.equal(repaired.attemptCount, 2);
  assert.equal(repaired.correct, 10);
  assert.equal(repaired.items[0].parts[0].expected, '标准答案');
  assert.equal(repaired.items[0].parts[0].submitted, '标准答案');
  assert.equal((await request('quiz?day=1&subject=cn&mode=wrong_only')).data.error, 'no_wrong_items');
  const full = (await request('quiz?day=1&subject=cn&mode=full_retry', { today: '2026-12-10' })).data;
  assert.equal(full.items.length, 10);
  assert.equal((await request('quiz/abandon', { body: { attemptId: full.attemptId } })).data.ok, true);
  assert.equal((await request('submit', { body: { attemptId: full.attemptId, answers: {} } })).data.error, 'quiz_not_active');
  assert.equal((await request('result?day=1&subject=cn&attemptId=' + full.attemptId)).response.status, 404);
  assert.equal((await request('quiz/active')).data.activeQuiz, null);
});

test('背诵手写整卡待老师复核，混合交卷即时判灯且不调用模型', async () => {
  const { env, request, sqlite } = fixture();
  await request('enroll', { body: {} });
  const payloads = [];
  let charges = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    PAPER_RATE_LIMITER: { limit: async () => { charges += 1; return { success: true }; } },
    AI: { run: async (_, payload) => { payloads.push(payload); throw Error('unexpected recognition'); } }
  });
  sqlite.prepare('UPDATE art_100d_items SET student_test_content=?, answers=? WHERE item_id=?')
    .run('Fill {{blank}} then {{blank}}.', '["第一处保密答案","第二处保密答案"]', 'cn-1-1');
  const { data: active } = await request('quiz?day=1&subject=cn&mode=initial');
  const handwritingImages = { 'cn-1-1': 'data:image/png;base64,AA==' };
  const answers = Object.fromEntries(active.items.slice(1).map(item => [item.id, ['标准答案']]));
  const body = { attemptId: active.attemptId, answers, handwritingImages };
  const {data:result} = await request('submit',{body});
  assert.deepEqual([result.correct,result.autoMaxScore,result.light,result.pendingCount],[9,9,'green',1]);
  assert.equal(result.items[0].reviewInk,handwritingImages['cn-1-1']);
  assert.equal(result.items[0].score,null);
  assert.deepEqual(result.wrongIds,[]);
  assert.deepEqual([charges,payloads.length],[0,0]);
  const { verifyDailyAttempt } = await import('../src/teacher-review.mjs');
  const checked = await verifyDailyAttempt(env.DB,'first-student',body.attemptId,'teacher',{'cn-1-1':0},'2026-12-08');
  assert.deepEqual(checked.wrongIds,['cn-1-1']);
  assert.equal(checked.autoMaxScore,9);
  assert.equal(checked.gradedCount,10);
});

test('没有标准答案时背诵卡仍能交卷，整卷待评不点灯',async()=>{
  const { request, sqlite }=fixture();
  await request('enroll',{body:{}});
  sqlite.exec("UPDATE art_100d_items SET answers='[]' WHERE day_index=1 AND subject_key='cn'");
  const {data:quiz}=await request('quiz?day=1&subject=cn');
  const {data:result}=await request('submit',{body:{attemptId:quiz.attemptId,answers:{}}});
  assert.deepEqual([result.pendingCount,result.wrong,result.light],[10,0,'pending']);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM art_100d_progress').get().n,0);
  assert.equal((await request('quiz/active')).data.activeQuiz,null);
});

test('背诵学习标记与手写草稿支持换设备恢复，不含教师版内容', async () => {
  const { request } = fixture();
  await request('enroll', { body: {} });
  const mark = { dayIndex: 1, subjectKey: 'cn', itemId: 'cn-1-1', learned: true };
  assert.equal((await request('study-mark', { body: mark })).response.status, 200);
  const day = (await request('day?day=1&stage=recite')).data;
  assert.deepEqual(day.subjects[0].learnedIds, ['cn-1-1']);
  const { attemptId } = (await request('quiz?day=1&subject=cn')).data;
  const strokes = { 'cn-1-1': [[[0.1, 0.3, 2], [0.2, 0.7, 3]]] };
  const draft = { attemptId, inputMode: 'pen', revision: 0, answers: {'cn-1-1':['本机文字']}, strokes,
    channels:{'cn-1-1':'touch'},sizes:{'cn-1-1':[318,177]} };
  for(const invalid of [{channels:{'foreign':'pen'}},{channels:{'cn-1-1':'both'}},{sizes:{'cn-1-1':[0,123]}}]){
    assert.equal((await request('quiz/draft',{body:{...draft,...invalid}})).data.error,'invalid_draft');
  }
  assert.equal((await request('quiz/draft', { body: draft })).data.revision, 1);
  const resumed = (await request('quiz/active')).data.activeQuiz;
  assert.deepEqual(resumed.draft.strokes, strokes);
  assert.deepEqual(resumed.draft.sizes,draft.sizes);
  assert.deepEqual(resumed.draft.channels,draft.channels);
  assert.deepEqual(resumed.draft.answers,draft.answers);
  assert.ok(!JSON.stringify(resumed).includes('标准答案'));
  assert.equal((await request('quiz/draft', { body: draft })).data.error, 'draft_conflict');
  assert.equal((await request('quiz/abandon', { body: { attemptId } })).response.status, 200);
  assert.equal((await request('quiz/draft', { body: { ...draft, revision: 1 } })).response.status, 409);
});

async function threeBlankQuiz() {
  const { request, sqlite, env } = fixture();
  await request('enroll', { body: {} });
  const id = 'cn-1-1';
  sqlite.prepare('UPDATE art_100d_items SET student_test_content=?, answers=? WHERE item_id=?')
    .run('① {{blank}}，在（{{blank}}）中，最后是 {{blank}}。', '["春天","夏天","秋天"]', id);
  const { data: quiz } = await request('quiz?day=1&subject=cn');
  assert.equal(quiz.items[0].blankCount, 3);
  return { request, env, id, quiz };
}

test('多空草稿恢复当前空、笔画分组和文字，拒绝越界、错配和跨账号改写', async () => {
  const { request, id, quiz: { attemptId } } = await threeBlankQuiz();
  const slots = { active: 2, counts: [1, 0, 1] };
  const draft = { attemptId, revision: 0, inputMode: 'pen', channels: { [id]: 'touch' },
    answers: { [id]: ['', '保留的文字', ''] }, strokes: { [id]: [[[15, 30, 2]], [[45, 60, 3]]] },
    sizes: { [id]: [318, 177] }, inkSlots: { [id]: slots } };
  const save = async changes => (await request('quiz/draft', { body: { ...draft, ...changes } })).data;
  for (const change of [{ active: 3 }, { active: 1.5 }, { counts: [1, 1] }, { counts: [1, 0, 0] },
    { counts: [2, -1, 1] }, { counts: [0.5, 0.5, 1] }]) {
    assert.equal((await save({ inkSlots: { [id]: { ...slots, ...change } } })).error, 'invalid_draft');
  }
  assert.equal((await save({ inkSlots: { foreign: slots } })).error, 'invalid_draft');
  assert.equal((await save({ sizes: {} })).error, 'invalid_draft');
  assert.equal((await save({})).revision, 1);
  assert.equal((await save({})).error, 'draft_conflict');
  await request('enroll', { id: 'other-student', body: {} });
  assert.equal((await request('quiz/draft', { id: 'other-student', body: { ...draft, revision: 1 } })).response.status, 409);
  const restored = (await request('quiz/active')).data.activeQuiz.draft;
  for (const key of ['inkSlots', 'answers', 'channels', 'strokes', 'sizes']) assert.deepEqual(restored[key], draft[key]);
  const empty = { [id]: { active: 1, counts: [0, 0, 0] } };
  assert.equal((await save({ revision: 1, inkSlots: empty, strokes: {}, sizes: {} })).revision, 2);
  const stale = await request('submit', { body: { attemptId, revision: 1, answers: draft.answers } });
  assert.equal(stale.data.error, 'draft_conflict');
  assert.deepEqual((await request('quiz/active')).data.activeQuiz.draft.inkSlots, empty);
});

test('整卡手写待复核不猜测各空，重放不重复计分', async () => {
  const { request, env, id, quiz } = await threeBlankQuiz();
  let calls = 0;
  Object.assign(env, {
    PAPER_AI_ENABLED: 'true', CF_AI_PLAN_TYPE: 'free', CF_AI_DAILY_FREE_NEURONS: '10000',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    AI: { run: async () => { calls++; return { response: '{"readable":true,"answers":["春天",null,"秋天"]}' }; } }
  });
  const answers = Object.fromEntries(quiz.items.slice(1).map(item => [item.id, ['标准答案']]));
  const body = { attemptId: quiz.attemptId, answers, handwritingImages: { [id]: 'data:image/png;base64,AA==' } };
  const submit = async changes => (await request('submit', { body: { ...body, ...changes } })).data;
  assert.equal((await submit({ answers: { ...answers, [id]: ['', '夏天', ''] } })).error, 'invalid_handwriting_images');
  const result = await submit({});
  assert.deepEqual(result.items[0].parts.map(p => p.correct),[null,null,null]);
  assert.deepEqual(result.wrongIds, []);
  assert.deepEqual(result.blankStats, { correct: 9, wrong: 0, unknown: 3, total: 12 });
  assert.equal((await submit({})).attemptCount, 1);
  assert.equal((await submit({ answers: {} })).error, 'submission_conflict');
  assert.equal(calls, 0);
});

test('79 空长卡分十段，三卡短练不改整科成绩，整卡无需 79 空一次全部正确',async()=>{
  const {request,sqlite}=fixture();
  const {taskSlices,workload,piecesForAttempt,pieceId}=await import('../src/art-workload.mjs');
  const keys=Array.from({length:79},(_,i)=>'正确内容'+(i+1));
  sqlite.prepare('UPDATE art_100d_items SET student_test_content=?,answers=?,teacher_recite_content=? WHERE item_id=?')
    .run('窦娥冤 '+keys.map(()=>'原文{{blank}}').join('，'),JSON.stringify(keys),keys.join('，'),'cn-1-1');
  const raw=sqlite.prepare("SELECT * FROM art_100d_items WHERE item_id='cn-1-1'").all();
  const units=taskSlices(raw);
  assert.equal(units.length,10);
  assert.equal(workload(raw).blanks,79);
  const split=piecesForAttempt(raw,units.map(pieceId));
  assert.deepEqual(split.flatMap(r=>JSON.parse(r.answers)),keys);
  await request('enroll',{body:{}});
  const quiz=(await request('quiz?day=1&subject=cn&short=starter')).data;
  assert.equal(quiz.short,true,JSON.stringify(quiz).slice(0,100));
  assert.equal(quiz.total,3);
  assert.ok(quiz.items.every(item=>item.blankCount<=8 && !item.teacherContent && !item.answers));
  assert.doesNotMatch(JSON.stringify(quiz),/正确内容/);
  const submit={attemptId:quiz.attemptId,answers:{}};
  const done=(await request('submit',{body:submit})).data;
  assert.equal(done.short,true,JSON.stringify(done).slice(0,140));
  assert.equal((await request('submit',{body:submit})).data.attemptId,done.attemptId);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM art_100d_progress').get().n,0);
  const regular=(await request('quiz?day=1&subject=cn')).data;
  assert.equal(regular.total,10);
  const a=Object.fromEntries(regular.items.map(q=>[q.id,['标准答案']]));
  a['cn-1-1']=keys.slice(0,72);
  const report=(await request('submit',{body:{attemptId:regular.attemptId,answers:a}})).data;
  assert.equal(report.items[0].correct,true);
  assert.equal(report.items[0].parts.filter(q=>!q.correct).length,7);
});

const cardQueue = 'review?queue=1&stage=test';
const cardCount = 'review?queue=1&summary=1';
const wednesday = '2026-12-09';

test('背诵错卡队列：未掌握按科目即时保存，草稿退出不判错，隔日仅消本科且不生成整科成绩', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  await request('enroll', { body: {} });
  await request('enroll', { body: {}, id: 'other-student' });
  const mark = { dayIndex: 1, subjectKey: 'cn', itemId: 'cn-1-2', unmastered: true };
  const save = body => request('study-mark', { body });
  assert.equal((await save(mark)).response.status, 200);
  assert.deepEqual((await request(cardCount)).data, { count: 1 });
  assert.equal((await save(mark)).response.status, 200);
  assert.equal((await save({ ...mark, itemId: 'math-1-3' })).response.status, 400);
  assert.equal((await save({ ...mark, subjectKey: 'math', itemId: 'math-1-3' })).response.status, 200);
  assert.deepEqual((await request(cardCount)).data, { count: 2 });
  assert.deepEqual((await request(cardCount, { id: 'other-student' })).data, { count: 0 });
  const { groups } = (await request(cardQueue)).data;
  assert.deepEqual(Object.fromEntries(groups.map(group => [group.subjectKey, group.items.map(item => item.id)])),
    { cn: ['cn-1-2'], math: ['math-1-3'] });
  for (const group of groups) assert.equal(group.progress.canRetest, false);
  const retry = 'quiz?day=1&subject=cn&mode=wrong_only';
  assert.equal((await request(retry)).data.error, 'review_not_open');

  const { attemptId } = (await request('quiz?day=1&subject=cn')).data;
  const draft = { attemptId, inputMode: 'type', revision: 0, answers: { 'cn-1-5': ['草稿中的错答'] }, strokes: {} };
  assert.equal((await request('quiz/draft', { body: draft })).data.revision, 1);
  assert.equal((await request('review?queue=1&stage=recite')).data.error, 'quiz_in_progress');
  assert.equal((await request('quiz/abandon', { body: { attemptId } })).data.ok, true);
  assert.deepEqual((await request(cardCount)).data, { count: 2 });

  const next = (await request(cardQueue, { today: wednesday })).data;
  assert.equal(next.groups.find(group => group.subjectKey === 'cn').progress.canRetest, true);
  const quiz = (await request(retry, { today: wednesday })).data;
  assert.deepEqual(quiz.items.map(item => item.id), ['cn-1-2']);
  assert.doesNotMatch(JSON.stringify(quiz), /标准答案|teacherContent|expected/);
  const body = { attemptId: quiz.attemptId, answers: { 'cn-1-2': ['标准答案'] } };
  const result = (await request('submit', { today: wednesday, body })).data;
  assert.equal(result.queueOnly, true);
  assert.equal(result.correct, 1);
  assert.equal((await request('submit', { today: wednesday, body })).data.queueOnly, true);
  assert.deepEqual((await request(cardCount, { today: wednesday })).data, { count: 1 });
  assert.deepEqual((await request(cardQueue, { today: wednesday })).data.groups.map(group => group.subjectKey), ['math']);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_100d_progress').get().n, 0);
  assert.equal((await request('quiz?day=1&subject=cn', { today: wednesday })).data.total, 10);
});

test('背诵错卡队列：同一卡片三个短练分段均错只收原卡一次，隔日可凭原卡复测', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  sqlite.exec("UPDATE art_100d_items SET chapter='拓展' WHERE subject_key='cn' AND day_index=1");
  const keys = Array.from({ length: 19 }, (_, i) => '第' + (i + 1) + '空');
  sqlite.prepare(`UPDATE art_100d_items SET chapter='必背',student_test_content=?,answers=?,teacher_recite_content=?
    WHERE item_id='cn-1-1'`).run(keys.map(() => '原文{{blank}}').join('，'), JSON.stringify(keys), keys.join('，'));
  await request('enroll', { body: {} });
  const short = (await request('quiz?day=1&subject=cn&short=starter')).data;
  assert.deepEqual(short.items.map(item => item.id), ['part:0:cn-1-1', 'part:1:cn-1-1', 'part:2:cn-1-1']);
  const body = { attemptId: short.attemptId, answers: {} };
  assert.equal((await request('submit', { body })).data.wrong, 3);
  assert.equal((await request('submit', { body })).data.short, true);
  assert.deepEqual((await request(cardCount)).data, { count: 1 });
  const queue = (await request(cardQueue)).data;
  assert.deepEqual(queue.groups.flatMap(group => group.items.map(item => item.id)), ['cn-1-1']);
  assert.equal(queue.groups[0].progress.canRetest, false);
  const retry = (await request('quiz?day=1&subject=cn&mode=wrong_only', { today: wednesday })).data;
  assert.deepEqual(retry.items.map(item => [item.id, item.blankCount]), [['cn-1-1', 19]]);
  const fixed = (await request('submit', { today: wednesday, body: {
    attemptId: retry.attemptId, answers: { 'cn-1-1': keys }
  } })).data;
  assert.equal(fixed.queueOnly, true);
  assert.deepEqual((await request(cardCount, { today: wednesday })).data, { count: 0 });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_100d_progress').get().n, 0);
});

test('背诵错卡队列：单科九成绿灯仍留一张错卡，重交不重复，隔日答对才消卡', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  await request('enroll', { body: {} });
  const quiz = (await request('quiz?day=1&subject=cn')).data;
  const answers = Object.fromEntries(quiz.items.map(item => [item.id, ['标准答案']]));
  answers['cn-1-4'] = ['错误答案'];
  const body = { attemptId: quiz.attemptId, answers };
  const result = (await request('submit', { body })).data;
  assert.equal(result.light, 'green');
  assert.equal(result.correct, 9);
  assert.deepEqual(result.wrongIds, ['cn-1-4']);
  assert.equal((await request('submit', { body })).data.attemptCount, 1);
  assert.deepEqual((await request(cardCount)).data, { count: 1 });
  const queue = (await request(cardQueue)).data;
  assert.deepEqual(queue.groups.map(group => [group.subjectKey, group.items.map(item => item.id)]), [['cn', ['cn-1-4']]]);
  assert.equal(queue.groups[0].progress.canRetest, false);
  assert.deepEqual((await request('review')).data.groups, []);
  const retry = 'quiz?day=1&subject=cn&mode=wrong_only';
  assert.equal((await request(retry)).data.error, 'review_not_open');
  const opened = (await request(retry, { today: wednesday })).data;
  assert.deepEqual(opened.items.map(item => item.id), ['cn-1-4']);
  const fixed = (await request('submit', { today: wednesday, body: {
    attemptId: opened.attemptId, answers: { 'cn-1-4': ['标准答案'] }
  } })).data;
  assert.equal(fixed.correct, 10);
  assert.equal(fixed.attemptCount, 2);
  assert.equal((await request('submit', { today: wednesday, body })).data.attemptCount, 1);
  assert.deepEqual((await request(cardCount, { today: wednesday })).data, { count: 0 });
});

test('背诵错卡队列兼容旧卷：错题复测草稿仍可提交，旧卷未包含的达标长卡错空继续待消', async t => {
  const { env, request, sqlite } = fixture();
  t.after(() => sqlite.close());
  const keys = Array.from({ length: 10 }, (_, i) => '词语' + i);
  sqlite.prepare(`UPDATE art_100d_items SET student_test_content=?,answers=?,teacher_recite_content=?
    WHERE item_id='cn-1-1'`).run(keys.map(() => '原文{{blank}}').join('，'), JSON.stringify(keys), keys.join('，'));
  await request('enroll', { body: {} });
  const quiz = (await request('quiz?day=1&subject=cn')).data;
  const answers = Object.fromEntries(quiz.items.map(item => [item.id, ['标准答案']]));
  answers['cn-1-1'] = keys.slice(0, 9);
  answers['cn-1-2'] = ['错误答案'];
  const first = (await request('submit', { body: { attemptId: quiz.attemptId, answers } })).data;
  assert.deepEqual(first.wrongIds, ['cn-1-2']);
  assert.deepEqual((await request(cardCount)).data, { count: 2 });

  // The earlier release opened a frozen retest using only the whole-card wrong IDs.
  const { openQuiz } = await import('../src/art-quiz-session.mjs');
  const { attemptId } = await openQuiz(env.DB, { course: '100d', studentId: 'first-student', dayIndex: 1,
    subjectKey: 'cn', mode: 'wrong_only', itemIds: first.wrongIds, progressVersion: 1 });
  const draft = { attemptId, answers: { 'cn-1-2': ['标准答案'] }, inputMode: 'type', strokes: {}, revision: 0 };
  assert.equal((await request('quiz/draft', { today: wednesday, body: draft })).data.revision, 1);
  const active = (await request('quiz/active', { today: wednesday })).data.activeQuiz;
  assert.deepEqual(active.items.map(item => item.id), first.wrongIds);
  assert.deepEqual(active.draft.answers, draft.answers);
  const body = { attemptId, answers: active.draft.answers, revision: active.draft.revision };
  const saved = await request('submit', { today: wednesday, body });
  assert.equal(saved.response.status, 200);
  assert.equal(saved.data.attemptCount, 2);
  assert.equal((await request('quiz/active', { today: wednesday })).data.activeQuiz, null);
  const left = (await request(cardQueue, { today: wednesday })).data.groups;
  assert.deepEqual(left.flatMap(group => group.items.map(item => item.id)), ['cn-1-1']);
  const today = '2026-12-10';
  const retry = (await request('quiz?day=1&subject=cn&mode=wrong_only', { today })).data;
  assert.deepEqual(retry.items.map(item => item.id), ['cn-1-1']);
  assert.equal((await request('submit', { today, body: {
    attemptId: retry.attemptId, answers: { 'cn-1-1': keys }
  } })).response.status, 200);
  assert.deepEqual((await request(cardCount, { today })).data, { count: 0 });
});

test('背诵错卡队列换科：不再展示或新开原科错卡，重新分配后原记录仍在', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  await request('enroll', { body: {} });
  const body = { dayIndex: 1, subjectKey: 'cn', itemId: 'cn-1-1', unmastered: true };
  assert.equal((await request('study-mark', { body })).response.status, 200);
  sqlite.exec(`CREATE TABLE student_admin_settings (student_id TEXT PRIMARY KEY, art_subjects_json TEXT);
    INSERT INTO student_admin_settings VALUES ('first-student','["math"]')`);
  assert.deepEqual((await request('day?day=1')).data.subjects.map(group => group.key), ['math']);
  assert.deepEqual((await request(cardCount)).data, { count: 0 });
  assert.deepEqual((await request('review?queue=1&stage=recite')).data.groups, []);
  const path = 'quiz?day=1&subject=cn&mode=wrong_only';
  assert.equal((await request(path, { today: wednesday })).response.status, 403);
  assert.equal((await request('quiz/active')).data.activeQuiz, null);
  sqlite.exec(`UPDATE student_admin_settings SET art_subjects_json='["cn","math"]'`);
  assert.deepEqual((await request(cardCount, { today: wednesday })).data, { count: 1 });
  assert.deepEqual((await request(path, { today: wednesday })).data.items.map(item => item.id), ['cn-1-1']);
});

test('背诵错卡队列纸笔复测：只消除纸卷上的错卡，保留另行标记的未掌握卡', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  await request('enroll', { body: {} });
  const math = (await request('day?day=1')).data.subjects.find(group => group.key === 'math');
  const scope = { dayIndex: 1, subjectKey: 'math' };
  const wrongIds = ['math-1-1', 'math-1-2', 'math-1-3'];
  assert.equal((await request('grade', { body: { ...scope, worksheetToken: math.worksheetToken, wrongIds } })).response.status, 200);
  const flag = { ...scope, itemId: 'math-1-6', unmastered: true };
  assert.equal((await request('study-mark', { today: wednesday, body: flag })).response.status, 200);
  const today = '2026-12-10';
  const paper = (await request('review', { today })).data.groups[0];
  assert.deepEqual(paper.items.map(item => item.id), wrongIds);
  assert.deepEqual((await request(cardCount, { today })).data, { count: 4 });
  const body = { ...scope, version: 1, worksheetToken: paper.worksheetToken, wrongIds: [] };
  assert.equal((await request('review', { today, body })).response.status, 200);
  assert.equal((await request('review', { today, body })).data.progress.version, 2);
  const left = (await request(cardQueue, { today })).data.groups;
  assert.deepEqual(left.flatMap(group => group.items.map(item => item.id)), [flag.itemId]);
  assert.deepEqual((await request(cardCount, { today })).data, { count: 1 });
});

test('背诵错卡队列 Day 101：个性化复习和原学习日出现同一卡，复测只更新所选日期', async t => {
  const { request, sqlite } = fixture();
  t.after(() => sqlite.close());
  await request('enroll', { body: {} });
  const itemId = 'cn-1-10';
  const submitWithOneMiss = async (day, today) => {
    const quiz = (await request('quiz?day=' + day + '&subject=cn', { today })).data;
    assert.ok(quiz.items.some(item => item.id === itemId));
    const answers = Object.fromEntries(quiz.items.filter(item => item.id !== itemId).map(item => [item.id, ['标准答案']]));
    const { data } = await request('submit', { today, body: { attemptId: quiz.attemptId, answers } });
    assert.deepEqual(data.wrongIds, [itemId]);
  };
  await submitWithOneMiss(1, tuesday);
  await submitWithOneMiss(101, artStudyDate(tuesday, 101));
  const today = artStudyDate(tuesday, 102);
  const pending = async () => (await request(cardQueue, { today })).data.groups
    .map(group => [group.dayIndex, group.subjectKey, group.items.map(item => item.id)]).sort((a, b) => a[0] - b[0]);
  assert.deepEqual(await pending(), [[1, 'cn', [itemId]], [101, 'cn', [itemId]]]);
  const quiz = (await request('quiz?day=101&subject=cn&mode=wrong_only', { today })).data;
  assert.deepEqual(quiz.items.map(item => item.id), [itemId]);
  const result = await request('submit', { today, body: { attemptId: quiz.attemptId, answers: { [itemId]: ['标准答案'] } } });
  assert.equal(result.response.status, 200);
  assert.deepEqual(await pending(), [[1, 'cn', [itemId]]]);
  assert.equal(sqlite.prepare('SELECT version FROM art_100d_progress WHERE day_index=1').get().version, 1);
  assert.equal(sqlite.prepare('SELECT version FROM art_100d_review_progress WHERE day_index=101').get().version, 2);
});

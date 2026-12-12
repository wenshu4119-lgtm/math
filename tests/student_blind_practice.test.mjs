import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';
import worker from '../paper-worker.mjs';
import { bootstrapAdminAccount } from '../unified-account-store.mjs';

const NODE = 'senior_math_c1_i1';
const route = 'student/blind-practice';
const password = 'Blind-local-test-2026!';
const fixtures = [
  ['source', '原题：集合初步判断。', 'A', 0, null, '单项选择题'],
  ['variant-a', '第一道变式：找出集合元素。', 'B', 1, 'source', '单项选择题'],
  ['variant-b', '第二道变式：判断集合互异性。', 'A', 1, 'source', '单项选择题'],
  ['fallback', '同一考点、相同作答格式。', '第二项', 0, null, '单项选择题'],
  ['different-format', '请证明另一个命题。', '示范证明', 0, null, '证明']
];

async function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const file of ['schema.sql', 'migrations/20261221_teacher_lesson_closure.sql', 'migrations/20261222_student_blind_practice.sql']) {
    sqlite.exec(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  }
  const add = sqlite.prepare(`INSERT INTO question_bank
    (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,is_variant,variant_of_id,review_status)
    VALUES (?,'senior','math',?,'基础',?,?,?,?,'独家原题解析',?,?,?,?,'approved')`);
  for (const [id, stem, answer, variant, parent, type] of fixtures) {
    const options = type === '证明' ? [] : [{ key: 'A', text: 'Ａ．第一项' }, { value: '第二项' }];
    add.run(id, NODE, type, stem, JSON.stringify(options), answer, id, id, variant, parent);
  }
  const prepare = query => {
    const bind = (...parameters) => ({
      first: async () => sqlite.prepare(query).get(...parameters),
      all: async () => ({ results: sqlite.prepare(query).all(...parameters) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(query).run(...parameters).changes) } })
    });
    return { ...bind(), bind };
  };
  let pending = Promise.resolve();
  const db = { prepare, batch(statements) {
    const transaction = pending.then(async () => {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    });
    pending = transaction.catch(() => {});
    return transaction;
  } };
  await bootstrapAdminAccount(db, { username: 'blind-admin', password });
  const call = (path, cookie, body) => worker.fetch(new Request('https://mrxu.uk/api/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(cookie ? { Cookie: cookie } : {}), 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  }), { DB: db, RBAC_STRICT_ACCOUNTS: 'true' });
  const auth = async (path, body) => {
    const result = await call(path, '', body);
    assert.ok(result.ok, await result.clone().text());
    return result.headers.getSetCookie()[0].split(';')[0];
  };
  const admin = await auth('auth/login', { account: 'blind-admin', password });
  const register = async username => {
    const student = await auth('auth/register', { username, password, role: 'student', gradeBand: 'senior' });
    const { codes } = await (await call('v1/membership/admin/codes', admin, { planCode: 'senior_single', allowedSubject: 'math' })).json();
    const activate = await call('v1/membership/redeem', student, { code: codes[0] });
    assert.equal(activate.status, 200, await activate.clone().text());
    const { studentId } = await (await call('auth/session', student)).json();
    return { student, studentId };
  };
  const { student, studentId } = await register('blind-student');
  const post = (action, extras = {}, cookie = student) => call(route, cookie, { action, nodeId: NODE, ...extras });
  const accepted = async request => {
    const response = await request;
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  };
  return { sqlite, call, register, student, studentId, admin, post, accepted };
}

test('原题按最近作答判色，阅读解析不改成绩，独立做对两道变式后完成到期巩固', async t => {
  const { sqlite, call, register, student, studentId, admin, post, accepted } = await fixture(t);
  const record = (submissionId, answer) => accepted(call('qbank/submit', student, {
    submissionId, mode: 'online', stage: 'senior', subjectKey: 'math', answers: [{ questionId: 'source', answer }]
  }));
  assert.equal((await record('blind-source-wrong', 'B')).nodeStats[NODE].light, 'red');
  assert.equal((await record('blind-source-redo', 'A')).nodeStats[NODE].light, 'green');
  assert.equal((await call(route, '')).status, 401);
  assert.equal((await post('start', {}, admin)).status, 403);
  const outside = await post('start', { nodeId: 'senior_phys_c1_i1' });
  assert.equal(outside.status, 403);
  sqlite.prepare(`INSERT INTO teacher_lesson_practice_queue (student_id,node_id,subject_key,stage,due_date,closure_id)
    VALUES (?,?,'math','senior','2025-01-01','closure-local')`).run(studentId, NODE);
  assert.equal((await accepted(call(route, student))).queue[0].nodeId, NODE);
  const start = await accepted(post('start', { sourceQuestionId: 'source' }));
  assert.equal(start.sourceQuestion.analysis, '独家原题解析');
  assert.deepEqual(start.sourceQuestion.options, [{ key: 'A', label: '第一项' }, { key: 'B', label: '第二项' }]);
  assert.equal((await post('submit', { challengeId: start.challengeId, answers: [] })).status, 409);
  const reviewed = await accepted(post('review', { challengeId: start.challengeId }));
  assert.equal(reviewed.progress, null);
  assert.deepEqual((await accepted(call(route, student))).progress, []);
  assert.equal(sqlite.prepare('SELECT light FROM user_qbank_node_progress WHERE user_id=?').get(studentId).light, 'green');
  assert.deepEqual(reviewed.questions.map(q => q.questionId), ['variant-a', 'variant-b']);
  for (const question of reviewed.questions) assert.ok(!('analysis' in question) && !('answer' in question));
  const locked = await call('qbank/question?stage=senior&subjectKey=math&qId=variant-a&analysis=1', student);
  assert.equal(locked.status, 409);
  assert.equal((await locked.json()).error, 'blind_question_in_progress');
  const raw = await call('v1/cloud/student/save', student, { workspace: { progress: {} } });
  assert.equal(raw.status, 403);
  const { student: other } = await register('blind-other');
  assert.equal((await post('review', { challengeId: start.challengeId, studentId }, other)).status, 409);
  const answers = [{ questionId: 'variant-a', answer: 'B' }, { questionId: 'variant-b', answer: 'Ａ' }];
  assert.equal((await post('submit', { challengeId: start.challengeId, answers: [{ questionId: 'source', answer: 'A' }] })).status, 400);
  const [first, second] = await Promise.all([
    accepted(post('submit', { challengeId: start.challengeId, answers })),
    accepted(post('submit', { challengeId: start.challengeId, answers }))
  ]);
  assert.equal(first.progress.light, 'green');
  assert.equal(second.progress.light, 'green');
  assert.equal(sqlite.prepare('SELECT COUNT(*) tally FROM student_blind_attempts WHERE student_id=?').get(studentId).tally, 1);
  assert.equal(sqlite.prepare('SELECT light_status FROM student_manual_progress WHERE student_id=?').get(studentId).light_status, 'green');
  assert.equal((await accepted(call(route, student))).queue.length, 0);
  assert.equal((await accepted(call(route, student))).progress[0].light, 'green');
  await accepted(post('start', { restart: true, sourceQuestionId: 'source' }));
  assert.equal((await accepted(call(route, student))).progress[0].light, 'green', '只打开原题解析不得撤掉已提交的成绩');
});

test('盲测正确率 1/2 是红灯，重试保留上次成绩，授课人员后定级使旧盲测失效', async t => {
  const { sqlite, student, call, studentId, post, accepted } = await fixture(t);
  const { challengeId } = await accepted(post('start', { sourceQuestionId: 'source' }));
  await accepted(post('review', { challengeId }));
  const wrong = await accepted(post('submit', {
    challengeId, answers: [{ questionId: 'variant-a', answer: 'A' }, { questionId: 'variant-b', answer: 'A' }]
  }));
  assert.equal(wrong.progress.light, 'red');
  assert.equal(wrong.progress.total, 2);
  assert.equal(wrong.progress.correct, 1);
  assert.equal(sqlite.prepare('SELECT light_status FROM student_manual_progress WHERE student_id=?').get(studentId).light_status, 'red');
  assert.equal(wrong.correctCount, 1);
  const replay = await accepted(post('submit', {
    challengeId, answers: [{ questionId: 'variant-a', answer: 'B' }, { questionId: 'variant-b', answer: 'A' }]
  }));
  assert.equal(replay.progress.light, 'red');
  assert.equal(replay.correctCount, 1);
  const retry = await accepted(post('retry', { challengeId }));
  assert.deepEqual(retry.questions.map(q => q.questionId), ['fallback']);
  assert.equal((await accepted(call(route, student))).progress[0].light, 'red');
  sqlite.prepare(`UPDATE student_manual_progress SET light_status='red', updated_at=datetime(updated_at)
    WHERE student_id=? AND node_id=?`).run(studentId, NODE);
  assert.equal((await post('submit', { challengeId: retry.challengeId, answers: [{ questionId: 'fallback', answer: 'B' }] })).status, 409);
  assert.equal(sqlite.prepare('SELECT light_status FROM student_manual_progress WHERE student_id=?').get(studentId).light_status, 'red');
});

test('错题复盘的填空盲测带逗号和漏逗号均自动过关', async t => {
  const { sqlite, post, accepted } = await fixture(t);
  sqlite.prepare(`UPDATE question_bank SET question_type='填空', options_json='[]', answer_text=?
    WHERE q_id IN ('variant-a', 'variant-b')`).run('任意两个不同元素，不能相等');
  const { challengeId } = await accepted(post('start', { sourceQuestionId: 'source' }));
  const ready = await accepted(post('review', { challengeId }));
  assert.equal(ready.questions.length, 2);
  const result = await accepted(post('submit', { challengeId, answers: [
    { questionId: 'variant-a', answer: '任意两个不同元素,不能相等' },
    { questionId: 'variant-b', answer: '任意两个不同元素不能相等' }
  ] }));
  assert.equal(result.progress.light, 'green');
  assert.deepEqual(result.grading.map(grade => grade.feedback), Array(2).fill('关键步骤与核心内容正确，已判定过关'));
});

test('考前急救以北京时间计入第七天和考试日，过期及未报名考试不启用', () => {
  let now = Date.parse('2026-12-02T15:59:00Z');
  class FixtureDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
  }
  const storage = new Map();
  const session = { role: 'student', enrolledSubjects: ['math'] };
  const window = { MingshiV2Api: { isLoggedIn: () => true, getSessionAuth: () => session } };
  vm.runInNewContext(readFileSync(new URL('../frontend/store/learning-store.js', import.meta.url), 'utf8'), {
    window, Date: FixtureDate, localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }
  });
  const store = window.MingshiV2Store;
  store.getState().stage = 'senior';
  store.syncDynamicPlans({ plans: [
    { stage: 'senior', subject: 'math', examDate: '2026-12-10' },
    { stage: 'senior', subject: 'phys', examDate: '2026-12-07' }
  ] });
  assert.equal(store.getExamEmergencyDate(), '');
  store.setExamEmergencyMode(true);
  assert.equal(store.isExamEmergencyMode(), false);

  now += 60000;
  assert.equal(store.getExamEmergencyDate(), '2026-12-10');
  assert.equal(store.isExamEmergencyMode(), false);
  store.setExamEmergencyMode(true);
  assert.equal(store.isExamEmergencyMode(), true);

  now = Date.parse('2026-12-10T15:59:00Z');
  assert.equal(store.isExamEmergencyMode(), true);
  now += 60000;
  assert.equal(store.getExamEmergencyDate(), '');
  assert.equal(store.isExamEmergencyMode(), false);

  store.syncDynamicPlans({ plans: [{ stage: 'senior', subject: 'math', examDate: '2026-12-15' }] });
  assert.equal(store.getExamEmergencyDate(), '2026-12-15');
  assert.equal(store.isExamEmergencyMode(), false);
});

test('学员首页急救模式隐藏战略灰锁与绿灯，只展示红黄灯和连刷入口', () => {
  const state = { studentId: 'fixture', stage: 'senior', scenePreview: false };
  let emergency = false;
  const stages = ['red', 'yellow', 'green', 'locked_gray'];
  const nodes = stages.map(light => ({ nodeId: light, title: '考点_' + light, subjectKey: 'math' }));
  const element = () => ({ hidden: false, innerHTML: '', dataset: {}, querySelectorAll: () => [],
    querySelector: () => ({ addEventListener() {}, focus() {} }), addEventListener() {}, focus() {}, replaceChildren() {} });
  const root = element();
  const matrix = element();
  const queue = element();
  const toggle = element();
  toggle.addEventListener = (_, handler) => { toggle.click = handler; };
  root.querySelector = selector => ({
    '[data-student-matrix]': matrix,
    '[data-student-diagnoses]': null,
    '[data-student-consolidation]': queue,
    '[data-student-review-queue]': element(),
    '[data-student-emergency]': toggle,
    '[data-student-foundation]': null
  })[selector] ?? (selector === '[data-student-diagnoses]' ? null : element());
  let render;
  const store = {
    getState: () => state,
    getExamEmergencyDate: () => '2026-12-10',
    todayShanghaiIso: () => '2026-12-03',
    getStageOverviewStats: () => ({ gray: 0, lockedGray: 1, red: 1, yellow: 1, green: 1 }),
    isRuminationRequiredNow: () => false,
    getAllNodesForStage: () => nodes,
    getNodeLightInfo: id => ({ light: id }),
    getSubjectsForStage: () => [{ key: 'math', label: '数学' }],
    isExamEmergencyMode: () => emergency,
    setExamEmergencyMode: value => { emergency = value; render(); }
  };
  const window = { MingshiV2Store: store,
    MingshiV2App: { scenes: {}, getSession: () => ({ accountId: 'fixture', role: 'student' }) },
    MingshiV2Components: { FileArchive: { mount() {} } }, MingshiV2Api: {
    escapeHtml: value => String(value ?? ''), requestJson: async () => ({}), hasPremiumAccess: () => false
  } };
  vm.runInNewContext(readFileSync(new URL('../frontend/modules/module-student-dashboard.js', import.meta.url), 'utf8'),
    { window, URLSearchParams });
  render = () => window.MingshiV2Modules.ModuleStudentDashboard.render(root, state);
  render();
  assert.match(matrix.innerHTML, /考点_green/);
  toggle.click();
  assert.match(root.innerHTML, /aria-checked="true".*考前 7 天急救模式/);
  assert.match(root.innerHTML, /一键连刷红黄灯/);
  assert.match(matrix.innerHTML, /考点_red/);
  assert.match(matrix.innerHTML, /考点_yellow/);
  assert.doesNotMatch(matrix.innerHTML, /考点_green|考点_locked_gray/);
});

test('当堂订正正确保留测得的分数，但不能越过隔日复测计入正式掌握',async t=>{
  const {sqlite,post,accepted,studentId}=await fixture(t);
  const {challengeId}=await accepted(post('start',{sourceQuestionId:'source'}));
  await accepted(post('review',{challengeId}));
  const answers=[{questionId:'variant-a',answer:'B'},{questionId:'variant-b',answer:'A'}];
  const result=await accepted(post('submit',{challengeId,answers}));
  assert.equal(result.progress.light,'green');
  assert.equal(result.progress.stable,false);
  assert.equal(sqlite.prepare("select count(*) n from student_manual_progress where student_id=? and light_status='green'").get(studentId).n,0);
  const entry=sqlite.prepare('SELECT * FROM mastery_evidence WHERE student_id=?').get(studentId);
  assert.equal(entry.kind,'practice');
  assert.equal(entry.sample_size,2);
  assert.equal(JSON.parse(entry.items_json)[0].given,'B');
});

import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../paper-worker.mjs';
import { bootstrapAdminAccount } from '../unified-account-store.mjs';

const origin = 'https://mrxu.uk';
const membership = '/api/v1/membership';
const adminCode = 'test-membership-admin';
const qId = 'membership-fraction';
const secondMath = 'membership-second-math';
const firstEnglish = 'membership-first-english';
const seniorMath = 'membership-senior-math';
const migration = path => readFileSync(new URL(path, import.meta.url), 'utf8');

function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(migration('../schema.sql'));
  db.exec(migration('../migrations/20261204_four_role_accounts.sql'));
  db.exec(migration('../migrations/20261215_memberships.sql'));
  db.exec(migration('../migrations/20261215_memberships.sql'));
  db.exec(migration('../migrations/20261219_membership_subject_sets.sql'));
  db.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
    options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'junior','math','junior_math_pep_c3_s3','基础','选择','计算 1/2 + 1/4。','["A. 3/4","B. 2/6"]',
    'A','先通分再相加。','membership-fraction-hash','fixture-equivalence','approved')`).run(qId);
  const addQuestion = db.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,?,?,?,'基础','选择',?,'["A. 4","B. 6"]','A',?,?,?,'approved')`);
  addQuestion.run(secondMath, 'junior', 'math', 'junior_math_pep_c3_s3', '求 6 减 2 的结果。', '六减二等于四。', secondMath, secondMath);
  addQuestion.run(firstEnglish, 'junior', 'en', 'junior_en_c1_i1', 'Pick the correct answer.', '完整英语解析。', firstEnglish, firstEnglish);
  addQuestion.run(seniorMath, 'senior', 'math', 'senior_math_c1_i1', '求 2 加 2 的结果。', '高中数学完整解析。', seniorMath, seniorMath);
  const DB = {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => db.prepare(source).get(...args),
        all: async () => ({ results: db.prepare(source).all(...args) }),
        run: async () => ({ meta: { changes: Number(db.prepare(source).run(...args).changes) } }),
        execute: () => {
          const statement = db.prepare(source);
          return statement.columns().length ? { results: statement.all(...args) }
            : { meta: { changes: Number(statement.run(...args).changes) } };
        }
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const result = statements.map(row => row.execute());
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const env = { DB, ADMIN_ACCESS_CODE: adminCode, RBAC_STRICT_ACCOUNTS: 'true',
    QBANK_PROOF_SECRET: crypto.randomUUID() + crypto.randomUUID(),
    ASSETS: { fetch: () => Promise.resolve(new Response('static test fixture')) } };
  async function request(path, { code, body, headers = {}, requestOrigin = origin } = {}) {
    const response = await worker.fetch(new Request(origin + path, {
      method: body !== undefined ? 'POST' : 'GET',
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json', Origin: requestOrigin } : {}),
        ...(code ? { 'X-Paper-Access-Code': code } : {}), ...headers },
      ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {})
    }), env);
    return { status: response.status, data: await response.json(), trial: response.headers.get('X-Mrxu-Trial'),
      cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }
  async function signup(name) {
    const result = await request('/api/v1/auth/register', { body: {
      loginName: name, password: 'not-a-password-for-production', displayName: '会员测试学员', stage: 'junior'
    } });
    assert.equal(result.status, 201, JSON.stringify(result.data));
    return result.data;
  }
  return { db, env, request, signup };
}

test('免费注册学员可完整体验首项，兑换激活码后同步解锁，且不能跨账号兑换或越权', async () => {
  const { db, request, signup } = setup();
  const learner = await signup('trial-learner');
  const other = await signup('other-learner');
  const code = learner.accessCode;
  assert.match(code, /^MXU5-[a-f0-9]{64}$/);
  assert.equal(learner.selfRegistered, true);
  assert.equal(learner.premium, false);
  assert.equal(learner.stage, 'junior');
  assert.equal(learner.role, 'student');
  const question = '/api/qbank/question?stage=junior&subjectKey=math&qId=' + qId;
  const preview = await request(question, { code });
  assert.equal(preview.status, 200, JSON.stringify(preview.data));
  assert.doesNotMatch(JSON.stringify(preview.data), /先通分|correctAnswer|answerText/);
  const first = await request(question + '&analysis=1', { code });
  assert.equal(first.status, 200, JSON.stringify(first.data));
  assert.equal(first.trial, '1');
  assert.equal(first.data.question.answer, 'A');
  assert.match(first.data.question.analysis, /先通分/);
  assert.match(first.cookie || '', /^mrxu_trial_quota=/);
  assert.equal((await request(question + '&analysis=1', { code })).status, 200);
  const secondQuestion = question.replace(qId, secondMath) + '&analysis=1';
  const second = await request(secondQuestion, { code });
  assert.equal(second.status, 403);
  assert.deepEqual(second.data, { code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'question_analysis' });
  const english = await request('/api/qbank/question?stage=junior&subjectKey=en&qId=' + firstEnglish + '&analysis=1', { code });
  assert.equal(english.status, 200, JSON.stringify(english.data));
  assert.match(english.data.question.analysis, /完整英语解析/);
  for (const path of ['/api/qbank/submit', '/api/v1/deeptutor/ask', '/api/v1/deeptutor/ocr',
    '/api/v1/downloads/generate', '/api/v1/packs/generate']) {
    assert.equal((await request(path, { code, body: {} })).data.error, 'membership_required', path);
  }
  assert.equal((await request(membership + '/admin', { code })).status, 403);
  assert.equal((await request('/api/teacher/roster', { code })).status, 403);
  assert.equal((await request('/api/parent/students', { code })).status, 403);
  const [activation] = (await request(membership + '/admin/codes', {
    code: adminCode, body: { planId: 'term', count: 1, loginName: learner.loginName }
  })).data.codes;
  assert.match(activation, /^KDXD-[0-9A-F-]+$/);
  assert.equal((await request(membership + '/redeem', { code: other.accessCode, body: { code: activation } })).status, 409);
  const redeemed = await Promise.all(Array.from({ length: 2 }, () => request(membership + '/redeem', { code, body: { code: activation } })));
  assert.deepEqual(redeemed.map(entry => entry.status), [200, 200]);
  assert.ok(redeemed.every(entry => entry.data.subscription.planId === 'term'));
  assert.equal(db.prepare('SELECT count(*) AS total FROM user_subscriptions').get().total, 1);
  assert.equal((await request('/api/v1/auth/status', { code })).data.premium, true);
  const explained = await request(question + '&analysis=1', { code });
  assert.equal(explained.status, 200);
  assert.match(JSON.stringify(explained.data), /先通分/);
  const paidSecond = await request(secondQuestion, { code });
  assert.equal(paidSecond.status, 200, JSON.stringify(paidSecond.data));
  assert.equal(paidSecond.trial, null);
  assert.equal(paidSecond.data.question.answer, 'A');
  assert.equal((await request('/api/v1/auth/login', {
    body: { loginName: learner.loginName, password: 'wrong password' }
  })).status, 401);
  const login = await request('/api/v1/auth/login', {
    body: { loginName: learner.loginName, password: 'not-a-password-for-production' }
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.accountId, learner.accountId);
  assert.notEqual(login.data.accessCode, code);
  await request('/api/v1/auth/logout', { code, body: {} });
  assert.equal((await request('/api/v1/auth/status', { code })).data.verified, false);
  assert.equal((await request('/api/v1/auth/status', { code: login.data.accessCode })).data.verified, true);
});

test('访客通过真实题库接口使用签名体验记录，中学、艺考和不同科目各有首项', async () => {
  const { request } = setup();
  const path = (stage, subject, id) => '/api/qbank/question?stage=' + stage + '&subjectKey=' + subject + '&qId=' + id + '&analysis=1';
  const first = await request(path('junior', 'math', qId));
  assert.equal(first.status, 200, JSON.stringify(first.data));
  assert.equal(first.trial, '1');
  assert.match(first.data.question.analysis, /先通分/);
  const options = { headers: { Cookie: first.cookie } };
  assert.equal((await request(path('junior', 'math', qId), options)).status, 200);
  const locked = await request(path('junior', 'math', secondMath), options);
  assert.equal(locked.status, 403);
  assert.deepEqual(locked.data, { code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'question_analysis' });
  for (const [stage, subject, question] of [
    ['junior', 'en', firstEnglish], ['senior', 'math', seniorMath], ['art_culture', 'math', seniorMath]
  ]) {
    const unlocked = await request(path(stage, subject, question), options);
    assert.equal(unlocked.status, 200, JSON.stringify(unlocked.data));
    assert.equal(unlocked.trial, '1');
    assert.equal(unlocked.data.question.answer, 'A');
  }
});

test('统一账号免费学员通过登录 Cookie 解锁首项，换设备后沿用 D1 记录', async () => {
  const { db, request } = setup();
  const username = 'free-cookie-trial';
  const password = crypto.randomUUID();
  const registration = await request('/api/auth/register', { body: {
    role: 'student', username, password, displayName: '免费体验', gradeBand: 'junior'
  } });
  assert.equal(registration.status, 201, JSON.stringify(registration.data));
  const question = '/api/qbank/question?stage=junior&subjectKey=math&analysis=1&qId=';
  const first = await request(question + qId, { headers: { Cookie: registration.cookie } });
  assert.equal(first.status, 200, JSON.stringify(first.data));
  assert.equal(first.trial, '1');
  assert.match(first.data.question.analysis, /先通分/);
  const stored = db.prepare('SELECT trial_usage_json FROM users WHERE id=?').get(registration.data.accountId);
  assert.equal(JSON.parse(stored.trial_usage_json)['junior:数学:question_analysis'], qId);
  const login = await request('/api/auth/login', { body: { username, password } });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  const device = { headers: { Cookie: login.cookie, 'CF-Connecting-IP': '192.0.2.202' } };
  assert.equal((await request(question + qId, device)).status, 200);
  const blocked = await request(question + secondMath, device);
  assert.equal(blocked.status, 403);
  assert.deepEqual(blocked.data, { code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'question_analysis' });
});

test('六级套餐与单科激活在学员、绑定家长和管理员之间同步，且支持叠加与调整', async () => {
  const { db, request } = setup();
  const all = await request(membership);
  assert.equal(all.status, 200, JSON.stringify(all.data));
  assert.deepEqual(all.data.plans.map(plan => plan.planCode),
    ['free', 'senior_single', 'junior_single', 'art_single', 'all_subject_term', 'sprint_vip']);
  const admin = (path, body, code = adminCode) => request(membership + '/admin' + path, { code, body });
  const registration = await request('/api/auth/register', { body: {
    role: 'parent', username: 'scope-parent', password: 'member-fixture-password',
    displayName: '会员家长', childDisplayName: '高中学员', gradeBand: 'senior'
  } });
  assert.equal(registration.status, 201, JSON.stringify(registration.data));
  const children = registration.data.childCredentials;
  const parent = { Cookie: registration.cookie };
  const learner = await request('/api/auth/login', { body: { username: children.username, password: children.password } });
  assert.equal(learner.status, 200, JSON.stringify(learner.data));
  const student = { Cookie: learner.cookie };
  assert.equal((await request(membership + '/admin', { headers: student })).status, 403);

  const creating = await admin('/plan', { planCode: 'target_senior', title: '高中专项提分',
    description: '复习重点', trackBand: 'senior', scopeType: 'single_subject', defaultDays: 45, features: ['靶向练习'] });
  assert.equal(creating.status, 200, JSON.stringify(creating.data));
  assert.equal(creating.data.plan.defaultDays, 45);
  const edited = await admin('/plan', { planCode: 'target_senior', title: '高中阶段提分', defaultDays: 60 });
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  assert.equal(edited.data.plan.defaultDays, 60);
  const mint = await admin('/codes', { planCode: 'senior_single', allowedSubject: 'selectable' });
  assert.equal(mint.status, 201, JSON.stringify(mint.data));
  const [code] = mint.data.codes;
  const unaffiliated = await request(membership + '/redeem', { headers: parent, body: { code, studentId: 'wrong-student' } });
  assert.equal(unaffiliated.status, 403);
  const choice = await request(membership + '/redeem', { headers: parent, body: { code, studentId: children.studentId } });
  assert.equal(choice.status, 409, JSON.stringify(choice.data));
  assert.equal(choice.data.error, 'activation_subject_required');
  assert.ok(choice.data.subjects.some(item => item.value === 'math' && item.label === '高中 · 数学'));
  assert.equal(db.prepare('SELECT count(*) AS total FROM user_subscriptions').get().total, 0);
  const redeem = await request(membership + '/redeem', {
    headers: parent, body: { code, studentId: children.studentId, allowedSubject: 'math' }
  });
  assert.equal(redeem.status, 200, JSON.stringify(redeem.data));
  assert.equal(redeem.data.subscription.allowedSubject, 'math');
  const fixed = await admin('/codes', { planCode: 'senior_single', allowedSubject: 'physics', studentId: children.studentId });
  assert.equal(fixed.status, 201, JSON.stringify(fixed.data));
  assert.equal((await request(membership + '/redeem', { headers: student,
    body: { code: fixed.data.codes[0], allowedSubject: 'en' } })).data.error, 'activation_subject_fixed');
  const stacked = await request(membership + '/redeem', { headers: student, body: { code: fixed.data.codes[0] } });
  assert.equal(stacked.status, 200, JSON.stringify(stacked.data));
  assert.equal(stacked.data.unrestricted, false);
  const freeCode = await admin('/codes', { planCode: 'free' });
  assert.equal(freeCode.status, 201, JSON.stringify(freeCode.data));
  const freeRedeemed = await request(membership + '/redeem', { headers: student, body: { code: freeCode.data.codes[0] } });
  assert.equal(freeRedeemed.status, 200, JSON.stringify(freeRedeemed.data));
  assert.equal(freeRedeemed.data.subscriptions.length, 2);
  const free = db.prepare("SELECT granted_at,expires_at FROM user_subscriptions WHERE plan_code='free'").get();
  assert.equal(Date.parse(free.expires_at) - Date.parse(free.granted_at), 86_400_000);
  assert.deepEqual(stacked.data.subscriptions.map(grant => grant.allowedSubject).sort(), ['math','phys']);
  const parentView = await request(membership + '?studentId=' + children.studentId, { headers: parent });
  assert.deepEqual(parentView.data.subscriptions.map(grant => grant.allowedSubject).sort(), ['math','phys']);
  assert.equal(parentView.data.unrestricted, false);
  assert.equal(db.prepare("SELECT membership_status FROM users WHERE student_id=?").get(children.studentId).membership_status, 'free');

  const replacement = await admin('/grant', { studentId: children.studentId, planCode: 'target_senior',
    allowedSubject: 'english', replacesSubscriptionId: stacked.data.subscriptions.find(item => item.allowedSubject === 'phys').subscriptionId });
  assert.equal(replacement.status, 200, JSON.stringify(replacement.data));
  assert.deepEqual(replacement.data.subscriptions.map(item => item.allowedSubject).sort(), ['en','math']);
  const dropped = await admin('/grant', { studentId: children.studentId, planCode: 'free',
    replacesSubscriptionId: replacement.data.subscriptions.find(item => item.allowedSubject === 'en').subscriptionId });
  assert.equal(dropped.status, 200, JSON.stringify(dropped.data));
  assert.deepEqual(dropped.data.subscriptions.map(item => item.allowedSubject), ['math']);
});

test('线下办理经教务确认，在线回调须匹配金额、签名和订单且只发放一次', async () => {
  const { db, env, request, signup } = setup();
  const { accessCode: code } = await signup('order-learner');
  const opening = { planId: 'term', channel: 'offline' };
  const first = await request(membership + '/opening', { code, body: opening });
  assert.equal(first.status, 200);
  assert.equal(first.data.requestId, (await request(membership + '/opening', { code, body: opening })).data.requestId);
  assert.equal((await request(membership + '/admin', { code: adminCode })).data.requests[0].status, 'pending');
  const review = { requestId: first.data.requestId, action: 'approved' };
  assert.equal((await request(membership + '/admin/opening', { code, body: review })).status, 403);
  assert.equal((await request(membership + '/admin/opening', { code: adminCode, body: review })).status, 200);
  assert.equal((await request(membership + '/admin/opening', { code: adminCode, body: review })).status, 409);
  const online = { planId: 'exam', channel: 'online' };
  assert.equal((await request(membership + '/opening', { code, body: online })).status, 503);
  env.MEMBERSHIP_PAYMENT_URL = 'https://checkout.example.com/membership';
  env.MEMBERSHIP_PAYMENT_SECRET = 'example-unit-test-secret-not-for-production';
  const savedPlan = await request(membership + '/admin/plan', { code: adminCode, body: {
    planId: 'exam', durationDays: 120, priceCents: 25000, active: true
  } });
  assert.equal(savedPlan.status, 200);
  const order = await request(membership + '/opening', { code, body: online });
  assert.equal(order.status, 200);
  assert.equal(new URL(order.data.paymentUrl).searchParams.get('order_id'), order.data.requestId);
  const baseEvent = { orderId: order.data.requestId, eventId: 'checkout-succeeded-1', currency: 'CNY', status: 'paid' };
  async function callback(amountCents, validSignature = true) {
    const body = JSON.stringify({ ...baseEvent, amountCents });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', env.MEMBERSHIP_PAYMENT_SECRET).update(`${timestamp}.${body}`).digest('hex');
    return await request(membership + '/payment-callback', { body, headers: {
      'X-Payment-Timestamp': timestamp, 'X-Payment-Signature': validSignature ? signature : '0'.repeat(64)
    } });
  }
  assert.equal((await callback(25000, false)).status, 401);
  assert.equal((await callback(1)).status, 409);
  assert.equal((await callback(25000)).status, 200);
  assert.equal((await callback(25000)).status, 200);
  const subscriptions = db.prepare('SELECT * FROM user_subscriptions ORDER BY expires_at').all();
  assert.deepEqual(subscriptions.map(row => row.source), ['offline', 'online']);
  assert.equal(new Date(subscriptions[1].expires_at) - new Date(subscriptions[0].expires_at), 120 * 86_400_000);
});

test('多科激活码固定和自选均记录逐科订阅，老式未限科全科码保持全科', async () => {
  const { db, request } = setup();
  async function student(username) {
    const result = await request('/api/auth/register', {
      body: { role: 'student', username, displayName: '高中权益测试', password: 'membership-fixture-password', gradeBand: 'senior' }
    });
    assert.equal(result.status, 201, JSON.stringify(result.data));
    return { Cookie: result.cookie };
  }
  const mint = body => request(membership + '/admin/codes', { code: adminCode, body });
  const chosen = ['mathematics', 'english', 'physics'];
  const account = await student('fixed-subjects');
  const fixed = await mint({ planCode: 'senior_single', allowed_subjects: chosen });
  assert.equal(fixed.status, 201, JSON.stringify(fixed.data));
  const [code] = fixed.data.codes;
  assert.equal((await request(membership + '/redeem', { headers: account, body: {
    code, allowed_subjects: ['math','en','phys','chem']
  }})).data.error, 'activation_subject_fixed');
  const grants = await request(membership + '/redeem', { headers: account, body: { code } });
  assert.equal(grants.status, 200, JSON.stringify(grants.data));
  assert.deepEqual(grants.data.subscriptions.map(item => item.allowedSubject).sort(), ['en','math','phys']);
  assert.equal((await request(membership + '/redeem', { headers: account, body: { code } })).data.subscriptions.length, 3);
  assert.equal(db.prepare("SELECT count(*) AS n FROM user_subscriptions WHERE scope_type='single_subject'").get().n, 3);
  const denied = await request('/api/qbank/question?stage=senior&subjectKey=chem&analysis=1&qId=fixture', { headers: account });
  assert.equal(denied.status, 403, JSON.stringify(denied.data));
  assert.match(denied.data.error, /membership_subject/);
  assert.match(denied.data.message, /高中数学单科爆破卡/);
  assert.match(denied.data.message, /高中英语单科爆破卡/);
  const ledger = await request(membership + '/admin', { code: adminCode });
  assert.ok(ledger.data.codes.some(value => JSON.stringify(value.allowed_subjects) === '["math","en","phys"]'));

  const second = await student('selectable-subjects');
  const selectable = await mint({ planCode: 'sprint_vip', allowed_band: 'senior', allowedSubject: 'selectable' });
  const code2 = selectable.data.codes[0];
  const prompt = await request(membership + '/redeem', { headers: second, body: { code: code2 } });
  assert.equal(prompt.status, 409, JSON.stringify(prompt.data));
  assert.equal(prompt.data.multiple, true);
  const badChoice = await request(membership + '/redeem', { headers: second, body: {
    code: code2, allowed_subjects: ['math', 'mathematics', 'en']
  }});
  assert.equal(badChoice.status, 400, JSON.stringify(badChoice.data));
  const finiteSprint = await request(membership + '/redeem', { headers: second, body: {
    code: code2, allowed_subjects: chosen
  }});
  assert.equal(finiteSprint.status, 200, JSON.stringify(finiteSprint.data));
  assert.deepEqual(finiteSprint.data.subscriptions.map(item => item.allowedSubject).sort(), ['en','math','phys']);
  assert.ok(finiteSprint.data.subscriptions.every(item => item.scopeType === 'full_sprint'));
  const finiteDenied = await request('/api/qbank/question?stage=senior&subjectKey=chem&analysis=1&qId=fixture', { headers: second });
  assert.equal(finiteDenied.status, 403, JSON.stringify(finiteDenied.data));
  assert.match(finiteDenied.data.error, /membership_subject/);
  assert.equal(finiteDenied.data.message.split(finiteSprint.data.subscriptions[0].title).length - 1, 1);
  const unrestrictedCode = await mint({ planCode: 'all_subject_term' });
  const third = await student('legacy-unrestricted');
  const broad = await request(membership + '/redeem', { headers: third, body: { code: unrestrictedCode.data.codes[0] } });
  assert.equal(broad.status, 200, JSON.stringify(broad.data));
  assert.deepEqual(broad.data.subscriptions.map(item => item.allowedSubject), [null]);
});

test('全程套卡也可按七门科目直开，初始规划、作答门禁与追加共用逐科授权', async () => {
  const { db, env, request } = setup();
  await bootstrapAdminAccount(env.DB, { username: 'direct-admin', password: 'member-test-admin-strong' });
  const administrator = await request('/api/auth/login', {
    body: { username: 'direct-admin', password: 'member-test-admin-strong' }
  });
  const headers = { Cookie: administrator.cookie };
  const initialSubjects = ['cn', 'math', 'english', 'physics', 'chemistry', 'biology', 'history'];
  const creation = await request('/api/admin/students/direct-grant', { headers, body: {
    student_name: '多科直开测试', username: 'seven-subjects', password: 'member-test-seven-strong',
    band: 'senior', study_mode: 'senior_full', plan_code: 'sprint_vip', valid_days: 35,
    allowed_subjects: initialSubjects, current_score: 345, target_score: 475
  } });
  assert.equal(creation.status, 200, JSON.stringify(creation.data));
  const { student } = creation.data;
  assert.deepEqual(student.allowedSubjects, ['cn','math','en','phys','chem','bio','hist']);
  assert.equal(student.subscriptions.length, 7);
  assert.ok(student.subscriptions.every(g => g.scopeType === 'full_sprint' && g.allowedSubject));
  assert.equal(db.prepare('SELECT count(*) AS count FROM user_subject_plans WHERE user_id=?').get(student.studentId).count, 7);
  const learner = await request('/api/auth/login', {
    body: { username: 'seven-subjects', password: 'member-test-seven-strong' }
  });
  assert.equal(learner.status, 200, JSON.stringify(learner.data));
  assert.deepEqual(learner.data.enrolledSubjects, ['cn','math','en','phys','chem','bio','hist']);
  const denied = await request('/api/qbank/question?stage=senior&subjectKey=geo&analysis=1&qId=fixture', { headers: { Cookie: learner.cookie } });
  assert.equal(denied.status, 403, JSON.stringify(denied.data));
  assert.match(denied.data.error, /membership_subject/);
  const added = await request('/api/admin/students/' + student.accountId + '/append-grant', { headers, body: {
    plan_code: 'sprint_vip', allowed_subjects: ['geography','politics'], valid_days: 15
  } });
  assert.equal(added.status, 200, JSON.stringify(added.data));
  assert.equal(added.data.student.subscriptions.length, 9);
  assert.equal(JSON.parse(db.prepare('SELECT subject_keys_json FROM users WHERE id=?').get(student.accountId).subject_keys_json).length, 9);
});

test('有艺考六科权益的旧高中工作台可以加载艺考进度，仍按已开通学科授权', async () => {
  const { db, request } = setup();
  const registration = await request('/api/auth/register', { body: {
    role: 'student', username: 'legacy-art-plan', displayName: '艺考权益测试',
    password: 'membership-fixture-password', gradeBand: 'art'
  } });
  assert.equal(registration.status, 201, JSON.stringify(registration.data));
  const headers = { Cookie: registration.cookie };
  const subjects = ['cn','math','en','hist','geo','politics'];
  const activation = await request(membership + '/admin/codes', { code: adminCode, body: {
    planCode: 'sprint_vip', allowed_band: 'art', allowed_subjects: subjects
  } });
  const redeemed = await request(membership + '/redeem', { headers, body: { code: activation.data.codes[0] } });
  assert.equal(redeemed.status, 200, JSON.stringify(redeemed.data));
  assert.equal(redeemed.data.subscriptions.length, 6);
  db.prepare("UPDATE users SET user_scene='senior_full',grade_band='senior' WHERE student_id=?")
    .run(registration.data.studentId);
  for (const band of ['art', 'art_culture']) {
    const progress = await request(`/api/plan/progress?stage=${band}&subject=cn`, { headers });
    assert.equal(progress.status, 200, JSON.stringify(progress.data));
  }
  const stats = await request('/api/qbank/stats?stage=art_culture&subjectKey=cn', { headers });
  assert.equal(stats.status, 200, JSON.stringify(stats.data));
  const otherSubject = await request('/api/plan/progress?stage=art&subject=phys', { headers });
  assert.equal(otherSubject.status, 403, JSON.stringify(otherSubject.data));
  assert.match(otherSubject.data.error, /membership_subject/);
  assert.equal(otherSubject.data.message.split(redeemed.data.subscriptions[0].title).length - 1, 1);
  const otherBand = await request('/api/plan/progress?stage=junior&subject=cn', { headers });
  assert.equal(otherBand.status, 403, JSON.stringify(otherBand.data));
});

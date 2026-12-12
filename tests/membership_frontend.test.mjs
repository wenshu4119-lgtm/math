import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../frontend/services/api-bridge.js', import.meta.url), 'utf8');
const trialSource = readFileSync(new URL('../public/shared/trial-access.js', import.meta.url), 'utf8');

function loadApi(respond) {
  const prompts = [];
  const calls = [];
  const window = { MingshiV2App: { openMembership: options => prompts.push(options) } };
  vm.runInNewContext(trialSource, { window });
  vm.runInNewContext(source, {
    window, AbortController, FormData, setTimeout, clearTimeout,
    async fetch(url, init) {
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ url, body });
      return respond(url, body);
    }
  });
  return { api: window.MingshiV2Api, trial: window.MrxuTrialAccess, calls, prompts };
}

test('体验成功标记完整内容，只有活跃内容请求收到 TRIAL_EXHAUSTED 时打开学科提示', async () => {
  const { api, trial, prompts } = loadApi(url => {
    if (url.endsWith('first')) return Response.json({ question: { answer: '完整答案' } }, { headers: { 'X-Mrxu-Trial': '1' } });
    if (url.endsWith('second')) return Response.json({ code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'question_analysis' }, { status: 403 });
    return Response.json({ error: 'origin_not_allowed' }, { status: 403 });
  });
  const first = await api.requestJson('/api/qbank/question?item=first', { upgradeOnLocked: false });
  assert.equal(first.question.answer, '完整答案');
  assert.match(trial.badge(first.trial), /各学段、各学科的每个模块均可完整体验首项/);
  assert.match(trial.notice('数学'), /原内容可再次查看，其他模块的体验名额独立计算/);
  assert.equal(prompts.length, 0);
  await assert.rejects(api.requestJson('/api/qbank/question?item=second', { upgradeOnLocked: false }), error => {
    assert.equal(error.code, 'TRIAL_EXHAUSTED');
    assert.equal(prompts.length, 0);
    assert.equal(trial.openForError(error, { trackBand: 'senior' }), true);
    return true;
  });
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].trialSubject, '数学');
  assert.match(trial.actions('数学'), /许老师，18986280310（微信同号）/);
  await assert.rejects(api.requestJson('/api/qbank/question?item=invalid', { upgradeOnLocked: false }), error => {
    assert.equal(trial.openForError(error), false);
    return true;
  });
  assert.equal(prompts.length, 1);
});

test('两步核销把所选高中学科和已绑定学员交给会员接口，保留旧码入口', async () => {
  const code = 'KDXD-0000-0000-0000-0000-0000-0000';
  const { api, calls, prompts } = loadApi((url, body) => {
    if (url === '/api/auth/session') return Response.json({ ok: true, role: 'parent' });
    if (url === '/api/v1/membership/redeem' && !body.allowedSubject && !body.allowed_subjects) {
      return Response.json({ error: 'activation_subject_required', allowedBand: 'senior',
        subjects: [{ value: 'math', label: '数学' }] }, { status: 409 });
    }
    return Response.json({ ok: true });
  });
  await assert.rejects(api.redeemMemberCode({ code, studentId: 'stu_test' }), error => {
    assert.equal(error.code, 'activation_subject_required');
    assert.equal(error.data.allowedBand, 'senior');
    assert.deepEqual(error.data.subjects, [{ value: 'math', label: '数学' }]);
    return true;
  });
  await api.redeemMemberCode({ code, studentId: 'stu_test', allowedSubject: 'math' });
  await api.redeemMemberCode({ code, studentId: 'stu_test', allowedSubjects: ['math', 'en', 'phys'] });
  await api.redeemMemberCode({ code: 'MX-000000000000000000000000', studentId: 'stu_test' });
  assert.deepEqual(calls.filter(item => item.body), [
    { url: '/api/v1/membership/redeem', body: { code, studentId: 'stu_test' } },
    { url: '/api/v1/membership/redeem', body: { code, studentId: 'stu_test', allowedSubject: 'math' } },
    { url: '/api/v1/membership/redeem', body: { code, studentId: 'stu_test', allowed_subjects: ['math', 'en', 'phys'] } },
    { url: '/api/membership/activate', body: { code: 'MX-000000000000000000000000', studentId: 'stu_test' } }
  ]);
  assert.equal(prompts.length, 0);
});

test('高中单科未授权操作展示服务端升级提示，后台读取可静默处理', async () => {
  const message = '当前为【高中数学单科爆破卡】权益，如需学习本学科请增购单科爆破卡或升级全科卡。';
  const { api, prompts } = loadApi(() => Response.json({
    error: 'membership_subject_required', trackBand: 'senior', message
  }, { status: 403 }));
  await assert.rejects(api.requestJson('/api/qbank/question?subjectKey=phys&analysis=1'), { code: 'membership_subject_required' });
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].message, message);
  assert.equal(prompts[0].trackBand, 'senior');
  await assert.rejects(api.requestJson('/api/qbank/stats', { upgradeOnLocked: false }), { code: 'membership_subject_required' });
  assert.equal(prompts.length, 1);
});

test('有效艺考权益或艺考全脱产学员的权限错误不弹出套餐，保留已授权科目顺序', async () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  const past = new Date(Date.now() - 60_000).toISOString();
  let account = {
    role: 'student', gradeBand: 'senior', user_scene: 'senior_full', enrolledSubjects: ['phys', 'cn'],
    subscriptions: [
      { allowedBand: 'art', scopeType: 'full_sprint', allowedSubject: 'math', expiresAt: future },
      { allowedBand: 'art', scopeType: 'full_sprint', allowedSubject: 'cn', expiresAt: future },
      { allowedBand: 'art', scopeType: 'full_sprint', allowedSubject: 'hist', expiresAt: past }
    ]
  };
  const { api, prompts } = loadApi(url => url === '/api/auth/session' ? Response.json({ ok: true, ...account }) :
    Response.json({ error: 'membership_subject_required', message: '当前学科权限受限' }, { status: 403 }));
  await api.restoreSessionAuth();
  const scope = api.getArtLearningScope();
  assert.equal(scope.internal, true);
  assert.deepEqual(Array.from(scope.subjectKeys), ['cn', 'math']);
  await assert.rejects(api.requestJson('/api/qbank/stats?stage=junior&subjectKey=math'), { code: 'membership_subject_required' });
  assert.equal(prompts.length, 0);

  account = { role: 'student', user_scene: 'art_full', subjectKeys: ['geo', 'hist'], subscriptions: [] };
  await api.restoreSessionAuth();
  assert.equal(api.getArtLearningScope().internal, true);
  assert.deepEqual(Array.from(api.getArtLearningScope().subjectKeys), ['geo', 'hist']);
  assert.equal(api.openMembershipForError({ error: 'membership_required' }, { includeFree: true }), false);
  assert.equal(prompts.length, 0);

  account = { role: 'student', gradeBand: 'art', user_scene: 'online_member', subscriptions: [
    { allowedBand: 'art', scopeType: 'full_sprint', allowedSubject: 'cn', expiresAt: past }
  ] };
  await api.restoreSessionAuth();
  assert.equal(api.getArtLearningScope(), null);
  assert.equal(api.openMembershipForError({ error: 'membership_required' }, { includeFree: true }), true);
  assert.equal(prompts.length, 1);
});

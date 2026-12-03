import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../frontend/services/api-bridge.js', import.meta.url), 'utf8');

function loadApi(respond) {
  const prompts = [];
  const calls = [];
  const window = { MingshiV2App: { openMembership: options => prompts.push(options) } };
  vm.runInNewContext(source, {
    window, AbortController, FormData, setTimeout, clearTimeout,
    async fetch(url, init) {
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ url, body });
      return respond(url, body);
    }
  });
  return { api: window.MingshiV2Api, calls, prompts };
}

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

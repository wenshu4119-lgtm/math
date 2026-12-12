import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import { trainingStudent } from './helpers/training-student.mjs';
import { handleSeniorMathHandouts } from '../src/senior-math-handouts.mjs';
import { MAX_PHOTO_BYTES, prepareUploadPhoto } from '../public/shared/photo-upload.mjs';

test('教务讲义收藏链接在文档导航时保留管理员登录意图，API 访问仍返回 401', async () => {
  for (const path of ['/admin/senior-math-jingjiang','/api/admin/senior-math-jingjiang/documents']) {
    const request = new Request('https://fixture.invalid' + path, { headers:{ Accept:'text/html' } });
    const response = await handleSeniorMathHandouts(request, {}, new URL(request.url), {});
    if (path.startsWith('/api/')) assert.equal(response.status, 401);
    else {
      assert.equal(response.status, 302);
      const redirect = new URL(response.headers.get('location'));
      assert.equal(redirect.pathname, '/login');
      assert.equal(redirect.searchParams.get('role'), 'admin');
      assert.equal(redirect.searchParams.get('jingjiang'), '1');
    }
  }
});

test('旧全量保存、物理删除和批量去重都不能改写正式数据', async t => {
  const { sql, call, profile, admin, studentId } = await trainingStudent();
  t.after(() => sql.close());
  const stale = await call('/admin?jingjiang=1', 'mrxu_session=bad');
  assert.equal(stale.headers.get('location'), 'https://mrxu.uk/login?role=admin&jingjiang=1');
  const resumed = await call('/login?role=admin&jingjiang=1', admin);
  assert.equal(resumed.headers.get('location'), 'https://mrxu.uk/admin?jingjiang=1');
  const before = profile();
  const send = (path, body) => call('/api/v1/' + path, admin, body);
  for (const workspace of [{}, { profile:{ studentName:'不应覆盖' } }, { progress:{}, examScores:[] }]) {
    const failed = await send('cloud/student/save', { studentId, workspace });
    assert.equal(failed.status, 410, await failed.clone().text());
    assert.equal((await failed.json()).error, 'legacy_profile_read_only');
  }
  assert.deepEqual(profile(), before);
  for (const path of ['admin/question-delete', 'admin/kb-delete']) {
    const response = await send(path, { qId:'tr-multi', docId:'local-only' });
    assert.equal(response.status, 410);
    assert.equal((await response.json()).error, 'legacy_delete_retired');
  }
  sql.exec("UPDATE question_bank SET text_hash='same-hash' WHERE q_id IN ('tr-multi','tr-written')");
  const preview = await send('admin/deep-dedup-clean', {});
  assert.equal(preview.status, 200);
  const report = await preview.json();
  assert.equal(report.previewOnly, true);
  assert.equal(report.exactRemovedCount, 1);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM question_bank WHERE review_status='approved' AND text_hash='same-hash'").get().n, 2);
});

function client(fetch) {
  const env = { window:{}, AbortController, setTimeout, clearTimeout, fetch };
  runInNewContext(readFileSync(new URL('../public/shared/request-deadline.js', import.meta.url), 'utf8'), env);
  return env.window.MrxuRequest;
}

test('旧试学、五题摸底和家长报告在连接或读取正文超时后恢复，写入只由用户重试', async () => {
  for (const stage of ['headers', 'body']) {
    const sent = [];
    const api = client(async (_url, { signal, body }) => {
      sent.push(body);
      if (sent.length > 1) return Response.json({ ok:true });
      const pending = new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once:true });
      });
      return stage === 'headers' ? pending : { ok:true, json:() => pending };
    });
    const retry = () => api.fetchJson('/fixture', { method:'POST', body:'same-attempt' }, 15);
    await assert.rejects(retry(), { code:'request_timeout' });
    assert.deepEqual(sent, ['same-attempt']);
    assert.equal((await retry()).data.ok, true);
    assert.deepEqual(sent, ['same-attempt', 'same-attempt']);
  }
  const aborted = new AbortController();
  const api = client((_url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once:true });
  }));
  const load = api.fetchJson('/report', { signal:aborted.signal }, 5000);
  aborted.abort();
  await assert.rejects(load, { name:'AbortError' });
});

test('手机照片限制长边和体积，降质量仍超限时缩图，释放位图和画布', async t => {
  const sizes = [];
  let closed = false;
  const canvas = {
    getContext: () => ({ fillRect() {}, drawImage() {} }),
    toBlob(done, type, quality) {
      sizes.push([this.width, this.height, quality]);
      done(new Blob([new Uint8Array(this.width > 1800 ? MAX_PHOTO_BYTES + 1 : 10)], { type }));
    }
  };
  for (const [key, value] of Object.entries({
    document: { createElement: () => canvas },
    createImageBitmap: () => ({ width:6000, height:4000, close:() => { closed = true; } })
  })) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable:true });
    t.after(() => prior ? Object.defineProperty(globalThis, key, prior) : delete globalThis[key]);
  }
  const { upload } = await prepareUploadPhoto(new File(['local photo'], 'exam.png', { type:'image/png' }));
  assert.equal(upload.type, 'image/jpeg');
  assert.ok(upload.size <= 2 * 1024 * 1024 && upload.size > 0);
  assert.deepEqual(sizes.map(item => item[0]), [2200,2200,2200,1800]);
  assert.equal(sizes.at(-1)[1], 1200);
  assert.equal(closed, true);
  assert.equal(canvas.width, 0);
});

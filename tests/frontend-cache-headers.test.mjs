import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../paper-worker.mjs';

const cacheControl = 'no-store, no-cache, must-revalidate';
const template = '<html lang="zh-CN"><head><title>考点消灯</title></head><body>新版本</body></html>';

function assets() {
  return { fetch: async request => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('.js')) {
      return new Response('console.info(1);', { headers: {
        'Content-Type': 'text/javascript', 'Cache-Control': 'public, max-age=600', ETag: '"script"'
      } });
    }
    if (request.headers.has('If-None-Match') || request.headers.has('If-Modified-Since')) {
      return new Response(null, { status: 304 });
    }
    return new Response(request.method === 'HEAD' ? null : template, { headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600', ETag: '"old"',
      'Last-Modified': 'Tue, 01 Dec 2026 00:00:00 GMT'
    } });
  } };
}

test('HTML 入口与招生页响应禁用缓存，并忽略浏览器对旧页面的条件请求', async () => {
  const env = { ASSETS: assets() };
  const headers = { 'If-None-Match': '"old"', 'If-Modified-Since': 'Tue, 01 Dec 2026 00:00:00 GMT' };
  for (const url of ['https://mrxu.uk/', 'https://junior.mrxu.uk/', 'https://senior.mrxu.uk/', 'https://art.mrxu.uk/',
    'https://mrxu.uk/deeptutor', 'https://mrxu.uk/knowledge', 'https://mrxu.uk/qbank', 'https://mrxu.uk/login']) {
    for (const method of ['GET', 'HEAD']) {
      const result = await worker.fetch(new Request(url, { method, headers }), env);
      assert.equal(result.status, 200, `${method} ${url}`);
      assert.equal(result.headers.get('Cache-Control'), cacheControl, url);
      assert.equal(result.headers.get('Pragma'), 'no-cache', url);
      assert.equal(result.headers.get('ETag'), null, url);
      assert.equal(result.headers.get('Last-Modified'), null, url);
      assert.equal(Boolean(await result.text()), method === 'GET', url);
    }
  }
});

test('四角色入口保留现有跳转规则，JS 缓存响应不受文档策略影响', async () => {
  const env = { ASSETS: assets() };
  for (const route of ['admin', 'student', 'teacher', 'parent']) {
    const result = await worker.fetch(new Request(`https://mrxu.uk/${route}`), env);
    assert.ok([200, 302, 303].includes(result.status), route);
    assert.equal(result.headers.get('Cache-Control'), cacheControl, route);
    assert.equal(result.headers.get('Pragma'), 'no-cache', route);
  }
  const script = await worker.fetch(new Request('https://mrxu.uk/frontend/main.js'), env);
  assert.equal(script.headers.get('Cache-Control'), 'public, max-age=600');
  assert.equal(script.headers.get('Pragma'), null);
  assert.equal(script.headers.get('ETag'), '"script"');
});

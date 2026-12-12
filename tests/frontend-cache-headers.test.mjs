import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../paper-worker.mjs';
import { siteAssetVersions } from '../src/site-asset-versions.mjs';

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

test('旧 HTML 入口忽略浏览器对旧页面的条件请求', async () => {
  const env = { ASSETS: assets() };
  const headers = { 'If-None-Match': '"old"', 'If-Modified-Since': 'Tue, 01 Dec 2026 00:00:00 GMT' };
  for (const url of ['https://mrxu.uk/?legacy=1', 'https://junior.mrxu.uk/', 'https://senior.mrxu.uk/',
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
    assert.equal(result.headers.get('Cache-Control'), route === 'parent' ? 'private, no-store' : cacheControl, route);
  }
  const script = await worker.fetch(new Request('https://mrxu.uk/frontend/main.js'), env);
  assert.equal(script.headers.get('Cache-Control'), 'public, max-age=600');
  assert.equal(script.headers.get('Pragma'), null);
  assert.equal(script.headers.get('ETag'), '"script"');
});

test('公开首页按账号 Cookie 隔离，艺考体验页和招生页采用各自的缓存策略', async () => {
  const env = { ASSETS: assets() };
  const root = 'https://mrxu.uk/';
  const anonymous = await worker.fetch(new Request(root), env);
  assert.equal(anonymous.headers.get('Vary'), 'Cookie');
  assert.equal(anonymous.headers.get('Cache-Control'), 'private, no-cache');
  const authenticated = await worker.fetch(new Request(root, { headers: { Cookie: 'mrxu_session=fixture' } }), env);
  assert.equal(authenticated.headers.get('Vary'), 'Cookie');
  assert.equal(authenticated.headers.get('Cache-Control'), cacheControl);
  const trial = await worker.fetch(new Request('https://art.mrxu.uk/'), env);
  assert.equal(trial.headers.get('Cache-Control'), 'private, no-store, no-transform');
  const admissions = await worker.fetch(new Request('https://art.mrxu.uk/admissions'), env);
  assert.equal(admissions.headers.get('Cache-Control'), cacheControl);
});

test('仅清单中的当前内容指纹使用不可变缓存', async () => {
  const env = { ASSETS: assets() };
  const file = '/frontend/main.js';
  const target = 'https://mrxu.uk' + file;
  const versioned = await worker.fetch(new Request(target + '?v=' + siteAssetVersions[file]), env);
  assert.equal(versioned.headers.get('Cache-Control'), 'public, max-age=31536000, immutable');
  assert.equal(versioned.headers.get('ETag'), '"script"');
  for (const path of [target + '?v=foreign', target + '?v=' + siteAssetVersions[file] + '&other=1']) {
    const response = await worker.fetch(new Request(path), env);
    assert.equal(response.headers.get('Cache-Control'), 'public, max-age=600');
  }
});

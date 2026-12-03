import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from '../paper-worker.mjs';

const template = readFileSync(new URL('../public/enrollment/index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('主域和三个招生域名根路径通过同一个 Worker 返回各自页面', async () => {
  const requests = [];
  const env = { ASSETS: { async fetch(request) {
    const url = new URL(request.url);
    requests.push(url.pathname);
    return new Response(url.pathname === '/public/enrollment/' ? template : main);
  } } };
  const response = await worker.fetch(new Request('https://mrxu.uk/'), env);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /id="v2AppShell"/);
  assert.deepEqual(requests, ['/']);

  for (const [track, title] of [['junior', '武汉／湖北中考冲刺'], ['senior', '高中九科靶向提分'], ['art', '艺考文化课 300～480 分冲刺']]) {
    const url = `https://${track}.mrxu.uk/`;
    const page = await worker.fetch(new Request(url), env);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('Content-Type'), /text\/html/);
    const text = await page.text();
    assert.ok(text.includes(`<title>${title} · 考点消灯</title>`));
    assert.ok(text.includes(`data-enrollment-track="${track}"`));
    assert.ok(text.includes(`<link rel="canonical" href="${url}">`));
    const head = await worker.fetch(new Request(url, { method: 'HEAD' }), env);
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
  }

  assert.ok(requests.slice(1).every(path => path === '/public/enrollment/'));
});

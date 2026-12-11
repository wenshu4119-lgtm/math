import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from '../paper-worker.mjs';

const template = readFileSync(new URL('../public/enrollment/index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const home = readFileSync(new URL('../public/site-home.html', import.meta.url), 'utf8');
const art = readFileSync(new URL('../public/art-admissions.html', import.meta.url), 'utf8');

test('主域和三个招生域名根路径通过同一个 Worker 返回各自页面', async () => {
  const requests = [];
  const env = { ASSETS: { async fetch(request) {
    const url = new URL(request.url);
    requests.push(url.pathname);
    const assets = { '/public/enrollment/': template, '/public/site-home': home, '/public/art-admissions': art };
    return new Response(request.method === 'HEAD' ? null : (assets[url.pathname] || main));
  } } };
  const response = await worker.fetch(new Request('https://mrxu.uk/'), env);
  assert.equal(response.status, 200);
  const publicContent = await response.text();
  assert.match(publicContent, /考点逐项过关/);
  assert.doesNotMatch(publicContent, /id="v2AppShell"|cdnjs/);
  assert.deepEqual(requests, ['/public/site-home']);

  for (const [track, title] of [['junior', '武汉／湖北中考冲刺'], ['senior', '高中九科靶向提分'], ['art', '艺考文化课']]) {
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

  assert.deepEqual(requests.slice(1), ['/public/enrollment/', '/public/enrollment/',
    '/public/enrollment/', '/public/enrollment/', '/public/art-admissions', '/public/art-admissions']);

  for (const asset of ['/public/styles/site-contact.css', '/public/js/site-contact.js']) {
    const response = await worker.fetch(new Request('https://art.mrxu.uk' + asset), env);
    assert.equal(response.status, 200);
    assert.equal(requests.at(-1), asset);
  }
});

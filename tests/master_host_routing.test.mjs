import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from '../paper-worker.mjs';

const template = readFileSync(new URL('../public/enrollment/index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const home = readFileSync(new URL('../public/site-home.html', import.meta.url), 'utf8');
const art = readFileSync(new URL('../public/art-admissions.html', import.meta.url), 'utf8');
const artTrial = readFileSync(new URL('../public/art-guest-trial.html', import.meta.url), 'utf8');

test('主域和三个招生域名根路径通过同一个 Worker 返回各自页面', async () => {
  const requests = [];
  const env = { ASSETS: { async fetch(request) {
    const url = new URL(request.url);
    requests.push(url.pathname);
    const assets = { '/public/enrollment/': template, '/public/site-home': home, '/public/art-admissions': art, '/public/art-guest-trial': artTrial };
    return new Response(request.method === 'HEAD' ? null : (assets[url.pathname] || main));
  } } };
  const response = await worker.fetch(new Request('https://mrxu.uk/'), env);
  assert.equal(response.status, 200);
  const publicContent = await response.text();
  assert.match(publicContent, /考点逐项过关/);
  assert.doesNotMatch(publicContent, /id="v2AppShell"|cdnjs/);
  assert.deepEqual(requests, ['/public/site-home']);

  for (const [track, title] of [['junior', '武汉／湖北中考冲刺'], ['senior', '高中九科靶向提分']]) {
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
    '/public/enrollment/', '/public/enrollment/']);

  for (const url of ['https://art.mrxu.uk/', 'https://art.mrxu.uk/index.html',
    'https://mrxu.uk/art', 'https://mrxu.uk/art/']) {
    const response = await worker.fetch(new Request(url), env);
    assert.equal(response.status, 200, url);
    assert.match(response.headers.get('Content-Type'), /text\/html/, url);
    const text = await response.text();
    assert.match(text, /<title>艺考生文化课消灯过关<\/title>/, url);
    const contactFooter = text.match(/<footer[^>]*id="page-contact"[^>]*>[\s\S]*?<\/footer>/)?.[0] || '';
    assert.match(contactFooter, /href="tel:18986280310" data-contact-phone>[\s\S]*?许老师，18986280310（微信同号）/, url);
    assert.match(contactFooter, /data-contact-toast role="status"/, url);
    assert.match(text, /id="page-toast" role="status"/, url);
    const trialLink = new URL(url).hostname === 'art.mrxu.uk' ? '/admissions#trial' : 'https://art.mrxu.uk/admissions#trial';
    assert.ok(text.includes(`href="${trialLink}"`), url);
    assert.match(text, /<script src="\/public\/js\/art-guest-trial\.js\?v=sha256-[0-9a-f]+" defer>/, url);
    assert.equal(requests.at(-1), '/public/art-guest-trial');
    const head = await worker.fetch(new Request(url, { method: 'HEAD' }), env);
    assert.equal(head.status, 200, url);
    assert.equal(await head.text(), '', url);
  }
  const admissions = await worker.fetch(new Request('https://art.mrxu.uk/admissions'), env);
  assert.equal(admissions.status, 200);
  assert.match(await admissions.text(), /<title>艺考文化课 · 考点消灯<\/title>/);
  assert.equal(requests.at(-1), '/public/art-admissions');

  const servedTrial = await worker.fetch(new Request('https://art.mrxu.uk/'), env);
  const trialAssets = [...(await servedTrial.text()).matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="(\/[^"?#]+)(?:\?[^"#]+)?"/g)];
  for (const [, asset] of trialAssets) {
    const response = await worker.fetch(new Request('https://art.mrxu.uk' + asset), env);
    assert.equal(response.status, 200, asset);
    assert.equal(requests.at(-1), asset, asset);
  }
});

test('艺考体验入口补齐缺失的公开联系方式并保留已有的完整联系栏', async () => {
  const documentHead = '<!doctype html><html><head><title>体验</title></head><body>' +
    '<header><a id="student-workspace" href="/student">工作台</a></header>' +
    '<main><section id="latest-course">课程与周考</section></main>';
  const retainedFooter = '<footer id="page-contact"><h2>武汉百步亭</h2>' +
    '<a href="tel:18986280310" data-contact-phone>许老师，18986280310（微信同号）</a>' +
    '<div data-contact-toast role="status"></div><a href="/admissions">预约咨询</a></footer>';
  const outdatedFooter = '<footer id="page-contact"><a href="tel:18986280310">旧版电话</a></footer>';

  for (const body of ['', outdatedFooter + retainedFooter]) {
    const env = { ASSETS: { fetch: async () => new Response(documentHead + body + '</body></html>', { headers: {
      ETag: '"previous-source"', 'Last-Modified': 'Fri, 11 Dec 2026 04:00:00 GMT',
      'Content-Length': '10', 'Content-Encoding': 'gzip'
    } }) } };
    const response = await worker.fetch(new Request('https://art.mrxu.uk/'), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    for (const header of ['ETag', 'Last-Modified', 'Content-Length', 'Content-Encoding']) {
      assert.equal(response.headers.has(header), false, header);
    }
    const result = await response.text();
    assert.equal([...result.matchAll(/id="page-contact"/g)].length, 1);
    assert.equal([...result.matchAll(/<link rel="stylesheet" href="\/public\/styles\/site-contact\.css\?v=sha256-[0-9a-f]+">/g)].length, 1);
    assert.equal([...result.matchAll(/<script src="\/public\/js\/site-contact\.js\?v=sha256-[0-9a-f]+" defer>/g)].length, 1);
    assert.match(result, /武汉百步亭[\s\S]*?href="tel:18986280310" data-contact-phone[\s\S]*?许老师，18986280310（微信同号）/);
    assert.match(result, /href="\/admissions#trial"[\s\S]*?单项免费体验/);
    assert.match(result, /<section id="latest-course">课程与周考<\/section>/);
    if (body) assert.ok(result.includes(retainedFooter));
  }
});

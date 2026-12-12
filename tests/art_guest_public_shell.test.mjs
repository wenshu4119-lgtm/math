import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../paper-worker.mjs';
import { siteAssetVersions } from '../src/site-asset-versions.mjs';

const publicEntry = 'https://art.mrxu.uk/';
const course = '<main><section id="latest-guest-course">今日任务和周考</section></main>';
const header = '<header><a id="student-workspace" href="/student">工作台</a></header>';
const contact = '<footer id="page-contact"><h2>武汉百步亭</h2>' +
  '<a href="tel:18986280310" data-contact-phone>许老师，18986280310（微信同号）</a>' +
  '<div data-contact-toast role="status"></div><a href="/admissions">预约咨询</a></footer>';
const obsolete = '<footer id="page-contact"><a href="tel:18986280310">旧版电话</a></footer>';
const outdatedAssets = '<link rel="stylesheet" href="/public/styles/site-contact.css?v=old">' +
  '<script src="/public/js/site-contact.js?v=old" defer></script>';

function source(extraHead, extraBody) {
  return { ASSETS: { fetch(request) {
    assert.equal(new URL(request.url).pathname, '/public/art-guest-trial');
    const template = '<!doctype html><html><head><title>体验</title>' + extraHead + '</head><body>' +
      header + course + extraBody + '</body></html>';
    return new Response(request.method === 'HEAD' ? null : template, { headers: {
      ETag: '"old-template"', 'Last-Modified': 'Fri, 11 Dec 2026 04:00:00 GMT',
      'Content-Length': '10', 'Content-Encoding': 'gzip'
    } });
  } } };
}

test('替换的艺考客端模板省略联系栏时，公开 Worker 路由仍交付联系方式', async () => {
  const env = source('', '');
  const response = await worker.fetch(new Request(publicEntry), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store, no-transform');
  for (const name of ['ETag', 'Last-Modified', 'Content-Length', 'Content-Encoding']) {
    assert.equal(response.headers.has(name), false, name);
  }
  const page = await response.text();
  assert.ok(page.includes(course));
  assert.match(page, /武汉百步亭[\s\S]*?href="tel:18986280310" data-contact-phone[\s\S]*?许老师，18986280310（微信同号）/u);
  assert.doesNotMatch(page, /admissions#trial/u);
  const mainAlias = await worker.fetch(new Request('https://mrxu.uk/art'), env);
  assert.equal(mainAlias.status, 200);
  assert.equal(await mainAlias.text(), page);
  for (const path of ['/public/styles/site-contact.css', '/public/js/site-contact.js']) {
    assert.ok(page.includes(path + '?v=' + siteAssetVersions[path]));
  }
  const head = await worker.fetch(new Request(publicEntry, { method: 'HEAD' }), env);
  assert.equal(await head.text(), '');
  assert.equal(head.headers.has('Content-Length'), false);
});

test('正确的联系栏和其中的链接原样保留，重复页脚与陈旧资产被替换', async () => {
  const existing = '<a href="https://art.mrxu.uk/admissions#trial">既有入口</a>';
  const response = await worker.fetch(new Request(publicEntry), source(outdatedAssets, existing + obsolete + contact));
  const page = await response.text();
  assert.ok(page.includes(contact));
  assert.ok(page.includes(existing));
  assert.equal([...page.matchAll(/id="page-contact"/g)].length, 1);
  assert.equal([...page.matchAll(/\/public\/js\/site-contact\.js\?/g)].length, 1);
  assert.equal([...page.matchAll(/\/public\/styles\/site-contact\.css\?/g)].length, 1);
  assert.doesNotMatch(page, /\?v=old|旧版电话/u);
});

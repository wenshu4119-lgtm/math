import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serveEnrollmentPage } from '../src/enrollment-page.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const html = read('public/enrollment/index.html').toString('utf8');
const env = { ASSETS: { fetch(request) {
  assert.equal(new URL(request.url).pathname, '/public/enrollment/');
  return new Response(html, { headers: { 'Content-Type': 'text/html' } });
} } };

test('招生域名由 Host 固定学段，返回服务端生成的分享标题与描述', async () => {
  const responses = await Promise.all(['junior', 'senior', 'art'].map(async track => {
    const response = await serveEnrollmentPage(new Request(`https://${track}.mrxu.uk/?track=another`), env);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const body = await response.text();
    assert.equal(response.headers.get('cache-control'), 'no-store, no-cache, must-revalidate');
    assert.ok(body.includes(`data-enrollment-track="${track}"`));
    assert.ok(body.includes(`data-quick-check href="https://mrxu.uk/?track=${track}#/guest_landing/quick-test"`));
    assert.ok(body.includes(`property="og:url" content="https://${track}.mrxu.uk/"`));
    assert.doesNotMatch(body, /enrollment-share/);
    for (const [, asset] of body.matchAll(/(?:href|src)="\/(public\/[^"?]+)"/g)) {
      assert.ok(read(asset).length, `静态资源缺失 ${asset}`);
    }
    return ['title', 'description'].map(name => body.match(new RegExp(`property="og:${name}" content="([^"]+)"`))[1]);
  }));
  assert.equal(new Set(responses.map(([title]) => title)).size, 3);
  assert.equal(new Set(responses.map(([, description]) => description)).size, 3);
  assert.match(responses[0][0], /武汉.*湖北.*中考/);
  assert.match(responses[1][0], /高中九科/);
  assert.match(responses[2][0], /艺考文化课/);
});

test('Host 分发跳过主站、API、POST 和错误域名，并保留 HEAD 语义', async () => {
  for (const [url, method] of [
    ['https://mrxu.uk/', 'GET'], ['https://junior.mrxu.uk/api/public/enrollment/catalog', 'GET'],
    ['https://art.mrxu.uk/teacher', 'GET'], ['https://art.mrxu.uk/', 'POST'], ['https://junior.other.test/', 'GET']
  ]) assert.equal(await serveEnrollmentPage(new Request(url, { method }), env), null);
  const head = await serveEnrollmentPage(new Request('https://senior.mrxu.uk/index.html', { method: 'HEAD' }), env);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

test('DeepTutor 可在主站同源打开艺考完整试卷诊断', async () => {
  const request = new Request('https://mrxu.uk/exam-photo-diagnosis?track=art&subject=math');
  const response = await serveEnrollmentPage(request, env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('X-Frame-Options'), 'SAMEORIGIN');
  assert.match(await response.text(), /data-enrollment-track="art" data-enrollment-view="diagnosis"/);
  assert.equal(await serveEnrollmentPage(new Request('https://art.mrxu.uk/exam-photo-diagnosis'), env), null);
});

test('报名弹窗沿用折页微信码，与三张独立网站码分开', () => {
  const personal = read('public/shared/assets/wechat-contact-qr.png');
  assert.deepEqual(personal, read('brochure/wechat-qr.png'));
  const siteQrCodes = ['junior', 'senior', 'art'].map(track => read(`public/assets/enrollment-qrs/${track}.png`));
  assert.equal(new Set(siteQrCodes.map(png => png.toString('base64'))).size, 3);
  for (const png of siteQrCodes) {
    assert.equal(png.readUInt32BE(16), 1320);
    assert.equal(png.readUInt32BE(20), 1320);
    assert.notDeepEqual(png, personal);
  }
  assert.match(read('public/shared/conversion-modals.js').toString('utf8'), /18986280310[\s\S]*百步亭现代城一区商铺/);
});

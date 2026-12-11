import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serveArtEnrollment, serveEnrollmentPage } from '../src/enrollment-page.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const html = read('public/enrollment/index.html').toString('utf8');
const env = { ASSETS: { fetch(request) {
  assert.equal(new URL(request.url).pathname, '/public/enrollment/');
  return new Response(html, { headers: { 'Content-Type': 'text/html' } });
} } };

test('招生域名由 Host 固定学段，返回服务端生成的分享标题与描述', async () => {
  const responses = await Promise.all(['junior', 'senior'].map(async track => {
    const response = await serveEnrollmentPage(new Request(`https://${track}.mrxu.uk/?track=another`), env);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const body = await response.text();
    assert.equal(response.headers.get('cache-control'), 'no-store, no-cache, must-revalidate');
    assert.ok(body.includes(`data-enrollment-track="${track}"`));
    assert.ok(body.includes('data-open-quick-assessment'));
    assert.ok(body.includes(`property="og:url" content="https://${track}.mrxu.uk/"`));
    assert.doesNotMatch(body, /enrollment-share/);
    for (const [, asset] of body.matchAll(/(?:href|src)="\/(public\/[^"?]+)"/g)) {
      assert.ok(read(asset).length, `静态资源缺失 ${asset}`);
    }
    return ['title', 'description'].map(name => body.match(new RegExp(`property="og:${name}" content="([^"]+)"`))[1]);
  }));
  assert.equal(new Set(responses.map(([title]) => title)).size, 2);
  assert.equal(new Set(responses.map(([, description]) => description)).size, 2);
  assert.match(responses[0][0], /武汉.*湖北.*中考/);
  assert.match(responses[1][0], /高中九科/);
});

test('艺考域首页仅展示招生内容，其余功能路径保留路径和查询跳转主站', async () => {
  const admissions = read('public/art-admissions.html').toString('utf8');
  const assets = { ASSETS: { fetch: async request => {
    const path = new URL(request.url).pathname;
    assert.ok(['/public/art-admissions', '/public/shared/assets/wechat-contact-qr.png'].includes(path));
    return new Response(request.method === 'HEAD' ? null : admissions);
  } } };
  const home = await serveArtEnrollment(new Request('https://art.mrxu.uk/admissions'), assets);
  assert.equal(home.status, 200);
  const body = await home.text();
  assert.match(body, /艺考文化课[\s\S]*全脱产冲刺/);
  assert.match(body, /350[\s\S]*520/);
  assert.match(body, /周二至周日训练，周一复盘/);
  assert.match(body, /href="https:\/\/mrxu\.uk\/login\?track=art"/);
  assert.match(body, /\/public\/js\/art-referral\.js/);
  assert.match(body, /data-diagnose/);
  assert.match(body, /data-lead/);
  assert.doesNotMatch(body, /art100dEnrollment|v2Art1|\/frontend\/main\.js/);
  const head = await serveArtEnrollment(new Request('https://art.mrxu.uk/admissions', { method: 'HEAD' }), assets);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal((await serveArtEnrollment(new Request('https://art.mrxu.uk/public/shared/assets/wechat-contact-qr.png'), assets)).status, 200);
  for (const path of ['/login?track=art', '/student?task=art-120d', '/api/v1/art-100d/calendar',
    '/api/v1/art-120d/day?day=1', '/frontend/main.js', '/public/enrollment/', '/?mode=register', '//example.org/']) {
    const response = await serveArtEnrollment(new Request('https://art.mrxu.uk' + path), assets);
    assert.equal(response.status, 302, path);
    assert.equal(response.headers.get('Location'), 'https://mrxu.uk' + path, path);
  }
  assert.equal(await serveArtEnrollment(new Request('https://mrxu.uk/login?track=art'), assets), null);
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

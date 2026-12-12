// Run from the project root with Playwright and Chromium available.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

const project = path.resolve(__dirname, '..');
const root = '/api/admin/senior-math-jingjiang';
const launchOptions = { executablePath: process.env.ENROLLMENT_CHROMIUM_PATH };
const fixtureDocument = { id: 'd1', title: '第1讲  集合（教师版）.docx', chapter: '必修一', questionCount: 1 };
const example = { id: 'q1', documentId: 'd1', ordinal: 1, type: 'single_choice',
  stem: [{type:'text',text:'求下式：'}, {type:'latex',latex:'\\frac{\\sqrt{4}}{2}'},
    {type:'image',url:root+'/assets/a?runId=r',alt:'原题示意图'},
    {type:'table', rows:[
      [{colspan:2,vmerge:'restart',runs:[{type:'text',text:'纵向合并标题'}]}, {runs:[{type:'latex',latex:'x^2'}]}],
      [{colspan:2,vmerge:'continue',runs:[]}, {runs:[{type:'image',url:root+'/assets/a?runId=r',alt:'表格内原图'}]}],
      [{colspan:3,runs:[{type:'text',text:'横向合并说明'}]}]
    ]}],
  options: [{label:'A',runs:[{type:'text',text:'2'}]}, {label:'B',runs:[{type:'latex',latex:'1'}]}]
};
const calls = [];
const progress = { attemptCount: 0, correctCount: 0, wrongCount: 0, lastCorrect: null };

const script = `
  window.MingshiV2Modules={};
  window.MingshiV2Store={getState:()=>({})};
  window.WYJMotion={};
  const identity = new URLSearchParams(window.location.search).get('fixture') || 'admin';
  const role = ['admin','stale'].includes(identity) ? 'admin' : 'student';
  window.MingshiV2Api={
    isLoggedIn:()=>identity!=='guest',getRole:()=>role,getSessionAuth:()=>({role,accountId:identity,trial:identity==='trial'}),
    getAccessCode:()=>identity==='admin'?'verified-code':'unauthorised',
    async requestJson(url,opts={}){
      const response=await fetch(url,{method:opts.method||'GET',signal:opts.signal,headers:{'Content-Type':'application/json','X-Paper-Access-Code':this.getAccessCode()},body:opts.body?JSON.stringify(opts.body):undefined});
      if (!response.ok) throw Object.assign(new Error('request denied'),{status:response.status});
      return response.json();
    }
  };
  addEventListener('load',()=>MingshiV2Modules.ModuleAdmin.render(document.querySelector('main'),{}));`;
const send = (out, json, status = 200) => out.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(json));

async function handler(req, out) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/admin') {
    out.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end('<!doctype html><main data-active-module="admin"></main><script>' + script + '</script><script src="/frontend/modules/module-admin.js"></script>');
  } else if (url.pathname.startsWith(root + '/')) {
    calls.push({ pathname: url.pathname, view: url.searchParams.get('view'), allowed: req.headers['x-paper-access-code'] === 'verified-code' });
    if (req.headers['x-paper-access-code'] !== 'verified-code') return send(out, {error:'forbidden'}, 403);
    if (url.pathname.endsWith('/access')) return send(out, {ok:true,role:'admin'});
    if (url.pathname.endsWith('/documents')) return send(out, {documents:[fixtureDocument],runId:'r'});
    if (url.pathname.endsWith('/questions') || url.pathname.endsWith('/progress')) {
      const questions = url.pathname.endsWith('/questions') || progress.lastCorrect === false ? [{ ...example, progress }] : [];
      return send(out, {questions, total:questions.length});
    }
    if (url.pathname.endsWith('/question')) {
      const teacher = url.searchParams.get('view') === 'teacher';
      const explanation = ['关联公式与核心知识点','破题思维引导','零基础分步推导','易错点与避坑提醒']
        .map(title=>({title,runs:[{type:'text',text:'仅老师版示例'}]}));
      return send(out, {question:{...example,progress,...(teacher ? {answer:'B',explanation} : {})}});
    }
    if (url.pathname.endsWith('/submit')) {
      let body = '';
      for await (const chunk of req) body += chunk;
      const data = JSON.parse(body);
      assert.equal(data.id,'q1');
      assert.equal(data.runId,'r');
      assert.match(data.submissionId,/^jingjiang_/);
      const correct = data.answer === 'B';
      progress.attemptCount++;
      progress.correctCount += Number(correct);
      progress.wrongCount += Number(!correct);
      progress.lastCorrect = correct;
      return send(out, {correct,progress});
    }
    if (url.pathname.endsWith('/assets/a')) {
      out.writeHead(200, { 'Content-Type': 'image/png' }).end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW7sAAAAASUVORK5CYII=', 'base64'));
      return;
    }
    return send(out, {}, 404);
  } else if (url.pathname.startsWith('/api/')) send(out, {});
  else if (/^\/(frontend|public)\/[a-zA-Z0-9_./-]+$/.test(url.pathname)) {
    const filename = path.resolve(project, `.${url.pathname}`);
    if (!filename.startsWith(path.resolve(project) + path.sep)) return send(out, {}, 404);
    const type = { '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2' }[path.extname(filename)];
    try {
      const buffer = await fs.readFile(filename);
      out.writeHead(200, { 'Content-Type': type || 'text/plain' }).end(buffer);
    } catch { out.writeHead(404).end(); }
  } else out.writeHead(404).end();
}

async function main() {
  const server = http.createServer((req, out) => void handler(req, out).catch(error => { console.error(error); out.writeHead(500).end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(launchOptions);
  try {
    for (const fixture of ['guest','student','trial','stale']) {
      const p = await browser.newPage();
      await p.goto(url + `/admin?fixture=${fixture}`);
      if (fixture === 'stale') await p.waitForFunction(() => document.querySelector('[data-admin-reload]:not([disabled])'));
      assert.equal(await p.getByText('高中数学精品 · 内容预览', {exact:true}).count(), 0);
      await p.goto(url + `/admin?fixture=${fixture}&jingjiang=1`);
      if (fixture === 'stale') await p.getByRole('alert').filter({hasText:'管理员权限暂不可用'}).waitFor();
      assert.equal(await p.getByRole('heading', {name:'高中数学精品 · 内容预览',exact:true}).count(), 0);
      await p.close();
    }

    const admin = await browser.newPage({ viewport:{width:1360,height:920} });
    const errors = [];
    admin.on('pageerror', error=>errors.push(error.message));
    await admin.route('**/katex.min.css', route => route.abort(), { times:1 });
    await admin.route('**/assets/a?**', route => route.fulfill({ status:403, body:'' }), { times:1 });
    await admin.goto(url + '/admin');
    await admin.getByRole('button', {name:'高中数学精品 · 内容预览'}).click();
    await admin.waitForURL('**/admin?jingjiang=1#/admin');
    await admin.getByRole('heading', {name:'高中数学精品 · 内容预览', exact:true}).waitFor();
    await admin.getByRole('button', {name:'学生版',exact:true,pressed:true}).waitFor();
    assert.equal(await admin.getByText('参考答案').count(), 0);
    assert.equal(calls.some(call=>call.view === 'teacher'), false);
    const chosen = admin.locator('input[name="answer"][value="A"]');
    await chosen.check();
    await admin.getByText('请核对登录及权限', {exact:true}).waitFor();
    await admin.getByRole('button', {name:'重新加载原图'}).click();
    await admin.getByRole('button', {name:'公式暂以原文显示，重新加载公式'}).click();
    assert.ok(await chosen.isChecked());
    await admin.locator('.jm-stem .katex').first().waitFor();
    await admin.waitForFunction(() => document.querySelector('.jm-stem img')?.complete && document.querySelector('.jm-stem img')?.naturalWidth > 0);
    await admin.getByRole('table').locator('td[rowspan="2"][colspan="2"]').filter({hasText:'纵向合并标题'}).waitFor();
    await admin.getByRole('table').locator('td[colspan="3"]').filter({hasText:'横向合并说明'}).waitFor();
    await admin.getByRole('table').locator('.katex').waitFor();
    await admin.waitForFunction(() => document.querySelector('table img[alt="表格内原图"]')?.naturalWidth > 0);
    await admin.locator('input[name="answer"][value="A"]').check();
    await admin.getByRole('button',{name:'提交作答'}).click();
    await admin.getByText('作答有误，已同步到云端并记为错题。').waitFor();
    assert.equal(await admin.getByText('参考答案').count(), 0);

    const phone = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    await phone.goto(url + '/admin?jingjiang=1');
    await phone.getByRole('button',{name:'我的错题',exact:true}).click();
    await phone.locator('.jm-number.jm-wrong').waitFor();
    await phone.getByRole('button',{name:'老师版（零基础精讲）'}).click();
    await phone.getByRole('heading',{name:'零基础分步推导'}).waitFor();
    assert.equal(await phone.locator('.jm-teacher-section').count(),4);
    await phone.getByRole('button',{name:'学生版',exact:true}).click();
    await phone.locator('input[name="answer"][value="B"]').check();
    await phone.getByRole('button',{name:'提交作答'}).click();
    await phone.getByText('作答正确，已同步到云端。').waitFor();
    assert.equal(await phone.getByText('参考答案').count(),0);
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(progress.attemptCount,2);
    assert.equal(progress.wrongCount,1);
    assert.equal(progress.correctCount,1);
    assert.equal(calls.filter(call=>call.view === 'teacher').length,1);
    assert.ok(calls.filter(call=>!call.allowed).every(call=>call.pathname.endsWith('/access')));
    assert.deepEqual(errors,[]);
    await phone.getByRole('button',{name:'返回教务工作台'}).click();
    await phone.getByRole('button',{name:'高中数学精品 · 内容预览'}).waitFor();
    console.log('PASS admin entrance denied for guest/student/trial/stale; desktop and mobile student/teacher modes; local KaTeX/image; wrong-state read and corrected; back to admin');
  } finally {
    await browser.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
}

main().catch(error=>{ console.error(error); process.exitCode = 1; });

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { validPassword } from '../public/shared/password-policy.mjs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');

test('P1-27 独立诊断保留一个常驻入口，嵌入页不创建额外返回链接', () => {
  const js = read('public/enrollment/enrollment.js');
  assert.match(js, /diagnosis-return'\).hidden = window.top !== window.self/);
  assert.match(js, /actions\.prepend\(upload\)[\s\S]{0,100}button-secondary', 'button-primary/);
  assert.doesNotMatch(js, /back\.target = '_top'/);
  assert.match(read('public/enrollment/enrollment.css'), /diagnosis-return:not\(\[hidden\]\).*sticky/);
});

test('P1-28 招生五题与规划定级测验分开统计', () => {
  for (const name of ['public/site-home.html','public/js/wyj-home.js']) {
    assert.match(read(name), /exam-photo-diagnosis\?quick=1.*3 分钟五题摸底/);
  }
  for (const name of ['frontend/modules/module2-planner.js','frontend/modules/module-quick-test.js']) {
    const source = read(name);
    assert.match(source, /规划定级测验/);
    assert.doesNotMatch(source, /recordQuickCompletion|quick-complete/);
  }
  assert.match(read('src/enrollment-quick-assessment.mjs'), /QUESTION_COUNT = 5/);
  assert.match(read('src/enrollment-quick-assessment.mjs'), /await prepareAssessmentFunnelTouch/);
});

test('P1-34 三个业务入口都使用有截止时间的请求，均已挂载公共脚本', () => {
  for (const [page, script] of [
    ['public/art-guest-trial.html', 'public/js/art-guest-trial.js'],
    ['public/enrollment/index.html', 'public/enrollment/quick-assessment.js'],
    ['public/parent-learning.html', 'frontend/components/parent-study-report.js']
  ]) {
    assert.match(read(script), /MrxuRequest\.fetchJson/);
    assert.match(read(page), /public\/shared\/request-deadline.js/);
  }
});

test('P1-36 安装提示随页面排版，关闭后不重复展示', () => {
  assert.match(read('public/styles/pwa.css'), /\.pwa-install\s*\{\s*position: static/);
  assert.match(read('public/shared/pwa.js'), /setItem\('mrxu-pwa-install-dismissed'/);
});

test('P1-42 派单结果与反馈统一以服务端交付状态为准', () => {
  const panel = read('frontend/modules/module-acceptance.js');
  assert.match(panel, /statusLabel\(localUi.lastOutcome.deliveryStatus\)/);
  assert.match(panel, /res.deliveryStatus === 'effective_delivery' \? 'success' : 'warn'/);
  assert.doesNotMatch(panel, /overallAccuracy\s*>=/);
});

test('P2-02 主站和学生导航统一产品名，局部题库目录标明预览', () => {
  for (const path of ['public/site-home.html','frontend/components/top-nav.js']) {
    const body = read(path);
    for (const title of ['题库','知识库','艺考课程手册']) assert.ok(body.includes(title), title);
    assert.doesNotMatch(body, /看题库|>课程手册</);
  }
  assert.match(read('public/enrollment/index.html'), /href="#question-bank">题库预览/);
});

test('P2-05 注册校验共用密码规则，提前说明选科与多字节限制', () => {
  assert.equal(validPassword('a1234567'), true);
  for (const bad of ['a123456','12345678','abcdefgh','a1'+'汉'.repeat(85),'a1'+'a'.repeat(127)]) {
    assert.equal(validPassword(bad), false);
  }
  for (const page of ['index.html','public/art-guest-trial.html']) assert.match(read(page), /shared\/password-policy\.mjs/);
  assert.equal(read('index.html').match(/最多 256 字节/g).length, 2);
  assert.match(read('public/js/art-guest-trial.js'), /最多 256 字节/);
  assert.match(read('frontend/main.js'), /artNote.hidden = stage !== 'art'/);
});

test('P2-09 渠道与线索表可聚焦，手机提示横滚并固定首列', () => {
  const script = read('frontend/modules/module-admin-referrals.js');
  assert.equal(script.match(/referral-table-wrap" role="region" tabindex="0"/g).length, 2);
  const css = read('frontend/styles/staff-console.css');
  assert.match(css, /referral-table-wrap::before\s*\{\s*content: .左右滑动表格/);
  assert.match(css, /referral-table tr > th:first-child\s*\{\s*position: sticky/);
});

test('P2-10 备份与复习队列分别仅分发一次', () => {
  const worker = read('paper-worker.mjs');
  for (const name of ['handleR2BackupApi','handleStudentReviewQueue']) {
    assert.equal(worker.split('return ' + name + '(').length, 2);
  }
});

test('P2-11 原型保留在非发布目录，正式页面不加载旧脚本', () => {
  for (const path of ['app.js','art-sprint-ui.js','xiaodeng-preview.html','frontend/modules/module-membership.js']) {
    assert.equal(existsSync(file(path)), false);
    assert.ok(existsSync(file('tests/prototype-archive/' + path.split('/').at(-1))));
    assert.ok(!read('index.html').includes('"/' + path));
  }
  assert.match(read('.assetsignore'), /^tests\/\r?$/m);
});

test('P2-13、14 管理讲义登录后恢复原意图并保留访问码选项', () => {
  const app = read('frontend/main.js');
  assert.match(app, /location.pathname === '\/login' && new URLSearchParams\(location.search\).get\('role'\) === 'admin'/);
  assert.match(app, /return '\/admin\?jingjiang=1#\/admin'/);
});

test('P2-15 归档会员界面不能覆盖当前模块', () => {
  assert.doesNotMatch(read('tests/prototype-archive/module-membership.js'), /\.ModuleMember\s*=/);
  assert.match(read('frontend/modules/module-member.js'), /\.ModuleMember\s*=/);
});

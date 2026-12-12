import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { renderParentSharePage } from '../src/parent-share-page.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

function checkBalancedCss(css, label) {
  let depth = 0;
  let inComment = false;
  let quote = '';
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    const next = css[i + 1];
    if (inComment) {
      if (ch === '*' && next === '/') {
        inComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '*') { inComment = true; i++; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      assert.ok(depth >= 0, `${label}: unexpected closing brace at index ${i}`);
    }
  }
  assert.equal(inComment, false, `${label}: unterminated CSS comment`);
  assert.equal(quote, '', `${label}: unterminated CSS string`);
  assert.equal(depth, 0, `${label}: unbalanced CSS braces (depth=${depth})`);
}

test('公开首页静态页与动态首页都包含开源共建模块与安全 GitHub 跳转', () => {
  const siteHome = read('public/site-home.html');
  const wyjHome = read('public/js/wyj-home.js');

  for (const [label, source] of [['public/site-home.html', siteHome], ['public/js/wyj-home.js', wyjHome]]) {
    assert.ok(source.includes('开源共建 · 透明可查'), `${label} missing open-source heading`);
    assert.ok(source.includes('https://github.com/wenshu4119-lgtm/math'), `${label} missing repo URL`);
    assert.ok(source.includes('wenshu4119-lgtm/math'), `${label} missing repo path label`);
    assert.match(source, /href="https:\/\/github\.com\/wenshu4119-lgtm\/math"\s+target="_blank"\s+rel="noopener noreferrer"/, `${label} link security attrs`);
  }
});

test('统一合规底栏与弹窗组件 MrxuLegal 完整提供隐私处理、用户协议、公开致谢及 thewyj.uk 双链接', () => {
  const iconsSource = read('frontend/components/site-icons.js');
  const listeners = new Map();
  const sandbox = {
    window: {},
    document: {
      readyState: 'complete',
      addEventListener(type, fn) { listeners.set(type, fn); },
      querySelectorAll: () => []
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(iconsSource, sandbox);

  const { MrxuLegal, MrxuIcons } = sandbox.window;
  assert.ok(MrxuLegal, 'MrxuLegal should be exposed on window');
  assert.ok(MrxuIcons.icon('git-branch', 16).includes('<svg'), 'git-branch icon must render');
  assert.ok(MrxuIcons.icon('globe', 16).includes('<svg'), 'globe icon must render');

  const footer = MrxuLegal.footerMarkup();
  for (const label of ['隐私处理', '用户协议', '公开致谢']) {
    assert.ok(footer.includes(label), `footer missing ${label}`);
  }
  assert.match(footer, /data-site-legal-doc="privacy"/);
  assert.match(footer, /data-site-legal-doc="terms"/);
  assert.match(footer, /data-site-legal-doc="credits"/);

  for (const key of ['privacy', 'terms', 'credits']) {
    assert.ok(MrxuLegal.docs[key]?.html.length > 100, `doc ${key} should have structured content`);
  }
  const creditsHtml = MrxuLegal.docs.credits.html;
  assert.ok(creditsHtml.includes('thewyj.uk'));
  assert.match(creditsHtml, /href="https:\/\/thewyj\.uk"\s+target="_blank"\s+rel="noopener noreferrer"/);
  assert.match(creditsHtml, /href="https:\/\/github\.com\/WYJ0904\/thewyj\.uk"\s+target="_blank"\s+rel="noopener noreferrer"/);

  const forbiddenParentReportText = /会员套餐|立即开通|档案与签字|生成战报卡片|复制摘要/u;
  const allText = footer + Object.values(MrxuLegal.docs).map(d => `${d.badge} ${d.title} ${d.subtitle} ${d.html}`).join('\n');
  assert.doesNotMatch(allText, forbiddenParentReportText);
  assert.doesNotMatch(allText, /兼职|许老师|高中全日制|初中知识补充/u);
});

test('学生端与家长端入口均接入合规底栏，且只读分享页保持严格 CSP 与零内联事件', async () => {
  assert.ok(read('index.html').includes('id="v2WorkspaceLegalFooter"'));
  assert.ok(read('frontend/main.js').includes('v2WorkspaceLegalFooter'));
  assert.ok(read('frontend/components/student-today.js').includes('MrxuLegal?.footerMarkup'));
  assert.ok(read('public/parent-learning.html').includes('id="parentLearningFooter"'));
  assert.ok(read('frontend/components/parent-study-report.js').includes('MrxuLegal?.footerMarkup'));
  assert.ok(read('frontend/modules/module-parent-portal.js').includes('MrxuLegal?.footerMarkup'));

  const res = renderParentSharePage('GET', {});
  const csp = res.headers.get('Content-Security-Policy') || '';
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'nonce-[a-f0-9]+'/);
  assert.match(csp, /style-src 'nonce-[a-f0-9]+'/);

  const html = await res.text();
  assert.equal((html.match(/<script\b/g) || []).length, 1, 'share page must have exactly one nonced script');
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, 'share page must not contain inline event handlers');
  for (const label of ['隐私处理', '用户协议', '公开致谢', 'https://thewyj.uk', 'https://github.com/WYJ0904/thewyj.uk']) {
    assert.ok(html.includes(label), `share page missing ${label}`);
  }
  const styleMatch = html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/);
  assert.ok(styleMatch, 'share page style tag missing');
  checkBalancedCss(styleMatch[1], 'src/parent-share-page.mjs <style>');
});

test('所有修改的 CSS 样式文件括号与引号语法校验通过', () => {
  for (const file of [
    'frontend/styles/site-design.css',
    'public/styles/portal-home.css',
    'public/styles/wyj-home.css',
    'frontend/styles/parent-study-report.css'
  ]) {
    checkBalancedCss(read(file), file);
  }
});

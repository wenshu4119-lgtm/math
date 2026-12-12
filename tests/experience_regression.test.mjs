import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('只有当前做题弹层响应快捷键，并保留输入框、快捷组合键与下层弹窗行为', () => {
  const handlers = new Map();
  const document = { addEventListener: (type, handler) => handlers.set(type, handler) };
  const window = { matchMedia: () => ({ matches: true }) };
  runInNewContext(source('public/js/drill-shortcuts.js'), { document, window });

  const dialog = {};
  const calls = [];
  const makeCard = index => ({
    isConnected: true,
    closest: selector => selector === 'dialog' ? dialog : selector === '.card' ? cards[index] : null,
    querySelector: selector => selector.includes('="A"') ? {
      matches: value => value === ':enabled', click: () => calls.push(`choice-${index}`)
    } : null,
    focus: () => calls.push(`focus-${index}`),
    scrollIntoView: () => calls.push(`scroll-${index}`),
    toggleAttribute() {}
  });
  const cards = [makeCard(0), makeCard(1)];
  const root = { closest: () => dialog, querySelectorAll: () => cards };
  window.MingshiDrillShortcuts.mount(root, {
    cards: '.card',
    submit(card) { calls.push('submit-' + cards.indexOf(card)); return true; },
    explain(card) { calls.push('explain-' + cards.indexOf(card)); return true; },
    next() { calls.push('next-related'); return true; }
  });
  const key = (value, target = cards[0], options = {}) => {
    let stopped = false;
    handlers.get('keydown')({ key: value, target, preventDefault() { stopped = true; }, ...options });
    return stopped;
  };

  assert.equal(key('1'), true);
  assert.equal(key('Enter'), true);
  assert.equal(key(' '), true);
  assert.equal(key('ArrowRight'), true);
  assert.equal(key('a', cards[1]), true);
  assert.equal(key('ArrowRight', cards[1]), true);
  assert.equal(key('a', cards[1], { ctrlKey: true }), false);
  assert.equal(key('Enter', { closest: selector => selector.includes('textarea') ? {} : dialog }), false);
  assert.equal(key('a', { closest: selector => selector === 'dialog' ? {} : null }), false);
  assert.deepEqual(calls, ['choice-0', 'submit-0', 'explain-0', 'focus-1', 'scroll-1', 'choice-1', 'next-related']);
});

test('公开页面共享教研更新与教材来源徽章，原样展示已核对的教材页码', () => {
  const makeNode = tag => ({ tag, children: [], append(...children) { this.children.push(...children); } });
  const updates = makeNode('section');
  const window = {};
  const document = { createElement: makeNode, querySelectorAll: () => [updates] };
  runInNewContext(source('public/shared/research-updates.js'), { document, window });
  assert.deepEqual(updates.children[0].children.map(item => item.children[0].textContent), [
    '14,969 道同源母题', '2,665+ 幅 SVG 过程图', '2,020 张秒懂知识卡', '免登录拍卷四色诊断'
  ]);
  const host = makeNode('div');
  window.MingshiTextbookSource.append(host, ['人教版 · 九年级上册 P42', '人教版 · 九年级上册 P42', '', null]);
  assert.equal(host.children.length, 1);
  assert.equal(host.children[0].className, 'textbook-source-badge');
  assert.equal(host.children[0].textContent, '人教版 · 九年级上册 P42');
  for (const path of ['index.html', 'public/enrollment/index.html']) {
    assert.match(source(path), /data-research-updates/);
    assert.match(source(path), /\/public\/shared\/research-updates\.js/);
  }
});

test('公开交付页面和前台模块遵守称呼及学段用语', () => {
  function deployedText(directory) {
    return readdirSync(new URL('../' + directory + '/', import.meta.url), { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile() && /\.(?:html|m?js|css|json)$/iu.test(entry.name))
      .map(entry => `${entry.parentPath}/${entry.name}`)
      .filter(path => !path.endsWith('.min.js'));
  }
  const forbiddenWording = /兼职|许老师|高中全日制|初中知识补充/iu;
  for (const path of ['index.html','tests/prototype-archive/app.js', 'src/enrollment-page.mjs']) assert.doesNotMatch(source(path), forbiddenWording, path);
  for (const path of ['public', 'frontend', 'brochure'].flatMap(deployedText)) {
    const isArtConsultation = /[\\/](?:art-admissions\.html|art-guest-trial\.html|art-referral\.js)$/u.test(path);
    const wording = isArtConsultation ? /兼职|高中全日制|初中知识补充/iu : forbiddenWording;
    let content = readFileSync(path, 'utf8');
    if (/[\\/]site-home\.html$/u.test(path)) {
      content = content.replaceAll('许老师，18986280310（微信同号）', '');
    }
    if (/[\\/]trial-access\.js$/u.test(path)) {
      for (const contactLabel of ['许老师，${phone}（微信同号）', '复制许老师联系方式', '已复制许老师的联系方式。', '许老师的手机号码']) {
        content = content.replaceAll(contactLabel, '');
      }
    }
    assert.doesNotMatch(content, wording, path);
  }
});

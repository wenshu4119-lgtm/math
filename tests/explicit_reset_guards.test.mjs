import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../frontend/components/site-icons.js', import.meta.url), 'utf8');

function dialogFixture(decisions) {
  const messages = [];
  const window = { confirm(text) {
    messages.push(text);
    assert.ok(decisions.length, 'Unexpected confirmation prompt');
    return decisions.shift();
  } };
  const document = { readyState: 'loading', createElement: () => ({}), addEventListener() {} };
  runInNewContext(source, { window, document });
  return { messages, request: window.MrxuDialogs.confirmReset };
}

for (const operation of ['lights', 'knowledge', 'example', 'plan']) {
  test('只读标记不能跳过用户明示的清空或重置 · ' + operation, async () => {
    for (const answers of [[false], [true, false], [true, true]]) {
      const { messages, request } = dialogFixture([...answers]);
      const control = { isConnected: true, disabled: false };
      assert.equal(await request(control, operation, { viewOnly: true }), answers.length === 2 && answers[1]);
      assert.equal(messages.length, answers.length);
      control.disabled = true;
      assert.equal(await request(control, operation, { viewOnly: true }), false);
      assert.equal(messages.length, answers.length);
    }
  });
  test('显式重置只有两次确认都通过后才生效 · ' + operation, async () => {
    for (const answers of [[false], [true, false], [true, true]]) {
      const { messages, request } = dialogFixture([...answers]);
      const allowed = await request({ isConnected: true, disabled: false }, operation);
      assert.equal(allowed, answers.length === 2 && answers.every(Boolean));
      assert.equal(messages.length, answers.length);
      const details = messages.map(message => message.split('\n').slice(1).join('\n'));
      assert.ok(details[0].length >= 12);
      if (details.length === 2) assert.equal(details[1], details[0]);
    }
  });
}

test('已移除、禁用或未知的重置控件不得执行', async () => {
  const { messages, request } = dialogFixture([]);
  assert.equal(await request({ isConnected: false }, 'plan'), false);
  assert.equal(await request({ isConnected: true, disabled: true }, 'lights'), false);
  assert.equal(await request({ isConnected: true }, 'unknown'), false);
  assert.deepEqual(messages, []);
});

test('清空筛选、重置未提交演示时先确认两次，保留原有操作及影响范围', () => {
  const entries = [
    ['frontend/modules/module1-lights.js', "querySelector('#m1ClearFiltersBtn')", 'lights'],
    ['frontend/modules/module-knowledge.js', "case 'clear':", 'knowledge'],
    ['public/js/wyj-home.js', "querySelector('[data-home-reset]')?.addEventListener", 'example'],
    ['frontend/modules/module2-planner.js', "querySelector('#m2ClearDemoRealBtn')", 'plan'],
    ['frontend/modules/module3-daily.js', "querySelector('#m3ExitDemoBtn')", 'plan'],
    ['frontend/modules/module3-daily.js', "querySelector('#v2ScStartRealBtn')", 'plan']
  ];
  for (const [file, start, type] of entries) {
    const code = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const pos = code.indexOf(start);
    assert.notEqual(pos, -1, start);
    const action = code.slice(pos, pos + 340);
    const requiredAction = {
      lights: /onReset/,
      knowledge: /Object\.assign\(filters,[\s\S]+view\.search\.value = ''/,
      example: /setDemo\(root, false\)/,
      plan: /store\.exitDemoMode\(/
    };
    assert.match(action, requiredAction[type], start);
    assert.ok(action.indexOf('await window.MrxuDialogs.confirmReset(') >= 0, start);
    assert.ok(action.indexOf('await window.MrxuDialogs.confirmReset(') < action.search(requiredAction[type]), start);
  }
});

test('重置入口必须调用两步确认，不能只在弹窗组件中保留保护', () => {
  const entries = [
    ['frontend/modules/module1-lights.js', "querySelector('#m1ClearFiltersBtn')", 'lights'],
    ['frontend/modules/module-knowledge.js', "case 'clear':", 'knowledge'],
    ['public/js/wyj-home.js', "querySelector('[data-home-reset]')?.addEventListener", 'example'],
    ['frontend/modules/module2-planner.js', "querySelector('#m2ClearDemoRealBtn')", 'plan'],
    ['frontend/modules/module3-daily.js', "querySelector('#m3ExitDemoBtn')", 'plan'],
    ['frontend/modules/module3-daily.js', "querySelector('#v2ScStartRealBtn')", 'plan']
  ];
  for (const [file, start, type] of entries) {
    const code = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const pos = code.indexOf(start);
    assert.notEqual(pos, -1, start);
    const action = code.slice(pos, pos + 340);
    assert.match(action, /await window\.MrxuDialogs\.confirmReset\(/, start);
    assert.ok(action.includes(", '" + type + "')"), start);
    assert.doesNotMatch(action, /viewOnly\s*:\s*true/, start);
  }
});

test('已保存笔记、正式闭卷和账号停用入口必须传入双确认标识', () => {
  for (const [file, action] of [
    ['public/shared/content-feedback.js','删除笔记'],
    ['frontend/components/art-quiz.js','放弃作答'],
    ['frontend/modules/module-admin-accounts.js','停用账号']
  ]) {
    const code = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(code.includes("accept: '" + action + "', destructive: true"), action);
  }
});


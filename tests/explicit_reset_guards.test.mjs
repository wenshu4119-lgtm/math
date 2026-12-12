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
  return { messages, dialogs: window.MrxuDialogs, request: window.MrxuDialogs.confirmReset };
}

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const lightEntries = [
  ['frontend/modules/module2-planner.js', "querySelectorAll('[data-qz-undo]')", '.undo?.()'],
  ['frontend/modules/module3-daily.js', "querySelectorAll('[data-m3-hw-undo]')", '.undo?.()'],
  ['frontend/modules/module4-exam.js', "querySelectorAll('[data-m4-hw-undo]')", '.undo?.()']
];
for (const [file, marker, effect] of lightEntries) test('P1-32 单步操作 · ' + marker, () => {
  const code = read(file);
  const pos = code.indexOf(marker);
  const end = code.indexOf(effect, pos);
  assert.ok(pos > 0 && end > pos && end - pos < 380);
  assert.doesNotMatch(code.slice(pos, end), /confirm|MrxuDialogs|\.ask\(|prompt\(|await /i);
});
for (const choices of [[false], [true,false], [true,true]]) {
  test('P1-32 作废激活码可分步取消 · ' + choices.join('/'), async () => {
    const { dialogs, messages } = dialogFixture([...choices]);
    assert.equal(await dialogs.revokeCode('尾号 4321'), choices.every(Boolean));
    assert.equal(messages.length, choices.length);
    messages.forEach(m => assert.match(m, /尾号 4321/));
  });
}
test('P1-32 清理已完成任务保留双确认和并发保护', () => {
  const daily = read('frontend/modules/module3-daily.js');
  assert.match(daily, /m3ClearDoneBtn[\s\S]+?destructive: true[\s\S]+?studentId[\s\S]+?store\.clearDailyCompleted\(\)/);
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


test('靶向卷切科在两步确认、学员与试卷有效性检查之后才清空作答', () => {
  const src = readFileSync(new URL('../frontend/modules/module4-exam.js', import.meta.url), 'utf8');
  const start = src.indexOf("rootEl.querySelector('#m4TargetSubjSelect')?.addEventListener");
  const handler = src.slice(start, src.indexOf("rootEl.querySelector('#m4TargetCountSelect')?.addEventListener", start));
  const cleanup = handler.indexOf('destroyPads()');
  assert.ok(start > 0 && cleanup > 0);
  const guard = handler.slice(0, cleanup);
  assert.match(guard, /await window\.MrxuDialogs\.ask\(/);
  assert.match(guard, /destructive: true/);
  assert.match(guard, /!approved/);
  assert.match(guard, /currentPaper !== localUi\.activePaper/);
  assert.match(guard, /store\.getState\(\)\.studentId !== owner/);
  assert.ok(handler.indexOf('localUi.examAnswers = {}') > cleanup);
});

// Confirmed 2026-12-12: clearing filters or resetting an unsaved demo requires both confirmations. Single-stroke undo stays immediate.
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


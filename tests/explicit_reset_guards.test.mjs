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
  return { messages, dialogs: window.MrxuDialogs };
}

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const lightEntries = [
  ['frontend/modules/module1-lights.js', "querySelector('#m1ClearFiltersBtn')", 'onReset()'],
  ['frontend/modules/module-knowledge.js', "case 'clear':", "view.search.value = ''"],
  ['public/js/wyj-home.js', "querySelector('[data-home-reset]')?.addEventListener", 'setDemo(root, false)'],
  ['frontend/modules/module2-planner.js', "querySelector('#m2ClearDemoRealBtn')", 'store.exitDemoMode('],
  ['frontend/modules/module3-daily.js', "querySelector('#m3ExitDemoBtn')", 'store.exitDemoMode('],
  ['frontend/modules/module3-daily.js', "querySelector('#v2ScStartRealBtn')", 'store.exitDemoMode('],
  ['frontend/modules/module2-planner.js', "querySelectorAll('[data-qz-undo]')", '.undo?.()'],
  ['frontend/modules/module3-daily.js', "querySelectorAll('[data-m3-hw-undo]')", '.undo?.()'],
  ['frontend/modules/module4-exam.js', "querySelectorAll('[data-m4-hw-undo]')", '.undo?.()']
];
for (const [file, marker, effect] of lightEntries) test('P1-32 单步操作 · ' + marker, () => {
  const code = read(file);
  assert.doesNotMatch(source, /confirmReset|data-confirm-reset/);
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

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

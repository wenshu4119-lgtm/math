// 2026-12-12 验收决定：用户明确要求清空筛选与重置未提交演示也做双确认。
// 早期单步验收记录仅继续适用于单笔撤销。对实际事件处理器逐项验证，避免只测试弹窗组件。
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const cases = [
  ['frontend/modules/module1-lights.js', "querySelector('#m1ClearFiltersBtn')", 'lights'],
  ['frontend/modules/module-knowledge.js', "case 'clear':", 'knowledge'],
  ['public/js/wyj-home.js', "querySelector('[data-home-reset]')?.addEventListener", 'example'],
  ['frontend/modules/module2-planner.js', "querySelector('#m2ClearDemoRealBtn')", 'plan'],
  ['frontend/modules/module3-daily.js', "querySelector('#m3ExitDemoBtn')", 'plan'],
  ['frontend/modules/module3-daily.js', "querySelector('#v2ScStartRealBtn')", 'plan']
];
test('用户确认的六个筛选与演示重置入口均须通过两层确认，任一层取消不执行', async () => {
  for (const [file, selector, scope] of cases) {
    const text = source(file);
    const start = text.indexOf(selector);
    assert.ok(start >= 0, selector);
    const block = text.slice(start).split(/\n\s*\}\);|\n\s*case '/)[0];
    const action = block.slice(block.indexOf('\n') + 1);
    assert.ok(action.includes("confirmReset(") && action.includes("'" + scope + "'"), selector);
    for (const choices of [[false],[true,false],[true,true]]) {
      const outcomes = [...choices];
      const window = {confirm(){assert.ok(outcomes.length);return outcomes.shift();}};
      const document = {readyState:'loading',createElement(){return {};},addEventListener(){}};
      vm.runInNewContext(source('frontend/components/site-icons.js'), {window, document});
      const control = {isConnected:true, disabled:false};
      const filters = {q:'保留搜索词'};
      const view = {search:{value:filters.q,focus(){}}};
      let calls=0;
      const changed = () => {calls++;};
      await vm.runInNewContext('(async () => {\n'+action+'\n})()', {
        window, event:{currentTarget:control}, trigger:control, filters, view,
        onReset:changed, setFilter:changed, setDemo:changed, root:{}, active:()=>true,
        store:{isDemoMode:()=>true,exitDemoMode:changed}
      });
      assert.equal(outcomes.length,0,selector);
      assert.equal(calls,choices.every(Boolean)?1:0,selector);
      if(scope==='knowledge'&&!choices.every(Boolean))assert.equal(view.search.value,'保留搜索词');
    }
  }
});

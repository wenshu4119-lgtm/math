// Explicitly guard draft-level reset controls before their existing handlers run.
// Cloud operations use their own resource-specific confirmation and validation.
(() => {
  'use strict';
  const rules = [
    ['[data-qz-clear], [data-m3-hw-clear], [data-m4-hw-clear], [data-study-clear], [data-acc-clear], [data-qb-action="erase"], #v2ScHwClearBtn, #v2ScTryWriteBtn',
      '清空本题手写内容', '当前手写区的全部笔画会被清除，其他题目不受影响，清空后不能撤销。'],
    ['[data-matrix-reset]', '重置整张答题卡', '当前答题卡会恢复为未核对，已标出的错题将取消勾选。已提交的成绩保持不变。'],
    ['[data-enrolled-toggle="none"], [data-member-subject-none]', '清空已选学科', '只清空当前表单中的学科选择，已保存的授权不受影响。'],
    ['[data-confirm-reset="demo-lamps"]', '重置学情演示', '本次演示中的答题和目标分选择将恢复初始状态，不影响正式学习记录。'],
    ['[data-confirm-reset="demo-plan"]', '清空演示规划', '演示计划、演示灯盘和相关任务将被移除，随后需要重新定级。'],
    ['[data-qb-action="clear-selection"]', '清空选题', '本次勾选的题目将全部取消选择，题库原题和学习记录不受影响。'],
    ['[data-confirm-reset="filters"]', '重置当前筛选', '将取消当前页面的筛选与搜索条件，保留学习记录。']
  ];
  const allowed = new WeakSet();
  document.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || !button.closest('#v2AppShell, .wyj-home, dialog[open], .v2-modal, .qb-hub, .kb-hub') || button.disabled || allowed.has(button) || event.defaultPrevented) return;
    if (!button.matches('[data-confirm-reset], [data-matrix-reset], [data-qz-clear], [data-m3-hw-clear], [data-m4-hw-clear], [data-study-clear], [data-acc-clear], [data-qb-action="erase"], #v2ScHwClearBtn, #v2ScTryWriteBtn')) return;
    const rule = rules.find(([selector]) => button.matches(selector));
    if (!rule) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const [selector, accept, detail] = rule;
    const key = JSON.stringify(button.dataset);
    const ok = window.MrxuDialogs ? await window.MrxuDialogs.ask({ title: accept + '？', detail, accept, destructive: true })
      : window.confirm(accept + '？\n' + detail) && window.confirm('最终确认 · ' + accept + '？\n' + detail);
    if (!ok || !button.isConnected || button.disabled || !button.matches(selector) || JSON.stringify(button.dataset) !== key) return;
    allowed.add(button);
    try { button.click(); } finally { allowed.delete(button); }
  }, true);
})();

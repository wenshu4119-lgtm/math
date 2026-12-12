(() => {
  'use strict';
  const legend = '报名授权科目（支持自由多选，按学生实际报名勾选）';
  const labels = { cn:'语文',math:'数学',en:'英语（笔试）',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治' };
  const options = {
    junior: ['cn','math','en','phys','chem','politics','hist'],
    senior: Object.keys(labels), art: ['cn','math','en','hist','geo','politics']
  };
  const listeners = new WeakSet();
  function choices(band, selected = []) {
    return (options[band] || options.senior).map(key => `<label><input type="checkbox" name="allowed_subjects" value="${key}"` +
      `${selected.includes(key) ? ' checked' : ''}> ${band === 'junior' && key === 'politics' ? '道法' : labels[key]}</label>`).join('');
  }
  function markup(band, selected = [], attributes = '') {
    return `<fieldset class="admin-enrolled-subjects" data-enrolled-picker ${attributes}><legend>${legend}</legend>
      <div class="admin-enrolled-options" data-enrolled-options>${choices(band, selected)}</div>
      <div class="scene-actions"><button type="button" class="v2-btn v2-btn-sm" data-enrolled-toggle="all">全选当前学段</button>
      <button type="button" class="v2-btn v2-btn-sm" data-confirm-reset data-enrolled-toggle="none">清空</button></div></fieldset>`;
  }
  function bind(root) {
    if (!root || listeners.has(root)) return;
    listeners.add(root);
    root.addEventListener('click', event => {
      const control = event.target.closest('[data-enrolled-toggle]');
      if (!control || !root.contains(control)) return;
      event.stopPropagation();
      const picker = control.closest('[data-enrolled-picker]');
      for (const field of picker.querySelectorAll('input[type=checkbox]')) field.checked = control.dataset.enrolledToggle === 'all';
      picker.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  window.MingshiEnrolledSubjects = { choices, markup, bind };
})();

(() => {
  'use strict';

  const entries = [
    ['14,969 道同源母题', '从考点目录定位题目，按学段、学科和章节查看。'],
    ['2,665+ 幅 SVG 过程图', '把辅助线、条件关系和关键推导画进题目解析。'],
    ['2,020 张秒懂知识卡', '覆盖 416 / 416 个教材章节，卡片标出教材版本和页码。'],
    ['免登录拍卷四色诊断', '三个招生站支持上传试卷照片，查看薄弱考点、四色过关表和试用提高讲义。']
  ];

  function badge(value) {
    const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    if (!text) return null;
    const element = document.createElement('span');
    element.className = 'textbook-source-badge';
    element.textContent = text;
    return element;
  }

  function appendSources(host, values) {
    const references = [...new Set((Array.isArray(values) ? values : [values]).filter(Boolean))];
    for (const value of references) {
      const label = badge(value);
      if (label) host.append(label);
    }
  }

  for (const host of document.querySelectorAll('[data-research-updates]')) {
    const list = document.createElement('ul');
    for (const [title, summary] of entries) {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = title;
      const detail = document.createElement('p');
      detail.textContent = summary;
      item.append(name, detail);
      list.append(item);
    }
    host.append(list);
  }

  window.MingshiTextbookSource = { append: appendSources };
})();

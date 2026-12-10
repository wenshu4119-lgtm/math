(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const esc = value => api().escapeHtml(value);
  const knowledgeLabel = '📖 查看秒懂知识卡与答题模板';

  function canRead(state, node) {
    return Boolean(node?.nodeId && node.subjectKey && !state.scenePreview && api().isLoggedIn());
  }

  function comparisonMarkup(comparison) {
    const rows = Array.isArray(comparison) ? comparison : [comparison];
    return rows.flatMap(row => {
      if (typeof row === 'string' && row) return `<dt>易错提醒</dt><dd>${esc(row)}</dd>`;
      if (!row || typeof row !== 'object') return [];
      return [['正确理解', row.correct], ['常见错法', row.trap]]
        .filter(([, value]) => typeof value === 'string' && value)
        .map(([label, value]) => `<dt>${label}</dt><dd>${esc(value)}</dd>`);
    }).join('');
  }

  function cardMarkup(card, index) {
    const reference = /^https:\/\//i.test(card.textbookUrl || '') && card.textbookRef
      ? `<a href="${esc(card.textbookUrl)}" target="_blank" rel="noopener noreferrer">${esc(card.textbookRef)}</a>` : esc(card.textbookRef);
    const comparison = comparisonMarkup(card.comparison);
    const diagram = /^\s*<svg(?:\s|>)/i.test(card.diagramSvg || '') ? card.diagramSvg : '';
    return `<article class="v2-card art-knowledge-entry">
      <h3>${esc(card.title)}</h3>${reference ? `<p class="art-knowledge-reference textbook-source-badge">${reference}</p>` : ''}
      ${card.definition ? `<p class="art-knowledge-text">${esc(card.definition)}</p>` : ''}
      ${card.template ? `<h4>公式与答题模板</h4><p class="art-knowledge-text">${esc(card.template)}</p>` : ''}
      ${diagram ? `<img alt="${esc(card.title)}图解" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(diagram.toWellFormed())}">` : ''}
      ${comparison ? `<h4>常见陷阱</h4><dl class="art-knowledge-compare">${comparison}</dl>` : ''}
      <button type="button" class="v2-btn v2-btn-sm" data-knowledge-practice="${index}">练习该考点变式</button>
      <span data-foundation-copy="${index}"></span>
      <details data-foundation-feedback="${index}"><summary>个人笔记与勘误</summary><div data-foundation-feedback-body></div></details>
    </article>`;
  }

  function openKnowledge({ nodeId, nodeTitle, subjectKey, stage, opener }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'art-knowledge-dialog';
    dialog.setAttribute('aria-labelledby', 'artKnowledgeTitle');
    dialog.innerHTML = `<header class="art-knowledge-toolbar"><div><h2 id="artKnowledgeTitle">秒懂知识卡与答题模板</h2>
      <p>${esc(nodeTitle || store().getSubjectShortLabel(stage, subjectKey))}</p></div>
      <button type="button" class="v2-btn v2-btn-sm" data-knowledge-close>关闭</button></header>
      <form class="v2-filter-row" data-knowledge-search><label>本学科搜索 <input type="search" name="q" class="v2-input" maxlength="80" placeholder="考点、公式或题型"></label>
        <button type="submit" class="v2-btn v2-btn-sm">查找知识卡</button></form>
      <p role="status" data-knowledge-status></p><div data-knowledge-results></div>`;
    document.body.append(dialog);
    const status = dialog.querySelector('[data-knowledge-status]');
    const results = dialog.querySelector('[data-knowledge-results]');
    let request = 0;
    async function load(route, params) {
      const current = ++request;
      results.replaceChildren();
      status.textContent = '正在查找知识卡…';
      try {
        const data = await api().requestJson(`/api/v1/knowledge/${route}?${new URLSearchParams({ ...params, ...(stage ? { stage } : {}) })}`);
        if (!dialog.open || current !== request) return;
        const cards = data.cards || [];
        status.textContent = cards.length ? (data.match === 'chapter' ? '以下是同章节的关联知识卡。' : `${cards.length} 张知识卡`) : '暂未找到知识卡，可按考点名称或题型继续搜索。';
        results.innerHTML = cards.map(cardMarkup).join('');
        const links = window.CommandPalette;
        results.querySelectorAll('[data-foundation-copy]').forEach(host => {
          const card = cards[Number(host.dataset.foundationCopy)];
          if (!links || !card.id) return;
          host.append(links.copyButton(() => links.urlWith({
            band: stage || store().getState().stage, sub: card.subjectKey, node: card.nodeId, card: card.id
          }, '/knowledge').href));
        });
        results.querySelectorAll('[data-foundation-feedback]').forEach(details => details.addEventListener('toggle', () => {
          const card = cards[Number(details.dataset.foundationFeedback)];
          if (details.open && card.id) window.ContentFeedback?.mount(details.querySelector('[data-foundation-feedback-body]'), { type: 'card', id: card.id });
        }));
        results.querySelectorAll('[data-knowledge-practice]').forEach(button => button.addEventListener('click', () => {
          const card = cards[Number(button.dataset.knowledgePractice)];
          dialog.close();
          window.MingshiV2Modules.ModuleQbank.openScope({ stage: stage || store().getState().stage, subjectKey: card.subjectKey, nodeId: card.nodeId, preferVariants: true });
        }));
      } catch (error) {
        if (dialog.open && current === request) status.textContent = error.message || '知识卡暂时无法读取。';
      }
    }
    dialog.querySelector('[data-knowledge-close]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-knowledge-search]').addEventListener('submit', event => {
      event.preventDefault();
      void load('search', { subjectKey, q: new FormData(event.currentTarget).get('q') });
    });
    dialog.addEventListener('close', () => { dialog.remove(); if (opener?.isConnected) opener.focus(); }, { once: true });
    dialog.showModal();
    void load('by-node', { nodeId });
  }

  function artMembershipSubject(state) {
    const session = api().getSessionAuth?.();
    if (!session?.scopedMembership) return '';
    const subjects = (session.subscriptions || []).filter(item => item.allowedBand === 'art' && item.scopeType === 'single_subject')
      .map(item => item.allowedSubject).filter(Boolean);
    return subjects.includes(state.selectedSubject) ? state.selectedSubject : subjects[0] || '';
  }

  async function mountPack(host, state, subjectKey = '') {
    const artSubject = artMembershipSubject(state);
    if (state.scenePreview || !api().isLoggedIn() || (!artSubject && !['art_full', 'senior_burst'].includes(state.sceneCategory))) return;
    const stage = artSubject ? 'art_culture' : state.stage;
    try {
      const params = new URLSearchParams({ stage, subjectKey: artSubject || subjectKey });
      const pack = await api().requestJson(`/api/v1/art-foundation/today?${params}`);
      if (!pack.active || !host.isConnected) return;
      host.innerHTML = `<section class="v2-card art-foundation-pack">
        <h2 class="v2-card-title">前 3 周低起点保底专项包</h2>
        <p>第 ${esc(pack.day)} / 21 天 · ${pack.basis === 'scaled_subject' ? '单科分差按满分折算至 750 分制' : '按六科实际分差'} ${esc(pack.gap)} 分</p>
        ${pack.rest ? '<p>今天是周一休整日，下一学习日继续基础训练。</p>' : `<ul class="scene-node-list">${pack.assignments.map(row => `<li>
          <div><strong>${esc(store().getSubjectShortLabel(stage, row.subjectKey))}</strong>
          <span>累计答对 ${esc(row.solved)} / ${esc(row.total)} 道${row.assigned.length ? ` · 今日推荐 ${row.assigned.length} 道` : ''}</span>
          ${row.assigned.length ? `<span>${esc(row.assigned.map(item => item.topic).join('、'))}</span>` : ''}</div>
          ${row.assigned.length ? `<button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-foundation-subject="${esc(row.subjectKey)}">练习今日基础题</button>` : '<span>今日任务已完成或基础题已达标</span>'}</li>`).join('')}</ul>`}
      </section>`;
      host.querySelectorAll('[data-foundation-subject]').forEach(button => button.addEventListener('click', () => {
        const row = pack.assignments.find(item => item.subjectKey === button.dataset.foundationSubject);
        window.MingshiV2Modules.ModuleQbank.openScope({ stage, subjectKey: row.subjectKey,
          questionIds: row.assigned.map(item => item.questionId) });
      }));
    } catch (error) {
      if (host.isConnected) host.textContent = '低起点专项暂时无法读取，重新进入本页可重试。';
    }
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.ArtFoundation = { canRead, knowledgeLabel, openKnowledge, artMembershipSubject, mountPack };
})();

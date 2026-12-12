(() => {
  'use strict';

  const GROUPS = [['nodes', '考点目录节点'], ['cards', '秒懂知识卡'], ['questions', '同源母题']];
  const BANDS = { junior: '初中', senior: '高中', art: '艺考文化课' };
  const SUBJECTS = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const IDENTIFIER = /^[A-Za-z0-9_:-]{1,128}$/u;
  const TOAST = '直达链接已复制，可直接粘贴发送至微信';
  const icon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.25"/><path d="m15 15 4.5 4.5" stroke-linecap="round"/></svg>';
  let palette;
  let drawer;
  let urlOwner;
  let toastTimer;

  function bandKey(value) {
    const band = value === 'art_culture' ? 'art' : value;
    return Object.hasOwn(BANDS, band) ? band : '';
  }

  function id(value) { return IDENTIFIER.test(value || '') ? value : ''; }

  function readState(href = location.href) {
    const { searchParams: params } = new URL(href, location.origin);
    const textbook = Object.fromEntries(['bookId', 'chapterId', 'sectionId']
      .map(key => [key, id(params.get(key))]).filter(([, value]) => value));
    return { band: bandKey(params.get('band') || params.get('stage')), sub: params.get('sub') || params.get('subject') || '',
      node: id(params.get('node') || params.get('nodeId')), card: id(params.get('card')), qid: id(params.get('qid') || params.get('qId')), ...textbook };
  }

  function urlWith(patch, href = location.href) {
    const url = new URL(href, location.origin);
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'band') url.searchParams.delete('stage');
      if (key === 'sub') url.searchParams.delete('subject');
      if (key === 'node') url.searchParams.delete('nodeId');
      if (key === 'qid') url.searchParams.delete('qId');
      if (value) url.searchParams.set(key, key === 'band' ? bandKey(value) : value);
      else url.searchParams.delete(key);
    }
    return url;
  }

  function writeState(patch) {
    const next = urlWith(patch);
    if (next.href !== location.href) history.replaceState(history.state, '', next.href);
  }

  function targetState(target) {
    return { band: target.band || target.stage, sub: target.subject, node: target.node || '',
      card: target.type === 'card' ? target.id : '', qid: target.type === 'question' ? target.id : '' };
  }

  function currentTarget() {
    const { band, sub: subject, node, card, qid } = readState();
    return card ? { type: 'card', id: card, band, subject, node }
      : qid ? { type: 'question', id: qid, band, subject, node } : null;
  }

  function element(tag, className, value) {
    const out = document.createElement(tag);
    if (className) out.className = className;
    if (value != null) out.textContent = value;
    return out;
  }

  function button(label, handler, className = 'command-action') {
    const out = element('button', className, label);
    out.type = 'button';
    out.addEventListener('click', handler);
    return out;
  }

  function toast(message) {
    const active = [...document.querySelectorAll('dialog[open]')].at(-1);
    if (!active && window.MingshiV2App?.toast) return window.MingshiV2App.toast(message);
    let output = document.getElementById('commandToast');
    if (!output) {
      output = element('div', 'command-toast');
      output.id = 'commandToast';
      output.setAttribute('role', 'status');
      document.body.append(output);
    }
    (active || document.body).append(output);
    output.hidden = false;
    output.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { output.hidden = true; }, 3600);
  }

  async function copyLink(href = location.href) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(String(href));
    } catch {
      const focus = document.activeElement;
      const input = element('textarea', 'command-clipboard');
      input.value = href;
      input.readOnly = true;
      ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(input);
      input.select();
      let copied;
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      input.remove();
      focus?.focus({ preventScroll: true });
      if (!copied) {
        window.prompt('复制下方直达链接', href);
        return false;
      }
    }
    toast(TOAST);
    return true;
  }

  function copyButton(getUrl = () => location.href) {
    return button('复制直达链接', () => void copyLink(getUrl()));
  }

  function bindDetail(dialog, target, container, { sync = true } = {}) {
    const path = location.pathname;
    if (sync) {
      writeState(targetState(target));
      if (urlOwner !== dialog) {
        urlOwner = dialog;
        dialog.addEventListener('close', () => {
          if (urlOwner !== dialog) return;
          urlOwner = null;
          if (location.pathname === path) writeState({ card: '', qid: '' });
        }, { once: true });
      }
    }
    if (target.type !== 'node' && container && !container.querySelector('[data-command-copy]')) {
      const copy = copyButton(() => {
        const track = document.documentElement.dataset.enrollmentTrack;
        const destination = target.type === 'card' ? '/knowledge' : '/qbank';
        if (sync && (track || path === destination)) return location.href;
        const origin = track ? 'https://mrxu.uk' : location.origin;
        return urlWith(targetState(target), new URL(destination, origin)).href;
      });
      copy.dataset.commandCopy = '';
      container.append(copy);
    }
  }

  async function publicRequest(path, params, signal) {
    const response = await fetch(`/api/public/search/${path}?${new URLSearchParams(params)}`, { signal, credentials: 'omit' });
    if (!response.ok) throw Object.assign(new Error(response.status === 404 ? '当前范围暂无可浏览的内容。' : '搜索暂不可用，请稍后重试。'), { status: response.status });
    return response.json();
  }

  function accessPage(feature) {
    if (window.guardPaidFeature) return window.guardPaidFeature(feature);
    const path = new URL('https://mrxu.uk/');
    path.searchParams.set('mode', 'register');
    path.searchParams.set('module', 'member');
    location.assign(path.href);
  }

  function appendMeta(host, row) {
    const parts = [BANDS[row.band], SUBJECTS[row.subject], row.difficultyStars && '★'.repeat(row.difficultyStars)];
    host.append(element('p', 'command-meta', parts.filter(Boolean).join(' · ')));
  }

  function hasQuestionAccess() {
    const session = window.MingshiV2App?.getSession?.();
    return Boolean(session && window.MingshiV2Api?.hasPremiumAccess?.(session) && ['student', 'admin'].includes(session.role));
  }

  async function authorizedQuestion(row) {
    const stage = bandKey(row.band) === 'art' ? 'art_culture' : row.stage || row.band;
    const params = new URLSearchParams({ qId: row.id, analysis: '1' });
    if (stage) params.set('stage', stage);
    if (row.subject) params.set('subjectKey', row.subject);
    const role=window.MingshiV2App?.getSession?.()?.role;
    const base=role==='teacher'?'/api/teacher/prep/question':'/api/qbank/question';
    const result = await window.MingshiV2Api.requestJson(`${base}?${params}`, { upgradeOnLocked: false });
    return !result.question || result.previewOnly ? null : { ...result.question, trial: result.trial };
  }

  function renderDetail(host, row, dialog) {
    const app = window.MingshiV2App;
    const qp = window.MingshiV2Modules?.ModuleQbank;
    host.replaceChildren();
    appendMeta(host, row);
    if (row.type === 'node') {
      host.append(element('p', '', row.path.join(' / ')),
        element('p', '', `${row.questionCount.toLocaleString('zh-CN')} 道关联母题 · ${row.cardCount.toLocaleString('zh-CN')} 张知识卡`));
      const links = element('div', 'command-actions');
      for (const [title, path] of [['查看知识卡', '/knowledge'], ['浏览关联题目', '/qbank']]) {
        const link = element('a', 'command-action', title);
        const origin = document.documentElement.dataset.enrollmentTrack ? 'https://mrxu.uk' : location.origin;
        link.href = urlWith(targetState(row), new URL(path, origin)).href;
        links.append(link);
      }
      host.append(links);
      return;
    }
    if (row.type === 'card') {
      if (row.textbookRef) {
        if (window.MingshiTextbookSource) window.MingshiTextbookSource.append(host, row.textbookRef);
        else host.append(element('span', 'command-source', row.textbookRef));
      }
      host.append(element('p', 'command-prose', row.summary));
      const link = element('a', 'command-action', '进入知识库查看');
      const origin = document.documentElement.dataset.enrollmentTrack ? 'https://mrxu.uk' : location.origin;
      link.href = urlWith(targetState(row), new URL('/knowledge', origin)).href;
      host.append(link);
      const kb = window.MingshiV2Modules?.ModuleKnowledge;
      if (kb?.renderSharedCard && window.MingshiV2Api.hasPremiumAccess() && ['student', 'teacher', 'admin'].includes(app?.getSession?.()?.role)) {
        const enrichment = element('div');
        host.insertBefore(enrichment, link);
        const params = new URLSearchParams({ kbId: row.id });
        if (row.band === 'art') params.set('trialStage', 'art');
        void window.MingshiV2Api.requestJson(`/api/v1/knowledge/detail?${params}`, { upgradeOnLocked: false }).then(data => {
          if (dialog.open && data.deepAccess && !data.trial) kb.renderSharedCard(enrichment, data.card);
        }).catch(() => {});
      }
    } else {
      host.append(element('p', 'command-prose', row.stem));
      if (row.options?.length) {
        const choices = element('ul', 'command-choices');
        choices.append(...row.options.map(choice => element('li', '', choice)));
        host.append(choices);
      }
      const actions = element('div', 'command-actions');
      const potentiallyPremium = hasQuestionAccess();
      const analysis = element('div');
      actions.append(button('查看 4+2 解析', async event => {
        if (!qp?.renderSharedAnalysis) {
          const origin = document.documentElement.dataset.enrollmentTrack ? 'https://mrxu.uk' : location.origin;
          location.assign(urlWith(targetState(row), new URL('/qbank', origin)).href);
          return;
        }
        const trigger = event.currentTarget;
        if (analysis.childElementCount) { analysis.hidden = !analysis.hidden; return; }
        trigger.disabled = true;
        analysis.textContent = '正在读取解析…';
        try {
          const detail = row.authorized || await authorizedQuestion(row);
          if (!detail) throw new Error('解析暂时无法读取。');
          if(dialog.open&&window.ClassroomKit&&window.MingshiV2App?.getSession?.()?.role==='teacher'){
            const lesson=document.createElement('div');
            host.append(lesson);
            window.ClassroomKit.mount(lesson,row.title||'课堂讲义',[{...detail,id:row.id,role:detail.isVariant?'variant':'mother'}]);
          }
          if (dialog.open) qp.renderSharedAnalysis(analysis, detail);
        } catch (error) {
          if (!dialog.open) return;
          window.MrxuTrialAccess?.openForError(error, { trackBand: row.band });
          analysis.textContent = error.message || '解析暂时无法读取。';
        } finally { trigger.disabled = false; }
      }));
      const download = button('下载练习卷', () => {
        if (!potentiallyPremium) return accessPage('下载练习卷');
        location.assign(urlWith(targetState(row), new URL('/qbank', location.origin)).href);
      });
      actions.append(download);
      host.append(actions, analysis);
    }
    const feedback = element('div', 'command-feedback');
    host.append(feedback);
    window.ContentFeedback?.mount(feedback,{...row,inlineNote:row.type==='question'&&!!window.ContentFeedback?.questionShortcut});
    app?.renderMath?.(host);
  }

  async function openDetail(target, { native = true, sync = true } = {}) {
    if (!target || !id(target.id) || !['node', 'card', 'question'].includes(target.type)) return false;
    const enrollment = document.documentElement.dataset.enrollmentTrack;
    const module = window.MingshiV2Modules;
    if (native && !enrollment) {
      if (location.pathname === '/knowledge' && target.type === 'card' && module?.ModuleKnowledge?.openLinkedDetail?.(target)) return true;
      if (location.pathname === '/qbank' && target.type === 'question' && module?.ModuleQbank?.openLinkedDetail?.(target)) return true;
    }
    drawer?.close();
    const opener = document.activeElement;
    const dialog = drawer = element('dialog', 'command-detail');
    const header = element('header', 'command-detail-head');
    const heading = element('h2', '', target.title || { node: '考点详情', card: '知识卡详情', question: '题目详情' }[target.type]);
    const close = button('关闭', () => { if (!window.WYJMotion) dialog.close(); });
    close.setAttribute('data-wyj-drawer-close', '');
    const actions = element('div', 'command-actions');
    actions.append(close);
    header.append(heading, actions);
    const host = element('div', 'command-detail-body');
    const waiting = element('p', '', '正在读取详情…');
    waiting.setAttribute('role', 'status');
    host.append(waiting);
    dialog.append(header, host);
    dialog.setAttribute('aria-label', heading.textContent);
    document.body.append(dialog);
    const controller = new AbortController();
    dialog.addEventListener('close', () => {
      controller.abort();
      if (drawer === dialog) drawer = null;
      dialog.remove();
    }, { once: true });
    if (target.band && (target.subject || target.type === 'node') && (!enrollment || enrollment === bandKey(target.band))) {
      bindDetail(dialog, target, null, { sync });
    }
    if (window.WYJMotion) window.WYJMotion.openDrawer(dialog, opener);
    else dialog.showModal();
    try {
      let detail;
      try {
        ({ detail } = await publicRequest('detail', { type: target.type, id: target.id, band: bandKey(target.band) }, controller.signal));
      } catch (error) {
        if (error.status !== 404 || target.type !== 'question' || !hasQuestionAccess() || !dialog.open) throw error;
        const question = await authorizedQuestion(target);
        if (!question) throw error;
        const stage = question.sourceStage || question.stage;
        detail = { ...target, stage, band: bandKey(target.band || question.stage), subject: question.subjectKey || target.subject,
          node: question.manualNodeId || target.node, title: question.manualNodeTitle || question.nodeTitle || question.qId,
          stem: question.stem || question.stemText, options: (question.options || []).map(option => option?.text || option?.label || option), authorized: question };
      }
      if (!dialog.open) return false;
      heading.textContent = detail.title;
      dialog.setAttribute('aria-label', detail.title);
      const sameTrack = !enrollment || enrollment === detail.band || enrollment === 'art' && detail.band === 'senior';
      if (sameTrack && sync) document.dispatchEvent(new CustomEvent('command:target', { detail }));
      bindDetail(dialog, detail, actions, { sync: sync && sameTrack });
      renderDetail(host, detail, dialog);
    } catch (error) {
      if (error.name !== 'AbortError') waiting.textContent = error.message;
    }
    return true;
  }

  function rowCaption(row) {
    return row.type === 'node' ? row.path.slice(0, -1).join(' / ')
      : row.type === 'card' ? [row.textbookRef, row.summary].filter(Boolean).join(' · ')
        : [row.id, row.difficultyStars && '★'.repeat(row.difficultyStars), row.stem].filter(Boolean).join(' · ');
  }

  function makePalette() {
    const dialog = element('dialog', 'command-palette');
    dialog.innerHTML = `<label class="command-query">${icon}<input type="search" placeholder="搜索考点 / 知识卡 / 母题…" aria-label="全站搜索" role="combobox" aria-autocomplete="list" aria-controls="commandOptions" aria-expanded="true" autocomplete="off" maxlength="80"><kbd>Esc</kbd></label>
      <p class="command-status" role="status"></p><div class="command-options" id="commandOptions" role="listbox" aria-label="搜索结果"></div>`;
    dialog.setAttribute('aria-label', '全站搜索');
    document.body.append(dialog);
    const input = dialog.querySelector('input');
    const status = dialog.querySelector('.command-status');
    const output = dialog.querySelector('.command-options');
    let items = [];
    let selected = 0;
    let timer;
    let controller;
    let opener;

    function highlight(index) {
      if (!items.length) { input.removeAttribute('aria-activedescendant'); return; }
      selected = (index + items.length) % items.length;
      items.forEach((item, pos) => item.setAttribute('aria-selected', String(pos === selected)));
      const item = items[selected];
      if (item) {
        input.setAttribute('aria-activedescendant', item.id);
        item.scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }

    function render(groups = {}) {
      output.replaceChildren();
      items = [];
      for (const [key, label] of GROUPS) {
        const rows = groups[key] || [];
        if (!rows.length) continue;
        const group = element('div', 'command-group');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', label);
        group.append(element('h3', '', label));
        for (const row of rows) {
          const item = button('', () => {
            dialog.close();
            void openDetail(row);
          }, 'command-result');
          item.id = `commandResult${items.length}`;
          item.setAttribute('role', 'option');
          item.tabIndex = -1;
          item.append(element('strong', '', row.title), element('small', '', rowCaption(row)));
          item.addEventListener('pointermove', () => {
            const index = items.indexOf(item);
            if (selected !== index) highlight(index);
          });
          items.push(item);
          group.append(item);
        }
        output.append(group);
      }
      highlight(0);
    }

    function queueSearch(event) {
      if (event?.isComposing) return;
      controller?.abort();
      clearTimeout(timer);
      const q = input.value.trim();
      render();
      status.textContent = q ? '正在搜索…' : '输入关键词或题号。';
      if (!q) return;
      timer = setTimeout(async () => {
        const current = controller = new AbortController();
        try {
          const band = document.documentElement.dataset.enrollmentTrack || '';
          const { groups } = await publicRequest('global', { q, ...(band ? { band } : {}) }, current.signal);
          if (!dialog.open || current.signal.aborted) return;
          render(groups);
          status.textContent = items.length ? '' : '未找到匹配的内容。';
        } catch (error) {
          if (error.name !== 'AbortError') status.textContent = error.message;
        }
      }, 100);
    }

    input.addEventListener('input', queueSearch);
    input.addEventListener('compositionend', queueSearch);
    dialog.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.close();
        return;
      }
      if (!items.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        highlight(selected + (event.key === 'ArrowDown' ? 1 : -1));
      } else if (event.key === 'Enter' && event.target === input) {
        event.preventDefault();
        items[selected]?.click();
      }
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      controller?.abort();
      clearTimeout(timer);
      if (!drawer?.open && opener?.isConnected) opener.focus({ preventScroll: true });
    });
    return { open() {
      if (dialog.open) return;
      opener = document.activeElement;
      dialog.showModal();
      input.focus();
      input.select();
      queueSearch();
    }, toggle() { if (dialog.open) dialog.close(); else this.open(); } };
  }

  function openPalette() { (palette ||= makePalette()).open(); }

  function mount(container) {
    if (!container || container.querySelector('.command-trigger')) return;
    const trigger = button('', openPalette, 'command-trigger');
    const shortcut = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘ K' : 'Ctrl K';
    trigger.innerHTML = `${icon}<span>搜索考点 / 知识卡 / 母题…</span><kbd>${shortcut}</kbd>`;
    trigger.setAttribute('aria-label', '搜索考点 / 知识卡 / 母题… '+shortcut);
    trigger.setAttribute('aria-haspopup', 'dialog');
    container.append(trigger);
  }

  document.addEventListener('keydown', event => {
    if (event.isComposing || event.repeat || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    (palette ||= makePalette()).toggle();
  }, { capture: true });

  window.CommandPalette = { mount, readState, writeState, urlWith, currentTarget, bindDetail, openDetail, copyButton, copyLink, toast };
})();

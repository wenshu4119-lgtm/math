(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const lights = { green: '绿灯 · 已过关', yellow: '黄灯 · 待复测', red: '红灯 · 需重测', pending: '灰灯 · 待评' };
  const actions = { wrong: '只看错题', all: '全部明细', correct: '只看答对' };
  const scienceSubject = /^(?:math|mathematics|phys|physics|chem|chemistry|bio|biology|数学|物理|化学|生物)$/i;
  const mathSubject = /^(?:math|mathematics|数学)$/i;
  const geoSubject = /^(?:geo|geography|地理)$/i;
  const mathSymbols = [
    ['α', '阿尔法'], ['β', '贝塔'], ['θ', '西塔'], ['π', '圆周率'],
    ['sin', '正弦'], ['cos', '余弦'], ['tan', '正切'], ['±', '正负'],
    ['°', '度'], ['/', '分数斜线'], ['^', '次方'], ['√', '根号'],
    ['≤', '小于等于'], ['≥', '大于等于'], ['≠', '不等于'], ['∈', '属于'],
    ['⊆', '子集'], ['∪', '并集'], ['∩', '交集'], ['∅', '空集'],
    ['→', '推出'], ['()', '括号']
  ];
  const scienceSymbols = [
    ['^', '次方'], ['√', '根号'], ['±', '正负'], ['°', '度'],
    ['/', '分数'], ['≤', '小于等于'], ['≥', '大于等于'], ['≠', '不等于'],
    ['→', '反应/推出'], ['∈', '属于'], ['⊆', '子集']
  ];
  const geoSymbols = [
    ['°', '度'], ['℃', '摄氏度'], ['～', '至'], ['→', '箭头']
  ];
  function symbolsForSubject(subjectKey) {
    if (mathSubject.test(subjectKey)) return { list: mathSymbols, label: '常用数学符号', hint: '次方用 <b>^</b>，例如 x² 输入 <b>x^2</b>；分数用 <b>/</b>' };
    if (scienceSubject.test(subjectKey)) return { list: scienceSymbols, label: '常用理科符号', hint: '次方用 <b>^</b>，例如 x² 输入 <b>x^2</b>' };
    if (geoSubject.test(subjectKey)) return { list: geoSymbols, label: '常用地理符号', hint: '点击符号插入当前空位' };
    return null;
  }
  function fitBlankWidth(field) {
    if (!field || !field.matches?.('input[data-blank]')) return;
    const raw = String(field.value || field.placeholder || '');
    const visualLen = [...raw].reduce((n, ch) => n + (/[\u3400-\u9fff]/.test(ch) ? 1.8 : 1), 0);
    field.style.inlineSize = `${Math.min(28, Math.max(6, Math.ceil(visualLen) + 2.5))}ch`;
  }
  function openFallbackZoom(img, trigger) {
    if (window.MrxuFigures?.open) return window.MrxuFigures.open(img, trigger || img);
    if (!img?.isConnected || document.querySelector('dialog[data-figure-reader]')) return;
    const dialog = document.createElement('dialog');
    dialog.dataset.figureReader = '';
    dialog.setAttribute('aria-label', '原图查看器');
    dialog.style.cssText = 'padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:rgba(15,23,42,.92);color:#fff;';
    dialog.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:rgba(15,23,42,.85)">
      <div style="display:flex;gap:6px"><button type="button" data-less>－</button><button type="button" data-reset>100%</button><button type="button" data-more>＋</button></div>
      <button type="button" data-close-reader autofocus>返回原题</button></div>
      <div style="display:grid;place-items:center;width:100%;height:calc(100dvh - 54px);overflow:auto;padding:12px;box-sizing:border-box">
      <img src="${esc(img.currentSrc || img.src)}" alt="${esc(img.alt || '原图')}" style="max-width:100%;max-height:100%;object-fit:contain;background:#fff;border-radius:6px;transition:transform .15s"></div>`;
    let zoom = 1;
    const preview = dialog.querySelector('img');
    const reset = dialog.querySelector('[data-reset]');
    const apply = () => { preview.style.transform = `scale(${zoom})`; reset.textContent = Math.round(zoom * 100) + '%'; };
    dialog.querySelector('[data-more]').onclick = () => { zoom = Math.min(5, zoom * 1.4); apply(); };
    dialog.querySelector('[data-less]').onclick = () => { zoom = Math.max(1, zoom / 1.4); apply(); };
    reset.onclick = () => { zoom = 1; apply(); };
    dialog.querySelector('[data-close-reader]').onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onclose = () => { dialog.remove(); if (trigger?.isConnected) trigger.focus?.({ preventScroll: true }); };
    document.body.append(dialog);
    dialog.showModal();
  }
  const skeleton = '<div class="student-task-skeleton" role="status" aria-label="读取答卷"><span></span><span></span></div>';
  let current = null;

  function button(label, action, { primary = false, pressed, disabled = false } = {}) {
    return `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" data-quiz-action="${action}"
      ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${disabled ? 'disabled' : ''}>${label}</button>`;
  }

  function reviewGroups(ui) {
    const groups = ui.data?.groups || [];
    if (!ui.reviewSubject) return groups;
    const filtered = groups.filter(group => group.subjectKey === ui.reviewSubject);
    if (filtered.length) return filtered;
    // Clearing the last question in this subject must leave other subjects visible.
    ui.reviewSubject = '';
    return groups;
  }

  function subjectFilter(ui, unit) {
    const subjects = new Map([['', { label: '全部科目', count: 0 }]]);
    for (const group of ui.data.groups) {
      if (!group.subjectKey) continue;
      const subject = subjects.get(group.subjectKey) || { label: group.label, count: 0 };
      subject.count += group.items.length;
      subjects.set(group.subjectKey, subject);
      subjects.get('').count += group.items.length;
    }
    if (subjects.size === 1) return '';
    return `<div class="art100d-subjects" role="group" aria-label="按科目筛选错题">${[...subjects].map(([key, subject]) =>
      `<button type="button" class="v2-btn v2-btn-sm" data-review-subject="${esc(key)}" aria-pressed="${key === (ui.reviewSubject || '')}">
        ${esc(subject.label)} ${subject.count}${unit}</button>`).join('')}</div>`;
  }

  const markKey = (day, group, itemId) => JSON.stringify([day, group.key, itemId]);
  function markButton(ui, group, item) {
    const key = markKey(ui.selection ?? ui.day, group, item.id);
    const saved = group.unmasteredIds?.includes(item.id) || ui.marked?.has(key);
    const pending = ui.marking?.has(key);
    return `<button type="button" class="v2-btn v2-btn-sm" data-unmastered="${esc(item.id)}" data-mark-key="${esc(key)}"
      ${pending || saved ? 'disabled' : ''}>${saved ? '已加入错题复盘' : pending ? '正在收录…' : '未掌握，加入复盘'}</button>`;
  }

  async function markUnmastered(ui, control, group, dayIndex, send, notify) {
    const itemId = control.dataset.unmastered;
    if (!group?.items.some(item => item.id === itemId) || control.disabled) return;
    const key = markKey(dayIndex, group, itemId);
    if (key !== control.dataset.markKey || ui.marking?.has(key)) return;
    const { view } = ui;
    ui.marking ||= new Set();
    ui.marking.add(key);
    control.disabled = true;
    control.textContent = '正在收录…';
    let failure = '';
    try {
      const saved = await send({ dayIndex, subjectKey: group.key, itemId, unmastered: true });
      if (saved?.itemId !== itemId || saved.unmastered !== true) throw new Error('收录未确认，请重试。');
    } catch (error) {
      failure = error.message || '未能加入复盘，请重试。';
    }
    ui.marking.delete(key);
    if (!failure) {
      ui.marked ||= new Set();
      ui.marked.add(key);
      view.onReviewChange?.();
    }
    if (!ui.dialog.open) return;
    const visible = [...ui.dialog.querySelectorAll('[data-unmastered]')].find(el => el.dataset.markKey === key);
    if (!visible) return;
    visible.disabled = !failure;
    visible.textContent = failure ? '未掌握，加入复盘' : '已加入错题复盘';
    notify(ui, failure || '已加入' + group.label + '错题复盘。', !!failure);
  }

  function preventUnload(event) {
    if (!current?.attempt) return;
    event.preventDefault();
    event.returnValue = '';
  }

  function storageKey(config, attempt) {
    return `art-quiz/${config.course}/${config.owner}/${attempt.attemptId}`;
  }

  function rememberMode(state) {
    try { sessionStorage.setItem(storageKey(state.config, state.attempt), state.config.inputMode); } catch {}
  }

  function clearRememberedMode(state, attempt) {
    if (!attempt) return;
    try { sessionStorage.removeItem(storageKey(state.config, attempt)); } catch {}
  }

  function open(config, { mode = 'initial', result = false, resultFilter, attemptId, activeQuiz } = {}) {
    if (current?.dialog.open) return false;
    const dialog = document.createElement('dialog');
    const opener = config.opener || document.activeElement;
    const state = { config, dialog, attempt: activeQuiz?.submitted ? null : activeQuiz || null, result: null, resultFilter, filter: 'wrong', busy: false, pads: [], selfWrong: new Set(),
      uploadedPhotos: new Map(), gaveUp: new Set(), kpDrafts: new Map(), revealedAt: 0, cooldownTimer: null,
      mode: activeQuiz?.mode || mode };
    if (activeQuiz?.submitted) clearRememberedMode(state, activeQuiz);
    else if (activeQuiz) {
      try {
        const stored = sessionStorage.getItem(storageKey(config, activeQuiz));
        if (['pen', 'type', 'online'].includes(stored)) config.inputMode = stored;
      } catch {}
    }
    current = state;
    dialog.className = 'art-quiz-dialog no-print';
    dialog.setAttribute('aria-labelledby', 'art-quiz-title');
    dialog.innerHTML = `<header class="art-quiz-header"><div><h2 id="art-quiz-title">${esc(config.title)}</h2>
      <p class="art-quiz-meta">${esc(config.periodLabel || `Day ${config.dayIndex}`)} · ${esc(config.subjectLabel)}</p>
      <p class="art-quiz-status" data-quiz-status role="status"></p></div><div data-quiz-exit></div>
      <div data-quiz-conflict hidden></div></header>
      <div class="art-quiz-body" data-quiz-body></div>`;
    dialog.onclose = () => {
      state.voice?.destroy();
      clearTimeout(state.draftTimer);
      clearInterval(state.cooldownTimer);
      state.cooldownTimer = null;
      destroyPads(state);
      clearMedia(state);
      window.removeEventListener('beforeunload', preventUnload);
      dialog.remove();
      if (current === state) current = null;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    dialog.oncancel = event => {
      event.preventDefault();
      if (state.busy) return;
      if (state.attempt) void abandon(state);
      else returnToTask(state);
    };
    dialog.onclick = event => void onClick(state, event);
    dialog.addEventListener('focusin', event => {
      if (event.target.matches('input[data-blank], textarea[data-blank]')) {
        chooseBlank(state, event.target.closest('[data-quiz-question]'), Number(event.target.dataset.blank), false);
      }
    });
    dialog.addEventListener('change', event => {
      if (event.target.matches('input[data-quiz-photo]')) void handlePhotoSelect(state, event.target);
    });
    dialog.addEventListener('input', event => updateProgress(state, event.target));
    for (const end of ['pointerup', 'pointercancel']) dialog.addEventListener(end, event => {
      if (event.target.matches('canvas')) updateProgress(state, event.target);
    });
    dialog.addEventListener('keydown', event => {
      if (!state.attempt || state.busy || event.repeat || event.isComposing || event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      dialog.querySelector('[data-quiz-action="submit"]')?.click();
    });
    document.body.append(dialog);
    dialog.showModal();
    window.addEventListener('beforeunload', preventUnload);
    const saveOnHide = () => { if (document.hidden) flushDraft(state); };
    document.addEventListener('visibilitychange', saveOnHide);
    dialog.addEventListener('close', () => document.removeEventListener('visibilitychange', saveOnHide), { once: true });
    if (activeQuiz?.submitted) void viewResult(state, activeQuiz.attemptId);
    else if (activeQuiz) renderAttempt(state);
    else if (result) void viewResult(state, attemptId);
    else void start(state, mode);
    return true;
  }

  const query = state => new URLSearchParams({ day: state.config.dayIndex, subject: state.config.subjectKey });
  const targetBody = state => state.dialog.querySelector('[data-quiz-body]');

  function requestResult(state, attemptId) {
    const params = query(state);
    if (attemptId) params.set('attemptId', attemptId);
    return state.config.request(`result?${params}`);
  }

  function status(state, message = '', error = false) {
    const target = state.dialog.querySelector('[data-quiz-status]');
    target.textContent = message;
    target.toggleAttribute('data-error', error);
  }

  function conflict(state, error) {
    const row = state.dialog.querySelector('[data-quiz-conflict]');
    if (!row.firstChild) row.innerHTML = button('返回任务核对记录', 'return');
    row.hidden = false;
    status(state, error.code === 'draft_conflict'
      ? '草稿版本不一致，未能确认交卷。本页输入还在，请先复制文字或截图保存，再返回核对。'
      : error.message || '未能确认交卷，请先保存本页输入。', true);
  }

  function exitButton(state) {
    state.dialog.querySelector('[data-quiz-exit]').innerHTML = state.attempt ?
      button('放弃作答', 'abandon', { disabled: state.busy }) : button('关闭', 'close', { disabled: state.busy });
  }

  function destroyPads(state) {
    state.pads.forEach(controller => controller.destroy());
    state.pads = [];
  }

  function clearMedia(state) {
    state.media?.forEach(url => URL.revokeObjectURL(url));
    state.media = null;
  }

  function renderContent(state) {
    const body = targetBody(state);
    state.config.renderMath(body);
    if (!state.config.loadImages) return;
    clearMedia(state);
    const urls = [];
    state.media = urls;
    void state.config.loadImages(body, urls).catch(error => {
      if (state.dialog.open && state.media === urls) status(state, error.message || '附图暂不可用。', true);
    }).finally(() => {
      if (state.media !== urls) urls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  function addFormulaTools(state, items) {
    const config = symbolsForSubject(state.config.subjectKey);
    targetBody(state).querySelectorAll('.art-quiz-list > .art-quiz-item').forEach((row, index) => {
      const fields = [...row.querySelectorAll('input[data-blank], textarea[data-blank], input[data-typed], textarea[data-typed]')];
      fields.forEach((field, i) => {
        if (field.hasAttribute('data-blank')) {
          if (!field.placeholder) field.placeholder = `第${i + 1}空`;
          fitBlankWidth(field);
        }
      });
      if (items[index]?.recommendHandwriting) {
        const picker = row.querySelector('.hw-mode-picker');
        if (picker && !row.querySelector('.art-quiz-hw-recommend')) {
          const tip = document.createElement('p');
          tip.className = 'art-quiz-hw-recommend';
          tip.textContent = '提示：本卡含复杂公式，推荐优先使用「手指触控 / 手写笔」作答，或点击下方符号栏输入。';
          picker.before(tip);
        }
      }
      if (!config || items[index]?.gradingMode === 'choice') return;
      if (!fields.length) return;
      const bar = document.createElement('div');
      bar.className = 'art-quiz-symbols';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', config.label);
      // Use a neutral example so the hint cannot give away the subset count.
      const hintId = 'quiz-power-hint-' + index;
      bar.innerHTML = `<small id="${hintId}">${config.hint}</small>
        <div>${config.list.map(([key, name]) =>
          `<button type="button" data-quiz-symbol="${key}" aria-label="插入${name} ${key}">${key}</button>`
        ).join('')}</div>`;
      row.insertBefore(bar, row.querySelector('.hw-mode-picker'));
      let lastFocused = fields.find(field => !field.value) || fields[0];
      fields.forEach((field, i) => {
        field.setAttribute('autocapitalize', 'off');
        field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), hintId].filter(Boolean).join(' '));
        if (field.hasAttribute('data-blank') && !field.placeholder) field.placeholder = `第${i + 1}空`;
        field.addEventListener('focus', () => { lastFocused = field; });
      });
      // Keep the selection and mobile keyboard in the field while tapping a key.
      bar.onpointerdown = event => { if (event.target.closest('button')) event.preventDefault(); };
      bar.onclick = event => {
        const key = event.target.closest('button')?.dataset.quizSymbol;
        // Restored drafts can have a selected blank before any field gains focus.
        const active = row.querySelector('input[data-blank][data-current]') || lastFocused;
        if (!key || state.busy || state.confirming || active.disabled) return;
        event.stopPropagation();
        const { selectionStart: start, selectionEnd: end, maxLength } = active;
        active.focus({ preventScroll: true });
        if (maxLength >= 0 && active.value.length - (end - start) + key.length > maxLength) return;
        active.setRangeText(key, start, end, key === '()' ? 'preserve' : 'end');
        if (key === '()') active.setSelectionRange(start + 1, start + 1);
        fitBlankWidth(active);
        active.dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
  }

  function padMarkup(item, index, unit, allowPhoto = false) {
    const height = Math.min(1120, Math.max(170, Number(item.blankCount || 0) * 27 + 44, (item.subquestionCount || 0) * 75));
    const photoControls = allowPhoto ? `${button('拍照上传', 'upload-photo')}
      <input type="file" accept="image/*" capture="environment" data-quiz-photo hidden aria-label="第 ${esc(index)} ${unit}拍照上传">` : '';
    return `<div class="art-quiz-pad" data-hw-wrap style="--art-quiz-pad-height:${height}px">
      <div class="art-quiz-photo-preview" data-photo-preview hidden></div>
      <canvas data-hw-canvas aria-label="第 ${esc(index)} ${unit}手写区"></canvas>
      <div class="art-quiz-actions">${button('撤销笔画', 'undo')}${button('清空手写', 'clear')}${photoControls}</div>
    </div>`;
  }

  function channelPicker(item,index,unit,allowPhoto = false){
    return `<div class="hw-mode-picker" role="group" aria-label="第 ${esc(index)} ${unit}作答方式">
      <button type="button" data-channel="touch">手指触控</button>
      <button type="button" data-channel="pen">手写笔</button>
      <button type="button" data-channel="type">文字输入</button></div>
      <small class="answer-source" data-channel-note></small>${padMarkup(item,index,unit,allowPhoto)}`;
  }

  // One mounted pad per card. Park the other blanks as vectors, including
  // their original coordinate spaces, so changing slots never rasterizes ink.
  const blankGroups = new WeakMap();

  function bindBlanks(state, row, item) {
    if (state.config.course !== '100d') return;
    const fields = [...row.querySelectorAll('input[data-blank], textarea[data-blank]')];
    if (!fields.length || fields.length !== item.blankCount) return;
    const draft = state.attempt.draft;
    const saved = draft?.inkSlots?.[item.id];
    const lines = draft?.strokes?.[item.id];
    const wrap = row.querySelector('[data-hw-wrap]');
    if (fields.length > 1 && lines?.length && saved?.counts?.length !== fields.length) {
      // There are no defensible boundaries in an old whole-card drawing.
      row.dataset.wholeDraft = String(lines.length);
      wrap.querySelector('[data-quiz-action=undo]').textContent = '撤销新增笔画';
      wrap.querySelector('[data-quiz-action=clear]').hidden = true;
      return;
    }
    const question = '第' + (Number(row.dataset.quizQuestion) + 1) + '题';
    const active = fields[saved?.active] ? saved.active : 0;
    const strip = document.createElement('div');
    strip.className = 'quiz-slots';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', question + '切换空位');
    const slots = fields.map((field, i) => {
      const label = '第' + (i + 1) + '空';
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.dataset.inkPlaceholder = i;
      marker.textContent = label;
      field.after(marker);
      field.placeholder = label;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.dataset.quizSlot = i;
      tab.innerHTML = label + '<small></small>';
      strip.append(tab);
      return { field, marker, tab, lines: [] };
    });
    wrap.before(strip);
    wrap.style.setProperty('--art-quiz-pad-height', '170px');
    wrap.insertAdjacentHTML('afterbegin', '<div class="quiz-ink-heading"><strong data-ink-target aria-live="polite"></strong><span data-ink-count></span></div>');
    blankGroups.set(row, { question, slots, active, strip, wrap, canvas: wrap.querySelector('canvas') });
  }

  function storeInk(group) {
    const pad = group.canvas.__hwController;
    if (!pad) return;
    const slot = group.slots[group.active];
    slot.lines = pad.getStrokes();
    slot.size = pad.getSize();
  }

  function blankStatus(row) {
    const group = blankGroups.get(row);
    const { question, slots, active, strip, wrap, canvas } = group;
    const typing = row.dataset.channel === 'type';
    const pad = canvas.__hwController;
    let count = 0;
    let parked = 0;
    for (const [i, slot] of slots.entries()) {
      const { field, marker, tab } = slot;
      const selected = i === active;
      const ink = selected && pad ? !pad.isEmpty() : slot.lines.length > 0;
      const text = !!field.value.trim();
      const done = typing ? text : ink;
      if (done) count++;
      if (typing ? ink : text) parked++;
      const label = done ? (typing ? '已输入' : '已手写') : '未作答';
      if (tab.lastElementChild.textContent !== label) tab.lastElementChild.textContent = label;
      field.toggleAttribute('data-current', selected);
      marker.setAttribute('aria-label', question + ' · 第' + (i + 1) + '空，' + label);
      for (const el of [marker, tab]) {
        el.setAttribute('aria-pressed', String(selected));
        el.toggleAttribute('data-answered', done);
      }
    }
    group.count = count;
    group.parked = parked;
    const target = question + ' · 第' + (active + 1) + '空';
    const heading = wrap.querySelector('[data-ink-target]');
    if (heading.textContent !== '当前作答：' + target) heading.textContent = '当前作答：' + target;
    canvas.setAttribute('aria-label', target + '手写区');
    wrap.querySelector('[data-ink-count]').textContent = '已写 ' + count + ' / ' + slots.length;
    for (const btn of wrap.querySelectorAll('[data-quiz-action]')) {
      btn.disabled = !pad || pad.isEmpty();
      btn.title = btn.textContent + ' · ' + target;
    }
    strip.hidden = slots.length === 1;
    const note = row.querySelector('[data-channel-note]');
    const source = typing ? '本卡提交文字' : '本卡提交手写';
    const other = typing ? '手写' : '文字';
    const hint = typing ? '点选空位输入答案' : row.dataset.channel === 'touch' ?
      '单指书写，画布外滑动翻页' : '用笔或鼠标写，手指可翻页';
    note.textContent = source + ' · ' + (parked ? parked + ' 空' + other + '仅保留草稿' : hint);
    if (typing && slots.length === 1) note.textContent += count ? ' · 已输入' : ' · 未作答';
    return count === slots.length;
  }

  function chooseBlank(state, row, i, focus = true) {
    const group = blankGroups.get(row);
    const slot = group?.slots[i];
    if (!slot || state.busy || state.confirming) return;
    if (group.active !== i) {
      storeInk(group);
      group.active = i;
      group.canvas.__hwController?.setStrokes(slot.lines, slot.size);
      updateProgress(state, row);
    }
    revealTab(group);
    if (!focus) return;
    if (row.dataset.channel === 'type') {
      slot.field.focus({ preventScroll: true });
      slot.field.scrollIntoView({ block: 'nearest' });
    } else {
      group.wrap.scrollIntoView({ block: 'nearest' });
    }
  }

  function revealTab({ slots, active, strip }) {
    const tab = slots[active].tab;
    const bounds = tab.getBoundingClientRect();
    const area = strip.getBoundingClientRect();
    if (bounds.left < area.left || bounds.right > area.right) {
      strip.scrollLeft += bounds.left - area.left - (area.width - bounds.width) / 2;
    }
  }

  // Keep the existing flat [x,y,w] draft and one size per card. Lay out
  // the groups vertically for older readers, and record exact boundaries.
  function saveBlanks(group, id, inkSlots, strokes, sizes) {
    storeInk(group);
    const { slots, active } = group;
    const counts = slots.map(slot => slot.lines.length);
    if (slots.length > 1) inkSlots[id] = { active, counts };
    if (!counts.some(Boolean)) return;
    const [width, height] = slots.find(slot => slot.lines.length).size;
    const lane = Math.min(height, Math.floor(10000 / slots.length));
    sizes[id] = [width, lane * slots.length];
    strokes[id] = slots.flatMap(({ lines, size }, i) => lines.map(line =>
      line.points.map(({ x, y, w }) => [x * width / size[0], (i + y / size[1]) * lane, w || 2].map(round))));
  }

  const round = n => Math.round(n * 10000) / 10000;

  function restoreBlanks(group, pad, draft, id) {
    const { slots, active } = group;
    const lines = draft.strokes[id];
    if (!lines.length) return;
    const [width, height] = draft.sizes?.[id] || pad.getSize();
    const lane = height / slots.length;
    const counts = slots.length === 1 ? [lines.length] : draft.inkSlots[id].counts;
    let start = 0;
    slots.forEach((slot, i) => {
      slot.size = [width, lane];
      slot.lines = lines.slice(start, start + counts[i]).map(line => ({
        points: line.map(([x, y, w]) => ({ x, y: y - i * lane, w }))
      }));
      start += counts[i];
    });
    pad.setStrokes(slots[active].lines, slots[active].size);
  }

  function channelFor(state,row){
    return row.dataset.channel||(state.config.inputMode==='pen'?'pen':'type');
  }
  function mountPad(state,row,channel){
    const canvas=row.querySelector('canvas');
    if(!canvas)return;
    if(canvas.__hwController)return canvas.__hwController;
    const pad=window.MingshiHandwritingPad?.mount(canvas,{modeBar:false,inputMode:channel});
    if(pad)state.pads.push(pad);
    return pad;
  }
  function selectChannel(state,row,channel,changed=false){
    if(!row||!['touch','pen','type'].includes(channel))return;
    const wrap=row.querySelector('.art-quiz-pad');
    if(!wrap)return;
    if (changed) state.voice?.stop();
    const typing=channel==='type';
    wrap.hidden=typing;
    const pad=typing?null:mountPad(state,row,channel);
    if(!typing&&!pad){
      status(state,'手写板暂时不可用，已切换为文字输入。',true);
      return selectChannel(state,row,'type',changed);
    }
    row.dataset.channel=channel;
    for(const btn of row.querySelectorAll('button[data-channel]'))
      btn.setAttribute('aria-pressed',String(btn.dataset.channel===channel));
    for(const field of row.querySelectorAll('input:not([type=file]),textarea')){
      field.disabled=!typing;
      if(field.hasAttribute('data-blank')){
        if(!field.nextElementSibling?.matches('[data-ink-placeholder]')){
          const blank=document.createElement('span');
          blank.className='art100d-blank';blank.dataset.inkPlaceholder='';
          blank.textContent='（'+(Number(field.dataset.blank)+1)+'）';field.after(blank);
        }
        field.nextElementSibling.hidden=typing;
      }
      field.hidden=!typing;
      const label=field.closest('[data-quiz-typed-label]');if(label)label.hidden=!typing;
    }
    const group = blankGroups.get(row);
    for (const hint of row.querySelectorAll('.art-quiz-voice-hint,.art-voice-bar')) hint.hidden = !typing;
    const note=row.querySelector('[data-channel-note]');
    note.textContent=typing?'本题提交文字或选项，保留已有笔迹。':channel==='touch'?
      '本题提交手写。用一根手指写，在画布外滑动翻页。':'本题提交手写。用笔或鼠标写，手指可翻页。';
    if (!typing && row.hasAttribute('data-whole-draft')) {
      note.textContent = '第' + (Number(row.dataset.quizQuestion) + 1) + '题 · 旧版整卡笔迹已保护。可继续标号书写，或切换文字输入。';
    }
    if(!typing){pad.setInputMode(channel);pad.resize();}
    if (group && !changed) blankStatus(row);
    if(changed){
      updateProgress(state,row);
      if (group) chooseBlank(state, row, group.active);
      else if (typing) row.querySelector('input,textarea')?.focus({preventScroll:true});
    }
    if (group) revealTab(group);
  }

  async function ask(state, options) {
    if (state.confirming || state.busy) return false;
    state.confirming = true;
    try {
      const ok = window.MrxuDialogs
        ? await window.MrxuDialogs.ask(options)
        : window.confirm(options.title + '\n' + options.detail) && (!options.destructive || window.confirm('再次确认 · ' + options.detail));
      return ok && current === state && state.dialog.open;
    } finally { state.confirming = false; }
  }

  function filled(value) {
    return Array.isArray(value) ? value.length > 0 && value.every(part => part.trim()) : !!value.trim();
  }

  function draftSnapshot(state) {
    const { config, attempt } = state;
    const answers = Object.create(null);
    const strokes = Object.create(null);
    const inkSlots = Object.create(null);
    const channels=Object.create(null),sizes=Object.create(null);
    for (const row of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = attempt.items[Number(row.dataset.quizQuestion)];
      const pad = row.querySelector('canvas')?.__hwController;
      const group = blankGroups.get(row);
      if (group) saveBlanks(group, item.id, inkSlots, strokes, sizes);
      else if (pad && !pad.isEmpty()) {
        const size=pad.getSize?.();
        if(size)sizes[item.id]=size;
        strokes[item.id] = pad.getStrokes().map(line => line.points.map(({ x, y, w }) =>
          [x, y, w || 2].map(round)));
      }
      if(config.submitInk)channels[item.id]=channelFor(state,row);
      answers[item.id] = config.readAnswer(row, item);
    }
    return { attemptId: attempt.attemptId, inputMode: config.inputMode, revision: state.revision, answers, strokes,
      ...(config.submitInk ? { channels, sizes } : {}), ...(Object.keys(inkSlots).length ? { inkSlots } : {}) };
  }

  function restoreDraft(state) {
    const draft = state.attempt.draft;
    state.unconfirmed = null;
    state.dialog.querySelector('[data-quiz-conflict]').hidden = true;
    state.revision = draft?.revision || 0;
    state.dirty = false;
    if (!draft) return;
    for (const row of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = state.attempt.items[Number(row.dataset.quizQuestion)];
      const strokes = draft.strokes?.[item.id];
      const pen = row.querySelector('canvas')?.__hwController||
        (state.config.submitInk&&strokes&&mountPad(state,row,'pen'));
      const group = blankGroups.get(row);
      if (group && pen && Array.isArray(strokes)) restoreBlanks(group, pen, draft, item.id);
      else if (pen && Array.isArray(strokes)) pen.setStrokes(strokes.map(line => ({
        points: line.map(([x, y, w]) => ({ x, y, w }))
      })),draft.sizes?.[item.id]);
      const answer = draft.answers?.[item.id];
      if (typeof answer === 'string' || Array.isArray(answer)) {
        row.querySelectorAll('input:not([type=file]),textarea').forEach((input, index) => {
          if (['checkbox', 'radio'].includes(input.type)) input.checked = answer.includes(input.value);
          else input.value = Array.isArray(answer) ? answer[index] || '' : item.subquestionCount && index ? '' : answer;
        });
      }
      updateProgress(state, row, false);
    }
    status(state, '已恢复草稿 · ' + new Date(draft.savedAt).toLocaleString('zh-CN'));
  }

  const sameDraft = (a,b) => !!a && !!b &&
    ['inputMode','answers','channels','strokes','sizes','inkSlots'].every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
  const recitation = state => state.config.course === '100d';
  const conflict409 = error => error.status === 409 || error.code === 'draft_conflict';

  function summaryOf(state, draft) {
    const lines = [];
    let count = 0;
    state.attempt.items.forEach(({id}, i) => {
      const values = draft?.answers?.[id] || [];
      const ink = draft?.inkSlots?.[id]?.counts || [draft?.strokes?.[id]?.length];
      const typing = (draft?.channels?.[id] || draft?.inputMode) === 'type';
      for (let j = 0; j < Math.max(values.length, ink.length); j++) {
        const text = String(values[j] ?? '').trim();
        if (typing ? text : ink[j]) count++;
        if (text || ink[j]) lines.push('第' + (i+1) + '题 第' + (j+1) + '空 · ' + text + (ink[j] ? '【手写请截图】' : ''));
      }
      if (draft?.photos?.[id]) lines.push('第' + (i+1) + '题【照片请另存】');
      if (draft?.gaveUp?.includes(id)) lines.push('第' + (i+1) + '题【标记不会】');
    });
    return { count, text: lines.join('\n') };
  }

  function localSheet(state) {
    return { ...draftSnapshot(state), photos: Object.fromEntries(state.uploadedPhotos), gaveUp:[...state.gaveUp], savedAt: new Date().toISOString() };
  }

  // Each open page owns a separate key. Two tabs must not erase each other's offline edits.
  function backup(state) {
    if (!recitation(state) || !state.attempt) return;
    try {
      if (!state.localKey) throw Error();
      localStorage.setItem(state.localKey, JSON.stringify(localSheet(state)));
      state.backupFailed = false;
    } catch {
      state.backupFailed = true;
    }
    const warning = state.dialog.querySelector('[data-backup-warning]');
    if (warning) warning.hidden = !state.backupFailed;
    return !state.backupFailed;
  }

  function initRecovery(state) {
    const { attempt, config } = state;
    if (state.logAttempt !== attempt.attemptId) {
      Object.assign(state,{logAttempt:attempt.attemptId, reported:false, recentFailure:0, recentRetry:0});
    }
    Object.assign(state,{blocked:false, acknowledged:attempt.draft, lastSave:Date.parse(attempt.draft?.savedAt),
      localKey:null, backupFailed:false, copies:[], comparison:null});
    if (!recitation(state) || !config.owner || !attempt.attemptId) return;
    const prefix = storageKey(config, attempt) + '/rescue/';
    try {
      state.localKey = prefix + crypto.randomUUID();
      for (const key of Object.keys(localStorage).filter(k => k.startsWith(prefix))) {
        try {
          const raw = localStorage.getItem(key), sheet = JSON.parse(raw);
          if (sheet?.attemptId !== attempt.attemptId || !attempt.items.every(it => Array.isArray(sheet.answers?.[it.id]))) continue;
          state.copies.push({key,raw,sheet});
        } catch {}
      }
    } catch { state.dialog.querySelector('[data-backup-warning]').hidden = false; }
    state.copies.sort((a,b) => Date.parse(b.sheet.savedAt) - Date.parse(a.sheet.savedAt));
    const menu = state.dialog.querySelector('[data-rescue]');
    state.copies.forEach(({sheet}, index) => {
      if (sameDraft(sheet,attempt.draft) && !sheet.gaveUp?.length && !Object.keys(sheet.photos || {}).length) return;
      const entry = document.createElement('details');
      const label = document.createElement('summary');
      label.textContent = '发现本机副本 · 已答 ' + summaryOf(state,sheet).count + ' 空 · ' + new Date(sheet.savedAt).toLocaleString('zh-CN') + '，点此核对恢复';
      entry.append(label);
      entry.insertAdjacentHTML('beforeend',button('恢复本机副本','recover-'+index));
      const text = document.createElement('pre');
      text.style.whiteSpace = 'pre-wrap';
      text.style.overflowWrap = 'anywhere';
      text.textContent = summaryOf(state,sheet).text;
      entry.append(text);
      menu.prepend(entry);
    });
  }

  async function recoverCopy(state, index) {
    const saved = state.copies[index]?.sheet;
    if (!saved || !await ask(state,{title:'恢复本机副本？', detail:'仅替换当前页面输入。先保留现有输入并核对云端，版本不同不会自动覆盖。',accept:'恢复到本页'})) return;
    if (state.saving) await state.saving.catch(()=>{});
    if (!state.attempt || !state.dialog.open) return;
    if ((state.dirty || state.uploadedPhotos.size || state.gaveUp.size) && !backup(state)) return;
    clearTimeout(state.draftTimer);
    const cloud = state.acknowledged, version = state.revision;
    const original = state.attempt.draft;
    state.attempt.draft = saved;
    renderAttempt(state);
    state.attempt.draft = original;
    state.acknowledged = version === saved.revision ? cloud : null;
    state.lastSave = Date.parse(cloud?.savedAt);
    state.uploadedPhotos = new Map(Object.entries(saved.photos || {}));
    state.gaveUp = new Set(saved.gaveUp || []);
    for (const row of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const id = state.attempt.items[Number(row.dataset.quizQuestion)].id;
      const photo = state.uploadedPhotos.get(id), preview = row.querySelector('[data-photo-preview]');
      if (photo && preview) {
        preview.hidden = false;
        preview.innerHTML = '<img src="'+esc(photo)+'" alt="本机照片">'+button('移除照片','remove-photo');
      }
      const mark = row.querySelector('[data-quiz-action="give-up"]');
      if (mark && state.gaveUp.has(id)) {
        row.setAttribute('data-gave-up','1');
        mark.setAttribute('aria-pressed','true');
        mark.textContent='已标「不会」（点此取消）';
      }
      updateProgress(state,row,false);
    }
    state.dirty = true;
    pauseDraft(state,'本机副本已恢复，请保存本页答案并重新核对。');
  }

  async function copyAnswers(state) {
    const text = summaryOf(state,localSheet(state)).text;
    const msg = state.dialog.querySelector('[data-copy-message]');
    if (!text) { msg.textContent='还没有填写答案。'; return; }
    try {
      await navigator.clipboard.writeText(text);
      msg.textContent='已复制文字答案，手写或照片请另存。';
    } catch {
      const field = state.dialog.querySelector('[data-copy-field]');
      field.hidden=false;
      field.value=text;
      field.focus(); field.select();
      msg.textContent='请长按选中文字复制，手写或照片请另存。';
    }
  }

  function leaveWarning(state, abandoning) {
    const unsynced = state.blocked || state.dirty || state.saving || state.unconfirmed || state.uploadedPhotos.size || state.gaveUp.size;
    const ok = backup(state);
    return (unsynced ? '本机有未同步作答。' : '') +
      (ok ? '本机副本会保留在此浏览器。' : '本机副本保存失败！') +
      (abandoning ? '放弃后不能继续本卷，云端仅归档最后已保存的草稿。' : '返回会关闭本页，重新打开同一份未完成答卷可核对副本。') +
      '建议先复制文字，手写或照片请另存。';
  }

  function pauseDraft(state, message) {
    clearTimeout(state.draftTimer);
    state.blocked = true;
    backup(state);
    const row = state.dialog.querySelector('[data-quiz-conflict]');
    row.innerHTML = button('保存本页答案并重新核对','recheck') + button('返回任务核对记录','return');
    row.hidden=false;
    status(state,message,true);
  }

  function logFirstConflict(state, server, remote) {
    if (state.reported) return;
    state.reported = true;
    const now=state.conflictAt;
    let session=state.localKey?.slice(-36,-28);
    try {
      const alias=sessionStorage.getItem('art-quiz/log-alias');
      if (/^[a-f0-9]{8}$/.test(alias)) session=alias;
      else if (session) sessionStorage.setItem('art-quiz/log-alias',session);
    } catch {}
    const info={at:new Date(now).toISOString(), session,
      clientRevision:state.revision, serverRevision:remote?.revision ?? (server==='active'?0:null), state:server,
      sinceSaveMs:Number.isFinite(state.lastSave)?Math.max(0,now-state.lastSave):null,
      recentTimeoutOrFailure:now-state.recentFailure<60000, recentRetry:now-state.recentRetry<60000};
    console.warn('[quiz-409]', JSON.stringify(info));
    try { localStorage.setItem('art-quiz/last-409', JSON.stringify(info)); } catch {}
  }

  // Read-only until identity, writeability, and every answer/ink field agree.
  async function reconcile(state, sent, error, allowRetry=true) {
    const attempt = state.attempt;
    if (error && conflict409(error)) state.conflictAt=Date.now();
    state.comparison=null;
    pauseDraft(state,'已暂停同步，正在核对云端答卷…');
    let active, server='unknown', remote;
    try {
      active = (await state.config.request('quiz/active')).activeQuiz;
      if (active?.attemptId === attempt.attemptId && !active.submitted && !active.result && (!active.state || active.state==='active')) {
        server='active';
        remote=active.draft;
      } else {
        server='inactive';
        if (active?.attemptId === attempt.attemptId && active.submitted) server='submitted';
        else if (!active) {
          const result = await requestResult(state,attempt.attemptId);
          if (result?.attemptId===attempt.attemptId && Array.isArray(result.items)) server='submitted';
        }
      }
    } catch {} finally {
      if (error && conflict409(error)) logFirstConflict(state,server,remote);
    }
    if (state.attempt!==attempt || !state.dialog.open) return false;
    const compare = state.dialog.querySelector('[data-compare]');
    compare.hidden=true;
    const version=remote?.revision ?? 0;
    const local=localSheet(state);
    const same=Number.isSafeInteger(version) && version>=state.revision && (
      (!remote && state.revision===0) || sameDraft(remote,state.acknowledged) ||
      sameDraft(remote,local) || sameDraft(remote,sent) || sameDraft(remote,state.unconfirmed));
    if (server==='active' && same && allowRetry && (!error || version>state.revision)) {
      state.revision=version;
      state.acknowledged=remote;
      state.unconfirmed=null;
      state.blocked=false;
      state.recentRetry=Date.now();
      state.dialog.querySelector('[data-quiz-conflict]').hidden=true;
      return true;
    }
    const n=summaryOf(state,local), m=summaryOf(state,remote);
    let message = '本机已答 '+n.count+' 空，';
    if (server==='active') {
      message+='云端已保存 '+m.count+' 空。已暂停同步，请展开核对两份答案。';
      compare.querySelector('pre').textContent='本机\n'+n.text+'\n\n云端\n'+(m.text || '暂无已填答案');
      compare.hidden=false;
      const typed = sheet => sheet && !Object.keys(sheet.strokes || {}).length &&
        !Object.keys(sheet.photos || {}).length && !sheet.gaveUp?.length &&
        attempt.items.every(({id}) => (sheet.channels?.[id] || sheet.inputMode)==='type' && Array.isArray(sheet.answers?.[id]));
      if (typed(remote) && typed(local) && version>state.revision &&
          attempt.items.every(({id}) => remote.answers[id].length===local.answers[id].length)) {
        state.comparison={remote,local};
      }
      compare.querySelector('button').hidden=!state.comparison;
    } else message+= server==='submitted' ? '云端已交卷。请先复制，再返回核对结果。' :
      server==='inactive' ? '云端已无此活动卷，请先复制并返回核对。' : '暂时无法核对云端，请联网后重试。';
    status(state,message,true);
    return false;
  }

  // Explicit, text-only merge. Never replace a filled cloud blank. The next
  // write still uses the revision that was actually reviewed.
  async function fillCloudBlanks(state) {
    const pair=state.comparison;
    if (!pair || !sameDraft(localSheet(state),pair.local) || state.uploadedPhotos.size || state.gaveUp.size)
      return status(state,'本页内容已变化，请重新核对。',true);
    if (!await ask(state,{title:'保留云端已填答案？',detail:'不同的空以云端为准，只用本机答案补空白。原本机副本保留，请检查后再保存。',accept:'合并到本页',destructive:true})) return;
    if (pair!==state.comparison || !backup(state)) return;
    state.localKey=storageKey(state.config,state.attempt)+'/rescue/'+crypto.randomUUID();
    for (const row of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const {id}=state.attempt.items[Number(row.dataset.quizQuestion)];
      row.querySelectorAll('input[data-blank],textarea[data-blank]').forEach(field => {
        const answer=pair.remote.answers[id][Number(field.dataset.blank)];
        if (answer?.trim()) { field.value=answer; fitBlankWidth(field); }
      });
      updateProgress(state,row,false);
    }
    state.comparison=null;
    state.dialog.querySelector('[data-compare]').hidden=true;
    state.revision=pair.remote.revision;
    state.acknowledged=pair.remote;
    state.unconfirmed=null;
    state.dirty=true;
    pauseDraft(state,'已合并到本页，尚未上传。检查后请点「保存本页答案并重新核对」。');
  }

  // A connection may fail after the server stored this exact snapshot.
  // Never adopt an arbitrary newer revision or replace the current inputs.
  async function checkUnconfirmed(state) {
    const sent = state.unconfirmed;
    if (!sent) return;
    const { activeQuiz: active } = await state.config.request('quiz/active');
    if (state.unconfirmed !== sent || state.attempt?.attemptId !== sent.attemptId) return;
    state.unconfirmed = null;
    const saved = active?.draft;
    if (active?.attemptId !== sent.attemptId || saved?.revision !== sent.revision + 1 ||
        !['inputMode', 'answers', 'channels', 'strokes', 'sizes', 'inkSlots'].every(key =>
          JSON.stringify(saved[key]) === JSON.stringify(sent[key]))) return;
    state.revision = saved.revision;
    state.acknowledged = saved;
    state.lastSave = Date.now();
    return saved;
  }

  async function syncDraft(state) {
    clearTimeout(state.draftTimer);
    const attempt = state.attempt;
    while (state.saving) await state.saving;
    // A debounce or visibility save queued behind a previous request may
    // wake after submit has taken ownership of the answer sheet.
    if (state.busy || state.blocked || !attempt || attempt !== state.attempt || !state.dirty || !state.dialog.open) return;
    const snapshot = draftSnapshot(state);
    state.dirty = false;
    state.saving = (async () => {
      try {
        let data;
        try {
          if (state.unconfirmed) {
            await checkUnconfirmed(state);
            snapshot.revision = state.revision;
          }
          for (let retry=0; ; retry++) {
            try {
              data = await state.config.request('quiz/draft', snapshot);
              if (data?.revision !== snapshot.revision + 1) throw new Error('草稿同步未完成。');
              break;
            } catch (error) {
              if (!recitation(state) || !conflict409(error)) throw error;
              if (!await reconcile(state,snapshot,error,retry===0)) { state.dirty=true; return; }
              snapshot.revision=state.revision;
              if (sameDraft(snapshot,state.acknowledged)) { data=state.acknowledged; break; }
            }
          }
        } catch (error) {
          if (state.unconfirmed || state.config.course !== '100d' || (error.status && error.status < 500)) throw error;
          state.recentFailure=Date.now();
          state.unconfirmed = snapshot;
          data = await checkUnconfirmed(state);
          if (!data) throw error;
        }
        if (attempt !== state.attempt || !state.dialog.open) return;
        state.revision = data.revision;
        state.acknowledged = { ...snapshot, revision:data.revision, savedAt:data.savedAt };
        state.lastSave=Date.now();
        if (recitation(state)) {
          backup(state);
          state.dialog.querySelector('[data-quiz-conflict]').hidden=true;
        }
        status(state, '草稿已同步 · ' + new Date(data.savedAt).toLocaleTimeString('zh-CN'));
        if (recitation(state) && state.dirty && !state.busy) {
          clearTimeout(state.draftTimer);
          state.draftTimer=setTimeout(()=>flushDraft(state),420);
        }
      } catch (error) {
        state.dirty = true;
        throw error;
      } finally {
        state.saving = null;
      }
    })();
    await state.saving;
  }

  function flushDraft(state) {
    if (state.busy || state.blocked || !state.attempt) return;
    void syncDraft(state).catch(error => {
      if (!state.dialog.open || !state.attempt) return;
      if (recitation(state)) pauseDraft(state,error.message || '草稿未同步，请联网后重新核对。');
      else if (error.code === 'draft_conflict') conflict(state, error);
      else status(state, error.message || '草稿未同步，请检查网络后重试。', true);
    });
  }

  function updateProgress(state, control, changed = true) {
    if (control?.matches?.('input[data-blank]')) fitBlankWidth(control);
    const row = control.closest('[data-quiz-question]');
    if (!row || !state.attempt || !row.isConnected) return;
    if (changed) {
      state.dirty = true;
      clearTimeout(state.draftTimer);
      backup(state);
      if (!state.blocked) state.draftTimer = setTimeout(() => flushDraft(state), 420);
    }
    const item = state.attempt.items[Number(row.dataset.quizQuestion)];
    const pen = channelFor(state,row)!=='type' && state.config.submitInk;
    const pad = pen && row.querySelector('canvas')?.__hwController;
    if (row.hasAttribute('data-whole-draft')) {
      row.querySelector('[data-quiz-action=undo]').disabled = !pad || pad.getStrokeCount() <= Number(row.dataset.wholeDraft);
    }
    const complete = state.gaveUp.has(item.id) || (pen && state.uploadedPhotos.has(item.id)) || (blankGroups.has(row) ? blankStatus(row) :
      pen ? (pad && !pad.isEmpty()) : filled(state.config.readAnswer(row, item)));
    row.toggleAttribute('data-filled', !!complete);
    updateSummary(state);
  }

  function updateSummary(state) {
    const progress = state.dialog.querySelector('[data-quiz-progress]');
    const rows = [...state.dialog.querySelectorAll('[data-quiz-question]')];
    const groups = rows.map(row => blankGroups.get(row));
    const next = groups.every(Boolean) ?
      '已答 ' + groups.reduce((n, g) => n + g.count, 0) + ' / ' + groups.reduce((n, g) => n + g.slots.length, 0) + ' 空' :
      '已作答 ' + rows.filter(row => row.hasAttribute('data-filled')).length + ' / ' + state.attempt.items.length;
    if (progress && progress.textContent !== next) progress.textContent = next;
  }

  function renderMissedHint(item) {
    const hint = item?.missedPointHints;
    if (!hint) return '';
    if (item.subquestionCount && hint.positions?.length) return `<p class="art-quiz-missed-hint" role="note">上次漏点 · ${esc(hint.positions.map(i => '第 ('+i+') 问').join('、'))}，请闭卷补齐。</p>`;
    const positions = Array.isArray(hint.positions) && hint.positions.length
      ? `第 ${hint.positions.join('、')} 个要点`
      : Array.isArray(hint.blankIndexes) && hint.blankIndexes.length
        ? `第 ${hint.blankIndexes.map(i => i + 1).join('、')} 空`
        : `${hint.count || 0} 个要点`;
    const totalNote = hint.totalCount ? `（共 ${hint.totalCount} 点）` : '';
    return `<p class="art-quiz-missed-hint" role="note">上次复盘提示：漏背${esc(positions)}${esc(totalNote)}，本次闭卷请重点补齐。</p>`;
  }

  function renderAttempt(state) {
    const { attempt, config } = state;
    clearInterval(state.cooldownTimer);
    state.cooldownTimer = null;
    state.uploadedPhotos.clear();
    state.gaveUp.clear();
    if (attempt.draft?.inputMode) config.inputMode = attempt.draft.inputMode;
    const usePen = config.inputMode === 'pen';
    const sendInk = usePen && config.submitInk;
    const allowHumanities = Boolean(config.humanitiesSelfCheck);
    const guide = sendInk ? config.penGuide || '逐题手写作答，提交整份答卷后查看对错。' :
      '按题目顺序作答，提交整份答卷后查看对错。';
    destroyPads(state);
    targetBody(state).innerHTML = `<p class="art-quiz-meta">${guide}</p>
      ${recitation(state) ? `<div data-rescue>
        <strong data-backup-warning hidden>本机空间不足或存储不可用，请复制答案并截图。</strong>
        <details data-compare hidden><summary>核对本机和云端答案</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
          ${button('保留云端已填，只补空白','merge-blanks')}</details>
        ${button('一键复制全部已填答案','copy-answers')} <span data-copy-message role="status"></span>
        <textarea aria-label="已填答案" data-copy-field hidden readonly></textarea></div>` : ''}
      <fieldset class="art-quiz-fieldset" data-quiz-fields>
        <ol class="art-quiz-list">${attempt.items.map((item, index) => {
          const isGiveUp = state.gaveUp.has(item.id);
          const showVoiceHint = Boolean(item.longSubjective);
          const showGiveUp = allowHumanities || Boolean(item.humanitiesSubjective || item.subquestionCount);
          return `<li class="art-quiz-item" data-quiz-question="${index}" ${isGiveUp ? 'data-gave-up="1"' : ''}><h3>${config.course === '100d' ? '第' + (index + 1) + '题' :
            '第 ' + esc(item.sequence ?? index + 1) + ' ' + config.unit}
            ${config.course === '100d' && item.sequence != null && item.sequence !== index + 1 ? '<small>原卡 ' + esc(item.sequence) + '</small>' : ''}
            <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${renderMissedHint(item)}
          ${window.MingshiV2Components.ArtLearning?.flagButton(config.course)||''}
          ${showVoiceHint ? '<p class="art-quiz-voice-hint">可直接点键盘麦克风口述作答，说完核对错字再交</p>' : ''}
          ${config.renderQuestion(item, index, true, false)}
          ${showGiveUp ? `<div class="art-quiz-giveup-row"><button type="button" class="v2-btn v2-btn-sm art-quiz-giveup-btn" data-quiz-action="give-up" aria-pressed="${isGiveUp}">${isGiveUp ? '已标「不会」（点此取消）' : '不会（交卷看标答）'}</button></div>` : ''}
          ${config.submitInk ? channelPicker(item,item.sequence ?? index + 1,config.unit,showGiveUp) :
            usePen ? padMarkup(item, item.sequence ?? index + 1, config.unit, showGiveUp) : ''}</li>`;
        }).join('')}</ol>
      </fieldset><footer class="art-quiz-actions art-quiz-footer">
        <span class="art-quiz-progress" data-quiz-progress role="status">已作答 0 / ${attempt.items.length}</span>
        <small class="art-quiz-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> 核对答卷</small>
        ${button('提交答卷并查看对错', 'submit', { primary: true })}</footer>`;
    if(config.submitInk) {
      for(const row of state.dialog.querySelectorAll('[data-quiz-question]')){
        const item=attempt.items[Number(row.dataset.quizQuestion)];
        const saved=attempt.draft?.channels?.[item.id];
        bindBlanks(state, row, item);
        selectChannel(state,row,saved||(sendInk?'pen':'type'));
      }
    }else if (usePen) {
      for (const canvas of state.dialog.querySelectorAll('[data-hw-canvas]')) {
        const pad = window.MingshiHandwritingPad?.mount(canvas);
        if (pad) state.pads.push(pad);
      }
    }
    restoreDraft(state);
    initRecovery(state);
    state.voice?.destroy();
    state.voice = window.MingshiV2Components.VoiceInput?.mount(state.dialog);
    updateSummary(state);
    addFormulaTools(state, attempt.items);
    renderContent(state);
    exitButton(state);
    if (config.course === '100d') state.dialog.scrollTop = 0;
    else state.dialog.querySelector('[data-quiz-question]')?.scrollIntoView({ block: 'nearest' });
  }

  async function start(state, mode) {
    if (state.busy) return;
    const wasResult = Boolean(state.result);
    const clearResult = wasResult && state.config.clearResultDuringStart;
    const previousAttempt = state.result?.attemptId || null;
    state.busy = true;
    state.mode = mode;
    exitButton(state);
    if (!wasResult || clearResult) targetBody(state).innerHTML = skeleton;
    status(state);
    try {
      const params = query(state);
      params.set('mode', mode);
      if (state.config.short && mode==='initial') {
        params.set('short',state.config.short);
        params.set('page',String(state.config.page || 0));
      }
      if (mode === 'wrong_only' && previousAttempt) params.set('attemptId', previousAttempt);
      const data = await (state.config.startAttempt ? state.config.startAttempt(mode, previousAttempt) :
        state.config.request(`quiz?${params}`));
      if (!state.dialog.open) return;
      if (data?.report) return showResult(state, data.report);
      if (data?.submitted && data.attemptId) {
        const result = await requestResult(state, data.attemptId);
        if (state.dialog.open) showResult(state, result);
        return;
      }
      if (!data?.attemptId || !Array.isArray(data.items) || !data.items.length) throw new Error('当前没有可作答的题目。');
      state.attempt = data;
      if(state.config.course==='weekly')window.MingshiV2Components.ArtLearning?.refresh();
      state.result = null;
      rememberMode(state);
      status(state);
      renderAttempt(state);
    } catch (error) {
      if (state.dialog.open) {
        status(state, error.message || '打开答卷失败，请重试。', true);
        if (!wasResult) targetBody(state).innerHTML = `<div class="art-quiz-actions">
          ${button('重新打开答卷', 'restart', { primary: true })}${button('查看过关结果', 'view-result')}</div>`;
        else if (clearResult) renderResult(state);
      }
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  async function viewResult(state, attemptId) {
    if (state.busy) return;
    state.busy = true;
    exitButton(state);
    status(state, '正在读取过关结果…');
    try {
      const result = await requestResult(state, attemptId);
      if (state.dialog.open) showResult(state, result);
    } catch (error) {
      if (state.dialog.open) {
        status(state, error.status === 404 ? '该科还没有已提交的在线答卷。' : error.message || '读取结果失败。', true);
        targetBody(state).innerHTML = `<div class="art-quiz-actions">${button('返回今日任务', 'return', { primary: true })}</div>`;
      }
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  async function handlePhotoSelect(state, input) {
    const file = input.files?.[0];
    const row = input.closest('[data-quiz-question]');
    if (!file || !row || !state.attempt) return;
    const item = state.attempt.items[Number(row.dataset.quizQuestion)];
    if (!item) return;
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      state.uploadedPhotos.set(item.id, dataUrl);
      const preview = row.querySelector('[data-photo-preview]');
      if (preview) {
        preview.hidden = false;
        preview.innerHTML = `<img src="${esc(dataUrl)}" alt="拍照上传作答预览">${button('移除照片', 'remove-photo')}`;
      }
      status(state, '已添加拍照作答，交卷后可立刻对照标答逐点自查。');
      backup(state);
      updateProgress(state, row, false);
    } catch (error) {
      status(state, error.message || '图片处理失败，请重试。', true);
    } finally {
      input.value = '';
    }
  }

  function compressPhotoToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('无法读取所选图片。'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('请上传有效的图片文件（PNG / JPEG）。'));
        img.onload = () => {
          const maxW = 1000;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', .84));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function collectAnswers(state) {
    const { attempt, config } = state;
    const answers = Object.create(null);
    const handwritingImages = Object.create(null);
    const gaveUpIds = [];
    let unanswered = 0;
    for (const element of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = attempt.items[Number(element.dataset.quizQuestion)];
      if (state.gaveUp.has(item.id)) {
        gaveUpIds.push(item.id);
        answers[item.id] = Array.from({ length: item.subquestionCount || item.blankCount || 1 }, () => '不会');
        continue;
      }
      if (state.uploadedPhotos.has(item.id) && channelFor(state,element) !== 'type') {
        handwritingImages[item.id] = state.uploadedPhotos.get(item.id);
        continue;
      }
      if (config.submitInk&&channelFor(state,element)!=='type') {
        const pad = element.querySelector('canvas')?.__hwController;
        if (!pad) throw new Error('手写板没有载入，请重新打开本次答卷。');
        const group = blankGroups.get(element);
        if (group && group.slots.length > 1) {
          storeInk(group);
          if (group.slots.some(slot => !slot.lines.length)) unanswered++;
          if (group.slots.some(slot => slot.lines.length)) {
            handwritingImages[item.id] = window.MingshiHandwritingPad.numberedImage(group.slots);
          }
        } else if (pad.isEmpty()) unanswered++;
        else handwritingImages[item.id] = pad.toDataURL({ mimeType: 'image/png', maxWidth: 1000 });
      } else {
        const value = config.readAnswer(element, item);
        const complete = filled(value);
        if (!complete) unanswered++;
        answers[item.id] = value;
      }
    }
    return {
      unanswered,
      body: {
        attemptId: attempt.attemptId,
        answers,
        ...(Object.keys(handwritingImages).length ? { handwritingImages } : {}),
        ...(gaveUpIds.length ? { gaveUpIds } : {})
      }
    };
  }

  async function submit(state, control) {
    if (!state.attempt || state.busy || state.confirming) return;
    if (state.blocked && !state.unconfirmed) { state.dialog.scrollTop=0; return; }
    state.voice?.stop();
    let collected;
    try {
      collected = collectAnswers(state);
    } catch (error) {
      status(state, error.message, true);
      return;
    }
    const total = state.attempt.items.length;
    const unit = state.config.unit;
    const parked = [...state.dialog.querySelectorAll('[data-quiz-question]')].filter(row => blankGroups.get(row)?.parked);
    const detail = (parked.length ? '第' + parked.map(row => Number(row.dataset.quizQuestion) + 1).join('、') +
      '题还有其他方式的草稿。每题只提交当前方式的答案。\n' : '') +
      (state.config.course === '100d' ? '已完成 ' : '已作答 ') + (total - collected.unanswered) + ' / ' + total + ' ' + unit + '。' +
      (collected.unanswered ? '还有 ' + collected.unanswered + ' ' + unit + '未完成，有标准答案的未作答题计错。' : '已全部作答。') +
      '\n交卷后本次答案将锁定，可查看逐题反馈。';
    if (!await ask(state, { title: '确认提交答卷？', detail, accept: '确认交卷', cancel: '继续作答' })) {
      if (collected.unanswered) {
        const next = state.dialog.querySelector('[data-quiz-question]:not([data-filled])');
        const group = blankGroups.get(next);
        if (group) {
          chooseBlank(state, next, group.slots.findIndex(slot => !slot.tab.hasAttribute('data-answered')));
        } else {
          next?.scrollIntoView({ block: 'center' });
          next?.querySelector('input, textarea')?.focus({ preventScroll: true });
        }
      }
      return;
    }
    state.busy = true;
    exitButton(state);
    control.disabled = true;
    control.setAttribute('aria-busy', 'true');
    const fields = state.dialog.querySelector('[data-quiz-fields]');
    fields.disabled = true;
    status(state, '正在提交整份答卷…');
    try {
      clearTimeout(state.draftTimer);
      // Submission itself protects the current revision. It must remain
      // possible when the latest edit is larger than the draft-size budget.
      if (state.saving) await state.saving;
      if (state.blocked && (!state.unconfirmed || !await reconcile(state))) return;
      if (state.unconfirmed) await checkUnconfirmed(state);
      let result;
      for (let retry=0; ; retry++) {
        if (state.revision) collected.body.revision = state.revision;
        try {
          result = await state.config.request('submit', collected.body);
          break;
        } catch (error) {
          if (!recitation(state) || !conflict409(error)) throw error;
          if (!await reconcile(state,null,error,retry===0)) return;
        }
      }
      if (recitation(state) && result?.attemptId===collected.body.attemptId && result.submittedAtMs && Array.isArray(result.items)) {
        try {
          if (state.localKey) localStorage.removeItem(state.localKey);
          for (const {key,raw} of state.copies) if (localStorage.getItem(key)===raw) localStorage.removeItem(key);
        } catch {}
      }
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        state.submittedInk = collected.body.handwritingImages &&
          { attemptId: collected.body.attemptId, images: collected.body.handwritingImages };
        showResult(state, result);
      }
    } catch (error) {
      if (state.dialog.open) {
        if (recitation(state)) pauseDraft(state,error.message || '交卷未确认，请检查网络并核对。');
        else if (error.status === 409) conflict(state, error);
        else status(state, error.message || '提交失败，作答已保留。', true);
      }
    } finally {
      state.busy = false;
      fields.disabled = false;
      control.disabled = false;
      control.removeAttribute('aria-busy');
      if (state.dialog.open) exitButton(state);
    }
  }

  async function abandon(state) {
    state.voice?.stop();
    if (!state.attempt || !await ask(state, {
      title: '放弃本次作答？', detail: [state.config.title, state.config.periodLabel || 'Day ' + state.config.dayIndex, state.config.subjectLabel].filter(Boolean).join(' · ') + '\n' + (recitation(state) ? leaveWarning(state,true) : '本次 ' + state.attempt.items.length + ' ' + state.config.unit + '的未提交答案与手写内容将被清除，无法恢复。已提交的记录不受影响。'),
      cancel: '继续作答', accept: '放弃作答', destructive: true
    })) return;
    state.busy = true;
    exitButton(state);
    status(state, '正在退出闭卷答卷…');
    try {
      if (recitation(state)) {
        clearTimeout(state.draftTimer);
        if (state.saving) await state.saving.catch(()=>{});
        backup(state);
      }
      await state.config.request('quiz/abandon', { attemptId: state.attempt.attemptId });
      clearRememberedMode(state, state.attempt);
      state.attempt = null;
      if(state.config.course==='weekly')window.MingshiV2Components.ArtLearning?.refresh();
      if (state.dialog.open) returnToTask(state);
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '退出失败，请重试。', true);
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  function showResult(state, result) {
    window.MingshiV2Components.ArtLearning?.refresh();
    if (!result || !Array.isArray(result.items)) throw new Error('答卷结果暂不可用，请重试。');
    clearRememberedMode(state, state.attempt);
    state.attempt = null;
    state.dialog.querySelector('[data-quiz-conflict]').hidden = true;
    state.result = result;
    state.kpDrafts.clear();
    for (const item of result.items) {
      if (Array.isArray(item.keyPoints) && item.keyPoints.length) {
        state.kpDrafts.set(item.id, new Map(item.keyPoints.filter(pt => pt.hit).map(pt => [pt.id,'hit'])));
      }
    }
    state.selfWrong.clear();
    state.selfRight = new Set();
    for (const item of result.items) {
      if (item.graded !== false) continue;
      const saved = result.selfDecisions?.[item.id];
      if (saved === 'wrong') state.selfWrong.add(item.id);
      if (saved === 'right') state.selfRight.add(item.id);
    }
    state.filter = result.canSelfScore && result.items.some(item => item.graded === false) ? 'all' : state.resultFilter ||
      (!state.config.showAllResults && result.wrong > 0 && !result.items.some(item => item.graded === false) ? 'wrong' : 'all');
    state.resultFilter = null;
    destroyPads(state);
    status(state);
    state.revealedAt = Date.now();
    renderResult(state);
    exitButton(state);
    state.dialog.scrollTop = 0;
    state.dialog.querySelector('[data-quiz-action="filter-' + state.filter + '"]')?.focus({ preventScroll: true });
  }

  function answerValue(value, science) {
    // Only typeset unambiguous keyboard expressions. Keep prose and missing carets intact.
    const text = String(value);
    if (science && !text.includes('$') && (
      /^(?:\d+|[a-z])\s*\^\s*(?:[a-z0-9]|\{[a-z0-9]+\})(?:\s*[+-]\s*\d+)?$/iu.test(text) ||
      /^[a-z]\s*[⊆⊊⊂∈∉≠]\s*[a-z]$/iu.test(text) ||
      /^[+-]?\\?(?:sin|cos|tan|cot)\s*\([^)]+\)\s*=\s*[+-]?\\?(?:sin|cos|tan|cot)\s*[αβγθa-z]$/iu.test(text) ||
      /^[+-]?\\?(?:sin|cos|tan|cot)\s*[αβγθ]$/iu.test(text)
    )) {
      return '$' + esc(text) + '$';
    }
    return esc(text);
  }

  function answerMarkup(item, handwritingImage, science) {
    const parts = item.parts || [];
    if (!parts.length) return '';
    const positive = item.correct && parts.find(part => part.correct && part.feedback)?.feedback;
    const sheet = handwritingImage && parts.length > 1 && item.blankCount > 1;
    return `${sheet ? `<details><summary>查看本题手写原图（共 ${parts.length} 空）</summary>
      <img src="${esc(handwritingImage)}" alt="本题各空的手写作答"></details>` : ''}
      <dl class="art-quiz-answer-list">${parts.map((part, index) => `
      <div class="art-quiz-answer-row" ${part.correct === false ? 'data-wrong-answer' : part.correct === true ? 'data-correct-answer' : (item.graded === false || part.pendingReview) ? 'data-pending-answer' : ''}>
      <dt>${parts.length > 1 ? `第 ${index + 1} 空` : '作答'}</dt>
      <dd ${science && !handwritingImage && [part.submitted, part.expected].every(v => v && v.length <= 20) ? 'data-short-pair' : ''}>
        <div><strong>你的作答</strong>
        ${handwritingImage && !sheet && index === 0 ? `<img src="${esc(handwritingImage)}" alt="你的手写作答">` : ''}
        <span class="art-quiz-answer-value">${answerValue(part.submitted || (item.carriedForward && part.correct === null ? '沿用纸笔判定' : '未作答'), science)}</span></div>
        <div><strong>标准答案</strong><span class="art-quiz-answer-value">${answerValue(part.expected || '暂无标准答案', science)}</span></div>
        ${(part.correct === false || part.pendingReview) && part.feedback ? `<p class="art-quiz-meta">${esc(part.feedback)}</p>` : ''}</dd></div>`).join('')}</dl>
      ${positive ? `<p class="art-quiz-meta">${esc(positive)}</p>` : ''}`;
  }

  function needsProcessReview(item) {
    return item.graded === false && item.parts?.some(part => part.pendingReview);
  }

  function selfControls(state, item) {
    const process = needsProcessReview(item);
    return `<label>${process ? '核对推导' : '核对作答'}
      <select class="v2-select" data-quiz-process="${esc(item.id)}">
        <option value="" ${state.config.saveDecision ? 'disabled' : ''}
          ${!state.selfRight.has(item.id) && !state.selfWrong.has(item.id) ? 'selected' : ''}>未核对</option>
        <option value="right" ${state.selfRight.has(item.id) ? 'selected' : ''}>${process ? '过程完整且正确' : '正确'}</option>
        <option value="wrong" ${state.selfWrong.has(item.id) ? 'selected' : ''}>${process ? '过程缺失或有误' : '有误'}</option>
      </select></label>`;
  }

  function cleanEvalText(value) {
    return String(value ?? '').replace(/\{\{image:\d+\}\}/g, '').replace(/\s+/g, ' ').trim();
  }

  function clipEvalText(value, max = 120) {
    const text = cleanEvalText(value);
    if (!text) return '';
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }

  function evalExpectedText(item) {
    const parts = Array.isArray(item.parts) ? item.parts : [];
    const expectedParts = parts.length
      ? parts.map(part => cleanEvalText(part?.expected) || (item.answer_image_url || item.solutionImages?.length ? '详见规范答案图' : ''))
      : [cleanEvalText(item.teacherContent || item.expected || item.answer || '')].filter(Boolean);
    if (!expectedParts.length || expectedParts.every(v => !v)) {
      return item.answer_image_url || item.solutionImages?.length ? '详见规范答案图' : '暂未提供参考答案';
    }
    if (expectedParts.length === 1) return clipEvalText(expectedParts[0], 150);
    return expectedParts.map((text, idx) => `第${idx + 1}空「${clipEvalText(text || '略', 80)}」`).join('；');
  }

  function evalStudentQuote(item) {
    const parts = Array.isArray(item.parts) ? item.parts : [];
    if (parts.length > 1) {
      return parts.map((part, idx) => part?.submitted ? `第${idx + 1}空「${clipEvalText(part.submitted, 50)}」` : `第${idx + 1}空（未填）`).join('；');
    }
    const sub = cleanEvalText(parts[0]?.submitted ?? item.submitted);
    if (!sub) return item.carriedForward ? '沿用此前纸笔判定（未重填）' : '未作答（空白）';
    if (sub === '手写作答') return '手写作答（见下方作答图）';
    return `原答：「${clipEvalText(sub, 120)}」`;
  }

  function resolveEvaluation(result, config) {
    if (result.evaluation?.overview && result.evaluation?.details) return result.evaluation;
    const unit = config.unit || '题';
    const course = config.course || '120d';
    const items = Array.isArray(result.items) ? result.items : [];
    const isShort = Boolean(result.short && result.blankStats);
    const gains = [];
    const deductions = [];
    const pendingItems = [];
    const corrections = [];
    let score = 0;
    let maxScore = 0;

    items.forEach((item, index) => {
      const seq = item.sequence ?? index + 1;
      const parts = Array.isArray(item.parts) ? item.parts : [];
      const module = cleanEvalText(item.chapter || item.module || '');
      const isPending = item.graded === false || (item.correct == null && parts.some(part => part?.pendingReview));
      if (isPending) {
        const quote = evalStudentQuote(item);
        const fb = cleanEvalText(parts[0]?.feedback);
        pendingItems.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, studentQuote: quote,
          reason: fb || `本题为主观/手写作答，当前状态为「${item.gradeSource || '待老师复核'}」，暂不计入自动得分与扣分。`
        });
        return;
      }
      const itemMax = isShort
        ? Math.max(1, parts.filter(p => p?.correct !== null && p?.correct !== undefined).length || parts.length || 1)
        : (Number.isFinite(Number(item.maxScore)) && Number(item.maxScore) > 0 ? Number(item.maxScore) : 1);
      const itemScore = isShort
        ? parts.filter(p => p?.correct === true).length
        : (Number.isFinite(Number(item.score)) ? Number(item.score) : (item.correct ? itemMax : 0));
      score += itemScore;
      maxScore += itemMax;
      const quote = evalStudentQuote(item);
      const expected = evalExpectedText(item);
      const hasWrongParts = parts.some(p => p?.correct === false);

      if (item.correct) {
        gains.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, pointsText: `+${itemScore} 分`,
          studentAnswer: quote,
          reason: `${quote}与规范答案「${clipEvalText(expected, 60)}」一致，判定正确，计 +${itemScore} 分。`
        });
      }
      if (!item.correct || (hasWrongParts && !isShort)) {
        const isWarning = Boolean(item.correct);
        const lost = isWarning ? 0 : Math.max(1, itemMax - itemScore);
        const missing = parts.flatMap(p => Array.isArray(p?.missing) ? p.missing : []).map(cleanEvalText).filter(Boolean);
        const fb = cleanEvalText(parts.find(p => p?.correct === false)?.feedback || parts[0]?.feedback);
        let reason;
        if (isWarning) {
          reason = `${quote}，本卡总分过线但存在错空，不扣整卡分，错空仍计入复盘。`;
        } else if (!cleanEvalText(parts[0]?.submitted ?? item.submitted) && parts.length <= 1) {
          reason = `未作答（空白），缺少规范答案「${clipEvalText(expected, 80)}」，扣 ${lost} 分。`;
        } else if (missing.length) {
          reason = `${quote}遗漏核心要点：「${missing.join('」「')}」${fb ? `（${clipEvalText(fb, 70)}）` : ''}，扣 ${lost} 分。`;
        } else {
          reason = `${quote}与规范答案「${clipEvalText(expected, 80)}」不符${fb ? `（${clipEvalText(fb, 70)}）` : ''}，扣 ${lost} 分。`;
        }
        deductions.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, lostPoints: lost,
          pointsText: isWarning ? '扣 0 分（错空预警）' : `扣 ${lost} 分`,
          studentQuote: quote, expected, reason,
          impact: isWarning ? '错空已加入「错题复盘」队列。' : `导致本卷失 ${lost} 分，已自动写入「错题复盘」队列。`,
          isWarning
        });
        const detail = item.detail_analysis_json;
        const explanation = (missing.length ? `补全遗漏要点：「${missing.join('」「')}」；` : '') +
          (cleanEvalText(detail?.hook_line || item.analysis) || cleanEvalText(fb) || '对照规范答案修正审题与关键步骤。');
        corrections.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, before: quote, after: expected,
          explanation: clipEvalText(explanation, 150)
        });
      }
    });

    if (isShort && result.blankStats) {
      score = Number(result.blankStats.correct || 0);
      maxScore = Number(result.blankStats.correct || 0) + Number(result.blankStats.wrong || 0);
    }
    const accuracy = maxScore > 0 ? score * 100 / maxScore : null;
    const rate = accuracy === null ? '—' : `${accuracy.toFixed(1).replace(/\.0$/, '')}%`;
    const light = result.light || 'pending';
    const passMap = {
      green: '绿灯达标（已过关）', yellow: '黄灯待巩固（基本达标，需复盘错题）',
      red: '红灯未过关（需订正并复测）', pending: '待老师复核（暂未出正式灯色）'
    };
    const scoreLabel = maxScore > 0
      ? `得分：${score} / ${maxScore} 分${isShort ? '（按填空计分）' : ''}`
      : `得分：0 / 0 分（${pendingItems.length} ${unit}待老师复核，暂未计分）`;
    const scoringRule = (isShort
      ? '分段短练按填空计分：每空 1 分，答对 +1 分，错答或未填扣 1 分；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%。'
      : `每${unit} 1 分，答对 +1 分，错答/漏要点/未作答扣 1 分；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%。`) +
      (pendingItems.length ? `当前有 ${pendingItems.length} ${unit}待老师复核，暂不计入自动评分分母。` : '');
    const realLost = deductions.filter(d => !d.isWarning).length;
    const summary = maxScore > 0
      ? `本次已评改 ${maxScore} ${isShort ? '空' : unit}，实得 ${score} / ${maxScore} 分（正确率 ${rate}）：做对 ${gains.length} ${unit}，失分 ${realLost} ${unit}${pendingItems.length ? `，另有 ${pendingItems.length} ${unit}待老师复核` : ''}。${deductions.length ? '请逐条核对失分依据并即时订正。' : '已评改部分全部答对，继续保持。'}`
      : `本次共提交 ${pendingItems.length} ${unit}待老师复核作答，待人工批改后输出最终分数与灯色。`;
    const nextSteps = [];
    if (deductions.length) {
      nextSteps.push(`立即订正失分项：点击下方「当堂即时订正（不计分）」，重写 ${deductions.map(d => `第 ${d.sequence} ${unit}`).join('、')}，直到与「正确示范」一致。`);
      const weakModules = [...new Set(deductions.map(d => d.module).filter(Boolean))];
      if (weakModules.length) nextSteps.push(`回看薄弱模块：「${weakModules.join('」「')}」，补牢核心概念与审题条件。`);
      if (['100d', '120d'].includes(course) && !isShort) {
        nextSteps.push(result.nextReviewAt ? `正式复测将于 ${result.nextReviewAt} 开放，届时进入「错题复盘」重测消灯。` : '错题已纳入「错题复盘」队列，复测时优先消除红/黄灯错题。');
      }
    } else if (maxScore > 0) {
      nextSteps.push('本次已评改题目全部答对，保持闭卷审题规范，可继续下一学习日任务。');
    }
    if (pendingItems.length) {
      nextSteps.push(`待复核自查：第 ${pendingItems.map(p => p.sequence).join('、')} ${unit}待老师复核，可先对照参考答案与解析检查关键步骤。`);
    }
    return {
      overview: {
        score, maxScore, pendingCount: pendingItems.length, accuracy, accuracyText: rate, light,
        passStatus: (passMap[light] || passMap.pending) + (pendingItems.length && maxScore > 0 ? ` · 另有 ${pendingItems.length} ${unit}待老师复核` : ''),
        scoreLabel, scoringRule, summary
      },
      details: { gains, deductions, pendingItems },
      corrections,
      nextSteps
    };
  }

  function renderEvaluation(evaluation) {
    const { overview, details, corrections, nextSteps } = evaluation;
    const gainsHtml = details.gains.length
      ? `<ul class="art-quiz-eval-items">${details.gains.map(g =>
        `<li><strong>${esc(g.label)}${g.module ? `（${esc(g.module)}）` : ''} · <span class="art-quiz-eval-tag is-gain">${esc(g.pointsText)}</span></strong><p>${esc(g.reason)}</p></li>`).join('')}</ul>`
      : '<p class="art-quiz-eval-empty">本次已自动评改部分暂无拿分项。</p>';
    const deductionsHtml = details.deductions.length
      ? `<ul class="art-quiz-eval-items">${details.deductions.map(d =>
        `<li><strong>${esc(d.label)}${d.module ? `（${esc(d.module)}）` : ''} · <span class="art-quiz-eval-tag is-loss">${esc(d.pointsText)}</span></strong><p>${esc(d.reason)}</p><p class="art-quiz-eval-impact">${esc(d.impact)}</p></li>`).join('')}</ul>`
      : '<p class="art-quiz-eval-empty">本次已自动评改部分无扣分/失分项。</p>';
    const pendingHtml = details.pendingItems.length
      ? `<div class="art-quiz-eval-pending"><h5>待老师复核项（暂不计分）</h5><ul class="art-quiz-eval-items">${details.pendingItems.map(p =>
        `<li><strong>${esc(p.label)}${p.module ? `（${esc(p.module)}）` : ''} · <span class="art-quiz-eval-tag is-pending">待复核</span></strong><p>${esc(p.studentQuote)} — ${esc(p.reason)}</p></li>`).join('')}</ul></div>`
      : '';
    const correctionsHtml = corrections.length
      ? `<div class="art-quiz-eval-corrections">${corrections.map(c =>
        `<article class="art-quiz-eval-correction"><h5>${esc(c.label)}${c.module ? ` · ${esc(c.module)}` : ''}</h5>
          <div class="art-quiz-eval-compare">
            <div class="art-quiz-eval-before"><strong>原答</strong><p>${esc(String(c.before || '').replace(/^原答：/, ''))}</p></div>
            <div class="art-quiz-eval-after"><strong>正确示范</strong><p>${esc(c.after)}</p></div>
          </div>
          <p class="art-quiz-eval-explain"><b>纠正要点：</b>${esc(c.explanation)}</p>
        </article>`).join('')}</div>`
      : '<p class="art-quiz-eval-empty">本次已自动评改题目全部正确，无需额外订正。</p>';
    const stepsHtml = `<ol class="art-quiz-eval-steps">${nextSteps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`;

    return `<section class="art-quiz-evaluation" aria-label="批改与评估报告">
      <div class="art-quiz-eval-block">
        <div class="art-quiz-eval-head">
          <h4>一、得分与总评</h4>
          <strong class="art-quiz-eval-score">${esc(overview.scoreLabel)}</strong>
        </div>
        <p class="art-quiz-eval-status">过关状态：<b>${esc(overview.passStatus)}</b></p>
        <p>${esc(overview.summary)}</p>
        <p class="art-quiz-eval-rule"><b>计分依据：</b>${esc(overview.scoringRule)}</p>
      </div>
      <div class="art-quiz-eval-block">
        <h4>二、得分与扣分原因明细</h4>
        <div class="art-quiz-eval-columns">
          <div class="art-quiz-eval-gains"><h5>做对 / 加分点（${details.gains.length}）</h5>${gainsHtml}</div>
          <div class="art-quiz-eval-deductions"><h5>主要扣分点（带原句/具体依据，${details.deductions.length}）</h5>${deductionsHtml}</div>
        </div>
        ${pendingHtml}
      </div>
      <div class="art-quiz-eval-block">
        <h4>三、针对性纠正示范</h4>
        ${correctionsHtml}
      </div>
      <div class="art-quiz-eval-block">
        <h4>四、下一步改进建议</h4>
        ${stepsHtml}
      </div>
    </section>`;
  }

  function itemReasonMarkup(item) {
    const detail = item.scoreDetail;
    const isPending = item.graded === false || (item.correct == null && item.parts?.some(p => p?.pendingReview));
    const tone = isPending ? 'is-pending' : (item.correct && !item.parts?.some(p => p?.correct === false)) ? 'is-correct' : 'is-wrong';
    const title = isPending ? '复核说明' : !item.correct ? '扣分依据' : item.parts?.some(p => p?.correct === false) ? '得分与错空预警' : '得分依据';
    let text = detail?.reason;
    if (!text) {
      const quote = evalStudentQuote(item);
      const expected = evalExpectedText(item);
      text = isPending
        ? `${quote}，当前为待老师复核状态，暂不计入自动得分与扣分。`
        : item.correct
          ? `${quote}与规范答案「${clipEvalText(expected, 60)}」一致，判定正确。`
          : `${quote}与规范答案「${clipEvalText(expected, 60)}」不符，本题扣 1 分。`;
    }
    return `<div class="art-quiz-item-reason ${tone}"><strong>${title}：</strong><span>${esc(text)}</span></div>`;
  }

  const COOLDOWN_MS = 2000;
  function cooldownRemaining(state) {
    return Math.max(0, COOLDOWN_MS - (Date.now() - (state.revealedAt || 0)));
  }

  function renderSelfCheckPanel(state, item) {
    if (!state.config.selfCheck || !Array.isArray(item.keyPoints) || !item.keyPoints.length) return '';
    const compound = Boolean(item.subquestionCount);
    const draft = state.kpDrafts.get(item.id) || new Map();
    const editable = item.canSelfCheck && item.needsSelfCheck && !item.selfChecked;
    const total = item.keyPoints.length;
    const hitCount = editable ? [...draft.values()].filter(v => v === 'hit').length : item.hitCount;
    const remaining = cooldownRemaining(state);
    const allHitSelected = hitCount === total;
    const waitSec = Math.ceil(remaining / 1000);
    const heading = compound ? '逐问自查' : '逐点自查核对';
    const list = item.keyPoints.map((pt,idx) => {
      const choice = editable ? draft.get(pt.id) : pt.hit ? 'hit' : pt.unmastered ? 'unmastered' : 'missed';
      const color = choice === 'hit' ? 'is-hit' : choice ? 'is-missed' : '';
      const part = item.parts[pt.blankIndex];
      const ref = compound ? `<div>你的作答 · ${esc(part.submitted || '未作答')}</div>
        <div>标答 · <mark class="art-kp-mark ${color}">${esc(part.expected)}</mark></div>` : '';
      const buttons = [['hit',compound ? '答对' : '背出'],['missed',compound ? '漏点' : '漏背'],['unmastered','未掌握']];
      return `<li class="art-kp-row" data-kp-row="${esc(pt.id)}" data-hit="${choice ? choice === 'hit' : ''}">
        <div><mark class="art-kp-mark ${color}">${compound ? '' : (idx+1)+'. '}${esc(pt.text)}</mark>${ref}</div>
        ${editable ? `<div class="art-kp-toggles" role="group" aria-label="第 ${idx+1} 个采分点">
          ${buttons.map(([key,label]) => `<button type="button" class="art-kp-toggle" data-kp-id="${esc(pt.id)}" data-kp-state="${key}" aria-pressed="${choice === key}">${label}</button>`).join('')}
        </div>` : `<strong>${buttons.find(([key]) => key === choice)[1]}</strong>`}</li>`;
    }).join('');
    return `<section class="art-self-check-panel" data-self-check-item="${esc(item.id)}" aria-label="${heading}">
      <div class="art-self-check-head"><strong>${heading} · 命中 ${hitCount}/${total} 个采分点</strong>
        <small>${editable ? '逐项核对，确认后只能通过闭卷复测改分。' : item.correct ? '已过关' : '请在下次闭卷复测补齐漏点。'}</small>
      </div>
      <ol class="art-kp-list">${list}</ol>
      ${editable ? `
      <div class="art-kp-quick-bar" role="group" aria-label="快捷自查选项">
        <button type="button" class="v2-btn v2-btn-sm" data-kp-quick="all_hit" data-cooldown-guard ${remaining > 0 ? 'disabled' : ''}>${remaining > 0 ? `全命中（${waitSec}s）` : '全命中'}</button>
        <button type="button" class="v2-btn v2-btn-sm" data-kp-quick="partial_missed">漏背部分</button>
        <button type="button" class="v2-btn v2-btn-sm" data-kp-quick="unmastered">未掌握</button>
        <button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-quiz-action="confirm-self-check" data-item-id="${esc(item.id)}" ${remaining > 0 && allHitSelected ? 'disabled data-cooldown-confirm="1"' : ''}>确认自查结果</button>
      </div>
      ${remaining > 0 ? `<p class="art-kp-cooldown-note" data-cooldown-note>请认真对照标准答案，${waitSec} 秒后可提交「全命中」。</p>` : '<p class="art-kp-cooldown-note" data-cooldown-note hidden></p>'}` : ''}
    </section>`;
  }

  function renderAnswerFeedbackBox(state, item) {
    if (!state.config.reportAnswerError || (!item.subquestionCount && !state.config.humanitiesSelfCheck)) return '';
    return `<div class="art-answer-feedback-wrap">
      <button type="button" class="v2-btn v2-btn-sm" data-quiz-action="toggle-answer-feedback" aria-expanded="false">反馈标答有误</button>
      <div class="art-answer-feedback-box" data-feedback-box="${esc(item.id)}" hidden>
        <textarea class="v2-input" data-feedback-input maxlength="500" placeholder="请简述哪处标答可能有误（500 字以内）"></textarea>
        <div class="art-quiz-actions"><button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-quiz-action="submit-answer-feedback" data-item-id="${esc(item.id)}">提交反馈</button></div>
      </div>
    </div>`;
  }

  function startCooldownTicker(state) {
    clearInterval(state.cooldownTimer);
    state.cooldownTimer = null;
    if (cooldownRemaining(state) <= 0) return;
    const sync = () => {
      if (!state.dialog.open || state.attempt) {
        clearInterval(state.cooldownTimer);
        state.cooldownTimer = null;
        return;
      }
      const rem = cooldownRemaining(state);
      const waitSec = Math.ceil(rem / 1000);
      state.dialog.querySelectorAll('[data-cooldown-guard]').forEach(btn => {
        btn.disabled = rem > 0;
        btn.textContent = rem > 0 ? `全命中（${waitSec}s）` : '全命中';
      });
      state.dialog.querySelectorAll('[data-cooldown-confirm]').forEach(btn => {
        btn.disabled = rem > 0;
      });
      state.dialog.querySelectorAll('[data-cooldown-note]').forEach(note => {
        if (rem > 0) {
          note.hidden = false;
          note.textContent = `请认真对照标准答案，${waitSec} 秒后可提交「全命中」。`;
        } else {
          note.hidden = true;
          note.textContent = '';
        }
      });
      if (rem <= 0) {
        clearInterval(state.cooldownTimer);
        state.cooldownTimer = null;
      }
    };
    state.cooldownTimer = setInterval(sync, 250);
  }

  function renderResult(state) {
    state.voice?.destroy();
    state.voice = null;
    const { result, config, filter } = state;
    const ink = state.submittedInk?.attemptId === result.attemptId ? state.submittedInk.images : null;
    const counts = { wrong: Number(result.wrong), all: Number(result.total), correct: Number(result.correct) };
    const pending = result.items.filter(item => item.graded === false);
    const canSelfScore = pending.length > 0 && result.canSelfScore !== false && typeof config.selfScore === 'function';
    const gradedTotal = result.gradedCount ?? Math.max(0, counts.all - pending.length);
    const activeFilter = filter === 'pending' && !pending.length ? 'all' : filter;
    const filterKeys = pending.length ? { ...actions, pending: '待老师复核' } : actions;
    const filterCounts = { ...counts, pending: pending.length };
    const entries = result.items.filter(item => activeFilter === 'all' ||
      (activeFilter === 'correct' ? item.correct :
       activeFilter === 'pending' ? item.graded === false :
       item.correct === false && item.graded !== false));
    const accuracy = Number.isFinite(result.accuracy) ? result.accuracy : gradedTotal ? 100 * counts.correct / gradedTotal : 0;
    const rate = accuracy.toFixed(1).replace(/\.0$/, '');
    const blank = result.blankStats;
    const blankSummary = blank ? `<p class="art-quiz-meta">填空 ${esc(blank.correct)} 对 · ${esc(blank.wrong)} 错${blank.unknown ?
      ` · ${esc(blank.unknown)} 空${pending.length ? '待复核' : '沿用纸笔判定'}` : ''}</p>` : '';
    const light = canSelfScore ? 'pending' : (Object.hasOwn(lights, result.light) ? result.light : 'pending');
    const daily = ['100d', '120d'].includes(config.course);
    const waiting = result.short || result.queueOnly || (!daily && pending.length > 0) || daily && (result.canRetest === false || config.reviewHeld);
    const reviewNote = daily && gradedTotal > 0 && result.nextReviewAt && !config.reviewHeld ?
      `<p class="art-quiz-meta">${waiting ? esc(result.nextReviewAt) + ' 开放正式复测' : '正式复测已开放'}，复测成绩更新灯色。当堂订正不计分。</p>` : '';
    const summaryText = gradedTotal
      ? `得分 ${esc(result.points ?? counts.correct)}/${esc(gradedTotal)} 分 · 正确率 ${esc(rate)}% · ${esc(counts.correct)} 正确 · ${esc(counts.wrong)} 错误`
      : '已交卷，暂无可计分题目';
    const cardStats = result.cardStats;
    const hasCardStats = daily && cardStats && result.items.some(it => it.cardStatus);
    const cardStatsBar = hasCardStats
      ? `<div class="art-quiz-card-stats" role="status" aria-label="过关状态分布">
          <span class="art-quiz-card-stat is-green">绿灯已过关 ${esc(cardStats.passed)} ${config.unit}</span>
          <span class="art-quiz-card-stat is-yellow">黄灯待补漏 ${esc(cardStats.partial)} ${config.unit}</span>
          <span class="art-quiz-card-stat is-red">红灯未掌握 ${esc(cardStats.failed)} ${config.unit}</span>
        </div>`
      : '';
    const automatic = result.autoGradedCount ?? gradedTotal;
    const statusPills = pending.length ? `<div class="art-quiz-status-pills">
      ${automatic ? `<span class="art-quiz-status-pill is-auto">已自动评改 ${esc(automatic)} ${config.unit}</span>` : ''}
      <span class="art-quiz-status-pill is-pending">${canSelfScore ? '待核对' : '待老师复核'} ${esc(pending.length)} ${config.unit}，暂不计分</span>
    </div>` : '';
    const evaluation = resolveEvaluation(result, config);
    const checking = result.items.some(it => it.needsSelfCheck);
    const report = checking ? `<details><summary>查看完整评估报告</summary>${renderEvaluation(evaluation)}</details>` : renderEvaluation(evaluation);
    entries.sort((a,b) => Number(Boolean(b.needsSelfCheck))-Number(Boolean(a.needsSelfCheck)));
    targetBody(state).innerHTML = `<section class="art-quiz-summary" aria-label="本科过关结果">
      ${result.queueOnly ? '<strong>错题复测</strong>' : `<span class="art-quiz-light is-${light}">${pending.length && !gradedTotal && !canSelfScore ? '已交卷 · 待复核' : lights[light]}</span>`}
      <p>${summaryText}${result.attemptCount ? ` · <span style="white-space:nowrap">第 ${esc(result.attemptCount)} 次尝试</span>` : ''}</p>${cardStatsBar}${statusPills}${blankSummary}
      ${checking ? '<p class="art-quiz-meta">请先完成下方自查。确认前按规则初判或未掌握记录，暂不计入过关。</p>' : ''}
      ${daily && (counts.wrong || blank?.wrong) ? `<p class="art-quiz-meta">${config.course === '100d'
        ? '未过关或待补漏的卡片已自动写入「错题复盘」，重测全命中后消灯移出。' : '错题已加入「错题复盘」，可按科目查看。'}</p>` : ''}
      ${result.queueOnly ? '<p class="art-quiz-meta">本次仅复测待消项，整科过关成绩保持不变。</p>' :
        result.short ? '<p class="art-quiz-meta">分段短练 · 按本次填写的空数核对。不替代整科闭卷，不会提前改变正式灯色。</p>' : reviewNote}</section>${report}<div class="art-quiz-actions art-quiz-filters" aria-label="筛选逐题结果">
      ${Object.keys(filterKeys).map(key => button(`${filterKeys[key]}（${filterCounts[key]}）`, 'filter-' + key, { pressed: activeFilter === key })).join('')}</div>
      ${entries.length ? `<ol class="art-quiz-list">${entries.map((item, index) => {
        const isPending = item.graded === false;
        const sourceText = item.gradeSource || (item.reviewSource === 'teacher' ? '教师复核' : result.reviewSource === 'student' ? '学生自评' : isPending ? (canSelfScore ? '待核对' : '待老师复核') : '系统已评改');
        const flagText = isPending ? (canSelfScore ? '待核对' : '待老师复核')
          : item.cardStatus === 'partial' ? '黄灯待补漏'
          : item.cardStatus === 'failed' ? '红灯未掌握'
          : item.cardStatus === 'passed' ? '绿灯已过关'
          : !item.correct ? '错误'
          : config.course === '100d' && item.parts?.some(part => part.correct === false) ? '达标 · 有错空' : '正确';
        const flagClass = isPending || item.cardStatus === 'partial' ? 'is-pending' : item.correct ? 'is-correct' : 'is-wrong';
        const sourceClass = isPending ? 'is-pending' : item.reviewSource === 'teacher' ? 'is-teacher' : 'is-auto';
        const hitBadge = Number.isFinite(item.totalCount) && item.totalCount > 0
          ? `<span class="art-quiz-score">命中 ${esc(item.hitCount ?? 0)}/${esc(item.totalCount)} 点</span>` : '';
        const scoreBadge = !isPending
          ? `<span class="art-quiz-score">得分 ${esc(item.score ?? item.earned ?? (item.correct ? 1 : 0))}/${esc(item.maxScore ?? 1)} 分</span>` : '';
        return `<li class="art-quiz-item" data-result-item="${esc(item.id)}"><h3>第 ${esc(item.sequence ?? index + 1)} ${config.unit}
          <span class="art-quiz-result-flag ${flagClass}">${flagText}</span>
          ${hitBadge}${scoreBadge}
          ${sourceText === flagText ? '' : `<span class="art-quiz-grade-source ${sourceClass}">${esc(sourceText)}</span>`}
          <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${item.subquestionCount && item.keyPoints?.length ? `<details><summary>查看原题</summary>${config.renderQuestion(item,index,false)}</details>
            ${item.reviewInk ? `<img alt="你的手写作答" src="${esc(item.reviewInk)}">` : ''}${renderSelfCheckPanel(state,item)}`
            : config.renderQuestion(item,index,false) + answerMarkup(item, item.reviewInk || ink?.[item.id], scienceSubject.test(config.subjectKey)) + renderSelfCheckPanel(state,item)}${itemReasonMarkup(item)}${item.analysis ? `<div class="art-quiz-analysis-box"><strong>记忆与解题要点</strong><div class="art-quiz-analysis-text">${esc(item.analysis)}</div></div>` : ''}${config.renderReference(item, result)}${renderAnswerFeedbackBox(state, item)}
          ${canSelfScore && isPending ? selfControls(state, item) : ''}</li>`;
      }).join('')}</ol>` : '<p class="art-quiz-empty">' + (activeFilter === 'wrong' ? '暂无错题。可切换到「全部明细」查看每题反馈。' : '此筛选下没有题目，试试「全部明细」。') + '</p>'}
      <footer class="art-quiz-actions art-quiz-footer">
        ${canSelfScore ? button('提交自评，待复核', 'self-score', { primary: true }) : pending.length && !gradedTotal ? '' :
          `${daily && counts.wrong ? button('当堂即时订正（不计分）', 'correct-now', { primary: waiting }) : ''}
          ${!waiting && counts.wrong ? button(`仅重测本次错题（${counts.wrong} 题）`, 'wrong-retry', { primary: true }) : ''}
          ${waiting ? '' : button('全科重新过关', 'full-retry', { primary: !counts.wrong })}`}
        ${button('返回今日任务', 'return')}
      </footer>`;
    const saveBanner=document.querySelector('#trial-preserve');
    if (saveBanner && !saveBanner.hidden && !pending.length) {
      const save=document.createElement('button');
      save.className='v2-btn v2-btn-primary';
      save.type='button';
      save.textContent='保存进度，换设备续学';
      save.onclick=()=>{state.dialog.close(); window.dispatchEvent(new Event('mrxu-trial-preserve'));};
      targetBody(state).querySelector('.art-quiz-footer').prepend(save);
    }
    targetBody(state).querySelectorAll('[data-quiz-process]').forEach(control => control.onchange = () => {
      const id = control.dataset.quizProcess;
      if (config.saveDecision) return void saveDecision(state, control);
      state.selfWrong.delete(id);
      state.selfRight.delete(id);
      if (control.value === 'right') state.selfRight.add(id);
      if (control.value === 'wrong') state.selfWrong.add(id);
    });
    startCooldownTicker(state);
    renderContent(state);
    config.onResultRendered?.(targetBody(state), result);
  }

  async function saveDecision(state, control) {
    const { result, config } = state;
    const itemId = control.dataset.quizProcess;
    const decision = control.value;
    if (state.busy || !['right', 'wrong'].includes(decision)) return;
    const previous = state.selfWrong.has(itemId) ? 'wrong' : state.selfRight.has(itemId) ? 'right' : '';
    if (previous === decision) return;
    state.busy = true;
    exitButton(state);
    const controls = targetBody(state).querySelectorAll('[data-quiz-process], [data-quiz-action="self-score"]');
    controls.forEach(el => { el.disabled = true; });
    const currentResult = () => current === state && state.dialog.open && state.result === result;
    status(state, '正在保存本题核对结果…');
    try {
      const saved = await config.saveDecision(result.attemptId, itemId, decision);
      if (!currentResult()) return;
      if (saved?.itemId !== itemId || saved.decision !== decision) throw new Error('本题未确认保存，请重新选择。');
      state.selfRight.delete(itemId);
      state.selfWrong.delete(itemId);
      (decision === 'right' ? state.selfRight : state.selfWrong).add(itemId);
      config.onReviewChange?.();
      status(state, decision === 'wrong' ? '本题已加入错题复盘。请继续核对并提交自评。' : '本题已暂存。自评正确仍需教师复核。');
    } catch (error) {
      if (currentResult()) {
        control.value = previous;
        status(state, error.message || '本题未能保存，请重新选择。', true);
      }
    } finally {
      state.busy = false;
      if (currentResult()) {
        controls.forEach(el => { el.disabled = false; });
        exitButton(state);
      }
    }
  }

  function correctNow(state) {
    const { config, result } = state;
    if (state.attempt || !result || result.canSelfScore) return;
    const questions = result.items.filter(item => item.graded !== false && item.correct === false);
    if (!questions.length) return;
    const body = targetBody(state);
    body.innerHTML = `<h3>当堂即时订正</h3>
      <p class="art-quiz-meta">请重新作答，再展开参考答案自行核对。本次订正不保存、不计分、不改变灯色。</p>
      <ol class="art-quiz-list">${questions.map((item, i) => `
        <li class="art-quiz-item"><h3>第 ${esc(item.sequence ?? i + 1)} ${config.unit}</h3>
          ${config.renderQuestion(item, i, true)}
          <details><summary>核对参考答案</summary>
          ${(item.parts || []).map(part => `<p>${esc(part.expected || '见解析')}</p>`).join('')}
          ${config.renderReference(item, result)}</details>
        </li>`).join('')}</ol>
      <footer class="art-quiz-actions art-quiz-footer">${button('返回过关结果', 'correction-back', { primary: true })}</footer>`;
    addFormulaTools(state, questions);
    state.voice = window.MingshiV2Components.VoiceInput?.mount(state.dialog);
    renderContent(state);
    body.querySelector('input,textarea,summary')?.focus();
  }

  async function selfScore(state, control) {
    const unchecked = state.result.items.find(item => item.graded === false &&
      !state.selfRight.has(item.id) && !state.selfWrong.has(item.id));
    if (unchecked) {
      state.filter = 'all';
      renderResult(state);
      status(state, '还有题目未核对，请逐题选择正确或有误。', true);
      [...targetBody(state).querySelectorAll('[data-quiz-process]')].find(el => el.dataset.quizProcess === unchecked.id)?.focus();
      return;
    }
    if (!window.confirm('请确认已逐题核对。自评正确的题会保留待复核，不计入正式成绩。')) return;
    state.busy = true;
    exitButton(state);
    control.disabled = true;
    status(state, '正在提交核对结果…');
    try {
      const result = await state.config.selfScore(state.result.attemptId, [...state.selfWrong], [...state.selfRight]);
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        showResult(state, result);
      }
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '核对结果暂时无法保存。', true);
    } finally {
      state.busy = false;
      control.disabled = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  function returnToTask(state) {
    state.dialog.close();
    void state.config.onReturn?.();
  }

  async function submitSelfCheck(state, itemId, quickAction = null, control = null) {
    if (!state.config.selfCheck || !state.result) return;
    const item = state.result.items.find(it => it.id === itemId);
    if (!item) return;
    const draft = state.kpDrafts.get(itemId) || new Map();
    const checks = (item.keyPoints || []).map((pt, idx) => {
      const pid = pt.id || `p${idx}`;
      return { id: pid, hit: draft.get(pid) === 'hit', unmastered: draft.get(pid) === 'unmastered' };
    });
    if (!quickAction && control?.closest('[data-choose-miss]') && checks.every(c => c.hit)) {
      status(state,'请先点出具体漏点，全部正确请使用「全命中」。',true);
      return;
    }
    if (!quickAction && checks.some(c => !draft.has(c.id))) {
      status(state,'请逐项勾选，或使用快捷选择。',true);
      return;
    }
    const elapsedMs = Math.max(0, Date.now() - (state.revealedAt || 0));
    state.busy = true;
    if (control) control.disabled = true;
    status(state, '正在保存逐点自查结果…');
    try {
      const updated = await state.config.selfCheck({
        attemptId: state.result.attemptId,
        itemId,
        checks,
        ...(quickAction ? { quickAction } : {}),
        elapsedMs
      });
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        window.MingshiV2Components.ArtLearning?.refresh();
        state.result = updated;
        state.kpDrafts.delete(itemId);
        renderResult(state);
        const next = state.dialog.querySelector('[data-self-check-item]:has([data-kp-quick])');
        if (next) next.scrollIntoView({block:'start'});
        else state.dialog.scrollTop = 0;
        status(state, '自查已保存，过关统计和错题复盘已同步。');
      }
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '保存自查结果失败，请重试。', true);
    } finally {
      state.busy = false;
      if (control && control.isConnected) control.disabled = false;
    }
  }

  async function submitAnswerFeedback(state, itemId, control) {
    const box = control.closest('.art-answer-feedback-box');
    const textarea = box?.querySelector('[data-feedback-input]');
    const reason = textarea?.value.trim() || '';
    if (!reason) {
      status(state, '请先简述标答哪处有误。', true);
      textarea?.focus();
      return;
    }
    state.busy = true;
    control.disabled = true;
    try {
      await state.config.reportAnswerError({
        attemptId: state.result.attemptId,
        dayIndex: state.config.dayIndex,
        subjectKey: state.config.subjectKey,
        itemId,
        reason
      });
      if (box) box.hidden = true;
      if (textarea) textarea.value = '';
      status(state, '已收到标答反馈，后续教研将统一核校。');
    } catch (error) {
      status(state, error.message || '反馈提交失败，请稍后再试。', true);
    } finally {
      state.busy = false;
      control.disabled = false;
    }
  }

  async function onClick(state, event) {
    const clickedImg = event.target.closest('img');
    if (clickedImg && !event.target.closest('button, a, [data-figure-reader]') && state.dialog.contains(clickedImg)) {
      event.preventDefault();
      event.stopPropagation();
      return openFallbackZoom(clickedImg, clickedImg);
    }
    const control = event.target.closest('button');
    if (!control || control.disabled || state.busy || state.confirming) return;
    const action = control.dataset.quizAction;
    const row = control.closest('[data-quiz-question]');
    if (state.attempt && recitation(state)) {
      if (action==='copy-answers') return copyAnswers(state);
      if (action==='merge-blanks') return fillCloudBlanks(state);
      if (action?.startsWith('recover-')) return recoverCopy(state,Number(action.slice(8)));
      if (action==='recheck') {
        if (state.saving) return;
        state.busy=true;
        let safe;
        try { safe=await reconcile(state); } finally { state.busy=false; }
        if (safe) { state.dirty=true; flushDraft(state); }
        state.dialog.scrollTop=0;
        return;
      }
    }
    if (control.hasAttribute('data-kp-id') && state.result) {
      const panel = control.closest('[data-self-check-item]');
      const itemId = panel?.dataset.selfCheckItem;
      const kpId = control.dataset.kpId;
      const hit = control.dataset.kpState === 'hit';
      if (itemId && kpId) {
        const draft = state.kpDrafts.get(itemId) || new Map();
        draft.set(kpId, control.dataset.kpState);
        state.kpDrafts.set(itemId, draft);
        const kpRow = control.closest('[data-kp-row]');
        if (kpRow) {
          kpRow.dataset.hit = String(hit);
          for (const mark of kpRow.querySelectorAll('mark')) mark.className = 'art-kp-mark ' + (hit ? 'is-hit' : 'is-missed');
          kpRow.querySelectorAll('[data-kp-state]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.kpState === control.dataset.kpState));
          });
        }
        const total = panel.querySelectorAll('[data-kp-row]').length;
        const hitCount = panel.querySelectorAll('[data-kp-row][data-hit="true"]').length;
        const head = panel.querySelector('.art-self-check-head strong');
        if (head) head.textContent = `${panel.getAttribute("aria-label")} · 命中 ${hitCount}/${total} 个采分点`;
        const confirmBtn = panel.querySelector('[data-quiz-action="confirm-self-check"]');
        if (confirmBtn) {
          const allHit = hitCount === total;
          const locked = allHit && cooldownRemaining(state) > 0;
          confirmBtn.disabled = locked;
          if (locked) confirmBtn.dataset.cooldownConfirm = '1';
          else delete confirmBtn.dataset.cooldownConfirm;
        }
      }
      return;
    }
    if (control.hasAttribute('data-kp-quick') && state.result) {
      const panel = control.closest('[data-self-check-item]');
      const itemId = panel?.dataset.selfCheckItem;
      if (itemId && control.dataset.kpQuick === 'partial_missed') {
        panel.dataset.chooseMiss = 'true';
        const draft = state.kpDrafts.get(itemId);
        for (const hit of panel.querySelectorAll('[data-kp-state="hit"]')) {
          if (!draft?.has(hit.dataset.kpId)) hit.click();
        }
        const note = panel.querySelector('[data-cooldown-note]');
        const help = document.createElement('p');
        help.className='art-quiz-meta';
        help.textContent='已预选其余项为命中，请点出具体漏点再确认。';
        if (!panel.querySelector('.art-quiz-meta')) note.before(help);
        panel.querySelector('[data-kp-row]')?.scrollIntoView({block:'center'});
      } else if (itemId) await submitSelfCheck(state, itemId, control.dataset.kpQuick, control);
      return;
    }
    if (action === 'confirm-self-check' && state.result) {
      await submitSelfCheck(state, control.dataset.itemId, null, control);
      return;
    }
    if (action === 'toggle-answer-feedback') {
      const box = control.nextElementSibling;
      if (box) {
        box.hidden = !box.hidden;
        control.setAttribute('aria-expanded', String(!box.hidden));
        if (!box.hidden) box.querySelector('textarea')?.focus();
      }
      return;
    }
    if (action === 'submit-answer-feedback') {
      await submitAnswerFeedback(state, control.dataset.itemId, control);
      return;
    }
    if (action === 'give-up' && state.attempt && row) {
      const item = state.attempt.items[Number(row.dataset.quizQuestion)];
      if (state.gaveUp.has(item.id)) state.gaveUp.delete(item.id);
      else state.gaveUp.add(item.id);
      const active = state.gaveUp.has(item.id);
      row.toggleAttribute('data-gave-up', active);
      control.setAttribute('aria-pressed', String(active));
      control.textContent = active ? '已标「不会」（点此取消）' : '不会（交卷看标答）';
      backup(state);
      updateProgress(state, row, false);
      return;
    }
    if (action === 'upload-photo' && state.attempt && row) {
      row.querySelector('input[data-quiz-photo]')?.click();
      return;
    }
    if (action === 'remove-photo' && state.attempt && row) {
      const item = state.attempt.items[Number(row.dataset.quizQuestion)];
      state.uploadedPhotos.delete(item.id);
      const preview = row.querySelector('[data-photo-preview]');
      if (preview) { preview.hidden = true; preview.innerHTML = ''; }
      backup(state);
      updateProgress(state, row, false);
      return;
    }
    if(control.hasAttribute('data-mistake-flag')&&state.attempt){
      return window.MingshiV2Components.ArtLearning.mark(control,state.config,state.attempt,Number(row.dataset.quizQuestion));
    }
    const index = control.dataset.inkPlaceholder ?? control.dataset.quizSlot;
    if (index !== undefined && state.attempt) return chooseBlank(state, row, Number(index));
    if(control.dataset.channel && state.attempt){
      selectChannel(state,row,control.dataset.channel,true);return;
    }
    if (action === 'close') returnToTask(state);
    else if (action === 'abandon') await abandon(state);
    else if (action === 'submit') await submit(state, control);
    else if (action === 'restart') await start(state, state.mode);
    else if (action === 'view-result') await viewResult(state);
    else if (action === 'correct-now') correctNow(state);
    else if (action === 'correction-back') renderResult(state);
    else if (action === 'wrong-retry') await start(state, 'wrong_only');
    else if (action === 'full-retry') await start(state, 'full_retry');
    else if (action === 'self-score') await selfScore(state, control);
    else if (action === 'return') {
      if (state.attempt && control.closest('[data-quiz-conflict]') && !await ask(state, {
        title: '已保存本页答案吗？', detail: recitation(state) ? leaveWarning(state,false) : '返回会关闭本页，未同步的输入将无法恢复。请先复制文字或截图保存。',
        accept: '已保存，返回核对', cancel: '留在答卷', destructive: true
      })) return;
      returnToTask(state);
    }
    else if (action?.startsWith('filter-')) {
      state.filter = action.slice(7);
      renderResult(state);
      state.dialog.querySelector(`[data-quiz-action="${action}"]`)?.focus();
    } else if (action === 'undo' || action === 'clear') {
      const group = blankGroups.get(row);
      if (action === 'clear' && row.hasAttribute('data-whole-draft')) return;
      const active = group?.active;
      const target = group ? group.question + '第' + (active + 1) + '空' : '本题';
      if (action === 'clear' && !await ask(state, {
        title: '清空' + target + '的手写内容？', detail: '只删除' + target + '的笔画，保留其他作答和文字草稿。清空后无法撤销。', accept: '清空手写', destructive: true
      })) return;
      if (group && (active !== group.active || row.dataset.channel === 'type')) return;
      control.closest('[data-hw-wrap]').querySelector('canvas').__hwController?.[action]();
      updateProgress(state, control);
    } else state.config.handleQuestionAction?.(control);
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.ArtReview = { reviewGroups, subjectFilter, markButton, markUnmastered };
  window.MingshiV2Components.ArtQuiz = { open, syncOwner(owner) {
    if (current && current.config.owner !== owner) current.dialog.close();
  } };
})();

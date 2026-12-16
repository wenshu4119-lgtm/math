(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const lights = { green: '绿灯 · 已过关', yellow: '黄灯 · 待复测', red: '红灯 · 需重测', pending: '灰灯 · 待评' };
  const actions = { wrong: '只看错题', all: '全部明细', correct: '只看答对' };
  const scienceSubject = /^(?:math|mathematics|phys|physics|chem|chemistry|bio|biology|数学|物理|化学|生物)$/i;
  const symbols = [['^', '次方'], ['⊆', '子集'], ['∈', '属于'], ['≠', '不等于'], ['√', '根号']];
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
      <p class="art-quiz-status" data-quiz-status role="status"></p></div><div data-quiz-exit></div></header>
      <div class="art-quiz-body" data-quiz-body></div>`;
    dialog.onclose = () => {
      clearTimeout(state.draftTimer);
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
      if (event.target.matches('input[data-blank]')) {
        chooseBlank(state, event.target.closest('[data-quiz-question]'), Number(event.target.dataset.blank), false);
      }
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
    if (!scienceSubject.test(state.config.subjectKey)) return;
    targetBody(state).querySelectorAll('.art-quiz-list > .art-quiz-item').forEach((row, index) => {
      if (items[index]?.gradingMode === 'choice') return;
      const fields = [...row.querySelectorAll('input[data-blank], input[data-typed], textarea[data-typed]')];
      if (!fields.length) return;
      const bar = document.createElement('div');
      bar.className = 'art-quiz-symbols';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '常用数学符号');
      // Use a neutral example so the hint cannot give away the subset count.
      const hintId = 'quiz-power-hint-' + index;
      bar.innerHTML = `<small id="${hintId}">次方用 <b>^</b>，例如 x² 输入 <b>x^2</b></small>
        <div>${symbols.map(([key, name]) =>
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
        active.setRangeText(key, start, end, 'end');
        active.dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
  }

  function padMarkup(item, index, unit) {
    const height = Math.min(1120, Math.max(170, Number(item.blankCount || 0) * 27 + 44));
    return `<div class="art-quiz-pad" data-hw-wrap style="--art-quiz-pad-height:${height}px">
      <canvas data-hw-canvas aria-label="第 ${esc(index)} ${unit}手写区"></canvas>
      <div class="art-quiz-actions">${button('撤销笔画', 'undo')}${button('清空手写', 'clear')}</div>
    </div>`;
  }

  function channelPicker(item,index,unit){
    return `<div class="hw-mode-picker" role="group" aria-label="第 ${esc(index)} ${unit}作答方式">
      <button type="button" data-channel="touch">手指触控</button>
      <button type="button" data-channel="pen">手写笔</button>
      <button type="button" data-channel="type">文字输入</button></div>
      <small class="answer-source" data-channel-note></small>${padMarkup(item,index,unit)}`;
  }

  // One mounted pad per card. Park the other blanks as vectors, including
  // their original coordinate spaces, so changing slots never rasterizes ink.
  const blankGroups = new WeakMap();

  function bindBlanks(state, row, item) {
    if (state.config.course !== '100d') return;
    const fields = [...row.querySelectorAll('input[data-blank]')];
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
    for(const field of row.querySelectorAll('input,textarea')){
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
        row.querySelectorAll('input,textarea').forEach((input, index) => {
          if (['checkbox', 'radio'].includes(input.type)) input.checked = answer.includes(input.value);
          else input.value = Array.isArray(answer) ? answer[index] || '' : answer;
        });
      }
      updateProgress(state, row, false);
    }
    status(state, '已恢复草稿 · ' + new Date(draft.savedAt).toLocaleString('zh-CN'));
  }

  async function syncDraft(state) {
    clearTimeout(state.draftTimer);
    if (state.saving) await state.saving;
    if (!state.attempt || !state.dirty || !state.dialog.open) return;
    const snapshot = draftSnapshot(state);
    state.dirty = false;
    state.saving = (async () => {
      try {
        const data = await state.config.request('quiz/draft', snapshot);
        if (!Number.isInteger(data?.revision)) throw new Error('草稿同步未完成。');
        state.revision = data.revision;
        status(state, '草稿已同步 · ' + new Date(data.savedAt).toLocaleTimeString('zh-CN'));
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
    if (state.busy || !state.attempt) return;
    void syncDraft(state).catch(error => status(state, error.message || '草稿未同步，请检查网络后重试。', true));
  }

  function updateProgress(state, control, changed = true) {
    const row = control.closest('[data-quiz-question]');
    if (!row || !state.attempt || !row.isConnected) return;
    if (changed) {
      state.dirty = true;
      clearTimeout(state.draftTimer);
      state.draftTimer = setTimeout(() => flushDraft(state), 420);
    }
    const item = state.attempt.items[Number(row.dataset.quizQuestion)];
    const pen = channelFor(state,row)!=='type' && state.config.submitInk;
    const pad = pen && row.querySelector('canvas')?.__hwController;
    if (row.hasAttribute('data-whole-draft')) {
      row.querySelector('[data-quiz-action=undo]').disabled = !pad || pad.getStrokeCount() <= Number(row.dataset.wholeDraft);
    }
    const complete = blankGroups.has(row) ? blankStatus(row) :
      pen ? pad && !pad.isEmpty() : filled(state.config.readAnswer(row, item));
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

  function renderAttempt(state) {
    const { attempt, config } = state;
    if (attempt.draft?.inputMode) config.inputMode = attempt.draft.inputMode;
    const usePen = config.inputMode === 'pen';
    const sendInk = usePen && config.submitInk;
    const guide = sendInk ? config.penGuide || '逐题手写作答，提交整份答卷后查看对错。' :
      '按题目顺序作答，提交整份答卷后查看对错。';
    destroyPads(state);
    targetBody(state).innerHTML = `<p class="art-quiz-meta">${guide}</p>
      <fieldset class="art-quiz-fieldset" data-quiz-fields>
        <ol class="art-quiz-list">${attempt.items.map((item, index) => `
          <li class="art-quiz-item" data-quiz-question="${index}"><h3>${config.course === '100d' ? '第' + (index + 1) + '题' :
            '第 ' + esc(item.sequence ?? index + 1) + ' ' + config.unit}
            ${config.course === '100d' && item.sequence != null && item.sequence !== index + 1 ? '<small>原卡 ' + esc(item.sequence) + '</small>' : ''}
            <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${window.MingshiV2Components.ArtLearning?.flagButton(config.course)||''}
          ${config.renderQuestion(item, index, true, false)}${config.submitInk ? channelPicker(item,item.sequence ?? index + 1,config.unit) :
            usePen ? padMarkup(item, item.sequence ?? index + 1, config.unit) : ''}</li>`).join('')}</ol>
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

  function collectAnswers(state) {
    const { attempt, config } = state;
    const answers = Object.create(null);
    const handwritingImages = Object.create(null);
    let unanswered = 0;
    for (const element of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = attempt.items[Number(element.dataset.quizQuestion)];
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
      unanswered, body: { attemptId: attempt.attemptId, answers, ...(Object.keys(handwritingImages).length ? { handwritingImages } : {}) }
    };
  }

  async function submit(state, control) {
    if (!state.attempt) return;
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
      (collected.unanswered ? '还有 ' + collected.unanswered + ' ' + unit + '未完成，未作答部分计错。' : '已全部作答。') +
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
      if (state.revision) collected.body.revision = state.revision;
      const result = await state.config.request('submit', collected.body);
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        state.submittedInk = collected.body.handwritingImages &&
          { attemptId: collected.body.attemptId, images: collected.body.handwritingImages };
        showResult(state, result);
      }
    } catch (error) {
      if (state.dialog.open) {
        status(state, error.message || '提交失败，作答已保留。', true);
        if (error.status === 409) {
          const exit = state.dialog.querySelector('[data-quiz-exit]');
          exit.insertAdjacentHTML('beforebegin', button('返回任务核对记录', 'return'));
        }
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
    if (!state.attempt || !await ask(state, {
      title: '放弃本次作答？', detail: [state.config.title, state.config.periodLabel || 'Day ' + state.config.dayIndex, state.config.subjectLabel].filter(Boolean).join(' · ') + '\n本次 ' + state.attempt.items.length + ' ' + state.config.unit + '的未提交答案与手写内容将被清除，无法恢复。已提交的记录不受影响。',
      cancel: '继续作答', accept: '放弃作答', destructive: true
    })) return;
    state.busy = true;
    exitButton(state);
    status(state, '正在退出闭卷答卷…');
    try {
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
    state.result = result;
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
    renderResult(state);
    exitButton(state);
    state.dialog.querySelector('[data-quiz-action="filter-' + state.filter + '"]')?.focus();
  }

  function answerValue(value, science) {
    // Only typeset unambiguous keyboard expressions. Keep prose and missing carets intact.
    const text = String(value);
    if (science && (/^(?:\d+|[a-z])\s*\^\s*(?:[a-z0-9]|\{[a-z0-9]+\})(?:\s*[+-]\s*\d+)?$/iu.test(text) ||
        /^[a-z]\s*[⊆⊊⊂∈∉≠]\s*[a-z]$/iu.test(text))) {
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
        <div><strong>标准答案</strong><span class="art-quiz-answer-value">${answerValue(part.expected || '见下方原文与解析', science)}</span></div>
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

  function renderResult(state) {
    const { result, config, filter } = state;
    const ink = state.submittedInk?.attemptId === result.attemptId ? state.submittedInk.images : null;
    const counts = { wrong: Number(result.wrong), all: Number(result.total), correct: Number(result.correct) };
    const pending = result.items.filter(item => item.graded === false);
    const canSelfScore = pending.length > 0 && result.canSelfScore !== false && typeof config.selfScore === 'function';
    const autoTotal = Number.isFinite(result.autoGradedCount) ? Number(result.autoGradedCount) : Math.max(0, counts.all - pending.length);
    const activeFilter = filter === 'pending' && !pending.length ? 'all' : filter;
    const filterKeys = pending.length ? { ...actions, pending: '待老师复核' } : actions;
    const filterCounts = { ...counts, pending: pending.length };
    const entries = result.items.filter(item => activeFilter === 'all' ||
      (activeFilter === 'correct' ? item.correct :
       activeFilter === 'pending' ? item.graded === false :
       item.correct === false && item.graded !== false));
    const accuracy = Number.isFinite(result.accuracy) ? result.accuracy : autoTotal ? 100 * counts.correct / autoTotal : 0;
    const rate = accuracy.toFixed(1).replace(/\.0$/, '');
    const blank = result.blankStats;
    const blankSummary = blank ? `<p class="art-quiz-meta">填空 ${esc(blank.correct)} 对 · ${esc(blank.wrong)} 错${blank.unknown ?
      ` · ${esc(blank.unknown)} 空沿用纸笔判定` : ''}</p>` : '';
    const light = canSelfScore ? 'pending' : (Object.hasOwn(lights, result.light) ? result.light : 'pending');
    const daily = ['100d', '120d'].includes(config.course);
    const waiting = result.short || result.queueOnly || daily && (result.canRetest === false || config.reviewHeld);
    const reviewNote = daily && autoTotal > 0 && result.nextReviewAt && !config.reviewHeld ?
      `<p class="art-quiz-meta">${waiting ? esc(result.nextReviewAt) + ' 开放正式复测' : '正式复测已开放'}，复测成绩更新灯色。当堂订正不计分。</p>` : '';
    const summaryText = canSelfScore
      ? `${esc(pending.length)} ${config.unit}待核对 · ${esc(counts.correct)} 正确 · ${esc(counts.wrong)} 错误 · 共 ${esc(counts.all)} ${config.unit}`
      : pending.length && autoTotal > 0
        ? `已自动评改 ${esc(autoTotal)} ${config.unit}（正确率 ${esc(rate)}%，得分 ${esc(counts.correct)}/${esc(autoTotal)}） · ${esc(pending.length)} ${config.unit}待老师复核 · ${esc(counts.correct)} 正确 · ${esc(counts.wrong)} 错误 · 共 ${esc(counts.all)} ${config.unit}`
        : pending.length
          ? `已交卷，共 ${esc(pending.length)} ${config.unit}待老师复核（可先对照标准答案与解析）`
          : `正确率 ${esc(rate)}% · ${esc(counts.correct)} 正确 · ${esc(counts.wrong)} 错误 · 共 ${esc(counts.all)} ${config.unit}`;
    const statusPills = config.course === '120d' && !canSelfScore ? `<div class="art-quiz-status-pills">
      ${autoTotal ? `<span class="art-quiz-status-pill is-auto">系统已评改 ${esc(autoTotal)} ${config.unit}（${esc(counts.correct)}/${esc(autoTotal)}）</span>` : ''}
      ${pending.length ? `<span class="art-quiz-status-pill is-pending">待老师复核 ${esc(pending.length)} ${config.unit}</span>` : ''}
    </div>` : '';
    targetBody(state).innerHTML = `<section class="art-quiz-summary" aria-label="本科过关结果">
      ${result.queueOnly ? '<strong>错题复测</strong>' : `<span class="art-quiz-light is-${light}">${pending.length && !autoTotal && !canSelfScore ? '已交卷 · 待复核' : lights[light]}</span>`}
      <p>${summaryText}${result.attemptCount ? ` · 第 ${esc(result.attemptCount)} 次尝试` : ''}</p>${statusPills}${blankSummary}
      ${daily && (counts.wrong || blank?.wrong) ? `<p class="art-quiz-meta">${config.course === '100d'
        ? '含错空的卡片会按科目加入错题复盘，即使该卡已达标。' : '已判错的题目会按科目加入错题复盘，可随时在「错题复盘」中练习。'}</p>` : ''}
      ${result.queueOnly ? '<p class="art-quiz-meta">本次仅复测待消项，整科过关成绩保持不变。</p>' :
        result.short ? '<p class="art-quiz-meta">分段短练 · 按本次填写的空数核对。不替代整科闭卷，不会提前改变正式灯色。</p>' : reviewNote}</section><div class="art-quiz-actions art-quiz-filters" aria-label="筛选逐题结果">
      ${Object.keys(filterKeys).map(key => button(`${filterKeys[key]}（${filterCounts[key]}）`, 'filter-' + key, { pressed: activeFilter === key })).join('')}</div>
      ${entries.length ? `<ol class="art-quiz-list">${entries.map((item, index) => {
        const isPending = item.graded === false;
        const sourceText = item.gradeSource || (result.reviewSource === 'student' ? '学生自评' : isPending ? (canSelfScore ? '待核对' : '待老师复核') : '系统已评改');
        const flagText = isPending ? (canSelfScore ? '待核对' : '待老师复核') : !item.correct ? '错误' :
          config.course === '100d' && item.parts?.some(part => part.correct === false) ? '达标 · 有错空' : '正确';
        const flagClass = isPending ? 'is-pending' : item.correct ? 'is-correct' : 'is-wrong';
        const sourceClass = isPending ? 'is-pending' : item.reviewSource === 'teacher' ? 'is-teacher' : 'is-auto';
        const scoreBadge = config.course === '120d' && !isPending
          ? `<span class="art-quiz-score">得分 ${esc(item.score ?? (item.correct ? 1 : 0))}/${esc(item.maxScore ?? 1)}</span>` : '';
        return `<li class="art-quiz-item"><h3>第 ${esc(item.sequence ?? index + 1)} ${config.unit}
          <span class="art-quiz-result-flag ${flagClass}">${flagText}</span>
          ${scoreBadge}
          <span class="art-quiz-grade-source ${sourceClass}">${esc(sourceText)}</span>
          <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${config.renderQuestion(item, index, false)}${answerMarkup(item, item.reviewInk || ink?.[item.id], scienceSubject.test(config.subjectKey))}${config.renderReference(item, result)}
          ${canSelfScore && isPending ? selfControls(state, item) : ''}</li>`;
      }).join('')}</ol>` : '<p class="art-quiz-empty">' + (activeFilter === 'wrong' ? '暂无错题。可切换到「全部明细」查看每题反馈。' : '此筛选下没有题目，试试「全部明细」。') + '</p>'}
      <footer class="art-quiz-actions art-quiz-footer">
        ${canSelfScore ? button('提交自评，待复核', 'self-score', { primary: true }) : pending.length && !autoTotal ? '' :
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

  async function onClick(state, event) {
    const control = event.target.closest('button');
    if (!control || state.busy || state.confirming) return;
    const action = control.dataset.quizAction;
    const row = control.closest('[data-quiz-question]');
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
    else if (action === 'return') returnToTask(state);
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

(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const esc = value => api().escapeHtml(value);
  const request = (path, opts) => api().requestJson(path, opts);
  const taskCache = () => window.MingshiV2Components.StudentTaskCache;
  const post = (path, body) => request(path, { method: 'POST', body });
  const art = '/api/v1/art-sprint';
  const subjects = [['en', '英语'], ['cn', '语文'], ['hist', '历史'], ['politics', '政治'], ['geo', '地理']];
  const tabs = [['practice', '刷题实战'], ['recitation', '挖空背诵'], ['yesterday', '昨日核验']];
  const uiByAccount = new Map();
  const pads = new Set();
  let activeRecognition = null;
  const dayFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const day = value => Number.isFinite(value.valueOf()) ? dayFormatter.format(value) : '';

  function btn(label, data, primary = false) {
    return `<button class="v2-btn v2-btn-sm ${primary ? 'v2-btn-primary' : ''}" type="button" ${data}>${label}</button>`;
  }

  function group(label, options, picked, attr) {
    return `<div class="scene-view-controls" role="group" aria-label="${label}">
      ${options.map(([key, caption]) => `<button type="button" class="scene-view-button" ${attr}="${key}"
        aria-pressed="${picked === key}">${caption}</button>`).join('')}
    </div>`;
  }

  const writeStatus = (element, message) => { element.textContent = message; };
  const renderMath = element => window.MingshiV2App?.renderMath?.(element);
  const invalidatePlan = state => window.MingshiV2Modules.ModuleScenePlanning?.invalidateSprintPlan?.(state.studentId);

  function studyView(state) {
    const account = [state.studentId, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview)].join(':');
    if (!uiByAccount.has(account)) uiByAccount.set(account, { tab: 'practice', practiceMode: 'online', recitationOffset: 0 });
    return uiByAccount.get(account);
  }

  function openYesterday(state) {
    studyView(state).tab = 'yesterday';
    store().setActiveModule('daily');
  }

  function textAnswer(value) {
    return String(value ?? '').normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/[\s，。；、！？：,.!?;:'"“”‘’$\\]/g, '');
  }

  function manualMarks(name) {
    return `<div class="scene-actions scene-study-marks">
      <label><input type="radio" name="${name}" value="right"> 做对</label>
      <label><input type="radio" name="${name}" value="wrong"> 做错</label>
    </div>`;
  }

  function writingHtml(label = '手写作答') {
    return `<details class="scene-study-writing">
      <summary>${label}</summary>
      <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
        <canvas class="v2-hw-canvas" data-study-canvas data-hw-canvas aria-label="${label}"></canvas>
        <div class="v2-hw-placeholder">请用触控笔或鼠标书写</div>
      </div>
      <div class="scene-actions">
        ${btn('全屏手写', 'data-study-fullscreen hidden')}
        ${btn('撤销', 'data-study-undo')}
        ${btn('清空', 'data-study-clear')}
        ${btn('提交手写核验', 'data-study-verify', true)}
      </div>
    </details>`;
  }

  function bindWriting(root, status, verify) {
    const box = root.querySelector('[data-study-canvas]')?.closest('details');
    if (!box) return;
    const canvas = box.querySelector('canvas');
    const getPad = () => {
      if (!canvas.__hwController) {
        const pad = window.MingshiHandwritingPad?.mount(canvas);
        if (pad) pads.add(canvas);
      }
      return canvas.__hwController;
    };
    box.addEventListener('toggle', () => { if (box.open) getPad()?.resize?.(); });
    const fullscreen = box.querySelector('[data-study-fullscreen]');
    if (document.fullscreenEnabled && box.requestFullscreen) {
      fullscreen.hidden = false;
      fullscreen.addEventListener('click', () => {
        const resize = document.fullscreenElement === box ? document.exitFullscreen() : box.requestFullscreen();
        resize.catch(() => writeStatus(status, '未能切换全屏手写。'));
      });
      box.addEventListener('fullscreenchange', () => {
        fullscreen.textContent = document.fullscreenElement === box ? '退出全屏' : '全屏手写';
        getPad()?.resize?.();
      });
    }
    box.querySelector('[data-study-undo]').addEventListener('click', () => getPad()?.undo?.());
    box.querySelector('[data-study-clear]').addEventListener('click', () => getPad()?.clear?.());
    box.querySelector('[data-study-verify]').addEventListener('click', async event => {
      const button = event.currentTarget;
      const pad = getPad();
      if (!pad || pad.isEmpty()) return writeStatus(status, '请先在手写区作答。');
      button.disabled = true;
      writeStatus(status, '正在核验手写答案…');
      try { await verify(pad.toDataURL({ mimeType: 'image/png', maxWidth: 1000 })); }
      catch (error) { writeStatus(status, error.message || '手写核验失败。'); }
      finally { button.disabled = button.hasAttribute('data-study-complete'); }
    });
  }

  function startVoice(input, status, language) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    activeRecognition?.abort?.();
    const recognition = new Recognition();
    activeRecognition = recognition;
    recognition.lang = language;
    recognition.onstart = () => writeStatus(status, '开始听写，请朗读答案。');
    recognition.onresult = event => {
      if (!input.isConnected) return;
      input.value = event.results[0][0].transcript;
      writeStatus(status, '语音已转写，请核对后提交。');
    };
    recognition.onerror = () => writeStatus(status, '语音转写不可用，请键入或手写。');
    recognition.onend = () => { if (activeRecognition === recognition) activeRecognition = null; };
    try { recognition.start(); }
    catch (_) { writeStatus(status, '语音转写未能启动。'); }
  }

  function normalRecitation(row) {
    return {
      ...row,
      itemId: row.itemId || row.item_id,
      logId: row.logId || row.log_id,
      subjectKey: row.subjectKey || row.subject_key,
      contentText: row.contentText || row.content_text
    };
  }

  function clozeFields(item) {
    const fields = (item.clozeAnswers || []).map(record => typeof record === 'string'
      ? { answer: record } : record).filter(record => String(record.answer ?? '').trim());
    if (fields.length) return { prompt: item.clozeText, fields };
    const original = String(item.contentText || '');
    const segment = original.match(/[\p{L}\p{N}][^\n；。;!?！？]{1,23}/u)?.[0]?.trim();
    if (!segment) return { prompt: item.title, fields: [] };
    return { prompt: original.replace(segment, '〔1〕____'), fields: [{ answer: segment }] };
  }

  function recitationItem(row, state) {
    const item = normalRecitation(row);
    const { prompt, fields } = clozeFields(item);
    const editable = Boolean(fields.length && !state.scenePreview && api().isLoggedIn() && (item.logId || item.itemId));
    return `<details class="v2-question-card scene-study-recit" data-study-recit>
      <summary>${esc(item.title || '背诵条目')}</summary>
      <p class="scene-preline">${esc(prompt || item.title)}</p>
      <div data-study-recit-form></div>
      ${editable ? '' : `<details><summary>查看原文</summary><p class="scene-preline">${esc(item.contentText)}</p></details>`}
    </details>`;
  }

  function bindRecitation(container, rows, state, profileId, onVerified) {
    container.querySelectorAll('[data-study-recit]').forEach((card, index) => {
      const item = normalRecitation(rows[index]);
      const { fields } = clozeFields(item);
      if (!fields.length || state.scenePreview || !api().isLoggedIn() || (!item.logId && !item.itemId)) return;
      const renderForm = () => {
        const target = card.querySelector('[data-study-recit-form]');
        if (!card.open || target.firstChild) return;
        const voiceAvailable = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
        target.innerHTML = `<form data-study-cloze>
          ${fields.map((field, i) => `<div class="scene-study-answer">
            <label>第 ${i + 1} 空<input class="v2-input" name="cloze-${i}" autocomplete="off" required></label>
            ${voiceAvailable ? btn('语音输入', `data-study-voice="${i}"`) : ''}
          </div>`).join('')}
          <div class="scene-actions"><button class="v2-btn v2-btn-primary">核验默写</button></div>
        </form>
        ${writingHtml('手写默写（按空格顺序逐行作答）')}
        <p role="status" data-study-feedback></p>
        <details><summary>核对原文</summary><p class="scene-preline">${esc(item.contentText)}</p></details>`;
        const form = target.querySelector('form');
        const status = target.querySelector('[data-study-feedback]');
        const expected = fields.map(field => field.answer);
        const log = async () => item.logId ? { profileId, item: { log_id: item.logId, verify_status: item.verify_status } }
          : post(`${art}/recitation/claim`, { profileId: profileId || '', itemId: item.itemId });
        let working = false;
        function showResult(passed, message = '') {
          card.classList.toggle('is-passed', passed);
          writeStatus(status, passed ? ['已过关 · 绿灯', message].filter(Boolean).join(' · ') : `未过关，已加入待复习队列。${message || ''}`);
          form.querySelectorAll('input,button').forEach(input => { input.disabled = true; });
          const handwriting = target.querySelector('[data-study-verify]');
          handwriting.setAttribute('data-study-complete', '');
          handwriting.disabled = true;
          invalidatePlan(state);
          onVerified?.(passed);
        }

        target.querySelectorAll('[data-study-voice]').forEach(button => {
          button.addEventListener('click', () => startVoice(form.elements.namedItem(`cloze-${button.dataset.studyVoice}`), status,
            item.subjectKey === 'en' && /[a-z]/i.test(expected[Number(button.dataset.studyVoice)]) ? 'en-US' : 'zh-CN'));
        });
        form.addEventListener('submit', async event => {
          event.preventDefault();
          if (working) return;
          const data = new FormData(form);
          const answers = fields.map((_, index) => String(data.get(`cloze-${index}`) ?? ''));
          working = true;
          try {
            const { gradeSmartFields } = await import('/public/shared/grade-answer-smart.mjs');
            const grade = gradeSmartFields(answers, fields, { subject: item.subjectKey, questionType: '填空', prompt: clozeFields(item).prompt });
            if (!grade.correct) return writeStatus(status, grade.feedback);
            const record = await log();
            if (record.item.verify_status === 'passed') return showResult(true, grade.feedback);
            const saved = await post(`${art}/recitation/offline/grade`, { logId: record.item.log_id, answers });
            showResult(true, saved.feedback || grade.feedback);
          } catch (error) { writeStatus(status, error.message || '核验记录保存失败。'); }
          finally { working = false; }
        });
        bindWriting(target, status, async imageBase64 => {
          if (working) return;
          working = true;
          try {
            const record = await log();
            if (record.item.verify_status === 'passed') return showResult(true);
            const result = await api().verifyHandwriting({
              taskType: 'recitation', itemId: record.item.log_id, profileId: record.profileId, imageBase64,
              expectedAnswer: expected.join('\n')
            });
            if (result.fallbackRequired) throw new Error(result.reason);
            showResult(Boolean(result.passed), result.feedback);
          } finally { working = false; }
        });
        renderMath(target);
      };
      card.addEventListener('toggle', renderForm);
    });
  }

  const skeleton = '<div class="student-task-skeleton" role="status" aria-label="读取任务"><span></span><span></span></div>';

  function recitationPath(state, subject, offset) {
    return `/api/v1/combat/recitation/pack?${new URLSearchParams({ stage: state.stage, subjectKey: subject,
      studentId: state.studentId || '', limit: 12, offset })}`;
  }

  function recitationSubjects(state, scope) {
    const available=state.stage==='junior' ? [...subjects,['phys','物理'],['chem','化学']] : subjects;
    return scope.length ? available.filter(([key]) => scope.includes(key)) : available;
  }

  function mountRecitation(root, state, ui, profileId, scope, { onVerified, compact = false } = {}) {
    const inScope = recitationSubjects(state, scope);
    if (!inScope.length) {
      root.innerHTML = '<section class="v2-card"><h2>挖空背诵</h2><p>当前绑定科目暂无背诵条目。</p></section>';
      return;
    }
    if (!inScope.some(([key]) => key === ui.recitationSubject)) ui.recitationSubject = inScope[0][0];
    const key = ui.recitationSubject;
    const offset = ui.recitationOffset || 0;
    const size = 12;
    root.innerHTML = `<section class="v2-card"><h2>${state.lockedStage === 'junior' ? '中考挖空背诵' : '五科挖空背诵'}</h2>
      ${group('背诵科目', inScope, key, 'data-study-subject')}
      <div data-study-entries>${compact ? skeleton : '<p role="status">正在读取背诵题库…</p>'}</div></section>`;
    root.querySelectorAll('[data-study-subject]').forEach(button => button.addEventListener('click', () => {
      ui.recitationSubject = button.dataset.studySubject;
      ui.recitationOffset = 0;
      mountRecitation(root, state, ui, profileId, scope, { onVerified, compact });
      root.querySelector(`[data-study-subject="${ui.recitationSubject}"]`)?.focus();
    }));
    const panel = root.querySelector('[data-study-entries]');
    const compendiumBar = !compact && state.lockedStage !== 'junior'
      ? `<div class="scene-actions" style="margin:8px 0 12px;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border:1px solid #CBD5E1;border-radius:10px;background:#FFFFFF;">
          <strong style="font-size:13px;color:#0F172A;">艺考生五科核心必背合集（870 条 · 双版 1:1 对齐）：</strong>
          ${btn('下载完整背诵版 (.docx)', 'data-study-compendium="art_compendium_full"', true)}
          ${btn('下载挖空默写版 (.docx)', 'data-study-compendium="art_compendium_blank"')}
        </div>`
      : '';
    root.querySelector('[data-study-compendium]')?.parentElement?.remove?.();
    panel.insertAdjacentHTML('beforebegin', compendiumBar);
    root.querySelectorAll('[data-study-compendium]').forEach(dlBtn => dlBtn.addEventListener('click', () => {
      const docType = dlBtn.dataset.studyCompendium;
      if (window.MingshiDownloads?.exportDocx) {
        window.MingshiDownloads.exportDocx({ docType }, { triggerBtn: dlBtn, loadingText: '正在导出合集...' }).catch(() => {});
      }
    }));
    const path = recitationPath(state, key, offset);
    const read = compact && taskCache() ? taskCache().read(path) : request(path);
    read.then(data => {
      if (!panel.isConnected) return;
      const items = data.items || [];
      panel.innerHTML = `${!compact && data.bankCount ? `<p class="scene-study-meta">背诵题库共 ${Number(data.bankCount).toLocaleString('zh-CN')} 条</p>` : ''}
        ${items.length ? items.map(item => recitationItem(item, state)).join('') : '<p>暂无背诵条目。</p>'}
        <div class="scene-actions scene-study-pagination">
          ${offset ? btn('上一页', 'data-study-page="prev"') : ''}
          ${data.hasMore ? btn('下一页', 'data-study-page="next"') : ''}
        </div>`;
      bindRecitation(panel, items, state, profileId, onVerified);
      panel.querySelectorAll('[data-study-page]').forEach(button => button.addEventListener('click', () => {
        ui.recitationOffset = Math.max(0, offset + (button.dataset.studyPage === 'prev' ? -size : size));
        mountRecitation(root, state, ui, profileId, scope, { onVerified, compact });
      }));
      renderMath(panel);
    }).catch(error => writeStatus(panel, error.message || '背诵题库读取失败。'));
  }

  function practicePaper(question, index) {
    const stem = question.stem || question.stemText;
    return `<article class="v2-question-card" data-study-question="${index}">
      <p class="scene-preline">${index + 1}. ${esc(stem)}</p>
      ${(question.options || []).map(choice => `<p>${esc(choice?.text ?? choice?.label ?? choice)}</p>`).join('')}
      <label>原作答（选项或文字）<input class="v2-input" name="raw-${index}" maxlength="4000" autocomplete="off"></label>
      ${manualMarks(`q-${index}`)}
      <details><summary>核对参考答案</summary><p class="scene-preline">${esc(question.answer)}</p>${window.MingshiV2NineDimensions?.render(question) || ''}</details>
      ${writingHtml()}<p role="status" data-study-feedback></p>
    </article>`;
  }

  function verifyQuestionPad(profileId, taskId, question, imageBase64, persistOriginal = false) {
    const math = question.subjectKey === 'math';
    const objective = Boolean(question.options?.length) || /选择|填空/.test(question.questionType || '');
    const taskType = persistOriginal && math ? (objective ? 'math_objective' : 'math_subjective') : 'practice_general';
    const choice = (question.options || []).length && String(question.answer || '').normalize('NFKC').trim()
      .match(/^(?:答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1];
    const expectedAnswer = choice || (!objective && question.analysis
      ? `${question.answer ?? ''}\n${question.analysis}` : question.answer);
    return api().verifyHandwriting({
      taskType, itemId: question.qId, stem: question.stem, expectedAnswer,
      imageBase64, profileId, sourceTaskId: taskId, gradingMode: objective ? 'objective' : 'subjective'
    });
  }

  function bindPracticeQuestion(root, profileId, taskId, question, onResult, persistOriginal = false) {
    const status = root.querySelector('[data-study-feedback]');
    bindWriting(root, status, async imageBase64 => {
      const data = await verifyQuestionPad(profileId, taskId, question, imageBase64, persistOriginal);
      if (data.fallbackRequired) throw new Error(data.reason);
      const value = data.passed ? 'right' : 'wrong';
      const radio = root.querySelector(`input[value="${value}"]`);
      if (radio && !radio.disabled) radio.checked = true;
      await onResult?.(value, question.subjectKey === 'math');
      writeStatus(status, data.feedback || (data.passed ? '核验通过。' : '答案未通过。'));
    });
  }

  function mountVariantWriting(root, question, onGrade) {
    root.innerHTML = `${writingHtml()}<p role="status" data-study-variant-feedback></p>`;
    const status = root.querySelector('[data-study-variant-feedback]');
    bindWriting(root, status, async imageBase64 => {
      const grade = await verifyQuestionPad(null, null, question, imageBase64);
      if (grade.fallbackRequired) throw new Error(grade.reason);
      onGrade(Boolean(grade.passed));
      writeStatus(status, grade.feedback || (grade.passed ? '本题核验通过。' : '本题答案未通过。'));
    });
  }

  function mountTaskHelp(root, state, profileId, questions, wrongIds = []) {
    if (!['full_time', 'weekend_burst'].includes(state.activeScene)) return;
    const wrong = new Set(wrongIds);
    const nodes = new Map();
    for (const question of questions) {
      const nodeId = question.manualNodeId || question.nodeId;
      if (!nodeId || (!wrong.has(question.qId) && store().getNodeLightInfo(nodeId).light !== 'red')) continue;
      if (!nodes.has(nodeId)) nodes.set(nodeId, {
        nodeId, nodeTitle: question.manualNodeTitle || question.nodeTitle || '红灯考点',
        subjectKey: question.subjectKey, profileId, wrongQIds: []
      });
      if (wrong.has(question.qId)) nodes.get(nodeId).wrongQIds.push(question.qId);
    }
    root.innerHTML = nodes.size ? `<ul class="scene-node-list">${[...nodes.values()].map(node => `
      <li><strong>${esc(node.nodeTitle)}</strong>${btn('呼叫老师讲解', `data-study-help="${esc(node.nodeId)}"`)}</li>`).join('')}</ul>` : '';
    root.querySelectorAll('[data-study-help]').forEach(button => button.addEventListener('click', () => {
      window.MingshiV2Components.CallTeacherModal.open(nodes.get(button.dataset.studyHelp));
    }));
  }

  function mountSprintPractice(root, state, ui, record) {
    const { task, profile, questions = [] } = record;
    const print = ui.practiceMode === 'print';
    if (!questions.length) {
      root.innerHTML = '<section class="v2-card"><p>今日任务暂无可练题目。</p></section>';
      return;
    }
    root.innerHTML = `<section class="v2-card"><h2>第 ${Number(task.dayIndex)} 日练习</h2>
      ${group('练习作答方式', [['online', '线上手写'], ['print', '打印回填']], print ? 'print' : 'online', 'data-study-mode')}
      <form data-study-grade>
        ${print ? `<p>请勾选错题，逐题核对后确认。回填仅作自报，未勾选题目不自动记对。</p>
          <div class="scene-actions">${btn('打印练习单', 'data-study-print')}</div>
          <fieldset class="scene-study-refill"><legend>错题题号</legend>
            ${questions.map((q, i) => `<label><input type="checkbox" name="wrong" value="${i}"> ${i + 1}</label>`).join('')}
          </fieldset><label><input type="checkbox" name="checked" required> 已核对本卷全部题目</label>` : questions.map(practicePaper).join('')}
        <div class="scene-actions"><button class="v2-btn v2-btn-primary">${print ? '提交回填' : '提交练习'}</button></div>
        <p role="status" data-study-grade-feedback></p>
      </form><div data-study-task-help></div></section>`;
    const helpPanel = root.querySelector('[data-study-task-help]');
    mountTaskHelp(helpPanel, state, profile.profileId, questions, task.wrongQIds);
    root.querySelectorAll('[data-study-mode]').forEach(button => button.addEventListener('click', () => {
      ui.practiceMode = button.dataset.studyMode;
      mountSprintPractice(root, state, ui, record);
      root.querySelector(`[data-study-mode="${ui.practiceMode}"]`)?.focus();
    }));
    root.querySelector('[data-study-print]')?.addEventListener('click', () => {
      api().printHtmlDocument({ title: '今日练习', subtitle: task.taskDate, htmlBody: questions.map((question, i) => `
        <section style="break-inside:avoid"><p>${i + 1}. ${esc(question.stem)}</p>
        ${(question.options || []).map(option => `<p>${esc(option?.text ?? option?.label ?? option)}</p>`).join('')}
        <p style="height:70px">作答区</p></section>`).join('') });
      if (!state.scenePreview) post(`${art}/tasks/mark-printed`, { taskId: task.taskId }).catch(() => {});
    });
    root.querySelectorAll('[data-study-question]').forEach((card, index) => {
      bindPracticeQuestion(card, profile.profileId, task.taskId, questions[index]);
    });
    const form = root.querySelector('[data-study-grade]');
    const submit = form.querySelector('button[type="submit"], button:not([type])');
    const feedback = form.querySelector('[data-study-grade-feedback]');
    const lockResult = () => {
      const missed = new Set(record.task.wrongQIds);
      questions.forEach((question, index) => {
        const wrong = missed.has(question.qId);
        const input = print ? form.querySelector(`input[name="wrong"][value="${index}"]`)
          : form.querySelector(`input[name="q-${index}"][value="${wrong ? 'wrong' : 'right'}"]`);
        if (input) input.checked = wrong || !print;
      });
      if (print) form.elements.namedItem('checked').checked = true;
      for (const field of form.querySelectorAll('input, button:not([data-study-print])')) field.disabled = true;
      writeStatus(feedback, `已保存 · 共 ${questions.length} 题，错 ${missed.size} 题。` +
        (record.task.remediationRequired ? '需完成任务补救，掌握度按实际得分计算。' : ''));
    };
    if (task.gradedAt) lockResult();
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || record.task.gradedAt) return;
      if (state.scenePreview) return writeStatus(feedback, '切换到正式学员账号后可保存。');
      const data = new FormData(form);
      if (!print && questions.some((_, i) => !data.has(`q-${i}`) && !String(data.get(`raw-${i}`) || '').trim())) return writeStatus(feedback, '请逐题键入答案或提交自评待核。');
      const wrongIndexes = print ? data.getAll('wrong').map(Number)
        : questions.flatMap((_, i) => data.get(`q-${i}`) === 'wrong' ? [i] : []);
      const wrongQIds = wrongIndexes.map(i => questions[i].qId);
      if (print && !data.has('checked')) return writeStatus(feedback, '请先核对本卷全部题目。');
      submit.disabled = true;
      try {
        const result = await post(`${art}/tasks/grade`, {
          taskId:task.taskId, profileId:profile.profileId, questionIds:questions.map(q=>q.qId), wrongQIds,
          mode:print?'print':'online', ...(print?{}:{answers:questions.map((q,i)=>({
            qId:q.qId,answer:data.get('raw-'+i)||'',selfMark:data.get('q-'+i)
          }))})
        });
        if (result.pendingReview) {
          form.dataset.pending='1';
          for (const field of form.querySelectorAll('input')) field.disabled=true;
          return writeStatus(feedback,result.message);
        }
        writeStatus(feedback, wrongQIds.length ? `已保存 · ${wrongQIds.length} 道错题进入错题本。` : '已保存 · 本次练习全部正确。');
        feedback.classList.toggle('is-passed', !wrongQIds.length);
        if (result.task) record.task = result.task;
        if (record.task.gradedAt) lockResult();
        invalidatePlan(state);
        mountTaskHelp(helpPanel, state, profile.profileId, questions, wrongQIds);
      } catch (error) { writeStatus(feedback, error.message || '练习结果保存失败。'); }
      finally { submit.disabled = Boolean(record.task.gradedAt || form.dataset.pending); }
    });
    renderMath(root);
  }

  function boundQuestion(q, scope) {
    return !scope.length || scope.includes(q.subjectKey || q.subject_key);
  }

  function mountYesterday(root, state, options, scope) {
    const profileId = options.profile?.profileId || '';
    const activeTask = options.task;
    const today = store().todayShanghaiIso?.() || day(new Date());
    const yesterday = day(new Date(Date.now() - 86400000));
    root.innerHTML = `<section class="v2-card">${options.compact ? '' : '<h2>昨日原题与待核验默写</h2>'}<div data-study-review>${options.compact ? skeleton : '<p role="status">正在读取记录…</p>'}</div></section>`;
    const panel = root.querySelector('[data-study-review]');
    if (state.scenePreview) {
      panel.innerHTML = '<p>正式学习记录将在这里显示。</p>';
      return;
    }
    const rumination = store().isRuminationRequiredNow?.();
    const recitationParams = new URLSearchParams({ date: today, ...(profileId ? { profileId } : {}) });
    const originalsParams = new URLSearchParams({ profileId, date: today, ...(activeTask?.taskId ? { activeTaskId: activeTask.taskId } : {}) });
    const path = `${art}/recitation/today?${recitationParams}`;
    const recitations = (options.compact && taskCache() ? taskCache().read(path) : request(path))
      .catch(error => error.status === 404 ? null : Promise.reject(error));
    const hasEarlierDay = profileId && (!options.tasks || options.tasks.some(task => task.taskDate < today && ['study', 'remedy'].includes(task.taskKind || 'study')));
    const originals = hasEarlierDay ? request(`${art}/yesterday-hub?${originalsParams}`) : Promise.resolve(null);
    Promise.all([recitations, originals]).then(([recitation, hub]) => {
      if (!panel.isConnected) return;
      const sourceTask = hub?.isDay1Preview ? null : hub?.sourceTask;
      const actual = sourceTask ? (hub.yesterdayQuestions || []).filter(item => (!state.lockedStage || !item.stage || item.stage === state.stage || (state.stage === 'art_culture' && item.stage === 'senior')) && boundQuestion(item, scope)) : [];
      const local = actual.length ? [] : (state.wrongBank || []).filter(item => !item.resolved
        && (!item.stage || item.stage === state.stage || (state.stage === 'art_culture' && item.stage === 'senior'))
        && (options.compact || (item.updatedAt || item.addedAt) && day(new Date(item.updatedAt || item.addedAt)) === yesterday)
        && boundQuestion(item, scope)).map(item => ({ ...item, manualNodeId: item.nodeId, manualNodeTitle: item.nodeTitle }));
      const questions = [...actual, ...local];
      const items = (recitation?.pendingVerifications || hub?.yesterdayRecitations || []).filter(item => boundQuestion(item, scope));
      const gate = rumination ? `<div class="scene-actions">${btn('开始早读反刍核验', 'data-study-rumination', true)}</div>` : '';
      panel.innerHTML = `${gate}<h3>${options.compact ? '待消错题' : '昨日原题'}</h3>${questions.length ? questions.map(practicePaper).join('') : '<p>暂无待复习原题。</p>'}
        <h3>待核验默写 · ${items.length} 条</h3>
        ${items.length ? items.map(item => recitationItem(item, state)).join('') : '<p>暂无待核验默写。</p>'}`;
      panel.querySelector('[data-study-rumination]')?.addEventListener('click', () => window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded());
      bindRecitation(panel, items, state, recitation?.profileId || profileId);
      panel.querySelectorAll('[data-study-question]').forEach((card, index) => {
        const question = questions[index];
        const status = card.querySelector('[data-study-feedback]');
        const radios = [...card.querySelectorAll('input[type="radio"]')];
        if (question.verifyStatus === 'right' || question.verifyStatus === 'wrong') {
          radios.find(radio => radio.value === question.verifyStatus).checked = true;
        }
        const isD1 = index < actual.length;
        // A lost acknowledgement leaves an immutable pending attempt. Reopen or
        // resubmit the very same answer until the server confirms that event.
        const pending = () => !isD1 && state.trainingPending?.find(item =>
          item.studentId === state.studentId && item.type === 'daily_review' && item.stage === state.stage &&
          item.answers?.length === 1 && item.answers[0].qId === question.qId);
        const reviewId = isD1 ? '' : pending()?.attemptId || crypto.randomUUID();
        let saving = false;
        const save = async value => {
          if (isD1) {
            const result = await post(`${art}/yesterday-hub/verify-question`, {
              profileId, sourceTaskId: sourceTask.taskId, qId: question.qId, status: value,
              todayTaskId: activeTask?.taskId || hub.activeTask?.taskId || '',
              answer:card.querySelector('[name^="raw-"]')?.value || ''
            });
            if (result.pendingReview) {
              card.dataset.reviewSaved='1';
              card.querySelector('[name^="raw-"]').disabled=true;
            }
            invalidatePlan(state);
          } else {
            const report = await store().submitExamDiagnosis({ attemptId:reviewId, type: 'daily_review', title: '昨日原题核验',
              stage: state.stage, subjectKey: question.subjectKey,
              questionResults: [{ ...question, picked: undefined, nodeId: question.manualNodeId, nodeTitle: question.manualNodeTitle, isCorrect: value === 'right' }] });
            if (!report) throw new Error('同步失败，本次选择已保留。请重试同步。');
            card.dataset.reviewSaved = '1';
          }
        };
        const submit = isD1 ? null : document.createElement('button');
        const commit = async value => {
          if (saving || card.dataset.reviewSaved === '1') return;
          if (!value) return writeStatus(status, '请先选择本题结果。');
          saving = true;
          if (submit) submit.disabled = true;
          radios.forEach(input => { input.disabled = true; });
          try {
            await save(value);
            writeStatus(status, '已保存本题'+(value==='right'?'自评做对':'自评有误')+'，待复核，不直接计为通过。');
          } catch (error) { writeStatus(status, error.message || '未能保存本题核验记录。'); }
          finally {
            const saved = card.dataset.reviewSaved === '1';
            if (saved || pending()) {
              card.querySelector('[data-study-verify]')?.setAttribute('data-study-complete', '');
              card.querySelector('[data-study-verify]')?.setAttribute('disabled', '');
            }
            radios.forEach(input => { input.disabled = saved || Boolean(pending()); });
            if (submit && !saved && pending()) submit.textContent = '重试同步本题';
            if (submit) submit.disabled = saved;
            saving = false;
          }
        };
        if (submit) {
          submit.type = 'button';
          submit.className = 'v2-btn v2-btn-primary';
          submit.textContent = '确认本题核验结果';
          const queued = pending();
          if (queued) {
            card.querySelector('[data-study-verify]')?.setAttribute('disabled', '');
            for (const radio of radios) {
              radio.checked = radio.value === queued.answers[0].selfMark;
              radio.disabled = true;
            }
            submit.textContent = '重试同步本题';
          }
          submit.onclick = () => void commit(radios.find(input => input.checked)?.value);
          status.before(submit);
        }
        for (const radio of radios) radio.addEventListener('change', () => {
          if (isD1) void commit(radio.value);
          else writeStatus(status, '可修改选择，确认后计入本次复盘。');
        });
        bindPracticeQuestion(card, profileId, sourceTask?.taskId, question,
          isD1 ? commit : null, isD1);
      });
      renderMath(panel);
    }).catch(error => {
      if (!panel.isConnected) return;
      panel.innerHTML = `<p role="status">${esc(error.message || '核验记录读取失败。')}</p>`;
      if (rumination) {
        panel.insertAdjacentHTML('beforeend', btn('开始早读反刍核验', 'data-study-rumination', true));
        panel.querySelector('[data-study-rumination]').addEventListener('click', () => window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded());
      }
    });
  }

  function mountWrongBook(root, state, options) {
    const mount = (extra = []) => window.MingshiV2Modules.Module4Exam.render(root, {
      ...state, wrongBank: [...new Map([...(state.wrongBank || []), ...extra].map(item => [item.qId, item])).values()]
    }, { view: 'wrongbook', subjectKey: options.subjectKey });
    if (!options.profile?.profileId || state.scenePreview) return mount();
    root.innerHTML = '<p role="status">正在读取错题本…</p>';
    const params = new URLSearchParams({ profileId: options.profile.profileId, status: 'stubborn' });
    request(`${art}/wrong-book?${params}`).then(data => {
      if (!root.isConnected) return;
      mount((data.items || []).filter(item => item.origQuestion).map(item => ({
        ...item.origQuestion, qId: item.qId, nodeId: item.manualNodeId, nodeTitle: item.nodeTitle,
        subjectKey: item.subjectKey, wrongCount: item.wrongCount, stage: state.stage
      })));
    }).catch(error => {
      if (!root.isConnected) return;
      writeStatus(root, error.message || '错题本读取失败，请检查网络。');
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'v2-btn';
      retry.textContent = '重新加载错题本';
      retry.onclick = () => mountWrongBook(root, state, options);
      root.append(retry);
    });
  }

  function render(root, state, options = {}) {
    activeRecognition?.abort?.();
    activeRecognition = null;
    for (const canvas of pads) {
      if (!canvas.isConnected || root.contains(canvas)) {
        canvas.__hwController?.destroy();
        pads.delete(canvas);
      }
    }
    const ui = studyView(state);
    if (options.initialTab && !options.practiceOnly) ui.tab = options.initialTab;
    const scope = state.activeScene === 'weekend_burst' ? (state.sceneSubjects || [])
      : state.lockedStage === 'junior' ? store().getSubjectsForStage(state.stage).map(subject => subject.key) : [];
    const hasEnPass = state.stage !== 'junior' && (!scope.length || scope.includes('en')) && window.MingshiV2Components?.EnglishDailyPass;
    const studyTabs = hasEnPass ? [...tabs, ['en_pass', '英语四项过关']] : tabs;
    const panelId = 'sceneStudyPanel';
    root.innerHTML = `<div class="scene-study">
      ${options.practiceOnly ? '' : group('学练背核验', studyTabs, ui.tab, 'data-study-tab')}<div id="${panelId}"></div>
    </div>`;
    root.querySelectorAll('[data-study-tab]').forEach(button => button.addEventListener('click', () => {
      ui.tab = button.dataset.studyTab;
      render(root, state, { ...options, initialTab: '' });
      root.querySelector(`[data-study-tab="${ui.tab}"]`)?.focus();
    }));
    const panel = root.querySelector(`#${panelId}`);
    if (!options.practiceOnly && ui.tab === 'en_pass' && hasEnPass) {
      return window.MingshiV2Components.EnglishDailyPass.render(panel);
    }
    if (!options.practiceOnly && ui.tab === 'recitation') return mountRecitation(panel, state, ui, options.profile?.profileId, scope);
    if (!options.practiceOnly && ui.tab === 'yesterday') return mountYesterday(panel, state, options, scope);
    if (store().isRuminationRequiredNow?.()) {
      panel.innerHTML = `<section class="v2-card"><h2>今日练习待解锁</h2>
        <p>完成昨日错题重做与默写核验后，可领取今日练习。</p>
        ${btn('打开昨日核验', 'data-study-unlock', true)}</section>`;
      panel.querySelector('[data-study-unlock]').addEventListener('click', () => {
        if (options.practiceOnly) return window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded();
        ui.tab = 'yesterday';
        render(root, state, { ...options, initialTab: '' });
      });
      return;
    }
    panel.innerHTML = `${options.practiceOnly ? '' : `<div class="scene-actions scene-study-secondary">${btn(ui.wrongBook ? '返回刷题' : '自动错题本', 'data-study-wrong')}</div>`}<div data-study-practice></div>`;
    panel.querySelector('[data-study-wrong]')?.addEventListener('click', () => { ui.wrongBook = !ui.wrongBook; render(root, state, options); });
    const active = panel.querySelector('[data-study-practice]');
    if (!options.practiceOnly && ui.wrongBook) return mountWrongBook(active, state, options);
    if (options.task?.taskId && options.profile?.profileId && !state.scenePreview) {
      active.innerHTML = '<section class="v2-card"><p role="status">正在读取今日任务…</p></section>';
      window.MingshiV2Modules.ModuleScenePlanning.loadSprintDay(options.task.taskId)
        .then(record => { if (active.isConnected) mountSprintPractice(active, state, ui, record); })
        .catch(error => { if (active.isConnected) writeStatus(active, error.message || '今日任务未能加载。'); });
      return;
    }
    options.showPractice?.(active);
  }

  function todayScope(state, subjectKey) {
    const account = api().getSessionAuth?.();
    if (account?.scopedMembership && account.enrolledSubjects?.length) {
      return subjectKey && account.enrolledSubjects.includes(subjectKey) ? [subjectKey] : account.enrolledSubjects;
    }
    return subjectKey ? [subjectKey] : state.lockedStage === 'junior' ? store().getSubjectsForStage(state.stage).map(subject => subject.key) : [];
  }

  function renderTodayRecitation(root, state, { subjectKey, onVerified, compact } = {}) {
    mountRecitation(root, state, studyView(state), '', todayScope(state, subjectKey), { onVerified, compact });
  }

  function prefetchTodayRecitation(state, { subjectKey } = {}) {
    const subjects = recitationSubjects(state, todayScope(state, subjectKey));
    const ui = studyView(state);
    const picked = subjects.find(([key]) => key === ui.recitationSubject) || subjects[0];
    if (picked) return taskCache()?.read(recitationPath(state, picked[0], ui.recitationOffset || 0)).catch(() => {});
  }

  function renderTodayReview(root, state, options) {
    mountYesterday(root, state, options, todayScope(state, state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined));
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleSceneStudy = { render, renderTodayRecitation, prefetchTodayRecitation, renderTodayReview, mountVariantWriting, openYesterday };
})();

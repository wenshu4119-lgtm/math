(() => {
  'use strict';

  const store = () => window.MingshiV2Store;
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  const activity = new Map();

  function stateFor(scene, state) {
    const key = [state.sceneCategory || scene, state.studentId, state.stage, Boolean(state.scenePreview)].join(':');
    if (!activity.has(key)) {
      activity.set(key, { selection: null, variant: null, variantCursor: new Map() });
    }
    return activity.get(key);
  }

  function go(module, opts) {
    store().setActiveModule(module, opts);
  }

  function action(label, id, primary = false) {
    return `<button type="button" class="v2-btn ${primary ? 'v2-btn-primary' : ''}" data-scene-action="${id}">${label}</button>`;
  }

  function bind(root, id, handler) {
    root.querySelector(`[data-scene-action="${id}"]`)?.addEventListener('click', handler);
  }

  function taskFeedback(message, type = 'warn') {
    window.MingshiV2App?.toast?.(message, type);
  }

  function renderAgain() {
    window.MingshiV2App?.renderApp?.();
  }

  function section(title, description, content) {
    return `<section class="v2-card scene-card"><div class="scene-section-head"><h2>${esc(title)}</h2>${description ? `<p>${esc(description)}</p>` : ''}</div>${content}</section>`;
  }

  function redNodes(state, subject = 'all') {
    return store().getAllNodesForStage(state.stage, subject)
      .map(node => ({ ...node, light: store().getNodeLightInfo(node.nodeId, node), questionCount: store().getNodeQuestionCount(node.nodeId) }))
      .filter(node => !node.light.lockedGray && node.light.light === 'red')
      .sort((a, b) => Number(Boolean(b.examHot || b.highFrequency)) - Number(Boolean(a.examHot || a.highFrequency))
        || b.questionCount - a.questionCount
        || b.light.wrongBankCount - a.light.wrongBankCount);
  }

  function titleLabel(stage, subject) {
    return store().getSubjectShortLabel(stage, subject);
  }

  function burstStageLabel(state) {
    return state.stage === 'junior' ? '初中' : '高中';
  }

  function exportHandout(button, state, scene, nodes, subjectKey = 'all') {
    if (!nodes.length) return taskFeedback('请先选中需要练习的考点。');
    button.disabled = true;
    const fileName = {
      full_time: '全脱产冲刺营靶向讲义.docx',
      weekend_burst: `${burstStageLabel(state)}单科靶向爆破讲义.docx`,
      online_member: '九维母题自学讲义.docx'
    }[scene];
    return (state.scenePreview
      ? api().downloadGuestSampleDocx(nodes[0].subjectKey, state.stage)
      : api().downloadSceneHandout({
        studentId: state.studentId, stage: state.stage, scene, learnerCategory: state.sceneCategory, subjectKey, nodeIds: nodes.map(n => n.nodeId)
      }, fileName))
      .then(() => taskFeedback('Word 讲义已开始下载。', 'success'))
      .catch(error => taskFeedback(error.message || '讲义导出失败，请重试。'))
      .finally(() => { button.disabled = false; });
  }

  function mountOnlinePlanner(root, state, ui) {
    const red = redNodes(state).slice(0, 50);
    if (!ui.selection) ui.selection = new Set(red.slice(0, 3).map(n => n.nodeId));
    const chosen = () => red.filter(n => ui.selection.has(n.nodeId));
    root.innerHTML = section('红灯自学讲义', '讲义含零基础公式推导与九维解析。免费体验可导出一份。', red.length ? `
      <fieldset class="scene-node-options"><legend>选择考点</legend>
        ${red.map(n => `<label><input type="checkbox" data-scene-pick="${esc(n.nodeId)}" ${ui.selection.has(n.nodeId) ? 'checked' : ''}>
          <span>${esc(titleLabel(state.stage, n.subjectKey))} · ${esc(n.title)}</span></label>`).join('')}
      </fieldset>
      <div class="scene-actions">
        ${action('导出 Word 讲义', 'handout', true)}
        ${action('加入练习', 'add-practice')}
        ${action('会员激活', 'membership')}
      </div>` : `<p>暂无红灯考点。完成快测或试卷诊断后可选题。</p><div class="scene-actions">${action('返回灯盘', 'lights', true)}${action('会员激活', 'membership')}</div>`);
    root.querySelectorAll('[data-scene-pick]').forEach(input => input.addEventListener('change', () => {
      if (input.checked && chosen().length >= 10) {
        input.checked = false;
        taskFeedback('每份讲义可选至多 10 个考点。');
        return;
      }
      if (input.checked) ui.selection.add(input.dataset.scenePick);
      else ui.selection.delete(input.dataset.scenePick);
    }));
    bind(root, 'lights', () => go('lights'));
    bind(root, 'membership', () => go('member'));
    bind(root, 'handout', event => exportHandout(event.currentTarget, state, 'online_member', chosen()));
    bind(root, 'add-practice', async event => {
      if (!chosen().length) return taskFeedback('请先选择要练习的考点。');
      const button = event.currentTarget;
      button.disabled = true;
      try {
        for (const node of chosen()) await store().addSingleNodeToDaily(node.nodeId);
        go('daily');
      } catch (error) {
        taskFeedback(error.message || '添加任务失败，请重试。');
      } finally {
        button.disabled = false;
      }
    });
  }

  function bindHelpButtons(root, state, nodes) {
    const nodeIndex = new Map(nodes.map(node => [node.nodeId, node]));
    root.querySelectorAll('[data-scene-help]').forEach(button => button.addEventListener('click', () => {
      const node = nodeIndex.get(button.dataset.sceneHelp);
      if (!node) return;
      window.MingshiV2Components.CallTeacherModal.open({
        nodeId: node.nodeId, nodeTitle: node.title, chapterTitle: node.chapterTitle, subjectKey: node.subjectKey,
        wrongQIds: (state.wrongBank || []).filter(row => row.nodeId === node.nodeId && !row.resolved).map(row => row.qId)
      });
    }));
  }

  function weekendMenu(subjects, subjectKey) {
    return `<div class="scene-burst-scope"><label><span>爆破科目</span>
      <select class="v2-select" data-scene-weekend-subject${subjects.length === 1 ? ' aria-readonly="true"' : ''}>
        ${subjects.map(subject => `<option value="${esc(subject.key)}"${subject.key === subjectKey ? ' selected' : ''}>${esc(subject.short || subject.label)}${subjects.length > 1 ? `（${subject.maxScore || 100} 分）` : ''}</option>`).join('')}
      </select></label></div>`;
  }

  function bindWeekendSubjects(root, subjectKey) {
    root.querySelector('[data-scene-weekend-subject]')?.addEventListener('change', event => {
      if (event.currentTarget.value === subjectKey) return;
      store().setSelectedSubject(event.currentTarget.value);
      document.querySelector('[data-scene-weekend-subject]')?.focus({ preventScroll: true });
    });
  }

  function normalAnswer(answer) {
    return String(answer || '').normalize('NFKC').toUpperCase().replace(/[\s$]/g, '');
  }

  function choiceAnswer(question) {
    if (!question.options.length) return null;
    return String(question.answer).normalize('NFKC').trim()
      .match(/^(?:答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1]
      ?.toUpperCase().match(/[A-H]/g)?.sort() || null;
  }

  async function beginWeekendVariant(state, ui, node) {
    try {
      const rows = await api().fetchNodeQuestions(state.stage, node.subjectKey, node.nodeId, node.title, 8);
      const usable = rows.filter(q => q.stem && q.answer && q.answer !== '略'
        && (!q.options.length || choiceAnswer(q)) && (state.scenePreview || !q.isFallback));
      if (usable.length < 2) return taskFeedback('题库暂未收录该考点的两道完整变式题。');
      const variants = usable.filter(q => q.isVariant || q.variantOfId);
      const pool = variants.length >= 2 ? variants : usable;
      const cursor = ui.variantCursor.get(node.nodeId) || 0;
      const questions = [pool[cursor % pool.length], pool[(cursor + 1) % pool.length]];
      ui.variantCursor.set(node.nodeId, cursor + 2);
      ui.variant = { node, questions, mode: 'online', handwriting: new Map(), attemptId:crypto.randomUUID() };
      renderAgain();
    } catch (error) {
      taskFeedback(error.message || '变式题暂时无法加载。');
    }
  }

  function variantFigure(question) {
    if (question.diagramSvg) return `<img class="plan-question-image" src="data:image/svg+xml,${esc(encodeURIComponent(question.diagramSvg))}" alt="题目配图">`;
    if (question.imageUrl) {
      try {
        const image = new URL(question.imageUrl, window.location.href);
        if (['https:', 'http:'].includes(image.protocol)) return `<img class="plan-question-image" src="${esc(image.href)}" alt="题目配图">`;
      } catch (_) {}
    }
    return '';
  }

  function mountWeekendVariant(root, state, ui) {
    const { node, questions, result, mode, handwriting } = ui.variant;
    const print = mode === 'print';
    root.innerHTML = section(`${node.title} · 变式闯关`, '两道变式均正确后转绿。', `
      ${result ? '' : `<div class="scene-view-controls" role="group" aria-label="作答方式">
        <button type="button" class="scene-view-button" data-scene-variant-mode="online" aria-pressed="${!print}">${state.scenePreview ? '在线作答' : '线上手写或作答'}</button>
        <button type="button" class="scene-view-button" data-scene-variant-mode="print" aria-pressed="${print}">打印回填</button>
      </div>`}
      <form data-scene-variant-form>
        ${print && !result ? `<div class="scene-print-refill">
          ${action('打印练习题', 'print-variant')}
          <fieldset class="scene-variant-item"><legend>勾选做错的题号</legend>
            ${questions.map((_, i) => `<label><input type="checkbox" name="wrong" value="${i}"> 第 ${i + 1} 题</label>`).join('')}
            <label><input type="checkbox" required> 我已完成并核对两道练习题</label>
          </fieldset>
        </div>` : questions.map((q, i) => `<fieldset class="scene-variant-item"><legend>变式 ${i + 1}</legend>
          <p class="scene-preline">${esc(q.stem)}</p>${variantFigure(q)}
          ${q.options.length ? q.options.map((option, index) => {
            const text = String(option?.text ?? option?.label ?? option);
            const letter = normalAnswer(option?.key || text.trim().match(/^([A-HＡ-Ｈ])[.．、:：)）]/i)?.[1] || String.fromCharCode(65 + index));
            const multiple = choiceAnswer(q).length > 1;
            return `<label><input type="${multiple ? 'checkbox' : 'radio'}" name="variant-${i}" value="${esc(letter)}" ${result ? 'disabled' : ''}> ${esc(text)}</label>`;
          }).join('') : `<label>填写最终答案<input class="v2-input" name="variant-${i}" autocomplete="off" ${result ? 'disabled' : ''}></label>`}
          ${!result && !state.scenePreview ? `<div data-variant-writing="${i}"></div>` : ''}
          ${result?.[i].feedback ? `<p>${esc(result[i].feedback)}</p>` : ''}
          ${result ? `<details><summary>${result[i].isCorrect ? '作答正确 · 查看解析' : '查看参考答案与解析'}</summary><p>${esc(q.answer)}</p>${window.MingshiV2NineDimensions?.render(q) || `<p class="scene-preline">${esc(q.analysis)}</p>`}</details>` : ''}
        </fieldset>`).join('')}
        <div class="scene-actions">
          ${result ? `<strong>${result.every(q => q.isCorrect) ? '已转绿' : '红灯保留，可继续练习'}</strong>` : `<button type="submit" class="v2-btn v2-btn-primary">${print ? '确认回填' : '提交练习'}</button>`}
          ${action(result ? '返回考点清单' : '关闭练习', 'close-variant')}
        </div>
      </form>`);
    bind(root, 'close-variant', () => { ui.variant = null; renderAgain(); });
    root.querySelectorAll('[data-variant-writing]').forEach(host => {
      const index = Number(host.dataset.variantWriting);
      const question = questions[index];
      window.MingshiV2Modules.ModuleSceneStudy?.mountVariantWriting(host, question, passed => handwriting.set(index, passed));
      root.querySelectorAll(`[name="variant-${index}"]`).forEach(input => input.addEventListener('input', () => handwriting.delete(index)));
    });
    bind(root, 'print-variant', () => api().printHtmlDocument({
      title: `${node.title} · 单科爆破练习`,
      subtitle: titleLabel(state.stage, node.subjectKey),
      htmlBody: questions.map((q, i) => `<section style="break-inside:avoid"><h2>第 ${i + 1} 题</h2><p>${esc(q.stem)}</p>${variantFigure(q)}
        ${q.options.map(option => `<p>${esc(option?.text ?? option?.label ?? option)}</p>`).join('')}
        <p style="height:100px">作答区</p></section>`).join('')
    }));
    root.querySelectorAll('[data-scene-variant-mode]').forEach(button => button.addEventListener('click', () => {
      const newMode = button.dataset.sceneVariantMode;
      if (newMode === mode) return;
      ui.variant.mode = newMode;
      mountWeekendVariant(root, state, ui);
      window.MingshiV2App?.renderMath?.(root);
      root.querySelector(`[data-scene-variant-mode="${newMode}"]`)?.focus();
    }));
    root.querySelector('form')?.addEventListener('submit', async event => {
      event.preventDefault();
      const variant = ui.variant;
      if (variant?.questions !== questions || variant.saving || variant.result) return;
      const answers = new FormData(event.currentTarget);
      if (!print && questions.some((_, index) => !handwriting.has(index) && !String(answers.get(`variant-${index}`) || '').trim())) {
        taskFeedback('请完成两道变式题。');
        return;
      }
      let gradeAnswerSmart;
      if (!print) {
        try { ({ gradeAnswerSmart } = await import('/public/shared/grade-answer-smart.mjs')); }
        catch { return taskFeedback('判分暂时无法加载，请重试。'); }
        if (!root.isConnected || ui.variant?.questions !== questions || ui.variant.mode !== mode || ui.variant.result) return;
      }
      const questionResults = questions.map((q, i) => {
        const expected = choiceAnswer(q);
        const typedAnswer = answers.get(`variant-${i}`);
        const grade = print || handwriting.has(i) ? null : gradeAnswerSmart(
          expected ? answers.getAll(`variant-${i}`).join('') : typedAnswer, expected ? expected.join('') : q.answer,
          { choice: Boolean(expected), subject: q.subjectKey || node.subjectKey, questionType: q.questionType || q.type,
            juniorMath: q.manualNodeId?.startsWith('junior_math_pep_'),
            prompt: q.stem, detailAnalysis: q.detailAnalysis ?? q.detail_analysis_json }
        );
        const matched = print ? !answers.getAll('wrong').includes(String(i)) : (handwriting.get(i) ?? grade.correct);
        return { ...q, nodeId: node.nodeId, nodeTitle: node.title,
          ...(!print && expected && !handwriting.has(i) && { picked: answers.getAll(`variant-${i}`).join('') }),
          isCorrect: matched, feedback: grade?.feedback };
      });
      variant.saving = true;
      try {
        const report = await store().submitExamDiagnosis({
          attemptId:variant.attemptId, mode:print ? 'print' : 'handwriting', checked:print,
          type:'weekend_burst', title:'单科爆破变式闯关', stage:state.stage, subjectKey:node.subjectKey, questionResults
        });
        if (report && ui.variant === variant) {
          variant.result = questionResults;
          renderAgain();
        }
      } finally { variant.saving = false; }
    });
  }

  function mountWeekend(root, state, ui) {
    const modules = window.MingshiV2Modules;
    const grant = state.activeModule === 'planner' ? modules.ModuleDynamicPlan?.singleMembershipSubjects?.(state) : null;
    const subjects = store().getSubjectsForStage(state.stage).filter(subject => !grant || grant.has(subject.key));
    const subjectKey = subjects.find(subject => subject.key === state.selectedSubject)?.key || subjects[0]?.key;
    if (!subjectKey) {
      root.innerHTML = section('爆破科目暂未加载', '题库目录加载后即可选择科目。', '');
      return;
    }
    if (ui.variant?.node.subjectKey !== subjectKey) ui.variant = null;
    const scope = { ...state, selectedSubject: subjectKey };
    if (state.activeModule === 'planner') {
      const grouped = grant?.size > 1;
      root.innerHTML = (grouped ? '' : weekendMenu(subjects, subjectKey)) + '<div data-scene-child></div>';
      modules.ModuleSceneFoundation.renderSetup(root.querySelector('[data-scene-child]'), scope, grouped ? {} : { subjectKey });
    } else if (state.activeModule === 'lights') {
      modules.ModuleSceneFoundation.render(root, scope);
    } else if (state.activeModule === 'acceptance') {
      modules.ModuleAcceptance.render(root, scope);
    } else if (['exam', 'battle-report'].includes(state.activeModule)) {
      modules.ModuleSceneAssessment.render(root, scope, 'weekend_burst', state.activeModule === 'battle-report' ? 'family' : undefined);
    } else if (ui.variant) {
      mountWeekendVariant(root, scope, ui);
    } else {
      const red = redNodes(scope, subjectKey).slice(0, 10);
      const stageLabel = burstStageLabel(scope);
      const label = titleLabel(scope.stage, subjectKey);
      const rows = red.length ? `<ol class="scene-node-list">${red.map(node => `<li>
        <div><strong>${esc(node.title)}</strong><span>${esc(node.chapterTitle || label)} · 题库 ${node.questionCount} 题</span></div>
        <div class="scene-actions scene-node-actions">
          <button type="button" class="v2-btn v2-btn-sm" data-scene-help="${esc(node.nodeId)}">呼叫老师讲解</button>
          <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-scene-variant="${esc(node.nodeId)}">做变式题</button>
        </div></li>`).join('')}</ol>` : '<p>当前没有已记录的红灯。快测后可按薄弱考点训练。</p>';
      root.innerHTML = weekendMenu(subjects, subjectKey) + `<div data-art-foundation></div><div class="scene-burst-steps" data-burst-execution>
        ${section('1. 15分钟快测锁红灯', '定位' + label + '薄弱考点。', action('开始课前快测', 'quiz', true))}
        ${section('2. 导出《' + stageLabel + '单科靶向爆破讲义》', '', red.length ? `<div class="scene-actions">${action('一键导出 Word 讲义', 'handout', true)}${action('预览九维讲义', 'preview-handout')}</div>` : '<p>快测发现红灯后即可按考点导出。</p>')}
        ${section('3. 当堂刷题与手写消灯', '按最多 10 个优先红灯攻坚。', rows + `<div class="scene-actions">${action('课后变灯验收', 'acceptance')}</div>`)}
        ${section('4. 生成《' + stageLabel + '单科爆破消灯战报》', '', action('打开单科爆破战报', 'report'))}
      </div>${scope.stage==='junior' && ['en','phys','chem'].includes(subjectKey) ? '<details class="v2-card scene-help-list"><summary>本学科专项挖空与双向巩固</summary><div data-burst-recall></div></details>' : ''}`;
      const recall=root.querySelector('[data-burst-recall]');
      window.MingshiV2Components?.ArtFoundation?.mountPack(root.querySelector('[data-art-foundation]'), scope, subjectKey);
      if(recall)lazyContent(recall,()=>modules.ModuleSceneStudy.renderTodayRecitation(recall,scope,{subjectKey}));
      bind(root, 'quiz', () => window.MingshiV2App.navigateModule('lights', { foundationMethod: 'quiz' }));
      bind(root, 'handout', event => exportHandout(event.currentTarget, scope, 'weekend_burst', red, subjectKey));
      bind(root, 'preview-handout', () => modules.ModuleScenePlanning.openHandout(scope, { nodes: red, scene: 'weekend_burst', subjectKey }));
      bind(root, 'acceptance', () => go('acceptance'));
      bind(root, 'report', () => go('battle-report'));
      bindHelpButtons(root, scope, red);
      const nodeIndex = new Map(red.map(node => [node.nodeId, node]));
      root.querySelectorAll('[data-scene-variant]').forEach(button => button.addEventListener('click', async () => {
        button.disabled = true;
        try { await beginWeekendVariant(scope, ui, nodeIndex.get(button.dataset.sceneVariant)); }
        finally { button.disabled = false; }
      }));
    }
    bindWeekendSubjects(root, subjectKey);
  }

  function mountDaily(root, state, ui, scene) {
    const modules = window.MingshiV2Modules;
    const fullTime = scene === 'full_time';
    const locked = fullTime && store().isRuminationRequiredNow();
    const rumination = fullTime ? `<section class="v2-card scene-card scene-early-review" data-full-time-rumination>
      <div><h2>首登 15 分钟反刍解锁</h2><p>${state.scenePreview ? '演示视角 · 昨日错题与默写核验' : locked ? '完成昨日错题重做和默写后，解锁当日练习。' : '当前可执行今日任务。'}</p></div>
      ${locked ? action('开始昨日反刍核验', 'rumination', true) : ''}
    </section>` : '';
    const hasSavedCalendar = fullTime && state.stage !== 'junior' && !state.scenePreview;
    const legacyTask = hasSavedCalendar ? modules.ModuleScenePlanning.getSelectedStudyTask(state) : null;
    root.innerHTML = rumination + '<div data-art-foundation></div><div data-today-dashboard></div>' +
      (hasSavedCalendar ? '<details class="v2-card scene-help-list"><summary>查看已有的全天作战时间轴</summary><div data-saved-calendar></div></details>' : '') +
      (!fullTime ? '<details class="v2-card scene-help-list"><summary>选取红灯考点生成自学讲义</summary><div data-online-handouts></div></details>' : '') +
      `<details class="v2-card scene-help-list" ${legacyTask ? 'open' : ''}><summary>查看灯盘加入的练习与纸卷回填</summary><div data-saved-practice></div></details>`;
    bind(root, 'rumination', () => window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded({ scene }));
    if (!locked) window.MingshiV2Components?.ArtFoundation?.mountPack(root.querySelector('[data-art-foundation]'), state);
    modules.ModuleDynamicPlan.renderDashboard(root.querySelector('[data-today-dashboard]'), state, {
      todayWorkspace: true, practiceLocked: locked,
      mountHelp: fullTime && !state.scenePreview ? host => {
        const reds = redNodes(state).slice(0, 10);
        if (!reds.length) return;
        host.innerHTML = `<details><summary>呼叫老师讲解</summary><ul class="scene-node-list">${reds.map(node => `<li><strong>${esc(node.title)}</strong>
          <button type="button" class="v2-btn v2-btn-sm" data-scene-help="${esc(node.nodeId)}">呼叫老师讲解</button></li>`).join('')}</ul></details>`;
        bindHelpButtons(host, state, reds);
      } : undefined,
      mountRecitation: host => lazyContent(host, () => modules.ModuleSceneStudy.renderTodayRecitation(host, state))
    });
    const calendar = root.querySelector('[data-saved-calendar]');
    if (calendar) lazyContent(calendar, () => modules.ModuleScenePlanning.renderSavedSchedule(calendar, state));
    const handouts = root.querySelector('[data-online-handouts]');
    if (handouts) lazyContent(handouts, () => mountOnlinePlanner(handouts, state, ui));
    const practice = root.querySelector('[data-saved-practice]');
    lazyContent(practice, () => {
      const mount = (profile, task) => modules.ModuleSceneStudy.render(practice, state, {
        profile, task, practiceOnly: true, showPractice: panel => modules.Module3Daily.render(panel, state)
      });
      mount(null, null);
      if (hasSavedCalendar) modules.ModuleScenePlanning.loadSprintPlan(state).then(result => {
        const task = legacyTask || result?.dailyTasks?.find(row => row.taskDate === store().todayShanghaiIso() && ['study','remedy','mock_day'].includes(row.taskKind));
        if (practice.isConnected && result?.profile && task) mount(result.profile, task);
      }).catch(() => {});
    });
  }

  function lazyContent(host, mount) {
    const details = host.closest('details');
    if (!details || details.open) return mount();
    const open = () => {
      if (!details.open) return;
      details.removeEventListener('toggle', open);
      mount();
    };
    details.addEventListener('toggle', open);
  }

  function render(root, state, scene) {
    if (state.activeModule === 'dashboard') return window.MingshiV2Modules.ModuleStudentDashboard.render(root, state);
    const ui = stateFor(scene, state);
    root.innerHTML = `<div class="scene-workbench" data-workbench="${esc(scene)}" data-learner-category="${esc(state.sceneCategory || scene)}"><div data-scene-body></div></div>`;
    const body = root.querySelector('[data-scene-body]');
    const modules = window.MingshiV2Modules;
    if (store().getJuniorMathBridge?.()) {
      if (state.activeModule === 'daily') return modules.Module3Daily.render(body, state);
      return modules.Module1Lights.render(body, state);
    }
    if (scene === 'weekend_burst') return mountWeekend(body, state, ui);
    if (state.activeModule === 'planner') return modules.ModuleSceneFoundation.renderSetup(body, state);
    if (state.activeModule === 'lights') return modules.ModuleSceneFoundation.render(body, state);
    if (state.activeModule === 'daily') return mountDaily(body, state, ui, scene);
    if (state.activeModule === 'exam' && state.examSubTab === 'upload') return modules.Module4Exam.render(body, state, { view: 'upload' });
    const tab = state.activeModule === 'acceptance' ? 'acceptance' : state.activeModule === 'battle-report' ? 'family' : undefined;
    return modules.ModuleSceneAssessment.render(body, state, scene, tab);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleSceneWorkspaces = { render };
})();

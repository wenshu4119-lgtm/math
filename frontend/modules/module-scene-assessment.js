(() => {
  'use strict';

  const store = () => window.MingshiV2Store;
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  let view;

  function assessmentState(state, scene) {
    const scope = [state.studentId, state.stage, scene, state.scenePreview].join(':');
    if (view?.scope !== scope) {
      view = { scope, tab: 'wrong', subject: '', chapter: '', selection: new Set(), archive: [], mocks: [] };
    }
    return view;
  }

  function renderTabs(root, state, scene, ui) {
    const inPerson = ['full_time', 'weekend_burst'].includes(scene);
    const tabs = [
      ['wrong', '个人错题自动归集库'],
      ['diagnosis', '阶段过关模考中心'],
      ['family', '家长学情战报与确认']
    ];
    if (inPerson && ui.tab === 'acceptance') tabs.push(['acceptance', '课后变灯验收']);
    root.innerHTML = `<div class="scene-view-controls" role="group" aria-label="效果检测">
      ${tabs.map(([id, text]) => `<button type="button" class="scene-view-button" data-assessment-tab="${id}"
        aria-pressed="${ui.tab === id}">${text}</button>`).join('')}
    </div><div data-assessment-body></div>`;
    root.querySelectorAll('[data-assessment-tab]').forEach(button => button.addEventListener('click', () => {
      ui.tab = button.dataset.assessmentTab;
      render(root, store().getState(), scene);
      root.querySelector(`[data-assessment-tab="${ui.tab}"]`)?.focus();
      window.MingshiV2App.renderMath(root);
    }));
    return root.querySelector('[data-assessment-body]');
  }

  function redraw(root, scene) {
    if (!root.isConnected) return;
    render(root, store().getState(), scene);
    window.MingshiV2App.renderMath(root);
  }

  async function loadHistory(root, state, scene, ui) {
    if (state.stage === 'junior') {
      ui.loaded = true;
      return;
    }
    ui.loading = true;
    try {
      const sprint = await window.MingshiV2Modules.ModuleScenePlanning?.loadSprintPlan(state);
      ui.profile = sprint?.profile || null;
      if (!ui.profile?.profileId) return;
      const params = new URLSearchParams({ profileId: ui.profile.profileId });
      const [wrong, mocks] = await Promise.allSettled([
        api().requestJson(`/api/v1/art-sprint/wrong-book?${params}&status=stubborn`),
        api().requestJson(`/api/v1/art-sprint/mocks/list?${params}`)
      ]);
      if (wrong.status === 'fulfilled') ui.archive = wrong.value.items || [];
      if (mocks.status === 'fulfilled') ui.mocks = mocks.value.mocks || [];
    } catch (error) {
      ui.historyError = error.message;
    } finally {
      ui.loading = false;
      ui.loaded = true;
      redraw(root, scene);
    }
  }

  function wrongRows(state, ui) {
    const nodes = new Map(store().getAllNodesForStage(state.stage).map(node => [node.nodeId, node]));
    const merged = new Map();
    for (const item of [...ui.archive.map(row => ({
      ...row.origQuestion, qId: row.qId, nodeId: row.manualNodeId, nodeTitle: row.nodeTitle, subjectKey: row.subjectKey,
      wrongCount: row.wrongCount
    })), ...(state.wrongBank || []).filter(item => !item.resolved && (!item.stage || item.stage === state.stage))]) {
      if (!item.qId || !item.stem || !nodes.has(item.nodeId)) continue;
      const node = nodes.get(item.nodeId);
      merged.set(item.qId, { ...item, chapterId: node.chapterId, chapterTitle: node.chapterTitle });
    }
    return [...merged.values()].sort((a, b) => Number(b.wrongCount || 1) - Number(a.wrongCount || 1));
  }

  function mountWrongBook(body, root, state, scene, ui) {
    if (ui.paper) {
      body.innerHTML = '<button type="button" class="v2-btn v2-btn-sm" data-close-assessment-paper>返回错题清单</button><div data-assessment-paper></div>';
      body.querySelector('[data-close-assessment-paper]').onclick = () => { ui.paper = null; redraw(root, scene); };
      window.MingshiV2Modules.Module4Exam.render(body.querySelector('[data-assessment-paper]'), state, { view: 'targeted', paper: ui.paper });
      return;
    }
    const subjects = store().getSubjectsForStage(state.stage);
    const rows = wrongRows(state, ui);
    if (!subjects.some(s => s.key === ui.subject)) {
      const juniorMath = state.stage === 'junior' && state.selectedSubject === 'math' && subjects.some(s => s.key === 'math');
      ui.subject = juniorMath ? 'math' : (rows[0]?.subjectKey || subjects[0]?.key || '');
    }
    const scoped = rows.filter(item => item.subjectKey === ui.subject);
    const chapters = new Map(scoped.map(item => [item.chapterId, item.chapterTitle]));
    const emergency = store().isExamEmergencyMode?.() === true;
    const needsReview = row => ['red', 'yellow'].includes(store().getNodeLightInfo(row.nodeId).light);
    const visible = scoped.filter(item => (!ui.chapter || item.chapterId === ui.chapter) && (!emergency || needsReview(item)));
    const canBlind = window.StudentBlindPractice?.canUse(state);
    const knowledge = window.MingshiV2Components?.ArtFoundation;
    const deepTutor = window.MingshiV2Modules?.ModuleDeepTutor;
    const canAskDeepTutor = !state.scenePreview && deepTutor?.isStudent();
    const artMock = window.MingshiV2Components?.ArtMock;
    body.innerHTML = `<section class="v2-card">
      <h2 class="v2-card-title">个人错题自动归集库</h2>
      ${artMock?.artStudent(state) ? '<button type="button" class="v2-btn v2-btn-sm" data-assessment-art-wrong>查看真题错题本</button>' : ''}
      <div class="v2-filter-row">
        <label>科目 <select class="v2-select" data-assessment-subject>${subjects.map(subject =>
          `<option value="${esc(subject.key)}"${subject.key === ui.subject ? ' selected' : ''}>${esc(subject.short || subject.label)}</option>`).join('')}</select></label>
        <label>章节 <select class="v2-select" data-assessment-chapter><option value="">全部章节</option>${[...chapters].map(([key, title]) =>
          `<option value="${esc(key)}"${key === ui.chapter ? ' selected' : ''}>${esc(title)}</option>`).join('')}</select></label>
        <button type="button" class="v2-btn v2-btn-primary" data-assemble-variants ${ui.selection.size && !ui.busy ? '' : 'disabled'}>${ui.busy ? '正在组卷…' : '生成《同源变式巩固卷》'}</button>
        ${!state.scenePreview && visible.length ? '<button type="button" class="v2-btn" data-wrong-export>导出《高频错题重练卷》</button>' : ''}
      </div>
      ${ui.feedback ? `<p role="status">${esc(ui.feedback)}</p>` : ''}
      ${visible.length ? `<ul class="scene-node-list assessment-wrongs">${visible.map(row => `<li>
        <label><input type="checkbox" data-assessment-q="${esc(row.qId)}"${ui.selection.has(row.qId) ? ' checked' : ''}>
          <strong>${esc(row.nodeTitle)}</strong><span>${esc(String(row.stem).slice(0, 170))}</span>
        </label><div class="scene-actions">${row.qbankTracked && !state.scenePreview ? `<button type="button" class="v2-btn v2-btn-sm" data-assessment-redo="${esc(row.qId)}">重做原题</button>` : ''}${knowledge?.canRead(state, row) ?
          `<button type="button" class="v2-btn v2-btn-sm" data-assessment-knowledge="${esc(row.qId)}">${knowledge.knowledgeLabel}</button>` : ''}${['full_time','weekend_burst'].includes(scene) && store().getNodeLightInfo(row.nodeId).light === 'red' ? `
          <button type="button" class="v2-btn v2-btn-sm" data-assessment-help="${esc(row.qId)}">呼叫老师讲解</button>` : ''}
          ${canBlind && needsReview(row) ? `<button type="button" class="v2-btn v2-btn-sm" data-assessment-blind="${esc(row.qId)}">查看原题解析 / 变式盲测</button>` : ''}
          ${canAskDeepTutor ? `<button type="button" class="v2-btn v2-btn-sm" data-assessment-deeptutor="${esc(row.qId)}">🤖 问 DeepTutor 深度解答</button>` : ''}
        </div>
      </li>`).join('')}</ul>` : `<p>${ui.loading ? '正在读取已有错题记录…' : '该范围暂无待巩固错题。完成一次练习或试卷诊断后，错题将出现在这里。'}</p>
        <button type="button" class="v2-btn v2-btn-sm" data-start-diagnosis>进入阶段检测</button>`}
    </section>`;
    body.querySelector('[data-assessment-art-wrong]')?.addEventListener('click',
      event => artMock.openStudent(event.currentTarget, 'stage', 'wrong'));
    body.querySelector('[data-assessment-subject]').onchange = event => {
      ui.subject = event.target.value; ui.chapter = ''; ui.selection.clear(); ui.feedback = ''; redraw(root, scene);
    };
    body.querySelector('[data-assessment-chapter]').onchange = event => {
      ui.chapter = event.target.value; ui.selection.clear(); ui.feedback = ''; redraw(root, scene);
    };
    body.querySelectorAll('[data-assessment-q]').forEach(input => input.onchange = () => {
      if (input.checked && ui.selection.size >= 10) {
        input.checked = false;
        window.MingshiV2App.toast('一次最多选 10 道错题。', 'warn');
      } else if (input.checked) ui.selection.add(input.dataset.assessmentQ);
      else ui.selection.delete(input.dataset.assessmentQ);
      body.querySelector('[data-assemble-variants]').disabled = !ui.selection.size || ui.busy;
    });
    body.querySelectorAll('[data-assessment-blind]').forEach(button => button.onclick = () => {
      const question = visible.find(item => item.qId === button.dataset.assessmentBlind);
      if (!question) return;
      window.StudentBlindPractice.launch({ nodeId: question.nodeId, title: question.nodeTitle }, button, {
        sourceQuestionId: question.qId, restart: store().getNodeLightInfo(question.nodeId).light === 'red'
      });
    });
    body.querySelectorAll('[data-assessment-help]').forEach(button => button.onclick = () => {
      const question = scoped.find(item => item.qId === button.dataset.assessmentHelp);
      if (question) window.MingshiV2Components.CallTeacherModal.open({
        nodeId: question.nodeId, nodeTitle: question.nodeTitle, subjectKey: question.subjectKey, chapterTitle: question.chapterTitle,
        wrongQIds: [question.qId]
      });
    });
    body.querySelectorAll('[data-assessment-redo]').forEach(button => button.onclick = () => {
      const row = scoped.find(item => item.qId === button.dataset.assessmentRedo);
      if (row) window.MingshiV2Modules.ModuleQbank.openScope({ stage: state.stage, subjectKey: row.subjectKey, nodeId: row.nodeId, questionIds: [row.qId] });
    });
    body.querySelectorAll('[data-assessment-knowledge]').forEach(button => button.onclick = () => {
      const row = scoped.find(item => item.qId === button.dataset.assessmentKnowledge);
      if (row) knowledge.openKnowledge({ ...row, stage: row.stage || state.stage, opener: button });
    });
    body.querySelectorAll('[data-assessment-deeptutor]').forEach(button => button.onclick = () => {
      const row = scoped.find(item => item.qId === button.dataset.assessmentDeeptutor);
      if (row) deepTutor.open({ stage: row.stage || state.stage, subjectKey: row.subjectKey,
        nodeId: row.nodeId, nodeTitle: row.nodeTitle, questionText: row.stem,
        questionOptions: row.options, sourceQuestionId: row.qId });
    });
    body.querySelector('[data-wrong-export]')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      const chosen = visible.filter(row => !ui.selection.size || ui.selection.has(row.qId)).slice(0, 20);
      if (!chosen.length) return;
      button.disabled = true;
      try {
        await window.MingshiDownloads.exportDocx({ docType: 'generic_doc', genericPayload: {
          title: '高频错题重练卷', fileName: '高频错题重练卷.docx', subtitle: store().getSubjectShortLabel(state.stage, ui.subject),
          sections: [{ heading: '错题重练', paragraphs: chosen.flatMap((row, index) => [`${index + 1}. ${row.nodeTitle} · ${row.stem}`, '作答：________________________']) }]
        } }, { triggerBtn: button });
      } catch (error) { window.MingshiV2App.toast(error.message || '错题卷导出失败。', 'warn'); }
      finally { button.disabled = false; }
    });
    body.querySelector('[data-start-diagnosis]')?.addEventListener('click', () => { ui.tab = 'diagnosis'; redraw(root, scene); });
    body.querySelector('[data-assemble-variants]').onclick = async () => {
      if (state.scenePreview) return window.MingshiV2App.toast('正式学员可按错题生成同源巩固卷。', 'warn');
      ui.busy = true;
      redraw(root, scene);
      try {
        const result = await api().requestJson('/api/v1/combat/wrong-book/variants', {
          method: 'POST', body: { stage: state.stage, subjectKey: ui.subject, questionIds: [...ui.selection] }
        });
        const questions = (result.questions || []).map((question, index) => ({
          ...question, no: String(index + 1), nodeId: question.manualNodeId, nodeTitle: question.manualNodeTitle || '同源考点'
        }));
        if (!questions.length) throw new Error('这些错题暂无可用的同源变式。可以在阶段检测中按考点组卷。');
        ui.paper = { title: '同源变式巩固卷', stage: state.stage, subjectKey: ui.subject, questions };
        if (result.missingSources?.length) window.MingshiV2App.toast(`已组卷。${result.missingSources.length} 道原题暂无可用同源题。`);
      } catch (error) {
        ui.feedback = error.message;
      } finally {
        ui.busy = false;
        redraw(root, scene);
      }
    };
  }

  function mountDiagnosis(body, root, state, scene, ui) {
    const subjects = store().getSubjectsForStage(state.stage);
    const scores = [...(ui.mocks || []), ...(state.externalMockScores || [])];
    const artMock = window.MingshiV2Components?.ArtMock;
    body.innerHTML = `<section class="v2-card">
      <h2 class="v2-card-title">录入校内或模拟考试成绩</h2>
      ${artMock?.artStudent(state) ? '<button type="button" class="v2-btn v2-btn-sm" data-assessment-art-mock>真题模拟考场（21–25金考卷）</button>' : ''}
      <form data-assessment-score class="v2-filter-row">
        <label>考试名称 <input name="name" class="v2-input" maxlength="64" required></label>
        <label>日期 <input name="date" type="date" class="v2-input" value="${store().todayShanghaiIso()}" required></label>
        <label>科目 <select name="subject" class="v2-select" required>${subjects.map(s => `<option value="${esc(s.key)}">${esc(s.short || s.label)}</option>`).join('')}</select></label>
        <label>得分 <input name="score" type="number" min="0" max="750" step="1" class="v2-input" required></label>
        <label>满分 <input name="max" type="number" min="1" max="750" value="${state.stage === 'junior' && state.selectedSubject === 'math' ? 120 : 150}" class="v2-input" required></label>
        <button class="v2-btn v2-btn-primary" ${ui.savingScore ? 'disabled' : ''}>保存成绩</button>
      </form>
      ${ui.scoreMessage ? `<p role="status">${esc(ui.scoreMessage)}</p>` : ''}
      ${scores.length ? `<ul class="scene-node-list">${scores.slice(0, 12).map(exam =>
        `<li><span>${esc(exam.examTitle)} · ${esc(exam.scheduledDate)}</span><strong>${store().toWholeScore(exam.totalScore) ?? '—'} / ${store().toWholeScore(exam.maxTotalScore) ?? '—'}</strong></li>`).join('')}</ul>` : ''}
      ${ui.profile?.profileId && !state.scenePreview ? `<div class="scene-actions">
        <button type="button" class="v2-btn" data-assessment-generate-mock ${ui.generatingMock ? 'disabled' : ''}>${ui.generatingMock ? '正在组卷…' : '按已学考点生成阶段模考'}</button>
        ${ui.mockPaper ? '<button type="button" class="v2-btn" data-assessment-close-mock>返回靶向检测</button>' : ''}
      </div>` : ''}
    </section><div data-phase-mocks></div>${['full_time','weekend_burst'].includes(scene) ? `<section class="v2-card scene-card"><h3>课后变灯验收</h3>
      <button type="button" class="v2-btn v2-btn-sm" data-assessment-acceptance>打开课后验收</button></section>` : ''}
      <details class="v2-card" ${ui.mockPaper ? 'open' : ''}><summary>按考点组卷与补充检测</summary><div data-assessment-diagnostic></div></details>`;
    body.querySelector('[data-assessment-art-mock]')?.addEventListener('click',
      event => artMock.openStudent(event.currentTarget));
    body.querySelector('[data-assessment-close-mock]')?.addEventListener('click', () => {
      ui.mockPaper = null;
      redraw(root, scene);
    });
    body.querySelector('[data-assessment-generate-mock]')?.addEventListener('click', async event => {
      const subjectScope = body.querySelector('[name="subject"]').value;
      ui.generatingMock = true;
      event.currentTarget.disabled = true;
      try {
        const response = await api().requestJson('/api/v1/art-sprint/mocks/generate', {
          method: 'POST', body: { profileId: ui.profile.profileId, subjectScope }
        });
        const mock = response.mockExam;
        if (!mock?.questions?.length) throw new Error('当前已学范围暂无可用模考题。');
        ui.mockPaper = { title: mock.examTitle, stage: state.stage, subjectKey: subjectScope, examType: 'stage_mock',
          questions: mock.questions.map((question, index) => ({ ...question, no: String(index + 1),
            nodeId: question.manualNodeId, nodeTitle: question.manualNodeTitle || '阶段考点' })),
          saveGrading: async results => {
            const graded = await api().requestJson('/api/v1/art-sprint/mocks/grade', { method: 'POST',
              body: { mockId: mock.mockId, updateLightTable: true,
                grading: results.map(question => ({ qId: question.qId, correct: question.isCorrect })) }
            });
            ui.mocks = [graded.mockExam, ...ui.mocks.filter(row => row.mockId !== mock.mockId)];
            ui.mockPaper = null;
          }
        };
      } catch (error) { ui.scoreMessage = error.message; }
      finally { ui.generatingMock = false; redraw(root, scene); }
    });
    body.querySelector('form').addEventListener('submit', async event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const score = Number(values.get('score'));
      const max = Number(values.get('max'));
      if (score > max) { ui.scoreMessage = '得分不能高于满分。'; redraw(root, scene); return; }
      const title = String(values.get('name')).trim();
      const date = String(values.get('date'));
      const subject = String(values.get('subject'));
      if (!title || state.scenePreview) return;
      ui.savingScore = true;
      try {
        if (ui.profile?.profileId) {
          const saved = await api().requestJson('/api/v1/art-sprint/mocks/external-record', {
            method: 'POST', body: { profileId: ui.profile.profileId, examTitle: title, examDate: date,
              subjectScores: { [subject]: { score, maxScore: max } } }
          });
          ui.mocks.unshift(saved.mockExam);
        } else {
          store().recordExternalMockScore({ examTitle: title, scheduledDate: date, totalScore: score, maxTotalScore: max, subjectKey: subject });
          const saved = await api().syncToCloudD1(store().getState());
          if (saved?.error) throw new Error('成绩已保存在本机，云端同步失败。');
        }
        ui.scoreMessage = '成绩已保存。';
      } catch (error) {
        ui.scoreMessage = error.message || '成绩未保存，请重试。';
      } finally {
        ui.savingScore = false;
        redraw(root, scene);
      }
    });
    body.querySelector('[data-assessment-acceptance]')?.addEventListener('click', () => window.MingshiV2App.navigateModule('acceptance'));
    const family = window.MingshiV2Modules.ModuleFamilyReport;
    const extra = body.querySelector('[data-assessment-diagnostic]');
    const mountExtra = () => {
      if (!extra.parentElement.open) {
        extra.replaceChildren();
        return;
      }
      if (extra.firstChild) return;
      family.closePhasePaper();
      window.MingshiV2Modules.Module4Exam.render(extra, state, { view: 'targeted', paper: ui.mockPaper });
    };
    family.renderPhaseMocks(body.querySelector('[data-phase-mocks]'), state, { onStartPaper: () => {
      extra.parentElement.open = false;
      extra.replaceChildren();
    } });
    extra.parentElement.addEventListener('toggle', mountExtra);
    mountExtra();
  }

  function mountFamily(body, state, scene) {
    body.innerHTML = `<div data-family-report></div><details class="v2-card" ${scene === 'weekend_burst' ? 'open' : ''}>
      <summary>${scene === 'weekend_burst' ? '单科爆破消灯战报' : '阶段学习效果战报'}</summary><div data-assessment-battle></div></details>`;
    window.MingshiV2Modules.ModuleFamilyReport.render(body.querySelector('[data-family-report]'), state);
    const battle = body.querySelector('[data-assessment-battle]');
    const mount = () => {
      if (battle.parentElement.open && !battle.firstChild) window.MingshiV2Modules.ModuleBattleReport.render(battle, state, {
        scene, ...(scene === 'weekend_burst' ? { subjectKey: state.selectedSubject, lockSubject: true,
          title: `${state.stage === 'junior' ? '初中' : '高中'}单科爆破消灯战报` } : {})
      });
    };
    battle.parentElement.addEventListener('toggle', mount);
    mount();
  }

  function render(root, state, scene, initialTab) {
    const ui = assessmentState(state, scene);
    if (initialTab) ui.tab = initialTab;
    const body = renderTabs(root, state, scene, ui);
    if (ui.tab === 'acceptance') window.MingshiV2Modules.ModuleAcceptance.render(body, state);
    else if (ui.tab === 'diagnosis') {
      if (window.MingshiV2Modules.Module4Exam?.renderTrialEntry?.(body, state)) return;
      mountDiagnosis(body, root, state, scene, ui);
    }
    else if (ui.tab === 'family') mountFamily(body, state, scene);
    else mountWrongBook(body, root, state, scene, ui);
    if (['wrong','diagnosis'].includes(ui.tab) && !ui.loaded && !ui.loading && !state.scenePreview) loadHistory(root, state, scene, ui);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleSceneAssessment = { render };
})();

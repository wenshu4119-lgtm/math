// 学科学情快测与访客档案绑定
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api.escapeHtml(s);
  const quizzes = new Map();
  const stages = { junior: '初中', senior: '高中', art_culture: '艺考文化课' };
  const guestStages = { art_culture: '艺考生文化课', senior: '高中全科', junior: '初中' };
  const guestTracks = { junior: 'junior', senior: 'senior', art: 'art_culture' };
  const guestScoreLabels = { 350: '350分保底', 400: '400分稳过', 450: '450分冲刺', 520: '520分优生' };
  const scoreTiers = [350, 400, 450, 520];
  const normalize = value => String(value || '').normalize('NFKC').replace(/\s/g, '').toUpperCase();
  const choiceKey = value => String(value || '').normalize('NFKC').trim()
    .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1]
    ?.toUpperCase().replace(/[^A-H]/g, '').split('').sort().join('') || '';

  function getQuiz(state, embedded = false) {
    const app = window.MingshiV2App;
    const guest = app.getActiveScene() === 'guest_landing';
    const entryTrack = guest ? new URLSearchParams(window.location.search).get('track') : '';
    const entryStage = Object.hasOwn(guestTracks, entryTrack) ? guestTracks[entryTrack] : 'art_culture';
    const juniorMath = embedded && state.stage === 'junior' && state.selectedSubject === 'math';
    const selectedBurstSubject = embedded && state.activeScene === 'weekend_burst' ? state.selectedSubject : '';
    const key = [state.sceneCategory || app.getActiveScene(), app.getSession()?.studentId || 'visitor', state.scenePreview,
      embedded ? state.stage : 'route', guest ? entryStage : '', selectedBurstSubject || (juniorMath ? 'math' : '')].join('/');
    if (!quizzes.has(key)) {
      quizzes.set(key, {
        guest,
        burst: ['junior_burst', 'senior_burst'].includes(state.sceneCategory),
        showProtection: !state.lockedStage || state.sceneCategory === 'art_full',
        stage: guest ? entryStage : state.stage,
        subjectKey: guest ? 'math' : state.selectedSubject,
        targetScore: state.targetScoreTier || 400,
        count: 6,
        questions: [],
        answers: {},
        phone: ''
      });
    }
    return quizzes.get(key);
  }

  function renderIfCurrent(root, quiz) {
    const state = window.MingshiV2Store.getState();
    if (state.activeModule === 'quick-test' && getQuiz(state) === quiz) render(root, state);
  }

  function choices(question) {
    return (question.options || []).map((option, index) => {
      const label = String(option?.text ?? option?.label ?? option);
      const letter = normalize(option?.key || label.match(/^\s*([A-HＡ-Ｈ])\s*[.．、:：)）]/i)?.[1] || String.fromCharCode(65 + index));
      return { label, letter };
    });
  }

  function lightSummary(results, quiz, state, store) {
    if (!quiz.guest) return store.getStageOverviewStats(quiz.stage, quiz.subjectKey);
    const byNode = new Map();
    for (const question of results) {
      const key = question.nodeId || question.qId;
      const attempts = byNode.get(key) || [];
      attempts.push(question.isCorrect);
      byNode.set(key, attempts);
    }
    const existing = store.getStageOverviewStats(quiz.stage, quiz.subjectKey);
    const lockedGray = quiz.protectedCount ?? existing.lockedGray;
    const rawTotal = Math.max(quiz.catalogNodeCount ?? existing.rawTotal, lockedGray + byNode.size);
    const stats = { green: 0, yellow: 0, red: 0, gray: rawTotal - lockedGray - byNode.size, lockedGray, rawTotal };
    for (const attempts of byNode.values()) {
      const accuracy = 100 * attempts.filter(Boolean).length / attempts.length;
      const light = accuracy >= state.thresholds.greenMin ? 'green' : accuracy >= state.thresholds.yellowMin ? 'yellow' : 'red';
      stats[light] += 1;
    }
    return stats;
  }

  function questionImage(question) {
    if (question.diagramSvg) return `data:image/svg+xml,${encodeURIComponent(question.diagramSvg)}`;
    if (!question.imageUrl) return '';
    try {
      const url = new URL(question.imageUrl, location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (_) {
      return '';
    }
  }

  function renderResult(quiz) {
    if (!quiz.report) return '';
    const { stats, score, results, label, assessment } = quiz.report;
    const statsHtml = [
      ['green', '绿灯', stats.green],
      ['yellow', '黄灯', stats.yellow],
      ['red', '红灯', stats.red],
      ['gray', '灰灯', stats.gray]
    ].map(([color, title, value]) => `
      <div class="v2-kpi-box"><div class="v2-kpi-label"><span class="v2-dot ${color}"></span> ${title}</div>
        <div class="v2-kpi-value">${value}</div></div>
    `).join('');
    return `
      <section class="v2-card v2-quiz-result" id="qtResult" tabindex="-1" aria-labelledby="qtResultHeading">
        <h3 id="qtResultHeading">${esc(label)} · 专属四色灯盘</h3>
        <p class="v2-quiz-note">${results.length} 道题 · 本次正确率 ${score}%${assessment ? ` · 规划用快测估分 ${assessment.current} / ${assessment.max} 分` : ''}</p>
        <div class="v2-kpi-grid">${statsHtml}</div>
        ${quiz.showProtection ? `<p class="v2-quiz-note">战略弃考灰灯保护：目标 ${quiz.targetScore} 分 · ${stats.lockedGray} 个考点已从 ${stats.rawTotal} 个考点的有效分母中剔除。</p>` : ''}
        <div class="v2-quiz-review">
          ${results.map((q, index) => `
            <details>
              <summary><span>第 ${index + 1} 题 · ${esc(q.nodeTitle)}</span>
                <span class="v2-badge ${q.isCorrect ? 'green' : 'red'}">${q.isCorrect ? '正确' : '待复习'}</span>
              </summary>
              ${q.feedback ? `<p>${esc(q.feedback)}</p>` : ''}
              <p><strong>参考答案</strong> ${esc(q.answer)}</p>
              ${window.MingshiV2NineDimensions?.render(q) || ''}
            </details>
          `).join('')}
        </div>
        ${quiz.guest ? `
          <div class="v2-quiz-result-actions">
            <button type="button" class="v2-btn" id="qtPreviewSampleBtn" ${quiz.loadingSample ? 'disabled' : ''}>${quiz.loadingSample ? '正在生成讲义…' : '免费预览《九维母题讲义》'}</button>
            <button type="button" class="v2-btn" id="qtExportSampleBtn" ${quiz.exporting ? 'disabled' : ''}>${quiz.exporting ? '正在导出…' : '免费导出首份 Word 讲义'}</button>
          </div>
          ${quiz.boundProfile ? `
            <div class="v2-quiz-binding">
              <strong>档案已保存</strong>
              <p>请保存下方访问码。下次可用此码登录并查看学习档案。</p>
              <code class="v2-quiz-access-token">${esc(quiz.boundProfile.accessToken)}</code>
              <div class="v2-quiz-result-actions">
                <button type="button" class="v2-btn" id="qtCopyAccessBtn">复制访问码</button>
                <button type="button" class="v2-btn v2-btn-primary" id="qtEnterWorkspaceBtn">进入线上工作台</button>
              </div>
            </div>
          ` : `
            <form id="qtBindForm" class="v2-quiz-binding">
              <label for="qtPhone">用手机号绑定并保存检测档案</label>
              <div>
                <input id="qtPhone" name="phone" type="tel" class="v2-input" autocomplete="tel-national" inputmode="numeric"
                  placeholder="手机号" required pattern="1[3-9][0-9]{9}" value="${esc(quiz.phone)}">
                <button type="submit" class="v2-btn v2-btn-primary" ${quiz.binding ? 'disabled' : ''}>${quiz.binding ? '正在保存…' : '绑定并保存'}</button>
              </div>
            </form>
          `}
        ` : `
          <div class="v2-quiz-result-actions">
            <button type="button" class="v2-btn v2-btn-primary" id="qtGoLightsBtn">返回我的灯盘</button>
          </div>
        `}
      </section>`;
  }

  function renderSample(sample) {
    if (!sample) return '';
    return `
      <section class="v2-card v2-quiz-result" id="qtSample" tabindex="-1">
        <h3>${esc(sample.title)}</h3>
        ${(sample.conceptCard?.blocks || []).map(block => `
          <div class="v2-quiz-review">
            <strong>${esc(block.label)}</strong>
            <p class="v2-quiz-prewrap">${esc(block.text)}</p>
          </div>
        `).join('')}
        ${(sample.questions || []).map((question, index) => `
          <div class="v2-question-card">
            <strong>母题 ${index + 1}</strong>
            <div class="v2-question-stem">${esc(question.stem)}</div>
            ${questionImage(question) ? `<img class="v2-quiz-figure" src="${esc(questionImage(question))}" alt="母题配图">` : ''}
            <p><strong>参考答案</strong> ${esc(question.answer)}</p>
            ${window.MingshiV2NineDimensions?.render(question) || (question.deepStudy?.sections || []).map(section => `
              <details class="v2-quiz-review">
                <summary>${esc(section.heading)}</summary>
                <p class="v2-quiz-prewrap">${esc(section.body)}</p>
              </details>
            `).join('')}
          </div>
        `).join('')}
      </section>`;
  }

  function mountCatalogPreview(root, state, quiz, app) {
    const preview = root.querySelector('.guest-catalog-preview');
    if (!preview) return;
    const trigger = root.querySelector('#qtCatalogToggle');
    const body = preview.querySelector('.guest-catalog-body');
    const mount = () => {
      if (body.hasChildNodes()) return;
      window.MingshiV2Modules.Module1Lights.render(body, {
        ...state,
        stage: quiz.stage,
        selectedSubject: quiz.subjectKey,
        lightFilter: 'all'
      }, { guestCatalog: true });
      app.renderMath(body);
    };
    if (quiz.catalogOpen) mount();
    trigger.addEventListener('click', () => {
      quiz.catalogOpen = !quiz.catalogOpen;
      trigger.setAttribute('aria-expanded', String(quiz.catalogOpen));
      trigger.textContent = quiz.catalogOpen ? '收起全科考点灯盘预览' : '展开全科考点灯盘预览';
      preview.dataset.open = String(quiz.catalogOpen);
      preview.inert = !quiz.catalogOpen;
      if (!quiz.catalogOpen) return;
      mount();
      preview.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start'
      });
    });
  }

  function render(root, state, { embedded = false, onClose } = {}) {
    const app = window.MingshiV2App;
    const store = window.MingshiV2Store;
    const api = window.MingshiV2Api;
    const quiz = getQuiz(state, embedded);
    const weekend = app.getActiveScene() === 'weekend_burst';
    if (state.lockedStage && !quiz.guest) quiz.stage = state.stage;
    const juniorMath = embedded && state.stage === 'junior' && state.selectedSubject === 'math';
    const subjects = stage => store.getSubjectsForStage(stage)
      .filter(s => (!weekend || (embedded ? s.key === state.selectedSubject : (state.sceneSubjects || []).includes(s.key)))
        && (!juniorMath || s.key === 'math'));
    const available = subjects(quiz.stage);
    if (!available.some(s => s.key === quiz.subjectKey)) quiz.subjectKey = available[0]?.key || '';
    const renderAgain = () => {
      if (!embedded) return renderIfCurrent(root, quiz);
      if (root.isConnected) render(root, store.getState(), { embedded, onClose });
      else if (store.getState().activeModule === 'lights') app.renderApp();
    };
    const toastError = (err, fallback) => app.toast(err?.message || fallback, 'warn');
    const resetQuiz = () => {
      quiz.questions = [];
      quiz.answers = {};
      quiz.report = null;
      quiz.sample = null;
      quiz.boundProfile = null;
      quiz.deadline = 0;
    };
    const busy = quiz.loading || quiz.binding || quiz.exporting || quiz.loadingSample;
    const timeLimit = quiz.guest ? 3 : quiz.burst ? 15 : 0;
    const stageOptions = quiz.guest ? guestStages : stages;
    const targetOptions = quiz.guest ? scoreTiers : [300, ...scoreTiers];

    root.innerHTML = `
      <section class="v2-quiz-start ${quiz.guest ? 'guest-landing-card' : ''} ${embedded ? 'foundation-quiz' : ''}" aria-labelledby="qtHeading">
        ${quiz.guest
          ? '<h1 id="qtHeading">3 分钟极速摸底</h1>'
          : `<h2 id="qtHeading">${quiz.burst ? '15 分钟课前定位测' : embedded ? '15分钟自主快测' : '学科摸底快测'}</h2>`}
        <p>${quiz.guest ? '选一门学科做 6 道题，查看已掌握和需要复习的考点。' : quiz.burst ? '选定本科目，计时检测本次需要攻克的红灯考点。' : '选一门学科，检测已掌握和需要复习的考点。'}</p>
        <form id="qtStartForm">
          <fieldset class="v2-quiz-settings" ${busy ? 'disabled' : ''}>
            ${embedded || state.lockedStage ? '' : `<label>${quiz.guest ? '选择学段' : '学段'}<select id="qtStageSelect" class="v2-select" ${weekend ? 'disabled' : ''}>
              ${Object.entries(stageOptions).map(([key, label]) => `<option value="${key}" ${quiz.stage === key ? 'selected' : ''}>${label}</option>`).join('')}
            </select></label>`}
            <label>${quiz.guest ? '选择检测科目' : '学科'}<select id="qtSubjectSelect" class="v2-select" required>
              ${available.map(subject => `<option value="${esc(subject.key)}" ${quiz.subjectKey === subject.key ? 'selected' : ''}>${esc(subject.short || subject.label)}</option>`).join('')}
            </select></label>
            ${embedded || quiz.burst ? '' : `<label>${quiz.guest ? '设定目标分' : '目标总分'}<select id="qtTargetSelect" class="v2-select">
              ${targetOptions.map(score => `<option value="${score}" ${quiz.targetScore === score ? 'selected' : ''}>${quiz.guest ? guestScoreLabels[score] : `${score} 分`}</option>`).join('')}
            </select></label>`}
            ${quiz.guest ? '' : `<label>题量<select id="qtCountSelect" class="v2-select">
              ${[5, 6, 8].map(n => `<option value="${n}" ${quiz.count === n ? 'selected' : ''}>${n} 道题</option>`).join('')}
            </select></label>`}
          </fieldset>
          <div class="v2-quiz-start-actions">
            <button type="submit" class="v2-btn v2-btn-primary" id="qtStartBtn" ${busy || !available.length ? 'disabled' : ''}>${quiz.loading ? '正在选题…' : quiz.guest ? '开始 3 分钟极速摸底' : quiz.burst ? '开始 15 分钟定位测' : '开始快测'}</button>
            ${quiz.guest ? '' : '<button type="button" class="v2-btn" id="qtBackBtn">返回测灯盘定位</button>'}
          </div>
        </form>
        ${quiz.guest ? `<div class="guest-landing-links">
          <span>想先看看全科考点结构？</span>
          <button type="button" id="qtCatalogToggle" aria-controls="qtCatalogPreview" aria-expanded="${quiz.catalogOpen}">
            ${quiz.catalogOpen ? '收起全科考点灯盘预览' : '展开全科考点灯盘预览'}
          </button>
        </div>` : ''}
      </section>
      ${renderResult(quiz)}
      ${quiz.questions.length && !quiz.report ? `
        <section class="v2-card v2-quiz-result" id="qtQuestions" tabindex="-1">
          <h3>完成这 ${quiz.questions.length} 道题</h3>
          <form id="qtAnswersForm">
            ${timeLimit ? '<p class="v2-quiz-note">剩余 <time data-quiz-countdown></time></p>' : ''}
            ${quiz.questions.map((q, index) => {
              const opts = choices(q);
              const multiChoice = opts.length > 0 && choiceKey(q.answer).length > 1;
              const image = questionImage(q);
              return `
                <fieldset class="v2-question-card v2-quiz-question">
                  <legend>第 ${index + 1} 题 · ${esc(q.questionType || '自检')}</legend>
                  <div class="v2-question-stem">${esc(q.stem)}</div>
                  ${image ? `<img class="v2-quiz-figure" src="${esc(image)}" alt="第 ${index + 1} 题配图">` : ''}
                  ${opts.length ? `<div class="v2-quiz-choices">${opts.map(opt => `
                    <label class="v2-option-btn"><input type="${multiChoice ? 'checkbox' : 'radio'}" ${multiChoice ? '' : 'required'} name="q${index}" value="${esc(opt.letter)}"
                      ${String(quiz.answers[q.qId] || '').includes(opt.letter) ? 'checked' : ''}> ${esc(opt.label)}</label>
                  `).join('')}</div>` : `
                    <label class="v2-quiz-written">填写答案
                      <textarea name="q${index}" class="v2-input" rows="2" maxlength="2000" required>${esc(quiz.answers[q.qId])}</textarea>
                    </label>`}
                </fieldset>`;
            }).join('')}
            <button type="submit" id="qtSubmitBtn" class="v2-btn v2-btn-primary">提交并查看四色灯盘</button>
          </form>
        </section>
      ` : ''}
      ${renderSample(quiz.sample)}
      ${quiz.guest ? `
        <div id="qtCatalogPreview" class="guest-catalog-preview" data-open="${quiz.catalogOpen}" ${quiz.catalogOpen ? '' : 'inert'}>
          <div class="guest-catalog-clip"><div class="guest-catalog-body"></div></div>
        </div>
      ` : ''}
    `;

    mountCatalogPreview(root, state, quiz, app);
    for (const selector of ['#qtBackBtn', '#qtGoLightsBtn']) {
      root.querySelector(selector)?.addEventListener('click', () => onClose ? onClose() : store.setActiveModule('lights'));
    }
    root.querySelector('#qtStageSelect')?.addEventListener('change', e => {
      quiz.stage = e.target.value;
      resetQuiz();
      renderAgain();
    });
    root.querySelector('#qtSubjectSelect').addEventListener('change', e => {
      quiz.subjectKey = e.target.value;
      resetQuiz();
      renderAgain();
    });
    root.querySelector('#qtTargetSelect')?.addEventListener('change', e => {
      quiz.targetScore = Number(e.target.value);
      resetQuiz();
      renderAgain();
    });
    root.querySelector('#qtCountSelect')?.addEventListener('change', e => { quiz.count = Number(e.target.value); });
    root.querySelector('#qtStartForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (quiz.loading) return;
      resetQuiz();
      quiz.loading = true;
      renderAgain();
      try {
        const target = quiz.showProtection ? (embedded ? state.targetScoreTier : quiz.targetScore) : 750;
        const data = await api.fetchGuestQuickTest(quiz.subjectKey, quiz.count, quiz.stage, target);
        quiz.questions = Array.isArray(data.questions) && data.questions.length >= 5 ? data.questions : [];
        if (timeLimit && quiz.questions.length) quiz.deadline = Date.now() + timeLimit * 60_000;
        quiz.protectedCount = data.protectedCount;
        quiz.catalogNodeCount = data.catalogNodeCount;
        if (!quiz.questions.length) app.toast('该学段和学科的快测题量暂未达到 5 道，请选择其他学科。', 'warn');
      } catch (err) {
        toastError(err, '暂时无法加载快测题目。');
      } finally {
        quiz.loading = false;
        renderAgain();
        root.querySelector('#qtQuestions')?.focus();
      }
    });

    root.querySelector('#qtAnswersForm')?.addEventListener('input', e => {
      const question = quiz.questions[Number(e.target.name.slice(1))];
      if (question) quiz.answers[question.qId] = new FormData(e.currentTarget).getAll(e.target.name).join('');
    });
    root.querySelector('#qtAnswersForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const timeUp = quiz.deadline > 0 && Date.now() >= quiz.deadline;
      const body = new FormData(e.currentTarget);
      const { gradeAnswerSmart } = await import('/public/shared/grade-answer-smart.mjs');
      const results = quiz.questions.map((q, index) => {
        const answer = body.getAll(`q${index}`).join('').trim();
        quiz.answers[q.qId] = answer;
        const expectedChoice = choices(q).length ? choiceKey(q.answer) : '';
        const grade = gradeAnswerSmart(answer, expectedChoice || q.answer, {
          choice: Boolean(expectedChoice), maxChoice: 'H', subject: quiz.subjectKey,
          questionType: q.questionType || q.type, prompt: q.stem || q.stemText,
          detailAnalysis: q.detailAnalysis ?? q.detail_analysis_json,
          juniorMath: q.manualNodeId?.startsWith('junior_math_pep_')
        });
        return {
          ...q,
          nodeId: q.manualNodeId,
          nodeTitle: q.manualNodeTitle || '核心考点',
          stage: quiz.stage,
          subjectKey: quiz.subjectKey,
          isCorrect: grade.correct,
          feedback: grade.feedback
        };
      });
      if (!timeUp && results.some(q => !quiz.answers[q.qId])) {
        app.toast('请填写全部问题后提交。', 'warn');
        return;
      }
      quiz.deadline = 0;
      if (results.some(question => quiz.answers[question.qId])) {
        void window.MingshiEnrollmentAttribution?.recordQuickCompletion();
      }
      const assessment = store.applyQuickQuizResult({ stage: quiz.stage, subjectKey: quiz.subjectKey, questionResults: results });
      if (!embedded && quiz.showProtection) store.setTargetScoreTier(quiz.targetScore);
      quiz.report = {
        stats: lightSummary(results, quiz, state, store),
        score: Math.round(results.filter(q => q.isCorrect).length * 100 / results.length),
        label: available.find(s => s.key === quiz.subjectKey)?.label || quiz.subjectKey,
        results, assessment
      };
      renderAgain();
      root.querySelector('#qtResult')?.focus();
    });

    root.querySelector('#qtPreviewSampleBtn')?.addEventListener('click', async () => {
      quiz.loadingSample = true;
      renderAgain();
      try {
        quiz.sample = await api.fetchGuestSampleHandout(quiz.subjectKey, quiz.stage, quiz.targetScore);
      } catch (err) {
        toastError(err, '暂时无法预览讲义。');
      } finally {
        quiz.loadingSample = false;
        renderAgain();
        root.querySelector('#qtSample')?.focus();
      }
    });
    root.querySelector('#qtExportSampleBtn')?.addEventListener('click', async () => {
      quiz.exporting = true;
      renderAgain();
      try {
        await api.downloadGuestSampleDocx(quiz.subjectKey, quiz.stage, quiz.targetScore);
        app.toast('已导出《九维母题讲义》。', 'success');
      } catch (err) {
        toastError(err, '讲义导出失败。');
      } finally {
        quiz.exporting = false;
        renderAgain();
      }
    });
    root.querySelector('#qtPhone')?.addEventListener('input', e => { quiz.phone = e.target.value; });
    root.querySelector('#qtBindForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      quiz.binding = true;
      renderAgain();
      try {
        const { phone, stage, subjectKey, targetScore } = quiz;
        const answers = quiz.questions.map(q => ({ questionId: q.qId, answer: quiz.answers[q.qId] }));
        quiz.boundProfile = await api.bindGuestProfile({ phone, stage, subjectKey, targetScore, answers });
      } catch (err) {
        toastError(err, '档案保存失败，请重试。');
      } finally {
        quiz.binding = false;
        renderAgain();
      }
    });
    root.querySelector('#qtCopyAccessBtn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(quiz.boundProfile.accessToken);
        app.toast('已复制访问码。', 'success');
      } catch (_) {
        app.toast('请手动选中并复制访问码。', 'warn');
      }
    });
    root.querySelector('#qtEnterWorkspaceBtn')?.addEventListener('click', () => {
      const profile = quiz.boundProfile;
      quiz.boundProfile = null;
      quiz.phone = '';
      api.setSessionAuth(profile.accessToken, 'student', profile);
      app.refreshSession();
    });
    const countdown = root.querySelector('[data-quiz-countdown]');
    if (countdown && quiz.deadline) {
      const tick = () => {
        if (!countdown.isConnected) return clearInterval(timer);
        const remaining = Math.max(0, Math.ceil((quiz.deadline - Date.now()) / 1000));
        countdown.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
        if (remaining) return;
        clearInterval(timer);
        const form = countdown.closest('form');
        if (form) { form.noValidate = true; form.requestSubmit(); }
      };
      const timer = setInterval(tick, 1000);
      tick();
    }
    app.renderMath(root);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleQuickTest = { render };
})();

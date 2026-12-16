(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  const mock = () => window.MingshiV2Components.ArtMock;
  const quiz = () => window.MingshiV2Components.ArtQuiz;
  const request = (route, body) => api().requestJson('/api/v1/art-weekly/' + route, {
    ...(body === undefined ? {} : { method: 'POST', body, timeoutMs: 120000 }), upgradeOnLocked: false
  });
  const lights = { green: '绿灯', yellow: '黄灯', red: '红灯', pending: '灰灯', gray: '灰灯' };
  const button = (label, attrs, primary = false) => mock().button(label, attrs, primary);
  let activeDialog;

  function normalizeQuestion(item, index) {
    const sequence = item.sequence ?? item.number ?? index + 1;
    const options = Array.isArray(item.options) ? item.options : [];
    return { ...item, sequence, options, blankCount: Math.max(0, Number(item.blankCount) || 0) };
  }

  function normalizedResult(data) {
    const result = data.result || data;
    const exam = data.exam || {};
    const items = (result.items || []).map((item, index) => {
      const row = normalizeQuestion(item, index);
      const values = value => Array.isArray(value) ? value.join('；') : value;
      return { ...row, parts: row.parts || [{ submitted: values(row.submitted), expected: values(row.expected), correct: row.correct }] };
    });
    return { ...result, items, attemptId: exam.id || result.attemptId, light: result.light || 'pending',
      canSelfScore: exam.canSelfScore === true };
  }

  function activeQuiz(exam) {
    if (!exam) return null;
    return { attemptId: exam.id, draft: exam.draft, items: (exam.questions || []).map(normalizeQuestion) };
  }

  function safeImage(value) {
    const href = typeof value === 'string' ? value : value?.url;
    if (!href) return '';
    try {
      const src = new URL(href, window.location.origin);
      return src.origin === window.location.origin && !src.username && !src.password &&
        (src.pathname === '/api/v1/art-weekly/images' || src.pathname === api().courseAssetPath?.('/api/v1/art-weekly/images')) ? src.href : '';
    } catch { return ''; }
  }

  function asset(value, label) {
    const source = safeImage(value);
    const attribute = api().getAccessCode() ? 'data-mock-asset' : 'src';
    return source ? `<img ${attribute}="${esc(source)}" alt="${label}" decoding="async">` : '';
  }

  function renderQuestion(item, index, interactive) {
    const referenced = new Set();
    const image = number => {
      referenced.add(number);
      return asset(item.images?.[number], `本题插图 ${number + 1}`);
    };
    let blanks = 0;
    const blank = () => {
      const label = `第 ${item.sequence} 题第 ${++blanks} 空`;
      return interactive ? `<input type="text" class="v2-input art100d-blank-input" data-weekly-blank aria-label="${esc(label)}"
        maxlength="4096" autocomplete="off" spellcheck="false">` : '<span class="art100d-blank">&nbsp;</span>';
    };
    const content = value => String(value || '').split(/(\{\{blank\}\}|\{\{image:\d+\}\})/g).map(text => {
      if (text === '{{blank}}') return blank();
      const match = /^\{\{image:(\d+)\}\}$/.exec(text);
      return match ? image(Number(match[1]) - 1) : esc(text);
    }).join('');
    const stem = content(item.stem || item.content);
    const paddedBlanks = [];
    while (blanks < item.blankCount) paddedBlanks.push(blank());
    const labels = item.options.map(option => {
      const text = typeof option === 'string' ? option : option?.text || '';
      const code = typeof option === 'object' ? option?.key : /^\s*([A-HＡ-Ｈ])[\s.．、:：)）]/u.exec(text)?.[1];
      return { code: code?.normalize('NFKC'), text };
    });
    const optionControls = interactive && item.gradingMode === 'choice' && labels.length > 1 &&
      labels.every(option => /^[A-H]$/.test(option.code || '')) && new Set(labels.map(option => option.code)).size === labels.length;
    const options = labels.map(option => {
      if (!optionControls) return `<li>${content(option.text)}</li>`;
      const type = item.selectionMode === 'multiple' || item.multipleChoice === true ? 'checkbox' : 'radio';
      return `<li><label><input type="${type}" name="art-weekly-${index}" data-weekly-choice value="${option.code}"> ${content(option.text)}</label></li>`;
    }).join('');
    const tail = item.images?.map((_, part) => referenced.has(part) ? '' : image(part)).join('') || '';
    const textAnswer = interactive && !optionControls && !blanks ? `<label data-quiz-typed-label>第 ${esc(item.sequence)} 题作答
      ${item.gradingMode === 'rubric' ? '<textarea data-weekly-typed class="v2-input" rows="3" maxlength="4096"></textarea>' :
      '<input type="text" data-weekly-typed class="v2-input" maxlength="4096" autocomplete="off">'}</label>` : '';
    const scope = item.sourceType==='qbank' ? '<p class="art-quiz-meta">本周所学 · 同考点题库练习</p>' :
      item.sourceDay ? `<p class="art-quiz-meta">本周已分配 · Day ${esc(item.sourceDay)} · ${item.sourceType === '100d' ? '知识卡' : '基础题'}</p>` : '';
    return `${scope}<div class="art100d-content">${stem}${paddedBlanks.join(' ')}${tail}</div>
      ${options ? `<ul class="art120d-options">${options}</ul>` : ''}${textAnswer}`;
  }

  function readAnswer(element) {
    const blanks = [...element.querySelectorAll('[data-weekly-blank]')];
    if (blanks.length) return blanks.map(input => input.value);
    return element.querySelector('[data-weekly-typed]')?.value ??
      [...element.querySelectorAll('[data-weekly-choice]:checked')].map(input => input.value).join('');
  }

  function renderReference(item) {
    const analysis = item.analysis || item.feedback;
    const solutionImages = (item.solutionImages || []).map((value, index) => asset(value, `答案解析图 ${index + 1}`)).join('');
    if (!item.teacherContent && !analysis && !solutionImages) return '';
    return `<details><summary>老师版答案与解析</summary><div class="art100d-content">${esc(item.teacherContent || '')}
      ${esc(analysis || '')}${solutionImages}</div></details>`;
  }

  function launch(ui, week, subject, action, opener, onReturn) {
    const subjectKey = subject.subjectKey;
    const practice = action === 'practice' || action==='review' || (['resume', 'result'].includes(action) && subject.practice);
    const result = action === 'result';
    const frame = data => data.result ? { report: normalizedResult(data) } : activeQuiz(data.exam);
    const read = async (route, body) => {
      if (route.startsWith('result?')) {
        return normalizedResult(await request('result?attemptId=' + encodeURIComponent(subject.attemptId)));
      }
      if (route === 'quiz/draft') return request(route, body);
      if (route === 'quiz/abandon') return request('abandon', body);
      return normalizedResult(await request(route, body));
    };
    const startAttempt = async (mode, previous) => {
      if (mode === 'wrong_only' || mode === 'full_retry') {
        return frame(await request('retry', { attemptId: previous, mode }));
      }
      if (action === 'review') return frame(await request('retry',{attemptId:subject.attemptId,mode:'wrong_only'}));
      if (action === 'resume') return frame(await request('result?attemptId=' + encodeURIComponent(subject.attemptId)));
      return frame(await request('start', { week, subjectKey, practice }));
    };
    return quiz()?.open({
      course: 'weekly', owner: api().getSessionAuth()?.studentId, title: '每周所学检测', unit: '题',
      periodLabel: `第 ${week} 教学周 · ${practice ? '本周随练' : '正式周测'}`, subjectLabel: mock().subjectName(subjectKey),
      dayIndex: week, subjectKey, opener, inputMode: 'online', request: read, startAttempt,
      selfScore: async (attemptId, wrongIds, rightIds = []) => normalizedResult(await request('self-score',
        { attemptId, wrongIds, rightIds })),
      renderQuestion, readAnswer, renderReference, renderMath: mock().math, loadImages: mock().authenticateImages,
      onReturn: () => ui.element.open && (onReturn ? onReturn() : load(ui, week))
    }, { result, attemptId: subject.attemptId });
  }

  function render(ui) {
    const calendar = ui.calendar;
    const current = calendar.weeks.find(entry => entry.week === ui.week);
    if (!current) { ui.body.innerHTML = '<p>当前没有可选的一轮周测。</p>'; return; }
    const available = current.available === true;
    const practiceOpen = current.practiceAvailable !== false && (current.week <= calendar.currentWeek || Boolean(current.practiceAvailable));
    const active = calendar.active;
    ui.body.innerHTML = `${active ? `<div class="art-mock-row">
      ${button(`继续第 ${active.week} 周${mock().subjectName(active.subjectKey)}${active.practice ? '随练' : '正式周测'}`, 'data-weekly-resume', true)}</div>` : ''}
      <div class="art-mock-row"><label>教学周 <select class="v2-select" data-weekly-week>${calendar.weeks.map(entry =>
      `<option value="${Number(entry.week)}" ${entry.week === ui.week ? 'selected' : ''}>第 ${esc(entry.week)} 周</option>`).join('')}</select></label></div>
      <p>${practiceOpen ? '随练只考已开放的内容，不计入全科周考成绩。' : '该教学周尚未开始。'}
        <span>${available ? '正式周测已开放。' : `正式周测将于 ${esc(current.opensOn || '周日')} 开放。`}</span></p>
      ${current.subjects?.length ? `<ul class="art-mock-list">${current.subjects.map((subject, index) => {
        const status = subject.status;
        const completed = subject.attemptId && ['graded', 'awaiting_review'].includes(status);
        const report = completed ? status === 'awaiting_review' ? subject.practice ? '随练待核对主观题' : '待教师确认主观题' :
          `${lights[subject.light] || '已出分'}${Number.isFinite(subject.accuracy) ? ` · ${subject.accuracy}%` : ''}` : '';
        const resultLabel = status === 'awaiting_review' ? subject.practice ? '继续核对随练' : '查看交卷状态' :
          subject.practice ? '查看随练结果' : '查看结果';
        const canStartFormal = !active && available && (!completed || subject.practice === true);
        const canStartPractice = !active && practiceOpen && status !== 'awaiting_review';
        const p=subject.levelPolicy, pending=subject.pendingReview;
        const policy=p?`<p>${esc(p.label)} · 达标线 ${esc(p.threshold)}%${subject.metTarget===null?'':subject.metTarget?' · 已达标':' · 待达标'}<br>
          共 ${esc(p.total)} 题 · 中高档 ${esc(p.mediumCount)} 题（目标 ${esc(p.mediumTarget)}%） · 综合 ${esc(p.mixedCount)} 题（目标 ${esc(p.mixedTarget)}%）
          ${p.total<p.requested || p.mediumCount<Math.round(p.total*p.mediumTarget/100) || p.mixedCount<Math.round(p.total*p.mixedTarget/100)?
            '<br>已学范围内候选不足，按可用题组卷。':''}</p>`:'';
        return `<li><div><strong id="weekly-subject-${index}">${esc(mock().subjectName(subject.subjectKey))}</strong>${report ? `<span>${esc(report)}</span>` : ''}
          ${policy}${pending?`<p>${pending.priority?'优先':''}待复测 ${esc(pending.count)} 题 · ${esc(pending.due)} 起独立复测</p>`:''}</div>
          <div class="art-mock-row" role="group" aria-labelledby="weekly-subject-${index}">${canStartFormal ? button('开始正式周测', `data-weekly-action="official" data-index="${index}"`, true) : ''}
          ${completed && !active ? button(resultLabel, `data-weekly-action="result" data-index="${index}"`, !canStartFormal) : ''}
          ${pending && pending.due<=calendar.today && !active ? button('错题反刍',`data-weekly-action="review" data-index="${index}"`,true):''}
          ${canStartPractice ? button('本周随练', `data-weekly-action="practice" data-index="${index}"`, !available && !completed) : ''}</div></li>`;
      }).join('')}</ul>` : '<p>本周暂无已分配的周测科目。</p>'}`;
    if(!api().getSessionAuth()?.anonymousCourse && current.week<=calendar.currentWeek && window.MingshiV2Components.ArtGaokaoWeekly){
      ui.body.insertAdjacentHTML('beforeend',button('全科周考 · 家长周报成绩','data-open-full-week'));
      ui.body.querySelector('[data-open-full-week]').onclick=()=>{
        ui.element.close();
        window.MingshiV2Components.ArtGaokaoWeekly.open(ui.opener,current.week,()=>window.MingshiV2Components.ArtLearning?.refresh());
      };
    }
    const resume = ui.body.querySelector('[data-weekly-resume]');
    if (resume) resume.onclick = () => launch(ui, active.week, active, 'resume', resume);
    ui.body.querySelector('[data-weekly-week]').onchange = event => {
      ui.week = Number(event.currentTarget.value);
      render(ui);
      ui.body.querySelector('[data-weekly-week]')?.focus();
    };
    ui.body.querySelectorAll('[data-weekly-action]').forEach(control => control.onclick = () => {
      const subject = current.subjects[Number(control.dataset.index)];
      if (subject) launch(ui, current.week, subject, control.dataset.weeklyAction, control);
    });
  }

  async function load(ui, selected) {
    ui.status('正在读取教学周…');
    try {
      const data = await request('calendar');
      if (!ui.element.open) return;
      ui.calendar = data;
      ui.week = data.weeks.some(entry => entry.week === selected) ? selected :
        data.active?.week ?? data.weeks.find(entry => entry.week === data.currentWeek)?.week ?? data.weeks.at(-1)?.week;
      ui.status();
      render(ui);
    } catch (error) {
      if (!ui.element.open) return;
      ui.status(error.message || '周测排期暂无法读取。', true);
      ui.body.innerHTML = button('重新读取', 'data-weekly-retry');
      ui.body.querySelector('[data-weekly-retry]').onclick = event => {
        event.currentTarget.disabled = true;
        void load(ui, selected);
      };
    }
  }

  function open(opener, week) {
    const ui = mock().dialog('每周所学检测', opener);
    if (!ui) return;
    ui.opener=opener;
    ui.element.classList.add('art-weekly-picker');
    activeDialog = { ui, owner: api().getSessionAuth()?.studentId };
    ui.dispose = () => { if (activeDialog?.ui === ui) activeDialog = null; };
    void load(ui, week);
  }

  window.MingshiV2Components.ArtWeekly = { open, launch, syncOwner(owner) {
    if (activeDialog && activeDialog.owner !== owner) activeDialog.ui.element.close();
  } };
})();

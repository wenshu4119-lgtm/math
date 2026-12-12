(() => {
  'use strict';

  const page = document.querySelector('[data-art-funnel]');
  if (!page) return;
  const find = selector => page.querySelector(selector);
  const endpoint = '/api/public/referrals/';
  const subjectNames = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const answerLetters = 'ABCDEFGH';
  const skeleton = '<div class="funnel-skeleton" aria-hidden="true"><i></i><i></i><i></i></div>';
  const requestParams = new URLSearchParams(location.search);
  const channelLine = find('[data-referral-channel]');
  const signupLinks = [...document.querySelectorAll('[data-referral-account]')];
  let sessionRequest;
  let mathAssets;

  const esc = text => String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

  function setAccountReferral(ref) {
    for (const link of signupLinks) {
      const url = new URL(link.href);
      url.searchParams.set('from', 'art.mrxu.uk');
      if (ref) url.searchParams.set('ref', ref);
      else url.searchParams.delete('ref');
      link.href = url.href;
    }
  }

  setAccountReferral(requestParams.get('ref'));

  async function post(action, payload) {
    const response = await fetch(endpoint + action, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout?.(15000)
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true) throw new Error(data?.message || '暂时无法完成，请稍后重试。');
    return data;
  }

  function ensureSession() {
    if (!sessionRequest) {
      sessionRequest = post('session', { ref: requestParams.get('ref') || '', via: requestParams.get('via') || '' }).then(data => {
        const { visitorId, originRef, channel } = data;
        setAccountReferral(originRef);
        try { localStorage.setItem('mrxu-art-referral-v1', JSON.stringify({ visitorId, originRef, channel, savedAt: Date.now() })); }
        catch { /* Browser storage can be blocked. The server owns attribution. */ }
        if (channel?.orgName) {
          channelLine.textContent = `特邀学习诊断通道 · ${channel.orgName} 推荐`;
          channelLine.hidden = false;
        }
        return data;
      }).catch(error => { sessionRequest = undefined; throw error; });
    }
    return sessionRequest;
  }

  async function request(action, payload) {
    await ensureSession();
    return post(action, payload);
  }

  function status(element, text = '', tone = '') {
    element.textContent = text;
    element.toggleAttribute('data-error', tone === 'error');
    element.toggleAttribute('data-success', tone === 'success');
  }

  async function run(control, feedback, pending, work) {
    if (control.disabled) return;
    control.disabled = true;
    status(feedback, pending);
    try { await work(); }
    catch (error) { status(feedback, error.message || '暂时无法完成，请稍后重试。', 'error'); }
    finally { control.disabled = false; }
  }

  function renderMath(root) {
    if (!/\$[^\n$]+\$|\\\([^\n]+\\\)|\\\[[\s\S]+\\\]/.test(root.textContent)) return;
    if (!mathAssets) {
      const cdn = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.crossOrigin = 'anonymous';
      css.href = cdn + 'katex.min.css';
      document.head.append(css);
      const script = file => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = cdn + file;
        script.crossOrigin = 'anonymous';
        script.referrerPolicy = 'no-referrer';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      mathAssets = script('katex.min.js').then(() => script('contrib/auto-render.min.js'));
    }
    void mathAssets.then(() => {
      if (!root.isConnected) return;
      window.renderMathInElement?.(root, { throwOnError: false, strict: false, delimiters: [
        { left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }
      ] });
    }).catch(() => { /* Source notation remains readable. */ });
  }

  page.addEventListener('art:render-math', event => renderMath(event.target));

  const diagnoseForm = find('[data-diagnose]');
  const leadForm = find('[data-lead]');
  const planOutput = find('[data-plan]');
  const planStatus = find('[data-diagnose-status]');
  const leadStatus = find('[data-lead-status]');

  function checkScores(form) {
    const { electiveOne, electiveTwo, currentScore, targetScore } = form.elements;
    electiveTwo.setCustomValidity(electiveOne.value && electiveOne.value === electiveTwo.value ? '请选择两门不同的再选科目。' : '');
    targetScore.setCustomValidity(targetScore.value && currentScore.value && Number(targetScore.value) < Number(currentScore.value) ? '目标总分不能低于当前总分。' : '');
  }

  function updateLossSubjects() {
    const fields=diagnoseForm.elements;
    const keys=[...new Set(['cn','math','en',fields.primarySubject.value,fields.electiveOne.value,fields.electiveTwo.value].filter(k=>Object.hasOwn(subjectNames,k)))];
    const old=fields.lossSubject.value;
    const previous=new FormData(diagnoseForm);
    fields.lossSubject.replaceChildren(...keys.map(key=>new Option(subjectNames[key],key)));
    fields.lossSubject.value=keys.includes(old)?old:'math';
    find('[data-loss-fields]').innerHTML=keys.map((key,i)=>`<label>${esc(subjectNames[key])}失分<input name="loss_${key}" type="number"
      min="0" max="${i<3?150:100}" inputmode="numeric" step="1" value="${esc(previous.get('loss_'+key)||'')}"></label>`).join('');
  }
  updateLossSubjects();
  diagnoseForm.addEventListener('change',event=>{
    if (['primarySubject','electiveOne','electiveTwo'].includes(event.target.name)) updateLossSubjects();
    planOutput.hidden=true;
  });

  function scores(form) {
    const { primarySubject, electiveOne, electiveTwo, currentScore, targetScore } = form.elements;
    const hasPair = currentScore.value !== '' && targetScore.value !== '';
    return { subjects: [primarySubject.value, electiveOne.value, electiveTwo.value],
      currentScore: hasPair ? Number(currentScore.value) : null, targetScore: hasPair ? Number(targetScore.value) : null };
  }

  function setLeadScores({ subjects, currentScore, targetScore }) {
    [leadForm.elements.primarySubject.value, leadForm.elements.electiveOne.value, leadForm.elements.electiveTwo.value] = subjects;
    leadForm.elements.currentScore.value = currentScore;
    leadForm.elements.targetScore.value = targetScore;
    checkScores(leadForm);
  }

  for (const form of [diagnoseForm, leadForm]) {
    form.addEventListener('input', () => checkScores(form));
  }

  function showPlan(plan, selection) {
    const labels = selection.subjects.map(subject => subjectNames[subject]);
    const name=key=>esc(subjectNames[key]||'');
    const header=`<div class="funnel-plan-head"><h3 data-plan-title tabindex="-1">你的阶段目标</h3>
      <strong>${esc(plan.currentScore)} → ${esc(plan.targetScore)} 分</strong>
      <span class="funnel-badge">差 ${esc(plan.gap)} 分</span></div><p>语文 · 数学 · 英语 · ${esc(labels.join(' · '))}</p>`;
    if (!plan.tiers?.length) {
      planOutput.innerHTML=header+'<p>课表暂未生成，请刷新后再试。</p>';
    } else {
      const focus=name(plan.focus);
      planOutput.innerHTML=header+`<p>${plan.remainingDays} 个自然日，安排 ${plan.trainingDays} 天训练，留 ${plan.restDays} 天休整。优先补${focus}，重点是${esc(plan.emphasis)}。</p>
        <div class="funnel-rounds" data-tiers>${plan.tiers.map((tier,i)=>`<details ${i===plan.recommended?'open':''}>
          <summary>${esc(tier.name)} · 每天 ${tier.minutes} 分钟${i===plan.recommended?'（建议）':''}</summary>
          <p>补前置 ${tier.phases[0]} 天，专项 ${tier.phases[1]} 天，复测 ${tier.phases[2]} 天。</p>
          <p>${esc(tier.action)}</p>
          <ol aria-label="每周训练安排">${tier.days.map(([a,b])=>`<li>${name(a)} ${Math.ceil(tier.minutes/2)} 分钟 · ${name(b)} ${Math.floor(tier.minutes/2)} 分钟</li>`).join('')}</ol>
          <p>${esc(tier.pass)}</p>
        </details>`).join('')}</div>
        <p class="funnel-help">第 14 天用同难度新卷限时复评。记录各科失分、耗时和独立完成的题数，重新选档。目标分仅用于规划，不代表预测成绩。</p>
        <div class="actions"><a class="button primary" href="#contact">预约试卷诊断</a><a class="button secondary" href="#trial">试做 3 道题</a></div>`;
      try { sessionStorage.setItem('mrxu.explanation.mode',plan.foundation?'basic':'standard'); } catch {}
    }
    planOutput.hidden = false;
    planOutput.querySelector('[data-plan-title]').focus();
  }

  diagnoseForm.addEventListener('submit', event => {
    event.preventDefault();
    checkScores(diagnoseForm);
    if (!diagnoseForm.reportValidity()) return;
    const {remainingDays,dailyMinutes,lossSubject,lossType}=diagnoseForm.elements;
    const losses=Object.fromEntries([...new FormData(diagnoseForm)].filter(([k,v])=>k.startsWith('loss_')&&v!=='').map(([k,v])=>[k.slice(5),Number(v)]));
    const selection = scores(diagnoseForm);
    Object.assign(selection,{remainingDays:Number(remainingDays.value), dailyMinutes:Number(dailyMinutes.value),
      lossSubject:lossSubject.value,lossType:lossType.value,losses});
    void run(diagnoseForm.querySelector('button[type="submit"]'), planStatus, '正在整理阶段目标…', async () => {
      const { plan } = await request('diagnose', selection);
      if (!plan || !Array.isArray(plan.rounds)) throw new Error('暂时无法生成方案，请重试。');
      showPlan(plan, selection);
      setLeadScores(selection);
      status(planStatus);
    });
  });

  leadForm.addEventListener('submit', event => {
    event.preventDefault();
    checkScores(leadForm);
    if (!leadForm.reportValidity()) return;
    const studentName = leadForm.elements.studentName.value.trim();
    const parentPhone = leadForm.elements.parentPhone.value.trim();
    if (!studentName) return status(leadStatus, '请输入学生姓名。', 'error');
    const payload = { studentName, parentPhone, ...scores(leadForm) };
    void run(leadForm.querySelector('button[type="submit"]'), leadStatus, '正在提交预约…', async () => {
      const { leadId, handoutUrl } = await request('lead', payload);
      if (!leadId) throw new Error('未收到预约回执，请稍后重试。');
      leadForm.elements.studentName.value = '';
      leadForm.elements.parentPhone.value = '';
      leadForm.elements.consent.checked = false;
      status(leadStatus, '预约已提交。许老师会联系家长安排诊断及领取资料。', 'success');
      if (handoutUrl === '/api/public/referrals/handout') find('[data-lead-handout]').hidden = false;
    });
  });

  const trial = find('[data-trial]');
  const setup = find('[data-trial-setup]');
  const startTrial = find('[data-trial-start]');
  const trialView = find('[data-trial-view]');
  const trialStatus = find('[data-trial-status]');
  const trialKinds = [...trial.querySelectorAll('[data-trial-kind]')];
  let kind = 'questions';
  let attempt;
  let trialRevision = 0;

  function selectTrial(next) {
    kind = next;
    attempt = null;
    trialRevision++;
    trialKinds.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.trialKind === kind)));
    setup.querySelector('[data-trial-subject]').hidden = kind === 'cards';
    startTrial.textContent = kind === 'cards' ? '开始翻卡' : '开始试做';
    trialView.replaceChildren();
    status(trialStatus);
  }

  function focusTrial() {
    trialView.querySelector('[data-trial-heading]')?.focus({ preventScroll: true });
    renderMath(trialView);
  }

  function showCards(items) {
    trialView.innerHTML = `<div class="funnel-flash"><h3 tabindex="-1" data-trial-heading>先学两张卡</h3>
      ${items.map((item, index) => `<article><h3>${esc(item.title)}</h3><p class="funnel-question">${esc(item.context)}</p>
        <button type="button" class="button secondary" data-flip-card aria-expanded="false" aria-controls="art-card-back-${index}">翻到背面</button>
        <p class="funnel-question" id="art-card-back-${index}" hidden>${esc(item.lesson)}</p></article>`).join('')}
      <button type="button" class="button primary" data-card-quiz>闭卷自测</button></div>`;
    focusTrial();
  }

  function showQuestions(active) {
    trialView.innerHTML = `<form class="funnel-quiz" data-quiz method="post">
      <h3 tabindex="-1" data-trial-heading>${active.kind === 'cards' ? '两张卡 · 闭卷自测' : esc(subjectNames[active.subject]) + ' · 3 道母题'}</h3>
      ${active.items.map((item, index) => `<fieldset aria-describedby="art-question-${index}"><legend>第 ${index + 1} 题</legend>
        <p class="funnel-question" id="art-question-${index}">${esc(item.prompt)}</p>
        ${item.options.map((option, choice) => `<label class="funnel-answer"><input type="radio" name="choice-${index}" value="${choice}" required>
          <span>${answerLetters[choice] || choice + 1}. ${esc(option)}</span></label>`).join('')}</fieldset>`).join('')}
      <button type="submit" class="button primary">交卷看解析</button></form>`;
    focusTrial();
  }

  function showSteps(steps) {
    if (!Array.isArray(steps)) return `<p>${esc(steps)}</p>`;
    return `<ol>${steps.map(step => typeof step === 'string' ? `<li>${esc(step)}</li>` :
      `<li>${step.title ? `<strong>${esc(step.title)}</strong> ` : ''}${esc(step.text || step.action)}
        ${step.pitfall ? `<p class="funnel-pitfall">易错点　${esc(step.pitfall)}</p>` : ''}</li>`).join('')}</ol>`;
  }

  function showDetails(detail) {
    const card = detail.card;
    const cardContent = typeof card === 'string' ? `<p>${esc(card)}</p>` :
      `<details><summary>${esc(card?.title || '查看知识卡')}</summary><p class="funnel-question">${esc(card?.content)}</p></details>`;
    return `<details><summary>查看四维解析</summary><div class="funnel-detail-grid">
      <section class="funnel-dimension"><h4>一句话破题</h4><p>${esc(detail.hook)}</p></section>
      <section class="funnel-dimension"><h4>公式 / 模型</h4><p class="funnel-question">${esc(detail.model)}</p></section>
      <section class="funnel-dimension"><h4>步骤与避坑</h4>${showSteps(detail.steps)}</section>
      <section class="funnel-dimension"><h4>前置知识卡</h4>${cardContent}</section></div></details>`;
  }

  function showResults(active, result) {
    const byId = new Map(result.items.map(item => [item.id, item]));
    trialView.innerHTML = `<div class="funnel-results"><h3 tabindex="-1" data-trial-heading>答对 ${esc(result.correct)} / ${esc(result.total)} 题</h3>
      ${active.items.map((item, index) => {
        const graded = byId.get(item.id);
        if (!graded) return '';
        const right = graded.correct === true;
        const chosen = Number.isInteger(graded.selected) ? answerLetters[graded.selected] : '未选择';
        const answer = Number.isInteger(graded.answer) ? answerLetters[graded.answer] : '—';
        return `<article><h3>第 ${index + 1} 题</h3><p class="funnel-question">${esc(item.prompt)}</p>
          <p class="funnel-result-mark" data-right="${right}">${right ? '正确' : '待巩固'} · 你选 ${esc(chosen)} · 正确 ${esc(answer)}</p>
          ${Number.isInteger(graded.answer) ? `<p class="funnel-question">${esc(item.options[graded.answer])}</p>` : ''}
          ${graded.detail ? showDetails(graded.detail) : graded.reason ? `<p>${esc(graded.reason)}</p>` : ''}</article>`;
      }).join('')}<div class="actions"><a class="button primary" href="#diagnostic">生成提分方案</a>
        <button type="button" class="button secondary" data-reset-trial>${active.kind === 'cards' ? '返回体验入口' : '换科体验'}</button></div></div>`;
    focusTrial();
  }

  trialKinds.forEach(button => button.addEventListener('click', () => selectTrial(button.dataset.trialKind)));
  setup.elements.subject.addEventListener('change', () => selectTrial('questions'));

  setup.addEventListener('submit', event => {
    event.preventDefault();
    if (startTrial.disabled) return;
    const selectedKind = kind;
    const subject = selectedKind === 'cards' ? 'math' : setup.elements.subject.value;
    const revision = ++trialRevision;
    attempt = null;
    trialView.innerHTML = skeleton;
    void run(startTrial, trialStatus, selectedKind === 'cards' ? '正在读取卡片…' : '正在准备体验题…', async () => {
      try {
        const { attemptId, items, result } = await request('trial', { kind: selectedKind, subject });
        if (revision !== trialRevision) return;
        if (!attemptId || !Array.isArray(items) || !items.length) throw new Error('当前暂无可体验题，请换一科。');
        attempt = { id: attemptId, items, kind: selectedKind, subject };
        if (Array.isArray(result?.items)) {
          showResults(attempt, result);
          attempt = null;
        } else if (selectedKind === 'cards') showCards(items);
        else showQuestions(attempt);
        status(trialStatus);
      } catch (error) {
        if (revision !== trialRevision) return;
        trialView.replaceChildren();
        throw error;
      }
    });
  });

  trialView.addEventListener('click', event => {
    const flip = event.target.closest('[data-flip-card]');
    if (flip) {
      const panel = document.getElementById(flip.getAttribute('aria-controls'));
      panel.hidden = !panel.hidden;
      flip.setAttribute('aria-expanded', String(!panel.hidden));
      flip.textContent = panel.hidden ? '翻到背面' : '翻回正面';
    } else if (event.target.closest('[data-card-quiz]') && attempt?.kind === 'cards') showQuestions(attempt);
    else if (event.target.closest('[data-reset-trial]')) {
      selectTrial(kind);
      startTrial.focus();
    }
  });

  trialView.addEventListener('submit', event => {
    const form = event.target;
    if (!form.matches('[data-quiz]')) return;
    event.preventDefault();
    if (!attempt || !form.reportValidity()) return;
    const active = attempt;
    const values = new FormData(form);
    const answers = Object.fromEntries(active.items.map((item, index) => [item.id, Number(values.get('choice-' + index))]));
    const control = form.querySelector('button[type="submit"]');
    void run(control, trialStatus, '正在核对答案…', async () => {
      try {
        const { result } = await request('grade', { attemptId: active.id, answers });
        if (attempt !== active) return;
        if (!Array.isArray(result?.items)) throw new Error('暂时无法读取成绩，请重试。');
        attempt = null;
        showResults(active, result);
        status(trialStatus);
      } catch (error) {
        if (attempt === active) throw error;
      }
    });
  });

  const shareStatus = find('[data-share-status]');
  const shareFallback = find('[data-share-fallback]');
  const shareUrl = find('[data-share-url]');

  async function copy(text, input) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      input.focus();
      input.select();
      return false;
    }
  }

  page.querySelectorAll('[data-share]').forEach(control => control.addEventListener('click', () => {
    const audience = control.dataset.share;
    void run(control, shareStatus, '正在生成分享链接…', async () => {
      const share = await request('share', { audience });
      const url = new URL(share.url, location.origin);
      if (url.origin !== location.origin && url.origin !== 'https://art.mrxu.uk') throw new Error('分享链接暂不可用。');
      if (audience === 'child') url.hash = 'trial';
      shareUrl.value = url.href;
      shareFallback.hidden = false;
      const text = String(share.copy || '考点消灯 · 艺考文化课体验');
      if (navigator.share) {
        try {
          await navigator.share({ title: '艺考文化课体验', text, ...(text.includes(url.href) ? {} : { url: url.href }) });
          status(shareStatus, '分享链接已打开。', 'success');
          return;
        } catch (error) {
          if (error.name === 'AbortError') return status(shareStatus, '分享链接可随时复制。');
        }
      }
      const copied = await copy(url.href, shareUrl);
      status(shareStatus, copied ? '分享链接已复制。' : '链接已选中，可手动复制。', copied ? 'success' : '');
    });
  }));

  find('[data-copy-share]').addEventListener('click', async () => {
    const copied = await copy(shareUrl.value, shareUrl);
    status(shareStatus, copied ? '分享链接已复制。' : '链接已选中，可手动复制。', copied ? 'success' : '');
  });

  find('[data-copy-contact]').addEventListener('click', async () => {
    const fallback = find('[data-contact-fallback]');
    const field = fallback.querySelector('textarea');
    fallback.hidden = false;
    const copied = await copy(field.value, field);
    fallback.hidden = copied;
    status(find('[data-contact-status]'), copied ? '咨询信息已复制。' : '咨询信息已选中，可手动复制。', copied ? 'success' : '');
  });

  const report = find('[data-report-example]');
  report.addEventListener('click', event => {
    const control = event.target.closest('[data-report]');
    if (!control) return;
    const selected = control.dataset.report;
    report.querySelectorAll('[data-report]').forEach(button => button.setAttribute('aria-pressed', String(button === control)));
    report.querySelectorAll('[data-report-panel]').forEach(panel => { panel.hidden = panel.dataset.reportPanel !== selected; });
  });

  const restore = () => { void ensureSession().catch(() => {}); };
  if (window.requestIdleCallback) window.requestIdleCallback(restore, { timeout: 1500 });
  else setTimeout(restore, 400);
})();

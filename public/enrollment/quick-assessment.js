(() => {
  'use strict';

  const dialog = document.getElementById('quick-assessment-dialog');
  if (!dialog) return;
  const trialAccess = window.MrxuTrialAccess;
  const selectStage = dialog.querySelector('[name="track"]');
  const selectSubject = dialog.querySelector('[name="subjectKey"]');
  const setup = dialog.querySelector('[data-quick-setup]');
  const run = dialog.querySelector('[data-quick-run]');
  const result = dialog.querySelector('[data-quick-result]');
  const responseStatus = dialog.querySelector('[data-quick-status]');
  const questionArea = dialog.querySelector('[data-quick-question]');
  const previous = dialog.querySelector('[data-quick-previous]');
  const skip = dialog.querySelector('[data-quick-skip]');
  const advance = dialog.querySelector('[data-quick-advance]');
  const progress = dialog.querySelector('[data-quick-progress]');
  const bookForm = dialog.querySelector('[data-quick-book]');
  const bookButton = dialog.querySelector('[data-quick-open-book]');
  const preview = dialog.querySelector('[data-quick-preview]');
  const labels = { gray: '未答或不确定', red: '优先攻克', yellow: '还要巩固', green: '初筛通过' };
  const colors = { green: '#176540', yellow: '#7b4b02', red: '#9b2020', gray: '#485a68' };
  const allSubjects = { cn: '语文', math: '数学', en: '英语笔试', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const trackSubjects = {
    junior: ['cn', 'math', 'en', 'phys', 'chem', 'politics', 'hist'],
    senior: ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'hist', 'geo', 'politics'],
    art: ['cn', 'math', 'en', 'hist', 'geo', 'politics']
  };
  const currentTrack = document.documentElement.dataset.enrollmentTrack;
  const localState = { proof: '', questions: [], answers: [], index: 0, report: null, bookingProof: '', busy: false };
  const heading = dialog.querySelector('#quick-assessment-title');
  const closeButton = dialog.querySelector('[data-quick-close]');
  function title(text='3 分钟五题摸底') {
    heading.textContent=text;
    closeButton.setAttribute('aria-label','关闭'+(text==='3 分钟五题摸底'?'极速摸底':text));
  }
  const formStatus = bookForm.querySelector('[data-quick-book-status]');

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function updateSubjects(initial = '') {
    const options = trackSubjects[selectStage.value];
    const selected = initial || selectSubject.value;
    selectSubject.replaceChildren(...options.map(key => new Option(selectStage.value === 'junior' && key === 'politics'
      ? '道法' : allSubjects[key], key)));
    selectSubject.value = options.includes(selected) ? selected : 'math';
  }
  selectStage.value = currentTrack || 'junior';
  updateSubjects(new URL(location.href).searchParams.get('subject') || 'math');
  selectStage.addEventListener('change', () => updateSubjects());

  function switchView(view) {
    [setup, run, result].forEach(section => { section.hidden = section !== view; });
    responseStatus.textContent = '';
    dialog.scrollTop = 0;
  }

  function open(event) {
    const subject = event?.currentTarget.dataset.subjectKey;
    if (subject && !setup.hidden) {
      selectStage.value = currentTrack;
      updateSubjects(subject);
    }
    if (!dialog.open) dialog.showModal();
  }
  document.querySelectorAll('[data-open-quick-assessment]').forEach(button => button.addEventListener('click', open));
  if (new URLSearchParams(location.search).get('assessment') === 'targeted') open();
  dialog.querySelector('[data-quick-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-quick-reset]').addEventListener('click', async () => {
    if (localState.busy || !dialog.open || result.hidden) return;
    const report = localState.report;
    const proof = localState.proof;
    const confirmed = await window.MrxuDialogs?.ask({
      title: '重新摸底？', accept: '确认重新摸底', destructive: true,
      detail: '将清空本次答题内容、报告预览和未提交的预约信息。已提交的预约和已保存的学习记录会保留。'
    });
    if (!confirmed || !dialog.open || localState.busy || result.hidden ||
        proof !== localState.proof || report !== localState.report) return;
    Object.assign(localState, { proof: '', questions: [], answers: [], index: 0, report: null, practice: null, bookingProof: '' });
    for (const control of [preview, questionArea, result.querySelector('[data-quick-report]')]) control.replaceChildren();
    bookForm.reset();
    bookForm.querySelector('fieldset').disabled = false;
    formStatus.textContent = '';
    bookForm.hidden = preview.hidden = true;
    title();
    bookButton.hidden=false;
    switchView(setup);
    selectStage.focus();
  });

  async function post(action, payload) {
    const { response, data } = await window.MrxuRequest.fetchJson('/api/public/enrollment/quick-' + action, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }, action === 'submit' ? 30000 : 20000);
    if (!response.ok || !data.ok) {
      const message = data.code === 'TRIAL_EXHAUSTED' ? trialAccess?.notice(data.subject, data.module) : data.message;
      throw Object.assign(new Error(message || '请求暂时无法完成，请稍后重试。'), { status: response.status, code: data.code || data.error, data });
    }
    if (response.headers.get('X-Mrxu-Trial') === '1') data.trial = true;
    return data;
  }

  async function withBusy(buttons, callback, status = responseStatus) {
    if (localState.busy) return;
    localState.busy = true;
    status.textContent = '正在处理…';
    buttons.forEach(button => { button.disabled = true; });
    try {
      await callback();
      if (status.textContent === '正在处理…') status.textContent = '';
    } catch (error) {
      if (dialog.open) trialAccess?.openForError(error, { trackBand: selectStage.value });
      status.textContent = error.message || '暂时无法完成，请重试。';
    } finally {
      localState.busy = false;
      buttons.forEach(button => { button.disabled = false; });
      if (!run.hidden) previous.disabled = localState.index === 0;
    }
  }

  setup.addEventListener('submit', event => {
    event.preventDefault();
    void withBusy([setup.querySelector('button[type="submit"]')], async () => {
      const data = await post('start', { track: selectStage.value, subjectKey: selectSubject.value });
      localState.practice = null;
      localState.proof = data.proof;
      localState.questions = data.questions;
      localState.answers = data.questions.map(({ id }) => ({ id, answer: '', unsure: false }));
      localState.index = 0;
      switchView(run);
      renderQuestion();
    });
  });

  function renderQuestion() {
    const { index, questions, answers } = localState;
    const question = questions[index];
    const saved = answers[index];
    const step = index + 1;
    progress.textContent = '第 ' + step + ' / ' + questions.length + ' 题 · ' + question.difficulty;
    progress.focus();
    const stem = element('p', question.stem, 'quick-assessment-stem');
    const fieldset = element('fieldset', '', 'quick-assessment-field');
    fieldset.append(element('legend', question.mode === 'multiple' ? '选择所有正确答案' : '选择或填写答案'));
    if (question.imageUrl) {
      const image = element('img', '', 'quick-assessment-diagram');
      image.src = question.imageUrl;
      image.alt = '本题题图';
      stem.append(image);
    }
    if (question.options.length) {
      question.options.forEach((option, optionIndex) => {
        const label = element('label', '', 'quick-assessment-option');
        const input = element('input');
        input.type = question.mode === 'multiple' ? 'checkbox' : 'radio';
        input.name = 'answer';
        input.value = String.fromCharCode(65 + optionIndex);
        input.checked = saved.answer.includes(input.value);
        label.append(input, element('span', input.value + '．' + option));
        fieldset.append(label);
      });
    } else {
      const input = element('input');
      input.name = 'text-answer';
      input.setAttribute('aria-label', '填写答案');
      input.maxLength = 140;
      input.autocomplete = 'off';
      input.value = saved.answer;
      fieldset.append(input);
    }
    const unsureLabel = element('label', '', 'quick-assessment-unsure');
    const unsure = element('input');
    unsure.type = 'checkbox';
    unsure.name = 'unsure';
    unsure.checked = saved.unsure;
    unsureLabel.append(unsure, document.createTextNode(' 我对这题不确定'));
    questionArea.replaceChildren(stem, fieldset, unsureLabel);
    window.renderMathInElement?.(questionArea, { delimiters: [
      { left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true },
      { left: '\\(', right: '\\)', display: false }, { left: '$', right: '$', display: false }
    ], throwOnError: false });
    previous.disabled = index === 0;
    skip.hidden=!!localState.practice;
    advance.textContent = step === questions.length ? (localState.practice?'提交并核对':'提交并查看报告') : '下一题';
    skip.textContent = step === questions.length ? '跳过并提交' : '暂时跳过';
    dialog.scrollTop = 0;
  }

  function remember(clear = false) {
    const selected = [...questionArea.querySelectorAll('[name="answer"]:checked')].map(input => input.value).join('');
    const textInput = questionArea.querySelector('[name="text-answer"]');
    const answer = clear ? '' : (textInput ? textInput.value.trim() : selected);
    const saved = localState.answers[localState.index];
    saved.answer = answer;
    saved.unsure = !!answer && questionArea.querySelector('[name="unsure"]').checked;
    return answer;
  }

  async function next(clear) {
    if (localState.busy) return;
    const answer = remember(clear);
    if (!clear && !answer) {
      responseStatus.textContent = '请选择或填写答案，也可以跳过这道题。';
      return;
    }
    if (localState.index < localState.questions.length - 1) {
      localState.index += 1;
      responseStatus.textContent = '';
      renderQuestion();
      return;
    }
    await withBusy([previous, skip, advance], async () => {
      if (localState.practice) {
        const checked=await post('verify',{proof:localState.proof,answers:localState.answers});
        showPracticeResult(checked);
        return;
      }
      const data = await post('submit', { proof: localState.proof, answers: localState.answers });
      localState.report = data.report;
      localState.bookingProof = data.bookingProof;
      renderReport(data.trial);
    });
  }

  run.addEventListener('submit', event => { event.preventDefault(); void next(false); });
  previous.addEventListener('click', () => {
    if (localState.index <= 0 || localState.busy) return;
    remember();
    localState.index -= 1;
    responseStatus.textContent = '';
    renderQuestion();
  });
  skip.addEventListener('click', () => { void next(true); });

  function lessonText(report) {
    if (report.correctCount === 0 && report.counts.gray && !report.counts.red) return '作答后可估算 2h 面授课次';
    return '预计 ' + report.estimatedLessons + ' 次 2h 面授课';
  }

  function showPracticeResult(data) {
    switchView(result);
    const output = result.querySelector('[data-quick-report]');
    const state = data.practice;
    title(data.entries ? (localState.practice?.label || '本轮练习')+'结果' : '首练与复测进度');
    output.replaceChildren(element('h3', state.topic+' · '+(data.entries?'练习结果':'续学进度')));
    for (const row of data.entries || []) {
      const label = row.correct==null ? '待核对' : row.correct ? '回答正确' : '需要订正';
      output.append(element('p', '自动核验 · '+label+(row.unsure?' · 你标记了不确定':'')+'　参考答案 '+row.answer),
        element('p',row.analysis || row.feedback));
    }
    if(data.repeat)output.append(element('p','重练仅供核对，不改正式成绩和复测进度。','section-status'));
    output.append(element('p',data.waitingForTeacher?(data.repeat?'原题暂不可用，请返回今日学习查看其他任务。':'该考点暂缺新变式，请老师补充题目。'):state.completed?
      '已完成本轮复测，前往学习报告查看记录。':state.nextOn+' 可做「'+state.label+'」。','section-status'));
    const action=element('a',state.saved?'返回今日学习':'登录并保存进度','button button-primary');
    action.href=state.saved?'https://mrxu.uk/student':'https://mrxu.uk/login?role=student&task=first-practice';
    output.append(action);
    if (!state.saved) {
      const create=element('a','免费注册，换设备续学','button');
      create.href='https://mrxu.uk/register?role=student&task=first-practice&from='+encodeURIComponent(state.track);
      output.append(create);
    }
    window.renderMathInElement?.(output,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});
    for (const control of [bookButton,bookForm,preview,result.querySelector('[data-quick-save]')]) if(control) control.hidden=true;
    output.tabIndex=-1;
    output.focus();
  }

  async function beginPractice(bookingProof) {
    const repeat=bookingProof?null:url.searchParams.get('repeat');
    const data=await post('practice',bookingProof ? {bookingProof} : {repeat});
    if (!data.questions?.length) return showPracticeResult(data);
    title(data.practice.label);
    Object.assign(localState,{practice:data.practice,proof:data.proof,questions:data.questions,index:0,
      answers:data.questions.map(q=>({id:q.id,answer:'',unsure:false}))});
    switchView(run);
    renderQuestion();
    if (data.correction) responseStatus.textContent='本次先订正原题，后续复测另用新题。';
    if (data.repeat) responseStatus.textContent='本次是重练，不改正式成绩、复测进度和免费额度。';
  }

  function renderReport(trial) {
    const report = localState.report;
    result.querySelector('[data-quick-save]').hidden=false;
    switchView(result);
    const output = result.querySelector('[data-quick-report]');
    const title = element('h3', report.subjectLabel + ' · 四色灯盘');
    title.tabIndex = -1;
    const summary = element('p', '答对 ' + report.correctCount + ' / ' + report.questionCount + ' 题 · ' + lessonText(report), 'quick-assessment-estimate');
    const groups = element('div', '', 'quick-assessment-lights');
    for (const [color, label] of Object.entries(labels)) {
      const card = element('article', '', 'quick-assessment-light');
      card.dataset.quickLight = color;
      card.append(element('h4', label + ' · ' + report.counts[color]));
      if (report.groups[color].length) {
        const list = element('ul');
        list.append(...report.groups[color].map(topic => element('li', topic)));
        card.append(list);
      }
      groups.append(card);
    }
    output.replaceChildren(title, summary, groups, element('p', '课次估算基于本次摸底覆盖的考点，未评估考点可通过完整试卷诊断补充。', 'section-status'));
    if (report.recommended) {
      const practice=element('button', '针对薄弱点开始首练', 'button button-primary');
      practice.type='button';
      practice.dataset.quickPractice='';
      if (new URLSearchParams(location.search).get('minutes')==='15') {
        practice.textContent='第 2 步 · 针对薄弱点开始首练';
        title.textContent+=' · 第 1 步已完成';
      }
      practice.addEventListener('click',()=>void withBusy([practice],()=>beginPractice(localState.bookingProof)));
      summary.after(element('p','先练「'+report.recommended.topic+'」。初筛不代表稳定掌握，不确定的题暂不计入灯色。','section-status'),practice);
    }
    if (report.feedback?.length) {
      const list = element('ul');
      for (const item of report.feedback) list.append(element('li', '第 ' + item.number + ' 题 · ' + item.message));
      const details = element('details');
      details.append(element('summary', '逐题判分提示'), list);
      output.append(details);
    }
    if (trial && trialAccess) output.insertAdjacentHTML('afterbegin', trialAccess.badge(true));
    preview.hidden = true;
    preview.replaceChildren();
    bookForm.reset();
    bookForm.hidden = true;
    bookButton.hidden = false;
    formStatus.textContent = '';
    bookForm.querySelector('fieldset').disabled = false;
    title.focus();
  }

  result.querySelector('[data-quick-save]').addEventListener('click', () => {
    const report = localState.report;
    if (!report) return;
    const canvas = element('canvas');
    const context = canvas.getContext('2d');
    if (!context) {
      responseStatus.textContent = '请使用浏览器截图保存报告。';
      return;
    }
    const lines = [];
    const font = (size, weight = 500) => weight + ' ' + size + 'px "Microsoft YaHei", sans-serif';
    function add(text, color, size = 28, weight = 500) {
      context.font = font(size, weight);
      let line = '';
      for (const character of text) {
        if (line && context.measureText(line + character).width > 720) {
          lines.push({ text: line, color, size, weight });
          line = '';
        }
        line += character;
      }
      lines.push({ text: line, color, size, weight });
    }
    add('考点消灯 · 极速摸底', '#173c33', 42, 750);
    add(report.subjectLabel + ' · 四色灯盘', '#173c33', 34, 650);
    add('答对 ' + report.correctCount + ' / ' + report.questionCount + ' 题 · ' + lessonText(report), '#23483f', 31, 650);
    for (const [color, label] of Object.entries(labels)) {
      add(label + ' · ' + report.counts[color], colors[color], 32, 650);
      for (const topic of report.groups[color]) add('· ' + topic, '#29433e');
    }
    add('课次估算仅覆盖本次摸底考点。 · mrxu.uk', '#416154', 22);
    canvas.width = 840;
    canvas.height = 92 + lines.reduce((height, line) => height + line.size + 20, 0);
    context.fillStyle = '#f0faf4';
    context.fillRect(0, 0, canvas.width, canvas.height);
    let y = 48;
    context.textBaseline = 'top';
    for (const line of lines) {
      context.font = font(line.size, line.weight);
      context.fillStyle = line.color;
      context.fillText(line.text, 60, y);
      y += line.size + 20;
    }
    const url = canvas.toDataURL('image/png');
    const image = element('img');
    image.src = url;
    image.alt = report.subjectLabel + '极速摸底报告图片';
    const link = element('a', '下载 PNG 报告', 'button button-secondary button-small');
    link.href = url;
    link.download = '考点消灯-极速摸底报告.png';
    preview.replaceChildren(element('p', '手机可长按图片保存。'), image, link);
    preview.hidden = false;
    responseStatus.textContent = '报告图片已生成。';
    preview.scrollIntoView({ block: 'nearest' });
  });

  bookButton.addEventListener('click', () => {
    bookForm.hidden = false;
    bookForm.querySelector('[name="name"]').focus();
  });
  bookForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(bookForm);
    const button = bookForm.querySelector('button[type="submit"]');
    void withBusy([button], async () => {
      await post('lead', { proof: localState.bookingProof, name: data.get('name'), phone: data.get('phone'), consent: data.get('consent') === 'on' });
      bookButton.hidden = true;
      bookForm.reset();
      bookForm.querySelector('fieldset').disabled = true;
      formStatus.textContent = '已提交预约，老师会通过所填手机号码与你联系。';
    }, formStatus);
  });

  const url = new URL(location.href);
  if (url.searchParams.get('resumePractice')==='1') {
    const back=document.querySelector('.diagnosis-return a');
    if(back) {
      back.href='/student';
      back.textContent='返回今日学习';
    }
    title('首练与复测');
    open();
    void withBusy([setup.querySelector('button[type="submit"]')],()=>beginPractice());
  } else if (url.searchParams.get('quick') === '1') open();
})();

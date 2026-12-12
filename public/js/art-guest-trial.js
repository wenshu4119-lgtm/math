(() => {
  'use strict';

  const apiRoot = '/api/art/guest-trial/';
  const phoneNumber = '18986280310';
  const phonePattern = /^1[3-9]\d{9}$/;
  const storageKey = 'mrxu.artGuestTrial.recovery';
  const defaultSubjects = ['hist', 'geo', 'politics'];
  const labels = {
    cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物',
    hist: '历史', geo: '地理', politics: '政治',
    recitation: '背诵过关', foundation: '基础训练', review: '错题复盘',
    weekly: '周考', mock: '摸底', 'wrong-cards': '错卡',
  };
  const assessmentTitles = { ...labels, recitation: '闭卷检测', foundation: '闭卷过关', review: '闭卷重测' };
  const messages = {
    INVALID_PHONE: '请输入 11 位中国大陆手机号。',
    invalid_phone: '请输入 11 位中国大陆手机号。',
    PHONE_ALREADY_EXISTS: '该手机号已注册，请点击“已有账号，登录并绑定”继续，进度会保留。',
    phone_already_exists: '该手机号已注册，请点击“已有账号，登录并绑定”继续，进度会保留。',
    account_already_exists: '该手机号已注册，请点击“已有账号，登录并绑定”继续，进度会保留。',
    INVALID_SUBJECTS: '请选择一门首选科目和两门再选科目。',
    INVALID_CREDENTIALS: '手机号或密码有误，请核对后重试。',
    invalid_credentials: '手机号或密码有误，请核对后重试。',
    STUDY_REQUIRED: '请先完成学习并标记已学。',
    NO_WRONG_ITEMS: '目前没有需要重测的错题。',
    ATTEMPT_NOT_FOUND: '闭卷记录已更新，请重新打开检测。',
  };

  const dialog = document.querySelector('#trial-dialog');
  const dialogTitle = document.querySelector('#dialog-title');
  const dialogBody = document.querySelector('#dialog-body');
  const dialogActions = document.querySelector('#dialog-actions');
  const dialogError = document.querySelector('#dialog-error');
  const dialogClose = document.querySelector('#dialog-close');
  const dialogContact = document.querySelector('#dialog-contact');
  const countdown = document.querySelector('#trial-countdown');
  const statusPill = document.querySelector('#trial-status');
  const workspace = document.querySelector('#student-workspace');
  const connectionStatus = document.querySelector('#dashboard-status');
  const reconnect = document.querySelector('#retry-connection');
  const activityButtons = document.querySelectorAll('[data-action], #choose-subjects');
  const syncChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(storageKey) : null;
  const learning = document.querySelector('#trial-learning');
  const cycleRoot = document.querySelector('#v2ArtCycleRoot');
  const mockRoot = document.querySelector('#v2ArtMockRoot');
  const todayRoot = document.querySelector('#trial-today-root');
  const recordLink = document.querySelector('#trial-record');
  const courseLink = document.querySelector('#trial-course');
  const recordDashboard = document.querySelector('#trial-record-dashboard');
  const recordRequested = new URL(location.href).searchParams.get('view') === 'record';
  const components = window.MingshiV2Components;
  const courseState = { stage: 'art_culture', sceneCategory: 'art_full', activeScene: 'art_full' };
  const courseDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
  const formalApi = window.MingshiV2Api;

  const welcome=document.querySelector('#trial-welcome');
  const preserve=document.querySelector('#trial-preserve');
  const begin=document.querySelector('#begin-trial');
  let signedIn=false, continueOpened=false;

  function offerSaving() {
    if (state?.status!=='active') return;
    preserve.hidden=false;
    document.querySelector('#preserve-register').hidden=signedIn;
    document.querySelector('#preserve-login').textContent=signedIn?'绑定当前学生账号':'登录并绑定';
  }

  function continueRequested() {
    if (continueOpened || !courseView || !state || state.status==='expired' || document.querySelector('dialog[open]')) return;
    const activity=new URLSearchParams(location.search).get('activity');
    if (!['read','study','practice','review','recitation','recitation-calendar','practice-calendar','recitation-review'].includes(activity)) return;
    continueOpened=true;
    courseView.open(activity,todayRoot.querySelector('[data-today-step="'+activity+'"]') || recordLink);
  }

  let state;
  let offsetAt = 0;
  let offsetClock = 0;
  let view = '';
  let locked = false;
  let reconnecting = false;
  let working = false;
  let attempt;
  let draft;
  let toastTimer;
  let courseAccount = null;
  let courseKey = '';
  let courseView;
  let recovery = storageRead(storageKey);

  if (!/^[a-f0-9]{64}$/.test(recovery || '')) {
    recovery = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
    storageWrite(storageKey, recovery);
  }

  function storageRead(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function storageWrite(key, value) {
    try { localStorage.setItem(key, value); } catch { /* The signed cookie remains available. */ }
  }

  function node(tag, className = '', content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  }

  function applyIcons(root) {
    root.querySelectorAll('[data-icon]').forEach(element => {
      const size = element.closest('.task-icon') ? 19 : 16;
      element.innerHTML = window.MrxuIcons?.icon(element.dataset.icon, size) || '';
    });
  }

  function makeButton(text, action, className = 'button primary', icon) {
    const button = node('button', className);
    button.type = 'button';
    button.dataset.dialogAction = action;
    if (icon) {
      const holder = node('span');
      holder.dataset.icon = icon;
      button.append(holder);
      applyIcons(button);
    }
    button.append(text);
    return button;
  }

  function currentPathAttribution() {
    const params = new URL(location.href).searchParams;
    return { ref: params.get('ref') || '', via: params.get('via') || '' };
  }

  function updateShareUrl() {
    if (!state?.channelCode || !state?.visitorId) return;
    const share = new URL(location.href);
    share.searchParams.set('ref', state.channelCode);
    share.searchParams.set('via', state.visitorId);
    if (share.href !== location.href) history.replaceState(history.state, '', share);
  }

  function setupGoalLink(root) {
    const link = root.querySelector('[data-plan-link]');
    const target = new URL(link.href);
    for (const [key, value] of Object.entries(currentPathAttribution())) {
      if (value) target.searchParams.set(key, value);
    }
    link.href = target.href;
  }

  const courseAssetPath = path => apiRoot + 'course' + path.slice(4);

  function courseRequest(path, options) {
    const url = new URL(path, location.origin);
    if (url.pathname === '/api/art/120d/study-guide') url.pathname = '/api/v1/art-120d/study-guide';
    if (!courseAccount || url.origin !== location.origin ||
        !/^\/api\/v1\/art-(100d|120d|study-cycle|weekly|gaokao-weekly|mock)\//.test(url.pathname)) {
      return Promise.reject(new Error('当前体验任务不可用。'));
    }
    return formalApi.requestJson(courseAssetPath(url.pathname) + url.search, {
      ...options, publicPreview: true, credentials: 'same-origin', cache: 'no-store', upgradeOnLocked: false,
    }).then(payload=>{
      if (/\/(?:submit|self-score)$/.test(url.pathname)) offerSaving();
      return payload;
    }).catch(error => {
      if (['TRIAL_3D_EXPIRED', 'TRIAL_SESSION_REQUIRED', 'TRIAL_LOGIN_REQUIRED'].includes(error.code)) void refreshSession();
      throw error;
    });
  }

  window.MingshiV2Api = {
    courseAssetPath,
    escapeHtml: formalApi.escapeHtml,
    getAccessCode: () => '',
    getRole: () => 'student',
    getSessionAuth: () => courseAccount,
    requestJson: courseRequest,
  };
  window.MingshiV2Store = { getState: () => courseState };
  window.MingshiV2App = {
    toast: showToast,
    renderMath(root) {
      window.renderMathInElement?.(root, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
          { left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false,
      });
    },
  };

  function closeCourse() {
    if (!courseAccount) return;
    courseAccount = null;
    courseKey = '';
    courseView = undefined;
    components.ArtStudyCycle.mountToday(cycleRoot, courseState, null);
    components.ArtMock.mountStudent(mockRoot, courseState, null, { entry: false });
    components.StudentToday.close();
    todayRoot.replaceChildren();
    learning.hidden = true;
    document.querySelectorAll('dialog[open]').forEach(element => {
      if (element !== dialog) element.close();
    });
  }

  function syncCourse(next) {
    const registered = next.status === 'registered';
    const available = registered || next.status === 'active';
    const recorded = next.activeAttempt || next.wrongCount ||
      ['green', 'yellow', 'red'].some(color => next.lights?.[color] > 0) ||
      Object.values(next.tasks || {}).some(task => task.learned || task.passed);
    const alternate = new URL(location.href);
    alternate.searchParams.set('view', 'record');
    recordLink.href = alternate.href;
    alternate.searchParams.delete('view');
    courseLink.href = alternate.href;
    recordLink.hidden = !(available && !recordRequested && (registered || recorded));
    courseLink.hidden = !(available && recordRequested);
    recordDashboard.hidden = !recordRequested;
    if (!available || recordRequested) {
      closeCourse();
      return;
    }

    const subjects = ['cn', 'math', 'en', ...(next.selectedSubjects || defaultSubjects)];
    const key = [next.trialId, courseDate.format(next.serverNow), ...subjects].join('/');
    if (courseKey === key) {
      courseView?.refresh();
      return;
    }
    closeCourse();
    courseKey = key;
    courseAccount = {
      role: 'student', accountId: next.trialId, studentId: 'guest-art:' + next.trialId,
      stage: courseState.stage, gradeBand: 'art', enrolledSubjects: subjects, anonymousCourse: true,
    };
    learning.hidden = false;
    courseView = components.ArtStudyCycle.mountToday(cycleRoot, courseState, courseAccount);
    components.ArtMock.mountStudent(mockRoot, courseState, courseAccount, { entry: false });
    components.StudentToday.render(todayRoot, courseState, courseAccount, courseView);
    const overview = todayRoot.querySelector('.art-overview');
    if (overview) {
      overview.prepend(document.querySelector('#trial-plan').content.cloneNode(true));
      applyIcons(overview);
      setupGoalLink(overview);
    }
  }

  function setState(next) {
    if (!next || (state && next.serverNow < state.serverNow)) return;
    state = next;
    welcome.hidden = true;
    if (next.status !== 'active') preserve.hidden = true;
    const receivedAt = performance.now();
    offsetAt = Math.max(next.serverNow, offsetAt + receivedAt - offsetClock);
    offsetClock = receivedAt;
    if (state.trialId) storageWrite('mrxu.artGuestTrial.trialId', state.trialId);
    document.querySelector('#selected-subjects').textContent = (next.selectedSubjects || defaultSubjects).map(key => labels[key]).join(' / ');
    document.querySelectorAll('[data-stat]').forEach(element => {
      element.textContent = next.lights?.[element.dataset.stat] ?? element.textContent;
    });
    document.querySelectorAll('[data-count]').forEach(element => {
      const kind = element.dataset.count;
      if (kind === 'wrong') {
        element.hidden = !next.wrongCount;
        element.textContent = `${next.wrongCount || 0} 项待复盘`;
      } else if (next.tasks?.[kind]) {
        element.textContent = `${next.tasks[kind].passed}/${next.tasks[kind].total}`;
      }
    });
    activityButtons.forEach(button => { button.disabled = next.status === 'expired'; });
    updateShareUrl();
    syncCourse(next);
    updateClock();
    if (next.activeAttempt && ['study', 'result', 'subjects'].includes(view)) showActiveAttempt(next.activeAttempt);
  }

  function updateClock() {
    if (!state) return;
    const registered = state.status === 'registered';
    if (view === 'login' && !registered) return;
    workspace.hidden = !registered;
    statusPill.hidden = registered;
    statusPill.dataset.status = state.status;
    if (registered) return;
    const ms = state.expiresAt - offsetAt - (performance.now() - offsetClock);
    if (state.status === 'expired' || ms < 0) {
      countdown.textContent = '免登录体验已结束';
      statusPill.dataset.status = 'expired';
      activityButtons.forEach(button => { button.disabled = true; });
      closeCourse();
      showRegistration();
      return;
    }
    if (ms < 60000) {
      countdown.textContent = '剩余不足 1 分钟';
      return;
    }
    const minutes = Math.ceil(ms / 60000);
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor(minutes / 60) % 24;
    const remainder = days ? `${days} 天${hours ? ` ${hours} 小时` : ''}` :
      hours ? `${hours} 小时 ${minutes % 60} 分钟` : `${minutes} 分钟`;
    const trialDay=Math.max(1,Math.min(3,Math.floor((72*3600000-ms)/86400000)+1));
    countdown.textContent = `试学第 ${trialDay} 天 · 剩余 ${remainder}`;
    todayRoot.dataset.trialDay=String(trialDay);
  }

  function errorText(error) {
    const code = error.code || error.error;
    if (messages[code]) return messages[code];
    if (error.message && /[\u3400-\u9fff]/.test(error.message)) return error.message;
    return '操作暂未完成，请稍后重试。';
  }

  async function api(route, body) {
    const { response, data: payload } = await window.MrxuRequest.fetchJson(route.startsWith('/') ? route : apiRoot + route, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }, route === 'session' ? 15000 : 30000);
    if (typeof payload.signedIn==='boolean') signedIn=payload.signedIn;
    setState(payload.state);
    if (route==='submit' || payload.hasWork) offerSaving();
    const code = payload.code || payload.error;
    if (code === 'TRIAL_3D_EXPIRED' || payload.state?.status === 'expired' && ['session','begin'].includes(route)) {
      showRegistration();
      return null;
    }
    if (code === 'TRIAL_LOGIN_REQUIRED') {
      showLogin();
      return null;
    }
    if (!response.ok || payload.ok === false) {
      const error = new Error(errorText(payload));
      Object.assign(error, { code, attemptId: payload.attemptId, kind: payload.kind, onlyCards: payload.onlyCards });
      throw error;
    }
    if (route !== 'session' && route !== 'study' && payload.state?.trialId) syncChannel?.postMessage(payload.state.trialId);
    if (view === 'register' && !route.startsWith('/')) return null;
    return payload;
  }

  async function refreshSession(start=false) {
    if (reconnecting) return;
    reconnecting = true;
    connectionStatus.hidden = Boolean(state);
    connectionStatus.textContent = '正在读取体验进度…';
    reconnect.hidden = true;
    try {
      const result = await api(start===true?'begin':'session', { ...currentPathAttribution(), recovery, bind:start===true && signedIn });
      if (result?.ready) {
        state=undefined;
        welcome.hidden=false;
        preserve.hidden=true;
        connectionStatus.hidden=true;
        countdown.textContent='尚未开始计时';
        if (signedIn) {
          document.querySelector('#start-disclosure').textContent='点击后开始计时，体验记录将保存到当前学生账号，不会改动正式课程。';
          document.querySelector('#trial-resume').hidden=true;
          if (view==='login') closeView();
        }
        return;
      }
      if (result?.state) continueRequested();
      if (result?.state?.status === 'registered' && ['register', 'login'].includes(view)) closeView();
      if (result && !result.state) throw new Error('暂时无法读取体验进度。');
      connectionStatus.hidden = true;
    } catch (error) {
      connectionStatus.textContent = error.code === 'request_timeout' ? '读取体验进度超时，请重试。' : errorText(error);
      connectionStatus.hidden = false;
      reconnect.hidden = false;
    } finally {
      reconnecting = false;
    }
  }

  function setError(text = '') {
    dialogError.textContent = text;
    dialogError.hidden = !text;
  }

  function showView(next, title, content, buttons = [], lock = false) {
    view = next;
    locked = lock;
    dialogClose.hidden = lock;
    dialogClose.setAttribute('aria-label', next === 'quiz' ? '关闭并保留闭卷' : '关闭');
    dialogContact.hidden = !lock;
    dialogTitle.textContent = title;
    dialogBody.replaceChildren(content);
    dialogActions.replaceChildren(...buttons);
    dialogActions.hidden = buttons.length === 0;
    setError();
    if (!dialog.open) dialog.showModal();
    dialogBody.scrollTop = 0;
    dialogTitle.focus({ preventScroll: true });
  }

  function closeView() {
    locked = false;
    view = '';
    if (dialog.open) dialog.close();
    dialogBody.replaceChildren();
    dialogActions.replaceChildren();
    setError();
  }

  async function perform(button, action) {
    if (working) return;
    working = true;
    if (button) button.disabled = true;
    setError();
    try {
      await action();
    } catch (error) {
      if (error.code === 'ASSESSMENT_IN_PROGRESS') {
        if (error.onlyCards === undefined && state?.activeAttempt?.attemptId !== error.attemptId) await refreshSession();
        if (!locked) showActiveAttempt(error);
      } else if (dialog.open && view !== 'loading-quiz') {
        setError(error.message || '暂时无法连接，请重试。');
      } else {
        showView('error', '操作暂未完成', node('p', 'dialog-description', error.message || '暂时无法连接，请重试。'));
      }
    } finally {
      working = false;
      if (button?.isConnected && (!button.matches('[data-action], #choose-subjects') || !locked)) button.disabled = false;
    }
  }

  function subjectsFields(form, selected) {
    const summary = node('div', 'subject-list');
    summary.setAttribute('aria-label', '语数英为必选科目');
    summary.append(...['cn', 'math', 'en'].map(key => node('span', '', labels[key])));
    form.append(summary);

    const groups = [
      { legend: '首选科目（选 1 门）', name: 'primarySubject', type: 'radio', values: ['hist', 'phys'] },
      { legend: '再选科目（选 2 门）', name: 'additionalSubject', type: 'checkbox', values: ['geo', 'politics', 'chem', 'bio'] },
    ];
    for (const group of groups) {
      const fieldset = node('fieldset', 'subject-fields');
      const grid = node('div', 'subject-grid');
      fieldset.append(node('legend', '', group.legend), grid);
      for (const subject of group.values) {
        const option = node('label', 'subject-option');
        const input = node('input');
        input.type = group.type;
        input.name = group.name;
        input.value = subject;
        input.checked = selected.includes(subject);
        input.required = group.type === 'radio';
        option.append(input, node('span', '', labels[subject]));
        grid.append(option);
      }
      form.append(fieldset);
    }
    form.addEventListener('change', () => refreshSubjectChecks(form));
    refreshSubjectChecks(form);
  }

  function refreshSubjectChecks(form) {
    const boxes = [...form.querySelectorAll('[name="additionalSubject"]')];
    const count = boxes.filter(input => input.checked).length;
    boxes.forEach(input => { input.disabled = count === 2 && !input.checked; });
    boxes[0].setCustomValidity(count === 2 ? '' : '请选择两门再选科目。');
  }

  function chosenSubjects(form) {
    const fields = new FormData(form);
    const primary = fields.get('primarySubject');
    const additional = fields.getAll('additionalSubject');
    return primary && additional.length === 2 ? [primary, ...additional] : null;
  }

  function showSubjects() {
    const form = node('form');
    form.id = 'subject-form';
    form.append(node('small', 'entry-password-hint', '8–128 位，含英文字母和数字，最多 256 字节。'));
    subjectsFields(form, state?.selectedSubjects || defaultSubjects);
    const save = makeButton('保存选考三科', 'save-subjects');
    save.type = 'submit';
    save.setAttribute('form', form.id);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const selectedSubjects = chosenSubjects(form);
      if (!selectedSubjects) {
        setError(messages.INVALID_SUBJECTS);
        return;
      }
      perform(save, async () => {
        const payload = await api('subjects', { selectedSubjects });
        if (payload) closeView();
      });
    });
    showView('subjects', '选考三科', form, [save]);
  }

  function field(form, title, name, options) {
    const label = node('label', 'entry-label', title);
    const input = node('input');
    Object.assign(input, { name, required: true, ...options });
    label.append(input);
    form.append(label);
    return input;
  }

  function phoneField(form) {
    return field(form, '手机号', 'phone', {
      type: 'tel', inputMode: 'numeric', autoComplete: 'tel-national',
      pattern: '1[3-9][0-9]{9}', minLength: 11, maxLength: 11, placeholder: '11 位中国大陆手机号',
    });
  }

  function showRegistration() {
    if (view === 'register') return;
    attempt = undefined;
    draft = undefined;
    const form = node('form', 'register-form');
    form.id = 'trial-registration';
    phoneField(form);
    field(form, '学生姓名', 'studentName', { type: 'text', autoComplete: 'name', maxLength: 40 });
    field(form, '登录密码', 'password', { type: 'password', autoComplete: 'new-password', minLength: 8, maxLength: 128, placeholder: '至少 8 位，含英文字母和数字' });
    form.append(node('small', 'entry-password-hint', '8–128 位，含英文字母和数字，最多 256 字节。'));
    subjectsFields(form, state?.selectedSubjects || defaultSubjects);
    const submit = makeButton('注册并继续学习', 'register');
    submit.type = 'submit';
    submit.setAttribute('form', form.id);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const fields = new FormData(form);
      const phone = String(fields.get('phone')).trim();
      const studentName = String(fields.get('studentName')).trim();
      const password = String(fields.get('password'));
      if (!phonePattern.test(phone) || !studentName) {
        setError('请填写有效手机号和学生姓名。');
        return;
      }
      const selectedSubjects = chosenSubjects(form);
      if (!selectedSubjects) {
        setError(messages.INVALID_SUBJECTS);
        return;
      }
      perform(submit, async () => {
        const payload = await api('/api/auth/register-from-trial', {
          phone, studentName, password, selectedSubjects, confirmBind:true,
        });
        if (payload?.state?.status === 'registered') {
          closeView();
          showToast('注册成功，体验进度已保留。');
        }
      });
    });
    const signIn=makeButton('已有账号，登录并绑定','signin','button soft');
    signIn.onclick=()=>showLogin(true);
    const expired=state?.status==='expired';
    showView('register',expired?'3 天免登录体验已结束，请用手机号注册继续使用':'注册并保存本次进度', form, [signIn,submit], expired);
  }

  function showLogin(bind=false) {
    if (view === 'login') return;
    attempt = undefined;
    draft = undefined;
    const form = node('form', 'register-form');
    phoneField(form);
    field(form, '登录密码', 'password', { type: 'password', autoComplete: 'current-password', maxLength: 128 });
    const submit = makeButton('登录并继续学习', 'login');
    submit.type = 'submit';
    form.append(submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = new FormData(form);
      const phone = String(values.get('phone')).trim();
      perform(submit, async () => {
        const payload = await api('/api/auth/login', { phone, username: phone, password: values.get('password') });
        if (payload) {
          signedIn=true;
          if (bind && state?.trialId) await bindCurrent(state.trialId);
          else await refreshSession();
        }
      });
    });
    if (!state || state.status==='expired') studyUnavailable();
    showView('login', bind?'登录并绑定本次进度':'用手机号登录并继续学习', form, [], state?.status==='expired');
  }

  function studyUnavailable() {
    activityButtons.forEach(button => { button.disabled = true; });
    closeCourse();
    workspace.hidden = true;
    statusPill.hidden = false;
    countdown.textContent = '请登录继续学习';
  }

  function addMediaText(container, value, media = []) {
    const text = typeof value === 'string' ? value : '';
    let last = 0;
    for (const match of text.matchAll(/\{\{(blank|image:(\d+))\}\}/g)) {
      container.append(text.slice(last, match.index));
      if (match[1] === 'blank') container.append('______');
      else if (media[Number(match[2]) - 1]) appendImage(container, media[Number(match[2]) - 1], '题目配图');
      last = match.index + match[0].length;
    }
    container.append(text.slice(last));
  }

  function appendImage(container, src, alt) {
    if (typeof src !== 'string' || !src.startsWith(`${apiRoot}media/`)) return;
    const image = node('img');
    image.src = src;
    image.alt = alt;
    image.loading = 'lazy';
    container.append(image);
  }

  function addImages(container, media, alt) {
    if (!Array.isArray(media) || !media.length) return;
    const figures = node('div', 'figures');
    for (const path of media) appendImage(figures, path, alt);
    if (figures.childElementCount) container.append(figures);
  }

  function activityItem(item, index) {
    const card = node('article', 'activity-item');
    card.dataset.itemId = item.id;
    const label = labels[item.subject] || item.subject || '';
    card.append(node('span', 'item-subject', `${index + 1}. ${label}${item.title ? ` · ${item.title}` : ''}`));
    const prompt = node('p', 'item-prompt');
    addMediaText(prompt, item.prompt, item.images);
    card.append(prompt);
    if (!item.prompt?.includes('{{image:')) addImages(card, item.images, '题目配图');
    return card;
  }

  function appendOptions(card, item, interactive = false) {
    if (!item.options?.length) return;
    const group = node('div', 'choices');
    if (interactive) {
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', '答题选项');
    }
    for (const option of item.options) {
      const row = node(interactive ? 'label' : 'p', interactive ? 'choice' : '');
      if (interactive) {
        const input = node('input');
        input.type = item.responseType === 'multiple' ? 'checkbox' : 'radio';
        input.name = `answer-${item.id}`;
        input.value = option.key;
        row.append(input);
      }
      const content = node('span');
      addMediaText(content, `${option.key}. ${option.text || ''}`, item.images);
      row.append(content);
      group.append(row);
    }
    card.append(group);
  }

  function renderExplanation(card, item) {
    if (item.back) {
      const back = node('div', 'item-answer');
      const backText = node('p');
      addMediaText(backText, item.back, item.solutionImages);
      back.append(backText);
      card.append(back);
    }
    if (item.answer !== undefined && item.answer !== null && item.answer !== '' && !item.back) {
      const answer = Array.isArray(item.answer) ? item.answer.join('；') : String(item.answer);
      card.append(node('p', 'item-answer', `参考答案　${answer}`));
    }
    addImages(card, item.solutionImages, '答案或详解配图');
    const { explanation, knowledge } = item;
    if (!explanation && !knowledge?.length) return;
    const list = node('dl', 'explanations');
    if (explanation?.hook) appendExplanation(list, '一句话破题', explanation.hook);
    if (explanation?.model) appendExplanation(list, '公式模型', explanation.model);
    if (explanation?.steps?.length) {
      const steps = explanation.steps.map(step => [step.title, step.action, step.pitfall].filter(Boolean).join('　')).join('\n');
      appendExplanation(list, '分步详解', steps);
    }
    if (explanation?.basics?.length) appendExplanation(list, '基础提醒', explanation.basics.map(entry => typeof entry === 'string' ? entry : [entry.title, entry.summary].filter(Boolean).join('　')).join('\n'));
    if (knowledge?.length) appendExplanation(list, '关联知识', knowledge.map(entry => [entry.title, entry.summary].filter(Boolean).join('　')).join('\n'));
    if (list.childElementCount) card.append(list);
  }

  function appendExplanation(list, title, content) {
    if (!content) return;
    const group = node('div');
    group.append(node('dt', '', title), node('dd', '', content));
    list.append(group);
  }

  function studyCard(item, index, recitation = false) {
    const card = activityItem(item, index);
    if (item.context) card.append(node('p', 'item-context', item.context));
    appendOptions(card, item);
    if (recitation) {
      const details = node('details');
      const reveal = node('div');
      details.append(node('summary', '', '翻看卡片背面'), reveal);
      renderExplanation(reveal, item);
      card.append(details);
    } else {
      renderExplanation(card, item);
    }
    return card;
  }

  function handoutContent(items) {
    const block = node('section', 'micro-handout');
    block.append(node('h3', '', '今日微讲义'));
    for (const item of items) {
      const line = [labels[item.subject], item.title, item.summary].filter(Boolean).join('　');
      if (line) block.append(node('p', '', line));
    }
    return block;
  }

  async function showStudy(kind) {
    const payload = await api('study', { kind });
    if (!payload || document.hidden || state.activeAttempt) return;
    const items = payload.items || [];
    const review = ['review', 'wrong-cards'].includes(kind);
    const title = review ? labels[kind] : kind === 'recitation' ? '先学卡片' : '先学详解';
    const page = node('div');
    if (payload.handout?.length) page.append(handoutContent(payload.handout));
    if (!items.length) {
      page.append(node('p', 'dialog-description', review ? '当前没有待复盘的错题。' : '当前没有可学习的内容。'));
      showView('study', title, page);
      return;
    }
    const list = node('div', 'lesson-list');
    items.forEach((item, index) => list.append(studyCard(item, index, kind === 'recitation')));
    page.append(list);
    const buttons = [];
    if (review) {
      const retry = makeButton('闭卷重测', 'start-review', 'button primary', 'play');
      retry.addEventListener('click', () => perform(retry, () => startAssessment('review', kind === 'wrong-cards')));
      buttons.push(retry);
    } else {
      const go = makeButton(assessmentTitles[kind], 'go-to-test', 'button primary', 'play');
      go.disabled = !state.tasks?.[kind]?.learned;
      go.addEventListener('click', () => perform(go, () => startAssessment(kind)));
      const learned = makeButton(state.tasks?.[kind]?.learned ? '已标记已学' : '标记已学', 'learned', 'button soft', 'check');
      learned.disabled = Boolean(state.tasks?.[kind]?.learned);
      learned.addEventListener('click', async () => {
        await perform(learned, async () => {
          const result = await api('learned', { kind });
          if (result) {
            learned.textContent = '已标记已学';
            go.disabled = false;
          }
        });
        learned.disabled = Boolean(state.tasks?.[kind]?.learned);
      });
      buttons.push(learned, go);
    }
    showView('study', title, page, buttons);
  }

  function answerFields(card, item, id) {
    if (['single', 'multiple'].includes(item.responseType)) {
      appendOptions(card, item, true);
      return;
    }
    const blankCount = item.responseType === 'cloze' ? Math.max(1, item.blankCount || 1) : 1;
    for (let index = 0; index < blankCount; index++) {
      const input = node(item.responseType === 'cloze' ? 'input' : 'textarea', 'answer-field');
      input.name = `answer-${item.id}`;
      input.maxLength = 1200;
      input.autocomplete = 'off';
      input.placeholder = blankCount > 1 ? `第 ${index + 1} 空` : '输入你的答案';
      input.setAttribute('aria-label', `第 ${id + 1} 题${blankCount > 1 ? `第 ${index + 1} 空` : '答案'}`);
      card.append(input);
    }
  }

  function quizAnswers(form, items) {
    const values = new FormData(form);
    const answers = {};
    for (const item of items) {
      const key = `answer-${item.id}`;
      answers[item.id] = ['multiple', 'cloze'].includes(item.responseType) ? values.getAll(key) : values.get(key) || '';
    }
    return answers;
  }

  function showResult(kind, result) {
    attempt = undefined;
    draft = undefined;
    if (document.hidden || state.activeAttempt) {
      closeView();
      return;
    }
    const content = node('div');
    content.append(node('p', 'grade-summary', `答对 ${result.correct} / ${result.total} 题`));
    const list = node('div', 'result-list');
    for (const [index, item] of (result.items || []).entries()) {
      const card = studyCard(item, index, kind === 'recitation');
      card.prepend(node('span', `grade-flag ${item.correct ? 'sage' : 'red'}`, item.correct ? '答对' : '未通过'));
      if (item.submitted !== undefined) {
        const submitted = Array.isArray(item.submitted) ? item.submitted.filter(Boolean).join('；') : item.submitted;
        const text = node('p', 'item-context', `你的作答　${submitted || '未作答'}`);
        card.querySelector('.item-prompt')?.after(text);
      }
      const feedback = new Set();
      for (const [partIndex, part] of (item.parts || []).entries()) {
        if (!part.feedback || (part.correct && (!item.correct || ['exact', 'choice'].includes(part.method)))) continue;
        feedback.add(!item.correct && item.parts.length > 1 ? '第 ' + (partIndex + 1) + ' 空 · ' + part.feedback : part.feedback);
      }
      for (const message of feedback) card.append(node('p', 'item-context', message));
      list.append(card);
    }
    content.append(list);
    const done = makeButton('返回今日学习', 'finish');
    done.addEventListener('click', closeView);
    const keep=makeButton(signedIn?'保存到当前账号':'注册保存进度','keep-progress');
    keep.onclick=()=>signedIn ? perform(keep,()=>bindCurrent(state.trialId)) : showRegistration();
    showView('result', `${assessmentTitles[kind]}结果`, content, state.status==='active'?[keep,done]:[done]);
  }

  async function startAssessment(kind, onlyCards = false) {
    showView('loading-quiz', assessmentTitles[kind], node('p', 'dialog-description', '正在准备闭卷题目…'));
    const payload = await api('start', { kind, ...(onlyCards ? { onlyCards } : {}) });
    if (!payload) return;
    const items = payload.items || [];
    if (!items.length || !payload.attemptId) {
      showView('empty', assessmentTitles[kind], node('p', 'dialog-description', '当前没有需要作答的题目。'));
      return;
    }
    attempt = { attemptId: payload.attemptId, kind };
    const form = node('form', 'quiz-list');
    form.id = 'closed-quiz';
    for (const [index, item] of items.entries()) {
      const card = activityItem(item, index);
      answerFields(card, item, index);
      form.append(card);
    }
    if (draft?.attemptId === payload.attemptId) restoreDraft(form, draft.values);
    const submit = makeButton('交卷判分', 'submit', 'button primary', 'check');
    submit.type = 'submit';
    submit.setAttribute('form', form.id);
    form.addEventListener('submit', event => {
      event.preventDefault();
      perform(submit, async () => {
        if (!await window.MrxuDialogs.ask({
          title: '确认交卷？', detail: '共 ' + items.length + ' 项。提交后本次答案将锁定，可以查看结果并复盘错题。',
          accept: '确认交卷', cancel: '继续作答'
        }) || !form.isConnected) return;
        const result = await api('submit', { attemptId: payload.attemptId, answers: quizAnswers(form, items) });
        if (result?.result) showResult(kind, result.result);
      });
    });
    const exit = makeButton('退出本次闭卷', 'cancel-quiz', 'button soft');
    exit.addEventListener('click', () => cancelAttempt(exit, payload.attemptId));
    showView('quiz', assessmentTitles[kind], form, [exit, submit]);
  }

  function restoreDraft(form, values) {
    const positionByName = new Map();
    for (const input of form.elements) {
      if (input.type === 'radio' || input.type === 'checkbox') {
        input.checked = values.getAll(input.name).includes(input.value);
      } else {
        const position = positionByName.get(input.name) || 0;
        input.value = values.getAll(input.name)[position] || '';
        positionByName.set(input.name, position + 1);
      }
    }
  }

  function cancelAttempt(button, attemptId) {
    return perform(button, async () => {
      if (!await window.MrxuDialogs.ask({
        title: '退出本次闭卷？', detail: '本次未交卷的作答将被清除，已提交的体验记录不受影响。退出后无法恢复本次作答。',
        accept: '退出闭卷', cancel: '继续作答', destructive: true
      }) || !button.isConnected) return;
      if (await api('cancel', { attemptId })) {
        attempt = undefined;
        draft = undefined;
        closeView();
      }
    });
  }

  function showActiveAttempt(active) {
    const attemptKind = active.kind || state?.activeAttempt?.kind;
    const attemptId = active.attemptId || state?.activeAttempt?.attemptId;
    const onlyCards = active.onlyCards ?? state?.activeAttempt?.onlyCards ?? false;
    const resume = makeButton('继续答题', 'resume');
    const exit = makeButton('退出本次闭卷', 'cancel-quiz', 'button soft');
    resume.addEventListener('click', () => perform(resume, () => startAssessment(attemptKind, onlyCards)));
    exit.addEventListener('click', () => cancelAttempt(exit, attemptId));
    showView('active', '有一份闭卷正在进行', node('p', 'dialog-description', `请先完成${assessmentTitles[attemptKind] || '闭卷'}，或退出本次闭卷后再开始其他学习。`), [exit, resume]);
  }

  function dismiss() {
    if (locked || working) return;
    if (view === 'quiz' && attempt) {
      draft = { attemptId: attempt.attemptId, values: new FormData(document.querySelector('#closed-quiz')) };
    }
    closeView();
  }

  function showToast(text) {
    clearTimeout(toastTimer);
    document.querySelectorAll('.toast').forEach(output => { output.hidden = true; });
    const toast = document.querySelector(dialog.open ? '#dialog-toast' : '#page-toast');
    toast.textContent = text;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
  }

  async function copyContact() {
    try {
      await navigator.clipboard.writeText(phoneNumber);
    } catch {
      const copy = node('textarea', 'clipboard-fallback');
      copy.value = phoneNumber;
      copy.readOnly = true;
      const previousFocus = document.activeElement;
      (dialog.open ? dialog : document.body).append(copy);
      let copied = false;
      try {
        copy.select();
        copied = document.execCommand('copy');
      } catch {
        // Keep the number available for manual copying and dialing.
      } finally {
        copy.remove();
        previousFocus?.focus({ preventScroll: true });
      }
      if (!copied) {
        showToast('可长按复制号码 18986280310，或点击电话图标拨打。');
        return;
      }
    }
    showToast('已复制号码 18986280310，可直接在微信添加');
  }

  async function bindCurrent(id) {
    const result=await api('bind',{trialId:id,confirmBind:true});
    if (result?.state?.status==='registered') {
      closeView();
      showToast('体验记录已绑定，可登录后换设备继续学习。');
    }
  }
  begin.onclick=async()=>{
    begin.disabled=true;
    try {await refreshSession(true);} finally {begin.disabled=false;}
  };
  document.querySelector('#trial-resume').onclick=()=>showLogin();
  document.querySelector('#preserve-register').onclick=showRegistration;
  document.querySelector('#preserve-login').onclick=event=>{
    if (signedIn) return perform(event.currentTarget,()=>bindCurrent(state.trialId));
    showLogin(true);
  };
  window.addEventListener('mrxu-trial-preserve',()=>{
    if (!state) return;
    if (signedIn) return perform(document.querySelector('#preserve-login'),()=>bindCurrent(state.trialId));
    showRegistration();
  });

  applyIcons(document);
  setupGoalLink(document);
  reconnect.addEventListener('click', refreshSession);
  document.querySelector('#choose-subjects').addEventListener('click', () => {
    if (state?.activeAttempt) showActiveAttempt(state.activeAttempt);
    else showSubjects();
  });
  dialogClose.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  document.querySelectorAll('[data-copy-phone]').forEach(button => button.addEventListener('click', copyContact));
  document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
    const { action, kind } = button.dataset;
    if (state?.activeAttempt && (action !== 'start' || state.activeAttempt.kind !== kind)) {
      showActiveAttempt(state.activeAttempt);
      return;
    }
    perform(button, () => action === 'start' ? startAssessment(kind) : showStudy(kind));
  }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (['study', 'result'].includes(view)) closeView();
      return;
    }
    updateClock();
    void refreshSession();
  });
  syncChannel?.addEventListener('message', event => {
    if (event.data === state?.trialId) void refreshSession();
  });
  setInterval(updateClock, 1000);
  refreshSession();
})();

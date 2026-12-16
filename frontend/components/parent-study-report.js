(() => {
  'use strict';

  const views = new WeakMap();
  const base = '/api/parent/';
  const rememberedBinding = 'mrxu:parent-report-bound';
  const validCode = /^[A-Z0-9]{6}$/;
  const icons = {
    mark: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v17H6.5A2.5 2.5 0 0 1 4 17.5Zm0 11H19M8 7h7m-7 4h5"/>',
    left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>',
    check: '<path d="m5 12 4 4 10-10"/>',
    daily: '<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M4 11h16M8 3v5m8-5v5m-7 7 2 2 4-4"/>',
    weekly: '<path d="M4 19h16M7 15V9m5 6V5m5 10v-4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    image: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m4 16 4-4 4 4 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
    logout: '<path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4m-1-7h11m-4-4 4 4-4 4"/>',
    sprout: '<path d="M12 21v-7m0 2C6 16 4 12 4 8c5 0 8 3 8 7m0-1c0-5 3-8 8-8 0 5-3 8-8 8"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const lightNames = { green: '绿灯', yellow: '黄灯', red: '红灯', gray: '未提交' };
  const examStatuses = {
    pending: '待开考', ready: '待开考', available: '待开考', unopened: '待开考', not_started: '待开考',
    active: '作答中', in_progress: '作答中', draft: '作答中', submitted: '已交卷',
    self_review: '待自评', pending_review: '待复核', awaiting_review: '待复核', awaiting_grade: '待复核',
    graded: '已出分', completed: '已完成', expired: '已截止', insufficient: '题量待补', unavailable: '题量待补',
    not_ready: '待出卷', blocked: '待出卷', locked: '待开放'
  };
  const subjectNames = { cn:'语文', math:'数学', en:'英语', hist:'历史', geo:'地理', politics:'政治', phys:'物理', chem:'化学', bio:'生物' };
  const number = value => typeof value === 'number' && Number.isFinite(value);
  const num = value => number(value) ? String(Math.round(value * 10) / 10) : '—';
  const list = value => Array.isArray(value) ? value : [];
  const icon = name => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const fallbackFooter = () => !document.getElementById('v2WorkspaceLegalFooter') && !document.getElementById('parentLearningFooter') &&
    window.MrxuLegal?.footerMarkup ? `<footer class="site-legal-footer no-print" aria-label="合规与公开致谢">${window.MrxuLegal.footerMarkup()}</footer>` : '';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  const iso = value => typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value ? value : '';
  const todayText = () => new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Shanghai' }).format(new Date());
  const formatDay = value => iso(value) ? `${Number(value.slice(5,7))}月${Number(value.slice(8))}日` : '—';
  const dayText = value => iso(value) ? `${formatDay(value)} · 周${'日一二三四五六'[new Date(value + 'T00:00:00Z').getUTCDay()]}` : '—';
  const range = (start,end) => iso(start) && iso(end) ? `${formatDay(start)} — ${formatDay(end)}` : '—';
  const nameOf = row => row.label || subjectNames[row.subject] || row.subject || '学科';
  const moveDate = (date, days) => new Date(Date.parse((iso(date) || todayText()) + 'T00:00:00Z') + days * 86400000).toISOString().slice(0,10);
  const lightOf = row => Object.hasOwn(lightNames, row?.light) ? row.light : 'gray';
  const lamp = (light, text = lightNames[light]) => `<span class="study-parent-lamp is-${light}"><i aria-hidden="true"></i>${esc(text)}</span>`;
  const delta = value => number(value) ? `${value > 0 ? '+' : ''}${num(value)}` : '—';

  function header(data, options) {
    return `<header class="study-parent-header">
      <div class="study-parent-brand"><span aria-hidden="true">${icon('mark')}</span><div><strong>学情报告</strong><small>家长工作台</small></div></div>
      <div class="study-parent-header-actions">${options.onClassic ? '<button type="button" data-study-action="growth" class="study-parent-link">阶段成长档案</button><button type="button" data-study-action="classic" class="study-parent-link">档案与签字</button>' : ''}
      ${options.onBind ? '<button type="button" data-study-action="bind-account" class="study-parent-link">绑定孩子</button>' : ''}
      ${data?.mode === 'bound' ? `<button type="button" title="切换绑定" aria-label="切换绑定" class="study-parent-square" data-study-action="unbind">${icon('logout')}</button>` : ''}</div>
    </header>`;
  }

  function progressMarkup(round,teacher=false) {
    if (!round) return '<p class="study-parent-muted" role="status">当前首轮进度暂不可用。</p>';
    const rows=list(round.subjects);
    const describe=row=>!number(row.difference) ?
      ({upcoming:'尚未开课',unverified:'旧记录待核对',exempt:'已免修',incomplete:'计划不完整',no_plan:'暂无任务基数'}[row.reason] || '暂无可比记录') :
      !row.difference?'同步':(row.difference>0?'超前 ':'滞后 ')+num(Math.abs(row.difference))+' 天';
    const level=row=>row.level==='advanced'?'进阶拔高档':row.level==='basic'?'基础筑基档':'沿用原计划';
    const current=round.dayIndex ? '第 '+num(round.dayIndex)+' / 120 天' : round.startDate ? '尚未开课' : '尚未排期';
    return `<section class="art-round" aria-label="120 天第一轮进度">
      <header><h2>120 天第一轮进度</h2><small>截至今天 · ${iso(round.asOf)}</small></header>
      <div class="art-round-overview"><strong>${current}</strong><span class="${round.warning?'art-lag':''}">${describe(round)}</span></div>
      ${round.dayIndex ? `<div class="art-round-scale">
        <label>应达 <progress max="120" value="${num(round.expectedDays)}"></progress><b>${num(round.expectedPercent)}%</b></label>
        ${number(round.actualDays)?`<label>实际 <progress max="120" value="${num(round.actualDays)}"></progress><b>${num(round.actualPercent)}%</b></label>`:''}
      </div>` : ''}
      <p>${teacher?'仅统计任教学科。':''}${number(round.actualDays)?`已完成相当于 ${num(round.actualDays)} 天，按 ${num(round.comparableSubjects)} 科等权计算。`:'计划或完成凭证不足，暂不估算进度。'}</p>
      <div class="art-round-subjects">${rows.map(row=>`<article>
        <div><strong>${esc(nameOf(row))}</strong><small>${level(row)}</small></div>
        <div><span>${number(row.actualDays)?num(row.actualDays)+' 天 · '+num(row.actualPercent)+'%':'—'}</span>
          <b class="${row.warning?'art-lag':''}">${describe(row)}</b></div></article>`).join('')}</div>
      <details><summary>进度怎么算</summary><p>每周六个学习日，周一休整。每天每科按已完成的必做项占比折算，累计最多 120 天。短练、自测和重复复测不额外计入。滞后超过 2 天会提示。上方档位是当前设置。</p></details>
    </section>`;
  }

  function dayNote(day) {
    if (!day) return '';
    const message=[day.rest?'周一休整':day.planned && !day.completed?'已安排，尚未完成':'',
      day.legacy?'旧记录待核对，暂不计入首轮进度':'',
      iso(day.updatedOn) ? '补交或批阅更新至 '+day.updatedOn:''].filter(Boolean).join(' · ');
    return message ? `<p class="art-day-note">${esc(message)}</p>` : '';
  }

  function weekDetail(data) {
    const week=data.weekly || {};
    const days=list(week.days);
    const study=list(week.studyExam);
    if (!data.coordinated) return '';
    return `<section class="art-week-detail study-parent-card"><h2>教学周每日明细</h2><small>周二开课，至次周一休整日。</small>
      ${days.length ? days.map(day=>{
        const date=iso(day.date);
        const future=day.future || !date || date>data.today;
        const state=future?'未开放':day.rest?'周一休整':day.legacy?'旧记录待核对':!day.planned?'暂无记录':
          !day.completed?'已安排，尚未完成':num(day.completed)+' / '+num(day.planned)+' 项';
        return `<button type="button" data-study-action="open-day" data-date="${date}" ${future?'disabled':''}>
          <span>${dayText(date)}</span><b>${state}${!future?' ›':''}</b></button>`;
      }).join('') : '<p>该周未保存逐日明细，可切换到日报查看。</p>'}
      </section>${week.week<=20?`<section class="art-week-detail study-parent-card"><h2>本周所学周测</h2>
        ${study.length?study.map(item=>`<p><strong>${esc(nameOf(item))}</strong>　
          ${number(item.score)?num(item.score)+' / '+num(item.total)+' 分':esc(examStatuses[item.status] || '暂未出分')}
          ${number(item.threshold)?' · 达标线 '+num(item.threshold)+'%':''}
          ${typeof item.metTarget==='boolean'?(item.metTarget?' · 已达标':' · 待巩固'):''}</p>`).join(''):'<p>暂无正式周测记录。</p>'}
      </section>`:''}`;
  }

  function draw(ui) {
    if (views.get(ui.host) !== ui || !ui.host.isConnected) return;
    if (ui.options.compact) { drawCompact(ui); return; }
    const { data, waiting, error, tab } = ui;
    ui.host.innerHTML = `<section class="study-parent" data-study-parent-root>${data ? `${header(data,ui.options)}${data.coordinated?progressMarkup(data.roundOne):''}${picker(ui)}
      <nav class="study-parent-tabs" role="tablist" aria-label="报告类型"><button id="study-parent-tab-daily" role="tab" type="button" data-study-action="daily" tabindex="${tab==='daily' ? 0 : -1}" aria-selected="${tab==='daily'}" aria-controls="study-parent-tab-panel">${icon('daily')}每日执行日报</button><button id="study-parent-tab-weekly" role="tab" type="button" data-study-action="weekly" tabindex="${tab==='weekly' ? 0 : -1}" aria-selected="${tab==='weekly'}" aria-controls="study-parent-tab-panel">${icon('weekly')}每周考情周报</button></nav>
      ${error ? `<p class="study-parent-error" role="alert">${esc(error)} <button class="study-parent-link" type="button" data-study-action="retry">重试</button></p>` : ''}
      <div id="study-parent-tab-panel" role="tabpanel" aria-labelledby="study-parent-tab-${tab}"${waiting ? ' aria-busy="true"' : ''}>${tab==='daily' ? dailyMarkup(data) : weeklyMarkup(ui)}</div>
      <footer class="study-parent-actions"><button type="button" class="study-parent-button primary" data-study-action="image">${icon('image')}生成战报卡片</button><button type="button" class="study-parent-button" data-study-action="copy">${icon('copy')}复制摘要</button><span class="study-parent-sr" role="status" data-study-status></span></footer>`
    : waiting ? `${header(null,ui.options)}<div class="study-parent-card study-parent-empty" role="status">正在读取学情报告…</div>`
    : error ? `${header(null,ui.options)}<div class="study-parent-card study-parent-empty"><p role="alert">${esc(error)}</p><button type="button" class="study-parent-button" data-study-action="retry">重新读取</button></div>` : binding(ui)}${fallbackFooter()}</section>`;
    if (data && tab==='weekly' && !waiting && !error) void readWeekDays(ui);
  }

  async function request(path, options) {
    const { response, data: json } = await window.MrxuRequest.fetchJson(path.startsWith('/') ? path : base + path, {
      credentials: 'same-origin', cache: 'no-store', referrerPolicy: 'no-referrer', ...options
    }, 20000);
    if (!response.ok || json.ok === false) {
      throw Object.assign(new Error(json.message || '报告暂时无法读取。'), { status: response.status, code: json.error });
    }
    return json;
  }

  function bindingWasRemembered() {
    try { return window.localStorage.getItem(rememberedBinding) === '1'; } catch (_) { return false; }
  }

  function rememberBinding(active) {
    try {
      if (active) window.localStorage.setItem(rememberedBinding, '1');
      else window.localStorage.removeItem(rememberedBinding);
    } catch (_) { /* The HttpOnly session also works when local storage is unavailable. */ }
  }

  async function load(ui, changes = {}) {
    const switching=changes.studentId && changes.studentId!==ui.data?.student?.id;
    const pending = { ...(switching?{}:ui.filter), ...changes };
    cancelDetails(ui);
    if (switching) ui.days.clear();
    ui.controller?.abort();
    const controller = new AbortController();
    ui.controller = controller;
    ui.waiting = true;
    ui.error = '';
    if (switching) ui.data = null;
    draw(ui);
    const query = new URLSearchParams();
    if (iso(pending.date)) query.set('date',pending.date);
    if (Number.isInteger(pending.week) && pending.week >= 1 && pending.week <= 30) query.set('week',pending.week);
    if (pending.studentId) query.set('studentId',pending.studentId);
    try {
      const initial=!query.size && !ui.options.signedIn && !bindingWasRemembered();
      const data = await request('art-report' + (query.size ? '?' + query : ''), { signal:controller.signal,
        ...(initial && {headers:{'X-Mrxu-Session-Probe':'1'}}) });
      if (controller.signal.aborted) return;
      if (ui.options.compact && data.mode === 'account') {
        window.location.replace(parentDestination(ui, '/parent'));
        return;
      }
      ui.account = data.mode === 'account';
      if (!data.student) {
        ui.data = null;
        ui.filter = {};
        return;
      }
      if(pending.studentId&&data.student.id!==pending.studentId)throw new Error('孩子信息已变化，请重新选择。');
      if ((pending.date && data.daily?.date !== pending.date) ||
          (pending.week && Number(data.weekly?.week)!==Number(pending.week))) {
        throw new Error('返回的报告与所选时间不一致，请重新读取。');
      }
      if (ui.data?.student?.id!==data.student.id || ui.data?.today!==data.today ||
          ui.data?.startDate!==data.startDate || ui.data?.mode!==data.mode) ui.days.clear();
      ui.data = data;
      ui.bindOpen = false;
      if (data.mode === 'bound') rememberBinding(true);
      ui.date = data.daily?.date || data.today;
      ui.week = data.weekly?.week ?? data.currentWeek ?? 1;
      ui.filter = { date:ui.date, week:ui.week, studentId:ui.account ? data.student.id : undefined };
      rememberDay(ui,data.daily);
      if(data.coordinated)for(const item of list(data.weekly?.days))rememberDay(ui,item);
      if (data.mode==='account') ui.options.onChooseStudent?.(data.student?.id);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status===401 || error.status===403 || (error.status===404 && !pending.studentId)) {
        ui.data = null;
        ui.days.clear();
        ui.filter = {};
        ui.account = false;
        if (!ui.options.signedIn && bindingWasRemembered()) {
          rememberBinding(false);
          ui.bindError = '绑定已失效，请输入当前家庭绑定码或打开新的家长链接。';
        }
      } else {
        ui.lastAttempt = pending;
        ui.error = error.message;
      }
    } finally {
      if (!controller.signal.aborted) {
        ui.waiting = false;
        draw(ui);
        if (ui.focusAfterLoad) {
          const target=ui.host.querySelector(ui.error?'[data-study-action="retry"]':ui.focusAfterLoad);
          (target && !target.disabled ? target : ui.host.querySelector('.report-period :is(input,select)'))?.focus({preventScroll:true});
          ui.focusAfterLoad='';
        }
      }
    }
  }

  function write(path, data = {}) {
    return request(path, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) });
  }

  function parentDestination(ui, path) {
    const query = new URLSearchParams();
    if (path !== '/parent') query.set('role', 'parent');
    if (validCode.test(ui.bindingCode || '')) query.set('code', ui.bindingCode);
    if (ui.data?.student?.id) {
      query.set('sign','weekly');
      query.set('studentId',ui.data.student.id);
      const start=iso(ui.data.weekly?.startDate);
      if(start) query.set('periodStart',start);
    }
    if (new URLSearchParams(window.location.search).get('redeem') === '1') query.set('redeem', '1');
    return path + (query.size ? '?' + query : '');
  }

  async function useBindingLink(ui, code) {
    if (!validCode.test(code)) {
      ui.bindError = '此家长链接无效，请输入六位家庭绑定码。';
      draw(ui);
      return;
    }
    ui.bindingCode = code;
    ui.waiting = true;
    draw(ui);
    try {
      await write('art-bind', { code });
    } catch (error) {
      if (ui.options.compact && error.code === 'parent_binding_account_present') {
        window.location.replace(parentDestination(ui, '/parent'));
        return;
      }
      ui.waiting = false;
      ui.bindError = error.status === 401 ? '此家长链接已失效，请输入当前家庭绑定码。' : error.message;
      draw(ui);
      return;
    }
    await load(ui);
  }

  async function bind(ui, form) {
    const code = new FormData(form).get('code')?.trim().toUpperCase();
    if (!validCode.test(code || '')) return;
    const submit = form.querySelector('button[type="submit"]');
    const feedback = form.querySelector('[data-study-bind-feedback]');
    if (submit.disabled) return;
    submit.disabled = true;
    ui.bindError = '';
    feedback.textContent = '';
    try {
      ui.bindingCode = code;
      await write('art-bind', { code });
      ui.bindOpen = false;
      await load(ui);
      if (ui.options.compact) ui.host.querySelector('[role="tab"][aria-selected="true"]')?.focus();
    } catch (error) {
      if (ui.options.compact && error.code === 'parent_binding_account_present') {
        window.location.replace(parentDestination(ui, '/parent'));
        return;
      }
      feedback.textContent = error.message;
      submit.disabled = false;
    }
  }

  async function unbind(ui, button) {
    if (button.disabled || !await window.MrxuDialogs.ask({
      title: '切换绑定？', detail: '本机将退出当前孩子的报告。学习记录保留，重新查看需要家庭绑定码或有效的家长链接。',
      accept: '切换绑定', destructive: true
    }) || !button.isConnected) return;
    button.disabled = true;
    try {
      await write('art-unbind');
      cancelDetails(ui);
      ui.days.clear();
      ui.bindingCode = '';
      rememberBinding(false);
      ui.data = null;
      ui.filter = {};
      ui.error = '';
      ui.bindError = '';
      ui.tab = 'daily';
      draw(ui);
    } catch (error) {
      ui.error = error.message;
      draw(ui);
    }
  }

  function summaryText({ tab, data }) {
    const alias = data.student?.alias || '学员';
    if (tab==='weekly') {
      const week = data.weekly || {};
      const exam = week.exam;
      const results = list(exam?.subjects).map(item => `${nameOf(item)} ${num(item.score)} / ${num(item.max)}${number(item.delta) ? `（较上周 ${delta(item.delta)}）` : ''}`);
      return [`${alias} · 第 ${week.week || data.currentWeek} 周考情周报`, range(week.startDate,week.endDate),
        ...(exam ? [`周考出分 ${num(exam.completed || 0)} / ${num(exam.total ?? results.length)} 科`, ...results,
          `累计得分 ${num(exam.score)} / ${num(exam.max)}`] : []),
        `出勤过关 ${week.daysPlanned?num(week.daysCompleted)+' / '+num(week.daysPlanned)+' 天':'暂无排期'} · 新增绿灯 ${num(week.newGreen)} 个 · 攻克错题 ${num(week.wrongCorrected)} 题`,
        ...(list(week.weak).length ? ['下周关注：' + week.weak.slice(0,3).map(node => `${nameOf(node)} ${node.title}`).join('、')] : [])].join('\n');
    }
    const day = data.daily || {};
    const tasks = list(day.subjects).flatMap(row => [['知识卡',row.recitation],['基础题',row.foundation],['古诗文',row.classic]].filter(([,item]) => item)
      .map(([course,item]) => `${nameOf(row)} ${course} ${num(item.completed)} / ${num(item.planned)}，${number(item.accuracy) ? `正确率 ${num(item.accuracy)}%` : '未评分'}${item.reviewed ? '，错题已订正' : item.wrong > 0 ? '，错题待订正' : ''}`));
    return [`${alias} · ${day.date || data.today} 每日执行日报`, day.planned ? `完成 ${num(day.completed)} / ${num(day.planned)} 项（${num(day.percent)}%）· 印章${day.sealed ? '已点亮' : '待点亮'}` : '当天暂无新任务', ...tasks].join('\n');
  }

  function feedback(ui, text) {
    const region = ui.host.querySelector('[data-study-status]');
    if (region) region.textContent = text;
  }

  async function copySummary(ui, button) {
    if (button.disabled) return;
    button.disabled = true;
    const text = summaryText(ui);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch { /* Try the selected-text clipboard fallback. */ }
    if (!copied) {
      const field = document.createElement('textarea');
      field.value = text;
      field.className = 'study-parent-sr';
      field.readOnly = true;
      ui.host.append(field);
      field.select();
      try { copied = Boolean(document.execCommand?.('copy')); } catch { /* Clipboard access is unavailable. */ }
      field.remove();
    }
    button.disabled = false;
    if (!button.isConnected) return;
    button.focus();
    feedback(ui, copied ? '摘要已复制。' : '暂时无法复制摘要。');
    if (copied) {
      button.innerHTML = icon('check') + '已复制';
      setTimeout(() => { if (button.isConnected) button.innerHTML = icon('copy') + '复制摘要'; },1300);
    }
  }

  function makePoster(ui) {
    const lines = summaryText(ui).split('\n');
    const meta = lines.shift();
    const title = ui.tab==='weekly' ? '每周考情周报' : '每日执行日报';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = 'system-ui, "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.font = `26px ${font}`;
    const blocks = lines.map(value => {
      const wrapped = [''];
      for (const letter of Array.from(value)) {
        const i = wrapped.length-1;
        if (wrapped[i] && ctx.measureText(wrapped[i] + letter).width > 696) wrapped.push(letter);
        else wrapped[i] += letter;
      }
      return wrapped;
    });
    canvas.width = 880;
    canvas.height = 330 + blocks.reduce((n, block) => n + block.length * 38 + 24, 0);
    const card = (x,y,w,h,r,fill) => { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=fill; ctx.fill(); };
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0,0,canvas.width,canvas.height);
    const gradient = ctx.createLinearGradient(36,40,840,245);
    gradient.addColorStop(0,'#143831'); gradient.addColorStop(1,'#216954');
    card(36,36,808,218,26,gradient);
    ctx.fillStyle='#b8e8d7'; ctx.font=`500 22px ${font}`; ctx.fillText('学情报告',76,88);
    ctx.fillStyle='#fff'; ctx.font=`700 62px ${font}`; ctx.fillText(title,76,162);
    ctx.fillStyle='#deeee8'; ctx.font=`500 24px ${font}`; ctx.fillText(meta,76,213,720);
    let y=278;
    for (const block of blocks) {
      const height=block.length*38+14;
      card(36,y,808,height,16,'#fff');
      ctx.fillStyle='#23785e'; ctx.beginPath(); ctx.arc(68,y+27,4,0,2*Math.PI); ctx.fill();
      ctx.fillStyle='#1c3032'; ctx.font=`26px ${font}`;
      block.forEach((line,i)=>ctx.fillText(line,88,y+34+i*38));
      y+=height+10;
    }
    return canvas;
  }

  async function openPoster(ui, opener) {
    if (opener.disabled) return;
    opener.disabled=true;
    try {
      const blob = await new Promise(resolve=>makePoster(ui).toBlob(resolve,'image/png'));
      if (!blob || !opener.isConnected) return;
      const file=URL.createObjectURL(blob);
      const popup=document.createElement('dialog');
      popup.className='study-parent-poster';
      popup.setAttribute('aria-label','战报卡片预览');
      const title=ui.tab==='weekly' ? '考情周报' : '执行日报';
      popup.innerHTML=`<header><h2>战报卡片</h2><button class="study-parent-square" type="button" data-close-poster aria-label="关闭预览">${icon('close')}</button></header><img alt="${title}战报卡片" src="${file}"><footer><p>手机可长按图片保存或分享。</p><a class="study-parent-button primary" href="${file}" download="${title}.png">保存图片</a></footer>`;
      popup.querySelector('[data-close-poster]').onclick=()=>popup.close();
      popup.addEventListener('close',()=>{
        URL.revokeObjectURL(file);
        popup.remove();
        if (opener.isConnected) opener.focus();
      },{ once:true });
      document.body.append(popup);
      popup.showModal();
    } catch {
      feedback(ui,'暂时无法生成战报卡片。');
    } finally {
      opener.disabled=false;
    }
  }

  function selectTab(ui, tab) {
    if (ui.waiting) return;
    if (tab!==ui.tab) cancelDetails(ui);
    ui.tab=tab;
    if (ui.options.compact) updateCompactTab(ui);
    else draw(ui);
    ui.host.querySelector(`[data-study-action="${tab}"]`)?.focus();
  }

  function click(ui, event) {
    const dateInput=event.target.closest('[data-study-date]');
    if (dateInput?.showPicker && !dateInput.disabled) {
      try { dateInput.showPicker(); } catch (_) { /* The platform also supports direct date entry. */ }
      return;
    }
    const button=event.target.closest('[data-study-action]');
    const action=button?.dataset.studyAction;
    if (!action || button.disabled) return;
    if (action==='daily' || action==='weekly') selectTab(ui,action);
    else if (action==='copy') void copySummary(ui,button);
    else if (action==='image') void openPoster(ui,button);
    else if(action==='growth'&&!ui.waiting)ui.options.onClassic?.(ui.data?.student?.id,'',true);
    else if (action==='classic' && !ui.waiting) ui.options.onClassic?.(ui.data?.student?.id,ui.tab==='weekly'?iso(ui.data?.weekly?.startDate):'');
    else if (action==='bind-account') ui.options.onBind?.();
    else if (action==='add-pupil') { cancelDetails(ui); ui.bindOpen = true; draw(ui); ui.host.querySelector('[name="code"]')?.focus(); }
    else if (action==='cancel-binding') { ui.bindOpen = false; draw(ui); ui.host.querySelector('[data-study-action="add-pupil"]')?.focus(); }
    else if (action==='logout') void signOut(ui, button);
    else if (action==='print') window.print();
    else if (action==='unbind') void unbind(ui,button);
    else if (action==='retry') void load(ui,ui.lastAttempt);
    else if (action==='retry-days') void readWeekDays(ui);
    else if (action==='open-day') {
      const day=button.dataset.date;
      if (!allowedDay(ui.data,day) || ui.waiting) return;
      ui.tab='daily';
      ui.focusAfterLoad='[data-study-action="daily"]';
      void load(ui,{date:day});
    }
    else if (action==='today' || action==='this-week') {
      changePeriod(ui,action==='today' ? ui.data.today : currentWeek(ui.data));
    }
    else if (action==='previous' || action==='next') {
      const shift=action==='next' ? 1 : -1;
      changePeriod(ui,ui.tab==='daily' ? moveDate(ui.date,shift) : Number(ui.week)+shift,action);
    }
  }

  function unmount(host) {
    const view=views.get(host);
    if (!view) return;
    cancelDetails(view);
    view.controller?.abort();
    view.lifecycle.abort();
    views.delete(host);
  }

  function mount(host, options={}) {
    if (!host) return;
    const previous=views.get(host);
    if (previous) {
      previous.options=options;
      return;
    }
    const lifecycle=new AbortController();
    const { linkCode, ...viewOptions } = options;
    const ui={ host, options:viewOptions, lifecycle, tab:options.week?'weekly':'daily', data:null, waiting:false,
      account: Boolean(options.signedIn), days:new Map(), filter:{ studentId:options.studentId,week:options.week } };
    views.set(host,ui);
    const signals={ signal:lifecycle.signal };
    host.addEventListener('click',event=>click(ui,event),signals);
    host.addEventListener('submit',event=>{
      if (!event.target.matches('[data-study-bind]')) return;
      event.preventDefault();
      void bind(ui,event.target);
    },signals);
    host.addEventListener('change',event=>{
      const target=event.target;
      if (target.matches('[data-study-date]')) {
        if (!changePeriod(ui,target.value)) target.value=ui.date;
      }
      if (target.matches('[data-study-week]')) {
        if (!changePeriod(ui,Number(target.value))) target.value=String(ui.week);
      }
      if (target.matches('[data-study-pupil]')) {
        ui.date=null;ui.week=null;
        void load(ui,{studentId:target.value});
      }
    },signals);
    host.addEventListener('keydown',event=>{
      if (!event.target.matches('[role="tab"]') || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      selectTab(ui,event.key==='Home' ? 'daily' : event.key==='End' ? 'weekly' : ui.tab==='daily' ? 'weekly' : 'daily');
    },signals);
    if (!options.signedIn && linkCode !== undefined) void useBindingLink(ui, linkCode);
    else void load(ui);
  }

  function refresh(host, studentId) {
    const ui=views.get(host);
    if (ui) { ui.days.clear(); void load(ui,{ studentId }); }
  }

  function binding(ui) {
    const { options } = ui;
    return `${header(null, options)}<section class="study-parent-bind study-parent-card" aria-labelledby="study-parent-bind-title">
      <span class="study-parent-bind-symbol" aria-hidden="true">${icon('lock')}</span><h1 id="study-parent-bind-title">查看孩子的学习记录</h1>
      <p>输入孩子的家庭绑定码，即可查看每日任务和每周考试。</p>
      ${options.signedIn && options.onBind ? '<button type="button" class="study-parent-button primary" data-study-action="bind-account">绑定孩子</button>' : `<form data-study-bind>
        <label for="study-parent-code">六位家庭绑定码</label><input id="study-parent-code" name="code" type="text" maxlength="6" minlength="6" pattern="[A-Za-z0-9]{6}" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" required placeholder="ABC123">
        <button type="submit" class="study-parent-button primary">查看报告</button><p class="study-parent-bind-feedback" role="alert" data-study-bind-feedback>${esc(ui.bindError)}</p>
      </form><p class="study-parent-muted study-parent-bind-note">绑定后，本浏览器会记住孩子的报告入口。</p>`}
    </section>`;
  }

  const currentWeek = data => Math.min(30, Math.max(1, Number(data.currentWeek || data.weekly?.week) || 1));
  const reportToday = data => iso(data.today) || todayText();
  const firstDay = data => iso(data.startDate) && data.startDate <= reportToday(data) ? data.startDate : '';
  const allowedDay = (data,date) => !!iso(date) && date <= reportToday(data) && (!firstDay(data) || date >= firstDay(data));

  function changePeriod(ui,value,action) {
    if (!ui.data || ui.waiting) return false;
    const weekly=ui.tab==='weekly';
    if (weekly ? !Number.isInteger(value) || value<1 || value>currentWeek(ui.data) || value===ui.week
      : !allowedDay(ui.data,value) || value===ui.date) return false;
    ui.focusAfterLoad=action ? `[data-study-action="${action}"]` : weekly ? '[data-study-week]' : '[data-study-date]';
    void load(ui,weekly ? { week:value } : { date:value });
    return true;
  }

  function periodBar(ui,weekly) {
    const {data,waiting}=ui;
    const today=reportToday(data);
    const first=firstDay(data);
    const date=iso(ui.date)||today;
    const week=Number(ui.week)||1;
    const last=currentWeek(data);
    const back=weekly?'上一周':'前一天';
    const forward=weekly?'下一周':'后一天';
    const earliest=weekly ? week<=1 : first && date<=first;
    const latest=weekly ? week>=last : date>=today;
    const options=weekly ? Array.from({length:last},(_,i)=>{
      const w=i+1;
      const start=iso(data.startDate) && moveDate(data.startDate,i*7);
      return `<option value="${w}"${w===week?' selected':''}>第 ${w} 周${start?' · '+range(start,moveDate(start,6)):''}</option>`;
    }).join(''):'';
    const control=weekly ? `<select aria-label="选择教学周" data-study-week${waiting?' disabled':''}>${options}</select>` :
      `<input type="date" aria-label="选择日报日期" data-study-date value="${date}" max="${today}"${first?' min="'+first+'"':''}${waiting?' disabled':''}>`;
    const label=weekly ? '第 '+num(week)+' 教学周' : (date.slice(0,4)===today.slice(0,4)?'':date.slice(0,4)+'年')+dayText(date);
    return `<div class="report-period" role="group" aria-label="${weekly?'切换教学周':'切换日报日期'}">
      <button type="button" data-study-action="previous"${waiting||earliest?' disabled':''}>${icon('left')}${back}</button>
      <label class="report-period-field"><span aria-hidden="true">${reportIcon(weekly?'calendar-days':'calendar-check',18)}${label}${reportIcon('chevron-down',16)}</span>${control}</label>
      <button type="button" data-study-action="next"${waiting||latest?' disabled':''}>${forward}${icon('right')}</button>
    </div>`;
  }

  // Match familyWindow().calendar. Scores keep their original teaching period.
  function calendarDays(data) {
    const first=iso(data.weekly?.startDate) || reportToday(data);
    const monday=moveDate(first,-((new Date(first+'T00:00:00Z').getUTCDay()+6)%7));
    return Array.from({length:7},(_,i)=>moveDate(monday,i));
  }

  function rememberDay(ui,day) {
    if (!day || !allowedDay(ui.data,day.date)) return;
    const planned=count(day.planned);
    const completed=Math.min(planned,count(day.completed));
    const percent=planned ? Math.min(100,Math.max(0,number(day.percent)?day.percent:Math.round(100*completed/planned))) : null;
    ui.days.set(day.date,{planned,completed,percent,rest:!!day.rest});
  }

  function dayState(data,date) {
    if (date>reportToday(data)) return '未到';
    if (iso(data.startDate) && date<data.startDate) return '未开课';
    if (!iso(data.weekly?.startDate) && !iso(data.startDate)) return '未排期';
    return '';
  }

  function dayRow(ui,date,index,failed=false) {
    const today=reportToday(ui.data);
    const day=ui.days.get(date);
    const unavailable=dayState(ui.data,date);
    const state=unavailable || (failed?'读取失败':!day?'读取中':day.planned?'':day.rest?'休息日':'无任务');
    const title='周'+'一二三四五六日'[index];
    const stamp=date.slice(5).replace('-','/');
    const dateLabel=`<span class="report-day-name"><b>${title}</b><time datetime="${date}">${stamp}</time>${date===today?'<small>今天</small>':''}</span>`;
    const progress=state ? `<span class="report-day-note">${state}</span>` :
      `<span class="report-day-rate"><i aria-hidden="true"><i style="width:${day.percent}%"></i></i><b>${num(day.percent)}%</b></span>`;
    const total=state?'—':`${num(day.completed)} / ${num(day.planned)}`;
    const cells=`${dateLabel}${progress}<span class="report-day-count">${total}</span>`;
    const readable=!unavailable && day && !failed;
    return readable ? `<button type="button" class="report-day-cells" data-study-action="open-day" data-date="${date}">
      ${cells}${icon('right')}<span class="study-parent-sr">查看当日日报</span></button>` :
      `<div class="report-day-cells is-muted">${cells}</div>`;
  }

  function weekDetails(ui) {
    const dates=calendarDays(ui.data);
    return `${weekDetail(ui.data)}${ui.data.coordinated?'<details class="study-parent-card"><summary>切换参考 · 自然周明细（周一至周日）</summary>':''}<section class="study-parent-card report-week-days" aria-labelledby="report-days-title">
      <header><h2 id="report-days-title">本周每日执行明细</h2><span>自然周 · ${range(dates[0],dates[6])}</span></header>
      <div class="report-day-cells report-day-labels" aria-hidden="true"><span>日期</span><span>完成率</span><span>达成数</span></div>
      <ol data-report-days aria-label="周一至周日执行明细">${dates.map((date,index)=>`<li data-report-date="${date}"${date===reportToday(ui.data)?' aria-current="date"':''}>${dayRow(ui,date,index)}</li>`).join('')}</ol>
      <div data-days-feedback role="status"></div>
    </section>${ui.data.coordinated?'</details>':''}`;
  }

  function cancelDetails(ui) {
    ui.detailController?.abort();
    ui.detailController=null;
  }

  async function readWeekDays(ui) {
    const {data}=ui;
    const days=ui.host.querySelector('[data-report-days]');
    if (!data || !days || ui.waiting || ui.tab!=='weekly' || ui.detailController) return;
    const controller=new AbortController();
    ui.detailController=controller;
    const dates=calendarDays(data);
    const queue=dates.filter(d=>!dayState(data,d) && !ui.days.has(d));
    const feedback=ui.host.querySelector('[data-days-feedback]');
    const active=()=>!controller.signal.aborted && days.isConnected && ui.data===data && ui.tab==='weekly';
    let failures=0;
    const paint=(date,failed)=> {
      const i=dates.indexOf(date);
      days.children[i].innerHTML=dayRow(ui,date,i,failed);
    };
    for(const date of queue) paint(date,false);
    days.setAttribute('aria-busy',String(queue.length>0));
    feedback.textContent='';
    // No prefetch on the daily tab. Read only missing past dates, two at a time.
    async function nextDay() {
      while (queue.length && active()) {
        const date=queue.shift();
        const params=new URLSearchParams({date,week:String(ui.week)});
        if (ui.account) params.set('studentId',data.student.id);
        try {
          const result=await request('art-report?'+params,{signal:controller.signal});
          if (!active()) return;
          if (result.student?.id!==data.student.id || result.mode!==data.mode ||
              result.daily?.date!==date || result.today!==data.today || result.startDate!==data.startDate) {
            throw new Error('报告范围已变化');
          }
          rememberDay(ui,result.daily);
          paint(date,false);
        } catch (error) {
          if (!active()) return;
          if (error.status===401 || error.status===403) {
            cancelDetails(ui);
            ui.days.clear();
            ui.data=null;
            ui.filter={};
            ui.error='当前查看权限已变化，请重新读取报告。';
            ui.lastAttempt={};
            draw(ui);
            return;
          }
          failures++;
          paint(date,true);
        }
      }
    }
    await Promise.all([nextDay(),nextDay()]);
    if (!active()) return;
    ui.detailController=null;
    days.setAttribute('aria-busy','false');
    if (failures) feedback.innerHTML=`有 ${failures} 天暂未读到记录。<button type="button" data-study-action="retry-days">重新读取</button>`;
  }

  function picker(ui) {
    const children=list(ui.data.students);
    const pupil=children.length>1 ? `<label class="study-parent-field pupil"><span>学员</span><select data-study-pupil>${children.map(item =>
      `<option value="${esc(item.id)}"${item.id===ui.data.student?.id?' selected':''}>${esc(item.alias)}</option>`).join('')}</select></label>` : '';
    return `<div class="study-parent-controls">${periodBar(ui,ui.tab==='weekly')}${pupil}</div>`;
  }

  function dailyRows(rows) {
    return rows.length ? `<div class="study-parent-subjects">${rows.map(row => {
      const skills = [[row.recitation,'知识卡背诵'],[row.classic,'古诗文过关'],[row.foundation,'高考基础题']].filter(([item]) => item);
      return `<article class="study-parent-subject study-parent-card"><h3>${esc(nameOf(row))}</h3>${skills.length ? skills.map(([item,title]) => {
        const review = item.reviewed ? '错题已订正' : item.wrong > 0 ? '错题待订正' : '';
        return `<div class="study-parent-task"><div class="study-parent-task-name"><strong>${title}</strong>${review ? `<small class="${item.reviewed ? 'reviewed' : ''}">${review}</small>` : ''}</div><div class="study-parent-task-measure" aria-label="已完成 ${num(item.completed)}，应完成 ${num(item.planned)}"><b>${num(item.completed)}</b><span>/ ${num(item.planned)}</span></div><div class="study-parent-task-state">${lamp(lightOf(item))}<small>${number(item.accuracy) ? `${num(item.accuracy)}% 正确` : '—'}</small></div></div>`;
      }).join('') : '<p class="study-parent-muted">当日无排期</p>'}</article>`;
    }).join('')}</div>` : '<p class="study-parent-card study-parent-empty">当日没有已排期的基础训练。</p>';
  }

  function dailyMarkup(data) {
    const day = data.daily || {};
    const planned = day.planned || 0;
    if(!planned&&!day.rest&&!day.completed&&!list(day.reviewed).length) return emptyActivity(data,false);
    const percent = number(day.percent) ? Math.min(100, Math.max(0, day.percent)) : 0;
    const stamp = day.sealed ? '已点亮' : day.rest ? '休息复盘日' : planned ? '待点亮' : '无排期';
    return `<div class="study-parent-panel" data-study-content>
      <section class="study-parent-overview study-parent-card" aria-label="今日总览"><div><p class="study-parent-kicker">${dayText(day.date || data.today)}${day.dayIndex ? ` · Day ${esc(day.dayIndex)}` : ''}</p><h1>每日执行日报</h1><p>${esc(data.student?.alias || '学员')}<span class="study-parent-dot">·</span>${planned ? `已完成 ${num(day.completed)} / ${num(planned)} 项` : '当日暂无新任务'}</p><span class="study-parent-stamp${day.sealed ? ' sealed' : ''}">${icon('check')}印章 ${stamp}</span></div>
      <div class="study-parent-ring" style="--ratio:${percent}%" aria-label="总完成度 ${planned ? num(percent) + '%' : '暂无计划'}"><b>${planned ? num(percent) + '%' : '—'}</b><small>总完成度</small></div></section>
      <div class="study-parent-section-heading"><h2>应执行任务与结果</h2><span>已完成 / 应完成</span></div>${data.coordinated?dayNote(day):''}${dailyRows(list(day.subjects))}</div>`;
  }

  function weeklyScores(exam) {
    if (!list(exam?.subjects).length) return '<p class="study-parent-card study-parent-empty">本周没有全科周考记录。</p>';
    return `<section class="study-parent-card study-parent-scores" aria-labelledby="study-parent-scores-title">
      <div class="study-parent-scores-title"><h2 id="study-parent-scores-title">本周全科周考</h2><span>${num(exam.completed || 0)} / ${num(exam.total ?? exam.subjects.length)} 科已出分</span></div>
      <div class="study-parent-score-grid"><div class="study-parent-score-labels"><span>科目</span><span>得分 / 满分</span><span>较上周</span><span>状态</span></div>
      ${exam.subjects.map(item => {
        const status = examStatuses[item.status] || (number(item.score) ? '已出分' : '待开考');
        const light = globalThis.MrxuAccuracy.accuracyLight(item.score, item.max);
        return `<div class="study-parent-score-row"><strong>${esc(nameOf(item))}</strong><span><b>${num(item.score)}</b><small> / ${num(item.max)}</small></span><span class="${item.delta > 0 ? 'rising' : item.delta < 0 ? 'falling' : ''}" title="${number(item.previousScore) ? `上周 ${num(item.previousScore)} 分` : '暂无可比成绩'}">${delta(item.delta)}</span>${lamp(light,status)}</div>`;
      }).join('')}</div></section>`;
  }

  function emptyActivity(data,weekly) {
    return `<div class="report-panel study-parent-panel" data-study-content><section class="study-parent-card" data-report-empty>
      <h1>${weekly?'每周考情周报':data.daily?.date===data.today?'今日执行日报':'历史执行日报'}</h1><h2>${esc(data.student?.alias||'孩子')} · ${weekly?'本周暂无排期':'当日暂无学习记录'}</h2>
      <p>教务排好首个学习日后会列出任务。孩子第一次交卷后，这里会显示完成情况；周考批改后显示成绩。</p></section></div>`;
  }

  function weeklyMarkup(ui) {
    const {data}=ui;
    const week = data.weekly || {};
    const exam = week.exam;
    if(!week.daysPlanned&&!week.daysCompleted&&!exam?.completed&&!week.newGreen&&!week.wrongCorrected)return emptyActivity(data,true)+weekDetails(ui);
    const weak = list(week.weak).slice(0,3);
    return `<div class="study-parent-panel" data-study-content>
      <section class="study-parent-overview study-parent-card" aria-label="本周概况"><div><p class="study-parent-kicker">第 ${esc(week.week || data.currentWeek || 1)} 教学周 · ${range(week.startDate,week.endDate)}</p><h1>每周考情周报</h1><p>${esc(data.student?.alias || '学员')}<span class="study-parent-dot">·</span>${exam ? `${num(exam.completed || 0)} / ${num(exam.total ?? list(exam.subjects).length)} 科已出分` : '本周学习记录'}</p></div>
      <div class="study-parent-total"><small>周考累计得分</small><b>${exam?.completed ? num(exam.score) : '—'}${exam?.max ? `<em> / ${num(exam.max)}</em>` : ''}</b><span class="${exam?.delta > 0 ? 'rising' : exam?.delta < 0 ? 'falling' : ''}">较上周 ${delta(exam?.delta)}</span></div></section>
      ${weekDetails(ui)}
      ${weeklyScores(exam)}
      <section aria-labelledby="study-parent-gains-title"><div class="study-parent-section-heading"><h2 id="study-parent-gains-title">本周学习与消灯</h2></div><div class="study-parent-metrics">
      <article class="study-parent-card"><span>出勤过关</span><b>${week.daysPlanned?`${num(week.daysCompleted)}<em> / ${num(week.daysPlanned)} 天</em>`:'暂无排期'}</b></article>
      <article class="study-parent-card"><span>新增绿灯考点</span><b>${num(week.newGreen)}<em> 个</em></b></article>
      <article class="study-parent-card"><span>已攻克错题</span><b>${num(week.wrongCorrected)}<em> 题</em></b></article></div></section>
      <section class="study-parent-card study-parent-focus"><div><span class="study-parent-focus-icon" aria-hidden="true">${icon('sprout')}</span><h2>下周重点关注</h2></div>${weak.length ? `<ul>${weak.map(node => `<li>${lamp('red',nameOf(node))}<strong>${esc(node.title)}</strong></li>`).join('')}</ul>` : '<p>暂无待关注的红灯考点。</p>'}</section></div>`;
  }

  const compactTabs = [
    ['daily', '日报', '今日执行日报', 'calendar-check'],
    ['weekly', '周报', '每周考情周报', 'chart-no-axes-column-increasing']
  ];
  const reportLights = { green:'已过关', yellow:'待巩固', red:'待消灯', gray:'未开始' };
  const reportIcon = (name, size = 24) => window.MrxuIcons?.icon(name, size) || '';
  const count = value => number(value) ? Math.max(0, value) : 0;

  function reportButton(action, label, name, disabled = false) {
    return `<button type="button" class="report-icon-button" data-study-action="${action}" title="${label}" aria-label="${label}"${disabled ? ' disabled' : ''}>${reportIcon(name, 22)}</button>`;
  }

  function compactHeader(ui) {
    const { data, account, waiting } = ui;
    const children = list(data?.students);
    return `<header class="report-masthead">
      <strong><span class="report-brand-icon">${reportIcon('book-open', 22)}</span>家长战报</strong>
      <div class="report-account">${data?.student && !waiting ? '<button class="report-print" type="button" data-study-action="print" aria-label="打印当前报告">打印</button>' : ''}${children.length > 1 ? `<select aria-label="查看学员" data-study-pupil${waiting ? ' disabled' : ''}>${children.map(child =>
        `<option value="${esc(child.id)}"${child.id === data.student?.id ? ' selected' : ''}>${esc(child.alias)}</option>`).join('')}</select>`
        : data?.student ? `<span class="report-pupil">${esc(data.student.alias || '学员')}</span>` : ''}
      ${account && data ? reportButton('add-pupil', '绑定孩子', 'plus', waiting) : ''}
      ${account ? reportButton('logout', '退出登录', 'log-out', waiting) :
        data?.mode === 'bound' ? reportButton('unbind', '切换绑定', 'log-out', waiting) : ''}</div>
    </header>`;
  }

  function compactBinding(ui) {
    return `<section class="study-parent-card report-binding" aria-labelledby="report-bind-title">
      <span class="report-step-icon is-green">${reportIcon('lock-keyhole', 28)}</span>
      <h1 id="report-bind-title">查看孩子的学习记录</h1>
      <form data-study-bind>
        <label for="report-bind-code">六位家庭绑定码</label>
        <input id="report-bind-code" type="text" name="code" maxlength="6" minlength="6" pattern="[A-Za-z0-9]{6}"
          autocapitalize="characters" autocomplete="off" spellcheck="false" required>
        <p data-study-bind-feedback role="alert">${esc(ui.bindError)}</p>
        <button type="submit" class="report-submit">${reportIcon('arrow-right')}${ui.account ? '绑定孩子' : '查看报告'}</button>
        ${ui.bindOpen && ui.data ? '<button type="button" class="report-plain" data-study-action="cancel-binding">取消</button>' :
          ui.account ? '' : `<a class="report-plain" href="${esc(parentDestination(ui, '/login'))}">账号登录</a><a class="report-plain" href="${esc(parentDestination(ui, '/register'))}">创建家长账号</a>`}
      </form>
    </section>`;
  }

  function compactLoading() {
    return `<div aria-busy="true"><div class="report-loading" aria-hidden="true">
      <div class="report-loading-tabs"></div><div class="report-loading-hero"></div>
      <div class="report-loading-steps"><i></i><i></i><i></i></div>
    </div><p class="study-parent-sr" role="status">正在读取家长战报</p></div>`;
  }

  function compactError(error) {
    return `<div class="study-parent-card report-error">
      <p role="alert">${esc(error)}</p><button type="button" class="report-plain" data-study-action="retry">重新读取</button>
    </div>`;
  }

  function drawCompact(ui) {
    const report = ui.waiting && !ui.data ? compactLoading() :
      ui.bindOpen || (!ui.data && !ui.error) ? compactBinding(ui) : ui.data ? `
      ${ui.account ? '' : `<a class="report-plain report-account-link" href="${esc(parentDestination(ui, '/login'))}">登录家长账号签字、兑换权益</a>`}
      ${ui.data.coordinated?progressMarkup(ui.data.roundOne):''}
      <div class="report-tabs" role="tablist" aria-label="战报类型">${compactTabs.map(([tab, label, title, name]) => `<button type="button"
        id="report-tab-${tab}" role="tab" aria-label="${title}" aria-controls="report-panel-${tab}"
        data-study-action="${tab}">${reportIcon(name, 28)}${label}</button>`).join('')}</div>
      ${ui.error ? compactError(ui.error) : ''}
      ${ui.waiting ? '<p class="study-parent-sr" role="status">正在读取所选报告</p>' : ''}
      ${compactTabs.map(([tab]) => `<section id="report-panel-${tab}" role="tabpanel" aria-labelledby="report-tab-${tab}" tabindex="0" hidden></section>`).join('')}`
      : compactError(ui.error);
    ui.host.innerHTML = `<section class="study-parent report-compact" data-study-parent-root aria-busy="${ui.waiting}">${compactHeader(ui)}${report}${fallbackFooter()}</section>`;
    updateCompactTab(ui);
  }

  function updateCompactTab(ui) {
    for (const [tab] of compactTabs) {
      const button = ui.host.querySelector('#report-tab-' + tab);
      const panel = ui.host.querySelector('#report-panel-' + tab);
      if (!button || !panel) continue;
      const selected = tab === ui.tab;
      button.disabled=ui.waiting;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-selected', String(selected));
      if (selected && !panel.firstElementChild) {
        panel.innerHTML = tab === 'daily' ? compactDaily(ui) : compactWeekly(ui);
      }
      panel.hidden = !selected;
    }
    if (ui.tab==='weekly' && ui.data && !ui.waiting && !ui.error) void readWeekDays(ui);
  }

  function taskTotal(rows, key) {
    const tasks = rows.map(row => row[key]).filter(item => count(item?.planned));
    const planned = tasks.reduce((total, task) => total + task.planned, 0);
    const completed = tasks.reduce((total, task) => total + Math.min(task.planned, count(task.completed)), 0);
    const total = tasks.reduce((sum, task) => sum + count(task.completed), 0);
    const correct = tasks.reduce((sum, task) => sum + Math.min(count(task.completed),
      number(task.correct) ? task.correct : Math.max(0, count(task.completed) - count(task.wrong))), 0);
    const light = globalThis.MrxuAccuracy.accuracyLight(correct, total);
    return { planned, completed, light };
  }

  function reportStep(name, label, light, value, measurement, fullMeasurement) {
    return `<li class="study-parent-card report-step">
      <span class="report-step-icon is-${light}">${reportIcon(name, 28)}</span>
      <div class="report-step-title"><h2>${label}</h2>${lamp(light, reportLights[light])}</div>
      <span class="study-parent-sr">${fullMeasurement}</span>
      <span class="report-step-count" aria-hidden="true"><b>${value}</b><span>${measurement}</span></span>
    </li>`;
  }

  function compactDaily(ui) {
    const {data}=ui;
    const day = data.daily || {};
    const isToday=!day.date || day.date===reportToday(data);
    const progress=day.planned ? Math.max(0,Math.min(100,number(day.percent)?day.percent:Math.round(100*count(day.completed)/day.planned))) : null;
    const empty=!day.planned&&!day.rest&&!day.completed&&!list(day.reviewed).length;
    const rows = list(day.subjects);
    const recitation = taskTotal(rows, 'recitation');
    const practice = taskTotal(rows, 'foundation');
    const corrections = rows.flatMap(row => [row.recitation, row.foundation]).filter(Boolean);
    const reviewed = list(day.reviewed);
    const remaining = corrections.reduce((total, item) => total + count(item.wrong), 0);
    const correctionsPresent = Boolean(remaining || reviewed.length || corrections.some(item => item.reviewed));
    const reviewedCount = reviewed.filter(item => item.complete).length;
    const reviewLight = globalThis.MrxuAccuracy.accuracyLight(reviewedCount, reviewed.length);
    const completed = task => task.planned ? '已完成 ' + num(task.completed) + ' 项，共 ' + num(task.planned) + ' 项' : '暂无任务';
    return `<div class="report-panel">
      <section class="report-hero study-parent-card" aria-label="${isToday?'今日':'当日'}进度">
        ${periodBar(ui,false)}
        <div class="report-overview">
          <div><h1>${isToday?'今日':'历史'}执行日报</h1>
          <p class="report-date">${day.planned?'已完成 '+num(day.completed)+' / '+num(day.planned)+' 项':day.rest?'休息复盘日':empty?'当日暂无学习记录':'当日无新增任务'}
          ${isToday?'':'<button type="button" class="report-back" data-study-action="today">回到今天</button>'}</p></div>
          <strong class="report-hero-number"><span class="study-parent-sr">总完成度 </span><span>${day.planned ? num(progress) + '%' : '—'}</span></strong>
        </div>
        ${day.planned?`<div class="report-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>`:''}
      </section>
      ${empty?'<p class="study-parent-card report-empty" data-report-empty>当日没有已排期的任务，可切换日期查看其他学习记录。</p>':`<ol class="report-steps" aria-label="${isToday?'今日':'当日'}三步">
        ${reportStep('book-open', '知识背诵', recitation.light, recitation.planned ? num(recitation.completed) : '—',
          recitation.planned ? '/ ' + num(recitation.planned) : '', completed(recitation))}
        ${reportStep('pencil', '基础训练', practice.light, practice.planned ? num(practice.completed) : '—',
          practice.planned ? '/ ' + num(practice.planned) : '', completed(practice))}
        ${reportStep('rotate-ccw', '错题反刍', reviewLight, correctionsPresent ? num(remaining) : '—',
          correctionsPresent ? '题待消' : '', correctionsPresent ? '当日任务待消 ' + num(remaining) + ' 题' : '暂无订正记录')}
      </ol>`}
      ${data.coordinated?dayNote(day)+dailyRows(rows):''}
    </div>`;
  }

  function compactScores(exam) {
    if (!list(exam?.subjects).length) return '<p class="study-parent-card report-empty">暂无周考成绩</p>';
    return `<section class="study-parent-card report-scores" aria-labelledby="report-scores-title">
      <h2 id="report-scores-title">周考成绩</h2>
      <table aria-labelledby="report-scores-title">
        <thead><tr><th scope="col">科目</th><th scope="col">得分</th><th scope="col">较上周</th><th scope="col">状态</th></tr></thead>
        <tbody>${exam.subjects.map(item => {
          const status = examStatuses[item.status] || (number(item.score) ? '已出分' : '待开考');
          const light = globalThis.MrxuAccuracy.accuracyLight(item.score, item.max);
          return `<tr><th scope="row">${esc(nameOf(item))}</th><td><strong>${num(item.score)}</strong> <span>/ ${num(item.max)}</span></td>
            <td class="${item.delta > 0 ? 'rising' : item.delta < 0 ? 'falling' : ''}">${delta(item.delta)}</td><td>${lamp(light, status)}</td></tr>`;
        }).join('')}</tbody>
      </table>
    </section>`;
  }

  function compactWeekly(ui) {
    const {data}=ui;
    const week = data.weekly || {};
    const { exam } = week;
    const empty=!week.daysPlanned&&!week.daysCompleted&&!exam?.completed&&!week.newGreen&&!week.wrongCorrected;
    const complete = exam?.completed && exam.completed === exam.total;
    const possible = complete ? exam.max : list(exam?.subjects)
      .filter(subject => number(subject.score)).reduce((sum, subject) => sum + count(subject.max), 0);
    return `<div class="report-panel">
      <section class="report-hero study-parent-card" aria-label="本周进度">
        ${periodBar(ui,true)}
        <div class="report-overview">
          <div><h1>每周考情周报</h1><p class="report-date">${week.startDate && week.endDate ? range(week.startDate,week.endDate) : '本周暂无排期'}
          ${ui.week<currentWeek(data)?'<button type="button" class="report-back" data-study-action="this-week">回到本周</button>':''}</p></div>
          <div class="report-score-total"><span class="study-parent-sr">${complete ? '周考总分' : '已出分科目合计'} </span>
            ${number(exam?.score)?`<strong class="report-hero-number">${num(exam.score)}</strong>${possible ? `<span> / ${num(possible)}</span>` : ''}`:'<span class="report-no-score">尚未出分</span>'}</div>
        </div>
      </section>
      ${weekDetails(ui)}
      ${empty?'<p class="study-parent-card report-empty" data-report-empty>本周暂无排期或周考成绩。</p>':compactScores(exam)}
      <section class="study-parent-card report-weekly-lights" aria-labelledby="report-lights-title">
        <h2 id="report-lights-title">消灯变化</h2>
        <dl><div class="is-green"><dt>新增绿灯</dt><dd>${number(week.newGreen) && week.newGreen > 0 ? '+' : ''}${num(week.newGreen)}</dd></div>
          <div class="is-yellow"><dt>攻克错题</dt><dd>${num(week.wrongCorrected)}</dd></div></dl>
      </section>
    </div>`;
  }

  async function signOut(ui, button) {
    button.disabled = true;
    try {
      await write('/api/auth/logout');
      if (window.MingshiOfflineRecitation) window.MingshiOfflineRecitation.forget();
      window.location.assign('/login');
    } catch (error) {
      ui.error = error.message;
      ui.bindOpen = false;
      draw(ui);
    }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.ParentStudyReport = { mount, unmount, refresh, progressMarkup };
})();

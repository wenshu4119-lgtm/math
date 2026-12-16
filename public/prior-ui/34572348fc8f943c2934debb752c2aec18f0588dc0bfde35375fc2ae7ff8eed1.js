/* frontend/modules/module-teacher-portal.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value ?? '');
  const subjects = {cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  const colours = { gray:'灰灯',red:'薄弱',yellow:'待巩固',green:'过关' };
  const base = '/api/teacher/';
  const actionIcons = {
    'day-slots':'clock',group:'clipboard-list',reteach:'book-open',variant:'book-open',preparation:'library-big',
    worksheet:'file-down', dispatch:'send', release:'clock', 'today-send':'send',
    refresh: 'refresh-cw', lesson: 'folder-open', burst: 'file-down', close: 'x', word: 'file-down',
    complete: 'check', 'art-kickoff': 'file-down', 'today-word': 'file-down', 'today-grade': 'file-pen-line',
    'today-hotspots': 'circle-help', 'follow-up': 'users', 'art-teaching': 'graduation-cap', 'art-mock': 'clipboard-list'
  };
  const prominent = new Set(['follow-up','art-teaching','art-mock','preparation','group','day-slots','today-word','today-grade','today-send','today-hotspots','worksheet','dispatch','release','word','variant','reteach']);
  const skeleton = (label, rows) => window.MrxuStaffConsole?.skeleton(label, rows) || `<p role="status">${label}</p>`;
  let current;

  function request(path, body) {
    return api().requestJson(base + path, body ? { method:'POST', body } : {});
  }

  const studentPath = studentId => 'student?' + new URLSearchParams({ studentId });

  // A roster can outlive its account cookie in another tab. Only ask for private
  // student details when the teacher explicitly selects a learner or lesson.
  function fetchStudent(view, studentId) {
    if (!isCurrent(view)) return Promise.resolve(null);
    return request(studentPath(studentId));
  }

  function tool(name, action, attributes = '') {
    return `<button type="button" class="v2-btn v2-btn-sm" data-teacher-action="${action}" data-staff-icon="${actionIcons[action]}"
      ${prominent.has(action) ? '' : 'data-staff-tool'} ${action === 'complete' ? 'data-staff-tone="success"' : ''} ${attributes}>${name}</button>`;
  }

  function card(title, body) {
    return '<section class="v2-card teacher-card"><h2>' + title + '</h2>' + body + '</section>';
  }

  function invoke(view, action, handler) {
    view.root.querySelectorAll('[data-teacher-action="' + action + '"]').forEach(button => {
      button.addEventListener('click', () => handler(button));
    });
  }

  function message(view, text) {
    const output = view.root.querySelector('[data-teacher-message]');
    if (output) output.textContent = text;
  }

  function isCurrent(view) {
    const session = api().getSessionAuth();
    return current === view && view.root.isConnected && session?.role === 'teacher'
      && (view.root.dataset?.activeModule ?? 'teacher') === 'teacher'
      && (session.accountId || session.studentId) === view.owner;
  }

  function gradePreview(earned) {
    const light = globalThis.MrxuAccuracy.accuracyLight(earned, 200);
    return `${earned / 2}% · ${{ green:'绿灯', yellow:'黄灯', red:'红灯', gray:'灰灯' }[light]}`;
  }

  function renderDemo(root) {
    current = null;
    root.innerHTML = '<div class="teacher-portal" data-teacher-demo><header><h1>授课老师 · 全流程演示</h1>'
      + '<p>演示数据仅用于体验页面动线。</p></header><div class="teacher-grid">'
      + card('我的名下学员', '<p>演示学员 · 高中全脱产</p><p>数学 · 二次函数与图像</p>')
      + '<div class="teacher-stack">'
      + card('我的排课表', '<p>第 3 节 · 120 分钟 · 数学</p><details><summary>预览演示讲义</summary><p>函数零点与图像交点。先复习图像读法，再完成两道当堂验收。</p></details>')
      + card('四色灯盘与卡壳待办', '<p><span class="teacher-status gray">灰灯 8</span> <span class="teacher-status red">薄弱 2</span> <span class="teacher-status yellow">待巩固 4</span> <span class="teacher-status green">过关 12</span></p><p>待讲解 · 函数零点与图像交点</p>')
      + card('本节课堂验收', '<form class="teacher-verify" data-teacher-demo-grade><p>练习录入两道验收题的分数。</p>'
        + '<label>第 1 题 <input class="v2-input" name="first" type="number" min="0" max="100" value="95" required></label> '
        + '<label>第 2 题 <input class="v2-input" name="second" type="number" min="0" max="100" value="85" required></label> '
        + '<button class="v2-btn v2-btn-primary">模拟提交验收</button><p role="status" data-teacher-demo-outcome></p></form>')
      + '</div></div></div>';
    const form = root.querySelector?.('[data-teacher-demo-grade]');
    if (form) form.onsubmit = event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const earned = form.elements.first.valueAsNumber + form.elements.second.valueAsNumber;
      form.querySelector('[data-teacher-demo-outcome]').textContent = '演示结果 ' + gradePreview(earned);
    };
  }

  function lessonRows(lessons = []) {
    if (!lessons.length) return '<p>当前没有已保存的课次。</p>';
    return '<ul class="teacher-list">' + lessons.map(lesson => '<li><div><strong>' + esc(lesson.date) + (lesson.startTime ? ' ' + esc(lesson.startTime) + '–' + esc(lesson.endTime) : '') + ' · '
      + esc(subjects[lesson.subjectKey] || lesson.subjectKey) + ' · 第 ' + esc(lesson.lessonNumber) + ' 节</strong><span>'
      + esc(lesson.studentAlias || '') + ' · ' + esc(lesson.lessonId) + (lesson.topics?.length ? '｜' + esc(lesson.topics.slice(0,3).join('、')) : '') + '</span></div>'
      + '<div class="teacher-actions"><span class="teacher-status ' + (lesson.status === 'done' ? 'green">已授课' : 'gray">待授课') + '</span>'
      + tool('打开课次','lesson','data-student="' + esc(lesson.studentId) + '" data-lesson="' + esc(lesson.lessonId) + '"') + '</div></li>').join('') + '</ul>';
  }

  function rosterMarkup(view) {
    const list = view.roster?.students || [];
    if (!list.length) return view.loading ? skeleton('正在读取学员名单', 1) : '<p>暂无分配学员。</p>';
    return '<label class="teacher-picker">当前学员<select class="v2-select" data-teacher-student><option value="">查看总排课表</option>'
      + list.map(row => '<option value="' + esc(row.studentId) + '"' + (row.studentId === view.selected ? ' selected' : '') + '>'
        + esc(row.studentAlias || '学员') + ' · ' + esc(row.categoryLabel) + '</option>').join('') + '</select></label>';
  }

  function lightMarkup(view, detail) {
    return detail.subjects.map(subject => {
      const count = Object.values(subject.counts).reduce((sum, value) => sum + Number(value || 0), 0);
      const redRows = subject.redNodes || [];
      const open = subject.key === view.openSubject;
      const burstOptions = detail.student.sceneMode === 'weekend_burst' ? (subject.burstOptions || []).filter(node => !redRows.some(red => red.nodeId === node.nodeId)) : [];
      return '<details class="teacher-subject" data-teacher-subject="' + esc(subject.key) + '"' + (open ? ' open' : '') + '><summary><strong>'
        + esc(subjects[subject.key] || subject.label || subject.key) + '</strong><span class="teacher-status-row">'
        + Object.entries(colours).map(([color, label]) => '<span class="teacher-status '+color+'">' + label + ' ' + Number(subject.counts[color] || 0) + '</span>').join('')
        + (subject.deferred ? '<small>战略暂缓 ' + Number(subject.deferred) + '</small>' : '')
        + '</span></summary><div class="teacher-lightbar" aria-hidden="true">'
        + Object.keys(colours).map(color => '<span class="' + color + '" style="inline-size:' + (count ? (Number(subject.counts[color]) || 0) / count * 100 : 0) + '%"></span>').join('')
        + '</div>' + (redRows.length ? '<ul class="teacher-list teacher-reds">' + redRows.map(node => '<li><div><strong>' + esc(node.title) + '</strong><span>' + esc(node.chapterTitle) + '</span></div>'
          + tool('原题与复测','variant','data-node="'+esc(node.nodeId)+'" data-student="'+esc(view.selected)+'"')
          + (detail.student.sceneMode === 'weekend_burst' ? tool('下载爆破讲义','burst','data-subject="' + esc(subject.key) + '" data-node="' + esc(node.nodeId) + '"') : '') + '</li>').join('') + '</ul>'
          : '<p>本科学员暂无薄弱红灯。</p>')
        + (burstOptions.length ? '<details><summary>其他可导出的爆破考点</summary><ul class="teacher-list">'
          + burstOptions.map(node => '<li><div><strong>' + esc(node.title) + '</strong><span>' + esc(node.chapterTitle) + '</span></div>'
            + tool('下载爆破讲义','burst','data-subject="' + esc(subject.key) + '" data-node="' + esc(node.nodeId) + '"') + '</li>').join('')
          + '</ul></details>' : '') + '</details>';
    }).join('');
  }

  function requestMarkup(detail) {
    return detail.requests.length ? '<ul class="teacher-list">' + detail.requests.map(row => '<li><div><strong>' + esc(row.subjectLabel) + ' · '
      + esc(row.nodeTitle) + '</strong><span>' + esc(row.chapterTitle) + '</span>'
      + (row.reasonTags?.length ? '<small>' + esc(row.reasonTags.join('、')) + '</small>' : '')
      + (row.noteText ? '<p>' + esc(row.noteText) + '</p>' : '') + '</div><span class="teacher-status red">'
      + (row.status === 'second_review' ? '待复讲' : '待讲解') + '</span></li>').join('') + '</ul>' : '<p>暂无需要老师处理的待办。</p>';
  }


  const closureTitle = '批量结课消灯';
  const closureLights = { red: '未掌握', yellow: '课上已懂待练', green: '课堂验收通过' };
  const quickComments = ['核心模型已通，需强化独立演算', '能独立写出关键步骤，下次复查计算', '基础思路已理解，明天练习同类题'];

  function closureMarkup(panel) {
    if (!panel) return '';
    const lessonLabel = `${panel.date} · ${subjects[panel.subjectKey] || panel.subjectKey} · 第 ${panel.lessonNumber} 节`;
    const heading = `<div><h3>${closureTitle}</h3><p>${esc(lessonLabel)}</p></div>`;
    if (panel.saved) return `<section class="teacher-close-lights">${heading}
      <p role="status">已结课并同步家长</p><p>${esc(panel.comment)}</p><ul class="teacher-list">${panel.nodes.map(node =>
        `<li><strong>${esc(node.nodeTitle)}</strong><span class="teacher-status ${node.nextLight}">${closureLights[node.nextLight]}</span></li>`).join('')}</ul></section>`;
    return `<form class="teacher-close-lights" data-teacher-close-lights>${heading}<ul class="teacher-list">${panel.nodes.map(node =>
      `<li><strong>${esc(node.nodeTitle)}</strong><button type="button" class="teacher-status ${node.nextLight}"
        data-close-node="${esc(node.nodeId)}" data-light="${node.nextLight}" aria-label="${esc(node.nodeTitle)} · ${closureLights[node.nextLight]}">${closureLights[node.nextLight]}</button></li>`).join('')}</ul>
      <label>课后学情简评 <input class="v2-input" name="comment" minlength="1" maxlength="240" placeholder="写一句家长能看懂的课后小结" required></label>
      <div class="teacher-actions">${quickComments.map((comment, index) =>
        `<button class="v2-btn v2-btn-sm" type="button" data-quick-comment="${index}">${esc(comment)}</button>`).join('')}</div>
      <p class="booking-note">${esc(panel.usage?.message || '请先打开本课，核对预约信息。')}</p>
      <button type="submit" class="v2-btn v2-btn-primary" data-staff-icon="check" ${panel.usage?.eligible || panel.usage?.done ? '' : 'disabled'}>确认结课并同步家长</button>
      <p role="status"></p></form>`;
  }

  function bindClosure(view, panel) {
    const form = view.root.querySelector('[data-teacher-close-lights]');
    if (!form || !panel) return;
    const key=JSON.stringify(['lesson-comment',view.owner,panel.studentId,panel.lessonId]);
    const draft=()=>{try {sessionStorage.setItem(key,form.elements.comment.value);}catch{}};
    try {form.elements.comment.value=sessionStorage.getItem(key) || '';} catch {}
    form.elements.comment.addEventListener('input',draft);
    const states = Object.keys(closureLights);
    const nodes = [...form.querySelectorAll('[data-close-node]')];
    for (const button of nodes) button.addEventListener('click', () => {
      const before = button.dataset.light;
      const next = states[(states.indexOf(before) + 1) % states.length];
      button.classList.replace(before, next);
      button.dataset.light = next;
      button.textContent = closureLights[next];
      const node = panel.nodes.find(item => item.nodeId === button.dataset.closeNode);
      button.setAttribute('aria-label', `${node.nodeTitle} · ${closureLights[next]}`);
    });
    for (const button of form.querySelectorAll('[data-quick-comment]')) button.addEventListener('click', () => {
      form.elements.comment.value = quickComments[Number(button.dataset.quickComment)];
      draft();
      form.elements.comment.focus();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type=submit]');
      if (view.savingGrade || button.disabled || !form.reportValidity()) return;
      if (panel.usage?.eligible && !await window.MrxuDialogs.ask({title:'确认结课并同步家长？',accept:'结课并发送反馈',
        detail:panel.studentId+' · '+panel.usage.message+' '+form.elements.comment.value})) return;
      if (!form.isConnected || !isCurrent(view)) return;
      const sequence = view.sequence;
      const controls = [...form.querySelectorAll('button,input')];
      view.savingGrade = true;
      controls.forEach(control => { control.disabled = true; });
      try {
        const response = await request('lesson/close-lights', { studentId: panel.studentId, lessonId: panel.lessonId,
          sourceToken: panel.sourceToken,confirmUsage:true,bookingVersion:panel.usage?.version,comment: form.elements.comment.value,
          outcomes: nodes.map(item => ({ nodeId: item.dataset.closeNode, nextLight: item.dataset.light })) });
        if (!isCurrent(view) || sequence !== view.sequence) return;
        rememberGradeDrafts(view);
        try {sessionStorage.removeItem(key);}catch{}
        if (view.panel?.closeLights === panel) view.panel.closeLights = response.closeLights;
        if (view.detail?.closeLights === panel || view.detail?.closeLights?.lessonId === panel.lessonId) view.detail.closeLights = response.closeLights;
        await syncCompletedLesson(view, {
          lessonId: panel.lessonId, status: 'done', completedAt: view.panel?.lesson.completedAt || response.closeLights.recordedAt
        });
        if (!isCurrent(view) || sequence !== view.sequence) return;
        const lane = view.detail?.subjects.find(item => item.key === panel.subjectKey);
        for (const outcome of response.closeLights.nodes) {
          if (lane && outcome.nextLight !== 'red' && lane.redNodes.some(node => node.nodeId === outcome.nodeId)) {
            lane.redNodes = lane.redNodes.filter(node => node.nodeId !== outcome.nodeId);
            lane.counts.red--;
            lane.counts[outcome.nextLight]++;
          }
        }
        view.error = '已结课并同步家长。' + (response.closeLights.nodes.some(node => node.nextLight === 'yellow') ? '黄灯考点已安排次日巩固。' : '');
        draw(view);
      } catch (error) {
        form.querySelector('[role=status]').textContent = error.message || '提交失败，请重试。';
      } finally {
        view.savingGrade = false;
        controls.forEach(control => { control.disabled = false; });
      }
    });
  }

  function deliveryMarkup(panel,view) {
    const { handout, delivery } = panel;
    if (!delivery) return '';
    const opened = delivery.releaseAt && new Date(delivery.releaseAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
    return `<section class="teacher-delivery" data-delivery tabindex="-1" aria-label="学生讲义派发">
      <strong>学生练习版</strong>
      <p>仅含题目和演算区。下载教师版不会发送给学员。</p>
      <div class="teacher-actions">${tool('生成无答案学生版','worksheet')}
      <label><input type="checkbox" data-recipient ${delivery.sentAt ? 'disabled checked' : ''}> 收件人 ${esc(handout.displayName)}（${esc(view.selected)}）</label>
      ${tool(delivery.sentAt?'已派发':'确认派发','dispatch','disabled')}</div>
      ${delivery.count ? `<div class="teacher-actions"><label>开放验收答案（北京时间）
        <input class="v2-input" type="datetime-local" data-release-time ${!delivery.sentAt || opened ? 'disabled':''}></label>
        ${tool('定时开放验收答案','release','disabled')}</div>` : ''}
      <p role="status" data-delivery-status>${opened ? '开放时间为 '+esc(opened) : delivery.sentAt ?
        (delivery.count ? '已派发练习版。设置时间前，验收答案保持封存。' : '已派发。本课没有验收题。') : '请先生成并检查学生版，再核对收件人。'}</p>
    </section>`;
  }

  function bindDelivery(view,panel) {
    const root = view.root.querySelector('[data-delivery]');
    if (!root) return;
    const recipient = root.querySelector('[data-recipient]');
    const field = root.querySelector('[data-release-time]');
    const status = root.querySelector('[data-delivery-status]');
    const send = root.querySelector('[data-teacher-action="dispatch"]');
    const open = root.querySelector('[data-teacher-action="release"]');
    const payload = {studentId:view.selected,lessonId:view.lessonId};
    const fresh = () => isCurrent(view) && view.panel === panel && view.selected === payload.studentId && view.lessonId === payload.lessonId;
    const update = () => {
      const state = panel.delivery;
      send.disabled = !recipient.checked || state.sentAt || panel.generatedVersion !== state.version || !!panel.dispatching;
      if (field) field.disabled = !state.sentAt || !!state.releaseAt;
      if (open) open.disabled = field.disabled || !field.value || !!panel.dispatching;
    };
    recipient.onchange = update;
    if (field) field.oninput = update;
    invoke(view,'worksheet',async button => {
      const version = await download(view,button,'lesson/student-docx',payload,'课堂学生练习版.docx');
      if (!fresh() || !version) return;
      panel.generatedVersion = version;
      status.textContent = version !== panel.delivery.version ? '本课内容已变更，请重新打开课次。' :
        panel.delivery.sentAt ? '已下载，原派发安排不变。' : '请检查已下载的学生版，勾选收件人后即可派发。';
      update();
    });
    const submit = async action => {
      if (!fresh() || panel.dispatching || !recipient.checked) return;
      const releaseAt = action === 'release' ? field.value + ':00+08:00' : undefined;
      if (releaseAt && !(Date.parse(releaseAt)>Date.now())) {
        status.textContent = '请选择晚于当前时间的开放时刻。';
        return;
      }
      const name = panel.handout.displayName;
      if (!(await window.MrxuDialogs.ask({title:releaseAt?'定时开放验收答案？':'派发学生练习版？',
        detail:`收件人 ${name}（${payload.studentId}） · ${panel.handout.title}。` +
          (releaseAt ? '北京时间 ' + field.value.replace('T',' ') + ' 开放。' : '只发送无答案练习版。'),
        accept:releaseAt?'确认时间':'确认派发'})) || !fresh() || !recipient.checked) return;
      panel.dispatching = true;
      update();
      try {
        const result = await request('lesson/'+action,{...payload,recipientId:payload.studentId,version:panel.delivery.version,releaseAt});
        if (!fresh()) return;
        panel.delivery = result.delivery;
        recipient.disabled = true;
        send.textContent = '已派发';
        status.textContent = releaseAt ? '验收答案将在北京时间 ' + field.value.replace('T',' ') + ' 开放。' :
          '学生版已派发至 '+name+' 的档案柜。' + (field?'验收答案保持封存。':'');
        window.dispatchEvent?.(new Event('mrxu-workbench-update'));
      } catch (error) { status.textContent = error.message || '本次未收到派发回执，请刷新后核对。'; }
      finally { panel.dispatching = false; update(); }
    };
    send.onclick=()=>submit('dispatch');
    if (open) open.onclick=()=>submit('release');
    update();
  }

  function whenLesson(panel, view) {
    const { handout, lesson } = panel;
    const canGrade = unit => !unit.revisit && unit.acceptanceQuestions.length === 2
      && unit.acceptanceQuestions[0].qId !== unit.acceptanceQuestions[1].qId;
    return '<div class="teacher-actions">' + tool('返回排课表','close')
      + tool('下载教师版 .docx','word')
      + (panel.artKickoff ? tool('导出艺考首课讲义','art-kickoff') : '')
      + (lesson.status === 'done' ? '<span class="teacher-status green">已确认授课</span>' : panel.closeLights && !panel.closeLights.saved ? '' : tool('确认已授课','complete',panel.usage?.eligible?'':'disabled')) + '</div>'
      + '<p>' + esc(handout.date) + (lesson.startTime ? ' ' + esc(lesson.startTime) + '–' + esc(lesson.endTime) + ' · 讲义署名 ' + esc(lesson.signature || lesson.teacherName) : '') + ' · 120 分钟 · ' + esc(handout.displayName) + ' · 课次 ' + esc(view.lessonId) + '</p>' + deliveryMarkup(panel,view) + closureMarkup(panel.closeLights)
      + (handout.warmupQuestions?.length ? '<details><summary>课前 15 分钟 · 初中关联知识补充</summary><ol>' + handout.warmupQuestions.map(question =>
        '<li><p>' + esc(question.stem) + '</p><details><summary>答案与讲评</summary><p>' + esc(question.answer) + '</p><p>' + esc(question.analysis) + '</p></details></li>').join('') + '</ol></details>' : '')
      + '<div class="teacher-stack">' + handout.units.map(unit => {
        const eligible = canGrade(unit);
        const saved = view.outcomes?.[unit.nodeId];
        const draft = view.gradeDrafts?.[unit.nodeId];
        return '<details class="teacher-subject" ' + (saved || draft ? 'open' : '') + '><summary><strong>' + esc(unit.nodeTitle)
          + '</strong>' + (saved ? '<span class="teacher-status ' + saved.nextLight + '">已记录 ' + saved.accuracy + '% · ' + colours[saved.nextLight] + '</span>' : '') + '</summary>'
          + (unit.motherQuestions.length ? '<details><summary>查看课堂母题</summary>' + unit.motherQuestions.map(question =>
            '<p>' + esc(question.stem) + '</p>' + (window.MingshiV2NineDimensions?.render(question) || '<p>' + esc(question.analysis || '') + '</p>')).join('') + '</details>' : '')
          + (eligible ? '<form class="teacher-verify" data-teacher-grade="' + esc(unit.nodeId) + '">'
            + unit.acceptanceQuestions.map((question, index) => '<label><span>验收题 ' + (index+1) + '</span><small>' + esc(question.stem) + '</small>'
              + '<input class="v2-input" type="number" min="0" max="100" step="1" required data-question="' + esc(question.qId) + '" aria-label="验收题 ' + (index+1) + ' 得分" placeholder="0–100"'
              + ' value="' + esc(draft?.[question.qId] ?? saved?.questions?.find(item => item.qId === question.qId)?.score ?? '') + '"></label>'
              + '<details><summary>查看授课参考</summary><p>' + esc(question.answer) + '</p><p>' + esc(question.analysis) + '</p></details>').join('')
            + '<output data-grade-preview aria-live="polite"></output><small>两题按原始总分判灯。单题 90–99 分为部分得分达标，低于 90 分保留复习记录。</small>'
            + (lesson.status === 'done' ? '<label>更正原因<input class="v2-input" name="reason" maxlength="240" required></label>' : '')
            + '<button type="submit" class="v2-btn v2-btn-primary v2-btn-sm" data-staff-icon="check">'+(lesson.status==='done'?'更正留痕':'保存本考点验收')+'</button></form>'
            : '<p>' + (unit.revisit ? '本考点为复讲巩固。' : '本考点缺少两道已绑定验收题。') + '</p>') + '</details>';
      }).join('') + '</div>';
  }

  const lessonAttrs = lesson => `data-student="${esc(lesson.studentId)}" data-lesson="${esc(lesson.lessonId)}"`;
  const todayDate = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const todayLessons = (view, date = todayDate()) => (view.roster?.todayLessons || view.roster?.lessons || [])
    .filter(lesson => lesson.date === date && lesson.status === 'pending');

  const scheduleKey=owner=>'mrxu.teacher.window.v1.'+owner;
  function schedulePreference(owner){
    try{return localStorage.getItem(scheduleKey(owner))==='recent'?'recent':'today';}catch{return 'today';}
  }
  function groupLessons(view) {
    const own=[...todayLessons(view),...(view.roster?.lessons||[])].filter(r=>r.status==='pending');
    return [...new Map(own.map(r=>[r.lessonId,r])).values()];
  }
  function agenda(view){
    const info=view.roster?.schedule;
    if(!info)return '';
    const at=(r,key)=>Date.parse(r.date+'T'+r[key]+':00+08:00');
    const [first,next]=info.upcoming.filter(r=>at(r,'endTime')>Date.now());
    const active=first&&at(first,'startTime')<=Date.now();
    const minutes=m=>m>=1440?Math.floor(m/1440)+' 天 '+Math.floor(m%1440/60)+' 小时':m>=60?Math.floor(m/60)+' 小时 '+m%60+' 分钟':m+' 分钟';
    const gap=first&&next?Math.floor((at(next,'startTime')-at(first,'endTime'))/60000):null;
    const remaining=first?Math.max(0,Math.ceil((at(first,active?'endTime':'startTime')-Date.now())/60000)):0;
    return `<section class="teacher-agenda" aria-label="本人正式课表"><div>
      ${first?`<small>${active?'正在上课':'下一节'} · ${esc(first.date===todayDate()?'今天':first.date)} · ${active?'距下课':'距上课'} ${minutes(remaining)}</small>
        <strong data-next-time>${esc(first.startTime)}–${esc(first.endTime)}　${esc(first.studentAlias)} · ${esc(subjects[first.subjectKey]||first.subjectKey)}</strong>
        ${next?`<small>下节 ${esc(next.date===first.date?'':next.date)} ${esc(next.startTime)}　${esc(next.studentAlias)} · ${gap<0?'时段重叠':gap===0?'无间隔':'间隔 '+minutes(gap)}</small>`:''}`:
        '<strong>暂无后续正式预约</strong>'}
       <small>${info.planned?'本人本周完成 '+info.done+'/'+info.planned+' 节计划 · 已约待上 '+info.booked+' 节':'本人本周暂无课次计划'}</small></div>
       <div class="teacher-actions"><label>本人课表 <select data-agenda class="v2-select">
       <option value="today">今天</option><option value="recent" ${view.window==='recent'?'selected':''}>近期</option></select></label>
       ${tool('我的空档','day-slots')}${tool('小班连续录分','group')}</div></section>`;
  }

  function openAvailability(view,opener){
    const dialog=document.createElement('dialog');
    dialog.className='classroom-dialog group-entry teacher-availability';
    dialog.setAttribute('aria-label','我的空档');
    dialog.innerHTML=`<header><h2>我的空档</h2><button type="button" class="v2-btn">关闭</button></header>
      <div class="classroom-body">
        <label>按北京时间查看<input type="date" class="v2-input" value="${todayDate()}" min="${todayDate()}"></label>
        <p>核对两站占用，仅调整本人这一天的可用时段。教务登记的禁排由教务解除。</p>
        <p role="status"></p><div data-slots></div>
      </div>`;
    document.body.append(dialog);
    const date=dialog.querySelector('input'),list=dialog.querySelector('[data-slots]'),status=dialog.querySelector('[role=status]');
    dialog.querySelector('header button').onclick=()=>dialog.close();
    dialog.onclose=()=>{dialog.remove();opener.focus({preventScroll:true});};
    let round=0;
    async function show(){
      const visit=++round,day=date.value;
      const live=()=>isCurrent(view)&&visit===round&&dialog.open&&date.value===day;
      list.replaceChildren();status.textContent='正在核对主站与排课站…';
      if(!day||!date.checkValidity()){status.textContent='请选择今天或之后的日期。';return;}
      try{
        const data=await request('day?date='+encodeURIComponent(day));
        if(!live()||data.teacherId!==view.owner)return;
        status.textContent='可用 '+data.slots.filter(s=>s.state==='free').length+' 个标准时段，部分时段相互重叠。';
        for(const slot of data.slots){
          const btn=document.createElement('button'),remove=slot.state==='self';
          btn.type='button';btn.className='v2-btn';
          btn.dataset.slot=String(slot.start);
          btn.textContent=slot.label+' · '+({occupied:'不可用',free:'设禁排',self:'解除本人禁排',elapsed:'已开始或结束'}[slot.state]||'待核对');
          btn.disabled=!['free','self'].includes(slot.state);
          btn.onclick=async()=>{
            const title=remove?'解除本人禁排':'设为禁排';
            if(!await window.MrxuDialogs.ask({title:title+'？',detail:'本人 · '+day+' '+slot.label+'。仅调整这个日期，两站共用。',accept:title,destructive:true})||!live())return;
            list.inert=true;date.disabled=true;status.textContent='正在再次核对时段…';
            try{
              await request('day',{date:day,teacherId:view.owner,start:slot.start,end:slot.end,confirm:true,remove,id:slot.id,version:slot.version});
              if(live()){
                await show();
                list.querySelector('[data-slot="'+slot.start+'"]')?.focus();
              }
            }catch(e){if(live())status.textContent=e.message||'暂未确认保存，请刷新重试。';}
            finally{list.inert=false;date.disabled=false;}
          };
          list.append(btn);
        }
      }catch(e){if(live()){
        status.textContent=e.message||'暂时无法核对空档。';
        const retry=document.createElement('button');retry.className='v2-btn';retry.textContent='重试';retry.onclick=show;list.append(retry);
      }}
    }
    date.onchange=show;dialog.showModal();void show();
  }

  function todayBoard(view) {
    const date = todayDate();
    const today = view.window==='recent'?groupLessons(view):todayLessons(view);
    return `<section class="workbench-teacher-today" aria-labelledby="teacherTodayTitle">
      <div class="workbench-page-head staff-section-head"><div><h2 id="teacherTodayTitle">${view.window==='recent'?'近期待授课':'今日待授课'}</h2>
        <p><time datetime="${date}">${date}</time>${view.roster ? ` · ${today.length} 节` : ''}</p></div>
        <div class="teacher-actions" role="group" aria-label="课堂管理">${tool('本周教学同步督导台', 'art-teaching')}${tool('阶段模考', 'art-mock')}
        ${tool('查看待跟进学员', 'follow-up', view.roster?.students?.length ? '' : 'disabled')}</div>
      </div>
      ${today.length ? `<div class="workbench-table-wrap"><table class="workbench-table" aria-labelledby="teacherTodayTitle">
        <thead><tr><th scope="col">学员</th><th scope="col">课次</th><th scope="col">考点</th><th scope="col">操作</th></tr></thead>
        <tbody>${today.map(lesson => `<tr><th scope="row">${esc(lesson.studentAlias)}</th>
          <td>${view.window==='recent'?esc(lesson.date)+' ':''}${esc(lesson.startTime||'待约')} · ${esc(subjects[lesson.subjectKey] || lesson.subjectKey)} · 第 ${esc(lesson.lessonNumber)} 节</td>
          <td>${esc(lesson.topics?.slice(0, 3).join('、') || '见讲义')}</td>
          <td><div class="teacher-actions" role="group" aria-label="${esc(lesson.studentAlias)}第 ${esc(lesson.lessonNumber)} 节操作">
            ${tool('下载教师版 .docx', 'today-word', lessonAttrs(lesson))}
            ${tool('派发学生版', 'today-send', lessonAttrs(lesson))}
            ${tool('当堂闭卷验收录入', 'today-grade', lessonAttrs(lesson))}
            ${tool('查看 DeepTutor 卡壳点', 'today-hotspots', lessonAttrs(lesson))}</div></td>
        </tr>`).join('')}</tbody></table></div>`
        : view.loading && !view.roster ? skeleton('正在同步排课') : '<p>今天没有待授课的课次。</p>'}</section>`;
  }

  function openHotspots(view, opener) {
    if (!isCurrent(view)) return;
    const student = view.roster?.students?.find(row => row.studentId === opener.dataset.student);
    const deepTutor = window.MingshiV2Modules.ModuleDeepTutor;
    if (!student || !deepTutor) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'teacherHotspotsTitle');
    dialog.innerHTML = `<header class="workbench-page-head"><h2 id="teacherHotspotsTitle">${esc(student.studentAlias || '学员')} · DeepTutor 卡壳点</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      <div data-teacher-deeptutor-lesson><p role="status">正在读取卡壳点…</p></div>`;
    view.root.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    window.WYJMotion.openDrawer(dialog, opener);
    deepTutor.renderHotspots(dialog.querySelector('[data-teacher-deeptutor-lesson]'), student.studentId);
  }

  function teachNextMarkup(view) {
    const list=view.roster?.teachNext||[];
    if(!list.length)return '';
    return card('下次复讲参考 · '+list.length,`<p>只对当前任课教师显示。打开原题可查看追问、作答和复测结果。</p>
      <ul class="teacher-list">${list.map(item=>`<li>
        <div><strong>${esc(item.studentAlias)} · ${esc(subjects[item.subjectKey]||item.subjectKey)} · ${esc(item.topic)}</strong>
        <span>${esc(item.nextDate||'下次课待排')} · ${Number(item.count)} 次追问</span></div>
        ${tool('查看复讲记录','reteach','data-node="'+esc(item.nodeId)+'" data-student="'+esc(item.studentId)+'" data-session="'+esc(item.sessionId)+'"')}
      </li>`).join('')}</ul>`);
  }

  function reteachDraft(data){
    const failed=data.items[0],test=data.history[0];
    const evidence=failed?`同一道题有 ${Number(failed.times)} 次错误记录。`:'';
    const examined=test?.items.filter(q=>q.correct!==null&&!q.unsure);
    const performance=examined?.length?`最近复测 ${examined.length} 题，答对 ${examined.filter(q=>q.correct).length} 题。`:'';
    const repeats=data.frequent.reduce((sum,h)=>sum+Number(h.count||0),0);
    const topic=String(data.topic||'本课考点').replace(/^\s*(?:\d+|题型[一二三四五六七八九十]+)[.．、：\s]*/,'');
    return `关于“${topic}”，${evidence}${performance}${repeats?'学习记录中有 '+repeats+' 次追问。':''}下次课我会请孩子先说清已知条件，再独立写出第一步。之后换一道题复测，核对能否独立完成。`;
  }

  function feedbackKey(view,studentId,subjectKey){
    return JSON.stringify(['teacher-feedback',view.owner,studentId,subjectKey]);
  }

  async function putFeedbackDraft(view,studentId,data) {
    if(!isCurrent(view))return;
    if(view.selected!==studentId||view.panel)await selectStudent(view,studentId);
    if(!isCurrent(view)||view.selected!==studentId)return;
    const form=view.root.querySelector('[data-teacher-feedback]');
    if(!form)return;
    const choice=form.elements.subjectKey,field=form.elements.feedback;
    choice.value=data.subjectKey;
    if(choice.value!==data.subjectKey)return;
    choice.dispatchEvent(new Event('change'));
    const draft=reteachDraft(data);
    if(!field.value.includes(draft)){
      if(field.value.length+draft.length+1>2000){message(view,'原稿过长，已保留原稿。请缩短后再加入复讲建议。');return;}
      field.value=[field.value,draft].filter(Boolean).join('\n');
    }
    field.dispatchEvent(new Event('input',{bubbles:true}));
    form.querySelector('[role=status]').textContent='已根据本题记录草拟，核对并编辑后再提交。未向家长发送。';
    field.focus({preventScroll:true});form.scrollIntoView({block:'center'});
  }

  function reviewTodos(view) {
    const list=view.roster?.variantTodos||[];
    return list.length?card('复测待复讲 · '+list.length,`<ul class="teacher-list">${list.map(task=>`<li>
      <div><strong>${esc(task.studentAlias)} · ${esc(task.topic)}</strong><span>${esc(task.last?.status||'复测未通过')}</span></div>
      ${tool('查看原答','variant','data-node="'+esc(task.nodeId)+'" data-student="'+esc(task.studentId)+'"')}</li>`).join('')}</ul>`):'';
  }

  function openVariant(view,opener) {
    const studentId=opener.dataset.student,nodeId=opener.dataset.node;
    const learner=view.roster?.students?.find(s=>s.studentId===studentId);
    if (!learner) return;
    const dialog=document.createElement('dialog');
    dialog.className='workbench-drawer teacher-variant-view';
    dialog.dataset.wyjDrawer='';
    dialog.setAttribute('aria-labelledby','variantTitle');
    dialog.innerHTML=`<header class="workbench-page-head"><h2 id="variantTitle">${esc(learner.studentAlias)} · 原题与复测</h2>
      <button class="v2-btn" type="button" data-wyj-drawer-close autofocus>关闭</button></header>
      <p role="status"></p><div class="teacher-stack" data-variant></div>`;
    view.root.append(dialog);
    dialog.addEventListener('close',()=>{dialog.remove();opener.focus({preventScroll:true});},{once:true});
    window.WYJMotion.openDrawer(dialog,opener);
    const status=dialog.querySelector('[role=status]');
    const content=dialog.querySelector('[data-variant]');
    const draw=async questionId=>{
      status.textContent=questionId?'正在布置复测…':'正在读取学习记录…';
      for(const btn of content.querySelectorAll('button'))btn.disabled=true;
      try{
        const data=questionId?await request('variant',{studentId,nodeId,questionId}):
          await request('variant?'+new URLSearchParams({studentId,nodeId,sessionId:opener.dataset.session||''}));
        if (!dialog.open||!isCurrent(view)) return;
        const task=data.cycle;
        status.textContent=(questionId?'安排已保存。':'')+(task?task.label+' · '+(task.step===8?'已结束':task.dueOn+' 开放'):'每个考点只保留一组待测任务。');
        content.innerHTML=`<h3>${esc(data.topic)}</h3>${data.reasons.length?`<p>错因　${esc(data.reasons.join('、'))}</p>`:''}
          ${data.note?`<p>${esc(data.note)}</p>`:''}
          ${data.items.map(q=>`<article class="workbench-card">
            <h4>累计出错 ${Number(q.times)} 次 · ${esc(String(q.latest||'').slice(0,10))}</h4>
            ${window.StudentBlindPractice?.questionMarkup?.(q)||`<p>${esc(q.stem)}</p>`}
            ${(q.options||[]).map(o=>`<p>${esc(o.key)}　${esc(o.label)}</p>`).join('')}
            <p><strong>学生原答</strong>　${esc(q.given)}</p>
            ${q.available?`<details><summary>核对答案与解析</summary><p>${esc(q.answer)}</p><p>${esc(q.analysis)}</p></details>
            <button type="button" data-set-variant="${esc(q.questionId)}" class="v2-btn v2-btn-primary"
              ${task?.assigned&&!task.needsTeacher?'disabled':''}>${task?.assigned&&!task.needsTeacher?'已布置复测':task?.needsTeacher&&task?.step===7?'记录复讲并保留第七天复测':'一键布置变式'}</button>`:''}
          </article>`).join('')||'<p>历史记录没有对应的题面，请在下次课堂验收时采集作答。</p>'}
          <section><h3>DeepTutor 高频追问</h3>${data.frequent.map((h,i)=>`<details open><summary>${esc(h.title)} · ${h.count} 次追问</summary>
            ${h.questions.map(q=>`<p>${esc(q)}</p>`).join('')}
            <button type="button" class="v2-btn" data-plan-reteach="${i}">${h.pinned?'标为已复讲':'加入下次复讲'}</button></details>`).join('')||'<p>这个考点还没有高频追问。</p>'}</section>
          ${data.items.length||data.frequent.length?`<section class="workbench-card"><h3>课后反馈草稿</h3>
            <p>${esc(reteachDraft(data))}</p><p>仅带入考点、次数与复测结果，不复制学生对话或原答。</p>
            <button type="button" class="v2-btn" data-use-reference>带入反馈并编辑</button></section>`:''}
          <section><h3>复测历程</h3>${data.history.map(h=>`<p>${esc(h.at.slice(0,10))}　${h.items.map(i=>esc(i.given)+'（'+(i.unsure?'不确定':i.correct===null?'待核对':i.correct?'正确':'有误')+'）').join('、')}</p>`).join('')||'<p>交卷后显示每次复测的作答。</p>'}</section>`;
        const draft=content.querySelector('[data-use-reference]');
        if(draft)draft.onclick=()=>{
          dialog.addEventListener('close',()=>void putFeedbackDraft(view,studentId,data),{once:true});
          dialog.close();
        };
        for(const control of content.querySelectorAll('[data-plan-reteach]')){
          const h=data.frequent[Number(control.dataset.planReteach)];
          control.onclick=async()=>{
            control.disabled=true;
            try{
              const result=await request('variant',{studentId,nodeId,sessionId:h.sessionId,action:h.pinned?'covered':'pin'});
              if(!isCurrent(view)||!dialog.open)return;
              h.pinned=result.pinned;
              control.textContent=result.pinned?'标为已复讲':'加入下次复讲';
              status.textContent=result.pinned?'已加入下次复讲参考，打开课表即可查看。':'已标为复讲完成。复测和灯色不变。';
              const roster=await request('roster');
              if(!isCurrent(view)||!dialog.open)return;
              view.roster=roster;
              const slot=view.root.querySelector('[data-teach-next]');
              if(slot){
                slot.innerHTML=teachNextMarkup(view);
                slot.querySelectorAll('[data-teacher-action=reteach]').forEach(b=>b.onclick=()=>openVariant(view,b));
              }
            }catch(e){if(dialog.open)status.textContent=e.message||'暂未确认保存，请刷新后核对。';}
            finally{control.disabled=false;}
          };
        }
        if(questionId&&view.roster?.variantTodos&&!task?.needsTeacher) {
          view.roster.variantTodos=view.roster.variantTodos.filter(t=>t.nodeId!==nodeId||t.studentId!==studentId);
          dialog.addEventListener('close',()=>{if(isCurrent(view))void load(view);},{once:true});
        }
        window.MingshiV2App?.renderMath?.(content);
        for(const control of content.querySelectorAll('[data-set-variant]'))control.onclick=()=>draw(control.dataset.setVariant);
      }catch(error){
        status.textContent=error.status===403?'授课范围已变化，请刷新学员名单。':'记录暂时不可用，请刷新后重试。';
        content.innerHTML='<button type="button" class="v2-btn">重新读取</button>';
        content.querySelector('button').onclick=()=>draw();
      }
    };
    void draw();
  }

  function followUpMarkup(detail) {
    const cutoff = Date.now() - 7 * 86400000;
    const delayed = detail.subjects.flatMap(subject => (subject.redNodes || []).filter(node => {
      const stamp = String(node.redSince || '');
      return Date.parse(stamp.includes(' ') ? stamp.replace(' ', 'T') + 'Z' : stamp) < cutoff;
    }).map(node => ({ ...node, subject: subjects[subject.key] || subject.key })));
    return (delayed.length ? `<ul class="teacher-list">${delayed.map(node =>
      `<li><div><strong>${esc(node.subject)} · ${esc(node.title)}</strong><span>已滞后至少 7 天</span></div></li>`).join('')}</ul>`
      : '<p>暂无连续 7 天未改善的红灯。</p>') + requestMarkup(detail);
  }

  function feedbackMarkup(detail) {
    const assigned = detail.subjects || [];
    if (!assigned.length) return '';
    return '<form class="account-form" data-teacher-feedback><label>反馈学科<select class="v2-select" name="subjectKey">' +
      assigned.map(subject => '<option value="' + esc(subject.key) + '">' + esc(subjects[subject.key] || subject.label || subject.key) + '</option>').join('') +
      '</select></label><label>课后教学反馈<textarea class="v2-input" name="feedback" rows="3" maxlength="2000" required></textarea></label>' +
      '<section aria-label="家长端反馈预览"><strong>家长端预览</strong><p data-feedback-preview>填写后可预览，仅提交后家长可见。</p></section>' +
      '<button class="v2-btn v2-btn-primary" type="submit" data-staff-icon="send">提交反馈</button><p role="status"></p></form>';
  }

  function loadControl(detail) {
    const allow = detail?.subjects?.filter(s=>['cn','math','en','hist','geo','politics'].includes(s.key))||[];
    if (!allow.length || (detail.student?.sceneMode!=='art_full' && detail.student?.stage!=='art_culture' &&
      !/艺考/.test(detail.student?.categoryLabel || ''))) return '';
    return `<details class="teacher-card v2-card"><summary>按学员调整背诵量</summary>
      <form class="teacher-stack" data-reduce-load>
        <label>科目<select name="subject" class="v2-select">${allow.map(s=>`<option value="${esc(s.key)}">${esc(subjects[s.key])}</option>`).join('')}</select></label>
        <label>课程日<input type="number" name="day" min="1" max="100" value="1" class="v2-input" required></label>
        <label>必练小段数<input type="number" name="limit" min="1" max="12" value="3" class="v2-input" required></label>
        <p>每段最多 8 空，其他段仍可自主选练。学员下次打开当天任务即可看到安排。</p>
        <button class="v2-btn" type="button" data-lookup>查看当天负荷</button>
        <button class="v2-btn v2-btn-primary" type="submit">保存减量安排</button><p role="status"></p>
      </form></details>`;
  }

  function bindLoad(view,studentId) {
    const form=view.root.querySelector('[data-reduce-load]');
    if (!form) return;
    const status=form.querySelector('[role=status]');
    const refresh=async save=>{
      const input={studentId,subjectKey:form.elements.subject.value,dayIndex:form.elements.day.value,limit:form.elements.limit.value};
      const btn=form.querySelector('button[type=submit]');
      btn.disabled=true;
      try {
        const data=await request(save?'art-load':'art-load?'+new URLSearchParams(input),save?input:undefined);
        const load=data.workload;
        status.textContent=(save?'已保存。':'')+`原量 ${load.cards} 卡、${load.blanks} 空，必练 ${load.required.count} 段、${load.required.blanks} 空，约 ${load.required.minutes} 分钟。`;
        if (load.queue) {
          const q=load.queue;
          const summary=q.selected.map((t,i)=>`${i+1}. 第 ${t.dayIndex} 天 · ${t.title} 第 ${t.segment} 段（${t.reason}）`).join('　');
          status.textContent+=` 本科必练顺序　${summary || '已占满'}。${q.classicCount?'古诗文已占 '+q.classicCount+' 段。':''}${q.carriedDone?'今日已补练一段。':''}尚有 ${q.unmapped} 段未关联考点，${q.unmatchedCount} 个已讲考点未匹配。已开试卷保留原顺序。`;
        }
      } catch(e) {status.textContent=e.message || '请重新核对任务。';}
      finally {btn.disabled=false;}
    };
    form.onsubmit=e=>{e.preventDefault();void refresh(true);};
    form.querySelector('[data-lookup]').onclick=()=>refresh(false);
  }

  async function loadReviews(view,studentId) {
    const root=view.root.querySelector('[data-teacher-review]');
    if (!root) return;
    const valid=()=>isCurrent(view) && root.isConnected && view.selected===studentId;
    try {
      const data=await request('reviews?'+new URLSearchParams({studentId}));
      if (!valid() || !data.items?.length) return;
      root.innerHTML=card('待教师复核 · '+data.items.length+' 份',data.items.map((row,index)=>`
        <details><summary>${esc(subjects[row.subject] || row.subject)} · ${esc(row.label)} · ${row.items.length} 题</summary>
        <form data-review-index="${index}" class="teacher-stack">${row.items.map((q,k)=>`<section>
          <h3>${k+1}. ${esc(q.prompt || q.id)}</h3><p>原答　${esc(q.submitted)}</p>
          <p>参考　${esc(q.reference || '请对照原卷核对')}</p>
          <label>核验得分（满分 ${q.max}）<input class="v2-input" type="number" min="0" max="${q.max}" step="${q.max===1 ? 1 : .5}" required name="${esc(q.id)}"></label>
        </section>`).join('')}<button class="v2-btn v2-btn-primary" type="submit">确认复核并同步成绩</button><p role="status"></p></form></details>`).join(''));
      window.MingshiV2App?.renderMath?.(root);
      for (const form of root.querySelectorAll('form')) form.onsubmit=async event=>{
        event.preventDefault();
        if (!valid()) return;
        const row=data.items[form.dataset.reviewIndex];
        const scores=Object.fromEntries(Array.from(new FormData(form),([id,score])=>[id,Number(score)]));
        const btn=form.querySelector('button');
        btn.disabled=true;
        try {
          await request('reviews',{studentId,id:row.id,source:row.source,scores});
          if (valid()) {
            form.innerHTML='<p role="status">已复核，成绩已同步。</p>';
            window.dispatchEvent(new Event('mrxu-workbench-update'));
          }
        } catch(error) { form.querySelector('[role=status]').textContent=error.message;btn.disabled=false; }
      };
    } catch {
      if (valid()) {
        root.innerHTML='<button type="button" class="v2-btn">复核清单暂不可用，重试</button>';
        root.querySelector('button').onclick=()=>loadReviews(view,studentId);
      }
    }
  }

  function draw(view) {
    if (!isCurrent(view)) return;
    const detail = view.detail;
    const panel = view.panel;
    const selectedStudent = !view.loading && detail?.student?.studentId === view.selected ? view.selected : '';
    const content = panel ? '<div data-teacher-handout tabindex="-1">' + card(esc(panel.handout.title), whenLesson(panel, view)) + '</div>'
      : detail ? card('红灯滞后与课后反馈', '<button type="button" class="v2-btn" data-teacher-stage>核验阶段卷</button>'+followUpMarkup(detail) + feedbackMarkup(detail)) + card('学员灯盘与红灯清单', lightMarkup(view, detail)) + card('本学员排课表', lessonRows(detail.lessons))
        : card(view.selected ? '学员排课表' : '我的排课表', view.loading && (view.selected || !view.roster) ? skeleton('正在读取排课') : lessonRows(view.roster?.lessons));
    const activeControl = document.activeElement;
    const restoreRefresh = view.root.contains(activeControl) && activeControl.dataset?.teacherAction === 'refresh';
    const restorePicker = view.root.contains(activeControl) && activeControl.hasAttribute('data-teacher-student');
    view.root.innerHTML = '<div class="teacher-portal workbench-page"><header class="workbench-page-head"><h1>授课老师工作台</h1><div class="teacher-actions">'
      + tool('只读备课','preparation')+'<a class="v2-btn v2-btn-sm" href="/knowledge">知识库投屏</a>'
      + tool('刷新工作台','refresh') + '</div></header><p data-teacher-message role="status">' + esc(view.error || '') + '</p>'
      + agenda(view) + todayBoard(view) + '<div data-teach-next>'+teachNextMarkup(view)+'</div>' + reviewTodos(view) + '<div class="teacher-grid">' + card('我的名下学员', rosterMarkup(view) + (!panel && detail ? closureMarkup(detail.closeLights) : ''))
      + '<div class="teacher-stack" data-teacher-acceptance tabindex="-1">'
      + (selectedStudent && detail.artCoordination && !panel ? '<div data-teacher-round></div><div data-classic-settings></div><div data-class-materials></div>':'')
      + content + (selectedStudent ? loadControl(detail)+'<div data-teacher-review></div><div data-workbench-archive></div><div data-teacher-pitfall-export></div><div data-teacher-deeptutor-hotspots></div>' : '') + '</div></div></div>';
    if (restoreRefresh) view.root.querySelector('[data-teacher-action="refresh"]')?.focus({ preventScroll: true });
    if (restorePicker) view.root.querySelector('[data-teacher-student]')?.focus({ preventScroll: true });
    if (selectedStudent) {
      bindLoad(view,selectedStudent);
      if(detail.artCoordination && !panel){
        const subjectKeys=detail.subjects.map(s=>s.key);
        void window.ArtTeacherProgress?.mount(view.root.querySelector('[data-teacher-round]'),selectedStudent,subjectKeys);
        if(subjectKeys.includes('cn'))window.ArtClassics?.settings(view.root.querySelector('[data-classic-settings]'),selectedStudent);
        window.ArtTeacherMaterials?.mount(view.root.querySelector('[data-class-materials]'),selectedStudent,subjectKeys);
      }
      const phases=view.root.querySelector('[data-teacher-stage]');
      if(phases)phases.onclick=()=>window.TeacherPhaseReview?.open({
        student:detail.student,opener:phases,request,esc,active:()=>isCurrent(view)&&view.selected===selectedStudent
      });
      void loadReviews(view,selectedStudent);
      view.fileArchive = window.MingshiV2Components?.FileArchive?.mount(view.root.querySelector('[data-workbench-archive]'), { studentId: selectedStudent, previous: view.fileArchive });
      window.ContentFeedback?.mountExport(view.root.querySelector('[data-teacher-pitfall-export]'), {
        studentId: selectedStudent, subjects: detail.subjects.map(subject => subject.key)
      });
      window.MingshiV2Modules.ModuleDeepTutor?.renderHotspots(view.root.querySelector('[data-teacher-deeptutor-hotspots]'), selectedStudent);
    }
    view.root.querySelector('[data-teacher-student]')?.addEventListener('change', event => selectStudent(view, event.currentTarget.value));
    view.root.querySelectorAll('[data-teacher-subject]').forEach(details => details.addEventListener('toggle', () => {
      if (details.open) view.openSubject = details.dataset.teacherSubject;
    }));
    const range=view.root.querySelector('[data-agenda]');
    if(range)range.onchange=()=>{
      if (!isCurrent(view)) return;
      view.window=range.value;
      window.MrxuPreferences?.choose('agenda',view.window,view.root);
      try{localStorage.setItem(scheduleKey(view.owner),view.window);}catch{}
      if(view.panel)rememberGradeDrafts(view);
      draw(view);view.root.querySelector('[data-agenda]')?.focus({preventScroll:true});
    };
    invoke(view,'day-slots',opener=>openAvailability(view,opener));
    invoke(view,'group',opener=>window.TeacherGroupEntry.open({
      owner:view.owner,opener,lessons:groupLessons(view),request,esc,subjects,gradePreview,
      active:()=>isCurrent(view),refresh:()=>{view.panel=null;void load(view);window.dispatchEvent(new Event('mrxu-workbench-update'));}
    }));
    invoke(view,'preparation',button=>window.TeacherPreparation?.open(button));
    invoke(view,'variant',button=>openVariant(view,button));
    invoke(view,'reteach',button=>openVariant(view,button));
    invoke(view,'refresh',() => load(view));
    invoke(view, 'art-mock', button => window.MingshiV2Components.ArtMock?.openStaff(button));
    invoke(view, 'art-teaching', button => window.MingshiV2Components.ArtTeaching?.open(button));
    invoke(view,'lesson',button => openLesson(view,button.dataset.student,button.dataset.lesson));
    invoke(view,'close',() => { view.panel = null; void selectStudent(view, view.selected); });
    invoke(view, 'today-word', button => download(view, button, 'lesson/docx',
      { studentId: button.dataset.student, lessonId: button.dataset.lesson }, '2h面授攻坚讲义.docx'));
    invoke(view, 'today-send', async button => {
      await openLesson(view,button.dataset.student,button.dataset.lesson);
      if (view.lessonId === button.dataset.lesson) view.root.querySelector('[data-delivery]')?.focus();
    });
    if (panel) bindDelivery(view,panel);
    invoke(view, 'today-hotspots', button => openHotspots(view, button));
    invoke(view, 'today-grade', async button => {
      await openLesson(view, button.dataset.student, button.dataset.lesson);
      if (!isCurrent(view) || view.lessonId !== button.dataset.lesson || !view.panel) return;
      const target = view.root.querySelector('[data-teacher-acceptance]');
      const first = target?.querySelector('[data-teacher-grade]')?.closest('details');
      if (first) first.open = true;
      target?.focus();
    });
    invoke(view, 'follow-up', async () => {
      const studentId = view.selected || view.roster?.students?.[0]?.studentId;
      if (!studentId) return;
      await selectStudent(view, studentId);
      const panel = view.root.querySelector('[data-teacher-acceptance]');
      if (isCurrent(view) && panel && view.selected === studentId) {
        [...panel.querySelectorAll('[data-teacher-subject]')].find(section => section.querySelector('.teacher-reds'))?.setAttribute('open', '');
        panel.focus();
      }
    });
    invoke(view,'word',button => download(view,button,'lesson/docx',{studentId:view.selected,lessonId:view.lessonId},'两小时面授攻坚讲义.docx'));
    invoke(view,'art-kickoff', async button => {
      await download(view,button,'lesson/kickoff/docx',{studentId:view.selected,lessonId:view.lessonId,
        subjectKey:view.panel.handout.subjectKey},`艺考生第1节2h面授开班破冰与定级攻坚讲义_${subjects[view.panel.handout.subjectKey]}.docx`);
      await window.MingshiDownloads?.refreshList();
    });
    invoke(view,'burst',button => download(view,button,'burst/docx',{studentId:view.selected,subjectKey:button.dataset.subject,nodeIds:[button.dataset.node]},'单科靶向爆破讲义.docx'));
    invoke(view,'complete',button => confirmLesson(view,button));
    bindClosure(view, panel?.closeLights || detail?.closeLights);
    view.root.querySelectorAll('form[data-teacher-grade]').forEach(form => {
      const inputs = [...form.querySelectorAll('[data-question]')];
      const preview = () => {
        form.querySelector('[data-grade-preview]').textContent = inputs.length === 2 && inputs.every(input => input.validity.valid)
          ? '预览 ' + gradePreview(inputs[0].valueAsNumber + inputs[1].valueAsNumber) : '请填写两题得分';
      };
      form.addEventListener('input', preview);
      preview();
      form.addEventListener('submit', event => {
        event.preventDefault();
        saveGrade(view,form);
      });
    });
    const feedback = view.root.querySelector('[data-teacher-feedback]');
    if(feedback&&selectedStudent){
      const field=feedback.elements.feedback,choice=feedback.elements.subjectKey;
      function show(){
        const subject=choice.value;
        feedback.querySelector('[data-feedback-preview]').textContent=(detail.student.studentAlias||'学员')+' · '+
          (subjects[subject]||subject)+'　'+(field.value.trim()||'尚未填写');
      }
      const restore=()=>{
        const key=feedbackKey(view,selectedStudent,choice.value);
        try{field.value=sessionStorage.getItem(key)||'';}catch{field.value='';}
        show();
      };
      choice.onchange=restore;
      feedback.oninput=event=>{
        if(!event||event.target===field){
          const key=feedbackKey(view,selectedStudent,choice.value);
          try{if(field.value)sessionStorage.setItem(key,field.value);else sessionStorage.removeItem(key);}catch{}
        }
        show();
      };
      restore();
    }
    if (feedback) feedback.onsubmit = async event => {
      event.preventDefault();
      const button = feedback.querySelector('button');
      if (button.disabled || !selectedStudent) return;
      button.disabled = true;
      const status = feedback.querySelector('[role=status]');
      try {
        const content=Object.fromEntries(new FormData(feedback));
        await request('feedback', { studentId: selectedStudent, ...content });
        if(!isCurrent(view))return;
        const key=feedbackKey(view,selectedStudent,content.subjectKey);
        try{if(sessionStorage.getItem(key)===content.feedback)sessionStorage.removeItem(key);}catch{}
        if(feedback.elements.subjectKey.value===content.subjectKey&&feedback.elements.feedback.value===content.feedback){
          feedback.elements.feedback.value='';
          feedback.oninput();
        }
        status.textContent = '教学反馈已提交。';
      } catch (error) { status.textContent = error.message; }
      finally { button.disabled = false; }
    };
    if (panel) window.MingshiV2App?.renderMath?.(view.root);
  }

  async function load(view) {
    const sequence = ++view.sequence;
    view.loading = true;
    view.error = '';
    draw(view);
    try {
      const roster = await request('roster');
      if (!isCurrent(view) || sequence !== view.sequence) return;
      view.roster = roster;
      const selected = view.selected;
      if (selected && view.roster.students.some(row => row.studentId === selected)) {
        const detail = await request(studentPath(selected));
        if (!isCurrent(view) || sequence !== view.sequence) return;
        view.detail = detail;
      } else {
        view.selected = '';
        view.detail = view.panel = null;
      }
    } catch (error) {
      if (sequence === view.sequence) view.error = error.message || '暂时无法读取授课工作台。';
    } finally {
      if (sequence === view.sequence) {
        view.loading = false;
        draw(view);
      }
    }
  }

  async function selectStudent(view, studentId) {
    const sequence = ++view.sequence;
    view.selected = studentId;
    view.detail = view.panel = null;
    view.openSubject = '';
    view.loading = Boolean(studentId);
    view.error = '';
    draw(view);
    if (!studentId) return;
    try {
      const data = await fetchStudent(view, studentId);
      if (sequence === view.sequence && isCurrent(view)) view.detail = data;
    } catch (error) {
      if (sequence === view.sequence) view.error = error.message || '未能读取本学员。';
    } finally {
      if (sequence === view.sequence) {
        view.loading = false;
        draw(view);
      }
    }
  }

  async function openLesson(view, studentId, lessonId) {
    const sequence = ++view.sequence;
    message(view, '正在读取课次讲义…');
    try {
      const [data, detail] = await Promise.all([
        request('lesson/preview?' + new URLSearchParams({ studentId,lessonId })),
        view.detail?.student?.studentId === studentId ? view.detail : fetchStudent(view, studentId)
      ]);
      if (sequence !== view.sequence || !isCurrent(view)) return;
      view.selected = studentId;
      view.lessonId = lessonId;
      view.panel = data;
      view.detail = detail;
      view.outcomes = data.latestOutcomes || {};
      view.gradeDrafts = {};
      view.loading = false;
      view.error = '';
      draw(view);
      window.dispatchEvent?.(new Event('mrxu-workbench-update'));
    } catch (error) {
      if (sequence === view.sequence) message(view,error.message || '未能读取该课次。');
    }
  }

  async function download(view, button, path, payload, fileName) {
    if (window.MingshiWechatDownload?.block()) return;
    button.disabled = true;
    try {
      const reply = await fetch(base + path, { method:'POST', headers:{'Content-Type':'application/json',
        'X-Paper-Access-Code':api().getAccessCode()}, body:JSON.stringify(payload) });
      if (!reply.ok) throw new Error((await reply.json().catch(() => ({}))).message || '讲义下载失败。');
      if (!isCurrent(view)) return;
      const blob = URL.createObjectURL(await reply.blob());
      const anchor = Object.assign(document.createElement('a'), { href:blob, download:fileName });
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(blob), 2000);
      message(view,'讲义已下载，未向学员派发。');
      return reply.headers.get('X-Worksheet-Version');
    } catch (error) { message(view,error.message); }
    finally { button.disabled = false; }
  }

  async function confirmLesson(view, button) {
    if (view.savingGrade) return;
    const panel = view.panel;
    view.savingGrade = true;
    button.disabled = true;
    try {
      if (!panel.usage?.eligible || !await window.MrxuDialogs.ask({title:'确认本节课已完成？',detail:panel.usage.message,accept:'确认课时'})) return;
      const data = await request('lesson/complete',{ studentId:view.selected,lessonId:view.lessonId,confirmUsage:true,bookingVersion:panel.usage.version });
      if (view.panel !== panel || !isCurrent(view)) return;
      await syncCompletedLesson(view, data);
      await refreshClosure(view, panel);
      if (view.panel !== panel || !isCurrent(view)) return;
      rememberGradeDrafts(view);
      view.error = '已确认本节授课。';
      draw(view);
    } catch (error) { message(view,error.message); }
    finally {
      view.savingGrade = false;
      button.disabled = false;
    }
  }

  async function syncCompletedLesson(view, data) {
    const sequence=view.sequence;
    for (const lesson of [view.panel?.lesson, ...(view.roster?.todayLessons || []), ...(view.roster?.lessons || []), ...(view.detail?.lessons || [])]) {
      if (lesson?.lessonId === data.lessonId) {
        lesson.status = data.status;
        lesson.completedAt = data.completedAt;
      }
    }
    const roster=await request('roster').catch(()=>null);
    if(!isCurrent(view)||sequence!==view.sequence)return;
    if(roster?.schedule)view.roster=roster;
    else if(view.roster?.schedule)view.roster.schedule=null;
    window.dispatchEvent?.(new Event('mrxu-workbench-update'));
  }

  async function refreshClosure(view, panel) {
    if (!panel.closeLights) return;
    const query = new URLSearchParams({ studentId: view.selected, lessonId: view.lessonId });
    const { closeLights } = await request('lesson/preview?' + query).catch(() => ({}));
    if (view.panel !== panel || !isCurrent(view)) return;
    if (view.detail?.closeLights?.lessonId === panel.closeLights.lessonId) view.detail.closeLights = closeLights;
    panel.closeLights = closeLights;
  }

  function changedGradeInputs(view, form) {
    const inputs = [...form.querySelectorAll('[data-question]')];
    const saved = view.outcomes?.[form.dataset.teacherGrade]?.questions || [];
    return inputs.some(input => {
      const score = saved.find(question => question.qId === input.dataset.question)?.score;
      return input.validity.badInput || input.value !== String(score ?? '');
    }) ? inputs : [];
  }

  function rememberGradeDrafts(view, submitted = '') {
    const drafts = Object.create(null);
    for (const form of view.root.querySelectorAll('[data-teacher-grade]')) {
      if (submitted === form.dataset.teacherGrade) continue;
      const inputs = changedGradeInputs(view, form);
      if (inputs.length) drafts[form.dataset.teacherGrade] =
        Object.fromEntries(inputs.map(input => [input.dataset.question, input.value]));
    }
    view.gradeDrafts = drafts;
  }

  async function saveGrade(view, form) {
    if (view.savingGrade) return;
    const panel = view.panel;
    const nodeId = form.dataset.teacherGrade;
    const button = form.querySelector('button[type=submit]');
    const questions = [...form.querySelectorAll('[data-question]')]
      .map(input => ({ qId:input.dataset.question, score:Number(input.value) }));
    const correcting=panel.lesson.status==='done';
    const reason=form.elements.reason?.value.trim();
    if (correcting && (!reason || !await window.MrxuDialogs.ask({title:'更正已结课成绩？',destructive:true,accept:'确认更正',
      detail:panel.handout.displayName+' · '+panel.handout.title+'。更正后会更新学员灯盘、次日复练和家长报告，原成绩留档。原因　'+reason}) ||
      view.panel!==panel || !form.isConnected)) return;
    const key = JSON.stringify([questions,reason]);
    if (button.dataset.teacherGradeKey !== key) {
      button.dataset.teacherGradeKey = key;
      button.dataset.teacherSubmission = crypto.randomUUID();
    }
    view.savingGrade = true;
    button.disabled = true;
    try {
      const data = await request('acceptance',{ studentId:view.selected,lessonId:view.lessonId,
        submissionId:button.dataset.teacherSubmission, outcomes:[{ nodeId, questions }],
        ...(correcting?{correctionReason:reason,confirmCorrection:true,closureVersion:panel.closeLights?.recordedAt}:{}) });
      if (view.panel !== panel || !isCurrent(view)) return;
      await refreshClosure(view, panel);
      if (view.panel !== panel || !isCurrent(view)) return;
      rememberGradeDrafts(view, nodeId);
      view.outcomes = {...view.outcomes,...Object.fromEntries(data.outcomes.map(row => [row.nodeId,row]))};
      const changed=data.outcomes[0];
      const lane=view.detail?.subjects.find(s=>s.key===panel.handout.subjectKey);
      if (lane) {
        const old=lane.redNodes.some(n=>n.nodeId===nodeId)?'red':null;
        if (old && changed.nextLight!=='red') lane.redNodes=lane.redNodes.filter(n=>n.nodeId!==nodeId);
        if (!old && changed.nextLight==='red') lane.redNodes.push({nodeId,title:changed.nodeTitle,chapterTitle:changed.chapterTitle,redSince:data.recordedAt});
      }
      const refreshed=await request(studentPath(view.selected)).catch(()=>null);
      if (view.panel!==panel || !isCurrent(view)) return;
      if (refreshed) view.detail=refreshed;
      view.error = (correcting ? '已更正并保留原成绩。' : '已保存验收，本学员灯盘已更新。')+
        (changed.nextLight==='yellow'?'已安排一条次日专项复练。':'');
      window.dispatchEvent(new Event('mrxu-workbench-update'));
      draw(view);
    } catch (error) {
      if (view.panel === panel && isCurrent(view)) message(view,error.message);
    } finally {
      view.savingGrade = false;
      button.disabled = false;
    }
  }

  function render(root, options = {}) {
    if (options.demo) return renderDemo(root);
    const owner = api().getSessionAuth()?.accountId || api().getSessionAuth()?.studentId;
    if (current?.root === root && current.owner === owner && root.querySelector('.teacher-portal')) return;
    current = { root, owner, window:schedulePreference(owner),sequence:0, selected:'', loading:true, error:'' };
    const view=current;
    window.MrxuPreferences?.watch('agenda',root,range=>{
      if(!isCurrent(view)||view.window===range)return;
      // A background preference update must never redraw a form in progress.
      if(view.panel||view.selected||root.contains(document.activeElement)||
        document.querySelector('dialog[open]'))return false;
      view.window=range;
      try{localStorage.setItem(scheduleKey(view.owner),view.window);}catch{}
      draw(view);
    });
    void load(current);
  }

  async function openNoticeLesson(studentId, lessonId) {
    const view = current;
    if (!view || !isCurrent(view) || !studentId || !lessonId) return;
    await openLesson(view, studentId, lessonId);
    if (!isCurrent(view) || view.lessonId !== lessonId || view.selected !== studentId) return;
    const target = view.root.querySelector('[data-teacher-handout]');
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }

  window.MingshiV2Modules ||= {};
  window.MingshiV2Modules.ModuleTeacherPortal = { render, openNoticeLesson };
})();

;
/* frontend/modules/module-scene-assessment.js */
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
          ${canAskDeepTutor ? `<button type="button" class="v2-btn v2-btn-sm" data-assessment-deeptutor="${esc(row.qId)}">问 DeepTutor 深度解答</button>` : ''}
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

;
/* frontend/modules/module-dynamic-plan.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value);
  const shortcuts = [300, 350, 400, 450, 520];
  const learningAbilityLabels = {
    fast: '基础扎实／吸收较快 ×0.95',
    regular: '常规／接受能力一般 ×1.15',
    intensive: '极度薄弱／需反复磨练 ×1.30'
  };
  const seniorCombinations = {
    humanities: { label: '历史 + 地理 + 政治', keys: ['cn', 'math', 'en', 'hist', 'geo', 'politics'] },
    sciences: { label: '物理 + 化学 + 生物', keys: ['cn', 'math', 'en', 'phys', 'chem', 'bio'] }
  };
  const viewByScope = new Map();
  const basePath = '/api/plan';

  function request(path, options) {
    return api().requestJson(`${basePath}/${path}`, options);
  }

  function post(path, body) {
    return request(path, { method: 'POST', body, timeoutMs: 30000 });
  }

  function asNumber(value) {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function firstNumber(...values) {
    for (const value of values) {
      const number = asNumber(value);
      if (number !== null) return number;
    }
    return null;
  }

  function firstScore(...values) {
    const score = firstNumber(...values);
    return score === null ? null : Math.round(score);
  }

  function showNumber(value, unit = '') {
    const number = unit === '分' ? firstScore(value) : asNumber(value);
    return number === null ? '—' : `${number}${unit ? ` ${unit}` : ''}`;
  }

  const toast = (message, type = 'warn') => app()?.toast?.(message, type);
  const today = () => store().todayShanghaiIso();
  const isAdmin = () => app()?.getSession?.()?.role === 'admin';
  const loggedIn = () => Boolean(api().isLoggedIn() && !isAdmin() && app()?.getSession?.()?.studentId);
  const canEstimate = () => isAdmin() ? api().isLoggedIn() : loggedIn();
  const canWrite = state => loggedIn() && !state.scenePreview;
  const isStudent = () => app()?.getSession?.()?.role === 'student';
  const lockedTotalScore = () => isStudent() ? firstScore(app()?.getSession?.()?.lockedTargetScore) : null;

  function savedCalendarLocked(view) {
    if (!isStudent()) return false;
    const selected = view.draft.subject;
    return Boolean(view.plan?.planId && (selected === 'total' || planScope(view.plan) === selected) ||
      (view.plans || []).some(entry => selected === 'total' || planScope(entry.plan || entry) === selected));
  }

  function singleMembershipSubjects(state, account = app()?.getSession?.()) {
    if (!account || state.scenePreview) return null;
    if (Array.isArray(account.enrolledSubjects)) return new Set(account.enrolledSubjects);
    if (!account.scopedMembership) return null;
    const band = state.stage === 'art_culture' || (state.stage === 'senior' && account.gradeBand === 'art') ? 'art' : state.stage;
    const grants = (account.subscriptions || []).filter(item => item.allowedBand === band || item.allowedBand === 'all');
    if (!grants.length || grants.some(item => !item.allowedSubject && ['full_sprint', 'all_subjects'].includes(item.scopeType))) return null;
    return new Set(grants.map(item => item.allowedSubject).filter(Boolean));
  }

  function subjectIndex(state, granted) {
    const account = app()?.getSession?.();
    const weekend = state.activeScene === 'weekend_burst' || account?.user_scene === 'weekend_burst';
    const bound = state.sceneSubjects?.length ? state.sceneSubjects : account?.subjectKeys || [];
    const fallback = (window.MingshiV2Data?.SUBJECT_ORDER || {})[state.stage === 'art_culture' ? 'senior' : state.stage] || [];
    const subjects = store().getSubjectsForStage(state.stage)
      .filter(subject => granted ? granted.has(subject.key) : !weekend || bound.includes(subject.key));
    return subjects.map(subject => ({
      ...subject, maxScore: firstScore(subject.maxScore, fallback.find(item => item.key === subject.key)?.maxScore,
        state.stage === 'junior' ? ({ cn:120,math:120,en:120,phys:70,chem:50,politics:60,hist:60 })[subject.key]
          : ['cn','math','en'].includes(subject.key) ? 150 : 100)
    }));
  }

  function previousGoal(state) {
    const goal = state.goalPlanning?.[state.stage] || state.goalPlanning;
    return goal?.stage && goal.stage !== state.stage ? {} : goal || {};
  }

  function isSenior(state) {
    return state.stage === 'senior' || state.stage === 'art_culture';
  }

  function subjectsForCombo(subjects, combo) {
    return (seniorCombinations[combo]?.keys || []).filter(key => subjects.some(subject => subject.key === key));
  }

  const sum = values => values.reduce((total, value) => total + value, 0);

  function legacyLaneScores(rows, fraction, total, lowerBounds = {}) {
    const out = {};
    const entries = rows.flatMap(row => {
      const raw = fraction(row);
      if (raw === null) return [];
      const key = row.subjectKey;
      const low = lowerBounds[key] || 0;
      const high = firstScore(row.maxScore) ?? 750;
      out[key] = Math.min(high, Math.max(low, Math.floor(raw)));
      return [{ key, low, high, fraction: raw - Math.floor(raw), raw }];
    });
    let remaining = (firstScore(total) ?? Math.round(sum(entries.map(entry => entry.raw)))) - sum(Object.values(out));
    const ordered = [...entries].sort((a, b) => remaining < 0 ? a.fraction - b.fraction : b.fraction - a.fraction);
    while (remaining) {
      const direction = Math.sign(remaining);
      const next = ordered.filter(row => direction > 0 ? out[row.key] < row.high : out[row.key] > row.low);
      if (!next.length) break;
      for (const row of next) {
        out[row.key] += direction;
        remaining -= direction;
        if (!remaining) break;
      }
    }
    return out;
  }

  function defaultExamDate() {
    return `${Number(today().slice(0, 4)) + 1}-06-07`;
  }

  function draftFor(state, scope, subjects) {
    const goal = previousGoal(state);
    const track = String(goal.subjectCombo || goal.profile?.track || '');
    const combo = track.includes('物') || track === 'sciences' ? 'sciences' : 'humanities';
    const saved = { ...(goal.subjectScores || {}), ...(state.subjectBaselines?.[state.stage] || {}) };
    const baselines = Object.fromEntries(subjects.map(({ key }) => [key, firstScore(saved[key]?.current, saved[key]?.currentScore, saved[key]) ?? '']));
    return {
      subject: scope,
      combo,
      subjectKeys: isSenior(state) ? subjectsForCombo(subjects, combo) : subjects.map(subject => subject.key),
      baselines,
      targetScore: scope === 'total' ? firstScore(lockedTotalScore(), goal.targetScore, state.targetScoreTier) ?? '' : '',
      targets: {},
      manualTargets: new Set(),
      examDate: goal.examDate || goal.deadline || defaultExamDate(),
      learningAbility: 'regular',
      juniorMathMax: 120
    };
  }

  function planScope(plan) {
    if (plan?.subject) return plan.subject === 'all' ? 'total' : plan.subject;
    const subjects = plan?.subjects || plan?.config?.subjects;
    if (plan?.scope === 'single' && subjects?.length === 1) return subjects[0].subjectKey;
    if (plan?.config?.subject) return plan.config.subject === 'all' ? 'total' : plan.config.subject;
    return 'total';
  }

  function viewFor(state, fixedSubject = '') {
    const account = app()?.getSession?.();
    const owner = (account?.role === 'admin' ? account.accountId : account?.studentId || state.studentId) || 'guest';
    const granted = singleMembershipSubjects(state, account);
    const subjects = subjectIndex(state, granted);
    const preferred = subjects.find(item => item.key === state.selectedSubject)?.key || subjects[0]?.key || '';
    if (granted && !subjects.some(item => item.key === fixedSubject)) fixedSubject = subjects.length === 1 ? preferred : '';
    const key = [owner, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview), fixedSubject,
      granted ? [...granted].sort().join(',') : ''].join(':');
    if (!viewByScope.has(key)) {
      const subject = fixedSubject || (subjects.length === 1 ? preferred : 'total');
      const draft = draftFor(state, subject, subjects);
      if (granted) draft.subjectKeys = subjects.map(item => item.key);
      viewByScope.set(key, {
        key, owner, stage: state.stage, state, subjects, fixedSubject, singleMembership: Boolean(granted),
        draft,
        plan: undefined, progress: null, editing: false, message: '', error: ''
      });
    }
    const view = viewByScope.get(key);
    view.state = state;
    view.subjects = subjects;
    return view;
  }

  function updateInputFromPlan(view) {
    const { plan } = view;
    if (!plan || view.editing) return;
    const config = plan.config || plan;
    const draft = view.draft;
    const rows = config.subjects || plan.subjectPlans || [];
    const scope = planScope(plan);
    if ((view.fixedSubject && scope !== view.fixedSubject) ||
        (view.singleMembership && scope !== 'total' && !view.subjects.some(item => item.key === scope))) return;
    if (view.singleMembership && draft.subject === 'total' && scope !== 'total') {
      for (const entry of view.plans || []) {
        const lane = entry.plan || entry;
        const key = planScope(lane);
        if (!draft.subjectKeys.includes(key)) continue;
        draft.baselines[key] = firstScore(lane.startScore) ?? draft.baselines[key];
        draft.targets[key] = firstScore(lane.targetScore) ?? draft.targets[key];
      }
      return;
    }
    draft.subject = scope;
    const subjectKeys = rows.map(item => item.subjectKey).filter(Boolean);
    if (scope === 'total' && subjectKeys.length && !view.singleMembership) {
      draft.subjectKeys = subjectKeys;
      draft.combo = Object.keys(seniorCombinations).find(key => seniorCombinations[key].keys.length === subjectKeys.length &&
        seniorCombinations[key].keys.every(subject => subjectKeys.includes(subject))) || 'saved';
    }
    const start = firstScore(config.startScore, config.baselineTotal, plan.startScore);
    const target = firstScore(config.targetScore, config.targetTotal, plan.targetTotal, plan.targetScore);
    const starters = legacyLaneScores(rows, row => firstNumber(row.startScore, row.baselineScore, row.currentScore), start);
    Object.assign(draft.baselines, starters);
    Object.assign(draft.targets, legacyLaneScores(rows, row => firstNumber(row.targetScore), target, starters));
    if (scope !== 'total' && !rows.length) draft.baselines[scope] = start ?? draft.baselines[scope];
    draft.targetScore = target ?? draft.targetScore;
    draft.examDate = config.examDate || config.deadline || plan.examDate || plan.deadline || draft.examDate;
    draft.learningAbility = config.learningAbility || plan.learningAbility || plan.delivery?.learningAbility?.key || 'regular';
    if (view.stage === 'junior' && scope === 'math') draft.juniorMathMax = plan.maxScore === 150 ? 150 : 120;
    draft.manualTargets.clear();
  }

  function updateViews(view) {
    if (view.setupRoot?.isConnected) drawSetup(view);
    if (view.dashboardRoot?.isConnected) drawDashboard(view);
  }

  function syncProgress(view, result) {
    if (app()?.getSession?.()?.studentId === view.owner) store().syncDynamicPlans?.(result);
  }

  async function refresh(view, { force = false } = {}) {
    if (!loggedIn()) return;
    const scope = view.fixedSubject || view.dashboardSubject || (view.singleMembership ? view.draft.subject : 'total');
    if (view.loading && view.requestScope === scope) return view.loading;
    if (!force && view.activeScope === scope && view.lastRead && (Date.now() - view.lastRead < 4000)) return;
    view.requestScope = scope;
    const marker = (view.readSequence || 0) + 1;
    view.readSequence = marker;
    view.readError = '';
    view.loading = request(`progress?${new URLSearchParams({ stage: view.stage, subject: scope })}`)
      .then(result => {
        if (view.readSequence !== marker) return;
        view.plan = result.plan || null;
        view.plans = result.plans || view.plans || [];
        view.progress = result.progress || null;
        view.deliveryProgress = result.deliveryProgress || null;
        view.activeScope = scope;
        updateInputFromPlan(view);
        view.lastRead = Date.now();
        syncProgress(view, result);
      })
      .catch(error => {
        if (view.readSequence === marker) view.readError = error.message || '读取动态计划失败。';
      })
      .finally(() => {
        if (view.readSequence !== marker) return;
        view.loading = null;
        updateViews(view);
      });
    return view.loading;
  }

  function markEdited(view) {
    view.editRevision = (view.editRevision || 0) + 1;
    view.editing = true;
    view.preview = null;
    view.message = '';
    view.error = '';
  }

  function selectedSubjects(view) {
    const { draft } = view;
    const keys = draft.subject === 'total' ? draft.subjectKeys : [draft.subject];
    const index = new Map(view.subjects.map(item => [item.key, item]));
    return keys.map(key => index.get(key)).filter(Boolean);
  }

  function scoreRows(view) {
    const { draft } = view;
    const targetScore = firstScore(draft.targetScore);
    const juniorMath = view.stage === 'junior' && draft.subject === 'math';
    return selectedSubjects(view).map(row => ({ ...row, maxScore: juniorMath ? draft.juniorMathMax : row.maxScore,
      start: firstScore(draft.baselines[row.key]),
      target: draft.subject === 'total' ? firstScore(draft.targets[row.key]) : targetScore }));
  }

  function draftAssessment(view) {
    const { draft } = view;
    const rows = scoreRows(view);
    const startScore = sum(rows.map(row => row.start ?? 0));
    const maxScore = sum(rows.map(row => row.maxScore));
    const totalAllocated = sum(rows.map(row => row.target ?? 0));
    const grouped = view.singleMembership && draft.subject === 'total';
    const incomplete = rows.some(row => row.target === null);
    const targetScore = grouped ? incomplete ? null : totalAllocated : firstScore(draft.targetScore);
    const invalidStart = rows.find(row => row.start === null || row.start < 0 || row.start > row.maxScore);
    const invalidTarget = rows.find(row => row.target !== null && (row.target < row.start || row.target > row.maxScore));
    let scoreError = '';
    if (!rows.length) scoreError = '请至少选择一门科目。';
    else if (invalidStart) scoreError = `请填写${invalidStart.short || invalidStart.label}起步分（0–${invalidStart.maxScore}）。`;
    else if (!grouped && draft.subject === 'total' && targetScore !== null && targetScore < (lockedTotalScore() ?? 0)) scoreError = '已锁定的总目标须由教务审核调整。';
    else if ((!grouped || !incomplete) && (targetScore === null || targetScore <= startScore || targetScore > maxScore)) scoreError = `目标分须高于起步分 ${startScore}，且不超过 ${maxScore} 分。`;
    const allocationError = invalidTarget ? `${invalidTarget.short || invalidTarget.label}目标须介于起步分 ${invalidTarget.start} 与满分 ${invalidTarget.maxScore} 之间。`
      : incomplete ? grouped ? '请填写各报名学科的目标分。' : '请先智能拆解或填写各科目标。'
        : targetScore !== totalAllocated ? '各科目标之和须等于目标总分。' : '';
    const timingError = !draft.examDate || draft.examDate <= today() ? '请选择晚于今日的考试截止日。' : '';
    return { rows, startScore, targetScore, maxScore, totalAllocated, scoreError, allocationError, timingError };
  }

  function formPayload(view, model) {
    const { draft, state } = view;
    if (draft.subject !== 'total') {
      return {
        stage: state.stage,
        scope: 'single_subject',
        target_subject: draft.subject,
        current_score: model.startScore,
        target_score: model.targetScore,
        exam_date: draft.examDate,
        ability_level: draft.learningAbility,
        delivery: true,
        ...(view.stage === 'junior' && draft.subject === 'math' ? { juniorMathMax: draft.juniorMathMax } : {})
      };
    }
    return {
      stage: state.stage, subject: draft.subject, startScore: model.startScore, targetScore: model.targetScore,
      ...(view.singleMembership ? { scope: 'enrolled_subjects' } : {}),
      examDate: draft.examDate, delivery: true, learningAbility: draft.learningAbility,
      subjects: model.rows.map(row => ({ subjectKey: row.key, maxScore: row.maxScore, startScore: row.start,
        ...((view.singleMembership || draft.manualTargets.has(row.key)) && row.target !== null ? { targetScore: row.target } : {}) }))
    };
  }

  function previewStats(plan) {
    const feasibility = plan.feasibility || {};
    const capacity = plan.capacity || {};
    const workload = plan.workload || {};
    const plannedTasks = Array.isArray(plan.tasks) ? plan.tasks : [];
    const feasible = feasibility.feasible ?? feasibility.isFeasible ?? plan.feasible;
    const requirement = firstNumber(feasibility.requiredMinutes, workload.requiredMinutes, plan.requiredMinutes);
    return {
      feasible,
      upper: firstNumber(plan.maxFeasibleTargetScore, plan.recommendation?.targetScore, plan.scoreUpperBound,
        feasibility.maxAchievable, feasibility.maxFeasibleTarget, feasibility.highestAchievableTarget,
        capacity.maxAchievable, plan.maxAchievable, plan.highestAchievableTarget),
      requirement: feasible === false ? requirement : firstNumber(plan.estimatedMinutes, requirement),
      capacity: firstNumber(feasibility.availableMinutes, capacity.availableMinutes, plan.availableMinutes),
      nodes: firstNumber(workload.netNodes, workload.requiredNodes, plan.netNodes, plan.requiredNodes,
        Array.isArray(plan.tasks) ? new Set(plannedTasks.flatMap(task => task.nodeId || task.nodeIds || [])).size : null),
      questions: firstNumber(workload.netQuestions, workload.requiredQuestions, plan.netQuestions, plan.requiredQuestions,
        Array.isArray(plan.tasks) ? new Set(plannedTasks.flatMap(questionIds)).size : null),
      mastery: firstNumber(workload.masteryWorkItems, plan.masteryWorkItems,
        Array.isArray(plan.tasks) ? plannedTasks.reduce((total, task) => total + workItems(task).length, 0) : null),
      level: plan.tierLabel || plan.tierProfile?.label || feasibility.tierLabel || ''
    };
  }

  function pointRows(plan) {
    const subjects = plan.subjectPlans || plan.breakdown?.subjects || plan.subjects || [];
    return subjects.map(subject => ({
      label: subject.label || subject.subjectLabel || subject.subjectKey,
      baseline: firstNumber(subject.startScore, subject.baselineScore, subject.currentScore),
      target: firstNumber(subject.targetScore, subject.plannedScore),
      points: subject.questionSlots || subject.questionPoints || subject.examPoints || subject.scorePoints || subject.questionDistribution || []
    }));
  }

  function pointsMarkup(plan, state) {
    const rows = pointRows(plan);
    if (!rows.length) return '';
    const title = state.stage === 'junior' ? '按教材专题估算中考得分' : '高考题号得分分布';
    return `<details class="dyn-points" open><summary>${title}</summary>
      ${rows.map(row => `<details class="dyn-subject-points" ${rows.length === 1 ? 'open' : ''}><summary>${esc(row.label)} ${showNumber(row.baseline, '分')} → ${showNumber(row.target, '分')}</summary>
        ${Array.isArray(row.points) && row.points.length ? renderPaperPoints(row.points) : ''}</details>`).join('')}</details>`;
  }

  function renderPaperPoints(points) {
    const grouped = new Map();
    for (const [index, point] of points.entries()) {
      const key = point.qKey || index;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(point);
    }
    const label = point => point.title || point.label || point.questionLabel || [point.questionNo, point.subLabel].filter(Boolean).join(' ') || point.no || point.slot || point.type;
    const line = point => {
      const full = firstScore(point.fullScore, point.points, point.targetPoints, point.targetScore, point.plannedScore);
      const plan = firstScore(point.plannedScore, point.targetScore);
      const deferred = point.use === 'locked_gray';
      return `<span>${esc(label(point))} · ${showNumber(full, '分')}${deferred ? '（暂缓）' : ''}</span>
        ${!deferred && plan !== null && full !== null && plan < full ? `<small>计划拿 ${showNumber(plan, '分')}</small>` : ''}`;
    };
    return `<ul>${[...grouped.values()].map(group => {
      const point = group[0];
      if (group.length === 1) return `<li${point.qKey ? ` data-plan-paper-question="${esc(point.qKey)}"` : ''}>${line(point)}</li>`;
      const planned = group.reduce((total, part) => total + (firstScore(part.plannedScore) ?? 0), 0);
      const full = firstScore(point.questionFullScore) ?? group.reduce((total, part) => total + (firstScore(part.fullScore) ?? 0), 0);
      return `<li class="dyn-paper-question" data-plan-paper-question="${esc(point.qKey)}"><details><summary>${esc(point.paperQuestionTitle || point.questionNo || label(point))} · ${showNumber(full, '分')}${!planned ? '（暂缓）' : ''}</summary>
        <ul>${group.map(part => `<li>${line(part)}</li>`).join('')}</ul></details></li>`;
    }).join('')}</ul>`;
  }

  const deliveryPhases = [
    ['faceToFaceMinutes', '面授精讲'],
    ['soloMinutes', '靶向自学'],
    ['closedBookMinutes', '背诵复盘']
  ];

  const lessonQuestionPhases = [
    ['mother', '核心母题'], ['acceptance', '过关验收'], ['homework', '课后巩固'], ['review', '旧错回看']
  ];
  const lessonPhaseLabels = { ...Object.fromEntries(lessonQuestionPhases), stage_mock: '阶段模考' };

  function effortText(minutes) {
    const value = asNumber(minutes);
    if (value === null) return '—';
    const rounded = Math.max(0, Math.ceil(value));
    const hours = Math.floor(rounded / 60);
    const rest = rounded % 60;
    return hours ? `${hours} 小时${rest ? ` ${rest} 分钟` : ''}` : `${rest} 分钟`;
  }

  function deliveryWarnings(delivery) {
    if (!Array.isArray(delivery.workloadWarnings)) return [];
    return delivery.workloadWarnings.map(row => typeof row === 'string' ? row : row?.message).filter(Boolean);
  }

  function deliveryEffortMarkup(delivery, state) {
    if (!delivery) return '';
    const warnings = deliveryWarnings(delivery);
    const daily = firstNumber(delivery.requiredDailyMinutes);
    const actualDaily = firstNumber(delivery.physicalRequiredDailyMinutes, daily);
    const limit = firstNumber(delivery.dailyLimit);
    const relativeLoad = limit > 0 && actualDaily !== null ? actualDaily / limit : null;
    const overloaded = relativeLoad > 1;
    const rating = overloaded ? '超负荷' : relativeLoad === null ? '待评估' : relativeLoad >= .75 ? '紧凑' : '有余量';
    const allocation = delivery.allocation || {};
    const total = asNumber(delivery.requiredMinutes);
    const reserve = asNumber(delivery.mockMinutes);
    const formulaLessons = asNumber(delivery.timeLessonCount);
    const chinese = (delivery.subjectSummaries || []).find(course => course.chineseTrack);
    return `<section class="dyn-delivery-effort" data-dynamic-delivery-effort>
      <div class="dyn-planning-bills">
        <article><h4>总需用小时数</h4><strong>${effortText(total)}</strong>
          ${delivery.prerequisiteMinutes > 0 ? `<p data-dynamic-prerequisite-time>含初中关联知识补充 ${effortText(delivery.prerequisiteMinutes)}</p>` : ''}
          ${reserve > 0 ? `<p>${delivery.mockCount > 0 ? `含 ${delivery.mockCount} 次阶段模考，共 ` : '含阶段测评 '}${effortText(reserve)}</p>` : ''}</article>
        <article data-dynamic-required-daily><h4>日均净学习时间</h4><strong>${showNumber(daily, '分钟')}</strong>
          <p>${showNumber(delivery.effectiveDays, '个有效学习日')}${actualDaily !== daily && actualDaily !== null ? ` · 按完整课表日均 ${showNumber(actualDaily, '分钟')}` : ''}</p></article>
        <article class="dyn-bill-distribution"><h4>净学习时长分配</h4>
          <dl class="dyn-delivery-split">${deliveryPhases.map(([key, label]) => {
            const minutes = asNumber(allocation[key]);
            const share = total > 0 && minutes !== null ? `<span>${Math.round(minutes * 100 / total)}%</span> ` : '';
            return `<div><dt>${share}${label}</dt><dd>${effortText(minutes)}</dd></div>`;
          }).join('')}</dl>
          <p data-dynamic-lesson-count><strong>${showNumber(delivery.lessonCount, '节')}</strong> × 2 小时面授${formulaLessons !== null && formulaLessons !== delivery.lessonCount ? ` · 按学科工作量估算 ${formulaLessons} 节，已按专题编排` : ''}</p>
          ${chinese ? `<p data-dynamic-chinese-track>语文 ${esc(chinese.chineseTrack.label)} · ${showNumber(chinese.lessonCount,'节面授')} · 每有效学习日 ${effortText(chinese.chineseTrack.dailyMinutes)}过关包</p>` : ''}
          ${deliveryQuestionMarkup(delivery) || ''}${lessonBindingsMarkup(delivery.phaseBindings || delivery.questionTotals)}
          ${curriculumMarkup(delivery, state)}
        </article>
        <article class="dyn-bill-pace" data-pace="${overloaded ? 'overload' : 'normal'}"><h4>节奏强度评级</h4><strong>${rating}</strong>
          ${limit > 0 ? `<p>每日学习上限 ${showNumber(limit, '分钟')}</p>` : ''}</article>
      </div>
      ${warnings.length || overloaded ? `<aside class="dyn-risk dyn-delivery-warning" data-dynamic-overload role="alert">
        <h4>学习负荷预警</h4>${warnings.length ? `<ul>${warnings.map(message => `<li>${esc(message)}</li>`).join('')}</ul>` :
          `<p>每日所需 ${effortText(actualDaily)}，超过 ${effortText(limit)} 的建议上限。请延后截止日期或调整目标分。</p>`}
      </aside>` : ''}
    </section>`;
  }

  function deliveryQuestionCounts(source = {}) {
    const counts = source.questionTotals?.total || source.questionTotals || source.questions || source;
    return {
      target: firstNumber(counts.required, counts.target, counts.requested, source.requiredQuestionCount),
      available: firstNumber(counts.bound, counts.available, counts.actual, counts.assigned, source.actualQuestionCount),
      missing: firstNumber(counts.shortfall, counts.missing, counts.gap, source.missingQuestionCount)
    };
  }

  function deliveryQuestionMarkup(source) {
    const counts = deliveryQuestionCounts(source);
    if (Object.values(counts).every(value => value === null)) return '';
    return `<span data-dynamic-question-coverage>计划 ${showNumber(counts.target, '题')} · 已匹配 ${showNumber(counts.available, '题')} · 缺口 ${showNumber(counts.missing, '题')}</span>`;
  }

  function lessonBindingsMarkup(bindings) {
    if (!bindings) return '';
    const phases = lessonQuestionPhases.map(([key, label]) => [key === 'mother' && !bindings.mother ? 'inClass' : key, label]);
    return `<ul class="dyn-lesson-bindings">${phases.flatMap(([key, label]) => bindings[key]
      ? [`<li><strong>${label}</strong>${deliveryQuestionMarkup(bindings[key])}</li>`] : []).join('')}</ul>`;
  }

  function lessonRows(delivery) {
    return (delivery?.lessons || []).map((lesson, index) => ({ ...lesson, ordinal: lesson.lessonNumber || lesson.ordinal || lesson.lessonNo || index + 1 }));
  }

  function lessonTitle(lesson, state) {
    return `第 ${lesson.ordinal} 节 · ${lesson.subjectLabel || store().getSubjectShortLabel(state.stage, lesson.subjectKey) || '面授讲解'}`;
  }

  function curriculumMarkup(delivery, state) {
    const lessons = lessonRows(delivery);
    if (!lessons.length) return '';
    const clusters = (delivery.subjectSummaries || []).flatMap(summary => summary.topicClusters || []);
    return `<details class="dyn-points" data-dynamic-lesson-curriculum><summary>查看面授课程纲要（${lessons.length} 节）</summary>
      ${clusters.length ? `<p data-dynamic-topic-clusters>${clusters.length} 个核心得分专题 · ${clusters.map(cluster => esc(cluster.title || cluster.label)).join('、')}</p>` : ''}
      <ol class="dyn-curriculum-list">${lessons.map(lesson => `<li>
        <strong>${esc(lessonTitle(lesson, state))}</strong>
        <span>${esc(lesson.date || '待排日期')} · ${effortText(lesson.minutes || 120)}</span>
        ${lesson.chineseTrack ? `<p>${esc(lesson.chineseTrack.label)}${lesson.chineseFocus?.length ? ` · ${esc(lesson.chineseFocus.join('、'))}` : ''}</p>` : ''}
        ${lesson.prerequisites?.length ? `<p data-dynamic-foundation-lesson>课前 15 分钟地基唤醒 · ${lesson.prerequisites.map(row => esc(row.title)).join('、')}</p>` : ''}
        ${lesson.stageMock ? `<p>第 ${lesson.stageMock.ordinal} 次阶段模考 · ${esc(lesson.stageMock.date || '待排日期')} · ${effortText(lesson.stageMock.minutes)}</p>` : ''}
        <ul>${(lesson.topics || []).map(topic => `<li>${esc([topic.chapterTitle, topic.nodeTitle].filter(Boolean).join(' · '))}${topic.revisit ? ' · 复讲巩固' : ''}</li>`).join('')}</ul>
        ${lessonBindingsMarkup(lesson.phaseBindings)}
      </li>`).join('')}</ol></details>`;
  }

  function previewBreakdown(plan) {
    const rows = plan.subjectPlans || [];
    if (!rows.length) return '';
    const deliveryBySubject = new Map((plan.delivery?.subjectSummaries || []).map(row => [row.subjectKey, row]));
    return `<div class="dyn-workload-grid" aria-label="各科训练量">${rows.map(row => {
      const gain = firstScore(row.requiredGain, Number(row.targetScore) - Number(row.startScore));
      const details = deliveryBySubject.get(row.subjectKey) || row;
      return `<div><strong>${esc(row.label || row.subjectKey)} · ${showNumber(row.targetScore, '分')}</strong>
        <span>${gain === null ? '提升待测算' : `提升 ${showNumber(gain, '分')}`} · ${showNumber(firstNumber(row.netNodes, row.plannedTaskCount), '考点')}
          · ${showNumber(firstNumber(row.netQuestions, row.netQuestionCount, row.targetQuestionCount), '题')}
          ${asNumber(row.masteryWorkItems) > 0 ? ` · ${showNumber(row.masteryWorkItems, '项学习核验')}` : ''}
          · ${effortText(firstNumber(details.requiredMinutes, row.estimatedMinutes, row.plannedMinutes))}</span>
          ${plan.delivery && asNumber(details.lessonCount) !== null ? `<span>${showNumber(details.lessonCount, '节面授')} · 日均 ${effortText(details.requiredDailyMinutes)}</span>` : ''}
          ${plan.delivery ? deliveryQuestionMarkup(details) || lessonBindingsMarkup(details.phaseBindings || details.questionTotals) : ''}</div>`;
    }).join('')}</div>`;
  }

  function previewSchedule(plan) {
    const workDays = (plan.delivery?.dailySchedule || []).filter(day => day.date && firstNumber(day.usedMinutes, day.minutes) > 0);
    if (workDays.length) return `<details class="dyn-points" data-dynamic-schedule><summary>查看每日落实时间表（${workDays.length} 个学习日）</summary>
      <table class="dyn-compare-table dyn-schedule-table"><thead><tr><th scope="col">日期</th><th scope="col">面授</th><th scope="col">练习 / 背诵</th><th scope="col">学习时长</th></tr></thead><tbody>
      ${workDays.map(day => {
        const passSections = (day.dailyPasses || []).flatMap(pass => pass.sections || []);
        const practice = new Set([...(day.practice || []),...passSections].flatMap(row => row.questionIds || []));
        const recall = new Set([...(day.recitations || []),...passSections].flatMap(row => row.itemIds || []));
        return `<tr><th scope="row">${esc(day.date)}</th><td>${(day.lessonIds || []).length} 节</td><td>${practice.size} 题 · ${recall.size} 项</td>
          <td>${effortText(firstNumber(day.usedMinutes, day.minutes))}</td></tr>`;
      }).join('')}</tbody></table></details>`;
    const days = new Map();
    const dayFor = date => {
      if (!days.has(date)) days.set(date, { dueTopics: 0, questions: 0, activities: 0, minutes: 0 });
      return days.get(date);
    };
    for (const task of plan.tasks || []) {
      if (!task.plannedDate || ['gray', 'locked_gray'].includes(task.status)) continue;
      const dueDay = dayFor(task.plannedDate);
      dueDay.dueTopics++;
      dueDay.questions += questionIds(task).length;
      dueDay.activities += workItems(task).length;
      for (const slice of timeSlices(task)) dayFor(slice.date).minutes += slice.minutes;
    }
    if (!days.size) return '';
    return `<details class="dyn-points" data-dynamic-schedule><summary>查看每日训练时间表（${days.size} 个学习日）</summary>
      <table class="dyn-compare-table dyn-schedule-table"><thead><tr><th scope="col">日期</th><th scope="col">应完成考点</th><th scope="col">应做题 / 核验</th><th scope="col">时间</th></tr></thead>
      <tbody>${[...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, day]) => `<tr><th scope="row">${esc(date)}</th><td>${day.dueTopics}</td><td>${day.questions} 题${day.activities ? ` · ${day.activities} 项` : ''}</td><td>${day.minutes} 分钟</td></tr>`).join('')}</tbody></table></details>`;
  }

  function previewMarkup(view) {
    const { plan, previewToken } = view.preview || {};
    if (!plan) return '';
    const result = previewStats(plan);
    const state = result.feasible === false ? 'alert' : 'ready';
    const baseline = draftAssessment(view).startScore;
    const attainable = firstScore(result.upper) ?? baseline;
    const safeTarget = result.upper === null ? baseline : Math.floor(result.upper);
    const locked = savedCalendarLocked(view);
    const canConfirm = previewToken && canWrite(view.state);
    const message = plan.delivery ? (result.feasible === false ? plan.feasibility?.message || '当前截止日期前无法排下全部训练。可延后日期或调整目标后重新评估。'
      : `可按以下时长与课次安排学习。${canConfirm ? '确认后生成课表和落实任务。' : ''}`)
      : result.feasible === false
      ? `按当前每日可用时间与剩余天数测算，稳步可达成最高目标约为 ${attainable} 分，建议适当增加每日学习时间或调整目标分`
      : '可以在当前学习时间内安排此目标所需的练习与学习任务。';
    return `<section class="dyn-preview dyn-${state}" aria-live="polite">
      <h3>可行性评估</h3>
      <p>${esc(locked ? '课次日历和目标已锁定，教务可审核调整。' : message)}</p>
      ${deliveryEffortMarkup(plan.delivery, view.state)}
      <details class="dyn-points"><summary>查看各科得分与任务明细</summary><dl class="dyn-metrics">
        <div><dt>最高可实现目标</dt><dd>${showNumber(attainable, '分')}</dd></div>
        <div><dt>需用 / 可用学习时间</dt><dd>${showNumber(result.requirement)} / ${showNumber(result.capacity, '分钟')}</dd></div>
        <div><dt>净增量考点与任务</dt><dd>${showNumber(result.nodes, '考点')} · ${showNumber(result.questions, '题')}${result.mastery ? ` · ${showNumber(result.mastery, '项学习核验')}` : ''}</dd></div>
        ${result.level ? `<div><dt>目标档位</dt><dd>${esc(result.level)}</dd></div>` : ''}
      </dl>
      ${previewBreakdown(plan)}</details>
      <div class="dyn-actions">
        ${canConfirm ? `<button type="button" class="v2-btn v2-btn-primary" data-dynamic-confirm
          ${view.saving || locked || result.feasible === false ? 'disabled' : ''}>
          ${view.saving ? '正在保存…' : '确认生成排课与每日任务'}</button>` : ''}
        ${!locked && result.feasible === false && safeTarget > baseline && !view.draft.manualTargets.size
          ? `<button type="button" class="v2-btn" data-dynamic-cap="${safeTarget}">改用 ${safeTarget} 分</button>` : ''}
      </div>
      ${previewSchedule(plan)}
      ${pointsMarkup(plan, view.state)}
    </section>`;
  }

  function currentSetupError(view) {
    const model = draftAssessment(view);
    return model.scoreError || model.allocationError || model.timingError;
  }

  function setupBusy(view) {
    return view.suggesting || view.generating || view.saving;
  }

  function scoreInput(attribute, key, label, value, { min = 0, max } = {}) {
    return `<label>${esc(label)}<input ${attribute}="${esc(key)}" class="v2-input" type="number" inputmode="numeric"
      min="${min}" max="${esc(max)}" step="1" value="${esc(value)}"></label>`;
  }

  function wholeScoreInput(field) {
    const integer = firstScore(field.value);
    if (integer !== null && field.value !== String(integer)) field.value = String(integer);
    return integer ?? '';
  }

  function updateSetupIndicators(view, model = draftAssessment(view)) {
    const { draft, setupRoot: root } = view;
    const baselineTotal = root.querySelector('[data-dynamic-baseline-total]');
    if (baselineTotal) baselineTotal.textContent = `${model.startScore} / ${model.maxScore} 分`;
    const enrolledTotals = root.querySelector('[data-dynamic-enrolled-totals]');
    if (enrolledTotals) enrolledTotals.textContent = `报名学科满分 ${model.maxScore} 分 · 起步合计 ${model.startScore} 分 · 目标合计 ${model.targetScore ?? '—'} 分`;
    const netGain = root.querySelector('[data-dynamic-net-gain]');
    if (netGain) netGain.textContent = model.scoreError ? '—' : `${model.targetScore - model.startScore} 分`;
    const balance = root.querySelector('[data-dynamic-target-balance]');
    if (balance) {
      const gap = (model.targetScore ?? 0) - model.totalAllocated;
      balance.textContent = `已分配 ${model.totalAllocated} / ${model.targetScore ?? '—'} 分${gap > 0 ? ` · 尚差 ${gap} 分` : gap < 0 ? ` · 超出 ${-gap} 分` : model.allocationError ? '' : ' · 已平衡'}`;
      balance.dataset.balanced = String(!model.allocationError && model.targetScore !== null);
    }
    const suggestion = root.querySelector('[data-dynamic-suggest]');
    if (suggestion) suggestion.disabled = Boolean(setupBusy(view) || !canEstimate() || model.scoreError);
    const evaluate = root.querySelector('[data-dynamic-evaluate]');
    evaluate.disabled = Boolean(setupBusy(view) || !canEstimate() || model.scoreError || model.allocationError || model.timingError);
    const guidance = root.querySelector('[data-dynamic-guidance]');
    guidance.textContent = model.scoreError || model.allocationError || model.timingError;
    root.querySelectorAll('[data-dynamic-score]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.dynamicScore) === Number(draft.targetScore)));
    });
  }

  function editSetup(view) {
    markEdited(view);
    view.setupRoot.querySelector('.dyn-preview')?.remove();
    const status = view.setupRoot.querySelector('[data-dynamic-status]');
    status.hidden = true;
    status.textContent = '';
  }

  function clearFlexibleTargets(draft) {
    draft.targets = Object.fromEntries([...draft.manualTargets].map(key => [key, draft.targets[key]]));
  }

  async function fillBaselines(view, trigger) {
    const keys = selectedSubjects(view).map(row => row.key);
    const evidence = store().getColdStartSubjectScores?.(view.stage, keys) || {};
    const mock = window.MingshiV2Components?.ArtMock;
    let unavailable = false;
    if (mock?.artStudent(view.state)) {
      trigger.disabled = true;
      const owner = mock.authKey();
      try {
        const { scores } = await mock.request('placement');
        if (!view.setupRoot?.isConnected || !trigger.isConnected || mock.authKey() !== owner) return;
        for (const key of keys) {
          if (scores?.[key] && (!evidence[key] || Date.parse(scores[key].assessedAt) >= Date.parse(evidence[key].assessedAt))) {
            evidence[key] = scores[key];
          }
        }
      } catch (_) {
        if (!view.setupRoot?.isConnected || !trigger.isConnected || mock.authKey() !== owner) return;
        unavailable = true;
      } finally { trigger.disabled = false; }
    }
    const blanks = selectedSubjects(view).filter(row => asNumber(view.draft.baselines[row.key]) === null);
    editSetup(view);
    let count = 0;
    for (const row of blanks) {
      const data = evidence[row.key];
      const current = asNumber(data?.current);
      const max = asNumber(data?.max);
      if (current === null || !max || current < 0 || current > max) continue;
      view.draft.baselines[row.key] = Math.round(current / max * row.maxScore);
      count++;
    }
    view.message = count ? `已按冷启动测评填入 ${count} 科起步分。未评估或已填写的科目保留原值。`
      : blanks.length ? '空白科目暂无可用测评。可先做冷启动快测、模考定级或直接填写起步分。' : '已填写的起步分已保留。';
    if (unavailable && blanks.length) view.message += ' 暂时无法读取真题定级成绩。';
    drawSetup(view);
    if (count) scheduleSuggestion(view);
  }

  function setTotalTarget(view, score) {
    view.draft.targetScore = firstScore(score) ?? '';
    clearFlexibleTargets(view.draft);
    editSetup(view);
  }

  function drawSetup(view) {
    const root = view.setupRoot;
    if (!root?.isConnected) return;
    const { draft, state, subjects } = view;
    const previousFocus = root.contains(document.activeElement) && !document.activeElement.closest('[data-dynamic-converter]')
      ? document.activeElement : null;
    const focusField = previousFocus?.dataset.dynamicBaseline !== undefined
      ? `[data-dynamic-baseline="${CSS.escape(previousFocus.dataset.dynamicBaseline)}"]`
      : previousFocus?.dataset.dynamicLaneTarget !== undefined
        ? `[data-dynamic-lane-target="${CSS.escape(previousFocus.dataset.dynamicLaneTarget)}"]`
        : previousFocus?.name ? `[name="${CSS.escape(previousFocus.name)}"]` : '';
    const disabled = setupBusy(view);
    const model = draftAssessment(view);
    const multi = draft.subject === 'total';
    const grouped = multi && view.singleMembership;
    const fullTotal = multi && !grouped;
    const quickScores = multi ? shortcuts : model.maxScore === 100 ? [50,60,75,85] : [0.4, 0.6, 0.75, 0.9].map(ratio => Math.round(model.maxScore * ratio));
    const juniorMath = state.stage === 'junior' && draft.subject === 'math';
    const comboOptions = draft.combo === 'saved' ? { ...seniorCombinations, saved: { label: '已保存的选科' } } : seniorCombinations;
    const configuredOptions = Object.entries(comboOptions).filter(([key]) => key === 'saved' || subjectsForCombo(subjects, key).length === 6);
    const converter = fullTotal && view.setupOptions?.mountConverter;
    root.innerHTML = `<section class="v2-card dyn-panel dyn-setup" data-dynamic-setup aria-label="学情起点与目标分规划总台">
      <header class="dyn-head"><div><h2>学情起点与目标分规划总台</h2></div>
        ${view.plan ? `<span class="dyn-status-pill">已保存 · 目标 ${showNumber(view.plan.targetScore, '分')}</span>` : ''}
      </header>
      ${savedCalendarLocked(view) ? '<p class="dyn-message">已保存的目标与课次日历由教务审核调整。</p>' : ''}
      <form data-dynamic-form novalidate>
        <fieldset class="dyn-step" ${disabled ? 'disabled' : ''}>
          <legend>第一步 · 录入学情起点</legend>
          <div class="dyn-fields">
            ${view.fixedSubject ? (view.singleMembership ? `<span>单科爆破（${esc(subjects[0]?.short || subjects[0]?.label)}）</span>` : '') : `<label>规划范围<select name="subject" class="v2-select">
              ${subjects.length > 1 ? `<option value="total"${multi ? ' selected' : ''}>${view.singleMembership ? '已报名科目组合' : '全科总分'}</option>` : ''}
              ${subjects.map(item => `<option value="${esc(item.key)}"${draft.subject === item.key ? ' selected' : ''}>单科爆破（${esc(item.short || item.label)}）</option>`).join('')}
            </select></label>`}
            ${fullTotal && isSenior(state) && configuredOptions.length ? `<label>高考选科组合<select name="combo" class="v2-select">
              ${configuredOptions.map(([key, row]) => `<option value="${key}"${draft.combo === key ? ' selected' : ''}>${row.label}</option>`).join('')}</select></label>` : ''}
            ${juniorMath ? `<label>数学卷面满分<select name="juniorMathMax" class="v2-select">
              ${[120,150].map(max => `<option value="${max}"${draft.juniorMathMax === max ? ' selected' : ''}>${max} 分</option>`).join('')}</select></label>` : ''}
          </div>
          ${fullTotal && !isSenior(state) ? `<details class="dyn-total-subjects" data-dynamic-junior-subjects${view.juniorSubjectsOpen ? ' open' : ''}>
            <summary>中考计入科目</summary><div class="dyn-subject-checks">${subjects.map(item => `<label><input type="checkbox"
              name="totalSubject" value="${esc(item.key)}"${draft.subjectKeys.includes(item.key) ? ' checked' : ''}>${esc(item.short || item.label)}</label>`).join('')}</div></details>` : ''}
          <div class="dyn-fields dyn-scores">${model.rows.map(row => scoreInput('data-dynamic-baseline', row.key,
            `${row.short || row.label}起步分 / ${row.maxScore}`, draft.baselines[row.key], { max: row.maxScore })).join('')}</div>
          <div class="dyn-actions dyn-score-summary">${fullTotal ? '<strong>起步总分 <output data-dynamic-baseline-total aria-live="polite"></output></strong>' : ''}
            <button type="button" class="v2-btn v2-btn-sm" data-dynamic-cold-fill>用冷启动测评填分</button></div>
        </fieldset>
        <fieldset class="dyn-step" ${disabled ? 'disabled' : ''}>
          <legend>第二步 · 设定与分配目标分</legend>
          ${grouped ? '' : `<div class="dyn-fields dyn-target-control"><label>${multi ? '目标总分' : '单科目标分'}
            <input class="v2-input" name="targetScore" type="number" min="${multi ? lockedTotalScore() ?? 0 : 0}" max="${model.maxScore}" step="1" inputmode="numeric" value="${esc(draft.targetScore)}"></label>
            <div class="dyn-shortcuts" role="group" aria-label="目标分快捷档位">${quickScores.filter(score => score > 0 && score <= model.maxScore).map(score =>
              `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-score="${score}">${score} 分</button>`).join('')}</div>
          </div>`}
          ${converter ? '<div data-dynamic-converter></div>' : ''}
          ${multi ? `${fullTotal ? `<div class="dyn-actions dyn-score-summary">
            <button type="button" class="v2-btn v2-btn-sm" data-dynamic-suggest>${view.suggesting ? '正在拆分…' : '智能拆解各科目标'}</button>
            <output class="dyn-balance" data-dynamic-target-balance aria-live="polite"></output></div>` : ''}
            <div class="dyn-fields dyn-scores">${model.rows.map(row => scoreInput('data-dynamic-lane-target', row.key,
              `${row.short || row.label}目标分 / ${row.maxScore}`, draft.targets[row.key], { min: row.start ?? 0, max: row.maxScore })).join('')}</div>
            ${grouped ? '<p><output data-dynamic-enrolled-totals aria-live="polite"></output></p><p>预计净提分 <output data-dynamic-net-gain aria-live="polite"></output></p>' : ''}`
            : '<p>预计净提分 <output data-dynamic-net-gain aria-live="polite"></output></p>'}
        </fieldset>
        <fieldset class="dyn-step" ${disabled ? 'disabled' : ''}>
          <legend>第三步 · 按考试截止日测算</legend>
          <div class="dyn-fields">
            <label>考试截止日<input class="v2-input" name="examDate" type="date" min="${esc(today())}" value="${esc(draft.examDate)}"></label>
            <label>学员接受能力<select name="learningAbility" class="v2-select">
              ${Object.entries(learningAbilityLabels).map(([key, label]) => `<option value="${key}"${draft.learningAbility === key ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
          </div>
          <p class="dyn-message">按目标分和剩余学习日倒推总时长、每日净学习时长和面授课次。</p>
          <div class="dyn-actions"><button type="submit" class="v2-btn v2-btn-primary" data-dynamic-evaluate>${view.generating ? '正在评估…' : '测算用时与课次'}</button></div>
          ${!canEstimate() ? '<p class="dyn-message">登录后可拆分目标并保存训练计划。</p>' : ''}
          <p class="dyn-message" data-dynamic-guidance></p>
        </fieldset>
      </form>
      <p data-dynamic-status class="dyn-message${view.error ? ' dyn-error' : ''}" role="status"${view.error || view.message ? '' : ' hidden'}>${esc(view.error || view.message)}</p>
      ${view.plan ? `<div class="dyn-actions dyn-next" aria-label="前往下一步">
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-next="lights">② 摸底定级与灯盘</button>
        <button type="button" class="v2-btn v2-btn-sm${view.message && !view.error ? ' v2-btn-primary' : ''}" data-dynamic-next="daily">③ 今日任务与讲义</button>
      </div>` : ''}
      ${previewMarkup(view)}
    </section>`;
    const form = root.querySelector('[data-dynamic-form]');
    const junior = root.querySelector('[data-dynamic-junior-subjects]');
    junior?.addEventListener('toggle', () => { if (junior.isConnected) view.juniorSubjectsOpen = junior.open; });
    form.addEventListener('input', event => {
      const field = event.target;
      if (field.closest('[data-dynamic-converter]')) return;
      const { dynamicBaseline, dynamicLaneTarget } = field.dataset;
      if (dynamicBaseline !== undefined) draft.baselines[dynamicBaseline] = wholeScoreInput(field);
      else if (dynamicLaneTarget !== undefined) {
        draft.targets[dynamicLaneTarget] = wholeScoreInput(field);
        if (field.value === '') draft.manualTargets.delete(dynamicLaneTarget);
        else draft.manualTargets.add(dynamicLaneTarget);
      } else if (field.name === 'targetScore') {
        draft.targetScore = wholeScoreInput(field);
        clearFlexibleTargets(draft);
        root.querySelectorAll('[data-dynamic-lane-target]').forEach(input => {
          if (!draft.manualTargets.has(input.dataset.dynamicLaneTarget)) input.value = '';
        });
      } else if (field.name === 'examDate') draft.examDate = field.value;
      else return;
      editSetup(view);
      updateSetupIndicators(view);
      if (dynamicLaneTarget === undefined) scheduleSuggestion(view);
    });
    form.addEventListener('change', event => {
      const field = event.target;
      if (field.name === 'subject') {
        view.targetByScope ||= new Map();
        view.targetByScope.set(draft.subject, draft.targetScore);
        draft.subject = field.value;
        draft.targetScore = view.targetByScope.get(field.value) ?? '';
      } else if (field.name === 'combo') {
        draft.combo = field.value;
        draft.subjectKeys = subjectsForCombo(subjects, field.value);
        clearFlexibleTargets(draft);
      } else if (field.name === 'totalSubject') {
        draft.subjectKeys = [...form.querySelectorAll('[name=totalSubject]:checked')].map(item => item.value);
        clearFlexibleTargets(draft);
      } else if (field.name === 'learningAbility') {
        draft.learningAbility = field.value;
      } else if (field.name === 'juniorMathMax') {
        draft.juniorMathMax = Number(field.value);
        if (firstScore(draft.targetScore) > draft.juniorMathMax) draft.targetScore = '';
        if (firstScore(draft.baselines.math) > draft.juniorMathMax) draft.baselines.math = '';
      } else return;
      editSetup(view);
      drawSetup(view);
      if (field.name === 'subject' && view.singleMembership) {
        view.dashboardSubject = '';
        void refresh(view);
      }
      scheduleSuggestion(view);
    });
    root.querySelectorAll('[data-dynamic-score]').forEach(button => button.addEventListener('click', () => {
      form.elements.targetScore.value = button.dataset.dynamicScore;
      form.elements.targetScore.dispatchEvent(new Event('input', { bubbles: true }));
      form.elements.targetScore.focus();
    }));
    root.querySelector('[data-dynamic-cold-fill]').addEventListener('click', event => void fillBaselines(view, event.currentTarget));
    root.querySelector('[data-dynamic-suggest]')?.addEventListener('click', () => suggest(view));
    form.addEventListener('submit', event => { event.preventDefault(); generate(view); });
    root.querySelector('[data-dynamic-confirm]')?.addEventListener('click', () => confirm(view));
    root.querySelector('[data-dynamic-cap]')?.addEventListener('click', event => {
      setTotalTarget(view, event.currentTarget.dataset.dynamicCap);
      if (multi) suggest(view);
      else generate(view);
    });
    root.querySelectorAll('[data-dynamic-next]').forEach(button => button.addEventListener('click', () => app()?.navigateModule?.(button.dataset.dynamicNext)));
    if (converter) converter(root.querySelector('[data-dynamic-converter]'), {
      getBaseline: () => draftAssessment(view).startScore,
      onApply: score => {
        setTotalTarget(view, score);
        drawSetup(view);
        root.querySelector('[name=targetScore]')?.focus();
        scheduleSuggestion(view);
      }
    });
    updateSetupIndicators(view, model);
    if (focusField) root.querySelector(focusField)?.focus({ preventScroll: true });
  }

  function adoptAllocation(view, rows) {
    const byKey = new Map(rows.map(row => [row.subjectKey, firstScore(row.targetScore)]));
    const active = selectedSubjects(view);
    if (active.some(row => byKey.get(row.key) == null)) throw new Error('系统返回的目标分配不完整。');
    const changed = active.some(row => byKey.get(row.key) !== firstScore(view.draft.targets[row.key]));
    for (const row of active) {
      const score = byKey.get(row.key);
      if (view.draft.manualTargets.has(row.key) && score !== firstScore(view.draft.targets[row.key])) {
        throw new Error('系统返回的分配与手动目标不同，请重新评估。');
      }
    }
    for (const row of active) view.draft.targets[row.key] = byKey.get(row.key);
    return changed;
  }

  function scheduleSuggestion(view) {
    clearTimeout(view.suggestionTimer);
    const model = draftAssessment(view);
    if (view.singleMembership || view.draft.subject !== 'total' || !model.allocationError || model.scoreError || setupBusy(view) || !canEstimate()) return;
    view.suggestionTimer = setTimeout(() => {
      if (view.setupRoot?.isConnected) suggest(view, { automatic: true });
    }, 400);
  }

  async function suggest(view, { automatic = false } = {}) {
    if (setupBusy(view) || !canEstimate()) return;
    const model = draftAssessment(view);
    view.error = model.scoreError;
    if (view.error) return drawSetup(view);
    clearTimeout(view.suggestionTimer);
    const requestId = (view.suggestionRequestId || 0) + 1;
    const editRevision = view.editRevision;
    view.suggestionRequestId = requestId;
    const isCurrent = () => view.suggestionRequestId === requestId && view.editRevision === editRevision;
    view.preview = null;
    view.editing = true;
    if (!automatic) {
      view.message = '';
      view.suggesting = true;
      drawSetup(view);
    }
    try {
      const { suggestion } = await post('generate', { ...formPayload(view, model), suggestOnly: true });
      if (!isCurrent()) return;
      if (!Array.isArray(suggestion?.subjects)) throw new Error('未收到各科目标分配。');
      adoptAllocation(view, suggestion.subjects);
      view.message = '已填入建议目标，各科仍可微调。';
    } catch (error) {
      if (isCurrent()) view.error = error.message || '目标暂时无法拆分。';
    } finally {
      if (!automatic) view.suggesting = false;
      if (isCurrent()) drawSetup(view);
    }
  }

  async function generate(view) {
    if (setupBusy(view) || !canEstimate()) return;
    const model = draftAssessment(view);
    view.error = currentSetupError(view);
    view.message = '';
    view.preview = null;
    if (view.error) return drawSetup(view);
    const payload = formPayload(view, model);
    view.generating = true;
    drawSetup(view);
    try {
      const response = await post('generate', { ...payload, confirm: false });
      const plan = response.preview || response.plan;
      if (!plan) throw new Error('未收到目标可行性评估。');
      if (!view.singleMembership && view.draft.subject === 'total' && previewStats(plan).feasible !== false && plan.subjectPlans?.length && adoptAllocation(view, plan.subjectPlans)) {
        view.message = '已按剩余学习时间更新未手动修改的目标。请核对各科目标后确认。';
      }
      view.preview = { plan, payload, previewToken: response.previewToken, expectedRevision: response.currentRevision,
        expectedRevisions: response.currentRevisions };
    } catch (error) {
      view.error = error.data?.message || error.message || '暂时无法评估此计划。';
    } finally {
      view.generating = false;
      drawSetup(view);
    }
  }


  function applyServerPlan(view, response, { preserveDraft = false } = {}) {
    view.readSequence = (view.readSequence || 0) + 1;
    view.loading = null;
    view.plan = response.plan;
    view.plans = response.plans || view.plans || [];
    view.progress = response.progress || null;
    view.deliveryProgress = response.deliveryProgress || null;
    if (!preserveDraft) view.editing = false;
    view.dashboardSubject = planScope(response.plan);
    view.activeScope = view.dashboardSubject;
    view.lastRead = Date.now();
    updateInputFromPlan(view);
    syncProgress(view, response);
  }

  function activatePlan(state, response) {
    if (!response?.plan) return;
    const view = viewFor(state);
    applyServerPlan(view, response);
    updateViews(view);
  }

  function invalidateProgress(state) {
    const view = viewFor(state);
    view.readSequence = (view.readSequence || 0) + 1;
    view.loading = null;
    view.lastRead = 0;
  }

  async function confirm(view) {
    if (!view.preview?.previewToken || view.saving || !canWrite(view.state) || savedCalendarLocked(view)) return;
    const draft = view.preview;
    view.saving = true;
    view.error = '';
    drawSetup(view);
    try {
      const result = await post('generate', { ...draft.payload, confirm: true, previewToken: draft.previewToken,
        expectedRevision: draft.expectedRevision, expectedRevisions: draft.expectedRevisions });
      if (!result.plan) throw new Error('未收到已保存的计划。');
      applyServerPlan(view, result);
      view.preview = null;
      view.message = '排课与每日任务已生成。可以继续摸底，或进入今日任务。';
      toast(view.message, 'success');
    } catch (error) {
      view.error = error.message || '保存失败，请重试。';
      if (error.status === 409) {
        view.preview = null;
        await refresh(view, { force: true });
      }
    } finally {
      view.saving = false;
      updateViews(view);
    }
  }

  function renderSetup(root, state, options = {}) {
    const view = viewFor(state, options.subjectKey);
    view.setupRoot = root;
    view.setupOptions = options;
    if (!view.editing) updateInputFromPlan(view);
    drawSetup(view);
    if (view.plan === undefined) refresh(view);
  }

  function taskDate(task) {
    return String(task.plannedDate || task.date || task.taskDate || task.scheduledDate || task.studyDate || '');
  }

  function nodeDetails(task, state) {
    const nodes = task.nodes || task.nodeIds || task.targetNodeIds || (task.nodeId ? [task] : []);
    return (Array.isArray(nodes) ? nodes : []).map(row => {
      const nodeId = typeof row === 'string' ? row : row.nodeId || row.id;
      if (!nodeId) return null;
      const entry = store().findNodeById(nodeId);
      return {
        nodeId,
        title: entry?.title || (typeof row === 'object' ? row.title || row.nodeTitle : '') || nodeId,
        subjectKey: entry?.subjectKey || (typeof row === 'object' ? row.subjectKey : '') || task.subjectKey || task.subject || state.selectedSubject
      };
    }).filter(Boolean);
  }

  function questionIds(task) {
    const questions = task.questionIds || task.questions || [];
    return Array.isArray(questions) ? questions.map(row => typeof row === 'string' ? row : row.qId || row.questionId).filter(Boolean) : [];
  }

  function workItems(task) {
    return Array.isArray(task.workItems) ? task.workItems.filter(item => item?.id && ['concept', 'handout', 'recitation'].includes(item.type)) : [];
  }

  function timeSlices(task) {
    return Array.isArray(task.timeSlices) && task.timeSlices.length ? task.timeSlices
      : [{ date: taskDate(task), minutes: firstNumber(task.minutes, task.estimatedMinutes) || 0 }];
  }

  function nextSlice(task, date = today()) {
    return timeSlices(task).find(slot => slot.date >= date);
  }

  function summaryTasks(plan, progress) {
    const rows = plan.tasks || plan.schedule?.tasks || [];
    const date = progress.today || today();
    const upcoming = rows.filter(task => !['gray', 'locked_gray', 'cancelled'].includes(task.status) && nextSlice(task, date))
      .sort((left, right) => nextSlice(left, date).date.localeCompare(nextSlice(right, date).date));
    const overdue = progress.overdueTasks || [];
    const ordered = upcoming.length ? [...overdue.slice(0, 3), ...upcoming] : overdue;
    return [...new Map(ordered.map(task => [task.taskId || task.nodeId, task])).values()].slice(0, 7);
  }

  function clampPercent(value) {
    const number = asNumber(value);
    return number === null ? null : Math.max(0, Math.min(100, number));
  }

  function track(label, amount, tone) {
    const percent = clampPercent(amount);
    return `<div class="dyn-track dyn-track-${tone}">
      <strong>${label}</strong><span>${showNumber(percent, '%')}</span>
      <div class="dyn-track-bg" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"
        ${percent === null ? 'aria-valuetext="暂无数据"' : `aria-valuenow="${percent}"`}>
        <div style="width:${percent ?? 0}%"></div>
      </div>
    </div>`;
  }

  function activitiesOnly(workCount, questionCount) {
    return Math.max(0, (asNumber(workCount) || 0) - (asNumber(questionCount) || 0));
  }

  function comparisonRows(plan, progress) {
    const metrics = previewStats(plan);
    const actual = progress.actual || {};
    const rows = [
      ['训练题量', firstNumber(progress.plannedQuestions, progress.requiredQuestions, metrics.questions),
        firstNumber(progress.activeEarnedQuestions, progress.earnedQuestions, progress.actualQuestions, actual.questions), '题'],
      ['完成考点', firstNumber(progress.plannedNodes, progress.requiredNodes, metrics.nodes),
        firstNumber(progress.completedNodes, progress.actualNodes, actual.nodes), '个'],
      ['分数', firstNumber(progress.plannedScore, plan.targetScore, plan.targetTotal),
        firstNumber(actual.estimatedScore, progress.estimatedScore, progress.actualScore), '分']
    ];
    if (activitiesOnly(progress.requiredWorkItems, progress.requiredQuestions) > 0 || metrics.mastery > 0) {
      rows.splice(1, 0, ['学习核验', activitiesOnly(progress.plannedWorkItems, progress.plannedQuestions),
        activitiesOnly(progress.activeEarnedWorkItems ?? progress.earnedWorkItems, progress.activeEarnedQuestions ?? progress.earnedQuestions), '项']);
    }
    return rows;
  }

  function compareTable(plan, progress) {
    return `<table class="dyn-compare-table">
      <thead><tr><th scope="col">指标</th><th scope="col">计划</th><th scope="col">实际</th></tr></thead>
      <tbody>${comparisonRows(plan, progress).map(([label, planned, actual, unit]) => `
        <tr><th scope="row">${label}</th><td>${showNumber(planned, unit)}</td><td>${showNumber(actual, unit)}</td></tr>`).join('')}</tbody>
    </table>`;
  }

  function timelineMarkup(plan, progress) {
    const days = progress.timeline || plan.schedule || [];
    const elapsed = days.filter(day => day.date <= (progress.today || today())).slice(-7);
    if (!elapsed.length || !elapsed.some(day => asNumber(day.plannedQuestions) !== null || asNumber(day.completedQuestions) !== null)) return '';
    const hasWork = elapsed.some(day => activitiesOnly(day.plannedWorkItems, day.plannedQuestions) > 0 ||
      activitiesOnly(day.completedWorkItems, day.completedQuestions) > 0);
    return `<details class="dyn-daily-comparison"><summary>查看最近学习日对照</summary>
      <table class="dyn-compare-table">
        <thead><tr><th scope="col">学习日</th><th scope="col">计划题量</th><th scope="col">实际做题</th>${hasWork ? '<th scope="col">核验完成 / 计划</th>' : ''}</tr></thead>
        <tbody>${elapsed.map(day => `<tr><th scope="row">${esc(day.date)}</th>
          <td>${showNumber(day.plannedQuestions, '题')}</td><td>${showNumber(day.completedQuestions, '题')}</td>
          ${hasWork ? `<td>${showNumber(activitiesOnly(day.completedWorkItems, day.completedQuestions))} / ${showNumber(activitiesOnly(day.plannedWorkItems, day.plannedQuestions), '项')}</td>` : ''}</tr>`).join('')}</tbody>
      </table>
    </details>`;
  }

  function riskMarkup(plan, progress, view) {
    const warning = progress.warning || {};
    if (!progress.needsAttention && progress.lagStatus !== 'warning' && !progress.lagStatus?.needsAttention
        && !warning.needsAttention) return '';
    const days = firstNumber(warning.overdueDays, progress.overdueDays, progress.delayDays, progress.lagDays);
    const forecast = firstNumber(progress.forecastScore, progress.actual?.forecastScore);
    const target = firstNumber(plan.targetScore, plan.targetTotal);
    const score = firstNumber(warning.impactScore, warning.impactedScore, progress.impactedScore,
      progress.affectedScore, progress.scoreAtRisk, progress.estimatedScoreLoss, progress.riskScore,
      forecast !== null && target !== null ? Math.max(0, Math.round(target - forecast)) : null);
    const fromTasks = (progress.overdueTasks || []).flatMap(task => nodeDetails(task, view.state).map(node => node.title));
    const explicit = (warning.overdueNodes || warning.nodes || progress.overdueNodes || progress.weakNodes || progress.lagStatus?.weakNodes || []).map(node =>
      typeof node === 'string' ? (store().findNodeById(node)?.title || node) : node.title || node.nodeTitle || node.nodeId);
    const weak = [...new Set([...explicit, ...fromTasks].filter(Boolean))];
    return `<aside class="dyn-risk" role="alert">
      <h3>进度滞后警示</h3>
      <dl class="dyn-metrics">
        <div><dt>落后天数</dt><dd>${showNumber(days, '天')}</dd></div>
        <div><dt>薄弱考点</dt><dd>${weak.length ? esc(weak.join('、')) : '暂无具体考点记录'}</dd></div>
        <div><dt>预计受影响分数</dt><dd>${showNumber(score, '分')}</dd></div>
      </dl>
      <div class="dyn-actions">
        <button type="button" class="v2-btn v2-btn-primary" data-dynamic-resolve="catchup" ${view.adjusting || !canWrite(view.state) || !plan.planId ? 'disabled' : ''}>保目标 · 补齐进度</button>
        ${isStudent() ? '<button type="button" class="v2-btn" data-dynamic-family-review>查看降目标确认流程</button>' :
          `<button type="button" class="v2-btn" data-dynamic-resolve="lower" ${view.adjusting || !canWrite(view.state) || !plan.planId ? 'disabled' : ''}>保稳妥 · 降低目标</button>`}
      </div>
      ${!plan.planId ? '<p class="dyn-message">当前含独立科目计划。选择上方待调整的科目后，可应用其中一个选项。</p>' : ''}
    </aside>`;
  }

  const workLabels = { concept: '复习基础概念与公式', handout: '通读专题讲义', recitation: '挖空默写与背诵' };
  const workHints = {
    concept: '阅读考点、概念和公式，再合上资料复述其用途。',
    handout: '阅读讲义中的步骤和例子，能讲清主要思路后确认完成。',
    recitation: '合上资料完成默写或复述，核对关键条件与术语后确认完成。'
  };

  function activitiesMarkup(view, task, index, items, done) {
    if (!items.length) return '';
    const completed = new Set(task.completedActivityIds || []);
    const doneCount = done ? items.length : items.filter(item => completed.has(item.id)).length;
    return `<details class="dyn-activity-panel" data-dynamic-activities="${index}"${view.openWorkTasks?.has(task.taskId) ? ' open' : ''}>
      <summary>学习核验 · 已完成 ${doneCount} / ${items.length} 项</summary>
      <ol>${items.map((item, itemIndex) => {
        const checked = done || completed.has(item.id);
        return `<li><div><strong>${esc(item.label || workLabels[item.type])}${item.minutes > 0 ? ` · ${showNumber(item.minutes, '分钟')}` : ''}</strong>
          <p>${esc(item.instruction || item.instructions || workHints[item.type])}</p></div>
          <div class="dyn-actions"><button class="v2-btn v2-btn-sm" type="button" data-dynamic-open-activity="${itemIndex}">${item.type === 'recitation' ? '打开背诵资料' : '打开学习资料'}</button>
          ${checked ? '<span class="dyn-status-pill">已完成</span>' : canWrite(view.state) ? `<button class="v2-btn v2-btn-sm v2-btn-primary" type="button" data-dynamic-complete-activity="${itemIndex}"${view.completingActivity ? ' disabled' : ''}>确认自查完成</button>` : ''}</div></li>`;
      }).join('')}</ol></details>`;
  }

  function tasksMarkup(tasks, view, date) {
    if (!tasks.length) return '<p class="dyn-message">当前没有待安排的学习任务。</p>';
    const { state } = view;
    return `<ul class="dyn-task-list">${tasks.map((task, index) => {
      const nodes = nodeDetails(task, state);
      const ids = questionIds(task);
      const items = workItems(task);
      const due = taskDate(task);
      const slice = nextSlice(task, date);
      const day = slice?.date || due;
      const subject = task.subjectKey || task.subject || nodes[0]?.subjectKey;
      const label = subject && subject !== 'total' ? store().getSubjectShortLabel(state.stage, subject) : '综合';
      const done = task.completedAt || ['done', 'completed'].includes(task.status);
      const status = done ? ' · 已完成' : task.catchup ? ' · 追赶任务' : '';
      const workload = items.length ? `${items.length} 项学习核验` : ids.length ? `${ids.length} 道练习题` : '考点学习';
      return `<li><time>${esc(day)}</time>
        <div class="dyn-task-title"><strong>${esc(label)} · ${workload}${status}</strong>
          ${nodes.length ? `<small>${esc(nodes.map(node => node.title).join('、'))}</small>` : ''}
          ${slice?.minutes ? `<small>${showNumber(slice.minutes, '分钟')}${day !== due ? ` · ${esc(due)} 验收` : ''}</small>` : ''}</div>
        <div class="dyn-actions">
          ${ids.length ? `<button class="v2-btn v2-btn-sm" type="button" data-dynamic-qbank="${index}">刷计划题目</button>` : ''}
          ${nodes.length && !items.length ? `<button class="v2-btn v2-btn-sm" type="button" data-dynamic-handout="${index}">预览九维讲义</button>` : ''}
        </div>${activitiesMarkup(view, task, index, items, done)}</li>`;
    }).join('')}</ul>`;
  }

  function planChoices(view) {
    if (view.fixedSubject) return new Map();
    const choices = new Map([['total', '全部动态计划']]);
    for (const plan of view.plans || []) {
      const subject = planScope(plan.plan || plan);
      if (subject !== 'total') choices.set(subject, store().getSubjectShortLabel(view.stage, subject));
    }
    if (view.dashboardSubject && !choices.has(view.dashboardSubject)) {
      choices.set(view.dashboardSubject, store().getSubjectShortLabel(view.stage, view.dashboardSubject));
    }
    return choices;
  }

  function deliveryProgressMarkup(progress, lessons) {
    const completed = firstNumber(progress?.completedLessons, lessons.filter(lesson => lesson.completedAt).length);
    const required = firstNumber(progress?.lessonCount, lessons.length);
    return `<dl class="dyn-metrics" data-dynamic-delivery-progress>
      <div><dt>面授完成</dt><dd>${showNumber(completed)} / ${showNumber(required, '节')}</dd></div>
      <div><dt>已做计划题</dt><dd>${showNumber(progress?.attemptedQuestions ?? 0, '题')}</dd></div>
      <div><dt>答对计划题</dt><dd>${showNumber(progress?.correctQuestions ?? 0, '题')}</dd></div>
    </dl>`;
  }

  function deliveryLessonItem(view, lesson, index) {
    const title = lessonTitle(lesson, view.state);
    const topics = (lesson.topics || []).map(topic => `${topic.nodeTitle || topic.title || ''}${topic.revisit ? '（复讲）' : ''}`).filter(Boolean);
    const finished = Boolean(lesson.completedAt || lesson.status === 'done' || lesson.isCompleted || lesson.completed === true);
    return `<li class="dyn-delivery-lesson" data-dynamic-lesson="${esc(lesson.lessonId)}">
      <div><time>${esc(lesson.date || '待排日期')}</time><h4>${esc(title)}</h4>
        ${topics.length ? `<p>${esc(topics.join('、'))}</p>` : ''}
        <small>${esc(lesson.lessonId)}　${esc(lesson.fulfilment || (finished?'完成':'待约'))}</small>
        ${lesson.teacherName ? `<small>授课老师 ${esc(lesson.teacherName)} · ${esc(lesson.startTime)}–${esc(lesson.endTime)}</small>` : ''}
        ${finished ? '<span class="dyn-status-pill">已完成</span>' : ''}</div>
      <div class="dyn-actions">
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-lesson-preview="${index}">预览讲义</button>
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-lesson-docx="${index}">下载 Word 讲义</button>
        ${!finished && canWrite(view.state) ? `<button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-dynamic-lesson-complete="${index}"${view.completingLesson || !lesson.bookingVersion || !(Date.parse(lesson.date+'T'+lesson.endTime+':00+08:00')<=Date.now()) ? ' disabled' : ''}>确认已听课</button>` : ''}
      </div></li>`;
  }

  function splitQuestionIds(ids, maximum) {
    const papers = [];
    for (let start = 0; start < ids.length; start += maximum) papers.push(ids.slice(start, start + maximum));
    return papers;
  }

  function deliveryDayItems(view, day, practice, recitations, activities) {
    const subjectLabel = key => store().getSubjectShortLabel(view.stage, key);
    const practiceItems = (day.practice || []).flatMap(group => {
      const questionIds = [...new Set(group.questionIds || [])];
      if (!questionIds.length || !group.subjectKey) return [];
      const index = practice.push({ ...group, questionIds }) - 1;
      const sets = splitQuestionIds(questionIds, 120);
      const papers = splitQuestionIds(questionIds, 30);
      return [`<li><strong>${esc(subjectLabel(group.subjectKey))} · ${esc(lessonPhaseLabels[group.phase] || '计划练习')} ${questionIds.length} 题</strong>
        ${(group.completedQuestionIds || []).length ? `<small>已做 ${group.completedQuestionIds.length} 题 · 答对 ${(group.correctQuestionIds || []).length} 题</small>` : ''}
        <div class="dyn-actions">${sets.map((ids, part) => `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-practice="${index}:${part}">
          在线作答 / 手写${sets.length > 1 ? ` ${part + 1}` : ''}</button>`).join('')}
        ${canWrite(view.state) ? papers.map((ids, part) => `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-paper="${index}:${part}">
          Word 练习卷${papers.length > 1 ? ` ${part + 1}` : ''}</button>`).join('') : ''}</div></li>`];
    });
    const boundRecitations = new Set();
    const recallItems = (day.recitations || []).flatMap(group => {
      const itemIds = [...new Set(group.itemIds || [])];
      if (!itemIds.length || !group.subjectKey) return [];
      boundRecitations.add(`${group.taskId}\n${group.activityId}`);
      const index = recitations.push({ ...group, itemIds }) - 1;
      return [`<li><strong>${esc(subjectLabel(group.subjectKey))} · 闭卷回顾 ${itemIds.length} 项</strong>
        <div class="dyn-actions">${group.done ? '<span class="dyn-status-pill">已完成</span>' : ''}
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-recitation="${index}">打开挖空背诵</button></div></li>`];
    });
    const studyItems = (day.activities || []).flatMap(group => {
      if (!group.taskId || !group.activityId || boundRecitations.has(`${group.taskId}\n${group.activityId}`)) return [];
      const task = (view.plan.tasks || []).find(item => item.taskId === group.taskId);
      if (!task) return [];
      const item = workItems(task).find(item => item.id === group.activityId);
      if (!item) return [];
      const index = activities.push({ task, item }) - 1;
      return [`<li><strong>${esc(subjectLabel(group.subjectKey || task.subjectKey))} · ${esc(group.label || item.label || workLabels[item.type])}</strong>
        <div class="dyn-actions"><button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-activity="${index}">打开学习资料</button>
        ${group.done ? '<span class="dyn-status-pill">已完成</span>' : canWrite(view.state) ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-activity-complete="${index}"${view.completingActivity ? ' disabled' : ''}>确认自查完成</button>` : ''}</div></li>`];
    });
    return { practiceItems, recallItems, studyItems };
  }

  function dailyPassMarkup(view, day, practice, recitations, activities) {
    return (day.dailyPasses || []).map(pass => {
      const supplied = pass.sections.every(section => section.missing === 0);
      const canConfirm = supplied && !pass.done && pass.taskId && day.date <= today() && canWrite(view.state);
      const completeIndex = canConfirm ? activities.push({task:{taskId:pass.taskId,subjectKey:pass.subjectKey},
        item:{id:'chinese-daily-pass-complete'}}) - 1 : -1;
      return `<section data-dynamic-chinese-pass class="dyn-task-section"><h3>语文${esc(pass.label)} · ${showNumber(pass.minutes,'分钟')}过关包</h3>
        <ul class="dyn-day-actions">${pass.sections.map(section => {
          const itemIds = section.itemIds || [];
          const questionIds = section.questionIds || [];
          const recite = itemIds.length ? recitations.push({subjectKey:pass.subjectKey,itemIds,label:section.label}) - 1 : -1;
          const question = questionIds.length ? practice.push({subjectKey:pass.subjectKey,questionIds}) - 1 : -1;
          return `<li><strong>${esc(section.label)} · ${showNumber(section.minutes,'分钟')}</strong>
            ${section.missing ? `<small>当前题库缺 ${showNumber(section.missing,'项')}</small>` : ''}
            ${recite >= 0 ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-recitation="${recite}">打开挖空默写</button>` : ''}
            ${question >= 0 ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-practice="${question}:0">${section.kind==='essay'?'查看材料并仿写':'打开本项练习'}</button>` : ''}</li>`;
        }).join('')}</ul>
        ${pass.done ? '<span class="dyn-status-pill">已完成自查</span>' : ''}
        ${completeIndex >= 0 ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-activity-complete="${completeIndex}"${view.completingActivity ? ' disabled' : ''}>确认完成过关包</button>` : ''}
      </section>`;
    }).join('');
  }

  function deliveryAgenda(view, day, lessonsById, practice, recitations, activities) {
    const datedLessons = (day.lessonIds || []).map(id => lessonsById.get(id)).filter(Boolean);
    const { practiceItems, recallItems, studyItems } = deliveryDayItems(view, day, practice, recitations, activities);
    const phases = (day.phases?.length ? day.phases : [
      { label: '缺口补强', minutes: day.remediationMinutes },
      { label: '阶段测评', minutes: day.assessmentMinutes },
      { label: '昨日反刍', minutes: day.ruminationMinutes }
    ]).filter(phase => phase.label && phase.minutes > 0);
    return `<li class="dyn-delivery-day" data-dynamic-delivery-day="${esc(day.date)}">
      <h4><time>${esc(day.date)}</time> <span>${effortText(firstNumber(day.usedMinutes, day.minutes))}</span></h4>
      ${phases.length ? `<ul class="dyn-day-phases">${phases.map(phase => `<li>${esc(phase.label)} ${effortText(phase.minutes)}</li>`).join('')}</ul>` : ''}
      ${datedLessons.length || practiceItems.length || recallItems.length || studyItems.length ? `<ul class="dyn-day-actions">
        ${datedLessons.map(({ lesson, index }) => `<li><strong>${esc(lessonTitle(lesson, view.state))}</strong><button type="button" class="v2-btn v2-btn-sm" data-dynamic-lesson-preview="${index}">面授讲义</button></li>`).join('')}
        ${practiceItems.join('')}${recallItems.join('')}${studyItems.join('')}</ul>` : ''}
      ${dailyPassMarkup(view,day,practice,recitations,activities)}
    </li>`;
  }

  function deliveryToday(view, day, datedLessons, practice, recitations, activities) {
    const onlySelfStudy = view.state.activeScene !== 'full_time';
    const lessonTitle = onlySelfStudy ? '今日讲义' : '今日 2h 面授课与讲义';
    if (view.dashboardOptions?.practiceLocked) return `<div class="dyn-today-workspace" data-dynamic-today data-dynamic-today-locked>
      <section class="dyn-today-lane" data-dynamic-today-lessons><h3>${lessonTitle}</h3><p class="dyn-message">完成今日反刍后可查看讲义。</p></section>
      <section class="dyn-today-lane" data-dynamic-today-practice><h3>今日靶向练习题单</h3><p class="dyn-message">完成今日反刍后可开始练习。</p></section>
      <section class="dyn-today-lane" data-dynamic-today-recall><h3>今日五科挖空默写背诵</h3><p class="dyn-message">完成今日反刍后可打开背诵。</p></section>
    </div>`;
    const { practiceItems, recallItems, studyItems } = deliveryDayItems(view, day || {}, practice, recitations, activities);
    const canRefill = canWrite(view.state);
    return `<div class="dyn-today-workspace" data-dynamic-today>
      <section class="dyn-today-lane" data-dynamic-today-lessons><h3>${lessonTitle}</h3>
        ${datedLessons.length ? `<ol class="dyn-delivery-lesson-list">${datedLessons.map(({ lesson, index }) => deliveryLessonItem(view, lesson, index)).join('')}</ol>`
          : `<p class="dyn-message">${view.plan ? onlySelfStudy ? '今天没有课次讲义安排。' : '今天没有安排面授课。' : '排课确认后会显示当天讲义。'}</p>`}
        ${onlySelfStudy ? '' : '<div data-dynamic-help-host></div>'}
      </section>
      <section class="dyn-today-lane" data-dynamic-today-practice><h3>今日靶向练习题单</h3>
        ${practiceItems.length || studyItems.length ? `<ul class="dyn-day-actions">${practiceItems.join('')}${studyItems.join('')}</ul>`
          : `<p class="dyn-message">${view.plan ? '今天没有已绑定的定量题单。' : '排课确认后会显示当天题单。'}</p>`}
        ${day ? dailyPassMarkup(view,day,practice,recitations,activities) : ''}
        <div class="dyn-actions"><button type="button" class="v2-btn v2-btn-sm" data-dynamic-open-qbank>进入九维题库</button>
          ${canRefill ? '<button type="button" class="v2-btn v2-btn-sm" data-dynamic-refill>纸卷极速回填</button>' : ''}</div>
      </section>
      <section class="dyn-today-lane" data-dynamic-today-recall><h3>今日五科挖空默写背诵</h3>
        ${recallItems.length ? `<ul class="dyn-day-actions">${recallItems.join('')}</ul>` : ''}
        <div data-dynamic-recall-host></div>
      </section>
    </div>`;
  }

  function deliveryDashboard(view, date) {
    const delivery = view.plan?.delivery;
    const { todayWorkspace, practiceLocked } = view.dashboardOptions || {};
    if (!delivery && !todayWorkspace) return { html: '', lessons: [], practice: [], recitations: [], activities: [] };
    const lessons = lessonRows(delivery).filter(lesson => lesson.date && lesson.lessonId).sort((a, b) => a.date.localeCompare(b.date));
    const lessonsById = new Map(lessons.map((lesson, index) => [lesson.lessonId, { lesson, index }]));
    const practice = [];
    const recitations = [];
    const activities = [];
    const days = (delivery?.dailySchedule || []).filter(day => day.date && (day.usedMinutes > 0 || day.minutes > 0));
    const recentDays = days.filter(day => day.date >= date).slice(0, 4);
    const otherDays = days.filter(day => !recentDays.includes(day));
    const activeLessons = lessons.map((lesson, index) => ({ lesson, index })).filter(({ lesson }) => lesson.date >= date).slice(0, 5);
    const otherLessons = lessons.map((lesson, index) => ({ lesson, index })).filter(({ lesson }) => !activeLessons.some(row => row.lesson === lesson));
    const renderLessons = rows => `<ol class="dyn-delivery-lesson-list">${rows.map(({ lesson, index }) => deliveryLessonItem(view, lesson, index)).join('')}</ol>`;
    const renderDays = rows => `<ol class="dyn-delivery-agenda">${rows.map(day => deliveryAgenda(view, day, lessonsById, practice, recitations, activities)).join('')}</ol>`;
    const progress = view.deliveryProgress || view.plan?.deliveryProgress || view.progress?.delivery || delivery?.progress;
    if (todayWorkspace) {
      const day = days.find(day => day.date === date);
      const datedLessons = [...lessonsById.values()].filter(({ lesson }) => lesson.date === date);
      const futureLessons = [...lessonsById.values()].filter(({ lesson }) => lesson.date !== date);
      const futureDays = days.filter(day => day.date !== date);
      return { lessons, practice, recitations, activities, html: `<div class="dyn-delivery-workspace"${delivery ? ' data-dynamic-delivery-schedule' : ''}>
        ${deliveryToday(view, day, datedLessons, practice, recitations, activities)}
        ${delivery ? `<details class="dyn-points"><summary>${practiceLocked ? '查看已安排课次与题量进度' : '课次与其他学习日'}</summary>${deliveryProgressMarkup(progress, lessons)}
          ${!practiceLocked && futureLessons.length ? renderLessons(futureLessons) : ''}${!practiceLocked && futureDays.length ? renderDays(futureDays) : ''}</details>` : ''}
      </div>` };
    }
    return { lessons, practice, recitations, activities, html: `<div class="dyn-delivery-workspace" data-dynamic-delivery-schedule>
      <section><h3>面授课次与讲义</h3>${deliveryProgressMarkup(progress, lessons)}
        ${activeLessons.length ? renderLessons(activeLessons) : '<p class="dyn-message">目前没有待上的面授课。</p>'}
        ${otherLessons.length ? `<details class="dyn-points"><summary>其余课次（${otherLessons.length} 节）</summary>${renderLessons(otherLessons)}</details>` : ''}
      </section>
      <section><h3>每日落实任务</h3>${recentDays.length ? renderDays(recentDays) : '<p class="dyn-message">目前没有待安排的学习日。</p>'}
        ${otherDays.length ? `<details class="dyn-points"><summary>其余日期（${otherDays.length} 天）</summary>${renderDays(otherDays)}</details>` : ''}
      </section>
    </div>` };
  }

  function drawDashboard(view) {
    const root = view.dashboardRoot;
    if (!root?.isConnected) return;
    const state = view.state;
    const { todayWorkspace, practiceLocked, mountHelp, mountRecitation } = view.dashboardOptions || {};
    const { plan } = view;
    const progress = view.progress || {};
    const currentDate = progress.today || today();
    const todayTask = plan?.schedule?.find(day => day.date === currentDate);
    const remainingToday = Math.max(0, (todayTask?.plannedQuestions || 0) - (todayTask?.completedQuestions || 0));
    const remainingWork = Math.max(0, activitiesOnly(todayTask?.plannedWorkItems, todayTask?.plannedQuestions)
      - activitiesOnly(todayTask?.completedWorkItems, todayTask?.completedQuestions));
    const tasks = plan ? summaryTasks(plan, progress) : [];
    const delivery = deliveryDashboard(view, currentDate);
    const choices = planChoices(view);
    const message = view.deliveryMessage || view.activityMessage || view.adjustError || view.readError || view.adjustMessage;
    root.innerHTML = `<section class="v2-card dyn-panel" aria-label="动态计划进度">
      <header class="dyn-head"><div><h2>${todayWorkspace ? '今日三件事' : plan?.delivery ? '课表与落实进度' : '动态计划进度'}</h2>
        ${plan ? `<p>目标 ${showNumber(firstNumber(plan.targetScore, plan.targetTotal), '分')} · 考试截止 ${esc(plan.examDate || plan.deadline || '待定')}</p>` : ''}</div>
        <div class="dyn-actions">
          ${choices.size > 1 ? `<label>查看范围 <select class="v2-select" aria-label="动态计划科目" data-dynamic-scope ${view.adjusting ? 'disabled' : ''}>
            ${[...choices].map(([key, name]) => `<option value="${esc(key)}" ${key === (view.dashboardSubject || 'total') ? 'selected' : ''}>${esc(name)}</option>`).join('')}
          </select></label>` : ''}
          ${plan ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-refresh ${view.adjusting ? 'disabled' : ''}>刷新进度</button>` : ''}
        </div>
      </header>
      ${message ? `<p class="dyn-message" role="status">${esc(message)}</p>` : ''}
      ${!plan ? `<p class="dyn-message">${view.loading || view.plan === undefined && !view.readError && loggedIn() ? '正在读取动态计划…' : '可在「起点测算与排课」录入分数、测算用时并确认排课。'}</p>
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-setup>前往起点测算与排课</button>
        ${view.readError ? '<button type="button" class="v2-btn v2-btn-sm" data-dynamic-refresh>重试</button>' : ''}`
      : `${riskMarkup(plan, progress, view)}
        <p class="dyn-message">${esc(currentDate)}${todayTask && Number.isFinite(progress.elapsedDays) ? ` · 第 ${progress.elapsedDays + 1} 个学习日` : ''}
          ${todayTask?.usedMinutes ? ` · 学习 ${showNumber(todayTask.usedMinutes, '分钟')}` : ''}
          ${remainingToday || !remainingWork ? ` · 待做 ${remainingToday} 题` : ''}${remainingWork ? ` · 待核验 ${remainingWork} 项` : ''}</p>
        ${!todayWorkspace ? '' : delivery.html}
        ${todayWorkspace ? '<details class="dyn-points"><summary>查看计划线与实际进度</summary>' : ''}
        <div class="dyn-tracks">
          ${track('计划线（蓝色）', progress.plannedPct, 'blue')}
          ${track('实际线（绿色）', progress.actualPct, 'green')}
        </div>
        ${compareTable(plan, progress)}
        ${timelineMarkup(plan, progress)}
        ${todayWorkspace ? '</details>' : delivery.html}
        ${!practiceLocked && (!todayWorkspace || !plan.delivery) ? `<div class="dyn-task-section"><h3>近期执行任务</h3>${tasksMarkup(tasks, view, currentDate)}</div>` : ''}`}
      ${todayWorkspace && !plan ? delivery.html : ''}
    </section>`;
    root.querySelector('[data-dynamic-setup]')?.addEventListener('click', () => {
      app()?.navigateModule?.('planner');
      requestAnimationFrame(() => document.querySelector('[data-dynamic-form]')?.scrollIntoView({ block: 'start' }));
    });
    root.querySelector('[data-dynamic-refresh]')?.addEventListener('click', () => refresh(view, { force: true }));
    root.querySelector('[data-dynamic-scope]')?.addEventListener('change', event => {
      view.dashboardSubject = event.target.value;
      view.adjustError = view.adjustMessage = '';
      view.deliveryMessage = '';
      refresh(view, { force: true });
    });
    root.querySelectorAll('[data-dynamic-resolve]').forEach(control =>
      control.addEventListener('click', () => resolveLag(view, control.dataset.dynamicResolve)));
    root.querySelector('[data-dynamic-family-review]')?.addEventListener('click', () => app()?.navigateModule?.('battle-report'));
    bindDeliveryActions(root, view, delivery);
    root.querySelector('[data-dynamic-open-qbank]')?.addEventListener('click', () => app()?.navigateModule?.('qbank'));
    root.querySelector('[data-dynamic-refill]')?.addEventListener('click', () => {
      app()?.navigateModule?.('qbank');
      requestAnimationFrame(() => document.querySelector('#v2ModuleRoot [data-qb-action="offline"]')?.click());
    });
    const helpHost = root.querySelector('[data-dynamic-help-host]');
    if (helpHost) mountHelp?.(helpHost, state);
    const recallHost = root.querySelector('[data-dynamic-recall-host]');
    if (recallHost) mountRecitation?.(recallHost, state);
    root.querySelectorAll('[data-dynamic-qbank]').forEach(control => control.addEventListener('click', () => {
      const task = tasks[Number(control.dataset.dynamicQbank)];
      const nodes = nodeDetails(task, state);
      const subjectKey = task.subjectKey || task.subject || nodes[0]?.subjectKey || state.selectedSubject;
      const qbank = window.MingshiV2Modules.ModuleQbank;
      if (qbank?.openScope) qbank.openScope({ stage: state.stage, subjectKey, questionIds: questionIds(task), nodeId: nodes.length === 1 ? nodes[0].nodeId : undefined });
      else app()?.navigateModule?.('qbank');
    }));
    root.querySelectorAll('[data-dynamic-handout]').forEach(control => control.addEventListener('click', () => {
      const task = tasks[Number(control.dataset.dynamicHandout)];
      openTaskMaterials(state, task);
    }));
    root.querySelectorAll('[data-dynamic-activities]').forEach(panel => {
      const task = tasks[Number(panel.dataset.dynamicActivities)];
      const items = workItems(task);
      view.openWorkTasks ||= new Set();
      panel.addEventListener('toggle', () => {
        if (!panel.isConnected) return;
        if (panel.open) view.openWorkTasks.add(task.taskId);
        else view.openWorkTasks.delete(task.taskId);
      });
      panel.querySelectorAll('[data-dynamic-open-activity]').forEach(control => control.addEventListener('click', () => {
        const item = items[Number(control.dataset.dynamicOpenActivity)];
        view.openWorkTasks.add(task.taskId);
        openTaskMaterials(state, task, item);
      }));
      panel.querySelectorAll('[data-dynamic-complete-activity]').forEach(control => control.addEventListener('click', () => {
        const item = items[Number(control.dataset.dynamicCompleteActivity)];
        view.openWorkTasks.add(task.taskId);
        completeActivity(view, task, item);
      }));
    });
  }

  function writePlanFor(view, subjectKey) {
    if (view.plan?.planId) return view.plan;
    return (view.plans || []).map(entry => entry.plan || entry).find(plan => planScope(plan) === subjectKey);
  }

  function lessonPayload(view, lesson) {
    const plan = writePlanFor(view, lesson.subjectKey);
    if (!plan?.planId) throw new Error('学习计划已变更，请刷新后重试。');
    return { stage: view.stage, subject: planScope(plan), planId: plan.planId, lessonId: lesson.lessonId };
  }

  function materialsDialog(title) {
    document.querySelector('.dyn-material-dialog')?.close();
    const opener = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'dyn-material-dialog';
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `<header><h2>${esc(title)}</h2><button type="button" class="v2-btn v2-btn-sm" data-dynamic-dialog-close>关闭</button></header>
      <div data-dynamic-dialog-body><p role="status">正在读取资料…</p></div>`;
    dialog.querySelector('[data-dynamic-dialog-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener?.isConnected) opener.focus();
    });
    document.body.append(dialog);
    dialog.showModal();
    return { dialog, body: dialog.querySelector('[data-dynamic-dialog-body]') };
  }

  function lessonQuestionMarkup(question, worked) {
    const svg = question.diagramSvg || question.svg;
    let image = svg ? `data:image/svg+xml,${encodeURIComponent(svg)}` : '';
    if (!image && question.imageUrl) {
      try {
        const url = new URL(question.imageUrl, location.origin);
        if (['http:', 'https:'].includes(url.protocol)) image = url.href;
      } catch (_) {}
    }
    const picture = image ? `<img class="dyn-lesson-figure" alt="题目配图" src="${esc(image)}">` : '';
    const options = question.options || [];
    const explanation = worked && window.MingshiV2NineDimensions?.render(question);
    return `<li>${['chapter','cluster'].includes(question.alignment) ? `<small>${question.alignment === 'chapter' ? '同章练习' : '同专题练习'}${question.manualNodeTitle ? ` · ${esc(question.manualNodeTitle)}` : ''}</small>` : ''}<p>${esc(question.stem || question.stemText || '')}</p>${picture}
      ${options.length ? `<ul>${options.map(option => `<li>${esc(option?.text || option?.label || option)}</li>`).join('')}</ul>` : ''}
      ${worked && question.answer ? `<p>参考答案 ${esc(question.answer)}</p>` : ''}
      ${worked ? explanation || (question.analysis ? `<p>${esc(question.analysis)}</p>` : '') : ''}</li>`;
  }

  function lessonHandoutMarkup(handout) {
    const sections = [
      ['motherQuestions', '九维核心母题', true], ['inClassVariants', '随堂变式', false],
      ['acceptanceQuestions', '过关验收', false], ['homeworkQuestions', '课后巩固', false]
    ];
    return `<section class="dyn-lesson-handout">
      <p>${esc([handout.date, handout.subjectLabel, handout.teacherName && `授课老师 ${handout.teacherName}`].filter(Boolean).join(' · '))}</p>
      ${(handout.segments || []).length ? `<ol>${handout.segments.map(segment => `<li><strong>${esc(segment.title)}</strong> ${esc(segment.clock || '')}</li>`).join('')}</ol>` : ''}
      ${handout.prerequisites?.length ? `<section data-dynamic-handout-foundation><h3>课前 15 分钟地基唤醒</h3>${handout.prerequisites.map(row => `<details><summary>${esc(row.title)}</summary>
        ${(row.conceptCard?.blocks || []).map(block => `<div><strong>${esc(block.label)}</strong><p>${esc(block.text || block.lines?.join('\n') || '')}</p></div>`).join('')}</details>`).join('')}</section>` : ''}
      ${handout.warmupQuestions?.length ? `<section data-dynamic-handout-warmup><h3>课前 15 分钟 · 初中关联知识补充</h3>
        <ol>${handout.warmupQuestions.map(question => lessonQuestionMarkup(question, false)).join('')}</ol></section>` : ''}
      ${lessonBindingsMarkup(handout.phaseCoverage)}
      ${(handout.units || []).map(unit => `<section><h3>${esc(unit.nodeTitle || unit.chapterTitle || '')}</h3>
        ${(unit.conceptCard?.blocks || []).map(block => `<div><strong>${esc(block.label)}</strong><p>${esc(block.text || block.lines?.join('\n') || '')}</p></div>`).join('')}
        ${sections.flatMap(([key, title, worked]) => unit[key]?.length ? [`<details${worked ? ' open' : ''}><summary>${title}（${unit[key].length}）</summary>
          <ol>${unit[key].map(question => lessonQuestionMarkup(question, worked)).join('')}</ol></details>`] : []).join('')}</section>`).join('')}
    </section>`;
  }

  async function downloadLesson(view, lesson, button) {
    button.disabled = true;
    try {
      const body = lessonPayload(view, lesson);
      await api().downloadPlanLessonDocx(body, `第${lesson.ordinal}节_${lesson.subjectLabel || lesson.subjectKey}_面授讲义.docx`);
      toast('讲义已归档到我的下载。', 'success');
    } catch (error) { toast(error.message || '讲义下载失败。'); }
    finally { if (button.isConnected) button.disabled = false; }
  }

  async function openLesson(view, lesson) {
    const { dialog, body } = materialsDialog(lessonTitle(lesson, view.state));
    try {
      const { handout } = await post('lesson-handout/preview', lessonPayload(view, lesson));
      if (!dialog.isConnected) return;
      if (!handout) throw new Error('未收到本节课的讲义资料。');
      dialog.querySelector('header h2').textContent = handout.title || lessonTitle(lesson, view.state);
      body.innerHTML = `${lessonHandoutMarkup(handout)}<div class="dyn-actions">
        <button type="button" class="v2-btn v2-btn-primary" data-dynamic-handout-word>下载可打印 Word</button></div>`;
      body.querySelector('[data-dynamic-handout-word]').onclick = event => downloadLesson(view, lesson, event.currentTarget);
      app()?.renderMath?.(dialog);
    } catch (error) { if (dialog.isConnected) body.textContent = error.message || '无法读取讲义。'; }
  }

  async function saveLessonComplete(view, lesson) {
    if (view.completingLesson || !canWrite(view.state)) return;
    const original = view.plan;
    const lane = writePlanFor(view, lesson.subjectKey);
    if (!lesson.bookingVersion || !await window.MrxuDialogs.ask({title:'确认已听完本课？',accept:'记录本节课',
      detail:lesson.teacherName+' · '+lesson.date+' '+lesson.startTime+'–'+lesson.endTime+'。完成记录将增加 1 节，共 120 分钟。'})) return;
    view.completingLesson = true;
    view.deliveryMessage = '正在记录听课…';
    drawDashboard(view);
    try {
      const result = await post('lesson-complete', {...lessonPayload(view,lesson),confirmUsage:true,bookingVersion:lesson.bookingVersion});
      await acceptProgressResult(view, result, lane === original);
      view.deliveryMessage = '已记录本节课的听课进度。';
    } catch (error) { view.deliveryMessage = error.message || '听课记录暂未保存。'; }
    finally { view.completingLesson = false; updateViews(view); }
  }

  async function exportDeliveryPaper(view, group, part, button) {
    if (window.MingshiWechatDownload?.block()) return;
    button.disabled = true;
    try {
      const questionIds = splitQuestionIds(group.questionIds, 30)[part];
      const data = await api().requestJson('/api/qbank/export', { method: 'POST', timeoutMs: 30000,
        body: { stage: view.stage, subjectKey: group.subjectKey, questionIds } });
      if (!data.file?.downloadUrl) throw new Error('试卷未能归档。');
      if (app()?.getSession?.()?.studentId !== view.owner) return;
      const url = new URL(data.file.downloadUrl, location.origin);
      if (url.origin !== location.origin) throw new Error('试卷下载链接无效。');
      window.MingshiDownloads?.refreshList?.({ silent: true });
      const response = await fetch(url, { headers: { 'X-Paper-Access-Code': api().getAccessCode() } });
      if (!response.ok) throw new Error('试卷已归档，可从「我的下载」重试。');
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = data.file.fileName || '计划练习卷.docx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast('试卷已归档到我的下载。', 'success');
    } catch (error) { toast(error.message || '计划试卷导出失败。'); }
    finally { if (button.isConnected) button.disabled = false; }
  }

  async function openDeliveryRecitation(view, group) {
    const title = `${store().getSubjectShortLabel(view.stage, group.subjectKey)} · ${group.label || '闭卷回顾'}`;
    const { dialog, body } = materialsDialog(title);
    try {
      const plan = writePlanFor(view, group.subjectKey);
      if (!plan?.planId) throw new Error('学习计划已变更，请刷新后重试。');
      const { items } = await post('recitation', { stage: view.stage, subject: planScope(plan), planId: plan.planId, itemIds: group.itemIds });
      if (!dialog.isConnected) return;
      const task = (view.plan.tasks || []).find(row => row.taskId === group.taskId);
      const checked = group.done || task?.completedActivityIds?.includes(group.activityId);
      const formula = workItems(task || {}).find(item => item.id === group.activityId)?.formulaDrill;
      body.innerHTML = `<section class="dyn-lesson-handout">${formula ? formulaDrillMarkup(formula) : ''}${items?.length ? items.map(item => `<section>
        <h3>${esc(item.title || '计划背诵')}</h3><p>${esc(item.clozeText || item.contentText)}</p>
        ${item.clozeText && item.contentText ? `<details><summary>核对原文</summary><p>${esc(item.contentText)}</p></details>` : ''}
        </section>`).join('') : '<p>这一天没有已绑定的背诵条目。</p>'}
        ${checked ? '<p>已完成本次闭卷回顾。</p>' : group.taskId && group.activityId && canWrite(view.state) && items?.length ? '<button type="button" class="v2-btn v2-btn-primary" data-dynamic-recall-complete>确认完成闭卷回顾</button>' : ''}
      </section>`;
      body.querySelector('[data-dynamic-recall-complete]')?.addEventListener('click', () => {
        dialog.close();
        completeActivity(view, task || { taskId: group.taskId, subjectKey: group.subjectKey }, { id: group.activityId });
      });
      app()?.renderMath?.(dialog);
    } catch (error) { if (dialog.isConnected) body.textContent = error.message || '无法读取背诵资料。'; }
  }

  function formulaDrillMarkup(formula) {
    return `<section><h3>公式挖空默写</h3><p>${esc(formula.prompt)}</p><details><summary>核对公式</summary><p>${esc(formula.answer)}</p></details></section>`;
  }

  function bindDeliveryActions(root, view, delivery) {
    root.querySelectorAll('[data-dynamic-lesson-preview]').forEach(button => button.addEventListener('click', () => openLesson(view, delivery.lessons[Number(button.dataset.dynamicLessonPreview)])));
    root.querySelectorAll('[data-dynamic-lesson-docx]').forEach(button => button.addEventListener('click', () => downloadLesson(view, delivery.lessons[Number(button.dataset.dynamicLessonDocx)], button)));
    root.querySelectorAll('[data-dynamic-lesson-complete]').forEach(button => button.addEventListener('click', () => saveLessonComplete(view, delivery.lessons[Number(button.dataset.dynamicLessonComplete)])));
    root.querySelectorAll('[data-dynamic-delivery-practice]').forEach(button => button.addEventListener('click', () => {
      const [index, part] = button.dataset.dynamicDeliveryPractice.split(':').map(Number);
      const group = delivery.practice[index];
      const questionIds = splitQuestionIds(group.questionIds, 120)[part];
      window.MingshiV2Modules.ModuleQbank?.openScope?.({ stage: view.stage, subjectKey: group.subjectKey, questionIds });
    }));
    root.querySelectorAll('[data-dynamic-delivery-paper]').forEach(button => button.addEventListener('click', () => {
      const [index, part] = button.dataset.dynamicDeliveryPaper.split(':').map(Number);
      exportDeliveryPaper(view, delivery.practice[index], part, button);
    }));
    root.querySelectorAll('[data-dynamic-delivery-recitation]').forEach(button => button.addEventListener('click', () => openDeliveryRecitation(view, delivery.recitations[Number(button.dataset.dynamicDeliveryRecitation)])));
    root.querySelectorAll('[data-dynamic-delivery-activity]').forEach(button => button.addEventListener('click', () => {
      const { task, item } = delivery.activities[Number(button.dataset.dynamicDeliveryActivity)];
      openTaskMaterials(view.state, task, item);
    }));
    root.querySelectorAll('[data-dynamic-delivery-activity-complete]').forEach(button => button.addEventListener('click', () => {
      const { task, item } = delivery.activities[Number(button.dataset.dynamicDeliveryActivityComplete)];
      completeActivity(view, task, item);
    }));
  }

  function openTaskMaterials(state, task, item) {
    if (item?.formulaDrill) {
      const { dialog, body } = materialsDialog('公式挖空默写');
      body.innerHTML = formulaDrillMarkup(item.formulaDrill);
      app()?.renderMath?.(dialog);
      return;
    }
    const nodes = nodeDetails(task, state).slice(0, 10);
    const subjectKeys = [...new Set(nodes.map(node => node.subjectKey))];
    const subjectKey = subjectKeys.length === 1 ? subjectKeys[0] : 'all';
    window.MingshiV2Modules.ModuleScenePlanning?.openHandout?.(state, {
      nodes, subjectKey, activityType: item?.type, catalogStudy: task.kind === 'mastery'
    });
  }

  async function acceptProgressResult(view, response, sameScope) {
    if (!response.plan) throw new Error('暂时无法读取更新后的学习进度。');
    if (sameScope) applyServerPlan(view, response, { preserveDraft: true });
    else {
      syncProgress(view, response);
      view.readSequence = (view.readSequence || 0) + 1;
      view.loading = null;
      await refresh(view, { force: true });
    }
  }

  async function completeActivity(view, task, item) {
    if (!view.plan || !item?.id || view.completingActivity || !canWrite(view.state)) return;
    const original = view.plan;
    const lane = writePlanFor(view, task.subjectKey || task.subject);
    if (!lane?.planId) return toast('学习计划已变更，请刷新后重新确认。');
    view.completingActivity = true;
    view.activityMessage = '正在确认本项自查…';
    drawDashboard(view);
    try {
      const result = await post('complete-activity', {
        stage: view.stage, subject: planScope(lane), planId: lane.planId, taskId: task.taskId, activityId: item.id
      });
      await acceptProgressResult(view, result, lane === original);
      view.activityMessage = '已记录本项自查，学习进度已更新。';
    } catch (error) {
      view.activityMessage = error.message || '确认未保存，请重试。';
    } finally {
      view.completingActivity = false;
      updateViews(view);
    }
  }

  async function resolveLag(view, choice) {
    if (!view.plan || view.adjusting || !canWrite(view.state)) return;
    const plan = view.plan;
    const pending = plan.delivery?.lessons || [];
    if (pending.length && !await window.MrxuDialogs.replaceSchedule(
      (app()?.getSession?.()?.displayName || view.owner) + ' · ' + (plan.label || '学习计划'), pending, planScope(plan))) return;
    if (view.plan !== plan || view.owner !== app()?.getSession?.()?.studentId) return;
    view.adjusting = true;
    view.adjustError = view.adjustMessage = '';
    drawDashboard(view);
    try {
      const result = await post('resolve-lag', {
        stage: view.stage, subject: planScope(plan), planId: plan.planId, expectedRevision: plan.revision,
        expectedRevisions: plan.subjectRevisions || plan.revisions, choice
      });
      if (!result.plan) throw new Error('调整后的计划暂未返回。');
      applyServerPlan(view, result);
      view.adjustMessage = result.message || (choice === 'catchup' ? '已保留目标，补排追赶任务并刷新讲义入口。'
        : `已按最近 7 天实测效率降低目标至 ${showNumber(firstNumber(result.plan.targetScore, result.plan.targetTotal), '分')}，后续任务与讲义已更新。`);
      toast(view.adjustMessage, 'success');
    } catch (error) {
      view.adjustError = error.message || '调整计划失败，请重试。';
      if (error.status === 409) await refresh(view, { force: true });
    } finally {
      view.adjusting = false;
      updateViews(view);
    }
  }

  function renderDashboard(root, state, options = {}) {
    const view = viewFor(state, options.subjectKey);
    view.dashboardRoot = root;
    view.dashboardOptions = options;
    drawDashboard(view);
    refresh(view);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleDynamicPlan = { renderSetup, renderDashboard, activatePlan, invalidateProgress, singleMembershipSubjects };
})();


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
          ${/^data:image\/(?:png|jpeg);base64,/i.test(q.reviewInk || '') ? `<img src="${esc(q.reviewInk)}" alt="学生手写作答" loading="lazy" style="max-width:100%;height:auto">` : ''}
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
      + content + (selectedStudent ? loadControl(detail)+'<div data-teacher-mistakes></div><div data-teacher-review></div><div data-workbench-archive></div><div data-teacher-pitfall-export></div><div data-teacher-deeptutor-hotspots></div>' : '') + '</div></div></div>';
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
      window.MingshiV2Components?.ArtLearning?.staff(view.root.querySelector('[data-teacher-mistakes]'),selectedStudent);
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

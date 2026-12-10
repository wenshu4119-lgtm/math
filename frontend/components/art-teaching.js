(() => {
  'use strict';

  window.MingshiV2Components ||= {};
  const labels = { cn:'语文', math:'数学', en:'英语', hist:'历史', geo:'地理', politics:'政治', phys:'物理', chem:'化学', bio:'生物' };
  const lights = { green:'绿灯', yellow:'黄灯', red:'红灯', gray:'未测' };
  const api = () => window.MingshiV2Api;
  const common = () => window.MingshiV2Components.ArtMock;
  const esc = value => api().escapeHtml(String(value ?? ''));
  const renderMath = root => window.MingshiV2App?.renderMath(root);
  const icons = {
    'data-teaching-pane': 'layout-dashboard', 'data-teaching-word': 'file-down', 'data-teaching-print': 'printer',
    'data-teaching-mock': 'clipboard-list', 'data-teaching-daily': 'printer', 'data-teaching-weekly': 'calendar-days',
    'data-teaching-gaokao': 'list-checks', 'data-teaching-back': 'x', 'data-teaching-select-all': 'check',
    'data-teaching-paper-print': 'printer', 'data-teaching-include-all': 'check'
  };
  const button = (text, attributes, emphasis = false) => `<button type="button" class="v2-btn v2-btn-sm${emphasis ? ' v2-btn-primary' : ''}"
    data-staff-icon="${icons[attributes.split('=')[0]]}" ${attributes}>${esc(text)}</button>`;
  const staffPrefix = '/api/v1/admin/art-teaching/';
  const weeklyPrefix = '/api/v1/admin/art-weekly/';

  function request(path, body) {
    return api().requestJson(path, { ...(body === undefined ? {} : { method:'POST', body, timeoutMs:60000 }) });
  }

  function field(options, selected) {
    return options.map(([value, label]) => `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`).join('');
  }

  function mediaUrl(value) {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value, window.location.origin);
      const artImage = /^\/api\/v1\/art-(?:100d|120d)\/images\/[a-f0-9]{64}\.webp$/u.test(url.pathname) ||
        url.pathname === '/api/v1/admin/art-weekly/images';
      return url.origin === window.location.origin && artImage
        ? url.pathname + url.search : '';
    } catch { return ''; }
  }

  function photos(urls, label, lazy = false) {
    return (urls || []).map(mediaUrl).filter(Boolean).map((url,index) =>
      `<figure class="art-teaching-media"><img ${lazy ? 'loading="lazy"' : ''} data-teaching-media="${esc(url)}" alt="${esc(label + ' ' + (index + 1))}"></figure>`).join('');
  }

  function authorizedFetch(url) {
    const code = api().getAccessCode();
    return fetch(url, { credentials: api().getRole() === 'admin' && code ? 'omit' : 'same-origin',
      headers: code ? { 'X-Paper-Access-Code': code } : {} });
  }

  function releaseMedia(ui) {
    ui.media.forEach(url => URL.revokeObjectURL(url));
    ui.media.clear();
  }

  async function loadImages(root, media, current = () => true) {
    const assets = new Map();
    const entries = Array.from(root.querySelectorAll('img[data-teaching-media]'));
    // Keep D1/R2 reads from spiking when printing a full class.
    for (let first = 0; first < entries.length && current(); first += 8) {
      await Promise.all(entries.slice(first,first + 8).map(async image => {
        const key = image.dataset.teachingMedia;
        if (!assets.has(key)) assets.set(key, authorizedFetch(key).then(async response => {
          if (!response.ok) throw new Error('有附图无法读取，请刷新后重试。');
          const blob = await response.blob();
          if (!current()) return '';
          const src = URL.createObjectURL(blob);
          media.add(src);
          return src;
        }));
        const src = await assets.get(key);
        if (!src || !current()) return;
        image.src = src;
        if (typeof image.decode === 'function' && image.loading !== 'lazy') await image.decode();
      }));
    }
  }

  function figureText(stem) {
    return esc(stem).replaceAll('{{blank}}', '________').replace(/\{\{image:[^}]+\}\}/gu, '');
  }

  function optionText(option) {
    return typeof option === 'string' ? option : [option?.key, option?.text].filter(Boolean).join('. ');
  }

  function questionMarkup(question, index, solutions = false, lazy = false) {
    const score = question.points ? ` · ${question.points} 分` : '';
    const options = (question.options || []).map(option => `<li>${esc(optionText(option))}</li>`).join('');
    const answer = Array.isArray(question.answer) ? question.answer.join('；') : question.answer;
    return `<article class="art-teaching-question"><h4>第 ${index + 1} 题${esc(score)}</h4>
      <div class="art-teaching-source">${figureText(question.stem || question.content)}</div>
      ${photos(question.images,'试题图',lazy)}${options ? `<ul class="art-teaching-options">${options}</ul>` : ''}
      ${solutions ? `<div class="art-teaching-solution"><p><strong>参考答案</strong> ${figureText(answer)}</p>
      ${question.analysis ? `<div class="art-teaching-source">${figureText(question.analysis)}</div>` : ''}
      ${photos(question.solutionImages,'答案解析图',lazy)}</div>` : '<div class="art-teaching-writing">作答</div>'}</article>`;
  }

  const weeklyTitle = week => `Week ${week} 本周所学周测`;

  function overviewQuery(data) {
    return new URLSearchParams({ ...(data?.week ? { week:String(data.week) } : {}),
      ...(data?.subject ? { subject:data.subject } : {}), ...(data?.cohort ? { cohort:data.cohort } : {}) });
  }

  function open(opener) {
    if (!['admin','teacher'].includes(common()?.session()?.role)) return;
    const dialog = common().dialog('本周教学同步督导台', opener);
    if (!dialog) return;
    dialog.element.classList.add('staff-dialog');
    const ui = { ...dialog, pane:'directory', version:0, media:new Set(), data:null };
    dialog.dispose = () => releaseMedia(ui);
    void loadOverview(ui);
  }

  async function loadOverview(ui, filters = ui.data) {
    const version = ++ui.version;
    const current = () => ui.version === version && ui.element.open;
    if (!ui.data) ui.body.innerHTML = window.MrxuStaffConsole?.skeleton('正在汇总本周数据') || '<p role="status">正在汇总本周数据…</p>';
    else ui.status('正在汇总本周数据…');
    try {
      const data = await request(staffPrefix + 'overview?' + overviewQuery(filters));
      if (!current()) return;
      ui.data = data;
      overview(ui);
      ui.status();
    } catch (error) {
      if (current()) {
        if (!ui.data) ui.body.replaceChildren();
        ui.status(error.message || '本周数据读取失败。',true);
      }
    }
  }

  function overview(ui) {
    releaseMedia(ui);
    const data = ui.data;
    const panes = [['directory','本周同步讲解目录'],['wrong','全班高频错题讲评单'],['matrix','全班四色灯态与录分']];
    ui.body.innerHTML = `<form data-teaching-scope class="art-teaching-actions">
      <label>开班日期 <select class="v2-select" name="cohort">${field(data.cohorts.map(item => [item.startDate,`${item.startDate}（${item.count} 人）`]),data.cohort)}</select></label>
      <label>教学周 <select class="v2-select" name="week">${field(Array.from({ length:30 },(_,index) => [index + 1,`Week ${index + 1}`]),data.week)}</select></label>
      <label>科目 <select class="v2-select" name="subject">${field(data.subjects.map(subject => [subject,labels[subject]]),data.subject)}</select></label>
      <button class="v2-btn v2-btn-primary" type="submit" data-staff-icon="search" data-staff-tool ${data.cohorts.length ? '' : 'disabled'}>查看</button>
      </form>${data.schedule ? `<p>本周 ${esc(data.schedule.startDate)}—${esc(data.schedule.reviewDate)}${data.week <= 20
        ? (window.MingshiV2Components.ArtGaokaoWeekly ? ` · 全科周考 ${esc(data.schedule.reviewDate)} 23:59 截止` :
          ` · 周测 ${esc(data.schedule.weeklyDate)} · 复盘 ${esc(data.schedule.reviewDate)}`) : ' · 二轮真题冲刺'}</p>` : ''}
      <nav class="art-teaching-actions" aria-label="教学督导视图">${panes.map(([id,label]) =>
        button(label,`data-teaching-pane="${id}" aria-pressed="${ui.pane === id}"`,ui.pane === id)).join('')}</nav>
      <div data-teaching-view></div>`;
    ui.body.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const filters = Object.fromEntries(new FormData(event.target));
      if (filters.cohort !== ui.data.cohort) {
        filters.subject = '';
        filters.week = '';
      }
      void loadOverview(ui,filters);
    };
    ui.body.querySelectorAll('[data-teaching-pane]').forEach(control => control.onclick = () => {
      ui.pane = control.dataset.teachingPane;
      overview(ui);
      ui.body.querySelector(`[data-teaching-pane="${ui.pane}"]`)?.focus({ preventScroll: true });
    });
    const target = ui.body.querySelector('[data-teaching-view]');
    if (!data.schedule) {
      target.innerHTML = '<p>当前授课范围内暂无已开启教学周期的学员。</p>';
      return;
    }
    if (ui.pane === 'directory') directory(ui,target);
    else if (ui.pane === 'wrong') wrongBook(ui,target);
    else matrix(ui,target);
    renderMath(target);
  }

  function directoryContent(data) {
    if (data.week > 20) {
      if (!data.sprint.length) return '<p>本周暂无已排定的整卷真题。可在阶段模考工作台选卷和安排班次。</p>';
      return `<ul>${data.sprint.map(row => `<li>${esc(row.date)}　${esc(row.title)}　${esc(row.students)} 人</li>`).join('')}</ul>`;
    }
    if (!data.directory.length) return '<p>本周暂无已分配的同步讲解目录。</p>';
    return data.directory.map(day => `<section class="art-teaching-card"><h3>Day ${esc(day.day)}</h3>
      ${day.foundationTopics.length ? `<p>基础训练 · ${day.foundationTopics.map(esc).join('、')}</p>` : ''}
      ${day.cards.length ? `<ol>${day.cards.map(card => `<li><strong>${esc(card.title)}</strong>
       ${card.point ? `<div class="art-teaching-source">${figureText(card.point)}</div>` : ''}
       ${card.formulas.length ? `<p>${card.formulas.map(figureText).join('　')}</p>` : ''}
       ${card.guide ? `<p class="art-teaching-ref">关联讲义 · ${esc(card.guide.book)} ${esc(card.guide.title)}</p>` :
         '<p class="art-teaching-ref">暂无对应的已发布高中讲义</p>'}</li>`).join('')}</ol>` : ''}</section>`).join('');
  }

  function exportTools() {
    return `<div class="art-teaching-actions">${button('导出 Word','data-teaching-word')}${button('打印 A4','data-teaching-print',true)}</div>`;
  }

  function bindExport(ui, target, kind, title, content) {
    target.querySelector('[data-teaching-word]').onclick = event => void downloadWord(ui,kind,event.currentTarget);
    target.querySelector('[data-teaching-print]').onclick = () => printPage(ui,title,content);
  }

  function directory(ui,target) {
    const data = ui.data;
    const title = `Week ${data.week} · ${labels[data.subject]} · 本周同步课堂讲义`;
    const content = directoryContent(data);
    target.innerHTML = exportTools() + content + (data.week > 20 ? button('打开阶段模考工作台','data-teaching-mock') : '');
    bindExport(ui,target,'guide',title,content);
    target.querySelector('[data-teaching-mock]')?.addEventListener('click', () => {
      ui.element.addEventListener('close', () => common().openStaff(document.activeElement,'assignments'), { once:true });
      ui.element.close();
    });
  }

  function wrongBookContent(data, print = false) {
    if (!data.wrong.length) return '<p>本周暂无已记录的错题。</p>';
    return data.wrong.map((row,index) => {
      const label = `第 ${index + 1} 题 · ${row.title || labels[data.subject]} · ${row.missed}/${row.attempted} 人答错（${row.rate}%）`;
      const detail = `<p class="art-teaching-wrong-names">答错学员 · ${row.students.map(student => esc(student.name)).join('、')}</p>
        ${questionMarkup(row,index,true,!print)}`;
      return print ? `<section><h3>${esc(label)}</h3>${detail}</section>` :
        `<details class="art-teaching-card"><summary>${esc(label)}</summary>${detail}</details>`;
    }).join('');
  }

  function wrongBook(ui,target) {
    const data = ui.data;
    target.innerHTML = exportTools() + wrongBookContent(data);
    bindExport(ui,target,'wrong',`Week ${data.week} · ${labels[data.subject]} · 全班高频错题讲评卷`,wrongBookContent(data,true));
    target.querySelectorAll('details').forEach(detail => detail.addEventListener('toggle', () => {
      if (detail.open && !detail.dataset.mediaLoaded) {
        detail.dataset.mediaLoaded = '1';
        void loadImages(detail,ui.media,() => detail.isConnected && ui.element.open).catch(error => ui.status(error.message,true));
      }
    }));
  }

  function matrix(ui,target) {
    const data = ui.data;
    const subjects = data.matrix[0]?.subjects?.map(cell => cell.subject) || [];
    const gaokao = window.MingshiV2Components.ArtGaokaoWeekly;
    target.innerHTML = `<div class="art-teaching-actions">${button('批量打印或回填当日纸卷','data-teaching-daily',true)}
      ${data.week <= 20 ? (gaokao ? button('全科周考复核','data-teaching-gaokao') : button('本周周测打印与回填','data-teaching-weekly')) :
        button('整卷阶段模考打印与回填','data-teaching-mock')}</div>
      <div class="art-teaching-matrix"><table><thead><tr><th>学员</th>${subjects.map(subject => `<th>${esc(labels[subject])}</th>`).join('')}</tr></thead>
      <tbody>${data.matrix.map(student => `<tr><th scope="row">${esc(student.name)}</th>${student.subjects.map(cell =>
        `<td>${cell.permitted ? `<button type="button" class="v2-btn v2-btn-sm art-teaching-light" data-light="${esc(cell.light)}"
          aria-label="${esc(`${student.name} ${labels[cell.subject]} ${lights[cell.light]}，回填当日纸卷`)}" data-teaching-cell="${esc(student.id)}" data-subject="${esc(cell.subject)}">${esc(lights[cell.light])}
          ${cell.total ? `<small>${esc(Math.round(100 * cell.score / cell.total))}%</small>` : ''}</button>` : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    target.querySelector('[data-teaching-daily]').onclick = () => paperSelection(ui,'daily',data.subject);
    target.querySelector('[data-teaching-weekly]')?.addEventListener('click',() => paperSelection(ui,'weekly',data.subject));
    target.querySelector('[data-teaching-gaokao]')?.addEventListener('click', event => {
      ui.element.close();
      gaokao.openReview(event.currentTarget, { students: data.matrix, week: data.week });
    });
    target.querySelector('[data-teaching-mock]')?.addEventListener('click',() => {
      ui.element.addEventListener('close', () => common().openStaff(document.activeElement,'assignments'), { once:true });
      ui.element.close();
    });
    target.querySelectorAll('[data-teaching-cell]').forEach(control => control.onclick = () =>
      paperSelection(ui,'daily',control.dataset.subject,control.dataset.teachingCell));
  }

  function paperSelection(ui,mode,subject,chosen = '') {
    releaseMedia(ui);
    const target = ui.body.querySelector('[data-teaching-view]');
    const roster = ui.data.matrix.filter(student => student.subjects.some(cell => cell.subject === subject && cell.permitted));
    target.innerHTML = `<h3>${esc(labels[subject])} · ${mode === 'weekly' ? esc(weeklyTitle(ui.data.week)) : '当日纸卷'}</h3>
      ${button('返回全班矩阵','data-teaching-back')}
      <form data-teaching-paper-select class="art-teaching-paper-form">
        ${mode === 'daily' ? `<label>训练 <select class="v2-select" name="course"><option value="120d">基础题</option><option value="100d">知识背诵过关</option></select></label>` : ''}
        <fieldset><legend>选择学员（最多 40 人）</legend>
          ${button('勾选前 40 名','data-teaching-select-all')}
          <div class="art-teaching-roster">${roster.map(row => `<label><input type="checkbox" name="student" value="${esc(row.id)}"${row.id === chosen ? ' checked' : ''}> ${esc(row.name)}</label>`).join('')}</div>
        </fieldset><button type="submit" class="v2-btn v2-btn-primary">获取试卷并回填</button>
      </form>`;
    target.querySelector('[data-teaching-back]').onclick = () => matrix(ui,target);
    const form = target.querySelector('form');
    form.querySelector('[data-teaching-select-all]').onclick = () => {
      Array.from(form.querySelectorAll('input[name="student"]')).forEach((input,index) => { input.checked = index < 40; });
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const fields = new FormData(form);
      const students = fields.getAll('student');
      const course = fields.get('course');
      if (!students.length || students.length > 40) return ui.status('请选择 1–40 名学员。',true);
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      ui.status('正在获取纸卷…');
      try {
        const data = mode === 'daily' ? await request(staffPrefix + 'daily/papers',{ course,subject,studentIds:students })
          : await loadWeeklyPapers(students,ui.data.week,subject,roster);
        if (!ui.element.open || !target.isConnected || !form.isConnected) return;
        const unavailable = data.unavailable?.map(student => `${student.name}${student.message ? `（${student.message}）` : ''}`) || [];
        ui.status(unavailable.length ? `${unavailable.join('、')} 暂无可用纸卷。` : '');
        renderPaperGrading(ui,target,{ mode,subject,course,chosen,papers:data.papers });
      } catch (error) {
        if (ui.element.open && target.isConnected) ui.status(error.message || '纸卷暂无法读取。',true);
      } finally { submit.disabled = false; }
    };
  }

  async function loadWeeklyPapers(students,week,subject,roster) {
    const papers = [];
    const unavailable = [];
    for (let offset = 0; offset < students.length; offset += 4) {
      await Promise.all(students.slice(offset,offset + 4).map(async studentId => {
        const name = roster.find(row => row.id === studentId)?.name || '学员';
        try {
          const { exam, result } = await request(weeklyPrefix + 'paper',{ studentId,week,subjectKey:subject });
          if (exam?.questions?.length) {
            const pendingIds = exam.status === 'awaiting_review'
              ? (result?.items || []).filter(item => item.graded === false).map(item => item.id) : [];
            papers.push({ ...exam, studentId, name, subject, dayIndex:week, attemptId:exam.id,
              pendingIds, review:result?.items || [], readOnly: exam.status === 'graded' || exam.status === 'active' ||
                (exam.status === 'awaiting_review' && !pendingIds.length) });
            return;
          }
        } catch (error) {
          unavailable.push({ studentId,name,message:error.message });
          return;
        }
        unavailable.push({ studentId,name });
      }));
    }
    return { papers: papers.sort((a,b) => students.indexOf(a.studentId) - students.indexOf(b.studentId)), unavailable };
  }

  function paperPages(papers,mode,subject) {
    return papers.map(paper => `<section class="art-teaching-copy"><h2>${esc(labels[subject])} · ${mode === 'weekly'
      ? esc(weeklyTitle(paper.week)) : `Day ${esc(paper.dayIndex)} ${paper.course === '100d' ? '知识背诵闭卷' : '基础题训练'}`}</h2>
      <p>姓名 ${esc(paper.name)}　日期 ________________</p>${paper.questions.map((question,index) => questionMarkup(question,index)).join('')}</section>`).join('');
  }

  function renderPaperGrading(ui,target,selection) {
    const { papers,mode,subject,course } = selection;
    const ready = papers.filter(paper => !paper.readOnly);
    target.innerHTML = `<div class="art-teaching-actions">${button('返回选人','data-teaching-back')}
      ${papers.length ? button(`批量打印 A4（${papers.length} 份）`,'data-teaching-paper-print',true) : ''}</div>
      ${ready.length ? `<p>每份卷默认全对。勾选要提交的学员，并点选错题题号。</p><form data-teaching-grades>
        ${ready.map((paper,index) => `<details class="art-teaching-card" data-teaching-pupil="${index}" ${ready.length === 1 ? 'open' : ''}>
          <summary>${esc(paper.name)} · ${paper.questions.length} 题 <span data-teaching-total>默认全对</span></summary>
          <label><input type="checkbox" data-teaching-include ${ready.length === 1 ? 'checked' : ''}> 本次提交该学员</label>
          <div class="art-teaching-roster">${paper.questions.map((question,j) => paper.status === 'awaiting_review' && !paper.pendingIds.includes(question.id) ? '' :
            `<label><input type="checkbox" data-teaching-wrong value="${esc(question.id)}"> 第 ${j + 1} 题</label>`).join('')}</div>
          ${paper.status === 'awaiting_review' ? `<div class="art-teaching-review">${paper.review.filter(item => item.graded === false).map(item =>
            `<p>第 ${esc(paper.questions.findIndex(question => question.id === item.id) + 1)} 题 · 学员作答 ${esc(Array.isArray(item.submitted) ? item.submitted.join('；') : item.submitted || '无')}
             · 参考答案 ${esc(Array.isArray(item.expected) ? item.expected.join('；') : item.expected || '')}</p>`).join('')}</div>` : ''}</details>`).join('')}
        <div class="art-teaching-actions">${button('选中全部待录学员','data-teaching-include-all')}<button type="submit" class="v2-btn v2-btn-primary" data-staff-icon="check">提交成绩</button></div>
      </form>` : '<p>当前没有可回填的试卷。</p>'}`;
    target.querySelector('[data-teaching-back]').onclick = () => paperSelection(ui,mode,subject,selection.chosen);
    target.querySelector('[data-teaching-paper-print]')?.addEventListener('click',() =>
      printPage(ui,mode === 'weekly' ? '本周所学周测' : '当日纸卷',paperPages(papers,mode,subject),true));
    const form = target.querySelector('form');
    if (!form) return;
    form.querySelector('[data-teaching-include-all]').onclick = () => {
      form.querySelectorAll('[data-teaching-include]').forEach(input => { input.checked = true; });
    };
    form.onchange = event => {
      if (!event.target.hasAttribute('data-teaching-wrong')) return;
      const row = event.target.closest('[data-teaching-pupil]');
      row.querySelector('[data-teaching-include]').checked = true;
      const count = row.querySelectorAll('[data-teaching-wrong]:checked').length;
      row.querySelector('[data-teaching-total]').textContent = count ? `错 ${count} 题` : '默认全对';
    };
    form.onsubmit = event => {
      event.preventDefault();
      const rows = Array.from(form.querySelectorAll('[data-teaching-pupil]')).filter(row => row.querySelector('[data-teaching-include]').checked);
      if (!rows.length) return ui.status('请勾选要提交的学员。',true);
      if (!confirm(`提交 ${rows.length} 名学员的成绩？`)) return;
      const entries = rows.map(row => {
        const paper = ready[Number(row.dataset.teachingPupil)];
        const wrongIds = Array.from(row.querySelectorAll('[data-teaching-wrong]:checked')).map(control => control.value);
        return mode === 'weekly' ? { studentId:paper.studentId,attemptId:paper.attemptId,wrongIds }
          : { studentId:paper.studentId,dayIndex:paper.dayIndex,worksheetToken:paper.worksheetToken,wrongIds };
      });
      void submitGrades(ui,form,{ mode, subject, course, entries, papers });
    };
  }

  async function submitGrades(ui,form,{ mode, subject, course, entries, papers }) {
    const control = form.querySelector('[type="submit"]');
    control.disabled = true;
    ui.status('正在保存本批成绩…');
    try {
      const result = mode === 'weekly' ? await request(weeklyPrefix + 'grade',{ entries })
        : await request(staffPrefix + 'daily/grade',{ subject,course,entries });
      if (!ui.element.open || !control.isConnected) return;
      const failures = (result.results || []).filter(row => row.ok === false || row.error);
      if (!failures.length) {
        await loadOverview(ui);
        if (ui.element.open) ui.status(`已回填 ${entries.length} 名学员的成绩。`);
      } else {
        const named = failures.map(row => `${papers.find(paper => paper.studentId === row.studentId)?.name || '学员'}：${row.message || row.error}`);
        const failed = new Set(failures.map(row => row.studentId));
        for (const entry of entries) if (!failed.has(entry.studentId)) {
          const paper = papers.find(item => item.studentId === entry.studentId);
          if (paper) paper.readOnly = true;
        }
        const target = ui.body.querySelector('[data-teaching-view]');
        renderPaperGrading(ui,target,{ mode,subject,course,papers });
        ui.status(`已回填 ${entries.length - failures.length} 人。${named.join('；')}`,true);
      }
    } catch (error) {
      ui.status(error.message || '本批回填未完成，请核对后重试。',true);
    } finally { control.disabled = false; }
  }

  async function downloadWord(ui,kind,control) {
    control.disabled = true;
    const query = overviewQuery(ui.data);
    query.set('kind',kind);
    try {
      const response = await authorizedFetch(staffPrefix + 'export?' + query);
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || 'Word 导出失败。');
      const source = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      const encoded = /filename\*=UTF-8''([^;]+)/iu.exec(response.headers.get('Content-Disposition') || '')?.[1];
      anchor.href = source;
      anchor.download = encoded ? decodeURIComponent(encoded) : '本周教学同步讲义.docx';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(source),1200);
    } catch (error) { ui.status(error.message,true); }
    finally { if (control.isConnected) control.disabled = false; }
  }

  async function printPage(ui,title,content,perStudent = false) {
    const popup = window.open('','_blank');
    if (!popup) return ui.status('请允许本站打开打印窗口。',true);
    const loaded = new Set();
    const release = () => loaded.forEach(url => URL.revokeObjectURL(url));
    popup.addEventListener('pagehide',release,{ once:true });
    const stylesheet = document.querySelector('link[href*="katex.min.css"]')?.href;
    popup.document.open();
    popup.document.write(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${esc(title)}</title>
      ${stylesheet ? `<link rel="stylesheet" href="${esc(stylesheet)}" crossorigin="anonymous">` : ''}
      <style>@page{size:A4;margin:14mm}body{font:11pt/1.55 "Microsoft YaHei",sans-serif;color:#111}
      h2,h3,h4{break-after:avoid}figure{margin:3mm 0;break-inside:avoid}img{display:block;max-width:100%;max-height:220mm;margin:auto}
      li{margin-bottom:1.5mm}.art-teaching-source{white-space:pre-wrap;overflow-wrap:anywhere}.art-teaching-writing{min-height:12mm;border-bottom:1px solid #bbb}
      .art-teaching-copy+.art-teaching-copy{break-before:page}.art-teaching-question,.art-teaching-solution{margin:2mm 0 5mm}
      .art-teaching-solution{border-left:2px solid #777;padding-left:7px}@media print{#print-tools{display:none}}</style>
      <div id="print-tools"><button type="button" id="print" disabled>打印 / 保存 PDF</button> <span id="print-status">正在加载附图…</span></div>
      ${perStudent ? '' : `<h1>${esc(title)}</h1>`}${content}</html>`);
    popup.document.close();
    try {
      renderMath(popup.document.body);
      const link = popup.document.querySelector('link[rel="stylesheet"]');
      const stylesReady = !link || link.sheet ? Promise.resolve() : Promise.race([
        new Promise(resolve => {
          link.addEventListener('load',resolve,{ once:true });
          link.addEventListener('error',resolve,{ once:true });
        }), new Promise(resolve => setTimeout(resolve,5000))
      ]);
      await Promise.all([stylesReady, loadImages(popup.document,loaded,() => !popup.closed)]);
      await popup.document.fonts?.ready;
      if (popup.closed) return;
      const print = popup.document.getElementById('print');
      print.disabled = false;
      print.onclick = () => popup.print();
      popup.document.getElementById('print-status').remove();
      popup.focus();
      popup.print();
    } catch (error) {
      if (!popup.closed) popup.document.getElementById('print-status').textContent = error.message;
    }
  }

  window.MingshiV2Components.ArtTeaching = { open };
})();

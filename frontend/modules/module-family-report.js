(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value);
  const endpoint = '/api/v1/combat/family-report';
  const labels = { weekly: '家长已知晓本周学情', replan: '家长已确认重排方案' };
  const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const points = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  let reportView;
  let phaseView;

  function scopeFor(state) {
    const account = app()?.getSession?.() || api().getSessionAuth?.();
    const isStudent = account?.role === 'student' && Boolean(account.studentId) && !state.scenePreview;
    const stage = state.stage || 'senior';
    return { stage, isStudent, key: [isStudent ? account.studentId : 'demo', stage, state.sceneCategory].join('/') };
  }

  function demoReport() {
    const day = window.MingshiV2Store.todayShanghaiIso();
    const now = new Date(day + 'T00:00:00Z');
    const weekStart = now.getTime() - ((now.getUTCDay() + 6) % 7) * 86400000;
    const days = weekdays.map((_, index) => {
      const date = new Date(weekStart + 86400000 * index).toISOString().slice(0, 10);
      const future = date > day;
      const planned = index === 0 ? 0 : 8 + index;
      const completed = future || !planned ? 0 : index === 3 ? 8 : planned;
      return { date, planned, completed, future, rate: !future && planned ? Math.round(completed * 100 / planned) : null };
    });
    return {
      title: '家长学情周报', alias: '演示学员', demo: true, week: { start: days[0].date, end: days[6].date },
      subjects: [
        { label: '数学', counts: { green: 12, yellow: 4, red: 2, gray: 8 }, deferred: 3, rate: 46, targetScore: 90 },
        { label: '英语', counts: { green: 10, yellow: 5, red: 2, gray: 5 }, deferred: 1, rate: 45, targetScore: 105 }
      ],
      days, lessonsScheduled: 8, lessonsCompleted: 4,
      weekLessons: [{ number: 4, subject: '数学', completedDate: day, minutes: 120, topics: ['一次函数的图像与性质'] }],
      adjustments: [{ subject: '数学', action: 'catchup', before: 90, after: 90, appliedAt: day, catchupDays: [], deferredNodes: 0 }],
      acknowledgement: {}, recentConfirmations: [], tokens: {}, hasLearningData: true
    };
  }

  function adjustmentText(row) {
    const action = row.action === 'catchup' ? '保目标补齐进度' : '保稳妥降低目标';
    const more = row.catchupDays?.length ? ' · 追赶 ' + row.catchupDays.length + ' 个学习日'
      : row.deferredNodes ? ' · 暂缓 ' + row.deferredNodes + ' 个考点' : '';
    return row.subject + ' · ' + action + ' · ' + row.before + ' → ' + row.after + ' 分' + more + ' · ' + row.appliedAt;
  }

  function shortDate(value) {
    return value?.slice(5).replace('-', '/') || '—';
  }

  function formatAck(token) {
    return new Date(token.recordedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
  }

  function receiptChannel(token) {
    return token.recordedBy === 'parent_account' ? '家长账号签字' : '升级前学员账号代录';
  }

  function lightsMarkup(report) {
    const colors = [['gray', '未作答'], ['red', '要重点练'], ['yellow', '待巩固'], ['green', '已掌握']];
    return `<section class="family-block"><h3>各科掌握情况</h3><div class="family-subjects">
      ${report.subjects.map(subject => `<article class="family-subject"><header><strong>${esc(subject.label)}</strong>
        <span>${subject.rate == null ? '暂无有效考点' : '过关 ' + subject.rate + '%'}${subject.targetScore == null ? '' : ' · 目标 ' + subject.targetScore + ' 分'}</span></header>
        <div class="family-light-counts">${colors.map(([color, label]) => `<span><i data-family-light="${color}" aria-hidden="true"></i>${label} ${subject.counts[color]}</span>`).join('')}
          <span>战略暂缓 ${subject.deferred || 0}</span></div>
        <progress value="${subject.rate || 0}" max="100" aria-label="${esc(subject.label)}过关率"></progress>
      </article>`).join('')}
    </div></section>`;
  }

  function dailyMarkup(report) {
    return `<section class="family-block"><h3>每天的学习任务完成了多少</h3>
      <div class="family-days">${report.days.map((day, index) => `<article class="family-day">
        <header><strong>${weekdays[(new Date(day.date).getUTCDay()+6)%7]}</strong><time datetime="${esc(day.date)}">${shortDate(day.date)}</time></header>
        <b>${day.future ? '未到' : day.rate == null ? '—' : day.rate + '%'}</b>
        <span>${day.future ? '待执行' : day.planned ? day.completed + ' / ' + day.planned : '无安排'}</span>
      </article>`).join('')}</div>
    </section>`;
  }

  function lessonsMarkup(report) {
    return `<section class="family-block"><h3>本周已上面授课</h3>
      ${report.weekLessons.length ? `<ul class="scene-node-list family-lessons">${report.weekLessons.map(lesson => `<li>
        <span>${esc(lesson.completedDate)} · ${esc(lesson.subject)} · 第 ${lesson.number} 次 · ${lesson.minutes} 分钟</span>
        <strong>${esc(lesson.topics?.join('、') || '已完成')}</strong>
      </li>`).join('')}</ul>` : '<p class="family-muted">本周暂无已完成的面授课记录。</p>'}
    </section>`;
  }

  function confirmMarkup(ui) {
    const report = ui.report;
    return `<section class="family-block" data-family-confirmations><h3>家长知晓与重排确认</h3>
      ${report.adjustments.length ? `<ul class="family-adjustments">${report.adjustments.map(row => `<li>${esc(adjustmentText(row))}</li>`).join('')}</ul>` : '<p class="family-muted">当前暂无已生成的重排方案。</p>'}
      <p class="family-muted">请家长登录独立账号，在家长端全景学情交付中心确认签字。</p>
      ${Object.entries(labels).map(([kind, label]) => {
        const token = report.acknowledgement[kind];
        return token ? `<p class="family-receipt" data-family-receipt="${kind}"><strong>${label}</strong> · ${esc(token.displayName)} · ${esc(formatAck(token))} · ${receiptChannel(token)}</p>` : '';
      }).join('')}
      ${report.recentConfirmations?.length ? `<details class="family-adjustments"><summary>近期确认记录</summary><ul>${report.recentConfirmations.map(token =>
        `<li>${labels[token.kind]} · ${esc(token.displayName)} · ${esc(formatAck(token))} · ${receiptChannel(token)}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  function reportBody(report) {
    return `${lightsMarkup(report)}${dailyMarkup(report)}${lessonsMarkup(report)}`;
  }

  function reportSubtitle(report) {
    return [report.alias, report.category, report.week.start + ' 至 ' + report.week.end].filter(Boolean).join(' · ');
  }

  function receiptsText(report) {
    return Object.entries(labels).flatMap(([kind, label]) => {
      if (kind === 'replan' && !report.adjustments.length) return [];
      const saved = report.acknowledgement[kind];
      return [saved ? label + ' · ' + saved.displayName + ' · ' + formatAck(saved) + ' · ' + receiptChannel(saved) : label + ' · 待签字'];
    });
  }

  function phaseResultLines(report) {
    return (report.phaseScores || []).map(grade => `${grade.number ? `第 ${grade.number} 阶段` : '历史阶段'} · ${grade.subject} · ${grade.verification?'教师复核':'学生自评，待核对'} · ${grade.score} / ${grade.maxScore} 分 · ${formatAck(grade)}`);
  }

  function clearedTopicsText(count) {
    if (count == null) return '完成练习后，这里会更新本周进展。';
    if (count === 0) return '本周还没有薄弱考点通过练习。';
    return `本周有 ${count} 个原来薄弱的考点通过了练习。`;
  }

  function targetScoreText({ subject, currentScore, targetScore }) {
    const remaining = targetScore - currentScore;
    return `${subject}预计 ${points.format(currentScore)} 分，目标 ${points.format(targetScore)} 分，` +
      (remaining > 0 ? `还差 ${points.format(remaining)} 分。` : '预计已达到目标。');
  }

  function progressLines(report) {
    if (!Array.isArray(report.targetProgress)) return [];
    return [clearedTopicsText(report.weeklyClearedRedCount), ...report.targetProgress.map(targetScoreText)];
  }

  function printReport(report) {
    api().printHtmlDocument({
      title: report.title, subtitle: reportSubtitle(report), htmlBody:
        `${progressLines(report).map(line => `<p>${esc(line)}</p>`).join('')}
          <p>累计已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次两小时面授课</p>${reportBody(report)}
          ${report.phaseScores ? `<section class="family-block"><h3>阶段全真模考成绩单</h3>${phaseResultLines(report).map(text => `<p>${esc(text)}</p>`).join('')}</section>` : ''}
          <section class="family-block"><h3>家长知晓与重排确认</h3>
          ${[...report.adjustments.map(adjustmentText), ...receiptsText(report)].map(text => `<p>${esc(text)}</p>`).join('')}</section>`
    });
  }

  function pngRows(report) {
    const block = (label, lines) => [{ text: label, color: '#125c56', weight: 'bold', size: 36, gap: 27 },
      ...lines.map(text => ({ text, color: '#162d31', weight: 'normal', size: 29, gap: 8 }))];
    const progress = progressLines(report);
    return [
      { text: report.title, color: '#162d31', weight: 'bold', size: 55, gap: 0 },
      { text: reportSubtitle(report), color: '#506267', weight: 'normal', size: 30, gap: 14 },
      ...(progress.length ? block('本周进展和提分目标', progress) : []),
      ...block('各科掌握情况', report.subjects.map(({ label, counts, rate, deferred }) =>
        `${label} 未作答 ${counts.gray} · 要重点练 ${counts.red} · 待巩固 ${counts.yellow} · 已掌握 ${counts.green} · 暂缓 ${deferred || 0}${rate == null ? '' : ' · 过关 ' + rate + '%'}`)),
      ...block('每天的学习任务完成了多少', report.days.map((day, index) => `${weekdays[(new Date(day.date).getUTCDay()+6)%7]} ${shortDate(day.date)}   ${day.future ? '未到' :
        day.rate == null ? '无安排' : day.rate + '%（' + day.completed + ' / ' + day.planned + '）'}`)),
      ...block('两小时面授课', [`累计已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次`,
        ...report.weekLessons.map(lesson => `${lesson.completedDate} · ${lesson.subject}第 ${lesson.number} 次 · ${lesson.topics?.join('、') || '已完成'}`)]),
      ...(report.phaseScores ? block('阶段全真模考成绩单', phaseResultLines(report)) : []),
      ...block('家长知晓与重排确认', [...report.adjustments.map(adjustmentText), ...receiptsText(report)])
    ];
  }

  async function downloadImage(report, { preview = false } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    const ctx = canvas.getContext('2d');
    const rows = pngRows(report).map(row => {
      const font = `${row.weight} ${row.size}px "Microsoft YaHei",system-ui,sans-serif`;
      ctx.font = font;
      const lines = [''];
      for (const char of row.text) {
        if (ctx.measureText(lines.at(-1) + char).width > 940) lines.push(char);
        else lines[lines.length - 1] += char;
      }
      return { ...row, lines, font };
    });
    const spacing = row => Math.ceil(row.size * 1.5);
    canvas.height = 122 + rows.reduce((size, row) => size + row.gap + spacing(row) * row.lines.length, 0);
    ctx.fillStyle = '#f8faf7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#16675d';
    ctx.fillRect(0, 0, canvas.width, 16);
    let y = 54;
    ctx.textBaseline = 'top';
    for (const row of rows) {
      y += row.gap;
      ctx.font = row.font;
      ctx.fillStyle = row.color;
      for (const line of row.lines) {
        ctx.fillText(line, 70, y);
        y += spacing(row);
      }
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('浏览器未能生成长图。');
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: `${report.title}_${report.week.start}.png` });
    const wechat = window.MingshiDownloads?.isWechatBrowser?.();
    if (preview || wechat) {
      const dialog = document.createElement('dialog');
      dialog.className = 'account-dialog family-poster';
      dialog.setAttribute('aria-label', '提分战报长图');
      const image = Object.assign(document.createElement('img'), { src: url, alt: '本周提分战报长图' });
      const heading = document.createElement('p');
      heading.textContent = wechat ? '微信内可以长按图片保存或转发。' : '保存图片后即可在微信中转发。';
      const close = Object.assign(document.createElement('button'), { className: 'v2-btn v2-btn-sm', type: 'button', textContent: '关闭' });
      close.addEventListener('click', () => dialog.close());
      link.className = 'v2-btn v2-btn-primary v2-btn-sm';
      link.textContent = '下载 PNG 长图';
      dialog.append(close, heading);
      if (!wechat) dialog.append(link);
      dialog.append(image);
      dialog.addEventListener('close', () => { URL.revokeObjectURL(url); dialog.remove(); }, { once: true });
      document.body.append(dialog);
      dialog.showModal();
      return;
    }
    document.body.append(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(url); link.remove(); }, 1500);
  }

  function redrawReport(ui) {
    if (!ui.root?.isConnected) return;
    const report = ui.report;
    ui.root.innerHTML = `<section class="v2-card family-card" data-family-report>
      <header class="family-report-header"><div><h2 class="v2-card-title">家长端全景学情战报</h2>
      ${report ? `<p>${esc(reportSubtitle(report))}</p>` : ''}</div>
      ${ui.isStudent ? `<button type="button" class="v2-btn v2-btn-sm" data-family-refresh${ui.loading ? ' disabled' : ''}>刷新周报</button>` : ''}</header>
      ${ui.message ? `<p class="notice-box" role="status">${esc(ui.message)}</p>` : ''}
      ${report ? `<p class="family-lesson-banner">两小时面授课 <strong>已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次</strong></p>
        ${!report.hasLearningData ? '<p class="family-muted">保存学习计划或完成一次练习，周报将自动填入真实进度。</p>' : ''}
        ${reportBody(report)}${confirmMarkup(ui)}
        <div class="scene-actions family-actions">
          <button type="button" class="v2-btn v2-btn-primary" data-family-image${!report.hasLearningData ? ' disabled' : ''}>保存周报长图</button>
          <button type="button" class="v2-btn" data-family-print>打印周报</button>
          ${ui.isStudent ? `<button type="button" class="v2-btn" data-family-word${ui.exporting || !report.hasLearningData ? ' disabled' : ''}>${ui.exporting ? '正在归档…' : '导出 Word 周报'}</button>` : ''}
        </div>` : !ui.message ? '<p role="status">正在读取本周学情…</p>' : ''}
    </section>`;
    const root = ui.root;
    root.querySelector('[data-family-refresh]')?.addEventListener('click', () => loadReport(ui, true));
    root.querySelector('[data-family-image]')?.addEventListener('click', () => downloadImage(report)
      .catch(error => app()?.toast?.(error.message, 'warn')));
    root.querySelector('[data-family-print]')?.addEventListener('click', () => printReport(report));
    root.querySelector('[data-family-word]')?.addEventListener('click', async () => {
      ui.exporting = true;
      redrawReport(ui);
      try {
        await api().downloadFamilyReport({ stage: ui.stage }, `家长学情周报_${report.week.start}.docx`);
        app()?.toast?.('已归档至我的下载。', 'success');
      } catch (error) { ui.message = error.message; }
      finally { ui.exporting = false; redrawReport(ui); }
    });
  }

  async function loadReport(ui, refresh = false) {
    if (ui.loading) return;
    ui.loading = true;
    if (refresh) ui.message = '';
    redrawReport(ui);
    try {
      const { report } = await api().requestJson(endpoint + '?' + new URLSearchParams({ stage: ui.stage }));
      ui.report = report;
    } catch (error) {
      ui.message = error.message || '周报暂未读取，请重试。';
    } finally {
      ui.loading = false;
      ui.loadedAt = Date.now();
      redrawReport(ui);
    }
  }

  function render(root, state) {
    if (!root) return;
    const scope = scopeFor(state);
    if (reportView?.key !== scope.key) {
      reportView = { ...scope, report: scope.isStudent ? null : demoReport(), loadedAt: 0 };
    }
    reportView.root = root;
    redrawReport(reportView);
    if (scope.isStudent && Date.now() - reportView.loadedAt > 8000) void loadReport(reportView);
  }

  async function loadPhaseMocks(ui) {
    if (ui.loading) return;
    ui.loading = true;
    ui.message = '';
    redrawPhaseMocks(ui);
    try { ui.data = await api().requestJson(endpoint + '/phase-mocks?' + new URLSearchParams({ stage: ui.stage })); }
    catch (error) { ui.message = error.message || '阶段检测卷未能读取。'; }
    finally { ui.loading = false; ui.loadedAt = Date.now(); redrawPhaseMocks(ui); }
  }

  async function openPhasePaper(ui, checkpoint, part) {
    if (ui.opening) return;
    ui.opening = true;
    ui.message = '';
    redrawPhaseMocks(ui);
    try {
      const questions = await Promise.all(part.questionIds.map(async (qId, index) => {
        const params = new URLSearchParams({ stage: ui.stage, subjectKey: part.key, qId });
        const { question } = await api().requestJson('/api/qbank/question?' + params);
        return { ...question, no: String(index + 1), options: (question.options || []).map(option =>
          typeof option === 'string' ? option : String(option.label || option.text || '')), nodeId: question.manualNodeId,
          nodeTitle: question.manualNodeTitle || '阶段考点' };
      }));
      const title = '第 ' + checkpoint.number + ' 阶段 · ' + part.label + '检测卷';
      ui.onStartPaper?.();
      ui.paper = {
        title, stage: ui.stage, subjectKey: part.key, examType: 'stage_mock', questions,
        saveGrading: async results => {
          const { grade } = await api().requestJson(endpoint + '/phase-mocks/self-check', {
            method: 'POST', body: {studentId:ui.state.studentId, stage: ui.stage, checkpointId: checkpoint.id,
              subjectKey:part.key,expectedVersion:part.grade?.recordedAt||'',
              marks:results.map(q=>({questionId:q.qId,selfMark:q.isCorrect?'right':'wrong'})) }
          });
          part.grade = grade;
          if (ui.data) {
            const current = ui.data.checkpoints.find(entry => entry.id === checkpoint.id)?.parts.find(entry => entry.key === part.key);
            if (current) current.grade = grade;
          }
          return grade;
        }
      };
    } catch (error) { ui.message = error.message; }
    finally { ui.opening = false; redrawPhaseMocks(ui); }
  }

  function redrawPhaseMocks(ui) {
    const root = ui.root;
    if (!root?.isConnected) return;
    const data = ui.data;
    root.innerHTML = `<section class="v2-card family-card" data-family-phase>
      <header class="family-report-header"><div><h3 class="v2-card-title">四次面授阶段检测</h3>
      <p>${!ui.isStudent ? '每完成 4 次两小时面授课，开放对应考点的阶段检测卷。' : data
        ? '已完成 ' + data.completedLessons + ' 次面授课 · 距下阶段检测还差 ' + data.remainingForNext + ' 次'
        : ui.loading ? '正在读取已上课次…' : '完成 4 次两小时面授课后开放对应检测卷。'}</p></div>
        ${ui.isStudent && !ui.paper ? `<button type="button" class="v2-btn v2-btn-sm" data-family-mock-refresh${ui.loading || ui.opening ? ' disabled' : ''}>刷新课次</button>` : ''}
      </header>
      ${ui.message ? `<p class="notice-box" role="status">${esc(ui.message)}</p>` : ''}
      ${ui.paper ? '<button type="button" class="v2-btn v2-btn-sm" data-family-mock-close>返回阶段检测列表</button><div data-family-mock-paper></div>'
        : data?.checkpoints.length ? `<div class="family-checkpoints">${[...data.checkpoints].reverse().map(checkpoint =>
          `<article class="family-checkpoint"><h4>第 ${checkpoint.number} 阶段 · 第 ${checkpoint.firstLesson}–${checkpoint.lastLesson} 次面授</h4>
            ${checkpoint.parts.map(part => `<div><span>${esc(part.label)} · ${part.questionIds.length} 题${part.uncoveredNodes ? ' · ' + part.uncoveredNodes + ' 个考点暂无题' : ''}
              ${part.grade ? ` · <strong>${part.grade.gradingMode==='teacher_verified'?'教师复核':'学生回填，待复核'} ${part.grade.score} / ${part.grade.maxScore}</strong>` : ''}</span>
              <button type="button" class="v2-btn v2-btn-sm" data-family-open-mock="${esc(checkpoint.id)}" data-family-subject="${esc(part.key)}"
                ${part.questionIds.length && !ui.opening&&part.grade?.gradingMode!=='teacher_verified' ? '' : 'disabled'}>${ui.opening ? '组卷中…' : part.grade?.gradingMode==='teacher_verified'?'教师已核验':part.grade?'修订回填':'打开阶段检测卷'}</button></div>`).join('')}
          </article>`).join('')}</div>` : ''}
    </section>`;
    root.querySelector('[data-family-mock-refresh]')?.addEventListener('click', () => loadPhaseMocks(ui));
    root.querySelector('[data-family-mock-close]')?.addEventListener('click', () => { ui.paper = null; redrawPhaseMocks(ui); });
    for (const button of root.querySelectorAll('[data-family-open-mock]')) {
      button.addEventListener('click', () => {
        const checkpoint = data.checkpoints.find(entry => entry.id === button.dataset.familyOpenMock);
        const part = checkpoint?.parts.find(entry => entry.key === button.dataset.familySubject);
        if (part) void openPhasePaper(ui, checkpoint, part);
      });
    }
    if (ui.paper) {
      const exam = window.MingshiV2Modules.Module4Exam;
      exam.render(root.querySelector('[data-family-mock-paper]'), ui.state, { view: 'targeted', paper: ui.paper });
      app()?.renderMath?.(root);
    }
  }

  function renderPhaseMocks(root, state, { onStartPaper } = {}) {
    if (!root) return;
    const scope = scopeFor(state);
    if (phaseView?.key !== scope.key) phaseView = { ...scope, loadedAt: 0 };
    phaseView.root = root;
    phaseView.state = state;
    phaseView.onStartPaper = onStartPaper;
    redrawPhaseMocks(phaseView);
    if (scope.isStudent && !phaseView.paper && Date.now() - phaseView.loadedAt > 8000) void loadPhaseMocks(phaseView);
  }

  function closePhasePaper() {
    if (!phaseView?.paper) return;
    phaseView.paper = null;
    redrawPhaseMocks(phaseView);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleFamilyReport = { render, renderPhaseMocks, closePhasePaper, reportBody, reportSubtitle,
    printReport, downloadImage, formatAck, adjustmentText, demoReport, clearedTopicsText, targetScoreText };
})();


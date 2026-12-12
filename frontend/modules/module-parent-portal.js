(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const family = () => window.MingshiV2Modules.ModuleFamilyReport;
  const study = () => window.MingshiV2Components?.ParentStudyReport;
  const esc = value => api().escapeHtml(value);
  const endpoint = '/api/parent';
  const signLabels = { weekly: '学情周报', replan: '已生效重排方案', lag: '逾期处置选择', phase: '阶段模考成绩' };
  const decisionLabels = { catchup: '保目标 · 补齐进度', lower: '保稳妥 · 申请教务审核降分' };
  let view;

  function getAccount() { return app()?.getSession?.() || api().getSessionAuth?.(); }

  function isCurrent(ui) {
    const account = getAccount();
    return view === ui && ui.root?.isConnected && account?.role === (ui.demo ? 'admin' : 'parent') &&
      (ui.root.dataset?.activeModule ?? 'parent') === 'parent' &&
      (account.accountId || account.studentId) === ui.owner;
  }

  function demoData() {
    const base = family().demoReport();
    const pendingReplan = [{ subject: '数学', targetScore: 90, forecastScore: 84, overdueDays: 2 }];
    return { ...base, completedLessons: base.weekLessons, pendingReplan, tokens: { weekly: 'sample-weekly', replan: 'sample-replan', lag: 'sample-lag' },
      weeklyGains: { since: base.week.start, through: base.week.end, greenCount: 4, yellowCount: 2, clearedRedCount: 4,
        cumulativeGreenPercent: 56, summary: '本周有 4 个考点达到绿灯标准，另有 2 个课堂已懂。下周优先练熟 2 个待练考点。'},
      weeklyClearedRedCount: 4, targetProgress: [{ subject: '数学', startScore: 60, currentScore: 84, targetScore: 90 }],
      phaseScores: [{ number: 1, subject: '数学', score: 84, maxScore: 100, recordedAt: new Date().toISOString(), snapshotId: 'sample-score' }],
      parentAcknowledgement: {}, signatureHistory: [] };
  }

  function receiptMarkup(entry) {
    if (!entry) return '';
    return `<p class="family-receipt" data-parent-receipt="${esc(entry.kind)}"><strong>已签字</strong> · ${esc(entry.displayName)} · ${esc(family().formatAck(entry))}
      ${entry.decision !== 'read' ? ' · ' + esc(decisionLabels[entry.decision]) : ''}</p>`;
  }

  function signatureForm(ui, kind, snapshot, saved) {
    if (saved) return receiptMarkup(saved);
    if (!snapshot || (!ui.demo && getAccount()?.membershipStatus === 'archived')) return '';
    const disabled = ui.saving ? ' disabled' : '';
    return `<form class="family-ack-form parent-signature" data-parent-sign="${kind}" data-snapshot="${esc(snapshot)}">
      ${kind === 'lag' ? `<fieldset${disabled}><legend>请选择重排方案</legend>${Object.entries(decisionLabels).map(([key, label]) =>
        `<label><input type="radio" name="decision" value="${key}" required> ${esc(label)}</label>`).join('')}</fieldset>` : ''}
      <label><input type="checkbox" name="confirmed" required${disabled}> 已核对此${signLabels[kind]}</label>
      <button type="submit" class="v2-btn v2-btn-primary v2-btn-sm"${disabled}>家长知晓并确认签字</button>
    </form>`;
  }

  function lessonsMarkup(report) {
    return `<details class="family-block parent-completed"><summary>查看累计已上课次明细（${report.lessonsCompleted} 次）</summary>
      ${report.completedLessons?.length ? `<ul class="scene-node-list family-lessons">${report.completedLessons.map(lesson => `<li>
        <span>${esc(lesson.completedDate)} · ${esc(lesson.subject)} · 第 ${lesson.number} 次 · ${lesson.minutes} 分钟</span>
        <strong>${esc(lesson.topics?.join('、') || '已完成')}</strong>
      </li>`).join('')}</ul>` : '<p>暂无出勤明细。</p>'}</details>`;
  }

  function gradesMarkup(ui, report) {
    return `<section class="family-block" data-parent-phase-scores><h3>阶段全真模考成绩单</h3>
      ${report.phaseScores.length ? `<div class="family-checkpoints">${report.phaseScores.map(grade => `<article class="family-checkpoint">
        <h4>${grade.number ? `第 ${grade.number} 阶段` : '历史阶段'} · ${esc(grade.subject)}</h4><p><strong>${grade.verification?'教师复核':'学生回填，待复核'} · ${grade.score} / ${grade.maxScore} 分</strong> · ${esc(family().formatAck(grade))}</p>
        ${grade.verification?`<p>限时 ${esc(grade.verification.minutes)} 分钟 · ${esc(grade.verification.profile?.join('、')||'难度待核对')}</p>`:'<p>此项只表示已收到自评，未纳入实测成绩。</p>'}
        ${signatureForm(ui, 'phase', grade.snapshotId, grade.acknowledgement)}</article>`).join('')}</div>` : '<p>暂无出分记录。</p>'}
    </section>`;
  }

  function reportIdentity(report) {
    const week=report.week;
    if (!week?.start||!report.tokens.weekly) return '';
    const taught=report.teachingSummary;
    return `<div class="family-version" data-report-identity><strong>${esc(report.alias)} · ${esc(report.periodTitle||'周报')}</strong>
      <p>${esc(week.start)} 至 ${esc(week.end)} · 版本 ${esc(report.tokens.weekly.slice(0,10))}</p>
      ${taught?`<p>本次按教学周签收。对应自然周 ${esc(report.naturalWeek.start)} 至 ${esc(report.naturalWeek.end)}。</p>
        <p>${taught.daysPlanned?`出勤过关 ${taught.daysCompleted} / ${taught.daysPlanned} 天`:'本周暂无排期'} · ${taught.exam?.completed?`周考已出分 ${taught.exam.completed} 科`:'等待周考成绩'}</p>`:''}
      ${report.weeklyGains?.latestComment?.text?`<p>教师简评　${esc(report.weeklyGains.latestComment.text)}</p>`:''}
      </div>`;
  }

  function confirmationsMarkup(ui, report) {
    const current = report.parentAcknowledgement;
    const pending = Object.entries(report.tokens).filter(([kind]) => !current[kind]).length + report.phaseScores.filter(item => !item.acknowledgement).length;
    return `<section class="workbench-card parent-confirmations" data-parent-confirmations><h2>今日需家长在线确认签字事项</h2>
      <p><strong>${pending}</strong> 项待确认${report.phaseScores.some(item => !item.acknowledgement) ? ' · 模考成绩可在下方签字' : ''}</p>
      ${report.pendingReplan?.length ? `<details class="parent-pending-replan" data-parent-pending-replan><summary>${current.lag ? '查看已确认的逾期处置' : '进度逾期 · 选择处置方案'}</summary>
        <ul>${report.pendingReplan.map(row => `<li>${esc(row.subject)} · 逾期 ${row.overdueDays} 天 · 目标 ${row.targetScore} 分 · 当前预计 ${row.forecastScore} 分</li>`).join('')}</ul>
        <p>签字会记录方案选择。目标分调整由教务审核。</p>${signatureForm(ui, 'lag', report.tokens.lag, current.lag)}
      </details>` : ''}
      ${report.adjustments?.length ? `<article><h4>已生效的重排方案</h4><ul>${report.adjustments.map(row => `<li>${esc(family().adjustmentText(row))}</li>`).join('')}</ul>
        ${signatureForm(ui, 'replan', report.tokens.replan, current.replan)}</article>` : ''}
      ${report.tokens.weekly ? `<article data-parent-weekly-sign tabindex="-1"><h4>学情周报</h4>${reportIdentity(report)}${signatureForm(ui, 'weekly', report.tokens.weekly, current.weekly)}</article>` : ''}
      ${report.signatureHistory?.length ? `<details><summary>我的签字记录（${report.signatureHistory.length} 条）</summary><ul>
        ${report.signatureHistory.map(entry => `<li>${esc(signLabels[entry.kind])}${entry.periodStart?' · '+esc(entry.periodStart)+' 起 · 版本 '+esc(entry.snapshotId.slice(0,10)):''} · ${esc(family().formatAck(entry))}${entry.decision !== 'read' ? ' · ' + esc(decisionLabels[entry.decision]) : ''}
          ${entry.phase ? ` · ${esc(entry.phase.subject)} ${entry.phase.score} / ${entry.phase.maxScore} 分` : ''}</li>`).join('')}
      </ul></details>` : ''}
    </section>`;
  }

  function scoreSummary(report) {
    const lanes = report.targetProgress || [];
    const target = lane => {
      const percent = Math.max(0, Math.min(100, Math.round(100 * lane.currentScore / lane.targetScore)));
      return `<div class="parent-target"><span>${esc(family().targetScoreText(lane))}</span>
        <progress max="100" value="${percent}" aria-label="${esc(lane.subject)}目标分进度"></progress></div>`;
    };
    const total = lanes.reduce((sum, lane) => ({ subject: '已规划学科', currentScore: sum.currentScore + lane.currentScore,
      targetScore: sum.targetScore + lane.targetScore }), { currentScore: 0, targetScore: 0 });
    const targets = lanes.length > 1 ? target(total) + `<details class="parent-target-breakdown"><summary>查看各科目标分</summary>${lanes.map(target).join('')}</details>`
      : lanes.map(target).join('');
    return `<section class="workbench-card"><h2>本周孩子学得怎样</h2>
      <p>${esc(family().clearedTopicsText(report.weeklyClearedRedCount))}</p>
      <h3 class="parent-target-heading">规划估计与目标分</h3>${targets || '<p>确认现在的水平和目标分后，这里会显示进度。</p>'}</section>`;
  }

  function growthMarkup(ui,report){
    if(!window.MrxuGrowth?.render)return '';
    return window.MrxuGrowth.render(report,{allowExport:!ui.demo&&getAccount()?.role==='parent'&&
      getAccount()?.membershipStatus!=='archived'&&ui.selected===report.studentId});
  }

  async function exportGrowth(ui,trigger){
    const {report,selected,version}=ui;
    if(ui.demo||!isCurrent(ui)||!selected||report?.studentId!==selected||ui.busy||trigger.disabled)return;
    const status=trigger.closest('[data-growth-archive]').querySelector('[data-export-notice]');
    const live=()=>trigger.isConnected&&isCurrent(ui)&&ui.version===version&&ui.selected===selected&&ui.report===report;
    trigger.disabled=true;
    status.textContent='正在核对绑定关系和当前报告…';
    try{
      const query=new URLSearchParams({studentId:selected,periodStart:report.week.start});
      const {report:fresh}=await api().requestJson(endpoint+'/report?'+query,{upgradeOnLocked:false});
      if(!live())return;
      if(fresh.studentId!==selected||fresh.week.start!==report.week.start||
        JSON.stringify(fresh.growth)!==JSON.stringify(report.growth)){
        status.textContent='孩子、周期或阶段记录已更新，请刷新报告后重新导出。';return;
      }
      window.MrxuGrowth.download(fresh.growth);
      status.textContent='已生成本地脱敏案例。未上传或公开，请在对外展示前核对并取得同意。';
    }catch(e){if(live())status.textContent='未能核对当前绑定和档案。请刷新后再导出。';}
    finally{if(live())trigger.disabled=false;}
  }

  function gainsMarkup(gains) {
    if (!gains) return '';
    const contactText = '联系专属老师扩科 / 续期';
    const advisor = gains.advisor?.url;
    return `<section class="parent-weekly-gains" aria-labelledby="parentWeeklyGainsTitle">
      <h2 id="parentWeeklyGainsTitle">本周提分战报</h2>
      <p>${esc(gains.summary)}</p>
      <dl class="parent-gain-metrics">
        <div><dt>本周达到绿灯标准</dt><dd>${Number(gains.greenCount)} 个</dd></div>
        <div><dt>课堂已懂待练</dt><dd>${Number(gains.yellowCount)} 个</dd></div>
        <div><dt>当前绿灯占比</dt><dd>${Number(gains.cumulativeGreenPercent)}%</dd></div>
      </dl>
      <div class="parent-lesson-comment"><strong>老师最新课后学情简评</strong>
        <p>${esc(gains.latestComment?.text || '老师提交结课简评后会显示在这里。')}</p>
        ${gains.latestComment ? `<small>${esc(gains.latestComment.subject || '面授课')} · ${esc(family().formatAck(gains.latestComment))}</small>` : ''}
      </div>
      <div class="scene-actions"><button class="v2-btn" type="button" data-parent-gain-poster>生成本周提分打卡海报</button>
        ${advisor ? `<a class="v2-btn v2-btn-primary" href="${esc(advisor)}" target="_blank" rel="noopener noreferrer">${contactText}</a>`
          : `<button class="v2-btn v2-btn-primary" type="button" data-offline-enrollment>${contactText}</button>`}
      </div><p role="status" data-parent-poster-status></p>
    </section>`;
  }

  async function openGainsPoster(ui, button) {
    const gains = ui.report?.weeklyGains;
    if (!gains || button.disabled) return;
    button.disabled = true;
    const status = ui.root.querySelector('[data-parent-poster-status]');
    status.textContent = '正在生成海报…';
    try {
      const { default: createQr } = await import('/public/membership/qrcode.js');
      const qr = createQr(0, 'M');
      qr.addData('https://mrxu.uk/');
      qr.make();
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1110;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('当前浏览器无法生成海报。');
      const write = (message, x, y, size, color, weight = 500) => {
        context.fillStyle = color;
        context.font = `${weight} ${size}px "PingFang SC","Microsoft YaHei",sans-serif`;
        context.fillText(message, x, y);
      };
      context.fillStyle = '#e2f4e9';
      context.fillRect(0, 0, 900, 1110);
      context.fillStyle = '#fff';
      context.fillRect(44, 44, 812, 1022);
      context.fillStyle = '#116442';
      context.fillRect(44, 44, 812, 242);
      write('考点消灯', 96, 132, 30, '#ceefdc', 700);
      write('本周提分打卡', 96, 220, 62, '#fff', 700);
      write(`${gains.since} 至 ${gains.through}`, 96, 353, 30, '#295b47');
      write('本周消灯数', 96, 475, 29, '#295b47');
      write(`${gains.clearedRedCount} 个`, 96, 566, 74, '#116442', 700);
      write('累计绿灯占比', 490, 475, 29, '#295b47');
      write(`${gains.cumulativeGreenPercent}%`, 490, 566, 74, '#116442', 700);
      context.fillStyle = '#d3eadc';
      context.fillRect(96, 635, 708, 2);
      write(`本周绿灯 ${gains.greenCount} 个  ·  已懂待练 ${gains.yellowCount} 个`, 96, 719, 35, '#153e2b', 700);
      write('扫码了解考点消灯', 96, 873, 32, '#153e2b', 700);
      write('mrxu.uk', 96, 931, 28, '#295b47');
      const modules = qr.getModuleCount();
      const cell = 6;
      const left = 758 - modules * cell;
      const top = 800;
      context.fillStyle = '#123e2b';
      for (let row = 0; row < modules; row++) for (let column = 0; column < modules; column++) {
        if (qr.isDark(row, column)) context.fillRect(left + column * cell, top + row * cell, cell, cell);
      }
      if (!isCurrent(ui) || ui.report?.weeklyGains !== gains) return;
      const data = canvas.toDataURL('image/png');
      const dialog = document.createElement('dialog');
      dialog.className = 'parent-gains-poster';
      dialog.setAttribute('aria-label', '本周提分打卡海报');
      dialog.innerHTML = '<h2>本周提分打卡海报</h2><p>长按图片即可保存或分享。</p><div class="scene-actions"></div>';
      const image = new Image();
      image.alt = `本周消灯 ${gains.clearedRedCount} 个，累计绿灯占比 ${gains.cumulativeGreenPercent}%`;
      image.src = data;
      dialog.insertBefore(image, dialog.lastElementChild);
      const download = Object.assign(document.createElement('a'), { className: 'v2-btn v2-btn-primary',
        href: data, download: '本周提分打卡海报.png', textContent: '保存图片' });
      const close = Object.assign(document.createElement('button'), { className: 'v2-btn', type: 'button', textContent: '关闭' });
      close.addEventListener('click', () => dialog.close());
      dialog.lastElementChild.append(download, close);
      dialog.addEventListener('close', () => dialog.remove(), { once: true });
      ui.root.append(dialog);
      dialog.showModal();
      status.textContent = '';
    } catch (error) {
      status.textContent = error.message || '暂时无法生成海报。';
    } finally {
      button.disabled = false;
    }
  }

  function evidenceMarkup(report) {
    const events=report.evidence?.events || [];
    if (!events.length) return '<section class="workbench-card"><h3>掌握依据</h3><p>完成独立练习或课堂验收后，这里会显示原答、核验方式和复测进度。</p></section>';
    const grouped=new Map();
    for (const event of events) {
      if (!grouped.has(event.nodeId)) grouped.set(event.nodeId,[]);
      grouped.get(event.nodeId).push(event);
    }
    return `<section class="workbench-card family-evidence" data-mastery-evidence><h3>隔日独立通过 ${report.evidence.stableCount} 个考点</h3>
      <p>绿灯表示当次正确率达到 90%。稳定掌握还需要另一天独立完成至少两道陌生题，且没有标记不确定。</p>
      ${Array.from(grouped.values()).map(history=>`<details><summary>${esc(history[0].title)} · ${esc(history[0].status)}</summary>
        ${history.map(event=>`<article><strong>${esc(event.label)} · ${esc(event.source)}</strong>
        <p>${esc(new Date(event.recordedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}))}　样本 ${Number(event.sampleSize)} 题 ·
          ${event.denominator?String(event.numerator)+'/'+event.denominator:'尚未计分'} · 核验人 ${esc(event.verifiedBy)}</p>
        <ol>${event.items.map(q=>`<li>${esc(q.prompt || q.id)}<p>${q.judgement?'课堂点灯 · '+lightNames[q.judgement]:q.score!==undefined?'得分 '+q.score+'/'+q.max:'原答　'+esc(q.given || '未作答')+' · '+(q.correct==null?'待核对':q.correct?'答对':'答错')}${q.unsure?' · 不确定':''}</p></li>`).join('')}</ol>
        </article>`).join('')}</details>`).join('')}</section>`;
  }

  function reportMarkup(ui) {
    const report = ui.report;
    if (!report) return ui.busy ? '<p role="status">正在读取学情…</p>' : '';
    if(report.hasLearningData===false&&!report.phaseScores?.length&&!report.growth?.subjects?.length) return '<section class="workbench-card" data-report-empty><h2>等待第一份学习记录</h2><p>排好首周计划或完成第一次练习后，这里会显示学情周报和签字入口。已提交的试卷诊断可在下方档案中查看。</p></section>';
    return `${gainsMarkup(report.weeklyGains)}
      ${scoreSummary(report)}
      ${confirmationsMarkup(ui, report)}
      ${growthMarkup(ui,report)}
      <p class="family-lesson-banner">两小时面授课 <strong>${report.lessonsScheduled?`已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次`:'尚未排期，正式预约后显示上课时间'}</strong></p>
      ${family().reportBody(report)}${evidenceMarkup(report)}${gradesMarkup(ui, report)}${lessonsMarkup(report)}
      <div class="scene-actions">
        <button type="button" class="v2-btn v2-btn-primary" data-parent-png${report.hasLearningData ? '' : ' disabled'}>查看和保存战报长图</button>
        <button type="button" class="v2-btn" data-parent-print>打印周报</button>
        ${!ui.demo ? `<button type="button" class="v2-btn" data-parent-word${ui.downloading || !report.hasLearningData ? ' disabled' : ''}>${ui.downloading ? '正在导出…' : '导出 Word 周报'}</button>` : ''}
      </div>`;
  }


  const subjectNames = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '政治', hist: '历史', geo: '地理' };
  const lightNames = { gray:'灰灯',red:'红灯',yellow:'黄灯',green:'绿灯' };

  function diagnosisMarkup(diagnosis) {
    const counts = diagnosis.fourColorSummary?.counts || {};
    const rows = diagnosis.items || diagnosis.recognizedItems || [];
    const handout = diagnosis.trialHandout || {};
    const topics = Array.isArray(handout) ? handout : handout.topics || [];
    return `<p>${Object.entries(lightNames).map(([key, name]) => name + ' ' + (Number(counts[key]) || 0)).join(' · ')}</p>
      ${rows.length ? `<ul>${rows.map(row => `<li>${esc(row.nodeTitle || row.topic || row.questionLabel || row.questionNumber || '试题')} · ${esc(lightNames[row.light || row.color] || '待确认')}</li>`).join('')}</ul>` : ''}
      ${topics.length ? `<h4>试用提高讲义</h4>${topics.map(topic => `<details><summary>${esc(topic.nodeTitle || topic.topicTitle || topic.title || '靶向考点')}</summary>
        ${[topic.summary, topic.explanation].filter(value => typeof value === 'string').map(text => `<p>${esc(text)}</p>`).join('')}
        ${(topic.questions || []).map(question => `<p>${esc(question.stem || question.stemText)}</p>`).join('')}</details>`).join('')}` : ''}`;
  }

  function mountDiagnosisArchive(root, { studentId = '', gradeBand = '', parent = false } = {}) {
    if (!root) return;
    const path = parent ? endpoint + '/diagnoses' : '/api/v1/enrollment/diagnoses';
    const params = new URLSearchParams(parent ? { studentId } : {});
    const list = root.querySelector('[data-diagnosis-rows]');
    const feedback = root.querySelector('[data-diagnosis-feedback]');
    let nextOffset = 0;
    let busy = false;

    async function load(append = false) {
      if (busy) return;
      busy = true;
      feedback.textContent = '正在读取试卷诊断…';
      try {
        const query = new URLSearchParams(params);
        if (append) query.set('offset', nextOffset);
        const { diagnoses = [], nextOffset: next } = await api().requestJson(path + '?' + query);
        if (!append) list.replaceChildren();
        list.querySelector('[data-diagnosis-more]')?.remove();
        for (const record of diagnoses) {
          const details = document.createElement('details');
          details.innerHTML = `<summary>${esc(String(record.createdAt || '').slice(0, 10))} · ${esc(subjectNames[record.subjectKey] || record.subjectKey || '试卷')}诊断</summary><div></div>`;
          details.ontoggle = async () => {
            const target = details.querySelector('div');
            if (!details.open || details.dataset.loaded === 'true' || details.dataset.loading === 'true') return;
            details.dataset.loading = 'true';
            target.textContent = '正在读取报告…';
            try {
              const query = new URLSearchParams(params);
              query.set('diagId', record.diagId);
              const { diagnosis } = await api().requestJson(path + '?' + query);
              target.innerHTML = diagnosisMarkup(diagnosis);
              details.dataset.loaded = 'true';
            } catch (error) { target.textContent = error.message; }
            finally { details.dataset.loading = 'false'; }
          };
          list.append(details);
        }
        if (next != null) {
          nextOffset = next;
          const more = document.createElement('button');
          more.type = 'button';
          more.className = 'v2-btn';
          more.dataset.diagnosisMore = '';
          more.textContent = '查看更多诊断';
          more.onclick = () => void load(true);
          list.append(more);
        }
        feedback.textContent = !append && !diagnoses.length ? '还没有保存的试卷诊断。' : '';
      } catch (error) { feedback.textContent = error.message; }
      finally { busy = false; }
    }
    root.addEventListener('toggle', () => { if (root.open && !list.childNodes.length) void load(); });
    const form = root.querySelector('[data-parent-upload]');
    if (!form) return;
    let attemptId, prepared;
    form.onchange = () => { attemptId = undefined; prepared = undefined; };
    form.onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      const files = [...form.elements.images.files];
      if (!files.length || files.length > 3) {
        feedback.textContent = '请选择 1 至 3 张试卷照片。';
        return;
      }
      const body = new FormData(form);
      body.set('subdomain', ['junior', 'senior', 'art'].includes(gradeBand) ? gradeBand : form.elements.subdomain.value);
      const fingerprintKey = 'mrxu_parent_device';
      let fingerprint = '';
      try {
        fingerprint = localStorage.getItem(fingerprintKey) || crypto.randomUUID().replaceAll('-', '');
        localStorage.setItem(fingerprintKey, fingerprint);
      } catch { fingerprint = crypto.randomUUID().replaceAll('-', ''); }
      body.set('deviceFingerprint', fingerprint);
      const fields = [...form.elements].filter(input => !input.disabled);
      fields.forEach(input => { input.disabled = true; });
      busy = true;
      feedback.textContent = '正在压缩试卷照片…';
      try {
        const { prepareUploadPhoto } = await import('/public/shared/photo-upload.mjs?v=sha256-ea152690d8fe26a7ddad');
        prepared ||= [];
        body.delete('images');
        for (const [index, file] of files.entries()) {
          prepared[index] ||= (await prepareUploadPhoto(file)).upload;
          body.append('images', prepared[index]);
        }
        if (!form.isConnected) return;
        attemptId ||= crypto.randomUUID();
        body.set('requestId', attemptId);
        feedback.textContent = '正在识别试卷，请稍候…';
        await api().requestJson(path + '/upload?' + params, { method: 'POST', body, timeoutMs: 180000 });
        window.dispatchEvent?.(new Event('mrxu-workbench-update'));
        form.reset();
        attemptId = prepared = undefined;
        busy = false;
        await load();
        if (!feedback.textContent) feedback.textContent = '诊断已保存。';
      } catch (error) { feedback.textContent = error.message; }
      finally { busy = false; fields.forEach(input => { input.disabled = false; }); }
    };
  }

  function archiveMarkup(parent = false, gradeBand = '') {
    const knownGrade = ['junior', 'senior', 'art'].includes(gradeBand);
    return `<details class="workbench-card" data-diagnosis-archive>
      <summary>拍卷诊断与试用提高讲义</summary>
      ${parent ? `<form class="account-form" data-parent-upload>
        ${knownGrade ? '' : '<label>孩子学段<select class="v2-select" name="subdomain"><option value="junior">初中</option><option value="senior">高中</option><option value="art">艺考文化课</option></select></label>'}
        <label>试卷照片（最多 3 张，上传前自动压缩）<input class="v2-input" type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple required></label>
        <p>上传前请遮挡姓名、考号和学校信息。</p>
        <button type="submit" class="v2-btn v2-btn-primary">上传照片并诊断</button></form>` : ''}
      <p role="status" data-diagnosis-feedback></p><div class="account-diagnosis-list" data-diagnosis-rows></div></details>`;
  }

  function openBindDialog(ui, { code = '', redeem = false } = {}) {
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog';
    dialog.setAttribute('aria-labelledby', 'parentBindTitle');
    dialog.innerHTML = `<header class="account-dialog-head"><h2 id="parentBindTitle">绑定其他孩子</h2>
      <button type="button" class="account-dismiss" aria-label="关闭绑定">×</button></header>
      <form class="account-form"><label>孩子的 6 位绑定码<input class="v2-input" name="bindCode" pattern="[A-Za-z0-9]{6}" minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters" required></label>
      <label>与孩子关系（选填）<input class="v2-input" name="relationLabel" maxlength="30" placeholder="例如 妈妈"></label>
      <button class="v2-btn v2-btn-primary" type="submit">绑定孩子</button></form><p role="status"></p>`;
    const form = dialog.querySelector('form');
    form.elements.bindCode.value = code;
    if (redeem) dialog.querySelector('[role=status]').textContent = '确认绑定后，将为该学员打开权益兑换。';
    const button = form.querySelector('button');
    dialog.querySelector('.account-dismiss').onclick = () => { if (!button.disabled) dialog.close(); };
    dialog.addEventListener('cancel', event => { if (button.disabled) event.preventDefault(); });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled || !isCurrent(ui)) return;
      button.disabled = true;
      const body = Object.fromEntries(new FormData(form));
      try {
        const result = await api().requestJson(endpoint + '/bind', { method: 'POST', body: { ...body, bindCode: body.bindCode.toUpperCase() }, upgradeOnLocked: false });
        dialog.close();
        if (!isCurrent(ui)) return;
        const selected = result.studentId || result.student?.studentId;
        if (usesStudy(ui)) study().refresh(ui.root.querySelector('[data-parent-study-host]'), selected);
        else ui.studentsRequest = loadStudents(ui, selected);
        if (redeem && selected) app().openMembership({ studentId: selected, manual: true, redeem: true });
      } catch (error) { dialog.querySelector('[role=status]').textContent = error.message; }
      finally { button.disabled = false; }
    };
    document.body.append(dialog);
    dialog.showModal();
  }

  function usesStudy(ui) { return !ui.demo && !ui.classic && !!study(); }

  async function enterWorkspace(ui) {
    const url = new URL(window.location.href);
    const query = url.searchParams;
    const codes = query.getAll('code');
    const code = codes.length === 1 && /^[a-z0-9]{6}$/i.test(codes[0]) ? codes[0].toUpperCase() : '';
    const redeem = query.get('redeem') === '1';
    const sign = query.get('sign') === 'weekly';
    const preferred = sign ? query.get('studentId') : '';
    ui.periodStart=sign?query.get('periodStart')||'':'';
    ui.wantedVersion=sign?query.get('reportVersion')||'':'';
    if (codes.length || redeem || sign) {
      for (const key of ['code','redeem','sign','studentId','periodStart','reportVersion']) query.delete(key);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
    await loadStudents(ui, preferred);
    if (!isCurrent(ui)) return;
    if (codes.length || (redeem && ui.students?.length === 0)) {
      openBindDialog(ui, { code, redeem });
    } else if (redeem) {
      app().openMembership({ studentId: ui.selected, manual: true, redeem: true });
    } else if (sign && (!preferred || preferred === ui.selected)) {
      ui.root.querySelector('[data-parent-weekly-open]')?.click();
    }
  }

  function drawStudy(ui) {
    let host = ui.root.querySelector('[data-parent-study-host]');
    if (!host) {
      ui.root.innerHTML = '<div data-parent-portal data-parent-study-host></div>';
      host = ui.root.querySelector('[data-parent-study-host]');
    }
    study().mount(host, {
      signedIn: true,
      studentId: ui.selected,
      week:ui.report?.teachingSummary?.week,
      onChooseStudent: studentId => {
        if (ui.selected!==studentId) {ui.report=null;ui.periodStart='';ui.wantedVersion='';}
        ui.selected=studentId;
      },
      onBind: () => openBindDialog(ui),
      onClassic: (studentId,periodStart,growth=false) => {
        ui.periodStart=periodStart||'';ui.wantedVersion='';
        study().unmount(host);
        ui.classic = true;
        ui.studentsRequest = loadStudents(ui, studentId);
        if(growth)void ui.studentsRequest.then(()=>{
          if(!isCurrent(ui)||ui.selected!==studentId)return;
          const card=ui.root.querySelector('[data-growth-archive]')||ui.root.querySelector('[data-report-empty]');
          card?.scrollIntoView({block:'start'});
          card?.focus({preventScroll:true});
        });
      }
    });
  }

  function draw(ui) {
    if (!isCurrent(ui)) return;
    if (usesStudy(ui)) { drawStudy(ui); return; }
    const weeklyStatus = ui.report?.parentAcknowledgement?.weekly;
    const archived = getAccount()?.membershipStatus === 'archived';
    const selectedChild = ui.students?.find(student => student.studentId === ui.selected);
    const gradeBand = selectedChild?.gradeBand || (selectedChild?.stage === 'art_culture' ? 'art' : selectedChild?.stage);
    ui.root.innerHTML = `<section class="family-card parent-portal workbench-page" data-parent-portal>
      <header class="family-report-header workbench-page-head"><div><h1>家长工作台</h1>
        ${ui.demo ? '<p>演示数据 · 签字仅在当前演示中可见</p>' : ''}
        ${ui.report ? `<p>${esc(family().reportSubtitle(ui.report))}</p>` : ''}</div>
        ${!archived && ui.report?.tokens.weekly ? `<button type="button" class="v2-btn ${weeklyStatus ? '' : 'v2-btn-primary'}" data-parent-weekly-open>
          ${weeklyStatus ? '查看本周周报签字' : '在线确认签字本周周报'}</button>` : ''}
        ${!ui.demo && ui.students?.length ? `<div class="scene-actions"><label>查看学员 <select class="v2-select" data-parent-student>
          ${ui.selectionBlocked?'<option value="">请核对并选择孩子</option>':''}${ui.students.map(student => `<option value="${esc(student.studentId)}"${student.studentId === ui.selected ? ' selected' : ''}>${esc(student.displayName)}</option>`).join('')}
        </select></label><button class="v2-btn v2-btn-sm" type="button" data-parent-refresh${ui.busy ? ' disabled' : ''}>刷新</button></div>` : ''}
        ${!ui.demo ? `<div class="scene-actions">
          ${study() && ui.selected ? '<button class="v2-btn" type="button" data-parent-study-back>查看日报与周报</button>' : ''}
          <button class="v2-btn" type="button" data-parent-bind>＋ 绑定孩子</button>
          <button class="v2-btn" type="button" data-parent-redeem>兑换权益</button></div>` : ''}
      </header>
      ${ui.notice ? `<p role="status" class="notice-box">${esc(ui.notice)}</p>` : ''}
      ${!ui.demo && ui.report && !ui.report.tokens.weekly ? '<p>本周暂无待签周报，孩子有学习记录后即可在此签字。</p>' : ''}
      ${ui.students?.length === 0 ? '<p>当前没有绑定孩子，可输入孩子账号中的六位绑定码。</p>' : reportMarkup(ui)}
      ${!ui.demo && ui.selected ? '<div data-workbench-archive></div>' + archiveMarkup(!archived, gradeBand) : ''}
      ${!ui.demo && !ui.students && !ui.busy ? '<button type="button" class="v2-btn v2-btn-sm" data-parent-retry>重新读取</button>' : ''}
      ${!document.getElementById('v2WorkspaceLegalFooter') && window.MrxuLegal?.footerMarkup
        ? `<footer class="site-legal-footer no-print" aria-label="合规与公开致谢">${window.MrxuLegal.footerMarkup()}</footer>` : ''}
    </section>`;
    if (!ui.demo && ui.selected) {
      ui.fileArchive = window.MingshiV2Components?.FileArchive?.mount(ui.root.querySelector('[data-workbench-archive]'), { studentId: ui.selected, previous: ui.fileArchive });
    }
    mountDiagnosisArchive(ui.root.querySelector('[data-diagnosis-archive]'), { parent: true, studentId: ui.selected, gradeBand });
    ui.root.querySelector('[data-parent-bind]')?.addEventListener('click', () => openBindDialog(ui));
    ui.root.querySelector('[data-parent-redeem]')?.addEventListener('click', () => {
      if (ui.students?.length === 0) return openBindDialog(ui, { redeem: true });
      app().openMembership({ studentId: ui.selected, manual: true, redeem: true });
    });
    ui.root.querySelector('[data-parent-study-back]')?.addEventListener('click', () => { ui.classic = false; draw(ui); });
    ui.root.querySelector('[data-parent-student]')?.addEventListener('change', event => {
      ui.selected = event.target.value;
      ui.periodStart='';ui.wantedVersion='';ui.selectionBlocked=false;
      ui.report = null;
      ui.notice = '';
      void refreshReport(ui);
    });
    ui.root.querySelector('[data-parent-refresh]')?.addEventListener('click', () => { ui.notice = ''; void refreshReport(ui); });
    ui.root.querySelector('[data-parent-weekly-open]')?.addEventListener('click', () => {
      const target = ui.root.querySelector('[data-parent-weekly-sign]');
      const group=target?.closest('[data-parent-confirmations]');
      const showHeading=group&&target.getBoundingClientRect().bottom-group.getBoundingClientRect().top<window.innerHeight-140;
      (showHeading?group:target)?.scrollIntoView({block:'start'});
      (target?.querySelector('input[name="confirmed"]') || target)?.focus({ preventScroll: true });
    });
    ui.root.querySelector('[data-parent-retry]')?.addEventListener('click', () => void loadStudents(ui));
    ui.root.querySelector('[data-growth-export]')?.addEventListener('click',event=>void exportGrowth(ui,event.currentTarget));
    ui.root.querySelector('[data-parent-gain-poster]')?.addEventListener('click', event => void openGainsPoster(ui, event.currentTarget));
    ui.root.querySelector('[data-parent-png]')?.addEventListener('click', () => family().downloadImage(ui.report, { preview: true }).catch(error => {
      ui.notice = error.message || '周报长图未能导出。';
      draw(ui);
    }));
    ui.root.querySelector('[data-parent-print]')?.addEventListener('click', () => family().printReport(ui.report));
    ui.root.querySelector('[data-parent-word]')?.addEventListener('click', () => void exportWord(ui));
    for (const form of ui.root.querySelectorAll('[data-parent-sign]')) {
      form.addEventListener('submit', event => { event.preventDefault(); void sign(ui, form); });
    }
  }

  async function loadStudents(ui, preferred = ui.selected) {
    const version = ++ui.version;
    ui.busy = true;
    ui.notice = '';
    ui.report = null;
    ui.selected = '';
    ui.students = null;
    draw(ui);
    try {
      const { students } = await api().requestJson(endpoint + '/students', { upgradeOnLocked: false });
      if (!isCurrent(ui) || ui.version !== version) return;
      ui.students = Array.isArray(students) ? students : [];
      if (ui.students.length) {
        const matched = ui.students.some(student => student.studentId === preferred);
        ui.selectionBlocked=Boolean(preferred&&!matched);
        ui.selected = matched ? preferred : ui.selectionBlocked?'':ui.students[0].studentId;
        if (ui.selectionBlocked) {
          ui.periodStart='';ui.wantedVersion='';
          ui.notice = '当前账号未绑定链接中的学员，请先核对孩子姓名。';
          return;
        }
        await refreshReport(ui);
      }
    } catch (error) { if (ui.version === version) ui.notice = error.message || '无法读取绑定的学员。'; }
    finally { if (ui.version === version) { ui.busy = false; draw(ui); } }
  }

  async function refreshReport(ui) {
    if(!ui.selected)return;
    const version = ++ui.version;
    ui.busy = true;
    draw(ui);
    try {
      const { report } = await api().requestJson(endpoint + '/report?' + new URLSearchParams({studentId:ui.selected,...(ui.periodStart?{periodStart:ui.periodStart}:{})}), { upgradeOnLocked: false });
      if (isCurrent(ui) && ui.version === version) {
        if(report.studentId&&report.studentId!==ui.selected || ui.periodStart&&report.week?.start!==ui.periodStart) {
          ui.report=null;ui.periodStart='';throw new Error('孩子或报告周期已变化，请点击刷新核对。');
        }
        ui.report=report;
        if(ui.wantedVersion && report.tokens.weekly!==ui.wantedVersion) {
          ui.notice='报告已经更正，原链接版本已失效。请重新阅读当前版本再签收。';
          ui.wantedVersion='';
        }
      }
    } catch (error) {
      if (ui.version === version) ui.notice = error.message || '无法读取学员学情。';
    } finally {
      if (ui.version === version) { ui.busy = false; draw(ui); }
    }
  }

  async function sign(ui, form) {
    if (ui.saving || !ui.report || !form.reportValidity()) return;
    const data = new FormData(form);
    const selection = ui.selected;
    const body = { studentId: selection, kind: form.dataset.parentSign, snapshotId: form.dataset.snapshot,
      confirmed: data.has('confirmed'), decision: data.get('decision') || 'read',...(ui.report.week?.start?{periodStart:ui.report.week.start}:{}) };
    ui.saving = true;
    ui.notice = '';
    draw(ui);
    try {
      if (ui.demo) {
        const receipt = { ...body, displayName: '演示家长', recordedBy: 'parent_account', recordedAt: new Date().toISOString() };
        ui.report.signatureHistory.unshift(receipt);
        if (body.kind === 'phase') ui.report.phaseScores.find(grade => grade.snapshotId === body.snapshotId).acknowledgement = receipt;
        else ui.report.parentAcknowledgement[body.kind] = receipt;
      } else {
        await api().requestJson(endpoint + (body.kind === 'weekly' ? '/sign-report' : '/sign'), { method: 'POST', body });
        if (isCurrent(ui) && ui.selected === selection) await refreshReport(ui);
      }
      if (ui.selected === selection) ui.notice = '签字记录已保存。';
    } catch (error) {
      if (ui.selected === selection) {
        if (error.status === 409) await refreshReport(ui);
        ui.notice = error.message || '签字未保存，请重试。';
      }
    } finally { ui.saving = false; draw(ui); }
  }

  async function exportWord(ui) {
    if (ui.demo || ui.downloading) return;
    const selected = ui.selected;
    ui.downloading = true;
    draw(ui);
    try {
      const result = await api().downloadBinaryDocx(endpoint + '/report/docx', { method: 'POST', body: { studentId: selected,periodStart:ui.report.week?.start },
        fileName: `家长学情周报_${ui.report.week.start}.docx` });
      if (ui.selected === selected) ui.notice = result?.downloadGuided || result?.blocked
        ? '请在浏览器中打开后下载 Word 周报。' : '已开始下载 Word 周报。';
    } catch (error) { if (ui.selected === selected) ui.notice = error.message || 'Word 周报未能导出。'; }
    finally { ui.downloading = false; draw(ui); }
  }

  function render(root, _state, { demo = false } = {}) {
    const account = getAccount();
    const owner = account?.accountId || account?.studentId;
    if (!owner || account.role !== (demo ? 'admin' : 'parent')) {
      root.innerHTML = '<section class="v2-card"><h1>家长端全景学情交付中心</h1><p>请登录家长账号。</p></section>';
      return;
    }
    if (view?.owner !== owner || view.demo !== demo || !root.querySelector('[data-parent-portal]')) {
      const oldHost = view?.root?.querySelector('[data-parent-study-host]');
      if (oldHost) { study()?.unmount(oldHost); oldHost.remove(); }
      view = { owner, demo, root, version: 0, classic: true, report: demo ? demoData() : null };
      if (!demo) { view.studentsRequest = enterWorkspace(view); return; }
    }
    view.root = root;
    draw(view);
  }

  async function openArchive(fileId, studentId) {
    const ui = view;
    if (!ui || ui.demo || !isCurrent(ui)) return;
    if (usesStudy(ui)) {
      const host = ui.root.querySelector('[data-parent-study-host]');
      if (host) study().unmount(host);
      ui.classic = true;
      ui.studentsRequest = loadStudents(ui, studentId);
    }
    await ui.studentsRequest;
    if (!isCurrent(ui) || !ui.students?.some(student => student.studentId === studentId)) return;
    if (studentId !== ui.selected) {
      ui.selected = studentId;
      ui.report = null;
      ui.notice = '';
      await refreshReport(ui);
    }
    if (isCurrent(ui) && studentId === ui.selected) await window.MingshiV2Components?.FileArchive?.open(ui.fileArchive, fileId);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleParentPortal = { render, archiveMarkup, mountDiagnosisArchive, openArchive };
})();

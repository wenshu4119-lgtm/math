// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 《单次学习/消灯效果战报》长图与打印页 (/#battle-report)
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const formatScore = value => window.MingshiV2Store.toWholeScore(value) ?? '—';
  const BRAND_FOOTER = '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）';

  const localUi = {
    subjectKey: 'all',
    currentReport: null,
    saving: false,
    period: '',
    scope: ''
  };

  function titleFor(scene, period) {
    if (scene === 'weekend_burst') return '单科爆破消灯战报';
    if (scene === 'online_member') return '阶段学习效果检测报告';
    if (scene === 'full_time') return period === 'weekly' ? '每周学习效果战报' : '每日学习效果战报';
    return '单次学习 / 消灯效果战报';
  }

  function contactText(alerts = []) {
    if (!alerts.length) return '';
    const subjects = alerts.map(alert => alert.subjectLabel).filter(Boolean).join('、');
    return `${subjects ? `${subjects}可考虑安排一次线下周末单科攻坚。` : '如需预约线下周末单科攻坚，'}联系授课老师 18986280310。`;
  }

  function buildReportDraftFromState(state, subjectKey = 'all') {
    const store = window.MingshiV2Store;
    const afterStats = store.getStageOverviewStats(state.stage, subjectKey);
    const base = state.sessionBaselineOverview;

    // 计算学习前后灯盘变化（若有快照用快照，否则基于今日已完成任务估算消灯前状态）
    const completedToday = (state.dailyTasks || []).filter(t => t.status === 'completed' && (subjectKey === 'all' || t.subjectKey === subjectKey));
    const clearedNodes = [];
    let clearedRedEstimate = 0;

    for (const t of completedToday) {
      const info = store.getNodeLightInfo(t.nodeId);
      if (info.lockedGray) continue;
      if (info.light === 'green' || info.light === 'yellow') {
        clearedNodes.push({
          nodeId: t.nodeId,
          title: t.nodeTitle,
          subjectLabel: t.subjectLabel || store.getSubjectShortLabel(state.stage, t.subjectKey),
          lightLabel: info.light === 'green' ? '转绿过关' : '转黄巩固'
        });
        clearedRedEstimate += 1;
      }
    }

    // 补充灯盘中的绿灯核心考点清单
    const allNodes = store.getAllNodesForStage(state.stage, subjectKey);
    const remainingFocusTips = [];
    for (const nd of allNodes) {
      const info = store.getNodeLightInfo(nd.nodeId, nd);
      if (info.lockedGray) continue;
      if (info.light === 'green' && clearedNodes.length < 8 && !clearedNodes.some(x => x.nodeId === nd.nodeId)) {
        clearedNodes.push({
          nodeId: nd.nodeId,
          title: nd.title,
          subjectLabel: store.getSubjectShortLabel(state.stage, nd.subjectKey),
          lightLabel: '已掌握过关'
        });
      }
      if (info.light === 'red' && remainingFocusTips.length < 5) {
        remainingFocusTips.push(`【${store.getSubjectShortLabel(state.stage, nd.subjectKey)}】${nd.title}${info.needTeacher ? '（已呼叫老师讲解）' : ''}`);
      }
    }

    const beforeRed = base && subjectKey === 'all'
      ? Math.max(afterStats.red, base.red)
      : afterStats.red + Math.max(0, clearedRedEstimate);
    const beforeGreen = base && subjectKey === 'all'
      ? Math.min(afterStats.green, base.green)
      : Math.max(0, afterStats.green - Math.max(0, clearedRedEstimate));

    const turnedCount = Math.max(clearedRedEstimate, Math.max(0, beforeRed - afterStats.red));
    const gainLow = Math.max(4, turnedCount * 3);
    const gainHigh = Math.max(gainLow + 4, turnedCount * 5 + 3);
    const subjLabel = subjectKey === 'all' ? '全科总览' : store.getSubjectShortLabel(state.stage, subjectKey);

    return {
      reportId: `br_local_${Date.now().toString(36)}`,
      studentAlias: state.studentAlias || '冲刺学员',
      subjectKey,
      subjectLabel: subjLabel,
      beforeCounts: {
        red: beforeRed,
        yellow: base && subjectKey === 'all' ? base.yellow : afterStats.yellow,
        green: beforeGreen,
        gray: base && subjectKey === 'all' ? base.gray : afterStats.gray
      },
      afterCounts: {
        red: afterStats.red,
        yellow: afterStats.yellow,
        green: afterStats.green,
        gray: afterStats.gray
      },
      turnedGreenCount: turnedCount,
      masteredNodes: clearedNodes.slice(0, 8),
      estimatedGainMin: gainLow,
      estimatedGainMax: gainHigh,
      remainingFocusTips: remainingFocusTips.length
        ? remainingFocusTips
        : ['核心红灯已基本清零，建议继续巩固黄灯与阶段套卷检测'],
      brandFooter: BRAND_FOOTER,
      createdAt: new Date().toISOString()
    };
  }

  function exportReportPng(report) {
    const canvas = document.createElement('canvas');
    const width = 900;
    const mastered = report.masteredNodes || [];
    const tips = report.remainingFocusTips || [];
    const contact = contactText(report.offlineContactAlerts);
    const forecasts = report.studyPlanForecast || [];
    const height = 780 + Math.max(1, mastered.length) * 34 + Math.max(1, tips.length) * 32 + (contact ? 50 : 0)
      + (forecasts.length ? 68 + forecasts.length * 33 : 0);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 背景
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, width, height);

    // 顶部品牌横幅
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, width, 150);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
    ctx.fillText(report.title || '单次学习 / 消灯效果战报', 44, 62);
    ctx.font = '20px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#DBEAFE';
    ctx.fillText(`学员：${report.studentAlias}   ｜   科目：${report.subjectLabel}   ｜   ${new Date(report.createdAt).toLocaleDateString('zh-CN')}`, 44, 108);

    // 灯盘对比卡片
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(36, 178, width - 72, 165);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 178, width - 72, 165);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText('一、四色灯盘变化对比 & 预估卷面提分', 60, 218);

    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#DC2626';
    ctx.fillText(`学习前红灯：${report.beforeCounts.red} 个  ➔  学习后红灯：${report.afterCounts.red} 个`, 60, 260);
    ctx.fillStyle = '#16A34A';
    ctx.fillText(`课后转绿：${report.turnedGreenCount || 0} 个   ｜   预估提分幅度：+${formatScore(report.estimatedGainMin)} ~ +${formatScore(report.estimatedGainMax)} 分`, 60, 304);

    // 已掌握考点清单
    let y = 380;
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText('二、已掌握核心考点清单', 44, y);
    y += 38;
    ctx.font = '18px "Microsoft YaHei", sans-serif';
    if (mastered.length === 0) {
      ctx.fillStyle = '#475569';
      ctx.fillText('• 本次已完成检测评估，请继续推进红灯靶向练习点亮绿灯。', 52, y);
      y += 34;
    } else {
      mastered.forEach((m, idx) => {
        ctx.fillStyle = '#166534';
        ctx.fillText(`${idx + 1}. [${m.subjectLabel}] ${m.title}（${m.lightLabel}）`, 52, y);
        y += 34;
      });
    }

    // 剩余待攻克重点提示
    y += 22;
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText('三、剩余待攻克重点提示', 44, y);
    y += 38;
    ctx.font = '18px "Microsoft YaHei", sans-serif';
    tips.forEach((tp, idx) => {
      ctx.fillStyle = '#991B1B';
      ctx.fillText(`${idx + 1}. ${tp}`, 52, y);
      y += 32;
    });
    if (forecasts.length) {
      y += 26;
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
      ctx.fillText(forecastTitle(forecasts), 44, y);
      y += 35;
      ctx.font = '18px "Microsoft YaHei", sans-serif';
      for (const forecast of forecasts) {
        ctx.fillText(formatForecast(forecast), 52, y, width - 104);
        y += 33;
      }
    }
    if (contact) {
      ctx.fillStyle = '#334155';
      ctx.fillText(contact, 44, y + 20, width - 88);
    }

    // 底部品牌落款
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, height - 80, width, 80);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillText(BRAND_FOOTER, 44, height - 34);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.title || '学习效果战报'}_${report.studentAlias}_${report.subjectLabel}.png`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1200);
    window.MingshiV2App?.toast?.('已生成手机端高清战报长图 (.png) 并开始下载', 'success');
  }

  function forecastTitle(forecasts) {
    return forecasts.every(row => row.stage === 'senior' || row.stage === 'art_culture')
      ? '高考最终预估得分' : '目标考试最终预估得分';
  }

  function formatForecast(row) {
    return `${row.label} · 预计 ${formatScore(row.estimated)} / ${formatScore(row.maxScore)} 分 · 当前目标 ${formatScore(row.targetScore)} 分`;
  }

  function render(rootEl, state, options = {}) {
    const store = window.MingshiV2Store;
    const scene = options.scene || state.activeScene;
    const structured = ['full_time', 'weekend_burst', 'online_member'].includes(scene);
    const preview = !structured || state.scenePreview;
    const juniorMath = state.stage === 'junior' && state.selectedSubject === 'math';
    const reportSubject = options.subjectKey || (juniorMath && !state.lockedStage ? 'math' : '');
    const scope = [state.studentId, state.stage, state.sceneCategory || scene, Boolean(state.scenePreview), reportSubject].join(':');
    if (localUi.scope !== scope) {
      localUi.scope = scope;
      localUi.subjectKey = reportSubject || 'all';
      localUi.period = scene === 'full_time' ? 'weekly' : 'stage';
      localUi.currentReport = null;
      localUi.saving = false;
    }
    const subjects = store.getSubjectsForStage(state.stage);
    const title = options.title || titleFor(scene, localUi.period);
    const report = localUi.currentReport || (preview ? {
      ...buildReportDraftFromState(state, localUi.subjectKey),
      title: structured ? `${title} · 示例` : title
    } : null);
    const rerender = () => {
      if (rootEl.isConnected) render(rootEl, store.getState(), options);
    };
    const controls = `
      <div class="v2-module-guide no-print">
        <div><h2 class="v2-guide-title">${esc(title)}</h2></div>
        <div class="scene-actions">
          ${scene === 'full_time' ? `<select id="brPeriodSelect" class="v2-select" aria-label="战报周期">
            <option value="daily" ${localUi.period === 'daily' ? 'selected' : ''}>今日</option>
            <option value="weekly" ${localUi.period === 'weekly' ? 'selected' : ''}>本周</option>
          </select>` : ''}
          ${options.lockSubject ? '' : `<select id="brSubjSelect" class="v2-select" aria-label="战报科目">
            <option value="all" ${localUi.subjectKey === 'all' ? 'selected' : ''}>全科</option>
            ${subjects.map(s => `<option value="${esc(s.key)}" ${localUi.subjectKey === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>`}
          ${preview ? '' : `<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="brSaveCloudBtn" ${localUi.saving ? 'disabled' : ''}>${localUi.saving ? '生成中…' : esc(`生成${title}`)}</button>`}
          ${report ? '<button type="button" class="v2-btn v2-btn-sm" id="brDownloadPngBtn">保存手机长图</button><button type="button" class="v2-btn v2-btn-sm" id="brPrintBtn">A4 打印</button>' : ''}
        </div>
      </div>`;

    const redDelta = Number(report?.beforeCounts?.red || 0) - Number(report?.afterCounts?.red || 0);
    const redChange = redDelta === 0 ? '红灯持平' : redDelta > 0 ? `红灯减少 ${redDelta} 个` : `红灯增加 ${-redDelta} 个`;
    const contact = contactText(report?.offlineContactAlerts);

    rootEl.innerHTML = controls + (report ? `
      <article class="v2-battle-poster" id="v2BattlePoster">
        <header class="v2-battle-poster-head">
          <div>
            <span class="v2-badge" style="background:rgba(255,255,255,0.2);color:#FFFFFF;">客观检测 · 学习效果有据可查</span>
            <h2 style="margin:8px 0 4px;font-size:24px;font-weight:900;color:#FFFFFF;">${esc(report.title || title)}</h2>
            <div style="font-size:14px;color:#DBEAFE;">
              学员：<strong>${esc(report.studentAlias)}</strong> ｜ 科目：<strong>${esc(report.subjectLabel)}</strong> ｜ 生成时间：${esc(new Date(report.createdAt).toLocaleString('zh-CN'))}
            </div>
          </div>
          <div class="v2-battle-score-pill">
            <div style="font-size:12px;opacity:0.9;">预估卷面提分幅度</div>
            <div style="font-size:26px;font-weight:900;">+${formatScore(report.estimatedGainMin)}~${formatScore(report.estimatedGainMax)} 分</div>
          </div>
        </header>

        <div class="v2-battle-body">
          <section style="margin-bottom:20px;">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">一、本次检测 / 学习前后四色灯盘变化对比</h3>
            <div class="v2-battle-compare-grid">
              <div class="v2-battle-compare-box">
                <div style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">学习 / 检测前</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <span class="v2-badge red">红灯 ${report.beforeCounts.red} 个</span>
                  <span class="v2-badge yellow">黄灯 ${report.beforeCounts.yellow} 个</span>
                  <span class="v2-badge green">绿灯 ${report.beforeCounts.green} 个</span>
                  <span class="v2-badge gray">灰灯 ${report.beforeCounts.gray || 0} 个</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;color:var(--brand-primary);">
                ${scene === 'weekend_burst' ? `课后转绿 ${report.turnedGreenCount || 0} 个` : redChange}
              </div>
              <div class="v2-battle-compare-box is-after">
                <div style="font-size:13px;color:#166534;font-weight:700;margin-bottom:6px;">学习 / 检测后</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <span class="v2-badge red">红灯 ${report.afterCounts.red} 个</span>
                  <span class="v2-badge yellow">黄灯 ${report.afterCounts.yellow} 个</span>
                  <span class="v2-badge green">绿灯 ${report.afterCounts.green} 个</span>
                  <span class="v2-badge gray">灰灯 ${report.afterCounts.gray || 0} 个</span>
                </div>
              </div>
            </div>
          </section>

          <section style="margin-bottom:20px;">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">二、已掌握核心考点清单</h3>
            ${(report.masteredNodes || []).length ? `
              <div class="v2-battle-nodes-list">
                ${report.masteredNodes.map((m, i) => `
                  <div class="v2-battle-node-row">
                    <span><strong>${i + 1}.</strong> [${esc(m.subjectLabel)}] ${esc(m.title)}</span>
                    <span class="v2-badge green">${esc(m.lightLabel || '已掌握')}</span>
                  </div>
                `).join('')}
              </div>
            ` : '<div class="notice-box">本次已完成摸底检测，请按下方重点提示继续消灯，下一次战报将记录您的转绿清单。</div>'}
          </section>

          <section style="margin-bottom:18px;">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">三、剩余待攻克重点提示</h3>
            <ul style="margin:0;padding-left:20px;line-height:1.8;color:var(--text-main);">
              ${(report.remainingFocusTips || []).map(tip => `<li>${esc(tip)}</li>`).join('')}
            </ul>
          </section>
          ${report.studyPlanForecast?.length ? `<section style="margin-bottom:18px;">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">${forecastTitle(report.studyPlanForecast)}</h3>
            <p>按已核验的定量学习进度和剩余有效学习时间推算。</p>
            <ul>${report.studyPlanForecast.map(row => `<li>${esc(formatForecast(row))}</li>`).join('')}</ul>
          </section>` : ''}
        </div>

        <footer class="v2-battle-poster-foot">
          <strong>${esc(BRAND_FOOTER)}</strong>
          ${contact ? `<span>${esc(contact)}</span>` : ''}
        </footer>
      </article>
    ` : '<section class="v2-card"><p>点击生成并存档，系统将根据已记录的练习与验收结果生成报告。</p></section>');

    rootEl.querySelector('#brSubjSelect')?.addEventListener('change', ev => {
      localUi.subjectKey = ev.target.value;
      localUi.currentReport = null;
      rerender();
    });
    rootEl.querySelector('#brPeriodSelect')?.addEventListener('change', ev => {
      localUi.period = ev.target.value;
      localUi.currentReport = null;
      rerender();
    });

    rootEl.querySelector('#brSaveCloudBtn')?.addEventListener('click', async () => {
      const requestPeriod = localUi.period;
      const requestSubject = localUi.subjectKey;
      localUi.saving = true;
      rerender();
      try {
        if (store.getState().trainingPending?.length) throw new Error('还有未同步的训练，请在靶向检测中重试同步，再生成战报。');
        if (window.MingshiV2Api.getRole() === 'admin') {
          const sync = await window.MingshiV2Api.syncToCloudD1(store.getState());
          if (sync?.error) throw new Error('学习记录同步失败，请稍后重试。');
        }
        const res = await window.MingshiV2Api.generateBattleReport({
          studentId: state.studentId || 'stu_v2_local',
          studentAlias: state.studentAlias,
          stage: state.stage,
          learnerCategory: state.sceneCategory,
          subjectKey: requestSubject,
          period: requestPeriod
        });
        if (res?.report) {
          if (localUi.scope === scope && localUi.period === requestPeriod && localUi.subjectKey === requestSubject) {
            localUi.currentReport = res.report;
          }
          if (store.getState().studentId === state.studentId) store.addBattleReport?.(res.report);
          window.MingshiV2App?.toast?.('学习效果战报已生成并云端存档', 'success');
        }
      } catch (err) {
        window.MingshiV2App?.toast?.(err.message || '战报保存失败', 'warn');
      } finally {
        if (localUi.scope === scope) localUi.saving = false;
        if (rootEl.isConnected) rerender();
        else window.MingshiV2App?.renderApp?.();
      }
    });

    rootEl.querySelector('#brDownloadPngBtn')?.addEventListener('click', () => {
      exportReportPng(report);
    });

    rootEl.querySelector('#brPrintBtn')?.addEventListener('click', () => {
      const poster = rootEl.querySelector('#v2BattlePoster');
      if (!poster) return;
      document.body.classList.add('scene-printing-report');
      window.addEventListener('afterprint', () => document.body.classList.remove('scene-printing-report'), { once: true });
      window.MingshiV2Api.printHtmlDocument({
        title: report.title || title,
        subtitle: `${report.studentAlias} · ${report.subjectLabel} · ${new Date(report.createdAt).toLocaleDateString('zh-CN')}`,
        htmlBody: `<p>转绿考点 ${report.turnedGreenCount || 0} 个 · 预估卷面提分 +${formatScore(report.estimatedGainMin)} 至 +${formatScore(report.estimatedGainMax)} 分</p>`
          + poster.querySelector('.v2-battle-body').innerHTML + poster.querySelector('footer').outerHTML
      });
    });
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleBattleReport = { render };
})();

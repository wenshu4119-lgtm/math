// 考点消灯学习平台 (mrxu.uk) · 模块四：考评与试卷诊断（靶向组卷检测 + 校内试卷拍照诊断 + 可视化报告 + 大考一票否决）
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');

  const localUi = {
    scope: '',
    targetedSubject: 'math',
    targetedCount: 8,
    targetedMode: 'matrix', // matrix | handwriting
    activePaper: null,      // { title, stage, subjectKey, questions }
    examAnswers: {},
    hwControllers: new Map(),

    // 校内试卷上传诊断态
    uploadSubject: 'auto',
    uploadImageDataUrl: '',
    uploadConsent: true,
    analyzing: false,
    parsedPaper: null,      // { exam, questions }

    selectedReportId: '',
    reportViewMode: 'auto' // 'auto' | 'sample' | 'real'
  };

  function destroyPads() {
    for (const ctrl of localUi.hwControllers.values()) {
      ctrl?.destroy?.();
    }
    localUi.hwControllers.clear();
  }

  async function buildTargetedPaper(stage, subjectKey, count) {
    const scope = localUi.scope;
    const store = window.MingshiV2Store;
    const state = store.getState();
    const allNodes = store.getAllNodesForStage(stage, subjectKey);
    const emergency = store.isExamEmergencyMode?.() === true;
    const coveredNodes = allNodes.filter(n => {
      const light = store.getNodeLightInfo(n.nodeId).light;
      return emergency ? ['red', 'yellow'].includes(light) : light !== 'gray';
    });
    if (emergency && !coveredNodes.length) {
      localUi.activePaper = null;
      window.MingshiV2App.toast('该学科没有待练红黄灯。', 'warn');
      return;
    }
    const sourceNodes = coveredNodes.length ? coveredNodes : allNodes.slice(0, Math.min(6, allNodes.length));
    const eligibleNodes = new Set(sourceNodes.map(node => node.nodeId));
    const wrongPool = (state.wrongBank || []).filter(w => w.stage === stage && w.subjectKey === subjectKey
      && !w.resolved && (!emergency || eligibleNodes.has(w.nodeId)));
    const questions = [];
    const seenQIds = new Set();

    // 1. 优先抽取模块三沉淀的高优先级错题
    for (const w of wrongPool) {
      if (questions.length >= count) break;
      if (seenQIds.has(w.qId)) continue;
      seenQIds.add(w.qId);
      questions.push({
        qId: w.qId,
        no: String(questions.length + 1),
        nodeId: w.nodeId,
        nodeTitle: w.nodeTitle,
        subjectKey,
        questionType: w.questionType || '错题复测',
        difficulty: '重点',
        stem: `【错题复测 · ${w.nodeTitle}】${w.stem}`,
        options: w.options || [],
        answer: w.answer || '略',
        analysis: w.analysis || '',
        deepStudy: w.deepStudy
      });
    }

    // 2. 尝试向后端智能组卷接口补充，同时兜底本地考点题库
    const backendExam = await window.MingshiV2Api.assembleTargetedExam({
      stage,
      subjectKey,
      nodeIds: sourceNodes.map(n => n.nodeId),
      count,
      examTitle: `${store.getSubjectShortLabel(stage, subjectKey)}阶段靶向检测卷`
    });
    if (backendExam?.questions?.length) {
      for (const bq of backendExam.questions) {
        if (questions.length >= count) break;
        const qid = bq.qId || `be_${questions.length + 1}`;
        if (seenQIds.has(qid) || (emergency && !eligibleNodes.has(bq.manualNodeId))) continue;
        seenQIds.add(qid);
        questions.push({
          qId: qid,
          no: String(questions.length + 1),
          nodeId: bq.manualNodeId || sourceNodes[questions.length % sourceNodes.length]?.nodeId,
          nodeTitle: bq.manualNodeTitle || sourceNodes[questions.length % sourceNodes.length]?.title || '综合考点',
          subjectKey,
          questionType: bq.questionType || '综合',
          difficulty: bq.difficulty || '中等',
          stem: bq.stem || '',
          options: bq.options || [],
          answer: bq.answer || '略',
          analysis: bq.analysis || '',
          deepStudy: bq.deepStudy
        });
      }
    }

    let idx = 0;
    while (questions.length < count && sourceNodes.length > 0) {
      const nd = sourceNodes[idx % sourceNodes.length];
      const fetched = await window.MingshiV2Api.fetchNodeQuestions(stage, subjectKey, nd.nodeId, nd.title, 2);
      for (const fq of fetched) {
        if (questions.length >= count) break;
        const uniqueId = seenQIds.has(fq.qId) ? `${fq.qId}_ex_${questions.length + 1}` : fq.qId;
        seenQIds.add(uniqueId);
        questions.push({
          ...fq,
          qId: uniqueId,
          no: String(questions.length + 1),
          nodeId: nd.nodeId,
          nodeTitle: nd.title
        });
      }
      idx += 1;
      if (idx > count + 4) break;
    }

    if (localUi.scope !== scope) return;
    localUi.activePaper = {
      title: `${store.getSubjectShortLabel(stage, subjectKey)}靶向检测卷（含 ${Math.min(wrongPool.length, count)} 道错题）`,
      stage,
      subjectKey,
      questions
    };
    localUi.examAnswers = {};
  }

  function renderSampleDiagnosticReport(containerEl, state, hasRealReports) {
    const store = window.MingshiV2Store;
    const sample = window.MingshiV2Data?.MODULE4_SAMPLE_DIAGNOSTIC_REPORT;
    if (!sample) {
      containerEl.innerHTML = '';
      return;
    }

    const kpisHtml = (sample.kpis || []).map(k => {
      const colorMap = {
        primary: 'var(--brand-primary)',
        red: 'var(--light-red)',
        green: 'var(--light-green)',
        amber: '#D97706'
      };
      return `
        <div class="v2-kpi-box">
          <div class="v2-kpi-label">${esc(k.label)}</div>
          <div class="v2-kpi-value" style="color:${colorMap[k.tone] || 'var(--text-main)'};">${esc(k.value)}</div>
          <div style="font-size:12.5px;color:var(--text-sub);margin-top:4px;">${esc(k.sub)}</div>
        </div>
      `;
    }).join('');

    const changesHtml = (sample.nodeChanges || []).map(item => `
      <tr>
        <td style="min-width:210px;">
          <div style="font-weight:800;font-size:14.5px;color:var(--text-main);">${esc(item.code)}《${esc(item.nodeTitle)}》</div>
          <div style="font-size:12.5px;color:var(--brand-primary);font-weight:700;margin-top:3px;">📘 ${esc(item.questionRef)}</div>
        </td>
        <td style="white-space:nowrap;">
          <span class="v2-badge ${esc(item.beforeLight)}">${esc(item.beforeLabel)}</span>
          <span style="margin:0 4px;font-weight:800;">➔</span>
          <span class="v2-badge ${esc(item.afterLight)}">${esc(item.afterLabel)}</span>
          <div style="margin-top:4px;"><span class="v2-badge ${item.afterLight === 'red' ? 'red' : 'green'}">${esc(item.tag)}</span></div>
        </td>
        <td style="font-size:14px;color:var(--text-sub);line-height:1.6;">${esc(item.diagnosis)}</td>
      </tr>
    `).join('');

    const ls = sample.lossSplit || { rescuePct: 72, skipPct: 28 };

    containerEl.innerHTML = `
      <section class="v2-sample-report-card" id="m4SampleReportSection">
        <!-- 1. 报告头与核心考情总览条 -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h3 style="margin:0 0 4px;font-size:19.5px;font-weight:800;color:var(--text-main);">📊 ${esc(sample.title)}</h3>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="v2-badge blue" style="padding:5px 12px;font-size:13px;">${esc(sample.sampleBadge)}</span>
            ${hasRealReports ? `<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m4SwitchToRealReportBtn">↩️ 回到我的报告</button>` : ''}
          </div>
        </div>

        <div class="v2-kpi-grid">${kpisHtml}</div>

        <!-- 2. 失分重灾区与“大考一票否决”灯态变更明细表 -->
        <div style="margin-bottom:18px;">
          <h4 style="margin:0 0 10px;font-size:16px;font-weight:800;">🔥 失分重灾区与“大考一票否决”灯态变更明细表</h4>
          <div style="overflow-x:auto;border:1px solid var(--border-main);border-radius:10px;">
            <table class="v2-table">
              <thead>
                <tr>
                  <th>代表性考点与人教版教材页码定位</th>
                  <th>大考灯态变更</th>
                  <th>错因诊断与调度动作</th>
                </tr>
              </thead>
              <tbody>${changesHtml}</tbody>
            </table>
          </div>
        </div>

        <!-- 3. 丢分性质拆解 -->
        <div style="margin-bottom:18px;">
          <h4 style="margin:0 0 10px;font-size:16px;font-weight:800;">⚖️ 丢分性质拆解（看清分数丢在哪里 · 哪些能抢回、哪些该战略舍弃）</h4>
          <div class="v2-loss-split-track" title="基础中档抢救区 ${ls.rescuePct}% vs 压轴舍弃区 ${ls.skipPct}%">
            <div class="v2-loss-split-rescue" style="width:${ls.rescuePct}%;"></div>
            <div class="v2-loss-split-skip" style="width:${ls.skipPct}%;"></div>
          </div>
          <div class="v2-loss-split-grid">
            <div class="v2-loss-rescue-card">
              <div style="font-size:15px;font-weight:800;color:#991B1B;margin-bottom:4px;">${esc(ls.rescueTitle)}</div>
              <div style="font-size:14px;color:var(--text-main);line-height:1.6;">${esc(ls.rescueDesc)}</div>
            </div>
            <div class="v2-loss-skip-card">
              <div style="font-size:15px;font-weight:800;color:#334155;margin-bottom:4px;">${esc(ls.skipTitle)}</div>
              <div style="font-size:14px;color:var(--text-sub);line-height:1.6;">${esc(ls.skipDesc)}</div>
            </div>
          </div>
        </div>

        <!-- 4. 闭环联动去向提示栏 -->
        <div class="v2-loop-flow-card">
          <strong style="font-size:16px;color:#166534;">🔗 闭环联动去向（考评报告自动驱动全站四模块调优）</strong>
          ${(sample.loopActions || []).map(act => `
            <div class="v2-loop-row" style="font-size:14.5px;">
              <span class="v2-badge green">${esc(act.label)}</span>
              <span>${esc(act.detail)}</span>
            </div>
          `).join('')}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(22,163,74,0.2);">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="v2-btn v2-btn-sm" id="m4SampleGoLightsBtn">🚦 查看 ① 考点消灯盘</button>
              <button type="button" class="v2-btn v2-btn-sm" id="m4SampleGoPlannerBtn">查看 ① 起点测算与排课</button>
            </div>
            <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m4ExportSampleWordBtn">
              📥 导出本份诊断报告与错题重练卷（Word）
            </button>
          </div>
        </div>
      </section>
    `;

    containerEl.querySelector('#m4SwitchToRealReportBtn')?.addEventListener('click', () => {
      localUi.reportViewMode = 'real';
      renderDiagnosticReport(containerEl, store.getState());
      window.MingshiV2App?.renderMath?.(containerEl);
    });
    containerEl.querySelector('#m4SampleGoLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
    containerEl.querySelector('#m4SampleGoPlannerBtn')?.addEventListener('click', () => store.setActiveModule('planner'));
    containerEl.querySelector('#m4ExportSampleWordBtn')?.addEventListener('click', () => {
      window.MingshiV2Api.exportPrintableWord({
        title: sample.title,
        subtitle: '艺考生 350➔520 冲刺阶段学情诊断与靶向重练讲义',
        fileName: '阶段学情诊断与错题重练卷_样例',
        sections: [
          {
            heading: '一、大考一票否决与灯态变更明细',
            items: (sample.nodeChanges || []).map(n => `${n.code}《${n.nodeTitle}》（${n.questionRef}）：${n.beforeLabel} ➔ ${n.afterLabel}｜${n.diagnosis}`)
          },
          {
            heading: '二、丢分性质拆解与抢分建议',
            items: [
              `${ls.rescueTitle}：${ls.rescueDesc}`,
              `${ls.skipTitle}：${ls.skipDesc}`
            ]
          },
          {
            heading: '三、靶向重练精选错题',
            items: [
              '1. 将函数 y = sin(2x - π/3) 化为先提系数再平移形式并判断平移方向（参考答案：向右平移 π/6）。',
              '2. 写出定语从句中先行词为物且前有介词时应使用的关系代词（参考答案：which）。'
            ]
          }
        ]
      });
    });

    window.MingshiV2App?.renderMath?.(containerEl);
  }

  function renderDiagnosticReport(containerEl, state) {
    const store = window.MingshiV2Store;
    const realReports = (state.examReports || []).filter(r => !r.isArtDemoReport);
    if (!realReports.length || localUi.reportViewMode === 'sample') {
      renderSampleDiagnosticReport(containerEl, state, realReports.length > 0);
      return;
    }
    const report = realReports.find(r => r.reportId === localUi.selectedReportId) || realReports[0];
    const lightBadge = { gray: '⚪ 灰灯', red: '🔴 红灯', yellow: '🟡 黄灯', green: '🟢 绿灯' };

    const barsHtml = (report.nodeChanges || []).map(nc => {
      const lossRate = 100 - Number(nc.examAccuracy || 0);
      const barPct = Math.max(8, lossRate);
      const color = nc.wrong > 0 ? 'var(--light-red)' : 'var(--light-green)';
      return `
        <div class="v2-bar-row">
          <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(nc.nodeTitle)}">${esc(nc.nodeTitle)}</div>
          <div class="v2-bar-track">
            <div class="v2-bar-fill" style="width:${nc.wrong > 0 ? barPct : 100}%;background:${color};opacity:${nc.wrong > 0 ? 1 : 0.35};"></div>
          </div>
          <div style="text-align:right;font-weight:700;color:${nc.wrong > 0 ? 'var(--light-red)' : 'var(--light-green)'};">
            ${nc.wrong > 0 ? `错 ${nc.wrong}/${nc.total}` : `全对 ${nc.total}题`}
          </div>
        </div>
      `;
    }).join('');

    const rowsHtml = (report.nodeChanges || []).map(nc => `
      <tr>
        <td style="font-weight:700;">${esc(nc.nodeTitle)}</td>
        <td>${nc.total - nc.wrong} / ${nc.total} (${nc.examAccuracy}%)</td>
        <td><span class="v2-badge ${esc(nc.beforeLight)}">${lightBadge[nc.beforeLight] || nc.beforeLight}</span> ➔ <span class="v2-badge ${esc(nc.afterLight)}">${lightBadge[nc.afterLight] || nc.afterLight}</span></td>
        <td><strong>${esc(nc.ruleTag)}</strong></td>
      </tr>
    `).join('');

    const roadmapCfg = window.MingshiV2Data?.ART_DEMO_PROFILE?.roadmap || [];
    const showRoadmap = (report.isArtDemoReport || state.stage === 'art_culture') && roadmapCfg.length > 0;
    const roadmapHtml = showRoadmap ? `
      <div style="margin-bottom:16px;">
        <h4 style="margin:0 0 8px;font-size:15.5px;font-weight:800;">🗺️ 350分 ➔ 520分三阶段提分路线图</h4>
        <div class="v2-roadmap-grid">
          ${roadmapCfg.map(rm => `
            <div class="v2-roadmap-step">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                <strong style="font-size:14.5px;color:var(--brand-primary);">${esc(rm.phase)}</strong>
                <span class="v2-badge blue">${esc(rm.weeks)}</span>
              </div>
              <div style="font-size:14px;font-weight:800;color:#166534;margin-bottom:4px;">${esc(rm.range)}</div>
              <div style="font-size:13px;color:var(--text-sub);">${esc(rm.goal)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    containerEl.innerHTML = `
      <section class="v2-card" style="border:2px solid #BFDBFE;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <span class="v2-badge blue">最新阶段学情诊断报告 · 已同步刷新模块一 & 模块二</span>
            <h3 style="margin:6px 0 2px;font-size:19px;font-weight:800;">📊 ${esc(report.title)}</h3>
            <div style="font-size:13px;color:var(--text-muted);">
              学科：${esc(report.subjectLabel)} ｜ 生成时间：${esc(new Date(report.createdAt).toLocaleString('zh-CN'))}
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${realReports.length > 1 ? `
              <select id="m4ReportSelect" class="v2-select" style="width:220px;">
                ${realReports.map(r => `<option value="${esc(r.reportId)}" ${r.reportId === report.reportId ? 'selected' : ''}>${esc(r.title)} (${r.scoreRate}%)</option>`).join('')}
              </select>
            ` : ''}
            <button type="button" class="v2-btn v2-btn-sm" id="m4SwitchToSampleBtn">👁️ 查看报告样例</button>
            <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m4GenBattleReportBtn">🏆 生成本次学习效果战报</button>
            <button type="button" class="v2-btn v2-btn-sm" id="m4ExportReportWordBtn">📄 导出报告 Word</button>
            <button type="button" class="v2-btn v2-btn-sm" id="m4PrintReportBtn">🖨️ 打印报告</button>
          </div>
        </div>

        <div class="v2-kpi-grid">
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">卷面得分率</div>
            <div class="v2-kpi-value" style="color:var(--brand-primary);">${report.scoreRate}%</div>
          </div>
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">覆盖检测考点数</div>
            <div class="v2-kpi-value">${report.testedNodeCount} 个</div>
          </div>
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">大考一票否决降级红灯</div>
            <div class="v2-kpi-value" style="color:${report.vetoDowngradedCount ? 'var(--light-red)' : 'var(--text-main)'};">${report.vetoDowngradedCount} 个</div>
          </div>
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">未练直接点亮绿灯</div>
            <div class="v2-kpi-value" style="color:var(--light-green);">${report.directGreenCount} 个</div>
          </div>
        </div>

        ${roadmapHtml}

        <div style="margin-bottom:16px;">
          <h4 style="margin:0 0 10px;font-size:15.5px;font-weight:800;">失分重灾区考点可视化分布</h4>
          ${barsHtml}
        </div>

        <div style="overflow-x:auto;margin-bottom:16px;">
          <table class="v2-table">
            <thead>
              <tr>
                <th>考核考点</th>
                <th>得分情况</th>
                <th>灯盘联动变化</th>
                <th>判定规则</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>

        <div class="notice-box" style="margin-bottom:16px;">
          <strong>💡 靶向提分建议与动态规划同步：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;">
            ${(report.suggestions || []).map(s => `<li>${esc(s)}</li>`).join('')}
          </ul>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
          <button type="button" class="v2-btn" id="m4GoLightsBtn">🚦 查看 ① 考点消灯盘变灯结果</button>
          <button type="button" class="v2-btn v2-btn-primary" id="m4GoPlannerBtn">🔄 查看 ② 已动态重排的学习规划 →</button>
        </div>
      </section>
    `;

    containerEl.querySelector('#m4ReportSelect')?.addEventListener('change', ev => {
      localUi.selectedReportId = ev.target.value;
      renderDiagnosticReport(containerEl, store.getState());
    });
    containerEl.querySelector('#m4SwitchToSampleBtn')?.addEventListener('click', () => {
      localUi.reportViewMode = 'sample';
      renderDiagnosticReport(containerEl, store.getState());
    });
    containerEl.querySelector('#m4GenBattleReportBtn')?.addEventListener('click', () => {
      store.setActiveModule('battle-report');
    });
    containerEl.querySelector('#m4GoLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
    containerEl.querySelector('#m4GoPlannerBtn')?.addEventListener('click', () => store.setActiveModule('planner'));

    containerEl.querySelector('#m4ExportReportWordBtn')?.addEventListener('click', () => {
      window.MingshiV2Api.exportPrintableWord({
        title: report.title,
        stage: report.stage || state.stage,
        subjectKey: report.subjectKey,
        subtitle: `学科：${report.subjectLabel} ｜ 得分率：${report.scoreRate}%`,
        fileName: `阶段学情诊断报告_${report.subjectLabel}`,
        sections: [
          {
            heading: '一、逐考点变灯明细',
            items: (report.nodeChanges || []).map(nc => `${nc.nodeTitle}：正确 ${nc.total - nc.wrong}/${nc.total} (${nc.examAccuracy}%) · ${nc.beforeLight} ➔ ${nc.afterLight}（${nc.ruleTag}）`)
          },
          {
            heading: '二、靶向提分建议',
            items: report.suggestions || []
          }
        ]
      });
    });

    containerEl.querySelector('#m4PrintReportBtn')?.addEventListener('click', () => {
      window.MingshiV2Api.printHtmlDocument({
        title: report.title,
        subtitle: `学科：${report.subjectLabel} ｜ 得分率：${report.scoreRate}% ｜ 生成时间：${new Date(report.createdAt).toLocaleString('zh-CN')}`,
        htmlBody: `
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px;" border="1" cellpadding="6">
            <tr><th>考核考点</th><th>得分情况</th><th>灯态变化</th><th>规则说明</th></tr>
            ${rowsHtml}
          </table>
          <div><strong>提分建议：</strong><ul>${(report.suggestions || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
        `
      });
    });
  }

  function renderTrialEntry(rootEl, state) {
    const api = window.MingshiV2Api;
    const account = window.MingshiV2App?.getSession?.();
    if (api?.hasPremiumAccess(account) || api?.getArtLearningScope?.(account)?.internal) return false;
    const track = state.stage === 'art_culture' ? 'art' : state.stage === 'junior' ? 'junior' : 'senior';
    const query = new URLSearchParams({ track, subject: state.selectedSubject || 'math' });
    const photoHref = `/exam-photo-diagnosis?${query}#diagnosis`;
    query.set('assessment', 'targeted');
    rootEl.innerHTML = `<section class="v2-card"><h2>靶向消灯诊断</h2>
      <p>选择学科做一次摸底，或上传本学科的一份试卷查看完整诊断。</p>
      <div class="scene-actions"><a class="v2-btn v2-btn-primary" href="/exam-photo-diagnosis?${esc(query.toString())}">开始靶向检测</a>
      <a class="v2-btn" href="${esc(photoHref)}">拍卷诊断</a></div></section>`;
    return true;
  }

  function render(rootEl, state, { view, subjectKey, paper } = {}) {
    if (renderTrialEntry(rootEl, state)) return;
    destroyPads();
    const store = window.MingshiV2Store;
    if (view) state = { ...state, examSubTab: view };
    const rerender = () => render(rootEl, store.getState(), { view, subjectKey, paper });
    const scope = [state.studentId, state.stage, state.activeScene, Boolean(state.scenePreview)].join(':');
    if (localUi.scope !== scope) {
      Object.assign(localUi, {
        scope, targetedSubject: state.selectedSubject, activePaper: null, examAnswers: {},
        uploadSubject: 'auto', uploadImageDataUrl: '', analyzing: false, parsedPaper: null,
        selectedReportId: '', reportViewMode: 'auto'
      });
    }
    const canCallTeacher = ['full_time', 'weekend_burst'].includes(state.activeScene);
    const usesDispatch = canCallTeacher;
    const online = state.activeScene === 'online_member';
    const subjects = store.getSubjectsForStage(state.stage);
    if (localUi.injectedPaper && !paper && localUi.activePaper === localUi.injectedPaper) {
      localUi.activePaper = null;
      localUi.examAnswers = {};
    }
    localUi.injectedPaper = paper;
    if (paper && localUi.activePaper !== paper) {
      localUi.activePaper = paper;
      localUi.targetedSubject = paper.subjectKey;
      localUi.examAnswers = {};
    }
    if (subjectKey && view === 'upload') localUi.uploadSubject = subjectKey;
    if (!subjects.some(s => s.key === localUi.targetedSubject)) {
      localUi.targetedSubject = subjects[0]?.key || 'math';
    }
    async function submitCurrentPaper(questionResults) {
      const current = localUi.activePaper;
      if (!current || localUi.savingPaper) return;
      localUi.savingPaper = true;
      try {
        if (current.saveGrading) await current.saveGrading(questionResults);
        if (store.getState().studentId !== state.studentId) return;
        localUi.reportViewMode = 'real';
        current.reviewGrades = new Map(questionResults.map(question => [question.qId, question.isCorrect]));
        const report = store.submitExamDiagnosis({
          type: current.examType || 'targeted', title: current.title, stage: state.stage,
          subjectKey: current.subjectKey || localUi.targetedSubject, questionResults
        });
        localUi.selectedReportId = report?.reportId || '';
        window.MingshiV2App.toast('诊断报告已生成，灯盘已按检测结果更新。', 'success');
        if (rootEl.isConnected) rerender();
      } catch (error) {
        window.MingshiV2App.toast(error.message || '本次组卷结果未保存，请重试。', 'warn');
      } finally { localUi.savingPaper = false; }
    }

    const emergency = store.isExamEmergencyMode?.() === true;
    const needsReview = item => ['red', 'yellow'].includes(store.getNodeLightInfo(item.nodeId).light);
    const coveredNodes = store.getAllNodesForStage(state.stage, localUi.targetedSubject)
      .filter(n => emergency ? needsReview(n) : store.getNodeLightInfo(n.nodeId).light !== 'gray');
    const pendingWrong = (state.wrongBank || [])
      .filter(w => w.stage === state.stage && w.subjectKey === localUi.targetedSubject && !w.resolved && (!emergency || needsReview(w)));

    const deepTutor = window.MingshiV2Modules?.ModuleDeepTutor;
    const canAskDeepTutor = !state.scenePreview && deepTutor?.isStudent();
    const canBlind = window.StudentBlindPractice?.canUse(state);
    let tabBodyHtml = '';
    if (state.examSubTab === 'wrongbook') {
      const wrongList = (state.wrongBank || []).filter(w => !w.resolved && (!view || !w.stage || w.stage === state.stage)
        && (!subjectKey || w.subjectKey === subjectKey) && (!emergency || needsReview(w)));
      tabBodyHtml = `
        <section class="v2-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h3 class="v2-card-title" style="margin:0;">${view ? '待复习错题' : '错题本'} · ${wrongList.length} 道</h3>
            </div>
            ${usesDispatch && !view ? '<button type="button" class="v2-btn v2-btn-sm" id="m4WbGoAcceptBtn">查看课后变灯验收</button>' : ''}
          </div>
          ${wrongList.length ? wrongList.map((w, idx) => {
            const info = store.getNodeLightInfo(w.nodeId);
            const knowledge = window.MingshiV2Components?.ArtFoundation;
            return `
              <div class="v2-question-card" style="margin-bottom:12px;border-left:4px solid ${canCallTeacher && info.needTeacher ? 'var(--light-red)' : 'var(--border-strong)'};">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <span class="v2-badge ${esc(info.light === 'locked_gray' ? 'gray' : info.light)}">${esc(info.label)}</span>
                    <span class="v2-badge blue">${esc(store.getSubjectShortLabel(w.stage || state.stage, w.subjectKey))} · ${esc(w.nodeTitle)}</span>
                    <span style="font-size:12.5px;color:var(--text-muted);">错题 #${idx + 1} · 出错 ${w.wrongCount || 1} 次</span>
                    ${canCallTeacher && info.needTeacher ? `<span class="v2-badge red">🙋 待面授攻坚</span>` : ''}
                  </div>
                  ${knowledge?.canRead(state, w) ?
                    `<button type="button" class="v2-btn v2-btn-sm" data-m4-wb-knowledge="${esc(w.qId)}">${knowledge.knowledgeLabel}</button>` : ''}
                  ${canAskDeepTutor && w.stem ? `<button type="button" class="v2-btn v2-btn-sm" data-m4-wb-deeptutor="${esc(w.qId)}">🤖 问 DeepTutor 深度解答</button>` : ''}
                  ${canCallTeacher && (info.light === 'red' || usesDispatch && info.needTeacher) ? `<button type="button" class="v2-btn v2-btn-sm" data-m4-wb-call="${esc(w.nodeId)}" data-m4-wb-qid="${esc(w.qId)}">
                    ${usesDispatch && info.needTeacher ? '更新卡点标签' : '呼叫老师讲解'}
                  </button>` : ''}
                </div>
                <div class="v2-question-stem" style="margin:8px 0;">${esc(w.stem)}</div>
                <details style="font-size:13.5px;color:var(--text-sub);">
                  <summary style="cursor:pointer;font-weight:700;color:var(--brand-primary);">查看标准答案与解析</summary>
                  <div style="margin-top:6px;padding:10px;background:#F8FAFC;border-radius:8px;">
                    <div><strong>标准答案：</strong>${esc(w.answer || '略')}</div>
                    ${window.MingshiV2NineDimensions?.render(w) || `<div style="margin-top:4px;"><strong>解析思路：</strong>${esc(w.analysis || '结合核心考点思路逐步作答。')}</div>`}
                    ${canBlind && needsReview(w) ? `<button type="button" class="v2-btn v2-btn-sm" data-m4-blind="${esc(w.qId)}">已看完解析，开始变式盲测</button>` : ''}
                  </div>
                </details>
              </div>
            `;
          }).join('') : `
            <div class="notice-box" style="text-align:center;padding:24px;">
              暂无待复习错题。
            </div>
          `}
        </section>
      `;
    } else if (state.examSubTab === 'upload') {
      const allStageNodes = store.getAllNodesForStage(state.stage, localUi.uploadSubject === 'auto' ? 'all' : localUi.uploadSubject);
      const parsedQs = localUi.parsedPaper?.questions || [];

      tabBodyHtml = `
        <section class="v2-card">
          <h3 class="v2-card-title">上传试卷诊断</h3>
          <p style="margin:0 0 12px;font-size:14.5px;color:var(--text-sub);">
            上传试卷照片，确认识别结果后勾选做错的题号。系统按考点更新灯盘。
          </p>

          <div class="v2-filter-row">
            <select id="m4UploadSubjSelect" class="v2-select" style="width:180px;">
              ${state.activeScene === 'weekend_burst' ? '' : `<option value="auto" ${localUi.uploadSubject === 'auto' ? 'selected' : ''}>自动识别学科</option>`}
              ${subjects.map(s => `<option value="${esc(s.key)}" ${localUi.uploadSubject === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <input type="file" id="m4PaperFileInput" accept="image/png,image/jpeg,image/webp" class="v2-input" style="max-width:300px;">
            <button type="button" class="v2-btn v2-btn-primary" id="m4AnalyzePaperBtn" ${localUi.analyzing ? 'disabled' : ''}>
              ${localUi.analyzing ? '正在识图切题...' : '🔍 识别试卷题目与考点'}
            </button>
            <button type="button" class="v2-btn" id="m4LoadDemoPaperBtn">📋 载入校内试卷样例（免拍照体验）</button>
          </div>

          <label style="display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:var(--text-sub);margin-bottom:10px;cursor:pointer;">
            <input type="checkbox" id="m4ConsentCheck" ${localUi.uploadConsent ? 'checked' : ''}>
            确认已遮挡学生真实姓名、学校名称与个人痕迹（仅提取印刷体题干结构）
          </label>

          ${localUi.uploadImageDataUrl ? `
            <div style="margin:10px 0;">
              <img src="${localUi.uploadImageDataUrl}" alt="试卷预览" style="max-height:220px;border-radius:10px;border:1px solid var(--border-main);">
            </div>
          ` : ''}

          ${parsedQs.length ? `
            <div style="margin-top:16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
                <strong style="font-size:16px;">📄 已识别试卷：${esc(localUi.parsedPaper.exam || '校内诊断试卷')}（共 ${parsedQs.length} 题）</strong>
                <button type="button" class="v2-btn v2-btn-sm" id="m4AddManualPaperQBtn">➕ 手工新增一题</button>
              </div>
              <div style="overflow-x:auto;">
                <table class="v2-table">
                  <thead>
                    <tr>
                      <th style="width:72px;">题号</th>
                      <th style="width:90px;">题型</th>
                      <th>题干摘要</th>
                      <th style="width:280px;">匹配考点（可微调）</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${parsedQs.map((pq, idx) => `
                      <tr>
                        <td><strong>第 ${esc(pq.no || idx + 1)} 题</strong></td>
                        <td>${esc(pq.qtype || '综合')}</td>
                        <td style="font-size:13.5px;">${esc(pq.evidence || pq.stem || '')}</td>
                        <td>
                          <select class="v2-select" data-m4-pq-node="${idx}">
                            ${allStageNodes.map(n => `<option value="${esc(n.nodeId)}" ${n.nodeId === pq.manualNodeId ? 'selected' : ''}>${esc(store.getSubjectShortLabel(state.stage, n.subjectKey))} · ${esc(n.title)}</option>`).join('')}
                          </select>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
              <div id="m4UploadMatrixWrap"></div>
            </div>
          ` : ''}
        </section>
      `;
    } else {
      const paper = localUi.activePaper;
      const review = paper?.reviewGrades ? paper.questions.map((q, index) => {
        const dimensions = window.MingshiV2NineDimensions?.render(q);
        if (!dimensions) return '';
        const correct = paper.reviewGrades.get(q.qId);
        return `<details class="v2-question-card"><summary>第 ${index + 1} 题 · ${correct ? '正确' : '待复习'} · 查看解析</summary>
          <div class="v2-question-stem">${esc(q.stem)}</div><p><strong>标准答案</strong> ${esc(q.answer)}</p>${dimensions}</details>`;
      }).join('') : '';
      tabBodyHtml = `
        <section class="v2-card">
          <h3 class="v2-card-title">🎯 入口一：靶向组卷检测（仅考已学考点 + 高优先级错题）</h3>
          <p style="margin:0 0 12px;font-size:14.5px;color:var(--text-sub);">
            ${emergency ? '考前急救 · 当前学科待练红黄灯' : '当前学科已覆盖非灰灯考点'} <strong>${coveredNodes.length}</strong> 个，未消错题 <strong style="color:var(--light-red);">${pendingWrong.length}</strong> 道。
          </p>

          <div class="v2-filter-row">
            <select id="m4TargetSubjSelect" class="v2-select" style="width:170px;">
              ${subjects.map(s => `<option value="${esc(s.key)}" ${s.key === localUi.targetedSubject ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select id="m4TargetCountSelect" class="v2-select" style="width:140px;">
              <option value="6" ${localUi.targetedCount === 6 ? 'selected' : ''}>6 题微测</option>
              <option value="8" ${localUi.targetedCount === 8 ? 'selected' : ''}>8 题标准卷</option>
              <option value="12" ${localUi.targetedCount === 12 ? 'selected' : ''}>12 题综合卷</option>
            </select>
            ${paper ? '' : '<button type="button" class="v2-btn v2-btn-primary" id="m4GeneratePaperBtn">生成靶向检测卷</button>'}
          </div>

          ${paper ? `
            <div style="border-top:1px solid var(--border-main);padding-top:16px;margin-top:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                <strong style="font-size:16.5px;">📝 ${esc(paper.title)}（共 ${paper.questions.length} 题）</strong>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <div class="v2-seg-group">
                    <button type="button" class="v2-seg-btn ${localUi.targetedMode === 'matrix' ? 'active' : ''}" data-m4-tmode="matrix">打印 / 3秒错题回填</button>
                    <button type="button" class="v2-seg-btn ${localUi.targetedMode === 'handwriting' ? 'active' : ''}" data-m4-tmode="handwriting">线上手写直考</button>
                  </div>
                  <button type="button" class="v2-btn v2-btn-sm" id="m4PaperWordBtn">📄 导出试卷 Word</button>
                  <button type="button" class="v2-btn v2-btn-sm" id="m4PaperPrintBtn">🖨️ 打印试卷</button>
                </div>
              </div>

              ${localUi.targetedMode === 'handwriting' ? `
                <div>
                  ${paper.questions.map((q, idx) => {
                    const ans = localUi.examAnswers[q.qId] || {};
                    const hasOpts = Array.isArray(q.options) && q.options.length > 0;
                    return `
                      <div class="v2-question-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                          <span class="v2-badge blue">第 ${idx + 1} 题 · ${esc(q.questionType)}</span>
                          <span class="v2-badge gray">考核考点：${esc(q.nodeTitle)}</span>
                        </div>
                        <div class="v2-question-stem">${esc(q.stem)}</div>
                        ${hasOpts ? `
                          <div class="v2-options-list">
                            ${q.options.map(opt => {
                              const letter = opt.trim().slice(0, 1);
                              return `<button type="button" class="v2-option-btn ${ans.picked === letter ? 'selected' : ''}" data-m4-pick="${esc(q.qId)}" data-m4-val="${esc(letter)}">${esc(opt)}</button>`;
                            }).join('')}
                          </div>
                        ` : `
                          <div class="v2-hw-box">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                              <span style="font-size:13px;font-weight:700;color:var(--text-sub);">✍️ 线上手写考区</span>
                              <div style="display:flex;gap:6px;">
                                <button type="button" class="v2-btn v2-btn-sm" data-m4-hw-undo="${esc(q.qId)}">撤销</button>
                                <button type="button" class="v2-btn v2-btn-sm" data-m4-hw-clear="${esc(q.qId)}">清空</button>
                                <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-m4-hw-verify="${esc(q.qId)}">🤖 手写核验</button>
                              </div>
                            </div>
                            <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
                              <canvas class="v2-hw-canvas" data-hw-canvas data-m4-canvas="${esc(q.qId)}"></canvas>
                              <div class="v2-hw-placeholder">请在此手写解答过程</div>
                            </div>
                            ${ans.aiFeedback ? `<div class="notice-box" style="margin-top:8px;">${esc(ans.aiFeedback)}</div>` : ''}
                            <div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                              <span style="font-size:13px;color:var(--text-sub);">参考答案：<strong>${esc(q.answer)}</strong> · 判分：</span>
                              <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'right' ? 'v2-btn-success' : ''}" data-m4-mark="${esc(q.qId)}" data-m4-st="right">✅ 做对</button>
                              <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'wrong' ? 'v2-btn-danger' : ''}" data-m4-mark="${esc(q.qId)}" data-m4-st="wrong">❌ 做错</button>
                            </div>
                          </div>
                        `}
                      </div>
                    `;
                  }).join('')}
                  <div style="display:flex;justify-content:flex-end;margin-top:12px;">
                    <button type="button" class="v2-btn v2-btn-primary" id="m4SubmitHwExamBtn">交卷并生成《阶段学情诊断报告》 →</button>
                  </div>
                </div>
              ` : `<div id="m4TargetedMatrixWrap"></div>`}
              ${review ? `<section aria-label="交卷解析"><h4>交卷解析</h4>${review}</section>` : ''}
            </div>
          ` : ''}
        </section>
      `;
    }

    rootEl.innerHTML = `
      ${view ? '' : `
      <div class="v2-module-guide">
        <div>
          <h2 class="v2-guide-title">④ 考评与试卷诊断</h2>
          <p class="v2-guide-one-liner">针对已学考点与错题检测，生成报告调优规划</p>
        </div>
        <div class="v2-seg-group">
          ${online ? '' : `<button type="button" class="v2-seg-btn ${state.examSubTab === 'targeted' || !['upload', 'wrongbook'].includes(state.examSubTab) ? 'active' : ''}" data-m4-tab="targeted">🎯 靶向组卷检测</button>`}
          <button type="button" class="v2-seg-btn ${state.examSubTab === 'wrongbook' ? 'active' : ''}" data-m4-tab="wrongbook">错题本</button>
          <button type="button" class="v2-seg-btn ${state.examSubTab === 'upload' ? 'active' : ''}" data-m4-tab="upload">📷 校内试卷上传诊断</button>
        </div>
      </div>
      `}

      ${tabBodyHtml}
      <div id="m4ReportSectionWrap"></div>
    `;

    rootEl.querySelectorAll('[data-m4-tab]').forEach(btn => {
      btn.addEventListener('click', () => store.setActiveModule('exam', { examSubTab: btn.getAttribute('data-m4-tab') }));
    });

    rootEl.querySelector('#m4WbGoAcceptBtn')?.addEventListener('click', () => {
      store.setActiveModule('acceptance');
    });

    rootEl.querySelectorAll('[data-m4-blind]').forEach(button => button.onclick = () => {
      const question = (state.wrongBank || []).find(item => item.qId === button.dataset.m4Blind);
      if (!question) return;
      window.StudentBlindPractice.launch({ nodeId: question.nodeId, title: question.nodeTitle }, button, {
        sourceQuestionId: question.qId, reviewed: true, restart: store.getNodeLightInfo(question.nodeId).light === 'red'
      });
    });
    rootEl.querySelectorAll('[data-m4-wb-knowledge]').forEach(button => button.onclick = () => {
      const row = (state.wrongBank || []).find(item => item.qId === button.dataset.m4WbKnowledge);
      if (row) window.MingshiV2Components.ArtFoundation.openKnowledge({ ...row, stage: row.stage || state.stage, opener: button });
    });
    rootEl.querySelectorAll('[data-m4-wb-deeptutor]').forEach(button => button.onclick = () => {
      const row = (state.wrongBank || []).find(item => item.qId === button.dataset.m4WbDeeptutor);
      if (row) deepTutor.open({ stage: row.stage || state.stage, subjectKey: row.subjectKey,
        nodeId: row.nodeId, nodeTitle: row.nodeTitle, questionText: row.stem,
        questionOptions: row.options, sourceQuestionId: row.qId });
    });
    rootEl.querySelectorAll('[data-m4-wb-call]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nid = btn.getAttribute('data-m4-wb-call');
        const qid = btn.getAttribute('data-m4-wb-qid');
        const wb = (state.wrongBank || []).find(w => w.nodeId === nid);
        window.MingshiV2Components?.CallTeacherModal?.open?.({
          nodeId: nid,
          nodeTitle: wb?.nodeTitle || '',
          subjectKey: wb?.subjectKey || state.selectedSubject,
          wrongQIds: qid ? [qid] : []
        });
      });
    });

    // 入口一事件绑定
    rootEl.querySelector('#m4TargetSubjSelect')?.addEventListener('change', ev => {
      localUi.targetedSubject = ev.target.value;
      rerender();
    });
    rootEl.querySelector('#m4TargetCountSelect')?.addEventListener('change', ev => {
      localUi.targetedCount = Number(ev.target.value || 8);
    });
    rootEl.querySelector('#m4GeneratePaperBtn')?.addEventListener('click', async () => {
      await buildTargetedPaper(state.stage, localUi.targetedSubject, localUi.targetedCount);
      rerender();
    });

    rootEl.querySelectorAll('[data-m4-tmode]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.targetedMode = btn.getAttribute('data-m4-tmode');
        rerender();
      });
    });

    rootEl.querySelector('#m4PaperWordBtn')?.addEventListener('click', () => {
      if (!localUi.activePaper) return;
      window.MingshiV2Api.exportPrintableWord({
        title: localUi.activePaper.title,
        stage: localUi.activePaper.stage || state.stage,
        subjectKey: localUi.activePaper.subjectKey || localUi.targetedSubject,
        subtitle: `学段：${state.stage === 'junior' ? '初中' : (state.stage === 'art_culture' ? '艺考生文化课' : '高中')}`,
        fileName: localUi.activePaper.title,
        sections: [{
          heading: '试题部分',
          items: localUi.activePaper.questions.map(q => `[${q.nodeTitle}] ${q.stem}\n${(q.options || []).join('  ')}`)
        }]
      });
    });

    rootEl.querySelector('#m4PaperPrintBtn')?.addEventListener('click', () => {
      if (!localUi.activePaper) return;
      window.MingshiV2Api.printHtmlDocument({
        title: localUi.activePaper.title,
        subtitle: `学段：${state.stage === 'junior' ? '初中' : (state.stage === 'art_culture' ? '艺考生文化课' : '高中')}`,
        htmlBody: localUi.activePaper.questions.map((q, i) => `
          <div style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px dashed #CBD5E1;">
            <strong>第 ${i + 1} 题（考点：${esc(q.nodeTitle)}）</strong>
            <div style="margin:6px 0;white-space:pre-wrap;">${esc(q.stem)}</div>
            ${(q.options || []).map(o => `<div>${esc(o)}</div>`).join('')}
          </div>
        `).join('')
      });
    });

    // 靶向检测手写考区绑定
    rootEl.querySelectorAll('canvas[data-m4-canvas]').forEach(canvasEl => {
      const qid = canvasEl.getAttribute('data-m4-canvas');
      const ctrl = window.MingshiHandwritingPad?.mount?.(canvasEl, { lineWidth: 3 });
      if (ctrl) localUi.hwControllers.set(qid, ctrl);
    });
    rootEl.querySelectorAll('[data-m4-hw-undo]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-m4-hw-undo'))?.undo?.());
    });
    rootEl.querySelectorAll('[data-m4-hw-clear]').forEach(btn => {
      btn.addEventListener('click', () => localUi.hwControllers.get(btn.getAttribute('data-m4-hw-clear'))?.clear?.());
    });
    rootEl.querySelectorAll('[data-m4-hw-verify]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const qid = btn.getAttribute('data-m4-hw-verify');
        const q = localUi.activePaper?.questions?.find(x => x.qId === qid);
        const ctrl = localUi.hwControllers.get(qid);
        if (!q || !ctrl || ctrl.isEmpty()) {
          window.MingshiV2App?.toast?.('请先在手写考区书写答案', 'warn');
          return;
        }
        btn.disabled = true;
        btn.textContent = '核验中...';
        const res = await window.MingshiV2Api.verifyHandwriting({
          taskType: 'practice_general',
          itemId: q.qId,
          stem: q.stem,
          expectedAnswer: `${q.answer}\n${q.analysis || ''}`,
          imageBase64: ctrl.toDataURL()
        });
        localUi.examAnswers[qid] = localUi.examAnswers[qid] || {};
        if (res.fallbackRequired) {
          localUi.examAnswers[qid].aiFeedback = res.reason;
        } else {
          localUi.examAnswers[qid].aiFeedback = res.feedback;
          localUi.examAnswers[qid].selfMark = res.passed ? 'right' : 'wrong';
        }
        rerender();
      });
    });

    rootEl.querySelectorAll('[data-m4-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-m4-pick');
        const val = btn.getAttribute('data-m4-val');
        localUi.examAnswers[qid] = { ...(localUi.examAnswers[qid] || {}), picked: val };
        rerender();
      });
    });
    rootEl.querySelectorAll('[data-m4-mark]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-m4-mark');
        localUi.examAnswers[qid] = { ...(localUi.examAnswers[qid] || {}), selfMark: btn.getAttribute('data-m4-st') };
        rerender();
      });
    });

    rootEl.querySelector('#m4SubmitHwExamBtn')?.addEventListener('click', async () => {
      const paper = localUi.activePaper;
      if (!paper) return;
      let gradeAnswerSmart;
      try { ({ gradeAnswerSmart } = await import('/public/shared/grade-answer-smart.mjs')); }
      catch { return window.MingshiV2App?.toast?.('判分暂时无法加载，请重试。', 'warn'); }
      if (localUi.activePaper !== paper || !rootEl.isConnected) return;
      const results = paper.questions.map(q => {
        const ans = localUi.examAnswers[q.qId] || {};
        const hasOpts = Array.isArray(q.options) && q.options.length > 0;
        const isCorrect = hasOpts
          ? gradeAnswerSmart(ans.picked, q.answer, { choice: true }).correct
          : ans.selfMark === 'right';
        return { ...q, isCorrect };
      });
      submitCurrentPaper(results);
    });

    const targetedMatrixWrap = rootEl.querySelector('#m4TargetedMatrixWrap');
    if (targetedMatrixWrap && localUi.activePaper) {
      window.MingshiV2Components.AnswerMatrix.mount(targetedMatrixWrap, {
        questions: localUi.activePaper.questions,
        title: '⚡ 靶向检测极速答题卡（默认全对，仅点选做错题号）',
        submitLabel: '提交检测结果 · 生成诊断报告并联动消灯 →',
        onSubmit: ({ questionResults }) => submitCurrentPaper(questionResults)
      });
    }

    // 入口二事件绑定（校内试卷上传诊断）
    rootEl.querySelector('#m4UploadSubjSelect')?.addEventListener('change', ev => {
      localUi.uploadSubject = ev.target.value;
      rerender();
    });
    rootEl.querySelector('#m4ConsentCheck')?.addEventListener('change', ev => {
      localUi.uploadConsent = ev.target.checked;
    });
    rootEl.querySelector('#m4PaperFileInput')?.addEventListener('change', ev => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (localUi.scope !== scope || !rootEl.isConnected) return;
        localUi.uploadImageDataUrl = String(reader.result || '');
        rerender();
      };
      reader.readAsDataURL(file);
    });

    rootEl.querySelector('#m4LoadDemoPaperBtn')?.addEventListener('click', () => {
      const subj = localUi.uploadSubject === 'auto' ? state.selectedSubject : localUi.uploadSubject;
      localUi.parsedPaper = window.MingshiV2Data.getDemoSchoolPaper(state.stage, subj);
      window.MingshiV2App?.toast?.('已载入校内诊断卷样例，点选错题号即可 3 秒提交', 'success');
      rerender();
    });

    rootEl.querySelector('#m4AnalyzePaperBtn')?.addEventListener('click', async () => {
      if (!localUi.uploadConsent) {
        window.MingshiV2App?.toast?.('请先勾选隐私脱敏确认框', 'warn');
        return;
      }
      if (!localUi.uploadImageDataUrl) {
        window.MingshiV2App?.toast?.('请先选择一张试卷照片，或点击“载入校内试卷样例”', 'warn');
        return;
      }
      localUi.analyzing = true;
      rerender();
      try {
        const res = await window.MingshiV2Api.analyzeSchoolPaper({
          imageDataUrl: localUi.uploadImageDataUrl,
          stage: state.stage,
          subjectHint: localUi.uploadSubject,
          consent: true
        });
        if (localUi.scope !== scope) return;
        localUi.parsedPaper = res;
        window.MingshiV2App?.toast?.(`试卷识别成功：共切分 ${res.questions?.length || 0} 道题目`, 'success');
      } catch (err) {
        window.MingshiV2App?.toast?.(err.message || '识图失败，可改用样例体验', 'warn');
      } finally {
        if (localUi.scope === scope) {
          localUi.analyzing = false;
          if (rootEl.isConnected) rerender();
        }
      }
    });

    rootEl.querySelector('#m4AddManualPaperQBtn')?.addEventListener('click', () => {
      if (!localUi.parsedPaper) return;
      const subj = localUi.uploadSubject === 'auto' ? state.selectedSubject : localUi.uploadSubject;
      const firstNode = store.getAllNodesForStage(state.stage, subj)[0];
      const nextNo = String((localUi.parsedPaper.questions?.length || 0) + 1);
      localUi.parsedPaper.questions.push({
        no: nextNo,
        subject: subj,
        qtype: '解答',
        manualNodeId: firstNode?.nodeId || `${state.stage}_${subj}_c1_i1`,
        manualNodeTitle: firstNode?.title || '综合考点',
        evidence: `手工补充第 ${nextNo} 题`
      });
      rerender();
    });

    rootEl.querySelectorAll('[data-m4-pq-node]').forEach(sel => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.getAttribute('data-m4-pq-node'));
        const q = localUi.parsedPaper?.questions?.[idx];
        const nd = store.findNodeById(sel.value);
        if (q && nd) {
          q.manualNodeId = nd.nodeId;
          q.manualNodeTitle = nd.title;
          q.subject = nd.subjectKey;
        }
      });
    });

    const uploadMatrixWrap = rootEl.querySelector('#m4UploadMatrixWrap');
    if (uploadMatrixWrap && localUi.parsedPaper?.questions?.length) {
      window.MingshiV2Components.AnswerMatrix.mount(uploadMatrixWrap, {
        questions: localUi.parsedPaper.questions.map((q, idx) => ({
          ...q,
          qId: q.qId || `sp_q_${idx + 1}_${q.manualNodeId}`
        })),
        title: '⚡ 校内试卷极速回填答题卡（默认全对，仅点选错题号）',
        submitLabel: '提交试卷诊断 · 触发大考一票否决 & 刷新灯盘 →',
        onSubmit: ({ questionResults }) => {
          const subj = localUi.parsedPaper.subjectKey
            || (localUi.uploadSubject === 'auto' ? state.selectedSubject : localUi.uploadSubject);
          const rep = store.submitExamDiagnosis({
            type: 'school_paper',
            title: localUi.parsedPaper.exam || '校内试卷诊断报告',
            stage: state.stage,
            subjectKey: subj,
            questionResults
          });
          localUi.reportViewMode = 'real';
          localUi.selectedReportId = rep?.reportId || '';
          window.MingshiV2App?.toast?.('校内试卷诊断完成！已刷新全科灯盘并重排模块二任务', 'success');
        }
      });
    }

    const reportWrap = rootEl.querySelector('#m4ReportSectionWrap');
    if (reportWrap) renderDiagnosticReport(reportWrap, state);

    window.MingshiV2App?.renderMath?.(rootEl);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.Module4Exam = { render, renderTrialEntry };
})();

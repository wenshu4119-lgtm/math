// 考点消灯学习平台 (mrxu.uk) · 模块四：考评与试卷诊断（靶向组卷检测 + 校内试卷拍照诊断 + 可视化报告 + 考点正确率）
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');

  const localUi = {
    scope: '',
    targetedSubject: 'math',
    targetedCount: 8,
    requestId: 0,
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
    for (const [qid, ctrl] of localUi.hwControllers) {
      const answer = localUi.examAnswers[qid];
      if (answer && !localUi.activePaper?.reviewGrades) answer.strokes = ctrl.getStrokes();
      ctrl?.destroy?.();
    }
    localUi.hwControllers.clear();
  }

  async function buildTargetedPaper(stage, subjectKey, count, requestId, baseline) {
    const scope = localUi.scope;
    const store = window.MingshiV2Store;
    const state = store.getState();
    const allNodes = store.getAllNodesForStage(stage, subjectKey);
    const emergency = store.isExamEmergencyMode?.() === true;
    const coveredNodes = allNodes.filter(n => {
      const { light, lockedGray } = store.getNodeLightInfo(n.nodeId, n);
      if (lockedGray) return false;
      return emergency ? ['red', 'yellow'].includes(light) : ['red','yellow','green'].includes(light);
    });
    if (!coveredNodes.length && (emergency || !baseline)) {
      localUi.activePaper = null;
      window.MingshiV2App.toast('该学科没有待练红黄灯。', 'warn');
      return;
    }
    const title = coveredNodes.length ? '靶向检测卷' : '自选摸底卷';
    const sourceNodes = coveredNodes.length ? coveredNodes
      : allNodes.filter(n => !store.getNodeLightInfo(n.nodeId).lockedGray).slice(0, 6);
    const eligibleNodes = new Set(sourceNodes.map(node => node.nodeId));
    const wrongIds = (state.wrongBank || []).filter(w => w.stage === stage && w.subjectKey === subjectKey &&
      !w.resolved && eligibleNodes.has(w.nodeId) && store.validTrainingQuestions([w])).slice(0,count).map(w => w.qId);
    const questions = [];
    const seen = new Set();
    const add = q => {
      if (questions.length >= count || !store.validTrainingQuestions([q]) || seen.has(q.qId) ||
        !eligibleNodes.has(q.manualNodeId) || !q.stem || q.subjectKey && q.subjectKey !== subjectKey ||
        q.stage && q.stage !== stage && !(stage === 'art_culture' && q.stage === 'senior')) return;
      seen.add(q.qId);
      questions.push({ ...q, no:String(questions.length + 1), nodeId:q.manualNodeId, subjectKey,
        nodeTitle:q.manualNodeTitle || sourceNodes.find(n => n.nodeId === q.manualNodeId)?.title || '综合考点' });
    };
    // 错题也要重新从题库取回，避免把旧缓存里的样题带进正式检测。
    const exam = await window.MingshiV2Api.assembleTargetedExam({
      stage, subjectKey, nodeIds:[...eligibleNodes], wrongIds, count,
      examTitle:`${store.getSubjectShortLabel(stage, subjectKey)}${title}`
    });
    if (requestId !== localUi.requestId || scope !== localUi.scope || store.getState().studentId !== state.studentId || subjectKey !== localUi.targetedSubject) return;
    for (const q of exam?.questions || []) add(q);
    for (const node of sourceNodes.slice(0, count + 4)) {
      if (questions.length >= count || requestId !== localUi.requestId || scope !== localUi.scope || store.getState().studentId !== state.studentId) break;
      const fetched = await window.MingshiV2Api.fetchNodeQuestions(stage, subjectKey, node.nodeId, node.title, count - questions.length);
      for (const q of fetched) if (q.manualNodeId === node.nodeId) add(q);
    }
    if (requestId !== localUi.requestId || scope !== localUi.scope || store.getState().studentId !== state.studentId || subjectKey !== localUi.targetedSubject) return;
    localUi.examAnswers = {};
    localUi.activePaper = null;
    localUi.noQuestions = !questions.length;
    if (!questions.length) {
      window.MingshiV2App.toast('该考点暂无可用真题', 'warn');
      return;
    }
    localUi.activePaper = {
      attemptId:crypto.randomUUID(), stage, subjectKey, questions,
      title:`${store.getSubjectShortLabel(stage, subjectKey)}${title}（含 ${questions.filter(q => wrongIds.includes(q.qId)).length} 道错题）`
    };
  }

  const sampleLampText = label => String(label ?? '').replace(/^(?:🟢|🔴|🟡|⚪)\s*/u, '');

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
        amber: 'var(--site-yellow)'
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
        <td class="sample-topic">
          <div style="font-weight:800;font-size:14.5px;color:var(--text-main);">${esc(item.code)}《${esc(item.nodeTitle)}》</div>
          <div style="font-size:12.5px;color:var(--brand-primary);font-weight:700;margin-top:3px;">${esc(item.questionRef)}</div>
        </td>
        <td class="sample-change">
          <span class="v2-badge ${esc(item.beforeLight)}">${esc(sampleLampText(item.beforeLabel))}</span>
          <span class="sample-change-arrow" aria-label="变更为">→</span>
          <span class="v2-badge ${esc(item.afterLight)}">${esc(sampleLampText(item.afterLabel))}</span>
          <div class="sample-tag"><span class="v2-badge ${item.afterLight === 'red' ? 'red' : 'green'}">${esc(item.tag)}</span></div>
        </td>
        <td class="sample-analysis">${esc(item.diagnosis)}</td>
      </tr>
    `).join('');

    const ls = sample.lossSplit || { rescuePct: 72, skipPct: 28 };

    containerEl.innerHTML = `
      <section class="v2-sample-report-card" id="m4SampleReportSection">
        <!-- 1. 报告头与核心考情总览条 -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <span class="sample-kicker">诊断示例 · 艺考文化课</span><h3 class="sample-title">阶段学习报告</h3>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="sample-caption">完成组卷检测或上传试卷后，可查看个人报告。</span>
            ${hasRealReports ? `<button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m4SwitchToRealReportBtn">回到我的报告</button>` : ''}
          </div>
        </div>

        <div class="v2-kpi-grid">${kpisHtml}</div>

        <!-- 2. 失分重灾区与“考点正确率”灯态变更明细表 -->
        <div style="margin-bottom:18px;">
          <h4 id="sample-light-title" class="sample-subtitle">考点变化与错因</h4>
          <div class="sample-changes">
            <table class="v2-table" aria-labelledby="sample-light-title">
              <thead>
                <tr>
                  <th scope="col">考点与教材页码</th>
                  <th scope="col">灯色变化</th>
                  <th scope="col">错因与下一步</th>
                </tr>
              </thead>
              <tbody>${changesHtml}</tbody>
            </table>
          </div>
        </div>

        <!-- 3. 丢分性质拆解 -->
        <div style="margin-bottom:18px;">
          <h4 style="margin:0 0 10px;font-size:16px;font-weight:800;">失分分布与复习重点</h4>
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
          <strong style="font-size:16px;color:#166534;">本次练习后的安排</strong>
          ${(sample.loopActions || []).map(act => `
            <div class="v2-loop-row" style="font-size:14.5px;">
              <span class="v2-badge green">${esc(act.label)}</span>
              <span>${esc(act.detail)}</span>
            </div>
          `).join('')}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(22,163,74,0.2);">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="v2-btn v2-btn-sm" id="m4SampleGoLightsBtn">查看考点灯盘</button>
              <button type="button" class="v2-btn v2-btn-sm" id="m4SampleGoPlannerBtn">查看学习规划</button>
            </div>
            <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m4ExportSampleWordBtn">
              导出报告与错题卷（Word）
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
            heading: '一、考点正确率与灯态变更明细',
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

  function renderDiagnosticReport(containerEl, state, refresh) {
    const store = window.MingshiV2Store;
    const realReports = (state.examReports || []).filter(r => !r.isArtDemoReport);
    if (!realReports.length || localUi.reportViewMode === 'sample') {
      renderSampleDiagnosticReport(containerEl, state, realReports.length > 0);
      return;
    }
    const report = realReports.find(r => r.reportId === localUi.selectedReportId) || realReports[0];
    const canRevise = !report.reviewedBy && report.mode === 'print' && report.type === 'targeted' && report.attemptId &&
      report.grades?.length && report.revision && !state.trainingPending?.some(p => p.attemptId === report.attemptId);
    const lightBadge = { gray: '灰灯', red: '红灯', yellow: '黄灯', green: '绿灯' };

    const showScore=r=>r.scoreRate==null?'待核对':Number(Number(r.scoreRate).toFixed(2))+'%'+(r.pendingCount?'（已核验部分）':'');
    const showNode=nc=>nc.pending?`已核验 ${nc.hits} / ${nc.checkedTotal} · 待核对 ${nc.pending}`:`${nc.total-nc.wrong} / ${nc.total} (${Number(Number(nc.examAccuracy).toFixed(2))}%)`;
    const barsHtml = (report.nodeChanges || []).map(nc => {
      const lossRate = 100 - Number(nc.examAccuracy || 0);
      const barPct = Math.max(8, lossRate);
      const hits = nc.hits??nc.total-nc.wrong;
      const color = 'var(--light-' + globalThis.MrxuAccuracy.accuracyLight(hits, nc.checkedTotal??nc.total) + ')';
      return `
        <div class="v2-bar-row">
          <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(nc.nodeTitle)}">${esc(nc.nodeTitle)}</div>
          <div class="v2-bar-track">
            <div class="v2-bar-fill" style="width:${nc.wrong > 0 ? barPct : 100}%;background:${color};opacity:${nc.wrong > 0 ? 1 : 0.35};"></div>
          </div>
          <div style="text-align:right;font-weight:700;color:${color};">
            ${nc.pending?`待核 ${nc.pending}题`:nc.wrong > 0 ? `错 ${nc.wrong}/${nc.total}` : `全对 ${nc.total}题`}
          </div>
        </div>
      `;
    }).join('');

    const rowsHtml = (report.nodeChanges || []).map(nc => `
      <tr>
        <td style="font-weight:700;">${esc(nc.nodeTitle)}</td>
        <td>${showNode(nc)}</td>
        <td><span class="v2-badge ${esc(nc.beforeLight)}">${lightBadge[nc.beforeLight] || nc.beforeLight}</span> ➔ <span class="v2-badge ${esc(nc.afterLight)}">${lightBadge[nc.afterLight] || nc.afterLight}</span></td>
        <td><strong>${esc(nc.ruleTag)}</strong></td>
      </tr>
    `).join('');

    const roadmapCfg = window.MingshiV2Data?.ART_DEMO_PROFILE?.roadmap || [];
    const showRoadmap = (report.isArtDemoReport || state.stage === 'art_culture') && roadmapCfg.length > 0;
    const roadmapHtml = showRoadmap ? `
      <div style="margin-bottom:16px;">
        <h4 style="margin:0 0 8px;font-size:15.5px;font-weight:800;">350分 ➔ 520分三阶段提分路线图</h4>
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
            <span class="v2-badge blue">阶段学情诊断报告 · ${report.sequence ? '已同步云端' : '本机记录'}</span>
            <h3 style="margin:6px 0 2px;font-size:19px;font-weight:800;">${esc(report.title)}</h3>
            <div style="font-size:13px;color:var(--text-muted);">
              学科：${esc(report.subjectLabel)} ｜ 生成时间：${esc(new Date(report.createdAt).toLocaleString('zh-CN'))}
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${realReports.length > 1 ? `
              <select id="m4ReportSelect" class="v2-select" style="width:220px;">
                ${realReports.map(r => `<option value="${esc(r.reportId)}" ${r.reportId === report.reportId ? 'selected' : ''}>${esc(r.title)} (${showScore(r)})</option>`).join('')}
              </select>
            ` : ''}
            <button type="button" class="v2-btn v2-btn-sm" id="m4SwitchToSampleBtn">查看报告样例</button>
            <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="m4GenBattleReportBtn">生成本次学习效果战报</button>
            <button type="button" class="v2-btn v2-btn-sm" id="m4ExportReportWordBtn">导出报告 Word</button>
            <button type="button" class="v2-btn v2-btn-sm" id="m4PrintReportBtn">打印报告</button>
            ${canRevise ? '<button type="button" class="v2-btn v2-btn-sm" id="m4ReviseMatrixBtn">修订纸卷回填</button>' : ''}
          </div>
        </div>
        <div data-m4-revision></div>
        ${report.gradeSource?`<p class="notice-box">成绩来源　${esc(report.gradeSource)}${report.pendingCount?` · ${report.pendingCount} 题待教师复核，暂不计入正确率。`:''}</p>`:''}

        <div class="v2-kpi-grid">
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">卷面得分率</div>
            <div class="v2-kpi-value" style="color:var(--brand-primary);">${showScore(report)}</div>
          </div>
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">覆盖检测考点数</div>
            <div class="v2-kpi-value">${report.testedNodeCount} 个</div>
          </div>
          <div class="v2-kpi-box">
            <div class="v2-kpi-label">考评后由绿转红</div>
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
          <strong>靶向提分建议与动态规划同步：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;">
            ${(report.suggestions || []).map(s => `<li>${esc(s)}</li>`).join('')}
          </ul>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
          <button type="button" class="v2-btn" id="m4GoLightsBtn">查看 ① 考点消灯盘变灯结果</button>
          <button type="button" class="v2-btn v2-btn-primary" id="m4GoPlannerBtn">查看 ② 已动态重排的学习规划 →</button>
        </div>
      </section>
    `;

    containerEl.querySelector('#m4ReviseMatrixBtn')?.addEventListener('click', ev => {
      const revision = containerEl.querySelector('[data-m4-revision]');
      const button = ev.currentTarget;
      if (revision.firstChild) {
        revision.replaceChildren();
        button.textContent = '修订纸卷回填';
        return;
      }
      button.textContent = '取消修订';
      window.MingshiV2Components.AnswerMatrix.mount(revision, {
        questions:report.grades,
        initialWrongIds:report.grades.filter(q => q.isCorrect===false).map(q => q.qId),
        title:'修订本次纸卷，仅更正本次成绩',
        submitLabel:'确认更正',
        onSubmit:async ({ checked, questionResults }) => {
          if (!revision.isConnected || store.getState().studentId !== state.studentId) return false;
          button.disabled = true;
          const saved = await store.submitExamDiagnosis({
            attemptId:report.attemptId, revision:report.revision + 1, type:report.type, stage:report.stage,
            subjectKey:report.subjectKey, mode:'print', checked, questionResults
          });
          button.disabled = false;
          if (!revision.isConnected || store.getState().studentId !== state.studentId) return Boolean(saved);
          if (refresh) {
            refresh();
            return Boolean(saved);
          }
          if (!saved) return false;
          const paper = localUi.activePaper;
          if (paper?.attemptId === saved.attemptId) {
            paper.reviewGrades = new Map(saved.grades.map(q => [q.qId, q.isCorrect]));
            for (const [i,item] of (containerEl.parentElement?.querySelectorAll('[aria-label="交卷解析"] summary') || []).entries()) {
              item.textContent = `第 ${i + 1} 题 · ${saved.grades[i].pending?'自评待复核':saved.grades[i].isCorrect?'正确':'待复习'} · 查看解析`;
            }
          }
          if (containerEl.isConnected) renderDiagnosticReport(containerEl, store.getState());
          return true;
        }
      });
    });
    containerEl.querySelector('#m4ReportSelect')?.addEventListener('change', ev => {
      localUi.selectedReportId = ev.target.value;
      renderDiagnosticReport(containerEl, store.getState(), refresh);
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
        subtitle: `学科：${report.subjectLabel} ｜ 得分率：${showScore(report)}`,
        fileName: `阶段学情诊断报告_${report.subjectLabel}`,
        sections: [
          {
            heading: '一、逐考点变灯明细',
            items: (report.nodeChanges || []).map(nc => `${nc.nodeTitle}：${showNode(nc)} · ${nc.beforeLight} ➔ ${nc.afterLight}（${nc.ruleTag}）`)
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
        subtitle: `学科：${report.subjectLabel} ｜ 得分率：${showScore(report)} ｜ 生成时间：${new Date(report.createdAt).toLocaleString('zh-CN')}`,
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
    destroyPads();
    if (renderTrialEntry(rootEl, state)) return;
    const store = window.MingshiV2Store;
    if (view) state = { ...state, examSubTab: view };
    const rerender = () => render(rootEl, store.getState(), { view, subjectKey, paper });
    const scope = [state.studentId, state.stage, state.activeScene, Boolean(state.scenePreview)].join(':');
    if (localUi.scope !== scope) {
      Object.assign(localUi, {
        scope, targetedSubject: state.selectedSubject, activePaper: null, examAnswers: {}, noQuestions:false,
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
      paper.attemptId ||= crypto.randomUUID();
      localUi.activePaper = paper;
      localUi.targetedSubject = paper.subjectKey;
      localUi.examAnswers = {};
    }
    if (subjectKey && view === 'upload') localUi.uploadSubject = subjectKey;
    if (!subjects.some(s => s.key === localUi.targetedSubject)) {
      localUi.targetedSubject = subjects[0]?.key || 'math';
    }
    const currentPaper = localUi.activePaper;
    const restored = currentPaper && state.examReports?.find(r => r.attemptId === currentPaper.attemptId);
    if (restored?.grades) {
      currentPaper.reviewGrades = new Map(restored.grades.map(q => [q.qId, q.isCorrect]));
      currentPaper.reviewChoices = new Map(restored.grades.map(q => [q.qId, q.picked]));
      currentPaper.revision = restored.revision;
    }
    async function submitCurrentPaper(questionResults, mode, checked = false) {
      const current = currentPaper;
      if (!current || current !== localUi.activePaper || current.reviewGrades || localUi.savingPaper ||
          store.getState().studentId !== state.studentId) return false;
      if (!store.validTrainingQuestions(questionResults)) {
        window.MingshiV2App.toast('该考点暂无可用真题', 'warn');
        return false;
      }
      localUi.savingPaper = true;
      try {
        if(current.examType==='stage_mock'&&current.saveGrading){
          const reply=await current.saveGrading(questionResults);
          if(store.getState().studentId!==state.studentId||current!==localUi.activePaper||scope!==localUi.scope)return false;
          current.reviewGrades=new Map(questionResults.map(q=>[q.qId,null]));
          current.reviewChoices=new Map(questionResults.map(q=>[q.qId,q.picked]));
          current.stageReceipt=reply;
          localUi.examAnswers={};
          if(rootEl.isConnected)rerender();
          return true;
        }
        if (current.saveGrading) await current.saveGrading(questionResults);
        if (store.getState().studentId !== state.studentId) return false;
        const report = await store.submitExamDiagnosis({
          attemptId:current.attemptId, type:current.examType || 'targeted', title:current.title, stage:state.stage,
          subjectKey:current.subjectKey || localUi.targetedSubject, questionResults, mode, checked
        });
        if (scope !== localUi.scope || current !== localUi.activePaper) return false;
        if (!report) {
          if (rootEl.isConnected) rerender();
          return false;
        }
        localUi.reportViewMode = 'real';
        current.reviewGrades = new Map((report.grades || questionResults).map(q => [q.qId, q.isCorrect]));
        current.reviewChoices = new Map((report.grades || questionResults).map(q => [q.qId, q.picked]));
        localUi.selectedReportId = report.reportId;
        localUi.examAnswers = {};
        if (rootEl.isConnected) rerender();
        return true;
      } catch (error) {
        window.MingshiV2App.toast(error.message || '本次组卷结果未保存，请重试。', 'warn');
        return false;
      } finally { localUi.savingPaper = false; }
    }

    const emergency = store.isExamEmergencyMode?.() === true;
    const needsReview = item => {
      const info = store.getNodeLightInfo(item.nodeId);
      return !info.lockedGray && ['red', 'yellow'].includes(info.light);
    };
    const coveredNodes = store.getAllNodesForStage(state.stage, localUi.targetedSubject)
      .filter(n => emergency ? needsReview(n) : !store.getNodeLightInfo(n.nodeId, n).lockedGray &&
        ['red','yellow','green'].includes(store.getNodeLightInfo(n.nodeId, n).light));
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
                    ${canCallTeacher && info.needTeacher ? `<span class="v2-badge red">待面授攻坚</span>` : ''}
                  </div>
                  ${knowledge?.canRead(state, w) ?
                    `<button type="button" class="v2-btn v2-btn-sm" data-m4-wb-knowledge="${esc(w.qId)}">${knowledge.knowledgeLabel}</button>` : ''}
                  ${canAskDeepTutor && w.stem ? `<button type="button" class="v2-btn v2-btn-sm" data-m4-wb-deeptutor="${esc(w.qId)}">问 DeepTutor 深度解答</button>` : ''}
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
              ${localUi.analyzing ? '正在识图切题...' : '识别试卷题目与考点'}
            </button>
            <button type="button" class="v2-btn" id="m4LoadDemoPaperBtn">载入校内试卷样例（免拍照体验）</button>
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
                <strong style="font-size:16px;">已识别试卷：${esc(localUi.parsedPaper.exam || '校内诊断试卷')}（共 ${parsedQs.length} 题）</strong>
                <button type="button" class="v2-btn v2-btn-sm" id="m4AddManualPaperQBtn">手工新增一题</button>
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

        const correct = paper.reviewGrades.get(q.qId);
        const picked = paper.reviewChoices?.get(q.qId);
        return `<details class="v2-question-card"><summary>第 ${index + 1} 题 · ${correct==null?'自评待复核':correct?'正确':'待复习'} · 查看解析</summary>
          <div class="v2-question-stem">${esc(q.stem)}</div>
          ${picked == null ? '' : `<p><strong>我的选择</strong> ${esc(picked || '未作答')}</p>`}
          <p><strong>标准答案</strong> ${esc(q.answer)}</p>${dimensions || `<p>${esc(q.analysis || '暂无详细解析')}</p>`}</details>`;
      }).join('') : '';
      tabBodyHtml = `
        <section class="v2-card">
          <h3 class="v2-card-title">${paper?.examType==='stage_mock'?'阶段检测 · 核对原卷后回填':coveredNodes.length || emergency ? '靶向组卷检测（已学考点与高优先级错题）' : '尚无已学考点，可先学习或自选摸底'}</h3>
          <p style="margin:0 0 12px;font-size:14.5px;color:var(--text-sub);">
            ${emergency ? '考前急救 · 当前学科待练红黄灯' : '当前学科已覆盖非灰灯考点'} <strong>${coveredNodes.length}</strong> 个，未消错题 <strong style="color:var(--light-red);">${pendingWrong.length}</strong> 道。
          </p>

          <div class="v2-filter-row exam-paper-filters" ${paper?.examType==='stage_mock'?'hidden style="display:none"':''}>
            <select id="m4TargetSubjSelect" aria-label="检测学科" ${localUi.injectedPaper ? 'disabled' : ''} class="v2-select">
              ${subjects.map(s => `<option value="${esc(s.key)}" ${s.key === localUi.targetedSubject ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select id="m4TargetCountSelect" aria-label="组卷题量" class="v2-select">
              <option value="6" ${localUi.targetedCount === 6 ? 'selected' : ''}>6 题微测</option>
              <option value="8" ${localUi.targetedCount === 8 ? 'selected' : ''}>8 题标准卷</option>
              <option value="12" ${localUi.targetedCount === 12 ? 'selected' : ''}>12 题综合卷</option>
            </select>
            ${localUi.noQuestions ? '<span role="status">该考点暂无可用真题</span>' : ''}
            ${paper && (!paper.reviewGrades || localUi.injectedPaper) ? '' : `<button type="button" class="v2-btn v2-btn-primary" id="m4GeneratePaperBtn">${localUi.noQuestions ? '重试' : paper ? '重新组卷' : !coveredNodes.length && !emergency ? '自选摸底（未学考点）' : '生成靶向检测卷'}</button>`}
          </div>

          ${paper ? `
            <div style="border-top:1px solid var(--border-main);padding-top:16px;margin-top:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                <strong style="font-size:16.5px;">${esc(paper.title)}（共 ${paper.questions.length} 题）</strong>
                <div class="exam-paper-tools">
                  <div class="v2-seg-group" ${paper.reviewGrades ? 'hidden style="display:none"' : ''}>
                    <button type="button" class="v2-seg-btn ${localUi.targetedMode === 'matrix' ? 'active' : ''}" data-m4-tmode="matrix">纸卷回填</button>
                    <button type="button" class="v2-seg-btn ${localUi.targetedMode === 'handwriting' ? 'active' : ''}" data-m4-tmode="handwriting">线上手写</button>
                  </div>
                  <button type="button" class="v2-btn v2-btn-sm" id="m4PaperWordBtn" aria-label="导出试卷 Word">导出 Word</button>
                  <button type="button" class="v2-btn v2-btn-sm" id="m4PaperPrintBtn">打印试卷</button>
                </div>
              </div>

              ${paper.reviewGrades ? '' : localUi.targetedMode === 'handwriting' ? `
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
                            ${window.MingshiV2Modules.ModuleQbank.choiceList(q).map(({label,key}) => {
                              const picked = Boolean(ans.picked?.includes(key));
                              return `<button type="button" class="v2-option-btn ${picked ? 'selected' : ''}" aria-pressed="${picked}"
                                data-m4-pick="${esc(q.qId)}" data-m4-val="${esc(key)}">${esc(label)}</button>`;
                            }).join('')}
                          </div>
                        ` : `
                          <div class="v2-hw-box">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                              <span style="font-size:13px;font-weight:700;color:var(--text-sub);">线上手写考区</span>
                              <div style="display:flex;gap:6px;">
                                <button type="button" class="v2-btn v2-btn-sm" data-m4-hw-undo="${esc(q.qId)}">撤销</button>
                                <button type="button" class="v2-btn v2-btn-sm" data-m4-hw-clear="${esc(q.qId)}">清空</button>
                                <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-m4-hw-verify="${esc(q.qId)}">手写核验</button>
                              </div>
                            </div>
                            <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
                              <canvas class="v2-hw-canvas" data-hw-canvas data-m4-canvas="${esc(q.qId)}"></canvas>
                              <div class="v2-hw-placeholder">请在此手写解答过程</div>
                            </div>
                            <div class="notice-box" data-m4-feedback ${ans.aiFeedback ? '' : 'hidden'} style="margin-top:8px;">${esc(ans.aiFeedback)}</div>
                            <div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                              <span style="font-size:13px;color:var(--text-sub);">参考答案：<strong>${esc(q.answer)}</strong> · 判分：</span>
                              <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'right' ? 'v2-btn-success' : ''}" data-m4-mark="${esc(q.qId)}" data-m4-st="right">做对</button>
                              <button type="button" class="v2-btn v2-btn-sm ${ans.selfMark === 'wrong' ? 'v2-btn-danger' : ''}" data-m4-mark="${esc(q.qId)}" data-m4-st="wrong">做错</button>
                            </div>
                          </div>
                        `}
                      </div>
                    `;
                  }).join('')}
                  <div style="display:flex;justify-content:flex-end;margin-top:12px;">
                    <button type="button" class="v2-btn v2-btn-primary" id="m4SubmitHwExamBtn">${paper.examType==='stage_mock'?'提交阶段自评，等待教师核验':'交卷并生成《阶段学情诊断报告》 →'}</button>
                  </div>
                </div>
              ` : `<div id="m4TargetedMatrixWrap"></div>`}
              ${paper.stageReceipt?`<p role="status" data-phase-receipt>阶段回填已保存，等待教师核验。自评不计入实测变化，不直接改变灯色。</p>`:''}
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
          ${online ? '' : `<button type="button" class="v2-seg-btn ${state.examSubTab === 'targeted' || !['upload', 'wrongbook'].includes(state.examSubTab) ? 'active' : ''}" data-m4-tab="targeted">靶向组卷检测</button>`}
          <button type="button" class="v2-seg-btn ${state.examSubTab === 'wrongbook' ? 'active' : ''}" data-m4-tab="wrongbook">错题本</button>
          <button type="button" class="v2-seg-btn ${state.examSubTab === 'upload' ? 'active' : ''}" data-m4-tab="upload">校内试卷上传诊断</button>
        </div>
      </div>
      `}

      <div data-training-retry></div>
      ${tabBodyHtml}
      <div id="m4ReportSectionWrap"></div>
    `;

    store.mountTrainingRetry(rootEl.querySelector('[data-training-retry]'), rerender);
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
    rootEl.querySelector('#m4TargetSubjSelect')?.addEventListener('change', async event => {
      const select = event.currentTarget;
      const next = select.value;
      const previous = localUi.targetedSubject;
      if (next === previous) return;
      // Keep the open paper and selector in sync until both decisions are complete.
      select.value = previous;
      if (localUi.savingPaper || select.disabled || !subjects.some(s => s.key === next)) return;
      if (currentPaper && !currentPaper.reviewGrades) {
        const target = subjects.find(s => s.key === next).label;
        const owner = state.studentId;
        const request = localUi.requestId;
        select.focus({ preventScroll: true });
        const approved = await window.MrxuDialogs.ask({
          title: '切换到' + target + '？', accept: '清空并切换', destructive: true,
          detail: '切换后将清空本卷 ' + currentPaper.questions.length + ' 道题中未提交的答案和笔迹，无法恢复。已交卷的成绩和错题记录保留。'
        });
        if (!approved || !select.isConnected || select.disabled || localUi.savingPaper ||
            localUi.scope !== scope || localUi.requestId !== request || store.getState().studentId !== owner ||
            currentPaper !== localUi.activePaper || currentPaper.reviewGrades || localUi.targetedSubject !== previous) return;
      }
      localUi.requestId++;
      destroyPads();
      localUi.targetedSubject = next;
      localUi.activePaper = null;
      localUi.examAnswers = {};
      localUi.noQuestions = false;
      rerender();
      rootEl.querySelector('#m4TargetSubjSelect')?.focus({ preventScroll: true });
    });
    rootEl.querySelector('#m4TargetCountSelect')?.addEventListener('change', ev => {
      localUi.targetedCount = Number(ev.target.value || 8);
    });
    rootEl.querySelector('#m4GeneratePaperBtn')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = '正在组卷…';
      const requestId = ++localUi.requestId;
      try { await buildTargetedPaper(state.stage, localUi.targetedSubject, localUi.targetedCount, requestId, !emergency && !coveredNodes.length); }
      catch (error) { if (requestId === localUi.requestId) window.MingshiV2App.toast(error.message || '组卷失败，请重试。', 'warn'); }
      if (requestId === localUi.requestId && scope === localUi.scope && rootEl.isConnected) rerender();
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

    // 编辑仅更新本题。重挂载时使用同一试卷的逐题笔迹，恢复笔迹不会触发 onChange。
    function updateMark(box, answer) {
      const feedback = box.querySelector('[data-m4-feedback]');
      feedback.hidden = !answer.aiFeedback;
      feedback.textContent = answer.aiFeedback || '';
      for (const mark of box.querySelectorAll('[data-m4-mark]')) {
        const selected = mark.dataset.m4St === answer.selfMark;
        mark.classList.toggle(mark.dataset.m4St === 'right' ? 'v2-btn-success' : 'v2-btn-danger', selected);
        mark.setAttribute('aria-pressed', String(selected));
      }
    }
    rootEl.querySelectorAll('canvas[data-m4-canvas]').forEach(canvasEl => {
      const qid = canvasEl.dataset.m4Canvas;
      const answer = localUi.examAnswers[qid] ||= { version:0 };
      const box = canvasEl.closest('.v2-hw-box');
      const ctrl = window.MingshiHandwritingPad?.mount?.(canvasEl, { lineWidth:3, onChange() {
        answer.version++;
        delete answer.selfMark;
        delete answer.aiFeedback;
        updateMark(box, answer);
      } });
      if (ctrl) {
        if (answer.strokes) ctrl.setStrokes(answer.strokes);
        localUi.hwControllers.set(qid, ctrl);
        updateMark(box, answer);
      }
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
        const answer = localUi.examAnswers[qid];
        const version = ++answer.version;
        btn.disabled = true;
        btn.textContent = '核验中...';
        const res = await window.MingshiV2Api.verifyHandwriting({
          taskType: 'practice_general',
          itemId: q.qId,
          stem: q.stem,
          expectedAnswer: `${q.answer}\n${q.analysis || ''}`,
          imageBase64: ctrl.toDataURL()
        });
        btn.disabled = false;
        btn.textContent = '手写核验';
        if (answer.version !== version || currentPaper !== localUi.activePaper || currentPaper.reviewGrades) return;
        answer.aiFeedback = res.fallbackRequired ? res.reason : res.feedback;
        if (!res.fallbackRequired) answer.selfMark = res.passed ? 'right' : 'wrong';
        const box = [...rootEl.querySelectorAll('canvas[data-m4-canvas]')]
          .find(canvas => canvas.dataset.m4Canvas === qid)?.closest('.v2-hw-box');
        if (box) updateMark(box, answer);
      });
    });

    rootEl.querySelectorAll('[data-m4-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.m4Pick;
        const question = currentPaper?.questions.find(q => q.qId === qid);
        if (!question || currentPaper.reviewGrades || localUi.savingPaper) return;
        const answer = localUi.examAnswers[qid] ||= {};
        answer.picked = window.MingshiV2Modules.ModuleQbank.toggleChoice(question, answer.picked, btn.dataset.m4Val);
        for (const option of btn.parentElement.querySelectorAll('[data-m4-pick]')) {
          const selected = answer.picked.includes(option.dataset.m4Val);
          option.classList.toggle('selected', selected);
          option.setAttribute('aria-pressed', String(selected));
        }
      });
    });
    rootEl.querySelectorAll('[data-m4-mark]').forEach(btn => {
      btn.addEventListener('click', () => {
        const answer = localUi.examAnswers[btn.dataset.m4Mark];
        if (!answer || currentPaper.reviewGrades || localUi.savingPaper) return;
        answer.version++;
        answer.selfMark = btn.dataset.m4St;
        updateMark(btn.closest('.v2-hw-box'), answer);
      });
    });

    rootEl.querySelector('#m4SubmitHwExamBtn')?.addEventListener('click', async event => {
      const paper = localUi.activePaper;
      if (!paper || paper.reviewGrades || localUi.savingPaper) return;
      const submit = event.currentTarget;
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
        return { ...q, ...(hasOpts && { picked:ans.picked || '' }), isCorrect };
      });
      submit.disabled = true;
      const saved = await submitCurrentPaper(results, 'handwriting');
      if (!saved) submit.disabled = false;
    });

    const targetedMatrixWrap = rootEl.querySelector('#m4TargetedMatrixWrap');
    if (targetedMatrixWrap && localUi.activePaper) {
      window.MingshiV2Components.AnswerMatrix.mount(targetedMatrixWrap, {
        questions: localUi.activePaper.questions,
        initialWrongIds:currentPaper.wrongIds,
        onChange:ids => { currentPaper.wrongIds = ids; },
        title: '靶向检测答题卡 · 请先核对纸卷',
        submitLabel:currentPaper.examType==='stage_mock'?'提交阶段自评，等待教师核验':'提交检测结果 · 生成诊断报告并联动消灯 →',
        onSubmit: ({ questionResults, checked }) => submitCurrentPaper(questionResults, 'print', checked)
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
    rootEl.querySelector('#m4PaperFileInput')?.addEventListener('change', async ev => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const input = ev.target;
      input.disabled = true;
      localUi.uploadImageDataUrl = '';
      try {
        const { prepareUploadPhoto, readImageData } = await import('/public/shared/photo-upload.mjs?v=sha256-ea152690d8fe26a7ddad');
        const { upload } = await prepareUploadPhoto(file);
        const dataUrl = await readImageData(upload);
        if (localUi.scope !== scope || !input.isConnected) return;
        localUi.uploadImageDataUrl = dataUrl;
        localUi.parsedPaper = null;
      } catch (error) {
        if (input.isConnected) window.MingshiV2App?.toast?.(error.message || '照片处理失败，请重试。', 'warn');
      } finally {
        if (localUi.scope === scope && input.isConnected) rerender();
      }
    });

    rootEl.querySelector('#m4LoadDemoPaperBtn')?.addEventListener('click', () => {
      const subj = localUi.uploadSubject === 'auto' ? state.selectedSubject : localUi.uploadSubject;
      localUi.parsedPaper = { ...window.MingshiV2Data.getDemoSchoolPaper(state.stage, subj), isFallback:true };
      window.MingshiV2App?.toast?.('样例仅供演示，不计入真实成绩。', 'success');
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
      const upload = localUi.parsedPaper;
      upload.attemptId ||= crypto.randomUUID();
      if (upload.submitted) {
        uploadMatrixWrap.innerHTML = '<p>已提交，请查看下方报告。</p>';
        rootEl.querySelectorAll('[data-m4-pq-node],#m4AddManualPaperQBtn').forEach(el => { el.disabled = true; });
      } else window.MingshiV2Components.AnswerMatrix.mount(uploadMatrixWrap, {
        questions: localUi.parsedPaper.questions.map((q, idx) => ({
          ...q,
          qId: q.qId || `sp_q_${idx + 1}_${q.manualNodeId}`
        })),
        title: upload.isFallback ? '样例回填 · 不计分' : '校内试卷回填 · 请先核对纸卷',
        submitLabel: upload.isFallback ? '查看演示结果' : '提交校内诊断',
        onSubmit: async ({ questionResults, checked, correctCount }) => {
          if (upload !== localUi.parsedPaper || upload.submitted || store.getState().studentId !== state.studentId) return false;
          if (upload.isFallback) {
            window.MingshiV2App.toast(`样例答对 ${correctCount} 题，不计入成绩或灯盘。`);
            return false;
          }
          const subj = upload.subjectKey || (localUi.uploadSubject === 'auto' ? state.selectedSubject : localUi.uploadSubject);
          const rep = await store.submitExamDiagnosis({
            type:'school_paper', title:upload.exam || '校内试卷诊断报告', attemptId:upload.attemptId,
            stage:state.stage, subjectKey:subj, mode:'print', checked,
            questionResults:questionResults.map((q,i) => ({ ...q, nodeId:upload.questions[i].manualNodeId, nodeTitle:upload.questions[i].manualNodeTitle }))
          });
          if (!rep) return false;
          upload.submitted = true;
          localUi.reportViewMode = 'real';
          localUi.selectedReportId = rep.reportId;
          if (rootEl.isConnected) rerender();
          window.MingshiV2App?.toast?.('校内试卷诊断完成，结果已保存在本机。', 'success');
          return true;
        }
      });
    }

    const reportWrap = rootEl.querySelector('#m4ReportSectionWrap');
    if (reportWrap && currentPaper?.examType!=='stage_mock') renderDiagnosticReport(reportWrap, state, rerender);

    window.MingshiV2App?.renderMath?.(rootEl);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.Module4Exam = { render, renderTrialEntry, renderDiagnosticReport };
})();

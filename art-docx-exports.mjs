// 考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）
// 全站 & 艺考生文化课百日冲刺系统 Word (.docx) 交付物文档生成器
// 覆盖：① 个性化冲刺计划书  ② 今日双清任务包（支持分卷勾选与五科挖空默写）  ③ 单时段任务单  ④ 阶段模考试卷 & 诊断报告  ⑤ 主平台报告/组卷/笔记

import {
  DocxDocument,
  formatMathToDocxText,
  sanitizeDocxFileName
} from './docx-builder.mjs';
import {
  PARENT_PROMO_COPY,
  SUBJECT_LABELS
} from './art-sprint-engine.mjs';
import {
  RECITATION_SECTION_ORDER,
  RECITATION_SECTION_META,
  groupFlatRecitationItemsIntoSections,
  buildClozeForRecitationItem
} from './art-recitation-pack.mjs';
import {
  sanitizeBrokenLatexText,
  hasBrokenLatexOrOddDollar
} from './latex-math-utils.mjs';
import {
  appendJuniorMathPracticalToDocx,
  buildJuniorMathPractical,
  isJuniorMathQuestion
} from './junior-math-practical.mjs';
import { appendEnglishStudyToDocx } from './gaokao-english-engine.mjs';

function todayShanghaiDate() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return `${map.year}-${map.month}-${map.day}`;
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

function cleanFileSegment(str, fallback = '文档') {
  return String(str || fallback)
    .replace(/[\\/:*?"<>|\r\n\t\s]+/g, '')
    .slice(0, 32) || fallback;
}

function extractSvgLabels(svgRaw = '') {
  const s = String(svgRaw || '');
  if (!s) return [];
  const labels = [];
  const re = /<text[^>]*>([\s\S]*?)<\/text>/gi;
  let m;
  while ((m = re.exec(s)) !== null && labels.length < 16) {
    const txt = String(m[1] || '').replace(/<[^>]+>/g, '').trim();
    if (txt && !labels.includes(txt)) labels.push(txt);
  }
  return labels;
}

function inferAnswerLinesCount(q = {}) {
  const opts = Array.isArray(q.options) ? q.options : [];
  const qt = String(q.questionType || q.question_type || '');
  if (opts.length >= 2 || /选择|单选|多选/.test(qt)) return 2;
  if (/填空/.test(qt)) return 2;
  if (/解答|计算|证明|压轴|简答|论述|作文|阅读/.test(qt)) return 5;
  return 3;
}

function appendQuestionBlock(doc, q, numberIdx, {
  showAnswer = false,
  showDeepStudy = false,
  showVariantSolution = true,
  showHandwritingSpace = true,
  isConsolidation = false
} = {}) {
  const subjLabel = q.subjectLabel || SUBJECT_LABELS[q.subjectKey] || q.subjectKey || '综合';
  const tags = [subjLabel];
  if (q.manualNodeTitle) tags.push(q.manualNodeTitle);
  else if (q.questionType) tags.push(q.questionType);
  if (q.difficulty) tags.push(q.difficulty);
  if (q.isCoreMother) tags.push('★核心母题');
  if (isConsolidation || q.isVariant) tags.push('靶向巩固变式');
  if (q.sourceReason) tags.push(q.sourceReason);
  const scoreHint = Number(q.maxScore || 0) > 0 ? `（${q.maxScore} 分）` : '';

  doc.addRichParagraph([
    { text: `第 ${numberIdx} 题${scoreHint} `, bold: true, color: '1B365D', sizeHalfPt: 22 },
    { text: `[${tags.join(' · ')}]`, bold: true, color: '0F766E', sizeHalfPt: 19 }
  ], { spaceBefore: 120, spaceAfter: 40, keepNext: true });

  const stemText = String(q.stem || q.stemText || q.stem_text || '').trim() || '（题干见线上题库）';
  const juniorMath = isJuniorMathQuestion(q);
  const junior = q.stage === 'junior' || juniorMath || String(q.manualNodeId || '').startsWith('junior_');
  const practical = (showDeepStudy && juniorMath)
    ? (q.deepStudy?.practical || buildJuniorMathPractical(q))
    : null;
  const stemSvg = junior ? q.diagramSvg : '';
  const keepDiagramWithStem = q.mathStudy?.subject === 'junior_math' && Boolean(q.mathStudy.dim5_standardSolution?.diagramPng || q.diagramSvg) && !practical;
  doc.addParagraph(stemText, {
    sizeHalfPt: 21,
    color: '0F172A',
    spaceBefore: 20,
    spaceAfter: 60,
    line: 310,
    keepNext: keepDiagramWithStem || Boolean(stemSvg || practical)
  });

  const opts = Array.isArray(q.options) ? q.options.filter(Boolean) : [];
  if (opts.length) {
    opts.forEach(op => {
      doc.addParagraph(String(op).trim(), {
        indentLeft: 260,
        sizeHalfPt: 20,
        color: '1E293B',
        spaceBefore: 10,
        spaceAfter: 30,
        line: 290,
        keepNext: keepDiagramWithStem || Boolean(stemSvg || practical)
      });
    });
  }

  const embeddedStem = stemSvg && doc.addQuestionImage({ svg: stemSvg, description: '题干配图' });
  const juniorDiagram = embeddedStem || (!practical && q.mathStudy?.subject === 'junior_math' && doc.addDiagramImage({
    png: q.mathStudy.dim5_standardSolution?.diagramPng,
    svg: q.diagramSvg,
    description: q.mathStudy.dim5_standardSolution?.diagramCaption || q.manualNodeTitle
  }));
  if ((q.diagramSvg || q.imageUrl) && !juniorDiagram && !practical) {
    const svgLabels = extractSvgLabels(q.diagramSvg);
    const hints = [];
    if (svgLabels.length) hints.push(`图中关键标注：${svgLabels.join('、')}`);
    if (q.imageUrl) hints.push('附高清题图请结合线上任务单对照查看。');
    doc.addDiagramBox('【📐 题干几何 / 材料示意图示意区】', hints);
  }

  if (showHandwritingSpace && !showDeepStudy) {
    doc.addAnswerSpace(inferAnswerLinesCount(q), '作答与演算区：');
  }

  if (showAnswer && q.answer) {
    doc.addRichParagraph([
      { text: '【参考答案】 ', bold: true, color: '15803D', sizeHalfPt: 20 },
      { text: String(q.answer).trim(), bold: true, color: '166534', sizeHalfPt: 20 }
    ], { spaceBefore: 40, spaceAfter: 50, shadingFill: 'F0FDF4', keepNext: Boolean(practical) });
  }

  if (showDeepStudy) {
    if (practical) {
      const includeDiagram = !embeddedStem || practical.module2?.processDiagram?.svg !== stemSvg;
      appendJuniorMathPracticalToDocx(doc, practical, { includeDiagram, showVariantSolution });
    } else if (q.subjectKey === 'en' && q.deepStudy?.enPractical) {
      appendEnglishStudyToDocx(doc, q.deepStudy.enPractical);
    } else {
      const processSvg = q.deepStudy?.juniorPracticeSvg;
      if (processSvg && (!embeddedStem || processSvg !== stemSvg)) {
        doc.addQuestionImage({ svg: processSvg, description: '规范步骤过程图' });
      }
      const sections = Array.isArray(q.deepStudy?.sections)
        ? q.deepStudy.sections.filter(s => s && String(s.body || '').trim())
        : [];
      if (sections.length) {
        if (q.deepStudy.kind === 'math_9dim') doc.addHeading(3, '九维解析');
        const regular = sections.filter(s => !s.isMasterNote);
        const masters = sections.filter(s => s.isMasterNote);
        regular.forEach(sec => {
          doc.addRichParagraph([
            { text: `【${String(sec.heading || '深度解析').replace(/名师/g, '老师')}】`, bold: true, color: '1E40AF', sizeHalfPt: 19 },
            { text: `\n${String(sec.body || '').trim()}`, color: '334155', sizeHalfPt: 19 }
          ], { indentLeft: 180, spaceBefore: 30, spaceAfter: 50, line: 290 });
        });
        masters.forEach(sec => {
          doc.addCallout(`📒 【${String(sec.heading || '第9维 老师微笔记').replace(/名师/g, '老师')}】`, [String(sec.body || '').trim()], {
            fill: 'FFFBEB',
            borderColor: 'B45309',
            titleColor: '92400E'
          });
        });
      } else if (q.analysis) {
        doc.addRichParagraph([
          { text: '【思路解析】 ', bold: true, color: '1E40AF', sizeHalfPt: 19 },
          { text: String(q.analysis || '').trim(), color: '334155', sizeHalfPt: 19 }
        ], { indentLeft: 180, spaceBefore: 30, spaceAfter: 60, line: 290 });
      }
    }
    doc.addAnswerSpace(2, '面授课堂批注 / 追问记录：');
  }
}

function appendFiveSubjectRecitation(doc, rawItems = [], {
  recitMode = 'full',
  periodHint = ''
} = {}) {
  const cleanItems = Array.isArray(rawItems) ? rawItems : [];
  if (!cleanItems.length) {
    doc.addCallout('温馨提示', ['当前时段/今日无待背诵条目。']);
    return;
  }

  const grouped = groupFlatRecitationItemsIntoSections(cleanItems);
  const answerKeyRows = [];
  let blankSeq = 0;

  if (periodHint) {
    doc.addParagraph(periodHint, { color: '475569', sizeHalfPt: 19, spaceAfter: 80 });
  }

  for (const sk of RECITATION_SECTION_ORDER) {
    const sec = grouped.sections.find(s => s.subjectKey === sk)
      || { ...RECITATION_SECTION_META[sk], groups: [], items: [] };
    if (!sec.items.length) continue;

    doc.addHeading(2, `${sec.icon || ''} ${sec.subjectLabel}（共 ${sec.items.length} 项）`);
    if (sec.quotaHint) {
      doc.addParagraph(`硬性容量标准：${sec.quotaHint}`, { color: '64748B', sizeHalfPt: 18, spaceAfter: 60 });
    }

    for (const grp of sec.groups) {
      doc.addHeading(3, `${grp.groupTitle}（${grp.items.length} 组）`);

      grp.items.forEach((it, idx) => {
        const badgeTags = [];
        if (it.trackType === 'rollover_red') badgeTags.push('🚨红灯重背');
        else if (it.trackType === 'error_derived') badgeTags.push('错题衍生');
        else if (it.trackType === 'user_highlight') badgeTags.push('划词收藏');
        if (it.category && !grp.groupTitle.includes(it.category)) badgeTags.push(it.category);
        const tagStr = badgeTags.length ? ` [${badgeTags.join(' · ')}]` : '';

        if (recitMode === 'cloze') {
          const cachedBroken = !it.cloze || !Array.isArray(it.cloze.answers) || !it.cloze.answers.length || hasBrokenLatexOrOddDollar(it.cloze.clozeText);
          const clozeObj = cachedBroken ? buildClozeForRecitationItem(it) : it.cloze;
          const localAnswers = Array.isArray(clozeObj?.answers) ? clozeObj.answers : [];
          let renderedCloze = sanitizeBrokenLatexText(String(clozeObj?.clozeText || it.contentText || ''), { mode: 'cloze' });
          renderedCloze = renderedCloze.replace(/（(\d+)）(_{4,})/g, (_, noStr) => {
            const localIdx = Math.max(0, Number(noStr) - 1);
            const ansObj = localAnswers[localIdx] || {};
            blankSeq += 1;
            answerKeyRows.push([
              `(${blankSeq})`,
              `${sec.shortLabel} · ${ansObj.label || it.title || '要点'}`,
              String(ansObj.answer || '').trim() || '（见原条目）'
            ]);
            return `(${blankSeq}) ______________`;
          });

          doc.addRichParagraph([
            { text: `${idx + 1}. ${it.title || '背诵条目'}`, bold: true, color: '1B365D', sizeHalfPt: 20 },
            { text: tagStr, color: 'B45309', bold: true, sizeHalfPt: 18 }
          ], { spaceBefore: 60, spaceAfter: 20, keepNext: true });

          if (it.promptText) {
            doc.addParagraph(`提示：${it.promptText}`, { indentLeft: 200, color: '64748B', sizeHalfPt: 18, spaceAfter: 20 });
          }
          doc.addParagraph(renderedCloze, { indentLeft: 200, color: '0F172A', sizeHalfPt: 20, spaceAfter: 50, line: 320 });
        } else {
          doc.addRichParagraph([
            { text: `${idx + 1}. ${it.title || '背诵条目'}`, bold: true, color: '1B365D', sizeHalfPt: 20 },
            { text: tagStr, color: 'B45309', bold: true, sizeHalfPt: 18 }
          ], { spaceBefore: 60, spaceAfter: 20, keepNext: true });

          doc.addParagraph(String(it.contentText || '').trim(), {
            indentLeft: 200,
            color: '0F172A',
            sizeHalfPt: 20,
            spaceAfter: it.memoryTip ? 20 : 60,
            line: 310
          });
          if (it.memoryTip) {
            doc.addParagraph(`💡 记忆/采分点拨：${it.memoryTip}`, {
              indentLeft: 200,
              color: '0F766E',
              sizeHalfPt: 18,
              spaceAfter: 60
            });
          }
        }
      });
    }
  }

  if (recitMode === 'cloze' && answerKeyRows.length) {
    doc.addHeading(2, `✅ 【五科挖空默写 · 参考核对答案栏】（共 ${answerKeyRows.length} 空，供老师/家长批改核对）`);
    doc.addTable({
      headers: ['编号', '所属学科 · 点位标题', '标准背诵参考答案'],
      rows: answerKeyRows,
      colWidthsPct: [10, 30, 60],
      headerFill: '0F766E'
    });
  }
}

// ==================== 1. 《全脱产个性化冲刺计划书》 ====================
export function buildProposalDocx({ profile = {}, sampleStudyTask = null, promoCopy = null } = {}) {
  const doc = new DocxDocument();
  const promo = promoCopy || PARENT_PROMO_COPY;
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const wb = profile.workloadBudget || {};
  const subjRows = wb.subjectBreakdown || [];
  const roadmap = wb.monthlyRoadmap || [];
  const strategyRows = profile.examStrategy?.bySubject || [];
  const schedRows = sampleStudyTask?.dailySchedule || [];

  // 第 1 页：卷首宣传页（家长可读版）
  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 定制冲刺交付文档',
    title: `${studentName} · 全脱产文化课百日冲刺个性化计划书`,
    metaLine: `卷首说明 ｜ 冲刺周期：${profile.startDate || '--'} 至 ${profile.endDate || '--'} ｜ 起点定档：${profile.tierLabel || `${profile.baselineTier || '300'}分档`} ｜ 选科：${profile.subjectCombo || '政史地'}`
  });

  doc.addCallout(promo.headline || '考点消灯「三步双清 · 靶向过关」艺考文化课冲刺体系', [promo.lead || ''], {
    fill: 'ECFDF5',
    borderColor: 'B45309',
    titleColor: '1B365D'
  });

  (promo.points || []).forEach((pt, idx) => {
    doc.addCallout(`${idx + 1}. ${pt.title || ''}`, [pt.body || ''], {
      fill: 'FFFFFF',
      borderColor: '1B365D',
      titleColor: '1B365D'
    });
  });

  doc.addPageBreak();

  // 第 2 页起：个性化诊断与排期总账
  doc.addHeading(1, '一、目标分数逆向拆解与高考试卷拿分策略汇总表');
  const gainDelta = Math.max(0, Math.round(Number(profile.currentTargetScore || 400) - Number(profile.baselineTotalScore || 320)));
  doc.addParagraph(
    `当前摸底总分 ${profile.baselineTotalScore || 320} 分（归入 ${profile.tierLabel || ''}） → 冲刺目标 ${profile.currentTargetScore || 400} 分（总提分缺口 +${gainDelta} 分），高考选科组合：${profile.subjectCombo || '政史地'}。严禁平均分摊，以下各科目标分与每日排课严格受高考试卷真实分值与 D1 考点目录约束：`,
    { bold: true, color: '1B365D', spaceAfter: 80 }
  );

  const stTable = wb.strategyTable || null;
  if (stTable && Array.isArray(stTable.rows) && stTable.rows.length) {
    const tot = stTable.totals || {};
    doc.addTable({
      headers: [
        '学科(满分)',
        '摸底 → 目标\n(净提分)',
        '高考试卷必拿题型与得分底线',
        '核心过关知识模块\n(D1 考点节点)',
        '战略放弃 / 低性价比题型',
        '分配学时与\n1对1课次',
        '过关验收硬指标'
      ],
      rows: [
        ...stTable.rows.map(r => [
          { text: `${r.subjectLabel}(${r.maxScore})\n[${r.strengthShortTag || ''}]`, bold: true },
          { text: `${r.baselineScore} → ${r.targetScore}分\n(+${r.gainScore}分)`, bold: true, color: '15803D' },
          r.mustScoreFormulaText || '',
          r.coreModulesSummary || `共锁定 ${r.coreNodeCount || 0} 个必过关考点`,
          r.strategicDropText || '随节奏强化',
          `${r.allocatedHours || 0}h\n(${r.offlineLessons || 0}节 / ${r.offlineHours || 0}h)`,
          r.passCriteria || ''
        ]),
        [
          { text: `六科总计(${tot.maxScoreTotal || 750})`, bold: true, color: '1B365D' },
          { text: `${tot.baselineTotal || profile.baselineTotalScore} → ${tot.targetTotal || profile.currentTargetScore}分\n(+${tot.gainTotal ?? gainDelta}分)`, bold: true, color: '1B365D' },
          { text: '严格按高考新课标Ⅰ卷分值守恒拆解', bold: true },
          { text: `累计锁定 ${tot.coreNodeTotal || 0} 个核心必过关节点`, bold: true },
          '低性价比压轴题全面战略舍弃',
          { text: `${tot.allocatedHoursTotal || wb.totalNetHours || 0}h\n(${tot.offlineLessons || wb.offlineLessonTotal || 0}节 / ${tot.offlineHours || wb.offlineHours || 0}h)`, bold: true, color: '1B365D' },
          '全周期双清核验严格守恒'
        ]
      ],
      colWidthsPct: [10, 12, 24, 15, 15, 11, 13]
    });
  } else if (subjRows.length) {
    doc.addTable({
      headers: ['学科', '满分', '当前摸底估算', '目标拆解', '净提分目标', '预设 1 对 1 课次（每节 2h）'],
      rows: subjRows.map(s => [
        { text: s.subjectLabel, bold: true },
        String(s.maxScore),
        String(s.baselineScore),
        { text: String(s.targetScore), bold: true, color: '1B365D' },
        { text: `+${s.gainScore}`, bold: true, color: '15803D' },
        `${s.offlineLessons} 节（${s.offlineHours}h）`
      ]),
      colWidthsPct: [14, 10, 18, 14, 16, 28]
    });
  }

  if (strategyRows.length) {
    doc.addHeading(1, '二、高考试卷三类题型战略清单（基于分科考点目录诊断定级）');
    doc.addParagraph('根据学员考点掌握度诊断定级（A熟练/B主攻/C按目标分流/D战略放弃），每日刷题与背诵任务严格锚定以下边界：', {
      color: '475569',
      sizeHalfPt: 19,
      spaceAfter: 80
    });

    const summarizeBucket = (items = [], fallback = '无') => {
      if (!items.length) return fallback;
      return items.slice(0, 6).map(g =>
        `• ${g.chapterTitle}(${g.count}点)${g.sampleTitles?.length ? `：${g.sampleTitles.join('、')}` : ''}`
      ).join('\n');
    };

    doc.addTable({
      headers: ['学科', '① 必得分题型（稳拿保底）', '② 重点攻克难度题型（提分主战场）', '③ 战略放弃题型（果断省时）'],
      rows: strategyRows.map(sr => [
        { text: `${sr.subjectLabel}\n(共${sr.totalNodes}点)`, bold: true },
        `保底共 ${sr.mustScoreCount || 0} 节点\n${summarizeBucket(sr.mustScoreItems, '随节奏滚动过关')}`,
        `攻坚共 ${sr.keyBreakthroughCount || 0} 节点\n${summarizeBucket(sr.keyBreakthroughItems, '已完成核心基础布局')}`,
        `放弃共 ${sr.strategicDropCount || 0} 节点\n${summarizeBucket(sr.strategicDropItems, '无放弃项（冲刺高分全覆盖）')}`
      ]),
      colWidthsPct: [12, 30, 30, 28]
    });
  }

  doc.addHeading(1, '三、全周期总盘精算表（扣除周一休整 & 每 10 天模考留白）');
  doc.addTable({
    headers: ['核心核算维度', '精算数值与规则', '核心核算维度', '精算数值与规则'],
    rows: [
      [
        { text: '冲刺起止日期', bold: true },
        `${profile.startDate || '--'} ~ ${profile.endDate || '--'}（共 ${wb.totalCalendarDays || profile.totalPlannedDays || 0} 自然日）`,
        { text: '每周一固定休整', bold: true },
        `${wb.restDaysCount || 0} 天（科学调频，不排新课与刷题）`
      ],
      [
        { text: '有效全日制学习日', bold: true },
        { text: `${wb.effectiveStudyDays || 0} 天（日净学 10.5h）`, bold: true, color: '1B365D' },
        { text: '全真阶段模考日', bold: true },
        { text: `${wb.mockDaysCount || 0} 天（每 10 有效学习日留白 1 天）`, bold: true }
      ],
      [
        { text: '预设 1 对 1 总课次', bold: true },
        { text: `${wb.offlineLessonTotal || profile.offlineLessonTotal || 0} 节（共 ${wb.offlineHours || 0} 小时）`, bold: true },
        { text: '自主高饱和学时', bold: true },
        `${wb.selfStudyHours || 0} 小时（日均饱和度 ${wb.avgSaturationPct || 92.5}%）`
      ],
      [
        { text: '全周期硬性总刷题', bold: true },
        { text: `${wb.totalQuestionsPlanned || 0} 题（按三类清单精抽）`, bold: true, color: '0F766E' },
        { text: '全周期硬性总背诵', bold: true },
        { text: `${wb.totalRecitationPlanned || 0} 项次（五科双轨背诵+次日核验）`, bold: true, color: '0F766E' }
      ]
    ],
    colWidthsPct: [20, 30, 20, 30]
  });

  if (schedRows.length) {
    doc.addHeading(1, '四、每日 08:30 – 21:30 精确到分钟作息与时间分配基准表');
    doc.addTable({
      headers: ['精确起止时间', '典型每日执行安排与高饱和分配', '时长'],
      rows: schedRows.map(r => [
        { text: r.time || '', bold: true },
        `${r.title || ''}${r.detail ? ` — ${r.detail}` : ''}`,
        `${r.minutes || 0} 分钟`
      ]),
      colWidthsPct: [22, 66, 12]
    });
  }

  if (roadmap.length) {
    doc.addHeading(1, '五、分月 / 分阶段攻坚目标与预计提分路径');
    doc.addTable({
      headers: ['阶段月份', '有效学习 / 模考 / 休整', '1对1课次', '配套题量', '核心攻坚主线', '月末预期达成'],
      rows: roadmap.map(m => [
        { text: m.month || '', bold: true },
        `学${m.studyDays}天 / 测${m.mockDays}天 / 休${m.restDays}天`,
        `${m.lessons} 节`,
        `${m.questions} 题`,
        m.focusLabel || '',
        { text: `${m.expectedScore} 分`, bold: true, color: '1B365D' }
      ]),
      colWidthsPct: [14, 22, 11, 11, 28, 14]
    });
  }

  doc.addHeading(2, '六、规划方 · 家长 · 学员三方确认栏');
  doc.addSignatureRow([
    { title: '考点消灯系统规划方确认', line: '老师签字：________________' },
    { title: '家长知情与监督确认', line: '家长签字：____________________' },
    { title: '学员百日冲刺承诺', line: '学员签字 / 日期：____________' }
  ]);

  const dateTag = todayShanghaiDate();
  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(studentName, '学员')}_全脱产个性化冲刺计划书.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'proposal',
    profileName: studentName
  };
}

// ==================== 2. 《今日双清过关任务包》（支持勾选分卷 & 挖空默写） ====================
export function buildTaskPacketDocx({ profile = {}, packet = {}, options = {} } = {}) {
  const doc = new DocxDocument();
  const task = packet.task || {};
  const targets = packet.targets || {};
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const dayIndex = Number(task.dayIndex || 1);
  const taskDate = task.taskDate || todayShanghaiDate();

  const includePractice = options.includePractice !== false;
  const includeConsolidation = options.includeConsolidation !== false;
  const includeRecitation = options.includeRecitation !== false;
  const includeLecture = options.includeLecture !== false;
  const recitMode = options.recitMode === 'cloze' ? 'cloze' : 'full';

  const practiceQs = Array.isArray(packet.practiceQuestions) ? packet.practiceQuestions : [];
  const consolQs = Array.isArray(packet.consolidationQuestions) ? packet.consolidationQuestions : [];
  const recitItems = Array.isArray(packet.recitationItems) ? packet.recitationItems : [];
  const lectureGroups = Array.isArray(packet.lectureHandout) ? packet.lectureHandout : [];

  const volumeBuilders = [];

  if (includePractice) {
    volumeBuilders.push(() => {
      doc.addCoverBanner({
        kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 每日双清闭环 · 第一卷',
        title: `${studentName} · Day ${dayIndex}（${taskDate}）自主刷题任务卷`,
        metaLine: `目标饱和度：${task.saturationPct || 92.5}% ｜ 自主刷题 ${practiceQs.length} 题 ｜ 建议限时完成并对照批改`
      });
      if (!practiceQs.length) {
        doc.addCallout('提示', ['今日暂无自主刷题任务（可能为全天休整/模考或全天排满面授）。']);
      } else {
        practiceQs.forEach((q, idx) => {
          appendQuestionBlock(doc, q, idx + 1, {
            showAnswer: false,
            showDeepStudy: false,
            showHandwritingSpace: true
          });
        });
      }
    });
  }

  if (includeConsolidation && consolQs.length) {
    volumeBuilders.push(() => {
      doc.addCoverBanner({
        kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 每日双清闭环 · 第二卷',
        title: `${studentName} · Day ${dayIndex}（${taskDate}）晚间二次巩固与红灯靶向消灯卷`,
        metaLine: `同考点变式强化共 ${consolQs.length} 题 ｜ 要求 100% 全对完成“二次消灯”闭环`
      });
      consolQs.forEach((q, idx) => {
        appendQuestionBlock(doc, q, idx + 1, {
          showAnswer: false,
          showDeepStudy: false,
          showHandwritingSpace: true,
          isConsolidation: true
        });
      });
    });
  }

  if (includeRecitation) {
    volumeBuilders.push(() => {
      doc.addCoverBanner({
        kicker: `考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 每日双清闭环 · 第三卷（${recitMode === 'cloze' ? '挖空闭卷默写版' : '系统原文全文版'}）`,
        title: `${studentName} · Day ${dayIndex}（${taskDate}）五科分栏系统必背${recitMode === 'cloze' ? '默写检测卷' : '清单全文'}`,
        metaLine: `早间 45m（英语词群 + 语文古诗文/成语）＋ 晚间 45m（历史时间轴 + 政治术语 + 地理模板 + 红灯划词）｜ 共 ${recitItems.length} 项`
      });
      appendFiveSubjectRecitation(doc, recitItems, {
        recitMode,
        periodHint: recitMode === 'cloze'
          ? '闭卷检测要求：请先独立填写括号横线，写完后对照卷末【参考核对答案栏】逐空红笔订正；未过关项将自动滚入次日红灯复背队列。'
          : '高密度成组块背诵要求：严禁打乱五科顺序，按“早间英语/语文 -> 晚间政史地/红灯项”分段落实，次日早读逐条抽查核验。'
      });
    });
  }

  if (includeLecture && lectureGroups.length) {
    volumeBuilders.push(() => {
      doc.addCoverBanner({
        kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 每日双清闭环 · 第四卷（老师课堂专用）',
        title: `${studentName} · Day ${dayIndex}（${taskDate}）1 对 1 面授讲解专用讲义`,
        metaLine: `包含昨日卡壳错题复盘、今日核心母题精讲与全维度深度解析 · 老师批注版`
      });
      lectureGroups.forEach((grp, gIdx) => {
        doc.addHeading(2, `面授场次 ${gIdx + 1}：${grp.time || '面授课堂'} · ${grp.subjectLabel || '专题精讲'}（共 ${(grp.questions || []).length} 题）`);
        if (grp.teacherNote) {
          doc.addCallout('📌 老师课前备课重点 / 课堂突破目标', [grp.teacherNote], {
            fill: 'EFF6FF',
            borderColor: '1D4ED8',
            titleColor: '1E40AF'
          });
        }
        if (!(grp.questions || []).length) {
          doc.addParagraph('本节暂无预装例题，请老师按学员现场卡点即时展开讲解。', { color: '64748B', spaceAfter: 80 });
        } else {
          (grp.questions || []).forEach((q, qIdx) => {
            appendQuestionBlock(doc, q, qIdx + 1, {
              showAnswer: true,
              showDeepStudy: true,
              showHandwritingSpace: false
            });
          });
        }
      });
    });
  }

  if (!volumeBuilders.length) {
    doc.addCoverBanner({
      kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 每日双清闭环',
      title: `${studentName} · Day ${dayIndex}（${taskDate}）任务包`,
      metaLine: `题量目标 ${targets.practiceTargetCount || 0} 题`
    });
    doc.addCallout('提示', ['所选打印分卷当前为空，请在任务包界面勾选至少一个有效分卷。']);
  } else {
    volumeBuilders.forEach((fn, idx) => {
      if (idx > 0) doc.addPageBreak();
      fn();
    });
  }

  const isRecitOnly = includeRecitation && !includePractice && !includeConsolidation && !includeLecture;
  const suffix = isRecitOnly
    ? (recitMode === 'cloze' ? '五科必背挖空默写卷' : '五科必背系统清单')
    : '今日双清过关任务包';
  const fileName = sanitizeDocxFileName(`${taskDate}_${cleanFileSegment(studentName, '学员')}_Day${dayIndex}_${suffix}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: isRecitOnly ? 'recitation_sheet' : 'task_packet',
    profileName: studentName
  };
}

// ==================== 3. 《单时段精准任务单》 ====================
export function buildSlotTaskDocx({ profile = {}, packet = {}, slotId = '', options = {} } = {}) {
  const doc = new DocxDocument();
  const task = packet.task || {};
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const dayIndex = Number(task.dayIndex || 1);
  const taskDate = task.taskDate || todayShanghaiDate();
  const schedRows = Array.isArray(task.dailySchedule) ? task.dailySchedule : [];
  const slotRow = schedRows.find(r => r && r.slotId === slotId) || {};
  const slice = (packet.slotSlices && packet.slotSlices[slotId]) || null;

  const category = slice?.category || slotRow.category || 'practice';
  const timeRange = slice?.time || slotRow.time || '当日时段';
  const slotTitle = slice?.title || slotRow.title || '自主任务时段';
  const recitMode = options.recitMode === 'cloze' ? 'cloze' : 'full';

  doc.addCoverBanner({
    kicker: `考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 单时段精准任务单（${timeRange}）`,
    title: `${studentName} · Day ${dayIndex}（${taskDate}）${slotTitle}`,
    metaLine: `精准切片导出 ｜ 仅包含本时段对应学习材料，打印即学`
  });

  if (slotRow.detail) {
    doc.addCallout('本时段执行重点', [slotRow.detail], {
      fill: 'EFF6FF',
      borderColor: '1B365D',
      titleColor: '1B365D'
    });
  }

  if (category === 'practice') {
    const all = Array.isArray(packet.practiceQuestions) ? packet.practiceQuestions : [];
    const list = slice ? all.slice(slice.start, slice.end) : all;
    if (!list.length) {
      doc.addCallout('提示', ['本自主刷题时段暂未分配题目。']);
    } else {
      list.forEach((q, idx) => {
        appendQuestionBlock(doc, q, (slice?.start || 0) + idx + 1, {
          showAnswer: false,
          showDeepStudy: false,
          showHandwritingSpace: true
        });
      });
    }
  } else if (category === 'reclear') {
    const all = Array.isArray(packet.consolidationQuestions) ? packet.consolidationQuestions : [];
    const list = slice ? all.slice(slice.start, slice.end) : all;
    if (!list.length) {
      doc.addCallout('提示', ['本时段暂无红灯二次巩固变式题（若当日无红灯可自主巩固错题本）。']);
    } else {
      list.forEach((q, idx) => {
        appendQuestionBlock(doc, q, idx + 1, {
          showAnswer: false,
          showDeepStudy: false,
          showHandwritingSpace: true,
          isConsolidation: true
        });
      });
    }
  } else if (category === 'recitation') {
    const all = Array.isArray(packet.recitationItems) ? packet.recitationItems : [];
    let list = [];
    const scopeStr = String(slice?.recitScope || '');
    if (scopeStr.startsWith('morning')) {
      list = all.filter(it => ['en', 'cn'].includes(it.sectionKey || it.subjectKey) && !it.isEveningReview);
    } else if (scopeStr.startsWith('evening')) {
      list = all.filter(it => !['en', 'cn'].includes(it.sectionKey || it.subjectKey) || it.isEveningReview);
    } else {
      list = slice ? all.slice(slice.start, slice.end) : all;
    }
    if (!list.length && all.length) list = slice ? all.slice(slice.start, slice.end) : all;

    appendFiveSubjectRecitation(doc, list, {
      recitMode,
      periodHint: `本背诵时段范围：${timeRange} ｜ 共 ${list.length} 项（${recitMode === 'cloze' ? '闭卷挖空默写卷' : '完整背诵全文'}）`
    });
  } else if (category === 'offline') {
    const groups = Array.isArray(packet.lectureHandout) ? packet.lectureHandout : [];
    const grp = groups.find(g => g.slotId === slotId)
      || (Number.isInteger(slice?.offlineIndex) ? groups[slice.offlineIndex] : null)
      || groups[0];
    if (!grp) {
      doc.addCallout('提示', ['本节 1 对 1 面授暂未关联讲义题目。']);
    } else {
      doc.addHeading(2, `${grp.subjectLabel || '专题'} 1 对 1 面授讲解讲义（共 ${(grp.questions || []).length} 题）`);
      if (grp.teacherNote) {
        doc.addCallout('📌 老师备课重点', [grp.teacherNote], { fill: 'FFFBEB', borderColor: 'B45309', titleColor: '92400E' });
      }
      (grp.questions || []).forEach((q, idx) => {
        appendQuestionBlock(doc, q, idx + 1, {
          showAnswer: true,
          showDeepStudy: true,
          showHandwritingSpace: false
        });
      });
    }
  }

  const cleanTime = cleanFileSegment(String(timeRange).replace(/:/g, '').replace(/\s+/g, ''), '时段');
  const cleanTitle = cleanFileSegment(slotTitle, '任务单');
  const fileName = sanitizeDocxFileName(`${taskDate}_${cleanFileSegment(studentName, '学员')}_Day${dayIndex}_${cleanTime}_${cleanTitle}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'slot_task',
    profileName: studentName
  };
}

// ==================== 4A. 《阶段性全真模考试卷》 ====================
export function buildMockExamDocx({ profile = {}, mockExam = {} } = {}) {
  const doc = new DocxDocument();
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const examTitle = String(mockExam.examTitle || '阶段性全真模拟试卷').trim();
  const examDate = String(mockExam.scheduledDate || todayShanghaiDate()).trim();
  const snap = mockExam.completedNodesSnapshot || {};
  const qs = Array.isArray(mockExam.questions) ? mockExam.questions : [];

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 进度匹配全真阶段模考',
    title: `${examTitle}`,
    metaLine: `学员：${studentName} ｜ 考期：${examDate} ｜ 满分：${mockExam.maxTotalScore || 750} 分 ｜ 命题范围：截至昨日已学考点（共 ${snap.completedCount || 0} 个节点）`
  });

  doc.addTable({
    headers: ['考生姓名', '考期日期', '卷面满分', '实得总分', '阅卷老师确认'],
    rows: [[studentName, examDate, `${mockExam.maxTotalScore || 750} 分`, '__________ 分', '______________']],
    colWidthsPct: [18, 20, 18, 22, 22]
  });

  if (!qs.length) {
    doc.addCallout('考卷提示', ['当前阶段模考为外部试卷实战记录模式或暂未生成电子试题列表。']);
  } else {
    qs.forEach((q, idx) => {
      appendQuestionBlock(doc, q, idx + 1, {
        showAnswer: false,
        showDeepStudy: false,
        showHandwritingSpace: true
      });
    });
  }

  const fileName = sanitizeDocxFileName(`${examDate}_${cleanFileSegment(studentName, '学员')}_${cleanFileSegment(examTitle, '阶段模考')}_全真试卷.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'mock_exam',
    profileName: studentName
  };
}

// ==================== 4B. 《阶段测试与高考分数预测诊断报告》 ====================
export function buildMockReportDocx({ profile = {}, mockExam = {} } = {}) {
  const doc = new DocxDocument();
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const examTitle = String(mockExam.examTitle || '阶段测试诊断报告').trim();
  const examDate = String(mockExam.scheduledDate || todayShanghaiDate()).trim();
  const rep = mockExam.diagnosticReport || {};
  const subjectScores = Array.isArray(rep.subjectScores)
    ? rep.subjectScores
    : (Array.isArray(mockExam.subjectScores) ? mockExam.subjectScores : []);
  const snap = mockExam.completedNodesSnapshot || {};

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 阶段全真模考诊断与高考预期分数报告',
    title: `${studentName} · ${examTitle} 诊断报告`,
    metaLine: `考试日期：${examDate} ｜ 卷面总分：${mockExam.totalScore || 0} / ${mockExam.maxTotalScore || 750} 分 ｜ 高考预测区间：${mockExam.predictedScoreLow ?? '--'} ~ ${mockExam.predictedScoreHigh ?? '--'} 分`
  });

  doc.addCallout('📊 本期模考核心诊断结论与高考分数预测', [
    rep.conclusion || `本次《${examTitle}》总得分 ${mockExam.totalScore || 0}/${mockExam.maxTotalScore || 750} 分，结合已学考点掌握进度（${snap.completedCount || 0}/${snap.totalPlannedNodes || 0} 节点），预估当前水平对应高考区间为 ${mockExam.predictedScoreLow ?? '--'} ~ ${mockExam.predictedScoreHigh ?? '--'} 分。`
  ], {
    fill: 'ECFDF5',
    borderColor: '0F766E',
    titleColor: '1B365D'
  });

  if (subjectScores.length) {
    doc.addHeading(1, '一、各学科得分表现与红灯预警台账');
    doc.addTable({
      headers: ['学科', '实得分数', '卷面满分', '得分率', '阶段亮灯诊断'],
      rows: subjectScores.map(ss => [
        { text: ss.subjectLabel || ss.subjectKey || '', bold: true },
        String(ss.obtained ?? 0),
        String(ss.max ?? 100),
        `${ss.ratePct ?? 0}%`,
        ss.isRedZone
          ? { text: '🚨 红灯预警（需1对1靶向补弱）', bold: true, color: 'B91C1C' }
          : { text: '🟢 达标良好', bold: true, color: '15803D' }
      ]),
      colWidthsPct: [16, 16, 16, 16, 36]
    });
  }

  const weakNodes = Array.isArray(rep.weakNodes) ? rep.weakNodes : [];
  if (weakNodes.length) {
    doc.addHeading(1, '二、本期暴露失分高频考点（纳入下一阶段红灯攻坚）');
    doc.addTable({
      headers: ['学科', '薄弱考点名称', '建议处置动作'],
      rows: weakNodes.map(w => [
        SUBJECT_LABELS[w.subjectKey] || w.subjectLabel || w.subjectKey || '',
        w.title || w.nodeTitle || '',
        '安排 1 对 1 专项突破 + 派发同考点变式巩固题'
      ]),
      colWidthsPct: [16, 44, 40]
    });
  }

  const remainingSample = Array.isArray(rep.remainingNodesSample) ? rep.remainingNodesSample : [];
  if (remainingSample.length) {
    doc.addHeading(1, '三、待推进剩余考点与提分增长空间');
    doc.addParagraph(`当前尚有以下核心待学知识点等待覆盖（按当前节奏推进仍有显著提分空间）：`, { spaceAfter: 40 });
    remainingSample.forEach((r, idx) => {
      doc.addParagraph(`${idx + 1}. [${SUBJECT_LABELS[r.subjectKey] || r.subjectKey || ''}] ${r.title || ''}`, {
        indentLeft: 200,
        sizeHalfPt: 19,
        spaceAfter: 30
      });
    });
  }

  doc.addHeading(2, '四、老师与家长确认签字');
  doc.addSignatureRow([
    { title: '老师阶段复盘意见', line: '老师签字：________________' },
    { title: '家长知悉签字', line: '家长签字：________________' }
  ]);

  const fileName = sanitizeDocxFileName(`${examDate}_${cleanFileSegment(studentName, '学员')}_${cleanFileSegment(examTitle, '阶段模考')}_诊断与高考分数预测报告.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'mock_report',
    profileName: studentName
  };
}

// ==================== 5. 通用结构化文档导出（规划报告 / 智能组卷 / 学习笔记） ====================
export function buildGenericDocx({
  title = '考点消灯 · 专属学习资料',
  kicker = '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）',
  metaLine = '',
  profileName = '艺考学员',
  fileType = 'generic_doc',
  sections = []
} = {}) {
  const doc = new DocxDocument();
  const cleanName = String(profileName || '艺考学员').trim();

  doc.addCoverBanner({
    kicker,
    title,
    metaLine: metaLine || `学员：${cleanName} ｜ 导出日期：${todayShanghaiDate()}`
  });

  (Array.isArray(sections) ? sections : []).forEach(sec => {
    if (!sec) return;
    if (sec.pageBreakBefore) doc.addPageBreak();
    if (sec.heading) doc.addHeading(sec.level === 2 ? 2 : 1, sec.heading);
    if (sec.calloutTitle || (Array.isArray(sec.calloutLines) && sec.calloutLines.length)) {
      doc.addCallout(sec.calloutTitle || '', sec.calloutLines || [], {
        fill: sec.calloutFill || 'F8FAFC',
        borderColor: sec.calloutBorder || '1B365D',
        titleColor: '1B365D'
      });
    }
    if (Array.isArray(sec.paragraphs)) {
      sec.paragraphs.forEach(p => {
        if (typeof p === 'string' && p.trim()) {
          doc.addParagraph(p.trim(), { sizeHalfPt: 20, spaceAfter: 60, line: 310 });
        } else if (p && typeof p === 'object' && String(p.text || '').trim()) {
          doc.addParagraph(String(p.text).trim(), {
            bold: Boolean(p.bold),
            color: p.color || '1E293B',
            sizeHalfPt: p.sizeHalfPt || 20,
            indentLeft: p.indentLeft || 0,
            spaceAfter: p.spaceAfter ?? 60,
            line: 310
          });
        }
      });
    }
    if (sec.table && Array.isArray(sec.table.rows) && sec.table.rows.length) {
      doc.addTable({
        headers: sec.table.headers || [],
        rows: sec.table.rows,
        colWidthsPct: sec.table.colWidthsPct || []
      });
    }
    if (Array.isArray(sec.questions) && sec.questions.length) {
      sec.questions.forEach((q, idx) => {
        appendQuestionBlock(doc, q, idx + 1, {
          showAnswer: Boolean(sec.showAnswers),
          showDeepStudy: Boolean(sec.showDeepStudy),
          showHandwritingSpace: sec.showHandwritingSpace !== false
        });
      });
    }
  });

  const dateTag = todayShanghaiDate();
  const typeTagMap = {
    study_report: '升学规划诊断报告',
    exam_paper: '定制过关试卷',
    study_notes: '个人学习笔记与复习讲义'
  };
  const docLabel = cleanFileSegment(title, typeTagMap[fileType] || '学习文档');
  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(cleanName, '学员')}_${docLabel}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType,
    profileName: cleanName
  };
}

// ==================== 6. 《重点攻克靶向讲义与过关习题》（学生空白版 / 老师全维解析版） ====================
export function buildTargetedHandoutDocx({
  profile = {},
  handout = {},
  edition = 'student'
} = {}) {
  const doc = new DocxDocument();
  const isTeacher = edition === 'teacher';
  const scene = handout.scene || '';
  const isSceneHandout = Boolean(scene);
  const studentName = String(profile.displayName || handout.displayName || '艺考冲刺学员').trim();
  const units = Array.isArray(handout.nodes) ? handout.nodes : [];
  const docTitle = String(handout.title || `靶向消灯面授讲义与过关练习（共 ${units.length} 个考点）`).trim();

  doc.addCoverBanner({
    kicker: `考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · ${handout.catalogStudy ? '教材定位与学习自检' : isSceneHandout ? '零基础推导与九维解析' : isTeacher ? '老师全维解析版' : '学生空白讲义版'}`,
    title: `${studentName} · ${docTitle}`,
    metaLine: `${handout.catalogStudy ? '含考点学习单与复述记录' : isTeacher ? '包含零基础推导、深度解析与消灯验收核对表' : '含零基础概念卡、答题留白与闭卷挖空默写栏'} ｜ 共 ${units.length} 个靶向考点 ｜ ${handout.generatedAt || todayShanghaiDate()}`
  });

  if (units.length) {
    doc.addTable({
      headers: ['序', '所属学科', '靶向考点（章节 · 节点）', '当前状态与策略', '计划时段'],
      rows: units.map((u, idx) => [
        String(idx + 1),
        u.subjectLabel || SUBJECT_LABELS[u.subjectKey] || '',
        `${u.chapterTitle ? `${u.chapterTitle} · ` : ''}${u.nodeTitle || ''}`,
        `${u.lightIcon || '🔴'} ${u.strategyTag || '重点攻克'}`,
        u.plannedSlotLabel || handout.contextLabel || '靶向专攻'
      ]),
      colWidthsPct: [7, 13, 38, 20, 22]
    });
  }

  units.forEach((u, uIdx) => {
    if (uIdx > 0) doc.addPageBreak();
    doc.addHeading(1, `考点 ${uIdx + 1}：[${u.subjectLabel || ''}] ${u.chapterTitle ? `${u.chapterTitle} · ` : ''}${u.nodeTitle || ''}`);
    doc.addParagraph(
      `状态定级：${u.lightIcon || '🔴'} ${u.strategyTag || '重点攻克'}${u.plannedSlotLabel ? ` ｜ 排期定位：${u.plannedSlotLabel}` : ''}`,
      { bold: true, color: '1B365D', sizeHalfPt: 19, spaceAfter: 60 }
    );

    // 1. 【零基础前置概念卡】
    const cardBlocks = Array.isArray(u.conceptCard?.blocks) ? u.conceptCard.blocks : [];
    const cardLines = [];
    cardBlocks.forEach(b => {
      if (b.label) cardLines.push(`◆ ${b.label}`);
      (b.lines || []).forEach(ln => {
        if (String(ln || '').trim()) cardLines.push(`  • ${String(ln).trim()}`);
      });
    });
    doc.addCallout(
      u.conceptCard?.title || `一、【零基础前置概念卡】${u.nodeTitle || ''}`,
      cardLines.length ? cardLines : ['先明晰前置定理、教材定位与核心破题条件，再动手演练下方母题。'],
      { fill: 'EFF6FF', borderColor: '1B365D', titleColor: '1B365D' }
    );

    // 2. 【老师当堂精讲母题（每考点 2 题）】
    const motherHeading = scene === 'online_member' ? '九维母题精讲' : '老师当堂精讲母题';
    const examples = Array.isArray(u.lectureExamples) ? u.lectureExamples : [];
    if (examples.length || !u.catalogStudy) doc.addHeading(2, `二、【${motherHeading}】（${examples.length} 题）`);
    if (!examples.length && u.catalogStudy) {
      doc.addHeading(2, '二、阅读与复述自检');
      doc.addAnswerSpace(4, '写下核心概念、适用条件和复述时遗漏的要点');
    } else if (!examples.length) {
      doc.addParagraph('暂无匹配母题，请结合本考点前置概念卡进行基础演练。', { color: '64748B' });
    } else {
      examples.forEach((q, qIdx) => {
        appendQuestionBlock(doc, q, qIdx + 1, {
          showAnswer: isTeacher || isSceneHandout,
          showDeepStudy: isTeacher || isSceneHandout,
          showHandwritingSpace: !isTeacher && !isSceneHandout,
          isConsolidation: false
        });
      });
    }

    // 3. 【同型变式过关练习（每考点 3~4 题）】
    const drills = Array.isArray(u.variantDrills) ? u.variantDrills : [];
    if (drills.length || !u.catalogStudy) doc.addHeading(2, `三、【同型变式过关练习】（${drills.length} 题）`);
    if (!drills.length) {
      if (!u.catalogStudy) doc.addParagraph('同考点变式题待补充。', { color: '64748B' });
    } else {
      drills.forEach((q, dIdx) => {
        const showAnalysis = isTeacher || (isSceneHandout && q.deepStudy?.kind === 'math_9dim') || q.mathStudy?.subject === 'junior_math';
        appendQuestionBlock(doc, q, dIdx + 1, {
          showAnswer: showAnalysis,
          showDeepStudy: showAnalysis,
          showHandwritingSpace: !isTeacher,
          isConsolidation: true
        });
      });
    }

    // 4. 【双轨背诵与挖空默写条（每考点 3~5 条）】
    const recits = Array.isArray(u.recitationItems) ? u.recitationItems : [];
    if (recits.length || (!u.catalogStudy && !u.nodeId?.startsWith('junior_math_pep_'))) {
      doc.addHeading(2, `四、【双轨背诵与挖空默写验收条】（${recits.length} 条${isTeacher ? ' · 含参考核对答案' : ' · 闭卷默写栏'}）`);
    }
    if (recits.length) {
      doc.addTable({
        headers: isTeacher
          ? ['序', '记忆条目与完整背诵原文', '挖空参考核对答案']
          : ['序', '闭卷挖空默写栏（请填写横线处核心词句）', '次日抽背核验'],
        rows: recits.map((r, rIdx) => {
          if (isTeacher) {
            const ansSummary = Array.isArray(r.clozeAnswers) && r.clozeAnswers.length
              ? r.clozeAnswers.map(a => `(${a.no})${a.answer}`).join('；')
              : (r.contentText || '');
            return [
              String(rIdx + 1),
              `【${r.title || r.category || '核心条目'}】\n${r.contentText || ''}`,
              ansSummary
            ];
          }
          const rawCloze = (!r.clozeText || hasBrokenLatexOrOddDollar(r.clozeText))
            ? buildClozeForRecitationItem({ ...r, blockType: r.subjectKey === 'math' ? 'math_formula_card' : r.blockType }).clozeText
            : r.clozeText;
          return [
            String(rIdx + 1),
            `【${r.title || r.category || '核心条目'}】\n${sanitizeBrokenLatexText(rawCloze || r.contentText || '', { mode: 'cloze' })}`,
            '[  ] 已过关'
          ];
        }),
        colWidthsPct: isTeacher ? [7, 56, 37] : [7, 73, 20],
        headerFill: isTeacher ? '0F766E' : '1B365D'
      });
    }
  });

  if (isTeacher && units.length) {
    doc.addHeading(1, '五、【消灯过关验收核对表】（变式全对 + 次日抽背通过 = 立即点亮 🟢绿灯）');
    doc.addTable({
      headers: ['考点名称', '所属学科', '同型变式全对', '次日抽背过关', '验收结论（点亮绿灯）', '老师签字'],
      rows: units.map(u => [
        `${u.chapterTitle ? `${u.chapterTitle} · ` : ''}${u.nodeTitle || ''}`,
        u.subjectLabel || '',
        '[  ] 全对过关',
        '[  ] 抽背过关',
        '[  ] 🟢 确认消灯（转巩固保分）',
        '________'
      ]),
      colWidthsPct: [28, 11, 15, 15, 19, 12],
      headerFill: '15803D'
    });
  }

  const dateTag = todayShanghaiDate();
  const verTag = isTeacher ? '老师解析版' : '学生空白版';
  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(studentName, '学员')}_靶向消灯讲义与过关卷_${verTag}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: isTeacher ? 'targeted_handout_teacher' : 'targeted_handout_student',
    profileName: studentName
  };
}

// ==================== 7. 《消灯进步档案报告》（四大板块正式 A4 .docx） ====================
export function buildLightProgressReportDocx({
  profile = {},
  lightSummary = {},
  clearedNodes = [],
  upcomingNodes = [],
  droppedSummary = []
} = {}) {
  const doc = new DocxDocument();
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const dateTag = todayShanghaiDate();
  const tot = lightSummary.totals || {};
  const subjs = Array.isArray(lightSummary.subjects) ? lightSummary.subjects : [];

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 消灯进步档案',
    title: `${studentName} · 全科考点消灯进步档案报告`,
    metaLine: `摸底 ${lightSummary.baselineScore || profile.baselineTotalScore || 320}分 → 当前预期 ${lightSummary.currentExpectedScore || 320}分（+${lightSummary.scoreGain || 0}分） ｜ 冲刺目标 ${lightSummary.targetScore || profile.currentTargetScore || 400}分 ｜ 导出日期：${dateTag}`
  });

  // 一、整体消灯战报对比
  doc.addHeading(1, '一、整体消灯战报对比与实时分数跃迁');
  doc.addCallout('📊 核心进步指标总览', [
    `起步诊断：全科共 ${tot.totalNodes || 0} 个考点，起步待攻红灯 ${tot.initialRedCount || 0} 处 + 待抢黄灯 ${tot.initialYellowCount || 0} 处（合计 ${tot.initialActiveCount || 0} 处）。`,
    `当前进展：累计已消灭红/黄灯 ${tot.clearedFromActiveCount || 0} 处（消灯达成率 ${lightSummary.clearPct || 0}%），当前剩余待攻红灯 ${tot.redCount || 0} 处、待抢黄灯 ${tot.yellowCount || 0} 处、已消/保分绿灯 ${tot.greenCount || 0} 处、战略放弃灰灯 ${tot.grayCount || 0} 处。`,
    `分数跃迁折算：摸底基准 ${lightSummary.baselineScore || 320} 分 ➔ 当前实时预期总分 ${lightSummary.currentExpectedScore || 320} 分（已稳步提升 +${lightSummary.scoreGain || 0} 分，冲刺目标 ${lightSummary.targetScore || 400} 分）。`
  ], { fill: 'ECFDF5', borderColor: '15803D', titleColor: '166534' });

  if (subjs.length) {
    doc.addTable({
      headers: ['学科', '总考点数', '🟢 已消/保分绿灯', '🟡 待抢黄灯', '🔴 待攻红灯', '⚪ 战略放弃', '消灯进度'],
      rows: subjs.map(s => [
        { text: s.subjectLabel || s.subjectKey, bold: true },
        String(s.totalNodes || 0),
        { text: String(s.greenCount || 0), bold: true, color: '15803D' },
        { text: String(s.yellowCount || 0), color: 'B45309' },
        { text: String(s.redCount || 0), bold: true, color: 'B91C1C' },
        String(s.grayCount || 0),
        `${s.clearPct || 0}%`
      ]),
      colWidthsPct: [14, 12, 18, 14, 14, 14, 14]
    });
  }

  // 二、已攻克绿灯考点成果清单
  doc.addHeading(1, `二、已攻克绿灯考点成果清单（共 ${clearedNodes.length} 项实测消灯记录）`);
  if (!clearedNodes.length) {
    doc.addParagraph('尚在起步推进初期，完成每日任务与讲义二次消灯验收后，已消灭的绿灯成果将按学科自动归档于此。', { color: '64748B', spaceAfter: 80 });
  } else {
    doc.addTable({
      headers: ['序', '所属学科', '章节 · 已消灯考点名称', '处理策略', '实际消灯时间'],
      rows: clearedNodes.map((n, idx) => [
        String(idx + 1),
        n.subjectLabel || '',
        `${n.chapterTitle ? `${n.chapterTitle} · ` : ''}${n.nodeTitle || ''}`,
        '🟢 巩固保分',
        n.plannedSlotLabel || `已于 ${formatMmDdFallback(n.clearedAt)} 消灯过关`
      ]),
      colWidthsPct: [8, 13, 45, 16, 18],
      headerFill: '15803D'
    });
  }

  // 三、未来 7 天重点攻克任务预告
  doc.addHeading(1, `三、未来 7 天重点攻克与强化抢分任务预告（共 ${upcomingNodes.length} 项）`);
  if (!upcomingNodes.length) {
    doc.addParagraph('未来 7 天内暂无待排红/黄灯节点（可能当前处于休整期或全部近期核心点已提前消灯）。', { color: '64748B', spaceAfter: 80 });
  } else {
    doc.addTable({
      headers: ['计划日期 · 时段', '学科', '状态与策略', '章节 · 考点名称'],
      rows: upcomingNodes.map(n => [
        n.plannedSlotLabel || n.plannedDate || '近期排课',
        n.subjectLabel || '',
        `${n.lightIcon || '🔴'} ${n.strategyTag || '重点攻克'}`,
        `${n.chapterTitle ? `${n.chapterTitle} · ` : ''}${n.nodeTitle || ''}`
      ]),
      colWidthsPct: [24, 12, 20, 44],
      headerFill: 'B45309'
    });
  }

  // 四、战略放弃考点说明
  doc.addHeading(1, '四、战略放弃考点说明（有限时间高性价比取舍）');
  doc.addCallout('为什么果断设置“⚪ 战略放弃（D级）”？', [
    `艺考生文化课冲刺重在单位时间的有效得分率。结合当前冲刺目标（${lightSummary.targetScore || 400} 分），系统已主动将超出当前目标分档的高难度压轴偏难怪（共 ${tot.grayCount || 0} 个节点）标灰锁定为【战略放弃】，不占每日宝贵刷题与面授时间，确保把精力全部砸在必得分与中档提分主战场！`
  ], { fill: 'F8FAFC', borderColor: '64748B', titleColor: '334155' });

  if (droppedSummary.length) {
    doc.addTable({
      headers: ['学科', '战略放弃章节', '放弃节点数', '典型偏难怪舍弃示例'],
      rows: droppedSummary.map(d => [
        d.subjectLabel || '',
        d.chapterTitle || '',
        `${d.count} 点`,
        (d.sampleTitles || []).join('、') || '--'
      ]),
      colWidthsPct: [14, 30, 14, 42],
      headerFill: '475569'
    });
  }

  doc.addHeading(2, '五、消灯档案三方核阅签字栏');
  doc.addSignatureRow([
    { title: '老师复盘签字', line: '老师签字：________________' },
    { title: '家长知悉签字', line: '家长签字：________________' },
    { title: '学员冲刺确认', line: '学员签字：________________' }
  ]);

  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(studentName, '学员')}_全科消灯进步档案报告.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'light_progress_report',
    profileName: studentName
  };
}

// ==================== 8. 《全科分类考点明细清单》（支持红/黄/绿/灰/全部 & 分科导出 .docx） ====================
export function buildLightCategoryListDocx({
  profile = {},
  lightSummary = {},
  filter = 'all',
  subjectKey = '',
  search = '',
  nodes = [],
  totalFiltered = 0,
  truncated = false
} = {}) {
  const doc = new DocxDocument();
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const dateTag = todayShanghaiDate();
  const catMetaMap = {
    green: { label: '巩固保分（绿灯）', icon: '🟢', fill: '15803D', countKey: 'greenCount' },
    yellow: { label: '强化抢分（黄灯）', icon: '🟡', fill: 'B45309', countKey: 'yellowCount' },
    red: { label: '重点攻克（红灯）', icon: '🔴', fill: 'B91C1C', countKey: 'redCount' },
    gray: { label: '战略放弃（灰灯）', icon: '⚪', fill: '475569', countKey: 'grayCount' },
    all: { label: '全科全部考点', icon: '📋', fill: '1E3A8A', countKey: 'totalNodes' }
  };
  const catMeta = catMetaMap[filter] || catMetaMap.all;
  const scopeLabel = (subjectKey && SUBJECT_LABELS[subjectKey]) ? `${SUBJECT_LABELS[subjectKey]}单科` : '全科六科';
  const subjs = Array.isArray(lightSummary.subjects) ? lightSummary.subjects : [];

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 分类考点明细清单',
    title: `${studentName} · ${scopeLabel}「${catMeta.label}」考点清单（共 ${totalFiltered} 考点）`,
    metaLine: `摸底 ${lightSummary.baselineScore || profile.baselineTotalScore || 320}分 → 当前预期 ${lightSummary.currentExpectedScore || 320}分 ｜ 冲刺目标 ${lightSummary.targetScore || profile.currentTargetScore || 400}分${search ? ` ｜ 关键词：${search}` : ''} ｜ 导出日期：${dateTag}`
  });

  if (subjs.length) {
    doc.addHeading(1, `一、各科「${catMeta.label}」分布统计`);
    doc.addTable({
      headers: ['学科', '学科总考点数', `${catMeta.icon} 本分类考点数`, '占学科比例'],
      rows: subjs.map(s => {
        const cnt = Number(s[catMeta.countKey] || 0);
        const tot = Math.max(1, Number(s.totalNodes || 0));
        const pct = `${((cnt / tot) * 100).toFixed(1)}%`;
        return [
          { text: s.subjectLabel || s.subjectKey, bold: true },
          String(s.totalNodes || 0),
          { text: String(cnt), bold: true },
          pct
        ];
      }),
      colWidthsPct: [24, 24, 28, 24],
      headerFill: catMeta.fill
    });
  }

  doc.addHeading(1, `二、${scopeLabel}「${catMeta.label}」考点明细与核验表（共 ${totalFiltered} 项）`);
  if (truncated) {
    doc.addCallout('📌 明细截断提示', [
      `当前筛选结果共有 ${totalFiltered} 个考点，为保证 Word 文档轻便流畅，本清单展示前 ${nodes.length} 项；如需完整打印全部明细，可在页面内切换单科学科标签或输入关键词分批导出。`
    ], { fill: 'FFFBEB', borderColor: 'D97706', titleColor: '92400E' });
  }

  if (!nodes.length) {
    doc.addParagraph('当前筛选条件下暂无匹配的考点记录。', { color: '64748B', spaceAfter: 80 });
  } else {
    doc.addTable({
      headers: ['序', '学科', '灯色与策略', '章节 · 考点名称', '计划/消灯时间', '核验'],
      rows: nodes.map((n, idx) => {
        const timeText = n.currentLight === 'gray'
          ? (n.plannedSlotLabel || '—（战略舍弃）')
          : (n.clearedAt
            ? `已于 ${String(n.clearedAt).slice(5, 10)} 消灯`
            : (n.plannedSlotLabel || n.plannedDate || '待排期攻克'));
        return [
          String(idx + 1),
          n.subjectLabel || SUBJECT_LABELS[n.subjectKey] || n.subjectKey || '',
          `${n.lightIcon || ''} ${n.strategyTag || ''}`,
          `${n.chapterTitle ? `${n.chapterTitle} · ` : ''}${n.nodeTitle || ''}`,
          timeText,
          '[ ]'
        ];
      }),
      colWidthsPct: [7, 10, 17, 39, 19, 8],
      headerFill: catMeta.fill
    });
  }

  doc.addHeading(2, '三、分类过关督学签字栏');
  doc.addSignatureRow([
    { title: '授课老师核验', line: '老师签字：________________' },
    { title: '家长监督确认', line: '家长签字：________________' },
    { title: '学员打卡日期', line: '学员/日期：______________' }
  ]);

  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(studentName, '学员')}_${scopeLabel}_${cleanFileSegment(catMeta.label, '分类')}考点清单.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'light_category_list',
    profileName: studentName
  };
}

// ==================== 9. 《单考点深度精讲与母题讲义》（由考点深度解析弹窗一键导出 .docx） ====================
export function buildNodeStudyHandoutDocx({
  profile = {},
  node = {},
  conceptCard = {},
  recitations = [],
  questions = [],
  edition = 'teacher'
} = {}) {
  const doc = new DocxDocument();
  const isTeacher = edition !== 'student';
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const dateTag = todayShanghaiDate();
  const subjLabel = node.subjectLabel || SUBJECT_LABELS[node.subjectKey] || node.subjectKey || '学科';
  const nodeTitle = String(node.title || '考点精讲专题').trim();
  const chapTitle = String(node.chapterTitle || '').trim();

  doc.addCoverBanner({
    kicker: `考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · ${isTeacher ? '考点深度精讲与母题讲义（老师版）' : '考点零基础精讲与过关练习（学生版）'}`,
    title: `${studentName} · [${subjLabel}] ${nodeTitle} 专题讲义`,
    metaLine: `${chapTitle ? `所属章节：${chapTitle} ｜ ` : ''}典型母题 ${questions.length} 题 · 必背清单 ${recitations.length} 条 ｜ 导出日期：${dateTag}`
  });

  // 一、零基础前置概念卡
  const cardBlocks = Array.isArray(conceptCard?.blocks) ? conceptCard.blocks : [];
  const cardLines = [];
  cardBlocks.forEach(b => {
    const lines = Array.isArray(b.lines)
      ? b.lines.map(x => String(x || '').trim()).filter(Boolean)
      : String(b.text || '').split('\n').map(x => x.trim()).filter(Boolean);
    if (!lines.length) return;
    if (b.label) cardLines.push(`◆ ${b.label}`);
    lines.forEach(ln => cardLines.push(`  • ${ln}`));
  });
  doc.addCallout(
    conceptCard?.title || `一、【零基础前置概念卡】${subjLabel} · ${nodeTitle}`,
    cardLines.length ? cardLines : ['先明晰前置概念、教材定位与核心破题条件，再动手演练下方经典母题。'],
    { fill: 'EFF6FF', borderColor: '1B365D', titleColor: '1B365D' }
  );

  // 二、本考点关联高密度必背清单
  doc.addHeading(1, `二、本考点关联高密度必背清单（${recitations.length} 条${isTeacher ? ' · 含默写核对答案' : ' · 闭卷挖空默写版'}）`);
  if (!recitations.length) {
    doc.addParagraph('本考点以理解母题通法为主，考前复看上方前置概念卡要点。', { color: '64748B', spaceAfter: 80 });
  } else {
    doc.addTable({
      headers: isTeacher
        ? ['序', '记忆条目与完整背诵原文', '挖空参考核对答案']
        : ['序', '闭卷挖空默写栏（请填写横线处核心词句）', '核验'],
      rows: recitations.map((r, rIdx) => {
        const bodyText = String(r.contentText || r.text || r.content || '').trim();
        if (isTeacher) {
          const ansSummary = Array.isArray(r.clozeAnswers) && r.clozeAnswers.length
            ? r.clozeAnswers.map(a => `(${a.no})${a.answer}`).join('；')
            : bodyText;
          return [
            String(rIdx + 1),
            `【${r.title || r.category || '核心条目'}】\n${bodyText}`,
            ansSummary
          ];
        }
        const rawCloze = (!r.clozeText || hasBrokenLatexOrOddDollar(r.clozeText))
          ? buildClozeForRecitationItem({ ...r, blockType: r.subjectKey === 'math' ? 'math_formula_card' : r.blockType }).clozeText
          : r.clozeText;
        return [
          String(rIdx + 1),
          `【${r.title || r.category || '核心条目'}】\n${sanitizeBrokenLatexText(rawCloze || bodyText, { mode: 'cloze' })}`,
          '[  ] 已过关'
        ];
      }),
      colWidthsPct: isTeacher ? [7, 56, 37] : [7, 73, 20],
      headerFill: isTeacher ? '0F766E' : '1B365D'
    });
  }

  // 三、典型题库母题与深度解析
  doc.addHeading(1, `三、典型题库母题与${isTeacher ? '全维深度解析' : '自主过关演算区'}（共 ${questions.length} 题）`);
  if (!questions.length) {
    doc.addParagraph('该考点暂未检索到代表母题，请结合上方概念卡要点完成讲练。', { color: '64748B', spaceAfter: 80 });
  } else {
    questions.forEach((q, idx) => {
      appendQuestionBlock(doc, q, idx + 1, {
        showAnswer: isTeacher,
        showDeepStudy: isTeacher,
        showHandwritingSpace: !isTeacher,
        isConsolidation: false
      });
    });
  }

  doc.addHeading(2, '四、考点过关复盘签字栏');
  doc.addSignatureRow([
    { title: '授课老师核验', line: '老师签字：________________' },
    { title: '家长督学确认', line: '家长签字：________________' },
    { title: '学员打卡日期', line: '学员/日期：______________' }
  ]);

  const verTag = isTeacher ? '老师解析版' : '学生空白版';
  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(studentName, '学员')}_${subjLabel}_${cleanFileSegment(nodeTitle, '考点')}_精讲讲义_${verTag}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'node_study_handout',
    profileName: studentName
  };
}

// ==================== 8. 《艺考专属错题本与死磕过关复习手册》（支持空白重练版 & 全解析版） ====================
export function buildWrongBookHandbookDocx({
  profile = {},
  items = [],
  redRecitations = [],
  edition = 'teacher',
  subjectFilter = 'all',
  statusFilter = 'all'
} = {}) {
  const doc = new DocxDocument();
  const isBlank = edition === 'blank' || edition === 'student';
  const studentName = String(profile.displayName || '艺考冲刺学员').trim();
  const dateTag = todayShanghaiDate();
  const list = Array.isArray(items) ? items : [];
  const recits = Array.isArray(redRecitations) ? redRecitations : [];

  const totalWrong = list.length;
  const stubbornCnt = list.filter(x => x.status === 'stubborn').length;
  const clearedCnt = list.filter(x => x.status === 'cleared').length;
  const edLabel = isBlank ? '空白重练版（考前二/三轮刷题专用）' : '全解析复盘版（含轨迹、变式与老师点拨）';

  doc.addCoverBanner({
    kicker: `考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · ${edLabel}`,
    title: `${studentName} · 艺考专属错题本与死磕过关复习手册`,
    metaLine: `总错题 ${totalWrong} 道（🔴 死磕锁定 ${stubbornCnt} / 🟢 通关移出 ${clearedCnt}）｜ 筛选：${subjectFilter === 'all' ? '全部学科' : (SUBJECT_LABELS[subjectFilter] || subjectFilter)} ｜ 日期：${dateTag}`
  });

  doc.addTable({
    headers: ['累计错题总数', '🔴 特别死磕未清零', '🟢 已死磕通关移出', '红灯待复测背诵', '当前手册版本'],
    rows: [[
      `${totalWrong} 道`,
      `${stubbornCnt} 道`,
      `${clearedCnt} 道`,
      `${recits.length} 条`,
      edLabel
    ]],
    colWidthsPct: [18, 20, 20, 18, 24],
    headerFill: '1B365D'
  });

  if (!list.length) {
    doc.addCallout('🎉 错题清零提示', ['当前筛选条件下暂无错题记录。所有昨日核验错题会自动入库此处并生成同型变式死磕题组。']);
  } else {
    list.forEach((entry, idx) => {
      const subjLbl = SUBJECT_LABELS[entry.subjectKey] || entry.subjectKey || '综合';
      const statusBadge = entry.status === 'cleared' ? '🟢 已死磕通关' : `🔴 死磕锁定(${entry.passStreak || 0}/2轮)`;
      doc.addHeading(1, `【错题档案 #${idx + 1}】${subjLbl} · ${entry.nodeTitle || '核心考点'} ｜ ${statusBadge}`);
      doc.addCallout(`📅 作答轨迹与错因追踪（累计出错 ${entry.wrongCount || 1} 次 · 连对 ${entry.passStreak || 0}/2 轮）`, [
        `演进轨迹：${entry.trajectoryText || `${entry.firstWrongDate || dateTag} 首错入库`}`,
        entry.teacherNote ? `老师讲评微笔记：${entry.teacherNote}` : '老师讲评微笔记：重点复核审题关键词与公式变形边界条件。'
      ], {
        fill: entry.status === 'cleared' ? 'F0FDF4' : 'FEF2F2',
        borderColor: entry.status === 'cleared' ? '15803D' : 'B91C1C',
        titleColor: entry.status === 'cleared' ? '166534' : '991B1B'
      });

      if (entry.origQuestion) {
        appendQuestionBlock(doc, entry.origQuestion, idx + 1, {
          showAnswer: !isBlank,
          showDeepStudy: !isBlank,
          showHandwritingSpace: isBlank,
          isConsolidation: false
        });
      }

      const variants = Array.isArray(entry.variantQuestions) ? entry.variantQuestions : [];
      if (variants.length) {
        doc.addHeading(2, `🧬 配套同型变式死磕题组（共 ${variants.length} 题 · 须原题+变式双对且次日复测通过）`);
        variants.forEach((vq, vIdx) => {
          appendQuestionBlock(doc, { ...vq, isVariant: true }, vIdx + 1, {
            showAnswer: !isBlank,
            showDeepStudy: !isBlank,
            showHandwritingSpace: isBlank,
            isConsolidation: true
          });
        });
      }
    });
  }

  if (recits.length) {
    doc.addHeading(1, `二、红灯未过关背诵补清专项清单（共 ${recits.length} 条）`);
    doc.addTable({
      headers: ['序', '学科', '标题', isBlank ? '闭卷补清核验区' : '标准背诵原文'],
      rows: recits.map((r, rIdx) => {
        const body = sanitizeBrokenLatexText(String(r.content_text || r.contentText || ''), { mode: isBlank ? 'cloze' : 'display' });
        const clozeObj = isBlank ? buildClozeForRecitationItem({ subjectKey: r.subject_key, title: r.title, contentText: body }) : null;
        return [
          String(rIdx + 1),
          SUBJECT_LABELS[r.subject_key] || r.subject_key || '背诵',
          String(r.title || '高频必背'),
          isBlank ? (clozeObj?.clozeText || body) : body
        ];
      }),
      colWidthsPct: [8, 12, 24, 56],
      headerFill: '991B1B'
    });
  }

  const verTag = isBlank ? '空白重练版' : '全解析复盘版';
  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(studentName, '学员')}_错题与死磕复习手册_${verTag}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: isBlank ? 'wrong_book_blank' : 'wrong_book_full',
    profileName: studentName
  };
}

function formatMmDdFallback(d = '') {
  const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[2]}-${m[3]}` : (d || '--');
}

// ==================== 9. 后台【按科聚合派单《面授攻坚讲义》】(.docx) ====================
export function buildTeacherDispatchHandoutDocx({ dispatch = {} } = {}) {
  const doc = new DocxDocument();
  const subjLabel = dispatch.subjectLabel || SUBJECT_LABELS[dispatch.subjectKey] || '学科';
  const teacherName = String(dispatch.teacherName || '授课老师').replace(/\u517c\u804c/g, '').trim() || '授课老师';
  const units = Array.isArray(dispatch.units) ? dispatch.units : [];
  const docTitle = String(dispatch.title || `《${subjLabel}面授攻坚讲义》（共 ${units.length} 个红灯考点）`).trim();
  const dateTag = dispatch.generatedAt || todayShanghaiDate();
  const studentLabel = student => [student.studentName, student.categoryLabel ? `【${student.categoryLabel}】` : ''].join('');

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk） · 全脱产面授攻坚讲义',
    title: docTitle,
    metaLine: `授课科目：${subjLabel} ｜ 授课老师：${teacherName} ｜ 涉及红灯考点：${units.length} 个 ｜ 生成日期：${dateTag}`
  });

  if (units.length) {
    doc.addHeading(1, '一、红灯聚合派单总览（按卡壳人数从高到低排序）');
    doc.addTable({
      headers: ['序', '红灯考点名称', '卡壳人数', '涉及学员姓名与错题编号', '卡壳原因标签'],
      rows: units.map((u, idx) => {
        const stuSummary = (u.stuckStudents || []).length
          ? u.stuckStudents.map(s => `${studentLabel(s)}${s.wrongQIds?.length ? `(错题:${s.wrongQIds.join(',')})` : ''}`).join('；')
          : '全班共性强化';
        const tagList = [...new Set((u.stuckStudents || []).flatMap(s => s.reasonTags || []))].join(' / ') || '待面授攻坚';
        return [
          String(idx + 1),
          `${u.chapterTitle ? `${u.chapterTitle} · ` : ''}${u.nodeTitle || u.nodeId}`,
          `${u.stuckCount || (u.stuckStudents || []).length || 1} 人`,
          stuSummary,
          tagList
        ];
      }),
      colWidthsPct: [6, 28, 11, 35, 20],
      headerFill: '1B365D'
    });
  }

  units.forEach((u, uIdx) => {
    doc.addPageBreak();
    doc.addHeading(1, `攻坚考点 ${uIdx + 1}：${u.chapterTitle ? `${u.chapterTitle} · ` : ''}${u.nodeTitle || u.nodeId}`);

    const stuLines = (u.stuckStudents || []).length
      ? u.stuckStudents.map(s => `• ${studentLabel(s)}（标签：${(s.reasonTags || []).join('、') || '待面授'}${s.wrongQIds?.length ? ` ｜ 错题编号：${s.wrongQIds.join(', ')}` : ''}${s.noteText ? ` ｜ 备注：${s.noteText}` : ''}）`)
      : ['• 课堂共性靶向攻坚考点，请授课老师按零基础公式推导 + 母题拆解讲透。'];
    doc.addCallout('👥 本考点涉及学员与卡壳诊断', stuLines, {
      fill: 'FEF2F2',
      borderColor: 'B91C1C',
      titleColor: '991B1B'
    });

    const cardBlocks = Array.isArray(u.conceptCard?.blocks) ? u.conceptCard.blocks : [];
    const cardLines = [];
    cardBlocks.forEach(b => {
      if (b.label) cardLines.push(`◆ ${b.label}`);
      (b.lines || []).forEach(ln => {
        if (String(ln || '').trim()) cardLines.push(`  • ${String(ln).trim()}`);
      });
    });
    doc.addCallout(
      u.conceptCard?.title || `📐 【零基础公式推导与前置概念卡】${u.nodeTitle || ''}`,
      cardLines.length ? cardLines : ['先向学生讲透前置公式与题眼识别条件，再精讲下方九维母题。'],
      { fill: 'EFF6FF', borderColor: '1B365D', titleColor: '1B365D' }
    );

    const mothers = Array.isArray(u.motherQuestions) ? u.motherQuestions : [];
    const explanation = mothers.some(isJuniorMathQuestion) ? '实战解析' : '九维深度解析';
    doc.addHeading(2, `二、核心母题精讲与${explanation}（${mothers.length} 题）`);
    if (!mothers.length) {
      doc.addParagraph('请授课老师结合上方零基础公式推导卡与教材例题进行面授板书讲解。', { color: '64748B' });
    } else {
      mothers.forEach((q, qIdx) => {
        appendQuestionBlock(doc, q, qIdx + 1, {
          showAnswer: true,
          showDeepStudy: true,
          showHandwritingSpace: false,
          isConsolidation: false,
          showVariantSolution: false
        });
      });
    }

    const accQs = Array.isArray(u.acceptanceQuestions) ? u.acceptanceQuestions : [];
    doc.addHeading(2, `三、课后变灯验收题（每考点 ${accQs.length} 道同源变式 · 正确率 ≥80% 自动消灯）`);
    accQs.forEach((q, aIdx) => {
      appendQuestionBlock(doc, { ...q, isVariant: true }, aIdx + 1, {
        showAnswer: false,
        showDeepStudy: false,
        showHandwritingSpace: true,
        isConsolidation: true
      });
    });
  });

  if (units.length) {
    doc.addPageBreak();
    doc.addHeading(1, '四、面授交付与课后变灯验收记录表（授课老师 & 学员核对）');
    doc.addTable({
      headers: ['考点名称', '涉及学员', '面授讲透', '2道变式验收', '验收结论（≥80%转黄/绿）', '授课老师签字'],
      rows: units.map(u => [
        u.nodeTitle || u.nodeId,
        (u.stuckStudents || []).map(studentLabel).join('、') || '参训学员',
        '[  ] 已讲透',
        '[  ] / 2 题对',
        '[  ] 有效交付变灯  [  ] 待二次复盘',
        '________'
      ]),
      colWidthsPct: [26, 18, 12, 14, 20, 10],
      headerFill: '15803D'
    });
  }

  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(subjLabel, '学科')}_面授攻坚讲义_${cleanFileSegment(dispatch.dispatchId || '派单', 'disp')}.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'teacher_dispatch_handout',
    profileName: `${subjLabel} · ${teacherName}`
  };
}

export function buildSceneHandoutDocx({ handout = {} } = {}) {
  const built = buildTargetedHandoutDocx({ handout });
  return {
    ...built,
    fileType: `${handout.scene || 'online_member'}_handout`,
    fileName: sanitizeDocxFileName(`${handout.generatedAt || todayShanghaiDate()}_${handout.title || '九维母题讲义'}.docx`)
  };
}

export function buildScoreLessonHandoutDocx({ handout = {} } = {}) {
  if (handout.type === 'art_lesson1_kickoff') return buildArtLesson1KickoffDocx({ handout });
  const doc = new DocxDocument();
  const units = handout.units || [];
  const segments = new Map((handout.segments || []).map(segment => [segment.key, segment]));
  const teacher = handout.edition === 'teacher';
  const edition = teacher ? '授课老师用' : '学员用';
  const title = handout.title || '面授讲义';
  const lessonDate = handout.date || '上课日期待安排';
  const subject = handout.subjectLabel || SUBJECT_LABELS[handout.subjectKey] || '学科';
  const student = handout.displayName || '学员';
  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）',
    title: `${title} · ${edition}`,
    metaLine: `${subject} ｜ 120 分钟 ｜ ${lessonDate} ｜ 学员 ${student} ｜ 授课老师 ${handout.teacherName || '待安排'}`
  });
  doc.addTable({ headers: ['时间', '教学环节'], rows: [...segments.values()].map(segment => [segment.clock, segment.title]), colWidthsPct: [25, 75] });

  const addSegment = key => {
    const segment = segments.get(key);
    if (segment) doc.addHeading(1, `${segment.clock} · ${segment.title}`);
  };
  const nodeHeading = unit => [unit.chapterTitle, unit.nodeTitle, unit.revisit ? '沿用考点复盘' : ''].filter(Boolean).join(' · ');
  const missing = text => doc.addParagraph(text, { color: '92400E', spaceAfter: 85 });

  addSegment('warmup');
  doc.addParagraph('按本节考点回顾核心概念、适用条件和最需要老师解答的卡点。');
  if (handout.warmupQuestions?.length) {
    doc.addHeading(2, '初中关联知识补充 · 前置唤醒');
    handout.warmupQuestions.forEach((question, index) => appendQuestionBlock(doc, question, index + 1, {
      showAnswer: teacher, showDeepStudy: teacher, showHandwritingSpace: !teacher
    }));
  }
  doc.addTable({ headers: ['本节考点', '已掌握要点', '待确认卡点'], rows: units.map(unit => [unit.nodeTitle, '________________', '________________']), colWidthsPct: [45, 27, 28] });

  addSegment('inClass');
  for (const unit of units) {
    doc.addHeading(2, nodeHeading(unit));
    const blocks = unit.conceptCard?.blocks || [];
    for (const block of blocks) {
      if (block.label) doc.addHeading(3, block.label);
      for (const line of block.lines || (block.text ? [block.text] : [])) doc.addParagraph(line);
    }
    if (unit.motherMissing) missing('本节未绑定可用的已审核母题，按上方教材定位和概念材料讲解。');
    if (unit.nineDimensionMissing) missing('部分母题未存完整九维，以下展示题库已存的原始解析。');
    unit.motherQuestions.forEach((question, index) => appendQuestionBlock(doc, question, index + 1, {
      showAnswer: true, showDeepStudy: true, showHandwritingSpace: false, showVariantSolution: teacher
    }));
    unit.inClassVariants.forEach((question, index) => appendQuestionBlock(doc, question, unit.motherQuestions.length + index + 1, { isConsolidation: true }));
  }
  if (handout.phaseCoverage?.inClass?.missing) missing(`课堂题库缺口 ${handout.phaseCoverage.inClass.missing} 道。`);

  addSegment('acceptance');
  for (const unit of units) {
    doc.addHeading(2, unit.nodeTitle);
    unit.acceptanceQuestions.forEach((question, index) => appendQuestionBlock(doc, question, index + 1, { isConsolidation: true }));
    if (unit.revisit) doc.addParagraph('本节为已列考点复盘，沿用原验收口径。');
    if (unit.acceptanceMissing) missing(`本考点缺 ${unit.acceptanceMissing} 道已绑定的真实验收题，缺口不计正确率。`);
    if (unit.acceptanceQuestions.length) doc.addSignatureRow([
      { title: '验收得分', line: '正确 ____ / ____ 道' }, { title: '需要复查', line: '________________________' }
    ]);
  }

  addSegment('homework');
  doc.addParagraph('按考点索引回顾课堂笔记，课后完成已绑定的巩固题。');
  doc.addTable({ headers: ['考点', '教材定位', '课后题量'], rows: units.map(unit => [unit.nodeTitle,
    unit.page ? `第 ${unit.page} 页` : (unit.chapterTitle || '见考点目录'), `${unit.homeworkQuestions.length} 道`]), colWidthsPct: [54, 31, 15] });
  for (const unit of units) {
    if (!unit.homeworkQuestions.length && !unit.reviewQuestions?.length) continue;
    doc.addHeading(2, unit.nodeTitle);
    if (unit.homeworkQuestions.length) doc.addHeading(3, '课后巩固');
    unit.homeworkQuestions.forEach((question, index) => appendQuestionBlock(doc, question, index + 1, { isConsolidation: true }));
    if (unit.reviewQuestions?.length) doc.addHeading(3, '错题复习');
    (unit.reviewQuestions || []).forEach((question, index) => appendQuestionBlock(doc, question, index + 1, { isConsolidation: true }));
  }
  if (handout.phaseCoverage?.homework?.missing) missing(`课后题库缺口 ${handout.phaseCoverage.homework.missing} 道。`);
  if (handout.phaseCoverage?.review?.missing) missing(`复习题库缺口 ${handout.phaseCoverage.review.missing} 道。`);

  if (teacher) {
    const review = units.flatMap(unit => [
      ...unit.inClassVariants.map(question => ({ question, phase: '课堂变式' })),
      ...unit.acceptanceQuestions.map(question => ({ question, phase: '当堂验收' })),
      ...unit.homeworkQuestions.map(question => ({ question, phase: '课后巩固' })),
      ...(unit.reviewQuestions || []).map(question => ({ question, phase: '错题复习' }))
    ].map(row => ({ ...row, nodeTitle: unit.nodeTitle })));
    if (review.length) {
      doc.addPageBreak();
      doc.addHeading(1, '授课老师参考答案与讲评');
      for (const { question, phase, nodeTitle } of review) {
        doc.addHeading(2, `${phase} · ${nodeTitle}`);
        doc.addParagraph(question.stem);
        doc.addParagraph(`参考答案 ${question.answer}`);
        const practical = isJuniorMathQuestion(question)
          ? (question.deepStudy?.practical || buildJuniorMathPractical(question))
          : null;
        if (practical) {
          appendJuniorMathPracticalToDocx(doc, practical, { includeDiagram: true });
        } else if (question.analysis) {
          doc.addParagraph(question.analysis);
        }
      }
    }
  }

  const dateTag = handout.generatedAt || todayShanghaiDate();
  return {
    bytes: doc.toUint8Array(),
    fileName: sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(student, '学员')}_${cleanFileSegment(title, '面授讲义')}_${edition}.docx`),
    fileType: 'score_lesson_handout', profileName: student
  };
}

export function buildArtLesson1KickoffDocx({ handout }) {
  const title = handout.title || '艺考生开班首课讲义';
  const teacher = handout.edition === 'teacher';
  const edition = teacher ? '授课老师用' : '学员用';
  const doc = new DocxDocument({ pageHeaderText: `${handout.subjectLabel} · 艺考生开班首课` });
  const { orientation, warmup, mothers, acceptance, homework, gaps } = handout;
  const segments = new Map(handout.segments.map(item => [item.key, item]));
  const segment = key => {
    const { clock, title: name } = segments.get(key);
    doc.addHeading(1, `${clock} · ${name}`);
  };
  const score = value => value == null ? '待核对' : `${value} 分`;
  const gap = (key, label) => {
    if (gaps[key]) doc.addParagraph(`${label}缺 ${gaps[key]} 项，待题库补齐。`, { color: '92400E' });
  };
  const question = (item, index) => {
    doc.addParagraph(`题库编号 ${item.qId}${item.textbookRef ? ` ｜ ${item.textbookRef}` : ''}`, {
      sizeHalfPt: 18, color: '475569', keepNext: true
    });
    if (item.diagramSvg) {
      appendQuestionBlock(doc, { ...item, diagramSvg: '', imageUrl: '' }, index + 1, { showHandwritingSpace: false });
      const embedded = doc.addQuestionImage({ svg: item.diagramSvg, description: `题库编号 ${item.qId} 示意图` });
      if (!embedded) doc.addParagraph('示意图请打开同题号的线上题库原图。');
      doc.addAnswerSpace(inferAnswerLinesCount(item), '作答区');
    } else appendQuestionBlock(doc, item, index + 1);
  };

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统',
    title,
    metaLine: `${edition} ｜ ${handout.date} ｜ 学员 ${handout.displayName} ｜ 授课老师 ${handout.teacherName} ｜ 120 分钟面授 + 25 分钟自主巩固`
  });
  doc.addTable({ headers: ['时间', '环节'], rows: handout.segments.map(item => [item.clock, item.title]), colWidthsPct: [25, 75] });

  segment('orientation');
  doc.addParagraph(`考试截止日 ${orientation.examDate} ｜ ${orientation.scope} ｜ 起步总分 ${score(orientation.baselineTotal)} ｜ 目标总分 ${score(orientation.targetTotal)}`);
  doc.addTable({ headers: ['科目', '起步分', '目标分', '满分'], rows: orientation.scores.map(row => [row.subjectLabel,
    score(row.startScore), score(row.targetScore), score(row.maxScore)]), colWidthsPct: [40, 20, 20, 20] });
  doc.addParagraph(`${orientation.scope}计划剩余红灯 ${orientation.totalRedCount ?? orientation.redCount} 个，本科 ${orientation.redCount} 个${orientation.redNodes.length ? ` ｜ ${orientation.redNodes.map(node => node.title).join('、')}` : ''}`);
  doc.addHeading(2, '压轴与暂缓题位分值清单');
  if (orientation.slots.length) doc.addTable({ headers: ['题位', '卷面分', '计划得分'], rows: orientation.slots.map(slot => [
    [slot.label, slot.subLabel].filter(Boolean).join(' · '), score(slot.fullScore), score(slot.plannedScore)
  ]), colWidthsPct: [63, 18, 19] });
  else doc.addParagraph('当前已保存计划没有暂缓题位分值记录。');
  doc.addAnswerSpace(2, '本周要解决的卡点');

  segment('warmup');
  doc.addParagraph(warmup.action);
  warmup.questions.forEach(question);
  gap('warmup', '唤醒快测题');

  segment('inClass');
  doc.addParagraph(handout.teachingMethod);
  mothers.forEach(({ question: item, knowledgeCard: card, knowledgeCardMatch }, index) => {
    doc.addHeading(2, `基础母题 ${index + 1} · ${item.manualNodeTitle || card?.title || '基础过关'}`);
    doc.addParagraph(`题库编号 ${item.qId}`);
    const textbook = (knowledgeCardMatch === 'exact' ? card?.textbookRef : '') || item.textbookRef;
    if (textbook) doc.addParagraph(`教材定位 ${textbook}`, { color: '1B365D' });
    if (card) {
      if (knowledgeCardMatch === 'chapter') doc.addParagraph(`同章拓展知识卡 · ${card.title} ｜ ${card.textbookRef}`);
      doc.addParagraph(card.definition);
      if (card.formulaOrTemplate) doc.addCallout('公式与答题模板', [card.formulaOrTemplate]);
      if (card.traps.length) doc.addTable({ headers: ['正确做法', '常见错误'], rows: card.traps.map(row => [row.correct, row.trap]), colWidthsPct: [50, 50] });
      if (card.diagramSvg) doc.addQuestionImage({ svg: card.diagramSvg, description: card.title });
    }
    doc.addHeading(3, '母题及分步讲解');
    const practical = item.subjectKey === 'math' && !isJuniorMathQuestion(item)
      ? buildJuniorMathPractical({ ...item, textbookRef: textbook || item.textbookRef }) : null;
    if (practical && textbook) practical.module1.textbookCoord = textbook;
    const embedded = !practical && item.diagramSvg && doc.addQuestionImage({ svg: item.diagramSvg, description: item.manualNodeTitle });
    appendQuestionBlock(doc, embedded ? { ...item, diagramSvg: '', imageUrl: '' } : item, index + 1,
      { showAnswer: true, showDeepStudy: !practical, showVariantSolution: teacher, showHandwritingSpace: false });
    if (practical) appendJuniorMathPracticalToDocx(doc, practical, { includeDiagram: true, showVariantSolution: teacher });
  });
  gap('mothers', '基础母题');
  gap('motherCards', '独立匹配的母题知识卡');

  doc.addPageBreak();
  segment('acceptance');
  doc.addParagraph(`闭卷独立作答。按实际采分给两题各 0–100 的整数分，系统将平均分四舍五入。低于 ${acceptance.thresholds.yellow}% 为红灯，${acceptance.thresholds.yellow}%–${acceptance.thresholds.green - 1}% 为黄灯，${acceptance.thresholds.green}% 及以上为绿灯。`);
  if (acceptance.canRecord) {
    doc.addParagraph(teacher ? '在本节排课表对应考点的【保存本考点验收】录入两题的实际得分。' : '保留原始答卷，由授课老师按实得分录入。');
    if (acceptance.result) doc.addParagraph(`最近登记 ${acceptance.result.accuracy}% · ${{ red: '红灯', yellow: '黄灯', green: '绿灯' }[acceptance.result.nextLight] || '待核对'}`);
  } else doc.addParagraph('当前课次未绑定可登记的两道验收题。实际答卷可供复测，绑定后再按实登记灯色。', { color: '92400E' });
  acceptance.questions.forEach(question);
  gap('acceptance', '闭卷验收题');
  doc.addAnswerSpace(2, '实际得分与复测安排');

  doc.addHeading(1, '当天课后 25 分钟 · 巩固清单');
  doc.addTable({ headers: ['耗时', '任务', '可检查的结果'], rows: homework.tasks.map(task => [`${task.minutes} 分钟`, task.title, task.deliverable]), colWidthsPct: [18, 25, 57] });
  homework.questions.forEach(question);
  gap('homework', '课后巩固题');

  if (teacher) {
    const reference = (label, questions) => {
      doc.addHeading(2, label);
      for (const item of questions) {
        doc.addHeading(3, `题库编号 ${item.qId}`);
        doc.addParagraph(`参考答案 ${item.answer}`);
        if (isJuniorMathQuestion(item)) {
          const practical = item.deepStudy?.practical || buildJuniorMathPractical(item);
          if (practical) appendJuniorMathPracticalToDocx(doc, practical, { includeDiagram: true });
        } else if (item.analysis) doc.addParagraph(item.analysis);
      }
    };
    doc.addPageBreak();
    doc.addHeading(1, '授课老师参考答案与讲评');
    reference('唤醒快测参考', warmup.questions);
    reference('闭卷验收参考', acceptance.questions);
    reference('课后巩固参考', homework.questions);
  }
  return {
    bytes: doc.toUint8Array(), profileName: handout.displayName, fileType: 'art_lesson1_kickoff',
    fileName: sanitizeDocxFileName(`${handout.date || todayShanghaiDate()}_${cleanFileSegment(handout.displayName, '学员')}_${title}_${edition}.docx`)
  };
}

// ==================== 10. 访客免费示例《九维母题讲义》(.docx) ====================
export function buildGuestSampleNineDimDocx({ sample = {} } = {}) {
  const doc = new DocxDocument();
  const subjLabel = sample.subjectLabel || SUBJECT_LABELS[sample.subjectKey] || '高中学科';
  const nodeInfo = sample.nodeInfo || {};
  const questions = Array.isArray(sample.questions) ? sample.questions : [];
  const dateTag = todayShanghaiDate();

  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 示例讲义体验',
    title: sample.title || `示例《${subjLabel}九维母题讲义》`,
    metaLine: `学科：${subjLabel} ｜ 考点：${nodeInfo.nodeTitle || '高频核心母题'} ｜ 零 AI 算力直出 ｜ ${dateTag}`
  });

  const cardBlocks = Array.isArray(sample.conceptCard?.blocks) ? sample.conceptCard.blocks : [];
  const cardLines = [];
  cardBlocks.forEach(b => {
    if (b.label) cardLines.push(`◆ ${b.label}`);
    (b.lines || []).forEach(ln => {
      if (String(ln || '').trim()) cardLines.push(`  • ${String(ln).trim()}`);
    });
  });
  doc.addCallout(
    sample.conceptCard?.title || `📐 【零基础前置概念卡】${nodeInfo.nodeTitle || ''}`,
    cardLines.length ? cardLines : ['帮助学生自学提分，通过九维母题拆解与客观效果检测让每一步进步有据可查。'],
    { fill: 'EFF6FF', borderColor: '1B365D', titleColor: '1B365D' }
  );

  doc.addHeading(1, `一、核心九维母题精讲示例（共 ${questions.length} 题）`);
  questions.forEach((q, idx) => {
    appendQuestionBlock(doc, q, idx + 1, {
      showAnswer: true,
      showDeepStudy: true,
      showHandwritingSpace: false,
      isConsolidation: false
    });
  });

  doc.addCallout(
    '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）',
    [
      '• 帮助自学提分：结构化母题讲义 + 五科挖空背诵 + 自动错题闭环。',
      '• 客观检测学习效果（让家长和学生对掌握程度有据可查）：四色灯盘动态追踪每一次做题与阶段检测。',
      '• 如需解锁全科 2,006 考点完整体验或线下周末单科靶向消灯专场，请联系授课老师：18986280310。'
    ],
    { fill: 'F0FDF4', borderColor: '15803D', titleColor: '166534' }
  );

  const fileName = sanitizeDocxFileName(`${dateTag}_${cleanFileSegment(subjLabel, '学科')}_示例九维母题讲义.docx`);
  return {
    bytes: doc.toUint8Array(),
    fileName,
    fileType: 'guest_sample_handout',
    profileName: '体验访客'
  };
}

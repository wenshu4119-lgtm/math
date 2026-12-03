// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 四科（高中政治 / 地理 / 历史 / 数学）通宵题库补齐与均衡扩充：诊断统计、一体化命题+深解 Prompt 与严格质量门禁

import { FULL_MANUAL_CATALOG } from './manual-catalog.mjs';
import {
  normalizeHistoryStudyPayload,
  inspectSeniorHistoryEnrichmentQuality,
  computeHistoryStudyCharCount,
  normalizePoliticsStudyPayload,
  inspectSeniorPoliticsEnrichmentQuality,
  computePoliticsStudyCharCount,
  inspectSeniorGeoEnrichmentQuality
} from './question-quality-gate.mjs';

export const FOUR_SUBJECTS = Object.freeze(['politics', 'geo', 'hist', 'math']);

export function parseLenientJsonAny(rawRes) {
  if (rawRes && typeof rawRes === 'object' && !Array.isArray(rawRes)) {
    if (rawRes.stem || rawRes.politicsStudy || rawRes.histStudy || rawRes.analysis) return rawRes;
    if (rawRes.response && typeof rawRes.response === 'object' && !Array.isArray(rawRes.response)) {
      return rawRes.response;
    }
  }
  const rawText = typeof rawRes?.response === 'string'
    ? rawRes.response
    : (rawRes?.choices?.[0]?.message?.content || (typeof rawRes === 'string' ? rawRes : JSON.stringify(rawRes?.response ?? {})));
  const s = String(rawText || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : (s.match(/\{[\s\S]*\}/)?.[0] || '');
  if (!candidate) return null;
  try { return JSON.parse(candidate); } catch (_) {}
  const repaired = candidate
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/"((?:\\.|[^"\\])*)"/g, (_, inner) => `"${inner.replace(/\r?\n/g, '\\n')}"`);
  try { return JSON.parse(repaired); } catch (_) { return null; }
}

export function normalizeGeneratedOptions(rawOpts, qType) {
  if (qType !== '选择') return [];
  const arr = Array.isArray(rawOpts) ? rawOpts : [];
  const letters = ['A', 'B', 'C', 'D'];
  return arr
    .slice(0, 4)
    .map((op, idx) => {
      let s = String(op || '').replace(/\s+/g, ' ').trim();
      if (!s) return '';
      s = s.replace(/^[A-D][.．、:\s]*/i, '').trim();
      return `${letters[idx]}. ${s}`;
    })
    .filter(Boolean);
}

export function normalizeGeneratedAnswer(rawAns, qType) {
  const s = String(rawAns || '').trim();
  if (qType === '选择') {
    const m = s.toUpperCase().match(/[A-D]/);
    return m ? m[0] : '';
  }
  return s;
}

export function buildPoliticsSummaryFromStudy(normStudy) {
  const pb = normStudy.problemBreaking || {};
  const tt = normStudy.textbookTrace || {};
  const dd = normStudy.deepDerivation || {};
  const lines = [
    `【设问与材料破题】${pb.module} · ${pb.questionCategory} · 核心行为主体：${pb.coreSubject}；${pb.materialClues}`,
    `【统编版教材精准溯源】${tt.book} · ${tt.unit} · ${tt.lesson} · ${tt.frame}（${tt.approxPage}）：${tt.corePrinciples}`
  ];
  if (Array.isArray(dd.optionAnalysis) && dd.optionAnalysis.length) {
    lines.push('【逐肢/逐项推导】' + dd.optionAnalysis.map(o => `${o.label}${o.trapType ? `[${o.trapType}]` : ''}：${o.analysis}`).join('；'));
  }
  if (Array.isArray(dd.scoringPoints) && dd.scoringPoints.length) {
    lines.push('【采分点分点作答】' + dd.scoringPoints.map(s => `${s.pointTitle}：${s.principle}；结合材料：${s.materialAnalysis}`).join('\n'));
  }
  if (dd.templateAndHotspot) {
    lines.push(`【答题思路模板与时政热点升华】${dd.templateAndHotspot}`);
  }
  if (Array.isArray(normStudy.confusableAndRelated) && normStudy.confusableAndRelated.length) {
    lines.push('【易混易错与关联考点】' + normStudy.confusableAndRelated.map(c => `${c.title}：${c.distinction}`).join('；'));
  }
  if (Array.isArray(normStudy.recitationSummary) && normStudy.recitationSummary.length) {
    lines.push('【相关需背诵知识总结】' + normStudy.recitationSummary.map(r => `${r.title}：${r.content}`).join('；'));
  }
  return lines.join('\n');
}

export function buildHistorySummaryFromStudy(normStudy) {
  return [
    `【思路判定：${normStudy.reasoningType}】${normStudy.thinkingSteps.step1Clues}`,
    `【时空与背景】${normStudy.coreOverview.background}`,
    `【人物/举措/影响】${normStudy.coreOverview.figures}；${normStudy.coreOverview.measures}；${normStudy.coreOverview.impact}`,
    `【关联时间线】${normStudy.timeline.map(t => `${t.year} ${t.event}`).join(' → ')}`,
    `【人教版教材溯源】${normStudy.textbookTrace.book}${normStudy.textbookTrace.lesson}（${normStudy.textbookTrace.approxPage}）`,
    `【思维排除】${normStudy.thinkingSteps.step3Options}`
  ].join('\n');
}

export function isDeepStudyRow(subjectKey, row) {
  if (subjectKey === 'math') return Boolean(row.hasMathStudy || (row.math_study_json && row.math_study_json.length > 100));
  if (subjectKey === 'hist') return Boolean(row.hasHistStudy || (row.hist_study_json && row.hist_study_json.length > 100));
  if (subjectKey === 'politics') return Boolean(row.hasPoliticsStudy || (row.politics_study_json && row.politics_study_json.length > 100));
  if (subjectKey === 'geo') return Boolean(row.hasGeoDeep || (row.analysis_text && row.analysis_text.length > 200));
  return false;
}

export function computeFourSubjectsDiagnostic(rows = []) {
  const nodeBuckets = {
    politics: new Map(),
    geo: new Map(),
    hist: new Map(),
    math: new Map()
  };
  const legacyUpgradeCount = { politics: 0, geo: 0, hist: 0, math: 0 };

  for (const r of rows) {
    const sk = String(r.subject_key || '').trim();
    if (!nodeBuckets[sk]) continue;
    const nid = String(r.manual_node_id || '').trim();
    const isDeep = isDeepStudyRow(sk, r);
    if (!isDeep) {
      legacyUpgradeCount[sk] += 1;
      continue;
    }
    if (!nid) continue;
    if (!nodeBuckets[sk].has(nid)) {
      nodeBuckets[sk].set(nid, { count: 0, sampleStems: [] });
    }
    const rec = nodeBuckets[sk].get(nid);
    rec.count += 1;
    const snippet = String(r.stem_head || r.stem_text || '').replace(/\s+/g, ' ').trim().slice(0, 72);
    if (snippet && rec.sampleStems.length < 3) rec.sampleStems.push(snippet);
  }

  const summaryList = [];
  const nodeMapsBySubject = {};

  for (const sk of FOUR_SUBJECTS) {
    const flat = FULL_MANUAL_CATALOG.senior?.[sk]?.flatNodes || [];
    const totalCatalog = flat.length;
    const bMap = nodeBuckets[sk];
    const statsOut = {};
    const blankNodeIds = [];
    let coveredDeep = 0;
    let totalDeepOnCatalog = 0;
    let oneQNodes = 0;
    let twoQNodes = 0;
    let threePlusNodes = 0;

    for (const n of flat) {
      const rec = bMap.get(n.nodeId);
      const cnt = rec ? rec.count : 0;
      totalDeepOnCatalog += cnt;
      statsOut[n.nodeId] = {
        count: cnt,
        sampleStems: rec ? rec.sampleStems : []
      };
      if (cnt >= 1) {
        coveredDeep += 1;
        if (cnt === 1) oneQNodes += 1;
        else if (cnt === 2) twoQNodes += 1;
        else threePlusNodes += 1;
      } else {
        blankNodeIds.push(n.nodeId);
      }
    }

    const coveragePct = totalCatalog ? Number(((coveredDeep / totalCatalog) * 100).toFixed(2)) : 0;
    const avgPerCovered = coveredDeep ? Number((totalDeepOnCatalog / coveredDeep).toFixed(2)) : 0;
    const weakRatioPct = coveredDeep ? Number(((oneQNodes / coveredDeep) * 100).toFixed(2)) : 0;

    summaryList.push({
      subjectKey: sk,
      subjectLabel: FULL_MANUAL_CATALOG.senior?.[sk]?.label || sk,
      totalCatalog,
      coveredDeep,
      blankNodes: blankNodeIds.length,
      coveragePct,
      totalDeepOnCatalog,
      avgPerCovered,
      oneQNodes,
      weakRatioPct,
      twoQNodes,
      threePlusNodes,
      legacyNeedUpgrade: legacyUpgradeCount[sk],
      blankNodeIds
    });
    nodeMapsBySubject[sk] = statsOut;
  }

  // 全自动优先级排序：谁的覆盖率最低（空白节点最多）就排在最前
  summaryList.sort((a, b) => a.coveragePct - b.coveragePct || b.blankNodes - a.blankNodes);
  return {
    priorityQueue: summaryList,
    nodeMapsBySubject
  };
}

export function buildOvernightSubjectPrompts({
  subjectKey,
  targetNode,
  questionTypePreference = '选择',
  existingStems = [],
  angleHint = ''
}) {
  const qType = questionTypePreference === '解答' ? '解答' : '选择';
  const nodeDesc = `【章节】${targetNode.chapterTitle}（${targetNode.chapterId}）｜【考点节点】${targetNode.title}（${targetNode.nodeId}）｜【考点建议难度】${targetNode.difficultyTag || '中等'}`;
  const avoidText = existingStems.length
    ? `\n【防重提示（本节点已收录以下题干，本次务必更换历史/时政/区域情境或全新设问角度，严禁撞题）】：\n- ${existingStems.slice(0, 5).join('\n- ')}`
    : '';
  const angleText = angleHint ? `\n【命题视角要求】：${angleHint}` : '';

  if (subjectKey === 'politics') {
    const sysPrompt =
      '你是拥有20年新高考思想政治命题与阅卷经验的资深教研专家。请紧扣统编版高中思想政治全部7册教材与 2024–2026 年新课标新高考命题风向，围绕指定考点节点命制 1 道高质量原创母题，并同步输出符合《五维旗舰深度解析》最高标准的解析（全部文本严禁写“略”“同上”等占位词，严禁包含任何内部质检或核对备注）。\n' +
      '请严格以单个合法 JSON 对象输出（不要额外解释）：\n' +
      '{\n' +
      `  "questionType": "${qType}",\n` +
      '  "difficulty": "基础|中等|压轴",\n' +
      '  "sourceLabel": "2025–2026新课标高考母题精编·考点消灯教研库",\n' +
      (qType === '选择'
        ? '  "stem": "紧扣新高考真实时政/法治/经济/哲学情境的完整题干（含①②③④组合选项支或单选项设问，50~220字）",\n  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],\n  "answer": "A|B|C|D 中的单个字母",\n'
        : '  "stem": "紧扣新高考真实材料背景的综合探究/分析题材料与明确设问（如：结合材料，运用《...》知识，分析说明……（8分），120~360字）",\n  "options": [],\n  "answer": "清晰标明分点参考答案（3~4条核心得分句）",\n') +
      '  "politicsStudy": {\n' +
      '    "problemBreaking": {\n' +
      '      "module": "统编版教材模块，如 必修2《经济与社会》",\n' +
      '      "questionCategory": "设问类型（体现类/原因依据类/措施类/意义类/推导类/评析类）",\n' +
      '      "coreSubject": "核心行为主体（如党、政府、人大、政协、公民、企业、司法机关、主权国家）",\n' +
      '      "materialClues": "提炼材料关键信息句及逻辑转向分析（50~110字）"\n' +
      '    },\n' +
      '    "textbookTrace": {\n' +
      '      "book": "统编版高中思想政治·必修X《...》或选择性必修X《...》",\n' +
      '      "unit": "第X单元 单元标题",\n' +
      '      "lesson": "第X课 课名",\n' +
      '      "frame": "第X框 框题名称",\n' +
      '      "approxPage": "统编版教材第XX-XX页",\n' +
      '      "corePrinciples": "教材核心主干原理与规范政治术语（60~140字）"\n' +
      '    },\n' +
      '    "deepDerivation": {\n' +
      `      "isSubjective": ${qType === '选择' ? 'false' : 'true'},\n` +
      (qType === '选择'
        ? '      "optionAnalysis": [\n        {"label":"题肢①或选项A","status":"correct|wrong","trapType":"若wrong填陷阱类型如主体张冠李戴/夸大作用/偷换概念/与材料无关/知识性错误；若correct填正确入选","analysis":"具体推导剖析（不少于20字）"}\n      ],\n      "scoringPoints": [],\n'
        : '      "optionAnalysis": [],\n      "scoringPoints": [\n        {"pointTitle":"采分点一·...","principle":"统编教材核心原理与规范政治术语（不少于20字）","materialAnalysis":"紧扣材料的逻辑推导分析（不少于25字）"}\n      ],\n') +
      '      "templateAndHotspot": "同类题通用答题模板与 2024–2026 时政热点升华点拨（60~130字）"\n' +
      '    },\n' +
      '    "confusableAndRelated": [\n' +
      '      {"title": "易混概念A vs 易混概念B", "distinction": "精准对比辨析与防错提醒（45~90字）"}\n' +
      '    ],\n' +
      '    "recitationSummary": [\n' +
      '      {"title": "必背核心原理1 · ...", "content": "紧扣统编教材原文的规范术语、主干原理与高频金句（40~100字）"},\n' +
      '      {"title": "必背核心原理2 · ...", "content": "补充第二条核心背诵要点与通用答题依据（40~100字）"}\n' +
      '    ]\n' +
      '  }\n' +
      '}\n' +
      '务必注意：`politicsStudy` 有效汉字总数必须 ≥ 700 字；选择题 `optionAnalysis` 必须覆盖全部 4 个题肢/选项且错误项标明 `trapType`；主观题 `scoringPoints` 至少 3 条。';

    const userText = `${nodeDesc}\n请严格按上述格式为该考点命制 1 道【${qType}】题及全套五维旗舰深度解析。${angleText}${avoidText}`;
    return { taskType: 'overnight_politics_gen', systemPrompt: sysPrompt, userText };
  }

  if (subjectKey === 'geo') {
    const sysPrompt =
      '你是拥有20年高三地理教学与新高考命题经验的资深教研名师。请紧扣人教版高中地理全部5册教材（必修第一册、必修第二册、选择性必修1《自然地理基础》、选择性必修2《区域发展》、选择性必修3《资源、环境与国家安全》）与 2024–2026 年新课标高考命题趋势，围绕指定考点命制 1 道高质量原创母题，并输出完整七大板块深度解析（总字数务必 ≥ 750 字，严禁占位词或内部备注）。\n' +
      '重要自洽规则：由于离线/Word 打印环境无外链配图，本题必须在题干中使用精确的经纬度范围、海拔/气象水文/产业统计数据表（纯文本排列）或完整空间方位文字描述，做到条件100%自洽可解，严禁出现“读下图”却缺少数据信息。\n' +
      '请严格输出单个合法 JSON 对象：\n' +
      '{\n' +
      `  "questionType": "${qType}",\n` +
      '  "difficulty": "基础|中等|压轴",\n' +
      '  "sourceLabel": "2025–2026新课标高考母题精编·考点消灯教研库",\n' +
      (qType === '选择'
        ? '  "stem": "富含新高考地理区域/数据/过程情境的完整题干（70~240字）",\n  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],\n  "answer": "A|B|C|D 中的单个字母",\n'
        : '  "stem": "包含明确经纬度、自然环境特征或数据材料的地理综合分析题题干与设问（如：(1)...(4分) (2)...(6分)，140~360字）",\n  "options": [],\n  "answer": "分点清晰的高考标准参考答案（含采分关键词）",\n') +
      '  "analysis": "完整深度解析纯文本（必须严格按顺序包含以下 7 个【...】标题标签，每板块内容充实具体）：\\n' +
      '【区域定位与空间尺度】明确经纬度/地理区位背景与空间尺度转换（>=70字）\\n\\n' +
      '【图文信息解码（审题破局点）】拆解材料核心数值、隐含时空变化或题眼约束条件（>=70字）\\n\\n' +
      '【地理过程与因果链推演（综合思维）】用“自然/人文要素 → 演变过程 → 地理特征/结果”完整推演因果链（>=130字）\\n\\n' +
      (qType === '选择'
        ? '【选项逐一诊断与陷阱拆解】按 A项… B项… C项… D项… 逐一剖析正确依据与常见命题陷阱（尺度错位/因果倒置/绝对化等）（>=160字）\\n\\n'
        : '【评分细则拆解与踩点诊断】逐问说明每分采分点要求、规范地理术语与常见漏点扣分预警（>=150字）\\n\\n') +
      '【人教版高中地理教材溯源】标明人教版高中地理·必修第X册/选择性必修X《...》第X章第X节及教材核心主干原理解读（>=70字）\\n\\n' +
      '【高考名师延展与思维升华】提炼该类题型的高考大题通用踩分答题模板 + 考场高频易错点预警（>=100字）\\n\\n' +
      '【相关知识点】列出 2~3 个横向关联的高考核心地理考点并简述联系（>=45字）"\n' +
      '}';

    const userText = `${nodeDesc}\n请严格按上述 7 大板块结构命制 1 道【${qType}】题及深度解析。${angleText}${avoidText}`;
    return { taskType: 'overnight_geo_gen', systemPrompt: sysPrompt, userText };
  }

  // hist
  const sysPrompt =
    '你是拥有20年高三历史教研与新高考命题经验的专家。请严格对照人教版统编高中历史全部5册教材（《中外历史纲要（上）》《中外历史纲要（下）》《选择性必修1 国家制度与社会治理》《选择性必修2 经济与社会生活》《选择性必修3 文化交流与传播》），围绕指定考点命制 1 道紧贴 2024–2026 年新高考风向的原创史料情境母题，并同步输出符合《六维一体深度解析》防偷懒门禁的 JSON：\n' +
    '{\n' +
    `  "questionType": "${qType}",\n` +
    '  "difficulty": "基础|中等|压轴",\n' +
    '  "sourceLabel": "2025–2026新课标高考母题精编·考点消灯教研库",\n' +
    (qType === '选择'
      ? '  "stem": "包含一手史料、考古发现或时空变迁对照的完整选择题干（60~220字）",\n  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],\n  "answer": "A|B|C|D 中的单个字母",\n'
      : '  "stem": "包含史料引文（可设材料一/材料二）与新高考核心设问的综合材料题（140~360字）",\n  "options": [],\n  "answer": "紧扣【背景】【内容/特点】【影响】的分点标准参考答案",\n') +
    '  "histStudy": {\n' +
    '    "reasoningType": "时间推理 | 事件推理 | 时空+事件双维推理",\n' +
    '    "thinkingSteps": {\n' +
    '      "step1Clues": "第一步·抓取题干时空锚点、人物阶层与材料转折（55~110字）",\n' +
    '      "step2Era": "第二步·定位所属历史阶段特征与深层因果链条（55~110字）",\n' +
    (qType === '选择'
      ? '      "step3Options": "第三步·逐项排雷：必须明确点名 A项、B项、C项、D项，分别剖析错误3项的历史阶段/史实错误陷阱（以偏概全、时空错位等），并论证正确1项（140~240字）"\n'
      : '      "step3Options": "第三步·必须同时包含【材料拆解】、【教材迁移】和【标准踩分点】三个小节标签并写明具体赋分依据（140~240字）"\n') +
    '    },\n' +
    '    "timeline": [\n' +
    '      {"year":"具体年份","event":"前置背景事件","significance":"演进铺垫作用"},\n' +
    '      {"year":"关键年份","event":"核心标尺事件","significance":"直接印证题干的制度/时代标志"},\n' +
    '      {"year":"承接年份","event":"后续深化事件","significance":"制度延续或转折结果"},\n' +
    '      {"year":"对照年份","event":"横向/纵向对比事件","significance":"排除干扰项的时间标尺"}\n' +
    '    ],\n' +
    '    "coreOverview": {\n' +
    '      "background": "历史背景与根本原因（70~120字）",\n' +
    '      "figures": "核心人物/阶级派别/主导机构（30~60字）",\n' +
    '      "measures": "主要举措/核心内容（70~120字）",\n' +
    '      "impact": "历史影响与深层评价（70~120字）"\n' +
    '    },\n' +
    '    "textbookTrace": {\n' +
    '      "book": "统编版《中外历史纲要（上/下）》或《选择性必修X·...》",\n' +
    '      "unit": "第X单元 完整标题",\n' +
    '      "lesson": "第X课 课名",\n' +
    '      "subheading": "对应教材子目名称",\n' +
    '      "approxPage": "约第XX页（以统编版教材为准）",\n' +
    '      "quote": "教材中可直接支撑本题定论的主干原句（不少于25字）"\n' +
    '    },\n' +
    '    "stickyNotes": [\n' +
    '      {"title": "高频命题陷阱与答题模板", "content": "提炼本题背后新高考常考陷阱或长效答题模板（60~100字）"}\n' +
    '    ]\n' +
    '  }\n' +
    '}\n' +
    '务必保证全部非空解析字段去空白总字数 >= 700 字。';

  const userText = `${nodeDesc}\n请严格按上述格式为该历史考点命制 1 道【${qType}】题及完整六维一体深度解析。${angleText}${avoidText}`;
  return { taskType: 'overnight_hist_gen', systemPrompt: sysPrompt, userText };
}

export function validateOvernightGeneratedSubjectPayload(rawText, { subjectKey, targetNode, questionTypePreference }) {
  const parsed = parseLenientJsonAny(rawText);
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, reasons: ['AI 返回结果不是合法 JSON 对象'] };
  }

  const stem = String(parsed.stem || parsed.stemText || '').trim();
  const qTypeRaw = String(parsed.questionType || questionTypePreference || '选择').trim();
  const qType = qTypeRaw.includes('解') || qTypeRaw.includes('材') || qTypeRaw.includes('综合') ? '解答' : '选择';
  const options = normalizeGeneratedOptions(parsed.options, qType);
  const answer = normalizeGeneratedAnswer(parsed.answer, qType);
  const diffRaw = String(parsed.difficulty || targetNode.difficultyTag || '中等').trim();
  const difficulty = ['基础', '中等', '压轴'].includes(diffRaw) ? diffRaw : '中等';
  const sourceFileName = String(parsed.sourceLabel || '2025–2026新课标高考母题精编·考点消灯教研库').trim().slice(0, 120);

  if (stem.replace(/\s+/g, '').length < 30) {
    return { ok: false, reasons: [`题干过短或缺失（当前 ${stem.length} 字符，须 >= 30 字完整情境）`] };
  }
  if (qType === '选择' && options.length !== 4) {
    return { ok: false, reasons: [`选择题必须具备完整 A/B/C/D 四个选项（当前 ${options.length} 个）`] };
  }
  if (!answer || (qType === '选择' && !/^[A-D]$/.test(answer))) {
    return { ok: false, reasons: [`标准答案格式不完整：${answer || '空'}`] };
  }

  if (subjectKey === 'politics') {
    const normStudy = normalizePoliticsStudyPayload(parsed.politicsStudy || parsed);
    const gate = inspectSeniorPoliticsEnrichmentQuality({
      stage: 'senior',
      subject_key: 'politics',
      question_type: qType,
      stem_text: stem,
      options,
      answer_text: answer,
      politicsStudy: normStudy
    });
    if (!gate.pass) return { ok: false, reasons: gate.reasons };
    const analysis = buildPoliticsSummaryFromStudy(normStudy);
    return {
      ok: true,
      value: {
        subjectKey: 'politics',
        manualNodeId: targetNode.nodeId,
        totalChars: computePoliticsStudyCharCount(normStudy),
        question: {
          stem,
          options,
          answer,
          analysis,
          difficulty,
          questionType: qType,
          sourceFileName,
          politicsStudy: normStudy
        }
      }
    };
  }

  if (subjectKey === 'geo') {
    const analysis = String(parsed.analysis || '').trim();
    const gate = inspectSeniorGeoEnrichmentQuality({
      stage: 'senior',
      subject_key: 'geo',
      question_type: qType,
      stem_text: stem,
      options,
      answer_text: answer,
      analysis_text: analysis
    });
    if (!gate.pass) return { ok: false, reasons: gate.reasons };
    return {
      ok: true,
      value: {
        subjectKey: 'geo',
        manualNodeId: targetNode.nodeId,
        totalChars: gate.totalChars,
        question: {
          stem,
          options,
          answer,
          analysis,
          difficulty,
          questionType: qType,
          sourceFileName
        }
      }
    };
  }

  if (subjectKey === 'hist') {
    const normStudy = normalizeHistoryStudyPayload(parsed.histStudy || parsed);
    const gate = inspectSeniorHistoryEnrichmentQuality({
      stage: 'senior',
      subject_key: 'hist',
      question_type: qType,
      stem_text: stem,
      options,
      answer_text: answer,
      histStudy: normStudy
    }, { checkRoteStem: false });
    if (!gate.pass) return { ok: false, reasons: gate.reasons };
    const analysis = buildHistorySummaryFromStudy(normStudy);
    return {
      ok: true,
      value: {
        subjectKey: 'hist',
        manualNodeId: targetNode.nodeId,
        totalChars: computeHistoryStudyCharCount(normStudy),
        question: {
          stem,
          options,
          answer,
          analysis,
          difficulty,
          questionType: qType,
          sourceFileName,
          histStudy: normStudy
        }
      }
    };
  }

  return { ok: false, reasons: [`不支持的学科类型：${subjectKey}`] };
}

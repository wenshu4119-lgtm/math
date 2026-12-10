// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 高中数学《九维阶梯式深度学习解析》标准化、质量门禁、SVG精简与提示词引擎

import { FULL_MANUAL_CATALOG, findManualNodeById } from './manual-catalog.mjs';

const PERFUNCTORY_RE = /^(?:略|同上|见答案|见解析|暂无|无|待补充|参考答案|解析略)[。．.]*$/;
const UTF8_ENCODER = new TextEncoder();

export function utf8ByteLength(text) {
  return UTF8_ENCODER.encode(String(text || '')).length;
}

export function parseMathJsonLenient(rawRes) {
  if (rawRes && typeof rawRes === 'object' && !Array.isArray(rawRes)) {
    if (rawRes.mathStudy || rawRes.dim1_prerequisites) return rawRes;
    if (rawRes.response && typeof rawRes.response === 'object') return rawRes.response;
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
    .replace(/"((?:\\.|[^"\\])*)"/g, (_, inner) => `"${inner.replace(/\r?\n/g, '\\n')}"`)
    .replace(/\\([^"\\/bfnrtu])/g, '\\\\$1');
  try { return JSON.parse(repaired); } catch (_) { return null; }
}

export function compactSvgPrecision(rawSvg) {
  const s = String(rawSvg || '').trim();
  if (!s || !s.includes('<svg')) return '';
  const start = s.indexOf('<svg');
  const end = s.lastIndexOf('</svg>');
  if (start === -1 || end === -1 || end < start) return '';
  let clean = s.slice(start, end + 6)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    // 保留最多 2 位小数以控体积
    .replace(/(-?\d+\.\d{3,})/g, (_, num) => String(Number(Number(num).toFixed(2))))
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!clean.startsWith('<svg') || !clean.endsWith('</svg>')) return '';
  if (utf8ByteLength(clean) > 16384) return '';
  return clean;
}

export function hasBalancedKatexDelimiters(text) {
  const src = String(text || '');
  if (!src) return true;
  let i = 0;
  let inBlock = false;
  let inInline = false;
  while (i < src.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src[i] === '$') {
      if (src[i + 1] === '$') {
        if (inInline) return false;
        inBlock = !inBlock;
        i += 2;
        continue;
      }
      if (!inBlock) {
        inInline = !inInline;
      }
    }
    i += 1;
  }
  return !inBlock && !inInline;
}

export function cleanMathNoteChars(text) {
  return String(text || '')
    .replace(/\*\*|\$|\\frac|\\left|\\right|\\perp|\\implies|\\Rightarrow|\\/g, '')
    .replace(/\s+/g, '')
    .trim();
}

export function pickRelatedSeniorMathNodes(primaryNodeId, count = 3) {
  const nodes = FULL_MANUAL_CATALOG?.senior?.math?.flatNodes || [];
  if (!nodes.length) return [];
  const idx = nodes.findIndex(n => n.nodeId === primaryNodeId);
  const picks = [];
  const used = new Set([primaryNodeId]);
  const pushNode = (n, relationType, reason) => {
    if (!n || used.has(n.nodeId)) return;
    used.add(n.nodeId);
    picks.push({
      nodeId: n.nodeId,
      relationType,
      chapterTitle: n.chapterTitle || '',
      nodeTitle: n.title || '',
      reason
    });
  };
  if (idx > 0) pushNode(nodes[idx - 1], '前序基础', '衔接前置核心概念与基本公式推导');
  if (idx >= 0 && idx + 1 < nodes.length) pushNode(nodes[idx + 1], '同级拓展', '同一专题下的设问变形与方法迁移');
  if (idx >= 0 && idx + 2 < nodes.length) pushNode(nodes[idx + 2], '后续迁移', '进一步向综合压轴题型迁移拔高');
  for (const n of nodes) {
    if (picks.length >= count) break;
    pushNode(n, '关联考点', '构建本专题横向知识网络');
  }
  return picks.slice(0, count);
}

export function normalizeMathStudy9Dim(raw, meta = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const pnRaw = src.primaryNode || {};
  const resolvedPrimaryId = (() => {
    const cand = String(pnRaw.nodeId || meta.nodeId || '').trim();
    const hit = cand ? findManualNodeById(cand) : null;
    if (hit && hit.stage === 'senior' && hit.subjectKey === 'math') return hit.nodeId;
    return meta.nodeId || cand || '';
  })();
  const primaryCatalogNode = resolvedPrimaryId ? findManualNodeById(resolvedPrimaryId) : null;

  const d1 = src.dim1_prerequisites || {};
  const d2 = src.dim2_decoding || src.dim1_decoding || {};
  const d3 = src.dim3_motherModel || src.dim2_motherModel || {};
  const d4 = src.dim4_multiSolution || src.dim3_multiSolution || {};
  const d5 = src.dim5_standardSolution || src.dim4_standardSolution || {};
  const d6 = src.dim6_trapsAndChecks || src.dim5_trapsAndChecks || {};
  const d7 = src.dim7_literacyAndTrend || src.dim6_literacyAndTrend || {};
  const d8 = src.dim8_graphAndVariants || src.dim7_graphAndVariants || {};
  const d9 = src.dim9_masterNote || {};

  const formulas = Array.isArray(d1.formulas)
    ? d1.formulas.map(f => f && typeof f === 'object' ? ({
        name: String(f.name || f.title || '').trim(),
        formula: String(f.formula || f.expr || '').trim(),
        meaning: String(f.meaning || f.note || '').trim(),
        whenToUse: String(f.whenToUse || f.when_to_use || f.trigger || '').trim()
      }) : null).filter(f => f && f.name && f.formula)
    : [];

  const derivations = Array.isArray(d1.derivations)
    ? d1.derivations.map(dv => dv && typeof dv === 'object' ? ({
        title: String(dv.title || dv.name || '').trim(),
        explanation: String(dv.explanation || dv.content || '').trim()
      }) : null).filter(dv => dv && dv.title && dv.explanation)
    : [];

  const rawWarm = d1.warmupQuestion && typeof d1.warmupQuestion === 'object' ? d1.warmupQuestion : null;
  const warmupQuestion = rawWarm
    ? {
        title: String(rawWarm.title || '基础热身微练（零门槛代入）').trim(),
        stem: String(rawWarm.stem || '').trim(),
        answer: String(rawWarm.answer || '').trim()
      }
    : null;

  const decodingItems = Array.isArray(d2.items)
    ? d2.items.map(it => it && typeof it === 'object' ? ({
        cue: String(it.cue || '').trim(),
        type: String(it.type || '显性条件').trim(),
        translation: String(it.translation || '').trim(),
        reflex: String(it.reflex || '').trim()
      }) : null).filter(it => it && it.cue && it.translation)
    : [];

  const steps = Array.isArray(d5.steps)
    ? d5.steps.map(st => st && typeof st === 'object' ? ({
        partLabel: String(st.partLabel || st.part || '解题步骤').trim(),
        stepTitle: String(st.stepTitle || st.title || '').trim(),
        content: String(st.content || st.body || '').trim(),
        scoreTag: String(st.scoreTag || st.score || '').trim(),
        scoringPoint: String(st.scoringPoint || st.scoringTag || '').trim()
      }) : null).filter(st => st && st.content)
    : [];

  const traps = Array.isArray(d6.traps)
    ? d6.traps.map(tr => tr && typeof tr === 'object' ? ({
        trapTitle: String(tr.trapTitle || tr.title || '').trim(),
        wrongReason: String(tr.wrongReason || tr.reason || '').trim(),
        selfCheckAction: String(tr.selfCheckAction || tr.fix || '').trim()
      }) : null).filter(tr => tr && tr.trapTitle && tr.wrongReason)
    : [];

  // 验证关联节点均为真实高中数学目录节点
  const validRelated = [];
  const seenRelIds = new Set([resolvedPrimaryId]);
  if (Array.isArray(d8.relatedNodes)) {
    for (const rn of d8.relatedNodes) {
      if (!rn || typeof rn !== 'object') continue;
      const cid = String(rn.nodeId || '').trim();
      if (!cid || seenRelIds.has(cid)) continue;
      const hit = findManualNodeById(cid);
      if (!hit || hit.stage !== 'senior' || hit.subjectKey !== 'math') continue;
      seenRelIds.add(cid);
      validRelated.push({
        nodeId: hit.nodeId,
        relationType: String(rn.relationType || rn.relation || '关联考点').trim(),
        chapterTitle: hit.chapterTitle || String(rn.chapterTitle || '').trim(),
        nodeTitle: hit.title || String(rn.nodeTitle || '').trim(),
        reason: String(rn.reason || '').trim() || '关联迁移拓展练习'
      });
      if (validRelated.length >= 3) break;
    }
  }
  const fallbackRelated = Array.isArray(meta.relatedNodeCandidates) && meta.relatedNodeCandidates.length
    ? meta.relatedNodeCandidates
    : pickRelatedSeniorMathNodes(resolvedPrimaryId, 3);
  for (const cand of fallbackRelated) {
    if (validRelated.length >= 3) break;
    const hit = cand?.nodeId ? findManualNodeById(cand.nodeId) : null;
    if (!hit || seenRelIds.has(hit.nodeId) || hit.stage !== 'senior' || hit.subjectKey !== 'math') continue;
    seenRelIds.add(hit.nodeId);
    validRelated.push({
      nodeId: hit.nodeId,
      relationType: String(cand.relationType || '关联考点').trim(),
      chapterTitle: hit.chapterTitle || '',
      nodeTitle: hit.title || '',
      reason: String(cand.reason || '关联知识点巩固与题型迁移').trim()
    });
  }

  const rawVar = d8.variantQuestion && typeof d8.variantQuestion === 'object' ? d8.variantQuestion : null;
  const variantQuestion = rawVar
    ? {
        sourceNote: String(rawVar.sourceNote || rawVar.title || '同源母题变式训练').trim(),
        stem: String(rawVar.stem || '').trim(),
        hint: String(rawVar.hint || '').trim(),
        answer: String(rawVar.answer || '').trim()
      }
    : null;

  const coreModelNote = String(d9.coreModel || '').trim();
  const goldenFormulasNote = String(d9.goldenFormulas || '').trim();
  const pitfallNote = String(d9.pitfallMnemonic || '').trim();
  let noteMarkdown = String(d9.noteMarkdown || '').trim();
  if (!noteMarkdown && (coreModelNote || goldenFormulasNote || pitfallNote)) {
    noteMarkdown = [
      coreModelNote ? `**核心模型**：${coreModelNote}` : '',
      goldenFormulasNote ? `**黄金公式/通法**：${goldenFormulasNote}` : '',
      pitfallNote ? `**考场避坑口诀**：${pitfallNote}` : ''
    ].filter(Boolean).join('\n');
  }

  const rawSvg = String(d5.diagramSvg || '').trim();
  const diagramSvg = rawSvg ? compactSvgPrecision(rawSvg) : '';

  const correctedFrom = (
    meta.originalNodeId &&
    resolvedPrimaryId &&
    meta.originalNodeId !== resolvedPrimaryId
  )
    ? meta.originalNodeId
    : String(pnRaw.correctedFrom || '').trim();

  return {
    version: '2.0-9dim',
    subject: 'senior_math',
    primaryNode: {
      nodeId: resolvedPrimaryId,
      chapterTitle: primaryCatalogNode?.chapterTitle || String(pnRaw.chapterTitle || '').trim(),
      nodeTitle: primaryCatalogNode?.title || String(pnRaw.nodeTitle || '').trim(),
      ...(correctedFrom ? { correctedFrom } : {})
    },
    dim1_prerequisites: {
      textbookRef: String(d1.textbookRef || '').trim() || '人教A版高中数学必修/选择性必修对应章节',
      formulas,
      derivations,
      warmupQuestion
    },
    dim2_decoding: {
      items: decodingItems,
      goalTranslation: String(d2.goalTranslation || '').trim()
    },
    dim3_motherModel: {
      modelName: String(d3.modelName || '').trim(),
      recognitionFeatures: Array.isArray(d3.recognitionFeatures)
        ? d3.recognitionFeatures.map(x => String(x || '').trim()).filter(Boolean)
        : [],
      mnemonic: String(d3.mnemonic || '').trim()
    },
    dim4_multiSolution: {
      standardMethod: {
        title: String(d4.standardMethod?.title || '常规通法（保底得分法）').trim(),
        coreIdea: String(d4.standardMethod?.coreIdea || '').trim(),
        applicableScene: String(d4.standardMethod?.applicableScene || '').trim()
      },
      shortcutMethod: {
        title: String(d4.shortcutMethod?.title || '二级结论 / 巧解秒杀（高分提速法）').trim(),
        geometricInsight: String(d4.shortcutMethod?.geometricInsight || '').trim(),
        fastPath: String(d4.shortcutMethod?.fastPath || '').trim(),
        boundaryWarning: String(d4.shortcutMethod?.boundaryWarning || '').trim()
      }
    },
    dim5_standardSolution: {
      diagramSvg,
      diagramCaption: String(d5.diagramCaption || '').trim(),
      legend: Array.isArray(d5.legend)
        ? d5.legend.map(lg => lg && typeof lg === 'object' ? ({
            color: String(lg.color || '#2563EB').trim(),
            label: String(lg.label || '').trim()
          }) : null).filter(lg => lg && lg.label)
        : [],
      totalScore: String(d5.totalScore || '').trim(),
      steps
    },
    dim6_trapsAndChecks: {
      traps,
      examChecklistMnemonic: String(d6.examChecklistMnemonic || '').trim()
    },
    dim7_literacyAndTrend: {
      coreLiteracies: Array.isArray(d7.coreLiteracies)
        ? d7.coreLiteracies.map(cl => typeof cl === 'string'
            ? { name: cl.trim(), manifest: '' }
            : (cl && typeof cl === 'object' ? { name: String(cl.name || '').trim(), manifest: String(cl.manifest || '').trim() } : null)
          ).filter(cl => cl && cl.name)
        : [],
      gaokaoTrend: String(d7.gaokaoTrend || '').trim()
    },
    dim8_graphAndVariants: {
      relatedNodes: validRelated,
      variantQuestion
    },
    dim9_masterNote: {
      noteTitle: String(d9.noteTitle || `${primaryCatalogNode?.title || '核心题型'}速记卡`).trim(),
      coreModel: coreModelNote,
      goldenFormulas: goldenFormulasNote,
      pitfallMnemonic: pitfallNote,
      noteMarkdown
    }
  };
}

export function inspectSeniorMath9DimQuality(study, { requireSvg = false, rawDiagramSvgProvided = '' } = {}) {
  const reasons = [];
  if (!study || typeof study !== 'object') {
    return { pass: false, reasons: ['缺少有效的 mathStudy 对象'] };
  }

  if (!study.primaryNode?.nodeId || !findManualNodeById(study.primaryNode.nodeId)) {
    reasons.push('primaryNode.nodeId 在《高中数学考点过关目录》中不存在');
  }

  // Dim 1（零基础学生手把手筑基硬门禁）
  const d1 = study.dim1_prerequisites || {};
  if ((d1.formulas || []).length < 2) {
    reasons.push('维度一公式清单至少需要 2 条');
  } else {
    if (d1.formulas.some(f => String(f.meaning || '').trim().length < 15)) {
      reasons.push('维度一每条公式的 meaning 须用大白话逐字母讲透符号含义与大小关系（至少15字）');
    }
    if (!d1.formulas.some(f => String(f.whenToUse || '').trim().length >= 8)) {
      reasons.push('维度一公式清单至少1条须写明 whenToUse 触发信号（如：只要题目出现【XXX】就直接套用此公式）');
    }
  }
  if ((d1.derivations || []).length < 1) {
    reasons.push('维度一公式推导由来至少需要 1 条');
  } else if (d1.derivations.some(dv => String(dv.explanation || '').trim().length < 50)) {
    reasons.push('维度一公式推导过程不能跳步，须写清代入、移项、通分、配方全部变形（至少50字）');
  }
  if (!d1.warmupQuestion?.stem || String(d1.warmupQuestion?.answer || '').trim().length < 60) {
    reasons.push('维度一基础热身微练必须带“保姆级分步解析”（至少60字，写清第一步代哪个数、第二步怎么算）');
  }

  // Dim 2
  const d2 = study.dim2_decoding || {};
  if ((d2.items || []).length < 2 || !d2.goalTranslation) {
    reasons.push('维度二审题破译至少需要 2 条条件翻译及 goalTranslation');
  }

  // Dim 3
  const d3 = study.dim3_motherModel || {};
  if (!d3.modelName || !(d3.recognitionFeatures || []).length || !d3.mnemonic) {
    reasons.push('维度三母题模型须完整包含模型名称、识别特征与通法口诀');
  }

  // Dim 4
  const d4 = study.dim4_multiSolution || {};
  if (!d4.standardMethod?.coreIdea || !d4.shortcutMethod?.fastPath || !d4.shortcutMethod?.boundaryWarning) {
    reasons.push('维度四一题多解须包含常规通法、二级结论巧解及适用边界警示');
  }

  // Dim 5
  const d5 = study.dim5_standardSolution || {};
  if (!(d5.steps || []).length || d5.steps.some(s => PERFUNCTORY_RE.test(s.content))) {
    reasons.push('维度五规范作答步骤缺失或存在敷衍词');
  }
  if (!d5.steps?.some(s => s.scoringPoint || s.scoreTag)) {
    reasons.push('维度五规范作答须标明【阅卷采分点】');
  }
  if (rawDiagramSvgProvided && String(rawDiagramSvgProvided).trim().length > 10 && !d5.diagramSvg) {
    reasons.push('维度五提供的 SVG 代码不完整或超过 16KB 限制');
  }
  if (requireSvg && !d5.diagramSvg) {
    reasons.push('本题属于数形/几何高频图形节点，须提供完整闭合矢量 <svg> 配图');
  }
  if (d5.diagramSvg && (!d5.diagramSvg.startsWith('<svg') || !d5.diagramSvg.endsWith('</svg>'))) {
    reasons.push('SVG 标签未完整闭合');
  }

  // Dim 6
  const d6 = study.dim6_trapsAndChecks || {};
  if ((d6.traps || []).length < 2 || !d6.examChecklistMnemonic) {
    reasons.push('维度六须至少列出 2 条易错陷阱及考场自检口诀');
  }

  // Dim 7
  const d7 = study.dim7_literacyAndTrend || {};
  if (!(d7.coreLiteracies || []).length || !d7.gaokaoTrend) {
    reasons.push('维度七须包含核心素养与 2024–2026 高考命题趋势分析');
  }

  // Dim 8
  const d8 = study.dim8_graphAndVariants || {};
  if ((d8.relatedNodes || []).length < 2) {
    reasons.push('维度八知识图谱须至少关联 2 个真实有效目录节点');
  }
  if (!d8.variantQuestion?.stem || !d8.variantQuestion?.answer) {
    reasons.push('维度八须包含 1 道带完整答案的同源变式题');
  }

  // Dim 9
  const d9 = study.dim9_masterNote || {};
  const cleanNoteLen = cleanMathNoteChars(d9.noteMarkdown).length;
  if (!d9.noteTitle || !d9.noteMarkdown) {
    reasons.push('维度九名师微笔记缺失标题或正文');
  } else if (cleanNoteLen < 90 || cleanNoteLen > 240 || d9.noteMarkdown.length > 310) {
    reasons.push(`维度九名师微笔记需控制在极简 150–200 字左右（当前净字符 ${cleanNoteLen}，原始 ${d9.noteMarkdown.length}）`);
  }

  // 检验全对象所有字符串 KaTeX 定界符闭合与防敷衍
  const checkTexts = [];
  const collectTexts = val => {
    if (typeof val === 'string') {
      checkTexts.push(val);
    } else if (Array.isArray(val)) {
      val.forEach(collectTexts);
    } else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        if (k === 'diagramSvg') continue;
        collectTexts(v);
      }
    }
  };
  collectTexts(study);
  for (const txt of checkTexts) {
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(txt)) {
      reasons.push('检测到未双写转义的 LaTeX 控制字符（请将 \\frac、\\text、\\right、\\beta 的反斜杠写成双反斜杠 \\\\）');
      break;
    }
    if (PERFUNCTORY_RE.test(txt.trim())) {
      reasons.push(`存在敷衍内容 "${txt.trim()}"`);
      break;
    }
    if (!hasBalancedKatexDelimiters(txt)) {
      reasons.push(`KaTeX 公式定界符 $ 或 $$ 未成对闭合：${txt.slice(0, 48)}`);
      break;
    }
  }

  const bytes = utf8ByteLength(JSON.stringify(study));
  if (bytes > 44 * 1024) {
    reasons.push(`mathStudy JSON 体积过大（${bytes} B > 45056 B），请精简 SVG 路径或冗余措辞`);
  }

  return { pass: reasons.length === 0, reasons, bytes };
}

export function nodeBenefitsFromSvg(node) {
  const txt = `${node?.chapterTitle || ''} ${node?.title || ''}`;
  return /图像|函数|零点|导数|切线|三角|解三角形|向量|隐圆|空间|几何体|外接球|内切球|截面|轨迹|直线|圆|椭圆|双曲线|抛物线|离心率|弦长|面积|阿基米德|统计|正态/.test(txt);
}

export function buildMath9DimPrompts({
  mode = 'enrich_existing',
  question = {},
  targetNode = null,
  candidateNodes = [],
  relatedNodeCandidates = [],
  existingStems = [],
  angleHint = ''
}) {
  const systemPrompt = [
    '你是拥有15年高三毕业班带班经验的省级示范高中资深数学教研组长，精通新高考（新课标Ⅰ/Ⅱ卷、九省联考、湖北等重点省份命题趋势）与认知心理学。',
    '你必须严格输出单个合法 JSON 对象（不要使用 Markdown 代码块包裹，直接输出纯 JSON），所有公式严格使用标准 LaTeX/KaTeX 定界符：行内 $...$，独立块 $$...$$；JSON 字符串内反斜杠必须双写（如 \\frac 写成 "\\\\frac"）。',
    '【九维阶梯式深度学习架构规范】:',
    '1. dim1_prerequisites（前置基石与课本溯源——必须按“带着数学零基础学生也能彻底看懂、看懂就能上手做题”的保姆级标准编写）：',
    '   - textbookRef: 人教A版教材具体章/节溯源；',
    '   - formulas: 2~4 条课本核心公式数组 [{name, formula, meaning, whenToUse}]。要求：① meaning 用最接地气的大白话拆解公式里每一个字母代表谁、在图上哪里、谁最大（不默认学生记得课本概念）；② whenToUse 必须用大白话写清触发信号，格式如："只要题目里出现【XXX】这几个字，你就直接套用上面这个公式"；',
    '   - derivations: 1~2 条通俗易懂的公式推导/方法由来 [{title, explanation}]。推导一步不跳！哪怕最基础的代入、移项、通分、配方，也要把中间每步代数变形完整写出来，让学生一眼看懂为什么左边变成右边；',
    '   - warmupQuestion: {title, stem, answer} 1 道仅考公式直接代入的零门槛基础小题；answer 必须带保姆级分步解析（写清“第一步把哪个数代进哪个字母 → 第二步如何移项/化简 → 第三步得出结果”）。',
    '2. dim2_decoding（审题破译与条件翻译）：',
    '   - items: 2~4 条题眼拆解 [{cue, type("显性条件"|"隐性条件"|"设问转化"), translation, reflex}]；',
    '   - goalTranslation: 一句话点破目标等价转化方向。',
    '3. dim3_motherModel（母题模型与通法归纳）：',
    '   - modelName, recognitionFeatures (2~4条字符串), mnemonic（朗朗上口的通法口诀/四步操作流程）。',
    '4. dim4_multiSolution（一题多解与思维升维）：',
    '   - standardMethod: {title, coreIdea, applicableScene}；',
    '   - shortcutMethod: {title, geometricInsight, fastPath, boundaryWarning}（必须明确写出秒杀适用边界与避坑！）。',
    '5. dim5_standardSolution（规范作答与步骤拆解 + 精准纯代码 SVG）：',
    '   - totalScore（如 "5分" 或 "12分"）, steps: 分步详尽解答数组 [{partLabel, stepTitle, scoreTag, scoringPoint, content}]（解答题至少 2~4 步，选填题至少 2 步，严禁跳步或写“略”）；',
    '   - diagramSvg: 适合直观理解图形/图像/几何结构的题目必须绘制简洁高精度纯代码矢量 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 320" width="560" height="320">...</svg>（务必保持精炼轻量：图元总数控制在 20 个以内、坐标小数最多 2 位、总字符控制在 2.5KB 以内以防超时；立体几何/外接球/截面类题优先画清晰的平面轴截面图或简洁等轴测线框图！纯代数逻辑题可留空 ""）；',
    '   - diagramCaption, legend ([{color, label}])。',
    '6. dim6_trapsAndChecks（易错预警与避坑指南）：',
    '   - traps: 2~3 条典型失分坑 [{trapTitle, wrongReason, selfCheckAction}]；',
    '   - examChecklistMnemonic: 考场 30 秒自检口诀。',
    '7. dim7_literacyAndTrend（核心素养与考情溯源）：',
    '   - coreLiteracies: 2~4 条 [{name, manifest}]；gaokaoTrend: 2024–2026 新高考命题趋势点拨。',
    '8. dim8_graphAndVariants（知识图谱关联与母题变式训练）：',
    '   - relatedNodes: 从给定“关联候选节点”中精选 2~3 个（必须原样复制其 nodeId）[{nodeId, relationType("前序基础"|"同级升维"|"后续迁移"), chapterTitle, nodeTitle, reason}]；',
    '   - variantQuestion: {sourceNote, stem, hint, answer}（1 道同源变式题及可折叠完整解答）。',
    '9. dim9_masterNote（名师微笔记·一键收藏极简版）：',
    '   - noteTitle（简明标题）, coreModel, goldenFormulas, pitfallMnemonic, noteMarkdown。',
    '   - 【硬性要求】noteMarkdown 必须严格控制在 **150~200 字** 之间，采用三行紧凑格式："**核心模型**：...\\n**黄金公式/通法**：...\\n**考场避坑口诀**：..."。'
  ].join('\n');

  const relText = (relatedNodeCandidates || [])
    .map(n => `- ${n.nodeId} | ${n.chapterTitle} -> ${n.title}（${n.relationType || '关联'}）`)
    .join('\n');

  if (mode === 'create_for_node') {
    const needSvg = nodeBenefitsFromSvg(targetNode);
    const dupText = existingStems.length
      ? existingStems.map((s, idx) => `${idx + 1}. ${String(s).slice(0, 110)}`).join('\n')
      : '（当前节点暂无题目，请命制极具代表性的核心母题）';
    const userText = [
      `请针对《高中数学考点过关目录》指定细分题型节点，命制 1 道高质量、完全贴合 2024–2026 新高考考纲的典型母题（选择、填空或压轴解答题，难度贴合该题型常规高考定位），并生成完整 9 维深度学习 JSON：`,
      `目标节点 ID：${targetNode?.nodeId || ''}`,
      `所属章讲：${targetNode?.chapterTitle || ''}`,
      `细分题型：${targetNode?.title || ''}`,
      angleHint ? `命题设问角度要求：${angleHint}` : '',
      `【防重参考——同节点已有题干（严禁雷同）】：\n${dupText}`,
      `【可选关联考点列表（dim8 relatedNodes 只能从以下 nodeId 中选择 2~3 个）】：\n${relText}`,
      needSvg
        ? '【配图要求】：本题节点高度依赖数形结合，请在 dim5_standardSolution.diagramSvg 中务必生成精准、无重叠、配色清晰的纯代码矢量 <svg> 配图！'
        : '【配图建议】：若画图有助于理解，请在 dim5_standardSolution.diagramSvg 生成简洁清晰示意图；纯符号题可留空 ""。',
      '请严格返回如下外层 JSON 结构（不要多任何 Markdown 包裹）：',
      JSON.stringify({
        stem: '完整题干文本（含规范 KaTeX 公式）',
        options: ['A. ...（仅选择题填写 4 个选项，非选择题为空数组 []）'],
        answer: '简洁标准答案文本',
        analysis: '一句话提炼核心思路（前端已展示完整 9 维面板）',
        difficulty: '基础 或 中等 或 压轴',
        questionType: '选择 或 填空 或 解答',
        sourceLabel: '2025–2026新高考母题精编·考点消灯教研库',
        mathStudy: {
          primaryNode: { nodeId: targetNode?.nodeId || '' },
          dim1_prerequisites: {},
          dim2_decoding: {},
          dim3_motherModel: {},
          dim4_multiSolution: {},
          dim5_standardSolution: {},
          dim6_trapsAndChecks: {},
          dim7_literacyAndTrend: {},
          dim8_graphAndVariants: {},
          dim9_masterNote: {}
        }
      })
    ].filter(Boolean).join('\n\n');
    return { systemPrompt, userText };
  }

  // mode === 'enrich_existing'
  const candText = (candidateNodes || [])
    .map(c => `- ${c.nodeId} | ${c.chapterTitle} -> ${c.title}`)
    .join('\n');
  const optsStr = Array.isArray(question.options) && question.options.length
    ? `\n选项：\n${question.options.join('\n')}`
    : '';
  const needSvg = nodeBenefitsFromSvg(targetNode) || /函数|图像|几何|圆|椭圆|双曲线|抛物线|三角形|向量/.test(String(question.stem || ''));

  const userText = [
    '请对以下现有高中数学题目执行两项工作：\n(A) 核对并纠偏其归属的《高中数学考点过关目录》节点（从候选节点列表中挑选最准确的一个 nodeId 作为 verifiedNodeId，若当前节点已准确则保持原 ID）；\n(B) 生成完整的【9 维阶梯式深度学习解析 JSON】。',
    `题目 ID：${question.qId || question.q_id || ''}`,
    `当前挂载节点：${question.manualNodeId || question.manual_node_id || '未分类'}（${targetNode ? `${targetNode.chapterTitle} -> ${targetNode.title}` : '待核定'}）`,
    `题型：${question.questionType || question.question_type || '综合'} | 难度：${question.difficulty || '中等'} | 来源：${question.sourceFileName || question.source_file_name || ''}`,
    `题干：\n${question.stem || question.stem_text || ''}${optsStr}`,
    `参考答案：\n${question.answer || question.answer_text || ''}`,
    `原解析参考：\n${String(question.analysis || question.analysis_text || '').slice(0, 1200)}`,
    `【候选精准目录节点 Top-12（verifiedNodeId 必须严格从此列表选用，或保留原有效节点）】：\n${candText}`,
    `【关联考点候选（dim8 relatedNodes 请从中选 2~3 个不同 nodeId）】：\n${relText}`,
    needSvg
      ? '【配图要求】：请在 dim5_standardSolution.diagramSvg 中严格按题中真实方程/点坐标绘制精准纯代码 <svg> 几何解析图（禁止乱画位置或标签重叠）！'
      : '【配图建议】：若图形辅助理解请在 dim5_standardSolution.diagramSvg 绘制简洁示意图，纯代数可留空 ""。',
    '请严格返回如下外层 JSON 结构（不要 Markdown 代码块）：',
    JSON.stringify({
      verifiedNodeId: '从上述候选中选出的最准确 nodeId',
      difficulty: '基础 或 中等 或 压轴',
      questionType: question.questionType || question.question_type || '解答',
      mathStudy: {
        primaryNode: { nodeId: '同 verifiedNodeId' },
        dim1_prerequisites: {},
        dim2_decoding: {},
        dim3_motherModel: {},
        dim4_multiSolution: {},
        dim5_standardSolution: {},
        dim6_trapsAndChecks: {},
        dim7_literacyAndTrend: {},
        dim8_graphAndVariants: {},
        dim9_masterNote: {}
      }
    })
  ].join('\n\n');

  return { systemPrompt, userText };
}

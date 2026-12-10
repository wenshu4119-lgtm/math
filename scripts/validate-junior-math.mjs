import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';

const require = createRequire(import.meta.url);
const formulaPairs = /\$\$([\s\S]*?)\$\$|(?<!\$)\$([^$\r\n]+)\$(?!\$)/g;
const geometryChapters = new Set([4, 5, 11, 12, 13, 17, 18, 23, 24, 27, 28, 29]);
const keys = ['prerequisites','decoding','motherModel','multiSolution','standardSolution',
  'trapsAndChecks','literacyAndTrend','graphAndVariants','masterNote'];

function* allStrings(value, path = '') {
  if (typeof value === 'string') yield [path, value];
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) yield* allStrings(item, path + '.' + key);
  }
}

function errorList(katex, row, study, failures, metrics) {
  const materials = { stem: row.stem_text, answer: row.answer_text, analysis: row.analysis_text, options: JSON.parse(row.options_json), study };
  for (const [path, text] of allStrings(materials)) {
    if (/\.(diagramSvg|diagramPng)$/.test(path)) continue;
    if (/�|[\u0000-\u0008\u000b\u000c\u000e-\u001f]|见(?:下|右)图|待补充|答案略|解析略|敬请期待/.test(text)
      && (!/见(?:下|右)图/.test(text) || !row.diagram_svg || /�|待补充|答案略|解析略|敬请期待/.test(text))) {
      failures.push(row.q_id + path + ' 存在残缺、乱码或占位标记');
    }
    const remainder = text.replace(formulaPairs, (full, block, inline) => {
      const formula = String(block ?? inline).trim();
      metrics.formulas += 1;
      try {
        const separatedRows = /\\begin\{(?:cases|aligned|array|matrix|pmatrix|bmatrix)\}/.test(formula);
        if (!formula || (!separatedRows && /\\\\(?=[a-z]+)/.test(formula))) throw new Error('疑似公式命令双重转义');
        if (/(?<!\\)%/.test(formula)) throw new Error('百分号未转义，可能吞掉公式后续内容');
        katex.renderToString(formula, { displayMode: block !== undefined, throwOnError: true, strict: 'ignore', trust: false });
        metrics.passedFormulas += 1;
        for (const symbol of ['=', 'frac', 'sqrt', 'triangle', 'angle', 'cong', 'sim']) {
          if (symbol === '=' ? formula.includes(symbol) : new RegExp('\\\\(?:[dt]?' + symbol + ')\\b').test(formula)) {
            metrics.symbols[symbol] = (metrics.symbols[symbol] || 0) + 1;
          }
        }
      } catch (error) {
        failures.push(row.q_id + path + ' ' + error.message + ' [' + formula + ']');
      }
      return '';
    });
    if (/\$|\\(?:frac|dfrac|sqrt|triangle|angle|cong|sim|neq|leq|geq)\b/.test(remainder)) {
      failures.push(row.q_id + path + ' 含未配对的定界符或未包裹的公式命令');
    }
  }
}

function length(value) { return [...String(value || '').replace(/\s/g, '')].length; }

export function validateJuniorMathRows(rows, nodes, { katexPath = process.env.JUNIOR_KATEX_PATH, requireRasters = false, namedCoverage = true } = {}) {
  if (!katexPath || !existsSync(katexPath)) throw new Error('请通过 JUNIOR_KATEX_PATH 指定项目锁定的 KaTeX 0.16.9 CommonJS 文件。');
  const katex = require(katexPath);
  if (katex.version !== '0.16.9') throw new Error('校验器必须与前端 KaTeX 0.16.9 一致。');
  const catalog = new Map(nodes.map(node => [node.nodeId, node]));
  const seen = new Map();
  const grouped = new Map();
  const failures = [];
  const metrics = { questions: rows.length, formulas: 0, passedFormulas: 0, diagrams: 0, symbols: {} };
  for (const row of rows) {
    const id = row.q_id;
    const nodeId = row.manual_node_id;
    const node = catalog.get(nodeId);
    const fail = description => failures.push(id + ' ' + description);
    if (seen.has(id) || seen.has(row.text_hash)) fail('题号或题干重复');
    seen.set(id, row); seen.set(row.text_hash, row);
    if (!grouped.has(nodeId)) grouped.set(nodeId, []);
    grouped.get(nodeId).push(row);
    if (!node || row.stage !== 'junior' || row.subject_key !== 'math' || row.review_status !== 'approved') fail('考点、学段、科目或审核状态不符');
    if (length(row.stem_text) < 12 || !length(row.answer_text) || length(row.analysis_text) < 30) fail('题面、答案或解析不完整');
    try {
      const options = JSON.parse(row.options_json);
      if (!Array.isArray(options)) fail('选项须为数组');
      else if (options.length) {
        const parsed = options.map(option => String(option).trim().match(/^([A-D])[.．、]\s*(.+)$/));
        if (options.length !== 4 || parsed.some(item => !item) || new Set(parsed.map(item => item?.[1])).size !== 4
            || new Set(parsed.map(item => item?.[2].replace(/\s/g, ''))).size !== 4
            || !parsed.some(item => item?.[1] === row.answer_text)) fail('选择题缺少四个独立选项或答案标记不符');
      }
    } catch { fail('选项 JSON 无效'); }
    let study;
    try { study = JSON.parse(row.math_study_json); } catch { fail('九维 JSON 解析失败'); continue; }
    if (study.version !== '2.0-9dim' || study.subject !== 'junior_math' || study.primaryNode?.nodeId !== nodeId) fail('九维版本、学科或主节点不匹配');
    keys.forEach((key, i) => { if (!study['dim' + (i + 1) + '_' + key]) fail('缺少第 ' + (i + 1) + ' 维'); });
    const { dim1_prerequisites: d1, dim2_decoding: d2, dim3_motherModel: d3, dim4_multiSolution: d4,
      dim5_standardSolution: d5, dim6_trapsAndChecks: d6, dim7_literacyAndTrend: d7, dim8_graphAndVariants: d8, dim9_masterNote: d9 } = study;
    if (!d1?.textbookRef || (node?.page && !new RegExp('第\\s*' + node.page + '\\s*页').test(d1.textbookRef))) fail('缺少人教版印刷页码');
    if ((d1?.formulas || []).length < 2 || d1.formulas.some(formula => !formula.formula || length(formula.meaning) < 15 || !formula.whenToUse)) fail('前置公式缺失或讲解不足');
    if (!(d1?.derivations || []).length || d1.derivations.some(item => length(item.explanation) < 50)
      || !d1?.warmupQuestion?.stem || length(d1.warmupQuestion.answer) < 55) fail('零基础推导或热身分步不足');
    if ((d2?.items || []).length < 2 || !d2.goalTranslation || !d3?.modelName || !d3?.recognitionFeatures?.length || !d3.mnemonic
        || !d4?.standardMethod?.coreIdea || !d4?.shortcutMethod?.fastPath || !d4.shortcutMethod.boundaryWarning) fail('审题、识别或迁移方法不完整');
    if ((d5?.steps || []).length < 3 || d5.steps.some(step => !step.content || !step.scoringPoint)
      || !d6?.traps?.length || !d7?.coreLiteracies?.length || !d8?.variantQuestion?.stem || !d8.variantQuestion.answer
      || !d8.variantQuestion.hint || !d9?.noteTitle || !d9?.goldenFormulas || !length(d9?.noteMarkdown) || length(d9.noteMarkdown) > 30) fail('分步、易错、变式或微笔记不完整');
    const svg = String(row.diagram_svg || '');
    if (geometryChapters.has(node?.chapterNumber) && !svg) fail('几何章节缺内联示意图');
    if (svg) {
      metrics.diagrams += 1;
      if (!/^<svg\b[\s\S]*<\/svg>$/.test(svg) || !/\bviewBox=/.test(svg) ||
        !/<text\b/.test(svg) || /<script\b|<foreignObject\b|<image\b|\bhref=|\bon[a-z]+\s*=|\burl\s*\(/i.test(svg)) fail('SVG 缺少标注或含不安全内容');
      if (d5?.diagramSvg !== svg || !d5?.diagramCaption) fail('题干与解析的几何图不一致');
      if (requireRasters && !String(d5?.diagramPng || '').startsWith('iVBORw0KGgo')) fail('缺少 Word 兼容位图');
    }
    try { errorList(katex, row, study, failures, metrics); } catch (error) { fail(error.message); }
  }
  for (const [nodeId, group] of grouped) {
    const moms = group.filter(row => row.is_variant === 0);
    if (group.length < 3 || group.length > 5 || moms.length !== 1 ||
      group.some(row => row.is_variant === 1 && row.variant_of_id !== moms[0]?.q_id)) failures.push(nodeId + ' 母题和变式关系无效');
  }
  if (namedCoverage) {
    for (const nodeId of catalog.keys()) if (!grouped.has(nodeId)) failures.push(nodeId + ' 未覆盖');
  }
  return { pass: !failures.length, failures, ...metrics, nodes: grouped.size };
}

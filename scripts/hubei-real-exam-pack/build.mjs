import { readFile } from 'node:fs/promises';
import { computeTextHash, normalizeFullTextForHash } from '../../question-ingestor.mjs';
import { findManualNodeById } from '../../manual-catalog.mjs';
import { isArtSprintQuestionUsable } from '../../question-quality-gate.mjs';
import { createHash } from 'node:crypto';

export const SOURCE = '湖北新高考/武汉调考同源母题';
export const TAG = 'hubei_real_homologous';
export const PREFIX = 'hubei_real_homologous_v1_';
export const SUBJECTS = { math: '数学', en: '英语', cn: '语文', hist: '历史', politics: '思想政治', geo: '地理' };
export const BLOCKED = '兼' + '职';
const PEP = 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/';
const PEP_DOC = 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/';
const textbooks = {
  hist: {
    '上': ['统编版《中外历史纲要（上）》', PEP_DOC + 'aadd94cd-2d05-4716-aa25-dab70c9fc7a4.pkg/pdf.pdf', 7],
    '下': ['统编版《中外历史纲要（下）》', PEP_DOC + 'ec47ff37-71bf-4a88-b4da-f934d0cc40ea.pkg/pdf.pdf', 7],
  },
  politics: {
    '2': ['统编版必修2《经济与社会》', PEP + 'e36cf7c0-c787-4b34-ba7a-84a78baac331.pkg/pdf.pdf', 5],
    '3': ['统编版必修3《政治与法治》', PEP_DOC + '507cf8b4-327e-41ad-9f6d-babb59f5eef1.pkg/pdf.pdf', 5],
    '4': ['统编版必修4《哲学与文化》', PEP_DOC + '561cdda2-8f90-4b13-b987-8d8c3bb9e554.pkg/pdf.pdf', 5],
    X1: ['统编版选择性必修1《当代国际政治与经济》', PEP_DOC + '9cee6cbd-4ce9-43a2-b884-895dafd832af.pkg/pdf.pdf', 5],
    X2: ['统编版选择性必修2《法律与生活》', PEP_DOC + 'acc5bf16-92b5-47c7-b57b-b7f4eb5f2199.pkg/pdf.pdf', 5],
    X3: ['统编版选择性必修3《逻辑与思维》', PEP_DOC + '33a1cf09-b3e4-4874-95f4-25d38a5847c3.pkg/pdf.pdf', 5],
  },
  geo: {
    '1': ['人教版地理必修第一册', PEP + 'e2c5fb9c-9a73-4f1a-8fb5-10b1299c7f5c.pkg/pdf.pdf', 5],
    '2': ['人教版地理必修第二册', PEP_DOC + '8452d2cf-1a23-4656-84b9-26616cbd2eff.pkg/pdf.pdf', 5],
    X1: ['人教版地理选择性必修1《自然地理基础》', PEP_DOC + '373d48bd-c1b4-4edd-b148-628713692ba3.pkg/pdf.pdf', 5],
    X2: ['人教版地理选择性必修2《区域发展》', PEP_DOC + 'db7e6c9c-44b3-4818-96c6-ce81dabb3cc7.pkg/pdf.pdf', 5],
  },
};
const files = { math: 'math.json', en: 'english.json', cn: 'chinese.json', hist: 'history.txt', politics: 'politics.txt', geo: 'geography.txt' };
const studyColumns = { math: 'math_study_json', en: 'en_study_json', cn: 'cn_study_json', hist: 'hist_study_json', politics: 'politics_study_json', geo: null };
const choiceType = { single: '选择', multiple: '多选', fill: '填空', short: '解答', essay: '作文' };
const difficultyNames = { 基础: '基础', 中等: '中等', 中档: '中等', 压轴: '压轴', 拔高: '压轴' };
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const hash = text => createHash('sha256').update(text).digest('hex');
export const exactStem = text => text.trim().toLowerCase().replace(/[\s\u3000]+/g, '');
const escXml = text => text.replace(/[&<>"']/g, mark => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[mark]));

function processDiagram(labels) {
  const columns = labels.map((label, index) => {
    const x = 20 + 240 * index;
    const arrow = index === labels.length - 1 ? '' :
      '<path d="M ' + (x + 192) + ' 63 h 40 m -7 -5 l 7 5 l -7 5" stroke="#245673" stroke-width="2.5" fill="none"/>';
    return '<rect x="' + x + '" y="43" width="192" height="40" rx="6" fill="#e6f3ef" stroke="#2b685d"/>' +
      '<text x="' + (x + 96) + '" y="69" text-anchor="middle">' + escXml(label) + '</text>' + arrow;
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 712 104" role="img">' +
    '<title>' + escXml(labels.join('、')) + '</title><rect width="712" height="104" rx="8" fill="#f8fbfa"/>' +
    '<g font-family="system-ui, sans-serif" font-size="16" fill="#142e35"><text x="20" y="27">材料中的空间或过程顺序</text>' +
    columns + '</g></svg>';
}

function textbookFor(subject, volume, pages) {
  const [book, pdf, offset] = textbooks[subject][volume];
  const digital = pages.startsWith('P');
  const printed = pages.replace(/^P/, '').split('–').map(page => Number(page) - (digital ? offset : 0));
  if (printed.length !== 2 || printed.some(page => !Number.isInteger(page) || page < 1) || printed[0] > printed[1]) throw Error('教材页码无效：' + pages);
  const id = pdf.match(/[a-f0-9]{8}-[a-f0-9-]{27}/)?.[0];
  let url = encodeURI(pdf) + '#page=' + (printed[0] + offset);
  if (id === 'aadd94cd-2d05-4716-aa25-dab70c9fc7a4') {
    url = url.replace('assets_document', 'assets');
  } else if (id === 'ec47ff37-71bf-4a88-b4da-f934d0cc40ea') {
    url = encodeURI('https://www.dcdcd.com/wp-content/uploads/2026/04/普通高中教科书·历史必修-中外历史纲要（下）.pdf') + '#page=' + (printed[0] + offset);
  } else if (pdf.includes('/assets_document/')) {
    url = 'https://jiaocaixiazai.com/book/' + id + '.html';
  }
  return { book, approxPage: '纸书第' + printed.join('–') + '页', url };
}

function humanItem(subject, meta, line, groupIndex, itemIndex) {
  const sections = line.split('|');
  const subjective = sections[0].startsWith('#');
  if (sections.length !== (subjective ? 3 : 7)) throw Error('题组语法无效：' + subject + '/' + groupIndex + '/' + itemIndex);
  const [question, ...data] = sections;
  const options = subjective ? [] : data.slice(0, 4);
  const answer = subjective ? data[0] : data[4];
  const explanation = subjective ? data[0] : data[5];
  const [volume, pages, leaf, ...materialColumns] = meta.split('|');
  const [chapter, point] = leaf.split('.');
  let nodeId = 'senior_' + subject + '_c' + chapter + '_i' + point;
  let textbookTrace = textbookFor(subject, volume, pages);
  if (subject === 'politics' && leaf === '14.17' && !subjective) {
    nodeId = 'senior_politics_c14_i6';
    textbookTrace = textbookFor(subject, volume, 'P35–38');
  }
  const node = findManualNodeById(nodeId);
  if (!node) throw Error('本地目录无该叶节点：' + nodeId);
  const [geoProcess, geoMaterial] = materialColumns;
  const material = subject === 'geo' ? geoMaterial : geoProcess;
  const diagramSvg = subject === 'geo' ? processDiagram(geoProcess.split('→')) : '';
  if (!material || materialColumns.length !== (subject === 'geo' ? 2 : 1)) throw Error('材料格式无效：' + nodeId);
  const stemQuestion = question.replace(/^#/, '');
  const scoringPoints = subjective
    ? data[1].split('~').map(point => ({ point, points: 2 }))
    : [{ point: '选择' + answer + '。' + explanation, points: 3 }];
  const points = scoringPoints.reduce((sum, row) => sum + row.points, 0);
  const fullTextbook = Object.assign(textbookTrace, {
    unit: node.chapterTitle, lesson: node.title.match(/^【(.+?)】/)?.[1] || node.chapterTitle,
    subheading: node.title.replace(/^【.+?】/, '').trim(),
  });
  const criterion = scoringPoints.map(({ point, points }) => '（' + points + '分）' + point).join('\n');
  const analysis = [
    (subject === 'geo' ? '【地理过程与因果链推演】' : '【材料证据与推理】') + explanation,
    (subject === 'geo' ? '【评分细则拆解与踩点诊断】' : '【采分点】') + '\n' + criterion,
    (subject === 'geo' ? '【人教版高中地理教材溯源】' : '【统编版教材定位】') +
      fullTextbook.book + ' ' + fullTextbook.approxPage + '｜' + fullTextbook.subheading,
    fullTextbook.url,
  ].join('\n\n');
  const study = {
    version: 1, groupKey: subject + '_material_' + String(groupIndex).padStart(2, '0'), textbookTrace: fullTextbook, scoringPoints,
  };
  if (subject === 'hist') Object.assign(study, {
    reasoningType: '时空+事件双维推理',
    thinkingSteps: {
      step1Clues: material, step2Era: fullTextbook.lesson,
      step3Options: explanation,
    },
    stickyNotes: [{ title: '得分证据', content: criterion }],
  });
  if (subject === 'politics') Object.assign(study, {
    problemBreaking: {
      module: fullTextbook.book, questionCategory: subjective ? '材料分析' : '单项选择',
      coreSubject: fullTextbook.subheading, materialClues: material,
    },
    textbookTrace: { ...fullTextbook, frame: fullTextbook.subheading, corePrinciples: explanation },
    deepDerivation: {
      isSubjective: subjective,
      optionAnalysis: subjective ? [] : [{ label: answer, status: '正确', analysis: explanation }],
      scoringPoints: subjective ? scoringPoints.map(({ point, points }) => ({
        pointTitle: String(points) + '分', principle: point, materialAnalysis: explanation,
      })) : [],
      templateAndHotspot: criterion,
    },
  });
  return {
    nodeId, type: subjective ? 'short' : 'single', points, difficulty: subjective ? '拔高' : '中档',
    stem: material + '\n\n' + stemQuestion, options, answer, analysis, diagramSvg, study,
  };
}

function parseHumanities(subject, content) {
  const lines = content.trim().split(/\r?\n/);
  if (lines.length !== 75) throw Error(subject + '应有25个两题材料组。');
  const rows = [];
  for (let i = 0; i < lines.length; i += 3) {
    for (let j = 1; j <= 2; j++) rows.push(humanItem(subject, lines[i], lines[i + j], i / 3 + 1, j));
  }
  return rows;
}

function typeFor(subject, row) {
  if (subject !== 'en') return choiceType[row.type];
  const chapter = Number(row.nodeId.match(/_c(\d+)_/)?.[1]);
  if (chapter === 28) return '七选五';
  if (chapter === 29) return '完形填空';
  if (chapter === 30) return '语法填空';
  if (chapter === 34) return row.points === 15 ? '应用文写作' : '读后续写';
  return '阅读理解';
}

function scoringFor(row) {
  if (row.type !== 'multiple') return { fullCredit: row.points };
  return {
    fullCredit: 6,
    pointsPerCorrectSelection: 6 / row.answer.length,
    anyIncorrect: 0, unanswered: 0,
  };
}

function dbRow(subject, row, idx) {
  const question_type = typeFor(subject, row);
  const options = row.options.map((option, index) => alphabet[index] + '. ' + option);
  const tags = [TAG];
  const study = subject === 'math' ? {
    ...row.study.mathStudy, solutionSteps: row.study.solutionSteps, reviewPoints: row.study.reviewPoints,
  } : row.study;
  const studyJson = {
    ...study,
    homologousPack: { sourceLabel: SOURCE, tags, scoring: scoringFor(row), form: row.type, sourceWindow: '2024–2026' },
  };
  const stem = row.stem.trim();
  const rowData = {
    q_id: PREFIX + subject + '_' + String(idx + 1).padStart(2, '0'),
    stage: 'senior', subject_key: subject, manual_node_id: row.nodeId,
    difficulty: difficultyNames[row.difficulty], question_type, points: row.points,
    stem_text: stem, options_json: JSON.stringify(options), answer_text: row.answer.trim(), analysis_text: row.analysis.trim(),
    diagram_svg: row.diagramSvg || '', source_label: SOURCE, tags: JSON.stringify(tags),
    source_file_name: SOURCE + '·' + SUBJECTS[subject] + '原创母题（2024–2026命题参照）',
    paper_region: '湖北/武汉同源原创', review_status: 'approved',
    text_hash: computeTextHash(stem),
    semantic_sig: 'hubei_v1_' + hash(normalizeFullTextForHash(stem).replace(/\d+/g, '#')).slice(0, 32),
  };
  const studyColumn = studyColumns[subject];
  if (studyColumn) rowData[studyColumn] = JSON.stringify(studyJson);
  return rowData;
}

export async function loadRows() {
  const rows = [];
  const issues = [];
  for (const [subject, file] of Object.entries(files)) {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    if (source.includes(BLOCKED)) issues.push(file + '含禁用词');
    const group = file.endsWith('.json') ? JSON.parse(source) : parseHumanities(subject, source);
    if (group.length !== 50) issues.push(subject + '题量应为50');
    for (const [i, row] of group.entries()) {
      const label = subject + '/' + (i + 1);
      const fail = msg => issues.push(label + ' ' + msg);
      const node = findManualNodeById(row.nodeId);
      const options = row.options;
      if (!node || node.stage !== 'senior' || node.subjectKey !== subject) fail('本地目录不匹配');
      if (!row.stem?.trim() || !row.answer?.trim() || !row.analysis?.trim() || !difficultyNames[row.difficulty] ||
          !Number.isFinite(row.points) || row.points <= 0 || !choiceType[row.type]) fail('必填字段或分值异常');
      const size = options.length;
      if (new Set(options).size !== size || options.some(option => !option.trim())) fail('选项为空或重复');
      if (row.type === 'single' && (![4, 7].includes(size) || row.answer.length !== 1 || !alphabet.slice(0, size).includes(row.answer))) fail('单选格式异常');
      if (row.type === 'multiple' && (size !== 4 || !/^[A-D]{2,3}$/.test(row.answer) || row.answer !== [...new Set(row.answer)].sort().join(''))) fail('多选格式异常');
      if (!['single', 'multiple'].includes(row.type) && size !== 0) fail('主观/填空不应含客观选项');
      if (subject === 'math' && (row.points !== ({ single: 5, multiple: 6, fill: 5 }[row.type]) ||
          row.study.solutionSteps?.length !== 4 || row.study.reviewPoints?.length !== 2 ||
          !row.study.mathStudy?.dim5_standardSolution?.diagramSvg?.includes('<svg'))) fail('数学分值、4+2解析或解题SVG异常');
      if (['math', 'geo'].includes(subject) && (!/^<svg\b[\s\S]+<\/svg>$/i.test(row.diagramSvg?.trim() || '') ||
          /<script\b|\bon\w+\s*=|javascript:|<!ENTITY|<foreignObject/i.test(row.diagramSvg))) fail('题面SVG缺失或含动态元素');
      if (subject === 'en' && (row.nodeId.startsWith('senior_en_c26_') || /听力/.test(node?.chapterTitle || '') ||
          !row.study.vocabNetwork || !row.study.thematicRadiation || !row.study.syntaxDissections?.length || !row.study.dailyWordSentencePack)) fail('英语书面类型或四项学习内容异常');
      if (subject === 'cn' && !row.study.question?.scoring) fail('语文踩分解析异常');
      if (['hist', 'politics', 'geo'].includes(subject) &&
          (!row.study.textbookTrace?.approxPage || row.study.scoringPoints.reduce((sum, pt) => sum + pt.points, 0) !== row.points))
        fail('教材定位或采分总和异常');
      if (issues.length === 0) rows.push(dbRow(subject, row, i));
    }
  }
  if (issues.length) throw Error(issues.join('\n'));
  for (const field of ['q_id', 'text_hash', 'semantic_sig']) {
    if (new Set(rows.map(row => row[field])).size !== rows.length) throw Error('批内有重：' + field);
  }
  if (new Set(rows.map(row => exactStem(row.stem_text))).size !== rows.length) throw Error('批内题干规范化后有重');
  const unavailable = rows.filter(row => !isArtSprintQuestionUsable(row));
  if (unavailable.length) throw Error('冲刺题库内容完整性校验失败：' + unavailable.map(row => row.q_id).join(','));
  if (JSON.stringify(rows).includes(BLOCKED)) throw Error('入库内容含禁用词');
  return rows;
}

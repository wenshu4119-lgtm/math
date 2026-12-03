import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findManualNodeById } from '../../manual-catalog.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';

const inputDir = process.argv[2];
if (!inputDir) throw Error('Usage: node scripts/art-foundation/select-existing.mjs <directory with read-only candidate snapshots>');

const labels = {
  1: '信息类阅读·原文定位', 6: '文学阅读·情节复核', 11: '文言文·基础义项',
  15: '古诗鉴赏·诗句理解', 17: '名篇名句·原句默写', 18: '语言文字运用·语境选词',
};
const blockedTerms = new RegExp(['兼' + '职', '高考中全脱产', '初中衔接'].join('|'));
const missingFigureReference = /(?:见下图|如图(?:所示)?|如下图|下图(?:所示|示意|是)|图中|读图|据图|见图|图示|图\d|图[①②③④]|as shown in (?:the )?(?:figure|picture))/iu;
const chapterLimit = 4;
const subjects = ['cn', 'math', 'hist', 'geo', 'politics'];

function getOptions(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function validExisting(q) {
  if (!q.text_hash || !q.manual_node_id || Number(q.is_variant) !== 0 || q.variant_of_id) return false;
  if (q.stage !== 'senior' || !['approved', 'verified'].includes(q.review_status)) return false;
  if (blockedTerms.test([q.stem_text, q.answer_text, q.analysis_text, q.options_json].join(' '))) return false;
  if ((Number(q.diagram_length) === 0 && Number(q.image_length) === 0) && missingFigureReference.test(q.stem_text)) return false;
  if (/\[?(?:扫描|图片|公式)(?:丢失|缺失)|材料(?:省略|缺失)|图片待补|以下题干略/.test(q.stem_text)) return false;
  if (!validateQuestionQualityGate(q).ok) return false;
  const answer = q.answer_text.trim().replace(/^[\$\\（(]*|[\$\\）)。．.\s]*$/g, '');
  const opts = getOptions(q.options_json);
  if (q.question_type === '选择') {
    const asText = opts.map((opt) => typeof opt === 'string' ? opt : String(opt?.text || ''));
    const optsComplete = asText.length === 4 && new Set(asText).size === 4 && asText.every((opt) => opt.replace(/^[A-D][.．、:：\s]+/, '').trim().length > 0);
    return optsComplete && /^[A-D]$/.test(answer) && !/(?:多选题|有多项|有多项符合)/.test(q.stem_text);
  }
  if (q.subject_key === 'math' && q.question_type === '填空') {
    return answer.length <= 95 && !/^(?:解|答)[：:]|(?:故选|则下列)|[【】]/.test(answer) && (q.stem_text.match(/_{2,}/g) || []).length <= 1;
  }
  if (q.subject_key === 'cn' && /_dicta_q17$/.test(q.q_id)) {
    return q.question_type === '填空' && q.answer_text.trim().split(/\n+/).length === 6;
  }
  return false;
}

function label(q, basis, cnLabel = '') {
  const node = findManualNodeById(q.manual_node_id);
  if (!node || node.stage !== q.stage || node.subjectKey !== q.subject_key) return null;
  const topic = cnLabel || node.title
    .replace(/^\s*(?:(?:知识|考点|方法)\s*\d+[.．、:：\s]*)+/g, '')
    .trim();
  return {
    qId: q.q_id,
    subject: q.subject_key,
    nodeId: q.manual_node_id,
    topic,
    textHash: q.text_hash,
    basis,
  };
}

function selectChinese(rows) {
  return rows.flatMap((q) => {
    const m = q.q_id.match(/^art_hubei_cn_v1_p(\d+)_\w+_q(\d+)$/);
    const category = Number(m?.[2]);
    if (!m || !labels[category] || !validExisting(q)) return [];
    const entry = label(q, 'cn_direct_recall_or_text_location', labels[category]);
    return entry ? [{ entry, sortKey: Number(m[1]) * 100 + category }] : [];
  }).sort((a, b) => a.sortKey - b.sortKey).map((x) => x.entry);
}

function selectBalanced(rows, subject) {
  const eligible = [];
  for (const q of rows) {
    if (q.difficulty !== '基础' || !validExisting(q)) continue;
    const entry = label(q, 'approved_foundation_difficulty');
    if (!entry) continue;
    const chapter = findManualNodeById(entry.nodeId).chapterId;
    const modernPaper = /^art_hubei_hg_v1_/.test(q.q_id) || /^pol_202\d_/.test(q.q_id);
    // Prefer the recent curated sets, followed by shorter context within each node.
    const rank = (modernPaper ? 0 : 20000) + q.stem_text.length;
    eligible.push({ entry, chapter, rank });
  }
  const grouped = Map.groupBy(eligible.sort((a, b) => a.rank - b.rank || a.entry.qId.localeCompare(b.entry.qId)), (x) => x.chapter);
  const chapters = [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }));
  const found = [];
  const hashes = new Set();
  const nodes = new Set();
  for (let round = 0; round < chapterLimit && found.length < 60; round++) {
    for (const [, candidates] of chapters) {
      const chosen = candidates.find((q) => !hashes.has(q.entry.textHash) && !nodes.has(q.entry.nodeId));
      if (!chosen) continue;
      found.push(chosen.entry);
      hashes.add(chosen.entry.textHash);
      nodes.add(chosen.entry.nodeId);
      if (found.length === 60) break;
    }
  }
  // A chapter may supply a second distinct problem when the full book has fewer than 60 usable nodes.
  const nodeTotals = Map.groupBy(found, (entry) => entry.nodeId);
  for (const { entry } of eligible) {
    if (found.length === 60) break;
    if (hashes.has(entry.textHash) || (nodeTotals.get(entry.nodeId)?.length || 0) >= 2) continue;
    found.push(entry);
    hashes.add(entry.textHash);
    nodeTotals.set(entry.nodeId, [...(nodeTotals.get(entry.nodeId) || []), entry]);
  }
  if (found.length !== 60) throw Error(subject + ' only has ' + found.length + ' independently located, structurally complete reviewed candidates out of ' + eligible.length);
  return found;
}

const selection = subjects.flatMap((subject) => {
  const candidateFile = resolve(inputDir, 'mrxu-art-foundation-candidates-' + subject + '.json');
  const snapshot = JSON.parse(readFileSync(candidateFile, 'utf8'));
  const selected = subject === 'cn' ? selectChinese(snapshot) : selectBalanced(snapshot, subject);
  const hashCount = new Set(selected.map((q) => q.textHash)).size;
  if (selected.length !== 60 || hashCount !== 60) {
    throw Error(subject + ' expected 60 reviewed existing foundations; got ' + selected.length + ' across ' + hashCount + ' hashes');
  }
  console.log(subject + ' 60 approved questions selected; ' + new Set(selected.map((q) => q.nodeId)).size + ' syllabus nodes');
  return selected;
});
writeFileSync(new URL('./selected-existing.json', import.meta.url), JSON.stringify(selection, null, 2) + '\n', 'utf8');


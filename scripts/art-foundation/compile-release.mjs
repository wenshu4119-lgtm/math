import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { findManualNodeById } from '../../manual-catalog.mjs';
import { computeSemanticSignature, computeTextHash, normalizeFullTextForHash } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { juniorPrerequisites } from './prerequisites.mjs';
import { seniorEnglishOriginals } from './senior-english.mjs';

const release = new URL('./release/', import.meta.url);
const expected = [
  ['senior_foundation', 'senior', 'cn', 60],
  ['senior_foundation', 'senior', 'math', 60],
  ['senior_foundation', 'senior', 'en', 60],
  ['senior_foundation', 'senior', 'hist', 60],
  ['senior_foundation', 'senior', 'geo', 60],
  ['senior_foundation', 'senior', 'politics', 60],
  ['junior_prerequisite', 'junior', 'en', 20],
  ['junior_prerequisite', 'junior', 'geo', 20],
];
const reused = JSON.parse(readFileSync(new URL('./selected-existing.json', import.meta.url), 'utf8'));
const banned = new RegExp(['兼' + '职', '高考中全脱产', '初中衔接'].join('|'));
const listening = /(?:听力|听录音|播放音频|listen(?:ing)? to the (?:audio|recording))/i;
const ordinal = (count) => String(count).padStart(2, '0');

export function questionRow(source, sequence) {
  const { stage, subject, topic, nodeId, stem, answerIndex, options, proof, trap } = source;
  assert.equal(banned.test(JSON.stringify(source)), false, topic + ' contains deprecated terminology');
  assert.equal(listening.test(JSON.stringify(source)), false, topic + ' requires an external listening task');
  assert.ok(normalizeFullTextForHash(stem).length >= 17 && topic.trim().length > 2, 'stem and topic: ' + topic);
  assert.ok(options.length === 4 && new Set(options.map((value) => value.trim().toLowerCase())).size === 4
    && options.every((value) => value.trim().length > 0), 'four distinct options: ' + topic);
  assert.ok(Number.isInteger(answerIndex) && answerIndex >= 0 && answerIndex < 4, 'single answer: ' + topic);
  assert.ok(proof.length >= 22 && trap.length >= 13, 'specific analysis and trap: ' + topic);
  if (nodeId || stage !== 'junior' || subject !== 'geo') {
    const node = findManualNodeById(nodeId);
    assert.ok(node?.stage === stage && node?.subjectKey === subject, 'canonical source node: ' + nodeId);
  }
  const answer = 'ABCD'[answerIndex];
  const analysis = [
    '【考点定位】' + topic,
    '【标准答案】' + answer + ' · ' + options[answerIndex],
    '【破题过程】' + proof,
    '【易错预警】' + trap,
  ].join('\n');
  const row = {
    q_id: ['art_foundation_v1', stage, subject, 'q' + ordinal(sequence)].join('_'),
    stage,
    subject_key: subject,
    manual_node_id: nodeId,
    difficulty: '基础',
    question_type: '选择',
    stem_text: stem,
    options_json: JSON.stringify(options.map((value, index) => 'ABCD'[index] + '. ' + value)),
    answer_text: answer,
    analysis_text: analysis,
    source_file_name: stage === 'junior' ? '艺考首课·初中关联知识补充原创' : '艺考学情起点·高中英语基础原创',
    paper_region: '原创基础训练',
    text_hash: computeTextHash(stem),
    semantic_sig: computeSemanticSignature(stem),
    review_status: 'approved',
  };
  const verdict = validateQuestionQualityGate(row);
  assert.ok(verdict.ok, row.q_id + ' failed project quality gate: ' + verdict.reasons.join(' / '));
  return row;
}

function makeLink(track, stage, subject, sequence, { qId, nodeId, topic, textHash, basis }) {
  return {
    item_id: ['art_foundation_v1', track, subject, ordinal(sequence)].join('_'),
    track,
    stage,
    subject_key: subject,
    q_id: qId,
    node_id: nodeId,
    topic,
    sequence,
    authored: Number(basis === 'original_single_question'),
    text_hash: textHash,
    basis,
  };
}

function verifiedSource(selection) {
  const node = findManualNodeById(selection.nodeId);
  assert.ok(node?.stage === 'senior' && node?.subjectKey === selection.subject, selection.qId + ' node no longer exists');
  assert.ok(selection.topic.trim().length >= 2 && selection.textHash, selection.qId + ' has an incomplete index');
  assert.ok(!banned.test(selection.topic), selection.qId + ' uses an old term');
  assert.ok(['cn_direct_recall_or_text_location', 'approved_foundation_difficulty'].includes(selection.basis));
  return selection;
}

export function compileRelease() {
  const originals = [];
  const links = expected.flatMap(([track, stage, subject, count]) => {
    const candidates = stage === 'junior' ? juniorPrerequisites.filter((row) => row.subject === subject)
      : subject === 'en' ? seniorEnglishOriginals : reused.filter((row) => row.subject === subject);
    assert.equal(candidates.length, count, track + '/' + subject + ' count');
    return candidates.map((source, offset) => {
      const sequence = offset + 1;
      if (source.qId) return makeLink(track, stage, subject, sequence, verifiedSource(source));
      const row = questionRow(source, sequence);
      originals.push(row);
      return makeLink(track, stage, subject, sequence, {
        qId: row.q_id, nodeId: source.nodeId, topic: source.topic, textHash: row.text_hash, basis: 'original_single_question',
      });
    });
  });
  assert.equal(links.length, 400, '400 training links');
  assert.equal(originals.length, 100, '100 authored stems');
  for (const key of ['q_id', 'item_id', 'text_hash']) {
    assert.equal(new Set(links.map((row) => row[key])).size, 400, 'one distinct value per row: ' + key);
  }
  const summary = expected.map(([track, stage, subject, total]) => {
    const group = links.filter((row) => row.track === track && row.subject_key === subject);
    const authored = group.filter((row) => row.authored).length;
    return {
      track, stage, subject, total, authored, reused: total - authored,
      canonicalNodes: new Set(group.map((row) => row.node_id).filter(Boolean)).size,
    };
  });
  return { originals, links, summary };
}

export const sqlQuote = (value) => Number.isInteger(value) ? String(value)
  : "'" + String(value).replaceAll("'", "''") + "'";

const sqlValues = (values) => values.map(sqlQuote).join(', ');

const scopedQuestionMatch = ({ q_id, stage, subject_key, node_id, text_hash }) =>
  'q.q_id = ' + sqlQuote(q_id) + ' AND q.stage = ' + sqlQuote(stage) + ' AND q.subject_key = ' + sqlQuote(subject_key)
  + " AND COALESCE(q.manual_node_id, '') = " + sqlQuote(node_id)
  + ' AND q.text_hash = ' + sqlQuote(text_hash) + " AND q.review_status IN ('approved', 'verified')";

export function createImportSql({ originals, links }) {
  const prefix = [
    '-- Generated by scripts/art-foundation/build.mjs. Apply migrations/20261211_art_foundation_items.sql first.',
    '-- Approved existing questions are indexed without touching their original rows.',
    '-- An individual new row is inserted only if its ID and same-stage/subject fingerprint are unused.',
  ];
  const newRows = originals.map((row) =>
    'INSERT OR IGNORE INTO question_bank (' + Object.keys(row).join(', ') + ')\nSELECT '
    + sqlValues(Object.values(row))
    + '\nWHERE NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage = ' + sqlQuote(row.stage)
    + ' AND q.subject_key = ' + sqlQuote(row.subject_key) + ' AND q.text_hash = ' + sqlQuote(row.text_hash) + ');');
  const indexRows = links.map(({ text_hash, basis, ...row }) =>
    'INSERT OR IGNORE INTO art_foundation_items (' + Object.keys(row).join(', ') + ')\nSELECT '
    + sqlValues(Object.values(row))
    + '\nWHERE EXISTS (SELECT 1 FROM question_bank q WHERE ' + scopedQuestionMatch({ ...row, text_hash }) + ');');
  const finalGuard = [
    '-- An incomplete or incompatible package is a hard import failure. The reserved record violates the index CHECK.',
    'WITH expected(track, stage, subject_key, total) AS (VALUES',
    expected.map((row) => '  (' + sqlValues(row) + ')').join(',\n'),
    '),',
    'joined AS (SELECT f.track, f.stage, f.subject_key, count(*) total FROM art_foundation_items f',
    "  JOIN question_bank q ON q.q_id = f.q_id AND q.stage = f.stage AND q.subject_key = f.subject_key AND COALESCE(q.manual_node_id, '') = f.node_id",
    "  WHERE f.item_id GLOB 'art_foundation_v1_*' AND q.review_status IN ('approved', 'verified') GROUP BY f.track, f.stage, f.subject_key)",
    'INSERT INTO art_foundation_items (item_id, track, stage, subject_key, q_id, node_id, topic, sequence, authored)',
    "SELECT 'art_foundation_import_incomplete', 'invalid', 'senior', 'cn', 'art_foundation_missing_entry', '', '缺少已审核基础题', 0, 0",
    'WHERE EXISTS (SELECT 1 FROM expected e LEFT JOIN joined j USING (track, stage, subject_key) WHERE COALESCE(j.total, 0) <> e.total);',
  ];
  return [...prefix, '', ...newRows, '', ...indexRows, '', ...finalGuard, ''].join('\n');
}

export function writeRelease(compiled) {
  mkdirSync(release, { recursive: true });
  writeFileSync(new URL('art-foundation.sql', release), createImportSql(compiled), 'utf8');
  writeFileSync(new URL('manifest.json', release), JSON.stringify(compiled.links, null, 2) + '\n', 'utf8');
  writeFileSync(new URL('quality.json', release), JSON.stringify({
    links: compiled.links.length,
    authored: compiled.originals.length,
    reused: compiled.links.length - compiled.originals.length,
    groups: compiled.summary,
  }, null, 2) + '\n', 'utf8');
}


import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findManualNodeById, getPublicCatalogPayload } from '../../manual-catalog.mjs';
import { seniorMath } from './senior-math.mjs';
import { seniorPhysics } from './senior-physics.mjs';
import { seniorChemistry } from './senior-chemistry.mjs';
import { seniorBiology } from './senior-biology.mjs';
import { juniorMath } from './junior-math.mjs';
import { juniorEnglish } from './junior-en.mjs';
import { juniorPhysics, juniorChemistry } from './junior-science.mjs';
import { chineseCards } from './humanities-chinese.mjs';
import { englishCards } from './humanities-english.mjs';
import { historyCards } from './humanities-history.mjs';
import { politicsCards } from './humanities-politics.mjs';
import { geographyCards } from './humanities-geography.mjs';

const content = [
  ['senior', 'cn', 40, chineseCards], ['senior', 'math', 40, seniorMath],
  ['senior', 'en', 40, englishCards], ['senior', 'phys', 30, seniorPhysics],
  ['senior', 'chem', 30, seniorChemistry], ['senior', 'politics', 45, politicsCards],
  ['senior', 'bio', 30, seniorBiology], ['senior', 'hist', 40, historyCards],
  ['senior', 'geo', 45, geographyCards], ['junior', 'math', 50, juniorMath],
  ['junior', 'en', 50, juniorEnglish], ['junior', 'phys', 50, juniorPhysics],
  ['junior', 'chem', 50, juniorChemistry],
];
const tags = new Set(['核心概念', '二级结论', '答题模板', '易错雷区', '图解模型']);
const forbidden = /\u517c\u804c|\ufffd|\u0000/u;
const listening = /听力|听说考试|\blistening\s+(?:test|comprehension|practice)\b/i;
const columns = ['kb_id', 'subject_key', 'node_id', 'category', 'title', 'plain_definition',
  'textbook_ref', 'formula_or_template', 'trap_comparison', 'svg_diagram', 'source_url'];
const schema = readFileSync(new URL('../../migrations/20261211_art_kickoff_knowledge.sql', import.meta.url), 'utf8');
const catalogue = getPublicCatalogPayload();
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}]/gu, '');
const quote = value => `'${(typeof value === 'string' ? value : JSON.stringify(value)).replaceAll("'", "''")}'`;

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

function validateSvg(svg, id) {
  requireValid(/^<svg\b[^>]*\bviewBox=/.test(svg) && svg.endsWith('</svg>')
    && Buffer.byteLength(svg) <= 16_384 && !/<[!?]|\s(?:on\w+|(?:xlink:)?href|style)\s*=|(?:javascript|data):|url\((?!#)/i.test(svg),
  `${id} has an unsafe or malformed SVG`);
  const allowed = new Set(['svg', 'title', 'desc', 'g', 'defs', 'marker', 'path', 'clipPath', 'rect',
    'line', 'polyline', 'polygon', 'circle', 'ellipse', 'text', 'tspan']);
  const stack = [];
  for (const [, close, element, attributes] of svg.matchAll(/<(\/?)([a-z][a-z\d]*)\b([^>]*)>/gi)) {
    requireValid(allowed.has(element), `${id} has unsupported SVG element ${element}`);
    if (close) requireValid(stack.pop() === element, `${id} has an unbalanced SVG element ${element}`);
    else if (!attributes.endsWith('/')) stack.push(element);
  }
  requireValid(stack.length === 0, `${id} has an unclosed SVG element`);
}

function sourceRows() {
  const ids = new Set();
  const titles = new Set();
  const definitions = new Set();
  for (const [stage, subject, expected, cards] of content) {
    const publicNodes = new Set(catalogue[stage][subject].chapters.flatMap(chapter => chapter.items.map(node => node.nodeId)));
    requireValid(cards.length === expected, `${stage}/${subject}: ${cards.length} cards; expected ${expected}`);
    for (const card of cards) {
      const id = card.kb_id;
      const serialized = JSON.stringify(card);
      const title = `${stage}/${subject}/${normalize(card.title)}`;
      const definition = normalize(card.plain_definition);
      requireValid(!ids.has(id) && id.startsWith(`hub_${stage}_${subject}_`), `${id} has a duplicate or out-of-scope ID`);
      requireValid(!titles.has(title) && !definitions.has(definition), `${id} duplicates a title or definition: ${card.title}`);
      requireValid(!forbidden.test(serialized), `${id} contains prohibited or corrupt text`);
      requireValid(subject !== 'en' || !listening.test(serialized), `${id} contains an excluded English topic`);
      requireValid(card.subject_key === subject && publicNodes.has(card.node_id), `${id} targets an unknown or hidden node ${card.node_id}`);
      for (const name of columns.filter(column => column !== 'trap_comparison')) {
        requireValid(typeof card[name] === 'string' && card[name].trim(), `${id} lacks ${name}`);
      }
      requireValid([...card.plain_definition].length <= 150 && tags.has(card.category), `${id} has invalid definition length or category`);
      requireValid(/^https:\/\//.test(card.source_url) && /^(人教|统编)/.test(card.textbook_ref), `${id} has no textbook source`);
      requireValid(card.category !== '答题模板' || /【[24]分】/.test(card.formula_or_template), `${id} has no scoring reference`);
      requireValid(Array.isArray(card.trap_comparison) && card.trap_comparison.length
        && card.trap_comparison.every(({ correct, trap }) => correct?.trim() && trap?.trim() && normalize(correct) !== normalize(trap)),
      `${id} lacks a valid paired comparison`);
      validateSvg(card.svg_diagram, id);
      ids.add(id);
      titles.add(title);
      definitions.add(definition);
    }
  }
  return content.flatMap(([, , , cards]) => cards);
}

export const knowledgeHubCards = sourceRows();

function seedSql(cards) {
  const editable = columns.slice(1);
  const assignments = editable.map(name => `${name}=excluded.${name}`).join(', ');
  const changed = editable.map(name => `knowledge_base.${name} IS NOT excluded.${name}`).join(' OR ');
  return '-- Generated by scripts/knowledge-hub/build.mjs. Existing card batches are untouched.\n'
    + cards.map(card => `INSERT INTO knowledge_base (${columns.join(', ')}) VALUES (${columns.map(name => quote(card[name])).join(', ')})
ON CONFLICT(kb_id) DO UPDATE SET ${assignments}, updated_at=datetime('now') WHERE ${changed};`).join('\n') + '\n';
}

function verifySql(sql) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(schema);
    db.exec(sql);
    db.exec("UPDATE knowledge_base SET updated_at='2000-01-01 00:00:00'");
    db.exec(sql);
    const { cards, unchanged } = db.prepare("SELECT COUNT(*) AS cards, SUM(updated_at='2000-01-01 00:00:00') AS unchanged FROM knowledge_base").get();
    requireValid(cards === 540 && unchanged === 540, 'Seed SQL does not preserve all 540 cards when rerun');
  } finally {
    db.close();
  }
}

function readBaseline(file) {
  const [snapshot, manual] = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  requireValid(snapshot?.success && manual?.success && Array.isArray(snapshot.results) && Array.isArray(manual.results),
    'Baseline file must be the successful production card and manual_nodes snapshots');
  return { rows: snapshot.results, nodes: new Map(manual.results.map(node => [node.node_id, node])) };
}

function auditCoverage(file, cards) {
  const { rows, nodes } = readBaseline(file);
  const newIds = new Set(cards.map(card => card.kb_id));
  const priorRows = rows.filter(row => !newIds.has(row.kb_id));
  const priorTitles = new Set(priorRows.map(row => `${row.stage}/${row.subject_key}/${normalize(row.title)}`));
  const covered = new Set(priorRows.map(row => findManualNodeById(row.node_id)?.chapterId || row.parent_id));
  for (const card of cards) {
    const node = findManualNodeById(card.node_id);
    const live = nodes.get(card.node_id);
    requireValid(live?.stage === node.stage && live.subject_key === node.subjectKey,
      `${card.kb_id} is missing its associated production manual node: ${card.node_id}`);
    requireValid(!priorTitles.has(`${node.stage}/${node.subjectKey}/${normalize(card.title)}`),
      `${card.kb_id} duplicates a production title: ${card.title}`);
    covered.add(node.chapterId);
  }
  return content.map(([stage, subject, added]) => {
    const chapters = catalogue[stage][subject].chapters;
    const missing = chapters.filter(chapter => !covered.has(chapter.chapterId));
    requireValid(!missing.length, `${stage}/${subject} lacks ${missing.map(chapter => chapter.chapterId).join(', ')}`);
    const existing = priorRows.filter(row => row.stage === stage && row.subject_key === subject);
    const instructionalBase = existing.filter(row => /^(?:kb_stem_v1_|humanities_kb_)/.test(row.kb_id)).length;
    return { stage, subject, added, chapters: chapters.length, instructional: instructionalBase + added, production: existing.length + added };
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const flags = new Map();
  for (let index = 2; index < process.argv.length; index += 2) {
    const [name, value] = process.argv.slice(index, index + 2);
    requireValid(['--baseline', '--output'].includes(name) && value, 'Expected --baseline PATH or --output PATH');
    flags.set(name, value);
  }
  const sql = seedSql(knowledgeHubCards);
  verifySql(sql);
  const coverage = flags.has('--baseline') ? auditCoverage(flags.get('--baseline'), knowledgeHubCards) : undefined;
  if (flags.has('--output')) {
    requireValid(coverage, 'Provide a production baseline before writing the release SQL');
    writeFileSync(flags.get('--output'), sql, 'utf8');
  }
  console.log(JSON.stringify({ cards: knowledgeHubCards.length, svg: knowledgeHubCards.length, coverage }, null, 2));
}

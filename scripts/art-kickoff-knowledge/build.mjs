import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { findManualNodeById } from '../../manual-catalog.mjs';
import { chineseCards } from './chinese.mjs';
import { englishCards } from './english.mjs';
import { geographyCards, historyCards } from './history-geography.mjs';
import { mathematicsCards } from './mathematics.mjs';
import { politicsCards } from './politics.mjs';

const groups = {
  cn: chineseCards,
  math: mathematicsCards,
  en: englishCards,
  hist: historyCards,
  politics: politicsCards,
  geo: geographyCards
};
const columns = [
  'kb_id', 'subject_key', 'node_id', 'category', 'title', 'plain_definition',
  'textbook_ref', 'formula_or_template', 'trap_comparison', 'svg_diagram', 'source_url'
];
const svgTags = new Set(['svg', 'title', 'rect', 'defs', 'marker', 'path', 'g', 'text']);
const schema = readFileSync(new URL('../../migrations/20261211_art_kickoff_knowledge.sql', import.meta.url), 'utf8');
const outputDir = new URL('./release/', import.meta.url);
const output = new URL('knowledge-base.sql', outputDir);

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

function normalized(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}]/gu, '');
}

function validateSvg(svg, id) {
  requireValid(svg.startsWith('<svg ') && svg.endsWith('</svg>'), `${id} SVG lacks a single root`);
  requireValid(Buffer.byteLength(svg) <= 16_384, `${id} SVG exceeds 16 KiB`);
  requireValid(!/<[!?]|\s(?:on\w+|(?:xlink:)?href|style)\s*=|(?:javascript|data):|url\((?!#)/i.test(svg), `${id} SVG links or embeds executable content`);
  for (const [, tag] of svg.matchAll(/<\/?([a-z][a-z\d]*)\b/gi)) {
    requireValid(svgTags.has(tag), `${id} uses unsupported SVG element ${tag}`);
  }
  const defined = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(([, value]) => value));
  for (const [, reference] of svg.matchAll(/url\(#([^)]+)\)/g)) {
    requireValid(reference.startsWith(`${id}_`) && defined.has(reference), `${id} broken SVG reference ${reference}`);
  }
}

function validateSubject(subject, cards) {
  requireValid(cards.length === 60, `${subject} has ${cards.length} cards, expected 60`);
  const ids = new Set();
  const titles = new Set();
  const definitions = new Set();
  for (const card of cards) {
    const id = card.kb_id;
    const node = findManualNodeById(card.node_id);
    requireValid(id.startsWith(`art_kb_${subject}_`) && !ids.has(id), `${id} invalid or duplicate ID`);
    requireValid(node?.stage === 'senior' && node.subjectKey === subject && card.subject_key === subject, `${id} is linked to a nonexistent or mismatched node`);
    for (const field of columns.filter(field => !['svg_diagram', 'trap_comparison'].includes(field))) {
      requireValid(typeof card[field] === 'string' && card[field].trim(), `${id} lacks ${field}`);
    }
    requireValid([...card.plain_definition].length <= 150, `${id} definition exceeds 150 characters`);
    requireValid(/^https:\/\//.test(card.source_url) && /(?:人教|统编).+P\d+/.test(card.textbook_ref), `${id} lacks verifiable textbook coordinates`);
    requireValid(Array.isArray(card.trap_comparison) && card.trap_comparison.length > 0, `${id} has no paired comparison`);
    for (const { correct, trap } of card.trap_comparison) {
      requireValid(correct?.trim() && trap?.trim() && normalized(correct) !== normalized(trap), `${id} has a missing or identical comparison`);
    }
    requireValid(!/\u517c\u804c|\ufffd/.test(JSON.stringify(card)), `${id} has prohibited or corrupted text`);
    requireValid(!titles.has(normalized(card.title)), `${id} duplicates a title`);
    requireValid(!definitions.has(normalized(card.plain_definition)), `${id} duplicates a definition`);
    if (['cn', 'hist', 'politics', 'geo'].includes(subject)) {
      requireValid(/信号｜.+模板｜.+示范｜.+/s.test(card.formula_or_template), `${id} lacks a signal, template, or worked demonstration`);
    }
    if (subject === 'geo' && card.category === '自然地理过程') {
      requireValid(card.svg_diagram, `${id} lacks a natural process figure`);
    }
    requireValid(typeof card.svg_diagram === 'string', `${id} SVG is not text`);
    if (card.svg_diagram) validateSvg(card.svg_diagram, id);
    ids.add(id);
    titles.add(normalized(card.title));
    definitions.add(normalized(card.plain_definition));
  }
}

function literal(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return `'${text.replaceAll("'", "''")}'`;
}

function seedSql(cards) {
  const mutable = columns.slice(1);
  const values = mutable.map(name => `${name}=excluded.${name}`).join(', ');
  const changed = mutable.map(name => `knowledge_base.${name} IS NOT excluded.${name}`).join(' OR ');
  const statements = cards.map(card => `INSERT INTO knowledge_base (${columns.join(', ')})
VALUES (${columns.map(name => literal(card[name])).join(', ')})
ON CONFLICT(kb_id) DO UPDATE SET ${values}, updated_at=datetime('now')
WHERE ${changed};`);
  return `-- Generated by scripts/art-kickoff-knowledge/build.mjs. Apply the schema migration first.
${statements.join('\n')}\n`;
}

function checkIdempotence(sql, expected) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(schema);
    db.exec(schema);
    db.exec(sql);
    db.exec("UPDATE knowledge_base SET updated_at='2000-01-01 00:00:00'");
    db.exec(sql);
    const count = db.prepare("SELECT count(*) AS total, sum(updated_at='2000-01-01 00:00:00') AS preserved FROM knowledge_base").get();
    requireValid(count.total === expected && count.preserved === expected, 'Repeated schema and seed must preserve unchanged rows');
    db.exec("UPDATE knowledge_base SET title='sentinel' WHERE kb_id='art_kb_en_pollute'");
    db.exec(sql);
    const updated = db.prepare("SELECT title FROM knowledge_base WHERE kb_id='art_kb_en_pollute'").get();
    requireValid(updated?.title === 'pollute', 'Seed must update a previously changed row');
  } finally {
    db.close();
  }
}

for (const [key, cards] of Object.entries(groups)) validateSubject(key, cards);
requireValid(new Set(englishCards.map(card => card.category)).size === 16, 'English must cover all 16 themes');
const allCards = Object.values(groups).flat();
requireValid(new Set(allCards.map(card => card.kb_id)).size === allCards.length, 'Global card IDs must be unique');
const sql = seedSql(allCards);
checkIdempotence(sql, allCards.length);

if (process.argv.includes('--check')) {
  requireValid(readFileSync(output, 'utf8') === sql, 'Release SQL differs from the validated card sources');
} else {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(output, sql, 'utf8');
}
console.log(JSON.stringify({
  cards: allCards.length,
  counts: Object.fromEntries(Object.entries(groups).map(([key, value]) => [key, value.length])),
  englishThemes: new Set(englishCards.map(card => card.category)).size,
  geographySvg: geographyCards.filter(card => card.svg_diagram).length,
  uniqueNodes: new Set(allCards.map(card => card.node_id)).size,
  maxDefinitionLength: Math.max(...allCards.map(card => [...card.plain_definition].length)),
  sqliteRerun: 'passed'
}));

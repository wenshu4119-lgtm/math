import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { findManualNodeById } from '../../manual-catalog.mjs';

const target = 'mingshi-planning-db';
const root = fileURLToPath(new URL('../../', import.meta.url));
const folder = fileURLToPath(new URL('./', import.meta.url));
const prefix = 'humanities_kb_';
const forbidden = /\u517c\u804c|\ufffd/u;
const listening = /听力|听说考试|\blistening\s+(?:test|comprehension|practice)\b/i;
const subjects = [
  { key: 'cn', file: 'chinese', count: 50 },
  { key: 'en', file: 'english', count: 50 },
  { key: 'hist', file: 'history', count: 50 },
  { key: 'politics', file: 'politics', count: 45 },
  { key: 'geo', file: 'geography', count: 45 },
];
const contentFields = [
  'node_id', 'category', 'title', 'plain_definition', 'textbook_ref',
  'formula_or_template', 'trap_comparison', 'svg_diagram',
];
const requiredColumns = ['kb_id', 'subject_key', ...contentFields, 'updated_at'];
const schema = `CREATE TABLE IF NOT EXISTS knowledge_base (
  kb_id TEXT PRIMARY KEY,
  subject_key TEXT,
  node_id TEXT,
  category TEXT,
  title TEXT,
  plain_definition TEXT,
  textbook_ref TEXT,
  formula_or_template TEXT,
  trap_comparison TEXT,
  svg_diagram TEXT,
  updated_at TEXT
);`;

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}]/gu, '');
}

function validateSvg(svg, id) {
  const tags = new Set(['svg', 'title', 'desc', 'g', 'rect', 'line', 'polyline', 'path', 'circle', 'text']);
  const attributes = new Set([
    'xmlns', 'viewBox', 'width', 'height', 'role', 'aria-label', 'preserveAspectRatio',
    'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'points', 'd',
    'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray',
    'font-size', 'font-family', 'font-weight', 'text-anchor', 'dominant-baseline',
    'transform', 'opacity', 'fill-opacity', 'stroke-opacity', 'dx', 'dy',
  ]);
  requireThat(svg.startsWith('<svg ') && svg.endsWith('</svg>') &&
    Buffer.byteLength(svg) <= 16_384, `${id} 的内联图根元素或大小无效`);
  const stack = [];
  for (const piece of svg.match(/<[^<>]*>|[^<]+|</gu) ?? []) {
    if (!piece.startsWith('<')) continue;
    const match = /^<(\/?)([a-z]+)([^<>]*?)(\/?)>$/u.exec(piece);
    requireThat(match && tags.has(match[2]), `${id} 使用了不受支持的 SVG 元素`);
    const [, close, tag, rawAttributes, selfClosing] = match;
    if (close) {
      requireThat(!rawAttributes.trim() && !selfClosing && stack.pop() === tag,
        `${id} SVG 元素闭合错误`);
      continue;
    }
    requireThat(tag === 'svg' ? stack.length === 0 : stack.length > 0,
      `${id} SVG 根元素位置错误`);
    let rest = rawAttributes;
    const seen = new Set();
    while (rest.trim()) {
      const attribute = /^\s+([\w-]+)\s*=\s*(?:"([^"&<>]*)"|'([^'&<>]*)')/u.exec(rest);
      requireThat(attribute && attributes.has(attribute[1]) && !seen.has(attribute[1]),
        `${id} 使用了不受支持的 SVG 属性`);
      const [, name, doubleQuoted, singleQuoted] = attribute;
      const value = doubleQuoted ?? singleQuoted;
      seen.add(name);
      rest = rest.slice(attribute[0].length);
      if (name === 'xmlns') {
        requireThat(tag === 'svg' && value === 'http://www.w3.org/2000/svg',
          `${id} SVG 命名空间无效`);
      } else {
        requireThat(!/url\s*\(|javascript:|data:|https?:/iu.test(value),
          `${id} SVG 属性须为内联值`);
      }
    }
    if (!selfClosing) stack.push(tag);
  }
  requireThat(stack.length === 0, `${id} SVG 元素闭合错误`);
}

function readCards() {
  const titles = new Set();
  const definitions = new Set();
  return subjects.flatMap(({ key, file, count }) => {
    const records = JSON.parse(readFileSync(join(folder, `${file}.json`), 'utf8').replace(/^\uFEFF/u, ''));
    requireThat(Array.isArray(records) && records.length === count, `${file} 应有 ${count} 张卡`);
    const cards = records.map((record, index) => {
      const id = `${prefix}${key}_${String(index + 1).padStart(3, '0')}`;
      const card = { svg_diagram: '', ...record, kb_id: id, subject_key: key };
      for (const field of [...contentFields.filter(field =>
        !['svg_diagram', 'trap_comparison'].includes(field)), 'source_url']) {
        requireThat(typeof card[field] === 'string' && card[field].trim(),
          `${id} 的 ${field} 为空`);
      }
      const node = findManualNodeById(card.node_id);
      requireThat(node?.stage === 'senior' && node.subjectKey === key,
        `${id} 的高中目录节点无效: ${card.node_id}`);
      requireThat(!forbidden.test(JSON.stringify(card)), `${id} 含禁用字样或损坏字符`);
      requireThat(key !== 'en' || !listening.test(`${JSON.stringify(card)} ${node.title}`),
        `${id} 涉及英语听力`);
      requireThat([...card.plain_definition].length <= 60, `${id} 的定义超过 60 字`);
      requireThat(/(?:人教|统编)版.+(?:必修|选修).+(?:第\s*\d+(?:\s*[–—－-]\s*\d+)?\s*页|P\s*\d+)/iu.test(card.textbook_ref),
        `${id} 的教材版别、册别或页码缺失`);
      const source = new URL(card.source_url);
      requireThat(source.protocol === 'https:' && !source.username && !source.password,
        `${id} 的教材来源须为 HTTPS 链接`);
      requireThat(Array.isArray(card.trap_comparison) && card.trap_comparison.length > 0,
        `${id} 缺少失分对比`);
      for (const { trap, correct } of card.trap_comparison) {
        requireThat(typeof trap === 'string' && typeof correct === 'string' &&
          trap.trim() && correct.trim() && normalize(trap) !== normalize(correct),
        `${id} 的失分对比须含错误与改法`);
      }
      const title = normalize(card.title);
      const definition = normalize(card.plain_definition);
      requireThat(!titles.has(title) && !definitions.has(definition), `${id} 标题或定义重复`);
      titles.add(title);
      definitions.add(definition);
      requireThat(typeof card.svg_diagram === 'string', `${id} 的 SVG 须为文本`);
      if (card.svg_diagram) validateSvg(card.svg_diagram, id);
      if (key === 'geo' && card.category === '自然地理因果链') {
        requireThat(card.svg_diagram, `${id} 的自然地理因果链缺少过程图`);
      }
      return { ...card, trap_comparison: JSON.stringify(card.trap_comparison) };
    });
    if (key === 'en') {
      requireThat(cards.filter(card => card.category === '话题词根').length === 16,
        '英语须包含 16 张话题词根卡');
    }
    if (key === 'geo') {
      requireThat(cards.filter(card => card.category === '人文区域模板').length === 12,
        '地理须包含 12 张人文区域模板');
      requireThat(cards.some(card => card.category === '自然地理因果链'), '地理缺少自然地理因果链');
    }
    return cards;
  });
}

function quote(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

function payloadColumns(hasSource) {
  return requiredColumns.filter(column => column !== 'updated_at').concat(hasSource ? ['source_url'] : []);
}

function createImport(cards, hasSource) {
  const columns = payloadColumns(hasSource);
  const mutable = columns.slice(1);
  const updates = mutable.map(column => `${column}=excluded.${column}`).join(', ');
  const changed = mutable.map(column => `knowledge_base.${column} IS NOT excluded.${column}`).join(' OR ');
  const inserts = cards.map(card => {
    const catalogNode = `(SELECT node_id FROM manual_nodes WHERE node_id=${quote(card.node_id)}
      AND stage='senior' AND subject_key=${quote(card.subject_key)})`;
    // Abort if the catalog changes between preflight and import.
    const values = columns.map(column => column === 'node_id'
      ? `CASE WHEN ${catalogNode} IS NULL THEN json('missing manual node') ELSE ${catalogNode} END`
      : quote(card[column]));
    return `INSERT INTO knowledge_base (${columns.join(', ')}, updated_at)
VALUES (${values.join(', ')}, datetime('now'))
ON CONFLICT(kb_id) DO UPDATE SET ${updates}, updated_at=excluded.updated_at
WHERE ${changed};`;
  });
  return [schema, ...inserts, ''].join('\n');
}

function checkImport(cards) {
  for (const hasSource of [false, true]) {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec('CREATE TABLE manual_nodes (node_id TEXT PRIMARY KEY, stage TEXT, subject_key TEXT)');
      if (hasSource) {
        db.exec(readFileSync(join(root, 'migrations/20261211_art_kickoff_knowledge.sql'), 'utf8'));
      }
      const addNode = db.prepare('INSERT OR IGNORE INTO manual_nodes VALUES (?, ?, ?)');
      cards.forEach(card => addNode.run(card.node_id, 'senior', card.subject_key));
      const sql = createImport(cards, hasSource);
      db.exec(sql);
      db.exec("UPDATE knowledge_base SET updated_at='2000-01-01 00:00:00'");
      db.exec(sql);
      const preserved = db.prepare("SELECT count(*) AS n FROM knowledge_base WHERE updated_at='2000-01-01 00:00:00'").get();
      requireThat(preserved.n === cards.length, '重新导入相同内容时应保留更新时间');
      const first = cards[0];
      db.prepare("UPDATE knowledge_base SET title='changed' WHERE kb_id=?").run(first.kb_id);
      db.exec(sql);
      const repaired = db.prepare('SELECT title FROM knowledge_base WHERE kb_id=?').get(first.kb_id);
      requireThat(repaired.title === first.title, '重新导入未能修复变更的卡片');
      db.prepare('DELETE FROM manual_nodes WHERE node_id=?').run(first.node_id);
      let rejectedMissingNode = false;
      try {
        db.exec(sql);
      } catch (error) {
        rejectedMissingNode = /malformed JSON/i.test(error.message);
      }
      requireThat(rejectedMissingNode, '目录节点缺失时应拒绝导入');
    } finally {
      db.close();
    }
  }
}

function remote(option, value) {
  const cli = process.env.HUMANITIES_WRANGLER_JS;
  requireThat(cli, '请把 HUMANITIES_WRANGLER_JS 设为本机 Wrangler CLI 的 JavaScript 入口');
  const outputFlags = option === '--command' ? ['--json'] : [];
  const run = spawnSync(process.execPath,
    [cli, 'd1', 'execute', target, '--remote', '--yes', ...outputFlags, option, value], {
      cwd: root,
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      timeout: 240_000,
    });
  requireThat(!run.error && run.status === 0,
    `远端 D1 ${option} 失败: ${run.error?.message ?? run.stderr?.trim() ?? run.status}`);
  // File imports print progress messages, including when Wrangler receives --json.
  // The readback below verifies the committed rows using a separate JSON query.
  if (option === '--file') return;
  const results = JSON.parse(run.stdout.replace(/^\uFEFF/u, ''));
  requireThat(Array.isArray(results) && results.length > 0 &&
    results.every(entry => entry.success), `远端 D1 ${option} 返回失败`);
  return results;
}

function remoteTableColumns() {
  const [info] = remote('--command', "PRAGMA table_info('knowledge_base')");
  if (info.results.length === 0) return [];
  const names = info.results.map(column => column.name);
  requireThat(requiredColumns.every(column => names.includes(column)) &&
    info.results.some(column => column.name === 'kb_id' && column.pk === 1),
  '远端 knowledge_base 缺少必需字段或主键');
  const supported = [...requiredColumns, 'source_url'];
  const extraRequired = info.results.filter(column =>
    column.notnull && column.dflt_value === null && !supported.includes(column.name));
  requireThat(extraRequired.length === 0, '远端 knowledge_base 有未提供的必填字段');
  return names;
}

function audit(cards, names) {
  requireThat(names.length > 0, '远端 knowledge_base 不存在');
  const columns = payloadColumns(names.includes('source_url'));
  const scanFields = names.map(name => `coalesce("${name.replaceAll('"', '""')}",'')`).join('||char(10)||');
  const batch = `substr(k.kb_id,1,${prefix.length})=${quote(prefix)}`;
  const [detail, totals, words] = remote('--command', `
SELECT ${columns.map(column => `k.${column}`).join(', ')}, k.updated_at,
       m.node_id IS NOT NULL AS catalog_match
FROM knowledge_base k
LEFT JOIN manual_nodes m
  ON m.node_id=k.node_id AND m.stage='senior' AND m.subject_key=k.subject_key
WHERE ${batch} ORDER BY k.kb_id;
SELECT subject_key, count(*) AS cards FROM knowledge_base GROUP BY subject_key ORDER BY subject_key;
SELECT count(*) AS rows_with_forbidden_text
FROM knowledge_base
WHERE instr(${scanFields}, char(20860,32844))>0 OR EXISTS (
  SELECT 1 FROM json_tree(CASE WHEN json_valid(trap_comparison) THEN trap_comparison ELSE 'null' END)
  WHERE type='text' AND instr(atom, char(20860,32844))>0
);
`);
  requireThat(detail.results.length === cards.length,
    `远端批次共 ${detail.results.length} 张，应为 ${cards.length} 张`);
  const byId = new Map(cards.map(card => [card.kb_id, card]));
  for (const row of detail.results) {
    const expected = byId.get(row.kb_id);
    requireThat(expected && row.catalog_match === 1 && row.updated_at &&
      columns.every(column => row[column] === expected[column]),
    `远端卡片或目录关联不一致: ${row.kb_id}`);
  }
  const forbiddenRows = words.results[0].rows_with_forbidden_text;
  requireThat(forbiddenRows === 0, `knowledge_base 中有 ${forbiddenRows} 行含禁用字样`);
  return {
    database: target,
    remote: true,
    batch: Object.fromEntries(subjects.map(({ key }) => [
      key, detail.results.filter(row => row.subject_key === key).length,
    ])),
    knowledgeBase: Object.fromEntries(totals.results.map(row => [row.subject_key, row.cards])),
    verifiedRows: detail.results.length,
    forbiddenRows,
  };
}

function apply(cards, names) {
  const nodeIds = [...new Set(cards.map(card => card.node_id))];
  const [nodes] = remote('--command', `SELECT node_id, subject_key FROM manual_nodes
    WHERE stage='senior' AND node_id IN (${nodeIds.map(quote).join(', ')})`);
  const byId = new Map(nodes.results.map(node => [node.node_id, node.subject_key]));
  const missing = cards.filter(card => byId.get(card.node_id) !== card.subject_key);
  requireThat(missing.length === 0,
    `远端目录缺少匹配节点: ${missing.map(card => `${card.kb_id} ${card.node_id}`).join(', ')}`);
  const temp = mkdtempSync(join(folder, '.import-'));
  try {
    const file = join(temp, 'humanities.sql');
    writeFileSync(file, createImport(cards, names.includes('source_url')), 'utf8');
    remote('--file', file);
  } finally {
    rmSync(join(temp, 'humanities.sql'), { force: true });
    rmdirSync(temp);
  }
}

const mode = process.argv[2] ?? '--check';
requireThat(['--check', '--apply', '--verify'].includes(mode) && process.argv.length <= 3,
  '用法: node scripts/kb-humanities/sync.mjs [--check|--apply|--verify]');
const cards = readCards();
checkImport(cards);
if (mode === '--check') {
  console.log(JSON.stringify({
    cards: cards.length,
    nodes: new Set(cards.map(card => card.node_id)).size,
    geographyDiagrams: cards.filter(card => card.subject_key === 'geo' && card.svg_diagram).length,
    subjects: Object.fromEntries(subjects.map(({ key, count }) => [key, count])),
  }, null, 2));
} else {
  const names = remoteTableColumns();
  if (mode === '--apply') apply(cards, names);
  console.log(JSON.stringify(audit(cards, names.length ? names : remoteTableColumns()), null, 2));
}

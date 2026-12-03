import { spawnSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const database = 'mingshi-planning-db';
const directory = new URL('./', import.meta.url);
const batchPrefix = 'kb_stem_v1_';
const groups = [
  ['math', 'math', 90],
  ['phys', 'physics', 60],
  ['chem', 'chemistry', 50],
  ['bio', 'biology', 40],
];
const columns = [
  'kb_id', 'subject_key', 'node_id', 'category', 'title', 'plain_definition',
  'textbook_ref', 'formula_or_template', 'trap_comparison', 'svg_diagram',
  'source_url', 'updated_at',
];
const fields = columns.filter((field) => field !== 'updated_at');
const editable = fields.slice(1);
const indexNames = ['idx_knowledge_base_subject_node', 'idx_knowledge_base_subject_category'];
const forbidden = '\u517c\u804c';
const unexpected = /\u517c\u804c|\ufffd|\u0000/u;
const batchFilter = `kb_id GLOB '${batchPrefix}*'`;
const nextTable = '_kb_stem_v1_next';
const guardTable = '_kb_stem_v1_guard';
const catalogQuery = `SELECT node_id, subject_key, parent_id, node_level, code, title
FROM manual_nodes WHERE stage = 'senior' AND subject_key IN ('math','phys','chem','bio')
ORDER BY subject_key, node_level, sort_order, node_id;`;
const canonicalSql = "lower(replace(replace(replace(sql, char(9), ' '), char(10), ' '), char(13), ' ')) || ' '";
const schemaReferences = ["'knowledge_base '", "'knowledge_base('", "'knowledge_base\"'",
  "'knowledge_base]'", "'knowledge_base' || char(96)"].map((name) => `instr(${canonicalSql}, ${name}) > 0`);
const schemaQuery = `SELECT type, name, tbl_name, sql FROM sqlite_schema
WHERE sql IS NOT NULL AND (tbl_name = 'knowledge_base'
  OR (type IN ('table','view','trigger') AND (${schemaReferences.join(' OR ')})))`;

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

function wrangler(args, { parse = true } = {}) {
  requireValid(process.platform !== 'win32' || process.env.KB_STEM_WRANGLER_JS,
    'Set KB_STEM_WRANGLER_JS to the Wrangler bin/wrangler.js path on Windows.');
  const invocation = process.env.KB_STEM_WRANGLER_JS
    ? [process.execPath, [process.env.KB_STEM_WRANGLER_JS, ...args]]
    : ['npx', ['--no-install', 'wrangler', ...args]];
  const result = spawnSync(...invocation, {
    cwd: fileURLToPath(new URL('../../', directory)), encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024, timeout: 180_000,
  });
  if (result.error) throw result.error;
  requireValid(result.status === 0, (result.stderr || result.stdout).trim() || 'Wrangler failed');
  if (!parse) return;
  const parsed = JSON.parse(result.stdout);
  requireValid(Array.isArray(parsed) && parsed.length && parsed.every((entry) => entry.success),
    'D1 returned an unsuccessful response');
  return parsed;
}

function readRemote(sql) {
  return wrangler(['d1', 'execute', database, '--remote', '--command', sql, '--json']);
}

function sqlText(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

function escapeXml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function modelDiagram(title, formula) {
  const lines = [];
  let line = '';
  let width = 0;
  for (const character of formula) {
    const advance = character.codePointAt(0) > 0xff ? 2 : 1;
    if (width + advance > 58 || character === '\n') {
      lines.push(line);
      line = '';
      width = 0;
    }
    if (character === '\n') continue;
    line += character;
    width += advance;
  }
  if (line) lines.push(line);
  const height = 65 + 21 * lines.length;
  const text = lines.map((part, index) =>
    `<text x="18" y="${59 + index * 21}" fill="#183046" font-size="14">${escapeXml(part)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 ${height}" role="img">
<title>${escapeXml(title)}的解题模型</title><rect width="460" height="${height}" rx="8" fill="#edf6fa"/>
<text x="18" y="29" font-size="16" fill="#12466b">${escapeXml(title)}</text>
<path d="M18 38H442" stroke="#b3ccd8"/>${text}</svg>`;
}

function validateSvg(svg, id) {
  requireValid(/^<svg\b[^>]*\bviewBox\s*=/.test(svg) && svg.endsWith('</svg>')
    && Buffer.byteLength(svg) <= 16_384 && !/<[!?]|\s(?:on\w+|(?:xlink:)?href|style)\s*=|(?:javascript|data):|url\((?!#)/i.test(svg),
  `${id} requires a bounded, self-contained inline SVG`);
  const allowed = new Set(['svg', 'title', 'desc', 'rect', 'defs', 'marker', 'path', 'g', 'text',
    'line', 'polyline', 'polygon', 'circle', 'ellipse', 'tspan']);
  const stack = [];
  for (const [, close, name, end] of svg.matchAll(/<(\/?)([a-z][a-z\d]*)\b([^>]*)>/gi)) {
    requireValid(allowed.has(name) && (close || name !== 'svg' || !stack.length), `${id} invalid SVG element ${name}`);
    if (close) requireValid(stack.pop() === name, `${id} unbalanced SVG element ${name}`);
    else if (!end.endsWith('/')) stack.push(name);
  }
  requireValid(!stack.length, `${id} has an unclosed SVG element`);
  const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) {
    requireValid(ids.has(ref), `${id} SVG has a missing reference ${ref}`);
  }
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function compare(value, id) {
  if (typeof value === 'string') {
    const match = value.match(/^\s*(?:【?正确理解】?)\s*[：:]?\s*(.*?)\s*[｜|；;\n]*\s*(?:【?(?:常见错误陷阱|常见错误|常见陷阱|错误陷阱|易错陷阱|错误)】?)\s*[：:]?\s*(.+)$/s);
    requireValid(match, `${id} has no labeled comparison`);
    value = { correct: match[1], trap: match[2] };
  }
  const rows = Array.isArray(value) ? value : [value];
  const pairs = rows.map((row) => ({ correct: clean(row?.correct), trap: clean(row?.trap) }));
  requireValid(pairs.length && pairs.every(({ correct, trap }) => correct && trap && correct !== trap),
    `${id} has an incomplete comparison`);
  return JSON.stringify(pairs);
}

function loadCards(catalog) {
  const nodes = new Map(catalog.map((node) => [node.node_id, node]));
  return groups.flatMap(([subject, file, expected]) => {
    const input = JSON.parse(readFileSync(new URL(`${file}.json`, directory), 'utf8').replace(/^\uFEFF/, ''));
    requireValid(Array.isArray(input) && input.length === expected, `${file} requires exactly ${expected} cards`);
    const titles = new Set();
    const definitions = new Set();
    return input.map((entry, index) => {
      const id = `${batchPrefix}${subject}_${String(index + 1).padStart(3, '0')}`;
      const card = Object.fromEntries(fields.map((field) => [field, clean(entry[field])]));
      card.kb_id = id;
      card.subject_key = subject;
      card.trap_comparison = compare(entry.trap_comparison, id);
      requireValid(card.svg_diagram || subject !== 'phys', `${id} lacks its physics figure`);
      card.svg_diagram ||= modelDiagram(card.title, card.formula_or_template);
      requireValid(Object.values(card).every((value) => value && !unexpected.test(value.normalize('NFKC'))),
        `${id} has a blank field or prohibited text`);
      requireValid(nodes.get(card.node_id)?.subject_key === subject, `${id} invalid senior node ${card.node_id}`);
      requireValid([...card.plain_definition].length <= 150, `${id} definition exceeds 150 characters`);
      requireValid(/人教.*(?:必修|选择性必修).*\bP\d+/iu.test(card.textbook_ref)
        || /人教.*必修.*第\s*\d+\s*页/u.test(card.textbook_ref),
      `${id} lacks a printed textbook coordinate: ${card.textbook_ref}`);
      requireValid(new URL(card.source_url).protocol === 'https:', `${id} requires an HTTPS textbook source`);
      validateSvg(card.svg_diagram, id);
      for (const [seen, field] of [[titles, 'title'], [definitions, 'plain_definition']]) {
        const key = card[field].normalize('NFKC').replace(/[\p{P}\p{Z}]/gu, '');
        requireValid(!seen.has(key), `${id} duplicated ${field}`);
        seen.add(key);
      }
      return card;
    });
  });
}

function tableSql(name, ifNotExists = false) {
  return `CREATE TABLE ${ifNotExists ? 'IF NOT EXISTS ' : ''}${name} (
  kb_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL CHECK (subject_key IN ('cn','math','en','hist','politics','geo','phys','chem','bio')),
  node_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (length(trim(category)) > 0),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  plain_definition TEXT NOT NULL CHECK (length(trim(plain_definition)) BETWEEN 1 AND 150),
  textbook_ref TEXT NOT NULL CHECK (length(trim(textbook_ref)) > 0),
  formula_or_template TEXT NOT NULL CHECK (length(trim(formula_or_template)) > 0),
  trap_comparison TEXT NOT NULL CHECK (json_valid(trap_comparison)),
  svg_diagram TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);`;
}

function makeSql(cards, schema) {
  const current = schema.find(({ type, name }) => type === 'table' && name === 'knowledge_base');
  const knownCheck = "CHECK (subject_key IN ('cn','math','en','hist','politics','geo'))";
  const rebuild = current?.sql.includes(knownCheck);
  const guard = (test) => `INSERT INTO ${guardTable} VALUES (CASE WHEN ${test} THEN 1 ELSE 0 END);`;
  const indexSql = [
    `CREATE INDEX IF NOT EXISTS ${indexNames[0]} ON knowledge_base(subject_key, node_id, kb_id);`,
    `CREATE INDEX IF NOT EXISTS ${indexNames[1]} ON knowledge_base(subject_key, category, kb_id);`,
  ];
  const statements = [
    `CREATE TABLE ${guardTable} (passed INTEGER NOT NULL CHECK (passed = 1));`,
    guard(current
      ? `(SELECT sql FROM sqlite_schema WHERE type='table' AND name='knowledge_base') IS ${sqlText(current.sql)}`
      : "NOT EXISTS (SELECT 1 FROM sqlite_schema WHERE name='knowledge_base')"),
  ];
  if (rebuild) {
    const dependencies = schema.filter((row) => row !== current);
    requireValid(dependencies.every((row) => row.type === 'index' && indexNames.includes(row.name)),
      'Unexpected dependencies on knowledge_base. Review the migration before importing.');
    const allowed = [current.name, ...dependencies.map((row) => row.name)].map(sqlText).join(', ');
    const list = columns.join(', ');
    statements.push(
      guard(`NOT EXISTS (SELECT 1 FROM (${schemaQuery}) WHERE name NOT IN (${allowed}))`),
      tableSql(nextTable),
      `INSERT INTO ${nextTable} (${list}) SELECT ${list} FROM knowledge_base;`,
      guard(`NOT EXISTS (SELECT ${list} FROM knowledge_base EXCEPT SELECT ${list} FROM ${nextTable})
        AND (SELECT count(*) FROM knowledge_base) = (SELECT count(*) FROM ${nextTable})`),
      'DROP TABLE knowledge_base;',
      `ALTER TABLE ${nextTable} RENAME TO knowledge_base;`,
    );
  }
  statements.push(tableSql('knowledge_base', true), ...indexSql);
  const nodePairs = [...new Map(cards.map((card) => [card.node_id, card.subject_key]))]
    .map((pair) => `(${pair.map(sqlText).join(', ')})`).join(', ');
  statements.push(`WITH wanted(node_id, subject_key) AS (VALUES ${nodePairs})
${guard(`NOT EXISTS (SELECT 1 FROM wanted w LEFT JOIN manual_nodes m
  ON m.node_id=w.node_id AND m.subject_key=w.subject_key AND m.stage='senior'
  WHERE m.node_id IS NULL)`)}`);
  const changes = editable.map((field) => `knowledge_base.${field} IS NOT excluded.${field}`).join(' OR ');
  for (let offset = 0; offset < cards.length; offset += 20) {
    const rows = cards.slice(offset, offset + 20).map((card) =>
      `(${fields.map((field) => sqlText(card[field])).join(', ')})`);
    statements.push(`INSERT INTO knowledge_base (${fields.join(', ')}) VALUES
${rows.join(',\n')}
ON CONFLICT(kb_id) DO UPDATE SET ${editable.map((field) => `${field}=excluded.${field}`).join(', ')},
  updated_at=excluded.updated_at WHERE ${changes};`);
  }
  statements.push(
    guard(`(SELECT count(*) FROM knowledge_base WHERE ${batchFilter}) = ${cards.length}`),
    guard(`NOT EXISTS (SELECT 1 FROM knowledge_base WHERE ${prohibitedWhere()})`),
    `DROP TABLE ${guardTable};`,
  );
  return statements.join('\n\n') + '\n';
}

function prohibitedWhere() {
  return columns.map((field) => `instr(coalesce(${field}, ''), ${sqlText(forbidden)}) > 0`).join(' OR ');
}

function verify(cards) {
  const [data, audit, totals] = readRemote(`SELECT ${columns.join(', ')} FROM knowledge_base
    WHERE ${batchFilter} ORDER BY kb_id;
    SELECT count(*) AS unmatched_nodes FROM knowledge_base k LEFT JOIN manual_nodes m
    ON m.node_id=k.node_id AND m.subject_key=k.subject_key AND m.stage='senior'
    WHERE k.${batchFilter} AND m.node_id IS NULL;
    SELECT subject_key, count(*) AS total, sum(CASE WHEN ${prohibitedWhere()} THEN 1 ELSE 0 END) AS prohibited
    FROM knowledge_base GROUP BY subject_key ORDER BY subject_key;`);
  const actual = new Map(data.results.map((row) => [row.kb_id, row]));
  requireValid(actual.size === cards.length, `D1 returned ${actual.size}, expected ${cards.length} cards`);
  for (const card of cards) {
    const row = actual.get(card.kb_id);
    requireValid(row?.updated_at?.trim() && fields.every((field) => row[field] === card[field]),
      `D1 content mismatch for ${card.kb_id}`);
  }
  requireValid(audit.results[0].unmatched_nodes === 0, 'D1 contains cards without a matching senior directory node');
  requireValid(totals.results.every((row) => row.prohibited === 0), 'Knowledge base contains prohibited text');
  console.log(JSON.stringify({
    database,
    batch: groups.map(([subject, , total]) => ({
      subject, total,
      nodes: new Set(cards.filter((card) => card.subject_key === subject).map((card) => card.node_id)).size,
    })),
    full_table: totals.results.map(({ subject_key, total }) => ({ subject_key, total })),
    blank_batch_fields: 0, unmatched_nodes: 0, prohibited_rows: 0,
  }, null, 2));
}

const action = process.argv[2] ?? 'check';
requireValid(['catalog', 'check', 'apply', 'verify'].includes(action), 'Usage: node import.mjs [catalog|check|apply|verify]');
const [catalog] = readRemote(catalogQuery);
if (action === 'catalog') {
  console.log(JSON.stringify(catalog.results, null, 2));
} else {
  const cards = loadCards(catalog.results);
  if (action === 'verify') {
    verify(cards);
  } else {
    const [schema] = readRemote(schemaQuery);
    const script = makeSql(cards, schema.results);
    if (action === 'check') {
      const { DatabaseSync } = await import('node:sqlite');
      const local = new DatabaseSync(':memory:');
      try {
        local.exec('CREATE TABLE manual_nodes (node_id TEXT PRIMARY KEY, stage TEXT, subject_key TEXT);');
        const add = local.prepare("INSERT INTO manual_nodes VALUES (?, 'senior', ?)");
        for (const node of catalog.results) add.run(node.node_id, node.subject_key);
        for (const item of schema.results) local.exec(item.sql);
        local.exec(script);
        requireValid(local.prepare('SELECT count(*) AS count FROM knowledge_base').get().count === cards.length,
          'SQLite rehearsal card count differs');
        const newSchema = local.prepare(schemaQuery).all();
        local.exec("UPDATE knowledge_base SET updated_at='2000-01-01 00:00:00'");
        local.exec(makeSql(cards, newSchema));
        requireValid(local.prepare("SELECT count(*) AS count FROM knowledge_base WHERE updated_at='2000-01-01 00:00:00'").get().count === cards.length,
          'SQLite rehearsal found a non-idempotent import');
      } finally {
        local.close();
      }
      console.log(`Validated ${cards.length} cards and rehearsed the D1 import in memory.`);
    } else {
      const target = fileURLToPath(new URL(`.import-${process.pid}.sql`, directory));
      writeFileSync(target, script, { flag: 'wx' });
      try {
        // The file importer emits progress text even with --json. Verify the result through a fresh read.
        wrangler(['d1', 'execute', database, '--remote', '--file', target, '--yes', '--json'], { parse: false });
      } finally {
        unlinkSync(target);
      }
      verify(cards);
    }
  }
}

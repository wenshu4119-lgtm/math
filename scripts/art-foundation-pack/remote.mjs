import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify, stripVTControlCharacters } from 'node:util';
import { fileURLToPath } from 'node:url';
import { build, compilePack, prefix, release, sql, summarize } from './build.mjs';

const execFileAsync = promisify(execFile);
const database = 'mingshi-planning-db';
const root = fileURLToPath(new URL('../../', import.meta.url));
const candidatesPerQuery = 26;

function wranglerEntry() {
  if (process.env.ART_PACK_WRANGLER_JS) return process.env.ART_PACK_WRANGLER_JS;
  const require = createRequire(import.meta.url);
  try {
    return join(dirname(require.resolve('wrangler/package.json')), 'bin', 'wrangler.js');
  } catch (error) {
    if (!['MODULE_NOT_FOUND', 'ERR_PACKAGE_PATH_NOT_EXPORTED'].includes(error.code)) throw error;
    throw new Error('Set ART_PACK_WRANGLER_JS to the absolute path of a configured Wrangler installation’s bin/wrangler.js.');
  }
}

const wrangler = wranglerEntry();

async function d1(args) {
  const cli = ['d1', 'execute', database, '--remote', '--json', ...args];
  let stdout;
  try {
    ({ stdout } = await execFileAsync(process.execPath, [wrangler, ...cli], {
      cwd: root, windowsHide: true, maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
      shell: false,
    }));
  } catch (error) {
    let details;
    try {
      const response = JSON.parse(error.stdout).error;
      details = response?.notes?.map((note) => note.text).join(' / ') || response?.text;
    } catch {
      details = error.stderr?.trim();
    }
    throw new Error('Wrangler D1 failed: ' + (details || error.code || 'unknown reason'));
  }
  // Some Wrangler versions render upload progress before the requested JSON.
  const output = stripVTControlCharacters(stdout).replace(/\r/g, '').trim();
  const start = output.startsWith('[') ? 0 : output.lastIndexOf('\n[') + 1;
  const end = output.lastIndexOf('\n]');
  const result = JSON.parse(end >= start ? output.slice(start, end + 2) : output.slice(start));
  assert.ok(Array.isArray(result) && result.length && result.every((entry) => entry.success), 'D1 returned a failed result');
  return result;
}

async function query(statement) {
  for (let attempt = 1; ; attempt++) {
    try {
      const [result] = await d1(['--command', statement]);
      return result.results;
    } catch (error) {
      if (attempt >= 3 || !/internal error|timed? ?out|too many requests|fetch failed/i.test(error.message)) throw error;
      await delay(400 * attempt);
    }
  }
}

function chunks(values, size) {
  const groups = [];
  for (let start = 0; start < values.length; start += size) groups.push(values.slice(start, start + size));
  return groups;
}

async function queryGroups(groups, run) {
  const results = [];
  for (const wave of chunks(groups, 3)) {
    const finished = await Promise.allSettled(wave.map(run));
    const errors = finished.filter((result) => result.status === 'rejected');
    if (errors.length) throw new AggregateError(errors.map(({ reason }) => reason), 'D1 read failed');
    for (const result of finished) results.push(...result.value);
  }
  return results;
}

function exactFields(stored, source, context) {
  for (const [field, value] of Object.entries(source)) {
    assert.equal(stored[field], value, `${context} ${source.q_id}.${field}`);
  }
}

async function preflight(rows) {
  const canonical = new Map(rows.map(({ question, item }) => [item.node_id, question.subject_key]));
  const available = await query(`SELECT node_id, subject_key, stage, node_level FROM manual_nodes
    WHERE node_id IN (${[...canonical.keys()].map(sql).join(', ')});`);
  const matches = new Map(available.map((node) => [node.node_id, node]));
  for (const [nodeId, subject] of canonical) {
    const node = matches.get(nodeId);
    assert.ok(node?.stage === 'senior' && node.subject_key === subject && node.node_level === 3,
      'Missing or mismatched remote manual node ' + nodeId);
  }

  const fields = Object.keys(rows[0].question).join(', ');
  const existing = await queryGroups(chunks(rows, candidatesPerQuery), (group) => {
    const id = group.map(({ question }) => sql(question.q_id)).join(', ');
    const hashes = group.map(({ question }) => sql(question.text_hash)).join(', ');
    const signatures = group.map(({ question }) => sql(question.semantic_sig)).join(', ');
    return query(`SELECT ${fields} FROM question_bank
      WHERE q_id IN (${id}) OR text_hash IN (${hashes}) OR semantic_sig IN (${signatures});`);
  });
  const localIds = new Map(rows.map(({ question }) => [question.q_id, question]));
  const localHashes = new Map(rows.map(({ question }) => [question.text_hash, question.q_id]));
  const localSignatures = new Map(rows.map(({ question }) => [question.semantic_sig, question.q_id]));
  const conflicts = [];
  const known = new Map(existing.map((row) => [row.q_id, row]));
  for (const stored of known.values()) {
    const fingerprintOwner = localHashes.get(stored.text_hash);
    const signatureOwner = localSignatures.get(stored.semantic_sig);
    if (fingerprintOwner && fingerprintOwner !== stored.q_id) conflicts.push(`fingerprint ${fingerprintOwner} / ${stored.q_id}`);
    if (signatureOwner && signatureOwner !== stored.q_id) conflicts.push(`semantic signature ${signatureOwner} / ${stored.q_id}`);
    if (localIds.has(stored.q_id)) exactFields(stored, localIds.get(stored.q_id), 'Remote ID conflict');
  }
  assert.deepEqual(conflicts, [], 'Remote collisions:\n' + conflicts.join('\n'));
  return { canonicalNodes: canonical.size, existingExactRows: [...known.keys()].filter((id) => localIds.has(id)).length };
}

async function verify(rows) {
  const fields = Object.keys(rows[0].question).map((key) => 'q.' + key).join(', ');
  const stored = await queryGroups(chunks(rows, candidatesPerQuery), (group) => query(`SELECT ${fields},
    i.node_id, i.tags, i.week, i.topic, i.process_svg,
    n.stage AS node_stage, n.subject_key AS node_subject, n.node_level
    FROM question_bank q JOIN art_foundation_pack_items i ON i.q_id = q.q_id
    JOIN manual_nodes n ON n.node_id = i.node_id
    WHERE q.q_id IN (${group.map(({ question }) => sql(question.q_id)).join(', ')});`));
  const [totals] = await query(`WITH pack_fingerprints AS MATERIALIZED (
      SELECT text_hash, semantic_sig FROM question_bank WHERE q_id GLOB '${prefix}*'
    ) SELECT
    (SELECT count(*) FROM question_bank WHERE q_id GLOB '${prefix}*') AS questions,
    (SELECT count(*) FROM art_foundation_pack_items WHERE q_id GLOB '${prefix}*') AS metadata,
    (SELECT count(*) FROM question_bank WHERE text_hash IN (SELECT text_hash FROM pack_fingerprints)) AS hashes,
    (SELECT count(*) FROM question_bank WHERE semantic_sig IN (SELECT semantic_sig FROM pack_fingerprints)) AS signatures;`);
  assert.deepEqual(totals, { questions: rows.length, metadata: rows.length, hashes: rows.length, signatures: rows.length },
    'remote batch totals and global fingerprint uniqueness');
  assert.equal(stored.length, rows.length, 'all rows join their metadata and remote nodes');
  const byId = new Map(stored.map((row) => [row.q_id, row]));
  for (const { question, item } of rows) {
    const remote = byId.get(question.q_id);
    assert.ok(remote, 'remote verification missing ' + question.q_id);
    exactFields(remote, question, 'Remote verification');
    exactFields(remote, item, 'Remote metadata verification');
    assert.equal(remote.node_stage, 'senior', question.q_id + ' remote node stage');
    assert.equal(remote.node_subject, question.subject_key, question.q_id + ' remote node subject');
    assert.equal(remote.node_level, 3, question.q_id + ' remote node level');
  }
  const report = { database, total: stored.length, subjects: summarize(rows), verifiedFields: true, remoteConflicts: 0 };
  writeFileSync(new URL('remote-verified.json', release), JSON.stringify(report, null, 2) + '\n');
  return report;
}

const [mode, ...subjects] = process.argv.slice(2);
assert.ok(['preflight', 'write', 'verify'].includes(mode), 'Usage: node remote.mjs preflight|write|verify');
assert.ok(!subjects.length || mode === 'preflight', 'subject filters are for read-only preflight');
if (mode === 'preflight') {
  const rows = await compilePack(subjects.length ? subjects : undefined);
  console.log(JSON.stringify(await preflight(rows), null, 2));
} else {
  const rows = await build();
  if (mode === 'write') {
    const check = await preflight(rows);
    console.log(JSON.stringify({ preflight: check }, null, 2));
    await d1(['--yes', '--file', fileURLToPath(new URL('import.sql', release))]);
  }
  console.log(JSON.stringify(await verify(rows), null, 2));
}

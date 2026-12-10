import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'parsed_output');
const database = 'mingshi-planning-db';
const bucket = 'mingshi-exam-public-images';
const account = 'e790168a5525cfa3180de7a2aea228ab';
const remoteObjects = `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`;
const subjects = ['cn', 'math', 'en', 'hist', 'geo', 'politics'];
const columns = ['item_id', 'subject_key', 'day_index', 'sequence', 'volume', 'chapter',
  'teacher_recite_content', 'student_test_content', 'answers', 'teacher_images', 'student_images', 'answer_mode'];
const jsonColumns = new Set(['answers', 'teacher_images', 'student_images']);
const gates = ['art_100d_v2_pause_insert', 'art_100d_v2_pause_update'];
const prepareSql = 'art_100d_v2_cutover.sql';
const manifestFile = 'art_100d_v2_release_manifest.json';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const run = promisify(execFile);

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

function readJson(file) {
  return JSON.parse(readFileSync(join(output, file), 'utf8'));
}

function writeJson(file, data) {
  writeFileSync(join(output, file), JSON.stringify(data, null, 2) + '\n');
}

function sqlValue(value) {
  if (typeof value === 'number' && Number.isInteger(value)) return String(value);
  requireValid(typeof value === 'string' && !value.includes('\0'), 'SQL contains an invalid value');
  return "'" + value.replaceAll("'", "''") + "'";
}

function expectedColumn(item, column) {
  return jsonColumns.has(column) ? JSON.stringify(item[column]) : item[column];
}

function checkImages(item, edition, images) {
  const content = item[edition === 'teacher' ? 'teacher_recite_content' : 'student_test_content'];
  const references = item[edition + '_images'];
  requireValid(Array.isArray(references), `Invalid image list in ${item.item_id}`);
  for (const [, index] of content.matchAll(/\{\{image:(\d+)\}\}/g)) {
    requireValid(Number(index) > 0 && Number(index) <= references.length, `Missing image reference in ${item.item_id}`);
  }
  for (const link of references) {
    const name = /^https:\/\/(?:art\.)?mrxu\.uk\/api\/v1\/art-100d\/images\/([a-f0-9]{64}\.webp)$/.exec(link)?.[1];
    requireValid(name, `Unexpected media URL in ${item.item_id}`);
    const key = 'art-100d/' + name;
    if (images.has(key)) continue;
    const file = join('images', name);
    const bytes = readFileSync(join(output, file));
    requireValid(bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' &&
      name === sha256(bytes) + '.webp', `Invalid WebP content for ${name}`);
    images.set(key, { key, file, size: bytes.length });
  }
}

function validateItem(item, ids, images) {
  const id = item.item_id;
  requireValid(typeof id === 'string' && /^art100dv2-[a-zA-Z0-9_-]{6,120}$/.test(id) && !ids.has(id), `Invalid or duplicate card ID: ${id}`);
  requireValid(subjects.includes(item.subject_key) && Number.isInteger(item.day_index) && item.day_index >= 1 &&
    item.day_index <= 100 && Number.isInteger(item.sequence) && item.sequence > 0, `Invalid schedule for ${id}`);
  requireValid(['auto', 'manual'].includes(item.answer_mode), `Invalid grading mode for ${id}`);
  for (const content of [item.teacher_recite_content, item.student_test_content]) {
    requireValid(typeof content === 'string' && content.replace(/\{\{(?:blank|image:\d+)\}\}/g, '')
      .replace(/[^\p{L}\p{N}]/gu, '').length >= 4, `Incomplete card context in ${id}`);
  }
  requireValid(!item.student_test_content.includes('默写本条要点'), `Fragment prompt in ${id}`);
  requireValid(Array.isArray(item.answers) && item.answers.every(value => typeof value === 'string' && value.trim() &&
    /[\p{L}\p{N}=<>≤≥≠∈∉∞+−√]/u.test(value.replace(/[①-⑳]/g, ''))), `Empty answer in ${id}`);
  const normalized = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '').trim();
  const heading = normalized(item.chapter);
  requireValid(!heading || item.answers.every(answer => normalized(answer) !== heading), `Card title gives away an answer in ${id}`);
  const blanks = [...item.student_test_content.matchAll(/\{\{blank\}\}/g)].length;
  requireValid(item.answer_mode !== 'auto' || (blanks > 0 && blanks === item.answers.length), `Unmatched blanks in ${id}`);
  checkImages(item, 'teacher', images);
  checkImages(item, 'student', images);
  ids.add(id);
}

function welcomeSample(items) {
  const previous = readJson('art_100d_preview.json').items
    .filter(item => item.subject_key === 'en' && item.sequence >= 174 && item.sequence <= 176);
  const phrases = [/he became a teacher/i, /this is all we have/i, /mountains look more beautiful from a distance/i];
  const repaired = items.find(item => item.subject_key === 'en' && /welcome unit/i.test(item.source?.chapter || item.teacher_recite_content) &&
    phrases.every(phrase => phrase.test(item.teacher_recite_content.replace(/\*\*/g, ''))));
  requireValid(previous.length === 3 && repaired, 'English Welcome Unit 174–176 has no complete replacement card');
  requireValid(repaired.answer_mode === 'auto' &&
    repaired.answers.length >= 3 && /教师/.test(repaired.student_test_content), 'Welcome Unit replacement is missing keyed contextual blanks');
  console.log('\n英语 Book 1 Welcome Unit，旧版题号 174–176');
  for (const card of previous) {
    console.log(`#${card.sequence} ${card.teacher_recite_content}\n学生版 ${card.student_test_content.replaceAll('{{blank}}', '______')}`);
  }
  console.log(`\n重建后的完整知识卡 Day ${repaired.day_index}\n${repaired.chapter}\n\n教师版\n${repaired.teacher_recite_content}`);
  console.log('\n学生版\n' + repaired.student_test_content.replaceAll('{{blank}}', '______'));
  console.log('\n按出现顺序的答案 ' + JSON.stringify(repaired.answers));
  return repaired.item_id;
}

function prepare() {
  const { items } = readJson('art_100d_v2_preview.json');
  requireValid(Array.isArray(items) && items.length >= 600, 'Missing rebuilt course cards');
  const ids = new Set();
  const images = new Map();
  const groups = [];
  const totals = Array(100).fill(0);
  for (const item of items) validateItem(item, ids, images);
  const schedule = subjects.map(subject => {
    const rows = items.filter(item => item.subject_key === subject).sort((a, b) => a.sequence - b.sequence);
    const days = Array.from({ length: 100 }, () => []);
    let lastDay = 0;
    rows.forEach((item, index) => {
      requireValid(item.sequence === index + 1 && item.day_index >= lastDay, `Broken source order in ${subject}`);
      days[item.day_index - 1].push(item.item_id);
      lastDay = item.day_index;
    });
    const counts = days.map(day => day.length);
    const minimum = Math.min(...counts);
    const maximum = Math.max(...counts);
    requireValid(minimum > 0 && maximum - minimum <= 1, `Uneven 100-day distribution for ${subject}: ${minimum}–${maximum}`);
    days.forEach((ids, offset) => {
      totals[offset] += ids.length;
      groups.push({ subject, day: offset + 1, ids });
    });
    return { subject, cards: rows.length, minimum, maximum };
  });
  const welcome = welcomeSample(items);
  const insertions = items.map(item => {
    const values = columns.map(column => sqlValue(expectedColumn(item, column))).join(', ');
    const insert = `INSERT INTO art_100d_items (${columns.join(', ')}) VALUES (${values});`;
    requireValid(Buffer.byteLength(insert) <= 100_000, `SQL statement exceeds D1 size in ${item.item_id}`);
    return insert;
  });
  const statements = ['DELETE FROM art_100d_progress;', 'DELETE FROM art_100d_items;', ...insertions,
    `SELECT CASE WHEN (SELECT COUNT(*) FROM art_100d_items) = ${items.length} AND
      (SELECT COUNT(*) FROM (SELECT 1 FROM art_100d_items GROUP BY day_index, subject_key)) = 600
      THEN 1 ELSE json('art_100d_v2_card_count_mismatch') END;`,
    ...gates.map((gate, index) => `CREATE TRIGGER ${gate} BEFORE ${index === 0 ? 'INSERT' : 'UPDATE'} ON art_100d_progress
      BEGIN SELECT RAISE(ABORT, 'art_100d_release_in_progress'); END;`)];
  const sql = statements.join('\n') + '\n';
  const local = new DatabaseSync(':memory:');
  try {
    local.exec(readFileSync(join(root, 'migrations/20261210_art_100d_universal.sql'), 'utf8'));
    local.exec("INSERT INTO art_100d_enrollments (student_id,start_date) VALUES ('cutover-simulation','2026-12-08');");
    local.exec(sql);
    requireValid(local.prepare('SELECT COUNT(*) AS total FROM art_100d_items').get().total === items.length, 'Local SQL readback mismatch');
    requireValid(local.prepare('SELECT COUNT(*) AS total FROM art_100d_enrollments').get().total === 1, 'Local cutover affected enrollment');
    let blocked = false;
    try {
      local.exec(`INSERT INTO art_100d_progress (student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
        VALUES ('cutover-simulation',1,'cn',1,'[]','green','2026-12-08','2026-12-08');`);
    } catch (error) { blocked = error.message.includes('art_100d_release_in_progress'); }
    requireValid(blocked, 'Old client writes were not blocked during the simulated cutover');
  } finally {
    local.close();
  }
  writeFileSync(join(output, prepareSql), sql);
  const manifest = {
    database, bucket, welcomeItemId: welcome, questionCount: items.length, subjects: schedule,
    dailyMinimum: Math.min(...totals), dailyMaximum: Math.max(...totals), groups,
    images: [...images.values()], sqlSha256: sha256(sql),
    answerModes: Object.fromEntries(['auto', 'manual'].map(mode => [mode, items.filter(item => item.answer_mode === mode).length]))
  };
  writeJson(manifestFile, manifest);
  console.table(schedule);
  console.log(`${items.length} cards across 600 course cells, ${manifest.dailyMinimum}–${manifest.dailyMaximum}/day, ${images.size} WebPs`);
}

async function d1(sql) {
  const { stdout } = await run(process.execPath, [resolveWranglerBin(root), 'd1', 'execute', database,
    '--remote', '--json', '--command', sql], { cwd: root, maxBuffer: 24 * 1024 * 1024 });
  const responses = JSON.parse(stdout);
  requireValid(responses.every(result => result.success), 'D1 command failed');
  return responses.map(result => result.results);
}

async function counts() {
  const [[row]] = await d1(`SELECT
    (SELECT COUNT(*) FROM art_100d_items) AS art100d_items,
    (SELECT COUNT(*) FROM art_100d_progress) AS art100d_progress,
    (SELECT COUNT(*) FROM art_100d_enrollments) AS art100d_enrollments,
    (SELECT COUNT(*) FROM art_120d_questions) AS art120d_questions,
    (SELECT COUNT(*) FROM art_120d_progress) AS art120d_progress,
    (SELECT COUNT(*) FROM art_120d_enrollments) AS art120d_enrollments,
    (SELECT COUNT(*) FROM art_120d_release) AS art120d_release,
    (SELECT COUNT(*) FROM question_bank) AS question_bank,
    (SELECT COUNT(*) FROM knowledge_base) AS knowledge_base,
    (SELECT COUNT(*) FROM art_recitation_bank) AS art_recitation_bank,
    (SELECT COUNT(*) FROM art_recitation_bank WHERE source_type IN ('extracted_d1', 'ai_luna')) AS old_recitation,
    (SELECT COUNT(*) FROM recitation_items) AS recitation_items`);
  return row;
}

async function verify(expectPaused) {
  const baseline = readJson('art_100d_v2_d1_before.json');
  const manifest = readJson(manifestFile);
  const { items } = readJson('art_100d_v2_preview.json');
  const sample = new Map(items.filter(item => [1, 50, 100].includes(item.day_index) || item.item_id === manifest.welcomeItemId)
    .map(item => [item.item_id, item]));
  const [actual, [groups, actualSample, triggerRows]] = await Promise.all([
    counts(),
    d1(`SELECT subject_key, day_index, GROUP_CONCAT(item_id) AS ids FROM art_100d_items GROUP BY subject_key,day_index;
      SELECT ${columns.join(',')} FROM art_100d_items WHERE day_index IN (1,50,100) OR item_id=${sqlValue(manifest.welcomeItemId)};
      SELECT name FROM sqlite_schema WHERE type='trigger' AND name IN (${gates.map(sqlValue).join(',')});`)
  ]);
  for (const key of ['art120d_questions', 'art120d_release', 'question_bank', 'knowledge_base', 'art_recitation_bank',
    'old_recitation', 'recitation_items']) requireValid(actual[key] === baseline[key], `Protected count changed: ${key}`);
  requireValid(actual.art100d_enrollments >= baseline.art100d_enrollments && actual.art120d_enrollments >= baseline.art120d_enrollments &&
    actual.art120d_progress >= baseline.art120d_progress, 'A prior enrollment or 120-day progress row is missing');
  requireValid(actual.art100d_items === manifest.questionCount && groups.length === 600 &&
    (expectPaused ? actual.art100d_progress === 0 && triggerRows.length === gates.length : triggerRows.length === 0),
  'D1 count or cutover guard mismatch');
  const expectedGroups = new Map(manifest.groups.map(group => [`${group.subject}/${group.day}`, group.ids.slice().sort().join(',')]));
  for (const group of groups) {
    requireValid(group.ids.split(',').sort().join(',') === expectedGroups.get(`${group.subject_key}/${group.day_index}`),
      `Wrong cards in ${group.subject_key}/${group.day_index}`);
  }
  requireValid(actualSample.length === sample.size, 'D1 sample size mismatch');
  for (const row of actualSample) {
    const expected = sample.get(row.item_id);
    requireValid(expected && columns.every(column => row[column] === expectedColumn(expected, column)), `D1 sample mismatch in ${row.item_id}`);
  }
  writeJson('art_100d_v2_d1_receipt.json', { database, counts: actual, cells: groups.length, sampleCards: sample.size, expectPaused });
  console.table(actual);
  console.log(`Verified ${actual.art100d_items} card IDs and ${sample.size} complete sample cards across 600 D1 cells.`);
}

async function media() {
  const manifest = readJson(manifestFile);
  const { stdout } = await run(process.execPath, [resolveWranglerBin(root), 'auth', 'token', '--json'], { cwd: root });
  const { token } = JSON.parse(stdout);
  requireValid(typeof token === 'string' && token.length > 0, 'Cloudflare authentication is unavailable');
  const authorization = { Authorization: 'Bearer ' + token };
  async function list() {
    const url = new URL(remoteObjects);
    url.searchParams.set('prefix', 'art-100d/');
    url.searchParams.set('per_page', '1000');
    const result = new Map();
    for (;;) {
      const response = await fetch(url, { headers: authorization, signal: AbortSignal.timeout(45_000) });
      const data = await response.json();
      requireValid(response.ok && data.success && Array.isArray(data.result), `Unable to list installed R2 images: HTTP ${response.status}`);
      for (const object of data.result) result.set(object.key, object.size);
      const cursor = data.result_info?.cursor;
      if (!data.result_info?.is_truncated) return result;
      requireValid(cursor && cursor !== url.searchParams.get('cursor'), 'Invalid R2 pagination cursor');
      url.searchParams.set('cursor', cursor);
    }
  }
  let inventory = await list();
  const pending = manifest.images.filter(image => inventory.get(image.key) !== image.size);
  let next = 0;
  async function upload() {
    while (next < pending.length) {
      const image = pending[next++];
      const bytes = readFileSync(join(output, image.file));
      requireValid(image.key === `art-100d/${sha256(bytes)}.webp`, 'Image file changed after validation');
      for (let attempt = 0; ; attempt++) {
        const response = await fetch(remoteObjects + '/' + image.key, {
          method: 'PUT', body: bytes, headers: { ...authorization, 'Content-Type': 'image/webp',
            'Cache-Control': 'public, max-age=31536000, immutable' }, signal: AbortSignal.timeout(45_000)
        });
        await response.body?.cancel();
        if (response.ok) break;
        if (attempt === 3 || (response.status < 500 && response.status !== 429)) {
          throw new Error(`Image upload failed for ${image.key}: HTTP ${response.status}`);
        }
        const retryAfter = Number(response.headers.get('Retry-After'));
        await delay(Math.max(retryAfter * 1000 || 0, 600 * 2 ** attempt));
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, upload));
  if (pending.length) inventory = await list();
  const missing = manifest.images.filter(image => inventory.get(image.key) !== image.size);
  requireValid(missing.length === 0, `${missing.length} course images did not match R2`);
  writeJson('art_100d_v2_r2_receipt.json', { bucket, verified: manifest.images.length, uploaded: pending.length });
  console.log(`Verified ${manifest.images.length} R2 objects (${pending.length} new).`);
}

switch (process.argv[2]) {
  case '--snapshot-d1': {
    const baseline = await counts();
    writeJson('art_100d_v2_d1_before.json', baseline);
    console.table(baseline);
    break;
  }
  case '--verify-paused': await verify(true); break;
  case '--verify-d1': await verify(false); break;
  case '--upload-media': await media(); break;
  default: prepare();
}

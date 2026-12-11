import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'parsed_output');
const database = 'mingshi-planning-db';
const stemBucket = 'mingshi-exam-public-images';
const solutionBucket = 'mingshi-art-quiz-private';
const account = 'e790168a5525cfa3180de7a2aea228ab';
const subjects = ['cn', 'math', 'en', 'physics', 'chemistry', 'biology', 'hist', 'politics'];
const dayCount = 120;
const columns = [
  'question_id', 'subject_key', 'day_index', 'sequence', 'module', 'stem', 'options', 'answer',
  'analysis', 'images', 'solution_images', 'grading_mode', 'source'
];
const jsonColumns = new Set(['options', 'images', 'solution_images', 'source']);
const imagePattern = /^art-120d\/([a-f0-9]{64}\.webp)$/;
const sha256 = value => createHash('sha256').update(value).digest('hex');
const run = promisify(execFile);

function r2Url(bucket) {
  return `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`;
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function readJson(filename) {
  return JSON.parse(readFileSync(join(output, filename), 'utf8'));
}

function writeJson(filename, data) {
  const path = join(output, filename);
  writeFileSync(path + '.tmp', JSON.stringify(data, null, 2) + '\n');
  renameSync(path + '.tmp', path);
}

function sqlValue(question, column) {
  const value = jsonColumns.has(column) ? JSON.stringify(question[column]) : question[column];
  if (typeof value === 'number') return String(value);
  check(typeof value === 'string' && !value.includes('\0'), `Invalid ${column} in ${question.question_id}`);
  return "'" + value.replaceAll("'", "''") + "'";
}

function prepare({ writeOutputs = true } = {}) {
  const source = readJson('art_120d_questions.json');
  const questions = Array.isArray(source) ? source : source.questions;
  const rows = new Map(subjects.map(subject => [subject, []]));
  const images = new Map();
  const ids = new Set();
  const grading = { choice: 0, exact: 0, rubric: 0 };
  check(Array.isArray(questions), 'Missing questions array');
  for (const question of questions) {
    const { question_id: id, subject_key: subject, day_index: day, sequence, grading_mode: mode } = question;
    check(typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(id) && !ids.has(id), `Invalid or duplicate question ID: ${id}`);
    check(rows.has(subject) && Number.isInteger(day) && day >= 1 && day <= dayCount &&
      Number.isInteger(sequence) && sequence > 0, `Invalid schedule for ${id}`);
    check(typeof question.stem === 'string' && question.stem.trim() && typeof question.answer === 'string' && question.answer.trim(),
      `Missing paired stem or standard answer in ${id}`);
    check(question.source && typeof question.source === 'object' && !Array.isArray(question.source), `Invalid source in ${id}`);
    check(Object.hasOwn(grading, mode) && Array.isArray(question.options), `Invalid grading mode or options in ${id}`);
    if (mode === 'choice') {
      const keys = question.options.map(option => typeof option === 'string' ? /^[A-Z]/.exec(option)?.[0] : option?.key);
      const answerKeys = question.answer.match(/[A-Z]/g) || [];
      check(answerKeys.length && answerKeys.every(key => keys.includes(key)) &&
        new Set(keys).size === keys.length, `Choice answer is not an option in ${id}`);
    }
    check(Array.isArray(question.images) && Array.isArray(question.solution_images), `Invalid image arrays in ${id}`);
    for (const [role, pictures] of [['stem', question.images], ['solution', question.solution_images]]) {
      for (const image of pictures) {
        const filename = imagePattern.exec(image?.key)?.[1];
        check(filename, `Invalid R2 image key in ${id}`);
        const existing = images.get(image.key);
        if (existing) {
          check(existing.role === role, `R2 image reused in both stem and solution: ${filename}`);
          continue;
        }
        const file = join('art_120d_images', filename);
        const bytes = readFileSync(join(output, file));
        check(bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' &&
          filename === sha256(bytes) + '.webp', `Invalid WebP checksum: ${filename}`);
        images.set(image.key, { key: image.key, role, file, size: bytes.length });
      }
    }
    ids.add(id);
    grading[mode] += 1;
    rows.get(subject).push(question);
  }
  const clearedDays = [];
  const schedule = [...rows].map(([subject, items]) => {
    const daily = Array.from({ length: dayCount }, () => []);
    let lastDay = 0;
    items.sort((a, b) => a.sequence - b.sequence).forEach((question, index) => {
      check(question.sequence === index + 1 && question.day_index >= lastDay, `Sequence or order gap: ${question.question_id}`);
      lastDay = question.day_index;
      daily[question.day_index - 1].push(question.question_id);
    });
    const counts = daily.map(day => day.length);
    const minimum = Math.min(...counts);
    const maximum = Math.max(...counts);
    check(maximum - minimum <= 1 && minimum > 0, `Incomplete or uneven 120-day schedule: ${subject} ${minimum}–${maximum}`);
    daily.forEach((ids, index) => clearedDays.push({
      subject_key: subject, day_index: index + 1, question_count: ids.length, ids
    }));
    return { subject, questions: items.length, minimum, maximum };
  });
  const update = columns.slice(1).map(column => `${column}=excluded.${column}`).join(', ');
  const sql = [...rows.values()].flat().map(question => {
    const values = columns.map(column => sqlValue(question, column)).join(', ');
    const insert = `INSERT INTO art_120d_questions (${columns.join(', ')}) VALUES (${values}) ON CONFLICT(question_id) DO UPDATE SET ${update};`;
    check(Buffer.byteLength(insert) <= 100_000, `D1 SQL statement too large: ${question.question_id}`);
    return insert;
  }).join('\n') + '\n';
  const manifest = {
    database, buckets: { stem: stemBucket, solution: solutionBucket },
    questionCount: questions.length, subjectDayCount: clearedDays.length, schedule, grading,
    sqlSha256: sha256(sql), days: clearedDays, images: [...images.values()].sort((a, b) => a.key.localeCompare(b.key))
  };
  if (writeOutputs) {
    writeFileSync(join(output, 'art_120d_import.sql'), sql);
    writeJson('art_120d_release_manifest.json', manifest);
    console.table(schedule);
    console.log(`${questions.length} questions, ${images.size} WebP objects, ${Buffer.byteLength(sql)} SQL bytes`);
  }
  return manifest;
}

async function authorization() {
  const wrangler = resolveWranglerBin(root);
  const { stdout } = await run(process.execPath, [wrangler, 'auth', 'token', '--json'], { cwd: root });
  const { token } = JSON.parse(stdout);
  check(typeof token === 'string' && token.length > 0, 'No current Wrangler authorization');
  return `Bearer ${token}`;
}

async function remoteQuery(sql) {
  const argv = [resolveWranglerBin(root), 'd1', 'execute', database, '--remote', '--json', '--command', sql];
  const { stdout } = await run(process.execPath, argv, { cwd: root, maxBuffer: 16 * 1024 * 1024 });
  const [result] = JSON.parse(stdout);
  check(result?.success && Array.isArray(result.results), 'D1 readback failed');
  return result.results;
}

async function protectedCounts() {
  const [counts] = await remoteQuery(`SELECT
    (SELECT COUNT(*) FROM question_bank) AS question_bank,
    (SELECT COUNT(*) FROM knowledge_base) AS knowledge_base,
    (SELECT COUNT(*) FROM art_recitation_bank) AS art_recitation_bank,
    (SELECT COUNT(*) FROM art_recitation_bank WHERE source_type IN ('extracted_d1','ai_luna')) AS original_recitation,
    (SELECT COUNT(*) FROM recitation_items) AS recitation_items,
    (SELECT COUNT(*) FROM art_100d_items) AS art_100d_items`);
  return counts;
}

async function verifyD1() {
  const manifest = readJson('art_120d_release_manifest.json');
  const source = readJson('art_120d_questions.json');
  const baseline = readJson('art_120d_d1_before.json');
  const samples = new Map((Array.isArray(source) ? source : source.questions)
    .filter(question => [1, 60, 120].includes(question.day_index)).map(question => [question.question_id, question]));
  const baseSubjects = subjects.map(subject => `'${subject}'`).join(',');
  const [counts, groups, sampleRows] = await Promise.all([
    protectedCounts(),
    remoteQuery(`SELECT subject_key, day_index, COUNT(*) AS question_count, GROUP_CONCAT(question_id) AS ids
      FROM art_120d_questions WHERE subject_key IN (${baseSubjects}) GROUP BY subject_key, day_index`),
    remoteQuery(`SELECT ${columns.join(',')} FROM art_120d_questions
      WHERE subject_key IN (${baseSubjects}) AND day_index IN (1,60,120)`)
  ]);
  for (const [table, count] of Object.entries(baseline)) {
    check(counts[table] === count, `Protected row count changed: ${table}: ${count} → ${counts[table]}`);
  }
  const expectedGroups = new Map(manifest.days.map(day => [`${day.subject_key}/${day.day_index}`, day]));
  check(groups.length === expectedGroups.size, 'D1 subject/day group count differs from the local manifest');
  for (const group of groups) {
    const key = `${group.subject_key}/${group.day_index}`;
    const expected = expectedGroups.get(key);
    check(expected?.question_count === group.question_count &&
      expected.ids.slice().sort().join(',') === group.ids.split(',').sort().join(','), `D1 question IDs differ for ${key}`);
  }
  check(samples.size === sampleRows.length, 'D1 sample day row count differs from the local dataset');
  for (const row of sampleRows) {
    const expected = samples.get(row.question_id);
    check(expected && columns.every(column => row[column] === (jsonColumns.has(column) ? JSON.stringify(expected[column]) : expected[column])),
      `D1 sample content differs for ${row.question_id}`);
  }
  writeJson('art_120d_d1_receipt.json', {
    database, protectedCounts: counts, questionCount: manifest.questionCount, subjectDayCount: groups.length, sampleRows: sampleRows.length
  });
  console.table(counts);
  console.log(`Verified ${manifest.questionCount} question IDs across ${groups.length} D1 cells, plus complete contents of ${sampleRows.length} sample rows.`);
}

async function listObjects(auth, bucket) {
  const objects = new Map();
  const url = new URL(r2Url(bucket));
  url.searchParams.set('prefix', 'art-120d/');
  url.searchParams.set('per_page', '1000');
  do {
    const response = await fetch(url, { headers: { Authorization: auth }, signal: AbortSignal.timeout(45_000) });
    const data = await response.json();
    check(response.ok && data.success && Array.isArray(data.result), `Cannot list R2 objects: HTTP ${response.status}`);
    for (const object of data.result) objects.set(object.key, object.size);
    const cursor = data.result_info?.cursor;
    if (!cursor) {
      check(data.result_info?.is_truncated !== true, 'R2 omitted its continuation cursor');
      return objects;
    }
    check(cursor !== url.searchParams.get('cursor'), 'R2 returned the same pagination cursor');
    url.searchParams.set('cursor', cursor);
  } while (true);
}

async function uploadBucket(images, auth, bucket, existing) {
  const queue = images.filter(image => {
    if (!existing.has(image.key)) return true;
    check(existing.get(image.key) === image.size, `Unexpected byte size for existing object ${image.key}`);
    return false;
  });
  let next = 0;
  let saved = images.length - queue.length;
  let pausedUntil = 0;
  const failures = [];

  async function send(image) {
    const body = readFileSync(join(output, image.file));
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const pause = pausedUntil - Date.now();
      if (pause > 0) await delay(pause);
      try {
        const response = await fetch(`${r2Url(bucket)}/${image.key}`, {
          method: 'PUT', body, signal: AbortSignal.timeout(45_000),
          headers: { Authorization: auth, 'Content-Type': 'image/webp',
            'Cache-Control': bucket === solutionBucket ? 'private, no-store' : 'public, max-age=31536000, immutable' }
        });
        if (response.ok) {
          await response.body?.cancel();
          return '';
        }
        await response.body?.cancel();
        if (response.status === 429) {
          const retry = Number(response.headers.get('Retry-After')) || 60;
          pausedUntil = Math.max(pausedUntil, Date.now() + retry * 1000);
        } else if (response.status < 500 || attempt === 11) {
          return `HTTP ${response.status}`;
        }
      } catch (error) {
        if (attempt === 11) return error.message;
      }
      await delay(Math.min(15_000, 600 * 2 ** attempt));
    }
    return 'R2 request rate limit did not clear';
  }

  async function drain() {
    while (next < queue.length) {
      const image = queue[next++];
      const error = await send(image);
      if (error) failures.push({ key: image.key, error });
      else if (++saved % 100 === 0) console.log(`${bucket}: ${saved}/${images.length}`);
    }
  }

  if (queue.length) {
    const first = queue[next++];
    const error = await send(first);
    check(!error, `Cannot upload R2 object ${first.key}: ${error}`);
    saved += 1;
    await Promise.all(Array.from({ length: 8 }, drain));
  }
  const final = await listObjects(auth, bucket);
  return { objects: final, failures };
}

async function verifyR2(manifest, auth, write = false) {
  const stems = manifest.images.filter(image => image.role === 'stem');
  const solutions = manifest.images.filter(image => image.role === 'solution');
  const [publicBefore, privateBefore] = await Promise.all([listObjects(auth, stemBucket), listObjects(auth, solutionBucket)]);
  const verifyIsolation = (publicObjects, privateObjects) => {
    check(solutions.every(image => !publicObjects.has(image.key)),
      'A known solution image is present in the public bucket. Resolve the overlap before release.');
    check(stems.every(image => !privateObjects.has(image.key)),
      'A known stem image is present in the answer bucket. Resolve the overlap before release.');
  };
  verifyIsolation(publicBefore, privateBefore);

  const publicResult = write ? await uploadBucket(stems, auth, stemBucket, publicBefore) : { objects: publicBefore, failures: [] };
  const privateResult = write ? await uploadBucket(solutions, auth, solutionBucket, privateBefore) : { objects: privateBefore, failures: [] };
  verifyIsolation(publicResult.objects, privateResult.objects);
  const receipts = [[stemBucket, stems, publicResult], [solutionBucket, solutions, privateResult]].map(([bucket, images, result]) => {
    const missing = images.filter(image => result.objects.get(image.key) !== image.size).map(image => image.key);
    return { bucket, verified: images.length - missing.length, expected: images.length, missing, failures: result.failures };
  });
  if (write) writeJson('art_120d_r2_receipt.json', { buckets: receipts });
  for (const { bucket, expected, verified, missing } of receipts) {
    console.log(`${bucket}: verified ${verified}/${expected} R2 WebP objects by key and byte size.`);
    check(missing.length === 0, `R2 verification failed for ${bucket}: ${missing.length} missing or incorrect-size objects`);
  }
}

if (process.argv.includes('--snapshot-d1')) {
  const counts = await protectedCounts();
  writeJson('art_120d_d1_before.json', counts);
  console.table(counts);
} else if (process.argv.includes('--check-d1')) {
  await verifyD1();
} else if (process.argv.includes('--check-r2')) {
  await verifyR2(prepare({ writeOutputs: false }), await authorization());
} else {
  const manifest = prepare();
  if (process.argv.includes('--upload-images')) await verifyR2(manifest, await authorization(), true);
}

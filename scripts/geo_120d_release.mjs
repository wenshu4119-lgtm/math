import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'parsed_output');
const database = 'mingshi-planning-db';
const account = 'e790168a5525cfa3180de7a2aea228ab';
const databaseId = '4efffa98-afe9-43bd-b6ba-96613f57a81b';
const publicBucket = 'mingshi-exam-public-images';
const answerBucket = 'mingshi-art-quiz-private';
const columns = ['question_id', 'subject_key', 'day_index', 'sequence', 'module', 'stem', 'options', 'answer',
  'analysis', 'images', 'solution_images', 'grading_mode', 'source'];
const jsonColumns = new Set(['options', 'images', 'solution_images', 'source']);
const imageKey = /^art-120d\/([a-f0-9]{64}\.webp)$/;
const kinds = new Set(['choice', 'exact', 'rubric']);
const protectedTables = ['question_bank', 'art_100d_items', 'knowledge_textbook_lesson_guides', 'art_mock_papers'];
const migrations = ['migrations/20261210_geo_120d.sql'];
const run = promisify(execFile);
const sha = value => createHash('sha256').update(value).digest('hex');

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function write(name, value) {
  const path = join(output, name);
  writeFileSync(path + '.tmp', value);
  renameSync(path + '.tmp', path);
}

function writeJson(name, value) {
  write(name, JSON.stringify(value, null, 2) + '\n');
}

function safeText(value, allowEmpty = false) {
  return typeof value === 'string' && !value.includes('\0') && (allowEmpty || value.trim());
}

function literal(value) {
  if (Number.isInteger(value)) return String(value);
  check(safeText(value, true), '导入记录包含无效 SQL 字符');
  return "'" + value.replaceAll("'", "''") + "'";
}

async function fileHash(path) {
  const hash = createHash('sha256');
  for await (const block of createReadStream(path)) hash.update(block);
  return hash.digest('hex');
}

function prepare(data, sourceSha256) {
  const questions = data.questions;
  check(Array.isArray(questions) && questions.length >= 120, '缺少可覆盖 120 天的已配对地理题目');
  const publicAssets = new Map();
  const answerAssets = new Map();
  const countByDay = Array.from({ length: 120 }, () => 0);
  const modes = { choice: 0, exact: 0, rubric: 0 };
  const seen = new Set();
  let lastDay = 0;
  let lastPosition = 0;

  function imagesFor(images, target, question) {
    check(Array.isArray(images), `图片字段无效 ${question}`);
    for (const image of images) {
      const key = typeof image === 'string' ? image : image?.key;
      const filename = imageKey.exec(key)?.[1];
      check(filename, `图片对象键无效 ${question}`);
      if (target.has(key)) continue;
      const file = join(output, 'geo_120d_images', filename);
      const imageFile = readFileSync(file);
      check(imageFile.toString('ascii', 0, 4) === 'RIFF' && imageFile.toString('ascii', 8, 12) === 'WEBP' &&
        filename === sha(imageFile) + '.webp', `WebP 校验失败 ${filename}`);
      target.set(key, { key, file, size: imageFile.length });
    }
  }

  function checkReferences(text, images, id) {
    for (const match of text.matchAll(/\{\{image:(\d+)\}\}/gu)) {
      const index = Number(match[1]);
      check(index >= 1 && index <= images.length, `正文引用了不存在的图片 ${id}`);
    }
  }

  const normalized = questions.map((question, index) => {
    const { question_id: id, subject_key: subject, day_index: day, sequence, module, stem, options, answer, analysis,
      images, solution_images: solutions, grading_mode: mode, source } = question;
    check(typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(id) && !seen.has(id), `题目标识重复或格式无效 ${id}`);
    check(subject === 'geo' && sequence === index + 1 && Number.isInteger(day) && day >= lastDay && day >= 1 && day <= 120,
      `地理排期或题号不连续 ${id}`);
    check(safeText(module) && safeText(stem) && safeText(answer) && safeText(analysis, true) &&
      kinds.has(mode) && Array.isArray(options) && source && typeof source === 'object' && !Array.isArray(source),
    `源题、配对答案或出处无效 ${id}`);
    const { chapter, point, printed_number: printedNumber, question_pdf_pages: questionPages, answer_pdf_pages: answerPages } = source;
    check([chapter, point, printedNumber].every(value => Number.isInteger(value) && value > 0) && chapter <= 20 &&
      point < 20 && printedNumber < 100, `缺少可审计的印刷章节和题号 ${id}`);
    const position = chapter * 2000 + point * 100 + printedNumber;
    check(position > lastPosition, `解析条目未保持印刷章节和题号次序 ${id}`);
    check(Array.isArray(questionPages) && questionPages.length && questionPages.every(page => Number.isInteger(page) && page >= 6 && page <= 180) &&
      Array.isArray(answerPages) && answerPages.length && answerPages.every(page => Number.isInteger(page) && page >= 183 && page <= 303),
    `题册或答案的 PDF 页码无法核验 ${id}`);
    if (mode === 'choice') {
      const keys = options.map(option => typeof option === 'string' ? /^\s*([A-H])(?=[.、．\s]|$)/u.exec(option)?.[1] : option?.key);
      check(keys.length >= 2 && keys.every(key => /^[A-H]$/.test(key)) && new Set(keys).size === keys.length &&
        /^[A-H]+$/.test(answer) && new Set(answer).size === answer.length && [...answer].every(key => keys.includes(key)),
      `客观题标准答案或选项无效 ${id}`);
    }
    imagesFor(images, publicAssets, id);
    imagesFor(solutions, answerAssets, id);
    checkReferences(stem, images, id);
    checkReferences(answer + '\n' + analysis, solutions, id);
    seen.add(id);
    countByDay[day - 1]++;
    lastDay = day;
    lastPosition = position;
    modes[mode]++;
    return columns.map(column => jsonColumns.has(column) ? JSON.stringify(question[column]) : question[column]);
  });

  const dayTotals = { min: Math.min(...countByDay), max: Math.max(...countByDay) };
  // Multiple questions may share a printed source block. Do not require an artificial
  // exact count per day, but reject missing days or obviously imbalanced split plans.
  check(dayTotals.min >= 1 && dayTotals.max - dayTotals.min <= 6, `不满足连续均匀的 120 天排期 ${JSON.stringify(dayTotals)}`);
  for (const key of publicAssets.keys()) check(!answerAssets.has(key), `同一内容同时被标记为题图和答案图 ${key}`);
  check(publicAssets.size > 0 && answerAssets.size > 0, '缺少题目或答案原图');
  const statements = normalized.map(row => {
    const sql = `INSERT INTO art_120d_questions(${columns.join(',')}) VALUES(${row.map(literal).join(',')});`;
    check(Buffer.byteLength(sql) < 100_000, `题目超出 D1 单语句容量 ${row[0]}`);
    return sql;
  });
  const dataSha256 = sha(JSON.stringify(normalized));
  statements.push(`INSERT INTO art_geo_120d_release(id,question_count,day_count,source_sha256,data_sha256)
    VALUES(1,${normalized.length},120,${literal(sourceSha256)},${literal(dataSha256)});`);
  return { normalized, dataSha256, sourceSha256, statements, countByDay, dayTotals, modes, publicAssets, answerAssets };
}

async function wrangler(args) {
  const { stdout } = await run(process.execPath, [resolveWranglerBin(root), ...args], {
    cwd: root, windowsHide: true, maxBuffer: 8 * 1024 * 1024
  });
  return stdout;
}

async function getAuthorization() {
  const { token } = JSON.parse(await wrangler(['auth', 'token', '--json']));
  check(typeof token === 'string' && token.length > 0, 'Wrangler 没有有效的生产认证');
  return `Bearer ${token}`;
}

async function authorizedFetch(session, url, options = {}) {
  const header = session.header;
  const request = token => fetch(url, { ...options, headers: { ...options.headers, Authorization: token },
    signal: AbortSignal.timeout(45_000) });
  const response = await request(header);
  if (response.status !== 401) return response;
  await response.body?.cancel();
  if (session.header === header) {
    session.refresh ??= getAuthorization().then(token => { session.header = token; }).finally(() => { session.refresh = null; });
    await session.refresh;
  }
  return request(session.header);
}

async function query(authorization, sql, params = []) {
  const response = await authorizedFetch(authorization, `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${databaseId}/query`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sql, params })
  });
  const payload = await response.json();
  check(response.ok && payload.success && payload.result?.[0]?.success && Array.isArray(payload.result[0].results),
    `生产 D1 查询失败 HTTP ${response.status} ${payload.errors?.[0]?.code || ''}`);
  return payload.result[0].results;
}

async function readQuestions(auth, geo) {
  const questions = [];
  let cursor = '';
  for (;;) {
    const rows = await query(auth, `SELECT ${columns.join(',')} FROM art_120d_questions
      WHERE subject_key${geo ? '=' : '<>'}'geo' AND question_id>? ORDER BY question_id LIMIT 220`, [cursor]);
    for (const row of rows) questions.push(columns.map(column => row[column]));
    if (rows.length < 220) return questions;
    check(rows.at(-1).question_id !== cursor, '生产 D1 题库分页未前进');
    cursor = rows.at(-1).question_id;
  }
}

async function preserved(auth) {
  const oldQuestions = await readQuestions(auth, false);
  const [counts] = await query(auth, `SELECT ${protectedTables.map(table => `(SELECT COUNT(*) FROM ${table}) AS ${table}`).join(',')}`);
  const [baseRelease] = await query(auth, 'SELECT * FROM art_120d_release WHERE id=1');
  check(oldQuestions.length === 3473 && new Set(oldQuestions.map(row => row[1])).size === 8, '生产八科基础题基线并非预期的 3,473 道');
  check(baseRelease?.question_count === 3473 && baseRelease.subject_day_count === 960, '生产八科发布标记有变化');
  return { counts, baseRelease, questions: oldQuestions.length, questionSha256: sha(JSON.stringify(oldQuestions)) };
}

function r2Url(bucket) {
  return `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`;
}

async function listObjects(auth, bucket) {
  const url = new URL(r2Url(bucket));
  url.searchParams.set('prefix', 'art-120d/');
  url.searchParams.set('per_page', '1000');
  const objects = new Map();
  const cursors = new Set();
  for (;;) {
    const response = await authorizedFetch(auth, url);
    const payload = await response.json();
    check(response.ok && payload.success && Array.isArray(payload.result), `R2 目录读取失败 ${bucket} HTTP ${response.status}`);
    for (const item of payload.result) objects.set(item.key, item.size);
    const cursor = payload.result_info?.cursor;
    if (payload.result_info?.is_truncated === false) return objects;
    if (!cursor) {
      check(payload.result_info?.is_truncated !== true, `R2 未返回续页游标 ${bucket}`);
      return objects;
    }
    check(!cursors.has(cursor), `R2 分页游标循环 ${bucket}`);
    cursors.add(cursor);
    url.searchParams.set('cursor', cursor);
  }
}

async function put(auth, bucket, asset, limits) {
  const body = readFileSync(asset.file);
  const url = `${r2Url(bucket)}/${asset.key}`;
  let reason;
  for (let attempt = 0; attempt < 8; attempt++) {
    const pause = limits.until - Date.now();
    if (pause > 0) await delay(pause);
    let retryAfter = 0;
    try {
      const response = await authorizedFetch(auth, url, { method: 'PUT', body,
        headers: { 'Content-Type': 'image/webp',
          'Cache-Control': bucket === answerBucket ? 'private, no-store' : 'public, max-age=31536000, immutable' } });
      await response.body?.cancel();
      if (response.ok) return;
      reason = `HTTP ${response.status}`;
      if (response.status < 500 && response.status !== 429) break;
      if (response.status === 429) {
        const value = response.headers.get('Retry-After');
        retryAfter = Math.min(60_000, Number(value) * 1000 || Math.max(0, Date.parse(value) - Date.now()) || 45_000);
        limits.until = Math.max(limits.until, Date.now() + retryAfter);
      }
    } catch (error) {
      reason = error.message;
    }
    if (attempt < 7) await delay(Math.min(60_000, Math.max(retryAfter, 800 * 2 ** attempt)));
  }
  throw new Error(`R2 上传失败 ${bucket}/${asset.key} ${reason}`);
}

async function putBucket(auth, bucket, assets, before, limits) {
  const queue = [];
  for (const asset of assets.values()) {
    if (!before.has(asset.key)) queue.push(asset);
    else check(before.get(asset.key) === asset.size, `拒绝覆盖已有的不同大小对象 ${bucket}/${asset.key}`);
  }
  console.log(`${bucket}: 已存在 ${assets.size - queue.length}/${assets.size}，待上传 ${queue.length}`);
  let index = 0;
  let uploaded = 0;
  async function drain() {
    while (index < queue.length) {
      const asset = queue[index++];
      await put(auth, bucket, asset, limits);
      if (++uploaded % 100 === 0) console.log(`${bucket} ${uploaded}/${queue.length}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, queue.length) }, drain));
  const remote = await listObjects(auth, bucket);
  check([...assets.values()].every(asset => remote.get(asset.key) === asset.size), `R2 对象键或大小回读错误 ${bucket}`);
  console.log(`${bucket}: 已回读 ${assets.size}/${assets.size}`);
  return remote;
}

async function uploadAssets(auth, manifest) {
  const [publicBefore, privateBefore] = await Promise.all([listObjects(auth, publicBucket), listObjects(auth, answerBucket)]);
  check([...manifest.answerAssets.keys()].every(key => !publicBefore.has(key)), '发现拟入库的答案图已存在于公有桶');
  const limits = { until: 0 };
  const [publicAfter] = await Promise.all([
    putBucket(auth, publicBucket, manifest.publicAssets, publicBefore, limits),
    putBucket(auth, answerBucket, manifest.answerAssets, privateBefore, limits)
  ]);
  check([...manifest.answerAssets.keys()].every(key => !publicAfter.has(key)), '答案图片出现在公有桶');
}

const oldIndexesAndTriggers = ['idx_art_120d_questions_day', 'idx_art_120d_due_review', 'art_120d_quiz_insert_guard',
  'art_120d_quiz_update_guard', 'art_120d_quiz_insert_sync', 'art_120d_quiz_update_sync'];

async function migrationState(auth) {
  const objects = await query(auth, `SELECT name,type,tbl_name,sql FROM sqlite_master WHERE
    tbl_name IN ('art_120d_questions','art_120d_progress','art_geo_120d_release') AND sql IS NOT NULL`);
  const known = objects.filter(item => item.type !== 'table').map(item => item.name).sort();
  check(JSON.stringify(known) === JSON.stringify(oldIndexesAndTriggers.toSorted()), '艺考基础题索引或触发器已发生变化，无法确认迁移范围');
  if (objects.some(item => item.name === 'art_geo_120d_release')) {
    return (await query(auth, 'SELECT question_count,data_sha256,source_sha256 FROM art_geo_120d_release WHERE id=1'))[0] ?? {};
  }
  const dependents = await query(auth, `SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL
    AND tbl_name NOT IN ('art_120d_questions','art_120d_progress')
    AND (lower(sql) LIKE '%art_120d_questions%' OR lower(sql) LIKE '%art_120d_progress%')`);
  check(!dependents.length, '已有其他架构对象引用旧基础题表，无法执行独立迁移');
  const shape = await query(auth, "SELECT name FROM pragma_table_info('art_120d_questions') ORDER BY cid");
  check(JSON.stringify(shape.map(col => col.name)) === JSON.stringify(columns), '旧基础题列结构已发生变化');
  const oldProgress = await query(auth, "SELECT name FROM pragma_table_info('art_120d_progress') ORDER BY cid");
  check(oldProgress.map(col => col.name).join(',') ===
    'student_id,day_index,subject_key,total,wrong_ids,light,version,graded_on,last_attempt_on,review_open_on,submission_hash,attempt_count,last_submission_json,wrong_item_ids_json',
  '旧基础题作答进度列结构已发生变化');
  return null;
}

async function layoutStatements(auth, manifest, priorRelease) {
  const live = await readQuestions(auth, true);
  live.sort((a, b) => a[3] - b[3]);
  check(live.length === manifest.normalized.length && sha(JSON.stringify(live)) === priorRelease.data_sha256,
    '地理当前内容与原发布记录不一致，不能自动修正图片边界');
  const allowed = new Set(['stem', 'images', 'source']);
  const sourceFields = new Set(['question_regions_normalized', 'question_pdf_pages', 'question_printed_pages', 'ocr_shared_material']);
  const statements = [];
  const allowFields = columns.map((name, index) => allowed.has(name) ? index : -1).filter(index => index >= 0);
  const marker = `EXISTS(SELECT 1 FROM art_geo_120d_release WHERE id=1 AND data_sha256=${literal(priorRelease.data_sha256)})`;
  manifest.normalized.forEach((row, index) => {
    const previous = live[index];
    const changed = columns.filter((_, field) => row[field] !== previous[field]);
    if (!changed.length) return;
    check(changed.every(field => allowed.has(field)), `图片修正只能变更题图和题面出处 ${row[0]}`);
    const previousSource = JSON.parse(previous[columns.indexOf('source')]);
    const currentSource = JSON.parse(row[columns.indexOf('source')]);
    for (const key of new Set([...Object.keys(previousSource), ...Object.keys(currentSource)])) {
      check(sourceFields.has(key) || JSON.stringify(previousSource[key]) === JSON.stringify(currentSource[key]),
        `图片修正包含无关的出处变更 ${row[0]}:${key}`);
    }
    const target = `question_id=${literal(row[0])} AND subject_key='geo'`;
    const assignments = allowFields.map(field => `${columns[field]}=${literal(row[field])}`);
    const unchanged = allowFields.map(field => `${columns[field]}=${literal(previous[field])}`).join(' AND ');
    statements.push(`UPDATE art_120d_questions SET ${assignments.join(',')}
      WHERE ${target} AND ${marker} AND ${unchanged};`,
    `INSERT INTO art_geo_120d_layout_check SELECT CASE WHEN EXISTS(SELECT 1 FROM art_120d_questions
      WHERE ${target} AND ${assignments.join(' AND ')}) THEN 1 ELSE 0 END;`);
  });
  check(statements.length > 0, '没有发现需要修正的题面图片');
  const repairs = statements.length / 2;
  statements.unshift('CREATE TABLE art_geo_120d_layout_check (intact INTEGER NOT NULL CHECK (intact=1));');
  statements.push(`UPDATE art_geo_120d_release SET data_sha256=${literal(manifest.dataSha256)} WHERE id=1 AND ${marker};`);
  statements.push('DROP TABLE art_geo_120d_layout_check;');
  return { repairs, sql: statements.join('\n') + '\n' };
}

async function apply(manifest, layoutOnly = false) {
  const auth = { header: await getAuthorization() };
  const priorRelease = await migrationState(auth);
  if (layoutOnly) check(priorRelease?.source_sha256 === manifest.sourceSha256, '无法核验图片修正对应的原始发布或 PDF');
  if (priorRelease && !layoutOnly) check(priorRelease.data_sha256 === manifest.dataSha256 &&
    priorRelease.source_sha256 === manifest.sourceSha256, '线上已有不同的地理发布记录');
  const layout = layoutOnly && priorRelease.data_sha256 !== manifest.dataSha256
    ? await layoutStatements(auth, manifest, priorRelease) : null;
  const before = await preserved(auth);
  await uploadAssets(auth, manifest);
  if (!priorRelease) {
    const schema = migrations.map(path => readFileSync(join(root, path), 'utf8')).join('\n');
    write('geo_120d_import.sql', schema + '\n' + manifest.statements.join('\n') + '\n');
    await wrangler(['d1', 'execute', database, '--remote', '--yes', '--file', join(output, 'geo_120d_import.sql')]);
  } else if (layout) {
    write('geo_120d_layout_patch.sql', layout.sql);
    await wrangler(['d1', 'execute', database, '--remote', '--yes', '--file', join(output, 'geo_120d_layout_patch.sql')]);
  }
  const [actual, after, release] = await Promise.all([
    readQuestions(auth, true), preserved(auth), migrationState(auth)
  ]);
  actual.sort((a, b) => a[3] - b[3]);
  check(actual.length === manifest.normalized.length && sha(JSON.stringify(actual)) === manifest.dataSha256,
    '地理 D1 回读内容与已验证预览不一致');
  check(JSON.stringify(before) === JSON.stringify(after), '生产八科题库内容散列、原发布标记或受保护表行数变化');
  check(release?.data_sha256 === manifest.dataSha256 && release?.source_sha256 === manifest.sourceSha256,
    '地理发布记录与 D1 数据不一致');
  writeJson('geo_120d_release_receipt.json', {
    database, publicBucket, answerBucket, geographyQuestions: actual.length, days: manifest.countByDay,
    modes: manifest.modes, publicImages: manifest.publicAssets.size, privateSolutionImages: manifest.answerAssets.size,
    dataSha256: manifest.dataSha256, sourceSha256: manifest.sourceSha256, preservedBefore: before, preservedAfter: after,
    ...(layout ? { correctedQuestionCrops: layout.repairs, priorDataSha256: priorRelease.data_sha256 } : {})
  });
  console.log(`生产 D1 已逐字段回读 ${actual.length} 道地理题，旧八科 3,473 道题的内容散列一致。`);
}

async function main(args) {
  if (args.includes('--preflight')) {
    const auth = { header: await getAuthorization() };
    const release = await migrationState(auth);
    const baseline = await preserved(auth);
    writeJson('geo_120d_baseline.json', { database, existingGeoRelease: release, ...baseline });
    console.log(`生产结构核对通过，旧八科题数 ${baseline.questions}，内容 SHA-256 ${baseline.questionSha256}`);
    return;
  }
  const value = option => args.find(item => item.startsWith(option + '='))?.slice(option.length + 1);
  const previewPath = resolve(value('--preview') ?? join(output, 'geo_120d_preview.json'));
  const sourcePath = resolve(value('--source') ?? 'D:/53基础题地理.pdf');
  const sourceSha256 = await fileHash(sourcePath);
  const preview = JSON.parse(readFileSync(previewPath, 'utf8').replace(/^\uFEFF/, ''));
  const manifest = prepare(preview, sourceSha256);
  writeJson('geo_120d_release_manifest.json', { database, previewPath, sourceSha256, dataSha256: manifest.dataSha256,
    questions: manifest.normalized.length, schedule: manifest.countByDay, modes: manifest.modes,
    publicImages: manifest.publicAssets.size, privateSolutionImages: manifest.answerAssets.size });
  console.log(`地理 ${manifest.normalized.length} 题，120 天（每天 ${manifest.dayTotals.min}–${manifest.dayTotals.max} 题），` +
    `${manifest.publicAssets.size} 张题图，${manifest.answerAssets.size} 张答案图。`);
  const publication = ['--remote', '--upload-only', '--layout-only'].filter(flag => args.includes(flag));
  check(publication.length <= 1, '请选择仅上传 R2、完整发布或题面修正');
  if (args.includes('--remote') || args.includes('--layout-only')) await apply(manifest, args.includes('--layout-only'));
  else if (args.includes('--upload-only')) await uploadAssets({ header: await getAuthorization() }, manifest);
  else write('geo_120d_seed.sql', manifest.statements.join('\n') + '\n');
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(String(error.message).split(/\r?\n/u, 1)[0]);
  process.exitCode = 1;
}

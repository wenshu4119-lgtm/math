import { execFile } from 'node:child_process';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'parsed_output');
const database = 'mingshi-planning-db';
const bucket = 'mingshi-exam-public-images';
const account = 'e790168a5525cfa3180de7a2aea228ab';
const databaseId = '4efffa98-afe9-43bd-b6ba-96613f57a81b';
const migration = join(root, 'migrations', '20261210_art_mock_papers.sql');
const imagePrefix = 'jinkaojuan/';
const imageKey = /^jinkaojuan\/([a-f0-9]{64}\.webp)$/;
const protectedObject = /^jinkaojuan\/private\/[a-f0-9]{64}\.bin$/;
const identifier = /^[a-zA-Z0-9_.:-]{1,128}$/;
const subjects = ['cn', 'math', 'en', 'hist', 'geo', 'politics', 'phys', 'chem', 'bio'];
const types = new Set(['group', 'single', 'multiple', 'fill', 'subjective']);
const protectedTables = ['question_bank', 'art_100d_items', 'art_120d_questions', 'art_120d_release',
  'knowledge_textbook_lesson_guides', 'knowledge_base', 'knowledge_base_docs', 'manual_nodes'];
const r2 = new URL(`https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`);
const d1 = `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${databaseId}/query`;
const run = promisify(execFile);
const checksum = input => createHash('sha256').update(input).digest('hex');

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function write(filename, body) {
  mkdirSync(output, { recursive: true });
  const path = join(output, filename);
  writeFileSync(path + '.tmp', body);
  renameSync(path + '.tmp', path);
}

function writeJson(filename, body) {
  write(filename, JSON.stringify(body, null, 2) + '\n');
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
}

async function wrangler(args) {
  const { stdout } = await run(process.execPath, [resolveWranglerBin(root), ...args], {
    cwd: root,
    maxBuffer: 48 * 1024 * 1024
  });
  return stdout;
}

async function query(sql, destination = '--remote') {
  const response = JSON.parse(await wrangler(['d1', 'execute', database, destination, '--json', '--command', sql]));
  ensure(response.length === 1 && response[0].success, 'D1 查询失败');
  return response[0].results;
}

async function snapshot() {
  const projections = protectedTables.map(table => `(SELECT COUNT(*) FROM ${table}) AS ${table}`);
  return (await query(`SELECT ${projections.join(', ')}`))[0];
}

function scopeKey(region) {
  return region.normalize('NFKC').replace(/\s+/g, '')
    .replace(/^(?:新课标|新高考|全国新课标|全国新高考)(?=[I12一二])/u, '全国')
    .replace(/([全国])1(?=卷)/u, '$1I').replace(/([全国])2(?=卷)/u, '$1II')
    .replace(/([全国])一(?=卷)/u, '$1I').replace(/([全国])二(?=卷)/u, '$1II');
}

function normalizeText(text) {
  return (text || '').normalize('NFKC').toLowerCase()
    .replace(/^\s*\d{1,3}[.、)．]\s*/u, '')
    .replace(/[\s\p{P}]/gu, '');
}

function catalogMatcher(catalog) {
  if (!catalog) return null;
  const nodes = new Map(catalog.nodes.map(node => [node.node_id, node.subject_key]));
  const byPaper = new Map();
  for (const item of catalog.questions) {
    const stem = normalizeText(item.stem_text);
    if (stem.length < 24 || nodes.get(item.manual_node_id) !== item.subject_key) continue;
    for (const region of item.paper_region.split(/[/／]/u)) {
      const key = `${item.subject_key}/${item.paper_year}/${scopeKey(region)}`;
      const group = byPaper.get(key) || [];
      group.push({ stem, nodeId: item.manual_node_id });
      byPaper.set(key, group);
    }
  }
  return (paper, question) => {
    const supplied = question.nodeIds || [];
    ensure(Array.isArray(supplied) && supplied.every(id => nodes.get(id) === paper.subject),
      `考点与科目不符 ${question.id}`);
    if (supplied.length) return [...new Set(supplied)];
    const key = `${paper.subject}/${paper.year}/${scopeKey(paper.region)}`;
    const stem = normalizeText(question.stem);
    if (stem.length < 24) return [];
    const matches = new Set((byPaper.get(key) || []).filter(item => {
      if (item.stem === stem) return true;
      const min = Math.min(item.stem.length, stem.length);
      const max = Math.max(item.stem.length, stem.length);
      return min >= 36 && min / max >= 0.8 && (item.stem.includes(stem) || stem.includes(item.stem));
    }).map(item => item.nodeId));
    return matches.size === 1 ? [...matches] : [];
  };
}

async function captureCatalog() {
  const nodes = await query("SELECT node_id,subject_key,title FROM manual_nodes WHERE stage='senior' AND node_level=3 ORDER BY node_id");
  const questions = [];
  for (const subject of subjects) {
    questions.push(...await query(`SELECT q_id,subject_key,paper_year,paper_region,manual_node_id,stem_text
      FROM question_bank WHERE stage='senior' AND subject_key='${subject}' AND is_variant=0
      AND paper_year BETWEEN '2021' AND '2025' AND COALESCE(manual_node_id,'')<>''
      AND COALESCE(paper_region,'')<>'' ORDER BY q_id`));
  }
  writeJson('jinkaojuan_d1_catalog.json', { database, nodes, questions });
  console.log(`只读导出 ${nodes.length} 个高中考点、${questions.length} 道带来源与考点的 2021–2025 题库记录。`);
}

function literal(value) {
  if (value === null) return 'NULL';
  if (Number.isFinite(value)) return String(value);
  ensure(typeof value === 'string' && !value.includes('\0'), 'SQL 字段包含无效字符或类型');
  return "'" + value.replaceAll("'", "''") + "'";
}

function statement(table, columns, values) {
  const sql = `INSERT INTO ${table}(${columns.join(',')}) VALUES(${values.map(literal).join(',')}) ON CONFLICT DO NOTHING;`;
  ensure(Buffer.byteLength(sql) < 100_000, `记录超出 D1 语句长度 ${values[0]}`);
  return sql;
}

function compile(preview, catalog, overrides) {
  ensure(Array.isArray(preview.papers), '预览文件缺少 papers 数组');
  const papers = new Map();
  const assets = new Map();
  const studentAssets = new Set();
  const sql = [];
  const summary = [];
  const errors = [];
  const match = catalogMatcher(catalog);

  function registerImages(entries, selectedAssets) {
    ensure(Array.isArray(entries), '图片字段必须为数组');
    return entries.map(value => {
      const key = typeof value === 'string' ? value : value?.key;
      const filename = imageKey.exec(key)?.[1];
      ensure(filename, `图片键无效 ${key}`);
      if (!assets.has(key) && !selectedAssets.has(key)) {
        const path = join(output, 'jinkaojuan_images', filename);
        const data = readFileSync(path);
        ensure(data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' &&
          filename === checksum(data) + '.webp', `WebP 校验失败 ${key}`);
        selectedAssets.set(key, { key, path, length: data.length });
      }
      return key;
    });
  }

  for (const paper of preview.papers) {
    ensure(paper?.id && !papers.has(paper.id), `预览包含重复或无标识的试卷 ${paper?.id}`);
    papers.set(paper.id, paper);
  }
  for (const paper of overrides?.papers || []) {
    const key = item => `${item.subject}/${item.year}/${scopeKey(item.region)}`;
    for (const prior of papers.values()) {
      if (key(prior) === key(paper)) papers.delete(prior.id);
    }
    papers.set(paper.id, paper);
  }

  for (const paper of papers.values()) {
    try {
      ensure(identifier.test(paper.id) && subjects.includes(paper.subject) && Number.isInteger(paper.year) &&
        paper.year >= 2021 && paper.year <= 2025, '试卷标识、学科或年份无效');
      ensure(typeof paper.region === 'string' && paper.region.trim() && typeof paper.title === 'string' && paper.title.trim(),
        '缺少卷区或标题');
      const ready = paper.status === 'ready';
      const points = paper.totalPoints ?? 0;
      const duration = paper.durationMinutes ?? 0;
      ensure(Number.isFinite(points) && points >= 0 && Number.isInteger(duration) && duration >= 0 && duration <= 360,
        '试卷分值或时长无效');
      const selectedAssets = new Map();
      const studentPages = registerImages(paper.studentPages ?? [], selectedAssets);
      const answerPages = registerImages(paper.answerPages ?? [], selectedAssets);
      const studentKeys = new Set(studentPages);
      const questions = [];
      const questionIds = new Set();
      let maxPoints = 0;
      let mapped = 0;
      ensure(Array.isArray(paper.questions), '缺少 questions 数组');
      for (const question of paper.questions) {
        const kind = question.kind;
        const id = question.id;
        const number = String(question.number ?? '').trim();
        const score = question.points ?? 0;
        const stem = question.stem ?? '';
        const choices = question.choices ?? [];
        const answer = question.answer ?? null;
        const explanation = question.explanation ?? '';
        const grading = question.grading ?? {};
        ensure(identifier.test(id) && !questionIds.has(id) && number && types.has(kind) && Number.isFinite(score) &&
          score >= 0 && typeof stem === 'string' && Array.isArray(choices) && typeof explanation === 'string' &&
          grading && typeof grading === 'object' && !Array.isArray(grading),
        `题目编号、题型、原文或分值无效 ${id}`);
        const images = registerImages(question.images ?? [], selectedAssets);
        const solutions = registerImages(question.solutionImages ?? [], selectedAssets);
        for (const key of images) studentKeys.add(key);
        if (ready && kind === 'group') ensure(score === 0 && (stem.trim() || images.length), `共用材料内容或分值无效 ${id}`);
        if (ready && kind !== 'group') {
          ensure(score > 0 && (stem.trim() || images.length) &&
            ((typeof answer === 'string' && answer.trim()) || (Array.isArray(answer) && answer.length &&
              answer.every(value => typeof value === 'string' && value.trim()))), `缺少正文、答案或分值 ${id}`);
          if (kind === 'single' || kind === 'multiple') {
            const keys = choices.map(choice => typeof choice === 'string' ? /^[A-H](?=[.．、\s]|$)/u.exec(choice)?.[0] : choice?.key);
            const selected = Array.isArray(answer) ? answer : answer.toUpperCase().split(/[\s,，、;/]+/u).flatMap(value => [...value]);
            ensure(keys.length >= 2 && keys.every(key => /^[A-H]$/.test(key)) && new Set(keys).size === keys.length &&
              selected.length >= (kind === 'single' ? 1 : 2) && (kind !== 'single' || selected.length === 1) &&
              selected.every(key => keys.includes(key)) && new Set(selected).size === selected.length, `客观题选项与答案不匹配 ${id}`);
          }
        }
        ensure(!question.nodeIds?.length || match, `需要 D1 考点目录核验 ${id}`);
        const nodeIds = match ? match(paper, question) : [];
        if (nodeIds.length) mapped++;
        questionIds.add(id);
        maxPoints += score;
        questions.push(statement('art_mock_paper_questions', ['paper_id', 'question_id', 'position', 'question_number',
          'parent_number', 'section', 'kind', 'points', 'stem', 'choices_json', 'answer_json', 'explanation',
          'node_ids_json', 'images_json', 'solution_images_json', 'grading_json'], [paper.id, id, questions.length + 1, number, String(question.parentNumber ?? ''),
          question.section ?? '', kind, score, stem, JSON.stringify(choices), JSON.stringify(answer), explanation,
          JSON.stringify(nodeIds), JSON.stringify(images), JSON.stringify(solutions), JSON.stringify(grading)]));
      }
      if (ready) ensure(questions.length > 0 && points > 0 && duration > 0 && Math.abs(points - maxPoints) < 0.0001,
        '试卷总分与小题分值合计不一致');
      const source = { ...(paper.source ?? {}), status: paper.status ?? 'needs_review', issues: paper.issues ?? [] };
      sql.push(statement('art_mock_papers', ['paper_id', 'year', 'region', 'subject_key', 'title', 'total_points',
        'duration_minutes', 'published', 'source_json', 'student_pages_json', 'answer_pages_json'], [paper.id, paper.year,
        paper.region, paper.subject, paper.title, points, duration, Number(ready), JSON.stringify(source),
        JSON.stringify(studentPages), JSON.stringify(answerPages)]), ...questions);
      for (const [key, value] of selectedAssets) assets.set(key, value);
      for (const key of studentKeys) studentAssets.add(key);
      summary.push({ id: paper.id, title: paper.title, status: ready ? 'ready' : 'needs_review',
        questions: questions.length, mapped, studentPages: studentPages.length, answerPages: answerPages.length });
    } catch (error) {
      errors.push({ id: paper.id, title: paper.title, error: error.message });
    }
  }
  return { sql: sql.join('\n') + '\n', summary, errors,
    assets: [...assets.values()].map(asset => ({ ...asset, protected: !studentAssets.has(asset.key) })) };
}

async function listImages(auth) {
  const url = new URL(r2);
  url.searchParams.set('prefix', imagePrefix);
  const found = new Map();
  const cursors = new Set();
  while (true) {
    const response = await fetch(url, { headers: { Authorization: auth }, signal: AbortSignal.timeout(45_000) });
    ensure(response.ok, `无法读取 R2 图片目录（HTTP ${response.status}）`);
    const data = await response.json();
    ensure(data.success && Array.isArray(data.result), 'R2 图片目录响应无效');
    for (const object of data.result) found.set(object.key, object.size);
    const cursor = data.result_info?.cursor;
    if (!cursor) return found;
    ensure(!cursors.has(cursor), 'R2 分页游标重复');
    cursors.add(cursor);
    url.searchParams.set('cursor', cursor);
  }
}

async function authorize() {
  const { token } = JSON.parse(await wrangler(['auth', 'token', '--json']));
  ensure(typeof token === 'string' && token, 'Wrangler 会话不可用');
  return `Bearer ${token}`;
}

async function ensureSolutionKeys(assets, auth) {
  if (!assets.some(asset => asset.protected)) return assets;
  const previous = await query('SELECT asset_key,object_key,key_base64,plaintext_size FROM art_mock_solution_assets');
  const known = new Map(previous.map(item => [item.asset_key, item]));
  const additions = [];
  const objects = assets.map(asset => {
    if (!asset.protected) {
      ensure(!known.has(asset.key), `图片已登记为仅答案可见 ${asset.key}`);
      return asset;
    }
    const data = readFileSync(asset.path);
    const record = known.get(asset.key);
    const key = record ? Buffer.from(record.key_base64, 'base64') : randomBytes(32);
    ensure(key.length === 32 && (!record || record.plaintext_size === data.length), `答案图片密钥记录无效 ${asset.key}`);
    // Each immutable WebP has its own AES key. Deriving the nonce from the asset ID makes
    // retries recreate the same encrypted object, while different plaintext uses a new key.
    const iv = createHash('sha256').update(asset.key).digest().subarray(0, 12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const bytes = Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]);
    const name = `${imagePrefix}private/${checksum(bytes)}.bin`;
    if (record) ensure(record.object_key === name, `答案图片加密校验失败 ${asset.key}`);
    else additions.push([asset.key, name, key.toString('base64'), data.length]);
    return { ...asset, key: name, length: bytes.length, bytes };
  });

  await upload(objects, auth);
  for (let start = 0; start < additions.length; start += 20) {
    const batch = additions.slice(start, start + 20);
    const response = await fetch(d1, {
      method: 'POST', signal: AbortSignal.timeout(45_000),
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: `INSERT INTO art_mock_solution_assets(asset_key,object_key,key_base64,plaintext_size)
        VALUES ${batch.map(() => '(?,?,?,?)').join(',')} ON CONFLICT(asset_key) DO NOTHING`, params: batch.flat() })
    });
    const result = await response.json();
    ensure(response.ok && result.success, `无法登记 D1 答案图片（HTTP ${response.status}）`);
  }
  if (additions.length) {
    const rows = await query('SELECT asset_key,object_key FROM art_mock_solution_assets');
    const byKey = new Map(rows.map(item => [item.asset_key, item.object_key]));
    ensure(additions.every(([key, name]) => byKey.get(key) === name), 'D1 答案图片登记与上传对象不一致');
  }
  return objects;
}

async function upload(assets, auth) {
  if (!assets.length) return;
  const prior = await listImages(auth);
  const missing = assets.filter(asset => prior.get(asset.key) !== asset.length);
  let next = 0;
  let uploaded = assets.length - missing.length;

  async function push(asset) {
    const body = asset.bytes ?? readFileSync(asset.path);
    const type = asset.protected ? 'application/octet-stream' : 'image/webp';
    let reason;
    for (let attempt = 0; attempt < 6; attempt++) {
      let retryAfter = 0;
      try {
        const response = await fetch(`${r2}/${asset.key}`, {
          method: 'PUT', body, signal: AbortSignal.timeout(45_000),
          headers: { Authorization: auth, 'Content-Type': type, 'Cache-Control': 'private, max-age=0, no-store' }
        });
        await response.body?.cancel();
        if (response.ok) return;
        reason = `HTTP ${response.status}`;
        if (response.status < 500 && response.status !== 429) break;
        retryAfter = Number(response.headers.get('Retry-After')) * 1000 || 0;
      } catch (error) {
        reason = error.message;
      }
      if (attempt < 5) await delay(Math.min(60_000, Math.max(retryAfter, 1000 * 2 ** attempt)));
    }
    throw new Error(`R2 上传失败 ${asset.key}: ${reason}`);
  }

  if (missing.length) {
    await push(missing[next++]);
    uploaded++;
    await Promise.all(Array.from({ length: Math.min(4, missing.length - 1) }, async () => {
      while (next < missing.length) {
        await push(missing[next++]);
        if (++uploaded % 100 === 0) console.log(`R2 ${uploaded}/${assets.length}`);
      }
    }));
  }
  const final = await listImages(auth);
  ensure(assets.every(asset => final.get(asset.key) === asset.length), 'R2 回读图片键或文件长度不符');
}

async function removeLegacyRawSolutions() {
  const auth = await authorize();
  const before = await listImages(auth);
  const records = await query('SELECT asset_key,object_key,plaintext_size FROM art_mock_solution_assets');
  const stemAssets = await query(`SELECT DISTINCT j.value AS key FROM art_mock_papers p,json_each(p.student_pages_json) j
    UNION SELECT j.value AS key FROM art_mock_paper_questions q,json_each(q.images_json) j`);
  const publicKeys = new Set(stemAssets.map(row => row.key));
  const removable = records.filter(asset => before.has(asset.asset_key) && !publicKeys.has(asset.asset_key));
  for (const asset of removable) {
    ensure(imageKey.test(asset.asset_key) && protectedObject.test(asset.object_key) &&
      before.get(asset.object_key) === asset.plaintext_size + 28 && before.get(asset.asset_key) === asset.plaintext_size,
    `旧答案图片替换核验失败 ${asset.asset_key}`);
    const response = await fetch(`${r2}/${asset.asset_key}`, {
      method: 'DELETE', signal: AbortSignal.timeout(45_000), headers: { Authorization: auth }
    });
    await response.body?.cancel();
    ensure(response.ok, `移除旧答案对象失败 ${asset.asset_key}（HTTP ${response.status}）`);
  }
  const after = await listImages(auth);
  ensure(removable.every(asset => !after.has(asset.asset_key)), '部分旧答案对象仍可读取');
  console.log(`已清理 ${removable.length} 个本次试导入写下的明文答图。`);
}

async function apply(target, manifest, importPath) {
  const remote = target === '--remote';
  const before = remote ? await snapshot() : null;
  const options = ['d1', 'execute', database, target, '--json', '--yes', '--file'];
  const expected = new Map(manifest.papers.map(paper => [paper.id, paper]));
  await wrangler([...options, migration]);
  if (remote && manifest.assets.length) {
    const auth = await authorize();
    if (manifest.assets.some(asset => asset.protected)) await ensureSolutionKeys(manifest.assets, auth);
    else await upload(manifest.assets, auth);
  }
  await wrangler([...options, importPath]);
  const rows = await query(`SELECT p.paper_id,p.published,COUNT(q.question_id) AS questions
    FROM art_mock_papers p LEFT JOIN art_mock_paper_questions q ON q.paper_id=p.paper_id GROUP BY p.paper_id`, target);
  const verified = rows.filter(row => expected.has(row.paper_id));
  ensure(verified.length === expected.size && verified.every(row => expected.get(row.paper_id).questions === row.questions),
    'D1 回读试卷数或题数与导入清单不一致');
  const after = remote ? await snapshot() : null;
  if (before) ensure(protectedTables.every(table => before[table] === after[table]), '回读时存量行数出现变化');
  writeJson(remote ? 'jinkaojuan_d1_receipt.json' : 'jinkaojuan_local_receipt.json', {
    database, bucket, before, after, papers: verified, r2Objects: remote ? manifest.assets.length : 0,
    protectedR2Objects: remote ? manifest.assets.filter(asset => asset.protected).length : 0,
    migration: '20261210_art_mock_papers.sql', sqlSha256: manifest.sqlSha256
  });
  console.log(`${target} 已回读 ${verified.length} 套，学生开放 ${verified.filter(row => row.published).length} 套。`);
}

async function main(args) {
  if (args.includes('--clean-raw-solutions')) return removeLegacyRawSolutions();
  if (args.includes('--snapshot')) {
    const counts = await snapshot();
    writeJson('jinkaojuan_d1_before.json', counts);
    console.table(counts);
    return;
  }
  if (args.includes('--catalog')) return captureCatalog();
  const remote = args.includes('--remote');
  const local = args.includes('--local');
  ensure(!(remote && local), '只能选择一个 D1 运行环境');
  const option = name => args.find(value => value.startsWith(`${name}=`))?.slice(name.length + 1);
  const path = resolve(option('--preview') ?? join(output, 'jinkaojuan_preview.json'));
  const catalogPath = option('--node-catalog');
  const overrides = option('--reviewed');
  const result = compile(readJson(path), catalogPath ? readJson(resolve(catalogPath)) : null,
    overrides ? readJson(resolve(overrides)) : null);
  const importPath = join(output, 'jinkaojuan_import.sql');
  const manifest = { database, bucket, papers: result.summary, rejected: result.errors,
    assets: result.assets, sqlSha256: checksum(result.sql) };
  write('jinkaojuan_import.sql', result.sql);
  writeJson('jinkaojuan_release_manifest.json', manifest);
  console.log(`${manifest.papers.length} 套可入库（${manifest.papers.filter(paper => paper.status === 'ready').length} 套可开放），` +
    `${manifest.papers.reduce((total, paper) => total + paper.questions, 0)} 小题，${manifest.assets.length} 张 WebP，${manifest.rejected.length} 套导入校验失败。`);
  if (remote || local) {
    ensure(manifest.papers.length > 0, '导入清单没有有效试卷');
    ensure(!manifest.rejected.length, '请先修正导入清单中的校验错误');
    ensure(!remote || catalogPath, '远程导入需要 --node-catalog 指定从生产 D1 导出的目录');
    await apply(remote ? '--remote' : '--local', manifest, importPath);
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(error.message.split(/\r?\n/u, 1)[0]);
  process.exitCode = 1;
}

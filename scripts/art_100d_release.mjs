import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const output = fileURLToPath(new URL('../parsed_output/', import.meta.url));
const subjects = ['cn', 'math', 'en', 'hist', 'geo', 'politics'];
const imageBase = 'https://mrxu.uk/api/v1/art-100d/images/';
const legacyImageBase = 'https://art.mrxu.uk/api/v1/art-100d/images/';
const columns = [
  'item_id', 'subject_key', 'day_index', 'sequence', 'volume', 'chapter',
  'teacher_recite_content', 'student_test_content', 'answers',
  'teacher_images', 'student_images', 'answer_mode',
];
const jsonColumns = new Set(['answers', 'teacher_images', 'student_images']);
const preview = JSON.parse(readFileSync(join(output, 'art_100d_preview.json'), 'utf8'));
const ids = new Set();
const images = new Map();
const schedules = new Map(subjects.map(subject => [subject, []]));

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

function checkImage(url) {
  const base = typeof url === 'string' && [imageBase, legacyImageBase].find(candidate => url.startsWith(candidate));
  requireValid(base, `Unexpected image URL: ${url}`);
  const filename = url.slice(base.length);
  requireValid(/^[0-9a-f]{64}\.webp$/.test(filename), `Invalid WebP name: ${filename}`);
  if (images.has(filename)) return;
  const file = readFileSync(join(output, 'images', filename));
  const sha256 = createHash('sha256').update(file).digest('hex');
  requireValid(file.toString('ascii', 0, 4) === 'RIFF' && file.toString('ascii', 8, 12) === 'WEBP', `Invalid WebP: ${filename}`);
  requireValid(filename === `${sha256}.webp`, `Image hash mismatch: ${filename}`);
  images.set(filename, { key: `art-100d/${filename}`, file: `images/${filename}`, bytes: file.length, url: imageBase + filename });
}

function sqlValue(item, column) {
  const value = jsonColumns.has(column) ? JSON.stringify(item[column]) : item[column];
  if (typeof value === 'number') return String(value);
  requireValid(typeof value === 'string' && !value.includes('\0'), `Invalid ${column} in ${item.item_id}`);
  return `'${value.replaceAll("'", "''")}'`;
}

requireValid(Array.isArray(preview.items) && preview.items.length >= 600, 'Missing items in preview');
for (const item of preview.items) {
  const id = item.item_id;
  requireValid(typeof id === 'string' && id.trim() && !ids.has(id), `Invalid or duplicate item ID: ${id}`);
  ids.add(id);
  requireValid(schedules.has(item.subject_key), `Unknown subject in ${id}`);
  requireValid(Number.isInteger(item.day_index) && item.day_index >= 1 && item.day_index <= 100, `Invalid day in ${id}`);
  requireValid(Number.isInteger(item.sequence) && item.sequence >= 1, `Invalid sequence in ${id}`);
  for (const key of ['volume', 'chapter', 'teacher_recite_content', 'student_test_content']) {
    requireValid(typeof item[key] === 'string' && item[key].trim(), `Empty ${key} in ${id}`);
  }
  requireValid(['auto', 'manual'].includes(item.answer_mode), `Invalid answer mode in ${id}`);
  for (const key of jsonColumns) {
    requireValid(Array.isArray(item[key]) && item[key].every(value => typeof value === 'string' && value.trim()), `Invalid ${key} in ${id}`);
  }
  const blanks = item.student_test_content.match(/\{\{blank\}\}/g)?.length ?? 0;
  if (item.answer_mode === 'auto') {
    requireValid(blanks > 0 && blanks === item.answers.length, `Blank/answer count mismatch in ${id}`);
  }
  for (const url of [...item.teacher_images, ...item.student_images]) checkImage(url);
  schedules.get(item.subject_key).push(item);
}

const stats = [...schedules].map(([subject, items]) => {
  const dailyCounts = Array(100).fill(0);
  let previousDay = 0;
  items.sort((a, b) => a.sequence - b.sequence).forEach((item, index) => {
    requireValid(item.sequence === index + 1 && item.day_index >= previousDay, `Sequence or schedule gap in ${subject}`);
    previousDay = item.day_index;
    dailyCounts[item.day_index - 1] += 1;
  });
  const minimum = Math.min(...dailyCounts);
  const maximum = Math.max(...dailyCounts);
  requireValid(minimum > 0 && maximum - minimum <= 1, `Unbalanced course in ${subject}`);
  return { subject, items: items.length, minimum, maximum };
});

const updates = columns.slice(1).map(column => `${column}=excluded.${column}`).join(', ');
const statements = [...schedules.values()].flat().map(item => {
  const values = columns.map(column => sqlValue(item, column)).join(', ');
  const sql = `INSERT INTO art_100d_items (${columns.join(', ')}) VALUES (${values}) ON CONFLICT(item_id) DO UPDATE SET ${updates};`;
  requireValid(Buffer.byteLength(sql) <= 100_000, `D1 statement too large for ${item.item_id}`);
  return sql;
});
const sql = `${statements.join('\n')}\n`;
const manifest = {
  database: 'mingshi-planning-db',
  bucket: 'mingshi-exam-public-images',
  itemCount: ids.size,
  cellCount: subjects.length * 100,
  subjects: stats,
  images: [...images.values()].sort((a, b) => a.key.localeCompare(b.key)),
  sqlSha256: createHash('sha256').update(sql).digest('hex'),
};
writeFileSync(join(output, 'art_100d_import.sql'), sql);
writeFileSync(join(output, 'art_100d_release_manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.table(stats);
console.log(`${manifest.itemCount} rows, ${manifest.images.length} WebP images, ${Buffer.byteLength(sql)} SQL bytes`);

if (process.argv.includes('--upload-images')) {
  const require = createRequire(import.meta.url);
  const root = fileURLToPath(new URL('../', import.meta.url));
  const globalWindowsWrangler = process.env.APPDATA && join(process.env.APPDATA, 'npm/node_modules/wrangler/bin/wrangler.js');
  const wranglerBin = process.env.ART_100D_WRANGLER_BIN || (globalWindowsWrangler && existsSync(globalWindowsWrangler)
    ? globalWindowsWrangler : require.resolve('wrangler/bin/wrangler.js'));
  const run = promisify(execFile);
  const { stdout } = await run(process.execPath, [wranglerBin, 'auth', 'token', '--json'], { cwd: root });
  let credential;
  try { credential = JSON.parse(stdout); } catch { throw new Error('Unable to read the active Wrangler authorization'); }
  requireValid(credential.type === 'oauth' && typeof credential.token === 'string', 'Run Wrangler login in the browser before uploading');
  const account = 'e790168a5525cfa3180de7a2aea228ab';
  const api = `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${manifest.bucket}/objects/`;
  const receipt = [];
  const failures = [];
  let next = 0;
  const uploaded = join(output, 'art_100d_r2_receipt.json');

  async function uploadOne(image) {
    const body = readFileSync(join(output, image.file));
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const response = await fetch(api + image.key, {
          method: 'PUT', body,
          headers: { Authorization: `Bearer ${credential.token}`, 'Content-Type': 'image/webp',
            'Cache-Control': 'public,max-age=31536000,immutable' },
          signal: AbortSignal.timeout(45_000),
        });
        if (response.ok) {
          const etag = response.headers.get('etag');
          await response.body?.cancel();
          receipt.push({ ...image, etag });
          if (receipt.length % 50 === 0) console.log(`R2 uploaded ${receipt.length}/${manifest.images.length}`);
          return;
        }
        await response.body?.cancel();
        if ((response.status !== 429 && response.status < 500) || attempt === 3) {
          failures.push({ key: image.key, reason: `HTTP ${response.status}` });
          return;
        }
      } catch (error) {
        if (attempt === 3) failures.push({ key: image.key, reason: error.message });
      }
      if (attempt < 3) await delay(500 * 2 ** attempt);
    }
  }

  async function uploadBatch() {
    while (next < manifest.images.length) {
      const image = manifest.images[next];
      next += 1;
      await uploadOne(image);
    }
  }

  if (manifest.images.length) {
    next = 1;
    await uploadOne(manifest.images[0]);
    if (!failures.length) await Promise.all(Array.from({ length: 8 }, uploadBatch));
  }
  receipt.sort((a, b) => a.key.localeCompare(b.key));
  writeFileSync(uploaded, `${JSON.stringify({ bucket: manifest.bucket, uploaded: receipt, failures }, null, 2)}\n`);
  requireValid(!failures.length && receipt.length === manifest.images.length, `R2 uploaded ${receipt.length}/${manifest.images.length}. Check art_100d_r2_receipt.json.`);
  console.log(`R2 uploaded ${receipt.length}/${manifest.images.length} WebP images`);
}

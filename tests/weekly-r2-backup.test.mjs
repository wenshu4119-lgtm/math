import test from 'node:test';
import { readFile } from 'node:fs/promises';
import worker from '../paper-worker.mjs';
import assert from 'node:assert/strict';
import { handleR2BackupApi, SNAPSHOT_TABLES, WEEKLY_BACKUP_CRON, writeWeeklyD1Backup } from '../src/weekly-r2-backup.mjs';

const TIME = Date.parse('2026-12-06T19:00:00Z');
const NAME = 'd1-2026-12-06T19-00-00.000Z.json';
const KEY = 'backups/' + NAME;
const SECRET = 'a'.repeat(64);

function fixtures() {
  const files = new Map();
  let reads = 0;
  const env = {
    R2_BACKUP_SSEC_KEY: SECRET,
    DB: {
      prepare: sql => sql,
      async batch(statements) {
        ++reads;
        assert.deepEqual(statements, SNAPSHOT_TABLES.map(table => 'SELECT * FROM ' + table));
        return statements.map((_, index) => ({
          success: true,
          results: index === 0 ? [{ id: 'one', display_name: '快照测试' }] : []
        }));
      }
    },
    DOWNLOADS_BUCKET: {
      async head(key) { return files.get(key); },
      async put(key, body, options) {
        assert.equal(options.ssecKey, SECRET);
        assert.equal(options.httpMetadata.cacheControl, 'private, no-store');
        assert.deepEqual(options.onlyIf, { etagDoesNotMatch: '*' });
        if (files.has(key)) return null;
        const object = { key, body, ssecKeyMd5: 'fake', size: new TextEncoder().encode(body).length,
          uploaded: new Date(TIME) };
        files.set(key, object);
        return object;
      },
      async list(options) {
        assert.equal(options.prefix, 'backups/');
        return { objects: [...files.values()], truncated: false };
      },
      async get(key, options) {
        assert.equal(options.ssecKey, SECRET);
        return files.get(key);
      }
    }
  };
  return { env, files, reads: () => reads };
}

function route(path, identity, env, method = 'GET') {
  const url = new URL(path, 'https://mrxu.uk');
  const request = new Request(url, { method });
  return handleR2BackupApi(request, env, url, {
    resolveAccessIdentity: async () => identity,
    reply: (data, status = 200, headers) => Response.json(data, { status, headers })
  });
}

test('每周快照包含真实表名、行数和 UTF-8 内容，重复事件不再写入', async () => {
  const { env, files, reads } = fixtures();
  assert.equal(WEEKLY_BACKUP_CRON, '0 19 * * 1');
  const result = await writeWeeklyD1Backup(env, TIME);
  assert.equal(result.fileName, NAME);
  assert.equal(result.tableCounts.users, 1);
  const snapshot = JSON.parse(files.get(KEY).body);
  assert.equal(snapshot.tables.users[0].display_name, '快照测试');
  assert.deepEqual(Object.keys(snapshot.tables), SNAPSHOT_TABLES);
  for (const table of ['account_sessions', 'question_bank', 'knowledge_base']) assert.ok(!(table in snapshot.tables));
  assert.deepEqual(await writeWeeklyD1Backup(env, TIME), { fileName: NAME, reused: true });
  assert.equal(reads(), 1);
});

test('没有密钥、D1 读取失败或已有未加密对象时不写入备份', async () => {
  const { env, files } = fixtures();
  await assert.rejects(writeWeeklyD1Backup({ ...env, R2_BACKUP_SSEC_KEY: '' }, TIME));
  await assert.rejects(writeWeeklyD1Backup({ ...env, DB: { ...env.DB, batch: async () => [] } }, TIME));
  assert.equal(files.size, 0);
  files.set(KEY, { body: 'old' });
  await assert.rejects(writeWeeklyD1Backup(env, TIME));
  assert.equal(files.get(KEY).body, 'old');
});

test('备份列表与附件仅向管理员开放并校验对象类型', async () => {
  const { env, files } = fixtures();
  await writeWeeklyD1Backup(env, TIME);
  const path = '/api/admin/backups';
  const admin = { role: 'admin' };
  assert.equal((await route(path, null, env)).status, 401);
  for (const role of ['student', 'parent', 'teacher']) {
    assert.equal((await route(path, { role }, env)).status, 403);
    assert.equal((await route(path + '/' + NAME, { role }, env)).status, 403);
  }
  assert.equal((await route(path, admin, env, 'POST')).status, 405);
  const unencrypted = NAME.replace('06T', '05T');
  files.set('backups/' + unencrypted, { key: 'backups/' + unencrypted });
  const list = await route(path, admin, env);
  assert.equal(list.status, 200);
  assert.deepEqual((await list.json()).backups.map(backup => backup.fileName), [NAME]);
  assert.equal((await route(path + '/' + unencrypted, admin, env)).status, 404);
  assert.equal((await route(path + '/%2e%2e%2fquestion-bank.json', admin, env)).status, 404);
  const response = await route(path + '/' + NAME, admin, env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('Content-Disposition'), 'attachment; filename="' + NAME + '"');
  assert.equal((await response.json()).tables.users[0].id, 'one');
});

test('Cloudflare 周日 Cron 触发周备份，保留整点会员到期归档计划', async () => {
  const config = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.ok(config.includes('"crons": ["5 * * * *", "' + WEEKLY_BACKUP_CRON + '"]'));
  const { env, files } = fixtures();
  await worker.scheduled({ cron: WEEKLY_BACKUP_CRON, scheduledTime: TIME }, env);
  assert.ok(files.has(KEY));
});

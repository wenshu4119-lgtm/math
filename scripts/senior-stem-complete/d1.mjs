import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';

export const database = 'mingshi-planning-db';
export const workspace = fileURLToPath(new URL('../../', import.meta.url));
const run = promisify(execFile);

function wranglerEntry() {
  const provided = process.env.SENIOR_STEM_WRANGLER_JS;
  if (provided) {
    assert.ok(existsSync(provided), 'SENIOR_STEM_WRANGLER_JS 指定的文件不存在');
    return provided;
  }
  const cli = ['node_modules', 'wrangler', 'bin', 'wrangler.js'];
  const candidates = [join(workspace, ...cli)];
  if (process.env.LOCALAPPDATA) {
    const cache = join(process.env.LOCALAPPDATA, 'npm-cache', '_npx');
    if (existsSync(cache)) candidates.push(...readdirSync(cache).map(key => join(cache, key, ...cli)));
  }
  const entry = candidates.find(existsSync);
  assert.ok(entry, '请设置 SENIOR_STEM_WRANGLER_JS 为已登录的 Wrangler CLI 路径');
  return entry;
}

export const sqlValue = value => typeof value === 'number' ? String(value) :
  value == null ? 'NULL' : `'${String(value).replaceAll("'", "''")}'`;
export const sqlName = value => `"${String(value).replaceAll('"', '""')}"`;

export async function d1Execute(flag, input) {
  assert.ok(flag === '--command' || flag === '--file', 'D1 命令参数非法');
  const args = [wranglerEntry(), 'd1', 'execute', database, '--remote', '--json', flag, input];
  if (flag === '--file') args.push('--yes');
  const options = {
    cwd: workspace, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 210_000,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' },
  };
  for (let attempt = 0; ; attempt += 1) {
    try {
      const { stdout } = await run(process.execPath, args, options);
      const start = stdout.search(/^\s*\[\s*\{/m);
      assert.ok(start >= 0, 'Wrangler 未返回 JSON');
      const reply = JSON.parse(stdout.slice(start));
      assert.ok(reply.length && reply.every(item => item.success === true), 'D1 命令执行失败');
      return reply;
    } catch (error) {
      const diagnostic = `${error.stdout ?? ''}\n${error.stderr ?? ''}`;
      if (flag === '--command' && attempt < 2 && /D1 DB is overloaded|\[code: 7429\]|ECONNRESET|ETIMEDOUT/i.test(diagnostic)) {
        await delay(8_000 * (attempt + 1));
        continue;
      }
      // Do not include the command line: it may contain unpublished teaching content.
      throw new Error(`远端 D1 执行失败${diagnostic.trim() ? `\n${diagnostic.trim().slice(-1600)}` : `\n${error.message}`}`);
    }
  }
}

export async function query(sql) {
  const [rowset] = await d1Execute('--command', sql);
  return rowset.results;
}

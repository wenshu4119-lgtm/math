import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';

const worktree = fileURLToPath(new URL('../../', import.meta.url));
const database = 'mingshi-planning-db';
const run = promisify(execFile);
const wranglerBin = ['node_modules', 'wrangler', 'bin', 'wrangler.js'];

function findWrangler() {
  const specified = process.env.JUNIOR_STEM_WRANGLER_JS;
  if (specified) {
    assert.ok(existsSync(specified), 'JUNIOR_STEM_WRANGLER_JS 指定的 Wrangler 文件不存在。');
    return specified;
  }
  const local = join(worktree, ...wranglerBin);
  if (existsSync(local)) return local;
  const defaults = process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'npm-cache') : join(process.env.HOME || '', '.npm');
  const cache = join(process.env.npm_config_cache || defaults, '_npx');
  assert.ok(existsSync(cache), '找不到 Wrangler，请设置 JUNIOR_STEM_WRANGLER_JS。');
  const entries = readdirSync(cache).map(dir => join(cache, dir, ...wranglerBin)).filter(existsSync);
  entries.sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs);
  assert.ok(entries.length, '找不到 Wrangler，请设置 JUNIOR_STEM_WRANGLER_JS。');
  return entries[0];
}

export const literal = value => value === null ? 'NULL' : typeof value === 'number' ? String(value)
  : `'${String(value).replaceAll("'", "''")}'`;
export const identifier = name => `"${name.replaceAll('"', '""')}"`;

async function execute(inputKind, input) {
  const args = [findWrangler(), 'd1', 'execute', database, '--remote', '--json', '--yes', inputKind, input];
  const options = { cwd: worktree, encoding: 'utf8', windowsHide: true,
    maxBuffer: 32 * 1024 * 1024, timeout: 210_000,
    env: { ...process.env, NO_COLOR: '1', WRANGLER_SEND_METRICS: 'false' } };
  for (let attempt = 0; ; attempt += 1) {
    try {
      const { stdout } = await run(process.execPath, args, options);
      const start = stdout.search(/^\s*\[\s*\{/m);
      assert.ok(start >= 0, 'Wrangler 未返回远端 D1 结果。');
      const result = JSON.parse(stdout.slice(start));
      assert.ok(result.length && result.every(entry => entry.success === true), '远端 D1 执行失败。');
      return result;
    } catch (error) {
      const detail = `${error.stdout || ''}\n${error.stderr || ''}`.trim();
      if (inputKind === '--command' && attempt < 2 && /\b(?:7429|ECONNRESET|ETIMEDOUT)\b|overloaded/i.test(detail)) {
        await delay((attempt + 1) * 4000);
        continue;
      }
      throw new Error(detail ? `远端 D1 执行失败\n${detail.slice(-2400)}` : error.code || error.message);
    }
  }
}

export async function query(sql) {
  return (await execute('--command', sql)).map(entry => entry.results || []);
}

export function applyFile(filePath) {
  return execute('--file', filePath);
}

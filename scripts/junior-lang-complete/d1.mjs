import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const runFile = promisify(execFile);
const workspace = fileURLToPath(new URL('../../', import.meta.url));
const database = 'mingshi-planning-db';

function locateWrangler() {
  if (process.env.JUNIOR_LANG_WRANGLER_JS) return process.env.JUNIOR_LANG_WRANGLER_JS;
  const local = join(workspace, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  if (existsSync(local)) return local;
  const cache = process.env.npm_config_cache || (process.env.LOCALAPPDATA
    ? join(process.env.LOCALAPPDATA, 'npm-cache') : join(process.env.HOME || '', '.npm'));
  const npx = join(cache, '_npx');
  const cached = existsSync(npx) ? readdirSync(npx) : [];
  const cli = cached.map(entry => join(npx, entry, 'node_modules', 'wrangler', 'bin', 'wrangler.js')).find(existsSync);
  assert.ok(cli, '找不到 Wrangler，可使用 JUNIOR_LANG_WRANGLER_JS 指定已安装的 CLI。');
  return cli;
}

export const quote = value => value === null ? 'NULL' : typeof value === 'number' ? String(value)
  : `'${String(value).replaceAll("'", "''")}'`;
export const ident = value => `"${value.replaceAll('"', '""')}"`;

async function remote(option, value) {
  const wrangler = locateWrangler();
  const output = option === '--command' ? ['--json'] : [];
  const { stdout } = await runFile(process.execPath,
    [wrangler, 'd1', 'execute', database, '--remote', '--yes', ...output, option, value],
    { cwd: workspace, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
      windowsHide: true, maxBuffer: 64 * 1024 * 1024, timeout: 240_000 });
  if (option === '--file') return;
  const response = JSON.parse(stdout.replace(/^\uFEFF/u, ''));
  assert.ok(Array.isArray(response) && response.length && response.every(entry => entry.success), '远端 D1 返回失败。');
  return response;
}

export async function query(sql) {
  return (await remote('--command', sql)).flatMap(entry => entry.results || []);
}

export function importSql(path) {
  return remote('--file', path);
}

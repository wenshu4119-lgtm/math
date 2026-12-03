import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const target = args.includes('--remote') ? '--remote' : '--local';
const persistIndex = args.indexOf('--persist-to');
const persistence = persistIndex < 0 ? [] : ['--persist-to', args[persistIndex + 1]];
const wrangler = process.env.SCENE_WRANGLER_PATH;
const executable = wrangler ? process.execPath : (process.platform === 'win32' ? 'npx.cmd' : 'npx');
const prefix = wrangler ? [wrangler] : ['wrangler'];
const base = ['d1', 'execute', 'mingshi-planning-db', target, ...persistence, '--json'];

function execute(options) {
  const result = spawnSync(executable, [...prefix, ...base, ...options], {
    encoding: 'utf8',
    shell: !wrangler && process.platform === 'win32',
    env: { ...process.env, CI: 'true' }
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'Wrangler execution failed');
  if (options.includes('--file')) return;
  return JSON.parse(result.stdout);
}

const sqlFile = fileURLToPath(new URL('../migrations/20261201_scene_routing.sql', import.meta.url));
execute(['--file', sqlFile, '--yes']);

const columns = {
  art_node_light_table: {
    need_teacher: 'INTEGER NOT NULL DEFAULT 0',
    teacher_note: 'TEXT'
  },
  art_wrong_book: {
    need_teacher: 'INTEGER NOT NULL DEFAULT 0',
    teacher_note: 'TEXT'
  },
  student_manual_progress: {
    need_teacher: 'INTEGER NOT NULL DEFAULT 0',
    teacher_note: 'TEXT'
  }
};
const tableNames = Object.keys(columns);
const before = execute(['--command', tableNames.map(name => `PRAGMA table_info(${name})`).join('; ')]);
const additions = [];
for (const [index, name] of tableNames.entries()) {
  const existing = before[index]?.results || [];
  if (!existing.length) {
    if (target === '--remote') throw new Error(`Required production table is missing: ${name}`);
    continue;
  }
  for (const [column, definition] of Object.entries(columns[name])) {
    if (!existing.some(row => row.name === column)) {
      additions.push(`ALTER TABLE ${name} ADD COLUMN ${column} ${definition}`);
    }
  }
}
if (additions.length) execute(['--command', additions.join('; ')]);

const [users] = execute(['--command', 'SELECT user_scene, count(*) AS total FROM users GROUP BY user_scene ORDER BY user_scene']);
console.log(JSON.stringify({ target, addedColumns: additions.length, users: users.results }, null, 2));

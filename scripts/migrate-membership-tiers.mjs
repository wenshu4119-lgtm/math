import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const remote = process.argv.includes('--remote');
const wranglerPath = process.env.MEMBERSHIP_WRANGLER_PATH || process.env.ACCOUNTS_WRANGLER_PATH;
const windows = process.platform === 'win32';
const runtime = wranglerPath ? process.execPath : windows ? 'npx.cmd' : 'npx';
const prefix = wranglerPath ? [wranglerPath] : ['wrangler'];
const target = ['d1', 'execute', 'mingshi-planning-db', remote ? '--remote' : '--local', '--json'];
const persistIndex = process.argv.indexOf('--persist-to');
if (!remote && persistIndex !== -1) target.push('--persist-to', process.argv[persistIndex + 1]);

function execute(option, value) {
  const result = spawnSync(runtime, [...prefix, ...target, option, value, ...(option === '--file' ? ['--yes'] : [])], {
    encoding: 'utf8', shell: !wranglerPath && windows, env: { ...process.env, CI: 'true' },
    maxBuffer: 4 * 1024 * 1024
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'Wrangler execution failed');
  return option === '--file' ? null : JSON.parse(result.stdout);
}

const scope = "TEXT CHECK(scope_type IN ('free','single_subject','all_subjects','full_sprint'))";
const allowedBand = "TEXT CHECK(allowed_band IN ('all','junior','senior','art'))";
const entitlement = { plan_code: 'TEXT', scope_type: scope, allowed_band: allowedBand, allowed_subject: 'TEXT' };
const additions = {
  membership_plans: {
    plan_code: 'TEXT',
    track_band: "TEXT NOT NULL DEFAULT 'all' CHECK(track_band IN ('all','junior','senior','art'))",
    scope_type: scope,
    default_days: 'INTEGER CHECK(default_days BETWEEN 0 AND 1095)',
    sort_order: 'INTEGER',
    badge_text: "TEXT NOT NULL DEFAULT ''",
    features_json: "TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(features_json) AND json_type(features_json)='array')",
    is_active: 'INTEGER CHECK(is_active IN (0,1))'
  },
  activation_codes: entitlement,
  user_subscriptions: { ...entitlement, revoked_at: 'TEXT' },
  membership_opening_requests: entitlement,
  user_download_files: { membership_band: 'TEXT', membership_subject: 'TEXT' }
};

const tables = Object.keys(additions);
const metadata = execute('--command', tables.map(table => `PRAGMA table_info(${table})`).join('; '));
const alter = tables.flatMap((table, index) => {
  const columns = metadata[index]?.results;
  if (!columns?.length) throw new Error(`Missing required table ${table}`);
  if (table === 'activation_codes' && !['code_id','code_hash','status','used_by_student_id','redeemed_at']
      .every(column => columns.some(row => row.name === column))) {
    throw new Error('The unified activation-code migration must run before the membership tier migration');
  }
  return Object.entries(additions[table]).filter(([column]) => !columns.some(row => row.name === column))
    .map(([column, definition]) => `ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
});

const sql = readFileSync(new URL('../migrations/20261217_membership_tiers.sql', import.meta.url), 'utf8');
const directory = mkdtempSync(join(tmpdir(), 'mrxu-membership-tiers-'));
const migration = join(directory, 'upgrade.sql');
try {
  writeFileSync(migration, [...alter, sql].join('\n'), 'utf8');
  execute('--file', migration);
} finally {
  rmSync(migration, { force: true });
  rmdirSync(directory);
}

const [plans, inventory] = execute('--command', `SELECT plan_id,plan_code,track_band,scope_type,default_days,is_active
  FROM membership_plans WHERE plan_code IN ('free','senior_single','junior_single','art_single','all_subject_term','sprint_vip')
  ORDER BY sort_order; SELECT (SELECT count(*) FROM question_bank) AS questions,
  (SELECT count(*) FROM knowledge_base) AS knowledge_cards`);
console.log(JSON.stringify({ plans: plans.results, inventory: inventory.results[0] }, null, 2));
if (plans.results.length !== 6) process.exitCode = 1;

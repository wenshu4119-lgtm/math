import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const mode = args.includes('--remote') ? '--remote' : '--local';
const wrangler = process.env.ACCOUNTS_WRANGLER_PATH || process.env.SCENE_WRANGLER_PATH;
const executable = wrangler ? process.execPath : (process.platform === 'win32' ? 'npx.cmd' : 'npx');
const prefix = wrangler ? [wrangler] : ['wrangler'];
const base = ['d1', 'execute', 'mingshi-planning-db', mode, '--json'];
const persist = args.indexOf('--persist-to');
if (persist !== -1 && mode === '--local') base.push('--persist-to', args[persist + 1]);

function execute(option, value) {
  const result = spawnSync(executable, [...prefix, ...base, option, value, ...(option === '--file' ? ['--yes'] : [])], {
    encoding: 'utf8', shell: !wrangler && process.platform === 'win32', env: { ...process.env, CI: 'true' }
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'Wrangler execution failed');
  return option === '--file' ? undefined : JSON.parse(result.stdout);
}

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const columnDefs = schema.match(/^  id TEXT,\r?\n[\s\S]+?(?=^\);)/m)?.[0].trim().split(/,\r?\n\s*/);
if (columnDefs?.length !== 14) throw new Error('Unable to detect unified users column definitions');

const [users, activations, currentTables] = execute('--command', `PRAGMA table_info(users); PRAGMA table_info(activation_codes);
  SELECT name FROM sqlite_schema WHERE type='table' AND name IN ('rbac_accounts','rbac_student_links','student_profiles','exam_photo_diagnoses');`);
if (!users.results.some(row => row.name === 'student_id') || currentTables.results.length !== 4) {
  throw new Error('Missing production profile, legacy relationship, or diagnosis tables');
}
const additions = columnDefs.filter(definition => !users.results.some(row => row.name === definition.split(' ', 1)[0]));
if (additions.length) execute('--command', additions.map(definition => `ALTER TABLE users ADD COLUMN ${definition}`).join('; '));

if (activations.results.some(row => row.name === 'code_id')) {
  execute('--command', 'CREATE UNIQUE INDEX IF NOT EXISTS users_account_id ON users(id)');
  const compatibility = {
    code: 'TEXT',
    plan_name: 'TEXT',
    status: "TEXT NOT NULL DEFAULT 'unused' CHECK(status IN ('unused','used','revoked'))",
    used_by_parent_id: 'TEXT REFERENCES users(id)',
    used_by_student_id: 'TEXT REFERENCES users(id)',
    used_at: 'TEXT',
    redemption_id: 'TEXT'
  };
  const missing = Object.entries(compatibility).filter(([column]) => !activations.results.some(row => row.name === column));
  if (missing.length) execute('--command', missing.map(([column, definition]) => `ALTER TABLE activation_codes ADD COLUMN ${column} ${definition}`).join('; '));
  execute('--command', `CREATE UNIQUE INDEX IF NOT EXISTS activation_codes_unified_code ON activation_codes(code);
    CREATE UNIQUE INDEX IF NOT EXISTS activation_codes_unified_redemption ON activation_codes(redemption_id);
    UPDATE activation_codes SET code=code_hash,
      plan_name=COALESCE((SELECT title FROM membership_plans p WHERE p.plan_id=activation_codes.plan_id),plan_id),
      status=CASE WHEN redeemed_at IS NOT NULL THEN 'used' WHEN revoked_at IS NOT NULL THEN 'revoked' ELSE 'unused' END,
      used_at=redeemed_at,used_by_student_id=(SELECT id FROM users WHERE id=redeemed_by_account_id)
    WHERE code IS NULL;`);
} else if (activations.results.length && !activations.results.some(row => row.name === 'redemption_id')) {
  throw new Error('Encountered an unrecognized activation_codes schema');
}

for (const file of ['20261216_unified_accounts.sql', '20261216_unified_accounts_backfill.sql']) {
  execute('--file', fileURLToPath(new URL(`../migrations/${file}`, import.meta.url)));
}

if (activations.results.some(row => row.name === 'code_id')) {
  execute('--command', `UPDATE users AS account SET
    password_hash='pbkdf2-hex-salt:' || legacy.password_salt || ':' || legacy.password_hash,
    membership_expires_at=(SELECT max(expires_at) FROM user_subscriptions WHERE account_id=account.id),
    membership_status=CASE WHEN EXISTS (SELECT 1 FROM user_subscriptions WHERE account_id=account.id
        AND expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')) THEN 'active'
      WHEN EXISTS (SELECT 1 FROM user_subscriptions WHERE account_id=account.id) THEN 'archived' ELSE 'free' END
    FROM student_registration_credentials legacy
    WHERE account.id=legacy.account_id AND account.password_hash LIKE 'legacy-sha256:%';
    UPDATE activation_codes SET used_by_student_id=(SELECT id FROM users WHERE id=redeemed_by_account_id)
    WHERE used_by_student_id IS NULL AND redeemed_by_account_id IS NOT NULL;`);
}

const [verification] = execute('--command', `SELECT
  (SELECT count(*) FROM users WHERE role IS NOT NULL) AS unified_accounts,
  (SELECT count(*) FROM rbac_accounts l WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id=l.account_id)) AS unmigrated_named_accounts,
  (SELECT count(*) FROM parent_student_links) AS family_links,
  (SELECT count(*) FROM teacher_student_assignments) AS teaching_assignments,
  (SELECT count(*) FROM question_bank) AS questions,
  (SELECT count(*) FROM knowledge_base) AS knowledge_cards`);
console.log(JSON.stringify(verification.results[0], null, 2));
if (verification.results[0].unmigrated_named_accounts) process.exitCode = 1;

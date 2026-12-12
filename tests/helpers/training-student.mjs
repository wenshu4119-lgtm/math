import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { d1 } from './senior-math-d1.cjs';
import worker from '../../paper-worker.mjs';
import { bootstrapAdminAccount } from '../../unified-account-store.mjs';

export const NODE = 'senior_math_c1_i1';
export const RESULT_PATH = '/api/v1/exams/training-result';
export const ORIGIN = 'https://mrxu.uk';

// Both browsers and the direct API probes use the same in-memory database and real account cookies.
export async function trainingStudent() {
  const sql = new DatabaseSync(':memory:');
  const db = d1(sql, ['schema.sql', 'migrations/20261204_four_role_accounts.sql',
    'migrations/20261216_unified_accounts.sql', 'migrations/20261230_admin_student_settings.sql',
    'migrations/20261231_admin_student_access_expiry.sql']);
  // The handout helper implements synchronous run() for atomic batches. Worker DDL also uses run().catch().
  const env = { DB: {
    prepare(source) {
      const bind = (...args) => {
        const raw = db.prepare(source).bind(...args);
        return { ...raw, raw, run:async () => raw.run() };
      };
      return { ...bind(), bind };
    },
    batch: rows => db.batch(rows.map(row => row.raw))
  }, RBAC_STRICT_ACCOUNTS: 'true' };
  const password = 'Aa1!' + crypto.randomUUID();
  const username = 'training-student';
  await bootstrapAdminAccount(env.DB, { username: 'training-admin', password });
  const call = (path, cookie, body) => worker.fetch(new Request(ORIGIN + path, {
    method: body === undefined ? 'GET' : 'POST', headers: {
      ...(cookie && { Cookie: cookie }), Origin: ORIGIN, 'Content-Type': 'application/json'
    }, ...(body !== undefined && { body: JSON.stringify(body) })
  }), env);
  const accepted = async request => {
    const result = await request;
    assert.ok(result.ok, await result.clone().text());
    return result.json();
  };
  const auth = async (path, body) => {
    const response = await call('/api/auth/' + path, '', body);
    assert.ok(response.ok, await response.clone().text());
    return response.headers.getSetCookie()[0].split(';')[0];
  };
  const admin = await auth('login', { account:'training-admin', password });
  const student = await auth('register', { username, password, role:'student', gradeBand:'senior' });
  const { codes } = await accepted(call('/api/v1/membership/admin/codes', admin, {
    planCode:'senior_single', allowedSubject:'math'
  }));
  await accepted(call('/api/v1/membership/redeem', student, { code:codes[0] }));
  const { studentId } = await accepted(call('/api/auth/session', student));
  const profile = () => JSON.parse(sql.prepare('SELECT workspace_state_json FROM student_profiles WHERE student_id=?')
    .get(studentId).workspace_state_json).v2State || {};
  const add = sql.prepare(`INSERT INTO question_bank
    (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'senior','math',?,'基础',?,?,?,?,'检查集合元素',?,?,'approved')`);
  add.run('tr-multi', NODE, '多选题', '下列哪些数属于集合 {1,3}？', JSON.stringify(['A. 1','B. 2','C. 3','D. 4']), 'AC', 'multi', 'multi');
  add.run('tr-written', NODE, '解答题', '请写出空集的子集。', '[]', '空集', 'write', 'write');
  return { sql, env, studentId, student, username, password, admin, call, accepted, profile, worker };
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../paper-worker.mjs';
import { listRoleStudents, requireRoleStudent, resolveRbacAccount } from '../rbac-account-store.mjs';

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/20261204_four_role_accounts.sql', import.meta.url), 'utf8');
const accountPath = '/api/v1/rbac/accounts';
const origin = 'https://mrxu.uk';

function setup() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(schema);
  sql.exec(migration);
  sql.exec(migration);
  const DB = {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => sql.prepare(source).get(...args),
        all: async () => ({ results: sql.prepare(source).all(...args) }),
        run: async () => ({ meta: { changes: Number(sql.prepare(source).run(...args).changes) } })
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const result = [];
        for (const statement of statements) result.push(await statement.run());
        sql.exec('COMMIT');
        return result;
      } catch (error) { sql.exec('ROLLBACK'); throw error; }
    }
  };
  const env = { DB, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: 'local-bootstrap-admin',
    STUDENT_ACCESS_CODE: 'local-legacy-student', DOWNLOADS_BUCKET: {}, ASSETS: { fetch: async () => new Response('static fixture') } };
  async function call(path, { code, body, requestOrigin = origin } = {}) {
    const response = await worker.fetch(new Request(origin + path, {
      method: body ? 'POST' : 'GET',
      headers: { ...(code ? {'X-Paper-Access-Code': code} : {}),
        ...(body ? {'Content-Type': 'application/json', Origin: requestOrigin} : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    }), env);
    return { status: response.status, body: await response.json() };
  }
  async function create(role, name, extra = {}, code = env.ADMIN_ACCESS_CODE) {
    const response = await call(accountPath, { code, body: { role, loginName: name, displayName: name, ...extra } });
    assert.equal(response.status,200,JSON.stringify(response.body));
    assert.match(response.body.accessCode,/^MXU4-[0-9a-f]{32}-[0-9a-f]{64}$/);
    return response.body;
  }
  return { sql, env, call, create };
}

test('四角色由 D1 凭据确定，管理员账号管理与教师家长工作台互斥', async () => {
  const { sql, env, call, create } = setup();
  const admin = await create('admin','rbac-admin');
  const teacher = await create('teacher','rbac-teacher',{},admin.accessCode);
  const parent = await create('parent','rbac-parent',{},admin.accessCode);
  const student = await create('student','rbac-student',{
    userScene:'senior_burst',subjectKeys:['en'],teacherAccountId:teacher.account.accountId,guardianAccountId:parent.account.accountId
  },admin.accessCode);
  assert.equal(student.account.userScene,'senior_burst');
  assert.equal(student.account.teacherAccountId,teacher.account.accountId);
  assert.equal(student.account.parentAccountId,parent.account.accountId);
  for (const entry of [admin,teacher,parent,student]) {
    const { account, accessCode } = entry;
    const signedIn = await call('/api/v1/auth/verify',{body:{accessCode,role:account.role}});
    assert.equal(signedIn.status,200);
    assert.equal(signedIn.body.role,account.role);
    assert.equal(signedIn.body.accountId,account.accountId);
    const active = await call('/api/v1/auth/status',{code:accessCode});
    assert.equal(active.body.role,account.role);
    const saved = sql.prepare('SELECT credential_hash FROM rbac_accounts WHERE account_id=?').get(account.accountId);
    assert.match(saved.credential_hash,/^[0-9a-f]{64}$/);
    assert.notEqual(saved.credential_hash,accessCode);
  }
  const forgedRole = await call('/api/v1/auth/verify',{body:{accessCode:student.accessCode,role:'parent'}});
  assert.equal(forgedRole.status,403);
  assert.equal(forgedRole.body.error,'account_role_mismatch');
  const forgedLegacy = await call('/api/v1/auth/verify',{body:{accessCode:env.STUDENT_ACCESS_CODE,role:'parent'}});
  assert.equal(forgedLegacy.status,403);
  const accounts = await call(accountPath+'?role=all',{code:admin.accessCode});
  assert.equal(accounts.body.accounts.length,4);
  assert.doesNotMatch(JSON.stringify(accounts.body),/accessCode|credential_hash|MXU4-/);
  for (const entry of [student,teacher,parent]) assert.equal((await call(accountPath,{code:entry.accessCode})).status,403);
  for (const entry of [student,teacher,parent]) {
    assert.equal((await call('/api/v1/combat/admin/workbench',{code:entry.accessCode})).status,403);
  }
  for (const [entry,otherRole] of [[teacher,'parent'],[parent,'teacher']]) {
    for (const path of ['/api/v1/bootstrap','/api/qbank/catalog?stage=senior&subjectKey=math','/api/plan/progress',
      '/api/v1/wallet/summary','/api/v1/admin/overview',`/api/${otherRole}/students`]) {
      assert.equal((await call(path,{code:entry.accessCode})).status,403,path);
    }
    const files = await call('/api/v1/downloads/list?userId='+student.account.studentId,{code:entry.accessCode});
    assert.equal(files.status,200);
    assert.equal(files.body.userId,entry.account.accountId);
  }
  assert.equal((await call(accountPath,{code:admin.accessCode,body:{role:'admin'},requestOrigin:'https://unrelated.example'})).status,403);
});

test('关联只授权本账号学员，替换绑定和轮换凭据即时生效', async () => {
  const { env, call, create } = setup();
  const teacher = await create('teacher','lesson-teacher');
  const replacement = await create('teacher','new-teacher');
  const parent = await create('parent','lesson-parent');
  const student = await create('student','lesson-student',{userScene:'art_full',teacherAccountId:teacher.account.accountId,parentAccountId:parent.account.accountId});
  const other = await create('student','other-student',{userScene:'senior_full'});
  const teacherActor = await resolveRbacAccount(env.DB,teacher.accessCode);
  const parentActor = await resolveRbacAccount(env.DB,parent.accessCode);
  assert.deepEqual((await listRoleStudents(env.DB,teacherActor,'teacher')).map(row=>row.studentId),[student.account.studentId]);
  assert.equal((await requireRoleStudent(env.DB,parentActor,student.account.studentId,'parent')).userScene,'art_full');
  await assert.rejects(requireRoleStudent(env.DB,parentActor,other.account.studentId,'parent'),{code:'student_not_assigned'});
  await assert.rejects(requireRoleStudent(env.DB,parentActor,student.account.studentId,'teacher'),{code:'role_required'});
  const invalid = await call(accountPath,{code:env.ADMIN_ACCESS_CODE,body:{accountId:student.account.accountId,
    teacherAccountId:parent.account.accountId}});
  assert.equal(invalid.status,400);
  const changed = await call(accountPath,{code:env.ADMIN_ACCESS_CODE,body:{accountId:student.account.accountId,
    teacherAccountId:replacement.account.accountId}});
  assert.equal(changed.status,200);
  assert.equal(changed.body.account.guardianAccountId,parent.account.accountId);
  assert.ok(!changed.body.accessCode);
  await assert.rejects(requireRoleStudent(env.DB,teacherActor,student.account.studentId,'teacher'),{code:'student_not_assigned'});
  const rotated = await call(accountPath,{code:env.ADMIN_ACCESS_CODE,body:{accountId:parent.account.accountId,rotateAccessCode:true}});
  assert.equal(rotated.status,200);
  assert.equal(await resolveRbacAccount(env.DB,parent.accessCode),null);
  const newParent = await resolveRbacAccount(env.DB,rotated.body.accessCode);
  assert.equal(newParent.accountId,parentActor.accountId);
  assert.equal((await call(accountPath,{code:env.ADMIN_ACCESS_CODE,body:{accountId:parent.account.accountId,active:false}})).status,200);
  assert.equal(await resolveRbacAccount(env.DB,rotated.body.accessCode),null);
  assert.deepEqual(await listRoleStudents(env.DB,newParent,'parent'),[]);
});

test('学生只能读取自身钱包、笔记和试卷，旧共享码上线后也受到同一边界限制', async () => {
  const { sql, env, call, create } = setup();
  const student = await create('student','owner-student');
  const other = await create('student','other-student');
  const insertExam = sql.prepare(`INSERT INTO generated_exams(exam_id,student_id,title,mode,stage,subject_key,question_ids_json)
    VALUES(?,?,'私有测评','manual','senior','math','[]')`);
  insertExam.run('own-exam',student.account.studentId);
  insertExam.run('other-exam',other.account.studentId);
  const own = await call('/api/v1/exams/list',{code:student.accessCode});
  assert.deepEqual(own.body.exams.map(row=>row.exam_id),['own-exam']);
  assert.equal((await call('/api/v1/exams/detail?examId=other-exam',{code:student.accessCode})).status,404);
  const foreign = other.account.studentId;
  for (const code of [student.accessCode,env.STUDENT_ACCESS_CODE]) {
    assert.equal((await call('/api/v1/wallet/summary?studentId='+foreign,{code})).status,403);
    assert.equal((await call('/api/notes/list?studentId='+foreign,{code})).status,403);
    assert.equal((await call('/api/notes/delete',{code,body:{studentId:foreign,noteId:'private'}})).status,403);
    assert.equal((await call('/api/v1/exams/assemble-manual',{code,body:{studentId:foreign}})).status,403);
  }
});

test('学员能建立首份日历，不能降低目标、替换正式日历或写入课堂排课', async () => {
  const { call, create, sql } = setup();
  const { account, accessCode:code } = await create('student','locked-student',{userScene:'senior_burst',subjectKeys:['math']});
  const tier = '/api/v1/combat/target-tier';
  assert.equal((await call(tier,{code,body:{targetScore:450,targetScoreTier:450}})).status,200);
  assert.equal((await call(tier,{code,body:{targetScore:400,targetScoreTier:400}})).body.error,'target_locked');
  const goal = {delivery:true,stage:'senior',subject:'math',startScore:85,targetScore:95,
    examDate:new Date(Date.now()+90*86400000).toISOString().slice(0,10)};
  const endpoint = '/api/plan/generate';
  const preview = await call(endpoint,{code,body:goal});
  assert.equal(preview.status,200,JSON.stringify(preview.body));
  assert.equal((await call(endpoint,{code,body:{...goal,confirm:true,previewToken:preview.body.previewToken,
    expectedRevisions:preview.body.currentRevisions}})).status,200);
  const before = sql.prepare('SELECT target_score,plan_id FROM user_subject_plans WHERE user_id=?').get(account.studentId);
  for (const targetScore of [90,100]) {
    const requested = {...goal,targetScore};
    const estimate = await call(endpoint,{code,body:requested});
    const replacement = await call(endpoint,{code,body:{...requested,confirm:true,previewToken:estimate.body.previewToken,
      expectedRevisions:estimate.body.currentRevisions}});
    assert.equal(replacement.status,403);
    assert.equal(replacement.body.error,'plan_calendar_locked');
  }
  assert.equal((await call('/api/plan/resolve-lag',{code,body:{stage:'senior',subject:'math',choice:'lower'}})).body.error,'target_locked');
  assert.equal((await call('/api/v1/art-sprint/lessons/adjust',{code,body:{totalDelta:-100}})).body.error,'plan_calendar_locked');
  assert.deepEqual(sql.prepare('SELECT target_score,plan_id FROM user_subject_plans WHERE user_id=?').get(account.studentId),before);
  const totalStudent = await create('student','locked-total',{userScene:'art_full'});
  assert.equal((await call(tier,{code:'local-bootstrap-admin',body:{studentId:totalStudent.account.studentId,targetScore:450,targetScoreTier:450}})).status,200);
  const lower = await call(endpoint,{code:totalStudent.accessCode,body:{...goal,stage:'art_culture',subject:'total',startScore:310,targetScore:400,confirm:true}});
  assert.equal(lower.status,403);
  assert.equal(lower.body.error,'target_locked');
});

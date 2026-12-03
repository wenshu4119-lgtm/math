import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { getAdminRedDispatchBoard, loadPendingDispatchStudents } from '../combat-upgrade-engine.mjs';
import { loadAdminPlacementQueue, loadAdminWorkbench } from '../admin-workbench.mjs';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  // The Worker creates this table in ensureD1Tables before loading the workbench.
  sqlite.exec(`CREATE TABLE IF NOT EXISTS art_node_light_table (
    profile_id TEXT NOT NULL,current_light TEXT NOT NULL,red_since_at TEXT NOT NULL
  )`);
  const errors = [];
  const db = {
    prepare(sql) {
      const bind = (...args) => ({
        async all() {
          try { return { results: sqlite.prepare(sql).all(...args) }; }
          catch (error) { errors.push(error.message); throw error; }
        }
      });
      return { ...bind(), bind };
    },
    batch(statements) { return Promise.all(statements.map(statement => statement.all())); }
  };
  const insertProfile = sqlite.prepare(`INSERT INTO student_profiles
    (student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES (?,?,'senior','高中','graduation_sprint','湖北省')`);
  const insertUser = sqlite.prepare(`INSERT INTO users
    (id,student_id,role,status,user_scene) VALUES (?,?,'student',?,'senior_burst')`);
  for (const [id, alias, state] of [
    ['active-sql-one', '待派学员', 'active'], ['active-sql-two', '复盘学员', 'active'],
    ['disabled-sql', '停用学员', 'disabled']
  ]) {
    insertProfile.run(id, alias);
    insertUser.run('account-' + id, id, state);
  }
  sqlite.exec(`INSERT INTO teacher_help_requests
    (request_id,student_id,subject_key,node_id,node_title,need_teacher,status,updated_at)
    VALUES ('pending-math','active-sql-one','math','senior_math_pending','待派考点',1,'pending','2026-12-03T01:00:00Z'),
           ('review-math','active-sql-two','math','senior_math_review','复盘考点',0,'second_review','2026-12-03T02:00:00Z'),
           ('pending-physics','active-sql-two','phys','senior_phys_pending','另一学科',1,'pending','2026-12-03T03:00:00Z');
    INSERT INTO teacher_dispatch_handouts (dispatch_id,subject_key,title,student_ids_json)
    VALUES ('history-one','math','讲义','["active-sql-one"]');`);
  return { db, errors };
}

test('红灯派单按请求状态与学科过滤，账号状态不会造成 SQL 歧义', async t => {
  const { db, errors } = fixture(t);
  const scope = { subjectKey: 'math', category: 'senior_burst', requireScene: true };
  const board = await getAdminRedDispatchBoard(db, scope);
  assert.equal(board.summary.totalHelpRequests, 2);
  assert.deepEqual(board.secondReviewQueue.map(item => item.requestId), ['review-math']);
  assert.deepEqual(board.dispatches.map(item => item.dispatchId), ['history-one']);

  const pending = await getAdminRedDispatchBoard(db, { ...scope, status: 'pending' });
  assert.deepEqual(pending.aggregatedNodes.flatMap(item => item.students.map(row => row.requestId)), ['pending-math']);
  const review = await getAdminRedDispatchBoard(db, { ...scope, status: 'second_review' });
  assert.deepEqual(review.aggregatedNodes.flatMap(item => item.students.map(row => row.requestId)), ['review-math']);
  const notices = await loadPendingDispatchStudents(db);
  assert.deepEqual(notices.map(item => item.studentId).sort(), ['active-sql-one','active-sql-two']);
  assert.deepEqual(errors, []);
});

test('教务工作台真实 SQLite 编译并保留在用待建档学员', async t => {
  const { db, errors } = fixture(t);
  const expected = ['active-sql-one','active-sql-two'];
  const placement = await loadAdminPlacementQueue(db);
  assert.deepEqual(placement.map(row => row.studentId).sort(), expected);
  const workbench = await loadAdminWorkbench(db, Date.parse('2026-12-03T03:00:00Z'));
  assert.deepEqual(workbench.placement.map(row => row.studentId).sort(), expected);
  assert.deepEqual(errors, []);
});

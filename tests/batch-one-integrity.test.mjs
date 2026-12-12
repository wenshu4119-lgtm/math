import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { d1 } from './helpers/senior-math-d1.cjs';
import { submitDispatchAcceptance } from '../combat-upgrade-engine.mjs';
import worker from '../paper-worker.mjs';

test('五个派单考点四组全对一组全错，总体 80% 只算部分达标，复盘和有效交付分开计数', async t => {
  const sql = new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  const db = d1(sql, ['schema.sql']);
  const units = Array.from({length:5},(_,i)=>({nodeId:'node'+i,nodeTitle:'考点'+i,subjectKey:'math',
    stuckStudents:[{studentId:'kid'}],acceptanceQuestions:[{qId:'a'+i},{qId:'b'+i}]}));
  sql.prepare("INSERT INTO teacher_dispatch_handouts(dispatch_id,subject_key,title,handout_payload_json) VALUES('lesson','math','课堂',?)")
    .run(JSON.stringify({studentIds:['kid'],units}));
  const result = await submitDispatchAcceptance(db,{studentId:'kid',dispatchId:'lesson',onlyMine:true,
    answers:units.flatMap((u,i)=>u.acceptanceQuestions.map(q=>({qId:q.qId,isCorrect:i<4})))});
  assert.equal(result.overallAccuracy,80);
  assert.equal(result.overallLight,'yellow');
  assert.equal(result.deliveryStatus,'partial_delivery');
  assert.match(result.deliveryLabel,/达标 4 个考点，1 个考点待二次复盘/);
  assert.deepEqual(result.nodeOutcomes.map(row=>row.nextLight),['green','green','green','green','red']);
  const counts = sql.prepare('SELECT effective_delivery_count AS passed, second_review_count AS review FROM teacher_dispatch_handouts').get();
  assert.deepEqual({...counts},{passed:0,review:1});
});

test('同讲义同学员同轮次同编号并发重试只记一次，冲突拒绝，异常整批回滚', async t => {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const db = d1(sql, ['schema.sql']);
  const unit = id => ({ nodeId: id, nodeTitle: id, stuckStudents: [{ studentId: 'kid' }],
    acceptanceQuestions: [{ qId: id }] });
  sql.prepare("INSERT INTO teacher_dispatch_handouts(dispatch_id,subject_key,title,handout_payload_json) VALUES('lesson','math','课堂',?)")
    .run(JSON.stringify({ studentIds: ['kid'], units: [unit('a'), unit('b')] }));
  const send = (overrides = {}) => submitDispatchAcceptance(db, { studentId: 'kid', dispatchId: 'lesson',
    roundId: 'r1', submissionId: 'submission-1', onlyMine: true,
    answers: ['a','b'].map(qId => ({ qId, isCorrect: true })), ...overrides });
  const counts = () => sql.prepare('SELECT effective_delivery_count AS passed, second_review_count AS review, (SELECT COUNT(*) FROM teacher_dispatch_acceptances) AS records FROM teacher_dispatch_handouts').get();
  const responses = await Promise.all([send(), send(), send()]);
  assert.equal(new Set(responses.map(r => r.acceptanceId)).size, 1);
  assert.equal(responses.filter(r => !r.replayed).length, 1);
  assert.deepEqual({ ...counts() }, { passed: 1, review: 0, records: 1 });
  await assert.rejects(send({ answers: [] }), { status: 409 });
  await assert.rejects(send({ studentId: 'other' }), { status: 403 });
  await send({ roundId: 'r2', answers: [{ qId: 'a', isCorrect: true }] });
  assert.deepEqual({ ...counts() }, { passed: 1, review: 1, records: 2 });
  sql.exec("CREATE TRIGGER fail_delivery BEFORE UPDATE ON teacher_dispatch_handouts BEGIN SELECT RAISE(ABORT,'simulated'); END");
  await assert.rejects(send({ submissionId: 'retry' }), /simulated/);
  assert.deepEqual({ ...counts() }, { passed: 1, review: 1, records: 2 });
  assert.equal(sql.prepare('SELECT status FROM teacher_help_requests').get().status, 'second_review');
  sql.exec('DROP TRIGGER fail_delivery');
  const legacy = { roundId: undefined, submissionId: undefined };
  await send(legacy);
  assert.equal((await send(legacy)).replayed, true);
  assert.deepEqual({ ...counts() }, { passed: 2, review: 1, records: 3 });
});

test('来源参数、残留会话、Authorization 和 HEAD 都返回同一旗舰首页资源', async () => {
  for (const [suffix, headers] of [['/', {}], ['/?from=trial', {}], ['/index.html?x=1', { Cookie: 'mrxu_session=expired' }],
    ['/?legacy=1', { Authorization: 'Bearer expired' }]]) {
    for (const method of ['GET','HEAD']) {
      const response = await worker.fetch(new Request('https://mrxu.uk' + suffix, { headers, method }), {
        ASSETS: { async fetch(request) {
          assert.equal(new URL(request.url).pathname, '/public/site-home');
          assert.equal(request.method, method);
          return new Response(method === 'GET' ? 'flagship' : null);
        } }
      });
      assert.equal(await response.text(), method === 'GET' ? 'flagship' : '');
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { trainingStudent, NODE, RESULT_PATH } from './helpers/training-student.mjs';

function paper(studentId, changes = {}) {
  return { studentId, type:'targeted', attemptId:'print-0001', stage:'senior', subjectKey:'math',
    revision:1, mode:'print', checked:true, answers:[
      { qId:'tr-multi', nodeId:NODE, selfMark:'wrong' },
      { qId:'tr-written', nodeId:NODE, selfMark:'right' }
    ], ...changes };
}

test('实名学生只能提交本人真题结果，不能覆盖档案或伪造选择题判分', async t => {
  const { sql, studentId, student, call, admin, accepted, profile } = await trainingStudent();
  t.after(() => sql.close());
  const initial = profile();
  const submit = (mods, actor = student) => call(RESULT_PATH, actor, paper(studentId, mods));
  for (const actor of ['',admin]) assert.ok([401,403].includes((await submit({},actor)).status));
  assert.equal((await call('/api/v1/cloud/student/save', student, { studentId, workspace:{v2State:{}} })).status, 403);
  assert.equal((await submit({ studentId:'someone-else' })).status, 403);
  for (const mods of [
    { checked:false }, { workspace:{ v2State:{ nodeStats:{} } } }, { mode:'handwriting' },
    { answers:[{ qId:'tr-written', nodeId:NODE, isFallback:true, selfMark:'right' }] },
    { answers:[{ qId:'fb_' + NODE + '_q1', nodeId:NODE, selfMark:'wrong' }] },
    { answers:[{ qId:'tr-written', nodeId:'senior_math_c1_i2', selfMark:'right' }] },
    { answers:[{ qId:'unknown', nodeId:NODE, selfMark:'right' }] },
    { subjectKey:'phys' }, { stage:'junior' }, { answers:[] }
  ]) {
    const res = await submit(mods);
    assert.ok([400,403,422].includes(res.status), JSON.stringify(mods) + ' => ' + res.status + ' ' + await res.text());
  }
  assert.deepEqual(profile(), initial);
  for (const [choice,scoreRate] of [['AC',100],['CA',100],['A',0],['ACD',0]]) {
    const data = await accepted(submit({ mode:'handwriting', attemptId:'multi-0001-' + choice,
      answers:[{ qId:'tr-multi', nodeId:NODE, choice }] }));
    assert.equal(data.examReports[0].scoreRate,scoreRate);
  }
  assert.equal(profile().wrongBank[0].wrongCount,2);
  const replayChoice = (attemptId, choice) => submit({
    mode:'handwriting', attemptId, answers:[{ qId:'tr-multi', nodeId:NODE, choice }]
  });
  const replay = await accepted(replayChoice('multi-0001-AC','CA'));
  assert.equal(replay.replayed,true);
  assert.equal(replay.examReports.find(r => r.attemptId === 'multi-0001-AC').grades[0].picked,'AC');
  // Both A and D are wrong, but a submitted answer must not change on a retry.
  assert.equal((await replayChoice('multi-0001-A','D')).status,409);
  assert.equal(profile().examReports.length,4);
  assert.equal(profile().wrongBank[0].wrongCount,2);
});

test('纸卷并发交卷、断线重送、修订和每日训练保持单次入账，保留其他档案字段', async t => {
  const { sql, studentId, student, call, accepted, profile } = await trainingStudent();
  t.after(() => sql.close());
  sql.prepare(`UPDATE student_profiles SET workspace_state_json=json_set(workspace_state_json,'$.v2State.targetScoreTier',520) WHERE student_id=?`).run(studentId);
  const post = mods => call(RESULT_PATH,student,paper(studentId,mods));
  const pair = await Promise.all([accepted(post({})), accepted(post({}))]);
  assert.equal(pair.filter(r => !r.replayed).length,1);
  const state = profile();
  assert.equal(state.nodeStats[NODE].attempts,2);
  assert.equal(state.wrongBank[0].wrongCount,1);
  assert.equal(state.examReports.length,1);
  const correction = { revision:2, answers:paper(studentId).answers.map(a => ({ ...a,selfMark:'right' })) };
  assert.equal((await post({answers:correction.answers})).status,409);
  assert.equal((await post({...correction,answers:correction.answers.slice(0,1)})).status,409);
  await Promise.all([accepted(post(correction)),accepted(post(correction))]);
  assert.equal((await post({})).status,409);
  const corrected = profile();
  assert.equal(corrected.examReports.length,1);
  assert.equal(corrected.examReports[0].scoreRate,null);
  assert.equal(corrected.examReports[0].pendingCount,2);
  assert.equal(corrected.examReports[0].directGreenCount,0);
  assert.ok(corrected.examReports[0].grades.every(q=>q.isCorrect===null&&q.pending&&q.gradeSource==='学生自评'));
  assert.equal(corrected.nodeStats[NODE].history.length,1);
  assert.equal(corrected.nodeStats[NODE].attempts,2);
  assert.equal(corrected.nodeStats[NODE].correct,0);
  assert.equal(corrected.nodeStats[NODE].pending,2);
  assert.equal(corrected.wrongBank.length,0);
  const daily = { type:'daily', attemptId:'daily-0001' };
  await Promise.all([accepted(post(daily)),accepted(post(daily))]);
  const fresh = await accepted(call('/api/v1/cloud/student?studentId=' + studentId,student));
  const saved = fresh.workspace.v2State;
  assert.equal(saved.targetScoreTier,520);
  assert.equal(saved.nodeStats[NODE].attempts,4);
  assert.equal(saved.nodeStats[NODE].wrong,1);
  assert.equal(saved.wrongBank[0].wrongCount,1);
  assert.equal(saved.dailyTasks.length,1);
  assert.equal(saved.dailyTasks[0].status,'completed');
  assert.equal(saved.examReports[0].reportId,corrected.examReports[0].reportId);
});

test('正式组卷、考点补题和交卷共同排除下架、无答案和无效听力，保留可用未审核题', async t => {
  const { sql, studentId, student, call, accepted, profile } = await trainingStudent();
  t.after(() => sql.close());
  const change = sql.prepare(`UPDATE question_bank SET review_status=?, answer_text=?, question_type=? WHERE q_id='tr-multi'`);
  const selection = { stage:'senior', subjectKey:'math', selectedNodeIds:[NODE], trainingOnly:true };
  for (const [status,answer,type] of [
    ['rejected','AC','多选题'], ['disabled','AC','多选题'], ['approved','  ','多选题'],
    ['invalid_listening','AC','选择题'], ['approved','AC','听力题']
  ]) {
    change.run(status,answer,type);
    const built = await accepted(call('/api/v1/exams/assemble-manual',student,selection));
    assert.ok(built.exam.questions.every(q => q.qId === 'tr-written'));
    const result = await accepted(call('/api/v1/manual/node-questions?trainingOnly=1&nodeId=' + NODE,student));
    assert.deepEqual(result.items.map(q => q.qId),['tr-written']);
    assert.equal((await call(RESULT_PATH, student, paper(studentId))).status,422);
    assert.equal(profile().trainingVersion,undefined);
  }
  change.run('unreviewed','AC','多选题');
  const valid = await accepted(call(RESULT_PATH, student, paper(studentId)));
  assert.equal(valid.trainingVersion,1);
});

test('日练之后更正早先的纸卷，不撤销后续训练，也不会把已订正的题重新挂回错题本', async t => {
  const { sql, studentId, student, call, accepted, profile } = await trainingStudent();
  t.after(() => sql.close());
  const correct = paper(studentId).answers.map(q => ({ ...q, selfMark:'right' }));
  const post = mods => accepted(call(RESULT_PATH,student,paper(studentId,mods)));
  await post({ answers:correct });
  await post({ type:'daily', attemptId:'daily-later', answers:correct });
  await post({ revision:2 });
  assert.equal(profile().nodeStats[NODE].attempts,4);
  assert.equal(profile().wrongBank[0].wrongCount,1);
  assert.equal(profile().wrongBank[0].resolved,false,'后一次自评不能抹去历史错题');
  await post({ revision:3, answers:correct });
  const state = profile();
  assert.equal(state.nodeStats[NODE].correct,0);
  assert.equal(state.nodeStats[NODE].pending,4);
  assert.equal(state.nodeStats[NODE].examVeto,false);
  assert.equal(state.nodeStats[NODE].history.length,2);
  assert.equal(state.dailyTasks.length,1);
  assert.equal(state.wrongBank.length,0);
});

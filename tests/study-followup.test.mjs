import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { evaluateDailyGrading, formatArtTaskRow } from '../art-sprint-engine.mjs';
import { submitStubbornPassAttempt } from '../art-sprint-loops.mjs';
import { syncScenePracticeWrongs } from '../scene-recitation.mjs';
import { trainingStudent } from './helpers/training-student.mjs';

const script = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('P1-38/43 旧练习回填与呈现的题单绑定，空题单不计作答，失分母题与实际灯色分别记录', async t => {
  const { sql, call, admin } = await trainingStudent();
  t.after(() => sql.close());
  const grade = (taskId, questionIds) => call('/api/v1/art-sprint/tasks/grade', admin,
    { taskId, questionIds, wrongQIds:[], syncWrongBook:true });
  // Initialize the same schema the request handler uses in production.
  assert.equal((await grade('missing', [])).status, 404);
  sql.exec(`INSERT INTO art_student_profiles (profile_id, display_name, start_date, end_date)
    VALUES ('local', '隔离档案', '2026-12-01', '2027-03-01');
    INSERT INTO art_daily_tasks (task_id, profile_id, day_index, task_date, question_ids_json)
    VALUES ('empty','local',1,'2026-12-01','[]'),('old','local',2,'2026-12-02','["tr-multi"]')`);
  const empty = await grade('empty', []);
  assert.equal(empty.status, 400);
  assert.equal((await empty.json()).error, 'empty_task');
  const stale = await grade('old', ['tr-written']);
  assert.equal(stale.status, 409);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_daily_tasks WHERE graded_at IS NOT NULL').get().n, 0);
  const malformed = await call('/api/v1/art-sprint/wrong-book/attempt', admin,
    { profileId:'local', wrongId:'none', origPassed:'false', variantPassed:true });
  assert.equal((await malformed.json()).error, 'invalid_attempt');
  const questionIds = Array.from({ length:200 }, (_, i) => 'q' + i);
  for (const [hits, expected] of [[159,'red'], [160,'yellow'], [179,'yellow'], [180,'green']]) {
    const result = evaluateDailyGrading({ questionIds, coreMotherQIds:['q199'], wrongQIds:questionIds.slice(hits) });
    assert.equal(result.light, expected);
    assert.equal(result.remediationRequired, true);
  }
  const untouched = formatArtTaskRow({ question_ids_json:'["q1"]', wrong_q_ids_json:'[]', accuracy_rate:null });
  assert.equal(untouched.light, 'gray');
  assert.equal(untouched.accuracyRate, null);
});

test('P1-38 同一题不同任务各记一次，跨日、交错回放和并发复测不得重复计次或重新锁灯', async t => {
  const { sql, env:{ DB }, call, admin } = await trainingStudent();
  t.after(() => sql.close());
  await call('/api/v1/art-sprint/tasks/grade', admin, { taskId:'missing', wrongQIds:[] });
  const profileRow = { profile_id:'offline-test' };
  const record = task_id => syncScenePracticeWrongs(DB, {
    profileRow, taskRow:{ task_id, day_index:1 }, wrongQuestions:[{ qId:'tr-written', subjectKey:'math' }]
  });
  const get = () => sql.prepare('SELECT * FROM art_wrong_book WHERE profile_id=?').get(profileRow.profile_id);
  await Promise.all([record('first'),record('first')]);
  assert.equal(get().wrong_count, 1);
  sql.exec("UPDATE art_wrong_book SET last_wrong_date='2020-01-01'");
  await record('first');
  assert.equal(get().wrong_count, 1);
  await record('later');
  await record('first');
  const wrongId = get().wrong_id;
  assert.equal(get().wrong_count, 2);
  const attempt = (eventId, passed) => submitStubbornPassAttempt(DB, {
    profileRow, wrongId, eventId, origPassed:passed, variantPassed:passed
  });
  const both = await Promise.all([attempt('retry',false), attempt('retry',false)]);
  assert.equal(both.filter(row => row.replayed).length, 1);
  assert.equal(get().wrong_count, 3);
  await assert.rejects(attempt('retry',true), { status:409 });
  assert.equal((await attempt('pass',true)).roundCompleted, 'round1');
  sql.exec("UPDATE art_wrong_book SET next_retest_date=''");
  await assert.rejects(attempt('early',true), { status:409 });
  sql.exec("UPDATE art_wrong_book SET round1_passed_date='2020-01-01'");
  assert.equal((await attempt('later',true)).roundCompleted, 'round2_cleared');
  await record('first');
  assert.equal(get().status, 'cleared');
  assert.equal(get().wrong_count, 3);
});

test('P1-06 网络中断和错误的会话响应不清除原账号，401 才转入重新登录', async () => {
  const window = {};
  let response;
  const fetch = async () => response();
  vm.runInNewContext(script('frontend/services/api-bridge.js'), { window, fetch, AbortController, setTimeout, clearTimeout });
  const api = window.MingshiV2Api;
  response = () => Response.json({ ok:true, role:'student', accountId:'local' });
  await api.restoreSessionAuth();
  for (response of [() => { throw new Error('offline'); }, () => Response.json({}), () => new Response('unavailable',{status:503})]) {
    await assert.rejects(api.restoreSessionAuth());
    assert.equal(api.getSessionAuth().accountId, 'local');
  }
  response = () => Response.json({ ok:false }, { status:401 });
  assert.equal(await api.restoreSessionAuth(), null);
});

test('P2-06 单项提示带上模块名称，可反复查看原内容，明确区分三天试学', () => {
  const window = {};
  vm.runInNewContext(script('public/shared/trial-access.js'), { window });
  for (const [key, name] of Object.entries({
    question_analysis:'题目解析', knowledge_card:'知识卡', study_guide:'学习讲义', exam_diagnose:'试卷诊断'
  })) {
    const { notice, actions, openForError } = window.MrxuTrialAccess;
    assert.ok(notice('数学',key).includes(name));
    assert.match(notice('数学',key), /原内容可再次查看，其他模块的体验名额独立计算。艺考 3 天课程试学另计/);
    let options;
    window.MingshiV2App = { openMembership: value => { options = value; } };
    openForError({ status:403, data:{ code:'TRIAL_EXHAUSTED', subject:'数学', module:key } });
    assert.equal(options.trialModule, key);
    assert.ok(actions(options.trialSubject, true, key).includes(name));
    assert.doesNotMatch(actions(options.trialSubject, true, key), /data-trial-login/);
  }
});

test('P1-39 无已学仅可自选摸底，同题不重复补入，慢请求不能覆盖新学科', async () => {
  const state = { studentId:'local', stage:'senior', wrongBank:[] };
  const calls = [];
  let deferred;
  const window = {
    MingshiV2Store:{
      getState:() => state, getAllNodesForStage:(_stage, sub) => [{ nodeId:sub+'-1', title:sub }],
      getNodeLightInfo:() => ({ light:'gray' }), getSubjectShortLabel:(_stage, sub) => sub,
      validTrainingQuestions:() => true
    },
    MingshiV2App:{ toast(){} },
    MingshiV2Api:{
      async assembleTargetedExam({ subjectKey }) {
        calls.push(subjectKey);
        if (subjectKey === 'math') return new Promise(resolve => { deferred = resolve; });
        return { questions:[question(subjectKey), question(subjectKey)] };
      },
      async fetchNodeQuestions(_stage, sub) { return [question(sub)]; }
    }
  };
  const question = subjectKey => ({ qId:subjectKey+'-source', stem:'题目', subjectKey, manualNodeId:subjectKey+'-1' });
  vm.runInNewContext(script('frontend/modules/module4-exam.js')
    .replace('window.MingshiV2Modules.Module4Exam = {', 'window.MingshiV2Modules.Module4Exam = { localUi, buildTargetedPaper,'),
    { window, crypto });
  const { localUi, buildTargetedPaper } = window.MingshiV2Modules.Module4Exam;
  await buildTargetedPaper('senior','math',5,0,false);
  assert.equal(localUi.activePaper, null);
  assert.deepEqual(calls, []);
  const earlier = buildTargetedPaper('senior','math',5,0,true);
  localUi.targetedSubject = 'en';
  await buildTargetedPaper('senior','en',5,++localUi.requestId,true);
  deferred({ questions:[question('math')] });
  await earlier;
  assert.equal(localUi.activePaper.subjectKey, 'en');
  assert.match(localUi.activePaper.title, /自选摸底/);
  assert.equal(localUi.activePaper.questions.length, 1);
  assert.equal(localUi.activePaper.questions[0].qId, 'en-source');
});

test('P1-44 免费学生和越权学科提示说明权益，预览角色得到反馈且不会重新登录', () => {
  let role = 'student';
  const log = [];
  const window = { MingshiV2App:{
    getSession:() => ({ role }), openMembership:options => log.push(options),
    openLogin() { assert.fail('signed-in users should not be asked to sign in'); },
    toast:message => log.push(message)
  } };
  vm.runInNewContext(script('frontend/modules/module-qbank.js')
    .replace('window.MingshiV2Modules.ModuleQbank = {', 'window.MingshiV2Modules.ModuleQbank = { openLocked,'),
    { window, document:{addEventListener(){}} });
  const { openLocked } = window.MingshiV2Modules.ModuleQbank;
  openLocked('记录练习', { member:false, stage:'senior' });
  openLocked('学科练习', { member:true, stage:'senior', membershipLocked:true, membershipMessage:'请开通物理' });
  assert.equal(log[0].manual, true);
  assert.equal(log[1].message, '请开通物理');
  role = 'teacher';
  openLocked('学科练习', { member:false, stage:'senior' });
  assert.match(log[2], /学生账号/);
});

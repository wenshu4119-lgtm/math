import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { adjustDynamicStudyPlan, completeDynamicPlanActivity, generateDynamicStudyPlan, getDynamicStudyPlan,
  completeDynamicPlanLesson,getDynamicPlanLesson,getAssignedPlanRecitations } from '../dynamic-plan-store.mjs';
import { buildSceneHandoutData } from '../combat-upgrade-engine.mjs';
import { buildSceneHandoutDocx } from '../art-docx-exports.mjs';
import { buildDynamicPlan } from '../dynamic-plan-engine.mjs';
import { estimateFaceToFaceLessons } from '../score-delivery-engine.mjs';
import { FULL_MANUAL_CATALOG, SUBJECT_ORDER, getPublicCatalogPayload } from '../manual-catalog.mjs';
import { CHINESE_BANK_SERIES, CHINESE_PASS_COMPLETION } from '../chinese-score-track.mjs';

const userId = 'dynamic-plan-fixture';
const initialTime = '2026-12-01T03:00:00.000Z';
const oneSubject = { stage:'junior', subject:'math', startScore:70, targetScore:78, dailyMinutes:150, examDate:'2026-12-21' };
const schema = readFileSync(new URL('../schema.sql',import.meta.url),'utf8');
const migration = readFileSync(new URL('../migrations/20261203_dynamic_plan.sql',import.meta.url),'utf8');

test('冷启动在旧启动数据缺少学科满分时仍保留初高中真实计分尺度', async () => {
  const context = {
    window: {},
    sessionStorage: { getItem: () => null },
    fetch: async (path, options) => {
      if (path === '/api/auth/session') {
        assert.equal(options.credentials, 'same-origin');
        return { ok: true, json: async () => ({ ok: true, role: 'student', studentId: 'fixture-student', membershipStatus: 'active' }) };
      }
      assert.equal(path, '/api/v1/bootstrap');
      return { ok: true, json: async () => ({ catalog: getPublicCatalogPayload(), subjectOrder: SUBJECT_ORDER }) };
    }
  };
  for (const asset of ['../frontend/data/catalog-fallback.js', '../frontend/services/api-bridge.js']) {
    runInNewContext(readFileSync(new URL(asset, import.meta.url), 'utf8'), context);
  }
  await context.window.MingshiV2Api.restoreSessionAuth();
  const { source, subjectOrder } = await context.window.MingshiV2Api.loadBootstrapCatalog();
  assert.equal(source, 'd1_bootstrap');
  assert.equal(subjectOrder.junior.find(subject => subject.key === 'math').maxScore, 120);
  assert.equal(subjectOrder.senior.find(subject => subject.key === 'math').maxScore, 150);
  assert.equal(subjectOrder.senior.find(subject => subject.key === 'phys').maxScore, 100);
});

function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schema);
  sqlite.exec(migration);
  const insert = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant)
    VALUES (?,'junior',?,?,'基础','填空题','客观核验练习','1','逐步解析',?,?,?,?)`);
  for (const subject of ['math','cn']) {
    for (const node of FULL_MANUAL_CATALOG.junior[subject].flatNodes) {
      for (let i = 0; i < 4; i++) {
        const qId = `${node.nodeId}_plan_bank_${i}`;
        insert.run(qId,subject,node.nodeId,qId,qId,'approved',Number(i > 0));
      }
      const pending = `${node.nodeId}_plan_bank_unreviewed`;
      insert.run(pending,subject,node.nodeId,pending,pending,'pending',0);
    }
  }
  const prepare = query => {
    const bind = (...args) => ({ first:async () => sqlite.prepare(query).get(...args),
      all:async () => ({ results:sqlite.prepare(query).all(...args) }),
      run:() => ({ meta:{ changes:Number(sqlite.prepare(query).run(...args).changes) } }) });
    return { ...bind(), bind };
  };
  return { sqlite, db:{ prepare, async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const results = statements.map(statement => statement.run());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  } } };
}

async function previewFor(db, body = oneSubject) {
  return generateDynamicStudyPlan(db,{ userId,body,studyMode:'full_time',now:initialTime });
}

async function save(db, body, preview) {
  return generateDynamicStudyPlan(db,{ userId,now:initialTime,studyMode:'full_time',body:{
    ...body,confirm:true,previewToken:preview.previewToken,expectedRevisions:preview.currentRevisions
  } });
}

function timestampAfter(day, days) {
  return new Date(Date.parse(day + 'T01:00:00Z') + days * 86400000).toISOString();
}

test('低目标灰锁压轴考点，题库覆盖充足时高目标可纳入第五梯队', () => {
  const basic = { nodeId:'plan_basic',title:'基础计算',difficultyLevel:'基础' };
  const advanced = { nodeId:'plan_advanced',title:'压轴应用',difficultyLevel:'培优' };
  const inputs = { stage:'junior',subject:'math',startScore:0,dailyMinutes:90,
    startDate:'2026-12-01',examDate:'2026-12-10',
    catalogBySubject:{ math:[{ chapterId:'single_chapter',title:'计算与应用',items:[basic,advanced] }] },
    coverageBySubject:{ math:[basic,advanced].map(node => ({ ...node,
      questionIds:[1,2,3].map(number => `${node.nodeId}_${number}`)
    })) }
  };
  const low = buildDynamicPlan({ ...inputs,targetScore:20.25 });
  assert.equal(low.feasible,true);
  assert.deepEqual(low.strategicSkipNodeIds,[advanced.nodeId]);
  const high = buildDynamicPlan({ ...inputs,targetScore:95.25 });
  assert.equal(high.feasible,true);
  assert.ok(high.tasks.some(task => task.nodeId === advanced.nodeId && task.difficultyTier === 5));
  assert.ok(!high.strategicSkipNodeIds.includes(advanced.nodeId));
  const overloaded = buildDynamicPlan({ ...inputs,startScore:28.25,targetScore:82,dailyMinutes:10,examDate:'2026-12-02' });
  assert.equal(overloaded.feasible,false);
  assert.equal(overloaded.maxFeasibleTargetScore,28);
  assert.equal(overloaded.feasibility.reason,'time_budget');
});

test('语文每日过关包落入 D1，限定计划取题和实际日期的自查确认', async()=>{
  const {db,sqlite}=fixture();
  const insertQ=sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'senior','cn','senior_cn_c14_i5','基础','选择题','信息筛选','A','逐条核对',?,?,?)`);
  const approved=`${CHINESE_BANK_SERIES}_p01_info_q01`;
  const pending=`${CHINESE_BANK_SERIES}_p02_info_q01`;
  insertQ.run(approved,approved,approved,'approved');
  insertQ.run(pending,pending,pending,'pending');
  const memory=sqlite.prepare(`INSERT INTO art_recitation_bank(item_id,subject_key,category,title,content_text,
    manual_node_id,content_hash,source_type) VALUES (?,'cn',?,'练习样题','先定范围再研判',?,?,?)`);
  for (const category of ['名篇名句默写','文言实词']) for (let i=0;i<6;i++) memory.run(`${category}-${i}`,category,'senior_cn_c10_i1',`${category}-${i}`,CHINESE_BANK_SERIES);
  memory.run('legacy-excluded','文言实词','senior_cn_c8_i5','legacy-excluded','legacy');
  const body={delivery:true,stage:'senior',subject:'cn',startScore:75,targetScore:92,examDate:'2027-06-07'};
  const assessment=await previewFor(db,body);
  const saved=(await save(db,body,assessment)).plan;
  assert.equal(saved.delivery.lessonCount,5);
  assert.equal(saved.delivery.timeLessonCount,saved.delivery.lessonCount);
  const day=saved.delivery.dailySchedule[0];
  const pass=day.dailyPasses[0];
  assert.equal(pass.minutes,25);
  assert.match(pass.taskId,/:cn-daily:/);
  assert.deepEqual(pass.sections.map(section=>section.missing),[0,0,0]);
  assert.deepEqual(pass.sections[2].questionIds,[approved]);
  assert.ok(pass.sections[1].itemIds.every(id=>id!=='legacy-excluded'));
  const scope={userId,stage:'senior',subject:'cn',planId:saved.planId};
  const items=await getAssignedPlanRecitations(db,{...scope,itemIds:pass.sections[0].itemIds});
  assert.deepEqual(items.map(row=>row.item_id),pass.sections[0].itemIds);
  await assert.rejects(getAssignedPlanRecitations(db,{...scope,itemIds:['legacy-excluded']}),{code:'recitation_not_assigned'});
  const future=saved.delivery.dailySchedule[1].dailyPasses[0];
  const check=taskId=>completeDynamicPlanActivity(db,{userId,now:initialTime,
    body:{...scope,taskId,activityId:CHINESE_PASS_COMPLETION}});
  await assert.rejects(check(future.taskId),{code:'activity_not_found'});
  const progress=(await check(pass.taskId)).plan;
  assert.equal(progress.delivery.dailySchedule[0].dailyPasses[0].done,true);
  assert.equal(progress.delivery.dailySchedule[1].dailyPasses[0].done,false);
});

test('相同总分按不同整数起步分配建议，手填目标按整数锁定，分科不平衡时拒绝', async () => {
  const subjects = ['cn','math','en','politics','hist','geo'];
  const split = async (marks, targetScore = 350.125, pins = {}) => (await previewFor(null, {
    suggestOnly:true,stage:'senior',subject:'total',targetScore,
    subjects:subjects.map((subjectKey,index) => ({ subjectKey,startScore:marks[index],targetScore:pins[subjectKey] }))
  })).suggestion;
  const lowMath = await split([65,20,85,45,50,45]);
  const lowEnglish = await split([65,85,20,45,50,45]);
  for (const advice of [lowMath,lowEnglish]) {
    assert.equal(advice.startScore,310);
    assert.equal(advice.targetScore,350);
    assert.equal(advice.allocationMethod,'diminishing_returns');
    assert.equal(advice.subjects.reduce((sum,item) => sum+item.targetScore,0),350);
    assert.ok(advice.subjects.every(item => item.startPinned && Number.isInteger(item.targetScore)
      && item.targetScore >= item.startScore && item.targetScore <= item.maxScore));
  }
  assert.ok(lowMath.subjects[1].requiredGain>lowMath.subjects[2].requiredGain);
  assert.ok(lowEnglish.subjects[2].requiredGain>lowEnglish.subjects[1].requiredGain);
  const exactManual = await split([65,20,85,45,50,45],350.125,{ math:33.125001 });
  assert.equal(exactManual.subjects[1].targetScore,33);
  assert.equal(exactManual.subjects[1].targetPinned,true);
  await assert.rejects(split([65,20,85,45,50,45],350.125,{
    cn:65,math:28,en:85,politics:45,hist:50,geo:45
  }), { code:'dynamic_subject_scores_mismatch' });
});

test('题库为空的科目保留分科整数目标，以考点学习替代刷题并独立保存', async () => {
  const { db,sqlite } = fixture();
  const prior = { ...oneSubject,subject:'cn' };
  await save(db,prior,await previewFor(db,prior));
  const inputs = { ...oneSubject,subject:'total',startScore:90.123456,targetScore:96.567891,
    subjects:[{subjectKey:'math',startScore:70.123456,targetScore:74.567891},{subjectKey:'en',startScore:20,targetScore:22}] };
  const assessed = await previewFor(db,inputs);
  assert.equal(assessed.preview.feasible,true);
  const math = assessed.preview.subjectPlans.find(item => item.subjectKey === 'math');
  const english = assessed.preview.subjectPlans.find(item => item.subjectKey === 'en');
  assert.equal(math.targetScore,75);
  assert.equal(math.targetPinned,true);
  assert.ok(math.netQuestions>0 && math.estimatedMinutes>0);
  assert.equal(math.targetQuestionCount,math.netQuestions);
  assert.equal(english.targetScore,22);
  assert.equal(english.netQuestions,0);
  assert.ok(english.masteryTasks>0 && english.estimatedMinutes>0);
  const confirmed = await save(db,inputs,assessed);
  assert.equal(confirmed.plan.startScore,90);
  assert.equal(confirmed.plan.targetScore,97);
  assert.deepEqual(confirmed.plan.subjectPlans.map(item => item.subjectKey).sort(),['en','math']);
  assert.equal(confirmed.plans.length,3);
  assert.equal(sqlite.prepare('SELECT start_score,target_score FROM user_subject_plans WHERE user_id=? AND subject=\'math\'').get(userId).target_score,75);
  const reopened = await getDynamicStudyPlan(db,{userId,stage:'junior',subject:'total',groupId:confirmed.plan.groupId,now:initialTime});
  assert.equal(reopened.plan.targetScore,97);
});

test('考点讲义和自检可单独完成，不冒充刷题，重复提交和错用账号均安全', async () => {
  const { db, sqlite } = fixture();
  const input = { stage:'senior',subject:'cn',startScore:78.4,targetScore:81.7,dailyMinutes:20,examDate:'2026-12-28' };
  const saved = await save(db,input,await previewFor(db,input));
  assert.equal(saved.plan.startScore,78);
  assert.equal(saved.plan.targetScore,82);
  assert.equal(saved.plan.targetQuestionCount,0);
  assert.ok(saved.plan.schedule.every(day => day.usedMinutes <= 20));
  const first = saved.plan.tasks[0];
  const date = first.plannedDate;
  assert.equal(first.kind,'mastery');
  assert.ok(first.timeSlices.length > 1);
  assert.ok(first.workItems.length > 1);
  assert.equal(sqlite.prepare('SELECT status FROM user_daily_tasks WHERE user_id=? AND plan_date=?').get(userId,date).status,'pending');

  const handout = await buildSceneHandoutData(db,{stage:'senior',subjectKey:'cn',nodeIds:[first.nodeId],catalogStudy:true,userId});
  assert.ok(handout.nodes[0].conceptCard.blocks[0].text.includes(first.nodeTitle));
  assert.equal(handout.nodes[0].lectureExamples.length,0);
  assert.ok(Buffer.from(buildSceneHandoutDocx({handout}).bytes).includes(Buffer.from('阅读与复述自检')));

  const body = { stage:'senior',subject:'total',planId:saved.plan.groupId,taskId:first.taskId,activityId:first.workItems[0].id };
  const submit = (options = {}) => completeDynamicPlanActivity(db,{userId,now:initialTime,body,...options});
  await assert.rejects(submit({userId:'other-student'}),{code:'plan_not_found'});
  await assert.rejects(submit({body:{...body,activityId:'unknown'}}),{code:'activity_not_found'});
  await assert.rejects(submit({allowedSubjects:['math']}),{code:'plan_not_found'});
  const firstCheck = await submit();
  assert.equal(firstCheck.progress.activeEarnedWorkItems,1);
  assert.equal(firstCheck.progress.activeEarnedQuestions,0);
  assert.equal(firstCheck.plan.tasks[0].status,'pending');
  assert.equal((await submit()).progress.activeEarnedWorkItems,1);
  for (const item of first.workItems.slice(1)) await submit({body:{...body,activityId:item.id}});
  const done = await getDynamicStudyPlan(db,{userId,stage:'senior',subject:'cn',now:initialTime});
  assert.equal(done.plan.tasks[0].status,'done');
  assert.ok(done.plan.tasks[0].completedAt);
  assert.equal(done.progress.completedNodes,1);
  assert.equal(done.progress.earnedQuestions,0);
  assert.equal(done.progress.earnedWorkItems,first.workItems.length);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM user_plan_activity_logs').get().n,first.workItems.length);
});

test('预览无写入并只分派核准题，并发确认只有一个落库版本', async () => {
  const { db,sqlite } = fixture();
  const known = FULL_MANUAL_CATALOG.junior.math.flatNodes[0].nodeId;
  sqlite.prepare(`INSERT INTO user_qbank_node_progress (user_id,node_id,stage,subject,attempts,correct,wrong,light,mastery_accuracy,last_attempt_at)
    VALUES (?,?,'junior','math',3,3,0,'green',100,?)`).run(userId,known,initialTime);
  const preview = await previewFor(db);
  assert.equal(preview.preview.feasible,true);
  assert.ok(preview.preview.baselineGreenNodeIds.includes(known));
  assert.ok(preview.preview.tasks.every(task => task.nodeId !== known && task.questionIds.every(id => !id.endsWith('unreviewed'))));
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM user_subject_plans').get().count,0);
  const attempts = await Promise.allSettled([save(db,oneSubject,preview),save(db,oneSubject,preview)]);
  const [winner] = attempts.filter(item => item.status === 'fulfilled');
  assert.ok(winner);
  assert.equal(attempts.filter(item => item.status === 'rejected').length,1);
  assert.equal(winner.value.plan.revision,1);
  assert.ok(winner.value.plan.schedule.every(day => new Date(day.date + 'T00:00:00Z').getUTCDay() !== 1));
  assert.ok(winner.value.plan.schedule.some(day => day.questionIds.length > 2));
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM user_subject_plans').get().count,1);
});

test('题库达标证据去重，补排不降低目标，后续降目标保留原始证据', async () => {
  const { db,sqlite } = fixture();
  const original = (await save(db,oneSubject,await previewFor(db))).plan;
  sqlite.prepare('UPDATE user_subject_plans SET started_at=? WHERE user_id=?').run(initialTime,userId);
  const first = original.tasks[0];
  const insert = sqlite.prepare(`INSERT INTO user_question_logs(id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id)
    VALUES (?, ?, ?, ?, 'junior','math','online',1, ?, ?)`);
  insert.run('old',userId,first.questionIds[0],first.nodeId,'2026-11-30T03:00:00.000Z','old');
  insert.run('new',userId,first.questionIds[1],first.nodeId,'2026-12-02T03:00:00.000Z','new');
  insert.run('repeat',userId,first.questionIds[1],first.nodeId,'2026-12-03T03:00:00.000Z','repeat');
  const late = timestampAfter(first.plannedDate,3);
  const warning = await getDynamicStudyPlan(db,{userId,stage:'junior',subject:'math',now:late});
  assert.equal(warning.progress.earnedQuestions,1);
  assert.equal(warning.progress.needsAttention,true);
  assert.equal(sqlite.prepare('SELECT lag_status FROM user_subject_plans WHERE user_id=?').get(userId).lag_status,'warning');
  const catchup = await adjustDynamicStudyPlan(db,{userId,now:late,body:{stage:'junior',subject:'math',
    planId:original.planId,expectedRevision:original.revision,choice:'catchup'}});
  assert.equal(catchup.plan.targetScore,original.targetScore);
  assert.ok(catchup.plan.adjustment.catchupDays.length);
  assert.ok(catchup.plan.adjustment.catchupDays.every(day => new Date(day + 'T00:00:00Z').getUTCDay() !== 1));
  assert.equal(catchup.progress.earnedQuestions,1);
  const muchLater = timestampAfter(catchup.plan.adjustment.catchupDays.at(-1),3);
  const reduced = await adjustDynamicStudyPlan(db,{userId,now:muchLater,body:{stage:'junior',subject:'math',
    planId:original.planId,expectedRevision:catchup.plan.revision,choice:'lower'}});
  assert.ok(reduced.plan.targetScore < original.targetScore);
  assert.equal(reduced.plan.startedAt,initialTime);
  assert.equal(reduced.progress.earnedQuestions,1);
  assert.equal(reduced.progress.archivedEarnedQuestions,1);
  assert.ok(reduced.plan.strategicSkipNodeIds.includes(first.nodeId));
  assert.ok(reduced.progress.forecastScore >= reduced.progress.actual.estimatedScore);
});

test('总分计划用独立学科行共享排期预算，单科更新不覆盖其他学科', async () => {
  const { db,sqlite } = fixture();
  const input = { ...oneSubject,subject:'total',startScore:140,targetScore:148,subjects:[
    {subjectKey:'math',startScore:70,targetScore:74}, {subjectKey:'cn',startScore:70,targetScore:74}
  ] };
  const preview = await previewFor(db,input);
  assert.equal(preview.preview.feasible,true);
  const result = await save(db,input,preview);
  assert.equal(result.plans.length,2);
  assert.ok(result.plan.planId);
  assert.notEqual(result.plans[0].planId,result.plans[1].planId);
  const cnBefore = sqlite.prepare(`SELECT plan_id,revision FROM user_subject_plans WHERE user_id=? AND subject='cn'`).get(userId);
  await save(db,oneSubject,await previewFor(db));
  assert.deepEqual(sqlite.prepare(`SELECT plan_id,revision FROM user_subject_plans WHERE user_id=? AND subject='cn'`).get(userId),cnBefore);
  assert.equal((await getDynamicStudyPlan(db,{userId,stage:'junior',subject:'math',allowedSubjects:['math']})).plans.length,1);
});

test('蓝线分数只计到期计划，实测近期效率支持时降目标操作保留目标', async () => {
  const { db,sqlite } = fixture();
  const input = { ...oneSubject,examDate:'2027-02-14' };
  const plan = (await save(db,input,await previewFor(db,input))).plan;
  sqlite.prepare('UPDATE user_subject_plans SET started_at=? WHERE user_id=?').run(initialTime,userId);
  const late = timestampAfter(plan.tasks[0].plannedDate,3);
  const futureTask = plan.tasks.at(-1);
  const add = sqlite.prepare(`INSERT INTO user_question_logs(id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id)
    VALUES (?, ?, ?, ?, 'junior','math','online',1, ?, ?)`);
  for (const [index,id] of futureTask.questionIds.slice(0,futureTask.requiredCorrect).entries()) {
    add.run(`future-${index}`,userId,id,futureTask.nodeId,late,'early-practice');
  }
  const before = await getDynamicStudyPlan(db,{userId,stage:'junior',subject:'math',now:late});
  assert.ok(before.progress.plannedQuestions < before.progress.requiredQuestions);
  assert.ok(before.progress.plannedScore < plan.targetScore);
  assert.ok(before.progress.actual.estimatedScore > plan.startScore);
  assert.ok(before.progress.forecastScore >= plan.targetScore);
  assert.equal(before.progress.recent7Day.usedQuestions,futureTask.requiredCorrect);
  const lower = await adjustDynamicStudyPlan(db,{userId,now:late,body:{stage:'junior',subject:'math',
    planId:plan.planId,expectedRevision:plan.revision,choice:'lower'}});
  assert.equal(lower.unchanged,true);
  assert.equal(lower.plan.targetScore,plan.targetScore);
  assert.equal(lower.plan.revision,plan.revision);
});

test('高中全脱产两科按学科权重测算，预览与保存的两小时课次一致', async t => {
  const {db,sqlite} = fixture();
  t.after(() => sqlite.close());
  const body = {stage:'senior',subject:'total',scope:'enrolled_subjects',startScore:100,targetScore:190,
    examDate:'2027-03-03',delivery:true,learningAbility:'regular',
    subjects:[{subjectKey:'math',startScore:40,targetScore:90},{subjectKey:'en',startScore:60,targetScore:100}]};
  const options = {userId,body,studyMode:'full_time',allowedSubjects:['math','en'],enrolledSubjectScope:true,
    now:'2026-12-03T04:00:00.000Z'};
  const {preview,previewToken,currentRevisions} = await generateDynamicStudyPlan(db,options);
  assert.equal(preview.feasible,true,preview.feasibility.message);
  assert.equal(preview.delivery.effectiveDays,77);
  const estimates = new Map(preview.delivery.subjectSummaries.map(course => [course.subjectKey,course]));
  const math = estimates.get('math');
  const english = estimates.get('en');
  assert.ok(math.lessonCount >= 34 && math.lessonCount <= 38);
  assert.ok(english.lessonCount >= 18 && english.lessonCount <= 22);
  assert.equal(math.allocation.faceToFaceMinutes,math.lessonCount*120);
  assert.equal(english.allocation.faceToFaceMinutes,english.lessonCount*120);
  assert.equal(math.allocation.soloMinutes + math.allocation.closedBookMinutes,7183);
  assert.equal(english.allocation.soloMinutes + english.allocation.closedBookMinutes,10325);
  assert.equal(preview.delivery.timeLessonCount,math.timeLessonCount+english.timeLessonCount);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM user_lesson_plans').get().n,0);

  const {plan:saved} = await generateDynamicStudyPlan(db,{...options,body:{
    ...body,confirm:true,previewToken,expectedRevisions:currentRevisions
  }});
  assert.equal(saved.delivery.lessonCount,preview.delivery.lessonCount);
  assert.equal(saved.delivery.timeLessonCount,preview.delivery.timeLessonCount);
  assert.deepEqual(saved.delivery.allocation,preview.delivery.allocation);
  assert.equal(saved.estimatedMinutes,preview.delivery.requiredMinutes);
  const lessons = sqlite.prepare(
    'SELECT subject,lesson_date,lesson_json FROM user_lesson_plans WHERE user_id=? ORDER BY lesson_number'
  ).all(userId);
  assert.equal(lessons.length,math.lessonCount+english.lessonCount);
  for (const course of [math,english]) {
    const persisted = saved.delivery.subjectSummaries.find(item => item.subjectKey === course.subjectKey);
    assert.equal(persisted.timeLessonCount,course.timeLessonCount);
    assert.equal(persisted.faceToFaceWeight,course.faceToFaceWeight);
    assert.equal(persisted.foundationCoefficient,course.foundationCoefficient);
    assert.equal(lessons.filter(lesson => lesson.subject === course.subjectKey).length,course.lessonCount);
  }
  assert.ok(lessons.every(lesson => lesson.lesson_date >= '2026-12-03' && lesson.lesson_date < body.examDate
    && new Date(lesson.lesson_date + 'T00:00:00Z').getUTCDay() !== 1 && JSON.parse(lesson.lesson_json).minutes === 120));
  assert.equal(new Set(lessons.flatMap(row => JSON.parse(row.lesson_json).topics
    .filter(topic => !topic.revisit).map(topic => topic.nodeId))).size,preview.netNodes);

  const removeWeight = sqlite.prepare(`UPDATE user_subject_plans
    SET plan_json=json_remove(plan_json,'$.delivery.course.faceToFaceWeight') WHERE user_id=? AND subject=?`);
  const reread = async () => (await getDynamicStudyPlan(db,{
    userId, stage:'senior', subject:'total', allowedSubjects:options.allowedSubjects, now:options.now
  })).plan.delivery;
  removeWeight.run(userId,'en');
  const mixed = await reread();
  assert.equal(mixed.timeLessonCount,math.timeLessonCount+Math.ceil(english.requiredMinutes*.30/120));
  removeWeight.run(userId,'math');
  const legacy = await reread();
  assert.equal(legacy.timeLessonCount,Math.ceil(legacy.requiredMinutes*.30/120));
  assert.equal(legacy.lessonCount,lessons.length);
});

test('逆算课次、真题与背诵按同一版本写入，课堂母题通过不冒充验收，听课确认可重试', async () => {
  const {db,sqlite} = fixture();
  const memorization = sqlite.prepare(`INSERT INTO art_recitation_bank (item_id,subject_key,category,title,content_text,manual_node_id,content_hash)
    VALUES (?, 'math','公式','数学学习要点','先核对定理条件再写推导。',?,?)`);
  for (const node of FULL_MANUAL_CATALOG.junior.math.flatNodes) memorization.run(`rec-${node.nodeId}`,node.nodeId,`hash-${node.nodeId}`);
  const input = {...oneSubject,startScore:60,targetScore:74,delivery:true,dailyMinutes:1,examDate:'2027-05-31'};
  const assessment = await previewFor(db,input);
  assert.equal(assessment.preview.feasible,true);
  const model = assessment.preview.delivery;
  assert.equal(model.dailyLimit,240);
  const [course] = model.subjectSummaries;
  const nominalMinutes = course.frictionMinutes + course.mockMinutes + (course.prerequisiteMinutes || 0);
  assert.equal(model.timeLessonCount,estimateFaceToFaceLessons(nominalMinutes,1.35));
  assert.equal(model.allocation.faceToFaceMinutes,model.lessonCount*120);
  const reviewRequests = model.lessons.reduce((sum,lesson) => sum+lesson.phaseBindings.review.requested,0);
  assert.equal(model.questionTotals.total.requested,5*assessment.preview.netNodes+reviewRequests);
  assert.equal(model.questionTotals.total.requested,model.questionTotals.total.bound+model.questionTotals.total.missing);
  assert.ok(model.dailySchedule.every(day => day.minutes<=240));
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM user_lesson_plans').get().n,0);
  const saved = (await save(db,input,assessment)).plan;
  assert.equal(saved.delivery.lessonCount,model.lessonCount);
  assert.equal(saved.targetQuestionCount,saved.delivery.questionTotals.total.bound);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM user_lesson_plans').get().n,model.lessonCount);
  assert.equal(sqlite.prepare('SELECT SUM(planned_questions) n FROM user_daily_tasks').get().n,model.questionTotals.total.bound);
  const task = saved.tasks.find(item => item.questionTotals?.acceptance.bound > 0);
  const mother = task.questionTotals.mother.questionIds[0];
  const acceptance = task.questionTotals.acceptance.questionIds[0];
  const assignedRecitation = saved.delivery.dailySchedule.flatMap(day => day.recitations).find(row => row.itemIds.length);
  const scope = {userId,stage:'junior',subject:'math',planId:saved.planId};
  assert.equal((await getAssignedPlanRecitations(db,{...scope,itemIds:assignedRecitation.itemIds}))[0].item_id,assignedRecitation.itemIds[0]);
  await assert.rejects(getAssignedPlanRecitations(db,{...scope,itemIds:['unknown']}),{code:'recitation_not_assigned'});
  const lessonRequest = {...scope,lessonId:saved.delivery.lessons[0].lessonId,now:initialTime};
  await assert.rejects(getDynamicPlanLesson(db,{...lessonRequest,userId:'someone-else'}),{code:'lesson_plan_not_found'});
  await assert.rejects(completeDynamicPlanLesson(db,lessonRequest),{code:'lesson_completion_blocked'});
  sqlite.prepare(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province,study_rhythm)
    VALUES (?,'学习者','junior','初三','graduation_sprint','湖北','full_time')`).run(userId);
  sqlite.prepare("INSERT INTO users(student_id,id,display_name,role) VALUES (?,'student_1','学生','student'),('teacher_1','staff_1','测试老师','teacher')").run(userId);
  sqlite.exec("INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at) VALUES('link1','staff_1','student_1','math','active','staff_1','2026-12-01')");
  const booking=sqlite.prepare(`INSERT INTO lesson_reservations(id,source,lesson_id,student_id,teacher_id,subject,lesson_date,start_minute,end_minute)
    SELECT 'slot1','score',lesson_id,user_id,'staff_1',subject,lesson_date,510,630 FROM user_lesson_plans WHERE lesson_id=? RETURNING version,lesson_date`).get(lessonRequest.lessonId);
  Object.assign(lessonRequest,{confirmUsage:true,bookingVersion:booking.version,now:booking.lesson_date+'T11:00:00+08:00'});
  const taught = await completeDynamicPlanLesson(db,{...lessonRequest,completedBy:'teacher'});
  assert.equal(taught.plan.deliveryProgress.completedLessons,1);
  assert.equal(taught.plan.revision,saved.revision+1);
  assert.equal((await completeDynamicPlanLesson(db,lessonRequest)).plan.revision,taught.plan.revision);
  sqlite.prepare('UPDATE user_subject_plans SET started_at=? WHERE user_id=?').run(initialTime,userId);
  const log = sqlite.prepare(`INSERT INTO user_question_logs(id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id)
    VALUES (?,?,?,?,'junior','math','online',1,?,?)`);
  log.run('mother-score',userId,mother,task.nodeId,initialTime,'mother-score');
  const afterMother = (await getDynamicStudyPlan(db,{...scope,now:initialTime})).plan;
  assert.equal(afterMother.deliveryProgress.attemptedQuestions,1);
  assert.equal(afterMother.tasks.find(item=>item.taskId===task.taskId).completedCorrect,0);
  log.run('acceptance-score',userId,acceptance,task.nodeId,initialTime,'acceptance-score');
  const afterAcceptance = (await getDynamicStudyPlan(db,{...scope,now:initialTime})).plan;
  assert.equal(afterAcceptance.deliveryProgress.correctQuestions,2);
  assert.equal(afterAcceptance.tasks.find(item=>item.taskId===task.taskId).completedCorrect,1);
  const pendingLesson = afterAcceptance.delivery.lessons.find(lesson=>lesson.status!=='done');
  const late = timestampAfter(pendingLesson.date,3);
  const warning = (await getDynamicStudyPlan(db,{...scope,now:late})).plan;
  assert.equal(warning.lagStatus,'warning');
  const catchup = (await adjustDynamicStudyPlan(db,{userId,now:late,body:{...scope,choice:'catchup',expectedRevision:warning.revision}})).plan;
  assert.equal(catchup.targetScore,saved.targetScore);
  assert.ok(catchup.adjustment.catchupDays.length);
  assert.equal(catchup.delivery.allocation.faceToFaceMinutes,catchup.delivery.lessonCount*120);
  assert.equal(catchup.delivery.requiredMinutes,Object.values(catchup.delivery.allocation).reduce((sum,minutes) => sum+minutes,0));
  assert.equal(catchup.subjectPlan.timeLessonCount,catchup.delivery.timeLessonCount);
  assert.equal(catchup.estimatedMinutes,catchup.delivery.requiredMinutes);
  assert.equal(catchup.delivery.lessons.find(lesson=>lesson.lessonId===lessonRequest.lessonId).status,'done');
  assert.ok(catchup.delivery.lessons.find(lesson=>lesson.lessonId===pendingLesson.lessonId).date>=late.slice(0,10));
  const overdueAgain = timestampAfter(catchup.adjustment.catchupDays.at(-1),3);
  const delayed = (await getDynamicStudyPlan(db,{...scope,now:overdueAgain})).plan;
  const lower = (await adjustDynamicStudyPlan(db,{userId,now:overdueAgain,body:{...scope,choice:'lower',expectedRevision:delayed.revision}})).plan;
  assert.ok(lower.targetScore<saved.targetScore);
  assert.equal(lower.delivery.lessons.find(lesson=>lesson.lessonId===lessonRequest.lessonId).status,'done');
});

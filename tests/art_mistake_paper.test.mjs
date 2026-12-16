import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { handleArtLearning } from '../src/art-learning.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const day1 = '2026-12-08';
const day2 = '2026-12-09';
const day3 = '2026-12-10';
const accountA = 'acct_' + 'a'.repeat(32);
const accountB = 'acct_' + 'b'.repeat(32);

function wrapDb(sql) {
  const statement = (query, args = []) => ({
    bind: (...nextArgs) => statement(query, nextArgs),
    first: async () => sql.prepare(query).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(query).all(...args) }),
    run: async () => ({ meta: sql.prepare(query).run(...args) }),
    execute() {
      const stmt = sql.prepare(query);
      return stmt.columns().length ? { results: stmt.all(...args) } : { meta: stmt.run(...args) };
    }
  });
  return {
    prepare: statement,
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const data = statements.map(stmt => stmt.execute());
        sql.exec('COMMIT');
        return data;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

function createFixture(t) {
  const sql = new DatabaseSync(':memory:');
  const handoutSql = new DatabaseSync(':memory:');
  t.after(() => { sql.close(); handoutSql.close(); });

  sql.exec(read('migrations/20270104_art_study_progress.sql'));
  sql.exec(read('schema.sql'));
  sql.exec(read('paper-worker.mjs').match(/CREATE TABLE IF NOT EXISTS art_node_light_table .*?(?=`)/)[0]);
  sql.exec(read('paper-worker.mjs').match(/CREATE TABLE IF NOT EXISTS art_wrong_book .*?(?=`)/)[0]);
  for (const m of [
    '20261208_teacher_classroom.sql',
    '20261210_art_100d_universal.sql',
    '20261210_art_120d_foundation.sql',
    '20261210_art_closed_quiz.sql',
    '20261210_art_recitation_review.sql',
    '20261210_art_weekly_exams.sql',
    '20261210_art_mock_papers.sql',
    '20261211_art_120d_explanations.sql',
    '20261216_art_classic_units.sql',
    '20261216_subject_levels.sql',
    '20261227_art_gaokao_weekly.sql',
    '20270105_art_mistakes.sql',
    '20270106_art_mistake_extensions.sql',
    '20270107_art_mistake_papers.sql',
    '20270108_art_mistake_fourth_source_triggers.sql'
  ]) {
    sql.exec(read('migrations/' + m));
  }

  handoutSql.exec(read('migrations/20270101_senior_math_handouts.sql'));
  handoutSql.exec(read('migrations/20270102_senior_math_handout_students.sql'));

  sql.exec(`
    INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
      VALUES ('learner-a','学员甲','senior','高三','graduation_sprint','湖北'),
             ('learner-b','学员乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band)
      VALUES ('learner-a','${accountA}','student','art_full','["math","cn"]','art'),
             ('learner-b','${accountB}','student','art_full','["math","cn"]','art');
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,selected_subjects_json)
      VALUES ('p-a','learner-a','学员甲','${day1}','2027-07-31','["math","cn"]'),
             ('p-b','learner-b','学员乙','${day1}','2027-07-31','["math","cn"]');
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title,sort_order)
      VALUES ('node-set','senior','math','数学',3,'集合的基本运算',1),
             ('node-func','senior','math','数学',3,'函数单调性',2),
             ('node-cn','senior','cn','语文',3,'古诗文名句',3);
    INSERT INTO art_node_light_table(profile_id,node_id,subject_key,chapter_id,chapter_title,node_title,sort_order,current_light,strategy_tag,need_teacher)
      VALUES ('p-a','node-set','math','','集合','集合的基本运算',1,'red','重点攻克',1),
             ('p-a','node-func','math','','函数','函数单调性',2,'yellow','强化抢分',0);
    INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status,is_passed,need_teacher)
      VALUES ('prog-1','learner-a','node-set','red',0,1);
  `);

  const db = wrapDb(sql);
  const handoutDb = wrapDb(handoutSql);
  const env = { DB: db, SENIOR_MATH_HANDOUT_DB: handoutDb };
  const identities = {
    a: { role: 'student', studentId: 'learner-a', gradeBand: 'art' },
    b: { role: 'student', studentId: 'learner-b', gradeBand: 'art' }
  };
  const services = {
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    sameOrigin: () => true,
    readJsonBody: request => request.json(),
    resolveAccessIdentity: request => identities[request.headers.get('Actor')],
    loadSceneAccount: async () => ({ learnerCategory: 'art_full' })
  };

  const call = async (actor, path, day, body) => {
    const url = new URL('/api/v1/art-learning/' + path, 'https://example.test');
    const req = new Request(url, {
      headers: { Actor: actor },
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined
    });
    const res = await handleArtLearning(req, env, url, services, day);
    return { status: res.status, ...await res.json() };
  };

  return { sql, handoutSql, call };
}

test('四大来源整合同步、筛选与两种组卷模式优先级', async t => {
  const { sql, handoutSql, call } = createFixture(t);

  // 1. 背诵错卡 (100d)
  sql.exec(`INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,chapter,teacher_recite_content,student_test_content,answers,answer_mode)
    VALUES ('c-math-1','math',1,1,'集合概念','交集是共有元素','交集是{{blank}}元素','["共有"]','auto');
    INSERT INTO art_study_marks VALUES ('learner-a','100d:unmastered',1,'math','c-math-1','${day1}');`);

  // 2. 基础训练错题 (120d + 4维详解)
  sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,grading_mode,source)
    VALUES ('q-func-1','math',1,1,'函数单调性','已知 f(x)=x^2，哪项正确？','["A. 在(0,+∞)递增","B. 递减"]','A','二次函数开口向上。','choice','{"manualNodeId":"node-func"}')`).run();
  sql.prepare(`INSERT INTO art_120d_explanations(question_id,detail_analysis_json,linked_cards_json,linked_guides_json)
    VALUES ('q-func-1',?,?,?)`).run(
    JSON.stringify({
      hook_line: '看对称轴与开口方向。',
      formula_or_model: '开口向上抛物线在对称轴右侧递增。',
      step_by_step: [{ step_title: '找对称轴', action: '对称轴为 x=0', pitfall: '勿忘区间端点' }, { step_title: '判单调性', action: '结论：选 A。', pitfall: '区分递增与递减' }],
      prerequisite_basics: ['二次函数图像']
    }),
    '[]', '[]'
  );
  sql.prepare(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,progress_version,state,result_json,submitted_at)
    VALUES ('att-120','120d','learner-a',1,'math','initial','["q-func-1"]',0,'submitted',?,'${day1}')`)
    .run(JSON.stringify({ items: [{ id: 'q-func-1', correct: false }] }));

  // 3. 周考错题 (weekly)
  const wkItem = {
    id: 'q-wk-1', sourceType: '120d', sourceDay: 2, stem: '1+1=?', options: [], gradingMode: 'exact',
    expected: '2', analysis: '基本加法', module: '代数运算', nodeId: 'node-set'
  };
  sql.prepare(`INSERT INTO art_weekly_exams(exam_id,student_id,week_index,subject_key,opens_on,practice,status,question_snapshot_json,attempt_items_json,result_json,created_at,submitted_at,graded_at)
    VALUES ('wk-1','learner-a',1,'math','${day1}',0,'graded',?,?,?,'${day1}','${day1}','${day1}')`)
    .run(JSON.stringify([wkItem]), JSON.stringify(['q-wk-1']), JSON.stringify({ items: [{ id: 'q-wk-1', correct: false }] }));

  // 4a. 讲义错题 (handout via SENIOR_MATH_HANDOUT_DB)
  handoutSql.exec(`
    INSERT INTO senior_math_handout_runs(id,status,published_at) VALUES ('run-1','published','${day1}');
    INSERT INTO senior_math_handout_documents(run_id,id,title,chapter,ordinal) VALUES ('run-1','doc-1','集合精讲（学生版）','集合',1);
    INSERT INTO senior_math_handout_questions(run_id,id,document_id,ordinal,type,stem_json,options_json,answer_json,explanation_json,grading_json)
      VALUES ('run-1','hq-1','doc-1',1,'single','[{"type":"text","text":"设集合 A={1,2}, B={2,3}，则 A∩B=?"}]',
        '[{"label":"A","runs":[{"type":"text","text":"{2}"}]},{"label":"B","runs":[{"type":"text","text":"{1,2,3}"}]}]',
        '["A"]','[{"title":"解析","runs":[{"type":"text","text":"取公共元素 2"}]}]','{"choice":true}');
    INSERT INTO senior_math_handout_student_progress(run_id,student_id,question_id,attempt_count,correct_count,wrong_count,last_correct,last_attempt_at)
      VALUES ('run-1','learner-a','hq-1',1,0,1,0,'${day1}T10:00:00Z');
  `);

  // 4b. 回填/靶向错题 (backfill via art_wrong_book)
  sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig)
    VALUES ('qb-set-1','senior','math','node-set','基础','解答','已知集合 A={1,2}，写出子集个数及说明。','[]','共有4个子集，包含空集与自身','2^2=4 个子集','h1','s1')`).run();
  sql.prepare(`INSERT INTO art_wrong_book(wrong_id,profile_id,q_id,subject_key,manual_node_id,node_title,first_wrong_date,last_wrong_date,wrong_count,status,teacher_note)
    VALUES ('wb-1','p-a','qb-set-1','math','node-set','集合的基本运算','${day1}','${day1}',3,'stubborn','注意空集也是子集')`).run();

  // 4c. 模考手写错题 (mock via art_mock_wrong_questions)
  sql.prepare(`INSERT INTO art_mock_papers(paper_id,year,region,subject_key,title,total_points,duration_minutes,published)
    VALUES ('mpaper-1',2025,'全国卷','cn','语文模考卷',150,150,1)`).run();
  sql.prepare(`INSERT INTO art_mock_attempts(attempt_id,paper_id,student_id,paper_json,purpose,mode,status,started_at,deadline_at,total_points)
    VALUES ('m-att-1','mpaper-1','learner-a','{}','stage','online','graded','${day1}','${day1}',150)`).run();
  sql.prepare(`INSERT INTO art_mock_wrong_questions(attempt_id,student_id,wrong_key,paper_id,subject_key,question_id,question_json,score,graded_at)
    VALUES ('m-att-1','learner-a','jkj:mpaper-1:mq1','mpaper-1','cn','mq1',?,'0','${day1}')`)
    .run(JSON.stringify({ id: 'mq1', number: '1', section: '默写', kind: 'fill', points: 5, stem: '落霞与孤鹜齐飞，______。', answer: '秋水共长天一色', explanation: '《滕王阁序》名句', nodeIds: ['node-cn'] }));

  const sumRes = await call('a', 'summary', day2);
  assert.equal(sumRes.status, 200);
  assert.equal(sumRes.bySource.recitation.pending, 1);
  assert.equal(sumRes.bySource.practice.pending, 1);
  assert.equal(sumRes.bySource.weekly.pending, 1);
  assert.equal(sumRes.bySource.handout.pending, 3);
  assert.equal(sumRes.pending, 6);
  assert.equal(sumRes.due, 6);

  const handoutList = await call('a', 'list?source=handout&state=due', day2);
  assert.equal(handoutList.status, 200);
  assert.equal(handoutList.items.length, 3);
  assert.equal(handoutList.items[0].occurrences, 3); // high-frequency backfill first

  // Manual selected assembly (cross-source 3 items)
  const pickedIds = [
    (await call('a', 'list?source=practice', day2)).items[0].id,
    (await call('a', 'list?source=recitation', day2)).items[0].id,
    handoutList.items.find(x => x.kind === 'handout').id
  ];
  const selPaper = await call('a', 'paper-create', day2, { mode: 'selected', ids: pickedIds });
  assert.equal(selPaper.status, 200);
  assert.equal(selPaper.paper.total, 3);
  assert.equal(selPaper.paper.items[0].question.studyAid.detailAnalysis.hook_line, '看对称轴与开口方向。');
  assert.equal(selPaper.paper.items[0].question.expected, undefined);

  // Filtered smart assembly with limit=2 (prioritizes high-frequency / due items)
  const filtPaper = await call('a', 'paper-create', day2, { mode: 'filtered', source: 'handout', state: 'due', limit: 2 });
  assert.equal(filtPaper.status, 200);
  assert.equal(filtPaper.paper.total, 2);
  assert.equal(filtPaper.paper.items[0].kind, 'backfill');
});

test('错题卷按已判题计分，无标准答案保留观察进度并提交老师复核', async t => {
  const {sql,call}=createFixture(t);
  sql.exec(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,grading_mode)
    VALUES ('open','math',1,1,'开放题','写出思路','[]','略','','rubric'),
      ('key','math',1,2,'填空','1+1=?','[]','2','','exact');
    INSERT INTO art_mistake_events VALUES ('learner-a','120d','math','open','a','${day1}',1),
      ('learner-a','120d','math','key','a','${day1}',1);
    UPDATE art_mistakes SET streak=1 WHERE item='open'`);
  const ids = sql.prepare('SELECT id FROM art_mistakes ORDER BY item DESC').all().map(r=>r.id);
  const {paper} = await call('a','paper-create',day2,{mode:'selected',ids});
  const result = await call('a','paper-submit',day2,{paperId:paper.paperId,answers:{[ids[0]]:'略',[ids[1]]:'２'}});
  assert.deepEqual([result.score,result.gradedCount,result.pendingCount,result.accuracy],[1,1,1,100]);
  assert.deepEqual(result.items.map(q=>q.score),[null,1]);
  assert.equal(result.items[0].correct,null);
  assert.equal(result.stats.wrongReset,0);
  const row = sql.prepare("SELECT streak,pending_answer FROM art_mistakes WHERE item='open'").get();
  assert.deepEqual([row.streak,row.pending_answer],[1,'略']);
  const history = await call('a','paper-history',day2);
  assert.equal(history.records[0].gradedCount,1);
});

test('整卷自动判分（含主观题免卡顿）、同日再练提示与跨天消灯回写考点灯态', async t => {
  const { sql, call } = createFixture(t);

  sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,grading_mode,source)
    VALUES ('q-set-1','math',1,1,'集合的基本运算','1+2=?','["A. 2","B. 3"]','B','1+2=3','choice','{"manualNodeId":"node-set"}')`).run();
  sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig)
    VALUES ('qb-subj','senior','math','node-set','基础','解答','简述集合元素的三个特性。','[]','确定性、互异性、无序性','集合元素具备确定性、互异性、无序性。','h2','s2')`).run();
  sql.prepare(`INSERT INTO art_wrong_book(wrong_id,profile_id,q_id,subject_key,manual_node_id,node_title,first_wrong_date,last_wrong_date,wrong_count,status)
    VALUES ('wb-subj','p-a','qb-subj','math','node-set','集合的基本运算','${day1}','${day1}',1,'stubborn')`).run();
  sql.prepare(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,progress_version,state,result_json,submitted_at)
    VALUES ('att-s','120d','learner-a',1,'math','initial','["q-set-1"]',0,'submitted',?,'${day1}')`)
    .run(JSON.stringify({ items: [{ id: 'q-set-1', correct: false }] }));

  // Day 1: same day as recorded -> first pass transitions 0/2 -> 1/2
  const list1 = await call('a', 'list', day1);
  assert.equal(list1.items.length, 2);
  const mChoice = list1.items.find(x => x.kind === '120d');
  const mSubj = list1.items.find(x => x.kind === 'backfill');

  const p1 = await call('a', 'paper-create', day1, { mode: 'selected', ids: [mChoice.id, mSubj.id] });
  assert.equal(p1.status, 200);
  const sub1 = await call('a', 'paper-submit', day1, {
    paperId: p1.paper.paperId,
    answers: {
      [mChoice.id]: 'B',
      [mSubj.id]: '集合元素具有确定性，互异性和无序性'
    }
  });
  assert.equal(sub1.status, 200);
  assert.equal(sub1.score, 2);
  assert.equal(sub1.total, 2);
  assert.equal(sub1.stats.firstPass, 2);
  assert.equal(sub1.items[0].newStreak, 1);
  assert.equal(sub1.items[1].correct, true); // subjective graded immediately without waiting
  assert.equal(sub1.items[1].newStreak, 1);

  // Idempotent replay
  const replay = await call('a', 'paper-submit', day1, { paperId: p1.paper.paperId, answers: {} });
  assert.equal(replay.replayed, true);
  assert.equal(replay.score, 2);

  // Same-day repeat on Day 1: still allowed to practice, stays 1/2 with explicit rule message
  const pSame = await call('a', 'paper-create', day1, { mode: 'selected', ids: [mChoice.id] });
  const subSame = await call('a', 'paper-submit', day1, {
    paperId: pSame.paper.paperId,
    answers: { [mChoice.id]: 'B' }
  });
  assert.equal(subSame.status, 200);
  assert.equal(subSame.score, 1);
  assert.equal(subSame.stats.sameDayRepeat, 1);
  assert.equal(subSame.items[0].newStreak, 1);
  assert.match(subSame.items[0].ruleMessage, /今日已计入 1 次有效过关，需到可复测日期（2026-12-09）再答对 1 次完成消灯/);

  // Day 2: cross-day retest -> choice wrong resets 1/2 -> 0/2; subjective correct clears 1/2 -> 2/2
  const p2 = await call('a', 'paper-create', day2, { mode: 'selected', ids: [mChoice.id, mSubj.id] });
  const sub2 = await call('a', 'paper-submit', day2, {
    paperId: p2.paper.paperId,
    answers: {
      [mChoice.id]: 'A', // wrong!
      [mSubj.id]: '确定性、互异性、无序性' // right -> cleared!
    }
  });
  assert.equal(sub2.status, 200);
  assert.equal(sub2.score, 1);
  assert.equal(sub2.stats.wrongReset, 1);
  assert.equal(sub2.stats.cleared, 1);
  assert.equal(sub2.items[0].newStreak, 0);
  assert.equal(sub2.items[0].occurrences, 2);
  assert.equal(sub2.items[0].lastOn, day2);
  assert.equal(sub2.items[1].newStreak, 2);
  // Because mChoice failed on node-set in the same paper, node-set stays red!
  assert.equal(sql.prepare("SELECT current_light FROM art_node_light_table WHERE profile_id='p-a' AND node_id='node-set'").get().current_light, 'red');

  // Pending list now has only mChoice (mSubj moved to cleared)
  const pendingDay2 = await call('a', 'list?state=pending', day2);
  assert.deepEqual(pendingDay2.items.map(x => x.id), [mChoice.id]);
  assert.equal((await call('a', 'list?state=cleared', day2)).items.length, 1);

  // Day 3: mChoice passes once (0 -> 1); Day 3+1 (2026-12-11): mChoice clears (1 -> 2) and node-set turns green!
  const p3 = await call('a', 'paper-create', day3, { mode: 'selected', ids: [mChoice.id] });
  const sub3 = await call('a', 'paper-submit', day3, { paperId: p3.paper.paperId, answers: { [mChoice.id]: 'B' } });
  assert.equal(sub3.items[0].newStreak, 1);

  const day4 = '2026-12-11';
  const p4 = await call('a', 'paper-create', day4, { mode: 'selected', ids: [mChoice.id] });
  const sub4 = await call('a', 'paper-submit', day4, { paperId: p4.paper.paperId, answers: { [mChoice.id]: 'B' } });
  assert.equal(sub4.items[0].newStreak, 2);
  assert.equal(sub4.stats.cleared, 1);
  assert.equal(sub4.summary.pending, 0);
  assert.equal(sql.prepare("SELECT current_light FROM art_node_light_table WHERE profile_id='p-a' AND node_id='node-set'").get().current_light, 'green');
  assert.equal(sql.prepare("SELECT light_status, is_passed FROM student_manual_progress WHERE student_id='learner-a' AND node_id='node-set'").get().light_status, 'green');

  // Paper history and cross-student isolation
  const hist = await call('a', 'paper-history', day4);
  assert.equal(hist.status, 200);
  assert.ok(hist.records.length >= 4);
  const detail = await call('a', 'paper-history?paperId=' + encodeURIComponent(p4.paper.paperId), day4);
  assert.equal(detail.status, 200);
  assert.equal(detail.paper.score, 1);

  assert.equal((await call('b', 'paper-create', day4, { mode: 'selected', ids: [mChoice.id] })).status, 404);
  assert.equal((await call('b', 'paper-submit', day4, { paperId: p4.paper.paperId, answers: {} })).status, 404);
  assert.equal((await call('b', 'paper-history?paperId=' + encodeURIComponent(p4.paper.paperId), day4)).status, 404);
});

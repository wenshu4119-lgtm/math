import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import { ART_FOUNDATION_SUBJECTS, chooseFoundationWindow, listStudentFoundation, loadLessonPrerequisiteQuestions } from '../art-foundation.mjs';
import { writeRbacAccount } from '../rbac-account-store.mjs';
import { compilePack } from '../scripts/art-foundation-pack/build.mjs';

const load = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const nodeId = 'senior_math_c1_i1';
const date = '2026-12-02T06:00:00Z';
const planRows = (gap = 110) => ART_FOUNDATION_SUBJECTS.map((subject, index) => ({
  subject, start_score: 50, target_score: 50 + (index === 0 ? gap - 50 : 10), started_at: date, exam_date: '2027-06-07',
  plan_json: JSON.stringify({ groupId: 'scope', planScope: 'total' })
}));

test('艺考前 3 周专项银行保有 360 道唯一题和六个已发布学科', async () => {
  const rows = await compilePack();
  assert.equal(rows.length, 360);
  assert.equal(new Set(rows.map(row => row.question.q_id)).size, 360);
  assert.deepEqual([...new Set(rows.map(row => row.question.subject_key))].sort(), [...ART_FOUNDATION_SUBJECTS].sort());
  const dashboard = load('frontend/modules/module-student-dashboard.js');
  assert.match(dashboard, /今日必做 3 步行动卡/u);
  assert.match(dashboard, /action === 'practice' && showFoundation[\s\S]+artFoundation\?\.mountPack\(foundation, state\)/u);
});

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(load('schema.sql'));
  sqlite.exec(load('migrations/20261204_four_role_accounts.sql'));
  sqlite.exec(load('migrations/20261211_art_kickoff_knowledge.sql'));
  sqlite.exec(load('migrations/20261211_art_foundation_items.sql'));
  const DB = { prepare(sql) {
    const bind = (...args) => ({ first: async () => sqlite.prepare(sql).get(...args),
      all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }) });
    return { ...bind(), bind };
  }, batch: async statements => Promise.all(statements.map(entry => entry.run())) };
  const addQuestion = sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
    answer_text,analysis_text,text_hash,semantic_sig,review_status) VALUES(?,?,?,?,'基础','填空','先核对题干给出的条件再运算。','4','代入条件逐步计算。',?,?,'approved')`);
  const addItem = sqlite.prepare(`INSERT INTO art_foundation_items VALUES(?,?,?,?,?,?,?,?,?)`);
  function item(track, stage, subject, node, sequence) {
    const id = `${track}_${subject}_${sequence}`;
    addQuestion.run(id, stage, subject, node, id, id);
    addItem.run('fx_' + id, track, stage, subject, id, node, `专题 ${sequence}`, sequence, 1);
    return id;
  }
  return { DB, sqlite, addQuestion, item };
}

test('低起点根据六科真实分差自动开启，限定 21 天并遵守全脱产周一休整', () => {
  const choose = (rows, now) => chooseFoundationWindow({ category: 'art_full', rows, now });
  assert.equal(choose(planRows(99), date), null);
  assert.equal(choose(planRows(100), date).gap, 100);
  assert.equal(choose(planRows(), '2026-12-06T18:00:00Z').rest, true);
  assert.equal(choose(planRows(), '2026-12-22T08:00:00Z').day, 21);
  assert.equal(choose(planRows(), '2026-12-23T08:00:00Z'), null);
  assert.equal(choose(planRows().slice(1), date), null);
  const options = { category: 'senior_burst', subjectKey: 'math', now: date };
  const rows = [{ ...planRows()[1], start_score: 27, target_score: 47 }];
  assert.equal(chooseFoundationWindow({ rows, ...options }).gap, 100);
  assert.equal(chooseFoundationWindow({ rows, ...options, category: 'junior_burst' }), null);
});

test('专项优先薄弱节点，排除已过关题并扣除今天已经答对的题量', async t => {
  const { DB, sqlite, item } = fixture(t);
  const plan = sqlite.prepare(`INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,
    daily_minutes,plan_json,started_at,created_at,updated_at) VALUES (?, 'sample',?,'senior',?,?,?,120,?,?,?,?)`);
  for (const row of planRows()) plan.run('scope_' + row.subject, row.subject, row.start_score, row.target_score,
    row.exam_date, row.plan_json, date, date, date);
  const subject = 'math';
  const wrong = 'senior_math_c1_i2';
  const ids = Array.from({ length: 6 }, (_, i) => item('senior_foundation', 'senior', subject, i === 5 ? wrong : nodeId, i + 1));
  sqlite.prepare(`INSERT INTO user_question_logs (id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id)
    VALUES ('a','sample',?,?,'senior','math','online',1,?,'submission_a')`).run(ids[0], nodeId, date);
  sqlite.prepare(`INSERT INTO user_qbank_node_progress(user_id,node_id,stage,subject,light,attempts,correct,wrong,last_attempt_at)
    VALUES ('sample',?,'senior','math','red',1,0,1,?)`).run(wrong, date);
  const { assignments } = await listStudentFoundation(DB, { learnerCategory: 'art_full', studentId: 'sample' }, { subjectKey: subject, now: date });
  assert.equal(assignments[0].total, 6);
  assert.equal(assignments[0].solved, 1);
  assert.equal(assignments[0].assigned.length, 3);
  assert.equal(assignments[0].assigned[0].questionId, ids[5]);
  assert.ok(assignments[0].assigned.every(row => row.questionId !== ids[0]));
});

test('先修微题在英语地理前五课覆盖 20 题，第六课间隔复现，后续课程不插入', async t => {
  const { DB, item } = fixture(t);
  for (const subject of ['en','geo']) {
    const expected = Array.from({ length: 20 }, (_, i) => item('junior_prerequisite', 'junior', subject, '', i + 1));
    const daily = await Promise.all(Array.from({ length: 6 }, (_, i) => loadLessonPrerequisiteQuestions(DB, subject, i + 1)));
    assert.deepEqual(daily.slice(0,5).flat().map(row => row.qId), expected);
    assert.equal(daily[5].length, 4);
    assert.deepEqual(await loadLessonPrerequisiteQuestions(DB, subject, 7), []);
  }
});

test('艺考今日保底从独立专项表选当前周题目并保留旧题池', async t => {
  const { DB, sqlite, addQuestion, item } = fixture(t);
  sqlite.exec(load('scripts/art-foundation-pack/release/import.sql').split('SELECT CASE')[0]);
  sqlite.prepare(`INSERT INTO manual_nodes (node_id,stage,subject_key,subject_label,node_level,title)
    VALUES (?,'senior','math','数学',3,'集合基础')`).run(nodeId);
  const plan = sqlite.prepare(`INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,
    daily_minutes,plan_json,started_at,created_at,updated_at) VALUES (?, 'sample',?,'senior',?,?,?,120,?,?,?,?)`);
  for (const row of planRows()) plan.run('scope_' + row.subject, row.subject, row.start_score, row.target_score,
    row.exam_date, row.plan_json, date, date, date);
  const previous = item('senior_foundation', 'senior', 'math', nodeId, 1);
  const [firstWeek, secondWeek] = [1, 2].map(week => {
    const qId = `art_foundation_pack_v1_math_00${week}`;
    addQuestion.run(qId, 'senior', 'math', nodeId, qId, qId);
    sqlite.prepare(`INSERT INTO art_foundation_pack_items (q_id,node_id,tags,week,topic,process_svg)
      VALUES (?,?,'["art_foundation_pack"]',?,?,'<svg viewBox="0 0 10 10"/>')`).run(qId, nodeId, week, `第 ${week} 周图解`);
    return qId;
  });
  const assignments = now => listStudentFoundation(DB, { learnerCategory: 'art_full', studentId: 'sample' }, { subjectKey: 'math', now })
    .then(pack => pack.assignments[0]);
  const first = await assignments(date);
  assert.equal(first.total, 3);
  assert.deepEqual(first.assigned.map(row => row.questionId), [firstWeek, previous]);
  const second = await assignments('2026-12-09T08:00:00Z');
  assert.deepEqual(second.assigned.map(row => row.questionId), [secondWeek, firstWeek, previous]);
});

test('知识卡接口按绑定学段读取，搜索为字面匹配，未登录不返回卡片', async t => {
  const { DB, sqlite } = fixture(t);
  sqlite.prepare(`INSERT INTO knowledge_base (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,
     formula_or_template,trap_comparison,svg_diagram,source_url) VALUES ('set-a','math',?,'函数与集合','集合与交集','只取两边都有的数。',
      '人教 A 版必修第一册第 10 页','A ∩ B','[{"correct":"两边都有","trap":"任意一边有"}]','','https://example.test/textbook')`).run(nodeId);
  const preset = { role: 'student' };
  const senior = await writeRbacAccount(DB, {role:'admin'}, { ...preset, loginName:'foundation_senior', displayName:'高中', userScene:'art_full' });
  const junior = await writeRbacAccount(DB, {role:'admin'}, { ...preset, loginName:'foundation_junior', displayName:'初中', userScene:'junior_burst' });
  const fetch = (path, token = '') => worker.fetch(new Request('https://example.test/api/v1/knowledge/' + path,
    { headers: { 'X-Paper-Access-Code': token } }), { DB, RBAC_STRICT_ACCOUNTS: 'true' });
  assert.equal((await fetch(`by-node?nodeId=${nodeId}`)).status, 401);
  assert.equal((await fetch(`by-node?nodeId=${nodeId}`, junior.accessCode)).status, 403);
  for (const [role, status] of Object.entries({ admin: 200, teacher: 403, parent: 403 })) {
    const { accessCode } = await writeRbacAccount(DB, { role: 'admin' }, { role, loginName: `knowledge_${role}`, displayName: role });
    assert.equal((await fetch(`by-node?nodeId=${nodeId}`, accessCode)).status, status);
  }
  const response = await fetch(`by-node?nodeId=${nodeId}`, senior.accessCode);
  assert.equal(response.status, 200);
  const { cards, match } = await response.json();
  assert.equal(match, 'exact');
  assert.equal(cards[0].comparison[0].correct, '两边都有');
  assert.equal(cards[0].textbookUrl, 'https://example.test/textbook');
  assert.ok(cards[0].updatedAt);
  const search = q => fetch(`search?subjectKey=math&q=${encodeURIComponent(q)}`, senior.accessCode).then(res => res.json());
  assert.equal((await search('交集')).cards.length, 1);
  assert.equal((await search('%')).cards.length, 0);
});

test('知识卡按具体考点优先返回，回退仅取同章并兼容无来源链接的结构化表', async t => {
  const { DB, sqlite } = fixture(t);
  sqlite.exec('ALTER TABLE knowledge_base DROP COLUMN source_url');
  const insertCard = sqlite.prepare(`INSERT INTO knowledge_base (kb_id,subject_key,node_id,category,title,plain_definition,
    textbook_ref,formula_or_template,trap_comparison,svg_diagram) VALUES (?, 'math', ?, '基础', ?, '定义', '教材第 10 页',
    '答题模板', '[{"trap":"易混点"}]', '<svg viewBox="0 0 10 10"/>')`);
  const fine = `${nodeId}_type1`;
  insertCard.run('root', 'senior_math_c1', '章节卡');
  insertCard.run('fine', fine, '细考点卡');
  insertCard.run('other', 'senior_math_c10_i1', '其他章节卡');
  insertCard.run('junior', 'junior_math_c1_i1', '初中章节卡');
  const student = await writeRbacAccount(DB, { role: 'admin' }, {
    role: 'student', loginName: 'kb_scope_student', displayName: '学员', userScene: 'art_full'
  });
  const junior = await writeRbacAccount(DB, { role: 'admin' }, {
    role: 'student', loginName: 'kb_scope_junior', displayName: '初中学员', userScene: 'junior_burst'
  });
  const fetch = (path, accessCode = student.accessCode) => worker.fetch(new Request(`https://example.test/api/v1/knowledge/${path}`, {
    headers: { 'X-Paper-Access-Code': accessCode }
  }), { DB, RBAC_STRICT_ACCOUNTS: 'true' });

  const exact = await fetch(`by-node?nodeId=${fine}`).then(res => res.json());
  assert.equal(exact.match, 'exact');
  assert.deepEqual(exact.cards.map(card => card.id), ['fine']);
  assert.equal(exact.cards[0].textbookUrl, '');
  assert.equal(exact.cards[0].template, '答题模板');
  assert.match(exact.cards[0].diagramSvg, /^<svg/);
  const fallback = await fetch('by-node?nodeId=senior_math_c1_i2').then(res => res.json());
  assert.equal(fallback.match, 'chapter');
  assert.deepEqual(fallback.cards.map(card => card.id), ['root', 'fine']);

  const juniorSearch = await fetch('search?subjectKey=math', junior.accessCode).then(res => res.json());
  assert.deepEqual(juniorSearch.cards.map(card => card.id), ['junior']);
  const seniorSearch = await fetch(`search?subjectKey=math&q=${encodeURIComponent('易混点')}`).then(res => res.json());
  assert.deepEqual(seniorSearch.cards.map(card => card.id).sort(), ['fine', 'other', 'root']);
  assert.equal((await fetch('search?subjectKey=math&stage=senior', junior.accessCode)).status, 403);
  assert.equal((await fetch('by-node?nodeId=junior_math_c1_i1')).status, 403);
  assert.equal((await fetch('search?subjectKey=unknown')).status, 400);
  assert.equal((await fetch('by-node')).status, 400);
  assert.equal((await fetch('by-node?nodeId=unknown')).status, 404);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import { buildKnowledge } from '../scripts/junior-lang-complete/knowledge.mjs';
import { knowledgeRow } from '../scripts/junior-lang-complete/records.mjs';
import { compile as compileStemPack } from '../scripts/stem-and-warmup-pack/compile.mjs';
import { compilePack as compileArtPack, metadataSchema } from '../scripts/art-foundation-pack/build.mjs';

const ORIGIN = 'https://mrxu.uk';
const ADMIN = 'test-admin';
const ROOT_NODE = 'senior_math_c1_i1';
const CHAPTER = 'senior_math_c1';
const CHILD = 'senior_math_c1_test_child';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 90"><circle cx="50" cy="45" r="30"/></svg>';
const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const ACCOUNT_SCHEMA = readFileSync(new URL('../migrations/20261204_four_role_accounts.sql', import.meta.url), 'utf8');
const KNOWLEDGE_SCHEMA = readFileSync(new URL('../migrations/20261212_knowledge_hub.sql', import.meta.url), 'utf8');

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(SCHEMA);
  sqlite.exec(ACCOUNT_SCHEMA);
  sqlite.exec(KNOWLEDGE_SCHEMA);
  sqlite.exec(KNOWLEDGE_SCHEMA);
  const DB = {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => sqlite.prepare(source).get(...args) ?? null,
        all: async () => ({ results: sqlite.prepare(source).all(...args) }),
        run: async () => /RETURNING\b/i.test(source) ? { results: sqlite.prepare(source).all(...args) }
          : { meta: { changes: Number(sqlite.prepare(source).run(...args).changes) } }
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      const results = [];
      for (const row of statements) results.push(await row.run());
      return results;
    }
  };
  const files = new Map();
  const DOWNLOADS_BUCKET = {
    async put(key, bytes) { files.set(key, bytes); },
    async get(key) { return files.has(key) ? { body: files.get(key) } : null; },
    async delete(key) { files.delete(key); }
  };
  const env = { DB, DOWNLOADS_BUCKET, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: ADMIN,
    TRIAL_QUOTA_SECRET: crypto.randomUUID() + crypto.randomUUID() };
  const call = (path, { code, body, origin = ORIGIN } = {}) => worker.fetch(new Request(ORIGIN + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(code ? { 'X-Paper-Access-Code': code } : {}),
      ...(body ? { 'Content-Type': 'application/json', Origin: origin } : {}) },
    body: body ? JSON.stringify(body) : undefined
  }), env);
  const json = async (...args) => {
    const response = await call(...args);
    return { status: response.status, data: await response.json() };
  };
  async function account(role, name, params) {
    const result = await json('/api/v1/rbac/accounts', { code: ADMIN, body: {
      role, loginName: name, displayName: name, ...params
    } });
    assert.equal(result.status, 200, JSON.stringify(result.data));
    return result.data.accessCode;
  }
  const insertNode = sqlite.prepare(`INSERT INTO manual_nodes
    (node_id, parent_id, stage, subject_key, subject_label, node_level, title) VALUES (?, ?, 'senior', 'math', '高中数学', 3, ?)`);
  insertNode.run(CHILD, ROOT_NODE, '集合的运算和性质');
  const insertCard = sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id, subject_key, node_id, category, title, plain_definition, textbook_ref, formula_or_template,
      trap_comparison, svg_diagram, source_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const traps = JSON.stringify([{ correct: '两个集合共有', trap: '交换交并运算' }]);
  insertCard.run('card_math', 'math', ROOT_NODE, '二级结论', '集合的交集', '两个集合中都出现的元素。',
    '人教 A 版 必修第一册 P12', '【2分】先列已知集合。\n【4分】德摩根律的作用', traps, SVG, 'https://example.test/book');
  insertCard.run('card_child', 'math', CHILD, '核心概念', '集合的元素', '先确认取值范围。',
    '人教 A 版 必修第一册 P2', '列出范围内的元素。', traps, '<svg onload="alert(1)"></svg>', '');
  insertCard.run('card_junior', 'math', 'junior_math_pep_c1', '答题模板', '有理数', '按数轴顺序比较。',
    '人教版 七年级上册 P3', '先按正负分组。', traps, SVG, '');
  insertCard.run('card_excluded', 'en', 'senior_en_c1_i1', '答题模板', '英语听力专项', '保留课程外的测试记录。',
    '人教版', '示例', traps, '', '');
  const insertQuestion = sqlite.prepare(`INSERT INTO question_bank
    (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, answer_text, analysis_text,
      text_hash, semantic_sig, review_status, source_file_name, is_variant, variant_of_id)
    VALUES (?, 'senior', 'math', ?, '基础', '选择', '求集合。', 'A', '验条件。', ?, ?, ?, ?, ?, ?)`);
  const question = (id, node, { status = 'approved', source = '', variant = 0, parent = null } = {}) =>
    insertQuestion.run(id, node, id, id, status, source, variant, parent);
  question('mother_root', ROOT_NODE, { source: '集合母题' });
  question('mother_child', CHILD);
  question('variant_child', CHILD, { variant: 1, parent: 'mother_child' });
  question('irrelevant', 'senior_math_c1_i2', { source: '其他考点母题' });
  question('discarded', CHILD, { status: 'discarded', source: '集合母题' });
  return { sqlite, call, json, account };
}

const hub = '/api/v1/knowledge';
const detail = card => hub + '/detail?kbId=' + card;
const list = query => hub + '/list?' + new URLSearchParams(query);

test('目录统计包含高中九科和初中五科，级联查询可沿章节和考点子树查找', async t => {
  const { json } = fixture(t);
  const catalog = (await json(hub + '/catalog?stage=senior&subject=math')).data;
  assert.equal(catalog.version, '2026.12.03-kb.4');
  assert.equal(catalog.totalCards, 3);
  assert.deepEqual(catalog.stages[0].subjects.map(row => row.key).sort(),
    ['bio', 'chem', 'cn', 'en', 'geo', 'hist', 'math', 'phys', 'politics']);
  assert.deepEqual(catalog.stages[1].subjects.map(row => row.key).sort(),
    ['chem', 'cn', 'en', 'math', 'phys']);
  assert.equal(catalog.coveredChapters, 1);
  assert.ok(catalog.totalChapters > catalog.coveredChapters);
  assert.equal(catalog.coverage, catalog.coveredChapters / catalog.totalChapters);
  assert.equal(catalog.relatedQuestionCount, 2);
  const math = catalog.stages[0].subjects.find(item => item.key === 'math');
  const book = math.books.find(item => item.chapters.some(chapter => chapter.id === CHAPTER));
  const filters = { stage: 'senior', subject: 'math', bookId: book.id, chapterId: CHAPTER, nodeId: ROOT_NODE };
  const response = (await json(list(filters))).data;
  assert.deepEqual(response.cards.map(row => row.kbId).sort(), ['card_child', 'card_math']);
  assert.equal((await json(list({ ...filters, q: '集合 元素' }))).data.total, 2);
  assert.equal((await json(list({ ...filters, q: '德摩根律' }))).data.total, 0);
  const deep = (await json(list({ ...filters, q: '德摩根律', category: '二级结论,答题模板' }), { code: ADMIN })).data;
  assert.equal(deep.total, 1);
  assert.match(deep.cards[0].formulaOrTemplate, /【4分】德摩根律/);
  assert.equal((await json(list({ ...filters, q: '作用题' }), { code: ADMIN })).data.total, 1);
  assert.equal((await json(detail('card_excluded'), { code: ADMIN })).status, 404);
});

test('十四科知识卡与题库 API 均可穿透教材考点下的动态子树', async t => {
  const { sqlite, json } = fixture(t);
  const { data: catalog } = await json(hub + '/catalog');
  const node = sqlite.prepare(`INSERT INTO manual_nodes
    (node_id,parent_id,stage,subject_key,subject_label,node_level,title) VALUES (?,?,?,?,?,4,?)`);
  const card = sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison)
    VALUES (?,?,?,'核心概念',?,'用于教材考点验证','教材 P12','写出概念','[]')`);
  const question = sqlite.prepare(`INSERT INTO question_bank
    (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,?,?,?,'基础','选择','选择正确的结论。','A','验证选项。',?,?,'approved')`);
  for (const stage of catalog.stages) {
    for (const subject of stage.subjects) {
      const facet = new URLSearchParams({ stage: stage.key, subject: subject.key });
      const path = '/api/qbank/catalog?' + facet;
      const { data: bank } = await json(path, { code: ADMIN });
      const root = bank.volumes[0].chapters[0].nodes[0].id;
      const scope = stage.key + '_' + subject.key;
      const child = 'coverage_' + scope;
      const leaf = child + '_deep';
      node.run(child, root, stage.key, subject.key, subject.title, '考点子节点');
      node.run(leaf, child, stage.key, subject.key, subject.title, '考点孙节点');
      const title = '覆盖测试 ' + scope;
      card.run(child, subject.key, leaf, title);
      question.run(leaf, stage.key, subject.key, leaf, leaf, leaf);
      const knowledge = await json(list({ stage: stage.key, subject: subject.key, nodeId: root, q: title }));
      assert.equal(knowledge.status, 200, scope);
      assert.deepEqual(knowledge.data.cards.map(row => row.kbId), [child], scope);
      facet.set('nodeId', root);
      const practice = await json('/api/qbank/questions?' + facet, { code: ADMIN });
      assert.equal(practice.status, 200, scope);
      assert.ok(practice.data.items.some(row => row.qId === leaf), scope);
    }
  }
});

test('初中语文的 80 张发布知识卡可分页浏览、检索和导出', async t => {
  const { sqlite, call, json } = fixture(t);
  const cards = buildKnowledge().filter(source => source.subject === '语文').map(knowledgeRow);
  const columns = Object.keys(cards[0]);
  const add = sqlite.prepare(`INSERT INTO knowledge_base (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`);
  for (const card of cards) add.run(...Object.values(card));
  const scope = { stage: 'junior', subject: 'cn' };
  const { data: catalog } = await json(hub + '/catalog?' + new URLSearchParams(scope));
  const chinese = catalog.stages.find(stage => stage.key === 'junior').subjects.find(subject => subject.key === 'cn');
  assert.equal(chinese.cardCount, 80);
  assert.ok(chinese.books.some(book => book.title === '七年级上册' && book.cardCount > 0));
  const pages = await Promise.all([0, 24, 48, 72].map(offset => json(list({ ...scope, offset, limit: 24 }))));
  assert.ok(pages.every(page => page.status === 200 && page.data.total === 80));
  const ids = pages.flatMap(page => page.data.cards.map(card => card.kbId)).sort();
  assert.deepEqual(ids, cards.map(card => card.kb_id).sort());
  const sample = cards.find(card => card.category === '图解模型');
  const search = await json(list({ ...scope, q: sample.title }));
  assert.deepEqual(search.data.cards.map(card => card.kbId), [sample.kb_id]);
  const full = await json(detail(sample.kb_id), { code: ADMIN });
  assert.equal(full.data.card.svgDiagram, sample.svg_diagram);
  const exported = await json('/api/v1/downloads/generate', { code: ADMIN, body: { ...scope, docType: 'kb_chapter_manual' } });
  assert.equal(exported.status, 200, JSON.stringify(exported.data));
  const file = await call(exported.data.file.downloadUrl, { code: ADMIN });
  assert.equal(file.status, 200);
  const archive = new TextDecoder().decode(await file.arrayBuffer());
  assert.match(archive, /初中语文 · 80 张知识卡/);
  assert.ok(archive.includes(sample.title));
  assert.match(archive, /word\/media\/figure-1\.svg/);
});

test('题库详情隔离题面图与高中物理、艺考保底题的解析过程图', async t => {
  const { sqlite, json } = fixture(t);
  const physics = (await compileStemPack()).find(row => row.q_id === 'stem_warmup_v1_q_phys_001');
  const [art] = await compileArtPack(['math']);
  const insert = row => {
    const columns = Object.keys(row);
    sqlite.prepare(`INSERT INTO question_bank (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
      .run(...Object.values(row));
  };
  insert(physics);
  insert(art.question);
  sqlite.exec(metadataSchema);
  sqlite.prepare(`INSERT OR IGNORE INTO manual_nodes (node_id,stage,subject_key,subject_label,node_level,title)
    VALUES (?, 'senior', 'math', '高中数学', 3, ?)`).run(art.item.node_id, art.item.topic);
  sqlite.prepare('INSERT INTO art_foundation_pack_items (q_id,node_id,tags,week,topic,process_svg) VALUES (?,?,?,?,?,?)')
    .run(art.item.q_id, art.item.node_id, art.item.tags, art.item.week, art.item.topic, art.item.process_svg);
  const question = (stage, row) => '/api/qbank/question?' + new URLSearchParams({ stage, subjectKey: row.subject_key, qId: row.q_id });
  const physicsUrl = question('senior', physics);
  const physicsPublic = await json(physicsUrl);
  assert.equal(physicsPublic.status, 200);
  assert.equal(physicsPublic.data.question.deepStudy, undefined);
  const physicsFull = await json(physicsUrl, { code: ADMIN });
  assert.equal(physicsFull.status, 200);
  const study = physicsFull.data.question.deepStudy;
  assert.equal(study.kind, 'senior_physics');
  assert.equal(study.processFigures[0].svg, JSON.parse(physics.junior_study_json).figures[0].svg);
  assert.equal(study.sections[study.processFigures[0].section].heading, '规范步骤');
  assert.equal(physicsFull.data.question.diagramSvg, physics.diagram_svg);
  const artUrl = question('art_culture', art.question);
  assert.equal((await json(artUrl)).data.question.processFigure, undefined);
  const artFull = await json(artUrl, { code: ADMIN });
  assert.equal(artFull.status, 200);
  assert.equal(artFull.data.question.processFigure.svg, art.item.process_svg);
  assert.equal(artFull.data.question.diagramSvg, '');
  const graded = await json('/api/qbank/submit', { code: ADMIN, body: { stage: 'art_culture', subjectKey: 'math',
    mode: 'online', submissionId: 'test-art-process-figure', answers: [
      { questionId: art.item.q_id, answer: '测试答案', selfCheck: 'wrong' }
    ] } });
  assert.equal(graded.status, 200, JSON.stringify(graded.data));
  assert.equal(graded.data.questionResults[0].processFigure.svg, art.item.process_svg);
  sqlite.exec('DROP TABLE art_foundation_pack_items');
  const oldSchema = await json(artUrl, { code: ADMIN });
  assert.equal(oldSchema.status, 200);
  assert.equal(oldSchema.data.question.processFigure, undefined);
});

test('同一题型跨册可分册检索，章覆盖与关联母题保持去重', async t => {
  const { sqlite, json } = fixture(t);
  sqlite.prepare("UPDATE knowledge_base SET textbook_ref = '人教 A 版 选择性必修第二册 P3' WHERE kb_id = 'card_child'").run();
  const { data } = await json(hub + '/catalog?stage=senior&subject=math&chapterId=' + CHAPTER);
  const math = data.stages[0].subjects.find(row => row.key === 'math');
  const books = math.books.filter(book => book.chapters.some(chapter => chapter.id === CHAPTER));
  assert.deepEqual(books.map(book => book.id), ['senior_math_required_1', 'senior_math_elective_2']);
  assert.deepEqual(books.map(book => book.cardCount), [1, 1]);
  assert.equal(math.coveredChapters, 1);
  assert.equal(data.relatedQuestionCount, 2);
  const rows = await json(list({ stage: 'senior', subject: 'math', bookId: books[1].id, chapterId: CHAPTER }));
  assert.deepEqual(rows.data.cards.map(row => row.kbId), ['card_child']);
});

test('访客首张知识卡完整开放，只向已授权账号返回可直接练习的题号', async t => {
  const { json } = fixture(t);
  const publicCard = (await json(detail('card_math'))).data;
  assert.equal(publicCard.trial, true);
  assert.equal(publicCard.deepAccess, true);
  assert.equal(publicCard.card.svgDiagram, SVG);
  assert.match(publicCard.card.formulaOrTemplate, /德摩根律/);
  assert.equal(publicCard.card.sourceUrl, '');
  assert.deepEqual(publicCard.relatedQuestions, []);
  const result = (await json(detail('card_math'), { code: ADMIN })).data;
  assert.equal(result.deepAccess, true);
  assert.equal(result.card.svgDiagram, SVG);
  assert.equal(result.practiceStage, 'senior');
  assert.deepEqual(result.practice, { nodeId: ROOT_NODE, match: 'exact', stage: 'senior' });
  assert.equal(result.relatedQuestionCount, 2);
  const questionIds = result.relatedQuestions.map(row => row.questionId);
  assert.deepEqual(questionIds, ['mother_root', 'mother_child']);
  assert.ok(result.relatedQuestions.every(row => !('answer' in row)));
  const practice = (await json('/api/qbank/questions?' + new URLSearchParams({
    stage: result.practiceStage, subjectKey: 'math', questionIds: questionIds.join(',')
  }), { code: ADMIN })).data;
  assert.deepEqual(practice.items.map(row => row.qId).sort(), [...questionIds].sort());
  assert.equal((await json(detail('card_child'), { code: ADMIN })).data.card.svgDiagram, '');
});

test('子树无母题时明确转到同章母题，空章显示实际缺口', async t => {
  const { sqlite, json, account } = fixture(t);
  sqlite.prepare(`INSERT INTO knowledge_base (kb_id, subject_key, node_id, category, title, plain_definition, textbook_ref,
    formula_or_template, trap_comparison, svg_diagram)
    SELECT 'card_fallback', subject_key, 'senior_math_c1_i3', category, '元素归属', plain_definition, textbook_ref,
      formula_or_template, trap_comparison, svg_diagram FROM knowledge_base WHERE kb_id = 'card_math'`).run();
  const fallback = (await json(detail('card_fallback'), { code: ADMIN })).data;
  assert.deepEqual(fallback.practice, { nodeId: CHAPTER, match: 'chapter', stage: 'senior' });
  assert.equal(fallback.relatedQuestionCount, 3);
  assert.deepEqual(fallback.relatedQuestions.map(row => row.questionId).sort(), ['irrelevant', 'mother_child', 'mother_root']);
  const empty = (await json(detail('card_junior'), { code: ADMIN })).data;
  assert.equal(empty.practice.match, 'none');
  assert.deepEqual(empty.relatedQuestions, []);
  const catalog = (await json(hub + '/catalog?stage=senior&subject=math')).data;
  assert.equal(catalog.relatedQuestionCount, 3);
  const student = await account('student', 'senior_bridge', { userScene: 'senior_full' });
  sqlite.prepare("UPDATE knowledge_base SET node_id = 'junior_math_pep_c1_s1' WHERE kb_id = 'card_junior'").run();
  const addQuestion = sqlite.prepare(`INSERT INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty,
    question_type, stem_text, answer_text, analysis_text, text_hash, semantic_sig, source_file_name, review_status)
    VALUES (?, 'junior', 'math', ?, '基础', '选择', '有理数。', 'A', '说明。', ?, ?, '有理数母题', 'approved')`);
  addQuestion.run('allowed_bridge', 'junior_math_pep_c1_s2', 'bridge_a', 'bridge_a');
  addQuestion.run('blocked_bridge', 'junior_math_pep_c1_s5', 'bridge_b', 'bridge_b');
  const bridge = (await json(detail('card_junior'), { code: student })).data;
  assert.deepEqual(bridge.practice, { nodeId: 'junior_math_pep_c1', match: 'chapter', stage: 'junior' });
  assert.deepEqual(bridge.relatedQuestions.map(row => row.questionId), ['allowed_bridge']);
});

test('学习状态按账号隔离，可并发只改指定字段，跨域写入和未授权深度内容被拦截', async t => {
  const { json, account } = fixture(t);
  const teacher = await account('teacher', 'teacher_one');
  const other = await account('teacher', 'teacher_two');
  const student = await account('student', 'junior_reader', { userScene: 'junior_burst' });
  const parent = await account('parent', 'parent_reader');
  assert.equal((await json(detail('card_math'), { code: parent })).data.deepAccess, false);
  assert.equal((await json(detail('card_math'), { code: student })).data.deepAccess, false);
  assert.equal((await json(detail('card_junior'), { code: student })).data.deepAccess, true);
  assert.equal((await json('/api/qbank/questions', { code: teacher })).status, 403);
  const state = body => ({ code: teacher, body: { kbId: 'card_math', ...body } });
  const path = hub + '/state';
  assert.equal((await json(path, { body: { kbId: 'card_math', mastered: true } })).status, 401);
  assert.equal((await json(path, { ...state({ mastered: true }), origin: 'https://example.test' })).status, 403);
  assert.equal((await json(path, { ...state({ mastered: true }), code: student })).status, 403);
  const settled = await Promise.all([
    json(path, state({ mastered: true, userId: 'spoof' })),
    json(path, state({ review: true })),
    json(path, state({ note: '私有备课笔记' }))
  ]);
  assert.ok(settled.every(result => result.status === 200), JSON.stringify(settled));
  const saved = (await json(detail('card_math'), { code: teacher })).data.card.state;
  assert.deepEqual(saved, { mastered: true, review: true, note: '私有备课笔记' });
  const otherState = (await json(detail('card_math'), { code: other })).data.card.state;
  assert.deepEqual(otherState, { mastered: false, review: false, note: '' });
  assert.equal((await json(hub + '/catalog', { code: teacher })).data.masteredCount, 1);
  assert.equal((await json(list({ state: 'review' }), { code: teacher })).data.total, 1);
  assert.equal((await json(list({ state: 'review' }), { code: other })).data.total, 0);
});

test('章节 Word 精讲手册经现有下载中心归档，内含分条采分、配图和对比表', async t => {
  const { call, json, account } = fixture(t);
  const teacher = await account('teacher', 'teacher_manual');
  const other = await account('teacher', 'teacher_other');
  const student = await account('student', 'junior_export', { userScene: 'junior_burst' });
  const path = '/api/v1/downloads/generate';
  const body = { docType: 'kb_chapter_manual', stage: 'senior', subject: 'math', chapterId: CHAPTER };
  assert.equal((await json(path, { body })).status, 403);
  assert.equal((await json(path, { code: student, body })).status, 403);
  const result = await json(path, { code: teacher, body });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  const { file } = result.data;
  assert.equal(file.fileType, body.docType);
  assert.match(file.fileName, /知识库精讲与答题模板手册\.docx$/);
  assert.equal((await json(file.downloadUrl, { code: other })).status, 404);
  const resultFile = await call(file.downloadUrl, { code: teacher });
  assert.equal(resultFile.status, 200);
  assert.equal(resultFile.headers.get('content-type'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  const bytes = new Uint8Array(await resultFile.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 4)], [80, 75, 3, 4]);
  const archive = new TextDecoder().decode(bytes);
  assert.match(archive, /word\/document\.xml/);
  assert.match(archive, /word\/media\/figure-1\.svg/);
  assert.match(archive, /【4分】德摩根律/);
  assert.match(archive, /<w:tbl>/);
  assert.match(archive, /正确理解/);
  assert.match(archive, /人教 A 版 必修第一册 P12/);
  assert.doesNotMatch(archive, /私有备课笔记|onload=/);
  assert.equal((await json('/api/v1/downloads/list', { code: teacher })).data.files[0].fileId, file.fileId);
});


test('知识库教材标题去掉末尾题型标签，保留教材分册、章节编号和题库原标签', async t => {
  const { sqlite, json } = fixture(t);
  sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id, subject_key, node_id, category, title, plain_definition, textbook_ref, formula_or_template, trap_comparison, svg_diagram, source_url)
    VALUES (?, 'phys', 'junior_phys_c13_i6', '核心概念', ?, '测试定义', ?, '测试公式', '[]', '', '')`).run(
      'clean-physics-card', '小孔成像【实验】与几何光路 【１２ 大题型】',
      '人教版《物理》八年级上册（2024年修订版）第88页'
    );
  const catalog = await json(hub + '/catalog?stage=junior&subject=phys');
  assert.equal(catalog.status, 200);
  const junior = catalog.data.stages.find(stage => stage.key === 'junior');
  const phys = junior.subjects.find(subject => subject.key === 'phys');
  const book = phys.books.find(item => item.id === 'junior_phys_grade8a');
  const section = book.chapters.find(item => item.id === 'junior_phys_c13');
  assert.equal(book.title, '八年级上册');
  assert.equal(section.chapterGroup, '第四章 光现象');
  assert.equal(section.title, '4.1 光的直线传播');
  assert.equal(section.cardCount, 1);
  const titles = catalog.data.stages.flatMap(stage => stage.subjects.flatMap(subject =>
    subject.books.flatMap(volume => volume.chapters.map(chapter => chapter.title))));
  assert.ok(titles.every(title => !/大题型\s*】\s*$/u.test(title)));
  const rows = await json(list({ stage: 'junior', subject: 'phys', bookId: book.id, chapterId: section.id }));
  assert.equal(rows.status, 200);
  assert.deepEqual(rows.data.cards.map(card => [card.kbId, card.chapterTitle, card.title]), [
    ['clean-physics-card', '4.1 光的直线传播', '小孔成像【实验】与几何光路']
  ]);
  assert.equal((await json(detail('clean-physics-card'))).data.card.title, '小孔成像【实验】与几何光路');
  const qbank = await json('/api/qbank/catalog?stage=junior&subject=phys');
  assert.equal(qbank.status, 200);
  assert.match(JSON.stringify(qbank.data), /4\.1 光的直线传播【九大题型】/u);
  assert.match(sqlite.prepare('SELECT title FROM knowledge_base WHERE kb_id=?').get('clean-physics-card').title, /【１２ 大题型】$/u);
});

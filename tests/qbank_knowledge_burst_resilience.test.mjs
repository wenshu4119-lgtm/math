import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import { normalizeKnowledgeLesson } from '../knowledge-lesson-guides.mjs';
import { listQbankQuestions } from '../qbank-library.mjs';

const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const LESSON_MIGRATION = readFileSync(new URL('../migrations/20261224_knowledge_lesson_guides.sql', import.meta.url), 'utf8');
const MODEL_MIGRATION = readFileSync(new URL('../migrations/20261225_knowledge_lesson_models.sql', import.meta.url), 'utf8');
const PERF_INDEXES = readFileSync(new URL('../migrations/20261226_qbank_knowledge_perf_indexes.sql', import.meta.url), 'utf8');

function setupDb(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(SCHEMA);
  sqlite.exec(LESSON_MIGRATION);
  sqlite.exec(MODEL_MIGRATION);
  sqlite.exec(PERF_INDEXES);

  sqlite.prepare("INSERT INTO knowledge_textbook_books (book_id,stage,subject_key,title,edition,sort_order) VALUES ('b_phys_8a','junior','phys','八年级上册','人教版',1)").run();
  sqlite.prepare("INSERT INTO knowledge_textbook_chapters (chapter_id,book_id,title,sort_order) VALUES ('c_phys_4','b_phys_8a','第四章 光现象',1)").run();
  sqlite.prepare("INSERT INTO knowledge_textbook_sections (section_id,chapter_id,title,sort_order) VALUES ('sec_optics_1','c_phys_4','第1节 光的直线传播',1)").run();

  const guide = normalizeKnowledgeLesson({
    overview: '理解光在同种均匀介质中沿直线传播。',
    topics: [{
      id: 'topic_optics_1',
      title: '光的直线传播',
      svgDiagram: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><text x="5" y="20">光线</text><path d="M5 35H95"/></svg>',
      studyGuide: {
        foundation: {
          principle: '光在同种均匀介质中沿直线传播。',
          keywords: ['均匀介质'],
          rules: [{ title: '条件', body: '同种且均匀介质。' }, { title: '模型', body: '光线是有方向的直线。' }]
        },
        methods: { explanation: '先判断是否同种均匀介质，再作直线光路。', diagramAlt: '直线光线示意图', formula: '直线传播', mnemonic: '同种均匀走直线。' },
        example: {
          origin: 'authored',
          stem: '小孔成像成什么像？',
          answer: '倒立的实像。',
          scoring: '答出倒立与实像。',
          steps: [{ title: '定原理', body: '光沿直线传播。', comment: '核心依据' }, { title: '判像质', body: '实际光线汇聚成倒立实像。', comment: '结论' }]
        },
        pitfalls: [{ trap: '把小孔成像当虚像', correct: '小孔成像是实像。' }, { trap: '忽略介质均匀性', correct: '非均匀介质光会折射弯曲。' }],
        pitfallAnalysis: [{ title: '成像辨析', body: '光屏能承接的是实像。' }, { title: '条件核查', body: '均匀是前提。' }],
        pitfallMnemonic: '小孔倒立实，均匀才走直。'
      }
    }]
  }, { subjectKey: 'phys', textbookRef: '人教版 · 八年级上册 · 第四章 · 第1节' });

  sqlite.prepare(`INSERT INTO knowledge_textbook_lesson_guides
    (section_id,textbook_ref,lesson_json,review_status,reviewed_by,reviewed_at)
    VALUES ('sec_optics_1','人教版 · 八年级上册 · 第四章 · 第1节',?,'approved','tester','2026-12-09T00:00:00Z')`)
    .run(JSON.stringify(guide));

  const addNode = sqlite.prepare("INSERT INTO manual_nodes (node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'junior','phys','物理',3,?)");
  addNode.run('junior_phys_c1_i1', '直线传播基础');

  const addQ = sqlite.prepare(`INSERT INTO question_bank
    (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,source_file_name,paper_year,paper_region,review_status,is_variant,created_at)
    VALUES (?,'junior','phys','junior_phys_c1_i1','基础','单项选择题',?,'["A. 甲","B. 乙"]','A','解析内容',?,?,?, ?, ?, 'approved', ?, ?)`);
  addQ.run('q_real_1', '真题题干 1', 'h1', 's1', '2024 中考真题', '2024', '武汉', 0, '2026-12-01 00:00:00');
  addQ.run('q_var_1', '变式题干 2', 'h2', 's2', '2025 原创变式', '', '', 1, '2026-12-02 00:00:00');
  addQ.run('q_ord_1', '普通题干 3', 'h3', 's3', '同步练习', '', '', 0, '2026-12-03 00:00:00');

  return sqlite;
}

function wrapDb(sqlite, { onQuery, transientFailuresRemaining = 0 } = {}) {
  let remaining = transientFailuresRemaining;
  const checkFault = (sql) => {
    onQuery?.(sql);
    if (remaining > 0 && /FROM (?:knowledge_textbook_|question_bank)/i.test(sql)) {
      remaining--;
      throw new Error('D1_ERROR: Network connection lost: overloaded');
    }
  };
  return {
    prepare(sql) {
      const bind = (...args) => ({
        first: async () => { checkFault(sql); return sqlite.prepare(sql).get(...args) || null; },
        all: async () => { checkFault(sql); return { results: sqlite.prepare(sql).all(...args) }; },
        run: async () => { checkFault(sql); return sqlite.prepare(sql).run(...args); }
      });
      return { ...bind(), bind };
    }
  };
}

test('讲义详情与题库列表在 D1 瞬时超载报错时自动重试恢复，避免直接返回 500', async t => {
  const sqlite = setupDb(t);
  const db = wrapDb(sqlite, { transientFailuresRemaining: 2 });
  const env = { DB: db, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: 'test-admin-code' };

  const secRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/knowledge/section?sectionId=sec_optics_1', {
    headers: { 'X-Paper-Access-Code': 'test-admin-code' }
  }), env);
  assert.equal(secRes.status, 200);
  const secJson = await secRes.json();
  assert.equal(secJson.section.lessonGuideAvailable, true);

  const db2 = wrapDb(sqlite, { transientFailuresRemaining: 2 });
  const env2 = { DB: db2, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: 'test-admin-code' };
  const qbRes = await worker.fetch(new Request('https://mrxu.uk/api/qbank/questions?stage=junior&subjectKey=phys'), env2);
  assert.equal(qbRes.status, 200);
  const qbJson = await qbRes.json();
  assert.equal(qbJson.total, 3);
});

test('短间隔并发与连续请求命中单飞合并与缓存，且无关联考点讲义不扫题库', async t => {
  const sqlite = setupDb(t);
  const queries = [];
  const db = wrapDb(sqlite, { onQuery: sql => queries.push(sql) });
  const env = { DB: db, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: 'test-admin-code', ENABLE_READ_CACHE: 'true' };

  // 1. 并发 5 个讲义详情请求：仅执行 1 次查询链，且无 node_links 时不查 question_bank / model_links
  const burst = await Promise.all(Array.from({ length: 5 }, () =>
    worker.fetch(new Request('https://mrxu.uk/api/v1/knowledge/section?sectionId=sec_optics_1', {
      headers: { 'X-Paper-Access-Code': 'test-admin-code' }
    }), env)
  ));
  for (const res of burst) assert.equal(res.status, 200);
  const sectionQueryCount = queries.length;
  assert.equal(queries.filter(sql => /FROM question_bank|knowledge_lesson_model_links/i.test(sql)).length, 0);

  // 2. 再次短间隔请求讲义详情：直接命中缓存，0 次 D1 查询
  const repeat = await worker.fetch(new Request('https://mrxu.uk/api/v1/knowledge/section?sectionId=sec_optics_1', {
    headers: { 'X-Paper-Access-Code': 'test-admin-code' }
  }), env);
  assert.equal(repeat.status, 200);
  assert.equal(queries.length, sectionQueryCount);

  // 3. 并发 5 个题库列表请求 + 后续 1 次重复请求：仅首次执行 1 套查询
  queries.length = 0;
  const qbBurst = await Promise.all(Array.from({ length: 5 }, () =>
    worker.fetch(new Request('https://mrxu.uk/api/qbank/questions?stage=junior&subjectKey=phys'), env)
  ));
  for (const res of qbBurst) assert.equal(res.status, 200);
  const firstQbQueries = queries.length;
  assert.ok(firstQbQueries >= 1 && firstQbQueries <= 4);

  const qbRepeat = await worker.fetch(new Request('https://mrxu.uk/api/qbank/questions?stage=junior&subjectKey=phys'), env);
  assert.equal(qbRepeat.status, 200);
  assert.equal(queries.length, firstQbQueries);
});

test('题库延迟回表分页保持排序一致，且 filter=all 的 COUNT 不冗余关联作答日志表', async t => {
  const sqlite = setupDb(t);
  const executed = [];
  const db = wrapDb(sqlite, { onQuery: sql => executed.push(sql) });

  const page1 = await listQbankQuestions(db, { stage: 'junior', subjectKey: 'phys', filter: 'all', limit: '2', offset: '0' }, { userId: 'stu_1' });
  assert.equal(page1.total, 3);
  assert.deepEqual(page1.items.map(q => q.qId), ['q_ord_1', 'q_var_1']);

  const countSql = executed.find(sql => /SELECT COUNT\(\*\) AS total/i.test(sql));
  assert.ok(countSql);
  assert.equal(/user_question_logs/i.test(countSql), false);

  const realOrdered = await listQbankQuestions(db, { stage: 'junior', subjectKey: 'phys', filter: 'real', limit: '3', offset: '0' }, {});
  assert.equal(realOrdered.items[0].qId, 'q_real_1');

  const varOrdered = await listQbankQuestions(db, { stage: 'junior', subjectKey: 'phys', filter: 'variant', limit: '3', offset: '0' }, {});
  assert.equal(varOrdered.items[0].qId, 'q_var_1');
});

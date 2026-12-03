import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import worker from '../paper-worker.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => {
          const row = sqliteDb.prepare(sql).get(...bound);
          return row ?? null;
        },
        all: async () => {
          const results = sqliteDb.prepare(sql).all(...bound);
          return { results };
        },
        run: async () => {
          const info = sqliteDb.prepare(sql).run(...bound);
          return { meta: { changes: Number(info.changes || 0) } };
        }
      };
    };
    return {
      bind: (...args) => execWithBinds(args),
      first: async () => execWithBinds([]).first(),
      all: async () => execWithBinds([]).all(),
      run: async () => execWithBinds([]).run()
    };
  }

  return {
    prepare: (sql) => makePrepared(sql),
    batch: async (preparedList) => {
      const results = [];
      for (const p of preparedList) {
        results.push(await p.run());
      }
      return results;
    }
  };
}

function makeEnv(d1) {
  return {
    DB: d1,
    STUDENT_ACCESS_CODE: 'test-student',
    ADMIN_ACCESS_CODE: 'test-admin',
    PAPER_AI_ENABLED: 'false',
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

async function callApi(env, urlPath, { method = 'GET', body = null, code = 'test-student' } = {}) {
  const req = new Request(`https://localhost${urlPath}`, {
    method,
    headers: {
      'X-Paper-Access-Code': code,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const res = await worker.fetch(req, env);
  const json = await res.json();
  return { status: res.status, json };
}

test('访客英语快测只返回笔试题，旧题型、音频字段和目录子节点均经检验', async t => {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  const env = makeEnv(createSqliteD1Adapter(sqlite));
  assert.equal((await callApi(env, '/api/v1/bootstrap')).status, 200);
  sqlite.exec(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('old_en_audio_section','senior','en','英语',2,'Listening Practice');
    INSERT INTO manual_nodes(node_id,parent_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('old_en_bare_question','old_en_audio_section','senior','en','英语',3,'试题甲')`);
  const insert = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,listening_audio_url,review_status)
    VALUES (?,'senior','en',?,'基础','选择',?,'["A. A book","B. A ruler"]','A','先找出原文线索。',?,?,?,'approved')`);
  function item(id, node, stem, audio = '') { insert.run(id, node, stem, id, id, audio); }
  for (let i = 1; i <= 5; i++) item('written_' + i, 'senior_en_c27_i1', `Read the written passage and find detail ${i}.`);
  item('retired_node', 'senior_en_c26_i1', 'Where is the conversation taking place?');
  item('legacy_audio', 'senior_en_c27_i1', 'What did the woman bring with her?', '/audio-fixture.mp3');
  item('spoken_directions', 'senior_en_c27_i1', '第 3 题：根据录音判断男士想要哪本书。');
  item('generic_child', 'old_en_bare_question', 'Where did the woman put her bag?');

  const result = await callApi(env, '/api/v1/combat/guest/quick-test?stage=senior&subjectKey=en&count=8&targetScoreTier=520', { code: '' });
  assert.equal(result.status, 200, JSON.stringify(result.json));
  assert.deepEqual(result.json.questions.map(question => question.qId).sort(),
    ['written_1', 'written_2', 'written_3', 'written_4', 'written_5']);
});

test('paper-worker E2E: Gaokao English node counts, multi-filter, listening isolation, and 3-in-1 note merging', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const d1 = createSqliteD1Adapter(sqlite);
  const env = makeEnv(d1);

  // Trigger ensureD1Tables via bootstrap
  const boot0 = await callApi(env, '/api/v1/bootstrap');
  assert.equal(boot0.status, 200);

  // Seed all 25 upgraded senior English passage groups + 1 listening trap row + 1 senior history row
  const bank = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'output', 'exam-json', 'senior_english_full_bank.json'), 'utf8'));
  const insertStmt = sqlite.prepare(`
    INSERT INTO question_bank (
      q_id, stage, subject_key, manual_node_id, difficulty, question_type,
      stem_text, options_json, answer_text, analysis_text, diagram_svg,
      source_file_name, paper_year, paper_region, en_study_json, text_hash, semantic_sig, is_variant, review_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of bank) {
    insertStmt.run(
      r.q_id, 'senior', 'en', r.manual_node_id, r.difficulty, r.question_type,
      r.stem_text, JSON.stringify(r.options || []), r.answer_text, r.analysis_text, r.diagram_svg || '',
      r.source_file_name, r.paper_year, r.paper_region, JSON.stringify(r.en_study), r.text_hash, r.semantic_sig, 0, 'approved'
    );
  }
  // Insert a listening trap row to ensure backend filters it out completely
  insertStmt.run(
    'qb_listening_trap', 'senior', 'en', 'senior_en_c26_i1', '基础', '听力',
    '听下面一段对话，回答第1小题。', '[]', 'A', '听力录音原文解析', '',
    'listening.docx', '2025', '测试卷', '', 'h_listen', 'sig_listen', 0, 'approved'
  );

  // 1. Verify bootstrap nodeQuestionCounts & hidden listening catalog
  const boot = await callApi(env, '/api/v1/bootstrap');
  assert.equal(boot.status, 200);
  assert.equal(boot.json.catalog.senior.en.chapters.some(c => /听力/.test(c.title)), false);
  assert.equal(boot.json.nodeQuestionCounts.all_senior_en?.totalCount, 25);
  assert.equal(boot.json.nodeQuestionCounts.senior_en_reading_all?.totalCount, 12);
  assert.equal(boot.json.nodeQuestionCounts.senior_en_c27_i1?.totalCount, 12);
  assert.equal(boot.json.nodeQuestionCounts.senior_en_c26_i1, undefined);

  // 2. Verify /api/v1/manual/node-questions multi-filters
  const allRes = await callApi(env, '/api/v1/manual/node-questions?nodeId=all_senior_en&pageSize=40');
  assert.equal(allRes.status, 200);
  assert.equal(allRes.json.total, 25);
  assert.equal(allRes.json.items.some(it => it.qId === 'qb_listening_trap'), false);
  assert.deepEqual(allRes.json.availableYears, ['2025', '2024']);
  assert.ok(allRes.json.availablePaperTypes.includes('浙江1月卷'));

  const y2024 = await callApi(env, '/api/v1/manual/node-questions?nodeId=all_senior_en&year=2024');
  assert.equal(y2024.json.total, 7);

  const zj = await callApi(env, '/api/v1/manual/node-questions?nodeId=all_senior_en&paperType=' + encodeURIComponent('浙江1月卷'));
  assert.equal(zj.json.total, 9);

  const readC27 = await callApi(env, '/api/v1/manual/node-questions?nodeId=senior_en_c27_i1');
  assert.equal(readC27.json.total, 12);

  const contRes = await callApi(env, '/api/v1/manual/node-questions?nodeId=senior_en_c34_i6');
  assert.equal(contRes.json.total, 2);

  // 3. Verify 3-in-1 English notes merge into 1 card & preserve history notes
  const qId = bank[0].q_id;
  const n1 = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_test_1',
      subject: 'en',
      sourceQuestionId: qId,
      noteType: 'en_group_note',
      mode: 'toggle',
      unitType: 'vocab',
      unitData: bank[0].en_study.vocabHandout[0],
      title: '2025年 · 新课标Ⅰ卷 · 阅读理解A篇',
      sourceMeta: bank[0].en_study.meta
    }
  });
  assert.equal(n1.status, 200);
  assert.equal(n1.json.active, true);

  const n2 = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_test_1',
      subject: 'en',
      sourceQuestionId: qId,
      noteType: 'en_group_note',
      mode: 'toggle',
      unitType: 'question',
      unitData: bank[0].en_study.questionAnalyses[0],
      title: '2025年 · 新课标Ⅰ卷 · 阅读理解A篇'
    }
  });
  assert.equal(n2.json.merged, true);
  assert.equal(n2.json.noteId, n1.json.noteId);

  const n3 = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_test_1',
      subject: 'en',
      sourceQuestionId: qId,
      noteType: 'en_group_note',
      mode: 'add',
      unitType: 'excerpt',
      unitData: { unitId: 'ex_1', text: 'sustainable fuel for planes', sourceTag: '2025年 · 新课标Ⅰ卷', sectionLabel: '逐题精析' }
    }
  });
  assert.equal(n3.json.merged, true);
  assert.equal(n3.json.noteId, n1.json.noteId);

  // Toggle off vocab -> question + excerpt remain in same card
  const n4 = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_test_1',
      subject: 'en',
      sourceQuestionId: qId,
      mode: 'toggle',
      unitType: 'vocab',
      unitData: bank[0].en_study.vocabHandout[0]
    }
  });
  assert.equal(n4.json.active, false);
  assert.equal(n4.json.removed, true);
  assert.equal(n4.json.content.items.length, 0);
  assert.equal(n4.json.content.questionItems.length, 1);
  assert.equal(n4.json.content.excerptItems.length, 1);

  // History card compatibility check
  const hSave = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_test_1',
      subject: 'hist',
      sourceQuestionId: 'qb_hist_1',
      noteType: 'hist_card',
      title: '第1课 · 考点六维知识卡',
      contentJson: { histStudy: { hasRichData: true, reasoningType: '事件推理' } }
    }
  });
  assert.equal(hSave.status, 200);
  assert.equal(hSave.json.saved, true);

  const listAll = await callApi(env, '/api/notes/list?studentId=stu_test_1&subject=all');
  assert.equal(listAll.json.total, 2);
  const enOnly = await callApi(env, '/api/notes/list?studentId=stu_test_1&subject=en&noteType=en_group_note');
  assert.equal(enOnly.json.total, 1);
  assert.equal(enOnly.json.notes[0].id, n1.json.noteId);
});

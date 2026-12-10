import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';

test('subject question search treats Chinese filenames, %, _ and quotes as literal substrings', async () => {
  const sqlite = new DatabaseSync(':memory:');
  function prepare(sql, args = []) {
    return {
      bind: (...values) => prepare(sql, values),
      run: async () => ({meta: {changes: sqlite.prepare(sql).run(...args).changes}}),
      first: async () => sqlite.prepare(sql).get(...args),
      all: async () => ({results: sqlite.prepare(sql).all(...args)})
    };
  }
  const env = {DB: {prepare, batch: stmts => Promise.all(stmts.map(s => s.run()))}, ADMIN_ACCESS_CODE:'test-only'};
  async function search(q = '', filters = {}) {
    const params = new URLSearchParams({stage:'senior', subjectKey:'geo', q, ...filters});
    const req = new Request('http://localhost/api/v1/admin/subject-questions?' + params, {
      headers: {'X-Paper-Access-Code':'test-only'}
    });
    const response = await worker.fetch(req, env);
    assert.equal(response.status, 200);
    return response.json();
  }
  try {
    await search(); // initialise the application's real schema
    const longName = '2019年高考地理试卷（江苏）（空白卷）   .doc';
    const prefix = '选考试卷材料'.repeat(15);
    const insert = sqlite.prepare(`INSERT INTO question_bank
      (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json,
       answer_text, analysis_text, text_hash, semantic_sig, source_file_name, review_status)
      VALUES (?,?,?,?, '中等','选择',?,?,?,?,?, '',?,?)`);
    function seed(id, source, node = 'senior_geo_c5_i2', stage = 'senior', subject = 'geo', status = 'approved') {
      insert.run(id, stage, subject, node, '甲地River观察', '["A. 东北风"]', '作答示例', '讲解气压', id, source, status);
    }
    seed('js-2019', longName);
    seed('id-one', prefix + '甲.doc');
    seed('id-two', prefix + '乙.doc', 'senior_geo_c15_i1');
    seed('literal', "图件30%_O'Brien");
    seed('similar', "图件300XO'Brien");
    seed('discarded', longName, undefined, 'senior', 'geo', 'discarded');
    seed('junior', longName, undefined, 'junior');
    seed('hist', longName, undefined, 'senior', 'hist');
    for (const term of [longName, '2019年高考地理试卷（江苏）', 'JS-2019']) {
      assert.deepEqual((await search(term)).items.map(v => v.q_id), ['js-2019']);
    }
    assert.deepEqual((await search(prefix + '乙.doc')).items.map(v => v.q_id), ['id-two']);
    for (const term of ['%', '_', "30%_o'bRien"]) {
      assert.deepEqual((await search(term)).items.map(v => v.q_id), ['literal']);
    }
    assert.equal((await search("' OR 1=1 --")).total, 0);
    for (const term of ['RIVER', '东北风', '作答示例', '气压']) assert.equal((await search(term)).total, 5);
    assert.equal((await search('river', {chapterId:'senior_geo_c15'})).total, 1);
    const page = await search('', {pageSize:'2', page:'2'});
    assert.equal(page.total, 5);
    assert.equal(page.totalPages, 3);
    assert.equal(page.items.length, 2);
  } finally {
    sqlite.close();
  }
});

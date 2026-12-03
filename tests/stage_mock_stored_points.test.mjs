import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { generateStageMockExam, gradeStageMockExam } from '../art-sprint-loops.mjs';

test('阶段模考按已存 5/6/5 分组卷及算分，并沿用已生成卷面的分值', async t => {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  sqlite.exec(`ALTER TABLE question_bank ADD COLUMN points REAL;
    INSERT INTO art_student_profiles (profile_id,display_name,start_date,end_date,selected_subjects_json)
      VALUES ('profile','测试','2026-12-01','2027-06-01','["math"]');
    INSERT INTO art_daily_tasks (task_id,profile_id,day_index,task_date,planned_nodes_json)
      VALUES ('study','profile',1,'2026-12-01','["senior_math_c1_i1"]');`);
  const db = { prepare(query) {
    const bind = (...args) => ({ first: async () => sqlite.prepare(query).get(...args),
      all: async () => ({ results: sqlite.prepare(query).all(...args) }),
      run: async () => sqlite.prepare(query).run(...args) });
    return { ...bind(), bind };
  } };
  const insert = sqlite.prepare(`INSERT INTO question_bank (q_id, stage, subject_key, manual_node_id,
    difficulty, question_type, stem_text, answer_text, analysis_text, text_hash, semantic_sig, review_status, points)
    VALUES (?, 'senior', 'math', 'senior_math_c1_i1', '基础', ?, '计算结果。', '2', '两数相加。', ?, ?, 'approved', ?)`);
  for (const [id, type, points] of [['single', '选择', 5], ['multi', '多选', 6], ['fill', '填空', 5]]) {
    insert.run(id, type, id, id, points);
  }
  const profile = sqlite.prepare(`SELECT * FROM art_student_profiles`).get();
  const mockTask = { day_index: 2, task_date: '2026-12-02' };
  const paper = await generateStageMockExam(db, { profile, mockTask, subjectScope: 'math' });
  assert.deepEqual(Object.fromEntries(paper.questions.map(q => [q.qId, q.maxScore])), { fill: 5, multi: 6, single: 5 });
  assert.equal(paper.maxTotalScore, 16);

  sqlite.exec(`UPDATE question_bank SET points=11 WHERE q_id='multi'`);
  const mockRow = sqlite.prepare(`SELECT * FROM art_mock_exams WHERE mock_id=?`).get(paper.mockId);
  const { mockExam } = await gradeStageMockExam(db, { mockRow, profile,
    grading: ['fill', { qId: 'multi', scoreObtained: 3 }] });
  assert.equal(mockExam.maxTotalScore, 16);
  assert.equal(mockExam.totalScore, 8);
  assert.equal(mockExam.subjectScores[0].ratePct, 50);

  insert.run('unscored', '解答', 'unscored', 'unscored', null);
  const mixed = await generateStageMockExam(db, { profile, mockTask, subjectScope: 'math' });
  assert.deepEqual(Object.fromEntries(mixed.questions.map(q => [q.qId, q.maxScore])), { fill: 5, multi: 11, single: 5, unscored: 25 });
  assert.equal(mixed.maxTotalScore, 46);

  sqlite.exec('ALTER TABLE question_bank DROP COLUMN points');
  const legacy = await generateStageMockExam(db, { profile, mockTask, subjectScope: 'math' });
  assert.deepEqual(legacy.questions.map(q => q.maxScore), [25, 25, 25, 25]);
  assert.equal(legacy.maxTotalScore, 100);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { abandonQuiz, commitQuiz, getActiveQuiz, getQuizAttempt, getSubmittedQuiz, openQuiz } from '../src/art-quiz-session.mjs';

const day = '2026-12-10';
const ids = ['card-one', 'card-two', 'card-three', 'card-four', 'card-five', 'card-six'];
const allGrades = wrong => ids.map(id => ({
  id, correct: !wrong.includes(id), parts: [{ submitted: wrong.includes(id) ? '误' : '正', expected: '正', correct: !wrong.includes(id) }]
}));

function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../migrations/20270104_art_study_progress.sql', import.meta.url), 'utf8'));
  t.after(() => sql.close());
  sql.exec('PRAGMA foreign_keys=ON;');
  for (const path of ['20261210_art_100d_universal.sql', '20261210_art_120d_foundation.sql']) {
    sql.exec(readFileSync(new URL('../migrations/' + path, import.meta.url), 'utf8'));
  }
  sql.exec(`INSERT INTO art_100d_enrollments (student_id, start_date) VALUES ('student-a','2026-12-08'),('student-b','2026-12-08');
    INSERT INTO art_120d_enrollments (student_id, start_date) VALUES ('student-a','2026-12-08');
    INSERT INTO art_100d_progress (student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
    VALUES ('student-b',1,'cn',6,'["card-one"]','yellow','2026-12-09','2026-12-09');`);
  sql.exec(readFileSync(new URL('../migrations/20261210_art_closed_quiz.sql', import.meta.url), 'utf8'));
  const card = sql.prepare(`INSERT INTO art_100d_items
    (item_id,subject_key,day_index,sequence,teacher_recite_content,student_test_content)
    VALUES (?,'cn',1,?,'参考答案','保留语境 {{blank}}')`);
  const question = sql.prepare(`INSERT INTO art_120d_questions
    (question_id,subject_key,day_index,sequence,stem,answer,grading_mode)
    VALUES (?,'cn',1,?,'基础题','正','exact')`);
  ids.forEach((id, index) => {
    card.run(id, index + 1);
    question.run(id, index + 1);
  });
  const prepare = (text, args = []) => ({
    bind: (...args) => prepare(text, args),
    first: async () => sql.prepare(text).get(...args) ?? null,
    run: async () => ({ meta: sql.prepare(text).run(...args) })
  });
  const db = { prepare, async batch(statements) {
    sql.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      sql.exec('COMMIT');
      return results;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  } };
  return { sql, db };
}

const scope = { studentId: 'student-a', dayIndex: 1, subjectKey: 'cn' };

for (const course of ['100d', '120d']) {
  test(course + ' binds closed scope, stores an immutable result, counts each retry and protects sibling students', async t => {
    const { db, sql } = fixture(t);
    const selection = { ...scope, course, mode: 'initial', itemIds: ids, progressVersion: 0 };
    const attempt = await openQuiz(db, selection);
    assert.equal((await openQuiz(db, selection)).attemptId, attempt.attemptId);
    await assert.rejects(openQuiz(db, { ...selection, dayIndex: 2 }), { code: 'quiz_in_progress' });
    assert.equal(await getQuizAttempt(db, course, 'student-b', attempt.attemptId), null);
    assert.equal(await getSubmittedQuiz(db, course, scope.studentId, scope), null);
    const first = await commitQuiz(db, { attempt, allItemIds: ids, day, items: allGrades(ids.slice(0, 2)) });
    assert.equal(first.light, 'red');
    assert.equal(first.attemptCount, 1);
    assert.equal((await getSubmittedQuiz(db, course, scope.studentId, scope)).result.wrong, 2);
    assert.equal(await getActiveQuiz(db, course, scope.studentId), null);
    assert.deepEqual(await commitQuiz(db, { attempt, allItemIds: ids, day, items: allGrades([]) }), first);

    const retry = await openQuiz(db, { ...selection, mode: 'wrong_only', progressVersion: 1, itemIds: first.wrongIds });
    const green = await commitQuiz(db, { attempt: retry, allItemIds: ids, day, items: allGrades([]) });
    assert.equal(green.light, 'green');
    assert.equal(green.attemptCount, 2);
    assert.deepEqual(green.wrongIds, []);
    assert.equal((await getSubmittedQuiz(db, course, scope.studentId, { ...scope, attemptId: attempt.attemptId })).result.light, 'red');
    const table = course === '100d' ? 'art_100d_progress' : 'art_120d_progress';
    const stored = sql.prepare(`SELECT attempt_count, wrong_item_ids_json, last_submission_json FROM ${table} WHERE student_id='student-a'`).get();
    assert.equal(stored.attempt_count, 2);
    assert.equal(stored.wrong_item_ids_json, '[]');
    assert.equal(JSON.parse(stored.last_submission_json).attemptId, retry.attemptId);

    const full = await openQuiz(db, { ...selection, mode: 'full_retry', progressVersion: 2 });
    await abandonQuiz(db, course, scope.studentId, full.attemptId);
    await assert.rejects(commitQuiz(db, { attempt: full, allItemIds: ids, day, items: allGrades([]) }), { code: 'quiz_closed' });
  });
}

test('progress migration backfills legacy paper rows and prevents writes in a closed-book session', async t => {
  const { db, sql } = fixture(t);
  const read = sql.prepare("SELECT attempt_count,wrong_item_ids_json FROM art_100d_progress WHERE student_id='student-b'");
  assert.deepEqual({ ...read.get() }, { attempt_count: 1, wrong_item_ids_json: '["card-one"]' });
  const attempt = await openQuiz(db, { ...scope, studentId: 'student-b', course: '100d', mode: 'full_retry', itemIds: ids, progressVersion: 1 });
  assert.throws(() => sql.exec("UPDATE art_100d_progress SET version=version+1, wrong_ids='[]' WHERE student_id='student-b'"),
    /quiz_in_progress/);
  await abandonQuiz(db, '100d', 'student-b', attempt.attemptId);
  sql.exec("UPDATE art_100d_progress SET version=version+1, wrong_ids='[]' WHERE student_id='student-b'");
  assert.deepEqual({ ...read.get() }, { attempt_count: 2, wrong_item_ids_json: '[]' });
});

test('an atomic catalogue replacement leaves a changed worksheet ungraded', async t => {
  const { db, sql } = fixture(t);
  const attempt = await openQuiz(db, { ...scope, course: '100d', mode: 'initial', itemIds: ids, progressVersion: 0 });
  sql.exec("UPDATE art_100d_items SET item_id='new-card' WHERE item_id='card-one'");
  await assert.rejects(commitQuiz(db, { attempt, allItemIds: ids, day, items: allGrades([]) }), { code: 'quiz_changed' });
  assert.equal(sql.prepare("SELECT COUNT(*) AS count FROM art_100d_progress WHERE student_id='student-a'").get().count, 0);
});

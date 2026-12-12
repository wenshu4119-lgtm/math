import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rejectOtherArtQuiz } from '../src/art-study-locks.mjs';

function dbFixture() {
  const sql = new DatabaseSync(':memory:');
  for (const prefix of ['', 'guest_course_']) {
    sql.exec(`CREATE TABLE ${prefix}student_profiles(student_id TEXT PRIMARY KEY);
      CREATE TABLE ${prefix}art_quiz_attempts(student_id,attempt_id,course,state);
      CREATE TABLE ${prefix}art_100d_review_attempts(student_id,attempt_id,course,state);
      CREATE TABLE ${prefix}art_weekly_exams(student_id,exam_id,status);
      CREATE TABLE ${prefix}art_gaokao_weekly_attempts(student_id,attempt_id,week_index,subject_key,status,closes_on);
      CREATE TABLE ${prefix}art_mock_attempts(student_id,status,deadline_at);`);
  }
  for (let i = 0; i < 2; i++) for (const name of ['progress', 'guards']) {
    sql.exec(readFileSync(new URL(`../migrations/20270104_art_study_${name}.sql`, import.meta.url), 'utf8'));
  }
  return sql;
}

test('正式与体验库双向互斥，包含旧周测 ready 转 active 以及超期不再阻塞', async t => {
  const sql = dbFixture();
  t.after(() => sql.close());
  for (const prefix of ['', 'guest_course_']) {
    const weekly = `INSERT INTO ${prefix}art_gaokao_weekly_attempts VALUES ('s','exam',1,'math','active','2099-12-31')`;
    const daily = `INSERT INTO ${prefix}art_quiz_attempts VALUES ('s','quiz','100d','active')`;
    sql.exec(weekly);
    assert.throws(() => sql.exec(daily), /quiz_in_progress/);
    sql.exec(`INSERT INTO ${prefix}art_weekly_exams VALUES ('s','exam','ready')`);
    assert.throws(() => sql.exec(`UPDATE ${prefix}art_weekly_exams SET status='active'`), /quiz_in_progress/);
    assert.throws(() => sql.exec(`INSERT INTO ${prefix}art_mock_attempts VALUES ('s','in_progress','2099-12-31')`), /quiz_in_progress/);
    sql.exec(`UPDATE ${prefix}art_gaokao_weekly_attempts SET closes_on='2000-01-01'`);
    sql.exec(daily);
    assert.throws(() => sql.exec(weekly), /quiz_in_progress/);
    sql.exec(`INSERT INTO ${prefix}art_quiz_drafts VALUES ('s','100d','quiz',1,CURRENT_TIMESTAMP,'{}');
      UPDATE ${prefix}art_quiz_attempts SET state='abandoned'`);
    assert.equal(sql.prepare(`SELECT count(*) n FROM ${prefix}art_quiz_drafts`).get().n, 0);
    sql.exec(weekly);
  }
  const db = { prepare: query => ({ bind: (...args) => ({ first: async () => sql.prepare(query).get(...args) }) }) };
  await assert.rejects(rejectOtherArtQuiz(db, 's', '100d'), error => error.status === 409 && error.code === 'quiz_in_progress');
  await assert.rejects(rejectOtherArtQuiz(db, 's', 'weekly'), error => error.status === 409);
  await rejectOtherArtQuiz(db, 'other');
});

test('P1-35 模考和背诵复测同属闭卷，过期后可继续其他课程，不影响其他学生', async t => {
  const sql = dbFixture();
  t.after(() => sql.close());
  for (const prefix of ['', 'guest_course_']) {
    const mock = `INSERT INTO ${prefix}art_mock_attempts VALUES ('s','in_progress','2099-01-01')`;
    const review = `INSERT INTO ${prefix}art_100d_review_attempts VALUES ('s','review','100d-review','active')`;
    const weekly = `INSERT INTO ${prefix}art_gaokao_weekly_attempts VALUES ('s','exam',1,'math','active','2099-12-31')`;
    sql.exec(mock);
    assert.throws(() => sql.exec(review), /quiz_in_progress/);
    assert.throws(() => sql.exec(weekly), /quiz_in_progress/);
    sql.exec(`INSERT INTO ${prefix}art_quiz_attempts VALUES ('t','other','120d','active')`);
    sql.exec(`UPDATE ${prefix}art_mock_attempts SET deadline_at='2000-01-01'`);
    sql.exec(review);
    assert.throws(() => sql.exec(mock), /quiz_in_progress/);
    assert.throws(() => sql.exec(weekly), /quiz_in_progress/);
  }
});

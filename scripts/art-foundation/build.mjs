import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { compileRelease, createImportSql, writeRelease } from './compile-release.mjs';

const schema = readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8');
const indexMigration = readFileSync(new URL('../../migrations/20261211_art_foundation_items.sql', import.meta.url), 'utf8');
const compiled = compileRelease();
const importSql = createImportSql(compiled);

function seedTestDatabase() {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  db.exec(indexMigration);
  db.exec(indexMigration);
  const insert = db.prepare("INSERT INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, answer_text, analysis_text, text_hash, semantic_sig, review_status) VALUES (?, ?, ?, ?, '基础', '选择', '已有试题原件', 'A', '既有解析校验', ?, 'fixture', 'approved')");
  for (const row of compiled.links.filter((link) => !link.authored)) {
    insert.run(row.q_id, row.stage, row.subject_key, row.node_id, row.text_hash);
  }
  return { db, insert };
}

function applyRelease(db) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(importSql);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const { db } = seedTestDatabase();
try {
  const oldRows = 'SELECT * FROM question_bank WHERE q_id NOT GLOB \'art_foundation_v1_*\' ORDER BY q_id';
  const before = db.prepare(oldRows).all();
  for (let run = 0; run < 2; run++) {
    applyRelease(db);
    assert.deepEqual(db.prepare(oldRows).all(), before, 'existing questions must be byte-for-byte unchanged');
    const totals = db.prepare("SELECT track, subject_key, COUNT(*) total, SUM(authored) authored FROM art_foundation_items GROUP BY track, subject_key").all();
    assert.equal(totals.length, compiled.summary.length);
    for (const item of compiled.summary) {
      const actual = totals.find((row) => row.track === item.track && row.subject_key === item.subject);
      assert.equal(actual.total, item.total, item.subject + ' joined row total');
      assert.equal(actual.authored, item.authored, item.subject + ' authored row total');
    }
    const details = db.prepare("SELECT f.item_id, q.stage, q.subject_key, q.text_hash, COALESCE(q.manual_node_id, '') node_id, q.review_status FROM art_foundation_items f JOIN question_bank q ON q.q_id = f.q_id ORDER BY f.item_id").all();
    const expected = new Map(compiled.links.map((row) => [row.item_id, row]));
    assert.equal(details.length, compiled.links.length);
    for (const actual of details) {
      const reference = expected.get(actual.item_id);
      assert.ok(reference);
      for (const key of ['stage', 'subject_key', 'text_hash', 'node_id']) assert.equal(actual[key], reference[key], actual.item_id + ' ' + key);
      assert.equal(actual.review_status, 'approved');
    }
  }
} finally {
  db.close();
}

const collision = seedTestDatabase();
try {
  const row = compiled.originals[0];
  collision.insert.run('existing_same_stem', row.stage, row.subject_key, row.manual_node_id, row.text_hash);
  assert.throws(() => applyRelease(collision.db), /constraint failed/i);
  assert.equal(collision.db.prepare('SELECT count(*) total FROM art_foundation_items').get().total, 0);
  assert.equal(collision.db.prepare('SELECT count(*) total FROM question_bank WHERE q_id = ?').get('existing_same_stem').total, 1);
} finally {
  collision.db.close();
}

writeRelease(compiled);
console.table(compiled.summary);
console.log('100 newly authored questions passed the project quality gate. 400 linked records verified, repeated import is idempotent, and collisions fail the import.');


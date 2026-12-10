import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { buildApprovedLessonRelease } from '../scripts/knowledge-hub/export-approved-lessons.mjs';
import { opticsLessons } from '../scripts/knowledge-hub/optics-chapter.mjs';

const lesson = opticsLessons[0];
const nodeId = 'reviewed_optical_node';
const questionId = 'reviewed_optical_question';
const sections = [lesson.id,'pending_review_section'];
const when = '2026-12-04T04:00:00Z';

function fixture(t, { source = false, questionSubject = 'phys' } = {}) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of ['schema.sql','migrations/20261223_knowledge_textbook_tree.sql',
    'migrations/20261224_knowledge_lesson_guides.sql','migrations/20261225_knowledge_lesson_models.sql']) {
    db.exec(readFileSync(new URL('../' + file,import.meta.url),'utf8'));
  }
  db.prepare("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES(?,'junior','phys','物理',3,'光路')").run(nodeId);
  db.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,analysis_text,
    text_hash,semantic_sig,review_status)
    VALUES(?,'junior',?,?,'基础','解答题','private-question-stem','answer','analysis','fixture-hash','fixture-sig','approved')`).run(questionId,questionSubject,nodeId);
  if (source) {
    db.prepare(`INSERT INTO knowledge_textbook_books(book_id,stage,subject_key,title,edition,source_url)
      VALUES('fixture_book','junior','phys','八年级上册','核验版',?)`).run(lesson.sourceUrl);
    db.exec("INSERT INTO knowledge_textbook_chapters(chapter_id,book_id,title) VALUES('fixture_chapter','fixture_book','光现象')");
    const section = db.prepare(`INSERT INTO knowledge_textbook_sections(section_id,chapter_id,title,source_url,sort_order)
      VALUES(?,'fixture_chapter',?,?,?)`);
    section.run(sections[0],lesson.title,lesson.sourceUrl,1);
    section.run(sections[1],'待审核',lesson.sourceUrl,2);
    db.prepare(`INSERT INTO knowledge_textbook_lesson_guides(section_id,textbook_ref,source_url,lesson_json,review_status,reviewed_by,reviewed_at)
      VALUES(?,?,?,?,'approved','fixture reviewer',?)`).run(sections[0],lesson.textbookRef,lesson.sourceUrl,JSON.stringify(lesson.lessonGuide),when);
    db.prepare("INSERT INTO knowledge_textbook_lesson_guides(section_id,textbook_ref) VALUES(?,'draft-only-guide')").run(sections[1]);
    db.prepare('INSERT INTO knowledge_lesson_node_links(section_id,node_id,topic_id) VALUES(?,?,?)').run(sections[0],nodeId,lesson.lessonGuide.topics[0].id);
    const link = db.prepare('INSERT INTO knowledge_lesson_model_links(section_id,model_id,q_id) VALUES(?,?,?)');
    for (const model of lesson.lessonGuide.models) link.run(sections[0],model.id,questionId);
  }
  return db;
}

test('educational dry-run package is stable, additive, and exports approved guides only',t => {
  const source = fixture(t,{source:true});
  const target = fixture(t);
  const {sql,manifest} = buildApprovedLessonRelease(source);
  assert.deepEqual(buildApprovedLessonRelease(source),{sql,manifest});
  assert.equal(manifest.unreviewedSections,1);
  assert.equal(manifest.statementCount,6+lesson.lessonGuide.models.length);
  assert.doesNotMatch(sql,/draft-only-guide|private-question-stem|(?:INSERT|UPDATE|DELETE)\s+(?:INTO\s+)?(?:question_bank|knowledge_base)\b/iu);
  const before = target.prepare('SELECT * FROM question_bank').all();
  target.exec(sql);
  target.exec(sql);
  assert.deepEqual(target.prepare('SELECT * FROM question_bank').all(),before);
  assert.equal(target.prepare('SELECT count(*) AS n FROM knowledge_textbook_lesson_guides').get().n,1);
  assert.equal(target.prepare('SELECT q_id FROM knowledge_lesson_model_links').get().q_id,questionId);
  assert.deepEqual(target.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('educational export rejects bad source links and a changed target question scope',t => {
  const badSource = fixture(t,{source:true,questionSubject:'chem'});
  assert.throws(() => buildApprovedLessonRelease(badSource),/Invalid lesson model question mapping/);
  const {sql} = buildApprovedLessonRelease(fixture(t,{source:true}));
  const target = fixture(t,{questionSubject:'chem'});
  assert.throws(() => target.exec(sql),/NOT NULL constraint failed: knowledge_lesson_model_links.q_id/);
  assert.equal(target.prepare('SELECT count(*) AS n FROM knowledge_lesson_model_links').get().n,0);
});

test('educational export cannot overwrite rejected guide or change an existing book scope',t => {
  const {sql} = buildApprovedLessonRelease(fixture(t,{source:true}));
  const target = fixture(t);
  target.exec(sql);
  target.exec("UPDATE knowledge_textbook_lesson_guides SET review_status='rejected'");
  assert.throws(() => target.exec(sql),/NOT NULL constraint failed: knowledge_textbook_lesson_guides.review_status/);
  assert.equal(target.prepare('SELECT review_status FROM knowledge_textbook_lesson_guides').get().review_status,'rejected');
  target.exec("UPDATE knowledge_textbook_books SET subject_key='chem'");
  assert.throws(() => target.exec(sql),/NOT NULL constraint failed: knowledge_textbook_books.subject_key/);
  assert.equal(target.prepare('SELECT subject_key FROM knowledge_textbook_books').get().subject_key,'chem');
});

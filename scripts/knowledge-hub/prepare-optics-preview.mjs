import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { readFile, writeFile, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { normalizeKnowledgeLesson } from '../../knowledge-lesson-guides.mjs';
import { QBANK_REAL_SQL, QBANK_USABLE_SQL } from '../../qbank-library.mjs';
import { containsEnglishAudio } from '../../src/english-written-scope.mjs';
import { textbookBooks, textbookChapters, textbookSections } from './textbook-bookshelf.mjs';
import { opticsLessons, reflectionPreviewQuestion } from './optics-chapter.mjs';
import { chemistryMassLesson } from './junior-chemistry-mass.mjs';
import { chemistryEquationLesson } from './junior-chemistry-equations.mjs';
import { historyIndustrialLessons } from './senior-history-industrial-chapter.mjs';
import { juniorMathRationalLessons } from './junior-math-rational-chapter.mjs';
import { quadraticLessons } from './senior-math-quadratic-chapter.mjs';
import { seniorEnglishTeenageCoreLessons } from './senior-english-teenage-life-core.mjs';
import { seniorEnglishTeenageLifeExtra } from './senior-english-teenage-life-extra.mjs';

const workspace = await realpath('.');
const runtime = await realpath(resolve('.wrangler'));
const origin = await realpath((await readFile(join(runtime,'optics-restored-baseline.txt'),'utf8')).trim());
const scope = relative(runtime,origin);
assert.ok(scope && !scope.startsWith('..') && !isAbsolute(scope), 'Restore must be inside the release runtime directory');
const backup = (await readFile(join(runtime,'optics-production-backup.txt'),'utf8')).trim();
const proof = JSON.parse(await readFile(join(backup,'restore-verification.json'),'utf8'));
assert.equal(proof.sqlite,'ok');
assert.equal(proof.counts.question_bank,14969);
assert.equal(proof.counts.knowledge_base,2020);
const local = join(runtime,'optics-preview-' + randomUUID().slice(0,8) + '.sqlite');
const db = new DatabaseSync(local);
const copiedTables = ['manual_nodes','question_bank','knowledge_base','knowledge_base_docs','knowledge_card_state','junior_math_textbook_refs'];
const safeTitle = value => typeof value === 'string' && value.trim() && !/大\s*题型[】\]]|兼职|许老师|\uFFFD/u.test(value);
const juniorSubjects = new Set(['cn','math','en','phys','chem']);
const seniorSubjects = new Set([...juniorSubjects,'bio','politics','hist','geo']);
const bookById = new Map(textbookBooks.map(book => [book.bookId,book]));
const chaptersById = new Map(textbookChapters.map(chapter => [chapter.chapterId,chapter]));
const namedSections = new Map(textbookSections.map(section => [section.sectionId,section]));
const authored = [
  ...opticsLessons,chemistryMassLesson,chemistryEquationLesson,
  ...historyIndustrialLessons,...juniorMathRationalLessons,...quadraticLessons,
  ...seniorEnglishTeenageCoreLessons,...seniorEnglishTeenageLifeExtra
];
const authoredById = new Map(authored.map(lesson=>[lesson.id,lesson]));

function identity(table,columns) {
  const digest = createHash('sha256');
  for (const row of db.prepare('SELECT ' + columns.join(',') + ' FROM ' + table + ' ORDER BY 1').all()) {
    digest.update(JSON.stringify(columns.map(column => row[column])) + '\n');
  }
  return digest.digest('hex');
}
function confirmIdentity() {
  assert.equal(identity('knowledge_base',['kb_id','node_id','subject_key']),proof.identity_relation_sha256.knowledge_base);
  assert.equal(identity('question_bank',['q_id','manual_node_id','stage','subject_key']),proof.identity_relation_sha256.question_bank);
}

try {
  db.exec('PRAGMA journal_mode=MEMORY; PRAGMA synchronous=OFF;');
  db.prepare('ATTACH DATABASE ? AS preserved').run(pathToFileURL(origin).href + '?mode=ro');
  db.exec('BEGIN;');
  for (const table of copiedTables) {
    const definition = db.prepare("SELECT sql FROM preserved.sqlite_master WHERE name=? AND type='table'").get(table);
    assert.ok(definition?.sql,'Missing verified table ' + table);
    db.exec(definition.sql);
    db.exec('INSERT INTO ' + table + ' SELECT * FROM preserved.' + table);
    const indexes = db.prepare("SELECT sql FROM preserved.sqlite_master WHERE tbl_name=? AND type='index' AND sql IS NOT NULL").all(table);
    for (const index of indexes) db.exec(index.sql);
  }
  db.exec('COMMIT; DETACH DATABASE preserved;');
  // Only copied study tables have rows. Working account and operations tables remain empty.
  db.exec(await readFile('schema.sql','utf8'));
  for (const file of ['20261223_knowledge_textbook_tree.sql','20261223_knowledge_card_supplements.sql','20261224_knowledge_lesson_guides.sql','20261225_knowledge_lesson_models.sql']) {
    db.exec(await readFile(join('migrations',file),'utf8'));
  }
  confirmIdentity();
  db.exec('PRAGMA foreign_keys=ON; BEGIN;');
  assert.equal(bookById.size,textbookBooks.length);
  assert.equal(textbookBooks.filter(book => book.stage==='junior').length,23);
  assert.equal(textbookBooks.filter(book => book.stage==='senior').length,50);
  const putBook = db.prepare('INSERT INTO knowledge_textbook_books (book_id,stage,subject_key,title,edition,source_url,sort_order) VALUES (?,?,?,?,?,?,?)');
  for (const book of textbookBooks) {
    const allowed = book.stage === 'junior' ? juniorSubjects : book.stage === 'senior' ? seniorSubjects : new Set();
    assert.ok(allowed.has(book.subjectKey) && safeTitle(book.title) && safeTitle(book.edition));
    assert.match(book.sourceUrl,/^https:\/\//u);
    putBook.run(book.bookId,book.stage,book.subjectKey,book.title,book.edition,book.sourceUrl,book.sortOrder);
  }
  const putChapter = db.prepare('INSERT INTO knowledge_textbook_chapters (chapter_id,book_id,title,sort_order) VALUES (?,?,?,?)');
  assert.equal(chaptersById.size,textbookChapters.length);
  for (const chapter of textbookChapters) {
    const book = bookById.get(chapter.bookId);
    assert.ok(book && safeTitle(chapter.title));
    if (book.subjectKey==='en' && containsEnglishAudio(chapter.title)) continue;
    putChapter.run(chapter.chapterId,chapter.bookId,chapter.title,chapter.sortOrder);
  }
  const putSection = db.prepare('INSERT INTO knowledge_textbook_sections (section_id,chapter_id,title,source_url,sort_order) VALUES (?,?,?,?,?)');
  assert.equal(namedSections.size,textbookSections.length);
  const insertedChapter = db.prepare('SELECT 1 AS present FROM knowledge_textbook_chapters WHERE chapter_id=?');
  for (const section of textbookSections) {
    const chapter = chaptersById.get(section.chapterId);
    const book = bookById.get(chapter?.bookId);
    assert.ok(book && safeTitle(section.title));
    if (book.subjectKey==='en' && (containsEnglishAudio(section.title) || !insertedChapter.get(section.chapterId))) continue;
    const lesson = authoredById.get(section.sectionId);
    putSection.run(section.sectionId,section.chapterId,lesson?.title || section.title,lesson?.sourceUrl || section.sourceUrl,section.sortOrder);
  }
  const putGuide = db.prepare("INSERT INTO knowledge_textbook_lesson_guides (section_id,textbook_ref,source_url,lesson_json,review_status,reviewed_by,reviewed_at) VALUES (?,?,?,?,'approved',?,?)");
  const putLink = db.prepare('INSERT INTO knowledge_lesson_node_links (section_id,node_id,topic_id,sort_order) VALUES (?,?,?,?)');
  const findNode = db.prepare('SELECT node_id FROM manual_nodes WHERE node_id=? AND stage=? AND subject_key=?');
  const putModelLink = db.prepare('INSERT INTO knowledge_lesson_model_links (section_id,model_id,q_id,sort_order) VALUES (?,?,?,?)');
  const findModelQuestion = db.prepare("SELECT q.manual_node_id FROM question_bank q WHERE q.q_id=? AND q.stage=? " +
    "AND q.subject_key=? AND q.review_status IN ('approved','verified') AND " + QBANK_USABLE_SQL);
  assert.equal(authoredById.size,authored.length);
  for (const lesson of authored) {
    const section = namedSections.get(lesson.id);
    const chapter = chaptersById.get(section?.chapterId);
    const book = bookById.get(chapter?.bookId);
    const unnumbered = title => title.replace(/^(?:第\s*\d+\s*节|\d+\.\d+)\s*/u,'');
    assert.ok(book && section.chapterId===lesson.chapterId && unnumbered(section.title)===unnumbered(lesson.title),lesson.id);
    const guide = normalizeKnowledgeLesson(lesson.lessonGuide,{subjectKey:book.subjectKey,textbookRef:lesson.textbookRef,sourceUrl:lesson.sourceUrl});
    assert.ok(guide.topics.every(topic => topic.studyGuide.example.origin === 'authored'));
    putGuide.run(lesson.id,lesson.textbookRef,lesson.sourceUrl,JSON.stringify(guide),'Codex 本地样板逐节复核','2026-12-04T11:58:00+08:00');
    for (const link of lesson.links) {
      assert.ok(findNode.get(link.nodeId,book.stage,book.subjectKey),'Missing approved mapping node ' + link.nodeId);
      assert.ok(guide.topics.some(topic=>topic.id===link.topicId),'Missing approved mapping topic ' + link.topicId);
      putLink.run(lesson.id,link.nodeId,link.topicId,link.sortOrder);
    }
    const nodeIds = new Set(lesson.links.map(link => link.nodeId));
    for (const [position,link] of lesson.modelLinks.entries()) {
      assert.ok(guide.models?.some(model => model.id === link.modelId),'Missing reviewed model ' + link.modelId);
      const question = findModelQuestion.get(link.questionId,book.stage,book.subjectKey);
      assert.ok(question && nodeIds.has(question.manual_node_id),'Unverified question for this lesson ' + link.questionId);
      putModelLink.run(lesson.id,link.modelId,link.questionId,link.sortOrder ?? position+1);
    }
  }
  db.exec('COMMIT;');
  confirmIdentity();
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  const count = table => db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
  const receipt = {
    local,baseBackup:backup,proof:'question and card relationship hashes matched',
    books:count('knowledge_textbook_books'),chapters:count('knowledge_textbook_chapters'),
    sections:count('knowledge_textbook_sections'),authoredLessons:count('knowledge_textbook_lesson_guides'),
    verifiedNodeLinks:count('knowledge_lesson_node_links'),
    applicationModels:db.prepare("SELECT sum(json_array_length(lesson_json,'$.models')) AS n FROM knowledge_textbook_lesson_guides").get().n,
    verifiedModelQuestionLinks:count('knowledge_lesson_model_links'),
    verifiedPastExamModelQuestions:db.prepare('SELECT count(DISTINCT q.q_id) AS n FROM knowledge_lesson_model_links m ' +
      'JOIN question_bank q ON q.q_id=m.q_id WHERE ' + QBANK_REAL_SQL).get().n,
    knowledgeCards:count('knowledge_base'),questions:count('question_bank'),
    previewQuestion:reflectionPreviewQuestion
  };
  await writeFile(join(runtime,'optics-preview-local.json'),JSON.stringify(receipt,null,2) + '\n','utf8');
  console.log(JSON.stringify(receipt,null,2));
} finally { db.close(); }

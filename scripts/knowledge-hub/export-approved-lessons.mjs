import { createHash } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { normalizeKnowledgeLesson } from '../../knowledge-lesson-guides.mjs';
import { QBANK_USABLE_SQL } from '../../qbank-library.mjs';
import { containsEnglishAudio, ENGLISH_WRITTEN_QUESTION_SQL } from '../../src/english-written-scope.mjs';

const maxStatementBytes = 100_000;
const safeId = /^[A-Za-z0-9_:-]{1,128}$/u;
const publicCopyViolation = /兼\s*职|许\s*老\s*师|\uFFFD/u;
const subjectByStage = {
  junior: new Set(['cn','math','en','phys','chem']),
  senior: new Set(['cn','math','en','phys','chem','bio','hist','geo','politics'])
};
const approvedQuestions = `q.review_status IN ('approved','verified') AND ${QBANK_USABLE_SQL} AND ${ENGLISH_WRITTEN_QUESTION_SQL}`;
const educationalTables = {
  knowledge_textbook_books: [['book_id'], ['stage','subject_key','title','edition','source_url','sort_order']],
  knowledge_textbook_chapters: [['chapter_id'], ['book_id','title','sort_order']],
  knowledge_textbook_sections: [['section_id'], ['chapter_id','title','source_url','sort_order']],
  knowledge_textbook_lesson_guides: [['section_id'], ['textbook_ref','source_url','lesson_json','review_status','reviewed_by','reviewed_at','updated_at']],
  knowledge_lesson_node_links: [['section_id','node_id','topic_id'], ['sort_order']],
  knowledge_lesson_model_links: [['section_id','model_id','q_id'], ['sort_order']]
};

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
function sqlValue(value) {
  if (Number.isSafeInteger(value)) return String(value);
  ensure(typeof value === 'string' && !value.includes('\0'), 'Invalid literal in educational export');
  return "'" + value.replaceAll("'", "''") + "'";
}
function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}
function checkedCopy(value, english = false) {
  return typeof value === 'string' && value.trim() && !publicCopyViolation.test(value) &&
    (!english || !containsEnglishAudio(value));
}
function validUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !/[\x00-\x20]/u.test(value);
  } catch {
    return false;
  }
}
function relationshipHash(db, table, columns) {
  const hash = createHash('sha256');
  for (const row of db.prepare(`SELECT ${columns.join(',')} FROM ${table} ORDER BY 1`).iterate()) {
    hash.update(JSON.stringify(columns.map(column => row[column])) + '\n');
  }
  return hash.digest('hex');
}

export function verifyEducationalReleaseBaseline(db, proof) {
  const sourceIdentity = {
    question_bank: relationshipHash(db,'question_bank',['q_id','manual_node_id','stage','subject_key']),
    knowledge_base: relationshipHash(db,'knowledge_base',['kb_id','node_id','subject_key'])
  };
  ensure(proof?.sqlite === 'ok' && proof.foreign_key_errors === 0 &&
    proof.counts?.question_bank === 14969 && proof.counts?.knowledge_base === 2020 &&
    Object.entries(sourceIdentity).every(([table,digest]) => proof.identity_relation_sha256?.[table] === digest),
  'The verified restore and source question/card identifiers or mappings differ');
  return sourceIdentity;
}

function findScope(index, ownerId, id) {
  const value = index.get(ownerId);
  ensure(value, 'Missing educational parent for ' + id);
  return value;
}
function checkedPosition(row) {
  ensure(Number.isSafeInteger(row.sort_order), 'Invalid educational sort order');
}

function upsert(table, row, { identity = [], guardedValue, guardedUpdate } = {}) {
  const [keys, values] = educationalTables[table];
  const columns = [...keys,...values];
  const assignments = values.map(column => {
    if (identity.includes(column)) {
      return `${column}=CASE WHEN ${table}.${column}=excluded.${column} THEN excluded.${column} END`;
    }
    return `${column}=${guardedUpdate?.[column] || 'excluded.' + column}`;
  });
  const literals = columns.map(column => guardedValue?.[column] || sqlValue(row[column]));
  return `INSERT INTO ${table}(${columns.join(',')}) VALUES(${literals.join(',')}) ` +
    `ON CONFLICT(${keys.join(',')}) DO UPDATE SET ${assignments.join(',')};`;
}

function targetMustContain(id, query) {
  return `CASE WHEN EXISTS(${query}) THEN ${sqlValue(id)} END`;
}
const select = (fields, table, order, where = '') => `SELECT ${fields} FROM ${table} ${where} ORDER BY ${order}`;

export function buildApprovedLessonRelease(db) {
  const statements = [];
  const counts = Object.fromEntries(Object.keys(educationalTables).map(table => [table,0]));
  let largestStatementBytes = 0;
  function add(table,row,options) {
    const statement = upsert(table,row,options);
    const bytes = Buffer.byteLength(statement,'utf8');
    ensure(bytes <= maxStatementBytes,`${table} ${row.section_id || row.book_id} exceeds D1's per-statement size limit`);
    largestStatementBytes = Math.max(largestStatementBytes, bytes);
    statements.push(statement);
    counts[table]++;
  }
  const books = new Map();
  const chapters = new Map();
  const sections = new Map();
  const guides = new Map();
  const findNode = db.prepare('SELECT 1 FROM manual_nodes WHERE node_id=? AND stage=? AND subject_key=?');
  const findQuestion = db.prepare('SELECT q.manual_node_id FROM question_bank q WHERE q.q_id=? AND q.stage=? AND q.subject_key=? AND ' + approvedQuestions);
  for (const row of db.prepare(select('book_id,stage,subject_key,title,edition,source_url,sort_order','knowledge_textbook_books','book_id')).iterate()) {
    ensure(safeId.test(row.book_id) && subjectByStage[row.stage]?.has(row.subject_key) &&
      checkedCopy(row.title,row.subject_key==='en') && checkedCopy(row.edition) && validUrl(row.source_url),
    'Invalid sourced textbook ' + row.book_id);
    checkedPosition(row);
    books.set(row.book_id,row);
    add('knowledge_textbook_books',row,{identity:['stage','subject_key']});
  }
  for (const row of db.prepare(select('chapter_id,book_id,title,sort_order','knowledge_textbook_chapters','chapter_id')).iterate()) {
    const book = findScope(books,row.book_id,row.chapter_id);
    ensure(safeId.test(row.chapter_id) && checkedCopy(row.title,book.subject_key==='en'),'Invalid textbook chapter ' + row.chapter_id);
    checkedPosition(row);
    chapters.set(row.chapter_id,book);
    add('knowledge_textbook_chapters',row,{identity:['book_id']});
  }
  for (const row of db.prepare(select('section_id,chapter_id,title,source_url,sort_order','knowledge_textbook_sections','section_id')).iterate()) {
    const book = findScope(chapters,row.chapter_id,row.section_id);
    ensure(safeId.test(row.section_id) && checkedCopy(row.title,book.subject_key==='en') && validUrl(row.source_url),
      'Invalid sourced textbook lesson ' + row.section_id);
    checkedPosition(row);
    sections.set(row.section_id,book);
    add('knowledge_textbook_sections',row,{identity:['chapter_id']});
  }

  const approvedGuide = "WHERE review_status='approved'";
  const guideOrder = 'section_id';
  const guideFields = 'section_id,textbook_ref,source_url,lesson_json,review_status,reviewed_by,reviewed_at,updated_at';
  for (const row of db.prepare(select(guideFields,'knowledge_textbook_lesson_guides',guideOrder,approvedGuide)).iterate()) {
    const { subject_key:subjectKey } = findScope(sections,row.section_id,row.section_id);
    ensure(checkedCopy(row.textbook_ref) && validUrl(row.source_url) && checkedCopy(row.reviewed_by) &&
      Number.isFinite(Date.parse(row.reviewed_at)) && Number.isFinite(Date.parse(row.updated_at)),
    'Invalid guide review or source ' + row.section_id);
    const guide = normalizeKnowledgeLesson(JSON.parse(row.lesson_json),{ subjectKey,textbookRef:row.textbook_ref,sourceUrl:row.source_url });
    const normalizedJson = JSON.stringify(guide);
    ensure(guide.models?.length && checkedCopy(normalizedJson,subjectKey==='en'),'Invalid five-dimensional guide ' + row.section_id);
    guides.set(row.section_id,{
      topics:new Set(guide.topics.map(topic => topic.id)),
      models:new Map(guide.models.map(model => [model.id,{ authored:model.authoredPractice?.length || 0, linked:0 }])),
      nodes:new Set()
    });
    const table = 'knowledge_textbook_lesson_guides';
    const replay = ['reviewed_at','reviewed_by','textbook_ref','source_url','lesson_json']
      .map(column => `${table}.${column}=excluded.${column}`).join(' AND ');
    const permittedReview = `${table}.review_status='draft' OR (${table}.review_status='approved' AND (` +
      `julianday(excluded.reviewed_at)>julianday(${table}.reviewed_at) OR (${replay})))`;
    add(table,{...row,lesson_json:normalizedJson},{
      guardedUpdate:{review_status:`CASE WHEN ${permittedReview} THEN excluded.review_status END`}
    });
  }

  const approvedJoin = "JOIN knowledge_textbook_lesson_guides g ON g.section_id=l.section_id AND g.review_status='approved'";
  for (const row of db.prepare(select('l.section_id,l.node_id,l.topic_id,l.sort_order','knowledge_lesson_node_links l ' + approvedJoin,
    'l.section_id,l.node_id,l.topic_id')).iterate()) {
    const book = sections.get(row.section_id);
    const guide = guides.get(row.section_id);
    ensure(guide.topics.has(row.topic_id) && findNode.get(row.node_id,book.stage,book.subject_key),'Invalid lesson node mapping ' + row.node_id);
    checkedPosition(row);
    guide.nodes.add(row.node_id);
    const query = `SELECT 1 FROM manual_nodes WHERE node_id=${sqlValue(row.node_id)} AND stage=${sqlValue(book.stage)} AND subject_key=${sqlValue(book.subject_key)}`;
    add('knowledge_lesson_node_links',row,{guardedValue:{node_id:targetMustContain(row.node_id,query)}});
  }
  for (const row of db.prepare(select('l.section_id,l.model_id,l.q_id,l.sort_order','knowledge_lesson_model_links l ' + approvedJoin,
    'l.section_id,l.model_id,l.q_id')).iterate()) {
    const book = sections.get(row.section_id);
    const guide = guides.get(row.section_id);
    const model = guide.models.get(row.model_id);
    const question = findQuestion.get(row.q_id,book.stage,book.subject_key);
    ensure(model && question && guide.nodes.has(question.manual_node_id),'Invalid lesson model question mapping ' + row.q_id);
    checkedPosition(row);
    model.linked++;
    const query = `SELECT 1 FROM question_bank q WHERE q.q_id=${sqlValue(row.q_id)} AND q.stage=${sqlValue(book.stage)} ` +
      `AND q.subject_key=${sqlValue(book.subject_key)} AND q.manual_node_id=${sqlValue(question.manual_node_id)} AND ${approvedQuestions}`;
    add('knowledge_lesson_model_links',row,{guardedValue:{q_id:targetMustContain(row.q_id,query)}});
  }
  for (const [id,guide] of guides) {
    ensure([...guide.models.values()].every(model => model.authored || model.linked),'Model has no reviewed practice ' + id);
  }

  const sql = statements.join('\n') + '\n';
  return {
    sql,
    manifest:{
      mode:'dry-run',counts,unreviewedSections:sections.size-guides.size,
      statementCount:statements.length,largestStatementBytes,sqlSha256:sha256(sql)
    }
  };
}

function inside(parent, child) {
  const path = relative(parent,child);
  return Boolean(path) && !path.startsWith('..') && !isAbsolute(path);
}

async function main() {
  const args = process.argv.slice(2);
  ensure(args.length === 0 || (args.length === 1 && args[0] === '--write-dry-run'),
    'Use no arguments to inspect or --write-dry-run to write the local SQL and receipt');
  const runtime = await realpath(resolve('.wrangler'));
  ensure(inside(await realpath('.'),runtime),'Runtime must be inside the workspace');
  const receipt = JSON.parse(await readFile(join(runtime,'optics-preview-local.json'),'utf8'));
  const snapshot = await realpath(receipt.local);
  ensure(inside(runtime,snapshot),'Reviewed snapshot must be inside the runtime directory');
  const proof = JSON.parse(await readFile(join(receipt.baseBackup,'restore-verification.json'),'utf8'));
  const db = new DatabaseSync(snapshot,{readOnly:true});
  try {
    const sourceIdentity = verifyEducationalReleaseBaseline(db,proof);
    const { sql, manifest } = buildApprovedLessonRelease(db);
    ensure(manifest.counts.knowledge_textbook_books === 73,'Expected exactly 73 scoped textbook volumes');
    Object.assign(manifest,{sourceIdentity,snapshot});
    if (args.length) {
      const base = join(runtime,'approved-lessons-dry-run-' + manifest.sqlSha256.slice(0,16));
      await writeFile(base + '.sql',sql,{encoding:'utf8',flag:'wx'});
      await writeFile(base + '.json',JSON.stringify(manifest,null,2) + '\n',{encoding:'utf8',flag:'wx'});
      console.log('Dry-run SQL: ' + base + '.sql');
    }
    console.log(JSON.stringify(manifest,null,2));
  } finally {
    db.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}

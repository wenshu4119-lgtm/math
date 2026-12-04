import { createHash,randomUUID } from 'node:crypto';
import { mkdir,readFile,realpath,rename,writeFile } from 'node:fs/promises';
import { dirname,isAbsolute,join,relative,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { normalizeKnowledgeLesson } from '../knowledge-lesson-guides.mjs';
import { QBANK_REAL_SQL,QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { ENGLISH_WRITTEN_QUESTION_SQL } from '../src/english-written-scope.mjs';
import * as shelf from './knowledge-hub/textbook-bookshelf.mjs';
import { pendingSpring2027BookIds } from '../knowledge-textbook-status.mjs';

export const CHECKPOINT_PATH = 'scratch/kb_73books_jiaocaibang_checkpoint.json';
const SAFE_ID = /^[a-z0-9_:-]{1,128}$/iu;
const FORMAL_SCOPE = {
  junior:['cn','math','en','phys','chem'],
  senior:['cn','math','en','phys','chem','bio','politics','hist','geo']
};

function check(condition,message) {
  if (!condition) throw new TypeError(message);
}

async function replaceJson(path,value) {
  await mkdir(dirname(path),{recursive:true});
  const pending = path+'.'+randomUUID()+'.tmp';
  await writeFile(pending,JSON.stringify(value,null,2)+'\n',{encoding:'utf8',flag:'wx'});
  await rename(pending,path);
}

async function loadPrevious(path) {
  try { return JSON.parse(await readFile(path,'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function transient(error) {
  return error?.retryable || [408,429,500,502,503,504].includes(error?.status) ||
    /ECONNRESET|ETIMEDOUT|EAI_AGAIN|rate.limit/i.test(String(error?.code || '')+' '+String(error?.message || ''));
}

export async function retryLessonWork(fn,{ wait = delay, maxAttempts = 5 } = {}) {
  for (let attempt=1; ; attempt++) {
    try { return await fn(); }
    catch (error) {
      if (!transient(error) || attempt >= maxAttempts) throw error;
      await wait(Math.min(5000,250*2**(attempt-1)));
    }
  }
}

export async function prepareTextbookJobs(jobs,{
  prepare,
  checkpointPath = CHECKPOINT_PATH,
  concurrency = 6,
  wait,
  metadata = {},
  checkpointEvery = 1,
  checkpointScope = null,
  canResume = () => true
} = {}) {
  check(typeof prepare === 'function','A reviewed lesson preparation function is required');
  check(Number.isInteger(concurrency) && concurrency>=1 && concurrency<=20,'Concurrency must be 1–20');
  check(jobs.every(item=>SAFE_ID.test(item.id) && /^[a-f0-9]{64}$/u.test(item.inputSha)) &&
    new Set(jobs.map(item=>item.id)).size===jobs.length,'Invalid or duplicate lesson jobs');

  check(Number.isInteger(checkpointEvery) && checkpointEvery>=1,'Checkpoint interval must be a positive integer');
  const document = await loadPrevious(checkpointPath);
  const previous = checkpointScope ? document?.[checkpointScope] : document;
  const resumable = jobs.filter(job => {
    const past = previous?.jobs?.[job.id];
    return previous?.version===1 && past?.inputSha===job.inputSha && past.state==='prepared';
  });
  const state = {
    ...(checkpointScope || !document?.generation ? {} : {generation:document.generation}),
    version:1,stage:'preparing',...metadata,jobs:{},preparedCount:0,publishedCount:0
  };
  for (const job of resumable) {
    const past = previous.jobs[job.id];
    if (await canResume(job,past)) state.jobs[job.id] = past;
  }
  state.preparedCount = Object.keys(state.jobs).length;
  let next = 0;
  let finished = 0;
  let pendingWrite = Promise.resolve();
  const persist = () => {
    const snapshot = structuredClone(state);
    pendingWrite = pendingWrite.then(async () => {
      const record = checkpointScope ? {...await loadPrevious(checkpointPath),[checkpointScope]:snapshot} : snapshot;
      await replaceJson(checkpointPath,record);
    });
    return pendingWrite;
  };

  const worker = async () => {
    for (;;) {
      const job = jobs[next++];
      if (!job) return;
      if (state.jobs[job.id]) continue;
      try {
        const result = await retryLessonWork(() => prepare(job),{wait});
        state.jobs[job.id] = { ...result,inputSha:job.inputSha };
      } catch (error) {
        state.jobs[job.id] = { state:'failed',inputSha:job.inputSha,error:String(error?.message || error).slice(0,300) };
      }
      if (state.jobs[job.id].state === 'prepared') state.preparedCount++;
      if (++finished % checkpointEvery === 0) await persist();
    }
  };
  await Promise.all(Array.from({length:Math.min(concurrency,Math.max(1,jobs.length))},worker));
  state.stage = 'checked';
  await persist();
  return state;
}

const sha = content => createHash('sha256').update(content).digest('hex');

const reviewedSampleChapters = new Map([
  ['junior_chem_rj24_9a_5',2],
  ['junior_math_rj24_7a_1',2],
  ['junior_phys_rj24_8a_4',5],
  ['senior_en_rj19_required1_1',5],
  ['senior_hist_tong19_required_b_5',2],
  ['senior_math_rja19_required1_2',3]
]);
const reviewedSamples = new Set([...reviewedSampleChapters].flatMap(([chapter,count]) =>
  Array.from({length:count},(_,index)=>'kbsection_'+chapter+'_'+(index+1))
));

export function publicationGate({
  books,curriculumByBook = new Map(),reviewedTocBookIds = new Set(),jobs,approvedBankIds,phase='complete'
}) {
  check(phase==='complete' || phase==='samples','Unknown textbook release phase');
  const samplesOnly = phase==='samples';
  const deferredBooks = samplesOnly ? pendingSpring2027BookIds.filter(id=>!reviewedTocBookIds.has(id)) : [];
  const inventory = new Map(shelf.textbookBooks.map(book => [book.bookId,book]));
  const supplied = new Map(books.map(book => [book.bookId,book]));
  const inventoryProblems = new Set([
    ...[...inventory.keys()].filter(id => !supplied.has(id)),
    ...books.filter(book => {
      const expected = inventory.get(book.bookId);
      return !expected || expected.stage !== book.stage || expected.subjectKey !== book.subjectKey;
    }).map(book => book.bookId)
  ]);
  const duplicatedBooks = books.length-supplied.size;
  const actualSections = new Map();
  let unknownBookJobs = 0;
  const reviewed = [];
  const modelAudit = { modelsWithoutPastExams:0,modelsWithLinkedPractice:0,modelsWithAuthoredPractice:0,
    modelsWithoutPractice:0,linkedPastExamUsages:0,linkedPracticeUsages:0,authoredPracticeUsages:0 };
  const covered = new Set();
  let invalidPracticeProvenance = 0;
  let models = 0;
  const result = Object.entries(jobs);
  for (const [sectionId,job] of result) {
    if (!supplied.has(job.bookId)) {
      unknownBookJobs++;
      continue;
    }
    if (!actualSections.has(job.bookId)) actualSections.set(job.bookId,new Set());
    actualSections.get(job.bookId).add(sectionId);
    const modelRows = job.models;
    if (job.state !== 'prepared' || !Array.isArray(modelRows) || modelRows.length < 2 || modelRows.length > 4 ||
        modelRows.some(model => !SAFE_ID.test(model?.id || '')) || new Set(modelRows.map(model=>model.id)).size !== modelRows.length) continue;
    reviewed.push(sectionId);
    const linkedIds = new Set(job.linkedQuestionIds || []);
    const acceptedIds = new Set([...linkedIds].filter(id => approvedBankIds.has(id)));
    invalidPracticeProvenance += linkedIds.size-acceptedIds.size;
    for (const id of acceptedIds) covered.add(id);
    for (const model of modelRows) {
      models++;
      const linked = model.linkedQuestions ?? 0;
      const past = model.verifiedPastExamQuestions ?? 0;
      const authored = model.authoredPracticeCount ?? 0;
      if (![linked,past,authored].every(value => Number.isSafeInteger(value) && value >= 0) ||
          past > linked || linked > acceptedIds.size) {
        invalidPracticeProvenance++;
        continue;
      }
      const practice = linked-past;
      if (!past) modelAudit.modelsWithoutPastExams++;
      if (practice) modelAudit.modelsWithLinkedPractice++;
      if (authored) modelAudit.modelsWithAuthoredPractice++;
      if (!linked && !authored) modelAudit.modelsWithoutPractice++;
      modelAudit.linkedPastExamUsages += past;
      modelAudit.linkedPracticeUsages += practice;
      modelAudit.authoredPracticeUsages += authored;
    }
  }
  const incomplete = [...supplied.keys()].filter(id => {
    if (deferredBooks.includes(id)) return false;
    const declaration = curriculumByBook.get(id);
    const expected = declaration?.sectionIds;
    const known = actualSections.get(id);
    return declaration?.complete !== true || !Array.isArray(expected) || !expected.length ||
      expected.some(section => !SAFE_ID.test(section || '')) || new Set(expected).size !== expected.length ||
      !known || expected.length !== known.size || expected.some(section => !known.has(section));
  });
  const unmet = [];
  if (inventoryProblems.size || duplicatedBooks) unmet.push({
    condition:'verifiedShelfSize',count:inventoryProblems.size+duplicatedBooks
  });
  if (incomplete.length) unmet.push({condition:'completeTextbookCurriculum',count:incomplete.length});
  if (unknownBookJobs) unmet.push({condition:'scopedLessonJobs',count:unknownBookJobs});
  if (samplesOnly) {
    const ready = new Set(reviewed);
    const missingSamples = [...reviewedSamples].filter(id=>!ready.has(id)).length;
    const unexpected = result.filter(([id,job])=>!reviewedSamples.has(id) && job.state!=='pending_content').length;
    if (missingSamples || unexpected || models!==45) unmet.push({
      condition:'reviewedSampleRelease',missingSamples,unexpected,expectedModels:45,actualModels:models
    });
  } else if (reviewed.length !== result.length || !reviewed.length) {
    unmet.push({condition:'reviewedFiveDimensionLessons',count:Math.max(1,result.length-reviewed.length)});
  }
  if (invalidPracticeProvenance) unmet.push({condition:'validPracticeProvenance',count:invalidPracticeProvenance});
  if (modelAudit.modelsWithoutPractice) unmet.push({condition:'reviewedModelPractice',count:modelAudit.modelsWithoutPractice});
  return {
    ready:unmet.length===0,phase,unmet,totalBooks:supplied.size,booksWithoutCompleteEvidence:incomplete,
    pendingPublicationBooks:deferredBooks,sectionsAwaitingReview:result.length-reviewed.length,
    independentlyVerifiedBooks:[...supplied.keys()].filter(id => reviewedTocBookIds.has(id)).length,
    coveredQuestions:covered.size,approvedWrittenQuestions:approvedBankIds.size,
    pendingQuestionMappings:approvedBankIds.size-covered.size,preparedLessons:reviewed.length,knownSections:result.length,models,
    ...modelAudit
  };
}

function inside(root,path) {
  const scope = relative(root,path);
  return Boolean(scope && !scope.startsWith('..') && !isAbsolute(scope));
}

async function publicationCurriculum(root, verified) {
  const curriculum = new Map();
  const chapterBook = new Map(shelf.textbookChapters.map(chapter=>[chapter.chapterId,chapter.bookId]));
  for (const bookId of verified) {
    const sectionIds = shelf.textbookSections.filter(section=>chapterBook.get(section.chapterId)===bookId).map(section=>section.sectionId);
    if (sectionIds.length) curriculum.set(bookId,{complete:true,sectionIds});
  }
  const flag = process.argv.indexOf('--curriculum');
  if (flag === -1) return curriculum;
  const argument = process.argv[flag+1];
  check(argument && !argument.startsWith('--'),'--curriculum requires a reviewed section inventory JSON');
  const path = await realpath(resolve(root,argument));
  check(inside(root,path),'The curriculum inventory must be inside the release workspace');
  const declared = JSON.parse(await readFile(path,'utf8')).books;
  const bookIds = new Set(shelf.textbookBooks.map(book => book.bookId));
  check(Array.isArray(declared) && declared.every(book => bookIds.has(book?.bookId)) &&
    new Set(declared.map(book => book.bookId)).size === declared.length,'Invalid or duplicate book in curriculum inventory');
  for (const {bookId,complete,sectionIds} of declared) curriculum.set(bookId,{complete,sectionIds});
  return curriculum;
}

async function main() {
  const root = await realpath('.');
  const runtime = await realpath(resolve('.wrangler'));
  check(inside(root,runtime),'Preview runtime directory must be in the release workspace');
  const receipt = JSON.parse(await readFile(join(runtime,'optics-preview-local.json'),'utf8'));
  const proof = JSON.parse(await readFile(join(receipt.baseBackup,'restore-verification.json'),'utf8'));
  check(proof.sqlite==='ok' && proof.foreign_key_errors===0 && proof.counts.question_bank===14969
    && proof.counts.knowledge_base===2020,'Verified unchanged backup required');
  const dbPath = await realpath(receipt.local);
  check(inside(runtime,dbPath),'The local reviewed snapshot must be inside the release runtime');
  const db = new DatabaseSync(dbPath,{readOnly:true});
  try {
    const copyDigest = (table,columns) => {
      const hash = createHash('sha256');
      for (const row of db.prepare('SELECT '+columns.join(',')+' FROM '+table+' ORDER BY 1').all()) {
        hash.update(JSON.stringify(columns.map(column=>row[column]))+'\n');
      }
      return hash.digest('hex');
    };
    check(copyDigest('question_bank',['q_id','manual_node_id','stage','subject_key'])===proof.identity_relation_sha256.question_bank &&
      copyDigest('knowledge_base',['kb_id','node_id','subject_key'])===proof.identity_relation_sha256.knowledge_base,
    'Identifiers and original links differ from the restored backup');

    const phase = process.argv.includes('--require-complete') ? 'complete' : 'samples';
    const actualBooks = db.prepare('SELECT book_id AS bookId,stage,subject_key AS subjectKey FROM knowledge_textbook_books ORDER BY 1').all();
    const actualChapters = db.prepare('SELECT chapter_id,book_id,title,sort_order FROM knowledge_textbook_chapters ORDER BY chapter_id').all();
    const expectedChapters = shelf.textbookChapters.map(({chapterId,bookId,title,sortOrder})=>[chapterId,bookId,title,sortOrder])
      .sort((a,b)=>a[0]<b[0] ? -1 : a[0]>b[0] ? 1 : 0);
    check(sha(JSON.stringify(actualChapters.map(row=>Object.values(row))))===sha(JSON.stringify(expectedChapters)),
      'Textbook chapters differ from the reviewed shelf');
    const rows = db.prepare('SELECT s.section_id,s.title AS section_title,b.book_id,b.subject_key,b.stage,' +
      'g.textbook_ref,g.source_url,g.lesson_json,g.reviewed_by,g.reviewed_at ' +
      'FROM knowledge_textbook_sections s JOIN knowledge_textbook_chapters c USING(chapter_id) ' +
      'JOIN knowledge_textbook_books b USING(book_id) LEFT JOIN knowledge_textbook_lesson_guides g ' +
      "ON g.section_id=s.section_id AND g.review_status='approved' ORDER BY b.stage,b.subject_key,b.sort_order,c.sort_order,s.sort_order").all();
    const links = db.prepare('SELECT m.section_id,m.model_id,m.q_id FROM knowledge_lesson_model_links m ' +
      'JOIN question_bank q USING(q_id) JOIN knowledge_lesson_node_links n ON n.section_id=m.section_id AND n.node_id=q.manual_node_id ' +
      'GROUP BY 1,2,3 ORDER BY 1,2,3').all();
    const bookBySection = new Map(rows.map(row=>[row.section_id,row]));
    const groups = new Map();
    for (const link of links) {
      const group = groups.get(link.section_id) || [];
      group.push(link); groups.set(link.section_id,group);
    }
    const questions = db.prepare('SELECT q.q_id,q.stage,q.subject_key,(' + QBANK_REAL_SQL + ') AS real_exam ' +
      "FROM question_bank q WHERE q.review_status IN ('approved','verified') AND " + QBANK_USABLE_SQL +
      ' AND ' + ENGLISH_WRITTEN_QUESTION_SQL).all().filter(row=>FORMAL_SCOPE[row.stage]?.includes(row.subject_key));
    const approved = new Map(questions.map(row=>[row.q_id,row]));
    const jobs = rows.map(row=>({
      id:row.section_id,inputSha:sha(JSON.stringify(['authored-practice-v1',row,...(groups.get(row.section_id) || []).map(link=>[link,approved.get(link.q_id)||null])])),
      row
    }));
    const verified = new Set(shelf.textbookVerifiedCompleteBookIds || []);
    const checkpoint = await prepareTextbookJobs(jobs,{
      metadata:{ backup:receipt.baseBackup,scope:'初中5科+高中9科',localOnly:true },
      async prepare(job) {
        const row = bookBySection.get(job.id);
        if (!row.lesson_json) return {state:'pending_content',bookId:row.book_id,sectionTitle:row.section_title};
        const guide = normalizeKnowledgeLesson(JSON.parse(row.lesson_json),{
          subjectKey:row.subject_key,textbookRef:row.textbook_ref,sourceUrl:row.source_url
        });
        if (!guide.models?.length) return {state:'pending_models',bookId:row.book_id,sectionTitle:row.section_title};
        const allowed = (groups.get(job.id) || []).filter(link=>{
          const q = approved.get(link.q_id);
          return q?.stage===row.stage && q.subject_key===row.subject_key && guide.models.some(model=>model.id===link.model_id);
        });
        return {state:'prepared',bookId:row.book_id,sectionTitle:row.section_title,
          models:guide.models.map(model=>{
            const matches = allowed.filter(link=>link.model_id===model.id);
            return {id:model.id,title:model.title,linkedQuestions:matches.length,
              verifiedPastExamQuestions:matches.filter(link=>approved.get(link.q_id).real_exam).length,
              authoredPracticeCount:model.authoredPractice?.length || 0};
          }),linkedQuestionIds:[...new Set(allowed.map(link=>link.q_id))]};
      }
    });
    checkpoint.publication = publicationGate({
      books:actualBooks,curriculumByBook:await publicationCurriculum(root,verified),
      reviewedTocBookIds:verified,jobs:checkpoint.jobs,approvedBankIds:new Set(approved.keys()),phase
    });
    checkpoint.stage = checkpoint.publication.ready ? 'ready_for_publication_review' : 'publication_blocked';
    await replaceJson(CHECKPOINT_PATH,checkpoint);
    console.log(JSON.stringify({checkpoint:CHECKPOINT_PATH,stage:checkpoint.stage,...checkpoint.publication,
      booksWithoutCompleteEvidence:checkpoint.publication.booksWithoutCompleteEvidence.length},null,2));
    if (process.argv.some(arg=>arg==='--require-ready' || arg==='--require-complete') && !checkpoint.publication.ready) process.exitCode = 2;
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error=>{ console.error(error.message); process.exitCode=1; });
}

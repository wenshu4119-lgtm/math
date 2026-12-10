import assert from 'node:assert/strict';
import { mkdir,mkdtemp,readFile,rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import test from 'node:test';
import { prepareTextbookJobs,publicationGate } from '../scripts/kb-73books-jiaocaibang.mjs';
import { textbookBooks,textbookChapters,textbookSections,textbookVerifiedCompleteBookIds } from '../scripts/knowledge-hub/textbook-bookshelf.mjs';
import { pendingSpring2027BookIds } from '../knowledge-textbook-status.mjs';

const key = (id,character) => ({id,inputSha:character.repeat(64)});

test('并发准备应用真实重试规则，断点只复用同一版已完成材料',async t=>{
  const runtime = fileURLToPath(new URL('../.wrangler/',import.meta.url));
  await mkdir(runtime,{recursive:true});
  const work = await mkdtemp(join(runtime,'kb-sections-'));
  t.after(() => rm(work,{recursive:true,force:true}));
  const checkpointPath = join(work,'checkpoint.json');
  let active = 0, maximum = 0;
  const touched = new Map();
  const waits = [];
  const prepare = async job => {
    const times = (touched.get(job.id)||0)+1;
    touched.set(job.id,times);
    if (job.id==='sec_a' && times===1) throw Object.assign(new Error('limited'),{status:429});
    active++;
    maximum=Math.max(maximum,active);
    await new Promise(resolve=>setImmediate(resolve));
    active--;
    return {state:job.id==='sec_c'?'pending_content':'prepared',models:[]};
  };
  const jobs = [key('sec_a','a'),key('sec_b','b'),key('sec_c','c')];
  const first = await prepareTextbookJobs(jobs,{prepare,checkpointPath,concurrency:2,wait:async ms=>waits.push(ms)});
  assert.deepEqual(waits,[250]);
  assert.equal(maximum,2);
  assert.equal(first.preparedCount,2);
  assert.deepEqual(JSON.parse(await readFile(checkpointPath,'utf8')),first);
  const replay = await prepareTextbookJobs([jobs[0],key('sec_b','e'),jobs[2]],{prepare,checkpointPath,concurrency:2});
  assert.equal(replay.preparedCount,2);
  assert.equal(touched.get('sec_a'),2);
  assert.equal(touched.get('sec_b'),2);
  assert.equal(touched.get('sec_c'),2);
});

function completeInventory() {
  const books = textbookBooks;
  const curriculumByBook = new Map(books.map((book,index) => [book.bookId,{complete:true,sectionIds:['sec_'+index]}]));
  const jobs = Object.fromEntries(books.map((book,index) => ['sec_'+index,{
    state:'prepared',bookId:book.bookId,models:[
      {id:'mod_a',linkedQuestions:0,verifiedPastExamQuestions:0,authoredPracticeCount:1},
      {id:'mod_b',linkedQuestions:0,verifiedPastExamQuestions:0,authoredPracticeCount:1}
    ],linkedQuestionIds:[]
  }]));
  jobs.sec_0.models[0] = {id:'mod_a',linkedQuestions:1,verifiedPastExamQuestions:0};
  jobs.sec_0.linkedQuestionIds = ['linked_simulation'];
  return {books,curriculumByBook,jobs,approvedBankIds:new Set(['linked_simulation','mapping_needed']),
    reviewedTocBookIds:new Set(books.slice(0,4).map(book=>book.bookId))};
}

test('完整 73 册有审核原创或模拟练习即可通过，无确认真题及待反链题只作统计',()=>{
  const result = publicationGate(completeInventory());
  assert.equal(result.ready,true);
  assert.deepEqual(result.unmet,[]);
  assert.equal(result.independentlyVerifiedBooks,4);
  assert.equal(result.totalBooks,73);
  assert.equal(result.preparedLessons,73);
  assert.equal(result.coveredQuestions,1);
  assert.equal(result.pendingQuestionMappings,1);
  assert.equal(result.models,146);
  assert.equal(result.modelsWithoutPastExams,146);
  assert.equal(result.modelsWithLinkedPractice,1);
  assert.equal(result.modelsWithAuthoredPractice,145);
  assert.equal(result.linkedPastExamUsages,0);
  assert.equal(result.linkedPracticeUsages,1);
  assert.equal(result.authoredPracticeUsages,145);
});

test('预检仍要求 73 册实际目录同完整申报逐节一致，且课节全部审核',()=>{
  const inputs = completeInventory();
  const [first,second] = inputs.books;
  inputs.curriculumByBook.set(first.bookId,{complete:true,sectionIds:['sec_0','still_missing']});
  inputs.curriculumByBook.delete(second.bookId);
  inputs.jobs.sec_1.state = 'pending_content';
  const result = publicationGate(inputs);
  assert.equal(result.ready,false);
  assert.deepEqual(result.booksWithoutCompleteEvidence,[first.bookId,second.bookId]);
  assert.deepEqual(result.unmet,[
    {condition:'completeTextbookCurriculum',count:2},
    {condition:'reviewedFiveDimensionLessons',count:1}
  ]);
  assert.equal(result.pendingQuestionMappings,1);
});

test('模型缺真实可用练习或题源统计不实会拦截，目录缺卷也会拦截',()=>{
  const base = completeInventory();
  base.jobs.sec_0.models[0] = {id:'mod_a',linkedQuestions:0,verifiedPastExamQuestions:0,authoredPracticeCount:0};
  base.jobs.sec_0.models[1] = {id:'mod_b',linkedQuestions:1,verifiedPastExamQuestions:2};
  const bad = publicationGate(base);
  assert.equal(bad.ready,false);
  assert.deepEqual(bad.unmet,[
    {condition:'validPracticeProvenance',count:1},
    {condition:'reviewedModelPractice',count:1}
  ]);
  const missing = completeInventory();
  missing.books = missing.books.slice(1);
  assert.ok(publicationGate(missing).unmet.some(item=>item.condition==='verifiedShelfSize'));
});

test('阶段发布只豁免三册待版目录及普通待编审节，仍要求完整的已验收样板',()=>{
  const bookByChapter = new Map(textbookChapters.map(chapter=>[chapter.chapterId,chapter.bookId]));
  const sampleChapters = new Set([
    'kbchapter_junior_chem_rj24_9a_5','kbchapter_junior_math_rj24_7a_1','kbchapter_junior_phys_rj24_8a_4',
    'kbchapter_senior_en_rj19_required1_1','kbchapter_senior_hist_tong19_required_b_5','kbchapter_senior_math_rja19_required1_2'
  ]);
  const verified = new Set(textbookVerifiedCompleteBookIds);
  const curriculumByBook = new Map([...verified].map(id=>[id,{complete:true,sectionIds:[]}]));
  let samples = 0;
  const jobs = Object.fromEntries(textbookSections.map(section=>{
    const bookId = bookByChapter.get(section.chapterId);
    curriculumByBook.get(bookId)?.sectionIds.push(section.sectionId);
    const prepared = sampleChapters.has(section.chapterId);
    const models = prepared ? Array.from({length:++samples<=7 ? 3 : 2},(_,i)=>({id:'model_'+i,authoredPracticeCount:1})) : [];
    return [section.sectionId,{state:prepared ? 'prepared' : 'pending_content',bookId,models}];
  }));
  const input = {books:textbookBooks,curriculumByBook,reviewedTocBookIds:verified,jobs,
    approvedBankIds:new Set(),phase:'samples'};
  const ready = publicationGate(input);
  assert.equal(ready.ready,true);
  assert.deepEqual(ready.pendingPublicationBooks,pendingSpring2027BookIds);
  assert.equal(ready.independentlyVerifiedBooks,70);
  assert.equal(ready.sectionsAwaitingReview,1367);
  assert.equal(ready.preparedLessons,19);
  assert.equal(ready.models,45);

  jobs.kbsection_junior_phys_rj24_8a_4_1.state = 'pending_content';
  const failed = publicationGate(input);
  assert.equal(failed.ready,false);
  assert.equal(failed.unmet.find(issue=>issue.condition==='reviewedSampleRelease').missingSamples,1);

  const otherBook = [...verified][0];
  curriculumByBook.delete(otherBook);
  assert.ok(publicationGate(input).booksWithoutCompleteEvidence.includes(otherBook));
});

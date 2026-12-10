import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { generateLessonDrafts, makeLessonJobs, modelProvider, readModelVars } from '../scripts/knowledge-hub/generate-73book-lessons.mjs';
import { chemistryMassLesson } from '../scripts/knowledge-hub/junior-chemistry-mass.mjs';

const subjectKey = 'chem';
const bookId = 'chem_book';
const chapterId = 'chem_chapter';
const sourceUrl = chemistryMassLesson.sourceUrl;
const books = [{bookId,stage:'junior',subjectKey,title:'九年级上册',edition:'人教版义务教育化学（2024年修订版）'}];
const chapters = [{chapterId,bookId,title:'第五单元 化学反应的定量关系'}];
const sections = Array.from({length:23},(_,index)=>({sectionId:'section_'+index,chapterId,title:chemistryMassLesson.title,sourceUrl}));
const provider = modelProvider({},8814);
const jobs = makeLessonJobs({books,chapters,sections,confirmedBookIds:[bookId]});
const response = (lessonGuide = chemistryMassLesson.lessonGuide) => Response.json({choices:[{message:{content:JSON.stringify(lessonGuide)}}]});
const readJson = async path => JSON.parse(await readFile(path,'utf8'));

test('only explicitly verified books and configured model provider contribute batch inputs', () => {
  assert.deepEqual(makeLessonJobs({books,chapters,sections,confirmedBookIds:[]}),[]);
  assert.deepEqual(readModelVars('ADMIN_PASSWORD=placeholder\nLLM_MODEL="example"\n# ANTHROPIC_API_KEY=ignored'),{LLM_MODEL:'example'});
  assert.equal(modelProvider({}),null);
  assert.throws(()=>modelProvider({LLM_API_KEY:'sample'}),/requires LLM_BASE_URL/u);
  assert.throws(()=>modelProvider({LLM_API_KEY:'sample',LLM_BASE_URL:'http://example.invalid',LLM_MODEL:'sample'}),/HTTPS/u);
  assert.throws(()=>modelProvider({},99999),/loopback port/u);
  assert.deepEqual(jobs.map(job=>job.expected.sourceUrl),sections.map(section=>section.sourceUrl));
});

test('generation bounds concurrency, retries rate limits, and resumes validated drafts without altering the gate', async context => {
  const temp = await mkdtemp(join(tmpdir(),'kb-generation-'));
  context.after(()=>rm(temp,{recursive:true,force:true}));
  const checkpointPath = join(temp,'checkpoint.json');
  const draftDir = join(temp,'drafts');
  await writeFile(checkpointPath,JSON.stringify({publication:{ready:false}}));
  const retries = [];
  let hits = 0;
  let active = 0;
  let peak = 0;
  const result = await generateLessonDrafts(jobs,{
    provider,checkpointPath,draftDir,
    wait:ms=>{retries.push(ms);},
    fetcher:async (url, options) => {
      assert.equal(url,provider.endpoint);
      assert.equal(options.headers.Authorization,undefined);
      assert.equal(JSON.parse(options.body).response_format.type,'json_schema');
      if (++hits===1) return new Response(null,{status:429});
      peak = Math.max(peak,++active);
      await delay(3);
      active--;
      return response();
    }
  });
  assert.equal(result.preparedCount,23);
  assert.ok(peak>1 && peak<=8);
  assert.deepEqual(retries,[250]);
  const checkpoint = await readJson(checkpointPath);
  assert.deepEqual(checkpoint.publication,{ready:false});
  assert.equal(checkpoint.generation.preparedCount,23);
  assert.equal((await readJson(join(draftDir,'section_0.json'))).reviewStatus,'draft');
  assert.equal((await readdir(draftDir)).length,23);

  const resumed = await generateLessonDrafts(jobs,{
    provider:null,checkpointPath,draftDir,
    fetcher:()=>{throw new Error('Unexpected model request');}
  });
  assert.equal(resumed.preparedCount,23);
});

test('nonconforming output is retried and never marked as prepared', async context => {
  const temp = await mkdtemp(join(tmpdir(),'kb-generation-invalid-'));
  context.after(()=>rm(temp,{recursive:true,force:true}));
  const retries = [];
  const result = await generateLessonDrafts(jobs.slice(0,1),{
    provider,checkpointPath:join(temp,'checkpoint.json'),draftDir:join(temp,'drafts'),
    wait:ms=>{retries.push(ms);},
    fetcher:async ()=>response({overview:'Missing four of the five modules'})
  });
  assert.equal(result.jobs.section_0.state,'failed');
  assert.deepEqual(retries,[250,500,1000,2000]);
  assert.deepEqual(await readdir(join(temp,'drafts')),[]);
});

test('nested provider model lists are consolidated without bypassing lesson validation', async context => {
  const temp = await mkdtemp(join(tmpdir(),'kb-generation-nested-'));
  context.after(()=>rm(temp,{recursive:true,force:true}));
  const guide = chemistryMassLesson.lessonGuide;
  const grouped = {
    overview:guide.overview,
    topics:[{...guide.topics[0],models:guide.models}]
  };
  const result = await generateLessonDrafts(jobs.slice(0,1),{
    provider,checkpointPath:join(temp,'checkpoint.json'),draftDir:join(temp,'drafts'),
    fetcher:async ()=>response(grouped)
  });
  assert.equal(result.preparedCount,1);
  const draft = await readJson(join(temp,'drafts','section_0.json'));
  assert.equal(draft.proposal.lessonGuide.models.length,3);
  assert.equal(draft.proposal.lessonGuide.topics[0].models,undefined);
});

test('the generation checkpoint lands when the first twenty jobs finish', async context => {
  const temp = await mkdtemp(join(tmpdir(),'kb-generation-interval-'));
  context.after(()=>rm(temp,{recursive:true,force:true}));
  const checkpointPath=join(temp,'checkpoint.json');
  let hit=0;
  const result=await generateLessonDrafts(jobs,{
    provider,checkpointPath,draftDir:join(temp,'drafts'),concurrency:1,
    fetcher:async ()=>{
      if (++hit===21) {
        const checkpoint=await readJson(checkpointPath);
        assert.equal(checkpoint.generation.stage,'preparing');
        assert.equal(checkpoint.generation.preparedCount,20);
      }
      return response();
    }
  });
  assert.equal(result.preparedCount,23);
});

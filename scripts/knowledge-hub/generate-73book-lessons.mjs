import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, rename, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { CHECKPOINT_PATH, prepareTextbookJobs } from '../kb-73books-jiaocaibang.mjs';
import { textbookBooks, textbookChapters, textbookSections, textbookVerifiedCompleteBookIds } from './textbook-bookshelf.mjs';
import { validateGeneratedLesson } from './validate-generated-lesson.mjs';
import { findModelPracticeCandidates } from './match-model-practice.mjs';

const prompt = [
  '编写中国初高中同步教材原创五维讲义，严格限定指定节的教学范围。只返回一个 JSON 对象，不用 Markdown 代码框。',
  '只输出 lessonGuide 内容。教材定位由程序填入。无页码，不引用教辅或试卷文字，不伪造真题或题目 ID。例题及模型练习是原创同步模拟。英语仅书面任务。',
  '根结构只含 overview、topics、models 三个键。模型只在根级 models，topics 的直接字段只有 id、title、svgDiagram、studyGuide。写1–2个主题，覆盖本节核心内容。SVG 为完整单根、自包含、带 viewBox 和可见中文 text 以及线或形状的图，禁用外链、脚本、服务端引用。主题图和模型图表达不同知识关系。',
  'studyGuide={foundation:{principle,keywords:[字符串],rules:[{title,body}]},methods:{explanation,diagramAlt,formula,conditions,mnemonic,answerTemplate,applicationSteps:[{title,body}]},example,pitfalls:[{trap,correct}],pitfallAnalysis:[{title,body}],pitfallMnemonic}。',
  '定义精练。每个 keywords 条目必须按字面出现在同一 topic 的 principle 中。列3–4条不同规则，给出公式推导、单位和应用条件。无公式的课允许省略 formula。写三步方法或逐步答题模板，并给一句口诀。写2–4组有具体差别的正误及错因。',
  'example={origin:"authored",stem,steps:[{title,body,comment}],answer,scoring}。写完整可独立作答的题干、至少三个推理或算式步骤、逐步对应的阅卷得分提示和最后答案。',
  '每节2–4个模型，至少各给1题独立练习。模型={id,title,triggers:[字符串],conclusion,method:[{title,body}],svgDiagram,diagramAlt,authoredPractice:[{id,title,origin:"authored",stem,answer,steps:[{title,body,comment}],scoring}]}。模型有可识别线索、可操作方法、适用边界与结论，练习至少两步且与典例不同。',
  '主题、模型及练习使用不同的纯 ASCII 稳定标识。输出前复算每个例题及练习，用本节的判据、公式或史料支持结论。模型以可区分的题型、已知量和任务为名称，每个模型给出可检查的结论或适用边界。不要把概念名称、通用解题流程或标题改写当成定义。'
].join('\n');

const string = {type:'string'};
const list = (items,minItems,maxItems) => ({type:'array',items,minItems,maxItems});
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const authored = {type:'string',enum:['authored']};
const explained = object({title:string,body:string});
const solutionStep = object({title:string,body:string,comment:string});
const worked = {origin:authored,stem:string,steps:list(solutionStep,3,6),answer:string,scoring:string};
const lessonSchema = object({
  overview:string,
  topics:list(object({id:string,title:string,svgDiagram:string,studyGuide:object({
    foundation:object({principle:string,keywords:list(string,2,8),rules:list(explained,3,5)}),
    methods:object({explanation:string,diagramAlt:string,formula:string,conditions:string,mnemonic:string,answerTemplate:string,
      applicationSteps:list(explained,3,3)}),
    example:object(worked),pitfalls:list(object({trap:string,correct:string}),2,4),
    pitfallAnalysis:list(explained,2,4),pitfallMnemonic:string
  })}),1,2),
  models:list(object({
    id:string,title:string,triggers:list(string,2,5),conclusion:string,method:list(explained,2,4),svgDiagram:string,diagramAlt:string,
    authoredPractice:list(object({id:string,title:string,...worked}),1,1)
  }),2,4)
});
const hash = value => createHash('sha256').update(value).digest('hex');
const allowedVars = new Set(['LLM_API_KEY','LLM_BASE_URL','LLM_MODEL','OPENAI_API_KEY','DEEPSEEK_API_KEY']);

export function readModelVars(source) {
  const vars = {};
  for (const line of source.split(/\r?\n/u)) {
    const match = /^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/u.exec(line);
    if (!match || !allowedVars.has(match[1])) continue;
    const value = match[2];
    const quoted = /^(['"])(.*)\1$/u.exec(value);
    vars[match[1]] = quoted?.[2] ?? value.replace(/\s+#.*$/u,'');
  }
  return vars;
}

export function modelProvider(vars, workersAiPort) {
  if (workersAiPort !== undefined) {
    if (!Number.isInteger(workersAiPort) || workersAiPort < 1024 || workersAiPort > 65535) {
      throw new TypeError('Workers AI loopback port must be an integer from 1024 to 65535');
    }
    const model = vars.LLM_MODEL || '@cf/openai/gpt-oss-120b';
    return {endpoint:'http://127.0.0.1:'+workersAiPort+'/v1/chat/completions',model,
      schemaMode:model.startsWith('@cf/openai/') ? 'openai' : model.startsWith('@cf/meta/') ? 'workers' : 'compatible'};
  }
  if (!vars.LLM_API_KEY && !vars.OPENAI_API_KEY && !vars.DEEPSEEK_API_KEY) return null;
  if (vars.LLM_API_KEY && (!vars.LLM_BASE_URL || !vars.LLM_MODEL)) {
    throw new TypeError('LLM_API_KEY requires LLM_BASE_URL and LLM_MODEL');
  }
  const openai = Boolean(vars.OPENAI_API_KEY);
  const key = vars.LLM_API_KEY || vars.OPENAI_API_KEY || vars.DEEPSEEK_API_KEY;
  const base = new URL((vars.LLM_API_KEY ? vars.LLM_BASE_URL : openai ? 'https://api.openai.com/v1' : 'https://api.deepseek.com/v1').replace(/\/+$/u,''));
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new TypeError('LLM_BASE_URL must use HTTPS without credentials, queries or fragments');
  }
  const endpoint = base.href.replace(/\/+$/u,'')+'/chat/completions';
  return {endpoint, model:vars.LLM_MODEL || (openai ? 'gpt-4.1-mini' : 'deepseek-chat'),key,
    schemaMode:base.hostname==='api.openai.com' ? 'openai' : 'compatible'};
}

export function makeLessonJobs({books,chapters,sections,confirmedBookIds}) {
  const reviewed = new Set(confirmedBookIds);
  const bookById = new Map(books.map(book => [book.bookId,book]));
  const chapterById = new Map(chapters.map(chapter => [chapter.chapterId,chapter]));
  return sections.flatMap(section => {
    const chapter = chapterById.get(section.chapterId);
    const book = bookById.get(chapter?.bookId);
    if (!book || !reviewed.has(book.bookId)) return [];
    const {bookId,stage,subjectKey,edition,title:bookTitle} = book;
    const locator = {edition,bookTitle,chapterTitle:chapter.title,sectionTitle:section.title,sourceUrl:section.sourceUrl};
    const expected = {sectionId:section.sectionId,stage,subjectKey,...locator};
    const inputSha = hash(JSON.stringify([prompt,lessonSchema,expected]));
    return [{id:section.sectionId,bookId,locator,expected,inputSha}];
  });
}

// Some compatible providers place the application models inside the topic they describe.
function collectApplicationModels(lesson) {
  if (!lesson || !Array.isArray(lesson.topics) || (lesson.models!==undefined && !Array.isArray(lesson.models))) return lesson;
  const nestedModels = lesson.topics.flatMap(topic=>Array.isArray(topic?.models) ? topic.models : []);
  if (!nestedModels.length) return lesson;
  const models = [...(lesson.models || [])];
  for (const item of nestedModels) {
    if (!item || typeof item.id!=='string') return lesson;
    const existing = models.find(model=>model?.id===item.id);
    if (!existing) models.push(item);
    else if (JSON.stringify(existing)!==JSON.stringify(item)) return lesson;
  }
  return {
    ...lesson,models,
    topics:lesson.topics.map(topic=>{
      if (!Array.isArray(topic?.models)) return topic;
      const {models:_,...content} = topic;
      return content;
    })
  };
}

export async function requestLesson(job, provider, { fetcher = fetch, feedback } = {}) {
  const responseFormat = provider.schemaMode==='workers' ? {type:'json_schema',json_schema:lessonSchema} :
    provider.schemaMode==='openai' ? {type:'json_schema',json_schema:{name:'knowledge_lesson',schema:lessonSchema}} :
      {type:'json_object'};
  const body = {
    model:provider.model,response_format:responseFormat,
    messages:[
      {role:'system',content:feedback ? prompt+'\n上一次返回的结构校验提示：'+feedback+'。请修正后重写完整 JSON。' : prompt},
      {role:'user',content:JSON.stringify({sectionId:job.id,locator:job.locator,stage:job.expected.stage,subject:job.expected.subjectKey})}
    ]
  };
  let response;
  try {
    response = await fetcher(provider.endpoint,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(120_000),
      headers:{'Content-Type':'application/json',...(provider.key ? {Authorization:'Bearer '+provider.key} : {})},
      body:JSON.stringify(body)
    });
  } catch {
    throw Object.assign(new Error('Model request failed or timed out'),{retryable:true});
  }
  if (!response.ok) throw Object.assign(new Error('Model inference HTTP '+response.status),{status:response.status});
  const bodyText = await response.text();
  if (bodyText.length > 250_000) throw new TypeError('Model response exceeds the lesson size limit');
  try {
    const content = JSON.parse(bodyText).choices?.[0]?.message?.content;
    const json = typeof content==='string' ? content.trim().replace(/^```(?:json)?\s*([\s\S]+?)\s*```$/iu,'$1') : content;
    const lesson = typeof json==='string' ? JSON.parse(json) : json;
    return {sectionId:job.id,locator:job.locator,lessonGuide:collectApplicationModels(lesson)};
  } catch {
    throw Object.assign(new Error('Model response did not contain a complete lesson JSON'),{retryable:true});
  }
}

async function readOptional(path) {
  try { return await readFile(path,'utf8'); }
  catch (error) {
    if (error.code==='ENOENT') return '';
    throw error;
  }
}

function assertLessonSubstance({lessonGuide}) {
  const countHan = text => (text.match(/\p{Script=Han}/gu) || []).length;
  if (countHan(lessonGuide.overview)<18) throw new TypeError('Lesson overview is too short');
  for (const topic of lessonGuide.topics) {
    const {foundation,example,pitfallAnalysis} = topic.studyGuide;
    const steps = example.steps;
    if (countHan(foundation.principle)<18 || foundation.rules.length<3 || steps.length<3 ||
        steps.some(step=>countHan(step.comment || '')<6) || pitfallAnalysis.length<2) {
      throw new TypeError('Lesson topic lacks explicit rules or worked reasoning');
    }
  }
  if (lessonGuide.models.some(model=>countHan(model.conclusion)<12 || model.method.length<2 ||
      !model.authoredPractice?.length)) {
    throw new TypeError('Model lacks a substantive conclusion or an original exercise');
  }
}

export async function generateLessonDrafts(jobs,{
  provider,concurrency=8,checkpointPath=CHECKPOINT_PATH,draftDir='.wrangler/kb-lesson-drafts',
  fetcher,wait,metadata={},findCandidates,onProcessed = () => {}
}) {
  await mkdir(draftDir,{recursive:true});
  const pathFor = job => join(draftDir,job.id+'.json');
  const validationFeedback = new Map();
  const reusableDraft = async job => {
    const text = await readOptional(pathFor(job));
    if (!text) return null;
    try {
      const record = JSON.parse(text);
      if (record.inputSha!==job.inputSha || record.reviewStatus!=='draft' ||
          (provider && record.model!==provider.model) || (findCandidates && !Array.isArray(record.modelCandidates))) return null;
      assertLessonSubstance(validateGeneratedLesson(record.proposal,job.expected));
      return hash(text);
    } catch {
      return null;
    }
  };
  return prepareTextbookJobs(jobs,{
    checkpointPath,checkpointScope:'generation',checkpointEvery:20,concurrency,wait,metadata,
    async canResume(job,past) {
      return (await reusableDraft(job)) === past.outputSha;
    },
    async prepare(job) {
      const entry = {bookId:job.bookId,sectionTitle:job.expected.sectionTitle};
      const cached = await reusableDraft(job);
      if (cached) return {...entry,state:'prepared',outputSha:cached};
      if (!provider) return {...entry,state:'pending_provider'};
      const proposal = await requestLesson(job,provider,{fetcher,feedback:validationFeedback.get(job.id)});
      try {
        assertLessonSubstance(validateGeneratedLesson(proposal,job.expected));
      } catch (error) {
        const explanation = String(error?.message || '').split(/\r?\n/u,1)[0];
        const safeReason = /^[a-zA-Z0-9_./\[\] ():’–-]{1,230}$/u.test(explanation) ? explanation : '';
        if (safeReason) validationFeedback.set(job.id,safeReason);
        throw Object.assign(new Error('Model output failed lesson validation'+(safeReason ? ' ('+safeReason+')' : '')),{retryable:true});
      }
      validationFeedback.delete(job.id);
      const modelCandidates = findCandidates && await findCandidates(job,proposal.lessonGuide.models);
      const draft = JSON.stringify({inputSha:job.inputSha,reviewStatus:'draft',model:provider.model,proposal,modelCandidates},null,2)+'\n';
      const target = pathFor(job);
      const pending = target+'.'+randomUUID()+'.tmp';
      await writeFile(pending,draft,{encoding:'utf8',flag:'wx'});
      await rename(pending,target);
      onProcessed(job.id);
      return {...entry,state:'prepared',outputSha:hash(draft)};
    }
  });
}

async function openArtifactBank() {
  const runtime = await realpath(resolve('.wrangler'));
  const receipt = JSON.parse(await readFile(join(runtime,'optics-preview-local.json'),'utf8'));
  const snapshot = await realpath(receipt.local);
  const location = relative(runtime,snapshot);
  if (!location || location.startsWith('..') || isAbsolute(location)) throw new TypeError('Invalid local education snapshot');
  const sqlite = new DatabaseSync(snapshot,{readOnly:true});
  return {
    close:()=>sqlite.close(),
    prepare(query) {
      const statement = sqlite.prepare(query);
      return {bind:(...bindings)=>({all:()=>({results:statement.all(...bindings)})})};
    }
  };
}

async function main() {
  if (process.argv.slice(2).some(arg=>!/^--(?:workers-ai-port|limit)=\d+$/u.test(arg))) {
    throw new TypeError('Supported options: --workers-ai-port=<loopback port> and --limit=<jobs>');
  }
  const workersAi = process.argv.find(arg=>arg.startsWith('--workers-ai-port='));
  const limit = process.argv.find(arg=>arg.startsWith('--limit='));
  const vars = {...readModelVars(await readOptional('.dev.vars'))};
  for (const name of allowedVars) if (process.env[name]) vars[name] = process.env[name];
  const provider = modelProvider(vars,workersAi ? Number(workersAi.split('=')[1]) : undefined);
  const reviewedInventory = makeLessonJobs({books:textbookBooks,chapters:textbookChapters,sections:textbookSections,
    confirmedBookIds:textbookVerifiedCompleteBookIds});
  const checkpoint = JSON.parse((await readOptional(CHECKPOINT_PATH)) || '{}');
  const pendingJobs = reviewedInventory.filter(job => {
    const prior = checkpoint.jobs?.[job.id];
    return prior?.state!=='prepared' || prior.bookId!==job.bookId || prior.sectionTitle!==job.expected.sectionTitle;
  });
  const jobs = limit ? pendingJobs.slice(0,Number(limit.split('=')[1])) : pendingJobs;
  const bank = provider && jobs.length ? await openArtifactBank() : null;
  let state;
  try {
    state = await generateLessonDrafts(jobs,{
      provider,metadata:{knownSections:textbookSections.length,eligibleSections:reviewedInventory.length,
        sectionsAwaitingToc:textbookSections.length-reviewedInventory.length,
        booksWithoutToc:textbookBooks.length-textbookVerifiedCompleteBookIds.length,provider:provider?.model || null},
      findCandidates:bank ? async (job,models) => {
        const candidates = [];
        for (const model of models) {
          const {stage,subjectKey} = job.expected;
          const matches = await findModelPracticeCandidates(bank,model,{stage,subjectKey,limit:4});
          candidates.push({modelId:model.id,matches});
        }
        return candidates;
      } : undefined,
      onProcessed:id => console.log('Validated draft '+id)
    });
  } finally {
    bank?.close();
  }
  const statusCounts = {};
  const failureReasons = {};
  for (const job of Object.values(state.jobs)) {
    statusCounts[job.state] = (statusCounts[job.state] || 0) + 1;
    if (job.error) failureReasons[job.error] = (failureReasons[job.error] || 0) + 1;
  }
  console.log(JSON.stringify({checkpoint:CHECKPOINT_PATH,knownSections:state.knownSections,
    eligibleSections:state.eligibleSections,sectionsAwaitingToc:state.sectionsAwaitingToc,
    booksWithoutToc:state.booksWithoutToc,statusCounts,failureReasons},null,2));
  if ((!jobs.length && !reviewedInventory.length) || jobs.length !== state.preparedCount) process.exitCode=2;
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode=1; });
}

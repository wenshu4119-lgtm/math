import { reviewedGuide } from './src/reviewed-curriculum.mjs';
import { DocxDocument, sanitizeDocxFileName } from './docx-builder.mjs';
import { appendKnowledgeStudyGuidePart, normalizeKnowledgeSupplement, safeKnowledgeSvg } from './knowledge-study-guide.mjs';
import { QBANK_REAL_SQL, QBANK_USABLE_SQL } from './qbank-library.mjs';
import { enforceSceneScope } from './scene-routing.mjs';
import { containsEnglishAudio, ENGLISH_WRITTEN_QUESTION_SQL } from './src/english-written-scope.mjs';
import { membershipAllows } from './src/membership-api.mjs';

const SAFE_ID = /^[A-Za-z0-9_:-]{1,128}$/u;
const USABLE_QUESTION = `${QBANK_USABLE_SQL} AND ${ENGLISH_WRITTEN_QUESTION_SQL} AND q.review_status IN ('approved','verified')`;
const fourPartHeadings = {
  foundation: '一、知识梳理', methods: '二、重难点突破', example: '三、典型例题精讲', pitfalls: '四、易错易混点拨'
};

const fivePartHeadings = {
  foundation:'一、知识梳理',methods:'二、重难点突破',models:'三、知识应用 · 高频常考模型',
  example:'四、典型例题精讲',pitfalls:'五、易错易混点拨'
};

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function knownMissingTable(error) {
  return /no such table: (?:main\.)?knowledge_(?:textbook_(?:books|chapters|sections|lesson_guides)|lesson_(?:node|model)_links)\b/i.test(error.message);
}

async function read(db, sql, bindings) {
  try {
    return (await db.prepare(sql).bind(...bindings).all()).results || [];
  } catch (error) {
    if (knownMissingTable(error)) return [];
    throw error;
  }
}

function localText(input, max, field) {
  if (typeof input !== 'string' || !input.trim() || input.length > max || /[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(input)) {
    throw new TypeError('Invalid lesson guide ' + field);
  }
  return input.trim();
}

function safeUrl(input) {
  if (!input) return '';
  try {
    const url = new URL(input);
    return url.protocol === 'https:' && !url.username && !url.password ? input : '';
  } catch {
    return '';
  }
}

function normalizeAuthoredPractice(raw,ids,{formula=false} = {}) {
  if (!Array.isArray(raw) || raw.length > 6) throw new TypeError('Invalid model authored practice');
  return raw.map(item => {
    if (!SAFE_ID.test(item?.id || '') || ids.has(item.id) || item.origin !== 'authored' ||
        item.qId || item.questionId || item.paperYear || item.paperRegion ||
        (item.sourceKind && item.sourceKind !== 'original_practice')) {
      throw new TypeError('Invalid authored practice identity or provenance');
    }
    ids.add(item.id);
    if (!Array.isArray(item.steps) || item.steps.length < 2 || item.steps.length > 8) {
      throw new TypeError('Invalid authored practice solution steps');
    }
    return {
      id:item.id,origin:'authored',title:localText(item.title,180,'authored practice title'),
      stem:localText(item.stem,6000,'authored practice stem'),answer:localText(item.answer,2200,'authored practice answer'),
      steps:formula ? normalizeFormulaSteps(item.steps,2,8,'authored practice steps',{requireFormula:true,comment:'optional'})
        : item.steps.map(step => ({
        title:localText(step?.title,180,'authored practice step title'),
        body:localText(step?.body,1600,'authored practice step body'),
        ...(step?.comment ? {comment:localText(step.comment,800,'authored practice step comment')} : {})
      })),
      scoring:localText(item.scoring,1800,'authored practice scoring'),
      sourceKind:'original_practice',sourceLabel:'站内原创练习'
    };
  });
}

function lessonItems(input,minimum,maximum,field) {
  if (!Array.isArray(input) || input.length<minimum || input.length>maximum) {
    throw new TypeError('Invalid lesson guide '+field+': requires '+minimum+'–'+maximum+' entries');
  }
  return input;
}

function lessonFields(input,limits,field) {
  return Object.fromEntries(Object.entries(limits).map(([key,max])=>[key,localText(input?.[key],max,field+'.'+key)]));
}

function lessonSteps(input,minimum,maximum,field,{worked=false} = {}) {
  return lessonItems(input,minimum,maximum,field).map(step=>({
    ...lessonFields(step,{title:180,body:1800},field),
    ...(worked ? {comment:localText(step?.comment,1200,field+'.comment')} : {})
  }));
}

function shortFormulaNote(value,field) {
  const text = localText(value,100,field);
  if ([...text].length>25) throw new TypeError('Invalid lesson guide '+field+': maximum 25 characters');
  return text;
}

function normalizeFormulaSteps(input,minimum,maximum,field,{requireFormula=false,comment} = {}) {
  return lessonItems(input,minimum,maximum,field).map(step=>{
    const title = shortFormulaNote(step?.title,field+'.title');
    const body = step.body===undefined || step.body==='' ? '' : shortFormulaNote(step.body,field+'.body');
    const formula = step.formula===undefined || step.formula==='' ? '' : localText(step.formula,1800,field+'.formula');
    if ((!body && !formula) || (requireFormula && !formula)) {
      throw new TypeError('Invalid lesson guide '+field+'.formula');
    }
    const note = comment==='required' || (comment==='optional' && step.comment!==undefined && step.comment!=='')
      ? shortFormulaNote(step.comment,field+'.comment') : '';
    return {title,...(formula ? {formula} : {}),...(body ? {body} : {}),...(note ? {comment:note} : {})};
  });
}

function deepDiagram(input,field) {
  const svgDiagram = safeKnowledgeSvg(input?.svgDiagram,40000);
  if (!svgDiagram || !/<(?:path|line|polyline|polygon|rect|circle|ellipse)\b/u.test(svgDiagram)) {
    throw new TypeError('Invalid lesson guide '+field+' diagram');
  }
  return {...lessonFields(input,{title:180,diagramAlt:350},field),svgDiagram};
}

function avoidDuplicate(entries,key,field) {
  const normalized = entries.map(entry=>entry[key].normalize('NFKC').replace(/\s+/gu,''));
  if (new Set(normalized).size!==entries.length) throw new TypeError('Duplicate lesson guide '+field);
}

function normalizeKnowledgeDeepDive(input,subjectKey,ids,{formula=false} = {}) {
  if (!input || typeof input!=='object' || Array.isArray(input)) throw new TypeError('Invalid lesson guide deepDive');
  const knowledge = lessonItems(input.knowledge,3,16,'deep knowledge').map(entry=>
    lessonFields(entry,{title:180,explanation:2400,derivation:3000,conditions:1400},'deep knowledge'));
  if (formula && input.methodTable!==undefined && (!Array.isArray(input.methodTable) || input.methodTable.length)) {
    throw new TypeError('Formula presentation omits the deep method table');
  }
  const methodTable = formula ? [] : lessonItems(input.methodTable,3,16,'deep methods').map(entry=>({
    ...lessonFields(entry,{title:180,trigger:1000,boundary:1400},'deep method'),
    steps:lessonSteps(entry.steps,2,8,'deep method steps')
  }));
  const diagrams = lessonItems(input.diagrams,2,12,'deep diagrams').map(entry=>deepDiagram(entry,'deep diagram'));
  const examples = lessonItems(input.examples,6,10,'deep examples').map(entry=>{
    if (!SAFE_ID.test(entry?.id || '') || ids.has(entry.id) || entry.origin!=='authored' ||
        entry.questionId || entry.qId || entry.paperYear || entry.paperRegion) {
      throw new TypeError('Invalid deep worked example ID or provenance');
    }
    ids.add(entry.id);
    const methods = lessonItems(entry.methods,1,4,'deep worked example methods').map(method=>({
      ...lessonFields(method,{title:180},'deep worked example method'),
      steps:formula ? normalizeFormulaSteps(method.steps,2,10,'deep worked example steps',{requireFormula:true,comment:'required'})
        : lessonSteps(method.steps,2,10,'deep worked example steps',{worked:true})
    }));
    avoidDuplicate(methods,'title','deep worked example method title');
    const explanations = methods.map(method=>method.steps.map(step=>(step.formula || step.body).normalize('NFKC').replace(/\s+/gu,'')).join('\n'));
    if (new Set(explanations).size!==methods.length) throw new TypeError('Duplicate deep worked example solution');
    const thoughtChain = formula ? lessonItems(entry.thoughtChain,2,8,'deep example thoughtChain')
      .map(link=>localText(link,120,'deep example thoughtChain')) : null;
    return {
      id:entry.id,origin:'authored',...lessonFields(entry,{title:180,level:80,stem:10000,answer:3600,scoring:2200},'deep example'),
      ...(thoughtChain ? {thoughtChain} : {}),
      methods,...(entry.comparison ? {comparison:localText(entry.comparison,1800,'deep example comparison')} : {})
    };
  });
  const errors = lessonItems(input.errors,4,16,'deep errors').map(entry=>
    lessonFields(entry,{trap:800,correct:1400,reason:1600},'deep error'));
  for (const [list,key,name] of [[knowledge,'title','knowledge titles'],[methodTable,'title','method titles'],
    [diagrams,'title','diagram titles'],[examples,'title','example titles'],[examples,'stem','example stems'],[errors,'trap','error traps']]) {
    avoidDuplicate(list,key,name);
  }
  if (subjectKey==='math' && !examples.some(entry=>entry.methods.length>1 && entry.comparison)) {
    throw new TypeError('A full mathematics lesson needs a worked example with distinct methods and a comparison');
  }
  return {mindMap:deepDiagram(input.mindMap,'deep mind map'),knowledge,...(formula ? {} : {methodTable}),diagrams,examples,errors};
}

function normalizeApplicationModels(input,{full=false,formula=false,ids=new Set()} = {}) {
  if (full) lessonItems(input,6,12,'full application models');
  else if (!Array.isArray(input) || input.length < 2 || input.length > 4) {
    throw new TypeError('A five-dimensional lesson needs two to four application models');
  }
  const practiceIds = full ? ids : new Set();
  return input.map(model => {
    if (!SAFE_ID.test(model?.id || '') || ids.has(model.id)) throw new TypeError('Invalid lesson model ID');
    ids.add(model.id);
    if (!Array.isArray(model.triggers) || !model.triggers.length || model.triggers.length > 8) {
      throw new TypeError('Invalid lesson model triggers');
    }
    if (!Array.isArray(model.method) || !model.method.length || model.method.length > 6) {
      throw new TypeError('Invalid lesson model method');
    }
    const svgDiagram = safeKnowledgeSvg(model.svgDiagram,40000);
    if (!svgDiagram || !/<(?:path|line|polyline|polygon|rect|circle|ellipse|text)\b/u.test(svgDiagram)) {
      throw new TypeError('Invalid lesson model diagram');
    }
    const authoredPractice = normalizeAuthoredPractice(model.authoredPractice ?? [],practiceIds,{formula});
    if (full && !authoredPractice.length) throw new TypeError('A full lesson model needs an authored practice');
    const thinkingPath = formula ? normalizeFormulaSteps(model.thinkingPath,2,8,'model thinking path')
      : full ? lessonSteps(model.thinkingPath,2,8,'model thinking path') : null;
    return {
      id:model.id,title:localText(model.title,180,'model title'),
      triggers:model.triggers.map(trigger => localText(trigger,350,'model trigger')),
      method:formula ? normalizeFormulaSteps(model.method,1,6,'model method')
        : model.method.map(step => ({
        title:localText(step?.title,180,'method title'),body:localText(step?.body,1600,'method body')
      })),
      conclusion:localText(model.conclusion,1000,'model conclusion'),svgDiagram,
      diagramAlt:localText(model.diagramAlt,350,'model diagram description'),
      ...(thinkingPath ? {thinkingPath} : {}),
      ...(authoredPractice.length ? {authoredPractice} : {})
    };
  });
}

export function normalizeKnowledgeLesson(input, { subjectKey, textbookRef, sourceUrl = '' }) {
  const overview = localText(input?.overview, 6500, 'overview');
  const full = input.depth==='full';
  const formula = input.presentation==='formula';
  if (!full && (input.depth!==undefined || input.deepDive!==undefined)) throw new TypeError('Invalid lesson guide depth');
  if (input.presentation!==undefined && (!full || !formula)) throw new TypeError('Invalid lesson guide presentation');
  if (!Array.isArray(input.topics) || input.topics.length < 1 || input.topics.length > 16) {
    throw new TypeError('Invalid lesson guide topics');
  }
  const ids = new Set();
  const topics = input.topics.map(topic => {
    if (!SAFE_ID.test(topic?.id || '') || ids.has(topic.id)) throw new TypeError('Invalid lesson topic ID');
    ids.add(topic.id);
    const title = localText(topic.title,180,'topic title');
    const { example } = topic.studyGuide || {};
    if (!example || (example.origin && example.origin !== 'authored')) throw new TypeError('Invalid lesson example origin');
    const { svgDiagram, studyGuide } = normalizeKnowledgeSupplement({
      kbId:topic.id,textbookRef,sourceUrl,svgDiagram:topic.svgDiagram,
      studyGuide:{...topic.studyGuide,example:{...example,origin:'authored'}}
    }, { subjectKey });
    return { id:topic.id,title,svgDiagram,studyGuide };
  });
  const models = full ? normalizeApplicationModels(input.models,{full,formula,ids})
    : input.models === undefined ? null : normalizeApplicationModels(input.models);
  const deepDive = full ? normalizeKnowledgeDeepDive(input.deepDive,subjectKey,ids,{formula}) : null;
  if (subjectKey === 'en' && containsEnglishAudio([
    overview,...topics.map(topic => topic.title),JSON.stringify(models),...(deepDive ? [JSON.stringify(deepDive)] : [])
  ].join(' '))) {
    throw new TypeError('Lesson includes an English audio component');
  }
  return {overview,topics,...(models ? {models} : {}),...(deepDive ? {depth:'full',deepDive} : {}),
    ...(formula ? {presentation:'formula'} : {})};
}

export async function loadKnowledgeTextbookShelves(db) {
  const rows = await read(db,`SELECT b.book_id,b.stage,b.subject_key,b.title AS book_title,b.edition,b.sort_order AS book_order,
      b.source_url AS book_source,c.chapter_id,c.title AS chapter_title,c.sort_order AS chapter_order,
      s.section_id,s.title AS section_title,s.sort_order AS section_order,s.source_url AS section_source
    FROM knowledge_textbook_books b LEFT JOIN knowledge_textbook_chapters c ON c.book_id=b.book_id
    LEFT JOIN knowledge_textbook_sections s ON s.chapter_id=c.chapter_id
    ORDER BY b.sort_order,b.book_id,c.sort_order,c.chapter_id,s.sort_order,s.section_id`,[]);
  const byScope = new Map();
  for (const row of rows) {
    const key = row.stage + '/' + row.subject_key;
    if (!byScope.has(key)) byScope.set(key,new Map());
    const books = byScope.get(key);
    if (!books.has(row.book_id)) books.set(row.book_id,{
      id:row.book_id,title:row.book_title,edition:row.edition,order:row.book_order,sourceUrl:safeUrl(row.book_source),chapters:new Map()
    });
    const {chapters} = books.get(row.book_id);
    if (!row.chapter_id) continue;
    if (!chapters.has(row.chapter_id)) chapters.set(row.chapter_id,{
      id:row.chapter_id,title:row.chapter_title,index:row.chapter_order,sections:[]
    });
    if (row.section_id) chapters.get(row.chapter_id).sections.push({
      id:row.section_id,title:row.section_title,index:row.section_order,sourceUrl:safeUrl(row.section_source)
    });
  }
  return byScope;
}

function sectionView(row, lessonGuide) {
  return {
    id:row.section_id,title:row.section_title,stage:row.stage,subjectKey:row.subject_key,bookId:row.book_id,chapterId:row.chapter_id,
    bookTitle:row.book_title,chapterTitle:row.chapter_title,edition:row.edition,textbookRef:row.textbook_ref || [row.edition,row.book_title,row.chapter_title,row.section_title].join(' · '),
    sourceUrl:safeUrl(row.source_url) || safeUrl(row.section_source) || safeUrl(row.book_source),
    textbookPath:{edition:row.edition,volume:row.book_title,chapter:row.chapter_title,section:row.section_title},
    ...(lessonGuide ? {lessonGuide} : {})
  };
}

const normalizedLessonCache = new Map();
const MAX_NORMALIZED_LESSON_CACHE = 250;

export async function loadPublishedKnowledgeLessons(db, {stage,subjectKey,bookId,chapterId,sectionId,sectionIds} = {}) {
  const filters = [['b.stage',stage],['b.subject_key',subjectKey],['b.book_id',bookId],['c.chapter_id',chapterId],['s.section_id',sectionId]];
  const scope = filters.filter(([,value]) => value).map(([column]) => column+'=?');
  const bindings = filters.filter(([,value]) => value).map(([,value]) => value);
  if (sectionIds) {
    scope.push('s.section_id IN (SELECT value FROM json_each(?))');
    bindings.push(JSON.stringify(sectionIds));
  }
  const rows = await read(db,`SELECT g.*,b.book_id,b.stage,b.subject_key,b.title AS book_title,b.edition,b.source_url AS book_source,
      c.chapter_id,c.title AS chapter_title,s.title AS section_title,s.source_url AS section_source
    FROM knowledge_textbook_lesson_guides g JOIN knowledge_textbook_sections s ON s.section_id=g.section_id
    JOIN knowledge_textbook_chapters c ON c.chapter_id=s.chapter_id JOIN knowledge_textbook_books b ON b.book_id=c.book_id
    WHERE g.review_status='approved' ${scope.length ? 'AND '+scope.join(' AND ') : ''}
    ORDER BY b.sort_order,b.book_id,c.sort_order,c.chapter_id,s.sort_order,s.section_id`,bindings);
  return rows.flatMap(row => {
    try {
      const metadata = sectionView(row);
      if (row.subject_key === 'en' && containsEnglishAudio([metadata.bookTitle,metadata.chapterTitle,metadata.title].join(' '))) return [];
      const cacheKey = `${row.section_id}\0${row.textbook_ref}\0${metadata.sourceUrl}\0${row.lesson_json}`;
      let guide = normalizedLessonCache.get(cacheKey);
      if (!guide) {
        guide = normalizeKnowledgeLesson(reviewedGuide(row),{
          subjectKey:row.subject_key,textbookRef:row.textbook_ref,sourceUrl:metadata.sourceUrl
        });
        if (normalizedLessonCache.size >= MAX_NORMALIZED_LESSON_CACHE) {
          normalizedLessonCache.delete(normalizedLessonCache.keys().next().value);
        }
        normalizedLessonCache.set(cacheKey, guide);
      }
      return [{...metadata,lessonGuide:guide}];
    } catch (error) {
      if (error instanceof TypeError || error instanceof SyntaxError) return [];
      throw error;
    }
  });
}

/** Lightweight published lesson index for catalog views (avoids pulling full lesson_json blobs). */
export async function loadPublishedKnowledgeLessonSummaries(db) {
  const rows = await read(db,`SELECT g.section_id,b.book_id,b.stage,b.subject_key,b.title AS book_title,
      c.chapter_id,c.title AS chapter_title,s.title AS section_title,
      CASE
        WHEN EXISTS (SELECT 1 FROM knowledge_lesson_node_links l WHERE l.section_id=g.section_id)
          THEN (SELECT json_group_array(json_extract(value,'$.id')) FROM json_each(g.lesson_json,'$.topics'))
        WHEN COALESCE(json_array_length(g.lesson_json,'$.topics'),0) > 0
          THEN '["__has_topics__"]'
        ELSE '[]'
      END AS topic_ids_json
    FROM knowledge_textbook_lesson_guides g JOIN knowledge_textbook_sections s ON s.section_id=g.section_id
    JOIN knowledge_textbook_chapters c ON c.chapter_id=s.chapter_id JOIN knowledge_textbook_books b ON b.book_id=c.book_id
    WHERE g.review_status='approved'
    ORDER BY b.sort_order,b.book_id,c.sort_order,c.chapter_id,s.sort_order,s.section_id`,[]);
  return rows.flatMap(row => {
    if (row.subject_key === 'en' && containsEnglishAudio([row.book_title,row.chapter_title,row.section_title].join(' '))) return [];
    let topicIds = [];
    try { topicIds = JSON.parse(row.topic_ids_json || '[]').filter(Boolean); } catch { return []; }
    if (!topicIds.length) return [];
    return [{
      id:row.section_id,stage:row.stage,subjectKey:row.subject_key,bookId:row.book_id,chapterId:row.chapter_id,topicIds
    }];
  });
}

async function loadKnowledgeSectionMetadata(db,{stage,subjectKey,bookId,chapterId,sectionId}) {
  const [row] = await read(db,`SELECT s.section_id,s.title AS section_title,s.source_url AS section_source,
      c.chapter_id,c.title AS chapter_title,b.book_id,b.stage,b.subject_key,b.title AS book_title,
      b.edition,b.source_url AS book_source
    FROM knowledge_textbook_sections s JOIN knowledge_textbook_chapters c ON c.chapter_id=s.chapter_id
    JOIN knowledge_textbook_books b ON b.book_id=c.book_id
    WHERE s.section_id=? AND (?='' OR b.stage=?) AND (?='' OR b.subject_key=?)
      AND (?='' OR b.book_id=?) AND (?='' OR c.chapter_id=?)`,
  [sectionId,stage || '',stage || '',subjectKey || '',subjectKey || '',bookId || '',bookId || '',chapterId || '',chapterId || '']);
  if (!row || (row.subject_key === 'en' && [row.book_title,row.chapter_title,row.section_title].some(containsEnglishAudio))) return null;
  return sectionView(row);
}

function lessonContentStage(viewer, section) {
  if (section.stage !== 'senior') return section.stage;
  if (viewer.contentStage === 'art' || viewer.gradeBand === 'art' ||
      viewer.account?.stage === 'art_culture' || viewer.account?.learnerCategory === 'art_full') {
    return 'art';
  }
  return section.stage;
}

function lessonMembershipAllows(viewer, membership, section) {
  if (membershipAllows(membership, lessonContentStage(viewer, section), section.subjectKey)) return true;
  if (section.stage === 'senior') {
    return membershipAllows(membership, 'senior', section.subjectKey) ||
      membershipAllows(membership, 'art', section.subjectKey);
  }
  return false;
}

function lessonAccessStatus(viewer, section) {
  if (!viewer.deepAccess) {
    if (['parent', 'market'].includes(viewer.role)) return { accessible: false, accessReason: 'role_catalog_only' };
    if (viewer.membershipStatus === 'archived') return { accessible: false, accessReason: 'membership_archived' };
    if (!viewer.role && !viewer.actorRole) return { accessible: false, accessReason: 'login_required' };
    return { accessible: false, accessReason: 'membership_required' };
  }
  const membership = viewer.role === 'student' ? viewer.membershipAccess : null;
  if (membership && (!membership.premium || !lessonMembershipAllows(viewer, membership, section))) {
    return { accessible: false, accessReason: membership.premium ? 'membership_scope_required' : 'membership_required' };
  }
  try {
    enforceSceneScope(viewer.account, section.stage, section.subjectKey);
    return { accessible: true, accessReason: '' };
  } catch (error) {
    if (error.status === 403) {
      return { accessible: false, accessReason: error.code === 'stage_not_allowed' ? 'stage_locked' : 'subject_not_bound' };
    }
    throw error;
  }
}

function lessonAccess(viewer, section) {
  return lessonAccessStatus(viewer, section).accessible;
}

async function nodeLinks(db,{stage,subjectKey,sectionId,nodeId}) {
  const column = sectionId ? 'l.section_id' : 'l.node_id';
  return read(db,`SELECT l.section_id,l.node_id,l.topic_id FROM knowledge_lesson_node_links l
    JOIN manual_nodes m ON m.node_id=l.node_id AND m.stage=? AND m.subject_key=?
    WHERE ${column}=? ORDER BY l.sort_order,l.node_id,l.section_id,l.topic_id`,[stage,subjectKey,sectionId || nodeId]);
}

export async function loadLessonPracticeReferences(db,sections) {
  if (!sections.length) return [];
  const topics = new Map(sections.map(section => [
    section.id,
    new Set(section.topicIds || section.lessonGuide?.topics?.map(topic => topic.id) || [])
  ]));
  const rows = await read(db,`SELECT l.section_id,l.topic_id,q.q_id
    FROM knowledge_lesson_node_links l JOIN knowledge_textbook_sections s ON s.section_id=l.section_id
    JOIN knowledge_textbook_chapters c ON c.chapter_id=s.chapter_id JOIN knowledge_textbook_books b ON b.book_id=c.book_id
    JOIN manual_nodes m ON m.node_id=l.node_id AND m.stage=b.stage AND m.subject_key=b.subject_key
    JOIN question_bank q ON q.manual_node_id=m.node_id AND q.stage=m.stage AND q.subject_key=m.subject_key
    WHERE l.section_id IN (SELECT value FROM json_each(?)) AND ${USABLE_QUESTION}`,[JSON.stringify([...topics.keys()])]);
  return rows.filter(row => topics.get(row.section_id)?.has(row.topic_id));
}

function questionSource(row) {
  const kind = row.real_exam ? 'past_exam'
    : /原创|改编|仿真|模拟|变式|\b(?:mock|synthetic|generated)\b/iu.test([row.source_file_name,row.paper_region].join(' '))
      ? 'original_practice' : 'practice';
  return {
    sourceKind:kind,sourceLabel:{past_exam:'真题',original_practice:'原创模拟练习',practice:'题库练习'}[kind],
    ...(kind === 'past_exam' ? {paperYear:row.paper_year || '',paperRegion:row.paper_region || ''} : {})
  };
}

function questionPreview(row) {
  return {
    questionId:row.q_id,nodeId:row.manual_node_id,typeTag:row.question_type,stemPreview:row.preview,...questionSource(row)
  };
}

export async function loadLegacyTextbookChapterQuestions(db,section,nodeIds,offset,limit) {
  const where = `q.stage=? AND q.subject_key=? AND q.manual_node_id IN (SELECT value FROM json_each(?))
    AND ${USABLE_QUESTION} AND ${QBANK_REAL_SQL}`;
  const args = [section.stage,section.subjectKey,JSON.stringify(nodeIds)];
  const [count,rows] = await Promise.all([
    read(db,`SELECT count(*) AS total FROM question_bank q WHERE ${where}`,args),
    read(db,`SELECT q.q_id,q.manual_node_id,q.question_type,substr(q.stem_text,1,120) AS preview,
        q.paper_year,q.paper_region,1 AS real_exam FROM question_bank q WHERE ${where}
      ORDER BY q.manual_node_id,q.q_id LIMIT ? OFFSET ?`,[...args,limit,offset])
  ]);
  const total = Number(count[0]?.total || 0);
  return {match:'chapter',count:total,nodeIds:total ? nodeIds : [],questions:rows.map(questionPreview)};
}

async function modelQuestions(db,section,{qId} = {}) {
  const models = section.lessonGuide.models;
  if (!models?.length) return new Map();
  const topics = section.lessonGuide.topics.map(topic => topic.id);
  const rows = await read(db,`SELECT l.model_id,q.q_id,q.manual_node_id,q.question_type,substr(q.stem_text,1,120) AS preview,
      q.source_file_name,q.paper_year,q.paper_region,(${QBANK_REAL_SQL}) AS real_exam
    FROM knowledge_lesson_model_links l JOIN question_bank q ON q.q_id=l.q_id
    JOIN manual_nodes m ON m.node_id=q.manual_node_id AND m.stage=q.stage AND m.subject_key=q.subject_key
    WHERE l.section_id=? AND q.stage=? AND q.subject_key=? AND (?='' OR q.q_id=?) AND ${USABLE_QUESTION}
      AND EXISTS (SELECT 1 FROM knowledge_lesson_node_links n
        WHERE n.section_id=l.section_id AND n.node_id=m.node_id AND n.topic_id IN (SELECT value FROM json_each(?)))
    ORDER BY l.sort_order,q.q_id`,[section.id,section.stage,section.subjectKey,qId || '',qId || '',JSON.stringify(topics)]);
  const questions = new Map(models.map(model => [model.id,[]]));
  for (const row of rows) questions.get(row.model_id)?.push(questionPreview(row));
  return questions;
}

async function lessonQuestions(db,section,offset,preloadedNodeIds) {
  let nodeIds = preloadedNodeIds;
  if (!nodeIds) {
    const topics = new Set(section.lessonGuide.topics.map(topic => topic.id));
    const links = await nodeLinks(db,{stage:section.stage,subjectKey:section.subjectKey,sectionId:section.id});
    nodeIds = [...new Set(links.filter(link => topics.has(link.topic_id)).map(link => link.node_id))];
  }
  if (!nodeIds.length) return {nodeIds,count:0,questions:[]};
  const where = `q.stage=? AND q.subject_key=? AND q.manual_node_id IN (SELECT value FROM json_each(?))
    AND ${USABLE_QUESTION}`;
  const args = [section.stage,section.subjectKey,JSON.stringify(nodeIds)];
  const [counts,questions] = await Promise.all([
    read(db,`SELECT COUNT(*) AS total FROM question_bank q WHERE ${where}`,args),
    read(db,`SELECT q.q_id,q.manual_node_id,q.question_type,substr(q.stem_text,1,120) AS preview,
        q.source_file_name,q.paper_year,q.paper_region,(${QBANK_REAL_SQL}) AS real_exam
      FROM question_bank q WHERE ${where} ORDER BY q.manual_node_id,q.q_id LIMIT ? OFFSET ?`,[...args,120,offset])
  ]);
  return {nodeIds,count:Number(counts[0]?.total || 0),questions:questions.map(questionPreview)};
}

export async function getKnowledgeSection(db,viewer,filters,{offset = 0,loadFallback} = {}) {
  if (!SAFE_ID.test(filters.sectionId || '')) fail(400,'invalid_knowledge_section','请选择有效的教材课节。');
  const [published] = await loadPublishedKnowledgeLessons(db, filters);
  const section = published || await loadKnowledgeSectionMetadata(db,filters);
  if (!section) fail(404,'knowledge_section_not_found','未找到当前教材课节。');
  const { accessible, accessReason } = lessonAccessStatus(viewer,section);
  const trial = !accessible && Boolean(published && viewer.checkTrial) && (await viewer.checkTrial({
    stage:lessonContentStage(viewer,section),subjectKey:section.subjectKey,module:'study_guide',itemId:section.id
  })) !== false;
  const practiceAllowed = accessible && ['student','admin'].includes(viewer.role);
  const emptyPractice = {nodeIds:[],count:0,questions:[]};
  if (!published) {
    const fallback = accessible && loadFallback ? await loadFallback(section,{offset,practiceAllowed}) : null;
    const {nodeIds,count,questions} = fallback?.practice || emptyPractice;
    return {
      ok:true,section:{...section,lessonGuideAvailable:false},deepAccess:accessible,
      ...(accessible || !accessReason ? {} : {accessReason}),
      practiceAllowed,
      fallback:{cards:fallback?.cards || [],chapter:{id:section.chapterId,title:section.chapterTitle},guideStatus:'pending_review'},
      relatedQuestions:questions,relatedQuestionCount:count,relatedQuestionOffset:offset,
      practice:{match:count ? (fallback?.practice.match || 'curated') : 'none',stage:practiceAllowed ? section.stage : '',nodeIds}
    };
  }
  let practice = emptyPractice;
  let questionsByModel = new Map();
  if (practiceAllowed) {
    const topics = new Set(section.lessonGuide.topics.map(topic => topic.id));
    const links = await nodeLinks(db,{stage:section.stage,subjectKey:section.subjectKey,sectionId:section.id});
    const linkedNodeIds = [...new Set(links.filter(link => topics.has(link.topic_id)).map(link => link.node_id))];
    if (linkedNodeIds.length) {
      [practice,questionsByModel] = await Promise.all([
        lessonQuestions(db,section,offset,linkedNodeIds),
        modelQuestions(db,section)
      ]);
    }
  }
  const {nodeIds,count,questions} = practice;
  const {lessonGuide,...metadata} = section;
  const display = lessonGuide.models ? {
    ...lessonGuide,models:lessonGuide.models.map(model => {
      const related = questionsByModel.get(model.id) || [];
      return { ...model,questions:related.slice(0,120),relatedQuestionCount:related.length };
    })
  } : lessonGuide;
  return {
    ok:true, section:{
      ...metadata, lessonGuideAvailable:true, ...(trial ? {sourceUrl:''} : {}),
      ...(accessible || trial ? {lessonGuide:display} : {})
    }, deepAccess:accessible || trial, ...(trial ? {trial:true} : {}),
    ...(accessible || trial || !accessReason ? {} : {accessReason}),
    practiceAllowed,
    relatedQuestions:questions,relatedQuestionCount:count,relatedQuestionOffset:offset,
    practice:{match:count ? 'curated' : 'none',stage:practiceAllowed ? section.stage : '',nodeIds}
  };
}

export async function getKnowledgeQuestionSource(db,viewer,qId,filters = {}) {
  if (!SAFE_ID.test(qId || '')) fail(400,'invalid_question_id','请选择有效的题目。');
  if (!viewer.deepAccess) return {ok:true,sources:[]};
  const [question] = await read(db,`SELECT q.stage,q.subject_key,q.manual_node_id,q.source_file_name,q.paper_year,q.paper_region,
      (${QBANK_REAL_SQL}) AS real_exam
    FROM question_bank q WHERE q.q_id=? AND ${USABLE_QUESTION}`,[qId]);
  if (!question?.manual_node_id || (filters.stage && filters.stage !== question.stage) ||
      (filters.subjectKey && filters.subjectKey !== question.subject_key)) {
    return {ok:true,sources:[]};
  }
  const links = await nodeLinks(db,{stage:question.stage,subjectKey:question.subject_key,nodeId:question.manual_node_id});
  if (!links.length) return {ok:true,sources:[]};
  const sections = await loadPublishedKnowledgeLessons(db,{
    stage:question.stage,subjectKey:question.subject_key,sectionIds:[...new Set(links.map(link => link.section_id))]
  });
  const allowed = sections.filter(section => lessonAccess(viewer,section));
  const batches = await Promise.all(allowed.map(async section => {
    const targets = new Set(links.filter(link => link.section_id === section.id).map(link => link.topic_id));
    const exactModels = await modelQuestions(db,section,{qId});
    const models = (section.lessonGuide.models || []).filter(model => exactModels.get(model.id)?.length);
    return section.lessonGuide.topics.filter(topic => targets.has(topic.id)).map((topic,index) => ({
      topicId:topic.id,title:topic.title,excerpt:topic.studyGuide.foundation.principle,
      ...(topic.studyGuide.methods.formula ? {formula:topic.studyGuide.methods.formula} : {}),
      svgDiagram:topic.svgDiagram,diagramAlt:topic.studyGuide.methods.diagramAlt,
      pitfalls:topic.studyGuide.pitfalls.slice(0,3),
      sectionTitle:section.title,sectionId:section.id,stage:section.stage,subjectKey:section.subjectKey,
      bookId:section.bookId,bookTitle:section.bookTitle,chapterId:section.chapterId,chapterTitle:section.chapterTitle,
      edition:section.edition,textbookRef:section.textbookRef,textbookPath:section.textbookPath,
      ...(models.length && index === 0 ? {models} : {})
    }));
  }));
  const sources = batches.flat();
  return {ok:true,sources,...(sources.length ? questionSource(question) : {})};
}

function fullManualHeading(manual,title,styleId = 'Heading3') {
  manual.addParagraph(title,{styleId,bold:true,color:'000000',keepNext:true});
}

function addManualTable(manual,headers,rows,colWidthsPct) {
  manual.addTable({headers,rows,colWidthsPct,headerFill:'E6EEF5',headerColor:'000000',
    cellSizeHalfPt:21,stripeFill:'F5F8FA',keepHeaderWithFirstRow:true});
}

function appendWorkedSteps(manual,steps) {
  addManualTable(manual,['步骤','解题过程','旁批'],steps.map(step=>[
    {text:step.title,bold:true},step.body,step.comment || ''
  ]),[21,51,28]);
}

function wordFormula(value) {
  return value.replace(/\\begin\{aligned\*?\}[\s\S]*?\\end\{aligned\*?\}/gu,
    block=>block.replace(/(?<!\\)&/gu,''));
}

function addFormulaParagraph(manual,formula) {
  manual.addParagraph(wordFormula(formula),{sizeHalfPt:26,spaceBefore:50,spaceAfter:75});
}

function appendFormulaSteps(manual,steps) {
  for (const {title,formula,body,comment} of steps) {
    manual.addParagraph(title,{bold:true,keepNext:true});
    if (formula) addFormulaParagraph(manual,formula);
    if (body) manual.addParagraph(body);
    if (comment) manual.addParagraph(comment,{sizeHalfPt:20,color:'475569'});
  }
}

function appendApplicationModels(manual,models,questionsByModel,{full = false,formula = false} = {}) {
  for (const model of models) {
    manual.addParagraph(model.title,{bold:true,keepNext:true});
    manual.addParagraph('题干信号 '+model.triggers.join('、'));
    if (formula) {
      appendFormulaSteps(manual,model.thinkingPath);
      manual.addParagraph('结论 '+model.conclusion,{bold:true,keepNext:true});
      appendFormulaSteps(manual,model.method);
      manual.addQuestionImage({svg:model.svgDiagram,description:model.diagramAlt});
    } else if (full) {
      const steps = model.thinkingPath.map(({title,body})=>title+'  '+body);
      manual.addParagraph('思路路径',{bold:true,keepNext:true});
      manual.addParagraph(steps.join('\n'));
      manual.addParagraph('结论 '+model.conclusion,{bold:true,keepNext:true});
      addManualTable(manual,['解题步骤','操作'],model.method.map(({title,body})=>[{text:title,bold:true},body]),[26,74]);
      manual.addQuestionImage({svg:model.svgDiagram,description:model.diagramAlt});
    } else {
      manual.addQuestionImage({svg:model.svgDiagram,description:model.diagramAlt,keepNext:true});
      for (const step of model.method) {
        manual.addParagraph(step.title,{bold:true,keepNext:true});
        manual.addParagraph(step.body);
      }
      manual.addParagraph(model.conclusion,{bold:true});
    }
    for (const practice of model.authoredPractice || []) {
      manual.addParagraph(practice.sourceLabel+' · '+practice.title,{bold:true,keepNext:true});
      manual.addParagraph(practice.stem,{keepNext:true});
      if (formula) appendFormulaSteps(manual,practice.steps);
      else if (full) appendWorkedSteps(manual,practice.steps);
      else {
        for (const step of practice.steps) {
          manual.addParagraph(step.title,{bold:true,keepNext:true});
          manual.addParagraph(step.body);
          if (step.comment) manual.addParagraph(step.comment);
        }
      }
      manual.addParagraph(full ? '答案 '+practice.answer : practice.answer,{bold:true,keepNext:true});
      manual.addParagraph(full ? '采分点 '+practice.scoring : practice.scoring);
    }
    const related = questionsByModel.get(model.id) || [];
    for (const item of related) {
      const source = item.sourceKind === 'past_exam'
        ? [item.paperYear,item.paperRegion,item.sourceLabel].filter(Boolean).join(' ')
        : item.sourceLabel;
      manual.addParagraph(source+' · '+item.stemPreview);
    }
  }
}

function appendFullLessonManual(manual,guide,questionsByModel) {
  const {mindMap,knowledge,methodTable,diagrams,examples,errors} = guide.deepDive;
  const formula = guide.presentation==='formula';
  fullManualHeading(manual,fivePartHeadings.foundation);
  manual.addParagraph(mindMap.title,{bold:true,keepNext:true});
  manual.addQuestionImage({svg:mindMap.svgDiagram,description:mindMap.diagramAlt});
  for (const row of knowledge) {
    manual.addParagraph(row.title,{bold:true,keepNext:true});
    if (formula) {
      addFormulaParagraph(manual,row.derivation);
      manual.addParagraph(row.explanation);
    } else {
      manual.addParagraph(row.explanation);
      manual.addParagraph('推导 '+row.derivation);
    }
    manual.addParagraph('使用条件 '+row.conditions);
  }

  fullManualHeading(manual,fivePartHeadings.methods);
  if (!formula) addManualTable(manual,['方法','识别条件','解题步骤','适用边界'],methodTable.map(row=>[
    {text:row.title,bold:true},row.trigger,row.steps.map(({title,body},index)=>
      `${index+1}. ${title}  ${body}`).join('\n'),row.boundary
  ]),[18,20,42,20]);
  for (const figure of diagrams) {
    manual.addParagraph(figure.title,{bold:true,keepNext:true});
    manual.addQuestionImage({svg:figure.svgDiagram,description:figure.diagramAlt});
  }

  fullManualHeading(manual,fivePartHeadings.models);
  appendApplicationModels(manual,guide.models,questionsByModel,{full:true,formula});

  fullManualHeading(manual,fivePartHeadings.example);
  for (const item of examples) {
    manual.addParagraph(item.level+'  '+item.title,{bold:true,keepNext:true,spaceBefore:140});
    manual.addParagraph(item.stem,{keepNext:true});
    if (formula) addFormulaParagraph(manual,item.thoughtChain.join(' → '));
    for (const method of item.methods) {
      manual.addParagraph(method.title,{bold:true,keepNext:true});
      if (formula) appendFormulaSteps(manual,method.steps);
      else appendWorkedSteps(manual,method.steps);
    }
    if (item.comparison) manual.addParagraph('方法比较 '+item.comparison);
    manual.addParagraph('答案 '+item.answer,{bold:true,keepNext:true});
    manual.addParagraph('采分点 '+item.scoring);
  }

  fullManualHeading(manual,fivePartHeadings.pitfalls);
  if (errors?.length) {
    if (formula) {
      for (const {trap,correct,reason} of errors) {
        manual.addParagraph(trap,{bold:true,keepNext:true});
        manual.addParagraph(correct);
        manual.addParagraph(reason);
      }
    } else {
      addManualTable(manual,['错误判断','正确结论'],errors.map(({trap,correct,reason})=>[
        {text:trap,bold:true},correct+'\n错因 '+reason
      ]),[34,66]);
    }
    manual.addParagraph('易错口诀 '+guide.topics[0].studyGuide.pitfallMnemonic,{bold:true});
  } else {
    for (const topic of guide.topics) {
      manual.addParagraph(topic.title,{bold:true,keepNext:true});
      appendKnowledgeStudyGuidePart(manual,topic,'pitfalls',{includeTextbookSource:false});
    }
  }
}

export async function buildKnowledgeLessonManual(db,viewer,filters) {
  if (!viewer.deepAccess) fail(viewer.role ? 403 : 401,'knowledge_login_required','请登录后导出教材精讲。');
  if (!filters.sectionId && !filters.chapterId) fail(400,'knowledge_export_scope_required','请选择教材章或节。');
  const published = await loadPublishedKnowledgeLessons(db,filters);
  if (!published.length) fail(404,'knowledge_export_empty','当前范围暂无审核通过的课节讲义。');
  const sections = published.filter(section => lessonAccess(viewer,section));
  if (!sections.length) fail(403,'knowledge_card_outside_scope','当前账号可浏览该教材目录。');
  const title = filters.sectionId ? sections[0].title : sections[0].chapterTitle;
  const manual = new DocxDocument({pageHeaderText:'考点消灯 · 教材精讲'});
  if (sections.some(section=>section.lessonGuide.depth === 'full')) fullManualHeading(manual,title+' 教材精讲','Title');
  else manual.addHeading(1,title+' · 教材精讲');
  for (const section of sections) {
    const full = section.lessonGuide.depth === 'full';
    if (!filters.sectionId) {
      if (full) fullManualHeading(manual,section.title,'Heading2');
      else manual.addHeading(2,section.title);
    }
    manual.addParagraph(section.textbookRef);
    if (section.sourceUrl) manual.addParagraph(section.sourceUrl,{literalText:true});
    manual.addParagraph(section.lessonGuide.overview);
    const models = section.lessonGuide.models;
    const headings = models ? fivePartHeadings : fourPartHeadings;
    const canPractice = ['student','admin'].includes(viewer.role);
    const modelPractice = models && canPractice ? await modelQuestions(db,section) : new Map();
    if (full) {
      appendFullLessonManual(manual,section.lessonGuide,modelPractice);
      continue;
    }
    for (const [part, heading] of Object.entries(headings)) {
      manual.addHeading(3,heading);
      if (part === 'models') {
        appendApplicationModels(manual,models,modelPractice);
        continue;
      }
      for (const topic of section.lessonGuide.topics) {
        manual.addParagraph(topic.title,{bold:true,keepNext:true});
        appendKnowledgeStudyGuidePart(manual,topic,part,{includeTextbookSource:false});
      }
    }
  }
  return {bytes:manual.toUint8Array(),fileType:'kb_chapter_manual',privateFile:true,
    fileName:sanitizeDocxFileName(title+' · 教材精讲.docx'),profileName:title};
}

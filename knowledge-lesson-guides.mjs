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

function normalizeAuthoredPractice(raw,ids) {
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
      steps:item.steps.map(step => ({
        title:localText(step?.title,180,'authored practice step title'),
        body:localText(step?.body,1600,'authored practice step body'),
        ...(step?.comment ? {comment:localText(step.comment,800,'authored practice step comment')} : {})
      })),
      scoring:localText(item.scoring,1800,'authored practice scoring'),
      sourceKind:'original_practice',sourceLabel:'站内原创练习'
    };
  });
}

function normalizeApplicationModels(input) {
  if (!Array.isArray(input) || input.length < 2 || input.length > 4) {
    throw new TypeError('A five-dimensional lesson needs two to four application models');
  }
  const ids = new Set();
  const practiceIds = new Set();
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
    const authoredPractice = normalizeAuthoredPractice(model.authoredPractice ?? [],practiceIds);
    return {
      id:model.id,title:localText(model.title,180,'model title'),
      triggers:model.triggers.map(trigger => localText(trigger,350,'model trigger')),
      method:model.method.map(step => ({
        title:localText(step?.title,180,'method title'),body:localText(step?.body,1600,'method body')
      })),
      conclusion:localText(model.conclusion,1000,'model conclusion'),svgDiagram,
      diagramAlt:localText(model.diagramAlt,350,'model diagram description'),
      ...(authoredPractice.length ? {authoredPractice} : {})
    };
  });
}

export function normalizeKnowledgeLesson(input, { subjectKey, textbookRef, sourceUrl = '' }) {
  const overview = localText(input?.overview, 6500, 'overview');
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
  const models = input.models === undefined ? null : normalizeApplicationModels(input.models);
  if (subjectKey === 'en' && containsEnglishAudio([overview,...topics.map(topic => topic.title), JSON.stringify(models)].join(' '))) {
    throw new TypeError('Lesson includes an English audio component');
  }
  return { overview,topics,...(models ? {models} : {}) };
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
      const guide = normalizeKnowledgeLesson(JSON.parse(row.lesson_json),{
        subjectKey:row.subject_key,textbookRef:row.textbook_ref,sourceUrl:metadata.sourceUrl
      });
      return [{...metadata,lessonGuide:guide}];
    } catch (error) {
      if (error instanceof TypeError || error instanceof SyntaxError) return [];
      throw error;
    }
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

function lessonAccess(viewer, section) {
  if (!viewer.deepAccess) return false;
  const membership = viewer.role === 'student' ? viewer.membershipAccess : null;
  if (membership && (!membership.premium || !membershipAllows(membership,section.stage,section.subjectKey))) return false;
  try {
    enforceSceneScope(viewer.account,section.stage,section.subjectKey);
    return true;
  } catch (error) {
    if (error.status === 403) return false;
    throw error;
  }
}

async function nodeLinks(db,{stage,subjectKey,sectionId,nodeId}) {
  const column = sectionId ? 'l.section_id' : 'l.node_id';
  return read(db,`SELECT l.section_id,l.node_id,l.topic_id FROM knowledge_lesson_node_links l
    JOIN manual_nodes m ON m.node_id=l.node_id AND m.stage=? AND m.subject_key=?
    WHERE ${column}=? ORDER BY l.sort_order,l.node_id,l.section_id,l.topic_id`,[stage,subjectKey,sectionId || nodeId]);
}

export async function loadLessonPracticeReferences(db,sections) {
  if (!sections.length) return [];
  const topics = new Map(sections.map(section => [section.id,new Set(section.lessonGuide.topics.map(topic => topic.id))]));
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

async function lessonQuestions(db,section,offset) {
  const topics = new Set(section.lessonGuide.topics.map(topic => topic.id));
  const links = await nodeLinks(db,{stage:section.stage,subjectKey:section.subjectKey,sectionId:section.id});
  const nodeIds = [...new Set(links.filter(link => topics.has(link.topic_id)).map(link => link.node_id))];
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
  const accessible = lessonAccess(viewer,section);
  const practiceAllowed = accessible && ['student','admin'].includes(viewer.role);
  const emptyPractice = {nodeIds:[],count:0,questions:[]};
  if (!published) {
    const fallback = accessible && loadFallback ? await loadFallback(section,{offset,practiceAllowed}) : null;
    const {nodeIds,count,questions} = fallback?.practice || emptyPractice;
    return {
      ok:true,section:{...section,lessonGuideAvailable:false},deepAccess:accessible,practiceAllowed,
      fallback:{cards:fallback?.cards || [],chapter:{id:section.chapterId,title:section.chapterTitle},guideStatus:'pending_review'},
      relatedQuestions:questions,relatedQuestionCount:count,relatedQuestionOffset:offset,
      practice:{match:count ? (fallback?.practice.match || 'curated') : 'none',stage:practiceAllowed ? section.stage : '',nodeIds}
    };
  }
  const [practice,questionsByModel] = await Promise.all([
    practiceAllowed ? lessonQuestions(db,section,offset) : emptyPractice,
    practiceAllowed ? modelQuestions(db,section) : new Map()
  ]);
  const {nodeIds,count,questions} = practice;
  const {lessonGuide,...metadata} = section;
  const display = lessonGuide.models ? {
    ...lessonGuide,models:lessonGuide.models.map(model => {
      const related = questionsByModel.get(model.id) || [];
      return { ...model,questions:related.slice(0,120),relatedQuestionCount:related.length };
    })
  } : lessonGuide;
  return {
    ok:true,section:{...metadata,lessonGuideAvailable:true,...(accessible ? {lessonGuide:display} : {})},deepAccess:accessible,practiceAllowed,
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

function appendApplicationModels(manual,models,questionsByModel) {
  for (const model of models) {
    manual.addParagraph(model.title,{bold:true,keepNext:true});
    manual.addParagraph('题干信号 '+model.triggers.join('、'));
    manual.addQuestionImage({svg:model.svgDiagram,description:model.diagramAlt,keepNext:true});
    for (const step of model.method) {
      manual.addParagraph(step.title,{bold:true,keepNext:true});
      manual.addParagraph(step.body);
    }
    manual.addParagraph(model.conclusion,{bold:true});
    for (const practice of model.authoredPractice || []) {
      manual.addParagraph(practice.sourceLabel+' · '+practice.title,{bold:true,keepNext:true});
      manual.addParagraph(practice.stem,{keepNext:true});
      for (const step of practice.steps) {
        manual.addParagraph(step.title,{bold:true,keepNext:true});
        manual.addParagraph(step.body);
        if (step.comment) manual.addParagraph(step.comment);
      }
      manual.addParagraph(practice.answer,{bold:true,keepNext:true});
      manual.addParagraph(practice.scoring);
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

export async function buildKnowledgeLessonManual(db,viewer,filters) {
  if (!viewer.deepAccess) fail(viewer.role ? 403 : 401,'knowledge_login_required','请登录后导出教材精讲。');
  if (!filters.sectionId && !filters.chapterId) fail(400,'knowledge_export_scope_required','请选择教材章或节。');
  const published = await loadPublishedKnowledgeLessons(db,filters);
  if (!published.length) fail(404,'knowledge_export_empty','当前范围暂无审核通过的课节讲义。');
  const sections = published.filter(section => lessonAccess(viewer,section));
  if (!sections.length) fail(403,'knowledge_card_outside_scope','当前账号可浏览该教材目录。');
  const title = filters.sectionId ? sections[0].title : sections[0].chapterTitle;
  const manual = new DocxDocument({pageHeaderText:'考点消灯 · 教材精讲'});
  manual.addHeading(1,title+' · 教材精讲');
  for (const section of sections) {
    if (!filters.sectionId) manual.addHeading(2,section.title);
    manual.addParagraph(section.textbookRef);
    if (section.sourceUrl) manual.addParagraph(section.sourceUrl,{literalText:true});
    manual.addParagraph(section.lessonGuide.overview);
    const models = section.lessonGuide.models;
    const headings = models ? fivePartHeadings : fourPartHeadings;
    const canPractice = ['student','admin'].includes(viewer.role);
    const modelPractice = models && canPractice ? await modelQuestions(db,section) : new Map();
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

import { DocxDocument, sanitizeDocxFileName } from './docx-builder.mjs';
import { findManualNodeById, getPublicCatalogPayload, SUBJECT_ORDER } from './manual-catalog.mjs';
import { displayOptions, QBANK_MOTHER_SQL, QBANK_USABLE_SQL } from './qbank-library.mjs';
import { enforceSceneScope, loadSceneAccount } from './scene-routing.mjs';
import { knowledgeChapterGroup, knowledgeTitle, resolveKnowledgeBook } from './knowledge-curriculum.mjs';
import { pinholeCardDetails } from './knowledge-pinhole-card.mjs';
import { appendKnowledgeStudyGuide, fingerprintKnowledgeMother, matchesKnowledgeQuestionStem,
  normalizeKnowledgeSupplement, safeKnowledgeSvg } from './knowledge-study-guide.mjs';
import { containsEnglishAudio, ENGLISH_WRITTEN_QUESTION_SQL } from './src/english-written-scope.mjs';
import { membershipAllows } from './src/membership-api.mjs';
import { countTextbookPractice, loadTextbookPlacements, loadTextbookPractice, loadTextbookSectionPractice } from './knowledge-textbook-tree.mjs';
import { hasCompleteTextbookDirectory, pendingSpring2027BookIds } from './knowledge-textbook-status.mjs';
import { legacyTextbookChapterName, matchLegacyTextbookSection } from './knowledge-legacy-textbook.mjs';
import {
  buildKnowledgeLessonManual, getKnowledgeQuestionSource, getKnowledgeSection, loadKnowledgeTextbookShelves,
  loadLegacyTextbookChapterQuestions, loadLessonPracticeReferences, loadPublishedKnowledgeLessons,
  loadPublishedKnowledgeLessonSummaries
} from './knowledge-lesson-guides.mjs';

export const KNOWLEDGE_MANUAL_TYPE = 'kb_chapter_manual';
const RELEASE = '2026.12.03-kb.4';
const STAGES = [
  { key: 'senior', title: '高中' },
  { key: 'junior', title: '初中' }
];
const JUNIOR_CORE_SUBJECTS = new Set(['cn', 'math', 'en', 'phys', 'chem']);
const CATEGORIES = ['核心概念', '二级结论', '答题模板', '易错雷区', '图解模型'];
const SAFE_ID = /^[A-Za-z0-9_:-]{1,128}$/;
const LISTENING = /听力|听说考试|\blistening\s+(?:test|comprehension|practice)\b/i;
const EMPTY_STATE = Object.freeze({ mastered: false, review: false, note: '' });
const QUESTION_LIMIT = 120;
const CATALOG = getPublicCatalogPayload();
const SEARCH_TOPICS = {
  原因: ['原因', '成因', '缘由', '背景'],
  作用: ['作用', '意义', '功能', '影响'],
  措施: ['措施', '对策', '建议', '治理'],
  特点: ['特点', '特征', '表现'],
  比较: ['比较', '对比', '异同'],
  过程: ['过程', '传导', '步骤']
};

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function stageSubjects(stage) {
  return SUBJECT_ORDER[stage].filter(subject => stage === 'senior' || JUNIOR_CORE_SUBJECTS.has(subject.key));
}

function param(input, name) {
  const value = input instanceof URLSearchParams ? input.get(name) : input?.[name];
  return typeof value === 'string' ? value.trim() : '';
}

function numberParam(input, min, max, fallback) {
  const int = Number(input || fallback);
  return Number.isInteger(int) ? Math.min(max, Math.max(min, int)) : fallback;
}

function readFilters(input) {
  const stage = param(input, 'stage').replace(/^all$/, '');
  const subjectKey = (param(input, 'subjectKey') || param(input, 'subject')).replace(/^all$/, '');
  const bookId = (param(input, 'bookId') || param(input, 'volumeId')).replace(/^all$/, '');
  const chapterId = param(input, 'chapterId').replace(/^all$/, '');
  const sectionId = param(input, 'sectionId').replace(/^all$/, '');
  const nodeId = param(input, 'nodeId');
  const categories = (param(input, 'category') || param(input, 'tag')).split(',').map(value => value.trim()).filter(Boolean);
  const state = param(input, 'state');
  const query = normalized(param(input, 'q').slice(0, 120));
  if (stage && !STAGES.some(entry => entry.key === stage)) fail(400, 'invalid_stage', '请选择有效学段。');
  if (subjectKey && !(stage ? stageSubjects(stage) : stageSubjects('senior')).some(entry => entry.key === subjectKey)) {
    fail(400, 'invalid_subject', '请选择当前学段的科目。');
  }
  if ([bookId, chapterId, sectionId, nodeId].some(value => value && !SAFE_ID.test(value))) {
    fail(400, 'invalid_knowledge_scope', '知识库目录选项无效。');
  }
  if (categories.some(category => !CATEGORIES.includes(category)) || (state && !['mastered', 'review'].includes(state))) {
    fail(400, 'invalid_knowledge_filter', '知识卡标签或学习状态无效。');
  }
  return { stage, subjectKey, bookId, chapterId, sectionId, nodeId, categories, state, query };
}

const scopeKey = (stage, subject) => `${stage}/${subject}`;
const chapterPrefix = id => /^(?:(?:senior|junior)_[a-z]+|junior_math_pep)_c\d+/.exec(id)?.[0];

function seedCatalog(directory) {
  for (const stage of STAGES) {
    for (const subject of stageSubjects(stage.key)) {
      const chapters = [];
      directory.subjectChapters.set(scopeKey(stage.key, subject.key), chapters);
      const rawChapters = CATALOG[stage.key]?.[subject.key]?.chapters || [];
      for (const chapter of rawChapters) {
        const resolved = {
          id: chapter.chapterId, title: knowledgeTitle(chapter.title), group: knowledgeTitle(chapter.group || ''), index: directory.chapters.size,
          stage: stage.key, subjectKey: subject.key
        };
        directory.chapters.set(resolved.id, resolved);
        chapters.push(resolved);
        for (const node of chapter.items) {
          directory.nodes.set(node.nodeId, { chapter: resolved, sortOrder: node.sortOrder, parentId: resolved.id });
          directory.qbankNodes.add(node.nodeId);
        }
        directory.qbankNodes.add(resolved.id);
      }
    }
  }
}

function findChapter(directory, nodeId) {
  let id = nodeId;
  const visited = new Set();
  while (id && !visited.has(id)) {
    visited.add(id);
    const chapter = directory.chapters.get(id) || directory.nodes.get(id)?.chapter;
    if (chapter) return chapter;
    id = directory.liveNodes.get(id)?.parentId;
  }
  return directory.chapters.get(chapterPrefix(nodeId));
}

function* ancestry(directory, nodeId) {
  const visited = new Set();
  const remaining = [nodeId];
  while (remaining.length) {
    const id = remaining.pop();
    if (!id || visited.has(id)) continue;
    visited.add(id);
    yield id;
    const live = directory.liveNodes.get(id)?.parentId;
    const shipped = directory.nodes.get(id)?.parentId;
    if (live) remaining.push(live);
    if (shipped) remaining.push(shipped);
    if (!live && !shipped && !directory.chapters.has(id)) remaining.push(chapterPrefix(id));
  }
}

function inSubtree(directory, nodeId, root) {
  for (const id of ancestry(directory, nodeId)) {
    if (id === root) return true;
  }
  return false;
}

function addQbankNodes(directory) {
  // The practice center also accepts legacy junior math and live descendants.
  for (const id of directory.liveNodes.keys()) {
    const row = directory.liveNodes.get(id);
    if (row.subjectKey === 'en' && LISTENING.test(row.title)) continue;
    const visited = new Set();
    for (let current = id; current && !visited.has(current); current = directory.liveNodes.get(current)?.parentId) {
      const legacy = /^junior_math_c\d+/.test(current) ? findManualNodeById(current) : null;
      if (directory.qbankNodes.has(current) || legacy?.nodeId === current || legacy?.chapterId === current) {
        directory.qbankNodes.add(id);
        break;
      }
      visited.add(current);
    }
  }
}

const directories = new WeakMap();

async function loadDirectory(db, { refresh = false } = {}) {
  const active = directories.get(db);
  if (!refresh && active?.expires > Date.now()) return active.directory;
  const directory = { nodes: new Map(), liveNodes: new Map(), subjectChapters: new Map(), chapters: new Map(), qbankNodes: new Set() };
  seedCatalog(directory);
  const { results } = await db.prepare('SELECT node_id, parent_id, sort_order, stage, subject_key, title FROM manual_nodes').all();
  for (const row of results || []) {
    directory.liveNodes.set(row.node_id, {
      parentId: row.parent_id,
      sortOrder: row.sort_order,
      stage: row.stage,
      subjectKey: row.subject_key,
      title: knowledgeTitle(row.title || '')
    });
  }
  addQbankNodes(directory);
  directories.set(db, { expires: Date.now() + 60_000, directory });
  return directory;
}

function refreshUnknownNodes(db, directory, rows) {
  const hasUnknown = rows.some(row => row?.node_id && !directory.nodes.has(row.node_id)
    && !directory.chapters.has(row.node_id) && !directory.liveNodes.has(row.node_id));
  return hasUnknown ? loadDirectory(db, { refresh: true }) : directory;
}

function normalized(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function searchTerms(query) {
  return query.split(' ').filter(Boolean).map(term => {
    const type = /^([\p{Script=Han}]{2})(?:类(?:题)?|题)$/u.exec(term)?.[1];
    return type && SEARCH_TOPICS[type] || [term];
  });
}

function cardCategory(row) {
  if (CATEGORIES.includes(row.category)) return row.category;
  if (/模板|设问原理|材料大题|读后续写|应用文/.test(row.category)) return '答题模板';
  if (/易错|陷阱/.test(row.category)) return '易错雷区';
  if (/二级|推导/.test(row.category)) return '二级结论';
  if (row.svg_diagram || /模型|图像|判读|因果链|工艺流程/.test(row.category)) return '图解模型';
  return '核心概念';
}

function isListeningCard(row, directory) {
  if (row.subject_key !== 'en') return false;
  for (const id of ancestry(directory, row.node_id)) {
    if (LISTENING.test(directory.liveNodes.get(id)?.title || '')) return true;
  }
  return LISTENING.test([row.title, row.category, row.plain_definition].join(' '));
}

function withMetadata(directory, row) {
  if (!row || isListeningCard(row, directory)) return null;
  const legacyChapter = findChapter(directory, row.node_id);
  const metadata = { ...row, title: knowledgeTitle(row.title), label: cardCategory(row) };
  if (row.placement && (!legacyChapter || legacyChapter.stage === row.placement.chapter.stage)) {
    return { ...metadata, ...row.placement, textbook_ref: row.placement.textbookRef, legacyChapter };
  }
  if (!legacyChapter || legacyChapter.subjectKey !== row.subject_key) return null;
  const node = directory.nodes.get(row.node_id) || directory.liveNodes.get(row.node_id);
  return { ...metadata, chapter: legacyChapter, book: resolveKnowledgeBook(legacyChapter, row.textbook_ref), sortOrder: node?.sortOrder || 0 };
}

function canonicalLegacyBookId(stage, subjectKey, title) {
  return resolveKnowledgeBook({ stage, subjectKey, group: title }).id;
}

async function resolveLegacyBookAlias(db, bookId) {
  if (!bookId || !bookId.startsWith('kbbook_')) return '';
  try {
    const row = await db.prepare('SELECT stage, subject_key, title FROM knowledge_textbook_books WHERE book_id = ?')
      .bind(bookId).first();
    return row ? canonicalLegacyBookId(row.stage, row.subject_key, row.title) : '';
  } catch (error) {
    if (/no such table: (?:main\.)?knowledge_textbook_books/i.test(error.message)) return '';
    throw error;
  }
}

function filterMetadata(row, filters, directory) {
  const { chapter } = row;
  return (!filters.stage || chapter.stage === filters.stage)
    && (!filters.subjectKey || chapter.subjectKey === filters.subjectKey)
    && (!filters.bookId || row.book.id === filters.bookId || (filters.legacyBookId && row.book.id === filters.legacyBookId))
    && (!filters.chapterId || chapter.id === filters.chapterId)
    && (!filters.sectionId || row.section?.id === filters.sectionId)
    && (!filters.nodeId || inSubtree(directory, row.node_id, filters.nodeId))
    && (!filters.categories.length || filters.categories.includes(row.label));
}

export async function getKnowledgeViewer(db, identity, membershipAccess = identity?.membershipAccess) {
  const deepAccess = ['student', 'teacher', 'admin'].includes(identity?.role) && !identity?.trial;
  const account = deepAccess && identity.role === 'student' ? await loadSceneAccount(db, identity.studentId) : null;
  const ownerId = deepAccess && !identity.shared ? identity.accountId || identity.studentId : '';
  return {
    deepAccess, ownerId, account, role: identity?.role, membershipAccess,
    gradeBand: identity?.gradeBand || '', membershipStatus: identity?.membershipStatus || ''
  };
}

function cardMembershipAllows(viewer, grant, stage, subjectKey) {
  if (membershipAllows(grant, knowledgeContentStage(viewer, stage), subjectKey)) return true;
  if (stage === 'senior') {
    return membershipAllows(grant, 'senior', subjectKey) || membershipAllows(grant, 'art', subjectKey);
  }
  return false;
}

function cardAccessStatus(viewer, row) {
  if (!viewer.deepAccess) {
    if (['parent', 'market'].includes(viewer.role)) return { scope: null, accessReason: 'role_catalog_only' };
    if (viewer.membershipStatus === 'archived') return { scope: null, accessReason: 'membership_archived' };
    if (!viewer.role && !viewer.actorRole) return { scope: null, accessReason: 'login_required' };
    return { scope: null, accessReason: 'membership_required' };
  }
  const { stage, subjectKey } = row.chapter;
  const grant = viewer.role === 'student' ? viewer.membershipAccess : null;
  if (row.section && grant && (!grant.premium || !cardMembershipAllows(viewer, grant, stage, subjectKey))) {
    return { scope: null, accessReason: grant.premium ? 'membership_scope_required' : 'membership_required' };
  }
  try {
    return {
      scope: enforceSceneScope(viewer.account, stage, subjectKey, { bridge: Boolean(!row.section || row.legacyChapter), nodeId: row.node_id }),
      accessReason: ''
    };
  } catch (error) {
    if (error.status !== 403) throw error;
    return { scope: null, accessReason: error.code === 'stage_not_allowed' ? 'stage_locked' : 'subject_not_bound' };
  }
}

function cardAccess(viewer, row) {
  return cardAccessStatus(viewer, row).scope;
}

function knowledgeContentStage(viewer, stage) {
  if (stage !== 'senior') return stage;
  if (viewer.contentStage === 'art' || viewer.gradeBand === 'art' ||
      viewer.account?.stage === 'art_culture' || viewer.account?.learnerCategory === 'art_full') {
    return 'art';
  }
  return stage;
}

function readState(row) {
  return row ? { mastered: Boolean(row.mastered), review: Boolean(row.review), note: row.note || '' } : EMPTY_STATE;
}

function cardSummary(row, scope, state, locator) {
  const { chapter } = row;
  const textbookPath = locator?.textbookPath || (row.section ? {
    edition: row.book.edition, volume: row.book.title, chapter: chapter.title, section: row.section.title
  } : null);
  return {
    kbId: row.kb_id, nodeId: row.node_id, stage: chapter.stage, subjectKey: chapter.subjectKey,
    bookId: row.book.id, bookTitle: row.book.title, chapterId: chapter.id, chapterTitle: chapter.title,
    ...(row.section ? {
      sectionId: row.section.id, sectionTitle: row.section.title
    } : {}),
    ...(textbookPath ? { textbookPath: { ...textbookPath, concept: row.title } } : {}),
    title: row.title, category: row.label, topicLabel: row.category, plainDefinition: row.plain_definition,
    textbookRef: locator?.textbookRef || row.textbook_ref,
    deepAccess: Boolean(scope), state: readState(state)
  };
}

function compareCards(a, b) {
  if (a.section && b.section) {
    return a.book.order - b.book.order || a.chapter.index - b.chapter.index || a.section.index - b.section.index
      || a.sortOrder - b.sortOrder || a.kb_id.localeCompare(b.kb_id);
  }
  if (a.section || b.section) return a.section ? -1 : 1;
  return a.chapter.index - b.chapter.index || a.sortOrder - b.sortOrder || a.kb_id.localeCompare(b.kb_id);
}

function parseComparison(raw) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : value ? [value] : [];
  } catch (_) {
    return raw ? [raw] : [];
  }
}

function deepFields(row, supplement, locator) {
  const enhanced = supplement || pinholeCardDetails(row);
  const studyGuide = locator && enhanced?.studyGuide ? { ...enhanced.studyGuide,
    foundation: { ...enhanced.studyGuide.foundation, referenceNote: '' } } : null;
  return {
    textbookRef: row.textbook_ref, formulaOrTemplate: row.formula_or_template,
    trapComparison: parseComparison(row.trap_comparison),
    sourceUrl: /^https:\/\//i.test(row.source_url || '') ? row.source_url : '',
    ...enhanced,
    ...(enhanced ? { canExportStudyGuide: true } : {}),
    svgDiagram: safeKnowledgeSvg(enhanced?.svgDiagram ?? row.svg_diagram),
    ...(locator ? { textbookRef: locator.textbookRef, sourceUrl: locator.sourceUrl } : {}),
    ...(studyGuide ? { studyGuide } : {})
  };
}

const scopeNodeKey = (stage,subject,nodeId) => stage + '/' + subject + '/' + nodeId;

async function lessonLocators(db, rows) {
  const nodeIds = [...new Set(rows.map(row => row.node_id).filter(Boolean))];
  if (!nodeIds.length) return new Map();
  let links;
  try {
    ({results: links = []} = await db.prepare(`SELECT l.node_id,l.section_id,l.topic_id,m.stage,m.subject_key
      FROM knowledge_lesson_node_links l JOIN manual_nodes m ON m.node_id=l.node_id
      WHERE l.node_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(nodeIds)).all());
  } catch (error) {
    if (/no such table: (?:main\.)?knowledge_lesson_node_links/i.test(error.message)) return new Map();
    throw error;
  }
  if (!links.length) return new Map();
  const lessons = await loadPublishedKnowledgeLessons(db,{sectionIds:[...new Set(links.map(link => link.section_id))]});
  const sections = new Map(lessons.map(section => [section.id,section]));
  const matches = new Map();
  for (const link of links) {
    const section = sections.get(link.section_id);
    if (!section || section.stage !== link.stage || section.subjectKey !== link.subject_key ||
        !section.lessonGuide.topics.some(topic => topic.id === link.topic_id)) continue;
    const key = scopeNodeKey(link.stage,link.subject_key,link.node_id);
    if (!matches.has(key)) matches.set(key,new Map());
    matches.get(key).set(section.id,section);
  }
  return new Map(rows.flatMap(row => {
    const valid = matches.get(scopeNodeKey(row.chapter.stage,row.subject_key,row.node_id));
    if (valid?.size !== 1) return [];
    const {textbookPath,sourceUrl} = valid.values().next().value;
    const textbookRef = [textbookPath.edition,textbookPath.volume,textbookPath.chapter,textbookPath.section].join(' · ');
    return [[row.kb_id,{textbookRef,textbookPath,sourceUrl}]];
  }));
}

const NON_EXAM_SOURCE = /原创|改编|重构|变式|模拟|仿真|押题|预测|\b(?:generated|synthetic|mock(?:[\s_-]*exam|[\s_-]*test)?)\b/iu;

async function normalizePublishedSupplement(data, row) {
  const linked = Boolean(data.mother_q_id);
  if (linked && (data.stage !== row.chapter.stage ||
      NON_EXAM_SOURCE.test([data.source_file_name, data.paper_region].join(' ')))) return null;
  if (!linked && !row.section) return null;
  try {
    const { kbId: _id, ...supplement } = normalizeKnowledgeSupplement({
      kbId: data.kb_id, textbookRef: data.textbook_ref,
      sourceUrl: data.source_url || row.section?.sourceUrl || row.book.sourceUrl,
      motherQuestionId: data.mother_q_id, motherSourceRef: data.mother_source_ref, motherSourceUrl: data.mother_source_url,
      svgDiagram: data.svg_diagram, studyGuide: JSON.parse(data.study_guide_json)
    }, { subjectKey: row.subject_key });
    if (linked) {
      if (!matchesKnowledgeQuestionStem(supplement.studyGuide.example.stem, data.stem_text) ||
          data.mother_fingerprint !== await fingerprintKnowledgeMother(data)) return null;
      const parsedOptions = JSON.parse(data.options_json || '[]');
      const options = Array.isArray(parsedOptions) ? displayOptions(parsedOptions) : [];
      if (row.subject_key === 'en' && options.some(containsEnglishAudio)) return null;
      supplement.studyGuide.example = { ...supplement.studyGuide.example, stem: data.stem_text, options };
    }
    return {
      ...supplement, plainDefinition: supplement.studyGuide.foundation.principle,
      formulaOrTemplate: supplement.studyGuide.methods.formula || supplement.studyGuide.methods.explanation,
      trapComparison: supplement.studyGuide.pitfalls
    };
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) return null;
    throw error;
  }
}

async function publishedKnowledgeSupplements(db, rows, viewer) {
  const membership = viewer.role === 'student' ? viewer.membershipAccess : null;
  const eligible = rows.filter(row => (row.section || !pinholeCardDetails(row)) &&
    (!membership || (membership.premium && membershipAllows(membership, knowledgeContentStage(viewer, row.chapter.stage), row.subject_key))));
  if (!eligible.length) return new Map();
  const byId = new Map(eligible.map(row => [row.kb_id, row]));
  let results;
  try {
    ({ results = [] } = await db.prepare(`SELECT s.*,q.q_id,q.stage,q.subject_key,q.manual_node_id,q.question_type,
        q.stem_text,q.options_json,q.answer_text,q.source_file_name,q.paper_year,q.paper_region,q.diagram_svg,q.image_url
      FROM knowledge_card_supplements s JOIN knowledge_base k ON k.kb_id=s.kb_id
      LEFT JOIN question_bank q ON q.q_id=s.mother_q_id AND q.manual_node_id=k.node_id AND q.subject_key=k.subject_key
      WHERE s.review_status='approved' AND s.kb_id IN (SELECT value FROM json_each(?))
        AND (s.mother_q_id IS NULL OR (q.review_status IN ('approved','verified') AND q.is_variant=0
          AND ${QBANK_USABLE_SQL} AND ${ENGLISH_WRITTEN_QUESTION_SQL}))`)
      .bind(JSON.stringify([...byId.keys()])).all());
  } catch (error) {
    if (/no such table: (?:main\.)?knowledge_card_supplements/i.test(error.message)) return new Map();
    throw error;
  }
  const published = await Promise.all(results.map(async data =>
    [data.kb_id, await normalizePublishedSupplement(data, byId.get(data.kb_id))]));
  return new Map(published.filter(([, supplement]) => supplement));
}

async function loadRows(db, filters, { full = false, search = false, handbook = false, forCatalog = false } = {}) {
  const stage = filters.stage;
  const queryPlacements = () => loadTextbookPlacements(db, filters);
  let placements;
  if (!stage && !filters.sectionId) {
    const projection = forCatalog
      ? `k.kb_id, k.subject_key, k.node_id, k.category, k.title,
         CASE WHEN k.subject_key = 'en' THEN k.plain_definition ELSE '' END AS plain_definition,
         k.textbook_ref, COALESCE(length(k.svg_diagram), 0) AS svg_diagram`
      : `k.kb_id, k.subject_key, k.node_id, k.category, k.title, k.plain_definition, k.textbook_ref,
         COALESCE(length(k.svg_diagram), 0) AS svg_diagram
         ${search || handbook ? ', k.formula_or_template' : ''}
         ${search ? ', k.trap_comparison' : ''}`;
    const sqlScope = [];
    const binds = [];
    if (filters.subjectKey) {
      sqlScope.push('k.subject_key = ?');
      binds.push(filters.subjectKey);
    }
    const [loadedPlacements, { results = [] }] = await Promise.all([
      queryPlacements(),
      db.prepare(`SELECT ${full ? 'k.*' : projection} FROM knowledge_base k
        ${sqlScope.length ? 'WHERE ' + sqlScope.join(' AND ') : ''}`).bind(...binds).all()
    ]);
    placements = loadedPlacements;
    return results.map(row => ({ ...row, placement: placements.get(row.kb_id) }));
  }
  placements = await queryPlacements();
  const sqlScope = [];
  const binds = [];
  if (stage) {
    sqlScope.push('(m.stage = ? OR (m.stage IS NULL AND k.node_id GLOB ?) OR k.kb_id IN (SELECT value FROM json_each(?)))');
    binds.push(stage, `${stage}_*`, JSON.stringify([...placements.keys()]));
  }
  if (filters.subjectKey) {
    sqlScope.push('k.subject_key = ?');
    binds.push(filters.subjectKey);
  }
  if (filters.sectionId) {
    if (!placements.size) return [];
    sqlScope.push('k.kb_id IN (SELECT value FROM json_each(?))');
    binds.push(JSON.stringify([...placements.keys()]));
  }
  const projection = full ? 'k.*'
    : `k.kb_id, k.subject_key, k.node_id, k.category, k.title, k.plain_definition, k.textbook_ref,
       COALESCE(length(k.svg_diagram), 0) AS svg_diagram
       ${search || handbook ? ', k.formula_or_template' : ''}
       ${search ? ', k.trap_comparison' : ''}`;
  const { results = [] } = await db.prepare(`SELECT ${projection} FROM knowledge_base k
    ${stage ? 'LEFT JOIN manual_nodes m ON m.node_id = k.node_id' : ''}
    ${sqlScope.length ? 'WHERE ' + sqlScope.join(' AND ') : ''}`).bind(...binds).all();
  return results.map(row => ({ ...row, placement: placements.get(row.kb_id) }));
}

async function loadStates(db, viewer) {
  if (!viewer.ownerId) return new Map();
  const { results } = await db.prepare('SELECT kb_id, mastered, review, note FROM knowledge_card_state WHERE owner_id = ?')
    .bind(viewer.ownerId).all();
  return new Map((results || []).map(row => [row.kb_id, row]));
}

const allFilters = () => readFilters({});

export async function listKnowledgeCards(db, viewer, input) {
  const baseFilters = readFilters(input);
  const legacyBookId = await resolveLegacyBookAlias(db, baseFilters.bookId);
  const filters = legacyBookId ? { ...baseFilters, legacyBookId } : baseFilters;
  const offset = numberParam(param(input, 'offset'), 0, 99999, 0);
  const limit = numberParam(param(input, 'limit'), 1, 120, 36);
  const handbook = viewer.deepAccess && filters.categories.some(label => ['二级结论', '答题模板'].includes(label));
  const [cachedDirectory, rows, states] = await Promise.all([
    loadDirectory(db), loadRows(db, filters, { search: filters.query && viewer.deepAccess, handbook }), loadStates(db, viewer)
  ]);
  const directory = await refreshUnknownNodes(db, cachedDirectory, rows);
  const q = searchTerms(filters.query);
  const selected = [];
  for (const item of rows) {
    const row = withMetadata(directory, item);
    if (!row || !filterMetadata(row, filters, directory)) continue;
    const scope = cardAccess(viewer, row);
    const state = scope && states.get(row.kb_id);
    if (filters.state && !state?.[filters.state]) continue;
    if (q.length) {
      const fields = [row.title, row.category, row.plain_definition, row.label, row.chapter.title, row.book.title, row.section?.title, row.book.edition];
      if (scope) fields.push(row.textbook_ref, row.formula_or_template, row.trap_comparison);
      const haystack = normalized(fields.join(' '));
      if (!q.every(aliases => aliases.some(term => haystack.includes(term)))) continue;
    }
    selected.push({ row, scope, state });
  }
  selected.sort((a, b) => compareCards(a.row, b.row));
  const page = selected.slice(offset,offset+limit);
  const locators = await lessonLocators(db,page.map(item => item.row));
  return {
    ok: true, total: selected.length, offset, limit, deepAccess: viewer.deepAccess,
    cards: page.map(({ row, scope, state }) => ({
      ...cardSummary(row, scope, state, locators.get(row.kb_id)),
      ...(scope && handbook ? { formulaOrTemplate: row.formula_or_template } : {})
    }))
  };
}

const MOTHER_WHERE = `${QBANK_USABLE_SQL} AND ${QBANK_MOTHER_SQL}
  AND (q.subject_key <> 'en' OR (COALESCE(q.listening_audio_url, '') = '' AND COALESCE(q.listening_script, '') = ''))`;

function chapterCoverage(chapters) {
  const coveredChapters = chapters.filter(chapter => chapter.cardCount > 0).length;
  const totalChapters = chapters.length;
  return { coveredChapters, totalChapters, coverage: totalChapters ? coveredChapters / totalChapters : 0 };
}

function increment(map, key, count = 1) {
  map.set(key, (map.get(key) || 0) + count);
}

function addPlacement(placements, key, book) {
  if (!placements.has(key)) placements.set(key, new Map());
  placements.get(key).set(book.id, book);
}

function ensureCuratedSection(curated,stage,subjectKey,book,chapter,section) {
  const key = scopeKey(stage,subjectKey);
  if (!curated.has(key)) curated.set(key,new Map());
  const books = curated.get(key);
  if (!books.has(book.id)) books.set(book.id,{...book,chapters:new Map()});
  const chapters = books.get(book.id).chapters;
  if (!chapters.has(chapter.id)) chapters.set(chapter.id,{...chapter,sections:new Map(),questions:new Set()});
  const chapterEntry = chapters.get(chapter.id);
  if (!chapterEntry.sections.has(section.id)) chapterEntry.sections.set(section.id,{
    ...section,cardCount:0,masteredCount:0,questions:new Set()
  });
  return {chapter:chapterEntry,section:chapterEntry.sections.get(section.id)};
}

function officialTextbookBook(book, volumes, stageKey, subjectKey) {
  const compatibleBook = volumes.get(book.id);
  const legacyId = canonicalLegacyBookId(stageKey, subjectKey, book.title);
  const legacyBook = compatibleBook || legacyId === book.id ? null : volumes.get(legacyId);
  const chapters = [...book.chapters.values()].map(chapter => {
    const stats = compatibleBook?.chapters.find(item => item.id === chapter.id);
    const sections = chapter.sections.map(section => {
      const scoped = stats?.sections.find(item => item.id === section.id);
      return { ...section, cardCount:0,relatedQuestionCount:0,...scoped };
    });
    const lessonGuideCount = sections.filter(section => section.lessonGuideAvailable).length;
    return { ...chapter, cardCount:stats?.cardCount || 0,relatedQuestionCount:stats?.relatedQuestionCount || 0,
      sections,lessonGuideCount,lessonGuideAvailable:lessonGuideCount > 0 };
  });
  const {id,title,edition,sourceUrl} = book;
  const sectionCount = chapters.reduce((sum, chapter) => sum + chapter.sections.length, 0);
  const complete = hasCompleteTextbookDirectory(id,chapters.length,sectionCount);
  const curatedCardCount = chapters.reduce((sum,chapter) => sum+chapter.cardCount,0);
  const legacyCardCount = (legacyBook?.chapters || []).reduce((sum, chapter) => sum + (chapter.cardCount || 0), 0);
  const legacyQuestionCount = legacyBook?.questionCount ?? (legacyBook?.chapters || []).reduce((sum, chapter) => sum + (chapter.relatedQuestionCount || 0), 0);
  return {id,title,edition,sourceUrl,chapters, ...chapterCoverage(chapters),
    chapterVerification:complete ? 'complete' : chapters.length ? 'partial' : 'unverified',
    ...(pendingSpring2027BookIds.includes(id) ? {publicationStatus:'pending_2027_spring'} : {}),
    cardCount:curatedCardCount || legacyCardCount,
    lessonGuideCount:chapters.reduce((sum,chapter) => sum+chapter.lessonGuideCount,0),
    relatedQuestionCount:compatibleBook?.questionCount ?? legacyQuestionCount};
}

export async function getBaseKnowledgeCatalog(db, input) {
  const filters = readFilters(input);
  const [cachedDirectory, rows, questionCounts, shelves, lessonRows] = await Promise.all([
    loadDirectory(db), loadRows(db, allFilters(), { forCatalog: true }),
    db.prepare(`SELECT q.stage, q.subject_key, q.manual_node_id, count(*) AS total
      FROM question_bank q WHERE ${MOTHER_WHERE} GROUP BY q.stage, q.subject_key, q.manual_node_id`).all(),
    loadKnowledgeTextbookShelves(db), loadPublishedKnowledgeLessonSummaries(db)
  ]);
  const directory = await refreshUnknownNodes(db, cachedDirectory, rows);
  const cardCounts = new Map();
  const chapterBooks = new Map();
  const nodeBooks = new Map();
  const curated = new Map();
  const curatedCards = new Map();
  const curatedLessons = new Map();
  for (const lesson of lessonRows) {
    const book = shelves.get(scopeKey(lesson.stage,lesson.subjectKey))?.get(lesson.bookId);
    const chapter = book?.chapters.get(lesson.chapterId);
    const definition = chapter?.sections.find(item => item.id === lesson.id);
    if (!definition) continue;
    const placement = ensureCuratedSection(curated,lesson.stage,lesson.subjectKey,book,chapter,definition);
    placement.section.lessonGuideAvailable = true;
    curatedLessons.set(lesson.id,placement);
  }
  const catalogCardMeta = new Map();
  for (const item of rows) {
    const row = withMetadata(directory, item);
    if (!row) continue;
    catalogCardMeta.set(row.kb_id, {
      stage: row.chapter.stage, subjectKey: row.chapter.subjectKey,
      section: Boolean(row.section), legacyChapter: Boolean(row.legacyChapter), nodeId: row.node_id
    });
    if (row.section) {
      const {chapter,section} = ensureCuratedSection(curated,row.chapter.stage,row.chapter.subjectKey,row.book,row.chapter,row.section);
      section.cardCount++;
      curatedCards.set(row.kb_id, { row, chapter, section });
    } else {
      addPlacement(chapterBooks, row.chapter.id, row.book);
      addPlacement(nodeBooks, row.node_id, row.book);
      increment(cardCounts, row.chapter.id);
      increment(cardCounts, `${row.chapter.id}/${row.book.id}`);
    }
  }
  const [authoredLinks, lessonLinks] = await Promise.all([
    countTextbookPractice(db,[...curatedCards.values()].map(card => card.row)),
    loadLessonPracticeReferences(db,lessonRows)
  ]);
  for (const link of lessonLinks) {
    const placement = curatedLessons.get(link.section_id);
    if (!placement) continue;
    placement.chapter.questions.add(link.q_id);
    placement.section.questions.add(link.q_id);
  }
  for (const link of authoredLinks) {
    const placement = curatedCards.get(link.kb_id);
    if (!placement || link.stage !== placement.row.chapter.stage || link.subject_key !== placement.row.subject_key) continue;
    placement.chapter.questions.add(link.q_id);
    placement.section.questions.add(link.q_id);
  }

  const directlyLinkedNodes = new Set();
  const countsByNode = [];
  for (const row of questionCounts.results || []) {
    const id = row.manual_node_id;
    if (!id || !directory.qbankNodes.has(id)) continue;
    const chapter = findChapter(directory, id);
    if (!chapter || chapter.stage !== row.stage || chapter.subjectKey !== row.subject_key) continue;
    const matches = new Set();
    const ancestors = [...ancestry(directory, id)];
    for (const ancestor of ancestors) {
      if (!nodeBooks.has(ancestor)) continue;
      directlyLinkedNodes.add(ancestor);
      for (const book of nodeBooks.get(ancestor).values()) matches.add(book.id);
    }
    countsByNode.push({ chapterId: chapter.id, matches, total: row.total, inChapterTree: ancestors.includes(chapter.id) });
  }
  const fallbackBooks = new Map();
  for (const [nodeId, books] of nodeBooks) {
    if (directlyLinkedNodes.has(nodeId)) continue;
    const chapter = findChapter(directory, nodeId);
    for (const book of books.values()) addPlacement(fallbackBooks, chapter.id, book);
  }
  const linkedCounts = new Map();
  for (const { chapterId, matches, total, inChapterTree } of countsByNode) {
    if (inChapterTree) {
      for (const book of fallbackBooks.get(chapterId)?.values() || []) matches.add(book.id);
    }
    if (matches.size) increment(linkedCounts, chapterId, total);
    for (const bookId of matches) increment(linkedCounts, `${chapterId}/${bookId}`, total);
  }
  const chapterStats = (chapter, bookId = '') => {
    const key = bookId ? `${chapter.id}/${bookId}` : chapter.id;
    const chapterGroup = knowledgeChapterGroup(bookId, chapter.title);
    return {
      id: chapter.id, title: chapter.title, ...(chapterGroup ? { chapterGroup } : {}), cardCount: cardCounts.get(key) || 0,
      relatedQuestionCount: linkedCounts.get(key) || 0
    };
  };
  const sum = (entries, key) => entries.reduce((total, entry) => total + (entry[key] || 0), 0);
  const selectedChapters = [];
  const stages = STAGES.map(stage => {
    const stageChapters = [];
    const subjects = stageSubjects(stage.key).map(subject => {
      const volumes = new Map();
      const selectedScope = scopeKey(stage.key,subject.key);
      const curatedVolumes = curated.get(selectedScope);
      const chapters = directory.subjectChapters.get(selectedScope)
        .filter(chapter => !curatedVolumes || cardCounts.has(chapter.id)).map(chapter => {
        for (const book of chapterBooks.get(chapter.id)?.values() || [resolveKnowledgeBook(chapter)]) {
          if (!volumes.has(book.id)) volumes.set(book.id, { ...book, chapters: [] });
          volumes.get(book.id).chapters.push(chapterStats(chapter, book.id));
        }
        return chapterStats(chapter);
      });
      for (const { chapters: placements, ...book } of curatedVolumes?.values() || []) {
        const bookQuestions = new Set();
        const authored = [...placements.values()].sort((a,b) => a.index-b.index || a.id.localeCompare(b.id))
          .map(({ sections, questions, id, title, index }) => {
            for (const question of questions) bookQuestions.add(question);
            const orderedSections = [...sections.values()].sort((a,b) => a.index-b.index || a.id.localeCompare(b.id))
              .map(({ questions: sectionQuestions, ...section }) => ({ ...section, relatedQuestionCount: sectionQuestions.size }));
            const lessonGuideCount = orderedSections.filter(section => section.lessonGuideAvailable).length;
            return { id, title, index, cardCount: sum(orderedSections,'cardCount'),
              relatedQuestionCount: questions.size, sections: orderedSections,
              ...(lessonGuideCount ? {lessonGuideCount,lessonGuideAvailable:true} : {}) };
          });
        volumes.set(book.id, { ...book, chapters: authored, questionCount: bookQuestions.size });
        chapters.push(...authored);
      }
      const books = [...volumes.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
        .map(({ id, title, edition, sourceUrl, chapters: rows, questionCount }) => ({
          id, title, ...(edition ? { edition, sourceUrl } : {}), chapters: rows, ...chapterCoverage(rows),
          cardCount: sum(rows, 'cardCount'), relatedQuestionCount: questionCount ?? sum(rows, 'relatedQuestionCount')
        }));
      if ((!filters.stage || filters.stage === stage.key) && (!filters.subjectKey || filters.subjectKey === subject.key)) {
        const shelfBook = filters.bookId ? shelves.get(selectedScope)?.get(filters.bookId) : null;
        const selectedVol = filters.bookId ? (volumes.get(filters.bookId) || (shelfBook && volumes.get(canonicalLegacyBookId(stage.key, subject.key, shelfBook.title)))) : null;
        const rows = filters.bookId ? selectedVol?.chapters || [] : chapters;
        const matchingChapters = rows.filter(chapter => !filters.chapterId || filters.chapterId === chapter.id);
        selectedChapters.push(...(filters.sectionId
          ? matchingChapters.flatMap(chapter => (chapter.sections || []).filter(section => section.id === filters.sectionId))
          : matchingChapters));
      }
      const textbookBooks = [...(shelves.get(selectedScope)?.values() || [])].map(book => officialTextbookBook(book, volumes, stage.key, subject.key));
      stageChapters.push(...chapters);
      return {
        key: subject.key, title: subject.short, books, textbookBooks, ...chapterCoverage(chapters),
        cardCount: sum(chapters, 'cardCount'), relatedQuestionCount: sum(chapters, 'relatedQuestionCount')
      };
    });
    return {
      ...stage, subjects, cardCount: sum(stageChapters, 'cardCount'),
      relatedQuestionCount: sum(stageChapters, 'relatedQuestionCount'), ...chapterCoverage(stageChapters)
    };
  });
  return {
    catalog: {
      ok: true, version: RELEASE, stages, totalCards: sum(stages, 'cardCount'),
      masteredCount: 0, ...chapterCoverage(selectedChapters),
      relatedQuestionCount: sum(selectedChapters, 'relatedQuestionCount'),
      deepAccess: false, canSaveState: false, categories: CATEGORIES
    },
    cardMeta: catalogCardMeta
  };
}

export async function applyViewerKnowledgeCatalog(db, baseSnapshot, viewer) {
  const baseCatalog = baseSnapshot.catalog;
  if (!viewer?.deepAccess) return baseCatalog;
  let masteredCount = 0;
  if (viewer.ownerId) {
    const states = await loadStates(db, viewer);
    for (const [kbId, state] of states) {
      if (!state?.mastered) continue;
      const meta = baseSnapshot.cardMeta?.get(kbId);
      if (!meta) continue;
      const fakeRow = { node_id: meta.nodeId, chapter: { stage: meta.stage, subjectKey: meta.subjectKey }, section: meta.section, legacyChapter: meta.legacyChapter };
      if (cardAccess(viewer, fakeRow)) masteredCount++;
    }
  }
  return {
    ...baseCatalog,
    masteredCount,
    deepAccess: Boolean(viewer.deepAccess),
    canSaveState: Boolean(viewer.ownerId)
  };
}

export async function getKnowledgeCatalog(db, viewer, input) {
  const baseSnapshot = await getBaseKnowledgeCatalog(db, input);
  return applyViewerKnowledgeCatalog(db, baseSnapshot, viewer);
}

async function getCard(db, id) {
  if (!SAFE_ID.test(id)) fail(400, 'invalid_knowledge_card', '请选择有效的知识卡。');
  const [cachedDirectory, raw, placements] = await Promise.all([
    loadDirectory(db), db.prepare('SELECT * FROM knowledge_base WHERE kb_id = ?').bind(id).first(), loadTextbookPlacements(db, { kbId: id })
  ]);
  const directory = await refreshUnknownNodes(db, cachedDirectory, [raw]);
  const row = withMetadata(directory, raw && { ...raw, placement: placements.get(id) });
  if (!row) fail(404, 'knowledge_card_not_found', '未找到知识卡。');
  return { directory, row };
}

async function queryMothers(db, chapter, targetNode, nodeIds, offset) {
  if (!nodeIds.length) return { count: 0, questions: [] };
  const where = `q.stage = ? AND q.subject_key = ? AND ${MOTHER_WHERE}
    AND q.manual_node_id IN (SELECT value FROM json_each(?))`;
  const binds = [chapter.stage, chapter.subjectKey, JSON.stringify(nodeIds)];
  const [count, { results }] = await Promise.all([
    db.prepare(`SELECT count(*) AS total FROM question_bank q WHERE ${where}`).bind(...binds).first(),
    db.prepare(`SELECT q.q_id, q.manual_node_id, q.question_type, substr(q.stem_text, 1, 120) AS preview
      FROM question_bank q WHERE ${where}
      ORDER BY q.manual_node_id = ? DESC, q.q_id LIMIT ? OFFSET ?`)
      .bind(...binds, targetNode, QUESTION_LIMIT, offset).all()
  ]);
  return {
    count: Number(count?.total || 0), questions: (results || []).map(item => ({
      questionId: item.q_id, nodeId: item.manual_node_id, typeTag: item.question_type, stemPreview: item.preview
    }))
  };
}

async function linkedQuestions(db, directory, row, scope, offset) {
  if (row.section) {
    const explicit = await loadTextbookPractice(db, row, scope.allowedNodeIds, offset, QUESTION_LIMIT);
    if (explicit.count) return { ...explicit, nodeId: '', match: 'curated' };
    if (!row.legacyChapter) return { count: 0, questions: [], nodeId: '', match: 'none' };
  }
  const chapter = row.legacyChapter || row.chapter;
  const cardNode = row.node_id;
  const allowed = scope.allowedNodeIds ? new Set(scope.allowedNodeIds) : null;
  const eligible = [...directory.qbankNodes].filter(id => !allowed || allowed.has(id));
  const exactIds = eligible.filter(id => inSubtree(directory, id, cardNode));
  const exact = await queryMothers(db, chapter, cardNode, exactIds, offset);
  if (exact.count) return { ...exact, nodeId: cardNode, match: 'exact' };
  if (cardNode !== chapter.id) {
    const chapterIds = eligible.filter(id => inSubtree(directory, id, chapter.id));
    const fallback = await queryMothers(db, chapter, chapter.id, chapterIds, offset);
    if (fallback.count) return { ...fallback, nodeId: chapter.id, match: 'chapter' };
  }
  return { count: 0, questions: [], nodeId: '', match: 'none' };
}

async function legacySectionReferences(db,section) {
  const [candidates,references] = await Promise.all([
    db.prepare(`SELECT s.section_id AS id,s.title,c.chapter_id AS chapterId,c.title AS chapterTitle
      FROM knowledge_textbook_chapters c JOIN knowledge_textbook_sections s ON s.chapter_id=c.chapter_id
      WHERE c.book_id=?`).bind(section.bookId).all(),
    db.prepare(`SELECT k.kb_id,k.subject_key,k.node_id,k.category,k.title,k.plain_definition,k.textbook_ref,
        coalesce(length(k.svg_diagram),0) AS svg_diagram
      FROM knowledge_base k JOIN manual_nodes m ON m.node_id=k.node_id AND m.subject_key=k.subject_key
      WHERE m.stage=? AND k.subject_key=? AND trim(k.textbook_ref)<>''
        AND NOT EXISTS (SELECT 1 FROM knowledge_card_placements p WHERE p.kb_id=k.kb_id)`)
      .bind(section.stage,section.subjectKey).all()
  ]);
  const eligible = [];
  for (const row of references.results || []) {
    const match = matchLegacyTextbookSection(section,candidates.results || [],row.textbook_ref);
    if (match?.chapterId===section.chapterId) eligible.push({row,match});
  }
  return eligible;
}

async function loadSectionFallback(db,viewer,section,{offset,practiceAllowed}) {
  const filters = {...allFilters(),stage:section.stage,subjectKey:section.subjectKey,bookId:section.bookId,
    chapterId:section.chapterId,sectionId:section.id};
  const [rows,legacy] = await Promise.all([loadRows(db,filters),legacySectionReferences(db,section)]);
  if (!rows.length && !legacy.length) return {cards:[]};
  const [cachedDirectory,states] = await Promise.all([loadDirectory(db),loadStates(db,viewer)]);
  const directory = await refreshUnknownNodes(db,cachedDirectory,[...rows,...legacy.map(({row})=>row)]);
  const eligible = [];
  for (const item of rows) {
    const row = withMetadata(directory,item);
    if (!row || !filterMetadata(row,filters,directory)) continue;
    const scope = cardAccess(viewer,row);
    if (scope) eligible.push({row,scope});
  }
  eligible.sort((a,b) => compareCards(a.row,b.row));
  const cards = eligible.map(({row,scope}) => cardSummary(row,scope,states.get(row.kb_id),section));
  const chapterNodes = new Set();
  for (const {row:item,match} of legacy) {
    const row = withMetadata(directory,item);
    if (!row || row.chapter.stage!==section.stage || row.chapter.subjectKey!==section.subjectKey) continue;
    const scope = cardAccess(viewer,row);
    if (!scope) continue;
    if (match.id===section.id) {
      cards.push({
        ...cardSummary(row,scope,states.get(row.kb_id),section),bookId:section.bookId,bookTitle:section.bookTitle,
        chapterId:section.chapterId,chapterTitle:section.chapterTitle,sectionId:section.id,sectionTitle:section.title,
        association:'legacy_textbook_reference'
      });
    }
    const exactChapter = legacyTextbookChapterName(row.chapter.title)===legacyTextbookChapterName(section.chapterTitle);
    if (practiceAllowed && exactChapter && (!scope.allowedNodeIds || scope.allowedNodeIds.includes(row.node_id))) {
      chapterNodes.add(row.node_id);
    }
  }
  let practice = practiceAllowed && eligible.length ?
    await loadTextbookSectionPractice(db,section,eligible.map(({row,scope}) => ({
      kbId:row.kb_id,allowedNodeIds:scope.allowedNodeIds
    })),offset,QUESTION_LIMIT) : null;
  if (!practice?.count && chapterNodes.size) {
    practice = await loadLegacyTextbookChapterQuestions(db,section,[...chapterNodes],offset,QUESTION_LIMIT);
  }
  return {cards,practice};
}

export function getKnowledgeSectionDetail(db,viewer,input) {
  const filters = readFilters(input);
  return getKnowledgeSection(db,viewer,filters,{
    offset:numberParam(param(input,'questionOffset'),0,99999,0),
    loadFallback:(section,options) => loadSectionFallback(db,viewer,section,options)
  });
}

export function getKnowledgeQuestionReferences(db,viewer,input) {
  return getKnowledgeQuestionSource(db,viewer,param(input,'qId') || param(input,'questionId'),readFilters(input));
}

export async function getKnowledgeDetail(db, viewer, input) {
  const { directory, row } = await getCard(db, param(input, 'kbId'));
  const { scope, accessReason } = cardAccessStatus(viewer, row);
  const { stage, subjectKey } = row.chapter;
  const trial = !scope && Boolean(viewer.checkTrial) && (await viewer.checkTrial({
    stage: knowledgeContentStage(viewer, stage), subjectKey, module: 'knowledge_card', itemId: row.kb_id
  })) !== false;
  const practiceAllowed = Boolean(scope) && ['student', 'admin'].includes(viewer.role);
  const questionOffset = numberParam(param(input, 'questionOffset'), 0, 99999, 0);
  const [state, related, supplements, locators] = await Promise.all([
    scope && viewer.ownerId
      ? db.prepare('SELECT mastered, review, note FROM knowledge_card_state WHERE owner_id = ? AND kb_id = ?')
        .bind(viewer.ownerId, row.kb_id).first() : null,
    practiceAllowed ? linkedQuestions(db, directory, row, scope, questionOffset)
      : { count: 0, questions: [], nodeId: '', match: 'none' },
    scope || trial ? publishedKnowledgeSupplements(db, [row], trial ? {} : viewer) : new Map(),
    lessonLocators(db,[row])
  ]);
  const locator = locators.get(row.kb_id);
  const detail = scope || trial ? deepFields(row, supplements.get(row.kb_id), locator) : {};
  if (trial) {
    detail.sourceUrl = '';
    detail.canExportStudyGuide = false;
  }
  return {
    ok: true, card: { ...cardSummary(row, scope || trial, state, locator), ...detail },
    deepAccess: Boolean(scope || trial), ...(trial ? { trial: true } : {}),
    ...(scope || trial || !accessReason ? {} : { accessReason }),
    canSaveState: Boolean(scope && viewer.ownerId), practiceAllowed,
    practiceStage: practiceAllowed ? scope.stage : '', relatedQuestions: related.questions, relatedQuestionCount: related.count,
    relatedQuestionOffset: questionOffset,
    practice: { nodeId: related.nodeId, match: related.match, stage: practiceAllowed ? scope.stage : '' }
  };
}

export async function writeKnowledgeState(db, viewer, body) {
  if (!viewer.ownerId) fail(viewer.role ? 403 : 401, 'knowledge_login_required', '请登录个人账号后保存学习状态。');
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'invalid_knowledge_state', '学习状态格式无效。');
  const { kbId, mastered, review, note } = body;
  if ((mastered === undefined && review === undefined && note === undefined)
      || (mastered !== undefined && typeof mastered !== 'boolean')
      || (review !== undefined && typeof review !== 'boolean')
      || (note !== undefined && (typeof note !== 'string' || note.length > 3000 || note.includes('\0')))) {
    fail(400, 'invalid_knowledge_state', '请提交有效的标记，笔记最多 3000 字。');
  }
  const { row } = await getCard(db, typeof kbId === 'string' ? kbId.trim() : '');
  if (!cardAccess(viewer, row)) fail(403, 'knowledge_card_outside_scope', '当前账号可浏览知识卡目录。');
  const flags = [mastered === undefined ? null : Number(mastered), review === undefined ? null : Number(review)];
  const value = note?.replace(/\r\n?/g, '\n') ?? null;
  const state = await db.prepare(`
    INSERT INTO knowledge_card_state(owner_id, kb_id, mastered, review, note)
    VALUES (?1, ?2, COALESCE(?3, 0), COALESCE(?4, 0), COALESCE(?5, ''))
    ON CONFLICT(owner_id, kb_id) DO UPDATE SET
      mastered = COALESCE(?3, knowledge_card_state.mastered),
      review = COALESCE(?4, knowledge_card_state.review),
      note = COALESCE(?5, knowledge_card_state.note),
      updated_at = datetime('now')
    RETURNING mastered, review, note`
  ).bind(viewer.ownerId, row.kb_id, ...flags, value).first();
  return { ok: true, state: readState(state) };
}

function comparisonLines(template) {
  return template.map(item => {
    if (typeof item === 'string') return ['核对题干条件与适用范围', item];
    return [item?.correct || item?.right || '', item?.trap || item?.wrong || ''];
  }).filter(pair => pair.some(Boolean));
}

export async function buildKnowledgeChapterManual(db, viewer, input) {
  if (!viewer.deepAccess) fail(viewer.role ? 403 : 401, 'knowledge_login_required', '请登录后导出知识手册。');
  const rawFilters = readFilters({
    stage: input.stage, subjectKey: input.subjectKey || input.subject, bookId: input.bookId, chapterId: input.chapterId, sectionId: input.sectionId
  });
  const legacyBookId = await resolveLegacyBookAlias(db, rawFilters.bookId);
  const filters = legacyBookId ? { ...rawFilters, legacyBookId } : rawFilters;
  if (!filters.stage || !filters.subjectKey) fail(400, 'knowledge_export_scope_required', '请选择学段和学科。');
  if (input.lessonGuide === true) return buildKnowledgeLessonManual(db,viewer,filters);
  const cardId = param(input, 'kbId');
  let selected;
  if (cardId) {
    const { directory, row } = await getCard(db, cardId);
    selected = filterMetadata(row, filters, directory) ? [row] : [];
  } else {
    const [cachedDirectory, rows] = await Promise.all([loadDirectory(db), loadRows(db, filters, { full: true })]);
    const directory = await refreshUnknownNodes(db, cachedDirectory, rows);
    selected = rows.map(row => withMetadata(directory, row))
      .filter(row => row && filterMetadata(row, filters, directory));
  }
  if (!selected.length) fail(404, 'knowledge_export_empty', '当前目录暂无可导出的知识卡。');
  const accessible = selected.filter(row => cardAccess(viewer, row)).sort(compareCards);
  if (!accessible.length) fail(403, 'knowledge_card_outside_scope', '当前账号可浏览该目录。');
  const [supplements,locators] = await Promise.all([
    publishedKnowledgeSupplements(db,accessible,viewer),lessonLocators(db,accessible)
  ]);
  if (cardId && !pinholeCardDetails(accessible[0]) && !supplements.has(cardId)) {
    fail(404, 'knowledge_card_guide_unavailable', '本卡暂无可导出的教材帮精讲。');
  }
  const subject = stageSubjects(filters.stage).find(entry => entry.key === filters.subjectKey).short;
  const stage = STAGES.find(entry => entry.key === filters.stage).title;
  const scopeLabel = filters.sectionId ? accessible[0].section?.title : filters.chapterId ? accessible[0].chapter.title : filters.bookId ? accessible[0].book.title : '';
  const label = [stage + subject, scopeLabel].filter(Boolean).join(' · ');
  const manual = new DocxDocument({ pageHeaderText: '考点消灯 · 全科知识库' });
  manual.addHeading(1, cardId ? accessible[0].title : '全科知识库精讲与答题模板手册');
  manual.addParagraph(cardId ? label : `${label} · ${accessible.length} 张知识卡`, { sizeHalfPt: 28 });
  let previousChapter;
  let privateFile = false;
  for (const row of accessible) {
    if (!cardId && row.chapter.id !== previousChapter) {
      manual.addHeading(2, row.chapter.title);
      previousChapter = row.chapter.id;
    }
    const details = deepFields(row, supplements.get(row.kb_id), locators.get(row.kb_id));
    if (!cardId) manual.addHeading(3, `${row.title} · ${row.label}`);
    if (details.studyGuide) {
      privateFile = true;
      appendKnowledgeStudyGuide(manual, details);
      continue;
    }
    manual.addParagraph(row.plain_definition, { sizeHalfPt: 30, spaceAfter: 120 });
    manual.addParagraph(details.textbookRef, { sizeHalfPt: 24, spaceAfter: 120 });
    manual.addParagraph(details.formulaOrTemplate, { sizeHalfPt: 28, spaceAfter: 160 });
    if (details.svgDiagram) manual.addQuestionImage({ svg: details.svgDiagram, description: row.title });
    const comparisons = comparisonLines(details.trapComparison);
    if (comparisons.length) manual.addTable({
      headers: ['正确理解', '常见陷阱'], rows: comparisons,
      headerFill: 'FFFFFF', headerColor: '111827', stripeFill: 'FFFFFF', cellSizeHalfPt: 26
    });
    manual.addParagraph('', { spaceAfter: 120 });
  }
  return {
    bytes: manual.toUint8Array(), fileType: KNOWLEDGE_MANUAL_TYPE, privateFile,
    fileName: sanitizeDocxFileName(cardId ? `${accessible[0].title} · 教材帮.docx` : `${label} · 知识库精讲与答题模板手册.docx`),
    profileName: label
  };
}

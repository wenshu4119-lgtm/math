import { DocxDocument, sanitizeDocxFileName } from './docx-builder.mjs';
import { findManualNodeById, getPublicCatalogPayload, SUBJECT_ORDER } from './manual-catalog.mjs';
import { QBANK_MOTHER_SQL, QBANK_USABLE_SQL } from './qbank-library.mjs';
import { enforceSceneScope, loadSceneAccount } from './scene-routing.mjs';
import { knowledgeChapterGroup, knowledgeTitle, resolveKnowledgeBook } from './knowledge-curriculum.mjs';
import { appendPinholeStudyGuide, PINHOLE_CARD_ID, pinholeCardDetails } from './knowledge-pinhole-card.mjs';

export const KNOWLEDGE_MANUAL_TYPE = 'kb_chapter_manual';
const RELEASE = '2026.12.03-kb.4';
const STAGES = [
  { key: 'senior', title: '高中' },
  { key: 'junior', title: '初中' }
];
const JUNIOR_CORE_SUBJECTS = new Set(['cn', 'math', 'en', 'phys', 'chem']);
const CATEGORIES = ['核心概念', '二级结论', '答题模板', '易错雷区', '图解模型'];
const SAFE_ID = /^[A-Za-z0-9_:-]{1,128}$/;
const SAFE_SVG_TAGS = new Set([
  'svg', 'title', 'desc', 'g', 'defs', 'marker', 'clipPath', 'path', 'line', 'polyline',
  'polygon', 'rect', 'circle', 'ellipse', 'text', 'tspan'
]);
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
  const nodeId = param(input, 'nodeId');
  const categories = (param(input, 'category') || param(input, 'tag')).split(',').map(value => value.trim()).filter(Boolean);
  const state = param(input, 'state');
  const query = normalized(param(input, 'q').slice(0, 120));
  if (stage && !STAGES.some(entry => entry.key === stage)) fail(400, 'invalid_stage', '请选择有效学段。');
  if (subjectKey && !(stage ? stageSubjects(stage) : stageSubjects('senior')).some(entry => entry.key === subjectKey)) {
    fail(400, 'invalid_subject', '请选择当前学段的科目。');
  }
  if ([bookId, chapterId, nodeId].some(value => value && !SAFE_ID.test(value))) {
    fail(400, 'invalid_knowledge_scope', '知识库目录选项无效。');
  }
  if (categories.some(category => !CATEGORIES.includes(category)) || (state && !['mastered', 'review'].includes(state))) {
    fail(400, 'invalid_knowledge_filter', '知识卡标签或学习状态无效。');
  }
  return { stage, subjectKey, bookId, chapterId, nodeId, categories, state, query };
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
  const chapter = findChapter(directory, row.node_id);
  if (!chapter || chapter.subjectKey !== row.subject_key) return null;
  const node = directory.nodes.get(row.node_id) || directory.liveNodes.get(row.node_id);
  return {
    ...row, title: knowledgeTitle(row.title), label: cardCategory(row), chapter, book: resolveKnowledgeBook(chapter, row.textbook_ref),
    sortOrder: node?.sortOrder || 0
  };
}

function filterMetadata(row, filters, directory) {
  const { chapter } = row;
  return (!filters.stage || chapter.stage === filters.stage)
    && (!filters.subjectKey || chapter.subjectKey === filters.subjectKey)
    && (!filters.bookId || row.book.id === filters.bookId)
    && (!filters.chapterId || chapter.id === filters.chapterId)
    && (!filters.nodeId || inSubtree(directory, row.node_id, filters.nodeId))
    && (!filters.categories.length || filters.categories.includes(row.label));
}

export async function getKnowledgeViewer(db, identity) {
  const deepAccess = ['student', 'teacher', 'admin'].includes(identity?.role) && !identity?.trial;
  const account = deepAccess && identity.role === 'student' ? await loadSceneAccount(db, identity.studentId) : null;
  const ownerId = deepAccess && !identity.shared ? identity.accountId || identity.studentId : '';
  return { deepAccess, ownerId, account, role: identity?.role };
}

function cardAccess(viewer, row) {
  if (!viewer.deepAccess) return null;
  const { stage, subjectKey } = row.chapter;
  try {
    return enforceSceneScope(viewer.account, stage, subjectKey, { bridge: true, nodeId: row.node_id });
  } catch (error) {
    if (error.status !== 403) throw error;
    return null;
  }
}

function readState(row) {
  return row ? { mastered: Boolean(row.mastered), review: Boolean(row.review), note: row.note || '' } : EMPTY_STATE;
}

function cardSummary(row, scope, state) {
  const { chapter } = row;
  return {
    kbId: row.kb_id, nodeId: row.node_id, stage: chapter.stage, subjectKey: chapter.subjectKey,
    bookId: row.book.id, bookTitle: row.book.title, chapterId: chapter.id, chapterTitle: chapter.title,
    title: row.title, category: row.label, topicLabel: row.category, plainDefinition: row.plain_definition,
    textbookRef: row.textbook_ref,
    deepAccess: Boolean(scope), state: readState(state)
  };
}

function compareCards(a, b) {
  return a.chapter.index - b.chapter.index || a.sortOrder - b.sortOrder || a.kb_id.localeCompare(b.kb_id);
}

function safeSvg(value) {
  const svg = String(value || '').trim();
  if (svg.length > 100_000 || !/^<svg\b[\s\S]*<\/svg>$/u.test(svg)) return '';
  const sanitized = svg.replace(/\bmarker-(?:start|mid|end)\s*=\s*(["'])url\(#[A-Za-z_][\w.-]*\)\1/g, '');
  if (/<[!?]|\b(?:on[\w:-]+|(?:xlink:)?href|style)\s*=|url\s*\(|(?:javascript|data):|&(?!amp;|lt;|gt;|quot;|apos;)/i.test(sanitized)) return '';
  if ([...svg.matchAll(/<\/?([^\s/>]+)/g)].some(([, name]) => !SAFE_SVG_TAGS.has(name))) return '';
  return svg;
}

function parseComparison(raw) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : value ? [value] : [];
  } catch (_) {
    return raw ? [raw] : [];
  }
}

function deepFields(row) {
  const enhanced = pinholeCardDetails(row);
  return {
    textbookRef: row.textbook_ref, formulaOrTemplate: row.formula_or_template,
    trapComparison: parseComparison(row.trap_comparison),
    sourceUrl: /^https:\/\//i.test(row.source_url || '') ? row.source_url : '',
    ...enhanced,
    svgDiagram: safeSvg(enhanced?.svgDiagram ?? row.svg_diagram)
  };
}

async function loadRows(db, filters, { full = false, search = false, handbook = false } = {}) {
  const stage = filters.stage;
  const sqlScope = [];
  const binds = [];
  if (stage) {
    sqlScope.push('(m.stage = ? OR (m.stage IS NULL AND k.node_id GLOB ?))');
    binds.push(stage, `${stage}_*`);
  }
  if (filters.subjectKey) {
    sqlScope.push('k.subject_key = ?');
    binds.push(filters.subjectKey);
  }
  const projection = full ? 'k.*'
    : `k.kb_id, k.subject_key, k.node_id, k.category, k.title, k.plain_definition, k.textbook_ref,
       COALESCE(length(k.svg_diagram), 0) AS svg_diagram
       ${search || handbook ? ', k.formula_or_template' : ''}
       ${search ? ', k.trap_comparison' : ''}`;
  return (await db.prepare(`SELECT ${projection} FROM knowledge_base k
    ${stage ? 'LEFT JOIN manual_nodes m ON m.node_id = k.node_id' : ''}
    ${sqlScope.length ? 'WHERE ' + sqlScope.join(' AND ') : ''}`).bind(...binds).all()).results || [];
}

async function loadStates(db, viewer) {
  if (!viewer.ownerId) return new Map();
  const { results } = await db.prepare('SELECT kb_id, mastered, review, note FROM knowledge_card_state WHERE owner_id = ?')
    .bind(viewer.ownerId).all();
  return new Map((results || []).map(row => [row.kb_id, row]));
}

const allFilters = () => readFilters({});

export async function listKnowledgeCards(db, viewer, input) {
  const filters = readFilters(input);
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
      const fields = [row.title, row.category, row.plain_definition, row.label, row.chapter.title, row.book.title];
      if (scope) fields.push(row.textbook_ref, row.formula_or_template, row.trap_comparison);
      const haystack = normalized(fields.join(' '));
      if (!q.every(aliases => aliases.some(term => haystack.includes(term)))) continue;
    }
    selected.push({ row, scope, state });
  }
  selected.sort((a, b) => compareCards(a.row, b.row));
  return {
    ok: true, total: selected.length, offset, limit, deepAccess: viewer.deepAccess,
    cards: selected.slice(offset, offset + limit).map(({ row, scope, state }) => ({
      ...cardSummary(row, scope, state),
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

export async function getKnowledgeCatalog(db, viewer, input) {
  const filters = readFilters(input);
  const [cachedDirectory, rows, states, questionCounts] = await Promise.all([
    loadDirectory(db), loadRows(db, allFilters()), loadStates(db, viewer),
    db.prepare(`SELECT q.stage, q.subject_key, q.manual_node_id, count(*) AS total
      FROM question_bank q WHERE ${MOTHER_WHERE} GROUP BY q.stage, q.subject_key, q.manual_node_id`).all()
  ]);
  const directory = await refreshUnknownNodes(db, cachedDirectory, rows);
  const cardCounts = new Map();
  const chapterBooks = new Map();
  const nodeBooks = new Map();
  let masteredCount = 0;
  for (const item of rows) {
    const row = withMetadata(directory, item);
    if (!row) continue;
    addPlacement(chapterBooks, row.chapter.id, row.book);
    addPlacement(nodeBooks, row.node_id, row.book);
    increment(cardCounts, row.chapter.id);
    increment(cardCounts, `${row.chapter.id}/${row.book.id}`);
    if (states.get(row.kb_id)?.mastered && cardAccess(viewer, row)) masteredCount++;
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
      const chapters = directory.subjectChapters.get(scopeKey(stage.key, subject.key)).map(chapter => {
        for (const book of chapterBooks.get(chapter.id)?.values() || [resolveKnowledgeBook(chapter)]) {
          if (!volumes.has(book.id)) volumes.set(book.id, { ...book, chapters: [] });
          volumes.get(book.id).chapters.push(chapterStats(chapter, book.id));
        }
        return chapterStats(chapter);
      });
      const books = [...volumes.values()].sort((a, b) => a.order - b.order).map(({ id, title, chapters: rows }) => ({
        id, title, chapters: rows, ...chapterCoverage(rows), cardCount: sum(rows, 'cardCount'),
        relatedQuestionCount: sum(rows, 'relatedQuestionCount')
      }));
      if ((!filters.stage || filters.stage === stage.key) && (!filters.subjectKey || filters.subjectKey === subject.key)) {
        const rows = filters.bookId ? volumes.get(filters.bookId)?.chapters || [] : chapters;
        selectedChapters.push(...rows.filter(chapter => !filters.chapterId || filters.chapterId === chapter.id));
      }
      stageChapters.push(...chapters);
      return {
        key: subject.key, title: subject.short, books, ...chapterCoverage(chapters),
        cardCount: sum(chapters, 'cardCount'), relatedQuestionCount: sum(chapters, 'relatedQuestionCount')
      };
    });
    return {
      ...stage, subjects, cardCount: sum(stageChapters, 'cardCount'),
      relatedQuestionCount: sum(stageChapters, 'relatedQuestionCount'), ...chapterCoverage(stageChapters)
    };
  });
  return {
    ok: true, version: RELEASE, stages, totalCards: sum(stages, 'cardCount'),
    masteredCount, ...chapterCoverage(selectedChapters),
    relatedQuestionCount: sum(selectedChapters, 'relatedQuestionCount'),
    deepAccess: viewer.deepAccess, canSaveState: Boolean(viewer.ownerId), categories: CATEGORIES
  };
}

async function getCard(db, id) {
  if (!SAFE_ID.test(id)) fail(400, 'invalid_knowledge_card', '请选择有效的知识卡。');
  const [cachedDirectory, raw] = await Promise.all([
    loadDirectory(db), db.prepare('SELECT * FROM knowledge_base WHERE kb_id = ?').bind(id).first()
  ]);
  const directory = await refreshUnknownNodes(db, cachedDirectory, [raw]);
  const row = withMetadata(directory, raw);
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
  const { chapter, node_id: cardNode } = row;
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

export async function getKnowledgeDetail(db, viewer, input) {
  const { directory, row } = await getCard(db, param(input, 'kbId'));
  const scope = cardAccess(viewer, row);
  const practiceAllowed = Boolean(scope) && ['student', 'admin'].includes(viewer.role);
  const questionOffset = numberParam(param(input, 'questionOffset'), 0, 99999, 0);
  const [state, related] = await Promise.all([
    scope && viewer.ownerId
      ? db.prepare('SELECT mastered, review, note FROM knowledge_card_state WHERE owner_id = ? AND kb_id = ?')
        .bind(viewer.ownerId, row.kb_id).first() : null,
    practiceAllowed ? linkedQuestions(db, directory, row, scope, questionOffset)
      : { count: 0, questions: [], nodeId: '', match: 'none' }
  ]);
  return {
    ok: true, card: { ...cardSummary(row, scope, state), ...(scope ? deepFields(row) : {}) },
    deepAccess: Boolean(scope), canSaveState: Boolean(scope && viewer.ownerId), practiceAllowed,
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
  const filters = readFilters({
    stage: input.stage, subjectKey: input.subjectKey || input.subject, bookId: input.bookId, chapterId: input.chapterId
  });
  if (!filters.stage || !filters.subjectKey) fail(400, 'knowledge_export_scope_required', '请选择学段和学科。');
  const cardId = param(input, 'kbId');
  if (cardId && cardId !== PINHOLE_CARD_ID) fail(400, 'invalid_knowledge_card_export', '请选择支持单卡导出的知识卡。');
  let selected;
  if (cardId) {
    const { directory, row } = await getCard(db, cardId);
    selected = pinholeCardDetails(row) && filterMetadata(row, filters, directory) ? [row] : [];
  } else {
    const [cachedDirectory, rows] = await Promise.all([loadDirectory(db), loadRows(db, filters, { full: true })]);
    const directory = await refreshUnknownNodes(db, cachedDirectory, rows);
    selected = rows.map(row => withMetadata(directory, row))
      .filter(row => row && filterMetadata(row, filters, directory));
  }
  if (!selected.length) fail(404, 'knowledge_export_empty', '当前目录暂无可导出的知识卡。');
  const accessible = selected.filter(row => cardAccess(viewer, row)).sort(compareCards);
  if (!accessible.length) fail(403, 'knowledge_card_outside_scope', '当前账号可浏览该目录。');
  const subject = stageSubjects(filters.stage).find(entry => entry.key === filters.subjectKey).short;
  const stage = STAGES.find(entry => entry.key === filters.stage).title;
  const scopeLabel = filters.chapterId ? accessible[0].chapter.title : filters.bookId ? accessible[0].book.title : '';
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
    const details = deepFields(row);
    if (!cardId) manual.addHeading(3, `${row.title} · ${row.label}`);
    if (details.studyGuide) {
      privateFile = true;
      appendPinholeStudyGuide(manual, details);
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

import { getPublicCatalogPayload, SUBJECT_ORDER, findManualNodeById } from './manual-catalog.mjs';
import { JUNIOR_CATALOG_RAW } from './catalog-junior.mjs';
import { hydrateBankQuestionFull } from './art-light-table.mjs';
import { DocxDocument, sanitizeDocxFileName } from './docx-builder.mjs';
import { ART_FOUNDATION_QUESTION_SQL, isQbankObjective, manualQbankEntry, manualQbankImageUrl } from './qbank-practice.mjs';
import {
  appendJuniorMathPracticalToDocx,
  buildJuniorMathPractical,
  isJuniorMathQuestion
} from './junior-math-practical.mjs';
import { appendEnglishStudyToDocx } from './gaokao-english-engine.mjs';
import { loadArtFoundationProcessFigures } from './art-foundation.mjs';

const STAGE_LABELS = { junior: '初中', senior: '高中', art_culture: '艺考文化课' };
const ART_SUBJECTS = new Set(['cn', 'math', 'en', 'hist', 'geo', 'politics']);
const PUBLIC_CATALOG = getPublicCatalogPayload();
const LIBRARIES = new Map();
const FILTERS = new Set(['all', 'new', 'wrong', 'mother', 'real', 'variant']);
const SAFE_ID = /^[A-Za-z0-9_:-]{1,128}$/;
const PAPER_LIMIT = 30;
const MAX_IMAGE_SIZE = 750 * 1024;
const PUBLIC_IMAGE_ORIGIN = 'https://pub-10f909c71d3246ce98cefdd7b72bd2b9.r2.dev';
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const QBANK_CACHE_TTL_MS = 30_000;
const qbankDbCaches = new WeakMap();

function shouldUseQbankTtlCache(options) {
  return Boolean(options?.enableCache || (typeof caches !== 'undefined' && caches?.default));
}

function dbCache(db) {
  let state = qbankDbCaches.get(db);
  if (!state) {
    state = { nodes: new Map(), counts: new Map(), totals: new Map() };
    qbankDbCaches.set(db, state);
  }
  return state;
}

function readTimedCache(map, key) {
  const entry = map.get(key);
  if (entry && entry.expiresAt > Date.now()) return entry.value;
  if (entry) map.delete(key);
  return undefined;
}

function writeTimedCache(map, key, value, maxSize = 64) {
  if (map.size >= maxSize) map.delete(map.keys().next().value);
  map.set(key, { value, expiresAt: Date.now() + QBANK_CACHE_TTL_MS });
  return value;
}

/** Clear per-database cached catalog counts and totals after practice mutations. */
export function invalidateQbankCache(db) {
  if (!db) return;
  qbankDbCaches.delete(db);
}

const USABLE = `COALESCE(q.review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening', 'rejected')
  AND COALESCE(q.question_type, '') NOT LIKE '%听力%'
  AND COALESCE(q.question_type, '') NOT LIKE '%听说考试%'
  AND (q.subject_key <> 'en' OR (COALESCE(q.listening_audio_url, '') = '' AND COALESCE(q.listening_script, '') = ''
    AND LOWER(COALESCE(q.question_type, '')) NOT LIKE '%listening%'))
  AND length(trim(COALESCE(q.stem_text, ''))) > 0
  AND length(trim(COALESCE(q.answer_text, ''))) > 0`;
const MOTHER = `(COALESCE(q.is_variant, 0) = 0 AND (EXISTS (
  SELECT 1 FROM question_bank v WHERE v.variant_of_id = q.q_id AND v.is_variant = 1
    AND v.stage = q.stage AND v.subject_key = q.subject_key
    AND COALESCE(v.review_status, 'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
) OR (COALESCE(q.source_file_name, '') LIKE '%母题%' AND q.source_file_name NOT LIKE '%变式%')))`;
export { USABLE as QBANK_USABLE_SQL, MOTHER as QBANK_MOTHER_SQL };
const SOURCE_TEXT = "LOWER(COALESCE(q.source_file_name, '') || ' ' || COALESCE(q.paper_region, ''))";
const ORIGINAL_MARKERS = ['原创', '改编', '重构', '变式', '模拟', '仿', '押题', '预测', 'generated', 'synthetic'];
const REAL = `(COALESCE(q.is_variant, 0) = 0
  AND (${ORIGINAL_MARKERS.map(marker => `${SOURCE_TEXT} NOT LIKE '%${marker}%'`).join(' AND ')})
  AND (
    (trim(COALESCE(q.paper_year, '')) GLOB '20[0-9][0-9]' AND trim(COALESCE(q.paper_region, '')) <> '')
    OR (COALESCE(q.source_file_name, '') GLOB '*20[0-9][0-9]*'
      AND (q.source_file_name LIKE '%高考真题%' OR q.source_file_name LIKE '%中考真题%'))
  ))`;

export { REAL as QBANK_REAL_SQL };

function failure(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function readParam(input, key) {
  return String((input instanceof URLSearchParams ? input.get(key) : input?.[key]) || '').trim();
}

function legacyMathChapters() {
  return JUNIOR_CATALOG_RAW.math.chapters.map((chapter, index) => ({
    chapterId: `junior_math_c${index + 1}`,
    title: chapter.title,
    group: '历史题型归档',
    volumeKey: 'archive',
    items: chapter.items.map((_, itemIndex) => findManualNodeById(`junior_math_c${index + 1}_i${itemIndex + 1}`)).filter(Boolean)
  }));
}

function libraryFor(stage, subjectKey) {
  const key = `${stage}/${subjectKey}`;
  if (LIBRARIES.has(key)) return LIBRARIES.get(key);
  const volumes = new Map();
  const chapters = PUBLIC_CATALOG[stage]?.[subjectKey]?.chapters || [];
  const chapterRows = stage === 'junior' && subjectKey === 'math' ? [...chapters, ...legacyMathChapters()] : chapters;
  for (const chapter of chapterRows) {
    const label = chapter.group || '综合专题';
    const id = chapter.volumeKey || `topic:${label}`;
    if (!volumes.has(id)) volumes.set(id, { id, label, chapters: [] });
    const nodes = (chapter.items || []).map(node => ({ id: node.nodeId, label: node.title, page: node.page }));
    volumes.get(id).chapters.push({ id: chapter.chapterId, label: chapter.title, nodes, page: chapter.page });
  }
  const list = [...volumes.values()];
  LIBRARIES.set(key, list);
  return list;
}

function restrictVolumes(volumes, allowedNodeIds) {
  if (!Array.isArray(allowedNodeIds)) return volumes;
  const allowed = new Set(allowedNodeIds);
  return volumes.flatMap(volume => {
    const chapters = volume.chapters.flatMap(chapter => {
      const nodes = chapter.nodes.filter(node => allowed.has(node.id));
      return nodes.length ? [{ ...chapter,nodes }] : [];
    });
    return chapters.length ? [{ ...volume,chapters }] : [];
  });
}

function getScope(input, { allowedSubjects,allowedNodeIds } = {}) {
  const stage = readParam(input, 'stage') || 'senior';
  if (!Object.hasOwn(STAGE_LABELS, stage)) failure(400, 'invalid_stage', '请选择有效学段。');
  const bankStage = stage === 'art_culture' ? 'senior' : stage;
  const stageSubjects = SUBJECT_ORDER[bankStage].filter(subject => stage !== 'art_culture' || ART_SUBJECTS.has(subject.key));
  const subjects = stageSubjects.filter(subject => !Array.isArray(allowedSubjects) || allowedSubjects.includes(subject.key));
  const subjectKey = readParam(input, 'subjectKey') || subjects.find(subject => subject.key === 'math')?.key || subjects[0]?.key || '';
  if (subjectKey && !stageSubjects.some(subject => subject.key === subjectKey)) {
    failure(400, 'invalid_subject', '该学段没有此科目。');
  }
  if (subjectKey && !subjects.some(subject => subject.key === subjectKey)) {
    failure(403, 'subject_not_available', '该科目未绑定到当前账号。');
  }
  return {
    stage, bankStage, subjects, subjectKey,
    allowedNodes: Array.isArray(allowedNodeIds) ? new Set(allowedNodeIds) : null,
    volumes: restrictVolumes(libraryFor(bankStage, subjectKey), allowedNodeIds)
  };
}

export function qbankSubjects(stage) {
  return getScope({ stage }).subjects;
}

async function loadCatalogTree(db, scope, options = {}) {
  const children = new Map();
  const parents = new Map();
  const liveNodes = new Map();
  function link(parentId, nodeId) {
    if (!parentId || parentId === nodeId) return;
    if (!children.has(parentId)) children.set(parentId, new Set());
    if (!parents.has(nodeId)) parents.set(nodeId, new Set());
    children.get(parentId).add(nodeId);
    parents.get(nodeId).add(parentId);
  }
  for (const volume of scope.volumes) {
    for (const chapter of volume.chapters) {
      link(volume.id, chapter.id);
      for (const node of chapter.nodes) link(chapter.id, node.id);
    }
  }
  if (scope.volumes.length) {
    const useCache = shouldUseQbankTtlCache(options);
    const cache = dbCache(db).nodes;
    const nodeKey = `${scope.bankStage}/${scope.subjectKey}`;
    let results = useCache ? readTimedCache(cache, nodeKey) : undefined;
    if (results === undefined) {
      ({ results = [] } = await db.prepare(`
        SELECT node_id, parent_id, title FROM manual_nodes
        WHERE stage = ? AND subject_key = ? ORDER BY sort_order, node_id
      `).bind(scope.bankStage, scope.subjectKey).all());
      if (useCache) writeTimedCache(cache, nodeKey, results);
    }
    const excluded = new Set();
    const byParent = new Map();
    for (const row of results || []) {
      if (!byParent.has(row.parent_id)) byParent.set(row.parent_id, []);
      byParent.get(row.parent_id).push(row.node_id);
      if (scope.subjectKey === 'en' && /听力|听说考试|\blistening\b/i.test(row.title)) excluded.add(row.node_id);
    }
    for (const id of excluded) {
      for (const child of byParent.get(id) || []) excluded.add(child);
    }
    for (const row of results || []) {
      if (excluded.has(row.node_id)) continue;
      liveNodes.set(row.node_id, { id: row.node_id, label: row.title });
      link(row.parent_id, row.node_id);
    }
  }
  return { children, parents, liveNodes };
}

function subtree(tree, roots) {
  const ids = new Set(roots);
  for (const nodeId of ids) {
    for (const childId of tree.children.get(nodeId) || []) ids.add(childId);
  }
  return ids;
}

function usableNodeIds(scope, nodeIds) {
  return [...nodeIds].filter(id => !scope.allowedNodes || scope.allowedNodes.has(id));
}

export async function listQbankCatalog(db, input, options = {}) {
  const scope = getScope(input, options);
  const { stage, subjects, subjectKey } = scope;
  const useCache = shouldUseQbankTtlCache(options);
  const countsCache = dbCache(db).counts;
  const countsKey = `${scope.bankStage}/${subjectKey}`;
  const cachedCounts = scope.volumes.length && useCache ? readTimedCache(countsCache, countsKey) : (scope.volumes.length ? undefined : []);
  const [tree, counts] = await Promise.all([
    loadCatalogTree(db, scope, options),
    cachedCounts !== undefined
      ? { results: cachedCounts }
      : db.prepare(`
        SELECT q.manual_node_id, COUNT(*) AS total FROM question_bank q
        WHERE q.stage = ? AND q.subject_key = ? AND ${USABLE}
        GROUP BY q.manual_node_id
      `).bind(scope.bankStage, subjectKey).all().then(res => {
        if (useCache) writeTimedCache(countsCache, countsKey, res.results || []);
        return res;
      })
  ]);
  const countMap = new Map((counts.results || []).map(row => [row.manual_node_id, Number(row.total)]));
  const count = id => usableNodeIds(scope, subtree(tree, [id]))
    .reduce((total, nodeId) => total + (countMap.get(nodeId) || 0), 0);
  const chapterIds = new Set(scope.volumes.flatMap(volume => volume.chapters.map(chapter => chapter.id)));
  const volumes = scope.volumes.map(volume => ({
    ...volume,
    questionCount: count(volume.id),
    chapters: volume.chapters.map(chapter => {
      const nodes = new Map(chapter.nodes.map(node => [node.id, node]));
      for (const id of usableNodeIds(scope, subtree(tree, [chapter.id]))) {
        if (!chapterIds.has(id) && !nodes.has(id) && tree.liveNodes.has(id)) nodes.set(id, tree.liveNodes.get(id));
      }
      return {
        ...chapter, questionCount: count(chapter.id),
        nodes: [...nodes.values()].map(node => ({ ...node, questionCount: count(node.id) }))
      };
    })
  }));
  return { ok: true, stage, subjectKey, subjects, volumes };
}

function selectNodes(scope, tree, input, { textbooksOnly = false } = {}) {
  const volumeId = readParam(input, 'volumeId');
  const chapterId = readParam(input, 'chapterId');
  const nodeId = readParam(input, 'nodeId');
  const { volumes } = scope;
  const defaultVolumes = textbooksOnly && !chapterId && !nodeId ? volumes.filter(volume => volume.id !== 'archive') : volumes;
  const selectedVolumes = volumeId ? volumes.filter(volume => volume.id === volumeId) : defaultVolumes;
  if (volumeId && !selectedVolumes.length) failure(400, 'invalid_volume', '所选分册或专题不在当前学科。');
  const chapters = selectedVolumes.flatMap(volume => volume.chapters);
  if (chapterId && !chapters.some(chapter => chapter.id === chapterId)) {
    failure(400, 'invalid_chapter', '所选章节不在当前目录。');
  }
  const roots = chapterId ? [chapterId] : selectedVolumes.map(volume => volume.id);
  if (nodeId && (!subtree(tree, roots).has(nodeId) || (scope.allowedNodes && !scope.allowedNodes.has(nodeId)))) {
    failure(400, 'invalid_node', '所选考点不在当前目录。');
  }
  const nodeIds = usableNodeIds(scope, subtree(tree, nodeId ? [nodeId] : roots));
  if (!nodeId || roots.includes(nodeId) || chapters.some(chapter => chapter.id === nodeId)) return { nodeIds };
  const chapter = chapters.find(chapter => chapter.id === chapterId)
    || chapters.find(chapter => chapter.nodes.some(node => node.id === nodeId))
    || chapters.find(chapter => subtree(tree, [chapter.id]).has(nodeId));
  return { nodeIds, nodeId, chapterId: chapter?.id };
}

async function resolveSelectedNodes(db, scope, tree, input, options) {
  const selected = selectNodes(scope, tree, input, options);
  if (!selected.chapterId) return selected;
  const { nodeIds, nodeId, chapterId } = selected;
  const bind = ids => [scope.bankStage, scope.subjectKey, JSON.stringify(ids)];
  const bankWhere = `q.stage = ? AND q.subject_key = ? AND ${USABLE}
    AND q.manual_node_id IN (SELECT value FROM json_each(?))`;
  const primary = await db.prepare(`SELECT 1 AS found FROM question_bank q WHERE ${bankWhere} LIMIT 1`)
    .bind(...bind(nodeIds)).first();
  if (primary) return selected;

  const chapterTree = subtree(tree, [chapterId]);
  const chapterNodes = new Set(usableNodeIds(scope, chapterTree));
  const primaryNodes = new Set(nodeIds);
  const parents = [...(tree.parents.get(nodeId) || [])].filter(id => id !== chapterId && chapterTree.has(id));
  for (const roots of [parents, [chapterId]]) {
    const candidateIds = [...subtree(tree, roots)].filter(id => chapterNodes.has(id) && !primaryNodes.has(id));
    if (!candidateIds.length) continue;
    const mother = await db.prepare(`SELECT 1 AS found FROM question_bank q WHERE ${bankWhere} AND ${MOTHER} LIMIT 1`)
      .bind(...bind(candidateIds)).first();
    if (mother) return { nodeIds: candidateIds, fallbackUsed: true };
  }
  return selected;
}

async function prepareScope(db, input, options) {
  const scope = getScope(input,options);
  const requestedQuestions = readParam(input, 'questionIds');
  const textbooksOnly = options.defaultTextbooks && !requestedQuestions && scope.bankStage === 'junior' && scope.subjectKey === 'math';
  const tree = await loadCatalogTree(db, scope, options);
  const { nodeIds, fallbackUsed = false } = await resolveSelectedNodes(db, scope, tree, input, { textbooksOnly });
  const userId = options.userId;
  const where = [`q.stage = ?`, `q.subject_key = ?`, USABLE,
    `q.manual_node_id IN (SELECT value FROM json_each(?))`];
  const values = [scope.bankStage, scope.subjectKey, JSON.stringify(nodeIds)];
  if (fallbackUsed) where.push(MOTHER);
  if (options.artFoundationOnly) where.push(ART_FOUNDATION_QUESTION_SQL);
  if (requestedQuestions) {
    const ids = [...new Set(requestedQuestions.split(','))];
    if (ids.length > 120 || ids.some(value => !SAFE_ID.test(value))) {
      failure(400, 'invalid_question_ids', '任务题号无效或超过单次题组容量。');
    }
    where.push('q.q_id IN (SELECT value FROM json_each(?))');
    values.push(JSON.stringify(ids));
  }
  const whereValues = [...values];
  const join = userId ? `LEFT JOIN user_question_logs l ON l.rowid = (
    SELECT p.rowid FROM user_question_logs p WHERE p.user_id = ? AND p.question_id = q.q_id
    ORDER BY p.created_at DESC, p.rowid DESC LIMIT 1
  )` : '';
  const joinValues = userId ? [userId] : [];
  if (userId) values.unshift(userId);
  else {
    where.push("q.review_status IN ('approved','verified')");
  }
  return { ...scope, where, values, whereValues, join, joinValues, fallbackUsed };
}

function presentation(row, stage) {
  const entry = manualQbankEntry(row);
  const q = hydrateBankQuestionFull(entry ? { ...row, math_study_json: '' } : row);
  if (entry || row.manual_blank_count != null) {
    // Preserve the validated author input, bypassing OCR cleanup and automatic study notes.
    q.manualEntry = true;
    q.blankCount = entry?.blankCount ?? row.manual_blank_count;
    q.manualNodeTitle ||= entry?.nodeTitle;
    q.stem = row.stem_text;
    q.answer = row.answer_text;
    q.analysis = row.analysis_text;
    q.deepStudy = null;
  }
  return {
    ...q, options: displayOptions(q.options), stage, sourceStage: q.stage, isMother: Boolean(row.is_mother), isReal: Boolean(row.is_real),
    isObjective: isQbankObjective(q),
    isVariant: Boolean(row.is_variant), variantOfId: row.variant_of_id || '',
    source: {
      fileName: String(row.source_file_name || '').split(/[\\/]/).at(-1).slice(0, 200),
      year: row.paper_year || '', region: row.paper_region || '', isReal: Boolean(row.is_real)
    },
    status: row.last_correct == null ? 'new' : Number(row.last_correct) === 1 ? 'right' : 'wrong',
    lastPracticedAt: row.last_practiced_at || '',
    reviewStatus: row.review_status || 'unreviewed'
  };
}

export function displayOptions(options) {
  return (options || []).map(option => {
    if (typeof option === 'string') return option;
    const text = String(option?.text ?? option?.content ?? option?.value ?? option?.label ?? '');
    const key = String(option?.key ?? option?.letter ?? '');
    return key && text && !text.startsWith(`${key}.`) ? `${key}. ${text}` : text;
  }).filter(Boolean);
}

function withoutAnswers(q) {
  const { answer: _answer, analysis: _analysis, deepStudy: _deepStudy, mathStudy: _mathStudy,
    enStudy: _enStudy, cnStudy: _cnStudy, juniorStudy: _juniorStudy, histStudy: _histStudy, politicsStudy: _politicsStudy,
    math_study_json: _rawMath, en_study_json: _rawEnglish, cn_study_json: _rawChinese, hist_study_json: _rawHistory, politics_study_json: _rawPolitics,
    ...question } = q;
  return question;
}

function previewQuestion(question) {
  const { diagramSvg: _solutionDiagram, ...preview } = withoutAnswers(question);
  return preview;
}

function historyColumns(userId) {
  return userId ? 'l.is_correct AS last_correct, l.created_at AS last_practiced_at' : 'NULL AS last_correct, NULL AS last_practiced_at';
}

export async function listQbankQuestions(db, input, options = {}) {
  const filter = readParam(input, 'filter') || 'all';
  if (!FILTERS.has(filter)) failure(400, 'invalid_filter', '无效的题目筛选条件。');
  const { stage, subjectKey, where, whereValues, join, joinValues, fallbackUsed } = await prepareScope(db, input, { ...options, defaultTextbooks: filter !== 'wrong' });
  const offset = Math.max(0, Math.min(100000, Math.trunc(Number(readParam(input, 'offset'))) || 0));
  const limit = Math.max(1, Math.min(30, Math.trunc(Number(readParam(input, 'limit'))) || 20));
  if ((!options.userId && filter === 'wrong') || !subjectKey) {
    return { ok: true, stage, subjectKey, items: [], total: 0, offset, limit, hasMore: false, previewOnly: !options.userId };
  }
  const filterValues = [];
  const keyword=readParam(input,'keyword').slice(0,80);
  if(keyword&&options.preparation===true){
    where.push("instr(lower(q.stem_text),lower(?))>0");
    filterValues.push(keyword);
  }
  if (filter === 'variant' && readParam(input,'strict')==='1') where.push('q.is_variant=1');
  if (filter === 'mother') where.push(MOTHER);
  if (options.userId && filter === 'new') where.push('l.rowid IS NULL');
  if (options.userId && filter === 'wrong') {
    where.push(`EXISTS (SELECT 1 FROM user_question_logs previous
      WHERE previous.user_id = ? AND previous.question_id = q.q_id AND previous.is_correct = 0)`);
    filterValues.push(options.userId);
  }
  const needsLogJoinInFilter = Boolean(options.userId && (filter === 'new' || filter === 'wrong'));
  const phase1Join = needsLogJoinInFilter ? join : '';
  const phase1Binds = [...(needsLogJoinInFilter ? joinValues : []), ...whereValues, ...filterValues];
  const whereSql = where.join(' AND ');
  const orderCols = `${filter === 'real' ? `${REAL} AS is_real, ` : ''}${filter === 'variant' ? 'q.is_variant, ' : ''}`;
  const orderExpr = `${filter === 'real' ? 'is_real DESC,' : ''}${filter === 'variant' ? 'COALESCE(q.is_variant,0) DESC,' : ''}
    CASE q.review_status WHEN 'approved' THEN 0 WHEN 'verified' THEN 0 ELSE 1 END, q.created_at DESC, q.q_id`;
  const phase1Query = db.prepare(`
    SELECT q.q_id${orderCols ? ', ' + orderCols.slice(0, -2) : ''}
    FROM question_bank q ${phase1Join}
    WHERE ${whereSql}
    ORDER BY ${orderExpr}
    LIMIT ? OFFSET ?
  `).bind(...phase1Binds, limit, offset);
  const useCache = shouldUseQbankTtlCache(options);
  const totalsCache = dbCache(db).totals;
  const totalCacheKey = useCache && !needsLogJoinInFilter ? JSON.stringify([whereSql, phase1Binds]) : '';
  const cachedTotal = totalCacheKey ? readTimedCache(totalsCache, totalCacheKey) : undefined;
  const countQuery = cachedTotal !== undefined
    ? Promise.resolve({ total: cachedTotal })
    : db.prepare(`SELECT COUNT(*) AS total FROM question_bank q ${phase1Join} WHERE ${whereSql}`)
        .bind(...phase1Binds).first()
        .then(row => {
          const n = Number(row?.total || 0);
          if (totalCacheKey) writeTimedCache(totalsCache, totalCacheKey, n, 128);
          return { total: n };
        });
  const [pageRows, totalRow] = await Promise.all([phase1Query.all(), countQuery]);
  const pageIds = (pageRows.results || []).map(row => row.q_id);
  let orderedRows = [];
  if (pageIds.length) {
    const hydrate = await db.prepare(`
      SELECT q.q_id, q.stage, q.subject_key, q.manual_node_id, q.difficulty, q.question_type,
        q.stem_text, q.options_json, q.image_url, q.review_status, q.paper_year, q.paper_region,
        CASE WHEN q.q_id GLOB 'manual_*' AND json_valid(q.math_study_json)
          THEN json_extract(q.math_study_json, '$.manualEntry.blankCount') END AS manual_blank_count,
        CASE WHEN trim(COALESCE(q.diagram_svg, '')) <> '' THEN q.diagram_svg
          WHEN json_valid(q.math_study_json) THEN json_extract(q.math_study_json, '$.dim5_standardSolution.diagramSvg') END AS diagram_svg,
        q.source_file_name, q.is_variant, q.variant_of_id,
        ${MOTHER} AS is_mother, ${REAL} AS is_real, ${historyColumns(options.userId)}
      FROM question_bank q ${join}
      WHERE q.q_id IN (SELECT value FROM json_each(?))
    `).bind(...joinValues, JSON.stringify(pageIds)).all();
    const byId = new Map((hydrate.results || []).map(row => [row.q_id, row]));
    orderedRows = pageIds.map(id => byId.get(id)).filter(Boolean);
  }
  const sanitize = options.userId ? withoutAnswers : previewQuestion;
  const result = orderedRows.map(row => sanitize(presentation(row, stage)));
  const total = Number(totalRow?.total || 0);
  return { ok: true, stage, subjectKey, items: result, total, offset, limit, hasMore: offset + result.length < total,
    previewOnly: !options.userId, fallbackUsed };
}

export async function getScopedQbankRow(db, input, options = {}) {
  const qId = readParam(input, 'qId') || readParam(input, 'questionId');
  if (!SAFE_ID.test(qId)) failure(400, 'invalid_question_id', '题目编号无效。');
  const { stage, where, values, join } = await prepareScope(db, input, options);
  const row = await db.prepare(`
    SELECT q.*, ${MOTHER} AS is_mother, ${REAL} AS is_real, ${historyColumns(options.userId)}
    FROM question_bank q ${join} WHERE ${where.join(' AND ')} AND q.q_id = ?
  `).bind(...values, qId).first();
  if (!row) failure(404, 'question_not_found', '题目不在当前范围，或该题需要登录后查看。');
  return { row, stage, qId };
}

export async function getQbankQuestion(db, input, options = {}) {
  const { row, stage, qId } = await getScopedQbankRow(db, input, options);
  if (!options.userId && options.authorizeAnalysis) {
    await options.authorizeAnalysis({ stage, subjectKey: row.subject_key, itemId: row.q_id });
  }
  const question = presentation(row, stage);
  if (!options.userId && !options.authorizeAnalysis) {
    return { ok: true, question: previewQuestion(question), previewOnly: true };
  }
  if (question.manualEntry) {
    if (options.userId && row.last_correct == null) return { ok: true, question: withoutAnswers(question) };
    if (manualQbankEntry(row)?.images?.analysis) {
      question.analysisImageUrl = manualQbankImageUrl(qId, stage, row.subject_key, 'analysis');
    }
    return { ok: true, question };
  }
  const processFigure = (await loadArtFoundationProcessFigures(db, [qId])).get(qId);
  if (processFigure) question.processFigure = processFigure;
  return { ok: true, question };
}

function archiveQuestionIds(ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > PAPER_LIMIT ||
    ids.some(id => typeof id !== 'string' || !SAFE_ID.test(id)) || new Set(ids).size !== ids.length) {
    failure(400, 'invalid_paper_questions', `每份试卷请选择 1–${PAPER_LIMIT} 道不同的题目。`);
  }
  return ids;
}

async function readImage(image) {
  if (!image) return null;
  const size = Number(image.size || image.headers?.get('Content-Length') || 0);
  if (size > MAX_IMAGE_SIZE) return null;
  const bytes = new Uint8Array(await image.arrayBuffer());
  return bytes.length <= MAX_IMAGE_SIZE ? bytes : null;
}

async function loadImage(env, imageUrl, origin) {
  if (!imageUrl) return null;
  const baseOrigin = new URL(origin || 'https://mrxu.uk').origin;
  let url;
  try { url = new URL(imageUrl, baseOrigin); } catch { return null; }
  if (![baseOrigin, PUBLIC_IMAGE_ORIGIN].includes(url.origin) ||
    !/^\/q_images\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|svg)$/i.test(url.pathname)) return null;
  const key = url.pathname.slice(1);
  const bucketObject = await env.DOWNLOADS_BUCKET?.get(key);
  if (bucketObject) return readImage(bucketObject);
  if (!env.ASSETS) return null;
  const response = await env.ASSETS.fetch(new Request(new URL(url.pathname, baseOrigin)));
  return response.ok ? readImage(response) : null;
}

function answerLines(question) {
  if (question.options?.length || /填空/.test(question.questionType)) return 2;
  return /解答|证明|论述|作文|阅读|计算/.test(question.questionType) ? 5 : 3;
}

export async function buildPaperDocument(env, { questions, stage, subjectLabel, studentAlias, paperId, origin, createdAt = new Date().toISOString() }) {
  const doc = new DocxDocument();
  const title = `${STAGE_LABELS[stage]}${subjectLabel} · 自主刷题练习卷`;
  doc.addCoverBanner({
    kicker: '考点消灯｜自主提分规划与学习效果检测系统',
    title,
    metaLine: `试卷编号 ${paperId} ｜ 共 ${questions.length} 题 ｜ ${createdAt.slice(0, 10)}`
  });
  doc.addParagraph('姓名 ____________________    作答日期 ____________________', { spaceAfter: 135 });
  for (const [index, question] of questions.entries()) {
    const number = index + 1;
    const png = question.mathStudy?.dim5_standardSolution?.diagramPng;
    const hasPicture = Boolean(png || question.diagramSvg || question.imageUrl);
    doc.addHeading(2, `第 ${number} 题 · ${question.questionType} · ${question.difficulty}`);
    doc.addParagraph(question.stem, { line: 310, spaceAfter: 90, keepNext: hasPicture });
    for (const option of displayOptions(question.options)) doc.addParagraph(option, { indentLeft: 240, spaceAfter: 40, keepNext: hasPicture });
    const description = `第 ${number} 题配图`;
    if (hasPicture) {
      const embedded = doc.addQuestionImage({ png, svg: question.diagramSvg, description });
      if (!embedded) {
        let bytes;
        try { bytes = await loadImage(env, question.imageUrl, origin); } catch { bytes = null; }
        if (!bytes || !doc.addQuestionImage({ bytes, description })) {
          failure(422, 'question_image_unavailable', `第 ${number} 题的配图暂无法导出。请稍后重试或调整选题。`);
        }
      }
    }
    doc.addAnswerSpace(answerLines(question));
  }
  doc.addPageBreak();
  doc.addHeading(1, '离线作答卡');
  doc.addParagraph(`试卷编号 ${paperId}。完成后可在题库回填错题题号。`);
  doc.addTable({
    headers: ['题号', '本人作答', '核对结果'],
    rows: questions.map((_, index) => [String(index + 1), '________________________________', '__________']),
    colWidthsPct: [13, 65, 22]
  });
  doc.addPageBreak();
  doc.addHeading(1, '参考答案与解析');
  for (const [index, question] of questions.entries()) {
    doc.addHeading(2, `第 ${index + 1} 题`);
    const practical = isJuniorMathQuestion(question)
      ? (question.deepStudy?.practical || buildJuniorMathPractical(question))
      : null;
    doc.addParagraph(`参考答案 ${question.answer}`, { spaceAfter: 55, keepNext: Boolean(practical) });
    if (practical) {
      appendJuniorMathPracticalToDocx(doc, practical, { includeDiagram: true });
    } else if (question.subjectKey === 'en' && question.deepStudy?.enPractical) {
      appendEnglishStudyToDocx(doc, question.deepStudy.enPractical);
    } else {
      const studySections = ['math','cn'].includes(question.subjectKey) || question.deepStudy?.kind==='junior_study' ? question.deepStudy?.sections : null;
      if(question.deepStudy?.juniorPracticeSvg)doc.addQuestionImage({svg:question.deepStudy.juniorPracticeSvg,description:'规范步骤过程图'});
      if (studySections?.length) {
        for (const section of studySections) {
          const heading = String(section.heading || '').replace(/名师/g, '老师');
          if (section.isMasterNote) {
            doc.addCallout(heading || '老师微笔记', [section.body]);
          } else {
            doc.addHeading(3, heading);
            doc.addParagraph(section.body, { line: 295, spaceAfter: 75 });
          }
        }
      } else {
        if (question.analysis) doc.addParagraph(question.analysis, { line: 295, spaceAfter: 55 });
        const note = question.deepStudy?.sections?.find(section => section.isMasterNote)?.body;
        if (note) doc.addCallout('老师微笔记', [note]);
      }
    }
  }
  return {
    bytes: doc.toUint8Array(),
    fileName: sanitizeDocxFileName(`${title.replace(' · ', '_')}_${createdAt.slice(0, 10)}_${paperId.slice(-8)}.docx`),
    profileName: String(studentAlias || '').slice(0, 64)
  };
}

export function buildQbankPitfallHandbook({ questions, stage, subjectKey, studentAlias }) {
  const doc = new DocxDocument();
  const label = SUBJECT_ORDER[stage === 'art_culture' ? 'senior' : stage]?.find(item => item.key === subjectKey)?.short || subjectKey;
  const title = `${STAGE_LABELS[stage]}${label} · 避坑手册`;
  doc.addCoverBanner({ kicker: '考点消灯｜错题复盘', title,
    metaLine: `${studentAlias || '学员'} ｜ ${questions.length} 道待复盘错题` });
  if (!questions.length) doc.addParagraph('该学科暂无待复盘错题。完成练习后，错题会自动汇入本手册。');
  questions.forEach((question, index) => {
    doc.addHeading(2, `${index + 1} · ${question.nodeTitle}`);
    doc.addParagraph(question.stem);
    for (const option of displayOptions(question.options)) doc.addParagraph(option, { indentLeft: 220 });
    doc.addParagraph(`参考答案 ${question.answer || '见解析'}`);
    doc.addParagraph(question.analysis || '按对应考点复盘。');
    doc.addParagraph(`累计错 ${question.wrongCount} 次。我的易错点与下次检查步骤`, { bold: true });
    doc.addAnswerSpace(3);
  });
  return { fileName: sanitizeDocxFileName(`${title}.docx`), bytes: doc.toUint8Array() };
}

export async function exportQbankPaper(env, body, options = {}) {
  const { userId, studentAlias, origin } = options;
  if (!userId) failure(401, 'login_required', '请登录后导出练习卷。');
  if (!env.DOWNLOADS_BUCKET) failure(503, 'r2_not_configured', '下载暂不可用，请稍后再试。');
  const questionIds = archiveQuestionIds(body?.questionIds);
  const scope = getScope(body,options);
  const tree = await loadCatalogTree(env.DB, scope);
  const { nodeIds, fallbackUsed } = await resolveSelectedNodes(env.DB, scope, tree, body, {});
  const { results } = await env.DB.prepare(`
    SELECT q.* FROM question_bank q WHERE q.stage = ? AND q.subject_key = ? AND ${USABLE}
      AND q.manual_node_id IN (SELECT value FROM json_each(?))
      AND q.q_id IN (SELECT value FROM json_each(?)) ${fallbackUsed ? `AND ${MOTHER}` : ''}
      ${options.artFoundationOnly ? `AND ${ART_FOUNDATION_QUESTION_SQL}` : ''}
  `).bind(scope.bankStage, scope.subjectKey, JSON.stringify(nodeIds), JSON.stringify(questionIds)).all();
  const index = new Map((results || []).map(row => [row.q_id, row]));
  if (index.size !== questionIds.length) failure(400, 'questions_outside_paper_scope', '部分题目已下架或不属于所选范围，请刷新题库后重选。');
  const questions = questionIds.map(id => hydrateBankQuestionFull(index.get(id)));
  const paperId = `qb-${crypto.randomUUID().replace(/-/g, '')}`;
  const fileId = `dl_qb_${crypto.randomUUID().replace(/-/g, '')}`;
  const fileType = 'qbank_paper';
  const createdAt = new Date().toISOString();
  const subjectLabel = scope.subjects.find(subject => subject.key === scope.subjectKey)?.short || scope.subjectKey;
  const { bytes, fileName, profileName } = await buildPaperDocument(env, { questions, stage: scope.stage, subjectLabel,
    studentAlias, paperId, origin, createdAt });
  const r2Key = options.privateStudentFileKey?.(fileId) || `downloads/${encodeURIComponent(userId)}/${fileId}.docx`;
  const fileStatement = options.membershipScope
    ? env.DB.prepare(`INSERT INTO user_download_files
        (file_id,user_id,profile_name,file_type,file_name,file_size,r2_key,membership_band,membership_subject)
        VALUES (?,?,?,?,?,?,?,?,?)`).bind(fileId, userId, profileName, fileType, fileName, bytes.byteLength, r2Key,
        options.membershipScope.band, options.membershipScope.subject)
    : env.DB.prepare(`INSERT INTO user_download_files
        (file_id,user_id,profile_name,file_type,file_name,file_size,r2_key)
        VALUES (?,?,?,?,?,?,?)`).bind(fileId, userId, profileName, fileType, fileName, bytes.byteLength, r2Key);
  let archive;
  try {
    if (options.putPrivateStudentFile) await options.putPrivateStudentFile(env, r2Key, bytes);
    else await env.DOWNLOADS_BUCKET.put(r2Key, bytes, { httpMetadata: { contentType: DOCX_MIME },
      customMetadata: { userId, fileType, fileName, paperId } });
    archive = await options.prepareArchive?.({ bytes, fileName, createdAt, stage: scope.stage, subject: scope.subjectKey });
    await env.DB.batch([
      fileStatement,
      env.DB.prepare(`INSERT INTO user_qbank_papers (paper_id,user_id,stage,subject,question_ids_json,created_at)
        VALUES (?,?,?,?,?,?)`).bind(paperId, userId, scope.stage, scope.subjectKey, JSON.stringify(questionIds), createdAt),
      ...(archive ? [archive.statement] : [])
    ]);
  } catch (error) {
    await Promise.allSettled([env.DOWNLOADS_BUCKET.delete(r2Key), ...(archive ? [archive.cleanup()] : [])]);
    throw error;
  }
  return {
    ok: true, paperId, questionIds, stage: scope.stage, subjectKey: scope.subjectKey,
    file: { fileId, userId, profileName, fileType, fileName, fileSize: bytes.byteLength, createdAt,
      downloadUrl: `/api/v1/downloads/file/${encodeURIComponent(fileId)}?userId=${encodeURIComponent(userId)}` }
  };
}

export async function getQbankPaper(db, input, { userId, allowedSubjects,allowedNodeIds,checkScope } = {}) {
  if (!userId) failure(401, 'login_required', '请登录后查看已导出的练习卷。');
  const paperId = readParam(input, 'paperId');
  if (!SAFE_ID.test(paperId)) failure(400, 'invalid_paper_id', '试卷编号无效。');
  const row = await db.prepare(`
    SELECT paper_id,stage,subject,question_ids_json,created_at
    FROM user_qbank_papers WHERE paper_id = ? AND user_id = ?
  `).bind(paperId, userId).first();
  if (!row || (Array.isArray(allowedSubjects) && !allowedSubjects.includes(row.subject))) {
    failure(404, 'paper_not_found', '未找到当前账号可使用的练习卷。');
  }
  const questionIds = archiveQuestionIds(JSON.parse(row.question_ids_json));
  if (checkScope || Array.isArray(allowedNodeIds)) {
    const { results } = await db.prepare(`SELECT q_id,stage,subject_key,manual_node_id FROM question_bank
      WHERE q_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(questionIds)).all();
    const stage = row.stage === 'art_culture' ? 'senior' : row.stage;
    const allowed = Array.isArray(allowedNodeIds) ? new Set(allowedNodeIds) : null;
    if ((results || []).length !== questionIds.length || results.some(question => question.stage !== stage
      || question.subject_key !== row.subject || (allowed && !allowed.has(question.manual_node_id))
      || (checkScope && !checkScope(question.stage,question.subject_key,question.manual_node_id)))) {
      failure(404,'paper_not_found','未找到当前账号可使用的练习卷。');
    }
  }
  return { ok: true, paperId: row.paper_id, stage: row.stage, subjectKey: row.subject,
    questionIds, createdAt: row.created_at };
}

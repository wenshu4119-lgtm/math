import { ART_FOUNDATION_SUBJECTS, shanghaiDate } from '../art-foundation.mjs';
import { DocxDocument, formatMathToDocxText } from '../docx-builder.mjs';
import { JUNIOR_MATH_TEXTBOOK } from '../junior-math-textbook.mjs';
import { DEFAULT_TRAFFIC_THRESHOLDS, findManualNodeById, getPublicCatalogPayload, SUBJECT_ORDER } from '../manual-catalog.mjs';
import { QBANK_MOTHER_SQL, QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { deleteExamPhotos, readVisionFormData, recognizeExamPhotos, validateVisionImages } from './vision-ocr-api.mjs';

const DIAGNOSE = '/api/public/enrollment/diagnose';
const CATALOG = '/api/public/enrollment/catalog';
const SAMPLE = '/api/public/enrollment/sample';
const HANDOUT = '/api/public/enrollment/handout';
const SHARE = '/api/public/enrollment/share';
const CLAIM = '/api/v1/enrollment/claim-diagnosis';
const ARCHIVE = '/api/v1/enrollment/diagnoses';
const METHODS = new Map([[DIAGNOSE, 'POST'], [CATALOG, 'GET'], [SAMPLE, 'GET'], [HANDOUT, 'GET'], [SHARE, 'GET, POST'], [CLAIM, 'POST'], [ARCHIVE, 'GET']]);
const STAGES = { junior: 'junior', senior: 'senior', art: 'senior' };
const SHIPPED_CATALOG = getPublicCatalogPayload();
const JUNIOR_MATH_VOLUMES = new Map(JUNIOR_MATH_TEXTBOOK.map(volume => [volume.volumeKey, volume.label]));
const DEVICE_LIMIT = 5;
const IP_LIMIT = 25;
const ENROLLMENT_JUNIOR_SUBJECTS = new Set(['cn', 'math', 'en', 'phys', 'chem']);
const COOKIE_AGE = 7 * 86_400;
const CLAIM_COOKIE = '__Secure-mrxu_enrollment_claim';
const LOCAL_CLAIM_COOKIE = 'mrxu_enrollment_claim_local';
const DAY_MS = 86_400_000;
const MAX_UPLOAD_BYTES = 14 * 1024 * 1024;
const MAX_DIAGNOSIS_JSON_BYTES = 1_800_000;
const MAIN_SITE = 'https://mrxu.uk';
const DIAG_ID = /^diag_[a-f0-9]{32}$/u;
const CLAIM_TOKEN = /^[a-f0-9]{64}$/u;
const FINGERPRINT = /^[A-Za-z0-9_.:@/+\-=]{8,200}$/u;
const LISTENING = /听力|听说考试|\blistening\b/iu;
const SAFE_SVG_TAG = /^(?:svg|title|desc|g|defs|marker|clipPath|linearGradient|radialGradient|stop|path|line|polyline|polygon|rect|circle|ellipse|text|tspan)$/u;
const PRINTED_PAGE = /(?:[PpＰ]\.?\s*\d{1,3}(?!\d)|第\s*\d{1,3}(?:\s*[-~～—–至]\s*\d{1,3})?\s*页|页码\s*[:：]?\s*\d{1,3}(?!\d))/u;
const encoder = new TextEncoder();

function fail(status, code, message, extra) {
  throw Object.assign(new Error(message), { status, code, extra });
}

function reply(payload, status = 200, headers = {}) {
  return Response.json(payload, { status, headers: {
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', ...headers
  } });
}

function field(value) { return typeof value === 'string' ? value.trim() : ''; }

function parseJson(value, fallback) {
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
}

function groupBy(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const id = row[key];
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(row);
  }
  return groups;
}

function resolveScope(url, requested, subjectKey = '', fullCatalog = false) {
  const host = /^(junior|senior|art)\.mrxu\.uk$/u.exec(url.hostname)?.[1];
  const subdomain = field(requested) || host || '';
  if (!Object.hasOwn(STAGES, subdomain)) fail(400, 'invalid_subdomain', '请选择初中、高中或艺考文化课。');
  if (host && host !== subdomain) fail(400, 'subdomain_mismatch', '所选学段与当前招生站点不一致。');
  const stage = STAGES[subdomain];
  const subjects = SUBJECT_ORDER[stage].filter(subject => {
    if (subdomain === 'art') return ART_FOUNDATION_SUBJECTS.includes(subject.key);
    return fullCatalog || stage !== 'junior' || ENROLLMENT_JUNIOR_SUBJECTS.has(subject.key);
  });
  if (subjectKey && !subjects.some(subject => subject.key === subjectKey)) {
    fail(400, 'invalid_subject', '当前学段没有此科目。');
  }
  return { subdomain, stage, subjectKey, subjects: subjectKey ? subjects.filter(subject => subject.key === subjectKey) : subjects };
}

async function boundedBody(request, limit) {
  if (Number(request.headers.get('Content-Length')) > limit) fail(413, 'request_too_large', '上传内容超过允许大小。');
  if (!request.body) fail(400, 'invalid_request', '请求内容为空。');
  const stream = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { value, done } = await stream.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await stream.cancel().catch(() => {});
        fail(413, 'request_too_large', '上传内容超过允许大小。');
      }
      chunks.push(value);
    }
  } finally {
    stream.releaseLock();
  }
  return new Blob(chunks);
}

async function readBody(request, limit, acceptImages = false) {
  const type = (request.headers.get('Content-Type') || '').split(';', 1)[0].trim().toLowerCase();
  if (type !== 'application/json' && !(acceptImages && type === 'multipart/form-data')) {
    fail(415, 'unsupported_content_type', '请使用接口支持的请求格式。');
  }
  if (type === 'multipart/form-data') {
    const form = await readVisionFormData(request, limit);
    return { subdomain: form.get('subdomain') || form.get('track'), subjectKey: form.get('subjectKey'), gradeLevel: form.get('gradeLevel'),
      deviceFingerprint: form.get('deviceFingerprint'), focusQuestions: form.get('focusQuestions'), images: form.getAll('images') };
  }
  const payload = await boundedBody(request, limit);
  const body = parseJson(await payload.text(), null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'invalid_request', '请求内容须为 JSON 对象。');
  return body;
}

function previewText(value) {
  const text = field(value).split(/(?:【|\[|\n\s*|^)(?:参考答案|答案|正确选项|标准答案|答案解析|题目解析|解析|详解)(?:】|\]|\s*[:：])/u, 1)[0];
  return [...text.replace(/<svg\b[\s\S]*?<\/svg>/giu, '').replace(/\s+/gu, ' ').trim()].slice(0, 160).join('');
}

function examStars(count) {
  return count >= 12 ? 5 : count >= 8 ? 4 : count >= 5 ? 3 : count >= 2 ? 2 : count === 1 ? 1 : null;
}

function catalogNodes(stage, subjectKey, liveRows, questionRows, cardRows) {
  const nodes = new Map();
  for (const chapter of SHIPPED_CATALOG[stage]?.[subjectKey]?.chapters || []) {
    nodes.set(chapter.chapterId, { nodeId: chapter.chapterId, title: chapter.title, group: chapter.group || '', sortOrder: Infinity });
    for (const item of chapter.items) {
      nodes.set(item.nodeId, { nodeId: item.nodeId, title: item.title, parentId: chapter.chapterId, sortOrder: item.sortOrder });
    }
  }
  for (const row of liveRows) {
    nodes.set(row.node_id, { ...nodes.get(row.node_id), nodeId: row.node_id, title: row.title,
      parentId: row.parent_id || nodes.get(row.node_id)?.parentId, sortOrder: row.sort_order });
  }
  const children = new Map();
  const roots = [];
  for (const node of nodes.values()) {
    if (!nodes.has(node.parentId) || node.parentId === node.nodeId) roots.push(node);
    else {
      if (!children.has(node.parentId)) children.set(node.parentId, []);
      children.get(node.parentId).push(node);
    }
  }
  const byNode = new Map(questionRows.map(row => [row.manual_node_id, row]));
  const cardCounts = new Map(cardRows.map(row => [row.node_id, Number(row.total)]));
  const seen = new Set();
  function aggregate(node) {
    if (seen.has(node.nodeId)) return null;
    seen.add(node.nodeId);
    const source = byNode.get(node.nodeId);
    const examKeys = new Set(parseJson(source?.exam_keys, []));
    const stemPreview = previewText(source?.stem_preview);
    const result = { nodeId: node.nodeId, title: node.title, ...(node.group ? { group: node.group } : {}),
      motherQuestionCount: Number(source?.mother_count || 0), knowledgeCardCount: cardCounts.get(node.nodeId) || 0,
      questionPreview: stemPreview ? { questionId: source.q_id, questionType: source.question_type, stemPreview } : null,
      children: [] };
    const hidden = subjectKey === 'en' && LISTENING.test(node.title);
    for (const child of (children.get(node.nodeId) || []).sort((a, b) => a.sortOrder - b.sortOrder)) {
      const branch = aggregate(child);
      if (!branch || hidden) continue;
      for (const examKey of branch.examKeys) examKeys.add(examKey);
      result.motherQuestionCount += branch.result.motherQuestionCount;
      result.knowledgeCardCount += branch.result.knowledgeCardCount;
      result.questionPreview ??= branch.result.questionPreview;
      result.children.push(branch.result);
    }
    if (hidden) return null;
    return { examKeys, result: { ...result, examFrequencyStars: examStars(examKeys.size), sourceExamCount: examKeys.size } };
  }
  const sort = (a, b) => (a.sortOrder - b.sortOrder) || 0;
  const tree = roots.sort(sort).map(aggregate).filter(Boolean).map(branch => branch.result);
  for (const node of nodes.values()) {
    if (seen.has(node.nodeId)) continue;
    const branch = aggregate(node);
    if (branch) tree.push(branch.result);
  }
  return tree;
}

async function readCatalog(db, { subdomain, stage, subjects }) {
  const subjectKeys = JSON.stringify(subjects.map(subject => subject.key));
  const [nodeRows, questionRows, cardRows] = await Promise.all([
    db.prepare(`SELECT node_id, parent_id, subject_key, title, sort_order FROM manual_nodes
      WHERE stage = ? AND subject_key IN (SELECT value FROM json_each(?)) ORDER BY sort_order, node_id`).bind(stage, subjectKeys).all(),
    db.prepare(`WITH scoped AS (
        SELECT q.subject_key, q.manual_node_id, q.q_id,
          COALESCE(q.is_variant, 0) AS is_variant,
          CASE WHEN ${QBANK_MOTHER_SQL} THEN 1 ELSE 0 END AS is_mother,
          CASE WHEN q.is_variant = 0 AND q.paper_year GLOB '20[0-9][0-9]' AND trim(q.paper_region) <> ''
            AND q.paper_region NOT LIKE '%模拟%' AND q.paper_region NOT LIKE '%原创%'
            THEN q.paper_year || '|' || trim(q.paper_region) END AS exam_key
        FROM question_bank q WHERE q.stage = ? AND q.subject_key IN (SELECT value FROM json_each(?))
          AND q.manual_node_id IS NOT NULL AND ${QBANK_USABLE_SQL}
      ), counts AS (
        SELECT subject_key, manual_node_id, SUM(is_mother) AS mother_count,
          json_group_array(DISTINCT exam_key) FILTER (WHERE exam_key IS NOT NULL) AS exam_keys,
          COALESCE(MIN(q_id) FILTER (WHERE is_variant = 0 AND is_mother = 1),
            MIN(q_id) FILTER (WHERE is_variant = 0)) AS preview_id
        FROM scoped GROUP BY subject_key, manual_node_id
      ) SELECT counts.*, preview.q_id, preview.question_type, substr(preview.stem_text, 1, 640) AS stem_preview
        FROM counts LEFT JOIN question_bank preview ON preview.q_id = counts.preview_id`).bind(stage, subjectKeys).all(),
    db.prepare(`SELECT subject_key, node_id, count(*) AS total FROM knowledge_base
      WHERE subject_key IN (SELECT value FROM json_each(?)) GROUP BY subject_key, node_id`).bind(subjectKeys).all()
  ]);
  const nodes = groupBy(nodeRows.results || [], 'subject_key');
  const questions = groupBy(questionRows.results || [], 'subject_key');
  const cards = groupBy(cardRows.results || [], 'subject_key');
  return { ok: true, subdomain, stage, frequencyBasis: 'bank_exam_year_and_region', subjects: subjects.map(({ key, label }) => {
    const tree = catalogNodes(stage, key, nodes.get(key) || [], questions.get(key) || [], cards.get(key) || []);
    return { subjectKey: key, label, nodes: tree };
  }) };
}

async function serveCatalog(db, url) {
  const requested = url.searchParams.get('subdomain') || url.searchParams.get('track') || url.searchParams.get('stage');
  const scope = resolveScope(url, requested, field(url.searchParams.get('subjectKey')), true);
  const cache = globalThis.caches?.default;
  const cacheUrl = new URL(CATALOG, MAIN_SITE);
  cacheUrl.searchParams.set('subdomain', scope.subdomain);
  if (scope.subjectKey) cacheUrl.searchParams.set('subjectKey', scope.subjectKey);
  cacheUrl.searchParams.set('format', '1');
  const key = new Request(cacheUrl);
  const cached = await cache?.match(key).catch(() => undefined);
  if (cached) return cached;

  const response = reply(await readCatalog(db, scope), 200, {
    'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60, s-maxage=300'
  });
  await cache?.put(key, response.clone()).catch(() => {});
  return response;
}

function hex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function claimHash(token) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(`enrollment-claim:${token}`)));
}

async function reserveAttempt(env, request, fingerprint, diagId, now) {
  const secret = env.ENROLLMENT_RATE_LIMIT_SECRET || env.VISION_PHOTO_SECRET || env.QBANK_PROOF_SECRET;
  if (!secret) fail(503, 'enrollment_rate_limit_unavailable', '试用服务暂不可用，请稍后再试。');
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hash = async (scope, value) => hex(await crypto.subtle.sign('HMAC', key, encoder.encode(`enrollment:${scope}:${value}`)));
  const ip = field(request.headers.get('CF-Connecting-IP'));
  const [deviceHash, ipHash] = await Promise.all([hash('device', fingerprint), ip ? hash('ip', ip) : '']);
  if (ipHash && env.ENROLLMENT_RATE_LIMITER?.limit) {
    const { success } = await env.ENROLLMENT_RATE_LIMITER.limit({ key: `enrollment:ip:${ipHash}` });
    if (!success) fail(429, 'enrollment_busy', '提交过于频繁，请稍等一分钟后再试。');
  }
  const date = shanghaiDate(now);
  const quotaResetAt = new Date(Date.parse(`${date}T00:00:00+08:00`) + DAY_MS).toISOString();
  const db = env.DB;
  const allowed = await db.prepare(`INSERT INTO enrollment_photo_attempts (attempt_id, quota_day, device_hash, ip_hash)
    SELECT ?1, ?2, ?3, ?4
    WHERE (SELECT count(*) FROM enrollment_photo_attempts WHERE quota_day = ?2 AND device_hash = ?3) < ?5
      AND (?4 = '' OR (SELECT count(*) FROM enrollment_photo_attempts WHERE quota_day = ?2 AND ip_hash = ?4) < ?6)
    RETURNING attempt_id`).bind(diagId, date, deviceHash, ipHash, DEVICE_LIMIT, IP_LIMIT).first();
  if (!allowed) fail(429, 'daily_limit_reached', '今日免费识图次数已用完，请前往主站注册解锁。',
    { remainingToday: 0, quotaResetAt, registrationUrl: MAIN_SITE });
  return { date, deviceHash, ipHash, quotaResetAt };
}

async function remainingAttempts(db, quota) {
  const { date, deviceHash, ipHash } = quota;
  const counts = await db.prepare(`SELECT
      (SELECT count(*) FROM enrollment_photo_attempts WHERE quota_day = ?1 AND device_hash = ?2) AS device_used,
      (SELECT count(*) FROM enrollment_photo_attempts WHERE quota_day = ?1 AND ip_hash = ?3) AS ip_used`)
    .bind(date, deviceHash, ipHash).first();
  return Math.max(0, Math.min(DEVICE_LIMIT - (counts?.device_used || 0), ipHash ? IP_LIMIT - (counts?.ip_used || 0) : DEVICE_LIMIT));
}

function workbookSvg(value) {
  const svg = field(value);
  if (svg.length > 100_000 || !/^<svg\b[\s\S]*<\/svg>$/u.test(svg)) return '';
  const localRefs = svg.replace(/\b(?:marker-(?:start|mid|end)|clip-path|fill|stroke)\s*=\s*(["'])url\(#[A-Za-z_][\w.-]*\)\1/gu, '');
  if (/<[!?]|\b(?:on[\w:-]+|(?:xlink:)?href|style|xml:base)\s*=|url\s*\(|(?:javascript|data):|&(?!amp;|lt;|gt;|quot;|apos;)/iu.test(localRefs)) return '';
  return [...svg.matchAll(/<\/?([^\s/>]+)/gu)].every(([, name]) => SAFE_SVG_TAG.test(name)) ? svg : '';
}

const CARD_COLUMNS = 'kb_id, node_id, category, title, plain_definition, formula_or_template, textbook_ref, trap_comparison, svg_diagram';

async function loadCards(db, subjectKey, nodeIds) {
  if (!nodeIds.length) return new Map();
  const { results } = await db.prepare(`WITH ranked AS (
    SELECT ${CARD_COLUMNS}, ROW_NUMBER() OVER (PARTITION BY node_id ORDER BY
      CASE WHEN category LIKE '%答题模板%' THEN 0 WHEN category LIKE '%核心概念%' THEN 1 ELSE 2 END, kb_id) AS rank
    FROM knowledge_base WHERE subject_key = ? AND node_id IN (SELECT value FROM json_each(?))
  ) SELECT ${CARD_COLUMNS} FROM ranked WHERE rank <= 6 ORDER BY node_id, rank`).bind(subjectKey, JSON.stringify(nodeIds)).all();
  return groupBy(results || [], 'node_id');
}

async function loadTextbookPages(db, { stage, subjectKey }, nodeIds) {
  if (stage !== 'junior' || subjectKey !== 'math' || !nodeIds.length) return new Map();
  const table = await db.prepare("SELECT 1 AS found FROM sqlite_schema WHERE type = 'table' AND name = 'junior_math_textbook_refs'").first();
  if (!table) return new Map();
  const { results = [] } = await db.prepare(`SELECT node_id, edition, volume_key, section_number, print_page
    FROM junior_math_textbook_refs WHERE node_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(nodeIds)).all();
  return new Map(results.map(row => {
    const volume = JUNIOR_MATH_VOLUMES.get(row.volume_key) || row.volume_key;
    return [row.node_id, `${row.edition} 数学 ${volume} §${row.section_number}（第 ${row.print_page} 页）`];
  }));
}

function cardView(row) {
  return { cardId: row.kb_id, title: row.title, category: row.category, summary: row.plain_definition,
    answerTemplate: row.formula_or_template, textbookReference: row.textbook_ref,
    traps: parseJson(row.trap_comparison, []), diagramSvg: workbookSvg(row.svg_diagram) };
}

function textbookReferences(cardRows, nodeId, storedPage) {
  const catalogNode = findManualNodeById(nodeId);
  const exactReference = catalogNode?.nodeId === nodeId ? catalogNode.textbookRef : '';
  const cardRefs = cardRows.map(row => field(row.textbook_ref))
    .filter(ref => /人教|统编|人民教育出版社/u.test(ref) && PRINTED_PAGE.test(ref));
  if (cardRefs.length) return [...new Set(cardRefs)];
  return [storedPage || exactReference].filter(ref => ref && /人教|统编|人民教育出版社/u.test(ref) && PRINTED_PAGE.test(ref));
}

function scoreLoss(item) {
  if (item.gradingStatus !== 'partial' && item.gradingStatus !== 'incorrect') return null;
  if (!Number.isFinite(item.maxScore) || !Number.isFinite(item.earnedScore) || item.maxScore < item.earnedScore) return null;
  return item.maxScore - item.earnedScore;
}

function scoreRound(value) { return Math.round(value * 100) / 100; }

function buildFourColorSummary(items, cards, textbookPages) {
  const topics = [];
  const counts = { green: 0, yellow: 0, red: 0, gray: 0 };
  let recoverableScore = 0;
  let knownRedLosses = 0;
  let redItemsWithUnknownScore = 0;
  const scoreBases = new Set();
  for (const [nodeId, group] of groupBy(items, 'nodeId')) {
    const graded = group.filter(item => item.gradingStatus !== 'unclear' && (!item.needsReview
      || (item.scoreSource === 'ai' && item.confidence >= (item.gradingStatus === 'correct' ? 0.88 : 0.75))));
    const mistakes = graded.filter(item => item.gradingStatus === 'partial' || item.gradingStatus === 'incorrect');
    const errorShare = graded.length ? mistakes.reduce((sum, item) => {
      const points = scoreLoss(item);
      const rate = points !== null && item.maxScore > 0 ? points / item.maxScore : item.gradingStatus === 'partial' ? 0.5 : 1;
      return sum + rate;
    }, 0) / graded.length : 0;
    const color = !nodeId || !graded.length ? 'gray' : errorShare >= DEFAULT_TRAFFIC_THRESHOLDS.redErrorRate ? 'red'
      : mistakes.length ? 'yellow' : 'green';
    const known = mistakes.filter(item => scoreLoss(item) !== null);
    const score = known.length ? scoreRound(known.reduce((sum, item) => sum + scoreLoss(item), 0)) : null;
    if (color === 'red') {
      recoverableScore += score || 0;
      knownRedLosses += known.length;
      redItemsWithUnknownScore += mistakes.length - known.length;
      for (const item of known) scoreBases.add(item.scoreSource === 'teacher' ? 'teacher' : 'ai');
    }
    const exactNode = nodeId ? findManualNodeById(nodeId) : null;
    const title = field(group.find(item => item.nodeTitle)?.nodeTitle) || (exactNode?.nodeId === nodeId ? exactNode.title : '')
      || (nodeId ? '已匹配考点' : '待复核考点');
    const aiGradedItemCount = graded.filter(item => item.scoreSource === 'ai').length;
    counts[color] += 1;
    const lossReasons = [...new Set(mistakes.flatMap(item => item.lossReasons || []))];
    const references = nodeId ? textbookReferences(cards.get(nodeId) || [], nodeId, textbookPages.get(nodeId)) : [];
    topics.push({ nodeId: nodeId || null, title, light: color, itemIds: group.map(item => item.itemId),
      gradedItemCount: graded.length, aiGradedItemCount, provisional: aiGradedItemCount > 0,
      unclearItemCount: group.length - graded.length,
      lossReasons, lossReason: lossReasons, textbookReferences: references, textbookPages: references,
      estimatedRecoverableScore: color === 'red' ? score : null,
      guidance: { green: aiGradedItemCount ? 'AI 初判本次拍摄题目已掌握，核对作答后可先跳过这一考点的付费补习。'
        : '本次拍摄题目显示已掌握，暂不需要为这一考点付费补习。',
        yellow: '答题有部分失分，建议先复核采分步骤。', red: '优先用靶向练习补齐已识别的失分点。',
        gray: '需要更清晰的照片、批改证据或考点匹配。' }[color] });
  }
  const order = ['red', 'yellow', 'green', 'gray'];
  topics.sort((a, b) => order.indexOf(a.light) - order.indexOf(b.light));
  const byLight = Object.fromEntries(order.map(light => [light, topics.filter(topic => topic.light === light)]));
  const estimate = knownRedLosses ? scoreRound(recoverableScore) : null;
  return { topics, counts, ...byLight, estimatedRecoverableTotal: estimate, estimatedRecoveredPoints: estimate,
    scoreBasis: scoreBases.size === 2 ? 'mixed' : scoreBases.values().next().value || 'unavailable', redItemsWithUnknownScore,
    estimateNote: '合计为红灯题可核算失分的估算上限。AI 判分和看不清的题目需要复核。' };
}

function analysisSections(value) {
  const headings = /(?:^|\n)\s*(?:【([①②③④⑤⑥][^】]+|考点定位|破题过程|规范步骤|易错预警|同源变式|微笔记|题眼切入|公式或定理选用|步骤拆解|易错陷阱|快速核验|迁移练习)】|(?:\*\*)?([①②③④⑤⑥][^\n]*?)(?:[：:](?:\*\*)?|(?:\*\*)?\n))/gu;
  const matches = [...value.matchAll(headings)];
  return matches.map((match, index) => ({ heading: field(match[1] || match[2]),
    body: value.slice(match.index + match[0].length, matches[index + 1]?.index ?? value.length).trim() })).filter(section => section.body);
}

function questionExplanation(row, junior) {
  const text = field(row.analysis_text);
  const authored = Array.isArray(junior?.sections) ? junior.sections : [];
  const sections = (authored.length ? authored : analysisSections(text))
    .map(section => ({ heading: field(section?.heading), body: field(section?.body) })).filter(section => section.heading && section.body);
  const review = sections.slice(4, 6);
  if (review.length < 2) {
    const line = /(?:^|\n)[ \t]*(?:复盘|迁移)\s*([①②12一二])\s*[｜|：:.、]\s*([^\n]+)/gu;
    for (const match of text.matchAll(line)) {
      review.push({ heading: `复盘 ${'①1一'.includes(match[1]) ? '1' : '2'}`, body: field(match[2]) });
    }
  }
  return { format: sections.length >= 4 && review.length >= 2 ? 'four_plus_two' : 'bank',
    text, sections: sections.slice(0, 4), review: review.slice(0, 2) };
}

function trialQuestion(row) {
  const junior = parseJson(row.junior_study_json, null);
  const math = parseJson(row.math_study_json, null);
  const diagramSvg = workbookSvg(row.diagram_svg);
  const solutionDiagramSvg = workbookSvg(junior?.diagramSvg)
    || workbookSvg(math?.dim5_standardSolution?.diagramSvg) || workbookSvg(math?.diagramSvg);
  const options = parseJson(row.options_json, []);
  return { questionId: row.q_id, nodeId: row.manual_node_id, questionType: row.question_type, difficulty: row.difficulty,
    stemText: row.stem_text, options: Array.isArray(options) ? options : [], answerText: row.answer_text, answer: row.answer_text,
    explanation: questionExplanation(row, junior), diagramSvg,
    solutionDiagramSvg: solutionDiagramSvg !== diagramSvg ? solutionDiagramSvg : '' };
}

async function buildTrialHandout(db, scope, redNodes, cards, items) {
  const targetIds = redNodes.map(node => node.nodeId);
  const originalIds = [...new Set(items.map(item => item.questionId).filter(Boolean))];
  const { results } = targetIds.length ? await db.prepare(`WITH ranked AS (
    SELECT q.q_id, q.manual_node_id, q.question_type, q.difficulty, q.stem_text, q.options_json, q.answer_text,
      q.analysis_text, q.diagram_svg, q.junior_study_json, q.math_study_json, q.text_hash,
      ROW_NUMBER() OVER (PARTITION BY q.manual_node_id ORDER BY
        ((instr(q.analysis_text, '①') > 0 AND instr(q.analysis_text, '④') > 0 AND
          (instr(q.analysis_text, '⑥') > 0 OR q.analysis_text LIKE '%复盘%2%' OR q.analysis_text LIKE '%迁移%2%'))
          OR (instr(q.analysis_text, '【同源变式】') > 0 AND instr(q.analysis_text, '【微笔记】') > 0)
          OR (instr(q.analysis_text, '【快速核验】') > 0 AND instr(q.analysis_text, '【迁移练习】') > 0)
          OR CASE WHEN json_valid(q.junior_study_json) THEN json_array_length(q.junior_study_json, '$.sections') >= 6 ELSE 0 END) DESC,
        (trim(COALESCE(q.diagram_svg, '')) <> '') DESC, (trim(COALESCE(q.junior_study_json, '')) <> '') DESC,
        q.review_status IN ('approved', 'verified') DESC, q.q_id) AS rank
    FROM question_bank q WHERE q.stage = ? AND q.subject_key = ? AND ${QBANK_USABLE_SQL} AND ${QBANK_MOTHER_SQL}
      AND q.manual_node_id IN (SELECT value FROM json_each(?)) AND q.q_id NOT IN (SELECT value FROM json_each(?))
      AND length(trim(COALESCE(q.analysis_text, ''))) > 0
  ) SELECT * FROM ranked WHERE rank <= 10 ORDER BY manual_node_id, rank`)
    .bind(scope.stage, scope.subjectKey, JSON.stringify(targetIds), JSON.stringify(originalIds)).all() : { results: [] };
  const groups = groupBy(results || [], 'manual_node_id');
  return { title: '免费试用薄弱点靶向提高讲义', topics: redNodes.map(node => {
    const unique = new Map();
    for (const row of groups.get(node.nodeId) || []) {
      const key = row.text_hash || row.q_id;
      if (!unique.has(key)) unique.set(key, trialQuestion(row));
    }
    const rank = question => Number(question.explanation.format === 'four_plus_two') * 2
      + Number(Boolean(question.diagramSvg || question.solutionDiagramSvg));
    const questions = [...unique.values()].sort((a, b) => rank(b) - rank(a)).slice(0, 2);
    const knowledgeCards = (cards.get(node.nodeId) || []).slice(0, 2).map(cardView);
    return { nodeId: node.nodeId, title: node.title, textbookReferences: node.textbookPages, textbookPages: node.textbookPages,
      knowledgeSummary: [...new Set(knowledgeCards.map(card => card.summary).filter(Boolean))],
      answerTemplate: [...new Set(knowledgeCards.map(card => card.answerTemplate).filter(Boolean))],
      knowledgeCards, questions, requestedQuestionCount: 2, missingQuestionCount: 2 - questions.length,
      coverage: { fourPlusTwoCount: questions.filter(question => question.explanation.format === 'four_plus_two').length,
        svgQuestionCount: questions.filter(question => question.diagramSvg || question.solutionDiagramSvg).length } };
  }) };
}

function claimCookie(url, diagId, token) {
  const https = url.protocol === 'https:';
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!https && !local) return {};
  const rootDomain = /^(?:(?:junior|senior|art)\.)?mrxu\.uk$/u.test(url.hostname);
  const attributes = ['Path=/api', `Max-Age=${COOKIE_AGE}`, 'HttpOnly', 'SameSite=Lax'];
  if (https) attributes.push('Secure');
  if (rootDomain) attributes.push('Domain=.mrxu.uk');
  const name = https ? CLAIM_COOKIE : LOCAL_CLAIM_COOKIE;
  return { 'Set-Cookie': `${name}=${diagId}.${token}; ${attributes.join('; ')}` };
}

function claimProof(request, expectedId) {
  const secure = new URL(request.url).protocol === 'https:';
  const name = `${secure ? CLAIM_COOKIE : LOCAL_CLAIM_COOKIE}=`;
  const value = (request.headers.get('Cookie') || '').split(/;\s*/u).find(entry => entry.startsWith(name))?.slice(name.length);
  const [diagId, token] = (value || '').split('.');
  if (DIAG_ID.test(diagId || '') && CLAIM_TOKEN.test(token || '') && (!expectedId || diagId === expectedId)) {
    return { diagId, token };
  }
  if (!DIAG_ID.test(expectedId || '')) return null;
  const legacyName = '__Secure-mrxu-enrollment-' + expectedId + '=';
  const legacyToken = (request.headers.get('Cookie') || '').split(/;\s*/u)
    .find(entry => entry.startsWith(legacyName))?.slice(legacyName.length);
  return CLAIM_TOKEN.test(legacyToken || '') ? { diagId: expectedId, token: legacyToken } : null;
}

function registrationUrl(subdomain, diagId) {
  const url = new URL(MAIN_SITE);
  url.searchParams.set('mode', 'register');
  url.searchParams.set('from', subdomain);
  if (diagId) url.searchParams.set('diagId', diagId);
  return url.href;
}

function focusQuestionNumbers(value) {
  if (value == null || value === '') return [];
  if (typeof value !== 'string' || value.length > 120) fail(400, 'invalid_focus_questions', '请填写有效的题号。');
  if (!value.trim()) return [];
  const questions = value.normalize('NFKC').trim().split(/[、,;，；和]+/u)
    .map(input => /^(?:第\s*)?(\d{1,3})(?:\s*题)?(?:\s*\((\d{1,2})\))?$/u.exec(input.trim()))
    .map(match => match && [Number(match[1]), match[2] ? Number(match[2]) : null]);
  if (questions.includes(null) || questions.length > 20) fail(400, 'invalid_focus_questions', '题号请用顿号或逗号分隔，例如：第8题、第15题。');
  return questions;
}

function focusItems(items, focus) {
  return items.filter(item => {
    const label = /(?:第\s*)?(\d{1,3})(?:\s*题)?(?:\s*\((\d{1,2})\))?/u.exec(item.questionNumber.normalize('NFKC'));
    return label && focus.some(([number, part]) => number === Number(label[1]) && (part == null || part === Number(label[2])));
  });
}

async function advancedRecommendations(db, scope, summary) {
  if (!summary.counts.green || summary.counts.red || summary.counts.yellow || summary.counts.gray) return [];
  const passed = JSON.stringify(summary.green.map(topic => topic.nodeId));
  const difficulty = scope.stage === 'junior' ? "q.q_id GLOB 'zk_final_*'"
    : "q.difficulty IN ('hard', 'expert', '压轴', '拔高', '高阶', '培优')";
  const { results = [] } = await db.prepare(`WITH ranked AS (
    SELECT q.q_id, q.manual_node_id, n.title, q.stem_text,
      q.subject_key = ?2 AS same_subject, ROW_NUMBER() OVER (PARTITION BY q.manual_node_id ORDER BY q.q_id) AS position
    FROM question_bank q JOIN manual_nodes n ON n.node_id = q.manual_node_id
    WHERE q.stage = ?1 AND (q.subject_key = ?2 OR ?1 = 'junior') AND ${difficulty} AND ${QBANK_USABLE_SQL}
      AND COALESCE(q.is_variant, 0) = 0 AND q.manual_node_id NOT IN (SELECT value FROM json_each(?3))
  ) SELECT * FROM ranked WHERE position = 1 ORDER BY same_subject DESC, q_id LIMIT 2`)
    .bind(scope.stage, scope.subjectKey, passed).all();
  return results.map(row => ({ nodeId: row.manual_node_id, title: row.title, questionId: row.q_id, stemPreview: previewText(row.stem_text) }));
}

async function buildReport(db, scope, items) {
  const nodes = [...new Set(items.map(item => item.nodeId).filter(Boolean))];
  const [cards, textbookPages] = await Promise.all([loadCards(db, scope.subjectKey, nodes), loadTextbookPages(db, scope, nodes)]);
  const fourColorSummary = buildFourColorSummary(items, cards, textbookPages);
  const [trialHandout, recommendations] = await Promise.all([
    buildTrialHandout(db, scope, fourColorSummary.red, cards, items),
    advancedRecommendations(db, scope, fourColorSummary)
  ]);
  fourColorSummary.recommendations = recommendations;
  return { fourColorSummary, trialHandout, recommendations };
}

function toBase64(bytes) {
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 24_576) chunks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24_576))));
  return chunks.join('');
}

async function zipHandout(value) {
  const chunks = new Blob([value]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(chunks).arrayBuffer());
  return JSON.stringify({ encoding: 'gzip+base64', data: toBase64(bytes) });
}

async function unzipHandout(value) {
  const handout = parseJson(value, {});
  if (handout.encoding !== 'gzip+base64') return handout;
  const bytes = Uint8Array.from(atob(handout.data), character => character.charCodeAt(0));
  const chunks = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return parseJson(await new Response(chunks).text(), {});
}

async function saveDiagnosis(env, row) {
  const { diagId, claimTokenHash, deviceHash, imageKeys, subdomain, subjectKey, gradeLevel, createdAt,
    recognizedItems, fourColorSummary, trialHandout, ownerStudentId, ownerParentId } = row;
  const recognizedJson = JSON.stringify(recognizedItems);
  const summaryJson = JSON.stringify(fourColorSummary);
  let handoutJson = JSON.stringify(trialHandout);
  const size = new Blob([recognizedJson, summaryJson]).size;
  if (size + new Blob([handoutJson]).size > MAX_DIAGNOSIS_JSON_BYTES) handoutJson = await zipHandout(handoutJson);
  if (size + new Blob([handoutJson]).size > MAX_DIAGNOSIS_JSON_BYTES) {
    fail(422, 'diagnosis_too_large', '本次识别内容较多，请分批拍摄并生成诊断。');
  }
  const parentScope = ownerStudentId ? `WHERE EXISTS (SELECT 1 FROM parent_student_links l
    JOIN users guardian ON guardian.id=l.parent_id AND guardian.role='parent' AND guardian.status='active'
    JOIN users learner ON learner.id=l.student_id AND learner.role='student' AND learner.status='active'
    WHERE l.parent_id=? AND learner.student_id=?)` : '';
  const saved = await env.DB.prepare(`INSERT INTO exam_photo_diagnoses (diag_id, claim_token_hash, device_fingerprint, image_keys_json,
    subdomain, subject_key, grade_level, created_at, recognized_items_json, four_color_summary_json, trial_handout_json,
    claimed_user_id, claimed_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? ${parentScope} RETURNING diag_id`)
    .bind(diagId, claimTokenHash, deviceHash, JSON.stringify(imageKeys), subdomain, subjectKey, gradeLevel, createdAt,
      recognizedJson, summaryJson, handoutJson, ownerStudentId || null, ownerStudentId ? createdAt : null,
      ...(ownerStudentId ? [ownerParentId, ownerStudentId] : [])).first();
  if (!saved) fail(403, 'student_not_assigned', '当前账号无权为该学员上传试卷。');
}

async function diagnose(request, env, url, { ownerStudentId, ownerParentId } = {}) {
  const body = await readBody(request, MAX_UPLOAD_BYTES, true);
  const selectedSubject = field(body.subjectKey) || 'math';
  const scope = resolveScope(url, body.subdomain || body.track, selectedSubject);
  const allowedSubjectKeys = resolveScope(url, scope.subdomain).subjects.map(subject => subject.key);
  const gradeLevel = field(body.gradeLevel);
  if ((body.gradeLevel != null && typeof body.gradeLevel !== 'string') || gradeLevel.length > 24) {
    fail(400, 'invalid_grade_level', '年级填写格式不正确。');
  }
  const fingerprint = field(body.deviceFingerprint);
  if (!FINGERPRINT.test(fingerprint)) fail(400, 'invalid_device_fingerprint', '设备标识无效，请刷新后重试。');
  const focus = focusQuestionNumbers(body.focusQuestions);
  const images = await validateVisionImages(body.images);
  const diagId = `diag_${crypto.randomUUID().replace(/-/gu, '')}`;
  const now = Date.now();
  const quota = await reserveAttempt(env, request, fingerprint, diagId, now);
  let imageKeys = [];
  try {
    const result = await recognizeExamPhotos({ env, ...scope, gradeLevel, images, diagId, allowedSubjectKeys,
      archive: env.VISION_ARCHIVE_PHOTOS === 'true', signal: request.signal });
    imageKeys = result.imageKeys;
    const unreadable = result.unreadableImageIndexes;
    if (unreadable.length) fail(422, 'unreadable_image',
      `请重拍第 ${unreadable.map(index => index + 1).join('、')} 张照片后再试。`);
    const selected = focus.length ? focusItems(result.items, focus) : result.items;
    if (!selected.length) fail(422, 'focus_questions_not_found', '未识别到指定题号，请核对题号或重拍。');
    const recognizedItems = selected.map(({ studentAnswer, ...item }) => item);
    const claimToken = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const subjectKey = result.subjectKey;
    const [report, claimTokenHash, remainingToday] = await Promise.all([
      buildReport(env.DB, { ...scope, subjectKey }, recognizedItems), claimHash(claimToken), remainingAttempts(env.DB, quota)
    ]);
    const createdAt = new Date(now).toISOString();
    const diagnosis = { diagId, subdomain: scope.subdomain, stage: scope.stage, subjectKey, gradeLevel, createdAt,
      recognizedItems, ...report };
    const payload = { ok: true, ...diagnosis, items: recognizedItems, remainingToday, quotaResetAt: quota.quotaResetAt,
      correctedSubject: subjectKey !== selectedSubject, registrationUrl: registrationUrl(scope.subdomain, diagId),
      docxUrl: `${HANDOUT}?diagId=${diagId}` };
    await saveDiagnosis(env, { ...diagnosis, imageKeys, claimTokenHash, deviceHash: quota.deviceHash,
      ownerStudentId, ownerParentId });
    await env.DB.prepare("DELETE FROM enrollment_photo_attempts WHERE quota_day < date(?, '-2 days')")
      .bind(quota.date).run().catch(() => {});
    return ownerStudentId ? reply({ ...payload, claimedAt: createdAt,
      docxUrl: '/api/parent/diagnoses?' + new URLSearchParams({ studentId: ownerStudentId, diagId, format: 'docx' }) })
      : reply(payload, 200, claimCookie(url, diagId, claimToken));
  } catch (error) {
    await Promise.allSettled([
      env.DB.prepare('DELETE FROM enrollment_photo_attempts WHERE attempt_id = ?').bind(diagId).run(),
      deleteExamPhotos(env, imageKeys)
    ]);
    if (error.status === 422) {
      const remainingToday = await remainingAttempts(env.DB, quota).catch(() => null);
      error.extra = { ...(error.extra || {}), remainingToday, quotaResetAt: quota.quotaResetAt,
        ...(remainingToday === 0 ? { registrationUrl: MAIN_SITE } : {}) };
    }
    throw error;
  }
}

const ARCHIVE_FIELDS = 'diag_id, subdomain, subject_key, grade_level, created_at, claimed_at';
const REPORT_FIELDS = `${ARCHIVE_FIELDS}, recognized_items_json, four_color_summary_json, trial_handout_json`;

async function sampleDiagnosis(db, url) {
  const scope = resolveScope(url, url.searchParams.get('subdomain'), url.searchParams.get('subjectKey') || 'math');
  const { results = [] } = await db.prepare(`WITH ranked AS (
    SELECT q.q_id, q.manual_node_id, n.title, q.stem_text, q.options_json,
      ROW_NUMBER() OVER (PARTITION BY q.manual_node_id ORDER BY q.paper_year DESC, q.q_id) AS number,
      COUNT(*) OVER (PARTITION BY q.manual_node_id) AS occurrences
    FROM question_bank q JOIN manual_nodes n ON n.node_id = q.manual_node_id
    WHERE q.stage = ? AND q.subject_key = ? AND ${QBANK_USABLE_SQL} AND ${QBANK_MOTHER_SQL}
    AND TRIM(q.analysis_text) <> ''
  ) SELECT * FROM ranked WHERE number = 1 ORDER BY occurrences DESC, q_id LIMIT 4`).bind(scope.stage, scope.subjectKey).all();
  if (!results.length) fail(404, 'sample_unavailable', '这一科暂时没有样卷，请切换科目后再体验。');
  const grades = [
    ['incorrect', 0, ['样卷作答遗漏关键推导，示例判分为 0 分。']],
    ['partial', 4, ['样卷作答缺少一步依据，示例扣 1 分。']],
    ['correct', 5, []],
    ['unclear', null, []]
  ];
  const items = results.map((row, index) => {
    const [gradingStatus, earnedScore, lossReasons] = grades[index];
    return { itemId: `sample-${index + 1}`, questionNumber: String(index + 1), questionId: row.q_id,
      nodeId: row.manual_node_id, nodeTitle: row.title, stemText: row.stem_text, options: parseJson(row.options_json, []),
      gradingStatus, maxScore: 5, earnedScore, lossReasons,
      scoreSource: gradingStatus === 'unclear' ? 'unknown' : 'teacher', needsReview: gradingStatus === 'unclear' };
  });
  const report = await buildReport(db, scope, items);
  return { ok: true, ...report, sample: true, stage: scope.stage, subdomain: scope.subdomain, subjectKey: scope.subjectKey,
    items, registrationUrl: registrationUrl(scope.subdomain),
    docxUrl: `${HANDOUT}?sample=1&subdomain=${scope.subdomain}&subjectKey=${scope.subjectKey}` };
}

function writeReportDocx(report) {
  const { fourColorSummary: summary, trialHandout } = report;
  const document = new DocxDocument();
  const addText = value => {
    for (const line of formatMathToDocxText(value || '').split(/\r?\n/u).map(line => line.trim()).filter(Boolean)) {
      document.addParagraph(line);
    }
  };
  document.addHeading(1, '四色考点过关表与薄弱点靶向提高讲义');
  if (report.sample) document.addParagraph('样卷示例。分数仅用于展示诊断流程。');
  const labels = { red: '红灯', yellow: '黄灯', green: '绿灯', gray: '灰灯' };
  document.addParagraph(Object.entries(labels).map(([light, label]) => `${label} ${summary.counts?.[light] || 0} 个`).join('  ·  '));
  for (const topic of summary.topics || []) {
    document.addHeading(2, `${labels[topic.light]} · ${topic.title}`);
    for (const reference of topic.textbookReferences || topic.textbookPages || []) addText(reference);
    for (const reason of topic.lossReasons || topic.lossReason || []) addText(reason);
  }
  if (trialHandout.topics?.length) document.addHeading(1, trialHandout.title);
  for (const topic of trialHandout.topics || []) {
    document.addHeading(2, topic.title);
    for (const card of topic.knowledgeCards || []) {
      document.addHeading(3, card.title);
      addText(card.summary);
      addText(card.answerTemplate);
      for (const trap of Array.isArray(card.traps) ? card.traps : []) {
        if (trap.correct) addText(`正确做法：${trap.correct}`);
        if (trap.trap) addText(`易错陷阱：${trap.trap}`);
      }
      if (card.diagramSvg) document.addQuestionImage({ svg: card.diagramSvg, description: '知识图解' });
    }
    for (const [index, question] of (topic.questions || []).entries()) {
      document.addHeading(3, `同源母题 ${index + 1}`);
      addText(question.stemText);
      for (const option of question.options || []) addText(typeof option === 'object' ? `${option.label || ''} ${option.text || ''}` : option);
      if (question.diagramSvg) document.addQuestionImage({ svg: question.diagramSvg, description: '题干图解' });
      if (question.answerText || question.answer) addText(`参考答案：${question.answerText || question.answer}`);
      const explanation = question.explanation || {};
      if (explanation.format === 'four_plus_two') {
        for (const part of [...explanation.sections, ...explanation.review]) {
          document.addParagraph(part.heading, { bold: true });
          addText(part.body);
        }
      } else addText(explanation.text);
      if (question.solutionDiagramSvg) document.addQuestionImage({ svg: question.solutionDiagramSvg, description: '解析图解' });
    }
  }
  const bytes = document.toUint8Array();
  return new Response(bytes, { headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="diagnosis-handout.docx"; filename*=UTF-8''${encodeURIComponent('考点消灯-四色诊断与试用讲义.docx')}`,
    'Content-Length': String(bytes.byteLength), 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'
  } });
}

async function publicHandout(request, db, url) {
  if (url.searchParams.get('sample') === '1') return writeReportDocx(await sampleDiagnosis(db, url));
  const proof = claimProof(request, url.searchParams.get('diagId'));
  if (!proof) fail(404, 'diagnosis_not_found', '请在生成报告的浏览器中下载试用讲义。');
  const row = await db.prepare(`SELECT ${REPORT_FIELDS} FROM exam_photo_diagnoses
    WHERE diag_id = ? AND claim_token_hash = ? AND created_at >= ?`)
    .bind(proof.diagId, await claimHash(proof.token), claimCutoff()).first();
  if (!row) fail(404, 'diagnosis_not_found', '未找到可以下载的试用讲义。');
  resolveScope(url, row.subdomain);
  return writeReportDocx(await reportView(row));
}

function archiveOwnerIds(identity) {
  if (!identity) fail(401, 'login_required', '请登录正式账号后查看或认领诊断。');
  if (!identity.trial && !identity.shared && ['parent', 'student'].includes(identity.role)) {
    if (identity.role === 'student' && identity.studentId && (identity.accountId || identity.memberLevel)) {
      return [identity.studentId, identity.accountId || identity.studentId];
    }
    if (identity.accountId) return [identity.accountId, identity.accountId];
  }
  fail(403, 'role_not_allowed', '请使用正式的家长或学生账号。');
}

function archiveView(row) {
  return { diagId: row.diag_id, subdomain: row.subdomain, stage: STAGES[row.subdomain], subjectKey: row.subject_key,
    gradeLevel: row.grade_level, createdAt: row.created_at, claimedAt: row.claimed_at };
}

async function reportView(row) {
  const fourColorSummary = parseJson(row.four_color_summary_json, {});
  const items = parseJson(row.recognized_items_json, []);
  return { ...archiveView(row), items, recognizedItems: items, fourColorSummary,
    trialHandout: await unzipHandout(row.trial_handout_json), recommendations: fourColorSummary.recommendations || [] };
}

function claimCutoff() { return new Date(Date.now() - COOKIE_AGE * 1000).toISOString(); }

export function getEnrollmentClaimProof(request, input = {}) {
  const query = new URL(request.url).searchParams;
  const expectedId = field(input.diagId) || field(query.get('diagId'));
  const token = field(input.claimToken);
  if (DIAG_ID.test(expectedId) && CLAIM_TOKEN.test(token)) return { diagId: expectedId, claimToken: token };
  const proof = claimProof(request, expectedId);
  return proof ? { diagId: proof.diagId, claimToken: proof.token } : null;
}

export async function claimEnrollmentFromRequest(db, request, userId, expectedId = '', proof = getEnrollmentClaimProof(request, { diagId: expectedId })) {
  if (!proof || !userId) return null;
  const row = await db.prepare(`UPDATE exam_photo_diagnoses SET claimed_user_id = ?,
    claimed_at = COALESCE(claimed_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    WHERE diag_id = ? AND claim_token_hash = ? AND created_at >= ? AND (claimed_user_id IS NULL OR claimed_user_id = ?)
    RETURNING diag_id, claimed_at`).bind(userId, proof.diagId, await claimHash(proof.claimToken), claimCutoff(), userId).first();
  return row ? { diagId: row.diag_id, claimedAt: row.claimed_at } : null;
}

async function claimDiagnosis(request, db, owners) {
  const body = await readBody(request, 4096);
  const diagId = field(body.diagId) || claimProof(request)?.diagId || '';
  if (!DIAG_ID.test(diagId)) fail(400, 'invalid_diagnosis_id', '诊断编号不正确。');
  const readOwned = () => db.prepare(`SELECT ${REPORT_FIELDS} FROM exam_photo_diagnoses
    WHERE diag_id = ? AND claimed_user_id IN (?, ?)`).bind(diagId, ...owners).first();
  let owned = await readOwned();
  if (!owned) {
    const proof = getEnrollmentClaimProof(request, { ...body, diagId });
    if (!proof) fail(404, 'claim_proof_required', '请从原试用浏览器打开诊断认领。');
    const claim = await claimEnrollmentFromRequest(db, request, owners[0], diagId, proof);
    if (claim) owned = await readOwned();
  }
  if (!owned) fail(404, 'diagnosis_not_found', '未找到可以认领的诊断。');
  return { ok: true, diagnosis: await reportView(owned) };
}

async function readArchive(db, url, owners) {
  const id = field(url.searchParams.get('diagId'));
  if (id) {
    if (!DIAG_ID.test(id)) fail(400, 'invalid_diagnosis_id', '诊断编号不正确。');
    const row = await db.prepare(`SELECT ${REPORT_FIELDS} FROM exam_photo_diagnoses
      WHERE diag_id = ? AND claimed_user_id IN (?, ?)`).bind(id, ...owners).first();
    if (!row) fail(404, 'diagnosis_not_found', '未找到此账号的诊断。');
    return { ok: true, diagnosis: await reportView(row) };
  }
  const offset = Number(url.searchParams.get('offset') || 0);
  if (!Number.isInteger(offset) || offset < 0 || offset > 1_000_000) fail(400, 'invalid_offset', '档案分页参数不正确。');
  const { results = [] } = await db.prepare(`SELECT ${ARCHIVE_FIELDS}, json_extract(four_color_summary_json, '$.counts') AS counts FROM exam_photo_diagnoses
    WHERE claimed_user_id IN (?, ?) ORDER BY created_at DESC, diag_id DESC LIMIT 21 OFFSET ?`).bind(...owners, offset).all();
  return { ok: true, diagnoses: results.slice(0, 20).map(row => ({ ...archiveView(row), counts: parseJson(row.counts, {}) })),
    nextOffset: results.length > 20 ? offset + 20 : null };
}

async function reportShareKey(env) {
  const secret = env.ENROLLMENT_RATE_LIMIT_SECRET || env.VISION_PHOTO_SECRET || env.QBANK_PROOF_SECRET;
  if (!secret) fail(503, 'report_share_unavailable', '诊断分享暂不可用，请稍后重试。');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function shareMessage(id, expiry) { return encoder.encode(`enrollment:report-share:v1:${id}:${expiry}`); }

async function createReportShare(request, env, url, identity) {
  const body = await readBody(request, 4096);
  const id = field(body.diagId);
  if (!DIAG_ID.test(id)) fail(400, 'invalid_diagnosis_id', '诊断编号不正确。');
  const proof = claimProof(request, id);
  let owners = ['', ''];
  if (identity && !identity.trial && !identity.shared && ['student', 'parent'].includes(identity.role) && (identity.accountId || identity.memberLevel)) {
    owners = archiveOwnerIds(identity);
  }
  if (!proof && !owners[0]) fail(404, 'share_proof_required', '请从原试用浏览器或已认领诊断的账号分享。');
  const row = await env.DB.prepare(`SELECT subdomain FROM exam_photo_diagnoses WHERE diag_id = ?1 AND (
    claimed_user_id IN (?2, ?3) OR (?4 <> '' AND claim_token_hash = ?4 AND created_at >= ?5))`)
    .bind(id, ...owners, proof ? await claimHash(proof.token) : '', claimCutoff()).first();
  if (!row || !Object.hasOwn(STAGES, row.subdomain)) fail(404, 'diagnosis_not_found', '无法分享该诊断。');
  const expiry = Math.floor(Date.now() / 1000) + COOKIE_AGE;
  const signature = hex(await crypto.subtle.sign('HMAC', await reportShareKey(env), shareMessage(id, expiry)));
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
  const publicUrl = new URL('/', isLocal ? url.origin : `https://${row.subdomain}.mrxu.uk`);
  publicUrl.searchParams.set('report', `${id}.${expiry}.${signature}`);
  if (isLocal) publicUrl.searchParams.set('track', row.subdomain);
  return { ok: true, url: publicUrl.href, expiresAt: new Date(expiry * 1000).toISOString() };
}

async function readSharedReport(env, url) {
  const token = field(url.searchParams.get('report'));
  const [id, expiry, signature, extra] = token.split('.');
  const reportMissing = () => fail(404, 'report_share_not_found', '诊断分享链接无效或已过期。');
  if (extra !== undefined || !DIAG_ID.test(id || '') || !/^\d{10}$/u.test(expiry || '') || Number(expiry) <= Date.now() / 1000
    || !CLAIM_TOKEN.test(signature || '')) reportMissing();
  const bytes = Uint8Array.from(signature.match(/../g), byte => Number.parseInt(byte, 16));
  if (!await crypto.subtle.verify('HMAC', await reportShareKey(env), bytes, shareMessage(id, expiry))) reportMissing();
  const row = await env.DB.prepare('SELECT subdomain, subject_key, four_color_summary_json FROM exam_photo_diagnoses WHERE diag_id = ?')
    .bind(id).first();
  const track = /^(junior|senior|art)\.mrxu\.uk$/u.exec(url.hostname)?.[1];
  if (!row || (track && row.subdomain !== track)) reportMissing();
  const summary = parseJson(row.four_color_summary_json, {});
  const directory = new Map();
  const ids = [...new Set((Array.isArray(summary.topics) ? summary.topics : []).map(topic => topic?.nodeId).filter(Boolean))];
  if (ids.length) {
    const { results = [] } = await env.DB.prepare('SELECT node_id, title FROM manual_nodes WHERE node_id IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(ids)).all();
    for (const item of results) directory.set(item.node_id, item.title);
  }
  const colors = ['red', 'yellow', 'green', 'gray'];
  const groups = Object.fromEntries(colors.map(color => [color, (Array.isArray(summary[color]) ? summary[color] : []).map(topic => ({
    title: directory.get(topic?.nodeId) || (topic?.nodeId ? '已匹配考点' : '待复核考点'), light: color,
    textbookReferences: (Array.isArray(topic?.textbookReferences) ? topic.textbookReferences : [])
      .filter(ref => typeof ref === 'string' && PRINTED_PAGE.test(ref)).slice(0, 6)
  }))]));
  const counts = Object.fromEntries(colors.map(color => [color, groups[color].length]));
  return { ok: true, shared: true, subjectKey: row.subject_key, fourColorSummary: { ...groups, counts } };
}

export async function handleEnrollmentRequest(request, env, { identity = null, path, ownerStudentId, legacyOwnerId } = {}) {
  const url = new URL(request.url);
  path ||= url.pathname;
  const method = METHODS.get(path);
  if (!method) return null;
  if (!method.split(', ').includes(request.method)) return reply({ ok: false, error: 'method_not_allowed' }, 405, { Allow: method });
  try {
    const origin = request.headers.get('Origin');
    if (request.method === 'POST' && origin && origin !== url.origin) fail(403, 'origin_not_allowed', '请从当前站点发起请求。');
    if (!env.DB) fail(503, 'd1_not_configured', '诊断数据暂不可用，请稍后再试。');
    if (path === CATALOG) return await serveCatalog(env.DB, url);
    if (path === SAMPLE) return reply(await sampleDiagnosis(env.DB, url), 200, { 'Cache-Control': 'public, max-age=60' });
    if (path === DIAGNOSE) return await diagnose(request, env, url, { ownerStudentId, ownerParentId: identity?.accountId });
    if (path === HANDOUT) return await publicHandout(request, env.DB, url);
    if (path === SHARE) return reply(request.method === 'POST' ? await createReportShare(request, env, url, identity) : await readSharedReport(env, url));
    const owners = ownerStudentId ? [ownerStudentId, legacyOwnerId || ownerStudentId] : archiveOwnerIds(identity);
    if (path === CLAIM) return reply(await claimDiagnosis(request, env.DB, owners));
    const archive = await readArchive(env.DB, url, owners);
    if (archive.diagnosis && url.searchParams.get('format') === 'docx') {
      if (identity?.sessionAccount && identity.membershipStatus !== 'active') {
        fail(403, 'membership_required', '激活会员后可下载 Word 讲义。');
      }
      return writeReportDocx(archive.diagnosis);
    }
    return reply(archive);
  } catch (error) {
    if (!error.status) console.error('Enrollment request failed', error?.stack || error?.name || 'Error');
    const extra = error.extra || null;
    const headers = error.code === 'daily_limit_reached' && extra?.quotaResetAt
      ? { 'Retry-After': String(Math.max(1, Math.ceil((Date.parse(extra.quotaResetAt) - Date.now()) / 1000))) }
      : error.code === 'enrollment_busy' ? { 'Retry-After': '60' } : {};
    return reply({ ok: false, error: error.code || 'enrollment_request_failed',
      message: error.status ? error.message : '招生诊断暂不可用，请稍后再试。', ...extra }, error.status || 500, headers);
  }
}

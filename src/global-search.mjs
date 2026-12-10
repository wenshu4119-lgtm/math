import { findManualNodeById } from '../manual-catalog.mjs';
import { QBANK_MOTHER_SQL, QBANK_USABLE_SQL } from '../qbank-library.mjs';

export const GLOBAL_SEARCH_PATHS = new Set(['/api/public/search/global', '/api/public/search/detail']);
const RESULT_LIMIT = 6;
const SAFE_ID = /^[A-Za-z0-9_:-]{1,128}$/u;
const ART_SUBJECTS = "('cn','math','en','hist','geo','politics')";
const listening = (field) => `(${field} LIKE '%听力%' OR ${field} LIKE '%听说考试%' OR LOWER(${field}) LIKE '%listening%')`;
const EXCLUDED = `WITH RECURSIVE excluded(node_id) AS (
  SELECT node_id FROM manual_nodes WHERE subject_key = 'en' AND ${listening('title')}
  UNION SELECT n.node_id FROM manual_nodes n JOIN excluded e ON n.parent_id = e.node_id
)`;
const CARD_STAGE = "COALESCE(n.stage, CASE WHEN k.node_id GLOB 'junior_*' THEN 'junior' WHEN k.node_id GLOB 'senior_*' THEN 'senior' END)";
const CARD_TITLE = "COALESCE(n.title, '')";
const CARD_VISIBLE = `(k.subject_key <> 'en' OR (k.node_id NOT IN excluded AND NOT ${listening("k.title || ' ' || k.category || ' ' || k.plain_definition")}))`;
const QUESTION_VISIBLE = `${QBANK_USABLE_SQL} AND q.review_status IN ('approved', 'verified')
  AND (q.subject_key <> 'en' OR (COALESCE(q.manual_node_id, '') NOT IN excluded
    AND NOT ${listening('substr(q.stem_text, 1, 100)')}))`;
const scope = (stage, subject) => `(${stage} IN ('junior', 'senior'))
  AND (?1 = '' OR ${stage} = CASE WHEN ?1 = 'art' THEN 'senior' ELSE ?1 END)
  AND (?1 <> 'art' OR ${subject} IN ${ART_SUBJECTS})`;

const contains = field => `instr(lower(${field}), lower(?2)) > 0`;

function bandOf(stage, band) {
  return band === 'art' ? 'art' : stage;
}

function preview(value, limit = 160) {
  const stem = String(value || '').split(/(?:【|\[|\*{2}|\n\s*|^)(?:参考答案|答案解析|答案|正确选项|标准答案|题目解析|解析|详解)(?:】|\]|\*{2}|\s*[:：])/u, 1)[0];
  return [...stem.replace(/<svg\b[\s\S]*?<\/svg>/giu, '').trim()].slice(0, limit).join('');
}

function nodeData(row, band) {
  const shipped = findManualNodeById(row.node_id);
  const path = [...new Set([row.root_title, row.parent_title || shipped?.chapterTitle, row.title].filter(Boolean))];
  return { type: 'node', id: row.node_id, node: row.node_id, band: bandOf(row.stage, band), stage: row.stage,
    subject: row.subject_key, subjectLabel: row.subject_label, title: row.title, path,
    questionCount: Number(row.question_count || 0), cardCount: Number(row.card_count || 0) };
}

function cardData(row, band) {
  return { type: 'card', id: row.kb_id, node: row.node_id, band: bandOf(row.stage, band), stage: row.stage,
    subject: row.subject_key, title: row.title, category: row.category, textbookRef: row.textbook_ref,
    summary: row.plain_definition };
}

function questionData(row, band) {
  const { difficulty } = row;
  return { type: 'question', id: row.q_id, node: row.manual_node_id || '', band: bandOf(row.stage, band), stage: row.stage,
    subject: row.subject_key, title: row.node_title || row.q_id, difficulty,
    difficultyStars: ({ 基础: 2, 中等: 3, 压轴: 5, 培优: 4, 扩展: 4 })[difficulty] || 3,
    questionType: row.question_type, stem: preview(row.stem_text, row.options_json === undefined ? 160 : 12000) };
}

const NODE_COLUMNS = `n.node_id, n.stage, n.subject_key, n.subject_label, n.title,
  p.title AS parent_title, parent_root.title AS root_title`;
const NODE_FROM = `FROM manual_nodes n LEFT JOIN manual_nodes p ON p.node_id = n.parent_id
  LEFT JOIN manual_nodes parent_root ON parent_root.node_id = p.parent_id`;
const NODE_COUNTS = `, descendants(source, node_id) AS (
  SELECT node_id, node_id FROM top_nodes UNION
  SELECT d.source, n.node_id FROM descendants d JOIN manual_nodes n ON n.parent_id = d.node_id
), mothers AS (
  SELECT d.source, COUNT(*) AS total FROM descendants d JOIN top_nodes t ON t.node_id = d.source
  JOIN question_bank q ON q.stage = t.stage AND q.subject_key = t.subject_key AND q.manual_node_id = d.node_id
  WHERE ${QUESTION_VISIBLE} AND ${QBANK_MOTHER_SQL} GROUP BY d.source
), cards AS (
  SELECT d.source, COUNT(*) AS total FROM descendants d JOIN top_nodes t ON t.node_id = d.source
  JOIN knowledge_base k ON k.subject_key = t.subject_key AND k.node_id = d.node_id
  WHERE ${CARD_VISIBLE} GROUP BY d.source
)
SELECT t.*, COALESCE(m.total, 0) AS question_count, COALESCE(c.total, 0) AS card_count
FROM top_nodes t LEFT JOIN mothers m ON m.source = t.node_id LEFT JOIN cards c ON c.source = t.node_id`;
const CARD_COLUMNS = `k.kb_id, k.node_id, ${CARD_STAGE} AS stage, k.subject_key, k.category,
  k.title, k.textbook_ref, k.plain_definition`;
const CARD_FROM = 'FROM knowledge_base k LEFT JOIN manual_nodes n ON n.node_id = k.node_id';
const QUESTION_COLUMNS = `q.q_id, q.stage, q.subject_key, q.manual_node_id, q.difficulty, q.question_type, q.stem_text,
  n.title AS node_title`;
const QUESTION_FROM = 'FROM question_bank q LEFT JOIN manual_nodes n ON n.node_id = q.manual_node_id';

export async function searchGlobal(db, band, query) {
  const [nodes, cards, questions] = await Promise.all([
    db.prepare(`${EXCLUDED}, top_nodes AS (
      SELECT ${NODE_COLUMNS}, n.sort_order, CASE WHEN n.title = ?2 THEN 0 WHEN ${contains('n.title')} THEN 1 ELSE 2 END AS score
      ${NODE_FROM} WHERE ${scope('n.stage', 'n.subject_key')} AND n.node_id NOT IN excluded
      AND (${contains('n.title')} OR n.node_id = ?2 OR ${contains('p.title')})
      ORDER BY score, n.node_level, n.sort_order, n.node_id LIMIT ${RESULT_LIMIT}
    ) ${NODE_COUNTS} ORDER BY t.score, t.sort_order, t.node_id`).bind(band, query).all(),
    db.prepare(`${EXCLUDED} SELECT ${CARD_COLUMNS} ${CARD_FROM}
      WHERE ${scope(CARD_STAGE, 'k.subject_key')} AND ${CARD_VISIBLE}
      AND (k.kb_id = ?2 OR ${contains('k.title')} OR ${contains('k.plain_definition')}
        OR ${contains('k.textbook_ref')} OR ${contains(CARD_TITLE)})
      ORDER BY CASE WHEN k.kb_id = ?2 OR k.title = ?2 THEN 0 WHEN ${contains('k.title')} THEN 1 ELSE 2 END,
        k.kb_id LIMIT ${RESULT_LIMIT}`).bind(band, query).all(),
    db.prepare(`${EXCLUDED} SELECT ${QUESTION_COLUMNS} ${QUESTION_FROM}
      WHERE ${scope('q.stage', 'q.subject_key')} AND ${QUESTION_VISIBLE} AND ${QBANK_MOTHER_SQL}
      AND (${contains('q.q_id')} OR ${contains('q.stem_text')} OR ${contains('n.title')})
      ORDER BY CASE WHEN q.q_id = ?2 THEN 0 WHEN ${contains('n.title')} THEN 1 ELSE 2 END,
        q.q_id LIMIT ${RESULT_LIMIT}`).bind(band, query).all()
  ]);
  return {
    nodes: (nodes.results || []).map(row => nodeData(row, band)),
    cards: (cards.results || []).map(row => cardData(row, band)),
    questions: (questions.results || []).map(row => questionData(row, band))
  };
}

async function getDetail(db, band, type, id) {
  switch (type) {
    case 'node': {
      const row = await db.prepare(`${EXCLUDED}, top_nodes AS (SELECT ${NODE_COLUMNS} ${NODE_FROM}
        WHERE ${scope('n.stage', 'n.subject_key')} AND n.node_id = ?2 AND n.node_id NOT IN excluded) ${NODE_COUNTS}`).bind(band, id).first();
      return row && nodeData(row, band);
    }
    case 'card': {
      const row = await db.prepare(`${EXCLUDED} SELECT ${CARD_COLUMNS} ${CARD_FROM}
        WHERE ${scope(CARD_STAGE, 'k.subject_key')} AND ${CARD_VISIBLE} AND k.kb_id = ?2`).bind(band, id).first();
      return row && cardData(row, band);
    }
    case 'question': {
      const row = await db.prepare(`${EXCLUDED} SELECT ${QUESTION_COLUMNS}, q.options_json ${QUESTION_FROM}
        WHERE ${scope('q.stage', 'q.subject_key')} AND ${QUESTION_VISIBLE} AND q.q_id = ?2`).bind(band, id).first();
      if (!row) return null;
      let options;
      try { options = JSON.parse(row.options_json); } catch { options = []; }
      return { ...questionData(row, band), options: Array.isArray(options) ? options.slice(0, 12).map(option => {
        if (typeof option === 'string') return preview(option, 1000);
        const key = /^[A-H]$/iu.test(option?.key || option?.label || '') ? `${option.key || option.label}. ` : '';
        return `${key}${preview(option?.text || option?.content || option?.label, 1000)}`.trim();
      }).filter(Boolean) : [] };
    }
    default: return null;
  }
}

export async function handleGlobalSearch(request, env, url = new URL(request.url), ctx) {
  const reply = (data, status = 200, headers = {}) => Response.json(data, { status, headers: {
    'Cache-Control': status === 200 ? 'public, max-age=30, s-maxage=120' : 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers
  } });
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  const band = (url.searchParams.get('band') || '').replace(/^all$/u, '').replace(/^art_culture$/u, 'art');
  if (!['', 'junior', 'senior', 'art'].includes(band)) return reply({ error: 'invalid_band', message: '请选择有效学段。' }, 400);
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  try {
    if (url.pathname.endsWith('/detail')) {
      const type = url.searchParams.get('type');
      const id = url.searchParams.get('id') || '';
      if (!SAFE_ID.test(id) || !['node', 'card', 'question'].includes(type)) return reply({ error: 'invalid_target' }, 400);
      const detail = await getDetail(env.DB, band, type, id);
      return detail ? reply({ ok: true, detail }) : reply({ error: 'not_found', message: '当前范围暂无可浏览的内容。' }, 404);
    }
    const query = (url.searchParams.get('q') || '').normalize('NFKC').trim().slice(0, 80);
    if (!query) return reply({ ok: true, groups: { nodes: [], cards: [], questions: [] } });
    const cache = ctx?.waitUntil ? globalThis.caches?.default : null;
    const cacheUrl = new URL(url.pathname, url.origin);
    cacheUrl.search = new URLSearchParams({ q: query, band }).toString();
    const cacheKey = new Request(cacheUrl);
    const cached = cache && await cache.match(cacheKey).catch(() => null);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set('Server-Timing', 'search-cache;desc="HIT"');
      return new Response(cached.body, { status: cached.status, headers });
    }
    const started = performance.now();
    const groups = await searchGlobal(env.DB, band, query);
    const response = reply({ ok: true, groups }, 200, { 'Server-Timing': `d1;dur=${(performance.now() - started).toFixed(1)}` });
    if (cache) ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    console.error('Global search request failed', error?.message || 'Database error');
    return reply({ error: 'search_unavailable', message: '搜索暂不可用，请稍后再试。' }, 503);
  }
}

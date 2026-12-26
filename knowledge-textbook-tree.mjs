import { knowledgeTitle } from './knowledge-curriculum.mjs';
import { QBANK_USABLE_SQL } from './qbank-library.mjs';
import { containsEnglishAudio, ENGLISH_WRITTEN_QUESTION_SQL } from './src/english-written-scope.mjs';

const verifiedPracticeSql = `${QBANK_USABLE_SQL} AND ${ENGLISH_WRITTEN_QUESTION_SQL} AND q.review_status IN ('approved','verified')`;

function tableUnavailable(error) {
  return /no such table: (?:main\.)?(?:knowledge_textbook_(?:books|chapters|sections)|knowledge_card_(?:placements|supplements|practice_links))\b/i.test(error.message);
}

function sourceUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? value : '';
  } catch {
    return '';
  }
}

export async function loadTextbookPlacements(db, { subjectKey, kbId, sectionId } = {}) {
  const filters = [];
  const args = [];
  if (subjectKey) {
    filters.push('b.subject_key=?');
    args.push(subjectKey);
  }
  if (kbId) {
    filters.push('p.kb_id=?');
    args.push(kbId);
  }
  if (sectionId) {
    filters.push('p.section_id=?');
    args.push(sectionId);
  }
  const clauses = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
  let results;
  try {
    ({ results = [] } = await db.prepare(`SELECT p.kb_id, p.sort_order, g.textbook_ref AS guide_ref,
        b.book_id, b.stage, b.subject_key, b.title AS book_title, b.edition, b.source_url AS book_source, b.sort_order AS book_order,
        c.chapter_id, c.title AS chapter_title, c.sort_order AS chapter_order,
        s.section_id, s.title AS section_title, s.source_url AS section_source, s.sort_order AS section_order
      FROM knowledge_card_placements p
      JOIN knowledge_card_supplements g ON g.kb_id=p.kb_id AND g.review_status='approved'
      JOIN knowledge_textbook_sections s ON s.section_id=p.section_id
      JOIN knowledge_textbook_chapters c ON c.chapter_id=s.chapter_id
      JOIN knowledge_textbook_books b ON b.book_id=c.book_id
      JOIN knowledge_base k ON k.kb_id=p.kb_id AND k.subject_key=b.subject_key
      ${clauses}`).bind(...args).all());
  } catch (error) {
    if (tableUnavailable(error)) return new Map();
    throw error;
  }
  return new Map(results.flatMap(row => {
    if (row.subject_key === 'en' && [row.book_title,row.chapter_title,row.section_title].some(containsEnglishAudio)) return [];
    return [[row.kb_id, {
      book: { id: row.book_id, title: knowledgeTitle(row.book_title), edition: row.edition,
        order: row.book_order, sourceUrl: sourceUrl(row.book_source) },
      chapter: { id: row.chapter_id, title: knowledgeTitle(row.chapter_title), group: '',
        index: row.chapter_order, stage: row.stage, subjectKey: row.subject_key },
      section: { id: row.section_id, title: knowledgeTitle(row.section_title), index: row.section_order,
        sourceUrl: sourceUrl(row.section_source) },
      textbookRef: row.guide_ref,
      sortOrder: row.sort_order
    }]];
  }));
}

export async function loadTextbookPractice(db, card, allowedNodes, offset, limit) {
  const stage = card.chapter.stage;
  const subject = card.chapter.subjectKey;
  const nodes = allowedNodes ? JSON.stringify(allowedNodes) : null;
  const where = `l.kb_id=? AND q.stage=? AND q.subject_key=? AND ${verifiedPracticeSql}
    AND (? IS NULL OR q.manual_node_id IN (SELECT value FROM json_each(?)))`;
  const args = [card.kb_id,stage,subject,nodes,nodes];
  try {
    const [count, loaded] = await Promise.all([
      db.prepare(`SELECT count(*) AS total FROM knowledge_card_practice_links l
        CROSS JOIN question_bank q ON q.q_id=l.q_id WHERE ${where}`).bind(...args).first(),
      db.prepare(`SELECT q.q_id, q.manual_node_id, q.question_type, substr(q.stem_text, 1, 120) AS preview
        FROM knowledge_card_practice_links l CROSS JOIN question_bank q ON q.q_id=l.q_id
        WHERE ${where} ORDER BY l.sort_order,q.q_id LIMIT ? OFFSET ?`).bind(...args,limit,offset).all()
    ]);
    return {
      count: Number(count?.total || 0), questions: (loaded.results || []).map(item => ({
        questionId: item.q_id, nodeId: item.manual_node_id, typeTag: item.question_type, stemPreview: item.preview
      }))
    };
  } catch (error) {
    if (tableUnavailable(error)) return { count: 0, questions: [] };
    throw error;
  }
}

export async function loadTextbookSectionPractice(db,section,cards,offset,limit) {
  if (!cards.length) return {count:0,nodeIds:[],questions:[]};
  // Start at the small, authorized list. Looking up each link by kb_id prevents
  // a full scan of the link table for every usable question in the subject.
  const from = `FROM json_each(?) AS access
    CROSS JOIN knowledge_card_practice_links l ON l.kb_id=json_extract(access.value,'$.kbId')
    CROSS JOIN question_bank q ON q.q_id=l.q_id
    WHERE q.stage=? AND q.subject_key=? AND ${verifiedPracticeSql}
      AND (json_extract(access.value,'$.allowedNodeIds') IS NULL
        OR q.manual_node_id IN (SELECT value FROM json_each(access.value,'$.allowedNodeIds')))`;
  const args = [JSON.stringify(cards),section.stage,section.subjectKey];
  try {
    const [count,{results = []}] = await Promise.all([
      db.prepare(`SELECT count(DISTINCT q.q_id) AS total ${from}`).bind(...args).first(),
      db.prepare(`SELECT q.q_id,q.manual_node_id,q.question_type,substr(q.stem_text,1,120) AS preview ${from}
        GROUP BY q.q_id ORDER BY min(l.sort_order),q.q_id LIMIT ? OFFSET ?`).bind(...args,limit,offset).all()
    ]);
    return {
      count:Number(count?.total || 0),nodeIds:[],questions:results.map(item => ({
        questionId:item.q_id,nodeId:item.manual_node_id,typeTag:item.question_type,stemPreview:item.preview
      }))
    };
  } catch (error) {
    if (tableUnavailable(error)) return {count:0,nodeIds:[],questions:[]};
    throw error;
  }
}

export async function countTextbookPractice(db, placements) {
  if (!placements.length) return [];
  try {
    const { results = [] } = await db.prepare(`SELECT l.kb_id, q.q_id, q.stage, q.subject_key
      FROM knowledge_card_practice_links l CROSS JOIN question_bank q ON q.q_id=l.q_id
      WHERE l.kb_id IN (SELECT value FROM json_each(?)) AND ${verifiedPracticeSql}`)
      .bind(JSON.stringify(placements.map(row => row.kb_id))).all();
    return results;
  } catch (error) {
    if (tableUnavailable(error)) return [];
    throw error;
  }
}

import fs from 'node:fs';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import { retrieveTopKManualNodes } from '../question-ingestor.mjs';

// Queue forecasts never substitute a catalog ID in a question. The importer makes its
// final selection from each question's own subject, evidence and completed explanation.
const nodes = FULL_MANUAL_CATALOG.senior.geo.flatNodes;
const byId = new Map(nodes.map(node => [node.nodeId, node]));
const searchTerms = Object.entries(JSON.parse(fs.readFileSync(new URL('./geo_leaf_search_terms.json', import.meta.url), 'utf8')));
const normalize = text => String(text || '').normalize('NFKC').replace(/\s+/g, '');
const leafTopic = title => normalize(title).replace(/^【[^】]*】/, '').replace(/^(?:知识|拓展|类型|专题)\d*[:：]*/, '');
function forecast(q) {
  if (q.manual_node_id && byId.has(q.manual_node_id)) return q.manual_node_id;
  const scope = normalize(q.topic_hint);
  const evidence = normalize((q.prompt || q.question_text || '').split('【题干】').at(-1));
  const options = q.options || [];
  const candidates = retrieveTopKManualNodes('senior', 'geo', {stem:q.question_text, scope:q.topic_hint, options,
    questionType:q.question_type, evidence:q.figure_fact || ''}, 12);
  for (const candidate of candidates) {
    const key = leafTopic(candidate.title);
    // Require the specific leaf topic in the verified task/knowledge hint. Generic
    // chapter overlap, inverse document frequency and a zero count alone are insufficient.
    if (key.length >= 2 && (scope.includes(key) || (key.length >= 4 && evidence.includes(key)))) return candidate.nodeId;
  }
  const leads = searchTerms.filter(([id, terms]) => byId.has(id) && terms.some(term => scope.includes(term) || evidence.includes(term)));
  if (leads.length === 1) return leads[0][0];
  const corroborated = candidates.filter(candidate => leads.some(([id]) => id === candidate.nodeId));
  return corroborated.length === 1 ? corroborated[0].nodeId : null;
}
if (process.argv[2] === 'catalog') {
  console.log(JSON.stringify(nodes.map(n => ({id:n.nodeId,title:n.title,chapter_id:n.chapterId,
    chapter:n.chapterTitle,book:n.chapterGroup,sort:n.sortOrder}))));
} else if (process.argv[2] === 'forecast') {
  const papers = JSON.parse(fs.readFileSync(0, 'utf8'));
  console.log(JSON.stringify(papers.map(p => p.questions.map(forecast))));
} else {
  throw new Error('Expected catalog or forecast');
}

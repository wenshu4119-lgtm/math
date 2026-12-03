import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { banned, blankAnalysis, database, directory, listening, namespace, quote, remote, subjects, terminal, usable, writtenNode } from './d1.mjs';

const phase = process.argv[2] ?? 'baseline';
if (!['baseline','final','refresh'].includes(phase)) throw new Error('Use baseline, refresh, or final');
const name = phase === 'baseline' ? 'audit-gap-report.json' : `audit-${phase}-report.json`;
const destination = join(directory, name);
if (phase === 'baseline' && existsSync(destination)) throw new Error('Baseline exists. Use refresh for a new audit.');

const keys = Object.values(subjects).map(quote).join(',');
const started = new Date().toISOString();
const counts = remote('--command', `
  WITH nodes AS (
    SELECT n.node_id,n.subject_key,n.title,n.parent_id,n.node_level
    FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key IN (${keys}) AND ${terminal()} AND ${writtenNode()}
  )
  SELECT n.*,COUNT(q.q_id) AS current_count,
    MAX(0,10-COUNT(q.q_id)) AS gap,
    SUM(CASE WHEN q.difficulty='基础' THEN 1 ELSE 0 END) AS basic,
    SUM(CASE WHEN q.difficulty='中等' THEN 1 ELSE 0 END) AS intermediate,
    SUM(CASE WHEN q.difficulty='压轴' THEN 1 ELSE 0 END) AS advanced,
    SUM(CASE WHEN q.q_id GLOB '${namespace}*' THEN 1 ELSE 0 END) AS backfill_count
  FROM nodes n LEFT JOIN question_bank q ON q.stage='senior' AND q.subject_key=n.subject_key
    AND q.manual_node_id=n.node_id AND ${usable()}
  GROUP BY n.node_id ORDER BY n.subject_key,n.node_id;
  SELECT q.subject_key, COUNT(*) AS total_questions,
    SUM(CASE WHEN ${usable()} THEN 1 ELSE 0 END) AS usable_questions,
    SUM(CASE WHEN ${blankAnalysis()} THEN 1 ELSE 0 END) AS blank_analysis,
    SUM(CASE WHEN ${banned()} THEN 1 ELSE 0 END) AS banned_copy,
    SUM(CASE WHEN q.subject_key='en' AND (${listening('q')}) THEN 1 ELSE 0 END) AS listening_rows,
    SUM(CASE WHEN q.q_id GLOB '${namespace}*' THEN 1 ELSE 0 END) AS backfill_rows,
    SUM(CASE WHEN q.q_id GLOB '${namespace}*' AND (${blankAnalysis()} OR ${banned()} OR NOT (${usable()})) THEN 1 ELSE 0 END) AS new_noncompliant_rows
  FROM question_bank q WHERE q.stage='senior' AND q.subject_key IN (${keys}) GROUP BY q.subject_key;
  SELECT n.node_id,n.title,n.parent_id FROM manual_nodes n
    WHERE n.stage='senior' AND n.subject_key='en' AND ${terminal()} AND NOT (${writtenNode()}) ORDER BY n.node_id;
  SELECT COUNT(*) AS banned_copy_all_question_bank FROM question_bank q WHERE ${banned()};
  SELECT COUNT(*) AS banned_copy_catalog FROM manual_nodes WHERE instr(title, char(20860,32844)) > 0;
  SELECT COUNT(*) AS banned_copy_knowledge_docs FROM knowledge_base_docs WHERE instr(title || char(10) || content_markdown, char(20860,32844)) > 0;
  SELECT q.stage,q.subject_key,q.q_id FROM question_bank q WHERE ${banned()} ORDER BY q.stage,q.subject_key,q.q_id;
`);
if (counts.length !== 7) throw new Error('Incomplete audit response');
const [leaves, totals, listeningNodes, allCopy, catalogCopy, knowledgeCopy, copyRows] = counts.map(result => result.results);
const baseline = phase === 'baseline' ? null : JSON.parse(readFileSync(join(directory,'audit-gap-report.json'),'utf8'));

const report = {
  phase, database, remote: true, started_at_utc: started, completed_at_utc: new Date().toISOString(), threshold: 10,
  leaf_definition: '高中 manual_nodes 中同学段、同学科无子节点。英语排除听力叶子。',
  usable_definition: '同学段、同学科、直接挂载到叶子。题干、答案和解析均非空，排除作废及无效状态；政治仅计 approved；英语排除听力。',
  total_questions_definition: '高中 question_bank 原始行数，含未挂载、历史作废和旧听力记录，用于与有效量区分。',
  excluded_english_listening_leaves: listeningNodes,
  ...allCopy[0], ...catalogCopy[0], ...knowledgeCopy[0],
  banned_copy_question_ids: copyRows,
  subjects: {}
};
for (const [subject,key] of Object.entries(subjects)) {
  const rows = leaves.filter(row => row.subject_key === key);
  if (!rows.length) throw new Error(`Production catalog missing ${subject}`);
  const { subject_key, ...qTotals } = totals.find(row => row.subject_key === key) ?? {};
  const gaps = rows.filter(row => row.gap > 0).map(({ subject_key: _, ...row }) => row);
  const completeLeaves = rows.filter(row => row.gap === 0).map(({ subject_key: _, ...row }) => row);
  const before = baseline?.subjects[subject];
  report.subjects[subject] = {
    d1_subject_key: key, leaf_count: rows.length, gap_node_count: gaps.length,
    gap_questions: gaps.reduce((sum, row) => sum + row.gap, 0),
    min_questions_per_leaf_node: Math.min(...rows.map(row => row.current_count)),
    ...qTotals,
    ...(before ? {
      baseline_gap_node_count: before.gap_node_count,
      baseline_gap_questions: before.gap_questions,
      inserted_by_this_track: qTotals.backfill_rows - before.backfill_rows,
      completed_leaves_with_backfill: completeLeaves.filter(row => row.backfill_count > 0).length,
      completed_leaves_with_backfill_meeting_tiers: completeLeaves.filter(row => row.backfill_count > 0
        && row.basic >= 5 && row.intermediate >= 4 && row.advanced >= 1).length
    } : {}),
    gaps, complete_leaves: completeLeaves
  };
}
const summaries = Object.values(report.subjects);
const sum = name => summaries.reduce((total, entry) => total + (entry[name] ?? 0), 0);
report.total = Object.fromEntries(['leaf_count','gap_node_count','gap_questions','total_questions','usable_questions',
  'blank_analysis','listening_rows','new_noncompliant_rows','inserted_by_this_track','completed_leaves_with_backfill',
  'completed_leaves_with_backfill_meeting_tiers'].map(name => [name,sum(name)]));
report.total.min_questions_per_leaf_node = Math.min(...summaries.map(entry => entry.min_questions_per_leaf_node));
report.acceptance = {
  all_leaf_nodes_at_least_10: report.total.min_questions_per_leaf_node >= 10,
  all_senior_explanations_nonempty: report.total.blank_analysis === 0,
  no_senior_english_listening_questions: report.total.listening_rows === 0,
  no_banned_copy_in_audited_tables: report.banned_copy_all_question_bank + report.banned_copy_catalog + report.banned_copy_knowledge_docs === 0
};
writeFileSync(destination, JSON.stringify(report, null, 2) + '\n', { encoding: 'utf8', flag: phase === 'baseline' ? 'wx' : 'w' });
console.table(Object.fromEntries(Object.entries(report.subjects).map(([key, { gaps, complete_leaves, ...summary }]) => [key, summary])));
console.log(JSON.stringify({ total:report.total, acceptance:report.acceptance },null,2));
if (phase === 'final' && Object.values(report.acceptance).some(value => !value)) process.exitCode = 2;

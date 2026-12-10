import { artStudyDate } from './art-study-cycle.mjs';
import { GAOKAO_WEEKLY_BLUEPRINTS } from './art-gaokao-weekly-blueprints.mjs';

const FOUNDATION_SUBJECT = { phys: 'physics', chem: 'chemistry', bio: 'biology' };
const PICTURE = /^(?:https:\/\/(?:art\.)?mrxu\.uk)?\/?(?:api\/v1\/)?(art-(?:100d|120d|cn-weekly))\/(?:images\/)?([a-f0-9]{64}\.webp)$/;
const CHOICE_KEY = /^[A-Z]$/;
const COMPLETE_QUESTION = /(综合题|材料分析|实验题|计算题|解答题|证明题|阅读材料回答|作文|写作)/;
const ANSWER_MARKER = /(?:^|\n)\s*(?:【(?:参考)?答案】|(?:标准|参考)?答案\s*[：:]|【(?:答案)?解析】|(?:答案)?解析\s*[：:])/;
export const allWeekly = async query => (await query.all()).results || [];

const CN_LANGUAGE_NATIONAL_II = [
  {kind:'single',points:3}, {kind:'single',points:3}, {kind:'subjective',points:3},
  {kind:'subjective',points:3}, {kind:'subjective',points:6}
];

export function cnSupplementSlots(section, edition) {
  if (edition === '2025-national-ii') return section === 'cn-language' ? CN_LANGUAGE_NATIONAL_II : null;
  if (edition !== 'national-i-format' || !['cn-classical', 'cn-language'].includes(section)) return null;
  return GAOKAO_WEEKLY_BLUEPRINTS.cn.sections.find(item => item.key === section).slots;
}

export function parseWeekly(value, fallback) {
  if (value && typeof value === 'object') return value;
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
}

export function normalizedSubjectNodeTitle(value) {
  return String(value || '').normalize('NFKC').trim()
    .replace(/^[【\[]第[^】\]]+[】\]]/, '')
    .replace(/^\d{1,4}[.)、:\s]+/, '')
    .replace(/^(?:(?:考点|知识点|知识|题型|拓展|综合|专题|第)[\s\d一二三四五六七八九十]{1,12}[)）.、:：/\s]*)+/, '')
    .replace(/^[\s\d一二三四五六七八九十]{1,12}[)）.、:：/\s]+/, '')
    .replace(/[\s\p{P}]/gu, '').toLowerCase();
}

function nodeResolver(entries) {
  const known = new Set();
  const unique = new Map();
  for (const row of entries) {
    known.add(row.node_id);
    const title = normalizedSubjectNodeTitle(row.title);
    if (title.length < 3) continue;
    unique.set(title, unique.has(title) ? null : row.node_id);
  }
  return (explicit, title) => {
    if (explicit) return known.has(explicit) ? explicit : null;
    for (const part of String(title || '').split(' · ').reverse()) {
      const id = unique.get(normalizedSubjectNodeTitle(part));
      if (id) return id;
    }
    return null;
  };
}

export function weeklyAssetKey(source) {
  const value = typeof source === 'string' ? source : source?.key || source?.url;
  const match = typeof value === 'string' && PICTURE.exec(value);
  return match ? match[1] + '/' + match[2] : null;
}

function media(source) {
  if (!Array.isArray(source)) return [];
  return source.map(weeklyAssetKey);
}

function cleanStem(value) {
  const text = String(value || '').trim();
  if (ANSWER_MARKER.test(text) || /<\/?[a-z!][^>]*>/i.test(text) ||
      /!\[[^\]]*\]\(|data:image\/|(?:https?:)?\/\/\S+\.(?:png|jpe?g|webp|gif|svg)/i.test(text)) return '';
  return text;
}

function displayText(value) {
  return typeof value === 'string' ? value.trim() : Array.isArray(value)
    ? value.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim()) : '';
}

function cleanChoice(value) {
  const choices = parseWeekly(value, []);
  if (!Array.isArray(choices)) return [];
  return choices.map((choice, index) => {
    const fallback = String.fromCharCode(65 + index);
    const marked = typeof choice === 'string' ? /^\s*([A-Z])[.．、:：]\s*/.exec(choice) : null;
    const key = marked?.[1] || (typeof choice === 'object' && (choice?.key || choice?.label)) || fallback;
    const text = cleanStem(typeof choice === 'string'
      ? choice.slice(marked?.[0].length || 0) : choice?.text || choice?.content);
    return { key, text };
  });
}

function choiceAnswer(value, options) {
  const letters = String(Array.isArray(value) ? value.join('') : value ?? '').normalize('NFKC')
    .toUpperCase().trim().replace(/[\s,，;；、]+/g, '');
  const distinct = [...new Set([...letters])];
  return distinct.length && letters.length === distinct.length &&
    distinct.every(key => options.some(option => option.key === key)) ? distinct.join('') : '';
}

function metadata(value) {
  const data = value?.weeklyExam ?? value?.gaokaoWeekly;
  if (!data || typeof data.section !== 'string') return null;
  return {
    section: data.section, group: typeof data.group === 'string' ? data.group : '',
    position: Number(data.position), material: cleanStem(data.material),
    materialImages: media(data.materialImages), nodeIds: Array.isArray(data.nodeIds) ? data.nodeIds : []
  };
}

function makeQuestion({ sourceType, sourceId, nodeId, stem, imageRefs, solutionRefs, choices,
  answer, explanation, kind, section, approved, qbankId = '', difficulty = '', fingerprint = '' }) {
  const images = media(imageRefs);
  const solutionImages = media(solutionRefs).filter(Boolean);
  const prompt = cleanStem(stem);
  if (!nodeId || !prompt || images.includes(null) || /\{\{image:(\d+)\}\}/g.test(prompt) &&
      [...prompt.matchAll(/\{\{image:(\d+)\}\}/g)].some(match => !images[Number(match[1]) - 1])) return null;

  const options = cleanChoice(choices);
  const seenOptions = new Set(options.map(option => option.key));
  const goal = displayText(answer);
  const key = choiceAnswer(goal, options);
  if ((kind === 'single' || kind === 'multiple') && (!key || seenOptions.size < 2 ||
      seenOptions.size !== options.length || options.some(option => !CHOICE_KEY.test(option.key) || !option.text) ||
      (kind === 'single' ? key.length !== 1 : key.length < 2))) return null;
  if (kind === 'subjective' && !goal?.length && !String(explanation || '').trim() && !solutionImages.length) return null;
  if (kind === 'fill' && (!goal?.length || /\{\{(?:blank|image:)/.test(String(goal)))) return null;
  return {
    id: sourceType + ':' + sourceId, qbankId, nodeIds: [nodeId, ...new Set(section?.nodeIds || [])], sourceType,
    kind, stem: prompt, images, solutionImages, choices: options,
    answer: options.length ? key : goal, explanation: String(explanation || '').trim(),
    sectionMeta: section, approved, difficulty, fingerprint: fingerprint || normalizedSubjectNodeTitle(prompt)
  };
}

function foundationQuestion(row, resolve) {
  const info = parseWeekly(row.source, {});
  const nodeId = resolve(info.manualNodeId || info.manual_node_id || info.nodeId, row.module);
  const options = cleanChoice(row.options);
  const key = choiceAnswer(row.answer, options);
  const section = metadata(info);
  const kind = row.grading_mode === 'choice' ? (key.length > 1 ? 'multiple' : 'single')
    : row.grading_mode === 'exact' ? 'fill' : 'subjective';
  const complete = info.fullQuestion === true || section || COMPLETE_QUESTION.test(info.questionType || '') ||
    /(?:阅读|根据)(?:下列|以下|图文|文字|上述)*材料[，,。\s]*(?:完成|回答)/.test(row.stem);
  return makeQuestion({
    sourceType: '120d', sourceId: row.question_id, nodeId, stem: row.stem, imageRefs: parseWeekly(row.images, []),
    solutionRefs: parseWeekly(row.solution_images, []), choices: row.options, answer: row.answer,
    explanation: row.analysis, kind, section, approved: kind !== 'subjective' || complete
  });
}

function cardQuestion(row, resolve) {
  const expected = parseWeekly(row.answers, []);
  const blanks = [...row.student_test_content.matchAll(/\{\{blank\}\}/g)].length;
  if (!blanks || !Array.isArray(expected) || expected.length !== blanks ||
      !expected.every(value => typeof value === 'string' && value.trim())) return null;
  return makeQuestion({
    sourceType: '100d', sourceId: row.item_id, nodeId: resolve(row.manual_node_id || row.node_id, row.chapter),
    stem: row.student_test_content, imageRefs: parseWeekly(row.student_images, []), choices: [],
    solutionRefs: parseWeekly(row.teacher_images, []), answer: expected, explanation: row.teacher_recite_content,
    kind: 'fill', approved: row.answer_mode === 'auto'
  });
}

const CHINESE_GROUPS = {
  信息类文本阅读: 'cn-info', 文学类文本阅读: 'cn-literature', 文言文阅读: 'cn-classical',
  诗歌鉴赏: 'cn-poetry', 语言文字运用: 'cn-language', 名篇名句默写: 'cn-memory', 材料作文: 'cn-composition'
};

const REVIEWED_CHINESE_SECTION = { info: 'cn-info', lit: 'cn-literature', poem: 'cn-poetry',
  classical: 'cn-classical', language: 'cn-language', dicta: 'cn-memory', essay: 'cn-composition' };

function existingReviewedChineseSection(row, study) {
  const match = /^(art_hubei_cn_v1_p(?:0[1-9]|10)_([a-z]+))_q(\d{2})$/.exec(row.q_id);
  if (!match || !Number.isInteger(study?.paper) || study.group?.id !== match[1] ||
      study.group.key !== match[2] || String(study.question?.no) !== String(Number(match[3]))) return null;
  const section = REVIEWED_CHINESE_SECTION[match[2]];
  if (!section) return null;
  if (section === 'cn-memory' || section === 'cn-composition') {
    return { section, group: '', position: 0, material: '', materialImages: [], nodeIds: [] };
  }
  const positions = study.group.positions;
  if (!Array.isArray(positions)) return null;
  const position = positions.map(String).indexOf(String(study.question.no)) + 1;
  const material = cleanStem(study.group.text);
  const stem = cleanStem(study.question.ask);
  if (!position || !material || !stem) return null;
  return { section, group: study.group.id, position, material, materialImages: [], nodeIds: [], stem };
}
function existingChineseSection(row, study) {
  if (!study?.homologousPack || !row.q_id.startsWith('hubei_real_homologous_v1_cn_')) return null;
  const group = study.group;
  const section = CHINESE_GROUPS[group?.name];
  if (!section || typeof group.key !== 'string') return null;
  if (section === 'cn-memory' || section === 'cn-composition') {
    return { section, group: '', position: 0, material: '', materialImages: [], nodeIds: [] };
  }
  const end = row.stem_text.lastIndexOf('\n\n');
  if (end < 0) return null;
  const material = cleanStem(row.stem_text.slice(0, end));
  const stem = cleanStem(row.stem_text.slice(end + 2));
  const slot = Number(row.q_id.split('_').at(-1));
  if (!material || !stem || !Number.isInteger(slot)) return null;
  return { section, group: group.key, position: slot, material, materialImages: [], nodeIds: [], stem, native: true };
}

const ENGLISH_MULTIPART = { 阅读理解整篇: 'en-reading', 阅读理解: 'en-reading', 七选五: 'en-gap', 完形填空: 'en-cloze', 语法填空: 'en-grammar' };
const ENGLISH_WRITING = { 应用文写作: 'en-letter', 读后续写: 'en-continuation' };

function existingEnglishQuestions(row, study, nodeId) {
  const parts = study?.multipart?.items;
  const section = ENGLISH_MULTIPART[study?.multipart?.category];
  const material = cleanStem(study?.fullPassage);
  if (!nodeId || !section || !material || !Array.isArray(parts) ||
      parts.some((item, index) => Number(item.number) !== index + 1)) return [];
  const validSize = section === 'en-reading' ? [3, 4].includes(parts.length) :
    parts.length === { 'en-gap': 5, 'en-cloze': 15, 'en-grammar': 10 }[section];
  if (!validSize) return [];
  const kind = section === 'en-grammar' ? 'fill' : 'single';
  const prepared = parts.map((item, index) => makeQuestion({
    sourceType: 'qbank', sourceId: row.q_id + ':' + (index + 1), qbankId: row.q_id, nodeId,
    stem: item.stem, imageRefs: [], solutionRefs: [], choices: item.options, answer: item.answer,
    explanation: item.analysis, kind, approved: true,
    section: { section, group: row.q_id, position: index + 1, material, materialImages: [],
      nodeIds: Array.isArray(item.nodeIds) ? item.nodeIds : [] },
    fingerprint: row.q_id + ':' + (index + 1)
  }));
  return prepared.every(Boolean) ? prepared : [];
}

const REVIEWED_ENGLISH_SECTIONS = {
  '01': { section: 'en-reading-a', start: 21, count: 3 },
  '02': { section: 'en-reading-b', start: 24, count: 4 },
  '03': { section: 'en-reading-c', start: 28, count: 4 },
  '04': { section: 'en-reading-d', start: 32, count: 4 },
  '05': { section: 'en-gap', start: 36, count: 5 },
  '06': { section: 'en-cloze', start: 41, count: 15 },
  '07': { section: 'en-grammar', start: 56, count: 10 }
};

function existingReviewedEnglishQuestions(row, study, nodeId) {
  const match = /^qb_en_hb_s(?:0[1-9]|1[0-4])_(0[1-7])$/.exec(row.q_id);
  if (!match || !nodeId || typeof study?.meta?.paperType !== 'string') return [];
  const { section, start, count } = REVIEWED_ENGLISH_SECTIONS[match[1]];
  const items = study.questionAnalyses;
  if (!Array.isArray(items) || items.length !== count || items.some((item, index) => Number(item?.qNo) !== start + index)) return [];
  const prompt = String(row.stem_text || '').normalize('NFC');
  const boundary = section === 'en-grammar' ? prompt.length : section === 'en-gap'
    ? prompt.search(/^\s*A[.．、]\s+\S/m) : prompt.search(new RegExp('^\\s*' + start + '[.．、]\\s*\\S', 'm'));
  const material = boundary > 0 ? cleanStem(prompt.slice(0, boundary)) : '';
  if (!material || material.length < 120 || /^(?:answers?|solution|explanation)\s*:/im.test(material)) return [];
  const kind = section === 'en-grammar' ? 'fill' : 'single';
  const prepared = items.map((item, index) => {
    const options = kind === 'fill' ? [] : section === 'en-gap' ? study.optionsPool : item.options;
    if (kind === 'single' && (!Array.isArray(options) || options.length !== (section === 'en-gap' ? 7 : 4))) return null;
    return makeQuestion({
      sourceType: 'qbank', sourceId: row.q_id + ':' + (index + 1), qbankId: row.q_id, nodeId,
      stem: item.stem, imageRefs: [], solutionRefs: [], choices: options, answer: item.answer,
      explanation: item.analysis, kind, approved: true,
      section: { section, group: row.q_id, position: index + 1, material, materialImages: [], nodeIds: [] },
      fingerprint: row.q_id + ':' + (index + 1)
    });
  });
  return prepared.every(Boolean) ? prepared : [];
}
function hasAuditedTextOnlyMath(row) {
  if (row.subject_key !== 'math' || !/^hubei_real_homologous_v1_math_(?:0[1-9]|[1-4]\d|50)$/.test(row.q_id)) return false;
  const { homologousPack } = parseWeekly(row.math_study_json, {});
  if (homologousPack?.sourceLabel !== '湖北新高考/武汉调考同源母题' ||
      !['single','multiple','fill'].includes(homologousPack.form)) return false;
  // The audited pack includes complete text for these 50 objective items.
  // Its illustrative diagrams may give away part of an answer, so closed papers use the text alone.
  const requiresFigure = /(?:如|见|读|据|由|根据|结合|观察|对应)(?:下列|下面|以下|所给|上|下|附|右|左)?[图表](?:所|示|中|\d|[一二三四甲乙丙丁]|[A-D]|[（(])?|[上下左右题附][图表](?!像)|[图表](?:所示|中所|中给|上给|显示|\s*\d+)|\{\{image:\d+\}\}/;
  const prompt = [row.stem_text, ...cleanChoice(row.options_json).map(option => option.text)].join('\n');
  return !requiresFigure.test(prompt);
}

function motherQuestions(row, resolve) {
  const studies = ['en_study_json', 'cn_study_json', 'math_study_json', 'hist_study_json', 'politics_study_json'];
  const explicit = studies.map(key => metadata(parseWeekly(row[key], {}))).find(Boolean);
  const english = parseWeekly(row.en_study_json, {});
  const chinese = parseWeekly(row.cn_study_json, {});
  const nodeId = resolve(row.manual_node_id);
  if (row.listening_audio_url || (row.diagram_svg && !hasAuditedTextOnlyMath(row))) return [];
  if (!explicit && row.subject_key === 'en' && english.multipart && english.fullPassage) {
    return existingEnglishQuestions(row, english, nodeId);
  }
  if (!explicit && row.subject_key === 'en' && /^qb_en_hb_s(?:0[1-9]|1[0-4])_0[1-7]$/.test(row.q_id)) {
    return existingReviewedEnglishQuestions(row, english, nodeId);
  }
  const writing = row.subject_key === 'en' && ENGLISH_WRITING[row.question_type];
  const section = explicit || existingReviewedChineseSection(row, chinese) || existingChineseSection(row, chinese) ||
    (writing ? { section: writing, group: '', position: 0, material: '', materialImages: [], nodeIds: [] } : null);
  const options = cleanChoice(row.options_json);
  const key = choiceAnswer(row.answer_text, options);
  const type = String(row.question_type || '').toLowerCase();
  const kind = options.length ? (key.length > 1 ? 'multiple' : 'single')
    : /(?:^fill$|^blank$|填空|默写)/.test(type) ? 'fill'
      : /(?:subjective|solution|essay|^short_answer$|^comprehensive$|^short$|^解答$|简答|问答|实验|论述)/.test(type) ||
        COMPLETE_QUESTION.test(type) || section ? 'subjective' : null;
  if (!kind) return [];
  const stem = section?.stem || row.stem_text;
  // Reviewed Chinese reading rows share the bank's passage-level signature.
  // Distinguish their individual prompts and choices while still rejecting an actual duplicate item.
  const fingerprint = row.subject_key === 'cn' && section?.group
    ? normalizedSubjectNodeTitle([section.material, stem, ...options.map(option=>option.text)].join('\n'))
    : row.semantic_sig || '';
  const question = makeQuestion({
    sourceType: 'qbank', sourceId: row.q_id, qbankId: row.q_id, nodeId,
    stem, imageRefs: row.image_url ? [row.image_url] : [], solutionRefs: [], choices: row.options_json,
    answer: row.answer_text, explanation: row.analysis_text, kind, section, approved: true,
    difficulty: row.difficulty, fingerprint
  });
  return question ? [question] : [];
}

const PROGRESS_DATE = key => "CASE WHEN length(" + key + ")=10 THEN " + key + " ELSE date(" + key + ",'+8 hours') END";

function completedCourse(db, studentId, key, subjectKey, today) {
  return allWeekly(db.prepare(`SELECT * FROM ${key} WHERE student_id=? AND subject_key=?
    AND ${PROGRESS_DATE('graded_on')}<=? ORDER BY day_index`).bind(studentId, subjectKey, today));
}

function nodeFromPlan(value) {
  return typeof value === 'string' ? value : value?.nodeId || value?.node_id || value?.id || value?.manual_node_id;
}

async function chineseSupplements(db, week, eligible) {
  if (!week || !eligible.size) return [];
  let rows;
  try {
    rows = await allWeekly(db.prepare(`SELECT g.* FROM art_cn_weekly_schedule s
      JOIN art_cn_weekly_groups g ON g.group_id=s.group_id
      WHERE s.week_index=? ORDER BY s.priority,g.group_id`).bind(week));
  } catch (error) {
    if (/no such table: art_cn_weekly_(?:schedule|groups)/i.test(error.message)) return [];
    throw error;
  }
  return rows.flatMap(row => {
    const items = parseWeekly(row.items_json, []);
    const slots = cnSupplementSlots(row.section_key, row.edition);
    const material = cleanStem(row.material);
    const materialImages = media(parseWeekly(row.material_images_json, []));
    if (!slots || !Array.isArray(items) || items.length !== slots.length || !material || materialImages.includes(null)) return [];
    const questions = items.map((item, index) => {
      if (item.kind !== slots[index].kind || !Array.isArray(item.nodeIds) || !item.nodeIds.length ||
          !item.nodeIds.every(id => eligible.has(id)) || !String(item.explanation || '').trim()) return null;
      const [nodeId, ...otherNodes] = item.nodeIds;
      return makeQuestion({ sourceType:'cn-weekly', sourceId:`${row.group_id}:${index + 1}`, nodeId,
        stem:item.stem, imageRefs:item.images, solutionRefs:[], choices:item.choices, answer:item.answer,
        explanation:item.explanation, kind:item.kind, approved:true,
        section:{ section:row.section_key, group:row.group_id, position:index + 1, material, materialImages,
          nodeIds:otherNodes, edition:row.edition }, fingerprint:`${row.content_sha256}:${index + 1}` });
    });
    return questions.every(Boolean) ? questions : [];
  });
}

function taughtByScheduledLesson(db, studentId, subjectKey, today, closesOn) {
  return allWeekly(db.prepare(`WITH scope AS (
    SELECT l.lesson_id,l.lesson_date,l.lesson_json,l.status,l.completed_by,l.completed_at
    FROM user_lesson_plans l JOIN user_subject_plans p
      ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
    WHERE l.user_id=?1 AND l.subject=?2 AND l.stage IN ('senior','art_culture') AND p.stage IN ('senior','art_culture')
      AND l.status<>'cancelled' AND l.lesson_date<=?3 AND l.lesson_date<=?4
  ), evidence AS (
    SELECT l.lesson_id,j.value->>'$.nodeId' AS node_id
    FROM scope l JOIN teacher_classroom_assessments a ON a.lesson_id=l.lesson_id
    JOIN json_each(a.outcomes_json) j
    WHERE a.student_id=?1 AND a.subject_key=?2 AND a.stage='senior' AND ${PROGRESS_DATE('a.recorded_at')}<=?3
    UNION
    SELECT l.lesson_id,j.value->>'$.nodeId' AS node_id
    FROM scope l JOIN teacher_lesson_closures c ON c.lesson_id=l.lesson_id
    JOIN json_each(c.outcomes_json) j
    WHERE c.student_id=?1 AND c.subject_key=?2 AND c.stage='senior' AND ${PROGRESS_DATE('c.recorded_at')}<=?3
  )
  SELECT l.lesson_date,l.lesson_json,
    (l.status='done' AND COALESCE(l.completed_by='teacher' AND ${PROGRESS_DATE('l.completed_at')}<=?3,0)) AS teacher_done,
    COALESCE((SELECT json_group_array(node_id) FROM evidence e WHERE e.lesson_id=l.lesson_id AND node_id IS NOT NULL),'[]') AS accepted
  FROM scope l`).bind(studentId, subjectKey, today, closesOn));
}
function assignedDay(anchor, index) {
  return Number.isInteger(index) && index >= 1 && index <= 120 ? artStudyDate(anchor, index) : null;
}

export async function loadWeeklyPool(db, studentId, cycle, target) {
  const { subjectKey, startDate, reviewDate } = target;
  const courseKey = FOUNDATION_SUBJECT[subjectKey] || subjectKey;
  const [catalog, baseProgress, reciteProgress, reviewProgress, taught, lessons, lights] = await Promise.all([
    allWeekly(db.prepare("SELECT node_id,title FROM manual_nodes WHERE stage='senior' AND subject_key=? AND node_level=3").bind(subjectKey)),
    completedCourse(db, studentId, 'art_120d_progress', courseKey, cycle.today),
    completedCourse(db, studentId, 'art_100d_progress', subjectKey, cycle.today),
    completedCourse(db, studentId, 'art_100d_review_progress', subjectKey, cycle.today),
    allWeekly(db.prepare(`SELECT t.task_date,t.planned_nodes_json
      FROM art_daily_tasks t JOIN art_student_profiles p ON p.profile_id=t.profile_id
      WHERE p.student_id=? AND p.is_demo=0 AND t.task_date<=? AND t.task_date<=?
        AND ((t.lectured_at IS NOT NULL AND ${PROGRESS_DATE('t.lectured_at')}<=?)
             OR (t.graded_at IS NOT NULL AND ${PROGRESS_DATE('t.graded_at')}<=?))`)
      .bind(studentId, cycle.today, reviewDate, cycle.today, cycle.today)),
    taughtByScheduledLesson(db, studentId, subjectKey, cycle.today, reviewDate),
    allWeekly(db.prepare(`SELECT node_id,current_light AS light,updated_at FROM art_node_light_table
      WHERE profile_id IN (SELECT profile_id FROM art_student_profiles WHERE student_id=? AND is_demo=0) AND subject_key=?
      UNION ALL SELECT s.node_id,s.light_status,s.updated_at FROM student_manual_progress s JOIN manual_nodes m ON m.node_id=s.node_id
      WHERE s.student_id=? AND m.stage='senior' AND m.subject_key=?`).bind(studentId, subjectKey, studentId, subjectKey))
  ]);
  const resolve = nodeResolver(catalog);
  const latest = new Map();
  lights.sort((left, right) => String(left.updated_at).localeCompare(String(right.updated_at)));
  for (const entry of lights) latest.set(entry.node_id, entry.light);
  const priorWeak = nodeId => ['red', 'yellow'].includes(latest.get(nodeId));
  const byWindow = date => date && date <= cycle.today && date <= reviewDate ? date >= startDate ? 1 : 2 : 0;
  const nodes = new Map();
  const mark = (nodeId, window) => {
    if (!nodeId || !window || (window === 2 && !priorWeak(nodeId))) return;
    nodes.set(nodeId, Math.min(nodes.get(nodeId) || 2, window));
  };
  for (const row of taught) {
    const plan = parseWeekly(row.planned_nodes_json, []);
    if (!Array.isArray(plan)) continue;
    for (const value of plan) mark(resolve(nodeFromPlan(value)), byWindow(row.task_date));
  }

  for (const row of lessons) {
    const lesson = parseWeekly(row.lesson_json, {});
    const plan = Array.isArray(lesson.nodeIds) ? lesson.nodeIds : Array.isArray(lesson.topics) ? lesson.topics : [];
    const accepted = new Set(parseWeekly(row.accepted, []));
    for (const value of plan) {
      const nodeId = nodeFromPlan(value);
      if (row.teacher_done || accepted.has(nodeId)) mark(resolve(nodeId), byWindow(row.lesson_date));
    }
  }
  const baseDays = baseProgress.map(row => row.day_index).filter(day => byWindow(assignedDay(cycle.start120d, day)));
  const reciteDays = reciteProgress.map(row => row.day_index).filter(day => byWindow(assignedDay(cycle.start100d, day)));
  const reviewDays = reviewProgress.map(row => row.day_index).filter(day => byWindow(assignedDay(cycle.start100d, day)));
  const [base, recite, review] = await Promise.all([
    baseDays.length ? allWeekly(db.prepare(`SELECT * FROM art_120d_questions WHERE subject_key=?
      AND day_index IN (SELECT value FROM json_each(?)) ORDER BY day_index,sequence`).bind(courseKey, JSON.stringify(baseDays))) : [],
    reciteDays.length ? allWeekly(db.prepare(`SELECT * FROM art_100d_items WHERE subject_key=?
      AND day_index IN (SELECT value FROM json_each(?)) ORDER BY day_index,sequence`).bind(subjectKey, JSON.stringify(reciteDays))) : [],
    reviewDays.length ? allWeekly(db.prepare(`SELECT i.*,r.day_index AS review_day FROM art_100d_review_items r
      JOIN art_100d_items i ON i.item_id=r.item_id WHERE r.student_id=? AND r.subject_key=?
        AND r.day_index IN (SELECT value FROM json_each(?)) ORDER BY r.day_index,r.sequence`)
      .bind(studentId, subjectKey, JSON.stringify(reviewDays))) : []
  ]);
  const current = [];
  const prior = [];
  const add = (question, window) => {
    if (!question || !window || question.nodeIds.some(id => !resolve(id)) ||
        (window === 2 && !question.nodeIds.every(priorWeak))) return;
    mark(question.nodeIds[0], window);
    (window === 1 ? current : prior).push(question);
  };
  for (const row of base) {
    const window = byWindow(assignedDay(cycle.start120d, row.day_index));
    const info = parseWeekly(row.source, {});
    mark(resolve(info.manualNodeId || info.manual_node_id || info.nodeId, row.module), window);
    add(foundationQuestion(row, resolve), window);
  }
  for (const row of [...recite, ...review]) {
    const window = byWindow(assignedDay(cycle.start100d, row.review_day || row.day_index));
    mark(resolve(row.manual_node_id || row.node_id, row.chapter), window);
    add(cardQuestion(row, resolve), window);
  }
  if (nodes.size) {
    const qbank = await allWeekly(db.prepare(`SELECT q_id,subject_key,manual_node_id,stem_text,options_json,answer_text,analysis_text,
      question_type,listening_audio_url,diagram_svg,image_url,difficulty,semantic_sig,en_study_json,cn_study_json,
      math_study_json,hist_study_json,politics_study_json FROM question_bank WHERE stage='senior' AND subject_key=?
      AND review_status IN ('approved','verified') AND COALESCE(is_variant,0)=0
      AND manual_node_id IN (SELECT value FROM json_each(?))
      ORDER BY manual_node_id,q_id`).bind(subjectKey, JSON.stringify([...nodes.keys()])));
    for (const row of qbank) {
      for (const question of motherQuestions(row, resolve)) {
        if (question.nodeIds.some(id => !nodes.has(id))) continue;
        const window = Math.max(...question.nodeIds.map(id => nodes.get(id)));
        (window === 1 ? current : prior).push(question);
      }
    }
    if (subjectKey === 'cn') {
      for (const question of await chineseSupplements(db, target.week, nodes)) {
        const window = Math.max(...question.nodeIds.map(id => nodes.get(id)));
        (window === 1 ? current : prior).push(question);
      }
    }
  }
  const eligible = (source, window) => source.filter(question => question.approved &&
    question.nodeIds.every(id => nodes.has(id) && (window === 2 || nodes.get(id) === 1)));
  return { current: eligible(current, 1), prior: eligible(prior, 2), nodeCount: nodes.size };
}

function gradeRules(slot, candidate) {
  if (!slot.grading?.nationalMath) return slot.grading || {};
  return { subsetPointsByCount: candidate.answer.length === 2 ? { 1: 3 } : { 1: 2, 2: 4 } };
}

function stockIn(section, candidates) {
  if (!section.shared) return candidates.filter(candidate => section.tagged
    ? candidate.sectionMeta?.section === section.key : !candidate.sectionMeta);
  return candidates.filter(candidate => (candidate.sectionMeta?.section === section.key || candidate.sectionMeta?.section === 'en-reading' && section.key.startsWith('en-reading-'))
    && candidate.sectionMeta.group &&
    Number.isInteger(candidate.sectionMeta.position) && candidate.sectionMeta.position > 0);
}

function slotMatch(slot, candidate) {
  if (!candidate || slot.kind !== candidate.kind) return false;
  if (slot.grading?.nationalMath && ![2, 3].includes(candidate.answer.length)) return false;
  return !(slot.kind === 'fill' && /(?:\n|或|\\text\{或\})/.test(String(candidate.answer)) && !slot.grading?.manual);
}

function groupStock(section, candidates) {
  const groups = new Map();
  for (const question of stockIn(section, candidates)) {
    const key = question.sectionMeta.group;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(question);
  }
  return Array.from(groups.values()).flatMap(group => {
    group.sort((a, b) => a.sectionMeta.position - b.sectionMeta.position);
    const edition = group[0].sectionMeta.edition;
    const slots = edition ? cnSupplementSlots(section.key, edition) : section.slots;
    if (!slots || group.length !== slots.length || !group.every((question, index) =>
      question.sectionMeta.edition === edition && (question.sectionMeta.native || question.sectionMeta.position === index + 1) &&
      slotMatch(slots[index], question)) || !group.some(question => question.sectionMeta.material || question.sectionMeta.materialImages.length) ||
      group.some(question => question.sectionMeta.materialImages.includes(null)) ||
      new Set(group.map(question => question.sectionMeta.material).filter(Boolean)).size > 1 ||
      new Set(group.map(question => question.sectionMeta.materialImages).filter(images => images.length).map(images => JSON.stringify(images))).size > 1) return [];
    return [{ group, slots }];
  });
}

export function assembleGaokaoWeekly(subjectKey, pool) {
  const blueprint = GAOKAO_WEEKLY_BLUEPRINTS[subjectKey];
  // Retain the written exam's original range, including blank labels in reading materials.
  const firstOffset = subjectKey === 'en' ? 20 : 0;
  const current = new Set(pool.current.map(q => q.id));
  const used = new Set();
  const seen = new Set();
  const choices = [...pool.current, ...pool.prior];
  const unique = (question, ids = used, fingerprints = seen) =>
    !ids.has(question.id) && !fingerprints.has(question.fingerprint);
  const append = (candidate, slot, section, groupNumber = '') => {
    used.add(candidate.id);
    seen.add(candidate.fingerprint);
    number += 1;
    const { sectionMeta, approved, fingerprint, difficulty, ...question } = candidate;
    questions.push({ ...question, number: String(number + firstOffset), parentNumber: groupNumber, section: section.label,
      points: slot.points, grading: gradeRules(slot, candidate) });
  };
  const questions = [];
  const shortages = [];
  let number = 0;
  for (const section of blueprint.sections) {
    if (section.shared) {
      const groups = groupStock(section, choices.filter(question => unique(question)));
      groups.sort((a, b) => b.group.filter(q => current.has(q.id)).length - a.group.filter(q => current.has(q.id)).length);
      const selected = groups.find(({ group }) => new Set(group.map(q => q.fingerprint)).size === group.length);
      if (!selected) {
        shortages.push({ section: section.label, required: section.slots.length, available: 0 });
        continue;
      }
      const { group, slots } = selected;
      const material = group.find(question => question.sectionMeta.material || question.sectionMeta.materialImages.length);
      const groupNumber = '材料 ' + (number + firstOffset + 1);
      questions.push({
        id: 'material:' + material.id, kind: 'group', number: groupNumber, parentNumber: '', section: section.label,
        points: 0, stem: material.sectionMeta.material, images: material.sectionMeta.materialImages, choices: [],
        solutionImages: [], nodeIds: [], answer: '', explanation: ''
      });
      group.forEach((question, index) => append(question, slots[index], section, groupNumber));
      continue;
    }
    const available = stockIn(section, choices);
    let count = 0;
    for (const slot of section.slots) {
      const question = available.find(candidate => unique(candidate) && slotMatch(slot, candidate));
      if (!question) continue;
      append(question, slot, section);
      count += 1;
    }
    if (count < section.slots.length) shortages.push({ section: section.label, required: section.slots.length, available: count });
  }
  return { ready: !shortages.length, shortages, questions, available: number, required: blueprint.questionCount,
    current: questions.filter(question => current.has(question.id)).length };
}

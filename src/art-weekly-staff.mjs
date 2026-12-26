import { TRAINING } from './art-training-calendar.mjs';
import { courseTitle } from './reviewed-curriculum.mjs';
import { measuredArtLight } from './art-measured-lights.mjs';
import { addDaysIso, defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { DocxDocument, sanitizeDocxFileName } from '../docx-builder.mjs';
import { loadPublishedKnowledgeLessons } from '../knowledge-lesson-guides.mjs';
import { classroomLightForRate } from '../teacher-classroom-store.mjs';
import { handleArt100d } from './art-100d.mjs';
import { handleArt120d } from './art-120d.mjs';
import { staffRoster } from './art-mock.mjs';
import { artRecitationReviewStatement, ensureArtRecitationReview } from './art-recitation-cycle.mjs';
import { artCycleAt, artStudyAnchorDate, artStudyDayAt, artStudyWeek, ensureArtEnrollment } from './art-study-cycle.mjs';

export const ART_TEACHING_API_PREFIX = '/api/v1/admin/art-teaching/';

const PRIVATE = { 'Cache-Control': 'private, no-store' };
const SIX = ['cn','math','en','hist','geo','politics'];
const LABELS = { cn:'语文', math:'数学', en:'英语', hist:'历史', geo:'地理', politics:'政治', phys:'物理', chem:'化学', bio:'生物' };
const COURSE_SUBJECT = { phys:'physics', chem:'chemistry', bio:'biology' };
const MAX_PAPERS = 40;
const COURSES = new Set(['100d','120d']);
const FULL_ID = /^[A-Za-z0-9_.:-]{1,256}$/u;
const ISO = /^\d{4}-\d{2}-\d{2}$/u;
const read = async statement => (await statement.all()).results || [];

function fail(code, message, status = 400) {
  throw Object.assign(new Error(message), { code, status });
}

function asJson(value, fallback) {
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
}

function shortText(value, max) {
  return String(value || '').trim().slice(0, max);
}

function paramsOf(params) {
  const weekValue = params.get('week');
  const week = weekValue ? Number(weekValue) : 0;
  const subject = params.get('subject') || '';
  const cohort = params.get('cohort') || '';
  if ((weekValue && (!Number.isInteger(week) || week < 1 || week > 30)) || (subject && !Object.hasOwn(LABELS, subject)) ||
    (cohort && !ISO.test(cohort))) fail('invalid_teaching_scope', '请选择有效的开班日期、教学周和科目。');
  return { week, subject, cohort };
}

function marks(score, total) {
  return classroomLightForRate(score, total);
}

function sourceDay(start, date) {
  return start ? artStudyDayAt(start,date) : null;
}

function teachingWindows(roster, schedule) {
  return JSON.stringify(roster.map(student => ({ id:student.studentId,
    reciteFirst:sourceDay(student.start100,schedule.startDate), reciteLast:sourceDay(student.start100,schedule.weeklyDate),
    practiceFirst:sourceDay(student.start120,schedule.startDate), practiceLast:sourceDay(student.start120,schedule.weeklyDate) })));
}

const WINDOW_ROSTER = `SELECT value->>'$.id' AS student_id,
  value->>'$.reciteFirst' AS recite_first,value->>'$.reciteLast' AS recite_last,
  value->>'$.practiceFirst' AS practice_first,value->>'$.practiceLast' AS practice_last FROM json_each(?)`;

export async function loadTeachingRoster(db, actor, today) {
  const roster = await staffRoster(db, actor);
  if (!roster.length) return [];
  const rows = await read(db.prepare(`WITH students AS (SELECT value AS student_id FROM json_each(?))
    SELECT s.student_id, a.start_date AS start100, b.start_date AS start120,
      (SELECT p.start_date FROM art_student_profiles p WHERE p.student_id=s.student_id AND p.is_demo=0 AND p.study_mode='full_time'
        ORDER BY p.updated_at DESC,p.profile_id DESC LIMIT 1) AS profile_start
    FROM students s LEFT JOIN art_100d_enrollments a USING(student_id)
    LEFT JOIN art_120d_enrollments b USING(student_id)`).bind(JSON.stringify(roster.map(({ studentId }) => studentId))));
  const dates = new Map(rows.map(row => [row.student_id, row]));
  return roster.map(student => {
    const starts = dates.get(student.studentId);
    const startDate = starts?.start120 || starts?.start100 || artStudyAnchorDate(starts?.profile_start, '');
    return { ...student, startDate, start100: starts?.start100 || startDate, start120: starts?.start120 || startDate,
      cycle: startDate ? artCycleAt(startDate, today) : null };
  });
}

function teachingCohorts(roster) {
  const cohorts = new Map();
  for (const student of roster) {
    if (!student.startDate) continue;
    const group = cohorts.get(student.startDate) || { startDate: student.startDate, count: 0,
      currentWeek: student.cycle?.week ?? 1 };
    group.count++;
    cohorts.set(student.startDate, group);
  }
  return [...cohorts.values()].sort((left, right) => right.count - left.count || right.startDate.localeCompare(left.startDate));
}

function heading(value) {
  return String(value || '').normalize('NFKC').toLowerCase().trim()
    .replace(/^(?:§\s*|第[\d一二三四五六七八九十]+(?:课|讲|章|节|单元)\s*|[\d.]+\s*)+/u, '')
    .replace(/[\p{P}\p{Z}\p{S}]/gu, '');
}

function cardHeading(row) {
  const first = row.content?.trim().split(/\r?\n/u)[0].trim();
  const sourceHeading = /^(?:§|第[\d一二三四五六七八九十]+(?:课|讲|章|节|单元)|unit\s*\d)/iu.test(first || '')
    ? shortText(first, 125) : '';
  return sourceHeading || row.chapter || '';
}

function guideMatch(card, guide) {
  const title = heading(card.chapter);
  const section = heading(guide.section_title);
  const source = heading(cardHeading(card));
  const book = heading(card.volume);
  const inBook = book && heading(guide.book_title) === book;
  if (section.length >= 3 && source === section) return inBook ? 10 : 8;
  if (section.length >= 3 && title === section) return inBook ? 9 : 7;
  if (inBook && section.length >= 4 && source.includes(section)) return 6;
  if (title.length >= 4 && asJson(guide.topic_titles, []).some(topic => heading(topic) === title)) return inBook ? 7 : 5;
  return 0;
}

function cardPoints(content, sourceHeading) {
  const clean = String(content || '').replace(/\{\{image:[^}]+\}\}/gu, ' ').trim();
  const lines = clean.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
  if (lines.length > 1 && heading(lines[0]) === heading(sourceHeading)) lines.shift();
  const point = [...lines].sort((a, b) => Number(b.includes('$')) - Number(a.includes('$'))).slice(0, 2).join('\n');
  const formulas = [...clean.matchAll(/\$\$[\s\S]+?\$\$|\$[^\n$]+\$/gu)].map(match => match[0]);
  return { point: shortText(point, 220), formulas: [...new Set(formulas)].slice(0, 4) };
}

export function constructTeachingDirectory(cards, courseTopics, guides) {
  const groups = new Map();
  for (const card of cards) {
    const key = card.day_index;
    const group = groups.get(key) || { day: key, cards: [], foundationTopics: [] };
    const ranked = guides.map(guide => ({ guide, score: guideMatch(card, guide) })).filter(item => item.score);
    ranked.sort((a, b) => b.score - a.score || a.guide.section_id.localeCompare(b.guide.section_id));
    const matched = ranked.length && (!ranked[1] || ranked[0].score > ranked[1].score) ? ranked[0].guide : null;
    const topic = cardHeading(card);
    group.cards.push({ id: card.item_id, title: card.chapter || topic || '知识卡', topic, volume: card.volume,
      ...cardPoints(card.content, topic), guide: matched ? { id: matched.section_id, title: matched.section_title,
        book: matched.book_title, chapter: matched.chapter_title, reference: matched.textbook_ref } : null });
    groups.set(key, group);
  }
  for (const row of courseTopics) {
    const group = groups.get(row.day_index) || { day: row.day_index, cards: [], foundationTopics: [] };
    if (row.module) group.foundationTopics.push(courseTitle(row.module));
    groups.set(row.day_index, group);
  }
  return [...groups.values()].sort((left, right) => left.day - right.day);
}

async function directory(db, subject, schedule, roster, today) {
  if (schedule.week > 20) return [];
  const assigned = roster.flatMap(student => Array.from({ length:5 }, (_, index) => {
    const date = addDaysIso(schedule.startDate,index);
    return { id:student.studentId, date, day:schedule.firstDay + index, recite:sourceDay(student.start100,date),
      practice:sourceDay(student.start120,date) };
  }));
  const reviewsDue = SIX.includes(subject) ? assigned.filter(slot => slot.recite > 100 && slot.recite <= 120 && slot.date <= today) : [];
  if (reviewsDue.length) {
    for (const id of new Set(reviewsDue.map(slot => slot.id))) await ensureArtEnrollment(db, id, today, '100d');
    for (let index = 0; index < reviewsDue.length; index += 40) {
      const batch = reviewsDue.slice(index, index + 40).map(slot => artRecitationReviewStatement(db, slot.id, slot.recite));
      await db.batch(batch);
    }
  }
  const slots = (from, source) => JSON.stringify(assigned.filter(slot => slot[from]).map(slot => [slot.day,slot[from],...(source ? [slot.id] : [])]));
  const [regular, reviews, topics, guides] = await db.batch([
    db.prepare(`WITH assigned AS (SELECT DISTINCT value->>0 AS day,value->>1 AS source_day FROM json_each(?))
      SELECT a.item_id,s.day AS day_index,a.chapter,a.volume,a.teacher_recite_content AS content
      FROM art_100d_items a JOIN assigned s ON s.source_day=a.day_index WHERE a.subject_key=? ORDER BY s.day,a.sequence`)
      .bind(slots('recite'),subject),
    db.prepare(`WITH assigned AS (SELECT value->>0 AS day,value->>1 AS source_day,value->>2 AS student_id FROM json_each(?))
      SELECT a.item_id,s.day AS day_index,a.chapter,a.volume,a.teacher_recite_content AS content
      FROM assigned s JOIN art_100d_review_items r ON r.student_id=s.student_id AND r.day_index=s.source_day
      JOIN art_100d_items a ON a.item_id=r.item_id WHERE r.subject_key=?
      GROUP BY s.day,a.item_id ORDER BY s.day,COUNT(*) DESC,a.sequence`)
      .bind(slots('recite',true),subject),
    db.prepare(`WITH assigned AS (SELECT DISTINCT value->>0 AS day,value->>1 AS source_day FROM json_each(?))
      SELECT DISTINCT s.day AS day_index,a.module FROM ${TRAINING} a JOIN assigned s ON s.source_day=a.training_day
      WHERE a.subject_key=? ORDER BY s.day,a.module`).bind(slots('practice'),COURSE_SUBJECT[subject] || subject),
    db.prepare(`SELECT g.section_id,g.textbook_ref,b.title AS book_title,c.title AS chapter_title,s.title AS section_title,
      (SELECT json_group_array(value->>'$.title') FROM json_each(g.lesson_json,'$.topics')) AS topic_titles
      FROM knowledge_textbook_lesson_guides g JOIN knowledge_textbook_sections s USING(section_id)
      JOIN knowledge_textbook_chapters c USING(chapter_id) JOIN knowledge_textbook_books b USING(book_id)
      WHERE g.review_status='approved' AND b.stage='senior' AND b.subject_key=?`).bind(subject)
  ]);
  return constructTeachingDirectory([...(regular.results || []), ...(reviews.results || [])], topics.results || [], guides.results || []);
}

export async function highFrequency(db, roster, subject, schedule) {
  if (!roster.length || schedule.week > 20) return [];
  const foundation = COURSE_SUBJECT[subject] || subject;
  const rows = await read(db.prepare(`WITH roster AS (${WINDOW_ROSTER}),
    legacy_cards AS (
      SELECT p.student_id,'100d' AS course,a.item_id AS id,
        NOT EXISTS(SELECT 1 FROM json_each(p.wrong_ids) j WHERE j.value=a.item_id) AS right
      FROM art_100d_progress p JOIN roster r USING(student_id)
      JOIN art_100d_items a ON a.subject_key=p.subject_key AND a.day_index=p.day_index
      WHERE p.subject_key=? AND p.day_index BETWEEN r.recite_first AND r.recite_last
        AND NOT EXISTS(SELECT 1 FROM json_each(p.last_submission_json,'$.pendingIds') j WHERE j.value=a.item_id)
    ),
    legacy_training AS (
      SELECT p.student_id,'120d' AS course,a.question_id AS id,
        NOT EXISTS(SELECT 1 FROM json_each(p.wrong_ids) j WHERE j.value=a.question_id) AS right
      FROM art_120d_progress p JOIN roster r USING(student_id)
      JOIN ${TRAINING} a ON a.subject_key=p.subject_key AND a.training_day=p.day_index
      WHERE p.subject_key=? AND p.day_index BETWEEN r.practice_first AND r.practice_last
        AND NOT EXISTS(SELECT 1 FROM json_each(p.last_submission_json,'$.pendingIds') j WHERE j.value=a.question_id)
    ),
    reviews AS (
      SELECT p.student_id,'100d' AS course,a.item_id AS id,
        NOT EXISTS(SELECT 1 FROM json_each(p.wrong_ids) j WHERE j.value=a.item_id) AS right
      FROM art_100d_review_progress p JOIN roster r USING(student_id)
      JOIN art_100d_review_items a ON a.student_id=p.student_id AND a.subject_key=p.subject_key AND a.day_index=p.day_index
      WHERE p.subject_key=? AND p.day_index BETWEEN r.recite_first AND r.recite_last
        AND NOT EXISTS(SELECT 1 FROM json_each(p.last_submission_json,'$.pendingIds') j WHERE j.value=a.item_id)
      UNION ALL SELECT p.student_id,'100d',j.value->>'$.id',COALESCE(j.value->>'$.correct',0)
      FROM art_100d_review_attempts p JOIN roster r USING(student_id),json_each(p.result_json,'$.items') j
      WHERE p.state='submitted' AND j.value->>'$.graded' IS NOT 0 AND p.subject_key=? AND p.day_index BETWEEN r.recite_first AND r.recite_last
    ),
    quizzes AS (
      SELECT q.student_id,q.course,j.value->>'$.id' AS id,COALESCE(j.value->>'$.correct',0) AS right
      FROM art_quiz_attempts q JOIN roster r USING(student_id),json_each(q.result_json,'$.items') j
      WHERE q.state='submitted' AND j.value->>'$.graded' IS NOT 0 AND ((q.course='100d' AND q.subject_key=? AND q.day_index BETWEEN r.recite_first AND r.recite_last)
        OR (q.course='120d' AND q.subject_key=? AND q.day_index BETWEEN r.practice_first AND r.practice_last))
    ),
    weekly_extra AS (
      SELECT e.student_id,j.value->>'$.id' id,j.value->>'$.correct' AS right,
        json_extract(e.question_snapshot_json,'$['||j.key||']') AS question
      FROM art_weekly_exams e JOIN roster USING(student_id),json_each(e.result_json,'$.items') j
      WHERE e.week_index=? AND e.subject_key=? AND e.practice=0 AND e.status='graded'
        AND j.value->>'$.sourceType'='qbank'
    ),
    weekly AS (
      SELECT w.student_id,w.source_type AS course,w.item_id AS id,w.correct AS right
      FROM art_weekly_exam_items w JOIN roster r USING(student_id)
      WHERE w.week_index=? AND w.subject_key=?
      UNION ALL SELECT student_id,'qbank',id,right FROM weekly_extra
    ),
    evidence AS (SELECT * FROM legacy_cards UNION ALL SELECT * FROM legacy_training UNION ALL SELECT * FROM reviews
      UNION ALL SELECT * FROM quizzes UNION ALL SELECT * FROM weekly),
    unique_students AS (
      SELECT course,id,student_id,MIN(right) AS right FROM evidence WHERE id IS NOT NULL GROUP BY course,id,student_id
    ), counted AS (
      SELECT course,id,COUNT(*) AS attempted,SUM(1-right) AS missed,
        json_group_array(student_id) FILTER(WHERE right=0) AS wrong_students
      FROM unique_students GROUP BY course,id HAVING SUM(1-right)>0
      ORDER BY missed DESC,1.0*SUM(1-right)/COUNT(*) DESC,course,id
    )
    SELECT c.*,a.student_test_content AS prompt,COALESCE(catalog.stem,b.question->>'$.stem') AS stem,
      COALESCE(a.chapter,catalog.module,b.question->>'$.module') AS title,
      a.teacher_recite_content AS teacher_content,COALESCE(a.answers,catalog.answer,b.question->>'$.expected') AS expected,
      COALESCE(catalog.analysis,b.question->>'$.analysis') AS analysis,
      COALESCE(a.student_images,catalog.images) AS images,COALESCE(a.teacher_images,catalog.solution_images) AS solutions,
      COALESCE(catalog.options,json_extract(b.question,'$.options')) AS options
    FROM counted c LEFT JOIN art_100d_items a ON c.course='100d' AND a.item_id=c.id
    LEFT JOIN art_120d_questions catalog ON c.course='120d' AND catalog.question_id=c.id
    LEFT JOIN (SELECT id,MIN(question) question FROM weekly_extra GROUP BY id) b ON c.course='qbank' AND b.id=c.id
    WHERE a.item_id IS NOT NULL OR catalog.question_id IS NOT NULL OR b.id IS NOT NULL
    ORDER BY c.missed DESC,1.0*c.missed/c.attempted DESC,c.course,c.id`).bind(teachingWindows(roster,schedule),
      subject,foundation,subject,subject,subject,foundation,schedule.week,subject,schedule.week,subject));
  const names = new Map(roster.map(student => [student.studentId, student.studentAlias]));
  return rows.map(row => ({ id: row.id, title: row.title, course: row.course, attempted: row.attempted, missed: row.missed,
    rate: Math.round(1000 * row.missed / row.attempted) / 10,
    students: asJson(row.wrong_students, []).map(id => ({ id, name: names.get(id) || '学员' })),
    stem: row.stem || row.prompt, answer: row.course === '100d' ? asJson(row.expected, []).join('；') : row.expected,
    analysis: row.analysis || row.teacher_content || '', options: asJson(row.options, []),
    images: imageLinks(row.course, row.images), solutionImages: imageLinks(row.course, row.solutions) }));
}

function imageLinks(course, value) {
  return asJson(value, []).flatMap(entry => {
    const source = typeof entry === 'string' ? entry : entry?.key || entry?.url;
    const file = /^([a-f0-9]{64}\.webp)$/u.exec(String(source || '').split('/').pop())?.[1];
    return file ? [`/api/v1/art-${course}/images/${file}`] : [];
  });
}

async function matrix(db, roster, schedule) {
  if (!roster.length) return [];
  const gradedTotal = "(a.total-COALESCE(json_extract(a.last_submission_json,'$.pendingCount'),0))";
  const [stats, nodes] = await db.batch([
    db.prepare(`WITH roster AS (${WINDOW_ROSTER}), progress AS (
      SELECT a.student_id,a.subject_key,${gradedTotal}-json_array_length(a.wrong_ids) AS score,${gradedTotal} AS total
      FROM art_100d_progress a JOIN roster r USING(student_id) WHERE a.day_index BETWEEN r.recite_first AND r.recite_last
      UNION ALL SELECT a.student_id,a.subject_key,${gradedTotal}-json_array_length(a.wrong_ids),${gradedTotal}
      FROM art_120d_progress a JOIN roster r USING(student_id) WHERE a.day_index BETWEEN r.practice_first AND r.practice_last
      UNION ALL SELECT a.student_id,a.subject_key,${gradedTotal}-json_array_length(a.wrong_ids),${gradedTotal}
      FROM art_100d_review_progress a JOIN roster r USING(student_id) WHERE a.day_index BETWEEN r.recite_first AND r.recite_last
      UNION ALL SELECT a.student_id,a.subject_key,a.earned,a.points
      FROM art_weekly_exam_items a JOIN roster USING(student_id) WHERE a.week_index=?
      UNION ALL SELECT e.student_id,e.subject_key,j.value->>'$.earned',j.value->>'$.points'
      FROM art_weekly_exams e JOIN roster USING(student_id),json_each(e.result_json,'$.items') j
      WHERE e.week_index=? AND e.practice=0 AND e.status='graded' AND j.value->>'$.sourceType'='qbank'
    ) SELECT student_id,subject_key,SUM(score) AS score,SUM(total) AS total FROM progress GROUP BY student_id,subject_key`)
      .bind(teachingWindows(roster,schedule),schedule.week,schedule.week),
    db.prepare(`SELECT a.profile_id,a.subject_key,CASE WHEN ${measuredArtLight} THEN a.current_light ELSE 'gray' END AS current_light,COUNT(*) AS count
      FROM art_node_light_table a WHERE a.profile_id IN (SELECT value FROM json_each(?))
      GROUP BY a.profile_id,a.subject_key,3`).bind(JSON.stringify(roster.map(({ profileId }) => profileId).filter(Boolean)))
  ]);
  const byStudent = new Map((stats.results || []).map(row => [`${row.student_id}:${row.subject_key}`, row]));
  const nodeCounts = new Map();
  for (const row of nodes.results || []) {
    const key = `${row.profile_id}:${row.subject_key}`;
    nodeCounts.set(key, { ...nodeCounts.get(key), [row.current_light]: row.count });
  }
  const columns = [...SIX, ...Object.keys(COURSE_SUBJECT).filter(subject => roster.some(student => student.subjectKeys.includes(subject)))];
  return roster.map(student => ({ id: student.studentId, name: student.studentAlias, week: student.cycle?.week ?? null,
    currentLearningDay: student.cycle?.currentLearningDay ?? null, subjects: columns.map(subject => {
      if (!student.subjectKeys.includes(subject)) return { subject, permitted:false };
      const a = byStudent.get(`${student.studentId}:${subject}`);
      const b = COURSE_SUBJECT[subject] ? byStudent.get(`${student.studentId}:${COURSE_SUBJECT[subject]}`) : null;
      const score = Number(a?.score || 0) + Number(b?.score || 0);
      const total = Number(a?.total || 0) + Number(b?.total || 0);
      const counts = nodeCounts.get(`${student.profileId}:${subject}`) || {};
      const light = marks(score, total);
      return { subject, light, counts, total, score, permitted:true };
    }) }));
}

async function sprintPlan(db, roster, subject, schedule) {
  if (!roster.length || schedule.week <= 20) return [];
  return read(db.prepare(`SELECT a.assignment_id AS id,a.scheduled_date AS date,a.mode,a.paper_json->>'$.title' AS title,
      COUNT(DISTINCT s.student_id) AS students FROM art_mock_assignments a JOIN art_mock_assignment_students s USING(assignment_id)
    WHERE s.student_id IN (SELECT value FROM json_each(?)) AND a.paper_json->>'$.subject'=? AND a.scheduled_date BETWEEN ? AND ?
    GROUP BY a.assignment_id ORDER BY date,title`).bind(JSON.stringify(roster.map(student => student.studentId)), subject,
      schedule.startDate, schedule.weeklyDate));
}

async function overview(db, actor, today, filters) {
  const roster = await loadTeachingRoster(db, actor, today);
  const cohorts = teachingCohorts(roster);
  const cohort = filters.cohort || cohorts[0]?.startDate || '';
  if (cohort && !cohorts.some(item => item.startDate === cohort)) fail('cohort_not_assigned', '当前账号无权查看该开班日期。', 403);
  const members = roster.filter(student => !cohort || student.startDate === cohort);
  const subjects = Object.keys(LABELS).filter(key => members.some(student => student.subjectKeys.includes(key)));
  const subject = filters.subject || subjects[0] || '';
  if (subject && !subjects.includes(subject)) fail('subject_not_assigned', '当前账号没有本班该科授课权限。', 403);
  const week = filters.week || Math.min(30, Math.max(1, cohorts.find(item => item.startDate === cohort)?.currentWeek || 1));
  const schedule = cohort ? artStudyWeek(cohort, week) : null;
  const scope = members.filter(student => student.subjectKeys.includes(subject));
  if (!schedule || !subject) return { today, cohort, cohorts, subjects, subject, week, schedule, directory: [], wrong: [], matrix: [], sprint: [] };
  const [cards, wrong, lights, sprint] = await Promise.all([
    directory(db, subject, schedule, scope, today), highFrequency(db, scope, subject, schedule), matrix(db, members, schedule),
    sprintPlan(db, scope, subject, schedule)
  ]);
  return { today, cohort, cohorts, subjects, subject, week, schedule, directory: cards, wrong, matrix: lights, sprint };
}

function validateDaily(input) {
  if (!input || !COURSES.has(input.course) || !Object.hasOwn(LABELS, input.subject) ||
    !Array.isArray(input.studentIds) || input.studentIds.length < 1 || input.studentIds.length > MAX_PAPERS ||
    new Set(input.studentIds).size !== input.studentIds.length ||
    input.studentIds.some(id => typeof id !== 'string' || !FULL_ID.test(id))) {
    fail('invalid_daily_scope', '请选择科目、训练类型和 1–40 名学员。');
  }
}

function dailyDay(student, course, today) {
  const start = course === '100d' ? student.start100 : student.start120;
  const cycle = start ? artCycleAt(start, today) : null;
  const day = cycle?.dayIndex;
  if (!day || day > 120 || cycle.rest || cycle.weekDay === 6) return null;
  return day;
}

async function dailyRows(db, course, subject, dayIndex, studentId) {
  if (course === '100d') {
    if (dayIndex > 100) {
      await ensureArtRecitationReview(db, studentId, dayIndex);
      return read(db.prepare(`SELECT a.item_id AS id,a.student_test_content AS stem,a.student_images AS images,
        '[]' AS options FROM art_100d_review_items r JOIN art_100d_items a ON a.item_id=r.item_id
        WHERE r.student_id=? AND r.day_index=? AND r.subject_key=? ORDER BY r.sequence`).bind(studentId, dayIndex, subject));
    }
    return read(db.prepare(`SELECT item_id AS id,student_test_content AS stem,student_images AS images,'[]' AS options
      FROM art_100d_items WHERE day_index=? AND subject_key=? ORDER BY sequence`).bind(dayIndex, subject));
  }
  return read(db.prepare(`SELECT question_id AS id,stem,images,options FROM ${TRAINING}
    WHERE training_day=? AND subject_key=? ORDER BY sequence`).bind(dayIndex, COURSE_SUBJECT[subject] || subject));
}

async function dailyPapers(db, actor, today, input) {
  validateDaily(input);
  const roster = new Map((await loadTeachingRoster(db, actor, today)).map(student => [student.studentId, student]));
  const papers = [];
  const unavailable = [];
  const scoped = input.studentIds.map(id => roster.get(id));
  if (scoped.some(student => !student?.subjectKeys.includes(input.subject))) fail('student_not_assigned', '存在不在本科学员名单中的人员。', 403);
  const rowsByDay = new Map();
  for (const student of scoped) {
    const dayIndex = dailyDay(student, input.course, today);
    if (dayIndex) await ensureArtEnrollment(db, student.studentId, today, input.course);
    const key = input.course === '100d' && dayIndex > 100 ? student.studentId : dayIndex;
    let rows = dayIndex ? rowsByDay.get(key) : [];
    if (!rows) {
      rows = await dailyRows(db, input.course, input.subject, dayIndex, student.studentId);
      rowsByDay.set(key, rows);
    }
    if (!rows.length) {
      unavailable.push({ studentId: student.studentId, name: student.studentAlias });
      continue;
    }
    const worksheetToken = await hashIds(rows);
    papers.push({ studentId: student.studentId, name: student.studentAlias, course: input.course, subject: input.subject,
      dayIndex, worksheetToken, questions: rows.map(row => ({ id: row.id, stem: row.stem,
        options: asJson(row.options, []), images: imageLinks(input.course, row.images) })) });
  }
  return { papers, unavailable };
}

async function hashIds(rows) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(rows.map(row => row.id))));
  return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2,'0')).join('');
}

async function dailyGrade(request, env, services, actor, today, input) {
  if (!input || !Array.isArray(input.entries)) fail('invalid_daily_grades', '请选择待回填学员。');
  const { papers } = await dailyPapers(env.DB, actor, today, { ...input, studentIds: input.entries.map(entry => entry?.studentId) });
  const byId = new Map(papers.map(paper => [paper.studentId, paper]));
  const results = [];
  for (const entry of input.entries) {
    const paper = byId.get(entry.studentId);
    if (!paper || entry.dayIndex !== paper.dayIndex || entry.worksheetToken !== paper.worksheetToken) {
      results.push({ studentId: entry.studentId, ok:false, message:'课程日期或纸卷已更新，请重新获取纸卷。' });
      continue;
    }
    const valid = new Set(paper.questions.map(question => question.id));
    if (!Array.isArray(entry.wrongIds) || new Set(entry.wrongIds).size !== entry.wrongIds.length || entry.wrongIds.some(id => !valid.has(id))) {
      results.push({ studentId: entry.studentId, ok:false, message:'错题号与当天纸卷不一致。' });
      continue;
    }
    const body = { dayIndex: paper.dayIndex, subjectKey: COURSE_SUBJECT[input.subject] || input.subject,
      worksheetToken: paper.worksheetToken, wrongIds: entry.wrongIds };
    const url = new URL(`/api/v1/art-${input.course}/grade`, request.url);
    const internal = new Request(url, { method:'POST', headers:{ 'Content-Type':'application/json', Origin:url.origin }, body:JSON.stringify(body) });
    const handler = input.course === '100d' ? handleArt100d : handleArt120d;
    const response = await handler(internal, env, url, { ...services, trustedPaperGrader:true, resolveAccessIdentity: async () => ({ role:'student',
      studentId: paper.studentId, gradeBand:'art' }) }, today);
    const data = await response.json();
    results.push({ studentId: paper.studentId, ok: response.ok, message: data.message || data.error || '',
      ...(response.ok ? { progress: data.progress || data } : {}) });
  }
  return { results };
}

function renderDocText(value) {
  return String(value || '').replaceAll('{{blank}}', '________').replace(/\{\{image:[^}]+\}\}/gu, ' [见课堂打印附图] ');
}

function documentBody(payload, kind, guides) {
  const title = kind === 'wrong' ? '本周全班高频错题讲评卷' : '本周同步课堂讲义';
  const doc = new DocxDocument();
  doc.addCoverBanner({ title, metaLine: `Week ${payload.week} · ${LABELS[payload.subject]} · ${payload.schedule.startDate}—${payload.schedule.weeklyDate}` });
  if (kind === 'wrong') {
    if (!payload.wrong.length) doc.addParagraph('本周暂无已经记录的失分题。');
    for (const [index, question] of payload.wrong.entries()) {
      doc.addHeading(2, `第 ${index + 1} 题 · ${question.title || '本周错题'}`);
      doc.addParagraph(`答错 ${question.missed}/${question.attempted} 人（${question.rate}%） · ${question.students.map(student => student.name).join('、')}`);
      doc.addParagraph(renderDocText(question.stem));
      for (const option of question.options) doc.addParagraph(typeof option === 'string' ? option : `${option.key || ''} ${option.text || ''}`);
      doc.addParagraph(`参考答案  ${renderDocText(question.answer)}`);
      if (question.analysis) doc.addParagraph(`讲解依据  ${renderDocText(question.analysis)}`);
      if (question.images.length || question.solutionImages.length) doc.addParagraph('附图可通过督导台的 A4 打印导出。');
    }
  } else {
    for (const day of payload.directory) {
      doc.addHeading(1, `Day ${day.day}`);
      for (const card of day.cards) {
        doc.addHeading(2, card.title);
        if (card.point) doc.addParagraph(renderDocText(card.point));
        for (const formula of card.formulas) doc.addParagraph(renderDocText(formula));
        if (card.guide) doc.addParagraph(`教材讲义  ${card.guide.reference}`);
      }
      if (day.foundationTopics.length) doc.addParagraph(`基础训练  ${day.foundationTopics.join('、')}`);
    }
    for (const guide of guides) {
      doc.addHeading(1, guide.title || guide.chapterTitle || '关联讲义');
      doc.addParagraph(guide.lessonGuide.overview);
      for (const topic of guide.lessonGuide.topics) {
        doc.addHeading(2, topic.title);
        const details = [topic.studyGuide?.foundation?.principle, topic.studyGuide?.methods?.formula,
          topic.studyGuide?.methods?.conditions, topic.studyGuide?.methods?.explanation];
        for (const detail of details.filter(Boolean)) doc.addParagraph(renderDocText(detail));
      }
    }
    for (const assignment of payload.sprint) doc.addParagraph(`${assignment.date}  ${assignment.title}  ${assignment.students} 人`);
    if (!payload.directory.length && !payload.sprint.length) doc.addParagraph('本周暂无已排期的同步讲解资料。');
  }
  return { title, bytes: doc.toUint8Array() };
}

export async function handleArtTeaching(request, env, url, services, today = defaultTodayShanghaiIso()) {
  const { reply } = services;
  const route = url.pathname.slice(ART_TEACHING_API_PREFIX.length);
  try {
    const action = new Map([['overview','GET'],['export','GET'],['daily/papers','POST'],['daily/grade','POST']]).get(route);
    if (!action) fail('route_not_found', '找不到该督导功能。', 404);
    if (request.method !== action) return reply({ error:'method_not_allowed' },405,{ ...PRIVATE, Allow:action });
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (action === 'POST' && !services.sameOrigin(request,url))) {
      fail('origin_not_allowed', '请求来源不符合本操作的要求。', 403);
    }
    const actor = await services.resolveAccessIdentity(request,env,url);
    if (!actor) fail('login_required', '请先登录教师账号。', 401);
    if (actor.shared || actor.trial || !['admin','teacher'].includes(actor.role)) fail('staff_only', '仅管理员与授课老师可使用督导台。', 403);
    if (!env.DB) fail('d1_not_configured', '教学督导数据库暂不可用。', 503);
    if (action === 'POST') {
      const body = await services.readJsonBody(request, 256 * 1024);
      return reply(route === 'daily/papers' ? await dailyPapers(env.DB,actor,today,body)
        : await dailyGrade(request,env,services,actor,today,body),200,PRIVATE);
    }
    const payload = await overview(env.DB,actor,today,paramsOf(url.searchParams));
    if (route === 'overview') return reply(payload,200,PRIVATE);
    if (!payload.schedule || !payload.subject) fail('teaching_scope_empty', '请先选择有排期的班次和科目。', 409);
    const kind = url.searchParams.get('kind');
    if (!['guide','wrong'].includes(kind)) fail('invalid_export', '请选择课堂讲义或错题讲评导出。');
    const ids = [...new Set(payload.directory.flatMap(day => day.cards.map(card => card.guide?.id).filter(Boolean)))];
    const guides = kind === 'guide' && ids.length ? await loadPublishedKnowledgeLessons(env.DB,
      { stage:'senior', subjectKey:payload.subject, sectionIds:ids }) : [];
    const { title, bytes } = documentBody(payload,kind,guides);
    const fileName = sanitizeDocxFileName(`Week${payload.week}_${LABELS[payload.subject]}_${title}.docx`);
    return new Response(bytes,{ headers:{ ...PRIVATE, 'Content-Type':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition':`attachment; filename="art-weekly.docx"; filename*=UTF-8''${encodeURIComponent(fileName)}` } });
  } catch (error) {
    if (!error.status) console.error('Art teaching request failed', route, String(error.message).split(':')[0]);
    return reply({ error:error.code || 'art_teaching_unavailable',
      message:error.status ? error.message : '督导数据暂时无法读取，请稍后重试。' },error.status || 503,PRIVATE);
  }
}

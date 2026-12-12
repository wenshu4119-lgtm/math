import { DocxDocument, sanitizeDocxFileName } from '../docx-builder.mjs';
import { buildScoreLessonHandoutDocx } from '../art-docx-exports.mjs';
import { prepareStudentFileArchive } from './student-file-archive.mjs';

// Only dispatch creates a row. The student's question sheet never changes into an
// answer sheet, even if the browser keeps the first URL and downloads it again.
export const materialSchema = `CREATE TABLE IF NOT EXISTS lesson_material_deliveries (
  delivery_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  question_ids TEXT NOT NULL CHECK(json_valid(question_ids)),
  worksheet_id TEXT UNIQUE NOT NULL,
  sent_at TEXT NOT NULL,
  answer_id TEXT UNIQUE,
  release_at TEXT,
  CHECK ((answer_id IS NULL) = (release_at IS NULL))
)`;

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

const questionGroups = ['motherQuestions','inClassVariants','acceptanceQuestions','homeworkQuestions','reviewQuestions'];
const textOnly = value => typeof value === 'string' ? value : '';
function promptOnly(q) {
  const { qId, stage, subjectKey, stem, questionType, difficulty, diagramSvg, imageUrl, manualNodeId, manualNodeTitle } = q;
  return { qId, stage, subjectKey, stem, questionType, difficulty, diagramSvg, imageUrl, manualNodeId, manualNodeTitle,
    options: Array.isArray(q.options) ? q.options.map(item => textOnly(item) || textOnly(item?.text)) : [] };
}

export function worksheet(handout) {
  const { title, studentId, displayName, teacherName, stage, subjectKey, subjectLabel, lessonId, lessonNumber,
    date, generatedAt, minutes, segments, phaseCoverage } = handout;
  return { title, studentId, displayName, teacherName, stage, subjectKey, subjectLabel, lessonId, lessonNumber,
    date, generatedAt, minutes, segments, phaseCoverage, edition: 'student', questionsOnly: true, prerequisites: [],
    warmupQuestions: (handout.warmupQuestions || []).map(promptOnly),
    units: handout.units.map(unit => ({
      nodeId: unit.nodeId, nodeTitle: unit.nodeTitle, chapterTitle: unit.chapterTitle, page: unit.page,
      revisit: unit.revisit, acceptanceMissing: unit.acceptanceMissing,
      ...Object.fromEntries(questionGroups.map(key => [key, (unit[key] || []).map(promptOnly)]))
    })) };
}

function keyDocument(handout) {
  const doc = new DocxDocument();
  const title = handout.title + ' · 当堂验收答案';
  doc.addHeading(1, title);
  for (const unit of handout.units) {
    if (!unit.acceptanceQuestions.length) continue;
    doc.addHeading(2, unit.nodeTitle);
    unit.acceptanceQuestions.forEach((q, i) => {
      doc.addParagraph(`${i+1}. ${q.stem}`);
      doc.addParagraph(`参考答案  ${q.answer}`);
      if (q.analysis) doc.addParagraph(q.analysis);
    });
  }
  return { bytes: doc.toUint8Array(), fileName: sanitizeDocxFileName(title + '.docx') };
}

async function fingerprint(handout, teacher, row) {
  const content = [teacher, row.lesson_id, row.booking_version, handout.studentId, handout.subjectKey,
    handout.date, handout.lessonNumber, handout.displayName, handout.teacherName,
    handout.warmupQuestions?.map(promptOnly), handout.units.map(unit => [unit.nodeId, ...questionGroups.map(group =>
      (unit[group] || []).map(q => [promptOnly(q), q.answer, q.analysis]))])];
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), v => v.toString(16).padStart(2,'0')).join('');
}

export async function deliveryState(db, actor, { handout, row }) {
  const version = await fingerprint(handout, actor.accountId, row);
  const record = await db.prepare(`SELECT sent_at,release_at FROM lesson_material_deliveries
    WHERE delivery_id=? AND student_id=? AND teacher_id=?`)
    .bind(version, handout.studentId, actor.accountId).first().catch(error => {
      if (/no such table: (?:main\.)?lesson_material_deliveries/i.test(error.message)) return null;
      throw error;
    });
  return { version, sentAt: record?.sent_at || null, releaseAt: record?.release_at || null,
    count: handout.units.reduce((n, unit) => n + unit.acceptanceQuestions.length, 0) };
}

export async function handleMaterial(env, actor, scoped, input, action, link, replyDocx, reply) {
  const { handout, stage, row } = scoped;
  const { studentId, subjectKey: subject } = handout;
  const teacher = actor.accountId;
  const db = env.DB;
  const state = await deliveryState(db, actor, scoped);
  const sheet = () => buildScoreLessonHandoutDocx({ handout: worksheet(handout) });
  if (action === 'student-docx') {
    const response = replyDocx(sheet());
    response.headers.set('X-Worksheet-Version', state.version);
    return response;
  }
  if (input.recipientId !== studentId || !studentId || input.version !== state.version) {
    fail(409, 'worksheet_changed', '收件人或课次内容已变化，请重新生成学生版并确认收件人。');
  }
  const release = action === 'release';
  const tag = state.version;
  const now = new Date().toISOString();
  let releaseAt = null;
  if (release) {
    if (!state.sentAt || !state.count) fail(409, 'worksheet_missing', '请先派发含验收题的学生版。');
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(?:\.\d{3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(input.releaseAt) ||
        !Number.isFinite(Date.parse(input.releaseAt))) fail(422, 'release_time', '请选择答案开放时间。');
    releaseAt = new Date(input.releaseAt).toISOString();
    if (state.releaseAt === releaseAt) return reply({ ok: true, delivery: state });
    if (state.releaseAt || releaseAt <= now) fail(409, 'release_locked', '开放时间须晚于当前时间，已设置的开放安排不能重复覆盖。');
  } else {
    if (state.sentAt) return reply({ ok: true, delivery: state });
    await db.prepare(materialSchema).run();
  }
  const questionIds = handout.units.flatMap(unit => unit.acceptanceQuestions.map(q => q.qId));
  const owned = `EXISTS (SELECT 1 FROM user_lesson_plans l LEFT JOIN lesson_reservations r ON r.lesson_id=l.lesson_id
    JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
    WHERE l.lesson_id=? AND l.user_id=? AND l.status<>'cancelled' AND l.lesson_json=? AND r.version IS ? AND ${link})`;
  const args = [row.lesson_id, studentId, row.lesson_json, row.booking_version ?? null, teacher];
  const archiveId = crypto.randomUUID();
  const record = release
    ? db.prepare(`UPDATE lesson_material_deliveries SET answer_id=?,release_at=?
        WHERE delivery_id=? AND answer_id IS NULL AND student_id=? AND teacher_id=? AND ${owned}`)
      .bind(archiveId, releaseAt, tag, studentId, teacher, ...args)
    : db.prepare(`INSERT INTO lesson_material_deliveries
        (delivery_id,student_id,teacher_id,lesson_id,subject,question_ids,worksheet_id,sent_at)
        SELECT ?,?,?,?,?,?,?,? WHERE ${owned} ON CONFLICT(delivery_id) DO NOTHING`)
      .bind(tag,studentId,teacher,row.lesson_id,subject,JSON.stringify(questionIds),archiveId,now,...args);
  const archive = await prepareStudentFileArchive(env, { ...(release ? keyDocument(handout) : sheet()),
    archiveId, subject, stage, studentId, category: 'lesson_handout', createdByRole: 'teacher',
    title: handout.title + (release ? ' · 当堂验收答案' : ' · 学生练习版'),
    createdAt: releaseAt || now, source: release ? '定时开放验收答案' : '教师派发学生版',
    guard: { sql: `EXISTS (SELECT 1 FROM lesson_material_deliveries WHERE delivery_id=? AND ${release ? 'answer_id' : 'worksheet_id'}=?)`,
      args: [tag, archiveId] } });
  let inserted;
  try {
    const writes = await db.batch([record, archive.statement]);
    inserted = writes[1].meta?.changes === 1;
  } catch (error) {
    // A connection failure can happen after commit. Never drop a referenced file.
    const saved = await db.prepare('SELECT 1 FROM student_file_archives WHERE id=?').bind(archiveId).first().catch(() => true);
    if (!saved) await archive.cleanup().catch(() => {});
    throw error;
  }
  if (!inserted) await archive.cleanup();
  const latest = await deliveryState(db, actor, scoped);
  if (!latest.sentAt || (release && latest.releaseAt !== releaseAt)) fail(409, 'delivery_conflict', '派发条件已变化，请刷新课次核对。');
  return reply({ ok: true, delivery: latest });
}

import { DocxDocument, sanitizeDocxFileName } from '../docx-builder.mjs';
import { findManualNodeById } from '../manual-catalog.mjs';
import { QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { requireRoleStudent } from '../rbac-account-store.mjs';
import { enforceSceneScope, loadSceneAccount } from '../scene-routing.mjs';
import { archiveStudentFile } from './student-file-archive.mjs';
import { membershipAllows } from './membership-api.mjs';

const NOTE_ROUTE = '/api/v1/content/pitfall-note';
const STUDENT_EXPORT = '/api/v1/content/pitfall-handbook/docx';
const TEACHER_EXPORT = '/api/teacher/pitfall-handbook/docx';
const ERRATA_REPORT = '/api/v1/content/errata';
const ERRATA_QUEUE = '/api/admin/content-errata';
const ERRATA_RESOLVE = '/api/admin/content-errata/resolve';
const METHODS = new Map([
  [NOTE_ROUTE, ['GET', 'PUT']], [STUDENT_EXPORT, ['POST']], [TEACHER_EXPORT, ['POST']],
  [ERRATA_REPORT, ['POST']], [ERRATA_QUEUE, ['GET']], [ERRATA_RESOLVE, ['POST']]
]);
const SUBJECTS = {
  cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物',
  politics: '政治', hist: '历史', geo: '地理'
};
const ISSUE_TYPES = new Set(['公式/排版异常', '答案或解析疑问', '图解显示问题', '其他建议']);
const IDENTIFIER = /^[A-Za-z0-9_:-]{1,128}$/;
const EN_AUDIO = /听\s*力|听说考试|听录音|听对话|听下面|英语听说|口语考试|\blistening\s+(?:test|comprehension|practice|exercise|section)\b|\blisten\s+to\s+(?:the\s+following|(?:the|an?)\s+(?:recording|dialogue|conversation|audio))\b/i;
const PAGE_SIZE = 25;

export function isContentFeedbackPath(path) {
  return METHODS.has(path);
}

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function requiredId(value) {
  if (typeof value !== 'string' || !IDENTIFIER.test(value)) {
    fail(400, 'invalid_content_id', '请选择有效的内容条目。');
  }
  return value;
}

function textField(value, max, label) {
  if (typeof value !== 'string' || value.length > max || value.includes('\0')) {
    fail(400, 'invalid_content_text', `${label}最多可填写 ${max} 字。`);
  }
  return value.trim().replace(/\r\n?/g, '\n');
}

function resolveStage(row) {
  return row.stage || findManualNodeById(row.nodeId)?.stage ||
    (row.nodeId?.startsWith('junior_') ? 'junior' : 'senior');
}

async function loadTarget(db, input) {
  const type = input.targetType;
  const id = requiredId(input.targetId);
  if (type !== 'card' && type !== 'question') fail(400, 'invalid_content_type', '请选择知识卡或题目。');
  const row = await db.prepare(type === 'card'
    ? `SELECT k.node_id AS nodeId, k.subject_key AS subjectKey, k.title, k.plain_definition AS summary,
        m.stage FROM knowledge_base k LEFT JOIN manual_nodes m ON m.node_id=k.node_id WHERE k.kb_id=?`
    : `SELECT q.manual_node_id AS nodeId, q.subject_key AS subjectKey, q.stage, q.stem_text AS summary
        FROM question_bank q WHERE q.q_id=? AND ${QBANK_USABLE_SQL}`).bind(id).first();
  if (!row || (row.subjectKey === 'en' && EN_AUDIO.test([row.title, row.summary].join(' ')))) {
    fail(404, 'content_target_not_found', '未找到这条知识卡或题目。');
  }
  return { ...row, stage: resolveStage(row), nodeId: row.nodeId || '', type, id };
}

function ownStudent(actor) {
  if (actor.role !== 'student' || !actor.studentId || actor.shared || actor.trial) {
    fail(403, 'pitfall_student_required', '请使用个人学员账号记录或导出笔记。');
  }
  return actor.studentId;
}

function scopeFor(account, row) {
  return enforceSceneScope(account, row.stage, row.subjectKey, { bridge: true, nodeId: row.nodeId || '' });
}

async function note(db, actor, input, method, dependencies) {
  const userId = ownStudent(actor);
  if (input.ownerId !== undefined && input.ownerId !== userId) {
    fail(403, 'pitfall_owner_mismatch', '账号已切换，请重新打开当前条目。');
  }
  await requirePremium(db, actor, dependencies);
  const [target, account] = await Promise.all([loadTarget(db, input), loadSceneAccount(db, userId)]);
  scopeFor(account, target);
  const key = [userId, target.type, target.id];
  let row;
  if (method === 'GET') {
    row = await db.prepare(`SELECT note_text AS text, updated_at AS updatedAt FROM user_pitfall_notes
      WHERE user_id=? AND target_type=? AND target_id=?`).bind(...key).first();
  } else {
    const value = textField(input.noteText, 2000, '避坑笔记');
    if (value) {
      row = await db.prepare(`INSERT INTO user_pitfall_notes
        (id, user_id, target_type, target_id, node_id, subject_key, note_text, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, target_type, target_id) DO UPDATE SET
        node_id=excluded.node_id, subject_key=excluded.subject_key,
        note_text=excluded.note_text, updated_at=excluded.updated_at
        RETURNING note_text AS text, updated_at AS updatedAt`)
        .bind(crypto.randomUUID(), ...key, target.nodeId, target.subjectKey, value, new Date().toISOString()).first();
    } else {
      await db.prepare('DELETE FROM user_pitfall_notes WHERE user_id=? AND target_type=? AND target_id=?').bind(...key).run();
    }
  }
  return { ok: true, note: row || null };
}

async function requirePremium(db, actor, { getMembershipAccess }) {
  const { premium } = await getMembershipAccess(db, actor);
  if (!premium) {
    fail(403, 'membership_required', '激活学习权益后即可使用个人避坑笔记与手册。');
  }
}

function pageReference(row, manual) {
  if (row.textbookRef) return row.textbookRef;
  if (manual?.page) return `${manual.book || manual.chapterGroup || '教材'} · P${manual.page}`;
  return '';
}

export function buildPitfallHandbook({ rows, studentName, subjectKey, date }) {
  const title = '考前个人避坑手册';
  const doc = new DocxDocument();
  doc.addParagraph(title, { styleId: 'Title' });
  doc.addParagraph([studentName, SUBJECTS[subjectKey] || '全学科', `${rows.length} 条笔记`, date].join(' · '),
    { sizeHalfPt: 21, color: '475569', spaceAfter: 180, literalText: true });
  doc.addParagraph('先读考点核心知识，再合上手册复述自己的易错提醒。', { spaceAfter: 220 });

  let currentSubject = '';
  for (const row of rows) {
    if (row.subjectKey !== currentSubject) {
      currentSubject = row.subjectKey;
      doc.addHeading(1, SUBJECTS[currentSubject] || currentSubject);
    }
    const manual = findManualNodeById(row.nodeId);
    const nodeTitle = row.nodeTitle || manual?.title || '考点复习';
    doc.addHeading(2, row.targetType === 'card' ? row.title || nodeTitle : nodeTitle);
    const context = [
      row.targetType === 'question' ? `题号 ${row.targetId}` : row.title !== nodeTitle ? nodeTitle : '',
      pageReference(row, manual)
    ].filter(Boolean);
    if (context.length) doc.addParagraph(context.join(' · '), { color: '475569', sizeHalfPt: 20, keepNext: true, literalText: true });
    if (row.summary) doc.addParagraph(`核心知识　${row.summary}`, { keepNext: true });
    doc.addParagraph('个人避坑提醒', { bold: true, color: '0F172A', keepNext: true });
    for (const line of row.noteText.split('\n')) {
      doc.addParagraph(line, { spaceAfter: 80, literalText: true });
    }
  }
  return { bytes: doc.toUint8Array(), fileName: sanitizeDocxFileName(`${title}${subjectKey ? '-' + SUBJECTS[subjectKey] : ''}.docx`) };
}

async function handbook(env, actor, input, teacher, dependencies) {
  const db = env.DB;
  const subjectKey = input.subjectKey ?? '';
  if (typeof subjectKey !== 'string' || (subjectKey !== '' && !Object.hasOwn(SUBJECTS, subjectKey))) {
    fail(400, 'invalid_subject', '请选择有效学科。');
  }
  let userId;
  let account;
  if (teacher) {
    userId = requiredId(input.studentId);
    account = await requireRoleStudent(db, actor, userId, 'teacher', subjectKey);
  } else {
    userId = ownStudent(actor);
    if (input.studentId !== undefined && input.studentId !== userId) {
      fail(403, 'pitfall_owner_required', '只能导出自己的避坑笔记。');
    }
    await requirePremium(db, actor, dependencies);
    account = await loadSceneAccount(db, userId);
  }
  const { results } = await db.prepare(`SELECT n.target_type AS targetType, n.target_id AS targetId, n.note_text AS noteText,
      n.node_id AS nodeId, n.subject_key AS subjectKey, m.title AS nodeTitle, COALESCE(q.stage, m.stage) AS stage,
      k.title, COALESCE(k.plain_definition, context.plain_definition) AS summary,
      COALESCE(k.textbook_ref, context.textbook_ref) AS textbookRef,
      q.stem_text AS questionStem
    FROM user_pitfall_notes n
    LEFT JOIN manual_nodes m ON m.node_id=n.node_id
    LEFT JOIN knowledge_base k ON n.target_type='card' AND k.kb_id=n.target_id
    LEFT JOIN question_bank q ON n.target_type='question' AND q.q_id=n.target_id
    LEFT JOIN knowledge_base context ON n.target_type='question' AND context.kb_id=(
      SELECT related.kb_id FROM knowledge_base related WHERE related.node_id=n.node_id AND related.subject_key=n.subject_key
      ORDER BY (related.category='核心概念') DESC, related.kb_id LIMIT 1
    )
    WHERE n.user_id=? AND (?='' OR n.subject_key=?)
      AND (k.kb_id IS NOT NULL OR (q.q_id IS NOT NULL AND ${QBANK_USABLE_SQL}))
    ORDER BY n.subject_key, COALESCE(m.sort_order,0), n.node_id, n.updated_at DESC, n.id`)
    .bind(userId, subjectKey, subjectKey).all();
  if (teacher) account = await requireRoleStudent(db, actor, userId, 'teacher', subjectKey);
  const access = teacher ? null : await dependencies.getMembershipAccess(db, actor);
  const rows = (results || []).filter(row => {
    if (account.assignedSubjectKeys && !account.assignedSubjectKeys.includes(row.subjectKey)) return false;
    if (row.subjectKey === 'en' && EN_AUDIO.test([row.title, row.summary, row.questionStem].join(' '))) return false;
    try {
      const scope = scopeFor(account, { ...row, stage: resolveStage(row) });
      row.archiveStage = scope.stage;
      return teacher || membershipAllows(access, scope.stage, row.subjectKey);
    } catch (error) {
      if (error.status === 403) return false;
      throw error;
    }
  });
  if (!rows.length) fail(409, 'pitfall_handbook_empty', '所选范围还没有避坑笔记。');
  const docx = buildPitfallHandbook({ rows, studentName: account.displayAlias || account.studentAlias || (teacher ? '' : actor.displayName) || '学员',
    subjectKey, date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }) });
  await archiveStudentFile(env, { ...docx, studentId: userId, category: 'pitfall_handbook',
    scopes: rows.map(row => ({ subject: row.subjectKey, stage: row.archiveStage })),
    createdByRole: teacher ? 'teacher' : 'student', source: teacher ? '授课老师派发' : '学员导出' });
  return docx;
}

async function reportErrata(db, actor, input) {
  const reporterId = actor.accountId || actor.studentId;
  if (!reporterId || actor.shared || actor.trial || !['student', 'teacher', 'parent'].includes(actor.role)) {
    fail(403, 'content_reporter_required', '请使用个人学员、授课老师或家长账号反馈。');
  }
  if (input.reporterAccountId !== undefined && input.reporterAccountId !== reporterId) {
    fail(403, 'errata_reporter_mismatch', '账号已切换，请重新打开当前条目。');
  }
  const issue = input.issueType;
  if (!ISSUE_TYPES.has(issue)) fail(400, 'invalid_errata_issue', '请选择反馈类型。');
  const description = textField(input.description ?? '', 1200, '补充说明');
  const target = await loadTarget(db, input);
  const id = crypto.randomUUID();
  await db.prepare(`INSERT INTO content_errata_reports
    (id, reporter_id, reporter_role, target_type, target_id, issue_type, description, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, reporterId, actor.role, target.type, target.id,
    issue, description, new Date().toISOString()).run();
  return { ok: true, id, status: 'pending' };
}

async function errataQueue(db, params) {
  const { count } = await db.prepare("SELECT COUNT(*) AS count FROM content_errata_reports WHERE status='pending'").first();
  const requested = Number(params.get('offset'));
  const offset = Number.isSafeInteger(requested) && requested > 0
    ? Math.min(Math.floor((Math.max(1, count) - 1) / PAGE_SIZE), Math.floor(requested / PAGE_SIZE)) * PAGE_SIZE : 0;
  if (params.get('countOnly') === '1') return { ok: true, pendingCount: count };
  const { results } = await db.prepare(`SELECT r.id, r.target_type AS type, r.target_id AS targetId, r.issue_type AS issueType,
      r.description, r.reporter_role AS reporterRole, r.created_at AS createdAt,
      COALESCE(k.node_id, q.manual_node_id) AS nodeId, COALESCE(k.subject_key, q.subject_key) AS subjectKey,
      COALESCE(m.stage, q.stage) AS stage, k.title
    FROM content_errata_reports r LEFT JOIN knowledge_base k ON r.target_type='card' AND k.kb_id=r.target_id
    LEFT JOIN manual_nodes m ON m.node_id=k.node_id
    LEFT JOIN question_bank q ON r.target_type='question' AND q.q_id=r.target_id
    WHERE r.status='pending' ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`).bind(PAGE_SIZE, offset).all();
  const reports = (results || []).map(row => ({ ...row, stage: resolveStage(row) }));
  return { ok: true, pendingCount: count, pageSize: PAGE_SIZE, offset, reports };
}

async function resolveErrata(db, actor, input) {
  const id = requiredId(input.id);
  const result = await db.prepare(`UPDATE content_errata_reports SET status='resolved', resolved_by=?
    WHERE id=? AND status='pending' RETURNING id, status`).bind(actor.accountId || actor.studentId, id).first();
  const existing = result || await db.prepare('SELECT id, status FROM content_errata_reports WHERE id=?').bind(id).first();
  if (!existing) fail(404, 'errata_not_found', '未找到这条反馈。');
  return { ok: true, ...existing };
}

export async function handleContentFeedback(request, env, url, dependencies) {
  const { resolveAccessIdentity, reply, replyDocx, readJsonBody, sameOrigin } = dependencies;
  const { pathname: path } = url;
  const { method } = request;
  const methods = METHODS.get(path);
  if (!methods.includes(method)) return reply({ error: 'method_not_allowed' }, 405, { Allow: methods.join(', ') });
  if (method !== 'GET' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  const actor = await resolveAccessIdentity(request, env, url);
  if (!actor) fail(401, 'login_required', '请先登录个人账号。');
  if (path === TEACHER_EXPORT && actor.role !== 'teacher') fail(403, 'teacher_role_required', '请使用授课老师账号。');
  if ((path === ERRATA_QUEUE || path === ERRATA_RESOLVE) && actor.role !== 'admin') {
    fail(403, 'admin_required', '请使用管理员账号处理勘误。');
  }
  if (path === ERRATA_QUEUE) return reply(await errataQueue(env.DB, url.searchParams));
  const input = method === 'GET' ? Object.fromEntries(url.searchParams) : await readJsonBody(request, 16384);
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_request', '请求格式无效。');
  switch (path) {
    case NOTE_ROUTE: return reply(await note(env.DB, actor, input, method, dependencies));
    case STUDENT_EXPORT:
    case TEACHER_EXPORT: return replyDocx(await handbook(env, actor, input, path === TEACHER_EXPORT, dependencies));
    case ERRATA_REPORT: return reply(await reportErrata(env.DB, actor, input), 201);
    case ERRATA_RESOLVE: return reply(await resolveErrata(env.DB, actor, input));
  }
}

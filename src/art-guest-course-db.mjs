// Student handlers can read the published catalog and use the same transactions
// for each trial. Every student-owned table resolves to the sandbox schema.
const sandboxTables = new Set([
  'users', 'student_profiles', 'rbac_accounts', 'rbac_student_links', 'student_manual_progress',
  'art_study_marks', 'art_quiz_drafts', 'art_student_profiles', 'art_daily_tasks', 'art_recitation_logs', 'art_node_light_table', 'art_wrong_book',
  'art_100d_enrollments', 'art_100d_progress', 'art_100d_review_items', 'art_100d_review_progress',
  'art_100d_review_attempts', 'art_120d_enrollments', 'art_120d_progress', 'art_quiz_attempts',
  'art_weekly_exams', 'art_weekly_exam_items', 'art_gaokao_weekly_attempts', 'art_gaokao_weekly_wrongs',
  'art_mock_attempts', 'art_mock_attempt_handwriting', 'art_mock_wrong_questions', 'art_mock_assignments',
  'art_mock_assignment_students', 'art_mock_exams', 'teacher_classroom_assessments', 'teacher_lesson_closures',
  'user_lesson_plans', 'user_subject_plans', 'art_120d_explanations',
  'ai_response_cache', 'ai_usage_logs', 'ai_pending_tasks', 'ai_idempotency_keys'
]);
// These counters reconcile real provider costs across all users. Work, logs and
// cached responses from the guest grading service use the sandbox tables above.
const providerLedger = new Set(['ai_policy_state', 'ai_budget_reservations', 'ai_cf_daily_usage']);
const publishedTables = new Set([
  'art_100d_items', 'art_120d_questions', 'art_120d_release', 'manual_nodes', 'question_bank',
  'art_cn_weekly_groups', 'art_cn_weekly_schedule', 'art_mock_papers', 'art_mock_paper_questions',
  'art_mock_solution_assets', 'knowledge_base', 'knowledge_textbook_lesson_guides', 'knowledge_textbook_sections',
  'knowledge_textbook_chapters', 'knowledge_textbook_books'
]);
const trialMetadata = new Set(['guest_trial_sessions', 'guest_trial_attempts']);
const identifier = /^[a-z_][a-z_0-9]*$/i;
const tokens = /--[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]*\]|[a-z_][a-z_0-9]*|\s+|./gis;
const operations = new Set(['select', 'insert', 'update', 'delete', 'replace']);
const conflicts = new Set(['rollback', 'abort', 'replace', 'fail', 'ignore']);

function blocked() {
  throw new Error('Guest course database rejected an unsupported statement');
}

function parseStatement(sql) {
  const pieces = sql.match(tokens) || [];
  const syntax = pieces.filter(piece => piece.trim() && !piece.startsWith('--') && !piece.startsWith('/*'))
    .map(piece => piece.toLowerCase());
  // Handlers use unqualified identifiers and bind all values. Keep that contract
  // here to avoid accepting another SQLite identifier or statement syntax.
  if (syntax.some((part, i) => (part === ';' && i < syntax.length - 1) || /^[`[]/.test(part))) blocked();
  let operationIndex = 0;
  const ctes = new Set();
  if (syntax[0] === 'with') {
    let depth = 0;
    let expectingName = true;
    operationIndex = -1;
    for (let i = 1; i < syntax.length; i++) {
      const word = syntax[i];
      if (word === '(') depth++;
      else if (word === ')') depth--;
      else if (depth === 0 && operations.has(word)) {
        operationIndex = i;
        break;
      } else if (depth === 0 && word === ',') expectingName = true;
      else if (depth === 0 && expectingName && word !== 'recursive') {
        ctes.add(word);
        expectingName = false;
      }
    }
  }
  const operation = syntax[operationIndex];
  if (!operations.has(operation)) blocked();
  return { pieces, syntax, operation, operationIndex, ctes };
}

function writeTarget({ syntax, operation, operationIndex }) {
  let index = operationIndex + 1;
  if ((operation === 'insert' || operation === 'update') && syntax[index] === 'or') {
    if (!conflicts.has(syntax[index + 1])) blocked();
    index += 2;
  }
  if (operation === 'insert' || operation === 'replace' || operation === 'delete') {
    if (syntax[index] !== (operation === 'delete' ? 'from' : 'into')) blocked();
    index++;
  }
  if (syntax[index + 1] === '.' || !identifier.test(syntax[index] || '')) blocked();
  return syntax[index];
}

function rewriteStatement(sql, providerBudget) {
  const statement = parseStatement(sql);
  const { pieces, syntax, operation, ctes } = statement;
  const target = operation === 'select' ? null : writeTarget(statement);
  if (target && !sandboxTables.has(target) && !(providerBudget && providerLedger.has(target))) blocked();
  for (let i = 0; i < syntax.length; i++) {
    if (!['from', 'join'].includes(syntax[i])) continue;
    const source = syntax[i + 1];
    if (source === '(') continue;
    if (syntax[i + 2] === '.' || !(ctes.has(source) || sandboxTables.has(source) || publishedTables.has(source) ||
        trialMetadata.has(source) || (providerBudget && providerLedger.has(source)) ||
        (['json_each', 'json_tree'].includes(source) && syntax[i + 2] === '('))) blocked();
  }
  return pieces.map(piece => {
    const name = piece.toLowerCase();
    if (!sandboxTables.has(name)) return piece;
    if (name === 'art_120d_explanations' && name !== target) return 'guest_course_art_120d_explanation_details';
    return 'guest_course_' + name;
  }).join('');
}

export function guestCourseDatabase(db, { providerBudget = false } = {}) {
  return {
    aiSchemaReady: true,
    prepare(sql) {
      return db.prepare(rewriteStatement(sql, providerBudget));
    },
    batch(statements) {
      return db.batch(statements);
    },
    withSession(constraint) {
      return guestCourseDatabase(db.withSession?.(constraint) ?? db, { providerBudget });
    }
  };
}

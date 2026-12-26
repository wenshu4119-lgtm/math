
import { cleanupReady, enqueueStudentCleanup, resumeStudentCleanups } from './student-cleanup.mjs';

const studentTables = [
  'art_material_submissions','art_material_deliveries','art_material_members','art_assignment_drafts','art_taught_points',
  'art_classic_deferrals','art_classic_assignments','art_classic_settings',
  'art_weekly_level_reviews','art_weekly_level_items','art_daily_variants','art_subject_levels',
  'art_mistake_checks', 'art_mistake_events', 'art_mistakes', 'art_mistake_papers',
  'art_100d_progress', 'art_100d_review_items', 'art_100d_review_progress', 'art_100d_review_attempts',
  'art_100d_enrollments', 'art_120d_progress', 'art_120d_enrollments', 'art_quiz_attempts',
  'art_parent_report_snapshots', 'art_weekly_exam_items', 'art_gaokao_weekly_wrongs',
  'art_mock_wrong_questions', 'art_mock_attempts', 'art_mock_assignment_students',
  'battle_reports', 'enrollment_funnel_guest_leads:guest_id', 'enrollment_funnel_registrations',
  'enrollment_funnel_touches', 'family_phase_mock_results:user_id',
  'family_report_acknowledgements:user_id', 'family_followup_log', 'enrollment_journal', 'student_intake_sources', 'generated_exams', 'guest_learning_profiles',
  'light_clear_packs', 'member_activation_codes:redeemed_by_student_id', 'paper_upload_records',
  'parent_report_signatures', 'planning_reports', 'points_ledger', 'rbac_student_links',
  'rumination_daily_logs', 'scene_handout_trials', 'school_exam_scores', 'student_advisor_contacts',
  'student_blind_attempts', 'student_blind_mastery', 'student_variant_reviews', 'student_file_archives', 'lesson_material_deliveries', 'student_first_practice', 'lesson_grade_corrections', 'lesson_window_overrides', 'lesson_usage_events', 'art_workload_adjustments', 'mastery_evidence', 'student_manual_progress',
  'student_study_notes', 'teacher_classroom_assessments', 'teacher_dispatch_acceptances',
  'teacher_help_requests','teacher_reteach_items', 'teacher_lesson_practice_queue', 'teacher_lesson_closures',
  'user_daily_tasks:user_id', 'user_download_files:user_id', 'user_en_radiation_pool',
  'user_lesson_plans:user_id', 'user_pitfall_notes:user_id', 'user_plan_activity_logs:user_id',
  'user_qbank_node_progress:user_id', 'user_qbank_papers:user_id', 'user_qbank_submissions:user_id',
  'user_question_logs:user_id', 'user_subject_plans:user_id', 'withdrawal_requests'
];

const accountTables = [
  'account_sessions:account_id', 'art_parent_access_sessions:student_account_id', 'parent_student_links:student_id',
  'student_login_sessions:account_id', 'student_registration_credentials:account_id',
  'membership_opening_requests:account_id', 'user_subscriptions:account_id',
  'teacher_lesson_feedback:student_id', 'teacher_student_assignments:student_id'
];

const sharedOwnerTables = [
  'exam_photo_diagnoses:claimed_user_id', 'content_errata_reports:reporter_id', 'deeptutor_messages:user_id', 'deeptutor_sessions:user_id',
  'deeptutor_trial_quota:quota_key', 'knowledge_card_state:owner_id',
  'ai_user_monthly_usage:user_id', 'ai_user_quota_overrides:user_id'
];

const artProfileTables = ['art_daily_tasks', 'art_mock_exams', 'art_node_light_table', 'art_recitation_logs', 'art_wrong_book'];
const accountIds = '(?2,?3)';
const ownedIds = '(?1,?2,?3)';
const studentName = "COALESCE(NULLIF(u.display_name,''),p.display_alias)";

// Recheck the name and account inside every statement, while the batch holds the write transaction.
const studentGuard = legacyCondition => `EXISTS (
  SELECT 1 FROM student_profiles p LEFT JOIN users u ON u.student_id=p.student_id
    LEFT JOIN rbac_accounts a ON a.student_id=p.student_id AND a.role='student'
  WHERE p.student_id=?1 AND p.access_role='student' AND u.id IS ?2
    AND (${legacyCondition})
    AND (u.role='student' OR u.role IS NULL) AND ${studentName}=?4 COLLATE BINARY
    AND NOT EXISTS (SELECT 1 FROM rbac_accounts WHERE student_id=?1 AND role<>'student')
    AND (?5 IS NULL OR EXISTS (SELECT 1 FROM users WHERE id=?5 AND status='active' AND role='admin'))
)`;
const guard = studentGuard('a.account_id IS ?3');

function result(status, error, message) {
  return { status, body: { ok: false, error, message } };
}

function removeAccountActivationLinks(add, tables) {
  if (!tables.has('activation_codes')) return;
  const studentLinks = `assigned_account_id IN ${accountIds} OR redeemed_by_account_id IN ${accountIds}
    OR used_by_student_id IN ${accountIds}`;
  add(`DELETE FROM activation_codes WHERE (${studentLinks}) AND used_by_parent_id IS NULL
    AND (assigned_account_id IS NULL OR assigned_account_id IN ${accountIds})
    AND (redeemed_by_account_id IS NULL OR redeemed_by_account_id IN ${accountIds})
    AND (used_by_student_id IS NULL OR used_by_student_id IN ${accountIds}) AND ${guard}`);
  add(`UPDATE activation_codes SET
      assigned_account_id=CASE WHEN assigned_account_id IN ${accountIds} THEN NULL ELSE assigned_account_id END,
      redeemed_at=CASE WHEN redeemed_by_account_id IN ${accountIds} THEN NULL ELSE redeemed_at END,
      redeemed_by_account_id=CASE WHEN redeemed_by_account_id IN ${accountIds} THEN NULL ELSE redeemed_by_account_id END,
      used_by_student_id=CASE WHEN used_by_student_id IN ${accountIds} THEN NULL ELSE used_by_student_id END,
      revoked_at=CASE WHEN redeemed_by_account_id IN ${accountIds}
        THEN COALESCE(revoked_at,datetime('now')) ELSE revoked_at END
    WHERE (${studentLinks}) AND ${guard}`);
}

function removeMockRosterLinks(add, tables) {
  if (!tables.has('art_mock_assignments') || !tables.has('art_mock_attempts') || !tables.has('art_mock_assignment_students')) return;
  add(`DELETE FROM art_mock_assignments WHERE
    EXISTS (SELECT 1 FROM json_each(student_ids_json) WHERE value=?1)
    AND NOT EXISTS (SELECT 1 FROM json_each(student_ids_json) WHERE value<>?1)
    AND NOT EXISTS (SELECT 1 FROM art_mock_attempts WHERE assignment_id=art_mock_assignments.assignment_id)
    AND NOT EXISTS (SELECT 1 FROM art_mock_assignment_students WHERE assignment_id=art_mock_assignments.assignment_id)
    AND ${guard}`);

  // Two surviving assignments can have the same roster after removal. Preserve both sets of scores.
  // JSON whitespace keeps the database's original serialized-roster uniqueness key distinct.
  add(`WITH trimmed AS MATERIALIZED (
    SELECT assignment_id,paper_id,scheduled_date,mode,purpose,created_by,
      (SELECT json_group_array(value) FROM json_each(a.student_ids_json) WHERE value<>?1) roster
    FROM art_mock_assignments a WHERE EXISTS (SELECT 1 FROM json_each(a.student_ids_json) WHERE value=?1)
  ), distinct_rosters AS MATERIALIZED (
    SELECT t.assignment_id,t.roster,ROW_NUMBER() OVER (
      PARTITION BY t.paper_id,t.scheduled_date,t.mode,t.purpose,t.created_by,t.roster ORDER BY t.assignment_id
    )-1+COALESCE((
      SELECT max(length(other.student_ids_json))-length(t.roster)+1
      FROM art_mock_assignments other
      WHERE other.paper_id=t.paper_id AND other.scheduled_date=t.scheduled_date
        AND other.mode=t.mode AND other.purpose=t.purpose AND other.created_by=t.created_by
        AND rtrim(other.student_ids_json)=t.roster
    ),0) AS spaces
    FROM trimmed t
  )
  UPDATE art_mock_assignments AS a SET student_ids_json=t.roster || printf('%*s',t.spaces,'')
  FROM distinct_rosters t WHERE a.assignment_id=t.assignment_id AND ${guard}`);
}

function removeDispatchRosterLinks(add, tables) {
  if (!tables.has('teacher_dispatch_handouts')) return;
  const validRoster = "CASE WHEN json_valid(h.student_ids_json) THEN h.student_ids_json ELSE '[]' END";
  add(`UPDATE teacher_dispatch_handouts AS h SET
    student_ids_json=(SELECT json_group_array(value) FROM json_each(${validRoster}) WHERE value<>?1),
    handout_payload_json=CASE WHEN json_valid(h.handout_payload_json)
      AND json_type(h.handout_payload_json)='object' THEN json_set(h.handout_payload_json,
        '$.studentIds',json((SELECT json_group_array(value) FROM json_each(${validRoster}) WHERE value<>?1)),
        '$.units',json((SELECT json_group_array(json(CASE WHEN json_type(unit.value,'$.stuckStudents')='array'
          THEN json_set(unit.value,
            '$.stuckStudents',json((SELECT json_group_array(json(who.value))
              FROM json_each(unit.value,'$.stuckStudents') who WHERE (who.value->>'$.studentId') IS NOT ?1)),
            '$.stuckCount',(SELECT count(*) FROM json_each(unit.value,'$.stuckStudents') who
              WHERE (who.value->>'$.studentId') IS NOT ?1))
          ELSE unit.value END)) FROM json_each(h.handout_payload_json,'$.units') unit)))
      ELSE handout_payload_json END
    WHERE EXISTS (SELECT 1 FROM json_each(${validRoster}) WHERE value=?1) AND ${guard}`);
}

// A registered trial continues to use a separate learner ID until its guest
// session is removed by the users foreign key. Remove that learner's rows first.
function removeRegisteredSandbox(remove, tables) {
  if (!tables.has('guest_trial_sessions')) return;
  const lookup=tables.has('guest_trial_claims') ? ` OR trial_id IN
    (SELECT trial_id FROM guest_trial_claims WHERE account_id IN ${accountIds})` : '';
  const owner = `(SELECT 'guest_course_' || trial_id FROM guest_trial_sessions WHERE account_id IN ${accountIds}${lookup})`;
  if (tables.has('guest_course_art_mock_attempts')) remove('guest_course_art_mock_attempt_handwriting',
    `attempt_id IN (SELECT attempt_id FROM guest_course_art_mock_attempts WHERE student_id IN ${owner})`);
  for (const table of artProfileTables) remove('guest_course_' + table, `profile_id IN ${owner}`);
  for (const table of ['user_subject_plans', 'user_lesson_plans']) remove('guest_course_' + table, `user_id IN ${owner}`);
  for (const table of [
    'art_100d_progress', 'art_100d_review_items', 'art_100d_review_progress', 'art_100d_review_attempts',
    'art_100d_enrollments', 'art_120d_progress', 'art_120d_enrollments', 'art_quiz_attempts',
    'art_weekly_exam_items', 'art_weekly_exams', 'art_gaokao_weekly_wrongs', 'art_gaokao_weekly_attempts',
    'art_mock_wrong_questions', 'art_mock_attempts', 'art_mock_assignment_students', 'art_student_profiles',
    'teacher_classroom_assessments', 'teacher_lesson_closures', 'rbac_student_links', 'rbac_accounts',
    'student_manual_progress', 'student_profiles', 'users'
  ]) remove('guest_course_' + table, `student_id IN ${owner}`);
  if (lookup) remove('guest_trial_sessions',`trial_id IN (SELECT trial_id FROM guest_trial_claims WHERE account_id IN ${accountIds})`);
}

export async function deleteAdminStudent(db, targetId, input, { actor, env } = {}) {
  if (actor?.role !== 'admin') return result(403, 'role_not_allowed', '只有管理员可以删除学员。');
  const protectedIds = new Set(['admin', 'stu_v2_local', actor.accountId, actor.studentId].filter(Boolean));
  if (protectedIds.has(targetId)) return result(403, 'protected_student', '无法删除管理员或系统共享账号。');
  if (typeof input?.confirm_name !== 'string' || !input.confirm_name.trim()) {
    return result(400, 'student_delete_confirmation_required', '请输入该学员的姓名以确认删除。');
  }
  const confirmedName = input.confirm_name.trim();
  const { results: candidates = [] } = await db.prepare(`SELECT p.student_id,p.access_role,u.id AS account_id,
    u.role,a.account_id AS legacy_account_id,${studentName} AS student_name,
    EXISTS (SELECT 1 FROM rbac_accounts r WHERE r.student_id=p.student_id AND r.role<>'student') AS other_role
    FROM student_profiles p LEFT JOIN users u ON u.student_id=p.student_id
    LEFT JOIN rbac_accounts a ON a.student_id=p.student_id AND a.role='student'
    WHERE p.student_id=?1 OR u.id=?1 OR a.account_id=?1 LIMIT 2`).bind(targetId).all();
  if (candidates.length > 1) return result(409, 'student_id_conflict', '学员编号存在冲突，请刷新后重试。');
  const student = candidates[0];
  if (!student) return result(404, 'student_account_not_found', '未找到该学员。');
  if (student.access_role !== 'student' || student.other_role || (student.role && student.role !== 'student') ||
    [student.student_id, student.account_id, student.legacy_account_id].some(id => protectedIds.has(id))) {
    return result(403, 'protected_student', '无法删除管理员或系统共享账号。');
  }
  if (confirmedName !== student.student_name) {
    return result(400, 'student_delete_confirmation_mismatch', '输入的姓名与当前学员姓名不一致。');
  }

  if (!cleanupReady(env)) return result(503, 'student_cleanup_unavailable', '精品库或文件存储暂不可用，尚未执行删除。');
  const { results: tableRows = [] } = await db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all();
  const tables = new Set(tableRows.map(row => row.name));
  const bindings = [student.student_id, student.account_id, student.legacy_account_id, confirmedName,
    actor.sessionAccount ? actor.accountId : null];
  const statements = [];
  const add = sql => statements.push(db.prepare(sql).bind(...bindings));
  const remove = (table, condition) => {
    if (tables.has(table)) add(`DELETE FROM ${table} WHERE (${condition}) AND ${guard}`);
  };
  const removeFrom = (specs, comparison) => {
    for (const spec of specs) {
      const [table, column = 'student_id'] = spec.split(':');
      remove(table, `${column} ${comparison}`);
    }
  };

  const jobId = await enqueueStudentCleanup(db, statements, tables, guard, bindings, input.reason);
  remove('lesson_window_rules',"person_role='student' AND person_id=?1");
  removeRegisteredSandbox(remove, tables);
  if (tables.has('art_mock_attempts')) {
    remove('art_mock_attempt_handwriting', 'attempt_id IN (SELECT attempt_id FROM art_mock_attempts WHERE student_id=?1)');
  }
  if (tables.has('user_lesson_plans')) {
    remove('teacher_lesson_notice_reads', 'lesson_id IN (SELECT lesson_id FROM user_lesson_plans WHERE user_id=?1)');
  }
  removeFrom(studentTables, '=?1');
  if (tables.has('art_weekly_exams')) {
    add(`UPDATE art_weekly_exams SET based_on_exam_id=NULL WHERE student_id<>?1 AND based_on_exam_id IN
      (SELECT exam_id FROM art_weekly_exams WHERE student_id=?1) AND ${guard}`);
    remove('art_weekly_exams', 'student_id=?1');
  }
  remove('art_gaokao_weekly_attempts', 'student_id=?1');
  if (tables.has('art_student_profiles')) {
    for (const table of artProfileTables) {
      remove(table, 'profile_id IN (SELECT profile_id FROM art_student_profiles WHERE student_id=?1 AND is_demo=0)');
    }
    remove('art_student_profiles', 'student_id=?1 AND is_demo=0');
  }

  removeFrom(accountTables, `IN ${accountIds}`);
  removeFrom(sharedOwnerTables, `IN ${ownedIds}`);
  if (tables.has('ai_user_rate_windows')) {
    remove('ai_user_rate_windows', "rate_key LIKE ?1 || ':%' OR rate_key LIKE ?2 || ':%'");
  }
  remove('referral_records', 'inviter_student_id=?1 OR invitee_student_id=?1');
  if (tables.has('student_profiles')) {
    add(`UPDATE student_profiles SET invited_by_code=NULL WHERE student_id<>?1 AND invited_by_code=(
      SELECT invite_code FROM student_profiles WHERE student_id=?1) AND ${guard}`);
  }
  remove('account_audit_log', `actor_id IN ${accountIds} OR target_id IN ${ownedIds}
    OR (CASE WHEN json_valid(target_id) THEN json_extract(target_id,'$.accountId') END) IN ${ownedIds}
    OR (action IN ('teacher_assigned','teacher_assignment_completed') AND (
      instr(target_id, '/' || ?1 || '/')>0 OR instr(target_id, '/' || ?2 || '/')>0 OR instr(target_id, '/' || ?3 || '/')>0))`);
  removeAccountActivationLinks(add, tables);
  removeDispatchRosterLinks(add, tables);
  removeMockRosterLinks(add, tables);
  remove('student_admin_settings', 'student_id=?1');

  // Keep a detached reservation so a stale parent link cannot resolve to a new student.
  if (tables.has('family_retired_bind_codes')) add(`INSERT OR IGNORE INTO family_retired_bind_codes(bind_code)
    SELECT bind_code FROM users WHERE id IS ?2 AND student_id=?1 AND length(bind_code)=6
      AND bind_code NOT GLOB '*[^A-Z0-9]*' AND ${guard}`);

  // The legacy account references student_profiles. Clear it only after its last guarded dependent operation.
  remove('rbac_accounts', "student_id=?1 AND role='student'");
  const profileIndex = statements.length;
  const profileDelete = studentGuard('a.account_id IS NULL AND (?3 IS NULL OR changes()=1)');
  add(`DELETE FROM student_profiles WHERE student_id=?1 AND ${profileDelete}`);
  statements.push(db.prepare(`DELETE FROM users WHERE student_id=?1 AND id IS ?2
    AND (role='student' OR role IS NULL) AND changes()=1`).bind(student.student_id, student.account_id));
  const changes = await db.batch(statements);
  if (!changes[profileIndex]?.meta?.changes) {
    return result(409, 'student_changed', '学员资料或管理员权限已变化，请刷新后再确认。');
  }
  // Do not claim completion until both stores have acknowledged their writes.
  const done = await resumeStudentCleanups(db, env, jobId).catch(() => false);
  if (!done) return { status: 202, body: { ok: true, cleanupPending: true, student_id: student.student_id } };
  return { status: 200, body: { ok: true, student_id: student.student_id } };
}

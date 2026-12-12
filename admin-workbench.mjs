import { QBANK_USABLE_SQL } from './qbank-library.mjs';

const active = `NOT EXISTS (SELECT 1 FROM rbac_accounts a
  WHERE a.student_id=s.student_id AND a.role='student' AND a.active=0)`;
const identity = `s.student_id AS studentId,s.display_alias AS studentAlias,s.stage`;
const placementQuery = `SELECT ${identity} FROM student_profiles s WHERE (
  EXISTS (SELECT 1 FROM users u WHERE u.student_id=s.student_id AND u.role='student' AND u.status='active' AND u.id IS NOT NULL)
  OR (${active} AND NOT EXISTS (SELECT 1 FROM users u WHERE u.student_id=s.student_id AND u.id IS NOT NULL)
    AND EXISTS (SELECT 1 FROM rbac_accounts a WHERE a.student_id=s.student_id AND a.role='student' AND a.active=1)))
  AND NOT EXISTS (SELECT 1 FROM user_subject_plans p WHERE p.user_id=s.student_id)
  ORDER BY s.updated_at DESC`;

export async function loadAdminPlacementQueue(db) {
  const { results = [] } = await db.prepare(placementQuery).all();
  return results;
}

export async function loadAdminWorkbench(db, now = Date.now()) {
  const today = new Date(now + 8 * 3600000).toISOString().slice(0, 10);
  const monday = new Date(today);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const weekStart = monday.toISOString().slice(0, 10);
  const queries = [
    db.prepare(placementQuery),
    db.prepare(`SELECT ${identity},l.lesson_id AS lessonId,l.subject AS subjectKey,l.lesson_number AS lessonNumber,
      coalesce(assigned.display_name,
        (SELECT CASE WHEN count(*)=1 THEN min(a.teacher_name) END FROM lesson_active_assignments a
          WHERE a.student_id=l.user_id AND a.subject=l.subject),
        CASE WHEN NOT EXISTS (SELECT 1 FROM users u WHERE u.student_id=l.user_id AND u.id IS NOT NULL)
          THEN t.display_name END) AS teacherName,
      slot.teacher_id AS teacherId,slot.signature,
      CASE WHEN slot.id IS NOT NULL THEN printf('%02d:%02d',slot.start_minute/60,slot.start_minute%60) END AS startTime,
      CASE WHEN slot.id IS NOT NULL THEN printf('%02d:%02d',slot.end_minute/60,slot.end_minute%60) END AS endTime
      FROM user_lesson_plans l
      LEFT JOIN lesson_reservations slot ON slot.lesson_id=l.lesson_id
      LEFT JOIN users assigned ON assigned.id=slot.teacher_id
      JOIN student_profiles s ON s.student_id=l.user_id
      JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
      LEFT JOIN rbac_student_links k ON k.student_id=s.student_id
      LEFT JOIN rbac_accounts t ON t.account_id=k.teacher_account_id AND t.role='teacher' AND t.active=1
      WHERE l.lesson_date=? AND l.status='pending' AND ${active}
      ORDER BY coalesce(slot.start_minute,1440),l.lesson_number,l.lesson_id`).bind(today),
    db.prepare(`SELECT ${identity} FROM student_profiles s WHERE ${active} AND (
      EXISTS (SELECT 1 FROM user_subject_plans p WHERE p.user_id=s.student_id AND p.lag_status='warning'
        AND EXISTS (SELECT 1 FROM user_qbank_node_progress q WHERE q.user_id=p.user_id AND q.subject=p.subject AND q.light='red'))
      OR EXISTS (SELECT 1 FROM user_qbank_node_progress q WHERE q.user_id=s.student_id AND q.light='red'
        AND julianday(q.last_attempt_at) <= julianday(?)-7)
      OR EXISTS (SELECT 1 FROM art_student_profiles f JOIN art_node_light_table l ON l.profile_id=f.profile_id
        WHERE f.student_id=s.student_id AND f.is_demo=0 AND l.current_light='red' AND julianday(l.red_since_at) <= julianday(?)-7))
      ORDER BY s.display_alias,s.student_id`).bind(today, today),
    db.prepare(`SELECT ${identity},a.display_name AS parentName FROM student_profiles s
      JOIN (
        SELECT child.student_id, parent.id AS account_id, parent.display_name FROM parent_student_links link
        JOIN users child ON child.id=link.student_id AND child.role='student' AND child.status='active'
        JOIN users parent ON parent.id=link.parent_id AND parent.role='parent' AND parent.status='active'
        UNION ALL
        SELECT k.student_id, old.account_id, old.display_name FROM rbac_student_links k
        JOIN rbac_accounts old ON old.account_id=k.parent_account_id AND old.role='parent' AND old.active=1
        WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id=old.account_id)
          AND NOT EXISTS (SELECT 1 FROM rbac_accounts u WHERE u.student_id=k.student_id AND u.role='student' AND u.active=0)
      ) a ON a.student_id=s.student_id
      WHERE (
        EXISTS (SELECT 1 FROM user_subject_plans p WHERE p.user_id=s.student_id) OR
        EXISTS (SELECT 1 FROM user_qbank_node_progress q WHERE q.user_id=s.student_id) OR
        EXISTS (SELECT 1 FROM user_lesson_plans l WHERE l.user_id=s.student_id AND l.status='done')
      ) AND NOT EXISTS (
        SELECT 1 FROM parent_report_signatures r WHERE r.student_id=s.student_id AND r.parent_account_id=a.account_id
          AND r.kind='weekly' AND json_extract(r.summary_json,'$.week.start')=?
      ) ORDER BY s.display_alias,s.student_id`).bind(weekStart),
    db.prepare(`SELECT q.stage,q.subject_key AS subjectKey,COUNT(*) AS count FROM question_bank q
      WHERE ${QBANK_USABLE_SQL} GROUP BY q.stage,q.subject_key`),
    db.prepare(`SELECT COALESCE(m.stage,substr(k.node_id,1,instr(k.node_id,'_')-1)) AS stage,
      k.subject_key AS subjectKey,COUNT(*) AS count FROM knowledge_base k
      LEFT JOIN manual_nodes m ON m.node_id=k.node_id GROUP BY 1,2`)
  ];
  const [placement, lessons, redLag, unsigned, questions, cards] = await db.batch(queries);
  return { today, weekStart, placement: placement.results, lessons: lessons.results, redLag: redLag.results,
    unsigned: unsigned.results, questions: questions.results, cards: cards.results };
}

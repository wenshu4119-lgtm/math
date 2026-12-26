import {scoreSources,sourceKey} from '../cockpit-live/score-sources.mjs';
import {check,text,timeAt} from '../cockpit-phase2/base.mjs';
import {summarizePaper,MATH_PAPER} from '../cockpit-phase1/paper.mjs';
import {bookingSource} from '../cockpit-live/manual-transfer.mjs';
import {hasWeekly,shiftDay} from '../cockpit-live/weekly-source.mjs';

const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');

// Never identify an art lesson by its order in the array or the replaceable booking id.
export async function lessons(c,from,to) {
  const rows=await c.all(`SELECT r.id reservationId,r.version bookingVersion,r.student_id sid,r.subject,
    r.teacher_id teacherId,r.lesson_date day,r.start_minute start,r.end_minute end,
    r.source,r.lesson_id lessonId,r.task_id dayId,d.offline_lessons_json items,
    (SELECT count(*) FROM cp_assignment a
      WHERE a.student_id=r.student_id AND a.subject=r.subject) owners,
    EXISTS(SELECT 1 FROM cp_assignment a WHERE a.student_id=r.student_id
      AND a.subject=r.subject AND a.teacher_id=r.teacher_id) assigned
    FROM ${await bookingSource(c,from,to)} r JOIN cp_subject cp ON cp.student_id=r.student_id AND cp.subject=r.subject
    LEFT JOIN user_lesson_plans p ON p.lesson_id=r.lesson_id
    LEFT JOIN art_daily_tasks d ON d.task_id=r.task_id
    LEFT JOIN art_student_profiles f ON f.profile_id=d.profile_id
    WHERE r.source='manual' OR (r.source='score' AND p.status<>'cancelled' AND p.user_id=r.student_id
      AND p.subject=r.subject AND p.lesson_date=r.lesson_date)
      OR (r.source='art' AND f.student_id=r.student_id AND f.is_demo=0 AND d.task_date=r.lesson_date)
    ORDER BY r.lesson_date,r.start_minute,r.id`);
  const seen=new Set(),duplicates=new Set();
  const covers=new Set(await hasWeekly(c)?(await c.all('SELECT lesson_key FROM cp_weekly_cover')).map(r=>r.lesson_key):[]);
  for (const r of rows) {
    if (r.source==='manual') r.lessonKey=r.lessonId;
    else if (r.source==='score') r.lessonKey='score:'+r.lessonId;
    else {
      const matches=JSON.parse(r.items).filter(x=>x.subjectKey===r.subject &&
        (!x.teacherId || x.teacherId===r.teacherId) && x.startTime===hh(r.start) && x.endTime===hh(r.end));
      r.lessonKey=matches.length===1 && text(matches[0].lessonUid)?'art:'+matches[0].lessonUid:null;
    }
    if (seen.has(r.lessonKey)) duplicates.add(r.lessonKey);
    seen.add(r.lessonKey);
    delete r.items;
    r.startAt=timeAt(r.day,r.start);
    r.endAt=timeAt(r.day,r.end);
    r.cover=covers.has(r.lessonKey);
    r.ownerValid=r.owners===1 && (!!r.assigned || r.cover);
  }
  for (const row of rows) {
    row.mappingRequired=!row.lessonKey || duplicates.has(row.lessonKey);
    if (row.mappingRequired) row.lessonKey=null;
  }
  return rows;
}

export async function lookup(c,key) {
  c.allow('admin','teacher');
  const anchored=/^manual:[a-f0-9-]{36}-(\d{4})(\d{2})(\d{2})$/.exec(key);
  const week=anchored?.slice(1).join('-');
  const rows=await lessons(c,week,week?shiftDay(week,6):undefined);
  const l=rows.find(r=>r.lessonKey===key)??rows.find(r=>r.mappingRequired &&
    ('art:'+r.dayId===key || 'art:'+r.reservationId===key));
  if (!l) check(false,c.role==='teacher'?403:404,c.role==='teacher'?'SCOPE_DENIED':'LESSON_NOT_FOUND');
  if (c.role==='teacher') {
    check(l.teacherId===c.id && l.ownerValid,403,'SCOPE_DENIED');
    if(!l.cover)await c.scope(l.sid,l.subject);
  }
  return l;
}

export async function checkFilterScope(c,p) {
  if (c.role!=='teacher' || (!p.sid && !p.subject)) return;
  check(await c.one(`SELECT 1 FROM cp_assignment a WHERE teacher_id=?
    AND (? IS NULL OR student_id=?) AND (? IS NULL OR subject=?)
    AND 1=(SELECT count(*) FROM cp_assignment b WHERE b.subject=a.subject AND b.student_id=a.student_id)`,
    c.id,p.sid??null,p.sid??null,p.subject??null,p.subject??null),403,'SCOPE_DENIED');
}

async function recommendation(c,l) {
  // Both effective and recorded timestamps must precede the class. Never use a later adjustment.
  const paper=l.subject==='math'?MATH_PAPER:null;
  const rows=await c.all(`SELECT s.slot_id,s.question_no,s.part,s.section,s.topic,s.skill,s.tier,s.points,
    e.seq,e.action,e.light,e.basis_version,e.evidence_key,e.occurred_at,e.standard,e.expected
    FROM cockpit_slot s LEFT JOIN cockpit_score_event e ON s.slot_id=e.slot_id
      AND e.student_id=? AND e.occurred_at<=? AND e.recorded_at<=?
    WHERE s.subject=? AND s.paper=coalesce(?,(SELECT min(paper) FROM cockpit_slot WHERE subject=?))
    ORDER BY s.question_no,s.part,e.occurred_at DESC,e.seq DESC`,
    l.sid,l.startAt,l.startAt,l.subject,paper,l.subject);
  const state=paper?(await scoreSources(c,l.sid,l.startAt+1)).get(sourceKey(l.sid,l.subject)):null;
  const first=summarizePaper(rows,paper,state).targets[0];
  if(!first)return null;
  const {reason,...target}=first;
  return target;
}

export async function snapshot(c,l) {
  const saved=await c.one(`SELECT summary_json FROM cockpit_command WHERE operation='lesson-start' AND entity_key=?
    ORDER BY created_at LIMIT 1`,l.lessonKey);
  if (saved) {
    const s=JSON.parse(saved.summary_json);
    check(s.sid===l.sid && s.subject===l.subject && s.teacherId===l.teacherId &&
      s.bookingVersion===l.bookingVersion,409,'BOOKING_CHANGED');
    return s;
  }
  const wrong=await c.all(`SELECT x.case_id caseId,x.wrong_key wrongKey,x.task_id taskId
    FROM cockpit_correction x JOIN cockpit_task t USING(task_id)
    JOIN cockpit_v_correction v ON x.case_id=v.case_id
    WHERE t.student_id=? AND t.subject=? AND x.red_at<=? AND (v.closed=0 OR EXISTS
      (SELECT 1 FROM cockpit_variant q WHERE q.case_id=x.case_id AND q.completed_at>?))
    ORDER BY x.case_id`,l.sid,l.subject,l.startAt,l.startAt);
  return {...l,recommended:await recommendation(c,l),wrong,snapshotSource:'as_of_start'};
}

export async function freeze(c,l) {
  check(c.now>=l.startAt,409,'LESSON_NOT_STARTED');
  const s=await snapshot(c,l);
  const prior=await c.one("SELECT 1 FROM cockpit_command WHERE operation='lesson-start' AND entity_key=?",l.lessonKey);
  if (!prior) {
    s.snapshotSource=c.now<=l.endAt?'lesson_start':'reconstructed';
    c.change(`INSERT INTO cockpit_command(actor_id,request_key,operation,fingerprint,entity_key,
      result_version,summary_json,created_at) VALUES(?,?,'lesson-start',?,?,1,?,?)`,
      c.id,'lesson-start:'+l.lessonKey,l.bookingVersion,l.lessonKey,JSON.stringify(s),c.now);
  }
  return s;
}

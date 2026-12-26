import { TRAINING } from './art-training-calendar.mjs';
import { requireRoleStudent } from '../rbac-account-store.mjs';
import { teacherAssignmentExistsSql } from '../unified-account-store.mjs';
import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { normalizedSubjectNodeTitle } from './art-gaokao-weekly-pool.mjs';
import { reviewedBankQuestion } from './reviewed-curriculum.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';

const subjects = ['cn','math','en','hist','geo','politics'];
const policies = {
  basic: { dailyMedium:20, dailyMixed:10, weeklyMedium:30, weeklyMixed:10, threshold:80 },
  advanced: { dailyMedium:60, dailyMixed:30, weeklyMedium:60, weeklyMixed:30, threshold:90 }
};
const eligible = (id, subject) => Boolean(id && !String(id).startsWith('guest_course_') && subjects.includes(subject));
const parse = (s, fallback = []) => { try { return JSON.parse(s) ?? fallback; } catch { return fallback; } };
const fail = (status,code,message) => {throw Object.assign(new Error(message), {status,code});};
const read = async stmt => (await stmt.all()).results || [];
const spec = row => {
  const level = row?.level || 'basic';
  return { level, configured:Boolean(row), label:row ? level==='advanced'?'进阶拔高档':'基础筑基档' : '沿用原计划',
    version:row?.version || 0, autoPromote:Boolean(row?.auto_promote), locked:Boolean(row?.locked),
    effectiveOn:row?.effective_on || null, policy:policies[level] };
};

export async function subjectLevels(db, studentId, asOf=defaultTodayShanghaiIso()) {
  if (!eligible(studentId,'cn')) return {};
  try {
    const rows = await read(db.prepare(`SELECT subject_key,level,version,auto_promote,locked,effective_on
      FROM art_subject_levels WHERE student_id=? AND effective_on<=? ORDER BY version`).bind(studentId,asOf));
    return Object.fromEntries(rows.map(row=>[row.subject_key,spec(row)]));
  } catch(error) {
    if (/no such table: (?:main\.)?art_subject_levels\b/i.test(error.message)) return {};
    throw error;
  }
}

export async function getSubjectLevel(db,studentId,subjectKey,asOf=defaultTodayShanghaiIso()) {
  return eligible(studentId,subjectKey) ? (await subjectLevels(db,studentId,asOf))[subjectKey] || spec() : spec();
}

// Official initial tests of this exact basic-level version, never practice, self-grading, re-tests or previous tiers.
const eligibleScores = `SELECT exam_id,week_index AS week,json_extract(result_json,'$.points') points,
  json_extract(result_json,'$.total') total,status,json_extract(result_json,'$.pendingCount') pending
  FROM art_weekly_exams WHERE student_id=? AND subject_key=? AND practice=0 AND attempt_count=1
    AND based_on_exam_id IS NULL AND status IN ('graded','awaiting_review')
    AND json_extract(question_snapshot_json,'$[0].levelPolicy.version')=?
    AND json_extract(question_snapshot_json,'$[0].levelPolicy.level')='basic'
    AND coalesce(json_extract(result_json,'$.selfAssessed'),0)=0
  ORDER BY week_index DESC LIMIT 2`;

export async function teacherSubjectLevel(db,actor,input,update=false,today=defaultTodayShanghaiIso()) {
  const {studentId,subjectKey}=input || {};
  if (!eligible(studentId,subjectKey)) fail(422,'invalid_subject','请选择学员与六科之一。');
  if (!actor?.sessionAccount || actor.shared || actor.trial || actor.role!=='teacher') fail(403,'teacher_required','请使用已分配任课科目的教师账号。');
  await requireRoleStudent(db,actor,studentId,'teacher',subjectKey);
  let current=await getSubjectLevel(db,studentId,subjectKey,today);
  let evidence=current.configured && current.level==='basic' ?
    await read(db.prepare(eligibleScores).bind(studentId,subjectKey,current.version)) : [];
  if (update) {
    if (!Object.hasOwn(policies,input.level) || !Number.isSafeInteger(input.version) || input.version<0 ||
        (input.locked!==undefined && typeof input.locked!=='boolean') ||
        (input.autoPromote!==undefined && typeof input.autoPromote!=='boolean') ||
        (input.reason!==undefined && (typeof input.reason!=='string' || input.reason.length>300))) {
      fail(422,'invalid_level','请核对档位、版本号与调整依据。');
    }
    if (current.version!==input.version) fail(409,'stale_level','档位已变更，请重新打开后核对。');
    const changed=await db.prepare(`INSERT INTO art_subject_levels
      (student_id,subject_key,version,level,prior_level,auto_promote,locked,effective_on,recorded_at,teacher_id,reason,origin,evidence_json)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,'teacher',?
      WHERE COALESCE((SELECT MAX(version) FROM art_subject_levels WHERE student_id=? AND subject_key=?),0)=?
        AND ${teacherAssignmentExistsSql('?','?')} ON CONFLICT DO NOTHING`)
      .bind(studentId,subjectKey,current.version+1,input.level,current.configured?current.level:null,
        Number(input.autoPromote??current.autoPromote),Number(input.locked??current.locked),today,new Date().toISOString(),
        actor.accountId,input.reason?.trim() || '教师设置',JSON.stringify(evidence),studentId,subjectKey,current.version,
        actor.accountId,studentId,subjectKey).run();
    if (!changed.meta?.changes) fail(409,'stale_level','档位或授课权限已变更，请重新打开后核对。');
    current=await getSubjectLevel(db,studentId,subjectKey,today);
    evidence=[];
  }
  const suggested=current.level==='basic' && !current.locked && evidence.length===2 &&
    evidence.every(row=>row.status==='graded' && row.pending===0 && row.total>=5 && row.points*10>=9*row.total);
  return {ok:true,studentId,subjectKey,...current,suggested,evidence};
}

// All side effects use the same grade token, in the same batch as the official score.
export function levelGradeEffects(db,exam,result,token,allowPromotion=false) {
  const policy=result.levelPolicy;
  if (!policy) return [];
  if (exam.practice) {
    if (!exam.based_on_exam_id || result.selfAssessed || result.pendingCount) return [];
    return [db.prepare(`UPDATE art_weekly_level_reviews SET cleared_at=(SELECT graded_at FROM art_weekly_exams WHERE write_token=?),
      cleared_by_exam=? WHERE student_id=? AND subject_key=? AND exam_id=(
        SELECT exam_id FROM art_weekly_exams o WHERE o.student_id=art_weekly_level_reviews.student_id
          AND o.subject_key=art_weekly_level_reviews.subject_key AND o.week_index=? AND o.practice=0) AND cleared_at IS NULL
        AND EXISTS (SELECT 1 FROM art_weekly_exams e, json_each(e.result_json,'$.items') j
          WHERE e.write_token=? AND e.status='graded' AND e.practice=1 AND date(e.started_at,'+8 hours')>=due_on
            AND j.value->>'$.id'=item_id AND j.value->>'$.sourceType'=source_type AND j.value->>'$.correct'=1
            AND j.value->>'$.id' IN (SELECT value FROM json_each(e.attempt_items_json)))`)
      .bind(token,exam.exam_id,exam.student_id,exam.subject_key,exam.week_index,token)];
  }
  const effects=[
    db.prepare(`INSERT INTO art_weekly_level_items
      (exam_id,student_id,week_index,subject_key,item_id,source_type,node_id,correct,points,earned,graded_at)
      SELECT e.exam_id,e.student_id,e.week_index,e.subject_key,j.value->>'$.id','qbank',j.value->>'$.nodeId',
        j.value->>'$.correct',j.value->>'$.points',j.value->>'$.earned',e.graded_at
      FROM art_weekly_exams e,json_each(e.result_json,'$.items') j
      WHERE e.write_token=? AND e.status='graded' AND e.practice=0 AND j.value->>'$.sourceType'='qbank'
      ON CONFLICT DO NOTHING`).bind(token),
    db.prepare(`INSERT INTO art_weekly_level_reviews(student_id,subject_key,exam_id,item_id,source_type,due_on,priority)
      SELECT e.student_id,e.subject_key,e.exam_id,j.value->>'$.id',j.value->>'$.sourceType',
        date(e.graded_at,'+8 hours','+1 day'),CASE WHEN e.result_json->>'$.metTarget'=1 THEN 0 ELSE 1 END
      FROM art_weekly_exams e,json_each(e.result_json,'$.items') j
      WHERE e.write_token=? AND e.status='graded' AND e.practice=0
        AND j.value->>'$.graded'=1 AND j.value->>'$.earned'<j.value->>'$.points'
      ON CONFLICT DO NOTHING`).bind(token)
  ];
  if (allowPromotion && policy.level==='basic') {
    effects.push(db.prepare(`WITH scores AS (${eligibleScores})
      INSERT INTO art_subject_levels
        (student_id,subject_key,version,level,prior_level,auto_promote,locked,effective_on,recorded_at,teacher_id,reason,origin,evidence_json)
      SELECT a.student_id,a.subject_key,a.version+1,'advanced','basic',1,0,date(e.graded_at,'+8 hours'),e.graded_at,
        a.teacher_id,'连续两次正式首测达到九成，每次至少五题','automatic',
        (SELECT json_group_array(json_object('week',week,'points',points,'total',total,'exam_id',exam_id)) FROM scores)
      FROM art_subject_levels a JOIN art_weekly_exams e USING(student_id,subject_key)
      WHERE e.write_token=? AND e.status='graded' AND e.practice=0 AND a.version=? AND a.level='basic'
        AND a.auto_promote=1 AND a.locked=0 AND (SELECT COUNT(*) FROM scores WHERE status='graded' AND pending=0
          AND total>=5 AND points*10>=9*total)=2 AND e.exam_id IN (SELECT exam_id FROM scores)
        AND NOT EXISTS(SELECT 1 FROM art_subject_levels newer WHERE newer.student_id=a.student_id
          AND newer.subject_key=a.subject_key AND newer.version>a.version)
      ON CONFLICT DO NOTHING`).bind(exam.student_id,exam.subject_key,policy.version,token,policy.version));
  }
  return effects;
}

export async function pendingWeekly(db,studentId) {
  if(!eligible(studentId,'cn')) return [];
  try {
    return await read(db.prepare(`SELECT exam_id,count(*) AS count,max(priority) priority,min(due_on) AS due
      FROM art_weekly_level_reviews WHERE student_id=? AND cleared_at IS NULL GROUP BY exam_id`).bind(studentId));
  } catch(error) {
    if (/no such table: (?:main\.)?art_weekly_level_reviews\b/i.test(error.message)) return [];
    throw error;
  }
}


// Only explicit, same-subject keys or unambiguous catalog titles may expand the learned scope.
async function catalog(db,studentId,subjectKey,start,end) {
  const known=await read(db.prepare("SELECT node_id,title FROM manual_nodes WHERE stage='senior' AND subject_key=? AND node_level=3").bind(subjectKey));
  const ids=new Set(known.map(row=>row.node_id)), names=new Map();
  for(const row of known) {
    const s=normalizedSubjectNodeTitle(row.title);
    if (s.length>=3) names.set(s,names.has(s)?null:row.node_id);
  }
  const resolve=(nodeId,title)=>{
    if (nodeId) return ids.has(nodeId)?nodeId:null;
    return String(title || '').split(' · ').reverse().map(t=>names.get(normalizedSubjectNodeTitle(t))).find(Boolean) || null;
  };
  const tags=await read(db.prepare(`SELECT source_type,item_id,difficulty,mixed,node_ids_json FROM art_subject_question_tags
    WHERE subject_key=? AND approved=1`).bind(subjectKey));
  const annotations=new Map(tags.map(row=>[row.source_type+':'+row.item_id,row]));
  const decorate=(q,raw={})=>{
    const tag=annotations.get(q.sourceType+':'+q.id);
    const linked=tag ? parse(tag.node_ids_json) : raw.nodeIds || raw.manualNodeIds || [];
    if (!Array.isArray(linked) || linked.some(id=>!ids.has(id))) return null;
    const first=resolve(q.nodeId || raw.manualNodeId || raw.manual_node_id || raw.nodeId, q.module);
    const nodeIds=[...new Set([first,...linked].filter(Boolean))];
    const difficulty=tag?.difficulty || raw.difficulty || '';
    const medium=/^(?:medium|hard|advanced|中等|中档|压轴|较难|困难|难|提高|拔高|综合)$/iu.test(difficulty);
    return {...q,nodeId:nodeIds[0] || null,nodeIds,medium,knownDifficulty:medium || /^(?:basic|easy|基础|容易|简单)$/iu.test(difficulty),
      mixed:nodeIds.length>1 || Boolean(tag?.mixed || raw.mixed===true || raw.comprehensive===true)};
  };
  let taught=[];
  try {
    taught=await read(db.prepare(`SELECT point_id,lesson_date FROM art_taught_points
      WHERE student_id=? AND subject_key=? AND lesson_date BETWEEN ? AND ? ORDER BY lesson_date DESC,created_at DESC`)
      .bind(studentId,subjectKey,start,end));
  } catch(error) {
    if (!/no such table: (?:main\.)?art_taught_points\b/i.test(error.message)) throw error;
  }
  return {decorate, taught:taught.filter(row=>ids.has(row.point_id))};
}

const unsafeText = /(?:【(?:参考)?答案】|(?:参考|标准)?答案\s*[:：]|解析\s*[:：]|如图|见图|下图|如表|下表|下列材料|上述材料|上文|听录音|听力|\{\{image|<\/?[a-z!]|data:image|https?:\/\/)/iu;
async function bank(db,subjectKey,nodes,decorate) {
  if (!nodes.size) return [];
  const rows=await read(db.prepare(`SELECT q_id,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,
      analysis_text,is_variant,semantic_sig FROM question_bank WHERE stage='senior' AND subject_key=?
      AND review_status IN ('approved','verified') AND COALESCE(diagram_svg,'')='' AND COALESCE(image_url,'')=''
      AND COALESCE(listening_audio_url,'')='' AND manual_node_id IN (SELECT value FROM json_each(?))
      AND length(stem_text)<=4000 AND length(answer_text)<=128 AND length(analysis_text)<=6000
      ORDER BY is_variant DESC,q_id LIMIT 300`).bind(subjectKey,JSON.stringify([...nodes.keys()])));
  const output=[];
  for(let row of rows) {
    row=reviewedBankQuestion(row);
    if(!/^[A-Za-z0-9_.:-]{1,120}$/u.test(row.q_id) || !row.stem_text.trim() || !row.answer_text.trim()) continue;
    const choices=parse(row.options_json);
    if (!Array.isArray(choices) || choices.length>8) continue;
    const options=choices.map((item,i)=>{
      const key=String.fromCharCode(65+i);
      const value=typeof item==='string'?item:item?.text;
      if (!value?.trim?.() || (item?.key && item.key!==key)) return '';
      return /^[A-H][.、．\s]/u.test(value) ? value : key+'. '+value;
    });
    if(options.some(o=>!o) || unsafeText.test([row.stem_text,...options].join('\n')) || row.stem_text.includes('{{blank}}')) continue;
    const choice=options.length>=2 && /^[A-H]+$/.test(row.answer_text.trim()) &&
      [...row.answer_text.trim()].every(k=>k.charCodeAt(0)-65<options.length);
    if (!choice && (options.length || !/填空|默写|^fill$|^blank$/i.test(row.question_type))) continue;
    const anchor=nodes.get(row.manual_node_id);
    const q=decorate({id:row.q_id,nodeId:row.manual_node_id,sourceType:'qbank',sourceDate:anchor.sourceDate,
      sourceDay:anchor.sourceDay,stem:row.stem_text,options,images:[],solutionImages:[],blankCount:0,
      gradingMode:choice?'choice':'exact',expected:row.answer_text.trim(),analysis:row.analysis_text,module:'同考点训练',
      teacherContent:row.answer_text,variant:Boolean(row.is_variant)},row);
    if (q && q.nodeIds.every(id=>nodes.has(id))) output.push(q);
  }
  return output;
}

export function pickLevelItems(candidates,level,kind,limit,priorities=[],taught=[]) {
  const mediumTarget=level.policy[kind+'Medium'], mixedTarget=level.policy[kind+'Mixed'];
  const seen=new Set(),stems=new Set();
  const pool=candidates.filter(Boolean).filter(q=>{
    const stem=(q.stem+JSON.stringify(q.options)).replace(/\s/g,'')+JSON.stringify(q.images);
    if(seen.has(q.id) || stems.has(stem)) return false;
    seen.add(q.id);stems.add(stem);return true;
  });
  const total=Math.min(limit,pool.length), items=[];
  const preferred=new Map(taught.map((r,i)=>[r.point_id,taught.length-i]).reverse());
  function take(q) {items.push(q);pool.splice(pool.indexOf(q),1);}
  for (const draft of priorities) {
    if(items.length===total) break;
    const q=pool.find(c=>draft.question_id&&c.id===draft.question_id) || pool.find(c=>draft.point_id && c.nodeIds.includes(draft.point_id));
    if (q) {q.draftId=draft.id;take(q);}
  }
  const count=field=>items.filter(q=>q[field]).length;
  while(items.length<total) {
    const wantMixed=count('mixed')<Math.round(total*mixedTarget/100);
    const wantMedium=count('medium')<Math.round(total*mediumTarget/100);
    const score=q=> (q.mixed===wantMixed?100:0)+(q.medium===wantMedium?150:0)+
      (q.knownDifficulty?15:0)+(q.variant && level.level==='advanced'?12:0)+
      (q.sourceType!=='qbank'?10:0)+(q.gradingMode!=='rubric'?3:0)+
      Math.min(25,Math.max(0,...q.nodeIds.map(n=>preferred.get(n)||0))*5);
    take(pool.reduce((best,q)=>score(q)>score(best)?q:best));
  }
  const levelPolicy={level:level.level,label:level.label,version:level.version,threshold:level.policy.threshold,
    mediumTarget,mixedTarget,mediumCount:count('medium'),mixedCount:count('mixed'),total,requested:limit,
    unclassified:total-count('knownDifficulty')};
  return {items,levelPolicy};
}

export async function levelWeekly(db,studentId,target,cycle,level,candidates) {
  const subject=target.subjectKey,start=target.startDate,end=cycle.today<target.weeklyDate?cycle.today:target.weeklyDate;
  const {decorate,taught}=await catalog(db,studentId,subject,start,end);
  // Each item has to have a real study mark, submitted worksheet or a dated lesson, not simply be due.
  const evidence=await read(db.prepare(`SELECT course,day_index,item_id FROM art_study_marks
      WHERE student_id=?1 AND subject_key=?2 AND course IN ('100d','120d') AND date(learned_at,'+8 hours') BETWEEN ?3 AND ?4
    UNION SELECT '100d',day_index,NULL FROM art_100d_progress
      WHERE student_id=?1 AND subject_key=?2 AND graded_on BETWEEN ?3 AND ?4
    UNION SELECT '100d',day_index,NULL FROM art_100d_review_progress
      WHERE student_id=?1 AND subject_key=?2 AND graded_on BETWEEN ?3 AND ?4
    UNION SELECT '120d',day_index,NULL FROM art_120d_progress
      WHERE student_id=?1 AND subject_key=?2 AND graded_on BETWEEN ?3 AND ?4
    UNION SELECT course,day_index,i.value FROM art_quiz_attempts a,json_each(a.item_ids_json) i
      WHERE a.student_id=?1 AND a.subject_key=?2 AND a.state='submitted' AND date(a.submitted_at,'+8 hours') BETWEEN ?3 AND ?4
        AND COALESCE(json_extract(a.result_json,'$.short'),0)=0`).bind(studentId,subject,start,end));
  const nodes=new Map(), studied=[];
  for (const row of taught) nodes.set(row.point_id,{sourceDay:target.firstDay,sourceDate:row.lesson_date});
  for (const {question,source} of candidates) {
    const q=decorate(question,source);
    if(!q) continue;
    if (evidence.some(e=>e.course===q.sourceType && e.day_index===q.sourceDay && (!e.item_id || e.item_id===q.id))) {
      studied.push(q);
      for(const id of q.nodeIds) nodes.set(id,q);
    }
  }
  let priorities=[];
  try {
    priorities=await read(db.prepare(`SELECT d.id,d.question_id,d.point_id FROM art_assignment_drafts d
      WHERE d.student_id=? AND d.subject_key=? AND d.target='weekly' AND COALESCE(d.consumed_by,'')=''
        AND EXISTS (SELECT 1 FROM teacher_student_assignments l
          JOIN users u ON u.id=l.student_id AND u.role='student' AND u.status='active'
          JOIN users a ON a.id=l.teacher_id AND a.role='teacher' AND a.status='active'
          WHERE u.student_id=d.student_id AND a.id=d.teacher_id AND l.subject_key=d.subject_key AND l.status='active')
      ORDER BY d.created_at,d.id`)
      .bind(studentId,subject));
  } catch(error) {
    if (!/no such table: (?:main\.)?art_assignment_drafts\b/i.test(error.message)) throw error;
  }
  const extras=await bank(db,subject,nodes,decorate);
  const selected=pickLevelItems([...studied,...extras],level,'weekly',10,priorities,taught);
  if (selected.items.length) selected.items[0].levelPolicy=selected.levelPolicy;
  return selected.items;
}

// Consume only a teacher's candidates actually present on the committed official paper.
export function draftEffects(db,studentId,target,id,questions) {
  const ids=questions.map(q=>q.draftId).filter(Boolean);
  if (!ids.length) return [];
  return [db.prepare(`UPDATE art_assignment_drafts SET consumed_by=? WHERE student_id=? AND subject_key=?
    AND target='weekly' AND COALESCE(consumed_by,'')='' AND id IN (SELECT value FROM json_each(?))
    AND EXISTS (SELECT 1 FROM art_weekly_exams WHERE exam_id=? AND practice=0)`)
    .bind(id,studentId,target.subjectKey,JSON.stringify(ids),id)];
}


// Separate daily extension: opening never mutates an issued official paper, its total, order or score.
export async function dailyVariants(db,studentId,input,today,verifyDatabase=()=>db,lessonDate=today) {
  const {dayIndex,subjectKey}=input;
  if (!eligible(studentId,subjectKey)) fail(403,'variant_scope','本学科未开放分层加练。');
  await rejectOtherArtQuiz(db,studentId,'',today);
  const existing=()=>db.prepare('SELECT * FROM art_daily_variants WHERE student_id=? AND subject_key=? AND day_index=?')
    .bind(studentId,subjectKey,dayIndex).first();
  let record=await existing();
  if(!record && !input.attemptId) {
    const level=await getSubjectLevel(db,studentId,subjectKey,today);
    if(!level.configured) fail(409,'level_not_set','当前科目沿用原计划。');
    const {decorate,taught}=await catalog(db,studentId,subjectKey,lessonDate,lessonDate);
    const source=await read(db.prepare(`SELECT q.question_id,q.module,q.source FROM ${TRAINING} q
      WHERE q.subject_key=?2 AND q.training_day=?3 AND
       (EXISTS (SELECT 1 FROM art_120d_progress p WHERE p.student_id=?1 AND p.day_index=q.training_day AND p.subject_key=q.subject_key)
        OR EXISTS (SELECT 1 FROM art_study_marks m WHERE m.student_id=?1 AND m.course='120d' AND m.subject_key=q.subject_key
          AND m.day_index=q.training_day AND m.item_id=q.question_id)) ORDER BY q.sequence`).bind(studentId,subjectKey,dayIndex));
    const nodes=new Map();
    for(const row of source) {
      const q=decorate({id:row.question_id,module:row.module,sourceType:'120d'},parse(row.source,{}));
      for(const nodeId of q?.nodeIds || []) nodes.set(nodeId,{sourceDay:dayIndex,sourceDate:today});
    }
    for(const row of taught) nodes.set(row.point_id,{sourceDay:dayIndex,sourceDate:row.lesson_date});
    const candidates=await bank(db,subjectKey,nodes,decorate);
    if(!candidates.length) fail(409,'variant_unavailable',nodes.size?'已学范围内暂缺已审的同考点加练题，保留原训练。':
      '请先完成本日学习标记或训练。若已完成，待老师核对本课关联考点。');
    const snapshot=pickLevelItems(candidates,level,'daily',5,[],taught);
    await db.prepare(`INSERT INTO art_daily_variants(student_id,subject_key,day_index,attempt_id,created_at,snapshot_json)
      SELECT ?,?,?,?,?,? WHERE (SELECT MAX(version) FROM art_subject_levels WHERE student_id=? AND subject_key=?)=?
      ON CONFLICT DO NOTHING`)
      .bind(studentId,subjectKey,dayIndex,crypto.randomUUID(),new Date().toISOString(),JSON.stringify(snapshot),studentId,subjectKey,level.version).run();
    record=await existing();
  }
  if (!record || (input.attemptId && input.attemptId!==record.attempt_id)) fail(409,'variant_changed','练习已变更，请重新读取。');
  const {items,levelPolicy}=JSON.parse(record.snapshot_json);
  if (input.answers!==undefined) {
    if(input.attemptId!==record.attempt_id || !input.answers || typeof input.answers!=='object' || Array.isArray(input.answers) ||
      Object.keys(input.answers).length!==items.length || items.some(q=>!Object.hasOwn(input.answers,q.id) ||
      typeof input.answers[q.id]!=='string' || !input.answers[q.id].trim() || input.answers[q.id].length>512)) {
      fail(422,'variant_input','请填写本组全部题目。');
    }
    const result=items.map(q=>{
      const submitted=input.answers[q.id].trim();
      const {correct}=gradeAnswerSmart(submitted,q.expected,{subject:subjectKey,
        questionType:q.gradingMode==='choice'?'选择':'填空',choice:q.gradingMode==='choice',prompt:q.stem});
      return {id:q.id,submitted,correct,expected:q.expected,analysis:q.analysis};
    });
    const json=JSON.stringify({items:result,total:result.length,correct:result.filter(r=>r.correct).length});
    if(!record.result_json) {
      await db.prepare(`UPDATE art_daily_variants SET result_json=?,submitted_at=? WHERE student_id=? AND attempt_id=?
        AND result_json IS NULL`).bind(json,new Date().toISOString(),studentId,record.attempt_id).run();
      record=await existing();
    }
    if(record?.result_json!==json) fail(409,'variant_conflict','本组已有另一份提交，请重新打开结果。');
  }
  await rejectOtherArtQuiz(verifyDatabase(),studentId,'',today);
  return {attemptId:record.attempt_id,levelPolicy,items:items.map(({id,stem,options,gradingMode})=>({id,stem,options,gradingMode})),
    result:parse(record.result_json,null)?.items || null};
}

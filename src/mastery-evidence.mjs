import { accuracyLight } from './accuracy-light.mjs';
import { findManualNodeById } from '../manual-catalog.mjs';

export const evidenceSchema = `CREATE TABLE IF NOT EXISTS mastery_evidence(
  student_id TEXT NOT NULL,source_id TEXT NOT NULL,node_id TEXT NOT NULL,subject_key TEXT NOT NULL,stage TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('screen','self','classroom','independent','practice')),
  recorded_at TEXT NOT NULL,verified_by TEXT NOT NULL,sample_size INTEGER NOT NULL,numerator REAL NOT NULL,
  denominator REAL NOT NULL,retest_status TEXT NOT NULL,source TEXT NOT NULL,items_json TEXT NOT NULL CHECK(json_valid(items_json)),
  PRIMARY KEY(student_id,source_id,node_id)
)`;
export const shanghaiDay = instant => new Date(Date.parse(instant)+28800000).toISOString().slice(0,10);
const labels = {screen:'初筛',self:'当堂自评',classroom:'教师课堂验收',independent:'隔日独立闭卷',practice:'当堂练习'};
const tableMissing = error => /no such table: (?:main\.)?(mastery_evidence|student_first_practice|enrollment_quick_assessments|art_quiz_attempts|teacher_lesson_closures|teacher_classroom_assessments)/i.test(error.message);

export async function ensureEvidence(db) {
  await db.prepare(evidenceSchema).run();
}

export function classifyEvidence(record) {
  const n=Number(record.numerator),d=Number(record.denominator);
  const light=d>0 ? accuracyLight(n,d) : 'gray';
  const items=record.items || [];
  const title=findManualNodeById(record.nodeId)?.title || record.topic || record.nodeId;
  const stamp=record.recordedAt?.includes(' ') ? record.recordedAt.replace(' ','T')+'Z' : record.recordedAt;
  const independent=record.kind==='independent' && record.retestStatus==='delayed' && record.source!=='学生自评';
  const certain=items.length===record.sampleSize && items.length>0 &&
    items.every(i=>i.id && typeof i.correct==='boolean' && !i.unsure && !i.carriedForward && i.novel===true);
  const stable=Boolean(independent && certain && light==='green' && record.sampleSize>=2 &&
    d===items.length && n===items.filter(item=>item.correct).length &&
    new Set(items.map(item=>item.id)).size===items.length);
  const status=record.kind==='self' ? '待复核' : stable ? '已通过隔日复测' :
    items.some(i=>i.unsure) ? '含不确定作答' : independent && light!=='green' ? '复测未通过' :
    independent && record.sampleSize<2 ? '样本不足，需再测' : record.retestStatus==='due' ? '已安排复测' : '待独立复测';
  return { ...record,recordedAt:stamp,title,light,stable,status,
    label:labels[record.kind]+(stable || record.kind==='screen' && light==='green' && certain && !items.some(i=>i.unsure) ? '通过' : '') };
}

// Restrict the write to the fresh submission's commit token. The insert belongs to
// the same D1 batch as the graded attempt, including duplicate and race handling.
export function evidenceWrite(db, studentId, events, guard) {
  return db.prepare(`INSERT INTO mastery_evidence
    (student_id,source_id,node_id,subject_key,stage,kind,recorded_at,verified_by,sample_size,numerator,denominator,retest_status,source,items_json)
    SELECT ?,v.value->>'$.sourceId',v.value->>'$.nodeId',v.value->>'$.subjectKey',v.value->>'$.stage',v.value->>'$.kind',
      v.value->>'$.recordedAt',v.value->>'$.verifiedBy',v.value->>'$.sampleSize',v.value->>'$.numerator',
      v.value->>'$.denominator',v.value->>'$.retestStatus',v.value->>'$.source',json_extract(v.value,'$.items')
      FROM json_each(?) v WHERE ${guard.sql}
      ON CONFLICT(student_id,source_id,node_id) DO NOTHING`)
    .bind(studentId,JSON.stringify(events),...guard.args);
}

export function classroomEvents(teacherId, sourceId, lesson, outcomes, time) {
  return outcomes.map(node=>{
    const items = (node.questions || []).map(q=>({id:q.qId,score:q.score,max:100}));
    return {sourceId,nodeId:node.nodeId,subjectKey:lesson.subject,stage:lesson.stage,kind:'classroom',recordedAt:time,
      verifiedBy:teacherId,sampleSize:items.length,numerator:items.reduce((n,q)=>n+q.score,0),denominator:items.length*100,
      retestStatus:node.nextLight==='yellow'?'due':'waiting',source:'教师复核',items};
  });
}

export function qbankEvents(input,grades,recordedAt) {
  const group=new Map();
  for (const q of grades) {
    const given=input.answers?.find(a=>a.questionId===q.q_id);
    const self=['self_check','offline_self_check'].includes(q.grading_method);
    const id=(self?'self:':'online:')+q.manual_node_id;
    if (!q.manual_node_id) continue;
    if (!group.has(id)) group.set(id,{sourceId:'qb:'+input.submissionId+':'+(self?'self':'online'),
      nodeId:q.manual_node_id,subjectKey:q.subject_key,stage:q.stage,kind:self?'self':'practice',
      recordedAt,verifiedBy:self?'本人':'系统',sampleSize:0,numerator:0,denominator:0,source:self?'学生自评':'自动核验',
      retestStatus:self?'pending':'waiting',items:[]});
    const event=group.get(id);
    event.items.push({id:q.q_id,prompt:q.stem_text?.slice(0,900),given:given?.answer || given?.selfCheck ||
      (q.is_correct===0?'纸卷标错':'尚未核对'), correct:q.is_correct==null?null:!!q.is_correct,
      unsure:given?.unsure===true,novel:false});
    event.sampleSize++;
    if (q.is_correct!=null && !self) {event.numerator+=Number(q.is_correct);event.denominator++;}
  }
  return [...group.values()];
}

async function optional(db,sql,...args) {
  try { return (await db.prepare(sql).bind(...args).all()).results || []; }
  catch (e) {if (tableMissing(e)) return [];throw e;}
}

function firstPracticeEvents(rows) {
  const events=[];
  for (const row of rows) {
    const report=JSON.parse(row.report_json);
    const seen=new Set(report.questionIds || []);
    for (const node of report.topics || []) {
      const items=report.evidence.filter(a=>a.nodeId===node).map(q=>({id:q.questionId,correct:q.correct,given:q.given,unsure:q.unsure,novel:true}));
      const scored=items.filter(q=>q.correct!=null && !q.unsure);
      events.push({sourceId:row.assessment_id+':screen',nodeId:node,topic:report.evidence.find(a=>a.nodeId===node)?.topic,
        subjectKey:row.subject_key,kind:'screen',recordedAt:row.submitted_at,verifiedBy:'系统',sampleSize:items.length,
        numerator:scored.filter(a=>a.correct).length,denominator:scored.length,retestStatus:'waiting',source:'自动核验',items});
    }
    const attempts=JSON.parse(row.answers_json);
    for (const [i,a] of attempts.entries()) {
      const delay=i>0 && a.date>attempts[0].date;
      const groups=new Map();
      for (const item of a.items) {
        const arr=groups.get(item.nodeId)||[];
        arr.push({...item,novel:!seen.has(item.id)});seen.add(item.id);groups.set(item.nodeId,arr);
      }
      for (const [node,items] of groups) events.push({sourceId:row.assessment_id+':'+i,nodeId:node,
        topic:report.evidence.find(q=>q.nodeId===node)?.topic,subjectKey:row.subject_key,kind:delay?'independent':'practice',
        recordedAt:a.at || a.date+'T12:00:00+08:00',verifiedBy:'系统',sampleSize:items.length,
        numerator:items.filter(q=>q.correct===true).length,denominator:items.filter(q=>q.correct!=null).length,
        retestStatus:delay?'delayed':'due',source:'自动核验',items});
    }
  }
  return events;
}

export async function readEvidence(db,studentId,{stage,allowedSubjects}={}) {
  const [records,screenings,art]=await Promise.all([
    optional(db,`SELECT * FROM mastery_evidence WHERE student_id=? ORDER BY recorded_at DESC LIMIT 300`,studentId),
    optional(db,`SELECT p.*,q.report_json,q.submitted_at FROM student_first_practice p
      JOIN enrollment_quick_assessments q USING(assessment_id) WHERE p.student_id=? ORDER BY p.updated_at DESC LIMIT 24`,studentId),
    optional(db,`SELECT attempt_id,day_index,course,subject_key,submitted_at,result_json FROM art_quiz_attempts
      WHERE student_id=? AND state='submitted' ORDER BY submitted_at DESC LIMIT 24`,studentId)
  ]);
  const events=records.filter(r=>!stage || r.stage===stage || (stage==='art_culture' && r.stage==='senior')).map(r=>({
    sourceId:r.source_id,nodeId:r.node_id,subjectKey:r.subject_key,kind:r.kind,recordedAt:r.recorded_at,
    verifiedBy:r.verified_by,source:r.source,sampleSize:r.sample_size,numerator:r.numerator,denominator:r.denominator,
    retestStatus:r.retest_status,items:JSON.parse(r.items_json)
  }));
  events.push(...firstPracticeEvents(screenings.filter(r=>!stage || r.track===stage || r.track==='art' && stage==='art_culture')));
  for (const row of art) {
    const result=JSON.parse(row.result_json);
    const items=(result.items || []).filter(q=>!q.carriedForward);
    for (const key of ['student','teacher','auto']) {
      const attempts=items.filter(q=>(q.reviewSource || 'auto')===key);
      if (!attempts.length) continue;
      const scored=key==='student'?[]:attempts.filter(q=>typeof q.correct==='boolean');
      events.push({nodeId:row.course+'-'+row.day_index+'-'+row.subject_key,sourceId:row.attempt_id+':'+key,
        subjectKey:row.subject_key,topic:'艺考第 '+row.day_index+' 天 · '+(row.course==='120d'?'基础训练':'背诵'),
        kind:key==='student'?'self':key==='teacher'?'classroom':'practice',
        source:key==='student'?'学生自评':key==='teacher'?'教师复核':'自动核验',
        verifiedBy:key==='student'?'本人':key==='teacher'?result.reviewedBy || '任课教师':'系统',
        recordedAt:result.reviewedAt || row.submitted_at,sampleSize:attempts.length,numerator:scored.filter(q=>q.correct).length,
        denominator:scored.length,retestStatus:'waiting',items:attempts.map(q=>({id:q.id,
          given:q.parts?.map(p=>p.submitted).join('、').slice(0,400),correct:q.correct,novel:false}))});
    }
  }
  const visible=events.filter(e=>!allowedSubjects || allowedSubjects.includes(e.subjectKey))
    .map(classifyEvidence).sort((a,b)=>Date.parse(b.recordedAt)-Date.parse(a.recordedAt));
  // A subsequent measured failure supersedes an earlier independent pass.
  const latest=new Map();
  for (const e of visible) {
    if (e.kind==='self' || !e.denominator || latest.has(e.nodeId)) continue;
    if (e.stable || e.light!=='green') latest.set(e.nodeId,e);
  }
  return {stableCount:[...latest.values()].filter(e=>e.stable).length,events:visible};
}

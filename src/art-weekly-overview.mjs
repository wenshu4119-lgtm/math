import { weeklyTrainingSQL } from './art-training-calendar.mjs';
import { addDaysIso } from '../art-sprint-engine.mjs';
import { artStudyDayAt, artStudyWeek, getArtCycle } from './art-study-cycle.mjs';
import { classroomLightForRate } from '../teacher-classroom-store.mjs';
import { courseTitle } from './reviewed-curriculum.mjs';

const alias = { physics:'phys',chemistry:'chem',biology:'bio' };
const rows = async statement => (await statement.all()).results;
export async function weeklyOverview(db,{studentId,subjects},today,historyPage=0,{summary=false}={}) {
  const cycle=await getArtCycle(db,studentId,today);
  const week=cycle.week;
  const query=`SELECT week_index week,subject_key subject,exam_id attemptId,status,practice,
    submitted_at submittedAt, result_json->>'$.metTarget' metTarget,
    json_extract(question_snapshot_json,'$[0].levelPolicy.threshold') threshold, result_json->>'$.points' points,result_json->>'$.total' total
    FROM art_weekly_exams WHERE student_id=? AND subject_key IN (SELECT value FROM json_each(?))
    AND status IN ('active','awaiting_review','graded')`;
  function withTarget(r){
    return {...r,passed:r.practice||r.status!=='graded'||!r.total?null:
      r.threshold!=null?(r.metTarget==null?null:Boolean(r.metTarget)):r.points*10>=r.total*9};
  }
  const order=' ORDER BY created_at DESC,rowid DESC';
  const keys=JSON.stringify(subjects);
  if(historyPage) {
    const records=await rows(db.prepare(query+order+' LIMIT 21 OFFSET ?').bind(studentId,keys,(historyPage-1)*20));
    return {page:historyPage,more:records.length>20,records:records.slice(0,20).map(withTarget)};
  }
  const records=await rows(db.prepare(query+" AND (week_index=? OR status='active')"+order).bind(studentId,keys,week));
  const active=records.find(row=>row.status==='active');
  const latest=new Map();
  for(const r of records) if(r.week===week&&!latest.has(r.subject+':'+r.practice))latest.set(r.subject+':'+r.practice,r);
  const formal=[...latest.values()].filter(r=>!r.practice);
  const graded=formal.filter(r=>r.status==='graded');
  const practice=[...latest.values()].filter(r=>r.practice && r.status==='graded');
  const sum=(rs,key)=>rs.reduce((n,r)=>n+Number(r[key]||0),0);
  const score=rs=>({passed:rs.filter(r=>withTarget(r).passed).length,count:rs.length,points:sum(rs,'points'),total:sum(rs,'total'),
    light:rs.length?classroomLightForRate(sum(rs,'points'),sum(rs,'total')):'gray'});
  const result={week,phase:cycle.phase,subjects:subjects.length,active,formal:score(graded),practice:score(practice),
    pending:formal.filter(r=>r.status==='awaiting_review').length,scope:[],guides:[]};
  if(summary)return result;
  if(cycle.phase!=='round1')return result;
  const w=artStudyWeek(cycle.startDate,week);
  const days=start=>JSON.stringify(Array.from({length:5},(_,i)=>addDaysIso(w.startDate,i))
    .filter(d=>d<=today).map(d=>artStudyDayAt(start,d)).filter(Boolean));
  // Count actual chapter / module labels, never equate one question to one concept.
  const a=days(cycle.start100d), b=days(cycle.start120d);
  const sourceSubjects=subjects.concat(Object.keys(alias).filter(k=>subjects.includes(alias[k])));
  const trainingDays=JSON.parse(b);
  const [cards,base]=await Promise.all([
    rows(db.prepare(`SELECT DISTINCT subject_key k,chapter label FROM art_100d_items WHERE day_index IN (SELECT value FROM json_each(?))
      UNION SELECT DISTINCT i.subject_key,i.chapter FROM art_100d_review_items r JOIN art_100d_items i USING(item_id)
      WHERE r.student_id=? AND r.day_index IN (SELECT value FROM json_each(?))`).bind(a,studentId,a)),
    trainingDays.length?rows(db.prepare(weeklyTrainingSQL(trainingDays)).bind(JSON.stringify(sourceSubjects),b)):[]]);
  const scope=new Map();
  for(const row of [...cards,...base]){
    const subject=alias[row.k]||row.k, title=courseTitle(row.label||'').trim();
    if(subjects.includes(subject)&&title)scope.set(subject+':'+title,{subject,title});
  }
  result.scope=[...scope.values()];
  // The JSON list contains only this week's authorized question keys. Keep it
  // outermost so SQLite cannot expand all approved guides for every question.
  result.guides=await rows(db.prepare(`SELECT DISTINCT q.subject_key subject,g.section_id id,s.title
    FROM json_each(?) chosen
    CROSS JOIN art_120d_questions q ON q.question_id=chosen.value
    CROSS JOIN art_120d_explanations e ON e.question_id=q.question_id
    CROSS JOIN json_each(e.linked_guides_json) link
    CROSS JOIN knowledge_textbook_lesson_guides g ON g.section_id=link.value->>'$.id'
    CROSS JOIN knowledge_textbook_sections s ON s.section_id=g.section_id
    CROSS JOIN knowledge_textbook_chapters c ON c.chapter_id=s.chapter_id
    CROSS JOIN knowledge_textbook_books book ON book.book_id=c.book_id
    WHERE g.review_status='approved'
    AND book.subject_key IN (q.subject_key,CASE q.subject_key WHEN 'physics' THEN 'phys' WHEN 'chemistry' THEN 'chem' WHEN 'biology' THEN 'bio' ELSE q.subject_key END)`)
    .bind(JSON.stringify(base.map(r=>r.question_id))))
    .then(list=>list.map(r=>({...r,subject:alias[r.subject]||r.subject})).filter(r=>subjects.includes(r.subject)))
    .catch(error=>{if(/no such table|no such column/.test(error.message))return null;throw error});
  if(result.guides){
    const sent=await rows(db.prepare(`SELECT v.subject_key subject,v.id,v.title,v.point_id,n.title AS pointTitle
      FROM art_material_deliveries d JOIN art_material_versions v ON v.id=d.material_id
      LEFT JOIN manual_nodes n ON n.node_id=v.point_id AND n.subject_key=v.subject_key
      WHERE d.student_id=? AND d.sent_at<>'' AND v.lesson_date BETWEEN ? AND ?`)
      .bind(studentId,w.startDate,[today,addDaysIso(w.startDate,4)].sort()[0]))
      .catch(e=>{if(/no such table/.test(e.message))return [];throw e});
    for(const r of sent){
      const subject=alias[r.subject]||r.subject;
      if(!subjects.includes(subject))continue;
      result.guides.push({subject,id:r.id,title:r.title});
      if(r.pointTitle)scope.set(subject+':'+r.pointTitle,{subject,title:r.pointTitle});
    }
    result.scope=[...scope.values()];
  }
  return result;
}


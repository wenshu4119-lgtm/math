// Admission exercises and their Word exports share the question bank with
// teacher deliveries. Only ids and prompt fingerprints are needed here.
const normalize=text=>String(text||'').normalize('NFKC').toLowerCase()
  .replace(/[\s\u200B-\u200D\uFEFF]/gu,'').replace(/[。？！!?]+$/u,'');
export const promptKey=q=>normalize(q?.stem_text);
async function optional(db,table,source,args){
  try{return (await db.prepare(source).bind(...args).all()).results||[];}
  catch(error){
    const m=String(error?.message||'').match(/no such table: (?:main\.)?(\w+)/i);
    if(m&&m[1]===table)return [];
    throw error;
  }
}

// A public response can be opened without the learner's account. Never choose
// a currently sealed classroom key for any anonymous admission exercise.
export async function reservedQuestions(db,student,ids){
  const list=JSON.stringify([...new Set(ids.filter(Boolean))]);
  if (list==='[]')return new Set();
  const deliveries=optional(db,'lesson_material_deliveries',`SELECT DISTINCT q.value id
    FROM lesson_material_deliveries d,json_each(d.question_ids) q
    WHERE (d.release_at IS NULL OR julianday(d.release_at)>julianday('now'))
      AND q.value IN (SELECT value FROM json_each(?))`,[list]);
  const variants=student?optional(db,'student_variant_reviews',`SELECT DISTINCT q.value id
    FROM student_variant_reviews v,json_each(v.packet_json,'$.ids') q
    WHERE v.student_id=? AND v.packet_json IS NOT NULL AND q.value IN (SELECT value FROM json_each(?))`,[student,list]):[];
  const blind=student?optional(db,'student_blind_mastery',`SELECT DISTINCT q.value id
    FROM student_blind_mastery b,json_each(b.question_ids_json) q
    WHERE b.student_id=? AND b.state='yellow' AND q.value IN (SELECT value FROM json_each(?))`,[student,list]):[];
  return new Set((await Promise.all([deliveries,variants,blind])).flat().map(row=>row.id));
}

export async function requireAvailable(db,student,ids){
  if((await reservedQuestions(db,student,ids)).size) {
    throw Object.assign(new Error('题目已用于未结束的验收，请重新打开练习。原进度会保留。'),
      {status:409,code:'question_reserved'});
  }
}

// Exclude both the original id and equivalent copies of the prompt. A repeat
// is useful for immediate correction but cannot establish delayed mastery.
export async function freshBankPrompts(db,row,topics,avoid){
  const filters=JSON.stringify(topics);
  const params=[row.student_id,filters];
  const [inRound,submitted,prior,assigned]=await Promise.all([
    db.prepare('SELECT q_id,stem_text FROM question_bank WHERE q_id IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(avoid)).all().then(r=>r.results||[]),
    row.student_id ? optional(db,'user_question_logs',`SELECT DISTINCT q.q_id,q.stem_text FROM user_question_logs l
      JOIN question_bank q ON q.q_id=l.question_id WHERE l.user_id=? AND q.manual_node_id IN (SELECT value FROM json_each(?))`,params):[],
    row.student_id ? optional(db,'student_first_practice',`WITH used AS (
      SELECT item.value->>'$.id' id FROM student_first_practice p,json_each(p.answers_json) a,json_each(a.value,'$.items') item
      WHERE p.student_id=? UNION SELECT i.value id FROM student_first_practice p
      JOIN enrollment_quick_assessments a USING(assessment_id),json_each(a.report_json,'$.questionIds') i WHERE p.student_id=?
    ) SELECT q.q_id,q.stem_text FROM used JOIN question_bank q ON q.q_id=used.id
      WHERE q.manual_node_id IN (SELECT value FROM json_each(?))`,[row.student_id,...params]):[],
    row.student_id ? optional(db,'lesson_material_deliveries',`SELECT DISTINCT q.q_id,q.stem_text
      FROM lesson_material_deliveries d,json_each(d.question_ids) i JOIN question_bank q ON q.q_id=i.value
      WHERE d.student_id=? AND q.manual_node_id IN (SELECT value FROM json_each(?))`,params):[]
  ]);
  const seen=new Set([...inRound,...prior,...submitted,...assigned].map(promptKey));
  return candidate=>{
    const key=promptKey(candidate);
    if(!key||seen.has(key))return false;
    seen.add(key);
    return true;
  };
}

export const flags=['desk','daily','signals','brief'];
const empty={desk:0,daily:0,signals:0,brief:0,minutes:null,version:0};
export async function rollout(db,sid){
  try{
    const {results}=await db.prepare(`SELECT student_id,desk,daily,signals,brief,minutes,version FROM cp_rollout
      WHERE student_id IN ('*',?)`).bind(sid).all();
    const defaults=results.find(x=>x.student_id==='*')||empty;
    return results.find(x=>x.student_id===sid)||{...defaults,version:0,inherited:true};
  }catch(e){
    if(/no such table.*cp_rollout/i.test(e.message+' '+e.cause?.message))return empty;
    throw e;
  }
}
export async function fiveDesk(db,sid){
  if(!(await rollout(db,sid)).desk)return false;
  if(!await db.prepare('SELECT 1 FROM cp_subject WHERE student_id=? LIMIT 1').bind(sid).first())return false;
  return !!await db.prepare(`SELECT 1 FROM art_100d_enrollments WHERE student_id=?
    UNION ALL SELECT 1 FROM art_120d_enrollments WHERE student_id=? LIMIT 1`).bind(sid,sid).first();
}


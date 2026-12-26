// Subscriptions grant course content, never permission to enter a new desk.
export const testAccount=/自动验收|临时验收|验收账号|测试(?:号|账号|学员|学生)|(?:^|[· _-])(?:test|demo|qa)(?:\b|\d)|虚构学员|演示学员|隔离样例|回归验收/i;
const short=k=>({physics:'phys',chemistry:'chem',biology:'bio'})[k]||k;
const known=new Set(['cn','math','en','phys','chem','bio','hist','geo','politics']);
export async function courseScopes(all,sid=null){
  let rows;
  try{
    rows=await all(`SELECT u.student_id sid,u.display_name name,p.display_alias alias,
      coalesce(z.art_subjects_json,u.subject_keys_json,'[]') subjects,s.allowed_subject subject,
      coalesce(s.scope_type,m.scope_type) scope,coalesce(r.desk,g.desk,0) desk,coalesce(r.daily,g.daily,1) daily,
      coalesce(r.signals,g.signals,1) signals,coalesce(r.brief,g.brief,1) brief
      FROM users u JOIN student_profiles p USING(student_id)
      JOIN cockpit_plan cp ON cp.student_id=u.student_id AND cp.cockpit_enabled=1
      JOIN user_subscriptions s ON s.account_id=u.id JOIN membership_plans m USING(plan_id)
      LEFT JOIN student_admin_settings z ON z.student_id=u.student_id
      LEFT JOIN cp_rollout r ON r.student_id=u.student_id LEFT JOIN cp_rollout g ON g.student_id='*'
      WHERE u.role='student' AND u.status='active' AND p.access_role='student'
      AND (r.student_id IS NOT NULL OR g.student_id IS NOT NULL)
      AND (? IS NULL OR u.student_id=?) AND s.revoked_at IS NULL AND datetime(s.expires_at)>datetime('now')
      AND coalesce(s.scope_type,m.scope_type) IN ('single_subject','all_subjects','full_sprint')
      AND (coalesce(s.allowed_band,m.track_band) IN ('art','art_culture') OR
       (coalesce(s.allowed_band,m.track_band,'all')='all' AND (u.grade_band IN ('art','art_culture') OR u.user_scene='art_full')))`,sid,sid);
  }catch(e){
    if(/no such (table|column)/i.test(e.message+' '+e.cause?.message))return new Map();
    throw e;
  }
  const scopes=new Map();
  for(const r of rows){
    if(testAccount.test(r.name)||testAccount.test(r.alias))continue;
    const subjects=r.subject?[r.subject]:r.scope==='single_subject'?[]:JSON.parse(r.subjects);
    for(const k of subjects.map(short).filter(k=>known.has(k))){
      if(!scopes.has(r.sid))scopes.set(r.sid,{desk:r.desk,daily:r.daily,signals:r.signals,brief:r.brief,subjects:new Set(),full:new Set()});
      scopes.get(r.sid).subjects.add(k);
      if(r.scope!=='single_subject')scopes.get(r.sid).full.add(k);
    }
  }
  return scopes;
}
export async function courseDesk(db,sid){
  if(!sid)return null;
  const scope=(await courseScopes(async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results,sid)).get(sid);
  return scope?.desk&&scope.daily?scope:null;
}

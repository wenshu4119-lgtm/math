// Source order is a tie-breaker only. Never change a frozen quiz or another subject's quota.
export function planSubject({items,subject,today,taught=[],limit,minutes=Infinity,occupied=0,used=0}) {
  const eligible = taught.filter(t=>t.subject_key===subject && t.lesson_date<=today)
    .sort((a,b)=>b.lesson_date.localeCompare(a.lesson_date));
  const latest=eligible[0]?.lesson_date;
  const seen=new Set(), pool=[];
  for (const task of items) {
    if (task.subject!==subject || task.frozen || task.available>today || seen.has(task.id)) continue;
    seen.add(task.id);
    const matches=eligible.find(t=>t.lesson_date===latest && (t.classic_key
      ? task.work===t.classic_key : task.nodes?.includes(t.point_id)));
    const rank=matches?(latest===today?0:1):task.kind==='review'?2:task.kind==='retest'?3:4;
    pool.push({...task,rank,reason:['当日已讲','最近课次','到期复习','消灯复测','常规过关'][rank]});
  }
  pool.sort((a,b)=>a.rank-b.rank || (a.due||today).localeCompare(b.due||today)
    || a.order-b.order || a.id.localeCompare(b.id));
  const selected=[],deferred=[];
  let free=Math.max(0,limit-occupied), time=Math.max(0,minutes-used);
  const reserve=pool.filter(t=>t.wait>=2 && t.minutes<=time).sort((a,b)=>b.wait-a.wait||a.order-b.order)[0];
  if(reserve && free){
    const old=pool.indexOf(reserve);
    if(old>=free){ pool.splice(old,1);pool.splice(free-1,0,{...reserve,reason:'顺延保护'}); }
  }
  for (const task of pool){
    if(free>0 && task.minutes<=time){selected.push(task);time-=task.minutes;free--}
    else deferred.push(task);
  }
  return {selected,deferred};
}
export async function recentTeaching(db,id,subject,today){
  const recent=await db.prepare(`SELECT subject_key,lesson_date,point_id,classic_key FROM art_taught_points
    WHERE student_id=? AND subject_key=? AND lesson_date BETWEEN date(?,'-7 days') AND ?
    ORDER BY lesson_date DESC,created_at DESC`).bind(id,subject,today,today).all();
  const closed=await db.prepare(`SELECT c.subject_key,l.lesson_date,json_extract(n.value,'$.nodeId') point_id,'' classic_key
    FROM teacher_lesson_closures c JOIN user_lesson_plans l ON c.lesson_id=l.lesson_id AND c.student_id=l.user_id
    JOIN json_each(c.outcomes_json) n
    WHERE c.student_id=? AND c.subject_key=? AND l.subject=c.subject_key AND l.status='done'
    AND l.lesson_date BETWEEN date(?,'-7 days') AND ?`).bind(id,subject,today,today).all();
  return [...recent.results,...closed.results];
}

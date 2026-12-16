import { addDaysIso, defaultTodayShanghaiIso, getIsoWeekday } from '../art-sprint-engine.mjs';
import { artCycleAt, artStudyAnchorDate } from './art-study-cycle.mjs';
import { weeklySubject, selectGaokaoWeeklySubjects } from './art-gaokao-weekly-blueprints.mjs';
import { readSummaryArt } from './admin-summary-art.mjs';
import { readSummaryContent, readSummaryGeneral } from './admin-summary-content.mjs';

export const SUMMARY_PATH = '/api/v1/combat/admin/summary';
export { summarize, handleAdminSummary, readSummaryRoster };


const privateHeaders = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const reply = (data,status=200) => Response.json(data,{status,headers:privateHeaders});
async function rows(db,sql,...params) {
  const statement=db.prepare(sql);
  return (await (params.length ? statement.bind(...params) : statement).all()).results || [];
}
const uniq = values => [...new Set(values)];
const ranges = ['today','seven','week','all'];
const keys = ['cn','math','en','hist','geo','politics','phys','chem','bio'];
const fromDate = (range,today) => range==='today' ? today : range==='all' ? '1970-01-01'
  : addDaysIso(today,range==='seven' ? -6 : 1-getIsoWeekday(today));
function subjects(value) {
  try { const a=JSON.parse(value);return Array.isArray(a)?uniq(a.map(weeklySubject).filter(Boolean)):[]; }
  catch { return []; }
}

// Never call the calendar loader here. It may create enrollments or review assignments.
async function readSummaryRoster(db) {
  const result=await rows(db,`SELECT p.student_id id,p.display_alias name,p.stage,p.sprint_sub_type,p.subject_track,
      u.id userId,u.user_scene,u.grade_band,u.subject_keys_json,a.start_date profileDate,a.selected_subjects_json,
      s.start_date adminDate,s.art_subjects_json,e.start_date start100,f.start_date start120,
      (SELECT MIN(substr(started_at,1,10)) FROM user_subject_plans k WHERE k.user_id=p.student_id) firstPlan,
      (SELECT json_group_array(DISTINCT k.subject) FROM user_subject_plans k
        WHERE k.user_id=p.student_id AND k.stage=p.stage) plannedSubjects
    FROM student_profiles p LEFT JOIN users u USING(student_id)
    LEFT JOIN student_admin_settings s USING(student_id)
    LEFT JOIN art_100d_enrollments e USING(student_id)
    LEFT JOIN art_120d_enrollments f USING(student_id)
    LEFT JOIN art_student_profiles a ON a.profile_id=(SELECT profile_id FROM art_student_profiles x
      WHERE x.student_id=p.student_id AND x.is_demo=0 AND x.study_mode='full_time'
      ORDER BY x.updated_at DESC,x.profile_id DESC LIMIT 1)
    WHERE p.access_role='student' AND p.student_id<>'stu_v2_local'
      AND substr(p.student_id,1,13)<>'guest_course_'
      AND NOT EXISTS(SELECT 1 FROM rbac_accounts r WHERE r.student_id=p.student_id AND (r.role<>'student' OR r.active=0))
      AND (u.student_id IS NULL OR (u.status='active' AND coalesce(u.role,'student')='student'
        AND coalesce(u.membership_status,'free')<>'archived'))
      AND ((u.id IS NOT NULL AND u.role='student') OR EXISTS(SELECT 1 FROM rbac_accounts r
        WHERE r.student_id=p.student_id AND r.role='student' AND r.active=1) OR s.access_code_hash IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM art_student_profiles d WHERE d.student_id=p.student_id AND d.is_demo=1
        AND NOT EXISTS (SELECT 1 FROM art_student_profiles v WHERE v.student_id=p.student_id AND v.is_demo=0))
    ORDER BY p.display_alias,p.student_id`);
  return result.map(r=>{
    const art=Boolean(r.start120||r.start100||r.profileDate||r.user_scene==='art_full'||r.grade_band==='art'||
      r.stage==='art_culture'||r.sprint_sub_type==='gaokao_art');
    const stage=art?'高中':(r.grade_band||r.stage)==='junior'?'初中':'高中';
    const track=art?'艺考文化课':stage==='初中'?'初中同步':'普通高中';
    const start=art?r.start120||r.start100||artStudyAnchorDate(r.profileDate||r.adminDate,''):r.adminDate||r.firstPlan||'';
    const selection=art?selectGaokaoWeeklySubjects(r.art_subjects_json,r.subject_keys_json,r.selected_subjects_json).subjectKeys:
      subjects(r.subject_keys_json);
    if(!art&&!selection.length)selection.push(...subjects(r.plannedSubjects));
    return {id:r.id,name:r.name||'学员',userId:r.userId,stage,track,art,cohort:start||'未排期',
      start100:r.start100||start,start120:r.start120||start,keys:selection,stream:r.subject_track||''};
  });
}

// Only an explicit subject-level decision counts as placement. No inference from total scores.
async function placements(db,members) {
  if(!members.length)return [];
  const table=await db.prepare(`SELECT 1 FROM sqlite_schema WHERE type='table' AND name='student_subject_tiers'`).first();
  if(!table)return [];
  return rows(db,`SELECT student_id id,subject_key key,tier FROM student_subject_tiers
    WHERE student_id IN (SELECT value FROM json_each(?)) AND tier IN ('foundation','advanced')`,JSON.stringify(members.map(p=>p.id)));
}

function metrics() {
  return {n:0,d:0,pass:0,eligible:0,graded:0,right:0};
}
function accumulate(m,t){
  m.n++;
  if(t.done)m.d++;
  if(typeof t.pass==='boolean'){ m.eligible++; if(t.pass)m.pass++; }
  if(t.graded>0){m.graded+=t.graded;m.right+=Math.min(t.graded,Math.max(0,t.right||0));}
}
function middle(values){
  if(!values.length)return null;
  values.sort((a,b)=>a-b);
  return (values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2;
}
const activeRound=(p,today)=>p.art && p.start120 && artCycleAt(p.start120,today).phase==='round1';
function summarize(members,tasks,exams,levels,today,from){
  const students=new Map(), totals=metrics(), current=metrics(), bySubject=new Map();
  for(const p of members) {
    const plan=activeRound(p,today)?artCycleAt(p.start120,today).currentLearningDay:null;
    students.set(p.id,{id:p.id,name:p.name,cohort:p.cohort,track:p.track,stream:p.stream,plan,
      actual:0,sealed:0,lag:null,period:metrics(),total:metrics(),subjects:{},tiers:{},days:new Map(),alerts:new Set()});
  }
  for(const {id,key,tier} of levels) {
    const s=students.get(id);
    if(s&&keys.includes(key)&&['foundation','advanced'].includes(tier))s.tiers[key]=tier;
  }
  for(const t of tasks){
    const s=students.get(t.id);
    if(!s||t.date>today||!keys.includes(t.key))continue;
    accumulate(totals,t);accumulate(s.total,t);
    if(t.lag)s.alerts.add(t.key);
    if(s.plan!==null && t.day>=1 && t.day<=120){
      const day=s.days.get(t.date)||{done:true,pass:true};
      day.done&&=Boolean(t.done);day.pass&&=Boolean(t.pass&&t.done);
      s.days.set(t.date,day);
    }
    if(t.date<from)continue;
    accumulate(current,t);accumulate(s.period,t);
    const b=bySubject.get(t.key)||{...metrics(),points:new Map()};
    bySubject.set(t.key,b);
    const sub=s.subjects[t.key]??=metrics();
    accumulate(sub,t);accumulate(b,t);
    for(const name of t.points||[]){
      if(typeof name!=='string'||!name.trim())continue;
      const ids=b.points.get(name)||new Set();
      ids.add(t.id);b.points.set(name,ids);
    }
  }
  for(const p of members){
    const s=students.get(p.id);
    s.keys=uniq([...p.keys,...Object.keys(s.subjects)]).filter(k=>keys.includes(k));
    if(s.plan!==null){
      for(const day of s.days.values()){if(day.done)s.actual++;if(day.pass)s.sealed++;}
      // A missing catalog is not a zero score. Do not flag an empty or partial timetable as overdue.
      if(s.days.size>=s.plan)s.lag=s.plan-s.actual;
    }
    delete s.days;s.alerts=[...s.alerts];
  }
  const people=[...students.values()],enrolled=people.filter(p=>p.lag!==null);
  const subjects=keys.filter(k=>bySubject.has(k)).map(key=>{
    const {points,...m}=bySubject.get(key);
    const weak=[...points].map(([name,ids])=>({name,ids:[...ids]})).sort((a,b)=>b.ids.length-a.ids.length).slice(0,12);
    return {key,...m,weak};
  });
  const weekly=[];
  for(const e of exams){
    const s=students.get(e.id);
    if(!s||!keys.includes(e.key)||!(e.max>0)||e.score==null||e.date>today)continue;
    const high=e.score*10>=9*e.max;
    const streak=Boolean(high&&e.prevMax>0&&e.prev*10>=9*e.prevMax);
    weekly.push({id:e.id,key:e.key,date:e.date,score:e.score,max:e.max,prev:e.prev,prevMax:e.prevMax,prevDate:e.prevDate,
      high,streak,promote:streak&&s.tiers[e.key]==='foundation'});
  }
  return {current,totals,people,subjects,weekly,plan:middle(enrolled.map(p=>p.plan)),actual:middle(enrolled.map(p=>p.actual))};
}


async function handleAdminSummary(request,env,actor,today=defaultTodayShanghaiIso()){
  if(request.method!=='GET')return reply({error:'method_not_allowed'},405);
  if(actor?.role!=='admin'||actor.trial||actor.shared)return reply({error:'admin_required'},403);
  const q=new URL(request.url).searchParams;
  const range=q.get('range')||'today',fields=['stage','track','cohort','id','stream'];
  const detail=q.get('detail'),subject=q.get('subject'),offset=Number(q.get('offset')||0);
  if(!ranges.includes(range)||!Number.isSafeInteger(offset)||offset<0||offset>1e6||
    (subject&&!keys.includes(subject))||fields.some(f=>(q.get(f)||'').length>128))return reply({error:'invalid_summary_scope'},400);
  const from=fromDate(range,today);
  const roster=await readSummaryRoster(env.DB);
  const selected=roster.filter(p=>fields.every(k=>!q.get(k)||q.get(k)===p[k]));
  if((q.get('id')&&!selected.length)||(detail&&!selected.some(p=>p.id===detail)))return reply({error:'student_not_in_scope'},404);
  const members=detail?selected.filter(p=>p.id===detail):selected;
  const art=members.filter(p=>p.art&&p.start120&&p.start120<=today);
  const general=members.filter(p=>!p.art);
  const empty={tasks:[],warnings:[],exams:[]};
  const [a,b,content,levels]=await Promise.all([
    art.length?readSummaryArt(env.DB,art,today,from):empty,
    general.length?readSummaryGeneral(env.DB,general,today,from):empty,
    detail?null:readSummaryContent(env,members,today,from,{global:!fields.some(k=>q.get(k))}),
    detail?[]:placements(env.DB,members)
  ]);
  const tasks=a.tasks.concat(b.tasks),warnings=[...a.warnings,...b.warnings];
  if(general.some(p=>!p.keys.length))warnings.push('部分普通学员尚无选科或有效计划，未计入应做任务。');
  if(detail){
    const all=tasks.filter(t=>t.id===detail&&t.date>=from&&t.date<=today&&(!subject||subject===t.key))
      .sort((x,y)=>Number(x.done)-Number(y.done)||y.date.localeCompare(x.date)||x.key.localeCompare(y.key));
    const items=all.slice(offset,offset+50).map(({key,kind,date,day,n,done,pass,graded,right})=>({key,kind,date,day,n,done,pass,graded,right}));
    return reply({ok:true,today,items,count:all.length,warnings});
  }
  const summary=summarize(members,tasks,a.exams,levels,today,from);
  if(summary.people.some(s=>s.plan!==null&&s.lag===null))
    warnings.push('部分学员的第一轮排期不完整，未纳入进度中位数与预警。');
  const options=roster.map(({id,name,stage,track,cohort,stream})=>({id,name,stage,track,cohort,stream}));
  const materials=[],seen=new Set();
  const ids=new Set(members.map(p=>p.id));
  for(const t of content.materials){
    if(t.id&&!ids.has(t.id)||t.date<from||t.date>today)continue;
    if(t.mid!=null){const k=t.kind+'/'+t.mid;if(seen.has(k))continue;seen.add(k);}
    materials.push({id:t.id,date:t.date,key:t.key,kind:t.kind,title:t.title,linked:t.linked,points:t.points});
  }
  return reply({ok:true,today,from,range,options,...summary,materials,stock:content.stock,
    warnings:uniq([...warnings,...content.warnings])});
}

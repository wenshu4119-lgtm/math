import { requireRoleStudent } from '../rbac-account-store.mjs';
import { reviewedRecitation } from './reviewed-curriculum.mjs';
import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { artStudyDate } from './art-study-cycle.mjs';
import { planSubject,recentTeaching } from './art-priority-queue.mjs';
import { normalizedSubjectNodeTitle } from './art-gaokao-weekly-pool.mjs';

export const levels=['核心必背','理解巩固','拓展拔高'];
export const maxBlanks=8;
const maxParts=3;
const limitTable=`CREATE TABLE IF NOT EXISTS art_workload_adjustments (
  id TEXT PRIMARY KEY,student_id TEXT NOT NULL,teacher_id TEXT NOT NULL,subject_key TEXT NOT NULL,day_index INTEGER NOT NULL,
  segment_count INTEGER NOT NULL CHECK (segment_count BETWEEN 1 AND 12),created_at TEXT NOT NULL)`;
const invalid=(status,message)=>{throw Object.assign(new Error(message),{status,code:'workload_invalid'});};
const blanks=row=>Number(row.blank_count ?? row.blankCount ?? JSON.parse(row.answers || '[]').length);
const estimate=(n,b)=>Math.max(1,Math.ceil((35*n+14*b)/60));

function bands(row,index) {
  const title=row.chapter || '';
  if (/拓展|素材|鉴赏|思考探究|背景知识|综合运用|拓宽/.test(title)) return 2;
  if (/理解|分析|例析|原因|意义|作用|赏析|运用/.test(title)) return 1;
  return index<3 || /必背|名句|定义|公式|词汇|定理/.test(title)?0:1;
}

export function taskSlices(rows) {
  const units=[];
  rows.forEach((row,index)=>{
    const count=blanks(row),size=Math.ceil(count/maxBlanks);
    for (let i=0;i<size;i++) units.push({id:row.item_id,segment:i,count:Math.min(maxBlanks,count-i*maxBlanks),
      parts:size,level:Math.max(bands(row,index),i===0?0:i<3?1:2),title:row.chapter});
  });
  if (units.length && !units.some(u=>u.level===0)) units[0].level=0;
  return units.sort((a,b)=>a.level-b.level || a.segment-b.segment);
}
export function workload(rows,limit=0) {
  const units=taskSlices(rows);
  const cardCount=rows.length;
  const total=rows.reduce((n,r)=>n+blanks(r),0);
  const short=units.slice(0,Math.min(limit||maxParts,maxParts));
  const required=units.slice(0,limit || Math.min(maxParts,units.filter(u=>u.level===0).length));
  const summary=items=>{
    const count=items.length;
    const fields=items.reduce((n,r)=>n+r.count,0);
    return {count,blanks:fields,minutes:estimate(count,fields)};
  };
  return {cards:cardCount,blanks:total,minutes:estimate(cardCount,total),segments:units.length,teacherLimit:limit,
    required:summary(required),short:summary(short),levels:levels.map((title,i)=>({title,...summary(units.filter(u=>u.level===i))}))};
}
export const pieceId=unit=>'part:'+unit.segment+':'+unit.id;

// The browser receives only the relevant prompt for each fragment. The answer
// slice is reconstructed on the server and never sent before submission.
export function cutRecitation(raw,unit) {
  const row=reviewedRecitation(raw);
  const parts=row.student_test_content.split('{{blank}}');
  const answers=JSON.parse(row.answers);
  const i=unit.segment*maxBlanks, end=i+unit.count;
  if (answers.length!==parts.length-1 || end>answers.length) invalid(409,'卡片已更新，请重新打开短练。');
  const segment=parts.slice(i,end+1);
  if (i) segment[0]='…'+segment[0];
  if (end<answers.length) segment[segment.length-1]+='…';
  const prompt=segment.join('{{blank}}');
  const keys=answers.slice(i,end);
  let pos=0;
  return {...row,item_id:pieceId(unit),answers:JSON.stringify(keys),student_test_content:prompt,
    teacher_recite_content:prompt.replace(/\{\{blank\}\}/gu,()=>keys[pos++]),
    chapter:levels[unit.level]+' · '+(row.chapter || '知识卡')+(unit.parts>1?' · 第 '+(unit.segment+1)+'/'+unit.parts+' 段':'')};
}
export function piecesForAttempt(rows,ids) {
  const parts=new Map(taskSlices(rows).map(u=>[pieceId(u),u]));
  return ids.map(id=>{
    const unit=parts.get(id);
    if (!unit) invalid(409,'原卡版本已变化，请退出本次短练。');
    return cutRecitation(rows.find(r=>r.item_id===unit.id),unit);
  });
}
export async function limitsFor(db,studentId,day) {
  if (studentId.startsWith('guest_course_') || day>100) return new Map();
  try {
    const {results}=await db.prepare(`SELECT subject_key,segment_count FROM art_workload_adjustments
      WHERE student_id=? AND day_index=? ORDER BY rowid`).bind(studentId,day).all();
    return new Map(results.map(row=>[row.subject_key,row.segment_count]));
  } catch (e) { if (/no such table: (?:main\.)?art_workload_adjustments/i.test(e.message)) return new Map();throw e; }
}

export async function teacherWorkload(db,actor,input,update=false,env={},today=defaultTodayShanghaiIso()) {
  const {studentId,subjectKey}=input;
  const day=Number(input.dayIndex),max=Number(input.limit);
  if (!['math','en','cn','hist','geo','politics'].includes(subjectKey) || !Number.isSafeInteger(day) || day<1 || day>100)
    invalid(422,'请选择背诵科目和第 1 至 100 天。');
  await requireRoleStudent(db,actor,studentId,'teacher',subjectKey);
  const enabled=env.ART_COORDINATION==='1';
  const {results}=await db.prepare(`SELECT item_id,chapter,${enabled?blankExpression:'json_array_length(answers)'} blank_count FROM art_100d_items
    WHERE subject_key=? AND day_index=? ORDER BY sequence`).bind(subjectKey,day).all();
  if (!results.length) invalid(404,'本科当天暂无背诵任务。');
  if (update) {
    if (!Number.isSafeInteger(max) || max<1 || max>12 || max>taskSlices(results).length) invalid(422,'请输入实际任务范围内的必练段数，最多 12 段。');
    await db.prepare(limitTable).run();
    await requireRoleStudent(db,actor,studentId,'teacher',subjectKey);
    await db.prepare(`INSERT INTO art_workload_adjustments VALUES (?,?,?,?,?,?,?)`)
      .bind(crypto.randomUUID(),studentId,actor.accountId,subjectKey,day,max,new Date().toISOString()).run();
  }
  const enrollment=enabled && await db.prepare('SELECT start_date FROM art_100d_enrollments WHERE student_id=?').bind(studentId).first();
  const {load}=await orderedWorkload(db,studentId,subjectKey,day,results,(await limitsFor(db,studentId,day)).get(subjectKey),
    enrollment?.start_date,today,enabled);
  return {ok:true,dayIndex:day,subjectKey,workload:load};
}

// The worksheet's canonical sequence remains authoritative for formal and paper grading.
// A carried fragment is always attempted against its own course day and progress version.
const blankExpression="(length(student_test_content)-length(replace(student_test_content,'{{blank}}','')))/length('{{blank}}')";
const optionalRows=async stmt=>{
  try {return (await stmt.all()).results;}
  catch(e){if (/no such table: (?:main\.)?(?:art_subject_question_tags|art_classic_assignments|art_workload_adjustments)\b/i.test(e.message))return [];throw e;}
};
const describePiece=t=>({piece:t.id,itemId:t.unit.id,dayIndex:t.dayIndex,segment:t.unit.segment+1,
  title:t.unit.title || '知识卡',nodes:t.nodes,reason:t.reason,page:t.order});

async function earlierSegment(db,id,key,day,startDate,today) {
  if (!startDate || day<=1 || artStudyDate(startDate,day)!==today) return null;
  const {results}=await db.prepare(`SELECT a.day_index,j.value AS id,coalesce(a.result_json->>'$.reviewedOn',
    date(a.submitted_at,'+8 hours')) AS finished FROM art_quiz_attempts a,json_each(a.item_ids_json) j
    WHERE a.student_id=? AND a.course='100d' AND a.subject_key=? AND a.day_index<?
      AND a.state='submitted' AND a.result_json->>'$.short'=1 AND a.result_json->>'$.coordinated'=1 AND NOT EXISTS(
        SELECT 1 FROM art_100d_progress p WHERE p.student_id=a.student_id AND p.subject_key=a.subject_key AND p.day_index=a.day_index)
    ORDER BY a.day_index`).bind(id,key,day).all();
  if (!results.length) return null;
  // Completing a prior segment today consumes its reserved slot for the rest of today.
  const priorDone=results.find(r=>r.finished===today);
  const days=[...new Set(results.map(r=>r.day_index))];
  const [cards,adjustments]=await Promise.all([
    db.prepare(`SELECT day_index,item_id,chapter,${blankExpression} AS blank_count,
      EXISTS(SELECT 1 FROM art_study_marks m WHERE m.student_id=? AND m.subject_key=i.subject_key
        AND m.course='100d' AND m.day_index=i.day_index AND m.item_id=i.item_id) learned
      FROM art_100d_items i WHERE subject_key=? AND day_index IN (SELECT value FROM json_each(?))
      ORDER BY day_index,sequence`).bind(id,key,JSON.stringify(days)).all(),
    optionalRows(db.prepare('SELECT day_index,segment_count FROM art_workload_adjustments WHERE student_id=? AND subject_key=? AND day_index<? ORDER BY rowid')
      .bind(id,key,day))
  ]);
  const limits=new Map(adjustments.map(a=>[a.day_index,a.segment_count]));
  for(const old of priorDone?[priorDone.day_index]:days) {
    const rows=cards.results.filter(r=>r.day_index===old);
    const units=taskSlices(rows);
    const done=new Set(results.filter(r=>r.day_index===old).map(r=>r.id));
    const oldCap=limits.get(old)||Math.min(3,units.filter(u=>u.level===0).length);
    const needed=priorDone ? units.find(u=>pieceId(u)===priorDone.id) :
      units.slice(0,oldCap).find(u=>!done.has(pieceId(u)) && !rows.find(r=>r.item_id===u.id)?.learned);
    if(!needed)continue;
    return {id:pieceId(needed),unit:needed,dayIndex:old,nodes:[],subject:key,kind:'initial',order:units.indexOf(needed),
      minutes:estimate(1,needed.count),due:artStudyDate(startDate,old),wait:day-old,completed:Boolean(priorDone)};
  }
  return null;
}

export async function orderedWorkload(db,studentId,key,day,rows,limit,startDate,today,enabled) {
  const normal=taskSlices(rows), base=workload(rows,limit);
  if (!enabled || studentId.startsWith('guest_course_') || day>100 || !normal.length || !startDate ||
      artStudyDate(startDate,day)>today) return {units:normal,load:base,rows};
  const [taught,labels,tags,history,old,extras]=await Promise.all([
    recentTeaching(db,studentId,key,today),
    db.prepare("SELECT node_id,title FROM manual_nodes WHERE subject_key=? AND stage='senior' AND node_level=3").bind(key).all(),
    optionalRows(db.prepare(`SELECT item_id,node_ids_json FROM art_subject_question_tags WHERE subject_key=? AND source_type='100d'
      AND approved=1 AND item_id IN (SELECT value FROM json_each(?))`).bind(key,JSON.stringify(rows.map(r=>r.item_id)))),
    db.prepare(`SELECT item_id FROM art_study_marks WHERE student_id=?1 AND subject_key=?2 AND day_index=?3 AND course='100d:unmastered'
      UNION SELECT j.value FROM art_100d_progress p,json_each(p.wrong_ids) j WHERE p.student_id=?1 AND p.subject_key=?2 AND p.day_index=?3`)
      .bind(studentId,key,day).all(),
    earlierSegment(db,studentId,key,day,startDate,today),
    key==='cn' && limit ? optionalRows(db.prepare('SELECT slot FROM art_classic_assignments WHERE student_id=? AND day_index=?')
      .bind(studentId,day)) : []
  ]);
  const valid=new Set(labels.results.map(r=>r.node_id)), names=new Map();
  for(const row of labels.results) {
    const name=normalizedSubjectNodeTitle(row.title);
    if(name.length>=3)names.set(name,names.has(name)?null:row.node_id);
  }
  const mapping=new Map(tags.map(t=>[t.item_id,JSON.parse(t.node_ids_json).filter(node=>valid.has(node))]));
  const missed=new Set(history.results.map(r=>r.item_id));
  const tasks=normal.map((unit,order)=>{
    const exact=names.get(normalizedSubjectNodeTitle(unit.title));
    const nodes=mapping.get(unit.id) ?? (exact?[exact]:[]);
    return {id:pieceId(unit),subject:key,nodes,order,dayIndex:day,unit,
      kind:missed.has(unit.id)?'retest':'initial',minutes:estimate(1,unit.count)};
  });
  const cap=Math.max(0,base.required.count-extras.length);
  const pool=old && !old.completed ? [...tasks,old] : tasks;
  const ranked=planSubject({items:pool,subject:key,today,taught,limit:cap,occupied:old?.completed?1:0});
  const ordered=[...ranked.selected,...ranked.deferred].filter(t=>t.dayIndex===day);
  const units=ordered.map(t=>t.unit), current=ranked.selected.filter(t=>t.dayIndex===day);
  const carry=ranked.selected.find(t=>t.dayIndex!==day);
  const byId=new Map(rows.map(r=>[r.item_id,r]));
  // A lesson in one subject cannot reorder even the optional cards of another subject.
  const display=[...new Set(ordered.filter(t=>t.rank<4).map(t=>byId.get(t.unit.id)))];
  for(const row of rows)if(!display.includes(row))display.push(row);
  const selected=ranked.selected.map(describePiece);
  if(carry) selected.find(t=>t.piece===carry.id).reason=carry.wait>=2?'顺延保护':'上次未练';
  const latest=taught.map(t=>t.lesson_date).sort().at(-1);
  const unmatched=[...new Set(taught.filter(t=>t.lesson_date===latest &&
    (t.classic_key || !tasks.some(q=>q.nodes.includes(t.point_id)))).map(t=>t.point_id))];
  const queue={selected,cap,currentCount:current.length,classicCount:extras.length,carriedDone:Boolean(old?.completed),
    unmapped:tasks.filter(t=>!t.nodes.length).length,unmatchedCount:unmatched.length,
    deferredCount:ranked.deferred.length,carry:carry?selected.find(t=>t.piece===carry.id):null};
  const first=current.slice(0,3);
  const counts=list=>({count:list.length,blanks:list.reduce((n,t)=>n+t.unit.count,0),
    minutes:list.length?estimate(list.length,list.reduce((n,t)=>n+t.unit.count,0)):0});
  return {units,rows:display,load:{...base,required:counts(ranked.selected),short:counts(first),queue}};
}

import { requireRoleStudent } from '../rbac-account-store.mjs';
import { reviewedRecitation } from './reviewed-curriculum.mjs';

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

export async function teacherWorkload(db,actor,input,update=false) {
  const {studentId,subjectKey}=input;
  const day=Number(input.dayIndex),max=Number(input.limit);
  if (!['math','en','cn','hist','geo','politics'].includes(subjectKey) || !Number.isSafeInteger(day) || day<1 || day>100)
    invalid(422,'请选择背诵科目和第 1 至 100 天。');
  await requireRoleStudent(db,actor,studentId,'teacher',subjectKey);
  const {results}=await db.prepare(`SELECT item_id,chapter,json_array_length(answers) blank_count FROM art_100d_items
    WHERE subject_key=? AND day_index=? ORDER BY sequence`).bind(subjectKey,day).all();
  if (!results.length) invalid(404,'本科当天暂无背诵任务。');
  if (update) {
    if (!Number.isSafeInteger(max) || max<1 || max>12 || max>taskSlices(results).length) invalid(422,'请输入实际任务范围内的必练段数，最多 12 段。');
    await db.prepare(limitTable).run();
    await requireRoleStudent(db,actor,studentId,'teacher',subjectKey);
    await db.prepare(`INSERT INTO art_workload_adjustments VALUES (?,?,?,?,?,?,?)`)
      .bind(crypto.randomUUID(),studentId,actor.accountId,subjectKey,day,max,new Date().toISOString()).run();
  }
  return {ok:true,dayIndex:day,subjectKey,workload:workload(results,(await limitsFor(db,studentId,day)).get(subjectKey))};
}

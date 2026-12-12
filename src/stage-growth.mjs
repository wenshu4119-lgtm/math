// A self-marked practice sheet is useful for reflection. Only a teacher
// reviewing the full paper can certify it as a timed, independent sitting.
import {requireRoleStudent} from '../rbac-account-store.mjs';
import {enforceSceneScope} from '../scene-routing.mjs';
import {findManualNodeById} from '../manual-catalog.mjs';
import {reviewedBankQuestion} from './reviewed-curriculum.mjs';

const fail=(status,code,message)=>{throw Object.assign(new Error(message),{status,code});};
const clean=v=>String(v??'').trim();
const read=(text,fallback={})=>{try{return JSON.parse(text)??fallback;}catch{return fallback;}};
const round=n=>Math.round(n*10)/10;
const scoreDate=v=>Date.parse(String(v||'').includes(' ')?v.replace(' ','T')+'Z':v);
const isoDay=t=>new Date(scoreDate(t)+28800000).toISOString().slice(0,10);
const hex=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value))))).map(v=>v.toString(16).padStart(2,'0')).join('');
const isVerified=grade=>grade?.gradingMode==='teacher_verified'&&grade.review?.independent===true;
const levels=new Map([
  ['简单','基础'],['容易','基础'],['基础','基础'],['较易','较易'],['易','基础'],['基础题','基础'],['easy','基础'],['basic','基础'],
  ['中等','中等'],['中档','中等'],['中等题','中等'],['中','中等'],['medium','中等'],['中等偏难','中等偏难'],
  ['较难','较难'],['困难','困难'],['难','困难'],['拔高','拔高'],['hard','困难']
]);
function levelOf(s){
  const name=clean(s).toLowerCase();
  return levels.get(name)||(/^[1-5]$/.test(name)?name+' 级':'未标注');
}

async function scopeForTeacher(db,actor,studentId,subjectKey){
  if(!actor?.sessionAccount||actor.role!=='teacher'||!studentId)fail(403,'teacher_required','请登录本人授课账号。');
  const account=await requireRoleStudent(db,actor,studentId,'teacher',subjectKey);
  const stage=account.lockedStage||account.stage||'senior';
  const subjects=account.assignedSubjectKeys||enforceSceneScope(account,stage).allowedSubjects;
  if(subjectKey&&subjects&&!subjects.includes(subjectKey))fail(403,'subject_changed','请重新核对授课学科。');
  return {stage,subjects};
}

const phaseSql=`SELECT r.user_id,r.stage,r.subject_key,r.checkpoint_id,r.result_json,r.recorded_at
  FROM family_phase_mock_results r WHERE r.user_id=? AND r.stage=?
  AND EXISTS (SELECT 1 FROM lesson_active_assignments a WHERE a.teacher_id=? AND a.student_id=r.user_id
    AND a.subject=r.subject_key)`;

async function paperQuestions(db,scope,subject,ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>120||new Set(ids).size!==ids.length)
    fail(409,'invalid_phase_set','原卷题目清单不完整，不能核验。');
  const {results=[]}=await db.prepare(`SELECT q_id,stage,manual_node_id,difficulty,question_type,
    subject_key,stem_text,options_json,answer_text,analysis_text,review_status
    FROM question_bank WHERE stage=? AND subject_key=? AND q_id IN (SELECT value FROM json_each(?))
    AND review_status NOT IN ('discarded','disabled','invalid_incomplete','invalid_listening','rejected','deleted','archived')`)
    .bind(scope.stage==='art_culture'?'senior':scope.stage,subject,JSON.stringify(ids)).all();
  const source=new Map(results.map(q=>[q.q_id,reviewedBankQuestion(q)]));
  if(ids.some(id=>!source.get(id)?.stem_text||!source.get(id)?.answer_text))
    fail(409,'phase_question_removed','原卷内容已调整，请先核对题库。');
  return ids.map(id=>source.get(id));
}

async function paperInfo(row,questions){
  const shape=new Map();
  const topics=new Set();
  let known=true;
  const fingerprints=await Promise.all(questions.map(async q=>{
    const level=levelOf(q.difficulty),type=clean(q.question_type);
    if(!type||level==='未标注'||!['approved','verified'].includes(q.review_status))known=false;
    const bucket=level+' · '+(type||'题型未标注');
    shape.set(bucket,(shape.get(bucket)||0)+1);
    const node=findManualNodeById(q.manual_node_id);
    if(node)topics.add(node.title);
    const normalized=q.stem_text.normalize('NFKC').replace(/【(?:变式|例题|典例).*?】|^\s*[\d]+[、．.]\s*|[\s，。；、？！,.;?!]/gu,'').toLowerCase();
    return hex(normalized);
  }));
  const labels=[...shape].sort(([a],[b])=>a.localeCompare(b,'zh-CN')).map(([label,n])=>label+' × '+n);
  return {known:known&&new Set(fingerprints).size===questions.length,labels,fingerprints,topics:[...topics].slice(0,18),
    version:await hex([row.recorded_at,row.result_json,questions.map(q=>[q.q_id,q.manual_node_id,q.question_type,q.difficulty,
      q.stem_text,q.options_json,q.answer_text,q.review_status])])};
}

export async function teacherPhase(db,actor,input,write=false){
  const {studentId,subjectKey,checkpointId}=input;
  const scope=await scopeForTeacher(db,actor,studentId,subjectKey);
  if(!checkpointId&&!write){
    const {results=[]}=await db.prepare(phaseSql+' ORDER BY r.recorded_at DESC LIMIT 60')
      .bind(studentId,scope.stage,actor.accountId).all();
    return {ok:true,papers:results.filter(r=>!scope.subjects||scope.subjects.includes(r.subject_key)).map(row=>{
      const data=read(row.result_json);
      return {subjectKey:row.subject_key,checkpointId:row.checkpoint_id,number:data.checkpointNumber||null,
        recordedAt:row.recorded_at,total:data.total,reviewed:isVerified(data)};
    })};
  }
  if(!subjectKey||!checkpointId)fail(400,'phase_required','请选择要核对的阶段卷。');
  const row=await db.prepare(phaseSql+' AND r.checkpoint_id=? AND r.subject_key=?')
    .bind(studentId,scope.stage,actor.accountId,checkpointId,subjectKey).first();
  if(!row)fail(404,'phase_missing','课程关系或试卷记录已更新。');
  const data=read(row.result_json);
  const items=await paperQuestions(db,scope,subjectKey,data.questionIds);
  const meta=await paperInfo(row,items);
  if(!write){
    await scopeForTeacher(db,actor,studentId,subjectKey);
    return {ok:true,version:meta.version,labels:meta.labels,number:data.checkpointNumber,reviewed:isVerified(data),
      minutes:isVerified(data)?data.review.minutes:null,questions:items.map((q,i)=>({
        id:q.q_id,topic:findManualNodeById(q.manual_node_id)?.title||'阶段检测',stem:q.stem_text,level:levelOf(q.difficulty),
        options:read(q.options_json,[]),answer:q.answer_text,analysis:q.analysis_text,
        verified:isVerified(data)?data.review.marks[i]:null
      }))};
  }
  if(meta.version!==input.version)fail(409,'phase_stale','试卷、核验或回填已更新，请重新打开后核对。');
  if(input.confirmed!==true||!Number.isInteger(input.minutes)||input.minutes<1||input.minutes>360)
    fail(422,'phase_unconfirmed','请在核对原卷和独立作答后，填写 1 至 360 分钟的统一限时。');
  const grades=input.grades;
  if(!Array.isArray(grades)||grades.length!==items.length||grades.some((g,i)=>g?.id!==items[i].q_id||typeof g?.correct!=='boolean'))
    fail(422,'phase_incomplete','每道题都需按原题号逐一核对。');
  const correcting=isVerified(data);
  if(correcting&&(!clean(input.reason)||clean(input.reason).length>240||input.confirmCorrection!==true))
    fail(409,'phase_reason','更正需说明原因并再次确认。');
  const correct=grades.filter(q=>q.correct).length;
  const stamp=new Date(Math.max(Date.now(),scoreDate(row.recorded_at)+1)).toISOString();
  const previous={score:data.score,total:data.total,correct:data.correct,gradingMode:data.gradingMode,recordedAt:row.recorded_at,
    reviewer:data.review?.teacherId,marks:data.review?.marks,minutes:data.review?.minutes,reason:correcting?clean(input.reason):'核对原卷'};
  const reviewed={questionIds:data.questionIds,checkpointNumber:data.checkpointNumber,total:items.length,correct,
    assessedAt:data.assessedAt||row.recorded_at,
    score:Math.round(correct*100/items.length),maxScore:100,gradingMode:'teacher_verified',
    history:[...(data.history||[]),previous],review:{teacherId:actor.accountId,minutes:input.minutes,independent:true,
      marks:grades.map(g=>g.correct),labels:meta.labels,fingerprints:meta.fingerprints,topics:meta.topics,known:meta.known}};
  const written=await db.prepare(`UPDATE family_phase_mock_results SET result_json=?,recorded_at=?
    WHERE user_id=? AND stage=? AND checkpoint_id=? AND subject_key=? AND recorded_at=? AND result_json=?
    AND EXISTS(SELECT 1 FROM lesson_active_assignments WHERE teacher_id=? AND student_id=? AND subject=?)`)
    .bind(JSON.stringify(reviewed),stamp,studentId,scope.stage,checkpointId,subjectKey,row.recorded_at,row.result_json,
      actor.accountId,studentId,subjectKey).run();
  if(!written.meta?.changes)fail(409,'phase_stale','授课权限或试卷记录有变化，请重新核对。');
  return {ok:true,score:reviewed.score,maxScore:100,correct,total:items.length,recordedAt:stamp};
}

export function parentGradeDetails(raw){
  if(!isVerified(raw))return null;
  const r=raw.review;
  return {minutes:r.minutes,profile:r.labels,topics:r.topics,comparable:r.known,assessedAt:raw.assessedAt,
    revision:raw.history?.length||1};
}

function comparable(a,b){
  if(!a?.profile||!b?.profile||!a.known||!b.known||a.count<2||a.count!==b.count||a.max!==b.max||
    !a.minutes||a.minutes!==b.minutes||a.profile!==b.profile||a.date===b.date||a.source!==b.source||
    !a.ids?.length||a.ids.length!==a.count||b.ids?.length!==b.count)return false;
  const seen=new Set(a.ids);
  return !b.ids.some(i=>seen.has(i))&&!b.stems.some(i=>a.stems.includes(i));
}

function phaseMeasurement(row){
  const result=read(row.result_json);
  if(!isVerified(result))return;
  const meta=result.review;
  const assessedAt=result.assessedAt||row.recorded_at;
  const date=Number.isFinite(scoreDate(assessedAt))?isoDay(assessedAt):null;
  if(!date||!Number.isInteger(result.total)||result.total<1||!Number.isInteger(result.correct)||
    result.correct<0||result.correct>result.total)return;
  return {date,at:assessedAt,source:'教师复核',kind:'阶段卷',number:result.checkpointNumber||null,
    label:meta.labels?.join('、')||'难度待核对',profile:JSON.stringify(meta.labels),
    known:meta.known&&meta.fingerprints?.length===result.total,count:result.total,
    ids:result.questionIds,stems:meta.fingerprints||[],minutes:meta.minutes,topics:meta.topics||[],
    score:result.score,max:result.maxScore,rate:100*result.correct/result.total};
}

function publicMeasurement(e){
  if(!e)return null;
  const {ids,stems,profile,known,at,...rest}=e;
  return {...rest,rate:round(e.rate)};
}

// By default historical art papers have no calibrated difficulty. Show their
// measured results but never convert them to a same-difficulty comparison.
async function artMeasurements(db,scope){
  if(scope.stage!=='art_culture')return [];
  try{
    const {results=[]}=await db.prepare(`SELECT a.purpose,a.graded_at,a.graded_by,a.total_points,a.score,
      COALESCE(a.paper_json,c.paper_json)->>'$.subject' subject,
      COALESCE(a.paper_json,c.paper_json)->>'$.durationMinutes' minutes
      FROM art_mock_attempts a LEFT JOIN art_mock_assignments c ON c.assignment_id=a.assignment_id
      WHERE a.student_id=? AND a.status='graded' AND a.graded_by IS NOT NULL AND a.graded_by<>'student_self'
        AND a.total_points>0 AND a.score>=0 AND a.score<=a.total_points
      ORDER BY a.graded_at DESC LIMIT 90`).bind(scope.userId).all();
    return results.filter(row=>Number.isFinite(scoreDate(row.graded_at))).map(row=>({
      key:row.subject,at:row.graded_at,date:isoDay(row.graded_at),kind:row.purpose==='placement'?'入学卷':'艺考阶段卷',
      score:row.score,max:row.total_points,minutes:row.minutes,rate:100*row.score/row.total_points,
      source:row.graded_by==='automatic'?'自动核验':'教师复核',label:'未做难度标定',known:false
    }));
  }catch(error){if(/no such table: (?:main\.)?art_mock_(?:attempts|assignments)/i.test(error.message))return [];throw error;}
}

export function delayedSeries(events){
  const seen=new Set(),days=new Map();
  const ordered=events.filter(e=>Number.isFinite(scoreDate(e.recordedAt))).slice()
    .sort((a,b)=>scoreDate(a.recordedAt)-scoreDate(b.recordedAt));
  for(const e of ordered){
    const day=isoDay(e.recordedAt);
    const eligible=e.kind==='independent'&&e.retestStatus==='delayed'&&['教师复核','自动核验'].includes(e.source);
    for(const item of e.items||[]){
      if(!item.id)continue;
      const novel=!seen.has(item.id)&&item.novel===true;
      seen.add(item.id);
      if(!eligible||!novel||item.carriedForward||item.unsure||typeof item.correct!=='boolean')continue;
      const row=days.get(day)||{date:day,total:0,correct:0,points:new Set()};
      row.total++;row.correct+=Number(item.correct);row.points.add(e.nodeId);
      days.set(day,row);
    }
  }
  return [...days.values()].map(entry=>({date:entry.date,correct:entry.correct,total:entry.total,points:entry.points.size,
    rate:round(100*entry.correct/entry.total)}));
}

export function growthSeries({subjects,stages,art=[],events=[],targets=[],through='9999-12-31'}){
  const rows=[];
  for(const {key,label} of subjects){
    const marked=stages.filter(r=>r.subject_key===key&&Number.isFinite(scoreDate(r.recorded_at))&&isoDay(r.recorded_at)<=through);
    const verified=marked.map(phaseMeasurement).filter(Boolean);
    const measured=[...verified,...art.filter(r=>r.key===key&&r.date<=through)].sort((a,b)=>scoreDate(b.at)-scoreDate(a.at));
    const tests=delayedSeries(events.filter(e=>e.subjectKey===key)).filter(row=>row.date<=through);
    const projection=targets.find(r=>r.subjectKey===key);
    if(!measured.length&&!tests.length&&!projection&&!marked.length)continue;
    const latest=measured[0];
    let pair;
    for(const next of measured){
      const previous=measured.find(a=>scoreDate(a.at)<scoreDate(next.at)&&comparable(next,a));
      if(previous){pair={before:publicMeasurement(previous),after:publicMeasurement(next),delta:round(next.rate-previous.rate)};break;}
    }
    rows.push({key,label,latest:publicMeasurement(latest),count:measured.length,pending:marked.length-verified.length,
      comparison:pair||null,
      independent:tests.slice(-14),independentTotal:tests.reduce((sum,row)=>sum+row.total,0),
      independentCorrect:tests.reduce((sum,row)=>sum+row.correct,0),
      projected:projection&&Number.isFinite(projection.currentScore)&&Number.isFinite(projection.targetScore)?
        {estimate:projection.currentScore,target:projection.targetScore,max:projection.planMax||null,gap:round(Math.max(0,projection.targetScore-projection.currentScore))}:null
    });
  }
  return {through,subjects:rows};
}

export async function parentGrowth(db,scope,report,stages,now){
  const permitted=new Set(scope.allowedSubjects||report.subjects.map(s=>s.key));
  const today=new Date(now+28800000).toISOString().slice(0,10);
  const through=report.week.end<today?report.week.end:today;
  return growthSeries({subjects:report.subjects.filter(s=>permitted.has(s.key)),stages,art:await artMeasurements(db,scope),
    events:report.evidence?.events||[],targets:through===today?report.targetProgress:[],through});
}

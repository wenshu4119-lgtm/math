import {addDaysIso,defaultTodayShanghaiIso} from '../art-sprint-engine.mjs';
import {studentIdentity,recitationQuestion,foundationQuestion,publicQuestion} from './art-weekly-exams.mjs';
import {weeklyOverview} from './art-weekly-overview.mjs';
import {staffRoster} from './art-mock.mjs';
import {autoGrade,needsSelfScore} from './art-mock-data.mjs';
import {gaokaoWeeklyWrongQuestion} from './art-gaokao-weekly-review.mjs';
import {rejectOtherArtQuiz} from './art-study-locks.mjs';
import {gradeAnswerSmart} from '../public/shared/grade-answer-smart.mjs';
import {getMembershipAccess,membershipAllows} from './membership-api.mjs';
import {getStudentArtSubjectOverride} from './admin-student-profile.mjs';
import {requireRoleStudent} from '../rbac-account-store.mjs';
import {
  MISTAKE_SOURCES,
  syncFourthSourceMistakes,
  loadMistakeQuestion,
  createMistakePaper,
  submitMistakePaper,
  mistakePaperHistory
} from './art-mistake-paper.mjs';

const sources=MISTAKE_SOURCES;
const dailySubjects=['cn','math','en','hist','geo','politics','phys','chem','bio'];
const alias=k=>({physics:'phys',chemistry:'chem',biology:'bio'})[k]||k;
const fail=(message,status=409)=>{throw Object.assign(new Error(message),{status})};
const all=async s=>(await s.all()).results;
const numberPage=p=>Math.max(1,Math.min(100000,Math.trunc(Number(p)||1)));
const missingTable=err=>/no such table|no such column/i.test(String(err?.message||''));

function counts(rows){
  const sum=k=>rows.reduce((n,r)=>n+(r[k]||0),0);
  const total=sum('total'), cleared=sum('cleared');
  return {total,cleared,observing:sum('observing'),due:sum('due'),pending:total-cleared,occurrences:sum('occurrences'),
    rate:total?Math.round(1000*cleared/total)/10:null};
}
async function summary(db,scope,today=defaultTodayShanghaiIso()){
  const rows=await all(db.prepare(`SELECT source,subject,count(*) total,sum(streak=2) cleared,
    sum(streak=1) observing,
    sum(CASE WHEN streak<2 AND pending_answer IS NULL AND max(last_on,coalesce(checked_on,''))<? THEN 1 ELSE 0 END) due,
    sum(occurrences) occurrences FROM art_mistakes
    WHERE ${scope.sql} GROUP BY source,subject`).bind(today,...scope.params));
  return {...counts(rows),bySource:Object.fromEntries(sources.map(k=>[k,counts(rows.filter(r=>r.source===k))]))};
}
function publicRow(row,today){
  const lastEffective=[row.last_on,row.checked_on||''].filter(Boolean).sort().at(-1);
  const next=addDaysIso(lastEffective,1);
  const crossDayDue=row.streak<2&&!row.pending_answer&&today>=next;
  const sameDayPassed=row.streak===1&&row.checked_on===today;
  return {id:row.id,version:row.version,source:row.source,subject:row.subject,kind:row.kind,slot:row.slot,
    title:row.title||row.item,streak:row.streak,occurrences:row.occurrences,lastOn:row.last_on,
    checkedOn:row.checked_on||null,next,awaiting:Boolean(row.pending_answer),
    canCheck:crossDayDue,crossDayDue,sameDayPassed,canAdvanceToday:row.streak===0||crossDayDue};
}
async function enrichFourthSourceTitles(db,env,rows){
  const mockItems=rows.filter(r=>r.kind==='mock').map(r=>r.item);
  const backfillItems=rows.filter(r=>r.kind==='backfill').map(r=>r.item);
  const handoutItems=rows.filter(r=>r.kind==='handout').map(r=>r.item);
  const titles=new Map();
  if(mockItems.length){
    try{
      const mockRows=await all(db.prepare(`SELECT w.wrong_key,p.title,w.question_json->>'$.number' AS qnum,w.question_json->>'$.section' AS section
        FROM art_mock_wrong_questions w LEFT JOIN art_mock_papers p ON p.paper_id=w.paper_id
        WHERE w.wrong_key IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(mockItems)));
      for(const r of mockRows){
        titles.set('mock:'+r.wrong_key,[r.title||'真题模考',r.qnum?`第 ${r.qnum} 题`:r.section].filter(Boolean).join(' · '));
      }
    }catch(error){if(!missingTable(error))throw error;}
  }
  if(backfillItems.length){
    try{
      const wbRows=await all(db.prepare(`SELECT q_id,node_title FROM art_wrong_book
        WHERE q_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(backfillItems)));
      for(const r of wbRows)if(r.node_title)titles.set('backfill:'+r.q_id,r.node_title);
    }catch(error){if(!missingTable(error))throw error;}
  }
  if(handoutItems.length&&env?.SENIOR_MATH_HANDOUT_DB){
    try{
      const hRows=await all(env.SENIOR_MATH_HANDOUT_DB.prepare(`SELECT q.id,d.title AS doc_title,q.ordinal
        FROM senior_math_handout_questions q LEFT JOIN senior_math_handout_documents d ON d.run_id=q.run_id AND d.id=q.document_id
        WHERE q.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(handoutItems)));
      for(const r of hRows){
        const cleanDoc=String(r.doc_title||'数学精品讲义').replace(/（学生版）$/,'');
        titles.set('handout:'+r.id,`${cleanDoc} · 第 ${r.ordinal} 题`);
      }
    }catch(error){if(!missingTable(error))throw error;}
  }
  for(const r of rows){
    const custom=titles.get(r.kind+':'+r.item);
    if(custom)r.title=custom;
  }
}
async function list(db,env,scope,query,today,subjects){
  const source=query.get('source'),subject=query.get('subject'),state=query.get('state')||'pending';
  const status={
    pending:'m.streak<2',
    due:"m.streak<2 AND m.pending_answer IS NULL AND max(m.last_on,coalesce(m.checked_on,''))<?",
    observing:'m.streak=1',
    cleared:'m.streak=2',
    all:'1'
  };
  if(!Object.hasOwn(status,state)||source&&!sources.includes(source)||subject&&!subjects.includes(subject))fail('筛选条件无效。',400);
  const where=scope.sql+' AND '+status[state] + (source?' AND m.source=?':'')+(subject?' AND m.subject=?':'');
  const params=[...scope.params,...(state==='due'?[today]:[]),...[source,subject].filter(Boolean)];
  const page=numberPage(query.get('page'));
  const rows=await all(db.prepare(`SELECT m.*,
    CASE kind WHEN '100d' THEN (SELECT chapter FROM art_100d_items i WHERE i.item_id=m.item)
    WHEN '120d' THEN (SELECT module FROM art_120d_questions q WHERE q.question_id=m.item)
    WHEN 'classic' THEN '古诗文过关' WHEN 'variant' THEN '同考点加练'
    WHEN 'handout' THEN '数学精品讲义' WHEN 'mock' THEN '真题/手写模考' WHEN 'backfill' THEN '回填/靶向错题'
    WHEN 'qbank' THEN COALESCE((SELECT mn.title FROM question_bank qb LEFT JOIN manual_nodes mn ON mn.node_id=qb.manual_node_id WHERE qb.q_id=m.item), '考点过关错题')
    WHEN 'weekly' THEN (SELECT j.value->>'$.module' FROM art_weekly_exams w,json_each(w.question_snapshot_json) j
      WHERE w.student_id=m.student_id AND w.exam_id=m.attempt AND j.value->>'$.id'=m.item)
    ELSE (SELECT question_json->>'$.section' FROM art_gaokao_weekly_wrongs g WHERE g.student_id=m.student_id
      AND g.attempt_id=m.attempt AND g.question_id=m.item) END title
    FROM art_mistakes m WHERE ${where} ORDER BY m.streak=2, m.pending_answer IS NOT NULL,
    max(m.last_on,coalesce(m.checked_on,''))<? DESC,
    m.occurrences DESC,
    max(m.last_on,coalesce(m.checked_on,'')),m.id DESC LIMIT 16 OFFSET ?`).bind(...params,today,(page-1)*15));
  await enrichFourthSourceTitles(db,env,rows);
  return {items:rows.slice(0,15).map(r=>publicRow(r,today)),page,more:rows.length>15,subjects,today,summary:await summary(db,scope,today)};
}
async function original(db,env,r,staff=false){
  if(['mock','handout','backfill','qbank'].includes(r.kind))return loadMistakeQuestion(db,env,r,{staff});
  let q;
  if(r.kind==='classic'){
    const row=await db.prepare(`SELECT a.level,u.payload_json FROM art_classic_assignments a
      JOIN art_classic_units u USING(unit_id,revision) WHERE a.student_id=? AND a.assignment_id=? AND a.unit_id=?`)
      .bind(r.student_id,r.attempt,r.item).first();
    if(!row)fail('无法读取古诗文单元。',404);
    const u=JSON.parse(row.payload_json),advanced=row.level==='advanced';
    const expected=advanced?[...u.answers,String.fromCharCode(65+Number(u.advanced[2]))]:u.answers;
    q={stem:u.prompt+(advanced?'\n最后一空请填写选项字母。'+u.advanced[0]:''),options:advanced?
      u.advanced[1].map((v,i)=>String.fromCharCode(65+i)+'. '+v):[],expected,gradingMode:'cloze',blankCount:expected.length};
  }else if(r.kind==='variant'){
    const row=await db.prepare(`SELECT j.value question FROM art_daily_variants a,json_each(a.snapshot_json,'$.items') j
      WHERE a.student_id=? AND a.attempt_id=? AND j.value->>'$.id'=?`).bind(r.student_id,r.attempt,r.item).first();
    if(!row)fail('无法读取加练题。',404);
    q=JSON.parse(row.question);
  }else if(r.kind==='weekly'){
    const row=await db.prepare(`SELECT j.value question FROM art_weekly_exams w,json_each(w.question_snapshot_json) j
      WHERE w.student_id=? AND w.exam_id=? AND j.value->>'$.id'=?`).bind(r.student_id,r.attempt,r.item).first();
    if(!row)fail('未能读取原卷，请联系老师。',404);
    q=JSON.parse(row.question);
    q.images=publicQuestion({exam_id:r.attempt},q,staff).images;
  }else if(r.kind==='gaokao'){
    const row=await db.prepare(`SELECT a.student_id,a.attempt_id,a.subject_key,j.value AS question_json
      FROM art_gaokao_weekly_attempts a,json_each(a.paper_json,'$.questions') j
      WHERE a.status='graded' AND a.student_id=? AND a.attempt_id=? AND j.value->>'$.id'=?`)
      .bind(r.student_id,r.attempt,r.item).first();
    if(!row)fail('请先完成全科周考并核分。',409);
    const item=gaokaoWeeklyWrongQuestion(row,{staff});
    q={original:item,stem:item.stem,options:Array.isArray(item.choices)?item.choices:Object.entries(item.choices||{}).map(([key,text])=>({key,text})),
      images:item.images,expected:item.answer,analysis:item.explanation,gradingMode:needsSelfScore(item)?'rubric':item.kind==='fill'?'exact':'choice'};
  }else{
    const card=r.kind==='100d';
    const row=await db.prepare(card?'SELECT * FROM art_100d_items WHERE item_id=?':'SELECT * FROM art_120d_questions WHERE question_id=?').bind(r.item).first();
    if(!row||alias(row.subject_key)!==r.subject)fail('缺少原题，请联系教务。',404);
    q=(card?recitationQuestion:foundationQuestion)(row,r.slot,r.last_on,()=>null);
    q.images=(q.images||[]).map(pic=>{
      const name=String(pic?.key||pic?.url||pic).match(/([a-f0-9]{64}\.webp)$/)?.[1];
      return name?'/api/v1/art-'+r.kind+'/images/'+name:'';
    });
  }
  return q;
}
function prompt(q){
  return {stem:q.stem,images:q.images||[],options:q.options||[],blanks:q.gradingMode==='cloze'?q.blankCount:0,
    rubric:q.gradingMode==='rubric'};
}
const answerText=q=>Array.isArray(q.expected)?q.expected.join('、')||q.teacherContent:String(q.expected||q.teacherContent||'');
async function mark(db,student,b,today){
  const kind=b.kind;
  if(!['100d','120d','weekly','gaokao','classic','variant'].includes(kind)||typeof b.item!=='string'||typeof b.attempt!=='string')fail('请指定答卷和题目。',400);
  if(kind==='classic'||kind==='variant'){
    const from=kind==='classic'?`SELECT student_id,'classic','cn',unit_id,assignment_id,?,day_index FROM art_classic_assignments
        WHERE student_id=? AND assignment_id=? AND unit_id=? AND status='assigned' AND subject_key IN (SELECT value FROM json_each(?))`:
        `SELECT student_id,'variant',subject_key,j.value->>'$.id',attempt_id,?,day_index FROM art_daily_variants,json_each(snapshot_json,'$.items') j
        WHERE student_id=? AND attempt_id=? AND j.value->>'$.id'=? AND result_json IS NULL AND subject_key IN (SELECT value FROM json_each(?))`;
    await db.prepare('INSERT INTO art_mistake_events '+from+' ON CONFLICT DO NOTHING')
      .bind(today,student.studentId,b.attempt,b.item,JSON.stringify(student.subjects)).run();
    if(!await db.prepare('SELECT 1 FROM art_mistake_events WHERE student_id=? AND kind=? AND item=? AND attempt=?')
      .bind(student.studentId,kind,b.item,b.attempt).first())fail('请核对当前练习。');
    return {ok:true};
  }
  if(kind==='gaokao'){
    const stored=await db.prepare(`INSERT INTO art_mistake_events
      SELECT a.student_id,'gaokao',a.subject_key,?,a.attempt_id,?,a.week_index
      FROM art_gaokao_weekly_attempts a,json_each(a.paper_json,'$.questions') j
      WHERE a.student_id=? AND a.attempt_id=? AND a.status='active' AND a.closes_on>=?
      AND a.subject_key IN (SELECT value FROM json_each(?)) AND j.value->>'$.id'=? AND j.value->>'$.kind'<>'group'
      ON CONFLICT DO NOTHING`).bind(b.item,today,student.studentId,b.attempt,today,JSON.stringify(student.subjects),b.item).run();
    if(!stored.meta.changes&&!await db.prepare("SELECT 1 FROM art_mistake_events WHERE student_id=? AND kind='gaokao' AND item=? AND attempt=?")
      .bind(student.studentId,b.item,b.attempt).first())fail('请核对当前周考试卷。');
    return {ok:true};
  }
  const table=kind==='weekly'?'art_weekly_exams':kind==='120d'?'art_quiz_attempts':b.slot>100?'art_100d_review_attempts':'art_quiz_attempts';
  const target=kind==='weekly'?"status='active' AND exam_id=?":"state='active' AND substr(course,1,4)='"+kind+"' AND attempt_id=?";
  const sql=`SELECT subject_key,${kind==='weekly'?'week_index':'day_index'} slot FROM ${table}
    WHERE student_id=? AND ${target} AND EXISTS(SELECT 1 FROM json_each(${kind==='weekly'?'attempt_items_json':'item_ids_json'}) WHERE value=?)`;
  const args=[student.studentId,b.attempt,b.item];
  const row=await db.prepare(sql).bind(...args).first();
  if(!row||!student.subjects.includes(alias(row.subject_key)))fail('请先打开自己的有效答卷。',403);
  await db.prepare(`INSERT INTO art_mistake_events SELECT ?,?,?,?,?,?,? WHERE EXISTS(${sql}) ON CONFLICT DO NOTHING`)
    .bind(student.studentId,kind,alias(row.subject_key),kind==='100d'?b.item.replace(/^part:\d+:/,''):b.item,b.attempt,today,row.slot,...args).run();
  return {ok:true};
}
async function review(db,env,scope,b,today,action,grader){
  const row=await db.prepare(`SELECT * FROM art_mistakes WHERE ${scope.sql} AND id=? AND version=?`)
    .bind(...scope.params,b.id,b.version).first();
  if(!row)fail('记录已更新，请刷新复盘列表。');
  const staff=action==='grade';
  const item=publicRow(row,today);
  if(!staff&&!item.canCheck)fail('本题未到复测时间或已完成。');
  const q=await original(db,env,row,staff);
  if(action==='question')return {item,question:prompt(q)};
  let correct;
  if(staff){
    if(!row.pending_answer||typeof b.correct!=='boolean')fail('请先核对学员提交的答案。');
    correct=b.correct;
  }else{
    const answers=Array.isArray(b.answer)?b.answer:[b.answer];
    if(answers.length!==(prompt(q).blanks||1)||answers.some(a=>typeof a!=='string'||!a.trim()||a.length>4096))fail('请完成全部作答。',400);
    if(q.gradingMode==='rubric'){
      const saved=await db.prepare('UPDATE art_mistakes SET pending_answer=?,version=version+1 WHERE id=? AND version=? AND student_id=?')
        .bind(answers[0],row.id,row.version,row.student_id).run();
      if(!saved.meta.changes)fail('记录已更新，请刷新。');
      return {awaiting:true};
    }
    if(q.original)correct=autoGrade(q.original,answers[0],row.subject)===q.original.points;
    else {
    const keys=Array.isArray(q.expected)?q.expected:[q.expected];
    if(keys.length!==answers.length||keys.some(x=>!String(x??'').trim()))fail('该题需要老师核验。');
    correct=answers.every((value,i)=>gradeAnswerSmart(value,keys[i],{subject:row.subject,prompt:q.stem,
      questionType:q.gradingMode,choice:q.gradingMode==='choice'}).correct===true);
    }
  }
  const saved=await db.prepare(`INSERT INTO art_mistake_checks(student_id,mistake_id,version,day,correct,grader)
    SELECT student_id,id,version,?,?,? FROM art_mistakes WHERE id=? AND student_id=? AND version=?
      AND streak<2 AND last_on<? AND coalesce(checked_on,'')<? ON CONFLICT DO NOTHING`)
    .bind(today,Number(correct),grader,row.id,row.student_id,row.version,today,today).run();
  if(!saved.meta.changes)fail('本次复测已处理，请刷新。');
  return {correct,streak:correct?row.streak+1:0,expected:answerText(q),analysis:q.analysis||''};
}
async function staffData(db,env,actor,action,b,query,today){
  if(!actor||actor.trial||actor.shared||!['admin','teacher'].includes(actor.role))fail('无权访问。',403);
  const id=query.get('studentId')||b?.studentId;
  let scope={sql:'1',params:[]};
  if(actor.role==='teacher'||id){
    const pupil=(await staffRoster(db,actor)).find(r=>r.studentId===id);
    if(!pupil)fail('仅限已分配的学员。',403);
    const link=actor.role==='teacher'&&actor.sessionAccount?await requireRoleStudent(db,actor,id,'teacher'):null;
    const allowed=(link?.assignedSubjectKeys||pupil.subjectKeys).map(alias);
    await syncFourthSourceMistakes(db,env,id,allowed,today);
    scope={sql:'student_id=? AND subject IN (SELECT value FROM json_each(?))',params:[id,JSON.stringify(allowed)]};
  }
  if(action==='grade')return review(db,env,scope,b,today,action,actor.accountId||actor.studentId);
  const held=await all(db.prepare(`SELECT * FROM art_mistakes WHERE ${scope.sql} AND pending_answer IS NOT NULL ORDER BY id LIMIT 12`).bind(...scope.params));
  const pending=await Promise.all(held.map(async r=>{
    const q=await original(db,env,r,true);
    return {...publicRow(r,today),question:prompt(q),answer:r.pending_answer,expected:answerText(q)};
  }));
  return {summary:await summary(db,scope,today),pending};
}

export async function handleArtLearning(request,env,url,services,today=defaultTodayShanghaiIso()){
  const action=url.pathname.slice('/api/v1/art-learning/'.length),query=url.searchParams;
  const send=(body,status=200)=>services.reply(body,status,{'Cache-Control':'private, no-store'});
  try{
    if(!['week','history','list','summary','question','check','mark','staff','grade','paper-create','paper-submit','paper-history'].includes(action))fail('无此操作。',404);
    const write=['mark','question','check','grade','paper-create','paper-submit'].includes(action);
    if(request.method!==(write?'POST':'GET'))fail('请求方式错误。',405);
    if(request.headers.get('Sec-Fetch-Site')==='cross-site'||write&&!services.sameOrigin(request,url))fail('无权访问。',403);
    const db=env.DB.withSession?.('first-primary')||env.DB;
    const body=write?await services.readJsonBody(request,65536):{};
    if(!body||typeof body!=='object'||Array.isArray(body))fail('提交内容无效。',400);
    if(action==='staff'||action==='grade')return send(await staffData(db,env,await services.resolveAccessIdentity(request,env,url),action,body,query,today));
    const student=await studentIdentity(request,env,url,services);
    if(student.sessionAccount&&['archived','free'].includes(student.membershipStatus)&&!student.membershipAccess?.premium)fail('请使用已开通的学员账号。',403);
    const access=await getMembershipAccess(db,student);
    const allowed=s=>membershipAllows(access,'art',s);
    student.subjects=student.subjects.filter(allowed);
    if(action==='week'||action==='history'){
      if(!student.subjects.length)fail('请先开通相应课程。',403);
      return send(await weeklyOverview(db,student,today,action==='history'?numberPage(query.get('page')):0,{summary:action==='week'&&query.get('summary')==='1'}));
    }
    // Daily training has nine subjects. The weekly exam's six-subject fallback
    // must never suppress authorized daily items, or grant access to another exam.
    const override=await getStudentArtSubjectOverride(db,student.studentId);
    const daily=dailySubjects.filter(s=>allowed(s)&&(!override||override.includes(s)));
    if(!daily.length&&!student.subjects.length)fail('请先开通相应课程。',403);
    const allAllowed=[...new Set([...student.subjects,...daily])];
    const scope={sql:`student_id=? AND ((source='weekly' AND subject IN (SELECT value FROM json_each(?)))
      OR (source IN ('recitation','practice') AND subject IN (SELECT value FROM json_each(?)))
      OR (source='handout' AND subject IN (SELECT value FROM json_each(?))))`,
      params:[student.studentId,JSON.stringify(student.subjects),JSON.stringify(daily),JSON.stringify(allAllowed)]};
    if(['summary','list','paper-create'].includes(action)){
      await syncFourthSourceMistakes(db,env,student.studentId,allAllowed,today);
    }
    if(action==='summary')return send(await summary(db,scope,today));
    if(action==='mark')return send(await mark(db,['weekly','gaokao'].includes(body.kind)?student:{...student,subjects:daily},body,today));
    await rejectOtherArtQuiz(db,student.studentId,'',today);
    if(action==='list'){
      const active=await all(db.prepare(`SELECT DISTINCT subject FROM art_mistakes WHERE ${scope.sql}`).bind(...scope.params));
      return send(await list(db,env,scope,query,today,[...new Set([...student.subjects,...active.map(r=>r.subject)])]));
    }
    if(action==='paper-create')return send(await createMistakePaper(db,env,scope,student.studentId,body,today));
    if(action==='paper-submit')return send(await submitMistakePaper(db,env,scope,student.studentId,body,today,()=>summary(db,scope,today)));
    if(action==='paper-history')return send(await mistakePaperHistory(db,student.studentId,query.get('paperId')));
    return send(await review(db,env,scope,body,today,action,'auto'));
  }catch(error){
    if(!error.status)console.error('Art learning:',action,error.message);
    return send({error:error.code||'art_learning_error',message:error.status?error.message:'学习记录暂时无法读取，请重试。'},error.status||503);
  }
}

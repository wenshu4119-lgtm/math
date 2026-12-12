import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {trainingStudent} from './training-student.mjs';
import {FULL_MANUAL_CATALOG} from '../../manual-catalog.mjs';
import {ensureEvidence,evidenceWrite} from '../../src/mastery-evidence.mjs';
import {recordFamilyPhaseGrade} from '../../family-report.mjs';

export const familyPath='/api/v1/combat/family-report/phase-mocks';
export const staffPath='/api/teacher/stage-review';
export async function sampleFamily(){
  const f=await trainingStudent();
  const {sql,studentId,student,admin,password,env,accepted,call}=f;
  for(const name of ['20261213_deeptutor_sessions','20261208_teacher_classroom','20261220_teacher_lesson_notice_reads',
    '20261221_teacher_lesson_closure','20261222_student_blind_practice','20261220_student_file_archives',
    '20261210_art_100d_universal','20261210_art_120d_foundation','20261210_art_closed_quiz','20270104_art_study_progress',
    '20261210_art_recitation_review','20261210_art_parent_reports','20261227_art_gaokao_weekly','20261214_exam_photo_diagnoses']){
    sql.exec(readFileSync(new URL('../../migrations/'+name+'.sql',import.meta.url),'utf8'));
  }
  env.PARENT_REPORT_LINK_SECRET=crypto.randomUUID();
  const auth=async(path,input)=>{
    const response=await call('/api/auth/'+path,'',input);assert.ok(response.ok);
    return response.headers.getSetCookie()[0].split(';')[0];
  };
  const parent=await auth('register',{username:'parent-growth',password,displayName:'隔离家长甲',role:'parent',
    studentDisplayName:'另一位孩子',gradeBand:'junior'});
  const {bindCode}=await accepted(call('/api/student/bind-code',student));
  await accepted(call('/api/parent/bind',parent,{bindCode}));
  sql.prepare("UPDATE student_profiles SET display_alias='案例私密姓名甲' WHERE student_id=?").run(studentId);
  const learner=sql.prepare('SELECT id FROM users WHERE student_id=?').get(studentId).id;
  const staff=async(username,assign)=>{
    await accepted(call('/api/admin/accounts',admin,{role:'teacher',username,displayName:username,password,subjectKeys:['math']}));
    const teacherId=sql.prepare('SELECT id FROM users WHERE username=?').get(username).id;
    if(assign)await accepted(call('/api/admin/assignments',admin,{teacherId,studentId:learner,subjectKey:'math',status:'active'}));
    return auth('login',{account:username,password});
  };
  const teacher=await staff('growth-teacher',true);
  const other=await staff('another-teacher',false);
  const nodes=FULL_MANUAL_CATALOG.senior.math.flatNodes.slice(0,2);
  const before=days=>new Date(Date.now()-days*86400000).toISOString();
  const plan={startDate:before(18).slice(0,10),studyMode:'full_time',maxScore:150,subjectPlan:{label:'数学'},
    strategicSkipNodeIds:[],delivery:{effectiveDays:160,course:{subjectKey:'math'}}};
  sql.prepare(`INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,
    daily_minutes,plan_json,started_at,created_at,updated_at)
    VALUES ('growth-plan',?,'math','senior',50,95,?,120,?,?,?,?)`).run(
      studentId,before(-160).slice(0,10),JSON.stringify(plan),plan.startDate,plan.startDate,plan.startDate);
  for(let i=0;i<8;i++){
    const date=before(15-i);
    const data={nodeIds:nodes.map(n=>n.nodeId),topics:nodes.map(n=>({nodeId:n.nodeId,nodeTitle:n.title}))};
    sql.prepare(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,
      lesson_json,status,completed_at,completed_by) VALUES (?,?,'growth-plan','g','senior','math',?,?,?,'done',?,'teacher')`)
      .run('lesson_growth_'+i,studentId,i+1,date.slice(0,10),JSON.stringify(data),date);
  }
  for(const [k,node] of nodes.entries())for(const n of [1,2]){
    const id='phase_'+k+'_'+n;
    sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
      answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant) VALUES (?,'senior','math',?,'基础','填空题',
      ?,?,'逐项检查，从小到大列出所有不同元素。',?,?,'approved',1)`)
      .run(id,node.nodeId,'集合 {1,2,'+(3+k*2+n)+'} 中最大的元素是多少？',String(3+k*2+n),'h'+id,'s'+id);
  }
  await ensureEvidence(env.DB);
  const trials=[1,2].map(k=>({
    sourceId:'cycle:probe-'+k,stage:'senior',subjectKey:'math',nodeId:nodes[0].nodeId,recordedAt:before(4-k),
    kind:'independent',retestStatus:'delayed',verifiedBy:'系统',source:'自动核验',sampleSize:2,numerator:k,denominator:2,
    items:[0,1].map(i=>({id:'fresh_'+k+'_'+i,given:'私有原答甲',novel:true,correct:k>i,unsure:false}))
  }));
  await evidenceWrite(env.DB,studentId,trials,{sql:'1',args:[]}).run();
  const scope={stage:'senior',userId:studentId,allowedSubjects:['math']};
  const get=()=>accepted(call(familyPath+'?stage=senior',student));
  const checkpoints=(await get()).checkpoints;
  assert.equal(checkpoints.length,2);
  const original=(n,mark=true)=>({stage:'senior',subjectKey:'math',checkpointId:checkpoints[n].id,
    grades:checkpoints[n].parts[0].questionIds.map(questionId=>({questionId,isCorrect:mark}))});
  const history=async n=>recordFamilyPhaseGrade(env.DB,scope,original(n),Date.parse(before(6-5*n)));
  const readPaper=n=>accepted(call(staffPath+'?'+new URLSearchParams({studentId,subjectKey:'math',checkpointId:checkpoints[n].id}),teacher));
  const teacherBody=(n,detail,correct=1)=>({studentId,subjectKey:'math',checkpointId:checkpoints[n].id,
    confirmed:true,version:detail.version,minutes:20,grades:detail.questions.map((q,index)=>({id:q.id,correct:index<correct}))});
  const report=async()=> (await accepted(call('/api/parent/report?studentId='+encodeURIComponent(studentId),parent))).report;
  return {...f,teacher,other,parent,bindCode,nodes,report,history,get,checkpoints,original,teacherBody,readPaper};
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { readSummaryArt } from '../src/admin-summary-art.mjs';
import { artStudyDate } from '../src/art-study-cycle.mjs';
import { artRecitationReviewTotalsStatement } from '../src/art-recitation-cycle.mjs';

const start = '2026-12-08';
const roster = (id,keys=['math']) => ({id,keys,start100:start,start120:start});

function isolated(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  for (const name of ['art_100d_universal','art_120d_foundation','art_closed_quiz','art_recitation_review','art_weekly_exams']) {
    sql.exec(readFileSync(new URL('../migrations/20261210_'+name+'.sql',import.meta.url),'utf8'));
  }
  sql.exec(`INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('a','${start}'),('b','${start}');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('a','${start}'),('b','${start}');`);
  const calls = [];
  const statement = (source,params=[]) => ({
    bind: (...args)=>statement(source,args),
    async all() {
      calls.push(source);
      return {results:sql.prepare(source).all(...params)};
    }
  });
  const db = {prepare:statement,batch:async list=>Promise.all(list.map(item=>item.all()))};
  const card = sql.prepare(`INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,chapter,
    teacher_recite_content,student_test_content) VALUES (?,?,?,?,?,'教师内容','学生内容')`);
  const question = sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,
    stem,answer,grading_mode) VALUES (?,?,?,?,?,'题面','参考答案','choice')`);
  const mark = sql.prepare(`INSERT INTO art_100d_progress(student_id,day_index,subject_key,total,wrong_ids,light,
    graded_on,last_attempt_on) VALUES (?,?,'math',?,?,?,'${start}','${start}')`);
  return {sql,db,card,question,mark,calls};
}

test('第一轮按实际科目、各课程开班日和计划日统计，排除周一、未来日期和非正式作答',async t=>{
  const {db,sql,card,question,mark,calls}=isolated(t);
  for (let day=1; day<=8; day++) card.run('c'+day,'math',day,day,'函数');
  card.run('geo','geo',1,1,'地形');
  question.run('q1','physics',1,1,'牛顿定律');
  question.run('q2','physics',2,2,'匀变速');
  mark.run('a',1,1,'["c1"]','red');
  mark.run('b',1,1,'[]','green');
  sql.exec(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,
      progress_version,state,result_json,submitted_at) VALUES
    ('short','100d','a',2,'math','initial','["part:2"]',0,'submitted','{"short":true,"total":1}','2026-12-09'),
    ('retry','100d','a',3,'math','wrong_only','["c3"]',0,'submitted','{"queueOnly":true,"total":1}','2026-12-10'),
    ('self','120d','a',1,'physics','initial','["q1"]',0,'submitted','{"awaitingTeacher":true,"pendingCount":1}','2026-12-15');
    PRAGMA query_only=ON`);
  const person = {...roster('a',['math','phys']),start120:'2026-12-15'};
  const monday = await readSummaryArt(db,[person,person],'2026-12-14','2026-12-14');
  assert.equal(monday.tasks.length,6);
  assert.equal(monday.tasks[0].right,0);
  assert.deepEqual(monday.tasks[0].points,[]);
  calls.length=0;
  const {tasks}=await readSummaryArt(db,[person],'2026-12-15',start);
  assert.equal(calls.length,3);
  assert.deepEqual(tasks[0],{id:'a',day:1,date:start,key:'math',kind:'背诵过关',n:1,
    graded:1,right:0,done:true,pass:false,points:['函数']});
  assert.equal(tasks.length,8);
  assert.ok(tasks.every(row=>row.id==='a' && row.date!=='2026-12-14' && row.date<='2026-12-15'));
  assert.equal(tasks.filter(row=>row.done).length,1);
  assert.deepEqual(tasks.find(row=>row.key==='phys'),{id:'a',day:1,date:'2026-12-15',key:'phys',
    kind:'基础训练',n:1,graded:0,right:0,done:false,pass:false,points:[]});
});

test('按未舍入原始分子分母计算绿灯，错题按章节去重，已批结果与计划量分开',async t=>{
  const {db,sql,card,question,mark}=isolated(t);
  for (let i=1;i<=109;i++) card.run('c'+i,'math',1,i,'集合');
  for (let i=1;i<=10;i++) question.run('q'+i,'chemistry',1,i,'离子反应');
  mark.run('a',1,109,JSON.stringify(Array.from({length:11},(_,i)=>'c'+(i+1))),'green');
  mark.run('b',1,108,'[]','green');
  sql.exec(`INSERT INTO art_120d_progress(student_id,day_index,subject_key,total,wrong_ids,light,
    graded_on,last_attempt_on,review_open_on,submission_hash)
    VALUES ('a',1,'chemistry',10,'["q1"]','green','${start}','${start}','${start}',printf('%064d',1));
    PRAGMA query_only=ON`);
  const {tasks}=await readSummaryArt(db,[roster('a',['math','chem']),roster('b')],start,start);
  const [cards,chem,other]=tasks;
  assert.equal(tasks.length,3);
  assert.equal(cards.right,98);
  assert.equal(cards.pass,false); // 98/109 rounds to 90% but is below 90%
  assert.deepEqual(cards.points,['集合']);
  assert.equal(chem.pass,true);
  assert.deepEqual(chem.points,['离子反应']);
  assert.equal(other.done,false);
  assert.equal(other.pass,false);
  assert.equal(other.n,109);
  assert.equal(other.graded,108);
  assert.doesNotMatch(JSON.stringify(tasks),/参考答案|教师内容|学生内容/);
});

test('第 101–120 天优先使用已生成的复习单，未生成的计划按原选卡算法只读计算',async t=>{
  const {db,sql,card,mark,question}=isolated(t);
  card.run('c1','math',1,1,'公式');
  card.run('c2','math',2,2,'定义');
  card.run('c3','math',7,3,'函数');
  for (let i=4;i<=18;i++) card.run('c'+i,'math',100,i,'几何');
  mark.run('a',7,1,'["c3"]','red');
  question.run('q120','math',120,1,'圆锥曲线');
  const today = artStudyDate(start,121);
  sql.exec(`INSERT INTO art_100d_review_items VALUES ('b',101,'math','c1',1);
    INSERT INTO art_100d_review_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
    VALUES ('b',101,'math',1,'["c1"]','red','${today}','${today}');
    PRAGMA query_only=ON`);
  const {tasks,warnings}=await readSummaryArt(db,[roster('a'),roster('b')],today,start);
  const cards=tasks.filter(row=>row.kind==='背诵过关' && row.day>=101);
  assert.ok(tasks.every(row=>row.day<=120));
  assert.equal(tasks.find(row=>row.kind==='基础训练').day,120);
  assert.equal(cards.find(row=>row.id==='a' && row.day===101).n,3);
  assert.ok(warnings.length);
  for (const id of ['a','b']) {
    for (let day=101;day<=120;day++) {
      const {results} = await artRecitationReviewTotalsStatement(db,id,day).all();
      const row = cards.find(task=>task.id===id && task.day===day);
      assert.equal(row?.n,results[0]?.total,id+' Day '+day);
    }
  }
  assert.deepEqual(cards.find(row=>row.id==='b' && row.day===101).points,['公式']);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_100d_review_items').get().n,1);
});

test('同科只取最近两次已批正式周测，按教学周排序且保留北京时间，排除随练和待批',async t=>{
  const {db,sql}=isolated(t);
  const exam = sql.prepare(`INSERT INTO art_weekly_exams(exam_id,student_id,subject_key,week_index,
      opens_on,practice,status,question_snapshot_json,attempt_items_json,result_json,created_at,submitted_at,graded_at)
    VALUES (?,'a',?,?,'2026-12-13',?,?,'[{}]','["q"]','{}','2026-12-13','2026-12-13',?)`);
  const item = sql.prepare(`INSERT INTO art_weekly_exam_items(exam_id,student_id,subject_key,week_index,item_id,
      source_type,source_day,correct,points,earned,graded_at) VALUES (?,'a',?,?,?,'120d',1,0,5,?,?)`);
  for (const [id,key,week,practice,date,score] of [
    ['old','math',1,0,'2027-01-01',0],['prev','math',2,0,'2026-12-21',4],
    ['latest','math',3,0,'2026-12-27T16:00:00Z',4.5],['held','math',4,0,null,0],
    ['practice','math',4,1,'2027-01-04',5],['other','cn',1,0,'2026-12-13',3],
    ['wrong-subject','geo',1,0,'2026-12-13',1],['future','math',5,0,'2027-01-10',2]
  ]) {
    exam.run(id,key,week,practice,date?'graded':'awaiting_review',date);
    if (date) item.run(id,key,week,'q',score,date);
  }
  item.run('latest','math',3,'q2',5,'2026-12-27T16:00:00Z');
  sql.exec('PRAGMA query_only=ON');
  const {exams}=await readSummaryArt(db,[roster('a',['math','cn'])],'2027-01-05','2027-01-05');
  assert.deepEqual(exams,[
    {id:'a',key:'cn',score:3,max:5,date:'2026-12-13',prev:null,prevMax:null,prevDate:null},
    {id:'a',key:'math',score:9.5,max:10,date:'2026-12-28',prev:4,prevMax:5,prevDate:'2026-12-21'}
  ]);
});

test('无学员不访问数据库，跨班次共用批量查询且仅返回已开课任务',async t=>{
  const {db,sql,card,calls}=isolated(t);
  assert.deepEqual(await readSummaryArt(db,[],start,start),{tasks:[],exams:[],warnings:[]});
  assert.equal(calls.length,0);
  card.run('c1','math',1,1,'函数');
  sql.exec('PRAGMA query_only=ON');
  const people=Array.from({length:64},(_,i)=>roster('p'+i));
  people.push({...roster('future'),start100:'2026-12-15',start120:'2026-12-15'});
  const {tasks}=await readSummaryArt(db,people,start,start);
  assert.equal(tasks.length,64);
  assert.equal(calls.length,7);
  assert.equal(new Set(tasks.map(task=>task.id)).size,64);
});

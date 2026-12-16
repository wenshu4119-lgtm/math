import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewedBankQuestion, reviewedHandout, reviewedGuide, countQuestion, reviewedTraining, trainingDetail,
  reviewedRecitation} from '../src/reviewed-curriculum.mjs';
import {gradeQbankAnswer} from '../qbank-practice.mjs';
import {scoreQuizQuestions} from '../src/art-120d.mjs';
import {validateArt120dDetail} from '../src/art-120d-explanations.mjs';
import {createRequire} from 'node:module';
const katex=createRequire(import.meta.url)('../public/vendor/katex-0.19.1/katex.min.js');

test('计数题按数位穷举，与补集和分类独立一致，0 开头的变式保持 42',()=>{
  function count(first) {
    const result={};
    for (let n=100;n<=999;n+=2) {
      const digits=[...String(n)].map(Number);
      if (new Set(digits).size!==3 || !digits.some(n=>[1,2].includes(n)) || digits.some(n=>n<first||n>=first+6)) continue;
      result[digits[2]]=(result[digits[2]]||0)+1;
    }
    return result;
  }
  assert.deepEqual(count(1),{2:20,4:14,6:14});
  assert.equal(Object.values(count(0)).reduce((a,b)=>a+b),42);
  const row={q_id:countQuestion,subject_key:'math',question_type:'填空',answer_text:'$42$',options_json:'[]',
    math_study_json:'["60-12=42","20+28=42","20+32-6-4=42"]'};
  assert.equal(gradeQbankAnswer(row,'48').correct,true);
  assert.equal(gradeQbankAnswer(row,'42').correct,false);
  assert.deepEqual(JSON.parse(reviewedBankQuestion(row).math_study_json),['60-12=48','20+28=48','20+32-6-4=42']);
  assert.equal(row.answer_text,'$42$');
});

test('教师及学员题号逐对纠正，四栏无跨题提示，公式全部可解析',()=>{
  for (const [id,include,exclude] of [['333-010',/二项分布/,/棱锥/],['356-010',/二项分布/,/棱锥/],
    ['143-061',/t\^2=n\/m/,/t\^2=m\/n/],['199-061',/t\^2=n\/m/,/条件概率/],
    ['184-008',/中位线/,/分母|组合|对数/],['128-008',/中位线/,/分母|组合|对数/],
    ['003-001',/没有涂色/,/分母/],['051-001',/没有涂色/,/分母/]]) {
    const row=reviewedHandout({id:'jj-doc-'+id.replace('-','-q-'),stem_json:'[]',options_json:'[]',explanation_json:'[]'});
    assert.match(row.explanation_json,include);
    assert.doesNotMatch(row.explanation_json,exclude);
    const panels=JSON.parse(row.explanation_json);
    assert.equal(panels.length,4);
    for(const part of panels.flatMap(p=>p.runs)) if(part.latex) katex.renderToString(part.latex,{throwOnError:true});
  }
  const guide=reviewedGuide({lesson_json:'{"conditions":"xinmathbb R","point":"undefined 1 分"}',section_id:'kbsection_senior_math_rja19_elective2_5_3'});
  assert.equal(guide.conditions,'x\\in\\mathbb{R}');
  assert.match(guide.point,/单调|增区间/);
  assert.match(katex.renderToString(guide.conditions),/∈/);
  const mid=580/7;
  assert.ok(80.7<mid && mid<85);
  assert.equal(160*.5+40/.5,160);
  assert.equal(Array.from({length:100},(_,i)=>100+i).find(m=>m*(200-m)<=6400),160);
  assert.ok(Math.abs(4*Math.sqrt(7)*(2+4)*Math.sqrt(2)/2 - 12*Math.sqrt(14))<1e-12);
});

test('Day 5 核对原图后，数学第 22 至 26 题可在同一份闭卷中自动核对',async()=>{
  const data=['38bb6698a0280a9e3d','661a8d17a31ff1caf4','87f79b465cadf669c0','c48ddbb89566e8efc6','ed13ec695aba980d9c'];
  const rows=data.map((hash,i)=>({question_id:'art120d-math-'+hash,subject_key:'math',sequence:i+22,grading_mode:'rubric',
    stem:'旧题干',answer:'依据原书',options:'[]',images:'[]',solution_images:'[]',analysis:''}));
  for (const row of rows) {
    assert.ok(validateArt120dDetail(trainingDetail(row.question_id)).ok);
    assert.notEqual(reviewedTraining(row).answer,row.answer);
  }
  const answers=Object.fromEntries(rows.map((r,i)=>[r.question_id,['DCA','(1,3)','(-1,3)','1<x<3','C'][i]]));
  const results=await scoreQuizQuestions(rows,{answers},{},null,'test',{},{selfScoreRubrics:true});
  assert.deepEqual(results.map(q=>q.correct),[true,true,true,true,true]);
  const card=reviewedRecitation({item_id:'art100dv2-8355b2e400491949caafdd4655d75d',content:'《立在地球边上放号》\\n红烛'});
  assert.match(card.content,/《红烛》/);
});

test('已暂停摸底题在旧任务和讲解路径统一显示 48；纯题面绝不增加答案字段',async t=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {d1}=await import('./helpers/senior-math-d1.cjs');
  const {hydrateTaskQuestions}=await import('../art-sprint-engine.mjs');
  const {getQuestionFullDeepStudyAndTrackView}=await import('../art-sprint-loops.mjs');
  const raw={q_id:countQuestion,stem_text:'三个不同数字，组成满足条件的偶数。'};
  assert.deepEqual(reviewedBankQuestion(raw),raw);
  assert.deepEqual(reviewedBankQuestion({...raw,answer_text:null}),{...raw,answer_text:null});
  assert.equal(reviewedBankQuestion({questionId:countQuestion,answer:'42'}).answer,'48');
  assert.equal(reviewedBankQuestion({questionId:'other',answer:'42'}).answer,'42');
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  const binding=d1(db,['schema.sql']);
  db.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status,math_study_json)
    VALUES (?,'senior','math','senior_math_c2_i6','基础','填空',?,'[]','$42$','60-12=42','correct-legacy','sig-test','approved',?)`)
    .run(countQuestion,raw.stem_text,JSON.stringify({check:'20+28=42',variant:'20+32-6-4=42'}));
  const [source]=await hydrateTaskQuestions(binding,[countQuestion]);
  assert.equal(source.answer,'48');
  assert.match(source.analysis,/48/);
  const {question}=await getQuestionFullDeepStudyAndTrackView(binding,{qId:countQuestion});
  assert.equal(question.answer,'48');
  assert.equal(question.mathStudy.check,'20+28=48');
  assert.equal(question.mathStudy.variant,'20+32-6-4=42');
  assert.equal(db.prepare('SELECT answer_text FROM question_bank').get().answer_text,'$42$');
});

test('专题与考点标题展示校订可重复应用，历史订正标签不改原分，未公开答案的预览仍为纯题面',async()=>{
  const {courseTitle,reviewedTrainingHistory}=await import('../src/reviewed-curriculum.mjs');
  for(const [source,title] of [
    ['专题三数函 · 考点2函数的基本性质','专题三函数 · 考点2函数的基本性质'],
    ['专题七平而向量 · 考点3平面向量的数量积','专题七平面向量 · 考点3平面向量的数量积'],
    ['专题十三统 · 考点1随机抽样','专题十三统计 · 考点1随机抽样'],
    ['专题十四概 · 考点5概率与统计的综合问题','专题十四概率 · 考点5概率与统计的综合问题'],
    ['专题四词动 · 考点1动词短语','专题四动词 · 考点1动词短语'],
    ['专题十二场磁 · 考点1磁场磁感应强度安培力','专题十二磁场 · 考点1磁场、磁感应强度与安培力'],
    ['专题十二场磁 · 考点2洛伦兹力带电粒子在磁场中的运动','专题十二磁场 · 考点2洛伦兹力与带电粒子在磁场中的运动'],
    ['阶段检测鬈(四)','阶段检测卷(四)'],['法治社厶','法治社会'],['微专题教列的递推关系','微专题数列的递推关系'],
    ['专题十三人体的内环境与稳态','专题十三人体的内环境与稳态']
  ]){
    assert.equal(courseTitle(source),title);
    assert.equal(courseTitle(title),title);
  }
  const prompt={id:'art120d-math-c48ddbb89566e8efc6',stem:'旧题面'};
  assert.deepEqual(reviewedTrainingHistory(prompt),prompt);
  const old={...prompt,teacherContent:'原书',correct:false,gradeSource:'教师复核',parts:[{submitted:'(0,2)',expected:'原书'}]};
  const current=reviewedTrainingHistory(old);
  assert.equal(current.correct,false);assert.equal(current.needsRecheck,true);
  assert.equal(current.gradeSource,'教师复核');assert.equal(current.answer,'(1,3)');
  assert.deepEqual(current.parts,[{submitted:'(0,2)',expected:'(1,3)'}]);
  assert.equal(old.parts[0].expected,'原书');assert.deepEqual(reviewedTrainingHistory(current),current);
});

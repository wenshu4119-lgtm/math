import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { ART_TEACHING_API_PREFIX, handleArtTeaching } from '../src/art-weekly-staff.mjs';

const schema = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const teacherId = `acct_${'a'.repeat(32)}`;
const accountA = `acct_${'b'.repeat(32)}`;
const TODAY = '2026-12-10';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(schema('../schema.sql'));
  sqlite.exec(schema('../paper-worker.mjs').match(/CREATE TABLE IF NOT EXISTS art_node_light_table .*?(?=`)/u)[0]);
  for (const name of ['art_100d_universal','art_120d_foundation','art_closed_quiz','art_recitation_review','art_mock_papers','art_weekly_exams']) {
    sqlite.exec(schema(`../migrations/20261210_${name}.sql`));
  }
  const db = { prepare(query) {
    const bind = (...args) => ({ first: async () => sqlite.prepare(query).get(...args),
      all: async () => ({ results: sqlite.prepare(query).all(...args) }),
      run: async () => ({ meta: sqlite.prepare(query).run(...args) }) });
    return { ...bind(), bind };
  }, async batch(stmts) { return Promise.all(stmts.map(stmt => stmt.all())); } };
  const actors = { admin: { role:'admin' }, teacher: { role:'teacher',accountId:teacherId,sessionAccount:true },
    student: { role:'student',studentId:'s1' } };
  const services = { reply:(body,status,headers) => Response.json(body,{ status,headers }),
    sameOrigin:request => !request.headers.has('Cross-Site'), resolveAccessIdentity:request => actors[request.headers.get('Actor')],
    readJsonBody:request => request.json() };
  sqlite.exec(`INSERT INTO student_profiles (student_id, display_alias, stage, grade_label, enrollment_category, province)
    VALUES ('s1','学员甲','senior','高三','graduation_sprint','湖北'),('s2','学员乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date)
    VALUES ('p1','s1','学员甲','2026-12-08','2027-06-07'),('p2','s2','学员乙','2026-12-08','2027-06-07');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band) VALUES
      ('s1','${accountA}','student','art_full','["math","en"]','art'),
      ('${teacherId}','${teacherId}','teacher','online_member','[]',NULL);
    INSERT INTO teacher_student_assignments(id,student_id,teacher_id,assigned_by,subject_key,created_at)
      VALUES ('assignment','${accountA}','${teacherId}','${teacherId}','math',datetime('now'));
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('s1','2026-12-08'),('s2','2026-12-08');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('s1','2026-12-08'),('s2','2026-12-08');
    INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,volume,chapter,teacher_recite_content,student_test_content,answers)
    VALUES ('k1','math',1,1,'必修第一册','集合定义','§1.1 集合的概念'||char(10)||'核心要点 $a\\in A$','集合为 {{blank}}','["元素总体"]');
    INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,answer,analysis,grading_mode)
    VALUES ('q1','math',1,1,'集合','选择题干','A','教师解析','choice'),('q2','math',3,2,'集合','今日题干','2','今天解析','exact'),
    ('next-week','math',7,3,'函数','下一周题干','3','下一周解析','exact');
    INSERT INTO art_120d_release(id,question_count,subject_day_count) VALUES(1,120,120);
    INSERT INTO art_100d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
    VALUES ('s1',1,'math',1,'["k1"]','red','2026-12-08','2026-12-08');
    INSERT INTO art_120d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on,review_open_on,submission_hash)
    VALUES ('s1',1,'math',1,'[]','green','2026-12-08','2026-12-08','2026-12-08','${'c'.repeat(64)}'),
      ('s2',1,'math',1,'["q1"]','red','2026-12-08','2026-12-08','2026-12-08','${'c'.repeat(64)}'),
      ('s1',7,'math',1,'["next-week"]','red','2026-12-15','2026-12-15','2026-12-15','${'c'.repeat(64)}');
    INSERT INTO art_weekly_exams(exam_id,student_id,week_index,subject_key,opens_on,practice,mode,status,
      created_at,question_snapshot_json,attempt_items_json,result_json,submitted_at,graded_at)
    VALUES ('w1','s1',1,'math','2026-12-13',0,'offline','graded','2026-12-13','[{}]','["q1"]','{}','2026-12-13','2026-12-13');
    INSERT INTO art_weekly_exam_items(exam_id,student_id,week_index,subject_key,item_id,source_type,source_day,correct,points,earned,graded_at)
    VALUES ('w1','s1',1,'math','q1','120d',1,0,1,0,'2026-12-13');
    INSERT INTO knowledge_textbook_books(book_id,stage,subject_key,title,edition) VALUES('b1','senior','math','必修第一册','人教版');
    INSERT INTO knowledge_textbook_chapters(chapter_id,book_id,title) VALUES('c1','b1','集合');
    INSERT INTO knowledge_textbook_sections(section_id,chapter_id,title) VALUES('g1','c1','1.1 集合的概念');
    INSERT INTO knowledge_textbook_lesson_guides(section_id,review_status,reviewed_by,reviewed_at,textbook_ref,lesson_json)
    VALUES('g1','approved','admin','2026-12-08','人教版 · 第一册 · 集合的概念','{"overview":"集合","topics":[{"title":"定义"}]}');`);
  const request = async (actor, path, input) => {
    const url = new URL(ART_TEACHING_API_PREFIX + path,'https://mrxu.example/');
    const response = await handleArtTeaching(new Request(url,{ headers:{ Actor:actor },
      method: input ? 'POST' : 'GET', body: input ? JSON.stringify(input) : undefined }),{ DB:db },url,services,TODAY);
    return { code:response.status, type:response.headers.get('Content-Type'), body:response.headers.get('Content-Type').includes('json')
      ? await response.json() : new Uint8Array(await response.arrayBuffer()) };
  };
  return { request, sqlite };
}

test('staff dashboard binds scope, deduplicates daily and weekly wrong responders, and matches published chapters', async t => {
  const { request } = fixture(t);
  assert.equal((await request('student','overview?subject=math')).code,403);
  const admin = await request('admin','overview?week=1&subject=math');
  assert.equal(admin.code,200);
  assert.equal(admin.body.directory[0].cards[0].guide.id,'g1');
  assert.deepEqual(admin.body.directory[0].cards[0].formulas,['$a\\in A$']);
  assert.deepEqual(admin.body.wrong.map(({ id, attempted, missed }) => [id,attempted,missed]),[['q1',2,2],['k1',1,1]]);
  assert.deepEqual(admin.body.wrong[0].students.map(row => row.name).sort(),['学员乙','学员甲']);
  const teacher = (await request('teacher','overview?week=1&subject=math')).body;
  assert.deepEqual(teacher.matrix.map(row => row.id),['s1']);
  assert.equal(teacher.wrong[0].attempted,1);
  assert.ok(teacher.matrix[0].subjects.find(cell => cell.subject === 'en').permitted === false);
  assert.equal((await request('teacher','overview?week=1&subject=en')).code,403);
  const word = await request('teacher','export?week=1&subject=math&kind=wrong');
  assert.equal(word.code,200);
  assert.match(word.type,/wordprocessingml/u);
  assert.deepEqual([...word.body.slice(0,4)],[80,75,3,4]);
});

test('staff print endpoint strips all answers and validates scoped roster and worksheet before default-full paper grade', async t => {
  const { request } = fixture(t);
  const data = { course:'120d',subject:'math',studentIds:['s1'] };
  assert.equal((await request('teacher','daily/papers',{ ...data,studentIds:['s1','s2'] })).code,403);
  const response = await request('teacher','daily/papers',data);
  assert.equal(response.code,200);
  const [paper] = response.body.papers;
  assert.deepEqual(paper.questions,[{ id:'q2',stem:'今日题干',options:[],images:[] }]);
  assert.ok(!JSON.stringify(paper).includes('今天解析'));
  const input = { subject:'math',course:'120d',entries:[{ studentId:'s1',dayIndex:paper.dayIndex,
    worksheetToken:paper.worksheetToken,wrongIds:[] }] };
  const graded = await request('teacher','daily/grade',input);
  assert.equal(graded.body.results[0].ok,true);
  assert.equal(graded.body.results[0].progress.light,'green');
  assert.equal((await request('teacher','daily/grade',{ ...input,
    entries:[{ ...input.entries[0],worksheetToken:'stale' }] })).body.results[0].ok,false);
});

test('linked geography teacher prints a closed worksheet and sees only its graded weekly error', async t => {
  const { request, sqlite } = fixture(t);
  sqlite.exec(schema('../migrations/20261210_geo_120d.sql'));
  sqlite.exec(`UPDATE users SET subject_keys_json='["math","en","geo"]' WHERE student_id='s1';
    INSERT INTO teacher_student_assignments(id,student_id,teacher_id,assigned_by,subject_key,created_at)
      VALUES ('assignment-geo','${accountA}','${teacherId}','${teacherId}','geo',datetime('now'));
    INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,grading_mode)
      VALUES ('geo-3','geo',3,1,'河流地貌','判断河岸的侵蚀现象。','["A. 正确项","B. 干扰项"]','A','河流地貌参考解析。','choice'),
        ('geo-7','geo',7,2,'大气运动','下一教学周题干。','["A. 正确项","B. 干扰项"]','A','下周解析。','choice');`);
  const scope = { course:'120d', subject:'geo', studentIds:['s1'] };
  const printed = await request('teacher','daily/papers',scope);
  assert.equal(printed.code, 200, JSON.stringify(printed.body));
  const [paper] = printed.body.papers;
  assert.deepEqual(paper.questions.map(item => item.id), ['geo-3']);
  assert.ok(!JSON.stringify(paper).includes('参考解析'));
  const graded = await request('teacher','daily/grade',{ ...scope, entries:[{ studentId:'s1', dayIndex:3,
    worksheetToken:paper.worksheetToken, wrongIds:['geo-3'] }] });
  assert.equal(graded.body.results[0].ok, true, JSON.stringify(graded.body));
  assert.equal(graded.body.results[0].progress.light, 'red');
  const overview = await request('teacher','overview?week=1&subject=geo');
  assert.equal(overview.code, 200);
  assert.ok(overview.body.directory.some(day => day.foundationTopics.includes('河流地貌')));
  assert.ok(overview.body.directory.every(day => !day.foundationTopics.includes('大气运动')));
  assert.deepEqual(overview.body.wrong.map(({ id, attempted, missed }) => [id, attempted, missed]), [['geo-3',1,1]]);
  assert.equal(overview.body.matrix[0].subjects.find(cell => cell.subject === 'geo').light, 'red');
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { handleArtGaokaoWeekly, GAOKAO_WEEKLY_API_PREFIX as student, ADMIN_GAOKAO_WEEKLY_API_PREFIX as staff } from '../src/art-gaokao-weekly.mjs';
import { GAOKAO_WEEKLY_BLUEPRINTS, selectGaokaoWeeklySubjects } from '../src/art-gaokao-weekly-blueprints.mjs';
import { assembleGaokaoWeekly, loadWeeklyPool } from '../src/art-gaokao-weekly-pool.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const tuesday = '2026-12-08';
const monday = '2026-12-14';
const week2 = '2026-12-15';
const accountId = 'acct_' + 'a'.repeat(32);
const teacherId = 'acct_' + 'b'.repeat(32);
const questionImage = 'art-120d/' + 'a'.repeat(64) + '.webp';
const solutionImage = 'art-120d/' + 'b'.repeat(64) + '.webp';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(read('schema.sql'));
  const worker = read('paper-worker.mjs');
  for (const name of ['art_node_light_table', 'art_wrong_book']) {
    const sql = worker.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + name + ' .*?(?=\x60)'))[0];
    sqlite.exec(sql);
  }
  for (const migration of ['20261208_teacher_classroom', '20261210_art_100d_universal',
    '20261210_art_120d_foundation', '20261210_art_recitation_review', '20261221_teacher_lesson_closure', '20261227_art_gaokao_weekly']) {
    sqlite.exec(read('migrations/' + migration + '.sql'));
  }
  const db = { prepare(query) {
    const bind = (...args) => ({
      first: async () => sqlite.prepare(query).get(...args) ?? null,
      all: async () => ({ results: sqlite.prepare(query).all(...args) }),
      run: async () => ({ meta: sqlite.prepare(query).run(...args) }),
      execute() {
        const prepared = sqlite.prepare(query);
        return prepared.columns().length ? { results: prepared.all(...args) } : { meta: prepared.run(...args) };
      }
    });
    return { ...bind(), bind };
  }, async batch(stmts) {
    sqlite.exec('BEGIN');
    try {
      const result = stmts.map(stmt => stmt.execute());
      sqlite.exec('COMMIT');
      return result;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  } };
  const actors = {
    teacher: { role: 'teacher', accountId: teacherId, sessionAccount: true },
    admin: { role: 'admin', accountId: 'admin' },
    paid: { role: 'student', studentId: 'learner-b',
      membershipAccess: { subscriptions: [{ allowedBand: 'art', allowedSubject: 'math', scopeType: 'single_subject' }] } },
    a: { role: 'student', studentId: 'learner-a' },
    b: { role: 'student', studentId: 'learner-b' }
  };
  const reads = [];
  const bucket = { get: async key => {
    reads.push(key);
    return [questionImage, solutionImage].includes(key) ? { body: new Uint8Array([32]), size: 1 } : null;
  } };
  bucket.head = bucket.get;
  const services = {
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    sameOrigin: request => request.headers.get('Origin') !== 'https://outside.test',
    resolveAccessIdentity: request => actors[request.headers.get('Actor')]
  };
  sqlite.exec(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('learner-a','学员甲','senior','高三','graduation_sprint','湖北'),
      ('learner-b','学员乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band) VALUES
      ('learner-a','${accountId}','student','art_full','["math","cn","en","hist","geo","politics"]','art'),
      ('${teacherId}','${teacherId}','teacher','online_member','[]',NULL);
    INSERT INTO teacher_student_assignments(id,student_id,teacher_id,assigned_by,subject_key,created_at)
      VALUES ('assignment','${accountId}','${teacherId}','${teacherId}','math',datetime('now'));
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date)
      VALUES ('pa','learner-a','学员甲','${tuesday}','2027-07-31'),
        ('pb','learner-b','学员乙','${tuesday}','2027-07-31');
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('learner-a','${tuesday}'),('learner-b','${tuesday}');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('learner-a','${tuesday}'),('learner-b','${tuesday}');
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
      VALUES ('learned','senior','math','数学',3,'集合基础概念'),('future','senior','math','数学',3,'函数基础概念'),
        ('learned-green','senior','math','数学',3,'不等式概念'),('never-taught','senior','math','数学',3,'向量基础概念');
    INSERT INTO art_daily_tasks(task_id,profile_id,day_index,task_date,planned_nodes_json,lectured_at)
      VALUES ('done','pa',1,'${tuesday}','[{"nodeId":"learned"},{"nodeId":"learned-green"}]','2026-12-08T01:00:00Z'),
        ('future-task','pa',8,'2026-12-16','[{"nodeId":"future"}]','2026-12-16T09:00:00Z');
  `);
  const add = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'senior','math',?,'高考',?,?,?,?,?,?,?,'approved')`);
  const seed = (node, countSingle = 7) => {
    const options = JSON.stringify(['A.甲','B.乙','C.丙','D.丁']);
    for (const [type, count, choices, answer] of [
      ['single', countSingle, options, 'A'], ['multiple', 3, options, 'AB'],
      ['fill', 3, '[]', '42'], ['subjective', 5, '[]', '标准评分细则']
    ]) {
      for (let index = 0; index < count; index += 1) {
        const key = node + '-' + type + '-' + index;
        add.run(key, node, type, '这是' + key + '题目。', choices, answer, '本题教师解析', key, key);
      }
    }
  };
  seed('learned');
  seed('future', 8);
  seed('learned-green', 8);
  seed('never-taught', 8);

  sqlite.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,images,solution_images,grading_mode)
    VALUES('geo-style','math',1,1,'集合基础概念','本周图表单选 {{image:1}}','["A.甲","B.乙","C.丙","D.丁"]','A','本题教师解析',?,?,'choice')`)
    .run(JSON.stringify([questionImage]), JSON.stringify([solutionImage]));
  sqlite.exec(`INSERT INTO art_120d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on,review_open_on,submission_hash)
    VALUES('learner-a',1,'math',1,'[]','green','${tuesday}','${tuesday}','${tuesday}','${'a'.repeat(64)}')`);
  return {
    db, sqlite, reads,
    async ask(actor, route, body, today = tuesday, headers = {}) {
      const url = new URL(route, 'https://school.test');
      const request = new Request(url, { method: body === undefined ? 'GET' : 'POST', headers: { Actor: actor, ...headers },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const response = await handleArtGaokaoWeekly(request, { DB: db, DOWNLOADS_BUCKET: bucket, ART_QUIZ_ANSWERS: bucket }, url, services, today);
      return { status: response.status, cache: response.headers.get('Cache-Control'),
        ...(response.headers.get('Content-Type')?.includes('json') ? await response.json() : {}) };
    }
  };
}

function assertBlind(payload) {
  const forbidden = new Set(['answer', 'teacher_content', 'teacherContent', 'analysis', 'answer_image_url', 'explanation', 'solutionImages']);
  function inspect(value) {
    if (value === null || typeof value !== 'object') return;
    for (const [name, entry] of Object.entries(value)) {
      assert.equal(forbidden.has(name), false, 'answer field leaked: ' + name);
      inspect(entry);
    }
  }
  inspect(payload);
}

test('Gaokao profiles retain their official totals, counts, durations and written-English conversion', () => {
  const rows = Object.values(GAOKAO_WEEKLY_BLUEPRINTS).map(data => [data.totalPoints, data.questionCount, data.durationMinutes]);
  assert.deepEqual(rows, [[150, 23, 150], [150, 19, 120], [150, 47, 120], [100, 15, 75], [100, 19, 75], [100, 20, 75],
    [100, 18, 75], [100, 19, 75], [100, 22, 75]]);
  assert.match(GAOKAO_WEEKLY_BLUEPRINTS.en.note, /120 分.*1\.25.*150 分/);
  assert.deepEqual(selectGaokaoWeeklySubjects(['数学','physics','化学','生物']).subjectKeys, ['cn','math','en','phys','chem','bio']);
  assert.equal(selectGaokaoWeeklySubjects(['数学','physics']).configured, false);
});

test('opens on Tuesday with a proper 19-question snapshot, persists drafts and only reveals solutions after ownership-checked submission', async t => {
  const { sqlite, ask, reads } = fixture(t);
  const shell = await ask('a', student + 'calendar?week=1');
  assert.equal(shell.opensOn, tuesday);
  assert.equal(shell.closesOn, monday);
  assert.equal(shell.subjects.length, 6);
  assert.equal(shell.calculation, undefined);
  assert.equal(shell.subjects.find(subject => subject.subjectKey === 'math').questionCount, 19);
  assert.equal((await ask('a', student + 'calendar?week=2')).subjects[0].status, 'locked');
  assert.equal((await ask('a', student + 'start', { week: 1, subjectKey: 'math' }, tuesday, { Origin: 'https://outside.test' })).status, 403);
  const availability = await ask('a', student + 'calendar?week=1&availability=math');
  assert.equal(availability.subjects.find(subject => subject.subjectKey === 'math').coverage.available, 19);
  const attemptPromise = ask('a', student + 'start', { week: 1, subjectKey: 'math' });
  const concurrentPromise = ask('a', student + 'start', { week: 1, subjectKey: 'math' });
  const [opened, concurrent] = await Promise.all([attemptPromise, concurrentPromise]);
  assert.equal(opened.status, 200, JSON.stringify(opened));
  assert.equal(opened.attempt.id, concurrent.attempt.id);
  const { paper, attempt } = opened;
  assert.equal(paper.questions.length, 19);
  assert.equal(paper.questions.reduce((sum, question) => sum + question.points, 0), 150);
  assert.ok(paper.questions.every(question => !question.stem.includes('future') && !question.id.includes('learned')));
  assertBlind(opened);
  assert.equal((await ask('b', student + 'attempt?id=' + attempt.id)).status, 404);
  const diagram = paper.questions.find(question => question.images.length);
  assert.ok(diagram);
  assert.equal((await ask('a', diagram.images[0])).status, 200);
  assert.equal((await ask('a', diagram.images[0].replace('role=question','role=solution'))).status, 403);
  assert.deepEqual(reads, [questionImage]);
  const handwritingId = paper.questions.find(question => question.needsSelfScore).id;
  const saved = await ask('a', student + 'save', {
    attemptId: attempt.id, revision: attempt.revision, answers: { [diagram.id]: 'A' },
    handwriting: { [handwritingId]: 'data:image/png;base64,AAAA' }
  });
  assert.equal(saved.status, 200, JSON.stringify(saved));
  assertBlind(saved);
  const resumed = await ask('a', student + 'attempt?id=' + attempt.id);
  assert.equal(resumed.attempt.answers[diagram.id], 'A');
  assert.ok(resumed.attempt.handwriting[handwritingId]);
  const erased = await ask('a', student + 'save', {
    attemptId: attempt.id, revision: resumed.attempt.revision, handwriting: { [handwritingId]: null }
  });
  assert.equal(erased.status, 200, JSON.stringify(erased));
  assert.equal(erased.attempt.handwriting[handwritingId], undefined);
  assert.equal((await ask('a', student + 'save', { attemptId: attempt.id, revision: 0 }, monday)).status, 409);
  assert.equal((await ask('a', student + 'submit', { attemptId: attempt.id, revision: erased.attempt.revision }, week2)).status, 409);
  assert.equal((await ask('a', student + 'calendar?week=1', undefined, week2)).subjects.find(s => s.subjectKey === 'math').canSubmit, false);
  sqlite.exec("UPDATE art_120d_questions SET answer='B' WHERE question_id='geo-style'");
  const answers = Object.fromEntries(paper.questions.filter(question => !question.needsSelfScore).map(question => [
    question.id, question.kind === 'single' ? 'A' : question.kind === 'multiple' ? ['B', 'A'] : ['42']
  ]));
  const submitted = await ask('a', student + 'submit', { attemptId: attempt.id, revision: erased.attempt.revision, answers }, monday);
  assert.equal(submitted.status, 200, JSON.stringify(submitted));
  assert.equal(submitted.attempt.status, 'submitted');
  assert.equal(submitted.attempt.scores[diagram.id], 5);
  assert.equal(submitted.paper.questions.find(question => question.id === diagram.id).answer, 'A');
  const solution = submitted.paper.questions.find(question => question.id === diagram.id).solutionImages[0];
  assert.equal((await ask('a', solution)).status, 200);
  assert.equal((await ask('b', solution)).status, 404);
  const scores = Object.fromEntries(paper.questions.filter(question => question.needsSelfScore).map(question => [question.id, 0]));
  const graded = await ask('a', student + 'self-score', { attemptId: attempt.id, scores }, monday);
  assert.equal(graded.status, 200, JSON.stringify(graded));
  assert.equal(graded.attempt.status, 'submitted');
  assert.equal(graded.attempt.gradeSource, '学生自评');
  assert.equal(graded.attempt.score, null);
  assert.deepEqual(graded.attempt.nodes,[]);
  assert.equal((await ask('a', student + 'wrong-book')).questions.length, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM art_wrong_book').get().n, 0);

  const reviewList = await ask('teacher', staff + 'list?studentId=learner-a&week=1');
  assert.equal(reviewList.status, 200, JSON.stringify(reviewList));
  assert.equal(reviewList.attempts[0].score, null);
  assert.equal((await ask('teacher', staff + 'list?studentId=learner-b&week=1')).status, 403);
  const all = Object.fromEntries(paper.questions.filter(question => question.needsSelfScore).map(question => [question.id, question.points]));
  const reviewed = await ask('teacher', staff + 'review', { studentId: 'learner-a', attemptId: attempt.id, scores: all }, week2);
  assert.equal(reviewed.status, 200, JSON.stringify(reviewed));
  assert.equal(reviewed.attempt.score, 150);
  assert.equal(reviewed.attempt.nodes[0].nextLight, 'green');
  assert.equal((await ask('a', student + 'wrong-book')).questions.length, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM art_wrong_book').get().n, 0);
});

test('stock shortages cannot draw from a future lecture or even a green prior topic, and red needs separate learning evidence', async t => {
  const { sqlite, ask } = fixture(t);
  sqlite.exec(`INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status)
    VALUES ('node-red','learner-a','learned','red'),('green','learner-a','learned-green','green'),
      ('red-unlearned','learner-a','never-taught','red')`);
  const week2request = { week: 2, subjectKey: 'math' };
  const result = await ask('a', student + 'start', week2request, week2);
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.ok(result.paper.questions.every(question => !question.stem.includes('learned-green') && !question.stem.includes('never-taught')
    && !question.stem.includes('future')));
  const unavailable = await ask('b', student + 'start', { week: 1, subjectKey: 'math' }, monday);
  assert.equal(unavailable.status, 409);
  assert.equal(unavailable.error, 'weekly_scope_insufficient');
  assert.equal(unavailable.available, 0);
  assert.equal(unavailable.required, 19);
  const preflight = await ask('b', student + 'calendar?week=1&availability=math', undefined, monday);
  const math = preflight.subjects.find(subject => subject.subjectKey === 'math');
  assert.equal(math.status, 'unavailable');
  assert.equal(math.coverage.required, 19);
  assert.equal(math.coverage.available, 0);
});

test('each subject assembles its full official scored structure and rejects a missing slot or shared reading text', () => {
  const standard = {
    cn: { kinds: { single: 10, multiple: 1, fill: 1, subjective: 11 }, score: 150, hours: 150 },
    math: { kinds: { single: 8, multiple: 3, fill: 3, subjective: 5 }, score: 150, hours: 120 },
    en: { kinds: { single: 35, fill: 10, subjective: 2 }, score: 150, hours: 120 },
    phys: { kinds: { single: 7, multiple: 3, subjective: 5 }, score: 100, hours: 75 },
    hist: { kinds: { single: 15, subjective: 4 }, score: 100, hours: 75 },
    politics: { kinds: { single: 16, subjective: 4 }, score: 100, hours: 75 },
    geo: { kinds: { single: 15, subjective: 3 }, score: 100, hours: 75 },
    chem: { kinds: { single: 15, subjective: 4 }, score: 100, hours: 75 },
    bio: { kinds: { single: 18, subjective: 4 }, score: 100, hours: 75 }
  };
  for (const [subject, expected] of Object.entries(standard)) {
    const blueprint = GAOKAO_WEEKLY_BLUEPRINTS[subject];
    const candidates = blueprint.sections.flatMap(section => section.slots.map((slot, index) => {
      const id = subject + ':' + section.key + ':' + index;
      return {
        id, fingerprint: id, stem: '核验题 ' + id, kind: slot.kind, nodeIds: ['已学习考点'],
        choices: ['single', 'multiple'].includes(slot.kind) ? [{ key: 'A', text: '选项甲' }, { key: 'B', text: '选项乙' }] : [],
        answer: slot.kind === 'multiple' ? 'AB' : slot.kind === 'single' ? 'A' : '参考答案',
        explanation: '核验解析', images: [], solutionImages: [],
        sectionMeta: section.tagged ? { section: section.key, group: section.key, position: index + 1,
          material: section.shared ? '已核验、不可拆散的共同材料' : '', materialImages: [] } : null
      };
    }));
    const finished = assembleGaokaoWeekly(subject, { current: candidates.slice(0, -1), prior: candidates.slice(-1) });
    const scored = finished.questions.filter(q => q.kind !== 'group');
    assert.equal(finished.ready, true, subject);
    assert.equal(blueprint.durationMinutes, expected.hours, subject);
    assert.equal(scored.reduce((sum, q) => sum + q.points, 0), expected.score, subject);
    assert.deepEqual(scored.reduce((counts, q) => ({ ...counts, [q.kind]: (counts[q.kind] || 0) + 1 }), {}), expected.kinds, subject);
    const missing = assembleGaokaoWeekly(subject, { current: candidates.slice(0, -1), prior: [] });
    assert.equal(missing.ready, false, subject);
    assert.equal(missing.shortages.length, 1, subject);
    if (subject === 'en' || subject === 'cn') {
      const groupRows = finished.questions.filter(q => q.kind === 'group');
      assert.ok(groupRows.length > 1);
      assert.ok(groupRows.every(group => scored.some(q => q.parentNumber === group.number)));
      const firstGroup = candidates[0].sectionMeta.group;
      const partial = candidates.map(q => q.sectionMeta?.group === firstGroup ? {
        ...q, sectionMeta: { ...q.sectionMeta, material: '' }
      } : q);
      assert.equal(assembleGaokaoWeekly(subject, { current: partial, prior: [] }).ready, false);
    }
    if (subject === 'math') assert.equal(scored.find(q => q.kind === 'multiple').grading.subsetPointsByCount[1], 3);
    if (subject === 'phys') assert.equal(scored.find(q => q.kind === 'multiple').grading.subsetPoints, 2);
    if (subject === 'phys') assert.deepEqual(scored.filter(q => q.kind === 'subjective').map(q => q.points), [8, 9, 10, 15, 18]);
    if (subject === 'chem') assert.deepEqual(scored.filter(q => q.kind === 'subjective').map(q => q.points), [14, 13, 14, 14]);
  }
});

test('outside full-time cohort, single-subject entitlement limits access within the selected six', async t => {
  const { sqlite, ask } = fixture(t);
  sqlite.exec(`UPDATE art_student_profiles SET is_demo=1 WHERE profile_id='pb';
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band)
    VALUES ('learner-b','acct_paid','student','online_member','["cn","math","en","hist","geo","politics"]','art')`);
  assert.equal((await ask('b', student + 'calendar?week=1')).status, 403);
  const paid = await ask('paid', student + 'calendar?week=1');
  assert.equal(paid.status, 200, JSON.stringify(paid));
  assert.deepEqual(paid.subjects.filter(subject => subject.canStart).map(subject => subject.subjectKey), ['math']);
  assert.equal((await ask('paid', student + 'start', { week: 1, subjectKey: 'en' })).error, 'weekly_subject_not_entitled');
  assert.equal((await ask('paid', student + 'start', { week: 1, subjectKey: 'bio' })).error, 'weekly_subject_not_enrolled');
});

test('recognized supplemental Math illustrations stay off the closed paper while real figure-dependent rows remain excluded', async t => {
  const { db, sqlite, ask } = fixture(t);
  const realItems = JSON.parse(read('scripts/hubei-real-exam-pack/math.json'));
  const schema = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
    options_json,answer_text,analysis_text,text_hash,semantic_sig,diagram_svg,math_study_json,review_status)
    VALUES(?,'senior','math','learned','高考','多选',?,?,?,?,?,?,?,?,'approved')`);
  const pack = JSON.stringify({ homologousPack: { sourceLabel: '湖北新高考/武汉调考同源母题', form: 'multiple' } });
  for (let index = 28; index < 39; index += 1) {
    const row = realItems[index];
    const id = 'hubei_real_homologous_v1_math_' + String(index + 1);
    schema.run(id, row.stem, JSON.stringify(row.options), row.answer, row.analysis, id, id, row.diagramSvg, pack);
  }
  const dependent = realItems[29];
  const untrusted = 'untrusted-math-multi';
  const dependentKey = 'hubei_real_homologous_v1_math_27';
  sqlite.exec("DELETE FROM question_bank WHERE q_id LIKE 'learned-multiple-%'");
  schema.run(untrusted, dependent.stem, JSON.stringify(dependent.options), dependent.answer,
    dependent.analysis, untrusted, untrusted, dependent.diagramSvg, pack);
  schema.run(dependentKey, '如图所示，选择符合图中条件的两项。', JSON.stringify(dependent.options), dependent.answer,
    dependent.analysis, dependentKey, dependentKey, dependent.diagramSvg, pack);
  const pool = await loadWeeklyPool(db, 'learner-a', { today: tuesday, start100d: tuesday, start120d: tuesday },
    { subjectKey: 'math', startDate: tuesday, reviewDate: monday });
  assert.equal(pool.current.filter(question => question.kind === 'multiple' &&
    question.qbankId.startsWith('hubei_real_homologous_v1_math_')).length, 11);
  const opened = await ask('a', student + 'start', { week: 1, subjectKey: 'math' });
  assert.equal(opened.status, 200, JSON.stringify(opened));
  const mult = opened.paper.questions.filter(question => question.kind === 'multiple');
  assert.equal(mult.length, 3);
  assert.ok(mult.every(question => !question.images.length));
  assertBlind(opened);
  const saved = JSON.parse(sqlite.prepare('SELECT paper_json FROM art_gaokao_weekly_attempts WHERE attempt_id=?').get(opened.attempt.id).paper_json);
  assert.ok(saved.questions.filter(question => question.kind === 'multiple').every(question =>
    /^hubei_real_homologous_v1_math_\d+$/.test(question.qbankId) && question.qbankId !== dependentKey));
  assert.doesNotMatch(JSON.stringify(saved), /<svg|画出|untrusted-math-multi/);
});

test('real teacher completion and scoped partial acceptance count as study evidence without making future or self-marked lessons eligible', async t => {
  const { db, sqlite, ask } = fixture(t);
  sqlite.exec(`INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,daily_minutes,started_at,created_at,updated_at)
    VALUES ('plan-b','learner-b','math','art_culture',60,90,'2027-06-07',120,'2026-12-08','2026-12-08','2026-12-08');
    INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json,status,completed_at,completed_by)
    VALUES ('teacher-done','learner-b','plan-b','b','art_culture','math',1,'2026-12-08','{"nodeIds":["learned"]}','done','2026-12-08T01:00:00Z','teacher'),
      ('partial','learner-b','plan-b','b','senior','math',2,'2026-12-08','{"topics":[{"nodeId":"learned-green"},{"nodeId":"never-taught"}]}','pending',NULL,NULL),
      ('self-done','learner-b','plan-b','b','senior','math',3,'2026-12-08','{"nodeIds":["never-taught"]}','done','2026-12-08T01:00:00Z','student'),
      ('early-check','learner-b','plan-b','b','senior','math',4,'2026-12-16','{"nodeIds":["future"]}','done','2026-12-08T01:00:00Z','teacher'),
      ('future-teacher-stamp','learner-b','plan-b','b','senior','math',5,'2026-12-08','{"nodeIds":["future"]}','done','2026-12-16T01:00:00Z','teacher'),
      ('junior-plan','learner-b','plan-b','b','junior','math',6,'2026-12-08','{"nodeIds":["never-taught"]}','done','2026-12-08T01:00:00Z','teacher'),
      ('cancelled','learner-b','plan-b','b','senior','math',7,'2026-12-08','{"nodeIds":["never-taught"]}','cancelled',NULL,NULL);
    INSERT INTO teacher_classroom_assessments(assessment_id,teacher_account_id,student_id,lesson_id,stage,subject_key,
      client_submission_id,outcomes_json,recorded_at)
    VALUES ('passed-part','${teacherId}','learner-b','partial','senior','math','passed-part-submission',
      '[{"nodeId":"learned-green"},{"nodeId":"future"}]','2026-12-08T01:00:00Z'),
      ('wrong-subject','${teacherId}','learner-b','partial','senior','hist','wrong-submission',
        '[{"nodeId":"never-taught"}]','2026-12-08T01:00:00Z'),
      ('future-acceptance','${teacherId}','learner-b','partial','senior','math','future-submission',
        '[{"nodeId":"never-taught"}]','2026-12-08T18:00:00Z'),
      ('cancelled-acceptance','${teacherId}','learner-b','cancelled','senior','math','cancelled-submission',
        '[{"nodeId":"never-taught"}]','2026-12-08T01:00:00Z');`);
  const cycle = { today: tuesday, start100d: tuesday, start120d: tuesday };
  const window = { subjectKey: 'math', startDate: tuesday, reviewDate: monday };
  const { current, prior } = await loadWeeklyPool(db, 'learner-b', cycle, window);
  assert.deepEqual([...new Set(current.flatMap(question => question.nodeIds))].sort(), ['learned', 'learned-green']);
  assert.equal(prior.length, 0);

  sqlite.exec(`INSERT INTO teacher_lesson_closures(closure_id,student_id,lesson_id,teacher_account_id,stage,subject_key,
    comment,outcomes_json,recorded_at)
    VALUES ('verified-closure','learner-b','partial','${teacherId}','senior','math','课堂复核',
      '[{"nodeId":"never-taught"},{"nodeId":"future"}]','2026-12-08T04:00:00Z');`);
  const afterClosure = await loadWeeklyPool(db, 'learner-b', cycle, window);
  assert.deepEqual([...new Set(afterClosure.current.flatMap(question => question.nodeIds))].sort(),
    ['learned', 'learned-green', 'never-taught']);
  const opened = await ask('b', student + 'start', { week: 1, subjectKey: 'math' });
  assert.equal(opened.status, 200, JSON.stringify(opened));
  assert.equal(opened.paper.questions.length, 19);
  assert.ok(opened.paper.questions.every(question => !question.stem.includes('future')));
  assertBlind(opened);
});

test('reviewed English release assembles all 47 written questions only when each whole passage is in scope', async t => {
  const { sqlite, ask } = fixture(t);
  const { EXAM_SETS } = await import('../scripts/en-expansion-data/batch_07.mjs');
  const { assemblePassageRow } = await import('../scripts/en-expansion-data/schema-builder.mjs');
  const paper = EXAM_SETS[0];
  const rows = paper.passages.map(passage => assemblePassageRow(passage, paper));
  const nodes = new Set(rows.map(row => row.manual_node_id));
  const literacy = sqlite.prepare("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'senior','en','英语',3,?)");
  for (const id of nodes) literacy.run(id, '英语考点 ' + id);
  const teach = sqlite.prepare(`INSERT INTO art_daily_tasks(task_id,profile_id,day_index,task_date,planned_nodes_json,lectured_at)
    VALUES('en-lesson','pa',3,?,?,?)`);
  const write = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,en_study_json,review_status)
    VALUES(?,'senior','en',?,?,?,?,?,?,?,?,?,?,'approved')`);
  for (const row of rows) {
    write.run(row.q_id,row.manual_node_id,row.difficulty,row.question_type,row.stem_text,row.options_json,
      row.answer_text,row.analysis_text,row.text_hash,row.semantic_sig,row.en_study_json);
  }
  const excluded = rows.find(row => row.q_id.endsWith('_06')).manual_node_id;
  teach.run(tuesday, JSON.stringify([...nodes].filter(id => id !== excluded)), '2026-12-08T03:00:00Z');
  const short = await ask('a', student + 'calendar?week=1&availability=en');
  const firstCount = short.subjects.find(entry => entry.subjectKey === 'en').coverage;
  assert.ok(firstCount.available < 47);
  assert.ok(firstCount.shortages.some(item => item.section === '完形填空'));
  sqlite.prepare("UPDATE art_daily_tasks SET planned_nodes_json=? WHERE task_id='en-lesson'").run(JSON.stringify([...nodes]));
  const started = await ask('a', student + 'start', { week: 1, subjectKey: 'en' });
  assert.equal(started.status, 200, JSON.stringify(started));
  assert.equal(started.paper.questions.filter(question => question.kind !== 'group').length, 47);
  assert.equal(started.paper.questions.filter(question => question.kind === 'group').length, 7);
  const numbered = started.paper.questions.filter(question => question.kind !== 'group');
  assert.deepEqual([numbered[0].number, numbered.at(-1).number], ['21', '67']);
  assert.equal(started.paper.questions.reduce((total, question) => total + question.points, 0), 150);
  assert.equal(started.paper.questions.filter(question => question.section === '完形填空' && question.kind === 'single').length, 15);
  assert.equal(started.paper.questions.filter(question => question.section === '语法填空' && question.kind === 'fill').length, 10);
  assertBlind(started);
  const { attempt } = started;
  const { questions } = JSON.parse(sqlite.prepare('SELECT paper_json FROM art_gaokao_weekly_attempts WHERE attempt_id=?').get(attempt.id).paper_json);
  const fills = questions.filter(question => question.section === '语法填空' && question.kind === 'fill').slice(0, 2);
  const answers = Object.fromEntries(fills.map((question, index) => [question.id,
    String(question.answer).toUpperCase() + (index === 0 ? '，' : '')]));
  const submitted = await ask('a', student + 'submit', { attemptId: attempt.id, revision: attempt.revision, answers });
  assert.equal(submitted.status, 200, JSON.stringify(submitted));
  for (const question of fills) {
    assert.equal(submitted.attempt.scores[question.id], question.points);
    assert.deepEqual(submitted.attempt.gradingFeedback[question.id], ['关键步骤与核心内容正确，已判定过关']);
  }
});

test('verified Chinese supplements fill each whole section with source-specific points and stay inside the weekly scope', async t => {
  const { sqlite, ask } = fixture(t);
  const { firstPapers } = await import('../scripts/art-chinese-qbank/papers-1-5.mjs');
  const paper = firstPapers[0];
  sqlite.exec("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES ('learned-cn','senior','cn','语文',3,'语文已学考点')");
  sqlite.exec(`INSERT INTO art_daily_tasks(task_id,profile_id,day_index,task_date,planned_nodes_json,lectured_at)
    VALUES('cn-teacher','pa',2,'2026-12-08','["learned-cn"]','2026-12-08T02:00:00Z')`);
  const write = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,cn_study_json,review_status)
    VALUES(?,'senior','cn','learned-cn','高考',?,?,?,?,?,?,?,?,'approved')`);
  for (const group of paper.groups) {
    const groupId = 'art_hubei_cn_v1_p01_' + group.key;
    for (const question of group.questions) {
      const questionNo = String(question.no).replace(/[~—-]/gu, '–');
      const id = groupId + '_q' + questionNo.split('–')[0].padStart(2, '0');
      const answer = question.blanks?.flatMap(blank => blank.answers).join('\n') || [].concat(question.answer).join('\n');
      const options = [].concat(question.options || []);
      const study = { paper: 1, group: { key: group.key, id: groupId, text: group.text,
        positions: group.questions.map(q => q.no) }, question: { no: questionNo, ask: question.ask } };
      write.run(id, question.type, group.text + '\n\n' + question.ask, JSON.stringify(options),
        answer, '来源题核验解析', id, groupId, JSON.stringify(study));
    }
  }
  const result = await ask('a', student + 'calendar?week=1&availability=cn');
  const coverage = result.subjects.find(entry => entry.subjectKey === 'cn').coverage;
  assert.equal(coverage.available, 13);
  assert.deepEqual(coverage.shortages.map(row => row.section), ['文言文阅读', '语言文字运用']);
  assertBlind(result);

  sqlite.exec(read('migrations/20261229_art_cn_weekly_sources.sql'));
  const addNode = sqlite.prepare("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'senior','cn','语文',3,?)");
  addNode.run('learned-language','语言文字运用已学');
  addNode.run('later-classical','文言要点教学日期在后');
  const insert = sqlite.prepare(`INSERT INTO art_cn_weekly_groups(group_id,section_key,edition,content_sha256,source_json,material,items_json)
    VALUES (?,?,?,?, '{}', ?,?)`);
  function items(kinds, label, node) {
    return kinds.map((kind,index)=>({ kind,stem:`测试${label}第${index+1}题`,nodeIds:[index===4?node:'learned-cn'],
      answer:kind==='multiple'?'BDF':kind==='single'?'B':'参考要点', explanation:`题目${index+1}解析内容`,
      choices:kind==='subjective'?[]:[...'ABCDEF'].map(key=>({ key,text:'选项文字 '+key })) }));
  }
  const classical = ['multiple','single','single','subjective','subjective'];
  const language = ['single','single','subjective','subjective','subjective'];
  insert.run('week-one-classical','cn-classical','national-i-format','a'.repeat(64),'本周文言材料',JSON.stringify(items(classical,'文言','later-classical')));
  insert.run('week-two-classical','cn-classical','national-i-format','b'.repeat(64),'下周文言材料',JSON.stringify(items(classical,'下一周','learned-cn')));
  insert.run('week-one-language','cn-language','2025-national-ii','c'.repeat(64),'本周语用原材料',JSON.stringify(items(language,'语用','learned-language')));
  sqlite.exec(`INSERT INTO art_cn_weekly_schedule VALUES (1,'week-one-classical',0),(1,'week-one-language',0),(2,'week-two-classical',0);
    INSERT INTO art_daily_tasks(task_id,profile_id,day_index,task_date,planned_nodes_json,lectured_at)
      VALUES('cn-language','pa',4,'2026-12-08','["learned-language"]','2026-12-08T01:00:00Z'),
        ('cn-classical','pa',7,'2026-12-15','["later-classical"]','2026-12-08T01:00:00Z');`);
  const unavailable = await ask('a',student+'calendar?week=1&availability=cn');
  assert.equal(unavailable.subjects.find(row=>row.subjectKey==='cn').coverage.available,18);
  sqlite.prepare("UPDATE art_daily_tasks SET task_date=? WHERE task_id='cn-classical'").run(tuesday);
  const opened = await ask('a',student+'start',{week:1,subjectKey:'cn'});
  assert.equal(opened.status,200);
  assertBlind(opened);
  assert.equal(opened.paper.questions.filter(q=>q.kind!=='group').length,23);
  assert.equal(opened.paper.questions.reduce((sum,q)=>sum+q.points,0),150);
  assert.ok(opened.paper.questions.every(q=>!q.stem.includes('下周')));
  assert.deepEqual(opened.paper.questions.filter(q=>q.kind!=='group' && q.section==='语言文字运用').map(q=>q.points),[3,3,3,3,6]);
  const sentence=opened.paper.questions.find(q=>q.kind==='multiple');
  const submitted=await ask('a',student+'submit',{attemptId:opened.attempt.id,revision:opened.attempt.revision,answers:{ [sentence.id]:['B','D','A'] }});
  assert.equal(submitted.attempt.scores[sentence.id],2);
  assert.equal(submitted.paper.questions.find(q=>q.id===sentence.id).answer,'BDF');
});

test('高考周卷组题与 Day 5 共用校订，封闭题表不出现答案说明', async t=>{
  const { db,sqlite }=fixture(t);
  const id='art120d-math-87f79b465cadf669c0';
  sqlite.prepare(`UPDATE art_120d_questions SET question_id=?,stem='旧题面',grading_mode='exact',
    options='[]',images='[]',solution_images='[]',answer='待查原书',analysis='不相关的旧解' WHERE question_id='geo-style'`).run(id);
  const pool=await loadWeeklyPool(db,'learner-a',{today:tuesday,start100d:tuesday,start120d:tuesday},
    {subjectKey:'math',startDate:tuesday,reviewDate:monday});
  const revised=pool.current.find(q=>q.id==='120d:'+id);
  assert.ok(revised);
  assert.equal(revised.answer,'(-1,3)');
  assert.match(revised.stem,/x²−2x−3/);
  assert.doesNotMatch(revised.stem,/\(-1,3\)|原书|旧题面/);
  assert.match(revised.explanation,/开口向上/);
  assert.equal(sqlite.prepare('SELECT answer FROM art_120d_questions WHERE question_id=?').get(id).answer,'待查原书');
});

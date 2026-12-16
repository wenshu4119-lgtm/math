import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import { listQuickEnrollmentBookings } from '../src/enrollment-quick-assessment.mjs';

const API = '/api/public/enrollment/quick-';
const MAIN = 'https://mrxu.uk';
const JUNIOR = 'https://junior.mrxu.uk';
const SENIOR = 'https://senior.mrxu.uk';
const ART = 'https://art.mrxu.uk';

function createEnv(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const path of ['schema.sql', 'migrations/20261221_enrollment_quick_assessment.sql']) {
    sqlite.exec(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
  }
  const DB = {
    prepare(sql) {
      const query = sqlite.prepare(sql);
      const bind = (...params) => {
        const numbered = /\?\d+/u.test(sql);
        const args = numbered ? [Object.fromEntries(params.map((param, index) => ['?' + (index + 1), param]))] : params;
        return { first: async () => query.get(...args), all: async () => ({ results: query.all(...args) }),
          execute: () => query.columns().length ? { results: query.all(...args) } : { meta: query.run(...args) },
          run: async () => query.run(...args) };
      };
      return { ...bind(), bind };
    },
    async batch(statements) { return statements.map(statement => statement.execute()); }
  };
  const insertNode = sqlite.prepare("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,?,'en','英语',3,?)");
  const insertQuestion = sqlite.prepare("INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status,listening_audio_url,listening_script) VALUES (?,?,'en',?,?,?,?,'[\"Monday\",\"Tuesday\",\"Wednesday\",\"Friday\"]','A','测试解析',?,?,'approved',?,?)");
  function add(stage, key, difficulty, { type = '选择', stem = 'Which word completes sentence number ' + key + '?', audio = '', script = '', title = '语法要点 ' + key } = {}) {
    const id = stage + '_' + key;
    insertNode.run('node_' + id, stage, title);
    insertQuestion.run(id, stage, 'node_' + id, difficulty, type, stem, id, id, audio, script);
  }
  for (const stage of ['junior', 'senior']) {
    for (let index = 1; index <= 5; index += 1) add(stage, 'q' + index, index <= 3 ? '基础' : '中等');
    add(stage, 'excluded_a', '基础', { audio: 'https://example.invalid/audio.mp3' });
    add(stage, 'excluded_b', '基础', { script: 'Audio transcript' });
    add(stage, 'excluded_c', '基础', { stem: 'Listening: What did the speakers say?' });
    add(stage, 'excluded_d', '基础', { type: '听力理解' });
    add(stage, 'excluded_e', '基础', { title: '听说考试辨音' });
    add(stage, 'excluded_f', '压轴');
    add(stage, 'excluded_g', '基础', { stem: '听下面的对话，回答问题。' });
  }
  return { DB, QBANK_PROOF_SECRET: crypto.randomUUID() + crypto.randomUUID(), RBAC_STRICT_ACCOUNTS: 'true' };
}

async function post(env, action, body, host = MAIN, origin = host, cookie = '') {
  const response = await worker.fetch(new Request(host + API + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie },
    body: JSON.stringify(body)
  }), env, {});
  return { status: response.status, data: await response.json(), trial: response.headers.get('X-Mrxu-Trial'),
    cookie: response.headers.getSetCookie()[0]?.split(';')[0] || '' };
}

test('four hosts source exactly five graded written English questions from D1 in increasing difficulty', async t => {
  const env = createEnv(t);
  const artRedirect = await worker.fetch(new Request(ART + API + 'start', { method: 'POST' }), env, {});
  assert.equal(artRedirect.status, 302);
  assert.equal(artRedirect.headers.get('Location'), MAIN + API + 'start');
  for (const [host, track, stage] of [[MAIN, 'senior', 'senior'], [JUNIOR, 'junior', 'junior'], [SENIOR, 'senior', 'senior'], [ART, 'art', 'senior']]) {
    const started = await post(env, 'start', { track, subjectKey: 'en' }, host === ART ? MAIN : host);
    assert.equal(started.status, 200, JSON.stringify(started.data));
    assert.equal(started.data.questions.length, 5);
    assert.deepEqual(started.data.questions.map(q => q.difficulty), ['基础', '基础', '基础', '中档', '中档']);
    assert.equal(new Set(started.data.questions.map(q => q.id)).size, 5);
    for (const question of started.data.questions) {
      assert.match(question.id, new RegExp('^' + stage + '_q[1-5]$'));
      assert.deepEqual(Object.keys(question).sort(), ['difficulty', 'id', 'mode', 'options', 'stem']);
    }
  }
  assert.equal((await env.DB.prepare('SELECT count(*) AS count FROM enrollment_quick_assessments').first()).count, 0);
});

test('server grades the four colors, protects one submission per proof, and accepts a consented booking once', async t => {
  const env = createEnv(t);
  const { data: started } = await post(env, 'start', { track: 'junior', subjectKey: 'en' }, JUNIOR);
  const second = await post(env, 'start', { track: 'junior', subjectKey: 'en' }, JUNIOR);
  assert.equal(second.status, 200);
  assert.equal(second.cookie, '');
  assert.equal((await env.DB.prepare('SELECT COUNT(*) AS count FROM trial_guest_usage').first()).count, 0);
  const answers = started.questions.map(({ id }, i) => ({ id, answer: ['A', 'B', 'A', '', 'A'][i], unsure: i === 2 }));
  const answerBody = { proof: started.proof, answers };
  const graded = await post(env, 'submit', answerBody, JUNIOR);
  assert.equal(graded.status, 200, JSON.stringify(graded.data));
  assert.equal(graded.trial, '1');
  assert.match(graded.cookie, /^mrxu_trial_quota=/);
  assert.deepEqual(graded.data.report.counts, { green: 2, yellow: 0, red: 1, gray: 2 });
  assert.equal(graded.data.report.correctCount, 3);
  assert.equal(graded.data.report.estimatedLessons, 1);
  assert.deepEqual((await post(env, 'submit', answerBody, JUNIOR, JUNIOR, graded.cookie)).data, graded.data);
  assert.equal((await post(env, 'submit', { ...answerBody, answers: answers.map(item => ({ ...item, answer: 'B' })) }, JUNIOR)).status, 409);
  assert.equal((await post(env, 'submit', answerBody, SENIOR)).status, 400);
  const tampered = (started.proof[0] === 'a' ? 'b' : 'a') + started.proof.slice(1);
  assert.equal((await post(env, 'submit', { ...answerBody, proof: tampered }, JUNIOR)).status, 400);
  assert.equal((await post(env, 'submit', { ...answerBody, answers: [...answers].reverse() }, JUNIOR)).status, 400);
  const exhausted = await post(env, 'start', { track: 'junior', subjectKey: 'en' }, JUNIOR, JUNIOR, graded.cookie);
  assert.equal(exhausted.status, 403);
  assert.deepEqual(exhausted.data, { code: 'TRIAL_EXHAUSTED', subject: '英语', module: 'quick_assessment' });
  const concurrent = await post(env, 'submit', { proof: second.data.proof,
    answers: second.data.questions.map(({ id }) => ({ id, answer: 'A', unsure: false })) }, JUNIOR, JUNIOR, graded.cookie);
  assert.equal(concurrent.status, 403);
  assert.deepEqual(concurrent.data, exhausted.data);

  const contact = { proof: graded.data.bookingProof, name: '李家长', phone: '13800000000' };
  assert.equal((await post(env, 'lead', contact, JUNIOR)).status, 400);
  assert.equal((await post(env, 'lead', { ...contact, consent: true }, JUNIOR, MAIN)).status, 403);
  assert.equal((await post(env, 'lead', { ...contact, consent: true }, JUNIOR)).status, 200);
  assert.equal((await post(env, 'lead', { ...contact, name: '重复提交', phone: '13900000000', consent: true }, JUNIOR)).status, 200);
  const [booking] = await listQuickEnrollmentBookings(env.DB);
  assert.equal(booking.name, '李家长');
  assert.equal(booking.phone, '13800000000');
  assert.equal(booking.estimatedLessons, 1);
  const unauthenticated = await worker.fetch(new Request(MAIN + '/api/admin/enrollment/quick-bookings'), env, {});
  assert.equal(unauthenticated.status, 401);
});

test('首练绑定最弱考点，学生跨设备续学，隔日更换题目，第七天混合复测，跨账号不可取',async t=>{
  const env=createEnv(t);
  const {handleEnrollmentRequest}=await import('../src/enrollment-api.mjs');
  const start=await post(env,'start',{track:'junior',subjectKey:'en'},JUNIOR);
  const original=start.data.questions[0];
  const answers=start.data.questions.map((q,i)=>({id:q.id,answer:i?'A':'B',unsure:false}));
  const graded=await post(env,'submit',{proof:start.data.proof,answers},JUNIOR);
  const node='node_'+original.id;
  assert.equal(graded.data.report.recommended.nodeId,node);
  for(let i=0;i<4;i++) {
    await env.DB.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
      options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant)
      VALUES (?,'junior','en',?,'基础','选择',?,'["a","b"]','B','题目解析',?,?,'approved',1)`)
      .bind('v'+i,node,'Fresh variant '+i,'v'+i,'v'+i).run();
  }
  const first=await post(env,'practice',{bookingProof:graded.data.bookingProof},JUNIOR);
  assert.equal(first.status,200,JSON.stringify(first.data));
  assert.equal(first.data.questions.length,1);
  assert.equal(first.data.questions[0].id,'v0');
  assert.equal(first.data.questions[0].answer,undefined);
  const submit=packet=>({proof:packet.proof,answers:packet.questions.map(q=>({id:q.id,answer:'B',unsure:false}))});
  const result=await post(env,'verify',submit(first.data),JUNIOR,JUNIOR,first.cookie);
  assert.equal(result.status,200,JSON.stringify(result.data));
  assert.equal(result.data.entries[0].correct,true);
  const ask=async (action,body={},cookie='',studentId='fit-1')=>{
    const res=await handleEnrollmentRequest(new Request(MAIN+API+action,{method:'POST',headers:{Origin:MAIN,Cookie:cookie,
      'Content-Type':'application/json'},body:JSON.stringify(body)}),env,{identity:{role:'student',studentId,sessionAccount:true}});
    return {status:res.status,data:await res.json()};
  };
  assert.equal((await ask('progress',{claim:true},first.cookie)).data.practice.saved,true);
  assert.equal((await ask('progress',{claim:true},first.cookie,'fit-2')).status,403);
  assert.equal((await ask('progress')).data.practice.steps,1);
  assert.equal((await ask('practice')).data.questions,undefined);
  const changeFirstDay=async date=>env.DB.prepare("UPDATE student_first_practice SET answers_json=json_set(answers_json,'$[0].date',?)").bind(date).run();
  const ago=d=>new Date(Date.now()+28800000-d*86400000).toISOString().slice(0,10);
  await changeFirstDay(ago(1));
  const fresh=await ask('practice');
  assert.equal(fresh.data.questions[0].id,'v1');
  assert.equal((await ask('verify',submit(fresh.data))).data.practice.steps,2);
  await changeFirstDay(ago(7));
  const mixed=await ask('practice');
  assert.equal(mixed.data.questions[0].id,'v3');
  assert.equal(fresh.data.questions.length,2);
  assert.equal((await ask('verify',submit(mixed.data))).data.practice.completed,true);
  const {readEvidence}=await import('../src/mastery-evidence.mjs');
  const mastery=await readEvidence(env.DB,'fit-1');
  assert.equal(mastery.stableCount,1);
  assert.equal(mastery.events.filter(e=>e.kind==='screen').length,5);
  assert.equal(mastery.events.filter(e=>e.kind==='screen' && e.stable).length,0);
  assert.equal(mastery.events.find(e=>e.stable).sampleSize,2);
  assert.equal((await readEvidence(env.DB,'fit-2')).events.length,0);
});

test('同题异号不认作新题，派发前出卷或答题中途封存都不能提前给出答案',async t=>{
  const {handleEnrollmentRequest}=await import('../src/enrollment-api.mjs');
  const {readEvidence}=await import('../src/mastery-evidence.mjs');
  const {materialSchema}=await import('../src/lesson-materials.mjs');
  for(const probe of ['reused','sealed','changed','fresh']){
    const env=createEnv(t);
    const start=await post(env,'start',{track:'junior',subjectKey:'en'},JUNIOR);
    const first=start.data.questions[0];
    const answers=start.data.questions.map((q,i)=>({id:q.id,answer:i?'A':'B',unsure:false}));
    const graded=await post(env,'submit',{proof:start.data.proof,answers},JUNIOR);
    const node='node_'+first.id;
    const target='own-er';
    const ask=async (action,body={})=>{
       const req=new Request(MAIN+API+action,{method:'POST',headers:{Origin:MAIN,'Content-Type':'application/json'},body:JSON.stringify(body)});
       const r=await handleEnrollmentRequest(req,env,{identity:{role:'student',studentId:target,sessionAccount:true}});
       return {status:r.status,...await r.json()};
    };
    const save=async i=>{
      const text=probe!=='reused'?'Fresh item number '+i:i===1?first.stem:i===2?'Fresh  variant.':'Fresh variant.';
      await env.DB.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,
        answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant)
        VALUES (?,'junior','en',?,'基础','选择',?,'["Monday","Tuesday","Wednesday","Friday"]','B','讲评',?,?,'approved',1)`)
        .bind('new-'+i,node,text,'id-'+i,'id-'+i).run();
    };
    for(let i=0;i<6;i++)await save(i);
    const submit=q=>ask('verify',{proof:q.proof,answers:q.questions.map(({id})=>({id,answer:'B',unsure:false}))});
    const initial=await post(env,'practice',{bookingProof:graded.data.bookingProof},JUNIOR);
    const verified=await post(env,'verify',{proof:initial.data.proof,answers:initial.data.questions.map(({id})=>({id,answer:'B',unsure:false}))},JUNIOR,JUNIOR,initial.cookie);
    const claim=await handleEnrollmentRequest(new Request(MAIN+API+'progress',{method:'POST',headers:{Origin:MAIN,Cookie:initial.cookie,'Content-Type':'application/json'},body:JSON.stringify({claim:true})}),env,{identity:{role:'student',studentId:target,sessionAccount:true}});
    if(verified.status!==200||!claim.ok)throw Error('Start failed '+verified.status+' '+claim.status);
    await env.DB.prepare("UPDATE student_first_practice SET answers_json=json_set(answers_json,'$[0].date',date('now','+8 hours','-1 day'))").run();
    const lock=async()=>{
      await env.DB.prepare(materialSchema).run();
      await env.DB.prepare(`INSERT INTO lesson_material_deliveries(delivery_id,student_id,teacher_id,lesson_id,subject,question_ids,worksheet_id,sent_at)
        VALUES ('exercise',?,'role','delivery','en','["new-1"]','sheet',datetime('now'))`).bind(target).run();
    };
    if(probe==='sealed')await lock();
    const delayed=await ask('practice');
    if(probe==='changed')await lock();
    const gradedNext=delayed.questions?await submit(delayed):null;
    const normalized=q=>q.stem.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
    const prior=new Set([...initial.data.questions,...start.data.questions].map(normalized));
    const withheld=(gradedNext?.entries||[]).some(x=>x.id==='new-1'&&x.answer);
    const result={
      selected:delayed.questions?.length||0,opening:delayed.status,reviewing:gradedNext?.status||null,
      repeats:(delayed.questions||[]).filter(q=>prior.has(normalized(q))).length,
      stable:(await readEvidence(env.DB,target)).stableCount,
      reservedReferenceReturned:['changed','sealed'].includes(probe)&&withheld
    };
    result.pass=probe==='reused'?result.stable===0&&result.repeats===0:probe==='fresh'?result.stable===1:
       probe==='changed'?!result.reservedReferenceReturned&&result.reviewing===409:!result.reservedReferenceReturned&&result.selected===2;
    assert.equal(result.pass,true,probe+' '+JSON.stringify(result));
  }
});

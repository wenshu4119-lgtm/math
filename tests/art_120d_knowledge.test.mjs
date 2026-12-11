import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { auditArt120dCoverage, buildArt120dLinkSql, chooseArt120dGeneration, parseArt120dCheckpoint } from '../scripts/build_120d_explanations.mjs';
import { prepareArt120dKnowledge, selectArt120dLinks } from '../src/art-120d-knowledge.mjs';

const question = { question_id:'q-03',subject_key:'physics',day_index:3,sequence:3,module:'专题一直线运动 · 考点2匀变速直线运动' };
const cards = [
  { id:'art-100d:a',title:'匀变速直线运动的速度和加速度',subject:'phys',stage:'senior' },
  { id:'legacy:b',title:'匀变速直线运动的位移关系',subject:'phys',stage:'senior' },
  { id:'legacy:wrong-subject',title:'匀变速直线运动',subject:'math',stage:'senior' },
  { id:'legacy:wrong-motion',title:'匀速直线运动',subject:'phys',stage:'junior' },
];
const guides = [
  { id:'guide-weak',title:'细胞代谢',subject:'phys',stage:'junior' },
  { id:'guide-junior',title:'匀变速直线运动',subject:'phys',stage:'junior' },
  { id:'guide-senior',title:'匀变速直线运动的速度和时间',subject:'phys',stage:'senior' }
];

test('uses same-subject relevant cards and prefers senior guide, regardless of source input order', () => {
  const result = selectArt120dLinks(question,prepareArt120dKnowledge({cards,guides}));
  assert.deepEqual(result.linked_cards.map(card => card.id).sort(),['art-100d:a','legacy:b']);
  assert.deepEqual(result.linked_guides.map(guide => guide.id),['guide-senior']);
  const reordered = selectArt120dLinks(question,{cards:[...cards].reverse(),guides:[...guides].reverse()});
  assert.deepEqual(reordered,result);
  assert.deepEqual(selectArt120dLinks(question,{guides:guides.slice(0,2)}).linked_guides.map(guide => guide.id),['guide-junior']);
  assert.deepEqual(selectArt120dLinks({subject_key:'physics',module:'阶段检测卷(一)'},{cards,guides}),
    {linked_cards:[],linked_guides:[]});
});

test('idempotent link SQL replaces only links and leaves existing explanation and lease intact', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('CREATE TABLE art_120d_questions(question_id TEXT PRIMARY KEY)');
    db.exec(await readFile(new URL('../migrations/20261211_art_120d_explanations.sql',import.meta.url),'utf8'));
    db.prepare('INSERT INTO art_120d_questions VALUES(?)').run(question.question_id);
    db.prepare('INSERT INTO art_120d_explanations (question_id,detail_analysis_json,lease_token,lease_until) VALUES(?,?,?,?)')
      .run(question.question_id,'{"step":"old answer"}','lease',123);
    const corpus = {questions:[question],legacyCards:[{kb_id:'b',subject_key:'phys',title:"匀变速直线运动的'位移'关系",node_id:'senior_phys'}]};
    const {statements,stats} = buildArt120dLinkSql(corpus);
    assert.equal(stats.physics.cardMatches,1);
    db.exec(statements.join('\n'));
    db.exec(statements.join('\n'));
    const record = db.prepare('SELECT * FROM art_120d_explanations').get();
    assert.equal(record.detail_analysis_json,'{"step":"old answer"}');
    assert.equal(record.lease_token,'lease');
    assert.equal(record.lease_until,123);
    assert.equal(JSON.parse(record.linked_cards_json)[0].id,'legacy:b');
    assert.match(JSON.parse(record.linked_cards_json)[0].title,/'位移'/);
  } finally {
    db.close();
  }
});

test('selection accepts subject aliases, explicit IDs and day scope; resumes after partial journal tail', () => {
  const corpus = {questions:[question,{...question,question_id:'q-16',day_index:16}]};
  assert.deepEqual(chooseArt120dGeneration(corpus,{subject:['phys']}),['q-03']);
  assert.deepEqual(chooseArt120dGeneration(corpus,{questionIds:['q-16'],dayStart:16,dayEnd:16}),['q-16']);
  assert.throws(() => chooseArt120dGeneration(corpus,{questionIds:['q-16']}),/not found/);
  assert.throws(() => parseArt120dCheckpoint('{"status":"ready"}\n'),/Malformed/);
  const checkpoint = parseArt120dCheckpoint('{"questionId":"q-03","status":"ready"}\n{"questionId":"q');
  assert.equal(checkpoint.get('q-03').status,'ready');
});

test('production coverage audit counts only usable details and identifies invalid knowledge links', () => {
  const artCard = {item_id:'cart',subject_key:'physics',chapter:'匀加速直线运动'};
  const wrongGuide = {section_id:'different',subject_key:'math',stage:'senior',review_status:'approved',title:'函数的零点'};
  const second = {...question,question_id:'q-04'};
  const corpus = {questions:[question,second],artCards:[artCard],guides:[wrongGuide]};
  const valid = { hook_line:'先用速度差和时间求加速度。',
    formula_or_model:'已知起末速度及时间，用 $a=(v-v_0)/t$ 求加速度。',
    step_by_step:[{step_title:'求速度差',action:'把末速度3减初速度1，得到2。',pitfall:'保留方向。'},
      {step_title:'除时间',action:'速度差2除以1秒得到加速度2。',pitfall:'使用秒。'}],
    prerequisite_basics:['矢量运算'] };
  const used = auditArt120dCoverage(corpus, ['q-03','q-04'], [
    {question_id:'q-03',detail_analysis_json:JSON.stringify(valid),linked_cards_json:'[{"id":"art-100d:cart","title":"匀加速直线运动"}]'},
    {question_id:'q-04',detail_analysis_json:'{"hook_line":"只有一句"}',linked_guides_json:'[{"id":"different","title":"函数的零点"}]'}
  ]);
  assert.deepEqual(used.totals,{questions:2,ready:1,cardMatches:1,artCardMatches:1,legacyCardMatches:0,guideMatches:0});
  assert.deepEqual(used.missing,['q-04']);
  assert.ok(used.flags.some(entry => entry.reasons.includes('invalid_linked_guides_json')));
});

test('bulk builder resumes from its checkpoint and retries temporary build outages without retrying authorization failures', async t => {
  const workDir = await mkdtemp(join(tmpdir(),'art120d-build-test-'));
  t.after(() => rm(workDir,{recursive:true,force:true}));
  const questions = Array.from({length:4},(_,i) => ({...question,question_id:'q-0' + i,sequence:i+1}));
  await writeFile(join(workDir,'art120d-corpus-actual.json'),JSON.stringify({questions,artCards:[],legacyCards:[],guides:[]}));
  const requested = [];
  let blocked = true;
  let temporaryOutage = true;
  const server = createServer(async (request,response) => {
    assert.equal(request.headers.authorization,'Bearer fake-test-build-token');
    let body = '';
    for await (const chunk of request) body += chunk;
    const { questionIds:[questionId] } = JSON.parse(body);
    requested.push(questionId);
    response.setHeader('Content-Type','application/json');
    if (questionId === 'q-02' && temporaryOutage) {
      temporaryOutage = false;
      response.statusCode = 503;
      response.end(JSON.stringify({error:'build_unavailable'}));
      return;
    }
    const result = {questionId,status:'ready'};
    if (blocked && questionId === 'q-01') Object.assign(result,{status:'pending',error:'auth_or_permission'});
    response.end(JSON.stringify({results:[result]}));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => server.close());
  const script = fileURLToPath(new URL('../scripts/build_120d_explanations.mjs',import.meta.url));
  const args = [script,'generate','--work-dir',workDir,'--generate-url','http://127.0.0.1:' + server.address().port + '/explanation-build','--concurrency','1'];
  const run = () => promisify(execFile)(process.execPath,args,{env:{...process.env,ART_120D_BUILD_TOKEN:'fake-test-build-token'}});
  await assert.rejects(run(),error => error.code === 2);
  assert.deepEqual(requested,['q-00','q-01']);
  blocked = false;
  await run();
  assert.deepEqual(requested,['q-00','q-01','q-01','q-02','q-02','q-03']);
  const receipt = JSON.parse(await readFile(join(workDir,'art120d-generation-receipt.json'),'utf8'));
  assert.deepEqual(receipt.statusCounts,{ready:4,pending:0,unavailable:0,unattempted:0});
});

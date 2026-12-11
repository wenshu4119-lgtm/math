import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import {
  buildKnowledgeChapterManual,getKnowledgeCatalog,getKnowledgeSectionDetail,getKnowledgeQuestionReferences,
  getKnowledgeDetail,listKnowledgeCards
} from '../knowledge-hub.mjs';
import { normalizeKnowledgeLesson } from '../knowledge-lesson-guides.mjs';
import { pendingSpring2027BookIds } from '../knowledge-textbook-status.mjs';
import { textbookBooks,textbookChapters,textbookSections } from '../scripts/knowledge-hub/textbook-bookshelf.mjs';

const host = 'https://mrxu.uk';
const admin = {deepAccess:true,role:'admin'};
const guest = {deepAccess:false};
const teacher = {deepAccess:true,role:'teacher'};
const bookId = 'kbbook_fixture_optics';
const emptyBook = 'kbbook_fixture_empty';
const chapterId = 'kbchapter_fixture_optics';
const sectionId = number => 'kbsection_fixture_optics_' + number;
const scope = {stage:'junior',subject:'phys',bookId,chapterId};
const guideHeadings = ['一、知识梳理','二、重难点突破','三、典型例题精讲','四、易错易混点拨'];

function topic(number) {
  return {
    id:'fixture_topic_' + number, title:'局部考点 ' + number,
    svgDiagram:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><text x="3" y="18">方向</text><path d="M2 30H96"/></svg>',
    studyGuide:{
      foundation:{principle:'基础摘录 ' + number + ' 使用题设给定的方向判断光路。',keywords:['题设'],rules:[
        {title:'定位起点',body:'确认光线进入装置的起点。'},
        {title:'核对方向',body:'用箭头标记每一步传播方向。'}
      ]},
      methods:{explanation:'先标起点，然后连接已知点，再按题设检验传播路径。',diagramAlt:'黑线示意方向',formula:'沿给定方向传播',
        mnemonic:'先找点，再连线。'},
      example:{origin:'authored',stem:'画出样张 ' + number + ' 上的一条光线。',
        answer:'按照图上条件完成样张 ' + number + ' 的光路。',scoring:'作线与方向各一项。',
        steps:[{title:'作线',body:'依据题设连接给定两点。',comment:'核对起点。'},
          {title:'加方向',body:'箭头标在传播前进方向。',comment:'核对箭头。'}]},
      pitfalls:[{trap:'起点随意选',correct:'按题目条件选点。'},{trap:'不标箭头',correct:'补上方向。'}],
      pitfallAnalysis:[{title:'没有读条件',body:'先确定题给哪一个边界。'},
        {title:'把路径和方向混在一起',body:'添上箭头才能看出传播顺序。'}],
      pitfallMnemonic:'选点对才连线，画好记箭头。'
    }
  };
}

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const path of ['schema.sql','migrations/20261224_knowledge_lesson_guides.sql','migrations/20261224_knowledge_lesson_guides.sql']) {
    sqlite.exec(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
  }
  const books = sqlite.prepare("INSERT INTO knowledge_textbook_books (book_id,stage,subject_key,title,edition,sort_order) VALUES (?,'junior','phys',?,'试验版',?)");
  books.run(bookId,'八年级上册',1);
  books.run(emptyBook,'八年级下册',2);
  sqlite.prepare("INSERT INTO knowledge_textbook_chapters (chapter_id,book_id,title) VALUES (?,?,'第四章 光现象')").run(chapterId,bookId);
  const addSection = sqlite.prepare('INSERT INTO knowledge_textbook_sections(section_id,chapter_id,title,sort_order) VALUES(?,?,?,?)');
  const addLesson = sqlite.prepare(`INSERT INTO knowledge_textbook_lesson_guides
    (section_id,textbook_ref,lesson_json,review_status,reviewed_by,reviewed_at)
    VALUES(?,?,?,?,'fixture reviewer','2026-12-04T08:00:00Z')`);
  for (let n=1; n<=6; n++) {
    addSection.run(sectionId(n),chapterId,'实验课节 '+n,n);
    const guide = normalizeKnowledgeLesson({overview:'整节说明 '+n,topics:[topic(n)]}, {subjectKey:'phys',textbookRef:'已核验教材版次'});
    addLesson.run(sectionId(n),'试验版 · 八年级上册 · 第四章 · 实验课节 '+n,JSON.stringify(guide),n===6?'draft':'approved');
  }
  const node = sqlite.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'junior',?,?,3,?)`);
  node.run('fixture_optics_node','phys','物理','光路复核');
  node.run('fixture_other_node','phys','物理','无关联考点');
  node.run('fixture_wrong_subject','chem','化学','化学考点');
  const attach = sqlite.prepare('INSERT INTO knowledge_lesson_node_links(section_id,node_id,topic_id,sort_order) VALUES(?,?,?,?)');
  attach.run(sectionId(1),'fixture_optics_node','fixture_topic_1',0);
  attach.run(sectionId(2),'fixture_optics_node','unknown_topic',0);
  attach.run(sectionId(1),'fixture_wrong_subject','fixture_topic_1',0);
  attach.run(sectionId(6),'fixture_optics_node','fixture_topic_6',0);
  const q = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
      answer_text,analysis_text,text_hash,semantic_sig,source_file_name,paper_year,paper_region,review_status,is_variant)
    VALUES(?,'junior',?,?,'基础','解答题','本题只读的题干标记','绝不泄露的答案','不应随来源返回的解析',?,?,?,?,?,?,0)`);
  q.run('fixture_original','phys','fixture_optics_node','h1','s1','2025 原创模拟','2025','模拟','approved');
  q.run('fixture_real','phys','fixture_optics_node','h2','s2','2024 中考真题','2024','测试地区','verified');
  q.run('fixture_not_mapped','phys','fixture_other_node','h3','s3','普通题','','','verified');
  q.run('fixture_unapproved','phys','fixture_optics_node','h4','s4','新草拟题','','','unreviewed');
  q.run('fixture_other_subject','chem','fixture_wrong_subject','h5','s5','正式题','','','verified');
  const DB = { prepare(sql) {
    const bind = (...args) => ({
      first:async () => sqlite.prepare(sql).get(...args) || null,
      all:async () => ({results:sqlite.prepare(sql).all(...args)})
    });
    return {...bind(),bind};
  }, async batch(statements) {
    return Promise.all(statements.map(statement => statement.all()));
  } };
  const env = {DB,RBAC_STRICT_ACCOUNTS:'true',ADMIN_ACCESS_CODE:'local-lesson-test',
    TRIAL_QUOTA_SECRET:crypto.randomUUID() + crypto.randomUUID()};
  const call = (path,authenticated=false,cookie='') => worker.fetch(new Request(host+path,{
    headers: authenticated ? {'X-Paper-Access-Code':env.ADMIN_ACCESS_CODE} : {Cookie:cookie}
  }),env);
  return {sqlite,db:DB,call};
}

test('整节教材讲义与五节章 Word 独立于知识卡和原题，书架保留未核验目录', async t => {
  const {sqlite,db,call} = fixture(t);
  const sourceUrl = 'https://www.pep.com.cn/products/jc/czjks/201510/t20151026_1250823.shtml';
  sqlite.prepare('UPDATE knowledge_textbook_lesson_guides SET source_url=? WHERE section_id=?').run(sourceUrl,sectionId(3));
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM knowledge_base').get().total,0);
  const section = await getKnowledgeSectionDetail(db,admin,{...scope,sectionId:sectionId(3)});
  assert.equal(section.section.lessonGuide.topics.length,1);
  assert.equal(section.section.lessonGuide.overview,'整节说明 3');
  assert.equal(section.relatedQuestionCount,0);
  assert.deepEqual(section.practice.nodeIds,[]);
  const open = await call('/api/v1/knowledge/section?sectionId='+sectionId(3),true);
  assert.equal(open.status,200,await open.clone().text());
  assert.equal((await open.json()).section.lessonGuide.topics[0].id,'fixture_topic_3');
  const plain = await call('/api/v1/knowledge/section?sectionId='+sectionId(3));
  assert.equal(plain.status,200,await plain.clone().text());
  const cookie = plain.headers.get('Set-Cookie').split(';')[0];
  const trial = await plain.json();
  assert.equal(plain.headers.get('X-Mrxu-Trial'),'1');
  assert.equal(trial.trial,true);
  assert.equal(trial.section.lessonGuide.topics[0].id,'fixture_topic_3');
  assert.equal(trial.section.sourceUrl,'');
  assert.equal((await call('/api/v1/knowledge/section?sectionId='+sectionId(3),false,cookie)).status,200);
  const denied = await call('/api/v1/knowledge/section?sectionId='+sectionId(2),false,cookie);
  assert.equal(denied.status,403);
  assert.deepEqual(await denied.json(),{code:'TRIAL_EXHAUSTED',subject:'物理',module:'study_guide'});
  const pendingParams = new URLSearchParams({...scope,sectionId:sectionId(6)});
  const pending = await call('/api/v1/knowledge/section?'+pendingParams);
  assert.equal(pending.status,200,await pending.clone().text());
  const fallback = await pending.json();
  assert.equal(fallback.section.lessonGuideAvailable,false);
  assert.equal(fallback.section.lessonGuide,undefined);
  assert.equal(fallback.section.textbookRef,'试验版 · 八年级上册 · 第四章 光现象 · 实验课节 6');
  assert.deepEqual(fallback.fallback,{cards:[],chapter:{id:chapterId,title:'第四章 光现象'},guideStatus:'pending_review'});
  assert.equal(fallback.practiceAllowed,false);
  assert.deepEqual(fallback.relatedQuestions,[]);
  const adminFallback = await getKnowledgeSectionDetail(db,admin,{...scope,sectionId:sectionId(6)});
  assert.equal(adminFallback.practiceAllowed,true);
  assert.deepEqual(adminFallback.relatedQuestions,[]);
  await assert.rejects(getKnowledgeSectionDetail(db,admin,{...scope,sectionId:sectionId(6),chapterId:'wrong_chapter'}),
    {code:'knowledge_section_not_found'});
  await assert.rejects(getKnowledgeSectionDetail(db,admin,{...scope,sectionId:'missing_section'}),
    {code:'knowledge_section_not_found'});
  const shelf = (await getKnowledgeCatalog(db,guest,{})).stages.find(stage => stage.key === 'junior')
    .subjects.find(subject => subject.key === 'phys').textbookBooks;
  assert.deepEqual(shelf.map(book => book.id),[bookId,emptyBook]);
  assert.equal(shelf[0].lessonGuideCount,5);
  assert.equal(shelf[0].chapters[0].sections[0].relatedQuestionCount,2);
  assert.equal(shelf[0].chapters[0].sections[5].lessonGuideAvailable,undefined);
  assert.equal(shelf[1].chapterVerification,'unverified');
  assert.deepEqual(shelf[1].chapters,[]);

  for (const requested of [sectionId(3),undefined]) {
    const file = await buildKnowledgeChapterManual(db,admin,{...scope,sectionId:requested,lessonGuide:true});
    const output = Buffer.from(file.bytes).toString('utf8');
    assert.equal(file.privateFile,true);
    for (const heading of guideHeadings) assert.equal(output.split(heading).length-1,requested?1:5);
    assert.ok(output.includes('整节说明 3'));
    assert.ok(output.includes(sourceUrl),'教材来源网址须保留原始下划线');
    assert.equal(output.includes('整节说明 1'),!requested);
    assert.equal(output.includes('整节说明 6'),false);
    assert.match(output,/word\/media\/figure-1\.svg/u);
  }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM question_bank').get().total,5);
});

test('正式书架区分完整核验目录、未核验目录及三本待出版新册', async t => {
  const {sqlite,db} = fixture(t);
  const addBook = sqlite.prepare('INSERT INTO knowledge_textbook_books(book_id,stage,subject_key,title,edition,source_url,sort_order) VALUES(?,?,?,?,?,?,?)');
  const addChapter = sqlite.prepare('INSERT INTO knowledge_textbook_chapters(chapter_id,book_id,title,sort_order) VALUES(?,?,?,?)');
  const addSection = sqlite.prepare('INSERT INTO knowledge_textbook_sections(section_id,chapter_id,title,source_url,sort_order) VALUES(?,?,?,?,?)');
  for (const book of textbookBooks) addBook.run(book.bookId,book.stage,book.subjectKey,book.title,book.edition,book.sourceUrl,book.sortOrder);
  for (const chapter of textbookChapters) addChapter.run(chapter.chapterId,chapter.bookId,chapter.title,chapter.sortOrder);
  for (const section of textbookSections) addSection.run(section.sectionId,section.chapterId,section.title,section.sourceUrl,section.sortOrder);
  const allBooks = () => getKnowledgeCatalog(db,guest,{}).then(catalog => catalog.stages.flatMap(stage =>
    stage.subjects.flatMap(subject => subject.textbookBooks)));
  const catalog = await allBooks();
  assert.deepEqual(catalog.filter(book => book.publicationStatus==='pending_2027_spring').map(book => book.id).sort(),
    [...pendingSpring2027BookIds].sort());
  assert.equal(catalog.filter(book => book.chapterVerification==='complete').length,70);
  assert.equal(catalog.find(book => book.id===bookId).chapterVerification,'partial');
  assert.equal(catalog.find(book => book.id===emptyBook).chapterVerification,'unverified');
  const boundary = textbookSections.find(entry => entry.chapterId.startsWith('kbchapter_junior_phys_rj24_8a_'));
  sqlite.prepare('DELETE FROM knowledge_textbook_sections WHERE section_id=?').run(boundary.sectionId);
  assert.equal((await allBooks()).find(book => book.id==='kbbook_junior_phys_rj24_8a').chapterVerification,'partial');
});

test('关联原题往返只走明确实际节点，按学科与角色授权，不将模拟题称为真题', async t => {
  const {db,call} = fixture(t);
  const getSection = (viewer,number=1) => getKnowledgeSectionDetail(db,viewer,{sectionId:sectionId(number)});
  const mapped = await getSection(admin);
  assert.deepEqual(mapped.practice.nodeIds,['fixture_optics_node']);
  assert.deepEqual(mapped.relatedQuestions.map(q => [q.questionId,q.sourceKind]),[
    ['fixture_original','original_practice'],['fixture_real','past_exam']
  ]);
  assert.ok(mapped.relatedQuestions.every(q => !Object.hasOwn(q,'answer')));
  assert.equal((await getSection(admin,2)).relatedQuestionCount,0);
  assert.equal((await getSection(teacher)).relatedQuestionCount,0);
  assert.ok((await getSection(teacher)).section.lessonGuide);
  const denied = {deepAccess:true,role:'student',membershipAccess:{premium:true,unrestricted:false,
    subscriptions:[{allowedBand:'junior',allowedSubject:'math',scopeType:'single_subject'}]}};
  assert.equal((await getSection(denied)).deepAccess,false);
  await assert.rejects(buildKnowledgeChapterManual(db,denied,{...scope,lessonGuide:true}),
    {code:'knowledge_card_outside_scope'});
  for (const viewer of [denied,guest]) {
    assert.deepEqual((await getKnowledgeQuestionReferences(db,viewer,{qId:'fixture_original'})).sources,[]);
  }
  for (const qId of ['fixture_not_mapped','fixture_unapproved','fixture_other_subject']) {
    assert.deepEqual((await getKnowledgeQuestionReferences(db,admin,{qId})).sources,[]);
  }
  const response = await call('/api/v1/knowledge/question-source?qId=fixture_original',true);
  assert.equal(response.status,200,await response.clone().text());
  const context = await response.json();
  assert.equal(context.sourceLabel,'原创模拟练习');
  assert.equal(context.sources.length,1);
  const [item] = context.sources;
  assert.equal(item.sectionId,sectionId(1));
  assert.equal(item.textbookPath.edition,'试验版');
  assert.equal(item.bookTitle,'八年级上册');
  assert.equal(item.diagramAlt,'黑线示意方向');
  assert.match(item.svgDiagram,/<text[^>]*>方向<\/text>/u);
  assert.deepEqual(item.pitfalls[0],{trap:'起点随意选',correct:'按题目条件选点。'});
  assert.equal(item.excerpt,topic(1).studyGuide.foundation.principle);
  assert.ok(!JSON.stringify(context).includes('绝不泄露的答案'));
  assert.deepEqual((await getKnowledgeQuestionReferences(db,admin,{qId:'fixture_original',subject:'chem'})).sources,[]);
});

function lessonModels() {
  const svgDiagram = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><text x="3" y="18">辅助线</text><path d="M2 30H96"/></svg>';
  return [
    {id:'fixture_model_normal',title:'先画法线再量角',triggers:['镜面与光线夹角','入射或反射角'],
      method:[{title:'找法线',body:'在入射点画镜面垂线再量角。'}],conclusion:'角度以法线为基准。',svgDiagram,diagramAlt:'镜面和对应法线'},
    {id:'fixture_model_rotation',title:'比较镜面转动',triggers:['镜面偏转','方向固定'],
      method:[{title:'分别画两法线',body:'先画原位置，再画新位置并比较。'}],conclusion:'分清各图的参考方向。',svgDiagram,diagramAlt:'两种镜面位置'}
  ];
}

test('五维课节保留原创模型及 Word，题库溯源只显示该题被明确绑定的模型', async t => {
  const {sqlite,db,call} = fixture(t);
  const migration = readFileSync(new URL('../migrations/20261225_knowledge_lesson_models.sql',import.meta.url),'utf8');
  sqlite.exec(migration);
  sqlite.exec(migration);
  const models = lessonModels();
  const practice = {id:'fixture_authored_ray',title:'自编角度练习',origin:'authored',stem:'入射光与镜面夹角为 35°，求入射角。',
    answer:'入射角为 55°。',scoring:'写出法线和入射光线的夹角。',
    steps:[{title:'作法线',body:'画一条与镜面垂直、过入射点的直线。'},
      {title:'求余角',body:'90°−35°=55°。',comment:'入射角以法线为基准。'}]};
  models[0].authoredPractice = [practice];
  const lesson = {overview:'整节说明 1',topics:[topic(1)],models};
  const opts = {subjectKey:'phys',textbookRef:'已核验教材版次'};
  assert.throws(() => normalizeKnowledgeLesson({...lesson,models:[models[0]]},opts),/two to four/);
  assert.throws(() => normalizeKnowledgeLesson({...lesson,models:[models[0],models[0]]},opts),/model ID/);
  assert.throws(() => normalizeKnowledgeLesson({...lesson,models:[models[0],{
    ...models[1],authoredPractice:[{...practice,id:'fake_exam',questionId:'fixture_real'}]
  }]},opts),/authored practice identity or provenance/);
  assert.throws(() => normalizeKnowledgeLesson({...lesson,models:[models[0],{
    ...models[1],svgDiagram:'<svg onload="alert(1)"><path/></svg>'
  }]},opts),/diagram/);
  sqlite.prepare('UPDATE knowledge_textbook_lesson_guides SET lesson_json=? WHERE section_id=?')
    .run(JSON.stringify(normalizeKnowledgeLesson(lesson,opts)),sectionId(1));
  const link = sqlite.prepare('INSERT INTO knowledge_lesson_model_links(section_id,model_id,q_id,sort_order) VALUES(?,?,?,?)');
  link.run(sectionId(1),models[0].id,'fixture_original',1);
  link.run(sectionId(1),models[1].id,'fixture_real',1);
  link.run(sectionId(1),models[0].id,'fixture_not_mapped',2);
  link.run(sectionId(1),models[0].id,'fixture_unapproved',3);
  link.run(sectionId(1),models[0].id,'fixture_other_subject',4);
  link.run(sectionId(1),'missing-model','fixture_real',5);

  const section = (await getKnowledgeSectionDetail(db,admin,{...scope,sectionId:sectionId(1)})).section;
  assert.equal(section.lessonGuide.models.length,2);
  assert.equal(section.lessonGuide.models[0].authoredPractice[0].sourceLabel,'站内原创练习');
  assert.equal(section.lessonGuide.models[0].authoredPractice[0].questionId,undefined);
  assert.deepEqual(section.lessonGuide.models[0].questions.map(q => [q.questionId,q.sourceLabel]),[
    ['fixture_original','原创模拟练习']
  ]);
  assert.deepEqual(section.lessonGuide.models[1].questions.map(q => [q.questionId,q.sourceLabel]),[
    ['fixture_real','真题']
  ]);
  const instructor = (await getKnowledgeSectionDetail(db,teacher,{...scope,sectionId:sectionId(1)})).section;
  assert.deepEqual(instructor.lessonGuide.models[0].questions,[]);
  const denied = {deepAccess:true,role:'student',membershipAccess:{premium:true,unrestricted:false,
    subscriptions:[{allowedBand:'junior',allowedSubject:'math',scopeType:'single_subject'}]}};
  assert.equal((await getKnowledgeSectionDetail(db,denied,{...scope,sectionId:sectionId(1)})).section.lessonGuide,undefined);
  assert.deepEqual((await getKnowledgeQuestionReferences(db,denied,{qId:'fixture_original'})).sources,[]);
  const response = await call('/api/v1/knowledge/question-source?qId=fixture_original',true);
  const original = await response.json();
  assert.equal(response.status,200);
  assert.equal(original.sourceKind,'original_practice');
  assert.deepEqual(original.sources.flatMap(source=>source.models || []).map(model=>model.id),[models[0].id]);
  assert.equal(original.sources[0].models[0].authoredPractice[0].answer,practice.answer);
  assert.equal(original.sources[0].models[0].questions,undefined);
  const verified = await getKnowledgeQuestionReferences(db,admin,{qId:'fixture_real'});
  assert.deepEqual(verified.sources.flatMap(source=>source.models || []).map(model=>model.id),[models[1].id]);
  assert.equal((await getKnowledgeSectionDetail(db,admin,{sectionId:sectionId(2)})).section.lessonGuide.models,undefined);

  const guide = await buildKnowledgeChapterManual(db,admin,{...scope,sectionId:sectionId(1),lessonGuide:true});
  const bytes = Buffer.from(guide.bytes).toString('utf8');
  for (const part of ['一、知识梳理','二、重难点突破','三、知识应用 · 高频常考模型','四、典型例题精讲','五、易错易混点拨',
    ...models.map(model=>model.title),'站内原创练习',practice.answer,'原创模拟练习','真题','word/media/figure-3.svg']) assert.ok(bytes.includes(part),part);
  const chapter = await buildKnowledgeChapterManual(db,admin,{...scope,lessonGuide:true});
  const chapterDoc = Buffer.from(chapter.bytes).toString('utf8');
  assert.equal(chapterDoc.split('三、知识应用 · 高频常考模型').length-1,1);
  assert.equal(chapterDoc.split('三、典型例题精讲').length-1,4);
});

test('唯一审核课节统一旧卡教材定位，保留原 ID、旧章节和歧义时回退', async t => {
  const {sqlite,db,call} = fixture(t);
  const pilotId = 'art_hubei_jun_v1_stem_complete_v1_phys_k_13';
  const legacyId = 'hub_junior_phys_019';
  const nodeForPilot = 'junior_phys_c13_i6';
  const nodeForLegacy = 'junior_phys_c13_i2';
  const node = sqlite.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES (?,'junior','phys','物理',3,?)`);
  node.run(nodeForPilot,'小孔成像');
  node.run(nodeForLegacy,'光沿直线传播的条件');
  const rows = [
    [pilotId,nodeForPilot,'小孔成像与几何光路','人教版《物理》八年级上册（2024年修订版）第88页'],
    [legacyId,nodeForLegacy,'光沿直线传播的条件','人教版初中物理 · 八年级上册（2024年修订版） · 第4章第1节，印刷页69起']
  ];
  const seed = sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison,source_url)
    VALUES (?,'phys',?,'核心概念',?,'旧知识卡原正文',?,'已有练习提示','[]','https://example.invalid/old-page')`);
  for (const row of rows) seed.run(...row);
  const officialUrl = 'https://example.invalid/approved-textbook';
  sqlite.prepare('UPDATE knowledge_textbook_lesson_guides SET source_url=? WHERE section_id=?').run(officialUrl,sectionId(1));
  const attach = sqlite.prepare('INSERT INTO knowledge_lesson_node_links(section_id,node_id,topic_id) VALUES(?,?,?)');
  attach.run(sectionId(1),nodeForPilot,'fixture_topic_1');
  attach.run(sectionId(1),nodeForLegacy,'fixture_topic_1');
  attach.run(sectionId(6),nodeForLegacy,'fixture_topic_6');
  attach.run(sectionId(2),nodeForLegacy,'unknown-topic');

  const verified = '试验版 · 八年级上册 · 第四章 光现象 · 实验课节 1';
  const list = await listKnowledgeCards(db,guest,{stage:'junior',subject:'phys',chapterId:'junior_phys_c13'});
  assert.deepEqual(list.cards.map(card=>card.kbId).sort(),[pilotId,legacyId].sort());
  assert.ok(list.cards.every(card=>card.textbookRef===verified));
  for (const [id,nodeId] of rows) {
    const response = await call('/api/v1/knowledge/detail?kbId='+id,true);
    const {card} = await response.json();
    assert.equal(response.status,200);
    assert.equal(card.kbId,id);
    assert.equal(card.nodeId,nodeId);
    assert.equal(card.chapterId,'junior_phys_c13');
    assert.equal(card.textbookRef,verified);
    assert.equal(card.sourceUrl,officialUrl);
    assert.equal(card.textbookPath.section,'实验课节 1');
    if (id===pilotId) assert.equal(card.studyGuide.foundation.referenceNote,'');
  }
  const oldScope = {stage:'junior',subject:'phys',chapterId:'junior_phys_c13'};
  for (const requested of [{...oldScope,kbId:pilotId},oldScope]) {
    const word = await buildKnowledgeChapterManual(db,admin,requested);
    const text = Buffer.from(word.bytes).toString('utf8');
    assert.ok(text.includes(verified));
    assert.doesNotMatch(text,/第88页|第90页|印刷页69起/u);
  }
  assert.deepEqual(sqlite.prepare('SELECT kb_id,node_id,textbook_ref FROM knowledge_base ORDER BY kb_id').all()
    .map(row=>[row.kb_id,row.node_id,row.textbook_ref]),rows.map(([id,nodeId,,reference])=>[id,nodeId,reference]));

  attach.run(sectionId(2),nodeForPilot,'fixture_topic_2');
  const fallback = (await getKnowledgeDetail(db,admin,{kbId:pilotId})).card;
  assert.match(fallback.textbookRef,/第88页/u);
  assert.match(fallback.studyGuide.foundation.referenceNote,/第90页/u);
  assert.equal((await getKnowledgeDetail(db,admin,{kbId:legacyId})).card.textbookRef,verified);
});

test('待审课节使用同册同科教材引用，章节练习仅采用已审核真实试题',async t => {
  const {sqlite,db} = fixture(t);
  const sourceUrl = 'https://www.pep.com.cn/history';
  const verifiedSectionId = 'kbsection_fixture_exact_history';
  const siblingSectionId = 'kbsection_fixture_history_neighbor';
  const chapter = '辽宋夏金多民族政权的并立与元朝的统一';
  sqlite.prepare(`INSERT INTO knowledge_textbook_books(book_id,stage,subject_key,title,edition,source_url)
    VALUES('fixture_history','senior','hist','必修 中外历史纲要（上）','统编版',?)`).run(sourceUrl);
  sqlite.prepare(`INSERT INTO knowledge_textbook_chapters(chapter_id,book_id,title)
    VALUES('fixture_history_chapter','fixture_history',?)`).run('第三单元 '+chapter);
  const addSection = sqlite.prepare(`INSERT INTO knowledge_textbook_sections(section_id,chapter_id,title,source_url)
    VALUES(?,'fixture_history_chapter',?,?)`);
  addSection.run(verifiedSectionId,'第9课 两宋的政治和军事',sourceUrl);
  addSection.run(siblingSectionId,'第10课 辽夏金元的统治',sourceUrl);
  sqlite.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES('senior_hist_c3_i1','senior','hist','历史',3,'两宋的政治和军事')`).run();
  const addCard = sqlite.prepare(`INSERT INTO knowledge_base(kb_id,subject_key,node_id,title,category,plain_definition,textbook_ref,formula_or_template,trap_comparison)
    VALUES(?,'hist','senior_hist_c3_i1',?,'核心概念','已有作者摘要',?,'既有表达','[]')`);
  addCard.run('old_exact_history','宋初分割地方权力','统编版《中外历史纲要（上）》第3单元 第9课 P52');
  addCard.run('other_history_volume','同号下册','统编版《中外历史纲要（下）》第3单元 第9课 P52');
  addCard.run('wrong_history_unit','跨章同号','统编版《中外历史纲要（上）》第4单元 第9课 P52');

  const q = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,source_file_name,paper_year,paper_region,review_status)
    VALUES(?,'senior','hist','senior_hist_c3_i1','基础','解答题','既有题库题面','此处绝不展开答案','不得一并返回解析',?,? ,?,'2024','湖北',?)`);
  for (const [id,file,status] of [['approved_real','2024高考真题','verified'],['approved_mock','2024原创模拟','approved'],
    ['pending_real','2024高考真题','unreviewed']]) q.run(id,id,id,file,status);

  const read = (viewer,sectionId) => getKnowledgeSectionDetail(db,viewer,{sectionId});
  const approved = await read(admin,verifiedSectionId);
  assert.equal(approved.section.lessonGuideAvailable,false);
  assert.deepEqual(approved.fallback.cards.map(card=>[card.kbId,card.association]),[['old_exact_history','legacy_textbook_reference']]);
  assert.equal(approved.practice.match,'chapter');
  assert.deepEqual(approved.relatedQuestions.map(question=>[question.questionId,question.sourceKind]),[['approved_real','past_exam']]);
  assert.ok(!JSON.stringify(approved).includes('此处绝不展开答案'));
  const sibling = await read(admin,siblingSectionId);
  assert.deepEqual(sibling.fallback.cards,[]);
  assert.equal(sibling.practice.match,'chapter');
  assert.deepEqual(sibling.relatedQuestions.map(question=>question.questionId),['approved_real']);
  const parent = await read({role:'parent',deepAccess:false},verifiedSectionId);
  assert.deepEqual(parent.fallback.cards,[]);
  assert.equal(parent.practiceAllowed,false);
  assert.deepEqual(parent.relatedQuestions,[]);
  const wrongSubject = await read({role:'student',deepAccess:true,membershipAccess:{premium:true,unrestricted:false,
    subscriptions:[{allowedBand:'senior',allowedSubject:'math',scopeType:'single_subject'}]}},verifiedSectionId);
  assert.deepEqual(wrongSubject.fallback.cards,[]);
  assert.deepEqual(wrongSubject.relatedQuestions,[]);
});


test('已审核全量公式讲义通过课节读取并保留六个模型和精讲', async t => {
  const {sqlite,db} = fixture(t);
  const {svgDiagram} = topic(1);
  const items = (count,create) => Array.from({length:count},(_,index)=>create(index+1));
  const steps = [
    {title:'标出法线',formula:'a = 35^\\circ',comment:'先读图'},
    {title:'计算余角',formula:'b = 90^\\circ - a',comment:'以法线为基准'}
  ];
  const diagram = title => ({title,svgDiagram,diagramAlt:'依据光路图核对给定条件。'});
  const models = items(6,number=>({
    ...lessonModels()[0],id:'full_model_'+number,title:'光路模型 '+number,
    method:steps,thinkingPath:steps,
    authoredPractice:[{id:'full_practice_'+number,title:'角度练习 '+number,origin:'authored',
      stem:'根据图 '+number+' 求反射角。',answer:'先读入射角。',steps,scoring:'说明依据。'}]
  }));
  const lesson = {
    overview:'用法线定位入射角，再验证反射方向。',topics:[topic(1)],models,
    depth:'full',presentation:'formula',deepDive:{
      mindMap:diagram('入射与反射关系'),
      knowledge:items(3,number=>({title:'光路知识 '+number,explanation:'读出光的传播方向。',
        derivation:'用入射角和反射角相等验证。',conditions:'同一镜面。'})),
      diagrams:items(2,number=>diagram('光路图 '+number)),
      examples:items(6,number=>({id:'full_example_'+number,origin:'authored',title:'例题 '+number,
        level:'基础',stem:'根据题图 '+number+' 标记方向。',answer:'以法线为参照。',
        scoring:'标注角度和方向。',thoughtChain:['先作法线','再比较角度'],methods:[{title:'分析角度',steps}]})),
      errors:items(4,number=>({trap:'常见错误 '+number,correct:'以法线为参照。',reason:'避免把余角读成入射角。'}))
    }
  };
  sqlite.prepare('UPDATE knowledge_textbook_lesson_guides SET lesson_json=? WHERE section_id=?')
    .run(JSON.stringify(lesson),sectionId(1));

  const detail = await getKnowledgeSectionDetail(db,admin,{...scope,sectionId:sectionId(1)});
  assert.equal(detail.section.lessonGuideAvailable,true);
  const guide = detail.section.lessonGuide;
  assert.equal(guide.depth,'full');
  assert.equal(guide.presentation,'formula');
  assert.equal(guide.models.length,6);
  assert.equal(guide.models[5].thinkingPath[1].formula,steps[1].formula);
  assert.equal(guide.models[5].authoredPractice[0].steps[0].formula,steps[0].formula);
  assert.deepEqual(guide.deepDive.examples[5].methods[0].steps,steps);
  const denied = await getKnowledgeSectionDetail(db,guest,{...scope,sectionId:sectionId(1)});
  assert.equal(denied.section.lessonGuide,undefined);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { buildKnowledgeChapterManual, getKnowledgeCatalog, getKnowledgeDetail, getKnowledgeSectionDetail, listKnowledgeCards } from '../knowledge-hub.mjs';
import { fingerprintKnowledgeMother, normalizeKnowledgeSupplement } from '../knowledge-study-guide.mjs';

const admin = { deepAccess: true, role: 'admin' };
const guest = { deepAccess: false };
const diagram = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120"><text x="12" y="35">由证据作判断</text><path d="M12 58 H210" stroke="#155e75"/></svg>';
const physics = { stage: 'junior', subjectKey: 'phys', nodeId: 'junior_phys_c13_i2', id: 'fixture_phys_depth',
  title: '光沿直线传播', stem: '同一束光在均匀的空气中传播。观察到的光的传播路径是什么？',
  principle: '判断光路时要同时核对介质相同且均匀。' };
const history = { stage: 'senior', subjectKey: 'hist', nodeId: 'senior_hist_c1_i1', id: 'fixture_hist_depth',
  title: '史料与历史解释', stem: '材料列出了一处遗址的出土器物。说明为什么不能只凭单件器物推断完整的社会制度。',
  principle: '历史解释以可核查的史料为基础，还要区分材料事实和研究者推断。' };

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../migrations/20261223_knowledge_card_supplements.sql', import.meta.url), 'utf8');
  sqlite.exec(schema);
  sqlite.exec(migration);
  sqlite.exec(migration);
  return { sqlite, db: { prepare(sql) {
    const bind = (...args) => ({
      first: async () => sqlite.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } })
    });
    return { ...bind(), bind };
  } } };
}

function lessonGuide({ principle, stem, subjectKey }) {
  const science = subjectKey === 'phys';
  return {
    foundation: { principle, rules: [
      { title: science ? '介质条件' : '证据类型', body: science ? '透明介质相同而且均匀，满足直线传播的条件。' : '出土器物属于实物史料，须记录出土位置。' },
      { title: science ? '传播方向' : '证据边界', body: science ? '带箭头的线段同时表示光路与传播方向。' : '单件器物可以支持与它直接相关的结论。' }
    ] },
    methods: {
      explanation: science ? '在同种均匀介质内沿可见光束的轨迹画直线，再加箭头表示传播方向。'
        : '对材料的陈述进行分层。先写器物的可观察特征，再和其他地点或年代的材料交叉核对。',
      diagramAlt: '先检查证据，再判断结论',
      ...(science ? { formula: '同种且均匀 ⇒ 光沿直线传播。' } : {})
    },
    example: { stem, steps: [
      { title: '核对题设', body: science ? '空气均匀且光束始终在同一种介质内。' : '观察对象只是一件器物，无法单独代表全部社会成员。', comment: '先写题目可确认的条件。' },
      { title: '连接证据与结论', body: science ? '满足条件时，画出带箭头的直线。' : '应再收集遗址分布、墓葬和文献等信息，验证推断。', comment: '结论不能超出证据能够支持的范围。' }
    ], answer: science ? '光在该空气中沿直线传播。' : '单件器物只提供局部证据，需和其他史料互证。',
    scoring: '列出题设证据，再写对应判断，各计 1 分。' },
    pitfalls: [
      { trap: '忽略限定条件。', correct: '写出结论前，先交代题目已给的条件。' },
      { trap: '把观察和推断写成同一件事。', correct: '分别写现象或史料，再说明据此能得出的结论。' }
    ],
    pitfallAnalysis: [
      { title: '条件遗漏', body: '背诵结论时容易只记得后半句。把题设的关键限制逐项和原理对应，可以防止错误迁移。' },
      { title: '归因超范围', body: '只写直觉判断会跳过证据链。逐句核对材料中能支持该判断的具体文字。' }
    ],
    pitfallMnemonic: '先核条件，再写证据，最后下结论。'
  };
}

async function seed(sqlite, sample, { status = 'approved', qStatus = 'verified', source = '2025 年书面考试原卷.pdf' } = {}) {
  const { id, stage, subjectKey, nodeId, title, stem } = sample;
  const qId = id + '_exam';
  const textbook = '测试校刊《课程读本》2025 年第 2 版第 18–19 页';
  sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison)
    VALUES (?,?,?,'核心概念',?,'已有普通知识卡摘要',?,'已有普通答题提示','[]')`)
    .run(id,subjectKey,nodeId,title,textbook);
  sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,options_json,review_status,is_variant,source_file_name,paper_year,paper_region)
    VALUES (?,?,?,?,'基础','简答题',?,'原题核验答案','原题核验解析',?,?,'[]',?,0,?,'2025','原卷测试地区')`)
    .run(qId,stage,subjectKey,nodeId,stem,qId,qId,qStatus,source);
  const question = sqlite.prepare('SELECT * FROM question_bank WHERE q_id=?').get(qId);
  const supplement = {
    kbId: id, textbookRef: textbook, sourceUrl: 'https://example.invalid/textbook_2019#page=18',
    motherQuestionId: qId, motherSourceRef: '2025 年书面考试原卷 第 6 题 第 3 页',
    motherSourceUrl: 'https://example.invalid/2025-written-paper_3.pdf#page=3',
    svgDiagram: diagram, studyGuide: lessonGuide(sample), motherFingerprint: await fingerprintKnowledgeMother(question)
  };
  sqlite.prepare(`INSERT INTO knowledge_card_supplements
    (kb_id,textbook_ref,source_url,mother_q_id,mother_fingerprint,mother_source_ref,mother_source_url,svg_diagram,
     study_guide_json,review_status,reviewed_by,reviewed_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,'fixture reviewer','2026-12-03T09:00:00Z')`)
    .run(id,textbook,supplement.sourceUrl,qId,supplement.motherFingerprint,supplement.motherSourceRef,
      supplement.motherSourceUrl,diagram,JSON.stringify(supplement.studyGuide),status);
  return supplement;
}

test('已审核理科与文科增补沿用原知识卡，单卡和章节 Word 共用内容和加密标记', async t => {
  const { sqlite, db } = fixture(t);
  const science = await seed(sqlite, physics);
  const humanities = await seed(sqlite, history);
  assert.deepEqual(normalizeKnowledgeSupplement(science, { subjectKey:'phys' }).motherFingerprint,science.motherFingerprint);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM knowledge_base').get().n,2);
  for (const [sample, supplement] of [[physics,science],[history,humanities]]) {
    const input = { kbId: sample.id };
    const { card } = await getKnowledgeDetail(db, admin, input);
    const { card: summary } = await getKnowledgeDetail(db, guest, input);
    assert.equal(card.kbId,sample.id);
    assert.equal(card.nodeId,sample.nodeId);
    assert.equal(card.subjectKey,sample.subjectKey);
    assert.equal(summary.plainDefinition,'已有普通知识卡摘要');
    assert.equal(summary.studyGuide,undefined);
    assert.equal(summary.motherSourceRef,undefined);
    assert.equal(card.studyGuide.foundation.principle,sample.principle);
    assert.equal(card.motherQuestionId,supplement.motherQuestionId);
    assert.equal(card.motherSourceRef,supplement.motherSourceRef);
    assert.equal(card.motherSourceUrl,supplement.motherSourceUrl);
    assert.equal(card.studyGuide.example.stem,sample.stem);
    assert.equal(card.canExportStudyGuide,true);
    assert.equal(card.motherFingerprint,undefined);
    if (sample.subjectKey === 'hist') assert.equal(card.studyGuide.methods.formula,'');
    for (const kbId of [sample.id, undefined]) {
      const result = await buildKnowledgeChapterManual(db, admin, {
        stage: card.stage,subject: card.subjectKey,chapterId: card.chapterId,kbId
      });
      assert.equal(result.privateFile,true);
      assert.match(result.fileName, kbId ? /教材帮\.docx$/u : /知识库精讲与答题模板手册\.docx$/u);
      const zipped = Buffer.from(result.bytes).toString('utf8');
      for (const text of [sample.title,'教材知识全解（基础帮）','原理图解与二级结论（方法帮）','左讲右例·典型母题精析（例题帮）',
        '易错易混警示（易错帮）',supplement.motherSourceRef,supplement.sourceUrl,supplement.motherSourceUrl,sample.stem,'word/media/figure-1.svg','边批与采分']) {
        assert.ok(zipped.includes(text),text);
      }
    }
  }
});

test('未审核、学科无权、题库修改、非书面英语与模拟题均不发布增补', async t => {
  const { sqlite, db } = fixture(t);
  const draft = await seed(sqlite, physics, { status:'draft' });
  const get = async (id, viewer = admin) => (await getKnowledgeDetail(db,viewer,{kbId:id})).card;
  assert.equal((await get(physics.id)).studyGuide,undefined);
  await assert.rejects(buildKnowledgeChapterManual(db,admin,{ stage:'junior',subject:'phys',kbId:physics.id }),
    {code:'knowledge_card_guide_unavailable'});
  assert.throws(() => sqlite.prepare("UPDATE knowledge_card_supplements SET review_status='approved',reviewed_by=NULL").run(),
    /CHECK constraint/);
  sqlite.prepare("UPDATE knowledge_card_supplements SET review_status='approved' WHERE kb_id=?").run(physics.id);
  assert.equal((await get(physics.id)).canExportStudyGuide,true);
  const allowed = { deepAccess:true, role:'student', membershipAccess:{ premium:true,unrestricted:false,
    subscriptions:[{ allowedBand:'junior',allowedSubject:'phys',scopeType:'single_subject' }] } };
  const denied = { ...allowed,membershipAccess:{...allowed.membershipAccess,
    subscriptions:[{ allowedBand:'junior',allowedSubject:'math',scopeType:'single_subject' }]} };
  assert.equal((await get(physics.id,allowed)).canExportStudyGuide,true);
  assert.equal((await get(physics.id,denied)).studyGuide,undefined);
  assert.equal((await get(physics.id,denied)).plainDefinition,'已有普通知识卡摘要');

  sqlite.prepare("UPDATE question_bank SET answer_text='审校后题库答案改变' WHERE q_id=?").run(draft.motherQuestionId);
  assert.equal((await get(physics.id)).studyGuide,undefined);
  sqlite.prepare("UPDATE question_bank SET answer_text='原题核验答案',manual_node_id='junior_phys_c13_i3' WHERE q_id=?").run(draft.motherQuestionId);
  assert.equal((await get(physics.id)).studyGuide,undefined);

  await seed(sqlite, history, { source:'2025 课后模拟题.pdf' });
  assert.equal((await get(history.id)).studyGuide,undefined);
  const english = { ...history,stage:'senior',subjectKey:'en',nodeId:'senior_en_c1_i1',id:'fixture_audio_depth',
    title:'英语语法结构',stem:'Listen to the recording and select the correct response.' };
  const audio = await seed(sqlite,english);
  assert.throws(() => normalizeKnowledgeSupplement(audio, { subjectKey:'en' }),/written English scope/);
  assert.equal((await get(english.id)).studyGuide,undefined);
  assert.throws(() => normalizeKnowledgeSupplement({ ...draft,svgDiagram:'<svg onload="alert(1)"><rect/></svg>' }),/svgDiagram/);
});

test('教材目录和原创例题可独立于题库投放，旧卡状态及同节点练习保留', async t => {
  const { sqlite, db } = fixture(t);
  const tree = readFileSync(new URL('../migrations/20261223_knowledge_textbook_tree.sql', import.meta.url), 'utf8');
  sqlite.exec(tree);
  sqlite.exec(tree);
  const original = { ...history, id:'fixture_original_textbook', title:'材料观点与证据', nodeId:'' };
  const bookId = 'kbbook_hist_record';
  const chapterId = 'kbchapter_evidence';
  const sectionId = 'kbsection_materials';
  sqlite.prepare(`INSERT INTO knowledge_textbook_books(book_id,stage,subject_key,title,edition,sort_order)
    VALUES (?,'senior','hist','必修上册','测试校刊《课程读本》2025 版',1)`).run(bookId);
  sqlite.prepare('INSERT INTO knowledge_textbook_chapters(chapter_id,book_id,title) VALUES (?, ?, ?)').run(chapterId,bookId,'第一章 史料证据');
  sqlite.prepare('INSERT INTO knowledge_textbook_sections(section_id,chapter_id,title) VALUES (?, ?, ?)').run(sectionId,chapterId,'第一节 解释的证据边界');
  assert.throws(() => sqlite.prepare(`INSERT INTO knowledge_textbook_books(book_id,stage,subject_key,title,edition)
    VALUES ('fixture-disallowed-junior','junior','hist','初中历史','征订版')`).run(),/CHECK constraint/);
  const attach = sqlite.prepare('INSERT INTO knowledge_card_placements(kb_id,section_id,sort_order) VALUES (?,?,?)');
  const insertBase = sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison)
    VALUES (?,'hist',?,'核心概念',?,'原有作者摘要',?,'已有学习提示','[]')`);
  const cite = '测试校刊《课程读本》2025 版 · 必修上册 · 第一章 史料证据 · 第一节 解释的证据边界 · 材料观点与证据';
  const publish = sqlite.prepare(`INSERT INTO knowledge_card_supplements(kb_id,textbook_ref,svg_diagram,study_guide_json,
      review_status,reviewed_by,reviewed_at) VALUES (?,?,?,?,'approved','fixture reviewer','2026-12-04T08:00:00Z')`);
  const authored = lessonGuide(original);
  authored.foundation.keywords = ['历史解释','史料'];
  authored.methods.mnemonic = '先认材料，再找证据，最后说明边界。';
  authored.example.origin = 'authored';
  authored.example.options = ['A. 扩大证据来源','B. 用一个物件概括所有地点'];
  const data = normalizeKnowledgeSupplement({ kbId:original.id,textbookRef:cite,svgDiagram:diagram,studyGuide:authored });
  assert.equal(data.sourceUrl,'');
  assert.equal(data.motherQuestionId,undefined);
  insertBase.run(original.id,'',original.title,cite);
  publish.run(original.id,cite,diagram,JSON.stringify(data.studyGuide));
  attach.run(original.id,sectionId,1);

  const filters = { stage:'senior',subject:'hist',bookId,chapterId,sectionId };
  const content = await getKnowledgeDetail(db,admin,{ kbId:original.id });
  assert.equal(content.card.nodeId,'');
  assert.equal(content.card.sectionId,sectionId);
  assert.equal(content.card.studyGuide.example.origin,'authored');
  assert.deepEqual(content.card.studyGuide.example.options,authored.example.options);
  assert.deepEqual(content.card.textbookPath,{
    edition:'测试校刊《课程读本》2025 版',volume:'必修上册',chapter:'第一章 史料证据',
    section:'第一节 解释的证据边界',concept:original.title
  });
  assert.equal(content.relatedQuestionCount,0);
  assert.deepEqual(content.relatedQuestions,[]);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM question_bank').get().n,0);
  assert.equal(sqlite.prepare("SELECT node_id FROM knowledge_base WHERE kb_id=?").get(original.id).node_id,'');
  const treeCatalog = await getKnowledgeCatalog(db,guest,filters);
  const historySubject = treeCatalog.stages.find(stage => stage.key === 'senior').subjects.find(subject => subject.key === 'hist');
  assert.deepEqual(historySubject.books.map(book => book.id),[bookId]);
  assert.equal(historySubject.books[0].chapters[0].sections[0].id,sectionId);
  assert.equal(treeCatalog.totalCards,1);
  const list = await listKnowledgeCards(db,admin,filters);
  assert.deepEqual(list.cards.map(card => card.kbId),[original.id]);
  assert.equal((await listKnowledgeCards(db,admin,{ ...filters, sectionId:'kbsection_other' })).total,0);
  assert.equal((await listKnowledgeCards(db,admin,{ ...filters, stage:'junior',subject:'cn' })).total,0);

  const manual = await buildKnowledgeChapterManual(db,admin,{ ...filters,kbId:original.id });
  const word = Buffer.from(manual.bytes).toString('utf8');
  for (const part of ['大白话秒懂（基础帮）','原理图解与方法口诀（方法帮）','左讲右例·教材经典例题精析（例题帮）',
    '常见挖坑对比（易错帮）','原创教材例题',authored.example.options[0]]) assert.ok(word.includes(part),part);
  assert.match(word, /<w:b\/>[^<]*(?:<[^>]+>){0,8}历史解释<\/w:t>/u);
  assert.equal(manual.privateFile,true);

  const existing = { ...history,id:'fixture_moved_existing_card' };
  await seed(sqlite,existing);
  sqlite.prepare("UPDATE knowledge_card_supplements SET mother_q_id=NULL,mother_fingerprint='',mother_source_ref='',mother_source_url='',study_guide_json=? WHERE kb_id=?")
    .run(JSON.stringify(data.studyGuide),existing.id);
  sqlite.prepare("UPDATE question_bank SET source_file_name='原练习母题' WHERE q_id=?").run(existing.id + '_exam');
  sqlite.prepare("INSERT INTO knowledge_card_state(owner_id,kb_id,mastered,review,note) VALUES ('same-account',?,1,0,'旧笔记')").run(existing.id);
  attach.run(existing.id,sectionId,2);
  const old = await getKnowledgeDetail(db,{ ...admin,ownerId:'same-account' },{ kbId:existing.id });
  assert.equal(old.card.kbId,existing.id);
  assert.equal(old.card.nodeId,existing.nodeId);
  assert.deepEqual(old.card.state,{ mastered:true,review:false,note:'旧笔记' });
  assert.equal(old.practice.match,'exact');
  assert.deepEqual(old.relatedQuestions.map(question => question.questionId),[existing.id+'_exam']);

  sqlite.prepare('INSERT INTO knowledge_card_practice_links(kb_id,q_id) VALUES (?,?)').run(original.id,existing.id+'_exam');
  const linked = await getKnowledgeDetail(db,admin,{ kbId:original.id });
  assert.equal(linked.practice.match,'curated');
  assert.deepEqual(linked.relatedQuestions.map(question => question.questionId),[existing.id+'_exam']);
  const fallback = await getKnowledgeSectionDetail(db,admin,filters);
  assert.equal(fallback.section.lessonGuideAvailable,false);
  assert.deepEqual(fallback.fallback.cards.map(card => card.kbId),[original.id,existing.id]);
  assert.ok(fallback.fallback.cards.every(card => card.textbookPath.section==='第一节 解释的证据边界'));
  assert.deepEqual(fallback.relatedQuestions.map(question => question.questionId),[existing.id+'_exam']);
  assert.equal(fallback.practice.match,'curated');
  assert.equal(fallback.relatedQuestionCount,1);
  const nextPage = await getKnowledgeSectionDetail(db,admin,{...filters,questionOffset:'1'});
  assert.equal(nextPage.relatedQuestionCount,1);
  assert.deepEqual(nextPage.relatedQuestions,[]);
  const instructor = await getKnowledgeSectionDetail(db,{deepAccess:true,role:'teacher'},filters);
  assert.equal(instructor.fallback.cards.length,2);
  assert.equal(instructor.practiceAllowed,false);
  assert.deepEqual(instructor.relatedQuestions,[]);
  for (const viewer of [guest,{deepAccess:true,role:'student',membershipAccess:{premium:false}}]) {
    const publicFallback = await getKnowledgeSectionDetail(db,viewer,filters);
    assert.equal(publicFallback.section.title,fallback.section.title);
    assert.deepEqual(publicFallback.fallback.cards,[]);
    assert.deepEqual(publicFallback.relatedQuestions,[]);
  }
  const linkedCatalog = await getKnowledgeCatalog(db,guest,filters);
  const section = linkedCatalog.stages.find(stage => stage.key === 'senior').subjects.find(subject => subject.key === 'hist')
    .books[0].chapters[0].sections[0];
  assert.equal(section.relatedQuestionCount,1);
  assert.equal(section.cardCount,2);
  sqlite.prepare("UPDATE question_bank SET review_status='discarded' WHERE q_id=?").run(existing.id+'_exam');
  const withdrawn = await getKnowledgeDetail(db,admin,{ kbId:original.id });
  assert.equal(withdrawn.relatedQuestionCount,0);
  assert.equal(withdrawn.card.studyGuide.example.origin,'authored');
});

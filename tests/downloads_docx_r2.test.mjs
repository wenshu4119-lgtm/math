import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import { DocxDocument, formatMathToDocxText, sanitizeDocxFileName } from '../docx-builder.mjs';

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => sqliteDb.prepare(sql).get(...bound) ?? null,
        all: async () => ({ results: sqliteDb.prepare(sql).all(...bound) }),
        run: async () => {
          const info = sqliteDb.prepare(sql).run(...bound);
          return { meta: { changes: Number(info.changes || 0) } };
        }
      };
    };
    return {
      bind: (...args) => execWithBinds(args),
      first: async () => execWithBinds([]).first(),
      all: async () => execWithBinds([]).all(),
      run: async () => execWithBinds([]).run()
    };
  }
  return {
    prepare: (sql) => makePrepared(sql),
    batch: async (preparedList) => {
      const results = [];
      for (const p of preparedList) results.push(await p.run());
      return results;
    }
  };
}

function createMockR2Bucket() {
  const store = new Map();
  return {
    _store: store,
    put: async (key, value, opts = {}) => {
      const bytes = value instanceof Uint8Array
        ? value
        : new Uint8Array(await new Response(value).arrayBuffer());
      store.set(key, { bytes, httpMetadata: opts.httpMetadata || {}, customMetadata: opts.customMetadata || {} });
      return { key, size: bytes.byteLength };
    },
    get: async (key) => {
      const item = store.get(key);
      if (!item) return null;
      return {
        key,
        size: item.bytes.byteLength,
        body: item.bytes,
        httpMetadata: item.httpMetadata,
        customMetadata: item.customMetadata,
        arrayBuffer: async () => item.bytes.buffer.slice(item.bytes.byteOffset, item.bytes.byteOffset + item.bytes.byteLength)
      };
    },
    delete: async (key) => {
      store.delete(key);
    }
  };
}

function makeTestEnv(sqliteDb, bucket) {
  return {
    DB: createSqliteD1Adapter(sqliteDb),
    DOWNLOADS_BUCKET: bucket,
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'false',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

// 解析标准 STORE ZIP，提取文件名与 UTF-8 文本内容以验证 OOXML 结构完整性
function parseZipStoreEntries(zipBytes) {
  assert.equal(zipBytes[0], 0x50, 'ZIP magic P');
  assert.equal(zipBytes[1], 0x4B, 'ZIP magic K');
  assert.equal(zipBytes[2], 0x03, 'ZIP local sig 3');
  assert.equal(zipBytes[3], 0x04, 'ZIP local sig 4');

  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map();
  let pos = 0;

  while (pos + 30 <= zipBytes.byteLength) {
    const sig = view.getUint32(pos, true);
    if (sig !== 0x04034B50) break;
    const compMethod = view.getUint16(pos + 8, true);
    const compSize = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    const name = decoder.decode(zipBytes.subarray(pos + 30, pos + 30 + nameLen));
    const dataStart = pos + 30 + nameLen + extraLen;
    const dataBytes = zipBytes.subarray(dataStart, dataStart + compSize);
    assert.equal(compMethod, 0, `${name} should use STORE compression`);
    entries.set(name, decoder.decode(dataBytes));
    pos = dataStart + compSize;
  }
  return entries;
}

test('Word 支持地理 SVG 的本地箭头标记，拒绝外部引用', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><defs><marker id="arrow-01"><path d="M0 0 L8 4 L0 8 Z"/></marker></defs><path marker-end="url(#arrow-01)" d="M10 20 H100"/></svg>';
  const doc = new DocxDocument();
  assert.ok(doc.addQuestionImage({ svg, description: '要素传导过程' }));
  assert.equal(doc.addQuestionImage({ svg: svg.replace('url(#arrow-01)', 'url(https://example.test/image.svg#arrow-01)') }), false);
  assert.equal(doc.addQuestionImage({ svg: svg.replace('marker-end', 'fill') }), false);
  assert.equal(doc.images.length, 1);
  assert.equal(doc.images[0].data, svg);
});

test('docx-builder 输出标准 ZIP/OOXML 结构并正确清洗 LaTeX 公式', () => {
  const mathCleaned = formatMathToDocxText('已知函数 $f(x)=\\frac{x^2+1}{x-1}$，若 $a \\ge \\sqrt{2}$ 且 $\\Delta \\neq 0$，求集合 $A \\cap B$。');
  assert.ok(!mathCleaned.includes('$'), 'should strip raw dollar delimiters');
  assert.ok(!mathCleaned.includes('\\frac'), 'should convert frac cleanly');
  assert.ok(mathCleaned.includes('x²') && mathCleaned.includes('≥') && mathCleaned.includes('√2') && mathCleaned.includes('≠') && mathCleaned.includes('∩'));

  const doc = new DocxDocument();
  doc.addCoverBanner({ kicker: '考点消灯 | 艺考生文化课靶向过关规划系统', title: '数学与文综测试文档', metaLine: '2026-11-25' });
  doc.addHeading(1, '一、测试表格与公式');
  doc.addParagraph('题干：$x^2 \\le 4$，解集为 $[-2, 2]$。');
  doc.addTable({
    headers: ['学科', '分数', '状态'],
    rows: [['数学', '110', '达标'], ['英语', '105', '良好']],
    colWidthsPct: [30, 30, 40]
  });
  doc.addPageBreak();
  doc.addHeading(2, '二、第二页内容');
  doc.addAnswerSpace(2);

  const bytes = doc.toUint8Array();
  const entries = parseZipStoreEntries(bytes);
  for (const reqPart of ['[Content_Types].xml', '_rels/.rels', 'word/_rels/document.xml.rels', 'word/styles.xml', 'word/document.xml']) {
    assert.ok(entries.has(reqPart), `missing OOXML part: ${reqPart}`);
  }
  const docXml = entries.get('word/document.xml');
  assert.ok(docXml.includes('数学与文综测试文档'));
  assert.ok(docXml.includes('x² ≤ 4'));
  assert.ok(docXml.includes('<w:br w:type="page"/>'));
  assert.ok(docXml.includes('<w:tblHeader/>'));
  assert.ok(!sanitizeDocxFileName('a/b:c*?.docx').includes('/'));
});

test('端到端 R2+D1 下载归档闭环：全类型 .docx 生成、跨用户隔离、下载头检验与联动删除', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);

  // 先确认 /api/v1/bootstrap 仍严格 401 保护
  const bootUnauth = await worker.fetch(new Request('https://mrxu.uk/api/v1/bootstrap'), env);
  assert.equal(bootUnauth.status, 401);

  // 初始化表结构并灌入少量题库与五科背诵条目
  const bootSprint = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed_dl'), env);
  assert.equal(bootSprint.status, 200);

  const dbStmts = [];
  for (const sk of ['math', 'en', 'cn', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 10; i++) {
      const extraMath = sk === 'math'
        ? JSON.stringify({
            dim1_source: '人教A版必修一函数与导数核心概念',
            dim6_traps: [{ title: '忽略定义域限制', analysis: '解对数或分式不等式前务必先求 $x>0$ 定义域。' }],
            dim9_masterNote: { coreModel: '先定域后求导', pitfallMnemonic: '定义域优先，端点必检验' }
          })
        : '';
      dbStmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, math_study_json,
            text_hash, semantic_sig, review_status
          ) VALUES (?, 'senior', ?, ?, '基础', '选择', ?, '["A. 1","B. 2","C. 3","D. 4"]', 'A', '标准解析：代入检验即可。', ?, ?, ?, 'approved')`
        ).bind(
          `qb_dl_${sk}_${i}`,
          sk,
          `senior_${sk}_c1_i1`,
          `${sk} 测试题 ${i}：已知 $f(x)=\\frac{x^2}{2}$，求 $f(2)$。`,
          extraMath,
          `hdl_${sk}_${i}`,
          `sdl_${sk}_${i}`
        )
      );
    }
  }
  const recitSamples = [
    ['en', '高频词汇与派生词', 'abandon', '/əˈbændən/ v. 放弃；抛弃|词族派生:abandoned|同近义词:desert'],
    ['cn', '高频成语病句', '望文生义辨析', '成语“差强人意”表示大体上还能让人满意，切勿误用为完全不满意。'],
    ['hist', '历史史实概要', '1978年 · 十一届三中全会', '背景:拨乱反正。内容/措施:开启改革开放历史新时期。影响:实现伟大历史转折。'],
    ['politics', '政治必背核心要点', '实践是检验真理的唯一标准', '实践是主观见之于客观的活动，能够把指导实践的认识与实践结果加以对照。'],
    ['geo', '地理核心答题模板', '水循环与旱涝模板', '(1)地形抬升决定降水；(2)植被涵养水源调节径流季节变化。']
  ];
  recitSamples.forEach(([sk, cat, title, txt], idx) => {
    dbStmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, ?, ?, ?, '写出要点:', ?, '结合真题记忆', 95, ?)`
      ).bind(`r_dl_${idx}`, sk, cat, title, txt, `rh_dl_${idx}`)
    );
  });
  await env.DB.batch(dbStmts);

  const userA = 'art_guest_test_alice';
  const userB = 'art_guest_test_bob';

  // 创建冲刺档案
  const createRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/plan/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestId: userA,
      displayName: '测试艺考生张同学',
      baselineTotalScore: 340,
      targetTotalScore: 430,
      studyMode: 'full_time',
      subjectCombo: '政史地',
      offlineLessonTotal: 12,
      startDate: '2026-12-01',
      totalPlannedDays: 8
    })
  }), env);
  assert.equal(createRes.status, 200);
  const created = await createRes.json();
  const profileId = created.profile.profileId;
  const studyTask = created.tasks.find(t => t.taskKind === 'study');
  assert.ok(studyTask?.taskId);

  // 生成阶段模考并批改出诊断报告
  const mockGenRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/mocks/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId, subjectScope: 'all' })
  }), env);
  assert.equal(mockGenRes.status, 200);
  const mockObj = (await mockGenRes.json()).mockExam;
  const mockGradeRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/mocks/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mockId: mockObj.mockId,
      grading: (mockObj.questions || []).map((q, i) => ({ qId: q.qId, correct: i % 3 !== 0 }))
    })
  }), env);
  assert.equal(mockGradeRes.status, 200);

  const slotRecit = studyTask.dailySchedule.find(r => r.category === 'recitation');
  const slotPractice = studyTask.dailySchedule.find(r => r.category === 'practice' || r.type === 'self_study');
  assert.ok(slotRecit?.slotId && slotPractice?.slotId);

  // 1. 生成全部 6 类 Word 文档
  const genRequests = [
    { docType: 'proposal', profileId },
    { docType: 'task_packet', taskId: studyTask.taskId, options: { includePractice: true, includeConsolidation: true, includeRecitation: true, recitMode: 'cloze', includeLecture: true } },
    { docType: 'slot_task', taskId: studyTask.taskId, slotId: slotRecit.slotId, options: { recitMode: 'cloze' } },
    { docType: 'mock_exam', mockId: mockObj.mockId },
    { docType: 'mock_report', mockId: mockObj.mockId },
    {
      docType: 'study_notes',
      genericPayload: {
        title: '个人精选笔记测试',
        profileName: '张同学',
        sections: [{ heading: '英语高频短语', paragraphs: ['take advantage of 充分利用'] }]
      }
    }
  ];

  const authHdr = { 'X-Paper-Access-Code': 'stu-pass' };
  const generatedFiles = [];
  for (const payload of genRequests) {
    const res = await worker.fetch(new Request('https://mrxu.uk/api/v1/downloads/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHdr },
      body: JSON.stringify({ userId: userA, ...payload })
    }), env);
    assert.equal(res.status, 200, `generate failed for ${payload.docType}`);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.ok(data.file?.fileId?.startsWith('dl_'));
    assert.ok(data.file.fileName.endsWith('.docx'));
    assert.ok(data.file.fileSize > 2000);
    assert.ok(bucket._store.has(data.file.r2Key), `R2 should contain ${data.file.r2Key}`);
    generatedFiles.push(data.file);
  }

  // 2. 验证文件列表接口 & 跨用户隔离
  const listARes = await worker.fetch(new Request(`https://mrxu.uk/api/v1/downloads/list?userId=${encodeURIComponent(userA)}`, { headers: authHdr }), env);
  const listA = await listARes.json();
  assert.equal(listA.count, 6);
  const listBRes = await worker.fetch(new Request(`https://mrxu.uk/api/v1/downloads/list?userId=${encodeURIComponent(userB)}`, { headers: authHdr }), env);
  const listB = await listBRes.json();
  assert.equal(listB.count, 0);

  // 3. 验证跨用户无法下载 userA 的文件
  const crossGet = await worker.fetch(new Request(`https://mrxu.uk/api/v1/downloads/file/${generatedFiles[0].fileId}?userId=${encodeURIComponent(userB)}`, { headers: authHdr }), env);
  assert.equal(crossGet.status, 404);

  // 4. 下载并解析验证每一个 .docx 二进制文件
  for (const gf of generatedFiles) {
    const dlRes = await worker.fetch(new Request(`https://mrxu.uk${gf.downloadUrl}`, { headers: authHdr }), env);
    assert.equal(dlRes.status, 200);
    assert.equal(dlRes.headers.get('Content-Type'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const disp = dlRes.headers.get('Content-Disposition') || '';
    assert.ok(disp.includes('attachment') && disp.includes("filename*=UTF-8''"), `Bad Content-Disposition: ${disp}`);

    const ab = new Uint8Array(await dlRes.arrayBuffer());
    const entries = parseZipStoreEntries(ab);
    assert.ok(entries.has('word/document.xml'));
    const xml = entries.get('word/document.xml');
    assert.ok(xml.includes('考点消灯'));
    if (gf.fileType === 'task_packet') {
      assert.ok(xml.includes('参考核对答案栏'), 'cloze packet must include answer key');
      assert.ok(xml.includes('名师微笔记') || xml.includes('面授讲解专用讲义'), 'lecture handout included');
    }
    if (gf.fileType === 'slot_task') {
      assert.ok(xml.includes('参考核对答案栏'), 'morning/evening recitation cloze slot must include answer key');
    }
    if (gf.fileType === 'proposal') {
      assert.ok(xml.includes('三步双清') && xml.includes('三方确认栏'));
    }
    if (gf.fileType === 'mock_report') {
      assert.ok(xml.includes('高考预期分数报告') || xml.includes('高考分数预测'));
    }
  }

  // 5. 验证删除接口同时清理 R2 对象与 D1 行
  const delTarget = generatedFiles[1];
  const deleteObject = bucket.delete;
  bucket.delete = async () => { throw new Error('R2 unavailable'); };
  const unavailable = await worker.fetch(new Request('https://mrxu.uk' + delTarget.downloadUrl, {
    method: 'DELETE', headers: authHdr
  }), env);
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json()).error, 'archive_delete_failed');
  assert.ok(bucket._store.has(delTarget.r2Key));
  // A storage adapter may resolve delete without removing the object.
  bucket.head = async key => bucket._store.has(key) ? { key } : null;
  bucket.delete = async () => {};
  const delayed = await worker.fetch(new Request('https://mrxu.uk' + delTarget.downloadUrl, {
    method: 'DELETE', headers: authHdr
  }), env);
  assert.equal(delayed.status, 503);
  assert.equal((await delayed.json()).error, 'archive_delete_pending');
  bucket.delete = deleteObject;
  const retained = await worker.fetch(new Request('https://mrxu.uk' + delTarget.downloadUrl, { headers: authHdr }), env);
  assert.equal(retained.status, 200, 'R2 failure must preserve the D1 index for retry');
  const delRes = await worker.fetch(new Request(`https://mrxu.uk/api/v1/downloads/file/${delTarget.fileId}?userId=${encodeURIComponent(userA)}`, {
    method: 'DELETE',
    headers: authHdr
  }), env);
  assert.equal(delRes.status, 200);
  assert.equal(bucket._store.has(delTarget.r2Key), false, 'R2 object must be deleted');
  const afterDelGet = await worker.fetch(new Request(`https://mrxu.uk${delTarget.downloadUrl}`, { headers: authHdr }), env);
  assert.equal(afterDelGet.status, 404);
});

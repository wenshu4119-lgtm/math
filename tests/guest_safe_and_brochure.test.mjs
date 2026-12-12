import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';

import worker from '../paper-worker.mjs';
import { hasBrokenLatexOrOddDollar } from '../art-recitation-pack.mjs';

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => sqliteDb.prepare(sql).get(...bound) ?? null,
        all: async () => ({ results: sqliteDb.prepare(sql).all(...bound) }),
        run: async () => {
          const statement = sqliteDb.prepare(sql);
          if (statement.columns().length) return { results: statement.all(...bound) };
          const info = statement.run(...bound);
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

function makeEnv(sqliteDb) {
  let aiCallCount = 0;
  return {
    _getAiCallCount: () => aiCallCount,
    DB: createSqliteD1Adapter(sqliteDb),
    DOWNLOADS_BUCKET: { put: async () => {}, get: async () => null, delete: async () => {} },
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'true',
    AI: { run: async () => { aiCallCount++; return { response: '{}' }; } },
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

test('访客可以浏览全部艺考题干，解析只放行同科首题，AI 与导出仍需权限', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  sqliteDb.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const env = makeEnv(sqliteDb);
  env.TRIAL_QUOTA_SECRET = crypto.randomUUID() + crypto.randomUUID();

  // 初始化表结构并写入 16 道高二高三数学母题
  const boot = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=g_test_lock'), env);
  assert.equal(boot.status, 200);

  const stmts = [];
  for (let i = 1; i <= 16; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO question_bank (
          q_id, stage, subject_key, manual_node_id, difficulty, question_type,
          stem_text, options_json, answer_text, analysis_text, math_study_json,
          text_hash, semantic_sig, review_status
        ) VALUES (?, 'senior', 'math', 'senior_math_c1_i1', '中等', '解答', ?, '[]', 'A', '解析正文', ?, ?, ?, 'approved')`
      ).bind(
        `qb_lock_${i}`,
        `真实数学母题 #${i}：已知函数 $f(x)=x^2+${i}$。`,
        JSON.stringify({ dim3_motherModel: { modelName: `模型${i}` } }),
        `h_lock_${i}`,
        `s_lock_${i}`
      )
    );
  }
  await env.DB.batch(stmts);

  // 1. 访客请求任何 AI 端点必须全部 401/403 拦截且零 AI 调用
  for (const [ep, payload] of [
    ['/api/paper/analyze', { consent: true, image: 'data:image/png;base64,AA==' }],
    ['/api/v1/papers/analyze', { consent: true, image: 'data:image/png;base64,AA==' }],
    ['/api/v1/english/enrich-question', { qId: 'x' }],
    ['/api/v1/history/enrich-question', { qId: 'x' }],
    ['/api/v1/math/generate-9dim', { qId: 'x' }]
  ]) {
    const r = await worker.fetch(new Request(`https://mrxu.uk${ep}`, {
      method: 'POST',
      headers: { Origin: 'https://mrxu.uk', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }), env);
    assert.ok(r.status === 401 || r.status === 403, `${ep} should reject guest, got ${r.status}`);
  }
  assert.equal(env._getAiCallCount(), 0, 'Zero AI calls must occur in guest mode');

  // 2. 访客调用导出及下载端点返回 403，并提供线下联系方式。
  for (const [method, ep, body] of [
    ['POST', '/api/v1/downloads/generate', { userId: 'g_test_lock', docType: 'proposal', profileId: 'p1' }],
    ['GET', '/api/v1/downloads/list?userId=g_test_lock', null],
    ['GET', '/api/v1/downloads/file/dl_abc?userId=g_test_lock', null]
  ]) {
    const r = await worker.fetch(new Request(`https://mrxu.uk${ep}`, {
      method,
      headers: { Origin: 'https://mrxu.uk', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    }), env);
    assert.equal(r.status, 403, `${ep} should be blocked for guest`);
    const j = await r.json();
    assert.equal(j.error, 'guest_export_blocked');
    assert.ok(j.message.includes('授课老师') && j.message.includes('18986280310') && j.message.includes('百步亭现代城一区商铺'));
  }

  // 3. 访客可以浏览全部题干。每道题的答案、解析和解题过程图都需有权限才返回。
  const guestMb = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/mother-bank?subjectKey=math&page=1&pageSize=16'), env);
  assert.equal(guestMb.status, 200);
  const gJson = await guestMb.json();
  assert.equal(gJson.isGuest, true);
  assert.equal(gJson.total, 16);
  assert.equal(gJson.items.length, 16);
  const expectedIds = Array.from({ length: 16 }, (_, idx) => `qb_lock_${idx + 1}`);
  assert.deepEqual(gJson.items.map(item => item.qId).sort(), expectedIds.sort());
  for (const item of gJson.items) {
    assert.match(item.stem, /已知函数/);
    assert.equal(item.previewOnly, true);
    assert.equal(item.answer, '');
    assert.equal(item.analysis, '');
    assert.equal(item.mathStudy, null);
    assert.equal(item.diagramSvg, '');
  }
  const study = (qId, cookie = '') => worker.fetch(new Request(
    'https://art.mrxu.uk/api/v1/art-sprint/question-study?qId=' + qId, { headers: { Cookie: cookie } }), env);
  const first = await study('qb_lock_1');
  assert.equal(first.status, 200, await first.clone().text());
  assert.equal(first.headers.get('X-Mrxu-Trial'), '1');
  assert.equal((await first.json()).question.analysis, '解析正文');
  const cookie = first.headers.getSetCookie()[0].split(';')[0];
  assert.equal((await study('qb_lock_1', cookie)).status, 200);
  const exhausted = await study('qb_lock_2', cookie);
  assert.equal(exhausted.status, 403);
  assert.deepEqual(await exhausted.json(), { code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'question_analysis' });

  // 4. 正式学员携带授权码访问，16 题全部解锁
  const stuMb = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/mother-bank?subjectKey=math&page=1&pageSize=16', {
    headers: { 'X-Paper-Access-Code': 'stu-pass' }
  }), env);
  assert.equal(stuMb.status, 200);
  const sJson = await stuMb.json();
  assert.equal(sJson.isGuest, false);
  assert.equal(sJson.items.length, 16);
  assert.ok(sJson.items.every(x => x.locked === false && x.answer === 'A' && x.mathStudy?.dim3_motherModel?.modelName),
    'the authorized student receives all answers and math study data');
});

test('24面出版级A4白皮书 + 真实D1六科母题 + 双矢量QR + 首页入口与前端防导出锁完整验收', () => {
  const cwd = process.cwd();
  const indexHtml = fs.readFileSync(path.join(cwd, 'index.html'), 'utf8');
  const publicHtml = fs.readFileSync(path.join(cwd, 'public/site-home.html'), 'utf8');
  assert.ok(publicHtml.includes('href="/brochure"'), 'homepage must link to /brochure');
  assert.match(publicHtml, /课程手册/, 'homepage must show brochure entry text');
  assert.ok(indexHtml.includes('id="guestLockModalBackdrop"'), 'guest lock modal must exist');
  assert.match(indexHtml, /<script\s+src="\/frontend\/main\.js\?v=[\w.-]+"/, 'workspace must load a versioned entry');
  assert.match(indexHtml, /<script\s+src="\/downloads-center\.js\?v=[\w.-]+"/, 'workspace must load a versioned downloads entry');

  const dlJs = fs.readFileSync(path.join(cwd, 'downloads-center.js'), 'utf8');
  assert.ok(dlJs.includes('guardGuestExport') && dlJs.includes('18986280310'));

  const artUiJs = fs.readFileSync(path.join(cwd, 'tests/prototype-archive/art-sprint-ui.js'), 'utf8');
  assert.ok(artUiJs.includes('blockIfGuestExport') && artUiJs.includes('data-art-deep-library'));

  // 校验 D1 提取的 14 面样本数据与公式健康度 + 浅天蓝主题 + 真实微信二维码 + 520分目标与新24面顺序
  const wechatQrPath = path.join(cwd, 'brochure/wechat-qr.png');
  assert.ok(fs.existsSync(wechatQrPath) && fs.statSync(wechatQrPath).size > 2000, 'real uploaded wechat-qr.png must exist');

  const dataJs = fs.readFileSync(path.join(cwd, 'brochure/brochure-data.js'), 'utf8');
  const qrJs = fs.readFileSync(path.join(cwd, 'brochure/qr-svg.js'), 'utf8');
  const brochureJs = fs.readFileSync(path.join(cwd, 'brochure/brochure.js'), 'utf8');
  const brochureCss = fs.readFileSync(path.join(cwd, 'brochure/brochure.css'), 'utf8');
  const brochureHtml = fs.readFileSync(path.join(cwd, 'brochure/index.html'), 'utf8');

  assert.ok(brochureHtml.includes('katex') && brochureHtml.includes('window.print()'));
  assert.match(brochureHtml, /href="\/brochure\/brochure\.css\?v=sha256-[0-9a-f]{20}"/);
  assert.ok(brochureHtml.includes('id="brochureDownloadPdfBtn"') && brochureHtml.includes('id="brochureAdminExportGroup"') && brochureHtml.includes('id="brochureGuestBadge"'));
  assert.ok(brochureJs.includes('九维学母题_艺考生520分靶向过关白皮书_24面A4.pdf') && brochureJs.includes('正在生成第') && brochureJs.includes('html2canvas') && brochureJs.includes('jspdf'));
  assert.ok(brochureCss.includes('size: A4') && brochureCss.includes('210mm') && brochureCss.includes('297mm'));
  assert.ok(brochureCss.includes('page-break-after: always') && brochureCss.includes('@media print'));
  assert.ok(brochureCss.includes('#F2F8FF') && brochureCss.includes('#E4F1FE') && brochureCss.includes('#1677FF'), 'must use light sky-blue palette');
  assert.equal(brochureCss.includes('#0B1D38'), false, 'must NOT retain dark navy #0B1D38 background');
  const pageBodyCss = brochureCss.match(/\.page-body\s*\{[^}]*\}/)?.[0] || '';
  const bCardCss = brochureCss.match(/\.b-card\s*\{[^}]*\}/)?.[0] || '';
  assert.equal(pageBodyCss.includes('space-between'), false, '.page-body must use flex-start flow, not space-between');
  assert.equal(bCardCss.includes('space-between'), false, '.b-card must use flex-start flow, not space-between');

  const makeClassList = (init = []) => {
    const s = new Set(init);
    return {
      add: c => s.add(c),
      remove: c => s.delete(c),
      toggle: (c, f) => { if (f === undefined) { if (s.has(c)) s.delete(c); else s.add(c); } else if (f) s.add(c); else s.delete(c); },
      contains: c => s.has(c)
    };
  };
  const bookEl = { innerHTML: '' };
  const adminGrpEl = { classList: makeClassList(['hidden']) };
  const guestBadgeEl = { classList: makeClassList([]) };
  const dlBtnEl = { addEventListener: () => {} };
  const sessStore = new Map();
  const sandbox = {
    window: {},
    URLSearchParams,
    location: { search: '' },
    sessionStorage: { getItem: k => sessStore.get(k) || '', setItem: (k, v) => sessStore.set(k, v) },
    localStorage: { getItem: () => '', setItem: () => {} },
    document: {
      readyState: 'complete',
      getElementById: (id) => ({ brochureBook: bookEl, brochureAdminExportGroup: adminGrpEl, brochureGuestBadge: guestBadgeEl, brochureDownloadPdfBtn: dlBtnEl }[id] || null),
      addEventListener: () => {}
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(qrJs, sandbox);
  vm.runInNewContext(dataJs, sandbox);
  vm.runInNewContext(brochureJs, sandbox);

  // 访客 vs 管理员导出按钮权限隔离校验
  assert.equal(sandbox.isBrochureAdmin(), false, 'guest must not pass admin check');
  assert.equal(adminGrpEl.classList.contains('hidden'), true, 'admin download group must stay hidden for guest');
  assert.equal(guestBadgeEl.classList.contains('hidden'), false, 'guest notice pill must be shown for guest');

  sandbox.location.search = '?admin=1';
  assert.equal(sandbox.isBrochureAdmin(), true, '?admin=1 must unlock admin brochure export');
  sandbox.syncBrochureAdminToolbar();
  assert.equal(adminGrpEl.classList.contains('hidden'), false, 'admin download group visible with ?admin=1');
  assert.equal(guestBadgeEl.classList.contains('hidden'), true, 'guest notice hidden with ?admin=1');

  sandbox.location.search = '';
  sessStore.set('mxu_session_role', 'admin');
  assert.equal(sandbox.isBrochureAdmin(), true, 'logged-in admin session must unlock brochure export');
  sandbox.syncBrochureAdminToolbar();
  assert.equal(adminGrpEl.classList.contains('hidden'), false, 'admin download group visible when logged in as admin');

  const samples = sandbox.BROCHURE_SAMPLES;
  assert.equal(samples.length, 14, 'must contain 14 curated real D1 pages (P3-P16)');
  const mathCount = samples.filter(s => s.subjectKey === 'math' && s.item?.mathStudy).length;
  const enCount = samples.filter(s => s.subjectKey === 'en' && s.item?.enStudy).length;
  const histCount = samples.filter(s => s.subjectKey === 'hist' && s.item?.histStudy).length;
  const geoCount = samples.filter(s => s.subjectKey === 'geo' && s.item?.analysis).length;
  const polCount = samples.filter(s => s.subjectKey === 'politics' && s.item?.politicsStudy).length;
  const cnCount = samples.filter(s => s.subjectKey === 'cn' && s.item?.stem).length;
  assert.deepEqual([mathCount, enCount, histCount, geoCount, polCount, cnCount], [4, 3, 2, 2, 2, 1]);

  assert.ok(sandbox.BROCHURE_QR.siteSvg.includes('<svg'));

  const htmlOut = bookEl.innerHTML.trim();
  const pageBlocks = htmlOut.split(/(?=<section id="page-)/).filter(s => s.trim().length > 0);
  assert.equal(pageBlocks.length, 24, `expected strictly 24 A4 pages, got ${pageBlocks.length}`);
  const pageMatches = [...htmlOut.matchAll(/<section\b[^>]*class="a4-page[^"]*"[^>]*data-page="(\d+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(pageMatches, Array.from({ length: 24 }, (_, i) => i + 1));

  // 逐面校验新编排顺序与核心要素（含极简呼吸感封面 P1 与封底 P24）
  assert.ok(pageBlocks[0].includes('艺考生文化课冲刺 520 分靶向过关白皮书') && pageBlocks[0].includes('九维学母题') && pageBlocks[0].includes('九维深拆解') && pageBlocks[0].includes('考点靶向消灯') && pageBlocks[0].includes('家长实时看') && pageBlocks[0].includes('学习规划管理中心 荣誉出品'), 'P.01 cover must match minimalist 4-module spec');
  assert.ok(!pageBlocks[0].includes('dim-nine-grid') && !pageBlocks[0].includes('wechat-qr.png') && !pageBlocks[0].includes('<svg'), 'P.01 cover must remove dense 9-dim grid and QR codes');
  assert.ok(pageBlocks[1].includes('520') && pageBlocks[1].includes('105 分') && pageBlocks[1].includes('85 分') && pageBlocks[1].includes('家长手机端'), 'P.02 must show 520 breakdown & parent sync');
  assert.ok(pageBlocks[16].includes('全周期学习资产账本') && pageBlocks[16].includes('520'), 'P.17 must be parent asset ledger');
  assert.ok(pageBlocks[17].includes('双轨背诵与挖空默写核验系统') && pageBlocks[17].includes('3,072'), 'P.18 must be dual-track recitation');
  assert.ok(pageBlocks[18].includes('学生空白讲义') && pageBlocks[18].includes('老师全维解析卷'), 'P.19 must compare student and teacher handouts');
  assert.ok(pageBlocks[19].includes('先清前债、再推新课') && pageBlocks[19].includes('特别死磕队列'), 'P.20 must be daily clear command deck');
  assert.ok(pageBlocks[20].includes('一测亮红灯') && pageBlocks[20].includes('08:30'), 'P.21 must be 6-step loop & 10.5h schedule');
  assert.ok(pageBlocks[21].includes('520 分逆向拆解') && pageBlocks[21].includes('全周期动态日历'), 'P.22 must be 520 reverse scheduling engine');
  assert.ok(pageBlocks[22].includes('美术联考现场专属礼遇') && pageBlocks[22].includes('398'), 'P.23 must be 520 tiers & gift card');
  assert.ok(pageBlocks[23].includes('/brochure/wechat-qr.png') && pageBlocks[23].includes('https://mrxu.uk') && pageBlocks[23].includes('18986280310'), 'P.24 back cover must merge contact + site QR + real wechat-qr.png');
  assert.ok(pageBlocks[23].includes('艺考生文化课作战指挥舱') && pageBlocks[23].includes('考点靶向消灯') && pageBlocks[23].includes('锁定盲区') && pageBlocks[23].includes('靶向攻坚') && pageBlocks[23].includes('过关涨分'), 'P.24 must feature minimalist command deck & 3-lamp badges');
  assert.equal(pageBlocks[23].includes('back-feat-grid'), false, 'P.24 back cover must keep clean 3-block design without dense prose grid');

  assert.equal(htmlOut.includes('325 分'), false, 'must replace old 325-point target examples with 520-point system');
  assert.equal(htmlOut.includes('450 分'), false, 'must replace old 450-point target examples with 520-point system');
  assert.ok(!hasBrokenLatexOrOddDollar(htmlOut), 'rendered 24-page brochure must have balanced $ delimiters and zero broken LaTeX');
  assert.ok(htmlOut.includes('学习规划管理中心') && htmlOut.includes('百步亭现代城一区商铺') && htmlOut.includes('18986280310'));
  assert.ok(htmlOut.includes('九维学母题') && htmlOut.includes('靶向冲刺 520 分'));
});

test('按学科动态切换题型筛选（英语6类 / 史地政选择与非选择题 / 数学通用）前后端全链路验收', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  const env = makeEnv(sqliteDb);
  const boot = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=g_qtype_test'), env);
  assert.equal(boot.status, 200);

  const seedRows = [
    // 英语：兼顾新标准 question_type 与旧标法+en_study_json 兼容
    ['q_en_read_a', 'senior', 'en', 'senior_en_c36_i1', '阅读理解', '阅读理解 A 篇真题', JSON.stringify({ meta: { year: '2025', paperType: '新课标Ⅰ卷', category: '阅读理解A篇·应用文' } })],
    ['q_en_read_b', 'senior', 'en', 'senior_en_c36_i2', '选择', '阅读理解 B 篇真题（旧标法兼容）', JSON.stringify({ meta: { year: '2024', paperType: '新课标Ⅰ卷', category: '阅读理解B篇·记叙文' } })],
    ['q_en_7of5', 'senior', 'en', 'senior_en_c36_i5', '七选五', '七选五真题', JSON.stringify({ meta: { year: '2025', paperType: '新课标Ⅰ卷', category: '七选五' } })],
    ['q_en_cloze', 'senior', 'en', 'senior_en_c36_i6', '完形填空', '完形填空真题', JSON.stringify({ meta: { year: '2025', paperType: '新课标Ⅰ卷', category: '完形填空' } })],
    ['q_en_gram', 'senior', 'en', 'senior_en_c36_i7', '填空', '语法填空真题（旧标法兼容）', JSON.stringify({ meta: { year: '2025', paperType: '新课标Ⅰ卷', category: '语法填空' } })],
    ['q_en_app', 'senior', 'en', 'senior_en_c34_i2', '应用文写作', '假定你是李华，写一封邮件', JSON.stringify({ meta: { year: '2025', paperType: '新课标Ⅰ卷', category: '应用文写作' } })],
    ['q_en_cont', 'senior', 'en', 'senior_en_c34_i6', '写作', '读后续写真题（旧标法兼容）', JSON.stringify({ meta: { year: '2025', paperType: '新课标Ⅰ卷', category: '读后续写' } })],
    // 史地政：选择题 + 解答/非选择题（含字面含“选”的“非选择题”，防 LIKE '%选%' 串台）
    ['q_hist_c1', 'senior', 'hist', 'senior_hist_c1_i1', '选择', '历史选择题示例', ''],
    ['q_hist_e1', 'senior', 'hist', 'senior_hist_c1_i1', '解答', '历史材料分析大题', ''],
    ['q_hist_e2', 'senior', 'hist', 'senior_hist_c1_i1', '非选择题', '历史显式非选择题', ''],
    ['q_pol_c1', 'senior', 'politics', 'senior_politics_c1_i1', '选择', '政治选择题示例', ''],
    ['q_pol_e1', 'senior', 'politics', 'senior_politics_c1_i1', '解答', '政治材料分析题', ''],
    ['q_geo_c1', 'senior', 'geo', 'senior_geo_c1_i1', '选择', '地理选择题示例', ''],
    ['q_geo_e1', 'senior', 'geo', 'senior_geo_c1_i1', '解答', '地理综合大题', ''],
    // 数学：选择 / 填空 / 解答
    ['q_math_c1', 'senior', 'math', 'senior_math_c1_i1', '选择', '数学选择', ''],
    ['q_math_b1', 'senior', 'math', 'senior_math_c1_i1', '填空', '数学填空', ''],
    ['q_math_e1', 'senior', 'math', 'senior_math_c1_i1', '解答', '数学解答', '']
  ];

  await env.DB.batch(seedRows.map(([qId, stage, sk, nid, qt, stem, enJson], idx) =>
    env.DB.prepare(
      `INSERT INTO question_bank (
        q_id, stage, subject_key, manual_node_id, difficulty, question_type,
        stem_text, options_json, answer_text, analysis_text, en_study_json,
        text_hash, semantic_sig, review_status
      ) VALUES (?, ?, ?, ?, '中等', ?, ?, '[]', 'A', '解析', ?, ?, ?, 'approved')`
    ).bind(qId, stage, sk, nid, qt, stem, enJson, `h_qt_${idx}`, `s_qt_${idx}`)
  ));

  const callMb = async (params) => {
    const r = await worker.fetch(new Request(`https://mrxu.uk/api/v1/art-sprint/mother-bank?${new URLSearchParams(params)}`, {
      headers: { 'X-Paper-Access-Code': 'stu-pass' }
    }), env);
    assert.equal(r.status, 200);
    return r.json();
  };

  // 1. 英语 6 类精准筛选
  const enExpect = [
    ['阅读理解', 2],
    ['七选五', 1],
    ['完形填空', 1],
    ['语法填空', 1],
    ['应用文写作', 1],
    ['读后续写', 1]
  ];
  for (const [qt, cnt] of enExpect) {
    const data = await callMb({ subjectKey: 'en', qtype: qt, page: '1', pageSize: '20' });
    assert.equal(data.total, cnt, `mother-bank English qtype=${qt} expected ${cnt}, got ${data.total}`);
    assert.ok(data.items.every(it => String(it.questionType).startsWith(qt)), `returned English items must start with ${qt}`);
  }

  // 2. 史地政 选择 vs 非选择题（严防“非选择题”混入“选择题”）
  const histChoice = await callMb({ subjectKey: 'hist', qtype: '选择', pageSize: '20' });
  assert.deepEqual(histChoice.items.map(x => x.qId), ['q_hist_c1']);
  const histNonChoice = await callMb({ subjectKey: 'hist', qtype: '非选择题', pageSize: '20' });
  assert.equal(histNonChoice.total, 2);
  assert.ok(histNonChoice.items.some(x => x.qId === 'q_hist_e1') && histNonChoice.items.some(x => x.qId === 'q_hist_e2'));

  const polNonChoice = await callMb({ subjectKey: 'politics', qtype: '非选择题', pageSize: '20' });
  assert.deepEqual(polNonChoice.items.map(x => x.qId), ['q_pol_e1']);
  const geoNonChoice = await callMb({ subjectKey: 'geo', qtype: '非选择题', pageSize: '20' });
  assert.deepEqual(geoNonChoice.items.map(x => x.qId), ['q_geo_e1']);

  // 3. 节点题库抽屉 /api/v1/manual/node-questions 验证
  const enNodeRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/manual/node-questions?nodeId=all_senior_en&qtype=' + encodeURIComponent('完形填空'), {
    headers: { 'X-Paper-Access-Code': 'stu-pass' }
  }), env);
  const enNodeJson = await enNodeRes.json();
  assert.equal(enNodeJson.total, 1);
  assert.equal(enNodeJson.items[0].qId, 'q_en_cloze');

  const histNodeRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/manual/node-questions?nodeId=senior_hist_c1_i1&qtype=' + encodeURIComponent('选择'), {
    headers: { 'X-Paper-Access-Code': 'stu-pass' }
  }), env);
  const histNodeJson = await histNodeRes.json();
  assert.deepEqual(histNodeJson.items.map(x => x.qId), ['q_hist_c1']);

  // 4. 前端 art-sprint-ui.js & app.js 动态下拉逻辑检查（VM + 源码校验）
  const cwd = process.cwd();
  const artUiJs = fs.readFileSync(path.join(cwd, 'tests/prototype-archive/art-sprint-ui.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(cwd, 'tests/prototype-archive/app.js'), 'utf8');
  assert.ok(artUiJs.includes('getMotherTypeOptionsForSubject') && artUiJs.includes('renderMotherTypeOptions'));
  assert.ok(appJs.includes('getNodeBankTypeOptions') && appJs.includes('renderNodeBankTypeOptions'));

  // 在 VM 中执行前端动态下拉函数，验证切换学科自动重写选项并重置为 all
  const makeSelectMock = () => ({ innerHTML: '', value: '选择' });
  const domMap = {
    artMotherTypeSelect: makeSelectMock(),
    artMotherDiffSelect: makeSelectMock(),
    artMotherSearchInput: { value: '' },
    artMotherOverviewView: { classList: { add: () => {}, remove: () => {} } },
    artMotherSubjectBankView: { classList: { add: () => {}, remove: () => {} } },
    artMotherQuickSubjTabs: { innerHTML: '' },
    artMotherToggleAllAnsBtn: { textContent: '' },
    artMotherQuestionsList: { innerHTML: '' },
    artMotherBankStatusBar: { textContent: '', innerHTML: '' },
    artMotherPaginationBar: { innerHTML: '' },
    artMotherChapterSelect: { innerHTML: '' }
  };
  const uiSandbox = {
    window: { location: { hash: '' }, scrollTo: () => {} },
    document: {
      readyState: 'loading',
      getElementById: id => domMap[id] || null,
      addEventListener: () => {}
    },
    localStorage: { getItem: () => '', setItem: () => {} },
    sessionStorage: { getItem: () => '', setItem: () => {} },
    fetch: async () => new Response(JSON.stringify({ ok: true, items: [], chapters: [], total: 0, totalPages: 1 }), { status: 200 }),
    URLSearchParams,
    Intl
  };
  uiSandbox.window = uiSandbox;
  vm.runInNewContext(artUiJs, uiSandbox);
  // 通过 DOMContentLoaded hook 避免真实点击链依赖，直接提取并验证 helper 规则与 openMotherSubjectBank 流程
  const helperCode = artUiJs.slice(
    artUiJs.indexOf('function getMotherTypeOptionsForSubject'),
    artUiJs.indexOf('async function openMotherSubjectBank')
  );
  const hSandbox = {
    $: id => domMap[id] || null,
    escHtml: s => String(s ?? '')
  };
  vm.runInNewContext(helperCode, hSandbox);
  hSandbox.renderMotherTypeOptions('en', '选择');
  assert.equal(domMap.artMotherTypeSelect.value, 'all', 'switching to English with stale 选择 must reset to all');
  assert.deepEqual(
    [...domMap.artMotherTypeSelect.innerHTML.matchAll(/value="([^"]+)"/g)].map(m => m[1]),
    ['all', '阅读理解', '七选五', '完形填空', '语法填空', '应用文写作', '读后续写']
  );

  hSandbox.renderMotherTypeOptions('hist', '语法填空');
  assert.equal(domMap.artMotherTypeSelect.value, 'all', 'switching to hist with stale 语法填空 must reset to all');
  assert.deepEqual(
    [...domMap.artMotherTypeSelect.innerHTML.matchAll(/value="([^"]+)"/g)].map(m => m[1]),
    ['all', '选择', '非选择题']
  );

  hSandbox.renderMotherTypeOptions('math', '非选择题');
  assert.equal(domMap.artMotherTypeSelect.value, 'all', 'switching to math with stale 非选择题 must reset to all');
  assert.deepEqual(
    [...domMap.artMotherTypeSelect.innerHTML.matchAll(/value="([^"]+)"/g)].map(m => m[1]),
    ['all', '选择', '填空', '大题']
  );
});

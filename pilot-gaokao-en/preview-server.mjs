import http from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PILOT_GAOKAO_EN_SET, auditPilotQuality } from './index.mjs';
import { buildLesson1HandoutDocx, buildLesson1PreviewModel } from './lesson1-docx.mjs';

const WORKSPACE = fileURLToPath(new URL('..', import.meta.url));
const OUTPUT_DIR = join(WORKSPACE, 'pilot-output');

export function generatePilotDocxArtifact() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const docx = buildLesson1HandoutDocx(PILOT_GAOKAO_EN_SET);
  const outPath = join(OUTPUT_DIR, docx.fileName);
  writeFileSync(outPath, docx.bytes);
  return { ...docx, outPath };
}

function buildHtmlApp() {
  const audit = auditPilotQuality(PILOT_GAOKAO_EN_SET);
  const lesson1 = buildLesson1PreviewModel(PILOT_GAOKAO_EN_SET);
  const payload = {
    audit,
    pilot: PILOT_GAOKAO_EN_SET,
    lesson1
  };

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>湖北新高考英语 · 单套深度样板与过关/讲义预览（未写库）</title>
  <style>
    :root {
      --bg: #f1f5f9;
      --card: #ffffff;
      --ink: #0f172a;
      --muted: #475569;
      --line: #dbe4f0;
      --blue: #1d4ed8;
      --blue-soft: #eff6ff;
      --teal: #0f766e;
      --teal-soft: #ecfdf5;
      --amber: #b45309;
      --amber-soft: #fffbeb;
      --rose: #be123c;
      --rose-soft: #fff1f2;
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif; background: var(--bg); color: var(--ink); line-height: 1.65; }
    .topbar { background: linear-gradient(135deg, #0f2957 0%, #1d4ed8 100%); color: #fff; padding: 14px 20px; position: sticky; top: 0; z-index: 30; box-shadow: 0 3px 12px rgba(15,23,42,0.16); }
    .topbar-inner { max-width: 1240px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
    .topbar h1 { margin: 0; font-size: 18px; }
    .topbar-sub { font-size: 12.5px; color: rgba(255,255,255,0.88); }
    .audit-bar { max-width: 1240px; margin: 12px auto 0; padding: 10px 14px; background: #ffffff; border: 1px solid #bfdbfe; border-left: 5px solid var(--blue); border-radius: 10px; display: flex; flex-wrap: wrap; gap: 10px 18px; font-size: 13px; align-items: center; }
    .audit-chip { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; color: #1e3a8a; }
    .audit-chip.safe { color: #047857; background: var(--teal-soft); padding: 2px 10px; border-radius: 999px; border: 1px solid #a7f3d0; }
    .shell { max-width: 1240px; margin: 12px auto 40px; padding: 0 14px; }
    .main-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .main-tab { padding: 10px 18px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; color: #1e293b; font-size: 14px; font-weight: 750; cursor: pointer; }
    .main-tab.active { background: var(--blue); color: #fff; border-color: var(--blue); box-shadow: 0 2px 8px rgba(29,78,216,0.28); }
    .sub-tabs { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
    .sub-tab { padding: 6px 13px; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; color: #334155; font-size: 13px; font-weight: 700; cursor: pointer; }
    .sub-tab.active { background: #1e3a8a; color: #fff; border-color: #1e3a8a; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; margin-bottom: 14px; box-shadow: 0 2px 10px rgba(15,23,42,0.04); }
    .card-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; }
    .card-head h2, .card-head h3 { margin: 0; font-size: 16.5px; color: #123967; }
    .btn { padding: 6px 13px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 5px; }
    .btn-primary { background: var(--blue); color: #fff; border-color: var(--blue); }
    .btn-teal { background: var(--teal); color: #fff; border-color: var(--teal); }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
    .badge-blue { background: var(--blue-soft); color: #1d4ed8; border: 1px solid #bfdbfe; }
    .badge-amber { background: var(--amber-soft); color: #92400e; border: 1px solid #fde68a; }
    .badge-rose { background: var(--rose-soft); color: #9f1239; border: 1px solid #fecdd3; }
    .badge-teal { background: var(--teal-soft); color: #047857; border: 1px solid #a7f3d0; }

    /* Bilingual sentences & vocab highlight */
    .sent-list { display: flex; flex-direction: column; gap: 10px; }
    .sent-item { padding: 10px 12px; border-radius: 8px; background: #f8fafc; border-left: 3px solid #93c5fd; }
    .sent-en { font-size: 15px; line-height: 1.75; color: #0f172a; }
    .sent-zh { margin-top: 5px; font-size: 13.5px; color: #334155; background: #fff; padding: 5px 8px; border-radius: 6px; border: 1px dashed #cbd5e1; }
    .vocab-mark { background: #fef08a; color: #854d0e; font-weight: 700; padding: 0 4px; border-radius: 4px; border: 1px solid #fde047; cursor: pointer; }
    .vocab-mark:hover { background: #fde047; }

    /* 6-dim vocab grid */
    .vocab-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 12px; }
    .vocab-card { border: 1px solid #dbe4f0; border-radius: 10px; padding: 12px; background: #fcfdff; transition: box-shadow .2s, border-color .2s; }
    .vocab-card.pulse { border-color: var(--rose); box-shadow: 0 0 0 3px rgba(225,29,72,0.2); }
    .vocab-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 6px; }
    .vocab-word { font-size: 17px; font-weight: 800; color: #1e3a8a; }
    .vocab-phonetic { font-size: 12.5px; color: #64748b; }
    .vocab-dims { display: flex; flex-direction: column; gap: 5px; font-size: 12.8px; color: #1e293b; }
    .vocab-dims div strong { color: #0f3d7a; }
    .vocab-mnemonic { background: var(--amber-soft); border-left: 3px solid #f59e0b; padding: 4px 8px; border-radius: 4px; color: #78350f; }

    /* Syntax visual dissection */
    .syntax-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; background: #fff; }
    .syntax-legend { display: flex; gap: 12px; font-size: 12px; margin-bottom: 8px; }
    .seg-trunk { background: #dbeafe; color: #1e3a8a; font-weight: 750; padding: 2px 6px; border-radius: 5px; border-bottom: 2px solid #2563eb; display: inline; }
    .seg-modifier { background: #fef3c7; color: #78350f; padding: 2px 6px; border-radius: 5px; border-bottom: 1px dashed #d97706; display: inline; }
    .syntax-visual { font-size: 14.5px; line-height: 2.0; margin-bottom: 8px; }
    .syntax-meta { font-size: 13px; background: #f8fafc; padding: 8px 10px; border-radius: 6px; display: flex; flex-direction: column; gap: 4px; }

    /* Questions breakdown */
    .q-item { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; background: #fff; }
    .q-stem { font-weight: 700; font-size: 14.5px; margin-bottom: 6px; }
    .q-opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 5px 12px; font-size: 13.5px; margin-bottom: 8px; color: #1e293b; }
    .q-breakdown { background: #f8fafc; padding: 9px 11px; border-radius: 8px; font-size: 13px; border-left: 3px solid var(--teal); display: flex; flex-direction: column; gap: 4px; }
    .q-distractors { margin: 4px 0 0; padding-left: 16px; color: #7f1d1d; font-size: 12.5px; }

    /* Tab 2 Daily Pass Pack */
    .gate-progress { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-bottom: 14px; }
    .gate-box { background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 12px; }
    .gate-box strong { display: block; font-size: 13px; color: #475569; }
    .gate-box span { font-size: 20px; font-weight: 800; color: var(--blue); }
    .drill-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 10px; }
    .drill-card { border: 1px solid #dbe4f0; border-radius: 8px; padding: 10px 12px; background: #fbfdff; }
    .choice-btn { display: block; width: 100%; text-align: left; padding: 6px 9px; margin-top: 5px; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; font-size: 12.5px; cursor: pointer; }
    .choice-btn.right { background: #dcfce7; border-color: #16a34a; color: #14532d; font-weight: 700; }
    .choice-btn.wrong { background: #fee2e2; border-color: #dc2626; color: #7f1d1d; }
    .trans-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; margin-bottom: 10px; background: #fff; }
    .trans-input { width: 100%; padding: 8px 10px; border: 1px solid #94a3b8; border-radius: 8px; font-size: 13.5px; margin: 6px 0; font-family: inherit; }
    .hw-wrap { margin-top: 8px; border: 1px dashed #64748b; border-radius: 8px; padding: 8px; background: #f8fafc; }
    .hw-canvas { width: 100%; height: 150px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; display: block; touch-action: none; cursor: crosshair; }

    /* Tab 3 A4 Lesson 1 Preview */
    .a4-sheet { max-width: 860px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 28px 34px; box-shadow: 0 8px 24px rgba(15,23,42,0.08); }
    .a4-banner { border-bottom: 3px solid #1b365d; padding-bottom: 12px; margin-bottom: 16px; text-align: center; }
    .a4-banner h2 { margin: 6px 0; color: #1b365d; font-size: 22px; }
    table.a4-tbl { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 12.8px; }
    table.a4-tbl th { background: #1b365d; color: #fff; padding: 7px 8px; text-align: left; border: 1px solid #1b365d; }
    table.a4-tbl td { padding: 6px 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    .svg-box { text-align: center; padding: 10px; border: 1px solid #dbe4f0; border-radius: 8px; background: #fff; margin: 10px 0; overflow-x: auto; }
    .svg-box svg { max-width: 100%; height: auto; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div>
        <h1>湖北新高考英语 · 单套完整样板试卷包 + 每日四项过关 + 第 1 课 2 小时面授讲义</h1>
        <div class="topbar-sub">基于 2025 年新课标Ⅰ卷（湖北适用真题）重构 ｜ 零 AI 判分 ｜ 等待确认后启动全库批建</div>
      </div>
      <a class="btn btn-teal" href="/api/pilot/lesson1.docx" download>⬇️ 下载真实 Word 讲义 (.docx)</a>
    </div>
  </header>

  <section class="audit-bar" id="auditBar">
    <span class="audit-chip safe">✅ 暂未写入 D1 正式题库（样板验收状态）</span>
    <span class="audit-chip">📚 完整笔试语篇：${audit.writtenPassages} 大篇（阅读2篇 + 七选五 + 完形 + 语法填空 + 应用文）</span>
    <span class="audit-chip">🎯 小题 + 写作：40 题 + 1 写作 = ${audit.totalWrittenScore} 分</span>
    <span class="audit-chip">🧬 六维核心词：${audit.vocabTotal} 词（100%带人教版册别页码）</span>
    <span class="audit-chip">🔍 长难句解剖：${audit.syntaxTotal} 句</span>
    <span class="audit-chip">🛡️ 空洞套话检测：${audit.hollowHits.length} 处</span>
  </section>

  <main class="shell">
    <nav class="main-tabs" role="tablist">
      <button type="button" class="main-tab active" data-main-tab="pilot">1. 完整样板试卷包（6 大语篇深度解析）</button>
      <button type="button" class="main-tab" data-main-tab="daily">2. 今日英语四项强制过关包（交互 + 自动判分）</button>
      <button type="button" class="main-tab" data-main-tab="lesson1">3. 第 1 课 2 小时面授攻坚讲义（A4 排版预览）</button>
    </nav>

    <section id="pane-pilot"></section>
    <section id="pane-daily" class="hidden"></section>
    <section id="pane-lesson1" class="hidden"></section>
  </main>

  <script src="/handwriting-pad.js"></script>
  <script>
    const APP = ${JSON.stringify(payload)};
    const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const state = {
      mainTab: 'pilot',
      passageId: APP.pilot.passages[0].id,
      showZh: true,
      vocabScore: { right: 0, answered: new Map() },
      confScore: { right: 0, answered: new Map() },
      transResults: new Map(),
      dailySubmitted: null
    };

    function highlightEn(enText, words = []) {
      let html = esc(enText);
      const sorted = [...new Set(words || [])].filter(Boolean).sort((a, b) => b.length - a.length);
      for (const word of sorted) {
        const cleanWord = String(word).replace(/[^A-Za-z0-9 -]/g, '');
        if (!cleanWord) continue;
        const re = new RegExp('\\\\b(' + cleanWord + '[a-z]*)\\\\b', 'gi');
        html = html.replace(re, '<span class="vocab-mark" data-jump-word="' + esc(word) + '" title="点击定位六维词汇卡">$1</span>');
      }
      return html;
    }

    function renderPilotPane() {
      const root = document.getElementById('pane-pilot');
      const p = APP.pilot.passages.find(x => x.id === state.passageId) || APP.pilot.passages[0];
      const subTabs = APP.pilot.passages.map(item =>
        '<button type="button" class="sub-tab ' + (item.id === p.id ? 'active' : '') + '" data-passage-tab="' + item.id + '">' +
        esc(item.sectionLabel.split(' · ')[0]) + ' (' + item.scoreTotal + '分)</button>'
      ).join('');

      let passageHtml = '';
      if (p.sectionKey === 'applied_writing') {
        passageHtml = '<div class="sent-item"><strong>题目要求：</strong>' + esc(p.promptText) + '</div>' +
          '<div class="sent-item" style="margin-top:10px;border-left-color:#0f766e;"><span class="badge badge-teal">' + esc(p.modelEssay.tierLabel) + '</span>' +
          '<pre style="white-space:pre-wrap;font-family:inherit;margin:8px 0 0;font-size:14.5px;">' + esc(p.modelEssay.en) + '</pre>' +
          (state.showZh ? '<div class="sent-zh" style="white-space:pre-wrap;">' + esc(p.modelEssay.zh) + '</div>' : '') +
          '</div>' +
          '<h4 style="margin:14px 0 8px;">📐 湖北新高考应用文三段式得分模板</h4>' +
          p.templateFramework.map(tf => '<div class="sent-item"><strong>' + esc(tf.stage) + '</strong><div><code>' + esc(tf.formula) + '</code></div><div style="font-size:12.5px;color:#475569;">💡 ' + esc(tf.tip) + '</div></div>').join('');
      } else {
        passageHtml = (p.optionsPool ? '<div class="card" style="background:#f8fafc;padding:10px 12px;margin-bottom:10px;"><strong>七选五备选框（7 项）：</strong>' +
          p.optionsPool.map(op => '<div style="font-size:13.5px;">' + esc(op) + '</div>').join('') + '</div>' : '') +
          '<div class="sent-list">' + p.sentences.map(s =>
            '<div class="sent-item"><div class="sent-en">' + highlightEn(s.en, s.highlightWords) + '</div>' +
            (state.showZh ? '<div class="sent-zh">' + esc(s.zh) + '</div>' : '') + '</div>'
          ).join('') + '</div>';
      }

      const vocabHtml = '<div class="vocab-grid">' + p.vocabNetwork.map(v =>
        '<article class="vocab-card" data-vocab-word="' + esc(v.word) + '">' +
          '<div class="vocab-top"><div><span class="vocab-word">' + esc(v.word) + '</span> <span class="vocab-phonetic">' + esc(v.phonetic) + '</span></div>' +
          '<span class="badge badge-blue">' + esc(v.textbookRef) + '</span></div>' +
          '<div class="vocab-dims">' +
            '<div><strong>① 一词多性/熟词生义：</strong>' + esc(v.polysemyAndPos) + '</div>' +
            '<div><strong>② 词性派生家族：</strong>' + esc(v.wordFamily) + '</div>' +
            '<div class="vocab-mnemonic"><strong>③ 形似词辨析与口诀：</strong>' + esc(v.confusable.pairs) + '<br>👉 <em>' + esc(v.confusable.mnemonic) + '</em></div>' +
            '<div><strong>④ 近义替换：</strong>' + esc(v.synonyms) + '</div>' +
            '<div><strong>⑤ 反义词：</strong>' + esc(v.antonyms) + '</div>' +
            '<div><strong>⑥ 高频搭配：</strong>' + esc(v.collocations) + '</div>' +
          '</div>' +
        '</article>'
      ).join('') + '</div>';

      const syntaxHtml = '<div class="syntax-legend"><span class="seg-trunk">蓝色实底 = 句子主干（主谓宾/主系表）</span><span class="seg-modifier">琥珀底虚线 = 修饰成分（从句/非谓语/介短）</span></div>' +
        p.syntaxDissections.map((syn, idx) =>
          '<div class="syntax-card">' +
            '<div style="font-weight:750;color:#123967;margin-bottom:6px;">长难句 ' + (idx + 1) + '</div>' +
            '<div class="syntax-visual">' + syn.segments.map(seg =>
              '<span class="' + (seg.role === 'trunk' ? 'seg-trunk' : 'seg-modifier') + '" title="' + esc(seg.label) + '">' + esc(seg.text) + '</span> '
            ).join('') + '</div>' +
            '<div class="syntax-meta">' +
              '<div><strong>译文：</strong>' + esc(syn.zh) + '</div>' +
              '<div><strong>主干压缩：</strong><code>' + esc(syn.trunkSummary) + '</code></div>' +
              '<div><strong>修饰功能：</strong>' + esc(syn.modifierSummary) + '</div>' +
              '<div style="color:#be123c;font-weight:700;">' + esc(syn.gaokaoGrammarPoint) + '</div>' +
              '<details style="margin-top:4px;"><summary style="cursor:pointer;font-weight:700;color:#1d4ed8;">🎯 点击核验考点微练：' + esc(syn.miniDrill.prompt) + '</summary>' +
              '<div style="padding:6px 8px;background:#eff6ff;border-radius:6px;margin-top:4px;"><strong>答案：</strong>' + esc(syn.miniDrill.answer) + ' ｜ ' + esc(syn.miniDrill.tip) + '</div></details>' +
            '</div>' +
          '</div>'
        ).join('');

      const qHtml = p.questions.length ? p.questions.map(q => {
        const distEntries = Object.entries(q.distractorBreakdown || {});
        return '<div class="q-item">' +
          '<div class="q-stem">' + esc(q.stem) + ' ' +
            '<span class="badge badge-blue">' + esc(q.typeTag) + '</span> ' +
            '<span class="badge badge-teal">' + q.score + ' 分</span> ' +
            (q.supplementLabel ? '<span class="badge badge-amber">' + esc(q.supplementLabel) + '</span>' : '') +
          '</div>' +
          (Array.isArray(q.options) && q.options.length > 0 && p.sectionKey !== 'seven_choose_five'
            ? '<div class="q-opts">' + q.options.map(op => '<div>' + esc(op) + '</div>').join('') + '</div>' : '') +
          '<div class="q-breakdown">' +
            '<div><strong>✅ 标准答案：</strong><span style="color:#15803d;font-weight:800;">' + esc(q.answer) + '</span></div>' +
            '<div><strong>📍 原文定位：</strong>' + esc(q.evidenceQuote) + '</div>' +
            '<div><strong>🔁 同义替换/逻辑链：</strong>' + esc(q.paraphraseMap) + '</div>' +
            (distEntries.length ? '<ul class="q-distractors">' + distEntries.map(([k, v]) => '<li><strong>' + (k === 'trap' ? '高频踩坑' : (k === 'other' ? '排除分析' : '干扰项 ' + k)) + '：</strong>' + esc(v) + '</li>').join('') + '</ul>' : '') +
          '</div>' +
        '</div>';
      }).join('') : '<p style="color:#475569;font-size:13.5px;">应用文写作见上方“三段式模板”与高分范文逐句拆解。</p>';

      root.innerHTML = '<div class="sub-tabs">' + subTabs + '</div>' +
        '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(p.title) + '</h2><span class="badge badge-blue">' + esc(p.sectionLabel) + '</span> <span class="badge badge-amber">满分 ' + p.scoreTotal + ' 分</span></div>' +
          '<button type="button" class="btn btn-primary" data-toggle-zh>' + (state.showZh ? '🙈 切换纯英文语篇' : '👀 展开逐句中英对照精译') + '</button></div>' +
          passageHtml +
        '</section>' +
        '<section class="card"><div class="card-head"><h3>🧬 六维核心词汇网络（共 ' + p.vocabNetwork.length + ' 词 · 带人教版页码）</h3></div>' + vocabHtml + '</section>' +
        '<section class="card"><div class="card-head"><h3>🔍 长难句语法解剖（共 ' + p.syntaxDissections.length + ' 句 · 映射高考语法填空）</h3></div>' + syntaxHtml + '</section>' +
        (p.questions.length ? '<section class="card"><div class="card-head"><h3>🎯 题型得分拆解与干扰项诊断（共 ' + p.questions.length + ' 题）</h3></div>' + qHtml + '</section>' : '');
    }

    function updateGateProgress() {
      const box = document.getElementById('dailyGateBar');
      if (!box) return;
      const vDone = state.vocabScore.answered.size;
      const cDone = state.confScore.answered.size;
      const tDone = state.transResults.size;
      const sDone = state.dailySubmitted ? state.dailySubmitted.earned + ' / 40 分' : '待交卷';
      box.innerHTML =
        '<div class="gate-box"><strong>① 25 核心词闯关</strong><span>' + state.vocabScore.right + ' / ' + vDone + ' 对 (共25)</span></div>' +
        '<div class="gate-box"><strong>② 10 组形似/派生词</strong><span>' + state.confScore.right + ' / ' + cDone + ' 对 (共10)</span></div>' +
        '<div class="gate-box"><strong>③ 3英译汉+2汉译英</strong><span>' + tDone + ' / 5 句已判分</span></div>' +
        '<div class="gate-box"><strong>④ 40 分每日得分训练</strong><span>' + esc(sDone) + '</span></div>';
    }

    function renderDailyPane() {
      const root = document.getElementById('pane-daily');
      const dp = APP.pilot.dailyPassPack;

      const vocab25Html = '<div class="drill-grid">' + dp.vocabCore25.map(item =>
        '<div class="drill-card" data-v25-idx="' + item.index + '">' +
          '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + item.index + '. ' + esc(item.word) + '</strong><span style="font-size:11.5px;color:#64748b;">' + esc(item.textbookRef) + '</span></div>' +
          '<div style="font-size:12px;color:#475569;">' + esc(item.phonetic) + ' · ' + esc(item.collocations.split('/')[0]) + '</div>' +
          item.choices.map(ch => '<button type="button" class="choice-btn" data-v25-pick="' + item.index + '" data-choice="' + esc(ch) + '">' + esc(ch) + '</button>').join('') +
          '<div class="v25-feedback" style="font-size:12px;margin-top:5px;"></div>' +
        '</div>'
      ).join('') + '</div>';

      const conf10Html = '<div class="drill-grid">' + dp.confusableDerived10.map(item =>
        '<div class="drill-card" data-c10-idx="' + item.index + '">' +
          '<div style="font-weight:700;font-size:13px;color:#1e3a8a;">' + esc(item.prompt) + '</div>' +
          '<div style="font-size:12.5px;color:#334155;margin:4px 0;">' + esc(item.drillSentence) + '</div>' +
          item.options.map(op => '<button type="button" class="choice-btn" data-c10-pick="' + item.index + '" data-choice="' + esc(op) + '">' + esc(op) + '</button>').join('') +
          '<div class="c10-feedback" style="font-size:12px;margin-top:5px;"></div>' +
        '</div>'
      ).join('') + '</div>';

      const transHtml = dp.translation5.map(t =>
        '<div class="trans-card" data-trans-idx="' + t.index + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
            '<span class="badge ' + (t.direction === 'en_to_zh' ? 'badge-blue' : 'badge-amber') + '">' + esc(t.directionLabel) + '</span>' +
            '<button type="button" class="btn" data-toggle-hw="' + t.index + '">✍️ 切换手写板</button>' +
          '</div>' +
          '<div style="font-size:14.5px;font-weight:700;margin:6px 0;">' + esc(t.source) + '</div>' +
          '<textarea class="trans-input" rows="2" data-trans-text="' + t.index + '" placeholder="请输入你的译文（支持直接输入关键字自动核验采分点）"></textarea>' +
          '<div class="hw-wrap hidden" data-hw-box="' + t.index + '">' +
            '<canvas class="hw-canvas" data-hw-canvas="' + t.index + '" width="760" height="160"></canvas>' +
            '<div style="display:flex;gap:8px;margin-top:6px;">' +
              '<button type="button" class="btn" data-hw-undo="' + t.index + '">撤销一笔</button>' +
              '<button type="button" class="btn" data-hw-clear="' + t.index + '">清空画布</button>' +
              '<span style="font-size:12px;color:#475569;align-self:center;">平板防误触手写区（已书写可直接点击“我已手写完成对照自评”）</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:4px;">' +
            '<button type="button" class="btn btn-primary" data-grade-trans="' + t.index + '">⚡ 自动判分（零AI采分点核对）</button>' +
            '<button type="button" class="btn" data-fill-sample="' + t.index + '">填入示例译文测试判分</button>' +
          '</div>' +
          '<div class="trans-result" data-trans-res="' + t.index + '" style="margin-top:8px;font-size:13px;"></div>' +
        '</div>'
      ).join('');

      const packUnits = dp.dailyScorePack40.passages;
      const packHtml = packUnits.map(u => {
        const textHtml = '<div style="background:#f8fafc;padding:10px 12px;border-radius:8px;margin-bottom:10px;font-size:14px;line-height:1.7;">' +
          (u.optionsPool ? '<div style="margin-bottom:8px;padding-bottom:6px;border-bottom:1px dashed #cbd5e1;"><strong>选项：</strong>' + u.optionsPool.map(o => '<div>' + esc(o) + '</div>').join('') + '</div>' : '') +
          u.sentences.map(s => '<p style="margin:0 0 6px;">' + esc(s.en) + '</p>').join('') +
        '</div>';
        const qControls = u.questions.map(q => {
          const qKey = u.id + '_' + q.qNo;
          if (u.sectionKey === 'grammar_cloze') {
            return '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed #e2e8f0;">' +
              '<span style="flex:1;min-width:240px;font-size:13.5px;">' + esc(q.stem) + '</span>' +
              '<input type="text" data-daily-q="' + qKey + '" placeholder="填空答案" style="padding:5px 8px;border:1px solid #94a3b8;border-radius:6px;width:150px;">' +
              '<span class="badge badge-blue">1.5分</span>' +
            '</div>';
          }
          return '<div style="padding:8px 0;border-bottom:1px dashed #e2e8f0;">' +
            '<div style="font-size:13.5px;font-weight:700;margin-bottom:4px;">' + esc(q.stem) + ' <span class="badge badge-blue">' + q.score + '分</span></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:10px;">' +
              q.options.map(op => {
                const letter = op.trim()[0];
                return '<label style="font-size:13px;cursor:pointer;"><input type="radio" name="dq_' + qKey + '" value="' + esc(letter) + '" data-daily-q="' + qKey + '"> ' + esc(op) + '</label>';
              }).join('') +
            '</div>' +
          '</div>';
        }).join('');
        return '<div class="card" style="border-color:#bfdbfe;"><h4 style="margin:0 0 8px;color:#1e3a8a;">' + esc(u.title) + '（满分 ' + u.scoreTotal + ' 分）</h4>' + textHtml + qControls + '</div>';
      }).join('');

      root.innerHTML =
        '<div class="gate-progress" id="dailyGateBar"></div>' +
        '<section class="card"><div class="card-head"><h3>① 25 个核心词双向快检</h3><span class="badge badge-blue">人教版页码绑定</span></div>' + vocab25Html + '</section>' +
        '<section class="card"><div class="card-head"><h3>② 10 组形似 / 派生词辨析闯关</h3><span class="badge badge-amber">含区分口诀</span></div>' + conf10Html + '</section>' +
        '<section class="card"><div class="card-head"><h3>③ 3 句英译汉 + 2 句汉译英（输入 / 平板手写双模判分）</h3><span class="badge badge-teal">零 AI 关键词主干打分</span></div>' + transHtml + '</section>' +
        '<section class="card"><div class="card-head"><h3>④ 40 分高考题型每日得分训练包（阅读B 12.5分 + 七选五 12.5分 + 语法填空 15分）</h3>' +
          '<button type="button" class="btn btn-primary" data-submit-daily40>📊 交卷自动判分（满分 40 分）</button></div>' +
          '<div id="daily40Summary" style="margin-bottom:10px;"></div>' + packHtml +
        '</section>';
      updateGateProgress();
    }

    function renderLesson1Pane() {
      const root = document.getElementById('pane-lesson1');
      const m = APP.lesson1;
      root.innerHTML = '<div class="a4-sheet">' +
        '<div class="a4-banner">' +
          '<div style="font-size:12px;font-weight:700;color:#b45309;">考点消灯｜湖北新高考英语全闭环提分系统（mrxu.uk）· 线下 2 小时面授攻坚样板讲义</div>' +
          '<h2>《' + esc(m.title) + '》</h2>' +
          '<div style="font-size:13px;color:#475569;">' + esc(m.subtitle) + '</div>' +
          '<div style="margin-top:10px;"><a class="btn btn-primary" href="/api/pilot/lesson1.docx" download>⬇️ 导出并打开真实 Word 文档 (.docx)</a></div>' +
        '</div>' +
        '<div class="sent-item" style="background:#eff6ff;border-left-color:#1d4ed8;margin-bottom:14px;"><strong>授课目标：</strong>' + esc(m.targetOutcome) + '</div>' +
        '<h3>⏱️ 120 分钟课堂精准时间轴</h3>' +
        '<table class="a4-tbl"><thead><tr><th>时段与时长</th><th>教学模块</th><th>授课老师核心动作</th></tr></thead><tbody>' +
          m.timeline.map(r => '<tr><td><strong>' + esc(r[0]) + '</strong></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') +
        '</tbody></table>' +
        '<h3>第一阶段（0–20 分钟）：课前 15 词 + 3 句句子主干抽测</h3>' +
        '<table class="a4-tbl"><thead><tr><th>序</th><th>核心词</th><th>人教版定位</th><th>课堂抽测题</th></tr></thead><tbody>' +
          m.stage1.quizWords15.slice(0, 8).map(w => '<tr><td>' + w.no + '</td><td><strong>' + esc(w.word) + '</strong></td><td>' + esc(w.textbookRef) + '</td><td>' + esc(w.drillPrompt) + '</td></tr>').join('') +
          '<tr><td colspan="4" style="text-align:center;color:#64748b;">… 完整 15 词及 3 句长难句主干划线区均已完整排入 .docx 讲义 …</td></tr>' +
        '</tbody></table>' +
        '<h3>第二阶段（20–90 分钟，70 分钟）：三步剥离骨架 + 双轨秒杀图 + 围棋真题母题精讲</h3>' +
        '<ul>' + m.stage2.threeStepSkeleton.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>' +
        '<div class="svg-box">' + m.stage2.decisionSvg + '</div>' +
        '<table class="a4-tbl"><thead><tr><th>空号</th><th>考点轨</th><th>语境锁定</th><th>答案</th><th>避坑红线</th></tr></thead><tbody>' +
          m.stage2.motherPassage.questions.map(q => '<tr><td><strong>' + q.qNo + '</strong></td><td>' + esc(q.typeTag) + '</td><td>' + esc(q.paraphraseMap) + '</td><td><strong>' + esc(q.answer) + '</strong></td><td>' + esc(q.distractorBreakdown.trap) + '</td></tr>').join('') +
        '</tbody></table>' +
        '<h3>第三阶段（90–120 分钟，30 分钟）：同源变式《苏州刺绣展》10 空 + 阅读 B 篇限时验收</h3>' +
        '<div class="sent-item" style="white-space:pre-wrap;">' + esc(m.stage3.variantGrammarText) + '</div>' +
        '<div style="display:flex;justify-content:space-between;gap:12px;margin-top:14px;padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font-size:13px;font-weight:700;">' +
          '<span>当堂词句过关：____ / 18 项</span>' +
          '<span>验收得分（总 27.5 分）：____ 分（≥80% 即转绿）</span>' +
          '<span>授课老师签核：________</span>' +
        '</div>' +
      '</div>';
    }

    const hwPads = new Map();

    document.addEventListener('click', event => {
      const mainBtn = event.target.closest('[data-main-tab]');
      if (mainBtn) {
        state.mainTab = mainBtn.dataset.mainTab;
        document.querySelectorAll('[data-main-tab]').forEach(b => b.classList.toggle('active', b === mainBtn));
        ['pilot', 'daily', 'lesson1'].forEach(k => document.getElementById('pane-' + k).classList.toggle('hidden', k !== state.mainTab));
        return;
      }

      const subBtn = event.target.closest('[data-passage-tab]');
      if (subBtn) {
        state.passageId = subBtn.dataset.passageTab;
        renderPilotPane();
        return;
      }

      if (event.target.closest('[data-toggle-zh]')) {
        state.showZh = !state.showZh;
        renderPilotPane();
        return;
      }

      const jumpMark = event.target.closest('[data-jump-word]');
      if (jumpMark) {
        const w = jumpMark.dataset.jumpWord;
        const card = document.querySelector('[data-vocab-word="' + CSS.escape(w) + '"]');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('pulse');
          setTimeout(() => card.classList.remove('pulse'), 1400);
        }
        return;
      }

      const v25Btn = event.target.closest('[data-v25-pick]');
      if (v25Btn) {
        const idx = Number(v25Btn.dataset.v25Pick);
        const choice = v25Btn.dataset.choice;
        const item = APP.pilot.dailyPassPack.vocabCore25.find(x => x.index === idx);
        const card = v25Btn.closest('[data-v25-idx]');
        const isRight = choice === item.correctChoice;
        if (!state.vocabScore.answered.has(idx)) {
          state.vocabScore.answered.set(idx, isRight);
          if (isRight) state.vocabScore.right += 1;
        }
        card.querySelectorAll('.choice-btn').forEach(b => {
          b.classList.remove('right', 'wrong');
          if (b.dataset.choice === item.correctChoice) b.classList.add('right');
          else if (b === v25Btn && !isRight) b.classList.add('wrong');
        });
        card.querySelector('.v25-feedback').textContent = isRight ? '✅ 正确！' : '❌ 应选：' + item.correctChoice;
        updateGateProgress();
        return;
      }

      const c10Btn = event.target.closest('[data-c10-pick]');
      if (c10Btn) {
        const idx = Number(c10Btn.dataset.c10Pick);
        const choice = c10Btn.dataset.choice;
        const item = APP.pilot.dailyPassPack.confusableDerived10.find(x => x.index === idx);
        const card = c10Btn.closest('[data-c10-idx]');
        const isRight = choice.toLowerCase() === item.answer.toLowerCase();
        if (!state.confScore.answered.has(idx)) {
          state.confScore.answered.set(idx, isRight);
          if (isRight) state.confScore.right += 1;
        }
        card.querySelectorAll('.choice-btn').forEach(b => {
          b.classList.remove('right', 'wrong');
          if (b.dataset.choice.toLowerCase() === item.answer.toLowerCase()) b.classList.add('right');
          else if (b === c10Btn && !isRight) b.classList.add('wrong');
        });
        card.querySelector('.c10-feedback').innerHTML = (isRight ? '✅ 正确！' : '❌ 正确词：' + esc(item.answer)) + '<br>💡 口诀：' + esc(item.mnemonic);
        updateGateProgress();
        return;
      }

      const toggleHw = event.target.closest('[data-toggle-hw]');
      if (toggleHw) {
        const idx = Number(toggleHw.dataset.toggleHw);
        const box = document.querySelector('[data-hw-box="' + idx + '"]');
        box.classList.toggle('hidden');
        if (!box.classList.contains('hidden') && !hwPads.has(idx) && window.MingshiHandwritingPad) {
          const canvas = box.querySelector('canvas');
          hwPads.set(idx, window.MingshiHandwritingPad.mount(canvas, { lineWidth: 3 }));
        }
        return;
      }

      const undoHw = event.target.closest('[data-hw-undo]');
      if (undoHw) { hwPads.get(Number(undoHw.dataset.hwUndo))?.undo?.(); return; }
      const clearHw = event.target.closest('[data-hw-clear]');
      if (clearHw) { hwPads.get(Number(clearHw.dataset.hwClear))?.clear?.(); return; }

      const fillBtn = event.target.closest('[data-fill-sample]');
      if (fillBtn) {
        const idx = Number(fillBtn.dataset.fillSample);
        const item = APP.pilot.dailyPassPack.translation5.find(x => x.index === idx);
        const ta = document.querySelector('[data-trans-text="' + idx + '"]');
        if (ta && item) ta.value = item.reference;
        return;
      }

      const gradeTrans = event.target.closest('[data-grade-trans]');
      if (gradeTrans) {
        const idx = Number(gradeTrans.dataset.gradeTrans);
        const item = APP.pilot.dailyPassPack.translation5.find(x => x.index === idx);
        const ta = document.querySelector('[data-trans-text="' + idx + '"]');
        const clean = String(ta?.value || '').trim().toLowerCase();
        const pad = hwPads.get(idx);
        const hasInk = pad && typeof pad.isEmpty === 'function' ? !pad.isEmpty() : false;
        const matched = [];
        const missed = [];
        for (const kp of item.keyPoints) {
          if (kp.patterns.some(pat => clean.includes(pat.toLowerCase()))) matched.push(kp.label);
          else missed.push(kp.label);
        }
        state.transResults.set(idx, { score: matched.length, max: item.keyPoints.length });
        const resEl = document.querySelector('[data-trans-res="' + idx + '"]');
        resEl.innerHTML =
          '<div style="padding:8px 10px;border-radius:6px;background:' + (matched.length === item.keyPoints.length ? '#ecfdf5' : '#fffbeb') + ';border:1px solid #cbd5e1;">' +
            '<strong>' + (clean ? '判分结果：命中 ' + matched.length + ' / ' + item.keyPoints.length + ' 个采分点' : (hasInk ? '已记录手写稿（对照下方参考译文核对采分点）' : '尚未填写译文')) + '</strong>' +
            (matched.length ? '<div style="color:#047857;">✅ 已命中：' + esc(matched.join('、')) + '</div>' : '') +
            (missed.length ? '<div style="color:#b45309;">⚠️ 待补全：' + esc(missed.join('、')) + '</div>' : '') +
            '<div style="margin-top:4px;color:#1e3a8a;"><strong>参考译文：</strong>' + esc(item.reference) + '</div>' +
          '</div>';
        updateGateProgress();
        return;
      }

      if (event.target.closest('[data-submit-daily40]')) {
        const units = APP.pilot.dailyPassPack.dailyScorePack40.passages;
        let earned = 0;
        const details = [];
        for (const u of units) {
          let unitScore = 0;
          let unitRight = 0;
          for (const q of u.questions) {
            const qKey = u.id + '_' + q.qNo;
            let userAns = '';
            if (u.sectionKey === 'grammar_cloze') {
              userAns = String(document.querySelector('[data-daily-q="' + qKey + '"]')?.value || '').trim().toLowerCase();
              const allowed = String(q.answer).split('/').map(s => s.trim().toLowerCase());
              if (userAns && allowed.includes(userAns)) { unitScore += q.score; unitRight += 1; }
            } else {
              userAns = String(document.querySelector('input[data-daily-q="' + qKey + '"]:checked')?.value || '').trim().toUpperCase();
              if (userAns === String(q.answer).trim().toUpperCase()) { unitScore += q.score; unitRight += 1; }
            }
          }
          earned += unitScore;
          details.push(u.sectionLabel.split(' · ')[0] + '：' + unitRight + '/' + u.questions.length + ' 题（' + unitScore + '/' + u.scoreTotal + ' 分）');
        }
        state.dailySubmitted = { earned, details };
        const pct = Math.round((earned / 40) * 100);
        document.getElementById('daily40Summary').innerHTML =
          '<div class="sent-item" style="background:' + (pct >= 80 ? '#ecfdf5' : '#fff1f2') + ';border-left-color:' + (pct >= 80 ? '#0f766e' : '#be123c') + ';">' +
            '<strong>每日 40 分实战判分结果：' + earned + ' / 40 分（正确率 ' + pct + '% ' + (pct >= 80 ? '· ✅ 达标转绿' : '· 🚨 未达 80% 需看下方精讲复盘') + '）</strong>' +
            '<div style="font-size:13px;margin-top:4px;">' + details.map(d => esc(d)).join(' ｜ ') + '</div>' +
          '</div>';
        updateGateProgress();
      }
    });

    renderPilotPane();
    renderDailyPane();
    renderLesson1Pane();
  </script>
</body>
</html>`;
}

export function startPilotPreviewServer(port = 4195) {
  const docxArtifact = generatePilotDocxArtifact();
  const html = buildHtmlApp();
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    if (url.pathname === '/api/pilot/lesson1.docx') {
      const fresh = buildLesson1HandoutDocx(PILOT_GAOKAO_EN_SET);
      res.writeHead(200, {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="lesson1_gaokao_en.docx"; filename*=UTF-8''${encodeURIComponent(fresh.fileName)}`
      });
      res.end(fresh.bytes);
      return;
    }
    if (url.pathname === '/handwriting-pad.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(readFileSync(join(WORKSPACE, 'handwriting-pad.js'), 'utf8'));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`PILOT_PREVIEW_READY http://127.0.0.1:${port} | DOCX=${docxArtifact.outPath}`);
  });
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startPilotPreviewServer(4195);
}

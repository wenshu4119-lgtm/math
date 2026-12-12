(() => {
  'use strict';

  const RAD_LOCAL_KEY = 'mingshi_en_rad_pool';

  function loadLocalRadPool() {
    try {
      const list = JSON.parse(localStorage.getItem(RAD_LOCAL_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function saveLocalRadWord(entry) {
    try {
      const list = loadLocalRadPool().filter(x => String(x?.word || '').toLowerCase() !== String(entry.word || '').toLowerCase());
      list.unshift(entry);
      localStorage.setItem(RAD_LOCAL_KEY, JSON.stringify(list.slice(0, 60)));
    } catch (_) {}
  }

  function sanitizeInlineSvg(svg) {
    const value = String(svg || '').trim();
    if (!value || value.length >= 40000) return '';
    if (!/^<svg\b[\s\S]*<\/svg>$/.test(value)) return '';
    if (/<(?:script|foreignObject|image|use|iframe|animate|set|style)\b|<!DOCTYPE|<!ENTITY|\bon[a-z]+\s*=|\bhref\s*=|\burl\s*\(/i.test(value)) {
      return '';
    }
    return value;
  }

  function bindGlobalHandlers() {
    if (typeof document === 'undefined' || document.__jmPracticalJumpBound) return;
    document.__jmPracticalJumpBound = true;
    document.addEventListener('click', async event => {
      // 1. Junior math Drawer B jump chip
      const chip = event.target?.closest?.('[data-practical-jump-node]');
      if (chip) {
        const nodeId = chip.dataset.practicalJumpNode || '';
        const rawStage = chip.dataset.practicalJumpStage || 'junior';
        const stateStage = window.MingshiV2Store?.getState?.()?.stage;
        const stage = rawStage === 'art_culture' && stateStage === 'senior' ? 'senior' : rawStage;
        const subjectKey = chip.dataset.practicalJumpSubject || 'math';
        const qbank = window.MingshiV2Modules?.ModuleQbank;
        const jumped = typeof qbank?.jumpToNode === 'function'
          ? qbank.jumpToNode({ nodeId, stage, subjectKey })
          : (qbank?.openScope?.({ nodeId, stage, subjectKey }), true);
        if (jumped === false) {
          window.MingshiV2App?.toast?.('该考点不在当前学习范围内。');
          return;
        }
        const dialog = chip.closest('dialog') || chip.closest('[role="dialog"]');
        if (dialog && typeof dialog.close === 'function') dialog.close();
        else dialog?.querySelector?.('[data-qb-close], button')?.click?.();
        return;
      }

      // 2. English bilingual translation toggle
      const toggleZh = event.target?.closest?.('[data-en-toggle-zh]');
      if (toggleZh) {
        const panel = toggleZh.closest('[data-en-practical]');
        if (!panel) return;
        const hidden = panel.classList.toggle('en-hide-zh');
        toggleZh.textContent = hidden ? '展开逐句中英对照精译' : '切换纯英文沉浸阅读';
        return;
      }

      // 3. Highlighted word jump to 6-dim card
      const wordMark = event.target?.closest?.('[data-en-jump-word]');
      if (wordMark) {
        const panel = wordMark.closest('[data-en-practical]');
        const targetWord = String(wordMark.dataset.enJumpWord || '').toLowerCase();
        const card = [...(panel?.querySelectorAll('[data-en-vocab-word]') || [])]
          .find(el => String(el.dataset.enVocabWord || '').toLowerCase() === targetWord);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('is-pulsing');
          setTimeout(() => card.classList.remove('is-pulsing'), 1400);
        }
        return;
      }

      // 4. Thematic radiation self-test mask toggle
      const radMaskBtn = event.target?.closest?.('[data-rad-toggle-mask]');
      if (radMaskBtn) {
        const radBox = radMaskBtn.closest('[data-thematic-radiation]');
        if (!radBox) return;
        const masked = radBox.classList.toggle('is-masked');
        radBox.querySelectorAll('.en-rad-item.is-peeked').forEach(el => el.classList.remove('is-peeked'));
        radMaskBtn.textContent = masked ? '切换学习模式（显示全部释义）' : '切换遮盖释义自测模式';
        radMaskBtn.setAttribute('aria-pressed', masked ? 'true' : 'false');
        return;
      }

      // 5. Click masked radiation meaning to peek
      const radMeaning = event.target?.closest?.('.en-rad-meaning');
      if (radMeaning) {
        const radBox = radMeaning.closest('[data-thematic-radiation]');
        if (radBox?.classList.contains('is-masked')) {
          radMeaning.closest('.en-rad-item')?.classList.toggle('is-peeked');
        }
        return;
      }

      // 6. Add radiation word to today's rumination pool
      const addWordBtn = event.target?.closest?.('[data-rad-add-word]');
      if (addWordBtn) {
        const entry = {
          word: addWordBtn.dataset.radAddWord || '',
          topicLabel: addWordBtn.dataset.radTopic || '',
          meaning: addWordBtn.dataset.radMeaning || '',
          collocation: addWordBtn.dataset.radCollocation || '',
          sourceQId: addWordBtn.dataset.radSourceQid || ''
        };
        if (!entry.word) return;
        saveLocalRadWord(entry);
        addWordBtn.disabled = true;
        addWordBtn.textContent = '✓ 已加入今日反刍';
        addWordBtn.classList.add('is-added');
        try {
          if (window.MingshiV2Api?.requestJson) {
            await window.MingshiV2Api.requestJson('/api/v1/english/radiation-review', {
              method: 'POST',
              body: entry
            });
          }
          window.MingshiV2App?.toast?.(`已将「${entry.word}」加入今日词句反刍池`, 'ok');
        } catch (_) {}
      }
    });
  }

  function highlightEnText(enText, words, esc) {
    let html = esc(enText);
    const list = [...new Set(Array.isArray(words) ? words : [])].filter(Boolean).sort((a, b) => b.length - a.length);
    for (const w of list) {
      const clean = String(w).replace(/[^A-Za-z0-9 -]/g, '');
      if (!clean) continue;
      const re = new RegExp(`\\b(${clean}[a-z]*)\\b`, 'gi');
      html = html.replace(re, `<button type="button" class="en-vocab-mark" data-en-jump-word="${esc(w)}">$1</button>`);
    }
    return html;
  }

  function renderEnglishPractical(enPractical, { print = false } = {}) {
    bindGlobalHandlers();
    const esc = window.MingshiV2Api.escapeHtml;
    const rad = enPractical.thematicRadiation || {};
    const savedSet = new Set(loadLocalRadPool().map(x => String(x?.word || '').toLowerCase()));
    const sentences = Array.isArray(enPractical.sentences) ? enPractical.sentences : [];
    const vocab = Array.isArray(enPractical.vocabNetwork) ? enPractical.vocabNetwork : [];
    const syntax = Array.isArray(enPractical.syntaxDissections) ? enPractical.syntaxDissections : [];
    const qaList = Array.isArray(enPractical.questionAnalyses) ? enPractical.questionAnalyses : [];
    const openAttr = print ? ' open' : '';

    const radGroups = [
      ['话题核心动词（完形/续写高频）', rad.verbs || []],
      ['话题核心名词（阅读高频概念）', rad.nouns || []],
      ['态度与情感形副（推理推断抓手）', rad.attitudes || []],
      ['高分写作替换短语（应用文/续写套用）', rad.writingPhrases || []]
    ].filter(([, arr]) => arr.length > 0);

    return `<section class="en-practical-panel" data-en-practical aria-label="高中英语全闭环精讲">
      <div class="en-card en-card-passage" data-en-module="passage">
        <div class="en-card-head">
          <div>
            <span class="en-badge en-badge-blue">${esc(enPractical.topicLabel || '高考英语真题语篇')}</span>
            ${enPractical.title ? `<strong class="en-passage-title">${esc(enPractical.title)}</strong>` : ''}
          </div>
          <button type="button" class="en-btn-toggle" data-en-toggle-zh>切换纯英文沉浸阅读</button>
        </div>
        ${enPractical.modelEssay ? `<div class="en-essay-box">
          <div class="en-badge en-badge-teal">${esc(enPractical.modelEssay.tierLabel || '高分标杆范文')}</div>
          <pre class="en-essay-en">${esc(enPractical.modelEssay.en)}</pre>
          <div class="en-sent-zh en-essay-zh">${esc(enPractical.modelEssay.zh)}</div>
        </div>` : ''}
        ${enPractical.optionsPool ? `<div class="en-options-pool">${enPractical.optionsPool.map(op => `<div>${esc(op)}</div>`).join('')}</div>` : ''}
        ${sentences.length ? `<div class="en-sent-list">${sentences.map(s => `<div class="en-sent-row">
          <div class="en-sent-en">${highlightEnText(s.en, s.highlightWords, esc)}</div>
          <div class="en-sent-zh">${esc(s.zh)}</div>
        </div>`).join('')}</div>` : ''}
      </div>

      ${vocab.length ? `<div class="en-card" data-en-module="vocab">
        <h5 class="en-card-title">六维核心词汇网络（共 ${vocab.length} 词 · 人教版页码溯源）</h5>
        <div class="en-vocab-grid">${vocab.map(v => `<article class="en-vocab-card" data-en-vocab-word="${esc(v.word)}">
          <div class="en-vocab-top">
            <div><strong class="en-vocab-word">${esc(v.word)}</strong> <span class="en-vocab-phon">${esc(v.phonetic || '')}</span></div>
            <span class="en-badge en-badge-blue">${esc(v.textbookRef || '人教版高中英语')}</span>
          </div>
          <div class="en-vocab-dims">
            <div><strong>① 多性与熟义：</strong>${esc(v.polysemyAndPos || '')}</div>
            <div><strong>② 词性派生：</strong>${esc(v.wordFamily || '')}</div>
            <div class="en-vocab-mnemonic"><strong>③ 形似辨析：</strong>${esc(v.confusable?.pairs || '')} <em>(${esc(v.confusable?.mnemonic || '')})</em></div>
            <div><strong>④ 近义替换：</strong>${esc(v.synonyms || '')}</div>
            <div><strong>⑤ 反义词：</strong>${esc(v.antonyms || '')}</div>
            <div><strong>⑥ 高频搭配：</strong>${esc(v.collocations || '')}</div>
          </div>
        </article>`).join('')}</div>
      </div>` : ''}

      ${radGroups.length ? `<div class="en-card en-rad-card" data-thematic-radiation data-topic-key="${esc(rad.topicKey || '')}">
        <div class="en-card-head">
          <div>
            <span class="en-badge en-badge-teal">主题辐射词汇学习（${esc(rad.topicLabel || '')} · ${Number(rad.totalCount || 0)} 项）</span>
            <p class="en-rad-desc">${esc(rad.summary || '')}</p>
          </div>
          <button type="button" class="en-btn-toggle en-btn-mask" data-rad-toggle-mask aria-pressed="false">切换遮盖释义自测模式</button>
        </div>
        <div class="en-rad-groups">${radGroups.map(([groupTitle, list]) => `<section class="en-rad-group">
          <h6>${esc(groupTitle)}</h6>
          <ul class="en-rad-list">${list.map(item => {
            const label = item.word || item.phrase || '';
            const meaning = item.meaning || '';
            const collocation = item.collocation || item.usage || '';
            const added = savedSet.has(label.toLowerCase());
            return `<li class="en-rad-item">
              <div class="en-rad-main">
                <div class="en-rad-term">
                  <strong>${esc(label)}</strong>
                  ${item.phonetic ? `<span class="en-vocab-phon">${esc(item.phonetic)}</span>` : ''}
                </div>
                <div class="en-rad-meaning" title="自测模式下点击可查看释义">${esc(meaning)}</div>
                ${collocation ? `<div class="en-rad-colloc">搭配/用法：${esc(collocation)}</div>` : ''}
              </div>
              <button type="button" class="en-rad-add${added ? ' is-added' : ''}" data-rad-add-word="${esc(label)}"
                data-rad-topic="${esc(rad.topicLabel || '')}" data-rad-meaning="${esc(meaning)}"
                data-rad-collocation="${esc(collocation)}" data-rad-source-qid="${esc(enPractical.qId || '')}"
                ${added ? 'disabled' : ''}>${added ? '✓ 已加入今日反刍' : '+ 加入今日反刍'}</button>
            </li>`;
          }).join('')}</ul>
        </section>`).join('')}</div>
      </div>` : ''}

      ${syntax.length ? `<div class="en-card" data-en-module="syntax">
        <h5 class="en-card-title">长难句语法解剖（共 ${syntax.length} 句 · 映射高考语法填空）</h5>
        <div class="en-syn-legend"><span class="en-seg-trunk">蓝色实底 = 句子主干</span><span class="en-seg-modifier">琥珀底虚线 = 修饰成分</span></div>
        ${syntax.map((syn, idx) => `<div class="en-syn-item">
          <div class="en-syn-visual"><strong>句 ${idx + 1}：</strong>${(syn.segments || []).map(seg =>
            `<span class="${seg.role === 'trunk' ? 'en-seg-trunk' : 'en-seg-modifier'}" title="${esc(seg.label || '')}">${esc(seg.text)}</span>`
          ).join(' ')}</div>
          <div class="en-syn-meta">
            <div><strong>译文：</strong>${esc(syn.zh || '')}</div>
            <div><strong>主干提取：</strong><code>${esc(syn.trunkSummary || '')}</code></div>
            <div class="en-syn-point">${esc(syn.gaokaoGrammarPoint || '')}</div>
            ${syn.miniDrill?.prompt ? `<details${openAttr}><summary>即时考点核验：${esc(syn.miniDrill.prompt)}</summary>
              <p class="en-syn-drill-ans"><strong>答案：</strong>${esc(syn.miniDrill.answer)} ｜ ${esc(syn.miniDrill.tip || '')}</p>
            </details>` : ''}
          </div>
        </div>`).join('')}
      </div>` : ''}

      ${qaList.length ? `<div class="en-card" data-en-module="questions">
        <h5 class="en-card-title">小题得分拆解与避坑指南（共 ${qaList.length} 题）</h5>
        ${qaList.map(q => `<div class="en-qa-item">
          <div class="en-qa-head">
            <strong>第 ${esc(q.qNo)} 题</strong>
            <span class="en-badge en-badge-blue">${esc(q.typeTag || '')}</span>
            ${q.answer ? `<span class="en-badge en-badge-teal">答案：${esc(q.answer)}</span>` : ''}
          </div>
          ${q.evidenceQuote ? `<div class="en-qa-line"><strong>原文定位：</strong>${esc(q.evidenceQuote)}</div>` : ''}
          ${q.paraphraseMap ? `<div class="en-qa-line"><strong>同义/逻辑转换：</strong>${esc(q.paraphraseMap)}</div>` : ''}
          ${q.distractors ? `<div class="en-qa-trap"><strong>干扰与避坑：</strong>${esc(q.distractors)}</div>` : ''}
        </div>`).join('')}
      </div>` : ''}
    </section>`;
  }

  function renderPractical(practical, { print = false } = {}) {
    const esc = window.MingshiV2Api.escapeHtml;
    const m1 = practical.module1 || {};
    const m2 = practical.module2 || {};
    const m3 = practical.module3 || {};
    const m4 = practical.module4 || {};
    const drawers = practical.drawers || {};

    const formulas = Array.isArray(m1.formulas) ? m1.formulas : [];
    const cues = Array.isArray(m2.cues) ? m2.cues : [];
    const diag = m2.processDiagram || {};
    const inlineSvg = sanitizeInlineSvg(diag.svg);
    const steps = Array.isArray(m3.steps) ? m3.steps : [];
    const pitfalls = Array.isArray(m4.pitfalls) ? m4.pitfalls : [];
    const teacherNote = String(m4.teacherNote || '').trim();
    const variant = drawers.variant || null;
    const relatedNodes = Array.isArray(drawers.relatedNodes) ? drawers.relatedNodes : [];

    bindGlobalHandlers();

    const openAttr = print ? ' open' : '';
    return `<section class="jm-practical-panel" aria-label="初中数学实战解析" data-practical-explanation="junior_math">
      <div class="jm-card jm-card-origin" data-practical-module="1">
        <div class="jm-origin-head">
          <span class="jm-badge jm-badge-blue">教材溯源</span>
          <span class="jm-textbook-coord">${esc(m1.textbookCoord || '人教版初中数学')}</span>
        </div>
        ${formulas.length ? `<ul class="jm-formula-list">${formulas.map(item => `<li>
          <strong>${esc(item.name || '核心公式')}：</strong><span class="jm-formula-expr">${esc(item.formula || '')}</span>
          ${item.condition ? `<span class="jm-formula-cond">（${esc(item.condition)}）</span>` : ''}
        </li>`).join('')}</ul>` : ''}
      </div>

      <div class="jm-card jm-card-visual" data-practical-module="2">
        <h5 class="jm-card-title">破题抓手与【解析过程图解】</h5>
        ${cues.length ? `<ul class="jm-cue-list">${cues.map(cue => `<li>
          <span class="jm-cue-trigger">看到「${esc(String(cue.trigger || '').replace(/^看到[「【]?|[」】]$/g, ''))}」</span>
          <span class="jm-cue-arrow">→</span>
          <span class="jm-cue-action">${esc(cue.action)}</span>
        </li>`).join('')}</ul>` : ''}
        ${inlineSvg ? `<figure class="jm-diagram-box" data-diagram-kind="${esc(diag.kind || 'diagram')}">
          <div class="jm-diagram-stage">${inlineSvg}</div>
          ${diag.caption ? `<figcaption class="jm-diagram-caption">${esc(diag.caption)}</figcaption>` : ''}
        </figure>` : ''}
      </div>

      <div class="jm-card jm-card-steps" data-practical-module="3">
        <h5 class="jm-card-title">满分规范步骤（含中考采分点）</h5>
        ${steps.length ? `<ol class="jm-step-list">${steps.map(step => `<li class="jm-step-row">
          <div class="jm-step-main">
            <span class="jm-step-no">（${esc(step.index)}）</span>
            <span class="jm-step-body">${step.title ? `<strong>${esc(step.title)}：</strong>` : ''}${esc(step.text)}</span>
          </div>
          ${step.scoreLabel ? `<span class="jm-score-badge">${esc(step.scoreLabel)}</span>` : ''}
        </li>`).join('')}</ol>` : ''}
        ${m3.shortcut ? `<details class="jm-shortcut-box" data-extra-method${openAttr}>
          <summary>一题多解（${esc(m3.shortcut.title || '巧解')}）</summary>
          <span>${esc(m3.shortcut.body)}</span>
        </details>` : ''}
      </div>

      <div class="jm-card jm-card-warning" data-practical-module="4">
        <h5 class="jm-card-title">易错红线与老师微笔记</h5>
        ${pitfalls.length ? `<ul class="jm-pitfall-list">${pitfalls.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
        ${teacherNote ? `<p class="jm-teacher-note"><strong>老师微笔记：</strong>${esc(teacherNote)}</p>` : ''}
      </div>

      ${variant ? `<details class="jm-drawer jm-drawer-variant" data-practical-drawer="variant"${openAttr}>
        <summary>趁热打铁：同源变式过关练</summary>
        <div class="jm-drawer-body">
          <p class="jm-variant-stem">${esc(variant.stem)}</p>
          ${variant.hint ? `<p class="jm-variant-hint"><strong>破题提示：</strong>${esc(variant.hint)}</p>` : ''}
          ${variant.answer ? `<details class="jm-variant-reveal"${openAttr}>
            <summary class="jm-reveal-btn">核对答案与过程</summary>
            <div class="jm-variant-answer">${esc(variant.answer)}</div>
          </details>` : ''}
        </div>
      </details>` : ''}

      ${relatedNodes.length ? `<details class="jm-drawer jm-drawer-links" data-practical-drawer="links"${openAttr}>
        <summary>知识关联与前置地基（${relatedNodes.length}）</summary>
        <div class="jm-drawer-body">
          <div class="jm-link-chips">${relatedNodes.map(node => `<button type="button" class="jm-link-chip"
            data-practical-jump-node="${esc(node.nodeId)}"
            data-practical-jump-stage="${esc(node.stage || 'junior')}"
            data-practical-jump-subject="${esc(node.subjectKey || 'math')}"
            title="${esc(node.reason || node.nodeTitle)}">
            <span class="jm-chip-rel">${esc(node.relationType)}</span>
            <span class="jm-chip-title">${esc(node.nodeTitle)}</span>
          </button>`).join('')}</div>
        </div>
      </details>` : ''}
    </section>`;
  }

  // Preserve the printed sequence and the original section boundaries.
  // Moving between reading levels never copies solution text or changes a grade.
  const readingLevels={start:[2,5],method:[1,2,3,5,6],extend:[4,7,8,9],all:[1,2,3,4,5,6,7,8,9]};
  function connectLevels(){
    if(typeof document==='undefined'||document.__nineReading)return;
    document.__nineReading=true;
    document.addEventListener('click',event=>{
      const key=event.target.closest?.('[data-reading-level]');
      const panel=key?.closest('[data-nine-dimensions]');
      const level=key?.dataset.readingLevel;
      if(!panel||!Object.hasOwn(readingLevels,level))return;
      for(const button of panel.querySelectorAll('[data-reading-level]')){
        button.setAttribute('aria-pressed',String(button===key));
      }
      for(const part of panel.querySelectorAll('[data-study-dimension]')){
        part.open=readingLevels[level].includes(Number(part.dataset.studyDimension));
      }
      panel.querySelector('[data-reading-tip]').textContent={
        start:'读完题意，遮住步骤，独立写下第一行。',
        method:'对照题设条件检查用到的公式，再核对易错点。',
        extend:'换一个条件做变式，再解释原方法是否仍然成立。',
        all:'按原顺序展开了九个维度，可逐项折叠。'
      }[level];
    });
    let saved=[];
    window.addEventListener?.('beforeprint',()=>{
      if(saved.length)return;
      saved=[...document.querySelectorAll('[data-nine-dimensions] details:not([open])')];
      for(const entry of saved)entry.open=true;
    });
    window.addEventListener?.('afterprint',()=>{
      for(const entry of saved)entry.open=false;
      saved=[];
    });
  }

  function renderNineLegacy(sections, { print = false } = {}) {
    if (!Array.isArray(sections) || sections.length !== 9) return '';
    const dimensions = sections.map(section => {
      const heading = String(section?.heading || '').replace(/名师/g, '老师').trim();
      const dimension = Number(section?.dimension || heading.match(/^第\s*([1-9])\s*维/)?.[1]);
      return { dimension, heading, body: String(section?.body || '').trim() };
    });
    if (dimensions.some((section, index) => section.dimension !== index + 1 || !section.heading || !section.body)) return '';

    const esc = window.MingshiV2Api.escapeHtml;
    if(!print)connectLevels();
    return `<section class="nine-dimensions-panel" aria-label="九维完整解析" data-nine-dimensions>
      <h4>九维完整解析</h4>
      ${print?'':`<div class="study-levels no-print" role="group" aria-label="选择阅读层次">
        <button type="button" data-reading-level="start" aria-pressed="true">题意与步骤</button>
        <button type="button" data-reading-level="method" aria-pressed="false">方法与易错点</button>
        <button type="button" data-reading-level="extend" aria-pressed="false">多解与变式</button>
        <button type="button" data-reading-level="all" aria-pressed="false">全部展开</button>
      </div><p data-reading-tip class="no-print" role="status">读完题意，遮住步骤，独立写下第一行。</p>`}
      ${dimensions.map(({dimension,heading,body})=>`<details class="nine-dimension${dimension===9?' nine-micro-note':''}" data-study-dimension="${dimension}"${print||readingLevels.start.includes(dimension)?' open':''}>
        <summary>${esc(heading)}</summary><p>${esc(body)}</p></details>`).join('')}
    </section>`;
  }

  function renderStructuredStudy(study, print) {
    const entries=Array.isArray(study.sections)?study.sections.filter(section=>section?.heading&&section?.body):[];
    if(!entries.length)return '';
    const esc=window.MingshiV2Api.escapeHtml;
    const badge=String(study.badge || '实战解析');
    const physics = study.juniorPhysics || study.kind === 'senior_physics';
    const figures = study.juniorPhysics
      ? [{ svg: study.juniorPracticeSvg, alt: '初中物理过程示意图', section: 1 }]
      : study.processFigures || [];
    return `<section class="nine-dimensions-panel" aria-label="${esc(badge)}" data-structured-study="${esc(study.kind)}"${physics ? ' data-physics-practical' : ''}>
      <h4>${esc(badge)}</h4>
      ${study.kind === 'senior_physics' && study.textbookRef ? `<p class="qb-source">${esc(study.textbookRef)}</p>` : ''}
      ${entries.map(({heading,body},index)=>{
        const folded=physics ? index>=4 : /拔尖|保底.*范文|长难句|每日双向/.test(heading);
        const pictures = figures.filter(figure => figure.section === index).map(renderProcessFigure).join('');
        const content = `${pictures}<p>${esc(body)}</p>`;
        return folded ? `<details class="nine-dimension"${print ? ' open' : ''}><summary>${esc(heading)}</summary>${content}</details>`
          : `<section class="nine-dimension"><h5>${esc(heading)}</h5>${content}</section>`;
      }).join('')}
    </section>`;
  }

  function renderProcessFigure(figure) {
    const svg = String(figure?.svg || '').trim();
    if (!sanitizeInlineSvg(svg.replace(/url\(\s*#[a-z0-9_-]+\s*\)/gi, 'none'))) return '';
    const esc = window.MingshiV2Api.escapeHtml;
    return `<figure class="jm-process-figure"><img class="qb-figure" style="max-width:100%;height:auto" alt="${esc(figure.alt || '解题过程示意图')}" src="data:image/svg+xml,${esc(encodeURIComponent(svg.toWellFormed()))}"></figure>`;
  }

  function render(question, { print = false } = {}) {
    const practical = question?.deepStudy?.practical;
    if (practical && typeof practical === 'object' && practical.module1) {
      return renderPractical(practical, { print });
    }
    const enPractical = question?.deepStudy?.enPractical;
    if (enPractical && typeof enPractical === 'object' && (enPractical.thematicRadiation || enPractical.vocabNetwork?.length)) {
      return renderEnglishPractical(enPractical, { print });
    }
    if (['cn_hubei_dual_track','junior_study','senior_physics'].includes(question?.deepStudy?.kind)) return renderStructuredStudy(question.deepStudy,print);
    return renderNineLegacy(question?.deepStudy?.sections, { print });
  }

  window.MingshiV2NineDimensions = { render, renderPractical, renderEnglishPractical, renderProcessFigure };
})();

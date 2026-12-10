(() => {
  'use strict';

  const esc = v => window.MingshiV2Api.escapeHtml(v);
  const RAD_LOCAL_KEY = 'mingshi_en_rad_pool';
  const hwPads = new Map();

  function loadLocalRadPool() {
    try {
      const list = JSON.parse(localStorage.getItem(RAD_LOCAL_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function scoreTranslation(item, answerText) {
    const clean = String(answerText || '').trim().toLowerCase();
    const matched = [];
    const missed = [];
    for (const kp of (item.keyPoints || [])) {
      if ((kp.patterns || []).some(p => clean.includes(p.toLowerCase()))) matched.push(kp.label);
      else missed.push(kp.label);
    }
    return { score: matched.length, max: (item.keyPoints || []).length, matched, missed };
  }

  function renderPanel(host, { dayType = 'A' } = {}) {
    if (!host?.isConnected) return;
    host.innerHTML = '<section class="v2-card"><p role="status">正在加载今日英语四项强制过关包（A/B日轮换）…</p></section>';

    window.MingshiV2Api.requestJson(`/api/v1/english/daily-pass?day=${dayType}`).then(data => {
      if (!host.isConnected) return;
      const localExtra = loadLocalRadPool();
      const existingSet = new Set((data.vocabCore25 || []).map(x => String(x.word || '').toLowerCase()));
      const merged25 = [...(data.vocabCore25 || [])];
      for (const extra of localExtra) {
        if (merged25.length >= 25) break;
        if (!existingSet.has(String(extra.word || '').toLowerCase())) {
          existingSet.add(String(extra.word || '').toLowerCase());
          merged25.unshift({
            index: 0,
            word: extra.word,
            phonetic: '',
            textbookRef: `辐射反刍池 · ${extra.topicLabel || ''}`,
            meaningShort: extra.meaning || '话题核心词',
            collocations: extra.collocation || '',
            choices: [extra.meaning || '话题核心词', '无关干扰释义', '否定对比义', '动作相反义'],
            correctChoice: extra.meaning || '话题核心词'
          });
        }
      }
      const vocabList = merged25.slice(0, 25).map((item, i) => ({ ...item, index: i + 1 }));
      const pack = data.dailyScorePack || { totalScore: 40, passages: [] };

      host.innerHTML = `<section class="v2-card" data-en-daily-pass>
        <div class="scene-card-head" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <h2>${esc(data.title || '今日英语四项强制过关包')}</h2>
            <p class="scene-hint">含已加入的主题辐射反刍词（当前共 ${vocabList.length} 核心词 + ${(data.confusableDerived10 || []).length} 形似派生组 + 5 句翻译 + ${pack.totalScore} 分题型包）</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="v2-btn v2-btn-sm ${data.dayType === 'A' ? 'v2-btn-primary' : ''}" data-en-day-switch="A">A日包 (40分)</button>
            <button type="button" class="v2-btn v2-btn-sm ${data.dayType === 'B' ? 'v2-btn-primary' : ''}" data-en-day-switch="B">B日包 (42.5分)</button>
          </div>
        </div>

        <details class="v2-question-card" open>
          <summary><strong>① 25 个核心词（含辐射词）+ 10 组形似/派生词双向闯关</strong></summary>
          <div class="en-vocab-grid" style="margin-top:8px;">
            ${vocabList.map(v => `<div class="en-vocab-card" data-en-v25="${v.index}">
              <div><strong>${v.index}. ${esc(v.word)}</strong> <span class="en-vocab-phon">${esc(v.textbookRef || '')}</span></div>
              <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;">
                ${(v.choices || []).map(ch => `<button type="button" class="v2-btn v2-btn-sm" data-en-pick-v25="${v.index}" data-choice="${esc(ch)}">${esc(ch)}</button>`).join('')}
              </div>
              <p class="scene-hint" data-en-fb-v25="${v.index}"></p>
            </div>`).join('')}
          </div>
          <h4 style="margin:12px 0 6px;">形似/派生词辨析（10 组）</h4>
          <div class="en-vocab-grid">
            ${(data.confusableDerived10 || []).map(c => `<div class="en-vocab-card" data-en-c10="${c.index}">
              <div><strong>${esc(c.prompt)}</strong></div>
              <p style="font-size:12.5px;margin:4px 0;">${esc(c.drillSentence)}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${(c.options || []).map(op => `<button type="button" class="v2-btn v2-btn-sm" data-en-pick-c10="${c.index}" data-choice="${esc(op)}">${esc(op)}</button>`).join('')}
              </div>
              <p class="scene-hint" data-en-fb-c10="${c.index}"></p>
            </div>`).join('')}
          </div>
        </details>

        <details class="v2-question-card" style="margin-top:10px;">
          <summary><strong>② 3 句英译汉 + 2 句汉译英（支持键盘输入与手写板自动判分）</strong></summary>
          <div style="margin-top:8px;display:flex;flex-direction:column;gap:10px;">
            ${(data.translation5 || []).map(t => `<div class="en-vocab-card" data-en-trans="${t.index}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="en-badge en-badge-blue">${esc(t.directionLabel)}</span>
                <button type="button" class="v2-btn v2-btn-sm" data-en-toggle-hw="${t.index}">✍️ 手写板</button>
              </div>
              <p style="font-weight:700;margin:6px 0;">${esc(t.source)}</p>
              <textarea class="v2-input" rows="2" data-en-trans-input="${t.index}" placeholder="输入译文核对主干采分点"></textarea>
              <div class="v2-hw-canvas-wrap hidden" data-en-hw-wrap="${t.index}" data-hw-wrap data-hw-empty="1" style="margin:6px 0;">
                <canvas class="v2-hw-canvas" data-en-hw-canvas="${t.index}" data-hw-canvas></canvas>
              </div>
              <button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-en-grade-trans="${t.index}">⚡ 零 AI 自动判分</button>
              <div class="scene-hint" data-en-trans-res="${t.index}" style="margin-top:4px;"></div>
            </div>`).join('')}
          </div>
        </details>

        <details class="v2-question-card" style="margin-top:10px;">
          <summary><strong>③ ${esc(pack.dayType || 'A')} 日轮换 ${pack.totalScore} 分高考题型每日得分训练包</strong></summary>
          <div style="margin-top:8px;">
            ${(pack.passages || []).map(u => `<div class="en-card" style="margin-bottom:10px;">
              <h4>${esc(u.title)}（${u.scoreTotal} 分）</h4>
              ${(u.sentences || []).map(s => `<p style="margin:0 0 4px;">${esc(s.en)}</p>`).join('')}
              ${(u.questions || []).map(q => `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #e2e8f0;">
                <div><strong>${esc(q.stem || '')}</strong></div>
                ${q.options?.length ? `<div style="display:flex;gap:10px;flex-wrap:wrap;">${q.options.map(op => `<label><input type="radio" name="enp_${u.id}_${q.qNo}" value="${esc(op.trim()[0])}" data-enp-q="${u.id}_${q.qNo}"> ${esc(op)}</label>`).join('')}</div>` : `<input class="v2-input" style="max-width:180px;" data-enp-q="${u.id}_${q.qNo}" placeholder="填空答案">`}
              </div>`).join('')}
            </div>`).join('')}
            <button type="button" class="v2-btn v2-btn-primary" data-en-submit-pack>📊 交卷自动计分（满分 ${pack.totalScore} 分）</button>
            <p role="status" data-en-pack-status style="margin-top:6px;"></p>
          </div>
        </details>

        <section style="margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;">
          <h4 style="margin:0 0 8px;">📘 基础一般学生 · 四阶段 2 小时面授课阶梯讲义（含主题辐射词汇表 .docx）</h4>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${(data.lessonLadder || []).map(l => `<a class="v2-btn v2-btn-sm" href="/api/v1/english/lesson-handout-docx?stage=${l.stage}" target="_blank" rel="noopener">⬇️ 下载${esc(l.title.split('：')[0])}讲义 (.docx)</a>`).join('')}
          </div>
        </section>
      </section>`;

      host.querySelectorAll('[data-en-day-switch]').forEach(btn => btn.addEventListener('click', () => {
        renderPanel(host, { dayType: btn.dataset.enDaySwitch });
      }));
      host.querySelectorAll('[data-en-pick-v25]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enPickV25);
        const item = vocabList.find(x => x.index === idx);
        const fb = host.querySelector(`[data-en-fb-v25="${idx}"]`);
        if (fb && item) fb.textContent = btn.dataset.choice === item.correctChoice ? '✅ 掌握！' : `❌ 正解：${item.correctChoice}`;
      }));
      host.querySelectorAll('[data-en-pick-c10]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enPickC10);
        const item = (data.confusableDerived10 || []).find(x => x.index === idx);
        const fb = host.querySelector(`[data-en-fb-c10="${idx}"]`);
        if (fb && item) fb.textContent = `${btn.dataset.choice.toLowerCase() === item.answer.toLowerCase() ? '✅ 正确' : `❌ 正解：${item.answer}`} ｜ 口诀：${item.mnemonic}`;
      }));
      host.querySelectorAll('[data-en-toggle-hw]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enToggleHw);
        const wrap = host.querySelector(`[data-en-hw-wrap="${idx}"]`);
        if (!wrap) return;
        wrap.classList.toggle('hidden');
        if (!wrap.classList.contains('hidden') && !hwPads.has(idx) && window.MingshiHandwritingPad) {
          hwPads.set(idx, window.MingshiHandwritingPad.mount(wrap.querySelector('canvas')));
        }
      }));
      host.querySelectorAll('[data-en-grade-trans]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enGradeTrans);
        const item = (data.translation5 || []).find(x => x.index === idx);
        const input = host.querySelector(`[data-en-trans-input="${idx}"]`);
        const res = host.querySelector(`[data-en-trans-res="${idx}"]`);
        if (!item || !res) return;
        const graded = scoreTranslation(item, input?.value || '');
        res.innerHTML = `<strong>命中 ${graded.score} / ${graded.max} 个采分点</strong>（待补：${esc(graded.missed.join('、') || '无')}）<br>参考：${esc(item.reference)}`;
      }));
      host.querySelector('[data-en-submit-pack]')?.addEventListener('click', () => {
        let earned = 0;
        for (const u of (pack.passages || [])) {
          for (const q of (u.questions || [])) {
            const key = `${u.id}_${q.qNo}`;
            const val = u.sectionKey === 'grammar_cloze'
              ? String(host.querySelector(`input[data-enp-q="${key}"]`)?.value || '').trim().toLowerCase()
              : String(host.querySelector(`input[data-enp-q="${key}"]:checked`)?.value || '').trim().toUpperCase();
            if (u.sectionKey === 'grammar_cloze') {
              if (val && String(q.answer).split('/').map(s => s.trim().toLowerCase()).includes(val)) earned += q.score;
            } else if (val === String(q.answer).trim().toUpperCase()) {
              earned += q.score;
            }
          }
        }
        const status = host.querySelector('[data-en-pack-status]');
        if (status) status.textContent = `本日 ${pack.dayType} 包得分：${earned} / ${pack.totalScore} 分`;
      });
    }).catch(err => {
      if (host.isConnected) host.innerHTML = `<section class="v2-card"><p role="alert">${esc(err.message || '英语过关包加载失败')}</p></section>`;
    });
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.EnglishDailyPass = { render: renderPanel };
})();

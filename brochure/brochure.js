// 《九维学母题，胜过好老师》24 面出版级 A4 白皮书渲染引擎
// 清透浅天蓝 + 大字清晰流式排版（无天窗） + 520分体系 + 第24面《艺考生文化课作战指挥舱》

(() => {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 安全裁剪文本：绝不截断在 $...$ 或 $$...$$ 公式内部
  function safeBudgetText(raw, maxChars = 240) {
    const text = String(raw || '').replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
    if (text.length <= maxChars) return text;
    const countDollars = s => (s.match(/(?<!\\)\$/g) || []).length;
    let cut = maxChars;
    while (cut > 0 && countDollars(text.slice(0, cut)) % 2 !== 0) {
      cut -= 1;
    }
    if (cut === 0) {
      cut = maxChars;
      while (cut < text.length && countDollars(text.slice(0, cut)) % 2 !== 0) {
        cut += 1;
      }
      if (cut >= text.length) return text;
    }
    const slice = text.slice(0, cut);
    const punct = Math.max(slice.lastIndexOf('。'), slice.lastIndexOf('；'), slice.lastIndexOf('. '), slice.lastIndexOf('！'));
    if (punct >= Math.floor(cut * 0.55) && countDollars(slice.slice(0, punct + 1)) % 2 === 0) {
      return slice.slice(0, punct + 1);
    }
    return slice.trim() + '…';
  }

  function wrapPage(pageNum, kicker, title, rightPill, bodyHtml, extraClass = '') {
    const numStr = String(pageNum).padStart(2, '0');
    return `<section id="page-${pageNum}" class="a4-page brochure-page ${extraClass}" data-page="${pageNum}">
      <header class="page-head">
        <div class="ph-left">
          <span class="ph-kicker">${esc(kicker)}</span>
          <span class="ph-title">${esc(title)}</span>
        </div>
        <span class="ph-right">${esc(rightPill)}</span>
      </header>
      <div class="page-body">${bodyHtml}</div>
      <footer class="page-foot">
        <span>《九维学母题，胜过好老师》 · 冲刺 520 分靶向过关白皮书 · 百步亭现代城一区商铺 授课老师 18986280310</span>
        <span class="pf-num">P.${numStr} / 24</span>
      </footer>
    </section>`;
  }

  // 第 1 面（极简高级封面 · ≥45% 呼吸留白 · 4 大舒展核心视觉模块）
  function renderPage1Cover() {
    return `<section id="page-1" class="a4-page brochure-page is-cover" data-page="1">
      <div class="cover-min-frame">
        <div class="cover-min-badge">艺考生文化课冲刺 520 分靶向过关白皮书</div>

        <div class="cover-min-hero">
          <h1 class="cover-min-title">
            <span class="sky">九维学母题</span>，胜过好老师
          </h1>
          <div class="cover-min-divider" aria-hidden="true"></div>
          <p class="cover-min-sub">
            不搞大水漫灌 · 2,467 考点红绿灯靶向消灯 · 让每一分努力都看得见涨分
          </p>
        </div>

        <div class="cover-min-pillars">
          <div class="cover-min-pillar">
            <div class="cover-min-icon">✨</div>
            <div class="cover-min-ptitle">九维深拆解</div>
            <div class="cover-min-pdesc">零基础也能推懂真题</div>
          </div>
          <div class="cover-min-pillar">
            <div class="cover-min-icon">🎯</div>
            <div class="cover-min-ptitle">考点靶向消灯</div>
            <div class="cover-min-pdesc">只攻红灯盲区不陪跑</div>
          </div>
          <div class="cover-min-pillar">
            <div class="cover-min-icon">📱</div>
            <div class="cover-min-ptitle">家长实时看</div>
            <div class="cover-min-pdesc">每日涨分进度全透明</div>
          </div>
        </div>

        <div class="cover-min-footer">
          学习规划管理中心 荣誉出品 ｜ 百步亭现代城一区商铺
        </div>
      </div>
    </section>`;
  }

  // 第 2 面（冲刺 520 分 · 六科目标分数拆解与必过关考点总控表）
  function renderPage2Target520() {
    const breakdown = [
      ['语文', '150分', '105 分', '82 分（实用阅读+默写+作文47分）', '冷僻古文实词微难推断', '死磕名篇默写零失误+病句口诀+议论文模板'],
      ['数学', '150分', '85 分', '62 分（单选前6+多选前2+填空前2）', '导数与圆锥曲线压轴末问', '拿下三角/数列/立几/概率前两问，果断砍掉末问'],
      ['英语', '150分', '105 分', '78 分（阅读A/B+七选五+语法填空）', 'C/D篇高难推理+读后续写末档', '高频1,200词群+长难句剥主干+应用文模板背写'],
      ['政治', '100分', '75 分', '44 分（12道选择题精准排雷）', '偏僻冷门时政综合推断', '教材页码溯源+“主体+原理+材料词”模板套写'],
      ['历史', '100分', '75 分', '42 分（通史时空定位选择题）', '超纲史观辨析干扰选项', '中外通史时间轴消灯+材料题分号逐层迁移摘抄'],
      ['地理', '100分', '75 分', '40 分（区域定位+主干选择题）', '极端微观地貌定量反演', '自然/人文地理过程因果链 A→B→C 标准采分术语'],
      ['合计', '750分', '520 分', '基础与中档稳拿 348+ 基本盘', '战略舍弃 230 分低效难题', '80%时间死磕必过关节点，红灯清零即稳上 520！']
    ];

    const subModules = [
      ['数学 · 520 必消灯模块', '集合逻辑复数（送分） · 函数单调极值 · 三角解三角形 · 等差等比数列 · 空间平行垂直 · 概率统计基础。'],
      ['英语 · 520 必消灯模块', '高频 1,200 核心词群 · 三大从句长难句 · 阅读 A/B 细节定位 · 七选五衔接逻辑 · 语法填空与书面表达模板。'],
      ['语文 · 520 必消灯模块', '信息类阅读排雷 · 64 篇古诗文难字零错默写 · 古诗炼字三段式 · 病句六大结构 · 议论文五段三论立意框架。'],
      ['政治 · 520 必消灯模块', '经济与中特主干 · 基层自治与法治政府主体清单 · 哲学矛盾/实践高频原理 · 时政热词与大题踩分规范术语。'],
      ['历史 · 520 必消灯模块', '中外通史 48 条核心时间轴坐标 · 制度变革（选必1）· 经济生活（选必2）· 材料大题“原因/举措/影响”套词。'],
      ['地理 · 520 必消灯模块', '经纬网与气候定位 · 大气受热与水循环因果链 · 外力地貌演化 · 农业/工业/城镇化区位分析标准踩分动词。']
    ];

    const body = `
      <div class="lead-banner">
        <h2>冲刺 520 分 · 六科目标分数拆解与必过关考点总控表</h2>
        <p>冲刺 520 分不是每科都奔满分死拼，而是按投入产出比精准取舍：守住选填与中档必拿分、砍掉高难压轴末问，把时间全砸在能转成绿灯的考点上。</p>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">一、520 分目标 · 六科分数逆向拆解总表（语数外 315 分 + 政史地 205 分）</h3>
        <table class="b-table">
          <thead>
            <tr>
              <th style="width:9%;">学科</th>
              <th style="width:10%;">满分</th>
              <th style="width:11%;">520目标</th>
              <th style="width:25%;">必拿基础与中档分盘</th>
              <th style="width:18%;">战略舍弃题型</th>
              <th style="width:27%;">520分靶向核心打法</th>
            </tr>
          </thead>
          <tbody>
            ${breakdown.map((row, idx) => `
              <tr style="${idx === breakdown.length - 1 ? 'font-weight:800; background:#EBF5FF;' : ''}">
                <td><strong>${esc(row[0])}</strong></td>
                <td>${esc(row[1])}</td>
                <td style="color:var(--sky-deep); font-weight:800;">${esc(row[2])}</td>
                <td>${esc(row[3])}</td>
                <td style="color:var(--muted);">${esc(row[4])}</td>
                <td>${esc(row[5])}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">二、520 分等级 · 六科必须 100% 过关核心考点清单</h3>
        <div class="grid-2" style="gap:6px;">
          ${subModules.map(m => `
            <div style="background:#FFFFFF; border:1px solid #C8E1FB; border-radius:6px; padding:5.5px 8px; font-size:9.5pt; line-height:1.42;">
              <strong style="color:var(--ink); display:block; margin-bottom:1.5px;">📌 ${esc(m[0])}</strong>
              <span>${esc(m[1])}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">📲 三色消灯家长手机端实时透明管控机制</h3>
        <div style="font-size:10pt; line-height:1.48;">
          以上所有 520 分必过关考点全部录入系统，用 <strong style="color:var(--red);">🔴 红灯（失分卡点）</strong>、<strong style="color:var(--gold-accent);">🟡 黄灯（待巩固）</strong>、<strong style="color:var(--green);">🟢 绿灯（已过关）</strong> 实时标记。每一盏灯熄灭都对应预期总分上涨，且<strong>家长手机端实时同步可查看</strong>：今天灭了几盏红灯、还剩多少考点、距离 520 分还差几分，全程告别黑盒焦虑！
        </div>
      </div>
    `;
    return wrapPage(2, 'PART 01 · 520分总控表', '冲刺 520 分六科目标拆解与必过关考点清单', '520 分作战总图', body, 'is-editorial is-p2-compact');
  }

  // 第 3~6 面：数学 4 整面九维实录
  function renderMathSamplePage(sample) {
    const q = sample.item;
    const ms = q.mathStudy || {};
    const dim1 = ms.dim1_prerequisites || {};
    const dim2 = ms.dim2_decoding || {};
    const dim3 = ms.dim3_motherModel || {};
    const dim4 = ms.dim4_multiSolution || {};
    const dim5 = ms.dim5_standardSolution || {};
    const dim6 = ms.dim6_trapsAndChecks || {};
    const dim7 = ms.dim7_literacyAndTrend || {};
    const dim8 = ms.dim8_graphAndVariants || {};
    const dim9 = ms.dim9_masterNote || {};

    const formulas = (dim1.formulas || []).slice(0, 2);
    const deriv = (dim1.derivations || [])[0];
    const decItems = (dim2.items || []).slice(0, 2);
    const steps = (dim5.steps || []).slice(0, 3);
    const traps = (dim6.traps || []).slice(0, 2);
    const variant = dim8.variantQuestion || null;
    const optsHtml = Array.isArray(q.options) && q.options.length
      ? `<div class="en-opts-grid">${q.options.map(o => `<div>${esc(o)}</div>`).join('')}</div>`
      : '';
    const svgSnippet = (dim5.diagramSvg && dim5.diagramSvg.length < 3600)
      ? `<div class="math-inline-svg">${dim5.diagramSvg}</div>`
      : '';

    const body = `
      <div class="stem-box">
        <div class="stem-meta">
          <span class="m-pill">${esc(q.questionType || '真题母题')}</span>
          <span class="m-pill is-gold">难度：${esc(q.difficulty || '中等')}</span>
          <span class="m-pill is-teal">${esc(ms.primaryNode?.chapterTitle || q.chapterTitle || '520分核心专题')}</span>
          <strong style="font-size:9.8pt; color:var(--ink);">${esc(dim3.modelName || '')}</strong>
        </div>
        ${svgSnippet}
        <div><strong>【1·原题重现】</strong>${esc(q.stem)}</div>
        ${optsHtml}
        <div style="margin-top:3px; color:var(--green);"><strong>【标准答案】</strong>${esc(safeBudgetText(q.answer, 145))}</div>
      </div>

      <div class="grid-2">
        <div class="b-card is-sky">
          <h3 class="b-card-title">【2·考点溯源】&amp;【3·零基础公式推导】</h3>
          <div style="font-size:9pt; color:var(--muted);"><strong>教材定位：</strong>${esc(safeBudgetText(dim1.textbookRef, 78))}</div>
          ${formulas.map(f => `<div><strong>${esc(f.name)}：</strong>${esc(f.formula)} <span style="color:var(--muted);">（${esc(safeBudgetText(f.whenToUse, 48))}）</span></div>`).join('')}
          ${deriv ? `<div style="background:#fff; padding:4.5px 7px; border-radius:6px; border:1px solid #C8E1FB;"><strong>推导拆解：</strong>${esc(safeBudgetText(deriv.explanation, 112))}</div>` : ''}
        </div>
        <div class="b-card is-gold">
          <h3 class="b-card-title">【4·条件翻译】&amp;【5·破题口诀】</h3>
          ${decItems.map(it => `<div>• <strong>“${esc(safeBudgetText(it.condition, 32))}”</strong> → ${esc(safeBudgetText(it.translation, 64))}</div>`).join('')}
          <div style="background:#FFF; border:1px solid #FCD34D; border-radius:6px; padding:4.5px 7px;">
            <strong style="color:#92400E;">💡 母题口诀：</strong>${esc(dim3.mnemonic || dim6.examChecklistMnemonic || '审清条件定模型，求完结果回代检验')}
          </div>
          ${dim4.shortcutMethod?.fastPath ? `<div style="font-size:9pt;"><strong>⚡ 快捷视角：</strong>${esc(safeBudgetText(dim4.shortcutMethod.fastPath, 76))}</div>` : ''}
        </div>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">【6·标准分步阅卷解答】（每步对齐 520 分采分点）</h3>
        ${steps.map((st, idx) => `
          <div style="background:#F5FAFF; border-left:3.5px solid var(--sky-accent); padding:3.5px 7px; border-radius:5px;">
            <strong style="color:var(--sky-deep);">${esc(st.partLabel || `第${idx + 1}步`)} · ${esc(st.stepTitle || '')}：</strong>${esc(safeBudgetText(st.content, 106))}
          </div>
        `).join('')}
      </div>

      <div class="grid-2">
        <div class="b-card is-red">
          <h3 class="b-card-title">【7·命题陷阱与自检排雷】</h3>
          ${traps.map(tr => `<div><strong>❌ ${esc(tr.trapTitle)}：</strong>${esc(safeBudgetText(tr.wrongReason, 46))} ｜ <strong>✅ 自检：</strong>${esc(safeBudgetText(tr.selfCheckAction, 44))}</div>`).join('')}
          ${dim7.gaokaoTrend ? `<div style="font-size:8.6pt;"><strong>📈 趋势：</strong>${esc(safeBudgetText(dim7.gaokaoTrend, 60))}</div>` : ''}
        </div>
        <div class="b-card is-teal">
          <h3 class="b-card-title">【8·同类母题变式与消灯验收】</h3>
          ${variant ? `
            <div><strong>【变式实战】</strong>${esc(safeBudgetText(variant.stem, 96))}</div>
            <div><strong>答案：</strong>${esc(safeBudgetText(variant.answer, 76))} ｜ <strong>验收：</strong>3分钟全对转绿灯</div>
          ` : `<div>独立重做同类变式 2 题 100% 正确即可点亮绿灯。</div>`}
        </div>
      </div>

      <div class="master-note-box">
        <strong>【9·消灯微笔记 · ${esc(dim9.noteTitle || '核心总结')}】：</strong>
        ${esc(safeBudgetText(dim9.coreModel, 48))} ｜ <strong>必背式：</strong>${esc(safeBudgetText(dim9.goldenFormulas, 66))} ｜ <strong>避坑口诀：</strong>${esc(dim9.pitfallMnemonic || dim6.examChecklistMnemonic || '')}
      </div>
    `;
    return wrapPage(sample.page, 'PART 02 · 数学九维实录', sample.pageTitle, sample.badge, body, 'is-sample-page');
  }

  // 第 7~9 面：英语 3 整面五维实录
  function renderEnglishSamplePage(sample) {
    const q = sample.item;
    const es = q.enStudy || {};
    const meta = es.meta || {};
    const pairs = (es.paragraphPairs || []).slice(0, 2);
    const vocabs = (es.vocabHandout || []).slice(0, 4);
    const longSents = (es.longSentences || []).slice(0, 2);
    const qAnas = (es.questionAnalyses || []).slice(0, 3);

    const stemPreview = safeBudgetText(String(q.stem || '').replace(/^\s*(?:阅读下列短文|阅读下面短文)[^。]*。\s*/, ''), 290);

    const body = `
      <div class="stem-box">
        <div class="stem-meta">
          <span class="m-pill">${esc(meta.category || q.questionType || '高考英语真题')}</span>
          <span class="m-pill is-gold">${esc(meta.year || '真题')} · ${esc(meta.paperType || '新高考卷')}</span>
          <span class="m-pill is-teal">520分体系 · 英语105分必拿语篇</span>
        </div>
        <div><strong>【真题语篇与设问精粹】</strong>${esc(stemPreview)}</div>
        ${pairs.length ? `
          <div style="margin-top:3px; padding-top:3px; border-top:1px dashed #B8D8FA; font-size:8.8pt;">
            <strong>【双语精读】</strong>${pairs.slice(0, 1).map(p => `${esc(safeBudgetText(p.en, 88))}（译：${esc(safeBudgetText(p.cn, 74))}）`).join('')}
          </div>
        ` : ''}
      </div>

      <div class="b-card">
        <h3 class="b-card-title">① 高考高频词汇六维精讲表（词性 · 词族 · 近义 · 易混）</h3>
        <table class="b-table">
          <thead>
            <tr><th style="width:17%;">核心词</th><th style="width:28%;">音标与释义</th><th style="width:29%;">词族 / 近义辨析</th><th style="width:26%;">构词法 / 易混提示</th></tr>
          </thead>
          <tbody>
            ${vocabs.map(v => `
              <tr>
                <td><strong>${esc(v.word)}</strong></td>
                <td>${esc(safeBudgetText(v.phoneticPosMeaning, 40))}</td>
                <td>${esc(safeBudgetText([v.wordFamily, v.synonyms].filter(Boolean).join(' ｜ '), 40))}</td>
                <td>${esc(safeBudgetText(v.confusable || v.etymology || '', 38))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">② 长难句结构外科手术级拆解（抓主干 → 剥修饰 → 译句意）</h3>
        <div class="grid-2" style="gap:7px;">
          ${longSents.map((ls, idx) => `
            <div style="background:#fff; border:1px solid #C8E1FB; border-radius:6px; padding:5px 7px; font-size:8.8pt;">
              <div><strong>长难句 ${idx + 1}：</strong>${esc(safeBudgetText(ls.sentence, 84))}</div>
              <div style="color:var(--sky-deep); margin-top:2px;"><strong>▶ 主干：</strong>${esc(safeBudgetText(ls.trunk, 58))}</div>
              <div style="color:var(--teal-accent);"><strong>▶ 修饰：</strong>${esc(safeBudgetText(ls.modifiers || ls.grammarTip, 54))}</div>
              <div style="color:var(--muted);"><strong>▶ 译文：</strong>${esc(safeBudgetText(ls.translation, 66))}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">③ 选项排除逻辑与高考命题陷阱逐题拆解</h3>
        ${qAnas.map(qa => `
          <div style="background:#fff; border-left:3.5px solid #D97706; padding:3.5px 7px; border-radius:5px; font-size:8.9pt;">
            <strong>第 ${esc(qa.no || '')} 题（答案：${esc(qa.answer || '')}）：</strong>
            ${esc(safeBudgetText(qa.analysis, 96))}
            ${qa.distractors ? `<span style="color:var(--red);"> ｜ <strong>排雷：</strong>${esc(safeBudgetText(qa.distractors, 68))}</span>` : ''}
          </div>
        `).join('')}
      </div>

      <div class="master-note-box">
        <strong>🎯 520分英语消灯标准：</strong>
        本篇核心词（${vocabs.slice(0, 4).map(v => esc(v.word)).join(' / ')}）自动生成次日早间挖空默写，长难句拆主干独立译对 + 正确率 ≥ 85% 即点亮绿灯！
      </div>
    `;
    return wrapPage(sample.page, 'PART 02 · 英语五维实录', sample.pageTitle, sample.badge, body, 'is-sample-page');
  }

  // 第 10~11 面：历史 2 整面六维实录
  function renderHistorySamplePage(sample) {
    const q = sample.item;
    const hs = q.histStudy || {};
    const steps = hs.thinkingSteps || {};
    const core = hs.coreOverview || {};
    const trace = hs.textbookTrace || {};
    const tls = (hs.timeline || []).slice(0, 4);
    const notes = (hs.stickyNotes || []).slice(0, 2);
    const optsHtml = Array.isArray(q.options) && q.options.length
      ? `<div class="en-opts-grid">${q.options.map(o => `<div>${esc(o)}</div>`).join('')}</div>`
      : '';

    const body = `
      <div class="stem-box">
        <div class="stem-meta">
          <span class="m-pill">${esc(q.questionType || '历史真题')}</span>
          <span class="m-pill is-gold">思维定型：${esc(hs.reasoningType || '时空+事件双维推理')}</span>
          <span class="m-pill is-teal">${esc(trace.book || '统编版高中历史')}</span>
        </div>
        <div><strong>【真题重现】</strong>${esc(safeBudgetText(q.stem, 225))}</div>
        ${optsHtml}
        <div style="margin-top:2.5px; color:var(--green);"><strong>【标准答案】</strong>${esc(safeBudgetText(q.answer, 145))}</div>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">① 统编版人教教材精准页码溯源 &amp; 横向时空坐标系</h3>
        <div>
          <strong>教材定位：</strong>${esc(trace.book || '')} · ${esc(trace.unit || '')} · ${esc(trace.lesson || '')}（<strong style="color:var(--red);">${esc(trace.approxPage || '教材核心页')}</strong>）
          ${trace.quote ? `<div style="margin-top:2.5px; background:#fff; padding:4px 7px; border-radius:5px; border:1px solid #C8E1FB;"><strong>📜 教材原句：</strong>“${esc(safeBudgetText(trace.quote, 95))}”</div>` : ''}
        </div>
        <div class="timeline-row">
          ${tls.map(t => `
            <div class="tl-item">
              <div class="tl-year">${esc(t.year)}</div>
              <div><strong>${esc(safeBudgetText(t.event, 20))}</strong></div>
              <div style="color:var(--muted);">${esc(safeBudgetText(t.significance, 30))}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="b-card is-teal">
        <h3 class="b-card-title">② 核心历史术语与四维全景综述</h3>
        <div class="grid-2" style="gap:6px;">
          <div style="background:#fff; padding:4.5px 7px; border-radius:6px; border:1px solid var(--teal-border);"><strong>• 时代背景：</strong>${esc(safeBudgetText(core.background, 72))}</div>
          <div style="background:#fff; padding:4.5px 7px; border-radius:6px; border:1px solid var(--teal-border);"><strong>• 主导机构：</strong>${esc(safeBudgetText(core.figures, 64))}</div>
          <div style="background:#fff; padding:4.5px 7px; border-radius:6px; border:1px solid var(--teal-border);"><strong>• 核心举措：</strong>${esc(safeBudgetText(core.measures, 72))}</div>
          <div style="background:#fff; padding:4.5px 7px; border-radius:6px; border:1px solid var(--teal-border);"><strong>• 历史影响：</strong>${esc(safeBudgetText(core.impact, 72))}</div>
        </div>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">③ 三步破题推理链与逐项排雷 / 材料大题模板</h3>
        <div><strong>第一步·抓题眼：</strong>${esc(safeBudgetText(steps.step1Clues, 85))}</div>
        <div><strong>第二步·联时代：</strong>${esc(safeBudgetText(steps.step2Era, 85))}</div>
        <div style="background:#fff; border:1px solid #FCD34D; padding:4px 7px; border-radius:5px;">
          <strong>第三步·逐项排雷 / 踩分点：</strong>${esc(safeBudgetText(steps.step3Options, 175))}
        </div>
      </div>

      <div class="master-note-box">
        <strong>🚧 520分历史避坑便利贴：</strong>
        ${notes.map(n => `<strong>【${esc(n.title)}】</strong>${esc(safeBudgetText(n.content, 88))}`).join(' ｜ ') || '紧扣时间坐标与阶层属性，严防历史时间错位与偷换因果。'}
      </div>
    `;
    return wrapPage(sample.page, 'PART 02 · 历史六维实录', sample.pageTitle, sample.badge, body, 'is-sample-page');
  }

  function extractBracketSections(text) {
    const out = {};
    const re = /【([^】]+)】([\s\S]*?)(?=【|$)/g;
    let m;
    while ((m = re.exec(String(text || ''))) !== null) {
      out[m[1].trim()] = m[2].trim();
    }
    return out;
  }

  // 第 12~13 面：地理 2 整面多维实录
  function renderGeoSamplePage(sample) {
    const q = sample.item;
    const secs = extractBracketSections(q.analysis || '');
    const keys = Object.keys(secs);
    const sRegion = secs['区域定位与空间尺度'] || secs[keys[0]] || '';
    const sDecode = secs['图文信息解码（审题破局点）'] || secs[keys[1]] || '';
    const sChain = secs['地理过程与因果链推演（综合思维）'] || secs[keys[2]] || '';
    const sScore = secs['评分细则拆解与踩点诊断'] || secs[keys[3]] || '';
    const sBook = secs['人教版高中地理教材溯源'] || secs[keys[4]] || '';
    const sExtend = secs['高考名师延展与思维升华'] || secs[keys[5]] || '';
    const chainParts = sChain.split(/[。；]/).filter(x => x.trim().length > 8).slice(0, 3);

    const body = `
      <div class="stem-box">
        <div class="stem-meta">
          <span class="m-pill">${esc(q.questionType || '地理综合题')}</span>
          <span class="m-pill is-gold">难度：${esc(q.difficulty || '基础')} · 520必抢分</span>
          <span class="m-pill is-teal">${sample.page === 12 ? '自然地理过程与生态专题' : '人文地理城镇与区位专题'}</span>
        </div>
        <div><strong>【真题重现】</strong>${esc(safeBudgetText(q.stem, 315))}</div>
        <div style="margin-top:3.5px; color:var(--green);"><strong>【参考答案与采分点】</strong>${esc(safeBudgetText(q.answer, 240))}</div>
      </div>

      <div class="grid-2">
        <div class="b-card is-sky">
          <h3 class="b-card-title">① 区域定位与空间尺度切换</h3>
          <div>${esc(safeBudgetText(sRegion, 165))}</div>
        </div>
        <div class="b-card is-gold">
          <h3 class="b-card-title">② 图文信息解码（审题破局点）</h3>
          <div>${esc(safeBudgetText(sDecode, 165))}</div>
        </div>
      </div>

      <div class="b-card is-teal">
        <h3 class="b-card-title">③ 地理过程综合思维因果推理链（A → B → C）</h3>
        <div class="chain-flow">
          ${chainParts.map((cp, idx) => `
            <div class="chain-step">
              <strong style="color:var(--sky-deep);">环节 ${String.fromCharCode(65 + idx)}</strong><br>
              ${esc(safeBudgetText(cp, 90))}
            </div>
            ${idx < chainParts.length - 1 ? '<div class="chain-arrow">→</div>' : ''}
          `).join('')}
        </div>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">④ 高考评分细则拆解与常见审题盲区排雷（冲刺 75 分核心）</h3>
        <div>${esc(safeBudgetText(sScore, 245))}</div>
      </div>

      <div class="grid-2">
        <div class="b-card is-sky">
          <h3 class="b-card-title">⑤ 人教版地理教材精准溯源</h3>
          <div>${esc(safeBudgetText(sBook, 145))}</div>
        </div>
        <div class="master-note-box">
          <strong>🌟 高考名师答题规范术语与避坑：</strong><br>
          ${esc(safeBudgetText(sExtend || '作答必须落实到“空间载体 + 自然/人文因子 + 具体过程动词”，切忌空背套话漏掉中间推导。', 145))}
        </div>
      </div>
    `;
    return wrapPage(sample.page, 'PART 02 · 地理多维实录', sample.pageTitle, sample.badge, body, sample.page === 13 ? 'is-sample-page is-roomy-sample' : 'is-sample-page');
  }

  // 第 14~15 面：政治 2 整面五维实录
  function renderPoliticsSamplePage(sample) {
    const q = sample.item;
    const ps = q.politicsStudy || {};
    const pb = ps.problemBreaking || {};
    const trace = ps.textbookTrace || {};
    const dd = ps.deepDerivation || {};
    const optAnas = (dd.optionAnalysis || []).slice(0, 4);
    const scorings = (dd.scoringPoints || []).slice(0, 3);
    const confusables = (ps.confusableAndRelated || []).slice(0, 2);
    const recits = (ps.recitationSummary || []).slice(0, 2);
    const optsHtml = Array.isArray(q.options) && q.options.length
      ? `<div class="en-opts-grid">${q.options.map(o => `<div>${esc(o)}</div>`).join('')}</div>`
      : '';

    const body = `
      <div class="stem-box">
        <div class="stem-meta">
          <span class="m-pill">${esc(q.questionType || '政治真题')}</span>
          <span class="m-pill is-gold">${esc(pb.module || trace.book || '统编版高中政治')}</span>
          <span class="m-pill is-teal">520分必抢：${esc(pb.questionCategory || '高频母题')}</span>
        </div>
        <div><strong>【真题重现】</strong>${esc(safeBudgetText(q.stem, 275))}</div>
        ${optsHtml}
        <div style="margin-top:3.5px; color:var(--green);"><strong>【标准答案】</strong>${esc(safeBudgetText(q.answer, 210))}</div>
      </div>

      <div class="grid-2">
        <div class="b-card is-sky">
          <h3 class="b-card-title">① 统编版政治教材精准页码溯源</h3>
          <div><strong>教材章节：</strong>${esc(trace.book || '')} · ${esc(trace.unit || '')} · ${esc(trace.lesson || '')}（<strong style="color:var(--red);">${esc(trace.approxPage || '教材核心页')}</strong>）</div>
          <div><strong>主干原理：</strong>${esc(safeBudgetText(trace.corePrinciples, 130))}</div>
        </div>
        <div class="b-card is-gold">
          <h3 class="b-card-title">② 设问主体锁定与材料线索提取</h3>
          <div><strong>行为主体：</strong>${esc(pb.coreSubject || '')}</div>
          <div><strong>材料映射：</strong>${esc(safeBudgetText(pb.materialClues, 135))}</div>
        </div>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">${dd.isSubjective ? '③ 主观大题采分点拆解（原理 + 材料精准结合）' : '③ 逐项排雷：四选项与教材原理精准对照'}</h3>
        ${optAnas.length ? optAnas.map(oa => `
          <div style="background:#F5FAFF; padding:4px 8px; border-radius:5px; border-left:3.5px solid ${oa.isCorrect ? 'var(--green)' : 'var(--red)'}; font-size:9.2pt;">
            <strong>${esc(oa.optionLabel)} 项（${oa.isCorrect ? '✅ 正确' : '❌ 排除'}）：</strong>${esc(safeBudgetText(oa.reason, 120))}
          </div>
        `).join('') : scorings.map(sp => `
          <div style="background:#F5FAFF; padding:4.5px 8px; border-radius:5px; border-left:3.5px solid var(--sky-accent); font-size:9.2pt;">
            <strong>${esc(sp.pointTitle)}：</strong><span style="color:var(--sky-deep);">【原理】${esc(safeBudgetText(sp.principle, 70))}</span> ｜ 【结合材料】${esc(safeBudgetText(sp.materialAnalysis, 76))}
          </div>
        `).join('')}
      </div>

      <div class="grid-2">
        <div class="b-card is-red">
          <h3 class="b-card-title">④ 高频易混易错概念辨析排雷</h3>
          ${confusables.map(c => `<div><strong>• ${esc(c.title)}：</strong>${esc(safeBudgetText(c.distinction, 98))}</div>`).join('')}
        </div>
        <div class="master-note-box">
          <strong>📌 高频背诵金句与时政标准模板：</strong><br>
          ${esc(safeBudgetText(dd.templateAndHotspot || recits.map(r => `${r.title}：${r.content}`).join('；'), 155))}
        </div>
      </div>
      ${(!dd.isSubjective && recits.length) ? `
        <div class="b-card is-teal">
          <h3 class="b-card-title">⑤ 冲刺 75 分必背条款联动卡（次日早晚自动挖空抽背）</h3>
          ${recits.map(r => `<div><strong>• ${esc(r.title)}：</strong>${esc(safeBudgetText(r.content, 130))}</div>`).join('')}
        </div>
      ` : ''}
    `;
    return wrapPage(sample.page, 'PART 02 · 政治五维实录', sample.pageTitle, sample.badge, body, 'is-sample-page');
  }

  // 第 16 面：语文 1 整面多维精讲实录
  function renderChineseSamplePage(sample) {
    const q1 = sample.item;
    const q2 = sample.extraItem || null;
    const body = `
      <div class="stem-box">
        <div class="stem-meta">
          <span class="m-pill">古诗词鉴赏双题联讲</span>
          <span class="m-pill is-gold">520分体系 · 语文105分核心板块</span>
          <span class="m-pill is-teal">意象 · 炼字 · 典故逻辑排雷</span>
        </div>
        <div><strong>【真题原文】</strong>${esc(q1.stem)}</div>
        <div style="margin-top:4px; background:#F4F9FF; border:1px solid #C8E1FB; border-radius:6px; padding:5px 8px;">
          <div><strong>【问题一 · 选择排雷】</strong>${q2 ? esc(safeBudgetText(q2.stem.split('\n').slice(-1)[0], 85)) : '下列对这首诗的理解和赏析，不正确的一项是（ ）'} （<strong style="color:var(--green);">答案：${esc(q2?.answer || 'C')}</strong>）</div>
          <div><strong>【问题二 · 炼字大题】</strong>请简要赏析颈联“野桥柳线斜风软，曲槛花光夕照低”中“软”“低”二字的艺术效果。</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="b-card is-sky">
          <h3 class="b-card-title">① 审题破题双抓手</h3>
          <ul class="dim-list">
            <li><strong>选择抓因果与典故体量：</strong>“□同斥鷃一枝栖”，斥鷃为小鸟栖一枝，绝非《逍遥游》之大鹏，强推因果必错。</li>
            <li><strong>炼字抓三步踩点：</strong>释字义（春风轻柔、夕阳低垂）→ 绘画面（江畔柳丝晚照）→ 悟心境（宁静恬淡雅集之乐）。</li>
          </ul>
        </div>
        <div class="b-card is-teal">
          <h3 class="b-card-title">② 高考阅卷逐条踩分拆解</h3>
          <div style="background:#fff; padding:4.5px 7px; border-radius:5px; border:1px solid var(--teal-border);">
            <strong>【问题一排雷】</strong>${esc(safeBudgetText(q2?.analysis || '', 175))}
          </div>
          <div style="background:#fff; padding:4.5px 7px; border-radius:5px; border:1px solid var(--teal-border);">
            <strong>【问题二答案】</strong>${esc(q1.answer || '')}
          </div>
        </div>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">③ 语文冲刺 105 分四大核心题型万能规范框架（照套直接踩分）</h3>
        <div class="grid-2" style="gap:8px;">
          <div style="background:#fff; padding:7px 9px; border-radius:6px; border:1px solid #FCD34D;">
            <strong>📌 古诗炼字三段式：</strong>1. 释字义（点明修辞/词性活用）；2. 绘画面（结合意象还原视听画境）；3. 悟情感（营造……意境，表达……心境）。
          </div>
          <div style="background:#fff; padding:7px 9px; border-radius:6px; border:1px solid #FCD34D;">
            <strong>📌 现代文作用四维：</strong>1. 内容层（人物景物特征）；2. 结构层（承上启下/铺垫照应）；3. 手法层（比喻/对比效果）；4. 主旨深化层。
          </div>
          <div style="background:#fff; padding:7px 9px; border-radius:6px; border:1px solid #FCD34D;">
            <strong>📌 病句速查口诀：</strong>见“经过…使…”查主语残缺；见“能否/是否”查两面对一面；见“约/左右/近”查语义重复；见“解决…面貌”查搭配不当。
          </div>
          <div style="background:#fff; padding:7px 9px; border-radius:6px; border:1px solid #FCD34D;">
            <strong>📌 议论文五段三论（保47+）：</strong>开头材料引出中心论点 → 主体三段（分论点+事例/名言+因果分析+回扣中心）→ 结尾联系青年收束升华。
          </div>
        </div>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">④ 语文名句默写 + 语病实战防坑速览表（稳拿语基 20+ 满分）</h3>
        <div class="grid-2" style="gap:8px; font-size:9.6pt;">
          <div><strong>• 易错难字精准盯防：</strong>《赤壁赋》“余音袅袅，不绝如缕”、《次北固山下》“海日生残夜”、《蜀道难》“喧豗 / 砯崖 / 万壑雷”。</div>
          <div><strong>• 选择题四大干扰套路：</strong>无中生有、曲解文意、强加因果（如本题把大鹏强安到“一枝”上）、以偏概全，逐句回原文比对主谓宾！</div>
        </div>
      </div>

      <div class="master-note-box">
        <strong>🚨 语文冲击 105 分严防三大丢分雷区：</strong>
        ① 赏析题只贴“生动形象”标签不译诗句画面（直接扣一半）；② 漏掉主旨情感词；③ 64 篇古诗文易错难字错一字整空 0 分，务必日日挖空默写！
      </div>
    `;
    return wrapPage(sample.page, 'PART 02 · 语文多维实录', sample.pageTitle, sample.badge, body, 'is-sample-page is-chinese-page');
  }

  // 第 17 面（全周期学习资产账本 —— 家长端实时透明看板）
  function renderPage17ParentLedger() {
    const body = `
      <div class="lead-banner">
        <h2>全周期学习资产账本 —— 家长端实时透明看板</h2>
        <p>既给学生看今天要灭哪几盏红灯，又给家长看交的每一分学费变成了多少颗绿灯！打开 mrxu.uk 实时掌控距离 520 分还差几分。</p>
      </div>

      <div class="grid-4">
        <div class="b-card is-sky" style="text-align:center;">
          <div style="font-size:10pt; color:var(--muted);">入学摸底起跑分</div>
          <strong style="font-size:20pt; color:var(--ink);">390 分</strong>
        </div>
        <div class="b-card is-green" style="text-align:center;">
          <div style="font-size:10pt; color:var(--muted);">当前动态预测分</div>
          <strong style="font-size:20pt; color:var(--green);">492 分 ↑</strong>
        </div>
        <div class="b-card is-gold" style="text-align:center;">
          <div style="font-size:10pt; color:var(--muted);">冲刺目标总分</div>
          <strong style="font-size:20pt; color:var(--gold-accent);">520 分</strong>
        </div>
        <div class="b-card is-teal" style="text-align:center;">
          <div style="font-size:10pt; color:var(--muted);">累计点亮绿灯</div>
          <strong style="font-size:18pt; color:var(--teal-accent);">1,846 / 2,467</strong>
        </div>
      </div>

      <div class="grid-2">
        <div class="b-card">
          <h3 class="b-card-title">📈 预期总分向 520 分攀升轨迹</h3>
          <svg viewBox="0 0 360 175" style="width:100%; height:auto; background:#F7FBFF; border:1px solid #C8E1FB; border-radius:7px;">
            <line x1="40" y1="18" x2="40" y2="140" stroke="#94A3B8" stroke-width="1.2"/>
            <line x1="40" y1="140" x2="342" y2="140" stroke="#94A3B8" stroke-width="1.2"/>
            <line x1="40" y1="30" x2="342" y2="30" stroke="#1677FF" stroke-width="1.5" stroke-dasharray="5 3"/>
            <text x="225" y="24" font-size="10.5" fill="#0958D9" font-weight="800">冲刺目标线 520分</text>
            <polyline fill="none" stroke="#1677FF" stroke-width="3.5" points="52,124 114,100 176,75 240,50 308,33"/>
            <circle cx="52" cy="124" r="5" fill="#0F294A"/><text x="42" y="114" font-size="10" fill="#0F294A" font-weight="800">390</text>
            <circle cx="114" cy="100" r="5" fill="#0F294A"/><text x="104" y="90" font-size="10" fill="#0F294A" font-weight="800">424</text>
            <circle cx="176" cy="75" r="5" fill="#1677FF"/><text x="166" y="65" font-size="10" fill="#1677FF" font-weight="800">458</text>
            <circle cx="240" cy="50" r="5" fill="#0F766E"/><text x="230" y="40" font-size="10" fill="#0F766E" font-weight="800">492</text>
            <circle cx="308" cy="33" r="5" fill="#15803D"/><text x="292" y="25" font-size="10" fill="#15803D" font-weight="800">520+</text>
            <text x="40" y="158" font-size="9.5" fill="#475E78">第1周</text>
            <text x="102" y="158" font-size="9.5" fill="#475E78">第4周</text>
            <text x="166" y="158" font-size="9.5" fill="#475E78">第8周</text>
            <text x="228" y="158" font-size="9.5" fill="#475E78">第12周</text>
            <text x="290" y="158" font-size="9.5" fill="#475E78">冲刺考前</text>
          </svg>
        </div>

        <div class="b-card is-sky">
          <h3 class="b-card-title">🚦 六科消灯进度实时分布</h3>
          <div style="display:flex; flex-direction:column; gap:10px; font-size:10.8pt;">
            <div>
              <div style="display:flex; justify-content:space-between;"><strong>语文（绿76% / 黄16% / 红8%）</strong><span style="color:var(--sky-deep); font-weight:800;">101 / 105分</span></div>
              <div style="height:10px; background:#DCEBFA; border-radius:99px; overflow:hidden; display:flex; margin-top:3px;">
                <span style="width:76%; background:#16A34A;"></span><span style="width:16%; background:#F59E0B;"></span><span style="width:8%; background:#DC2626;"></span>
              </div>
            </div>
            <div>
              <div style="display:flex; justify-content:space-between;"><strong>数学（绿68% / 黄20% / 红12%）</strong><span style="color:var(--sky-deep); font-weight:800;">80 / 85分</span></div>
              <div style="height:10px; background:#DCEBFA; border-radius:99px; overflow:hidden; display:flex; margin-top:3px;">
                <span style="width:68%; background:#16A34A;"></span><span style="width:20%; background:#F59E0B;"></span><span style="width:12%; background:#DC2626;"></span>
              </div>
            </div>
            <div>
              <div style="display:flex; justify-content:space-between;"><strong>英语（绿74% / 黄18% / 红8%）</strong><span style="color:var(--sky-deep); font-weight:800;">99 / 105分</span></div>
              <div style="height:10px; background:#DCEBFA; border-radius:99px; overflow:hidden; display:flex; margin-top:3px;">
                <span style="width:74%; background:#16A34A;"></span><span style="width:18%; background:#F59E0B;"></span><span style="width:8%; background:#DC2626;"></span>
              </div>
            </div>
            <div>
              <div style="display:flex; justify-content:space-between;"><strong>政史地（绿72% / 黄20% / 红8%）</strong><span style="color:var(--sky-deep); font-weight:800;">212 / 225分</span></div>
              <div style="height:10px; background:#DCEBFA; border-radius:99px; overflow:hidden; display:flex; margin-top:3px;">
                <span style="width:72%; background:#16A34A;"></span><span style="width:20%; background:#F59E0B;"></span><span style="width:8%; background:#DC2626;"></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">📲 家长端每日 21:30 透明战报回执样张</h3>
        <div style="background:#fff; border:1px solid #FCD34D; border-radius:7px; padding:10px 13px; font-size:11.2pt; line-height:1.6;">
          <strong>【今日作战结账 · 第 46 天】</strong> 有效学时：<strong>10.5 小时</strong> ｜ 当日攻坚：<strong>数学三角解三角形 + 英语七选五逻辑链</strong> ｜ 今日新增绿灯：<strong style="color:var(--green);">+16 盏</strong> ｜ 昨日错题 4 道已 100% 重做清零 ｜ 挖空默写正确率：<strong>97%</strong> ｜ 距 520 分目标还差：<strong>28 分</strong>。
        </div>
      </div>

      <div class="b-card is-teal">
        <h3 class="b-card-title">💡 透明资产账本如何帮家长把好“每一分钱效果关”？</h3>
        <div class="grid-2" style="gap:10px; font-size:11.2pt; line-height:1.62;">
          <div style="background:#fff; border:1px solid var(--teal-border); border-radius:7px; padding:10px 12px;">
            <strong>1. 坚决防“坐着磨洋工”与假打卡：</strong>必须独立做对同类母题变式 + 通过次日闭卷挖空默写两道硬关卡，系统才准点亮绿灯折算预期涨分。
          </div>
          <div style="background:#fff; border:1px solid var(--teal-border); border-radius:7px; padding:10px 12px;">
            <strong>2. 每一笔课时去向与回报清清楚楚：</strong>账本逐周汇总各科消灭了多少红黄灯、哪几道题型稳拿满分、预期总分涨了几分，彻底告别花冤枉钱。
          </div>
        </div>
      </div>

      <div class="master-note-box" style="font-size:11pt; padding:10px 14px;">
        <strong>📌 家长只需做 1 件事：</strong>每天睡前花 1 分钟看一眼手机同步战报——红灯有没有变少、绿灯有没有变多、距 520 分还差几分，剩下教学闭环全部由系统与主讲老师严格闭环落实！
      </div>
    `;
    return wrapPage(17, 'PART 03 · 家长透明看板', '全周期学习资产账本 —— 家长端实时透明看板', '学费看得见涨分', body, 'is-editorial');
  }

  // 第 18 面（双轨背诵与挖空默写核验系统 —— 专治背完就忘）
  function renderPage18Recitation() {
    const body = `
      <div class="lead-banner">
        <h2>双轨背诵与挖空默写核验系统 —— 专治“背完就忘”</h2>
        <p>冲刺 520 分中，英语 105 + 政史地 225 + 语文默写有超过 240 分依赖精准记忆！全库 3,072 条高频必背全面配备闭卷挖空默写与次日抽背核验。</p>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">一、全库 3,072 条高频必背资产分布与日清标准</h3>
        <table class="b-table">
          <thead><tr><th style="width:12%;">学科</th><th style="width:37%;">高频必背核心内容模块</th><th style="width:22%;">每日定量节奏</th><th style="width:29%;">闭卷核验与灭灯标准</th></tr></thead>
          <tbody>
            <tr><td><strong>英语</strong></td><td>高频 1,200 阅读核心词群 · 熟词生义 · 作文句型</td><td>早 25 词群 + 1 句式</td><td>合书挖空写出释义拼写，错一词滚入当晚重背</td></tr>
            <tr><td><strong>语文</strong></td><td>64 篇古诗文易错难字 · 高频成语辨析 · 语病口诀</td><td>早 2 段诗文 + 5 成语</td><td>专抠“袅/缕/斜/壑”等扣分难字，一字不错过关</td></tr>
            <tr><td><strong>历史</strong></td><td>统编 5 册 48 条通史时间轴 · 背景/举措/影响模板</td><td>晚 4 条主干史实块</td><td>年份事件互相挖空填补，必须写对教材核心定论词</td></tr>
            <tr><td><strong>政治</strong></td><td>全书哲学/经济/法治主干原理 + 时政采分规范术语</td><td>晚 3 条核心原理块</td><td>给出材料触发词，闭卷默写整条原理与方法论</td></tr>
            <tr><td><strong>地理</strong></td><td>地形/气候/水文/农业/工业区位因果过程模板</td><td>晚 2 套因果链模板</td><td>精准还原“A → B → C”过程采分动词不遗漏</td></tr>
          </tbody>
        </table>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">二、“记忆 → 挖空默写 → 次日逐条抽背核验 → 灭灯过关”四步闭环</h3>
        <div class="chain-flow">
          <div class="chain-step"><strong>① 成组词群记忆</strong><br>早晚各 45m 按词群模板成块记忆，附助记口诀。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>② 自动挖空出卷</strong><br>系统挖去关键采分词、难字与公式印出默写卷。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>③ 次日逐条抽背</strong><br>次日开课前逐条批改核验，不看书流畅写出。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>④ 达标灭灯归档</strong><br>过关直接点亮绿灯，错项自动保留直到背熟。</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="b-card is-gold">
          <h3 class="b-card-title">✍️ 闭卷挖空默写卷实景样张</h3>
          <div style="background:#fff; border:1px dashed #D97706; border-radius:6px; padding:10px 12px; font-size:11pt; line-height:1.68;">
            <strong>【地理·湿地调节模板】</strong>湿地具有 <span style="border-bottom:1.2px solid #0F294A; display:inline-block; width:76px;"></span>、<span style="border-bottom:1.2px solid #0F294A; display:inline-block; width:76px;"></span> 功能，通过增加下渗与 <span style="border-bottom:1.2px solid #0F294A; display:inline-block; width:68px;"></span> 调节径流季节波动。<br>
            <strong>【政治·实践观点】</strong><span style="border-bottom:1.2px solid #0F294A; display:inline-block; width:52px;"></span> 是检验认识真理性的唯一标准；分析矛盾时要坚持 <span style="border-bottom:1.2px solid #0F294A; display:inline-block; width:86px;"></span> 具体分析。
          </div>
        </div>

        <div class="b-card is-teal">
          <h3 class="b-card-title">🖱️ “划词加入明日背诵”微循环</h3>
          <div style="background:#fff; border:1px solid var(--teal-border); border-radius:6px; padding:10px 12px; font-size:11pt; line-height:1.62;">
            刷题或精读英语真题时遇到生词、高频采分金句，只需用鼠标<strong>划选文字</strong>点击 <strong>【+ 加入明日背诵】</strong>，系统自动在次日早晚把它编入专属挖空默写卷，做到<strong>做一题记一串、背一条拿一分！</strong>
          </div>
        </div>
      </div>
    `;
    return wrapPage(18, 'PART 03 · 双轨背诵核验', '双轨背诵与挖空默写核验系统（专治背完就忘）', '3,072 条必背闭环', body, 'is-editorial');
  }

  // 第 19 面（课前课后双武器：学生空白讲义 vs 老师全维解析卷）
  function renderPage19DualWeapons() {
    const body = `
      <div class="lead-banner">
        <h2>课前课后双武器：《学生空白讲义》 vs 《老师全维解析卷》</h2>
        <p>系统按红黄灯考点生成两版讲义。学生先独立作答，授课老师结合解题过程和九维解析讲解卡点。</p>
      </div>

      <div class="grid-2" style="gap:10px;">
        <div class="b-card is-sky">
          <h3 class="b-card-title">📄 武器一：《学生空白过关讲义》</h3>
          <div style="background:#fff; border:1px dashed #60A5FA; border-radius:7px; padding:9px 11px; font-size:10.8pt; line-height:1.58;">
            <strong style="color:var(--sky-deep);">① 零基础前置概念挖空卡</strong><br>
            仅保留概念名称与线索，关键公式课前手填：<br>
            • 二次函数对称轴：$x = $ <span style="display:inline-block; width:64px; border-bottom:1.2px solid #0F294A;"></span> ；<br>
            • 极值判别：导数左负右正为 <span style="display:inline-block; width:46px; border-bottom:1.2px solid #0F294A;"></span> 值。
          </div>
          <div style="background:#fff; border:1px dashed #60A5FA; border-radius:7px; padding:9px 11px; font-size:10.8pt; line-height:1.58;">
            <strong style="color:var(--sky-deep);">② 靶向红灯母题与独立演算区（隐藏解析）</strong><br>
            <strong>例题：</strong>模型 $M_a(x)=x^3-3ax+2$ 在 $[0,2]$ 上最小值为 $0$，求参数 $a$。<br>
            <div style="margin-top:6px; height:124px; border:1px solid #B8D8FA; border-radius:5px; background:#F7FBFF; padding:8px 10px; font-size:10pt; color:var(--muted); line-height:1.62;">
              [ 学生独立演算草稿区 — 留足独立推导空白 ]<br>
              第 1 步：求导 $M_a'(x) =$ ______________<br>
              第 2 步：按区间 $[0,2]$ 分三档讨论极小值点位置……
            </div>
          </div>
          <div style="background:#fff; border:1px dashed #60A5FA; border-radius:7px; padding:9px 11px; font-size:10.8pt; line-height:1.56;">
            <strong style="color:var(--sky-deep);">③ 随堂过关变式演练与自查栏</strong><br>
            配 2 道同源变式题，要求 6 分钟内当堂独立做完并标出卡壳步骤，严禁看答案照抄。
          </div>
        </div>

        <div class="b-card is-gold">
          <h3 class="b-card-title">🎓 武器二：《老师全维解析卷》</h3>
          <div style="background:#fff; border:1px solid #FCD34D; border-radius:7px; padding:9px 11px; font-size:10.8pt; line-height:1.58;">
            <strong style="color:#92400E;">① 学员卡点预警与带教板书指令</strong><br>
            • <strong>高发盲区：</strong>520分冲刺档学员最易直接代端点 $x=0,2$ 而漏算内点极小值 $\\sqrt{a}\\in(0,2)$！<br>
            • <strong>破坎建议：</strong>先带练 $a=1$ 数字特例再归回含参讨论。
          </div>
          <div style="background:#fff; border:1px solid #FCD34D; border-radius:7px; padding:9px 11px; font-size:10.8pt; line-height:1.58;">
            <strong style="color:#92400E;">② 九维全解 + 阅卷踩分点拆解</strong><br>
            <strong>标准解答：</strong>$M_a'(x)=3x^2-3a$。$a\\le 0$ 时单增，$M_a(0)=2\\ne 0$ 舍去；$0&lt;\\sqrt{a}&lt;2$ 时极小值 $M_a(\\sqrt{a})=2-2a^{3/2}=0\\Rightarrow a=1$。<br>
            <strong>❌ 排雷：</strong>严查 $a\\ge 4$ 时极值点越界情况！
          </div>
          <div style="background:#fff; border:1px solid #FCD34D; border-radius:7px; padding:9px 11px; font-size:10.8pt; line-height:1.56;">
            <strong style="color:#92400E;">③ 课堂消灯验收核对表</strong><br>
            ☑ 独立求导正确　☑ 说清为何舍去 $a\\le 0$　☑ 变式题全对（全部达成→点亮绿灯）
          </div>
          <div style="background:#fff; border:1px solid #FCD34D; border-radius:7px; padding:9px 11px; font-size:10.6pt; line-height:1.56;">
            <strong style="color:#92400E;">④ 课后家长端联动反馈</strong><br>
            老师课堂端勾选“全部达标”瞬间，家长手机同步收到该节点变绿灯通知与对应涨分进度！
          </div>
        </div>
      </div>

      <div class="b-card is-teal">
        <h3 class="b-card-title">三步标准授课落地机制 &amp; 与传统大班讲义实效对比</h3>
        <div class="grid-3" style="gap:9px; font-size:10.8pt;">
          <div><strong>课前（系统配卷）：</strong>一键导出学生空白卷与老师全维卷，100% 瞄准红灯靶点；</div>
          <div><strong>课中（先盲做再破坎）：</strong>前 10 分钟独立盲做暴露真卡点，后 45 分钟九维精准精讲；</div>
          <div><strong>课后（变式核验消灯）：</strong>当堂+晚间变式 100% 通过后勾选消灯，实时更新 520 分预测线。</div>
        </div>
        <div style="background:#fff; border:1px solid var(--teal-border); border-radius:6px; padding:9px 12px; font-size:10.8pt; margin-top:4px; line-height:1.58;">
          <strong>✅ 效果实证对比：</strong>传统统一教辅全班用同一本带答案参考书，“会做的陪跑、不会的照抄解析”；同源双卷让每节课 100% 围绕个人红灯靶点展开，<strong>一节 55 分钟顶传统大班 3 节课！</strong>
        </div>
      </div>
    `;
    return wrapPage(19, 'PART 03 · 双版讲义', '学生空白讲义与老师全维解析卷', '课前摸底与课后验收', body, 'is-editorial');
  }

  // 第 20 面（“先清前债、再推新课”日清作战指挥舱）
  function renderPage20DailyClear() {
    const body = `
      <div class="lead-banner">
        <h2>“先清前债、再推新课”日清作战指挥舱</h2>
        <p>文化课提分失败的根本病根在于“昨天没弄懂，今天赶着听新课，一个月后雪球滚成彻底绝望”。系统铁律锁定：前债未清，新课红牌拦截！</p>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">一、每日开课前强约束日清四步流程</h3>
        <div class="chain-flow">
          <div class="chain-step"><strong>1. 调取昨日账单</strong><br>自动调出昨日应刷变式题与应背默写清单，逐人核对。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>2. 逐题/逐条核验</strong><br>课堂逐题批改【重做对/仍不会】，默写逐条判过关。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>3. 未过关入死磕</strong><br>二次仍错自动入错题本并锁入“🔴 特别死磕队列”。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>4. 清债解锁新课</strong><br>前债达标后系统解锁今日面授新考点与任务包。</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="b-card is-red">
          <h3 class="b-card-title">🔥 “🔴 特别死磕队列”核心机制</h3>
          <ul class="dim-list" style="font-size:10.8pt;">
            <li>同一考点连续 2 次做错或挖空默写低于 80% 合格线；</li>
            <li>系统自动置顶标红，锁死该科后续高难度拓展章节；</li>
            <li>次日面授前 20 分钟自动生成 2 道降维前置基础母题精讲；</li>
            <li>直至连续两轮独立全对过关，方准移出死磕队列转黄灯。</li>
          </ul>
        </div>
        <div class="b-card is-teal">
          <h3 class="b-card-title">📒 云端全周期错题本自动归档</h3>
          <ul class="dim-list" style="font-size:10.8pt;">
            <li>每次标记“不会/做错”，原题、九维解析及卡点自动归档；</li>
            <li>支持按【语 | 数 | 英 | 政 | 史 | 地】分科一键调阅重战；</li>
            <li>支持导出【空白重做错题卷】让孩子闭卷重考检验真掌握；</li>
            <li>考前 30 天只需专注清零尚未消灯的 30~50 道顽固错题！</li>
          </ul>
        </div>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">📋 昨日任务逐题核验与红黄绿灯流转实战记录</h3>
        <table class="b-table">
          <thead>
            <tr><th style="width:14%;">昨日项目</th><th style="width:31%;">具体考点 / 背诵条款</th><th style="width:21%;">昨日暴露卡点</th><th style="width:18%;">今日核验结果</th><th style="width:16%;">灯态变化</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>数学刷题</td><td>第20讲·三次函数区间极值</td><td>边界 $x=2$ 漏代入</td>
              <td style="color:var(--green);"><strong>✅ 今日重做全对</strong></td><td>🟡 黄 → 🟢 绿灯</td>
            </tr>
            <tr>
              <td>英语词群</td><td>高频阅读动词词群（25词）</td><td>第 19 词拼写误差</td>
              <td style="color:var(--green);"><strong>✅ 复测 100% 默对</strong></td><td>🟢 稳固保持绿灯</td>
            </tr>
            <tr>
              <td>政治大题</td><td>法治政府主体与基层治理</td><td>漏写制度依据关键词</td>
              <td style="color:var(--red);"><strong>❌ 仍缺采分点·死磕</strong></td><td>🔴 置顶死磕队列</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="master-note-box">
        <strong>为什么先复习薄弱考点？</strong><br>
        系统根据最近的错题和验收结果安排复习。授课老师结合学生的作答过程调整讲解重点，验收通过后再推进后续任务。
      </div>
    `;
    return wrapPage(20, 'PART 03 · 日清指挥舱', '“先清前债、再推新课”日清作战指挥舱', '零积压错题清零', body, 'is-editorial');
  }

  // 第 21 面（六步闭环提分法 & 全脱产 10.5 小时作战作息表）
  function renderPage21LoopAndSchedule() {
    const slots = [
      ['08:30 – 09:15', '早间高频记忆启动', '45m', '英语 25 核心词群 + 语文古诗文难字 + 昨日划词红灯消零'],
      ['09:20 – 10:15', '第1节 面授清债与核验', '55m', '老师当面批改昨日错题重做与背诵抽检，过关后开新点'],
      ['10:25 – 11:20', '第2节 母题九维深度精讲', '55m', '依托《老师全维解析卷》打通原理推导与母题破题口诀'],
      ['11:25 – 12:00', '午间前 35 分钟即时堂清', '35m', '趁热完成上午母题对应基础变式题，当场核对不留隔夜债'],
      ['12:00 – 14:00', '营养午餐与强制午休', '120m', '恢复下午专注脑力，严禁熬夜透支刷手机'],
      ['14:00 – 16:00', '下午黄金消灯作战（1对1）', '120m', '按红灯→黄灯优先级限时训练，卡壳题即刻打标进错题本'],
      ['16:15 – 17:45', '高频模板专项过关训练', '90m', '文综材料拆解 / 数学选填提速与中档大题规范写满步骤'],
      ['17:45 – 18:45', '晚餐与适度放松散步', '60m', '大脑换挡调节，进入晚间二次靶向巩固节奏'],
      ['18:45 – 19:45', '晚间 60 分钟二次变式巩固', '60m', '把白天下错的题换数字/问法再战，必须独立 100% 正确'],
      ['19:55 – 20:45', '晚间史地政英挖空默写卷', '50m', '合书完成今日核心原理、时间轴、地理因果链闭卷默写'],
      ['20:45 – 21:30', '日清总验收与家长端同步', '45m', '盘点今日新灭红黄灯数与距 520 分分差，实时回传家长']
    ];

    const body = `
      <div class="lead-banner">
        <h2>六步闭环提分法 &amp; 全脱产 10.5 小时作战作息表</h2>
        <p>科学规划必须落到分钟级的每日执行。08:30–21:30 精准切割 11 个作战单元，节奏饱满高效且留足午休晚歇，每一时段都有硬核验收标准。</p>
      </div>

      <div class="b-card is-gold">
        <h3 class="b-card-title">🧭 核心六步闭环提分法口诀</h3>
        <div class="grid-3" style="gap:7px; font-size:10.4pt;">
          <div style="background:#fff; padding:6px 8px; border-radius:6px; border:1px solid #FCD34D;"><strong>① 一测亮红灯：</strong>2,467考点体检，520必考盲区亮红灯；</div>
          <div style="background:#fff; padding:6px 8px; border-radius:6px; border:1px solid #FCD34D;"><strong>② 砍难留易：</strong>舍弃高难末问，锁死基础与中档题；</div>
          <div style="background:#fff; padding:6px 8px; border-radius:6px; border:1px solid #FCD34D;"><strong>③ 按天切任务：</strong>520分差按天切分为背诵与刷题包；</div>
          <div style="background:#fff; padding:6px 8px; border-radius:6px; border:1px solid #FCD34D;"><strong>④ 1对1破卡点：</strong>九维全解卷直击卡壳点逐维带懂；</div>
          <div style="background:#fff; padding:6px 8px; border-radius:6px; border:1px solid #FCD34D;"><strong>⑤ 核验灭红灯：</strong>变式做对+默写过关方点亮绿灯；</div>
          <div style="background:#fff; padding:6px 8px; border-radius:6px; border:1px solid #FCD34D;"><strong>⑥ 涨分家长看：</strong>灭灯即时更新预期总分，手机同步看。</div>
        </div>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">⏱️ 全脱产 08:30 – 21:30（有效 10.5 小时）分钟级作战作息表</h3>
        <table class="b-table is-schedule">
          <thead>
            <tr><th style="width:18%;">时间段</th><th style="width:27%;">作战单元名称</th><th style="width:8%;">时长</th><th style="width:47%;">核心执行动作与日清过关指标</th></tr>
          </thead>
          <tbody>
            ${slots.map(s => `
              <tr>
                <td><strong>${esc(s[0])}</strong></td>
                <td><strong>${esc(s[1])}</strong></td>
                <td>${esc(s[2])}</td>
                <td>${esc(s[3])}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    return wrapPage(21, 'PART 03 · 六步与作息表', '六步闭环提分法 & 全脱产 10.5h 作战作息表', '时间切片 · 日日清零', body, 'is-editorial');
  }

  // 第 22 面（特级教研总监级：520分逆向拆解与动态排课引擎）
  function renderPage22ReverseEngine() {
    const body = `
      <div class="lead-banner">
        <h2>特级教研总监级：520 分逆向拆解与动态排课引擎</h2>
        <p>告别拍脑袋平均分配课时！系统依据真实起跑分与 520 分目标缺口，按提分难易度加权配课，并自动生成实时调舱的《全周期动态日历》。</p>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">一、520 分严密逆向推演五步引擎</h3>
        <div class="chain-flow">
          <div class="chain-step"><strong>1. 录入摸底分</strong><br>分科逐题号录入当前真实起跑分（如 390 分）。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>2. 算清 520 分差</strong><br>精确算出 +130 分总缺口与各科提分优先序。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>3. 题型砍难留易</strong><br>对照高考试卷砍掉偏难怪，锁死必拿题型。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>4. 加权分配课次</strong><br>按提分难度合理分配 1对1 面授课时（不均分）。</div>
          <div class="chain-arrow">→</div>
          <div class="chain-step"><strong>5. 发动态日历</strong><br>下发周次与天级课表，周测后动态调舱。</div>
        </div>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">二、实战模型：390 分起跑 → 冲刺 520 分（150 节动态配课示范表）</h3>
        <table class="b-table">
          <thead>
            <tr><th style="width:10%;">学科</th><th style="width:11%;">当前摸底</th><th style="width:11%;">520目标</th><th style="width:10%;">缺口</th><th style="width:11%;">分配课次</th><th style="width:47%;">排课权重依据与题型死磕靶点</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>数学</strong></td><td>55 分</td><td><strong>85 分</strong></td><td style="color:var(--green);"><strong>+30</strong></td><td>38 节</td><td>数学抢分最需手把手带练推导，主攻选填与前 3 大题。</td></tr>
            <tr><td><strong>英语</strong></td><td>75 分</td><td><strong>105 分</strong></td><td style="color:var(--green);"><strong>+30</strong></td><td>32 节</td><td>词汇群+阅读逻辑+应用文模板实现快速跃升至 105+。</td></tr>
            <tr><td><strong>语文</strong></td><td>88 分</td><td><strong>105 分</strong></td><td style="color:var(--green);"><strong>+17</strong></td><td>18 节</td><td>规范主观题踩分点、古诗文默写满分与议论文升格。</td></tr>
            <tr><td><strong>政治</strong></td><td>58 分</td><td><strong>75 分</strong></td><td style="color:var(--green);"><strong>+17</strong></td><td>21 节</td><td>主抓选择题排雷口诀与教材主干原理精准套用模板。</td></tr>
            <tr><td><strong>历史</strong></td><td>58 分</td><td><strong>75 分</strong></td><td style="color:var(--green);"><strong>+17</strong></td><td>21 节</td><td>建立中外通史时间轴坐标，打通材料大题踩分迁移。</td></tr>
            <tr><td><strong>地理</strong></td><td>56 分</td><td><strong>75 分</strong></td><td style="color:var(--green);"><strong>+19</strong></td><td>20 节</td><td>强攻区域定位判断与自然人文因果链标准化书写。</td></tr>
            <tr style="background:#EBF5FF; font-weight:800;"><td>总计</td><td>390 分</td><td>520 分</td><td style="color:var(--green);">+130</td><td>150 节</td><td>全脱产 160~180 天周期推进，每周模考动态调配课时。</td></tr>
          </tbody>
        </table>
      </div>

      <div class="grid-2">
        <div class="b-card is-gold">
          <h3 class="b-card-title">🔄 什么是“动态调舱排课”？</h3>
          <div>每 7~10 天根据周测得分率重检：若英语提前突破 105 分，系统立即把剩余冗余英语课时调拨给仍卡在 70 分的数学或地理，确保总分最大化！</div>
        </div>
        <div class="b-card is-teal">
          <h3 class="b-card-title">📅 《全周期动态日历》与《冲刺计划书》</h3>
          <div>学员建档当天即可生成周次分页课表，哪一天攻哪一讲、哪一天做阶段模考，孩子与家长一目了然、绝不糊涂。</div>
        </div>
      </div>
    `;
    return wrapPage(22, 'PART 03 · 520分逆向排课引擎', '特级教研总监级：520 分逆向拆解与动态排课引擎', '科学算分 · 精准配课', body, 'is-editorial is-tight-editorial');
  }

  // 第 23 面（冲刺 520 分分档规划与美术联考专属礼遇）
  function renderPage23TiersAndGift() {
    const body = `
      <div class="lead-banner">
        <h2>冲刺 520 分分档规划与美术联考专属礼遇</h2>
        <p>不同起点的艺考生冲刺 520 分策略截然不同！入班前先做 2,467 考点红绿灯体检，根据当前真实分数段精准匹配冲刺周期与主攻战役。</p>
      </div>

      <div class="b-card">
        <h3 class="b-card-title">一、不同基础起点冲刺 520 分三阶精准规划表</h3>
        <table class="b-table">
          <thead>
            <tr><th style="width:18%;">基础起点区间</th><th style="width:15%;">周期与课次</th><th style="width:36%;">冲刺 520 分主攻战役与科目分配策略</th><th style="width:31%;">核心验收与保障机制</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>基础重塑起点<br>350 – 400 分</strong></td>
              <td>160–180 天<br>150–170 节</td>
              <td>前 45 天全火力强夯基础红灯：数学保 80、英语抢 95+、史地政稳拿全选保底分，中后期冲刺模板站稳 520。</td>
              <td>配双倍前置推导练，严格锁定“先清前债、死磕队列”保证基础不漏。</td>
            </tr>
            <tr>
              <td><strong>稳步突破起点<br>400 – 460 分</strong></td>
              <td>140–160 天<br>120–145 节</td>
              <td>直攻黄灯消灯转绿！数学拿稳三角/数列/立几/概率（85–95），英语突破 105–115，文综大题按踩分点拿全分。</td>
              <td>每周全真模考限时提速，动态调整短板学科课时实现精准突破 520。</td>
            </tr>
            <tr>
              <td><strong>高分拔高起点<br>460 – 500+ 分</strong></td>
              <td>100–130 天<br>90–120 节</td>
              <td>在稳保 520 分底线基础上冲击 540–565+：全科扫除细节丢分雷区，重点突破英语读后续写与数学中档压轴一二问。</td>
              <td>高难度母题九维变式演练 + 一流美院/双一流高线全真拉练。</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="vip-gift-card">
        <div class="vip-gift-badge">🎁 美术联考现场专属礼遇卡（限前 50 名预约家庭）</div>
        <h3 style="margin:0; font-size:14.5pt; font-weight:900; color:var(--ink);">凭本白皮书到店或微信扫码添加授课老师，免费领取价值 398 元开学冲刺大礼包：</h3>
        <div class="grid-2" style="gap:10px;">
          <div style="background:#FFFFFF; border:1px solid #93C5FD; border-radius:8px; padding:10px 12px; font-size:10.8pt; line-height:1.55;">
            <strong style="color:var(--sky-deep); font-size:11.6pt; display:block; margin-bottom:3px;">权益 1：全科 2,467 考点红绿灯摸底体检 1 次</strong>
            带最近一次试卷或到店微测，15 分钟定位语数外政史地红灯盲区，精准算出距离 520 分差在哪几道题型！
          </div>
          <div style="background:#FFFFFF; border:1px solid #93C5FD; border-radius:8px; padding:10px 12px; font-size:10.8pt; line-height:1.55;">
            <strong style="color:var(--sky-deep); font-size:11.6pt; display:block; margin-bottom:3px;">权益 2：1 对 1《冲刺 520 分逆向拆解计划书》</strong>
            结合专业联考预估分与省份综合折算公式，现场出具专属《题型取舍清单 + 周次动态课表》（可带回家）。
          </div>
        </div>
        <div style="padding-top:6px; border-top:1px dashed #93C5FD; display:flex; justify-content:space-between; align-items:center; font-size:11pt; font-weight:800; color:var(--ink);">
          <span>📍 学习规划管理中心：百步亭现代城一区商铺</span>
          <span style="color:var(--sky-deep);">📞 预约专线：授课老师 18986280310</span>
        </div>
      </div>

      <div class="b-card is-sky">
        <h3 class="b-card-title">💬 家长常见咨询高频 QA</h3>
        <div style="font-size:10.8pt; line-height:1.58; display:flex; flex-direction:column; gap:5px;">
          <div><strong>Q1：孩子现在 380 分左右，冲刺 520 分来得及吗？</strong> 只要联考完即刻切入全脱产日清闭环，砍难留易死磕必拿分，往届大量 360~390 分学员实现 120~145 分强势跨越！</div>
          <div><strong>Q2：校考走读阶段能用吗？</strong> 系统支持“校考走读弹性模式”与“全脱产冲刺模式”一键切换，完美衔接校考期与返校百日冲刺。</div>
        </div>
      </div>
    `;
    return wrapPage(23, 'PART 04 · 520分档与礼遇', '冲刺 520 分分档规划与美术联考专属礼遇', '价值398元免费体检', body, 'is-editorial is-tight-editorial');
  }

  // 第 24 面（极简清爽封底 · 收口金句 + 大尺寸双码 + 机构联系卡）
  function renderPage24BackCover(qr) {
    return `<section id="page-24" class="a4-page brochure-page is-backcover" data-page="24">
      <div class="back-min-frame">
        <div class="back-min-header">
          <h1 class="back-min-title">艺考生文化课作战指挥舱</h1>
          <p class="back-min-sub">以“考点靶向消灯”为核心 —— 灭一盏红灯，涨一截实分，靶向冲刺 520 分</p>
          <div class="back-min-lamps">
            <span class="back-min-pill is-red">🔴 锁定盲区</span>
            <span class="back-min-arrow">➔</span>
            <span class="back-min-pill is-amber">🟡 靶向攻坚</span>
            <span class="back-min-arrow">➔</span>
            <span class="back-min-pill is-green">🟢 过关涨分</span>
          </div>
        </div>

        <div class="back-min-qrs">
          <div class="back-min-qr-card">
            <div class="back-min-qr-box">${qr.siteSvg}</div>
            <div class="back-min-qr-label">微信扫码免注册 · 试看六科九维母题<br><span style="font-size:10.5pt; color:var(--sky-deep); font-weight:700;">https://mrxu.uk</span></div>
          </div>
          <div class="back-min-qr-card">
            <div class="back-min-qr-box">
              <img src="/brochure/wechat-qr.png" alt="授课老师微信二维码" class="qr-real-img">
            </div>
            <div class="back-min-qr-label">扫码加授课老师微信 · 预约免费 520 分摸底体检<br><span style="font-size:10.5pt; color:var(--muted); font-weight:700;">湖北 · 武汉</span></div>
          </div>
        </div>

        <div class="back-min-contact">
          <div class="back-min-org">学习规划管理中心</div>
          <div class="back-min-addr">校区地址：百步亭现代城一区商铺</div>
          <div class="back-min-tel">咨询热线：授课老师 18986280310（电话 / 微信同号）</div>
        </div>
      </div>
    </section>`;
  }

  function renderBrochure() {
    const book = document.getElementById('brochureBook');
    if (!book) return;
    const qr = window.BROCHURE_QR || { siteSvg: '', wechatSvg: '' };
    const samples = Array.isArray(window.BROCHURE_SAMPLES) ? window.BROCHURE_SAMPLES : [];

    const pagesHtml = [];
    pagesHtml.push(renderPage1Cover());
    pagesHtml.push(renderPage2Target520());

    for (let p = 3; p <= 16; p++) {
      const sample = samples.find(s => Number(s.page) === p);
      if (!sample || !sample.item) {
        pagesHtml.push(wrapPage(p, 'PART 02 · 真题实录', `第 ${p} 面母题解析`, '数据加载中', '<div class="b-card">暂无样本数据</div>', 'is-sample-page'));
        continue;
      }
      if (sample.subjectKey === 'math') pagesHtml.push(renderMathSamplePage(sample));
      else if (sample.subjectKey === 'en') pagesHtml.push(renderEnglishSamplePage(sample));
      else if (sample.subjectKey === 'hist') pagesHtml.push(renderHistorySamplePage(sample));
      else if (sample.subjectKey === 'geo') pagesHtml.push(renderGeoSamplePage(sample));
      else if (sample.subjectKey === 'politics') pagesHtml.push(renderPoliticsSamplePage(sample));
      else pagesHtml.push(renderChineseSamplePage(sample));
    }

    pagesHtml.push(renderPage17ParentLedger());
    pagesHtml.push(renderPage18Recitation());
    pagesHtml.push(renderPage19DualWeapons());
    pagesHtml.push(renderPage20DailyClear());
    pagesHtml.push(renderPage21LoopAndSchedule());
    pagesHtml.push(renderPage22ReverseEngine());
    pagesHtml.push(renderPage23TiersAndGift());
    pagesHtml.push(renderPage24BackCover(qr));

    book.innerHTML = pagesHtml.map(s => s.trim()).join('\n');

    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(book, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false
        });
      } catch (_) {}
    }

    syncBrochureAdminToolbar();
  }

  function isBrochureAdmin() {
    try {
      const search = String(window.location?.search || '');
      const params = new URLSearchParams(search);
      if (params.get('admin') === '1') return true;
    } catch (_) {}
    try {
      const role = String(window.sessionStorage?.getItem('mxu_session_role') || '').trim().toLowerCase();
      const canAdmin = String(window.sessionStorage?.getItem('mxu_session_can_admin') || '').trim().toLowerCase();
      const accessCode = String(window.sessionStorage?.getItem('mxu_session_access_code') || '').trim();
      if (role === 'admin' || canAdmin === '1' || canAdmin === 'true') return true;
      if (accessCode) {
        const ws = JSON.parse(window.localStorage?.getItem('mxu_workspace_state_v1') || '{}');
        if (String(ws?.role || '').toLowerCase() === 'admin') return true;
      }
    } catch (_) {}
    return false;
  }

  function syncBrochureAdminToolbar() {
    const isAdmin = isBrochureAdmin();
    const adminGrp = document.getElementById('brochureAdminExportGroup');
    const guestBadge = document.getElementById('brochureGuestBadge');
    if (adminGrp) adminGrp.classList?.toggle('hidden', !isAdmin);
    if (guestBadge) guestBadge.classList?.toggle('hidden', isAdmin);
    return isAdmin;
  }

  function loadScriptWithFallback(urls, checkFn) {
    if (checkFn()) return Promise.resolve();
    const tryNext = idx => {
      if (idx >= urls.length) return Promise.reject(new Error('PDF 组件加载失败，请改用【打印预览 → 另存为 PDF】'));
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = urls[idx];
        s.crossOrigin = 'anonymous';
        s.onload = () => (checkFn() ? resolve() : reject(new Error('init failed')));
        s.onerror = () => reject(new Error('load failed'));
        document.head.appendChild(s);
      }).catch(() => tryNext(idx + 1));
    };
    return tryNext(0);
  }

  let pdfExportBusy = false;

  async function downloadBrochurePdf() {
    if (!isBrochureAdmin()) {
      alert('仅限管理员登录或通过专属管理员链接导出整本 24 面 PDF。');
      return;
    }
    if (pdfExportBusy) return;
    pdfExportBusy = true;

    const btn = document.getElementById('brochureDownloadPdfBtn');
    const prog = document.getElementById('brochurePdfProgress');
    const origText = btn ? btn.textContent : '⬇️ 一键下载 24 面 PDF 文件';
    const setStatus = msg => {
      if (btn) btn.textContent = msg;
      if (prog) {
        prog.textContent = msg;
        prog.classList.remove('hidden');
      }
    };

    try {
      if (btn) btn.disabled = true;
      setStatus('⏳ 正在加载高清 PDF 渲染引擎...');

      await Promise.all([
        loadScriptWithFallback(
          [
            'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
            'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'
          ],
          () => typeof window.html2canvas === 'function'
        ),
        loadScriptWithFallback(
          [
            'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
            'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'
          ],
          () => Boolean(window.jspdf?.jsPDF)
        )
      ]);

      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => null);
      }

      const pages = [...document.querySelectorAll('.brochure-page')];
      if (!pages.length) throw new Error('未找到 24 面 A4 白皮书内容');

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

      for (let i = 0; i < pages.length; i++) {
        const pageEl = pages[i];
        setStatus(`正在生成第 ${i + 1} / ${pages.length} 面 PDF，请稍候...`);
        await new Promise(r => setTimeout(r, 25));

        const origSvgs = [...pageEl.querySelectorAll('svg')].map(svg => {
          const rect = svg.getBoundingClientRect();
          return {
            w: Math.max(24, Math.round(rect.width || 140)),
            h: Math.max(24, Math.round(rect.height || 140))
          };
        });

        const canvas = await window.html2canvas(pageEl, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#FFFFFF',
          logging: false,
          windowWidth: 1280,
          onclone: clonedDoc => {
            const clonedPage = clonedDoc.getElementById(pageEl.id);
            if (!clonedPage) return;
            clonedPage.style.width = '210mm';
            clonedPage.style.height = '297mm';
            clonedPage.style.minHeight = '297mm';
            clonedPage.style.margin = '0';
            clonedPage.style.boxShadow = 'none';
            clonedPage.style.borderRadius = '0';
            const clonedSvgs = [...clonedPage.querySelectorAll('svg')];
            clonedSvgs.forEach((cSvg, sIdx) => {
              const dim = origSvgs[sIdx];
              if (dim) {
                cSvg.setAttribute('width', String(dim.w));
                cSvg.setAttribute('height', String(dim.h));
              }
            });
          }
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        if (i > 0) pdf.addPage('a4', 'portrait');
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      setStatus('✅ 正在保存 24 面 A4 PDF...');
      pdf.save('九维学母题_艺考生520分靶向过关白皮书_24面A4.pdf');
      setStatus('✅ 已成功导出 24 面 A4 PDF');
      setTimeout(() => {
        if (btn) btn.textContent = origText;
        if (prog) prog.classList.add('hidden');
      }, 3500);
    } catch (err) {
      alert(`直接生成 PDF 失败：${err?.message || err}\n请点击右侧【🖨️ 打印预览】→ 选择“另存为 PDF”。`);
      if (btn) btn.textContent = origText;
      if (prog) prog.classList.add('hidden');
    } finally {
      if (btn) btn.disabled = false;
      pdfExportBusy = false;
    }
  }

  function bindBrochureUi() {
    renderBrochure();
    window.CommandPalette?.mount(document.querySelector('[data-command-palette]'));
    document.getElementById('brochureDownloadPdfBtn')?.addEventListener('click', downloadBrochurePdf);
  }

  window.renderBrochureBook = renderBrochure;
  window.isBrochureAdmin = isBrochureAdmin;
  window.syncBrochureAdminToolbar = syncBrochureAdminToolbar;
  window.downloadBrochurePdf = downloadBrochurePdf;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindBrochureUi);
  } else {
    bindBrochureUi();
  }
})();

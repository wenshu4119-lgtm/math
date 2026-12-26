// Authenticated pilot student: All-Subject Home + English Exclusive Cockpit.
// Uses strictly real D1 data from /api/v1/cockpit/roi?bench=english and d.loop.
// Zero prototype fake scores, zero AI grading triggers, zero dev jargon.

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const round1 = v => Math.round((Number(v) || 0) * 10) / 10;
const fmtPts = v => {
  const r = round1(v);
  return Number.isInteger(r) ? r.toFixed(1) : String(r);
};
const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const md = day => day ? Number(day.slice(5, 7)) + '月' + Number(day.slice(8)) + '日' : '待安排';
const SUB_ORDER = ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
const SUB_LABEL = { cn: '语文', math: '数学', en: '英语', politics: '政治', hist: '历史', geo: '地理', '*': '全科' };

function shanghaiDaysUntil(iso) {
  const s = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  return Math.max(0, Math.round((Date.parse(iso + 'T00:00:00+08:00') - Date.parse(s + 'T00:00:00+08:00')) / 86400000));
}

function subjectPlanMap(d) {
  const m = new Map();
  for (const s of (d.loop?.goals?.subjects || [])) m.set(s.subject, s.goal);
  return m;
}

function subjectBreakdownMap(d) {
  const m = new Map();
  const b = d.loop?.breakdown;
  if (b?.focus?.minutes > 0) {
    m.set('math', {
      minutes: b.focus.minutes,
      count: b.focus.count,
      completed: b.focus.completed,
      credited: b.focus.credited,
      steps: ['数学今日靶点 ' + b.focus.count + ' 项 · ' + b.focus.minutes + ' 分钟（已完成 ' + b.focus.completed + ' 项）']
    });
  }
  const stepNames = ['已排作业', '背诵过关', '基础训练', '考点过关', '周考验收', '错题复测'];
  for (const ln of (b?.lines || [])) {
    if (!ln.subject || ln.minutes <= 0) continue;
    const key = ln.subject === '*' ? '*' : ln.subject;
    const prev = m.get(key) || { minutes: 0, count: 0, completed: 0, credited: 0, steps: [] };
    prev.minutes += ln.minutes;
    prev.count += ln.count;
    prev.completed += ln.completed;
    prev.credited += ln.credited;
    prev.steps.push((stepNames[ln.step] || '课程任务') + ' · ' + ln.count + ' 项 · ' + ln.minutes + ' 分钟（已完成 ' + ln.completed + ' 项）');
    m.set(key, prev);
  }
  return m;
}

export function renderAllSubjectHome(d, all, statsObj, advice) {
  const d1 = shanghaiDaysUntil('2027-06-07');
  const dEn = shanghaiDaysUntil('2027-06-08');
  const loop = d.loop || {};
  const goals = loop.goals || { subjects: [] };
  const phase = goals.phase;
  const assess = loop.assessment || {};
  const bd = loop.breakdown?.total || { count: d.items.length, completed: d.items.filter(x => x.done).length, minutes: d.minutes, credited: d.credited };
  const budget = loop.schedule?.budget ?? d.budget ?? null;
  const overMin = Number.isFinite(budget) && bd.minutes > budget ? bd.minutes - budget : 0;
  const totalTarget = Number.isFinite(goals.all) ? goals.all : (Number.isFinite(all?.target) ? all.target : null);
  const hasAllExpected = Number.isFinite(all?.expected);
  const goalMap = subjectPlanMap(d);
  const subGoalsKnown = SUB_ORDER.every(k => Number.isFinite(goalMap.get(k)));
  const combinedGoalSum = subGoalsKnown ? round1(SUB_ORDER.reduce((n, k) => n + Number(goalMap.get(k)), 0)) : null;
  const goalMismatch = subGoalsKnown && Number.isFinite(totalTarget) && combinedGoalSum !== totalTarget;
  const bMap = subjectBreakdownMap(d);
  const alignedBlocks = Array.isArray(loop.alignedBlocks) ? loop.alignedBlocks : [];
  const alignedMeta = loop.alignedMeta || null;
  const isRest = Boolean(loop.isRestDay);
  const packedSubs = SUB_ORDER.filter(k => bMap.has(k));
  const crossInfo = bMap.get('*') || null;
  const packedKeys = crossInfo ? [...packedSubs, '*'] : packedSubs;
  const sixSubMin = packedSubs.reduce((n, k) => n + bMap.get(k).minutes, 0);
  const donePacks = packedKeys.filter(k => {
    const v = bMap.get(k);
    return v.count > 0 && v.completed >= v.count;
  }).length;
  const firstPending = d.items.find(x => !x.done);
  const nextSub = advice ? null : firstPending ? 'math' : (packedSubs.find(k => bMap.get(k).completed < bMap.get(k).count) || 'en');
  const mathPack = bMap.get('math');
  const nextPack = bMap.get(nextSub);
  const hasMathVerified = Number.isFinite(goals.measured) || (Number.isFinite(d.metrics?.stable) && d.metrics.stable > 0);
  const mathScoreSource = d.score?.source === 'weekly' ? '周考核验' : '过关累计';
  const timelineHeaderNote = alignedMeta
    ? (alignedMeta.bufferReserveMinutes > 0
      ? `整刻排程 ${alignedMeta.studyAlignedMinutes} 分钟 · 含 ${alignedMeta.bufferReserveMinutes} 分钟整刻预留缓冲（实际任务 ${alignedMeta.rawTotalMinutes} 分钟）`
      : `对齐整刻 · 实际任务 ${alignedMeta.rawTotalMinutes} 分钟`)
    : '对齐整刻 · 大课后留 15 分钟缓冲';
  const fixedLessons = (loop.lessons || []).filter(l => l.day === d.day && l.status !== 'cancelled');
  const examDateText = assess.calendar ? (md(assess.calendar) + (assess.number ? '（第 ' + assess.number + ' 周）' : '')) : '待老师安排';
  const studyPct = Number.isFinite(budget) && budget > 0 ? Math.min(100, Math.round((bd.credited / budget) * 100)) : 0;

  return `<div class="hub-home">
    <section class="hub-strip" aria-label="全科总账与规划带">
      <div class="hub-cell">
        <div class="hub-big num">T-${d1} 天 / 外语 T-${dEn} 天</div>
        <div class="hub-sub">2027-06-07 首科 · 以当年省考试院公告为准</div>
        <div class="hub-sub">${phase ? '阶段：' + esc(phase.title) : '当前阶段待确认'} · 周考：${esc(examDateText)}</div>
      </div>

      <div class="hub-cell">
        ${hasAllExpected
          ? `<div class="hub-big num">${fmtPts(all.expected)} <span class="hub-dim">/ ${totalTarget || '—'} 分</span></div>
             <div class="hub-bar-track"><i style="width:${totalTarget ? Math.min(100, Math.round(all.expected * 100 / totalTarget)) : 0}%"></i></div>
             <div class="hub-sub num">距目标总分差 ${totalTarget ? fmtPts(Math.max(0, totalTarget - all.expected)) : '—'} 分</div>`
          : `<div class="hub-big hub-big-sm">待首次周考定级${totalTarget ? ' · 目标 ' + totalTarget + ' 分' : ''}</div>
             <div class="hub-sub"><button type="button" class="hub-link-btn" data-five="exam">去做首次定级 →</button></div>`}
        ${advice ? `<div class="hub-warn-note num">${esc(advice.note)}</div>` : goalMismatch ? `<div class="hub-warn-note num">全科目标 ${totalTarget} 分用于计算总分差距。六科目标合计 ${combinedGoalSum} 分，仅供分科规划参考。请与规划老师核对。</div>` : ''}
      </div>

      <div class="hub-cell">
        <div class="hub-big hub-big-sm num">自习已完成 ${donePacks}/${packedKeys.length || 0} 整块 · ${bd.credited}/${bd.minutes} 分钟</div>
        <div class="hub-bar-track"><i class="${overMin > 0 && !isRest ? 'is-warn' : ''}" style="width:${studyPct}%"></i></div>
        <div class="hub-sub num">${crossInfo ? '六科 ' + sixSubMin + ' 分钟 + 跨科考点 ' + crossInfo.minutes + ' 分钟 · 共 ' + bd.count + ' 项' : '共 ' + bd.count + ' 项'}</div>
        <div class="hub-sub num">${fixedLessons.length ? '固定面授 ' + fixedLessons.length + ' 节另计' : '今日无固定面授课'} · 自习预算 ${Number.isFinite(budget) ? budget + ' 分钟' : '待设置'}</div>
        ${overMin > 0 && !isRest ? `<button type="button" class="hub-tip num" data-hub-adjust="1">今日略超预算 ${overMin} 分钟 · 点击查看/顺延建议</button>` : ''}
      </div>

      <div class="hub-cell hub-cell-end">
        <button type="button" class="hub-link-btn" data-hub-plan="1">整体规划 ↗</button>
        ${statsObj ? `<span class="hub-sub num">已消灯 ${statsObj.green}/${statsObj.total}</span>` : ''}
      </div>
    </section>

    ${advice ? advice.home() : `<section class="hub-next ${isRest ? 'is-rest' : ''}" aria-label="下一步整块行动">
      <div>
        <div class="hub-kicker">${isRest ? '休息日 · 温和整日休整' : '现在就做这一块'}</div>
        <div class="hub-next-title">${isRest
          ? '今日无考核安排，保持作息即可；如有余力可自由背词。'
          : (nextSub === 'math'
            ? '数学整块 ' + (mathPack ? mathPack.minutes + ' 分钟（' + mathPack.completed + '/' + mathPack.count + ' 项）' : '今日五站') + (firstPending ? ' · 首项约 ' + firstPending.minutes + ' 分钟' : '')
            : (nextSub === 'en'
              ? '英语整块 ' + (nextPack ? nextPack.minutes + ' 分钟（' + nextPack.completed + '/' + nextPack.count + ' 项）' : '词汇燃料与 7 题型靶盘')
              : (SUB_LABEL[nextSub] || '学科') + '整块 ' + (nextPack ? nextPack.minutes + ' 分钟（' + nextPack.completed + '/' + nextPack.count + ' 项）' : '查看今日安排')))}</div>
      </div>
      <div class="hub-next-actions">
        ${isRest
          ? '<button type="button" class="hub-btn hub-btn-primary" data-hub-view="en">自由背词 →</button>'
          : `<button type="button" class="hub-btn hub-btn-primary" data-hub-view="${nextSub === 'math' ? 'math' : 'en'}">${nextSub === 'math' ? '进入数学五站 →' : '进入英语专舱 →'}</button>`}
      </div>
    </section>`}

    <section class="hub-subjects" aria-label="六科科目入口">
      ${SUB_ORDER.map(key => {
        const goal = goalMap.get(key);
        const info = bMap.get(key);
        const dotCls = isRest ? 'gray' : (!info ? 'gray' : (info.completed >= info.count && info.count > 0 ? 'green' : (key === 'math' && firstPending?.color === 'red' ? 'red' : 'yellow')));
        const scoreLine = key === 'math' && hasMathVerified
          ? `${mathScoreSource} ${d.metrics.stable} / ${Number.isFinite(goal) ? goal : '—'} 分`
          : `待定级 / ${Number.isFinite(goal) ? goal + ' 分' : '目标待设'}`;
        const timeLine = isRest ? '今日休整' : (info ? `${info.minutes} 分钟 · ${info.completed}/${info.count} 项` : '今日未排');
        return `<button type="button" class="hub-subj ${key === 'en' || key === 'math' ? 'is-ready' : ''}" data-hub-subject="${key}">
          <div class="hub-subj-top"><strong>${SUB_LABEL[key]}</strong><i class="sc-dot sc-${dotCls}"></i></div>
          <div class="hub-subj-score num">${esc(scoreLine)}</div>
          <div class="hub-subj-meta num">${esc(timeLine)}</div>
          <div class="hub-subj-tag">${key === 'math' ? '已上线五站' : (key === 'en' ? '英语专舱' : '升级中·可学')}</div>
        </button>`;
      }).join('')}
    </section>

    <div class="hub-lower">
      <section class="hub-card" aria-label="今日整块课表">
        <header><h2>${isRest ? '休息日安排' : '今日课表（整块时间轴）'}</h2><span class="num">${esc(timelineHeaderNote)}</span></header>
        ${isRest
          ? '<div class="hub-pad">今日为休息日，暂停新任务考核与落后提醒。有余力时可选碎片自练。</div>'
          : `<div class="hub-timeline">${alignedBlocks.length
              ? alignedBlocks.map(blk => `<div class="hub-tl-row is-${blk.type}">
                  <time class="num">${hm(blk.a)}–${hm(blk.b)}</time>
                  <span>${esc(blk.title)}</span>
                  <em class="hub-tag ${blk.type === 'fixed' ? 'is-brand' : (blk.badge === '已完成' ? 'is-green' : '')}">${esc(blk.badge)}</em>
                </div>`).join('')
              : '<div class="hub-pad">今日暂无已排整块时段，可从上方选择已开通的学科。</div>'}</div>`}
      </section>

      <section class="hub-card" aria-label="今日任务整块卡">
        <header><h2>今日任务（按科打包整块）</h2><span>点开才看细步</span></header>
        <div class="hub-packs">
          ${packedKeys.length ? packedKeys.map(key => {
            const v = bMap.get(key);
            const done = v.count > 0 && v.completed >= v.count;
            const label = key === '*' ? '跨科考点过关' : SUB_LABEL[key];
            const dotCls = isRest ? 'gray' : (done ? 'green' : (key === 'math' && firstPending?.color === 'red' ? 'red' : 'yellow'));
            return `<details class="hub-pack">
              <summary>
                <div class="hub-pack-info">
                  <div class="hub-pack-title"><i class="sc-dot sc-${dotCls}"></i><strong>${label}</strong><span class="hub-tag num">${v.minutes} 分钟</span><span class="hub-tag num">${v.completed}/${v.count} 项</span></div>
                  <small>${esc(v.steps[0] || '')}</small>
                </div>
                <span class="hub-pack-btns">
                  <span class="hub-btn hub-btn-sm">展开细步</span>
                  <button type="button" class="hub-btn hub-btn-sm hub-btn-primary" data-hub-subject="${key}">去完成 →</button>
                </span>
              </summary>
              <div class="hub-pack-steps">${v.steps.map(st => '<div>· ' + esc(st) + '</div>').join('')}</div>
            </details>`;
          }).join('') : '<div class="hub-pad">今日暂无已下发整块任务。</div>'}
        </div>
      </section>
    </div>
  </div>`;
}

// ---------- Target balancer (±0.0 drift) ----------
function computeEnTargetPlan(slots, totalTarget, mode, manualRates) {
  const target = round1(totalTarget);
  const pts = {};
  const rates = {};
  if (mode === 'manual') {
    let sum = 0;
    for (const s of slots) {
      const r = Math.max(0, Math.min(100, Number(manualRates[s.key]) || 0));
      rates[s.key] = round1(r);
      pts[s.key] = round1(s.full * r / 100);
      sum += pts[s.key];
    }
    return { pts, rates, sum: round1(sum) };
  }
  const rawPts = {};
  const minB = {};
  const maxB = {};
  if (mode === 'proportion') {
    for (const s of slots) {
      minB[s.key] = 0;
      maxB[s.key] = s.full;
      rawPts[s.key] = s.full * (target / 150);
    }
  } else {
    let sum = 0;
    for (const s of slots) {
      minB[s.key] = round1(s.full * 0.2);
      maxB[s.key] = round1(s.full * s.cap / 100);
      const w = s.key === 'grammar' ? 1.25 : s.key === 'applied' ? 1.2 : s.key === 'listening' ? 1.15 : s.key === 'reading' ? 1.05 : 0.9;
      rawPts[s.key] = Math.max(minB[s.key], Math.min(maxB[s.key], (s.full * target / 150) * w));
      sum += rawPts[s.key];
    }
    for (let g = 0; Math.abs(sum - target) > 0.05 && g < 40; g++) {
      const diff = target - sum;
      const adj = slots.filter(s => diff > 0 ? rawPts[s.key] < maxB[s.key] - 0.001 : rawPts[s.key] > minB[s.key] + 0.001);
      if (!adj.length) break;
      const pool = adj.reduce((n, s) => n + s.full, 0);
      sum = 0;
      for (const s of slots) {
        if (adj.includes(s)) rawPts[s.key] = Math.max(minB[s.key], Math.min(maxB[s.key], rawPts[s.key] + diff * (s.full / pool)));
        sum += rawPts[s.key];
      }
    }
  }
  let roundedSum = 0;
  for (const s of slots) { pts[s.key] = round1(rawPts[s.key]); roundedSum += pts[s.key]; }
  let steps = Math.round((target - roundedSum) * 10);
  const order = ['reading', 'listening', 'continuation', 'grammar', 'applied', 'cloze', 'sevenFive'];
  for (let safety = 0; steps !== 0 && safety < 200; safety++) {
    let moved = false;
    for (const k of order) {
      if (!steps) break;
      if (steps > 0 && pts[k] + 0.1 <= maxB[k] + 0.0001) { pts[k] = round1(pts[k] + 0.1); steps -= 1; moved = true; }
      else if (steps < 0 && pts[k] - 0.1 >= minB[k] - 0.0001) { pts[k] = round1(pts[k] - 0.1); steps += 1; moved = true; }
    }
    if (!moved) break;
  }
  let finalSum = 0;
  for (const s of slots) { rates[s.key] = round1((pts[s.key] / s.full) * 100); finalSum += pts[s.key]; }
  return { pts, rates, sum: round1(finalSum) };
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function mountEnglishCockpit(container, { sid, d, all, modal, toast, beep, onBackHome }) {
  const localKey = 'en-cockpit/v1/' + encodeURIComponent(sid) + '/';
  const readLocal = (k, f) => { try { const v = JSON.parse(localStorage.getItem(localKey + k)); return v ?? f; } catch { return f; } };
  const saveLocal = (k, v) => { try { localStorage.setItem(localKey + k, JSON.stringify(v)); } catch {} };

  const enState = {
    loading: true,
    error: '',
    data: null,
    entrance: !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    tab: 'vocab',
    selectedSlot: 'grammar',
    distView: 'table',
    targetTotal: 90,
    allocMode: 'efficiency',
    manualRates: {},
    subLightsOpen: true,
    splitListening: false,
    guessed: false,
    delayedIds: [],
    wbMeta: readLocal('wbMeta', {}),
    wbLocalExtra: readLocal('wbLocalExtra', []),
    wbSlot: 'all',
    wbTrack: 'all',
    wbStatus: 'all',
    grammarInputs: {},
    grammarChecked: false,
    listenIdx: 0,
    listenPlaying: false,
    listenElapsed: 0,
    listenStep: 1,
    photoNotice: ''
  };

  let listenTimer = null;
  let disposed = false;

  const DELAY_PREVIEW = [
    { id: 'ed1', title: '语法填空 · 谓语时态专项', slotKey: 'grammar', slotName: '语法填空', kind: 'new', minutes: 15, pts: 3.0 },
    { id: 'ed2', title: '语法填空 · 连词三大从句专项', slotKey: 'grammar', slotName: '语法填空', kind: 'new', minutes: 10, pts: 3.0 },
    { id: 'ed3', title: '听力 · 精听连读跨日复测', slotKey: 'listening', slotName: '听力', kind: 'overdue_review', minutes: 15, pts: 2.5 },
    { id: 'ed4', title: '阅读 A–D · 定位句精练', slotKey: 'reading', slotName: '阅读 A–D', kind: 'new', minutes: 20, pts: 3.5 }
  ];

  function mergedWordbook() {
    const cloud = (enState.data?.wordbook || []).map(x => {
      const meta = enState.wbMeta[x.word.toLowerCase()] || {};
      return {
        word: x.word,
        meaning: x.meaning || '',
        collocation: x.collocation || '',
        topicLabel: x.topicLabel || '阅读 A–D',
        sourceQId: x.sourceQId || '',
        track: meta.track || (/听/.test(x.topicLabel || '') ? '耳认' : (/语法|写作|应用文|续写/.test(x.topicLabel || '') ? '变形·表达' : '眼认')),
        count: meta.count || 1,
        status: meta.status || 'red',
        cloud: true
      };
    });
    const map = new Map(cloud.map(x => [x.word.toLowerCase(), x]));
    for (const loc of enState.wbLocalExtra) {
      const k = loc.word.toLowerCase();
      if (!map.has(k)) map.set(k, { ...loc, cloud: false });
    }
    const prio = { red: 0, yellow: 1, green: 2 };
    return [...map.values()].sort((a, b) => b.count !== a.count ? b.count - a.count : (prio[a.status] || 0) - (prio[b.status] || 0));
  }

  async function addWord({ word, meaning, collocation, topicLabel, track, sourceQId }) {
    const cleanWord = String(word || '').trim();
    if (!cleanWord) return;
    const key = cleanWord.toLowerCase();
    const prev = enState.wbMeta[key] || { count: 0, status: 'red', track: track || '眼认' };
    const nextMeta = { count: prev.count + 1, status: prev.status === 'green' ? 'yellow' : 'red', track: track || prev.track };
    enState.wbMeta[key] = nextMeta;
    saveLocal('wbMeta', enState.wbMeta);

    try {
      const res = await fetch('/api/v1/cockpit/roi', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'en_wordbook_add', day: d.day, word: cleanWord, meaning, collocation, topicLabel, sourceQId })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data?.cloud) {
        if (!enState.data.wordbook.some(x => x.word.toLowerCase() === key)) {
          enState.data.wordbook.unshift({ word: cleanWord, meaning, collocation, topicLabel, sourceQId });
        }
        toast(`已云端收录「${cleanWord}」${nextMeta.count > 1 ? '（×' + nextMeta.count + ' 高频）' : ''} · 不改燃料 100 分分母`);
      } else {
        throw new Error('local');
      }
    } catch {
      if (!enState.wbLocalExtra.some(x => x.word.toLowerCase() === key)) {
        enState.wbLocalExtra.unshift({ word: cleanWord, meaning, collocation, topicLabel, track, sourceQId, count: nextMeta.count, status: nextMeta.status });
        saveLocal('wbLocalExtra', enState.wbLocalExtra);
      }
      toast(`已收录「${cleanWord}」到本机生词本（不改燃料 100 分分母）`);
    }
    render();
  }

  function openVocabChallenge(fromWordbook = false) {
    const data = enState.data;
    if (!data) return;
    let pool = [];
    if (fromWordbook) {
      pool = mergedWordbook().filter(x => x.status !== 'green').slice(0, 25).map(x => ({
        word: x.word,
        correct: x.meaning || x.collocation || '结合语境记忆',
        note: `${x.track} · ${x.topicLabel}${x.count > 1 ? ' · ×' + x.count + ' 高频' : ''}`,
        grace: x.word.length >= 10
      }));
    } else {
      pool = (data.vocab?.recognizeItems || []).slice(0, 8);
    }
    if (!pool.length) {
      toast(fromWordbook ? '当前生词本暂无待消词条，可先从解析或原文收录。' : '当前词库暂无可抽取的辨义词条，请先进入背诵卡学习。');
      return;
    }
    const allMeanings = [...new Set([...pool.map(x => x.correct), ...(data.vocab?.recognizeItems || []).map(x => x.correct), '提高；改善', '安排；筹备', '容纳；适应', '推迟；延期'])];
    const order = shuffle(pool).slice(0, 6);
    let idx = 0, correct = 0, stage = 1, timer = null, answered = false;
    const dlg = modal(fromWordbook ? '生词本 · 三阶辨义' : '词汇燃料 · 三阶极速辨义', '<div class="en-vc-body"></div>');
    const body = dlg.querySelector('.en-vc-body');

    function showWord() {
      clearInterval(timer);
      const item = order[idx];
      if (!item) {
        body.innerHTML = `<div class="en-vc-done"><h3>${fromWordbook ? '本轮生词清障完成（不改燃料 100 分分母）' : '本轮辨义完成'}</h3><p>答对 ${correct} / ${order.length} 词。本轮仅作自查，不改正式灯色。</p><button type="button" class="hub-btn hub-btn-primary" data-vc-close="1">返回驾驶舱</button></div>`;
        body.querySelector('[data-vc-close]')?.addEventListener('click', () => dlg.close());
        return;
      }
      answered = false;
      const baseSec = stage === 1 ? 5 : (stage === 2 ? 3 : 2);
      const totalMs = (baseSec + (item.grace ? 1.5 : 0)) * 1000;
      let rem = totalMs;
      const distractors = shuffle(allMeanings.filter(m => m !== item.correct)).slice(0, 3);
      const choices = shuffle([item.correct, ...distractors]);
      body.innerHTML = `
        <div class="en-vc-stages">
          ${[1, 2, 3].map(k => `<button type="button" class="hub-btn hub-btn-sm ${stage === k ? 'hub-btn-primary' : ''}" data-vc-st="${k}">${k === 1 ? '初筛 5 秒' : k === 2 ? '巩固 3 秒' : '终审 2 秒'}</button>`).join('')}
        </div>
        <small>${fromWordbook ? '来源：我的生词本（最多抽 25 词 · 不改 100 分燃料分母）' : '示例默认秒数，长词自动放宽 +1.5 秒'} · ${idx + 1}/${order.length}</small>
        <div class="en-vc-bar"><i style="width:100%"></i></div>
        <div class="en-vc-word">${esc(item.word)}</div>
        <div class="en-vc-note">${esc(item.note || '')}</div>
        <div class="en-vc-opts">${choices.map(c => `<button type="button" class="en-vc-opt" data-vc-pick="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <button type="button" class="hub-btn hub-btn-sm" data-vc-guess="1">不认识 / 猜的（仅本轮自查）</button>
        <div class="en-vc-msg" role="status"></div>`;
      const fill = body.querySelector('.en-vc-bar i');
      const msg = body.querySelector('.en-vc-msg');
      const finish = (picked, timeout) => {
        if (answered) return;
        answered = true;
        clearInterval(timer);
        const isGuess = picked === '__GUESS__';
        const ok = !timeout && !isGuess && picked === item.correct;
        if (ok) { correct++; beep?.(); msg.textContent = stage === 3 ? '单次 2 秒命中 · 建议跨日复测' : '辨义正确'; }
        else { msg.textContent = isGuess ? '已标「不认识/猜的」· 建议再练' : (timeout ? '超时 · 建议再练' : '正确答案：' + item.correct); }
        body.querySelectorAll('.en-vc-opt').forEach(b => {
          if (b.dataset.vcPick === item.correct) b.classList.add('is-right');
          else if (b.dataset.vcPick === picked) b.classList.add('is-wrong');
          b.disabled = true;
        });
        setTimeout(() => { if (dlg.open) { idx++; showWord(); } }, 650);
      };
      body.querySelectorAll('[data-vc-st]').forEach(b => b.onclick = () => { stage = Number(b.dataset.vcSt); showWord(); });
      body.querySelectorAll('[data-vc-pick]').forEach(b => b.onclick = () => finish(b.dataset.vcPick, false));
      body.querySelector('[data-vc-guess]')?.addEventListener('click', () => finish('__GUESS__', false));
      timer = setInterval(() => {
        if (answered || !dlg.open) return clearInterval(timer);
        rem -= 100;
        fill.style.width = Math.max(0, rem * 100 / totalMs) + '%';
        if (rem <= 0) finish(null, true);
      }, 100);
    }
    dlg.addEventListener('close', () => clearInterval(timer), { once: true });
    dlg.showModal();
    showWord();
  }

  function render() {
    if (disposed) return;
    if (enState.loading) {
      container.innerHTML = '<div class="hub-card hub-pad">正在读取本人英语真实数据…</div>';
      return;
    }
    if (enState.error || !enState.data) {
      container.innerHTML = `<div class="hub-card hub-pad">读取英语专舱失败：${esc(enState.error || '请检查网络')} <button type="button" class="hub-btn hub-btn-sm" data-en-retry="1">重新读取</button></div>`;
      return;
    }
    const data = enState.data;
    const dEn = shanghaiDaysUntil('2027-06-08');
    const enGoal = Number.isFinite(data.goals?.en) ? data.goals.en : enState.targetTotal;
    const plan = computeEnTargetPlan(data.slots, enState.targetTotal, enState.allocMode, enState.manualRates);
    const selSlot = data.slots.find(s => s.key === enState.selectedSlot) || data.slots[5];
    const selTgtPts = plan.pts[selSlot.key];

    const weights = enState.splitListening ? { a1: 50, a2: 15, b1: 15, b2: 20 } : { a1: 65, a2: 0, b1: 15, b2: 20 };
    const cardRatio = data.vocab.totalCards > 0 ? Math.min(1, data.vocab.learnedCards / data.vocab.totalCards) : 0;
    const fuelA1 = Math.round(weights.a1 * cardRatio * 10) / 10;
    const fuelTotal = round1(fuelA1);

    // Drag / delay preview (never deducts stable score; deduplicates same slot)
    const delayed = DELAY_PREVIEW.filter(t => enState.delayedIds.includes(t.id));
    const newBySlot = {}, newCountBySlot = {};
    let riskPts = 0, delayMin = 0;
    for (const t of delayed) {
      delayMin += t.minutes;
      if (t.kind === 'overdue_review') riskPts += t.pts;
      else { newBySlot[t.slotKey] = Math.max(newBySlot[t.slotKey] || 0, t.pts); newCountBySlot[t.slotKey] = (newCountBySlot[t.slotKey] || 0) + 1; }
    }
    const newGap = round1(Object.values(newBySlot).reduce((n, v) => n + v, 0));
    const dedupNotes = Object.entries(newCountBySlot).filter(([, c]) => c > 1).map(([k, c]) => {
      const sl = data.slots.find(x => x.key === k);
      return `${sl?.name || k} ${c} 项合并计 1 次（${fmtPts(newBySlot[k])} 分）`;
    });

    const curScore = data.placed && Number.isFinite(data.measured) ? data.measured : 0;
    const targetPct = Math.max(4, Math.min(96, (enGoal / 150) * 100));
    const wbList = mergedWordbook();
    const wbFiltered = wbList.filter(x =>
      (enState.wbSlot === 'all' || x.topicLabel.includes(enState.wbSlot)) &&
      (enState.wbTrack === 'all' || x.track === enState.wbTrack) &&
      (enState.wbStatus === 'all' || x.status === enState.wbStatus)
    );
    const wbCleared = wbList.filter(x => x.status === 'green').length;
    const timeline = data.listening.timeline;
    const curSeg = timeline[enState.listenIdx];
    const totalListenSec = timeline.reduce((n, x) => n + x.durationSec, 0);
    const passedSec = timeline.slice(0, enState.listenIdx).reduce((n, x) => n + x.durationSec, 0) + enState.listenElapsed;

    let tabHtml = '';
    if (enState.tab === 'vocab') {
      const inflects = data.vocab.inflectionDrills || [];
      tabHtml = `<div class="en-stack">
        <div class="en-row-between">
          <div><strong>真实英语背诵库：已学 ${data.vocab.learnedCards} / ${data.vocab.totalCards} 张</strong><div class="en-muted">同步自本人已学英语背诵卡片进度。</div></div>
          <button type="button" class="hub-btn hub-btn-sm hub-btn-primary" data-en-vc="fuel">启动三阶极速辨义 →</button>
        </div>
        <div class="en-subpanel">
          <div class="en-row-between"><strong>B1 语法高频变形 · 手打填空</strong>${inflects.length ? '<button type="button" class="hub-btn hub-btn-sm hub-btn-primary" data-en-check-g="1">判卷核对</button>' : ''}</div>
          ${inflects.length ? inflects.map((q, i) => {
            const val = enState.grammarInputs[q.id] || '';
            const ok = enState.grammarChecked ? val.trim().toLowerCase() === q.answer.toLowerCase() : null;
            return `<div class="en-quiz-row">
              <div><strong>${i + 1}.</strong> ${esc(q.prompt)}</div>
              <div class="en-row-inline">
                <input type="text" data-en-g="${esc(q.id)}" value="${esc(val)}" placeholder="手动输入变形词…">
                <span class="en-muted">${esc(q.rule)}</span>
                ${ok === true ? '<span class="hub-tag is-green">正确</span>' : (ok === false ? `<span class="hub-tag is-red">应填：${esc(q.answer)}</span>` : '')}
                <button type="button" class="hub-btn hub-btn-sm" data-en-add-wb="${esc(JSON.stringify({ word: q.answer, meaning: q.prompt.slice(0, 36), collocation: q.rule, topicLabel: '语法填空', track: '变形·表达' }))}">+ 生词本</button>
              </div>
            </div>`;
          }).join('') : `<p class="en-muted">${esc(data.vocab.stockNote || '当前题库暂无可解析变形卡。')}</p>`}
        </div>
        <div class="en-subpanel" aria-label="我的生词本">
          <div class="en-row-between">
            <div class="en-row-inline">
              <strong>我的生词本</strong>
              <span class="hub-tag is-brand num">个人生词清障 ${wbCleared} / ${wbList.length} 词（独立统计，不改 100 分燃料分母）</span>
            </div>
            <button type="button" class="hub-btn hub-btn-sm hub-btn-primary" data-en-vc="wb">拉入今日三阶辨义（最多 25 词）</button>
          </div>
          <small class="en-muted">${data.wordbookCloudMode === 'radiation_pool' ? '词条、释义与出处已同步云端；高频次数与复习状态保存在当前设备。' : '生词暂存在当前设备，方便随时复习。'}</small>
          <div class="en-row-inline">
            <select data-wb-f="slot" aria-label="按来源筛选"><option value="all">全部来源题型</option>${data.slots.map(s => `<option value="${esc(s.name)}"${enState.wbSlot === s.name ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
            <select data-wb-f="track" aria-label="按轨道筛选"><option value="all">全部轨道</option>${['眼认', '耳认', '变形·表达'].map(tr => `<option value="${tr}"${enState.wbTrack === tr ? ' selected' : ''}>${tr}</option>`).join('')}</select>
            <select data-wb-f="status" aria-label="按状态筛选"><option value="all">全部状态</option><option value="red"${enState.wbStatus === 'red' ? ' selected' : ''}>新收红</option><option value="yellow"${enState.wbStatus === 'yellow' ? ' selected' : ''}>待稳黄</option><option value="green"${enState.wbStatus === 'green' ? ' selected' : ''}>已消绿</option></select>
          </div>
          <div class="en-table-wrap"><table class="en-table"><thead><tr><th>词条</th><th>语境义 / 搭配</th><th>来源</th><th>轨道</th><th>状态</th></tr></thead><tbody>
            ${wbFiltered.length ? wbFiltered.map(w => `<tr>
              <td><strong>${esc(w.word)}</strong>${w.count > 1 ? ` <span class="hub-tag is-red num">×${w.count} 高频</span>` : ''}${w.cloud ? '' : ' <span class="hub-tag">本机</span>'}</td>
              <td>${esc(w.meaning)}${w.collocation ? `<div class="en-muted">${esc(w.collocation)}</div>` : ''}</td>
              <td>${esc(w.topicLabel)}</td>
              <td><span class="hub-tag">${esc(w.track)}</span></td>
              <td><button type="button" class="hub-tag ${w.status === 'green' ? 'is-green' : (w.status === 'yellow' ? 'is-yellow' : 'is-red')}" data-en-wb-cycle="${esc(w.word)}">${w.status === 'green' ? '已消绿' : (w.status === 'yellow' ? '待稳黄' : '新收红')}</button></td>
            </tr>`).join('') : '<tr><td colspan="5" class="en-muted">暂无生词，可在「题型专项练」完整解析或词汇区一键收录。</td></tr>'}
          </tbody></table></div>
        </div>
      </div>`;
    } else if (enState.tab === 'daily') {
      tabHtml = `<div class="en-dual">
        <div class="en-subpanel"><strong>总规划师定制</strong>${data.tasks.custom.length ? data.tasks.custom.map(t => `<div class="en-item">${esc(t.title || '英语规划任务')} · ${t.minutes} 分钟 · ${t.submitted ? '已交' : '待做'}</div>`).join('') : '<p class="en-muted">暂无已发布的定制英语任务；今日英语计划 ' + data.tasks.planToday.length + ' 条。</p>'}</div>
        <div class="en-subpanel"><strong>老师布置的作业</strong>${data.tasks.teacher.length ? data.tasks.teacher.map(t => `<div class="en-item"><a href="/student/cockpit?special=1&amp;homework=${encodeURIComponent(t.id)}">${esc(t.title || '英语作业')}</a> · ${t.minutes} 分钟 · ${t.submitted ? (t.grade ? '已批改' : '已交待批') : '待作答'}</div>`).join('') : '<p class="en-muted">当前暂无已发布的老师英语作业。</p>'}</div>
      </div>`;
    } else if (enState.tab === 'practice') {
      const sample = (selSlot.samples && selSlot.samples[0]) || data.slots.find(s => s.samples?.length)?.samples?.[0] || null;
      tabHtml = `<div class="en-stack">
        <div class="en-row-inline">${data.slots.map(s => `<button type="button" class="hub-btn hub-btn-sm ${selSlot.key === s.key ? 'hub-btn-primary' : ''}" data-en-slot="${s.key}">${esc(s.name)}（${s.key === 'listening' ? '暂无音频' : s.stockCount + ' 篇'}）</button>`).join('')}</div>
        ${sample ? `<div class="en-subpanel">
          <div class="en-row-between"><strong>${esc(sample.title)}</strong><span class="hub-tag">${esc(sample.topicLabel || sample.questionType)} · 完整解析</span></div>
          ${sample.sentences?.length ? `<div class="en-analysis-box"><strong>1. 原文双语对照</strong>${sample.sentences.slice(0, 4).map(s => `<div class="en-sent">${esc(s.en)}<div class="en-muted">${esc(s.zh)}</div></div>`).join('')}</div>` : ''}
          ${sample.vocabNetwork?.length ? `<div class="en-analysis-box"><strong>2. 六维核心词网（支持一键收生词本）</strong><div class="en-row-inline">${sample.vocabNetwork.slice(0, 6).map(v => `<button type="button" class="hub-btn hub-btn-sm" data-en-add-wb="${esc(JSON.stringify({ word: v.word, meaning: v.polysemyAndPos || v.meaning || '', collocation: v.collocations || '', topicLabel: selSlot.name, track: '眼认', sourceQId: sample.qId }))}">+ 生词本 · ${esc(v.word)}</button>`).join('')}</div></div>` : ''}
          ${sample.syntaxDissections?.length ? `<div class="en-analysis-box"><strong>3. 长难句主干解剖</strong>${sample.syntaxDissections.slice(0, 2).map(sy => `<div>${esc(sy.sentence)}<div class="en-muted">【主干】${esc(sy.trunkSummary)}｜【考点】${esc(sy.gaokaoGrammarPoint)}</div></div>`).join('')}</div>` : ''}
          ${sample.questionAnalyses?.length ? `<div class="en-analysis-box"><strong>4. 逐题定位与干扰排除</strong>${sample.questionAnalyses.slice(0, 3).map(qa => `<div>第 ${esc(qa.qNo)} 题：${esc(qa.paraphraseMap || qa.analysis)}<div class="en-muted">排除：${esc(qa.distractors)}</div></div>`).join('')}</div>` : ''}
        </div>` : '<p class="en-muted">该题型暂无带完整解析的审核样题（听力音频暂未上线）。</p>'}
      </div>`;
    } else if (enState.tab === 'mistakes') {
      tabHtml = `<div class="en-subpanel"><strong>本人英语错题回灌本（共 ${data.mistakes.length} 条）</strong>
        ${data.mistakes.length ? `<div class="en-table-wrap"><table class="en-table"><thead><tr><th>日期</th><th>来源</th><th>次数</th><th>状态</th></tr></thead><tbody>${data.mistakes.map(m => `<tr><td>${esc(m.day || '—')}</td><td>${esc(m.source || m.origin)}</td><td class="num">${m.occurrences || 1}</td><td>${m.streak >= 2 ? '原题已跨日过' : (m.streak === 1 ? '待复测' : '待订正')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="en-muted">本人当前尚无英语错题记录。</p>'}
      </div>`;
    } else {
      tabHtml = `<div class="en-stack">
        <div class="en-listen-box">
          <div class="en-row-between">
            <div><strong>2026 新规听力 20 分钟时间轴参考（纯本地时间轴 · 无外链音频）</strong><div class="en-listen-sub">${esc(data.listening.note)}</div></div>
            <span class="hub-tag num">${Math.floor(passedSec / 60)}:${String(passedSec % 60).padStart(2, '0')} / ${Math.round(totalListenSec / 60)}:00</span>
          </div>
          <div><strong>${esc(curSeg.sec)}</strong> — ${esc(curSeg.phase)}</div>
          <div class="en-listen-sub">${esc(curSeg.detail)}</div>
          <div class="en-listen-track"><i style="width:${Math.min(100, Math.round(passedSec * 100 / totalListenSec))}%"></i></div>
          <div class="en-row-inline">
            <button type="button" class="hub-btn hub-btn-sm" data-en-l-toggle="1">${enState.listenPlaying ? '暂停时间轴' : '播放时间轴模拟'}</button>
            <button type="button" class="hub-btn hub-btn-sm" data-en-l-jump="0">第一节（1–5 题）</button>
            <button type="button" class="hub-btn hub-btn-sm" data-en-l-jump="1">第二节（6–20 题）</button>
            <button type="button" class="hub-btn hub-btn-sm" data-en-l-next="1">下一段 →</button>
          </div>
          <div class="en-listen-steps">${['1. 预读圈词', '2. 盲听作答(可标猜的)', '3. 错题精听标连读', '4. 漏听词入生词本'].map((st, i) => `<button type="button" class="en-l-step ${enState.listenStep === i + 1 ? 'is-active' : ''}" data-en-l-step="${i + 1}">${st}</button>`).join('')}</div>
        </div>

        <div class="en-dual">
          <div class="en-subpanel">
            <strong>周考记录与试卷拍照归档</strong>
            ${data.exams.length ? data.exams.map(ex => `<div class="en-item">${esc(ex.title)} · ${esc(ex.day || '—')} · ${Number.isFinite(ex.score) ? fmtPts(ex.score) + '/' + ex.maximum + ' 分' : esc(ex.status)}</div>`).join('') : '<p class="en-muted">本人尚无英语周考或模考成绩记录。</p>'}
            <div class="en-row-inline">
              ${data.capabilities.photoArchive ? `<a class="hub-btn hub-btn-sm hub-btn-primary" href="${esc(data.capabilities.photoUrl)}">试卷拍照上传归档 ↗</a>` : '<span class="hub-tag">拍照存储待开通</span>'}
              <button type="button" class="hub-btn hub-btn-sm" data-five="art-weekly">进入本周周考</button>
            </div>
          </div>
          <div class="en-subpanel">
            <strong>试卷上传与成绩录入说明</strong>
            <p class="en-muted">自报成绩暂未开放，请先拍照上传试卷，由老师批改后录入。未由老师核验的成绩不会计入稳拿分或翻绿灯。</p>
            <span class="hub-tag is-yellow">由老师批改后录入</span>
          </div>
        </div>
      </div>`;
    }

    container.innerHTML = `<div class="en-cockpit ${enState.entrance ? 'en-enter' : ''}">
      <section class="en-head">
        <div class="en-row-inline">
          <button type="button" class="hub-btn hub-btn-sm en-head-btn" data-en-back="1">← 全科总主页</button>
          <h1>英语专属驾驶舱</h1>
          <span class="en-badge num">新课标Ⅰ卷 150 分 · 外语 T-${dEn} 天 · ${data.paperCount} 套真题/模拟卷（共 ${data.totalBankRows} 篇）</span>
        </div>
        <div class="en-row-inline">
          ${enState.entrance ? '<button type="button" class="hub-btn hub-btn-sm en-head-btn" data-en-skip="1">跳过动效</button>' : ''}
          <button type="button" class="hub-btn hub-btn-sm en-head-btn" data-en-split="1">${enState.splitListening ? '合并听音权重' : '单拆听音辨义'}</button>
        </div>
      </section>

      <nav class="en-steps" aria-label="英语五步工作台">
        ${[
          ['vocab', '词', '词汇与语料', '已学 ' + data.vocab.learnedCards + '/' + data.vocab.totalCards + ' 卡 · 生词 ' + wbList.length, '燃料与生词'],
          ['daily', '日', '日常与作业', '定制 ' + data.tasks.custom.length + ' · 作业 ' + data.tasks.teacher.length, '今日任务分工'],
          ['practice', '练', '题型专项练', data.paperCount + ' 套卷 · ' + data.totalBankRows + ' 篇', '完整五维解析'],
          ['mistakes', '补', '错题回灌本', data.mistakes.length + ' 条记录', '回灌与复测'],
          ['listening', '验', '听力与周考', '周考 ' + data.exams.length + ' · 2026 时间轴', '归档与验收']
        ].map(([k, ch, lbl, stat, hint]) => `<button type="button" class="en-step ${enState.tab === k ? 'is-active' : ''}" data-en-step="${k}" aria-pressed="${enState.tab === k}">
          <b>${ch}</b><strong>${lbl}</strong><span class="num">${stat}</span><small>${hint}</small>
        </button>`).join('')}
      </nav>

      <section class="hub-card en-meter" aria-label="当下预估英语总得分">
        <div class="en-row-between">
          <div class="en-row-inline">
            <strong>当下预估英语总得分</strong>
            <span class="en-big num">${data.placed ? fmtPts(curScore) + ' / 150 分' : '待首次英语测评定级'}</span>
            <span class="hub-tag num">${data.goals.en ? '英语目标 ' + data.goals.en + ' 分' : '目标待设'}</span>
            ${riskPts > 0 ? `<span class="hub-tag is-yellow num">复测逾期 · 波动风险 ${fmtPts(riskPts)} 分（未扣稳拿）</span>` : ''}
          </div>
          <button type="button" class="hub-btn hub-btn-sm" data-en-dist="1">切换：${enState.distView === 'table' ? '看横条图' : '看分布表'}</button>
        </div>
        <div class="en-seg-wrap">
          <span class="en-target-lbl num" style="left:${targetPct}%">目标 ${enGoal} 分</span>
          <div class="en-seg-bar"><i class="is-stable" style="width:0%"></i><i class="is-unsteady" style="width:${data.placed ? Math.min(100, curScore * 100 / 150) : 0}%"></i><i class="is-gap"></i></div>
          <span class="en-target-line" style="left:${targetPct}%"></span>
        </div>
        <div class="en-muted num">${data.placed ? `最近实测折算 ${fmtPts(curScore)} 分（${esc(data.latestExam?.title || '')}） · 暂未拆出跨日稳拿分` : '尚未有已核验英语测评成绩；完成后将自动区分已稳拿 / 已会未稳·风险 / 待开发。'}</div>
        ${enState.distView === 'table'
          ? `<div class="en-table-wrap"><table class="en-table"><thead><tr><th>题型</th><th>满分</th><th>可用题库</th><th>目标分配</th></tr></thead><tbody>${data.slots.map(s => `<tr><td><strong>${esc(s.name)}</strong></td><td class="num">${s.full}</td><td class="num">${s.key === 'listening' ? '音频待上线' : s.stockCount + ' 篇'}</td><td class="num">${fmtPts(plan.pts[s.key])} 分（${plan.rates[s.key]}%）</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="en-dist-bars">${data.slots.map(s => `<div class="en-dist-row"><strong>${esc(s.name)}</strong><div class="en-dist-track"><span style="left:${Math.min(98, (plan.pts[s.key] / s.full) * 100)}%"></span></div><span class="num">${fmtPts(plan.pts[s.key])}/${s.full}</span></div>`).join('')}</div>`}
      </section>

      <section class="hub-card en-pad" aria-label="词汇燃料舱">
        <div class="en-row-between">
          <div class="en-row-inline"><strong>第 0 号前置靶点 · 词汇燃料舱</strong><span class="hub-tag is-brand num">独立燃料 ${fmtPts(fuelTotal)} / 100 分（不叠入 150 分卷面）</span></div>
          <span class="en-muted">权重为可调示例默认值 · 真实已学 ${data.vocab.learnedCards}/${data.vocab.totalCards} 卡</span>
        </div>
        <div class="en-fuel-grid">
          <div class="en-fuel-item"><div class="en-row-between"><span>${enState.splitListening ? 'A1 见脸认义' : 'A1 见脸+听音辨义'}</span><span class="num">${fmtPts(fuelA1)}/${weights.a1}</span></div><div class="en-bar"><i style="width:${Math.round(cardRatio * 100)}%"></i></div></div>
          ${enState.splitListening ? `<div class="en-fuel-item"><div class="en-row-between"><span>A2 听音辨义（单拆）</span><span class="num">0.0/${weights.a2}</span></div><div class="en-bar"><i style="width:0%"></i></div></div>` : ''}
          <div class="en-fuel-item"><div class="en-row-between"><span>B1 语法高频变形</span><span class="num">待测/${weights.b1}</span></div><div class="en-bar"><i style="width:0%"></i></div></div>
          <div class="en-fuel-item"><div class="en-row-between"><span>B2 作文准确表达</span><span class="num">待测/${weights.b2}</span></div><div class="en-bar"><i style="width:0%"></i></div></div>
        </div>
        <div class="en-row-inline">
          <button type="button" class="hub-btn hub-btn-sm hub-btn-primary" data-en-vc="fuel">三阶极速辨义 →</button>
          <button type="button" class="hub-btn hub-btn-sm" data-en-tab="vocab">去语法变形与生词本</button>
        </div>
      </section>

      <section class="hub-card" aria-label="7 大题型得分率靶盘">
        <header>
          <h2>7 大题型得分率靶盘（合计 150 分）</h2>
          <div class="en-row-inline">
            <label class="en-check"><input type="checkbox" id="enGuessBox"${enState.guessed ? ' checked' : ''}> 我猜的 / 没把握</label>
            <span class="hub-tag is-brand num">拆解合计 ${fmtPts(plan.sum)} 分</span>
          </div>
        </header>
        <div class="en-target-bar">
          <div class="en-row-inline">
            <span class="en-muted">目标总分：</span>
            ${[75, 90, 105, 120].map(v => `<button type="button" class="hub-btn hub-btn-sm ${enState.targetTotal === v ? 'hub-btn-primary' : ''}" data-en-preset="${v}">${v} 分</button>`).join('')}
          </div>
          <div class="en-row-inline">
            <button type="button" class="hub-btn hub-btn-sm ${enState.allocMode === 'efficiency' ? 'hub-btn-primary' : ''}" data-en-mode="efficiency">性价比上限优先</button>
            <button type="button" class="hub-btn hub-btn-sm ${enState.allocMode === 'proportion' ? 'hub-btn-primary' : ''}" data-en-mode="proportion">按分值等比例</button>
            <button type="button" class="hub-btn hub-btn-sm ${enState.allocMode === 'manual' ? 'hub-btn-primary' : ''}" data-en-mode="manual">手动微调</button>
          </div>
        </div>
        <div class="en-slots-grid">
          ${data.slots.map(s => `<div class="en-slot ${s.wide ? 'is-wide' : ''} ${enState.selectedSlot === s.key ? 'is-selected' : ''}" role="button" tabindex="0" data-en-slot="${s.key}">
            <div class="en-row-between"><strong>${esc(s.name)}</strong><span class="en-muted num">${s.full} 分</span></div>
            <div class="en-muted num">${esc(s.countText)} · ${s.key === 'listening' ? '音频待上线' : s.stockCount + ' 篇语篇'}</div>
            <div class="num"><strong>目标 ${fmtPts(plan.pts[s.key])} 分（${plan.rates[s.key]}%）</strong></div>
            ${enState.allocMode === 'manual' ? `<label class="en-muted" onclick="event.stopPropagation()">目标率 <input type="number" min="0" max="100" value="${plan.rates[s.key]}" data-en-manual="${s.key}" style="width:60px"></label>` : ''}
            ${s.hasSubLights ? `<button type="button" class="hub-btn hub-btn-sm" data-en-sublights="1">${enState.subLightsOpen ? '收起单点规则子灯' : '展开 9 类单点规则子灯 ↗'}</button>` : ''}
          </div>`).join('')}
        </div>
        ${enState.subLightsOpen ? `<div class="en-sublights">
          <strong>语法填空 · 唯一 9 类单点规则子灯</strong>
          <div class="en-muted">无提示词（4 类）</div>
          <div class="en-sub-grid">${data.grammarSubLights.unhinted.map(x => `<div class="en-sub-item"><i class="sc-dot sc-gray"></i>${esc(x.label)}</div>`).join('')}</div>
          <div class="en-muted">有提示词（5 类）</div>
          <div class="en-sub-grid">${data.grammarSubLights.hinted.map(x => `<div class="en-sub-item"><i class="sc-dot sc-gray"></i>${esc(x.label)}</div>`).join('')}</div>
        </div>` : ''}
        <div class="en-contrib">
          <div class="en-row-between"><strong>当前主攻靶点 · 分数贡献账单（${esc(selSlot.name)}）</strong><span class="hub-tag is-brand num">目标分位 ${fmtPts(selTgtPts)} / ${selSlot.full} 分</span></div>
          <div class="en-dual">
            <div class="en-box is-pending"><strong>初练待稳（琥珀黄）</strong><br>单次达标只记入「已会未稳·风险」，<strong>不提前记入已稳拿分</strong>。</div>
            <div class="en-box is-win"><strong>跨日连过 · 已稳拿（绿）</strong><br>${data.placed ? `当前实测 ${fmtPts(curScore)} 分，达标后按真实复核结果推进单科与全科差额。` : '首次正式测评定级后，再核对单科与全科目标差距。'}</div>
          </div>
          ${enState.guessed ? '<span class="hub-tag is-yellow">已勾选「我猜的」：本题不计入有效得分率，建议入生词本重测。</span>' : ''}
        </div>
      </section>

      <section class="hub-card en-pad" aria-label="拖拉顺延三级联动预览">
        <div class="en-row-between">
          <strong>拖拉 / 顺延任务 · 三级联动预览（规则演示）</strong>
          <div class="en-row-inline"><button type="button" class="hub-btn hub-btn-sm" data-en-delay-demo="1">演示拖拉语法 2 项 + 复测 1 项</button><button type="button" class="hub-btn hub-btn-sm" data-en-delay-reset="1">重置</button></div>
        </div>
        <div class="en-delay-grid">
          ${DELAY_PREVIEW.map(t => {
            const on = enState.delayedIds.includes(t.id);
            return `<div class="en-delay-row ${on ? 'is-on' : ''}"><div><strong>${esc(t.title)}</strong><div class="en-muted num">${t.slotName} · ${t.kind === 'overdue_review' ? '逾期复测（波动风险）' : '新任务'} · ${fmtPts(t.pts)} 分 · ${t.minutes} 分钟</div></div><button type="button" class="hub-btn hub-btn-sm ${on ? 'hub-btn-primary' : ''}" data-en-delay="${t.id}">${on ? '撤回' : '顺延明天'}</button></div>`;
          }).join('')}
        </div>
        <div class="en-delay-levels num">
          <div><small>第 1 级 · 靶点影响（同靶点去重）</small><strong>${newGap > 0 ? '预期缺口 +' + fmtPts(newGap) + ' 分' : '暂无新任务缺口'}</strong>${dedupNotes.length ? `<div>${dedupNotes.map(esc).join('；')}</div>` : ''}${riskPts > 0 ? `<div class="lw-warn">逾期复测：波动风险 ${fmtPts(riskPts)} 分</div>` : ''}</div>
          <div><small>第 2 级 · 英语稳拿分保护</small><strong>不扣减已稳拿分</strong><div>仅拉大本周预期缺口，不扣减已确认得分。</div></div>
          <div><small>第 3 级 · 追回时长建议</small><strong>${delayMin > 0 ? '明日补 ' + delayMin + ' 分钟可追回' : '按原节奏推进'}</strong><div>全科目标差额同步联动。</div></div>
        </div>
      </section>

      <details class="hub-card en-pad">
        <summary style="cursor:pointer;font-weight:700;">得分率喂任务规则与四象限调速说明（点击展开）</summary>
        <p class="en-muted" style="margin-top:8px;">0–35% 先补高频词义与题型模板；35–60% 专项精练+完整解析；60–80% 跨日抽测与排除干扰；80%+ 隔日保温并转攻大块写作。高完成不涨分时优先复核猜题假过关或换题面举一反三，连续 2–3 周再建议调整目标。</p>
      </details>

      <section class="hub-card" id="enWorkbench" aria-label="英语专属功能工作区">
        <div class="en-tabs" role="tablist">
          ${[['vocab', '词汇与语料'], ['daily', '日常与作业'], ['practice', '题型专项练'], ['mistakes', '错题回灌本'], ['listening', '听力与周考']].map(([k, l]) => `<button type="button" class="en-tab ${enState.tab === k ? 'is-active' : ''}" data-en-tab="${k}">${l}</button>`).join('')}
        </div>
        <div class="en-pad">${tabHtml}</div>
      </section>
    </div>`;
  }

  function onClick(ev) {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    if (t.closest('[data-en-back]')) return onBackHome?.();
    if (t.closest('[data-en-retry]')) return void load();
    if (t.closest('[data-en-skip]')) { enState.entrance = false; render(); return; }
    if (t.closest('[data-en-split]')) { enState.splitListening = !enState.splitListening; render(); return; }
    if (t.closest('[data-en-dist]')) { enState.distView = enState.distView === 'table' ? 'bars' : 'table'; render(); return; }
    if (t.closest('[data-en-sublights]')) { ev.stopPropagation(); enState.subLightsOpen = !enState.subLightsOpen; render(); return; }
    const vc = t.closest('[data-en-vc]');
    if (vc) return openVocabChallenge(vc.dataset.enVc === 'wb');
    const pre = t.closest('[data-en-preset]');
    if (pre) { enState.targetTotal = Number(pre.dataset.enPreset); render(); return; }
    const mode = t.closest('[data-en-mode]');
    if (mode) {
      if (mode.dataset.enMode === 'manual') {
        const cur = computeEnTargetPlan(enState.data.slots, enState.targetTotal, enState.allocMode, enState.manualRates);
        enState.manualRates = { ...cur.rates };
      }
      enState.allocMode = mode.dataset.enMode;
      render();
      return;
    }
    const sl = t.closest('[data-en-slot]');
    if (sl) { enState.selectedSlot = sl.dataset.enSlot; render(); return; }
    const stepBtn = t.closest('[data-en-step]');
    if (stepBtn) {
      enState.tab = stepBtn.dataset.enStep;
      render();
      container.querySelector('#enWorkbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const tab = t.closest('[data-en-tab]');
    if (tab) { enState.tab = tab.dataset.enTab; render(); return; }
    const wbAdd = t.closest('[data-en-add-wb]');
    if (wbAdd) {
      try { void addWord(JSON.parse(wbAdd.dataset.enAddWb)); } catch {}
      return;
    }
    const wbCyc = t.closest('[data-en-wb-cycle]');
    if (wbCyc) {
      const k = wbCyc.dataset.enWbCycle.toLowerCase();
      const prev = enState.wbMeta[k] || { count: 1, status: 'red' };
      prev.status = prev.status === 'red' ? 'yellow' : (prev.status === 'yellow' ? 'green' : 'red');
      enState.wbMeta[k] = prev;
      saveLocal('wbMeta', enState.wbMeta);
      render();
      return;
    }
    if (t.closest('[data-en-check-g]')) { enState.grammarChecked = true; render(); return; }
    const dl = t.closest('[data-en-delay]');
    if (dl) {
      const id = dl.dataset.enDelay;
      enState.delayedIds = enState.delayedIds.includes(id) ? enState.delayedIds.filter(x => x !== id) : [...enState.delayedIds, id];
      render();
      return;
    }
    if (t.closest('[data-en-delay-demo]')) { enState.delayedIds = ['ed1', 'ed2', 'ed3']; render(); return; }
    if (t.closest('[data-en-delay-reset]')) { enState.delayedIds = []; render(); return; }
    if (t.closest('[data-en-l-toggle]')) {
      enState.listenPlaying = !enState.listenPlaying;
      clearInterval(listenTimer);
      if (enState.listenPlaying) {
        listenTimer = setInterval(() => {
          const seg = enState.data.listening.timeline[enState.listenIdx];
          enState.listenElapsed += 5;
          if (enState.listenElapsed >= seg.durationSec) {
            enState.listenElapsed = 0;
            if (enState.listenIdx < enState.data.listening.timeline.length - 1) enState.listenIdx++;
            else enState.listenPlaying = false;
          }
          if (!disposed && enState.tab === 'listening') render();
        }, 600);
      }
      render();
      return;
    }
    const lj = t.closest('[data-en-l-jump]');
    if (lj) { enState.listenIdx = Number(lj.dataset.enLJump); enState.listenElapsed = 0; render(); return; }
    if (t.closest('[data-en-l-next]')) { enState.listenIdx = (enState.listenIdx + 1) % enState.data.listening.timeline.length; enState.listenElapsed = 0; render(); return; }
    const ls = t.closest('[data-en-l-step]');
    if (ls) { enState.listenStep = Number(ls.dataset.enLStep); render(); }
  }

  function onChange(ev) {
    const t = ev.target;
    if (t.id === 'enGuessBox') { enState.guessed = t.checked; render(); }
    if (t.dataset?.wbF) {
      if (t.dataset.wbF === 'slot') enState.wbSlot = t.value;
      if (t.dataset.wbF === 'track') enState.wbTrack = t.value;
      if (t.dataset.wbF === 'status') enState.wbStatus = t.value;
      render();
    }
    if (t.dataset?.enManual) { enState.manualRates[t.dataset.enManual] = Number(t.value) || 0; render(); }
  }
  function onInput(ev) {
    const t = ev.target;
    if (t.dataset?.enG) enState.grammarInputs[t.dataset.enG] = t.value;
  }

  container.addEventListener('click', onClick);
  container.addEventListener('change', onChange);
  container.addEventListener('input', onInput);

  async function load() {
    enState.loading = true; enState.error = ''; render();
    try {
      const r = await fetch('/api/v1/cockpit/roi?bench=english', { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const json = await r.json();
      if (disposed) return;
      enState.data = json.data;
      enState.targetTotal = Number.isFinite(json.data?.goals?.en) ? json.data.goals.en : 90;
      const plan = computeEnTargetPlan(json.data.slots, enState.targetTotal, 'efficiency', {});
      enState.manualRates = { ...plan.rates };
      enState.loading = false;
      render();
      if (enState.entrance) setTimeout(() => { enState.entrance = false; container.querySelector('.en-enter')?.classList.remove('en-enter'); }, 650);
    } catch (e) {
      if (disposed) return;
      enState.loading = false;
      enState.error = e?.message || '读取失败';
      render();
    }
  }
  void load();

  return {
    dispose() {
      disposed = true;
      clearInterval(listenTimer);
      container.removeEventListener('click', onClick);
      container.removeEventListener('change', onChange);
      container.removeEventListener('input', onInput);
    }
  };
}

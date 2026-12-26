import { gradeAnswerSmart, SMART_PASS_HINT } from './grade-answer-smart.mjs';

export const HUMANITIES_SUBJECTS = new Set(['cn', 'hist', 'geo', 'politics']);
export const MIN_SELF_CHECK_COOLDOWN_MS = 2000;

const HUMANITIES_PATTERN = /^(?:cn|chinese|hist|history|geo|geography|politics|pol|语文|历史|地理|政治)$/iu;
const GIVE_UP_PATTERN = /^(?:不会|不会背|不知道|忘了|忘记了|没背|略|无|暂时不会|不记得了?|答不出|\?|？)+$/u;
const LEAD_CONNECTOR = /^(?:(?:参考答案|答案|答)(?:\s*[:：、]|\s*$)|(?:原因|影响|措施|意义|结果|表现|作用|目的|特点|结论|要点)\s*[:：]|(?:主要表现为|主要体现为|主要包括|主要有|包括|表现为|具体如下|例如|比如|具体来说|首先|其次|再次|然后|随后|最后|总之|因而|因此|由此可知|从而|所以|可见|综上所述|此外|同时|由此可见|这说明了?|这表明了?|这意味着|即|也就是|就是说)(?!是以))[\s:：,，]*/u;
const INLINE_CONNECTOR = /主要表现为|主要体现为|主要包括|具体如下|由此可知|由此可见|综上所述|(?:首先|其次|再次|然后|随后|因此|此外)(?=\p{Script=Han})|(?<!之)所以(?=\p{Script=Han})/gu;
const NEGATION = /(?:并非|不是|不再|不能|不会|不可|并未|没有|未能|无需|不得|否认|难以|拒绝|反对|缺少|缺乏|遗漏|漏写|漏掉|不含|不包括|少了|未|非|无|不)(?:真正|实际|有效|全面|显著|及时|继续|再次|地)*$/u;
const SYNONYM_MAP = [
  [/中国共产党/gu, '中共'],
  [/中国人民政治协商会议全国委员会/gu, '全国政协'],
  [/全国人民代表大会/gu, '全国人大'],
  [/世界贸易组织|wto/gu, '世贸组织'],
  [/从根本上/gu, '根本上'],
  [/人民群众/gu, '群众'],
  [/意味着/gu, '说明'],
  [/提升/gu, '提高'],
  [/推动/gu, '促进'],
  [/增强/gu, '加强'],
  [/完善/gu, '健全'],
  [/确立/gu, '建立'],
  [/产生/gu, '形成'],
  [/导致/gu, '引起'],
  [/阻碍/gu, '妨碍'],
  [/保障/gu, '保证'],
  [/维护/gu, '保护'],
  [/体现/gu, '反映'],
  [/坚持/gu, '贯彻'],
  [/显著/gu, '明显'],
  [/首要/gu, '主要']
];
const STOP_WORDS = new Set([
  '以及', '通过', '对于', '进行', '具有', '可以', '应当', '必须', '不断', '更加',
  '进一步', '方面', '过程', '的是', '我们', '他们', '它们', '这个', '那个', '因为',
  '所以', '但是', '而且', '或者', '如果', '那么', '虽然', '同时', '其中', '从而',
  '为了', '由于', '关于', '按照', '根据', '成为', '作为', '能够', '需要', '应该',
  '有利于', '有助于'
]);

const text = value => typeof value === 'string' || typeof value === 'number' ? String(value) : '';
const compactText = value => text(value)
  .normalize('NFKC')
  .replace(/\{\{image:\d+\}\}/gu, '')
  .replace(/https?:\/\/\S+/gu, '')
  .replace(/[\s\p{P}\u200b\u2060\ufeff]/gu, '')
  .toLowerCase();

export function isHumanitiesRecitationSubject(subjectKey) {
  return HUMANITIES_PATTERN.test(text(subjectKey).trim());
}

export function isGiveUpAnswer(value) {
  const cleaned = text(value).replace(/[\s\u200b\u2060\ufeff。.!！,，;；]+/gu, '').trim();
  if (!cleaned) return true;
  return GIVE_UP_PATTERN.test(cleaned);
}

function cleanReferenceText(raw) {
  let value = text(raw)
    .replace(/^\s*(?:参考答案|答案|答)\s*[:：]\s*/u, '')
    .replace(/\{\{image:\d+\}\}/gu, '')
    .replace(/https?:\/\/\S+/gu, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  const isMultiNumbered = /[（(]\s*2\s*[）)]|②|\n\s*2[.．、]/u.test(value);
  if (!isMultiNumbered) {
    value = value.replace(/^\s*(?:[（(]\s*(?:[Il|]|1)\s*[）)]|①|1[.．、](?!\d))\s*/u, '').trim();
  }
  value = value.replace(/[:：]\s*$/u, '').trim();
  return value;
}

function stripConnectorsAndParticles(value) {
  let cleaned = text(value).trim();
  cleaned = cleaned.replace(/^\s*(?:\([0-9一二三四五六七八九十]+\)|[（(][0-9一二三四五六七八九十]+[）)]|[①-⑳]|[0-9一二三四五六七八九十]+[、.)．])\s*/u, '');
  let guard = 0;
  while (LEAD_CONNECTOR.test(cleaned) && guard++ < 6) {
    cleaned = cleaned.replace(LEAD_CONNECTOR, '').trim();
  }
  return cleaned.trim();
}

export function normalizeRecitationText(value) {
  let s = text(value).normalize('NFKC')
    .replace(/\{\{image:\d+\}\}/gu, '')
    .replace(/https?:\/\/\S+/gu, '')
    .replace(INLINE_CONNECTOR, '')
    .replace(/[呢吧啊呀嘛]+(?=[，,；;。！？\s]|$)/gu, '')
    .replace(/[\s\p{P}\u200b\u2060\ufeff]/gu, '')
    .toLowerCase();
  for (const [pattern, replacement] of SYNONYM_MAP) {
    s = s.replace(pattern, replacement);
  }
  s = s
    .replace(/(奠定|建立|形成|引起|促进|提高|扩大|增加|减少|改善|健全|加强|实现|提供|完成|开辟|开启|反映|贯彻)了/gu, '$1')
    .replace(/的(?=基础|条件|格局|局面|作用|能力|水平|进程|前提|保证|目标|要求)/gu, '')
    .replace(/(?:[呢吧啊呀吗嘛]|罢了|而已)+$/gu, '');
  return s;
}

function extractKeywords(clause) {
  const norm = normalizeRecitationText(clause);
  if (!norm) return [];
  const rawTokens = text(clause)
    .normalize('NFKC')
    .split(/[\s\p{P}的了地得着过和与及并而或被把在从向对由为让使以]+/u)
    .map(tok => normalizeRecitationText(tok))
    .filter(tok => tok.length >= 2 && !STOP_WORDS.has(tok));
  if (rawTokens.length >= 2) {
    return [...new Set(rawTokens)].slice(0, 8);
  }
  // Fallback: non-overlapping 2-char shingles for continuous Chinese phrases without particles.
  const hanOnly = norm.replace(/[^\p{Script=Han}a-z0-9]/gu, '');
  const grams = [];
  for (let i = 0; i + 2 <= hanOnly.length; i += 2) {
    const g = hanOnly.slice(i, i + 2);
    if (!STOP_WORDS.has(g)) grams.push(g);
  }
  if (hanOnly.length % 2 === 1 && hanOnly.length >= 3) {
    const tail = hanOnly.slice(-2);
    if (!STOP_WORDS.has(tail)) grams.push(tail);
  }
  return [...new Set(grams.length ? grams : [norm])].slice(0, 8);
}

function splitSingleExpectedToPoints(raw) {
  const cleaned = cleanReferenceText(raw);
  if (!cleaned) return [];
  // Normalize numbered markers into explicit line breaks before coarse splitting.
  const marked = cleaned
    .replace(/(?:^|[\n；;，,。])\s*(?=(?:[①-⑳]|[0-9一二三四五六七八九十]+[、.)．]|[（(][0-9一二三四五六七八九十]+[）)])\s*[\p{Script=Han}A-Za-z0-9])/gu, '\n')
    .replace(/([①-⑳]|[（(]\d{1,2}[）)])/gu, '\n$1');

  const coarse = marked
    .split(/[\n;；。!！?？]+/u)
    .map(stripConnectorsAndParticles)
    .filter(part => compactText(part).length > 0);

  let atomic = [];
  if (coarse.length > 1) {
    for (const clause of coarse) {
      if (compactText(clause).length > 18 && /[，,、]/u.test(clause)) {
        const sub = clause.split(/[，,、]+/u).map(stripConnectorsAndParticles).filter(p => compactText(p).length > 0);
        if (sub.length > 1) {
          atomic.push(...mergeTinyFragments(sub));
          continue;
        }
      }
      atomic.push(clause);
    }
  } else if (coarse.length === 1) {
    const only = coarse[0];
    if (/[，,、]/u.test(only)) {
      const sub = only.split(/[，,、]+/u).map(stripConnectorsAndParticles).filter(p => compactText(p).length > 0);
      atomic = sub.length > 1 ? mergeTinyFragments(sub) : [only];
    } else {
      atomic = [only];
    }
  }

  // Deduplicate by normalized text while keeping order.
  const seen = new Set();
  const deduped = [];
  for (const item of atomic) {
    const norm = normalizeRecitationText(item);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    deduped.push(item);
  }

  // Cap to 12 points per blank so self-check lists remain usable.
  const maxPoints = 12;
  if (deduped.length <= maxPoints) return deduped;
  return [...deduped.slice(0, maxPoints - 1), deduped.slice(maxPoints - 1).join('；')];
}

function mergeTinyFragments(parts) {
  // Parallel short keywords (e.g. 政治、经济、文化) are independent.
  if (parts.every(part => compactText(part).length >= 2)) return parts;
  const merged = [];
  for (const part of parts) {
    const len = compactText(part).length;
    if (merged.length && len < 3) {
      merged[merged.length - 1] = `${merged[merged.length - 1]}，${part}`;
    } else if (len < 3 && parts.length > 1) {
      // Carry forward by pushing now; next item can absorb if needed.
      merged.push(part);
    } else {
      merged.push(part);
    }
  }
  if (merged.length > 1 && compactText(merged[0]).length < 3) {
    merged[1] = `${merged[0]}，${merged[1]}`;
    merged.shift();
  }
  return merged;
}

export function extractRecitationKeyPoints(expectedList, { subject = '' } = {}) {
  const list = Array.isArray(expectedList) ? expectedList : [expectedList];
  const points = [];
  list.forEach((raw, blankIndex) => {
    if (typeof raw !== 'string' || !raw.trim()) return;
    // Strip slash-only synonym alternatives from the display? Keep original phrasing for clarity.
    const pieces = splitSingleExpectedToPoints(raw);
    for (const piece of pieces) {
      const normalized = normalizeRecitationText(piece);
      if (!normalized) continue;
      const index = points.length;
      points.push({
        id: `p${index}`,
        index,
        blankIndex,
        text: piece,
        normalized,
        keywords: extractKeywords(piece),
        ...(subject ? { subject } : {})
      });
    }
  });
  return points;
}

export function isLongSubjectiveRecitationCard(card = {}) {
  const subjectKey = card.subjectKey ?? card.subject_key ?? '';
  if (!isHumanitiesRecitationSubject(subjectKey)) return false;
  if (card.answer_mode === 'manual' || card.answerMode === 'manual') return true;
  let answers = card.answers;
  if (typeof answers === 'string') {
    try { answers = JSON.parse(answers); } catch { answers = [answers]; }
  }
  if (Array.isArray(answers) && answers.length) {
    const cleanList = answers.filter(a => typeof a === 'string' && a.trim());
    const maxLen = Math.max(0, ...cleanList.map(a => compactText(a).length));
    const totalLen = cleanList.reduce((sum, a) => sum + compactText(a).length, 0);
    if (maxLen >= 14 || totalLen >= 18) return true;
    const pts = extractRecitationKeyPoints(cleanList, { subject: subjectKey });
    if (pts.length >= 2) return true;
  }
  const content = text(card.teacher_recite_content ?? card.teacherContent ?? '');
  const blanks = Number(card.blankCount ?? card.blank_count ?? (text(card.student_test_content ?? card.content).match(/\{\{blank\}\}/g) || []).length);
  return blanks === 1 && compactText(content).length >= 24;
}

function hasNegationConflict(normGiven, normTarget) {
  let start = normGiven.indexOf(normTarget);
  let foundPositive = false;
  let foundNegated = false;
  while (start !== -1) {
    const before = normGiven.slice(Math.max(0, start - 10), start);
    const after = normGiven.slice(start + normTarget.length);
    if (NEGATION.test(before) || /^(?:是错误|不正确|不成立|不对)/u.test(after)) {
      foundNegated = true;
    } else {
      foundPositive = true;
    }
    start = normGiven.indexOf(normTarget, start + normTarget.length);
  }
  return { foundPositive, foundNegated };
}

function pointMatchesSubmitted(normSubmitted, point) {
  if (!normSubmitted || !point?.normalized) return false;
  const target = point.normalized;
  const direct = hasNegationConflict(normSubmitted, target);
  if (direct.foundNegated) return false;
  if (direct.foundPositive) return true;

  // Allow keyword coverage fallback only for substantive points (>= 7 chars).
  if (target.length >= 7 && Array.isArray(point.keywords) && point.keywords.length >= 2) {
    let hits = 0;
    let negated = false;
    for (const kw of point.keywords) {
      if (!kw || kw.length < 2) continue;
      const check = hasNegationConflict(normSubmitted, kw);
      if (check.foundNegated) negated = true;
      else if (check.foundPositive) hits++;
    }
    if (negated) return false;
    return hits === point.keywords.length;
  }
  return false;
}

export function classifyRecitationStatus({
  hitCount = 0,
  totalCount = 0,
  missedCount = null,
  source = 'rule',
  quickAction = null,
  gaveUp = false
} = {}) {
  if (gaveUp || quickAction === 'unmastered' || quickAction === 'failed') {
    return { cardStatus: 'failed', cardLight: 'red' };
  }
  const total = Math.max(0, Number(totalCount) || 0);
  const hit = Math.max(0, Math.min(total, Number(hitCount) || 0));
  const missed = missedCount == null ? Math.max(0, total - hit) : Math.max(0, Number(missedCount) || 0);

  if (!total) return { cardStatus: 'failed', cardLight: 'red' };
  if (missed === 0 && hit >= total) {
    return { cardStatus: 'passed', cardLight: 'green' };
  }
  if (source === 'self') {
    if (hit > 0 && missed >= 1 && missed <= 2 && missed <= total / 2) {
      return { cardStatus: 'partial', cardLight: 'yellow' };
    }
    return { cardStatus: 'failed', cardLight: 'red' };
  }
  if (hit > 0 && missed <= total / 2) {
    return { cardStatus: 'partial', cardLight: 'yellow' };
  }
  return { cardStatus: 'failed', cardLight: 'red' };
}

export function gradeRecitationKeyPoints({
  subjectKey = '',
  submittedParts = [],
  expectedParts = [],
  gaveUp = false,
  blankPrompts = [],
  prompt = ''
} = {}) {
  const keyPoints = extractRecitationKeyPoints(expectedParts, { subject: subjectKey });
  const totalCount = keyPoints.length;
  const submittedList = Array.isArray(submittedParts) ? submittedParts : [submittedParts];
  const expectedList = Array.isArray(expectedParts) ? expectedParts : [expectedParts];
  const allBlankOrGiveUp = gaveUp || expectedList.every((_, i) => isGiveUpAnswer(submittedList[i]));

  if (allBlankOrGiveUp) {
    const annotated = keyPoints.map(pt => ({ id: pt.id, index: pt.index, blankIndex: pt.blankIndex, text: pt.text, hit: false }));
    const missedPoints = annotated.map(pt => pt.text);
    const missedPointIndexes = annotated.map(pt => pt.index + 1);
    const partResults = expectedList.map((expected, idx) => ({
      submitted: submittedList[idx]?.trim() || null,
      expected,
      correct: false,
      missing: annotated.filter(pt => pt.blankIndex === idx).map(pt => pt.text),
      feedback: gaveUp ? '已标记「不会」，请对照标答与采分点复盘' :
        (submittedList[idx]?.trim() ? '未掌握，请对照采分点记忆' : '未作答')
    }));
    return {
      keyPoints: annotated,
      hitCount: 0,
      totalCount,
      missedPoints,
      missedPointIndexes,
      cardStatus: 'failed',
      cardLight: 'red',
      statusSource: 'rule',
      partResults,
      feedback: gaveUp
        ? `已标记「不会」（命中 0/${totalCount} 个采分点），请对照标准答案逐点记忆`
        : `命中 0/${totalCount} 个采分点（未掌握）${missedPoints.length ? `，缺失要点：「${missedPoints.slice(0, 6).join('」「')}」` : ''}`
    };
  }

  const partResults = [];
  const annotated = keyPoints.map(pt => ({ id: pt.id, index: pt.index, blankIndex: pt.blankIndex, text: pt.text, hit: false }));

  for (let idx = 0; idx < expectedList.length; idx++) {
    const expected = expectedList[idx];
    const actualRaw = typeof submittedList[idx] === 'string' ? submittedList[idx].trim() : '';
    const blankPts = annotated.filter(pt => pt.blankIndex === idx);
    if (!actualRaw || isGiveUpAnswer(actualRaw)) {
      partResults.push({
        submitted: actualRaw || null,
        expected,
        correct: false,
        missing: blankPts.map(pt => pt.text),
        feedback: actualRaw ? '已标记不会，请对照采分点记忆' : '未作答'
      });
      continue;
    }

    const smart = gradeAnswerSmart(actualRaw, expected, {
      subject: subjectKey,
      questionType: '填空',
      prompt,
      blankPrompt: blankPrompts[idx] || ''
    });
    if (smart.correct) {
      for (const pt of blankPts) pt.hit = true;
      partResults.push({
        submitted: actualRaw,
        expected,
        correct: true,
        feedback: `命中 ${blankPts.length}/${blankPts.length} 个采分点，${SMART_PASS_HINT}`,
        missing: []
      });
      continue;
    }

    const normSubmitted = normalizeRecitationText(actualRaw);
    const literal = /原文|逐字|默写|一字不差/u.test(prompt);
    let remaining = literal ? compactText(actualRaw.replace(/[①-⑳]|[（(]\d+[）)]/gu,'')) : '';
    const missedForBlank = [];
    for (const pt of blankPts) {
      const sourcePt = keyPoints[pt.index];
      const short = blankPts.length === 1 && sourcePt.normalized.length <= 5;
      let hit;
      if (literal) {
        const words = compactText(pt.text);
        hit = remaining.startsWith(words);
        if (hit) remaining = remaining.slice(words.length);
        if (pt === blankPts.at(-1) && remaining) hit = false;
      } else {
        hit = short ? normSubmitted === sourcePt.normalized : pointMatchesSubmitted(normSubmitted, sourcePt);
      }
      pt.hit = hit;
      if (!hit) missedForBlank.push(pt.text);
    }
    const hitBlank = blankPts.length - missedForBlank.length;
    const blankCorrect = blankPts.length > 0 && missedForBlank.length === 0;
    partResults.push({
      submitted: actualRaw,
      expected,
      correct: blankCorrect,
      missing: missedForBlank,
      feedback: blankCorrect
        ? `命中 ${hitBlank}/${blankPts.length} 个采分点，${SMART_PASS_HINT}`
        : `命中 ${hitBlank}/${blankPts.length} 个采分点，缺失要点：「${missedForBlank.slice(0, 6).join('」「')}」`
    });
  }

  const hitCount = annotated.filter(pt => pt.hit).length;
  const missedList = annotated.filter(pt => !pt.hit);
  const missedPoints = missedList.map(pt => pt.text);
  const missedPointIndexes = missedList.map(pt => pt.index + 1);
  const { cardStatus, cardLight } = classifyRecitationStatus({
    hitCount,
    totalCount,
    missedCount: missedList.length,
    source: 'rule'
  });

  const feedback = cardStatus === 'passed'
    ? `命中 ${hitCount}/${totalCount} 个采分点，${SMART_PASS_HINT}`
    : cardStatus === 'partial'
      ? `命中 ${hitCount}/${totalCount} 个采分点（待补漏），缺失要点：「${missedPoints.slice(0, 6).join('」「')}」`
      : `命中 ${hitCount}/${totalCount} 个采分点（未掌握），缺失要点：「${missedPoints.slice(0, 6).join('」「')}」`;

  return {
    keyPoints: annotated,
    hitCount,
    totalCount,
    missedPoints,
    missedPointIndexes,
    cardStatus,
    cardLight,
    statusSource: 'rule',
    partResults,
    feedback
  };
}

export function evaluateSelfCheck({
  keyPoints = [],
  checks = null,
  quickAction = null,
  existingParts = []
} = {}) {
  const sourcePoints = Array.isArray(keyPoints) ? keyPoints : [];
  const checkMap = new Map();
  const unmastered = new Set();
  if (Array.isArray(checks)) {
    for (const entry of checks) {
      if (entry && typeof entry.id === 'string' && typeof entry.hit === 'boolean') {
        checkMap.set(entry.id, entry.hit);
        if (entry.unmastered === true) unmastered.add(entry.id);
      }
    }
  }

  const updatedPoints = sourcePoints.map((pt, idx) => {
    const id = pt.id || `p${idx}`;
    let hit = Boolean(pt.hit);
    if (quickAction === 'all_hit') {
      hit = true;
    } else if (quickAction === 'unmastered' || quickAction === 'failed') {
      hit = false;
    } else if (checkMap.has(id)) {
      hit = checkMap.get(id);
    }
    return {
      id,
      index: pt.index ?? idx,
      blankIndex: pt.blankIndex ?? 0,
      text: pt.text,
      ...(unmastered.has(id) && !hit ? { unmastered: true } : {}),
      hit
    };
  });

  const totalCount = updatedPoints.length;
  const hitCount = updatedPoints.filter(pt => pt.hit).length;
  const missedList = updatedPoints.filter(pt => !pt.hit);
  const missedPoints = missedList.map(pt => pt.text);
  const missedPointIndexes = missedList.map(pt => (pt.index ?? 0) + 1);

  const { cardStatus, cardLight } = classifyRecitationStatus({
    hitCount,
    totalCount,
    missedCount: missedList.length,
    source: 'self',
    quickAction: updatedPoints.some(pt => pt.unmastered) ? 'unmastered' : quickAction
  });

  const parts = (Array.isArray(existingParts) ? existingParts : []).map((part, blankIndex) => {
    const blankPts = updatedPoints.filter(pt => pt.blankIndex === blankIndex);
    const blankMissed = blankPts.filter(pt => !pt.hit).map(pt => pt.text);
    const blankCorrect = blankPts.length
      ? blankMissed.length === 0
      : cardStatus === 'passed';
    const { pendingReview, ...rest } = part || {};
    return {
      ...rest,
      correct: blankCorrect,
      missing: blankMissed,
      feedback: blankCorrect
        ? `自查命中 ${blankPts.length || 1}/${blankPts.length || 1} 个采分点`
        : blankMissed.length
          ? `自查漏背（命中 ${blankPts.length - blankMissed.length}/${blankPts.length} 个采分点）：「${blankMissed.slice(0, 6).join('」「')}」`
          : '自查未掌握，请对照标准答案补漏'
    };
  });

  return {
    keyPoints: updatedPoints,
    hitCount,
    totalCount,
    missedPoints,
    missedPointIndexes,
    cardStatus,
    cardLight,
    parts,
    feedback: cardStatus === 'passed'
      ? `逐点自查全部背出（命中 ${hitCount}/${totalCount} 个采分点），已过关`
      : cardStatus === 'partial'
        ? `逐点自查待补漏（命中 ${hitCount}/${totalCount} 个采分点），漏背：「${missedPoints.slice(0, 6).join('」「')}」`
        : `逐点自查未掌握（命中 ${hitCount}/${totalCount} 个采分点），漏背：「${missedPoints.slice(0, 6).join('」「')}」`
  };
}

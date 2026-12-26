import { accuracyLight } from './accuracy-light.mjs';

const LIGHT_LABELS = Object.freeze({
  green: '绿灯达标（已过关）',
  yellow: '黄灯待巩固（基本达标，需复盘错题）',
  red: '红灯未过关（需订正并复测）',
  pending: '待老师复核（暂未出正式灯色）'
});

function cleanText(value) {
  return String(value ?? '')
    .replace(/\{\{image:\d+\}\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clip(value, max = 120) {
  const text = cleanText(value);
  if (!text) return '';
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

function formatStudentQuote(submitted, { carriedForward = false } = {}) {
  const text = cleanText(submitted);
  if (!text) return carriedForward ? '沿用此前纸笔判定（未重填）' : '未作答（空白）';
  if (text === '手写作答') return '手写作答（见下方作答图）';
  return `原答：「${clip(text, 120)}」`;
}

function itemModuleName(item) {
  return cleanText(item?.chapter || item?.module || '');
}

function itemExpectedParts(item) {
  const parts = Array.isArray(item?.parts) ? item.parts : [];
  if (parts.length) {
    return parts.map(part => {
      const text = cleanText(part?.expected);
      return text || (item?.answer_image_url || item?.solutionImages?.length ? '详见标准答案图' : '');
    });
  }
  const fallback = cleanText(item?.teacherContent || item?.expected || item?.answer || '');
  return fallback ? [fallback] : [];
}

function formatExpectedAnswer(item) {
  const expectedParts = itemExpectedParts(item);
  if (!expectedParts.length || expectedParts.every(v => !v)) {
    return item?.answer_image_url || item?.solutionImages?.length ? '详见标准答案图' : '暂无标准答案';
  }
  if (expectedParts.length === 1) return clip(expectedParts[0], 160);
  if (item.subquestionCount) return expectedParts.map((text,i) => `第 (${i+1}) 问「${clip(text,80)}」`).join('；');
  return expectedParts.map((text, idx) => `第${idx + 1}空「${clip(text || '略', 80)}」`).join('；');
}

function itemCorrectionExplanation(item, deductionsForItem) {
  const parts = Array.isArray(item?.parts) ? item.parts : [];
  const missing = [];
  const feedbacks = [];
  for (const part of parts) {
    if (Array.isArray(part?.missing)) {
      for (const point of part.missing) {
        const cleaned = cleanText(point);
        if (cleaned && !missing.includes(cleaned)) missing.push(cleaned);
      }
    }
    const fb = cleanText(part?.feedback);
    if (fb && !feedbacks.includes(fb)) feedbacks.push(fb);
  }
  const detail = item?.detail_analysis_json;
  const segments = [];
  if (missing.length) segments.push(`补全遗漏要点：「${missing.join('」「')}」`);
  if (detail && typeof detail === 'object') {
    const hook = cleanText(detail.hook_line);
    const model = cleanText(detail.formula_or_model);
    if (hook) segments.push(clip(hook, 90));
    if (model) segments.push(`模板/公式：${clip(model, 90)}`);
  } else {
    const analysis = cleanText(item?.analysis);
    if (analysis) segments.push(clip(analysis, 110));
  }
  if (!segments.length && feedbacks.length) segments.push(clip(feedbacks[0], 110));
  if (!segments.length && deductionsForItem) segments.push(deductionsForItem);
  return segments.join('；') || '对照规范答案修正关键步骤与核心表述，确保不漏要点、不写错符号。';
}

function buildGainEntry(item, seq, unit, itemScore) {
  const parts = Array.isArray(item?.parts) ? item.parts : [];
  const module = itemModuleName(item);
  const wrongParts = parts.filter(part => part?.correct === false);
  let studentAnswer;
  let reason;

  if (item.subquestionCount) {
    studentAnswer = parts.map((p,i) => `第 (${i+1}) 问「${clip(p.submitted || '已核对',40)}」`).join('、');
    reason = `${item.gradeSource}，全部 ${parts.length} 问通过，计 +${itemScore} 分。`;
  } else if (parts.length > 1) {
    const rightCount = parts.filter(part => part?.correct === true).length;
    const sample = parts
      .map((part, idx) => `第${idx + 1}空「${clip(part?.submitted || (part?.correct ? '已核对' : '未填'), 40)}」`)
      .slice(0, 4)
      .join('、');
    studentAnswer = parts.length > 4 ? `${sample} 等${parts.length}空` : sample;
    reason = wrongParts.length
      ? `卡内 ${rightCount}/${parts.length} 空答对，达到本卡过关标准，计 +${itemScore} 分（注：另有 ${wrongParts.length} 空未答对，见下方错空预警）。`
      : `卡内全部 ${parts.length}/${parts.length} 空均与标准答案匹配，计 +${itemScore} 分。`;
  } else {
    const part = parts[0] || {};
    const carried = Boolean(item?.carriedForward && part.submitted == null);
    studentAnswer = formatStudentQuote(part.submitted, { carriedForward: carried });
    const fb = cleanText(part.feedback);
    if (carried) {
      reason = `沿用此前过关正确记录，${item.gradeSource || '系统已评改'}计 +${itemScore} 分。`;
    } else if (item?.reviewSource === 'teacher') {
      reason = `经教师复核判定作答正确（${studentAnswer}），计 +${itemScore} 分。`;
    } else if (item?.gradingMode === 'choice') {
      reason = `${studentAnswer}与标准答案「${clip(part.expected, 60)}」完全一致，判定正确，计 +${itemScore} 分。`;
    } else {
      reason = `${studentAnswer}命中核心标准答案${fb ? `（${clip(fb, 80)}）` : ''}，计 +${itemScore} 分。`;
    }
  }

  return {
    id: item?.id ?? `item-${seq}`,
    sequence: seq,
    label: `第 ${seq} ${unit}`,
    module,
    pointsText: `+${itemScore} 分`,
    studentAnswer,
    reason
  };
}

function buildDeductionEntry(item, seq, unit, lostPoints, isWarning) {
  const parts = Array.isArray(item?.parts) ? item.parts : [];
  const module = itemModuleName(item);
  const expected = formatExpectedAnswer(item);
  let studentQuote;
  let reason;

  if (item.subquestionCount) {
    studentQuote = parts.map((p,i) => `第 (${i+1}) 问「${clip(p.submitted || '未答',40)}」`).join('、');
    reason = item.needsSelfCheck ? '请逐问对照标准答案，确认前不计入已过关。'
      : `命中 ${item.hitCount}/${item.totalCount} 个采分点，漏点为${item.missedPoints.join('、')}，整题尚未过关。`;
  } else if (parts.length > 1) {
    const wrongDetails = [];
    const quotes = [];
    parts.forEach((part, idx) => {
      const q = part?.submitted ? `第${idx + 1}空「${clip(part.submitted, 50)}」` : `第${idx + 1}空（未填）`;
      quotes.push(q);
      if (part?.correct === false) {
        const exp = clip(part?.expected || '标准答案', 50);
        const miss = Array.isArray(part?.missing) && part.missing.length ? `，漏写「${part.missing.join('」「')}」` : '';
        wrongDetails.push(
          part?.submitted
            ? `第${idx + 1}空原答「${clip(part.submitted, 50)}」≠「${exp}」${miss}`
            : `第${idx + 1}空未填写（标准答案「${exp}」）`
        );
      }
    });
    studentQuote = quotes.join('；');
    if (isWarning) {
      reason = `本卡总达标率已过线但存在错空：${wrongDetails.join('；')}。本次不扣整卡分，但错空仍需订正并加入错题复盘。`;
    } else {
      reason = `${wrongDetails.join('；')}，未达到本卡过关线，扣 ${lostPoints} 分。`;
    }
  } else {
    const part = parts[0] || {};
    const carried = Boolean(item?.carriedForward && part.submitted == null);
    studentQuote = formatStudentQuote(part.submitted, { carriedForward: carried });
    const missing = Array.isArray(part.missing) ? part.missing.map(cleanText).filter(Boolean) : [];
    const fb = cleanText(part.feedback);
    if (carried) {
      reason = `沿用此前错题记录，尚未重测消灯（标准答案「${clip(expected, 80)}」），扣 ${lostPoints} 分。`;
    } else if (item?.cardStatus === 'partial') {
      const hit = Number.isFinite(item.hitCount) ? item.hitCount : 0;
      const tot = Number.isFinite(item.totalCount) ? item.totalCount : 0;
      const miss = Array.isArray(item.missedPoints) ? item.missedPoints.map(cleanText).filter(Boolean) : [];
      reason = `${studentQuote}命中 ${hit}/${tot} 个采分点（黄灯待补漏）${miss.length ? `，漏背要点：「${miss.join('」「')}」` : ''}，不计入已过关。`;
    } else if (item?.cardStatus === 'failed' && Array.isArray(item.missedPoints) && item.missedPoints.length) {
      const hit = Number.isFinite(item.hitCount) ? item.hitCount : 0;
      const tot = Number.isFinite(item.totalCount) ? item.totalCount : 0;
      reason = `${studentQuote}命中 ${hit}/${tot} 个采分点（红灯未掌握），漏背要点：「${item.missedPoints.map(cleanText).filter(Boolean).join('」「')}」，扣 ${lostPoints} 分。`;
    } else if (!cleanText(part.submitted)) {
      reason = `未作答（空白），缺少标准答案「${clip(expected, 80)}」，直接失 ${lostPoints} 分。`;
    } else if (item?.gradingMode === 'choice') {
      reason = `${studentQuote}与标准答案「${clip(expected, 60)}」不符（选项判断有误），扣 ${lostPoints} 分。`;
    } else if (missing.length) {
      reason = `${studentQuote}遗漏核心要点：「${missing.join('」「')}」${fb ? `（${clip(fb, 70)}）` : ''}，扣 ${lostPoints} 分。`;
    } else {
      reason = `${studentQuote}与标准答案「${clip(expected, 80)}」存在偏差${fb ? `（${clip(fb, 80)}）` : ''}，扣 ${lostPoints} 分。`;
    }
  }

  const impact = isWarning
    ? '本卡暂计达标，但错空已按科目写入「错题复盘」，若不订正将在复测中影响拿分。'
    : `导致本卷失 ${lostPoints} 分，该${unit}已自动写入「错题复盘」队列，需完成订正与复测消灯。`;

  return {
    id: item?.id ?? `item-${seq}`,
    sequence: seq,
    label: `第 ${seq} ${unit}`,
    module,
    lostPoints,
    pointsText: isWarning ? '扣 0 分（错空预警）' : `扣 ${lostPoints} 分`,
    studentQuote,
    expected,
    reason,
    impact,
    isWarning
  };
}

function buildPendingEntry(item, seq, unit) {
  const parts = Array.isArray(item?.parts) ? item.parts : [];
  const module = itemModuleName(item);
  const first = parts[0] || {};
  const studentQuote = formatStudentQuote(first.submitted);
  const source = item?.gradeSource || '待老师复核';
  const fb = cleanText(first.feedback);
  return {
    id: item?.id ?? `item-${seq}`,
    sequence: seq,
    label: `第 ${seq} ${unit}`,
    module,
    studentQuote,
    reason: fb || `本题为主观/手写作答，当前状态为「${source}」，暂不计入自动得分与扣分，复核后更新最终成绩。`
  };
}

function scoringRuleText(course, unit, { isShort = false, pendingCount = 0 } = {}) {
  let base;
  if (isShort) {
    base = '分段短练按填空计分：每空 1 分，答对 +1 分，答错或未填写扣 1 分；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%（不提前改变整科正式灯色）。';
  } else if (course === '100d') {
    base = '每卡 1 分：卡内填空正确率 ≥ 90% 判定过关计 +1 分，未达标扣 1 分（已过关卡片若含错空，扣 0 分但触发错空预警并收录复盘）；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%。';
  } else {
    base = `每${unit} 1 分：客观题/标准答案题交卷即由系统自动判分，答对 +1 分，错答、漏要点或未作答扣 1 分；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%。`;
  }
  if (pendingCount > 0) {
    return `${base}当前有 ${pendingCount} ${unit}为主观/手写作答，标明「待老师复核」且暂不计入本次自动评分分母。`;
  }
  return base;
}

function lightPassStatus(light, maxScore, pendingCount, unit) {
  if (maxScore === 0 && pendingCount > 0) {
    return `待老师复核（共 ${pendingCount} ${unit}，暂未出分）`;
  }
  const base = LIGHT_LABELS[light] || LIGHT_LABELS.pending;
  return pendingCount > 0 ? `${base} · 另有 ${pendingCount} ${unit}待老师复核` : base;
}

function overviewSummaryText(score, maxScore, gains, deductions, pendingItems, unit, course) {
  const realLost = deductions.filter(d => !d.isWarning);
  const warnings = deductions.filter(d => d.isWarning);
  const weakModules = [...new Set(deductions.map(d => d.module).filter(Boolean))];
  if (maxScore === 0 && pendingItems.length > 0) {
    return `本次共提交 ${pendingItems.length} ${unit}主观/手写作答，暂无可直接自动比对的标准答案题，已全部进入人工复核队列，待老师批改后生成最终得分与灯色。`;
  }
  const rate = maxScore > 0 ? (score * 100 / maxScore).toFixed(1).replace(/\.0$/, '') : '0';
  const countUnit = course === '100d' && unit === '空' ? '空' : unit;
  const firstSentence = `本次已评改 ${maxScore} ${countUnit}，实得 ${score} / ${maxScore} 分（正确率 ${rate}%）：做对 ${gains.length} ${unit}，失分 ${realLost.length} ${unit}${warnings.length ? `，另含错空预警 ${warnings.length} ${unit}` : ''}${pendingItems.length ? `，另有 ${pendingItems.length} ${unit}待老师复核` : ''}。`;
  let secondSentence;
  if (!deductions.length) {
    secondSentence = pendingItems.length
      ? '已自动评改部分全部拿满，未出现失分；请先对照解析自查待复核项。'
      : '已评改部分全部答对、拿满全分，基础概念与作答规范度表现稳定。';
  } else if (weakModules.length) {
    secondSentence = `主要失分集中在「${weakModules.slice(0, 3).join('」「')}」${weakModules.length > 3 ? '等' : ''}，问题多为审题偏差、关键要点遗漏或未及时作答，需针对性订正。`;
  } else {
    secondSentence = '主要失分源于具体答案偏差、关键要点缺失或空白未答，请按下方逐题扣分依据即时订正。';
  }
  return `${firstSentence}${secondSentence}`;
}

export function buildQuizEvaluation(result, { unit = '题', course = '120d' } = {}) {
  const items = Array.isArray(result?.items) ? result.items : [];
  const isShort = Boolean(result?.short && result?.blankStats);
  const scoreUnit = isShort ? '空' : unit;

  const gains = [];
  const deductions = [];
  const pendingItems = [];
  const corrections = [];
  const perItemDetail = new Map();

  let gradedSumScore = 0;
  let gradedSumMax = 0;

  items.forEach((item, index) => {
    const seq = item?.sequence ?? index + 1;
    const parts = Array.isArray(item?.parts) ? item.parts : [];
    const isPending = item?.graded === false || (item?.correct == null && parts.some(part => part?.pendingReview));

    if (isPending) {
      const pendingEntry = buildPendingEntry(item, seq, unit);
      pendingItems.push(pendingEntry);
      const pendingAnalysis = cleanText(item?.analysis);
      perItemDetail.set(index, {
        score: null,
        maxScore: 1,
        pointsText: '待老师复核（暂不计分）',
        statusText: item?.gradeSource || '待老师复核',
        reason: pendingEntry.reason,
        before: pendingEntry.studentQuote,
        after: formatExpectedAnswer(item),
        explanation: pendingAnalysis ? clip(pendingAnalysis, 180) : '待老师复核后确认最终得分，可先对照规范答案自查步骤与关键词。'
      });
      return;
    }

    const itemMax = isShort
      ? Math.max(1, parts.filter(part => part?.correct !== null && part?.correct !== undefined).length || parts.length || 1)
      : (Number.isFinite(Number(item?.maxScore)) && Number(item.maxScore) > 0 ? Number(item.maxScore) : 1);
    const itemScore = isShort
      ? parts.filter(part => part?.correct === true).length
      : (Number.isFinite(Number(item?.score)) ? Number(item.score) : (item?.correct ? itemMax : 0));

    gradedSumScore += itemScore;
    gradedSumMax += itemMax;

    const lost = Math.max(0, itemMax - itemScore);
    const hasWrongParts = parts.some(part => part?.correct === false);

    if (item?.correct === true) {
      const gainEntry = buildGainEntry(item, seq, unit, itemScore);
      gains.push(gainEntry);

      if (hasWrongParts && !isShort) {
        const warning = buildDeductionEntry(item, seq, unit, 0, true);
        deductions.push(warning);
        const explanation = itemCorrectionExplanation(item, warning.reason);
        corrections.push({
          id: warning.id,
          sequence: seq,
          label: warning.label,
          module: warning.module,
          before: warning.studentQuote,
          after: warning.expected,
          explanation
        });
        perItemDetail.set(index, {
          score: itemScore,
          maxScore: itemMax,
          pointsText: `得分：${itemScore} / ${itemMax} 分（含错空预警）`,
          statusText: '达标 · 有错空',
          reason: `${gainEntry.reason} ${warning.reason}`,
          before: warning.studentQuote,
          after: warning.expected,
          explanation
        });
      } else {
        const correctAnalysis = cleanText(item?.analysis);
        perItemDetail.set(index, {
          score: itemScore,
          maxScore: itemMax,
          pointsText: `得分：${itemScore} / ${itemMax} 分`,
          statusText: item?.gradeSource || '系统已评改',
          reason: gainEntry.reason,
          before: gainEntry.studentAnswer,
          after: formatExpectedAnswer(item),
          explanation: correctAnalysis ? clip(correctAnalysis, 180) : '作答准确，继续保持该解题规范。'
        });
      }
      return;
    }

    const effectiveLost = lost > 0 ? lost : 1;
    const deduction = buildDeductionEntry(item, seq, unit, effectiveLost, false);
    deductions.push(deduction);
    const explanation = itemCorrectionExplanation(item, deduction.reason);
    corrections.push({
      id: deduction.id,
      sequence: seq,
      label: deduction.label,
      module: deduction.module,
      before: deduction.studentQuote,
      after: deduction.expected,
      explanation
    });
    perItemDetail.set(index, {
      score: itemScore,
      maxScore: itemMax,
      pointsText: item?.cardStatus === 'partial'
        ? `得分：${itemScore} / ${itemMax} 分（黄灯待补漏，不计入已过关）`
        : `得分：${itemScore} / ${itemMax} 分（扣 ${effectiveLost} 分）`,
      statusText: item?.cardStatus === 'partial' ? '黄灯待补漏' : item?.cardStatus === 'failed' ? '红灯未掌握' : '错误',
      reason: deduction.reason,
      before: deduction.studentQuote,
      after: deduction.expected,
      explanation
    });
  });

  const maxScore = isShort && result?.blankStats
    ? Number(result.blankStats.correct || 0) + Number(result.blankStats.wrong || 0)
    : gradedSumMax;
  const score = isShort && result?.blankStats
    ? Number(result.blankStats.correct || 0)
    : gradedSumScore;

  const light = result?.light && LIGHT_LABELS[result.light]
    ? result.light
    : (maxScore > 0 ? accuracyLight(score, maxScore) : 'pending');
  const accuracy = maxScore > 0 ? score * 100 / maxScore : null;
  const accuracyText = accuracy === null ? '—' : `${accuracy.toFixed(1).replace(/\.0$/, '')}%`;
  const scoreLabel = maxScore > 0
    ? `得分：${score} / ${maxScore} 分${isShort ? '（按填空计分）' : ''}`
    : pendingItems.length > 0
      ? `得分：0 / 0 分（${pendingItems.length} ${unit}待老师复核，暂未计分）`
      : '得分：0 / 0 分';

  const nextSteps = [];
  if (deductions.length) {
    const seqText = deductions.map(d => `第 ${d.sequence} ${unit}`).join('、');
    nextSteps.push(
      `立即订正失分项：点击下方「当堂即时订正（不计分）」，逐题重写 ${seqText}，对照上方「原答 → 正确示范」重写至完全准确。`
    );
    const weakModules = [...new Set(deductions.map(d => d.module).filter(Boolean))];
    if (weakModules.length) {
      nextSteps.push(
        `定向回看薄弱模块：重点复习「${weakModules.join('」「')}」，补齐定义、公式变形及得分关键词后再做同类题。`
      );
    }
    if (['100d', '120d'].includes(course) && !isShort) {
      const retestHint = result?.nextReviewAt
        ? (result.canRetest ? `当前已开放正式复测，建议立即重测错题消灯。` : `正式复测将于 ${result.nextReviewAt} 开放，届时进入「错题复盘」重测消灯。`)
        : '错题已纳入「错题复盘」队列，下次开放复测时优先重测消灯。';
      nextSteps.push(retestHint);
    }
  } else if (maxScore > 0) {
    nextSteps.push('本次已评改题目全部答对，继续保持审题细致度与完整作答规范，可推进下一学习日任务。');
  }
  if (pendingItems.length) {
    const pendingSeqs = pendingItems.map(p => `第 ${p.sequence} ${unit}`).join('、');
    nextSteps.push(`待复核项自查：${pendingSeqs}正在等待老师复核，可先核对标准答案/零基础解析，检查推导步骤或关键词是否漏写。`);
  }

  const cardStats = result?.cardStats || {
    passed: gains.length,
    partial: items.filter(it => it?.graded !== false && it?.cardStatus === 'partial').length,
    failed: items.filter(it => it?.graded !== false && (it?.cardStatus === 'failed' || (!it?.cardStatus && it?.correct === false))).length,
    pending: pendingItems.length,
    total: items.length
  };
  const hasCardBreakdown = items.some(it => it?.cardStatus);
  const summaryBase = overviewSummaryText(score, maxScore, gains, deductions, pendingItems, unit, scoreUnit);
  const summaryText = hasCardBreakdown
    ? `绿灯已过关 ${cardStats.passed} ${unit} · 黄灯待补漏 ${cardStats.partial} ${unit} · 红灯未掌握 ${cardStats.failed} ${unit}。${summaryBase}`
    : summaryBase;

  return {
    evaluation: {
      overview: {
        score,
        maxScore,
        pendingCount: pendingItems.length,
        cardStats,
        accuracy,
        accuracyText,
        light,
        passStatus: lightPassStatus(light, maxScore, pendingItems.length, unit),
        scoreLabel,
        scoringRule: hasCardBreakdown && !isShort
          ? '采分点或小问全部命中才计入已过关。黄灯待补漏、红灯未掌握均进入错题复盘，已确认的结果须闭卷重测才能改变。'
          : scoringRuleText(course, unit, { isShort, pendingCount: pendingItems.length }),
        summary: summaryText
      },
      details: {
        gains,
        deductions,
        pendingItems
      },
      corrections,
      nextSteps
    },
    perItemDetail
  };
}

export function withQuizEvaluation(result, options = {}) {
  if (!result || !Array.isArray(result.items)) return result;
  const { evaluation, perItemDetail } = buildQuizEvaluation(result, options);
  return {
    ...result,
    items: result.items.map((item, index) => ({
      ...item,
      scoreDetail: perItemDetail.get(index)
    })),
    evaluation
  };
}

function parsed(value) {
  if (value && typeof value === 'object') return value;
  try { return JSON.parse(value || 'null'); } catch (_) { return null; }
}

export function parseChineseStudy(row) {
  if ((row?.subject_key || row?.subject) !== 'cn') return null;
  const study = parsed(row.cn_study_json);
  return study?.version===1 && typeof study.group?.key==='string' && typeof study.question?.signal==='string' ? study : null;
}

const bodyText = value => Array.isArray(value) ? value.filter(Boolean).join('\n') : String(value || '').trim();
const rows = value => Array.isArray(value) ? value : [];

export function buildChineseStudyDigest(row) {
  const study = parseChineseStudy(row);
  if (!study) return null;
  const { group,question } = study;
  const sections=[];
  const push=(heading,body)=>{ const value=bodyText(body); if(value)sections.push({heading,body:value}); };
  push('题型识别信号',question.signal);
  push('原文定位句',question.evidence);
  push('规范答题与采分',rows(question.scoring).map(point=>`【${point.points}分】${point.text}`));
  if (rows(question.optionDiagnostics).length) push('逐项判读',question.optionDiagnostics.map(item=>
    `${item.option}项｜${item.type || (item.correct ? '正确依据' : '误项辨析')}｜${item.why || item.text}`));
  if (rows(group.translation).length) {
    push('逐句白话对照与实虚词采分',group.translation.map(line=>
      `${line.original}\n直译：${line.plain}\n采分提示：${Array.isArray(line.notes) ? line.notes.join('、') : line.notes}`));
  }
  if (rows(question.blanks).length) {
    push('名篇名句定位与六空核对',question.blanks.map((line,index)=>`${index+1}. ${line.prompt}\n答案 ${rows(line.answers).join('、')}`));
  }
  if (question.essay) {
    push('作文审题立意关键词',question.essay.keywords);
    for (const [key,title] of [['basic','保底 45 分训练版'],['advanced','拔尖 52+ 分训练版']]) {
      const model=question.essay[key];
      if (rows(model?.sample).length) push(`${title} · 提纲与范文`,[...rows(model.outline).map((line,index)=>`${index+1}. ${line}`),'范文',...model.sample]);
    }
  }
  if (rows(question.parts).length) push('分题作答',question.parts.map(part=>`第 ${part.no} 题（${part.points}分）${part.ask}\n${part.answer}`));
  return { kind:'cn_hubei_dual_track',badge:'语文逐句与采分精讲',sections };
}

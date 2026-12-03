const validSubjects = new Set(['en','math','phys','chem']);
const list = value => Array.isArray(value) ? value : [];

export function parseJuniorStudy(row) {
  const subject=row?.subject_key || row?.subject;
  if(!validSubjects.has(subject) || (row.stage && row.stage !== 'junior'))return null;
  try {
    const value=typeof row.junior_study_json==='string' ? JSON.parse(row.junior_study_json) : row.junior_study_json;
    if(value?.version===1 && value.subject===subject && Array.isArray(value.sections))return value;
  } catch (_) { /* Older bank rows still use the existing parser. */ }
  return null;
}

export function buildJuniorStudyDigest(row) {
  const value=parseJuniorStudy(row);
  if(!value || value.subject==='math')return null;
  const sections=value.sections.filter(entry=>entry?.heading&&entry?.body).map(entry=>({...entry}));
  function push(heading,contents){if(contents.length)sections.push({heading,body:contents.join('\n')});}
  if(value.subject==='en') {
    push('全篇逐句对照精译',list(value.translations).map(entry=>`${entry.original}\n${entry.plain}`));
    push('中考核心词与形似辨析',list(value.vocab).map(entry=>
      `${entry.word}｜${entry.pos} ${entry.meaning}\n派生 ${entry.wordFamily}｜形似辨析 ${entry.confusable}\n${entry.textbookRef}`));
    push('长难句主干解剖',list(value.sentences).map(entry=>`${entry.original}\n主干与层次 ${entry.structure}\n句意 ${entry.plain}`));
    push('每日双向过关 · 英译汉',list(value.bilingual?.enToCn).map(entry=>`${entry.prompt}\n参考 ${entry.answer}`));
    push('每日双向过关 · 汉译英',list(value.bilingual?.cnToEn).map(entry=>`${entry.prompt}\n参考 ${entry.answer}`));
  }
  return {kind:'junior_study',badge:{en:'中考英语逐句精讲',phys:'中考物理 4+2 实战解析',chem:'中考化学推断与采分'}[value.subject],sections,
    ...(value.subject==='phys' ? {juniorPhysics:true} : {}), ...(value.diagramSvg ? {juniorPracticeSvg:value.diagramSvg} : {})};
}

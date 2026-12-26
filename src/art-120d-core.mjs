import { reviewedLessons } from './art-120d-reviewed-content.mjs';

// Records are keyed by immutable question IDs. A row fetch without an answer
// column is always a prompt; merging a review must never add that column.
const version='2026.12.12-core-v1';
const find=id=>Object.hasOwn(reviewedLessons,id)?reviewedLessons[id]:null;
const rubricBySubject = {
  math:['写出题设、变量和适用条件','按顺序展示等式与推导依据','回代检验结果、单位和边界'],
  cn:['紧扣题目要求，提出清楚的判断','引用恰当语句或举例作证','解释证据与判断的联系，核对表达和字数'],
  hist:['说清时期、对象和论点','引用对应史实或材料','解释原因、影响与适用范围'],
  politics:['明确观点及教材概念','将概念对应到材料中的具体行为','回应设问，说明结论成立的条件'],
  other:['提取题中条件，写出原理','列出关键关系、数据或现象','逐问回答，核对单位、方向与证据范围']
};

function linesOf(lesson) {
  const pairs=lesson.slice(16), steps=[];
  for (let i=0;i<pairs.length;i+=2) {
    const step_title=i===0?'找出关键条件':i===pairs.length-2?'核对结论':i===2?'建立关系':'继续推导';
    steps.push({step_title,action:pairs[i],pitfall:pairs[i+1]});
  }
  return steps;
}

export function reviewedCoreDetail(id) {
  const lesson=find(id);
  if (!lesson) return null;
  const [day,subject,,,,,mode,,,,,answer,hook_line,prerequisite,formula_or_model,skill]=lesson;
  const step_by_step=linesOf(lesson);
  if (mode!=='rubric') {
    const last=step_by_step.at(-1);
    if (!last.action.includes(answer)) last.action+=' 结论：'+answer+'。';
  }
  const checklist=mode==='rubric'?(rubricBySubject[subject]??rubricBySubject.other):null;
  return {hook_line,formula_or_model,step_by_step,prerequisite_basics:[prerequisite,skill],
    ...(checklist?{rubric:checklist}:{}),edition:version,day};
}

export function reviewedCoreQuestion(row) {
  const lesson=find(row.question_id);
  if (!lesson || row.gradeVersion===version) return row;
  const [day,subject,sequence,page,number,topic,grading_mode,count,origin,repeat,prompt,answer]=lesson;
  if (row.subject_key && subject!==row.subject_key || row.day_index && day!==Number(row.source_day ?? row.day_index)) return row;
  const provided=JSON.parse(row.images||'[]');
  const pictures=count<0?provided:provided.slice(0,count);
  const title=[origin==='adapted'?'同考点修订题':'原题', '学生卷 PDF 第 '+page+' 页','第 '+number+' 题',
    repeat?'复习题，不作陌生新题凭证':'',grading_mode==='choice'&&answer.length>1?'多选题':''].filter(Boolean).join(' · ');
  const stem=[title,prompt,...pictures.map((_,i)=>'{{image:'+(i+1)+'}}')].filter(Boolean).join('\n');
  const updated={...row,stem,sequence,module:topic,grading_mode,gradeVersion:version,repeatItem:!!repeat,images:JSON.stringify(pictures)};
  if (grading_mode==='choice') {
    const original=JSON.parse(row.options||'[]');
    updated.options=JSON.stringify(original.length===4 && pictures.length?original:
      ['A','B','C','D'].map(letter=>letter+'. 见原题选项'));
  } else updated.options='[]';
  if (Object.hasOwn(row,'answer')) updated.answer=answer;
  if (Object.hasOwn(row,'analysis')) updated.analysis=linesOf(lesson).map(({action})=>action).join('\n');
  if (Object.hasOwn(row,'solution_images')) updated.solution_images='[]';
  if (Object.hasOwn(row,'detail_analysis_json')) updated.detail_analysis_json=JSON.stringify(reviewedCoreDetail(row.question_id));
  return updated;
}

export function hasStandardAnswer(value) {
  const answer = String(value ?? '').trim();
  if (!answer || answer.includes('见下列论证') || /\{\{(?:image:|blank)/u.test(answer)) return false;
  const key = answer.replace(/^【?答案】?\s*[:：]?\s*/u, '').trim();
  if (!key || /^(?:答案不唯一|答案不固定)/u.test(answer)) return false;
  if (/^(?:略|省略|暂无(?:标准|参考)?(?:答案)?|无(?:参考|标准|固定|唯一)?答案|不唯一|不固定|开放性?答案|言之有理即可|合理即可|仅供参考|待补充|待定)(?:$|[，,。；;！!.\s])/u.test(key)) return false;
  return !/^(?:详?见(?:下图|图|下方解析|答案|解析|详解|原文|附件|解答)|[—-]+)[。.!！]?$/u.test(key) &&
    !/^(?:详?见.*(?:原书|教师版|答案图)|(?:立意|答案)?示例\s*[:：]|(?:本题为)?开放(?:性)?题[，。])/u.test(answer);
}

export function isOpenEndedRubric(row) {
  if (!hasStandardAnswer(row.answer)) return true;
  if (row.grading_mode !== 'rubric') return false;
  const source = typeof row.source === 'string' ? JSON.parse(row.source || '{}') : row.source;
  return /写作|作文|续写|应用文|开放(?:性)?题/u.test(row.module ?? '') ||
    source?.answer_provenance?.requires_rubric_review === true;
}

// The slash separates accepted English forms, never arbitrary student guesses.
export function englishForms(row) {
  if (row.gradeVersion!==version || row.subject_key!=='en'||row.grading_mode!=='fill') return null;
  return row.answer.split(' / ').flatMap(word=>word.startsWith('(the) ')?[word.slice(6),'the '+word.slice(6)]:[word]);
}

export function correctedArchiveReview(item) {
  const lesson=find(item.id);
  if (!lesson || item.gradeVersion===version) return item;
  const answer=lesson[11];
  const old=item.teacherContent??item.answer;
  if (old===undefined) return item;
  // Keep the historical mark and original response. Withdraw a dislocated
  // solution scan everywhere results are displayed, including older attempts.
  const corrected=reviewedCoreQuestion({question_id:item.id,images:JSON.stringify(item.images||[]),options:JSON.stringify(item.options||[])});
  const changed=old!==answer;
  return {...item,answer,teacherContent:answer,solutionImages:[],answer_image_url:null,
    analysis:linesOf(lesson).map(({action})=>action).join('\n'),gradeVersion:version,
    module:corrected.module,stem:corrected.stem,content:corrected.stem,
    images:JSON.parse(corrected.images),question_image_url:JSON.parse(corrected.images)[0]||null,
    ...(item.parts?{parts:item.parts.map(part=>({...part,expected:answer}))}:{}),
    ...(changed?{needsRecheck:true,correctionNote:'参考答案已校订，本次历史得分保留。请按修订题重新核对。'}:{})};
}

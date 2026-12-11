import assert from 'node:assert/strict';
import test from 'node:test';
import { hydrateBankQuestionFull } from '../art-light-table.mjs';
import { buildScoreLessonHandoutDocx } from '../art-docx-exports.mjs';
import { buildPaperDocument } from '../qbank-library.mjs';
import { gradeQbankExactAnswer } from '../qbank-practice.mjs';

function question(group,question,base={}) {
  return {q_id:'art_hubei_cn_v1_p01_'+group.key+'_q23',stage:'senior',subject_key:'cn',manual_node_id:'senior_cn_c16_i2',
    option_json:'[]',stem_text:'材料中，个体选择与公共规则并存。',answer_text:'先回应条件，再作论证。',analysis_text:'规范阐明原文条件。',
    ...base,cn_study_json:JSON.stringify({version:1,group,question})};
}

test('语文结构化译文和双轨作文可转为网页及两小时讲义解析',async()=>{
  const classical=hydrateBankQuestionFull(question({key:'classical',translation:[{original:'既至，乃问其故。',plain:'到了以后，才问其中的缘故。',notes:'乃：才。'}]},
    {signal:'按语境直译',evidence:'乃问其故',scoring:[{points:2,text:'译出才问的限制'}]}));
  const essay=hydrateBankQuestionFull(question({key:'essay'},{signal:'处理二元关系',evidence:'个体选择与公共规则',scoring:[{points:2,text:'明确主张'}],
    essay:{keywords:['边界'],basic:{outline:['先提出主张'],sample:['保底范文示例']},advanced:{outline:['辨明范围'],sample:['拔尖范文示例']}}}));
  assert.ok(classical.cnStudy.group.translation.length);
  assert.ok(classical.deepStudy.sections.some(row=>row.body.includes('才问其中的缘故')));
  const doc=buildScoreLessonHandoutDocx({handout:{title:'语文 · 单次 2 小时面授攻坚讲义',subjectKey:'cn',edition:'teacher',
    units:[{nodeTitle:'语文实战',motherQuestions:[classical,essay],inClassVariants:[],acceptanceQuestions:[],homeworkQuestions:[],reviewQuestions:[]}],segments:[{key:'inClass',title:'课堂',clock:'15–80 分钟'}]}});
  for(const marker of ['逐句白话','保底范文示例','拔尖范文示例'])assert.ok(Buffer.from(doc.bytes).includes(Buffer.from(marker)),marker);
  const paper=await buildPaperDocument({},{questions:[essay],stage:'senior',subjectLabel:'语文',paperId:'cn-sample'});
  assert.ok(Buffer.from(paper.bytes).includes(Buffer.from('拔尖范文示例')));
});

test('语文六空按题序逐空核验并兼容常见分隔符',()=>{
  const group={q_id:'art_hubei_cn_v1_p01_dicta_q17',question_type:'填空',answer_text:'甲\n乙\n丙\n丁\n戊\n己'};
  assert.equal(gradeQbankExactAnswer(group,'甲、乙；丙\n丁，戊,己'),true);
  assert.equal(gradeQbankExactAnswer(group,'甲、己；丙\n丁，戊,乙'),false);
  assert.equal(gradeQbankExactAnswer(group,'甲乙丙丁戊己'),true);
  assert.equal(gradeQbankExactAnswer(group,'甲己丙丁戊乙'),false);
  assert.equal(gradeQbankExactAnswer(group,'甲乙丙丁戊'),false);
});

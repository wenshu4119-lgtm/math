import assert from 'node:assert/strict';
import test from 'node:test';
import {buildDynamicPlan} from '../dynamic-plan-engine.mjs';
import {CHINESE_BANK_SERIES,chineseStudyTrack} from '../chinese-score-track.mjs';

const q=(stem,nodeId) => ({nodeId,questions:[{qId:`${CHINESE_BANK_SERIES}_${stem}`,isVariant:0}]});
const coverageBySubject={cn:[q('p01_info_q01','senior_cn_c14_i5'),q('p02_lit_q06','senior_cn_c15_i1'),
  q('p01_lit_q08','senior_cn_c15_i9'),q('p02_info_q04','senior_cn_c14_i11'),q('p01_essay_q23','senior_cn_c16_i2')]};
const recitationBySubject={cn:[['名篇名句默写','names'],['文言实词','words'],['文言长句直译','translation']].flatMap(([category,base])=>
  Array.from({length:12},(_,n)=>({itemId:`${base}-${n}`,category,sourceType:CHINESE_BANK_SERIES,nodeId:'senior_cn_c10_i1'})))};
const context={delivery:true,stage:'senior',subject:'cn',startDate:'2026-12-02',examDate:'2027-06-07',learningAbility:'regular',
  coverageBySubject,recitationBySubject};

test('语文 75→92 保底 5 节、98→122 拔尖 9 节，每有效学习日绑定相应定量材料',()=>{
  for (const [startScore,targetScore,key,lessons,daily,sectionKinds,capacities] of [
    [75,92,'foundation',5,25,['quotes','words','basicReading'],[5,5,1]],
    [98,122,'advanced',9,40,['quotes','translation','advancedReading','essay'],[5,2,1,1]]
  ]) {
    const plan=buildDynamicPlan({...context,startScore,targetScore});
    assert.ok(plan.feasible);
    const course=plan.delivery.subjectSummaries[0];
    assert.equal(course.chineseTrack.key,key);
    assert.equal(course.chineseTrack.dailyMinutes,daily);
    assert.equal(course.faceToFaceWeight,.55);
    assert.equal(course.lessonCount,lessons);
    assert.equal(course.allocation.faceToFaceMinutes,lessons*120);
    assert.equal(plan.delivery.lessonCount,lessons);
    assert.ok(plan.delivery.lessons.every(lesson=>lesson.date&&lesson.minutes===120&&lesson.chineseTrack.key===key&&lesson.chineseFocus.length));
    assert.equal(plan.requiredMinutes,lessons*120+plan.studyDays*daily);
    assert.equal(plan.delivery.physicalRequiredMinutes,plan.requiredMinutes);
    const passes=plan.delivery.dailySchedule.flatMap(day=>day.dailyPasses || []);
    const sourceIds=new Set(coverageBySubject.cn.flatMap(row=>row.questions.map(question=>question.qId)));
    const reciteIds=new Set(recitationBySubject.cn.map(row=>row.itemId));
    assert.deepEqual(passes.map(pass=>pass.date),plan.studyDates);
    for (const pass of passes) {
      assert.equal(pass.minutes,daily);
      assert.deepEqual(pass.sections.map(section=>section.kind),sectionKinds);
      assert.deepEqual(pass.sections.map(section=>section.itemIds?.length ?? section.questionIds.length),capacities);
      assert.equal(pass.sections.reduce((sum,section)=>sum+section.minutes,0),daily);
      assert.ok(pass.sections.every(section=>section.missing===0
        && (section.itemIds || []).every(id=>reciteIds.has(id)) && (section.questionIds||[]).every(id=>sourceIds.has(id))));
    }
    assert.notDeepEqual(passes[0].sections[0].itemIds,passes[1].sections[0].itemIds);
  }
});

test('课时衔接符合能力档位，没有原始材料的过关项目标记缺口',()=>{
  assert.deepEqual(['fast','regular','intensive'].map(ability=>chineseStudyTrack(100,ability).lessonCount),[8,9,10]);
  assert.deepEqual(['fast','regular','intensive'].map(ability=>chineseStudyTrack(115,ability).lessonCount),[14,15,16]);
  const bridge=buildDynamicPlan({...context,coverageBySubject:{},recitationBySubject:{},startScore:86,targetScore:108});
  assert.equal(bridge.delivery.lessonCount,7);
  assert.equal(bridge.delivery.subjectSummaries[0].chineseTrack.dailyMinutes,33);
  const first=bridge.delivery.dailySchedule[0].dailyPasses[0];
  assert.ok(first.sections.every(section=>section.missing===section.required&&(section.itemIds||section.questionIds).length===0));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artCalendarPlan } from '../src/art-calendar-plan.mjs';

const base={subjects:['hist','geo','politics'],currentScore:350,targetScore:520};
function plan(info) {
  return artCalendarPlan({...base,...info},(_,code)=>{throw Error(code);});
}

test('60—150 自然日覆盖三档，90 天只用 77 个学习日，各段、周课、时长预算可独立复算',()=>{
  for (let remainingDays=60;remainingDays<=150;remainingDays++) {
    for (const dailyMinutes of [30,90,190,300]) {
      const result=plan({remainingDays,dailyMinutes});
      assert.equal(result.trainingDays,Math.floor(remainingDays*6/7));
      assert.equal(result.band,remainingDays<90?'60–89':remainingDays<120?'90–119':'120–150');
      assert.equal(result.trainingDays+result.restDays,remainingDays);
      assert.equal(new Set(result.tiers.map(t=>t.phases.join(':'))).size,3);
      for (const tier of result.tiers) {
        assert.equal(tier.phases.reduce((sum,n)=>sum+n),result.trainingDays);
        assert.ok(tier.minutes<=dailyMinutes);
        assert.equal(tier.days.length,6);
        assert.equal(new Set(tier.days.flat()).size,6);
        for (const row of tier.week) assert.equal(tier.days.flat().filter(k=>k===row.key).length,row.periods);
      }
    }
  }
  assert.equal(plan({remainingDays:90}).trainingDays,77);
});
test('同分异科、失分比例、错因改变分配，拒绝超出自然日、科目及失分范围的输入',()=>{
  const a=plan({losses:{cn:80,math:130,en:60,hist:50,geo:30,politics:50}});
  const b=plan({losses:{cn:80,math:70,en:60,hist:50,geo:90,politics:50},lossType:'methods'});
  assert.equal(a.focus,'math');
  assert.equal(b.focus,'geo');
  assert.notDeepEqual(a.tiers[0].days,b.tiers[0].days);
  assert.notEqual(a.tiers[0].action,b.tiers[0].action);
  assert.notEqual(plan({lossSubject:'hist'}).focus,plan({lossSubject:'geo'}).focus);
  for (const item of [{remainingDays:59},{remainingDays:151},{dailyMinutes:0},{lossSubject:'bio'},
    {lossType:'toString'},{losses:{math:151}},{losses:{cn:150,math:150,en:120}},{losses:{geo:-1}}]) assert.throws(()=>plan(item));
});

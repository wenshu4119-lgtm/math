import test from 'node:test';
import assert from 'node:assert/strict';
import { accuracyLight } from '../src/accuracy-light.mjs';
import { computeTrafficLight } from '../manual-catalog.mjs';
import { workspaceNodeLight } from '../combat-upgrade-engine.mjs';
import { classroomLightForRate } from '../teacher-classroom-store.mjs';

test('四档原始分数边界跨手册、报告和课堂一致，旧阈值和连续错题不改灯', () => {
  for (const [correct, total, expected] of [
    [0,0,'gray'],[0,1,'red'],[159,200,'red'],[160,200,'yellow'],
    [179,200,'yellow'],[180,200,'green'],[1,1,'green'],[89999,100000,'yellow'],[79999,100000,'red']
  ]) {
    const custom = {greenMin:50,yellowMin:40,redErrorRate:0.05,yellowErrorRate:0.01};
    assert.equal(accuracyLight(correct,total),expected);
    assert.equal(classroomLightForRate(correct,total),expected);
    assert.equal(workspaceNodeLight({correct,attempts:total,examOverride:'red'},custom),expected);
    assert.equal(computeTrafficLight({completed_count:total,wrong_count:total-correct,
      planned_count:200000,consecutive_wrong:2,explained_count:1},custom).light_status,expected);
  }
});

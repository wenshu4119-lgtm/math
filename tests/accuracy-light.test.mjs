import test from 'node:test';
import assert from 'node:assert/strict';
import { accuracyLight, masteryLightSql } from '../src/accuracy-light.mjs';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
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

test('题库 SQL、网页共享规则、学习仓与教师验收按同一组原始分子分母判断', t=>{
  const sql = new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  const lookup = sql.prepare(`SELECT ${masteryLightSql} AS light FROM (SELECT ? AS mastered,? AS graded)`);
  const context = vm.createContext({window:{},localStorage:{getItem:()=>null,setItem(){}}});
  for (const name of ['public/shared/accuracy-light.js','frontend/store/learning-store.js']) {
    vm.runInContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),context);
  }
  const store = context.window.MingshiV2Store;
  const state = store.getState();
  state.stage = 'senior';
  for (const [correct,total,expected] of [[0,0,'gray'],[0,1,'red'],[159,200,'red'],
    [160,200,'yellow'],[179,200,'yellow'],[180,200,'green'],[9,10,'green'],[43,48,'yellow']]) {
    assert.equal(lookup.get(correct,total).light,expected);
    assert.equal(context.MrxuAccuracy.accuracyLight(correct,total),expected);
    state.nodeStats.point = {correct,attempts:total,wrong:total-correct,baselineLight:'green'};
    const planned = store.getNodeLightInfo('point',{nodeId:'point',title:'超纲'});
    assert.equal(planned.lockedGray,true);
    assert.equal(planned.light,expected);
    assert.equal(planned.accuracy,total ? 100 * correct / total : null);
    assert.match(planned.badgeNote,/基线评估/);
    assert.match(planned.badgeNote,/战略暂缓/);
    const unlocked = store.getNodeLightInfo('point',{nodeId:'point',title:'分式'});
    assert.equal(unlocked.lockedGray,false);
    assert.equal(unlocked.light,expected);
  }
  state.qbankNodeProgress.point = {attempts:200,correct:179,masteryAccuracy:90,light:'yellow'};
  assert.equal(store.getNodeLightInfo('point',{nodeId:'point'}).light,'yellow');
});

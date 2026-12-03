import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { configureLearnerCategory,enforceSceneScope,sceneAccount } from '../scene-routing.mjs';
import { hydrateBankQuestionFull } from '../art-light-table.mjs';
import { buildScoreLessonHandoutDocx } from '../art-docx-exports.mjs';
import { getPresetRecitation } from '../preset-recitation.mjs';
import { countBalancedEquations } from '../scripts/junior-rollout/check-equations.mjs';

test('初中爆破新增科目按明确绑定开放，旧数学单科与跨学段隔离保持',()=>{
  const defaultAccount=sceneAccount({user_scene:'junior_burst'});
  assert.deepEqual(defaultAccount.allowedSubjectKeys,['math']);
  const prefs=configureLearnerCategory('junior_burst',['phys','chem']);
  const account=sceneAccount({user_scene:prefs.userScene,subject_keys_json:JSON.stringify(prefs.subjectKeys)});
  assert.deepEqual(account.allowedSubjectKeys,['phys','chem']);
  assert.equal(enforceSceneScope(account,'junior','chem').subjectKey,'chem');
  assert.throws(()=>enforceSceneScope(account,'junior','en'),{status:403,code:'subject_not_bound'});
  assert.throws(()=>enforceSceneScope(account,'senior','phys'),{status:403,code:'stage_not_allowed'});
  assert.throws(()=>configureLearnerCategory('junior_burst',['bio']),{status:400});
});

test('初中物理4+2按四板块和两个折叠区渲染，SVG写入面授Word',()=>{
  const figure='<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><line x1="10" y1="15" x2="80" y2="15"/></svg>';
  const sections=['考点定位','破题过程','规范步骤','易错预警','同源变式','微笔记'].map(heading=>({heading,body:'给定物体匀速运动，受力方向与作用对象分别判断。'}));
  const row=hydrateBankQuestionFull({q_id:'art_hubei_jun_v1_phys_p01_q01',stage:'junior',subject_key:'phys',manual_node_id:'junior_phys_c21_i2',
    options_json:'[]',stem_text:'小车在水平方向保持匀速。',answer_text:'水平合力为零。',analysis_text:'答出同一物体受力。',
    junior_study_json:JSON.stringify({version:1,subject:'phys',sections,diagramSvg:figure})});
  const window={MingshiV2Api:{escapeHtml:value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])}};
  runInNewContext(readFileSync(new URL('../frontend/components/nine-dimensions.js',import.meta.url),'utf8'),{window});
  const html=window.MingshiV2NineDimensions.render(row);
  assert.match(html,/data-physics-practical/);
  assert.equal([...html.matchAll(/<details class="nine-dimension"/g)].length,2);
  assert.match(html,/data:image\/svg\+xml/);
  const file=buildScoreLessonHandoutDocx({handout:{title:'初中物理两小时讲义',subjectKey:'phys',edition:'teacher',
    units:[{nodeTitle:'受力',motherQuestions:[row],inClassVariants:[],acceptanceQuestions:[],homeworkQuestions:[],reviewQuestions:[]}],segments:[{key:'inClass',title:'精讲',clock:'15–80 分钟'}]}});
  assert.ok(Buffer.from(file.bytes).includes(Buffer.from(figure)));
});

test('初中新增三科显式挖空可读且既有高中英语仍使用自己的轨道',()=>{
  for(const subject of ['en','phys','chem']){
    const entry={subject_key:subject,item_id:`art_hubei_jun_v1_${subject}_p01_r01`,blank_text:'补充________。',blank_answers_json:'["正确内容"]'};
    assert.equal(getPresetRecitation(entry)?.answers[0].answer,'正确内容');
    assert.equal(getPresetRecitation({...entry,item_id:'legacy_en_row'}),null);
  }
});

test('化学方程式质量门禁识别 Unicode 下标、计量系数和原子守恒',()=>{
  assert.equal(countBalancedEquations('标准：Ca(OH)₂ + 2HCl → CaCl₂ + 2H₂O；文字：产物变化 → 温度变化。'),1);
  assert.throws(()=>countBalancedEquations('H₂ + O₂ → H₂O'),/原子守恒/);
});

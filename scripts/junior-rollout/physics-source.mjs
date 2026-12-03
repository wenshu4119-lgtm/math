import {conceptualQuestions} from './physics-concepts.mjs';
import {quantitativeQuestions,contexts} from './physics-quantitative.mjs';
import {experimentQuestion} from './physics-experiments.mjs';
import {mechanicsApplied,electricityApplied,heatApplied,buoyancyApplied} from './physics-applied.mjs';
import {expect} from './physics-format.mjs';

function buildPaper(scene,index){
 const number=index+1;
 const context=conceptualQuestions(number);
 const quantitative=quantitativeQuestions(number);
 const applied=[experimentQuestion(number),mechanicsApplied(number),electricityApplied(number),heatApplied(number),buoyancyApplied(number)];
 const questions=[...context.map(row=>row.question),...quantitative.choices.map(row=>row.question),
   ...quantitative.fills,...applied.map(row=>row.question)];
 const recitations=[...context.map(row=>row.memory),...quantitative.choices.map(row=>row.memory),...applied.map(row=>row.memory)];
 expect(questions.every((q,index)=>q.no===index+1),'Nonconsecutive physics question IDs on paper '+number);
 expect(questions.length===20&&questions.reduce((sum,row)=>sum+row.points,0)===70,'Incomplete 70-point physics simulation '+number);
 expect(recitations.length===15,'Incomplete physics memory pack '+number);
 return {number,title:'初中物理原创中考风格模拟第'+number+'套·'+scene.title,questions,recitations};
}
export const physicsPapers=contexts.map(buildPaper);


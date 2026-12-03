const letters=['A','B','C','D'];
export const units = {
  scale:'c1_i4', motion:'c2_i2', speed:'c3_i3', average:'c4_i1', slope:'c4_i2',
  sound:'c5_i1', medium:'c5_i2', frequency:'c6_i1', amplitude:'c6_i4', echo:'c7_i2', soundEnergy:'c7_i3', noise:'c8_i4',
  temperature:'c9_i1', melt:'c10_i3', evaporate:'c11_i4', boiling:'c11_i3', condensation:'c11_i6', sublimation:'c12_i1',
  straight:'c13_i2', reflect:'c14_i3', reflectExperiment:'c14_i2', mirror:'c15_i2', mirrorExperiment:'c15_i1',
  refract:'c16_i2', spectrum:'c17_i2', lens:'c18_i7', lensExperiment:'c18_i6', vision:'c18_i9',
  density:'c19_i3', mass:'c19_i1', gravity:'c20_i3', equilibrium:'c21_i2', inertia:'c21_i1', friction:'c21_i3',
  pressure:'c22_i1', hydro:'c22_i2', atmosphere:'c22_i3', flow:'c22_i4',
  buoyancy:'c23_i1', archimedes:'c23_i2', float:'c23_i3',
  work:'c24_i1', mechanicalPower:'c24_i2', energy:'c24_i3', conservation:'c24_i4',
  lever:'c25_i1', pulley:'c25_i2', efficiency:'c25_i3',
  heat:'c26_i3', internal:'c26_i2', fuel:'c26_i4', conversion:'c26_i5',
  charge:'c27_i1', circuit:'c27_i2', current:'c27_i3', voltage:'c27_i4', resistance:'c27_i5',
  ohmExperiment:'c28_i1', ohm:'c28_i2', measureResistance:'c28_i3', network:'c28_i4',
  electricalWork:'c28_i5', electricalPower:'c28_i6', lamp:'c28_i7', joule:'c28_i8',
  household:'c29_i1', magnet:'c29_i2', induction:'c29_i3', communication:'c29_i4', renewable:'c29_i5'
};
const nodeFor=key=>{
 const code=units[key];
 if(!code)throw Error('Missing junior physics catalogue key '+key);
 return 'junior_phys_'+code;
};
const titles=['考点定位','破题过程','规范步骤','易错预警','同源变式','微笔记'];
const sections=values=>({sections:titles.map((heading,index)=>({heading,body:values[index]}))});
export const fmt=value=>String(Math.round((value+Number.EPSILON)*100000000)/100000000);
export const expect=(check,message)=>{if(!check)throw Error(message);};
export function choice(no,paper,key,topic,stem,correct,distractors,method,steps,trap,variant,note,diagramSvg){
 if(new Set([correct,...distractors]).size!==4 || distractors.length!==3)throw Error(topic+' has non-unique or incomplete options');
 const position=(paper*3+no*3+Math.trunc((no+paper)/4))%4;
 const options=[...distractors];
 options.splice(position,0,correct);
 return {no,topic,stem,options,type:'选择',points:2,answer:letters[position],nodeId:nodeFor(key),study:sections([topic,method,'应选“'+correct+'”。'+steps,trap,variant,note]),...(diagramSvg?{diagramSvg}:{})};
}
export function fill(no,key,topic,stem,answer,method,steps,trap,variant,note,diagramSvg){
 return {no,topic,stem,type:'填空',points:3,answer:String(answer),nodeId:nodeFor(key),study:sections([topic,method,steps,trap,variant,note]),...(diagramSvg?{diagramSvg}:{})};
}
export function applied(no,key,topic,context,parts,method,trap,variant,note,diagramSvg){
 expect(parts.every(([points,ask,solution])=>Number.isInteger(points)&&points>0&&ask&&solution)&&parts.reduce((n,row)=>n+row[0],0)===7,topic+' marks');
 const stem=context+'\n'+parts.map(([points,ask],index)=>'（'+(index+1)+'）'+ask+'（'+points+'分）').join('\n');
 const answer=parts.map(([points,_ask,solution],index)=>'（'+(index+1)+'）'+solution+'（'+points+'分）').join('\n');
 return {no,topic,stem,type:'解答',points:7,answer,nodeId:nodeFor(key),study:sections([topic,method,answer,trap,variant,note]),...(diagramSvg?{diagramSvg}:{})};
}
export function recap(key,prompt,answer,category){
 expect((prompt.match(/________/g)||[]).length===1&&answer,'Physics recall must have one nonempty answer');
 return {prompt,answer:String(answer),category,nodeId:nodeFor(key)};
}


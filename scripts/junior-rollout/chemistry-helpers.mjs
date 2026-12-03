import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';

const catalog = new Map(FULL_MANUAL_CATALOG.junior.chem.flatNodes.map(node=>[node.nodeId,node.title]));
const principles = {
  1:'物理变化与化学变化的分界是有无新物质生成，现象只有和条件及证据对应时才可用于推断。',
  2:'质量守恒针对发生化学反应的物质总质量，确定称量边界，计入实际参加反应的物质和全部生成物。',
  3:'化学方程式的反应物、生成物和条件应符合事实，只调整化学计量数让每种元素的原子数守恒。',
  4:'空气是混合物。氧气能支持某些物质燃烧，支持燃烧不等于本身具有可燃性。',
  5:'组成元素相同不等于性质相同。碳单质及碳的氧化物应按各自结构、条件和证据判断。',
  6:'溶解、分离或稀释时先拆分溶剂和溶质，再核定溶液质量，不能把未溶固体计入溶液。',
  7:'金属性质与材料结构、反应对象和环境条件相关，实验结论只在所给对照成立。',
  8:'酸碱性用 pH 或经验证的指示剂判断，实际发生的变化要结合反应条件和对照。',
  9:'盐的名称由构成离子决定。区分溶解、混合与反应，依据物质的特性及是否产生新物质。',
  10:'质子数决定元素种类；原子形成离子时核外电子数改变，原子核不因此改变。',
  11:'化学式下标表示组成，式前系数表示粒子个数之比。相对质量的总和按实际原子数计算。',
  12:'燃烧条件包括可燃物、氧化剂以及温度达到着火点，阻断任一条件可阻碍相应燃烧。',
  13:'判断生活材料与物质用途要根据具体结构、性能和使用条件，避免绝对化。',
  14:'实验读数和比较须说明仪器、对照及计量条件，观察和解释应分别记录。',
  15:'气体性质的判断和净化需考虑目标气体是否损失，并经对照确认；题中只分析给定资料。',
  16:'物质检验要先明确待检对象，再比较能区分的现象，单个非特异现象不能保证唯一结论。'
};

function location(code) {
  const nodeId='junior_chem_c'+code;
  const title=catalog.get(nodeId);
  if (!title) throw new Error('不存在的化学考点 '+nodeId);
  return { nodeId,topic:title.replace(/^【题型\d+】/u,''),principle:principles[Number(code.split('_')[0])] };
}

function study(stem, principle, reasoning, rubric, caution) {
  return {sections:[
    {heading:'现象与证据',body:stem},
    {heading:'知识依据',body:principle},
    {heading:'推断步骤',body:reasoning},
    {heading:'采分点',body:rubric},
    {heading:'易错提醒',body:caution}
  ]};
}

function makeChoice(paper, no, line) {
  const [code,stem,correct,wrong,reason,caution]=line;
  const {nodeId,topic,principle}=location(code);
  if (wrong.length!==3 || new Set([correct,...wrong]).size!==4) throw new Error('选择题选项数异常 '+paper+'/'+no);
  const index=(paper*3+no+Math.floor(no/3))%4;
  const options=[...wrong];
  options.splice(index,0,correct);
  const answer='ABCD'[index];
  return {no,nodeId,topic,stem,options,type:'选择',points:2,answer,
    study:study(stem,principle,reason,'【2分】选 '+answer+'。'+correct+'。',caution)};
}

function makeWritten(no,line,type) {
  const [code,stem,answer,criteria,caution]=line;
  const {nodeId,topic,principle}=location(code);
  const points=criteria.reduce((total,[mark])=>total+mark,0);
  const rubric=criteria.map(([mark,body])=>'【'+mark+'分】'+body).join('\n');
  const reasoning=criteria.map(([,body],index)=>'（'+(index+1)+'）'+body).join('\n');
  return {no,nodeId,topic,stem,answer,type,points,study:study(stem,principle,reasoning,rubric,caution)};
}

export function defineChemistryPaper({number,title,choices,fills,written,memory}) {
  if (choices.length!==10 || fills.length!==4 || written.length!==4 || memory.length!==15) throw new Error('化学套卷结构异常 '+number);
  const questions=[...choices.map((line,index)=>makeChoice(number,index+1,line)),
    ...fills.map((line,index)=>makeWritten(index+11,line,'填空')),
    ...written.map((line,index)=>makeWritten(index+15,line,'解答'))];
  const points=questions.reduce((total,q)=>total+q.points,0);
  if (points!==50) throw new Error('化学卷面应为 50 分 '+number);
  const recitations=memory.map(([code,prompt,answer,category='现象'])=>{
    if ((prompt.match(/________/g)||[]).length!==1 || !answer.trim()) throw new Error('化学默写只有一个明确空位 '+number);
    return {nodeId:location(code).nodeId,prompt,answer,category};
  });
  return {number,title,questions,recitations};
}

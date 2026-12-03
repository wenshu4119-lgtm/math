const letters = ['A','B','C','D'];
const anchors = {
  1:'c14_i5',2:'c14_i6',3:'c14_i7',4:'c14_i11',5:'c14_i14',
  6:'c15_i6',7:'c15_i7',8:'c15_i13',9:'c15_i18',
  10:'c10_i12',11:'c11_i2',12:'c10_i13',13:'c10_i15',14:'c10_i14',
  15:'c12_i2',16:'c12_i3',17:'c13_i1',18:'c2_i6',19:'c3_i2',20:'c1_i2','21–22':'c7_i2',23:'c16_i2'
};

function question(no,type,points,ask,answer,signal,evidence,scoring,extras={}) {
  return {no,nodeId:'senior_cn_'+anchors[no],type,points,ask,answer,signal,evidence,scoring,...extras};
}

export function choose(no,ask,options,correct,signal,evidence,reasons,points=3) {
  if (options.length!==4 || reasons.length!==4 || !letters.includes(correct)) throw Error('bad choice '+no);
  const optionDiagnostics=options.map((text,index)=>({option:letters[index],type:letters[index]===correct?'正确依据':'误项辨析',why:reasons[index],text}));
  return question(no,'选择',points,ask,correct,signal,evidence,[{points,text:reasons[letters.indexOf(correct)]}],{options,optionDiagnostics});
}

export function write(no,ask,signal,evidence,marks,extras={}) {
  const scoring=marks.map(([points,text])=>({points,text}));
  return question(no,'解答',scoring.reduce((n,row)=>n+row.points,0),ask,scoring.map(row=>row.text).join('\n'),signal,evidence,scoring,extras);
}

export function group(key,title,text,questions,translation) {
  return {key,title,text,questions,...(translation ? {translation:translation.map(([original,plain,notes])=>({original,plain,notes}))} : {})};
}

export function dictate(entries) {
  const answers=entries.flatMap(([, pair])=>pair);
  const blanks=entries.map(([prompt,answers])=>({prompt,answers}));
  const text=entries.map(([prompt],i)=>'（'+(i+1)+'）'+prompt).join('\n');
  return group('dicta','名篇名句默写',text,[question(17,'填空',6,'写出三小题的六处原句，按空位依次作答。',answers.join('；'),
    '由语境锁定出处，再用上下句及语法关系校验。','三小题所给作者、篇名和情境',
    answers.map((text,index)=>({points:1,text:'第'+(index+1)+'空：'+text})),{blanks})]);
}

export function essay(text,keywords,basicOutline,basicSample,advancedOutline,advancedSample) {
  const ask='自选角度，明确立意，自拟标题，写一篇不少于800字的文章。不得套作，不得抄袭。';
  return group('essay','写作',text,[write(23,ask,'材料含具体冲突与价值选择，立意要回应二者如何相处或取舍。',text,
    [[20,'内容：扣住材料的关键冲突，立意明确，有能解释选择的事实或例证。'],[20,'表达：组织成完整篇章，论点和分论点有逻辑，论据与推理衔接，语言准确。'],
      [20,'发展等级：能辨析条件和边界，写出有解释力的细节或反证，并给出可信的行动方案。']],
    {essay:{keywords,basic:{target:45,outline:basicOutline,sample:basicSample},advanced:{target:52,outline:advancedOutline,sample:advancedSample}}})]);
}

export function recite(rows, classical, translationIndices=[]) {
  const translations = translationIndices.map(index=>{
    const row=classical.translation[index];
    return ['直译下列文言句“'+row.original+'” ________',row.plain,'文言长句直译'];
  });
  const items=rows.concat(translations);
  if (items.length!==25) throw Error('Each paper should supply 25 recall items.');
  return items.map(([prompt,answer,category])=>({
    prompt,answer,category,
    nodeId: 'senior_cn_'+(category==='文言实词'?'c10_i1':category==='文言长句直译'?'c10_i15':category==='名篇名句'?'c13_i1':'c11_i6')
  }));
}

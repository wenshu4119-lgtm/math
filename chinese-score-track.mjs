export const CHINESE_BANK_SERIES = 'art_hubei_cn_v1';
export const CHINESE_PASS_COMPLETION = 'chinese-daily-pass-complete';
export const chinesePassHasMaterials = pass => Boolean(pass?.sections?.length && pass.sections.every(section=>section.missing===0));
const LESSON_MINUTES = 120;

const FOUNDATION_TOPICS = [
  ['dicta','名篇名句理解式默写','13:i1,i2,i3,i4'],
  ['classicalReading','文言断句、实词与文意','10:i12,i1,i2,i10,i13;11:i1,i2'],
  ['classicalTranslation','文言直译与句式','10:i15,i7,i8,i3,i4'],
  ['info','现代文信息筛选与分点概括','14:i5,i4,i11,i6,i10'],
  ['language','成语、病句、标点与语境','2:i6,i10;3:i2,i5;1:i1,i4;7:i2'],
  ['essay','五段三分式议论文','16:i4,i1,i7']
];
const ADVANCED_TOPICS = [
  ['literature','文学意蕴、叙事与语言技巧','15:i9,i13,i18,i7,i12,i14,i16'],
  ['poetry','古诗对比鉴赏与表达作用','12:i3,i7,i1,i4;18:i1,i2'],
  ['argument','二元思辨立意与论证','16:i2,i3,i8,i9,i10']
];

export function chineseStudyTrack(targetScore, ability='regular') {
  const level = Math.max(0,Math.min(1,(targetScore-100)/15));
  const key = !level ? 'foundation' : level===1 ? 'advanced' : 'bridge';
  const shift = ability==='fast' ? -1 : ability==='intensive' ? 1 : 0;
  const lessonCount = Math.round(9+level*6)+shift;
  return {
    key, label:key==='foundation'?'保底及格轨':key==='advanced'?'总分拔尖轨':'衔接提升轨',
    lessonCount, lessonMinutes:LESSON_MINUTES, dailyMinutes:Math.round(25+level*15),
    advancedPractice:level>=.5
  };
}

export function chineseCourseTopics(track, available) {
  const index = new Map(available.map(unit=>[unit.nodeId,unit]));
  const syllabus = track.key==='foundation' ? FOUNDATION_TOPICS
    : [...FOUNDATION_TOPICS,...(track.key==='advanced' ? ADVANCED_TOPICS : ADVANCED_TOPICS.slice(0,2))];
  const topics = syllabus.map(([id,title,sequence])=>{
    const chapters=sequence.split(';').map(group=>group.split(':'));
    const chapterIds=chapters.map(([chapter])=>'senior_cn_c'+chapter);
    const candidates=chapters.flatMap(([chapter,items])=>items.split(',').map(item=>index.get('senior_cn_c'+chapter+'_'+item)).filter(Boolean));
    return {id:'cn-'+id,title,chapterIds,candidates,nodeIds:[]};
  });
  const seats = track.lessonCount*2;
  for (let i=0,left=seats;left>0;i+=1) {
    const round=topics.filter(topic=>topic.candidates[i]);
    if (!round.length) break;
    for (const topic of round.slice(0,left)) {
      topic.nodeIds.push(topic.candidates[i].nodeId);
      left-=1;
    }
  }
  return {
    selected:topics.flatMap((topic,topicIndex)=>topic.nodeIds.map(id=>({...index.get(id),
      topicClusterId:topic.id,topicClusterOrder:topicIndex,chineseFocus:topic.title}))),
    clusters:topics.filter(topic=>topic.nodeIds.length).map(({candidates,...topic})=>topic)
  };
}

const categoryFor = {
  quotes:'名篇名句默写', words:'文言实词', translation:'文言长句直译'
};

function idRows(items,kind) {
  if (Object.hasOwn(categoryFor,kind)) {
    return [...new Set(items.filter(row=>row.sourceType===CHINESE_BANK_SERIES && row.category===categoryFor[kind])
      .map(row=>row.itemId).filter(Boolean))];
  }
  return [];
}

function dailyRules(track) {
  if (track.advancedPractice) {
    return [
      ['quotes','高危名句默写',5,8],
      ['translation','文言长句直译',2,10],
      ['advancedReading','高阶阅读主观题采分训练',1,track.dailyMinutes-26],
      ['essay','思辨作文段落仿写',1,8]
    ];
  }
  return [
    ['quotes','高危名句默写',5,8],
    ['words','文言实词义项',5,7],
    ['basicReading','基础阅读或语用训练',1,track.dailyMinutes-15]
  ];
}

export function chineseDailyPasses(track,dates,recitations=[],questions=[]) {
  const ids=[...new Set(questions.flatMap(row=>[...(row.questionIds||[]),...(row.questions||[]).map(item=>item.qId||item.q_id)]).filter(Boolean))];
  const source = dailyRules(track).map(([kind,label,required,minutes])=>{
    const pattern = kind==='essay' ? /^art_hubei_cn_v1_p\d{2}_essay_q\d{2}$/
      : kind==='advancedReading' ? /^art_hubei_cn_v1_p\d{2}_(?:info_q0[45]|lit_q0[89])$/
      : kind==='basicReading' ? /^art_hubei_cn_v1_p\d{2}_(?:info_q0[1-3]|lit_q0[67]|language_q(?:18|19|20))$/ : null;
    const pool=pattern ? ids.filter(id=>pattern.test(id)).sort() : idRows(recitations,kind).sort();
    return {kind,label,required,minutes,pool,field:pattern?'questionIds':'itemIds'};
  });
  return dates.map((date,index)=>({date,subjectKey:'cn',track:track.key,label:track.label,minutes:track.dailyMinutes,
    sections:source.map(({pool,field,...section})=>({ ...section,
      [field]:Array.from({length:Math.min(section.required,pool.length)},(_,i)=>pool[(index*section.required+i)%pool.length]),
      missing:Math.max(0,section.required-pool.length)
    }))}));
}

import { chemistryGuide } from './jiaocaibang-language-chemistry.mjs';

const capture = 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.t/zh-CN/1787023121026/transcode/image/5.jpg';
const edition = '人教版义务教育化学（2024年修订版）';
const chapterId = 'kbchapter_junior_chem_rj24_9a_5';
const topicId = 'mass_conservation';

const svg = (label, elements) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 175" role="img" aria-label="${label}"><title>${label}</title><rect x="2" y="2" width="636" height="171" rx="8" fill="#f4f8fc" stroke="#b7cbde"/>${elements}</svg>`;

const boundaryDiagram = svg('敞口称量的质量去向', [
  '<rect x="135" y="50" width="375" height="80" rx="10" fill="#fff" stroke="#275889" stroke-width="3" stroke-dasharray="6 4"/>',
  '<path d="M352 97V20m-8 10 8-10 8 10" fill="none" stroke="#a74032" stroke-width="3"/>',
  '<g fill="#203b57" font-size="20"><text x="150" y="77">称量边界</text><text x="165" y="114">装置与剩余物</text><text x="368" y="30">气体离开</text><text x="164" y="156">敞口读数下降量等于唯一逸出物的质量</text></g>'
].join(''));
const atomsDiagram = svg('从左右原子数确定一个未知分子', [
  '<path d="M304 44V125" stroke="#7894ad" stroke-width="2"/>',
  '<g fill="#203b57" font-size="19" text-anchor="middle"><text x="159" y="45">反应前总计</text><text x="465" y="45">减去已知生成物</text><text x="159" y="87">逐种元素计数</text><text x="465" y="87">得到未知项总原子数</text><text x="465" y="128">按未知项系数均分</text></g>',
  '<path d="M208 115H269m-10-7 10 7-10 7M418 94V109m-5-5 5 5 5-5" fill="none" stroke="#275889" stroke-width="3"/>'
].join(''));
const dataDiagram = svg('状态表中用前后差量找参加反应的质量', [
  '<path d="M98 64H542 M98 99H542 M98 135H542 M212 34V135 M365 34V135" stroke="#7894ad" stroke-width="2"/>',
  '<g fill="#203b57" font-size="19" text-anchor="middle"><text x="156" y="54">对象</text><text x="287" y="54">反应前</text><text x="451" y="54">反应后</text><text x="156" y="88">反应物</text><text x="287" y="88">投料量</text><text x="451" y="88">剩余量</text><text x="156" y="123">生成物</text><text x="287" y="123">初始量</text><text x="451" y="123">结束量</text><text x="320" y="158">同一物质的质量差说明消耗或生成</text></g>'
].join(''));

const step = (title,body,comment) => ({title,body,...(comment ? {comment} : {})});
const models = [
  {
    id:'mass_boundary',title:'开放称量的质量收支',triggers:['同一装置反应前后称量','气体逸出或空气参与','求质量差或解释读数变化'],
    conclusion:'称后＝称前＋进入质量−离开质量。只在确认唯一进出物时，才能把全部读数差归给该物质。',
    method:[step('圈定秤盘','画出称量范围，找出前后都称到的物体。'),step('对应增减','进入称量范围记增加，离开记减少。'),step('复核归因','题干须排除器材更换、物料飞溅及其他气体进出。')],
    svgDiagram:boundaryDiagram,diagramAlt:'虚线框是称量范围，向上箭头代表生成气体离开；框内保留装置与剩余物。',
    authoredPractice:[{
      id:'mass_boundary_practice',title:'补计已经离开的生成物',origin:'authored',
      stem:'某次演示记录称量装置反应前为85.60 g，反应后为84.72 g。已知前后均称同一装置，没有物料飞溅，且只有一种生成气体从装置逸出。求逸出气体质量，并说明将装置外的这部分气体也计入时的总质量。',
      steps:[step('对应质量差','只有生成气体离开，质量为85.60 g−84.72 g＝0.88 g。','说明扣减对象及单位。'),
        step('把离开项加回','84.72 g＋0.88 g＝85.60 g。','两个质量值采用包含同一装置的口径。')],
      answer:'逸出气体0.88 g，计入该气体后总质量为85.60 g。',scoring:'找准逸出物1分，计算质量差1分，加回气体并写明总质量1分。'
    }]
  },
  {
    id:'atom_count',title:'反应式中的未知分子化学式',triggers:['方程式已经配平且有未知项','系数已知','用原子个数推断化学式'],
    conclusion:'先按元素记录反应两侧原子总数。未知项原子总量除以该项系数，得到每个分子的下标。',
    method:[step('先乘系数','每种分子的原子下标乘方程式前系数。'),step('逐种元素作差','从反应物一侧各元素总数减去已给生成物中的相应原子数。'),
      step('按未知系数均分','用每个分子的原子组成确定化学式，再回表逐元素核对。')],
    svgDiagram:atomsDiagram,diagramAlt:'左侧数反应物中各元素原子，右侧扣掉已知生成物，再按未知项的系数分组。',
    authoredPractice:[{
      id:'atom_count_practice',title:'由原子收支确定未知气体',origin:'authored',
      stem:'在符号等式2CO＋X→2CO₂中，各项系数已确定，X只含一种元素。根据反应前后原子数相等，求X。',
      steps:[step('统计已知原子数','2CO含2个碳原子和2个氧原子；2CO₂含2个碳原子和4个氧原子。','公式前的2乘整个分子。'),
        step('数出缺额','反应物侧缺2个氧原子。X系数是1，每个X含2个氧原子。','隐含系数1也要计入。')],
      answer:'X是O₂。',scoring:'正确统计氧原子1分，得到氧原子缺额并写O₂各1分。'
    }]
  },
  {
    id:'reaction_delta',title:'残余物与生成量的表格推断',triggers:['给出各物质的反应前后质量','反应后仍有反应物','少一个读数或要求判断消耗量'],
    conclusion:'反应物消耗量等于反应前质量减反应后质量，生成量按反方向作差。所有消耗量与生成量分别求和后相等。',
    method:[step('对每一行作差','克数减少为消耗，增加为生成。'),step('分两列求和','把消耗总量与生成总量列为一条守恒式。'),
      step('回到题问','需要反应后质量时，把算出的变化量加到该物质原有质量上。')],
    svgDiagram:dataDiagram,diagramAlt:'表格分别列反应物和生成物的初始及结束质量，配合各行的质量变化判定消耗或生成。',
    authoredPractice:[{
      id:'reaction_delta_practice',title:'有剩余量的密闭质量表',origin:'authored',
      stem:'密闭容器中四种物质甲、乙、丙、丁的初始质量依次为12 g、7 g、0 g、3 g，反应后质量依次为4 g、3 g、9 g、x g。质量仅在这四种物质之间变化。求丁净增加的质量和x。',
      steps:[step('求实际消耗与已知生成','甲消耗8 g，乙消耗4 g，共消耗12 g；丙生成9 g。','未反应的甲和乙应从投料中扣除。'),
        step('求丁净增加并还原读数','丁净增加12 g−9 g＝3 g；原有3 g，故x＝6 g。','生成量3 g与反应后总量6 g要分别作答。')],
      answer:'丁净增加3 g，x＝6。',scoring:'消耗量2分，丁净增加1分，最终质量1分。'
    }]
  }
];

const topic = {
  id:topicId,
  title:'化学反应的质量收支与微观解释',
  svgDiagram:chemistryGuide.svgDiagram,
  studyGuide:{
    ...chemistryGuide.studyGuide,
    foundation:{
      ...chemistryGuide.studyGuide.foundation,
      keywords:['参加反应','生成物','称量范围','原子的种类'],
      referenceNote:'本课的印刷页码经该版教材目录核对。下列数据是原创同步练习。',
      rules:[...chemistryGuide.studyGuide.foundation.rules,
        step('只计化学变化中转化的量','投料过量时，用投料质量减去反应后剩余质量。蒸发、溶解等物理变化本身无需通过化学反应来解释。')]
    },
    methods:{...chemistryGuide.studyGuide.methods,answerTemplate:'列出称量边界与进出物质 → 计算各变化量并标单位 → 说明加回或扣除的理由，核对反应物消耗量和生成量。'},
    example:{...chemistryGuide.studyGuide.example,origin:'authored'}
  }
};

export const chemistryMassLesson = {
  id:'kbsection_junior_chem_rj24_9a_5_1',chapterId,title:'课题1 质量守恒定律',sortOrder:1,sourceUrl:capture,
  textbookRef:[edition,'九年级上册','第五单元 化学反应的定量关系','课题1 质量守恒定律','印刷第110页'].join(' · '),
  lessonGuide:{overview:'从物质称量表和原子计数两条线理解质量守恒。本节覆盖称量范围、开放体系、未知化学式与反应前后质量变化。',topics:[topic],models},
  links:[
    ...Array.from({length:8},(_,index) => ({nodeId:'junior_chem_c2_i'+(index+1),topicId,sortOrder:index+1})),
    {nodeId:'junior_chem_c3_i3',topicId,sortOrder:9}
  ],
  modelLinks:[
    {modelId:'mass_boundary',questionId:'art_hubei_jun_v1_chem_p04_q18',sortOrder:1},
    {modelId:'atom_count',questionId:'art_hubei_jun_v1_chem_p07_q05',sortOrder:1},
    {modelId:'reaction_delta',questionId:'art_hubei_jun_v1_stem_complete_v1_chem_q_application-061',sortOrder:1}
  ]
};

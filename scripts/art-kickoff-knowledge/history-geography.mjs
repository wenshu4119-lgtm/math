import { readFileSync } from 'node:fs';

const historyTopics = [
  ['p01_q01','早期文明的多元起源'],['p01_q02','宋初分割地方权力'],['p01_q03','百日维新的执行局限'],['p01_q04','和平共处五项原则'],['p01_q05','唐代两税法的税基变化'],['p01_q06','雅典直接民主的范围'],['p01_q07','美国联邦制与分权'],['p01_q08','联合国集体安全机制'],['p01_q09','中世纪西欧多元社会组织'],['p01_q11','英美法系与大陆法系'],['p01_q12','古代户籍的治理作用'],['p01_q13','农业起源与定居'],['p01_q14','战后国际金融与贸易协调'],['p01_q16','丝绸之路上的多向交流'],
  ['p02_q01','商鞅变法中的军功爵'],['p02_q02','元朝宣政院的治理职能'],['p02_q03','临时约法约束行政权'],['p02_q04','社会主义建设时期的工业及国防'],['p02_q05','人口南迁与经济重心南移'],['p02_q07','工业革命的工厂制度'],['p02_q08','两极格局下的多极化趋势'],['p02_q09','新航路开辟后的物种交换'],['p02_q11','改革开放后的法制建设'],['p02_q12','工业化与社会保障制度化'],['p02_q13','甘薯传入与粮食来源'],['p02_q14','城市空间的多种功能'],['p02_q15','中外合作译书与知识交流'],
  ['p03_q01','秦代郡县官员的产生'],['p03_q02','宋代商业时空界限松动'],['p03_q03','一战期间民族工业的增长'],['p03_q04','家庭联产承包责任制的激励'],['p03_q05','清朝军机处承旨办事'],['p03_q06','中世纪城市的特许自治'],['p03_q07','国际工人运动的组织化'],['p03_q08','战后福利政策的作用边界'],['p03_q09','英国君主立宪制的形成'],['p03_q10','抗日根据地的三三制'],['p03_q11','宋代与周边政权的交往'],['p03_q13','冷链与食品流通范围'],['p03_q14','工业城市供排水建设'],['p03_q15','阿拉伯文化与知识传播'],
  ['p04_q01','汉代刺史的监察职责'],['p04_q02','明代阁臣票拟与皇帝裁决'],['p04_q03','五四前后的刊物与新思想'],['p04_q04','中国对外开放与多边贸易规则'],['p04_q05','近代早期了解世界的努力'],['p04_q06','日本大化改新'],['p04_q07','殖民交通网络的不平等指向'],['p04_q08','苏联改革的体制局限'],['p04_q09','第二次工业革命的动力'],['p04_q10','王安石变法与官府贷款'],['p04_q11','近代主权原则发展'],['p04_q13','传统农具革新与耕作效率'],['p04_q16','拿破仑战争与制度传播'],
  ['p05_q01','北魏孝文帝改革与民族交融'],['p05_q02','改土归流与西南边疆治理'],['p05_q03','农村包围城市革命道路'],['p05_q06','中美洲文明的形成'],['p06_q01','隋朝运河加强南北交通'],['p07_q02','不平等条约破坏关税自主']
];

const geographyTopics = [
  ['p01_q01','白天海风的形成'],['p01_q03','夜间陆风的形成'],['p01_q04','透水地面削减雨洪峰值'],['p01_q05','辨认海陆间水循环的陆地降水'],['p01_q06','湖滨湿地的蓄洪作用'],['p01_q07','通勤客流与服务网点选址'],['p01_q09','线上服务的物流选址'],['p01_q10','设施农业改善热量'],['p01_q11','冷链扩大鲜果销售范围'],['p01_q12','覆盖保温减轻霜冻'],['p01_q14','储能调节风电供需时段'],
  ['p02_q01','识别冷锋过境'],['p02_q02','冷锋的抬升降水'],['p02_q03','锋后冷空气下的农业防护'],['p02_q05','流域控氮磷与藻华治理'],['p02_q06','水动力与表面藻斑变化'],['p02_q07','就业拉力与人口迁移'],['p02_q08','迁移改变常住人口年龄结构'],['p02_q10','区位比较看总运费'],['p02_q11','产业集聚降低协作成本'],['p02_q14','轮牧给植被留恢复时间'],['p02_q15','植被覆盖减轻风蚀'],
  ['p03_q01','石灰岩溶蚀与地下泉'],['p03_q02','示踪法识别地下水联系'],['p03_q03','改排水影响泉水过程'],['p03_q04','公共服务选址与交通可达性'],['p03_q05','用时耗和需求评估服务覆盖'],['p03_q06','分级诊疗扩展中心服务'],['p03_q07','表土扰动降低耕层质量'],['p03_q08','有机物和孔隙改善土壤'],['p03_q10','近岸上升流与渔场'],['p03_q11','寒流降温与平流雾'],['p03_q12','上升流减弱与海洋生产力'],['p03_q14','区域碳核算的边界'],
  ['p04_q01','识别背斜和向斜'],['p04_q02','差异侵蚀与地形倒置'],['p04_q03','地质构造与工程避险'],['p04_q04','经度差换算地方时'],['p04_q05','东方地方时更早到正午'],['p04_q06','同纬度正午太阳高度'],['p04_q07','谷地物流的选址约束'],['p04_q08','易腐急件的运输方式'],['p04_q09','冷链减弱鲜货集中上市冲击'],['p04_q11','田间排水缓解水稻涝害'],['p04_q13','区域功能划分的指标'],
  ['p05_q01','河口泥沙堆积成洲'],['p05_q03','上游拦沙影响河口地貌'],['p05_q04','坡向影响冬季受光'],['p05_q05','山地植被垂直带'],['p05_q10','跨流域调水的供需基础'],['p06_q01','松散物与暴雨触发泥石流'],['p06_q04','逆温抑制近地污染扩散'],['p06_q07','河口淡水与盐度分层'],['p06_q10','水资源约束区域规模'],['p06_q14','环境准入防止污染转移'],
  ['p07_q03','太阳活动扰动短波通信'],['p07_q07','海陆热力差形成季风'],['p07_q09','地形抬升增加迎风坡降水'],['p08_q01','季节性积雪补给河流'],['p08_q04','潮汐塑造潮滩节律']
];

const geographyContext = {
  p01_q01: ['海风需要局地环流占主导。白天陆地比海面暖，空气在陆侧上升，近地面由海侧向陆侧补气。','海面 24℃、陆面 31℃且陆侧低层有上升，白天局地风由海吹向陆。'],
  p01_q05: ['水汽由海洋运至陆地，降水后经地表或地下径流回到海洋，构成海陆间水循环。','海洋水汽在湖滨落成雨时是陆地降水，降雨补给河流再入海才是径流。'],
  p01_q07: ['依赖即时购买的服务网点要靠近客户赶路的地方。对早餐店而言，早高峰的步行客流比远处的低租金更直接。','地铁换乘出口有稳定通勤人流，可优先检验出口旁的早餐点。'],
  p02_q10: ['选址比较原料运入和成品运出的总成本。成品体积大、运费高或容易破损时，靠近客户可能更省。','玻璃瓶成品的总远运成本较高，工厂靠近饮料灌装厂可减少该项成本。'],
  p03_q04: ['公共设施应考虑出行花多久和谁最需要服务。到大医院耗时较长且老年需求多的街区，可以优先补充社区门诊。','在公交到院耗时高、老年常住人口占比高的街区增设日常诊疗点。'],
  p04_q01: ['识别背斜和向斜，优先看岩层拱起或下弯的形态，也可比较两翼和中心岩层的新老。不能只看地面是山还是谷。','甲处岩层上拱，乙处下弯，分别是背斜和向斜。'],
  p04_q04: ['地球每小时转过约 15°，地方时每差 1° 相差 4 分钟。计算时同一时刻东边的地方时更晚。','当 120°E 地方时为 12:00，110°E 为 11:20，125°E 为 12:20。'],
  p04_q05: ['地球从西向东自转，东边先迎到太阳经过当地正南或正北方向的时刻。比较两地地方正午时要用同一套钟表。','以北京时间记录，125°E 比 110°E 早 60 分钟达到自己的地方正午。'],
  p04_q07: ['谷地物流选址先排除洪道和易滑坡地带，再比较不同路线的运输可靠性和换装用时。','阶地方案避开低地洪道且能衔接货运支线，优先于占用洪水通道的方案。'],
  p05_q04: ['坡向越朝向太阳，单位坡面通常越容易获得太阳辐射。判断时同时看当地半球、季节和时刻。','北回归线以北某地冬季中午，南向坡相对更有利于受光。']
};

function publishedQuestions(subject) {
  const path = new URL(`../art-history-geo-qbank/release/${subject}.json`, import.meta.url);
  const paperSet = JSON.parse(readFileSync(path, 'utf8'));
  return new Map(paperSet.papers.flatMap(paper => paper.questions)
    .map(question => [question.d1.q_id.slice(-7), question]));
}

function optionText(options, key) {
  const option = options.find(value => value.startsWith(`${key}.`));
  if (!option) throw new Error(`Missing option ${key}`);
  return option.replace(/^[A-D]\.\s*/, '').replace(/[。；;]$/, '');
}

function isolateSvg(raw, prefix) {
  if (!raw) return '';
  return raw
    .replace(/\bid="([\w.-]+)"/g, (_, id) => `id="${prefix}_${id}"`)
    .replace(/url\(#([\w.-]+)\)/g, (_, id) => `url(#${prefix}_${id})`);
}

function cards(subject, subjectKey, topics) {
  const bank = publishedQuestions(subject);
  return topics.map(([code, title]) => {
    const question = bank.get(code);
    if (!question || question.d1.question_type !== '选择') {
      throw new Error(`Missing source for ${subject}/${code}`);
    }
    const { d1, textbook, chain, optionDiagnostics } = question;
    const options = JSON.parse(d1.options_json);
    const originalAnswer = optionText(options, d1.answer_text);
    const [plainDefinition, correct] = (subjectKey === 'geo' && geographyContext[code])
      || [`${chain[0]}。${chain[1]}，进而${chain[2]}。`, originalAnswer];
    const comparison = optionDiagnostics.find(option => option.key !== d1.answer_text);
    const trap = `${optionText(options, comparison.key)}。${comparison.reason.replace(/[。]+$/, '')}。`;
    const kbId = `art_kb_${subjectKey}_${code}`;
    const category = subjectKey === 'hist'
      ? '时空因果与史料判读'
      : (question.natural ? '自然地理过程' : '人文与区域分析');
    const method = subjectKey === 'hist'
      ? '从材料找时间、地点和主体，按背景→举措或变化→影响写，结论以证据为限'
      : (question.natural
        ? '先确定时空条件，再写要素变化→过程→结果'
        : '先说对象和空间范围，再连接区位条件、行为与结果');
    return {
      kb_id: kbId,
      subject_key: subjectKey,
      node_id: d1.manual_node_id,
      category,
      title,
      plain_definition: plainDefinition,
      textbook_ref: `${textbook.book}（${textbook.edition}）${textbook.unit} ${textbook.lesson} P${textbook.page}（${textbook.pageBasis}）`,
      formula_or_template: `信号｜${chain[0]}。模板｜${method}。示范｜${chain[1]}→${chain[2]}，据此判断“${correct}”。`,
      trap_comparison: [{ correct, trap }],
      svg_diagram: isolateSvg(question.analysisDiagramSvg, kbId),
      source_url: textbook.sourceUrl
    };
  });
}

export const historyCards = cards('history', 'hist', historyTopics);
export const geographyCards = cards('geography', 'geo', geographyTopics);

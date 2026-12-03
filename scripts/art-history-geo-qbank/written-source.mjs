import { readFileSync } from 'node:fs';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { historyTextbooks } from './history-textbook.mjs';
import { geographyTextbooks } from './geography-textbook.mjs';
import { writtenGeographyFigure } from './written-geo-figures.mjs';

// Original case materials. Each criterion is a literal clue, a curriculum term, an answer and optional marks.
const historyChain = [
  ['秦统一后统治范围扩大','以郡县和中央任命组织地方，再统一文字与计量','行政命令跨地区传达，征纳和交易获得共同标准'],
  ['汴京人口和货运集聚','店铺向街巷延伸，营业时段增加，瓦子形成','城市商品与服务供应扩展'],
  ['清末面对内忧外患','创办近代军工、民用企业及新式学馆','传播技术与培养人才，但既有制度和管理局限未解决'],
  ['欧洲寻求跨洋航路与贸易机会','多条航线连通大洋，白银、作物和劳动力跨洋流动','全球联系增强，同时殖民掠夺和强迫劳动扩张'],
  ['西周需要在广域建立统治据点','封授地方并以嫡长子继承和宗族等级维持权责','巩固王朝早期控制，同时世袭封国拥有较强自主性'],
  ['隋唐至宋选官逐渐扩大考试作用','分科考试后发展糊名、誊录与任后考课','拓宽选才并限制偏私，家庭文化资源仍影响实际机会'],
  ['清末政治压迫和民主革命运动积累矛盾','武昌起义引发多省响应，南京政权颁布临时约法','君主专制结束，但旧政军力量和土地问题延续'],
  ['工业生产扩大对连续动力和劳动力需求','机械动力支撑工厂集中，并吸引人口迁入','生产扩大、城市化加速，住房卫生与环境问题也增加'],
  ['汉唐需要联络各地及域外政治经济力量','使节、海陆商人与宗教人士形成往来通道','商品技术文化在不同地区双向流动'],
  ['日军侵略范围扩大，持久抗战要求分工配合','正面防御牵制主力，敌后游击和根据地持续动员','速胜目标破产并形成长期抗战形势，中国成为东方反法西斯主战场'],
  ['原有经营和体制约束需要改革，国际交流仍有限','在集体所有基础上分户承包、开放试点并明确市场经济改革目标','经营激励改善，开放从沿海试点向更广区域推进'],
  ['一战打破原有国际秩序','巴黎、华盛顿会议调整利益与军备，成立国际联盟','暂时协调列强，国联约束与弱小国家权益保障不足'],
  ['北宋财政和边防压力增大','从青苗、市易等财政经济举措及保甲等动员方式改革','试图富国强兵，但执行偏差和政治阻力削弱效果'],
  ['国家需掌握赋役对象，同时乡里需要维持秩序','实施户籍登记和互保等基层管理，乡约及民间救济补充','赋役和治理得以落实，救济能力依赖官民资源'],
  ['冷战背景下有大量发展中国家从殖民体系中独立','倡议和平共处五项原则，在万隆实践求同存异','扩大亚非互信与合作，拓展独立自主外交空间'],
  ['工业发展扩大原料和商品的长距离运输需求','蒸汽船、铁路相互衔接并取代部分旧通道','市场和人口流动扩大，交通节点与聚落兴衰重组'],
  ['汉初郡国并行，部分诸侯形成挑战','推恩分割王国并以刺史监察地方官和豪强','削弱地方独立性，强化中央获知和干预地方事务能力'],
  ['明清市场需求扩大且地区生产分工强化','部分工场雇工生产，商帮与银货跨区往来','商品经济活跃，但家庭生产与小农经济继续居主导'],
  ['巴黎和会损害中国山东权益','学生先行并扩展至工人和商人联合参与','中国代表拒签和约，新民主主义革命开端、思想传播活跃'],
  ['列强争夺原料、市场与领土，国际竞争加剧','柏林会议协调占领规则，殖民者建设矿区—港口运输网络','出口单一化、边界冲突风险增加，当地居民展开抵抗'],
  ['宋代港口和手工业发展，跨海流通需求增强','利用季风并通过市舶管理展开海贸','商品双向流动，移民、宗教和生活习俗在港口交融'],
  ['中唐人口流动和土地兼并冲击丁籍有效性','租庸调转向按居住地、田亩和资产征收的两税法','改变税基与征收节律，提升国家确定赋税对象的能力'],
  ['城市武装起义受挫，既有革命路径难以立足','建立农村根据地并结合武装斗争、土地革命与政权建设','扩大农民支持并逐步形成农村包围城市道路'],
  ['战后战时同盟破裂，美苏竞争加剧','提出政策与经济援助计划，并各自组织军事集团','形成两极对峙、维持长期冷战，同时出现局部冲突'],
  ['明初由中央宰相总领政务，皇权与相权存在关系调整','废相后六部直接对皇帝负责，内阁以票拟协助处理文书','皇帝保有最终决定权，行政专业咨询机构不等同宰相'],
  ['西欧城市贸易和居民共同体成长','城市谋求自治特许，王权争取城市财税支持','地方秩序与王权变动，但教会及领主影响仍然存在'],
  ['工业就业吸引人口集中，城市卫生供给不足','建设供排水、实行检查并完善有轨交通','改善污染和通勤，城市公共设施与治理能力随之发展'],
  ['新中国需要奠定工业基础并推进向社会主义过渡','开展一五计划，同时分领域组织合作化和公私合营','重工业基础逐步形成，社会主义基本制度建立'],
  ['边疆治理与多政权并立需要处理民族交往','羁縻府州、和亲与边境榷场等方式因地制宜','行政、外交与商业手段促进多民族关系和经济互补'],
  ['晚清以来西医进入中国，近代防疫需求增长','建设医院和医学校，推广隔离、消毒与报告制度','医疗与公共防疫逐步发展，但城乡普及有差异并与中医并存'],
  ['抄写效率限制书籍供应','雕版刷印、活字配排和市场出版扩大复制','书籍传播教育知识与配合收藏，有利于文本延续'],
  ['冷战后国际经贸与产业联系深化','多边制度和跨国企业细化生产链、延伸跨境采购','促进就业与技术交流，但外部波动快速传导']
];

const geographyChain = [
  ['晴朗背景风弱时陆面比海面升温快','陆侧上升并形成相对低压，海侧近地面空气流向陆侧','白天形成海风，夜间海陆温差逆转后近地面风向可反转'],
  ['高海拔山区夏季冷凉，坡地机械化受限','错峰种植结合预冷、冷藏运输和合作社集中组织','延长保鲜、扩大市场半径，坡耕需同步防止侵蚀'],
  ['上游跨行政区支流接受企业和农业排放','污染沿河向下游转移；枯水期稀释能力下降','下游取水风险增加，需实行上下游联合监测和治理'],
  ['冬季西北冷气团主动向原暖湿地区推进','冷气楔入暖气团底部，暖湿空气被抬升凝结','过境降雨、降温并转偏北风，离境后气压回升和雨停'],
  ['近郊轨道交通降低至主城通勤时间','站点客流与可步行服务范围增加，商业住宅向站点聚集','服务区布局重组，仍受耕地保护和洪涝风险约束'],
  ['退塘前人工阻隔降低潮沟连通','疏通潮沟，恢复淹水—出露节律和多类湿地空间','鸟类栖息觅食条件改善，旅游需避开繁殖区和繁殖期'],
  ['山区河流从陡窄谷口流入平缓平原','坡降和流速减小，泥沙沉积并在扇面分选','形成扇顶粗扇缘细的冲积扇，谷口仍有洪水风险'],
  ['电子制造和研发对配件、检验与技术需求并存','产业园集聚供应商、物流与科研检测设施','降低配套成本并促进创新，通勤和单点供应风险仍需治理'],
  ['喀斯特坡地土层薄、开垦和强雨增强侵蚀','植被减少导致保土能力下降，裂隙渗漏使地表供水有限','石漠化加重，分区恢复植被和适地生产可缓解退化'],
  ['沿岸风配合地转偏向使表层水离岸','富含营养盐的深层冷水上泛补给','低温近岸形成丰富饵料，异常暖化扰动渔获'],
  ['生鲜订单时效高，顾客在密集居住区集聚','就近布置前置仓，并以订单热区安排备货配送','缩短履约但须治理邻里噪声和管理冷链能耗'],
  ['受水区水资源不足且过量抽取地下水','以长距离调水增加水源，并联动水源治理和下泄调度','降低受水区超采，但须兼顾水源水质及下游生态流量'],
  ['水平挤压使地层形成背斜与向斜','顶部破裂与不同岩性抗蚀能力引发差异侵蚀','背斜可以变成谷、向斜可以成岭，工程须查明地层而非只看地形'],
  ['沿海原有岗位吸引县域青年迁出','县域物流加工岗位增加且家庭照料需求增强','一些青年返乡长期定居，改变劳动力结构和服务需求'],
  ['连旱削弱自然补给，灌溉需求高而供水漏损','农业和城市取水竞争传导至地下水与河道生态','必须减漏、节灌并守住生态下泄底线'],
  ['地表硬化减少下渗并缩短雨水汇流','改用透水铺装和下凹绿地滞蓄，溢流设施兜底','后期洪峰到达推迟，设施需养护和对照相似雨次'],
  ['中心城区厂房租金高且邻近密集住宅','搬向高速枢纽改善货运和用地，同时延长工人和部分供应商距离','交通和环境成本重新分配，需通勤接驳和在地配套'],
  ['矿业工作减少且老矿区环境受损','修复可再利用矿地，沿装备技能培育新产业','承接就业并降低对单一资源行业依赖'],
  ['河口展宽和流速下降使所带泥沙堆积','上游拦沙后入海泥沙补给减少，海洋侵蚀可能占优','岸线退缩，潮淹与盐水侵入威胁低地'],
  ['轨道换乘节点和旧货场空间服务需求不同','可达性、竞租和既有设施共同影响功能布局','商业、居住和仓储分化，需处理邻里噪声和生态边界'],
  ['园区生产排放与极端降雨风险并存','回收余热等技术减排，同时改善临河仓储防洪','一方面减缓气候变化，一方面降低极端降雨带来的暴露'],
  ['闭合等压线中心气压较低','北半球近地风逆时针辐合，空气上升冷却','有云雨，系统移走后气压回升和雨势减弱'],
  ['高铁缩短与核心城市的出行时间','站点客流带动县城服务，接驳条件造成区域差异','部分需求流入县城，另一些被中心城市吸引形成虹吸'],
  ['石油进口来源和输入通道集中，交通耗油较高','供应波动或通道受阻通过物流向消费环节传递','多元来源、战略储备与降低需求依赖可提高能源韧性']
];

function questions(subject, size, chainByItem, textbooks) {
  const prefix = subject === 'history' ? 'hist' : 'geo';
  const catalogue = new Map(FULL_MANUAL_CATALOG.senior[prefix].flatNodes.map(node => [node.nodeId,node]));
  const rows = ['a','b'].flatMap(part => readFileSync(new URL(`./written-${subject}-${part}.txt`,import.meta.url),'utf8')
    .split(/\r?\n/).filter(Boolean));
  if (rows.length !== size * 8 || chainByItem.length !== rows.length) throw new Error(`${subject} written paper count differs`);
  const items = rows.map((line,index) => {
    const [key,textbookKey,context,material,prompts,rubric,recall,svgKey] = line.split('|');
    const nodeId = `senior_${prefix}_${key}`;
    const node = catalogue.get(nodeId);
    const textbook = textbooks[textbookKey];
    if (!node || !textbook || (prefix === 'hist' && (textbook.catalogueChapterId !== node.chapterId || !node.title.includes(textbook.lesson)))) {
      throw new Error(`${subject}#${index+1}: invalid ${nodeId}/${textbookKey}`);
    }
    const chain = chainByItem[index];
    const stem = `${context}\n${material}${subject === 'history' ? '\n（材料依据相关史实编写）' : ''}`;
    const marks = rubric.split('~');
    const promptsByPart = prompts.split('~');
    if (marks.length !== promptsByPart.length) throw new Error(`${subject}#${index+1}: missing scoring group`);
    const parts = marks.map((group,part) => {
      const criteria = group.split(';').map(value => {
        const [evidence,term,answer,points='2'] = value.split('>');
        if (!evidence || !stem.includes(evidence) || !term || !answer || ![1,2,3,4].includes(Number(points))) {
          throw new Error(`${subject}#${index+1}: invalid criterion ${value}`);
        }
        return {evidence,term,answer,points:Number(points)};
      });
      return {prompt:promptsByPart[part],points:criteria.reduce((total,criterion)=>total+criterion.points,0),criteria};
    });
    const points = parts.reduce((total,part)=>total+part.points,0);
    const recalls = recall.split(';').map(value => {
      const [prompt,answer] = value.split('>');
      if (!prompt?.includes('____') || !answer) throw new Error(`${subject}#${index+1}: invalid blank`);
      return {prompt,answer};
    });
    return {nodeId,textbookKey,context,stem,points,parts,chain,recalls,takeaway:chain.join(' → '),
      ...(svgKey ? {svgKey,natural:true,diagramSvg:writtenGeographyFigure(svgKey)} : {})};
  });
  return Array.from({length:8},(_,index)=>{
    const paper = items.slice(index*size,(index+1)*size);
    const points = paper.reduce((total,item)=>total+item.points,0);
    if (points !== (subject === 'history' ? 52 : 55)) throw new Error(`${subject} paper ${index+1}: unexpected written marks ${points}`);
    return paper;
  });
}

export const historyWritten = questions('history',4,historyChain,historyTextbooks);
export const geographyWritten = questions('geography',3,geographyChain,geographyTextbooks);

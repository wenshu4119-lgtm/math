import math from '../kb-stem/math.json' with { type: 'json' };
import physics from '../kb-stem/physics.json' with { type: 'json' };

function withReference(card, reference) {
  if (!reference) return card;
  return {
    ...card,
    textbook_ref: `${reference.textbook_ref} · 原理参照`,
    source_url: reference.source_url,
  };
}

const mathSections = new Map([
  [11, '相位平移与五点作图'],
  [13, '指数比较先分底数'],
  [17, '对数拆合与真数条件'],
  [18, '分段函数与临界点'],
  ...[19, 20, 21, 22, 25, 26, 27].map(chapter => [chapter, '导函数符号表与单调区间']),
  [31, '相位平移与五点作图'],
  [33, '余弦定理与三角形面积'],
  [34, '余弦定理与三角形面积'],
  [37, '向量三点关系与平移'],
  [38, '数量积与向量投影'],
  [40, '数列的通项与前 n 项和'],
  [50, '柱锥台体积与垂直高'],
  [51, '线面平行与面面平行的判定链'],
  [52, '线面平行与面面平行的判定链'],
  [55, '线面角与方向向量'],
  [61, '圆方程配方与退化'],
  [62, '圆方程配方与退化'],
  [63, '直线截圆弦与相切'],
  ...[68, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 81].map(chapter => [chapter, '椭圆焦半径与横坐标']),
  [80, '抛物线焦点弦的长度'],
  [82, '抛物线焦点弦的长度'],
  [91, '二项分布与独立重复试验'],
  [93, '离散随机变量的期望和方差'],
]);

const physicsSectionTitles = {
  '运动图像的时间点和时间段': '位移、路程与坐标正负',
  '纸带加速度的逐差计算': '打点纸带求瞬时速度与加速度',
  '任意时刻速度反推中点位置': '速度时间图与刹车分段',
  '弹簧斜率读劲度系数': '弹簧图线求劲度系数',
  '探究加速度实验的控制量': '小车加速度实验的控制变量',
  'F–a 截距诊断摩擦': '小车加速度实验的控制变量',
  '平抛连续格点验等时': '频闪平抛图用逐差求初速度',
  '向心力来自径向合力': '向心加速度与半径分量',
  '轨道半径与周期的联动': '同一中心天体的圆轨道比较',
  '机械能实验只取两点差': '落体纸带验证机械能守恒',
  '弹簧与物体的系统边界': '全程动能定理和分段求功',
  '对称电荷在中垂面上的场强': '多个电荷的电场叠加',
  '电容器断开电源后的变化': '平行板电容器的接通与断开',
  '伏安测阻实验的仪表取舍': '金属丝电阻率与电表误差',
  '电阻率的直径误差放大': '金属丝电阻率与电表误差',
  '电源 U–I 图的截距与斜率': '测电动势和内阻的伏安图',
  '磁通量有向量分量': '磁通量看穿过线圈的投影',
  '碰撞验证按有符号速度记账': '光电门验证一维碰撞动量',
  '波形图读质点运动方向': '行波图像分清空间与时间',
  '单摆测重力用 T² 对 L 拟合': '单摆多周期计时测 g',
  '全反射临界角先认入射侧': '全反射的两个必要条件',
  '磁场圆轨迹只改变方向': '有界磁场中的圆心、半径和时间',
  '交流电热效应看有效值': '有效值按电热等效计算',
  '理想变压器的电流从负载倒推': '变压器匝数比实验',
  '油膜估算区分溶液与溶质体积': '单分子油膜的厚度估算',
  '热力学第一定律的功号': '气体热量、做功与内能符号',
  '光电遏止电压图的斜率': '光电效应的截止频率与遏止电压',
  '半衰期比较的是大量原子核': '半衰期描述大量原子核',
};

const directPhysicsSections = {
  '光敏电阻的分压信号方向': {
    textbook_ref: '人教版高中物理选择性必修第二册 P95–P96《常见传感器的工作原理及应用》',
    source_url: 'https://jymxkt.com/rht_soft_updata/jiaocai/%E6%99%AE%E9%80%9A%E9%AB%98%E4%B8%AD%E6%95%99%E7%A7%91%E4%B9%A6%C2%B7%E7%89%A9%E7%90%86%E9%80%89%E6%8B%A9%E6%80%A7%E5%BF%85%E4%BF%AE%20%E7%AC%AC%E4%BA%8C%E5%86%8C.pdf#page=102',
  },
  '气体状态方程三量同单位': {
    textbook_ref: '人教版高中物理选择性必修第三册 P29《理想气体的状态方程》',
    source_url: 'https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/2109c25c-2e52-4da3-8ab3-18cbe632ec11.pkg/pdf.pdf#page=34',
  },
};

function indexedByTitle(records) {
  return new Map(records.map(row => [row.title, row]));
}

export function locateSeniorMathPages(cards) {
  const anchors = indexedByTitle(math);
  return cards.map(card => {
    const chapter = Number(/^senior_math_c(\d+)/.exec(card.node_id)?.[1]);
    return withReference(card, anchors.get(mathSections.get(chapter)));
  });
}

export function locateSeniorPhysicsPages(cards) {
  const anchors = indexedByTitle(physics);
  return cards.map(card => withReference(card, directPhysicsSections[card.title] || anchors.get(physicsSectionTitles[card.title])));
}

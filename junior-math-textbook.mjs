// 人教版第十一套《义务教育教科书·数学》（依据 2011 年版课标）。
// 页码来自相应册印刷目录和章首页。电子书页序另计，无教材题干或例题正文。

const publisherBase = 'https://www.pep.com.cn/products/jc/czjks/201602/';
const facsimileBase = 'https://litongjava.github.io/china_high_school_math_people_teach_a_version_pdf/'
  + encodeURIComponent('初中人教教程-2012') + '/';
const edition = '人教版第十一套（2011年版课标）';

const volumes = [
  {
    volumeKey: '7a', label: '七年级上册', shortLabel: '七上', publisherFile: 't20160228_1258405.shtml',
    tocPdfPages: [6, 7], printPageOffset: 7, lastChapterPage: 150,
    chapters: [
      [1, '有理数', 1, [['正数和负数', 2], ['有理数', 6], ['有理数的加减法', 16], ['有理数的乘除法', 28], ['有理数的乘方', 41]],
        ['数系与指数运算', ['senior_math_c3_i2', 'senior_math_c9_i1'], '数轴、大小比较和整数指数运算为指数方程与不等式提供基础。']],
      [2, '整式的加减', 53, [['整式', 54], ['整式的加减', 62]],
        ['代数式变形', ['senior_math_c3_i2', 'senior_math_c6_i6'], '识别同类项并合并整式，有助于整理函数解析式和比较代数式。']],
      [3, '一元一次方程', 77, [['从算式到方程', 78], ['解一元一次方程（一）——合并同类项与移项', 86], ['解一元一次方程（二）——去括号与去分母', 93], ['实际问题与一元一次方程', 100]],
        ['方程与零点', ['senior_math_c12_i1', 'senior_math_c13_i5'], '用等式性质解方程，再把求解迁移到一次函数零点和实际问题中的数量关系。']],
      [4, '几何图形初步', 113, [['几何图形', 114], ['直线、射线、线段', 125], ['角', 132], ['课题学习：设计制作长方体形状的包装纸盒', 142]],
        ['空间几何基础', ['senior_math_c46_i1', 'senior_math_c46_i5'], '由线段与角识别空间几何体结构，通过展开图区分不同的面。']]
    ]
  },
  {
    volumeKey: '7b', label: '七年级下册', shortLabel: '七下', publisherFile: 't20160228_1258440.shtml',
    tocPdfPages: [4, 5, 6], printPageOffset: 6, lastChapterPage: 161,
    chapters: [
      [5, '相交线与平行线', 1, [['相交线', 2], ['平行线及其判定', 11], ['平行线的性质', 18], ['平移', 28]],
        ['直线位置与平移', ['senior_math_c58_i1', 'senior_math_c11_i5'], '平行、垂直和图形平移可以迁移到坐标判定与函数图像变换。']],
      [6, '实数', 39, [['平方根', 40], ['立方根', 49], ['实数', 53]],
        ['实数与幂', ['senior_math_c6_i3', 'senior_math_c8_i1'], '理解开方及实数范围，为根式函数定义域与幂函数图像做好准备。']],
      [7, '平面直角坐标系', 63, [['平面直角坐标系', 64], ['坐标方法的简单应用', 73]],
        ['坐标与解析几何', ['senior_math_c57_i1', 'senior_math_c35_i5'], '用坐标表达点的位置与平移，再用坐标差描述斜率和向量。']],
      [8, '二元一次方程组', 87, [['二元一次方程组', 88], ['消元——解二元一次方程组', 91], ['实际问题与二元一次方程组', 99], ['三元一次方程组的解法', 103, { optional: true }]],
        ['消元与直线交点', ['senior_math_c58_i2', 'senior_math_c27_i1'], '联立求解由两条直线交点迁移到多变量模型中的代入与消元。']],
      [9, '不等式与不等式组', 113, [['不等式', 114], ['一元一次不等式', 122], ['一元一次不等式组', 127]],
        ['不等式与区间', ['senior_math_c3_i1', 'senior_math_c5_i1'], '判断同乘负数时的不等号方向，用区间表达解集并推广到二次不等式。']],
      [10, '数据的收集、整理与描述', 134, [['统计调查', 135], ['直方图', 145], ['课题学习：从数据谈节水', 153]],
        ['抽样与统计图', ['senior_math_c83_i1', 'senior_math_c83_i3'], '分辨样本与总体，理解频数和组距，再使用频率分布直方图。']]
    ]
  },
  {
    volumeKey: '8a', label: '八年级上册', shortLabel: '八上', publisherFile: 't20160228_1258417.shtml',
    tocPdfPages: [5, 6, 7], printPageOffset: 7, lastChapterPage: 159,
    chapters: [
      [11, '三角形', 1, [['与三角形有关的线段', 2], ['与三角形有关的角', 11], ['多边形及其内角和', 19]],
        ['边角关系与解三角形', ['senior_math_c32_i3', 'senior_math_c32_i8'], '三角形的边角约束为判断形状、求面积和周长提供基础。']],
      [12, '全等三角形', 30, [['全等三角形', 31], ['三角形全等的判定', 35], ['角的平分线的性质', 48]],
        ['对应关系与几何推理', ['senior_math_c32_i3', 'senior_math_c53_i4'], '使用对应点和等长关系组织几何证明，再寻找距离计算需要的直角三角形。']],
      [13, '轴对称', 57, [['轴对称', 58], ['画轴对称图形', 67], ['等腰三角形', 75], ['课题学习：最短路径问题', 85]],
        ['对称与距离最值', ['senior_math_c58_i5', 'senior_math_c46_i9'], '作对称点和展开折线，是处理点线对称及空间最短路径的常用准备。']],
      [14, '整式的乘法与因式分解', 94, [['整式的乘法', 95], ['乘法公式', 107], ['因式分解', 114]],
        ['代数变形与二次不等式', ['senior_math_c5_i1', 'senior_math_c12_i1'], '把多项式因式分解，便于求零点并对各因式判断符号。']],
      [15, '分式', 126, [['分式', 127], ['分式的运算', 135], ['分式方程', 149]],
        ['定义域与分式约束', ['senior_math_c6_i3', 'senior_math_c5_i4'], '明确分母非零，在约分、通分和去分母后保留原式的取值条件。']]
    ]
  },
  {
    volumeKey: '8b', label: '八年级下册', shortLabel: '八下', publisherFile: 't20160228_1258443.shtml',
    tocPdfPages: [4, 5, 6], printPageOffset: 6, lastChapterPage: 137,
    chapters: [
      [16, '二次根式', 1, [['二次根式', 2], ['二次根式的乘除', 6], ['二次根式的加减', 12]],
        ['根式的定义域与化简', ['senior_math_c6_i3', 'senior_math_c8_i1'], '先检查被开方数，再化简根式，可迁移到根式函数定义域与分数指数幂。']],
      [17, '勾股定理', 21, [['勾股定理', 22], ['勾股定理的逆定理', 31]],
        ['直角三角形与距离', ['senior_math_c32_i2', 'senior_math_c53_i4'], '勾股关系可看作余弦定理在直角时的特例，也是距离公式的基础。']],
      [18, '平行四边形', 40, [['平行四边形', 41], ['特殊的平行四边形', 52]],
        ['平行四边形与向量', ['senior_math_c35_i2', 'senior_math_c48_i3'], '用对边平行和对角线性质作辅助线，为向量加法及线面平行构造打基础。']],
      [19, '一次函数', 70, [['函数', 71], ['一次函数', 86], ['课题学习：选择方案', 102]],
        ['函数、斜率与模型', ['senior_math_c57_i4', 'senior_math_c13_i5'], '用斜率与截距描述变化，比较直线模型的交点、适用区间和方案。']],
      [20, '数据的分析', 110, [['数据的集中趋势', 111], ['数据的波动程度', 124], ['课题学习：体质健康测试中的数据分析', 131]],
        ['集中趋势与离散程度', ['senior_math_c83_i5', 'senior_math_c83_i7'], '区分中心位置与波动程度，用样本均值、方差等特征分析总体。']]
    ]
  },
  {
    volumeKey: '9a', label: '九年级上册', shortLabel: '九上', publisherFile: 't20160228_1258416.shtml',
    tocPdfPages: [5, 6, 7], printPageOffset: 7, lastChapterPage: 153,
    chapters: [
      [21, '一元二次方程', 1, [['一元二次方程', 2], ['解一元二次方程', 5], ['实际问题与一元二次方程', 19]],
        ['二次方程与根的分布', ['senior_math_c8_i3', 'senior_math_c5_i3'], '通过配方与判别式分析根的个数，迁移到二次不等式和含参实根。']],
      [22, '二次函数', 27, [['二次函数的图象和性质', 28], ['二次函数与一元二次方程', 43], ['实际问题与二次函数', 49]],
        ['函数图像、零点与最值', ['senior_math_c8_i4', 'senior_math_c13_i1'], '从顶点、对称轴和零点出发，进一步研究限制区间的最值及二次模型。']],
      [23, '旋转', 58, [['图形的旋转', 59], ['中心对称', 64], ['课题学习：图案设计', 72]],
        ['对称与旋转角', ['senior_math_c58_i4', 'senior_math_c28_i1'], '用中心对称认识点的坐标关系，并从旋转理解角的方向与终边。']],
      [24, '圆', 78, [['圆的有关性质', 79], ['点和圆、直线和圆的位置关系', 92], ['正多边形和圆', 105], ['弧长和扇形面积', 111]],
        ['圆的方程与位置关系', ['senior_math_c60_i1', 'senior_math_c28_i3'], '由半径、切线和弦的几何关系过渡到直线与圆的代数判定及弧度计算。']],
      [25, '概率初步', 126, [['随机事件与概率', 127], ['用列举法求概率', 136], ['用频率估计概率', 142]],
        ['古典概率与频率', ['senior_math_c89_i1', 'senior_math_c88_i3'], '按等可能性列举结果，并区分理论概率与重复试验中的频率。']]
    ]
  },
  {
    volumeKey: '9b', label: '九年级下册', shortLabel: '九下', publisherFile: 't20160228_1258442.shtml',
    tocPdfPages: [4, 5], printPageOffset: 6, lastChapterPage: 111,
    chapters: [
      [26, '反比例函数', 1, [['反比例函数', 2], ['实际问题与反比例函数', 12]],
        ['反比例模型', ['senior_math_c8_i1', 'senior_math_c13_i2'], '由乘积恒定和象限分支理解负整数指数幂，为含倒数项的函数模型作准备。']],
      [27, '相似', 23, [['图形的相似', 24], ['相似三角形', 29], ['位似', 47]],
        ['比例尺与向量数乘', ['senior_math_c35_i2', 'senior_math_c32_i5'], '用相似比处理比例关系和测距，并联系向量数乘表达同向或反向伸缩。']],
      [28, '锐角三角函数', 60, [['锐角三角函数', 61], ['解直角三角形及其应用', 72]],
        ['三角函数与解三角形', ['senior_math_c28_i4', 'senior_math_c32_i5'], '从直角三角形的边长比推广到三角函数的坐标定义和斜三角形测量。']],
      [29, '投影与视图', 86, [['投影', 87], ['三视图', 94], ['课题学习：制作立体模型', 105]],
        ['空间视图与直观图', ['senior_math_c46_i1', 'senior_math_c46_i4'], '由投影读取空间几何体的结构与尺寸，建立平面图和立体形状的对应。']]
    ]
  }
];

export const JUNIOR_MATH_TEXTBOOK = volumes.map(volume => {
  const source = facsimileBase + encodeURIComponent(`义务教育教科书·数学${volume.label}.pdf`);
  const publisherSource = publisherBase + volume.publisherFile;
  return {
    volumeKey: volume.volumeKey, label: volume.label, shortLabel: volume.shortLabel,
    edition, source, publisherSource, tocPdfPages: volume.tocPdfPages,
    chapters: volume.chapters.map(([number, title, startPage, rows, bridgeSpec], i) => {
      const nextChapter = volume.chapters[i + 1];
      const endPage = nextChapter ? nextChapter[2] - 1 : volume.lastChapterPage;
      const [label, nodeIds, description] = bridgeSpec;
      const bridge = { label, nodeIds, description };
      return {
        chapterId: `junior_math_pep_c${number}`, number, title, startPage, endPage, bridge,
        source: `${source}#page=${startPage + volume.printPageOffset}`,
        sections: rows.map(([sectionTitle, page, properties], j) => {
          const index = j + 1;
          const nodeId = `junior_math_pep_c${number}_s${index}`;
          return {
            id: nodeId, nodeId, section: `${number}.${index}`, title: sectionTitle, page, bridge,
            source: `${source}#page=${page + volume.printPageOffset}`,
            ...(properties || {})
          };
        })
      };
    })
  };
});

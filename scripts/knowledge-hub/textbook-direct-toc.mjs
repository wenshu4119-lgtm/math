const chemistryVolumes = [
  ['elective1', 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/3502fe81-b23e-4f68-aa3d-7921e7932ec9.t/zh-CN/1787023189994/transcode/image/4.jpg', [
    ['第一章 化学反应的热效应', ['第一节 反应热', '第二节 反应热的计算']],
    ['第二章 化学反应速率与化学平衡', ['第一节 化学反应速率', '第二节 化学平衡', '第三节 化学反应的方向', '第四节 化学反应的调控']],
    ['第三章 水溶液中的离子反应与平衡', ['第一节 电离平衡', '第二节 水的电离和溶液的pH', '第三节 盐类的水解', '第四节 沉淀溶解平衡']],
    ['第四章 化学反应与电能', ['第一节 原电池', '第二节 电解池', '第三节 金属的腐蚀与防护'], 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/3502fe81-b23e-4f68-aa3d-7921e7932ec9.t/zh-CN/1787023189994/transcode/image/5.jpg']
  ]],
  ['elective2', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b82cefe7-d631-4bde-baf9-352ca033cba4.t/zh-CN/1787023190566/transcode/image/4.jpg', [
    ['第一章 原子结构与性质', ['第一节 原子结构', '第二节 原子结构与元素的性质']],
    ['第二章 分子结构与性质', ['第一节 共价键', '第二节 分子的空间结构', '第三节 分子结构与物质的性质']],
    ['第三章 晶体结构与性质', ['第一节 物质的聚集状态与晶体的常识', '第二节 分子晶体与共价晶体', '第三节 金属晶体与离子晶体', '第四节 配合物与超分子']]
  ]],
  ['elective3', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/c561d8ee-7c06-4cb1-9a4d-e34036f02d53.t/zh-CN/1787023191014/transcode/image/4.jpg', [
    ['第一章 有机化合物的结构特点与研究方法', ['第一节 有机化合物的结构特点', '第二节 研究有机化合物的一般方法']],
    ['第二章 烃', ['第一节 烷烃', '第二节 烯烃 炔烃', '第三节 芳香烃']],
    ['第三章 烃的衍生物', ['第一节 卤代烃', '第二节 醇 酚', '第三节 醛 酮', '第四节 羧酸 羧酸衍生物', '第五节 有机合成']],
    ['第四章 生物大分子', ['第一节 糖类', '第二节 蛋白质', '第三节 核酸'], 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/c561d8ee-7c06-4cb1-9a4d-e34036f02d53.t/zh-CN/1787023191014/transcode/image/5.jpg'],
    ['第五章 合成高分子', ['第一节 合成高分子的基本方法', '第二节 高分子材料'], 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/c561d8ee-7c06-4cb1-9a4d-e34036f02d53.t/zh-CN/1787023191014/transcode/image/5.jpg']
  ]]
];

const juniorChemistryContents = {
  4: 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.t/zh-CN/1787023121026/transcode/image/4.jpg',
  5: 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.t/zh-CN/1787023121026/transcode/image/5.jpg',
  6: 'https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.t/zh-CN/1787023121026/transcode/image/6.jpg'
};
const juniorChemistryChapters = [
  [4, '第一单元 走进化学世界', ['课题1 物质的变化和性质', '课题2 化学实验与科学探究']],
  [4, '第二单元 空气和氧气', ['课题1 我们周围的空气', '课题2 氧气', '课题3 制取氧气']],
  [4, '第三单元 物质构成的奥秘', ['课题1 分子和原子', '课题2 原子结构', '课题3 元素']],
  [5, '第四单元 自然界的水', ['课题1 水资源及其利用', '课题2 水的组成', '课题3 物质组成的表示']],
  [5, '第五单元 化学反应的定量关系', ['课题1 质量守恒定律', '课题2 化学方程式']],
  [5, '第六单元 碳和碳的氧化物', ['课题1 碳单质的多样性', '课题2 碳的氧化物', '课题3 二氧化碳的实验室制取']],
  [6, '第七单元 能源的合理利用与开发', ['课题1 燃料的燃烧', '课题2 化石能源的合理利用']]
].map(([imagePage, title, sections], index) => [
  'junior_chem_rj24_9a', index + 1, title, juniorChemistryContents[imagePage],
  sections.map((section, sectionIndex) => [sectionIndex + 1, section])
]);

// Each linked e-textbook TOC lists every numbered chapter and section of its volume.
export const publisherCompleteChapters = [
  ...juniorChemistryChapters,
  ...chemistryVolumes.flatMap(([volume, sourceUrl, chapters]) => chapters.map(([title, sections, chapterSource = sourceUrl], index) => [
    'senior_chem_rj19_' + volume, index + 1, title, chapterSource,
    sections.map((section, sectionIndex) => [sectionIndex + 1, section])
  ]))
];

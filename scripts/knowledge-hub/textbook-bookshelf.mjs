import seniorToc from './textbook-senior-toc.json' with { type: 'json' };
import printToc from './textbook-print-toc.json' with { type: 'json' };
import { publisherHistoryToc } from './textbook-history-toc.mjs';
import { publisherJuniorChineseToc } from './textbook-junior-chinese-toc.mjs';
import { publisherCompleteChapters } from './textbook-direct-toc.mjs';


const juniorCatalog = 'https://www.moe.gov.cn/srcsite/A26/s8001/202408/W020240805496325238752.pdf';
const seniorCatalog = 'https://jyj.chengde.gov.cn/attach/0/b78ad81e871c4a4b9b4e0f589ccd3f0a.pdf';
const juniorPEP = '人教版（2022年版课标修订教材）';
const juniorUnified = '统编版（2022年版课标修订教材）';
const seniorPEP = '人教版（普通高中2017年版课标教材）';
const seniorUnified = '统编版普通高中教材';

const gradeVolumes = [
  ['7a', '七年级上册'], ['7b', '七年级下册'],
  ['8a', '八年级上册'], ['8b', '八年级下册'],
  ['9a', '九年级上册'], ['9b', '九年级下册']
];
const required = [['required1', '必修第一册'], ['required2', '必修第二册'], ['required3', '必修第三册']];
const electives = [
  ['elective1', '选择性必修第一册'], ['elective2', '选择性必修第二册'],
  ['elective3', '选择性必修第三册'], ['elective4', '选择性必修第四册']
];
const numbered = (prefix, titles) => titles.map((title, index) => [prefix + (index + 1), title]);

const shelves = [
  ['junior', 'cn', 'tong24', juniorUnified, juniorCatalog + '#page=1', gradeVolumes],
  ['junior', 'math', 'rj24', juniorPEP, juniorCatalog + '#page=3', gradeVolumes],
  ['junior', 'en', 'rj24', juniorPEP, juniorCatalog + '#page=6', gradeVolumes],
  ['junior', 'phys', 'rj24', juniorPEP, juniorCatalog + '#page=11', [
    ...gradeVolumes.slice(2, 4), ['9full', '九年级全一册']
  ]],
  ['junior', 'chem', 'rj24', juniorPEP, juniorCatalog + '#page=12', gradeVolumes.slice(4)],
  ['senior', 'cn', 'tong', seniorUnified, 'https://www.pep.com.cn/xw/zt/hd/zjywjytbskjc/skgl/201908/t20190828_1944667.html', [
    ['required_a', '必修上册'], ['required_b', '必修下册'],
    ['elective_a', '选择性必修上册'], ['elective_b', '选择性必修中册'], ['elective_c', '选择性必修下册']
  ]],
  ['senior', 'math', 'rja19', '人教A版（普通高中2017年版课标教材）', seniorCatalog, [
    ...required.slice(0, 2), ...electives.slice(0, 3)
  ]],
  ['senior', 'en', 'rj19', seniorPEP, seniorCatalog, [...required, ...electives]],
  ['senior', 'phys', 'rj19', seniorPEP, seniorCatalog, [...required, ...electives.slice(0, 3)]],
  ['senior', 'chem', 'rj19', seniorPEP, seniorCatalog, [
    ...required.slice(0, 2),
    ...numbered('elective', ['选择性必修1 化学反应原理', '选择性必修2 物质结构与性质', '选择性必修3 有机化学基础'])
  ]],
  ['senior', 'bio', 'rj19', seniorPEP, seniorCatalog, [
    ...numbered('required', ['必修1 分子与细胞', '必修2 遗传与进化']),
    ...numbered('elective', ['选择性必修1 稳态与调节', '选择性必修2 生物与环境', '选择性必修3 生物技术与工程'])
  ]],
  ['senior', 'politics', 'tong', seniorUnified, 'https://www.pep.com.cn/xw/zt/hd/sktbjc/zcjd/201908/t20190828_1944666.html', [
    ...numbered('required', ['必修1 中国特色社会主义', '必修2 经济与社会', '必修3 政治与法治', '必修4 哲学与文化']),
    ...numbered('elective', ['选择性必修1 当代国际政治与经济', '选择性必修2 法律与生活', '选择性必修3 逻辑与思维'])
  ]],
  ['senior', 'hist', 'tong19', seniorUnified, 'https://www.pep.com.cn/xw/zt/hd/zjywjytbskjc/skgl/201908/t20190828_1944668.html', [
    ['required_a', '必修 中外历史纲要（上）'], ['required_b', '必修 中外历史纲要（下）'],
    ...numbered('elective', ['选择性必修1 国家制度与社会治理', '选择性必修2 经济与社会生活', '选择性必修3 文化交流与传播'])
  ]],
  ['senior', 'geo', 'rj19', seniorPEP, seniorCatalog, [
    ...required.slice(0, 2),
    ...numbered('elective', ['选择性必修1 自然地理基础', '选择性必修2 区域发展', '选择性必修3 资源、环境与国家安全'])
  ]]
];

export const textbookBooks = shelves.flatMap(([stage, subjectKey, series, edition, sourceUrl, volumes]) =>
  volumes.map(([volume, title], index) => ({
    bookId: 'kbbook_' + [stage, subjectKey, series, volume].join('_'),
    stage, subjectKey, title, edition, sourceUrl, sortOrder: index + 1
  })));

const seniorCourseCatalog = 'https://v1.ykt.cbern.com.cn/65/document/1e3b7fe7535a4cb4a8ab1f903f802247/pdf.pdf';

const seniorChemContents = 'https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/5cd19072-e40d-4a73-8580-7b7ada5d4005.t/zh-CN/1787023188651/transcode/image/5.jpg';
const juniorMathRevisedOutline = 'https://www.pep.com.cn/xw/zt/hd/12/zbtjc/202410/W020241022550966111750.png';

const directVolumeKeys = new Set([
  'senior_chem_rj19_required1',
  ...publisherCompleteChapters.map(chapter => chapter[0]),
  ...printToc.map(chapter => chapter[0]),
  ...publisherHistoryToc.map(chapter => chapter[0]),
  ...publisherJuniorChineseToc.map(chapter => chapter[0])
]);
const priorSectionTitles = new Map([
  ['第6课 哈姆雷特（节选）', '第6课 哈姆莱特（节选）'],
  ['5.4 三角函数的图象和性质', '5.4 三角函数的图象与性质'],
  ['第九课 全面依法治国的基本要求', '第九课 全面推进依法治国的基本要求']
]);
const sectionTitleKey = title => (priorSectionTitles.get(title) ?? title).normalize('NFKC').replace(/[\s*·]/gu, '');
const previousSectionIds = new Map(seniorToc.map(([volume, chapterOrder, , , sections]) => [
  volume + '_' + chapterOrder,
  new Map(sections.map(([sectionOrder, title]) => [sectionTitleKey(title), sectionOrder]))
]));

function preserveSectionIds([volume, chapterOrder, title, evidence, lessons]) {
  const previousIds = previousSectionIds.get(volume + '_' + chapterOrder);
  if (!previousIds) return [volume, chapterOrder, title, evidence, lessons];
  const usedIds = new Set(previousIds.values());
  return [volume, chapterOrder, title, evidence, lessons.map(([order, sectionTitle, sectionUrl]) => {
    const previousTitle = sectionTitle.startsWith('Structure · ') && order === 4 ? '3.Discovering Useful Structures' :
      (sectionTitle.startsWith('Writing · ') ? '5.Using Language(2): Reading and Writing' : sectionTitle);
    const stableId = previousIds.get(sectionTitleKey(previousTitle)) ??
      previousIds.get(sectionTitleKey(sectionTitle));
    return [order, sectionTitle, sectionUrl, stableId ?? (usedIds.has(order) ? 'print_' + order : order)];
  })];
}

// Publisher e-textbooks confirm every numbered chapter and section for these volumes.
// The inventory excludes appendices, review material and standalone experiments.
export const textbookVerifiedCompleteBookIds = Object.freeze([...directVolumeKeys].map(volume => 'kbbook_' + volume));

const verifiedChapters = [
  ['junior_math_rj24_9b', 31, '第三十一章 相似', juniorMathRevisedOutline, []],
  ['junior_math_rj24_9b', 32, '第三十二章 锐角三角函数', juniorMathRevisedOutline, []],
  ['junior_math_rj24_9b', 33, '第三十三章 投影与视图', juniorMathRevisedOutline, []],
  ['junior_math_rj24_9b', 34, '第三十四章 随机事件的概率', juniorMathRevisedOutline, []],
  ['senior_chem_rj19_required1', 1, '第一章 物质及其变化', seniorChemContents, [
    [1, '第一节 物质的分类及转化'], [2, '第二节 离子反应'], [3, '第三节 氧化还原反应']
  ]],
  ['senior_chem_rj19_required1', 2, '第二章 海水中的重要元素——钠和氯', seniorChemContents, [
    [1, '第一节 钠及其化合物'], [2, '第二节 氯及其化合物'], [3, '第三节 物质的量']
  ]],
  ['senior_chem_rj19_required1', 3, '第三章 铁 金属材料', seniorChemContents, [
    [1, '第一节 铁及其化合物'], [2, '第二节 金属材料']
  ]],
  ['senior_chem_rj19_required1', 4, '第四章 物质结构 元素周期律',
    'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/5cd19072-e40d-4a73-8580-7b7ada5d4005.t/zh-CN/1787023188651/transcode/image/6.jpg', [
    [1, '第一节 原子结构与元素周期表'], [2, '第二节 元素周期律'], [3, '第三节 化学键']
  ]],
  ...publisherCompleteChapters,
  ...printToc.map(preserveSectionIds),
  ...publisherHistoryToc,
  ...publisherJuniorChineseToc,
  ...seniorToc.filter(([volume]) => !directVolumeKeys.has(volume)).map(([volume, index, title, page, lessons]) => [
    volume, index, title, seniorCourseCatalog + '#page=' + page,
    lessons.map(([order, title, sourcePage]) => [order, title, seniorCourseCatalog + '#page=' + sourcePage])
  ])
];


export const textbookChapters = verifiedChapters.map(([volume, sortOrder, title, sourceUrl]) => ({
  chapterId: 'kbchapter_' + volume + '_' + sortOrder, bookId: 'kbbook_' + volume,
  title, sortOrder, sourceUrl
}));

export const textbookSections = verifiedChapters.flatMap(([volume, chapterOrder, , evidence, lessons]) =>
  lessons.map(([sortOrder, title, sourceUrl = evidence, sectionKey = sortOrder]) => ({
    sectionId: 'kbsection_' + volume + '_' + chapterOrder + '_' + sectionKey,
    chapterId: 'kbchapter_' + volume + '_' + chapterOrder, title, sourceUrl, sortOrder
  })));

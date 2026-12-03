// Printed textbook pages. Do not substitute PDF viewer page numbers.
const books = {
  m1: ['必修第一册', 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/e2c5fb9c-9a73-4f1a-8fb5-10b1299c7f5c.pkg/pdf.pdf#page=4'],
  m2: ['必修第二册', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/8452d2cf-1a23-4656-84b9-26616cbd2eff.pkg/pdf.pdf#page=4'],
  e1: ['选择性必修1《自然地理基础》', 'https://www.jiaocaixiazai.com/book/373d48bd-c1b4-4edd-b148-628713692ba3.html'],
  e2: ['选择性必修2《区域发展》', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/db7e6c9c-44b3-4818-96c6-ce81dabb3cc7.pkg/pdf.pdf#page=4'],
  e3: ['选择性必修3《资源、环境与国家安全》', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/f07377f5-2ced-4d59-a59d-fe3b37800ead.pkg/pdf.pdf#page=4']
};
const chapters = {
  m1: [
    ['宇宙中的地球', [['地球的宇宙环境',2],['太阳对地球的影响',8],['地球的历史',14],['地球的圈层结构',21]]],
    ['地球上的大气', [['大气的组成和垂直分层',28],['大气受热过程和大气运动',34]]],
    ['地球上的水', [['水循环',46],['海水的性质',50],['海水的运动',57]]],
    ['地貌', [['常见地貌类型',66],['地貌的观察',76]]],
    ['植被与土壤', [['植被',82],['土壤',88]]],
    ['自然灾害', [['气象灾害',100],['地质灾害',106],['防灾减灾',110],['地理信息技术在防灾减灾中的应用',114]]]
  ],
  m2: [
    ['人口', [['人口分布',2],['人口迁移',8],['人口容量',16]]],
    ['乡村和城镇', [['乡村和城镇空间结构',24],['城镇化',31],['地域文化与城乡景观',42]]],
    ['产业区位因素', [['农业区位因素及其变化',54],['工业区位因素及其变化',63],['服务业区位因素及其变化',71]]],
    ['交通运输布局与区域发展', [['区域发展对交通运输布局的影响',80],['交通运输布局对区域发展的影响',87]]],
    ['环境与发展', [['人类面临的主要环境问题',96],['走向人地协调——可持续发展',101],['中国国家发展战略举例',109]]]
  ],
  e1: [
    ['地球的运动', [['地球的自转和公转',2],['地球运动的地理意义',7]]],
    ['地表形态的塑造', [['塑造地表形态的力量',18],['构造地貌的形成',26],['河流地貌的发育',33]]],
    ['大气的运动', [['常见天气系统',42],['气压带和风带',48],['气压带和风带对气候的影响',54]]],
    ['水的运动', [['陆地水体及其相互关系',64],['洋流',68],['海—气相互作用',72]]],
    ['自然环境的整体性与差异性', [['自然环境的整体性',80],['自然环境的地域差异性',86]]]
  ],
  e2: [
    ['区域与区域发展', [['多种多样的区域',2],['区域整体性和关联性',7]]],
    ['资源、环境与区域发展', [['区域发展的自然环境基础',18],['生态脆弱区的综合治理',23],['资源枯竭型城市的转型发展',31]]],
    ['城市、产业与区域发展', [['城市的辐射功能',40],['地区产业结构变化',49]]],
    ['区际联系与区域协调发展', [['流域内协调发展',60],['资源跨区域调配',69],['产业转移',76],['国际合作',83]]]
  ],
  e3: [
    ['自然环境与人类社会', [['自然环境的服务功能',2],['自然资源及其利用',6],['环境问题及其危害',12]]],
    ['资源安全与国家安全', [['资源安全对国家安全的影响',22],['中国的能源安全',29],['中国的耕地资源与粮食安全',37],['海洋空间资源开发与国家安全',46]]],
    ['环境安全与国家安全', [['环境安全对国家安全的影响',58],['环境污染与国家安全',63],['生态保护与国家安全',73],['全球气候变化与国家安全',81]]],
    ['保障国家安全的资源、环境战略与行动', [['走向生态文明',94],['国家战略与政策',99],['国际合作',107]]]
  ]
};
export const geographyTextbooks = Object.freeze(Object.fromEntries(Object.entries(chapters).flatMap(([bookCode, entries]) =>
  entries.flatMap(([chapterTitle, sections], chapterIndex) => sections.map(([sectionTitle, page], sectionIndex) => {
    const [book, sourceUrl] = books[bookCode];
    const chapter = chapterIndex + 1;
    const section = sectionIndex + 1;
    return [`${bookCode}c${chapter}s${section}`, Object.freeze({
      publisher: '人民教育出版社', edition: '国家平台人教版高中地理',
      book, chapter, chapterTitle, section, sectionTitle, page, sourceUrl,
      textbookRef: `人教版高中地理 ${book} 第${chapter}章 ${chapterTitle} 第${section}节 ${sectionTitle} P${page}（节起页）`
    })];
  })))));

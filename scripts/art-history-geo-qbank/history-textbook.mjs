// Printed lesson-start pages, checked against the cited page images or their text layer.
const official = (server, asset, toc) => `https://${server}-ndr.ykt.cbern.com.cn/edu_product/esp/assets/${asset}.pkg/pdf.pdf#page=${toc}`;

const books = [
  ['U', '统编版《中外历史纲要（上）》', '国家中小学智慧教育平台目录版', 0,
    official('r3','aadd94cd-2d05-4716-aa25-dab70c9fc7a4',3), [
      [2, 9, 15, 21], [28, 34, 40, 45], [52, 58, 64], [71, 76, 82], [90, 96, 103],
      [110, 115], [122, 128], [135, 142, 150], [159, 167], [175, 181], [189, 194]
    ]],
  ['W', '统编版《中外历史纲要（下）》', '国家中小学智慧教育平台目录版', 11,
    official('r2','ec47ff37-71bf-4a88-b4da-f934d0cc40ea',4), [
      [2, 8], [15, 22, 27], [34, 40], [47, 52], [59, 64], [71, 78], [84, 91, 97, 102],
      [110, 116, 122, 128], [135, 140]
    ]],
  ['P', '统编版选择性必修1《国家制度与社会治理》', '国家中小学智慧教育平台目录版', 20,
    official('r1','7786158e-01d7-4544-a358-5759664c78ea',2), [
      [2, 8, 14, 22], [30, 35, 39], [45, 50, 55], [62, 69, 75, 80], [87, 93], [99, 105]
    ]],
  ['E', '统编版选择性必修2《经济与社会生活》', '2020年7月第1版（ISBN 978-7-107-34880-8）', 26,
    'https://www.scribd.com/document/990945746/%E5%8E%86%E5%8F%B2%E9%80%89%E6%8B%A9%E6%80%A7%E5%BF%85%E4%BF%AE2', [
      [2, 8, 13], [19, 24, 29], [35, 41, 46], [54, 61], [67, 73], [80, 86]
    ]],
  ['C', '统编版选择性必修3《文化交流与传播》', '2022年7月修订本', 32,
    'https://www.scribd.com/document/882884524/%E6%99%AE%E9%80%9A%E9%AB%98%E4%B8%AD%E6%95%99%E7%A7%91%E4%B9%A6-%E5%8E%86%E5%8F%B2-%E9%80%89%E6%8B%A9%E6%80%A7%E5%BF%85%E4%BF%AE3-%E6%96%87%E5%8C%96%E4%BA%A4%E6%B5%81%E4%B8%8E%E4%BC%A0%E6%92%AD-2022-07%E4%BF%AE%E8%AE%A2', [
      [2, 8], [15, 21, 26], [34, 38, 43], [49, 55], [61, 67, 73], [80, 87]
    ]]
];

export const historyTextbooks = Object.freeze(Object.fromEntries(books.flatMap(([prefix, book, edition, start, sourceUrl, units]) => {
  let ordinal = 0;
  return units.flatMap((pages, unit) => pages.map(page => {
    ordinal += 1;
    return [`${prefix}${ordinal}`, Object.freeze({ book, edition, unit: `第${unit + 1}单元`,
      lesson: `第${ordinal}课`, page, pageBasis: '印刷页码·课首', sourceUrl, catalogueChapterId: `senior_hist_c${start + unit + 1}` })];
  }));
})));

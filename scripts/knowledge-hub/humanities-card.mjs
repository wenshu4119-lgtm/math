export const textbookIndex = 'https://basic.smartedu.cn/tchMaterial';

const categoryNames = {
  C: '核心概念',
  R: '二级结论',
  T: '答题模板',
  M: '易错雷区',
  D: '图解模型',
};

function xml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function diagram(title, labels) {
  const width = 264;
  const rowHeight = 46;
  const height = labels.length * rowHeight - 8;
  const rows = labels.map((label, index) => {
    const y = index * rowHeight;
    const arrow = index ? `<path d="M132 ${y - 15} v14 m-4 -5 l4 5 l4 -5" fill="none" stroke="#23635a" stroke-width="1.5"/>` : '';
    return `${arrow}<rect x="1" y="${y + 1}" width="262" height="31" rx="6" fill="#eaf6f2" stroke="#39796f"/><text x="132" y="${y + 21}" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#113f3a">${xml(label)}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img"><title>${xml(title)}</title>${rows}</svg>`;
}

export function makeHumanitiesCards(subject, sources, content) {
  return content.trim().split('\n').filter(line => line.trim()).map((line, index) => {
    const [node, category, source, coords, title, definition, first, second, trap, correct, graph] = line.split('|').map(value => value.trim());
    const [chapterNumber, itemNumber] = node.split('.');
    const [book, url, edition] = sources[source];
    if (!chapterNumber || !itemNumber || !categoryNames[category] || !title || !definition || !first || !second || !trap || !correct || !graph) {
      throw new Error(`高中知识卡 ${subject} 第 ${index + 1} 行字段缺失`);
    }
    return {
      kb_id: `hub_senior_${subject}_${String(index + 1).padStart(3, '0')}`,
      subject_key: subject,
      node_id: `senior_${subject}_c${chapterNumber}_i${itemNumber}`,
      category: categoryNames[category],
      title,
      plain_definition: definition,
      textbook_ref: `${edition}高中《${book}》${coords}`,
      formula_or_template: `课堂练习采分参考\n【2分】${first}\n【2分】${second}\n【4分】前两项均正确，并形成完整解释。`,
      trap_comparison: [{ trap, correct }],
      svg_diagram: diagram(title, graph.split(' → ')),
      source_url: url,
    };
  });
}

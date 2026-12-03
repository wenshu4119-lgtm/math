import { findManualNodeById } from '../../manual-catalog.mjs';

const sourceUrl = 'https://basic.smartedu.cn/tchMaterial';
const subjects = { math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物学' };
const categories = { C: '核心概念', S: '二级结论', T: '答题模板', E: '易错雷区', D: '图解模型' };

const escapeXml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function wrap(text, width = 36) {
  const lines = [''];
  let length = 0;
  for (const char of text.trim()) {
    const characterWidth = /[\u3000-\uffff]/u.test(char) ? 2 : 1;
    if (length + characterWidth > width) {
      lines.push('');
      length = 0;
    }
    lines[lines.length - 1] += char;
    length += characterWidth;
  }
  return lines;
}

export function processDiagram(title, steps) {
  let y = 42;
  const content = steps.map((step, index) => {
    const lines = wrap(step, 54);
    const height = 20 + lines.length * 22;
    const start = y;
    y += height + 22;
    return `<rect x="18" y="${start}" width="444" height="${height}" rx="10" fill="${index === 0 ? '#d9ecff' : '#eaf3fa'}"/>` +
      lines.map((line, offset) => `<text x="30" y="${start + 27 + offset * 22}" fill="#172f4c" font-size="15">${escapeXml(line)}</text>`).join('') +
      (index < steps.length - 1 ? `<path d="M240 ${start + height + 3}v14m-5 -5 5 5 5 -5" fill="none" stroke="#2975a7" stroke-width="2"/>` : '');
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 ${y}" role="img"><title>${escapeXml(title)}</title><rect width="480" height="${y}" rx="12" fill="#f6fbff"/>` +
    `<text x="18" y="27" fill="#163f61" font-size="18" font-weight="bold">${escapeXml(title)}</text>${content}</svg>`;
}

export function makeCards(stage, subject, text, { drawings = {}, source = sourceUrl } = {}) {
  let reference = '';
  const cards = [];
  for (const row of text.trim().split('\n').map(line => line.trim()).filter(Boolean)) {
    if (row.startsWith('@')) {
      reference = row.slice(1);
      continue;
    }
    const fields = row.split('|');
    const [position, type, title, definition, method, correct, trap, detailRef = ''] = fields;
    if (fields.length < 7 || fields.length > 8 || !position || !categories[type] || !title || !definition || !method || !correct || !trap) {
      throw new Error(`Malformed ${stage}/${subject} content row: ${row}`);
    }
    const [number, leaf] = position.split('.');
    const nodeId = stage === 'junior' && subject === 'math'
      ? `junior_math_pep_c${number}_s${leaf || 1}`
      : `${stage}_${subject}_c${number}_i${leaf || 1}`;
    const node = findManualNodeById(nodeId);
    if (node?.stage !== stage || node?.subjectKey !== subject) throw new Error(`Unknown card node: ${nodeId}`);
    const textbook = [reference || node.chapterGroup, detailRef].filter(Boolean).join(' · ');
    const steps = method.split('→').map(value => value.trim());
    cards.push({
      kb_id: `hub_${stage}_${subject}_${String(cards.length + 1).padStart(3, '0')}`,
      subject_key: subject,
      node_id: nodeId,
      category: categories[type],
      title,
      plain_definition: definition,
      textbook_ref: node.textbookRef || `人教版${stage === 'senior' ? '高中' : '初中'}${subjects[subject]} · ${textbook}`,
      formula_or_template: type === 'T' && !/【\d分】/.test(method) ? `【2分】${steps.join('\n【2分】')}` : steps.join('\n'),
      trap_comparison: [{ correct, trap }],
      svg_diagram: drawings[title] || processDiagram(title, steps.length > 1 ? steps : [definition, method]),
      source_url: node.textbookSource || source,
    });
  }
  return cards;
}

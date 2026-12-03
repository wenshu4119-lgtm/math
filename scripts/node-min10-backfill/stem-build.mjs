import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';

const choices = 'ABCD';
const rowsBySubject = new Map();
const assetBase = 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/';
const subjectNames = {math:'senior_math',phys:'senior_physics',chem:'senior_chemistry',bio:'senior_biology'};
const series = {
  math: ['人教B版（2019年版）', '数学 必修第一册', 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf'],
  phys: ['人教版', '物理 必修第一册', `${assetBase}708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf`,5],
  chem: ['人教版', '化学 必修第一册', `${assetBase}5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf`,5],
  bio: ['人教版', '生物学 必修1 分子与细胞', `${assetBase}9d522562-b529-446c-9b5b-084812beee6e.pkg/pdf.pdf`,9],
};

export function select(stem, correct, others, cue, method, steps, trap, variant, note, diagram) {
  return {stem, correct:[correct], others, cue, method, steps, trap, variant, note, diagram};
}

export function multiple(stem, correct, others, cue, method, steps, trap, variant, note, diagram) {
  return {stem, correct, others, cue, method, steps, trap, variant, note, diagram};
}

export function fill(stem, answer, cue, method, steps, trap, variant, note, diagram) {
  return {stem, answer, cue, method, steps, trap, variant, note, diagram};
}

export function explain(stem, answer, cue, method, steps, trap, variant, note, diagram) {
  return {...fill(stem, answer, cue, method, steps, trap, variant, note, diagram), written: true};
}

const escapeXml = (label) => label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function stepsFigure(title, labels) {
  assert.ok(labels.length >= 2 && labels.length <= 4, title);
  const nodeWidth = 118;
  const stepWidth = 148;
  const width = stepWidth * (labels.length - 1) + nodeWidth + 24;
  const nodes = labels.map((label, index) => {
    const x = 12 + index * stepWidth;
    assert.ok(label.length <= 12, `${title}：${label}`);
    const arrow = index ? `<path d="M${x-29} 51H${x-5}m-6-4 6 4-6 4" stroke="#166b84" fill="none"/>` : '';
    return `${arrow}<rect x="${x}" y="35" width="${nodeWidth}" height="32" rx="5" fill="#e8f6fb" stroke="#166b84"/><text x="${x+nodeWidth/2}" y="55" text-anchor="middle">${escapeXml(label)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 81" role="img" aria-label="${escapeXml(title)}"><text x="12" y="21" fill="#103447" font-size="14">${escapeXml(title)}</text><g fill="#103447" font-size="12">${nodes.join('')}</g></svg>`;
}

export function addNode(key, suffix, page, items, promptDiagrams) {
  const nodeId = `senior_${key}_${suffix}`;
  const node = FULL_MANUAL_CATALOG.senior[key].flatNodes.find(({nodeId:id}) => id === nodeId);
  assert.ok(node, nodeId);
  assert.equal(items.length, 10, nodeId);
  assert.equal(promptDiagrams.length, items.length, nodeId);
  const [edition, volume, textbookUrl, pdfPageOffset] = series[key];
  const source_url = pdfPageOffset ? `${textbookUrl}#page=${Number.parseInt(page,10)+pdfPageOffset}` : textbookUrl;
  const textbook = {edition, volume, page, source_url};
  const rows = rowsBySubject.get(key) || [];
  for (const [index, item] of items.entries()) {
    const type = item.written ? '解答题' : !item.correct ? '填空题' : item.correct.length === 1 ? '单选题' : '多选题';
    const score = key === 'math' ? (type === '多选题' ? 6 : type === '解答题' ? 12 : 5) : undefined;
    const optionTexts = [...(item.others||[])];
    const correctPositions = [];
    for (let c=0; c<(item.correct?.length||0); c++) {
      const position = (index*3+c*2+node.sortOrder) % (optionTexts.length+1);
      optionTexts.splice(position,0,item.correct[c]);
    }
    const options = optionTexts.map((text,i) => ({label:choices[i],text}));
    if (item.correct) {
      assert.equal(options.length, 4, item.stem);
      assert.equal(new Set(optionTexts).size, 4, item.stem);
      for (const {label,text} of options) if (item.correct.includes(text)) correctPositions.push(label);
    }
    const answer_text = item.correct ? correctPositions.join('') : item.answer;
    assert.ok(answer_text && item.stem && item.cue && item.method && item.steps && item.trap && item.variant && item.note, item.stem);
    assert.ok(!rows.some(row => row.stem_text === item.stem), item.stem);
    const renderDiagram = (diagram) => typeof diagram === 'string' ? diagram : stepsFigure(item.cue, diagram);
    const diagram_svg = renderDiagram(promptDiagrams[index]);
    const solution_diagram_svg = renderDiagram(item.diagram);
    const analysis_text = [
      ['4+2 实战解析 · 题眼切入', item.cue],
      ['公式／定理选用', item.method],
      ['步骤拆解', item.steps],
      ['易错陷阱', item.trap],
      ['同源变式', item.variant],
      ['微笔记', item.note],
      ['教材溯源', `${edition}《${volume}》第${page}页`],
    ].map(([heading,body]) => `【${heading}】\n${body}`).join('\n\n');
    rows.push({subject: subjectNames[key], node_id:nodeId, difficulty:index<5?'基础':index<9?'中等':'压轴', question_type:type, stem_text:item.stem, options, answer_text, analysis_text, diagram_svg, solution_diagram_svg, textbook, ...(score?{score}:{}), ...(item.equations?{equations:item.equations}:{})});
  }
  rowsBySubject.set(key, rows);
}

export function writeSubject(key, filename = `stem-${key}.ndjson`) {
  const rows = rowsBySubject.get(key);
  assert.ok(rows?.length, key);
  writeFileSync(new URL(filename, import.meta.url), rows.map(row=>JSON.stringify(row)).join('\n')+'\n');
  process.stdout.write(`${key}: ${rows.length} questions across ${new Set(rows.map(row=>row.node_id)).size} nodes\n`);
}

import { setComplexVectorRows } from './math-basics.mjs';
import { trigonometryRows, sequenceRows } from './math-functions.mjs';
import { geometryRows, statisticsRows } from './math-geometry-statistics.mjs';

const width = 660;
const ink = '#183653';
const accent = '#087b75';
const muted = '#60778d';
const escape = (value) => String(value).replace(/[&<>"']/g, (symbol) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[symbol]);

function svgText(x, y, value, size = 14, fill = ink) {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${escape(value)}</text>`;
}

const solids = {
  cube: {
    points: { A: [0, 92], B: [112, 92], C: [154, 70], D: [42, 70], A1: [0, 26], B1: [112, 26], C1: [154, 4], D1: [42, 4] },
    edges: ['A-B', 'B-C', 'C-D', 'D-A', 'A1-B1', 'B1-C1', 'C1-D1', 'D1-A1', 'A-A1', 'B-B1', 'C-C1', 'D-D1'],
    hidden: ['C-D', 'D-A', 'D-D1'],
  },
  prism: {
    points: { A: [0, 92], B: [135, 92], C: [88, 58], A1: [0, 39], B1: [135, 39], C1: [88, 5] },
    edges: ['A-B', 'B-C', 'C-A', 'A1-B1', 'B1-C1', 'C1-A1', 'A-A1', 'B-B1', 'C-C1'],
    hidden: ['C-A', 'B-C', 'C-C1'],
  },
  tetra: {
    points: { P: [67, 0], A: [0, 76], B: [141, 76], C: [97, 101] },
    edges: ['A-B', 'B-C', 'C-A', 'P-A', 'P-B', 'P-C'],
    hidden: ['A-B'],
  },
};

function shapeDiagram(kind, marks) {
  const { points, edges, hidden } = solids[kind];
  const locations = { ...points };
  const highlightedEdges = [];
  for (const mark of marks) {
    if (mark.includes('=')) {
      const [edge, name] = mark.split('=');
      const vertices = edge.match(/[A-Z]1?/g);
      const [[x1, y1], [x2, y2]] = vertices.map((vertex) => points[vertex]);
      locations[name] = [(x1 + x2) / 2, (y1 + y2) / 2];
    } else {
      highlightedEdges.push(mark);
    }
  }
  function drawEdge(edge, color, weight, dashed = false) {
    const [start, end] = edge.split('-');
    const [[x1, y1], [x2, y2]] = [locations[start], locations[end]];
    return `<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${color}" stroke-width="${weight}"${dashed ? ' stroke-dasharray="4 3"' : ''}/>`;
  }
  return '<g transform="translate(248 114)">'
    + edges.map((edge) => drawEdge(edge, muted, 1.3, hidden.includes(edge))).join('')
    + highlightedEdges.map((edge) => drawEdge(edge, accent, 3, hidden.includes(edge))).join('')
    + Object.entries(locations).map(([name, [x, y]]) => {
      const label = name.replace('1', '₁');
      let labelX = x + 6;
      let labelY = y + 3;
      if (name === 'A' || name === 'A1' || name === 'M') labelX = x - 16;
      if ((kind === 'prism' && name === 'C') || (kind === 'cube' && name === 'D')) labelY = y - 5;
      if (kind === 'prism' && name === 'M') [labelX, labelY] = [x - 3, y + 14];
      if (kind === 'prism' && name === 'N') [labelX, labelY] = [x - 3, y - 7];
      if (kind === 'tetra' && name === 'N') labelX = x + 8;
      return `<circle cx="${x}" cy="${y}" r="2" fill="${ink}"/>${svgText(labelX, labelY, label, 12)}`;
    }).join('')
    + '</g>';
}

function plotNumber(value) {
  const [numerator, denominator] = value.split('/').map(Number);
  return denominator === undefined ? numerator : numerator / denominator;
}

function piTick(value) {
  if (value === 0) return '0';
  const sign = value < 0 ? '−' : '';
  const magnitude = Math.abs(value);
  for (const denominator of [1, 2, 3, 4, 6, 8]) {
    const numerator = Math.round(magnitude * denominator);
    if (Math.abs(numerator / denominator - magnitude) < 0.00001) {
      return `${sign}${numerator === 1 ? '' : numerator}π${denominator === 1 ? '' : '/' + denominator}`;
    }
  }
  return `${value.toFixed(2)}π`;
}

function trigonometryDiagram(kind, values) {
  const [amplitude, frequency, phase, offset, start, end] = values.map(plotNumber);
  const left = 78;
  const right = 576;
  const mid = 161;
  const scale = Math.max(Math.abs(offset) + amplitude, 1);
  const screenX = (x) => left + (x - start) / (end - start) * (right - left);
  const screenY = (y) => mid - y / scale * 43;
  const trig = kind === 'cos' ? Math.cos : Math.sin;
  const y = (x) => offset + amplitude * trig(Math.PI * (frequency * x + phase));
  const divisionCount = kind === 'time' ? 2 : 4;
  const ticks = Array.from({ length: divisionCount + 1 }, (_, i) => start + (end - start) * i / divisionCount);
  const samples = Array.from({ length: 61 }, (_, i) => {
    const x = start + (end - start) * i / 60;
    return `${screenX(x).toFixed(1)},${screenY(y(x)).toFixed(1)}`;
  }).join(' ');
  const yAxis = screenX(start <= 0 && end >= 0 ? 0 : start);
  const xAxisLabel = kind === 'time' ? 't（小时）' : 'x';
  const levels = [offset - amplitude, offset + amplitude].filter((level) => level !== 0);
  return `<g><line x1="${left - 9}" x2="${right + 10}" y1="${mid}" y2="${mid}" stroke="${muted}"/>`
    + `<line x1="${yAxis}" x2="${yAxis}" y1="108" y2="212" stroke="${muted}"/>`
    + svgText(yAxis - 16, 113, kind === 'time' ? 'h' : 'y', 12)
    + svgText(right + 16, mid + 3, xAxisLabel, 12)
    + levels.map((level) => {
      const py = screenY(level);
      return `<line x1="${left}" x2="${right}" y1="${py}" y2="${py}" stroke="#d6e5ec" stroke-dasharray="4 4"/>`
        + svgText(left - 24, py + 4, level, 12, muted);
    }).join('')
    + `<polyline points="${samples}" fill="none" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>`
    + (offset ? `<line x1="${left}" x2="${right}" y1="${screenY(offset)}" y2="${screenY(offset)}" stroke="${muted}" stroke-dasharray="4 4"/>` : '')
    + ticks.map((x) => {
      const px = screenX(x);
      return `<line x1="${px}" x2="${px}" y1="${mid - 3}" y2="${mid + 4}" stroke="${muted}"/>`
        + `<circle cx="${px}" cy="${screenY(y(x))}" r="3" fill="${accent}"/>`
        + svgText(px - 10, 215, kind === 'time' ? String(x) : piTick(x), 12);
    }).join('')
    + '</g>';
}

function textWidth(value) {
  return Array.from(value).reduce((total, character) => total + (/^[\u0000-\u00ff]$/.test(character) ? 0.57 : 1), 0);
}

function processSvg(topic, labels, graphic) {
  const [kind, ...parameters] = graphic ? graphic.split(',') : [];
  const height = kind ? 235 : 104;
  const boxes = labels.map((label, index) => {
    const x = 14 + index * 218;
    const size = Math.min(15, Math.floor(162 / textWidth(label)));
    const box = `<rect x="${x}" y="49" width="196" height="38" rx="8" fill="#e6f4f2"/>`
      + `<circle cx="${x + 15}" cy="68" r="9" fill="${accent}"/>`
      + svgText(x + 12, 72, index + 1, 11, '#fff')
      + svgText(x + 31, 73, label, size);
    return index === 2 ? box : box + svgText(x + 200, 74, '→', 16, accent);
  }).join('');
  const diagram = !kind ? '' : solids[kind] ? shapeDiagram(kind, parameters) : trigonometryDiagram(kind, parameters);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escape(topic)}的解题过程" font-family="sans-serif">`
    + `<rect x="1" y="1" width="658" height="${height - 2}" rx="12" fill="#f8fbfd" stroke="#b8d5d6"/>`
    + svgText(16, 31, topic, 18)
    + boxes + diagram + '</svg>';
}

function records(rows, weekFor, firstIndex) {
  return rows.trim().split('\n').map((line, index) => {
    const fields = line.split('|');
    const [node, topic, stem, solution, cue, proof, trap, transfer, note, process, distractors, graphic] = fields;
    if (fields.length < 11 || fields.length > 12 || fields.slice(0, 10).some((value) => !value.trim()) || process.split('~').length !== 3) {
      throw new Error(`Invalid math source row ${firstIndex + index + 1}: ${topic}`);
    }
    const position = (firstIndex + index) % 4;
    const options = distractors && distractors !== '!' ? distractors.split('~') : undefined;
    if (options) options.splice(position, 0, solution);
    return {
      nodeId: 'senior_math_' + node,
      type: options ? 'single' : distractors === '!' ? 'written' : 'fill',
      stem,
      ...(options ? { options } : {}),
      answer: options ? 'ABCD'[position] : solution,
      explanation: [topic + '。', cue, proof, trap, transfer, note],
      svg: processSvg(topic, process.split('~'), graphic),
      week: weekFor(index),
      topic,
    };
  });
}

export const math = [
  ...records(setComplexVectorRows, () => 1, 0),
  ...records(trigonometryRows, (index) => index < 4 ? 1 : 2, 24),
  ...records(sequenceRows, () => 2, 40),
  ...records(geometryRows, (index) => index < 2 ? 2 : 3, 52),
  ...records(statisticsRows, () => 3, 66),
];

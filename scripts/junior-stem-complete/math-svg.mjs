const ink = '#17365b';
const assist = '#c32635';
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export const seg = (x1, y1, x2, y2, auxiliary = false) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${auxiliary ? assist : ink}"${auxiliary ? ' stroke-dasharray="7 5"' : ''}/>`;
export const tx = (x, y, value, size = 16, anchor = 'start') => `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-size="${size}" text-anchor="${anchor}">${esc(value)}</text>`;
export const poly = (points, fill = 'none') => `<polygon points="${points.map(point => point.join(',')).join(' ')}" fill="${fill}"/>`;
export const circ = (x, y, radius, fill = 'none') => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>`;
export const box = (x, y, w, h, fill = '#eff6ff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}"/>`;

export function fig(title, drawings, note = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 250" width="560" height="250" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="560" height="250" rx="12" fill="#ffffff"/><g stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" font-family="sans-serif">${tx(24, 27, title, 17)}${drawings}${note ? tx(24, 230, note, 14) : ''}</g></svg>`;
}

export function flow(title, labels, note) {
  const gap = 13;
  const width = (512 - (labels.length - 1) * gap) / labels.length;
  const drawings = labels.map((label, i) => {
    const x = 24 + i * (width + gap);
    const lines = String(label).split('|');
    return box(x, 79, width, 88) + lines.map((line, j) => tx(x + width / 2, 125 + (j - (lines.length - 1) / 2) * 24, line, lines.length > 1 ? 14 : 16, 'middle')).join('') + (i ? tx(x - 7, 129, '›', 17, 'middle') : '');
  }).join('');
  return fig(title, drawings, note);
}

export function numberLine(title, points, interval) {
  const left = Math.min(0, ...points.map(([x]) => x)) - 1;
  const right = Math.max(0, ...points.map(([x]) => x)) + 1;
  const toX = x => Math.round(50 + 460 * (x - left) / (right - left));
  const marks = new Map([[0, '0'], ...points]);
  const ticks = [...marks].map(([x, label], i) => seg(toX(x), 118, toX(x), 132) + tx(toX(x), i % 2 ? 162 : 187, label, 15, 'middle')).join('');
  const band = interval ? seg(toX(interval[0]), 92, toX(interval[1]), 92, true) + circ(toX(interval[0]), 92, 4, interval[2] ? ink : '#fff') + circ(toX(interval[1]), 92, 4, interval[3] ? ink : '#fff') : '';
  return fig(title, seg(43, 125, 522, 125) + poly([[522,125],[509,120],[509,130]], ink) + ticks + band, interval ? '空心端点不取，实心端点可取。' : '观察点在 0 的左侧还是右侧。');
}

export function plot(title, paths, { xMin = -4, xMax = 8, yMin = -3, yMax = 10, points = [], guides = [], note = '示意图。' } = {}) {
  const sx = x => Math.round(54 + 464 * (x - xMin) / (xMax - xMin));
  const sy = y => Math.round(194 - 144 * (y - yMin) / (yMax - yMin));
  const ax = sx(Math.min(xMax, Math.max(xMin, 0)));
  const ay = sy(Math.min(yMax, Math.max(yMin, 0)));
  const data = paths.map(path => `<polyline points="${path.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}" stroke="#126f78" stroke-width="3" fill="none"/>`).join('');
  const annotations = guides.map(([a, b, c, d]) => seg(sx(a), sy(b), sx(c), sy(d), true)).join('') + points.map(([x, y, label, dx = 6, dy = -8]) => circ(sx(x), sy(y), 3, ink) + tx(sx(x) + dx, sy(y) + dy, label, 14)).join('');
  return fig(title, seg(48, ay, 531, ay) + seg(ax, 200, ax, 44) + poly([[531,ay],[519,ay-5],[519,ay+5]], ink) + poly([[ax,44],[ax-5,55],[ax+5,55]], ink) + tx(536, ay + 4, 'x', 15) + tx(ax + 9, 47, 'y', 15) + data + annotations, note);
}

export const curve = (from, to, fn) => Array.from({ length: 41 }, (_, i) => {
  const x = from + (to - from) * i / 40;
  return [x, fn(x)];
});

export function bars(title, values, labels = values.map((_, i) => String(i + 1)), note = '柱高与数据大小对应。') {
  const spacing = 425 / values.length;
  const maximum = Math.max(...values);
  return fig(title, seg(65, 185, 511, 185) + values.map((v, i) => {
    const x = 75 + i * spacing;
    const h = v / maximum * 114;
    return `<rect x="${x}" y="${185-h}" width="${spacing - 18}" height="${h}" fill="#c5e8ed"/>` + tx(x + (spacing - 18)/2, 177 - h, v, 14, 'middle') + tx(x + (spacing - 18)/2, 205, labels[i], 14, 'middle');
  }).join(''), note);
}

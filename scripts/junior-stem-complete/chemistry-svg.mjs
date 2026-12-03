const xml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[char]);
const navy = '#172554';
const teal = '#0f766e';
const blue = '#1d4ed8';
const red = '#be123c';
const slate = '#475569';
const line = (x1, y1, x2, y2, color = slate, width = 3) =>
  '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" stroke-width="' + width + '"/>';
const circle = (x, y, r, fill, stroke = fill) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>';
const text = (x, y, message, fill = navy, size = 17, anchor = 'middle') =>
  '<text x="' + x + '" y="' + y + '" fill="' + fill + '" font-size="' + size + '" text-anchor="' + anchor + '">' + xml(message) + '</text>';
const rect = (x, y, w, h, fill, stroke = fill, radius = 8) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + radius + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>';
const path = (d, fill, stroke, width = 3) =>
  '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '"/>';
const arrow = (x, y, end) => line(x, y, end, y, teal, 3) + path('M' + (end - 9) + ' ' + (y - 6) + ' L' + end + ' ' + y + ' L' + (end - 9) + ' ' + (y + 6), 'none', teal);
const label = (x, y, caption) => text(x, y, caption, slate, 15);

function airPanel(topic) {
  if (/测氧|补水|气密/.test(topic)) {
    return path('M70 144 V72 H243 V144 Z M153 72 V52 H495 V104', 'none', blue)
      + rect(72, 124, 169, 18, '#bae6fd', '#bae6fd', 0)
      + path('M382 85 V145 H551 V85', 'none', blue)
      + rect(385, 113, 163, 29, '#bae6fd', '#bae6fd', 0)
      + line(495, 104, 495, 124, blue)
      + circle(275, 52, 7, '#f8fafc', red)
      + label(147, 167, '密闭瓶内的空气') + label(470, 167, '冷却后开夹观察进水');
  }
  return rect(48, 83, 455, 42, '#1d4ed8', '#1d4ed8', 4)
    + rect(503, 83, 122, 42, '#0f766e', '#0f766e', 2)
    + rect(625, 83, 8, 42, '#be123c', '#be123c', 0)
    + text(275, 111, '氮气约 78%', '#fff')
    + text(565, 111, '氧气约 21%', '#fff', 15)
    + label(340, 153, '干燥空气体积分数，余量约 1%');
}

function beakers(left, right, colorA = '#bae6fd', colorB = '#ccfbf1', precipitate = false) {
  const vessel = (x, color) => path('M' + x + ' 65 V137 Q' + x + ' 146 ' + (x + 9) + ' 146 H' + (x + 115)
    + ' Q' + (x + 124) + ' 146 ' + (x + 124) + ' 137 V65', 'none', blue)
    + rect(x + 4, 102, 116, 40, color, color, 2);
  const particles = [0, 1, 2, 3, 4, 5].map(i => circle(460 + i * 14, 135 - (i % 2) * 6, 3, slate)).join('');
  return vessel(120, colorA) + vessel(431, colorB) + arrow(280, 105, 399)
    + label(182, 170, left) + label(493, 170, right) + (precipitate ? particles : '');
}

function oxygenPanel(ref, topic) {
  if (/液态空气/.test(topic)) {
    return rect(265, 56, 150, 102, '#eff6ff', blue, 12)
      + [80, 106, 132].map(y => line(278, y, 402, y, '#93c5fd', 2)).join('')
      + arrow(130, 109, 254) + arrow(420, 82, 535) + arrow(420, 135, 535)
      + label(153, 93, '液态空气') + label(571, 84, '氮气馏分') + label(571, 137, '氧气馏分')
      + label(340, 174, '按沸点差分离');
  }
  if (ref === 'oxygen') {
    return path('M269 61 H412 V147 H269 Z', '#eff6ff', blue)
      + rect(272, 130, 138, 14, '#bae6fd', '#bae6fd', 0)
      + line(342, 54, 342, 103, '#92400e', 6)
      + circle(342, 104, 7, '#ea580c')
      + line(331, 98, 319, 90, '#ea580c', 2) + line(352, 103, 366, 97, '#ea580c', 2)
      + line(331, 109, 319, 117, '#ea580c', 2) + line(354, 112, 365, 119, '#ea580c', 2)
      + text(186, 91, '富氧环境', navy, 17) + line(222, 94, 265, 94, blue, 2)
      + text(505, 128, '记录可观察现象', navy, 16) + line(416, 124, 443, 123, blue, 2);
  }
  if (/催化剂/.test(topic)) {
    return beakers('不加催化剂的对照', '仅加入催化剂比较')
      + circle(179, 123, 4, '#f8fafc', blue) + circle(487, 126, 4, '#f8fafc', blue)
      + circle(498, 99, 4, '#f8fafc', blue) + circle(488, 77, 4, '#f8fafc', blue)
      + circle(512, 115, 4, '#f8fafc', blue) + circle(503, 132, 4, '#f8fafc', blue);
  }
  return path('M97 104 V145 H580 V104', 'none', blue)
    + rect(100, 113, 476, 29, '#dbeafe', '#dbeafe', 0)
    + path('M390 139 V59 H498 V139 M194 140 V122 H443 V101', 'none', blue)
    + rect(393, 106, 102, 31, '#dbeafe', '#dbeafe', 0)
    + line(194, 122, 443, 122, blue, 3) + line(443, 122, 443, 101, blue, 3)
    + circle(443, 94, 4, '#f8fafc', teal) + circle(452, 84, 4, '#f8fafc', teal)
    + text(164, 92, '来自氧气发生装置', navy, 16) + line(168, 99, 190, 119, slate, 2)
    + label(446, 167, '倒置集气瓶，水面下进气');
}

function waterPanel(ref, topic) {
  if (ref === 'waterComposition') {
    return path('M125 64 V145 H560 V64 M241 107 V54 H274 V106 M404 108 V54 H437 V107', 'none', blue)
      + rect(127, 116, 431, 26, '#bae6fd', '#bae6fd', 0)
      + rect(244, 82, 27, 24, '#bae6fd', '#bae6fd', 0)
      + rect(407, 68, 27, 38, '#bae6fd', '#bae6fd', 0)
      + line(257, 143, 257, 113, slate) + line(421, 143, 421, 113, slate)
      + label(257, 167, '负极氢气较多') + label(421, 167, '正极氧气较少');
  }
  if (ref === 'solubility') {
    return line(99, 143, 583, 143) + line(99, 143, 99, 52)
      + path('M117 131 Q269 124 368 101 Q494 72 558 54', 'none', teal, 4)
      + path('M117 119 Q286 112 398 108 Q510 102 558 95', 'none', blue, 4)
      + label(578, 166, '温度') + label(117, 47, '溶解度')
      + label(449, 54, '示意曲线') + text(333, 166, '先辨温度，再读纵坐标', navy, 15);
  }
  if (/硬水/.test(topic)) {
    const foam = (x, n) => Array.from({ length: n }, (_, i) =>
      circle(x + (i % 6) * 15, 96 - Math.floor(i / 6) * 8, 5, '#ffffff', '#60a5fa')).join('');
    return beakers('硬度较高，泡沫较少', '硬度较低，泡沫较多')
      + foam(143, 3) + foam(452, 12)
      + text(340, 66, '等量样品与等量肥皂水', navy, 15);
  }
  if (/水资源/.test(topic)) {
    return rect(76, 73, 220, 63, '#dbeafe', '#93c5fd')
      + rect(383, 73, 220, 63, '#ccfbf1', '#99f6e4')
      + text(186, 111, '回收和节约用水', navy, 17) + text(493, 111, '控制污染物排放', navy, 17)
      + label(340, 163, '减少取水量，同时保护水质');
  }
  if (ref === 'water' || ref === 'crudeSalt' || ref === 'seaSalt') {
    return path('M272 61 H411 L360 109 V148 H321 V109 Z', '#eff6ff', blue)
      + path('M294 79 H388 L341 118 Z', '#ccfbf1', teal)
      + line(337, 152, 337, 158, blue)
      + [0, 1, 2, 3, 4].map(i => circle(319 + i * 12, 88 + (i % 2) * 7, 3, slate)).join('')
      + text(184, 93, '滤纸留下不溶固体', navy, 16) + line(246, 97, 311, 94)
      + text(487, 138, '溶解物随滤液流下', navy, 16) + line(365, 145, 424, 139);
  }
  return beakers(/乳化|乳浊/.test(topic) ? '原先的油滴' : '起始溶液',
    /乳化|乳浊/.test(topic) ? '细小油滴分散' : '混合后的溶液');
}

function mineralPanel(topic) {
  if (/锈蚀|喷漆|保护/.test(topic)) {
    return beakers('铁同时接触水和空气', '隔绝一种接触条件', '#e2e8f0', '#bae6fd', false)
      + line(164, 134, 202, 76, red, 8) + line(470, 134, 510, 76, slate, 8);
  }
  if (/滤渣|置换|活动性|金属的化学|与稀酸/.test(topic)) {
    return beakers('反应前的金属和溶液', '反应后的固体和滤液', '#dbeafe', '#dcfce7', true)
      + line(170, 126, 201, 74, slate, 8) + line(474, 126, 506, 75, slate, 8)
      + circle(487, 108, 4, '#b45309') + circle(482, 117, 4, '#b45309');
  }
  return path('M112 138 L137 78 L203 63 L244 120 L198 147 Z', '#fecaca', '#991b1b')
    + path('M449 82 L535 65 L574 112 L483 134 Z M449 82 V111 L483 147 L574 125 V112', '#cbd5e1', slate)
    + arrow(270, 106, 414) + label(172, 168, '原料或待测样品') + label(511, 168, '产品或比较样品');
}

function carbonPanel(ref, topic) {
  if (ref === 'carbonPrep' || /装置|尾气/.test(topic)) {
    return path('M130 65 H215 V127 Q219 146 195 146 H151 Q130 146 130 127 Z M164 65 V48 H426 V98', 'none', blue)
      + rect(133, 112, 79, 31, '#dbeafe', '#dbeafe', 2)
      + path('M389 81 V144 H539 V81 M426 98 V120', 'none', blue)
      + rect(392, 110, 144, 30, '#ccfbf1', '#ccfbf1', 2)
      + [1, 2, 3].map(i => circle(425 + i * 5, 123 - 9 * i, 3, '#f8fafc', teal)).join('')
      + label(174, 167, '发生装置') + label(467, 167, '检验装置');
  }
  if (ref === 'carbon') {
    let bonds = '';
    for (const x of [129, 175, 221, 267]) {
      bonds += line(x, 80, 175, 130, blue, 2) + circle(x, 80, 9, '#dbeafe', blue);
    }
    for (const x of [428, 477, 526]) {
      bonds += line(x, 80, x, 128, '#94a3b8', 2) + circle(x, 80, 8, '#ccfbf1', teal) + circle(x, 128, 8, '#ccfbf1', teal);
    }
    return bonds + circle(175, 130, 10, '#dbeafe', blue) + line(428, 80, 526, 80, teal) + line(428, 128, 526, 128, teal)
      + label(193, 167, '立体排列示意') + label(477, 167, '分层排列示意');
  }
  return beakers('观察气体或原样', '记录检验后的变化', '#eff6ff', '#ccfbf1', true);
}

function acidPanel(ref, topic) {
  if (ref === 'ph' || /中和终点/.test(topic)) {
    const shades = ['#e11d48', '#f97316', '#f59e0b', '#eab308', '#16a34a', '#0d9488', '#2563eb', '#4338ca'];
    return shades.map((color, index) => rect(65 + index * 69, 88, 69, 30, color, color, 1)).join('')
      + text(81, 143, '0', slate, 15) + text(340, 143, '7', slate, 15) + text(605, 143, '14', slate, 15)
      + label(152, 167, '酸性') + label(340, 167, '中性') + label(523, 167, '碱性');
  }
  if (ref === 'solubilityTable') {
    const header = ['室温常见盐', '氯化物', '硫酸盐', '碳酸盐', '硝酸盐'];
    const rows = [
      ['Na⁺、K⁺', '可溶', '可溶', '可溶', '可溶'],
      ['Ag⁺、Ba²⁺、Ca²⁺例外', 'AgCl难溶', 'BaSO₄难溶', 'CaCO₃难溶', '常见均可溶'],
    ];
    const boundaries = [41, 230, 329, 430, 531, 639];
    let grid = rect(41, 52, 598, 105, '#eff6ff', '#93c5fd', 4)
      + line(41, 85, 639, 85, '#93c5fd', 2) + line(41, 120, 639, 120, '#93c5fd', 2);
    for (let index = 0; index < 5; index++) {
      const x = (boundaries[index] + boundaries[index + 1]) / 2;
      if (index) grid += line(boundaries[index], 52, boundaries[index], 157, '#93c5fd', 2);
      grid += text(x, 73, header[index], teal, 15)
        + text(x, 107, rows[0][index], navy, 14)
        + text(x, 143, rows[1][index], navy, 14);
    }
    return grid;
  }
  if (ref === 'salts') {
    return rect(73, 56, 532, 100, '#eff6ff', '#93c5fd', 4)
      + line(73, 90, 605, 90, '#93c5fd') + line(250, 56, 250, 157, '#93c5fd') + line(429, 56, 429, 157, '#93c5fd')
      + text(162, 79, '沉淀', teal) + text(340, 79, '气体', teal) + text(519, 79, '水', teal)
      + text(162, 122, '查溶解性', navy, 15) + text(340, 122, '看气体证据', navy, 15) + text(519, 122, '查酸碱搭配', navy, 15);
  }
  return beakers('先看原溶液和试剂', '再记录颜色或沉淀', '#f1f5f9', /红褐/.test(topic) ? '#fecaca' : '#bfdbfe', /沉淀|变质|检验/.test(topic));
}

function modelPanel(ref) {
  if (['equation', 'conservation', 'chemicalSymbol', 'particles', 'atom'].includes(ref)) {
    const molecule = (x, y, colorA, colorB) => line(x, y, x + 28, y)
      + circle(x, y, 13, colorA, navy) + circle(x + 28, y, 13, colorB, navy);
    return molecule(126, 91, '#bfdbfe', '#bfdbfe') + molecule(196, 91, '#fecaca', '#fecaca')
      + arrow(281, 91, 395)
      + molecule(440, 91, '#bfdbfe', '#fecaca') + molecule(510, 91, '#bfdbfe', '#fecaca')
      + label(186, 144, '原子重新组合前') + label(492, 144, '同种原子数不变');
  }
  return [87, 282, 476].map((x, index) => rect(x, 75, 110, 58, '#eff6ff', '#93c5fd')
    + text(x + 55, 110, ['样品与条件', '观察或测量', '证据与结论'][index], navy, 15)).join('')
    + arrow(203, 104, 274) + arrow(397, 104, 469);
}

const waterRefs = new Set(['water', 'waterComposition', 'solution', 'solubility', 'concentration', 'solutionPractice', 'crudeSalt', 'seaSalt']);
const carbonRefs = new Set(['carbon', 'carbonPrep', 'carbonOxide', 'carbonCycle']);
const acidRefs = new Set(['ph', 'acidBase', 'salts', 'solubilityTable']);
const metalRefs = new Set(['metal', 'metalReaction', 'metalOre']);

export function chemistrySvg({ topic, ref, method, type, illustration }) {
  let graphic;
  if (ref === 'air') graphic = airPanel(topic);
  else if (['oxygen', 'oxygenPrep', 'oxygenPractice'].includes(ref)) graphic = oxygenPanel(ref, topic);
  else if (waterRefs.has(ref)) graphic = waterPanel(ref, topic);
  else if (carbonRefs.has(ref)) graphic = carbonPanel(ref, topic);
  else if (acidRefs.has(ref)) graphic = acidPanel(ref, topic);
  else if (metalRefs.has(ref)) graphic = mineralPanel(topic);
  else graphic = modelPanel(ref);
  const scale = method.length > 43 ? 11 : method.length > 35 ? 13 : 15;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 215" role="img"><title>' + xml(illustration || topic)
    + '</title><desc>' + xml(method) + '</desc>' + rect(2, 2, 676, 211, '#f8fafc', '#cbd5e1', 13)
    + text(24, 32, topic, navy, 19, 'start') + text(650, 31, type, teal, 14, 'end')
    + graphic + line(28, 181, 652, 181, '#cbd5e1', 1) + text(340, 201, method, navy, scale)
    + '</svg>';
}

const ink = '#243544';
const teal = '#087d82';
const orange = '#bc4c2c';
const soft = '#e6f2f3';

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[character]);
}

const line = (x1, y1, x2, y2, color = ink) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2"/>`;
const dash = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#81909a" stroke-width="1.5" stroke-dasharray="4 4"/>`;
const path = (shape, color = teal) => `<path d="${shape}" fill="none" stroke="${color}" stroke-width="2.4"/>`;
const circle = (x, y, r = 4, fill = teal) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="1.3"/>`;
const rect = (x, y, w, h, fill = soft) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${ink}" stroke-width="1.5"/>`;
const tag = (x, y, content, color = ink, size = 12) => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="sans-serif">${escapeXml(content)}</text>`;

function arrow(x1, y1, x2, y2, color = teal) {
  const radians = Math.atan2(y2 - y1, x2 - x1);
  const left = [x2 - 9 * Math.cos(radians - 0.45), y2 - 9 * Math.sin(radians - 0.45)];
  const right = [x2 - 9 * Math.cos(radians + 0.45), y2 - 9 * Math.sin(radians + 0.45)];
  const triangle = [left, [x2, y2], right].map(point => point.map(value => value.toFixed(1)).join(',')).join(' ');
  return line(x1, y1, x2, y2, color) + `<polygon points="${triangle}" fill="${color}"/>`;
}

function axes(x, y, horizontal, vertical) {
  return arrow(x, y, 290, y, ink) + arrow(x, y + 10, x, 35, ink) + tag(290, y + 14, horizontal) + tag(x - 15, 40, vertical);
}

function resistor(x, y, label) {
  return rect(x, y - 7, 42, 14, '#fffaf2') + tag(x + 12, y - 12, label);
}

function dots(positions, y) {
  return positions.map(position => circle(position, y)).join('');
}

const diagrams = {
  track: () => arrow(35, 110, 288, 110, ink) + dots([59, 160, 248], 110)
    + arrow(59, 76, 248, 76) + arrow(248, 92, 160, 92, orange)
    + tag(50, 130, '起点') + tag(143, 130, '终点') + tag(226, 130, '转折点') + tag(290, 114, 'x'),
  tape: () => rect(40, 76, 244, 34) + dots([58, 82, 116, 161, 216, 278], 93)
    + dash(82, 93, 82, 62) + dash(116, 93, 116, 62) + dash(161, 93, 161, 62)
    + tag(77, 60, 'A') + tag(111, 60, 'B') + tag(156, 60, 'C') + arrow(84, 123, 160, 123) + tag(174, 127, '2T'),
  vt: () => axes(54, 90, 't', 'v') + line(55, 117, 242, 52, teal)
    + circle(132, 90) + dash(132, 90, 132, 126) + tag(141, 105, 'v=0') + tag(226, 75, '斜率 a'),
  brake: () => axes(54, 122, 't', 'v') + `<polygon points="54,58 180,122 54,122" fill="${soft}"/>`
    + path('M54 58 L180 122 L278 122') + tag(58, 55, 'v₀') + tag(152, 142, '停车时刻'),
  throw: () => arrow(145, 132, 145, 36, ink) + circle(147, 109) + circle(147, 60)
    + arrow(136, 109, 136, 71) + arrow(162, 64, 162, 109, orange) + tag(114, 83, 'v₀')
    + tag(177, 92, 'g') + tag(168, 56, '最高点'),
  spring: () => line(92, 44, 212, 44) + path('M149 44v13l-14 6 28 8-28 8 28 8-14 6v7')
    + rect(129, 100, 40, 21) + arrow(149, 121, 149, 142, orange)
    + dash(175, 88, 237, 88) + dash(175, 101, 237, 101) + tag(240, 99, 'Δx'),
  friction: () => line(36, 118, 289, 118) + rect(125, 83, 56, 34)
    + arrow(180, 99, 254, 99) + tag(227, 88, 'F') + arrow(126, 99, 61, 99, orange)
    + tag(68, 88, 'f') + arrow(150, 87, 150, 50) + tag(159, 61, 'N')
    + arrow(150, 111, 150, 141, orange) + tag(159, 137, 'mg'),
  contact: () => rect(68, 77, 83, 43) + rect(153, 77, 88, 43)
    + tag(96, 107, '物体甲') + tag(178, 107, '物体乙') + arrow(151, 91, 88, 91, orange)
    + arrow(153, 91, 222, 91) + tag(74, 68, '乙对甲') + tag(183, 68, '甲对乙'),
  vectors: () => arrow(63, 122, 225, 50) + arrow(63, 122, 225, 122, ink)
    + arrow(225, 122, 225, 50, orange) + tag(138, 132, '水平分量') + tag(234, 89, '竖直分量')
    + tag(120, 77, '合量') + path('M93 122 Q91 115 88 112', ink),
  pulley: () => line(38, 100, 239, 100) + rect(73, 72, 78, 27) + tag(100, 89, '小车')
    + circle(241, 80, 17, '#ffffff') + path('M151 77H241 Q254 77 254 90 V113', ink)
    + rect(243, 113, 22, 23) + arrow(155, 60, 208, 60) + tag(170, 54, 'T'),
  blocks: () => line(36, 122, 287, 122) + rect(72, 86, 63, 34) + rect(174, 86, 63, 34)
    + line(135, 100, 174, 100) + tag(92, 109, '后车') + tag(191, 109, '前车')
    + tag(151, 96, 'T') + arrow(237, 99, 283, 99, orange) + tag(267, 87, 'F'),
  weight: () => rect(91, 49, 122, 85, '#ffffff') + rect(113, 112, 77, 13)
    + circle(150, 83, 13) + arrow(150, 72, 150, 42) + arrow(150, 94, 150, 139, orange)
    + tag(159, 57, 'N') + tag(158, 138, 'mg') + tag(220, 122, '秤面'),
  curve: () => path('M40 119 Q108 21 279 100') + circle(142, 69, 5)
    + arrow(142, 69, 220, 67) + arrow(142, 69, 148, 117, orange) + tag(223, 70, '切向 v')
    + tag(155, 119, '法向分量'),
  projectile: () => axes(55, 124, 'x', '高度') + path('M55 50 Q150 50 255 123')
    + arrow(56, 50, 125, 50) + tag(82, 43, 'v₀') + circle(158, 69, 4)
    + dash(158, 70, 158, 124) + arrow(158, 70, 196, 89, orange) + tag(199, 90, 'v'),
  round: () => circle(151, 92, 44, '#fff') + circle(151, 92, 3)
    + circle(195, 92, 5, orange) + arrow(193, 92, 152, 92, orange) + arrow(195, 92, 195, 45)
    + tag(167, 85, '径向') + tag(205, 55, 'v') + tag(131, 110, 'O'),
  orbit: () => `<ellipse cx="159" cy="92" rx="105" ry="47" fill="none" stroke="${teal}" stroke-width="2"/>`
    + circle(65, 92, 8, '#fedc9c') + circle(230, 57, 6) + arrow(225, 59, 73, 91, orange)
    + tag(37, 133, '中心天体') + tag(239, 58, '卫星') + tag(153, 66, '引力'),
  circularOrbit: () => circle(155, 93, 49, '#ffffff') + circle(155, 93, 28, '#ffffff')
    + circle(155, 93, 12, '#fedc9c') + circle(204, 93, 5, teal) + circle(141, 69, 5, orange)
    + arrow(200, 94, 168, 94, orange) + arrow(204, 89, 204, 43) + tag(211, 55, '速度')
    + tag(87, 124, '内侧轨道') + tag(224, 108, '外侧轨道'),
  energy: () => path('M44 54 Q95 55 120 90 T201 127 H281', ink) + circle(53, 51, 6)
    + circle(155, 117, 5, orange) + dash(53, 54, 53, 127) + dash(57, 127, 202, 127)
    + tag(59, 91, 'Δh') + arrow(161, 109, 204, 121) + tag(235, 117, '基准面'),
  charges: () => line(47, 97, 285, 97) + circle(92, 97, 15, '#d6e8f9') + circle(232, 97, 15, '#f8e1d6')
    + tag(85, 101, 'Q₁') + tag(225, 101, 'Q₂') + dash(92, 75, 92, 59)
    + dash(232, 75, 232, 59) + line(92, 63, 232, 63) + tag(153, 55, 'r'),
  field: () => [67, 88, 109, 130].map(y => arrow(54, y, 278, y)).join('')
    + circle(104, 88, 6, orange) + circle(213, 109, 6, orange) + tag(96, 79, 'A')
    + tag(206, 101, 'B') + tag(266, 57, 'E'),
  capacitor: () => line(108, 57, 108, 126) + line(215, 57, 215, 126)
    + line(67, 92, 108, 92) + line(215, 92, 256, 92)
    + [71, 91, 111].map(y => arrow(119, y, 203, y)).join('')
    + tag(88, 68, '+') + tag(224, 68, '−') + tag(153, 137, '板距 d'),
  resistor: () => path('M44 100 H282', ink) + rect(97, 84, 118, 32, '#fffaf2')
    + arrow(95, 66, 217, 66) + tag(151, 58, 'L') + tag(216, 126, '截面积 S'),
  meters: () => path('M52 88H273 V127 H52 Z M128 88V52 H251V88', ink)
    + resistor(170, 88, 'Rₓ') + circle(89, 88, 11, '#fff') + tag(85, 92, 'A')
    + circle(189, 52, 11, '#fff') + tag(185, 56, 'V') + tag(66, 146, '外接法示意'),
  parallel: () => path('M46 91 H97 V59 H242 V124 H97 V91 M242 91 H280', ink)
    + resistor(145, 59, 'R₁') + resistor(145, 124, 'R₂') + circle(97, 91) + circle(242, 91),
  ohmmeter: () => path('M74 103 Q163 26 252 103', ink) + line(166, 124, 214, 76, orange)
    + circle(166, 124, 4, orange) + tag(55, 111, '∞') + tag(248, 111, '0 Ω') + tag(144, 92, 'Ω'),
  motor: () => path('M52 93H130 M190 93H263', ink) + circle(160, 93, 28, '#e6f2f3')
    + tag(155, 98, 'M') + arrow(92, 73, 127, 73) + tag(77, 65, 'UI')
    + arrow(161, 114, 161, 143, orange) + tag(175, 140, 'I²r') + tag(201, 81, '轴输出'),
  uir: () => axes(48, 129, 'I', 'U') + line(48, 51, 251, 112, teal) + tag(52, 47, 'ℰ')
    + circle(111, 70, 3) + circle(195, 95, 3) + tag(208, 83, '斜率 −r'),
  magwire: () => circle(151, 91, 43, '#fff') + circle(151, 91, 13, soft) + circle(151, 91, 3)
    + arrow(171, 53, 147, 48) + tag(173, 96, 'I 出纸面') + tag(83, 60, 'B 环向'),
  flux: () => [70, 94, 118].map(y => arrow(48, y, 271, y)).join('')
    + path('M149 52 L212 75 L179 134 L116 112 Z', orange) + arrow(165, 91, 230, 68, orange)
    + tag(228, 63, '面法向') + tag(53, 61, 'B'),
  induction: () => rect(49, 76, 93, 31, '#d9e9f3') + line(94, 76, 94, 107)
    + tag(66, 95, 'S') + tag(115, 95, 'N') + arrow(108, 63, 167, 63, orange)
    + path('M182 56 Q160 92 182 128 Q211 92 182 56 M198 56 Q176 92 198 128 Q227 92 198 56 M214 56 Q192 92 214 128 Q243 92 214 56', ink)
    + tag(233, 95, '线圈'),
  impulse: () => axes(53, 124, 't', 'F') + `<path d="M83 124 Q111 122 131 72 T201 54 Q215 77 234 124Z" fill="${soft}"/>`
    + path('M83 124 Q111 122 131 72 T201 54 Q215 77 234 124') + tag(130, 106, '面积 I'),
  collision: () => line(35, 119, 283, 119) + rect(72, 88, 55, 29) + rect(185, 88, 55, 29)
    + tag(86, 107, 'm₁') + tag(202, 107, 'm₂') + arrow(93, 72, 162, 72) + tag(124, 65, 'v₁'),
  wave: () => axes(46, 91, 'x / t', '位移')
    + path('M46 91 Q68 47 92 91 T138 91 T184 91 T230 91 T276 91')
    + dash(69, 68, 69, 132) + dash(161, 68, 161, 132) + line(69, 129, 161, 129)
    + tag(91, 145, '一个周期'),
  oscillator: () => line(36, 119, 289, 119) + line(46, 67, 46, 118)
    + path('M46 102H56l11-11 11 22 11-22 11 22 11-22 11 11h15')
    + rect(137, 84, 50, 34) + dash(162, 50, 162, 83)
    + arrow(162, 59, 99, 59, orange) + arrow(162, 59, 226, 59, orange)
    + tag(130, 145, '平衡位置') + tag(214, 85, '端点'),
  pendulum: () => line(100, 47, 214, 47) + dash(154, 49, 154, 132)
    + line(154, 48, 192, 119) + circle(192, 119, 9) + path('M123 118 Q153 145 192 119')
    + tag(172, 77, 'L') + tag(205, 123, '球心'),
  refraction: () => rect(43, 87, 242, 49, '#edf6f7') + dash(160, 40, 160, 144)
    + arrow(97, 40, 161, 87) + arrow(161, 87, 187, 133, orange)
    + tag(213, 78, '介质 1') + tag(218, 120, '介质 2') + tag(145, 65, 'i') + tag(165, 116, 'r'),
  reflection: () => rect(43, 75, 242, 61, '#edf6f7') + dash(159, 47, 159, 142)
    + arrow(58, 132, 159, 75, orange) + arrow(159, 75, 261, 132)
    + tag(50, 65, '光疏介质') + tag(183, 64, '无折射光线') + tag(173, 117, '光密介质'),
  slits: () => line(113, 54, 113, 76) + line(113, 82, 113, 104) + line(113, 110, 113, 131)
    + arrow(42, 94, 105, 94) + line(113, 79, 261, 67, teal) + line(113, 107, 261, 67, teal)
    + line(261, 48, 261, 137) + dots([261], 67) + tag(99, 146, '双缝') + tag(272, 92, '屏'),
  diffraction: () => line(120, 49, 120, 85) + line(120, 100, 120, 131)
    + [79, 92, 105].map(y => arrow(45, y, 117, y)).join('')
    + path('M129 91 Q171 71 199 51 M129 92H238 M129 94 Q172 112 199 132')
    + tag(92, 145, '狭缝') + tag(210, 115, '展开'),
  ampere: () => tag(60, 58, '×        ×        ×        ×        ×        ×', teal)
    + tag(60, 126, '×        ×        ×        ×        ×        ×', teal)
    + arrow(65, 96, 264, 96, ink) + arrow(170, 96, 170, 53, orange)
    + tag(229, 89, 'I') + tag(177, 66, 'F') + tag(61, 145, '磁场垂直纸面向内'),
  lorentz: () => path('M56 103H91 Q129 103 149 68 T214 38') + circle(91, 103, 5, orange)
    + arrow(57, 103, 89, 103) + arrow(91, 102, 91, 62, orange)
    + tag(56, 92, 'v') + tag(97, 65, 'F') + tag(147, 119, '轨迹示意')
    + tag(195, 89, '×    ×    ×', teal) + tag(195, 104, '×    ×    ×', teal),
  rails: () => path('M66 53 H265 M66 126 H265 M66 53V126', ink) + rect(165, 49, 13, 81, '#fedc9c')
    + arrow(186, 90, 258, 90) + tag(224, 82, 'v') + tag(88, 75, '×  ×  ×', teal)
    + tag(84, 108, '×  ×  ×', teal) + tag(38, 94, 'R') + tag(176, 143, '滑杆'),
  self: () => axes(50, 127, 't', 'I') + path('M51 126 Q72 70 118 61 Q171 54 276 54')
    + dash(50, 54, 282, 54) + tag(130, 87, '电流渐增') + tag(222, 47, '稳定值'),
  ac: () => axes(48, 91, 't', 'i') + path('M48 91 Q72 43 96 91 T144 91 T192 91 T240 91 T288 91')
    + dash(48, 67, 288, 67) + tag(198, 62, '峰值示意'),
  transformer: () => rect(119, 52, 87, 76, '#e3e7ea') + rect(137, 68, 51, 44, '#fff')
    + path('M58 71 H116 q24 0 24 4t-24 5t24 5t-24 5t24 5t-24 5t24 5H61', teal)
    + path('M263 77 H206 q-24 0 -24 6t24 6t-24 6t24 6H267', orange)
    + tag(63, 62, '原线圈') + tag(214, 66, '副线圈') + tag(144, 145, '铁芯'),
  transmit: () => rect(32, 72, 67, 40) + rect(227, 72, 67, 40)
    + line(99, 81, 227, 81, orange) + line(99, 103, 227, 103, orange)
    + tag(44, 96, '发送端') + tag(241, 96, '接收端') + tag(132, 72, '输电线 R线'),
  lc: () => path('M64 85H145 M162 85H247V127H188 q-6-25-12 0 q-6-25-12 0 q-6-25-12 0 q-6-25-12 0H64Z', ink)
    + line(145, 62, 145, 106, teal) + line(162, 62, 162, 106, teal) + tag(149, 57, 'C') + tag(160, 145, 'L'),
  sensor: () => path('M53 88 H280 V124 H53 Z', ink) + resistor(111, 88, 'R光')
    + resistor(205, 88, 'R定') + arrow(106, 48, 122, 68, orange) + arrow(126, 48, 142, 68, orange)
    + tag(73, 60, '光') + circle(192, 88) + tag(190, 114, '分压点'),
  particles: () => [[60,75],[103,111],[119,64],[170,124],[211,65],[243,107],[273,78]].map(([x,y]) => circle(x,y,3,teal)).join('')
    + path('M80 101 L125 90 L155 108 L162 66 L203 93 L238 77', orange) + tag(73, 133, '随机轨迹示意'),
  oil: () => `<ellipse cx="167" cy="105" rx="102" ry="30" fill="#e3f2fa" stroke="${ink}" stroke-width="2"/><ellipse cx="169" cy="100" rx="68" ry="16" fill="#f4d597" stroke="${orange}" stroke-width="2"/>`
    + arrow(170, 47, 170, 79, orange) + tag(97, 55, '纯油酸体积 V') + tag(136, 105, '油膜面积 S'),
  piston: () => path('M76 49V131H237V49', ink) + rect(78, 81, 157, 14, '#d9e3e9')
    + line(156, 46, 156, 81, ink) + arrow(172, 48, 172, 74, orange)
    + tag(126, 117, '密闭气体') + tag(181, 62, '活塞'),
  pv: () => axes(49, 127, 'V', 'p') + path('M72 47 Q112 90 163 103 T282 115')
    + circle(92, 64, 4) + circle(198, 108, 4) + tag(104, 61, '状态 1') + tag(207, 99, '状态 2'),
  lattice: () => [51, 77, 103, 129].map(x => [59, 84, 109].map(y => circle(x, y, 5)).join('')).join('')
    + path('M190 58 V127 H270 V58 M191 86 Q230 105 269 86', orange)
    + tag(56, 143, '规则晶格') + tag(191, 143, '弯曲液面'),
  thermal: () => rect(121, 71, 91, 46) + arrow(45, 94, 120, 94, orange)
    + arrow(254, 49, 209, 75) + tag(47, 81, '热量 Q') + tag(231, 66, '外功 W')
    + tag(139, 99, '系统 ΔU'),
  refrigerator: () => rect(35, 84, 68, 38) + rect(232, 84, 68, 38, '#f8e1d6')
    + rect(123, 81, 87, 44, '#ffffff') + arrow(103, 103, 123, 103, orange)
    + arrow(210, 103, 232, 103, orange) + arrow(167, 52, 167, 81)
    + tag(52, 107, '低温处') + tag(244, 107, '高温处') + tag(143, 107, '制冷机') + tag(179, 59, '外界做功'),
  photo: () => rect(59, 110, 207, 21, '#dbe6ee') + arrow(93, 45, 137, 107, orange)
    + arrow(151, 106, 197, 54) + tag(60, 56, 'hν') + tag(204, 59, '电子') + tag(143, 125, '金属表面'),
  levels: () => [49, 70, 110, 129].map(y => line(76, y, 259, y, ink)).join('')
    + arrow(125, 50, 125, 110, orange) + arrow(205, 71, 205, 129, teal) + tag(135, 93, '能量差'),
  binding: () => [ [78,69], [102,114], [126,72], [148,116] ].map(([x,y]) => circle(x, y, 9)).join('')
    + arrow(163, 95, 201, 95, orange) + [[226,86],[244,86],[226,104],[244,104]].map(([x,y]) => circle(x, y, 10)).join('')
    + tag(72, 142, '分离的核子') + tag(207, 142, '结合后的核'),
  decay: () => axes(48, 128, 't', 'N') + path('M48 49 Q80 82 131 88 Q175 103 211 109 T280 119')
    + circle(131, 88, 4) + circle(211, 109, 4) + dash(131, 89, 131, 128) + dash(211, 110, 211, 128)
    + tag(118, 145, 'T₁⁄₂') + tag(192, 145, '2T₁⁄₂'),
};

export function physicsFigure(kind, title, caption) {
  const draw = diagrams[kind];
  if (!draw) throw new Error(`Unknown physics diagram ${kind}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 338 176" role="img" aria-label="${escapeXml(title)}示意图"><title>${escapeXml(title)}</title><rect x="1" y="1" width="336" height="174" rx="8" fill="#f8fbfd" stroke="#dbe4eb"/>${tag(22, 25, title, ink, 13)}${draw()}${tag(22, 165, caption, ink, 10)}</svg>`;
}

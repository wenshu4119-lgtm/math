const ink = '#17243c';
const blue = '#155e9a';
const red = '#ad2328';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const label = (x, y, text, color = ink, size = 21, anchor = 'start') => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${escape(text)}</text>`;
const centered = (x, y, text, color, size) => label(x, y, text, color, size, 'middle');
const line = (x, y, x2, y2, color = ink, width = 3, dash = '') => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const path = (d, color = ink, fill = 'none', width = 3) => `<path d="${d}" stroke="${color}" fill="${fill}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const rect = (x, y, w, h, fill = '#ffffff', color = ink, width = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${color}" stroke-width="${width}"/>`;
const dot = (cx, cy, r = 4, fill = ink) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const circle = (cx, cy, r, fill = '#ffffff', color = ink) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="3"/>`;
function arrow(x, y, x2, y2, color = red) {
  const angle = Math.atan2(y2 - y, x2 - x);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  return line(x, y, x2, y2, color) + path(`M${x2 - 12 * dx + 5 * dy} ${y2 - 12 * dy - 5 * dx} L${x2} ${y2} L${x2 - 12 * dx - 5 * dy} ${y2 - 12 * dy + 5 * dx}`, color);
}

function canvas(title, body, footer = '', height = 365) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="780" height="${height}" viewBox="0 0 780 ${height}" role="img" aria-label="${escape(title)}">${rect(0, 0, 780, height, '#ffffff', '#ffffff', 0)}<g font-family="Microsoft YaHei, SimHei, sans-serif">${label(25, 34, title, ink, 24)}${line(25, 47, 755, 47, '#a7b9cd', 1)}${body}${footer ? label(25, height - 16, footer, blue, 18) : ''}</g></svg>`;
}

function battery(x, y, text) {
  return line(x - 7, y - 18, x - 7, y + 18) + line(x + 7, y - 11, x + 7, y + 11) + label(x - 28, y - 8, '+', red, 16) + centered(x, y + 40, text, ink, 18);
}

function switchAt(x, y, text) {
  return dot(x - 17, y) + dot(x + 17, y) + line(x - 17, y, x + 17, y - 15) + centered(x, y + 37, text, ink, 18);
}

function meter(x, y, symbol) {
  return circle(x, y, 20) + centered(x, y + 7, symbol, ink, 21);
}

function resistance(x, y, text, variable = false) {
  const slider = variable
    ? arrow(x + 34, y - 43, x + 8, y - 12, red) + label(x + 39, y - 39, 'P', red, 19)
    : '';
  return rect(x - 52, y - 12, 104, 24, '#f2f6fa') + centered(x, y + 43, text, ink, 19) + slider;
}

export function series(title, { u, left, right, vOn, aText, vText, footer = '', sensor = false, lamp = false }) {
  const leftX = 247;
  const rightX = 536;
  const y = 280;
  const sliderLead = sensor ? 'M299 280H484' : 'M299 280H372V226H570V237';
  let wires = path('M343 84H62V280H111 M151 280H195 M588 280H725V84H607 M573 84H357') + path(sliderLead);
  const elements = battery(350, 84, u) + switchAt(590, 84, 'S') + meter(131, y, 'A')
    + (lamp ? lampAt(leftX, y, left) : resistance(leftX, y, left)) + resistance(rightX, y, right, !sensor);
  if (vOn) {
    const x = vOn === 'left' ? leftX : rightX;
    const movable = vOn === 'right' && !sensor;
    const lX = movable ? 372 : x - 52;
    const lY = movable ? 226 : y;
    wires += path(`M${lX} ${lY}V179H${x - 20} M${x + 20} 179H${x + 52}V280`) + dot(lX, lY) + dot(x + 52, y) + meter(x, 179, 'V');
    if (vText) wires += centered(x, 151, vText, blue, 18);
  }
  if (aText) wires += centered(130, 247, aText, blue, 18);
  return canvas(title, wires + elements + arrow(62, 155, 62, 202, red), footer, 385);
}

export function parallel(title, { u, first, second, branchSwitch = 'S₂', aText = '', slider = true, footer = '' }) {
  const common = path('M343 84H86V121 M86 161V296 M703 296V84H599 M565 84H357 M86 204H306 M410 204H703 M86 296H225 M554 296H703') + path(slider ? 'M259 296H302V242H536V253' : 'M259 296H450');
  const nodes = dot(86, 204) + dot(703, 204) + dot(86, 296) + dot(703, 296);
  return canvas(title, common + nodes + battery(350, 84, u) + switchAt(582, 84, 'S₁') + switchAt(242, 296, branchSwitch)
    + meter(86, 141, 'A') + label(118, 146, aText, blue, 19) + resistance(358, 204, first)
    + resistance(502, 296, second, slider) + arrow(199, 204, 247, 204, red) + arrow(369, 242, 411, 242, red), footer, 385);
}

export function heatingModes(title, { u, r1, r2, footer = '' }) {
  const smallResistance = (x, y, name) => rect(x - 25, y - 7, 50, 14, '#f2f6fa') + centered(x, y + 38, name, ink, 17);
  let panels = '';
  for (const [i, name] of ['串联', '仅接 R₁', '并联'].entries()) {
    const x = 30 + 248 * i;
    const a = x + 17;
    const b = x + 209;
    const mid = x + 113;
    panels += centered(mid, 77, name, blue);
    panels += path(`M${mid - 7} 122H${a}V280H${b}V122H${mid + 7}`) + battery(mid, 122, u);
    if (i === 0) {
      panels += smallResistance(x + 68, 280, 'R₁') + smallResistance(x + 158, 280, 'R₂');
    } else if (i === 1) {
      panels += smallResistance(mid, 280, 'R₁');
    } else {
      panels += line(a, 213, b, 213) + dot(a, 213) + dot(b, 213) + smallResistance(mid, 213, 'R₁') + smallResistance(mid, 280, 'R₂');
    }
  }
  return canvas(title, panels + label(25, 358, `R₁＝${r1} Ω   R₂＝${r2} Ω`, ink, 18), footer, 405);
}

export function bypass(title, { u, r1, r2, footer = '' }) {
  const loop = path('M343 84H62V263H198 M302 263H491 M595 263H728V84H607 M573 84H357 M491 263V170H521 M555 170H595V263');
  return canvas(title, loop + battery(350, 84, u) + switchAt(590, 84, 'S₁') + switchAt(538, 170, 'S₂')
    + dot(491, 263) + dot(595, 263) + resistance(250, 263, `R₁＝${r1} Ω`)
    + resistance(543, 263, `R₂＝${r2} Ω`) + arrow(62, 146, 62, 200, red), footer, 355);
}

function vessel(x, bottom, fluidY, width = 247) {
  const top = bottom - 156;
  return rect(x + 1, fluidY, width - 2, bottom - fluidY - 1, '#deeffa', '#deeffa', 0)
    + path(`M${x} ${top}V${bottom}H${x + width}V${top}`)
    + line(x + 2, fluidY, x + width - 2, fluidY, blue, 2);
}

function body(x, y, w, h, name) {
  return rect(x, y, w, h, '#fff1d7') + centered(x + w / 2, y + h / 2 + 7, name, ink, 19);
}

function forces(x, y, { tension = '', buoyancy = 'F浮', weight = 'G', normal = '' } = {}) {
  let diagram = buoyancy ? arrow(x - 34, y + 3, x - 34, y - 48, blue) + label(x - 77, y - 50, buoyancy, blue, 19) : '';
  diagram += arrow(x + 25, y + 3, x + 25, y + 51, red) + label(x + 34, y + 54, weight, red, 19);
  if (tension) diagram += arrow(x + 34, y + 3, x + 34, y - 47, red) + label(x + 43, y - 45, tension, red, 19);
  if (normal) diagram += arrow(x - 23, y + 37, x - 23, y + 7, red) + label(x - 49, y + 52, normal, red, 19);
  return diagram;
}

export function solidFigures(title, { titleLeft, titleRight, left, right, footer = '', orientation = 'cut', level, stacked = false }) {
  const captions = centered(205, 94, titleLeft, blue) + centered(580, 94, titleRight, blue);
  const lower = stacked ? body(121, 211, 168, 66, '余块') + body(165, 171, 80, 40, '砝码') : body(121, 180, 168, 97, '原柱体');
  const leftBody = lower + arrow(205, 122, 205, 161, red) + centered(205, 116, 'G', red, 18)
    + line(68, 278, 339, 278) + label(84, 312, left, ink, 18);
  let rightBody;
  if (orientation === 'liquid') {
    rightBody = vessel(455, 278, 185) + line(455, 200, 702, 200, blue, 2, '6,4')
      + line(578, 138, 578, 222) + line(543, 138, 613, 138) + body(540, 222, 77, 46, '切块') + forces(578, 241, { tension: 'T' }) + label(448, 337, right, ink, 18);
  } else if (orientation === 'stack') {
    rightBody = body(490, 215, 176, 62, '下层') + body(536, 152, 84, 63, '上层')
      + arrow(578, 105, 578, 146, red) + centered(578, 129, 'G', red, 18) + line(434, 278, 720, 278) + label(448, 312, right, ink, 18);
  } else {
    rightBody = body(543, level ?? 178, 79, 277 - (level ?? 178), '余块')
      + line(491, 278, 712, 278) + line(453, 210, 529, 210, blue, 2, '5,4')
      + arrow(583, 119, 583, 173, red) + centered(583, 115, 'G', red, 18) + label(449, 312, right, ink, 18);
  }
  return canvas(title, captions + leftBody + rightBody, footer, orientation === 'liquid' ? 398 : 370);
}

export function waterComparison(title, { left, right, leftTag, rightTag, operation = '两液称重', leftFloating = false, rightFloating = false,
  leftPartial = false, rightPartial = false, airLeft = false, overflow = false, footer = '' }) {
  const draw = (x, y, titleText, caption, {floating, partial, air, leftPanel}) => {
    const mid = x + 120;
    const ybody = air ? 111 : floating ? y - (leftPanel ? 28 : 12) : partial ? y - 21 : y + 22;
    const hang = floating ? '' : line(mid, 105, mid, ybody) + line(mid - 26, 105, mid + 26, 105);
    const spill = overflow ? path(`M${x+245} ${y}h23v11`, blue)
      + path(`M${x+254} 246v47h28v-47`, blue) + arrow(x+268,y+20,x+268,239,blue) : '';
    return centered(mid, 87, titleText, blue) + vessel(x, 306, y, 245) + hang + spill
      + body(mid - 35, ybody, 70, 43, floating ? '浮盒' : '物块')
      + forces(mid, ybody + 21, { tension: floating ? '' : 'T', buoyancy: air ? '' : 'F浮' })
      + centered(mid, 335, caption, ink, 18);
  };
  const sameTank = airLeft || leftFloating && rightFloating;
  return canvas(title,
    draw(67, 177, leftTag, left, {floating:leftFloating, partial:leftPartial, air:airLeft, leftPanel:true})
    + draw(453, sameTank ? 163 : 194, rightTag, right, {floating:rightFloating, partial:rightPartial}), footer || operation, 383);
}

function lampAt(x,y,name) {
  return line(x-52,y,x-20,y) + line(x+20,y,x+52,y) + circle(x,y,20,'#fff1d7')
    + line(x-11,y-11,x+11,y+11) + line(x+11,y-11,x-11,y+11) + centered(x,y+43,name,ink,19);
}

export function pulley(title, { n, weight, waterTag = '', ropeTag, footer, submerged = false }) {
  let diagram = submerged ? vessel(84, 405, 282, 402) : '';
  diagram += line(167, 71, 490, 71);
  if (n === 2) {
    diagram += line(350,71,350,87) + circle(350,115,28,'#eaf2f9') + dot(350,115)
      + circle(294,207,28,'#eaf2f9') + dot(294,207) + line(294,235,294,309)
      + path('M266 71V207A28 28 0 0 0 322 207V115A28 28 0 0 1 378 115V224')
      + dot(266,71) + arrow(378,202,378,232);
  } else {
    diagram += line(322,71,322,80) + circle(322,112,32,'#eaf2f9') + dot(322,112)
      + circle(386,214,32,'#eaf2f9') + dot(386,214) + line(386,246,386,309)
      + line(290,250,386,250) + dot(290,250)
      + path('M290 250V112A32 32 0 0 1 354 112V214A32 32 0 0 0 418 214V119')
      + arrow(418,137,418,111);
  }
  const center = n === 2 ? 294 : 386;
  diagram += body(center-47,309,94,45,'重物')
    + label(516,114,ropeTag,blue) + label(516,155,`承重绳段 n＝${n}`)
    + label(516,191,weight) + (waterTag ? label(91,272,waterTag,blue,18) : '');
  if (submerged) diagram += forces(center,330,{tension:'T'});
  else diagram += arrow(center,352,center,388,red) + label(center+13,387,'G',red,18);
  return canvas(title, diagram, footer, 445);
}

export function lever(title, { arms, rightTag, leftTag, footer, immersed = true, extra = '', connected = '', partial = false, resting = false }) {
  const leftX = 155;
  const pivotX = 377;
  const rightX = 582;
  const y = 145;
  const liquid = partial || resting ? 260 : 228;
  let diagram = path(`M${pivotX} ${y}L${pivotX - 34} 196H${pivotX + 34}Z`, ink,'#def0f8')
    + line(77,y,682,y) + dot(leftX,y) + dot(pivotX,y) + dot(rightX,y)
    + centered(pivotX,128,'O',ink,21) + centered(265,128,arms[0],blue) + centered(480,128,arms[1],blue)
    + centered(598,207,rightTag,red,18);
  if (connected) diagram += rect(502,72,160,30,'#f2f6fa') + centered(582,94,connected,ink,18) + arrow(rightX,103,rightX,140);
  else diagram += arrow(rightX,y,rightX,184);
  if (immersed) diagram += vessel(47,346,liquid,255) + line(49,liquid-14,300,liquid-14,blue,2,'5,4')
    + line(leftX,y,leftX,236) + body(leftX-34,236,69,56,'物体') + forces(leftX,264,{tension:'T',normal:resting?'N':''});
  else diagram += line(leftX,y,leftX,228) + body(leftX-34,228,69,50,'载荷') + arrow(leftX,256,leftX,316,red) + label(leftX+18,315,'G',red,19);
  if (resting) diagram += path(`M${leftX-8} 293V344H${leftX+8}V293`, ink, '#eaf2f9');
  diagram += label(65,377,leftTag,ink,18) + label(439,300,extra,blue,18);
  return canvas(title, diagram, footer, 421);
}

export function experimentalHeating(title, {r1, r2, i1, high, footer}) {
  const y = 231;
  const draw = (x, name, r, level) => {
    const mid = x + 101;
    const bulb = rect(x, 150, 202, 126, '#f9fcff') + centered(mid, 181, name, blue, 18);
    const gasTube = path(`M${mid} 150V114H${x + 217}V237Q${x + 237} 270 ${x + 257} 237V181`, blue);
    const water = path(`M${x + 217} ${212 + level}V237Q${x + 237} 269 ${x + 257} 237V${212 - level}`, '#0080b1', 'none', 5);
    const leads = path(`M${x - 19} ${y}H${mid - 52} M${mid + 52} ${y}H${x + 177}V314`);
    return bulb + gasTube + water + leads + resistance(mid, y, `${r} Ω`) + centered(x + 237, 295, 'U 形管', blue, 17);
  };
  const leads = path('M343 67H25V231H24 M357 67H739V314H588 M220 314H392V231');
  return canvas(title, leads + battery(350, 67, '电源') + draw(43, '左密闭空气盒', r1, 7) + draw(411, '右密闭空气盒', r2, 14)
    + label(301, 344, `I₁＝${i1} A → I₂＝${high} A`, red, 18), footer, 385);
}

export function inclinedMotor(title, {height, slopeLen, load, pull, footer}) {
  const board=path('M84 305H658V108Z',ink,'#e8f2f9');
  const cart=path('M322 223l85-29l17 45l-86 29Z',ink,'#fff1d7') + centered(368,231,'载荷',ink,18);
  const forceDiagram=arrow(374,225,374,310,red) + label(378,326,'G',red,19)
    + arrow(374,225,341,142,blue)+label(313,143,'N',blue,19)
    + arrow(374,225,511,178,red)+label(504,165,`F牵＝${pull} N`,red,18)
    + arrow(374,225,270,261,red)+label(248,263,'f',red,19);
  return canvas(title, board + cart + forceDiagram
    + label(679,209,`${height} m`,blue,18)+label(105,332,`坡长 ${slopeLen} m；质量 ${load} kg`,ink,18), footer, 376);
}

export function pumpApparatus(title,{height,wire,u,current,footer}) {
  const linePower=path('M176 111H271V211H370 M176 156H232V260H370');
  const tanks=vessel(59,344,295,167)+vessel(559,222,168,155);
  const pipes=path('M170 322H315V260H374 M467 211H530V136H620V158',blue,'none',5)
    + arrow(253,322,291,322,blue)+arrow(530,181,530,147,blue);
  const electrical=rect(69,91,107,85,'#f7fafc')+centered(122,127,`${u} V`,ink,18)+centered(122,152,`${current} A`,blue,17)
    + label(280,163,`导线 ${wire} Ω`,ink,18)
    + rect(376,199,90,75,'#fff1d7')+centered(421,245,'水泵',ink,19);
  const levels=arrow(735,285,735,170,red) + label(642,268,`高差 ${height} m`,red,17);
  return canvas(title,tanks + pipes + linePower + electrical + levels,footer,388);
}

export function energyFlow(title, { names, details, notes = [], footer = '' }) {
  let diagram = names.map((name, index) => {
    const x = 27 + 252 * index;
    const highlight = index === 1 ? '#e8f2f9' : '#fff8e9';
    return rect(x, 113, 218, 91, highlight) + centered(x + 109, 151, name, ink)
      + centered(x + 109, 182, details[index], blue, 17)
      + (index < 2 ? arrow(x + 220, 157, x + 244, 157, red) : '');
  }).join('');
  if (notes.length) {
    diagram += line(96, 273, 681, 273, blue, 2);
    diagram += notes.map((note, index) => {
      const xx = [96, 388, 681][index];
      return dot(xx, 273, 6, blue) + centered(xx, 307, note, ink, 17);
    }).join('');
  }
  return canvas(title, diagram, footer, 365);
}

export function graph(title, { xMax, yMax, xName, yName, traces, footer = '' }) {
  const x = v => 97 + 587 * v / xMax;
  const y = v => 275 - 158 * v / yMax;
  let drawing = arrow(97, 275, 718, 275, ink) + arrow(97, 275, 97, 77, ink)
    + label(87, 301, '0', ink, 17) + label(533, 327, xName, ink, 18) + label(104, 88, yName, ink, 18);
  for (const trace of traces) {
    const color = trace.color ?? blue;
    for (const [index, point] of trace.points.entries()) {
      const [xx, yy, caption, dx = 12, dy = -13] = point;
      if (index > 0) {
        const [px, py] = trace.points[index - 1];
        drawing += line(x(px), y(py), x(xx), y(yy), color, 3, trace.dash ?? '');
      }
      if (caption) {
        drawing += dot(x(xx), y(yy), 4, color) + label(x(xx) + dx, y(yy) + dy, caption, color, 16);
      }
    }
  }
  return canvas(title, drawing, footer, 376);
}

export function grid(title, { headers, rows, footer = '' }) {
  const left = 28;
  const columns = headers.length;
  const cellw = 720 / columns;
  const rowh = 41;
  let drawing = rect(left, 75, 720, rowh, '#ddecf7', blue);
  const attachCells = (content, y) => content.map((cell, i) => centered(left + (i + 0.5) * cellw, y, cell, ink, 18)).join('');
  drawing += attachCells(headers, 102);
  for (const [index, row] of rows.entries()) {
    const y = 116 + index * rowh;
    drawing += rect(left, y, 720, rowh, index % 2 === 0 ? '#ffffff' : '#f5f8fc', '#65798e', 1);
    drawing += attachCells(row, y + 26);
  }
  for (let i = 1; i < columns; i++) {
    drawing += line(left + i * cellw, 75, left + i * cellw, 116 + rows.length * rowh, '#65798e', 1);
  }
  return canvas(title, drawing, footer, 162 + rows.length * rowh);
}


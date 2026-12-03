const ink = '#17283b';
const blue = '#166a9c';
const red = '#a53330';
const teal = '#087663';
const esc = value => String(value).replace(/[&<>"']/g, mark => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[mark]));
const text = (x, y, label, fill = ink, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}">${esc(label)}</text>`;
const path = (d, color = ink, dash = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="2" fill="none"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const line = (x, y, endX, endY, color) => path(`M${x} ${y}L${endX} ${endY}`, color);
const dot = (x, y, fill = ink, radius = 4) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>`;
const circle = (x, y, radius, color = ink) =>
  `<circle cx="${x}" cy="${y}" r="${radius}" stroke="${color}" stroke-width="2" fill="none"/>`;
const box = (x, y, width, height, color = ink) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" stroke="${color}" stroke-width="2" fill="#f7fafc"/>`;
const arrow = (x, y, endX, endY, label, color = blue, labelX = endX, labelY = endY - 8, anchor = 'middle') => {
  const angle = Math.atan2(endY - y, endX - x);
  const backX = endX - 9 * Math.cos(angle);
  const backY = endY - 9 * Math.sin(angle);
  const wingX = 4 * Math.sin(angle);
  const wingY = 4 * Math.cos(angle);
  return `${line(x,y,endX,endY,color)}<polygon fill="${color}" points="${endX},${endY} ${backX+wingX},${backY-wingY} ${backX-wingX},${backY+wingY}"/>${label ? text(labelX,labelY,label,color,anchor) : ''}`;
};

export function svgFigure(alt, drawing) {
  const escaped = esc(alt);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 200" role="img" aria-label="${escaped}"><title>${escaped}</title><rect width="480" height="200" fill="#fff"/><g font-family="sans-serif" font-size="14">${drawing}</g></svg>`;
}

export function track(points, labels, caption) {
  return arrow(37,103,449,103,'x',ink,451,94) + points.map((x, i) =>
    `${dot(x,103,i === 0 ? red : blue,5)}${text(x,i % 2 ? 137 : 83,labels[i])}`).join('') + text(240,180,caption,teal);
}

export function graph(yAxis, xAxis, points, labels, caption) {
  const zero = yAxis === 'v' && points.some(([,y]) => y > 122) ? 122 : 154;
  return arrow(54,zero,441,zero,xAxis,ink,446,zero-8) + arrow(54,160,54,22,yAxis,ink,42,24) +
    path(`M${points.map(([x,y]) => `${x} ${y}`).join('L')}`,blue) + points.map(([x,y],i) =>
      `${dot(x,y,blue)}${text(x+8,y===zero ? y+20 : y-9,labels[i],ink,'start')}`).join('') + text(240,185,caption,teal);
}

const vectors = {
  left:[165,100,156,93,'end'], right:[315,100,324,93,'start'], up:[240,29,255,35,'start'], down:[240,152,254,151,'start'],
  upperRight:[323,49,329,41,'start'], upperLeft:[176,26,170,32,'end'], lowerLeft:[161,146,153,149,'end'], lowerRight:[321,146,329,151,'start']
};

export function forceDiagram(forces, caption, setup = 'flat') {
  const base = setup === 'slope' ? path('M116 154L364 83M121 160L369 89','#c8d1da') :
    setup === 'flat' ? path('M143 118H337M152 123H326','#c8d1da') : '';
  const inclinedVectors = {
    upperLeft:[218,24,211,30,'end'], upperRight:[321,77,329,72,'start'], lowerLeft:[157,124,151,130,'end']
  };
  const body = box(222,83,36,34);
  return base + (setup === 'slope' ? `<g transform="rotate(-16 240 100)">${body}</g>` : body) + dot(240,100) + forces.map(([direction,label],i) => {
    const [x,y,lx,ly,anchor] = setup === 'slope' ? (inclinedVectors[direction] || vectors[direction]) : vectors[direction];
    return arrow(240,100,x,y,label,i % 2 ? red : blue,lx,ly,anchor);
  }).join('') + text(240,183,caption,teal);
}

export function projectile(labels, caption) {
  const [first, second, third] = labels;
  return path('M64 57H422M64 57V147H422','#c8d1da','5 4') + path('M64 57Q240 57 387 147',blue) +
    dot(64,57,blue,5) + dot(240,80,blue) + dot(387,147,blue,5) +
    arrow(64,57,149,57,first,blue,107,43) + arrow(240,80,240,138,second,red,250,125,'start') +
    text(394,134,third,ink,'start') + text(240,182,caption,teal);
}

export function circleMotion(radial, tangent, caption, outer = false) {
  return circle(210,96,53,'#a8bbc9') + (outer ? circle(210,96,75,'#c8d1da') + dot(285,96,teal) : '') +
    dot(210,96,ink,5) + dot(263,96,blue,5) + arrow(260,96,216,96,radial,red,239,85) +
    (tangent ? arrow(263,96,263,35,tangent,blue,272,31,'start') : '') + text(240,184,caption,teal);
}

export function riverMotion(caption) {
  return path('M65 33H415M65 151H415','#a8bbc9') + path('M144 143H290V54','#a8bbc9','5 4') +
    arrow(144,143,144,56,'相对水',blue,132,72,'end') + arrow(144,143,288,143,'水流',red,294,135,'start') +
    arrow(144,143,287,58,'相对岸',teal,297,55,'start') + text(240,184,caption,teal);
}

export function radialPair(first, second, caption, force = '引力') {
  return line(92,99,395,99,'#c8d1da') + dot(93,99,ink,14) + text(93,135,first) + dot(384,99,blue,9) + text(384,135,second) +
    arrow(110,99,184,99,force,red) + arrow(372,99,294,99,force,red) + text(240,184,caption,teal);
}

export function contactPair(first, second, caption) {
  return box(193,81,47,38,ink) + box(240,73,47,54,ink) + text(215,147,first) + text(267,147,second) +
    arrow(230,94,133,94,'墙对手',red) + arrow(250,106,347,106,'手对墙',blue) + text(240,184,caption,teal);
}

export function equalAreas(caption) {
  return `<ellipse cx="242" cy="91" rx="154" ry="60" stroke="#a8bbc9" stroke-width="2" fill="none"/>` +
    '<path d="M100 68A154 60 0 0 0 91 103L105 91Z" fill="#079b82" opacity=".42"/>' +
    '<path d="M393 88A154 60 0 0 1 393 94L105 91Z" fill="#166a9c" opacity=".42"/>' +
    dot(105,91,red,5) + text(114,120,'太阳',red,'start') + text(93,63,'近日点',teal) + text(393,75,'远日点',blue) + text(240,183,caption,teal);
}

export function energyPath(from, to, caption, direction = 'down') {
  const startY = direction === 'down' ? 58 : 119;
  const endY = direction === 'up' ? 58 : 119;
  return path(`M63 ${startY}H113L359 ${endY}H423`,'#a8bbc9') + dot(113,startY,blue,5) + dot(359,endY,red,5) +
    text(113,startY-18,from) + text(359,endY-13,to) + arrow(128,startY+13,341,endY+13,'',teal) + text(240,182,caption,teal);
}

export function extension(oldLength, newLength, caption) {
  const coil = (x,y,end) => path(`M${x} ${y}h19${Array.from({length:8},(_,i)=>`l${(end-x-38)/8} ${i%2? -10:10}`).join('')}h19`,blue);
  return path('M103 37V152M96 39V150','#a8bbc9') + coil(103,62,253) + coil(103,118,320) +
    dot(253,62,blue) + dot(320,118,blue) + text(269,65,oldLength,ink,'start') + text(335,120,newLength,ink,'start') +
    text(240,182,caption,teal);
}

function component(kind, x, y, label, color = ink) {
  if (kind === 'A' || kind === 'V') return circle(x,y,13,color) + text(x,y+5,kind,color) + (label ? text(x,y-21,label,color) : '');
  if (kind === 'M' || kind === 'lamp') return line(x-25,y,x-13,y,color) + line(x+13,y,x+25,y,color) + circle(x,y,13,color) +
    (kind === 'M' ? text(x,y+5,'M',color) : path(`M${x-8} ${y-8}l16 16m0 -16l-16 16`,color)) + text(x,y-21,label,color);
  if (kind === 'open') return dot(x-16,y,color,3) + dot(x+16,y,color,3) + line(x-16,y,x+11,y-14,color) + text(x,y-20,label,color);
  const shape = box(x-25,y-8,50,16,color);
  return shape + (kind === 'variable' ? arrow(x-26,y+16,x+19,y-15,'',color) : '') + text(x,y-15,label,color);
}

const battery = (x,y,label) => line(x-7,y-13,x-7,y+13,ink) + line(x+7,y-8,x+7,y+8,ink) + text(x,y+28,label);

export function series(left, right, source, caption, leftKind = 'R') {
  if (!right) {
    return path('M112 54H215M265 54H368V127H247M233 127H112V54') +
      component(leftKind,240,54,left,blue) + battery(240,127,source) + text(240,185,caption,teal);
  }
  return path('M112 54H180M230 54H273M323 54H368V127H247M233 127H112V54') +
    component(leftKind,205,54,left,blue) + component('R',298,54,right,blue) + battery(240,127,source) + text(240,185,caption,teal);
}

export function parallel(top, middle, source, caption, open = false) {
  return path(`M111 47H${open?224:215}M${open?256:265} 47H369V142H247M233 142H111V47M111 93H215M265 93H369`) +
    component(open?'open':'R',240,47,top,blue) + component(open?'lamp':'R',240,93,middle,blue) + dot(111,93) + dot(369,93) +
    battery(240,142,source) + text(240,190,caption,teal);
}

export function resistanceMeasurement(resistor, caption, variable = false) {
  const upperWire = variable ? 'M110 56H141M167 56H193M243 56H261M311 56H371' : 'M110 56H141M167 56H261M311 56H371';
  return path(`${upperWire}M371 56V145H247M233 145H110V56M251 56V103H273M299 103H326V56`) +
    component('A',154,56,'',blue) + (variable ? component('variable',218,56,'滑动变阻器',blue) : '') + component('R',286,56,resistor,blue) +
    component('V',286,103,'',red) + dot(251,56) + dot(326,56) + battery(240,145,'低压直流电源') + text(240,191,caption,teal);
}

export function linearMeter(scaleLabels, caption) {
  return path('M103 115H377M103 115V100M172 115V100M240 115V100M309 115V100M377 115V100') +
    scaleLabels.map(([x,label]) => text(x,140,label)).join('') + arrow(240,68,240,107,'指针',red,240,56) + text(240,182,caption,teal);
}

export function caliper(caption) {
  return path('M80 88H400M130 109H330','#a8bbc9') +
    [0,1,2,3,4,5].map((_,i)=>line(105+46*i,88,105+46*i,66)).join('') +
    [0,1,2,3,4,5].map((_,i)=>line(117+43*i,110,117+43*i,i===4?132:125,i===4?red:ink)).join('') +
    text(105,59,'2 mm',blue) + text(151,59,'3 mm',blue) + text(117,146,'0',blue) + text(289,148,'第 4 格',red) +
    text(240,182,caption,teal);
}

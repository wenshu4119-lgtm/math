const escapeXml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
export const n = x => Number(x.toFixed(4)).toString();
export const point = (x, y) => '（' + n(x) + '，' + n(y) + '）';

const palette = { navy: '#12324c', blue: '#075985', amber: '#a33d06', line: '#64748b', light: '#eaf3f9', grid: '#cbd5e1', green: '#166534' };
const t = (x, y, value, attrs = '') => '<text x="'+x+'" y="'+y+'" '+attrs+'>'+escapeXml(value)+'</text>';
const line = (x1, y1, x2, y2, attr = '') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attr+'/>';
function wrap(title, body, height = 470) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 '+height+'" width="900" height="'+height+'" role="img" aria-label="'+escapeXml(title)+'"><title>'+escapeXml(title)+'</title><rect x="0" y="0" width="900" height="'+height+'" fill="#ffffff"/><g font-family="Microsoft YaHei, PingFang SC, sans-serif" fill="'+palette.navy+'" font-size="18">'+t(450,42,title,'text-anchor="middle" font-size="24" font-weight="700"')+body+'</g></svg>';
}

export function chart(title, xLabel, yLabel, series, options = {}) {
  const xMax = options.xMax ?? Math.max(...series.flatMap(s => s.points.map(q => q[0])));
  const yMax = options.yMax ?? Math.max(...series.flatMap(s => s.points.map(q => q[1])));
  const X = x => Math.round(122 + x / xMax * 644);
  const Y = y => Math.round(373 - y / yMax * 260);
  let body = t(113, 84, yLabel, 'font-size="17"') + t(808, 452, xLabel, 'text-anchor="end" font-size="17"');
  for (let i = 1; i <= 4; i++) {
    const level = yMax*i/4;
    body += line(122,Y(level),768,Y(level),'stroke="'+palette.grid+'" stroke-width="1"');
    body += t(108,Y(level)+5,n(level),'text-anchor="end" font-size="15"');
  }
  body += '<path d="M122 89 l-6 12 h12 Z M795 373 l-12 -6 v12 Z" fill="'+palette.navy+'"/>';
  body += line(122,373,122,96,'stroke="'+palette.navy+'" stroke-width="2.4"');
  body += line(122,373,790,373,'stroke="'+palette.navy+'" stroke-width="2.4"') + t(104,397,'0','text-anchor="middle"');
  const ticks = [...new Set(options.ticks ?? series.flatMap(s => s.points.map(q => q[0])).filter(x => x > 0))].sort((a,b) => a-b);
  ticks.forEach((x,i) => {
    body += line(X(x),373,X(x),379,'stroke="'+palette.navy+'" stroke-width="2"');
    body += t(X(x), i%2 ? 418 : 397, n(x), 'text-anchor="middle" font-size="16"');
  });
  series.forEach(({points, label}, index) => {
    const color = [palette.blue, palette.amber, palette.green][index];
    const legendX = 145 + index * 250;
    body += line(legendX, 484, legendX+30,484,'stroke="'+color+'" stroke-width="4"');
    body += t(legendX+40,490,label,'font-size="16"');
    body += '<polyline points="'+points.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="4" stroke-linejoin="round"/>';
    for (const [x,y,label,verticalOffset] of points) {
      body += '<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.4" fill="'+color+'"/>';
      if (label) body += t(X(x)+(x===0?12:0),Y(y)+(verticalOffset ?? (index%2 ? 25 : -13)),label, 'text-anchor="'+(x===0?'start':'middle')+'" font-size="16" fill="'+color+'"');
    }
  });
  return wrap(title,body,512);
}

export function flow(title, boxes, foot = []) {
  const width = 222;
  const edge = [67,339,611];
  const rows = Math.ceil(boxes.length/3);
  const Y = i=>85+106*Math.floor(i/3);
  const X = i=>edge[Math.floor(i/3)%2===0 ? i%3 : 2-i%3];
  let body = '';
  for (let i=0; i<boxes.length; i++) {
    const x=X(i), y=Y(i);
    body += '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="73" rx="7" fill="'+palette.light+'" stroke="'+palette.blue+'" stroke-width="2"/>';
    for(let j=0;j<boxes[i].length;j++) {
      body += t(x+width/2, y+(boxes[i].length===1 ? 42 : 29+25*j), boxes[i][j], 'text-anchor="middle" font-size="'+(j===0?'19" font-weight="700':'16')+'"');
    }
    if(i===boxes.length-1) continue;
    const x2=X(i+1), y2=Y(i+1);
    if(y===y2) {
      const from=x<x2 ? x+width+4 : x-4, to=x<x2 ? x2-7 : x2+width+7;
      body += line(from,y+36,to,y+36,'stroke="'+palette.navy+'" stroke-width="2.6"');
      body += '<path d="M'+to+' '+(y+36)+' l'+(x<x2 ? '-8':'8')+' -5 v10 Z" fill="'+palette.navy+'"/>';
    } else {
      const mid=x+width/2;
      body += line(mid,y+76,mid,y2-8,'stroke="'+palette.navy+'" stroke-width="2.6"');
      body += '<path d="M'+mid+' '+(y2-5)+' l-5 -8 h10 Z" fill="'+palette.navy+'"/>';
    }
  }
  for(let j=0;j<foot.length;j++) {
    body += t(450, 83+rows*106+j*28, foot[j], 'text-anchor="middle" font-size="16"');
  }
  return wrap(title,body,Math.max(245,117+rows*106+foot.length*23));
}

export function matrix(title, columnNames, records, foot = '') {
  const x0 = 85;
  const cellW = 730 / columnNames.length;
  const H=105+48*(records.length+2)+(foot?40:0);
  let body='';
  for (const [rowIndex, row] of [columnNames,...records].entries()) {
    const y=76+rowIndex*48;
    body += '<rect x="'+x0+'" y="'+y+'" width="730" height="48" fill="'+(rowIndex===0 ? palette.light : '#ffffff')+'" stroke="'+palette.line+'"/>';
    row.forEach((cell,j)=>{
      if (j) body+=line(x0+cellW*j,y,x0+cellW*j,y+48,'stroke="'+palette.line+'"');
      body += t(x0+cellW*(j+.5),y+30,cell,'text-anchor="middle" font-size="17"'+(rowIndex===0?' font-weight="700"':''));
    });
  }
  if (foot) body += t(450,126+48*records.length+33,foot,'text-anchor="middle" font-size="17"');
  return wrap(title,body,H);
}

export function gasRig(title, source, wash, outcome) {
  const stroke='stroke="'+palette.blue+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  let b='<path d="M168 122v77L107 298q-9 25 18 25h144q23 0 13-25l-61-99v-77" fill="#f5fbff" '+stroke+'/>';
  b+='<path d="M125 294h139l12 20H115 Z" fill="#ddeafb"/>';
  b+='<rect x="157" y="113" width="75" height="19" rx="3" fill="#35566e"/>';
  b+='<path d="M192 113v-22h182v169" fill="none" '+stroke+'/>';
  b+='<path d="M345 200v116h138V200" fill="#eaf3f9" '+stroke+'/>';
  b+='<path d="M345 261h138" '+stroke+'/><rect x="334" y="192" width="160" height="15" rx="3" fill="#35566e"/>';
  b+='<path d="M458 226v-73h247v64" fill="none" '+stroke+'/>';
  b+='<path d="M635 211h131l10 20v67l-10 18H635l-10-18v-67 Z" fill="#f5fbff" '+stroke+'/>';
  b+='<path d="M654 176h97v15h-97 Z M755 165l23 15-23 15 Z" fill="'+palette.navy+'"/>';
  b+=t(180,359,source,'text-anchor="middle"');
  b+=t(414,359,wash,'text-anchor="middle"');
  b+=t(700,359,outcome,'text-anchor="middle"');
  return wrap(title,b,395);
}

export function eq(reactants, products, condition = '常温', marks = {}) {
  const rendered = products.split(' + ').map(value => value+(marks[value.replace(/^\d+/, '')] ?? '')).join(' + ');
  return { reactants, products, condition, marks, display: reactants+' →（'+condition+'） '+rendered };
}

const A = eq;
export const E = {
  neutral: A('NaOH + HCl','NaCl + H2O'),
  carbon1: A('Na2CO3 + HCl','NaCl + NaHCO3'),
  carbon2: A('NaHCO3 + HCl','NaCl + H2O + CO2','常温',{CO2:'↑'}),
  carbAcid: A('Na2CO3 + 2HCl','2NaCl + H2O + CO2','常温',{CO2:'↑'}),
  caAcid: A('CaCO3 + 2HCl','CaCl2 + H2O + CO2','常温',{CO2:'↑'}),
  mgOH: A('MgCl2 + 2NaOH','Mg(OH)2 + 2NaCl','常温',{'Mg(OH)2':'↓'}),
  mgAcid: A('Mg(OH)2 + 2HCl','MgCl2 + 2H2O'),
  zh: A('Zn + 2HCl','ZnCl2 + H2','常温',{H2:'↑'}),
  fh: A('Fe + 2HCl','FeCl2 + H2','常温',{H2:'↑'}),
  mh: A('Mg + 2HCl','MgCl2 + H2','常温',{H2:'↑'}),
  feAg: A('Fe + 2AgNO3','Fe(NO3)2 + 2Ag'),
  feCu: A('Fe + Cu(NO3)2','Fe(NO3)2 + Cu'),
  znCu: A('Zn + CuSO4','ZnSO4 + Cu'),
  znFe: A('Zn + FeSO4','ZnSO4 + Fe'),
  baS: A('BaCl2 + Na2SO4','BaSO4 + 2NaCl','常温',{BaSO4:'↓'}),
  baC: A('BaCl2 + Na2CO3','BaCO3 + 2NaCl','常温',{BaCO3:'↓'}),
  baAcid: A('BaCO3 + 2HCl','BaCl2 + H2O + CO2','常温',{CO2:'↑'}),
  caC: A('CaCl2 + Na2CO3','CaCO3 + 2NaCl','常温',{CaCO3:'↓'}),
  lime: A('Ca(OH)2 + CO2','CaCO3 + H2O','常温',{CaCO3:'↓'}),
  extraCO2: A('CaCO3 + CO2 + H2O','Ca(HCO3)2'),
  heatBic: A('2NaHCO3','Na2CO3 + H2O + CO2','△',{CO2:'↑'}),
  calcine: A('CaCO3','CaO + CO2','高温',{CO2:'↑'}),
  hydration: A('CaO + H2O','Ca(OH)2'),
  cuHeat: A('2Cu + O2','2CuO','△'),
  cuOAcid: A('CuO + H2SO4','CuSO4 + H2O'),
  cuSO4OH: A('CuSO4 + 2NaOH','Cu(OH)2 + Na2SO4','常温',{'Cu(OH)2':'↓'}),
  cuOHHeat: A('Cu(OH)2','CuO + H2O','△'),
  agNaCl: A('AgNO3 + NaCl','AgCl + NaNO3','常温',{AgCl:'↓'}),
  agCaCl: A('2AgNO3 + CaCl2','2AgCl + Ca(NO3)2','常温',{AgCl:'↓'}),
  cuClOH: A('CuCl2 + 2NaOH','Cu(OH)2 + 2NaCl','常温',{'Cu(OH)2':'↓'}),
  cuHcl: A('Cu(OH)2 + 2HCl','CuCl2 + 2H2O'),
};

export function stages(s1, s2, s3, s4, equations) {
  return '【① 突破口锁定】'+s1+'\n【② 推断链或流程拆解】'+s2+
    '\n【③ 方程式与精算】'+equations.map(e=>e.display).join('；')+'。'+s3+
    '\n【④ 采分话术】'+s4;
}

const place = ['武昌', '汉阳', '汉口', '洪山', '青山'];
export const setting = i => place[i]+'的化学兴趣小组';


import { JUNIOR_MATH_PEP_NODES, JUNIOR_RELATED_KNOWLEDGE_LABEL, normalizeJuniorRelatedKnowledge } from './junior-math-catalog.mjs';
import { findManualNodeById } from './manual-catalog.mjs';
import { parseJuniorStudy } from './junior-study.mjs';

const GEOMETRY_CHAPTERS = new Set([4, 5, 7, 11, 12, 13, 17, 18, 23, 24, 27, 28, 29]);
const HOLLOW_PHRASE_RE = /^(?:先读清题目条件|先审题干|识别题中给出的数量或位置条件|读清题目所问与条件范围|列出已知关系后再计算|结果要符合原条件|条件、定义和所求均已明确时|从所求出发，倒查题目给出的条件|把目标量与已知之间的关系对应起来|把每条符号关系对照标注图核对|把条件转成可检验的关系|写出关键变形及结果|用原条件检验并给出完整结论)/;
const HOLLOW_FRAGMENT_RE = /(?:先读清题目条件，再判断是否允许使用[^。；\n]*。?|列出已知关系后再计算。?|结果要符合原条件，写清单位或取值范围。?|把条件转成可检验的关系。?|写出关键变形及结果。?|用原条件检验并给出完整结论。?|从所求出发，倒查题目给出的条件。?|条件、定义和所求均已明确时。?|用.+把题目中的已知条件转化为可算、可查的关系。?|原创中考风格训练。?)/g;

const VOLUME_SHORT_LABELS = [
  ['七年级上册', '七上'],
  ['七年级下册', '七下'],
  ['八年级上册', '八上'],
  ['八年级下册', '八下'],
  ['九年级上册', '九上'],
  ['九年级下册', '九下']
];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function sanitizePracticalCopy(value) {
  return String(value || '')
    .replace(/\u517c\u804c/g, '')
    .replace(/名师/g, '老师')
    .replace(/初中衔接/g, JUNIOR_RELATED_KNOWLEDGE_LABEL)
    .trim();
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function finger(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\$/g, '')
    .replace(/（\d+）|\(\d+\)/g, '')
    .replace(/[\s，。、；：！？""''‘’（）()\[\]{}.,;:!?\-—]/g, '');
}

function stripHollow(value) {
  return sanitizePracticalCopy(value)
    .replace(HOLLOW_FRAGMENT_RE, '')
    .replace(/^[，。；：、\s]+|[；：、\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitSentences(value) {
  return String(value || '')
    .split(/(?<=[。；;\n])/)
    .map(part => part.trim())
    .filter(Boolean);
}

function pushUniqueSentence(target, seen, candidate) {
  const cleaned = stripHollow(candidate);
  if (!cleaned || HOLLOW_PHRASE_RE.test(cleaned)) return false;
  const key = finger(cleaned);
  if (!key || key.length < 3 || seen.has(key)) return false;
  for (const existing of seen) {
    if (existing.length > 10 && key.length > 10 && (existing.includes(key) || key.includes(existing))) {
      return false;
    }
  }
  seen.add(key);
  target.push(cleaned);
  return true;
}

function safePictureSvg(svg) {
  const value = String(svg || '').trim();
  if (!value || value.length >= 36000) return '';
  if (!/^<svg\b[\s\S]*<\/svg>$/.test(value)) return '';
  if (/<(?:script|foreignObject|image|use|iframe|animate|set|style)\b|<!DOCTYPE|<!ENTITY|\bon[a-z]+\s*=|\bhref\s*=|\burl\s*\(/i.test(value)) {
    return '';
  }
  return value;
}

function extractChapterNum(study, nodeId) {
  const fromNode = String(nodeId || study?.primaryNode?.nodeId || '').match(/_c(\d+)_/);
  if (fromNode) return Number(fromNode[1]);
  const fromTitle = String(study?.primaryNode?.chapterTitle || '').match(/第\s*(\d+)\s*章/);
  return fromTitle ? Number(fromTitle[1]) : 0;
}

function formatTextbookCoord(study, fallbackRef = '') {
  const rawRef = text(study?.dim1_prerequisites?.textbookRef || fallbackRef);
  const primary = study?.primaryNode || {};
  let volShort = '';
  for (const [full, short] of VOLUME_SHORT_LABELS) {
    if (rawRef.includes(full) || rawRef.includes(short)) {
      volShort = short;
      break;
    }
  }
  const chMatch = rawRef.match(/第\s*(\d+)\s*章/) || text(primary.chapterTitle).match(/第\s*(\d+)\s*章/);
  const secMatch = rawRef.match(/§\s*([\d.]+)/) || text(primary.nodeTitle).match(/^([\d.]+)/);
  const pageMatch = rawRef.match(/第\s*(\d+)\s*页/);
  const parts = [];
  if (volShort) parts.push(`人教版${volShort}`);
  else if (rawRef.includes('人教')) parts.push('人教版');
  if (chMatch) parts.push(`第${chMatch[1]}章`);
  if (secMatch) parts.push(`§${secMatch[1]}`);
  if (pageMatch) parts.push(`P${pageMatch[1]}`);
  if (parts.length >= 2) return parts.join(' ');
  return sanitizePracticalCopy(rawRef || [primary.chapterTitle, primary.nodeTitle].filter(Boolean).join(' · ') || '人教版初中数学');
}

function buildModule1(study, fallbackRef) {
  const textbookCoord = formatTextbookCoord(study, fallbackRef);
  const rawFormulas = Array.isArray(study?.dim1_prerequisites?.formulas) ? study.dim1_prerequisites.formulas : [];
  const seen = new Set();
  const formulas = [];
  for (const item of rawFormulas) {
    if (!item) continue;
    const name = sanitizePracticalCopy(typeof item === 'string' ? '' : item.name || item.title || '');
    const expr = sanitizePracticalCopy(typeof item === 'string' ? item : item.formula || item.expr || '');
    const key = finger(`${name}|${expr}`);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    let condition = stripHollow(typeof item === 'string' ? '' : (item.whenToUse || item.trigger || ''));
    if (!condition || HOLLOW_PHRASE_RE.test(condition)) {
      condition = stripHollow(typeof item === 'string' ? '' : item.meaning || '');
    }
    formulas.push({
      name: name || '核心公式',
      formula: expr,
      condition
    });
    if (formulas.length >= 3) break;
  }
  return { textbookCoord, formulas };
}

function isGeometryTopic(study, nodeId, stem, diagramSvg) {
  const ch = extractChapterNum(study, nodeId);
  if (GEOMETRY_CHAPTERS.has(ch)) return true;
  if (ch > 0) return false;
  if (diagramSvg && /<circle|<polygon|<path/i.test(diagramSvg)) return true;
  return /圆|弦|垂径|切线|圆周角|角平分线|全等|相似|平行四边形|菱形|矩形|正方形|等腰|等边|三角形|勾股|垂直于|垂足|中线|中点|高线|轴对称|中心对称|旋转角|锐角三角/.test(stem);
}

function parseSvgLabels(svg) {
  const points = new Map();
  const re = /<text\b[^>]*\bx\s*=\s*["']([-\d.]+)["'][^>]*\by\s*=\s*["']([-\d.]+)["'][^>]*>([^<]*)<\/text>/gi;
  let m;
  while ((m = re.exec(svg)) !== null) {
    const label = m[3].trim();
    if (/^[A-Za-z]$/.test(label)) {
      points.set(label, { x: Number(m[1]), y: Number(m[2]) });
    }
  }
  return points;
}

function upgradeExistingDashedToRed(svg) {
  return svg.replace(/<(?:line|path|polyline)\b[^>]*\bstroke-dasharray\s*=\s*["'][^"']+["'][^>]*>/gi, tag =>
    /\bstroke\s*=/.test(tag) ? tag.replace(/\bstroke\s*=\s*["'][^"']+["']/, 'stroke="#e11d48"')
      : tag.replace(/(\s*\/?>)$/, ' stroke="#e11d48"$1'));
}

function appendSvgOverlay(baseSvg, overlayElements, extraBottom = 26, legendText = '红色虚线：原图中的辅助线') {
  const cleaned = safePictureSvg(baseSvg);
  if (!cleaned) return '';
  const vbMatch = cleaned.match(/\bviewBox\s*=\s*["']\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i);
  const vx = vbMatch ? Number(vbMatch[1]) : 0;
  const vy = vbMatch ? Number(vbMatch[2]) : 0;
  const vw = vbMatch ? Number(vbMatch[3]) : 320;
  const vh = vbMatch ? Number(vbMatch[4]) : 172;
  const newH = vh + extraBottom;
  const footerY = vy + vh;
  const out = cleaned
    .replace(/^<svg\b[^>]*>/, tag => tag
      .replace(/\bviewBox\s*=\s*["'][^"']+["']/i, `viewBox="${vx} ${vy} ${vw} ${newH}"`)
      .replace(/\bheight\s*=\s*["'][\d.]+["']/i, `height="${newH}"`))
    .replace(/<\/svg>\s*$/i, `
      <g class="jm-process-overlay">
        ${overlayElements}
        <rect x="${vx}" y="${footerY}" width="${vw}" height="${extraBottom}" fill="#fff1f2" rx="4"/>
        <line x1="${vx + 10}" y1="${footerY + 12}" x2="${vx + 32}" y2="${footerY + 12}" stroke="#e11d48" stroke-width="2.4" stroke-dasharray="5,4"/>
        <text x="${vx + 38}" y="${footerY + 17}" fill="#9f1239" font-family="Arial,sans-serif" font-size="11.5">${escapeXml(legendText)}</text>
      </g></svg>`);
  return safePictureSvg(out) || cleaned;
}

function diagramVertices(svg) {
  const labels = parseSvgLabels(svg);
  const points = [...svg.matchAll(/[ML]\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/g)]
    .map(([,x,y]) => ({ x:Number(x),y:Number(y) }));
  return label => {
    const mark = labels.get(label);
    if (!mark) return null;
    const nearest = points.reduce((best,point) => {
      const distance = Math.hypot(point.x-mark.x,point.y-mark.y);
      return !best || distance < best.distance ? {point,distance} : best;
    }, null);
    return nearest?.distance <= 22 ? nearest.point : null;
  };
}

const coordinates = point => `${Number(point.x.toFixed(2))} ${Number(point.y.toFixed(2))}`;
const polyline = (points, color, dashed = false) => `<polyline points="${points.map(coordinates).join(' ')}" fill="none"
  stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"${dashed ? ' stroke-dasharray="5,4"' : ''}/>`;

function minorArc(center,radius,a,b) {
  const from = Math.atan2(a.y-center.y,a.x-center.x);
  const to = Math.atan2(b.y-center.y,b.x-center.x);
  const clockwise = ((to-from) + 2*Math.PI) % (2*Math.PI) < Math.PI;
  const project = angle => ({x:center.x+radius*Math.cos(angle),y:center.y+radius*Math.sin(angle)});
  return `<path d="M${coordinates(project(from))} A${radius} ${radius} 0 0 ${clockwise ? 1 : 0} ${coordinates(project(to))}"
    fill="none" stroke="#e11d48" stroke-width="3.3" stroke-dasharray="5,4"/>`;
}

function buildCircleProcessSvg(baseSvg, stem, proof) {
  const circle = baseSvg.match(/<circle\b[^>]*\bcx=["']([-\d.]+)["'][^>]*\bcy=["']([-\d.]+)["'][^>]*\br=["'](\d{2,}(?:\.\d+)?)["']/i);
  if (!circle) return null;
  const [,cx,cy,r] = circle.map(Number);
  const o = {x:cx,y:cy};
  const vertex = diagramVertices(baseSvg);
  const a = vertex('A');
  const b = vertex('B');
  if (!a || !b || (a.x===b.x && a.y===b.y)) return null;

  let overlay, caption, legend;
  if (/优弧|劣弧/.test(stem) && /AOB/.test(stem) && /ACB/.test(stem) && /圆心角|同弧/.test(proof)) {
    const c = vertex('C');
    if (!c) return null;
    overlay = minorArc(o,r,a,b) + polyline([a,o,b],'#e11d48',true) + polyline([a,c,b],'#2563eb');
    caption = '圆心角 AOB 与圆周角 ACB 同对劣弧 AB，圆周角是对应圆心角的一半。';
    legend = '红色：劣弧 AB 与圆心角　蓝色：圆周角';
  } else if (/垂足.{0,10}M|圆心到弦/.test(stem) && /OM.{0,10}(?:perp|垂直)|垂径定理/.test(proof)) {
    const length = Math.hypot(b.x-a.x,b.y-a.y);
    const ux = (b.x-a.x)/length;
    const uy = (b.y-a.y)/length;
    const along = (o.x-a.x)*ux+(o.y-a.y)*uy;
    if (along<=0 || along>=length || !parseSvgLabels(baseSvg).has('M')) return null;
    const m = {x:a.x+along*ux,y:a.y+along*uy};
    const height = Math.hypot(o.x-m.x,o.y-m.y);
    if (height<8) return null;
    const towardA = {x:-ux*7,y:-uy*7};
    const towardO = {x:(o.x-m.x)*7/height,y:(o.y-m.y)*7/height};
    const corner = [
      {x:m.x+towardA.x,y:m.y+towardA.y},
      {x:m.x+towardA.x+towardO.x,y:m.y+towardA.y+towardO.y},
      {x:m.x+towardO.x,y:m.y+towardO.y}
    ];
    overlay = `<polygon points="${[o,m,a].map(coordinates).join(' ')}" fill="#ffe4e6" fill-opacity=".58"/>`
      + polyline([a,b],'#1e3a5f') + polyline([o,m],'#e11d48')
      + polyline([o,a],'#e11d48',true) + polyline(corner,'#e11d48');
    caption = '连半径 r（OA），用垂径定理平分弦 AB，再在直角三角形 OMA 中求半弦。';
    legend = '红色虚线：连半径 r　阴影：Rt△OMA';
  } else if (/两条弦.{0,24}等长/.test(stem) && /OAB.{0,18}OCD|边边边/.test(proof)) {
    const c = vertex('C');
    const d = vertex('D');
    if (!c || !d) return null;
    overlay = polyline([a,b],'#e11d48',true) + polyline([c,d],'#e11d48',true)
      + polyline([a,o,b],'#2563eb') + polyline([c,o,d],'#2563eb');
    caption = '同圆中 AB 和 CD 等长，两组半径也分别相等，对应的较小圆心角相等。';
    legend = '红色虚线：等弦　蓝色：对应半径';
  } else {
    return null;
  }
  return {kind:'geometry_circle',svg:appendSvgOverlay(baseSvg,overlay,26,legend),caption};
}

function buildGeometryProcessSvg(study, nodeId, stem, rawSvg, steps) {
  const baseSvg = safePictureSvg(rawSvg);
  if (!baseSvg) return null;
  const proof = steps.map(step => step.text).join('\n');
  if (extractChapterNum(study,nodeId)===24 || /圆周角|圆心角|垂径定理/.test(stem)) {
    const circle = buildCircleProcessSvg(baseSvg,stem,proof);
    if (circle) return circle;
  }
  const dashed = /\bstroke-dasharray\s*=/i.test(baseSvg);
  const svg = dashed ? appendSvgOverlay(upgradeExistingDashedToRed(baseSvg),'') : baseSvg;
  const caption = sanitizePracticalCopy(study?.dim5_standardSolution?.diagramCaption) || '按原图核对题中给出的点、线和角。';
  return {kind:'geometry',svg,caption};
}

function buildInequalitySvg(answer) {
  const finalAnswer = String(answer || '').replace(/[$\s]/g,'').replace(/[。.]$/,'')
    .replace(/\\+(?:leq?|geq?|lt|gt)(?![A-Za-z])/g, token => /le/.test(token) ? '<=' : /ge/.test(token) ? '>=' : /lt/.test(token) ? '<' : '>')
    .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/−/g,'-');
  const number = '(-?\\d+(?:\\.\\d+)?)';
  const between = finalAnswer.match(new RegExp(`^${number}(<=|<)x(<=|<)${number}$`));
  const single = finalAnswer.match(new RegExp(`^x(>=|>|<=|<)${number}$`));
  if (!between && !single) return null;
  const lower = between ? {value:between[1],closed:between[2]==='<='}
    : single[1].startsWith('>') ? {value:single[2],closed:single[1]==='>='} : null;
  const upper = between ? {value:between[4],closed:between[3]==='<='}
    : single[1].startsWith('<') ? {value:single[2],closed:single[1]==='<='} : null;
  if (lower && upper && Number(lower.value)>=Number(upper.value)) return null;
  const ends = [{...lower,x:lower && upper ? 105 : 180},{...upper,x:lower && upper ? 255 : 180}]
    .filter(endpoint => endpoint.value !== undefined);
  const regionStart = lower ? ends[0].x : 30;
  const regionEnd = upper ? ends.at(-1).x : 330;
  const pointMarks = ends.map(({x,value,closed}) => `
    <line x1="${x}" y1="51" x2="${x}" y2="98" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="5,4"/>
    <circle cx="${x}" cy="98" r="5" fill="${closed ? '#e11d48' : '#fff'}" stroke="#e11d48" stroke-width="2"/>
    <text x="${x}" y="123" text-anchor="middle" fill="#1e293b" font-size="14">${escapeXml(value)}</text>`).join('');
  const arrow = lower && upper ? '' : lower ? '<polygon points="332,51 323,46 323,56" fill="#e11d48"/>'
    : '<polygon points="28,51 37,46 37,56" fill="#e11d48"/>';
  return {
    kind:'inequality_numberline',
    svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 145" width="360" height="145" role="img">
      <rect width="360" height="145" fill="#fff"/>
      <rect x="${regionStart}" y="51" width="${regionEnd-regionStart}" height="47" fill="#ffe4e6" rx="2"/>
      <text x="180" y="30" text-anchor="middle" fill="#9f1239" font-size="13">${lower && upper ? '公共解集' : '解集'}</text>
      <line x1="${regionStart}" y1="51" x2="${regionEnd}" y2="51" stroke="#e11d48" stroke-width="2.2"/>${arrow}
      <line x1="20" y1="98" x2="337" y2="98" stroke="#1e3a5f" stroke-width="2"/>
      <polygon points="342,98 333,93 333,103" fill="#1e3a5f"/>
      ${pointMarks}
      <text x="180" y="140" text-anchor="middle" fill="#475569" font-size="11">实心点含端点，空心圈不含端点</text>
    </svg>`,
    caption:'在数轴上核对最终解集以及端点是否包含。'
  };
}

function ratioAnswer(answer) {
  const value = String(answer || '').replace(/[$\s]/g,'').replace(/[。.]$/,'');
  const fraction = value.match(/^\\+frac\{(\d+)\}\{(\d+)\}$/) || value.match(/^(\d+)\/(\d+)$/);
  if (fraction && Number(fraction[2])>0 && Number(fraction[1])<=Number(fraction[2])) {
    return {label:`${fraction[1]}/${fraction[2]}`,ratio:Number(fraction[1])/Number(fraction[2])};
  }
  const percent = value.match(/^(\d+(?:\.\d+)?)\\?%$/);
  return percent && Number(percent[1])<=100 ? {label:`${percent[1]}%`,ratio:Number(percent[1])/100} : null;
}

function buildStatisticsSvg(stem, answer) {
  const solved = ratioAnswer(answer);
  if (!solved) return null;
  const pairs = [...stem.matchAll(/(?:抽取?|抽查|共|有)\s*\$?(\d+)\$?\s*人[，,]\s*其中\s*\$?(\d+)\$?\s*人/g)]
    .map(([,total,hit]) => ({total:Number(total),hit:Number(hit)}))
    .filter(row => row.total>0 && row.hit<=row.total);
  const percentage = value => Math.round(value*1000)/10;
  let bars, caption;
  if (/合并/.test(stem) && pairs.length===2) {
    const [a,b] = pairs;
    const total = a.total+b.total;
    const hit = a.hit+b.hit;
    if (Math.abs(hit/total-solved.ratio)>0.0005) return null;
    bars = [
      { label:`第一批 (${a.hit}/${a.total})`,pct:percentage(a.hit/a.total),fill:'#60a5fa' },
      { label:`第二批 (${b.hit}/${b.total})`,pct:percentage(b.hit/b.total),fill:'#93c5fd' },
      { label:`合并后 (${hit}/${total})`,pct:percentage(solved.ratio),fill:'#e11d48' }
    ];
    caption = '各批样本先分别合计目标人数和总人数，再计算合并比例。';
  } else {
    const pct = percentage(solved.ratio);
    bars = [
      { label:`题目所求 (${solved.label})`,pct,fill:'#e11d48' },
      { label:'剩余部分',pct:percentage(1-solved.ratio),fill:'#94a3b8' }
    ];
    caption = '按题目条件与标准解比较所求部分和其余部分。';
  }
  const height = 37+bars.length*36;
  return {
    kind:'statistics_bars',
    svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 ${height}" width="360" height="${height}" role="img">
      <rect width="360" height="${height}" fill="#fff"/>
      <text x="14" y="20" fill="#1e3a5f" font-size="13">题目数据比例图</text>
      ${bars.map(({label,pct,fill},index) => {
        const y = 31+index*36;
        return `<text x="14" y="${y+16}" fill="#1e293b" font-size="12">${escapeXml(label)}</text>
          <rect x="162" y="${y}" width="${pct*1.4}" height="20" rx="3" fill="${fill}"/>
          <text x="313" y="${y+16}" fill="#334155" font-size="12">${pct}%</text>`;
      }).join('')}
    </svg>`,
    caption
  };
}

function buildFunctionSvg(stem, steps) {
  const candidates = [...`${stem}\n${steps.map(step => step.text).join('\n')}`.matchAll(/\$([^$\n]+)\$/g)];
  let expression = '';
  let coefficients;
  for (const [,fragment] of candidates.reverse()) {
    const compact = fragment.replace(/\s/g,'').replace(/−/g,'-');
    const shape = compact.match(/^y=(?:([+-]?\d+(?:\.\d+)?|[+-]?)x(\^2)?)([+-]\d+(?:\.\d+)?)?$/);
    if (!shape) continue;
    const multiple = shape[1] === '-' ? -1 : shape[1] === '+' || shape[1] === '' ? 1 : Number(shape[1]);
    const offset = Number(shape[3] || 0);
    if (Math.abs(multiple)>20 || Math.abs(offset)>30) continue;
    coefficients = {multiple,offset,power:shape[2] ? 2 : 1};
    expression = compact;
    break;
  }
  if (!coefficients) return null;
  const {multiple,offset,power} = coefficients;
  const samples = Array.from({length:41},(_,index) => {
    const x = (index-20)/5;
    return {x,y:multiple*x**power+offset};
  });
  const minimum = Math.min(0,...samples.map(point => point.y));
  const maximum = Math.max(0,...samples.map(point => point.y));
  const mapY = y => 142-(y-minimum)*117/(maximum-minimum || 1);
  const plot = samples.map(point => ({x:180+point.x*35,y:mapY(point.y)}));
  return {
    kind:'function_graph',
    svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 170" width="360" height="170" role="img">
      <rect width="360" height="170" fill="#fff"/>
      <line x1="30" y1="${mapY(0)}" x2="330" y2="${mapY(0)}" stroke="#94a3b8"/>
      <line x1="180" y1="24" x2="180" y2="143" stroke="#94a3b8"/>
      <text x="328" y="${mapY(0)-4}" fill="#64748b" font-size="12">x</text>
      <text x="186" y="23" fill="#64748b" font-size="12">y</text>
      ${polyline(plot,'#1e40af')}
      <circle cx="180" cy="${mapY(offset)}" r="4" fill="#e11d48"/>
      <text x="180" y="163" text-anchor="middle" fill="#9f1239" font-size="12">${escapeXml(expression)}</text>
    </svg>`,
    caption:`按题目或解析给出的函数式 ${expression} 绘制局部图像。`
  };
}

function buildAlgebraFlowSvg(stem, steps, motherName) {
  const cues = `${stem} ${motherName || ''} ${steps.map(step => step.title || '').join(' ')}`;
  const isFractionEq = /=/.test(stem) && /(?:去分母|最小公倍数)/.test(cues);
  const nodes = isFractionEq
    ? ['1. 找公分母 (×LCM)', '2. 去括号与变号', '3. 移项合并化简', '4. 求解并代回验算']
    : (steps.length >= 2
      ? steps.slice(0, 4).map((st, idx) => `${idx + 1}. ${sanitizePracticalCopy(st.stepTitle || st.title || `第${idx + 1}步`).slice(0, 10)}`)
      : ['1. 核对题目条件', '2. 核对教材结论']);

  const boxW = 152;
  const boxH = 34;
  const coords = [
    [14, 32],
    [194, 32],
    [14, 82],
    [194, 82]
  ];
  const boxesXml = nodes.slice(0, 4).map((label, idx) => {
    const [x, y] = coords[idx];
    const isLast = idx === Math.min(nodes.length, 4) - 1;
    return `
      <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="6" fill="${isLast ? '#fff1f2' : '#eff6ff'}" stroke="${isLast ? '#e11d48' : '#3b82f6'}" stroke-width="1.6"/>
      <text x="${x + boxW / 2}" y="${y + 21}" text-anchor="middle" fill="${isLast ? '#9f1239' : '#1e3a8a'}" font-family="Arial,sans-serif" font-size="11.5" font-weight="bold">${escapeXml(label)}</text>
    `;
  }).join('');

  const arrowsXml = [
    nodes.length >= 2 ? '<line x1="168" y1="49" x2="184" y2="49" stroke="#e11d48" stroke-width="1.8"/><polygon points="191,49 183,45 183,53" fill="#e11d48"/>' : '',
    nodes.length >= 3 ? '<path d="M270 67 L270 74 L90 74 L90 79" fill="none" stroke="#e11d48" stroke-width="1.5" stroke-dasharray="4,3"/><polygon points="90,81 86,75 94,75" fill="#e11d48"/>' : '',
    nodes.length >= 4 ? '<line x1="168" y1="99" x2="184" y2="99" stroke="#e11d48" stroke-width="1.8"/><polygon points="191,99 183,95 183,103" fill="#e11d48"/>' : ''
  ].join('');

  const title = sanitizePracticalCopy(motherName || '代数推演路径图解');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 142" width="360" height="142" role="img">
    <rect width="360" height="142" fill="#ffffff"/>
    <text x="14" y="20" fill="#1e3a5f" font-family="Arial,sans-serif" font-size="12" font-weight="bold">推演主线：${escapeXml(title)}</text>
    ${boxesXml}
    ${arrowsXml}
    <text x="180" y="134" text-anchor="middle" fill="#64748b" font-family="Arial,sans-serif" font-size="11">${isFractionEq ? '每步等价变形，最后代回原式核对' : '按题目条件核对关键步骤与结论'}</text>
  </svg>`;
  return {
    kind: 'algebra_flow',
    svg,
    caption: isFractionEq ? `按“${title}”四步推进，检查符号与去分母漏乘` : `按“${title}”核对已知、推理和结论。`
  };
}

function buildProcessDiagram(study, question, rawSvg, steps) {
  const nodeId = question.manualNodeId || question.manual_node_id || study?.primaryNode?.nodeId || '';
  const stem = text(question.stem || question.stemText || question.stem_text);
  const solution = study.dim5_standardSolution;
  const sourcePng = text(solution?.diagramPng);
  const stemSvg = text(question.diagramSvg || question.diagram_svg);
  const solutionSvg = safePictureSvg(solution?.diagramSvg);
  // Older math rows copied the stem SVG into dim5 without storing a separate process figure.
  const storedSvg = safePictureSvg((question.juniorStudy || parseJuniorStudy(question))?.diagramSvg)
    || (solutionSvg !== stemSvg ? solutionSvg : '');
  const isGeometry = isGeometryTopic(study, nodeId, stem, rawSvg || storedSvg);
  if (storedSvg) return { kind: 'stored_svg', svg: storedSvg, caption: text(solution?.diagramCaption), isGeometry };

  const answer = text(question.answer || question.answerText || question.answer_text);
  const ch = extractChapterNum(study, nodeId);

  let diagram;
  if (isGeometry) {
    diagram = buildGeometryProcessSvg(study, nodeId, stem, rawSvg, steps);
    if (diagram) return { ...diagram, isGeometry:true, sourcePng };
  } else if (ch === 9 || /不等式/.test(stem)) {
    diagram = buildInequalitySvg(answer);
  } else if ([10,20,25].includes(ch) || /统计|抽样|样本|频数|百分比|满意度|概率/.test(stem)) {
    diagram = buildStatisticsSvg(stem, answer);
  } else if (ch === 19 || ch === 22 || ch === 26 || /函数|抛物线|顶点|一次函数|二次函数|反比例/.test(stem)) {
    diagram = buildFunctionSvg(stem, steps);
  }
  return { ...(diagram || buildAlgebraFlowSvg(stem, steps, study?.dim3_motherModel?.modelName)), isGeometry:false, sourcePng:'' };
}

function buildModule3Steps(study, analysisText) {
  const rawSteps = Array.isArray(study?.dim5_standardSolution?.steps) ? study.dim5_standardSolution.steps : [];
  const seen = new Set();
  const steps = [];

  for (let i = 0; i < rawSteps.length; i += 1) {
    const st = rawSteps[i];
    if (!st || typeof st !== 'object') continue;
    const rawContent = sanitizePracticalCopy(st.content || st.detail || st.body || '');
    if (!rawContent) continue;
    const key = finger(rawContent);
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);

    const scoreRaw = sanitizePracticalCopy(st.scoreTag || st.score || '');
    const scoreNum = scoreRaw.match(/(\d+)/)?.[1];
    const scoreLabel = scoreNum ? `【${scoreNum}分】` : '';
    const titleRaw = stripHollow(st.stepTitle || st.title || '');
    const conciseTitle = titleRaw && !HOLLOW_PHRASE_RE.test(titleRaw) ? titleRaw : '';

    steps.push({
      index: steps.length + 1,
      title: conciseTitle,
      text: rawContent,
      scoreLabel
    });
  }

  // Only include extra analysis sentences if dim5 had no steps
  if (!steps.length && analysisText) {
    for (const sentence of splitSentences(analysisText)) {
      const cleaned = stripHollow(sentence);
      if (!cleaned) continue;
      steps.push({
        index: steps.length + 1,
        title: '',
        text: cleaned,
        scoreLabel: ''
      });
    }
  }

  // Conditional "一题多解" only if genuinely distinct from steps (ignore boilerplate "逆向核对法")
  const sc = study?.dim4_multiSolution?.shortcutMethod;
  let shortcut = null;
  const scTitle = sanitizePracticalCopy(sc?.title || '');
  const scRaw = text(sc?.fastPath);
  const isBoilerplateReverseCheck = /逆向核对/.test(scTitle) || /^从所求出发/.test(scRaw);
  if (sc && scRaw && !isBoilerplateReverseCheck) {
    const cleanedFast = stripHollow(scRaw);
    const nonDupSentences = splitSentences(cleanedFast).filter(sentence => {
      const k = finger(sentence);
      if (!k || k.length < 4 || HOLLOW_PHRASE_RE.test(sentence)) return false;
      for (const existing of seen) {
        if (existing.includes(k) || k.includes(existing)) return false;
      }
      return true;
    });
    if (nonDupSentences.length) {
      shortcut = {
        title: scTitle || '一题多解（巧解）',
        body: nonDupSentences.join('')
      };
    }
  }

  return { steps, shortcut, seenStepFingers: seen };
}

function buildModule2Cues(study, stem, seenStepFingers) {
  const cues = [];
  const seen = new Set(seenStepFingers);
  const d2Items = Array.isArray(study?.dim2_decoding?.items) ? study.dim2_decoding.items : [];

  for (const item of d2Items) {
    if (!item || typeof item !== 'object') continue;
    const rawCue = stripHollow(item.cue || '');
    const rawTrans = stripHollow(item.translation || '');
    const rawReflex = stripHollow(item.reflex || '');

    // Keep cue/translation only if it adds non-duplicated insight (or use model + action summary)
    const transKey = finger(rawTrans);
    const transIsDup = !transKey || [...seen].some(s => s.includes(transKey) || transKey.includes(s));

    if (rawCue && !HOLLOW_PHRASE_RE.test(rawCue)) {
      const action = (!transIsDup && rawTrans) ? rawTrans : rawReflex;
      if (action) {
        seen.add(finger(action));
        cues.push({ trigger: rawCue.replace(/^看到[「【]?|[」】]$/g, ''), action });
      }
    } else if (!transIsDup && rawTrans) {
      seen.add(transKey);
      cues.push({ trigger: sanitizePracticalCopy(study?.dim3_motherModel?.modelName || '题干条件').replace(/^看到[「【]?|[」】]$/g, ''), action: rawTrans });
    }
    if (cues.length >= 2) break;
  }

  if (!cues.length) {
    const modelName = sanitizePracticalCopy(study?.dim3_motherModel?.modelName || '');
    const mnemonic = stripHollow(study?.dim3_motherModel?.mnemonic || '');
    const features = (study?.dim3_motherModel?.recognitionFeatures || []).map(sanitizePracticalCopy).filter(Boolean);
    if (modelName || mnemonic) {
      cues.push({
        trigger: features.length ? features.join(' / ') : (stem.slice(0, 26) + (stem.length > 26 ? '…' : '')),
        action: [modelName ? `套用模型：${modelName}` : '', mnemonic].filter(Boolean).join('——')
      });
    }
  }
  return cues.slice(0, 2);
}

function buildModule4Pitfalls(study, seenStepFingers) {
  const seen = new Set(seenStepFingers);
  const pitfalls = [];

  for (const trap of (study?.dim6_trapsAndChecks?.traps || [])) {
    if (typeof trap === 'string') {
      pushUniqueSentence(pitfalls, seen, trap);
    } else if (trap && typeof trap === 'object') {
      const title = stripHollow(trap.trapTitle || trap.trap || '');
      const reason = stripHollow(trap.wrongReason || trap.reason || '');
      const fix = stripHollow(trap.selfCheckAction || trap.avoid || trap.fix || '');
      for (const candidate of [reason, fix, title !== '本题容易漏掉的条件' ? title : '']) {
        pushUniqueSentence(pitfalls, seen, candidate);
      }
    }
  }
  const boundaryWarn = stripHollow(study?.dim4_multiSolution?.shortcutMethod?.boundaryWarning || '');
  if (boundaryWarn) pushUniqueSentence(pitfalls, seen, boundaryWarn);

  const d9 = study?.dim9_masterNote || {};
  const noteParts = [];
  for (const cand of [d9.pitfallMnemonic, d9.noteMarkdown]) {
    const clean = stripHollow(cand);
    if (clean && !noteParts.some(p => finger(p) === finger(clean))) {
      noteParts.push(clean);
    }
  }
  const teacherNote = noteParts[0] || sanitizePracticalCopy(study?.dim6_trapsAndChecks?.examChecklistMnemonic || d9.goldenFormulas || '');

  return {
    pitfalls: pitfalls.slice(0, 3),
    teacherNote
  };
}

function buildDrawerVariant(study) {
  const v = study?.dim8_graphAndVariants?.variantQuestion;
  if (!v || !text(v.stem)) return null;
  return {
    stem: sanitizePracticalCopy(v.stem),
    hint: stripHollow(v.hint || ''),
    answer: sanitizePracticalCopy(v.answer || '')
  };
}

function buildDrawerRelated(study) {
  const list = Array.isArray(study?.dim8_graphAndVariants?.relatedNodes) ? study.dim8_graphAndVariants.relatedNodes : [];
  const authored = JUNIOR_MATH_PEP_NODES.get(study?.primaryNode?.nodeId);
  const seen = new Set();
  const out = [];
  for (const node of list) {
    if (!node || typeof node !== 'object') continue;
    const nodeId = text(node.nodeId);
    const canonical = findManualNodeById(nodeId);
    if (canonical?.subjectKey !== 'math' || seen.has(canonical.nodeId)) continue;
    if (canonical.stage==='senior' && authored && !authored.seniorBridgeNodeIds.includes(canonical.nodeId)) continue;
    seen.add(canonical.nodeId);
    const rawRel = sanitizePracticalCopy(node.relationType || node.relation || JUNIOR_RELATED_KNOWLEDGE_LABEL);
    const relationType = /衔接|初中/.test(rawRel) || /^senior_/.test(nodeId) ? JUNIOR_RELATED_KNOWLEDGE_LABEL : rawRel;
    out.push({
      nodeId:canonical.nodeId,
      stage:canonical.stage,
      subjectKey: 'math',
      relationType,
      chapterTitle: sanitizePracticalCopy(canonical.chapterTitle),
      nodeTitle: sanitizePracticalCopy(canonical.title),
      reason: stripHollow(node.reason || '')
    });
  }
  return out;
}

export function isJuniorMathQuestion(question = {}) {
  const stage = String(question.stage || '').toLowerCase();
  const subj = String(question.subjectKey || question.subject_key || '').toLowerCase();
  const studySubj = String(question.mathStudy?.subject || question.math_study_subject || '').toLowerCase();
  return studySubj === 'junior_math' || (stage === 'junior' && subj === 'math');
}

export function buildJuniorMathPractical(question = {}) {
  let rawStudy = question.mathStudy;
  if (!rawStudy && question.math_study_json && String(question.math_study_json).trim().length > 10) {
    try {
      rawStudy = JSON.parse(question.math_study_json);
    } catch {
      rawStudy = null;
    }
  }
  if (!rawStudy || typeof rawStudy !== 'object') return null;

  const nodeId = question.manualNodeId || question.manual_node_id || rawStudy?.primaryNode?.nodeId || '';
  const study = normalizeJuniorRelatedKnowledge(rawStudy, nodeId);
  if (!study?.dim1_prerequisites && !study?.dim5_standardSolution) return null;

  const stem = sanitizePracticalCopy(question.stem || question.stemText || question.stem_text || '');
  const analysisText = sanitizePracticalCopy(question.analysis || question.analysis_text || '');
  const rawSvg = text(question.diagramSvg || question.diagram_svg || study?.dim5_standardSolution?.diagramSvg || '');

  const module1 = buildModule1(study, question.textbookRef || question.textbook_ref || '');
  const module3 = buildModule3Steps(study, analysisText);
  const cues = buildModule2Cues(study, stem, module3.seenStepFingers);
  const processDiagram = buildProcessDiagram(study, question, rawSvg, module3.steps);
  const module4 = buildModule4Pitfalls(study, module3.seenStepFingers);
  const variant = buildDrawerVariant(study);
  const relatedNodes = buildDrawerRelated(study);

  return {
    version: 'practical-4plus2-v1',
    module1,
    module2: {
      cues,
      processDiagram
    },
    module3: {
      steps: module3.steps,
      shortcut: module3.shortcut
    },
    module4,
    drawers: {
      variant,
      relatedNodes
    }
  };
}

export function appendJuniorMathPracticalToDocx(doc, practical, {
  headingLevel = 3, includeDiagram = true, showVariantSolution = true
} = {}) {
  if (!doc || !practical) return false;
  const m1 = practical.module1 || {};
  const m2 = practical.module2 || {};
  const m3 = practical.module3 || {};
  const m4 = practical.module4 || {};

  // 1. 教材溯源与核心公式
  const formulaLines = (m1.formulas || []).map(f => {
    const body = [f.name, f.formula].filter(Boolean).join('：');
    return f.condition ? `${body}（适用：${f.condition}）` : body;
  }).filter(Boolean);
  doc.addRichParagraph([
    { text: '【教材溯源与核心公式】 ', bold: true, color: '1D4ED8', sizeHalfPt: 19 },
    { text: m1.textbookCoord || '人教版初中数学', bold: true, color: '1E3A8A', sizeHalfPt: 19 },
    ...(formulaLines.length ? [{ text: `\n${formulaLines.join('\n')}`, color: '334155', sizeHalfPt: 19 }] : [])
  ], { indentLeft: 140, spaceBefore: 40, spaceAfter: 50, shadingFill: 'EFF6FF', line: 290, keepNext: true });

  // 2. 破题抓手与过程图解
  const cueLines = (m2.cues || []).map(c => `看到【${c.trigger}】→ ${c.action}`);
  doc.addRichParagraph([
    { text: '【破题抓手与过程图解】', bold: true, color: '1E40AF', sizeHalfPt: 19 },
    ...(cueLines.length ? [{ text: `\n${cueLines.join('\n')}`, color: '0F172A', sizeHalfPt: 19 }] : [])
  ], { indentLeft: 140, spaceBefore: 40, spaceAfter: 40, line: 290, keepNext: true });

  const diag = m2.processDiagram;
  if (includeDiagram && diag) {
    const desc = diag.caption || '解析过程示意图';
    let embedded = false;
    if (diag.svg) {
      embedded = doc.addQuestionImage({
        png: diag.sourcePng || undefined,
        svg: diag.svg,
        description: desc,
        keepNext: true
      });
    }
    if (!embedded && diag.sourcePng) {
      doc.addDiagramImage({ png: diag.sourcePng, svg: diag.svg, description: desc, keepNext: true });
    }
    if (diag.caption) {
      doc.addParagraph(`口诀/图注：${diag.caption}`, {
        indentLeft: 140,
        color: '9F1239',
        bold: true,
        sizeHalfPt: 18,
        spaceBefore: 10,
        spaceAfter: 50,
        keepNext: true
      });
    }
  }

  // 3. 满分规范步骤（含采分点）
  const stepLines = (m3.steps || []).map(st => {
    const prefix = `（${st.index}）`;
    const body = st.title ? `${st.title}：${st.text}` : st.text;
    return st.scoreLabel ? `${prefix}${body} …… ${st.scoreLabel}` : `${prefix}${body}`;
  });
  if (stepLines.length || m3.shortcut) {
    const runs = [
      { text: '【满分规范步骤（含中考采分点）】', bold: true, color: '0F766E', sizeHalfPt: 19 }
    ];
    if (stepLines.length) {
      runs.push({ text: `\n${stepLines.join('\n')}`, color: '1E293B', sizeHalfPt: 19 });
    }
    if (m3.shortcut) {
      runs.push({ text: `\n一题多解（${m3.shortcut.title}）：${m3.shortcut.body}`, bold: true, color: '1E40AF', sizeHalfPt: 19 });
    }
    doc.addRichParagraph(runs, { indentLeft: 140, spaceBefore: 30, spaceAfter: 50, line: 300 });
  }

  // 4. 易错红线与老师微笔记
  const warnLines = [
    ...(m4.pitfalls || []).map(p => `⚠ ${p}`),
    m4.teacherNote ? `老师微笔记：${m4.teacherNote}` : ''
  ].filter(Boolean);
  if (warnLines.length) {
    doc.addCallout('【易错红线与老师微笔记】', warnLines, {
      fill: 'FFFBEB',
      borderColor: 'E11D48',
      titleColor: '9F1239'
    });
  }
  const { variant, relatedNodes } = practical.drawers || {};
  if (variant?.stem) {
    doc.addHeading(headingLevel,'同源变式过关练');
    doc.addParagraph(variant.stem, {keepNext:Boolean(variant.answer && showVariantSolution)});
    if (showVariantSolution && variant.hint) doc.addParagraph(`破题提示 ${variant.hint}`);
    if (showVariantSolution && variant.answer) doc.addParagraph(`答案与过程 ${variant.answer}`);
    if (!showVariantSolution && variant.answer) doc.addParagraph('独立完成后由授课老师核对过程。');
  }
  if (relatedNodes?.length) {
    doc.addHeading(headingLevel,'知识关联与前置地基');
    for (const node of relatedNodes) {
      doc.addParagraph([node.relationType,node.chapterTitle,node.nodeTitle].filter(Boolean).join(' · '),
        {keepNext:Boolean(node.reason)});
      if (node.reason) doc.addParagraph(node.reason,{indentLeft:140});
    }
  }
  return true;
}


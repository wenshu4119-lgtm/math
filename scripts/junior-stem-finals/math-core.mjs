const INK = '#0f172a';
const AXIS = '#475569';
const BLUE = '#1d4ed8';
const TEAL = '#0f766e';
const RED = '#dc2626';
const GUIDE = `stroke="${RED}" stroke-dasharray="5,4"`;
const COLORS = [BLUE, TEAL, '#7e22ce'];
const WIDTH = 760;
const HEIGHT = 450;
const X0 = 46;
const X1 = 714;
const Y0 = 58;
const Y1 = 385;

export const plot = (f, lo, hi, count = 75) => Array.from({length: count + 1}, (_, i) => {
  const x = lo + (hi - lo) * i / count;
  return [x, f(x)];
});
export const tagged = (xy, name) => [...xy, name];
export const midpoint = ([x,y], [u,w]) => [(x+u)/2, (y+w)/2];

const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean = n => Number(n.toFixed(3));
const near = (a,b) => Math.abs(a-b) < 1e-8;
const num = n => String(n).replace('-', '−');
const gcd = (u,v) => v ? gcd(v, u%v) : Math.abs(u);

export function frac(a,b=1) {
  if (b < 0) return frac(-a,-b);
  if (!Number.isInteger(a) || !Number.isInteger(b) || b === 0) throw new Error(`Invalid fraction ${a}/${b}`);
  const d = gcd(a,b);
  return b/d === 1 ? num(a/d) : `${num(a/d)}/${b/d}`;
}
export function radical(n) {
  if (!Number.isInteger(n) || n < 0) throw new Error(`Invalid square root ${n}`);
  if (n < 2) return String(n);
  let p = Math.floor(Math.sqrt(n));
  while (n%(p*p)) p--;
  const q = n/(p*p);
  if (q === 1) return String(p);
  return `${p === 1 ? '' : p}√${q}`;
}
export const pair = (x,y) => `(${typeof x==='number'?num(x):x}, ${typeof y==='number'?num(y):y})`;
export const sign = n => n < 0 ? `−${Math.abs(n)}` : n > 0 ? `+${n}` : '';
export const shifted = (symbol,h) => h ? `(${symbol}${sign(-h)})` : symbol;
export function eq(a,h,k) {
  const coeff = fractions.has(a) ? fractions.get(a) : num(a);
  return `${a===1?'':a===-1?'−':coeff}${shifted('x',h)}²${sign(k)}`;
}
const fractions = new Map([[0.5,'½'],[-0.5,'−½'],[0.25,'¼'],[-0.25,'−¼']]);

const padRange = (lo,hi,ratio) => {
  const pad = Math.max((hi - lo)*ratio, (hi === lo ? Math.max(Math.abs(lo),1)*0.15 : 0));
  return [lo-pad, hi+pad];
};
const pointsIn = config => [
  ...(config.points || []).map(([x,y])=>[x,y]),
  ...(config.paths || []).flat(),
  ...(config.guides || []).flat(),
  ...(config.circles || []).flatMap(([x,y,r])=>[[x-r,y-r],[x+r,y+r]]),
  ...(config.axes ? [[0,0]] : []),
];
function tickStep(range) {
  const unit = 10**Math.floor(Math.log10(range / 6));
  return [1,2,5,10].find(n => n*unit >= range/8) * unit;
}
function ticks(lo,hi) {
  const gap = tickStep(hi-lo);
  const first = Math.ceil(lo/gap);
  const last = Math.floor(hi/gap);
  return Array.from({length:last-first+1},(_,i)=>clean((first+i)*gap));
}

export function figure({title, axes=false, scaleEqual=true, grid=true, points=[], paths=[], guides=[], circles=[], note=''}) {
  const cloud = pointsIn({axes,points,paths,guides,circles});
  if (!cloud.length || cloud.some(p=>p.length!==2 || p.some(x=>!Number.isFinite(x)))) throw new Error(`Invalid plot: ${title}`);
  let [xmin,xmax] = padRange(Math.min(...cloud.map(p=>p[0])),Math.max(...cloud.map(p=>p[0])),0.135);
  let [ymin,ymax] = padRange(Math.min(...cloud.map(p=>p[1])),Math.max(...cloud.map(p=>p[1])),0.16);
  if (scaleEqual) {
    const dimRatio = (X1-X0)/(Y1-Y0);
    const xExtra = Math.max(0, (ymax-ymin)*dimRatio-(xmax-xmin))/2;
    const yExtra = Math.max(0, (xmax-xmin)/dimRatio-(ymax-ymin))/2;
    xmin-=xExtra;
    xmax+=xExtra;
    ymin-=yExtra;
    ymax+=yExtra;
  }
  const sx = x => clean(X0+(x-xmin)/(xmax-xmin)*(X1-X0));
  const sy = y => clean(Y1-(y-ymin)/(ymax-ymin)*(Y1-Y0));
  const line = ([x,y],[u,w],style) => `<line x1="${sx(x)}" y1="${sy(y)}" x2="${sx(u)}" y2="${sy(w)}" ${style}/>`;
  const tx = (x,y,value,attrs='') => `<text x="${clean(x)}" y="${clean(y)}" ${attrs}>${esc(value)}</text>`;
  const axisStyle = `stroke="${AXIS}" stroke-width="2"`;
  const screenPoints=points.map(([x,y,label])=>[sx(x),sy(y),label]);
  const boxes=axes?[
    {left:X1+7,right:X1+29,top:sy(0)-10,bottom:sy(0)+8},
    {left:sx(0)+7,right:sx(0)+30,top:Y0-18,bottom:Y0+1},
  ]:[];
  const labelCandidates=[[9,-10],[9,22],[-9,-10],[-9,22],[14,-28],[-14,-28],[13,37],[-13,37],[15,-44],[-15,44],[24,4],[-24,4]];
  const labels=screenPoints.map(([x,y,label])=>{
    if (!label) return '';
    const width=[...String(label)].reduce((w,c)=>w+(/[^\x00-\x7f]/.test(c)?15:9),0)+6;
    const options=labelCandidates.map(([dx,dy])=>{
      const right=dx>0;
      const left=x+dx-(right?0:width);
      const box={left,right:left+width,top:y+dy-16,bottom:y+dy+4};
      const clash=boxes.some(p=>box.left<p.right+3 && box.right>p.left-3 && box.top<p.bottom+3 && box.bottom>p.top-3);
      const covers = screenPoints.some(([u,w])=>u>box.left-3 && u<box.right+3 && w>box.top-3 && w<box.bottom+3);
      const outside=box.left<12 || box.right>WIDTH-12 || box.top<43 || box.bottom>411;
      return {dx,dy,right,box,pick:!clash&&!covers&&!outside};
    });
    const best=options.find(option=>option.pick)||options.find(({box})=>box.left>=12&&box.right<=WIDTH-12&&!boxes.some(p=>box.left<p.right&&box.right>p.left&&box.top<p.bottom&&box.bottom>p.top))||options[0];
    boxes.push(best.box);
    return tx(x+best.dx,y+best.dy,label,`fill="${INK}" font-size="16" font-weight="600" text-anchor="${best.right?'start':'end'}" stroke="white" stroke-width="3" paint-order="stroke" stroke-linejoin="round"`);
  }).join('');
  const tickText=(x,y,label,anchor)=>{
    const width=String(label).length*8+6;
    const left=anchor==='middle'?x-width/2:x-width;
    const right=left+width;
    const overlaps=boxes.some(box=>left<box.right+5&&right>box.left-5&&y-14<box.bottom+5&&y+4>box.top-5);
    return overlaps?'':tx(x,y,label,`fill="#475569" text-anchor="${anchor}" font-size="13"`);
  };
  let coordinateSystem='';
  if (axes) {
    for (const x of grid ? ticks(xmin,xmax) : []) {
      if (near(x,0)) continue;
      coordinateSystem += line([x,ymin],[x,ymax],'stroke="#e2e8f0"') + tickText(sx(x),Math.min(sy(0)+18,Y1+16),num(x),'middle');
    }
    for (const y of grid ? ticks(ymin,ymax) : []) {
      if (near(y,0)) continue;
      coordinateSystem += line([xmin,y],[xmax,y],'stroke="#e2e8f0"') + tickText(Math.max(sx(0)-10,X0-2),sy(y)+4,num(y),'end');
    }
    coordinateSystem += line([xmin,0],[xmax,0],axisStyle) + line([0,ymin],[0,ymax],axisStyle);
    coordinateSystem += `<path d="M ${X1-8} ${sy(0)-5} L ${X1} ${sy(0)} ${X1-8} ${sy(0)+5} M ${sx(0)-5} ${Y0+8} L ${sx(0)} ${Y0} ${sx(0)+5} ${Y0+8}" fill="none" ${axisStyle}/>`;
    coordinateSystem += tx(X1+11,sy(0)+5,'x',`fill="${AXIS}" font-size="17"`) + tx(sx(0)+10,Y0-2,'y',`fill="${AXIS}" font-size="17"`);
  }
  const drawPath=(coords, style) => {
    const value=coords.map(([x,y])=>`${sx(x)},${sy(y)}`).join(' ');
    return `<polyline points="${value}" fill="none" ${style} stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const picture=[
    ...paths.map((p,i)=>drawPath(p,`stroke="${COLORS[i%COLORS.length]}"`)),
    ...circles.map(([x,y,r,hidden])=>`<ellipse cx="${sx(x)}" cy="${sy(y)}" rx="${clean(sx(x+r)-sx(x))}" ry="${clean(sy(y)-sy(y+r))}" fill="none" ${hidden?GUIDE:`stroke="${BLUE}"`} stroke-width="2.8"/>`),
    ...guides.map(p=>drawPath(p,GUIDE)),
    ...screenPoints.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="${INK}" stroke="white" stroke-width="1.15"/>`),
    labels,
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/><g font-family="Microsoft YaHei, Noto Sans SC, Arial, sans-serif">${tx(24,31,title,`fill="${INK}" font-weight="700" font-size="23"`)}${coordinateSystem}${picture}${note?tx(24,434,note,`fill="${AXIS}" font-size="16"`):''}</g></svg>`;
}
export const art = (title, config, assist, note) => ({
  svg:figure({title, ...config}),
  solutionSvg:figure({...config, ...assist, title:`${title} · 题解图`, note}),
});
export const topic = (node, name, variants, make) => ({node,name,variants,make});
export function explanation({eye, model, steps, trap, review}) {
  if (steps.length!==3 || review.length!==2) throw new Error('Incomplete concise solution');
  return [
    `【① 破题眼】${eye}`,
    `【② 模型与辅助线/公式】${model}`,
    '【③ 干练阶梯推导】',
    ...steps.map((body,i)=>`Step ${i+1} ${body}`),
    `【④ 致命雷区】${trap}`,
    `复盘 1｜${review[0]}`,
    `复盘 2｜${review[1]}`,
  ].join('\n');
}
export function question({stem,answer,eye,model,steps,trap,review,diagram,distractors}) {
  if (!stem || !answer || !diagram) throw new Error('Question content missing');
  return {stem,answer,explanation:explanation({eye,model,steps,trap,review}),...diagram,distractors};
}
export function assemble(families, kind) {
  let sequence=0;
  return families.flatMap(family=>family.variants.map((parameters, vIndex)=>{
    const {distractors, ...entry}=family.make(...parameters);
    const index=++sequence;
    const questionType=kind==='big'?'solution':distractors?'choice':'blank';
    let options;
    if (distractors) {
      options=[...distractors];
      options.splice((index+vIndex)%4,0,entry.answer);
      if (options.length!==4 || new Set(options).size!==4) throw new Error(`Invalid math options ${family.name}: ${options.join(' | ')}`);
    }
    if (!entry.svg || !entry.solutionSvg) throw new Error(`Missing math diagram ${family.name}`);
    return {
      ...entry,
      id:`zk_final_math_${kind}_${String(index).padStart(3,'0')}`,
      subject:'math',
      nodeId:family.node,
      topic:family.name,
      kind,
      questionType,
      requiresProcessSvg:true,
      ...(options?{options}:{}),
    };
  }));
}

import { geographyTextbooks } from './geography-textbook.mjs';
import { earlyGeographySets } from './geography-choice-sets-a.mjs';
import { lateGeographySets } from './geography-choice-sets-b.mjs';

const ESCAPES = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' };
const esc = text => text.replace(/[&<>"]/g, char => ESCAPES[char]);
const outline = 'stroke="#244f61" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const arrow = (path, colour = '#a73724') => `<path d="${path}" stroke="${colour}" stroke-width="2.5" fill="none" marker-end="url(#tip${colour === '#a73724' ? 'r':'b'})"/>`;
const text = (x,y, label) => `<text x="${x}" y="${y}">${esc(label)}</text>`;
const svg = (title, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 224" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="610" height="224" rx="10" fill="#f9fbfc"/><defs><marker id="tipr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#a73724"/></marker><marker id="tipb" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0 0L8 3L0 6Z" fill="#246a88"/></marker></defs><g font-size="15" font-family="sans-serif" fill="#142f3c">${text(15,24,title)}${body}</g></svg>`;
const figures = {
  sea: svg('白天海风剖面（箭头表示空气运动）',
    `<path d="M30 164H318V207H30Z" fill="#c9e8f2"/><path d="M318 164H581V207H318Z" fill="#dfcb97"/><path ${outline} d="M30 164H581"/>`
    +arrow('M112 147H473','#246a88')+arrow('M474 143V61')+arrow('M460 58H114')+arrow('M107 62V141','#246a88')
    +text(56,191,'较冷海面')+text(371,191,'较暖陆面')+text(378,104,'陆上空气上升')+text(236,136,'近地面海风')),
  cold: svg('冷锋侧视示意（冷空气向暖空气一侧推进）',
    `<path d="M35 88L348 157H35Z" fill="#d8eaf1"/><path ${outline} d="M35 158H582M35 88L348 157"/><path d="M132 83l-10 35m36-26l-9 35m34-27l-9 36" stroke="#438aad" stroke-width="3"/>`
    +arrow('M80 141H270','#246a88')+arrow('M425 142Q340 127 287 107T205 64')+text(63,126,'冷空气')+text(413,115,'暖空气爬升')+text(325,185,'锋线')),
  runoff: svg('坡地降雨产流与下渗剖面',
    `<path d="M48 95L416 167H568V208H48Z" fill="#e0d0a3"/><path ${outline} d="M48 95L416 167H568"/>`
    +arrow('M161 45V103','#246a88')+arrow('M244 61V118','#246a88')+arrow('M182 124L239 135L313 149L400 166L526 166','#246a88')
    +arrow('M190 126L182 194')+arrow('M290 147L282 203')+text(104,44,'降水')+text(205,183,'下渗')+text(358,135,'坡面径流入沟')),
  fold: svg('同一岩层褶皱剖面（形态与地势分开读）',
    `<path d="M18 137Q93 151 145 130T250 130Q323 150 360 114T578 139" stroke="#7d978a" stroke-width="3" fill="none"/><path d="M18 157Q100 159 150 105T260 151Q329 198 384 155T578 153" stroke="#345e74" stroke-width="3" fill="none"/><path d="M18 182Q100 184 151 131T261 175Q329 223 385 179T578 178" stroke="#ae7538" stroke-width="3" fill="none"/><path d="M156 49V150M326 49V188" stroke="#a73724" stroke-dasharray="5 4"/>`
    +text(111,47,'岩层上拱')+text(292,47,'岩层下弯')+text(413,109,'现今地表线')),
  upwell: svg('离岸输运与近岸上升流剖面',
    `<path d="M28 116H459L486 146L581 192H28Z" fill="#cfeaf3"/><path ${outline} d="M28 116H459L486 146L581 192"/><path d="M461 115L581 88V192L486 146Z" fill="#d5b980"/>`
    +arrow('M425 104H144','#246a88')+arrow('M264 175Q369 171 430 130','#246a88')+text(173,89,'表层水离岸')+text(256,200,'深层水上涌')+text(489,82,'陆地')),
  delta: svg('河口三角洲平面示意（非比例尺图）',
    `<path d="M29 87H359L580 62V205H30Z" fill="#cae9f4"/><path d="M30 41H364L500 110L529 177L348 185H30Z" fill="#d9bc85"/><path d="M30 108Q155 97 252 126Q318 150 474 114M254 128Q397 147 513 174M306 139Q372 157 394 179" fill="none" stroke="#246a88" stroke-width="9"/>`
    +arrow('M49 107L224 120','#246a88')+text(82,83,'河流带来泥沙')+text(306,71,'分流河道')+text(441,57,'近岸海域')+text(440,206,'沙洲与浅滩')),
};

const letters = ['A','B','C','D'];
const correctOrders = [
  'BDACDABCBADCDCB','DCBABCDACDBABDA','ADBCADCBCBADBCD','CBDADCBABDABDAC',
  'BCADACDBCDABDBC','CABDBADCDABCABD','DACBABDCACBDBAD','ADBCCADBDABCDCA'
];
const distractorTypes = ['因果倒置','尺度错判','条件忽略'];
const physicalChapters = new Set([4,5,6,7,8,9,15,16,17,18,19]);
function causalFigure(chain) {
  const width = Math.floor((554 - (chain.length - 1) * 19) / chain.length);
  const chars = Math.max(8,Math.floor((width - 16)/15));
  return svg('自然地理要素传导示意', chain.map((value,index) => {
    const x = 28 + index * (width+19);
    const letters = Array.from(value);
    const lines = Array.from({length:Math.ceil(letters.length/chars)},(_,i) => letters.slice(i*chars,(i+1)*chars).join(''));
    return `<rect x="${x}" y="63" width="${width}" height="104" rx="8" fill="#e6f0ed" stroke="#42706b"/>${text(x+8,87,`步骤 ${index+1}`)}`
      + lines.map((line,i) => text(x+8,112+i*19,line)).join('')
      + (index+1<chain.length ? arrow(`M${x+width+2} 112H${x+width+16}`,'#246a88') : '');
  }).join(''));
}
function splitOption(value) {
  const delimiter = value.indexOf('~');
  if (delimiter < 1) throw new Error(`地理选项缺理由：${value}`);
  return [value.slice(0,delimiter), value.slice(delimiter+1)];
}
function recall(value) {
  const delimiter = value.indexOf('=');
  const display = value.slice(0,delimiter);
  const answer = value.slice(delimiter+1);
  if (delimiter < 1 || !display.includes('____') || !answer) throw new Error(`缺少地理默写挖空：${value}`);
  return { prompt:display, answer };
}
function expandCase(entry, paper, offset) {
  const [header, ...questions] = entry.trim().split(/\r?\n/).map(row => row.trim()).filter(Boolean);
  const [diagram, material] = header.split('|');
  if (!material || questions.length !== 3 || (diagram && !figures[diagram])) throw new Error('地理情境缺题或图：'+header);
  return questions.map((row, index) => {
    const fields = row.split('|');
    if (fields.length !== 9) throw new Error(`地理第${paper}套第${offset+index+1}题字段数：${fields.length}`);
    const [key,ask,correct,...rest] = fields;
    const [id,textbookKey] = key.split(';');
    if (!geographyTextbooks[textbookKey]) throw new Error('缺地理教材坐标：'+key);
    const correctIndex = letters.indexOf(correctOrders[paper-1][offset+index]);
    const options = rest.slice(0,3).map((value,n) => {
      const [option,reason] = splitOption(value);
      const type = reason.startsWith('[') && reason.includes(']') ? reason.slice(1,reason.indexOf(']')) : distractorTypes[n];
      return { text:option, reason:reason.startsWith('[') ? reason.slice(reason.indexOf(']')+1) : reason, type };
    });
    const [solution,reason] = splitOption(correct);
    options.splice(correctIndex,0,{ text:solution,reason,type:'正答' });
    const chain = rest[3].split('>');
    if (chain.length<3) throw new Error('地理传导链至少三步：'+row);
    const diagramSvg = diagram ? figures[diagram] : physicalChapters.has(Number(id.match(/^c(\d+)_/)[1])) ? causalFigure(chain) : '';
    return {paper,number:offset+index+1,nodeId:'senior_geo_'+id,textbookKey,
      stem:material+'\n'+ask,options,correctIndex,chain,recitation:rest.slice(4).map(recall),
      ...(diagramSvg ? {diagramSvg,diagramPlacement:'analysis'}:{}),
      difficulty:index===2 ? '中等' : '基础'
    };
  });
}
export const geographyChoices = [...earlyGeographySets,...lateGeographySets].flatMap((cases, i) => {
  if (cases.length !== 5) throw new Error('每套地理选择须有五个情境组');
  return cases.flatMap((entry,j) => expandCase(entry,i+1,j*3));
});

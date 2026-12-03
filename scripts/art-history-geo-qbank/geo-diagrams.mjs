const escape = text => String(text).replace(/[&<>"]/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' })[char]);

export function geographyFlowSvg(chain) {
  const labels = chain;
  const height = 24 + labels.length * 68;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 ${height}" width="580" height="${height}" role="img" aria-label="地理要素传导链">
    <rect width="580" height="${height}" rx="10" fill="#f3f8f9"/>
    ${labels.map((label, index) => {
      const y = 12 + index * 68;
      const chars = [...label];
      const first = chars.slice(0, 34).join('');
      const second = chars.slice(34).join('');
      return `<rect x="28" y="${y}" width="524" height="49" rx="8" fill="#ffffff" stroke="#2f6872"/>
      <text x="290" y="${y+(second?19:30)}" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#123c45">${escape(first)}${second ? `<tspan x="290" dy="18">${escape(second)}</tspan>` : ''}</text>
      ${index < labels.length-1 ? `<path d="M290 ${y+52}v12m-5-5 5 5 5-5" stroke="#ad491b" stroke-width="2" fill="none"/>` : ''}`;
    }).join('')}
  </svg>`;
}

export function validateDiagram(svg) {
  if (typeof svg !== 'string' || !/^\s*<svg\b/i.test(svg) || !/<\/svg>\s*$/i.test(svg)
    || !/\bviewBox\s*=/.test(svg) || !/<(?:path|line|polyline|polygon|rect|circle|ellipse)\b/i.test(svg)
    || /\b(?:href|src|on\w+)\s*=|url\s*\(\s*(?!#)|<!|<\?/i.test(svg)
    || ![...svg.matchAll(/<\/?([a-zA-Z][\w:-]*)\b/g)].every(match =>
      ['svg','g','path','line','polyline','polygon','rect','circle','ellipse','text','tspan','defs','marker','title','desc','linearGradient','stop','clipPath'].includes(match[1]))) {
    throw new Error('过程图须为纯内联且可独立渲染的 SVG');
  }
  const stack = [];
  for (const token of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)(?:\s+[^<>]*?)?\s*(\/?)>/g)) {
    if (token[1]) {
      if (stack.pop() !== token[2]) throw new Error('SVG 标签闭合顺序无效');
    } else if (!token[3]) stack.push(token[2]);
  }
  if (stack.length) throw new Error('SVG 标签未闭合');
}

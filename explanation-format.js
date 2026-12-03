// Shared by the browser's classic scripts and the Node question importer.
(() => {
  'use strict';

  const GEO_SCORING_HEADING = '【评分细则拆解与踩点诊断】';
  const GEO_RELATED_HEADING = '【相关知识点】';
  const SENIOR_GEO_MODULES = [
    ['【区域定位与空间尺度】'],
    ['【图文信息解码（审题破局点）】', '【图文信息解码】'],
    ['【地理过程与因果链推演（综合思维）】', '【地理过程与因果链推演】'],
    ['【选项逐一诊断与命题陷阱拆解】', '【选项逐一诊断与陷阱拆解】'],
    ['【人教版高中地理教材溯源】'],
    ['【高考名师延展与思维升华】']
  ];
  const SENIOR_GEO_HEADINGS = Object.freeze([...SENIOR_GEO_MODULES.flat(), GEO_SCORING_HEADING, GEO_RELATED_HEADING]);

  const SENIOR_EN_PART_HEADERS = Object.freeze([
    '【第一部分：逐题答案与正误全析】',
    '【第二部分：语篇深度精读拓展】'
  ]);
  const SENIOR_EN_DIMENSIONS = Object.freeze([
    {
      key: 'part1',
      label: '第一部分：逐题答案与正误全析',
      headings: ['【逐题答案与选项全析】']
    },
    {
      key: 'part2',
      label: '第二部分：语篇深度精读拓展',
      headings: [
        '【全篇逐句对照翻译】',
        '【逐句语法结构详细剖析】',
        '【超初中词汇列表精讲】',
        '【本篇重点语法点专题精讲】',
        '【高考实战解题策略】'
      ]
    }
  ]);
  const SENIOR_EN_HEADINGS = Object.freeze(SENIOR_EN_DIMENSIONS.flatMap(d => d.headings));

  const mathClosers = { '$$': '$$', '$': '$', '\\(': '\\)', '\\[': '\\]' };

  // Keep complete KaTeX spans as a single text node, including their original delimiters.
  function splitExplanationMath(value) {
    const source = String(value ?? '');
    const parts = [];
    const openings = /\$\$?|\\\(|\\\[/g;
    let start = 0;
    for (let match; (match = openings.exec(source));) {
      let slashCount = 0;
      for (let i = match.index - 1; i >= 0 && source[i] === '\\'; i--) slashCount++;
      if (slashCount % 2) continue;

      const close = mathClosers[match[0]];
      let depth = 0;
      for (let i = openings.lastIndex; i < source.length; i++) {
        if (!depth && source.startsWith(close, i)) {
          if (start < match.index) parts.push({ text: source.slice(start, match.index), isMath: false });
          start = i + close.length;
          parts.push({ text: source.slice(match.index, start), isMath: true });
          openings.lastIndex = start;
          break;
        }
        if (source[i] === '\\') i++;
        else if (source[i] === '{') depth++;
        else if (source[i] === '}' && depth) depth--;
      }
    }
    if (start < source.length) parts.push({ text: source.slice(start), isMath: false });
    return parts;
  }

  // An editorial note starts a sentence or a line. Ordinary instructions such as
  // “沿箭头核对流向” and the textbook teaching module remain part of the explanation.
  const sourceLabel = /(?:本题)?答案(?:核对|校对|复核|核验)(?:依据|来源)(?:\*\*)?[ \t　]*(?:为|是|[：:])/;
  const internalLabel = /内部(?:质检|核对|校对|复核|审核)(?:备注|说明|记录)?/;
  const editorialNote = new RegExp(
    String.raw`(?:^|(?<=[。！？；;\r\n]))[ \t　]*(\*\*)?` +
    `(?:${sourceLabel.source}|【${internalLabel.source}】(?:\\*\\*)?[：:]?|${internalLabel.source}[：:])` +
    String.raw`[^。！？\r\n]*?(?:[。！？]|(?=\*\*【|【|[\r\n]|$))(?:\1(?!【))?`, 'gu'
  );

  function cleanStudentExplanation(value) {
    return splitExplanationMath(value).map(({ text, isMath }) => {
      if (isMath) return text;
      const clean = text.replace(editorialNote, '')
        .replace(/^[ \t　]*(?:[—―⸺][ \t　]*){2,}(?=\r?$)/gm, '')
        .replace(/⸺/g, '——')
        .replace(/[—―](?:[ \t　]*[—―])+/g, '——');
      if (clean === text) return text;
      return clean.replace(/(\r\n|\n|\r(?!\n))(?:[ \t　]*(?:\r\n|\n|\r(?!\n))){2,}/g, '$1$1');
    }).join('');
  }

  const api = {
    SENIOR_GEO_HEADINGS,
    SENIOR_GEO_MODULES,
    GEO_SCORING_HEADING,
    GEO_RELATED_HEADING,
    SENIOR_EN_PART_HEADERS,
    SENIOR_EN_DIMENSIONS,
    SENIOR_EN_HEADINGS,
    cleanStudentExplanation,
    splitExplanationMath
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.MingshiExplanation = api;
})();

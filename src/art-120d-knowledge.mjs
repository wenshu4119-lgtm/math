const SUBJECT_ALIASES = {
  physics: 'phys', chemistry: 'chem', biology: 'bio'
};
const LINK_ID = /^[A-Za-z0-9_.:-]{1,150}$/;
const GENERIC = /原题练习|原题第\s*\d+\s*题|见原题选项|参考答案|阅读材料.?回答问题|下列说法(?:中)?(?:正确|错误)的?是|下列选项|完成下列各题|根据材料|选择正确的选项/gu;
const BOOK_HEADING = /^(?:第[一二三四五六七八九十百零\d]+[章节单元模块篇部分卷册课]|(?:专题|考点|题组|知识点|必背知识清单|句型|模块|单元|练习题?|例题|真题|能力突破|基础训练|靶向精训)[一二三四五六七八九十百零\d]*|\d+(?:\.\d+)*\s*[.、:：)]?)\s*[:：.、\-]?\s*/u;
const TERM_REPLACEMENTS = [
  [/器变压/gu, '变压器'], [/单调性和最值|单调性与最值/gu, '单调性最值'], [/充分条件与必要条件/gu, '充分必要条件'],
  [/经度和纬度|经度与纬度/gu, '经纬度'], [/遗传信息的传递和表达/gu, '遗传信息传递表达'],
  [/宇宙|字宙/gu, '宇宙']
];
const TOPIC_HINTS = [
  [/词语.*熟语|成语的使用|正确使用词语/u, '词语辨析 成语感情色彩 成语适用对象 成语积累'],
  [/特殊句式/u, '强调句 部分倒装 完全倒装 祈使句 省略'],
  [/词缀助记|词形转换|用所给词的适当形式填空/u, '词缀扩展词性 否定前缀 名词后缀 词性转换'],
  [/名篇名句默写|限定篇目默写/u, '理解性默写 情景默写 限定句意找原句'],
  [/边塞征戍/u, '边塞军旅 边塞诗'],
  [/酬和赠答/u, '赠答诗 送别 惜别'],
  [/组成细胞.*无机物/u, '水分状态 自由水 结合水 无机盐 鲜干质量'],
  [/细胞器.*分工/u, '分泌蛋白 核糖体 内质网 高尔基体 线粒体 叶绿体'],
  [/细胞生活的环境|内环境稳态/u, '体液组织液 血浆淋巴 水盐平衡 抗利尿激素'],
  [/基因的表达.*性状/u, '基因表达 转录 翻译 中心法则 遗传信息'],
  [/地图三要素/u, '比例尺 比例尺换算 方向判读 图例'],
  [/常用逻辑用语/u, '充分必要条件 充要条件 全称量词 存在量词'],
  [/匀变速直线运动/u, '加速度 速度时间关系 位移时间关系'],
  [/烃的衍生物/u, '醇 醛 酚 羧酸 酯 乙醇 乙酸'],
  [/核原子|原子核/u, '原子核 原子结构 核式结构 卢瑟福'],
  [/平抛运动/u, '平抛运动 水平位移 自由落体 运动合成'],
  [/遗传的分子基础|遗传信息传递表达/u, 'DNA复制 转录 翻译 基因表达'],
  [/限制酶|基因工程/u, '基因工程 基因重组 重组DNA'],
];
const LOW_SIGNAL = new Set([
  '考点', '专题', '题组', '选择', '正确', '错误', '下列', '材料', '相关', '基本', '基础', '综合', '应用', '分析', '训练',
  '例题', '运用', '过程', '方法', '问题', '特点', '性质', '关系', '理解', '概念', '主要', '内容', '变化', '结合', '的一', '有关'
]);

export const normalizeArt120dSubject = value => typeof value !== 'string' ? '' : Object.hasOwn(SUBJECT_ALIASES,value) ? SUBJECT_ALIASES[value] : value;

function clean(value) {
  let text = String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/\{\{(?:image|blank)(?::\d+)?\}\}/gu, ' ')
    .replace(GENERIC, ' ')
    .replace(/\\[a-z]{2,}/gi, ' ')
    .replace(/\s+/gu, ' ');
  for (const [pattern, replacement] of TERM_REPLACEMENTS) text = text.replace(pattern, replacement);
  return text.trim();
}

function heading(value) {
  const text = clean(value).replace(/^[§【《『“"\s]+|[】》』”"\s]+$/gu, '');
  return text.replace(BOOK_HEADING,'').replace(/^(?:题组|练习|提高|类题|课时训练|基础巩固|题型综练|阶段检测[卷鬈]|综合检测|基础练|提升练|巩固练)(?:[\s()一二三四五六七八九十\d]+)?$/gu,'').trim();
}

function terms(value) {
  const text = clean(value);
  const tokens = new Set();
  for (const chain of text.match(/[\p{Script=Han}]{2,}/gu) ?? []) {
    for (let index = 0; index < chain.length - 1; index++) {
      for (const size of [2, 3, 4]) {
        const term = chain.slice(index, index + size);
        if (term.length === size && !LOW_SIGNAL.has(term) && !/^[的了是及和与或对之为由其本各将]/u.test(term)) tokens.add(term);
      }
    }
  }
  for (const word of text.match(/\b[a-z][a-z0-9_-]{2,}\b/gu) ?? []) {
    if (!/^(?:the|and|for|with|its|this|that|from|were|was|are|into|which|there|have|their|your|given|read|then|not)$/u.test(word)) {
      tokens.add(word);
    }
  }
  return tokens;
}

function tokenWeight(token) {
  if (/^[a-z]/u.test(token)) return Math.min(3.6, 1.5 + token.length / 5);
  return token.length === 4 ? 2.25 : token.length === 3 ? 1.45 : 0.85;
}

function countContent(value, max = 660) {
  return String(value ?? '').slice(0, max);
}

function titleFromArtCard(row) {
  const chapter = String(row.chapter ?? '').trim();
  const firstLine = String(row.teacher_recite_content ?? '').split(/\r?\n/u)
    .map(line => line.trim()).find(line => /[^\s{}\d]/u.test(line));
  return countContent(chapter || firstLine || row.volume || '默写卡', 110);
}

export function art120dCorpusCandidates({artCards = [], legacyCards = [], guides = []}) {
  return {
    cards: [
      ...artCards.map(row => ({
        id: 'art-100d:' + row.item_id,
        title: titleFromArtCard(row), subject: row.subject_key, chapter: row.volume,
        content: countContent(row.teacher_recite_content), stage: 'senior'
      })),
      ...legacyCards.map(row => ({
        id: 'legacy:' + row.kb_id,
        title: row.title, subject: row.subject_key, chapter: '',
        content: countContent([row.plain_definition,row.formula_or_template].filter(Boolean).join(' ')),
        stage: String(row.node_id || '').startsWith('junior') ? 'junior' : 'senior'
      }))
    ],
    guides: guides.filter(row => ['senior','junior'].includes(row.stage) && row.review_status === 'approved').map(row => ({
      id: row.section_id, title: row.title, subject: row.subject_key, chapter: row.chapter,
      content: countContent([row.topics,row.overview].filter(Boolean).join(' ')), stage: row.stage
    }))
  };
}

function candidateIndex(candidates) {
  const groups = new Map();
  for (const candidate of candidates) {
    const {id,title,subject,chapter,content,stage} = candidate;
    if (typeof id !== 'string' || !LINK_ID.test(id) || !title || !subject) continue;
    const key = normalizeArt120dSubject(subject);
    const group = groups.get(key) ?? { candidates: [], postings: new Map() };
    if (!groups.has(key)) groups.set(key, group);
    const titles = terms(heading(title));
    const chapters = terms(heading(chapter));
    const contents = terms(countContent(content));
    const cooked = { id, title, stage, name: heading(title), chapter: heading(chapter), titles, chapters, contents };
    group.candidates.push(cooked);
    for (const token of new Set([...titles, ...chapters, ...contents])) {
      const posting = group.postings.get(token) ?? [];
      posting.push({candidate:cooked,title:titles.has(token),chapter:chapters.has(token)});
      group.postings.set(token,posting);
    }
  }
  return groups;
}

export function prepareArt120dKnowledge({cards = [], guides = []}) {
  return {cardIndex: candidateIndex(cards), guideIndex: candidateIndex(guides)};
}

function topicHeadings(question) {
  const module = question.module || question.chapter || '';
  const pieces = Array.from(new Set(String(module).split(/[·•｜|/]/u).map(heading).filter(text => text.length >= 2)));
  const primary = pieces.at(-1) || '';
  const hints = TOPIC_HINTS.filter(([pattern]) => pattern.test(primary)).map(([,text]) => text).join(' ');
  const contextual = countContent([question.stem,question.content,question.sourceReviewText,question.analysis].filter(Boolean).join(' '), 850);
  return { pieces, primary, hints, contextual };
}

function exactTopic(value, topic) {
  if (Math.min(value.length, topic.length) < 2) return 0;
  if (value === topic && (/^[\p{Script=Han}]{2,}$/u.test(topic) || topic.length >= 4)) return topic.length >= 4 ? 28 : 16;
  if (topic.length >= 4 && value.includes(topic)) return 20;
  if (value.length >= 4 && topic.includes(value)) return 17;
  return 0;
}

function scoreCandidate(candidate, query, matched) {
  let points = 0;
  let contextPoints = 0;
  let focusedPoints = 0;
  let focusedLongest = 0;
  let directFocus = 0;
  let contextTitleLongest = 0;
  let exactVocabulary = false;
  let maxExact = 0;
  let primaryOverlap = 0;
  let contextualOverlap = 0;
  let longest = 0;
  for (const {token,queryWeight,title,chapter,rarity} of matched) {
    const localWeight = (title ? 2.9 : chapter ? 1.45 : 1) * queryWeight * tokenWeight(token) * rarity;
    if (queryWeight >= 1) points += localWeight;
    else contextPoints += localWeight;
    if (query.focus.has(token)) {
      focusedPoints += localWeight;
      if (title) directFocus = Math.max(directFocus,token.length);
      if (title || chapter || token.length >= 4) focusedLongest = Math.max(focusedLongest, token.length);
    }
    if (queryWeight >= 1 && (title || chapter)) primaryOverlap++;
    if (queryWeight < 1 && (title || chapter)) contextualOverlap++;
    if (queryWeight < 1 && title && rarity >= 2) {
      contextTitleLongest = Math.max(contextTitleLongest,token.length);
      if (candidate.name === token && /^[a-z][a-z-]{3,}$/u.test(token) && rarity >= 3.8) exactVocabulary = true;
    }
    if (queryWeight >= 1) longest = Math.max(longest, token.length);
  }
  for (const topic of query.pieces) {
    const titleExact = exactTopic(candidate.name, topic);
    const chapterExact = exactTopic(candidate.chapter, topic) * 0.65;
    maxExact = Math.max(maxExact, titleExact, chapterExact);
  }
  const hasFocus = focusedLongest >= 3 && focusedPoints >= 8 || focusedLongest >= 2 && focusedPoints >= 13;
  const topicalEvidence = maxExact >= 12 || longest >= 4 && (primaryOverlap >= 2 || points >= 24) ||
    longest >= 3 && primaryOverlap >= 2 && points >= 20;
  const contextEvidence = contextualOverlap >= (query.pieces.length ? 5 : 3) && contextPoints >= (query.pieces.length ? 20 : 12);
  const contextualTitleEvidence = contextTitleLongest >= 4 && contextPoints >= 13;
  const confidence = exactVocabulary || (query.focus.size ? hasFocus && topicalEvidence || contextEvidence && (hasFocus || focusedPoints > 4 || contextualTitleEvidence) : topicalEvidence || contextEvidence || contextualTitleEvidence);
  const stageFactor = candidate.stage === 'junior' ? 0.72 : 1;
  const cappedContext = Math.min(contextPoints, query.pieces.length ? 30 : 60);
  const shortMatch = directFocus === 2 && focusedPoints >= 16;
  return {score: (points + maxExact + cappedContext + (exactVocabulary ? 22 : 0)) * stageFactor, confidence,
    topicTitleMatch: directFocus >= 4 || directFocus >= 3 && focusedPoints >= 24,
    focus: focusedLongest >= 3 || shortMatch ? focusedPoints : 0};
}

function rank(question, index, guide = false) {
  const group = index.get(normalizeArt120dSubject(question.subject_key ?? question.subjectKey ?? question.subject));
  if (!group?.candidates.length) return [];
  const {pieces, primary, hints, contextual} = topicHeadings(question);
  const weights = new Map();
  const register = (tokens, weight) => {
    for (const token of tokens) weights.set(token, Math.max(weights.get(token) ?? 0, weight));
  };
  pieces.slice(0,-1).forEach(topic => register(terms(topic), 0.72));
  const topicTerms = terms(primary);
  const hintTerms = terms(hints);
  register(topicTerms, 2);
  register(hintTerms, 1.35);
  register(terms(contextual), pieces.length ? 0.26 : 0.72);
  const focus = new Set([...topicTerms, ...hintTerms]);
  const byCandidate = new Map();
  for (const [token,queryWeight] of weights) {
    const entries = group.postings.get(token);
    if (!entries) continue;
    const rarity = Math.log1p(group.candidates.length / entries.length);
    for (const {candidate,title,chapter} of entries) {
      const matched = byCandidate.get(candidate) ?? [];
      matched.push({token,queryWeight,title,chapter,rarity});
      byCandidate.set(candidate,matched);
    }
  }
  const scored = Array.from(byCandidate,([candidate,matched]) => ({candidate,...scoreCandidate(candidate,{pieces,focus},matched)}));
  const eligible = scored.filter(item => item.confidence && item.score >= (guide ? 11 : 9) &&
    !(/匀变速直线运动/u.test(primary) && /匀速直线运动/u.test(item.candidate.name)));
  const preferred = guide ? eligible.filter(item => item.candidate.stage !== 'junior') : eligible;
  const pool = preferred.length ? preferred : eligible.filter(item => item.topicTitleMatch);
  const compared = pool.sort((left,right) => right.score-left.score || (left.candidate.id < right.candidate.id ? -1 : left.candidate.id > right.candidate.id ? 1 : 0));
  const chosen = [];
  const names = new Set();
  for (const item of compared) {
    if (item.score < compared[0].score * 0.68) break;
    const { id, title, name } = item.candidate;
    if (names.has(name) || chosen.some(link => link.id === id)) continue;
    chosen.push({id,title});
    names.add(name);
    if (chosen.length === (guide ? 1 : 2)) break;
  }
  return chosen;
}

export function selectArt120dLinks(question, corpus) {
  const {cardIndex,guideIndex} = corpus?.cardIndex ? corpus : prepareArt120dKnowledge(corpus || {});
  return {linked_cards: rank(question, cardIndex), linked_guides: rank(question, guideIndex, true)};
}

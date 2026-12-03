import { verifiedVocabulary } from './english-textbook.mjs';

const marks = { cloze: 15, reading: 10, restoration: 10, grammar: 10, writing: 15, supplement: 5 };
const kinds = {
  cloze: ['完形填空', '先通读并找清人物目标和变化，再回到空位比较词义、搭配与句法。选完后按故事的先后重读一遍。'],
  reading: ['阅读理解', '先读题干里的专名、数字或指代词，再回段落定位。概括类问题要覆盖人物行动和文章最后落点。'],
  restoration: ['阅读还原', '先看空前空后的代词、时间和逻辑关系，定下已知的前后指向；用不共存的那项作排除校验。'],
  grammar: ['语法填空', '辨空缺的句子成分，再结合给词和时间线决定动词形式、连接词、冠词或词形。每空只填所要求的一个词。'],
  writing: ['书面表达', '把任务对象、情境和要求先写完整。使用一个明确的经过说明改变，让经验落到可观察的行动。'],
  supplement: ['综合书面拓展（另计训练）', '结合交际目的定位必要信息。答案要说清依据、行动或限制条件；符合语境的同义表达可得分。']
};
const letters = 'ABCDEF';

export function passage(raw) {
  return raw.trim().split(/\r?\n/).filter(Boolean).map(line => {
    const [original, plain, structure, link] = line.split('|').map(value => value.trim());
    if (!original || !plain) throw new Error('语篇双语行不完整：'+line);
    return { original, plain, structure, link };
  });
}

function mix(items, offset, reverse) {
  const rotated = items.slice(offset).concat(items.slice(0, offset));
  return reverse ? rotated.reverse() : rotated;
}

function questionLines(raw) {
  return raw.trim().split(/\r?\n/).filter(Boolean).map(line => line.split('|').map(value => value.trim()));
}

const wordBoundary = word => new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?=[^a-z]|$)`, 'i');
const escapeBlank = (no) => `（${String(no).padStart(2, '0')}）________`;

function vocabularyFor(lines, source) {
  const text = lines.map(row => row.original).join(' ');
  const out = [];
  for (const row of verifiedVocabulary) {
    if (!wordBoundary(row.word).test(text)) continue;
    out.push(row);
  }
  if (out.length < 6) throw new Error(`${source} 可回指原文的已核验词汇只有 ${out.length} 个：${out.map(row => row.word).join(', ')}`);
  return out.slice(0, 8);
}

function entry(paper, no, kind, title, visibleLines, completedLines, itemCount, questions, itemAnalysis, context, answer) {
  const source = `第${paper}套 / ${no}：${title}`;
  const vocab = vocabularyFor(completedLines, source);
  const translations = completedLines.map(({ original, plain }) => ({ original, plain }));
  const sentences = completedLines.filter(row => row.structure).map(({ original, structure, plain }) => ({ original, structure, plain }));
  if (sentences.length < 2) throw new Error(`${source} 必须有两条对应原文的难句精析`);
  const enToCn = sentences.slice(0, 2).map(row => ({ prompt: row.original, answer: row.plain }));
  const cnToEn = sentences.slice(-2).reverse().map(row => ({ prompt: row.plain, answer: row.original }));
  const [name, method] = kinds[kind];
  const stem = [title, ...visibleLines, '', questions].join('\n');
  const sections = [
    { heading: '文体与解题策略', body: `${name}，${itemCount} 个单元内小题，本题组 ${marks[kind]} 分。${method}` },
    { heading: '语篇脉络和证据入口', body: context },
    { heading: '各题答案及推理', body: itemAnalysis.join('\n') },
    { heading: '整篇逐句翻译', body: translations.map((row, index) => `${index+1}．${row.original}\n译文：${row.plain}`).join('\n\n') },
    { heading: '长句成分与两步译法', body: sentences.map(row => `${row.original}\n拆解：${row.structure}\n白话：${row.plain}`).join('\n\n') },
    { heading: '教材词汇与易混辨析', body: vocab.map(row => `${row.word}｜${row.pos} ${row.meaning}｜词族：${row.wordFamily}｜辨析：${row.confusable}｜${row.textbookRef}`).join('\n') },
    { heading: '双向语言过关', body: [...enToCn.map(row => `英译汉：${row.prompt}\n参考：${row.answer}`),
      ...cnToEn.map(row => `汉译英：${row.prompt}\n参考：${row.answer}`)].join('\n\n') }
  ];
  return { no, kind, title, stem, type: '解答', answer, points: marks[kind],
    study: { itemCount, sections, translations, vocab, sentences, bilingual: { enToCn, cnToEn } } };
}

export function cloze(paper, title, context, raw) {
  const lines = passage(raw);
  const items = [];
  const visible = lines.map(row => row.original.replace(/\[([^\[\]]+)\]/g, (_whole, body) => {
    const [correct, ...rest] = body.split('/').map(str => str.trim());
    const reason = rest.pop();
    if (!correct || rest.length !== 3 || new Set([correct,...rest]).size !== 4 || !reason) throw new Error(title+' 完形选项异常：'+body);
    const index = items.length;
    const opts = mix([correct,...rest], (paper+index*3)%4, index%2===0);
    items.push({ correct, opts, letter: letters[opts.indexOf(correct)], reason });
    return escapeBlank(items.length);
  }));
  if (items.length !== 15) throw new Error(`${title} 完形空格 ${items.length}/15`);
  const complete = lines.map(row => ({ ...row, original: row.original.replace(/\[([^/]+)\/[^\]]+\]/g, '$1') }));
  const choices = items.map((item,index) => `${index+1}. ${item.opts.map((choice, n) => `${letters[n]}. ${choice}`).join('　')}`);
  const analysis = items.map((item,index) => `${index+1}. ${item.letter} ${item.correct}。${item.reason}`);
  return entry(paper, 1, 'cloze', title, visible, complete, 15, choices.join('\n'), analysis, context,
    items.map((item,index) => `${index+1}. ${item.letter} ${item.correct}`).join('；'));
}

export function reading(paper, no, title, context, text, rawQuestions) {
  const lines = passage(text);
  const items = questionLines(rawQuestions);
  if (items.length !== 5 || items.some(row => row.length !== 7 || !/^[A-D]$/.test(row[5]) || new Set(row.slice(1,5)).size!==4)) throw new Error(title+' 阅读题数据错');
  const questions = items.map(([ask,...opts],index) => `${index+1}. ${ask}\n${opts.slice(0,4).map((choice,n)=>`${letters[n]}. ${choice}`).join('　')}`).join('\n');
  const analysis = items.map(([ask,...rest],index) => `${index+1}. ${rest[4]} ${rest[letters.indexOf(rest[4])]}。${rest[5]}`);
  return entry(paper,no,'reading',title,lines.map(row=>row.original),lines,5,questions,analysis,context,
    items.map(([ask,...rest],index)=>`${index+1}. ${rest[4]} ${rest[letters.indexOf(rest[4])]}`).join('；'));
}

export function restoration(paper, title, context, raw, decoy, decoyReason) {
  const lines = passage(raw);
  const removed=[];
  const visible = lines.map(row => {
    if (!row.original.startsWith('*')) return row.original;
    row.original = row.original.slice(1);
    if (!row.link) throw new Error(title+' 缺衔接证据 '+row.original);
    removed.push(row);
    return escapeBlank(removed.length);
  });
  if(removed.length!==5||!decoy||!decoyReason)throw new Error(title+' 还原题未满足5空与干扰项');
  const opts=mix([...removed.map(row=>row.original),decoy],(paper*3)%6,paper%2===1);
  const answer=removed.map((row,i)=>`${i+1}. ${letters[opts.indexOf(row.original)]} ${row.original}`);
  const reasons=removed.map((row,i)=>`${answer[i]} ${row.link}`);
  reasons.push(`多余项 ${letters[opts.indexOf(decoy)]}。${decoyReason}`);
  return entry(paper,5,'restoration',title,visible,lines,5,opts.map((item,i)=>`${letters[i]}. ${item}`).join('\n'),reasons,context,answer.join('\n'));
}

export function grammar(paper, title, context, raw) {
  const lines=passage(raw);
  const items=[];
  const visible=lines.map(row=>row.original.replace(/\[([^\[\]]+)\]/g,(_whole, body)=>{
    const [answer, hint, reason]=body.split('/');
    if (!answer || reason?.length < 7 || reason == null || hint == null) throw new Error('语法提示不全：'+body);
    items.push({answer,reason});
    return `${escapeBlank(items.length)}${hint ? ` (${hint})`:''}`;
  }));
  if(items.length!==10)throw new Error(`${title} 语法空格 ${items.length}/10`);
  const complete=lines.map(row=>({...row,original:row.original.replace(/\[([^/]+)\/[^\]]+\]/g,'$1')}));
  return entry(paper,6,'grammar',title,visible,complete,10,'每空填一个恰当的单词。有括号提示时应使用所给词的正确形式。',
    items.map((row,i)=>`${i+1}. ${row.answer}。${row.reason}`),context,items.map((row,i)=>`${i+1}. ${row.answer}`).join('；'));
}

export function writing(paper, title, context, prompt, model, rubric) {
  const lines=passage(model);
  if (rubric.length!==3) throw new Error(title+' 作文标准需内容、语言和连贯各一项');
  return entry(paper,7,'writing',title,[prompt],lines,1,'请用英语写一篇80—100词的短文，完成给定任务。请勿使用真实姓名或校名。',
    [`内容 8 分｜${rubric[0]}`,`语言 4 分｜${rubric[1]}`,`组织 3 分｜${rubric[2]}`],context,lines.map(row=>row.original).join('\n'));
}

export function supplement(paper, no, title, context, raw, shortQuestions) {
  const lines=passage(raw);
  const items=questionLines(shortQuestions);
  if (!items.length || items.some(row => row.length!==4 || Number(row[2])<1) || items.reduce((sum,row)=>sum+Number(row[2]),0)!==5) throw new Error(title+' 拓展题采分不守恒');
  return entry(paper,no,'supplement',title,lines.map(row=>row.original),lines,items.length,
    items.map((row,i)=>`${i+1}. ${row[0]} (${row[2]} marks)`).join('\n'),
    items.map((row,i)=>`${i+1}. ${row[1]}（${row[2]}分）｜${row[3]}`),context,items.map((row,i)=>`${i+1}. ${row[1]}`).join('\n'));
}

export function paper(number, title, questions) {
  if (questions.length!==9||questions.reduce((sum,row)=>sum+row.points,0)!==90) throw new Error(title+' 卷面题量或分值异常');
  return {number,title,questions};
}

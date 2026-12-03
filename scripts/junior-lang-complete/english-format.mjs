import { verifiedVocabulary } from '../junior-rollout/english-textbook.mjs';
import { withLookalike } from './english-lookalikes.mjs';

const letters = 'ABCDEF';
const basicWords = new Set(['time', 'people', 'put', 'make', 'small', 'after', 'help', 'think', 'tell', 'before', 'take', 'give', 'ask', 'door', 'minute', 'first', 'again']);
const wordOrder = [...verifiedVocabulary.filter(({ word }) => !basicWords.has(word)),
  ...verifiedVocabulary.filter(({ word }) => basicWords.has(word))].map(withLookalike);

function splitRows(raw) {
  return raw.trim().split(/\r?\n/).filter(Boolean).map(line => line.split('|').map(part => part.trim()));
}

function passage(raw) {
  return splitRows(raw).map(([original, plain, structure, link]) => {
    if (!original || !plain) throw new Error(`语篇缺少英汉对照 ${original}`);
    return { original, plain, structure, link };
  });
}

function findWords(title, lines) {
  const tokens = new Set(lines.flatMap(({ original }) => original.toLowerCase().match(/[a-z]+/g)));
  const words = wordOrder.filter(({ word, wordFamily }) => {
    const forms = wordFamily.split('；').flatMap(value => {
      const matched = value.match(/^[a-z]+(?:\/[a-z]+)?(?=$|[ (\u4e00-\u9fff])/i);
      if (!matched || (matched[0] === value && !matched[0].startsWith(word))) return [];
      return matched[0].split('/').filter(token => token.startsWith(word.slice(0, 3)));
    });
    return [word, `${word}s`, `${word}es`, ...forms].some(form => tokens.has(form));
  }).slice(0, 8);
  if (words.length < 6) throw new Error(`${title} 仅有 ${words.length} 个已核对教材页码的语篇词 ${words.map(({ word }) => word).join(', ')}`);
  return words;
}

function addStudy(title, lines, explanation) {
  const translations = lines.map(({ original, plain }) => ({ original, plain }));
  const sentences = lines.filter(({ structure }) => structure).map(({ original, plain, structure }) => ({ original, plain, structure }));
  if (sentences.length < 2) throw new Error(`${title} 缺少长句主干解析`);
  const vocab = findWords(title, lines);
  const target = sentences.length >= 4 ? sentences.slice(2, 4) : translations.filter(row => !sentences.slice(0, 2).some(sentence => sentence.original === row.original)).slice(-2);
  if (target.length !== 2) throw new Error(`${title} 缺少汉译英素材`);
  const enToCn = sentences.slice(0, 2).map(({ original, plain }) => ({ prompt: original, answer: plain }));
  const cnToEn = target.map(({ original, plain }) => ({ prompt: plain, answer: original }));
  const sections = [
    { heading: '答案、定位与推理', body: explanation },
    { heading: '逐句中英对照精译', body: translations.map(({ original, plain }, i) => `${i + 1}. ${original}\n${plain}`).join('\n\n') },
    { heading: '中考高频词与教材页码', body: vocab.map(({ word, pos, meaning, wordFamily, confusable, textbookRef }) => `${word}｜${pos} ${meaning}｜${wordFamily}｜辨析：${confusable}｜${textbookRef}`).join('\n') },
    { heading: '长难句主干解剖', body: sentences.map(({ original, structure }) => `${original}\n${structure}`).join('\n\n') },
    { heading: '每日词句双向过关', body: [...enToCn.map(({ prompt, answer }) => `英译汉：${prompt}\n参考：${answer}`), ...cnToEn.map(({ prompt, answer }) => `汉译英：${prompt}\n参考：${answer}`)].join('\n\n') }
  ];
  return { sections, translations, vocab, sentences, bilingual: { enToCn, cnToEn } };
}

function record(key, topic, title, type, content, answer, lines, explanation, difficulty, extras = {}) {
  const study = addStudy(title, lines, explanation);
  return {
    key: `EN-${key}`,
    subject: '英语',
    topic,
    title,
    type,
    content,
    answer,
    analysis: study.sections.map(({ heading, body }) => `【${heading}】\n${body}`).join('\n\n'),
    study,
    difficulty,
    ...extras
  };
}

const joinLines = lines => lines.map(({ original }) => original).join('\n');
const blank = index => `（${String(index).padStart(2, '0')}）______`;

function orderedChoices(values, index) {
  const options = [...values];
  const target = (index * 7 + Math.floor(index / 4)) % options.length;
  [options[0], options[target]] = [options[target], options[0]];
  return options;
}

function restorationChoices(values, seed) {
  const options = [...values];
  let state = seed;
  for (let i = options.length - 1; i > 0; i -= 1) {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    const j = Math.floor(state / 4294967296 * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

const formatOptions = values => values.map((value, i) => `${letters[i]}. ${value}`).join('\n');

export function reading(series, number, title, raw, questions, genre) {
  const lines = passage(raw);
  const section = { A: '阅读理解之应用文', B: '阅读理解之记叙文', C: '阅读理解之说明文' };
  const items = splitRows(questions).map(([stem, right, wrong1, wrong2, wrong3, explanation], i) => {
    const choices = orderedChoices([right, wrong1, wrong2, wrong3], number * 3 + i);
    if (new Set(choices).size !== 4 || !explanation) throw new Error(`${title} 阅读选项或依据不全`);
    return { stem, right, explanation, choices, letter: letters[choices.indexOf(right)] };
  });
  if (items.length < 3) throw new Error(`${title} 阅读题至少需三个独立小题`);
  const content = `阅读理解 ${series} 篇 · ${title}\n\n${joinLines(lines)}\n\n${items.map(({ stem, choices }, i) => `${i + 1}. ${stem}\n${formatOptions(choices)}`).join('\n\n')}`;
  const answer = items.map(({ right, letter }, i) => `${i + 1}. ${letter} ${right}`).join('；');
  const evidence = items.map(({ right, letter, explanation }, i) => `${i + 1}. ${letter} ${right}\n${explanation}`).join('\n\n');
  return [record(`R${series}-${number}`, genre ?? section[series], title, '解答题', content, answer, lines, evidence, series === 'C' ? '较难' : '中等', { kind: `reading-${series.toLowerCase()}` })];
}

export function cloze(number, title, raw, genre = '记叙文') {
  const lines = passage(raw);
  const answers = [];
  const complete = [];
  const visible = lines.map(line => {
    let original = line.original;
    const text = original.replace(/\[([^\[\]]+)\]/g, (marker, body) => {
      const [right, wrong1, wrong2, wrong3, reason] = body.split('~');
      const values = orderedChoices([right, wrong1, wrong2, wrong3], number * 15 + answers.length);
      if (new Set(values).size !== 4 || !reason) throw new Error(`${title} 完形选项或依据不全 ${marker}`);
      answers.push({ right, values, reason, label: letters[values.indexOf(right)] });
      original = original.replace(marker, right);
      return blank(answers.length);
    });
    complete.push({ ...line, original });
    return text;
  });
  if (answers.length !== 15) throw new Error(`${title} 完形空数 ${answers.length}，预期 15`);
  const content = `阅读短文，从每题四个选项中选出最佳答案。\n\n${visible.join('\n')}\n\n${answers.map(({ values }, i) => `${i + 1}. ${formatOptions(values).replaceAll('\n', '　')}`).join('\n')}`;
  const answer = answers.map(({ label, right }, i) => `${i + 1}. ${label} ${right}`).join('；');
  const evidence = answers.map(({ label, right, reason }, i) => `${i + 1}. ${label} ${right}。${reason}`).join('\n');
  return record(`C-${number}`, `完型填空之${genre}`, title, '解答题', content, answer, complete, evidence, '中等', { kind: 'cloze' });
}

export function restoration(number, title, raw, decoy, decoyReason) {
  const lines = passage(raw);
  const removed = [];
  const visible = lines.map(line => {
    if (!line.original.startsWith('*')) return line.original;
    line.original = line.original.slice(1);
    if (!line.link) throw new Error(`${title} 还原题缺少衔接依据`);
    removed.push(line);
    return blank(removed.length);
  });
  if (removed.length !== 5 || !decoyReason) throw new Error(`${title} 题型需五空一个干扰项`);
  const options = [...removed.map(({ original }) => original), decoy];
  if (new Set(options).size !== 6) throw new Error(`${title} 还原题选项出现重复句`);
  const values = restorationChoices(options, number * 307);
  const content = `从 A–F 六项中选出五项，使短文完整。\n\n${visible.join('\n')}\n\n${formatOptions(values)}`;
  const numbered = removed.map(({ original, link }, index) => ({ answer: `${index + 1}. ${letters[values.indexOf(original)]} ${original}`, link }));
  const answer = numbered.map(row => row.answer).join('\n');
  const explanation = `${numbered.map(row => `${row.answer}\n${row.link}`).join('\n')}\n多余项 ${letters[values.indexOf(decoy)]}。${decoyReason}`;
  return record(`S-${number}`, '短文还原', title, '解答题', content, answer, lines, explanation, '中等', { kind: 'restoration' });
}

export function grammar(number, title, raw, bank = []) {
  const lines = passage(raw);
  const complete = [];
  const answers = [];
  const visible = lines.map(line => {
    let original = line.original;
    const text = original.replace(/\[([^\[\]]+)\]/g, (marker, body) => {
      const [right, hint, reason] = body.split('~');
      if (!right || !reason) throw new Error(`${title} 填空答案或依据不全 ${marker}`);
      answers.push({ right, reason });
      original = original.replace(marker, right);
      return `${blank(answers.length)}${hint && !bank.length ? ` (${hint})` : ''}`;
    });
    complete.push({ ...line, original });
    return text;
  });
  if (answers.length !== 10) throw new Error(`${title} 短文填空 ${answers.length} 空，预期 10`);
  if (bank.length && (bank.length !== 10 || new Set(bank).size !== 10)) throw new Error(`${title} 词库要求有十个不同单词`);
  const content = bank.length
    ? `从词库中选择合适的词，并用其适当形式填空。每词限用一次。\n\n${bank.join('　')}\n\n${visible.join('\n')}`
    : `结合上下文填写空白处。无括号提示的空限填一词；有提示的空用所给词的恰当形式，可含助动词或不定式标记。\n\n${visible.join('\n')}`;
  const answer = answers.map(({ right }, i) => `${i + 1}. ${right}`).join('；');
  const explanation = answers.map(({ right, reason }, i) => `${i + 1}. ${right}。${reason}`).join('\n');
  return record(`G-${number}`, '语法填空', title, '解答题', content, answer, complete, explanation, '中等', { kind: bank.length ? 'word-bank' : 'grammar' });
}

export function writing(number, title, topic, prompt, raw, steps, template) {
  const paragraphs = raw.trim().split(/\r?\n\s*\r?\n/).map(passage);
  if (paragraphs.length !== 3 || steps.length !== 3 || template.length !== 3) throw new Error(`${title} 写作需要三段范文、给分点与迁移模板`);
  const answer = paragraphs.map(paragraph => paragraph.map(({ original }) => original).join(' ')).join('\n\n');
  const wordCount = answer.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g).length;
  if (wordCount < 80 || wordCount > 120) throw new Error(`${title} 范文词数 ${wordCount}，应为 80–120`);
  const explanation = `三段式范文（${wordCount} 词）\n${answer}\n\n审题与给分点\n${steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}\n\n三段式迁移模板\n${template.map((segment, i) => `第${i + 1}段：${segment}`).join('\n')}`;
  return record(`W-${number}`, `书面表达之${topic}`, title, '解答题', `${prompt}\n\n要求：用英语完成写作，词数 80–120。包含全部要点，内容连贯，可适当补充细节。`, answer, paragraphs.flat(), explanation, '较难', { kind: 'writing' });
}

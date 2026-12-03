import { classicalPairs } from './chinese-classical.mjs';
import { idioms, novels, sentenceRevision, soundAndSpelling } from './chinese-foundations.mjs';
import { argumentPassages, expository } from './chinese-informational.mjs';
import { narratives } from './chinese-narratives.mjs';
import { quoteBooks } from './chinese-quotes.mjs';
import { compositionUnits } from './chinese-writing.mjs';

const bookNames = {
  七上: '七年级上册', 七下: '七年级下册', 八上: '八年级上册',
  八下: '八年级下册', 九上: '九年级上册', 九下: '九年级下册',
};
const order = index => String(index + 1).padStart(2, '0');
const blank = '________';
const letter = index => 'ABCD'[index];
const paragraphNumbers = ['①', '②', '③', '④'];

function makeQuestion(key, topic, title, content, answer, analysis, fields) {
  return { key, subject: '语文', topic, title, content, answer, analysis, ...fields };
}

function makeRecitation(key, topic, title, prompt, blankText, answer, textbookRef, memoryTip) {
  if (blankText.split(blank).length !== 2) throw new Error(`Expected one recitation blank in ${key}`);
  return {
    key, subject: '语文', topic, title,
    content: blankText, blankText, fullText: blankText.replace(blank, answer),
    prompt, answer, analysis: memoryTip, textbookRef, memoryTip,
    type: key.startsWith('cn-quote') ? 'famous-lines' : 'classical-vocabulary',
  };
}

function buildBasics() {
  const spelling = soundAndSpelling.map(([title, source, ...entry], index) => {
    const options = entry.slice(0, 4);
    const correct = index % 4;
    const words = options[correct].split('｜').map(value => value.replace(/（[^）]+）/g, ''));
    const context = words.reduce((sentence, word) => {
      if (!sentence.includes(word)) throw new Error(`Missing spelling target ${word} in ${title}`);
      return sentence.replace(word, blank);
    }, source);
    return makeQuestion(`cn-spelling-${order(index)}`, '字音字形专项过关', `字音字形｜${title}`,
      `请读语段，从选项中选出填入横线的书写和注音均正确的一项。\n${context}`,
      letter(correct), entry[4], { difficulty: 'easy', type: 'single', options });
  });
  const usage = idioms.map(([title, question, options, answer, analysis], index) =>
    makeQuestion(`cn-idiom-${order(index)}`, '词义辨析与运用过关', `词语运用｜${title}`,
      question + (question.endsWith('。') ? '' : '。'), answer, analysis,
      { difficulty: 'medium', type: 'single', options }));
  const revisions = sentenceRevision.map(([title, source, answer, analysis], index) =>
    makeQuestion(`cn-revision-${order(index)}`, '语病辨析与修改过关', `病句修改｜${title}`,
      `阅读${title}中的句子，按${index === 8 ? '校务简报语言准确简洁' : '保留原意、语意明确'}的要求修改，并说明理由。\n${source}`,
      answer, analysis, { difficulty: 'medium', type: 'subjective' }));
  return [...spelling, ...usage, ...revisions];
}

function buildNovels() {
  return novels.flatMap(([work, questions], bookIndex) => questions.map(([title, prompt, answer, analysis], itemIndex) =>
    makeQuestion(`cn-novel-${order(bookIndex)}-${order(itemIndex)}`, `专题 ${order(bookIndex)} 名著《${work}》`,
      `《${work}》｜${title}`, `名著阅读《${work}》\n${prompt}`, answer, analysis,
      { difficulty: bookIndex < 4 ? 'medium' : 'hard', type: 'subjective', textbookRef: `统编初中语文名著导读及整本书阅读《${work}》` })));
}

function buildQuotes() {
  const questions = [];
  const recitations = [];
  quoteBooks.forEach(([grade, items], bookIndex) => {
    const chapter = order(bookIndex);
    const topic = `古诗文默写：${grade} ${chapter} 默写背诵`;
    items.forEach(([work, author, cue, first, second, answerIndex, firstTranslation, secondTranslation, marks], itemIndex) => {
      const title = work.startsWith('《') ? `${work}｜情境默写` : `《${work}》｜情境默写`;
      const key = `cn-quote-${chapter}-${order(itemIndex)}`;
      const parts = [first, second];
      const answer = parts[answerIndex];
      parts[answerIndex] = blank;
      const blankText = `${parts.join(work === '山坡羊·潼关怀古' ? '；' : '，')}。`;
      const textbookRef = `统编初中语文${bookNames[grade]} · ${title.split('｜')[0]} · ${author}`;
      const analysis = [
        '逐句白话直译', `${first} → ${firstTranslation}`, `${second} → ${secondTranslation}`, '',
        `关键实虚词与默写采分点\n${marks}`,
      ].join('\n');
      questions.push(makeQuestion(key, topic, title,
        `${textbookRef}\n根据语境默写横线处的原文，横线外的标点已给出。\n${cue}\n${blankText}`,
        answer, analysis, { difficulty: 'medium', type: 'fill', textbookRef }));
      recitations.push(makeRecitation(key, topic, title, cue, blankText, answer, textbookRef, marks));
    });
  });
  return { questions, recitations };
}

function buildClassical() {
  const questions = [];
  const recitations = [];
  classicalPairs.forEach(({ grade, title, excerpts, questions: items, recitations: words }, bookIndex) => {
    const chapter = order(bookIndex);
    const topic = `专题 ${chapter} 文言文：${grade}`;
    const cite = excerpts.map(excerpt => excerpt.name).join(' 与 ');
    const textbookRef = `统编初中语文${bookNames[grade]}考点 · ${cite}（节选对读）`;
    const passage = excerpts.map(({ name, text }, index) =>
      `【${index === 0 ? '甲' : '乙'}】${name}（节选）\n${text.map(([original]) => original).join('\n')}`).join('\n\n');
    const gloss = excerpts.map(({ name, text }) =>
      `${name}\n${text.map(([original, translation, marks]) => `${original}\n白话直译：${translation}\n实词、虚词与采分点：${marks}`).join('\n')}`).join('\n\n');
    items.forEach(([skill, prompt, answer, feedback], itemIndex) => {
      const key = `cn-classical-${chapter}-${order(itemIndex)}`;
      questions.push(makeQuestion(key, topic, `${title}｜${skill}`,
        `${passage}\n\n阅读甲、乙两则文字并回答：${prompt}`, answer,
        `逐句白话对照直译\n${gloss}\n\n本题具体采分点\n${feedback}`,
        { difficulty: itemIndex < 2 ? 'medium' : 'hard', type: 'subjective', textbookRef }));
    });
    words.forEach(([quote, word, answer, tip], index) => {
      recitations.push(makeRecitation(`cn-classical-word-${chapter}-${order(index)}`, topic,
        `${title}｜文言实词“${word}”`, '联系选句，还原指定文言实词在本句中的含义。',
        `“${quote}”中“${word}”的含义是${blank}。`, answer, textbookRef, tip));
    });
  });
  return { questions, recitations };
}

function buildModern(passages, genre, keyPrefix, leaves) {
  return passages.flatMap(({ title, paragraphs, questions }, passageIndex) => {
    const passage = paragraphs.map((paragraph, index) => `${paragraphNumbers[index]} ${paragraph}`).join('\n\n');
    return questions.map(([prompt, answer, signal, evidence, steps], index) => makeQuestion(
      `cn-${keyPrefix}-${order(passageIndex)}-${order(index)}`,
      `专题 ${order(passageIndex % leaves.length)}：${genre}阅读（${leaves[passageIndex % leaves.length]}）`,
      `《${title}》｜${signal}`, `阅读原创${genre}《${title}》，完成小题。\n\n${passage}\n\n${prompt}`,
      answer, `题型信号 → 原文定位 → 三步踩分公式\n题型信号：${signal}\n原文定位：${evidence}\n三步踩分公式：${steps}`,
      { difficulty: index < 1 ? 'medium' : 'hard', type: 'subjective' }));
  });
}

function buildWriting() {
  return compositionUnits.flatMap(([topic, entries], groupIndex) => entries.map(([title, prompt, example, analysis], index) =>
    makeQuestion(`cn-writing-${order(groupIndex)}-${order(index)}`, `专题 ${order(groupIndex)} 作文素材：${topic}篇`,
      `中考作文｜${title}`,
      `${prompt}\n要求：除题目已限定的文体外可自选文体，诗歌除外；不少于600字；写出具体经历或有依据的思考；不得出现真实校名、姓名。`,
      example, `${analysis}\n评分关注：题意与立意切合；材料真实具体；过渡和顺序清楚；表达准确，人物称谓与叙事视角一致。`,
      { type: 'writing', difficulty: 'hard' })));
}

export function buildChinese() {
  const quotes = buildQuotes();
  const classical = buildClassical();
  const questions = [
    ...buildBasics(), ...buildNovels(), ...quotes.questions, ...classical.questions,
    ...buildModern(narratives, '记叙文', 'narrative', ['一', '二', '三', '四']),
    ...buildModern(expository, '说明文', 'expository', ['一', '二']),
    ...buildModern(argumentPassages, '议论文', 'argument', ['一', '二']),
    ...buildWriting(),
  ];
  const recitations = [...quotes.recitations, ...classical.recitations];
  if (questions.length !== 180 || new Set(questions.map(row => row.key)).size !== questions.length ||
      recitations.length !== 60 || new Set(recitations.map(row => row.key)).size !== recitations.length) {
    throw new Error('Unexpected Chinese question or recitation counts');
  }
  return { questions, recitations };
}

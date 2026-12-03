const optionLetters = ['A', 'B', 'C', 'D'];

export function choice(no, ask, options, answer, signal, evidence, reasons) {
  return {
    no, type: '选择', points: 3, ask, options, answer, signal, evidence,
    diagnostics: optionLetters.map((option, index) => ({ option, correct: option === answer, text: reasons[index] })),
    scoring: [{ points: 3, text: reasons[optionLetters.indexOf(answer)] }]
  };
}

export function written(no, ask, signal, evidence, rubric, extra = {}) {
  const scoring = rubric.map(([points, text]) => ({ points, text }));
  return {
    no, type: '解答', points: scoring.reduce((sum, row) => sum + row.points, 0), ask, signal, evidence,
    answer: scoring.map(row => row.text).join('；'), scoring, ...extra
  };
}

export function open(no, ask, signal, evidence, ...points) {
  return written(no, ask, signal, evidence, points.map(text => [2, text]));
}

export function segment(ask, signal, evidence, keys, explanations) {
  return written(10, ask, signal, evidence, keys.map((key, index) => [1, `${key}处应断开。${explanations[index]}`]), {
    answer: keys.join(''), answerKeys: keys
  });
}

export function classicalTranslation(first, second, lines, evidence, rubric) {
  return written(13, `将画线的两个句子翻译成现代汉语。\n（1）${first}\n（2）${second}`, '直译四分制：先补主语，后看义项、活用和句式。两句分别计分。', evidence, rubric, {
    answer: `（1）${lines[0]}\n（2）${lines[1]}`,
    translations: [{ original: first, plain: lines[0] }, { original: second, plain: lines[1] }]
  });
}

export function expressions(prompt21, answer21, rubric21, prompt22, answer22, rubric22, evidence) {
  const rubric = [...rubric21, ...rubric22];
  return written('21–22', `（21）${prompt21}（5分）\n（22）${prompt22}（6分）`, '补写必须接通前后句。修辞需指出手法，结合关键词写出效果。', evidence, rubric, {
    answer: `（21）${answer21}\n（22）${answer22}`,
    parts: [
      { no: 21, ask: prompt21, points: 5, answer: answer21, scoring: rubric21.map(([points, text]) => ({ points, text })) },
      { no: 22, ask: prompt22, points: 6, answer: answer22, scoring: rubric22.map(([points, text]) => ({ points, text })) }
    ]
  });
}

export function dictation(entries) {
  const blanks = entries.map(([cue, answers, notes]) => ({ prompt: cue, answers, notes }));
  const answer = blanks.map((row, i) => `（${i + 1}）${row.answers.join('，')}`).join('\n');
  return {
    key: 'dicta', title: '名篇名句默写', text: '依次补写三段名篇中的六处原句。',
    questions: [{
      no: 17, type: '填空', points: 6, ask: entries.map(([cue], index) => `（${index + 1}）${cue}`).join('\n'),
      answer, signal: '从题干指定的原作和语意锁定相邻两处原文，按书写顺序核对易错字。',
      evidence: entries.map(row => row[0].split('。')[0]).join('；'),
      scoring: blanks.flatMap((row, index) => row.answers.map((text, blank) => ({
        points: 1, text: `第${index + 1}小题第${blank + 1}空“${text}”完整无误得1分。${row.notes}`
      }))), blanks
    }], blanks
  };
}

export function essayGroup(text, keywords, basic, advanced) {
  return {
    key: 'essay', title: '材料议论文写作', text,
    questions: [{
      no: 23, type: '解答', points: 60,
      ask: '整体把握材料，任选切入角度，自定立意、自拟标题，写一篇不少于800字的议论文。请使用具体论据展开说理，避免出现可识别的个人信息。',
      signal: '辨析材料中可转化的矛盾。立意需要解释两种做法各自的条件，以及冲突时如何判断。',
      evidence: text, answer: [basic.title, advanced.title].join('／'),
      scoring: [
        { points: 20, text: `内容：围绕${keywords.join('、')}辨明材料的争议，观点切题，能用事例解释判断。` },
        { points: 20, text: '表达：论点与论据对应，论证有承接，语句清楚，段落组织服务于中心。' },
        { points: 20, text: '发展：能回应反面意见，辨析适用条件，具体说明什么情况下应调整原判断。' }
      ],
      essay: { keywords, basic: { target: 45, ...basic }, advanced: { target: 52, ...advanced } }
    }]
  };
}

export function group(key, title, text, questions, extra = {}) {
  return { key, title, text, questions, ...extra };
}

export function paper(number, title, groups, cards) {
  const dict = groups.find(entry => entry.key === 'dicta');
  const classical = groups.find(entry => entry.key === 'classical');
  const lines = [...classical.questions.find(question => question.no === 13).translations, classical.translation[0]];
  const nameCards = dict.blanks.flatMap(row => row.answers.map((answer, index) => {
    let cursor = 0;
    const prompt = row.prompt.replace(/________/g, () => {
      const blank = cursor++;
      return blank === index ? '________' : row.answers[blank];
    });
    const direction = index === 0 ? '由已给的后句回忆前句。' : '由已给的前句续写后句。';
    return { prompt: `${direction}${prompt}`, answer, category: '名篇名句' };
  }));
  return {
    number, title, groups,
    recitations: [
      ...nameCards,
      ...cards.slice(0, 16).map(([category, prompt, answer]) => ({ prompt, answer, category })),
      ...lines.map(line => ({
        category: '文言长句直译', prompt: `第${number}套文言文逐句白话直译「${line.original}」：________`, answer: line.plain
      }))
    ]
  };
}

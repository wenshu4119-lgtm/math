import { JUNIOR_MATH_PEP_CATALOG } from '../../junior-math-catalog.mjs';
import { mathFamilies } from './math-items.mjs';
import { mathCardTopics } from './math-cards.mjs';
import { cardDiagram } from './math-card-svg.mjs';

const nodes = new Map(JUNIOR_MATH_PEP_CATALOG.flatNodes.map(node => [node.section, node]));
const digits = value => String(value + 1).padStart(2, '0');
const textbook = section => {
  const node = nodes.get(section);
  if (!node) throw new Error(`Missing PEP math section ${section}`);
  return { nodeId: node.nodeId, textbookRef: node.textbookRef, sourceUrl: node.textbookSource };
};

export const questions = mathFamilies.flatMap((family, familyIndex) => {
  const variants = family.parameters.map(parameters => family.build(...parameters));
  return variants.map((entry, variantIndex) => {
    const practice = variants[(variantIndex + 1) % variants.length];
    return {
      key: `m${digits(familyIndex)}_${digits(variantIndex)}`,
      ...textbook(family.section),
      topic: family.model,
      difficulty: family.level,
      type: '解答题',
      stem: entry.stem,
      answer: entry.answer,
      svg: entry.diagram,
      variant: { stem: practice.stem, hint: practice.equation, answer: practice.answer },
      sections: [
        { heading: '① 审题建模', body: `考点为${family.model}。 ${entry.equation}` },
        { heading: '② 规范步骤', body: entry.work },
        { heading: '③ 采分表达', body: `写明所依据的关系及计算结果。 答案：${entry.answer}` },
        { heading: '④ 易错自检', body: `${family.trap} ${entry.check}` },
        { heading: '＋1 快速思路', body: entry.shortcut },
        { heading: '＋2 同源变式', body: `${practice.stem}\n提示：${practice.equation}\n参考答案：${practice.answer}` },
      ]
    };
  });
});

export const cards = mathCardTopics.map((topic, index) => {
  const [section, title, definition, template, wrong, right, why, visual] = topic;
  return {
    key: `m${digits(index)}`,
    ...textbook(section),
    category: title.startsWith('几何八大模型') ? '几何模型' : '数学考点',
    title,
    definition,
    template,
    traps: [{ wrong, right, why }],
    svg: cardDiagram(title, visual),
  };
});

import { createHash } from 'node:crypto';

const hash = text => createHash('sha256').update(text).digest('hex');

// A section has three separately authored questions. Each row is [stem, answer,
// step 1, step 2, step 3, {svg?, options?, type?, answerLabel?, shortcut?}].
export function createTopic(section, model, formulas, derivation, note, trap, rows) {
  return { section, model, formulas, derivation, note, trap, rows };
}

export function geometrySvg(parts, { width = 320, height = 172 } = {}) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height +
    '" width="' + width + '" height="' + height + '" role="img"><rect width="' + width + '" height="' + height +
    '" fill="white"/><g stroke="#1e3a5f" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    parts + '</g></svg>';
}

export const label = (x, y, text) =>
  '<text x="' + x + '" y="' + y + '" fill="#102640" stroke="none" font-family="Arial,sans-serif" font-size="15">' +
  text + '</text>';

function textOfStep(step) {
  return typeof step === 'string' ? step : step.text;
}

export function buildTopicRows(topic, node) {
  const firstId = 'qb_jmpep_' + topic.section.replace('.', '_') + '_m';
  const [incoming, outgoing] = node.relatedNodes || [];
  const crossLinks = [incoming, outgoing].filter(Boolean);
  const textbookRef = node.textbookRef;
  return topic.rows.map((entry, index) => {
    const [stem, answer, ...rest] = entry;
    const attrs = typeof rest.at(-1) === 'object' && !rest.at(-1)?.text ? rest.pop() : {};
    const steps = rest.map((item, stepIndex) => ({
      partLabel: '（' + (stepIndex + 1) + '）',
      stepTitle: typeof item === 'object' ? item.title : ['读出已知并列关系', '按关系计算或推理', '得出结论并复核'][stepIndex] || '补充说明',
      content: textOfStep(item),
      scoreTag: stepIndex === rest.length - 1 ? '2分' : '3分',
      scoringPoint: ['把条件转成可检验的关系。', '写出关键变形及结果。', '用原条件检验并给出完整结论。'][stepIndex] || '交代这一步的成立依据。'
    }));
    const siblings = topic.rows.filter((_, siblingIndex) => siblingIndex !== index);
    const warmth = siblings[0];
    const variation = siblings[1];
    const warmSteps = warmth.slice(2).filter(part => typeof part === 'string' || part?.text).map(textOfStep);
    const variantSteps = variation.slice(2).filter(part => typeof part === 'string' || part?.text).map(textOfStep);
    const formattedFormulas = topic.formulas.map(([name, formula, meaning, whenToUse]) => ({
      name, formula, meaning, whenToUse: whenToUse || '先读清题目条件，再判断是否允许使用' + name + '。'
    }));
    const noteTitle = topic.model + '速记';
    const study = {
      version: '2.0-9dim',
      subject: 'junior_math',
      primaryNode: { nodeId: node.nodeId, chapterTitle: node.chapterTitle, nodeTitle: node.title },
      dim1_prerequisites: {
        textbookRef, formulas: formattedFormulas,
        derivations: [{ title: topic.model + '的由来', explanation: topic.derivation }],
        warmupQuestion: {
          title: '用同一考点先练一步',
          stem: warmth[0],
          answer: warmSteps.join('\n') + '\n最后把所得结果与原条件逐一核对。结论为' + warmth[1] + '。'
        }
      },
      dim2_decoding: {
        items: [
          { cue: '识别题中给出的数量或位置条件', type: '条件翻译', translation: steps[0].content, reflex: '列出已知关系后再计算。' },
          { cue: '读清题目所问与条件范围', type: '设问转化', translation: steps.at(-1).content, reflex: '结果要符合原条件，写清单位或取值范围。' }
        ],
        goalTranslation: '用' + topic.model + '把题目中的已知条件转化为可算、可查的关系。'
      },
      dim3_motherModel: {
        modelName: topic.model,
        recognitionFeatures: formattedFormulas.map(formula => formula.name),
        mnemonic: topic.note
      },
      dim4_multiSolution: {
        standardMethod: { title: '逐步列式法', coreIdea: steps.map(step => step.content).join(' '), applicableScene: '条件、定义和所求均已明确时。' },
        shortcutMethod: {
          title: '逆向核对法', geometricInsight: attrs.svg ? '把每条符号关系对照标注图核对。' : '把目标量与已知之间的关系对应起来。',
          fastPath: attrs.shortcut || '从所求出发，倒查题目给出的条件。' + steps.at(-1).content,
          boundaryWarning: topic.trap
        }
      },
      dim5_standardSolution: {
        diagramSvg: attrs.svg || '',
        diagramCaption: attrs.svg ? (attrs.caption || '图仅表示题中所列位置关系，计算和推理依据文字条件。') : '',
        legend: attrs.svg ? [{ color: '#1e3a5f', label: '已知线段或边界' }, { color: '#64748b', label: '虚线标记辅助线（若有）' }] : [],
        totalScore: String(steps.reduce((sum, step) => sum + Number(step.scoreTag.slice(0, -1)), 0)) + '分',
        steps
      },
      dim6_trapsAndChecks: {
        traps: [{ trapTitle: '本题容易漏掉的条件', wrongReason: topic.trap, selfCheckAction: steps.at(-1).content }],
        examChecklistMnemonic: topic.note
      },
      dim7_literacyAndTrend: {
        coreLiteracies: [
          { name: attrs.svg ? '几何直观' : '运算能力', manifest: steps[1]?.content || steps[0].content },
          { name: '推理能力', manifest: steps.at(-1).content }
        ],
        gaokaoTrend: '原创中考风格训练。优先练会' + topic.model + '，再辨认同源题中改变的数据或条件。'
      },
      dim8_graphAndVariants: {
        relatedNodes: crossLinks,
        variantQuestion: {
          sourceNote: '本节原创同源变式；改变题面条件与设问，沿用同一个核心模型。',
          stem: variation[0], hint: variantSteps[0], answer: variantSteps.join('\n') + '\n结论为' + variation[1] + '。'
        }
      },
      dim9_masterNote: {
        noteTitle, coreModel: topic.model, goldenFormulas: formattedFormulas[0].formula,
        pitfallMnemonic: topic.note, noteMarkdown: topic.note
      }
    };
    return {
      q_id: index ? firstId + '_v' + index : firstId,
      stage: 'junior', subject_key: 'math', manual_node_id: node.nodeId,
      difficulty: attrs.difficulty || (index === 0 ? node.difficultyTag : index === 1 ? '中等' : node.difficultyTag),
      question_type: attrs.type || (attrs.options?.length ? '选择题' : '填空题'),
      stem_text: stem, options_json: JSON.stringify(attrs.options || []),
      answer_text: attrs.answerLabel || answer,
      analysis_text: steps.map(step => step.content).join('\n') + '\n答案：' + answer,
      text_hash: hash(stem.normalize('NFKC').replace(/\s+/g, '')),
      semantic_sig: hash(topic.section + ':' + stem + ':' + answer),
      is_variant: Number(Boolean(index)), variant_of_id: index ? firstId : null,
      diagram_svg: attrs.svg || '', source_file_name: '人教版初中数学九维题库 · 原创',
      math_study_json: JSON.stringify(study), review_status: 'approved'
    };
  });
}

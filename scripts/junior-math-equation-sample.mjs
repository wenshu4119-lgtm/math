import { createHash } from 'node:crypto';
import { hasBalancedKatexDelimiters } from '../math-study-9dim.mjs';

const nodeId = 'junior_math_pep_c3_s3';
const textbookRef = '人教版义务教育教科书《数学》七年级上册（2012年教育部审定）第3章 §3.3 解一元一次方程（二）——去括号与去分母（第93页起）';
const chapterTitle = '第3章 一元一次方程';
const nodeTitle = '解一元一次方程（二）——去括号与去分母';
const motherId = 'jmath_pep_c3s3_clear_denominators_01';

const q = [
  {
    id: motherId,
    stem: String.raw`解方程 $\frac{2x+1}{3}-\frac{x-2}{4}=\frac{5}{2}$。`,
    answer: '$x=4$',
    difficulty: '基础',
    variant: false,
    minMultiple: 12,
    cue: '分母是3、4和2',
    cue2: '第二个分式前有一个减号',
    translation: String.raw`两边所有项同乘 $12$ 后，三个分式分别变成 $4(2x+1)$、$3(x-2)$ 和 $30$。`,
    cue2Translation: String.raw`第二项应写成 $-3(x-2)$，展开得到 $-3x+6$。`,
    congruence: '题式只含一个未知数，括号内均是一次式。整理后要检查合并得到的系数是否为零。',
    quick: String.raw`先按未知数项与常数项拆分。左边是 $(\frac{2}{3}-\frac{1}{4})x+\frac{1}{3}+\frac{1}{2}=\frac{5}{12}x+\frac{5}{6}$。等式两边同减 $\frac{5}{6}$，得到 $\frac{5}{12}x=\frac{5}{3}$，两边再同乘 $\frac{12}{5}$，得到 $x=4$。`,
    quickBoundary: '这个方法可以独立核对去分母的结论。分子有几项就逐项分开，外部的减号必须带到分子的每一项。',
    warmup: {
      title: '先检查每一项都乘到',
      stem: String.raw`解方程 $\frac{x}{3}-\frac{1}{2}=\frac{5}{6}$。`,
      answer: String.raw`第一步，两边每一项同乘 $6$，得到 $2x-3=5$。第二步，两边同加 $3$，得到 $2x=8$。第三步，两边同除以 $2$，得到 $x=4$。代回左边是 $\frac{4}{3}-\frac{1}{2}=\frac{5}{6}$，与右边相同。`
    },
    steps: [
      ['去分母', String.raw`$3$、$4$、$2$ 的最小公倍数为 $12$。方程两边每项同乘 $12$，得到 $4(2x+1)-3(x-2)=30$。`, '整条等式同乘12，确认右边也已相乘'],
      ['去括号', '$8x+4-3x+6=30$。第二个括号前是负系数，乘进括号后常数项为正。', '写对负系数分配后的常数项'],
      ['合并与移项', '$5x+10=30$。两边同减 $10$，得 $5x=20$。', '把含未知数的项与常数项分别合并'],
      ['求解与检验', String.raw`两边同除以 $5$，得 $x=4$。代回原式，左边为 $\frac{9}{3}-\frac{2}{4}=\frac{5}{2}$，等于右边。`, '给出唯一解并代回原式核对']
    ],
    traps: [
      ['去分母时漏乘右边', String.raw`只乘了左边会把 $4(2x+1)-3(x-2)$ 错误地与 $\frac{5}{2}$ 相等。`, '按三项逐一核对乘法结果，右边是30。'],
      ['负号只管了括号第一项', '$-3(x-2)$ 写成 $-3x-6$ 会把负数乘负数算成负数。', String.raw`分开算 $(-3)\times x$ 和 $(-3)\times(-2)$，再把两项相加。`]
    ],
    note: '去分母乘每一项，负号管整括号，最后代回。',
    hint: '先找3、4、2的最小公倍数。去分母后，保留两个完整括号。'
  },
  {
    id: 'jmath_pep_c3s3_clear_denominators_02',
    stem: String.raw`解方程 $\frac{4-x}{6}-\frac{x+3}{9}=\frac{1}{2}$。`,
    answer: String.raw`$x=-\frac{3}{5}$`,
    difficulty: '基础',
    variant: true,
    minMultiple: 18,
    cue: '分母是6、9和2',
    cue2: '第一个分子的未知数项是负的',
    translation: String.raw`两边每一项同乘 $18$ 后，得到 $3(4-x)-2(x+3)=9$。`,
    cue2Translation: String.raw`展开后，两处未知数项分别是 $-3x$ 和 $-2x$。合并时相加得到 $-5x$。`,
    congruence: '两边含义仍相等。合并后未知数系数为负，可以同时除以该负数。',
    quick: String.raw`直接合并分式的未知数项与常数项。左边化为 $-(\frac{1}{6}+\frac{1}{9})x+\frac{4}{6}-\frac{3}{9}=-\frac{5}{18}x+\frac{1}{3}$。两边同减 $\frac{1}{3}$，再同乘 $-\frac{18}{5}$，得到 $x=-\frac{3}{5}$。`,
    quickBoundary: '先弄清两处未知数项的正负，再做分数加减。最后乘的是负的倒数。',
    warmup: {
      title: '负系数也可以同除',
      stem: '$-3x=6$，求 $x$ 并验算。',
      answer: String.raw`第一步，认出未知数前的系数为 $-3$。第二步，等式两边同时除以 $-3$，得到 $x=\frac{6}{-3}=-2$。第三步，代回左边得到 $(-3)\times(-2)=6$，与右边相同，所以 $-2$ 是原方程的解。`
    },
    steps: [
      ['去分母', '$6$、$9$、$2$ 的最小公倍数为 $18$。两边每项同乘 $18$，得到 $3(4-x)-2(x+3)=9$。', '各项都乘18，并保留完整分子'],
      ['去括号', '$12-3x-2x-6=9$。分配负系数时，第二个括号内的两项都变号。', '两个未知数项均为负数'],
      ['合并与移项', '$6-5x=9$。两边同减 $6$，得 $-5x=3$。', '移走左边常数后保持未知数系数的负号'],
      ['求解与检验', String.raw`两边同除以 $-5$，得 $x=-\frac{3}{5}$。代回原式，左边为 $\frac{23}{30}-\frac{4}{15}=\frac{1}{2}$，等于右边。`, '分数带负号，代回保留带符号的括号']
    ],
    traps: [
      ['误用6与9的任一个当公倍数', '$6$ 不能除尽 $9$，$9$ 也不能除尽 $6$。', '用18分别除以6、9、2，确认都得到整数。'],
      ['把负系数当成正数相除', '从 $-5x=3$ 把负号丢掉，会把解写成正分数。', String.raw`把系数完整写在分母上，先记 $x=3\div(-5)$。`]
    ],
    note: '负系数照样除，分数解要留负号，代回验算。',
    hint: '最小公倍数是18。合并两处未知数项后，核对最后的负系数。'
  },
  {
    id: 'jmath_pep_c3s3_clear_denominators_03',
    stem: String.raw`解方程 $\frac{x+2}{4}-\frac{2-x}{6}=1-\frac{x}{3}$。`,
    answer: String.raw`$x=\frac{10}{9}$`,
    difficulty: '中等',
    variant: true,
    minMultiple: 12,
    cue: '右边既有整数项，也有含未知数的分式',
    cue2: '第二个分子的未知数项原来带负号',
    translation: String.raw`右边的 $1$ 当作 $\frac{1}{1}$。全式同乘 $12$ 后，右边变为 $12-4x$。`,
    cue2Translation: String.raw`第二项去分母得到 $-2(2-x)$。展开后得到 $-4+2x$。`,
    congruence: '去分母之后，未知数仍可能在左右两边。将未知数归到同一边时，两边执行同一加减操作。',
    quick: String.raw`先在两边加 $\frac{x}{3}$，把所有未知数项放到左边。左边变为 $(\frac{1}{4}+\frac{1}{6}+\frac{1}{3})x+\frac{1}{2}-\frac{1}{3}=\frac{3}{4}x+\frac{1}{6}$。两边同减 $\frac{1}{6}$，再同乘 $\frac{4}{3}$，得到 $x=\frac{10}{9}$。`,
    quickBoundary: '把右边的负分式消掉需要在两边同时加同一个分式。左边第二项本身也带减号。',
    warmup: {
      title: '右边的整项也要乘',
      stem: String.raw`解方程 $\frac{x}{2}=1-\frac{x}{4}$。`,
      answer: String.raw`第一步，两边所有项同乘 $4$，写成 $2x=4-x$，其中 $1$ 也乘成了 $4$。第二步，两边同时加 $x$，得到 $3x=4$。第三步，两边同除以 $3$，得到 $x=\frac{4}{3}$。代回两边都等于 $\frac{2}{3}$。`
    },
    steps: [
      ['去分母', '$4$、$6$、$3$ 的最小公倍数为 $12$。两边每项同乘 $12$，得到 $3(x+2)-2(2-x)=12-4x$。', '右边的常数项1也要乘12'],
      ['去括号', '$3x+6-4+2x=12-4x$，左边合并为 $5x+2$。', '括号中原来的负未知数乘负系数后变正'],
      ['移项与合并', '两边同加 $4x$，得 $9x+2=12$。再同减 $2$，得 $9x=10$。', '未知数统一到左边，常数移到右边'],
      ['求解与检验', String.raw`两边同除以 $9$，得 $x=\frac{10}{9}$。原式左边为 $\frac{7}{9}-\frac{4}{27}=\frac{17}{27}$，右边为 $1-\frac{10}{27}=\frac{17}{27}$。`, '准确约分并分别计算两边']
    ],
    traps: [
      ['遗漏右端的整项', '只给分式乘12，会把右边误写为 $1-4x$。', '把整数看成分母是1的分式，再逐项去分母。'],
      ['移动右边的未知数时符号写错', '直接从 $5x+2=12-4x$ 写到 $x+2=12$，说明只改了左边而没有真正消掉右边的未知数。', '写出两边都加 $4x$，右边的两项一加一减恰好抵消。']
    ],
    note: '整数项也要乘，未知数归一边，两边同增减。',
    hint: '右边两项都要乘12。去括号后，把右边的未知数项消掉。'
  }
];

const prerequisiteFormulas = [
  {
    name: '等式两边同乘非零数',
    formula: String.raw`$A=B\Longleftrightarrow mA=mB\quad(m\neq 0)$`,
    meaning: 'A和B表示原等式的左右两边。两边同时乘同一个不为零的数m，原来的解不变。',
    whenToUse: '分母都是已知非零整数时，选一个共同倍数同时乘方程两边。'
  },
  {
    name: '乘法分配律',
    formula: '$m(a+b)=ma+mb$',
    meaning: '括号里有两项时，括号外的整个系数m要分别乘到a和b，系数的负号也要一起乘。',
    whenToUse: '去分母后遇到括号，尤其是括号前带减号或负系数时。'
  }
];

function makeStudy(item, linked) {
  const derivation = String.raw`若原方程左右相等，两边都乘 $m$ 仍相等。因为 $m\neq 0$，新等式两边同除以 $m$ 可以回到原式，所以这一步不会丢解或添解。本题选 $m=${item.minMultiple}$。乘完要让每个分母消掉，而分子里的各项仍先保留在同一对括号中。`;
  const standardMethod = '先找分母的最小公倍数，两边每项同乘。再用分配律去括号，移项后合并同类项，最后让未知数系数化为1。';
  return {
    version: '2.0-9dim',
    subject: 'junior_math',
    primaryNode: { nodeId, chapterTitle, nodeTitle },
    dim1_prerequisites: {
      textbookRef,
      formulas: prerequisiteFormulas,
      derivations: [{ title: '为什么可以去掉分母', explanation: derivation }],
      warmupQuestion: item.warmup
    },
    dim2_decoding: {
      items: [
        { cue: item.cue, type: '显性条件', translation: item.translation, reflex: '逐项记录公倍数除以各分母的商。' },
        { cue: item.cue2, type: '符号条件', translation: item.cue2Translation, reflex: '用带符号的系数乘完整括号。' }
      ],
      goalTranslation: item.congruence
    },
    dim3_motherModel: {
      modelName: '一次方程的等价变形',
      recognitionFeatures: ['分母均为非零数', '未知数只以一次项出现', '有分式前的减号或两边均有未知数'],
      mnemonic: '每项都乘，括号全乘，移项同做，代回检验'
    },
    dim4_multiSolution: {
      standardMethod: { title: '先去分母', coreIdea: standardMethod, applicableScene: '分母是固定整数，容易找到共同倍数。' },
      shortcutMethod: {
        title: '先收集未知数项与常数',
        geometricInsight: '用等式两边同时加减同一项的性质，把未知数项和常数分开。',
        fastPath: item.quick,
        boundaryWarning: item.quickBoundary
      }
    },
    dim5_standardSolution: {
      diagramSvg: '',
      diagramCaption: '',
      legend: [],
      totalScore: '示例采分点合计4分',
      steps: item.steps.map(([stepTitle, content, scoringPoint], index) => ({
        partLabel: `第${index + 1}步`, stepTitle, content, scoreTag: '1分', scoringPoint
      }))
    },
    dim6_trapsAndChecks: {
      traps: item.traps.map(([trapTitle, wrongReason, selfCheckAction]) => ({ trapTitle, wrongReason, selfCheckAction })),
      examChecklistMnemonic: item.note
    },
    dim7_literacyAndTrend: {
      coreLiteracies: [
        { name: '运算能力', manifest: '能逐项说明去分母、分配负系数和合并同类项的操作。' },
        { name: '推理意识', manifest: '解释等式变形的可逆条件，并用原方程检查求出的值。' }
      ],
      gaokaoTrend: '七年级基础计算练习可改变右边项数、括号前符号和最终系数，考查变形时能否保持等式成立。'
    },
    dim8_graphAndVariants: {
      relatedNodes: [
        { nodeId: 'junior_math_pep_c3_s1', relationType: '前序基础', chapterTitle, nodeTitle: '从算式到方程', reason: '回顾方程的解及等式的性质。' },
        { nodeId: 'junior_math_pep_c3_s2', relationType: '前序通法', chapterTitle, nodeTitle: '解一元一次方程（一）——合并同类项与移项', reason: '去分母和去括号后的主要步骤。' }
      ],
      variantQuestion: {
        sourceNote: '同节同源原创变式',
        stem: linked.stem,
        hint: linked.hint,
        answer: linked.answer
      }
    },
    dim9_masterNote: {
      noteTitle: '等式变形自检卡',
      coreModel: '方程两边始终执行同样的运算',
      goldenFormulas: '$A=B$ 时，两边同乘或同除一个非零数，解不变。',
      pitfallMnemonic: item.note,
      noteMarkdown: item.note
    }
  };
}

function hash(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export const EQUATION_SAMPLE = q.map((item, index) => ({
  q_id: item.id,
  stage: 'junior',
  subject_key: 'math',
  manual_node_id: nodeId,
  difficulty: item.difficulty,
  question_type: '解答',
  stem_text: item.stem,
  options_json: '[]',
  answer_text: item.answer,
  analysis_text: item.steps.map(([title, content]) => `${title}：${content}`).join('\n'),
  diagram_svg: '',
  image_url: '',
  source_file_name: `${textbookRef} · 原创${item.variant ? '同源变式' : '母题'}`,
  text_hash: hash(item.stem),
  semantic_sig: hash(item.stem.replace(/\s/g, '')),
  is_variant: item.variant ? 1 : 0,
  variant_of_id: item.variant ? motherId : null,
  review_status: 'approved',
  math_study_json: JSON.stringify(makeStudy(item, q[index === 1 ? 2 : 1]))
}));

function greatestCommonDivisor(a, b) {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

function rational(numerator, denominator = 1n) {
  if (!denominator) throw new Error('零分母或方程没有唯一解');
  const divisor = greatestCommonDivisor(numerator, denominator) * (denominator < 0n ? -1n : 1n);
  return [numerator / divisor, denominator / divisor];
}

function combine(first, second, sign = 1n) {
  return rational(first[0] * second[1] + sign * second[0] * first[1], first[1] * second[1]);
}

function readAffineSide(side) {
  let unknown = rational(0n);
  let constant = rational(0n);
  let offset = 0;
  const tokens = /([+-]?)(?:\\frac\{([^{}]+)\}\{(\d+)\}|(\d*x|\d+))/gy;
  while (offset < side.length) {
    tokens.lastIndex = offset;
    const grouped = tokens.exec(side);
    if (!grouped || (offset && !grouped[1])) throw new Error(`无法读出题干式子 ${side.slice(offset)}`);
    const sign = grouped[1] === '-' ? -1n : 1n;
    const divisor = BigInt(grouped[3] || '1');
    const terms = (grouped[2] ?? grouped[4]).match(/[+-]?\d*x|[+-]?\d+/g) || [];
    if (!terms.length || terms.join('') !== (grouped[2] ?? grouped[4])) throw new Error('存在非一次项');
    for (const term of terms) {
      const coefficient = term.endsWith('x') ? (term.slice(0, -1) || '1') : term;
      const amount = rational(sign * BigInt(coefficient === '-' ? '-1' : coefficient === '+' ? '1' : coefficient), divisor);
      if (term.endsWith('x')) unknown = combine(unknown, amount);
      else constant = combine(constant, amount);
    }
    offset = tokens.lastIndex;
  }
  return { unknown, constant };
}

export function verifyEquationSample(rows = EQUATION_SAMPLE) {
  const reasons = [];
  if (rows.length !== 3 || rows.filter(row => row.is_variant === 0).length !== 1) {
    reasons.push('需要一题母题和两题同源变式');
  }
  for (const row of rows) {
    try {
      const [leftText, rightText] = row.stem_text.match(/\$([^$]+)\$/)?.[1]?.replace(/\s/g, '').split('=') || [];
      if (!leftText || !rightText) throw new Error('题干缺少完整方程');
      const left = readAffineSide(leftText);
      const right = readAffineSide(rightText);
      const [coefficient, coeffDenominator] = combine(left.unknown, right.unknown, -1n);
      const [value, valueDenominator] = combine(right.constant, left.constant, -1n);
      const [n, d] = rational(value * coeffDenominator, valueDenominator * coefficient);
      const answer = row.answer_text.replace(/^\$x=|\$$/g, '').replace(/^-\\frac\{(\d+)\}\{(\d+)\}$/, '-$1/$2')
        .replace(/^\\frac\{(\d+)\}\{(\d+)\}$/, '$1/$2');
      if (answer !== (d === 1n ? String(n) : `${n}/${d}`)) throw new Error('公布答案与独立分数求解结果不一致');
      const study = JSON.parse(row.math_study_json);
      if (study.primaryNode.nodeId !== nodeId || row.manual_node_id !== nodeId) throw new Error('教材小节或目录ID错配');
      if (study.dim9_masterNote.noteMarkdown.length > 30) throw new Error('速记卡超过30字符');
      const fields = [row.stem_text, row.answer_text, row.analysis_text, ...JSON.stringify(study, null, 0).split('"')];
      if (fields.some(text => !hasBalancedKatexDelimiters(text))) throw new Error('公式定界符不闭合');
      if (row.is_variant && row.variant_of_id !== motherId) throw new Error('同源变式没有对应母题');
    } catch (error) {
      reasons.push(`${row.q_id}: ${error.message}`);
    }
  }
  return { pass: reasons.length === 0, reasons };
}

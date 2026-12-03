import { writeFileSync } from 'node:fs';

const classes = ['充分而不必要','必要而不充分','既充分又必要','既不充分也不必要'];
const problems = [
  ['基础','设 x 为实数。p 表示 x＞4，q 表示 x＞1。','充分而不必要',
    '两条命题都给出实数下界，比较它们约束的强弱。',
    '由 x＞4 可推出 x＞1。取 x＝2，q 为真而 p 为假，反向不成立。',
    '同时成立的一个例子只验证两集合有交集，验证正向蕴含要覆盖所有满足 p 的值。',
    '用 x＝2 核验反向失败，用两个下界的大小核验正向。',
    '若把 p 的下界改成 0，两条命题的蕴含方向会交换。'],
  ['基础','设 n 为整数。p 表示 n 是偶数，q 表示 n 是 6 的整数倍。','必要而不充分',
    '判定整除关系时，可将“是 6 的倍数”改写成 n＝6k。',
    '由 q 得 n＝6k＝2(3k)，所以 q⇒p。取 n＝8，它是偶数但不是 6 的倍数，故 p 不能推出 q。',
    '把“6 是偶数”错读成“每个偶数都是 6 的倍数”，会颠倒蕴含方向。',
    '用 8 检验 p 为真、q 为假，用任意整数 k 的形式检验 q⇒p。',
    '若 q 改为 n 是 2 的整数倍，p 与 q 双向等价。'],
  ['基础','设 x 为实数。p 表示 |x|＝3，q 表示 x²＝9。','既充分又必要',
    '平方和绝对值描述了同一距离条件，要检查负数支。',
    '由 |x|＝3 得 x²＝|x|²＝9。反过来，x²＝9 导出 x＝3 或 x＝−3，两值都满足 |x|＝3。',
    '开平方以后只写 x＝3，会误判 q 不能推出 p，x＝−3 也满足原式。',
    '分别求两个真值集合，二者都是 {−3,3}。',
    '把 p 改为 x＝3 后，q 的额外解 x＝−3 将阻断反向。'],
  ['基础','设 x 为实数。p 表示 x＞0，q 表示 x＜0。','既不充分也不必要',
    '分别在原点两边挑一个点，可以检验两个蕴含方向。',
    'x＝1 使命题 p 真、q 假，所以 p⇏q；x＝−1 使 q 真、p 假，所以 q⇏p。',
    '不能把“p 和 q 不能同时为真”直接换成“互为必要条件”。充分和必要需要分别验证。',
    '核查两个反例的真值组合分别为 (真,假) 与 (假,真)。',
    '若 q 改成 x≥0，两个区间开始重叠且有包含，结论随之变化。'],
  ['中等','设 x 为实数。p 表示 (x−1)(x−3)＜0，q 表示 1≤x＜3。','充分而不必要',
    '两根把数轴分成三段，临界点取舍决定是否能反推。',
    'p 的解集是 (1,3)，q 的解集是 [1,3)。前者包含在后者中；取 x＝1 可见 q 真、p 假。',
    '看到两个边界值相同就判断充要，会漏掉不等号在 x＝1 处的差别。',
    '取中间点 2 两式均真，取左端点 1 仅 q 真，取右端点 3 两式均假。',
    '若将 q 改为 1＜x＜3，则两个真值集合完全相同。'],
  ['中等','设 x、y 为实数。p 表示 x＋y＝0，q 表示 x²＝y²。','充分而不必要',
    '把平方相等改写成一个乘积为零，分清反向有几种分支。',
    '由 p 得 x＝−y，平方后得 q。由 q 得 (x−y)(x＋y)＝0，可能 x＝y。取 x＝y＝1，则 q 成立但 p 不成立。',
    '只从 x²＝y² 写 x＋y＝0，会漏掉 x−y＝0 的分支。',
    '在坐标平面中，p 表示斜率为 −1 的直线，q 表示斜率为 1 与 −1 的两条直线。',
    '若另规定 x 与 y 异号，q 的 x＝y 分支便被排除。'],
  ['中等','设 a、b 都为正实数。p 表示 ab＝1，q 表示 a＋b≥2。','充分而不必要',
    '正数乘积固定后，可以用平均值关系给出和的下界。',
    '若 ab＝1，则 a＋b≥2√(ab)＝2，故 p⇒q。取 a＝b＝2 时 a＋b＝4 而 ab＝4，故 q⇏p。',
    '将 a＋b≥2 代进 a＋b≥2√(ab)，两个共同下界之间没有必然比较关系。',
    '正向结论包含 a＝b＝1 的等号情况，反例 a＝b＝2 满足变量的正值限制。',
    '若把 q 改成 a＋b＝2，取 a＝2、b＝1/2 能检验正向是否还成立。']
];

const rows = problems.map(([difficulty,stem,answer,clue,steps,trap,verify,transfer],index) => {
  const labels = [...classes.slice(index % 4), ...classes.slice(0,index % 4)];
  const diagram = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 86" role="img"><title>检查两个蕴含方向</title><rect x="16" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><rect x="263" y="27" width="104" height="33" rx="5" fill="#edf2ff" stroke="#2759a5"/><g fill="#182948" font-size="15" text-anchor="middle"><text x="68" y="48">条件 p</text><text x="315" y="48">条件 q</text><text x="190" y="18">正向能推出吗？</text><text x="190" y="76">反向能推出吗？</text></g><path d="M127 35H255l-6-4m6 4l-6 4M255 51H127l6-4m-6 4l6 4" fill="none" stroke="#2759a5"/></svg>';
  return {
    subject:'senior_math', node_id:'senior_math_c2_i1', difficulty, question_type:'单选', score:5,
    stem_text:`${stem} p 是 q 的什么条件？`, options:labels.map((text,i)=>({label:'ABCD'[i],text})),
    answer_text:'ABCD'[labels.indexOf(answer)],
    analysis_text:`【4+2 实战解析】\n【题眼切入】${clue}\n【公式或定理选用】p⇒q 时 p 对 q 充分。q⇒p 时 p 对 q 必要。用明确反例否定不成立的方向。\n【步骤拆解】${steps} 所以 p 是 q 的${answer}条件。\n【易错陷阱】${trap}\n【快速核验】${verify}\n【迁移练习】${transfer}`,
    diagram_svg:diagram,
    textbook:{edition:'人教B版（2019年版）',volume:'高中数学 必修第一册',page:'31–34',
      source_url:'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/adb974b6-7312-4ad5-9adc-6e8d135eddbc.pkg/pdf.pdf#page=6'}
  };
});
writeFileSync(new URL('./math-logic.ndjson',import.meta.url),rows.map(row=>JSON.stringify(row)).join('\n')+'\n','utf8');

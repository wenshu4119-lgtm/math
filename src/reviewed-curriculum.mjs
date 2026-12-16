import { reviewedCoreQuestion, reviewedCoreDetail, correctedArchiveReview } from './art-120d-core.mjs';
// Versioned reading corrections. The course source and students' historical submissions stay intact.
export const contentReview = Object.freeze({version:'2026.12.12-r1',reviewer:'Codex · 原题复算'});
export const countQuestion = 'qb_math9d_fp_f62602d4a342b810_c2_i6';
export function reviewedBankQuestion(row) {
  if (!row||(row.q_id || row.question_id || row.qId || row.questionId) !== countQuestion) return row;
  const analysis = '个位取 2 时有 5×4＝20 种。个位取 4 或 6 时，每种都须扣掉前两位既无 1 又无 2 的 3×2 种，各有 14 种。合计 20＋14＋14＝48 种。另验，全部 60 种减去不含 1 和 2 的 12 种，仍为 48。';
  let study=row.math_study_json;
  if (typeof study==='string') {
    // The extension has a 0 in the sample space. Its independently verified 42 must stay.
    study=study.replace(/(60\s*-\s*12|20\s*\+\s*28)\s*=\s*42/g,'$1=48')
      .replace(/正确相加并填写\s*\$?42\$?/g,'正确相加并填写 48');
  }
  // A prompt-only projection must stay prompt-only, even when its ID matches.
  const next={...row};
  for(const key of ['answer_text','answer','answerText'])if(row[key]!=null&&String(row[key]).trim())next[key]='48';
  for(const key of ['analysis_text','analysis','analysisText'])if(row[key]!=null)next[key]=analysis;
  if(typeof study==='string'&&study)next.math_study_json=study;
  return next;
}

const derivativePoints = ['写出平均变化率 3','写出导数值 8','写全增区间和减区间'];
export function reviewedGuide(row) {
  const unit = /^kbsection_senior_math_rja19_elective2_5_([123])$/.exec(row.section_id);
  const raw = unit ? row.lesson_json.replace('undefined 1 分',derivativePoints[Number(unit[1])-1]+' 1 分') : row.lesson_json;
  return JSON.parse(raw.replace(/xinmathbb\s*R/g, 'x\\\\in\\\\mathbb{R}'));
}

const t = text => ({type:'text',text});
const m = latex => ({type:'latex',latex});
const br = {type:'break'};
function panels(lines) {
  return ['关联公式与核心知识点','破题思维引导','零基础分步推导','易错点与避坑提醒'].map((title,i)=>({
    title,runs:lines[i].flatMap((line,j)=>[...(j?[br]:[]),typeof line==='string'?t(line):line])
  }));
}
const reviewedHandouts = new Map();
function pair(first, second, ordinal, lines) {
  for (const id of [first,second]) reviewedHandouts.set(`jj-doc-${String(id).padStart(3,'0')}-q-${ordinal}`,panels(lines));
}
pair(333,356,'010',[
  ['有放回抽取，每次红球的概率均为 3/8。前 11 次的红球个数服从二项分布。',m('Y\\sim B(11,3/8)')],
  ['停在第 12 次，说明第 12 次一定是第 10 个红球。先把最后一次拿开，前面还需要几个红球？'],
  ['第 1 步　在前 11 次中选 9 个位置放红球，剩下 2 次为白球。',m('P(Y=9)=\\binom{11}{9}(3/8)^9(5/8)^2'),
   '第 2 步　最后一次与前 11 次独立，乘以再取到一个红球的概率。',m('P(X=12)=\\binom{11}{9}(3/8)^{10}(5/8)^2'),'因此选 D。'],
  ['若用 12 选 10，就把第 10 个红球提前出现的情形也算进去了。前 11 次的概率还要乘最后一次的 3/8。']
]);
pair(143,199,'061',[
  ['直方图的组频率等于组距乘纵轴高度。两组平均数相同，合并方差是两组方差按人数加权的平均。',m('s^2=(m s_x^2+n s_y^2)/200')],
  ['先用直方图面积补出未知高度。第三问把标准差的比记为 t，再找基本不等式恰好取等时的人数。'],
  ['第 1 步　组距均为 10。已知五组的高度和为 0.065，故 a＝0.1－0.065＝0.035。用各组中点按频率加权得 x＝80.7。最高组中点 z＝85。80 以下累计频率为 0.40。',
   m('y=80+10(0.50-0.40)/0.35=580/7,\\quad x<y<z'),
   '第 2 步　70 以下占 0.20，70 至 80 组占 0.20。还需 0.05，走过组距的四分之一，故下四分位数为 72.5。',
   '第 3 步　总样本有离散性，由已知乘积为正，可设 t＝sₓ/sᵧ＞0。合并方差等式两边同除以标准差的乘积。',
   m('mt+\\frac{n}{t}=160\\ge 2\\sqrt{mn},\\qquad n=200-m'),
   m('m(200-m)\\le6400\\Longleftrightarrow (m-40)(m-160)\\ge0'),
   '第 4 步　m≥n，故 m≥100，只能取 m≥160。m＝160，n＝40 时，下面的取等条件成立，最小值为 160。',
   m('mt=n/t\\Longleftrightarrow t^2=n/m=1/4,\\quad t=1/2')],
  ['先约定谁作分子。由 mt＝n/t 同乘 t 得 mt²＝n，故 t²＝n/m。代入 160×0.5＋40÷0.5＝160 核对。']
]);
pair(128,184,'008',[
  ['线面平行判定需要一条平面内的平行线。找三角形的两条边的中点，再连出中位线。侧面是全等的等腰梯形。'],
  ['连接 AC 与 BD 交于 O。E 已经是一个中点，另一个中点 O 在平面 BDE 内。求表面积时还要求出梯形的高。'],
  ['第 1 步　正方形对角线互相平分，O 是 AC 的中点。E 是 CC₁ 的中点。在三角形 ACC₁ 内，OE 是中位线。',
   m('OE\\parallel AC_1,\\qquad OE\\subset \\text{平面 }BDE'),
   '第 2 步　平面 BDE 与底面的交线为 BD，A 不在 BD 上，因此 AC₁ 不在平面 BDE 内。由线面平行判定得 AC₁ 平行于平面 BDE。',
   '第 3 步　在梯形 ABB₁A₁ 内作 A₁M 垂直 AB。两底差的一半就是 AM。',
   m('AM=\\sqrt2,\\quad A_1M=\\sqrt{3^2-(\\sqrt2)^2}=\\sqrt7'),
   '第 4 步　两底面积之和为 8＋32，四个侧面都要计入。',
   m('S=40+4\\cdot\\tfrac12(2\\sqrt2+4\\sqrt2)\\sqrt7=40+12\\sqrt{14}')],
  ['判定平行须排除所证直线在平面内的情形。侧棱长 3，梯形的高为 √7，求侧面积时要用后者。']
]);
pair(3,51,'001',[
  ['交集表示两个条件同时成立。取补集时要明确全集，本题以实数集为全集。'],
  ['先找图中没有涂色的部分。它恰是两个圆的公共区域，因此涂色部分要从实数集中去掉交集。'],
  ['第 1 步　A 要求 0 到 2 且两端都含，B 要求小于 0 或大于 1。重叠区域只有大于 1 且不超过 2 的部分。',
   m('A\\cap B=(1,2]'),'第 2 步　交集不含 1 而含 2。取补集后 1 保留，2 排除。',m('\\complement_{\\mathbb R}(A\\cap B)=(-\\infty,1]\\cup(2,+\\infty)'),'对应选项 A。'],
  ['先辨别涂色的是交集还是其补集。把 1、2 逐一代入，检查等号。']
]);

pair(3,51,'004',[
  ['交集的每个元素都要同时满足两边的条件。',m('x\\in A\\cap B\\iff x\\in A\\text{ 且 }x\\in B')],
  ['B 把自然语言中的哪一类整数写成了 2n？把 A 的四个元素逐个代入。'],
  ['B 由所有偶数组成。−1 和 1 除以 2 不是整数，可以排除。','0 可由 n＝0 得到，2 可由 n＝1 得到。这两个数都在 A 中，核对列举它们的选项。'],
  ['0 是偶数。不要因为它既不为正也不为负而把它漏掉。']
]);
pair(3,51,'006',[
  ['把两个等差数列都改写为余数条件。相同的余数可以先减掉。'],
  ['先把 x 减 1。减去以后，所得数要同时被哪两个数整除？'],
  ['设 x 同时属于 A、B。由 A 得 x−1 是 2 的倍数，由 B 得 x−1 是 3 的倍数。','2 和 3 互质，故 x−1 必须是 6 的倍数。反过来，6 的每个整数倍也都满足这两个条件。','把 1 加回，和选项中的表达式比较。'],
  ['两个集合表达式里的 k 各自取整数。不能把它们当成同一个未知数，直接令两式相等。']
]);
pair(3,51,'007',[
  ['相等的集合包含相同元素，列举时元素互异。n 个元素的集合共有 2ⁿ 个子集。'],
  ['先找 B 和 C 里已经共有的 m，再看 C 里的 3 在 B 里对应谁。'],
  ['两边去掉已共有的 m。若 2m−1=3，则 m=2，另两项满足 m²=3m−2=4。此时两集合均为 {2,3,4}。',
   '若 2m−1=3m−2，则 m=1，但这时 m² 不等于 3，舍去。','自然数集合 A 中不超过 3 的数与 B 共有 2、3。每个公共元素都有选或不选两种可能，按乘法原理计数。'],
  ['题目要的是子集个数。空集、只有 2、只有 3、含两个元素这四种选法要分别计入。']
]);

export function reviewedHandout(row) {
  const corrected = reviewedHandouts.get(row.id);
  if (!corrected) return row;
  const result={...row,contentReview};
  if (Object.hasOwn(row,'explanation_json')) result.explanation_json=JSON.stringify(corrected);
  if (/^jj-doc-(003|051)-q-001$/.test(row.id)) {
    const runs=JSON.parse(row.stem_json);
    result.stem_json=JSON.stringify(runs.map(run => run.latex?.includes('langle') ?
      m('A=\\{x\\mid 0\\le x\\le 2\\},\\quad B=\\{x\\mid x<0\\text{ 或 }x>1\\}') : run));
    const predicates=['x\\le 1\\text{ 或 }x>2','x<0\\text{ 或 }1<x<2','1\\le x<2','1<x\\le 2'];
    result.options_json=JSON.stringify(JSON.parse(row.options_json).map((op,i)=>({...op,runs:[m('\\{x\\mid '+predicates[i]+'\\}')]})));
  }
  return result;
}

export function reviewedRecitation(row) {
  const candle = row.item_id === 'art100dv2-8355b2e400491949caafdd4655d75d' || row.item_id === 'art100dv2-2d16a43369e0e581e4b8325904fc4d';
  const skylark = row.item_id === 'art100dv2-3c6fd4a988229492d495028956f129';
  if (!candle && !skylark) return row;
  const result = {...row};
  for (const key of ['teacher_recite_content','student_test_content','content','front_content']) {
    if (row[key]) result[key] = candle ? row[key].replace('《立在地球边上放号》','《红烛》') :
      row[key].replace('《峨日朵雪峰之侧》','《致云雀》');
  }
  return result;
}

const dayFive = new Map([
  ['art120d-math-38bb6698a0280a9e3d',['ACD','choice','求不等式 a(x−1)(x−a)＜0 的解集可能是哪几项？',
    '先按 a 的符号分类，再比较两根的大小。a＜0 时解在两根外侧，对应 A。a＞1 时解为 (1,a)，对应 C。a＝0 或 a＝1 时无解，对应 D。',
    'a＜0 时除以 a 要反向。0＜a＜1 时得到 (a,1)，不选 B。']],
  ['art120d-math-661a8d17a31ff1caf4',['(1,3)','exact','求分式不等式 (x−3)/(x−1)＜0 的解集。',
    '先排除 x＝1，再将两边同乘 (x−1)²。得到 (x−3)(x−1)＜0，两因式异号，所以 1＜x＜3。',
    '不能直接乘符号未知的分母。分母为零和分子为零的点均不取。']],
  ['art120d-math-87f79b465cadf669c0',['(-1,3)','exact','求 x²−2x−3＜0 的解集。',
    '把左边分解为 (x＋1)(x−3)。两根是 −1 和 3，开口向上，在两根之间取负，故 −1＜x＜3。',
    '常数项为负，两根异号。两个零点都不满足严格不等式。']],
  ['art120d-math-c48ddbb89566e8efc6',['(1,3)','exact','求 |x−2|＜1 的解集。',
    '到 2 的距离小于 1，即 −1＜x−2＜1。三边同加 2，得 1＜x＜3，区间写成 (1,3)。',
    '绝对值小于正数取中间一段。等于 1 的两个端点要排除。']],
  ['art120d-math-ed13ec695aba980d9c',['C','choice','已知 a＞0，b＞0，判断图中四个不等式哪个恒成立。',
    '由基本不等式 a＋b≥2√(ab)。因 √(ab)＞0，故 2√(ab)＞√(ab)，所以选 C。',
    'A 在 a＝b 时取等号。B 取 a＝1/2、b＝1/3 即得反例。D 的不等号方向相反。']]
]);

// OCR corrections are display-only. Original module strings still identify
// matching textbook examples in the database.
const courseTitleFixes=[
  ['物质输人与输出','物质输入与输出'],['人休的内环境','人体的内环境'],
  ['专题二词介','专题二介词'],['专题四词动','专题四动词'],['考点3/形容词','考点3形容词'],
  ['专题三数函','专题三函数'],['平而向量','平面向量'],['平而解析几何','平面解析几何'],
  ['专题八复 ·','专题八复数 ·'],['专题十三统 ·','专题十三统计 ·'],['专题十四概 ·','专题十四概率 ·'],
  ['初等函教','初等函数'],['同銷三角函数','同角三角函数'],['微专题教列','微专题数列'],
  ['数列求和一一一','数列求和——'],['作微写','微写作'],
  ['字宙航行','宇宙航行'],['专题十二场磁','专题十二磁场'],['考点2器变压','考点2变压器'],
  ['磁场磁感应强度安培力','磁场、磁感应强度与安培力'],['重力弹力摩擦力','重力、弹力与摩擦力'],
  ['受力分析共点力平衡','受力分析与共点力平衡'],['相互作用力力的合成和分解','相互作用力、力的合成与分解'],
  ['曲线运动运动的合成与分解','曲线运动、运动的合成与分解'],['分子动理论固体与液体','分子动理论、固体与液体'],
  ['气体热力学定律','气体与热力学定律'],['电容器电场能的性质','电容器与电场能的性质'],
  ['库仑定律电场强度','库仑定律、电场强度'],['行星的运动万有引力定律','行星的运动与万有引力定律'],
  ['带电粒子咻)在电场中的运动','带电粒子在电场中的运动'],['考点3核原子','考点3原子核'],
  ['电场线电荷静电现象','电场线与静电现象'],['电磁感应现象楞次定律','电磁感应现象与楞次定律'],
  ['洛伦兹力带电粒子','洛伦兹力与带电粒子'],['动量冲量动量定理','动量、冲量与动量定理'],
  ['简谐运动单摆受迫振动与共振','简谐运动、单摆、受迫振动与共振'],
  ['变轨问题星及三星模型','变轨问题、双星及三星模型'],['光的折射全反射','光的折射与全反射'],
  ['原子结构氢原子能级','原子结构与氢原子能级'],['光电效应波粒二象性','光电效应与波粒二象性'],
  ['化学平衡化学反应的方向','化学平衡与化学反应的方向'],['元素周期律物质结构与性质','元素周期律、物质结构与性质'],
  ['化学键分子结构与性质','化学键、分子结构与性质'],['元素周期律元素周期表','元素周期律与元素周期表'],
  ['原子结构核外电子排布','原子结构与核外电子排布'],['金属矿物的开发与利用金属材料','金属矿物的开发与利用、金属材料'],
  ['奠定与而临','奠定与面临'],['多元而貌','多元面貌'],['阶段检测鬈','阶段检测卷'],
  ['中匡特色','中国特色'],['个人收人分配','个人收入分配'],['法治社厶','法治社会']
];
export function courseTitle(raw) {
  if (!raw || typeof raw!=='string') return raw;
  let title=raw.replace(/考点1集$/u,'考点1集合')
    .replace(/^专题五信息类文本阅读(?= · 文体\d+(?:戏剧|散文|小说))/u,'文学类文本阅读')
    .replace(/^专题十七 · (?=考点[12](?:冷战|资本主义国家))/u,'专题十七 第二次世界大战后的世界 · ');
  for (const [before,after] of courseTitleFixes) if (title.includes(before)) title=title.replaceAll(before,after);
  return title;
}

export function reviewedTrainingHistory(item) {
  let display=correctedArchiveReview(item);
  if(dayFive.has(item.id) && item.gradeVersion!==contentReview.version && (item.answer!==undefined || item.teacherContent!==undefined)){
    const row=reviewedTraining({question_id:item.id,answer:'',analysis:'',solution_images:JSON.stringify(item.solutionImages||[])});
    const changed=(item.answer??item.teacherContent)!==row.answer;
    display={...item,answer:row.answer,teacherContent:row.answer,analysis:row.analysis,stem:row.stem,content:row.stem,
      solutionImages:JSON.parse(row.solution_images),answer_image_url:JSON.parse(row.solution_images)[0]||null,
      gradeVersion:row.gradeVersion,...(item.parts?{parts:item.parts.map(p=>({...p,expected:row.answer}))}:{}),
      ...(changed?{needsRecheck:true,correctionNote:'参考答案已校订，历史得分保留。请按当前题目重新核对。'}:{})};
  }
  return display.module ? {...display,module:courseTitle(display.module)} : display;
}

export function reviewedTraining(row) {
  const value=dayFive.get(row.question_id);
  if (!value) return reviewedCoreQuestion(row);
  const [answer,grading_mode,stem,analysis,pitfall]=value;
  const result={ ...row,gradeVersion:contentReview.version,grading_mode,stem:stem+(grading_mode==='choice'?'\n{{image:1}}':'') };
  if (Object.hasOwn(row,'answer')) result.answer=answer;
  if (Object.hasOwn(row,'analysis')) result.analysis=analysis+' '+pitfall;
  if (grading_mode==='choice') result.options=JSON.stringify(['A','B','C','D']);
  if (row.question_id==='art120d-math-87f79b465cadf669c0' && row.solution_images)
    result.solution_images=JSON.stringify(JSON.parse(row.solution_images).slice(-1));
  return result;
}
export function trainingDetail(id) {
  const value=dayFive.get(id);
  if (!value) return reviewedCoreDetail(id);
  const [answer,kind,stem,analysis,pitfall]=value;
  return { hook_line:kind==='choice'?'先找成立条件，再逐项验证。':'先找边界，再判断哪一段满足条件。',
    formula_or_model:stem, step_by_step:[{step_title:'从条件推导',action:analysis,pitfall},
      {step_title:'核对结果',action:'逐项核对题目要求。结论：'+answer+'。',pitfall:kind==='choice'?'逐项检查能否成立，别遗漏特殊值。':'将边界代回，核对开闭与范围。'}],
    prerequisite_basics:['不等式性质与区间表示'] };
}

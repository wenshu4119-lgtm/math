import {computeLayer1QuestionTargets} from './gaokao-question-graph.mjs';
import {JUNIOR_MATH_PEP_NODES} from './junior-math-catalog.mjs';
import {FULL_MANUAL_CATALOG} from './manual-catalog.mjs';
import {chineseCourseTopics,chineseStudyTrack} from './chinese-score-track.mjs';

const MATH_TOPICS = [
  ['sets','集合、逻辑与不等式',[1,2,3,4,5],['9.1','9.2']],
  ['functions','函数图像与幂、指、对运算',[6,7,8,9,10,11,12,13],['22.1','19.1','21.2']],
  ['trig','三角函数与恒等变换',[28,29,30,31],['28.1']],
  ['triangles','正余弦定理与解三角形',[32,33,34],['17.1','27.2']],
  ['vectors','平面向量与复数',[35,36,37,38,39],['7.1']],
  ['sequences','等差等比数列与常规求和',[40,41,42,43,44,45],[]],
  ['space','空间几何与线面关系',[46,47,48,49,50,51,53,54,56],['4.1','29.2']],
  ['lines','直线与圆的方程和位置关系',[57,58,59,60,61,62,63],['24.1']],
  ['probability','计数、概率与读图统计',[83,84,85,86,87,88,89,90,91,92,93],['25.2','20.1']],
  ['conics','圆锥曲线的定义与标准方程',[64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82],['8.2']],
  ['derivatives','导数与常规单调性',[14,15,16,17,18,19,20,21,22,23,24,25,26,27],['22.1']]
];
const JUNIOR_FOUNDATIONS = new Map([...JUNIOR_MATH_PEP_NODES.values()].map(node => [node.section,node]));
const FOUNDATION_GUIDED_MINUTES = 15;
const FOUNDATION_PRACTICE_MINUTES = 45;
// Six to nine representative foundation lessons can fit into the first stretch of a normal course.
const FOUNDATION_LIMIT = 9;
const CURRICULUM_SAMPLE_CAP = 135;
const MATH_FORMULA_DRILLS = Object.freeze({
  sets:{prompt:'x ∈ A∩B 当且仅当 x __ A 且 x __ B。',answer:'∈；∈'},
  functions:{prompt:'y = a(x−h)²+k（a ≠ 0）的顶点坐标是 __，对称轴为 x = __。',answer:'(h,k)；h'},
  trig:{prompt:'sin(α+β) = __ + __。',answer:'sinα·cosβ；cosα·sinβ'},
  triangles:{prompt:'余弦定理中，c² = a²+b²− __。',answer:'2ab·cos C'},
  vectors:{prompt:'向量 a 与 b 的数量积为 |a|·|b|· __。',answer:'cosθ，其中 θ 为两非零向量的夹角'},
  sequences:{prompt:'等差数列前 n 项和 Sₙ = n(a₁ + __) / 2。',answer:'aₙ'},
  space:{prompt:'直角三角形两直角边长 a、b，斜边长 c 满足 a² + b² = __。',answer:'c²'},
  lines:{prompt:'圆心为 (a,b)，半径为 r 的圆，标准方程为 __。',answer:'(x−a)² + (y−b)² = r²'},
  probability:{prompt:'n 个等可能的基本事件中，事件 A 恰含 m 个，P(A) = __。',answer:'m/n'},
  conics:{prompt:'椭圆 x²/a² + y²/b² = 1（a>b>0），其半焦距满足 c² = __。',answer:'a² − b²'},
  derivatives:{prompt:'若 f 在区间内可导且处处满足 f′(x)>0，则 f 在该区间 __。',answer:'严格递增'}
});

const sum = list => list.reduce((a,b) => a+b,0);
const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const array = value => Array.isArray(value) ? value : [];
const unique = values => [...new Set(values)];
const byOrder = (a,b) => a.order-b.order || a.nodeId.localeCompare(b.nodeId);

function canonicalCatalog(pool,stage) {
  const catalog = FULL_MANUAL_CATALOG[stage]?.[pool.subject.subjectKey];
  if (!catalog || pool.catalogNodeCount < catalog.totalNodes*.85) return null;
  const catalogueIds = new Set(catalog.flatNodes.map(node => node.nodeId));
  if (!pool.catalogueNodes.every(node => catalogueIds.has(node.nodeId))) return null;
  return catalog;
}

function lessonReadiness(unit) {
  const rows = array(unit.deliveryQuestions);
  const hasMother = rows.some(row => Number(row.isVariant ?? row.is_variant)===0);
  return (hasMother ? 8 : 0)+Math.min(4,rows.length || array(unit.questionIds).length);
}

function difficultyRank(unit,idealTier) {
  return unit.difficultyTier>idealTier ? (unit.difficultyTier-idealTier)*4
    : Math.max(0,idealTier-1-unit.difficultyTier);
}

function chooseRepresentatives(candidates,limit,idealTier,slots) {
  const chapters = new Map();
  const usage = new Map();
  const chosen = [];
  const candidatesLeft = [...candidates];
  const rank = unit => (chapters.get(unit.chapterId)||0)*5 + (usage.get(unit.slotId)||0)*2
    + difficultyRank(unit,idealTier)*3 - lessonReadiness(unit);
  for (let i=0;i<limit&&candidatesLeft.length;i+=1) {
    candidatesLeft.sort((a,b) => rank(a)-rank(b)||byOrder(a,b));
    const unit = candidatesLeft.shift();
    let slot = slots?.find(item => item.slotId===unit.slotId);
    if (!slot && slots?.length) slot = [...slots].sort((a,b) =>
      Number(b.catalogChapterIds.includes(unit.chapterId))-Number(a.catalogChapterIds.includes(unit.chapterId))
      || (usage.get(a.slotId)||0)-(usage.get(b.slotId)||0)||a.order-b.order)[0];
    const selected = slot ? {...unit,slotId:slot.slotId} : unit;
    chosen.push(selected);
    chapters.set(unit.chapterId,(chapters.get(unit.chapterId)||0)+1);
    usage.set(selected.slotId,(usage.get(selected.slotId)||0)+1);
  }
  return chosen.sort(byOrder);
}

function activeMathTopics(subject) {
  const current = computeLayer1QuestionTargets('math',subject.targetScore).slots.filter(slot => slot.layer1Target>0);
  const base = new Map(computeLayer1QuestionTargets('math',subject.startScore).slots.map(slot => [slot.slotId,slot.layer1Target]));
  const normalCoverage = subject.requiredGain / subject.maxScore >= .10;
  return MATH_TOPICS.flatMap(([id,title,chapters,foundation]) => {
    const chapterIds = chapters.map(number => 'senior_math_c'+number);
    const slots = current.filter(slot => slot.catalogChapterIds.some(chapterId => chapterIds.includes(chapterId)));
    const gain = sum(slots.map(slot => Math.max(0,slot.layer1Target-(base.get(slot.slotId)||0))));
    if (!slots.length || (!normalCoverage && !gain)) return [];
    return [{id,title,chapterIds,slots,gain,foundation}];
  });
}

function mathFoundation(clusters,subject,greenIds) {
  if (subject.startScore/subject.maxScore>=.4) return [];
  const selected = [];
  const used = new Set(greenIds);
  for (const entry of clusters) {
    for (const section of entry.foundation || []) {
      const node = JUNIOR_FOUNDATIONS.get(section);
      if (!node || used.has(node.nodeId)) continue;
      used.add(node.nodeId);
      selected.push({nodeId:node.nodeId,title:node.title,textbookRef:node.textbookRef,topicId:entry.id,topicTitle:entry.title,
        minutes:FOUNDATION_GUIDED_MINUTES+FOUNDATION_PRACTICE_MINUTES,guidedMinutes:FOUNDATION_GUIDED_MINUTES});
      break;
    }
    if (selected.length===FOUNDATION_LIMIT) break;
  }
  return selected;
}

function selectMath(pool,greenIds,available) {
  const {subject} = pool;
  const targetRatio = subject.targetScore / subject.maxScore;
  const gainRatio = subject.requiredGain / subject.maxScore;
  const idealTier = targetRatio >= .88 ? 5 : targetRatio > .76 ? 4 : targetRatio > .57 ? 3 : 2;
  const desiredDepth = Math.max(1,Math.round(1+6*Math.sqrt(gainRatio)+targetRatio));
  const selected = [];
  const clusters = activeMathTopics(subject).flatMap((entry,index) => {
    const scope = new Set(entry.chapterIds);
    const slotIds = new Set(entry.slots.map(slot => slot.slotId));
    const candidates = available.filter(unit => scope.has(unit.chapterId)&&unit.difficultyTier<=idealTier
      && (slotIds.has(unit.slotId) || !entry.slots.some(slot => slot.catalogChapterIds.includes(unit.chapterId))));
    const green = pool.catalogueNodes.filter(unit => scope.has(unit.chapterId)&&unit.isGreen&&unit.difficultyTier<=idealTier);
    const pick = chooseRepresentatives(candidates,Math.max(0,desiredDepth-Math.ceil(green.length*desiredDepth/Math.max(1,candidates.length+green.length))),
      idealTier,entry.slots);
    if (!pick.length) return [];
    const formulaDrill = MATH_FORMULA_DRILLS[entry.id];
    selected.push(...pick.map((unit,i) => ({...unit,topicClusterId:entry.id,topicClusterOrder:index,
      ...(i===0||i===pick.length-1?{formulaDrill}:{})})));
    return [{...entry,nodeIds:pick.map(unit => unit.nodeId)}];
  });
  return {selected,clusters,prerequisites:mathFoundation(clusters,subject,greenIds)};
}

function chapterClusters(catalog) {
  const groups = new Map();
  for (const chapter of catalog.chapters) {
    const label = chapter.group || chapter.title;
    if (!groups.has(label)) groups.set(label,[]);
    groups.get(label).push(chapter);
  }
  return [...groups].flatMap(([group,chapters],index) => {
    const chunkSize = Math.ceil(chapters.length/Math.ceil(chapters.length/3));
    return Array.from({length:Math.ceil(chapters.length/chunkSize)},(_,chunk) => {
      const members = chapters.slice(chunk*chunkSize,(chunk+1)*chunkSize);
      return {id:catalog.subjectKey+'-'+index+'-'+chunk,title:members.length===1?members[0].title
        : chapters.length<=chunkSize ? group : group+' · '+members[0].title,chapterIds:members.map(chapter=>chapter.chapterId)};
    });
  });
}

function selectGeneral(pool,catalog,available) {
  const {subject} = pool;
  const targetRatio = subject.targetScore / subject.maxScore;
  const gainRatio = subject.requiredGain / subject.maxScore;
  const idealTier = targetRatio > .80 ? 5 : targetRatio > .68 ? 4 : 3;
  const desired = Math.ceil(CURRICULUM_SAMPLE_CAP*Math.sqrt(gainRatio));
  const sections = chapterClusters(catalog).flatMap((entry,index) => {
    const scope = new Set(entry.chapterIds);
    const candidates = available.filter(unit => scope.has(unit.chapterId)&&unit.difficultyTier<=idealTier);
    if (!candidates.length) return [];
    const credits = pool.catalogueNodes.filter(unit => scope.has(unit.chapterId)&&unit.isGreen&&unit.difficultyTier<=idealTier).length;
    return [{entry,index,candidates,credits}];
  });
  const selected = [];
  const clusters = [];
  const weights = sections.map(row => Math.sqrt(row.candidates.length+row.credits));
  const fullWeight = sum(weights);
  const capacities = sections.map(row => Math.min(row.candidates.length,Math.max(1,Math.ceil(row.entry.chapterIds.length*2.8))));
  const counts = weights.map((weight,index) => Math.min(capacities[index],Math.max(0,Math.floor(desired*weight/fullWeight))));
  for (let remaining = desired-sum(counts);remaining>0;remaining-=1) {
    let best = -1;
    for (let i=0;i<sections.length;i+=1) {
      if (counts[i]>=capacities[i]) continue;
      if (best<0 || (counts[i]+1)/weights[i] < (counts[best]+1)/weights[best]) best = i;
    }
    if (best<0) break;
    counts[best]+=1;
  }
  for (const [i,row] of sections.entries()) {
    const count = Math.max(0,counts[i]-Math.ceil(row.credits*counts[i]/(row.candidates.length+row.credits)));
    const pick = chooseRepresentatives(row.candidates,count,idealTier);
    if (!pick.length) continue;
    clusters.push({...row.entry,nodeIds:pick.map(unit => unit.nodeId)});
    selected.push(...pick.map(unit => ({...unit,topicClusterId:row.entry.id,topicClusterOrder:row.index})));
  }
  return {selected,clusters,prerequisites:[]};
}

function coveredQuestions(canonicalUnits,clusters,selected,seniorMath) {
  const selectedIds = new Set(selected.map(unit => unit.nodeId));
  const candidates = canonicalUnits.filter(unit => !selectedIds.has(unit.nodeId) && !unit.isGreen)
    .sort(byOrder);
  const byCluster = {};
  const byChapter = {};
  for (const cluster of clusters) {
    const chapters = new Set(cluster.chapterIds);
    const chapterRows = candidates.filter(unit => chapters.has(unit.chapterId)
      && (!seniorMath||unit.difficultyTier<=3));
    for (const unit of chapterRows) {
      const bank = array(unit.deliveryQuestions).map(row => ({...row,nodeId:unit.nodeId}));
      if (!bank.length) continue;
      (byChapter[unit.chapterId] ||= []).push(...bank);
      (byCluster[cluster.id] ||= []).push(...bank);
    }
  }
  return {byChapter,byCluster};
}

export function selectDeliveryTopics(pools,{stage,greenNodeIds=[],learningAbility,maxDifficultyTier=5}={}) {
  const catalogStage = stage==='junior'?'junior':'senior';
  const catalogs = pools.map(pool => canonicalCatalog(pool,catalogStage));
  if (!catalogs.every(Boolean)) return null;
  const green = new Set(greenNodeIds);
  const selected = [];
  const bySubject = {};
  for (const [index,cohort] of pools.entries()) {
    const pool = {...cohort,catalogueNodes:cohort.catalogueNodes.filter(unit => unit.difficultyTier<=maxDifficultyTier)};
    const {subject} = pool;
    const isSeniorMath = catalogStage==='senior'&&subject.subjectKey==='math';
    const chineseTrack = catalogStage==='senior'&&subject.subjectKey==='cn' ? chineseStudyTrack(subject.targetScore,learningAbility) : null;
    const scores = new Map(pool.units.map(unit => [unit.nodeId,unit.scoreGain]));
    const available = subject.requiredGain>0 ? (isSeniorMath ? pool.units : pool.catalogueNodes)
      .filter(unit => !unit.isGreen).map(unit => ({...unit,scoreGain:scores.get(unit.nodeId)||.1})) : [];
    const result = !available.length ? {selected:[],clusters:[],prerequisites:[]}
      : isSeniorMath ? selectMath(pool,green,available) : chineseTrack
        ? {...chineseCourseTopics(chineseTrack,available),prerequisites:[]} : selectGeneral(pool,catalogs[index],available);
    const actualGain = Math.max(0,subject.requiredGain);
    const relativeGains = result.selected.map(unit => Math.max(.1,finite(unit.scoreGain)));
    const gainSum = sum(relativeGains);
    selected.push(...result.selected.map((unit,i) => ({...unit,scoreGain:actualGain*relativeGains[i]/gainSum})));
    bySubject[subject.subjectKey] = {
      subjectKey:subject.subjectKey,isSeniorMath,topicClusters:result.clusters.map(({id,title,chapterIds,nodeIds}) => ({id,title,chapterIds,nodeIds})),
      prerequisites:result.prerequisites,
      ...(chineseTrack && result.selected.length ? {chineseTrack}:{}),
      ...coveredQuestions(pool.catalogueNodes,result.clusters,result.selected,isSeniorMath)
    };
  }
  return {selected,bySubject};
}

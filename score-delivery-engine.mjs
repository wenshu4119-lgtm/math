import {chineseDailyPasses} from './chinese-score-track.mjs';

const LESSON_MINUTES = 120;
const MAX_FACE_TO_FACE_MINUTES = 360;
const MAX_LESSONS = 200;
const FACE_TO_FACE_SHARE = 0.30;
const MATH_FOUNDATION_COEFFICIENT = 1.05;
const FACE_TO_FACE_WEIGHTS = Object.freeze({
  math:1.35,phys:1.30,chem:1.30,en:0.55,cn:0.55,hist:0.75,geo:0.75,politics:0.75,bio:0.75
});

export function estimateFaceToFaceLessons(unweightedMinutes, faceToFaceWeight, foundationCoefficient = 1) {
  return Math.ceil(unweightedMinutes * FACE_TO_FACE_SHARE * faceToFaceWeight * foundationCoefficient / LESSON_MINUTES - 1e-9);
}
const MOCK_RESERVE = 0.15;
const MEMORY_SUBJECTS = new Set(['cn','en','hist','politics','geo']);
const QUESTION_PHASES = ['mother','homework','acceptance','review'];
const PHASE_LABELS = { mother:'课堂母题',homework:'课后作业',acceptance:'过关验收',review:'错题复习' };
const sum = values => values.reduce((total,value) => total+value,0);

const ABILITY_COEFFICIENTS = Object.freeze({fast:.95,regular:1.15,intensive:1.30});
const TOPIC_REVIEW_COUNT = 2;
const MOCK_QUESTION_COUNT = 12;
const MOCK_SCORE_INTERVAL = 20;

export function normalizeLearningAbility(ability) {
  return Object.hasOwn(ABILITY_COEFFICIENTS,ability) ? ability : 'regular';
}

function distribute(total,weights) {
  const denominator = sum(weights);
  if (!denominator) return weights.map(() => 0);
  const exact = weights.map(weight => total*weight/denominator);
  const whole = exact.map(Math.floor);
  const ranked = exact.map((value,index) => ({index,remainder:value-whole[index]}))
    .sort((a,b) => b.remainder-a.remainder || a.index-b.index);
  const remainder = total-sum(whole);
  for (let i=0;i<remainder;i+=1) whole[ranked[i].index] += 1;
  return whole;
}

function splitTime(minutes) {
  const faceToFaceMinutes = Math.ceil(minutes*FACE_TO_FACE_SHARE - 1e-9);
  const [soloMinutes,closedBookMinutes] = distribute(minutes-faceToFaceMinutes,[45,25]);
  return {faceToFaceMinutes,soloMinutes,closedBookMinutes};
}

function workProfile(subject) {
  const ratio = subject.startScore/subject.maxScore;
  const friction = ratio<0.4 ? 1.35 : ratio<=0.65 ? 1 : 1.25;
  const training = MEMORY_SUBJECTS.has(subject.subjectKey) ? 30 : 35;
  return {friction,baseTopicMinutes:training+55,basePhaseMinutes:[25,training,20,10]};
}

function clusterWorkProfile(subject,profile,ability,topicCount) {
  // A representative task covers a lesson example, independent transfer, review and verified correction.
  const phase = subject.subjectKey==='math' ? [32,65,33,18]
    : MEMORY_SUBJECTS.has(subject.subjectKey) ? [32,80,46,23] : [36,74,37,22];
  const {prerequisites} = profile;
  const prerequisiteMinutes = sum(prerequisites.map(item => item.minutes));
  const autonomousFoundationMinutes = sum(prerequisites.map(item => Math.max(0,item.minutes-item.guidedMinutes)));
  const mockCount = topicCount ? Math.min(6,Math.ceil(subject.requiredGain/MOCK_SCORE_INTERVAL)) : 0;
  const mockDuration = subject.subjectKey==='math' ? 120 : 90;
  return {friction:ABILITY_COEFFICIENTS[ability],baseTopicMinutes:sum(phase),basePhaseMinutes:phase,
    topicClusters:profile.topicClusters,prerequisites,prerequisiteMinutes,autonomousFoundationMinutes,mockCount,mockDuration};
}

function questionRows(unit) {
  const canonical = (unit.deliveryQuestions || []).map(row => ({
    qId:row.qId || row.q_id,
    nodeId:unit.nodeId,
    isVariant:(row.isVariant ?? row.is_variant) == null ? null : Boolean(Number(row.isVariant ?? row.is_variant)),
    variantOfId:row.variantOfId || row.variant_of_id || ''
  })).filter(question => question.qId);
  const seen = new Set(canonical.map(question => question.qId));
  return canonical.concat((unit.questionIds || []).filter(id => !seen.has(id))
    .map(qId => ({qId,nodeId:unit.nodeId,isVariant:null,variantOfId:''})));
}

function takeQuestions(candidates,limit,used,phase) {
  const taken = [];
  for (const question of candidates) {
    if (used.has(question.qId)) continue;
    used.add(question.qId);
    taken.push({...question,phase});
    if (taken.length===limit) break;
  }
  return taken;
}

function phaseTotals(questions,requested) {
  const result = Object.fromEntries(QUESTION_PHASES.map(phase => {
    const questionIds = questions.filter(question => question.phase===phase).map(question => question.qId);
    const count = requested[phase] || 0;
    return [phase,{requested:count,bound:questionIds.length,missing:Math.max(0,count-questionIds.length),questionIds}];
  }));
  const entries = Object.values(result);
  result.total = {requested:sum(entries.map(entry => entry.requested)),bound:questions.length,
    missing:sum(entries.map(entry => entry.missing)),questionIds:questions.map(question => question.qId)};
  return result;
}

function bindTopic(unit,used) {
  const bank = questionRows(unit);
  const mother = takeQuestions(bank.filter(question => question.isVariant===false),1,used,'mother');
  const motherId = mother[0]?.qId;
  const sameMother = bank.filter(question => Boolean(motherId && question.variantOfId===motherId));
  const variants = sameMother.concat(bank.filter(question => question.isVariant===true));
  const acceptance = takeQuestions(variants,2,used,'acceptance');
  const homework = takeQuestions(variants,2,used,'homework');
  const phaseQuestions = [...mother,...homework,...acceptance];
  return {phaseQuestions,questionTotals:phaseTotals(phaseQuestions,{mother:1,homework:2,acceptance:2})};
}

function relatedBank(rows,targetNode,alignment) {
  return (rows || []).map(row => ({qId:row.qId || row.q_id,nodeId:targetNode,sourceNodeId:row.nodeId,
    isVariant:Boolean(Number(row.isVariant ?? row.is_variant)),variantOfId:row.variantOfId || row.variant_of_id || '',alignment}))
    .filter(row => row.qId);
}

function clusteredBinding(unit,profile,used,mother) {
  const bank = questionRows(unit);
  const exact = bank.map(question => ({...question,alignment:mother?.qId&&question.variantOfId===mother.qId ? 'variant':'node'}));
  const sameChapter = relatedBank(profile.byChapter[unit.chapterId],unit.nodeId,'chapter');
  const sameCluster = relatedBank(profile.byCluster[unit.topicClusterId],unit.nodeId,'cluster');
  const candidates = exact.filter(question=>question.alignment==='variant').concat(exact,sameChapter,sameCluster);
  const acceptance = takeQuestions(candidates,2,used,'acceptance');
  const homework = takeQuestions(candidates,2,used,'homework');
  const phaseQuestions = [...(mother?[{...mother,phase:'mother',alignment:'node'}]:[]),...homework,...acceptance];
  return {phaseQuestions,questionTotals:phaseTotals(phaseQuestions,{mother:1,homework:2,acceptance:2})};
}

function makeTasks(lane,units,options,usedQuestions) {
  const faceMinutes = distribute(lane.allocation.faceToFaceMinutes,lane.topicMinutes);
  const trainingPool = Math.min(lane.allocation.soloMinutes,sum(lane.topicMinutes)-lane.allocation.faceToFaceMinutes);
  const soloMinutes = distribute(trainingPool,lane.topicMinutes.map((minutes,index) => minutes-faceMinutes[index]));
  const topicProfile = options.topicProfiles?.[lane.subjectKey];
  return units.map((unit,index) => {
    const minutes = lane.topicMinutes[index];
    const allocation = {faceToFaceMinutes:faceMinutes[index],soloMinutes:soloMinutes[index],
      closedBookMinutes:minutes-faceMinutes[index]-soloMinutes[index]};
    const [handout,training,review,verify] = distribute(minutes,lane.basePhaseMinutes);
    const linked = options.recitationBySubject?.[lane.subjectKey] || [];
    const matched = linked.filter(item => item.nodeId===unit.nodeId);
    const recitationItemIds = [...new Set(matched.map(item => item.itemId || item.item_id).filter(Boolean))].slice(0,3);
    const binding = topicProfile ? clusteredBinding(unit,topicProfile,usedQuestions,options.mothers?.get(unit.nodeId)) : bindTopic(unit,usedQuestions);
    const taskId = `${options.taskPrefix}:${unit.nodeId}`;
    const workItems = [
      {id:`${unit.nodeId}:handout`,type:'handout',phase:'handout',minutes:handout,label:`研读「${unit.nodeTitle}」对应教材或讲义`},
      {id:`${unit.nodeId}:recitation`,type:'recitation',phase:'review',minutes:review,label:`闭卷复述「${unit.nodeTitle}」并核对要点`,
        ...(unit.formulaDrill?{formulaDrill:unit.formulaDrill}:{})},
      ...(binding.questionTotals.acceptance.missing ? [{id:`${unit.nodeId}:concept`,type:'concept',phase:'verification',
        minutes:verify,label:`用教材例题自检「${unit.nodeTitle}」的完整解题步骤`}] : [])
    ];
    return {taskId,nodeId:unit.nodeId,nodeTitle:unit.nodeTitle,subjectKey:unit.subjectKey,chapterId:unit.chapterId,
      chapterTitle:unit.chapterTitle,slotId:unit.slotId,difficultyTier:unit.difficultyTier,
      ...(unit.chineseFocus ? {chineseFocus:unit.chineseFocus}:{}),
      ...(topicProfile ? {topicClusterId:unit.topicClusterId,topicClusterOrder:unit.topicClusterOrder}:{}),
      goalScore:lane.questionSlots?.find(slot => slot.slotId===unit.slotId)?.plannedScore ?? lane.targetScore,
      questionNo:lane.questionSlots?.find(slot => slot.slotId===unit.slotId)?.questionNo || '',
      difficultyLabel:unit.difficultyLabel,scoreGain:unit.scoreGain,kind:'mastery',delivery:true,
      minutes,estimatedMinutes:minutes,status:'pending',sortOrder:index+1,allocation,
      phases:[
        {type:'handout',label:'听课与讲义研读',minutes:handout},
        {type:'training',label:'靶向训练',minutes:training},
        {type:'review',label:'次日错题回炉与背诵',minutes:review},
        {type:'verification',label:'过关核验',minutes:verify}
      ],
      workItems,questionIds:binding.phaseQuestions.map(question => question.qId),
      requiredCorrect:binding.questionTotals.acceptance.bound,recitationItemIds,...binding};
  });
}

function lessonGroups(tasks,number,clustered,maxTopics) {
  const groups = [];
  const introduced = new Set();
  let offset = 0;
  for (let i=0;i<number;i+=1) {
    const pending = tasks.length-offset;
    const seats = number-i;
    const minGroup = clustered?2:3;
    const count = Math.min(pending,Math.max(i===0 ? Math.min(minGroup,tasks.length) : 0,Math.ceil(pending/seats)));
    const primary = tasks.slice(offset,offset+Math.min(maxTopics,count));
    offset+=primary.length;
    const topics = primary.map(task => ({task,revisit:false}));
    primary.forEach(task => introduced.add(task.nodeId));
    const anchor = primary.at(-1) || groups.at(-1)?.at(-1)?.task;
    const revisits = tasks.filter(task => introduced.has(task.nodeId) && !primary.includes(task))
      .sort((a,b) => Number(b.chapterId===anchor?.chapterId)-Number(a.chapterId===anchor?.chapterId)
        || Math.abs(a.sortOrder-(anchor?.sortOrder||1))-Math.abs(b.sortOrder-(anchor?.sortOrder||1)));
    for (const task of revisits.slice(0,Math.max(0,Math.min(minGroup,tasks.length)-topics.length))) topics.push({task,revisit:true});
    groups.push(topics);
  }
  return groups;
}

function lessonFromGroup(lane,group,index,bankByNode,usedQuestions,topicProfile,stageMock,prerequisite) {
  const topics = group.map(({task,revisit}) => ({
    taskId:task.taskId,nodeId:task.nodeId,nodeTitle:task.nodeTitle,chapterId:task.chapterId,chapterTitle:task.chapterTitle,revisit,
    goalScore:task.goalScore,questionNo:task.questionNo,topicClusterId:task.topicClusterId,
    acceptanceQuestionIds:revisit ? [] : task.questionTotals.acceptance.questionIds
  }));
  const primary = group.filter(topic => !topic.revisit);
  const phaseQuestions = primary.flatMap(({task}) => task.phaseQuestions);
  const reviewCount = topicProfile?TOPIC_REVIEW_COUNT:5;
  const ownQuestions = topics.flatMap(topic => bankByNode.get(topic.nodeId)||[]);
  const nearbyQuestions = topicProfile ? topics.flatMap(topic => relatedBank(topicProfile.byChapter[topic.chapterId],topic.nodeId,'chapter')
    .concat(relatedBank(topicProfile.byCluster[topic.topicClusterId],topic.nodeId,'cluster'))) : [];
  const candidates = ownQuestions.concat(nearbyQuestions);
  phaseQuestions.push(...takeQuestions(candidates,reviewCount,usedQuestions,'review'));
  if (stageMock) {
    const mockRows = takeQuestions(candidates,MOCK_QUESTION_COUNT,usedQuestions,'review');
    stageMock = {...stageMock,questionIds:mockRows.map(row => row.qId)};
    phaseQuestions.push(...mockRows);
  }
  const requested = {mother:primary.length,acceptance:primary.length*2,homework:primary.length*2,review:reviewCount+(stageMock?MOCK_QUESTION_COUNT:0)};
  return {lessonId:`lesson-${lane.subjectKey}-${index+1}`,subjectKey:lane.subjectKey,subjectLabel:lane.label,
    sequence:index+1,lessonNumber:index+1,minutes:LESSON_MINUTES,date:'',nodeIds:topics.map(topic => topic.nodeId),topics,
    smallGroup:topics.length<(topicProfile?2:3),phaseQuestions,phaseBindings:phaseTotals(phaseQuestions,requested),
    ...(lane.chineseTrack ? {chineseTrack:{key:lane.chineseTrack.key,label:lane.chineseTrack.label},
      chineseFocus:[...new Set(group.map(({task})=>task.chineseFocus).filter(Boolean))]}:{}),
    ...(topicProfile?{prerequisites:prerequisite?[prerequisite]:[],foundationMinutes:prerequisite?.guidedMinutes||0}:{}),
    ...(stageMock?{stageMock}:{})};
}

function orderLessons(lanes) {
  const days = [];
  for (let index=0;index<Math.max(0,...lanes.map(lane => lane.length));index+=1) {
    for (const lane of lanes) if (lane[index]) days.push(lane[index]);
  }
  return days;
}

function makeDay(date,maxMinutes) {
  return {date,maxMinutes,minutes:0,usedMinutes:0,lessonIds:[],taskIds:[],practice:[],recitations:[],activities:[],
    ruminationMinutes:0,remediationMinutes:0,assessmentMinutes:0,phases:[],subjectMinutes:{}};
}

function appendPhase(day,phase,minutes) {
  day.minutes+=minutes;
  day.usedMinutes=day.minutes;
  if (phase.subjectKey) day.subjectMinutes[phase.subjectKey]=(day.subjectMinutes[phase.subjectKey]||0)+minutes;
  day.phases.push({...phase,minutes});
  if (phase.type==='remediation') {
    day.remediationMinutes+=minutes;
    day.ruminationMinutes=Math.min(15,day.remediationMinutes);
  }
  if (phase.type==='assessment'||phase.type==='stage_mock') day.assessmentMinutes+=minutes;
  if (phase.taskId && !day.taskIds.includes(phase.taskId)) day.taskIds.push(phase.taskId);
}

function addPractice(day,subjectKey,phase,questionIds) {
  if (day && questionIds?.length) day.practice.push({subjectKey,phase,questionIds:[...questionIds]});
}

function addActivity(day,task,phase) {
  if (!day) return;
  for (const item of (task.workItems || []).filter(item => item.phase===phase)) {
    day.activities.push({taskId:task.taskId,activityId:item.id,subjectKey:task.subjectKey,nodeId:task.nodeId,
      label:item.label,type:item.type,phase,itemIds:item.type==='recitation' ? task.recitationItemIds || [] : []});
  }
}

function taskSegments(task) {
  const phases = task.phases || [];
  const studyMinutes = Math.max(0,task.allocation.soloMinutes+task.allocation.closedBookMinutes);
  const reviewMinutes = Math.min(studyMinutes,phases[2]?.minutes||0);
  const assessmentMinutes = Math.min(Math.max(0,studyMinutes-reviewMinutes),phases[3]?.minutes||0);
  return {trainingMinutes:studyMinutes-reviewMinutes-assessmentMinutes,reviewMinutes,assessmentMinutes};
}

function recordChunks(agenda,write,start,minutes,phase) {
  const chunks = [];
  let remaining = minutes;
  for (let i=start;i<agenda.length&&remaining>0;i+=1) {
    const open = agenda[i].maxMinutes-agenda[i].usedMinutes;
    if (open<=0) continue;
    const spent = Math.min(open,remaining);
    appendPhase(write(i),phase,spent);
    chunks.push({i,date:agenda[i].date,minutes:spent});
    remaining-=spent;
  }
  return {chunks,last:chunks.at(-1)?.i??start,remaining};
}

function mergeTimeSlices(chunks) {
  const minutesByDay = new Map();
  for (const chunk of chunks) minutesByDay.set(chunk.date,(minutesByDay.get(chunk.date)||0)+chunk.minutes);
  return [...minutesByDay].sort(([a],[b]) => a.localeCompare(b)).map(([date,minutes]) => ({date,minutes}));
}

function draftDays(days) {
  const draft = days.slice();
  const copied = new Set();
  const write = index => {
    const day = draft[index];
    if (!day || copied.has(index)) return day;
    copied.add(index);
    return draft[index] = {...day,lessonIds:[...day.lessonIds],taskIds:[...day.taskIds],practice:[...day.practice],
      recitations:[...day.recitations],activities:[...day.activities],phases:[...day.phases],subjectMinutes:{...day.subjectMinutes}};
  };
  return {draft,write};
}

function fitTask(agenda,write,task,{lessonId,dayIndex,faceMinutes=0}) {
  const span = taskSegments(task);
  const info = {taskId:task.taskId,nodeId:task.nodeId,subjectKey:task.subjectKey};
  const training = recordChunks(agenda,write,dayIndex,span.trainingMinutes,{...info,type:'practice',label:'讲义自学与课后训练'});
  const earliestReview = Math.max(dayIndex,training.last)+1;
  const review = recordChunks(agenda,write,earliestReview,span.reviewMinutes,{...info,type:'remediation',label:'次日错题回炉与背诵'});
  const assessment = recordChunks(agenda,write,review.last,span.assessmentMinutes,{...info,type:'assessment',label:'闭卷核验与验收'});
  if (training.remaining || review.remaining || assessment.remaining) return null;
  const practiceDay = write(training.chunks[0]?.i??dayIndex);
  addActivity(practiceDay,task,'handout');
  addPractice(practiceDay,task.subjectKey,'homework',task.questionTotals?.homework.questionIds);
  const reviewIndex = review.chunks[0]?.i??earliestReview;
  const reviewDay = write(reviewIndex);
  if (reviewDay) {
    reviewDay.recitations.push({...info,itemIds:task.recitationItemIds || [],activityId:`${task.nodeId}:recitation`});
    addActivity(reviewDay,task,'review');
  }
  const due = write(assessment.chunks.at(-1)?.i??review.chunks.at(-1)?.i??training.last);
  addActivity(due,task,'verification');
  addPractice(due,task.subjectKey,'acceptance',task.questionTotals?.acceptance.questionIds);
  const segments = [
    ...training.chunks.map(({date,minutes}) => ({date,minutes,type:'practice'})),
    ...review.chunks.map(({date,minutes}) => ({date,minutes,type:'remediation'})),
    ...assessment.chunks.map(({date,minutes}) => ({date,minutes,type:'assessment'}))
  ];
  if (faceMinutes) segments.push({date:agenda[dayIndex].date,minutes:faceMinutes,type:'listening'});
  const timeSlices = mergeTimeSlices(segments);
  return {task:{...task,deliveryLessonId:lessonId,timeSlices,deliverySegments:segments,plannedDate:timeSlices.at(-1)?.date||''},reviewIndex};
}

function fitLesson(agenda,write,lesson,dayIndex,taskIndex,skipIds) {
  const classDay = write(dayIndex);
  const prep = (lesson.prerequisites || []).map(item => ({...item,independentMinutes:Math.max(0,item.minutes-item.guidedMinutes)}));
  const prepMinutes = sum(prep.map(item => item.independentMinutes));
  if (!classDay || (classDay.lessonIds.length+1)*LESSON_MINUTES > MAX_FACE_TO_FACE_MINUTES ||
      classDay.maxMinutes-classDay.usedMinutes<LESSON_MINUTES+prepMinutes) return null;
  for (const item of prep) {
    if (item.independentMinutes) appendPhase(classDay,{type:'foundation',label:'初中关联知识补充 · '+item.title,
      lessonId:lesson.lessonId,nodeId:item.nodeId,subjectKey:lesson.subjectKey},item.independentMinutes);
  }
  appendPhase(classDay,{type:'listening',label:'面授课',lessonId:lesson.lessonId,subjectKey:lesson.subjectKey},LESSON_MINUTES);
  classDay.lessonIds.push(lesson.lessonId);
  addPractice(classDay,lesson.subjectKey,'mother',lesson.phaseBindings?.mother.questionIds);
  const spots = lesson.topics || [];
  const primary = spots.filter(topic => !topic.revisit && !skipIds.has(topic.taskId) && taskIndex.has(topic.taskId)
    && !['gray','locked_gray','cancelled'].includes(taskIndex.get(topic.taskId).status));
  const faceShares = distribute(LESSON_MINUTES,spots.map(() => 1));
  const placements = new Map();
  let originalReviewIndex = null;
  for (const topic of primary) {
    const result = fitTask(agenda,write,taskIndex.get(topic.taskId),{dayIndex,lessonId:lesson.lessonId,faceMinutes:faceShares[spots.indexOf(topic)]});
    if (!result) return null;
    originalReviewIndex = originalReviewIndex===null ? result.reviewIndex : Math.min(originalReviewIndex,result.reviewIndex);
    placements.set(topic.taskId,result.task);
    if (!classDay.taskIds.includes(topic.taskId)) classDay.taskIds.push(topic.taskId);
  }
  const mockIds = new Set(lesson.stageMock?.questionIds || []);
  const reviewIndex = originalReviewIndex??Math.min(dayIndex+1,agenda.length-1);
  addPractice(write(reviewIndex),lesson.subjectKey,'review',(lesson.phaseBindings?.review.questionIds || []).filter(id => !mockIds.has(id)));
  let stageMockDate = '';
  if (lesson.stageMock) {
    const mockIndex = agenda.findIndex((day,index) => index>=reviewIndex && index>dayIndex
      && day.maxMinutes-day.usedMinutes>=lesson.stageMock.minutes);
    if (mockIndex<0) return null;
    const mockDay = write(mockIndex);
    appendPhase(mockDay,{type:'stage_mock',label:'第 '+lesson.stageMock.ordinal+' 次阶段模考',lessonId:lesson.lessonId,
      subjectKey:lesson.subjectKey},lesson.stageMock.minutes);
    addPractice(mockDay,lesson.subjectKey,'stage_mock',lesson.stageMock.questionIds);
    stageMockDate = mockDay.date;
  }
  return {placements,stageMockDate};
}

export function assembleDeliverySchedule({tasks=[],lessons=[],studyDates=[],dailyLimit=630,fixedBefore='',availableStudyDates,spread=false,dailyPasses=[]}={}) {
  const available = availableStudyDates || studyDates;
  let agenda = available.map(date => makeDay(date,dailyLimit));
  const indexByTask = new Map(tasks.map(task => [task.taskId,task]));
  const indexByNode = new Map(tasks.map(task => [task.nodeId,task]));
  const fixed = tasks.filter(task => task.completedAt || task.status==='done' || task.status==='reserved');
  const fixedIds = new Set(fixed.map(task => task.taskId));
  const placements = new Map(fixed.map(task => [task.taskId,task]));
  const dateIndex = new Map(available.map((date,index) => [date,index]));
  const activePasses = dailyPasses.filter(pass=>dateIndex.has(pass.date));
  for (const pass of activePasses) {
    const day = agenda[dateIndex.get(pass.date)];
    (day.dailyPasses ||= []).push(pass);
    appendPhase(day,{type:'chinese_daily',label:`语文 · ${pass.label}每日过关包`,subjectKey:pass.subjectKey},pass.minutes);
  }
  for (const task of fixed) {
    const persisted = task.deliverySegments?.length ? task.deliverySegments : task.timeSlices || [];
    for (const {date,minutes,type} of persisted) {
      const day = agenda[dateIndex.get(date)];
      if (!day || type==='listening') continue;
      appendPhase(day,{type:type||'retained',label:'已固定任务',taskId:task.taskId,nodeId:task.nodeId,subjectKey:task.subjectKey},minutes);
    }
  }
  const fixedLessons = [];
  const pendingLessons = [];
  for (const original of lessons) {
    const topics = (original.topics || []).map(topic => ({...topic,taskId:indexByNode.get(topic.nodeId)?.taskId || topic.taskId}));
    const lesson = {...original,topics};
    const isHeld = Boolean(lesson.date&&(lesson.status==='done'||lesson.status==='delivered'||lesson.completedAt
      || (fixedBefore&&lesson.date<fixedBefore)|| (topics.length&&topics.every(topic => fixedIds.has(topic.taskId)))));
    if (isHeld) fixedLessons.push(lesson);
    else pendingLessons.push(lesson);
  }
  const activeLessons = [];
  for (const lesson of fixedLessons) {
    activeLessons.push(lesson);
    const classIndex = dateIndex.get(lesson.date);
    if (classIndex!==undefined) {
      const classDay = agenda[classIndex];
      for (const item of lesson.prerequisites || []) {
        const independentMinutes = Math.max(0,item.minutes-item.guidedMinutes);
        if (independentMinutes) appendPhase(classDay,{type:'foundation',label:'初中关联知识补充 · '+item.title,
          lessonId:lesson.lessonId,nodeId:item.nodeId,subjectKey:lesson.subjectKey},independentMinutes);
      }
      appendPhase(classDay,{type:'listening',label:'已固定面授课',lessonId:lesson.lessonId,subjectKey:lesson.subjectKey},LESSON_MINUTES);
      classDay.lessonIds.push(lesson.lessonId);
    }
    const mockDay = agenda[dateIndex.get(lesson.stageMock?.date)];
    if (mockDay) {
      appendPhase(mockDay,{type:'stage_mock',label:'第 '+lesson.stageMock.ordinal+' 次阶段模考',lessonId:lesson.lessonId,
        subjectKey:lesson.subjectKey},lesson.stageMock.minutes);
      addPractice(mockDay,lesson.subjectKey,'stage_mock',lesson.stageMock.questionIds);
    }
    for (const topic of lesson.topics.filter(topic => !topic.revisit && !fixedIds.has(topic.taskId))) {
      const task = indexByTask.get(topic.taskId);
      if (!task || ['gray','locked_gray','cancelled'].includes(task.status)) continue;
      const {draft,write} = draftDays(agenda);
      const placement = fitTask(draft,write,task,{lessonId:lesson.lessonId,dayIndex:classIndex??0});
      if (!placement) continue;
      placements.set(topic.taskId,placement.task);
      agenda=draft;
    }
  }
  const urgent = lesson => Number(Boolean(lesson.catchup || lesson.topics.some(topic => indexByTask.get(topic.taskId)?.catchup)));
  let cursor = 0;
  for (const [number,lesson] of pendingLessons.sort((a,b) => urgent(b)-urgent(a)).entries()) {
    let place = null;
    const suggested = spread ? Math.floor(number*Math.max(0,agenda.length-3)*.94/Math.max(1,pendingLessons.length-1)) : 0;
    for (let dayIndex=Math.max(cursor,suggested);dayIndex<agenda.length;dayIndex+=1) {
      if (agenda[dayIndex].maxMinutes-agenda[dayIndex].usedMinutes<LESSON_MINUTES) continue;
      const {draft,write} = draftDays(agenda);
      const found = fitLesson(draft,write,lesson,dayIndex,indexByTask,fixedIds);
      if (!found) continue;
      place={dayIndex,found};
      agenda=draft;
      break;
    }
    if (!place) {
      activeLessons.push({...lesson,date:''});
      continue;
    }
    cursor=place.dayIndex;
    activeLessons.push({...lesson,date:agenda[cursor].date,
      ...(lesson.stageMock ? {stageMock:{...lesson.stageMock,date:place.found.stageMockDate}}:{})});
    for (const [id,task] of place.found.placements) placements.set(id,task);
  }
  const unmatched = tasks.filter(task => !placements.has(task.taskId) && !['gray','locked_gray','cancelled'].includes(task.status));
  const unplacedTaskIds = unmatched.map(task => task.taskId);
  const unplacedLessonIds = activeLessons.filter(lesson => !lesson.date).map(lesson => lesson.lessonId);
  const overbookedDates = agenda.filter(day => day.usedMinutes>day.maxMinutes).map(day => day.date);
  return {
    tasks:tasks.map(task => placements.get(task.taskId) || (['gray','locked_gray','cancelled'].includes(task.status)
      ? task : {...task,timeSlices:[],plannedDate:''})),
    lessons:activeLessons,dailySchedule:agenda,
    schedule:agenda.map(day => ({date:day.date,maxMinutes:day.maxMinutes,usedMinutes:day.usedMinutes,taskIds:day.taskIds})),
    physicalRequiredMinutes:sum(tasks.map(task => task.allocation.soloMinutes+task.allocation.closedBookMinutes))+sum(lessons.map(lesson =>
      LESSON_MINUTES+(lesson.stageMock?.minutes||0)+sum((lesson.prerequisites||[]).map(item => Math.max(0,item.minutes-item.guidedMinutes)))))
      +sum(activePasses.map(pass=>pass.minutes)),
    unplacedTaskIds,unplacedLessonIds,overbookedDates,
    feasible:!unplacedTaskIds.length&&!unplacedLessonIds.length&&!overbookedDates.length
  };
}

function workloadWarning(dailyLimit,requiredDailyMinutes,effectiveDays,lessonCount,studyMode) {
  const warnings = [];
  if (!effectiveDays) warnings.push({code:'no_study_days',message:'考试日前没有有效学习日，请调整考试日期。'});
  else if (requiredDailyMinutes>dailyLimit) warnings.push({code:'daily_overload',
    message:`按当前目标测算，每日最低需要 ${requiredDailyMinutes} 分钟，超过 ${dailyLimit} 分钟上限。建议增加有效学习日或调整目标分。`});
  if (studyMode==='full_time'&&lessonCount>MAX_LESSONS) warnings.push({code:'lesson_overload',
    message:`按当前目标需要 ${lessonCount} 节面授课，超过 200 节上限。建议延长学习时间或调整目标分。`});
  return warnings;
}

function workCounts(tasks,netQuestions) {
  const questionTasks = tasks.filter(task => task.questionIds.length).length;
  const masteryWorkItems = sum(tasks.map(task => task.workItems.length));
  return {questionTasks,masteryTasks:tasks.length-questionTasks,masteryWorkItems,totalWorkItems:netQuestions+masteryWorkItems};
}

export function buildScoreDelivery({goal,selected,subjectPlans,calendar,studyMode,options={}}) {
  const effectiveDays = calendar.studyDates.length;
  const minimumEstimate = options.minimumEstimate && !selected.length;
  const dailyEstimate = minutes => (effectiveDays || options.artIntensiveSingle) ? Math.ceil(minutes/Math.max(1,effectiveDays)) : null;
  const dailyLimit = goal.subject==='all' ? 630 : 240;
  const usedQuestions = new Set();
  const bankByNode = new Map(selected.map(unit => [unit.nodeId,questionRows(unit)]));
  const learningAbility = normalizeLearningAbility(options.learningAbility);
  const clustered = Boolean(options.topicProfiles);
  const mothers = new Map();
  if (clustered) for (const unit of selected) {
    const mother = bankByNode.get(unit.nodeId).find(question => question.isVariant===false&&!usedQuestions.has(question.qId));
    if (!mother) continue;
    mothers.set(unit.nodeId,mother);
    usedQuestions.add(mother.qId);
  }
  const taskOptions = {...options,mothers};
  const tasks = [];
  const groupedLessons = [];
  const subjectSummaries = [];
  const lanes = subjectPlans.map(subject => {
    const units = selected.filter(unit => unit.subjectKey===subject.subjectKey)
      .sort((a,b) => (a.topicClusterOrder||0)-(b.topicClusterOrder||0) || a.order-b.order || a.nodeId.localeCompare(b.nodeId));
    const topicProfile = options.topicProfiles?.[subject.subjectKey];
    const profile = topicProfile ? clusterWorkProfile(subject,topicProfile,learningAbility,units.length) : workProfile(subject);
    const faceToFaceWeight = FACE_TO_FACE_WEIGHTS[subject.subjectKey] ?? 1;
    const foundationCoefficient = subject.subjectKey==='math' && subject.startScore<55 ? MATH_FOUNDATION_COEFFICIENT : 1;
    const maxTopics = topicProfile && !['cn','en'].includes(subject.subjectKey) ? 3 : 4;
    const density = {faceToFaceWeight,foundationCoefficient,maxTopics};
    if (topicProfile?.chineseTrack) {
      const lessonCount = Math.max(Math.ceil(topicProfile.chineseTrack.lessonCount*faceToFaceWeight),Math.ceil(units.length/maxTopics));
      const chineseTrack = {...topicProfile.chineseTrack,lessonCount};
      return {...subject,...profile,...density,baseMinutes:lessonCount*LESSON_MINUTES,
        mockCount:0,mockDuration:0,chineseTrack,units};
    }
    const baseMinutes = (minimumEstimate ? 1 : units.length)*profile.baseTopicMinutes;
    return {...subject,...profile,...density,baseMinutes,units};
  });
  const dailyPasses = lanes.flatMap(lane=>lane.chineseTrack
    ? chineseDailyPasses(lane.chineseTrack,calendar.studyDates,options.recitationBySubject?.cn,options.chineseQuestionBank) : []);
  const weighted = lanes.map(lane => lane.chineseTrack ? 0 : lane.baseMinutes*lane.friction);
  const frictionMinutes = Math.ceil(sum(weighted)-1e-9);
  const weightedMinutes = distribute(frictionMinutes,weighted);
  const reserveMinutes = clustered ? lanes.map(lane => lane.mockCount*lane.mockDuration)
    : distribute(Math.ceil(sum(weighted)*(1+MOCK_RESERVE)-1e-9)-frictionMinutes,weighted);
  const regularLaneMinutes = weightedMinutes.map((minutes,index) =>
    Math.max(minimumEstimate ? LESSON_MINUTES : 0,minutes+reserveMinutes[index]+(lanes[index].prerequisiteMinutes||0)));
  const regularRequired = sum(regularLaneMinutes);
  const regularAllocation = splitTime(regularRequired);
  const faceMinutes = distribute(regularAllocation.faceToFaceMinutes,regularLaneMinutes);
  const soloMinutes = distribute(regularAllocation.soloMinutes,regularLaneMinutes.map((minutes,index) => minutes-faceMinutes[index]));
  const chineseAllocation = {faceToFaceMinutes:sum(lanes.filter(lane=>lane.chineseTrack).map(lane=>lane.baseMinutes)),
    soloMinutes:sum(dailyPasses.flatMap(pass=>pass.sections.filter(section=>section.questionIds).map(section=>section.minutes))),
    closedBookMinutes:sum(dailyPasses.flatMap(pass=>pass.sections.filter(section=>section.itemIds).map(section=>section.minutes)))};
  for (const [index,source] of lanes.entries()) {
    const {units,maxTopics,...subject} = source;
    const required = subject.chineseTrack ? sum(Object.values(chineseAllocation)) : regularLaneMinutes[index];
    const topicProfile = options.topicProfiles?.[subject.subjectKey];
    const separateMinutes = topicProfile ? reserveMinutes[index]+subject.autonomousFoundationMinutes : 0;
    const topicMinutes = distribute(subject.chineseTrack ? chineseAllocation.faceToFaceMinutes : required-separateMinutes,units.map(() => 1));
    const lane = {...subject,frictionMinutes:weightedMinutes[index],mockMinutes:reserveMinutes[index],requiredMinutes:required,topicMinutes,
      allocation:subject.chineseTrack ? chineseAllocation
        : {faceToFaceMinutes:faceMinutes[index],soloMinutes:soloMinutes[index],closedBookMinutes:required-faceMinutes[index]-soloMinutes[index]}};
    // The existing task split budgets independent study. Weight only the scheduled face-to-face blocks.
    const laneTasks = makeTasks(lane,units,taskOptions,usedQuestions);
    const timeLessonCount = subject.chineseTrack?.lessonCount ??
      estimateFaceToFaceLessons(required,subject.faceToFaceWeight,subject.foundationCoefficient);
    const lessonCount = Math.max(timeLessonCount,Math.ceil(units.length/maxTopics));
    const laneAllocation = minimumEstimate ? lane.allocation
      : {...lane.allocation,faceToFaceMinutes:lessonCount*LESSON_MINUTES};
    const laneRequiredMinutes = sum(Object.values(laneAllocation));
    const laneGroups = minimumEstimate ? [] : lessonGroups(laneTasks,lessonCount,Boolean(topicProfile),maxTopics);
    groupedLessons.push({lane,groups:laneGroups,topicProfile});
    tasks.push(...laneTasks);
    subjectSummaries.push({...subject,...workCounts(laneTasks,0),baseMinutes:lane.baseMinutes,frictionMinutes:lane.frictionMinutes,mockMinutes:lane.mockMinutes,
      requiredMinutes:laneRequiredMinutes,requiredDailyMinutes:dailyEstimate(laneRequiredMinutes),
      dailyLimit,allocation:laneAllocation,lessonCount,timeLessonCount,coverageAdjustment:lessonCount-timeLessonCount,
      netNodes:minimumEstimate ? 1 : units.length,requiredNodeIds:units.map(unit => unit.nodeId)});
  }
  const lessonOrders = groupedLessons.map(({lane,groups,topicProfile}) => {
    const checkpointIndex = new Map(Array.from({length:Math.min(groups.length,lane.mockCount||0)},(_,i) =>
      [Math.max(0,Math.floor((i+1)*groups.length/lane.mockCount)-1),i+1]));
    return groups.map((group,index) => {
      const ordinal = checkpointIndex.get(index);
      const stageMock = ordinal ? {ordinal,minutes:lane.mockDuration,date:''} : null;
      return lessonFromGroup(lane,group,index,bankByNode,usedQuestions,topicProfile,stageMock,lane.prerequisites?.[index]);
    });
  });
  const lessons = orderLessons(lessonOrders);
  const allocation = Object.fromEntries(Object.keys(regularAllocation).map(key =>
    [key,sum(subjectSummaries.map(lane => lane.allocation[key]))]));
  const requiredMinutes = sum(Object.values(allocation));
  const requiredDailyMinutes = dailyEstimate(requiredMinutes);
  const timeLessonCount = sum(subjectSummaries.map(lane => lane.timeLessonCount));
  const lessonCount = minimumEstimate ? timeLessonCount : lessons.length;
  const questionTotals = phaseTotals(lessons.flatMap(lesson => lesson.phaseQuestions),{
    mother:tasks.length,homework:tasks.length*2,acceptance:tasks.length*2,review:sum(lessons.map(lesson => lesson.phaseBindings.review.requested))
  });
  const workloadWarnings = workloadWarning(dailyLimit,requiredDailyMinutes,effectiveDays,lessonCount,studyMode);
  if (minimumEstimate) workloadWarnings.unshift({code:'no_eligible_topics',
    message:'当前难度范围内暂无可排课的考点。以下为最低测算值，请复核基础考点后重新测算。'});
  else if (options.minimumEstimate) workloadWarnings.unshift({code:'insufficient_eligible_topics',
    message:'当前难度范围内可用考点不足。以下为最低测算值，请复核基础考点后重新测算。'});
  const scheduleInput = {tasks,lessons,studyDates:calendar.studyDates,dailyLimit,dailyPasses};
  const evenlySpaced = assembleDeliverySchedule({...scheduleInput,spread:true});
  const scheduled = evenlySpaced.feasible ? evenlySpaced : assembleDeliverySchedule(scheduleInput);
  if (!scheduled.feasible&&!workloadWarnings.length) workloadWarnings.push({code:'delivery_calendar',
    message:'当前日程无法同时容纳完整的两小时面授、课后训练和次日复盘。请增加有效学习日或调整目标分。'});
  const feasible = !workloadWarnings.length;
  const delivery = {version:clustered?2:1,effectiveDays,requiredMinutes,requiredDailyMinutes,availableMinutes:effectiveDays*dailyLimit,
    availableDailyMinutes:dailyLimit,dailyLimit,workloadWarnings,allocation,timeLessonCount,lessonCount,
    coverageAdjustment:lessonCount-timeLessonCount,lessons:scheduled.lessons,dailySchedule:scheduled.dailySchedule,
    ...(clustered ? {learningAbility,learningAbilityCoefficient:ABILITY_COEFFICIENTS[learningAbility],
      prerequisiteMinutes:sum(lanes.map(lane => lane.prerequisiteMinutes)),prerequisites:lanes.flatMap(lane => lane.prerequisites),
      mockCount:lessons.filter(lesson => lesson.stageMock).length}:{}),
    mockMinutes:sum(subjectSummaries.map(lane => lane.mockMinutes)),baseMinutes:sum(subjectSummaries.map(lane => lane.baseMinutes)),
    questionTotals,subjectSummaries:subjectSummaries.map(lane => {
      const local = lessons.filter(lesson => lesson.subjectKey===lane.subjectKey);
      const localTotals = phaseTotals(local.flatMap(lesson => lesson.phaseQuestions),{
        mother:lane.requiredNodeIds.length,homework:lane.requiredNodeIds.length*2,acceptance:lane.requiredNodeIds.length*2,
        review:sum(local.map(lesson => lesson.phaseBindings.review.requested))});
      return {...lane,questionTotals:localTotals,totalWorkItems:lane.masteryWorkItems+localTotals.total.bound,estimatedMinutes:lane.requiredMinutes,
        plannedMinutes:lane.requiredMinutes,netQuestions:localTotals.total.bound,targetQuestionCount:localTotals.total.bound};
    }),
    physicalRequiredMinutes:scheduled.physicalRequiredMinutes,
    physicalRequiredDailyMinutes:effectiveDays ? Math.ceil(scheduled.physicalRequiredMinutes/effectiveDays) : null};
  return {delivery,subjectPlans:delivery.subjectSummaries,tasks:scheduled.tasks,schedule:scheduled.schedule,
    unplacedTaskIds:scheduled.unplacedTaskIds,feasible,requiredMinutes,estimatedMinutes:requiredMinutes,
    availableMinutes:delivery.availableMinutes,dailyMinutes:dailyLimit,netNodes:minimumEstimate ? 1 : tasks.length,netQuestions:questionTotals.total.bound,
    targetQuestionCount:questionTotals.total.bound,...workCounts(tasks,questionTotals.total.bound),
    feasibility:{feasible,targetFeasible:feasible,reason:feasible?'covered':workloadWarnings[0]?.code,
      message:workloadWarnings[0]?.message||'已按目标安排教学、训练与验收日程。',requiredMinutes,
      availableMinutes:delivery.availableMinutes}};
}

import {requireCompletion,usageStatement,validBookingSql} from './src/lesson-fulfilment.mjs';
import { addDaysIso } from './art-sprint-engine.mjs';
import { FULL_MANUAL_CATALOG } from './manual-catalog.mjs';
import { buildDynamicPlan, deriveSubjectGoals, nextDynamicExamDate, workingDays, reflowDynamicPlan } from './dynamic-plan-engine.mjs';
import { isDeliveryDay, materializeDelivery, partitionDelivery, lessonWriteStatements, readScoreDelivery,
  deliveryForReader, deliveryChunks, deliveryTimeLessonCount, hasFaceToFaceWeight } from './score-delivery-store.mjs';
import { assembleDeliverySchedule, estimateFaceToFaceLessons } from './score-delivery-engine.mjs';
import { CHINESE_BANK_SERIES, CHINESE_PASS_COMPLETION, chinesePassHasMaterials } from './chinese-score-track.mjs';
import { normalizeMembershipSubject } from './src/membership-api.mjs';

const green = 'green';
const gray = 'gray';
const DAY_MS = 86400000;
const LOCAL_OFFSET_MS = 8 * 3600000;
const MAX_PLAN_DAYS = 3660;
const MAX_SAMPLE_IDS_PER_NODE = 12;
const scorePrecision = value => Math.round(Number(value || 0));

function fail(status, code, message, details = undefined) {
  throw Object.assign(new Error(message), { status, code, details });
}

function dateAt(now = Date.now()) {
  return new Date(new Date(now).getTime() + LOCAL_OFFSET_MS).toISOString().slice(0, 10);
}

function dateKey(value) {
  const source = String(value || '').replace(/^(\d{4})\/(\d\d)\/(\d\d)$/, '$1-$2-$3');
  if (!/^\d{4}-\d\d-\d\d$/.test(source)) return '';
  const parsed = Date.parse(source + 'T00:00:00Z');
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0,10) === source ? source : '';
}

function stageFor(value) {
  return value === 'art_culture' || value === 'art' ? 'senior' : (value === 'junior' || value === 'senior' ? value : '');
}

function normalizeSubject(value) {
  return !value || ['all', 'combined', 'total'].includes(value) ? 'total' : normalizeMembershipSubject(value) || String(value);
}

function list(raw) {
  try {
    const data = JSON.parse(raw || '[]');
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
}

function record(raw) {
  try {
    const data = JSON.parse(raw || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch (_) {
    return {};
  }
}

function inputNumber(value) {
  return typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
}

export function dynamicPlanSubject(body) {
  if (body.scope !== 'single_subject') {
    const subject = body.subject || body.subjectKey;
    return subject ? normalizeSubject(subject) : undefined;
  }
  const subject = typeof body.target_subject === 'string' ? body.target_subject.trim() : '';
  if (!subject || ['all', 'total', 'combined'].includes(subject)) {
    fail(400, 'invalid_subject', '请选择有效的学科。');
  }
  return normalizeSubject(subject);
}

function cleanInput(body, { studyMode, allowedSubjects, enrolledSubjectScope = false, now, scoresOnly = false }) {
  const stage = stageFor(body.stage);
  if (!stage) fail(400, 'invalid_stage', '请选择有效的初中或高中学段。');
  const catalog = FULL_MANUAL_CATALOG[stage];
  const subject = normalizeSubject(dynamicPlanSubject(body));
  const single = body.scope === 'single_subject';
  if (subject !== 'total' && !Object.hasOwn(catalog, subject)) fail(400, 'invalid_subject', '请选择有效的学科。');
  const scoped = Array.isArray(allowedSubjects) ? allowedSubjects : null;
  if (scoped && !scoped.length) fail(403, 'subject_not_bound', '请先绑定至少一个学科。');
  if (subject !== 'total' && scoped && !scoped.includes(subject)) {
    fail(403, 'subject_not_bound', '请在已绑定的学科内生成计划。');
  }
  const today = dateAt(now);
  const startDate = dateKey((!scoresOnly && body.startDate) || today);
  const defaultExamDate = startDate ? nextDynamicExamDate(startDate) : '';
  const examDate = dateKey(scoresOnly ? defaultExamDate : single ? body.exam_date : body.examDate || body.deadline || defaultExamDate);
  if (!startDate || startDate < today || !examDate || examDate < startDate || (single && !scoresOnly && examDate === startDate)
      || Date.parse(examDate) - Date.parse(startDate) > MAX_PLAN_DAYS * DAY_MS) {
    fail(400, 'invalid_exam_date', single ? '请选择有效的考试截止日。' : '请选择有效的计划开始日期与考试日期。');
  }
  const defaultMinutes = studyMode === 'full_time' ? 630 : 120;
  const delivery = single || body.delivery === true;
  const learningAbility = (single ? body.ability_level : body.learningAbility) ?? 'regular';
  if (!['fast','regular','intensive'].includes(learningAbility)) {
    fail(400, 'invalid_learning_ability', '请选择有效的学员接受能力档位。');
  }
  const juniorMathMax = stage === 'junior' && subject === 'math' ? Number(body.juniorMathMax ?? 120) : undefined;
  if (juniorMathMax !== undefined && ![120,150].includes(juniorMathMax)) {
    fail(400, 'invalid_junior_math_max', '初中数学卷面满分请选择 120 分或 150 分。');
  }
  const minutesRaw = body.dailyMinutes ?? (body.dailyHours ? Number(body.dailyHours) * 60 : defaultMinutes);
  const dailyMinutes = scoresOnly || delivery ? defaultMinutes : Math.round(Number(minutesRaw));
  if (!Number.isFinite(dailyMinutes) || dailyMinutes < 1 || dailyMinutes > 1440) {
    fail(400, 'invalid_daily_minutes', '请填写有效的每日净学习时间。');
  }
  const inputSubjects = !single && Array.isArray(body.subjects) ? body.subjects.map(item => {
    const key = typeof item === 'string' ? item : item?.subjectKey || item?.subject || item?.key;
    const start = item?.startScore ?? item?.currentScore ?? item?.baselineScore;
    return { subjectKey: key ? normalizeSubject(key) : '',
      startScore: start === '' || start === null ? undefined : start,
      targetScore: item?.targetScore === '' || item?.targetScore === null ? undefined : item?.targetScore };
  }).filter(item => (subject === 'total' || item.subjectKey === subject) &&
    (!scoped || scoped.includes(item.subjectKey) || item.startScore != null || item.targetScore != null)) : [];
  if (inputSubjects.length > Object.keys(catalog).length || new Set(inputSubjects.map(item => item.subjectKey)).size !== inputSubjects.length
      || inputSubjects.some(item => !Object.hasOwn(catalog, item.subjectKey))) {
    fail(400, 'invalid_subjects', '分科目标包含重复或不支持的学科。');
  }
  if (scoped && inputSubjects.some(item => !scoped.includes(item.subjectKey))) {
    fail(403, 'subject_not_bound', '请在已绑定的学科内生成计划。');
  }
  const subjects = inputSubjects;
  if (subject === 'total' && scoped && !subjects.length) {
    for (const subjectKey of scoped) if (Object.hasOwn(catalog, subjectKey)) subjects.push({ subjectKey });
    if (!subjects.length) fail(403, 'subject_not_bound', '请先绑定至少一个学科。');
  }
  const selectedSubtotal = enrolledSubjectScope && subject === 'total';
  if (selectedSubtotal) for (const lane of subjects) {
    const start = inputNumber(lane.startScore);
    const target = inputNumber(lane.targetScore);
    if (Number.isFinite(start) && Number.isFinite(target) && target < start) {
      fail(400, 'invalid_subject_score', '各报名学科的目标分不得低于该科起步分。');
    }
  }
  const suppliedStart = single ? body.current_score : body.startScore ?? body.baselineTotal ?? body.baselineScore;
  const starts = (subject === 'total' ? subjects : subjects.filter(lane => lane.subjectKey === subject)).map(lane => inputNumber(lane.startScore));
  const inferredStart = starts.length && starts.every(Number.isFinite) ? starts.reduce((sum, score) => sum + scorePrecision(score), 0) : NaN;
  const startScore = suppliedStart == null || (selectedSubtotal && Number.isFinite(inferredStart)) ? inferredStart : inputNumber(suppliedStart);
  const targets = selectedSubtotal ? subjects.map(lane => inputNumber(lane.targetScore)) : [];
  const targetScore = targets.length && targets.every(Number.isFinite) ? targets.reduce((sum, score) => sum + scorePrecision(score), 0)
    : inputNumber(single ? body.target_score : body.targetScore ?? body.targetTotal);
  if (!Number.isFinite(startScore) || !Number.isFinite(targetScore) || startScore < 0 || targetScore <= startScore) {
    fail(400, 'invalid_score', single ? '目标分需高于当前起步分。' : '目标分须高于当前摸底分。');
  }
  return {
    stage, subject, startScore, targetScore, maxScore: body.maxScore === undefined ? undefined : Number(body.maxScore),
    startDate, examDate, dailyMinutes, studyMode: studyMode === 'full_time' ? 'full_time' : 'part_time',
    subjects, delivery, learningAbility, juniorMathMax, enrolledSubjectScope,
    profileId: String(body.profileId || '').trim().slice(0, 96),
    ...((body.stage === 'art_culture' || body.stage === 'art') && subject !== 'total' ? { artSingle: true } : {})
  };
}

async function ownerProfile(db, userId, profileId) {
  if (!profileId) return;
  const owner = await db.prepare(`SELECT profile_id FROM art_student_profiles
    WHERE profile_id=? AND student_id=? AND is_demo=0 AND substr(profile_id,1,6)<>'recit_'`).bind(profileId,userId).first();
  if (!owner) fail(404, 'profile_not_found', '未找到当前账号所属的学习档案。');
}

async function currentRows(db, userId, { stage, subject, subjectKeys } = {}) {
  const where = ['user_id=?'];
  const bindings = [userId];
  if (stage) {
    where.push('stage=?');
    bindings.push(stage);
  }
  if (subject && subject !== 'total') {
    where.push('subject=?');
    bindings.push(subject);
  }
  if (Array.isArray(subjectKeys)) {
    where.push('subject IN (SELECT value FROM json_each(?))');
    bindings.push(JSON.stringify(subjectKeys));
  }
  const result = await db.prepare(`SELECT * FROM user_subject_plans WHERE ${where.join(' AND ')} ORDER BY subject`)
    .bind(...bindings).all();
  return result.results || [];
}

export async function readLockedTargetScore(db, studentId) {
  const row = await db.prepare(`SELECT CAST(json_extract(CASE WHEN json_valid(workspace_state_json)
    THEN workspace_state_json ELSE '{}' END,'$.v2State.goalPlanning.targetScore') AS REAL) AS target
    FROM student_profiles WHERE student_id=?`).bind(studentId).first();
  return Number.isFinite(row?.target) && row.target > 0 ? Math.round(row.target) : null;
}

async function planEvidence(db, userId, stage, subjectKeys, profileId, delivery = false) {
  const subjects = JSON.stringify(subjectKeys);
  const juniorFoundation = delivery && stage === 'senior' && subjectKeys.includes('math');
  const recitations = delivery ? db.prepare(`SELECT item_id,subject_key,manual_node_id,title,category,source_type FROM art_recitation_bank
    WHERE subject_key IN (SELECT value FROM json_each(?))
      AND CASE WHEN ?='junior' THEN COALESCE(manual_node_id,'') LIKE 'junior_%' ELSE COALESCE(manual_node_id,'') NOT LIKE 'junior_%' END
    ORDER BY priority_weight DESC,item_id`).bind(subjects,stage).all() : { results:[] };
  const [questions, qbank, manual, arts, recitationRows] = await Promise.all([
    db.prepare(`WITH bank AS (
        SELECT manual_node_id,subject_key,q_id,is_variant,variant_of_id,
          ROW_NUMBER() OVER (PARTITION BY manual_node_id,subject_key ORDER BY COALESCE(is_variant,0),
            CASE WHEN subject_key='cn' AND q_id GLOB '${CHINESE_BANK_SERIES}_*' THEN 0 ELSE 1 END,q_id) rank_id
        FROM question_bank
        WHERE stage=? AND subject_key IN (SELECT value FROM json_each(?))
          AND COALESCE(manual_node_id,'') <> ''
          AND review_status IN ('approved','verified')
          AND length(trim(COALESCE(stem_text,'')))>0 AND length(trim(COALESCE(answer_text,'')))>0
      ) SELECT manual_node_id,subject_key,COUNT(*) count,
         json_group_array(json_object('qId',q_id,'isVariant',COALESCE(is_variant,0),'variantOfId',COALESCE(variant_of_id,'')))
           FILTER (WHERE rank_id<=?) questions_json
      FROM bank GROUP BY manual_node_id,subject_key`).bind(stage,subjects,delivery ? 64 : MAX_SAMPLE_IDS_PER_NODE).all(),
    db.prepare(`SELECT node_id,light,mastery_accuracy FROM user_qbank_node_progress
       WHERE user_id=? AND ((stage=? AND subject IN (SELECT value FROM json_each(?)))
         OR (?=1 AND stage='junior' AND subject='math'))`).bind(userId,stage,subjects,Number(juniorFoundation)).all(),
    db.prepare(`SELECT node_id FROM student_manual_progress WHERE student_id=? AND light_status='green'`).bind(userId).all(),
    db.prepare(`SELECT light.node_id FROM art_node_light_table light JOIN art_student_profiles profile ON light.profile_id=profile.profile_id
       WHERE profile.student_id=? AND profile.is_demo=0 AND substr(profile.profile_id,1,6)<>'recit_'
         AND (?='' OR profile.profile_id=?) AND light.current_light='green'
         AND light.subject_key IN (SELECT value FROM json_each(?))`).bind(userId,profileId || '',profileId || '',subjects).all().catch(error => {
      if (String(error.message).includes('no such table: art_node_light_table')) return { results: [] };
      throw error;
    }), recitations
  ]);
  const previous = new Map((qbank.results || []).map(item => [item.node_id,item]));
  const existingGreens = new Set([
    ...(manual.results || []).map(item => item.node_id),
    ...(arts.results || []).map(item => item.node_id)
  ]);
  for (const [nodeId,item] of previous) {
    if (item.light === green) existingGreens.add(nodeId);
    else existingGreens.delete(nodeId);
  }
  const byNode = new Map((questions.results || []).map(row => [row.manual_node_id,row]));
  const coverageBySubject = {};
  const allNodeIds = new Set();
  for (const subject of subjectKeys) {
    const catalog = FULL_MANUAL_CATALOG[stage][subject];
    coverageBySubject[subject] = (catalog?.flatNodes || []).flatMap(node => {
      allNodeIds.add(node.nodeId);
      const questionRows = byNode.get(node.nodeId);
      if (!questionRows) return [];
      const status = previous.get(node.nodeId);
      const questions = list(questionRows.questions_json);
      return [{
        nodeId: node.nodeId, chapterId: node.chapterId, title: node.title, nodeTitle: node.title,
        sortOrder: node.sortOrder, difficultyLevel: node.difficultyLevel || node.difficultyTag,
        difficultyTag: node.difficultyTag, questionCount: Number(questionRows.count),
        questions, questionIds:questions.map(question => question.qId),
        light: status?.light || (existingGreens.has(node.nodeId) ? green : gray),
        masteryAccuracy: Number(status?.mastery_accuracy || 0)
      }];
    });
  }
  return {
    coverageBySubject,
    recitationBySubject:Object.fromEntries(subjectKeys.map(subject => [subject,(recitationRows.results || [])
      .filter(item => item.subject_key === subject)
      .map(item => ({itemId:item.item_id,nodeId:item.manual_node_id,title:item.title,category:item.category,sourceType:item.source_type}))])),
    greenNodeIds: [...existingGreens].filter(nodeId => allNodeIds.has(nodeId)).sort(),
    prerequisiteGreenNodeIds: juniorFoundation ? [...existingGreens].filter(nodeId => nodeId.startsWith('junior_math_pep_')).sort() : []
  };
}

async function fingerprint(userId, inputs, plan, revisions) {
  const tokenData = {
    userId, inputs, revisions, feasible: plan.feasible,
    tasks: (plan.tasks || []).map(task => [task.nodeId,task.requiredCorrect,task.plannedDate,task.questionIds,task.workItems,task.timeSlices]),
    subjectPlans: (plan.subjectPlans || []).map(item => [item.subjectKey,item.targetScore,item.plannedMinutes,item.requiredGain]),
    delivery: plan.delivery ? [plan.delivery.lessons,plan.delivery.dailySchedule] : undefined,
    ...((plan.delivery?.subjectSummaries || []).some(hasFaceToFaceWeight) ? {
      lessonEstimates: plan.delivery.subjectSummaries.map(course => [
        course.subjectKey,course.faceToFaceWeight,course.foundationCoefficient,course.timeLessonCount
      ])
    } : {}),
    upper: plan.scoreUpperBound
  };
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(tokenData)));
  return [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2,'0')).join('');
}

function countRequired(task) {
  return Math.max(0, Number(task.requiredCorrect || 0));
}

function countEarned(task) {
  return Math.min(countRequired(task),Math.max(0,Number(task.completedCorrect || 0)));
}

function activityItems(task) {
  return Array.isArray(task.workItems) ? task.workItems : [];
}

function countWorkNeeded(task) {
  return countRequired(task) + activityItems(task).length;
}

function countWorkEarned(task) {
  return countEarned(task) + (task.completedActivityIds?.length || 0);
}

function taskForReader({ evidence, activityEvidence, stage, startedAt, scoreGain, ...task }) {
  return { ...task, scoreGain:scorePrecision(scoreGain) };
}

function groupDays(tasks, today, deliveryDays = []) {
  const grouped = new Map();
  for (const day of deliveryDays) grouped.set(day.date,[day]);
  for (const task of tasks) {
    if (!dateKey(task.plannedDate)) continue;
    if (!grouped.has(task.plannedDate)) grouped.set(task.plannedDate, []);
    const { completedCorrect, correctQuestionIds, completedActivityIds, completedAt, overdue, evidence, activityEvidence, ...schedule } = task;
    const active = schedule.status !== gray;
    grouped.get(task.plannedDate).push({ ...schedule, status: active ? 'pending' : gray,
      completedCorrect: countEarned(task), completedActivityIds: completedActivityIds || [] });
  }
  return [...grouped.entries()].map(([planDate, units]) => {
    const active = units.filter(task => task.status !== gray && !isDeliveryDay(task));
    const delivery = units.find(isDeliveryDay);
    const practice = new Set(delivery?.practice?.flatMap(item => item.questionIds || []) || []);
    const completedIds = new Set(delivery?.practice?.flatMap(item => item.completedQuestionIds || []) || []);
    const plannedQuestions = delivery ? practice.size : active.reduce((s,t) => s + countRequired(t),0);
    const completedQuestions = delivery ? completedIds.size : active.reduce((s,t) => s + countEarned(t),0);
    const declared = [...(delivery?.recitations || []),...(delivery?.activities || []),...(delivery?.dailyPasses || []).filter(chinesePassHasMaterials)];
    const plannedWorkItems = delivery ? plannedQuestions + (delivery.lessonIds?.length || 0) + declared.length
      : active.reduce((sum,task) => sum + countWorkNeeded(task),0);
    const completedWorkItems = delivery ? completedQuestions + (delivery.completedLessonIds?.length || 0) + declared.filter(item => item.done).length
      : active.reduce((sum,task) => sum + countWorkEarned(task),0);
    const status = completedWorkItems >= plannedWorkItems ? 'done' : planDate < today ? 'overdue' : 'pending';
    return { planDate, units, plannedQuestions, completedQuestions, plannedWorkItems, completedWorkItems, status,
      nodeIds: active.map(task => task.nodeId) };
  }).sort((a,b) => a.planDate.localeCompare(b.planDate));
}

function cleanMeta(model, inputs, subjectPlan, groupId, delivery) {
  return {
    startDate: inputs.startDate, studyMode: inputs.studyMode, dailyMinutes: model.dailyMinutes,
    profileId: inputs.profileId || '', maxScore: subjectPlan.maxScore, subjectPlan,
    planScope: inputs.subject, groupId, scoreUpperBound: subjectPlan.scoreUpperBound ?? null,
    groupScoreUpperBound: model.scoreUpperBound, groupMaxFeasibleTargetScore: model.maxFeasibleTargetScore,
    estimatedMinutes: subjectPlan.plannedMinutes ?? null, availableMinutes: model.availableMinutes ?? null,
    bufferedTargetScore: subjectPlan.bufferedTargetScore ?? subjectPlan.targetScore,
    baselineGreenNodeIds: model.baselineGreenNodeIds || [],
    strategicSkipNodeIds: subjectPlan.strategicSkipNodeIds || [],
    targetFeasible: model.targetFeasible, feasible: model.feasible, rebalanced: model.rebalanced,
    allocationMethod: model.allocationMethod, learningAbility: inputs.learningAbility, adjustment: null,
    ...(delivery ? {delivery} : {})
  };
}

function subjectRecords(model, inputs, planId, existing, today) {
  const delivery = partitionDelivery(model.delivery,model.subjectPlans.map(row => row.subjectKey));
  return (model.subjectPlans || []).map(subjectPlan => {
    const subject = subjectPlan.subjectKey;
    const prior = existing.get(subject);
    const tasks = (model.tasks || []).filter(task => task.subjectKey === subject);
    const course = delivery.get(subject);
    return {
      subject, stage: inputs.stage, planId: `${planId}_${subject}`, expectedRevision: Number(prior?.revision || 0), expectedPlanId: prior?.plan_id || '',
      startScore: Number(subjectPlan.startScore),
      targetScore: Number(subjectPlan.targetScore), examDate: inputs.examDate, dailyMinutes: model.dailyMinutes,
      lagStatus: 'normal', requiredNodeIds: tasks.filter(t => t.status !== gray).map(task => task.nodeId),
      guardNodeIds: tasks.filter(task => task.status !== gray && !task.review).map(task => task.nodeId),
      targetQuestions: course?.summary.course?.questionTotals?.total?.bound
        ?? tasks.filter(t => t.status !== gray).reduce((s,t) => s + countRequired(t),0),
      checkMastered: true, preserveStartAt: '', planJson:cleanMeta(model,inputs,subjectPlan,planId,course?.summary),
      days:groupDays(tasks,today,course?.days), lessons:course?.lessons
    };
  });
}

function planWriteStatements(db, userId, records, dependencies = []) {
  if (!records.length) fail(422, 'empty_plan', '暂时没有达到编排要求的学习任务。');
  const token = crypto.randomUUID();
  const plans = JSON.stringify(records.map(({ days, lessons, ...row }) => ({
    ...row, planJson: JSON.stringify(row.planJson), requiredNodeIds: JSON.stringify(row.requiredNodeIds),
    guardNodeIds: JSON.stringify(row.guardNodeIds || [])
  })));
  const daily = records.flatMap(rec => rec.days.map(day => ({
    ...day, units: JSON.stringify(day.units), nodeIds: JSON.stringify(day.nodeIds), subject: rec.subject
  })));
  const guards = JSON.stringify([
    ...records.map(row => ({ subject:row.subject,revision:row.expectedRevision,planId:row.expectedPlanId })),
    ...dependencies.map(row => ({ subject:row.subject,revision:Number(row.revision),planId:row.plan_id }))
  ]);
  return [
    db.prepare(`WITH incoming AS MATERIALIZED (
          SELECT value, value->>'$.subject' subject, value->>'$.expectedRevision' expected_rev,
                 value->>'$.expectedPlanId' expected_plan FROM json_each(?)
        ), checks AS MATERIALIZED (
          SELECT value->>'$.subject' subject,value->>'$.revision' revision,value->>'$.planId' plan_id
          FROM json_each(?)
        ), write_guard AS MATERIALIZED (
          SELECT COUNT(*) conflicts FROM checks c LEFT JOIN user_subject_plans p
           ON p.user_id=? AND p.subject=c.subject
          WHERE COALESCE(p.revision,0)<>c.revision OR COALESCE(p.plan_id,'')<>c.plan_id
        ), green_guard AS MATERIALIZED (
          SELECT COUNT(*) conflicts FROM incoming i JOIN json_each(i.value->>'$.guardNodeIds') n
            JOIN user_qbank_node_progress p ON p.node_id=n.value AND p.subject=i.subject
              AND p.stage=i.value->>'$.stage' AND p.user_id=? AND p.light='green'
            WHERE i.value->>'$.checkMastered'=1
        )
        INSERT INTO user_subject_plans (user_id,subject,stage,plan_id,revision,write_token,start_score,target_score,exam_date,
          daily_minutes,required_node_ids,target_question_count,lag_status,plan_json,started_at,created_at,updated_at)
        SELECT ?, i.subject, value->>'$.stage', value->>'$.planId', expected_rev+1, ?,
          value->>'$.startScore', value->>'$.targetScore', value->>'$.examDate', value->>'$.dailyMinutes',
          value->>'$.requiredNodeIds', value->>'$.targetQuestions', value->>'$.lagStatus', value->>'$.planJson',
          COALESCE(NULLIF(value->>'$.preserveStartAt',''),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
          strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')
        FROM incoming i CROSS JOIN write_guard guard CROSS JOIN green_guard greens WHERE guard.conflicts=0 AND greens.conflicts=0
        ON CONFLICT(user_id,subject) DO UPDATE SET stage=excluded.stage,plan_id=excluded.plan_id,revision=excluded.revision,
          write_token=excluded.write_token,start_score=excluded.start_score,target_score=excluded.target_score,
          exam_date=excluded.exam_date,daily_minutes=excluded.daily_minutes,required_node_ids=excluded.required_node_ids,
          target_question_count=excluded.target_question_count,lag_status=excluded.lag_status,plan_json=excluded.plan_json,
          started_at=excluded.started_at,updated_at=excluded.updated_at`
    ).bind(plans,guards,userId,userId,userId,token),
    db.prepare(`DELETE FROM user_daily_tasks AS d WHERE d.user_id=? AND EXISTS (
       SELECT 1 FROM user_subject_plans p WHERE p.user_id=d.user_id AND p.subject=d.subject AND p.write_token=?)`).bind(userId,token),
    ...deliveryChunks(daily,80).map(batch => db.prepare(`INSERT INTO user_daily_tasks (user_id,subject,plan_id,plan_date,node_ids,planned_questions,completed_questions,
       status,task_json,updated_at)
       SELECT p.user_id,p.subject,p.plan_id,j.value->>'$.planDate',j.value->>'$.nodeIds',j.value->>'$.plannedQuestions',
          j.value->>'$.completedQuestions',j.value->>'$.status',j.value->>'$.units',strftime('%Y-%m-%dT%H:%M:%fZ','now')
       FROM json_each(?) j JOIN user_subject_plans p ON p.subject=j.value->>'$.subject'
       WHERE p.user_id=? AND p.write_token=?`).bind(JSON.stringify(batch),userId,token)),
    ...lessonWriteStatements(db,userId,token,records)
  ];
}

async function writePlanBatch(db, userId, records, dependencies = []) {
  const results = await db.batch(planWriteStatements(db, userId, records, dependencies));
  if (Number(results?.[0]?.meta?.changes || 0) !== records.length) {
    fail(409, 'plan_revision_conflict', '学习计划已在其他操作中更新，请重新读取后再提交。');
  }
}

export async function prepareInitialStudyPlan(db, { userId, stage, subjects, startScore, targetScore, studyMode, now }) {
  const inputs = cleanInput({
    stage, subject: subjects.length === 1 ? subjects[0] : 'total',
    subjects, startScore, targetScore
  }, { studyMode, allowedSubjects: subjects, enrolledSubjectScope: true, now });
  const evidence = await planEvidence(db, userId, inputs.stage, subjects, '', false);
  const plan = buildDynamicPlan({ ...inputs, ...evidence });
  const groupId = 'plan_' + crypto.randomUUID().replaceAll('-', '');
  const records = subjectRecords(materializeDelivery(plan, groupId), inputs, groupId, new Map(), dateAt(now));
  return {
    statements: planWriteStatements(db, userId, records), planId: groupId,
    subjectCount: records.length, feasible: plan.feasible
  };
}

export async function generateDynamicStudyPlan(db, { userId, body = {}, studyMode, allowedSubjects,
  enrolledSubjectScope = false, lockSavedCalendar = false, now = Date.now() } = {}) {
  if (!userId) fail(401, 'login_required', '请登录后生成学习计划。');
  const scoresOnly = body.suggestOnly === true;
  if (scoresOnly && body.confirm === true) fail(400, 'confirm_skips_assessment', '请先完成计划评估再确认保存。');
  const inputs = cleanInput(body, { studyMode, allowedSubjects, enrolledSubjectScope, now, scoresOnly });
  const goal = deriveSubjectGoals(inputs);
  if (scoresOnly) return { ok: true, suggestion: goal };
  if (lockSavedCalendar && body.confirm === true && goal.subject === 'all' && !enrolledSubjectScope) {
    const [lockedTarget, existingTotal] = await Promise.all([
      readLockedTargetScore(db,userId),
      db.prepare(`SELECT 1 AS locked FROM user_subject_plans WHERE user_id=? AND stage=?
        AND json_extract(plan_json,'$.planScope')='total' LIMIT 1`).bind(userId,inputs.stage).first()
    ]);
    if (lockedTarget !== null && goal.targetScore < lockedTarget) fail(403,'target_locked','已锁定的总目标须由教务审核调整。');
    if (existingTotal) fail(403,'plan_calendar_locked','已保存的课次日历和目标由教务审核调整。');
  }
  const keys = goal.subjects.map(subject => subject.subjectKey).sort();
  const [evidence, existing] = await Promise.all([
    planEvidence(db,userId,inputs.stage,keys,inputs.profileId,inputs.delivery), currentRows(db,userId,{subjectKeys:keys}),
    ownerProfile(db,userId,inputs.profileId)
  ]);
  const observed = new Map(existing.map(row => [row.subject,row]));
  if (lockSavedCalendar && body.confirm === true && existing.length) {
    fail(403, 'plan_calendar_locked', '已保存的课次日历和目标由教务审核调整。');
  }
  const currentRevisions = Object.fromEntries(keys.map(key => [key,Number(observed.get(key)?.revision || 0)]));
  const currentRevision = keys.length === 1 ? currentRevisions[keys[0]] : Math.max(...Object.values(currentRevisions));
  const preview = buildDynamicPlan({ ...inputs, ...evidence });
  const displayPreview = { ...preview, tasks:preview.tasks.map(taskForReader) };
  const previewToken = await fingerprint(userId,inputs,preview,currentRevisions);
  if (body.confirm !== true) return { ok: true, preview:displayPreview, previewToken, currentRevision, currentRevisions };
  if (body.previewToken !== previewToken || (body.expectedRevision != null && Number(body.expectedRevision) !== currentRevision)
      || (body.expectedRevisions && keys.some(key => Number(body.expectedRevisions[key]) !== currentRevisions[key]))) {
    fail(409,'plan_preview_changed','题库、练习记录或计划版本已变化，请重新预览再确认。',{preview:displayPreview,previewToken,currentRevision,currentRevisions});
  }
  if (!preview.feasible) {
    fail(422,'plan_not_feasible',preview.feasibility.message,{preview:displayPreview,previewToken});
  }
  const groupId = `plan_${crypto.randomUUID().replace(/-/g,'')}`;
  const persisted = materializeDelivery(preview,groupId);
  await writePlanBatch(db,userId,subjectRecords(persisted,inputs,groupId,observed,dateAt(now)));
  return getDynamicStudyPlan(db,{userId,stage:inputs.stage,subject:inputs.subject,allowedSubjects,groupId,now});
}

async function loadAssignedDays(db, userId, rows) {
  const ids = rows.map(row => row.plan_id);
  if (!ids.length) return [];
  const data = await db.prepare(`SELECT subject,plan_id,plan_date,node_ids,planned_questions,completed_questions,status,task_json
    FROM user_daily_tasks WHERE user_id=? AND plan_id IN (SELECT value FROM json_each(?)) ORDER BY plan_date,subject`)
    .bind(userId,JSON.stringify(ids)).all();
  return data.results || [];
}

async function assignedEvidence(db, userId, rawTasks) {
  const specs = rawTasks.map(task => ({ nodeId: task.nodeId, subject: task.subjectKey, stage: task.stage,
    startedAt: task.startedAt, limit: countRequired(task),
    questionIds:task.delivery ? task.questionTotals?.acceptance?.questionIds || [] : null })).filter(task => task.limit > 0);
  if (!specs.length) return new Map();
  const result = await db.prepare(`WITH specs AS MATERIALIZED (
       SELECT value->>'$.nodeId' node_id,value->>'$.subject' subject,value->>'$.stage' stage,
          value->>'$.startedAt' started_at,value->>'$.limit' cap,value->>'$.questionIds' question_ids FROM json_each(?)
     ), correct AS (
       SELECT s.node_id,l.question_id,s.cap,MIN(l.created_at) first_correct_at
        FROM specs s JOIN user_question_logs l ON l.subject=s.subject AND l.stage=s.stage AND l.created_at>=s.started_at
        WHERE l.user_id=? AND l.is_correct=1 AND (
          (s.question_ids IS NULL AND l.node_id=s.node_id)
          OR l.question_id IN (SELECT value FROM json_each(s.question_ids)))
        GROUP BY s.node_id,l.question_id,s.cap
     ), ranked AS (
       SELECT *,ROW_NUMBER() OVER(PARTITION BY node_id ORDER BY first_correct_at,question_id) rn FROM correct
     ) SELECT node_id,question_id,first_correct_at FROM ranked WHERE rn<=cap ORDER BY node_id,rn`)
    .bind(JSON.stringify(specs),userId).all();
  const byNode = new Map();
  for (const item of result.results || []) {
    if (!byNode.has(item.node_id)) byNode.set(item.node_id,[]);
    byNode.get(item.node_id).push({ qId: item.question_id, at: item.first_correct_at });
  }
  return byNode;
}

async function assignedActivityEvidence(db, userId, tasks) {
  const ids = tasks.filter(task => activityItems(task).length).map(task => task.taskId);
  const byTask = new Map();
  if (!ids.length) return byTask;
  const { results } = await db.prepare(`SELECT task_id, activity_id, completed_at FROM user_plan_activity_logs
    WHERE user_id=? AND task_id IN (SELECT value FROM json_each(?)) ORDER BY completed_at, activity_id`)
    .bind(userId, JSON.stringify(ids)).all();
  for (const row of results || []) {
    if (!byTask.has(row.task_id)) byTask.set(row.task_id, []);
    byTask.get(row.task_id).push({ id: row.activity_id, at: row.completed_at });
  }
  return byTask;
}

function countDays(start, examDate, studyMode) {
  if (!dateKey(start) || !dateKey(examDate) || start >= examDate) return [];
  return workingDays({startDate:start,examDate,studyMode});
}

function addScore(value) {
  return Math.max(0,Number(value || 0));
}

function exact(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function summaryFor(plan, tasks, today) {
  const active = tasks.filter(task => task.status !== gray);
  const complete = active.filter(task => task.completedAt);
  const required = active.reduce((sum,task) => sum + countRequired(task),0);
  const earned = active.reduce((sum,task) => sum + countEarned(task),0);
  const archived = tasks.filter(task => task.status === gray);
  const archivedEarned = archived.reduce((sum,task) => sum + countEarned(task),0);
  const requiredWorkItems = active.reduce((sum,task) => sum + countWorkNeeded(task),0);
  const activeEarnedWorkItems = active.reduce((sum,task) => sum + countWorkEarned(task),0);
  const archivedEarnedWorkItems = archived.reduce((sum,task) => sum + countWorkEarned(task),0);
  const due = active.filter(task => task.plannedDate && task.plannedDate <= today);
  const plannedQuestions = due.reduce((sum,task) => sum + countRequired(task),0);
  const plannedWorkItems = due.reduce((sum,task) => sum + countWorkNeeded(task),0);
  const overdue = due.filter(task => task.plannedDate < today && !task.completedAt);
  const studyDates = [...new Set((plan.subjectPlans || []).flatMap(lane => countDays(
    lane.startDate || plan.startDate,lane.examDate || plan.examDate,lane.studyMode || plan.studyMode
  )))].sort();
  const elapsedDays = studyDates.filter(day => day < today).length;
  const remainingStudyDays = studyDates.filter(day => day >= today).length;
  const overdueFirst = overdue.map(task => task.plannedDate).sort()[0];
  const overdueDays = overdueFirst ? studyDates.filter(day => day >= overdueFirst && day < today).length : 0;
  const plannedPct = requiredWorkItems ? exact(100 * plannedWorkItems / requiredWorkItems) : 0;
  const actualPct = requiredWorkItems ? exact(100 * activeEarnedWorkItems / requiredWorkItems) : 0;
  const lagPoints = Math.max(0,exact(plannedPct - actualPct));
  const needsAttention = overdue.length > 0 && (overdueDays >= 2 || lagPoints >= 15);
  const windowStart = addDaysIso(today,-6);
  const recentDays = studyDates.filter(day => day >= windowStart && day <= today);
  const recentPasses = complete.filter(task => dateAt(task.completedAt) >= windowStart);
  const masteryGain = complete.reduce((sum,task) => sum + addScore(task.scoreGain),0);
  const recentGain = recentPasses.reduce((sum,task) => sum + addScore(task.scoreGain),0);
  const maxScore = Math.max(plan.startScore, Number(plan.maxScore || plan.targetScore));
  const plannedScore = scorePrecision(Math.min(maxScore,plan.startScore + due.reduce((sum,t) => sum + addScore(t.scoreGain),0)));
  const measured = Math.min(maxScore,plan.startScore + masteryGain);
  const estimatedScore = scorePrecision(measured);
  const rawDailyGain = recentDays.length ? recentGain / recentDays.length : 0;
  const attainable = measured + active.filter(task => !task.completedAt).reduce((sum,task) => sum+addScore(task.scoreGain),0);
  const forecastScore = scorePrecision(Math.min(maxScore,attainable,measured + rawDailyGain * remainingStudyDays));
  const dueByDay = new Map();
  const earnedByDay = new Map();
  const activityDueByDay = new Map();
  const activityEarnedByDay = new Map();
  for (const task of active) {
    dueByDay.set(task.plannedDate,(dueByDay.get(task.plannedDate) || 0) + countRequired(task));
    activityDueByDay.set(task.plannedDate,(activityDueByDay.get(task.plannedDate) || 0) + activityItems(task).length);
    for (const evidence of task.evidence || []) {
      const day = dateAt(evidence.at);
      earnedByDay.set(day,(earnedByDay.get(day) || 0) + 1);
    }
    for (const activity of task.activityEvidence || []) {
      const day = dateAt(activity.at);
      activityEarnedByDay.set(day,(activityEarnedByDay.get(day) || 0) + 1);
    }
  }
  const timelineDates = [...new Set([...studyDates, ...dueByDay.keys(), ...earnedByDay.keys(), ...activityEarnedByDay.keys()])].sort();
  let blue = 0;
  let actual = 0;
  const timeline = timelineDates.map(date => {
    const plannedQuestions = dueByDay.get(date) || 0;
    const completedQuestions = earnedByDay.get(date) || 0;
    const plannedWorkItems = plannedQuestions + (activityDueByDay.get(date) || 0);
    const completedWorkItems = completedQuestions + (activityEarnedByDay.get(date) || 0);
    blue += plannedWorkItems;
    actual += completedWorkItems;
    return { date, plannedPct: requiredWorkItems ? exact(100 * blue / requiredWorkItems) : 0,
      actualPct: date > today ? null : requiredWorkItems ? exact(100 * actual / requiredWorkItems) : 0,
      plannedQuestions, completedQuestions: date > today ? null : completedQuestions,
      plannedWorkItems, completedWorkItems: date > today ? null : completedWorkItems };
  });
  return {
    today, plannedPct, actualPct, elapsedPct: studyDates.length ? exact(100 * elapsedDays / studyDates.length) : 0,
    lagPoints, overdueDays, overdueTasks: overdue.map(taskForReader), needsAttention, lagStatus: needsAttention ? 'warning' : 'normal',
    earnedQuestions: earned + archivedEarned, activeEarnedQuestions: earned, archivedEarnedQuestions: archivedEarned,
    requiredWorkItems, plannedWorkItems, activeEarnedWorkItems, archivedEarnedWorkItems,
    earnedWorkItems: activeEarnedWorkItems + archivedEarnedWorkItems,
    requiredQuestions: required, plannedQuestions, plannedNodes: due.length, plannedScore,
    completedNodes: complete.length, elapsedDays, remainingStudyDays,
    actual: { estimatedScore, masteredPoints: scorePrecision(masteryGain) }, forecastScore,
    warning: needsAttention ? { overdueDays, overdueNodes: overdue.map(task => ({ nodeId:task.nodeId,nodeTitle:task.nodeTitle,
      subjectKey:task.subjectKey,plannedDate:task.plannedDate })), impactScore: Math.max(0,plan.targetScore-forecastScore) } : null,
    recent7Day: { completedNodes: recentPasses.length, passedPoints: scorePrecision(recentGain),
      studyDays: recentDays.length, pointsPerDay: scorePrecision(rawDailyGain),
      usedQuestions: [...earnedByDay.entries()].filter(([day]) => day >= windowStart && day <= today)
        .reduce((sum,[,n]) => sum+n,0) },
    timeline
  };
}

function groupedSchedule(plan, tasks, today) {
  const days = groupDays(tasks,today);
  const scheduledByDate = new Map();
  for (const task of tasks) {
    if (task.status === gray) continue;
    const slices = task.timeSlices?.length ? task.timeSlices : [{ date:task.plannedDate,minutes:task.minutes }];
    for (const slice of slices) {
      if (!dateKey(slice.date) || !(slice.minutes > 0)) continue;
      if (!scheduledByDate.has(slice.date)) scheduledByDate.set(slice.date,[]);
      scheduledByDate.get(slice.date).push({ ...task, allocatedMinutes:slice.minutes });
    }
  }
  const allDates = [...new Set([
    ...days.map(day => day.planDate), ...scheduledByDate.keys(),
    ...(plan.subjectPlans || []).flatMap(lane => countDays(lane.startDate || plan.startDate,lane.examDate || plan.examDate,lane.studyMode || plan.studyMode))
  ])].sort();
  const dayMap = new Map(days.map(day => [day.planDate,day]));
  return allDates.map(date => {
    const day = dayMap.get(date);
    const scheduled = scheduledByDate.get(date) || [];
    return {
      date, maxMinutes: Math.min(1440,plan.dailyMinutes),
      usedMinutes: scheduled.reduce((sum,task) => sum + Number(task.allocatedMinutes),0),
      taskIds: scheduled.map(task => task.taskId), nodeIds: scheduled.map(task => task.nodeId),
      questionIds: [...new Set(scheduled.flatMap(task => task.questionIds || []))], plannedQuestions: day?.plannedQuestions || 0,
      completedQuestions: day?.completedQuestions || 0, plannedWorkItems: day?.plannedWorkItems || 0,
      completedWorkItems: day?.completedWorkItems || 0, status: day?.status || 'pending', tasks: scheduled
    };
  });
}

function deliveryProgressFor(plan, progress, delivery, today) {
  if (!delivery) return progress;
  const overdue = delivery.dailySchedule.filter(day => day.date < today && (
    (day.lessonIds || []).some(id => !(day.completedLessonIds || []).includes(id))
    || (day.practice || []).some(item => (item.questionIds || []).length > (item.completedQuestionIds || []).length)
    || [...(day.recitations || []),...(day.activities || []),...(day.dailyPasses || []).filter(chinesePassHasMaterials)].some(item => !item.done)));
  const oldest = overdue[0]?.date;
  const deliveryLagDays = oldest ? countDays(oldest,today,plan.studyMode).length : 0;
  if (deliveryLagDays < 2) return { ...progress,delivery:delivery.progress };
  const overdueLessonIds = new Set(overdue.flatMap(day => (day.lessonIds || []).filter(id => !(day.completedLessonIds || []).includes(id))));
  const lessonNodes = delivery.lessons.filter(lesson => overdueLessonIds.has(lesson.lessonId)).flatMap(lesson =>
    (lesson.topics || []).map(topic => ({ nodeId:topic.nodeId,nodeTitle:topic.nodeTitle,subjectKey:lesson.subjectKey,plannedDate:lesson.date })));
  return { ...progress,delivery:delivery.progress,needsAttention:true,lagStatus:'warning',
    overdueDays:Math.max(deliveryLagDays,progress.overdueDays),warning:{
      overdueDays:Math.max(deliveryLagDays,progress.overdueDays),
      overdueNodes:progress.warning?.overdueNodes?.length ? progress.warning.overdueNodes : lessonNodes,
      impactScore:Math.max(0,plan.targetScore-progress.forecastScore)
    } };
}

function laneView(row, tasks, today, deliveryEntry) {
  const meta = record(row.plan_json);
  const active = tasks.filter(task => task.status !== gray);
  const netQuestions = active.reduce((sum,task) => sum + (task.questionIds?.length || countRequired(task)),0);
  const startScore = scorePrecision(row.start_score);
  const targetScore = scorePrecision(row.target_score);
  const scoreUpperBound = scorePrecision(meta.scoreUpperBound ?? targetScore);
  const masteryTasks = active.filter(task => activityItems(task).length).length;
  const totalWorkItems = active.reduce((sum,task) => sum + countWorkNeeded(task),0);
  const masteryWorkItems = active.reduce((sum,task) => sum + activityItems(task).length,0);
  const subjectPlan = { ...meta.subjectPlan, subjectKey: row.subject, startDate: meta.startDate, examDate: row.exam_date,
    startScore, targetScore, scoreUpperBound, dailyMinutes: Number(row.daily_minutes),
    requiredGain: Math.max(0,targetScore-startScore),
    bufferedTargetScore: scorePrecision(meta.subjectPlan?.bufferedTargetScore ?? targetScore),
    plannedScore: scorePrecision(meta.subjectPlan?.plannedScore ?? startScore),
    questionSlots: (meta.subjectPlan?.questionSlots || []).map(slot => ({ ...slot, fullScore:scorePrecision(slot.fullScore),
      estimatedStartScore:scorePrecision(slot.estimatedStartScore), plannedScore:scorePrecision(slot.plannedScore) })),
    questionTasks: active.length - masteryTasks, masteryTasks, masteryWorkItems, totalWorkItems,
    studyMode: meta.studyMode, netNodes:active.length, netQuestions, targetQuestionCount:Number(row.target_question_count),
    estimatedMinutes:meta.estimatedMinutes };
  const plan = {
    planId: row.plan_id, groupId: meta.groupId || row.plan_id, revision: Number(row.revision), stage: row.stage,
    subject: row.subject, subjectKey: row.subject, studyMode: meta.studyMode, startDate: meta.startDate,
    learningAbility: meta.learningAbility || 'regular',
    startScore, targetScore, maxScore: scorePrecision(meta.maxScore),
    examDate: row.exam_date, dailyMinutes: Number(row.daily_minutes),
    requiredNodeIds: list(row.required_node_ids), targetQuestionCount: Number(row.target_question_count),
    startedAt: row.started_at, createdAt: row.created_at, updatedAt: row.updated_at,
    subjectPlans: [subjectPlan], subjectRevisions: { [row.subject]: Number(row.revision) },
    subjectPlan, adjustment: meta.adjustment || null, baselineGreenNodeIds: meta.baselineGreenNodeIds || [],
    strategicSkipNodeIds: meta.strategicSkipNodeIds || [], estimatedMinutes: meta.estimatedMinutes,
    availableMinutes: meta.availableMinutes, bufferedTargetScore: scorePrecision(meta.bufferedTargetScore ?? targetScore),
    rebalanced:Boolean(meta.rebalanced), allocationMethod:meta.allocationMethod,
    scoreUpperBound, groupScoreUpperBound: meta.groupScoreUpperBound,
    groupMaxFeasibleTargetScore: meta.groupMaxFeasibleTargetScore, feasible: meta.feasible !== false,
    masteryTasks, masteryWorkItems, totalWorkItems,
    targetFeasible: meta.targetFeasible !== false, tasks: tasks.map(taskForReader)
  };
  const delivery = deliveryForReader(deliveryEntry ? [deliveryEntry] : []);
  const detail = deliveryProgressFor(plan,summaryFor(plan,tasks,today),delivery,today);
  return { ...plan, schedule: groupedSchedule(plan,plan.tasks,today), progress: detail,lagStatus:detail.lagStatus,
    ...(delivery ? {delivery,deliveryProgress:delivery.progress} : {}) };
}

function overallPlan(lanes, suppliedTasks, today, deliveryEntries = []) {
  if (!lanes.length) return null;
  const goals = lanes.flatMap(lane => lane.subjectPlans);
  const groupIds = new Set(lanes.map(lane => lane.groupId));
  const sameGroup = groupIds.size === 1;
  const delivery = deliveryForReader(deliveryEntries,true);
  const weightedDelivery = delivery?.subjectSummaries.some(hasFaceToFaceWeight);
  const deliveredSubjects = new Set(weightedDelivery ? delivery.subjectSummaries.map(course => course.subjectKey) : []);
  const estimatedMinutes = (weightedDelivery ? delivery.requiredMinutes : 0)
    + suppliedTasks.filter(task => task.status !== gray && !deliveredSubjects.has(task.subjectKey))
      .reduce((sum,task) => sum + Number(task.minutes || 0),0);
  const plan = {
    planId: sameGroup ? lanes[0].groupId : '', groupId: sameGroup ? lanes[0].groupId : '',
    revision: Math.max(...lanes.map(lane => lane.revision)), stage: lanes[0].stage, subject: 'total',
    studyMode: lanes[0].studyMode, startDate: lanes.map(lane => lane.startDate).sort()[0],
    learningAbility: sameGroup ? lanes[0].learningAbility : undefined,
    examDate: lanes.map(lane => lane.examDate).sort().at(-1),
    dailyMinutes: sameGroup ? lanes[0].dailyMinutes : lanes.reduce((sum,lane) => sum+lane.dailyMinutes,0),
    startScore: scorePrecision(lanes.reduce((sum,lane) => sum+lane.startScore,0)),
    targetScore: scorePrecision(lanes.reduce((sum,lane) => sum+lane.targetScore,0)),
    maxScore: scorePrecision(lanes.reduce((sum,lane) => sum+lane.maxScore,0)),
    requiredNodeIds: lanes.flatMap(lane => lane.requiredNodeIds),
    targetQuestionCount: lanes.reduce((sum,lane) => sum+lane.targetQuestionCount,0),
    subjectPlans: goals, subjectRevisions: Object.assign({},...lanes.map(lane => lane.subjectRevisions)),
    rebalanced:lanes.some(lane => lane.rebalanced), allocationMethod:sameGroup ? lanes[0].allocationMethod : undefined,
    adjustment: sameGroup ? lanes[0].adjustment : null,
    baselineGreenNodeIds: [...new Set(lanes.flatMap(lane => lane.baselineGreenNodeIds))],
    strategicSkipNodeIds: [...new Set(lanes.flatMap(lane => lane.strategicSkipNodeIds))],
    estimatedMinutes,
    availableMinutes: sameGroup ? lanes[0].availableMinutes : lanes.reduce((sum,lane) => sum+Number(lane.availableMinutes || 0),0),
    bufferedTargetScore: lanes.reduce((sum,lane) => sum+lane.bufferedTargetScore,0),
    scoreUpperBound: sameGroup && Number.isFinite(lanes[0].groupScoreUpperBound) ? lanes[0].groupScoreUpperBound
      : lanes.reduce((sum,lane) => sum+lane.scoreUpperBound,0),
    ...(sameGroup && Number.isFinite(lanes[0].groupMaxFeasibleTargetScore) ? { maxFeasibleTargetScore:lanes[0].groupMaxFeasibleTargetScore } : {}),
    masteryTasks: lanes.reduce((sum,lane) => sum+lane.masteryTasks,0),
    masteryWorkItems: lanes.reduce((sum,lane) => sum+lane.masteryWorkItems,0),
    totalWorkItems: lanes.reduce((sum,lane) => sum+lane.totalWorkItems,0),
    feasible: lanes.every(lane => lane.feasible), targetFeasible: lanes.every(lane => lane.targetFeasible),
    tasks: suppliedTasks.map(taskForReader)
  };
  const progress = deliveryProgressFor(plan,summaryFor(plan,suppliedTasks,today),delivery,today);
  return { ...plan,schedule:groupedSchedule(plan,plan.tasks,today),progress,lagStatus:progress.lagStatus,
    ...(delivery ? {delivery,deliveryProgress:delivery.progress} : {}) };
}

async function readPlans(db, userId, rows, today) {
  const dayRows = await loadAssignedDays(db,userId,rows);
  const meta = new Map(rows.map(row => [row.plan_id,row]));
  const rawTasks = dayRows.flatMap(day => list(day.task_json).filter(task => !isDeliveryDay(task)).map(task => ({
    ...task, plannedDate: day.plan_date, subjectKey: day.subject, stage: meta.get(day.plan_id)?.stage,
    startedAt: meta.get(day.plan_id)?.started_at
  })));
  const [answers, activities] = await Promise.all([
    assignedEvidence(db,userId,rawTasks), assignedActivityEvidence(db,userId,rawTasks)
  ]);
  const tasks = rawTasks.map(task => {
    const evidence = answers.get(task.nodeId) || [];
    const requiredIds = new Set(activityItems(task).map(item => item.id));
    const activityEvidence = (activities.get(task.taskId) || []).filter(item => requiredIds.has(item.id));
    const completedActivityIds = activityEvidence.map(item => item.id);
    const completedCorrect = Math.max(countEarned(task),evidence.length);
    const questionDoneAt = evidence[countRequired(task)-1]?.at || '';
    const activityDoneAt = activityEvidence.length >= requiredIds.size ? activityEvidence.at(-1)?.at || '' : '';
    const finished = (!requiredIds.size || activityDoneAt) && (!countRequired(task) || questionDoneAt);
    const completedAt = finished ? (questionDoneAt > activityDoneAt ? questionDoneAt : activityDoneAt) : '';
    return { ...task,evidence,activityEvidence,completedActivityIds,completedAt,completedCorrect,correctQuestionIds:evidence.map(item => item.qId),
      status: task.status === gray ? gray : completedAt ? 'done' : task.plannedDate < today ? 'overdue' : 'pending' };
  });
  const bySubject = new Map(rows.map(row => [row.subject,tasks.filter(task => task.subjectKey === row.subject)]));
  const deliveryBySubject = await readScoreDelivery(db,userId,rows,dayRows,tasks,today);
  const lanes = rows.map(row => laneView(row,bySubject.get(row.subject),today,deliveryBySubject.get(row.subject)));
  return { dayRows,tasks,lanes,bySubject,deliveryBySubject };
}

async function reconcileProgress(db, userId, rows, loaded, today) {
  const statements = [];
  for (const row of rows) {
    const lane = loaded.lanes.find(item => item.subject === row.subject);
    if (row.lag_status !== lane.lagStatus) statements.push(db.prepare(`UPDATE user_subject_plans SET lag_status=?
      WHERE user_id=? AND subject=? AND write_token=?`).bind(lane.lagStatus,userId,row.subject,row.write_token));
    const newDays = groupDays(loaded.bySubject.get(row.subject) || [],today,loaded.deliveryBySubject.get(row.subject)?.days);
    const previous = new Map(loaded.dayRows.filter(day => day.subject === row.subject).map(day => [day.plan_date,day]));
    const changed = newDays.filter(day => {
      const prior = previous.get(day.planDate);
      return prior && (prior.status !== day.status || Number(prior.completed_questions) !== day.completedQuestions);
    });
    if (changed.length) statements.push(db.prepare(`WITH days AS MATERIALIZED (
        SELECT value->>'$.planDate' plan_date,value->>'$.completedQuestions' completed,value->>'$.status' status FROM json_each(?)
      ) UPDATE user_daily_tasks AS d
      SET completed_questions=MAX(d.completed_questions,days.completed),
          status=CASE WHEN d.status='done' OR days.status='done' THEN 'done'
                      WHEN d.status='overdue' OR days.status='overdue' THEN 'overdue' ELSE 'pending' END,
          updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      FROM days WHERE d.user_id=? AND d.subject=? AND d.plan_date=days.plan_date
        AND EXISTS (SELECT 1 FROM user_subject_plans p WHERE p.user_id=d.user_id AND p.subject=d.subject AND p.write_token=?)`)
      .bind(JSON.stringify(changed.map(({planDate,completedQuestions,status})=>({planDate,completedQuestions,status}))),userId,row.subject,row.write_token));
  }
  if (statements.length) await db.batch(statements);
}

export async function getDynamicStudyPlan(db, { userId, stage, subject, allowedSubjects, groupId, reconcile = true, now = Date.now() } = {}) {
  if (!userId) fail(401,'login_required','请登录后查看学习进度。');
  if (stage && !stageFor(stage)) fail(400,'invalid_stage','请选择有效的初中或高中学段。');
  const scope = normalizeSubject(subject);
  if (scope !== 'total' && Array.isArray(allowedSubjects) && !allowedSubjects.includes(scope)) {
    fail(403,'subject_not_bound','请在已绑定的学科范围内查看进度。');
  }
  const rows = await currentRows(db,userId,{stage:stageFor(stage),subjectKeys:allowedSubjects});
  const today = dateAt(now);
  if (!rows.length) return { ok:true,plan:null,plans:[],progress:null,today };
  const loaded = await readPlans(db,userId,rows,today);
  if (reconcile) await reconcileProgress(db,userId,rows,loaded,today);
  const lanesInScope = groupId ? loaded.lanes.filter(lane => lane.groupId === groupId) : loaded.lanes;
  const subjectsInScope = new Set(lanesInScope.map(lane => lane.subject));
  const plan = scope === 'total' ? overallPlan(lanesInScope,loaded.tasks.filter(task => subjectsInScope.has(task.subjectKey)),today,
    lanesInScope.map(lane => loaded.deliveryBySubject.get(lane.subject)).filter(Boolean))
    : loaded.lanes.find(lane => lane.subject === scope) || null;
  return { ok:true,plan,plans:loaded.lanes,progress:plan?.progress || null,today };
}

function rowsForPlan(rows, scope, planId) {
  return rows.filter(row => scope === 'total'
    ? (record(row.plan_json).groupId || row.plan_id) === planId
    : row.subject === scope && row.plan_id === planId);
}

async function lessonScopeRows(db,{userId,stage:requestedStage,subject,planId,allowedSubjects}) {
  if (!userId) fail(401,'login_required','请登录后使用课次工作台。');
  const stage = stageFor(requestedStage);
  if (!stage) fail(400,'invalid_stage','请选择有效学段。');
  if (typeof planId !== 'string' || !planId || planId.length > 128) fail(400,'invalid_lesson_plan','缺少有效的学习计划编号。');
  const scope = normalizeSubject(subject);
  if (scope !== 'total' && Array.isArray(allowedSubjects) && !allowedSubjects.includes(scope)) {
    fail(403,'subject_not_bound','请在已绑定的学科范围内查看课次。');
  }
  const rows = rowsForPlan(await currentRows(db,userId,{stage,subjectKeys:allowedSubjects}),scope,planId)
    .filter(row => record(row.plan_json).delivery);
  if (!rows.length) fail(404,'lesson_plan_not_found','未找到当前账号的课次计划。');
  return {rows,stage,scope};
}

export async function getDynamicPlanLesson(db,options) {
  const { userId, lessonId } = options;
  if (typeof lessonId !== 'string' || !lessonId || lessonId.length > 128) fail(400,'invalid_lesson_id','缺少有效课次编号。');
  const { rows,stage,scope } = await lessonScopeRows(db,options);
  const row = await db.prepare(`SELECT * FROM user_lesson_plans WHERE user_id=? AND lesson_id=?
    AND plan_id IN (SELECT value FROM json_each(?)) AND status<>'cancelled'`)
    .bind(userId,lessonId,JSON.stringify(rows.map(item=>item.plan_id))).first();
  if (!row) fail(404,'lesson_not_found','未找到当前学习计划中的课次。');
  return { stage,scope,row,lesson:{ ...record(row.lesson_json),lessonId:row.lesson_id,subjectKey:row.subject,
    lessonNumber:row.lesson_number,date:row.lesson_date,status:row.status,completedAt:row.completed_at } };
}

export async function completeDynamicPlanLesson(db,options) {
  const {userId,planId,allowedSubjects,completedBy = 'student',now = Date.now()} = options;
  const { stage,scope,row } = await getDynamicPlanLesson(db,options);
  if (row.status==='done') return getDynamicStudyPlan(db,{userId,stage,subject:scope,allowedSubjects,groupId:scope==='total'?planId:undefined,now});
  const usage=await requireCompletion(db,row,{reader:options.lessonReader,now,expectedVersion:options.bookingVersion,confirmed:options.confirmUsage===true});
  const stamp = new Date(now).toISOString();
  const [changed] = await db.batch([
    db.prepare(`UPDATE user_lesson_plans AS l SET status='done',completed_at=?,completed_by=?,updated_at=?
      WHERE l.lesson_id=? AND l.user_id=? AND l.status='pending' AND ${validBookingSql} AND EXISTS (SELECT 1 FROM user_subject_plans p
        WHERE p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject)`)
      .bind(stamp,completedBy,stamp,row.lesson_id,userId,usage.version),
    db.prepare(`UPDATE user_subject_plans SET revision=revision+1,write_token=?,updated_at=?
      WHERE plan_id=? AND user_id=? AND changes()=1`).bind(crypto.randomUUID(),stamp,row.plan_id,userId),
    usageStatement(db,usage,options.actorId||userId,stamp)
  ]);
  if (!changed.meta?.changes && (await getDynamicPlanLesson(db,options)).lesson.status !== 'done') {
    fail(409,'plan_revision_conflict','学习计划已更新，请重新打开课次后再确认。');
  }
  return getDynamicStudyPlan(db,{userId,stage,subject:scope,allowedSubjects,groupId:scope === 'total' ? planId : undefined,now});
}

export async function getAssignedPlanRecitations(db,options) {
  const {userId,itemIds} = options;
  if (!Array.isArray(itemIds) || !itemIds.length || itemIds.length > 30 || itemIds.some(id => typeof id !== 'string' || !id || id.length > 128)) {
    fail(400,'invalid_recitation_items','请选择 1 至 30 条当前计划的背诵材料。');
  }
  const {rows} = await lessonScopeRows(db,options);
  const days = await loadAssignedDays(db,userId,rows);
  const assigned = new Set(days.flatMap(day => list(day.task_json).filter(isDeliveryDay).flatMap(section =>
    [...(section.recitations || []),...(section.dailyPasses || []).flatMap(pass=>pass.sections || [])].flatMap(item => item.itemIds || []))));
  if (itemIds.some(id => !assigned.has(id))) fail(404,'recitation_not_assigned','背诵材料不在当前学习计划中。');
  const {results} = await db.prepare(`SELECT item_id,subject_key,category,title,prompt_text,content_text,memory_tip,manual_node_id
    FROM art_recitation_bank WHERE item_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(itemIds)).all();
  return (results || []).sort((a,b) => itemIds.indexOf(a.item_id)-itemIds.indexOf(b.item_id));
}

export async function completeDynamicPlanActivity(db, { userId, body = {}, allowedSubjects, now = Date.now() } = {}) {
  if (!userId) fail(401,'login_required','请登录后记录学习任务。');
  const stage = stageFor(body.stage);
  if (!stage) fail(400,'invalid_stage','请选择有效的初中或高中学段。');
  const scope = normalizeSubject(body.subject || body.subjectKey);
  if (scope !== 'total' && Array.isArray(allowedSubjects) && !allowedSubjects.includes(scope)) {
    fail(403,'subject_not_bound','请在已绑定的学科范围内记录学习任务。');
  }
  const { planId, taskId, activityId } = body;
  if ([planId,taskId,activityId].some(value => typeof value !== 'string' || !value.trim() || value.length > 256)) {
    fail(400,'invalid_plan_activity','缺少有效的计划、考点任务或核对项目。');
  }
  const scopeRows = rowsForPlan(await currentRows(db,userId,{stage,subjectKeys:allowedSubjects}),scope,planId);
  if (!scopeRows.length) fail(404,'plan_not_found','未找到当前学习计划。');
  const days = await loadAssignedDays(db,userId,scopeRows);
  const assigned = days.find(day => list(day.task_json).some(task => {
    if (activityId===CHINESE_PASS_COMPLETION && isDeliveryDay(task)) {
      return day.plan_date<=dateAt(now) && (task.dailyPasses || []).some(pass=>pass.taskId===taskId && chinesePassHasMaterials(pass));
    }
    return task.taskId===taskId && task.status!==gray && activityItems(task).some(item=>item.id===activityId);
  }));
  if (!assigned) fail(404,'activity_not_found','核对项目不在当前学习任务中。');
  const lane = scopeRows.find(row => row.plan_id === assigned.plan_id);
  const currentLane = 'FROM user_subject_plans WHERE user_id=? AND subject=? AND plan_id=? AND write_token=?';
  const current = [userId,lane.subject,lane.plan_id,lane.write_token];
  const { meta } = await db.prepare(`INSERT OR IGNORE INTO user_plan_activity_logs (user_id,task_id,activity_id,completed_at)
    SELECT user_id,?,?,? ${currentLane}`).bind(taskId,activityId,new Date(now).toISOString(),...current).run();
  if (!meta?.changes && !await db.prepare(`SELECT plan_id ${currentLane}`).bind(...current).first()) {
    fail(409,'plan_revision_conflict','学习计划已更新，请重新打开任务后再记录。');
  }
  return getDynamicStudyPlan(db,{userId,stage,subject:scope,allowedSubjects,groupId:scope === 'total' ? planId : undefined,now});
}

function byArrival(a,b) {
  return String(a.plannedDate || '').localeCompare(String(b.plannedDate || ''))
    || Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || a.taskId.localeCompare(b.taskId);
}

function siblingRows(allRows, workingRows) {
  const groups = new Set(workingRows.map(row => record(row.plan_json).groupId || row.plan_id));
  const owned = new Set(workingRows.map(row => row.subject));
  return allRows.filter(row => !owned.has(row.subject) && groups.has(record(row.plan_json).groupId || row.plan_id));
}

function scheduleCatchup(lane, tasks, reserved, today) {
  const overdue = tasks.filter(task => task.status === 'overdue').sort(byArrival);
  const regular = tasks.filter(task => task.status === 'pending' && task.plannedDate > today).sort(byArrival);
  const fixed = tasks.filter(task => task.status === 'done' || task.status === gray || task.plannedDate === today);
  const upcoming = countDays(addDaysIso(today,1),lane.examDate,lane.studyMode);
  const window = upcoming.slice(0,10);
  if (!window.length) fail(409,'catchup_time_unavailable','考试前已没有可重新安排的学习日，请选择调低目标。');
  const catchup = reflowDynamicPlan({
    startDate: window[0], examDate: addDaysIso(window.at(-1),1), dailyMinutes: lane.dailyMinutes,
    studyMode: lane.studyMode, tasks: [...fixed,...reserved,...overdue.map(task => ({ ...task,status:'pending' }))]
  });
  if (!catchup.feasible) {
    fail(409,'catchup_window_insufficient','未来可用学习日无法容纳全部逾期任务，请选择调低目标。');
  }
  const delayed = new Set(overdue.map(task => task.taskId));
  const rebooked = catchup.tasks.filter(task => delayed.has(task.taskId)).map(task => ({ ...task,status:'catchup',catchup:true }));
  const next = reflowDynamicPlan({
    startDate: upcoming[0], examDate: lane.examDate, dailyMinutes: lane.dailyMinutes, studyMode: lane.studyMode,
    tasks: [...fixed,...reserved,...rebooked,...regular]
  });
  if (!next.feasible) {
    fail(409,'catchup_capacity_insufficient','补排逾期任务后，总时间不足以保留原目标，请选择调低目标。');
  }
  const ids = new Set(tasks.map(task => task.taskId));
  return {
    tasks: next.tasks.filter(task => ids.has(task.taskId)).map(task => task.status === 'catchup' ? { ...task,status:'pending' } : task),
    catchupDays: [...new Set(rebooked.map(task => task.plannedDate))].sort(), targets: new Map()
  };
}

function scheduleLower(main, lanes, tasks, reserved, today) {
  const targets = new Map();
  const selected = [];
  const fixed = new Map();
  for (const lane of lanes) {
    const completed = tasks.filter(task => task.subjectKey === lane.subject && task.status === 'done');
    const oldGray = tasks.filter(task => task.subjectKey === lane.subject && task.status === gray);
    const pending = tasks.filter(task => task.subjectKey === lane.subject && !['done',gray].includes(task.status))
      .sort((a,b) => Number(countWorkEarned(b)>0) - Number(countWorkEarned(a)>0)
        || Number(a.difficultyTier||0) - Number(b.difficultyTier||0) || byArrival(a,b));
    const measured = lane.progress.actual.estimatedScore;
    const nowTarget = scorePrecision(Math.min(lane.targetScore,Math.max(lane.startScore,measured,lane.progress.forecastScore)));
    if (nowTarget >= lane.targetScore) {
      targets.set(lane.subject,lane.targetScore);
      for (const task of pending) {
        fixed.set(task.taskId,task);
        selected.push({ ...task,status:'reserved' });
      }
      selected.push(...completed,...oldGray);
      continue;
    }
    let plannedGain = 0;
    const budget = Math.max(0,nowTarget - measured);
    const kept = [];
    const skip = [];
    for (const task of pending) {
      if (plannedGain + 1e-6 < budget) {
        kept.push({ ...task,status:'pending',catchup:false });
        plannedGain += addScore(task.scoreGain);
      } else {
        skip.push({ ...task,status:gray,catchup:false,grayReason:'按近7日实测效率暂缓' });
      }
    }
    targets.set(lane.subject,nowTarget);
    selected.push(...completed,...oldGray,...kept,...skip);
  }
  if (lanes.every(lane => targets.get(lane.subject) >= lane.targetScore)) {
    return { unchanged:true, targets, tasks, catchupDays:[] };
  }
  const days = countDays(today,main.examDate,main.studyMode);
  const ongoing = days.length ? reflowDynamicPlan({
    startDate: today, examDate: main.examDate, dailyMinutes: main.dailyMinutes, studyMode: main.studyMode,
    tasks: [...reserved,...selected]
  }) : { tasks:[...reserved,...selected], unplacedTaskIds:selected.filter(task => task.status === 'pending').map(task => task.taskId) };
  const toGray = new Set(ongoing.unplacedTaskIds || []);
  const own = new Set(selected.map(task => task.taskId));
  const originalDate = new Map(selected.map(task => [task.taskId,task.plannedDate]));
  const final = ongoing.tasks.filter(task => own.has(task.taskId)).map(task => fixed.get(task.taskId) || (toGray.has(task.taskId)
    ? { ...task,status:gray,plannedDate:originalDate.get(task.taskId),grayReason:'剩余有效学习日的容量不足' } : task));
  for (const lane of lanes) {
    if (targets.get(lane.subject) >= lane.targetScore) continue;
    const reachable = lane.startScore + final.filter(task => task.subjectKey === lane.subject && task.status !== gray)
      .reduce((sum,task) => sum+addScore(task.scoreGain),0);
    targets.set(lane.subject,scorePrecision(Math.max(lane.startScore,Math.min(targets.get(lane.subject),reachable))));
  }
  return { tasks: final, targets, catchupDays: [] };
}

function adjustmentRecords(rows,loaded,reflow,choice,today) {
  const delivery = partitionDelivery(reflow.delivery,rows.map(row => row.subject));
  return rows.map(row => {
    const tasks = reflow.tasks.filter(task => task.subjectKey === row.subject);
    const retained = tasks.filter(task => task.status !== gray);
    const previous = record(row.plan_json);
    const targetScore = reflow.targets.get(row.subject) ?? scorePrecision(row.target_score);
    const course = delivery.get(row.subject);
    const grayTasks = tasks.filter(task => task.status === gray);
    const dropped = grayTasks.map(t => ({ nodeId:t.nodeId,nodeTitle:t.nodeTitle,reason:t.grayReason || '暂缓' }));
    const courseSummary = course?.summary.course;
    const weighted = hasFaceToFaceWeight(courseSummary);
    const subjectPlan = {
      ...previous.subjectPlan,
      ...(weighted ? {
        allocation:courseSummary.allocation,requiredMinutes:courseSummary.requiredMinutes,
        requiredDailyMinutes:courseSummary.requiredDailyMinutes,lessonCount:courseSummary.lessonCount,
        timeLessonCount:courseSummary.timeLessonCount,coverageAdjustment:courseSummary.coverageAdjustment
      } : {}),
      targetScore, requiredGain: Math.max(0,targetScore-scorePrecision(row.start_score)),
      bufferedTargetScore: choice === 'lower' && targetScore < Number(row.target_score) ? targetScore : previous.subjectPlan?.bufferedTargetScore,
      plannedTaskCount: retained.length, plannedMinutes: weighted ? courseSummary.requiredMinutes
        : retained.reduce((sum,task) => sum+Number(task.minutes||0),0),
      plannedScore: scorePrecision(Math.min(Number(previous.maxScore),scorePrecision(row.start_score) + retained.reduce((sum,t) => sum+addScore(t.scoreGain),0))),
      lockedGrayNodes:[...(previous.subjectPlan?.lockedGrayNodes || []).filter(t => !dropped.some(skip => skip.nodeId === t.nodeId)),...dropped],
      strategicSkipNodeIds:[...new Set([...(previous.subjectPlan?.strategicSkipNodeIds || []),...dropped.map(t=>t.nodeId)])]
    };
    const adjustment = {
      choice, appliedAt: today, previousTargetScore:scorePrecision(row.target_score), targetScore, catchupDays:reflow.catchupDays,
      deferredNodeCount:grayTasks.length, recent7Day:loaded.lanes.find(lane=>lane.subject===row.subject)?.progress.recent7Day
    };
    return {
      subject:row.subject,stage:row.stage,planId:row.plan_id,expectedRevision:Number(row.revision),expectedPlanId:row.plan_id,
      startScore:scorePrecision(row.start_score),targetScore,examDate:row.exam_date,dailyMinutes:Number(row.daily_minutes),
      preserveStartAt:row.started_at,lagStatus:'normal',requiredNodeIds:retained.map(t=>t.nodeId),
      targetQuestions:course?.summary.course?.questionTotals?.total?.bound ?? retained.reduce((sum,t) => sum+countRequired(t),0),
      planJson:{ ...previous,subjectPlan,adjustment,strategicSkipNodeIds:subjectPlan.strategicSkipNodeIds,
        estimatedMinutes:subjectPlan.plannedMinutes,bufferedTargetScore:subjectPlan.bufferedTargetScore,
        ...(course ? {delivery:course.summary} : {}) },
      days:groupDays(tasks,today,course?.days),lessons:course?.lessons
    };
  });
}

function fulfilledDeliveryDays(days,today) {
  return days.filter(day => day.date < today).map(day => ({ ...day,
    lessonIds:day.completedLessonIds || [],
    practice:day.practice.map(item => ({ ...item,questionIds:item.completedQuestionIds || [] })).filter(item => item.questionIds.length),
    recitations:day.recitations.filter(item => item.done),activities:day.activities.filter(item => item.done),
    ...(day.dailyPasses?.length ? {dailyPasses:day.dailyPasses.filter(pass=>pass.done)}:{})
  })).filter(day => day.lessonIds.length || day.practice.length || day.recitations.length || day.activities.length || day.dailyPasses?.length);
}

function rebuildDeliverySummary(original,tasks,lessons,days,dates,physicalRequiredMinutes,targets = new Map()) {
  const phases = ['mother','acceptance','homework','review'];
  const courseSummaries = original.subjectSummaries.map(previous => {
    const course = tasks.filter(task => task.subjectKey === previous.subjectKey && task.status !== gray);
    const courseLessons = lessons.filter(lesson => lesson.subjectKey === previous.subjectKey);
    const byPhase = phase => days.flatMap(day => (day.practice || []).filter(item => item.subjectKey === previous.subjectKey &&
      (item.phase === phase || (phase === 'review' && item.phase === 'stage_mock')))
      .flatMap(item => item.questionIds || []));
    const requested = {mother:course.length,acceptance:course.length*2,homework:course.length*2,
      review:courseLessons.reduce((sum,lesson) => sum + (lesson.phaseBindings?.review?.requested ?? 5),0)};
    const questionTotals = Object.fromEntries(phases.map(phase => {
      const bound = new Set(byPhase(phase)).size;
      return [phase,{requested:requested[phase],bound,missing:Math.max(0,requested[phase]-bound)}];
    }));
    questionTotals.total = Object.fromEntries(['requested','bound','missing'].map(key =>
      [key,phases.reduce((sum,phase) => sum + questionTotals[phase][key],0)]));
    const prerequisiteRows = [...new Map(courseLessons.flatMap(lesson => (lesson.prerequisites || []).map(row => [row.nodeId,row]))).values()];
    const prerequisiteMinutes = prerequisiteRows.reduce((sum,row) => sum + Number(row.minutes || 0),0);
    const autonomousFoundationMinutes = prerequisiteRows.reduce((sum,row) => sum + Math.max(0,Number(row.minutes || 0)-Number(row.guidedMinutes || 0)),0);
    const mocks = courseLessons.flatMap(lesson => lesson.stageMock ? [lesson.stageMock] : []);
    const actualMockMinutes = mocks.reduce((sum,row) => sum + Number(row.minutes || 0),0);
    let requiredMinutes = course.reduce((sum,task) => sum + Number(task.minutes || 0),0) + autonomousFoundationMinutes + actualMockMinutes;
    let allocation = Object.fromEntries(['faceToFaceMinutes','soloMinutes','closedBookMinutes'].map(key =>
      [key,course.reduce((sum,task) => sum + Number(task.allocation?.[key] || 0),0)]));
    allocation.soloMinutes += actualMockMinutes;
    allocation.closedBookMinutes += autonomousFoundationMinutes;
    const weighted = hasFaceToFaceWeight(previous);
    let timeLessonCount = Math.ceil(requiredMinutes * .30 / 120);
    if (previous.chineseTrack) {
      timeLessonCount = courseLessons.length;
      const sections = days.flatMap(day=>(day.dailyPasses || []).filter(pass=>pass.subjectKey===previous.subjectKey).flatMap(pass=>pass.sections || []));
      allocation = {faceToFaceMinutes:courseLessons.reduce((total,lesson)=>total+Number(lesson.minutes || 120),0),
        soloMinutes:sections.filter(section=>section.questionIds).reduce((total,section)=>total+section.minutes,0),
        closedBookMinutes:sections.filter(section=>section.itemIds).reduce((total,section)=>total+section.minutes,0)};
      requiredMinutes=Object.values(allocation).reduce((total,minutes)=>total+minutes,0);
    } else if (weighted) {
      // The tasks still carry their original independent study budget.
      timeLessonCount = estimateFaceToFaceLessons(requiredMinutes,previous.faceToFaceWeight,previous.foundationCoefficient);
      allocation.faceToFaceMinutes = courseLessons.reduce((total,lesson) => total + Number(lesson.minutes || 120),0);
      requiredMinutes = allocation.faceToFaceMinutes + allocation.soloMinutes + allocation.closedBookMinutes;
    }
    const baseMinutes = course.length*Number(previous.baseTopicMinutes || 90);
    const frictionMinutes = Math.ceil(baseMinutes*Number(previous.friction || 1));
    return { ...previous,targetScore:targets.get(previous.subjectKey) ?? previous.targetScore,baseMinutes,frictionMinutes,
      ...(previous.chineseTrack ? {chineseTrack:{...previous.chineseTrack,lessonCount:courseLessons.length}}:{}),
      mockMinutes:original.version >= 2 ? actualMockMinutes : Math.max(0,requiredMinutes-frictionMinutes),
      ...(original.version >= 2 ? { mockCount:mocks.length, prerequisites:prerequisiteRows, prerequisiteMinutes, autonomousFoundationMinutes } : {}),
      requiredMinutes,requiredDailyMinutes:dates.length ? Math.ceil(requiredMinutes/dates.length) : null,
      allocation,lessonCount:courseLessons.length,timeLessonCount,coverageAdjustment:courseLessons.length-timeLessonCount,
      netNodes:course.length,requiredNodeIds:course.map(task => task.nodeId),questionTotals };
  });
  const requiredMinutes = courseSummaries.reduce((sum,course) => sum+course.requiredMinutes,0);
  const timeLessonCount = deliveryTimeLessonCount(courseSummaries);
  const allocation = Object.fromEntries(['faceToFaceMinutes','soloMinutes','closedBookMinutes'].map(key =>
    [key,courseSummaries.reduce((sum,course) => sum+course.allocation[key],0)]));
  return { ...original,subjectSummaries:courseSummaries,lessons,dailySchedule:days,lessonCount:lessons.length,
    effectiveDays:dates.length,requiredMinutes,requiredDailyMinutes:dates.length ? Math.ceil(requiredMinutes/dates.length) : null,
    availableMinutes:dates.length*original.dailyLimit,physicalRequiredMinutes,
    physicalRequiredDailyMinutes:dates.length ? Math.ceil(physicalRequiredMinutes/dates.length) : null,
    allocation,timeLessonCount,coverageAdjustment:lessons.length-timeLessonCount,workloadWarnings:[] };
}

function reflowDeliveryChoice({main,lanes,tasks,reserved,entries,siblingEntries,today,choice}) {
  const delivery = deliveryForReader(entries,true);
  const dates = countDays(today,main.examDate,main.studyMode);
  if (!dates.length) fail(409,'delivery_dates_exhausted','考试前已没有可重新安排的学习日。');
  const reduced = choice === 'lower' ? scheduleLower(main,lanes,tasks,reserved,today) : null;
  if (reduced?.unchanged) return reduced;
  const selected = (reduced?.tasks || tasks).map(task => ({ ...task,
    catchup:choice === 'catchup' && task.status === 'overdue',
    status:task.status === 'overdue' ? 'pending' : task.status }));
  const active = new Set(selected.filter(task => task.status !== gray).map(task => task.nodeId));
  const activeIds = new Set(selected.map(task => task.taskId));
  const keptLessons = delivery.lessons.flatMap(lesson => {
    if (lesson.status === 'done') return [lesson];
    const topics = (lesson.topics || []).filter(topic => active.has(topic.nodeId));
    if (!topics.some(topic => !topic.revisit)) return [];
    const phaseQuestions = (lesson.phaseQuestions || []).filter(item => active.has(item.nodeId));
    const phaseBindings = Object.fromEntries(Object.entries(lesson.phaseBindings || {}).map(([phase,previous]) => {
      const questionIds = phaseQuestions.filter(item => item.phase === phase).map(item => item.qId);
      const core = topics.filter(topic => !topic.revisit).length;
      const requested = {mother:core,acceptance:core*2,homework:core*2}[phase] ?? previous.requested;
      return [phase,{...previous,requested,bound:questionIds.length,missing:Math.max(0,requested-questionIds.length),questionIds}];
    }));
    const reviewIds = new Set(phaseBindings.review?.questionIds || []);
    return [{ ...lesson,topics,nodeIds:[...new Set(topics.map(topic => topic.nodeId))],
      ...(lesson.stageMock ? {stageMock:{...lesson.stageMock,questionIds:lesson.stageMock.questionIds.filter(id => reviewIds.has(id))}} : {}),
      phaseQuestions,phaseBindings,
      catchup:choice === 'catchup' && lesson.date < today }];
  });
  const siblingLessons = siblingEntries.flatMap(entry => entry.lessons);
  const siblingIds = new Set(siblingLessons.map(lesson => lesson.lessonId));
  const dailyPasses=[...delivery.dailySchedule,...siblingEntries.flatMap(entry=>entry.days)]
    .flatMap(day=>day.dailyPasses || []);
  const scheduled = assembleDeliverySchedule({tasks:[...selected,...reserved],lessons:[...keptLessons,...siblingLessons],
    studyDates:dates,dailyLimit:delivery.dailyLimit,dailyPasses});
  if (!scheduled.feasible) {
    if (choice === 'catchup') fail(409,'catchup_capacity_insufficient','剩余学习日无法完整安排面授、巩固和次日反刍，请选择降低目标。');
    const completed = selected.map(task => task.status === 'done' ? task : { ...task,status:gray,catchup:false,grayReason:'剩余有效课时不足' });
    const taught = keptLessons.filter(lesson => lesson.status === 'done');
    return { tasks:completed,catchupDays:[],targets:new Map(lanes.map(lane => [lane.subject,
      Math.min(lane.targetScore,lane.progress.actual.estimatedScore)])),
      delivery:rebuildDeliverySummary(delivery,completed,taught,fulfilledDeliveryDays(delivery.dailySchedule,today),dates,0) };
  }
  const nextTasks = scheduled.tasks.filter(task => activeIds.has(task.taskId));
  const lessons = scheduled.lessons.filter(lesson => !siblingIds.has(lesson.lessonId));
  const caught = nextTasks.filter(task => task.catchup);
  const movedLessons = lessons.filter(lesson => lesson.catchup && lesson.status !== 'done');
  const catchupDays = [...new Set([...caught.map(task => task.plannedDate),...movedLessons.map(lesson => lesson.date)])].sort();
  if (choice === 'catchup' && catchupDays.some(day => !day || day > dates[Math.min(9,dates.length-1)])) {
    fail(409,'catchup_window_insufficient','未来 10 个有效学习日无法容纳补排，请选择降低目标。');
  }
  const days = [...fulfilledDeliveryDays(delivery.dailySchedule,today),...scheduled.dailySchedule];
  return {tasks:nextTasks,targets:reduced?.targets || new Map(),catchupDays,
    delivery:rebuildDeliverySummary(delivery,nextTasks,lessons,days,dates,scheduled.physicalRequiredMinutes,reduced?.targets)};
}

export async function adjustDynamicStudyPlan(db, { userId, body = {}, allowedSubjects, now = Date.now() } = {}) {
  if (!userId) fail(401,'login_required','请登录后调整学习计划。');
  const stage = stageFor(body.stage);
  if (!stage) fail(400,'invalid_stage','请选择有效的初中或高中学段。');
  const scope = normalizeSubject(body.subject || body.subjectKey);
  const choice = body.choice;
  if (!['catchup','lower'].includes(choice)) fail(400,'invalid_adjustment','请选择补进度或调低目标。');
  if (scope !== 'total' && Array.isArray(allowedSubjects) && !allowedSubjects.includes(scope)) {
    fail(403,'subject_not_bound','请在已绑定的学科范围内调整计划。');
  }
  const rows = await currentRows(db,userId,{stage,subjectKeys:allowedSubjects});
  const planId = String(body.planId || '').trim();
  const scopeRows = rowsForPlan(rows,scope,planId);
  if (!scopeRows.length) fail(404,'plan_not_found','未找到需要调整的当前学习计划。');
  if (scopeRows.some(row => Number(body.expectedRevisions?.[row.subject] ?? body.expectedRevision) !== Number(row.revision))) {
    fail(409,'plan_revision_conflict','学习计划已在其他操作中更新，请重新读取后再提交。');
  }
  const today = dateAt(now);
  const loaded = await readPlans(db,userId,rows,today);
  const subjects = new Set(scopeRows.map(row => row.subject));
  const lanes = loaded.lanes.filter(lane => subjects.has(lane.subject));
  const tasks = loaded.tasks.filter(task => subjects.has(task.subjectKey));
  const deliveryEntries = lanes.map(lane=>loaded.deliveryBySubject.get(lane.subject)).filter(Boolean);
  const main = lanes.length === 1 ? lanes[0] : overallPlan(lanes,tasks,today,deliveryEntries);
  if (!main.progress.needsAttention && !lanes.some(lane => lane.progress.needsAttention)) {
    fail(409,'lag_already_recovered','当前进度已恢复，无需再执行补排或降目标。');
  }
  const dependencies = siblingRows(rows,scopeRows);
  const reservedSubjects = new Set(dependencies.map(row => row.subject));
  const reserved = loaded.tasks.filter(task => task.status !== gray && reservedSubjects.has(task.subjectKey))
    .map(task => ({ ...task, status: 'reserved' }));
  const next = deliveryEntries.length ? reflowDeliveryChoice({main,lanes,tasks,reserved,entries:deliveryEntries,
    siblingEntries:dependencies.map(row=>loaded.deliveryBySubject.get(row.subject)).filter(Boolean),today,choice})
    : choice === 'catchup' ? scheduleCatchup(main,tasks,reserved,today) : scheduleLower(main,lanes,tasks,reserved,today);
  if (next.unchanged) {
    return { ...await getDynamicStudyPlan(db,{userId,stage,subject:scope,allowedSubjects,now}),
      unchanged:true, message:'最近 7 天的真实练习效率仍支持当前目标，本次保留目标与排期。' };
  }
  await writePlanBatch(db,userId,adjustmentRecords(scopeRows,loaded,next,choice,today),dependencies);
  return getDynamicStudyPlan(db,{userId,stage,subject:scope,allowedSubjects,now});
}

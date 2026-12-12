import { findManualNodeById } from './manual-catalog.mjs';

function timeOf(value) {
  if (typeof value !== 'string') return Number(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return Date.parse(value + 'T00:00:00+08:00');
  return Date.parse(value.includes(' ') ? value.replace(' ', 'T') + 'Z' : value);
}

function readOptional(db, table, statement, args, mode) {
  return db.prepare(statement).bind(...args)[mode]().catch(error => {
    if (String(error.message).includes('no such table: ' + table)) return null;
    throw error;
  });
}

function usableContact(row) {
  if (!row?.attribution_tag?.trim()) return null;
  try {
    const url = new URL(row.consultation_url);
    return url.protocol === 'https:' && !url.username && !url.password ? { url: url.href } : null;
  } catch { return null; }
}

export async function buildParentWeeklyGains(db, { userId, stage, progress, subjects, lanes, now, today, since, includeAdvisor = true }) {
  const subjectKeys = subjects.map(subject => subject.key);
  const allowed = new Set(subjectKeys);
  const skipped = new Set(lanes.flatMap(lane => lane.strategicSkipNodeIds || []));
  const startAt = since?Date.parse(since+'T00:00:00+08:00'):Date.parse(today+'T00:00:00+08:00')-6*86400000;
  if(since) now=Math.min(now,Date.parse(today+'T23:59:59.999+08:00'));
  const startDate = new Date(startAt + 8 * 3600000).toISOString().slice(0, 10);
  const args = [userId, stage === 'art_culture' ? 'senior' : stage, JSON.stringify(subjectKeys)];
  const [closures, contact] = await Promise.all([
    readOptional(db, 'teacher_lesson_closures', `SELECT comment,subject_key,recorded_at,outcomes_json FROM teacher_lesson_closures
      WHERE student_id=? AND stage=? AND subject_key IN (SELECT value FROM json_each(?))
        AND recorded_at<=? AND (recorded_at>=? OR closure_id=(
          SELECT latest.closure_id FROM teacher_lesson_closures latest WHERE latest.student_id=teacher_lesson_closures.student_id
            AND latest.stage=teacher_lesson_closures.stage AND latest.subject_key IN (SELECT value FROM json_each(?)) AND latest.recorded_at<=?
          ORDER BY latest.recorded_at DESC,latest.rowid DESC LIMIT 1))
      ORDER BY recorded_at DESC,rowid DESC`, [...args, new Date(now).toISOString(), new Date(startAt).toISOString(), args[2], new Date(now).toISOString()], 'all'),
    includeAdvisor ? readOptional(db, 'student_advisor_contacts', `SELECT attribution_tag,consultation_url FROM student_advisor_contacts WHERE student_id=?`,
      [userId], 'first') : null
  ]);
  const entered = closures?.results || [];
  const outcomes = new Map();
  for (const row of entered) {
    if (timeOf(row.recorded_at) < startAt) continue;
    for (const item of JSON.parse(row.outcomes_json)) {
      if (!outcomes.has(item.nodeId) && item.beforeLight !== item.nextLight) {
        outcomes.set(item.nodeId, { ...item, at: row.recorded_at });
      }
    }
  }
  const weights = new Map();
  for (const lane of lanes) {
    for (const item of lane.tasks || []) {
      const weight = Number(item.scoreGain);
      if (item.nodeId && weight > 0) weights.set(item.nodeId, Math.max(weights.get(item.nodeId) || 0, weight));
    }
  }
  const within = value => {
    const time = timeOf(value);
    return time >= startAt && time <= timeOf(now);
  };
  const counts = { red: 0, yellow: 0, green: 0 };
  let clearedRedCount = 0;
  let estimatedPoints = 0;
  for (const node of progress) {
    if (!allowed.has(node.subjectKey) || node.strategicLocked || skipped.has(node.nodeId)) continue;
    const lights = node.changes || [];
    const recorded = outcomes.get(node.nodeId);
    if (node.after === 'red') {
      counts.red++;
      continue;
    }
    if (!['yellow','green'].includes(node.after)) continue;
    const improved = (recorded?.nextLight === node.after && within(recorded.at))
      || lights.some(change => change.beforeLight !== node.after && change.afterLight === node.after && within(change.date))
      || (node.before !== node.after && within(node.transitionAt));
    if (!improved) continue;
    counts[node.after]++;
    if (recorded?.beforeLight === 'red' || (node.before === 'red' && within(node.transitionAt))
      || lights.some(change => change.beforeLight === 'red' && ['yellow','green'].includes(change.afterLight) && within(change.date))) clearedRedCount++;
    const difficulty = findManualNodeById(node.nodeId)?.difficultyTag;
    const weight = weights.get(node.nodeId) || recorded?.scoreGain || ({ 中等: 2, 扩展: 2, 培优: 3 }[difficulty] ?? 1);
    estimatedPoints += weight * (node.after === 'green' ? 1 : .5);
  }
  estimatedPoints = Math.round(estimatedPoints * 10) / 10;
  const totalGreen = subjects.reduce((sum, row) => sum + row.counts.green, 0);
  const totalEffective = subjects.reduce((sum, row) => sum + row.effectiveNodes, 0);
  const latest = entered[0];
  const latestComment = latest ? { text: latest.comment, subject: subjects.find(item => item.key === latest.subject_key)?.label,
    recordedAt: latest.recorded_at } : null;
  return {
    since: startDate, through: today, greenCount: counts.green, yellowCount: counts.yellow,
    remainingRedCount: counts.red, clearedRedCount, estimatedPoints,
    cumulativeGreenPercent: totalEffective ? Math.round(100 * totalGreen / totalEffective) : 0,
    summary: (counts.green || counts.yellow
      ? `${since?'本周':'近 7 天'}，孩子有 ${counts.green} 个考点达到绿灯标准，另有 ${counts.yellow} 个课堂已懂、还要练熟。按考点分值估算，约有 +${estimatedPoints} 分的提升空间。`
      : (since?'本周':'近 7 天')+'还没有新增过关或待练考点。')
      + (counts.red ? ` 下周优先补齐剩余 ${counts.red} 个红灯考点。` : ' 下周可以集中巩固已经学会的题型。'),
    latestComment, advisor: usableContact(contact)
  };
}

// Zero-conflict drop-in ES module for Codex (`junior-learning-platform/public/`)
// Strictly calls only parent-allowed summary endpoints and strips any prohibited private fields defensively.
// Compatible with ctx: { main, user, studentId, api, el, h, card, row, btn, notice, exportsFor, notify, heading, empty }

const FORBIDDEN_PARENT_KEYS = new Set([
  'feedback',
  'workText',
  'answers',
  'correctOption',
  'rationale',
  'teacherNote',
  'attachment',
  'ocrRunId'
]);

export function sanitizeParentArchiveData(payload) {
  if (Array.isArray(payload)) {
    return payload.map(sanitizeParentArchiveData);
  }
  if (!payload || typeof payload !== 'object') {
    return payload;
  }
  const clean = {};
  for (const [k, v] of Object.entries(payload)) {
    if (FORBIDDEN_PARENT_KEYS.has(k)) continue;
    clean[k] = sanitizeParentArchiveData(v);
  }
  return clean;
}

export function describeParentComparability(growth) {
  const comparisons = Array.isArray(growth && growth.comparisons) ? growth.comparisons : [];
  if (comparisons.length === 0) {
    return {
      comparable: false,
      message: '暂无同范围可比复测，不展示虚构进步幅度。'
    };
  }
  return {
    comparable: true,
    message: `共有 ${comparisons.length} 组同学习包范围诊断与复测真实对比记录。`
  };
}

export async function renderParentArchiveWorkspace(ctx) {
  const {
    main,
    user,
    studentId,
    api,
    h,
    card,
    row,
    notice,
    exportsFor,
    heading,
    empty
  } = ctx;

  if (!user || user.role !== 'parent') {
    main.replaceChildren(card([notice ? notice('仅绑定家长可查看授权成长摘要档案。', true) : h('p', {}, 'Forbidden')]));
    return;
  }

  if (!studentId) {
    main.replaceChildren(card([
      heading ? heading('家长授权档案（只读）') : h('h2', {}, '家长授权档案（只读）'),
      empty ? empty('当前家长账号尚未关联任何学生。') : h('p', {}, '暂无关联学生')
    ]));
    return;
  }

  // Strictly only invoke parent-permitted endpoints
  const [rawGrowth, rawPaperSummaries, rawHomeworkSummaries] = await Promise.all([
    api(`/students/${encodeURIComponent(studentId)}/growth?summary=true`),
    api(`/students/${encodeURIComponent(studentId)}/paper-summaries`),
    api(`/students/${encodeURIComponent(studentId)}/homework-summaries`)
  ]);

  const growth = sanitizeParentArchiveData(rawGrowth || {});
  const paperSummaries = sanitizeParentArchiveData(rawPaperSummaries || []);
  const homeworkSummaries = sanitizeParentArchiveData(rawHomeworkSummaries || []);
  const cmpInfo = describeParentComparability(growth);

  const headerCard = card([
    heading ? heading('家长授权成长与摘要档案（只读）') : h('h2', {}, '家长授权成长与摘要档案（只读）'),
    h('p', {}, '受权限隔离约束：仅展示成长趋势摘要、教师公开家长寄语（familySummary）与已确认线下纸卷/能力观察汇总；学生作答文本、原图、试题答案及教师私密反馈严格隐藏。'),
    exportsFor
      ? exportsFor([
          { kind: 'growth', studentId, label: '导出成长档案 A4' },
          { kind: 'homework-summaries', studentId, label: '导出作业家长摘要 A4' },
          { kind: 'paper-summaries', studentId, label: '导出线下辅导摘要 A4' },
          { kind: 'roster', label: '导出可访问学生名单 A4' }
        ])
      : h('div')
  ]);

  const topicEvidence = Array.isArray(growth.topicEvidence) ? growth.topicEvidence : [];
  const topicCard = card([
    h('h3', {}, '已测评知识点掌握情况（未测不补零）'),
    h('p', {}, cmpInfo.message),
    topicEvidence.length === 0
      ? (empty ? empty('暂无已测评知识点数据。') : h('p', {}, '暂无已测评知识点数据。'))
      : h('div', {}, topicEvidence.map((t) => row([
          h('strong', {}, `${t.title || t.knowledgeId}（${t.phase}）：`),
          h('span', {}, `${t.correct}/${t.answered} (${t.answered > 0 ? Math.round((t.correct * 100) / t.answered) : 0}%)`)
        ])))
  ]);

  const hwCard = card([
    h('h3', {}, '独立作业授权摘要（仅展示公开 familySummary）'),
    homeworkSummaries.length === 0
      ? (empty ? empty('暂无作业摘要记录。') : h('p', {}, '暂无作业摘要记录。'))
      : h('div', {}, homeworkSummaries.map((hw) => row([
          h('strong', {}, `${hw.title} [${hw.status}]`),
          h('p', {}, hw.score ? `得分：${hw.score.earned}/${hw.score.max} (${hw.score.percent}%)` : '待批改或未提交'),
          h('p', {}, `家长寄语：${hw.familySummary || '暂无公开家长寄语'}`)
        ])))
  ]);

  const paperCard = card([
    h('h3', {}, '线下辅导已确认摘要'),
    paperSummaries.length === 0
      ? (empty ? empty('暂无已确认线下记录摘要。') : h('p', {}, '暂无已确认线下记录摘要。'))
      : h('div', {}, paperSummaries.map((ps) => {
          const scoreLine = ps.kind === 'ability_observation'
            ? `能力观察 0–3 分布：${(ps.observationCounts || []).map((c) => `${c.level}级=${c.count}`).join(' / ') || '无'}`
            : (ps.score ? `纸卷得分：${ps.score.earned}/${ps.score.max} (${ps.score.percent}%)` : '—');
          return row([
            h('strong', {}, `${ps.title} [${ps.kind}]`),
            h('p', {}, scoreLine)
          ]);
        }))
  ]);

  main.replaceChildren(headerCard, topicCard, hwCard, paperCard);
}

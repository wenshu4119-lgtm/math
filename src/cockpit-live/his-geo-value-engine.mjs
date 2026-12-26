// Pure deterministic History & Geography dual-axis value_score engine.
// Zero DB writes, zero side effects, zero fake formal scores.
// Unified formula:
//   value_score = round(((max_points_c / 100) * effective_chance / est_minutes) * STAGE_WEIGHT[stage_rank] * 10, 2)

export const VALUE_ENGINE_VERSION = 'his-geo-value-v1';
export const STAGE_WEIGHT = Object.freeze({ 1: 1.30, 2: 1.10, 3: 0.92 });
export const FORMULA_LABEL = '最值分 = (分值 × 得分把握 / 预计用时) × 顺位权重 × 10';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const HIS_GEO_CATALOG = Object.freeze({
  hist: Object.freeze({
    subject: 'hist',
    label: '历史',
    max_score_c: 10000,
    axes: Object.freeze({
      primary: Object.freeze({
        key: 'period',
        label: '时空轴',
        values: Object.freeze([
          { key: 'ancient', label: '中国古代' },
          { key: 'modern', label: '中国近代' },
          { key: 'contemporary', label: '中国现代' },
          { key: 'world', label: '世界史' },
        ]),
      }),
      target: Object.freeze({
        key: 'target_axis',
        label: '靶点轴',
        values: Object.freeze([
          { key: 'timeline_qualifier', label: '时空定位' },
          { key: 'material_extract', label: '史料提取' },
          { key: 'essay_skeleton', label: '小论文骨架' },
        ]),
      }),
    }),
    stages: Object.freeze([
      Object.freeze({
        rank: 1,
        stage_key: 'timeline_qualifier',
        action_title: '时间轴与限定词判别',
        axis2: '时空定位',
        axis2_label: '时空定位',
        recommended_step: 0,
        leverage_note: '选择题 45 分占比最高且单点耗时最短（14–16 分钟），先锁死时代错位与转折限定词杠杆最大。',
      }),
      Object.freeze({
        rank: 2,
        stage_key: 'material_extract',
        action_title: '材料信息提取',
        axis2: 'material_extract',
        axis2_label: '史料提取',
        recommended_step: 2,
        leverage_note: '材料题 43 分靠按设问分层提取与同维对照拿保底分，单位时间提分稳健。',
      }),
      Object.freeze({
        rank: 3,
        stage_key: 'essay_skeleton',
        action_title: '小论文四段式提纲',
        axis2: 'essay_skeleton',
        axis2_label: '小论文骨架',
        recommended_step: 2,
        leverage_note: '小论文 12 分重在“论题—史实—解释—回扣”骨架成稿，单次耗时最长，排在最后兜底提分。',
      }),
    ]),
    targets: Object.freeze([
      {
        target_id: 'hist_t1', skill_index: 0, name: '时空定位与时代辨析', group: '选择题',
        max_points_c: 1500, axis1: ['ancient', 'modern', 'world'], axis2: 'timeline_qualifier',
        stage_rank: 1, base_chance: 0.85, est_minutes: 14, hint: '排除时代错位',
        clearing_action: '先定公元前后与世纪段，再划阶段特征',
        mistake_keys: ['recitation', 'practice', 'weekly'],
      },
      {
        target_id: 'hist_t2', skill_index: 1, name: '史料主旨与限定词', group: '选择题',
        max_points_c: 1500, axis1: ['modern', 'contemporary'], axis2: 'timeline_qualifier',
        stage_rank: 1, base_chance: 0.82, est_minutes: 15, hint: '圈出转折与限定',
        clearing_action: '圈转折词“但/然而”与主体范围限定',
        mistake_keys: ['practice', 'weekly'],
      },
      {
        target_id: 'hist_t3', skill_index: 2, name: '历史概念与因果逻辑', group: '选择题',
        max_points_c: 1500, axis1: ['world', 'ancient'], axis2: 'timeline_qualifier',
        stage_rank: 1, base_chance: 0.78, est_minutes: 16, hint: '区分先后与因果',
        clearing_action: '核对制度/概念边界，区分时间先后与直接因果',
        mistake_keys: ['recitation', 'weekly'],
      },
      {
        target_id: 'hist_t4', skill_index: 3, name: '概括材料与提取信息', group: '材料题',
        max_points_c: 1400, axis1: ['contemporary', 'modern'], axis2: 'material_extract',
        stage_rank: 2, base_chance: 0.74, est_minutes: 20, hint: '按设问整理关键词',
        clearing_action: '按标点分句抽主干，设问词对应材料行号',
        mistake_keys: ['practice', 'weekly'],
      },
      {
        target_id: 'hist_t5', skill_index: 4, name: '变化、对比与特点', group: '材料题',
        max_points_c: 1500, axis1: ['ancient', 'modern'], axis2: 'material_extract',
        stage_rank: 2, base_chance: 0.72, est_minutes: 20, hint: '建立同维度对照',
        clearing_action: '写清“由……到……”同维度变化并配双时期证据',
        mistake_keys: ['practice', 'weekly'],
      },
      {
        target_id: 'hist_t6', skill_index: 5, name: '原因、背景与影响', group: '材料题',
        max_points_c: 1400, axis1: ['world', 'modern'], axis2: 'material_extract',
        stage_rank: 2, base_chance: 0.68, est_minutes: 22, hint: '兼顾背景和变化',
        clearing_action: '政治/经济/思想三维拆分，避免单点复述',
        mistake_keys: ['weekly'],
      },
      {
        target_id: 'hist_t7', skill_index: 6, name: '观点提炼与史论结合', group: '小论文',
        max_points_c: 1200, axis1: ['modern', 'world'], axis2: 'essay_skeleton',
        stage_rank: 3, base_chance: 0.58, est_minutes: 28, hint: '以史实支撑论点',
        clearing_action: '按四段式列提纲：论题 → 史实与时代 → 证据解释 → 回扣',
        mistake_keys: ['weekly'],
      },
    ]),
    micro_cards: Object.freeze([
      {
        card_id: 'hist_mc_timeline',
        kind: 'timeline',
        tag: '时间轴卡',
        title: '三节点先后速判（2 分钟）',
        est_minutes: 2,
        diagram: 'hist_timeline',
        prompt: '把“鸦片战争、辛亥革命、新中国成立”放进近代—现代时间轴，紧接在 1911 年之后的是哪一项？',
        options: ['鸦片战争（1840）', '辛亥革命（1911）', '新中国成立（1949）'],
        answer: 2,
        explain: '1840 鸦片战争开启近代，1911 辛亥革命推翻帝制，1949 新中国成立进入现代。',
      },
      {
        card_id: 'hist_mc_qualifier',
        kind: 'confusable',
        tag: '易混限定词',
        title: '“根本原因”与“直接原因”判别（2 分钟）',
        est_minutes: 2,
        diagram: null,
        prompt: '题干问某次改革的“直接推动因素”，应优先核对哪类线索？',
        options: ['长期演变的经济结构', '触发事件或紧邻危机', '几百年后的历史影响'],
        answer: 1,
        explain: '直接原因看紧邻的导火索/危机；根本原因才回到生产力、经济基础与阶级矛盾。',
      },
      {
        card_id: 'hist_mc_essay',
        kind: 'confusable',
        tag: '四段式微卡',
        title: '小论文论题自检（3 分钟）',
        est_minutes: 3,
        diagram: null,
        prompt: '下列哪一句更符合可论证的“论题”要求？',
        options: ['近代铁路', '近代交通革新推动区域市场一体化', '我认为铁路很好'],
        answer: 1,
        explain: '论题需要“主语 + 方向 + 影响”的明确判断句，不能只写名词短语或空泛评价。',
      },
    ]),
  }),
  geo: Object.freeze({
    subject: 'geo',
    label: '地理',
    max_score_c: 10000,
    axes: Object.freeze({
      primary: Object.freeze({
        key: 'scene_type',
        label: '图景/题型轴',
        values: Object.freeze([
          { key: 'contour_map', label: '等高线' },
          { key: 'process_chain', label: '过程链' },
          { key: 'comprehensive', label: '综合题' },
        ]),
      }),
      target: Object.freeze({
        key: 'target_axis',
        label: '靶点轴',
        values: Object.freeze([
          { key: 'map_quant', label: '读图定量' },
          { key: 'attribution_loop', label: '归因闭环' },
        ]),
      }),
    }),
    stages: Object.freeze([
      Object.freeze({
        rank: 1,
        stage_key: 'map_quant',
        action_title: '读图/比例尺/坡度判读',
        axis2: 'map_quant',
        axis2_label: '读图定量',
        recommended_step: 0,
        leverage_note: '图表直读与时空分布共 24 分，抓紧图例、单位、等高距和疏密判读，用时最短、拿分最稳。',
      }),
      Object.freeze({
        rank: 2,
        stage_key: 'causal_chain',
        action_title: '过程链因果卡',
        axis2: 'attribution_loop',
        axis2_label: '归因闭环',
        recommended_step: 2,
        leverage_note: '自然机理、人文区位与过程演变合计 40 分，按“起因 → 过程 → 结果”补齐缺环可显著抬升得分率。',
      }),
      Object.freeze({
        rank: 3,
        stage_key: 'error_attribution',
        action_title: '失分归因回挂错题',
        axis2: 'attribution_loop',
        axis2_label: '归因闭环',
        recommended_step: 3,
        leverage_note: '评价、措施与生态安全共 36 分，结合错题回挂图例误读、过程缺环与术语不准，完成闭环消灯。',
      }),
    ]),
    targets: Object.freeze([
      {
        target_id: 'geo_t1', skill_index: 0, name: '图表直读与定量判读', group: '选择题',
        max_points_c: 1200, axis1: ['contour_map'], axis2: 'map_quant',
        stage_rank: 1, base_chance: 0.86, est_minutes: 12, hint: '图例、单位与变化率',
        clearing_action: '先读图名/方向/比例尺/等高距，再比较疏密与坡度',
        mistake_keys: ['recitation', 'practice', 'weekly'],
      },
      {
        target_id: 'geo_t5', skill_index: 4, name: '特征描述与时空分布', group: '综合题',
        max_points_c: 1200, axis1: ['contour_map', 'comprehensive'], axis2: 'map_quant',
        stage_rank: 1, base_chance: 0.80, est_minutes: 14, hint: '方向、疏密与极值',
        clearing_action: '按“总—分”报方向、疏密、递变趋势和极值点',
        mistake_keys: ['practice', 'weekly'],
      },
      {
        target_id: 'geo_t6', skill_index: 5, name: '成因与过程演变', group: '综合题',
        max_points_c: 1600, axis1: ['process_chain', 'comprehensive'], axis2: 'attribution_loop',
        stage_rank: 2, base_chance: 0.72, est_minutes: 20, hint: '起因、过程与结果',
        clearing_action: '按因果箭头逐环写出：诱因 → 关键作用 → 最终地貌/现象',
        mistake_keys: ['practice', 'weekly'],
      },
      {
        target_id: 'geo_t2', skill_index: 1, name: '自然过程与地理机理', group: '选择题',
        max_points_c: 1200, axis1: ['process_chain'], axis2: 'attribution_loop',
        stage_rank: 2, base_chance: 0.74, est_minutes: 17, hint: '气候、水文与地貌',
        clearing_action: '用过程链因果卡核对水热、径流与侵蚀搬运顺序',
        mistake_keys: ['recitation', 'practice', 'weekly'],
      },
      {
        target_id: 'geo_t3', skill_index: 2, name: '人文区位与区域发展', group: '选择题',
        max_points_c: 1200, axis1: ['process_chain'], axis2: 'attribution_loop',
        stage_rank: 2, base_chance: 0.70, est_minutes: 18, hint: '农业、工业与交通',
        clearing_action: '拆分自然与人文区位因子，标注主导限制条件',
        mistake_keys: ['practice', 'weekly'],
      },
      {
        target_id: 'geo_t7', skill_index: 6, name: '区位评价与影响', group: '综合题',
        max_points_c: 1500, axis1: ['comprehensive'], axis2: 'attribution_loop',
        stage_rank: 3, base_chance: 0.60, est_minutes: 24, hint: '有利和不利条件',
        clearing_action: '分利弊双列并回挂错题本中的“漏答不利/生态影响”',
        mistake_keys: ['weekly'],
      },
      {
        target_id: 'geo_t8', skill_index: 7, name: '措施与可持续发展', group: '综合题',
        max_points_c: 1200, axis1: ['comprehensive'], axis2: 'attribution_loop',
        stage_rank: 3, base_chance: 0.58, est_minutes: 24, hint: '工程、管理与生态',
        clearing_action: '按工程/管理/生态三类对应问题逐项回挂',
        mistake_keys: ['weekly'],
      },
      {
        target_id: 'geo_t4', skill_index: 3, name: '资源、环境与生态安全', group: '选择题',
        max_points_c: 900, axis1: ['process_chain'], axis2: 'attribution_loop',
        stage_rank: 3, base_chance: 0.62, est_minutes: 20, hint: '湿地与流域安全',
        clearing_action: '核对“生态功能—破坏过程—治理术语”对应关系',
        mistake_keys: ['recitation', 'weekly'],
      },
    ]),
    micro_cards: Object.freeze([
      {
        card_id: 'geo_mc_contour',
        kind: 'single_map',
        tag: '单图卡',
        title: '等高线坡度与比例尺快读（2 分钟）',
        est_minutes: 2,
        diagram: 'geo_contour',
        prompt: '同一幅等高线图中等高距相等，比例尺不变时，东侧等高线比西侧更密集说明什么？',
        options: ['东侧坡度更陡', '西侧坡度更陡', '两侧高差一定不同'],
        answer: 0,
        explain: '等高距与比例尺相同，水平距离越短坡度越陡，故东侧更陡。',
      },
      {
        card_id: 'geo_mc_chain',
        kind: 'confusable',
        tag: '因果卡',
        title: '上游植被破坏后的河道响应（2 分钟）',
        est_minutes: 2,
        diagram: null,
        prompt: '下列哪一环节排在“含沙量增大”之前最合理？',
        options: ['下游泥沙淤积', '坡面水土流失加剧', '河床抬高'],
        answer: 1,
        explain: '完整链条为：植被减少 → 水土流失加剧 → 含沙量增大 → 下游淤积、河床抬高。',
      },
      {
        card_id: 'geo_mc_attr',
        kind: 'confusable',
        tag: '术语易混',
        title: '“径流量”与“流速”区分（2 分钟）',
        est_minutes: 2,
        diagram: null,
        prompt: '平原河道暴雨积水时，描述“水流缓慢”应使用哪一规范术语？',
        options: ['比降小、流速慢、排水不畅', '河谷下切剧烈', '径流量为零'],
        answer: 0,
        explain: '平原区落差（比降）小决定流速慢，降水集中时容易形成排水不畅与内涝。',
      },
    ]),
  }),
});

export function computeValueScore({ max_points_c, base_chance, est_minutes, stage_rank, matched_mistakes = 0 }) {
  const weight = STAGE_WEIGHT[stage_rank] ?? 1.0;
  const mistake_boost = Math.min(0.08, Math.max(0, matched_mistakes) * 0.04);
  const effective_chance = Number(clamp(base_chance + mistake_boost, 0.05, 0.95).toFixed(4));
  const points = max_points_c / 100;
  const value_score = Number((((points * effective_chance) / Math.max(1, est_minutes)) * weight * 10).toFixed(2));
  return {
    effective_chance,
    mistake_boost: Number(mistake_boost.toFixed(4)),
    priority_weight: weight,
    value_score,
  };
}

export function buildHisGeoValueEngine(subject, { target_c = null, cards = 0, practice = 0, mistakes = [] } = {}) {
  const def = HIS_GEO_CATALOG[subject];
  if (!def) return null;
  const safeMistakes = Array.isArray(mistakes) ? mistakes : [];
  const axis1Label = Object.fromEntries(def.axes.primary.values.map(v => [v.key, v.label]));
  const axis2Label = Object.fromEntries(def.axes.target.values.map(v => [v.key, v.label]));
  const stageMap = Object.fromEntries(def.stages.map(s => [s.rank, s]));

  const targets = def.targets.map(t => {
    const matched = safeMistakes.filter(m => t.mistake_keys.includes(m?.source)).length;
    const calc = computeValueScore({
      max_points_c: t.max_points_c,
      base_chance: t.base_chance,
      est_minutes: t.est_minutes,
      stage_rank: t.stage_rank,
      matched_mistakes: matched,
    });
    const st = stageMap[t.stage_rank];
    return {
      target_id: t.target_id,
      skill_index: t.skill_index,
      name: t.name,
      group: t.group,
      max_points_c: t.max_points_c,
      axis1: [...t.axis1],
      axis1_labels: t.axis1.map(k => axis1Label[k] || k),
      axis2: t.axis2,
      axis2_label: axis2Label[t.axis2] || t.axis2,
      stage_rank: t.stage_rank,
      stage_title: st.action_title,
      recommended_step: st.recommended_step,
      base_chance: t.base_chance,
      est_minutes: t.est_minutes,
      matched_mistakes: matched,
      hint: t.hint,
      clearing_action: t.clearing_action,
      ...calc,
    };
  }).sort((a, b) => b.value_score - a.value_score || a.stage_rank - b.stage_rank || a.skill_index - b.skill_index);

  const clearing_sequence = def.stages.map(st => {
    const members = targets.filter(t => t.stage_rank === st.rank);
    const total_points_c = members.reduce((s, t) => s + t.max_points_c, 0);
    return {
      rank: st.rank,
      stage_key: st.stage_key,
      action_title: st.action_title,
      axis2: st.axis2_label === '时空定位' ? 'timeline_qualifier' : st.axis2,
      axis2_label: st.axis2_label,
      recommended_step: st.recommended_step,
      total_points_c,
      top_value_score: members[0]?.value_score ?? 0,
      top_target_id: members[0]?.target_id ?? null,
      top_skill_index: members[0]?.skill_index ?? 0,
      target_ids: members.map(m => m.target_id),
      leverage_note: st.leverage_note,
    };
  });

  return {
    version: VALUE_ENGINE_VERSION,
    subject: def.subject,
    formula_label: FORMULA_LABEL,
    target_c: Number.isSafeInteger(target_c) ? target_c : null,
    cards: Number.isInteger(cards) ? cards : 0,
    practice: Number.isInteger(practice) ? practice : 0,
    axes: {
      primary: { key: def.axes.primary.key, label: def.axes.primary.label, values: def.axes.primary.values.map(v => ({ ...v })) },
      target: { key: def.axes.target.key, label: def.axes.target.label, values: def.axes.target.values.map(v => ({ ...v })) },
    },
    clearing_sequence,
    targets,
    micro_cards: def.micro_cards.map(c => ({ ...c, options: [...c.options] })),
    invariants: {
      practice_no_score_no_light: true,
      b03_raw_pending_only: true,
      read_only_ranking: true,
    },
  };
}

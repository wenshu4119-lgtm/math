// 艺考生五科核心必背合集 · 双版 Word (.docx) 同构排版引擎（完整背诵版 + 挖空默写版）
import { DocxDocument, sanitizeDocxFileName } from '../../docx-builder.mjs';

const SUBJECT_META = {
  cn: { label: '一、高中语文核心必背（180 条）', short: '语文', color: '991B1B', fill: '1B365D', range: '语文-001 ～ 语文-180' },
  en: { label: '二、高中英语核心必背（220 条 · 排除听力）', short: '英语', color: '1D4ED8', fill: '1E3A8A', range: '英语-001 ～ 英语-220' },
  hist: { label: '三、高中历史核心必背（160 条）', short: '历史', color: '92400E', fill: '78350F', range: '历史-001 ～ 历史-160' },
  politics: { label: '四、高中政治核心必背（160 条）', short: '政治', color: '9D174D', fill: '831843', range: '政治-001 ～ 政治-160' },
  geo: { label: '五、高中地理核心必背（150 条）', short: '地理', color: '065F46', fill: '0F766E', range: '地理-001 ～ 地理-150' }
};

const SUBJECT_ORDER = ['cn', 'en', 'hist', 'politics', 'geo'];

export function parseRichTokens(richText = '') {
  const str = String(richText || '');
  const parts = [];
  const re = /\*\*([^*]+)\*\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) {
      parts.push({ text: str.slice(last, m.index), bold: false });
    }
    parts.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < str.length) {
    parts.push({ text: str.slice(last), bold: false });
  }
  return parts.length ? parts : [{ text: str, bold: false }];
}

export function renderUnderscoreForToken(token = '') {
  const len = Array.from(String(token || '')).length;
  const slots = Math.max(6, Math.min(20, Math.round(len * 1.15)));
  return '_'.repeat(slots);
}

export function renderBlankText(richText = '') {
  return String(richText || '').replace(/\*\*([^*]+)\*\*/g, (_, inner) => renderUnderscoreForToken(inner));
}

export function stripMarkdownStars(richText = '') {
  return String(richText || '').replace(/\*\*([^*]+)\*\*/g, '$1');
}

function buildContentRuns(item, edition, accentColor) {
  const headerPrefix = item.prompt && edition === 'blank'
    ? [{ text: `【默写提示】${item.prompt}\n`, bold: true, color: '475569', sizeHalfPt: 18 }]
    : [];
  const tokens = parseRichTokens(item.richText);
  if (edition === 'blank') {
    const runs = [
      ...headerPrefix,
      ...tokens.map(tok => (tok.bold
        ? { text: ` ${renderUnderscoreForToken(tok.text)} `, bold: true, color: '1E293B', sizeHalfPt: 21 }
        : { text: tok.text, bold: false, color: '1E293B', sizeHalfPt: 21 }))
    ];
    return runs;
  }

  return tokens.map(tok => (tok.bold
    ? { text: tok.text, bold: true, color: accentColor || 'B91C1C', sizeHalfPt: 21 }
    : { text: tok.text, bold: false, color: '1E293B', sizeHalfPt: 21 }));
}

export function buildArtCompendiumDocx(items = [], edition = 'full') {
  const isBlank = edition === 'blank';
  const docTitle = isBlank
    ? '《艺考生五科核心必背合集（挖空默写版）》'
    : '《艺考生五科核心必背合集（完整背诵版）》';
  const fileName = sanitizeDocxFileName(
    isBlank
      ? '艺考生五科核心必背合集（挖空默写版）.docx'
      : '艺考生五科核心必背合集（完整背诵版）.docx'
  );

  const pageHeaderText = isBlank
    ? '艺考生五科核心必背合集（挖空默写版） ｜ 日期：____月____日 ｜ 过关率：____% ｜ 老师/家长核验签字：____________'
    : '';

  const doc = new DocxDocument({ pageHeaderText });

  doc.addCoverBanner({
    kicker: '考点消灯｜湖北新高考艺考生文化课冲刺（420～480 分目标）· 自主提分规划与学习效果检测系统（mrxu.uk）',
    title: docTitle,
    metaLine: isBlank
      ? '与完整背诵版 870 条编号 1:1 严格对齐 ｜ 语文(180)+英语(220)+历史(160)+政治(160)+地理(150) ｜ 适用早读抽测与红笔变灯验收'
      : '涵盖语文、英语（不含听力）、历史、政治、地理五大核心科目 ｜ 共 870 条高频采分精华 ｜ 白底护眼可双面装订打印'
  });

  if (isBlank) {
    doc.addCallout('【挖空默写版 · 课堂/早读过关验收规范】', [
      '1. 本手册与《完整背诵版》条目编号（语文-001 ～ 地理-150）、模块目录、教材页码保持 100% 严格一一对应，背完即默。',
      '2. 每页右上角均设有【日期 / 过关率 / 老师或家长核验签字栏】；每条右侧附【[ ] 已过关  [ ] 需重背】勾选框。',
      '3. 未能准确写出下划线关键采分字眼或词性派生词的条目，请勾选“需重背”并由授课老师或家长红笔圈记，当日晚自习前完成复背变绿。'
    ], { fill: 'FFFBEB', borderColor: 'D97706', titleColor: '92400E' });
  } else {
    doc.addCallout('【完整背诵版 · 湖北新高考 420～480 分艺考冲刺使用指南】', [
      '1. 全书精选 870 条高频刚需采分条目：加粗彩字为高考阅卷直接踩分词、古诗文高危易错字、英语词性派生及材料大题关键词。',
      '2. 所有英语内容均已严格排除听力，仅保留完形/阅读/语法填空/应用文/续写救命词库与功能句块。',
      '3. 配套《挖空默写版》按编号 1:1 对应自测，适合艺考生全脱产早读、高中全脱产日清及周末单科爆破使用。'
    ], { fill: 'EFF6FF', borderColor: '1D4ED8', titleColor: '1E3A8A' });
  }

  // 统一五科目录总览（两版目录完全一致）
  doc.addHeading(1, '总目录（五科 870 条 · 双版 1:1 严格对齐索引）');
  const tocRows = SUBJECT_ORDER.map(sk => {
    const list = items.filter(it => it.subjectKey === sk);
    const meta = SUBJECT_META[sk];
    const mods = [...new Set(list.map(x => x.moduleTitle.replace(/（[^）]*）/g, '')))];
    return [
      meta.label,
      meta.range,
      `${list.length} 条`,
      mods.join(' / ')
    ];
  });
  doc.addTable({
    headers: ['学科与总目', '统一编号区间', '条目总数', '涵盖核心冲刺模块'],
    rows: tocRows,
    colWidthsPct: [28, 20, 12, 40],
    headerFill: '1B365D'
  });

  // 按五科、按模块分节输出
  for (let sIdx = 0; sIdx < SUBJECT_ORDER.length; sIdx += 1) {
    const sk = SUBJECT_ORDER[sIdx];
    const meta = SUBJECT_META[sk];
    const subjItems = items.filter(it => it.subjectKey === sk);
    if (!subjItems.length) continue;

    doc.addPageBreak();
    doc.addHeading(1, meta.label);
    if (isBlank) {
      doc.addParagraph('默写日期：____月____日    本科目抽测过关：____ / ' + subjItems.length + ' 条（____%）    授课老师/家长核验签字：____________', {
        bold: true,
        color: '334155',
        sizeHalfPt: 19,
        spaceAfter: 80
      });
    }

    const moduleKeys = [];
    for (const it of subjItems) {
      if (!moduleKeys.includes(it.moduleKey)) moduleKeys.push(it.moduleKey);
    }

    for (const mKey of moduleKeys) {
      const modItems = subjItems.filter(it => it.moduleKey === mKey);
      const modTitle = modItems[0].moduleTitle;
      doc.addHeading(2, modTitle);

      // 分批输出表格（每 45 条一个表），避免单个超大 <w:tbl> 导致 Word/WPS 渲染卡顿
      const CHUNK = 45;
      for (let i = 0; i < modItems.length; i += CHUNK) {
        const slice = modItems.slice(i, i + CHUNK);
        const rows = slice.map(it => {
          const col1 = {
            runs: [
              { text: `${it.code}\n`, bold: true, color: meta.color, sizeHalfPt: 19 },
              { text: `${it.title}\n`, bold: true, color: '0F172A', sizeHalfPt: 18 },
              { text: it.textbookRef, bold: false, color: '64748B', sizeHalfPt: 16 }
            ]
          };
          const col2 = {
            runs: buildContentRuns(it, edition, meta.color)
          };
          const col3 = isBlank
            ? {
                runs: [
                  { text: '[ ] 已过关\n[ ] 需重背\n', bold: true, color: '1E293B', sizeHalfPt: 18 },
                  { text: `提示：${stripMarkdownStars(it.memoryTip)}`, bold: false, color: '64748B', sizeHalfPt: 16 }
                ]
              }
            : {
                runs: parseRichTokens(it.memoryTip).map(tok => (tok.bold
                  ? { text: tok.text, bold: true, color: meta.color, sizeHalfPt: 18 }
                  : { text: tok.text, bold: false, color: '334155', sizeHalfPt: 18 }))
              };
          return [col1, col2, col3];
        });

        doc.addTable({
          headers: isBlank
            ? ['编号·标题·教材页码', '核心采分默写区（将完整版加粗要点默写于下划线处）', '过关验收勾选与助记']
            : ['编号·标题·教材页码', '核心必背精讲（加粗字眼即高考采分点/易错字/派生词）', '记忆口诀与避坑提示'],
          rows,
          colWidthsPct: [23, 55, 22],
          headerFill: meta.fill
        });
      }
    }
  }

  return {
    bytes: doc.toUint8Array(),
    fileName
  };
}

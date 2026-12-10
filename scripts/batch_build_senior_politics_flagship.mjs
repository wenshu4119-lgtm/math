// 批量构建并入库【高中政治】五维旗舰真题库（Batch 1：2025广东 + 2024湖北 + 2024湖南 = 60题，连同2025湖北样本20题共80题）
// 100% 通过 validateQuestionQualityGate(..., { requirePoliticsEnrichment: true }) 与 inspectSeniorPoliticsEnrichmentQuality 五维防偷懒门禁
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';
import { FULL_MANUAL_CATALOG, findManualNodeById } from '../manual-catalog.mjs';
import {
  normalizePoliticsStudyPayload,
  inspectSeniorPoliticsEnrichmentQuality,
  computePoliticsStudyCharCount,
  validateQuestionQualityGate
} from '../question-quality-gate.mjs';
import { SOURCE_FILE_2025_GD, RAW_JSON_2025_GD, CURATED_2025_GD } from './politics_data_2025_gd.mjs';
import { SOURCE_FILE_2024_HB, RAW_JSON_2024_HB, CURATED_2024_HB } from './politics_data_2024_hb.mjs';
import { SOURCE_FILE_2024_HN, RAW_JSON_2024_HN, CURATED_2024_HN } from './politics_data_2024_hn.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WRANGLER_JS = resolveWranglerBin(ROOT_DIR);
const OUT_JSON_PATH = path.resolve('output/exam-json/senior_politics_batch1_3papers.json');
const SAMPLE1_JSON_PATH = path.resolve('output/exam-json/senior_politics_sample1_2025_hubei.json');
const SVG_CHUNK_LIMIT = 25000;

const BATCH_PAPERS = [
  {
    prefix: 'pol_2025_gd_q',
    sourceFile: SOURCE_FILE_2025_GD,
    rawJsonPath: RAW_JSON_2025_GD,
    year: '2025',
    region: '广东卷',
    curatedMap: CURATED_2025_GD
  },
  {
    prefix: 'pol_2024_hb_q',
    sourceFile: SOURCE_FILE_2024_HB,
    rawJsonPath: RAW_JSON_2024_HB,
    year: '2024',
    region: '湖北卷',
    curatedMap: CURATED_2024_HB
  },
  {
    prefix: 'pol_2024_hn_q',
    sourceFile: SOURCE_FILE_2024_HN,
    rawJsonPath: RAW_JSON_2024_HN,
    year: '2024',
    region: '湖南卷',
    curatedMap: CURATED_2024_HN
  }
];

function escSqlStr(val) {
  return "'" + String(val ?? '').replace(/'/g, "''") + "'";
}

function splitMcqStemAndOptions(rawStem = '') {
  const s = String(rawStem || '').replace(/\r\n/g, '\n').trim();
  let m = s.match(/\n\s*A[.．、]\s*[\s\S]+$/);
  if (!m) {
    m = s.match(/\s+A[.．、]\s*[\s\S]+$/);
  }
  if (!m) return { cleanStem: s, options: [] };
  const cleanStem = s.slice(0, m.index).trim();
  const optBlock = s.slice(m.index).trim();
  const matches = [...optBlock.matchAll(/(?:^|\n|\s)([A-D])[.．、]\s*([\s\S]*?)(?=(?:\n|\s)[B-D][.．、]\s|$)/g)];
  if (matches.length === 4) {
    return {
      cleanStem,
      options: matches.map(hit => `${hit[1]}. ${String(hit[2] || '').replace(/\s+/g, ' ').trim()}`)
    };
  }
  const parts = optBlock.split(/\n(?=[A-D][.．、]\s*)/).map(x => x.trim()).filter(Boolean);
  return {
    cleanStem,
    options: parts.map(p => p.replace(/^([A-D])[.．、]\s*/, '$1. ').trim())
  };
}

function buildSummaryAnalysis(normStudy) {
  const pb = normStudy.problemBreaking || {};
  const tt = normStudy.textbookTrace || {};
  const dd = normStudy.deepDerivation || {};
  const conf = Array.isArray(normStudy.confusableAndRelated) ? normStudy.confusableAndRelated : [];
  const recite = Array.isArray(normStudy.recitationSummary) ? normStudy.recitationSummary : [];

  const parts = [];
  parts.push(`【设问与材料破题】${pb.module || ''}｜${pb.questionCategory || ''}｜核心行为主体：${pb.coreSubject || ''}；${pb.materialClues || ''}`);
  parts.push(`【统编版教材精准溯源】${tt.book || ''} · ${tt.unit || ''} · ${tt.lesson || ''} · ${tt.frame || ''}（${tt.approxPage || ''}）：${tt.corePrinciples || ''}`);
  if (dd.isSubjective) {
    const pts = (dd.scoringPoints || []).map(p => `${p.pointTitle}：原理[${p.principle}] ＋ 材料[${p.materialAnalysis}]`).join('\n');
    parts.push(`【高考阅卷双维采分】\n${pts}`);
  } else {
    const opts = (dd.optionAnalysis || []).map(o => `${o.label} [${o.trapType || o.status}]：${o.analysis}`).join('\n');
    parts.push(`【逐肢/逐项推导】\n${opts}`);
  }
  if (dd.templateAndHotspot) parts.push(`【答题思路模板与时政热点升华】${dd.templateAndHotspot}`);
  if (conf.length) {
    parts.push(`【易混易错与关联考点】\n${conf.map(c => `${c.title}：${c.distinction}`).join('\n')}`);
  }
  if (recite.length) {
    parts.push(`【相关需背诵知识总结】\n${recite.map(r => `${r.title}：${r.content}`).join('\n')}`);
  }
  return parts.join('\n\n');
}

function cleanAnswerText(rawAns = '') {
  return String(rawAns || '')
    .replace(/（原卷无答案，此答案仅供参考。）/g, '')
    .replace(/\(原卷无答案，此答案仅供参考。\)/g, '')
    .trim();
}

function getAllSeniorPoliticsChapters() {
  const polTree = FULL_MANUAL_CATALOG.senior?.politics;
  return Array.isArray(polTree?.chapters) ? polTree.chapters : [];
}

async function main() {
  const allItems = [];
  const bookCountMap = {};
  const chapterCountMap = {};
  const paperSummary = [];

  for (const paper of BATCH_PAPERS) {
    if (!fs.existsSync(paper.rawJsonPath)) {
      throw new Error(`找不到真题源文件: ${paper.rawJsonPath}`);
    }
    const rawArr = JSON.parse(fs.readFileSync(paper.rawJsonPath, 'utf8'));
    if (!Array.isArray(rawArr) || rawArr.length === 0) {
      throw new Error(`真题源数据为空: ${paper.rawJsonPath}`);
    }

    const paperBookMap = {};
    let minChars = Infinity;
    let maxChars = 0;
    let svgCount = 0;

    console.log(`\n========== 处理试卷: ${paper.sourceFile} (${rawArr.length}题) ==========`);
    for (let i = 0; i < rawArr.length; i++) {
      const raw = rawArr[i];
      const qNo = Number(raw.question_number || (i + 1));
      const curated = paper.curatedMap[qNo];
      if (!curated) throw new Error(`${paper.sourceFile} 缺少第 ${qNo} 题五维解析配置`);

      const node = findManualNodeById(curated.manualNodeId);
      if (!node || node.nodeId !== curated.manualNodeId) {
        throw new Error(`${paper.sourceFile} 第 ${qNo} 题手册节点不存在: ${curated.manualNodeId}`);
      }

      let rawStem = String(raw.stem || '').trim();
      if (Array.isArray(curated.stemReplacements)) {
        for (const [from, to] of curated.stemReplacements) {
          rawStem = rawStem.split(from).join(to);
        }
      }

      const qType = raw.question_type === '选择' ? '选择' : '解答';
      const { cleanStem, options } = qType === '选择'
        ? splitMcqStemAndOptions(rawStem)
        : { cleanStem: rawStem, options: [] };

      if (qType === '选择' && options.length !== 4) {
        throw new Error(`${paper.sourceFile} 第 ${qNo} 题选择题未成功拆分出 4 个选项 (实际 ${options.length}): ${rawStem.slice(0, 120)}`);
      }

      const normStudy = normalizePoliticsStudyPayload(curated.politicsStudy);
      const enrichedAnalysis = buildSummaryAnalysis(normStudy);
      const svgToSave = String(raw.diagram_svg || raw.diagramSvg || '');
      if (svgToSave.length > 100) svgCount++;

      const qId = `${paper.prefix}${String(qNo).padStart(2, '0')}`;
      const candidateRow = {
        q_id: qId,
        stage: 'senior',
        subject_key: 'politics',
        manual_node_id: curated.manualNodeId,
        difficulty: ['基础', '中等', '压轴'].includes(raw.difficulty) ? raw.difficulty : '中等',
        question_type: qType,
        stem_text: cleanStem,
        options_json: JSON.stringify(options),
        answer_text: cleanAnswerText(raw.answer || ''),
        analysis_text: enrichedAnalysis,
        diagram_svg: svgToSave,
        image_url: '',
        source_file_name: paper.sourceFile,
        paper_year: paper.year,
        paper_region: paper.region,
        politics_study_json: JSON.stringify(normStudy),
        text_hash: crypto.createHash('sha256').update(cleanStem).digest('hex').slice(0, 32),
        semantic_sig: `${paper.year}_${paper.region}_q${qNo}_${curated.manualNodeId}`,
        is_variant: 0,
        review_status: 'approved'
      };

      const gate = validateQuestionQualityGate(candidateRow, { requirePoliticsEnrichment: true });
      const richGate = inspectSeniorPoliticsEnrichmentQuality(candidateRow);
      if (!gate.ok || !richGate.pass) {
        throw new Error(`${paper.sourceFile} 第 ${qNo} 题未通过五维质量门禁: ${[...gate.reasons, ...richGate.reasons].join('；')}`);
      }

      const chars = computePoliticsStudyCharCount(normStudy);
      minChars = Math.min(minChars, chars);
      maxChars = Math.max(maxChars, chars);

      const grp = node.chapterGroup || '其他';
      const chId = curated.manualNodeId.replace(/_i\d+$/, '');
      bookCountMap[grp] = (bookCountMap[grp] || 0) + 1;
      paperBookMap[grp] = (paperBookMap[grp] || 0) + 1;
      chapterCountMap[chId] = (chapterCountMap[chId] || 0) + 1;

      allItems.push({
        qNo,
        qId,
        manualNodeId: curated.manualNodeId,
        chapterId: chId,
        chapterGroup: grp,
        nodeTitle: node.title,
        questionType: qType,
        difficulty: candidateRow.difficulty,
        chars,
        svgLen: svgToSave.length,
        row: candidateRow
      });
      console.log(`✓ ${qId} [${qType}/${candidateRow.difficulty}] -> ${curated.manualNodeId} (${grp}) · 五维字数=${chars} · SVG=${svgToSave.length}`);
    }

    paperSummary.push({
      paper: paper.sourceFile,
      year: paper.year,
      region: paper.region,
      total: rawArr.length,
      minChars,
      maxChars,
      svgCount,
      bookBreakdown: paperBookMap
    });
  }

  // 连同保留的 2025 湖北卷样本一起统计 7 册教材 + 24 章总覆盖度
  const combinedBookMap = { ...bookCountMap };
  const combinedChapterMap = { ...chapterCountMap };
  let sample1Count = 0;
  if (fs.existsSync(SAMPLE1_JSON_PATH)) {
    const s1 = JSON.parse(fs.readFileSync(SAMPLE1_JSON_PATH, 'utf8'));
    const s1Items = Array.isArray(s1.items) ? s1.items : [];
    sample1Count = s1Items.length;
    for (const it of s1Items) {
      const grp = it.chapterGroup || '其他';
      const chId = String(it.manual_node_id || '').replace(/_i\d+$/, '');
      combinedBookMap[grp] = (combinedBookMap[grp] || 0) + 1;
      if (chId) combinedChapterMap[chId] = (combinedChapterMap[chId] || 0) + 1;
    }
  }

  const allChapters = getAllSeniorPoliticsChapters();
  const allChapterIds = allChapters.map(ch => ch.chapterId);
  const coveredChapters = allChapterIds.filter(id => (combinedChapterMap[id] || 0) > 0);
  const uncoveredChapters = allChapterIds.filter(id => !(combinedChapterMap[id] > 0));
  const chapterBreakdown = allChapters.map(ch => ({
    chapterId: ch.chapterId,
    group: ch.group,
    title: ch.title,
    count: combinedChapterMap[ch.chapterId] || 0
  }));

  console.log('\n================ Batch 1 统编版七册与 24 章覆盖统计 ================');
  console.log('Batch 1 新增题量:', allItems.length, '(3套整卷); 连同保留样本总题量:', allItems.length + sample1Count);
  console.log('Batch 1 七册分布:', bookCountMap);
  console.log('全库合计七册分布:', combinedBookMap);
  console.log(`全库章节覆盖: ${coveredChapters.length}/${allChapterIds.length} 章`);
  if (uncoveredChapters.length) {
    console.log('尚未覆盖章节:', uncoveredChapters);
  }

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify({
    batch: 'senior_politics_flagship_batch1',
    papers: paperSummary,
    totalNew: allItems.length,
    totalWithSample1: allItems.length + sample1Count,
    newBookBreakdown: bookCountMap,
    combinedBookBreakdown: combinedBookMap,
    totalChapters: allChapterIds.length,
    coveredChapterCount: coveredChapters.length,
    coveredChapters,
    uncoveredChapters,
    chapterBreakdown,
    chapterCounts: combinedChapterMap,
    items: allItems.map(x => ({
      ...x.row,
      chapterId: x.chapterId,
      chapterGroup: x.chapterGroup,
      nodeTitle: x.nodeTitle
    }))
  }, null, 2), 'utf8');
  console.log(`已写出结构化 Batch 1 JSON: ${OUT_JSON_PATH}`);

  if (process.argv.includes('--apply-remote')) {
    console.log('\n正在安全写入远程 Cloudflare D1 (mingshi-planning-db)，保留已有 pol_2025_hubei_q* 样本...');
    const execSqlFile = (sqlText, label) => {
      const tmpPath = path.resolve('output/exam-json/_tmp_pol_batch_exec.sql');
      fs.writeFileSync(tmpPath, sqlText, 'utf8');
      console.log(`执行 D1 SQL: ${label} (${Buffer.byteLength(sqlText, 'utf8')} bytes)`);
      execFileSync(process.execPath, [WRANGLER_JS, 'd1', 'execute', 'mingshi-planning-db', '--remote', '--file', tmpPath], { stdio: 'inherit' });
      try { fs.unlinkSync(tmpPath); } catch (_) {}
    };

    const makeUpsertSql = (r, svgOverride = null) => {
      const svgVal = svgOverride !== null ? svgOverride : r.diagram_svg;
      return `INSERT INTO question_bank (
        q_id, stage, subject_key, manual_node_id, difficulty, question_type,
        stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url,
        source_file_name, paper_year, paper_region, politics_study_json,
        text_hash, semantic_sig, is_variant, review_status
      ) VALUES (
        ${escSqlStr(r.q_id)}, 'senior', 'politics', ${escSqlStr(r.manual_node_id)}, ${escSqlStr(r.difficulty)}, ${escSqlStr(r.question_type)},
        ${escSqlStr(r.stem_text)}, ${escSqlStr(r.options_json)}, ${escSqlStr(r.answer_text)}, ${escSqlStr(r.analysis_text)}, ${escSqlStr(svgVal)}, '',
        ${escSqlStr(r.source_file_name)}, ${escSqlStr(r.paper_year)}, ${escSqlStr(r.paper_region)}, ${escSqlStr(r.politics_study_json)},
        ${escSqlStr(r.text_hash)}, ${escSqlStr(r.semantic_sig)}, 0, 'approved'
      ) ON CONFLICT(q_id) DO UPDATE SET
        manual_node_id = excluded.manual_node_id,
        difficulty = excluded.difficulty,
        question_type = excluded.question_type,
        stem_text = excluded.stem_text,
        options_json = excluded.options_json,
        answer_text = excluded.answer_text,
        analysis_text = excluded.analysis_text,
        diagram_svg = excluded.diagram_svg,
        source_file_name = excluded.source_file_name,
        paper_year = excluded.paper_year,
        paper_region = excluded.paper_region,
        politics_study_json = excluded.politics_study_json,
        text_hash = excluded.text_hash,
        semantic_sig = excluded.semantic_sig,
        review_status = 'approved';`;
    };

    let bufferedSql = [];
    let bufferedBytes = 0;
    const flushBuffer = (tag) => {
      if (!bufferedSql.length) return;
      execSqlFile(bufferedSql.join('\n'), tag);
      bufferedSql = [];
      bufferedBytes = 0;
    };

    for (const item of allItems) {
      const r = item.row;
      if (r.diagram_svg.length > SVG_CHUNK_LIMIT) {
        flushBuffer('常规小题累计批');
        // 超大矢量 SVG 拆分写入：先置空写入主记录，再分段 || 拼接确保每条 SQL 严控在 D1 单条限额以内
        execSqlFile(makeUpsertSql(r, ''), `${r.q_id} 主记录（含大SVG分片初始化）`);
        for (let pos = 0, partIdx = 1; pos < r.diagram_svg.length; pos += SVG_CHUNK_LIMIT, partIdx++) {
          const chunk = r.diagram_svg.slice(pos, pos + SVG_CHUNK_LIMIT);
          const updateSql = `UPDATE question_bank SET diagram_svg = COALESCE(diagram_svg, '') || ${escSqlStr(chunk)} WHERE q_id = ${escSqlStr(r.q_id)};`;
          execSqlFile(updateSql, `${r.q_id} SVG分片 #${partIdx}`);
        }
      } else {
        const stmt = makeUpsertSql(r);
        const stmtBytes = Buffer.byteLength(stmt, 'utf8');
        if (bufferedSql.length >= 4 || (bufferedBytes + stmtBytes > 45000)) {
          flushBuffer('常规小题批');
        }
        bufferedSql.push(stmt);
        bufferedBytes += stmtBytes;
      }
    }
    flushBuffer('末尾收尾批');
    console.log('✅ 高中政治 Batch 1（3套整卷60题）已全部通过五维门禁并安全写入远程 D1！');
  }
}

main().catch(err => {
  console.error('❌ 批量入库脚本失败:', err);
  process.exit(1);
});

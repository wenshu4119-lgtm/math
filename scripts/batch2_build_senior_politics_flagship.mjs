// 批量构建并入库【高中政治】五维旗舰真题库（Batch 2：2025湖南 + 2025浙江1月 + 2025山东 = 68题，全库共7卷148题）
// 内置防重校验：严格核验与线上已有 4 套卷（2025湖北、2025广东、2024湖北、2024湖南 共80题）零重复、不覆盖旧合格卷
// 100% 通过 validateQuestionQualityGate(..., { requirePoliticsEnrichment: true }) 与 inspectSeniorPoliticsEnrichmentQuality 五维质量门禁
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
import { SOURCE_FILE_2025_HN, RAW_JSON_2025_HN, EXTRA_QUESTIONS_2025_HN, CURATED_2025_HN } from './politics_data_2025_hn.mjs';
import { SOURCE_FILE_2025_ZJ1, RAW_JSON_2025_ZJ1, CURATED_2025_ZJ1 } from './politics_data_2025_zj1.mjs';
import { SOURCE_FILE_2025_SD, RAW_JSON_2025_SD, EXTRA_QUESTIONS_2025_SD, CURATED_2025_SD } from './politics_data_2025_sd.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WRANGLER_JS = resolveWranglerBin(ROOT_DIR);
const OUT_JSON_PATH = path.resolve('output/exam-json/senior_politics_batch2_3papers.json');
const EXISTING_ARCHIVE_PATHS = [
  path.resolve('output/exam-json/senior_politics_sample1_2025_hubei.json'),
  path.resolve('output/exam-json/senior_politics_batch1_3papers.json')
];
const SVG_CHUNK_LIMIT = 25000;

const BATCH2_PAPERS = [
  {
    prefix: 'pol_2025_hn_q',
    sourceFile: SOURCE_FILE_2025_HN,
    rawJsonPath: RAW_JSON_2025_HN,
    extraQuestions: EXTRA_QUESTIONS_2025_HN,
    year: '2025',
    region: '湖南卷',
    curatedMap: CURATED_2025_HN
  },
  {
    prefix: 'pol_2025_zj1_q',
    sourceFile: SOURCE_FILE_2025_ZJ1,
    rawJsonPath: RAW_JSON_2025_ZJ1,
    extraQuestions: [],
    year: '2025',
    region: '浙江1月卷',
    curatedMap: CURATED_2025_ZJ1
  },
  {
    prefix: 'pol_2025_sd_q',
    sourceFile: SOURCE_FILE_2025_SD,
    rawJsonPath: RAW_JSON_2025_SD,
    extraQuestions: EXTRA_QUESTIONS_2025_SD,
    year: '2025',
    region: '山东卷',
    curatedMap: CURATED_2025_SD
  }
];

function escSqlStr(val) {
  return "'" + String(val ?? '').replace(/'/g, "''") + "'";
}

function splitMcqStemAndOptions(rawStem = '') {
  const s = String(rawStem || '').replace(/\r\n/g, '\n').trim();
  let m = s.match(/\n\s*A[.．、]\s*[\s\S]+$/);
  if (!m) {
    m = s.match(/[\s\u3000]+A[.．、]\s*[\s\S]+$/);
  }
  if (!m) return { cleanStem: s, options: [] };
  const cleanStem = s.slice(0, m.index).trim();
  const optBlock = s.slice(m.index).trim();
  const matches = [...optBlock.matchAll(/(?:^|\n|[\s\u3000])([A-D])[.．、]\s*([\s\S]*?)(?=(?:\n|[\s\u3000])[B-D][.．、]\s*|$)/g)];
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
    .replace(/（原卷无答案，本?答案仅供参考[。.]?）/g, '')
    .replace(/\(原卷无答案，本?答案仅供参考[。.]?\)/g, '')
    .replace(/\s*【解析】\s*$/g, '')
    .trim();
}

function getAllSeniorPoliticsChapters() {
  const polTree = FULL_MANUAL_CATALOG.senior?.politics;
  return Array.isArray(polTree?.chapters) ? polTree.chapters : [];
}

function loadExistingArchives() {
  const items = [];
  const paperNames = new Set();
  const paperKeys = new Set();
  const qIds = new Set();
  const textHashes = new Set();
  const bookCounts = {};
  const chapterCounts = {};

  for (const p of EXISTING_ARCHIVE_PATHS) {
    if (!fs.existsSync(p)) {
      throw new Error(`防重校验失败：找不到已有入库归档文件 ${p}`);
    }
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    const list = Array.isArray(data.items) ? data.items : [];
    for (const it of list) {
      items.push(it);
      qIds.add(String(it.q_id || ''));
      if (it.source_file_name) paperNames.add(it.source_file_name);
      paperKeys.add(`${it.paper_year}_${it.paper_region}`);
      if (it.text_hash) textHashes.add(it.text_hash);
      const grp = it.chapterGroup || '其他';
      bookCounts[grp] = (bookCounts[grp] || 0) + 1;
      const chId = String(it.manual_node_id || '').replace(/_i\d+$/, '');
      if (chId) chapterCounts[chId] = (chapterCounts[chId] || 0) + 1;
    }
  }
  return { items, paperNames, paperKeys, qIds, textHashes, bookCounts, chapterCounts };
}

function queryRemotePoliticsSnapshot() {
  const sql = `SELECT q_id, paper_year, paper_region, source_file_name, text_hash, review_status FROM question_bank WHERE stage='senior' AND subject_key='politics';`;
  const raw = execFileSync(
    process.execPath,
    [WRANGLER_JS, 'd1', 'execute', 'mingshi-planning-db', '--remote', '--json', '--command', sql],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(raw);
  const rows = parsed?.[0]?.results || [];
  return rows;
}

async function main() {
  const existing = loadExistingArchives();
  console.log(`已加载本地既有归档防重基线：${existing.items.length} 题，${existing.paperKeys.size} 套卷 (${[...existing.paperKeys].join('、')})`);

  const allItems = [];
  const newBookMap = {};
  const combinedBookMap = { ...existing.bookCounts };
  const combinedChapterMap = { ...existing.chapterCounts };
  const paperSummary = [];
  const seenBatchQIds = new Set();
  const seenBatchHashes = new Set();

  for (const paper of BATCH2_PAPERS) {
    const newPaperKey = `${paper.year}_${paper.region}`;
    if (existing.paperKeys.has(newPaperKey) || existing.paperNames.has(paper.sourceFile)) {
      throw new Error(`防重熔断：试卷 ${paper.sourceFile} (${newPaperKey}) 已存在于既有入库数据中，严禁重复制作！`);
    }
    if (!fs.existsSync(paper.rawJsonPath)) {
      throw new Error(`找不到真题源文件: ${paper.rawJsonPath}`);
    }
    const baseRawArr = JSON.parse(fs.readFileSync(paper.rawJsonPath, 'utf8'));
    if (!Array.isArray(baseRawArr) || baseRawArr.length === 0) {
      throw new Error(`真题源数据为空: ${paper.rawJsonPath}`);
    }

    const mergedRaw = [...baseRawArr, ...(paper.extraQuestions || [])];
    mergedRaw.sort((a, b) => Number(a.question_number) - Number(b.question_number));

    const expectedTotal = Object.keys(paper.curatedMap).length;
    if (mergedRaw.length !== expectedTotal) {
      throw new Error(`${paper.sourceFile} 题量不一致：合并后 ${mergedRaw.length} 题，精讲配置 ${expectedTotal} 题`);
    }

    const seenQNo = new Set();
    const paperBookMap = {};
    let minChars = Infinity;
    let maxChars = 0;
    let svgCount = 0;

    console.log(`\n========== 处理 Batch 2 试卷: ${paper.sourceFile} (${mergedRaw.length}题) ==========`);
    for (let i = 0; i < mergedRaw.length; i++) {
      const raw = mergedRaw[i];
      const qNo = Number(raw.question_number || (i + 1));
      if (seenQNo.has(qNo)) {
        throw new Error(`${paper.sourceFile} 发现重复题号 Q${qNo}`);
      }
      seenQNo.add(qNo);

      const curated = paper.curatedMap[qNo];
      if (!curated) throw new Error(`${paper.sourceFile} 缺少第 ${qNo} 题五维解析配置`);

      const node = findManualNodeById(curated.manualNodeId);
      if (!node || node.nodeId !== curated.manualNodeId) {
        throw new Error(`${paper.sourceFile} 第 ${qNo} 题手册节点不存在: ${curated.manualNodeId}`);
      }

      let rawStem = String(curated.stemOverride ?? raw.stem ?? '').trim();
      if (Array.isArray(curated.stemReplacements)) {
        for (const [from, to] of curated.stemReplacements) {
          rawStem = rawStem.split(from).join(to);
        }
      }

      const rawType = curated.questionTypeOverride || raw.question_type;
      const qType = rawType === '选择' ? '选择' : '解答';
      const { cleanStem, options } = qType === '选择'
        ? splitMcqStemAndOptions(rawStem)
        : { cleanStem: rawStem, options: [] };

      if (qType === '选择' && options.length !== 4) {
        throw new Error(`${paper.sourceFile} 第 ${qNo} 题选择题未成功拆分出 4 个选项 (实际 ${options.length}): ${rawStem.slice(0, 140)}`);
      }

      const normStudy = normalizePoliticsStudyPayload(curated.politicsStudy);
      const enrichedAnalysis = buildSummaryAnalysis(normStudy);
      const svgToSave = curated.svgOverride !== undefined
        ? String(curated.svgOverride || '')
        : String(raw.diagram_svg || raw.diagramSvg || '');

      if (/data:image\/[^;\s]+;base64,/i.test(svgToSave)) {
        throw new Error(`${paper.sourceFile} 第 ${qNo} 题检测到 base64 图片文本，禁止入库`);
      }
      if (svgToSave.length > 100) svgCount++;

      const qId = `${paper.prefix}${String(qNo).padStart(2, '0')}`;
      const textHash = crypto.createHash('sha256').update(cleanStem).digest('hex').slice(0, 32);

      // 多重防重检查（q_id & text_hash）
      if (existing.qIds.has(qId) || seenBatchQIds.has(qId)) {
        throw new Error(`防重熔断：检测到重复 q_id = ${qId}`);
      }
      if (existing.textHashes.has(textHash) || seenBatchHashes.has(textHash)) {
        throw new Error(`防重熔断：${qId} 与既有题库题干哈希完全重复 (${textHash})`);
      }
      seenBatchQIds.add(qId);
      seenBatchHashes.add(textHash);

      const finalAnswer = curated.answerOverride !== undefined
        ? String(curated.answerOverride).trim()
        : cleanAnswerText(raw.answer || '');

      const candidateRow = {
        q_id: qId,
        stage: 'senior',
        subject_key: 'politics',
        manual_node_id: curated.manualNodeId,
        difficulty: ['基础', '中等', '压轴'].includes(raw.difficulty) ? raw.difficulty : '中等',
        question_type: qType,
        stem_text: cleanStem,
        options_json: JSON.stringify(options),
        answer_text: finalAnswer,
        analysis_text: enrichedAnalysis,
        diagram_svg: svgToSave,
        image_url: '',
        source_file_name: paper.sourceFile,
        paper_year: paper.year,
        paper_region: paper.region,
        politics_study_json: JSON.stringify(normStudy),
        text_hash: textHash,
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
      newBookMap[grp] = (newBookMap[grp] || 0) + 1;
      paperBookMap[grp] = (paperBookMap[grp] || 0) + 1;
      combinedBookMap[grp] = (combinedBookMap[grp] || 0) + 1;
      combinedChapterMap[chId] = (combinedChapterMap[chId] || 0) + 1;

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
      total: mergedRaw.length,
      minChars,
      maxChars,
      svgCount,
      bookBreakdown: paperBookMap
    });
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

  const totalAll = existing.items.length + allItems.length;
  console.log('\n================ Batch 2 统编版七册与全库统计 ================');
  console.log(`Batch 2 新增题量: ${allItems.length} 题 (3套整卷)`);
  console.log(`原有线上题量: ${existing.items.length} 题 (4套整卷)`);
  console.log(`合并后全库总题量: ${totalAll} 题 (共 7 套整卷)`);
  console.log('Batch 2 七册新增分布:', newBookMap);
  console.log('全库 7 卷合并七册分布:', combinedBookMap);
  console.log(`全库章节覆盖: ${coveredChapters.length}/${allChapterIds.length} 章`);
  if (uncoveredChapters.length) {
    console.log('尚未覆盖章节:', uncoveredChapters);
  }

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify({
    batch: 'senior_politics_flagship_batch2',
    papers: paperSummary,
    totalNew: allItems.length,
    existingCount: existing.items.length,
    totalAll,
    totalPapersAll: existing.paperKeys.size + BATCH2_PAPERS.length,
    newBookBreakdown: newBookMap,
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
  console.log(`已写出结构化 Batch 2 JSON: ${OUT_JSON_PATH}`);

  if (process.argv.includes('--apply-remote')) {
    console.log('\n[远程 D1 防重核查] 正在查询远程 mingshi-planning-db 当前线上题目...');
    const remoteRows = queryRemotePoliticsSnapshot();
    const remotePaperSet = new Set(remoteRows.map(r => `${r.paper_year}_${r.paper_region}`));
    const remoteHashMap = new Map(remoteRows.map(r => [r.text_hash, r.q_id]));
    console.log(`远程线上当前共 ${remoteRows.length} 题，已覆盖试卷: ${[...remotePaperSet].join('、')}`);

    for (const item of allItems) {
      const r = item.row;
      const existingOwner = remoteHashMap.get(r.text_hash);
      if (existingOwner && existingOwner !== r.q_id) {
        throw new Error(`远程 D1 防重熔断：新题 ${r.q_id} 与线上已存在题目 ${existingOwner} 题干完全一致！`);
      }
    }
    for (const p of BATCH2_PAPERS) {
      const pKey = `${p.year}_${p.region}`;
      if (remotePaperSet.has(pKey) && !process.argv.includes('--allow-upsert-batch2')) {
        throw new Error(`远程 D1 防重熔断：线上已包含 ${pKey}，若需幂等重刷请显式传入 --allow-upsert-batch2`);
      }
    }

    console.log('\n✅ 远程 D1 防重核查通过！开始安全写入 Batch 2（保留全部已有 80 道合格真题）...');
    const execSqlFile = (sqlText, label) => {
      const tmpPath = path.resolve('output/exam-json/_tmp_pol_batch2_exec.sql');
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
    console.log('✅ 高中政治 Batch 2（3套整卷68题）已全部通过五维门禁并安全写入远程 D1！');
  }
}

main().catch(err => {
  console.error('❌ Batch 2 批量入库脚本失败:', err);
  process.exit(1);
});

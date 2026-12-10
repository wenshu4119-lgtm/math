#!/usr/bin/env node
/**
 * 盘点 Google 云盘中可用于【高中历史第2步：6个分册批次全量扩充】的真题/同步资料，
 * 并对比当前 D1 中《考点过关手册》470 个节点的覆盖度缺口。
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WRANGLER_JS = resolveWranglerBin(ROOT_DIR);

const BATCH_DIRS = [
  { batch: 1, name: '批次1：《纲要上》古代史（第1-14课）', chapters: [1, 2, 3, 4], driveHint: /纲要上.*第(?:[1-9]|1[0-4])课|古代中国|先秦|秦汉|隋唐|宋元|明清/ },
  { batch: 2, name: '批次2：《纲要上》近现代史（第15-30课）', chapters: [5, 6, 7, 8, 9, 10, 11], driveHint: /纲要上.*第(?:1[5-9]|2[0-9]|30)课|晚清|辛亥|五四|抗日|解放|改革开放|新中国/ },
  { batch: 3, name: '批次3：《纲要下》世界史（第1-23课）', chapters: [12, 13, 14, 15, 16, 17, 18, 19, 20], driveHint: /纲要下|世界史|中古|新航路|工业革命|冷战|资本主义|一战|二战/ },
  { batch: 4, name: '批次4：《选必1》国家制度与社会治理', chapters: [21, 22, 23, 24, 25, 26], driveHint: /选必1|选必一|政治制度|官员|法律|教化|民族关系|赋税|户籍/ },
  { batch: 5, name: '批次5：《选必2》经济与社会生活', chapters: [27, 28, 29, 30, 31, 32], driveHint: /选必2|选必二|食物生产|劳作方式|商业贸易|村落|交通|医疗/ },
  { batch: 6, name: '批次6：《选必3》文化交流与高三二轮融通', chapters: [33, 34, 35, 36, 37, 38], driveHint: /选必3|选必三|文化|人口迁徙|商路|二轮|解密|压轴/ }
];

function walkHistoryFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHistoryFiles(p, acc);
    else if (/\.(docx|doc|pdf|json)$/i.test(ent.name) && /历史|新课标|高考|纲要|选必/.test(p)) {
      acc.push(p);
    }
  }
  return acc;
}

const allDriveHist = [
  ...walkHistoryFiles('G:/我的云端硬盘/高中资料汇总2/历史'),
  ...walkHistoryFiles('G:/我的云端硬盘/高考复习资料')
];

const gaokaoRealCount = allDriveHist.filter(p => /历史高考真题|202[1-6]年.*高考/.test(p)).length;
const lessonPracticeCount = allDriveHist.filter(p => /高中历史学习专题/.test(p)).length;
const unitTestCount = allDriveHist.filter(p => /高中课程学习专题|统考卷/.test(p)).length;
const seniorReviewCount = allDriveHist.filter(p => /高考复习专题/.test(p)).length;

const d1Out = execFileSync(
  process.execPath,
  [
    WRANGLER_JS, 'd1', 'execute', 'mingshi-planning-db', '--remote', '--command',
    "SELECT manual_node_id, COUNT(*) AS cnt, SUM(CASE WHEN COALESCE(hist_study_json,'')!='' THEN 1 ELSE 0 END) AS ok_6dim FROM question_bank WHERE stage='senior' AND subject_key='hist' AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening') GROUP BY manual_node_id;",
    '--json'
  ],
  { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
);
const d1Counts = JSON.parse(d1Out.slice(d1Out.indexOf('[')))[0]?.results || [];
const nodeMap = new Map(d1Counts.map(r => [r.manual_node_id, { cnt: Number(r.cnt), ok6: Number(r.ok_6dim) }]));

const histCat = FULL_MANUAL_CATALOG.senior.hist;
console.log(`\n📚 Google 云盘真实高中历史素材盘点：总计 ${allDriveHist.length} 份文件`);
console.log(`   - 历年高考真题卷：${gaokaoRealCount} 份`);
console.log(`   - 统编教材同步逐课练习（高中历史学习专题）：${lessonPracticeCount} 份`);
console.log(`   - 单元综合测试/期中期末统考卷：${unitTestCount} 份`);
console.log(`   - 高三二轮专题解密与压轴训练：${seniorReviewCount} 份\n`);

console.log('📊 《考点过关手册》470 节点分 6 批次缺口测算（按每节点 8 题保底、目标全科 3,760 题）：');
let totalNodes = 0, totalCur = 0, total6Dim = 0, totalZeroNodes = 0;
for (const b of BATCH_DIRS) {
  let bNodes = 0, bCur = 0, b6Dim = 0, bZero = 0;
  for (const node of histCat.flatNodes) {
    const m = String(node.nodeId || '').match(/^senior_hist_c(\d+)_i\d+$/);
    if (!m || !b.chapters.includes(Number(m[1]))) continue;
    bNodes += 1;
    const st = nodeMap.get(node.nodeId) || { cnt: 0, ok6: 0 };
    bCur += st.cnt;
    b6Dim += st.ok6;
    if (st.cnt === 0) bZero += 1;
  }
  totalNodes += bNodes; totalCur += bCur; total6Dim += b6Dim; totalZeroNodes += bZero;
  const matchedFiles = allDriveHist.filter(p => b.driveHint.test(p)).length;
  console.log(`   - ${b.name}: ${bNodes} 节点 | 现有 ${bCur} 题（六维 ${b6Dim}） | 空节点 ${bZero} 个 | 拟补充缺口约 ${Math.max(0, bNodes * 8 - bCur)} 题 | 云盘直匹配文件 ${matchedFiles}+ 份`);
}
console.log(`\n   合计：${totalNodes} 节点 | 现存有效 ${totalCur} 题（六维 ${total6Dim}） | 空白节点 ${totalZeroNodes} 个 | 距 3,760 题目标尚需补齐约 ${Math.max(0, totalNodes * 8 - totalCur)} 题。`);

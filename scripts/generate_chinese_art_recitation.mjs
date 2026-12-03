#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 使用轻量性价比模型 gpt-6-luna 生成 250 条【艺考生高考语文高频必背卡片】写入 art_recitation_bank。
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ORIGIN = (process.env.MRXU_ORIGIN || 'https://mrxu.uk').replace(/\/+$/, '');
const WRANGLER_BIN = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_NAME = 'mingshi-planning-db';

const BATCH_PLAN = [
  {
    category: '必背古诗文易错句',
    count: 25,
    subTopic: '新高考必背文言文高频默写名句与易错字（上）：《论语十二章》《大学之道》《人皆有不忍人之心》《老子四章》《庄子·五石之瓠》《兼爱》《劝学》《师说》《阿房宫赋》《六国论》'
  },
  {
    category: '必背古诗文易错句',
    count: 25,
    subTopic: '新高考必背文言文高频默写名句与易错字（下）：《赤壁赋》《兰亭集序》《归去来兮辞》《出师表》《陈情表》《滕王阁序》《过秦论》《屈原列传》《项脊轩志》《石钟山记》《种树郭橐驼传》《五代史伶官传序》《答司马谏议书》'
  },
  {
    category: '必背古诗文易错句',
    count: 25,
    subTopic: '新高考必背汉魏乐府与唐诗高频默写名句及易错字：《离骚》《涉江采芙蓉》《短歌行》《归园田居（其一）》《春江花月夜》《将进酒》《蜀道难》《燕歌行》《梦游天姥吟留别》《登高》《琵琶行》《锦瑟》《客至》《登岳阳楼》《书愤》《望海潮》'
  },
  {
    category: '必背古诗文易错句',
    count: 25,
    subTopic: '新高考必背宋词与元曲高频默写名句及易错字：《念奴娇·赤壁怀古》《永遇乐·京口北固亭怀古》《声声慢》《青玉案·元夕》《鹊桥仙》《扬州慢》《桂枝香·金陵怀古》《念奴娇·过洞庭》《菩萨蛮》《定风波》《临江仙》《江城子》《游山西村》《水龙吟》'
  },
  {
    category: '高频成语病句',
    count: 25,
    subTopic: '新高考高频易望文生义、褒贬误用、谦敬错位成语精讲（如：首当其冲、差强人意、空穴来风、美轮美奂、文不加点、不刊之论、安土重迁、目无全牛、下里巴人等，避开重复）'
  },
  {
    category: '高频成语病句',
    count: 25,
    subTopic: '新高考高频使用对象误用与近义成语成对精准辨析（如：炙手可热vs洛阳纸贵、义不容辞vs责无旁贷、一蹴而就vs一挥而就、不负众望vs不孚众望、身临其境vs设身处地、骇人听闻vs耸人听闻等）'
  },
  {
    category: '高频成语病句',
    count: 25,
    subTopic: '新高考语病六大核心类型秒杀信号与典型修改：介词掩盖主语、两面对一面、句式杂糅、并列短语搭配不当、否定失当、主客颠倒、表意不明（岐义）、关联词位置错乱等 25 个必背秒杀模型'
  },
  {
    category: '作文万能素材金句',
    count: 25,
    subTopic: '新高考作文高频母题一：【家国情怀·时代青年·实干担当】艺考生短平快高分人物事例与万能议论文段金句（黄大年、张桂梅、南仁东、林俊德、钱七虎、航天青年团队、塞罕坝精神等）'
  },
  {
    category: '作文万能素材金句',
    count: 25,
    subTopic: '新高考作文高频母题二：【文化传承·艺术审美·匠心坚守】高度契合艺考生语境的万能人物素材与金句（樊锦诗、王澍、苏轼、敦煌莫高窟、故宫文物修复师、大国工匠、传统戏曲当代创新等）'
  },
  {
    category: '作文万能素材金句',
    count: 25,
    subTopic: '新高考作文高频母题三：【思辨二元关系·逆境破局·科技人文】（快与慢、守正与创新、有为与无为、低谷积淀与厚积薄发、AI时代人的主体性）万能破题开头、辩证过渡金句与结尾升华模板'
  }
];

function loadAdminCode() {
  if (process.env.MRXU_ADMIN_CODE) return String(process.env.MRXU_ADMIN_CODE).trim();
  const devVarsPath = path.join(ROOT_DIR, '.dev.vars');
  if (!fs.existsSync(devVarsPath)) return '';
  const txt = fs.readFileSync(devVarsPath, 'utf8');
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*ADMIN_ACCESS_CODE\s*=\s*(.+?)\s*$/);
    if (m) return m[1].replace(/^["']|["']$/g, '').trim();
  }
  return '';
}

function queryExistingChineseTitles() {
  const stdout = execFileSync(
    process.execPath,
    [
      WRANGLER_BIN, 'd1', 'execute', D1_NAME, '--remote', '--command',
      "SELECT title, category FROM art_recitation_bank WHERE subject_key='cn' ORDER BY created_at;",
      '--json'
    ],
    { cwd: ROOT_DIR, maxBuffer: 16 * 1024 * 1024, encoding: 'utf8' }
  );
  const parsed = JSON.parse(stdout);
  return parsed[0]?.results || [];
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function callGenerateBatch(adminCode, payload) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('client_timeout_70s')), 70000);
    try {
      const res = await fetch(`${ORIGIN}/api/v1/admin/art-sprint/generate-chinese-recitation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Paper-Access-Code': adminCode
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const text = await res.text();
      let data = {};
      try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 300) }; }
      if (res.ok && data.ok) return data;
      console.warn(`Batch retry ${attempt}/3 status=${res.status}: ${JSON.stringify(data).slice(0, 220)}`);
    } catch (err) {
      console.warn(`Batch net retry ${attempt}/3: ${err.message}`);
    } finally {
      clearTimeout(timer);
    }
    if (attempt < 3) await sleep(3000 * attempt);
  }
  throw new Error(`Failed Chinese batch after 3 attempts: ${payload.category} / ${payload.subTopic.slice(0, 40)}`);
}

async function main() {
  const adminCode = loadAdminCode();
  if (!adminCode) {
    console.error('Missing ADMIN_ACCESS_CODE');
    process.exit(1);
  }

  const existingRows = queryExistingChineseTitles();
  const titlesByCat = new Map();
  for (const r of existingRows) {
    if (!titlesByCat.has(r.category)) titlesByCat.set(r.category, []);
    titlesByCat.get(r.category).push(r.title);
  }
  console.log(`Initial cn rows in D1: ${existingRows.length}`);

  let totalCostUsd = 0;
  const modelsUsed = new Map();

  for (let idx = 0; idx < BATCH_PLAN.length; idx++) {
    const step = BATCH_PLAN[idx];
    const currentTotal = queryExistingChineseTitles().length;
    if (currentTotal >= 250) {
      console.log(`Already reached ${currentTotal} cn items (>= 250), stopping batch loop cleanly.`);
      break;
    }

    const catTitles = titlesByCat.get(step.category) || [];
    console.log(`[Batch ${idx + 1}/${BATCH_PLAN.length}] ${step.category} (${step.count}) ...`);
    const res = await callGenerateBatch(adminCode, {
      category: step.category,
      subTopic: step.subTopic,
      count: step.count,
      existingTitles: catTitles,
      commit: true
    });
    for (const it of (res.items || [])) {
      catTitles.push(it.title);
    }
    titlesByCat.set(step.category, catTitles);
    totalCostUsd += Number(res.estimatedCostUsd || 0);
    modelsUsed.set(`${res.provider}:${res.model}`, (modelsUsed.get(`${res.provider}:${res.model}`) || 0) + 1);
    console.log(`  -> model=${res.model}, generated=${res.generatedCount}, committed=${res.committedCount}, cost=$${Number(res.estimatedCostUsd || 0).toFixed(6)}`);
  }

  // 检查是否精确达到 >= 250 条，若少于 250 则按差额补足
  const topUpTopics = [
    { category: '必背古诗文易错句', subTopic: '新高考必背篇目跨篇理解性默写高频易错句补充（《离骚》《蜀道难》《石钟山记》《阿房宫赋》《静女》《诗经·无衣》等）' },
    { category: '高频成语病句', subTopic: '新高考近年真题新增高频成语与语病修正短卡补充' },
    { category: '作文万能素材金句', subTopic: '新高考作文高频主题补充：自律与自由、微光与星海、传统与现代的高分论据金句' }
  ];
  for (let t = 0; t < 3; t++) {
    const curRows = queryExistingChineseTitles();
    if (curRows.length >= 250) break;
    const deficit = 250 - curRows.length;
    const askCount = Math.min(25, Math.max(5, deficit + 2));
    const tu = topUpTopics[t % topUpTopics.length];
    const catTitles = curRows.filter(r => r.category === tu.category).map(r => r.title);
    console.log(`[Top-up ${t + 1}] current=${curRows.length}, deficit=${deficit}, requesting=${askCount} (${tu.category}) ...`);
    const res = await callGenerateBatch(adminCode, {
      category: tu.category,
      subTopic: tu.subTopic,
      count: askCount,
      existingTitles: catTitles,
      commit: true
    });
    totalCostUsd += Number(res.estimatedCostUsd || 0);
    modelsUsed.set(`${res.provider}:${res.model}`, (modelsUsed.get(`${res.provider}:${res.model}`) || 0) + 1);
    console.log(`  -> top-up model=${res.model}, committed=${res.committedCount}, cost=$${Number(res.estimatedCostUsd || 0).toFixed(6)}`);
  }

  const finalRows = queryExistingChineseTitles();
  const byCategory = {};
  for (const r of finalRows) byCategory[r.category] = (byCategory[r.category] || 0) + 1;

  console.log('=== CHINESE RECITATION SUMMARY ===');
  console.log(JSON.stringify({
    totalCnRows: finalRows.length,
    byCategory,
    modelsUsed: Object.fromEntries(modelsUsed),
    totalCostUsd: Number(totalCostUsd.toFixed(6))
  }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 零额度存量抽取脚本：从 D1 现有 en / politics / hist / geo 深度解析与讲义中提取去重
 * 写入 art_recitation_bank 表（0 AI 额度消耗）。
 */

import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TMP_DIR = path.join(ROOT_DIR, 'tmp');
const WRANGLER_BIN = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_NAME = 'mingshi-planning-db';

const DRY_RUN = process.argv.includes('--dry-run');

function runD1Json(sql) {
  const stdout = execFileSync(
    process.execPath,
    [WRANGLER_BIN, 'd1', 'execute', D1_NAME, '--remote', '--command', sql, '--json'],
    { cwd: ROOT_DIR, maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' }
  );
  const parsed = JSON.parse(stdout);
  if (!Array.isArray(parsed) || !parsed[0]?.success) {
    throw new Error(`D1 query failed: ${stdout.slice(0, 400)}`);
  }
  return parsed[0].results || [];
}

function runD1File(filePath) {
  execFileSync(
    process.execPath,
    [WRANGLER_BIN, 'd1', 'execute', D1_NAME, '--remote', '--file', filePath],
    { cwd: ROOT_DIR, maxBuffer: 16 * 1024 * 1024, encoding: 'utf8' }
  );
}

// 常见康熙部首/兼容汉字与多余空白清洗
const KANGXI_RE = /[\u2F00-\u2FDF]/g;
const KANGXI_MAP = {
  '⼀': '一', '⼁': '丨', '⼂': '丶', '⼃': '丿', '⼄': '乙', '⼅': '亅', '⼆': '二', '⼇': '亠',
  '⼈': '人', '⼉': '儿', '⼊': '入', '⼋': '八', '⼌': '冂', '⼍': '冖', '⼎': '冫', '⼏': '几',
  '⼐': '凵', '⼑': '刀', '⼒': '力', '⼓': '勹', '⼔': '匕', '⼕': '匚', '⼖': '匸', '⼗': '十',
  '⼘': '卜', '⼙': '卩', '⼚': '厂', '⼛': '厶', '⼜': '又', '⼝': '口', '⼞': '囗', '⼟': '土',
  '⼠': '士', '⼡': '夂', '⼢': '夊', '⼣': '夕', '⼤': '大', '⼥': '女', '⼦': '子', '⼧': '宀',
  '⼨': '寸', '⼩': '小', '⼪': '尢', '⼫': '尸', '⼬': '屮', '⼭': '山', '⼮': '川', '⼯': '工',
  '⼰': '己', '⼱': '巾', '⼲': '干', '⼳': '幺', '⼴': '广', '⼵': '廴', '⼶': '廾', '⼷': '弋',
  '⼸': '弓', '⼹': '彐', '⼺': '彡', '⼻': '彳', '⼼': '心', '⼽': '戈', '⼾': '户', '⼿': '手',
  '⽀': '支', '⽁': '攴', '⽂': '文', '⽃': '斗', '⽄': '斤', '⽅': '方', '⽆': '无', '⽇': '日',
  '⽈': '曰', '⽉': '月', '⽊': '木', '⽋': '欠', '⽌': '止', '⽍': '歹', '⽎': '殳', '⽏': '毋',
  '⽐': '比', '⽑': '毛', '⽒': '氏', '⽓': '气', '⽔': '水', '⽕': '火', '⽖': '爪', '⽗': '父',
  '⽘': '爻', '⽙': '爿', '⽚': '片', '⽛': '牙', '⽜': '牛', '⽝': '犬', '⽞': '玄', '⽟': '玉',
  '⽠': '瓜', '⽡': '瓦', '⽢': '甘', '⽣': '生', '⽤': '用', '⽥': '田', '⽦': '疋', '⽧': '疒',
  '⽨': '癶', '⽩': '白', '⽪': '皮', '⽫': '皿', '⽬': '目', '⽭': '矛', '⽮': '矢', '⽯': '石',
  '⽰': '示', '⽱': '禸', '⽲': '禾', '⽳': '穴', '⽴': '立', '⽵': '竹', '⽶': '米', '⽷': '糸',
  '⽸': '缶', '⽹': '网', '⽺': '羊', '⽻': '羽', '⽼': '老', '⽽': '而', '⽾': '耒', '⽿': '耳',
  '⾀': '聿', '⾁': '肉', '⾂': '臣', '⾃': '自', '⾄': '至', '⾅': '臼', '⾆': '舌', '⾇': '舛',
  '⾈': '舟', '⾉': '艮', '⾊': '色', '⾋': '艸', '⾌': '虍', '⾍': '虫', '⾎': '血', '⾏': '行',
  '⾐': '衣', '⾑': '襾', '⾒': '见', '⻅': '见', '⻆': '角', '⾔': '言', '⾕': '谷', '⾖': '豆',
  '⾗': '豕', '⾘': '豸', '⾙': '贝', '⾚': '赤', '⾛': '走', '⾜': '足', '⾝': '身', '⾞': '车',
  '⾟': '辛', '⾠': '辰', '⾡': '辵', '⾢': '邑', '⾣': '酉', '⾤': '釆', '⾥': '里', '⾦': '金',
  '⾧': '长', '⾨': '门', '⾩': '阜', '⾪': '隶', '⾫': '隹', '⾬': '雨', '⾭': '青', '⾮': '非',
  '⾯': '面', '⾰': '革', '⾱': '韦', '⾲': '韭', '⾳': '音', '⾴': '页', '⾵': '风', '⾶': '飞',
  '⾷': '食', '⾸': '首', '⾹': '香', '⾺': '马', '⾻': '骨', '⾼': '高', '⾽': '髟', '⾾': '斗',
  '⾿': '鬯', '⿀': '鬲', '⿁': '鬼', '⿂': '鱼', '⿃': '鸟', '⿄': '卤', '⿅': '鹿', '⿆': '麦',
  '⿇': '麻', '⿈': '黄', '⿉': '黍', '⿊': '黑', '⿋': '黹', '⿌': '黾', '⿍': '鼎', '⿎': '鼓',
  '⿏': '鼠', '⿐': '鼻', '⿑': '齐', '⿒': '齿', '⿓': '龙', '⿔': '龟', '⿕': '龠',
  '᯿': '重'
};

function cleanText(raw, maxLen = 420) {
  let s = String(raw || '').normalize('NFKC');
  s = s.replace(KANGXI_RE, ch => KANGXI_MAP[ch] || ch);
  s = s.replace(/᯿/g, '重');
  s = s.replace(/\*\*(.*?)\*\*/g, '$1');
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  s = s.replace(/\[IMAGE:[^\]]+\]/g, '');
  s = s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastStop = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'), cut.lastIndexOf('. '));
  if (lastStop > maxLen * 0.55) return cut.slice(0, lastStop + 1).trim();
  return cut.trim() + '…';
}

function normKey(s) {
  return String(s || '')
    .normalize('NFKC')
    .replace(KANGXI_RE, ch => KANGXI_MAP[ch] || ch)
    .toLowerCase()
    .replace(/[\s，。、“”"''：:；;（）()《》【】\[\]\-_/·・!！?？,.'`]/g, '');
}

function sha256(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest('hex');
}

function sqlEsc(val) {
  return `'${String(val ?? '').replace(/'/g, "''")}'`;
}

function makeCard({
  subject_key,
  category,
  title,
  prompt_text = '',
  content_text,
  memory_tip = '',
  difficulty_tier = '基础',
  priority_weight = 60,
  manual_node_id = '',
  source_q_id = '',
  dedupKeyOverride = ''
}) {
  const t = cleanText(title, 90);
  const c = cleanText(content_text, 420);
  if (t.length < 2 || c.length < 6) return null;
  const p = cleanText(prompt_text || `请准确背诵并默写核心要点：${t}`, 180);
  const m = cleanText(memory_tip, 200);
  const hashSrc = `${subject_key}::${dedupKeyOverride || normKey(t)}::${normKey(c).slice(0, 72)}`;
  const content_hash = sha256(hashSrc);
  return {
    item_id: `art_${subject_key}_${content_hash.slice(0, 20)}`,
    subject_key,
    category: cleanText(category, 40),
    title: t,
    prompt_text: p,
    content_text: c,
    memory_tip: m,
    difficulty_tier: ['基础', '中等', '拔高'].includes(difficulty_tier) ? difficulty_tier : '基础',
    priority_weight: Math.max(1, Math.min(100, Math.trunc(Number(priority_weight || 60)))),
    manual_node_id: String(manual_node_id || '').trim().slice(0, 64),
    source_q_id: String(source_q_id || '').trim().slice(0, 96),
    source_type: 'extracted_d1',
    content_hash
  };
}

function buildNodeMap(subjectKey) {
  const map = new Map();
  const nodes = FULL_MANUAL_CATALOG?.senior?.[subjectKey]?.flatNodes || [];
  for (const n of nodes) map.set(n.nodeId, n);
  return map;
}

// ==================== 1. 英语抽取 ====================
function extractEnglishCards() {
  const cards = [];
  const seenWordKey = new Set();

  const enRows = runD1Json(
    `SELECT q_id, manual_node_id, en_study_json FROM question_bank
     WHERE stage='senior' AND subject_key='en'
       AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       AND length(COALESCE(en_study_json,'')) > 50;`
  );
  for (const row of enRows) {
    let study;
    try { study = JSON.parse(row.en_study_json); } catch { continue; }
    for (const v of (Array.isArray(study?.vocabHandout) ? study.vocabHandout : [])) {
      const word = cleanText(v?.word || '', 60);
      if (!word || !/[A-Za-z]{2,}/.test(word)) continue;
      const wk = normKey(word);
      if (seenWordKey.has(wk)) continue;
      seenWordKey.add(wk);

      const parts = [
        cleanText(v?.phoneticPosMeaning || '', 140),
        v?.wordFamily ? `词族派生：${cleanText(v.wordFamily, 120)}` : '',
        v?.synonyms ? `同近义词：${cleanText(v.synonyms, 120)}` : ''
      ].filter(Boolean);
      if (!parts.length) continue;

      const etymRaw = cleanText(v?.etymology || '', 150);
      const isGenericEtym = /建议结合语境例句与同根派生词汇联动记忆/.test(etymRaw);
      const tipParts = [
        v?.confusable ? `易混对比：${cleanText(v.confusable, 100)}` : '',
        !isGenericEtym ? etymRaw : ''
      ].filter(Boolean);

      const card = makeCard({
        subject_key: 'en',
        category: '高频词汇与派生词',
        title: word,
        prompt_text: `请写出英文【${word}】的词性释义、常见派生词与同义替换：`,
        content_text: parts.join('｜'),
        memory_tip: tipParts.join('；'),
        difficulty_tier: '基础',
        priority_weight: 92,
        manual_node_id: row.manual_node_id || '',
        source_q_id: row.q_id || '',
        dedupKeyOverride: wk
      });
      if (card) cards.push(card);
    }
  }

  // 从 knowledge_base_docs 抽取英语高频短语与单元核心词汇
  const kbRows = runD1Json(
    `SELECT doc_id, manual_node_id, title, content_markdown FROM knowledge_base_docs
     WHERE stage='senior' AND subject_key='en'
     ORDER BY doc_id;`
  );
  for (const doc of kbRows) {
    const docTitle = cleanText(doc.title || '', 100);
    if (!/(短语|单词|背诵|检测|汇总)/.test(docTitle)) continue;
    const rawLines = String(doc.content_markdown || '').split(/\r?\n/);
    for (const rawLine of rawLines) {
      let line = cleanText(rawLine, 240);
      if (!line || line.length < 6) continue;
      if (/^(Unit\s+\d|第|红对勾|讲与练|目录|Ⅰ\.|Ⅱ\.|\(Ⅰ\)|\[ 例|（\s*教材)/i.test(line)) continue;
      if (!/[\u4e00-\u9fff]/.test(line) || !/[A-Za-z]{2,}/.test(line)) continue;

      // 匹配 "143. in consideration of (=...) 由于" 或 "1．athlete n．运动员" 或 "8 vital adj.必不可少的"
      let m = line.match(/^(?:\d+\s*[\.\．、)]\s*)?([A-Za-z][A-Za-z\s…'’\-\/().~]{1,55}?)(?=\s*(?:\(=|\(|\/|n\.|v\.|vt\.|vi\.|adj\.|adv\.|prep\.|conj\.|pron\.|num\.|[\u4e00-\u9fff]))(.*)$/);
      if (!m) continue;
      const head = cleanText(m[1], 65).replace(/[\s.]+$/, '');
      let rest = cleanText(m[2], 180);
      if (!head || head.length < 2 || head.split(/\s+/).length > 7) continue;
      if (!/[\u4e00-\u9fff]{2,}/.test(rest)) continue;
      // 剔除明显整句例句（超过 45 字符英文或句末有句号且无释义格式）
      if (head.length > 42 && /[.!?]$/.test(head)) continue;

      const wk = normKey(head);
      if (!wk || seenWordKey.has(wk)) continue;
      seenWordKey.add(wk);

      const isPhrase = /\s/.test(head);
      const card = makeCard({
        subject_key: 'en',
        category: isPhrase ? '核心重点短语' : '高频词汇与派生词',
        title: head,
        prompt_text: isPhrase
          ? `请默写英语固定短语【${head}】的中文释义及常见搭配：`
          : `请写出英语单词【${head}】的核心词义：`,
        content_text: `${head}：${rest}`,
        memory_tip: `来源讲义：${docTitle}`.slice(0, 120),
        difficulty_tier: '基础',
        priority_weight: isPhrase ? 82 : 76,
        manual_node_id: doc.manual_node_id || '',
        source_q_id: '',
        dedupKeyOverride: wk
      });
      if (card) cards.push(card);
    }
  }
  return cards;
}

// ==================== 2. 政治抽取 ====================
function extractPoliticsCards() {
  const cards = [];
  const seenTitleOrContent = new Set();
  const polRows = runD1Json(
    `SELECT q_id, manual_node_id, politics_study_json FROM question_bank
     WHERE stage='senior' AND subject_key='politics'
       AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       AND length(COALESCE(politics_study_json,'')) > 50
     ORDER BY q_id;`
  );

  for (const row of polRows) {
    let study;
    try { study = JSON.parse(row.politics_study_json); } catch { continue; }
    const trace = study?.textbookTrace || {};
    const bookLesson = [trace.book, trace.lesson].filter(Boolean).join(' · ');

    for (const rec of (Array.isArray(study?.recitationSummary) ? study.recitationSummary : [])) {
      const title = cleanText(rec?.title || '', 80);
      const content = cleanText(rec?.content || '', 380);
      if (!title || content.length < 18) continue;
      const ck = `rec::${normKey(title).slice(0, 35)}::${normKey(content).slice(0, 40)}`;
      if (seenTitleOrContent.has(ck)) continue;
      seenTitleOrContent.add(ck);
      const card = makeCard({
        subject_key: 'politics',
        category: '政治必背核心要点',
        title,
        prompt_text: `请默写并表述【${title}】的核心教材原理与得分术语：`,
        content_text: content,
        memory_tip: bookLesson,
        difficulty_tier: '基础',
        priority_weight: 92,
        manual_node_id: row.manual_node_id || '',
        source_q_id: row.q_id || '',
        dedupKeyOverride: normKey(title)
      });
      if (card) cards.push(card);
    }

    for (const conf of (Array.isArray(study?.confusableAndRelated) ? study.confusableAndRelated : [])) {
      const title = cleanText(conf?.title || '', 80);
      const dist = cleanText(conf?.distinction || '', 340);
      if (!title || dist.length < 18) continue;
      const ck = `conf::${normKey(title).slice(0, 40)}`;
      if (seenTitleOrContent.has(ck)) continue;
      seenTitleOrContent.add(ck);
      const card = makeCard({
        subject_key: 'politics',
        category: '政治易混概念辨析',
        title,
        prompt_text: `易错排雷：请清晰辨析【${title}】的设题陷阱与判断标准：`,
        content_text: dist,
        memory_tip: bookLesson,
        difficulty_tier: '中等',
        priority_weight: 84,
        manual_node_id: row.manual_node_id || '',
        source_q_id: row.q_id || '',
        dedupKeyOverride: ck
      });
      if (card) cards.push(card);
    }
  }
  return cards;
}

// ==================== 3. 历史抽取 ====================
function extractHistoryCards() {
  const histNodeMap = buildNodeMap('hist');
  const timelineBuckets = new Map();
  const overviewPerNode = new Map();
  const stickyCandidates = [];
  const seenSticky = new Set();

  let offset = 0;
  const pageSize = 300;
  while (true) {
    const rows = runD1Json(
      `SELECT q_id, manual_node_id, hist_study_json FROM question_bank
       WHERE stage='senior' AND subject_key='hist'
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
         AND length(COALESCE(hist_study_json,'')) > 50
       ORDER BY q_id LIMIT ${pageSize} OFFSET ${offset};`
    );
    if (!rows.length) break;

    for (const row of rows) {
      let study;
      try { study = JSON.parse(row.hist_study_json); } catch { continue; }
      const trace = study?.textbookTrace || {};
      const nodeObj = row.manual_node_id ? histNodeMap.get(row.manual_node_id) : null;
      const traceStr = [trace.book, trace.lesson].filter(Boolean).join(' · ');

      // A. 时间线汇总计数
      for (const tl of (Array.isArray(study?.timeline) ? study.timeline : [])) {
        const year = cleanText(tl?.year || '', 26);
        const event = cleanText(tl?.event || '', 55);
        const sig = cleanText(tl?.significance || '', 180);
        if (year.length < 2 || event.length < 3 || sig.length < 8) continue;
        const tk = `${normKey(year)}::${normKey(event)}`;
        if (!timelineBuckets.has(tk)) {
          timelineBuckets.set(tk, {
            freq: 0,
            year,
            event,
            sig,
            manualNodeId: row.manual_node_id || '',
            sourceQId: row.q_id || '',
            traceStr
          });
        }
        const b = timelineBuckets.get(tk);
        b.freq += 1;
        if (sig.length > b.sig.length && sig.length <= 160) b.sig = sig;
        if (!b.traceStr && traceStr) b.traceStr = traceStr;
      }

      // B. 史实概要按节点精选（每节点取 1 条结构完整、最精炼概括）
      const nid = row.manual_node_id || '';
      const ov = study?.coreOverview || {};
      if (nid && !overviewPerNode.has(nid)) {
        const bg = cleanText(ov.background || '', 110);
        const ms = cleanText(ov.measures || '', 130);
        const imp = cleanText(ov.impact || '', 110);
        const parts = [
          bg ? `背景：${bg}` : '',
          ms ? `内容/措施：${ms}` : '',
          imp ? `影响：${imp}` : ''
        ].filter(Boolean);
        if (parts.length >= 2) {
          const nodeLabel = nodeObj ? `${nodeObj.chapterTitle || ''} · ${nodeObj.title}` : (trace.lesson || nid);
          overviewPerNode.set(nid, {
            title: cleanText(`${nodeLabel}·史实主干`, 85),
            content: cleanText(parts.join(' '), 340),
            memoryTip: cleanText(
              [traceStr, ov.figures ? `核心人物：${cleanText(ov.figures, 60)}` : ''].filter(Boolean).join('｜'),
              180
            ),
            manualNodeId: nid,
            sourceQId: row.q_id || ''
          });
        }
      }

      // C. stickyNotes 去重候选
      for (const sn of (Array.isArray(study?.stickyNotes) ? study.stickyNotes : [])) {
        let sTitle = cleanText(sn?.title || '', 70);
        const sContent = cleanText(sn?.content || '', 260);
        if (sContent.length < 22) continue;
        if (/^(高频命题陷阱|易混概念辨析|高频命题陷阱与易混概念辨析)/.test(sTitle)) {
          const ctx = trace.subheading || trace.lesson || (nodeObj ? nodeObj.title : '');
          if (ctx) sTitle = cleanText(`${ctx}·易混辨析`, 75);
        }
        const sk = normKey(sContent).slice(0, 55);
        if (!sk || seenSticky.has(sk)) continue;
        seenSticky.add(sk);
        stickyCandidates.push({
          title: sTitle || '历史核心易混概念辨析',
          content: sContent,
          memoryTip: traceStr,
          manualNodeId: nid,
          sourceQId: row.q_id || ''
        });
      }
    }

    if (rows.length < pageSize) break;
    offset += pageSize;
  }

  const cards = [];
  const sortedTimeline = [...timelineBuckets.values()]
    .sort((a, b) => b.freq - a.freq || b.sig.length - a.sig.length)
    .slice(0, 550);

  for (const tl of sortedTimeline) {
    const card = makeCard({
      subject_key: 'hist',
      category: '历史高频时间线',
      title: `${tl.year} · ${tl.event}`,
      prompt_text: `请背诵历史坐标【${tl.year} · ${tl.event}】的核心历史意义：`,
      content_text: tl.sig,
      memory_tip: [tl.traceStr, `题库高频涉及 ${tl.freq} 次`].filter(Boolean).join('｜'),
      difficulty_tier: '基础',
      priority_weight: Math.min(100, 62 + tl.freq * 4),
      manual_node_id: tl.manualNodeId,
      source_q_id: tl.sourceQId,
      dedupKeyOverride: `tl::${normKey(tl.year)}::${normKey(tl.event)}`
    });
    if (card) cards.push(card);
  }

  for (const ov of overviewPerNode.values()) {
    const card = makeCard({
      subject_key: 'hist',
      category: '历史史实概要',
      title: ov.title,
      prompt_text: `请梳理【${ov.title}】的背景、核心内容与历史影响：`,
      content_text: ov.content,
      memory_tip: ov.memoryTip,
      difficulty_tier: '中等',
      priority_weight: 86,
      manual_node_id: ov.manualNodeId,
      source_q_id: ov.sourceQId
    });
    if (card) cards.push(card);
  }

  // 每节点最多取 2 条高频易混避坑，总计上限 260 条保证精炼
  const stickyPerNode = new Map();
  let stickyAdded = 0;
  for (const st of stickyCandidates) {
    const cnt = stickyPerNode.get(st.manualNodeId) || 0;
    if (st.manualNodeId && cnt >= 2) continue;
    if (stickyAdded >= 260) break;
    const card = makeCard({
      subject_key: 'hist',
      category: '历史易混避坑',
      title: st.title,
      prompt_text: `考场避坑：请明确区分【${st.title}】的关键差异：`,
      content_text: st.content,
      memory_tip: st.memoryTip,
      difficulty_tier: '中等',
      priority_weight: 76,
      manual_node_id: st.manualNodeId,
      source_q_id: st.sourceQId
    });
    if (card) {
      cards.push(card);
      stickyPerNode.set(st.manualNodeId, cnt + 1);
      stickyAdded += 1;
    }
  }
  return cards;
}

// ==================== 4. 地理抽取 ====================
function parseGeoSections(analysisText) {
  const txt = String(analysisText || '');
  const parts = txt.split(/(【[^】]+】)/g);
  const map = {};
  let current = '';
  for (const p of parts) {
    if (/^【[^】]+】$/.test(p)) {
      current = p.slice(1, -1).trim();
    } else if (current) {
      map[current] = ((map[current] || '') + '\n' + p).trim();
    }
  }
  return map;
}

function extractGeographyCards() {
  const geoNodeMap = buildNodeMap('geo');
  const cards = [];
  const subjCountByNode = new Map();
  const objDoneNodes = new Set();
  const seenDigest = new Set();

  let offset = 0;
  const pageSize = 350;
  while (true) {
    const rows = runD1Json(
      `SELECT q_id, manual_node_id, question_type, analysis_text FROM question_bank
       WHERE stage='senior' AND subject_key='geo'
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
         AND length(COALESCE(analysis_text,'')) > 150
       ORDER BY CASE WHEN question_type != '选择' THEN 0 ELSE 1 END, q_id
       LIMIT ${pageSize} OFFSET ${offset};`
    );
    if (!rows.length) break;

    for (const row of rows) {
      const nid = row.manual_node_id || '';
      const nodeObj = nid ? geoNodeMap.get(nid) : null;
      const nodeLabel = nodeObj ? cleanText(nodeObj.title, 48) : nid;
      const secs = parseGeoSections(row.analysis_text);
      const trace = cleanText(secs['人教版高中地理教材溯源'] || '', 130);
      const isSubjective = row.question_type !== '选择';

      if (isSubjective) {
        const curCnt = subjCountByNode.get(nid) || 0;
        if (nid && curCnt >= 2) continue;
        const scoring = cleanText(secs['评分细则拆解与踩点诊断'] || '', 310);
        const process = cleanText(secs['地理过程与因果链推演'] || '', 300);
        const body = scoring.length >= 40 ? scoring : process;
        if (body.length < 35) continue;

        const dk = normKey(body).slice(0, 60);
        if (seenDigest.has(dk)) continue;
        seenDigest.add(dk);

        const idxTag = curCnt > 0 ? `（变式视角${curCnt + 1}）` : '';
        const card = makeCard({
          subject_key: 'geo',
          category: '地理核心答题模板',
          title: `${nodeLabel}｜主观题踩分模板${idxTag}`,
          prompt_text: `请默写【${nodeLabel}】主观综合题的高频踩分维度与因果分析句式：`,
          content_text: body,
          memory_tip: trace ? `教材溯源：${trace}` : '',
          difficulty_tier: '中等',
          priority_weight: 92,
          manual_node_id: nid,
          source_q_id: row.q_id || '',
          dedupKeyOverride: `geo_tpl::${dk}`
        });
        if (card) {
          cards.push(card);
          subjCountByNode.set(nid, curCnt + 1);
          objDoneNodes.add(nid);
        }
      } else {
        if (!nid || objDoneNodes.has(nid)) continue;
        const process = cleanText(secs['地理过程与因果链推演'] || '', 280);
        const summary = cleanText(secs['高考名师延展与思维升华'] || '', 260);
        const body = process.length >= 45 ? process : summary;
        if (body.length < 40) continue;

        const dk = normKey(body).slice(0, 60);
        if (seenDigest.has(dk)) continue;
        seenDigest.add(dk);

        const card = makeCard({
          subject_key: 'geo',
          category: '地理核心规律与因果链',
          title: `${nodeLabel}｜核心地理原理`,
          prompt_text: `请推导【${nodeLabel}】的核心地理演变过程与因果链条：`,
          content_text: body,
          memory_tip: trace ? `教材溯源：${trace}` : '',
          difficulty_tier: '基础',
          priority_weight: 82,
          manual_node_id: nid,
          source_q_id: row.q_id || '',
          dedupKeyOverride: `geo_law::${dk}`
        });
        if (card) {
          cards.push(card);
          objDoneNodes.add(nid);
        }
      }
    }

    if (rows.length < pageSize) break;
    offset += pageSize;
  }
  return cards;
}

function writeAndApplyChunks(allCards) {
  if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });
  const chunkSize = 150;
  const createdFiles = [];
  for (let i = 0; i < allCards.length; i += chunkSize) {
    const slice = allCards.slice(i, i + chunkSize);
    const sqlLines = slice.map(c =>
      `INSERT OR IGNORE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash) VALUES (${[
        sqlEsc(c.item_id),
        sqlEsc(c.subject_key),
        sqlEsc(c.category),
        sqlEsc(c.title),
        sqlEsc(c.prompt_text),
        sqlEsc(c.content_text),
        sqlEsc(c.memory_tip),
        sqlEsc(c.difficulty_tier),
        c.priority_weight,
        sqlEsc(c.manual_node_id),
        sqlEsc(c.source_q_id),
        sqlEsc(c.source_type),
        sqlEsc(c.content_hash)
      ].join(', ')});`
    );
    const fName = path.join(TMP_DIR, `art_recitation_seed_${String(Math.floor(i / chunkSize) + 1).padStart(3, '0')}.sql`);
    fs.writeFileSync(fName, sqlLines.join('\n'), 'utf8');
    createdFiles.push(fName);
  }

  console.log(`Prepared ${allCards.length} deduplicated cards across ${createdFiles.length} SQL chunks.`);
  if (DRY_RUN) return;

  for (let idx = 0; idx < createdFiles.length; idx++) {
    const f = createdFiles[idx];
    runD1File(f);
    console.log(`Executed chunk ${idx + 1}/${createdFiles.length}: ${path.basename(f)}`);
    try { fs.unlinkSync(f); } catch {}
  }
}

function main() {
  console.log('Extracting English cards from D1 ...');
  const enCards = extractEnglishCards();
  console.log(`  en extracted: ${enCards.length}`);

  console.log('Extracting Politics cards from D1 ...');
  const polCards = extractPoliticsCards();
  console.log(`  politics extracted: ${polCards.length}`);

  console.log('Extracting History cards from D1 ...');
  const histCards = extractHistoryCards();
  console.log(`  hist extracted: ${histCards.length}`);

  console.log('Extracting Geography cards from D1 ...');
  const geoCards = extractGeographyCards();
  console.log(`  geo extracted: ${geoCards.length}`);

  // 全局再按 content_hash 去重
  const uniqueMap = new Map();
  for (const c of [...enCards, ...polCards, ...histCards, ...geoCards]) {
    if (!uniqueMap.has(c.content_hash)) uniqueMap.set(c.content_hash, c);
  }
  const allCards = [...uniqueMap.values()];
  writeAndApplyChunks(allCards);

  if (!DRY_RUN) {
    const dbCounts = runD1Json(
      `SELECT subject_key, category, COUNT(*) AS cnt FROM art_recitation_bank GROUP BY subject_key, category ORDER BY subject_key, cnt DESC;`
    );
    console.log('=== D1 art_recitation_bank COUNTS ===');
    console.log(JSON.stringify(dbCounts, null, 2));
  }
}

main();

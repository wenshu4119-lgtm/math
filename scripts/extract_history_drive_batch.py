#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
铭师学习规划平台 (mrxu.uk) - 高中历史第二步（6个分册批次）Google 云盘真实题源提取器
仅读取 Google 云盘 .docx（2021-2025高考真题解析卷 / 高考解密专题 / 统编单元测试解析版 / 同步练习含答案版），
输出结构化候选 JSON 至 .ingest_state/，严禁在未通过 600 字六维防偷懒门禁前写库。

用法：
  python scripts/extract_history_drive_batch.py --mode=gaokao
  python scripts/extract_history_drive_batch.py --batch=1
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import docx
from docx.oxml.ns import qn

PROJECT_ROOT = Path(__file__).resolve().parent.parent
STATE_DIR = PROJECT_ROOT / ".ingest_state"
DRIVE_HIST_ROOT = Path(r"G:\我的云端硬盘\高中资料汇总2\历史")

GAOKAO_WORD_ROOT = DRIVE_HIST_ROOT / "真题试卷" / "历史高考真题" / "【新·Word版】2008-2025·高考历史真题" / "版本3：历史（按年份分类）2008-2025"
JINGYOU_ROOT = DRIVE_HIST_ROOT / "作业小练" / "高考复习专题" / "2025《高考解密汇编：考点篇、题型篇、压轴篇》历史"
UNIT_TEST_ROOT = DRIVE_HIST_ROOT / "专题测验" / "高中课程学习专题" / "单元测试试题"
SYNC_ROOT = DRIVE_HIST_ROOT / "作业小练" / "高中历史学习专题" / "同步练习"
AFTER_CLASS_ROOT = DRIVE_HIST_ROOT / "作业小练" / "高中历史学习专题" / "课后基础习题训练"
MOCK_ROOT = DRIVE_HIST_ROOT / "真题试卷" / "高考、模拟卷"

# 6 批次精准来源映射
BATCH_SOURCE_CONFIG: Dict[int, Dict[str, Any]] = {
    1: {
        "name": "批次1：《纲要上》古代史（第1-14课）",
        "chapters": [1, 2, 3, 4],
        "unit_dirs": [
            UNIT_TEST_ROOT / "必修上" / "第一单元 从中华文明起源到秦汉统一多民族封建国家的建立与巩固（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第一单元 从中华文明起源到秦汉统一多民族封建国家的建立与巩固（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第二单元 三国两晋南北朝的民族交融与隋唐统一多民族封建国家的发展（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第二单元 三国两晋南北朝的民族交融与隋唐统一多民族封建国家的发展（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第三单元 辽宋夏金多民族政权的并立与元朝的统一（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第三单元 辽宋夏金多民族政权的并立与元朝的统一（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第四单元 明清中国版图的奠定与面临的挑战（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第四单元 明清中国版图的奠定与面临的挑战（基础过关）",
        ],
        "topic_keywords": ["先秦", "秦汉", "魏晋", "隋唐", "两宋", "辽宋", "元朝", "明清", "中华文明", "早期国家"],
        "sync_book": "必修上",
        "lesson_range": (1, 15),
    },
    2: {
        "name": "批次2：《纲要上》近现代史（第15-30课）",
        "chapters": [5, 6, 7, 8, 9, 10, 11],
        "unit_dirs": [
            UNIT_TEST_ROOT / "必修上" / "第五单元 晚清时期的内忧外患与救亡图存（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第五单元 晚清时期的内忧外患与救亡图存（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第六单元 辛亥革命与中华民国的建立（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第六单元 辛亥革命与中华民国的建立（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第七单元 中国共产党成立与新民主主义革命兴起（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第七单元 中国共产党成立与新民主主义革命兴起（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第八单元 中华民族的抗日战争和人民解放战争（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第八单元 中华民族的抗日战争和人民解放战争（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第九单元 中华人民共和国成立和社会主义革命与建设（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第九单元 中华人民共和国成立和社会主义革命与建设（基础过关）",
            UNIT_TEST_ROOT / "必修上" / "第十单元 改革开放与社会主义现代化建设新时期（能力提升）",
            UNIT_TEST_ROOT / "必修上" / "第十单元 改革开放与社会主义现代化建设新时期（基础过关）",
        ],
        "topic_keywords": ["晚清", "鸦片战争", "洋务", "戊戌", "辛亥", "五四", "中国共产党", "抗日战争", "解放战争", "新中国", "改革开放", "社会主义"],
        "sync_book": "必修上",
        "lesson_range": (16, 30),
    },
    3: {
        "name": "批次3：《纲要下》世界史（第1-23课）",
        "chapters": [12, 13, 14, 15, 16, 17, 18, 19, 20],
        "unit_dirs": [UNIT_TEST_ROOT / "必修下"],
        "topic_keywords": ["世界", "古代文明", "中古", "新航路", "殖民", "文艺复兴", "启蒙", "资本主义制度", "工业革命", "马克思主义", "一战", "二战", "十月革命", "冷战", "全球化"],
        "sync_book": "必修下",
        "lesson_range": (1, 24),
    },
    4: {
        "name": "批次4：《选必1》国家制度与社会治理",
        "chapters": [21, 22, 23, 24, 25, 26],
        "unit_dirs": [UNIT_TEST_ROOT / "选修一"],
        "topic_keywords": ["国家制度", "社会治理", "政治制度", "选官", "科举", "法律与教化", "民族关系", "外交", "货币", "赋税", "户籍", "基层治理"],
        "sync_book": "选修一",
        "lesson_range": (1, 20),
    },
    5: {
        "name": "批次5：《选必2》经济与社会生活",
        "chapters": [27, 28, 29, 30, 31, 32],
        "unit_dirs": [UNIT_TEST_ROOT / "选修二"],
        "topic_keywords": ["经济与社会生活", "食物生产", "劳作方式", "商业贸易", "村落", "城市", "交通", "医疗", "公共卫生"],
        "sync_book": "选修二",
        "lesson_range": (1, 20),
    },
    6: {
        "name": "批次6：《选必3》文化交流与高三二轮融通",
        "chapters": [33, 34, 35, 36, 37, 38],
        "unit_dirs": [UNIT_TEST_ROOT / "选修三"],
        "topic_keywords": ["文化交流", "中华文化", "世界文化", "人口迁徙", "商路", "战争与文化", "文化传承", "选择题", "材料题", "压轴"],
        "sync_book": "选修三",
        "lesson_range": (1, 20),
    },
}

Q_START_RE = re.compile(r"^\s*(\d{1,2})\s*[．.、]\s*(.+)$")
OPT_LINE_RE = re.compile(r"^\s*([A-D])\s*[．.、\s]\s*(.+)$")
OPT_SPLIT_RE = re.compile(r"(?:^|[\s\t\u3000\xa0]|(?<=[\u4e00-\u9fa5”’）)。；，！？\d\u2460-\u2469]))([A-D])\s*[．.、]\s*")
INLINE_ANS_RE = re.compile(r"^\s*【\s*(?:答案|参考答案)\s*】\s*(.*)$")
INLINE_ANA_RE = re.compile(r"^\s*【\s*(?:解析|详解|解答|分析|答案详解|试题分析)\s*】\s*(.*)$")
INLINE_END_TAG_RE = re.compile(r"^\s*【\s*(?:点睛|点评|考点|知识点|难度|来源)\s*】")
SEP_ANS_HEAD_RE = re.compile(r"^(?:.*答案(?:与(?:试题)?解析|及解析)?|参考答案.*|【答案与解析】)\s*$")
BOILERPLATE_RE = re.compile(
    r"^(?:绝密★启用前|注意事项[：:]|本试卷|第[ⅠⅡI12]+卷|班级[_\s]+姓名|（考试时间|"
    r"[一二三四五六七八九十]+[．.、]\s*(?:选择题|非选择题|材料分析题|论述题|综合题)|"
    r"请在各题|回答第[ⅠⅡI12]+卷|[（(]\s*\d+\s*分\s*[）)]\s*$|"
    r"(?:\d+\s*[．.、]\s*)?(?:答卷前[，,]?考生|考试结束后[，,]?将本试卷|回答选择题时[，,]?选出|回答非选择题时))"
)
DRAWING_REF_RE = re.compile(r"(?:下|左|右|上|该|此|见|观察)?(?:图|漫画|示意图|地图|曲线图|柱状图|折线图|饼状图)[一二三四1234\d]*[为所示中据]|材料[一二三]?\s*(?:\n|$)")


def clean_ws(s: str) -> str:
    return re.sub(r"[ \u3000\xa0\t]+", " ", s or "").strip()


def has_xml_image(el) -> bool:
    return bool(el.findall(f".//{qn('w:drawing')}") or el.findall(".//{urn:schemas-microsoft-com:vml}imagedata"))


def parse_table_rows(tbl_el) -> List[List[str]]:
    rows = []
    for tr in tbl_el.findall(qn("w:tr")):
        cells = []
        for tc in tr.findall(qn("w:tc")):
            txt = " ".join(clean_ws("".join(t.text or "" for t in p.iter() if t.tag == qn("w:t"))) for p in tc.findall(qn("w:p")))
            cells.append(clean_ws(txt))
        if any(cells):
            rows.append(cells)
    return rows


def is_option_table(rows: List[List[str]]) -> bool:
    flat = " ".join(" ".join(r) for r in rows)
    return all(re.search(rf"(?:^|\s){l}\s*[．.、]", flat) for l in ("A", "B", "C", "D"))


def is_answer_sheet_table(rows: List[List[str]]) -> bool:
    if not rows:
        return False
    first = " ".join(rows[0])
    if "题号" in first and any(c.isdigit() for c in first):
        return True
    if all(len(c) <= 4 for r in rows for c in r if c) and len(rows) <= 3:
        return True
    return False


def iter_docx_blocks(doc_path: Path) -> List[Dict[str, Any]]:
    doc = docx.Document(str(doc_path))
    blocks: List[Dict[str, Any]] = []
    for child in doc.element.body:
        tag = child.tag
        if tag == qn("w:p"):
            txt = clean_ws("".join(el.text or "" for el in child.iter() if el.tag == qn("w:t")))
            img = has_xml_image(child)
            if txt or img:
                blocks.append({"type": "p", "text": txt, "has_img": img})
        elif tag == qn("w:tbl"):
            rows = parse_table_rows(child)
            img = has_xml_image(child)
            if not rows and not img:
                continue
            if is_answer_sheet_table(rows):
                continue
            if rows and is_option_table(rows):
                for r in rows:
                    joined = "   ".join(c for c in r if c)
                    if joined:
                        blocks.append({"type": "p", "text": joined, "has_img": img})
            elif rows:
                md_lines = [" | ".join(r) for r in rows]
                blocks.append({"type": "tbl", "text": "[表格材料]\n" + "\n".join(md_lines), "has_img": img})
            elif img:
                blocks.append({"type": "p", "text": "", "has_img": True})
    return blocks


def extract_options_from_lines(lines: List[str]) -> Tuple[List[str], List[str]]:
    """从文本行列表中分离题干行与 A/B/C/D 选项列表"""
    stem_lines: List[str] = []
    opts_map: Dict[str, str] = {}
    cur_opt: Optional[str] = None

    for ln in lines:
        s = clean_ws(ln)
        if not s:
            continue
        # 检查单行是否包含多个选项，如 "A.xxxB.yyy C.zzzD.www"
        hits = list(OPT_SPLIT_RE.finditer(s))
        # 若首个命中之前有题干且后续出现连续 A..D，也拆分
        if hits and (hits[0].start() == 0 or (len(hits) >= 2 and hits[0].group(1) == "A")):
            prefix = s[:hits[0].start()].strip()
            if prefix and cur_opt is None:
                stem_lines.append(prefix)
            for idx, m in enumerate(hits):
                letter = m.group(1)
                start = m.end()
                end = hits[idx + 1].start() if idx + 1 < len(hits) else len(s)
                val = s[start:end].strip()
                if letter in opts_map and cur_opt == letter:
                    opts_map[letter] = (opts_map[letter] + " " + val).strip()
                else:
                    opts_map[letter] = val
                cur_opt = letter
            continue
        m_one = OPT_LINE_RE.match(s)
        if m_one:
            opts_map[m_one.group(1)] = m_one.group(2).strip()
            cur_opt = m_one.group(1)
            continue
        if cur_opt and len(opts_map) < 4 and not s.startswith("材料"):
            opts_map[cur_opt] = (opts_map[cur_opt] + " " + s).strip()
        else:
            stem_lines.append(s)

    if len(opts_map) == 4 and all(k in opts_map for k in ("A", "B", "C", "D")):
        return stem_lines, [f"{k}. {opts_map[k]}" for k in ("A", "B", "C", "D")]
    return lines, []


def parse_inline_blocks(blocks: List[Dict[str, Any]], source_name: str, source_path: str, tier: str, book_hint: str) -> List[Dict[str, Any]]:
    """解析【答案】/【解析】或【解答】/故选 紧跟在每题之后的文稿"""
    # 若存在“参考答案与试题解析”且后半部分重复题干+【解答】，直接从该行之后开始解析
    sep_idx = -1
    for i, b in enumerate(blocks):
        if b["type"] == "p" and SEP_ANS_HEAD_RE.match(b["text"]):
            tail_txt = "\n".join(x["text"] for x in blocks[i + 1 : i + 40])
            if "【解答】" in tail_txt or "【答案】" in tail_txt:
                sep_idx = i + 1
            break
    work_blocks = blocks[sep_idx:] if sep_idx >= 0 else blocks

    questions: List[Dict[str, Any]] = []
    cur: Optional[Dict[str, Any]] = None
    mode = "stem"  # stem | ans | ana | ignore

    def flush_cur():
        nonlocal cur
        if not cur:
            return
        stem_lines, opts = extract_options_from_lines(cur["body_lines"])
        stem_text = "\n".join(stem_lines).strip()
        ans = clean_ws(" ".join(cur["ans_lines"]))
        ana = "\n".join(cur["ana_lines"]).strip()

        # 菁优格式提取 "故选：C。"
        if not ans and ana:
            m_g = re.search(r"故选\s*[：:]\s*([A-D])", ana)
            if m_g:
                ans = m_g.group(1)

        # 清除答案中的多余符号（选择题只取 A-D）
        if len(opts) == 4:
            m_l = re.search(r"\b([A-D])\b", ans.upper())
            ans = m_l.group(1) if m_l else ""

        q_type = "选择" if len(opts) == 4 else "解答"
        if cur["has_img"] and not cur["has_tbl"]:
            # 若包含内嵌图片且选项为纯 A/B/C/D 占位符或题干明确指代“下图/如图”且字数偏少，跳过防残题
            if len(opts) == 4 and all(re.fullmatch(r"[A-D]\.\s*[A-D]", o) for o in opts):
                cur = None
                return
            if DRAWING_REF_RE.search(stem_text):
                cur = None
                return

        if q_type == "选择":
            if len(stem_text) < 20 or len(opts) != 4 or ans not in ("A", "B", "C", "D"):
                cur = None
                return
        else:
            if len(stem_text) < 55 or len(ans) < 15:
                cur = None
                return

        sig = hashlib.sha1(f"{re.sub(r'\\s+', '', stem_text)}|{'|'.join(opts)}".encode("utf-8")).hexdigest()[:16]
        questions.append({
            "candId": f"drv_{sig}",
            "questionType": q_type,
            "stem": stem_text,
            "options": opts,
            "answer": ans,
            "existingAnalysis": ana,
            "sourceFileName": source_name,
            "sourcePath": source_path,
            "tier": tier,
            "bookHint": book_hint,
        })
        cur = None

    for b in work_blocks:
        t = b["text"]
        if b["type"] == "p" and BOILERPLATE_RE.match(t):
            continue

        m_ans = INLINE_ANS_RE.match(t) if b["type"] == "p" else None
        if m_ans and cur is not None:
            mode = "ans"
            if m_ans.group(1).strip():
                cur["ans_lines"].append(m_ans.group(1).strip())
            continue

        m_ana = INLINE_ANA_RE.match(t) if b["type"] == "p" else None
        if m_ana and cur is not None:
            mode = "ana"
            if m_ana.group(1).strip():
                cur["ana_lines"].append(m_ana.group(1).strip())
            continue

        if b["type"] == "p" and INLINE_END_TAG_RE.match(t) and cur is not None:
            mode = "ignore"
            continue

        # 新题开始（排除材料内部编号“1.”在【答案】或【解析】模式内的误判）
        m_q = Q_START_RE.match(t) if b["type"] == "p" else None
        is_new_q = False
        if m_q:
            q_num = int(m_q.group(1))
            rest = m_q.group(2).strip()
            # 在解析区内，如果题干不以“（202x...）”或含括号且较短，仅当 mode=='stem' 或已经采集到答案或菁优格式含学年/模拟字样时开新题
            if mode in ("ans", "ana", "ignore") or cur is None:
                if 1 <= q_num <= 35 and (len(rest) >= 10 or re.match(r"^[（(]?\d{4}", rest)):
                    is_new_q = True
            elif mode == "stem" and cur is not None:
                # 只有在上一题已有选项，或当前像新试题标题（带括号年份/设问号）且上题已满一定长度时才切分
                prev_joined = "\n".join(cur["body_lines"])
                if re.search(r"[A-D]\s*[．.、]", prev_joined) and len(rest) >= 8:
                    is_new_q = True

        if is_new_q and m_q:
            flush_cur()
            cur = {
                "body_lines": [m_q.group(2).strip()],
                "ans_lines": [],
                "ana_lines": [],
                "has_img": b["has_img"],
                "has_tbl": False,
            }
            mode = "stem"
            continue

        if cur is None:
            continue

        if b["has_img"]:
            cur["has_img"] = True
        if b["type"] == "tbl":
            cur["has_tbl"] = True

        if mode == "stem":
            if t:
                cur["body_lines"].append(t)
        elif mode == "ans":
            if t:
                cur["ans_lines"].append(t)
        elif mode == "ana":
            if t:
                cur["ana_lines"].append(t)

    flush_cur()
    return questions


def parse_split_answer_doc(blocks: List[Dict[str, Any]], source_name: str, source_path: str, tier: str, book_hint: str) -> List[Dict[str, Any]]:
    """解析前半段题干 + 后半段集中答案（如同期练习/课后基础习题训练）"""
    sep_idx = -1
    for i, b in enumerate(blocks):
        if b["type"] == "p" and (SEP_ANS_HEAD_RE.match(b["text"]) or re.match(r"^答案与解析$|^参考答案$", b["text"])):
            sep_idx = i
            break
    if sep_idx <= 0:
        return []

    q_blocks = blocks[:sep_idx]
    a_blocks = blocks[sep_idx + 1 :]

    # 解析上半部分题目
    raw_qs: List[Dict[str, Any]] = []
    cur_q: Optional[Dict[str, Any]] = None
    sec_idx = 0
    last_qnum = 0

    for b in q_blocks:
        t = b["text"]
        if b["type"] == "p" and re.match(r"^(?:能力提升练|基础过关练|素能提升|分层训练)$", t):
            sec_idx += 1
            last_qnum = 0
            continue
        if b["type"] == "p" and BOILERPLATE_RE.match(t):
            continue
        m_q = Q_START_RE.match(t) if b["type"] == "p" else None
        if m_q and 1 <= int(m_q.group(1)) <= 35:
            qn_val = int(m_q.group(1))
            if qn_val == 1 and last_qnum >= 3:
                sec_idx += 1
            if cur_q:
                raw_qs.append(cur_q)
            cur_q = {
                "key": (sec_idx, qn_val),
                "body_lines": [m_q.group(2).strip()],
                "has_img": b["has_img"],
                "has_tbl": False,
            }
            last_qnum = qn_val
            continue
        if cur_q:
            if b["has_img"]:
                cur_q["has_img"] = True
            if b["type"] == "tbl":
                cur_q["has_tbl"] = True
            if t:
                cur_q["body_lines"].append(t)
    if cur_q:
        raw_qs.append(cur_q)

    # 解析下半部分答案（例如 "1.B 根据..." 或 "1.答案 B"）
    ans_map: Dict[Tuple[int, int], Tuple[str, str]] = {}
    a_sec = 0
    last_anum = 0
    cur_ak: Optional[Tuple[int, int]] = None
    cur_ans = ""
    cur_ana: List[str] = []

    def save_cur_ans():
        nonlocal cur_ak, cur_ans, cur_ana
        if cur_ak is None:
            return
        prev = ans_map.get(cur_ak, ("", ""))
        eff_ans = cur_ans or prev[0]
        eff_ana = "\n".join(cur_ana).strip() or prev[1]
        ans_map[cur_ak] = (eff_ans, eff_ana)
        cur_ak = None

    for b in a_blocks:
        t = b["text"]
        if b["type"] == "p" and re.match(r"^(?:能力提升练|基础过关练|素能提升|分层训练)$", t):
            save_cur_ans()
            a_sec += 1
            last_anum = 0
            continue
        m_range = re.match(r"^\s*(\d{1,2})\s*[-—～~－]\s*(\d{1,2})\s+([A-Da-d\s]+)$", t) if b["type"] == "p" else None
        if m_range:
            save_cur_ans()
            s_num, e_num = int(m_range.group(1)), int(m_range.group(2))
            letters = re.findall(r"[A-D]", m_range.group(3).upper())
            if len(letters) == (e_num - s_num + 1):
                if s_num == 1 and last_anum >= 3:
                    a_sec += 1
                for idx_l, ltr in enumerate(letters):
                    prev = ans_map.get((a_sec, s_num + idx_l), ("", ""))
                    ans_map[(a_sec, s_num + idx_l)] = (ltr, prev[1])
                last_anum = e_num
                continue
        m_a = re.match(r"^\s*(\d{1,2})\s*[．.、]\s*(?:【?答案】?\s*[：:]?\s*)?(?:(?:解析\s*[：:]\s*)?选\s*)?([A-D])?(.*)$", t) if b["type"] == "p" else None
        if m_a and 1 <= int(m_a.group(1)) <= 35:
            an_val = int(m_a.group(1))
            save_cur_ans()
            if an_val == 1 and last_anum >= 3 and (a_sec, 1) not in ans_map:
                a_sec += 1
            cur_ak = (a_sec, an_val)
            cur_ans = (m_a.group(2) or "").strip()
            rest = (m_a.group(3) or "").strip()
            cur_ana = [rest] if rest else []
            last_anum = an_val
            continue
        if cur_ak is not None and t:
            if not cur_ans:
                m_l = re.match(r"^【答案】\s*([A-D])", t)
                if m_l:
                    cur_ans = m_l.group(1)
                    continue
            cur_ana.append(t)
    save_cur_ans()

    # 对齐输出
    out: List[Dict[str, Any]] = []
    # 如果上面 sec_idx 没有在答案段重现，回退尝试单段匹配
    for rq in raw_qs:
        ans_pair = ans_map.get(rq["key"]) or ans_map.get((0, rq["key"][1]))
        if not ans_pair:
            continue
        ans, ana = ans_pair
        stem_lines, opts = extract_options_from_lines(rq["body_lines"])
        stem_text = "\n".join(stem_lines).strip()
        q_type = "选择" if len(opts) == 4 else "解答"
        if rq["has_img"] and not rq["has_tbl"] and DRAWING_REF_RE.search(stem_text):
            continue
        if q_type == "选择":
            if len(stem_text) < 28 or ans not in ("A", "B", "C", "D"):
                continue
        else:
            if len(stem_text) < 55 or len(ana) < 25:
                continue
            ans = ana if not ans else ans
        sig = hashlib.sha1(f"{re.sub(r'\\s+', '', stem_text)}|{'|'.join(opts)}".encode("utf-8")).hexdigest()[:16]
        out.append({
            "candId": f"drv_{sig}",
            "questionType": q_type,
            "stem": stem_text,
            "options": opts,
            "answer": ans,
            "existingAnalysis": ana,
            "sourceFileName": source_name,
            "sourcePath": source_path,
            "tier": tier,
            "bookHint": book_hint,
        })
    return out


def parse_docx_questions(doc_path: Path, tier: str, book_hint: str) -> List[Dict[str, Any]]:
    try:
        if doc_path.name.startswith("~$") or doc_path.stat().st_size > 15 * 1024 * 1024:
            return []
        blocks = iter_docx_blocks(doc_path)
    except Exception:
        return []
    res = parse_inline_blocks(blocks, doc_path.name, str(doc_path), tier, book_hint)
    if len(res) >= 2:
        return res
    split_res = parse_split_answer_doc(blocks, doc_path.name, str(doc_path), tier, book_hint)
    return split_res if len(split_res) > len(res) else res


def collect_gaokao_2021_2025() -> List[Dict[str, Any]]:
    files: List[Path] = []
    if GAOKAO_WORD_ROOT.exists():
        for year_dir in sorted(GAOKAO_WORD_ROOT.iterdir(), reverse=True):
            if year_dir.is_dir() and re.search(r"202[1-6]", year_dir.name):
                for f in sorted(year_dir.glob("*.docx")):
                    if "解析" in f.name or "含答案" in f.name:
                        files.append(f)
    all_qs: List[Dict[str, Any]] = []
    seen = set()
    for f in files:
        qs = parse_docx_questions(f, "gaokao_real", "高考真题")
        for q in qs:
            if q["candId"] in seen:
                continue
            seen.add(q["candId"])
            all_qs.append(q)
    return all_qs


def collect_batch_files(batch_no: int) -> List[Tuple[Path, str, str]]:
    cfg = BATCH_SOURCE_CONFIG[batch_no]
    selected: List[Tuple[Path, str, str]] = []
    seen_paths = set()

    def add_file(p: Path, tier: str, hint: str):
        sp = str(p)
        if sp in seen_paths or not p.is_file() or p.suffix.lower() != ".docx":
            return
        if re.search(r"原卷版|空白卷|学生版|答题卡|评分标准", p.name):
            return
        seen_paths.add(sp)
        selected.append((p, tier, hint))

    # 1. 菁优 2025 高考解密汇编（精准对应本批次关键词）
    if JINGYOU_ROOT.exists():
        for f in sorted(JINGYOU_ROOT.rglob("*.docx")):
            if any(k in f.name for k in cfg["topic_keywords"]):
                add_file(f, "jingyou_gaokao_topic", f.stem)

    # 2. 统编单元测试卷（解析版，优先能力提升，其次基础过关）
    for udir in cfg["unit_dirs"]:
        if not udir.exists():
            continue
        for f in sorted(udir.rglob("*.docx")):
            if "解析" in f.name or "答案" in f.name:
                hint = f"{udir.name} {f.stem}"
                add_file(f, "unit_test_parsed", hint)

    # 3. 统编同步练习（按课号过滤，补足空白课节节点）
    sync_book_dir = SYNC_ROOT / cfg["sync_book"]
    lo, hi = cfg["lesson_range"]
    if sync_book_dir.exists():
        for f in sorted(sync_book_dir.rglob("*.docx")):
            m_les = re.search(r"第(\d{1,2})课", f.name)
            if m_les and not (lo <= int(m_les.group(1)) <= hi):
                continue
            if "答案" in f.name or "解析" in f.name or "练" in f.name or "训" in f.name:
                add_file(f, "sync_lesson", f"{cfg['sync_book']} {f.stem}")

    # 4. 课后基础习题训练（若有）
    after_dirs = list(AFTER_CLASS_ROOT.glob("*")) if AFTER_CLASS_ROOT.exists() else []
    for ad in after_dirs:
        if not ad.is_dir():
            continue
        match_book = (
            (batch_no in (1, 2) and "必修（上）" in ad.name)
            or (batch_no == 3 and "必修（下）" in ad.name)
            or (batch_no == 4 and "选择性必修1" in ad.name)
            or (batch_no == 5 and "选择性必修2" in ad.name)
            or (batch_no == 6 and "选择性必修3" in ad.name)
        )
        if not match_book:
            continue
        for f in sorted(ad.rglob("*.docx")):
            m_les = re.search(r"第(\d{1,2})课", f.name)
            if m_les and not (lo <= int(m_les.group(1)) <= hi):
                continue
            add_file(f, "after_class_lesson", f"{ad.name} {f.stem}")

    return selected


def collect_batch_candidates(batch_no: int, max_questions: int) -> Dict[str, Any]:
    files = collect_batch_files(batch_no)
    all_qs: List[Dict[str, Any]] = []
    seen_sig = set()
    file_stats = []

    for idx_f, (fpath, tier, hint) in enumerate(files, 1):
        if idx_f % 20 == 1 or len(files) <= 40:
            print(f"  [{idx_f}/{len(files)}] {fpath.name}", flush=True)
        qs = parse_docx_questions(fpath, tier, hint)
        added = 0
        for q in qs:
            if q["candId"] in seen_sig:
                continue
            seen_sig.add(q["candId"])
            all_qs.append(q)
            added += 1
        file_stats.append({"file": fpath.name, "tier": tier, "extracted": added})
        if max_questions > 0 and len(all_qs) >= max_questions:
            break

    return {
        "batch": batch_no,
        "batchName": BATCH_SOURCE_CONFIG[batch_no]["name"],
        "fileCount": len(files),
        "questionCount": len(all_qs),
        "filesSample": file_stats[:20],
        "questions": all_qs[:max_questions] if max_questions > 0 else all_qs,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["gaokao", "batch"], default="batch")
    parser.add_argument("--batch", type=int, default=1, choices=[1, 2, 3, 4, 5, 6])
    parser.add_argument("--max-questions", type=int, default=0)
    args = parser.parse_args()

    STATE_DIR.mkdir(parents=True, exist_ok=True)
    if args.mode == "gaokao":
        qs = collect_gaokao_2021_2025()
        out_path = STATE_DIR / "hist_gaokao_2021_2025_candidates.json"
        payload = {"mode": "gaokao_2021_2025", "questionCount": len(qs), "questions": qs}
        out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        mcq = sum(1 for q in qs if q["questionType"] == "选择")
        essay = sum(1 for q in qs if q["questionType"] == "解答")
        print(f"GAOKAO 2021-2025 extracted: {len(qs)} questions (选择 {mcq} / 解答 {essay}) -> {out_path}")
        return

    res = collect_batch_candidates(args.batch, args.max_questions)
    out_path = STATE_DIR / f"hist_batch_{args.batch}_candidates.json"
    out_path.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    mcq = sum(1 for q in res["questions"] if q["questionType"] == "选择")
    essay = sum(1 for q in res["questions"] if q["questionType"] == "解答")
    print(f"{res['batchName']} | matched {res['fileCount']} files | extracted {res['questionCount']} questions (选择 {mcq} / 解答 {essay}) -> {out_path}")


if __name__ == "__main__":
    main()

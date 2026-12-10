#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
全自动 Google Drive 云碟资料批处理与入库流水线：
1. 自动定位 Google Drive 虚拟盘符并多线程全量递归扫描 .docx / .pdf
2. 智能分流（知识库讲义 vs 试题套卷）+ .docx OMML公式提取（剔除大图）+ 文字/扫描PDF双引擎OCR（识图后立即删除临时图片）
3. 自动识别学段（初中/高中）与16学科 + 对照 5,010 个 manual_nodes 细分题型打标签 + 三档难度 + 单题 <= 2KB
4. 与 question-ingestor.mjs 逐比特对齐的三级防重（精确指纹拦截 + >=85% 标记变式题）
5. 断点续传 + Cloudflare D1 5 GB (5120 MB) 容量监控与 4 GB (4096 MB · 80%) 安全熔断保护
"""

from __future__ import annotations

import argparse
import base64
import ctypes
import hashlib
import io
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
import zipfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime
from pathlib import Path
if __package__:
    from .question_asset_names import question_image_key
else:
    from question_asset_names import question_image_key
from typing import Any, Dict, List, Optional, Tuple

import lxml.etree as ET
import pymupdf
from PIL import Image, ImageDraw, ImageOps

# ==================== 路径与常量配置 ====================
PROJECT_ROOT = Path(__file__).resolve().parent.parent
STATE_DIR = PROJECT_ROOT / ".ingest_state"
TMP_OCR_DIR = STATE_DIR / "tmp_ocr"
Q_IMAGES_DIR = PROJECT_ROOT / "q_images"
MANIFEST_PATH = STATE_DIR / "scan_manifest.json"
PROGRESS_PATH = STATE_DIR / "progress.json"
MANUAL_CACHE_PATH = STATE_DIR / "manual_nodes_cache.json"
RUN_REPORT_PATH = STATE_DIR / "run_report.json"

D1_DB_NAME = "mingshi-planning-db"

D1_LIMIT_BYTES = 5120 * 1024 * 1024
D1_CIRCUIT_BREAKER_BYTES = 4096 * 1024 * 1024  # 80% 熔断阈值 = 4 GB (4,294,967,296 bytes)
MAX_QUESTION_BYTES = 1980  # 严格控制单题体积 < 2 KB (2,048 bytes)
MAX_KB_DOC_BYTES = 5800    # 单条知识库讲义控制在 6 KB 以内纯文本

JUNIOR_SUBJECTS = {"cn", "math", "en", "phys", "chem", "politics", "hist"}
SENIOR_SUBJECTS = {"cn", "math", "en", "phys", "chem", "politics", "bio", "hist", "geo"}

SUBJECT_CN_MAP = {
    "cn": "语文", "math": "数学", "en": "英语", "phys": "物理",
    "chem": "化学", "politics": "政治/道法", "bio": "生物",
    "hist": "历史", "geo": "地理",
}

SKIP_DIR_NAMES = {
    "$recycle.bin", "system volume information", ".tmp.drivedownload",
    ".git", "__pycache__", "node_modules", ".ingest_state",
}

NON_STEM_FILENAME_RE = re.compile(r"答题卡|答题纸|答题卷|彩卡|黑卡|评分标准|评分细则|听力音频|听力录音|空白答题卡|听力答案|课件|封面|扉页|前言|版权页")
HAS_FULL_PAPER_RE = re.compile(r"及答案|含答案|带答案|原题\+解析|解析版|解析卷|试题及答案|真题及答案|试卷及答案|真题和答案|（含答案|\(含答案|及解析|含解析")
ANSWER_ONLY_FILENAME_RE = re.compile(r"参考答案|标准答案|答案解析$|答案及.*解析|模拟答|（答案）|\(答案\)|（参考答案）|\(参考答案\)|^答案\(\d+\)$|(?:试题|试卷|模拟|语文|数学|英语|物理|化学|生物|政治|道法|历史|地理|[）)_\-\s])答案\d*$")
SOLUTION_TAG_RE = re.compile(r"(?:[（(【\[]?\s*(?:解析版|解析卷|教师版|答案版|含答案|详解析|详解版|原题\+解析)\s*[）)】\]]?)")
BLANK_TAG_RE = re.compile(r"(?:[（(【\[]?\s*(?:原卷版|空白卷|学生版|试题版|无答案|空白版|考试版)\s*[）)】\]]?)")

KB_PATH_HINTS_RE = re.compile(r"基础知识|记背过关|知识点汇总|知识清单|衔接讲义|必背|涂书|教材帮|划重点|知识手册|常识总结|汇编")
PAPER_PATH_HINTS_RE = re.compile(r"真题试卷|专题测验|作业小练|压轴题|统考试卷|高考真题|历年各省份真题|模拟|押题|期中|期末|月考|联考|统考|试题|练习|训练|小题|测验|测试")

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
M_NS = "http://schemas.openxmlformats.org/officeDocument/2006/math"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

# 延迟单例加载 RapidOCR
_RAPID_OCR_ENGINE = None
_RAPID_OCR_FAILED = False


# ==================== 工具函数：文件与清理 ====================
def ensure_state_dirs() -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    TMP_OCR_DIR.mkdir(parents=True, exist_ok=True)
    Q_IMAGES_DIR.mkdir(parents=True, exist_ok=True)


def purge_tmp_ocr_dir() -> int:
    """清空所有临时渲染图片，确保磁盘零残留。"""
    if not TMP_OCR_DIR.exists():
        return 0
    removed = 0
    for item in TMP_OCR_DIR.iterdir():
        try:
            if item.is_file():
                item.unlink(missing_ok=True)
                removed += 1
            elif item.is_dir():
                shutil.rmtree(item, ignore_errors=True)
                removed += 1
        except Exception:
            pass
    return removed


def atomic_write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)


# ==================== 1. 自动检测 Google Drive 虚拟盘符 ====================
def detect_google_drive_root(override: Optional[str] = None) -> Path:
    if override:
        p = Path(override)
        if p.exists():
            return p
        raise FileNotFoundError(f"指定的云碟目录不存在: {override}")

    bitmask = ctypes.windll.kernel32.GetLogicalDrives()
    candidates: List[Tuple[int, Path]] = []
    sub_names = ["我的云端硬盘", "My Drive"]

    for idx in range(26):
        if not (bitmask & (1 << idx)):
            continue
        letter = chr(ord("A") + idx)
        root_str = f"{letter}:\\"
        vol_buf = ctypes.create_unicode_buffer(256)
        fs_buf = ctypes.create_unicode_buffer(256)
        ok = ctypes.windll.kernel32.GetVolumeInformationW(
            ctypes.c_wchar_p(root_str), vol_buf, 256, None, None, None, fs_buf, 256
        )
        vol_name = vol_buf.value if ok else ""
        is_gdrive_vol = "google" in vol_name.lower()

        for sub in sub_names:
            cand = Path(root_str) / sub
            if cand.exists() and cand.is_dir():
                score = (10 if is_gdrive_vol else 0) + (5 if sub == "我的云端硬盘" else 2)
                candidates.append((score, cand))

        if is_gdrive_vol and Path(root_str).exists():
            # 若盘符根目录直接放资料而没有“我的云端硬盘”子目录
            has_expected = any((Path(root_str) / d).exists() for d in ["初中III", "高中资料汇总", "高考复习资料"])
            if has_expected:
                candidates.append((8, Path(root_str)))

    if not candidates:
        raise RuntimeError("未检测到已挂载的 Google Drive 虚拟盘符（如 G:\\我的云端硬盘 或 H:\\我的云端硬盘）。")
    candidates.sort(key=lambda x: x[0], reverse=True)
    return candidates[0][1]


# ==================== 学段、16 学科与分流推断 ====================
def normalize_stage_and_subject(rel_path: str, filename: str) -> Tuple[str, str]:
    """结合路径与文件名识别学段 (junior/senior) 与 16 学科之一。"""
    full = f"{rel_path}\\{filename}"
    parts = Path(rel_path).parts

    # 1. 学段判断
    stage = "senior"
    if any("初中" in p or "中考" in p for p in parts) or re.search(r"初中|中考|七年级|八年级|九年级|初一|初二|初三|[789]年级", full):
        stage = "junior"
    if any(p in ("高中资料汇总", "高中资料汇总2", "高中知识点汇总", "高考复习资料") for p in parts):
        if not re.search(r"初中|中考", filename):
            stage = "senior"
    if re.search(r"高一|高二|高三|高中|高考", filename):
        stage = "senior"

    # 2. 学科判断（若文件名明确命中单一具体学科且非综合卷，则文件名优先于父目录，避免跨科混放文件夹错标）
    subj = ""
    subject_patterns = [
        (r"数学|文数|理数", "math"),
        (r"语文", "cn"),
        (r"英语", "en"),
        (r"物理", "phys"),
        (r"化学", "chem"),
        (r"生物", "bio"),
        (r"道德与法治|道法|政治|思政", "politics"),
        (r"历史", "hist"),
        (r"地理", "geo"),
    ]
    if not re.search(r"理综|文综|理科综合|文科综合", filename):
        file_hits = [code for pat, code in subject_patterns if re.search(pat, filename)]
        if len(file_hits) == 1:
            subj = file_hits[0]

    if not subj:
        dir_subject_rules = [
            (r"(?:^|[\\/])数学(?:poi)?(?:[\\/]|$)", "math"),
            (r"(?:^|[\\/])语文(?:poi)?(?:[\\/]|$)", "cn"),
            (r"(?:^|[\\/])英语(?:poi)?(?:[\\/]|$)", "en"),
            (r"(?:^|[\\/])物理(?:poi)?(?:[\\/]|$)", "phys"),
            (r"(?:^|[\\/])化学(?:poi)?(?:[\\/]|$)", "chem"),
            (r"(?:^|[\\/])生物(?:poi)?(?:[\\/]|$)", "bio"),
            (r"(?:^|[\\/])(?:政治|道法)(?:poi)?(?:[\\/]|$)", "politics"),
            (r"(?:^|[\\/])历史(?:poi)?(?:[\\/]|$)", "hist"),
            (r"(?:^|[\\/])地理(?:poi)?(?:[\\/]|$)", "geo"),
        ]
        for pat, code in dir_subject_rules:
            if re.search(pat, rel_path):
                subj = code
                break

    if not subj:
        for pat, code in subject_patterns:
            if re.search(pat, full):
                subj = code
                break

    if not subj:
        subj = "math"

    # 校准学段-学科合法性（初中无独立 bio/geo 目录节点时自动切到 senior，如初高衔接或生物地理归属高考）
    if stage == "junior" and subj not in JUNIOR_SUBJECTS:
        stage = "senior"
    if stage == "senior" and subj not in SENIOR_SUBJECTS:
        subj = "math"

    return stage, subj


def guess_initial_route(rel_path: str, filename: str) -> Tuple[str, str]:
    """根据路径与文件名初步预判入知识库(knowledge_base)还是题目库(question_bank)。"""
    norm_path = rel_path.replace("/", "\\")
    if re.search(r"(?:^|\\)(?:作业小练|专题测验|真题试卷|压轴题|练习|2024湖北省统考试卷|高考历年各省份真题|2026年高考真题答案)", norm_path):
        return "question_bank", "基础必掌握类"

    if re.search(r"(?:^|\\)记背过关(?:\\|$)", norm_path):
        if re.search(r"试题|试卷|模拟|押题|真题|测验|测试|月考|期中|期末|联考|小练|练习", filename):
            return "question_bank", "总结归纳类"
        return "knowledge_base", "总结归纳类"

    if re.search(r"(?:^|\\)基础知识(?:\\|$)", norm_path):
        if re.search(r"试题|试卷|模拟|押题|真题|测验|测试|月考|期中|期末|联考|作业|练习|押题卷|训练卷", filename):
            return "question_bank", "基础必掌握类"
        if KB_PATH_HINTS_RE.search(filename) or not PAPER_PATH_HINTS_RE.search(filename):
            return "knowledge_base", "基础必掌握类"

    if KB_PATH_HINTS_RE.search(filename) and not PAPER_PATH_HINTS_RE.search(filename):
        cat = "总结归纳类" if re.search(r"总结|归纳|汇总|手册|常识|记背|必背|梳理", filename) else "基础必掌握类"
        return "knowledge_base", cat

    return "question_bank", "基础必掌握类"


def canonical_exam_stem(filename: str) -> str:
    """移除版本标识（原卷版/解析版），用于同一目录空白卷去重配对。"""
    base = Path(filename).stem
    base = SOLUTION_TAG_RE.sub("", base)
    base = BLANK_TAG_RE.sub("", base)
    base = re.sub(r"[\s_\-（）()]+", "", base)
    return base.lower()


# ==================== 全量多线程并发扫描 ====================
def _scan_one_dir(dir_path: Path) -> Tuple[List[Path], List[Dict[str, Any]]]:
    subdirs: List[Path] = []
    files: List[Dict[str, Any]] = []
    try:
        with os.scandir(dir_path) as it:
            for entry in it:
                name = entry.name
                if name.startswith("~$") or name.startswith(".") or name.lower() == "desktop.ini":
                    continue
                try:
                    if entry.is_dir(follow_symlinks=False):
                        if name.lower() not in SKIP_DIR_NAMES:
                            subdirs.append(Path(entry.path))
                    elif entry.is_file(follow_symlinks=False):
                        ext = Path(name).suffix.lower()
                        st = entry.stat(follow_symlinks=False)
                        files.append({
                            "path": entry.path,
                            "dir": str(dir_path),
                            "name": name,
                            "ext": ext,
                            "size": int(st.st_size),
                            "mtime": int(st.st_mtime),
                        })
                except OSError:
                    continue
    except OSError:
        pass
    return subdirs, files


def classify_manifest_entries(items: List[Dict[str, Any]]) -> Tuple[Counter, Counter, Counter]:
    """统一判定并刷新扫描条目的学段、学科、路由分类与跳过原因（供全量扫描与 --reclassify-manifest 共用）。"""
    by_dir: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for it in items:
        dpath = it.get("dir") or str(Path(it["path"]).parent)
        by_dir[dpath].append(it)

    skipped_summary: Counter = Counter()
    route_summary: Counter = Counter()
    subj_summary: Counter = Counter()

    for _, dir_items in by_dir.items():
        solution_stems = set()
        for it in dir_items:
            if SOLUTION_TAG_RE.search(it["name"]):
                solution_stems.add(canonical_exam_stem(it["name"]))

        for it in dir_items:
            name = it["name"]
            stem_name = Path(name).stem.strip()
            stem_for_ans_check = re.sub(r"(?:【[^】]*】|\[[^\]]*\])+$", "", stem_name).strip()
            rel = it["rel_path"]
            rel_dir = os.path.dirname(rel)
            stage, subj = normalize_stage_and_subject(rel_dir, name)
            route, kb_cat = guess_initial_route(rel_dir, name)

            skip_reason = ""
            if it["size"] < 128:
                skip_reason = "empty_file"
            elif NON_STEM_FILENAME_RE.search(name) or re.search(r"答题卡|彩卡|黑卡", rel_dir) or stem_name in ("目录", "总目录"):
                skip_reason = "non_stem_material"
            elif re.search(r"复习提纲|知识点汇总|知识清单", name) and not re.search(r"模拟卷|真题|试题|测试", name):
                # 复习提纲类资料不进入题库拆题
                route = "knowledge_base"
            elif not HAS_FULL_PAPER_RE.search(stem_name) and ANSWER_ONLY_FILENAME_RE.search(stem_for_ans_check):
                skip_reason = "answer_only_sheet"
            elif BLANK_TAG_RE.search(name) and not SOLUTION_TAG_RE.search(name):
                if canonical_exam_stem(name) in solution_stems:
                    skip_reason = "redundant_blank_skip"

            it["stage"] = stage
            it["subject_key"] = subj
            it["route_guess"] = route
            it["kb_category"] = kb_cat
            it["skip_reason"] = skip_reason

            if skip_reason:
                skipped_summary[skip_reason] += 1
            else:
                route_summary[route] += 1
                subj_summary[f"{stage}:{subj}"] += 1

    return skipped_summary, route_summary, subj_summary


def reclassify_manifest_file() -> Dict[str, Any]:
    if not MANIFEST_PATH.exists():
        raise FileNotFoundError(f"未找到缓存扫描清单: {MANIFEST_PATH}")
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    files = manifest.get("files", [])
    skipped_summary, route_summary, subj_summary = classify_manifest_entries(files)
    manifest["reclassified_at"] = datetime.now().isoformat(timespec="seconds")
    manifest["active_target_count"] = sum(1 for x in files if not x.get("skip_reason"))
    manifest["skipped_summary"] = dict(skipped_summary)
    manifest["route_summary"] = dict(route_summary)
    manifest["subject_summary"] = dict(sorted(subj_summary.items()))
    atomic_write_json(MANIFEST_PATH, manifest)
    return manifest


def scan_google_drive(drive_root: Path, max_workers: int = 12) -> Dict[str, Any]:
    t0 = time.time()
    all_raw_files: List[Dict[str, Any]] = []
    dir_count = 0
    frontier = [drive_root]

    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        while frontier:
            futures = [pool.submit(_scan_one_dir, d) for d in frontier]
            frontier = []
            for fut in as_completed(futures):
                dir_count += 1
                subdirs, files = fut.result()
                frontier.extend(subdirs)
                all_raw_files.extend(files)

    # 按目录分组，识别同一目录“原卷版 + 解析版”配对跳过空白卷
    by_dir: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    ext_counts: Counter = Counter()
    top_folder_stats: Dict[str, Dict[str, int]] = defaultdict(lambda: {"docx": 0, "pdf": 0, "other": 0, "total_bytes": 0})

    for f in all_raw_files:
        ext_counts[f["ext"] or "<none>"] += 1
        rel = os.path.relpath(f["path"], drive_root)
        top = rel.split(os.sep)[0] if os.sep in rel else "<根目录>"
        if f["ext"] == ".docx":
            top_folder_stats[top]["docx"] += 1
        elif f["ext"] == ".pdf":
            top_folder_stats[top]["pdf"] += 1
        else:
            top_folder_stats[top]["other"] += 1
        top_folder_stats[top]["total_bytes"] += f["size"]
        if f["ext"] in (".docx", ".pdf"):
            f["rel_path"] = rel
            f["top_folder"] = top
            by_dir[f["dir"]].append(f)

    elapsed = round(time.time() - t0, 2)

    processable_files: List[Dict[str, Any]] = []
    for _, items in by_dir.items():
        for it in items:
            processable_files.append({
                "path": it["path"],
                "dir": it["dir"],
                "rel_path": it["rel_path"],
                "top_folder": it["top_folder"],
                "name": it["name"],
                "ext": it["ext"],
                "size": it["size"],
                "mtime": it["mtime"],
            })

    skipped_summary, route_summary, subj_summary = classify_manifest_entries(processable_files)
    processable_files.sort(key=lambda x: x["rel_path"])
    manifest = {
        "scanned_at": datetime.now().isoformat(timespec="seconds"),
        "drive_root": str(drive_root),
        "elapsed_seconds": elapsed,
        "total_dirs": dir_count,
        "total_all_files": len(all_raw_files),
        "ext_counts": dict(ext_counts.most_common()),
        "total_docx": ext_counts.get(".docx", 0),
        "total_pdf": ext_counts.get(".pdf", 0),
        "total_processable": ext_counts.get(".docx", 0) + ext_counts.get(".pdf", 0),
        "active_target_count": sum(1 for x in processable_files if not x["skip_reason"]),
        "skipped_summary": dict(skipped_summary),
        "route_summary": dict(route_summary),
        "subject_summary": dict(sorted(subj_summary.items())),
        "top_folder_stats": dict(sorted(top_folder_stats.items())),
        "files": processable_files,
    }
    atomic_write_json(MANIFEST_PATH, manifest)
    return manifest


# ==================== 2. 三格式解析器（DOCX OMML + MathType MTEF v5 + 位图OCR + PDF双引擎） ====================
_LATEX_CHAR_MAP = {
    "\u2212": "-", "﹣": "-", "－": "-", "＋": "+", "＝": "=",
    "\u2004": " ", "\u2005": " ", "\u2006": " ", "\u2009": " ",
    "\u00b1": r"\pm ", "\u00d7": r"\times ", "\u00f7": r"\div ",
    "\u22c5": r"\cdot ", "\u00b7": r"\cdot ", "•": r"\cdot ", "\u2217": "*", "\u2218": r"\circ ",
    "\u2260": r"\neq ", "\u2264": r"\le ", "\u2265": r"\ge ",
    "\u2248": r"\approx ", "\u2261": r"\equiv ", "\u223c": r"\sim ", "\u223d": r"\backsim ",
    "\u224c": r"\cong ", "\u2245": r"\cong ", "\u221e": r"\infty ",
    "\u2220": r"\angle ", "\u22a5": r"\perp ", "\u2225": r"\parallel ",
    "\u25b3": r"\triangle ", "\u25b2": r"\triangle ",
    "\u2234": r"\therefore ", "\u2235": r"\because ", "\u00b0": r"^\circ ",
    "\u03b1": r"\alpha ", "\u03b2": r"\beta ", "\u03b3": r"\gamma ",
    "\u03b4": r"\delta ", "\u03b8": r"\theta ", "\u03bb": r"\lambda ",
    "\u03bc": r"\mu ", "\u03c0": r"\pi ", "\u03c1": r"\rho ",
    "\u03c3": r"\sigma ", "\u03c6": r"\varphi ", "\u03c9": r"\omega ",
    "\u0394": r"\Delta ", "\u03a9": r"\Omega ",
    "\u2200": r"\forall ", "\u2203": r"\exists ", "\u2201": r"\complement ",
    "\u2208": r"\in ", "\u2209": r"\notin ", "\u2282": r"\subset ",
    "\u2286": r"\subseteq ", "\u222a": r"\cup ", "\u2229": r"\cap ",
    "\u2205": r"\varnothing ", "\u2192": r"\to ", "\u21d2": r"\Rightarrow ", "\u21d4": r"\Leftrightarrow ",
    "\u211d": r"\mathbb{R}", "\u2115": r"\mathbb{N}", "\u2124": r"\mathbb{Z}", "\u211a": r"\mathbb{Q}",
    "\u2032": "'", "\u2033": "''", "\u2299": r"\odot ", "\ue09c": r"\odot ", "\ufffd": "",
}

_MTEF_CODE_MAP = {ord(k): v for k, v in _LATEX_CHAR_MAP.items()}


def _map_math_unicode(text: str) -> str:
    return "".join(_LATEX_CHAR_MAP.get(ch, ch) for ch in str(text or ""))


def _local_tag(el: ET._Element) -> str:
    t = el.tag
    return t.split("}")[-1] if isinstance(t, str) and "}" in t else str(t)


def _omath_to_latex(el: ET._Element) -> str:
    tag = _local_tag(el)
    if tag == "t":
        return _map_math_unicode(el.text or "")
    if tag == "f":
        num_el = el.find(f"{{{M_NS}}}num")
        den_el = el.find(f"{{{M_NS}}}den")
        num = _omath_to_latex(num_el).strip() if num_el is not None else ""
        den = _omath_to_latex(den_el).strip() if den_el is not None else ""
        return rf"\frac{{{num}}}{{{den}}}" if (num or den) else ""
    if tag == "sSup":
        e_el = el.find(f"{{{M_NS}}}e")
        sup_el = el.find(f"{{{M_NS}}}sup")
        base = _omath_to_latex(e_el).strip() if e_el is not None else ""
        sup = _omath_to_latex(sup_el).strip() if sup_el is not None else ""
        s_sup = f"^{{{sup}}}" if len(sup) > 1 else f"^{sup}"
        return f"{base}{s_sup}"
    if tag == "sSub":
        e_el = el.find(f"{{{M_NS}}}e")
        sub_el = el.find(f"{{{M_NS}}}sub")
        base = _omath_to_latex(e_el).strip() if e_el is not None else ""
        sub = _omath_to_latex(sub_el).strip() if sub_el is not None else ""
        s_sub = f"_{{{sub}}}" if len(sub) > 1 else f"_{sub}"
        return f"{base}{s_sub}"
    if tag == "sSubSup":
        e_el = el.find(f"{{{M_NS}}}e")
        sub_el = el.find(f"{{{M_NS}}}sub")
        sup_el = el.find(f"{{{M_NS}}}sup")
        base = _omath_to_latex(e_el).strip() if e_el is not None else ""
        sub = _omath_to_latex(sub_el).strip() if sub_el is not None else ""
        sup = _omath_to_latex(sup_el).strip() if sup_el is not None else ""
        s_sub = f"_{{{sub}}}" if len(sub) > 1 else (f"_{sub}" if sub else "")
        s_sup = f"^{{{sup}}}" if len(sup) > 1 else (f"^{sup}" if sup else "")
        return f"{base}{s_sub}{s_sup}"
    if tag == "rad":
        deg_el = el.find(f"{{{M_NS}}}deg")
        e_el = el.find(f"{{{M_NS}}}e")
        deg = _omath_to_latex(deg_el).strip() if deg_el is not None else ""
        body = _omath_to_latex(e_el).strip() if e_el is not None else ""
        return rf"\sqrt[{deg}]{{{body}}}" if deg and deg != "2" else rf"\sqrt{{{body}}}"
    if tag == "d":
        dPr = el.find(f"{{{M_NS}}}dPr")
        beg, end = "(", ")"
        if dPr is not None:
            b_el = dPr.find(f"{{{M_NS}}}begChr")
            e_el = dPr.find(f"{{{M_NS}}}endChr")
            if b_el is not None:
                beg = b_el.get(f"{{{M_NS}}}val", "(")
            if e_el is not None:
                end = e_el.get(f"{{{M_NS}}}val", ")")
        inner_items = [_omath_to_latex(c).strip() for c in el if _local_tag(c) == "e"]
        inner = r" \\ ".join(inner_items) if beg == "{" and len(inner_items) > 1 else ",".join(inner_items)
        if beg == "{" and (end == "" or r"\\" in inner or len(inner_items) > 1):
            return rf"\begin{{cases}} {inner} \end{{cases}}"
        if beg == "{":
            return rf"\left\{{{inner}\right\}}" if end == "}" else rf"\left\{{{inner}\right."
        return f"{beg}{inner}{end}"
    if tag == "nary":
        nPr = el.find(f"{{{M_NS}}}naryPr")
        chr_val = r"\sum"
        if nPr is not None:
            c_el = nPr.find(f"{{{M_NS}}}chr")
            if c_el is not None:
                raw_chr = c_el.get(f"{{{M_NS}}}val", "∑")
                chr_val = {"∑": r"\sum", "∫": r"\int", "∏": r"\prod"}.get(raw_chr, raw_chr)
        sub_el = el.find(f"{{{M_NS}}}sub")
        sup_el = el.find(f"{{{M_NS}}}sup")
        e_el = el.find(f"{{{M_NS}}}e")
        sub = _omath_to_latex(sub_el).strip() if sub_el is not None else ""
        sup = _omath_to_latex(sup_el).strip() if sup_el is not None else ""
        body = _omath_to_latex(e_el).strip() if e_el is not None else ""
        s_sub = f"_{{{sub}}}" if sub else ""
        s_sup = f"^{{{sup}}}" if sup else ""
        return f"{chr_val}{s_sub}{s_sup} {body}".strip()
    if tag in ("bar", "acc"):
        e_el = el.find(f"{{{M_NS}}}e")
        body = _omath_to_latex(e_el).strip() if e_el is not None else ""
        return rf"\overline{{{body}}}" if tag == "bar" else rf"\hat{{{body}}}"
    if tag == "limLow":
        e_el = el.find(f"{{{M_NS}}}e")
        lim_el = el.find(f"{{{M_NS}}}lim")
        return rf"{_omath_to_latex(e_el).strip()}_{{{_omath_to_latex(lim_el).strip()}}}"
    if tag == "func":
        fn = el.find(f"{{{M_NS}}}fName")
        e_el = el.find(f"{{{M_NS}}}e")
        return f"{_omath_to_latex(fn).strip()}({_omath_to_latex(e_el).strip()})"
    if tag == "eqArr":
        rows = [_omath_to_latex(c).strip() for c in el if _local_tag(c) == "e"]
        rows = [r for r in rows if r]
        return r" \\ ".join(rows)
    if tag == "m":
        rows = []
        for mr in el:
            if _local_tag(mr) == "mr":
                cells = [_omath_to_latex(c).strip() for c in mr if _local_tag(c) == "e"]
                rows.append(" & ".join(cells))
        return r"\begin{matrix} " + r" \\ ".join(rows) + r" \end{matrix}"
    if tag == "mr":
        return " & ".join(_omath_to_latex(c).strip() for c in el if _local_tag(c) == "e")
    if tag in ("rPr", "ctrlPr", "fPr", "dPr", "radPr", "sSupPr", "sSubPr", "naryPr", "mPr", "eqArrPr", "barPr", "accPr"):
        return ""
    return "".join(_omath_to_latex(c) for c in el)


def extract_mtef_from_wmf(wmf_bytes: bytes) -> bytes:
    """从 MathType 导出的 .wmf MFCOMMENT (AppsMFCC) 中提取无损 MTEF v5 二进制流。"""
    chunks: List[bytes] = []
    pos = 0
    total_expected = 0
    while True:
        idx = wmf_bytes.find(b"AppsMFCC\x01\x00", pos)
        if idx < 0:
            break
        if idx + 18 > len(wmf_bytes):
            break
        total_len, chunk_len = struct.unpack_from("<II", wmf_bytes, idx + 10)
        total_expected = total_len
        sig_end = wmf_bytes.find(b"\x00", idx + 18)
        if sig_end < 0:
            break
        data_start = sig_end + 1
        if b"Design Science" in wmf_bytes[idx + 18 : sig_end]:
            chunks.append(wmf_bytes[data_start : data_start + chunk_len])
        pos = data_start + chunk_len
    res = b"".join(chunks)
    if total_expected and len(res) >= total_expected:
        res = res[:total_expected]
    return res if (res and res[0] == 5) else b""


def extract_mtef_from_ole(ole_bytes: bytes) -> bytes:
    """纯 Python 解析 OLE2 复合文档，读取 Equation Native / BOLEStream 中的 MTEF 流。"""
    if len(ole_bytes) < 512 or ole_bytes[:8] != b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1":
        return b""
    try:
        sec_shift = struct.unpack_from("<H", ole_bytes, 30)[0]
        mini_shift = struct.unpack_from("<H", ole_bytes, 32)[0]
        sec_size = 1 << sec_shift
        mini_size = 1 << mini_shift
        num_fat_secs, first_dir_sec, _, mini_cutoff, first_minifat_sec = struct.unpack_from("<5I", ole_bytes, 44)
        difat = [struct.unpack_from("<I", ole_bytes, 76 + 4 * i)[0] for i in range(min(109, num_fat_secs))]
        fat: List[int] = []
        for fsec in difat:
            if fsec >= 0xFFFFFFFE:
                break
            off = (fsec + 1) * sec_size
            if off + sec_size <= len(ole_bytes):
                fat.extend(struct.unpack_from(f"<{sec_size // 4}I", ole_bytes, off))

        def read_chain(start_sec: int) -> bytes:
            out: List[bytes] = []
            cur = start_sec
            seen = set()
            while cur < 0xFFFFFFFE and cur not in seen and cur < len(fat):
                seen.add(cur)
                off = (cur + 1) * sec_size
                out.append(ole_bytes[off : off + sec_size])
                cur = fat[cur]
            return b"".join(out)

        dir_bytes = read_chain(first_dir_sec)
        root_start, eq_start, eq_size = 0, None, 0
        for off in range(0, len(dir_bytes), 128):
            entry = dir_bytes[off : off + 128]
            if len(entry) < 128:
                break
            name_len = struct.unpack_from("<H", entry, 64)[0]
            if name_len < 2 or name_len > 64:
                continue
            name = entry[: name_len - 2].decode("utf-16le", errors="ignore")
            start_sec, size = struct.unpack_from("<II", entry, 116)
            if entry[66] == 5:
                root_start = start_sec
            elif name in ("Equation Native", "BOLEStream"):
                eq_start, eq_size = start_sec, size

        if eq_start is None or eq_size < 28:
            return b""
        if eq_size < mini_cutoff and first_minifat_sec < 0xFFFFFFFE:
            minifat_bytes = read_chain(first_minifat_sec)
            minifat = list(struct.unpack_from(f"<{len(minifat_bytes) // 4}I", minifat_bytes))
            mini_stream = read_chain(root_start)
            chunks: List[bytes] = []
            cur = eq_start
            seen = set()
            while cur < 0xFFFFFFFE and cur not in seen and cur < len(minifat):
                seen.add(cur)
                chunks.append(mini_stream[cur * mini_size : (cur + 1) * mini_size])
                cur = minifat[cur]
            stream = b"".join(chunks)[:eq_size]
        else:
            stream = read_chain(eq_start)[:eq_size]

        if len(stream) >= 28 and struct.unpack_from("<H", stream, 0)[0] == 28:
            return stream[28:]
    except Exception:
        return b""
    return b""


class MTEFParser:
    """将 MathType MTEF v5 AST 字节流无损转换为 KaTeX 兼容 LaTeX 数学公式。"""

    def __init__(self, data: bytes) -> None:
        self.d = data
        self.p = 0
        self.n = len(data)

    def u8(self) -> int:
        if self.p >= self.n:
            return 0
        v = self.d[self.p]
        self.p += 1
        return v

    def u16(self) -> int:
        if self.p + 2 > self.n:
            self.p = self.n
            return 0
        v = struct.unpack_from("<H", self.d, self.p)[0]
        self.p += 2
        return v

    def read_str(self) -> str:
        idx = self.d.find(b"\x00", self.p)
        if idx < 0:
            s = self.d[self.p :].decode("latin1", errors="ignore")
            self.p = self.n
            return s
        s = self.d[self.p : idx].decode("latin1", errors="ignore")
        self.p = idx + 1
        return s

    def read_nudge(self) -> None:
        b1, b2 = self.u8(), self.u8()
        if b1 == 128 and b2 == 128:
            self.p += 4

    def read_nibble_array(self) -> None:
        cnt = self.u8()
        nib_idx = 0

        def next_nib() -> int:
            nonlocal nib_idx
            byte_pos = self.p + (nib_idx >> 1)
            if byte_pos >= self.n:
                return 0xF
            b = self.d[byte_pos]
            v = (b >> 4) & 0xF if (nib_idx & 1) == 0 else (b & 0xF)
            nib_idx += 1
            return v

        for _ in range(cnt):
            _unit = next_nib()
            while next_nib() != 0xF:
                pass
        self.p += (nib_idx + 1) >> 1

    def skip_ruler(self) -> None:
        n_stops = self.u8()
        self.p += n_stops * 3

    def parse_equation(self) -> str:
        if self.n < 6 or self.d[0] != 5:
            return ""
        self.p = 5
        self.read_str()  # app key
        self.u8()        # eq_options
        parts: List[str] = []
        while self.p < self.n:
            rec = self.parse_record()
            if rec is None:
                break
            if rec:
                parts.append(rec)
        return "".join(parts).strip()

    def parse_record(self) -> Optional[str]:
        if self.p >= self.n:
            return None
        tag = self.u8()
        if tag == 0:
            return None
        if tag >= 100:
            skip = self.u8()
            self.p += skip
            return ""
        if tag == 1:  # LINE
            opts = self.u8()
            if opts & 0x08:
                self.read_nudge()
            if opts & 0x04:
                self.u16()
            if opts & 0x02:
                self.skip_ruler()
            if opts & 0x01:
                return ""
            items: List[str] = []
            while self.p < self.n:
                r = self.parse_record()
                if r is None:
                    break
                if r:
                    items.append(r)
            return "".join(items)
        if tag == 2:  # CHAR
            opts = self.u8()
            if opts & 0x08:
                self.read_nudge()
            _tf = self.u8()
            mtcode = self.u16() if not (opts & 0x20) else 0
            if opts & 0x04:
                self.u8()
            if opts & 0x10:
                self.u16()
            embels: List[str] = []
            if opts & 0x01:
                while self.p < self.n:
                    e = self.parse_record()
                    if e is None:
                        break
                    if e:
                        embels.append(e)
            ch = _MTEF_CODE_MAP.get(mtcode, chr(mtcode) if mtcode > 0x20 else "")
            for emb in embels:
                ch = {
                    "EMB:2": f"{ch}.",
                    "EMB:5": f"{ch}'",
                    "EMB:6": f"{ch}''",
                    "EMB:8": rf"\tilde{{{ch}}}",
                    "EMB:9": rf"\hat{{{ch}}}",
                    "EMB:11": rf"\vec{{{ch}}}",
                    "EMB:17": rf"\bar{{{ch}}}",
                }.get(emb, ch)
            return ch
        if tag == 3:  # TMPL
            opts = self.u8()
            if opts & 0x08:
                self.read_nudge()
            selector = self.u8()
            v0 = self.u8()
            variation = ((v0 & 0x7F) | (self.u8() << 7)) if (v0 & 0x80) else v0
            _tmpl_opts = self.u8()
            sub_items: List[Tuple[Any, str]] = []
            while self.p < self.n:
                if self.d[self.p] == 0:
                    self.p += 1
                    break
                t_peek = self.d[self.p]
                if t_peek == 1 and self.p + 1 < self.n and (self.d[self.p + 1] & 0x01):
                    self.p += 2
                    sub_items.append(("LINE", ""))
                else:
                    val = self.parse_record()
                    if val is None:
                        break
                    if t_peek in (1, 2, 3, 4, 5):
                        sub_items.append((t_peek, val))
            return self.format_template(selector, variation, sub_items)
        if tag == 4:  # PILE
            opts = self.u8()
            if opts & 0x08:
                self.read_nudge()
            self.u8()
            self.u8()
            if opts & 0x02:
                self.skip_ruler()
            rows: List[str] = []
            while self.p < self.n:
                t_peek = self.d[self.p] if self.p < self.n else 0
                r = self.parse_record()
                if r is None:
                    break
                if t_peek in (1, 2, 3, 4, 5) and r:
                    rows.append(r)
            return r" \\ ".join(rows) if len(rows) > 1 else "".join(rows)
        if tag == 5:  # MATRIX
            opts = self.u8()
            if opts & 0x08:
                self.read_nudge()
            self.u8()
            self.u8()
            self.u8()
            rows, cols = self.u8(), self.u8()
            self.p += (rows + 4) // 4 + (cols + 4) // 4
            cells: List[str] = []
            while self.p < self.n:
                t_peek = self.d[self.p] if self.p < self.n else 0
                r = self.parse_record()
                if r is None:
                    break
                if t_peek in (1, 2, 3, 4, 5):
                    cells.append(r)
            if cols <= 0:
                return " ".join(cells)
            grid = [" & ".join(cells[r_i * cols : (r_i + 1) * cols]) for r_i in range(rows)]
            return r" \\ ".join(grid) if cols == 1 else (r"\begin{matrix} " + r" \\ ".join(grid) + r" \end{matrix}")
        if tag == 6:  # EMBEL
            opts = self.u8()
            if opts & 0x08:
                self.read_nudge()
            return f"EMB:{self.u8()}"
        if tag == 7:
            self.skip_ruler()
            return ""
        if tag == 8:
            self.p += 2
            return ""
        if tag == 9:
            lsize = self.u8()
            self.p += 2 if lsize == 101 else (3 if lsize == 100 else 1)
            return ""
        if tag in (10, 11, 12, 13, 14):
            return ""
        if tag == 15:
            self.u8()
            return ""
        if tag == 16:
            opts = self.u8()
            self.p += 8 if (opts & 0x01) else 6
            if opts & 0x02:
                self.p += 2
            if opts & 0x04:
                self.read_str()
            return ""
        if tag == 17:
            self.u8()
            self.read_str()
            return ""
        if tag == 18:
            self.u8()
            self.read_nibble_array()
            self.read_nibble_array()
            for _ in range(self.u8()):
                if self.u8() != 0:
                    self.u8()
            return ""
        if tag == 19:
            self.read_str()
            return ""
        return ""

    @staticmethod
    def format_template(sel: int, var: int, items: List[Tuple[Any, str]]) -> str:
        lines = [v for t, v in items if t in (1, "LINE", 4, 5)]
        if sel in (0, 1, 2, 3, 4, 5, 6, 7):
            non_empty = [l for l in lines if l]
            body = r" \\ ".join(non_empty) if len(non_empty) > 1 else (lines[0] if lines else "")
            if sel == 2 and r"\\" in body:
                return rf"\begin{{cases}} {body} \end{{cases}}"
            if sel == 1:
                return f"({body})"
            if sel == 2:
                return rf"\left\{{{body}\right." if var == 1 else rf"\left\{{{body}\right\}}"
            if sel == 3:
                return f"[{body}]"
            if sel == 4:
                return f"|{body}|"
            if sel == 5:
                return rf"\|{body}\|"
            return f"({body})"
        if sel == 10:
            main = lines[0] if lines else ""
            deg = lines[1] if len(lines) > 1 else ""
            return rf"\sqrt[{deg}]{{{main}}}" if deg else rf"\sqrt{{{main}}}"
        if sel == 11:
            return rf"\frac{{{lines[0] if lines else ''}}}{{{lines[1] if len(lines) > 1 else ''}}}"
        if sel == 12:
            return rf"\underline{{{lines[0] if lines else ''}}}"
        if sel == 13:
            return rf"\overline{{{lines[0] if lines else ''}}}"
        if sel in (14, 15, 16):
            return rf"\overrightarrow{{{lines[0] if lines else ''}}}"
        if sel in (17, 18, 19, 20, 21):
            sym = {17: r"\sum", 18: r"\prod", 21: r"\int"}.get(sel, r"\sum")
            body = lines[0] if lines else ""
            low = lines[1] if len(lines) > 1 else ""
            up = lines[2] if len(lines) > 2 else ""
            s_low = f"_{{{low}}}" if low else ""
            s_up = f"^{{{up}}}" if up else ""
            return f"{sym}{s_low}{s_up} {body}".strip()
        if sel == 24:
            return rf"\overset{{\frown}}{{{lines[0] if lines else ''}}}"
        if sel == 27:
            sub = lines[0] if lines else ""
            return f"_{{{sub}}}" if len(sub) > 1 else f"_{sub}"
        if sel == 28:
            sup = lines[1] if len(lines) > 1 else (lines[0] if lines else "")
            return f"^{{{sup}}}" if len(sup) > 1 else f"^{sup}"
        if sel == 29:
            sub = lines[0] if lines else ""
            sup = lines[1] if len(lines) > 1 else ""
            s_sub = f"_{{{sub}}}" if len(sub) > 1 else (f"_{sub}" if sub else "")
            s_sup = f"^{{{sup}}}" if len(sup) > 1 else (f"^{sup}" if sup else "")
            return f"{s_sub}{s_sup}"
        return "".join(lines)


def _decode_mathtype_ole_to_latex(
    zf: zipfile.ZipFile,
    rel_map: Dict[str, str],
    obj_el: ET._Element,
) -> Optional[str]:
    """解析 <w:object> 中的 WMF AppsMFCC / OLE Equation Native，直接还原为无损 LaTeX。"""
    img_el = obj_el.find(".//{urn:schemas-microsoft-com:vml}imagedata")
    ole_el = obj_el.find(".//{urn:schemas-microsoft-com:office:office}OLEObject")
    wmf_rid = img_el.get(f"{{{R_NS}}}id") if img_el is not None else None
    ole_rid = ole_el.get(f"{{{R_NS}}}id") if ole_el is not None else None

    for rid, extractor in ((wmf_rid, extract_mtef_from_wmf), (ole_rid, extract_mtef_from_ole)):
        target = rel_map.get(rid or "")
        if not target:
            continue
        zip_member = target if target.startswith("word/") else f"word/{target}"
        try:
            raw = zf.read(zip_member)
        except KeyError:
            continue
        mtef = extractor(raw)
        if mtef:
            ltx = MTEFParser(mtef).parse_equation()
            if ltx:
                return ltx
    return None


def _save_diagram_webp(img_bytes: bytes) -> Optional[str]:
    """将尺寸较大的几何/函数/实验配图无损缩放为紧凑 WebP 并保存至 q_images/。"""
    ensure_state_dirs()
    out_name = Path(question_image_key(img_bytes)).name
    out_path = Q_IMAGES_DIR / out_name
    if not out_path.exists():
        im = Image.open(io.BytesIO(img_bytes))
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        if im.mode == "RGBA":
            bg.paste(im, mask=im.split()[3])
        elif "transparency" in im.info:
            rgba = im.convert("RGBA")
            bg.paste(rgba, mask=rgba.split()[3])
        else:
            bg.paste(im.convert("RGB"))
        rgb = bg.convert("RGB")
        if rgb.width > 420:
            new_h = max(1, int(rgb.height * (420.0 / rgb.width)))
            rgb = rgb.resize((420, new_h), Image.Resampling.LANCZOS)
        rgb.save(str(out_path), format="WEBP", quality=78, method=4)
    return f"/q_images/{out_name}"


def _ocr_formula_sprites_via_ai(img_entries: List[Tuple[str, bytes]]) -> Dict[str, str]:
    """对无 MTEF 的纯位图小公式按 15 条一张拼图后调用 /api/v1/admin/ocr-formula-sheet 还原为 LaTeX。"""
    resolved: Dict[str, str] = {}
    if not img_entries:
        return resolved

    for start in range(0, len(img_entries), 12):
        batch = img_entries[start : start + 12]
        opened: List[Tuple[str, Image.Image]] = []
        for token, raw_b in batch:
            try:
                im = Image.open(io.BytesIO(raw_b))
                bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
                if im.mode == "RGBA":
                    bg.paste(im, mask=im.split()[3])
                else:
                    bg.paste(im.convert("RGB"))
                rgb = bg.convert("RGB")
                rgb = rgb.resize((max(16, rgb.width * 2), max(16, rgb.height * 2)), Image.Resampling.BICUBIC)
                opened.append((token, rgb))
            except Exception:
                continue
        if not opened:
            continue

        row_h = max(im.height for _, im in opened) + 16
        canvas_w = max(420, max(im.width for _, im in opened) + 90)
        canvas = Image.new("RGB", (canvas_w, row_h * len(opened) + 12), (255, 255, 255))
        draw = ImageDraw.Draw(canvas)
        for i, (_, im) in enumerate(opened):
            y = 6 + i * row_h
            draw.text((8, y + max(2, (im.height - 10) // 2)), f"{i + 1}:", fill=(0, 0, 0))
            canvas.paste(im, (48, y + 6))

        buf = io.BytesIO()
        canvas.save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        data_url = f"data:image/png;base64,{b64}"

        ok_ai = False
        try:
            payload = json.dumps({"imageDataUrl": data_url}, ensure_ascii=False).encode("utf-8")
            req = urllib.request.Request(
                "https://mrxu.uk/api/v1/admin/ocr-formula-sheet",
                data=payload,
                headers={
                    "X-Paper-Access-Code": os.getenv("MRXU_ADMIN_CODE") or os.getenv("ADMIN_ACCESS_CODE", ""),
                    "Content-Type": "application/json; charset=utf-8",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=50) as resp:
                res = json.loads(resp.read().decode("utf-8"))
            formulas = res.get("formulas") or {}
            if isinstance(formulas, dict) and formulas:
                for i, (token, _) in enumerate(opened):
                    val = str(formulas.get(str(i + 1)) or "").strip().strip("$")
                    if val:
                        resolved[token] = f"${val}$"
                ok_ai = True
        except Exception:
            pass

        if not ok_ai:
            engine = _get_rapid_ocr()
            if engine is not None:
                for token, im in opened:
                    try:
                        padded = ImageOps.expand(im, border=20, fill=(255, 255, 255))
                        ib = io.BytesIO()
                        padded.save(ib, format="PNG")
                        res, _ = engine(ib.getvalue())
                        if res:
                            txt = "".join(str(x[1]).strip() for x in res if float(x[2]) >= 0.4)
                            if txt:
                                resolved[token] = f"${txt}$"
                    except Exception:
                        pass
    return resolved


def _word_eq_field_to_latex(instr: str) -> str:
    """将 Word EQ 域指令（如 eq \\f(a,b)、eq \\r(n,x)）转换为标准 $...$ LaTeX。"""
    s = (instr or "").strip()
    if not re.match(r"^(?:eq|EQ)\b", s):
        return ""
    body = re.sub(r"^(?:eq|EQ)\b", "", s, count=1).strip()

    def split_top_args(arg_str: str) -> List[str]:
        parts: List[str] = []
        depth = 0
        cur: List[str] = []
        for ch in arg_str:
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth = max(0, depth - 1)
            elif ch in (",", "，") and depth == 0:
                parts.append("".join(cur).strip())
                cur = []
                continue
            cur.append(ch)
        parts.append("".join(cur).strip())
        return parts

    def convert_eq(txt: str) -> str:
        out: List[str] = []
        i = 0
        n = len(txt)
        while i < n:
            if txt[i] == "\\":
                # 读取命令名，如 \f(a,b), \r(a), \r(n,a), \s\up5(a)
                m = re.match(r"\\([A-Za-z]+)(?:\\(?:up|do|ai|di)\d*)?\s*\(", txt[i:])
                if m:
                    cmd = m.group(1).lower()
                    open_pos = i + len(m.group(0)) - 1
                    depth = 1
                    j = open_pos + 1
                    while j < n and depth > 0:
                        if txt[j] == "(":
                            depth += 1
                        elif txt[j] == ")":
                            depth -= 1
                        j += 1
                    inner = txt[open_pos + 1 : j - 1]
                    args = [convert_eq(a) for a in split_top_args(inner)]
                    if cmd == "f" and len(args) >= 2:
                        out.append(rf"\frac{{{args[0]}}}{{{args[1]}}}")
                    elif cmd == "r":
                        if len(args) >= 2 and args[0]:
                            out.append(rf"\sqrt[{args[0]}]{{{args[1]}}}")
                        elif args:
                            out.append(rf"\sqrt{{{args[0]}}}")
                    elif cmd in ("s", "up"):
                        out.append(f"^{{{args[0]}}}" if args else "")
                    elif cmd in ("o", "a"):
                        out.append(args[0] if args else "")
                    else:
                        out.append("".join(args))
                    i = j
                    continue
                # 忽略纯修饰开关如 \al \ac \ar \s \up5
                m_flag = re.match(r"\\[A-Za-z]+\d*", txt[i:])
                if m_flag:
                    i += len(m_flag.group(0))
                    continue
            out.append(_map_math_unicode(txt[i]))
            i += 1
        return "".join(out).strip()

    res = convert_eq(body)
    res = re.sub(r"\s+", " ", res).strip()
    if not res:
        return ""
    return f"${res}$"


def _parse_shape_pt(val_str: Optional[str]) -> Tuple[float, float]:
    if not val_str:
        return 0.0, 0.0
    wm = re.search(r"width\s*:\s*([\d.]+)\s*(pt|px|in|cm)?", val_str, re.I)
    hm = re.search(r"height\s*:\s*([\d.]+)\s*(pt|px|in|cm)?", val_str, re.I)

    def to_pt(m: Optional[re.Match]) -> float:
        if not m:
            return 0.0
        v = float(m.group(1))
        u = (m.group(2) or "pt").lower()
        if u == "px":
            return v * 0.75
        if u == "in":
            return v * 72.0
        if u == "cm":
            return v * 28.35
        return v

    return to_pt(wm), to_pt(hm)


def extract_docx_text(file_path: str) -> Dict[str, Any]:
    """完整解析 word/document.xml：OMML -> LaTeX、MathType OLE/WMF MTEF v5 -> LaTeX、小公式 OCR 还原、几何大图转 WebP 关联。"""
    with zipfile.ZipFile(file_path, "r") as zf:
        if "word/document.xml" not in zf.namelist():
            return {"text": "", "ole_count": 0, "ocr_pages": 0, "total_pages": 0, "truncated_ocr": False}
        xml_bytes = zf.read("word/document.xml")
        rel_map: Dict[str, str] = {}
        if "word/_rels/document.xml.rels" in zf.namelist():
            rels_root = ET.fromstring(zf.read("word/_rels/document.xml.rels"))
            rel_map = {el.get("Id"): el.get("Target") for el in rels_root}

        parser = ET.XMLParser(recover=True, huge_tree=True)
        root = ET.fromstring(xml_bytes, parser=parser)
        body = root.find(f"{{{W_NS}}}body")
        if body is None:
            return {"text": "", "ole_count": 0, "ocr_pages": 0, "total_pages": 0, "truncated_ocr": False}

        pending_bitmap_formulas: List[Tuple[str, bytes]] = []
        ole_decoded_count = 0
        omml_count = 0
        diagram_count = 0

        def handle_image_ref(zip_member: str, w_pt: float, h_pt: float) -> str:
            nonlocal ole_decoded_count, diagram_count
            try:
                raw_b = zf.read(zip_member)
            except KeyError:
                return ""
            ext = Path(zip_member).suffix.lower()

            # WMF 内嵌 AppsMFCC 优先无损解码
            if ext == ".wmf":
                mtef = extract_mtef_from_wmf(raw_b)
                if mtef:
                    ltx = MTEFParser(mtef).parse_equation()
                    if ltx:
                        ole_decoded_count += 1
                        return f"${ltx}$"

            # 判断位图真实尺寸与排版显示尺寸：小公式 vs 几何/函数/实验配图
            pix_w, pix_h = 0, 0
            try:
                with Image.open(io.BytesIO(raw_b)) as im_probe:
                    pix_w, pix_h = im_probe.size
            except Exception:
                pass

            eff_w = w_pt or float(pix_w) * 0.75
            eff_h = h_pt or float(pix_h) * 0.75
            is_large_diagram = (eff_w >= 48.0 and eff_h >= 40.0) or (pix_h >= 58 and pix_w >= 64)
            if is_large_diagram and ext in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif"):
                try:
                    rel_url = _save_diagram_webp(raw_b)
                    if rel_url:
                        diagram_count += 1
                        return f" [IMAGE:{rel_url}] "
                except Exception:
                    return ""

            if ext in (".png", ".jpg", ".jpeg", ".bmp", ".gif") and pix_h >= 8 and pix_w >= 6:
                token = f"@@FMIMG_{len(pending_bitmap_formulas):04d}@@"
                pending_bitmap_formulas.append((token, raw_b))
                return token
            return ""

        def para_to_text(p_el: ET._Element) -> str:
            nonlocal omml_count, ole_decoded_count
            parts: List[str] = []
            in_field = False
            skip_field_display = False
            field_instr_buf: List[str] = []

            def walk(node: ET._Element) -> None:
                nonlocal omml_count, ole_decoded_count, in_field, skip_field_display, field_instr_buf
                tag = _local_tag(node)
                if tag in ("pPr", "rPr"):
                    return
                if tag == "fldSimple":
                    eq_tex = _word_eq_field_to_latex(node.get(f"{{{W_NS}}}instr", ""))
                    if eq_tex:
                        parts.append(eq_tex)
                        return
                    for ch in node:
                        walk(ch)
                    return
                if tag == "AlternateContent":
                    choice = node.find("{http://schemas.openxmlformats.org/markup-compatibility/2006}Choice")
                    target_branch = choice if choice is not None else (list(node)[0] if len(node) else None)
                    if target_branch is not None:
                        for ch in target_branch:
                            walk(ch)
                    return
                if tag in ("oMath", "oMathPara"):
                    if tag == "oMathPara":
                        eqs = [
                            _omath_to_latex(om).strip()
                            for om in node.findall(f"./{{{M_NS}}}oMath")
                        ]
                        eqs = [e for e in eqs if e]
                        if eqs:
                            omml_count += len(eqs)
                            parts.append(" ".join(f"${e}$" for e in eqs))
                        return
                    ltx = _omath_to_latex(node).strip()
                    if ltx:
                        omml_count += 1
                        parts.append(f"${ltx}$")
                    return
                if tag == "object":
                    ltx = _decode_mathtype_ole_to_latex(zf, rel_map, node)
                    if ltx:
                        ole_decoded_count += 1
                        parts.append(f"${ltx}$")
                        return
                    img_el = node.find(".//{urn:schemas-microsoft-com:vml}imagedata")
                    shape_el = node.find(".//{urn:schemas-microsoft-com:vml}shape")
                    if img_el is not None:
                        rid = img_el.get(f"{{{R_NS}}}id")
                        tg = rel_map.get(rid or "")
                        if tg:
                            w_pt, h_pt = _parse_shape_pt(shape_el.get("style") if shape_el is not None else "")
                            zip_m = tg if tg.startswith("word/") else f"word/{tg}"
                            parts.append(handle_image_ref(zip_m, w_pt, h_pt))
                    return
                if tag in ("drawing", "pict"):
                    blip = node.find(".//{http://schemas.openxmlformats.org/drawingml/2006/main}blip")
                    if blip is not None:
                        rid = blip.get(f"{{{R_NS}}}embed") or blip.get(f"{{{R_NS}}}link")
                        ext_el = node.find(".//{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}extent")
                        cx = int(ext_el.get("cx", 0)) if ext_el is not None else 0
                        cy = int(ext_el.get("cy", 0)) if ext_el is not None else 0
                        tg = rel_map.get(rid or "")
                        if tg:
                            zip_m = tg if tg.startswith("word/") else f"word/{tg}"
                            parts.append(handle_image_ref(zip_m, cx / 12700.0, cy / 12700.0))
                        return
                    img_el = node.find(".//{urn:schemas-microsoft-com:vml}imagedata")
                    if img_el is not None:
                        rid = img_el.get(f"{{{R_NS}}}id")
                        shape_el = node.find(".//{urn:schemas-microsoft-com:vml}shape")
                        tg = rel_map.get(rid or "")
                        if tg:
                            w_pt, h_pt = _parse_shape_pt(shape_el.get("style") if shape_el is not None else "")
                            zip_m = tg if tg.startswith("word/") else f"word/{tg}"
                            parts.append(handle_image_ref(zip_m, w_pt, h_pt))
                    return
                if tag == "r":
                    va_el = node.find(f"{{{W_NS}}}rPr/{{{W_NS}}}vertAlign")
                    va = va_el.get(f"{{{W_NS}}}val", "") if va_el is not None else ""
                    r_parts: List[str] = []

                    def flush_r_parts() -> None:
                        if not r_parts:
                            return
                        txt_seg = "".join(r_parts)
                        r_parts.clear()
                        if va == "superscript" and txt_seg.strip():
                            txt_seg = f"$^{{{txt_seg.strip()}}}$"
                        elif va == "subscript" and txt_seg.strip():
                            txt_seg = f"$_{{{txt_seg.strip()}}}$"
                        parts.append(txt_seg)

                    for ch in node:
                        ctag = _local_tag(ch)
                        if ctag == "rPr":
                            continue
                        if ctag == "fldChar":
                            flush_r_parts()
                            ftype = ch.get(f"{{{W_NS}}}fldCharType", "")
                            if ftype == "begin":
                                in_field = True
                                skip_field_display = False
                                field_instr_buf = []
                            elif ftype == "separate":
                                if in_field and field_instr_buf:
                                    eq_tex = _word_eq_field_to_latex("".join(field_instr_buf))
                                    if eq_tex:
                                        parts.append(eq_tex)
                                        skip_field_display = True
                                in_field = False
                                field_instr_buf = []
                            elif ftype == "end":
                                if in_field and field_instr_buf:
                                    eq_tex = _word_eq_field_to_latex("".join(field_instr_buf))
                                    if eq_tex:
                                        parts.append(eq_tex)
                                in_field = False
                                skip_field_display = False
                                field_instr_buf = []
                            continue
                        if ctag == "instrText":
                            field_instr_buf.append(ch.text or "")
                            continue
                        if ctag == "t":
                            if not skip_field_display:
                                r_parts.append(ch.text or "")
                        elif ctag == "tab":
                            if not skip_field_display:
                                r_parts.append(" ")
                        elif ctag == "br":
                            r_parts.append("\n")
                        elif ctag == "sym":
                            char_hex = ch.get(f"{{{W_NS}}}char", "")
                            if char_hex:
                                try:
                                    r_parts.append(_map_math_unicode(chr(int(char_hex, 16))))
                                except ValueError:
                                    pass
                        else:
                            flush_r_parts()
                            walk(ch)
                    flush_r_parts()
                    return
                for ch in node:
                    walk(ch)

            walk(p_el)
            raw = "".join(parts)
            raw = raw.replace("\u00a0", " ").replace("\u3000", " ")
            raw = re.sub(r"[ \t]{2,}", " ", raw)
            return raw.strip()

        lines: List[str] = []
        for child in body:
            tag = _local_tag(child)
            if tag == "p":
                t = para_to_text(child)
                if t:
                    lines.append(t)
            elif tag == "tbl":
                for tr in child.findall(f".//{{{W_NS}}}tr"):
                    cells = []
                    for tc in tr.findall(f"./{{{W_NS}}}tc"):
                        cell_parts = []
                        for p in tc.findall(f".//{{{W_NS}}}p"):
                            pt = para_to_text(p)
                            if pt:
                                cell_parts.append(pt)
                        if cell_parts:
                            cells.append(" ".join(cell_parts))
                    if cells:
                        lines.append(" | ".join(cells))

        joined_text = "\n".join(lines)
        if pending_bitmap_formulas:
            ocr_map = _ocr_formula_sprites_via_ai(pending_bitmap_formulas)
            for token, _ in pending_bitmap_formulas:
                joined_text = joined_text.replace(token, ocr_map.get(token, ""))

    return {
        "text": joined_text,
        "ole_count": ole_decoded_count,
        "omml_count": omml_count,
        "diagram_count": diagram_count,
        "ocr_pages": 0,
        "total_pages": 0,
        "truncated_ocr": False,
    }


def _is_garbled_or_empty_pdf_page(text: str, page: Optional[pymupdf.Page] = None) -> bool:
    """判定 PDF 页是否为空白扫描页或方正/CID 乱码字库页。"""
    if page is not None:
        try:
            fonts_str = " ".join(str(f[3]) for f in page.get_fonts()).lower()
            if "fzbookmaker" in fonts_str or "dlfont" in fonts_str or "ssj-pk" in fonts_str:
                return True
        except Exception:
            pass
    s = (text or "").strip()
    if len(s) < 25:
        return True
    garbled_hits = len(re.findall(r"/G[0-9A-Fa-f]{2}|\(cid:\d+\)|[\uE000-\uF8FF\ufffd]", s))
    if garbled_hits >= 5 and (garbled_hits * 3 / max(1, len(s))) > 0.08:
        return True
    displaced_punct = len(re.findall(r"[!\"#$%&*+@]{2,}|(?<=[\u4e00-\u9fa5])[!#)$%\"&+]{2,}", s))
    if displaced_punct >= 4:
        return True
    readable = len(re.findall(r"[\u4e00-\u9fa5A-Za-z0-9]", s))
    if readable < 25:
        return True
    return False


def _get_rapid_ocr():
    global _RAPID_OCR_ENGINE, _RAPID_OCR_FAILED
    if _RAPID_OCR_FAILED:
        return None
    if _RAPID_OCR_ENGINE is None:
        try:
            from rapidocr_onnxruntime import RapidOCR
            _RAPID_OCR_ENGINE = RapidOCR()
        except Exception:
            _RAPID_OCR_FAILED = True
            return None
    return _RAPID_OCR_ENGINE


def _run_windows_winrt_ocr(img_path: Path) -> str:
    """RapidOCR 异常时的 Windows 原生 WinRT zh-Hans-CN 兜底识图。"""
    ps_image_path = str(img_path).replace("'", "''")
    ps = (
        "$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false); "
        "Add-Type -AssemblyName System.Runtime.WindowsRuntime; "
        "$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]; "
        "$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]; "
        "$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]; "
        "$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]; "
        "$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]; "
        "function Await($op,$t){$m=$asTask.MakeGenericMethod($t);$tsk=$m.Invoke($null,@($op));$tsk.Wait();$tsk.Result}; "
        f"$f=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync('{ps_image_path}')) ([Windows.Storage.StorageFile]); "
        "$s=Await ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream]); "
        "$d=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder]); "
        "$b=Await ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]); "
        "$lang=[Windows.Globalization.Language]::new('zh-Hans-CN'); "
        "$ocr=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang); "
        "$res=Await ($ocr.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult]); "
        "Write-Output $res.Text"
    )
    proc = subprocess.run(["powershell", "-NoProfile", "-Command", ps], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30)
    return (proc.stdout or "").strip() if proc.returncode == 0 else ""


def _ocr_single_pdf_page(page: pymupdf.Page, page_idx: int) -> str:
    """渲染临时清晰页面图 -> 离线 OCR 识别 -> 立即删除临时图片。"""
    ensure_state_dirs()
    rect = page.rect
    max_dim = max(rect.width, rect.height, 1.0)
    dpi = 175
    if max_dim * (dpi / 72.0) > 2100:
        dpi = max(110, int(2100 * 72.0 / max_dim))
    tmp_img = TMP_OCR_DIR / f"ocr_{uuid.uuid4().hex[:12]}_p{page_idx + 1}.png"
    try:
        pix = page.get_pixmap(dpi=dpi, alpha=False)
        pix.save(str(tmp_img))
        del pix

        engine = _get_rapid_ocr()
        if engine is not None:
            result, _ = engine(str(tmp_img))
            if result:
                # 按纵坐标聚类排序，保持题目自然阅读行序
                lines_with_pos = []
                for item in result:
                    box, text, conf = item[0], item[1], float(item[2])
                    if conf < 0.35 or not str(text).strip():
                        continue
                    y_top = min(pt[1] for pt in box)
                    x_left = min(pt[0] for pt in box)
                    lines_with_pos.append((round(y_top / 16.0), x_left, str(text).strip()))
                lines_with_pos.sort(key=lambda t: (t[0], t[1]))
                merged_lines: List[str] = []
                cur_row = None
                cur_buf: List[str] = []
                for row_bucket, _, txt in lines_with_pos:
                    if cur_row is None or abs(row_bucket - cur_row) <= 1:
                        cur_buf.append(txt)
                        cur_row = row_bucket if cur_row is None else cur_row
                    else:
                        merged_lines.append(" ".join(cur_buf))
                        cur_buf = [txt]
                        cur_row = row_bucket
                if cur_buf:
                    merged_lines.append(" ".join(cur_buf))
                return "\n".join(merged_lines)

        return _run_windows_winrt_ocr(tmp_img)
    finally:
        # 硬红线：识图后立即删除本地临时图片，绝不留存、绝不入库
        try:
            tmp_img.unlink(missing_ok=True)
        except Exception:
            pass


def extract_pdf_text(file_path: str, max_ocr_pages: int = 12) -> Dict[str, Any]:
    page_texts: List[str] = []
    ocr_pages = 0
    truncated_ocr = False
    doc = pymupdf.open(file_path)
    total_pages = len(doc)
    try:
        for i, page in enumerate(doc):
            raw = page.get_text("text") or ""
            if _is_garbled_or_empty_pdf_page(raw, page):
                if ocr_pages < max_ocr_pages:
                    ocr_txt = _ocr_single_pdf_page(page, i)
                    ocr_pages += 1
                    if ocr_txt.strip():
                        page_texts.append(ocr_txt.strip())
                else:
                    truncated_ocr = True
            else:
                # 清理页眉页脚噪音与多余空行
                cleaned = re.sub(r"[ \t]+\n", "\n", raw)
                page_texts.append(cleaned.strip())
    finally:
        doc.close()

    return {
        "text": "\n".join(p for p in page_texts if p),
        "ole_count": 0,
        "ocr_pages": ocr_pages,
        "total_pages": total_pages,
        "truncated_ocr": truncated_ocr,
    }


# ==================== 3. 切题、解析与知识库拆分 ====================
BOILERPLATE_LINE_RE = re.compile(
    r"^(?:绝密\s*[★‧·]?\s*启用前|绝密.*使用完毕前|注意事项[:：]?|★\s*祝考试顺利\s*★|考生务必|"
    r"选择题的作答[:：]|非选择题|答题前|考试时间[:：]|满分[:：]|考试结束后|"
    r"(?:\d+\s*[.．、])?\s*(?:答题前|选择题的作答|非选择题|考生必须|可能用到的相对原子质量|本试卷共)|"
    r"第[ⅠⅡ]卷|本试卷共\s*\d+\s*页|第\s*\d+\s*页\s*[/／]?\s*共\s*\d+\s*页|学科网|原创精品资源|"
    r"微信|公众号|扫码关注|版权所有|侵权必究|内部资料|机密|高[一二三]?(?:语文|数学|英语|物理|化学|生物|政治|历史|地理)\s*第\s*\d+\s*页)"
)

SECTION_HEADER_RE = re.compile(
    r"^(?:[一二三四五六七八九十]+)\s*[、.．]\s*(.+)$"
)

TOP_Q_MARKER_RE = re.compile(
    r"(?m)^\s*(?:第\s*(\d{1,3})\s*题|【\s*题?\s*(\d{1,3})\s*】|(\d{1,3})\s*[．.、])\s*"
)


INLINE_BOILERPLATE_RE = re.compile(
    r"(?:第\s*\d+\s*页\s*[（(|｜/／]?\s*共\s*\d+\s*页\s*[)）]?|共\s*\d+\s*页\s*[|｜/／]?\s*第\s*\d+\s*页|本试卷共\s*\d+\s*页|"
    r"绝密\s*[★‧·•]?\s*启用前|绝密\s*[★‧·•]?\s*使用完毕前|★\s*祝考试顺利\s*★|[…\.·○]*[装订线]{1,2}[…\.·○]+(?:[装订线]+[…\.·○]*)?|"
    r"来源\s*[:：]\s*(?:https?://|www\.)\S+|【?\s*公众号\s*[:：][^】\n]+】?|学科网（北京）股份有限公司|原创精品资源)"
)


def clean_inline_boilerplate(text: str) -> str:
    """清除混入题干、选项、答案、解析行内的页眉页脚与水印噪点。"""
    s = INLINE_BOILERPLATE_RE.sub(" ", text or "")
    return re.sub(r"[ \t]{2,}", " ", s).strip()


def infer_qtype_from_section(sec_title: str) -> str:
    if re.search(r"单选|多选|选择", sec_title):
        return "选择"
    if re.search(r"填空", sec_title):
        return "填空"
    if re.search(r"实验|探究", sec_title):
        return "实验"
    if re.search(r"作文|写作|表达", sec_title):
        return "写作"
    if re.search(r"阅读|现代文|古诗文|文言文|完形", sec_title):
        return "阅读"
    return "解答"


def clean_exam_lines(raw_text: str) -> Tuple[str, List[Tuple[int, str]]]:
    """清理试卷样板声明，记录大题分段（选择/填空/解答）与文本位置。"""
    lines = raw_text.replace("\r\n", "\n").split("\n")
    kept: List[str] = []
    section_markers: List[Tuple[int, str]] = []
    pos = 0
    for ln in lines:
        s = clean_inline_boilerplate(ln)
        if not s:
            continue
        if BOILERPLATE_LINE_RE.match(s):
            continue
        sec_m = SECTION_HEADER_RE.match(s)
        if sec_m and len(s) < 65:
            section_markers.append((pos, infer_qtype_from_section(sec_m.group(1))))
            continue
        kept.append(s)
        pos += len(s) + 1
    return "\n".join(kept), section_markers


_SIBLING_ANS_CACHE: Dict[str, str] = {}
_SIBLING_PARSED_CACHE: Dict[str, List[Dict[str, Any]]] = {}


def _extract_answer_summary_from_analysis(ana_txt: str, full_q_text: str = "") -> str:
    """当【解析】或【解答】存在但缺少显式【答案】时，提取简洁参考答案结论。"""
    s = (ana_txt or "").strip()
    if not s:
        return ""
    m_say = re.findall(r"(?:^|[。；\n])\s*(?:答|答案|故答案为|故选)[:：]?\s*([^\n。；]{1,120})", s)
    if m_say:
        return m_say[-1].strip(" 。；，,")
    m_concl = re.findall(r"(?:综上[,，]?|因此[,，]?|所以[,，]?|故)\s*([^\n。]{2,110})", s)
    if m_concl:
        cand = m_concl[-1].strip(" 。；，,")
        if len(cand) >= 2:
            return cand
    if re.search(r"证明|求证|得证", s + " " + full_q_text):
        return "证明过程见解析。"
    first_ln = s.split("\n")[0].strip()
    return first_ln[:110] + ("…" if len(first_ln) > 110 else "")


def _split_inline_numbered_answers(line: str) -> List[str]:
    """将同行多项答案（如 '1. thinking 2. concrete' 或 '1. B 2. A 3. D'）拆分为独立条目。"""
    s = re.sub(r"^(?:I|II|III|IV|V|VI|Ⅰ|Ⅱ|Ⅲ|Ⅳ|Ⅴ|Ⅵ)\s*[．.、]\s*", "", line.strip())
    hits = list(re.finditer(r"(?:^|(?<=\s))(\d{1,3})\s*[.．、]\s*(?=\S)", s))
    if len(hits) < 2:
        return [s] if s else []
    # 验证至少有一组连续或合理递增的题号，防止把小数或日期误拆
    nums = [int(h.group(1)) for h in hits]
    if not any(nums[i] + 1 == nums[i + 1] for i in range(len(nums) - 1)):
        return [s] if s else []
    parts: List[str] = []
    for i, h in enumerate(hits):
        end = hits[i + 1].start() if i + 1 < len(hits) else len(s)
        seg = s[h.start():end].strip()
        if seg:
            parts.append(seg)
    return parts


def _parse_answer_entries(ans_part: str) -> Tuple[Dict[str, Tuple[str, str]], List[Tuple[str, str, str]]]:
    """解析集中参考答案区：兼容【N题答案】、N.【答案】、常规 N.、同行多答、连串ABCD、纵列表格。"""
    ans_map: Dict[str, Tuple[str, str]] = {}
    seq_entries: List[Tuple[str, str, str]] = []
    text = (ans_part or "").strip()
    if not text:
        return ans_map, seq_entries

    def record(qno: str, ans_txt: str, ana_txt: str) -> None:
        a = re.sub(r"^(?:【答案】|参考答案[:：]|答案[:：])\s*", "", (ans_txt or "").strip()).strip()
        b = re.sub(r"^(?:【解析】|【分析】|【详解】|解析[:：]|分析[:：]|详解[:：])\s*", "", (ana_txt or "").strip()).strip()
        if not a and b:
            a = _extract_answer_summary_from_analysis(b)
        if not a and not b:
            return
        if qno not in ans_map:
            ans_map[qno] = (a, b)
        seq_entries.append((qno, a, b))

    # 格式1：【1题答案】\n【答案】C ...
    ti_blocks = re.split(r"(?=(?:^|\n)\s*【\s*\d{1,3}\s*题答案\s*】)", text)
    if sum(1 for c in ti_blocks if re.match(r"^\s*【\s*\d{1,3}\s*题答案\s*】", c)) >= 2:
        for ch in ti_blocks:
            m = re.match(r"^\s*【\s*(\d{1,3})\s*题答案\s*】\s*([\s\S]+)$", ch.strip())
            if not m:
                continue
            qno, rest = m.group(1), m.group(2).strip()
            # 截断下一个大题说明行
            rest = re.split(r"\n\s*[一二三四五六七八九十]+、[^\n]{2,50}", rest, maxsplit=1)[0].strip()
            ana_split = re.split(r"(?:【(?:解析|分析|详解|思路)】|(?:^|\n)\s*(?:解析|分析|详解)[:：])", rest, maxsplit=1)
            ans_txt = ana_split[0].strip()
            ana_txt = ana_split[1].strip() if len(ana_split) > 1 else ""
            record(qno, ans_txt, ana_txt)
        if seq_entries:
            return ans_map, seq_entries

    # 格式2：紧凑选择题字母串（如 DDBDA ABABA ACBBD CDABA）
    lines = [ln.strip() for ln in text.split("\n") if ln.strip()]
    compact_letters: List[str] = []
    for ln in lines:
        if re.match(r"^(?:[A-Da-d]{4,10}(?:\s+|$)){2,}$", ln) or re.match(r"^[A-D]{6,}$", ln):
            compact_letters.extend(list(re.sub(r"[^A-Da-d]", "", ln).upper()))
    if len(compact_letters) >= 5 and len(compact_letters) >= len("".join(compact_letters)) * 0.5:
        for i, letter in enumerate(compact_letters, 1):
            record(str(i), letter, "")
        return ans_map, seq_entries

    # 格式3：纵列表格答案（如 1 \n 2 \n ... \n 7 \n C \n C ...）
    idx_line = 0
    while idx_line + 3 < len(lines):
        if lines[idx_line].isdigit():
            nums: List[str] = []
            j = idx_line
            while j < len(lines) and re.fullmatch(r"\d{1,3}", lines[j]):
                nums.append(lines[j])
                j += 1
            if len(nums) >= 3 and j + len(nums) <= len(lines):
                vals = lines[j : j + len(nums)]
                if all(re.fullmatch(r"[A-D]{1,4}", v) for v in vals):
                    for n_k, v_k in zip(nums, vals):
                        record(n_k, v_k, "")
                    idx_line = j + len(nums)
                    continue
        idx_line += 1

    # 格式4：标准/同行/节次编号解析（预处理同行多题与 I./II. 前缀）
    expanded_lines: List[str] = []
    for ln in lines:
        if re.match(r"^(?:第[一二三四五六七八九十IVX]+卷|[一二三四五六七八九十]+、.{0,50}|[\u4e00-\u9fa5]{2,20}(?:试题|测试卷|参考答案)\s*$)", ln):
            continue
        expanded_lines.extend(_split_inline_numbered_answers(ln))

    expanded_text = "\n".join(expanded_lines)
    chunks = re.split(r"(?m)(?=^\s*(?:\d{1,3})\s*[．.、])", expanded_text)
    for ch in chunks:
        ch = ch.strip()
        qm = re.match(r"^(\d{1,3})\s*[．.、]\s*([\s\S]+)$", ch)
        if not qm:
            continue
        qno = qm.group(1)
        rest = qm.group(2).strip()
        # 形如 "B B项，..." 或 "1. 解：..." 或 "1. 【答案】... 【解析】..." 或 "1. 解析：..."
        if re.match(r"^(?:【?(?:解析|分析|详解|思路)】?[:：])", rest):
            ana_body = re.sub(r"^(?:【?(?:解析|分析|详解|思路)】?[:：])\s*", "", rest).strip()
            record(qno, "", ana_body)
            continue
        ana_split = re.split(r"(?:【(?:解析|分析|详解|思路)】|(?:^|\s|\n)(?:解析|分析|详解)[:：])", rest, maxsplit=1)
        ans_txt = ana_split[0].strip()
        ana_txt = ana_split[1].strip() if len(ana_split) > 1 else ""
        # 检查如 "B B项，“...”理解错误"
        m_compact_choice = re.match(r"^([A-D]{1,4})\s+([A-D]项[，,].+|[\u4e00-\u9fa5]{4,}[\s\S]+)$", ans_txt)
        if m_compact_choice and not ana_txt:
            ans_txt, ana_txt = m_compact_choice.group(1), m_compact_choice.group(2)
        record(qno, ans_txt, ana_txt)

    return ans_map, seq_entries


def split_end_answers_section(clean_text: str) -> Tuple[str, Dict[str, Tuple[str, str]], List[Tuple[str, str, str]]]:
    """支持将文末统一附带的“参考答案 / 答案与解析 / 【N题答案】 / N.【答案】”按题号与顺序配对到各题。"""
    n = len(clean_text)
    if n < 60:
        return clean_text, {}, []

    # 1) 显式集中答案标题
    hdr_re = re.compile(
        r"(?im)^\s*(?:"
        r"参考答案(?:[及与和]解析)?|答案[与和]解析|试题答案|答案详解|［答案］|\[答案\]"
        r"|[^\n]{2,45}(?:试题卷|模拟卷|测试卷|适应性训练|检测试题)[^\n]{0,16}答案[:：]?"
        r"|【答案】(?=\s*\n?\s*\d{1,3}\s*[.．、])"
        r")\s*[:：]?\s*$"
    )
    m = hdr_re.search(clean_text, pos=int(n * 0.16))
    split_pos = -1
    ans_start = -1
    if m:
        split_pos = m.start()
        ans_start = m.end()
    else:
        # 2) 无显式“参考答案”大标题，直接以【1题答案】结尾（如华师一附中）
        m_ti = re.search(r"(?m)^\s*【\s*1\s*题答案\s*】", clean_text[int(n * 0.28):])
        if m_ti:
            abs_pos = int(n * 0.28) + m_ti.start()
            # 往前剥离紧邻的重复卷首/大题说明行，防止污染前一题题干
            head_prefix = clean_text[:abs_pos].rstrip()
            p_lines = head_prefix.split("\n")
            while p_lines and re.search(r"试题|试卷|检测|单项选择题|答案与解析|注意事项", p_lines[-1]) and not re.search(r"[？?]|（\s*）", p_lines[-1]):
                p_lines.pop()
            split_pos = len("\n".join(p_lines))
            ans_start = abs_pos
        else:
            # 3) 无显式大标题，文末以 "1.【答案】" 连续展开（如云学新高考联盟）
            m_qans = re.search(r"(?m)^\s*1\s*[.．、]?\s*【答案】", clean_text[int(n * 0.28):])
            if m_qans:
                abs_pos = int(n * 0.28) + m_qans.start()
                if re.search(r"(?m)^\s*2\s*[.．、]?\s*【答案】", clean_text[abs_pos:]):
                    split_pos = abs_pos
                    ans_start = abs_pos

    if split_pos < 0 or ans_start < 0:
        return clean_text, {}, []

    body = clean_text[:split_pos].strip()
    ans_part = clean_text[ans_start:].strip()
    ans_map, seq_entries = _parse_answer_entries(ans_part)
    return body, ans_map, seq_entries


def _load_sibling_answers_for_file(file_path: Optional[str]) -> Tuple[Dict[str, Tuple[str, str]], List[Tuple[str, str, str]], List[Dict[str, Any]]]:
    """自动搜寻同级参考答案汇总（如 参考答案.DOCX）或 教师版（解析版）.docx，用于原卷版答案解析回填。"""
    if not file_path:
        return {}, [], []
    fp = Path(file_path)
    parent = fp.parent
    if not parent.exists():
        return {}, [], []

    # 1) 同目录 参考答案.DOCX / 参考答案.docx / 答案.docx（含全书各节答案按小标题分段）
    for cand_name in ("参考答案.DOCX", "参考答案.docx", "答案.docx", "答案.DOCX"):
        cand = parent / cand_name
        if cand.exists() and cand != fp:
            cache_key = str(cand)
            if cache_key not in _SIBLING_ANS_CACHE:
                try:
                    _SIBLING_ANS_CACHE[cache_key] = extract_docx_text(str(cand))["text"]
                except Exception:
                    _SIBLING_ANS_CACHE[cache_key] = ""
            full_ans_txt = _SIBLING_ANS_CACHE[cache_key]
            if full_ans_txt:
                stem = fp.stem
                # 提取编号前缀（如 "考点练40" / "基础专项练48"）
                prefix_m = re.match(r"^([A-Za-z\u4e00-\u9fa5]{1,12}\s*\d{1,3})", stem)
                anchor = prefix_m.group(1) if prefix_m else stem[:16]
                sec_m = re.search(rf"(?m)^[^\n]*{re.escape(anchor)}[^\n]*$", full_ans_txt)
                if sec_m:
                    after = full_ans_txt[sec_m.end():]
                    next_m = re.search(
                        r"(?m)^(?:考点练|基础专项练|基础练|课时练|分层作业|专题练|规范练|提分练)\s*\d{1,3}\b",
                        after,
                    )
                    sec_body = after[: next_m.start()] if next_m else after[:8000]
                    ans_map, seq_entries = _parse_answer_entries(sec_body.strip())
                    if ans_map or seq_entries:
                        return ans_map, seq_entries, []

    # 2) 同目录或 教师版（含答案解析）/解析版 子目录 中的 （解析版）/（解析卷）(.docx/.pdf)
    cleaned_name = re.sub(r"([）)])\d{6,}(?=\.(?:docx?|pdf)$)", r"\1", fp.name, flags=re.I)
    cand_names: List[str] = []
    for tag in ("（解析版）", "（解析卷）", "（答案版）", "（教师版）"):
        replaced = re.sub(r"[（(]\s*(?:原卷版|空白卷|学生版|试题版|考试版|无答案)\s*[）)]", tag, cleaned_name)
        if replaced != cleaned_name:
            cand_names.append(replaced)
            stem_rep = Path(replaced).stem
            for alt_ext in (".docx", ".pdf"):
                if not replaced.lower().endswith(alt_ext):
                    cand_names.append(f"{stem_rep}{alt_ext}")
    cand_paths: List[Path] = []
    search_dirs = [parent / "教师版（含答案解析）", parent / "答案解析版", parent / "解析版", parent]
    for sub_dir in parent.iterdir():
        if sub_dir.is_dir() and re.search(r"教师|解析|答案", sub_dir.name) and sub_dir not in search_dirs:
            search_dirs.append(sub_dir)
    for sd in search_dirs:
        if not sd.exists():
            continue
        for cn in cand_names:
            cand_paths.append(sd / cn)
    for cp in cand_paths:
        if cp.exists() and cp != fp:
            ck = str(cp)
            if ck not in _SIBLING_PARSED_CACHE:
                try:
                    raw_ans_doc = (
                        extract_pdf_text(str(cp), max_ocr_pages=8)["text"]
                        if cp.suffix.lower() == ".pdf"
                        else extract_docx_text(str(cp))["text"]
                    )
                    _SIBLING_PARSED_CACHE[ck] = split_questions_from_exam(raw_ans_doc, file_path=None)
                except Exception:
                    _SIBLING_PARSED_CACHE[ck] = []
            if _SIBLING_PARSED_CACHE[ck]:
                return {}, [], _SIBLING_PARSED_CACHE[ck]

    # 3) 同目录中以原卷前缀命名的独立答案卷（如 "数与式   答案解析.pdf"、"初中上分卷-化学-9上人教版答案及上分解析.pdf"）
    norm_self = re.sub(r"[\s_\-]+", "", fp.stem).lower()
    for sib in parent.iterdir():
        if not sib.is_file() or sib == fp or sib.suffix.lower() not in (".docx", ".pdf"):
            continue
        norm_sib = re.sub(r"[\s_\-]+", "", sib.stem).lower()
        if norm_sib.startswith(norm_self) and re.search(r"答案|解析|详解", sib.stem[len(fp.stem):] if len(sib.stem) > len(fp.stem) else sib.stem):
            ck = str(sib)
            if ck not in _SIBLING_ANS_CACHE:
                try:
                    _SIBLING_ANS_CACHE[ck] = (
                        extract_pdf_text(str(sib), max_ocr_pages=8)["text"]
                        if sib.suffix.lower() == ".pdf"
                        else extract_docx_text(str(sib))["text"]
                    )
                except Exception:
                    _SIBLING_ANS_CACHE[ck] = ""
            ans_txt = _SIBLING_ANS_CACHE[ck]
            if ans_txt:
                ans_map, seq_entries = _parse_answer_entries(ans_txt)
                if len(ans_map) >= 3 or len(seq_entries) >= 3:
                    return ans_map, seq_entries, []

    return {}, [], []


def _norm_stem_match_key(s: str) -> str:
    return re.sub(r"[\s\W_]+", "", (s or "").lower())[:28]


def split_questions_from_exam(raw_text: str, file_path: Optional[str] = None) -> List[Dict[str, Any]]:
    clean_text, section_markers = clean_exam_lines(raw_text)
    if not clean_text:
        return []
    body_text, end_ans_map, end_seq_list = split_end_answers_section(clean_text)

    # 识别每条顶层题号（仅在非【答案】/【解析】内部，且序号基本递增，避免拆碎【解析】里的步骤编号）
    lines = body_text.split("\n")
    blocks: List[Dict[str, Any]] = []
    cur_qno = ""
    cur_lines: List[str] = []
    cur_offset = 0
    in_solution_block = False
    last_num = 0
    running_offset = 0

    for ln in lines:
        if re.match(r"^(?:【答案】|【分析】|【详解】|【解答】|【解析】|参考答案[:：]|答案[:：])", ln):
            in_solution_block = True
        qm = re.match(r"^(?:第\s*(\d{1,3})\s*题|【\s*题?\s*(\d{1,3})\s*】|(\d{1,3})\s*[．.、])\s*(.*)$", ln)
        if qm:
            num_str = qm.group(1) or qm.group(2) or qm.group(3)
            num_val = int(num_str)
            rest = qm.group(4).strip()
            # 判断是否为真正的下一道独立题（首题，或递增题号，或跨大题重新从1开始且不在解析块内）
            is_new_q = (
                (not cur_qno and 1 <= num_val <= 30)
                or (cur_qno and not in_solution_block and 1 <= num_val <= 120)
                or (cur_qno and in_solution_block and (num_val == last_num + 1 or (last_num >= 4 and num_val == 1)) and len(rest) >= 4)
            )
            if is_new_q and not re.match(r"^\d{2,4}[年月日]", ln) and not re.match(r"^\d+\s*[．.、]\s*\d+\s*分", ln):
                if cur_qno and cur_lines:
                    blocks.append({"qno": cur_qno, "offset": cur_offset, "text": "\n".join(cur_lines)})
                cur_qno = num_str
                cur_lines = [rest if rest else ln]
                cur_offset = running_offset
                in_solution_block = False
                last_num = num_val
                running_offset += len(ln) + 1
                continue

        if cur_qno:
            cur_lines.append(ln)
        running_offset += len(ln) + 1

    if cur_qno and cur_lines:
        blocks.append({"qno": cur_qno, "offset": cur_offset, "text": "\n".join(cur_lines)})

    # 检查是否存在同级集中答案文档或解析版
    sib_map: Dict[str, Tuple[str, str]] = {}
    sib_seq: List[Tuple[str, str, str]] = []
    sib_qs: List[Dict[str, Any]] = []
    if file_path and not end_ans_map and not end_seq_list:
        sib_map, sib_seq, sib_qs = _load_sibling_answers_for_file(file_path)

    active_map = end_ans_map or sib_map
    active_seq = end_seq_list or sib_seq
    use_seq_direct = bool(active_seq) and (len(active_seq) > len(active_map) or len(active_seq) == len(blocks))

    parsed_items: List[Dict[str, Any]] = []
    sib_by_key = {_norm_stem_match_key(sq["stem"]): sq for sq in sib_qs if sq.get("stem")}

    for blk_idx, blk in enumerate(blocks):
        raw_blk = blk["text"].strip()
        if len(raw_blk) < 10:
            continue

        sec_hint = "解答"
        for off, qt in section_markers:
            if off <= blk["offset"]:
                sec_hint = qt

        seq_pair: Optional[Tuple[str, str]] = None
        if use_seq_direct and blk_idx < len(active_seq) and active_seq[blk_idx][0] == blk["qno"]:
            seq_pair = (active_seq[blk_idx][1], active_seq[blk_idx][2])

        item = _parse_single_question_block(raw_blk, blk["qno"], sec_hint, active_map, seq_pair)
        if item is not None:
            if sib_qs and (not item["answer"] or not item["analysis"]):
                mk = _norm_stem_match_key(item["stem"])
                matched_sib = sib_by_key.get(mk)
                if not matched_sib and blk_idx < len(sib_qs):
                    matched_sib = sib_qs[blk_idx]
                if matched_sib:
                    if not item["answer"] and matched_sib.get("answer"):
                        item["answer"] = matched_sib["answer"]
                    if not item["analysis"] and matched_sib.get("analysis"):
                        item["analysis"] = matched_sib["analysis"]
                    if not item.get("image_url") and matched_sib.get("image_url"):
                        item["image_url"] = matched_sib["image_url"]
            # 硬性准入红线：无标准答案或无解析的空白题一律跳过，绝不写入占位词污染题库
            if _is_valid_answer_and_analysis(item["answer"], item["analysis"]):
                parsed_items.append(item)

    return parsed_items


def _is_valid_answer_and_analysis(answer: str, analysis: str) -> bool:
    a = (answer or "").strip()
    n = (analysis or "").strip()
    if not a or not n:
        return False
    if re.match(r"^(?:略|暂无|见解析|参考解析|待教师核校|答案略)(?:$|[\s（(，,。\.：:])", a) or "待教师核校" in a:
        return False
    if re.match(r"^(?:略|暂无|暂无解析|解析略|详见原卷参考解析)(?:$|[\s（(，,。\.：:])", n) or re.search(r"按《(?:考点)?过关手册》对应通法|待教师核校", n):
        return False
    return True


def _parse_single_question_block(
    block_text: str,
    qno: str,
    sec_hint: str,
    end_ans_map: Dict[str, Tuple[str, str]],
    seq_ans_pair: Optional[Tuple[str, str]] = None,
) -> Optional[Dict[str, Any]]:
    answer = ""
    analysis = ""

    # 分离【答案】【分析】【详解】【解答】【解析】
    ans_m = re.search(
        r"(?:^|\n)\s*(?:【答案】|参考答案[:：]|答案[:：])\s*([\s\S]*?)(?=(?:\n\s*(?:【分析】|【详解】|【解答】|【解析】|【点评】|解析[:：]|思路[:：]))|$)",
        block_text,
    )
    if ans_m:
        answer = ans_m.group(1).strip()

    ana_m = re.search(
        r"(?:^|\n)\s*(?:【分析】|【详解】|【解析】|解析[:：]|思路[:：])\s*([\s\S]*?)(?=(?:\n\s*(?:【解答】|【点评】))|$)",
        block_text,
    )
    sol_m = re.search(
        r"(?:^|\n)\s*(?:【解答】)\s*([\s\S]*?)(?=(?:\n\s*(?:【点评】))|$)",
        block_text,
    )
    ana_parts: List[str] = []
    if ana_m and ana_m.group(1).strip():
        ana_parts.append(ana_m.group(1).strip())
    if sol_m and sol_m.group(1).strip():
        ana_parts.append(sol_m.group(1).strip())
    analysis = "\n".join(ana_parts).strip()

    if not answer and sol_m:
        answer = _extract_answer_summary_from_analysis(sol_m.group(1), block_text)

    stem_and_opts = re.sub(
        r"(?:^|\n)\s*(?:【考点】|【难度】|【专题】|【答案】|【分析】|【详解】|【解答】|【解析】|【点评】|参考答案[:：]|答案[:：]|解析[:：])[\s\S]*$",
        "",
        block_text,
        flags=re.M,
    ).strip()

    if not answer:
        pair = seq_ans_pair or end_ans_map.get(qno)
        if pair:
            answer, end_ana = pair
            if not analysis and end_ana:
                analysis = end_ana
    elif not analysis:
        pair = seq_ans_pair or end_ans_map.get(qno)
        if pair and pair[1]:
            analysis = pair[1]

    # 提取配图 URL（优先取题干中的几何/实验主图），再剥离所有 [IMAGE:...] 占位符
    stem_imgs = re.findall(r"\[IMAGE:([^\]]+)\]", stem_and_opts)
    all_imgs = stem_imgs or re.findall(r"\[IMAGE:([^\]]+)\]", f"{answer}\n{analysis}")
    image_url = all_imgs[0].strip() if all_imgs else ""

    stem_and_opts = clean_inline_boilerplate(re.sub(r"\s*\[IMAGE:[^\]]+\]\s*", " ", stem_and_opts))
    answer = clean_inline_boilerplate(re.sub(r"\s*\[IMAGE:[^\]]+\]\s*", " ", answer))
    analysis = clean_inline_boilerplate(re.sub(r"\s*\[IMAGE:[^\]]+\]\s*", " ", analysis))

    # 提取选择题选项 A-D（从末尾逆向匹配，避免把“A、B、C三个选项”导语误判为选项起点）
    options: List[str] = []
    stem = stem_and_opts
    opt_cands = list(re.finditer(r"(?:^|\n|\s)A\s*[.．、]\s*", stem_and_opts))
    for opt_m in reversed(opt_cands):
        if opt_m.start() < 4:
            continue
        opt_block = stem_and_opts[opt_m.start():].strip()
        if re.match(r"^A\s*[、,，.]\s*B(?:\s*[、,，.]\s*C)?", opt_block, re.I):
            continue
        raw_parts = re.split(r"(?:^|\n|\s+)(?=[A-D]\s*[.．、]\s*)", opt_block)
        opt_matches = [
            re.sub(r"\s+", " ", p).strip()
            for p in raw_parts
            if re.match(r"^[A-D]\s*[.．、]", p.strip())
        ]
        letters = "".join(o[0] for o in opt_matches)
        if letters in ("ABC", "ABCD") and not any(
            len(re.sub(r"^[A-D]\s*[.．、]\s*", "", o)) == 0 or len(o) > 280 for o in opt_matches
        ):
            options = opt_matches[:4]
            stem = stem_and_opts[:opt_m.start()].strip()
            break

    # 剥离残留前缀题号
    stem = re.sub(r"^(?:第\s*\d+\s*题|【\s*题?\s*\d+\s*】|\(?\d+\)?\s*[、.．:：\)])\s*", "", stem).strip()

    # 质量校验：剔除过短文本、答案矩阵块或残留 [公式] 占位符的残缺题
    if "[公式]" in stem or "[公式]" in answer or "[公式]" in analysis or "[公式]" in "".join(options):
        return None
    if len(re.sub(r"\s+", "", stem)) < 8:
        return None
    if len(re.findall(r"[\u4e00-\u9fa5A-Za-z0-9]", stem)) < 6:
        return None
    if re.match(r"^[A-D]\s+\d+\s*[.．、]", stem):
        return None
    if len(re.findall(r"\b\d{1,3}\s*[.．、]\s*[A-D]\b", stem)) >= 2:
        return None
    if re.match(r"^(?:[A-D]\s*[,，、;；\s]*){2,}$", stem):
        return None
    if options and sum(1 for o in options if len(re.sub(r"^[A-D]\s*[.．、]\s*", "", o).strip()) < 1) >= 2:
        return None
    # 剔除试卷卷头说明、考纲提纲碎片、缺图题及缺原文听力题
    if re.match(r"^(?:本试卷由|本试卷共|本大题共|注意事项|考生须知|第[ⅠⅡ]卷|评分标准)|^会[做画连测认判断]|^(?:了解|掌握|理解)[^？?。]{0,24}$", stem):
        return None
    if re.search(r"如图|如图所示|如下?图|如左图|如右图|图\s*[①②③④甲乙丙123]|阴影部分|图中|观察图", stem) and not image_url:
        return None
    if re.search(r"听下面|听对话|听独白|听力", stem):
        return None

    qtype = "选择" if len(options) >= 3 else ("填空" if re.search(r"_{2,}|（\s*）\s*$|填空", stem) or sec_hint == "填空" else sec_hint)

    return {
        "stem": stem,
        "options": options,
        "answer": answer,
        "analysis": analysis,
        "question_type": qtype,
        "image_url": image_url,
    }


def enforce_question_size_limit(item: Dict[str, Any], max_bytes: int = MAX_QUESTION_BYTES) -> Dict[str, Any]:
    """严格保证单题写入 D1 的文本总 UTF-8 体积不超过 2 KB (<= 1980 bytes)，并保持 LaTeX $...$ 成对闭合。"""
    stem = re.sub(r"\s+", " ", item["stem"]).strip()
    options = [re.sub(r"\s+", " ", o).strip() for o in item["options"]]
    answer = re.sub(r"\s+", " ", item["answer"]).strip()
    analysis = re.sub(r"\s+", " ", item["analysis"]).strip()

    def payload_bytes(s: str, opts: List[str], ans: str, ana: str) -> int:
        opts_s = json.dumps(opts, ensure_ascii=False)
        return len(s.encode("utf-8")) + len(opts_s.encode("utf-8")) + len(ans.encode("utf-8")) + len(ana.encode("utf-8"))

    def trim_utf8(txt: str, limit: int) -> str:
        if limit <= 6:
            return "…"
        enc = txt.encode("utf-8")
        if len(enc) <= limit:
            return txt
        cut = enc[: limit - 3].decode("utf-8", errors="ignore").rstrip()
        # 避免截断在未闭合的 $...$ LaTeX 公式中间
        if len(re.findall(r"(?<!\\)\$", cut)) % 2 == 1:
            last_dollar = cut.rfind("$")
            if last_dollar >= 0:
                cut = cut[:last_dollar].rstrip()
        return cut + "…"

    if payload_bytes(stem, options, answer, analysis) > max_bytes:
        # 优先瘦身解析，再瘦身过长答案，最后兜底题干
        opts_b = len(json.dumps(options, ensure_ascii=False).encode("utf-8"))
        stem_b = len(stem.encode("utf-8"))
        if stem_b + opts_b > max_bytes - 160:
            stem = trim_utf8(stem, max_bytes - opts_b - 180)
            stem_b = len(stem.encode("utf-8"))
        rem = max_bytes - stem_b - opts_b
        if len(answer.encode("utf-8")) > max(120, rem // 2):
            answer = trim_utf8(answer, max(120, rem // 2))
        rem_ana = max_bytes - stem_b - opts_b - len(answer.encode("utf-8"))
        if len(analysis.encode("utf-8")) > rem_ana:
            analysis = trim_utf8(analysis, max(24, rem_ana))

    item["stem"] = stem
    item["options"] = options
    item["answer"] = answer
    item["analysis"] = analysis
    item["total_bytes"] = payload_bytes(stem, options, answer, analysis)
    return item


def build_kb_docs_from_text(
    raw_text: str,
    title: str,
    stage: str,
    subject_key: str,
    kb_category: str,
    source_name: str,
    matcher: "ManualNodeMatcher",
) -> List[Dict[str, Any]]:
    """将知识库讲义整理为紧凑纯文本 Markdown 卡片（每条 <= 5.8 KB），自动剔除冗余页眉。"""
    clean_lines = []
    for ln in raw_text.replace("\r\n", "\n").split("\n"):
        s = re.sub(r"\s+", " ", ln).strip()
        if not s or BOILERPLATE_LINE_RE.match(s):
            continue
        clean_lines.append(s)
    joined = "\n".join(clean_lines)
    if len(joined) < 40:
        return []

    # 按字符切分，单份最多生成 4 份连续精简讲义卡，防止超大资料刷爆 D1 空间
    docs: List[Dict[str, Any]] = []
    buf: List[str] = []
    cur_bytes = 0
    part_idx = 1

    for line in clean_lines:
        lb = len(line.encode("utf-8")) + 1
        if cur_bytes + lb > MAX_KB_DOC_BYTES and buf:
            content = "\n".join(buf)
            part_title = title if part_idx == 1 else f"{title}（续{part_idx}）"
            node = matcher.match(stage, subject_key, f"{part_title} {content[:400]}")
            docs.append({
                "stage": stage,
                "subject_key": subject_key,
                "manual_node_id": node["node_id"] if node else None,
                "kb_category": kb_category,
                "title": part_title[:115],
                "content_markdown": content,
                "source_file_name": source_name[:115],
            })
            buf = []
            cur_bytes = 0
            part_idx += 1
            if part_idx > 4:
                break
        if lb <= MAX_KB_DOC_BYTES:
            buf.append(line)
            cur_bytes += lb

    if buf and part_idx <= 4:
        content = "\n".join(buf)
        part_title = title if part_idx == 1 else f"{title}（续{part_idx}）"
        node = matcher.match(stage, subject_key, f"{part_title} {content[:400]}")
        docs.append({
            "stage": stage,
            "subject_key": subject_key,
            "manual_node_id": node["node_id"] if node else None,
            "kb_category": kb_category,
            "title": part_title[:115],
            "content_markdown": content,
            "source_file_name": source_name[:115],
        })
    return docs


# ==================== 4. 5,010 个 manual_nodes 逐题二阶段精准匹配（Top-15 检索 + Workers AI 精选） ====================
STOP_BIGRAMS = {
    "条件", "方法", "问题", "性质", "判断", "计算", "概念", "定义", "基础", "培优", "扩展",
    "应用", "综合", "练习", "训练", "专题", "章节", "知识", "题型", "小题", "规律", "特征",
    "解析", "答案", "关系", "情况", "步骤", "相关", "常见", "注意", "事项", "及其", "以及",
    "的用", "用法", "基本", "主要", "简单", "一般", "利用", "根据", "已知", "下列", "正确",
    "错误", "说法", "结果", "表示", "图形", "如图", "如果", "那么", "一个", "一种", "什么",
}

GENERIC_NODE_FILLER_RE = re.compile(
    r"第\s*\d+\s*[章节讲课]|专题\s*[\d\-]+|题型(?:方法)?\s*\d+\s*[:：]?|知识\s*\d+|拓展\s*\d*|考点\s*\d+|方法\s*\d+|【[^】]*】|（共\d+小题）|\(?\d+题型\)?|\d+\s*[、.．]\s*"
)

EN_STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "what", "how", "who", "did", "was",
    "were", "are", "you", "she", "her", "his", "ing", "from", "into", "have", "has",
    "had", "not", "but", "there", "be", "to", "of", "in", "on", "at", "an", "is", "it",
}

SUBJECT_SIGNAL_RULES_RAW: Dict[str, List[Tuple[str, List[str], int]]] = {
    "math": [
        (r"×\s*10[⁰¹²³⁴⁵⁶⁷⁸⁹^\-]|科学记数", ["科学记数法", "近似数"], 0),
        (r"相反数|倒数|绝对值|数轴|正数|负数|记作\s*[+\-﹣]|进货.*出货|\d+\s*[×÷]\s*[（(][\-﹣]\d+", ["有理数", "有理数乘除计算", "有理数混合计算", "正数、负数和0", "相反数", "倒数", "绝对值", "数轴"], 0),
        (r"平方根|算术平方根|立方根|无理数|实数大小", ["实数", "平方根", "立方根"], 0),
        (r"幂的乘方|同底数幂|积的乘方|单项式|多项式|整式|平方差|完全平方|[a-z][²³⁴⁵⁶⁷⁸⁹]|[²³⁴]\s*[)）]?\s*[·•⋅×*÷]", ["幂的乘除运算", "幂的乘方运算", "整式的乘法", "整式的除法", "同底数幂", "整式", "平方差公式", "完全平方公式"], re.I),
        (r"因式分解|提公因式|十字相乘|分组分解", ["因式分解"], 0),
        (r"分式|最简分式|分母不为|分式有意义|分式无意义|分式方程|增根|\([a-z0-9²³⁴+\-﹣]+\)\s*/\s*[a-z(]|[a-z0-9²³⁴]+\s*/\s*\([a-z0-9²³⁴+\-﹣]+\)", ["分式", "约分", "分式化简", "分式的乘除", "分式的加减", "最简分式", "分式有意义", "分式方程"], re.I),
        (r"二次根式|√[a-z0-9(]|最简二次根式|同类二次根式", ["二次根式"], re.I),
        (r"一元一次方程", ["一元一次方程"], 0),
        (r"二元一次方程|消元|加减消元|代入消元", ["二元一次方程"], 0),
        (r"不等式|解集|数轴表示解", ["不等式"], 0),
        (r"一元二次方程|一般形式|二次项系数|一次项系数|常数项|配方法|配方|配成|公式法", ["一元二次方程", "解法", "配方法", "判断一元二次方程"], 0),
        (r"判别式|b²\s*[－-]\s*4ac|有两个不相等|有两个相等|没有实数根|实数根", ["判别式", "根的情况"], 0),
        (r"韦达|根与系数|两根.*和|两根.*积|x₁\s*\+\s*x₂|x₁x₂", ["韦达定理", "根系关系"], 0),
        (r"增长率|握手|送礼物|传染|利润|降价|面积.*方程", ["增长率", "传播", "利润", "一元二次方程应用"], 0),
        (r"坐标|象限|x轴的距离|y轴的距离", ["平面直角坐标系", "点到坐标轴的距离"], 0),
        (r"关于原点对称|关于[xy]轴对称|对称点", ["点的对称规律", "点的对称"], 0),
        (r"点的平移", ["点的平移规律"], 0),
        (r"抛物线.*(?:平移|向左|向右|向上|向下)", ["二次函数图象变换", "图象变换"], 0),
        (r"一次函数|正比例函数|y\s*=\s*kx", ["一次函数", "正比例函数"], re.I),
        (r"反比例函数|双曲线|y\s*=\s*k/x|k的几何意义", ["反比例函数"], re.I),
        (r"抛物线|二次函数|y\s*=\s*ax²|顶点坐标|对称轴|开口", ["二次函数", "解析式", "图象变换", "图象和性质"], re.I),
        (r"展开图|三视图|俯视图|主视图|左视图|几何体|钟面", ["几何体的展开图", "三视图", "投影与视图"], 0),
        (r"全等|≌|SSS|SAS|ASA|AAS|HL", ["全等三角形"], 0),
        (r"等腰三角形|等边三角形|垂直平分线|轴对称|三线合一", ["等腰三角形", "轴对称"], 0),
        (r"勾股定理|直角三角形|斜边|Rt△", ["勾股定理", "直角三角形"], 0),
        (r"平行四边形|矩形|菱形|正方形|中点四边形|梯形|中位线", ["平行四边形", "矩形", "菱形", "正方形", "中点四边形"], 0),
        (r"旋转|顺时针|逆时针|中心对称", ["旋转", "中心对称"], 0),
        (r"⊙|圆内接四边形|圆周角|圆心角|垂径定理|弦长|切线|点与圆|直线与圆|弧长|扇形|圆锥侧面积", ["圆", "圆内接四边形", "垂径", "圆周角", "切线", "位置关系", "弧长"], 0),
        (r"相似|∽|位似|平行线分线段成比例", ["相似三角形", "平行线分线段成比例"], 0),
        (r"sin|cos|tan|锐角三角|特殊角|仰角|俯角|坡度|解直角三角形", ["锐角三角函数", "特殊角", "三角函数", "解三角形"], re.I),
        (r"sin\s*(?:30|45|60)|cos\s*(?:30|45|60)|tan\s*(?:30|45|60)|特殊角", ["特殊角的三角函数值", "锐角三角函数"], re.I),
        (r"平均数|中位数|众数|方差|极差|抽样调查|全面调查|必然事件|随机事件|树状图|列表|概率", ["数据分析", "中位数", "众数", "方差", "统计", "概率"], 0),
        (r"集合|∩|∪|∁|子集|真子集", ["集合"], 0),
        (r"充分|必要|充要|全称量词|存在量词|命题的否定", ["常用逻辑用语", "充分条件", "必要条件"], 0),
        (r"复数|虚数|共轭|模长|i²", ["复数"], re.I),
        (r"定义域|值域|单调|奇偶|周期|分段函数|抽象函数", ["函数的概念", "函数的性质", "单调性", "奇偶性"], 0),
        (r"指数|对数|ln|log|e\^x|幂函数", ["指数", "对数", "幂函数"], re.I),
        (r"导数|f'\(|极值|极大值|极小值|恒成立|极值点偏移|切线斜率|零点", ["导数", "单调性问题", "极值与最值", "不等式恒成立", "极值点偏移", "零点"], 0),
        (r"诱导公式|二倍角|辅助角|Asin|ω|解三角形|正弦定理|余弦定理", ["三角函数", "三角恒等变换", "解三角形"], 0),
        (r"向量|数量积|a·b|共线|模|外心|内心|重心|垂心", ["平面向量", "数量积"], 0),
        (r"数列|a_?n|S_?n|等差数列|等比数列|前n项和|错位相减|裂项", ["数列", "等差数列", "等比数列", "数列求和"], 0),
        (r"外接球|内切球|二面角|线面平行|线面垂直|面面垂直|棱柱|棱锥|空间向量", ["空间几何体", "平行", "垂直", "外接球", "空间向量"], 0),
        (r"椭圆|双曲线|抛物线|离心率|渐近线|焦点|准线|垂直弦|定点|定值|弦长", ["椭圆", "双曲线", "抛物线", "离心率", "圆锥曲线"], 0),
        (r"排列|组合|二项式|正态分布|超几何|独立性检验|条件概率|全概率|分布列|数学期望", ["排列与组合", "二项式定理", "分布列", "概率"], 0),
    ],
    "en": [
        (r"^\s*(?:A\.\s*(?:It['’]?s|It was|Yes|No|Sure|Sorry|Thank|That['’]?s|Never|Sounds|All right|At\s+\d|In\s+|On\s+|By\s+))", ["听力", "情景交际", "单项选择"], re.I),
        (r"^[a-z]{2,15}\s*A\.\s*[a-z]+", ["语音", "单词", "词汇", "单项选择"], re.I),
        (r"\b(?:What|Who|Where|When|Why|How|Which)\b.*\?", ["疑问句", "听力", "单项选择"], re.I),
        (r"\b(?:first|second|third|fourth|fifth|ninth|twelfth|twentieth|hundred|thousand|million|billion|five|ten|twenty|thirty|Page\s*_+|birthday)\b", ["数词", "基数词", "序数词"], re.I),
        (r"A\.\s*(?:a|an|the|/)\s+B\.\s*(?:a|an|the|/)|(?:^|\s)_{2,}\s+(?:apple|egg|hour|honest|useful|European|umbrella|university)\b", ["冠词", "不定冠词", "定冠词"], re.I),
        (r"\b(?:myself|himself|herself|themselves|ourselves|yourself|something|anything|nothing|everything|neither|either|both|none|whose|whom)\b", ["代词"], re.I),
        (r"\bA\.\s*(?:in|on|at|from|with|for|of|to|by|about|into|over|between|among)\s+B\.\s*(?:in|on|at|from|with|for|of|to|by|about|into|over|between|among)\b", ["介词", "介词短语"], re.I),
        (r"\b(?:put|look|take|give|turn|get|make|break|bring|call|come|go|pick|set|settle|depend|rely|link|connect|deal|carry)\s+(?:out|away|down|up|off|on|in|for|with|to|into|over|after|back|through)\b", ["短语动词", "动词", "介词短语", "词汇"], re.I),
        (r"\b(?:although|though|unless|until|because|since|so\s*\.\.\.\s*that|as soon as|in order that)\b", ["状语从句", "连词"], re.I),
        (r"\b(?:What\s+a|How\s+(?:nice|great|beautiful|wonderful|interesting))\b.*!", ["感叹句"], re.I),
        (r"\b(?:whether|if|that|what|who|where|when|why|how)\b.*\b(?:wonder|ask|know|tell|say|think)\b|\b(?:wonder|ask|know|tell|say|think)\b.*\b(?:whether|if|that|what|who|where|when|why|how)\b", ["宾语从句"], re.I),
        (r"\b(?:which|that|who|whom|whose|where|when)\b.*\b(?:is|are|was|were|has|have)\b", ["定语从句"], re.I),
        (r"\b(?:was|were|is|are)\s+\w+(?:ed|en)\b|\b(?:have|has|had)\s+been\b", ["被动语态", "语态"], re.I),
        (r"\b(?:yesterday|last\s+(?:week|year|month|Friday)|ago|next\s+(?:week|year|Friday)|will\s+be|since\s+\d{4}|already|yet)\b", ["时态"], re.I),
        (r"\b(?:to\s+[a-z]+|enjoy\s+\w+ing|finish\s+\w+ing|mind\s+\w+ing|devoted\s+to)\b", ["非谓语"], re.I),
        (r"\b(?:wish|if only|would have|had\s+\w+en.*would)\b", ["虚拟语气"], re.I),
        (r"(?:_{2,}|\(\s*\))\s*[（(][a-z]+[)）]", ["语法填空", "构词法", "副词", "形容词", "被动语态", "谓语动词的时态", "非谓语"], re.I),
        (r"[\u4e00-\u9fa5]{4,}.*[（(][A-Za-z.\s…]+[)）]", ["基本句型", "并列复合句", "主从复合句", "动词", "句子成分"], 0),
        (r"\bA\.\s*[a-z]{2,14}\s+B\.\s*[a-z]{2,14}\s+C\.\s*[a-z]{2,14}\s+D\.\s*[a-z]{2,14}", ["动词", "名词", "形容词", "完型填空", "单项选择", "词汇"], re.I),
        (r"_{2,}\s*（[\u4e00-\u9fa5]+）", ["词汇", "名词", "动词", "形容词", "拼写", "单词"], 0),
        (r"完形|阅读|七选五|首字母|书面表达|短文填空|语法填空|Directions:", ["完形填空", "阅读理解", "七选五", "首字母填词", "语法填空", "书面表达"], re.I),
    ],
    "phys": [
        (r"刻度尺|停表|秒表|长度.*估测|单位换算|误差|参照物|平均速度|s-t|v-t", ["长度", "运动的描述", "运动的快慢", "速度"], 0),
        (r"声音|音调|响度|音色|超声波|次声波|分贝|噪声", ["声音", "噪声"], 0),
        (r"温度计|熔化|凝固|汽化|液化|升华|凝华|沸腾|蒸发|晶体", ["温度", "熔化", "汽化", "升华"], 0),
        (r"光沿直线传播|小孔成像|光的反射|入射角|反射角|平面镜|光的折射|色散", ["光的直线传播", "光的反射", "平面镜", "光的折射"], 0),
        (r"凸透镜|凹透镜|焦距|倒立.*实像|放大镜|照相机|投影仪|近视眼|远视眼", ["透镜", "凸透镜"], 0),
        (r"天平|量筒|质量|密度|ρ\s*=|空心", ["质量", "密度"], 0),
        (r"重力|弹力|弹簧测力计|摩擦力|力的示意图|牛顿第一定律|惯性|二力平衡|平衡力|相互作用力", ["力", "摩擦力", "牛顿第一定律", "二力平衡", "运动和力"], 0),
        (r"压强|液体压强|大气压|托里拆利|连通器|流体压强|流速", ["压强", "液体压强", "大气压", "流体压强"], 0),
        (r"浮力|阿基米德|F浮|漂浮|悬浮|沉底|潜水艇|密度计|轮船", ["浮力", "浮沉条件"], 0),
        (r"做功|功率|动能|重力势能|弹性势能|机械能", ["功", "功率", "机械能"], 0),
        (r"杠杆|力臂|滑轮|定滑轮|动滑轮|机械效率|有用功|总功", ["杠杆", "滑轮", "机械效率"], 0),
        (r"内能|比热容|热值|热机|内燃机|四冲程|冲程|做功冲程|压缩冲程|热机效率|热力学", ["内能", "比热容", "热机", "热值", "热力学"], 0),
        (r"电荷|摩擦起电|串联|并联|电流表|电压表|电阻|滑动变阻器|欧姆定律|伏安法", ["电荷", "串联", "并联", "电流", "电压", "电阻", "欧姆定律"], 0),
        (r"电功|电功率|额定功率|实际功率|焦耳定律|电热|电能表|千瓦时|kW·h", ["电功", "电功率", "焦耳定律"], 0),
        (r"家庭电路|测电笔|试电笔|火线|零线|漏电|保险丝|安全用电", ["家庭电路", "安全用电"], 0),
        (r"磁感线|磁场|地磁场|奥斯特|通电螺线管|安培定则|电磁铁|电动机|电磁感应|发电机", ["磁", "通电螺线管", "电磁感应", "电动机"], 0),
        (r"粒子|夸克|原子核|质子|电子|宇宙|银河系|微观|尺度", ["粒子", "宇宙", "分子", "原子"], 0),
        (r"导电|导热|绝缘体|导体|半导体|超导|材料", ["电流", "电阻", "新材料", "物质"], 0),
        (r"万有引力|开普勒|第一宇宙速度|同步卫星|动量|冲量|碰撞|电场强度|电势|电容器|洛伦兹力|安培力|楞次定律|变压器|光电效应", ["万有引力", "动量", "静电场", "洛伦兹力", "电磁感应", "变压器", "光电效应"], 0),
    ],
    "chem": [
        (r"物理变化|化学变化|物理性质|化学性质", ["化学变化", "物理变化", "化学性质"], 0),
        (r"酒精灯|量筒|试管|广口瓶|滴管|药匙|镊子|过滤|蒸发|加热|实验操作", ["常见仪器", "基本实验操作"], 0),
        (r"空气成分|氧气|红磷|测定空气中氧气|木炭|硫|铁丝|制取氧气|高锰酸钾|过氧化氢", ["空气", "氧气"], 0),
        (r"分子|原子|离子|质子|中子|电子|核电荷数|元素|元素周期表", ["分子", "原子", "离子", "元素"], 0),
        (r"水的净化|明矾|活性炭|硬水|软水|肥皂水|电解水|水的组成", ["水"], 0),
        (r"化学式|化合价|相对分子质量|化学用语", ["化学式", "化合价"], 0),
        (r"质量守恒|化学方程式|配平|微观示意图", ["质量守恒定律", "化学方程式"], 0),
        (r"金刚石|石墨|C₆₀|一氧化碳|二氧化碳|CO₂|CO|温室效应|还原氧化铜", ["碳和碳的氧化物", "二氧化碳"], 0),
        (r"燃烧的条件|着火点|灭火|化石燃料|煤|石油|天然气|新能源", ["燃烧", "燃料"], 0),
        (r"金属活动性|合金|生铁|钢|冶炼|铁生锈|防锈|置换反应", ["金属", "金属活动性"], 0),
        (r"溶解度|饱和溶液|不饱和溶液|结晶|溶质质量分数|配制溶液", ["溶液", "溶解度"], 0),
        (r"酸|碱|pH|指示剂|石蕊|酚酞|浓硫酸|氢氧化钠|氢氧化钙|中和反应", ["酸", "碱", "中和反应"], 0),
        (r"碳酸钠|碳酸氢钠|碳酸钙|化肥|氮肥|磷肥|钾肥|复分解反应", ["盐", "化肥", "复分解反应"], 0),
        (r"鉴别|检验|除杂|杂质|共存|干燥", ["鉴别", "检验", "除杂", "离子共存"], 0),
        (r"物质的量|阿伏加德罗|N_?A|摩尔质量|摩尔体积", ["物质的量", "气体摩尔体积"], 0),
        (r"氧化还原|化合价升降|氧化剂|还原剂|得失电子", ["氧化还原"], 0),
        (r"原电池|电解池|电极反应|盐桥|电化学|化学平衡|平衡常数|水解|电离|Ksp", ["电化学", "化学平衡", "离子平衡"], 0),
        (r"有机|同分异构|官能团|羟基|羧基|酯化|取代|加成|消去", ["有机", "同分异构", "官能团"], 0),
    ],
    "cn": [
        (r"字音|读音|加点字|字形|错别字|拼音|正楷|书写", ["字音", "字形"], 0),
        (r"成语|词语|熟语|近义词|选词填空|词语使用", ["词语", "词义"], 0),
        (r"语病|病句|没有语病|有语病|修改病句|搭配不当|成分残缺", ["语病", "病句"], 0),
        (r"排序|衔接|填入横线|语句连贯|得体", ["语句排序", "衔接", "语言表达"], 0),
        (r"标点|引号|顿号|分号|破折号|冒号", ["标点"], 0),
        (r"修辞|比喻|拟人|排比|夸张|仿写|对偶|长句|短句|整句|散句", ["修辞", "仿用", "变换句式"], 0),
        (r"漫画|图表|徽标|图文|流程图", ["图文", "说明文阅读", "信息类文本阅读", "语言表达", "语句排序"], 0),
        (r"看法|谈谈你的|观点|感悟|启示|探究", ["议论文阅读", "记叙文阅读", "语言表达"], 0),
        (r"名著|朝花夕拾|西游记|水浒|三国|红楼梦|红星照耀|钢铁|儒林外史|简·爱|艾青|文学常识|文化常识", ["名著", "文学文化常识", "古代文化常识"], 0),
        (r"默写|名句|上下句|补写出|填空", ["默写"], 0),
        (r"古诗|这首诗|词中|颔联|颈联|意象|炼字|赏析|情感", ["古诗文阅读", "古代诗歌鉴赏", "意象"], 0),
        (r"文言文|断句|翻译|加粗的词|实词|虚词|一词多义|古今异义|通假", ["文言文"], 0),
        (r"小说|散文|环境描写|人物形象|情节|线索|标题作用|艺术效果", ["记叙文阅读", "文学类文本阅读"], 0),
        (r"议论文|论点|论据|论证方法|说明文|说明方法|说明顺序", ["议论文阅读", "说明文阅读", "信息类文本阅读"], 0),
        (r"作文|写作|立意|材料.*自拟题目", ["作文"], 0),
    ],
    "bio": [
        (r"显微镜|原核|真核|细胞学说|生命系统|病毒", ["走近细胞", "细胞"], 0),
        (r"糖类|脂质|蛋白质|氨基酸|核酸|DNA|RNA|无机盐|水", ["组成细胞的分子"], 0),
        (r"细胞膜|细胞器|线粒体|叶绿体|核糖体|内质网|高尔基体|细胞核", ["细胞的基本结构"], 0),
        (r"渗透|质壁分离|自由扩散|协助扩散|主动运输|胞吞|胞吐", ["物质输入和输出"], 0),
        (r"酶|ATP|光合作用|光反应|暗反应|呼吸作用|有氧呼吸|无氧呼吸", ["酶", "ATP", "光合", "呼吸"], 0),
        (r"有丝分裂|减数分裂|细胞分化|衰老|凋亡|癌变", ["细胞增殖", "细胞的生命历程", "减数分裂"], 0),
        (r"孟德尔|分离定律|自由组合|伴性遗传|显性|隐性|基因型|表现型", ["遗传", "伴性遗传"], 0),
        (r"DNA复制|转录|翻译|密码子|中心法则|基因突变|染色体变异|育种|进化|自然选择", ["基因", "变异", "进化"], 0),
        (r"内环境|稳态|神经调节|反射弧|突触|兴奋|激素|体液调节|免疫|抗原|抗体|植物激素|生长素", ["稳态", "神经", "激素", "免疫", "植物"], 0),
        (r"种群|群落|生态系统|能量流动|物质循环|发酵|基因工程|PCR|克隆", ["种群", "群落", "生态系统", "发酵", "基因工程"], 0),
    ],
    "politics": [
        (r"青春|情绪|情感|友谊|师长|生命|集体|规则|责任|国家利益|宪法|法治", ["青春", "情绪", "友谊", "生命", "集体", "规则", "责任", "法治", "宪法"], 0),
        (r"商品|价值|供求|价格|消费|所有制|国企|民营|市场经济|宏观调控|新发展理念|分配|社会保障", ["经济", "所有制", "市场"], 0),
        (r"共产党|党的领导|人民代表大会|人大|政协|民族区域|基层群众|依法治国|政府|司法", ["党的领导", "人民当家作主", "依法治国"], 0),
        (r"物质|意识|规律|联系|发展|矛盾|唯物辩证法|认识论|实践|真理|价值观|历史唯物", ["探索世界", "规律", "矛盾", "认识社会", "价值"], 0),
        (r"文化|传统|民族精神|社会主义核心价值观|世界多极化|经济全球化|国际组织|专利|商标|著作权|合同|侵权|婚姻|继承|三段论|逻辑|推理", ["文化", "国际", "商标", "合同", "逻辑"], 0),
    ],
    "hist": [
        (r"北京人|河姆渡|半坡|夏商周|分封制|宗法制|百家争鸣|商鞅变法|秦始皇|汉武帝|丝绸之路|孝文帝|科举制|唐太宗|安史之乱|宋太祖|交子|行省|军机处|闭关锁国", ["史前", "夏商周", "秦汉", "隋唐", "辽宋", "明清", "中华文明"], 0),
        (r"鸦片战争|太平天国|洋务运动|甲午|马关条约|戊戌变法|辛亥革命|五四运动|共产党成立|北伐|井冈山|长征|抗日|九一八|七七事变|解放战争", ["晚清", "辛亥革命", "中国共产党", "抗日战争", "解放战争"], 0),
        (r"新中国|一五计划|三大改造|改革开放|十一届三中全会|经济特区|一国两制", ["新中国", "改革开放"], 0),
        (r"文艺复兴|宗教改革|启蒙运动|新航路|英国资产阶级|美国独立|法国大革命|工业革命|马克思主义|巴黎公社|十月革命|凡尔赛|罗斯福新政|二战|冷战|多极化", ["殖民", "资产阶级革命", "工业革命", "世界大战", "当代世界"], 0),
    ],
    "geo": [
        (r"经纬网|比例尺|等高线|太阳高度|昼夜长短|正午太阳高度|地方时|区时|黄赤交角", ["地球", "地图", "等高线", "宇宙中的地球"], 0),
        (r"热力环流|风向|气压带|风带|季风|锋面|气旋|反气旋|气候类型|降水", ["大气", "气候"], 0),
        (r"水循环|洋流|厄尔尼诺|拉尼娜|河流补给|汛期|湖泊|咸水", ["地球上的水", "洋流"], 0),
        (r"内力作用|外力作用|断层|褶皱|背斜|向斜|三角洲|喀斯特|风沙|冲积扇|冰川|垂直地带性|自然带", ["地貌", "自然带", "植被"], 0),
        (r"人口迁移|人口增长|城镇化|城市功能区|农业区位|工业区位|交通运输|生态环境|水土流失|荒漠化|区域发展", ["人口", "城镇", "农业", "工业", "交通", "区域"], 0),
    ],
}

SUBJECT_SIGNAL_RULES: Dict[str, List[Tuple[re.Pattern, List[str]]]] = {
    subj: [(re.compile(pat, flags), kws) for pat, kws, flags in rules]
    for subj, rules in SUBJECT_SIGNAL_RULES_RAW.items()
}


def clean_question_analysis_for_matching(analysis: str) -> str:
    s = str(analysis or "").strip()
    if not s or re.search(r"按《(?:考点)?过关手册》", s) or re.match(r"^略（待教师核校", s):
        return ""
    s = re.sub(r"【(?:铭师解析|答案|分析|详解|解析|考点|点评|点睛)】", " ", s)
    s = re.sub(r"(?:^|\s)(?:解|证明|分析|详解|答案)[:：]", " ", s)
    s = re.sub(r"本题考查(?:了)?", " ", s)
    s = re.sub(r"故选[:：]?\s*[A-D][.．、]?", " ", s)
    return s.strip()


def _collapse_cjk_spaces(text: str) -> str:
    s = re.sub(r"([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])", r"\1", str(text or ""))
    return s.replace("’", "'").replace("‘", "'")


def _strip_node_meta_prefix(text: str) -> str:
    s = GENERIC_NODE_FILLER_RE.sub(" ", str(text or ""))
    s = re.sub(r"[()（）【】\[\]:：·•—\-_,，。、；;！!？?\s]+", " ", s)
    return s.strip()


class ManualNodeMatcher:
    def __init__(self, nodes: List[Dict[str, Any]]) -> None:
        self.by_bucket: Dict[Tuple[str, str], List[Dict[str, Any]]] = defaultdict(list)
        self.bucket_idf: Dict[Tuple[str, str], Dict[str, float]] = {}
        df_map: Dict[Tuple[str, str], Counter] = defaultdict(Counter)

        for n in nodes:
            key = (n["stage"], n["subject_key"])
            idx = len(self.by_bucket[key])
            ch_core = _strip_node_meta_prefix(n.get("code") or "")
            title_core = _strip_node_meta_prefix(n.get("title") or "")
            combined_core = f"{ch_core} {title_core}".strip()
            grams = set()
            for seq in re.findall(r"[\u4e00-\u9fa5]{2,}", combined_core):
                for i in range(len(seq) - 1):
                    bg = seq[i:i + 2]
                    if bg not in STOP_BIGRAMS:
                        grams.add(bg)
                    if i < len(seq) - 2:
                        grams.add(seq[i:i + 3])
            for w in re.findall(r"[A-Za-z]{2,}", combined_core):
                wl = w.lower()
                if key[1] == "en" and wl in EN_STOP_WORDS:
                    continue
                grams.add(wl)
            for g in grams:
                df_map[key][g] += 1
            phrases = [
                p for p in (
                    re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", s).lower()
                    for s in combined_core.split()
                )
                if len(p) >= 2 and not (key[1] == "en" and p in EN_STOP_WORDS)
            ]
            node_entry = dict(n)
            node_entry["_idx"] = idx
            node_entry["_ch_core"] = ch_core
            node_entry["_title_core"] = title_core
            node_entry["_combined_core"] = combined_core
            node_entry["_combined_lower"] = combined_core.lower()
            node_entry["_grams"] = grams
            node_entry["_phrases"] = phrases
            self.by_bucket[key].append(node_entry)

        for key, bucket_nodes in self.by_bucket.items():
            n_total = len(bucket_nodes)
            self.bucket_idf[key] = {
                g: math.log(1.0 + n_total / (1.0 + cnt))
                for g, cnt in df_map[key].items()
            }

    @staticmethod
    def _extract_tokens(text: str, subj: str) -> set:
        tokens = set()
        for seq in re.findall(r"[\u4e00-\u9fa5]{2,}", str(text or "")[:600]):
            for i in range(len(seq) - 1):
                bg = seq[i:i + 2]
                if bg not in STOP_BIGRAMS:
                    tokens.add(bg)
                if i < len(seq) - 2:
                    tokens.add(seq[i:i + 3])
        for w in re.findall(r"[A-Za-z]{2,}", str(text or "")):
            wl = w.lower()
            if subj == "en" and wl in EN_STOP_WORDS:
                continue
            tokens.add(wl)
        return tokens

    def retrieve_top_k(
        self,
        stage: str,
        subject_key: str,
        question_input: Dict[str, Any],
        k: int = 15,
    ) -> List[Dict[str, Any]]:
        """逐题检索 Top-K 细分题型候选，严禁混入整卷标题或默认占位解析。"""
        safe_stage = "junior" if stage == "junior" else "senior"
        bucket_nodes = self.by_bucket.get((safe_stage, subject_key))
        if not bucket_nodes:
            return []
        idf = self.bucket_idf[(safe_stage, subject_key)]

        stem = _collapse_cjk_spaces(question_input.get("stem") or question_input.get("stem_text") or "")
        raw_opts = question_input.get("options") if "options" in question_input else question_input.get("options_json")
        if isinstance(raw_opts, list):
            opts = _collapse_cjk_spaces(" ".join(str(x) for x in raw_opts))
        else:
            opts = _collapse_cjk_spaces(str(raw_opts or ""))
        qtype = str(question_input.get("questionType") or question_input.get("question_type") or "")
        cleaned_analysis = _collapse_cjk_spaces(
            clean_question_analysis_for_matching(question_input.get("analysis") or question_input.get("analysis_text") or "")
        )

        primary_text = f"{stem} {opts}".strip()
        full_text = f"{primary_text} {cleaned_analysis}".strip()
        primary_tokens = self._extract_tokens(primary_text, subject_key)
        analysis_tokens = self._extract_tokens(cleaned_analysis, subject_key)

        boosted_targets: List[Tuple[List[str], float]] = []
        for regex, kws in SUBJECT_SIGNAL_RULES.get(subject_key, []):
            if regex.search(primary_text):
                boosted_targets.append((kws, 14.0))
            elif cleaned_analysis and regex.search(cleaned_analysis):
                boosted_targets.append((kws, 6.5))

        primary_lower = re.sub(r"\s+", "", primary_text).lower()
        full_lower = re.sub(r"\s+", "", full_text).lower()
        stem_seed = int(hashlib.sha1((stem or full_text).encode("utf-8")).hexdigest()[:8], 16)
        n_total = len(bucket_nodes)

        scored: List[Tuple[float, int, Dict[str, Any]]] = []
        for entry in bucket_nodes:
            score = 0.0
            for t in primary_tokens:
                if t in entry["_grams"]:
                    score += (2.2 if len(t) >= 3 else 1.1) * idf.get(t, 1.0)
            for t in analysis_tokens:
                if t not in primary_tokens and t in entry["_grams"]:
                    score += (0.9 if len(t) >= 3 else 0.45) * idf.get(t, 1.0)

            for ph in entry["_phrases"]:
                if len(ph) >= 2 and ph in primary_lower:
                    score += 5.0 + len(ph) * 0.8
                elif len(ph) >= 2 and ph in full_lower:
                    score += 2.2 + len(ph) * 0.4

            title_lower = entry["_title_core"].lower()
            ch_lower = entry["_ch_core"].lower()
            for kws, weight in boosted_targets:
                hit = False
                for kw in kws:
                    kwl = kw.lower()
                    if kwl in title_lower:
                        score += weight
                        hit = True
                        break
                    if kwl in ch_lower:
                        score += weight * 0.72
                        hit = True
                        break
                if hit and len(kws) > 1:
                    sub_hits = sum(1 for kw in kws if kw.lower() in entry["_combined_lower"])
                    score += sub_hits * 1.4

            if qtype == "写作" and re.search(r"作文|书面表达", entry["_combined_core"]):
                score += 16.0
            if qtype == "实验" and re.search(r"实验|探究", entry["_combined_core"]):
                score += 6.0
            if qtype == "阅读" and re.search(r"阅读|鉴赏", entry["_combined_core"]):
                score += 6.0

            if subject_key == "en" and "单词表" in (entry.get("title") or "") and "单词表" not in full_text:
                score *= 0.25

            tie_offset = (entry["_idx"] + stem_seed) % max(1, n_total)
            scored.append((score, -tie_offset, entry))

        scored.sort(key=lambda x: (round(x[0], 6), x[1]), reverse=True)
        return [
            {
                "node_id": item[2]["node_id"],
                "title": item[2].get("title", ""),
                "code": item[2].get("code", ""),
                "difficulty_tag": item[2].get("difficulty_tag", ""),
                "score": round(item[0], 2),
            }
            for item in scored[:max(1, k)]
        ]

    def match(self, stage: str, subject_key: str, text: Any) -> Optional[Dict[str, Any]]:
        if isinstance(text, dict):
            cands = self.retrieve_top_k(stage, subject_key, text, k=1)
        else:
            cands = self.retrieve_top_k(stage, subject_key, {"stem": str(text or "")}, k=1)
        return cands[0] if cands else None

    @staticmethod
    def ai_match_questions_batch(
        stage: str,
        subject_key: str,
        questions: List[Dict[str, Any]],
        access_code: str = "",
        endpoint: str = "https://mrxu.uk/api/v1/admin/match-nodes-ai",
        timeout: int = 45,
    ) -> Tuple[Dict[str, Dict[str, Any]], Optional[str]]:
        """调用远端 /api/v1/admin/match-nodes-ai 对单个题块（<=25题）执行 Top-15 + Workers AI 二阶段精选。"""
        if not questions:
            return {}, None
        payload = json.dumps({
            "stage": "junior" if stage == "junior" else "senior",
            "subjectKey": subject_key,
            "questions": [
                {
                    "qId": q.get("q_id") or q.get("qId") or str(i),
                    "questionType": q.get("question_type") or q.get("questionType") or "综合",
                    "stem": q.get("stem_text") or q.get("stem") or "",
                    "options": q.get("options") if isinstance(q.get("options"), list) else q.get("options_json") or [],
                    "analysis": q.get("analysis_text") or q.get("analysis") or "",
                }
                for i, q in enumerate(questions[:25])
            ],
        }, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(
            endpoint,
            data=payload,
            headers={
                "X-Paper-Access-Code": access_code or os.getenv("MRXU_ADMIN_CODE") or os.getenv("ADMIN_ACCESS_CODE", ""),
                "Content-Type": "application/json; charset=utf-8",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        out = {str(m["qId"]): m for m in data.get("matches", [])}
        return out, data.get("aiError")


def infer_difficulty(stem: str, qtype: str, doc_hint: str = "", node_diff: str = "") -> str:
    combined = f"{doc_hint} {stem}"
    if re.search(r"压轴|恒成立|极值点偏移|存在性|最大值|最小值|动点|分类讨论|综合探究|（2）[\s\S]*（3）", combined):
        return "压轴"
    if node_diff in ("压轴", "培优") and (qtype == "解答" or len(stem) > 65):
        return "压轴"
    if re.search(r"取值范围|若.*则|证明|讨论|变式|已知.*求|不等式|方程组|（1）[\s\S]*（2）", stem) or qtype == "解答" or len(stem) > 72:
        return "中等"
    return "基础"


# ==================== 5. 三级防重引擎（与 question-ingestor.mjs 逐比特一致） ====================
def strip_leading_question_no(text: str) -> str:
    s = str(text or "").strip()
    return re.sub(
        r"^(?:第\s*\d+\s*题|【\s*题?\s*\d+\s*】|\(?\d+\)?\s*[、.．:：\)]|\d+\s*[、.．])\s*",
        "",
        s,
    ).strip()


def normalize_full_text_for_hash(text: str) -> str:
    s = strip_leading_question_no(text)
    s = re.sub(r"[\s\u3000，。、；：？！“”\"'‘’（）()【】\[\]{}<>《》—\-_]+", "", s)
    return s.lower()


def compute_text_hash(text: str) -> str:
    """与 question-ingestor.mjs 的 computeTextHash (FNV-1a 32-bit + DJB2 32-bit) 完全一致。"""
    norm = normalize_full_text_for_hash(text)
    h1 = 0x811C9DC5
    h2 = 5381
    for ch in norm:
        code = ord(ch)
        # JS UTF-16 charCodeAt 等价处理
        codes = [code] if code <= 0xFFFF else [
            0xD800 + ((code - 0x10000) >> 10),
            0xDC00 + ((code - 0x10000) & 0x3FF),
        ]
        for c in codes:
            h1 ^= c
            h1 = (h1 * 0x01000193) & 0xFFFFFFFF
            h2 = (((h2 << 5) + h2) ^ c) & 0xFFFFFFFF
    return f"fp_{h1:08x}{h2:08x}"


def compute_semantic_signature(text: str) -> str:
    clean = normalize_full_text_for_hash(text)
    skeleton = re.sub(r"\d+(?:\.\d+)?", "#", clean)
    return skeleton[:180]


def _get_bigrams(s: str) -> List[str]:
    if len(s) < 2:
        return [s] if s else []
    return [s[i:i + 2] for i in range(len(s) - 1)]


def _dice_coeff(a_list: List[str], b_list: List[str]) -> float:
    if not a_list or not b_list:
        return 0.0
    counts: Dict[str, int] = {}
    for g in a_list:
        counts[g] = counts.get(g, 0) + 1
    matches = 0
    for g in b_list:
        c = counts.get(g, 0)
        if c > 0:
            matches += 1
            counts[g] = c - 1
    return (2.0 * matches) / (len(a_list) + len(b_list))


def compute_similarity_score(text_a: str, text_b: str) -> float:
    a_full = normalize_full_text_for_hash(text_a)
    b_full = normalize_full_text_for_hash(text_b)
    if not a_full or not b_full:
        return 0.0
    if a_full == b_full:
        return 1.0
    raw_dice = _dice_coeff(_get_bigrams(a_full), _get_bigrams(b_full))
    a_skel = re.sub(r"\d+(?:\.\d+)?", "#", a_full)
    b_skel = re.sub(r"\d+(?:\.\d+)?", "#", b_full)
    skel_dice = _dice_coeff(_get_bigrams(a_skel), _get_bigrams(b_skel))
    len_ratio = min(len(a_full), len(b_full)) / max(len(a_full), len(b_full))
    combined = (0.55 * raw_dice + 0.45 * skel_dice) * (0.6 if len_ratio < 0.45 else 1.0)
    return round(min(0.999, combined), 4)


class DedupIndex:
    """按 (stage, subject_key) 分桶的实时三级防重索引。"""
    def __init__(self, existing_questions: List[Dict[str, Any]], existing_kb_docs: List[Dict[str, Any]]) -> None:
        self.exact_hashes: Dict[Tuple[str, str], Dict[str, str]] = defaultdict(dict)
        self.bucket_items: Dict[Tuple[str, str], List[Tuple[str, str]]] = defaultdict(list)
        self.gram_postings: Dict[Tuple[str, str], Dict[str, List[int]]] = defaultdict(lambda: defaultdict(list))
        self.kb_keys: set = set()

        for q in existing_questions:
            self.add_question(
                q["stage"], q["subject_key"], q["q_id"], q["stem_text"], q.get("text_hash") or compute_text_hash(q["stem_text"])
            )
        for kb in existing_kb_docs:
            self.kb_keys.add(self._kb_key(kb["stage"], kb["subject_key"], kb["title"]))

    @staticmethod
    def _kb_key(stage: str, subject_key: str, title: str) -> str:
        t = re.sub(r"\s+", "", str(title or "")).lower()
        return f"{stage}:{subject_key}:{t}"

    def has_kb_doc(self, stage: str, subject_key: str, title: str) -> bool:
        return self._kb_key(stage, subject_key, title) in self.kb_keys

    def add_kb_doc(self, stage: str, subject_key: str, title: str) -> None:
        self.kb_keys.add(self._kb_key(stage, subject_key, title))

    def add_question(self, stage: str, subject_key: str, q_id: str, stem: str, text_hash: str) -> None:
        bucket = (stage, subject_key)
        self.exact_hashes[bucket][text_hash] = q_id
        idx = len(self.bucket_items[bucket])
        self.bucket_items[bucket].append((q_id, stem))
        norm = normalize_full_text_for_hash(stem)
        grams = set(_get_bigrams(norm[:160]))
        for g in grams:
            self.gram_postings[bucket][g].append(idx)

    def check_question(self, stage: str, subject_key: str, stem: str, text_hash: str) -> Tuple[str, Optional[str], float]:
        """返回 ('exact'|'variant'|'clean', matched_q_id, similarity)。"""
        bucket = (stage, subject_key)
        if text_hash in self.exact_hashes[bucket]:
            return "exact", self.exact_hashes[bucket][text_hash], 1.0

        norm = normalize_full_text_for_hash(stem)
        grams = set(_get_bigrams(norm[:160]))
        cand_hits: Counter = Counter()
        postings = self.gram_postings[bucket]
        for g in grams:
            for idx in postings.get(g, ()):
                cand_hits[idx] += 1

        best_sim = 0.0
        best_id: Optional[str] = None
        items = self.bucket_items[bucket]
        for idx, _ in cand_hits.most_common(12):
            qid, ref_stem = items[idx]
            sim = compute_similarity_score(stem, ref_stem)
            if sim > best_sim:
                best_sim = sim
                best_id = qid

        if best_sim >= 0.995:
            return "exact", best_id, best_sim
        if best_sim >= 0.85:
            return "variant", best_id, best_sim
        return "clean", None, best_sim


# ==================== 6. Wrangler D1 远端交互与 4 GB (4096 MB) 熔断器 ====================
def _runtime_file(variable: str, locations: List[Path], name: str) -> Path:
    configured = os.environ.get(variable, "").strip()
    candidates = [Path(configured)] if configured else locations
    for candidate in candidates:
        if candidate.is_file():
            return candidate.resolve()
    raise FileNotFoundError(f"未找到 {name}，请安装或设置 {variable} 指向其文件路径。")


def _wrangler_runtime() -> Tuple[List[str], Dict[str, str]]:
    node_on_path = shutil.which("node")
    node_locations = [Path(node_on_path)] if node_on_path else []
    program_files = os.environ.get("ProgramFiles")
    if program_files:
        node_locations.append(Path(program_files) / "nodejs" / "node.exe")
    node_locations.append(Path.home() / ".workbuddy-ai" / "binaries" / "node" / "versions" / "22.22.2-6" / "node.exe")
    node = _runtime_file("MRXU_NODE_EXE", node_locations, "Node.js")

    wrangler_roots = [PROJECT_ROOT, node.parent.parent / "lib"]
    appdata = os.environ.get("APPDATA")
    if appdata:
        wrangler_roots.insert(1, Path(appdata) / "npm")
    wrangler_locations = [root / "node_modules" / "wrangler" / "bin" / "wrangler.js" for root in wrangler_roots]
    wrangler = _runtime_file("MRXU_WRANGLER_JS", wrangler_locations, "Wrangler")
    env = os.environ.copy()
    env["PATH"] = os.pathsep.join((str(node.parent), env.get("PATH", "")))
    return [str(node), str(wrangler)], env


def _parse_wrangler_json(stdout: str) -> Any:
    """健壮解析 wrangler --json 输出，兼容前置提示行或日志行。"""
    text = (stdout or "").strip()
    if not text:
        raise ValueError("wrangler 输出为空")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        idx_arr = text.find("[")
        idx_obj = text.find("{")
        starts = [i for i in (idx_arr, idx_obj) if i >= 0]
        if not starts:
            raise
        start = min(starts)
        end = text.rfind("]") if text[start] == "[" else text.rfind("}")
        if end <= start:
            raise
        return json.loads(text[start:end + 1])


def fetch_d1_info() -> Dict[str, Any]:
    wrangler, env = _wrangler_runtime()
    proc = subprocess.run(
        [*wrangler, "d1", "info", D1_DB_NAME, "--json"],
        cwd=str(PROJECT_ROOT),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=60,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"wrangler d1 info 失败: {proc.stderr or proc.stdout}")
    return _parse_wrangler_json(proc.stdout)


def run_d1_query(sql: str) -> Tuple[List[Dict[str, Any]], int]:
    wrangler, env = _wrangler_runtime()
    proc = subprocess.run(
        [*wrangler, "d1", "execute", D1_DB_NAME, "--remote", "--yes", "--command", sql, "--json"],
        cwd=str(PROJECT_ROOT),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=90,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"wrangler d1 query 失败: {proc.stderr or proc.stdout}")
    payload = _parse_wrangler_json(proc.stdout)
    rows = payload[0].get("results", []) if payload else []
    size_after = int(payload[0].get("meta", {}).get("size_after", 0)) if payload else 0
    return rows, size_after


def execute_d1_sql_statements(statements: List[str]) -> int:
    """将批量 INSERT OR IGNORE 写入临时 SQL 文件并远程执行（禁用 BEGIN TRANSACTION）。"""
    if not statements:
        return 0
    wrangler, env = _wrangler_runtime()
    ensure_state_dirs()
    tmp_sql = STATE_DIR / f"batch_{uuid.uuid4().hex[:8]}.sql"
    size_after = 0
    try:
        for i in range(0, len(statements), 40):
            chunk = statements[i:i + 40]
            tmp_sql.write_text("\n".join(chunk) + "\n", encoding="utf-8")
            proc = subprocess.run(
                [*wrangler, "d1", "execute", D1_DB_NAME, "--remote", "--yes", "--file", str(tmp_sql), "--json"],
                cwd=str(PROJECT_ROOT),
                env=env,
                capture_output=True,
                text=True,
                encoding="utf-8",
                timeout=120,
            )
            if proc.returncode != 0:
                raise RuntimeError(f"wrangler d1 execute --file 失败: {proc.stderr or proc.stdout}")
            payload = _parse_wrangler_json(proc.stdout)
            if payload and isinstance(payload, list):
                meta_sz = int(payload[-1].get("meta", {}).get("size_after", 0))
                if meta_sz > 0:
                    size_after = meta_sz
    finally:
        tmp_sql.unlink(missing_ok=True)
    return size_after


def _balanced_sql_concat(exprs: List[str]) -> str:
    if len(exprs) == 1:
        return exprs[0]
    if len(exprs) <= 8:
        return " || ".join(exprs)
    mid = len(exprs) // 2
    return f"({_balanced_sql_concat(exprs[:mid])} || {_balanced_sql_concat(exprs[mid:])})"


def sql_str(val: Optional[str]) -> str:
    if val is None:
        return "NULL"
    clean = str(val).replace("\x00", "").replace("\r\n", "\n").replace("\r", "\n")
    parts = clean.split("\n")
    if len(parts) == 1:
        return "'" + parts[0].replace("'", "''") + "'"
    exprs: List[str] = []
    for idx, part in enumerate(parts):
        if idx > 0:
            exprs.append("char(10)")
        if part or idx == 0 or idx == len(parts) - 1:
            exprs.append("'" + part.replace("'", "''") + "'")
    return _balanced_sql_concat(exprs)


def load_manual_nodes(force_refresh: bool = False) -> List[Dict[str, Any]]:
    if MANUAL_CACHE_PATH.exists() and not force_refresh:
        cached = json.loads(MANUAL_CACHE_PATH.read_text(encoding="utf-8"))
        if len(cached) >= 5000:
            return cached
    rows, _ = run_d1_query(
        "SELECT node_id, stage, subject_key, parent_id, node_level, code, title, difficulty_tag "
        "FROM manual_nodes ORDER BY sort_order ASC;"
    )
    atomic_write_json(MANUAL_CACHE_PATH, rows)
    return rows


def load_existing_dedup_pool() -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    q_rows, _ = run_d1_query(
        "SELECT q_id, stage, subject_key, stem_text, text_hash FROM question_bank WHERE review_status != 'discarded';"
    )
    kb_rows, _ = run_d1_query(
        "SELECT doc_id, stage, subject_key, title FROM knowledge_base_docs;"
    )
    return q_rows, kb_rows


# ==================== 7. 首批均衡排序器与批处理主控 ====================
def order_files_balanced(files: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """按 (route, ext, stage, subject_key) 轮转排布，确保首批覆盖初中7科/高中9科、知识库/题库与 DOC/PDF/扫描OCR。"""
    buckets: Dict[Tuple[str, str, str, str], List[Dict[str, Any]]] = defaultdict(list)
    for f in files:
        if f.get("skip_reason"):
            continue
        # 优先挑选体积适中 (<8MB) 的文件，确保首批高效吞吐且覆盖全面
        buckets[(f["route_guess"], f["ext"], f["stage"], f["subject_key"])].append(f)

    for k in buckets:
        buckets[k].sort(key=lambda x: (0 if 5_000 <= x["size"] <= 2_500_000 else 1, x["size"]))

    keys = sorted(buckets.keys(), key=lambda k: (0 if k[0] == "question_bank" else 1, 0 if k[1] == ".pdf" else 1, k[2], k[3]))
    ordered: List[Dict[str, Any]] = []
    idx = 0
    while True:
        progressed = False
        for k in keys:
            lst = buckets[k]
            if idx < len(lst):
                ordered.append(lst[idx])
                progressed = True
        if not progressed:
            break
        idx += 1
    return ordered


def make_stable_id(prefix: str, seed_text: str) -> str:
    digest = hashlib.sha1(seed_text.encode("utf-8")).hexdigest()[:16]
    return f"{prefix}_{digest}"


def process_single_file(
    file_info: Dict[str, Any],
    matcher: ManualNodeMatcher,
    dedup: DedupIndex,
    max_ocr_pages: int,
) -> Dict[str, Any]:
    path = file_info["path"]
    ext = file_info["ext"]
    stage = file_info["stage"]
    subj = file_info["subject_key"]
    rel_path = file_info["rel_path"]
    name = file_info["name"]

    if ext == ".docx":
        parsed_doc = extract_docx_text(path)
    elif ext == ".pdf":
        parsed_doc = extract_pdf_text(path, max_ocr_pages=max_ocr_pages)
    else:
        return {"status": "skipped", "reason": f"unsupported_ext:{ext}", "sql": [], "kb_added": 0, "qb_added": 0, "variant_added": 0, "dup_skipped": 0, "ocr_pages": 0}

    raw_text = parsed_doc["text"]
    ocr_pages = parsed_doc.get("ocr_pages", 0)
    if len(raw_text.strip()) < 30:
        return {"status": "empty_text", "reason": "no_extractable_text", "sql": [], "kb_added": 0, "qb_added": 0, "variant_added": 0, "dup_skipped": 0, "ocr_pages": ocr_pages}
    if re.search(r"Redirecting\.\.\.|You should be redirected automatically|<!DOCTYPE\s+html|<html[\s>]", raw_text[:800], re.I):
        return {"status": "skipped_invalid_content", "reason": "redirect_or_html_stub", "sql": [], "kb_added": 0, "qb_added": 0, "variant_added": 0, "dup_skipped": 0, "ocr_pages": ocr_pages}

    # 智能分流最终确认（结合路径预判与文本结构）
    route = file_info["route_guess"]
    kb_cat = file_info["kb_category"]
    extracted_qs = split_questions_from_exam(raw_text, file_path=path)

    if route == "knowledge_base":
        # 如果标称基础知识目录却包含大量独立试题且本身就是套卷，自动转为题库
        if len(extracted_qs) >= 8 and PAPER_PATH_HINTS_RE.search(name):
            route = "question_bank"
    elif route == "question_bank" and len(extracted_qs) < 2:
        # 严禁将无法切出试题的真题/试卷误写入知识库
        if PAPER_PATH_HINTS_RE.search(f"{rel_path}\\{name}"):
            return {"status": "unsplit_paper", "route": "question_bank", "sql": [], "kb_added": 0, "qb_added": 0, "variant_added": 0, "dup_skipped": 0, "ocr_pages": ocr_pages, "max_q_bytes": 0}
        if len(raw_text) >= 120:
            route = "knowledge_base"
        else:
            return {"status": "empty_text", "route": "question_bank", "sql": [], "kb_added": 0, "qb_added": 0, "variant_added": 0, "dup_skipped": 0, "ocr_pages": ocr_pages, "max_q_bytes": 0}

    sql_stmts: List[str] = []
    kb_added = 0
    qb_added = 0
    variant_added = 0
    dup_skipped = 0
    max_q_bytes = 0
    doc_title = Path(name).stem

    if route == "knowledge_base":
        kb_docs = build_kb_docs_from_text(raw_text, doc_title, stage, subj, kb_cat, name, matcher)
        for idx, doc in enumerate(kb_docs):
            if dedup.has_kb_doc(doc["stage"], doc["subject_key"], doc["title"]):
                dup_skipped += 1
                continue
            dedup.add_kb_doc(doc["stage"], doc["subject_key"], doc["title"])
            doc_id = make_stable_id("kb", f"{rel_path}::{idx}::{doc['title']}")
            sql_stmts.append(
                "INSERT OR IGNORE INTO knowledge_base_docs "
                "(doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name) "
                f"VALUES ({sql_str(doc_id)}, {sql_str(doc['stage'])}, {sql_str(doc['subject_key'])}, "
                f"{sql_str(doc['manual_node_id'])}, {sql_str(doc['kb_category'])}, {sql_str(doc['title'])}, "
                f"{sql_str(doc['content_markdown'])}, {sql_str(doc['source_file_name'])});"
            )
            kb_added += 1
        return {
            "status": "completed",
            "route": "knowledge_base",
            "sql": sql_stmts,
            "kb_added": kb_added,
            "qb_added": 0,
            "variant_added": 0,
            "dup_skipped": dup_skipped,
            "ocr_pages": ocr_pages,
            "max_q_bytes": 0,
        }

    # 试卷类：逐题独立 Top-15 检索 + Workers AI 精选打标签 + 三级防重 + 单题 <= 2 KB + teacherReviewStatus: unreviewed
    kept_qs: List[Tuple[int, Dict[str, Any], str, str, int, Optional[str], str]] = []
    for q_idx, q in enumerate(extracted_qs):
        q = enforce_question_size_limit(q)
        max_q_bytes = max(max_q_bytes, q["total_bytes"])
        text_hash = compute_text_hash(q["stem"])
        semantic_sig = compute_semantic_signature(q["stem"])
        dedup_res, matched_id, _ = dedup.check_question(stage, subj, q["stem"], text_hash)

        if dedup_res == "exact":
            dup_skipped += 1
            continue

        is_variant = 1 if dedup_res == "variant" else 0
        variant_of = matched_id if is_variant else None
        q_id = make_stable_id("qb", f"{stage}:{subj}:{text_hash}:{rel_path}:{q_idx}")
        dedup.add_question(stage, subj, q_id, q["stem"], text_hash)
        kept_qs.append((q_idx, q, q_id, text_hash, is_variant, variant_of, semantic_sig))

    # 批量调用 /api/v1/admin/match-nodes-ai 进行逐题二阶段精选，失败则自动回退本地 Top-15 检索榜首（绝不落入整卷默认节点）
    ai_matches_by_qid: Dict[str, Dict[str, Any]] = {}
    for start in range(0, len(kept_qs), 20):
        chunk_items = kept_qs[start:start + 20]
        try:
            batch_res, _ = matcher.ai_match_questions_batch(
                stage,
                subj,
                [
                    {
                        "q_id": it[2],
                        "question_type": it[1]["question_type"],
                        "stem": it[1]["stem"],
                        "options": it[1]["options"],
                        "analysis": it[1]["analysis"],
                    }
                    for it in chunk_items
                ],
            )
            ai_matches_by_qid.update(batch_res)
        except Exception:
            pass

    for q_idx, q, q_id, text_hash, is_variant, variant_of, semantic_sig in kept_qs:
        ai_hit = ai_matches_by_qid.get(q_id)
        local_node = matcher.match(
            stage,
            subj,
            {
                "stem": q["stem"],
                "options": q["options"],
                "analysis": q["analysis"],
                "questionType": q["question_type"],
            },
        )
        node_id = (ai_hit or {}).get("manualNodeId") or (local_node["node_id"] if local_node else f"{stage}_{subj}_c1_i1")
        diff = infer_difficulty(q["stem"], q["question_type"], doc_title, local_node.get("difficulty_tag", "") if local_node else "")

        opts_json = json.dumps(q["options"], ensure_ascii=False)
        sql_stmts.append(
            "INSERT OR IGNORE INTO question_bank "
            "(q_id, stage, subject_key, manual_node_id, difficulty, question_type, "
            "stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url, "
            "text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status) "
            f"VALUES ({sql_str(q_id)}, {sql_str(stage)}, {sql_str(subj)}, {sql_str(node_id)}, "
            f"{sql_str(diff)}, {sql_str(q['question_type'])}, {sql_str(q['stem'])}, {sql_str(opts_json)}, "
            f"{sql_str(q['answer'])}, {sql_str(q['analysis'])}, '', {sql_str(q.get('image_url', ''))}, "
            f"{sql_str(text_hash)}, {sql_str(semantic_sig)}, "
            f"{is_variant}, {sql_str(variant_of)}, {sql_str(name[:115])}, 'unreviewed');"
        )
        qb_added += 1
        if is_variant:
            variant_added += 1

    return {
        "status": "completed",
        "route": "question_bank",
        "sql": sql_stmts,
        "kb_added": 0,
        "qb_added": qb_added,
        "variant_added": variant_added,
        "dup_skipped": dup_skipped,
        "ocr_pages": ocr_pages,
        "max_q_bytes": max_q_bytes,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Google Drive 全自动批处理与 D1 入库流水线")
    parser.add_argument("--drive-root", help="手动指定 Google Drive 根目录（默认自动检测）")
    parser.add_argument("--scan-only", action="store_true", help="仅执行盘符定位与全量递归扫描，不写入 D1")
    parser.add_argument("--refresh-manifest", action="store_true", help="强制重新扫描盘符刷新文件清单")
    parser.add_argument("--reclassify-manifest", action="store_true", help="基于已缓存 scan_manifest.json 毫秒级重算分类与过滤规则")
    parser.add_argument("--filter-prefix", default="", help="仅处理相对路径包含或起始于指定前缀的文件")
    parser.add_argument("--batch-limit", type=int, default=0, help="本次最多处理多少个未入库文件（0=持续直到全部完成或触发4096MB/4GB熔断）")
    parser.add_argument("--balanced-sample", action="store_true", help="按学段/学科/格式/知识库与题库均衡轮转排序执行")
    parser.add_argument("--max-ocr-pages", type=int, default=12, help="单个扫描版/乱码 PDF 最多执行本地离线 OCR 的页数")
    args = parser.parse_args()

    ensure_state_dirs()
    purge_tmp_ocr_dir()

    if args.reclassify_manifest:
        manifest = reclassify_manifest_file()
        print(
            f"[OK] 已基于缓存清单重算分类：总可处理 {manifest['total_processable']} 份，"
            f"有效目标 {manifest['active_target_count']} 份，跳过汇总 {manifest['skipped_summary']}，"
            f"路由汇总 {manifest['route_summary']}。"
        )
        return 0

    drive_root = detect_google_drive_root(args.drive_root)
    print(f"[1/5] 已自动定位 Google 云端硬盘根目录: {drive_root}")

    if args.scan_only or args.refresh_manifest or not MANIFEST_PATH.exists():
        print("[2/5] 正在并发递归扫描全盘 .docx 与 .pdf 资料...")
        manifest = scan_google_drive(drive_root)
        print(
            f"      扫描完成（耗时 {manifest['elapsed_seconds']}s）：共 {manifest['total_dirs']} 个目录，"
            f"{manifest['total_all_files']} 个文件；其中可处理 .docx={manifest['total_docx']}，"
            f".pdf={manifest['total_pdf']}，合计 {manifest['total_processable']} 份"
            f"（扣除答题卡/重复空白卷后有效目标 {manifest['active_target_count']} 份）。"
        )
        if args.scan_only:
            print(json.dumps({k: v for k, v in manifest.items() if k != "files"}, ensure_ascii=False, indent=2))
            return 0
    else:
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        print(
            f"[2/5] 读取已缓存扫描清单（{manifest['scanned_at']}）：有效目标 {manifest['active_target_count']} 份 "
            f"(.docx={manifest['total_docx']}, .pdf={manifest['total_pdf']})"
        )

    # 检查远端 D1 初始容量，若 >= 4096 MB (4 GB) 立即触发安全熔断
    d1_info = fetch_d1_info()
    current_db_bytes = int(d1_info.get("database_size", 0))
    print(
        f"[3/5] 远端 D1 ({D1_DB_NAME}) 当前已用: {current_db_bytes / (1024 * 1024):.2f} MB / 5120 MB (5 GB) "
        f"({current_db_bytes / D1_LIMIT_BYTES * 100:.2f}%)，4096 MB (4 GB) 安全熔断线"
    )
    if current_db_bytes >= D1_CIRCUIT_BREAKER_BYTES:
        print("🚨 [熔断保护] D1 已用空间已达或超过 4096 MB（4 GB · 80%）安全熔断阈值！自动暂停入库以防超额。")
        return 2

    # 加载 5,010 个 manual_nodes 与远端防重索引池
    print("[4/5] 正在加载 5,010 个《过关手册》细分题型节点与远端三级防重基准池...")
    manual_nodes = load_manual_nodes()
    matcher = ManualNodeMatcher(manual_nodes)
    q_pool, kb_pool = load_existing_dedup_pool()
    dedup = DedupIndex(q_pool, kb_pool)
    print(f"      已就绪：{len(manual_nodes)} 个手册节点，基准题库 {len(q_pool)} 题，知识库 {len(kb_pool)} 份。")

    # 读取本地断点进度
    progress_data = {"completed": {}, "stats": {"total_files_processed": 0}}
    if PROGRESS_PATH.exists():
        progress_data = json.loads(PROGRESS_PATH.read_text(encoding="utf-8"))
    completed_map: Dict[str, Any] = progress_data.setdefault("completed", {})

    pending_files = [
        f for f in manifest["files"]
        if not f.get("skip_reason")
        and (not args.filter_prefix or args.filter_prefix in f["rel_path"])
        and (
            f["rel_path"] not in completed_map
            or completed_map[f["rel_path"]].get("mtime") != f["mtime"]
        )
    ]
    if args.balanced_sample:
        pending_files = order_files_balanced(pending_files)

    if args.batch_limit > 0:
        target_files = pending_files[:args.batch_limit]
    else:
        target_files = pending_files

    print(f"[5/5] 启动批处理入库：待处理 {len(pending_files)} 份，本批次处理 {len(target_files)} 份...")

    run_stats = {
        "started_at": datetime.now().isoformat(timespec="seconds"),
        "drive_root": str(drive_root),
        "initial_d1_bytes": current_db_bytes,
        "files_attempted": 0,
        "files_succeeded": 0,
        "files_failed": 0,
        "kb_docs_inserted": 0,
        "questions_inserted": 0,
        "variant_questions_inserted": 0,
        "exact_dups_skipped": 0,
        "ocr_pages_processed": 0,
        "ocr_files_count": 0,
        "max_question_bytes": 0,
        "circuit_breaker_tripped": False,
        "final_d1_bytes": current_db_bytes,
        "sample_logs": [],
    }

    pending_sql: List[str] = []
    pending_records: List[Tuple[str, Dict[str, Any]]] = []

    def flush_batch() -> bool:
        nonlocal current_db_bytes, pending_sql, pending_records
        if pending_sql:
            size_after = execute_d1_sql_statements(pending_sql)
            if size_after > 0:
                current_db_bytes = size_after
        for rel_p, rec in pending_records:
            completed_map[rel_p] = rec
        progress_data["stats"]["total_files_processed"] = len(completed_map)
        progress_data["updated_at"] = datetime.now().isoformat(timespec="seconds")
        atomic_write_json(PROGRESS_PATH, progress_data)
        pending_sql = []
        pending_records = []
        if current_db_bytes >= D1_CIRCUIT_BREAKER_BYTES:
            run_stats["circuit_breaker_tripped"] = True
            return False
        return True

    try:
        for idx, finfo in enumerate(target_files, 1):
            run_stats["files_attempted"] += 1
            rel_p = finfo["rel_path"]
            try:
                res = process_single_file(finfo, matcher, dedup, args.max_ocr_pages)
                run_stats["files_succeeded"] += 1
                run_stats["kb_docs_inserted"] += res["kb_added"]
                run_stats["questions_inserted"] += res["qb_added"]
                run_stats["variant_questions_inserted"] += res["variant_added"]
                run_stats["exact_dups_skipped"] += res["dup_skipped"]
                run_stats["ocr_pages_processed"] += res["ocr_pages"]
                if res["ocr_pages"] > 0:
                    run_stats["ocr_files_count"] += 1
                run_stats["max_question_bytes"] = max(run_stats["max_question_bytes"], res.get("max_q_bytes", 0))

                pending_sql.extend(res["sql"])
                pending_records.append((
                    rel_p,
                    {
                        "mtime": finfo["mtime"],
                        "size": finfo["size"],
                        "status": res["status"],
                        "route": res.get("route", finfo["route_guess"]),
                        "kb_added": res["kb_added"],
                        "qb_added": res["qb_added"],
                        "variant_added": res["variant_added"],
                        "dup_skipped": res["dup_skipped"],
                        "ocr_pages": res["ocr_pages"],
                        "processed_at": datetime.now().isoformat(timespec="seconds"),
                    },
                ))

                tag_ocr = f" [OCR:{res['ocr_pages']}页]" if res["ocr_pages"] > 0 else ""
                print(
                    f"  ({idx}/{len(target_files)}) [{finfo['stage']}/{finfo['subject_key']}] "
                    f"{finfo['name'][:42]}{tag_ocr} -> "
                    f"讲义+{res['kb_added']} 题+{res['qb_added']}(变式{res['variant_added']}) 去重拦截{res['dup_skipped']}"
                )
                if len(run_stats["sample_logs"]) < 50:
                    run_stats["sample_logs"].append({
                        "rel_path": rel_p,
                        "stage": finfo["stage"],
                        "subject_key": finfo["subject_key"],
                        "route": res.get("route", finfo["route_guess"]),
                        "kb_added": res["kb_added"],
                        "qb_added": res["qb_added"],
                        "variant_added": res["variant_added"],
                        "dup_skipped": res["dup_skipped"],
                        "ocr_pages": res["ocr_pages"],
                    })

                if len(pending_sql) >= 35 or len(pending_records) >= 5:
                    if not flush_batch():
                        print("🚨 [熔断触发] 远端 D1 已用空间达到 4096 MB（4 GB · 80%）阈值，已保存断点并安全暂停！")
                        break
            except Exception as exc:
                run_stats["files_failed"] += 1
                completed_map[rel_p] = {
                    "mtime": finfo["mtime"],
                    "size": finfo["size"],
                    "status": "error",
                    "error": str(exc)[:200],
                    "processed_at": datetime.now().isoformat(timespec="seconds"),
                }
                print(f"  ({idx}/{len(target_files)}) [ERROR] {rel_p}: {exc}")

        if pending_sql or pending_records:
            flush_batch()
    finally:
        purge_tmp_ocr_dir()
        run_stats["final_d1_bytes"] = current_db_bytes
        run_stats["finished_at"] = datetime.now().isoformat(timespec="seconds")
        run_stats["total_completed_in_checkpoint"] = len(completed_map)
        run_stats["remaining_pending_files"] = max(0, manifest["active_target_count"] - len(completed_map))
        atomic_write_json(RUN_REPORT_PATH, run_stats)

    print(
        f"\n✅ 本批流水线结束！讲义 +{run_stats['kb_docs_inserted']} 份，"
        f"题目 +{run_stats['questions_inserted']} 题（变式 {run_stats['variant_questions_inserted']} 题），"
        f"去重拦截 {run_stats['exact_dups_skipped']} 题，OCR 识图 {run_stats['ocr_pages_processed']} 页（{run_stats['ocr_files_count']} 份 PDF）。\n"
        f"   单题最大体积：{run_stats['max_question_bytes']} B（<= 2048 B 红线）；"
        f"D1 当前空间：{current_db_bytes / (1024 * 1024):.2f} MB / 5120 MB (5 GB)；"
        f"断点累计已完成：{len(completed_map)}/{manifest['active_target_count']} 份。"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

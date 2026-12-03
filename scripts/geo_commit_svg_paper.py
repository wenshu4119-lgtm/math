"""Validate, atomically commit, and verify one pure-vector-SVG 7-section geography package."""

import argparse
import contextlib
import json
import os
import re
import sqlite3
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

NODE_BIN_DIR = r"C:\Users\Administrator\.workbuddy-ai\binaries\node\versions\22.22.2-6"
if NODE_BIN_DIR not in os.environ.get("PATH", ""):
    os.environ["PATH"] = NODE_BIN_DIR + os.pathsep + os.environ.get("PATH", "")

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import geo_bulk_pipeline as batch
import geo_node_coverage as cov_tools
from geo_handoff import DEFAULT_HANDOFF, latest_import, write_handoff

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_STATE = Path(r"D:\CodexGeoBulk-20261121\work\ingest-state")
DEFAULT_ACQUIRE = Path(r"D:\CodexGeoBulk-20261121\work\acquire")
DEFAULT_OUTPUT = ROOT / "output" / "exam-json" / "高中地理历年整卷"
MAX_SENIOR_GEO_TEXT_BYTES = 10 * 1024


def find_pending_package(folder: Path, paper_id: str) -> Path:
    candidates = [
        p
        for p in sorted(folder.glob("*.json"))
        if not p.name.startswith("节点") and p.name.startswith(paper_id + "-")
    ]
    if len(candidates) != 1:
        raise RuntimeError(
            f"{paper_id} 期望恰好 1 个待提交 JSON 包，实际找到 {len(candidates)} 个：{[c.name for c in candidates]}"
        )
    return candidates[0]


def find_next_pending_paper(db: sqlite3.Connection, acquire_dir: Path, state_dir: Path) -> str | None:
    for mf_path in sorted(acquire_dir.glob("*/manifest.json")):
        try:
            raw = batch.read(mf_path)
            if raw.get("verified") is not True:
                continue
            m = batch.paper_manifest(mf_path)
            if not m["questions"] or batch.source_is_trial(m) or batch.already_processed(db, m):
                continue
            done = batch.previously_imported_numbers(state_dir, m["paper_id"])
            if any(str(q["original_number"]) not in done for q in m["questions"]):
                return Path(m["source_file"]).name
        except Exception:
            continue
    return None


def compute_payload_bytes(row: dict) -> int:
    fields = [
        row.get("question_text", ""),
        json.dumps(row.get("options", []), ensure_ascii=False),
        row.get("answer", ""),
        row.get("explanation", ""),
        row.get("diagram_svg", ""),
    ]
    return sum(len(str(f).encode("utf-8")) for f in fields)


def validate_package_rows(
    m: dict,
    rows: list[dict],
    already_done: set[str],
    valid_nodes: dict[str, dict],
) -> None:
    expected_all = {str(q["original_number"]): q for q in m["questions"]}
    if not rows:
        raise RuntimeError(f"{m['paper_id']} 待入库 JSON 包为空")

    seen_new: set[str] = set()
    source_name = Path(m["source_file"]).name
    for idx, row in enumerate(rows):
        no = str(row.get("original_number", "")).strip()
        if not no or no not in expected_all:
            raise RuntimeError(f"{m['paper_id']} 第 {idx + 1} 条原题号 {no!r} 不在已核验清单中")
        if no in seen_new:
            raise RuntimeError(f"{m['paper_id']} 待入库 JSON 含重复题号 {no}")
        if no in already_done:
            raise RuntimeError(f"{m['paper_id']} 保护拦截：第 {no} 题已在台账入库，严禁重复写入！")
        seen_new.add(no)

        q_manifest = expected_all[no]
        if row.get("source") != source_name or row.get("paper_title") != m["source"]:
            raise RuntimeError(f"{m['paper_id']} #{no} source/paper_title 与清单不符")
        if int(row.get("explanation_version", 0)) != 3:
            raise RuntimeError(f"{m['paper_id']} #{no} 必须使用 explanation_version=3（七段式）")

        q_for_gate = dict(q_manifest, explanation_version=3)
        err = batch.explanation_error(row.get("explanation", ""), q_for_gate, 3)
        if err:
            raise RuntimeError(f"{m['paper_id']} #{no} 七段式质检失败：{err}")

        node_id = str(row.get("manual_node_id") or "").strip()
        if node_id not in valid_nodes:
            raise RuntimeError(f"{m['paper_id']} #{no} manual_node_id 无效或非真实叶节点：{node_id!r}")

        svg = str(row.get("diagram_svg") or "").strip()
        if re.search(r"data:image/[^;\s]+;base64,", svg, re.I):
            raise RuntimeError(f"{m['paper_id']} #{no} diagram_svg 严禁包含 base64 图片")
        if q_manifest.get("has_image"):
            if not (svg.startswith("<svg") and svg.endswith("</svg>")):
                raise RuntimeError(f"{m['paper_id']} #{no} 原卷带图，必须提供完整纯矢量 <svg>...</svg>")
            try:
                ET.fromstring(svg)
            except ET.ParseError as exc:
                raise RuntimeError(f"{m['paper_id']} #{no} SVG XML 解析失败：{exc}") from exc
            if str(row.get("image_url") or "").strip():
                raise RuntimeError(f"{m['paper_id']} #{no} 新入库带图题须使用纯矢量 SVG，image_url 必须留空")

        pbytes = compute_payload_bytes(row)
        if pbytes > MAX_SENIOR_GEO_TEXT_BYTES:
            raise RuntimeError(f"{m['paper_id']} #{no} 单题体积 {pbytes} > {MAX_SENIOR_GEO_TEXT_BYTES} 字节上限")

    combined = already_done | seen_new
    if combined != set(expected_all.keys()):
        missing = sorted(set(expected_all.keys()) - combined)
        raise RuntimeError(f"{m['paper_id']} 合并既有与本次题号后仍缺题号：{missing}")


def build_summary(db: sqlite3.Connection, info: dict) -> dict:
    full_papers = db.execute("SELECT COUNT(*) FROM papers WHERE full = 1").fetchone()[0]
    touched_papers = db.execute("SELECT COUNT(*) FROM papers").fetchone()[0]
    fb = info["five_books"]
    covered = fb["leaves"] - fb["zero"]
    pct = round(covered * 100.0 / fb["leaves"], 2) if fb["leaves"] else 0.0
    return {
        "as_of": info["as_of"],
        "full_papers": full_papers,
        "total_papers_touched": touched_papers,
        "visible_total": info["visible_total"],
        "five_books_leaves": fb["leaves"],
        "five_books_covered": covered,
        "five_books_zero": fb["zero"],
        "five_books_one_two": fb["one_two"],
        "five_books_three_or_more": fb["three_or_more"],
        "five_books_questions": fb["questions"],
        "five_books_coverage_pct": pct,
        "other_catalog_leaves": info["other_catalog"]["leaves"],
        "other_catalog_zero": info["other_catalog"]["zero"],
        "other_catalog_questions": info["other_catalog"]["questions"],
        "books": info["books"],
    }


def commit_paper(paper_id: str, dry_run: bool = False) -> dict:
    manifest_path = (DEFAULT_ACQUIRE / paper_id / "manifest.json").resolve()
    m = batch.paper_manifest(manifest_path)
    folder = (DEFAULT_OUTPUT / paper_id).resolve()
    package = find_pending_package(folder, paper_id)
    rows = batch.read(package)
    valid_nodes = {n["id"]: n for n in cov_tools.catalog()}

    with contextlib.closing(sqlite3.connect(DEFAULT_STATE / "progress.sqlite")) as db:
        db.row_factory = sqlite3.Row
        already_done = batch.previously_imported_numbers(DEFAULT_STATE, paper_id)

    validate_package_rows(m, rows, already_done, valid_nodes)

    flags = [
        "node",
        str(ROOT / "import_gpt_json.mjs"),
        "--geo-trial",
        "--geo-verified-subset",
        "--no-ai",
        "--file",
        str(package),
        "--dir",
        str(folder),
    ]
    if dry_run:
        flags.append("--dry-run")

    res = subprocess.run(flags, cwd=ROOT, capture_output=True, encoding="utf-8", errors="replace", timeout=900)
    if res.returncode != 0:
        raise RuntimeError(f"{paper_id} import_gpt_json 失败：\n{(res.stderr + res.stdout)[-3000:]}")
    expected_marker = f"单套{'试跑' if dry_run else '回读完成'}：共 {len(rows)} 道"
    if expected_marker not in res.stdout:
        raise RuntimeError(f"{paper_id} 未见导入确认文本 {expected_marker!r}：\n{res.stdout[-2000:]}")

    if dry_run:
        return {"paper_id": paper_id, "dry_run": True, "validated_rows": len(rows), "stdout": res.stdout.strip()}

    all_qids = [
        "qb_geo_"
        + batch.digest(json.dumps([m["source"], str(q["original_number"])], separators=(",", ":"), ensure_ascii=False).encode())[:32]
        for q in m["questions"]
    ]
    source_name = Path(m["source_file"]).name.replace("'", "''")
    stored = batch.query(
        f"SELECT q_id, manual_node_id, LENGTH(COALESCE(diagram_svg,'')) AS svg_len "
        f"FROM question_bank WHERE stage='senior' AND subject_key='geo' AND source_file_name='{source_name}'"
    )
    stored_map = {r["q_id"]: r for r in stored}
    missing_qids = [qid for qid in all_qids if qid not in stored_map or not stored_map[qid]["manual_node_id"]]
    if missing_qids:
        raise RuntimeError(f"{paper_id} D1 回读缺失或无节点题目：{missing_qids}")

    archive = folder / "已入库"
    if package.exists() or not any(f.is_file() for f in archive.glob(package.stem + "*.json")):
        raise RuntimeError(f"{paper_id} 已入库归档检查失败：{archive}")

    report = {
        "paper_title": m["source"],
        "source_file_name": Path(m["source_file"]).name,
        "questions": [
            {
                "original_number": q["original_number"],
                "q_id": qid,
                "topic_hint": q.get("topic_hint", ""),
                "manual_node_id": stored_map[qid]["manual_node_id"],
            }
            for q, qid in zip(m["questions"], all_qids, strict=True)
        ],
    }
    batch.dump(folder / ("节点回读-" + batch.fingerprint(report)[:16] + ".json"), report)

    with batch.writer_lock(DEFAULT_STATE):
        info, _ = batch.live_coverage(DEFAULT_STATE)
        visible_total = int(info["visible_total"])
        full = not m.get("omissions")
        with contextlib.closing(sqlite3.connect(DEFAULT_STATE / "progress.sqlite")) as db:
            db.row_factory = sqlite3.Row
            with db:
                db.execute(
                    "INSERT INTO papers VALUES(?,?,?,?,?,?,?) ON CONFLICT(source) DO UPDATE SET "
                    "full=excluded.full, count=excluded.count, omitted=excluded.omitted, "
                    "geo_total=excluded.geo_total, completed=excluded.completed",
                    (
                        m["paper_id"],
                        m["source"],
                        int(full),
                        len(m["questions"]),
                        len(m.get("omissions", [])),
                        visible_total,
                        time.time(),
                    ),
                )
                canonical_id = db.execute("SELECT id FROM papers WHERE source=?", (m["source"],)).fetchone()["id"]
                db.execute(
                    "INSERT OR REPLACE INTO coverage VALUES(?,?,?)",
                    (
                        canonical_id,
                        json.dumps([str(q["original_number"]) for q in m["questions"]]),
                        json.dumps(list(map(str, m["expected_numbers"]))),
                    ),
                )
            committed = latest_import(db)
            next_file = find_next_pending_paper(db, DEFAULT_ACQUIRE, DEFAULT_STATE)
            write_handoff(DEFAULT_HANDOFF, committed, next_file, (SCRIPT_DIR / "geo_bulk_pipeline.py").resolve())
            summary = build_summary(db, info)

    return {"paper_id": paper_id, "source": m["source"], "committed_new": len(rows), "paper_total": len(all_qids), **summary}


def coverage_only() -> dict:
    with batch.writer_lock(DEFAULT_STATE):
        info, _ = batch.live_coverage(DEFAULT_STATE)
        with contextlib.closing(sqlite3.connect(DEFAULT_STATE / "progress.sqlite")) as db:
            db.row_factory = sqlite3.Row
            return build_summary(db, info)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paper_id", nargs="?")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--coverage-only", action="store_true")
    args = parser.parse_args()
    if args.coverage_only:
        res = coverage_only()
    elif args.paper_id:
        res = commit_paper(args.paper_id, dry_run=args.dry_run)
    else:
        parser.error("Must specify paper_id or --coverage-only")
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    sys.exit(main())

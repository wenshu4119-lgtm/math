"""Index and parse locally held Jin Kao Juan 2021–2025 source editions.

On Windows install pymupdf and Pillow and enable the Chinese (Simplified)
Windows OCR language capability. Generate the source inventory without OCR
with --inventory-only. OCR is cached per source fingerprint under --cache.
Use --ocr-only to prepare or resume the cache, then rerun with --build-only
to produce a preview. See --help for scopes and reviewed paper input.
"""
from __future__ import annotations

import argparse
from collections import defaultdict
from dataclasses import dataclass
from functools import lru_cache
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import time

import pymupdf

SUBJECTS = {
    "cn": "语文", "math": "数学", "en": "英语", "hist": "历史", "geo": "地理",
    "politics": "政治", "phys": "物理", "chem": "化学", "bio": "生物",
}
FORMATS = {".pdf": "PDF", ".doc": "Word", ".docx": "Word"}
ROLES = {"答案": "answer", "试卷": "question", "试卷A4": "print"}
SOURCE_ROOT = Path("D:/2026金考卷5年真题汇编")


@dataclass(frozen=True)
class Source:
    subject: str
    path: Path
    relative: str
    role: str
    format: str
    pages: int | None
    size: int
    fingerprint: str


def json_write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(path)


def discover(root: Path):
    if not root.is_dir():
        raise ValueError(f"Source directory does not exist: {root}")
    files, ignored = [], []
    for path in sorted(p for p in root.rglob("*") if p.is_file()):
        relative = path.relative_to(root)
        subject_text = relative.parts[0] if len(relative.parts) > 1 else relative.name
        candidates = [key for key, label in SUBJECTS.items() if label in subject_text]
        fmt = FORMATS.get(path.suffix.lower())
        if len(candidates) != 1 or not fmt:
            ignored.append({"path": relative.as_posix(), "reason": "unrecognized_subject_or_format"})
            continue
        stat = path.stat()
        pages = None
        if fmt == "PDF":
            with pymupdf.open(path) as document:
                pages = len(document)
        fingerprint = sha256(f"{relative.as_posix()}\0{stat.st_size}\0{stat.st_mtime_ns}".encode()).hexdigest()[:16]
        files.append(Source(candidates[0], path, relative.as_posix(), ROLES.get(path.stem, "combined"),
                            fmt, pages, stat.st_size, fingerprint))
    missing = [label for key, label in SUBJECTS.items() if not any(s.subject == key for s in files)]
    return files, ignored, missing


def file_record(source):
    return {"path": source.relative, "role": source.role, "format": source.format, "pages": source.pages,
            "bytes": source.size, "sourceFingerprint": source.fingerprint}


@lru_cache(maxsize=24)
def open_pdf(path):
    return pymupdf.open(path)


def cache_path(cache, source, page):
    return cache / f"{source.subject}-{source.role}-{source.fingerprint}-{page + 1:04}.json"


def primary_sources(files):
    roles = defaultdict(set)
    for source in files:
        if source.pages:
            roles[source.subject].add(source.role)
    return [
        source for source in files if source.pages and (
            source.role != "question" or "print" not in roles[source.subject]
        )
    ]


def scan_inventory(root, files, ignored, missing, paper_records=(), cache=None, declared=None):
    declared = declared or {}
    from jinkaojuan_editions import verified_roster
    result = {"sourceRoot": str(root), "subjects": {}, "ignoredFiles": ignored, "missingSubjects": missing}
    for subject, label in SUBJECTS.items():
        selected = [source for source in files if source.subject == subject]
        papers = [p for p in paper_records if p["subject"] == subject]
        verified_cover = next((roster for s in selected if (roster := verified_roster(s))), {})
        if verified_cover:
            toc = next(iter(verified_cover.values()))
            declared[subject] = len(verified_cover)
        result["subjects"][subject] = {
            "subject": label, "fileCount": len(selected),
            "formats": {name: sum(s.format == name for s in selected) for name in ("PDF", "Word")},
            "sourcePhysicalPages": sum(s.pages or 0 for s in selected),
            "ocrPages": sum(cache_path(cache, s, i).exists() for s in primary_sources(selected)
                            for i in range(s.pages or 0)) if cache else 0,
            "ocrTargetPages": sum(s.pages or 0 for s in primary_sources(selected)),
            "declaredPaperCount": declared.get(subject),
            "declaredPaperEvidence": {"path": toc["path"], "tocPdfPages": toc["tocPdfPages"]} if verified_cover else None,
            "identifiedPaperCount": len(papers),
            "readyPaperCount": sum(p.get("status") == "ready" for p in papers),
            "identifiedQuestionCount": sum(q["kind"] != "group" for p in papers for q in p.get("questions", [])),
            "readyQuestionCount": sum(q["kind"] != "group" for p in papers if p.get("status") == "ready"
                                      for q in p["questions"]),
            "files": [file_record(s) for s in selected],
        }
    result["totals"] = {
        key: sum(row[key] for row in result["subjects"].values())
        for key in ("fileCount", "sourcePhysicalPages", "ocrPages", "ocrTargetPages", "identifiedPaperCount",
                    "readyPaperCount", "identifiedQuestionCount", "readyQuestionCount")
    }
    result["totals"]["declaredPaperCount"] = sum(declared.values())
    result["countingNotes"] = [
        "套数按学科、年份、卷别去重。同卷原版和A4版仅统计一次；本地PDF页数含各版本与封面。",
        "declaredPaperCount为PDF纸面目录的套数。书内仅通过二维码提供的卷未计入。",
        "OCR题目候选数包含待核验的题号，不能代替原卷的最终题量；不计共用材料行。",
        "未核验与未识别源卷记录于 jinkaojuan_mismatch.json。",
    ]
    return result


def source_jobs(files, cache, subjects, max_pages):
    selected = [s for s in primary_sources(files) if not subjects or s.subject in subjects]
    priority = {"politics": 0, "math": 1, "cn": 2, "en": 3, "hist": 4, "geo": 5, "chem": 6, "phys": 7, "bio": 8}
    selected.sort(key=lambda s: (priority[s.subject], s.role, s.relative))
    jobs = [(s, i) for s in selected for i in range(min(s.pages, max_pages or s.pages))]
    # Get front matter and first test suites across every subject before filling remaining pages.
    jobs.sort(key=lambda job: (job[1] >= 6, priority[job[0].subject], job[1], job[0].role))
    return [(s, i, cache_path(cache, s, i)) for s, i in jobs if not cache_path(cache, s, i).is_file()]


def header_jobs(files, cache, preview, subjects):
    from jinkaojuan_dataset import scan_source
    from jinkaojuan_editions import verified_roster
    by_path = {s.relative: s for s in files if s.pages}
    pages = set()
    if preview.exists():
        for paper in json.loads(preview.read_text(encoding="utf-8"))["papers"]:
            if paper["status"] == "ready" or subjects and paper["subject"] not in subjects:
                continue
            loc = paper.get("source", {}).get("question")
            if loc and loc.get("path") in by_path and loc.get("pages"):
                source = by_path[loc["path"]]
                pages.add((source, loc["pages"][0] - 1))
    for source in primary_sources(files):
        if source.role == "answer" or subjects and source.subject not in subjects:
            continue
        scan = scan_source(source, cache.parent, verified_roster(source))
        pages.update((source, marks[0]["page"] - 1) for marks in scan["starts"]["question"].values()
                     if len(marks) == 1)
    jobs = [(source, index, cache_path(cache, source, index))
            for source, index in sorted(pages, key=lambda job: (job[0].relative, job[1]))]
    return [job for job in jobs if not job[2].exists()]


def run_ocr(cache, jobs, workers, header_only=False):
    if os.name != "nt":
        raise RuntimeError("This OCR adapter requires Windows with the Simplified Chinese OCR language pack.")
    cache.mkdir(parents=True, exist_ok=True)
    if not jobs:
        return
    powershell = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
    adapter = Path(__file__).with_name("ocr_art_120d_windows.ps1")
    started = time.monotonic()
    with TemporaryDirectory(prefix="jinkaojuan-render-", dir=cache.parent) as temporary:
        staging = Path(temporary)
        queues = [[] for _ in range(workers)]
        pending = []
        for index, (source, page, output) in enumerate(jobs):
            image = staging / (output.stem + ".jpg")
            geom = open_pdf(source.path)[page].rect
            queues[index % workers].append({
                "id": output.stem, "image": str(image), "output": str(output), "file": source.relative,
                "subject": source.subject, "role": source.role, "page": page + 1,
                "landscape": geom.width > geom.height, "sourceFingerprint": source.fingerprint,
            })
            pending.append((source, page, output, image))
        children = []
        try:
            for index, queue in enumerate(queues):
                if not queue:
                    continue
                queue_path = staging / f"jobs-{index}.jsonl"
                queue_path.write_text("".join(json.dumps(job) + "\n" for job in queue), encoding="utf-8")
                children.append(subprocess.Popen(
                    [str(powershell), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
                     "-File", str(adapter), "-Jobs", str(queue_path)], creationflags=subprocess.CREATE_NO_WINDOW
                ))
            for index, (source, page, _, image) in enumerate(pending):
                if any(child.poll() not in (0, None) for child in children):
                    raise RuntimeError("Chinese OCR worker exited. Check the language capability and resume.")
                if index >= 30:
                    _, _, completed, prior_img = pending[index - 30]
                    deadline = time.monotonic() + 100
                    while not completed.exists():
                        if time.monotonic() >= deadline or any(child.poll() not in (0, None) for child in children):
                            raise RuntimeError(f"OCR did not finish {completed.name}; cached pages are kept.")
                        time.sleep(0.03)
                    prior_img.unlink(missing_ok=True)
                page_obj = open_pdf(source.path)[page]
                if header_only:
                    rect = page_obj.rect
                    clip = pymupdf.Rect(rect.x0, rect.y0, rect.width * (.505 if rect.width > rect.height else 1),
                                        rect.height * .165)
                    pixels = page_obj.get_pixmap(dpi=295, colorspace=pymupdf.csGRAY, alpha=False, clip=clip)
                else:
                    pixels = page_obj.get_pixmap(dpi=165, colorspace=pymupdf.csGRAY, alpha=False)
                partial = image.with_suffix(".partial")
                partial.write_bytes(pixels.tobytes("jpeg", jpg_quality=92))
                partial.replace(image)
                if index % 80 == 79:
                    print(f"OCR rendered {index + 1}/{len(pending)} pages ({time.monotonic() - started:.0f}s)", flush=True)
            statuses = [child.wait(timeout=180) for child in children]
            if any(statuses):
                raise RuntimeError(f"OCR worker statuses were {statuses}")
        finally:
            for child in children:
                if child.poll() is None:
                    child.terminate()
                    child.wait(timeout=10)
    print(f"OCR cached {len(pending)} pages ({time.monotonic() - started:.0f}s)", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=SOURCE_ROOT)
    parser.add_argument("--output", type=Path, default=Path("parsed_output"))
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--subjects", nargs="+", choices=SUBJECTS)
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--max-pages-per-source", type=int, default=0)
    parser.add_argument("--reviewed", type=Path, action="append", default=[])
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--inventory-only", action="store_true")
    mode.add_argument("--ocr-only", action="store_true")
    mode.add_argument("--build-only", action="store_true")
    mode.add_argument("--header-ocr-only", action="store_true")
    args = parser.parse_args()
    if args.workers < 1 or args.max_pages_per_source < 0:
        parser.error("--workers must be positive and --max-pages-per-source must be nonnegative")
    root, out = args.source.resolve(), args.output.resolve()
    cache = (args.cache or out / "jinkaojuan_ocr").resolve()
    files, ignored, missing = discover(root)
    if args.inventory_only or not (args.build_only or args.ocr_only or args.header_ocr_only):
        json_write(out / "jinkaojuan_inventory.json", scan_inventory(root, files, ignored, missing, cache=cache))
    if args.inventory_only:
        return
    if args.header_ocr_only:
        header_cache = cache / "headers"
        run_ocr(header_cache, header_jobs(files, header_cache, out / "jinkaojuan_preview.json", args.subjects),
                args.workers, header_only=True)
        return
    if not args.build_only:
        run_ocr(cache, source_jobs(files, cache, args.subjects, args.max_pages_per_source), args.workers)
    if not args.ocr_only:
        from jinkaojuan_dataset import build_outputs
        build_outputs(root, out, cache, files, ignored, missing, args.reviewed)


if __name__ == "__main__":
    main()

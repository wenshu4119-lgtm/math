"""Live per-leaf coverage and evidence-based whole-paper scheduling for the geography bank."""

import collections
import datetime
import functools
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOKS = (
    "必修第一册",
    "必修第二册",
    "选择性必修1自然地理基础",
    "选择性必修2区域发展",
    "选择性必修3资源、环境与国家安全",
)
VISIBLE = "stage='senior' AND subject_key='geo' AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')"
SQL = f"""WITH counts AS (
  SELECT manual_node_id AS id, COUNT(*) AS n FROM question_bank WHERE {VISIBLE} GROUP BY manual_node_id
), leaves AS (
  SELECT node_id AS id, title, parent_id, sort_order FROM manual_nodes
  WHERE stage='senior' AND subject_key='geo' AND node_level=3
)
SELECT 'leaf' AS kind,l.id,l.title,l.parent_id,l.sort_order,coalesce(c.n,0) AS n
FROM leaves l LEFT JOIN counts c ON c.id=l.id
UNION ALL SELECT 'unmapped',c.id,NULL,NULL,NULL,c.n FROM counts c WHERE NOT EXISTS (SELECT 1 FROM leaves l WHERE l.id=c.id)
"""


def cli(action, payload=None):
    result = subprocess.run(
        ["node", str(ROOT / "scripts/geo_coverage_catalog.mjs"), action],
        input=json.dumps(payload, ensure_ascii=False) if payload is not None else None,
        capture_output=True,
        cwd=ROOT,
        encoding="utf8",
        check=True,
        timeout=240,
    )
    return json.loads(result.stdout)


@functools.cache
def catalog():
    return cli("catalog")


@functools.cache
def textbook_chapters():
    chapters = {}
    for book in BOOKS:
        leaves = [n for n in catalog() if n["book"] == book]
        titles = list(dict.fromkeys(re.sub(r"^专题\d+\s*", "", n["chapter"]) for n in sorted(leaves, key=lambda n:n["sort"])))
        chapters[book] = {title:i for i,title in enumerate(titles,1)}
    return chapters


def textbook_order_error(paragraph):
    # Only an explicitly numbered + named chapter in an explicitly identified book is checkable.
    numeral = {"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10}
    book_re = re.compile(r"(选择性必修|(?<!性)必修)\s*第?\s*([一二三123])\s*册?")
    for sentence in re.split(r"[。！？；\n]",paragraph):
        books = list(book_re.finditer(sentence))
        for i, book in enumerate(books):
            number=numeral.get(book[2],int(book[2]) if book[2].isdigit() else None)
            candidates = BOOKS[2:] if book[1]=="选择性必修" else BOOKS[:2]
            if not number or number>len(candidates):
                continue
            within=sentence[book.end():books[i+1].start() if i+1<len(books) else len(sentence)]
            for chapter in re.finditer(r"第\s*([一二三四五六七八九十]|\d{1,2})\s*章\s*",within):
                expected_names=textbook_chapters()[candidates[number-1]]
                tail=within[chapter.end():].lstrip("：: ")
                for name, expected in expected_names.items():
                    # Require a complete quoted title or an unquoted title with an actual boundary.
                    if not re.match(r"(?:《"+re.escape(name)+r"》|“"+re.escape(name)+r"”|"+re.escape(name)+r"(?=$|[，、：:（(\s]))",tail):
                        continue
                    actual=int(chapter[1]) if chapter[1].isdigit() else numeral[chapter[1]]
                    if actual!=expected:
                        return f"教材册别与明确章名已定位，《{name}》在本册为第{expected}章；请核准或只保留真实册名和主题"
    return ""


def summary(nodes):
    counts = [n["questions"] for n in nodes]
    return {
        "leaves": len(counts),
        "questions": sum(counts),
        "zero": counts.count(0),
        "one_two": sum(1 <= v <= 2 for v in counts),
        "three_or_more": sum(v >= 3 for v in counts),
        "over_thirty": sum(v > 30 for v in counts),
    }


def snapshot(rows, local=None):
    manual = {node["id"]: node for node in (catalog() if local is None else local)}
    nodes = []
    unmapped = []
    ids = set()
    mismatches = []
    for r in rows:
        if r["kind"] == "unmapped":
            unmapped.append({"id": r["id"], "questions": int(r["n"])})
            continue
        if r["id"] in ids:
            raise ValueError("D1节点ID重复 " + r["id"])
        ids.add(r["id"])
        c = manual.get(r["id"])
        agrees = bool(c and c["title"] == r["title"])
        if not agrees:
            mismatches.append({"id": r["id"], "d1": r["title"], "catalog": c and c["title"]})
        node = {
            **(
                c
                or {
                    "chapter_id": r.get("parent_id"),
                    "chapter": "D1独有节点",
                    "book": "未映射目录",
                    "sort": r.get("sort_order") or 0,
                }
            ),
            "id": r["id"],
            "title": r["title"],
            "questions": int(r["n"]),
            "catalog_agrees": agrees,
        }
        nodes.append(node)
    if not nodes:
        raise ValueError("未读到高中地理真实叶节点")
    nodes.sort(key=lambda x: (x["sort"], x["id"]))
    groups = collections.defaultdict(list)
    for n in nodes:
        groups[n["book"]].append(n)
    five = [n for n in nodes if n["book"] in BOOKS]
    additional = [n for n in nodes if n["book"] not in BOOKS]
    return {
        "as_of": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(
            timespec="seconds"
        ),
        "visible_total": sum(r["n"] for r in rows),
        "five_books": summary(five),
        "other_catalog": summary(additional),
        "all_leaf_nodes": summary(nodes),
        "books": {g: summary(ns) for g, ns in groups.items()},
        "unmapped_questions": unmapped,
        "mismatched_titles": mismatches,
        "catalog_ids_missing_in_d1": sorted(manual.keys() - ids),
        "nodes": nodes,
    }


def atomic_text(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as f:
        f.write(text)
    Path(f.name).replace(path)


def output_folder(state):
    directory = Path(os.environ.get("GEO_COVERAGE_DIR", "D:/CodexGeoBulk-20261121/work/coverage"))
    return directory if directory.anchor and Path(directory.anchor).is_dir() else state / "node-coverage"


def save(info, state, name="latest"):
    folder = output_folder(state)
    atomic_text(folder / (name + ".json"), json.dumps(info, ensure_ascii=False, indent=2) + "\n")
    lines = [
        "# 高中地理叶节点覆盖清单",
        "",
        f"北京时间 {info['as_of']}，前端可见高中地理题共 {info['visible_total']} 道。",
        info.get("readback_method", "统计来自本次 D1 叶节点与可见题量的同一条查询。"),
        "",
        "| 范围 | 叶节点 | 0题 | 1–2题 | ≥3题 | ＞30题（含于≥3） | 挂题数 |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    for label, s in [
        ("教材五册合计", info["five_books"]),
        ("其他目录合计", info["other_catalog"]),
        *info["books"].items(),
    ]:
        lines.append(
            "| "
            + label
            + " | "
            + " | ".join(
                str(s[k]) for k in ("leaves", "zero", "one_two", "three_or_more", "over_thirty", "questions")
            )
            + " |"
        )
    for label, books in [("教材五册", BOOKS), ("其他目录", tuple(b for b in info["books"] if b not in BOOKS))]:
        lines += ["", f"## {label} · 完整零题节点清单", ""]
        zero = [n for n in info["nodes"] if n["questions"] == 0 and n["book"] in books]
        if not zero:
            lines.append("当前没有零题节点。")
        else:
            lines += ["| 册别或栏目 | 章节 | 真实叶节点 ID | 叶节点标题 |", "|---|---|---|---|"]
            for n in zero:
                lines.append(f"| {n['book']} | {n['chapter']} | `{n['id']}` | {n['title']} |")
    if info["mismatched_titles"] or info["catalog_ids_missing_in_d1"] or info["unmapped_questions"]:
        lines += ["", "D1/目录差异及待映射题量已逐项记录在同名 JSON 中。"]
    atomic_text(folder / (name + "-zero.md"), "\n".join(lines) + "\n")
    return folder / (name + ".json")


def priority(nodes, predicted):
    covered = {n["id"]: n for n in nodes if n["catalog_agrees"] and n["book"] in BOOKS}
    demand = collections.Counter(x for x in predicted if x in covered)
    zero = sum(covered[x]["questions"] == 0 for x in demand)
    thin = sum(
        min(v, 3 - covered[x]["questions"]) for x, v in demand.items() if 1 <= covered[x]["questions"] <= 2
    )
    saturated = sum(v for x, v in demand.items() if covered[x]["questions"] > 30)
    return zero, thin, -saturated

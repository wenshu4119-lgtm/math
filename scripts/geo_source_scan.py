"""Find promising blank papers for source verification. Matches are leads, never D1 assignments."""
import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree


# Distinctive terms that a paper uses even when it does not repeat the textbook heading.
ALIASES = json.loads(Path(__file__).with_name("geo_leaf_search_terms.json").read_text(encoding="utf8"))


def paper_text(file):
    if zipfile.is_zipfile(file):
        with zipfile.ZipFile(file) as doc:
            root = ElementTree.fromstring(doc.read("word/document.xml"))
        return "".join(t.text or "" for t in root.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"))
    # Legacy Word text can start at odd offsets. Ignore the binary layout here;
    # these search hits cannot verify a stem, an answer or a final node.
    data = file.read_bytes()
    return "\n".join([data.decode("utf-16-le", "ignore"), data[1:].decode("utf-16-le", "ignore")])


def rank(snapshot, files, rendered=None):
    terms = {}
    for n in snapshot["nodes"]:
        if not n["book"].startswith(("必修", "选择性必修")) or not n["catalog_agrees"] or n["questions"] >= 3:
            continue
        leaf = re.sub(r"^.*?】|^(?:知识|拓展|类型)\d+\s*", "", n["title"])
        leaf = re.sub(r"^(?:知识|拓展|类型)\d+\s*", "", leaf).strip()
        tokens = list(ALIASES.get(n["id"], []))
        if 4 <= len(leaf) <= 20:
            tokens.append(leaf)
        if tokens:
            terms[n["id"]] = (n["questions"], list(dict.fromkeys(tokens)))
    output = []
    for f in files:
        try:
            source = f
            if f.suffix.lower() == ".doc" and rendered:
                slug = f.name[:4] + "-" + hashlib.sha256(f.name.encode()).hexdigest()[:11]
                converted = rendered / slug / "blank.docx"
                if converted.is_file():
                    source = converted
            text = re.sub(r"\s+", "", paper_text(source))
        except (OSError, KeyError, ValueError, zipfile.BadZipFile, ElementTree.ParseError) as err:
            output.append({"filename": f.name, "path": str(f), "error": type(err).__name__})
            continue
        hits = []
        for node, (count, tokens) in terms.items():
            found = [t for t in tokens if t in text]
            if found:
                hits.append({"node": node, "count": count, "terms": found})
        output.append({"filename": f.name, "path": str(f), "zero_leads": sum(h["count"] == 0 for h in hits),
                       "weak_leads": sum(1 <= h["count"] < 3 for h in hits), "hits": hits})
    return sorted(output, key=lambda p: (-p.get("zero_leads", 0), -p.get("weak_leads", 0), p["filename"]), reverse=False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("drive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--rendered", type=Path, help="Converted copies of legacy Word blank papers by paper ID")
    args = parser.parse_args()
    snapshot = json.loads(args.snapshot.read_text(encoding="utf-8-sig"))
    papers = rank(snapshot, sorted(f for f in args.drive.rglob("*空白*") if f.suffix.lower() in (".doc", ".docx")), args.rendered)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({"coverage_as_of": snapshot["as_of"], "papers": papers}, ensure_ascii=False, indent=2), encoding="utf8")
    print(f"按原卷正文检索 {len(papers)} 份；存在零题/薄弱节点线索 {sum(bool(p.get('hits')) for p in papers)} 份")

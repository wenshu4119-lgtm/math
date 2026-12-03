"""Apply reviewed geography node corrections to their exact question IDs in one D1 statement."""
import argparse
from pathlib import Path

import geo_bulk_pipeline as batch


def quote(value):
    return "'" + str(value).replace("'", "''") + "'"


def apply(manifest, corrections, output):
    paper = batch.paper_manifest(manifest)
    edits = batch.read(corrections)
    registry = batch.DEFAULT_STATE / "explanation-cutover.json"
    policy = batch.read(registry) if registry.is_file() else {}
    frozen = set(policy.get("legacy_numbers", {}).get(paper["paper_id"], []))
    frozen.update(policy.get("protected_questions", {}).get(paper["paper_id"], []))
    edits = [e for e in edits if str(e["original_number"]) not in frozen]
    if not edits:
        print(paper["source"], "无待处理的新题节点")
        return
    source = Path(paper["source_file"]).name
    packaged = sorted((output / paper["paper_id"] / "已入库").glob(paper["paper_id"] + "*.json"),
                      key=lambda p: p.stat().st_mtime, reverse=True)
    if not packaged:
        raise ValueError("Cannot locate the archived package")
    by_no = {}
    for file in reversed(packaged):
        for q in batch.read(file):
            by_no[str(q["original_number"])] = q
    package = list(by_no.values())
    where = "stage='senior' AND subject_key='geo' AND source_file_name=" + quote(source)
    select = "SELECT q_id,manual_node_id,stem_text FROM question_bank WHERE " + where
    current = {r["q_id"]: r for r in batch.query(select)}
    if len(current) != len(package):
        raise ValueError("Question count differs from the archived package")
    pending = []
    if len({r["q_id"] for r in edits}) != len(edits):
        raise ValueError("Duplicate IDs in node review")
    for e in edits:
        row = current[e["q_id"]]
        if row["stem_text"] != by_no[str(e["original_number"])]["question_text"] or not e["reason"].strip():
            raise ValueError("Review does not identify the archived question")
        if row["manual_node_id"] == e["manual_node_id"]:
            continue
        if row["manual_node_id"] != e["previous_node_id"]:
            raise ValueError("A concurrent editor changed the node for " + e["q_id"])
        pending.append(e)
    if pending:
        cols = ("q_id", "previous_node_id", "manual_node_id", "node_title")
        vals = ",".join("(" + ",".join(quote(e[k]) for k in cols) + ")" for e in pending)
        sql = (
            "WITH reviewed(id,old_node,new_node,title) AS (VALUES " + vals + "),"
            " eligible AS MATERIALIZED (SELECT q.q_id FROM reviewed r JOIN question_bank q"
            " ON q.q_id=r.id AND q.manual_node_id=r.old_node JOIN manual_nodes n"
            " ON n.node_id=r.new_node AND n.title=r.title AND n.stage='senior' AND n.subject_key='geo'"
            " AND n.node_level=3 WHERE q.stage='senior' AND q.subject_key='geo' AND q.source_file_name="
            + quote(source) + ") UPDATE question_bank SET manual_node_id=(SELECT new_node FROM reviewed"
            " WHERE id=question_bank.q_id) WHERE q_id IN (SELECT q_id FROM eligible)"
            " AND (SELECT COUNT(*) FROM eligible)=" + str(len(pending)) + " RETURNING q_id"
        )
        if {r["q_id"] for r in batch.query(sql)} != {e["q_id"] for e in pending}:
            raise ValueError("The live catalog or a reviewed record changed")
    rows = batch.query(select)
    by_id = {r["q_id"]: r["manual_node_id"] for r in rows}
    if not all(by_id[e["q_id"]] == e["manual_node_id"] for e in edits):
        raise ValueError("D1 node readback differs from approved edits")
    by_stem = {r["stem_text"]: r for r in rows}
    for item in package:
        item["manual_node_id"] = by_stem[item["question_text"]]["manual_node_id"]
    report = {
        "paper_title": paper["source"], "source_file_name": source,
        "questions": [{"original_number": q["original_number"], "q_id": by_stem[q["question_text"]]["q_id"],
                       "topic_hint": q.get("topic_hint", ""), "manual_node_id": q["manual_node_id"]} for q in package],
    }
    # Node reviews are metadata. Keep each generated explanation package immutable.
    report_file = output / paper["paper_id"] / ("节点复核-" + batch.fingerprint(report)[:16] + ".json")
    if not report_file.exists():
        batch.dump(report_file, report)
    print(paper["source"], "已校正", len(pending), "已核验", len(rows))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("corrections", type=Path)
    parser.add_argument("--output", type=Path, default=batch.DEFAULT_OUTPUT)
    args = parser.parse_args()
    apply(args.manifest.resolve(), args.corrections.resolve(), args.output.resolve())

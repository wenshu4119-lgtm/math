"""Backfill source filename and R2 object naming for a previously verified geography package."""
import argparse
import hashlib
import json
import re
import tempfile
from pathlib import Path
from urllib.parse import urlparse

import geo_bulk_pipeline as batch
from question_asset_names import question_image_key


def sql(text):
    if "\n" in str(text) or "\r" in str(text):
        return "CAST(X'" + str(text).encode("utf8").hex() + "' AS TEXT)"
    return "'" + str(text).replace("'", "''") + "'"


def align(package, original_filename, figure_paths, state, apply):
    registry = state / "explanation-cutover.json"
    if apply and registry.is_file() and str(package.resolve()) in batch.read(registry).get("protected_archives", {}):
        raise ValueError("该历史解析包已封存，不能改写")
    rows = batch.read(package)
    urls = set()
    for row in rows:
        if row.get("image_url"):
            urls.add(row["image_url"])
        urls.update(re.findall(r"!\[参考作图\]\((https://[^\s()]+)\)", row["answer"]))
    by_digest = {}
    for folder in figure_paths:
        for file in folder.glob("*.webp"):
            by_digest.setdefault(batch.digest(file.read_bytes()), file)
    aliases = {}
    uploads = {}
    for url in sorted(urls):
        if not url.startswith(batch.ORIGIN + "/"):
            raise ValueError("Unexpected figure origin")
        if re.fullmatch(r"/q_images/img_[\da-f]{12}\.webp", urlparse(url).path):
            aliases[url] = url
            continue
        token = Path(urlparse(url).path).stem.rsplit("-", 1)[-1]
        if not re.fullmatch(r"[\da-f]{8}|[\da-f]{64}", token):
            raise ValueError("Unrecognized figure key: " + url)
        matches = [(digest, f) for digest, f in by_digest.items() if digest.startswith(token)]
        if len(matches) != 1:
            raise ValueError("Cannot identify unique archived figure: " + url)
        digest, file = matches[0]
        aliases[url] = batch.ORIGIN + "/" + question_image_key(file.read_bytes())
        uploads[url] = (digest, file)
    ids = []
    for row in rows:
        title = row.get("paper_title") or row["source"]
        key = json.dumps([title, str(row["original_number"])], ensure_ascii=False, separators=(",", ":")).encode()
        ids.append(row.get("existing_q_id") or "qb_geo_" + hashlib.sha256(key).hexdigest()[:32])
    if len(set(ids)) != len(rows):
        raise ValueError("Duplicate IDs in archived package")
    name = Path(original_filename).name
    print(f"{name}：{len(rows)} 道已入库题，{len(uploads)} 个旧图片键", flush=True)
    if not apply:
        return
    where = "stage='senior' AND subject_key='geo' AND q_id IN (" + ",".join(map(sql, ids)) + ")"
    query = "SELECT q_id,source_file_name,manual_node_id,stem_text,analysis_text,image_url,answer_text FROM question_bank WHERE " + where
    before = {r["q_id"]: r for r in batch.query(query)}
    statements = []
    expected = {}
    for row, qid in zip(rows, ids):
        record = before[qid]
        title = row.get("paper_title") or row["source"]
        if record["source_file_name"] not in (title, name) or record["stem_text"] != row["question_text"] or record["analysis_text"] != row["explanation"]:
            raise ValueError("Archive differs from live question " + qid)
        old_image = row.get("image_url") or ""
        image = aliases.get(old_image, old_image)
        answer = row["answer"]
        for previous, current in aliases.items():
            answer = answer.replace("![参考作图](" + previous + ")", "![参考作图](" + current + ")")
        if record["image_url"] not in (old_image, image) or record["answer_text"] not in (row["answer"], answer):
            raise ValueError("Question figure or answer changed " + qid)
        desired = dict(record, source_file_name=name, image_url=image, answer_text=answer)
        expected[qid] = desired
        if desired != record:
            identity = "q_id=" + sql(qid) + " AND stage='senior' AND subject_key='geo'"
            keys = ("source_file_name", "image_url", "answer_text")
            changes = ", ".join(k + "=" + sql(desired[k]) for k in keys)
            guard = " AND ".join(k + "=" + sql(record[k]) for k in keys)
            statements.append(f"UPDATE question_bank SET {changes} WHERE {identity} AND {guard};")
            asserted = " AND ".join(k + "=" + sql(desired[k]) for k in keys)
            statements.append(f"SELECT json(CASE WHEN EXISTS (SELECT 1 FROM question_bank WHERE {identity} AND {asserted}) THEN 'true' ELSE 'concurrent change' END);")
        row.update(source=name, paper_title=title, image_url=image, answer=answer)
    for previous, (digest, file) in uploads.items():
        with batch.public_request(previous, "GET") as remote:
            if batch.digest(remote.read()) != digest:
                raise ValueError("Original public image differs from the archive")
        target = state / "figures" / (digest + ".webp")
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            target.write_bytes(file.read_bytes())
        if batch.publish(target) != aliases[previous]:
            raise ValueError("Unexpected public image key")
    if statements:
        with tempfile.TemporaryDirectory(dir=state) as work:
            script = Path(work) / "align.sql"
            script.write_text("\n".join(statements), encoding="utf8")
            batch.wrangler("d1", "execute", "mingshi-planning-db", "--remote", "--yes", "--file", str(script), "--json")
    if {r["q_id"]: r for r in batch.query(query)} != expected:
        raise RuntimeError("D1 metadata readback mismatch")
    batch.dump(package, rows)
    print("文件名和全部图片链接已逐题从 D1 回读", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path)
    parser.add_argument("original_filename")
    parser.add_argument("--figures", type=Path, action="append", default=[])
    parser.add_argument("--state", type=Path, default=batch.DEFAULT_STATE)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    align(args.package, args.original_filename, [args.state / "figures", *args.figures], args.state, args.apply)

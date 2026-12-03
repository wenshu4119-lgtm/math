"""Publish independently verified source manifests without creating duplicate papers.

This module only changes source preparations. It does not connect to a production database.
"""
import argparse
import contextlib
import copy
import difflib
import hashlib
import json
import os
import re
import tempfile
import time
import unicodedata
from pathlib import Path

import geo_bulk_pipeline as bulk


def normal(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", str(value))).casefold()


def local_key(manifest):
    return normal(Path(manifest.get("original_input_path") or manifest["source_file"]).name)


def verified_exclusion(work, slug, source_hash):
    path = Path(work) / "source-audit" / "exclusions" / (slug + ".json")
    if not path.is_file():
        return None
    entry = bulk.read(path)
    if (entry.get("paper_id") == slug and entry.get("source_sha256") == source_hash
            and entry.get("status") == "excluded" and entry.get("reason_code") == "not_gaokao"
            and entry.get("verified_scope") and entry.get("evidence")):
        return entry
    return None


def verified_paper_alias(work, slug, source_hash, root):
    """Return a manually matched full-paper alias if both verified originals still agree."""
    work = Path(work)
    path = work / 'source-audit' / 'aliases' / (slug + '.json')
    if not path.is_file():
        return None
    alias = bulk.read(path)
    owner = alias.get('canonical_paper_id', '')
    if (alias.get('paper_id') != slug or alias.get('source_sha256') != source_hash
            or alias.get('reason_code') != 'duplicate_complete_paper' or owner == slug
            or not re.fullmatch(r'[\w-]+', owner) or not alias.get('evidence')):
        return None
    canonical_file = Path(root) / owner / 'manifest.json'
    if not canonical_file.is_file():
        return None
    canonical = bulk.read(canonical_file)
    if canonical.get('paper_id') != owner or canonical.get('verified') is not True or canonical.get('omissions'):
        return None
    identities = bulk.read(work / 'source-byte-identities.json')['by_name']
    canonical_name = Path(canonical.get('original_input_path') or canonical['source_file']).name
    if identities.get(canonical_name, {}).get('sha256') != alias.get('canonical_sha256'):
        return None
    covered = {str(q['original_number']) for q in canonical['questions']}
    if not covered or set(map(str, alias.get('matched_numbers', []))) != covered:
        return None
    return alias


def normalized_assets(manifest, directory):
    clean = copy.deepcopy(manifest)
    for key in clean["official_keys"]:
        if not key["ref"].startswith(("https://", "http://")):
            key["ref"] = str((directory / key["ref"]).resolve())
    for item in clean["questions"]:
        for field in ("figure_files", "answer_figure_files"):
            if field in item:
                item[field] = [str((directory / f).resolve()) for f in item[field]]
    return clean


def same_answer(a, b):
    def task(q):
        text = q["question_text"].split("【题干】")[-1]
        text = re.sub(r"^\s*第.{1,9}?题\s*", "", text)
        return re.sub(r"[\W_]", "", normal(text))
    left, right = task(a), task(b)
    if left and right and difflib.SequenceMatcher(None, left, right, autojunk=False).ratio() < .48:
        return False
    if bool(a["options"]) != bool(b["options"]):
        return False
    if a["options"]:
        opt = lambda value: normal(re.sub(r"^\s*[A-H]\s*[.．、:]\s*", "", value, flags=re.I)).replace("$", "")
        choice = lambda value: sorted(set(re.findall("[A-H]", value.upper())))
        return list(map(opt, a["options"])) == list(map(opt, b["options"])) and choice(a["answer"]) == choice(b["answer"])
    return normal(a["answer"]) == normal(b["answer"])


@contextlib.contextmanager
def admission_lock(root):
    with (root / ".source-admission.lock").open("a+b") as f:
        if not f.tell():
            f.write(b"0")
            f.flush()
        f.seek(0)
        if os.name == "nt":
            import msvcrt
            until = time.monotonic() + 60
            while True:
                try:
                    msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
                    break
                except OSError:
                    if time.monotonic() > until:
                        raise
                    time.sleep(.1)
        else:
            import fcntl
            fcntl.flock(f.fileno(), fcntl.LOCK_EX)
        yield


def install(path, manifest):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf8", delete=False, dir=path.parent, suffix=".json.tmp") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
        tmp = Path(f.name)
    try:
        bulk.paper_manifest(tmp)
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def admit(candidate, root=None, identity_file=None):
    candidate = Path(candidate).resolve()
    root = Path(root or candidate.parent.parent).resolve()
    if candidate.parent.parent != root or candidate.name == "manifest.json":
        raise ValueError("Pass a verified staging file in its paper's source directory")
    new = normalized_assets(bulk.paper_manifest(candidate), candidate.parent)
    table = {}
    identity_by_name = {}
    if identity_file:
        identity_by_name = {normal(name): item for name, item in bulk.read(Path(identity_file))["by_name"].items()}
        table = {name: item["sha256"] for name, item in identity_by_name.items()}

    def raw_hash(m):
        name = local_key(m)
        if name in table:
            return table[name]
        with Path(m.get("original_input_path") or m["source_file"]).open("rb") as blob:
            return hashlib.file_digest(blob, "sha256").hexdigest()

    new_hash = raw_hash(new)
    claimed = new.get("source_sha256")
    if claimed and str(claimed).lower() != new_hash:
        raise ValueError("原件校验值与经核实的Drive镜像不一致")
    if new.get("original_input_path"):
        with Path(new["source_file"]).open("rb") as clone:
            if hashlib.file_digest(clone, "sha256").hexdigest() != new_hash:
                raise ValueError("正名后的副本与原件内容不一致")
    note = candidate.parent / "source-resolution.json"

    def result(status, owner, **extra):
        report = dict(status=status, canonical_paper_id=owner, candidate_id=new["paper_id"],
                      original_filename=local_key(new), original_sha256=new_hash, **extra)
        bulk.dump(note, report)
        return report

    with admission_lock(root):
        identity = identity_by_name.get(local_key(new), {})
        if identity_file and identity.get("source_slug"):
            exclusion = verified_exclusion(Path(identity_file).parent, identity["source_slug"], new_hash)
            if exclusion:
                return result("excluded", None, reason=exclusion["verified_scope"], reason_code=exclusion["reason_code"])
            alias = verified_paper_alias(Path(identity_file).parent, identity['source_slug'], new_hash, root)
            if alias:
                return result('duplicate', alias['canonical_paper_id'], admitted=0,
                              reason=alias['verified_scope'], reason_code=alias['reason_code'])
        hits = []
        for existing in root.glob("*/manifest.json"):
            old = bulk.read(existing)
            old_name = local_key(old)
            old_hash = raw_hash(old)
            if old["paper_id"] == new["paper_id"] and old_hash != new_hash:
                return result("conflict", old["paper_id"], reason="同一清单标识被两个不同原件使用")
            if old_name == local_key(new) and old_hash != new_hash:
                return result("conflict", old["paper_id"], reason="同名原件的SHA-256不同")
            if old_hash == new_hash:
                hits.append((existing, old))
            elif old["source"] == new["source"]:
                return result("conflict", old["paper_id"], reason="相同正式卷名对应不同原件，须核对是否为同场副本")
        if not hits:
            path = candidate.parent / "manifest.json"
            if new["paper_id"] != path.parent.name:
                return result("conflict", None, reason="清单标识与来源目录不符")
            install(path, new)
            return result("published", new["paper_id"], admitted=len(new["questions"]))
        if len(hits) != 1:
            return result("conflict", None, reason="同一原件已有多个生产清单", existing=[m["paper_id"] for _, m in hits])
        path, old = hits[0]
        owner = old["paper_id"]
        numbers = {normal(n): str(n) for n in old["expected_numbers"]}
        if set(map(normal, new["expected_numbers"])) != set(numbers):
            return result("conflict", owner, reason="同一原卷的应有原题号不一致，须核实分组或选做题号")
        before = {normal(q["original_number"]): q for q in old["questions"]}
        incoming = {normal(q["original_number"]): q for q in new["questions"]}
        conflicts = [numbers[n] for n in before.keys() & incoming.keys() if not same_answer(before[n], incoming[n])]
        if conflicts:
            return result("conflict", owner, reason="相同题号的设问、选项顺序或官方答案不一致，待复核", numbers=sorted(conflicts))
        extra = [n for n in numbers if n not in before and n in incoming]
        if not extra:
            return result("duplicate", owner, admitted=0)
        old = normalized_assets(old, path.parent)
        by_no = {normal(q["original_number"]): q for q in old["questions"]}
        refs = {(v["issuer"], v["title"], v["ref"]): i for i, v in enumerate(old["official_keys"])}
        for n in extra:
            q = copy.deepcopy(incoming[n])
            key = new["official_keys"][q["key_index"]]
            ref = (key["issuer"], key["title"], key["ref"])
            if ref not in refs:
                refs[ref] = len(old["official_keys"])
                old["official_keys"].append(key)
            q.update(original_number=numbers[n], key_index=refs[ref])
            by_no[n] = q
        old["questions"] = [by_no[n] for n in numbers if n in by_no]
        omitted = {normal(q["original_number"]):q for q in (new["omissions"] + old["omissions"])}
        old["omissions"] = [dict(omitted[n], original_number=numbers[n]) for n in numbers if n not in by_no]
        old.setdefault("source_evidence_merges", []).append(dict(candidate=new["paper_id"], added=[numbers[n] for n in extra]))
        install(path, old)
        return result("merged", owner, admitted=len(extra), total=len(old["questions"]))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("candidate", type=Path)
    p.add_argument("--identities", type=Path, required=True)
    args = p.parse_args()
    print(json.dumps(admit(args.candidate, identity_file=args.identities), ensure_ascii=False))

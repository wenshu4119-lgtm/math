"""Generate one explanation per model call and import verified geography papers one at a time."""

import argparse
import concurrent.futures
import contextlib
import hashlib
import http.client
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from PIL import Image, ImageOps

import geo_node_coverage as coverage_tools
from geo_handoff import DEFAULT_HANDOFF, latest_import, write_handoff
import geo_workers_ai
from question_asset_names import question_image_key

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_STATE = ROOT / ".ingest_state" / "geo-bulk"
DEFAULT_INPUT = ROOT / "tmp" / "geo-bulk" / "sources"
DEFAULT_OUTPUT = ROOT / "output" / "exam-json" / "高中地理历年整卷"
BUCKET = "mingshi-exam-public-images"
ORIGIN = "https://pub-10f909c71d3246ce98cefdd7b72bd2b9.r2.dev"
TRIAL_SOURCE = "2025年普通高等学校招生全国统一考试文科综合能力测试（全国卷·地理部分）"
LEGACY_HEADINGS = [
    "区域定位与空间尺度",
    "图文信息解码",
    "地理过程与因果链推演",
    "选项逐一诊断与陷阱拆解",
    "人教版高中地理教材溯源",
    "高考名师延展与思维升华",
]
RELATED_KNOWLEDGE = "相关知识点"
HEADINGS = [*LEGACY_HEADINGS, RELATED_KNOWLEDGE]
PROMPT_VERSION = 3
BOOK_MODULE = re.compile(
    r"(?:选择性必修|必修)[\s（(《“]*(?:第\s*)?[一二三123ⅠⅡⅢ]"
    r"|选择性必修\s*[《“](?:自然地理基础|区域发展|资源[、，,]?环境与国家安全)"
)


def generation_version(state, paper_id, number):
    """The cutover registry only names questions already generated or in flight."""
    registry = state / "explanation-cutover.json"
    cutoff = None
    if registry.is_file():
        policy = read(registry)
        old = policy["legacy_numbers"].get(paper_id, [])
        if str(number) in old:
            return 2
        cutoff = datetime.fromisoformat(policy["effective_at"]).timestamp()
    # Existing installations can migrate without rebuilding an old receipt.
    folder = state / "papers" / paper_id / str(number)
    for path in folder.glob("*.json"):
        receipt = read(path)
        if (receipt.get("engine") in ("codex exec", "workers-ai", "codex collaboration")
                and receipt.get("signature", receipt.get("input_sha256"))
                and receipt.get("text") and receipt.get("explanation_version", 2) == 2
                and (cutoff is None or path.stat().st_mtime <= cutoff)):
            return 2
    return PROMPT_VERSION


def previously_imported_numbers(state, paper_id):
    """Read the ledger without opening an old package for writing or regeneration."""
    ledger = state / "progress.sqlite"
    if not ledger.is_file():
        return set()
    with contextlib.closing(sqlite3.connect(ledger.as_uri() + "?mode=ro", uri=True)) as db:
        if not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='coverage'").fetchone():
            return set()
        row = db.execute("SELECT numbers FROM coverage WHERE paper_id=?", (paper_id,)).fetchone()
    return set(map(str, json.loads(row[0]))) if row else set()


def section_titles(q, version):
    if version not in (2, 3):
        raise SourceError(f"未知解析版本 {version}")
    titles = list(HEADINGS if version == 3 else LEGACY_HEADINGS)
    if not q["options"]:
        titles[3] = "评分细则拆解与踩点诊断"
    return titles
SUBPART = re.compile(r"[（(](\d{1,2})[）)]")
CHOICE = re.compile(r"^([A-H])(?:[.、．:：]|\s)")
NOTE = re.compile(
    r"答案(?:核对|校对|复核|核验)(?:依据|来源)|内部(?:质检|核对|校对|复核|审核)(?:说明|备注)|待补图|待补答案"
)
LIMIT = re.compile(
    r"insufficient_quota|usage_limit_reached|you.ve hit your usage limit|insufficient credits|please log in|not logged in|authentication token has expired|authentication_token_expired",
    re.IGNORECASE,
)


class SourceError(ValueError):
    pass


class ModelUnavailable(RuntimeError):
    pass


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def dump(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", delete=False, dir=path.parent) as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    Path(f.name).replace(path)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(obj):
    return digest(json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode())


def check(condition, message):
    if not condition:
        raise SourceError(message)


def paper_manifest(path):
    m = read(path)
    check(m.get("schema_version") == 1 and m.get("verified") is True, "底稿尚未经核验")
    check(
        isinstance(m.get("paper_id"), str) and re.fullmatch(r"[\w-]+", m["paper_id"]),
        "须有可用于目录名的 paper_id",
    )
    check(
        isinstance(m.get("source"), str) and 0 < len(m["source"].strip()) <= 120,
        "缺少完整卷名或超出 D1 卷名字段上限",
    )
    check(type(m.get("year")) is int, "须明确年份")
    check(isinstance(m.get("source_file"), str) and (path.parent / m["source_file"]).is_file(), "缺少本地原卷")
    keys = m.get("official_keys") or []
    questions = m.get("questions", [])
    check(keys or not questions, "缺少经核验的官方答案资料")
    for k in keys:
        check(
            all(isinstance(k.get(s), str) and k[s].strip() for s in ("issuer", "title", "ref")),
            "缺少官方答案的发布者、标题或证据位置",
        )
        check(k["ref"].startswith("https://") or (path.parent / k["ref"]).is_file(), "找不到官方答案证据文件")
    expected = [str(n) for n in m.get("expected_numbers", [])]
    actual = []
    for q in questions:
        no = str(q["original_number"])
        actual.append(no)
        check(re.fullmatch(r"[\w][\w.()（）-]*", no) and not no.endswith("."), f"异常题号 {no}")
        check(
            type(q.get("key_index")) is int
            and 0 <= q["key_index"] < len(keys)
            and str(q.get("answer_ref") or "").strip(),
            f"第{no}题没有可定位的官方答案",
        )
        check(
            isinstance(q.get("answer"), str) and q["answer"].strip() and not NOTE.search(q["answer"]),
            f"第{no}题缺少有效答案",
        )
        stem = q.get("question_text")
        check(
            isinstance(stem, str) and stem.strip() and not re.search(r"【(?:解析|答案|详解)】", stem),
            f"第{no}题题干无效或含答案",
        )
        shared = q.get("shared_material")
        check(isinstance(shared, str) and shared in stem, f"第{no}题缺少完整共享材料")
        if q.get("prompt"):
            check(q["prompt"] in stem, f"第{no}题设问不完整")
        figures = q.get("figure_files")
        check(
            isinstance(figures, list) and type(q.get("has_image")) is bool and bool(figures) == q["has_image"],
            f"第{no}题图源声明不一致",
        )
        answer_figures = q.get("answer_figure_files", [])
        check(isinstance(answer_figures, list), f"第{no}题参考作图清单须为数组")
        for file in [*figures, *answer_figures]:
            check(isinstance(file, str) and (path.parent / file).is_file(), f"第{no}题缺少原图 {file}")
        options = q.get("options")
        check(isinstance(options, list) and isinstance(q.get("question_type"), str), f"第{no}题题型或选项无效")
        declared_type = q["question_type"].strip()
        is_comprehensive = any(t in declared_type for t in ("综合", "解答", "非选择", "材料题"))
        if not is_comprehensive and (options or re.search(r"单选|双选|多选|选择", declared_type)):
            labels = [CHOICE.match(o.strip()) if isinstance(o, str) else None for o in options]
            check(
                2 <= len(options) <= 8
                and all(labels)
                and [s.group(1) for s in labels] == list("ABCDEFGH"[: len(options)]),
                f"第{no}题选项缺失或顺序错误",
            )
            check(
                all(o.strip()[label.end() :].strip() for o, label in zip(options, labels)),
                f"第{no}题存在空白选项内容",
            )
            answer = q["answer"].strip().upper()
            check(
                re.fullmatch(r"[A-H](?:[A-H、,，\s]*[A-H])?", answer)
                and set(re.findall(r"[A-H]", answer)) <= set("ABCDEFGH"[: len(options)]),
                f"第{no}题选择答案无效",
            )
        else:
            check(not options, f"第{no}题题型与选择项不符")
            required = set(SUBPART.findall(q.get("prompt") or stem.split("【题干】")[-1]))
            check(required <= set(SUBPART.findall(q["answer"])), f"第{no}题官方答案未逐问配齐")
    omitted = m.get("omissions", [])
    for q in omitted:
        check(isinstance(q.get("reason"), str) and q["reason"].strip(), "跳过题目必须注明真实缺口")
    covered = actual + [str(q["original_number"]) for q in omitted]
    check(
        bool(expected) and len(expected) == len(set(expected)) and sorted(expected) == sorted(covered),
        "实收题号及剔除题号须精确覆盖原卷",
    )
    return m


def figure(path, files, state):
    if not files:
        return None
    frames = []
    for name in files:
        with Image.open(path.parent / name) as src:
            transposed = ImageOps.exif_transpose(src).convert("RGBA")
            white = Image.new("RGB", transposed.size, "white")
            white.paste(transposed, mask=transposed.getchannel("A"))
            frames.append(white)
    if len(frames) == 1:
        image = frames[0]
    else:
        gap = 12
        image = Image.new(
            "RGB",
            (max(im.width for im in frames), sum(im.height for im in frames) + gap * (len(frames) - 1)),
            "white",
        )
        y = 0
        for im in frames:
            image.paste(im, ((image.width - im.width) // 2, y))
            y += im.height + gap
    folder = state / "figures"
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=folder, suffix=".webp", delete=False) as f:
        tmp = Path(f.name)
    try:
        if len(files) == 1 and (path.parent / files[0]).suffix.lower() == ".webp":
            with Image.open(path.parent / files[0]) as src:
                check(src.format == "WEBP", "带 .webp 后缀的源图格式错误")
            shutil.copyfile(path.parent / files[0], tmp)
        else:
            image.save(tmp, "WEBP", lossless=True, method=6)
        key = digest(tmp.read_bytes())
        target = folder / (key + ".webp")
        tmp.replace(target)
        png = target.with_suffix(".png")
        if not png.exists():
            image.save(png)
        return target
    finally:
        tmp.unlink(missing_ok=True)


def explanation_error(text, q, version=None):
    # Read-only callers can validate old unversioned explanations. Generation
    # always supplies an explicit version, so a new six-section response fails.
    if version is None:
        has_knowledge = re.search(r"(?m)^[ \t]*(?:\*\*)?【相关知识点】(?:\*\*)?[ \t]*$", text)
        version = q.get("explanation_version", 3 if has_knowledge else 2)
    titles = section_titles(q, version)
    matches = list(re.finditer(r"(?m)^[ \t]*(?:\*\*)?【([^】\n]+)】(?:\*\*)?[ \t]*$", text))
    if [m.group(1) for m in matches] != titles:
        return f"须将 {len(titles)} 个指定模块标题按顺序各自单独成行"
    sections = [
        text[m.end() : matches[i + 1].start() if i + 1 < len(matches) else None].strip()
        for i, m in enumerate(matches)
    ]
    if text[: matches[0].start()].strip() or not all(sections):
        return "存在多余前言或空模块"
    order_error = coverage_tools.textbook_order_error(sections[4])
    if order_error:
        return order_error
    if version == 3:
        knowledge = sections[-1]
        if not BOOK_MODULE.search(knowledge):
            return "相关知识点须点明人教版高中地理的具体必修或选择性必修模块"
        without_book = BOOK_MODULE.sub("", knowledge)
        without_book = re.sub(r"人教版|高中地理|地理教材|核心考点|相关知识点|模块|册", "", without_book)
        if not without_book.strip(" \n\t：:，,；;。.【】《》*"):
            return "相关知识点只有册名，还须用本题的考点解释原理、规律或分析框架"
        compact = lambda s: re.sub(r"[\s*]", "", s)
        if compact(knowledge) in {compact(sections[4]), compact(sections[5])}:
            return "相关知识点须解释本题原理、规律或区位框架，不能照抄教材溯源或延展模块"
        order_error = coverage_tools.textbook_order_error(knowledge)
        if order_error:
            return order_error
    if not 800 <= len(text) <= 1200:
        return f"正文实际{len(text)}字符，要求800至1200"
    if NOTE.search(text) or re.search(r"(?:教材|课本)[^\n。]{0,28}第\s*\d+\s*页", text):
        return "含内部核对备注或无依据的教材页码"
    diag = sections[3]
    if q["options"]:
        if any(o.strip()[0] not in diag for o in q["options"]):
            return "选项诊断段没有逐一覆盖全部选项"
        conclusions = re.findall(
            r"(?:故选|正确答案(?:为|是)|应选(?:择)?)\s*([A-H](?:[、，,和及\s]*[A-H])*)", diag
        )
        expected = "".join(re.findall(r"[A-H]", q["answer"].upper()))
        if any(set(re.findall(r"[A-H]", c)) != set(expected) for c in conclusions):
            return "选项诊断结论与官方答案不一致"
    else:
        required = set(SUBPART.findall(q.get("prompt") or q["question_text"].split("【题干】")[-1]))
        if not required <= set(SUBPART.findall(diag)):
            return "评分细则模块没有按原小问号逐一给出踩点"
    return ""


class ModelCallError(RuntimeError):
    pass


def worker_revision(answer, reason, question):
    count=len(answer)
    seven = question.get("explanation_version", PROMPT_VERSION) == 3
    if count<800:
        target=f"上稿实测仅{count}字符，距1030还少约{1030-count}字符。保留原有正确推理并逐段实质扩写，成稿980–1080字符；切勿把原稿重写成更短的概述。"
    elif count>1200:
        target=f"上稿实测{count}字符，须删去重复语句约{count-1030}字符，保留所有证据、选项/评分要点与规定标题。"
    else:
        target=f"上稿实测{count}字符，成稿980–1080字符。"
    diagnosis=("为每个选项给出题目构成的条件、判断和干扰项错因。" if question["options"] else
               "逐小问补算证据、推理结果和常见失分方式；答案若涉及作图，解释图上对应的方向、符号或位置。")
    return ("\n【本轮审稿指令（不要输出）】"+target+"需修正："+reason+"。"
            "定位段补地区与空间尺度如何限制结论；读图/材料段写本题两条具体证据如何读、如何分别使用；"
            "因果段补两个彼此衔接的中间步骤及成立条件；"+diagnosis+
            "教材段写知识点具体落在哪一问；延展段设计一个本题条件变化，解释结论何处改变。"
            + ("末尾【相关知识点】写清册别、核心考点及其适用条件和机制，可联系相关考点或辨析易混概念。" if seven else "")
            + "每段须由本题素材支撑，不要填口号、模板、无凭数值或重复题干。请只输出修订后的完整正文。\n上一稿全文：\n"+answer)


def question_model_inputs(q):
    return {
        k: q.get(k)
        for k in (
            "original_number",
            "question_type",
            "question_text",
            "options",
            "answer",
            "figure_fact",
            "topic_hint",
        )
    }


def generate(q, fig, answer_fig, source, question_dir, model, abort, engine="codex"):
    question_dir.mkdir(parents=True, exist_ok=True)
    inputs=question_model_inputs(q)
    version = q.get("explanation_version", PROMPT_VERSION)
    ingredients=[version,source,inputs,fig.stem if fig else None,answer_fig.stem if answer_fig else None]
    input_hash=fingerprint(ingredients)
    collaboration=question_dir/("collaboration-"+input_hash+".json")
    if collaboration.is_file():
        review=read(collaboration)
        if (review.get("engine")=="codex collaboration" and review.get("input_sha256")==input_hash
            and review.get("agent") and review.get("call_ref")
            and review.get("text_sha256")==digest(review.get("text","").encode())
            and not explanation_error(review.get("text",""),q,version)):
            return review["text"]
    worker_model = model or geo_workers_ai.DEFAULT_MODEL
    model_key = {"engine":"workers-ai","model":worker_model} if engine=="workers-ai" else model
    signature = fingerprint([*ingredients, model_key])
    receipt = question_dir / (signature + ".json")
    # A verified response for these exact inputs remains valid when the active provider
    # changes. Treat legacy Codex receipts as reuse, never as a new Workers AI call.
    known = [(signature, "workers-ai" if engine=="workers-ai" else "codex exec")]
    if engine=="workers-ai":
        known.append((fingerprint([*ingredients,None]),"codex exec"))
    elif model is None:
        known.append((fingerprint([*ingredients,{"engine":"workers-ai","model":geo_workers_ai.DEFAULT_MODEL}]),"workers-ai"))
    for key,provider in known:
        previous=question_dir/(key+".json")
        if previous.is_file():
            cached=read(previous)
            if cached.get("signature")==key and cached.get("engine")==provider and not explanation_error(cached.get("text",""),q,version):
                return cached["text"]
    if version == 2:
        for saved in question_dir.glob("*.json"):
            item = read(saved)
            if item.get("engine") and item.get("text") and (item.get("signature") or item.get("input_sha256")):
                raise SourceError(f"第{q['original_number']}题已有封存旧稿，输入不一致，不能重新生成")
    titles = section_titles(q, version)
    rationale = (
        "逐一写出A、B等每个选项的判断及理由，末尾写故选及正确选项。"
        if q["options"]
        else "第四模块按原题（1）（2）等小问分别列出评分要点、证据和常见漏点，不能编造逐点分值。"
    )
    prompt = (
        "你是撰写高考地理讲评的教师。这是唯一一道原题，输入包含原题材料、正确答案和可能的原图。独立撰写面向学生的中文讲评，不用任何工具，不读取其他文件或既有解析。"
        f"整篇正文800至1200个Unicode字符，目标约1050，含标题与标点。以下{len(titles)}个标题依次独占一行："
        + " ".join("【" + s + "】" for s in titles)
        + "。区域定位尺度适当。区分读图的图例/量纲/箭头、可见证据和推断，无图题从文字解码。讲透机制和因果边界。"
        + rationale
        + "教材只列可靠的册次和主题，不猜页码；延展提供一道可操作的迁移或条件变换。避免同义重复和口号，不抄题干，不输出内部检查记录、来源、前言或字数报告。"
        + ("【相关知识点】作为最后一个独立模块。用人教版高中地理的具体册别（如必修第二册、选择性必修1）和本题核心考点起笔；"
           "根据新课标要求和实际设问，用材料中的事实说明原理的适用条件、过程和结果，或写出区域比较/产业区位分析的步骤和取舍。"
           "必要时串联一个能帮助迁移的考点，或辨清一对容易混用的概念，指出从哪条材料证据可以分开。"
           "不要堆叠术语、再报一遍答案或复述教材出处；不确定章序、节序和页码就不写。给该段预留篇幅，全篇仍需满足总字数。"
           if version == 3 else "")
        + "\n已核验输入：" + json.dumps(inputs, ensure_ascii=False)
    )
    if answer_fig:
        prompt += (
            "\n"
            + ("第二张附图" if fig else "唯一附图")
            + "是官方参考作图，讲解其判分特征；不能说学生在题面已看到答案图。"
        )
    revision = ""
    last_worker_draft=question_dir/"last-workers-draft.json"
    if engine=="workers-ai" and last_worker_draft.is_file():
        prior=read(last_worker_draft)
        if prior.get("signature")==signature and prior.get("text") and prior.get("reason"):
            revision=worker_revision(prior["text"],prior["reason"],q)
    for attempt in range(3):
        if abort.is_set():
            raise ModelUnavailable("本轮模型调用已中止")
        if engine=="workers-ai":
            started=time.time()
            worker_prompt = prompt + "教材溯源请用教材册名和已知主题。题源未给章序、节序或页码时，不自行补写编号；每段要提供原题独有的事实和具体推理。" + revision
            try:
                answer, trace=geo_workers_ai.chat(worker_model,worker_prompt,fig,answer_fig)
            except geo_workers_ai.TemporaryCapacityError as exc:
                if attempt < 2:
                    pause=max(exc.retry_after,5*(2**attempt))
                    print(f"  #{q['original_number']} Workers AI 临时容量繁忙，{pause}秒后重试",flush=True)
                    time.sleep(pause)
                    continue
                raise ModelCallError(f"第{q['original_number']}题 Workers AI 临时容量重试耗尽：{exc}") from exc
            except geo_workers_ai.QuotaOrAccessError as exc:
                abort.set()
                raise ModelUnavailable(str(exc)) from exc
            except (OSError, TimeoutError, RuntimeError) as exc:
                if attempt<2 and NETWORK_ERROR.search(str(exc)):
                    time.sleep(2**(attempt+1))
                    continue
                raise ModelCallError(f"第{q['original_number']}题 Workers AI 调用失败：{exc}") from exc
            reason=explanation_error(answer,q,version)
            if not reason:
                dump(receipt,{"signature":signature,"original_number":q["original_number"],"explanation_version":version,"engine":"workers-ai",
                          "started":started,"completed":time.time(),"text":answer,**trace})
                print(f"  #{q['original_number']} Workers AI 质检通过，{len(answer)}字符",flush=True)
                return answer
            dump(last_worker_draft,{"signature":signature,"started":started,"completed":time.time(),"attempt":attempt+1,
                      "engine":"workers-ai","reason":reason,"text":answer,"length":len(answer),**trace})
            revision=worker_revision(answer,reason,q)
            continue
        # Unique output paths prevent an earlier interrupted response being counted as a new successful call.
        with tempfile.TemporaryDirectory(prefix="call-", dir=question_dir) as raw:
            wd = Path(raw)
            output = wd / "response.txt"
            args = [
                "codex",
                "exec",
                "--ephemeral",
                "--skip-git-repo-check",
                "-C",
                str(wd),
                "--sandbox",
                "read-only",
                "-o",
                str(output),
            ]
            if model:
                args.extend(["--model", model])
            if fig:
                args.extend(["-i", str(fig.with_suffix(".png"))])
            if answer_fig:
                args.extend(["-i", str(answer_fig.with_suffix(".png"))])
            args.append("-")
            started = time.time()
            try:
                r = subprocess.run(
                    args,
                    input=(prompt + revision).encode("utf-8"),
                    capture_output=True,
                    timeout=480,
                    check=False,
                )
            except subprocess.TimeoutExpired as exc:
                if attempt < 2:
                    continue
                raise ModelCallError(f"第{q['original_number']}题模型超时") from exc
            log = (r.stderr + r.stdout).decode("utf-8", "replace")
            if r.returncode or not output.is_file():
                errors = [
                    l for l in log.splitlines() if re.search("error|failed|quota|limit", l, re.IGNORECASE)
                ]
                message = "\n".join(errors[-4:])[:900] or f"codex 退出码{r.returncode}"
                (question_dir / "last-model-error.txt").write_text(message, encoding="utf8")
                if LIMIT.search(log):
                    abort.set()
                    raise ModelUnavailable("模型限额或登录状态中止：" + message)
                if attempt < 2:
                    time.sleep(3 * (attempt + 1))
                    continue
                raise ModelCallError(message)
            answer = output.read_text(encoding="utf-8-sig").strip()
            reason = explanation_error(answer, q, version)
            if not reason:
                dump(
                    receipt,
                    {
                        "signature": signature,
                        "explanation_version": version,
                        "original_number": q["original_number"],
                        "engine": "codex exec",
                        "started": started,
                        "completed": time.time(),
                        "text": answer,
                    },
                )
                print(f"  #{q['original_number']} 质检通过，{len(answer)}字符", flush=True)
                return answer
            revision = f"\n上稿需要修改：{reason}。保留正确内容，重新输出完整的 {len(titles)} 个模块正文。\n" + answer
    raise ModelCallError(f"第{q['original_number']}题三次质检均未通过：{reason}")


def wrangler(*args, json_result=False):
    custom = os.environ.get("WRANGLER_JS")
    cli = (
        Path(custom)
        if custom
        else Path.home() / "Desktop/junior-learning-platform/node_modules/wrangler/bin/wrangler.js"
    )
    run = subprocess.run(
        ["node", str(cli), *args],
        cwd=ROOT,
        check=False,
        capture_output=True,
        encoding="utf-8",
        errors="replace",
        timeout=300,
    )
    if run.returncode:
        raise RuntimeError((run.stderr + "\n" + run.stdout)[-2500:])
    return json.loads(run.stdout) if json_result else run.stdout


def query_once(sql):
    result = wrangler(
        "d1", "execute", "mingshi-planning-db", "--remote", "--command", sql, "--json", json_result=True
    )[0]
    if not result["success"]:
        raise RuntimeError("D1 查询失败")
    return result["results"]


NETWORK_ERROR = re.compile(
    r"fetch failed|ETIMEDOUT|timed? ?out|ECONNRESET|network connection lost|502 bad gateway|503 service unavailable|504 gateway timeout|connection closed",
    re.I,
)


def query(sql):
    for attempt in range(3):
        try:
            return query_once(sql)
        except (RuntimeError, subprocess.TimeoutExpired) as exc:
            if attempt == 2 or not (
                isinstance(exc, subprocess.TimeoutExpired) or NETWORK_ERROR.search(str(exc))
            ):
                raise
            time.sleep(2 ** (attempt + 1))


def live_coverage(state, name="latest"):
    info = coverage_tools.snapshot(query(coverage_tools.SQL))
    file = coverage_tools.save(info, state, name)
    return info, file


def public_request(url, method):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; MRXU-Geo-Bulk/1.0)"}, method=method)
    for attempt in range(4):
        try:
            return urlopen(request, timeout=30)
        except HTTPError as exc:
            if (exc.code != 429 and exc.code < 500) or attempt == 3:
                raise
            exc.close()
        except (URLError, TimeoutError):
            if attempt == 3:
                raise
        time.sleep(2**attempt)


def publish(fig):
    key = question_image_key(fig.read_bytes())
    url = ORIGIN + "/" + key
    try:
        with public_request(url, "HEAD") as r:
            check(r.status == 200 and r.headers.get_content_type() == "image/webp", "R2原对象响应异常")
    except HTTPError as exc:
        if exc.code != 404:
            raise
        exc.close()
        wrangler(
            "r2",
            "object",
            "put",
            BUCKET + "/" + key,
            "--remote",
            "--file",
            str(fig),
            "--content-type",
            "image/webp",
            "--cache-control",
            "public, max-age=31536000, immutable",
        )
    # Confirm the public bytes rather than accepting the upload receipt alone.
    for attempt in range(4):
        try:
            with public_request(url, "GET") as r:
                check(
                    r.status == 200
                    and r.headers.get_content_type() == "image/webp"
                    and digest(r.read(fig.stat().st_size + 1)) == fig.stem,
                    "R2外链图片回读不符",
                )
            return url
        except HTTPError as exc:
            if exc.code != 404 or attempt == 3:
                raise
            exc.close()
        except (URLError, TimeoutError, ConnectionError, http.client.IncompleteRead):
            if attempt == 3:
                raise
        time.sleep(2**attempt)


def scoped_prefix(q):
    stem = q["question_text"].strip()
    marker = "【题干】"
    if marker in stem:
        before, after = stem.split(marker, 1)
        if not re.match(r"\s*第\s*" + re.escape(str(q["original_number"])) + r"\s*题", after):
            return before + marker + "第" + str(q["original_number"]) + "题　" + after
    return stem


def source_is_trial(m):
    if m["source"] == TRIAL_SOURCE:
        return True
    filename = Path(m["source_file"]).name
    return m["year"] == 2025 and filename == "2025年高考地理试卷（全国新课标卷）（空白卷）.docx"


def is_national_variant(paper):
    # Provincial papers also use “普通高等学校招生全国统一考试” in the formal title.
    # The actual variant is in the original blank paper's filename.
    filename = Path(paper["source_file"]).stem
    return bool(re.search(r"[（(](?:全国|新课标|新課標|大纲卷)", filename))


def import_paper(m, rows, output_root):
    folder = output_root / m["paper_id"]
    # A supplement gets its own file. Earlier JSON files remain immutable.
    package = folder / (m["paper_id"] + "-" + fingerprint(rows)[:16] + ".json")
    if not package.exists():
        dump(package, rows)
    else:
        check(read(package) == rows, "新包文件名与现有内容不符")
    flags = ["--geo-trial", "--file", str(package), "--dir", str(folder)]
    if m.get("omissions") or len(rows) < len(m["questions"]):
        flags.append("--geo-verified-subset")
    stable_ids = [
        r.get("existing_q_id")
        or "qb_geo_"
        + digest(
            json.dumps(
                [m["source"], str(r["original_number"])], separators=(",", ":"), ensure_ascii=False
            ).encode()
        )[:32]
        for r in m["questions"]
    ]
    expected = set(stable_ids)
    source_name = Path(m["source_file"]).name.replace("'", "''")
    read_sql = (
        "SELECT q_id, manual_node_id, question_type FROM question_bank WHERE stage='senior' AND subject_key='geo' AND source_file_name='"
        + source_name
        + "'"
    )
    for attempt in range(3):
        try:
            result = subprocess.run(
                ["node", str(ROOT / "import_gpt_json.mjs"), *flags],
                cwd=ROOT,
                check=False,
                capture_output=True,
                encoding="utf8",
                errors="replace",
                timeout=1200,
            )
            combined = result.stderr + "\n" + result.stdout
            if result.returncode:
                raise RuntimeError(combined[-4000:])
            if f"单套回读完成：共 {len(rows)} 道" not in result.stdout:
                raise RuntimeError("找不到导入器的逐题回读确认")
            break
        except (subprocess.TimeoutExpired, RuntimeError) as exc:
            if attempt == 2 or not (
                isinstance(exc, subprocess.TimeoutExpired) or NETWORK_ERROR.search(str(exc))
            ):
                raise
            time.sleep(2 ** (attempt + 1))
            # A lost HTTP response may follow a successful atomic D1 commit. Re-read stable IDs first.
            # The importer's idempotent path verifies existing records field-by-field on the retry.
            present = expected & {r["q_id"] for r in query(read_sql)}
            print(f"网络异常后已回读原卷稳定ID {len(present)}/{len(expected)}；按同一题号核验重试", flush=True)
            if not package.is_file():
                dump(package, rows)
    stored = query(read_sql)
    ids = {r["q_id"] for r in stored}
    check(
        expected <= ids and all(r["manual_node_id"] for r in stored if r["q_id"] in expected),
        "入库后独立D1题目/节点核对失败",
    )
    archive = folder / "已入库"
    archived = [archive / package.name, *archive.glob(package.stem + "_*.json")]
    check(not package.exists() and any(f.is_file() and read(f) == rows for f in archived),
          "D1 已回读，但未核到内容一致的已入库归档")
    node_by_id = {record["q_id"]: record["manual_node_id"] for record in stored}
    report = {
        "paper_title": m["source"],
        "source_file_name": Path(m["source_file"]).name,
        "questions": [
            {"original_number": row["original_number"], "q_id": qid,
             "topic_hint": row.get("topic_hint", ""), "manual_node_id": node_by_id[qid]}
            for row, qid in zip(m["questions"], stable_ids, strict=True)
        ],
    }
    dump(folder / ("节点回读-" + fingerprint(report)[:16] + ".json"), report)
    return query(
        "SELECT count(*) AS n FROM question_bank WHERE stage='senior' AND subject_key='geo' AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')"
    )[0]["n"]


def prepare_paper(m, path, args):
    work = args.state / "papers" / m["paper_id"]
    old = previously_imported_numbers(args.state.resolve(), m["paper_id"])
    questions = [
        dict(q, explanation_version=generation_version(args.state, m["paper_id"], q["original_number"]))
        for q in m["questions"] if str(q["original_number"]) not in old
    ]
    if not questions:
        raise SourceError("这套试卷所列题号已入库；请核对进度记录，无需重新生成解析")
    dump(
        work / ("source-verification-" + fingerprint([[q["original_number"], q["explanation_version"]] for q in questions])[:16] + ".json"),
        {
            "manifest": str(path),
            "source": m["source"],
            "source_file": m["source_file"],
            "official_keys": m["official_keys"],
            "expected_numbers": m["expected_numbers"],
            "omissions": m.get("omissions", []),
            "references": [
                {"number": q["original_number"], "key_index": q["key_index"], "answer_ref": q["answer_ref"]}
                for q in m["questions"]
            ],
        },
    )
    fig_by_refs, figs, answer_figs = {}, [], []
    for q in questions:
        for files, result in [(q["figure_files"], figs), (q.get("answer_figure_files", []), answer_figs)]:
            refs = tuple(files)
            if refs not in fig_by_refs:
                fig_by_refs[refs] = figure(path, refs, args.state)
            result.append(fig_by_refs[refs])
    abort = threading.Event()
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        futures = [
            pool.submit(
                generate, q, fig, answer_fig, m["source"], work / str(q["original_number"]), args.model, abort, getattr(args,"engine","codex")
            )
            for q, fig, answer_fig in zip(questions, figs, answer_figs)
        ]
        try:
            explanations = [f.result() for f in futures]
        except (ModelUnavailable, KeyboardInterrupt):
            abort.set()
            for f in futures:
                f.cancel()
            raise
    if args.mode == "generate":
        return None
    # A source reviewer may add a confirmed node while this paper's model calls run.
    # Accept only the node, and only for the same question, choices and official answer.
    latest = read(path) if path.is_file() else {}
    if latest.get("verified") is True and latest.get("paper_id") == m["paper_id"]:
        reviewed = {str(q["original_number"]): q for q in latest["questions"]}
        for q in questions:
            current = reviewed.get(str(q["original_number"]))
            if (current and current.get("manual_node_id") and
                    all(current.get(k) == q.get(k) for k in ("question_text", "options", "answer"))):
                q["manual_node_id"] = current["manual_node_id"]
    images = [fig for fig in dict.fromkeys([*figs, *answer_figs]) if fig]
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(3, max(1, args.jobs))) as uploads:
        urls = dict(zip(images, uploads.map(publish, images), strict=True))
    rows = []
    for q, fig, answer_fig, text in zip(questions, figs, answer_figs, explanations):
        row = {
            k: q[k]
            for k in (
                "original_number",
                "question_type",
                "options",
                "answer",
                "manual_node_id",
                "topic_hint",
                "difficulty",
                "existing_q_id",
                "existing_text_hash",
                "explanation_version",
            )
            if k in q
        }
        row.update(
            subject="高中地理",
            stage="高中",
            year=m["year"],
            source=Path(m["source_file"]).name,
            paper_title=m["source"],
            question_text=scoped_prefix(q),
            explanation=text,
            has_image=bool(fig),
            image_url=urls.get(fig, ""),
        )
        if answer_fig:
            row["answer"] = row["answer"].rstrip() + "\n![参考作图](" + urls[answer_fig] + ")"
        rows.append(row)
    return import_paper(m, rows, args.output)


@contextlib.contextmanager
def writer_lock(state):
    file = (state / "writer.lock").open("a+b")
    try:
        file.seek(0, 2)
        if file.tell() == 0:
            file.write(b"1")
            file.flush()
        file.seek(0)
        if os.name == "nt":
            import msvcrt

            msvcrt.locking(file.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl

            fcntl.flock(file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield
    finally:
        file.close()


def already_processed(db, m):
    old = db.execute("SELECT * FROM papers WHERE id=? OR source=?", (m["paper_id"], m["source"])).fetchone()
    if old is None:
        return False
    check(old["source"] == m["source"], "同一清单ID指向不同试卷")
    if old["full"]:
        return True
    coverage = db.execute("SELECT numbers, expected FROM coverage WHERE paper_id=?", (old["id"],)).fetchone()
    incoming = {str(q["original_number"]) for q in m["questions"]}
    if coverage is None:
        return len(incoming) <= old["count"]
    check(
        set(json.loads(coverage["expected"])) == set(map(str, m["expected_numbers"])),
        "原卷应有题号发生变化，须重新核对",
    )
    previous = set(json.loads(coverage["numbers"]))
    check(previous <= incoming, "新清单遗漏已入库的题号")
    return previous == incoming


def record_audit(db, path, status, details):
    with db:
        db.execute(
            "INSERT OR REPLACE INTO source_audits VALUES(?,?,?,?)",
            (str(path.resolve()), status, json.dumps(details, ensure_ascii=False), time.time()),
        )


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode", choices=("check", "generate", "run", "status", "coverage"))
    p.add_argument("manifests", nargs="*", type=Path)
    p.add_argument("--sources", type=Path, default=DEFAULT_INPUT)
    p.add_argument("--state", type=Path, default=DEFAULT_STATE)
    p.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    p.add_argument("--handoff", type=Path, help="交接记录路径，默认仅为生产队列启用")
    p.add_argument("--jobs", type=int, default=4)
    p.add_argument("--model", default=None)
    p.add_argument("--engine",choices=("codex","workers-ai"),default="codex")
    args = p.parse_intermixed_args(argv)
    if args.jobs < 1:
        p.error("--jobs 不能小于1")
    args.state = args.state.resolve()
    args.output = args.output.resolve()
    if args.handoff is None and args.mode == "run" and args.state == DEFAULT_STATE.resolve():
        args.handoff = DEFAULT_HANDOFF
    args.state.mkdir(parents=True, exist_ok=True)
    with contextlib.closing(sqlite3.connect(args.state / "progress.sqlite")) as db:
        db.row_factory = sqlite3.Row
        db.execute(
            "CREATE TABLE IF NOT EXISTS papers(id TEXT PRIMARY KEY, source TEXT NOT NULL UNIQUE, full INTEGER NOT NULL, count INTEGER NOT NULL, omitted INTEGER NOT NULL, geo_total INTEGER NOT NULL, completed REAL NOT NULL)"
        )
        db.execute(
            "CREATE TABLE IF NOT EXISTS milestones(threshold INTEGER PRIMARY KEY, titles TEXT NOT NULL, geo_total INTEGER NOT NULL, stamp REAL NOT NULL)"
        )
        db.execute(
            "CREATE TABLE IF NOT EXISTS source_audits(path TEXT PRIMARY KEY, state TEXT NOT NULL, details TEXT NOT NULL, checked REAL NOT NULL)"
        )
        db.execute(
            "CREATE TABLE IF NOT EXISTS coverage(paper_id TEXT PRIMARY KEY, numbers TEXT NOT NULL, expected TEXT NOT NULL)"
        )
        db.execute(
            "CREATE TABLE IF NOT EXISTS milestone_node_coverage(threshold INTEGER PRIMARY KEY, snapshot TEXT NOT NULL)"
        )
        if args.mode == "coverage":
            info, report = live_coverage(args.state)
            print(
                json.dumps(
                    {k: v for k, v in info.items() if k not in ("nodes", "unmapped_questions")},
                    ensure_ascii=False,
                )
            )
            print(report, flush=True)
            return 0
        if args.mode == "status":
            print(
                json.dumps(
                    {
                        "papers": [dict(r) for r in db.execute("SELECT * FROM papers ORDER BY completed")],
                        "milestones": [
                            dict(r) for r in db.execute("SELECT * FROM milestones ORDER BY threshold")
                        ],
                        "source_audits": [
                            dict(r) for r in db.execute("SELECT * FROM source_audits ORDER BY path")
                        ],
                    },
                    ensure_ascii=False,
                )
            )
            return 0
        failures = []
        attempted = set()
        known = {}
        predictions = {}

        def refresh_handoff(next_paper=None):
            if args.mode == "run" and args.handoff is not None:
                next_filename = Path(next_paper["source_file"]).name if next_paper else None
                committed = latest_import(db)
                for attempt in range(3):
                    try:
                        write_handoff(args.handoff, committed, next_filename, Path(__file__).resolve())
                        break
                    except OSError as exc:
                        if attempt == 2:
                            print(f"交接文件更新失败，下一次调度将从已提交台账重试：{exc}", file=sys.stderr, flush=True)
                        else:
                            time.sleep(0.2)

        def candidates():
            paths = args.manifests or list(args.sources.glob("*/manifest.json"))
            eligible = []
            for path in paths:
                path = path.resolve()
                try:
                    version = (path.stat().st_mtime_ns, path.stat().st_size)
                    if known.get(path, (None,))[0] != version:
                        attempted.discard(path)
                        raw = read(path)
                        if raw.get("verified") is not True:
                            record_audit(db, path, "pending_verification", raw.get("omissions", []))
                            known[path] = (version, None)
                            if args.manifests:
                                failures.append(str(path))
                            continue
                        m = paper_manifest(path)
                        record_audit(
                            db,
                            path,
                            "verified" if m["questions"] else "no_eligible_questions",
                            m.get("omissions", []),
                        )
                        known[path] = (version, m)
                    m = known[path][1]
                    if (
                        m
                        and path not in attempted
                        and m["questions"]
                        and not source_is_trial(m)
                        and not already_processed(db, m)
                    ):
                        eligible.append((m, path))
                except (OSError, KeyError, TypeError, ValueError) as exc:
                    if path not in attempted:
                        record_audit(db, path, "invalid_manifest", str(exc))
                        print(f"卷清单不合格 {path}: {exc}", file=sys.stderr, flush=True)
                        failures.append(str(path))
                        attempted.add(path)
            return eligible

        if args.mode == "check":
            for m, path in candidates():
                print(
                    f"已核验 {m['source']}: 可入库 {len(m['questions'])}, 剔除 {len(m.get('omissions', []))}",
                    flush=True,
                )
            return int(bool(failures))

        cached_report = coverage_tools.output_folder(args.state) / "latest.json"
        info = read(cached_report) if args.mode == "generate" and cached_report.is_file() else None
        with writer_lock(args.state):
            while pending := candidates():
                if args.mode == "run" and info is None:
                    try:
                        info, _ = live_coverage(args.state)
                    except (RuntimeError, OSError, ValueError, subprocess.SubprocessError) as exc:
                        print(f"D1 实时覆盖暂不可用，先继续制作已验真卷：{exc}", file=sys.stderr, flush=True)
                        cache = coverage_tools.output_folder(args.state) / "latest.json"
                        info = read(cache) if cache.is_file() else {"nodes": []}
                unranked = [(m, p) for m, p in pending if (p, known[p][0]) not in predictions]
                if info and info["nodes"] and unranked:
                    lookup = coverage_tools.cli(
                        "forecast",
                        [
                            {
                                "questions": [
                                    {
                                        k: q[k]
                                        for k in (
                                            "manual_node_id",
                                            "topic_hint",
                                            "question_text",
                                            "prompt",
                                            "question_type",
                                            "options",
                                            "figure_fact",
                                        )
                                        if k in q
                                    }
                                    for q in m["questions"]
                                ]
                            }
                            for m, _ in unranked
                        ],
                    )
                    for (_, path), forecast in zip(unranked, lookup, strict=True):
                        predictions[path, known[path][0]] = forecast

                def rank(item):
                    paper, path = item
                    benefits = coverage_tools.priority(
                        info["nodes"] if info else [], predictions.get((path, known[path][0]), [])
                    )
                    return (
                        -int(benefits[0] > 0),
                        -int(benefits[0] > 0 or benefits[1] > 0),
                        -int(paper["year"] >= 2024),
                        *(-x for x in benefits),
                        -paper["year"],
                        not is_national_variant(paper),
                        paper["paper_id"],
                    )

                m, path = min(pending, key=rank)
                refresh_handoff(m)
                if info and info["nodes"]:
                    zero, thin, saturated = coverage_tools.priority(info["nodes"], predictions.get((path, known[path][0]), []))
                    print(f"整卷调度：五册预计可补 {zero} 个零题节点、{thin} 道薄弱节点缺口，命中饱和叶节点 {-saturated} 道；实际挂题由逐题语义匹配核定。", flush=True)
                attempted.add(path)
                if not m["questions"]:
                    print("全卷缺少完整题源，已剔除：" + m["source"], flush=True)
                    continue
                try:
                    print(f"{args.mode} {m['source']} ({len(m['questions'])}题)", flush=True)
                    total = prepare_paper(m, path, args)
                    if total is None:
                        continue
                    full = not m.get("omissions")
                    full_count = db.execute("SELECT COUNT(*) FROM papers WHERE full=1").fetchone()[0] + int(
                        full
                    )
                    checkpoint = full and full_count % 5 == 0
                    if checkpoint:
                        info, report = live_coverage(args.state)
                        total = info["visible_total"]
                    with db:
                        db.execute(
                            "INSERT INTO papers VALUES(?,?,?,?,?,?,?) ON CONFLICT(source) DO UPDATE SET full=excluded.full, count=excluded.count, omitted=excluded.omitted, geo_total=excluded.geo_total, completed=excluded.completed",
                            (
                                m["paper_id"],
                                m["source"],
                                full,
                                len(m["questions"]),
                                len(m.get("omissions", [])),
                                total,
                                time.time(),
                            ),
                        )
                        canonical_id = db.execute(
                            "SELECT id FROM papers WHERE source=?", (m["source"],)
                        ).fetchone()["id"]
                        db.execute(
                            "INSERT OR REPLACE INTO coverage VALUES(?,?,?)",
                            (
                                canonical_id,
                                json.dumps([str(q["original_number"]) for q in m["questions"]]),
                                json.dumps(list(map(str, m["expected_numbers"]))),
                            ),
                        )
                        names = [
                            r["source"]
                            for r in db.execute("SELECT source FROM papers WHERE full=1 ORDER BY completed")
                        ]
                        if checkpoint:
                            db.execute(
                                "INSERT INTO milestone_node_coverage VALUES(?,?)",
                                (len(names), json.dumps(info, ensure_ascii=False)),
                            )
                            db.execute(
                                "INSERT INTO milestones VALUES(?,?,?,?)",
                                (len(names), json.dumps(names, ensure_ascii=False), total, time.time()),
                            )
                    next_eligible = [candidate for candidate in pending if candidate[1] not in attempted]
                    preview = min(next_eligible, key=rank)[0] if next_eligible else None
                    refresh_handoff(preview)
                    if not checkpoint:
                        info = None  # Re-read live D1 occupancy before the next whole paper.
                    print(f"已回读 {m['source']}，高中地理总题量 {total}", flush=True)
                    if checkpoint:
                        coverage_tools.save(info, args.state, f"milestone-{len(names):04d}")
                        print(f"MILESTONE {len(names)}套 | {total}题 | " + "、".join(names), flush=True)
                except ModelUnavailable:
                    raise
                except (
                    OSError,
                    KeyError,
                    TypeError,
                    ValueError,
                    RuntimeError,
                    subprocess.SubprocessError,
                ) as e:
                    failures.append(m["paper_id"])
                    print(f"本套未完成 {m['source']}：{e}", file=sys.stderr, flush=True)
        return int(bool(failures))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    sys.exit(main())

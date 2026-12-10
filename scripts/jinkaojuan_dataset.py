"""Read the cached page layout, independently align edition headers, and build previews."""
from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import unicodedata

from PIL import Image
import pymupdf

from parse_jinkaojuan import (SUBJECTS, cache_path, json_write, open_pdf, primary_sources,
                              scan_inventory)
from jinkaojuan_editions import verified_roster

YEAR = re.compile(r"(202[1-5])(?!\d)")
PROVINCES = (
    "黑龙江", "内蒙古", "北京", "天津", "辽宁", "吉林", "上海", "江苏", "浙江", "安徽",
    "福建", "江西", "山东", "河南", "湖北", "湖南", "广东", "广西", "海南", "重庆",
    "四川", "贵州", "云南", "陕西", "甘肃", "青海", "宁夏", "新疆", "河北", "山西",
)
EXAM_HEADER = re.compile(r"(?:普[通涌湮適]高等学校|普[通涌湮適]?高中|普[通涌湮適]高校|学业水[平半]|招生全国统一|招生选择性|春季招生|全国[统纟][一二]考试)")
NATIONAL = re.compile(r"(全国[一二12甲乙AB]|新(?:课标|高考)(?:II|11|ll|I|1|l)?|全国)(?:卷)?(理|文)?", re.I)
START = re.compile(r"^(\d{1,2})[.、:，,)．]\s*(?=\S)")
SUBPART = re.compile(r"(?:^|\s)\(([1-9][0-9]?)\)\s*(?=\S)", re.M)
EXPLICIT_POINTS = re.compile(r"^\(?\s*([1-9]\d?)\s*分\s*\)")
EACH_POINTS = re.compile(r"每(?:小)?题\s*(\d{1,2}(?:\.\d)?)\s*分")
ANSWER_FOLIO = re.compile(r"[5S]真答[案棄]|答案[一-]\d|(本|木)卷答[案寄]仅供参")
PAGE_TIME = re.compile(r"(?:限时|时长|时)\s*(\d{2,3})\s*分钟")
PAGE_SCORE = re.compile(r"(?:满分|满)\s*(\d{2,3})\s*分")
ANSWER_POINTER = re.compile(r"(?:答[案寄]|答)见\s*([1-9]\d{0,2})\s*(?:页|頁)")
OPTIONS = re.compile(r"(?<![A-Za-z])([A-G])[.、:．]\s*(?=\S)")
OBJECTIVE_ANSWER = re.compile(r"^([1-9][0-9]?)[.、:．]\s*([A-G]{1,5})(?=$|[^A-Za-z])")
ANSWER_HEAD = re.compile(r"^([1-9][0-9]?)[.、:．]\s*(?:\(?[1-9]?[0-9]分\)?|[【\[]?(?:参考答案|基础命题|综合命题|主干命题|能力命题|创新命题|开放命题))")
SECTION = re.compile(r"^(?:[一二三四五六七八九十]+[.、]?|第[一二三四五六七八九十]+(?:部[分众]|节))")
BOOK_TOTAL = re.compile(r"(?:收录(?:了)?\s*(\d{2})\s*套(?:试|真)卷|(\d{2})\s*套整卷)")
ASSET_KEY = re.compile(r"jinkaojuan/([0-9a-f]{64})\.webp")


def norm(text):
    return unicodedata.normalize("NFKC", text).strip()


def compact(text):
    return re.sub(r"\s+", "", norm(text))


@dataclass(frozen=True)
class Line:
    text: str
    x0: float
    y0: float
    x1: float
    y1: float
    page: int
    lane: int
    lane_count: int


def page_info(cache, source, page):
    file = cache_path(cache, source, page)
    return json.loads(file.read_text(encoding="utf-8")) if file.exists() else None


def source_lines(data, lanes=1):
    if not data:
        return []
    lines = []
    for row in data.get("words", []):
        if not row:
            continue
        by_lane = defaultdict(list)
        for word in row:
            if len(word) != 5:
                continue
            lane = min(lanes - 1, max(0, int((word[0] + 0.006) * lanes)))
            by_lane[lane].append(word)
        for lane, words in by_lane.items():
            words.sort(key=lambda word: word[0])
            value, prev = "", ""
            for word in words:
                part = norm(word[4])
                if prev and re.search(r"[A-Za-z0-9]$", prev) and re.match(r"[A-Za-z0-9]", part):
                    value += " "
                value += part
                prev = part
            if value:
                lines.append(Line(value, min(w[0] for w in words), min(w[1] for w in words),
                                  max(w[2] for w in words), max(w[3] for w in words), data["page"], lane, lanes))
    return sorted(lines, key=lambda line: (line.lane, round(line.y0, 3), line.x0))


def paper_identity(text):
    title = compact(text)
    year = YEAR.search(title)
    if not year or not EXAM_HEADER.search(title):
        return None
    leading = title[:year.start()]
    after = title[year.end():]
    reference = after.split("(", 1)[0]
    national = list(NATIONAL.finditer(reference))
    provincial = next((province for province in PROVINCES
                       if re.search(f"{province}(?:省|市|壮族自治区|维吾尔自治区|自治区|卷)", leading + reference)), None)
    if provincial:
        variant = ""
        if provincial in {"浙江", "天津"}:
            month = re.match(r"年?(1|3|6)月", after)
            variant = f"（{month[1]}月）" if month else ""
        elif provincial == "上海" and "春季" in title:
            variant = "（春季）"
        return int(year[1]), f"{provincial}卷{variant}"
    for found in reversed(national):
        variant = found[1]
        if variant == "全国":
            continue
        if variant.startswith(("新课标", "新高考")):
            variant = variant[:3] + (variant[3:].replace("1", "I").replace("l", "I").upper())
        variant = variant.replace("全国1", "全国一").replace("全国2", "全国二")
        suffix = f"（{found[2]}科）" if found[2] else ""
        return int(year[1]), f"{variant}卷{suffix}"
    if "新课标" in reference:
        return int(year[1]), "新课标卷"
    return None


def paper_id(subject, year, region):
    return f"jkj-{subject}-{year}-{sha256(region.encode()).hexdigest()[:12]}"


def title_candidates(lines, is_toc=False, answer=False):
    for line in lines:
        if not YEAR.search(compact(line.text)) or not EXAM_HEADER.search(compact(line.text)):
            continue
        if not is_toc and not answer and line.y0 > .16:
            continue
        near = [l for l in lines if l.page == line.page and l.lane == line.lane and
                .004 < l.y0 - line.y0 < .046 and abs(l.x0 - line.x0) < .07]
        text = compact(line.text)
        identity = paper_identity(text)
        if not identity:
            tails = [l for l in near if re.search(r"全国|新课标|新高考|\S{2}卷", compact(l.text)) and
                     not YEAR.search(compact(l.text))]
            if len(tails) == 1:
                text += compact(tails[0].text)
                identity = paper_identity(text)
        if identity:
            yield identity, line, text


def scan_toc(page_cache, source, answer_toc_page=None):
    first_pages = (answer_toc_page,) if answer_toc_page else (1, 2) if source.role == "combined" else (3, 4) if source.role == "print" else (2,)
    identities = {}
    for page in first_pages:
        info = page_cache.get(page)
        lines = source_lines(info, 2 if source.role in ("answer", "combined") else 1)
        for identity, line, title in title_candidates(lines, is_toc=True):
            if identity in identities:
                continue
            entry = {"title": title, "tocPage": page}
            if source.role == "answer" or answer_toc_page:
                expected_x = (line.lane + 1) / 2 - .075
                edges = [l for l in lines if l.lane == line.lane and l.x0 > expected_x and
                         -.002 < l.y0 - line.y0 < .038 and re.fullmatch(r"[^0-9]{0,3}[0-9]{1,3}", compact(l.text))]
                folios = [int(re.search(r"\d+", e.text)[0]) for e in edges]
                matched = re.search(r"[^0-9][.·…]{1,}[\s.·…]*(\d{1,3})$", compact(line.text))
                if matched:
                    folios.append(int(matched[1]))
                if len(set(folios)) == 1:
                    entry["printedAnswerPage"] = folios[0]
            identities[identity] = entry
    return identities


def scan_source(source, cache, roster):
    data = {i + 1: page_info(cache, source, i) for i in range(source.pages or 0)}
    toc = scan_toc(data, source)
    combined_toc_page = 132 if source.role == "combined" and verified_roster(source) else None
    answer_toc = scan_toc(data, source, combined_toc_page) if combined_toc_page else toc if source.role == "answer" else {}
    starts = {"question": defaultdict(list), "answer": defaultdict(list)}
    declarations = []
    for page, info in data.items():
        if not info:
            continue
        lines = source_lines(info, 2 if source.role in ("combined", "answer") else 1)
        if page <= 2 and source.role != "answer":
            for line in lines:
                for match in BOOK_TOTAL.finditer(compact(line.text)):
                    declarations.append(int(match[1] or match[2]))
        first_body = 6 if source.role == "print" else 3
        if page < first_body:
            continue
        if source.role == "answer":
            side = "answer"
        elif combined_toc_page:
            if page in range(combined_toc_page - 3, combined_toc_page + 1):
                continue
            side = "question" if page < combined_toc_page else "answer"
        elif source.role == "combined":
            footers = " ".join(compact(line.text) for line in lines if line.y0 > .93)
            other = " ".join(compact(line.text) for line in lines)
            has_answer = bool(ANSWER_FOLIO.search(footers)) or "本卷答案仅供参考" in other
            side = "answer" if has_answer else "question"
        else:
            side = "question"
        titles = list(title_candidates(lines, answer=side == "answer"))
        for identity, line, title in titles:
            if roster and identity not in roster:
                year, region = identity
                possibilities = [k for k in roster if k[0] == year and k[1].split("（", 1)[0] == region]
                if len(possibilities) != 1:
                    continue
                identity = possibilities[0]
            if side == "answer" and (line.x0 > (line.lane + .45) / line.lane_count or len(title) > 68):
                continue
            starts[side][identity].append({"page": page, "lane": line.lane, "title": title,
                                          "y": line.y0, "lanes": line.lane_count, "file": source.relative})
    return {"source": source, "data": data, "toc": toc, "answerToc": answer_toc, "starts": starts,
            "declarations": declarations, "combinedToc": combined_toc_page}


def locators(scans, side, roster):
    output = defaultdict(list)
    for scan in scans:
        source = scan["source"]
        starts = scan["starts"][side]
        marks = sorted((m["page"], m["lane"], m["y"], identity, m) for identity, items in starts.items() for m in items)
        for index, (page, lane, y, identity, mark) in enumerate(marks):
            if len(starts[identity]) != 1:
                continue
            stop = None
            if index + 1 < len(marks):
                next_pg, next_lane, next_y, next_identity, next_mark = marks[index + 1]
                consecutive = not roster or roster[identity]["editionOrdinal"] + 1 == roster[next_identity]["editionOrdinal"]
                if consecutive:
                    end = next_pg if side == "question" and not next_lane else next_pg + 1
                    stop = {"page": next_pg, "lane": next_lane, "y": next_y, "lanes": next_mark["lanes"]}
                else:
                    end = page + 1
            elif side == "question" and scan["combinedToc"] and roster.get(identity, {}).get("editionOrdinal") == len(roster):
                end = scan["combinedToc"] - 3
                stop = {"page": end, "lane": 0, "y": 0, "lanes": 2}
            else:
                end = page + 1
            pages = list(range(page, max(page + 1, end)))
            if side == "question" and len(pages) > 12 or side == "answer" and len(pages) > 22:
                pages, stop = [page], None
            output[identity].append({"path": source.relative, "pages": pages, "firstLane": lane,
                                     "firstY": y, "firstLaneCount": mark["lanes"], "stop": stop,
                                     "title": mark["title"], "evidence": "印刷页标题",
                                     "incomplete": not stop or any(not scan["data"].get(i) for i in pages)})
        if side == "answer" and scan["answerToc"]:
            candidates = [(info.get("printedAnswerPage"), identity, info)
                          for identity, info in scan["answerToc"].items() if info.get("printedAnswerPage") and
                          (not roster or identity in roster)]
            folios = Counter(folio for folio, _, _ in candidates)
            for folio, identity, candidate in candidates:
                physical = folio + (scan["combinedToc"] or 2)
                if folios[folio] != 1 or not 3 <= physical <= source.pages or output.get(identity):
                    continue
                prior = scan["data"].get(physical)
                if not prior:
                    continue
                all_lines = source_lines(prior)
                if not any(alias in compact(l.text) for l in all_lines for alias in (
                    str(identity[0]), identity[1].split("卷")[0])):
                    continue
                output[identity].append({"path": source.relative, "pages": [physical], "firstLane": 0,
                                         "title": candidate["title"], "evidence": "答案目录页码待核验",
                                         "incomplete": True})
    return output


def extract_lines(scan, locator):
    for page in locator["pages"]:
        data = scan["data"].get(page)
        if not data:
            continue
        lanes = 4 if data.get("landscape") else 2
        start_lane = locator.get("firstLane", 0) * lanes // locator.get("firstLaneCount", 1)
        stop = locator.get("stop")
        for line in source_lines(data, lanes):
            if not .025 <= line.y0 < .945:
                continue
            if page == locator["pages"][0] and (line.lane, line.y0) < (start_lane, locator.get("firstY", 0)):
                continue
            if stop and page == stop["page"] and (line.lane, line.y0) >= (stop["lane"] * lanes // stop["lanes"], stop["y"]):
                continue
            if line.x0 > (line.lane + .42) / lanes and len(line.text) < 5:
                continue
            yield line


def find_metadata(scan, locator, cache):
    meta = {"totalPoints": None, "durationMinutes": None}
    if not scan or not locator:
        return meta
    first = scan["data"].get(locator["pages"][0])
    lines = source_lines(first)
    texts = [compact(line.text) for line in lines if line.y0 < .21]
    high_resolution = page_info(cache / "headers", scan["source"], locator["pages"][0] - 1)
    if high_resolution:
        texts += [compact(line.text) for line in source_lines(high_resolution)]
    for key, pattern, limits in (("totalPoints", PAGE_SCORE, (40, 180)),
                                  ("durationMinutes", PAGE_TIME, (40, 180)),
                                  ("printedAnswerPage", ANSWER_POINTER, (1, 400))):
        values = {int(m[1]) for text in texts for m in pattern.finditer(text) if limits[0] <= int(m[1]) <= limits[1]}
        if len(values) == 1:
            meta[key] = values.pop()
    return meta


def section_for(text):
    if not SECTION.match(text):
        return None
    if "多项选择" in text or "多选题" in text or "有多项" in text:
        return "multiple"
    if "选择题" in text and "非选择题" not in text or "听力" in text or "完形填空" in text:
        return "single"
    if "填空题" in text:
        return "fill"
    if any(label in text for label in ("解答题", "非选择题", "写作", "作文", "主观题")):
        return "subjective"
    return None


def extract_questions(scan, locator, identifier):
    if not scan or not locator:
        return [], []
    items, rejected = [], []
    current, section, kind, default_points, index = [], "", "", None, 0

    def close():
        if not current:
            return
        nonlocal index
        first, *remainder = current
        match = START.match(compact(first.text))
        if not match:
            return
        number, body = match[1], compact(first.text)[match.end():]
        explicit = EXPLICIT_POINTS.match(body)
        points = float(explicit[1]) if explicit else default_points
        if explicit:
            body = body[explicit.end():]
        content = "\n".join([body] + [line.text for line in remainder])
        choices = []
        marks = list(OPTIONS.finditer(content))
        letters = [mark[1] for mark in marks]
        if len(letters) >= 3 and letters == sorted(set(letters)) and letters[0] == "A":
            for ix, mark in enumerate(marks):
                end = marks[ix + 1].start() if ix + 1 < len(marks) else len(content)
                choices.append({"key": mark[1], "text": content[mark.end():end].strip()})
            content = content[:marks[0].start()].rstrip()
        guess = kind or ("single" if choices else "subjective")
        question = {
            "id": f"{identifier}-q{number}",
            "number": number, "parentNumber": None, "section": section, "kind": guess,
            "points": points, "stem": content,
            "choices": choices, "answer": None, "explanation": "", "nodeIds": [], "images": [],
        }
        subparts = list(dict.fromkeys(SUBPART.findall(content)))
        if subparts:
            question["subparts"] = subparts
        fragments = defaultdict(list)
        for line in current:
            fragments[(line.page, line.lane, line.lane_count)].append(line)
        question["sourceRegions"] = [
            {"page": page, "rect": [round(lane / lanes, 4), max(0, min(l.y0 for l in lines) - .012),
                                    round((lane + 1) / lanes, 4), min(.95, max(l.y1 for l in lines) + .022)]}
            for (page, lane, lanes), lines in fragments.items()
        ]
        if question["stem"]:
            items.append(question)
            index = int(number)
        current.clear()

    for line in extract_lines(scan, locator):
        raw = compact(line.text)
        new_kind = section_for(raw)
        if new_kind or re.search(r"^[一二三四五六七八九十]+、(?:非选择题|选择题|填空题|解答题)", raw):
            close()
            section, kind = raw.split(":", 1)[0], new_kind or kind
            points_match = EACH_POINTS.search(raw)
            default_points = float(points_match[1]) if points_match else None
            continue
        if "有多项符合题目要求" in raw and not current:
            kind = "multiple"
        if default_points is None and not current:
            points_match = EACH_POINTS.search(raw)
            if points_match:
                default_points = float(points_match[1])
        num = START.match(raw)
        valid_x = line.x0 <= (line.lane + .28) / line.lane_count
        if num and valid_x and 1 <= int(num[1]) <= 85:
            claim = int(num[1])
            if claim > index or current and claim == 1 and index < 3:
                close()
                if claim > index:
                    current.append(line)
                    continue
            rejected.append({"number": num[1], "page": line.page})
        if current:
            current.append(line)
    close()
    return items, rejected


def extract_answers(scan, locator, questions):
    if not scan or not locator:
        return
    grouped, keys = defaultdict(list), defaultdict(set)
    known = {q["number"]: q for q in questions}
    current = None
    for line in extract_lines(scan, locator):
        text = compact(line.text)
        valid_x = line.x0 <= (line.lane + .25) / line.lane_count
        objective = OBJECTIVE_ANSWER.match(text)
        match = objective or ANSWER_HEAD.match(text)
        if valid_x and match:
            current = match[1] if match[1] in known else None
            if current and objective:
                keys[current].add(objective[2])
        if current:
            grouped[current].append(line.text)
    for number, question in known.items():
        if grouped[number]:
            question["explanation"] = "\n".join(grouped[number])
        if len(keys[number]) == 1 and question["kind"] in ("single", "multiple"):
            value = next(iter(keys[number]))
            if question["kind"] == "multiple":
                question["answer"] = sorted(set(value))
            elif len(value) == 1:
                question["answer"] = value


def img_key(out, source, page_num, rect=None, dpi=170):
    if not isinstance(page_num, int) or not 1 <= page_num <= source.pages:
        raise ValueError(f"Invalid source image page in {source.relative}: {page_num}")
    page = open_pdf(source.path)[page_num - 1]
    if rect:
        if not 0 <= rect[0] < rect[2] <= 1 or not 0 <= rect[1] < rect[3] <= 1:
            raise ValueError(f"Invalid normalized image crop on {source.relative} page {page_num}: {rect}")
        clip = pymupdf.Rect(rect[0] * page.rect.width, rect[1] * page.rect.height,
                            rect[2] * page.rect.width, rect[3] * page.rect.height)
    else:
        clip = page.rect
    pixmap = page.get_pixmap(dpi=dpi, clip=clip, colorspace=pymupdf.csRGB, alpha=False)
    raster = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
    buffer = BytesIO()
    raster.save(buffer, "webp", quality=87, method=4)
    data = buffer.getvalue()
    filename = sha256(data).hexdigest() + ".webp"
    file = out / "jinkaojuan_images" / filename
    file.parent.mkdir(exist_ok=True, parents=True)
    if not file.exists():
        file.write_bytes(data)
    return "jinkaojuan/" + filename


def render_reviewed(out, paper, sources):
    validate_reviewed(paper)
    for role, field in (("question", "studentPages"), ("answer", "answerPages")):
        if paper.get(field):
            continue
        loc = paper.get("source", {}).get(role)
        if not loc or not loc.get("path") or not loc.get("pages"):
            raise ValueError(f"{paper['id']} has no reviewed {role} source pages")
        source = sources[loc["path"]]
        page_ids = loc["pages"]
        if any(not isinstance(n, int) or not 1 <= n <= source.pages for n in page_ids):
            raise ValueError(f"{paper['id']} has invalid reviewed page IDs")
        paper[field] = [img_key(out, source, n) for n in page_ids]
    for question in paper["questions"]:
        for role, regions, field in (("question", "sourceRegions", "images"),
                                     ("answer", "solutionRegions", "solutionImages")):
            for asset in question.get(regions, []):
                source = sources[asset.get("path") or paper["source"][role]["path"]]
                question.setdefault(field, []).append(img_key(out, source, asset["page"], asset["rect"]))
    refs = set(paper["studentPages"]) | set(paper["answerPages"])
    refs.update(key for q in paper["questions"] for field in ("images", "solutionImages") for key in q.get(field, []))
    for key in refs:
        match = ASSET_KEY.fullmatch(key)
        if not match:
            raise ValueError(f"{paper['id']} has an invalid image key: {key}")
        file = out / "jinkaojuan_images" / key.rsplit("/", 1)[1]
        data = file.read_bytes()
        if data[0:4] != b"RIFF" or data[8:12] != b"WEBP" or sha256(data).hexdigest() != match[1]:
            raise ValueError(f"{paper['id']} has a damaged WebP: {key}")


def validate_reviewed(paper):
    if paper["status"] != "ready":
        raise ValueError(f"Reviewed override {paper['id']} must specify status ready")
    if paper["subject"] not in SUBJECTS or paper["year"] not in range(2021, 2026):
        raise ValueError(f"Reviewed override {paper['id']} has invalid subject or year")
    if not paper["region"] or not paper["durationMinutes"] or not paper["totalPoints"] or not paper["questions"]:
        raise ValueError(f"Reviewed override {paper['id']} has incomplete metadata or questions")
    if paper["id"] != paper_id(paper["subject"], paper["year"], paper["region"]):
        raise ValueError(f"Reviewed override {paper['id']} does not use the stable edition ID")
    seen = set()
    for q in paper["questions"]:
        if not q["stem"] or q["kind"] not in {"single", "multiple", "fill", "subjective", "group"}:
            raise ValueError(f"Reviewed paper {paper['id']} has invalid prompt at {q.get('number')}")
        if q["kind"] == "group" and q["points"] != 0 or q["kind"] != "group" and (
                not isinstance(q["points"], (int, float)) or q["points"] <= 0 or not q.get("answer")):
            raise ValueError(f"Reviewed paper {paper['id']} has invalid answer or score at {q.get('number')}")
        if q["number"] in seen:
            raise ValueError(f"Reviewed paper {paper['id']} repeats {q['number']}")
        seen.add(q["number"])
        if q["kind"] in {"single", "multiple"}:
            choices = {x["key"] for x in q["choices"]}
            answers = {q["answer"]} if isinstance(q["answer"], str) else set(q["answer"])
            if not answers or not answers <= choices or (q["kind"] == "single" and len(answers) != 1):
                raise ValueError(f"Reviewed paper {paper['id']} has invalid choices at {q['number']}")
    if abs(sum(q["points"] for q in paper["questions"]) - paper["totalPoints"]) > .001:
        raise ValueError(f"Reviewed paper {paper['id']} scores do not sum to totalPoints")


def build_outputs(root, out, cache, files, ignored, missing, reviewed):
    papers, issues, declared = {}, [], {}
    sources = {s.relative: s for s in files}
    for subject in SUBJECTS:
        source_editions = [s for s in primary_sources(files) if s.subject == subject]
        roster = next((index for source in source_editions if (index := verified_roster(source))), {})
        scans = [scan_source(source, cache, roster) for source in source_editions]
        if not scans:
            issues.append({"subject": subject, "reason": "无可解析PDF"})
            continue
        scan_by_path = {scan["source"].relative: scan for scan in scans}
        counts = {x for scan in scans for x in scan["declarations"]}
        if roster:
            declared[subject] = len(roster)
        elif len(counts) == 1:
            declared[subject] = counts.pop()
        tocs = {identity for scan in scans for identity in scan["toc"]}
        q_sources, a_sources = locators(scans, "question", roster), locators(scans, "answer", roster)
        identities = roster.keys() if roster else tocs | q_sources.keys() | a_sources.keys()
        for year, region in sorted(identities, reverse=True):
            identifier = paper_id(subject, year, region)
            question_locations, answer_locations = q_sources.get((year, region), []), a_sources.get((year, region), [])
            question = question_locations[0] if len(question_locations) == 1 else None
            answer = answer_locations[0] if len(answer_locations) == 1 else None
            question_scan = scan_by_path.get(question["path"]) if question else None
            metadata = find_metadata(question_scan, question, cache)
            pointer = metadata.pop("printedAnswerPage", None)
            issue = []
            if pointer and question:
                question["printedAnswerPage"] = pointer
                volumes = [scan for scan in scans if scan["source"].role == "answer" or scan["combinedToc"]]
                if len(volumes) == 1:
                    volume = volumes[0]
                    physical = pointer + (volume["combinedToc"] or 2)
                    if answer and physical != answer["pages"][0]:
                        issue.append("题册标注的答案页码与答案标题定位有冲突")
                        answer = None
                    elif not answer and physical <= volume["source"].pages:
                        answer = {"path": volume["source"].relative, "pages": [physical],
                                  "evidence": "题册答案页码，卷名及页内起止待核验", "incomplete": True}
            answer_scan = scan_by_path.get(answer["path"]) if answer else None
            questions, rejected = extract_questions(question_scan, question, identifier)
            if answer and not answer["incomplete"]:
                extract_answers(answer_scan, answer, questions)
            if not question:
                issue.append("缺少唯一的原卷起页")
            elif question["incomplete"]:
                issue.append("原卷结束页待核验")
            if not answer:
                issue.append("缺少唯一的同卷答案起页")
            elif answer["incomplete"]:
                issue.append("同卷答案范围待核验")
            if not metadata["totalPoints"] or not metadata["durationMinutes"]:
                issue.append("卷面总分或时长未完整识别")
            if not questions or any(q["points"] is None for q in questions):
                issue.append("题号或逐题分值不完整")
            if any(q["points"] for q in questions) and sum(q["points"] or 0 for q in questions) != metadata["totalPoints"]:
                issue.append("逐题分值加总与卷面总分未对齐")
            if not questions or any(not q["answer"] for q in questions):
                issue.append("缺题号对应答案或答案待核验")
            issue.append("OCR候选须核对原题、选项、公式、分值和题解后才能发布")
            p = {"id": identifier, "subject": subject, "year": year, "region": region,
                 "title": f"{year}年{region} · {SUBJECTS[subject]}", "status": "needs_review", **metadata,
                 "source": {"catalog": roster.get((year, region)), "question": question, "answer": answer},
                 "questions": questions}
            papers[(subject, year, region)] = p
            issues.append({"paperId": identifier, "subject": subject, "year": year, "region": region,
                           "reasons": issue, "extractedQuestionCount": len(questions),
                           "ambiguousQuestionMarkers": rejected})
        for scan in scans:
            n = sum(page is not None for page in scan["data"].values())
            if n < scan["source"].pages:
                issues.append({"subject": subject, "file": scan["source"].relative,
                               "reason": "仍有页面未完成OCR", "ocrPages": n, "pages": scan["source"].pages})
    overridden = set()
    for path in reviewed:
        payload = json.loads(path.read_text(encoding="utf-8-sig"))
        for paper in payload["papers"]:
            identity = (paper["subject"], paper["year"], paper["region"])
            if identity in overridden:
                raise ValueError(f"Repeated reviewed identity: {identity}")
            overridden.add(identity)
            render_reviewed(out, paper, sources)
            papers[identity] = paper
    retired_ids = {paper_id(*identity) for identity in overridden}
    issues = [issue for issue in issues if issue.get("paperId") not in retired_ids]
    rows = sorted(papers.values(), key=lambda p: (list(SUBJECTS).index(p["subject"]), -p["year"], p["region"]))
    for subject, label in SUBJECTS.items():
        identified = sum(p["subject"] == subject for p in rows)
        if subject in declared and identified != declared[subject]:
            issues.append({"subject": subject, "reason": "与书内声明套数不同，核对目录和漏卷",
                           "declaredPaperCount": declared[subject], "identifiedPaperCount": identified})
    for s in files:
        if s.format == "Word":
            issues.append({"subject": s.subject, "file": s.relative, "reason": "扫描到Word，但须先导出保留分页的PDF"})
    if any(s.subject == "en" for s in files) and not any(Path(item["path"]).suffix.lower() in
            (".aac", ".flac", ".m4a", ".mp3", ".ogg", ".wav", ".wma") for item in ignored):
        issues.append({"subject": "en", "reason": "源目录只有纸面英语卷，未提供可验证的听力音频"})
    out.mkdir(parents=True, exist_ok=True)
    inventory = scan_inventory(root, files, ignored, missing, rows, cache=cache, declared=declared)
    json_write(out / "jinkaojuan_inventory.json", inventory)
    json_write(out / "jinkaojuan_preview.json", {
        "schemaVersion": 1, "sourceRoot": str(root), "papers": rows,
        "counts": inventory["totals"], "assetsDirectory": "jinkaojuan_images",
    })
    json_write(out / "jinkaojuan_mismatch.json", {"schemaVersion": 1, "issues": issues})
    print(json.dumps(inventory["totals"], ensure_ascii=False), flush=True)

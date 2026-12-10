"""Build the 120-day geography worksheet from locally scanned, source-paired pages."""

from __future__ import annotations

import argparse
from bisect import bisect_right
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from functools import lru_cache
from hashlib import sha256
from io import BytesIO
from itertools import groupby
import json
from pathlib import Path
import re
from types import SimpleNamespace
import unicodedata

import pymupdf
from PIL import Image

from build_art_120d_dataset import Line, join_words, page_lines
from geo_120d_toc import CHAPTERS, TOPICS
from parse_art_120d import atomic_json
from parse_jinkaojuan import run_ocr


STUDENT_PAGES = dict(zip(range(6, 181), (n for n in range(1, 219) if n % 10 != 6 and (n == 2 or n % 10 != 2)), strict=True))
ANSWER_PAGES = dict(zip(range(183, 304), (n for n in range(219, 371) if n == 219 or (n != 220 and n % 10 not in (5, 9))), strict=True))
TOPIC_STARTS = [topic[3] for topic in TOPICS]
NUMBER = re.compile(r'^\s*([1-9][0-9]?)[.、，,·•:;]\s*(.{2,})$')
NUMBER_LETTER = re.compile(r'^\s*([lI丨])[.、，,·•:]\s*((?:[（(]|[\u3400-\u9fff]).*)$')
OPTION = re.compile(r'(?<![A-Za-z0-9])([A-Da-d])\s*[.、，,:．]\s*')
PARAGRAPH = re.compile(r'^[（(〈<《\[](?:20\d{2}|1\d{3}|人教|鲁教|湘教|中图|新教材|改编|教材|情境|原创|素养|乙卷|课标)')
DEPENDENT = re.compile(r'图中|该图|根据图|据图|读图|上图|如下图|下图|所示|上述|材料|图[甲乙丙丁12一二3三]|图示|据此|根据表|上表|表中|该地|该区|该河|该省|该国|这些')
STRUCTURE = re.compile(r'^[（(]([1-9][0-9]?)[）)]')
MARGIN_NUMBER = re.compile(r'^([1-9][0-9]?)[.、，,·•;:]\s*(?:[（(].*|)$')
FRESH_QUESTION = re.compile(r'^[1-9][0-9]?[.、，,·•:;]\s*[（(〈<《\[](?:20\d{2}|1\d{3}|人教|湘教|中图|原创)')
MATERIAL_LIMIT = re.compile(r'(?:完成|回答)(?:下面|以下|下列|下)?(一|二|两|三|四|五|[1-5])?(?:道|小)?题')
BAD_OVERLAY = re.compile(r'更多精品|请进[Qq]群|更多资料|入群获取|扫码.*进群|(?:QQ|qq).*群')
TRAILING_EXAM_CONTEXT = re.compile(r'\s*[（(〈<《\[]\s*(?:20\d[0-9iIlL]|19\d[0-9iIlL])[^)）〉>]{0,45}(?:卷|模拟|联考|检测|调研|选考|试题)[^）)〉>]{0,10}[）)〉>]')
REVIEWED_AMBIGUOUS = {(5,4,16), (18,2,9), (20,1,20), (20,2,11)}
# Source-verified shared geometry overrides. A shared span must stop before a sibling question.
REVIEWED_SHARED_CLIPS = {
    (1,3,2): (1, [[10,.038,.12088,.499,.360]]),
    (1,3,4): (2, [[10,.038,.58174,.499,.85942]]),
    (3,5,14): (2, [[36,.038,.88449,.499,.953], [36,.502,.0375,.964,.253]]),
    (4,1,5): (1, [[38,.502,.31632,.964,.582]]),
    (4,3,10): (1, [[43,.038,.18257,.499,.3775]]),
    (9,2,9): (1, [[92,.038,.08096,.499,.304]]),
    (11,1,11): (2, [[111,.038,.52783,.499,.8823]]),
    (14,1,17): (2, [[130,.038,.4988,.499,.953]]),
    (14,1,18): (2, [[130,.038,.4988,.499,.953]]),
}
TITLE_ID = re.compile(r'考[点占]([0-9IOlL丨一二三四五六七八九])?')
CHAPTER = re.compile(r'第[一二三四五六七八九十卜0-9]{1,4}[章节童意草]')
GROUP = re.compile(r'(?:[A-C][组紐纠姐]|应知必会|融会贯通|学以致用|答案P|限时.*分钟)', re.I)


def compact(text):
    return re.sub(r'\s+', '', unicodedata.normalize('NFKC', text))


def alphabetic(text):
    return re.sub(r'[^\u3400-\u9fffA-Za-z0-9]', '', text)


def ocr_page(cache, page):
    return json.loads((cache / f'geo-{page:04}.json').read_text(encoding='utf-8'))


@dataclass(frozen=True)
class Clip:
    page: int
    x0: float
    y0: float
    x1: float
    y1: float

    def record(self):
        return [self.page, *(round(value, 5) for value in (self.x0, self.y0, self.x1, self.y1))]


@dataclass
class Material:
    clips: list[Clip] = field(default_factory=list)
    text: list = field(default_factory=list)
    used: int = 0

    def limit(self):
        raw = ''.join(compact(line.text) for line in self.text)
        bounds = list(MATERIAL_LIMIT.finditer(raw))
        if not bounds:
            return None
        label = bounds[-1][1]
        if label and label.isdecimal():
            return int(label)
        return {'一':1,'二':2,'两':2,'三':3,'四':4,'五':5}.get(label, 1)


@dataclass
class Question:
    topic: tuple
    number: int
    shared: Material | None
    clips: list[Clip] = field(default_factory=list)
    text: list = field(default_factory=list)
    reasons: list[str] = field(default_factory=list)


def baseline_rows(record):
    lines = []
    for row in record['words']:
        if row:
            ls = sorted(row, key=lambda word: word[0])
            lines.append((min(w[1] for w in ls), max(w[3] for w in ls), min(w[0] for w in ls), ls))
    groups = []
    for y0, y1, x, row in sorted(lines, key=lambda row: (row[0] + row[1], row[2])):
        middle = (y0 + y1) / 2
        if groups and abs(groups[-1][2] - middle) < .0055:
            groups[-1][3].extend(row)
            groups[-1][0] = min(groups[-1][0], y0)
            groups[-1][1] = max(groups[-1][1], y1)
        else:
            groups.append([y0, y1, middle, list(row)])
    return [
        (y0, y1, min(w[0] for w in row), max(w[2] for w in row), compact(join_words(sorted(row, key=lambda w: w[0]))))
        for y0, y1, _, row in groups
    ]


def blue_bands(page, baselines):
    pixmap = page.get_pixmap(dpi=72, colorspace=pymupdf.csRGB)
    image = Image.frombytes('RGB', (pixmap.width, pixmap.height), pixmap.samples)
    width, height = image.size
    pixels = image.load()
    selected = []
    center = range(round(.40 * width), round(.49 * width))
    for y in range(round(.105 * height), round(.944 * height)):
        blue = sum(b-r > 65 and b-r >= 1.5*(g-r) and g-r > 15 for x in center for r, g, b in (pixels[x, y],))
        if blue >= round(.044 * width):
            selected.append(y)
    ranges = []
    for y in selected:
        if ranges and y - ranges[-1][-1] <= round(.009 * height):
            ranges[-1].append(y)
        else:
            ranges.append([y])
    output = []
    for band in ranges:
        if len(band) < 6 or band[-1] - band[0] > .04 * height:
            continue
        low, high = band[0] / height, (band[-1] + 1) / height
        text = ''.join(row[4] for row in baselines if low - .008 < row[0] < high + .005)
        if GROUP.search(text) or len(band) >= .011 * height:
            output.append((low, high, text))
    return output


def topic_boundary(topic, baseline, bands):
    title = alphabetic(topic[2])
    candidates = []
    for y0, y1, x0, x1, text in baseline:
        if not .14 <= x0 <= .53 or x1 < .49 or not .042 < y0 < .925:
            continue
        marker = TITLE_ID.search(text)
        clean = alphabetic(text[marker.end():]) if marker else alphabetic(text)
        if not clean:
            continue
        similarity = 1 if title in clean and len(clean) < len(title) + 8 else SequenceMatcher(None, clean, title).ratio()
        if similarity < (.60 if marker else .86):
            continue
        nearby = next((item for item in bands if y1 - .003 < item[0] < y1 + .07), None)
        if nearby or marker:
            candidates.append((similarity + (.10 if nearby else 0) + (.05 if marker else 0), y0, y1))
    if candidates:
        _, y0, y1 = max(candidates)
        return max(.040, y0 - .006), y1 + .005
    options = [band for band in bands if '应知必会' in band[2] or re.search(r'A[组紐纠姐]', band[2], re.I)]
    if len(options) == 1:
        low, high, _ = options[0]
        return max(.04, low - .061), high + .004
    return None


def x_bounds(column):
    return (.038, .499) if column == 0 else (.502, .964)


def is_question(line):
    edge = .105 if line.column == 0 else .565
    if line.x > edge:
        return None
    value = unicodedata.normalize('NFKC', line.text).strip()
    match = NUMBER.match(value) or NUMBER_LETTER.match(value)
    if not match or not re.search(r'[\u3400-\u9fff]', match[2]):
        return None
    lexical = match[2].lstrip().upper()
    if re.match(r'^(?:[A-D][.、，,]|°|[A-Z]+[0-9]|[A-Z]*[%°]|[^\u3400-\u9fff]*公里台|时[间分刻])', lexical):
        return None
    return int(match[1]) if match[1].isdigit() else 1


def is_material(line):
    text = compact(line.text)
    marker = re.sub(r'^(?:情境变式|高考同源|新情境|新考法|命题情境|典例变式|新题型)[·：:]*', '', text)
    if not PARAGRAPH.match(marker):
        return False
    return line.x <= (.165 if line.column == 0 else .63)


def margin_numbers(directory, physical):
    filename = directory / f'geo-margin-{physical:04}.json'
    if not filename.is_file():
        return []
    record = json.loads(filename.read_text(encoding='utf-8'))
    width0, width1 = record['pixelWidths']
    offset = width0 + record['gap']
    width = offset + width1
    low, high = record['pageY']
    results = []
    for row in record['words']:
        if row and isinstance(row[0],(int,float)):
            row = [row]
        groups = defaultdict(list)
        for word in row:
            left = word[0] * width
            if left < width0:
                groups[0].append(word)
            elif left >= offset:
                groups[1].append(word)
        for col, parts in groups.items():
            parts.sort(key=lambda word: word[0])
            label = compact(join_words(parts))
            match = MARGIN_NUMBER.match(label)
            if not match:
                continue
            x0, x1 = record['columnRanges'][col]
            local_x = parts[0][0] * width - (offset if col else 0)
            page_x = x0 + local_x / (width1 if col else width0) * (x1-x0)
            if page_x > (.100 if col == 0 else .563):
                continue
            y0, y1 = (low + (high-low)*factor for factor in (parts[0][1],parts[0][3]))
            results.append((col,page_x,y0,y1,int(match[1])))
    return results


def merge_margins(columns, margin, page):
    anchors = {}
    for col, x0, y0, y1, number in margin:
        nearby = sorted((line for line in columns[col] if abs(line.y - y0) < .010),
                        key=lambda line: (abs(line.y - y0), line.x))
        if nearby:
            line = nearby[0]
            if not is_material(line) and (not is_question(line) or is_question(line) == number):
                anchors[line] = number
        else:
            line = Line(page, col, 2, x0, y0, x0+.05, y1, f'{number}.')
            columns[col].append(line)
            anchors[line] = number
    for lines in columns.values():
        lines.sort(key=lambda line: (line.y,line.x))
    return anchors


def positions(lines, low, high):
    return [line for line in lines if low - .001 <= line.y < high - .002]


def useful(clip_lines, start, end):
    return bool(clip_lines) or end - start > .037


def parse_questions(pdf, cache, margins):
    output, issues = [], []
    previous_topic = None
    old_printed = None
    active = shared = None
    answer_set = defaultdict(set)
    for physical, printed in STUDENT_PAGES.items():
        record = ocr_page(cache, physical)
        record['landscape'] = True  # Source portrait PDF uses two text lanes per page.
        columns = {0: [], 1: []}
        for line in page_lines(record, 'question'):
            if .039 <= line.y < .952:
                columns[line.column].append(line)
        anchors = merge_margins(columns, margin_numbers(margins, physical), physical)
        baseline = baseline_rows(record)
        bands = blue_bands(pdf[physical-1], baseline)
        current_index = bisect_right(TOPIC_STARTS, printed - 1) - 1
        incoming = TOPICS[max(0, current_index)]
        on_page = [topic for topic in TOPICS if topic[3] == printed]
        cuts = []
        for topic in on_page:
            boundary = topic_boundary(topic, baseline, bands)
            if boundary:
                cuts.append((*boundary, topic, 'topic'))
            elif printed == 1:
                cuts.append((.035, .19, topic, 'topic'))
            else:
                issues.append({'type': 'question_topic_boundary', 'page': physical, 'printed_page': printed,
                               'topic': topic[:3], 'reason': '扫描考点标题未能定位，该页新考点边界未纳入'})
                cuts.append((.037, .953, topic, 'skip'))
        for low, high, _ in bands:
            cuts.append((max(.04, low - .004), min(.953, high + .005), None, 'group'))
        cuts.sort()
        zones, lower = [], .040
        topic = incoming
        # The first present page after a missing topic title belongs to its TOC scope.
        lost = old_printed is not None and printed > old_printed + 1
        if lost and active and set(question_text(active.text)[1]) != {'A', 'B', 'C', 'D'}:
            active.reasons.append('题目延续经过了缺失的题册页')
        if lost or incoming != previous_topic:
            active = shared = None
        for lo, hi, new_topic, purpose in cuts + [(.953, .953, None, 'end')]:
            if lo > lower + .008:
                zones.append((lower, lo, topic, purpose if lower == .040 else 'content'))
            lower = max(lower, hi)
            if new_topic:
                topic = new_topic
        old_printed = printed
        for zone_n, (low, high, block_topic, _) in enumerate(zones):
            if block_topic != previous_topic or zone_n > 0:
                active = shared = None
                lost = False
            previous_topic = block_topic
            for col in (0, 1):
                lines = positions(columns[col], low, high)
                markers = []
                for line in lines:
                    number = anchors.get(line) or is_question(line)
                    if number:
                        markers.append((line.y, 'question', number, line))
                    elif is_material(line):
                        markers.append((line.y, 'material', None, line))
                loc = low
                for y, kind, value, line in markers + [(high, 'end', None, None)]:
                    end = y - .002 if kind != 'end' else y
                    body = positions(lines, loc, end)
                    if (active or shared) and end > loc+.006 and useful(body, loc, end):
                        x0, x1 = x_bounds(col)
                        target = active or shared
                        # Ignore a lane's empty margin before first body line only when no previous
                        # continuous question or material interval extends into that lane.
                        target.clips.append(Clip(physical, x0, max(.036, loc - .0025), x1, min(.955, end)))
                        target.text.extend(body)
                    if kind == 'question':
                        if shared and (FRESH_QUESTION.match(compact(line.text)) or
                                       (shared.limit() is not None and shared.used >= shared.limit())):
                            shared = None
                        active = Question(block_topic, value, shared)
                        if shared:
                            shared.used += 1
                        if lost and shared is None and DEPENDENT.search(line.text):
                            active.reasons.append('前一原题页缺失，题干依赖的共用材料未见')
                        output.append(active)
                        answer_set[block_topic[:2]].add(value)
                    elif kind == 'material':
                        shared = Material()
                        active = None
                        lost = False
                    loc = y
            if active and zone_n+1 < len(zones):
                active = None
        previous_topic = topic
    return output, issues


def question_text(lines):
    chunks, options = [], {}
    current = None
    for line in lines:
        raw = line.text.replace('\ufffd', '').strip()
        if BAD_OVERLAY.search(raw):
            continue
        marks = list(OPTION.finditer(raw))
        if marks:
            if marks[0].start() > 0:
                text = raw[:marks[0].start()].strip()
                if current:
                    options[current] += text
                else:
                    chunks.append(text)
            for index, mark in enumerate(marks):
                letter = mark[1].upper()
                value = raw[mark.end():marks[index+1].start() if index+1 < len(marks) else len(raw)].strip()
                if letter not in options:
                    options[letter] = value
                    current = letter
        elif re.fullmatch('[A-D]', raw.upper()):
            options.setdefault(raw.upper(), '')
            current = raw.upper()
        elif current and not STRUCTURE.match(compact(raw)):
            options[current] += (' ' if options[current] else '') + raw
        else:
            chunks.append(raw)
    return '\n'.join(chunks), options


def has_mixed_options(lines):
    previous = set()
    after_full = False
    overlaps = 0
    for line in lines:
        if BAD_OVERLAY.search(line.text):
            continue
        for mark in OPTION.finditer(line.text):
            letter = mark[1].upper()
            if after_full and letter in previous:
                overlaps += 1
            previous.add(letter)
            after_full |= previous == {'A','B','C','D'}
    return overlaps >= 2


def trim_choice(question, clips):
    """Stop at the marked last option rather than relying on OCR of the next question."""
    option_end = None
    for index, line in enumerate(question.text):
        if any(match[1].upper() == 'D' for match in OPTION.finditer(line.text)) or compact(line.text) == 'D':
            option_end = index
            break
    if option_end is None:
        return clips
    anchor = question.text[option_end]
    y = anchor.bottom + .005
    # Printed D may wrap. Keep the following deeper-indented line if it belongs to D.
    nearby = question.text[option_end+1:option_end+2]
    if nearby:
        adjacent = nearby[0]
        if (adjacent.page == anchor.page and adjacent.column == anchor.column and
                .0 < adjacent.y - anchor.bottom < .022 and adjacent.x >= anchor.x + .009 and
                not OPTION.search(adjacent.text) and not is_material(adjacent) and not is_question(adjacent)):
            y = adjacent.bottom + .004
    for index, clip in enumerate(clips):
        if clip[0] == anchor.page and int(clip[1] >= .5) == anchor.column and clip[2] <= anchor.y <= clip[4]:
            return clips[:index] + [[*clip[:4], min(clip[4], round(y,5))]]
    return clips


def could_contain_figure(question):
    for clip in question.clips:
        column = int(clip.x0 >= .5)
        visible = [line for line in question.text if line.page == clip.page and line.column == column and
                   clip.y0 <= line.y < clip.y1 and not OPTION.search(line.text)]
        starts = [line.y for line in visible] + [clip.y1]
        stops = [clip.y0] + [line.bottom for line in visible]
        if len(starts)>1 and any(start-stop >= .070 for start,stop in zip(starts,stops)):
            return True
    return False


class CropStore:
    def __init__(self, book, output):
        self.book = book
        self.output = output
        self.output.mkdir(parents=True, exist_ok=True)
        self.keys = {}

    def use_existing(self, preview):
        for row in preview['questions']:
            for region_field, asset_field in [('question_regions_normalized','images'),('answer_regions_normalized','solution_images')]:
                regions = [clip for clip in row['source'][region_field] if clip[4] - clip[2] >= .015]
                assets = row[asset_field]
                if len(regions) != len(assets):
                    continue
                for clip, asset in zip(regions,assets):
                    if (self.output / asset['key'].split('/')[-1]).is_file():
                        self.keys[tuple(clip)] = asset['key']

    @lru_cache(maxsize=12)
    def page_image(self, page):
        pixmap = self.book[page - 1].get_pixmap(dpi=162, alpha=False, colorspace=pymupdf.csRGB)
        return Image.frombytes('RGB', (pixmap.width,pixmap.height), pixmap.samples)

    def save(self, coordinates, label):
        page, x0, y0, x1, y1 = coordinates
        key = tuple(coordinates)
        if key not in self.keys:
            sheet = self.page_image(page)
            width, height = sheet.size
            box = tuple(round(value*scale) for value, scale in zip((x0,y0,x1,y1),(width,height,width,height)))
            stream = BytesIO()
            sheet.crop(box).save(stream, 'WEBP', quality=87, method=3)
            data = stream.getvalue()
            filename = sha256(data).hexdigest() + '.webp'
            path = self.output / filename
            if not path.is_file():
                path.write_bytes(data)
            self.keys[key] = 'art-120d/' + filename
        return {'key': self.keys[key], 'alt': f'{label}，PDF 第{page}页'}


def photo_refs(store, clips, label):
    return [store.save(clip, label) for clip in clips if clip[4] - clip[2] >= .015]


def source_pages(clips):
    return sorted(set(clip[0] for clip in clips))


def visible_lines(lines, clips):
    return [line for line in lines if any(line.page == page and line.column == int(x0 >= .5) and
            y0 <= line.y + .002 and line.bottom <= y1 + .002 for page,x0,y0,x1,y1 in clips)]


def link_answers(parsed, found, store, source):
    rows, mismatch = [], []
    counts = Counter((question.topic[0], question.topic[1], question.number) for question in parsed)
    for question in parsed:
        chapter, point, title, *_ = question.topic
        identity = chapter, point, question.number
        reason = list(question.reasons)
        matching = found.get(identity)
        stem, options = question_text(question.text)
        shared = [clip.record() for clip in getattr(question.shared, 'clips', [])]
        own = [clip.record() for clip in question.clips]
        reviewed_shared = REVIEWED_SHARED_CLIPS.get(identity)
        if reviewed_shared:
            shared = reviewed_shared[1]
        shared_lines = list(getattr(question.shared,'text',[]))
        if reviewed_shared:
            shared_lines = visible_lines(shared_lines, shared)
        if counts[identity] != 1:
            reason.append('OCR识别到重复题号，无法确定唯一题干')
        if not matching:
            reason.append('扫描答案页未找到对应题号或答案证据存在冲突')
        if not own or len(stem) < 5:
            reason.append('题干未达到可校验的读取长度')
        if identity in REVIEWED_AMBIGUOUS:
            reason.append('人工抽样发现共用材料边界需复核')
        key = matching.get('key') if matching else None
        answer_text = matching.get('text', '').strip() if matching else ''
        answer_clips = matching.get('regions', []) if matching else []
        subparts = [int(match[1]) for raw in question.text if (match := STRUCTURE.match(compact(raw.text)))]
        if len(subparts) != len(set(subparts)):
            # Some print maps contain parenthesized labels; only ascending subpart sequences are recorded.
            subparts = []
        if key and set(options) != {'A','B','C','D'}:
            reason.append('题页未核验到完整 A–D 选项，可能在缺失页或分栏处截断')
        if key and has_mixed_options(question.text):
            reason.append('同一题干段包含两组选择项，印刷题号边界待复核')
        if shared_lines and (has_mixed_options(shared_lines) or any(is_question(line) for line in shared_lines)):
            reason.append('共用材料区混入其他题号或选择项')
        if (key and not shared and question.text and DEPENDENT.search(question.text[0].text) and
                not FRESH_QUESTION.match(compact(question.text[0].text)) and not could_contain_figure(question)):
            reason.append('题干引用的共用材料或图表未能定位')
        if not key and matching and (not answer_clips or matching.get('kind') != 'rubric' or matching.get('incompleteAnalysis')):
            reason.append('综合题缺少可核验的标准作答和点评图')
        if not key and matching and matching.get('kind') == 'rubric':
            expected_parts = set(map(int,re.findall(r'[（(]([1-5])[）)]', answer_text.partition('解题思路')[0])))
            if len(expected_parts) >= 2 and sorted(expected_parts) != subparts:
                reason.append('综合题设问与参考答案的小题序号不完整或不一致')
        if reason:
            mismatch.append({'type': 'unpaired_question', 'chapter': chapter, 'point': point, 'topic': title,
                             'number': question.number, 'question_pdf_pages': source_pages(shared+own), 'reasons': reason})
            continue
        if key:
            own = trim_choice(question, own)
            stem, trimmed_options = question_text(visible_lines(question.text, own))
            options = {letter:TRAILING_EXAM_CONTEXT.split(trimmed_options.get(letter, ''),maxsplit=1)[0].strip()
                       for letter in 'ABCD'}
        stem_images = photo_refs(store, shared + own, '共用材料及原题')
        incomplete_analysis = matching.get('incompleteAnalysis', False) or identity == (15,1,2)
        teacher_images = [] if incomplete_analysis else photo_refs(store, answer_clips, '原书答案与解析')
        if incomplete_analysis:
            mismatch.append({'type':'key_confirmed_detail_missing','chapter':chapter,'point':point,'topic':title,
                             'number':question.number,'reasons':['原书答案已核对，逐题解析缺页或边界未能定位']})
        if not stem_images or (not key and not teacher_images):
            mismatch.append({'type': 'unpaired_question', 'chapter': chapter, 'point': point, 'topic': title,
                             'number': question.number, 'reasons': ['有效题干或答案裁切区域不存在']})
            continue
        stem_ocr = '\n'.join(x.text for x in shared_lines if not BAD_OVERLAY.search(x.text))
        answer_text = '' if incomplete_analysis else '\n'.join(line for line in answer_text.splitlines() if not BAD_OVERLAY.search(line))
        cards = '\n'.join('{{image:%s}}' % i for i in range(1, len(stem_images)+1))
        solution_refs = '\n'.join('{{image:%s}}' % i for i in range(1, len(teacher_images)+1))
        module = CHAPTERS[chapter-1][0] + ' · ' + title
        rows.append({'question_id': f'geo120d-v1-c{chapter:02d}-p{point:02d}-q{question.number:02d}',
                     'subject_key': 'geo', 'module': module, 'stem': cards,
                     'options': [{'key': letter, 'text': options[letter][:140]} for letter in 'ABCD'] if key else [],
                     'answer': key or answer_text or solution_refs,
                     'analysis': (answer_text[:1000] + '\n' + solution_refs).strip(),
                     'images': stem_images, 'solution_images': teacher_images,
                     'grading_mode': 'choice' if key else 'rubric',
                     'source': {'pdf': source.name, 'chapter': chapter, 'point': point,
                                'title': title, 'printed_number': question.number, 'subparts': subparts,
                                'question_pdf_pages': source_pages(shared+own), 'answer_pdf_pages': source_pages(answer_clips),
                                'question_printed_pages': [STUDENT_PAGES[p] for p in source_pages(shared+own)],
                                'answer_printed_pages': [ANSWER_PAGES[p] for p in source_pages(answer_clips)],
                                'question_regions_normalized': shared+own,'answer_regions_normalized': answer_clips,
                                'ocr_shared_material': stem_ocr[:2500],'ocr_stem': stem[:3000], 'analysis_scope': 'exact_item',
                                'answer_evidence':matching.get('evidence'),'analysis_complete':not incomplete_analysis}})
    return rows, mismatch


def repair_shared_preview(preview, cache, store):
    changes = []
    for row in preview['questions']:
        source = row['source']
        identity = source['chapter'], source['point'], source['printed_number']
        reviewed = REVIEWED_SHARED_CLIPS.get(identity)
        if not reviewed:
            continue
        shared_count, shared = reviewed
        previous_regions = source['question_regions_normalized']
        source.pop('shared_crop_reviewed',None)
        # Each manually checked choice in this set has one independent question clip.
        if previous_regions[:-1] == shared:
            continue
        if len(previous_regions) != shared_count + 1:
            raise ValueError(f'{identity}: expected the manually verified shared layout')
        own = previous_regions[shared_count:]
        if not own:
            raise ValueError(f'{identity}: no separate question rectangle after shared crop')
        old = [image['key'] for image in row['images']]
        source['question_regions_normalized'] = shared + own
        source['question_pdf_pages'] = source_pages(shared + own)
        source['question_printed_pages'] = [STUDENT_PAGES[page] for page in source['question_pdf_pages']]
        lines = []
        for page in source_pages(shared):
            record = ocr_page(cache,page)
            record['landscape'] = True
            lines.extend(visible_lines(page_lines(record,'question'),shared))
        source['ocr_shared_material'] = '\n'.join(line.text for line in lines if not BAD_OVERLAY.search(line.text))
        row['images'] = photo_refs(store,shared + own,'共用材料及原题')
        row['stem'] = '\n'.join('{{image:%s}}' % index for index in range(1,len(row['images'])+1))
        changes.append({'id':row['question_id'],'old':old,'new':[image['key'] for image in row['images']]})
    preview['stats']['assets'] = len({im['key'] for row in preview['questions'] for key in ('images','solution_images') for im in row[key]})
    return changes


def study_days(rows):
    if len(rows) < 120:
        raise ValueError(f'Only {len(rows)} paired questions. At least 120 are required for 120 nonempty days.')
    base, remainder = divmod(len(rows), 120)
    position = 0
    for day in range(1, 121):
        count = base + (day * remainder // 120 - (day - 1) * remainder // 120)
        for row in rows[position:position+count]:
            position += 1
            row['day_index'] = day
            row['sequence'] = position


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--out', type=Path, default=Path('parsed_output'))
    parser.add_argument('--answers', type=Path)
    parser.add_argument('--ocr', action='store_true')
    parser.add_argument('--workers', type=int, default=3)
    parser.add_argument('--scan-only', action='store_true')
    parser.add_argument('--reuse-preview-crops', action='store_true', help='Reuse current preview crops only if the input scan is unchanged')
    parser.add_argument('--repair-reviewed-shared', action='store_true', help='Apply visual review crop overrides only, preserving released IDs and days')
    args = parser.parse_args()
    source = args.source or next(Path('D:/').glob('53*地理.pdf'))
    out = args.out.resolve()
    cache = out / 'geo_120d_ocr'
    out.mkdir(parents=True, exist_ok=True)
    with pymupdf.open(source) as book:
        if len(book) != 303:
            raise ValueError(f'This edition map expects 303 physical pages, found {len(book)}.')
        if args.repair_reviewed_shared:
            path = out/'geo_120d_preview.json'
            preview = json.loads(path.read_text(encoding='utf-8'))
            store = CropStore(book,out/'geo_120d_images')
            store.use_existing(preview)
            changes = repair_shared_preview(preview,cache,store)
            atomic_json(path,preview)
            print(json.dumps(changes,ensure_ascii=False))
            return
        if args.ocr:
            descriptor = SimpleNamespace(path=source, relative=source.name, subject='geo', role='combined',
                fingerprint=sha256(str(source.stat().st_size).encode()).hexdigest()[:16])
            jobs = [(descriptor,i,cache/f'geo-{i+1:04}.json') for i in range(len(book)) if not (cache/f'geo-{i+1:04}.json').exists()]
            run_ocr(cache,jobs,args.workers)
        parsed, segmentation = parse_questions(book, cache, out/'geo_120d_margin_ocr')
        if args.scan_only:
            print('Candidate questions',len(parsed),'unresolved title cuts',len(segmentation))
            for major, count in sorted(Counter(q.topic[:3] for q in parsed).items()):
                subset = [q for q in parsed if q.topic[:3] == major]
                print(major, count,'numbers',','.join(str(q.number) for q in subset),
                      'options',sum(set(question_text(q.text)[1])=={'A','B','C','D'} for q in subset))
            print(segmentation)
            atomic_json(out/'geo_120d_question_candidates.json',{'questions':[
                {'chapter':q.topic[0],'point':q.topic[1],'title':q.topic[2],'number':q.number,
                 'pages':source_pages([c.record() for c in q.clips]),'regions':[c.record() for c in q.clips],
                 'context': [c.record() for c in getattr(q.shared,'clips',[])], 'segments':[l.text for l in q.text],
                 'reasons':q.reasons,'option_keys':list(question_text(q.text)[1])} for q in parsed], 'issues':segmentation})
            return
        answer_source = args.answers or out/'geo_120d_answers.json'
        answer_index = json.loads(answer_source.read_text(encoding='utf-8'))
        found = {(a['chapter'], a['point'], a['number']):a for a in answer_index['answers']}
        store = CropStore(book, out/'geo_120d_images')
        if args.reuse_preview_crops:
            previous = json.loads((out/'geo_120d_preview.json').read_text(encoding='utf-8'))
            if previous['source'] != source.name or previous['stats']['physical_pdf_pages'] != len(book):
                raise ValueError('The previous preview has a different source')
            store.use_existing(previous)
        rows, mismatches = link_answers(parsed, found, store, source)
        missing_student = sorted(set(range(1,219)) - set(STUDENT_PAGES.values()))
        missing_answer = sorted(set(range(219,371)) - set(ANSWER_PAGES.values()))
        stats = {'physical_pdf_pages':303,'student_pdf_pages':175,'answer_pdf_pages':121,'question_candidates':len(parsed),
                 'matched_questions':len(rows),'question_types':dict(Counter(row['grading_mode'] for row in rows)),
                 'chapters':len({row['source']['chapter'] for row in rows})}
        atomic_json(out/'geo_120d_mismatch.json', {'source':source.name, 'stats':stats,
            'missing_printed_student_pages':missing_student,'missing_printed_answer_pages':missing_answer,
            'answer_index_findings':answer_index.get('issues',[]),'question_segmentation_findings':segmentation,'unpaired_items':mismatches})
        rows.sort(key=lambda row:(row['source']['chapter'],row['source']['point'],row['source']['printed_number']))
        study_days(rows)
        stats['days'] = 120
        stats['assets'] = len({image['key'] for row in rows for field in ('images','solution_images') for image in row[field]})
        atomic_json(out/'geo_120d_preview.json', {'source':source.name,'stats':stats,
                   'days':[{'day_index': day, 'question_count': sum(row['day_index']==day for row in rows)} for day in range(1,121)],
                   'questions':rows})
        print(json.dumps(stats,ensure_ascii=False))


if __name__ == '__main__':
    main()

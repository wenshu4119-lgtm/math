"""Build source-linked practice rows from the local transcriptions of the scanned books."""
from __future__ import annotations

import argparse
from bisect import bisect_right
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from functools import lru_cache, partial
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import unicodedata

import pymupdf
from PIL import Image

from parse_art_120d import SUBJECTS, atomic_json, discover

QUESTION_START = dict(cn=11, math=12, en=10, physics=13, chemistry=10, biology=12, hist=12, politics=13)
ANSWER_START = dict(cn=3, math=3, en=2, physics=2, chemistry=2, biology=2, hist=2, politics=2)
CHINESE_NUMBER = '零一二三四五六七八九十两壹贰叁肆伍陆柒捌玖拾'
NUMBER = rf'[{CHINESE_NUMBER}0-9—\-]+?'
MAIN = re.compile(rf'^(专题|主题)\s*([{CHINESE_NUMBER}0-9—\-]+)(.*)$')
SECTION = re.compile(r'^(考点|文体|话题|实验专练)\s*(\d{1,2}|I|l|i|\]|丨|川)?(.*)$')
SPECIAL = re.compile(rf'^(阶段检测[卷鬈]|新课标[靶爬]向精训|仿真[模摸]拟[卷鬈]?|综合检测[卷鬈]|高考[模拟真题]+|综合训练|微专题|考点突破|专题检测[卷鬈]|整卷训练)(?:[(]?({NUMBER})[)])?(.*)$')
GROUP = re.compile(rf'^题组([{CHINESE_NUMBER}0-9]+)(.*)$')
PART = re.compile(rf'^第([{CHINESE_NUMBER}0-9]+)部分(?:.*)?$')
PAPER_NUMBER = re.compile(r'^([1-9][0-9]?|[lI丨])\s*[.、，,·]\s*(\S.*)$')
SOLUTION_NUMBER = re.compile(r'^([1-9][0-9]?|[lI丨])\s*[.、，,·]\s*(.*)$')
RUBRIC_CUTOFF = re.compile(r'[\[【〖〔（(「]?(?:解析|详解|思路分析|解题分析)[\]】〗〕）)」]?')
LETTERS = re.compile(r'^\s*([A-G](?:\s*[、,/]?\s*[A-G]){0,4})(?=\s|[.。:：，,;；\[【〖〔（(]|$)', re.I)
ENGLISH_SECTION = re.compile(rf'^(?:[{CHINESE_NUMBER}]*[、.])?(?:[A-G][.、])?(词缀助记|词缀拓展|一词多义|派生词联动|用所给词的适当形式填空|词形转换|汉译英|英译汉|语境拓展|补全单词|选词填空|完形填空|语法填空|阅读理解|七选五|书面表达|应用文写作|读后续写|单句填空|单句语法填空|单句改错|翻译句子|语篇填空|长难句分析|词义猜测|连词成句|语篇练|基础练|提升练|对点练)$')
QUESTION_TYPE = re.compile(rf'^(?:[{CHINESE_NUMBER}]*[、.])?(单项选择题?|多项选择题?|非选择题|选择题|填空题|解答题|实验题|主观题|材料题|阅读题)(?:[(：:]|本题|$)')
FOOTER = re.compile(r'^(?:[·.—一\-]*\d{1,3}[·.—一\-]*|[—一\-]*(?:语文|数学|英语|物理|化学|生物|历史|思想政治|政治)[·.・答0-9—一\-]+|答\d{1,3})$')
BANNER = re.compile(r'答[案索]速查|正误立[现現]|详解详[析柝]|理[清青]思路|拓展思[维堆]|精准定位')
THEORY = re.compile(r'研教材|摘精华|明方法|通思路|知识梳理|核心概念')
PRACTICE = re.compile(r'巧[练綀]习|夯基础|(?:基础|提升|能力|限时|拓展|达标|综合)练$')
TRIM_LABELS = re.compile(r'[\s\W_]+', re.UNICODE)
OPTION_SINGLE = re.compile(r'(?<![A-Za-z0-9])([A-Ga-g])\s*[.、．]\s*(?=\S)')
QUESTION_SEMANTIC = re.compile(r'下列|如图|阅读|已知|根据|选择|回答|关于|计算|完成|求|证明|试[述问]|写出|判断|说明|若|设|填|分析|（20')
PASSAGE_MARK = re.compile(r'^\(([一二三四五六七八九十])\)(?:[（(]|$)')
OPTION_ONLY = re.compile(r'^(?:\d{1,2}|[Il])\s*[.、,·•]\s*A\s*[.、]', re.I)


def standard(text):
    return unicodedata.normalize('NFKC', text).replace('．', '.').replace('。 ', '。')


def compact(text):
    return re.sub(r'\s+', '', standard(text))


def number(text):
    if not text:
        return None
    if text.isdecimal():
        return int(text)
    text = text.translate(str.maketrans('两壹贰叁肆伍陆柒捌玖拾Il]丨川—-', '二一二三四五六七八九十11113一一'))
    values = dict(zip('零一二三四五六七八九', range(10)))
    if text.isdecimal():
        return int(text)
    if '十' in text:
        before, _, after = text.partition('十')
        return 10 * values.get(before, 1) + values.get(after, 0)
    return values.get(text[0])


def join_words(words):
    value = ''
    for word in words:
        text = str(word[4])
        if value and text and value[-1].isascii() and value[-1].isalnum() and text[0].isascii() and text[0].isalnum():
            value += ' '
        value += text
    return standard(value)


@dataclass(frozen=True)
class Line:
    page: int
    column: int
    columns: int
    x: float
    y: float
    right: float
    bottom: float
    text: str
    expanded: str = ''

    @property
    def width(self):
        return 1 / self.columns

    @property
    def left_offset(self):
        return self.x - self.column / self.columns

    @property
    def location(self):
        return (self.page, self.column, self.y)


def footer(text):
    return bool(FOOTER.fullmatch(compact(text)))


def column_edges(columns, code):
    if columns == 4:
        return (0, .252, .5, .733 if code == 'hist' else .741, 1)
    return (0, .5, 1) if columns == 2 else (0, 1)


def to_line(record, fragments, column, columns):
    coordinates = zip(*(raw[:4] for raw in fragments))
    x0, y0, x1, y1 = coordinates
    return Line(record['page'], column, columns, min(x0), min(y0), max(x1), max(y1), join_words(fragments))


def page_lines(record, kind):
    columns = 2 if kind == 'question' and record['landscape'] else 1 if kind == 'question' else 4 if record['landscape'] else 2
    gutters = column_edges(columns, record.get('subject'))[1:-1]
    column_rows = [[] for _ in range(columns)]
    for words in record.get('words', []):
        if not words:
            continue
        if isinstance(words[0], (int, float)):
            words = [words]
        merged = join_words(words)
        if not merged or footer(merged):
            continue
        by_col = defaultdict(list)
        if re.match(r'^(专题|主题|阶段检测|新课标|第[一二三四五]部分)', compact(merged)):
            column = bisect_right(gutters, words[0][0])
            by_col[column] = words
        else:
            for raw in words:
                middle = (raw[0] + raw[2]) / 2
                column = bisect_right(gutters, middle)
                by_col[column].append(raw)
        for column, fragments in by_col.items():
            value = to_line(record, fragments, column, columns)
            if value.y < 0.985 and value.bottom > 0.019 and not footer(value.text):
                column_rows[column].append(value)
    for rows in column_rows:
        rows.sort(key=lambda value: ((value.y + value.bottom) / 2, value.x))
        # Distinct OCR rows on the same baseline can encode separate colored headings.
        for idx, row in enumerate(rows):
            answer_number = (kind == 'answer' and re.fullmatch(r'(?:\d{1,2}|I|l)[.、,·]?\d*', compact(row.text)))
            if compact(row.text).startswith(('专题', '主题', '考点', '文体', '微专题', '话题', '实验专练')) or answer_number:
                text = row.text
                for adjacent in rows[max(0, idx - 3):idx + 4]:
                    if adjacent.x > row.right - 0.002 and abs((adjacent.y + adjacent.bottom - row.y - row.bottom) / 2) < 0.008:
                        added = compact(adjacent.text)
                        if added and (not answer_number or RUBRIC_CUTOFF.match(added)) and not re.match(r'^(?:精准|答[案索]|理清|\d)', added):
                            text += ' ' + added
                yield Line(row.page, row.column, row.columns, row.x, row.y, row.right, row.bottom, row.text, text)
            else:
                yield row


@dataclass(frozen=True)
class Context:
    part: str = ''
    main_key: str = ''
    main: str = ''
    section_key: str = ''
    section: str = ''
    group: str = ''
    exercise: str = ''
    variant: str = ''

    @property
    def key(self):
        return (self.part, self.main_key, self.section_key, self.group, self.variant, self.exercise)

    @property
    def core(self):
        return (self.main_key, self.section_key, self.group, self.variant)

    @property
    def names(self):
        values = [re.sub(r'^(专题|主题|话题|考点|文体|题组)[0-9一二三四五六七八九十]*', '', s) for s in (self.main, self.section)]
        return tuple(TRIM_LABELS.sub('', s) for s in values)

    @property
    def label(self):
        return ' · '.join(x for x in (self.main, self.section, self.group, self.variant, self.exercise) if x)


@dataclass
class Block:
    context: Context
    header: Line
    lines: list[Line] = field(default_factory=list)
    end: Line | None = None


def read_blocks(code, kind, cache):
    roles = QUESTION_START if kind == 'question' else ANSWER_START
    context = Context()
    block = None
    results = []
    for path in sorted(cache.glob(f'{code}-{kind}-*.json')):
        record = json.loads(path.read_text(encoding='utf-8'))
        if record['page'] < roles[code]:
            continue
        for line in page_lines(record, kind):
            candidate = compact(line.expanded or line.text)
            original = compact(line.text)
            values = dict(context.__dict__)
            part = PART.match(original)
            main = MAIN.match(candidate)
            special = SPECIAL.match(candidate)
            section = SECTION.match(candidate)
            group = GROUP.match(original)
            passage = PASSAGE_MARK.match(original) if code == 'en' else None
            exercise = ENGLISH_SECTION.match(original) if code == 'en' else None
            variant = re.fullmatch(r'[（(]?(基础练|提升练|拓展练|能力练|对点练|综合练)[）)]?', original)
            # Running heads and question references can reuse the same heading words.
            heading_size = len(original) <= 54 and (line.right - line.x < .3 if line.columns == 4 else True)
            if part and heading_size:
                values = dict(Context(part=f'part{number(part[1])}').__dict__)
            elif main and heading_size:
                key = f'{main[1]}{number(main[2])}'
                if key == context.main_key:
                    continue
                values = dict(Context(part=context.part, main_key=key, main=candidate).__dict__)
            elif not main and original in ('专题', '主题') and heading_size and not context.main_key:
                values = dict(Context(part=context.part, main_key=original + '1', main=candidate).__dict__)
            elif special and heading_size and len(original) < 42 and (line.x > .14 or kind == 'answer' or line.columns == 2):
                title = special[1].replace('鬈', '卷').replace('爬', '靶')
                numeric = number(special[2])
                if numeric:
                    values = dict(Context(part=context.part, main_key=f'{title}{numeric}', main=candidate).__dict__)
                else:
                    values.update(section_key=title, section=candidate, group='', variant='', exercise='')
            elif section and heading_size and (section[2] or len(original) <= 22):
                code_number = number(section[2])
                if not code_number and section[1] == '话题':
                    code_number = number(re.match(rf'^([{CHINESE_NUMBER}]+)', section[3])[1]) if re.match(rf'^([{CHINESE_NUMBER}]+)', section[3]) else None
                    if not code_number:
                        if block:
                            block.lines.append(line)
                        continue
                values.update(section_key=f'{section[1]}{code_number or 1}', section=candidate, group='', variant='', exercise='')
            elif group and heading_size and len(original) <= 20:
                values.update(group=f'题组{number(group[1])}', variant='', exercise='')
            elif passage and heading_size and not context.exercise:
                values.update(group=f'篇{number(passage[1])}')
            elif variant and heading_size:
                values.update(variant=variant[1], exercise='')
            elif exercise and heading_size:
                values.update(exercise=exercise[1])
            else:
                if block:
                    block.lines.append(line)
                continue
            context = Context(**values)
            if block:
                block.end = line
            block = Block(context, line)
            results.append(block)
    return results


@dataclass
class Item:
    number: int
    context: Context
    lines: list[Line]
    end: Line | None
    question_type: str = ''
    passage: list[Line] = field(default_factory=list)

    @property
    def first(self):
        return self.lines[0]


def markers(block, code, answer=False):
    cls = ''
    has_theory = any(THEORY.search(compact(line.text)) or PRACTICE.search(compact(line.text)) for line in block.lines[:35])
    practice = answer or code in ('cn', 'en') or not has_theory
    found = []
    excluded = []
    previous = 0
    for at, line in enumerate(block.lines):
        text = compact((line.expanded or line.text) if answer else line.text)
        if not answer and THEORY.search(text) and line.left_offset < .22 and len(text) < 25:
            practice = False
        if not answer and PRACTICE.search(text) and line.left_offset < .23 and len(text) < 30:
            practice = True
        type_match = QUESTION_TYPE.match(re.sub(r'^[=—]+(?=[、.])', '', text))
        if type_match and line.left_offset < .24:
            practice = True
            cls = type_match[1]
            continue
        if not practice or line.left_offset > (.21 if not answer else line.width * .39):
            continue
        if not answer:
            replacement = {'&': '8', '生': '4', '夕': '3', '弓': '3', 'Z': '2'}
            if text and text[0] in replacement and re.match(r'^[&生夕弓Z](?:[.、,·]?[\[(〖【]|[.、,·](?:下列|已知|若|某|设))', text):
                fixed = int(replacement[text[0]])
                if fixed in (previous + 1, 1):
                    text = replacement[text[0]] + '.' + text[1:].lstrip('.、,·')
        match = (SOLUTION_NUMBER if answer else PAPER_NUMBER).match(text.replace('•', '·'))
        if not match:
            continue
        n = number(match[1])
        first = match[2]
        if n is None or n > 80 or not first or (first[0].isdigit() and not answer and not QUESTION_SEMANTIC.search(first[:40])):
            continue
        if not answer and not (n > previous or code == 'en'):
            excluded.append(line)
            continue
        if not answer and n > previous + 6 and not QUESTION_SEMANTIC.search(first[:50]):
            continue
        if answer and re.match(r'^\d+[A-G]{1,5}(?:\d+[A-G]{1,5})*$', first) and not re.search('解析', first):
            continue
        found.append((at, n, cls))
        previous = n
    if not answer and code != 'en':
        alternate = re.compile(r'^([&@生伞弓夕乙名么ZlI丨])\s*[.、,，·]?\s*((?:[(〖【]|已知|下列|关于|根据|如图|阅读|汽车|[ABCDEF][.、]).+)')
        substitutions = {'&': 8, '生': 4, '夕': 3, '弓': 3, '乙': 2, 'Z': 2, 'l': 1, 'I': 1, '丨': 1}
        extra = []
        for (before, n1, previous_type), (after, n2, next_type) in zip(found, found[1:]):
            if n2 != n1 + 2:
                continue
            candidates = [idx for idx in range(before + 1, after)
                          if abs(block.lines[idx].left_offset - block.lines[after].left_offset) < .028
                          and (guess := alternate.match(compact(block.lines[idx].text)))
                          and substitutions.get(guess[1]) == n1 + 1]
            if len(candidates) == 1:
                extra.append((candidates[0], n1 + 1, next_type or previous_type))
        found = sorted(found + extra)
    if answer and code != 'en':
        found = ordered_answer_markers(block.lines, found)
    return found, excluded


def ordered_answer_markers(lines, found):
    """Keep printed item headings while excluding numbered formulas and rubric lists."""
    unnumbered = re.compile(r'^(?:[.、,])?[A-G]{1,4}[\[〖【(〔]?[解懈][析折柝]')
    existing = {index for index, _, _ in found}
    extra = []
    for (before, n1, _), (after, n2, _) in zip(found, found[1:]):
        if n2 <= n1 + 1 or n2 > n1 + 4:
            continue
        candidates = [
            idx for idx in range(before + 1, after)
            if idx not in existing and lines[idx].left_offset <= lines[idx].width * .26
            and unnumbered.match(compact(lines[idx].text))
        ]
        if len(candidates) == n2 - n1 - 1:
            extra.extend((idx, n1 + offset + 1, '') for offset, idx in enumerate(candidates))
    candidates = sorted(found + extra)
    if not candidates:
        return []
    paths = []
    for index, (at, n, _) in enumerate(candidates):
        line = lines[at]
        emphasis = 2 if RUBRIC_CUTOFF.search(compact(line.text)[:24]) else 0
        weight = 1.6 + emphasis - 2 * line.left_offset / line.width
        initial = weight - .35 * (n - 1)
        best = (initial, None)
        for prior in range(index):
            _, prior_n, _ = candidates[prior]
            if prior_n >= n:
                continue
            score = paths[prior][0] + weight - .25 * (n - prior_n - 1)
            if score > best[0]:
                best = (score, prior)
        paths.append(best)
    index = max(range(len(paths)), key=lambda idx: paths[idx][0])
    selected = []
    while index is not None:
        selected.append(candidates[index])
        index = paths[index][1]
    return list(reversed(selected))


def items_in(block, code, answer=False):
    found, _ = markers(block, code, answer)
    items = []
    for index, (start, n, cls) in enumerate(found):
        next_index = found[index + 1][0] if index + 1 < len(found) else len(block.lines)
        subset = block.lines[start:next_index]
        stop = block.lines[next_index] if next_index < len(block.lines) else block.end
        if not answer:
            next_type = next((index for index, line in enumerate(subset[1:], 1)
                              if QUESTION_TYPE.match(re.sub(r'^[=—]+(?=[、.])', '', compact(line.text)))
                              and line.left_offset < .23), None)
            if next_type:
                stop = subset[next_type]
                subset = subset[:next_type]
        passage = []
        if not answer and code == 'en' and OPTION_ONLY.match(compact(subset[0].text)):
            passage = block.lines[:found[0][0]]
            passage = [line for line in passage if not any(label in compact(line.text) for label in ('建议用时', '实际用时'))]
        items.append(Item(n, block.context, subset, stop, cls, passage))
    return items


def text_similarity(left, right):
    if not left or not right:
        return 0
    if left == right:
        return 1
    if min(len(left), len(right)) >= 5 and (left in right or right in left):
        return .9
    return SequenceMatcher(None, left, right, autojunk=False).ratio()


def paired_blocks(questions, answers, question_pages, answer_pages):
    eligible = [block for block in answers if len(block.lines) >= 1 and block.context.label]
    matches = {}
    for left in questions:
        context = left.context
        if not left.lines or not context.label:
            continue
        scored = []
        for right in eligible:
            candidate = right.context
            mismatch = abs(left.header.page / question_pages - right.header.page / answer_pages)
            if mismatch > .46 or (context.part and candidate.part and context.part != candidate.part):
                continue
            if context.group != candidate.group and context.group and candidate.group:
                continue
            if context.variant != candidate.variant and context.variant and candidate.variant:
                continue
            if context.exercise != candidate.exercise and (context.exercise or candidate.exercise):
                continue
            same_main = context.main_key and context.main_key == candidate.main_key
            same_section = context.section_key and context.section_key == candidate.section_key
            title, other_title = context.names, candidate.names
            section_match = text_similarity(title[1], other_title[1])
            main_match = text_similarity(title[0], other_title[0])
            if context.section_key or candidate.section_key:
                if not same_section and section_match < .72:
                    continue
                if section_match <= .28 and min(len(title[1]), len(other_title[1])) >= 5:
                    continue
                if not same_main and section_match < .65:
                    continue
            elif not same_main and main_match < .72:
                continue
            if (context.group or candidate.group or context.variant or candidate.variant) and (
                context.group != candidate.group or context.variant != candidate.variant
            ):
                continue
            score = 2 * bool(same_main) + 2 * bool(same_section) + main_match + 4.5 * section_match - 6 * mismatch
            if context.group or context.variant or context.exercise:
                score += 1.5
            if score >= 2.1:
                scored.append((score, right, section_match))
        scored.sort(key=lambda candidate: candidate[0], reverse=True)
        if scored and (len(scored) < 2 or scored[0][0] - scored[1][0] >= .65):
            matches[id(left)] = (scored[0][1], scored[0][2])
    return matches


def result_for_item(item):
    lines = item.lines
    text = '\n'.join(line.text for line in lines)
    head_text = compact(lines[0].expanded or lines[0].text)
    first = SOLUTION_NUMBER.match(head_text)
    head = first[2] if first else re.sub(r'^[.、,]', '', head_text)
    key = LETTERS.match(head)
    solution_start = RUBRIC_CUTOFF.search(head)
    rest_matches = re.findall(r'(?:故|所以|综上)[,，。]?(?:本题)?(?:正确答案(?:为|是)|答案(?:选|为|是)|选项为|选|应选)([A-G]{1,4})(?![A-Z])', compact(text))
    expected = ''.join(sorted(set(re.findall('[A-G]', key[1].upper())))) if key else ''
    confirmed = {''.join(sorted(set(value))) for value in rest_matches}
    if confirmed and expected not in confirmed:
        expected = ''
    answer = head[:solution_start.start()] if solution_start else head
    if not answer or len(answer) < 2 and not expected:
        answer = text[:360]
    analysis = text if solution_start is None else head[solution_start.end():] + '\n' + '\n'.join(line.text for line in lines[1:])
    key_confirmed = bool(expected and (expected in confirmed or (solution_start and solution_start.start() <= 5)))
    return expected, key_confirmed, answer[:900], analysis.strip()[:6000]


def printed_options(item, code):
    joined = ' '.join(line.text for line in item.lines)
    letters = sorted(set(match[1].upper() for match in OPTION_SINGLE.finditer(joined)))
    if letters == list('ABCD') or code == 'en' and letters == list('ABC') or letters == list('ABCDE') or letters == list('ABCDEFG'):
        return letters
    if item.question_type in ('单项选择题', '多项选择题', '选择题') and code not in ('en', 'cn') and set(letters) <= set('ABCD') and len(letters) >= 3:
        return list('ABCD')
    return []


def block_item(block):
    lines = [
        line for line in block.lines
        if not BANNER.search(compact(line.text)) and not any(fragment in compact(line.text) for fragment in ('建议用时', '实际用时'))
    ]
    if not lines:
        return None
    return Item(1, block.context, lines, block.end)


def question_items(block, code):
    items = items_in(block, code)
    if code != 'en' or not block.context.exercise:
        return items
    exercise = block.context.exercise
    if exercise == '语境拓展':
        return items
    grouped = exercise in ('完形填空', '阅读理解', '七选五', '语法填空', '选词填空', '补全单词', '书面表达', '应用文写作', '读后续写', '一词多义')
    if grouped or not items:
        group = block_item(block)
        return [group] if group and len(group.lines) >= 2 else []
    return items


@lru_cache(maxsize=16)
def open_scan(path):
    return pymupdf.open(path)


def crop_regions(item, code):
    groups = defaultdict(list)
    for line in item.lines:
        groups[(line.page, line.column, line.columns)].append(line)
    for index, ((page, column, total), lines) in enumerate(groups.items()):
        lowest, highest = min(line.y for line in lines), max(line.bottom for line in lines)
        leftmost = min(line.x for line in lines)
        rightmost = max(line.right for line in lines)
        # The full item width retains figures and formula layout absent from the OCR words.
        left = min(leftmost - .018, .020)
        right = max(rightmost + .013, .980)
        if total > 1:
            edges = column_edges(total, code)
            left = edges[column] + .0025
            right = edges[column + 1] - .0025
        top = lowest - .003
        bottom = highest + .011
        if not index:
            top = item.first.y - .0015
        if item.end and (page, column) == (item.end.page, item.end.column) and item.end.y >= highest - .007:
            bottom = min(item.end.y - .004, max(bottom, item.end.y - .012))
        if right - left >= .08 and bottom - top >= .006:
            yield page, tuple(max(0, min(1, v)) for v in (left, top, right, bottom))


def write_crops(path, item, output, label, code=None):
    crops = []
    with_facts = []
    for page_index, box in crop_regions(item, code):
        page = open_scan(path)[page_index - 1]
        rect = pymupdf.Rect(*(coord * (page.rect.width if i % 2 == 0 else page.rect.height) for i, coord in enumerate(box)))
        pixmap = page.get_pixmap(dpi=170, clip=rect)
        image = Image.frombytes('RGB', (pixmap.width, pixmap.height), pixmap.samples)
        data = BytesIO()
        image.save(data, 'WEBP', quality=83, method=3)
        raw = data.getvalue()
        name = sha256(raw).hexdigest() + '.webp'
        destination = output / name
        if not destination.exists():
            destination.write_bytes(raw)
        crops.append({'key': 'art-120d/' + name, 'alt': f'{label}原书第 {page_index} 页'})
        with_facts.append({'page': page_index, 'box': [round(value, 5) for value in box]})
    return crops, with_facts


def source_reference(path, item):
    return {'file': path.name, 'page': item.first.page, 'column': item.first.column + 1, 'printed_number': item.number,
            'module': item.context.label}


def match_items(code, question_path, answer_path, cache, images, make_images):
    questions = read_blocks(code, 'question', cache)
    answers = read_blocks(code, 'answer', cache)
    pairs = paired_blocks(questions, answers, len(open_scan(question_path)), len(open_scan(answer_path)))
    rows, mismatches = [], []
    recognized, grouped_answers = 0, 0
    for block in questions:
        question_set = question_items(block, code)
        recognized += len(question_set)
        match = pairs.get(id(block))
        if match is None:
            for item in question_set:
                mismatches.append({'issue': 'no_unambiguous_answer_module', **source_reference(question_path, item)})
            continue
        solution_block, title_match = match
        answer_items = items_in(solution_block, code, answer=True)
        answer_map = defaultdict(list)
        for entry in answer_items:
            answer_map[entry.number].append(entry)
        for before, after in zip(question_set, question_set[1:]):
            if code != 'en' and 1 < after.number - before.number <= 12:
                for missing in range(before.number + 1, after.number):
                    mismatches.append({'issue': 'question_number_not_ocr_segmented', **source_reference(question_path, before),
                                       'printed_number': missing, 'next_page': after.first.page})
        unseen = Counter()
        for item in question_set:
            source = source_reference(question_path, item)
            if code == 'en' and OPTION_ONLY.match(compact(item.first.text)) and len(item.passage) < 3:
                mismatches.append({'issue': 'missing_shared_english_passage', **source})
                continue
            option_labels = printed_options(item, code)
            is_english_group = code == 'en' and item is not None and len(question_set) == 1 and bool(block.context.exercise) and (
                block.context.exercise in ('完形填空', '阅读理解', '七选五', '语法填空', '选词填空', '补全单词', '书面表达', '应用文写作', '读后续写', '一词多义')
                or not items_in(block, code)
            )
            unseen[item.number] += 1
            options = []
            mode = 'rubric'
            if not is_english_group and len(answer_map.get(item.number, [])) == 1 and unseen[item.number] == 1:
                solution = answer_map[item.number][0]
                key, confirmed, answer, analysis = result_for_item(solution)
                if key and set(key) <= set(option_labels) and confirmed:
                    mode = 'choice'
                    answer = key
                    options = [f'{letter}. 见原题选项' for letter in option_labels]
                elif option_labels and not key and code not in ('cn', 'en'):
                    mismatches.append({'issue': 'choice_answer_needs_review', **source, 'answer_page': solution.first.page})
                if len(analysis) < 7:
                    mismatches.append({'issue': 'detailed_analysis_needs_review', **source, 'answer_page': solution.first.page})
                scope = 'question'
            else:
                solution = block_item(solution_block)
                if solution is None or len(solution.lines) < 2:
                    mismatches.append({'issue': 'missing_answer_content', **source, 'answer_page': solution_block.header.page})
                    continue
                if not is_english_group:
                    mismatches.append({'issue': 'answer_not_individually_segmented', **source, 'answer_page': solution.first.page})
                scope = 'exercise' if is_english_group else 'module'
                grouped_answers += 1
                answer = f'见原书{solution.first.page}页起{"本练习" if is_english_group else f"第 {item.number} 题"}参考答案'
                analysis = ''
            if not make_images:
                rows.append({'grading_mode': mode, 'scope': scope})
                continue
            question_images, question_regions = write_crops(question_path, item, images, '学生版', code)
            if len(item.passage) >= 3:
                reader = Item(item.number, item.context, item.passage, question_set[0].first)
                shared_images, shared_regions = write_crops(question_path, reader, images, '阅读材料', code)
                question_images = shared_images + question_images
                question_regions = shared_regions + question_regions
            solution_images, solution_regions = write_crops(answer_path, solution, images, '教师版', code)
            if not question_images or not solution_images:
                mismatches.append({'issue': 'source_crop_has_no_content', **source})
                continue
            def image_tokens(metadata):
                return '\n'.join('{{image:' + str(index) + '}}' for index in range(1, len(metadata) + 1))
            source.update(question_regions=question_regions, answer_file=answer_path.name, answer_regions=solution_regions,
                          analysis_scope=scope, ocr='windows-zh-Hans-CN')
            label = block.context.label or SUBJECTS[code]
            marker = f'原题第 {item.number} 题' if not is_english_group else '原题练习'
            if mode == 'choice' and len(answer) > 1:
                marker += '（多选）'
            first = PAPER_NUMBER.match(compact(item.first.text))
            lead = first[2] if first else ''
            if code in ('math', 'physics', 'chemistry', 'biology') or is_english_group or len(lead) < 8:
                lead = ''
            stem = marker + ('\n' + lead[:140] if lead else '') + '\n' + image_tokens(question_images)
            analysis = image_tokens(solution_images) + ('\n' + analysis[:350] if code in ('cn', 'en', 'hist', 'politics') and analysis else '')
            signature = f'{question_path.name}:{item.first.page}:{item.first.column}:{item.first.y:.5f}:{item.number}'
            rows.append({
                'question_id': f'art120d-{code}-' + sha256(signature.encode()).hexdigest()[:18], 'subject_key': code,
                'module': label, 'stem': stem, 'options': options, 'answer': answer if answer.strip() else '见教师版原书答案',
                'analysis': analysis, 'images': question_images, 'solution_images': solution_images,
                'grading_mode': mode, 'source': source,
            })
    return rows, mismatches, {'recognized_question_units': recognized, 'paired_rows': len(rows),
                              'grouped_answer_rows': grouped_answers, 'mismatches': dict(Counter(report['issue'] for report in mismatches)),
                              'grading_modes': dict(Counter(row['grading_mode'] for row in rows))}


def process_subject(book, cache, images, make_images):
    return match_items(*book, cache, images, make_images)


def inventory(source, books):
    book_map = {path: kind for _, question, answer in books for kind, path in (('题册', question), ('答案册', answer))}
    files = []
    exact = {}
    for path in sorted(p for p in source.rglob('*') if p.is_file()):
        role = book_map.get(path, '不同版式的重复题册' if path.suffix.lower() == '.pdf' else '宣传图片')
        record = {'path': path.relative_to(source).as_posix(), 'bytes': path.stat().st_size, 'role': role}
        if path.suffix.lower() == '.pdf':
            with pymupdf.open(path) as pdf:
                record['pages'] = len(pdf)
                record['image_only_samples'] = all(not pdf[index].get_text().strip() for index in {0, len(pdf) // 2, len(pdf) - 1})
        if path.suffix.lower() != '.pdf' or path.stem.endswith('(1)') or '英语' in path.parent.name:
            with path.open('rb') as handle:
                digest = sha256()
                for buf in iter(lambda: handle.read(1024 * 1024), b''):
                    digest.update(buf)
            key = digest.hexdigest()
            if key in exact:
                record['duplicate_of'] = exact[key]
            else:
                exact[key] = record['path']
        files.append(record)
    for record in files:
        if '(1).pdf' not in record['path']:
            continue
        original = record['path'].replace('(1).pdf', '.pdf')
        canonical = next((other for other in files if other['path'] == original and other.get('duplicate_of') == record['path']), None)
        if canonical:
            canonical.pop('duplicate_of')
            record['duplicate_of'] = original
        record['role'] = '逐字节重复文件' if record.get('duplicate_of') else '未归类的 PDF 文件'
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path('D:/高考基础题'))
    parser.add_argument('--output', type=Path, default=Path('parsed_output'))
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--inspect', action='store_true')
    parser.add_argument('--inventory-only', action='store_true')
    parser.add_argument('--count-only', action='store_true')
    parser.add_argument('--allow-pilot', action='store_true')
    parser.add_argument('--workers', type=int, default=4)
    args = parser.parse_args()
    books = list(discover(args.source))
    cache = args.cache or args.output / 'art_120d_windows_ocr'
    if args.inspect:
        for code, _, _ in books:
            for kind in ('question', 'answer'):
                blocks = read_blocks(code, kind, cache)
                print(code, kind, len(blocks))
                for block in blocks[:25]:
                    items = items_in(block, code, kind == 'answer')
                    print(block.header.page, block.context.key, block.context.label, ','.join(str(item.number) for item in items))
        return
    args.output.mkdir(parents=True, exist_ok=True)
    if args.inventory_only:
        atomic_json(args.output / 'art_120d_inventory.json', {'subjects': SUBJECTS, 'files': inventory(args.source, books)})
        return
    expected = sum(len(open_scan(path)) for _, question, answer in books for path in (question, answer))
    cached = len(list(cache.glob('*.json')))
    if cached != expected and not args.allow_pilot and not args.count_only:
        raise SystemExit(f'OCR is incomplete ({cached}/{expected} pages).')
    images = args.output / 'art_120d_images'
    if not args.count_only:
        images.mkdir(exist_ok=True)
    all_rows, all_mismatches = [], []
    subjects = []
    empty_days = []
    run = partial(process_subject, cache=cache, images=images, make_images=not args.count_only)
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for (code, _, _), (rows, mismatches, metrics) in zip(books, pool.map(run, books)):
            daily = Counter()
            for index, row in enumerate(rows):
                row['sequence'] = index + 1
                row['day_index'] = (index * 120) // len(rows) + 1
                daily[row['day_index']] += 1
            missing = sorted(set(range(1, 121)) - daily.keys())
            if missing:
                empty_days.append(code)
            metrics.update(subject_key=code, subject=SUBJECTS[code], daily_min=min(daily.get(day, 0) for day in range(1, 121)),
                           daily_max=max(daily.values(), default=0), available_days=len(daily), scheduled_rows=len(rows))
            subjects.append(metrics)
            print(json.dumps(metrics, ensure_ascii=False), flush=True)
            all_rows.extend(rows)
            all_mismatches.extend(dict(report, subject_key=code) for report in mismatches)
    if args.count_only:
        return
    mismatch_report = {'ocr_expected_pages': expected, 'ocr_cached_pages': cached, 'subjects': subjects, 'records': all_mismatches,
                       'formula_policy': '扫描件中的公式与图表保留原版 WebP 裁切。没有可验证文本层的公式不作为 KaTeX 或精确答案发布。'}
    atomic_json(args.output / 'basic_120d_mismatch.json', mismatch_report)
    atomic_json(args.output / 'art_120d_preview.json', {
        'status': 'pilot' if cached != expected or empty_days else 'candidate',
        'training_weekdays': ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        'monday': '复盘', 'subjects': subjects,
        'samples': {f'Day {day}': [row for row in all_rows if row['day_index'] == day] for day in (1, 60, 120)},
    })
    if cached != expected or empty_days:
        raise SystemExit(f'Release dataset not written: OCR {cached}/{expected}, incomplete subjects {empty_days}.')
    atomic_json(args.output / 'art_120d_questions.json', all_rows)


if __name__ == '__main__':
    main()

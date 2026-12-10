"""Build contextual 100-day knowledge cards from the original teacher/student books."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass, field
from hashlib import sha256
from io import BytesIO
import json
import math
from pathlib import Path
import re
import sys
import unicodedata
from zipfile import ZipFile, ZIP_STORED

from lxml import etree
import parse_art_100d as source
from parse_art_100d import BLANK, SUBJECTS, Block, Part

BATCH = 'art_100d_v2'
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
CHINESE = '一二三四五六七八九十百零两'
HEAD_STYLE = re.compile(r'(?:heading|标题)\s*([1-3])$', re.I)
CHAPTER = re.compile(rf'^(?:§\s*\d+|第\s*[{CHINESE}0-9]+\s*[章节课单元篇]|(?:必修\s*)?book\s*\d+\s+(?:welcome unit|unit\s*\d+)|(?:welcome\s+unit|unit\s*\d+)\b)', re.I)
DIVISION = re.compile(rf'^(?:专题\s*[{CHINESE}0-9]+|课时\s*[{CHINESE}0-9]+|统编版(?:选择性)?必修[上下中]册.*|《[^》]{{1,46}}》$|(?:必背)?知识(?:点|清单)\s*[{CHINESE}0-9]+\s*[:：]|(?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+|[IVX]{{1,5}})[、.．]|[{CHINESE}]+[、.．])', re.I)
CN_DIVISION = re.compile(rf'^[（(][{CHINESE}]+[）)]\s*([\u3400-\u9fff]{{2,22}})(?:\s*[:：]|$)')
ARABIC = re.compile(r'^\s*(\d{1,2})[.．、](?!\s*\d)\s*(.*)$', re.S)
ENGLISH_NUMBERED = re.compile(r'^\s*(\d{1,2})\s+([A-Za-z][^\n]*)$')
CIRCLED = re.compile(r'^[①-⑳]')
PART_MARKER = re.compile(r'^\s*(?:[①-⑳]|[（(]\s*[0-9]{1,2}\s*[）)]|[0-9]{1,2}[.．、])\s*')
OVERLAY = re.compile(r'^\s*eq\s+\\o\s*\(\s*(.+?)\s*,\s*\\s\\do\s*\d+\s*\((.*?)\)\s*\)\s*$', re.I | re.S)
LEAD_VOCAB = re.compile(r"^(\s*(?:\d{1,3}(?:[.．、)]\s*|\s+))?)([a-zA-Z][a-zA-Z'’_/ .\-]*?)(?=\s+(?:(?:n|v|adj|adv|prep|vt|vi|pron|conj|det|modal|num)[.．]|[\u3400-\u9fff])|[\u3400-\u9fff])")
PHRASE = re.compile(r'(?:称为|称作|叫做|叫作|定义为|标志着|根本原因是|本质是|关键是|目的在于|形成了|建立了|实行了|提出了|位于|分布于|表现为|产生于)([\u3400-\u9fff]{2,20})(?=[，。；：！？、,;:！?]|$)')
QUOTED = re.compile(r'[“「]([\u3400-\u9fffA-Za-z0-9]{2,18})[”」]')
SEGMENT = re.compile(r'[\u3400-\u9fff]{3,17}(?=[，。；：！？、,;:!?]|$)')
WORD_BLANK = re.compile(r'[（(](?:[ \t\u3000\xa0]{2,}|[\t\u3000]+)[）)]')
GOOD_STUDENT_HINT = re.compile(r'[\u3400-\u9fff]{2}|[A-Za-z]{2,}')
AD = re.compile(r'^(?:姓名|班级|日期|得分|学号)[：:]|^(?:每日积累|知识点清单|目\s*录|目录\s*CONTENTS)$|微信|关注.{0,12}(?:获|领)取|版权声明|百度网盘|^第\s*\d+\s*页')
HEADER_CELLS = {'普通表达', '高级表达', '表达类别', '基本含义', '类型', '定义', '特征', '特点', '分类', '概念',
                '地位', '时间', '地点', '原因', '影响', '作用', '意义', '内容', '名称', '备注', '比较', '术语',
                '概念说明', '常见形式', '类别', '主要内容', '版本', '题号', '标题', '项目', '拓展', '对象'}


@dataclass
class Card:
    chapter: str
    section: str
    title: str
    blocks: list[Block] = field(default_factory=list)


def xml_headings(archive, document):
    levels = {}
    if 'word/styles.xml' in archive.namelist():
        styles = source.xml(archive.read('word/styles.xml'))
        for style in styles.iter(W + 'style'):
            style_name = style.find(W + 'name')
            caption = style_name.get(W + 'val', '') if style_name is not None else ''
            marker = HEAD_STYLE.fullmatch(caption)
            if marker:
                levels[style.get(W + 'styleId')] = int(marker[1])
    changed = False
    for paragraph in document.iter(W + 'p'):
        props = paragraph.find(W + 'pPr')
        if props is not None:
            style = props.find(W + 'pStyle')
            outline = props.find(W + 'outlineLvl')
            level = (int(outline.get(W + 'val')) + 1 if outline is not None and (outline.get(W + 'val', '')).isdigit()
                     else levels.get(style.get(W + 'val')) if style is not None else None)
            if level in (1, 2, 3):
                if style is None:
                    style = etree.SubElement(props, W + 'pStyle')
                style.set(W + 'val', f'art-v2-heading-{level}')
                changed = True
    return changed


def decode_english_fields(document):
    decoded = 0
    for paragraph in document.iter(W + 'p'):
        field_runs = []
        instruction = []
        for run in list(paragraph):
            if run.tag != W + 'r':
                continue
            field = run.find(W + 'fldChar')
            field_type = field.get(W + 'fldCharType') if field is not None else None
            if field_type == 'begin':
                field_runs = [run]
                instruction = []
            elif field_runs:
                field_runs.append(run)
                instruction.extend(node.text or '' for node in run.findall(W + 'instrText'))
                if field_type == 'end':
                    match = OVERLAY.fullmatch(''.join(instruction))
                    cached_result = any(any(text.text for text in entry.findall(W + 't')) for entry in field_runs)
                    if match and not cached_result and match[1].strip():
                        value = etree.Element(W + 'r')
                        if match[2].strip() in ('谓语', '系动词'):
                            properties = etree.SubElement(value, W + 'rPr')
                            etree.SubElement(properties, W + 'color').set(W + 'val', '0070C0')
                            etree.SubElement(properties, W + 'u').set(W + 'val', 'single')
                        etree.SubElement(value, W + 't').text = match[1].strip()
                        paragraph.insert(paragraph.index(field_runs[0]), value)
                        for entry in field_runs:
                            paragraph.remove(entry)
                        decoded += 1
                    field_runs = []
    return decoded


def read_edition(path, display, role, subject, assets):
    if path.suffix.lower() == '.pdf':
        return source.read_pdf(path, display, role, assets)
    with ZipFile(path) as archive:
        document = source.xml(archive.read('word/document.xml'))
        changed = xml_headings(archive, document)
        decoded = decode_english_fields(document) if subject == 'en' else 0
        assets.stats['english_overlay_fields'] += decoded
        if changed or decoded:
            file = BytesIO()
            with ZipFile(file, 'w', compression=ZIP_STORED) as prepared:
                for member in archive.namelist():
                    data = etree.tostring(document, encoding='UTF-8') if member == 'word/document.xml' else archive.read(member)
                    prepared.writestr(member, data)
            return source.read_docx(file, display, role, assets)
    return source.read_docx(path, display, role, assets)


def meaningful(text):
    return len(re.findall(r'[\u3400-\u9fffA-Za-z0-9]', PART_MARKER.sub('', text)))


def normalize_spacing(value):
    return re.sub(r'[ \u00a0\u3000\t]{2,}', ' ', value).strip()


def useful(block):
    value = block.text()
    if AD.search(value) and not re.search(r'文化|经济|政治|生活|社会|知识', value[:25]):
        return False
    if any(part.kind in ('image', 'math') for part in block.parts):
        return True
    if meaningful(value) >= 4:
        return True
    if block.style == 'table-row' and any(char.isalnum() for char in value):
        return True
    return bool(re.fullmatch(r'[\u3400-\u9fff]{2,3}[。!！]?', value) and not re.match(r'^(?:答案|详解|目录|序号)$', value.rstrip('。!！')))


def first_label(value, subject, supplemental=False):
    matched = ARABIC.match(value) or (ENGLISH_NUMBERED.match(value) if subject == 'en' else None)
    if not matched or CIRCLED.match(value):
        return ''
    body = matched[2].strip()
    if not body or re.match(r'^\$|^[A-H]\.', body):
        return ''
    if subject == 'en':
        voc = LEAD_VOCAB.match(body)
        if voc and re.search(r'[\u3400-\u9fff]', body):
            return normalize_spacing(voc[2]).replace('_', ' ')
        if re.match(r'^(?:S\s*V|[A-Za-z0-9]+\s*[－—].*[\u3400-\u9fff])', body) or re.match(r'^[\u3400-\u9fff]{2,20}[:：]?', body):
            return normalize_spacing(re.split(r'[。；;]', body, 1)[0])[:62]
        return ''
    if re.search(r'[：:]', body):
        label = re.split(r'[：:]', body, 1)[0]
        if 2 <= meaningful(label) <= 35 and not re.search(r'[。，；！？]', label):
            return normalize_spacing(label)
    if len(body) <= 60 and not re.search(r'[。；！？]|\s\$|\{\{', body):
        return normalize_spacing(body)
    if subject in ('hist', 'geo', 'politics') and len(body) <= 100:
        first_phrase = re.split(r'[，。；！？]', body, 1)[0]
        return normalize_spacing(first_phrase) if 3 <= meaningful(first_phrase) <= 18 else ''
    if subject == 'math' and supplemental:
        named = PHRASE.search(body)
        if named:
            return named[1]
        return '知识点 ' + matched[1]
    return ''


def split_cards(blocks, pair):
    cards = []
    chapter = pair.chapter
    section = ''
    card = Card(chapter, section, '')
    previous_was_table = False
    supplemental = pair.subject == 'math' and pair.student is None

    def flush():
        if card.blocks:
            cards.append(card)

    for block in blocks:
        text = normalize_spacing(block.text())
        if not useful(block):
            continue
        formula = any(part.kind in ('math', 'blank') for part in block.parts)
        exact_heading = block.style.startswith('art-v2-heading-') and not CIRCLED.match(text)
        division = (DIVISION.match(text) or (re.fullmatch(r'【[^】]{2,36}】', text) if supplemental else None)) if not formula else None
        outline = ((CHAPTER.match(text) and not CIRCLED.match(text)) or block.style == 'art-v2-heading-1') and len(text) <= 110 and not formula
        cn_sub = CN_DIVISION.match(text) if pair.subject == 'cn' and not formula else None
        if outline:
            flush()
            chapter = text
            section = ''
            card = Card(chapter, section, '', [Block([part for part in block.parts if part.kind == 'image'], block.position, block.style)]
                        if any(part.kind == 'image' for part in block.parts) else [])
        elif (exact_heading or division or cn_sub) and len(text) <= 110:
            flush()
            section = text if not cn_sub else cn_sub[1]
            has_content = bool(cn_sub and text[cn_sub.end():].strip())
            card = Card(chapter, section, '', [block] if has_content else [])
        else:
            title = first_label(text, pair.subject, supplemental)
            if CIRCLED.match(text) or block.style == 'table-row':
                title = ''
            if title and title != card.title and (card.blocks or not card.title):
                flush()
                card = Card(chapter, section, title)
            elif pair.subject == 'cn' and not CIRCLED.match(text) and re.match(r'^\[[^\]]{2,12}\]', text) and len(card.blocks) >= 4:
                # Consecutive source glossary entries form a card beneath the same section.
                flush()
                card = Card(chapter, section, '')
            elif previous_was_table and pair.subject == 'cn' and block.style != 'table-row' and len(card.blocks) >= 8 and len(text) > 20:
                flush()
                card = Card(chapter, section, '')
            card.blocks.append(block)
        previous_was_table = block.style == 'table-row'
    flush()
    return cards


def clean_blanks(block):
    value = []
    for part in block.parts:
        if part.kind == 'text' and WORD_BLANK.search(part.value):
            cursor = 0
            for match in WORD_BLANK.finditer(part.value):
                value.append(Part(part.value[cursor:match.start() + 1], marked=part.marked))
                value.append(Part('', 'blank'))
                cursor = match.end() - 1
            value.append(Part(part.value[cursor:], marked=part.marked))
        else:
            value.append(part)
    return Block(value, block.position, block.style, block.chapter, block.section)


def clip_range(block, begin, end):
    result = []
    cursor = 0
    for part in block.parts:
        shown = source.SEPARATOR if part.kind == 'image' else source.HOLDING if part.kind == 'blank' else part.value
        next_pos = cursor + len(shown)
        if next_pos > begin and cursor < end:
            if part.kind in ('image', 'blank', 'math'):
                if begin > cursor or end < next_pos:
                    return None
                result.append(part)
            else:
                result.append(Part(shown[max(begin - cursor, 0):min(end - cursor, len(shown))], marked=part.marked))
        cursor = next_pos
    return result


def exact_answer(value):
    return source.good_answer(value) and bool(re.search(r'[\u3400-\u9fffA-Za-z0-9$]', value))


def valid_blank_plan(parts, answers):
    content, _ = source.inline_content(parts)
    if not answers or not all(exact_answer(answer) for answer in answers) or content.count(BLANK) != len(answers):
        return False
    if re.search(r'\{\{blank\}\}[\s\-＿]*\{\{blank\}\}', content):
        return False
    return bool(GOOD_STUDENT_HINT.search(content.replace(BLANK, '')))


def is_table_header(block):
    cells = [normalize_spacing(cell) for cell in block.text().split('｜')]
    return block.style == 'table-row' and len(cells) > 1 and all(cell in HEADER_CELLS for cell in cells)


def contextual_span(block, subject, aggressive=False, ask_meaning=False):
    displayed = ''.join(source.SEPARATOR if part.kind == 'image' else part.value for part in block.parts)
    if not displayed.strip() or not GOOD_STUDENT_HINT.search(displayed):
        return None
    if subject == 'en':
        voc = LEAD_VOCAB.match(displayed)
        if voc and re.search(r'[\u3400-\u9fff]{2}', displayed[voc.end(2):]) and len(voc[2].split()) <= 8:
            if ask_meaning:
                hint = re.search(r'[\u3400-\u9fff]{2,16}(?=[，。；！？，,;:!?）)]|$)', displayed[voc.end(2):])
                if hint and exact_answer(hint[0]):
                    return voc.end(2) + hint.start(), voc.end(2) + hint.end(), False
            return voc.start(2), voc.end(2), True
    for pattern in (PHRASE, QUOTED):
        hit = next((match for match in pattern.finditer(displayed) if exact_answer(match[1])), None)
        if hit:
            return hit.start(1), hit.end(1), False
    label = re.search(r'[：:]\s*([^。；;！？\n｜$]{2,24})(?=[。；;！？\n｜]|$)', displayed)
    if label and exact_answer(label[1].strip()) and meaningful(displayed[:label.start(1)]) >= 3:
        return label.start(1), label.end(1), False
    if aggressive:
        spans = [match for match in SEGMENT.finditer(displayed) if match.start() >= 5 and exact_answer(match[0])]
        if spans:
            candidate = max(spans, key=lambda match: (len(match[0]), match.start()))
            return candidate.start(), candidate.end(), False
        formulas = [match for match in re.finditer(r'\$[^$\n]+\$', displayed) if exact_answer(match[0])]
        if formulas and meaningful(displayed) >= 9:
            formula = formulas[-1]
            return formula.start(), formula.end(), False
        if subject == 'en' and len(re.findall(r'[A-Za-z]+', displayed)) >= 5:
            words = [match for match in re.finditer(r'\b[A-Za-z]{5,}\b', displayed) if match.start() >= 5
                     and match[0].casefold() not in {'would', 'should', 'could', 'there', 'their', 'which', 'while', 'these', 'those'}]
            if words:
                word = words[-1]
                return word.start(), word.end(), False
    return None


def generated_line(block, subject, aggressive=False, marked_only=False, ask_meaning=False):
    if is_table_header(block):
        return block.parts, [], True
    if len(block.parts) == 1 and block.parts[0].kind == 'text' and '{{blank}}' in block.parts[0].value:
        raise ValueError('Source text unexpectedly contains a render sentinel')
    out, answers, pending = [], [], []

    def flush():
        if pending:
            answer = ''.join(part.value for part in pending).strip()
            if exact_answer(answer) and len(answer) <= 72 and not any(part.kind == 'image' for part in pending):
                out.append(Part('', 'blank'))
                answers.append(answer)
            else:
                out.extend(pending)
            pending.clear()

    for part in block.parts:
        if not ask_meaning and part.marked and part.kind in ('text', 'math'):
            pending.append(part)
        else:
            flush()
            out.append(part)
    flush()
    supplied = meaningful(block.text())
    removed = sum(meaningful(answer) for answer in answers)
    if len(answers) <= 8 and removed <= max(16, int(supplied * .68)) and valid_blank_plan(out, answers):
        manual = any('$' in answer or re.search(r'[/／;；]|[\u3400-\u9fff]{19,}', answer) for answer in answers)
        return out, answers, not manual
    if marked_only:
        return block.parts, [], True
    span = contextual_span(block, subject, aggressive, ask_meaning)
    if span:
        start, end, automatic = span
        before, selected, after = (clip_range(block, *area) for area in ((0, start), (start, end), (end, math.inf)))
        if before is not None and selected and after is not None:
            answer = ''.join(part.value for part in selected).strip().replace('_', ' ') if subject == 'en' and automatic else ''.join(part.value for part in selected).strip()
            parts = before + [Part('', 'blank')] + after
            if valid_blank_plan(parts, [answer]):
                return parts, [answer], automatic
    return block.parts, [], True


def restore_original_student(block, index, students, old, raw_used):
    if is_table_header(block):
        return None
    entry = old.get(block.position)
    if entry and entry['source']['pairing'] == 'source_pair' and entry['answers']:
        contents = []
        last = 0
        for token in re.finditer(r'\{\{(?:image:(\d+)|blank)\}\}', entry['student_test_content']):
            contents.append(Part(entry['student_test_content'][last:token.start()]))
            contents.append(Part(entry['student_images'][int(token[1])-1].replace('https://art.mrxu.uk/', 'https://mrxu.uk/'), 'image') if token[1] else Part('', 'blank'))
            last = token.end()
        contents.append(Part(entry['student_test_content'][last:]))
        if valid_blank_plan(contents, entry['answers']):
            raw_used.add(entry['source']['student_entry'])
            return contents, entry['answers'], entry['source']['student_entry']
    for delta in (0, -1, 1, -2, 2, -3, 3):
        candidate = students.get(block.position + delta)
        if candidate is None or candidate.position in raw_used or candidate.style != block.style:
            continue
        if not any(part.kind == 'blank' for part in candidate.parts):
            continue
        keys = source.fit_student(block, candidate)
        if keys and valid_blank_plan(candidate.parts, keys):
            raw_used.add(candidate.position)
            return candidate.parts, keys, candidate.position
    return None


def join_paragraphs(lines):
    parts = []
    for line in lines:
        if not line:
            continue
        if parts:
            parts.append(Part('\n'))
        parts.extend(line)
    return parts


def answer_label(value):
    return re.sub(r'[\W_]+', '', unicodedata.normalize('NFKC', PART_MARKER.sub('', value)).casefold())


def title_reveals_answer(title, answers):
    label = answer_label(title)
    if label and any(label == answer_label(answer) for answer in answers):
        return True
    return any(re.fullmatch(r'[A-Za-z][A-Za-z -]{2,45}', answer.strip().replace('_', ' ')) and
               re.search(r'(?<![A-Za-z])' + re.escape(answer.strip().replace('_', ' ')) + r'(?![A-Za-z])',
                         title.replace('_', ' '), re.I) for answer in answers)


def student_title(card, pair, keys):
    for label in (card.title, card.section, card.chapter, pair.volume, SUBJECTS[pair.subject] + '知识清单'):
        if label and not title_reveals_answer(label, keys):
            return label
    return SUBJECTS[pair.subject] + '练习'


def student_heading(label, subject, keys, student_text):
    if subject != 'en':
        return label
    if any(re.fullmatch(r"[A-Za-z][A-Za-z’' _.\-/]{1,50}", key) for key in keys) and re.search(r'[\u3400-\u9fff]{2}', student_text):
        return label.replace('英译汉', '按中文释义填英文')
    return label


def card_payload(card, pair, student_blocks, old_items, used):
    if not card.blocks:
        return None
    title_lines = list(dict.fromkeys(label for label in (card.chapter, card.section) if label))
    if card.title and card.title not in title_lines and not source.normalize(card.blocks[0].text()).startswith(source.normalize(card.title)):
        if not any(card.title in block.text()[:80] for block in card.blocks[:1]):
            title_lines.append(card.title)
    lines = []
    references = []
    all_automatic = True
    for index, block in enumerate(card.blocks):
        matched = restore_original_student(block, index, student_blocks, old_items, used)
        if matched:
            parts, answers, ref = matched
            references.append(ref)
            generated = (parts, answers, True)
        else:
            generated = generated_line(block, pair.subject, marked_only=True)
        lines.append(generated)
    if not any(keys for _, keys, _ in lines):
        lines = [generated_line(block, pair.subject) for block in card.blocks]
    if not any(keys for _, keys, _ in lines):
        for index in sorted(range(len(card.blocks)), key=lambda idx: meaningful(card.blocks[idx].text()), reverse=True):
            transformed = generated_line(card.blocks[index], pair.subject, True)
            if transformed[1]:
                lines[index] = transformed
                break
    if pair.subject == 'en' and not references:
        keys_so_far = [key for _, values, _ in lines for key in values]
        current, _ = source.inline_content(join_paragraphs(line[0] for line in lines))
        if len(keys_so_far) == 1 and title_reveals_answer(card.title, keys_so_far) and title_reveals_answer(current, keys_so_far):
            replacement = [generated_line(block, pair.subject, ask_meaning=True) for block in card.blocks]
            if any(values for _, values, _ in replacement):
                lines = replacement
    keys = [key for _, values, _ in lines for key in values]
    if not keys:
        return None
    all_automatic = all(plan[2] for plan in lines)
    teacher_prefix = [[Part(label)] for label in title_lines]
    teacher_text, teacher_images = source.inline_content(join_paragraphs([*teacher_prefix, *(block.parts for block in card.blocks)]))
    content, _ = source.inline_content(join_paragraphs(line[0] for line in lines))
    student_prefix = [[Part(student_heading(label, pair.subject, keys, content))]
                      for label in title_lines if not title_reveals_answer(label, keys)]
    student_parts = join_paragraphs([*student_prefix, *(line[0] for line in lines)])
    student_text, student_images = source.inline_content(student_parts)
    if not teacher_text or teacher_text == student_text or not valid_blank_plan(student_parts, keys):
        return None
    title = student_heading(student_title(card, pair, keys), pair.subject, keys, content)
    material = {'volume': pair.volume, 'chapter': title, 'teacher_recite_content': teacher_text, 'student_test_content': student_text,
                'answers': keys, 'teacher_images': teacher_images, 'student_images': student_images,
                'answer_mode': 'auto' if all_automatic else 'manual'}
    positions = [block.position for block in card.blocks]
    identity = [pair.subject, pair.teacher.as_posix(), positions[0], positions[-1], material]
    return {'item_id': 'art100dv2-' + sha256(json.dumps(identity, ensure_ascii=False).encode()).hexdigest()[:30],
            'subject_key': pair.subject, **material,
            'source': {'teacher': pair.teacher.as_posix(), 'teacher_entry': positions[0], 'teacher_entries': positions,
                       'student': pair.student.as_posix() if pair.student else None, 'student_entries': references,
                       'section': card.section, 'chapter': card.chapter,
                       'pairing': 'source_pair' if references and len(references) == len([row for row in lines if row[1]])
                       else ('source_pair_with_context' if references else 'contextual_cloze')}}


def writing_cards(rows, pair):
    groups = defaultdict(list)
    for row in rows:
        groups[row['chapter']].append(row)
    result = []
    for title, entries in groups.items():
        teacher = '\n'.join([title, *(row['teacher_recite_content'] for row in entries)])
        student = '\n'.join([title, *(row['student_test_content'] for row in entries)])
        keys = [key for row in entries for key in row['answers'] if key.strip()]
        if not keys or student.count(BLANK) != len(keys):
            continue
        if re.search(r'\{\{blank\}\}\s*\{\{blank\}\}', student):
            continue
        identity = [pair.subject, pair.teacher.as_posix(), title, teacher, student, keys]
        result.append({'item_id': 'art100dv2-' + sha256(json.dumps(identity, ensure_ascii=False).encode()).hexdigest()[:30],
                      'subject_key': pair.subject, 'chapter': title, 'volume': pair.volume,
                      'teacher_recite_content': teacher, 'student_test_content': student, 'answers': keys,
                      'teacher_images': [], 'student_images': [], 'answer_mode': 'manual',
                      'source': {'teacher': pair.teacher.as_posix(), 'teacher_entry': entries[0]['source']['teacher_entry'],
                                 'teacher_entries': [row['source']['teacher_entry'] for row in entries],
                                 'student': pair.student.as_posix() if pair.student else None,
                                 'student_entries': [row['source']['student_entry'] for row in entries if row['source']['student_entry']],
                                 'section': pair.chapter,'chapter': title,
                                 'pairing': 'source_pair_manual' if pair.student else 'contextual_cloze'}})
    return result


def merge_related_cards(cards, subject):
    if subject != 'en':
        return cards
    adjusted = []
    for card in cards:
        combined = False
        if adjusted:
            start = adjusted[-1]
            short_word_card = lambda candidate: candidate.title and len(candidate.blocks) == 1 and LEAD_VOCAB.match(candidate.blocks[0].text())
            short_section = re.search(r'词汇|识记|知其意|短语|搭配|单词|核心词', card.section)
            if short_section and start.chapter == card.chapter and start.section == card.section and len(start.blocks) < 4 and short_word_card(card) and (len(start.blocks) > 1 or short_word_card(start)):
                start.blocks.extend(card.blocks)
                start.title = card.section
                combined = True
        if not combined:
            adjusted.append(card)
    return adjusted


def parse_subject(job):
    root, pairs, legacy, old_by_file, images = job
    rows, report = [], []
    assets = source.AssetStore(images)
    existing_math = set()
    for pair in pairs:
        old_items = old_by_file.get(pair.teacher.as_posix(), {})
        if pair.subject == 'en' and pair.volume_order[0] == 2:
            parsed = writing_cards(list(old_items.values()), pair)
            report.append({'teacher': pair.teacher.as_posix(), 'prepared_cards': len(parsed), 'items': len(parsed), 'card_type': 'writing'})
            rows.extend(parsed)
            continue
        teacher_path = legacy.get(pair.teacher, root / pair.teacher)
        teacher = read_edition(teacher_path, pair.teacher.as_posix(), 'teacher', pair.subject, assets)
        student = {}
        if pair.student:
            student_path = legacy.get(pair.student, root / pair.student)
            student = {block.position: clean_blanks(block) for block in read_edition(student_path, pair.student.as_posix(), 'student', pair.subject, assets)}
        cards = merge_related_cards(split_cards(teacher, pair), pair.subject)
        final, lost = [], []
        seen = set()
        used = set()
        for card in cards:
            parsed = card_payload(card, pair, student, old_items, used)
            if not parsed:
                lost.append({'chapter': card.chapter, 'section': card.section, 'title': card.title,
                             'range': [card.blocks[0].position, card.blocks[-1].position],
                             'reason': 'source_has_no_recoverable_contextual_answer', 'excerpt': card.blocks[0].text()[:100]})
                continue
            key = (parsed['teacher_recite_content'], parsed['student_test_content'], tuple(parsed['answers']))
            if key in seen:
                continue
            if pair.subject == 'math':
                body = source.normalize(' '.join(block.text() for block in card.blocks))
                body = re.sub(r'^\d+[.,]', '', body)
                if len(body) >= 20 and body in existing_math:
                    continue
                if len(body) >= 20:
                    existing_math.add(body)
            seen.add(key)
            final.append(parsed)
        print(f'{SUBJECTS[pair.subject]} · {pair.chapter} · {len(final)} 卡', flush=True)
        report.append({'teacher': pair.teacher.as_posix(), 'prepared_cards': len(cards), 'items': len(final), 'excluded': lost})
        rows.extend(final)
    return rows, report, assets.stats, assets.diagnostics


def verify_rows(items):
    lengths, blanks = [], []
    for row in items:
        keys = row['answers']
        prompt = row['student_test_content']
        assert keys and all(key.strip() for key in keys) and prompt.count(BLANK) == len(keys), row['item_id']
        assert '默写本条要点' not in prompt and row['teacher_recite_content'] != prompt, row['item_id']
        assert not title_reveals_answer(row['chapter'], keys), (row['item_id'], row['chapter'], keys)
        if row['answer_mode'] == 'auto':
            assert all(exact_answer(key) for key in keys), row['item_id']
            assert not re.search(r'\{\{blank\}\}\s*\{\{blank\}\}', prompt), row['item_id']
        lengths.append(len(json.dumps(row, ensure_ascii=False).encode('utf-8')))
        blanks.append(len(keys))
    assert max(lengths, default=0) < 96000
    return {'max_item_json_bytes': max(lengths, default=0), 'max_blanks_per_card': max(blanks, default=0)}


def compare_welcome(old, cards):
    samples = [row for row in old if row['subject_key'] == 'en' and 174 <= row['sequence'] <= 176]
    before = [{'sequence': row['sequence'], 'teacher': row['teacher_recite_content'], 'student': row['student_test_content'],
               'teacher_entry': row['source']['teacher_entry']} for row in samples]
    target = next((row for row in cards if row['subject_key']=='en' and 'Welcome Unit' in row['source']['chapter']
                   and {218, 219, 220} <= set(row['source']['teacher_entries'])), None)
    expected = ('He became a teacher', 'This is all we have', 'Mountains look more beautiful from a distance', '从远处看山更美')
    if not target or not all(text in target['teacher_recite_content'] for text in expected):
        raise ValueError('Welcome Unit original examples were not recovered in the same card')
    after = {key: target[key] for key in ('item_id', 'chapter', 'day_index', 'teacher_recite_content', 'student_test_content', 'answers', 'answer_mode')}
    print('\nWelcome Unit 旧序号 174–176', flush=True)
    for row in before:
        print(f"旧 #{row['sequence']} 教师版 {row['teacher']}｜学生版 {row['student']}", flush=True)
    print(f"新版 Day {after['day_index']} · {after['chapter']}\n教师版\n{after['teacher_recite_content']}\n学生版\n{after['student_test_content']}\n答案 {after['answers']}", flush=True)
    return {'before': before, 'after': after}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'parsed_output')
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--welcome-only', action='store_true')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    output = args.output.resolve()
    inventory = json.loads((output / 'source_inventory.json').read_text(encoding='utf-8'))
    root = (args.source or Path(inventory['source_root'])).resolve()
    old = json.loads((output / 'art_100d_preview.json').read_text(encoding='utf-8'))['items']
    old_map = defaultdict(dict)
    for row in old:
        old_map[row['source']['teacher']][row['source']['teacher_entry']] = row
    canonical, _ = source.discover(root)
    pairs = []
    for pair in canonical:
        pairs.append(pair)
        if pair.subject == 'math':
            folder = pair.teacher.parent.parent
            for supplemental in sorted((root / folder).glob('新人教版高中数学知识点*.docx')):
                pairs.append(source.Pair('math', pair.volume, (*pair.volume_order, 1), pair.volume + '必备知识',
                                         supplemental.relative_to(root), None))
    selected = defaultdict(list)
    if args.welcome_only:
        pairs = [pair for pair in pairs if pair.subject == 'en' and pair.volume == '必修第一册']
    for pair in pairs:
        selected[pair.subject].append(pair)
    legacy = source.convert_legacy(root, output, pairs)
    images = output / 'images'
    images.mkdir(exist_ok=True)
    jobs = [(root, chosen, legacy, {pair.teacher.as_posix(): old_map[pair.teacher.as_posix()] for pair in chosen}, images)
            for chosen in selected.values()]
    results, reports, stats, diagnostics = {}, [], Counter(), []
    with ProcessPoolExecutor(max_workers=min(args.workers, len(jobs))) as pool:
        for key, (rows, report, asset_stats, asset_diagnostics) in zip(selected, pool.map(parse_subject, jobs)):
            results[key] = rows
            reports.extend(report)
            stats.update(asset_stats)
            diagnostics.extend(asset_diagnostics)
            print(f'{SUBJECTS[key]}合计 {len(rows)} 张知识卡', flush=True)
    if args.welcome_only:
        for row in results['en']:
            row['day_index'] = None
        compare_welcome(old, results['en'])
        return
    items, subjects, asset_urls = source.schedule(results, source.AssetStore(images))
    validation = verify_rows(items)
    validation['welcome_unit_174_176'] = compare_welcome(old, items)
    day_counts = Counter(row['day_index'] for row in items)
    validation.update(average_per_day=len(items)/100, min_daily=min(day_counts.values()), max_daily=max(day_counts.values()),
                      sample_days={f'Day {day}': {key: [row['item_id'] for row in items if row['subject_key']==key and row['day_index']==day]
                                                for key in SUBJECTS} for day in (1, 50, 100)})
    print('科目排期: ' + json.dumps([(row['name'], row['item_count'], row['min_daily'], row['max_daily']) for row in subjects], ensure_ascii=False), flush=True)
    source.save_json(output / 'art_100d_v2_preview.json', {'batch_tag': BATCH, 'source_root': str(root), 'subjects': subjects,
        'calendar': source.build_calendar(), 'asset_urls': asset_urls, 'equations': dict(stats), 'validation': validation, 'items': items})
    source.save_json(output / 'art_100d_v2_parse_report.json', {'source_root': str(root), 'pairs': reports, 'diagnostics': diagnostics,
                                                                'card_totals': subjects, 'validation': validation})


if __name__ == '__main__':
    main()

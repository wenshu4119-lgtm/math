"""Extract answer proof after the geography per-page OCR cache exists.

Requires the existing 120-day PDF dependencies and OpenCV (opencv-python).
The printed-folio map and glyph references apply to the provided 303-page edition.
"""

from __future__ import annotations

import argparse
from collections import defaultdict
from dataclasses import dataclass
from difflib import SequenceMatcher
import json
from pathlib import Path
import re

import cv2
import numpy as np
import pymupdf

from build_art_120d_dataset import compact, page_lines
from geo_120d_toc import TOPICS


DPI = 174
ANSWER_PAGES = tuple(range(183, 304))
ANSWER_FOLIOS = (219,) + tuple(p for p in range(221, 371) if p % 10 not in (5, 9))
FOLIO = dict(zip(ANSWER_PAGES, ANSWER_FOLIOS, strict=True))

# Whole digit tokens read manually from the marker thumbnails on grey-background
# printed answer headings. Entries follow detection's raster row order, not reading order.
GLYPH_SAMPLES = {
    183: [1, 4, 2, 3],
    184: [3, 9, 10, 4, 5, 6, 12, 7, 8],
    185: [1, 5, 2, 3, 6, 7, 4],
    186: [8, 9, 15, 10, 16, 17, 11, 12, 18, 19, 13],
    187: [20, 21, 1, 22, 2, 3, 4, 5, 6],
    188: [1, 2, 7, 3, 8, 4, 5],
    189: [10, 11, 7, 12, 8, 13, 9],
    190: [1, 2, 7, 4, 8, 5],
    191: [8, 4, 5, 9, 6, 10, 11, 7, 12, 13],
}

LETTER_SAMPLES = {
    183: 'ACAD', 184: 'ABBBBCBBA', 185: 'B-CD AAB'.replace(' ', ''), 186: 'BABBCBCBCAA',
    187: 'ABA-BCDDB', 188: 'CBBBAAA', 189: 'DCBBBDC', 190: 'BBCD-C', 191: 'CBBB CACACC'.replace(' ', ''),
}


def raster(book, page):
    pix = book[page - 1].get_pixmap(dpi=DPI, colorspace=pymupdf.csGRAY)
    return np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)


def digit_boxes(image, narrow=False):
    height, width = image.shape
    mask = cv2.threshold(image, 172, 255, cv2.THRESH_BINARY_INV)[1]
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 5), dtype=np.uint8))
    stats = cv2.connectedComponentsWithStats(mask)[2][1:]
    return [(int(x), int(y), int(w), int(h)) for x, y, w, h, area in stats
            if (0.057 < x/width < (.113 if narrow else .143) or .493 < x/width < (.538 if narrow else .56))
            and .062 < y/height < .970 and 17 < w < 37 and 21 < h < 31 and area/(w*h) > .72]


def glyph_image(image, box):
    x, y, w, h = box
    crop = image[y+2:y+h-3, x+2:x+w-3]
    mask = np.where(crop >= max(175, np.median(crop)+39), 255, 0).astype(np.uint8)
    return cv2.resize(mask, (25, 22), interpolation=cv2.INTER_AREA).astype(float)/255


def digit_components(image, box):
    x, y, w, h = box
    crop = image[y+2:y+h-3, x+2:x+w-3]
    mask = np.where(crop >= max(175, np.median(crop)+39), 255, 0).astype(np.uint8)
    stats = cv2.connectedComponentsWithStats(mask)[2][1:]
    components = sorted((cx, cy, cw, ch) for cx, cy, cw, ch, pixels in stats if ch >= 9 and pixels >= 13)
    if len(components) not in (1, 2) or (len(components) == 2 and components[0][0] + components[0][2] > components[1][0] + 1):
        return []
    return [cv2.resize(mask[cy:cy+ch, cx:cx+cw], (14, 20), interpolation=cv2.INTER_AREA).astype(float)/255
            for cx, cy, cw, ch in components]


def letter_image(image, box):
    x, y, w, h = box
    crop = image[y-1:y+h+2, x+w+1:x+w+24]
    mask = cv2.threshold(crop, 164, 255, cv2.THRESH_BINARY_INV)[1]
    count, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    if count < 2:
        return None
    candidates = sorted((cx,cy,cw,ch) for cx,cy,cw,ch,pixels in stats[1:]
                        if 7 <= cw <= 19 and 11 <= ch <= 21 and pixels >= 33 and cx <= 7)
    if not candidates:
        return None
    x0,y0,w0,h0 = candidates[0]
    return cv2.resize(mask[y0:y0+h0, x0:x0+w0], (16,21), interpolation=cv2.INTER_AREA).astype(float)/255


def load_templates(book):
    whole, digits, letters = defaultdict(list), defaultdict(list), defaultdict(list)
    for page, manual in GLYPH_SAMPLES.items():
        image = raster(book, page)
        boxes = digit_boxes(image, True)
        if len(boxes) != len(manual):
            raise ValueError(f'Answer marker calibration changed on PDF p{page}')
        for box, label, letter in zip(boxes, manual, LETTER_SAMPLES[page], strict=True):
            whole[label].append(glyph_image(image, box))
            components = digit_components(image, box)
            if len(components) == len(str(label)):
                for number, part in zip(str(label), components, strict=True):
                    digits[number].append(part)
            if letter != '-' and (glyph := letter_image(image,box)) is not None:
                letters[letter].append(glyph)
    return whole, digits, letters


def get_number(image, box, templates):
    whole, digits, _ = templates
    candidate = glyph_image(image, box)
    detected = sorted((min(np.mean(np.abs(candidate - stamp)) for stamp in stamps), label)
                      for label, stamps in whole.items() if (box[2] >= 26) == (label >= 10))
    distance, value = detected[0]
    gap = detected[1][0] - distance
    if distance <= .125 and gap >= .026:
        return value, 'printed-number-box'
    parts = digit_components(image, box)
    if len(parts) != (2 if box[2] >= 26 else 1):
        return None, None
    sequence = ''
    for part in parts:
        scored = sorted((min(np.mean(np.abs(part - stamp)) for stamp in stamps), label) for label, stamps in digits.items())
        if scored[0][0] >= .152 or scored[1][0] - scored[0][0] < .04:
            return None, None
        sequence += scored[0][1]
    number = int(sequence)
    return (number, 'printed-number-digits') if 0 < number <= 35 else (None, None)


def get_letter(image, box, templates):
    glyph = letter_image(image, box)
    if glyph is None:
        return None
    nearest = sorted((min(np.mean(np.abs(glyph - item)) for item in images), label)
                     for label,images in templates[2].items())
    return nearest[0][1] if nearest[0][0] < .127 and nearest[1][0] - nearest[0][0] >= .037 else None


def normalized(value):
    return re.sub(r'[^\w\u4e00-\u9fff]', '', compact(value)).lower()


def scope_lines(lines, printed):
    # The prior topic can continue into this page, before a new heading in either column.
    prior = [t for t in TOPICS if t[-1] < printed]
    candidates = [t for t in TOPICS if t[-1] == printed]
    present = prior[-1] if prior else None
    headings = []
    for line in lines:
        if not candidates or not (.095 < line.left_offset < .365) or line.y < .062:
            continue
        text = compact(line.expanded or line.text)
        if not (match := re.match(r'^(?:考[点占忌]|考点)([1-9Il丨一二三四五六七八九])(.+)', text)):
            continue
        index = '一二三四五六七八九'.find(match[1]) + 1 or int(re.sub(r'[Il丨]', '1', match[1]))
        caption = normalized(match[2])
        scored = [(SequenceMatcher(None, caption, normalized(t[2]), autojunk=False).ratio(), t)
                  for t in candidates if t[1] == index]
        scored = [pair for pair in scored if pair[0] >= (.77 if len(caption) >= 8 else .84)]
        if len(scored) == 1:
            headings.append((line.column, line.y, scored[0][1]))
    return present, sorted(headings)


def words_in_column(ocr, column):
    def walk():
        for raw in ocr.get('words', []):
            for x0, y0, x1, y1, content in ([raw] if raw and isinstance(raw[0], (int, float)) else raw):
                midx = (x0+x1)/2
                if int(midx*2) == column:
                    yield midx, (y0+y1)/2, compact(content), x0, y0, x1, y1
    return list(walk())


def cell_rows(ocr, lines, headings, printed):
    results = []
    for column in (0, 1):
        words = words_in_column(ocr, column)
        for line in lines:
            if line.column != column or not .041 < line.left_offset < .207 or not compact(line.text).startswith('答案'):
                continue
            column_headings = [t for c, y, t in headings if c == column and 0.02 < line.y-y < .152]
            if not column_headings:
                continue
            topic = column_headings[-1]
            if topic[-1] != printed:
                continue
            cy = (line.y+line.bottom)/2
            letters = sorted((x,c) for x,y,c,*_ in words if .026 < x-line.right < .37 and abs(y-cy) < .005
                             and re.fullmatch('[A-D]',c))
            if len(letters) < 2:
                continue
            head = [l for l in lines if l.column == column and .01 < line.y-l.y < .025 and compact(l.text).startswith('题号')]
            header_y = (head[-1].y+head[-1].bottom)/2 if head else cy-.0174
            identifiers = sorted((x, int(c)) for x,y,c,*_ in words if line.x+.028 < x < column/2+.483 and
                                 abs(y-header_y) < .0053 and re.fullmatch(r'[1-9][0-9]?',c) and int(c)<=35)
            if not identifiers:
                continue
            slots = []
            for x, key in letters:
                matches = [n for at, n in identifiers if abs(at-x) < .011]
                slots.append([x, key, matches[0] if len(matches)==1 else None])
            observed = [n for _,_,n in slots if n]
            if len(observed) < 2 or observed != sorted(set(observed)):
                continue
            for i, slot in enumerate(slots):
                if slot[2] is not None:
                    continue
                if 0 < i < len(slots)-1 and slots[i-1][2] is not None and slots[i+1][2] == slots[i-1][2]+2:
                    slot[2] = slots[i-1][2]+1
                heading_y = max(y for c,y,t in headings if c == column and t == topic and y < line.y)
                if i == 0 and line.y-heading_y < .085 and len(slots)>2 and slots[1][2] == 2 and slots[2][2] == 3:
                    slot[2] = 1
            for x, key, number in slots:
                if number:
                    rect = [line.page, round(x-.015,5), round(header_y-.008,5), round(x+.015,5), round(cy+.008,5)]
                    results.append((topic, number, key, rect))
    return results


@dataclass
class Marker:
    page: int
    column: int
    x: float
    y: float
    topic: tuple
    number: int
    key: str | None
    kind: str
    proof: str


def markers(book, ocr, lines, printed, templates, tables):
    page = ocr['page']
    default, headings = scope_lines(lines, printed)
    sample = raster(book, page)
    height, width = sample.shape
    found = []
    edges = []
    for box in digit_boxes(sample):
        x,y,w,h = box
        unitx, unity = x/width, y/height
        column = int(unitx*2)
        current = [topic for c, j, topic in headings if (c, j) < (column, unity)]
        topic = current[-1] if current else default
        if topic is None:
            continue
        number, proof = get_number(sample, box, templates)
        if number is not None:
            edges.append(((page,column,unity), topic[:2], number))
        if number is None:
            continue
        same = [line for line in lines if line.column == column and -.004 < line.y-unity < .0055
                and unitx-.004 < line.x < (x+w)/width+.042]
        same.sort(key=lambda line: line.x)
        raw = compact(''.join(line.text for line in same))
        before_han = re.split(r'[\u3400-\u9fff]', raw, maxsplit=1)[0]
        key_m = re.search(r'[A-Da-d](?=[、,.\s)]*$)', before_han)
        rubric = '答案' in raw[:9] and (not key_m or key_m.start() < 2)
        ocr_key = key_m[0].upper() if key_m and not rubric else None
        visual_key = get_letter(sample, box, templates) if not rubric else None
        key = ocr_key or visual_key
        independent = tables.get((topic[0],topic[1],number))
        # Teacher tables sometimes cover a damaged body. Never give a detected
        # prose box another answer when the key evidence conflicts.
        if ocr_key and visual_key and ocr_key != visual_key:
            if not independent or independent[0] not in (ocr_key,visual_key):
                continue
            key = independent[0]
        if independent and key and key != independent[0]:
            continue
        if not key and not rubric:
            continue
        evidence = proof if rubric or not visual_key else proof+' + printed-key-glyph'
        found.append(Marker(page,column,unitx,unity,topic,number,key,'rubric' if rubric else 'choice',evidence))

    # A few feature boxes use plain printed headings such as '12.C' instead of white on gray.
    for line in lines:
        if .132 < line.left_offset < .30 and re.search(r'应知必会|融会贯通|学以致用', compact(line.text)) and len(compact(line.text))<=9:
            edges.append(((page,line.column,line.y), None, None))
        if not .065 <= line.y <= .96 or line.left_offset > .15:
            continue
        current = [t for c, y, t in headings if (c,y) < (line.column,line.y)]
        topic = current[-1] if current else default
        if topic is None:
            continue
        heading = re.match(r'^([1-9][0-9]?)[.,、·]\s*([A-D])(?:\s*$|(?=[.。:：\u3400-\u9fff]))', compact(line.text))
        if not heading:
            continue
        number, key = int(heading[1]), heading[2]
        key_record = tables.get((topic[0],topic[1],number))
        if not key_record or key_record[0] != key:
            continue
        if any(m.column==line.column and abs(m.y-line.y)<.006 for m in found):
            continue
        found.append(Marker(page,line.column,line.x,line.y,topic,number,key,'choice','plain-marker-and-key-table'))
    return sorted(found, key=lambda m:(m.page,m.column,m.y)), edges


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path('D:/53基础题地理.pdf'))
    parser.add_argument('--ocr', type=Path, default=Path('parsed_output/geo_120d_ocr'))
    parser.add_argument('--output', type=Path, default=Path('parsed_output/geo_120d_answers.json'))
    args = parser.parse_args(argv)

    records = {}
    for page in ANSWER_PAGES:
        path = args.ocr / f'geo-{page:04}.json'
        if path.is_file():
            records[page] = json.loads(path.read_text(encoding='utf-8'))
    if len(records) != len(ANSWER_PAGES):
        raise ValueError(f'Answer OCR is incomplete: {len(records)}/{len(ANSWER_PAGES)} pages')

    answer_lines = {page:list(page_lines(record, 'answer')) for page,record in records.items()}
    table_duplicates = defaultdict(list)
    table_entries = {}
    headings = {}
    for page, lines in answer_lines.items():
        prior, heads = scope_lines(lines,FOLIO[page])
        headings[page] = heads
        for topic, number, key, rect in cell_rows(records[page],lines,heads,FOLIO[page]):
            ident = (topic[0],topic[1],number)
            table_duplicates[ident].append((key,rect))
    for ident, choices in table_duplicates.items():
        if len({key for key,_ in choices}) == 1:
            table_entries[ident] = choices[0]

    with pymupdf.open(args.source) as book:
        templates = load_templates(book)
        extracted = [markers(book,record,answer_lines[page],FOLIO[page],templates,table_entries) for page,record in records.items()]
        all_markers = [marker for found,_ in extracted for marker in found]

    by_id = defaultdict(list)
    for marker in all_markers:
        by_id[(marker.topic[0],marker.topic[1],marker.number)].append(marker)

    final = []
    issues = []
    boundaries = {edge:(topic,number) for _,edges in extracted for edge,topic,number in edges}
    boundaries.update({(m.page,m.column,m.y):(m.topic[:2],m.number) for m in all_markers})
    boundaries.update({(page,column,y):(topic[:2],0) for page,hs in headings.items() for column,y,topic in hs})
    ordered_boundaries = sorted(boundaries)

    def key_only(ident, table=None, marker=None, reason='unresolved-answer-crop'):
        key = table[0] if table else marker.key if marker else None
        if key:
            rect = table[1] if table else [marker.page,round(marker.x-.004,5),round(marker.y-.003,5),
                                          round(marker.x+.045,5),round(marker.y+.015,5)]
            final.append(dict(chapter=ident[0],point=ident[1],number=ident[2],key=key,
                              kind='choice',text='参考答案：'+key,regions=[rect],sourceStart=rect,
                              evidence='printed-key-table' if table else marker.proof+' (key only)',incompleteAnalysis=True))
        issues.append(dict(chapter=ident[0],point=ident[1],number=ident[2],source='answer',code=reason))

    for ident in sorted(set(by_id) | set(table_entries)):
        candidates = by_id.get(ident, [])
        table = table_entries.get(ident)
        if len(candidates) != 1:
            key_only(ident,table,reason='ambiguous-answer-markers' if candidates else 'missing-answer-marker')
            continue

        marker = candidates[0]
        start = (marker.page,marker.column,marker.y)
        following = [boundary for boundary in ordered_boundaries if boundary>start]
        nxt = following[0] if following else None
        # Empty group banners can be an earlier truncation point only when the
        # next actual answer number corroborates that no answer heading was lost.
        numbered = next((b for b in following if boundaries[b][1] is not None), None)
        next_topic, next_number = boundaries[numbered] if numbered is not None else (None,None)
        consecutive = next_topic == ident[:2] and next_number == ident[2]+1
        if marker.kind == 'choice' and (not consecutive or numbered[:2] != start[:2]):
            key_only(ident,table,marker,'choice-analysis-boundary-unverified')
            continue
        if marker.kind == 'rubric' and not (consecutive or (next_number == 0 and next_topic != ident[:2])):
            issues.append(dict(chapter=ident[0],point=ident[1],number=ident[2],source='answer',code='rubric-analysis-boundary-unverified'))
            continue
        if nxt is None:
            continue
        regions, words = [], []
        gap = False
        for page in range(marker.page,nxt[0]+1):
            if page>marker.page and FOLIO[page] != FOLIO[page-1]+1:
                gap = True
                break
            for col in range(marker.column if page==marker.page else 0, (nxt[1] if page==nxt[0] else 1)+1):
                top = marker.y-.002 if (page,col)==start[:2] else .061
                end = nxt[2]-.003 if (page,col)==nxt[:2] else .957
                if end-top < .009:
                    continue
                current = [l for l in answer_lines[page] if l.column==col and top<=l.y<end]
                left = min((l.x for l in current if l.x>col/2+.008),default=(.064 if col==0 else .505))
                x0 = max((.052 if col==0 else .501), min(left-.012, marker.x-.012 if (page,col)==start[:2] else left-.012))
                right = max((l.right for l in current),default=(.488 if col==0 else .928))
                x1 = min((.499 if col==0 else .948),max(right+.009,.483 if col==0 else .925))
                regions.append([page,*map(lambda v:round(v,5),(x0,top,x1,end))])
                words.extend(l.text for l in current)
        if gap and table:
            regions = [table[1]]
            words = ['参考答案：'+table[0]]
        if not regions:
            if table:
                regions,words = [table[1]],['参考答案：'+table[0]]
            else:
                issues.append(dict(chapter=ident[0],point=ident[1],number=ident[2],source='answer',code='empty-answer-crop'))
                continue
        if gap and not table:
            issues.append(dict(chapter=ident[0],point=ident[1],number=ident[2],source='answer',code='printed-answer-page-missing'))
            if marker.kind == 'rubric':
                continue
        final.append(dict(chapter=ident[0],point=ident[1],number=ident[2],key=table[0] if table else marker.key,
                          kind=marker.kind,text='\n'.join(words),regions=regions,sourceStart=regions[0],
                          evidence=marker.proof+(' + printed-key-table' if table else ''),incompleteAnalysis=gap))

    body = dict(pdf=args.source.name, answerPages=list(ANSWER_PAGES), answerFolios=list(ANSWER_FOLIOS),
                missingPrintedAnswerFolios=sorted(set(range(219,371))-set(ANSWER_FOLIOS)), answers=final, issues=issues)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    staging = args.output.with_suffix('.tmp')
    staging.write_text(json.dumps(body,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    staging.replace(args.output)
    print(f'Answers {len(final)}, choice {sum(v["kind"]=="choice" for v in final)}, rubric {sum(v["kind"]=="rubric" for v in final)}, verified printed table {len(table_entries)}, issues {len(issues)}')


if __name__ == '__main__':
    main()

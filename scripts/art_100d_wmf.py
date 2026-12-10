"""Decode MTEF carried by the WMF that Word displays for an equation."""
from functools import lru_cache
from struct import Struct

from lxml import etree
from mathtypejx.mtef import builder, chars, mover, records5
from mathtypejx.mtef.mathml import _skip_stream_header
from mathtypejx.mtef.stream import ByteStream

from art_100d_mtef3 import convert_mtef3_bytes, mathml_transform


_RECORD = Struct("<IH")
_ESCAPE_HEADER = Struct("<HH")
_MFCOMMENT = 15
_META_ESCAPE = 0x0626
_WMF_PLACEABLE_SIGNATURE = b"\xD7\xCD\xC6\x9A"
_LEGACY_MARKER = b"MathTypeUU"
_APP_MARKER = b"AppsMFCC\x01\x00"
_APP_VENDOR = b"Design Science, Inc.\0"
_TEXT_OUT = Struct("<hhHH")
_FONT_SELECT = Struct("<H")
_FONT_HEIGHT = Struct("<h")
_TEXT_CONTROLS = {0x0102, 0x01F0, 0x0201, 0x0209, 0x020B, 0x020C, 0x012E, _META_ESCAPE}
_ASCII_MATH = b"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,;:!=+-*/()[]{}<>|"
# Known mathematical glyphs from Adobe Symbol encoding. Exclude font-specific
# extensible bracket pieces, radicals, and integrals with attached limits.
_SYMBOLS = {ord(c): c for c in "0123456789 .,;:!=+*/()[]{}<>"} | {
    0x2D: "−", 0x5E: "⊥", 0x61: "α", 0x62: "β", 0x63: "χ", 0x6C: "λ", 0x70: "π",
    0xA2: "′", 0xA3: "≤", 0xAE: "→", 0xB1: "±", 0xB3: "≥", 0xB9: "≠", 0xC6: "∅",
    0xC7: "∩", 0xC8: "∪", 0xCC: "⊂", 0xCD: "⊆", 0xCE: "∈", 0xCF: "∉",
    0xD0: "∠", 0xD7: "⋅", 0xDB: "⇔",
}


def _metafile_records(data: bytes):
    offset = 22 if data.startswith(_WMF_PLACEABLE_SIGNATURE) else 0
    if data[offset:offset + 2] not in (b"\x01\x00", b"\x02\x00"):
        return
    if data[offset + 2:offset + 4] != b"\x09\x00":
        return
    offset += 18
    while offset + _RECORD.size <= len(data):
        size, tag = _RECORD.unpack_from(data, offset)
        end = offset + 2 * size
        if size < 3 or end > len(data):
            break
        yield tag, data[offset + _RECORD.size:end]
        if tag == 0:
            break
        offset = end


def _metafile_comments(records):
    for tag, payload in records:
        if tag != _META_ESCAPE or len(payload) < _ESCAPE_HEADER.size:
            continue
        function, length = _ESCAPE_HEADER.unpack_from(payload)
        start = _ESCAPE_HEADER.size
        if function == _MFCOMMENT and start + length <= len(payload):
            yield payload[start:start + length]


def _font_text(data, face):
    if face == b"Times New Roman" and all(byte in _ASCII_MATH for byte in data):
        return data.decode("ascii")
    if face == b"Symbol" and all(byte in _SYMBOLS for byte in data):
        return "".join(_SYMBOLS[byte] for byte in data)
    if face == b"MT Extra" and data in (b"U", b"I"):
        return "∪" if data == b"U" else "∩"
    return None


def _drawn_math(records):
    """Read an uninterrupted text baseline, or one simple two-glyph script."""
    if not records or records[-1][0] != 0:
        return None
    fonts, runs = {}, []
    selected = None
    for tag, payload in records[:-1]:
        if tag == 0x02FB and len(payload) >= 19:
            index = next((slot for slot in range(len(fonts)) if slot not in fonts), len(fonts))
            fonts[index] = (abs(_FONT_HEIGHT.unpack_from(payload)[0]), payload[18:].split(b"\0", 1)[0])
        elif tag in (0x012D, 0x01F0) and len(payload) >= 2:
            index, = _FONT_SELECT.unpack_from(payload)
            if tag == 0x012D:
                selected = fonts.get(index)
            else:
                fonts.pop(index, None)
        elif tag == 0x0A32 and len(payload) >= 8 and selected is not None:
            y, x, length, options = _TEXT_OUT.unpack_from(payload)
            start = 16 if options & 0x0006 else 8
            if length == 0 or start + length > len(payload) or options & ~0x0006:
                return None
            height, face = selected
            text = _font_text(payload[start:start + length], face)
            if not text or not height:
                return None
            runs.append((x, y, height, text))
        elif tag not in _TEXT_CONTROLS:
            return None
    runs.sort()
    if not runs or len({run[0] for run in runs}) != len(runs):
        return None
    math = etree.Element("math")
    baseline_min = min(run[1] for run in runs)
    baseline_max = max(run[1] for run in runs)
    if baseline_max - baseline_min <= 4:
        for _, _, _, text in runs:
            # Separate function names from surrounding variable runs for TeX tokenization.
            etree.SubElement(math, "mi").text = text
    elif len(runs) == 2:
        _, y, height, base = runs[0]
        _, script_y, script_height, script = runs[1]
        if (len(base) != 1 or not base.isalnum() or len(script) != 1 or
                not (script.isalnum() or script in "*+-−") or
                not (0.45 <= script_height / height <= 0.77) or
                not (0.15 <= abs(script_y - y) / height <= 0.6)):
            return None
        structure = etree.SubElement(math, "msup" if script_y < y else "msub")
        etree.SubElement(structure, "mi").text = base
        etree.SubElement(structure, "mi").text = script
    else:
        return None
    return etree.tostring(math, encoding="unicode")


def _math_comment(comment: bytes) -> bytes | None:
    if comment.startswith(_LEGACY_MARKER):
        offset = len(_LEGACY_MARKER)
        data = comment[offset + 2:]
        length = int.from_bytes(comment[offset:offset + 2], "little")
        if len(data) == length:
            return data
    if comment.startswith(_APP_MARKER):
        offset = len(_APP_MARKER)
        total = int.from_bytes(comment[offset:offset + 4], "little")
        length = int.from_bytes(comment[offset + 4:offset + 8], "little")
        tail = comment[offset + 8:]
        if total == length and tail.startswith(_APP_VENDOR):
            data = tail[len(_APP_VENDOR):]
            if len(data) == length:
                return data
    return None


@lru_cache(maxsize=1024)
def _stream_to_mathml(data: bytes) -> str | None:
    try:
        if not data:
            return None
        if data[0] == 3:
            return convert_mtef3_bytes(data)
        if data[0] != 5:
            return None
        stream = ByteStream(data)
        _skip_stream_header(stream, 5)
        equation = records5.parse_equation(stream)
        equation.setdefault("mtef_version", 5)
        root = builder.build_mtef_xml(equation)
        mover.move(root)
        chars.replace(root)
        return etree.tostring(mathml_transform()(root), encoding="unicode", pretty_print=False)
    except (IndexError, KeyError, TypeError, ValueError, etree.Error):
        return None


def wmf_to_mathml(data: bytes) -> str | None:
    """Read equation data from the image, retaining ambiguous drawings as images."""
    records = list(_metafile_records(data))
    comments = list(_metafile_comments(records))
    streams = {equation for comment in comments
               if (equation := _math_comment(comment))}
    if not streams and not any(comment.startswith((_APP_MARKER, _LEGACY_MARKER)) for comment in comments):
        return _drawn_math(records)
    if len(streams) != 1:
        return None
    return _stream_to_mathml(streams.pop())

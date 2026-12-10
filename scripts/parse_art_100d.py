"""Inventory textbook sources, construct paired recitation tasks, and schedule 100 days.

Run from the project directory: python scripts/parse_art_100d.py
WPS Office is needed on Windows only for selected legacy DOC source books.
"""
from __future__ import annotations

import argparse
from bisect import bisect_left, bisect_right
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass, field
from functools import lru_cache
from hashlib import sha256
from io import BytesIO
import json
from os import cpu_count, getpid
from pathlib import Path
import posixpath
import re
import subprocess
import sys
import unicodedata
from zipfile import ZipFile

import pymupdf
from lxml import etree
from mathtypejx.mtef import mtef_to_mathml
from PIL import Image, ImageChops

from art_100d_mtef3 import convert_mtef3_mathml
from art_100d_wmf import wmf_to_mathml

PREFIX = "高中知识点默写语文数学物理化学政史地"
SUBJECTS = dict(cn="语文", math="数学", en="英语", hist="历史", geo="地理", politics="政治")
HOST = "https://mrxu.uk/api/v1/art-100d/images"
BATCH = "art_100d_universal"
BLANK = "{{blank}}"
INLINE = re.compile(r"\{\{image:(\d+)\}\}|\$[^$\n]+\$")
TEACHER = r"教师版|老师版|答案版|解析版|背诵版|参考答案|含答案"
STUDENT = r"学生版|训练版|默写版|默写表|空白版|填空版|原卷版|练习本|答案见教师版"
DISCOVERY = re.compile(f"({STUDENT}|{TEACHER})")
CHAPTER = re.compile(
    r"^(?:§\s*\d+.?\d*|第[一二三四五六七八九十百\d]+[章节课单篇]|"
    r"课时\s*\d+|.{0,14}\b(?:Day\s*\d+|(?:Welcome )?Unit\s*\d*)\b)",
    re.I,
)
NUMBER = re.compile(r"^\s*([（(]?\d{1,3}[.．、）)]|[①-⑳])\s*")
MIN_NUMBER = {"cn": 1, "math": 2, "hist": 2, "geo": 4, "politics": 4, "en": 2}
TEX_GLYPHS = {
    "，": ",", "、": ",", "：": ":", "；": ";", "（": "(", "）": ")", "\uff01": "!",
    "〈": r"\langle ", "〉": r"\rangle ", "〈": r"\langle ", "〉": r"\rangle ",
    "⟨": r"\langle ", "⟩": r"\rangle ",
    "−": "-", "∈": r"\in ", "∉": r"\notin ", "⊂": r"\subset ", "⊆": r"\subseteq ",
    "⊄": r"\nsubseteq ", "⊃": r"\supset ", "⊇": r"\supseteq ", "∅": r"\varnothing ",
    "∪": r"\cup ", "∩": r"\cap ", "≤": r"\le ", "≥": r"\ge ", "≠": r"\ne ",
    "≈": r"\approx ", "≡": r"\equiv ", "±": r"\pm ", "∓": r"\mp ", "∞": r"\infty ",
    "×": r"\times ", "÷": r"\div ", "·": r"\cdot ", "⋅": r"\cdot ", "∗": r"\ast ",
    "√": r"\surd ", "∀": r"\forall ", "∃": r"\exists ", "∄": r"\nexists ",
    "⇔": r"\Leftrightarrow ", "⇒": r"\Rightarrow ", "⇐": r"\Leftarrow ",
    "→": r"\to ", "←": r"\leftarrow ", "↔": r"\leftrightarrow ", "↑": r"\uparrow ",
    "↓": r"\downarrow ", "↗": r"\nearrow ", "↘": r"\searrow ", "∥": r"\parallel ",
    "⊥": r"\perp ", "∠": r"\angle ", "⊙": r"\odot ", "∼": r"\sim ", "⊕": r"\oplus ",
    "∑": r"\sum ", "∏": r"\prod ", "∫": r"\int ", "∂": r"\partial ", "∇": r"\nabla ",
    "…": r"\ldots ", "⋯": r"\cdots ", "⋮": r"\vdots ", "⋱": r"\ddots ", "°": r"^{\circ}",
    "′": "'", "″": "''", "|": "|", "‖": r"\Vert ", "{": r"\{", "}": r"\}",
    "%": r"\%", "#": r"\#", "&": r"\&", "$": r"\$", "_": r"\_", "\\": r"\backslash ",
    "ℕ": r"\mathbb{N}", "ℤ": r"\mathbb{Z}", "ℚ": r"\mathbb{Q}", "ℝ": r"\mathbb{R}",
    "ℂ": r"\mathbb{C}", "𝑖": "i", "⁡": "", "⁢": "", "⁣": "", "​": "",
}
TEX_GLYPHS.update(dict(zip("αβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΣΦΨΩ",
    [f"\\{name} " for name in (
        "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron "
        "pi rho sigma tau upsilon phi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega"
    ).split()])))
TEX_GLYPHS["ο"] = "o"
TEX_GLYPHS.update({"ϕ": r"\varphi ", "ϑ": r"\vartheta ", "ϵ": r"\varepsilon ", "ϱ": r"\varrho "})
FUNCTIONS = "sin cos tan cot sec csc arcsin arccos arctan log ln exp lim min max det gcd".split()
NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
IMAGE_SUFFIXES = {".png", ".jpeg", ".jpg", ".gif", ".bmp", ".tiff", ".wmf", ".emf"}
PARSER = etree.XMLParser(resolve_entities=False, no_network=True)


def xml(data):
    return etree.fromstring(data, parser=PARSER)


def name(element):
    return etree.QName(element).localname


def child(element, local):
    return next((node for node in element if name(node) == local), None)


def attr(element, local, default=""):
    if element is None:
        return default
    return next((value for key, value in element.attrib.items() if etree.QName(key).localname == local), default)


def plain_tex(text):
    if text.strip() in FUNCTIONS:
        return "\\" + text.strip() + " "
    result = []
    for part in re.split(r"([\u3400-\u9fff]+)", text):
        if re.fullmatch(r"[\u3400-\u9fff]+", part):
            result.append(r"\text{" + part + "}")
        else:
            result.extend(TEX_GLYPHS.get(c, c) for c in part)
    return "".join(result)


def accents(base, decoration, is_over):
    mapping = {
        "→": "overrightarrow", "←": "overleftarrow", "^": "hat", "ˆ": "hat",
        "~": "tilde", "˜": "tilde", "¯": "overline", "‾": "overline", "―": "overline",
        "̅": "overline", "˙": "dot", "¨": "ddot", "⏞": "overbrace", "⏟": "underbrace",
        "⏜": "wideparen", "˘": "breve",
    }
    if decoration in mapping:
        return "\\" + mapping[decoration] + "{" + base + "}"
    if not is_over and decoration in {"_", "＿"}:
        return r"\underline{" + base + "}"
    tex_decoration = plain_tex(decoration)
    return (r"\overset" if is_over else r"\underset") + "{" + tex_decoration + "}{" + base + "}"


def mathml_tex(element):
    kind = name(element)
    raw = (element.text or "").strip()
    if kind in {"mi", "mn", "mo", "mtext", "ms"}:
        tex = plain_tex(raw)
        variant = element.get("mathvariant", "")
        wrappers = {"double-struck": "mathbb", "bold": "mathbf", "script": "mathcal", "fraktur": "mathfrak"}
        if raw and variant in wrappers:
            return f"\\{wrappers[variant]}{{{tex}}}"
        if kind == "mtext" and raw and re.fullmatch(r"[A-Za-z ]+", raw):
            return r"\text{" + raw + "}"
        return tex
    parts = [mathml_tex(node) for node in element]
    if kind == "semantics":
        return parts[0] if parts else ""
    if kind in {"annotation", "annotation-xml", "mphantom", "none", "mspace", "mprescripts", "malignmark", "maligngroup"}:
        return ""
    if kind == "mfrac" and len(parts) == 2:
        return r"\frac" + "{" + parts[0] + "}{" + parts[1] + "}"
    if kind == "msqrt":
        return r"\sqrt{" + "".join(parts) + "}"
    if kind == "mroot" and len(parts) == 2:
        return r"\sqrt[" + parts[1] + "]{" + parts[0] + "}"
    if kind == "msub" and len(parts) == 2:
        return "{" + parts[0] + "}_{" + parts[1] + "}"
    if kind == "msup" and len(parts) == 2:
        return "{" + parts[0] + "}^{" + parts[1] + "}"
    if kind == "msubsup" and len(parts) == 3:
        return "{" + parts[0] + "}_{" + parts[1] + "}^{" + parts[2] + "}"
    if kind in {"mover", "munder"} and len(parts) == 2:
        decoration = "".join(element[1].itertext()).strip()
        return accents(parts[0], decoration, kind == "mover")
    if kind == "munderover" and len(parts) == 3:
        return "{" + parts[0] + "}_{" + parts[1] + "}^{" + parts[2] + "}"
    if kind == "mfenced":
        begin = plain_tex(element.get("open", "(")) or "."
        end = plain_tex(element.get("close", ")")) or "."
        sep = plain_tex(element.get("separators", ",").strip()[:1])
        return r"\left" + begin + sep.join(parts) + r"\right" + end
    if kind == "mtable":
        return r"\begin{matrix}" + r"\\".join(parts) + r"\end{matrix}"
    if kind in {"mtr", "mlabeledtr"}:
        return "&".join(parts)
    if kind == "menclose" and "box" in element.get("notation", ""):
        return r"\boxed{" + "".join(parts) + "}"
    if kind == "mmultiscripts" and parts:
        pre = next((idx for idx, node in enumerate(element) if name(node) == "mprescripts"), len(parts))
        trailing = "".join(("_" if i % 2 == 1 else "^") + "{" + parts[i] + "}" for i in range(1, pre) if parts[i])
        leading = "".join(("_" if (i - pre) % 2 == 1 else "^") + "{" + parts[i] + "}" for i in range(pre + 1, len(parts)) if parts[i])
        return ("{}" + leading if leading else "") + "{" + parts[0] + "}" + trailing
    if kind not in {"math", "mrow", "mstyle", "mpadded", "mtd", "menclose", "merror"}:
        raise ValueError(f"unsupported MathML element {kind}")
    return "".join(parts)


@lru_cache(maxsize=4096)
def ole_tex(data):
    return equation_tex(convert_mtef3_mathml(data) or mtef_to_mathml(data))


def equation_tex(result):
    if not result:
        raise ValueError("unreadable legacy equation")
    latex = mathml_tex(xml(result.encode())).strip()
    if not latex or "Unsupported" in latex or any(unicodedata.category(char) == "Co" for char in latex):
        raise ValueError("empty equation or unsupported private-use math symbol")
    return "$" + latex + "$"


@lru_cache(maxsize=4096)
def displayed_equation_tex(data):
    result = wmf_to_mathml(data)
    if result is None:
        raise ValueError("displayed equation does not expose convertible MathType markup")
    return equation_tex(result)


def omml_tex(element):
    kind = name(element)
    def get(local):
        node = child(element, local)
        return omml_tex(node) if node is not None else ""
    if kind == "t":
        return plain_tex(element.text or "")
    if kind.endswith("Pr") or kind == "ctrlPr":
        return ""
    if kind == "f":
        return r"\frac" + "{" + get("num") + "}{" + get("den") + "}"
    if kind == "rad":
        deg = get("deg")
        return r"\sqrt" + (f"[{deg}]" if deg else "") + "{" + get("e") + "}"
    if kind in {"sSub", "sSup", "sSubSup", "sPre"}:
        base = "{" + get("e") + "}"
        indexes = (f"_{{{get('sub')}}}" if get("sub") else "") + (f"^{{{get('sup')}}}" if get("sup") else "")
        return ("{}" + indexes + base) if kind == "sPre" else base + indexes
    if kind in {"bar", "acc"}:
        props = child(element, kind + "Pr")
        value = attr(child(props, "chr"), "val") if props is not None else ""
        return accents(get("e"), value or "¯", True)
    if kind in {"limLow", "limUpp"}:
        return "{" + get("e") + "}" + ("_" if kind == "limLow" else "^") + "{" + get("lim") + "}"
    if kind == "nary":
        props = child(element, "naryPr")
        symbol = attr(child(props, "chr"), "val", "∫") if props is not None else "∫"
        return plain_tex(symbol) + "_{" + get("sub") + "}^{" + get("sup") + "}" + get("e")
    if kind == "d":
        props = child(element, "dPr")
        start = attr(child(props, "begChr"), "val", "(") if props is not None else "("
        end = attr(child(props, "endChr"), "val", ")") if props is not None else ")"
        sep = attr(child(props, "sepChr"), "val", "|") if props is not None else "|"
        inside = plain_tex(sep).join(omml_tex(node) for node in element if name(node) == "e")
        return r"\left" + (plain_tex(start) or ".") + inside + r"\right" + (plain_tex(end) or ".")
    if kind == "m":
        return r"\begin{matrix}" + r"\\".join(omml_tex(node) for node in element if name(node) == "mr") + r"\end{matrix}"
    if kind == "mr":
        return "&".join(omml_tex(node) for node in element if name(node) == "e")
    if kind == "eqArr":
        return r"\begin{gathered}" + r"\\".join(omml_tex(node) for node in element if name(node) == "e") + r"\end{gathered}"
    return "".join(omml_tex(node) for node in element)


@dataclass
class Part:
    value: str
    kind: str = "text"
    marked: bool = False


@dataclass
class Block:
    parts: list[Part]
    position: int
    style: str = ""
    chapter: str = ""
    section: str = ""

    def text(self):
        return "".join(part.value if part.kind != "image" else "" for part in self.parts).strip()


@dataclass
class AssetStore:
    output: Path
    diagnostics: list = field(default_factory=list)
    stats: Counter = field(default_factory=Counter)
    cache: dict = field(default_factory=dict)

    def webp(self, data, crop=(0, 0, 0, 0), trim=False):
        key = (sha256(data).digest(), crop, trim)
        if key in self.cache:
            return self.cache[key]
        with Image.open(BytesIO(data)) as image:
            if image.format == "WMF" and sys.platform == "win32":
                from art_100d_render_wmf import render_wmf

                left, top, right, bottom = image.info["wmf_bbox"]
                width, height = right - left, bottom - top
                scale = min(96 / max(1, height), 1600 / max(1, width, height))
                image = render_wmf(data, (max(1, round(width * scale)), max(1, round(height * scale))))
            elif image.format == "WMF":
                image.load(dpi=200)
            image = image.convert("RGBA")
            l, t, r, b = crop
            if any(crop):
                width, height = image.size
                bounds = (round(l*width), round(t*height), round((1-r)*width), round((1-b)*height))
                if bounds[2] > bounds[0] and bounds[3] > bounds[1]:
                    image = image.crop(bounds)
            if trim:
                white = Image.new("RGBA", image.size, "white")
                rendered = Image.alpha_composite(white, image).convert("RGB")
                bounds = ImageChops.difference(rendered, Image.new("RGB", rendered.size, "white")).getbbox()
                if bounds:
                    image = image.crop(bounds)
            image.thumbnail((1600, 1600))
            buffer = BytesIO()
            image.save(buffer, "WEBP", lossless=True, method=4)
        webp = buffer.getvalue()
        digest = sha256(webp).hexdigest()
        target = self.output / f"{digest}.webp"
        if not target.is_file():
            temporary = target.with_suffix(f".{getpid()}.part")
            temporary.write_bytes(webp)
            temporary.replace(target)
        url = f"{HOST}/{digest}.webp"
        self.cache[key] = url
        return url


def inline_content(parts):
    values = []
    urls = []
    for part in parts:
        if part.kind == "image":
            urls.append(part.value)
            values.append("{{image:" + str(len(urls)) + "}}")
        elif part.kind == "blank":
            values.append(BLANK)
        else:
            values.append(part.value)
    return "".join(values).strip(), urls


def read_docx(path, display, role, assets):
    with ZipFile(path) as archive:
        doc = xml(archive.read("word/document.xml"))
        try:
            rels = xml(archive.read("word/_rels/document.xml.rels"))
        except KeyError:
            rels = []
        lookup = {
            relation.get("Id"): posixpath.normpath(posixpath.join("word", relation.get("Target", "")))
            for relation in rels
            if relation.get("TargetMode") != "External" and not relation.get("Target", "").startswith("/")
        }
        count = 0

        def image_sources(node):
            candidates = [
                attr(element, "embed") or element.get("{" + NS_REL + "}id", "")
                for element in node.iter()
                if name(element) in {"blip", "imagedata"}
            ]
            crop_node = next((element for element in node.iter() if name(element) == "srcRect"), None)
            crop = tuple(int(attr(crop_node, side, "0")) / 1e5 for side in "ltrb")
            for ref in candidates:
                target = lookup.get(ref)
                if target and Path(target).suffix.lower() in IMAGE_SUFFIXES:
                    yield target, crop

        def image_part(node, trim=False):
            for target, crop in image_sources(node):
                try:
                    return Part(assets.webp(archive.read(target), crop, trim=trim), "image")
                except (OSError, ValueError, KeyError) as exc:
                    assets.diagnostics.append({"source": display, "issue": "image_unreadable", "member": target, "reason": str(exc)})
            return None

        def content(node, hidden=False, marked=False):
            kind = name(node)
            if kind in {"pPr", "rPr", "instrText", "del", "delText", "fldChar", "bookmarkStart", "bookmarkEnd", "proofErr", "txbxContent"}:
                return []
            if kind == "AlternateContent":
                choice = child(node, "Choice")
                fallback = child(node, "Fallback")
                parsed = content(choice, hidden, marked) if choice is not None else []
                return parsed or (content(fallback, hidden, marked) if fallback is not None else [])
            if kind in {"oMath", "oMathPara"}:
                value = omml_tex(node).strip()
                if value:
                    assets.stats["omml_latex"] += 1
                    if role == "student" and hidden:
                        return [Part("", "blank")]
                    return [Part("$" + value + "$", "math", marked)]
                return []
            if kind == "object":
                ole = next((elem for elem in node.iter() if name(elem) == "OLEObject"), None)
                prog = attr(ole, "ProgID")
                if prog.startswith("Equation."):
                    if role == "student" and hidden:
                        return [Part("", "blank")]
                    member = lookup.get(ole.get("{" + NS_REL + "}id", ""))
                    previews = list(image_sources(node))
                    if previews:
                        visible, _ = previews[0]
                        try:
                            value = displayed_equation_tex(archive.read(visible))
                            assets.stats["displayed_mtef_latex"] += 1
                            return [Part(value, "math", marked)]
                        except (ValueError, KeyError, TypeError, etree.Error, RuntimeError, IndexError, OSError) as exc:
                            reason = str(exc)
                        # The native OLE payload can contain a different formula. Use the image
                        # actually displayed in Word whenever its own MTEF cannot be decoded.
                        item = image_part(node, trim=True)
                        if item is None:
                            raise ValueError(f"could not preserve displayed equation in {display}: {visible}")
                        assets.stats["equation_picture_fallback"] += 1
                        assets.diagnostics.append({"source": display, "issue": "equation_picture_fallback", "member": member,
                            "displayed_image": visible, "webp_url": item.value, "reason": reason})
                        return [item]
                    value = ole_tex(archive.read(member))
                    assets.stats["native_mtef_latex_without_preview"] += 1
                    assets.diagnostics.append({"source": display, "issue": "equation_has_no_displayed_preview", "member": member})
                    return [Part(value, "math", marked)]
                item = image_part(node, trim=True)
                return [item] if item else []
            if kind in {"drawing", "pict"}:
                picture = image_part(node)
                if picture is not None:
                    return [picture]
                # A textbox sometimes carries a table with chapter content.
                textboxes = [element for element in node.iter() if name(element) == "txbxContent"]
                return [part for box in textboxes for paragraph in box if name(paragraph) == "p" for part in content(paragraph)]
            if kind == "r":
                props = child(node, "rPr")
                if props is not None:
                    color = attr(child(props, "color"), "val").upper()
                    underline = attr(child(props, "u"), "val") not in {"", "none", "0"}
                    marked = marked or (underline and color in {"FF0000", "C00000", "C0504D", "D00000", "0070C0"})
                    hidden = hidden or (role == "student" and (color == "FFFFFF" or (child(props, "vanish") is not None and attr(child(props, "vanish"), "val") not in {"false", "0"})))
                    value = "".join(item.text or "" for item in node if name(item) == "t")
                    if role == "student" and ((hidden and value.strip()) or (underline and len(value) >= 2 and not value.strip())):
                        return [Part("", "blank")]
                return [part for sub in node if name(sub) != "rPr" for part in content(sub, hidden, marked)]
            if kind == "t":
                value = (node.text or "").replace("$", "＄")
                if role == "student":
                    parts = re.split(r"([_＿﹏]{2,})", value)
                    return [Part("", "blank") if i % 2 else Part(part, marked=marked) for i, part in enumerate(parts) if part]
                return [Part(value, marked=marked)]
            if kind in {"br", "cr"}:
                return [Part("\n")]
            if kind == "tab":
                return [Part(" ")]
            return [part for sub in node for part in content(sub, hidden, marked)]

        def blocks(container):
            nonlocal count
            for node in container:
                kind = name(node)
                if kind == "p":
                    count += 1
                    ppr = child(node, "pPr")
                    style = attr(child(ppr, "pStyle"), "val") if ppr is not None else ""
                    parts = content(node)
                    if parts:
                        yield Block(parts, count, style)
                elif kind == "tbl":
                    for row in (node for node in node if name(node) == "tr"):
                        row_parts = []
                        for cell in (item for item in row if name(item) == "tc"):
                            cell_blocks = list(blocks(cell))
                            if cell_blocks:
                                if row_parts:
                                    row_parts.append(Part(" ｜ "))
                                for idx, block in enumerate(cell_blocks):
                                    if idx:
                                        row_parts.append(Part("\n"))
                                    row_parts.extend(block.parts)
                        if row_parts:
                            count += 1
                            yield Block(row_parts, count, "table-row")
                elif kind in {"sdt", "sdtContent"}:
                    yield from blocks(node)
        return list(blocks(child(doc, "body")))


def read_pdf(path, display, role, assets):
    blocks = []
    with pymupdf.open(path) as pdf:
        for page in pdf:
            for block in page.get_text("dict", sort=True)["blocks"]:
                if block["type"] == 1:
                    try:
                        url = assets.webp(block["image"], trim=True)
                        blocks.append(Block([Part(url, "image")], len(blocks) + 1))
                    except (ValueError, OSError) as exc:
                        assets.diagnostics.append({"source": display, "issue": "image_unreadable", "page": page.number + 1, "reason": str(exc)})
                else:
                    for line in block["lines"]:
                        parts = []
                        for span in line["spans"]:
                            value = span["text"].replace("$", "＄")
                            if role == "student" and span["color"] == 0xFFFFFF and value.strip():
                                parts.append(Part("", "blank"))
                            elif role == "student":
                                parts.extend(Part("", "blank") if idx % 2 else Part(part) for idx, part in enumerate(re.split(r"([_＿﹏]{2,})", value)) if part)
                            else:
                                parts.append(Part(value, marked=span["color"] in {0xFF0000, 0xC00000}))
                        if parts:
                            blocks.append(Block(parts, len(blocks) + 1))
    return blocks

@dataclass
class Pair:
    subject: str
    volume: str
    volume_order: tuple
    chapter: str
    teacher: Path
    student: Path | None


def natural(value):
    return tuple((1, int(part)) if part.isdecimal() else (0, part.casefold()) for part in re.split(r"(\d+)", value))


def volume_for(subject, rel):
    path = rel.as_posix()
    if subject == "hist":
        if "历史纲要" in path:
            value = "上" if "历史纲要（上）" in path else "下"
            return (0, ("上", "下").index(value)), f"必修 中外历史纲要（{value}）"
    order = "一二三四五六七八九十"
    match = re.search(r"(选择性必修|选必|必修)(?:第)?([上中下123456789一二三四五六七八九十]+)", path)
    if match:
        qualifier, value = match.groups()
        selected = int(qualifier != "必修")
        ordinal = int(value) if value.isdecimal() else (("上中下".index(value) + 1) if value in "上中下" else order.index(value) + 1)
        caption = value + "册" if value in "上中下" else "第" + order[ordinal-1] + "册"
        volume = ("选择性必修" if selected else "必修") + caption
        if subject in {"hist", "politics"}:
            title = re.search(r"《([^》]+)》", path)
            if title:
                volume += " " + title.group(1)
            elif subject == "hist" and selected:
                volume += " " + {1:"国家制度与社会治理", 2:"经济与社会生活", 3:"文化交流与传播"}[ordinal]
        return (selected, ordinal), volume
    match = re.search(r"政治选修/选修([123])《([^》]+)》", path)
    if subject == "politics" and match:
        ordinal, title = match.groups()
        return (1, int(ordinal)), f"选择性必修第{order[int(ordinal)-1]}册 {title}"
    return (2, 0), "专题复习"


def role_for(rel):
    if re.search(STUDENT, rel.name) or any(re.fullmatch(STUDENT, part) for part in rel.parts[:-1]):
        return "student"
    if re.search(TEACHER, rel.name) or any(re.fullmatch(TEACHER, part) for part in rel.parts[:-1]):
        return "teacher"
    return "undesignated"


def pair_key(rel, subject):
    # Collapse rendering copies and typography differences in the edition suffix only.
    parents = [
        part for part in rel.parts[1:-1]
        if not re.fullmatch(f"(?:{STUDENT}|{TEACHER}|pdf版?|word版本?)", part, re.I)
    ]
    stem = rel.stem.removesuffix(".docx")
    if subject == "math" and parents and "新人教版高中数学知识点" in parents[-1]:
        stem = parents[-1]
    elif subject == "en" and any(
        term in rel.as_posix() for term in ("微场景每日一练", "读后续写提分句型仿写", "高中英语作文提分特训")
    ):
        stem = parents[1] if len(parents) > 1 else stem
        parents = parents[:2]  # PDF and editable versions share the same exercise folder.
    normalized = unicodedata.normalize("NFKC", stem)
    normalized = DISCOVERY.sub("", normalized)
    normalized = re.sub(r"\s+|\d*页|\(\)|[-_]+", "", normalized)
    return "/".join([*parents, normalized])


ENGLISH_PRACTICE = ("微场景每日一练", "读后续写提分句型仿写", "高中英语作文提分特训")

def canonical(rel, subject, role):
    path = rel.as_posix()
    if rel.suffix.lower() != ".docx" and not (subject == "en" and rel.suffix.lower() == ".doc"):
        return False
    if subject == "cn":
        # Chapter-level versions plus the only supplied knowledge summaries for 必修下册第6单元.
        return "语文同步必背知识清单" in path and (role != "undesignated" or "第6单元（知识点总结）" in path)
    if subject == "math":
        return any(part in {"答案版", "填空版"} for part in rel.parts)
    if subject == "en":
        return "高中英语知识清单/" in path or (role != "undesignated" and any(label in path for label in ENGLISH_PRACTICE))
    if subject == "hist":
        return ("分章节" in path or re.search(r"历史选择性必修[23]", path)) and role != "undesignated"
    if subject == "geo":
        return "高中地理知识总结-分章节" in path and role != "undesignated"
    return "背诵手册" in rel.name and role != "undesignated"


def label_for(rel, subject, volume):
    if subject == "cn":
        if "第6单元（知识点总结）" in rel.as_posix():
            return "第6单元 " + rel.stem.split("知识点")[0].strip()
        return DISCOVERY.sub("", rel.stem).strip(" -_（）()")
    if subject == "hist":
        match = re.search(r"^\d+\s*(第[^（(]+)", rel.stem)
        if match:
            return match.group(1).strip()
    if subject == "geo" and rel.stem.startswith("第"):
        return re.split(DISCOVERY, rel.stem, maxsplit=1)[0].strip(" -_（）()")
    return volume


def discover(root):
    pairs = []
    reports = []
    for folder in sorted(path for path in root.iterdir() if path.is_dir()):
        subject = next((key for key, title in SUBJECTS.items() if ("高中" + title) in folder.name), None)
        all_paths = sorted((p.relative_to(root) for p in folder.rglob("*") if p.is_file()), key=lambda p: natural(p.as_posix()))
        formats = dict(sorted(Counter(path.suffix.lower() or "(无扩展名)" for path in all_paths).items()))
        print(f"{folder.name} · {len(all_paths)} 文件 · " + "  ".join(f"{kind}={total}" for kind, total in formats.items()), flush=True)
        file_entries = []
        catalog = defaultdict(lambda: defaultdict(list))
        core = defaultdict(lambda: defaultdict(list))
        for rel in all_paths:
            role = role_for(rel)
            key = pair_key(rel, subject)
            is_canonical = subject is not None and canonical(rel, subject, role)
            if rel.suffix.lower() in {".docx", ".doc", ".pdf"}:
                catalog[key][role].append(rel.as_posix())
            if is_canonical:
                core[key]["teacher" if role == "undesignated" else role].append(rel)
            reason = "selected_textbook" if is_canonical else "alternative_exercise_or_reference"
            if subject is None:
                reason = "outside_six_subjects"
            elif rel.suffix.lower() in {".doc", ".pdf"} and (
                "分章节" in key or any(
                    alt.name.lower().removesuffix(alt.suffix.lower()) == rel.name.lower().removesuffix(rel.suffix.lower())
                    and alt.suffix.lower() == ".docx" for alt in all_paths
                )
            ):
                reason = "alternate_file_format"
            elif "整册" in rel.as_posix() or (role != "undesignated" and subject in {"hist", "geo"} and len(rel.parts) == 4 and rel.suffix.lower() == ".doc"):
                reason = "whole_book_duplicate_of_selected_chapters"
            file_entries.append({"path": rel.as_posix(), "format": rel.suffix.lower(), "role": role, "selection": reason})
        for key, editions in core.items():
            teachers = editions["teacher"]
            students = editions["student"]
            if len(teachers) != 1 or len(students) > 1:
                raise RuntimeError(f"ambiguous textbook edition {folder.name} / {key}: {dict(editions)}")
            teacher = teachers[0]
            order, volume = volume_for(subject, teacher)
            chapter = label_for(teacher, subject, volume)
            if subject == "en" and order[0] == 2:
                volume = chapter = teacher.parts[2]
            pairs.append(Pair(subject, volume, order, chapter, teacher, students[0] if students else None))
        reports.append({
            "directory": folder.name, "subject_key": subject, "count": len(all_paths),
            "formats": formats, "files": file_entries,
            "edition_groups": [{"key": key, **editions} for key, editions in catalog.items() if "teacher" in editions or "student" in editions],
        })
    pairs.sort(key=lambda p: (list(SUBJECTS).index(p.subject), p.volume_order, 0 if p.chapter.startswith("第") else 1, natural(p.teacher.as_posix())))
    print(f"已识别 {len(pairs)} 组教材源文件（含只有教师内容的知识清单）", flush=True)
    return pairs, reports


def convert_legacy(root, output, pairs):
    jobs = []
    cache = output / "converted-docx"
    paths = {}
    for pair in pairs:
        for rel in (pair.teacher, pair.student):
            if rel is None or rel.suffix.lower() != ".doc":
                continue
            source = root / rel
            digest = sha256(source.read_bytes()).hexdigest()
            target = cache / (digest + ".docx")
            paths[rel] = target
            if not target.is_file():
                jobs.append({"source": str(source), "output": str(target)})
    if jobs:
        cache.mkdir(exist_ok=True)
        manifest = cache / "jobs.json"
        save_json(manifest, jobs)
        helper = Path(__file__).with_name("convert_art_100d_legacy.ps1")
        subprocess.run(
            ["powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", str(helper), "-Manifest", str(manifest)],
            check=True,
        )
    return paths


FILTER = re.compile(r"(?:^[\s\d.+·|｜-]*$|^(?:姓名[：:]|班级[：:]|学号[：:]|日期[：:]|目\s*录$|微信|扫码)|"
    r"^(?:必备|同步必背)?知识(?:点)?清单$|公众号|关注.{0,8}(?:获|领)取|版权所有|网盘|第\s*\d+\s*页\s*(?:共.*)?$)")
WIDTH_FLAGS = str.maketrans({"，": ",", "。": ".", "：": ":", "；": ";", "（": "(", "）": ")", "、": ",", "–": "-", "－": "-", "．": "."})


def chapter_key(value):
    return re.sub(r"\W+", "", unicodedata.normalize("NFKC", value)).casefold()


@lru_cache(maxsize=24000)
def normalize_map(value):
    chars, spans = [], []
    for index, char in enumerate(value):
        if char.isspace() or char in "\u200b\u200c\u200d\ufeff":
            continue
        normalized = unicodedata.normalize("NFKC", char.translate(WIDTH_FLAGS)).casefold()
        chars.extend(normalized)
        spans.extend([index] * len(normalized))
    return "".join(chars), spans


def normalize(value):
    return normalize_map(value)[0]


SOURCE_HEADING = re.compile(
    r"^(?:统编版(?:选择性)?必修[上下中]册.*|专题\s*\d+\s*[：:].*|《[^》]{1,48}》|"
    r"[（(][一二三四五六七八九十]+[）)]\s*[^。；;]{1,22}[：:]|"
    r"\d{1,2}[.．、]\s*[^。；;：:]{1,25}[：:])$"
)


def prepare(blocks, pair, role):
    result = []
    chapter = pair.chapter
    section = ""
    for block in blocks:
        text = block.text()
        if FILTER.search(text) and not (not text and any(part.kind in {"image", "blank"} for part in block.parts)):
            continue
        if (CHAPTER.search(text) and len(text) < 100 and not any(part.kind == "blank" for part in block.parts)):
            chapter = re.sub(r"\s+", " ", text).strip()
            section = ""
            continue
        if pair.subject in {"cn", "math"} and SOURCE_HEADING.fullmatch(text) and not any(
            part.kind in {"blank", "math"} or part.marked for part in block.parts
        ):
            section = text
            continue
        short_heading = (
            len(text) <= 43 and
            re.match(r"^(?:[一二三四五六七八九十]+[、.]|[ⅠⅡⅢⅣⅤⅥ]+[、.]|[IVX]+[、.])", text)
            and not re.search(r"[。；;]|\{\{blank\}\}", text)
        )
        if short_heading and not any(part.kind == "blank" or part.marked for part in block.parts):
            section = text
            continue
        if not text and not any(part.kind in {"image", "blank"} for part in block.parts):
            continue
        if role == "teacher" and len(text) < MIN_NUMBER[pair.subject] and not any(part.kind == "image" for part in block.parts):
            continue
        block.chapter, block.section = chapter, section
        result.append(block)
    return result


SEPARATOR = "\ue003"
HOLDING = "\ue004"


def mask_text(block):
    return "".join(SEPARATOR if part.kind == "image" else HOLDING if part.kind == "blank" else part.value for part in block.parts).strip()


def fit_student(teacher, student):
    reference = mask_text(teacher)
    prompt = mask_text(student)
    if not prompt:
        return None
    norm, offsets = normalize_map(reference)
    anchor = normalize(prompt)
    if anchor == norm:
        return []
    pieces = anchor.split(HOLDING)
    if len(pieces) == 1 or not norm.startswith(pieces[0]) or not norm.endswith(pieces[-1]):
        return None
    if len("".join(pieces).replace(SEPARATOR, "")) < 3 and len(pieces) > 2:
        return None

    values = []
    cursor = len(pieces[0])
    final = len(norm) - len(pieces[-1])
    for index, literal in enumerate(pieces[1:], 1):
        if index == len(pieces) - 1:
            end = final
        elif literal:
            end = norm.find(literal, cursor + 1, final + 1)
        else:
            return None  # Consecutive anonymous blanks have no reliable boundary.
        if end <= cursor:
            return None
        value = reference[offsets[cursor]: offsets[end - 1] + 1].strip()
        if not value or value.count("$") % 2 or HOLDING in value:
            return None
        values.append(value)
        cursor = end + len(literal)
    return values


def good_answer(answer):
    return bool(re.search(r"[\w$]", answer, re.UNICODE) and len(answer) <= 160 and "\n" not in answer
                and SEPARATOR not in answer and answer.count("$") % 2 == 0
                and not re.search(r"(?:或其他|答案不唯一|言之成理)", answer))


def identify_student(teachers, students):
    groups = defaultdict(list)
    for j, entry in enumerate(students):
        groups[chapter_key(entry.chapter)].append(j)
    pairs = {}
    used = set()
    min_idx = 0
    for i, teacher in enumerate(teachers):
        same_chapter = groups.get(chapter_key(teacher.chapter), [])
        exact = []
        number = NUMBER.match(normalize(mask_text(teacher)))
        first = bisect_left(same_chapter, max(min_idx, i-25))
        last = bisect_right(same_chapter, i+25)
        for j in same_chapter[first:last]:
            if j in used:
                continue
            student = students[j]
            if number:
                other = NUMBER.match(normalize(mask_text(student)))
                if other and number.group(1) != other.group(1):
                    continue
            fitted = fit_student(teacher, student)
            if fitted is None:
                continue
            # All-blank table cells are accepted only in structurally matching rows.
            retained = normalize(mask_text(student)).replace(HOLDING, "").replace(SEPARATOR, "")
            if len(retained) < 3 and (j != i or teacher.style != student.style or teacher.section != student.section):
                continue
            exact.append((abs(j - i), j, fitted))
        if exact:
            exact.sort()
            distance, j, answers = exact[0]
            if len(exact) > 1 and exact[1][0] == distance:
                continue
            pairs[i] = (j, answers)
            used.add(j)
            min_idx = j + 1
    return pairs, used


def fallback(teacher, subject):
    # Preserve atom boundaries so fill-ins cannot split an equation or expose its picture.
    content = mask_text(teacher)
    if not content or not re.search(r"[^\W_]", content.replace(SEPARATOR, "")):
        return [Part("请按本节要点重绘图示。"), Part("", "blank")], [], "manual"
    parts = []
    answers = []
    raw_parts = [part for part in teacher.parts if part.value or part.kind == "blank"]
    pending = []
    def flush():
        if pending:
            value = "".join(part.value for part in pending).strip()
            if good_answer(value):
                parts.append(Part("", "blank"))
                answers.append(value)
            else:
                parts.extend(pending)
            pending.clear()
    for part in raw_parts:
        if part.kind != "image" and part.marked:
            pending.append(part)
        else:
            flush()
            parts.append(part)
    flush()
    if answers and any(part.kind != "blank" and re.search(r"[^\W_]", part.value) for part in parts):
        return parts, answers, "auto"

    # Build an answer from a labelled definition or a complete clause. Keep the hint
    # on the screen and require self/teacher checking for long free-form responses.
    if subject == "en":
        vocabulary = re.match(r"^(\s*(?:\d{1,3}[.．、)]\s*)?)([a-zA-Z][a-zA-Z'’_/ \-]*?)(\s+(?:n|v|adj|adv|prep|vt|vi|pron|conj|det|modal|num)[.．]|[\u3400-\u9fff])", content)
        if vocabulary and len(vocabulary.group(2).strip()) <= 45 and re.search(r"[\u3400-\u9fff]", content[vocabulary.end(2):]) and "$" not in content:
            answer = vocabulary.group(2).strip().replace("_", " ")
            prompt = content[:vocabulary.start(2)] + BLANK + content[vocabulary.end(2):]
            if SEPARATOR not in prompt:
                return [Part(prompt)], [answer], "auto"
    if not any(part.kind == "image" for part in raw_parts):
        # Find the first meaningful definition separator outside formula tokens.
        atom_spans = list(INLINE.finditer(content))
        safe = lambda index: all(not atom.start() < index < atom.end() for atom in atom_spans)
        for match in re.finditer(r"[：:]\s*|[；;。！？]\s*", content):
            before, after = content[:match.end()].strip(), content[match.end():].strip(" \t\r\n。.；;")
            if len(before) < 4 or len(after) < 2 or not safe(match.end()) or not good_answer(after):
                continue
            return [Part(before + " "), Part("", "blank")], [after], "auto" if len(after) <= 38 else "manual"
        whole = content.strip(" \t\r\n。.；;")
        whole = content.strip(" \t\r\n。.；;")
        prefix = NUMBER.match(whole)
        answer = whole[prefix.end():] if prefix else whole
        if answer and len(answer) < 600:
            if "$" in whole and len(atom_spans) == 1 and len(whole[:atom_spans[0].start()].strip()) >= 4:
                formula = atom_spans[0]
                return [Part(whole[:formula.start()]), Part("", "blank"), Part(whole[formula.end():])], [formula.group()], "manual"
            if len(answer) >= 9 and "$" not in answer and "\n" not in answer:
                splits = [m.end() for m in re.finditer(r"[,，、；;\s]", answer) if len(answer) // 4 <= m.end() <= len(answer)*3 // 4]
                if splits:
                    cut = splits[-1]
                else:
                    cut = len(answer)*2//3 if re.fullmatch(r"[\u3400-\u9fff]+", answer) else 0
                if cut:
                    return [Part(whole[:-len(answer)] + answer[:cut]), Part("", "blank")], [answer[cut:]], "manual"
            cue = (teacher.section or teacher.chapter) + " · "
            if prefix:
                cue += prefix.group(0).strip() + " "
            return [Part(cue + "默写本条要点。"), Part("", "blank")], [answer], "manual"
    return [Part((teacher.section or teacher.chapter) + " · 默写本条要点。"), Part("", "blank")], [], "manual"


WRITING_CHAPTER = re.compile(r"(?:^|[-－])(?:Day\s*(\d+)|句型\s*(\d+))(?:\D|$)", re.I)
WRITING_ITEM = re.compile(r"^(\d{1,3})[.．、)）]\s*(.*[\u3400-\u9fff].*)$", re.S)


def writing_entries(blocks, teacher=False):
    entries = {}
    chapter = None
    title = ""
    for index, block in enumerate(blocks):
        paragraph = block.text()
        heading = WRITING_CHAPTER.search(paragraph)
        if heading and not re.search(r"\.{4,}|…{3,}", paragraph):
            chapter = (int(heading.group(1) or heading.group(2)), "Day" if heading.group(1) else "句型")
            title = paragraph[heading.start():].lstrip("-－").strip()
            continue
        match = WRITING_ITEM.match(paragraph)
        if not chapter or not match:
            continue
        stem = match.group(2).split(" ｜ ", 1)[0].strip()
        key = (*chapter, int(match.group(1)), normalize(stem))
        answer = ""
        if teacher and index + 1 < len(blocks):
            following = blocks[index + 1].text()
            if re.match(r"^[A-Za-z“\"(]", following) and len(re.findall(r"[A-Za-z]+", following)) >= 4:
                answer = following
        entries.setdefault(key, (title, stem, answer, block.position))
    return entries


def read_writing_blocks(path):
    # Word text boxes store a chapter label as a nested paragraph. Read these labels
    # in source order without inheriting the same text into their enclosing paragraphs.
    ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    with ZipFile(path) as archive:
        document = xml(archive.read("word/document.xml"))
    result = []
    for position, paragraph in enumerate(document.iter(ns + "p"), 1):
        value = "".join(span.text or "" for span in paragraph.findall(f"./{ns}r/{ns}t"))
        if value.strip():
            result.append(Block([Part(value.replace("$", "＄"))], position))
    return result


def parse_english_writing(root, pair):
    teacher_blocks = read_writing_blocks(root / pair.teacher)
    student_blocks = read_writing_blocks(root / pair.student) if pair.student else []
    teachers = writing_entries(teacher_blocks, teacher=True)
    students = writing_entries(student_blocks)
    rows = []
    diagnostics = []
    for key, (title, teacher_stem, answer, position) in teachers.items():
        student = students.get(key)
        if not answer:
            diagnostics.append({"issue": "missing_teacher_answer", "chapter": title, "teacher_position": position, "excerpt": teacher_stem[:110]})
            continue
        if student is None:
            diagnostics.append({"issue": "unmatched_teacher_entry", "chapter": title, "teacher_position": position, "excerpt": teacher_stem[:110]})
        identity = "\x1f".join([pair.subject, pair.volume, pair.teacher.as_posix(), str(position)])
        rows.append({
            "item_id": sha256(identity.encode()).hexdigest()[:32],
            "subject_key": pair.subject, "volume": pair.volume, "chapter": title,
            "teacher_recite_content": teacher_stem + "\n" + answer,
            "student_test_content": (student[1] if student else teacher_stem) + "\n" + BLANK,
            "answers": [answer], "teacher_images": [], "student_images": [], "answer_mode": "manual",
            "source": {"teacher": pair.teacher.as_posix(), "teacher_entry": position,
                "student": pair.student.as_posix() if pair.student else None,
                "student_entry": student[3] if student else None, "section": pair.chapter,
                "pairing": "source_pair_manual" if student else "teacher_generated"},
        })
    for key, (title, stem, _, position) in students.items():
        if key not in teachers:
            diagnostics.append({"issue": "unmatched_student_entry", "chapter": title, "student_position": position, "excerpt": stem[:110]})
    summary = {"subject_key": pair.subject, "volume": pair.volume, "chapter": pair.chapter,
        "teacher_file": pair.teacher.as_posix(), "student_file": pair.student.as_posix() if pair.student else None,
        "teacher_entries": len(teachers), "student_entries": len(students),
        "verified_alignment": sum(row["source"]["student_entry"] is not None for row in rows),
        "items": len(rows), "pairing": dict(Counter(row["source"]["pairing"] for row in rows)), "entries": diagnostics}
    if len(teachers) != len(students):
        summary["issue"] = "entry_count_mismatch"
    return rows, summary


def parse_pair(root, pair, legacy, assets):
    def read(rel, role):
        if rel is None:
            return []
        path = legacy.get(rel, root / rel)
        read_file = read_pdf if path.suffix.lower() == ".pdf" else read_docx
        return prepare(read_file(path, rel.as_posix(), role, assets), pair, role)
    if pair.subject == "en" and pair.volume_order[0] == 2:
        return parse_english_writing(root, pair)
    teachers = read(pair.teacher, "teacher")
    students = read(pair.student, "student")
    alignment, used = identify_student(teachers, students)
    rows = []
    notes = []
    dedup = set()
    for idx, teacher in enumerate(teachers):
        tc, ti = inline_content(teacher.parts)
        if not tc or (normalize(tc), tuple(ti), teacher.chapter) in dedup:
            continue
        dedup.add((normalize(tc), tuple(ti), teacher.chapter))
        mapped = alignment.get(idx)
        reference = None
        origin = "teacher_generated"
        if mapped is not None and mapped[1]:
            candidate = students[mapped[0]]
            answers = mapped[1]
            sc, si = inline_content(candidate.parts)
            if sc.count(BLANK) == len(answers) and all(good_answer(answer) for answer in answers):
                origin = "source_pair"
                mode = "auto"
                reference = candidate.position
            else:
                # Image-reliant blanks retain the real student prompt but use human grading.
                origin = "source_pair_manual"
                answers = [answer for answer in answers if SEPARATOR not in answer]
                mode = "manual"
                reference = candidate.position
        else:
            generated, answers, mode = fallback(teacher, pair.subject)
            sc, si = inline_content(generated)
            if mapped is None and pair.student:
                notes.append({"issue": "unmatched_teacher_entry", "chapter": teacher.chapter, "teacher_position": teacher.position, "excerpt": tc[:110]})
        if not sc or BLANK not in sc or tc == sc:
            raise ValueError(f"item without a valid student blank: {pair.teacher}:{teacher.position}")
        if mode == "auto" and sc.count(BLANK) != len(answers):
            raise ValueError(f"blank-answer mismatch: {pair.teacher}:{teacher.position}")
        identity = "\x1f".join([pair.subject, pair.volume, pair.teacher.as_posix(), str(teacher.position)])
        rows.append({
            "item_id": sha256(identity.encode()).hexdigest()[:32],
            "subject_key": pair.subject, "volume": pair.volume, "chapter": teacher.chapter,
            "teacher_recite_content": tc, "student_test_content": sc, "answers": answers,
            "teacher_images": ti, "student_images": si, "answer_mode": mode,
            "source": {
                "teacher": pair.teacher.as_posix(), "teacher_entry": teacher.position,
                "student": pair.student.as_posix() if pair.student else None,
                "student_entry": reference, "section": teacher.section, "pairing": origin,
            },
        })
    for i, student in enumerate(students):
        if i not in used and BLANK in inline_content(student.parts)[0]:
            notes.append({"issue": "unmatched_student_entry", "chapter": student.chapter, "student_position": student.position, "excerpt": inline_content(student.parts)[0][:110]})
    summary = {
        "subject_key": pair.subject, "volume": pair.volume, "chapter": pair.chapter,
        "teacher_file": pair.teacher.as_posix(), "student_file": pair.student.as_posix() if pair.student else None,
        "teacher_entries": len(teachers), "student_entries": len(students), "verified_alignment": len(alignment),
        "items": len(rows), "pairing": dict(Counter(row["source"]["pairing"] for row in rows)), "entries": notes,
    }
    if len(teachers) != len(students):
        summary["issue"] = "entry_count_mismatch" if pair.student else "teacher_material_only"
    return rows, summary


def save_json(path, data):
    pending = path.with_suffix(path.suffix + ".part")
    pending.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    pending.replace(path)


def print_samples(items):
    data = []
    for day in (1, 50, 100):
        group = [item for item in items if item["day_index"] == day]
        summaries = []
        for subject_key, subject in SUBJECTS.items():
            rows = [item for item in group if item["subject_key"] == subject_key]
            sample = next((item for item in rows if item["source"]["pairing"] == "source_pair"), rows[0])
            print(f"Day {day:3} {subject} {len(rows):3} 条 · {sample['volume']} · {sample['chapter']} · {sample['student_test_content'][:64]}", flush=True)
            summaries.append({
                "subject_key": subject_key, "count": len(rows), "volume": sample["volume"], "chapter": sample["chapter"],
                "item_id": sample["item_id"], "sample": sample["student_test_content"],
                "teacher": sample["teacher_recite_content"],
                "formula_count": sum((row["teacher_recite_content"].count("$") + row["student_test_content"].count("$")) // 2 for row in rows),
                "image_count": sum(len(row["teacher_images"]) + len(row["student_images"]) for row in rows),
            })
        data.append({"day_index": day, "subjects": summaries})
    return data


def schedule(items, assets):
    summary = []
    result = []
    for key, subject in SUBJECTS.items():
        rows = items[key]
        if len(rows) < 100:
            raise ValueError(f"{subject}只有 {len(rows)} 条可用知识点，无法覆盖 100 个过关日")
        assigned = Counter()
        for day in range(1, 101):
            first = (day-1) * len(rows) // 100
            last = day * len(rows) // 100
            for index in range(first, last):
                row = rows[index]
                row["sequence"] = index + 1
                row["day_index"] = day
                result.append(row)
                assigned[day] += 1
        summary.append({
            "subject_key": key, "name": subject, "item_count": len(rows),
            "min_daily": min(assigned.values()), "max_daily": max(assigned.values()),
            "volumes": dict(Counter(row["volume"] for row in rows)),
            "pairing": dict(Counter(row["source"]["pairing"] for row in rows)),
            "answer_modes": dict(Counter(row["answer_mode"] for row in rows)),
        })
    result.sort(key=lambda row: (row["day_index"], list(SUBJECTS).index(row["subject_key"]), row["sequence"]))
    if len({row["item_id"] for row in result}) != len(result):
        raise RuntimeError("duplicate stable item IDs")
    referenced = set()
    for row in result:
        for edition, key in (("teacher", "teacher_recite_content"), ("student", "student_test_content")):
            text = row[key]
            urls = row[edition + "_images"]
            tokens = re.findall(r"\{\{image:(\d+)\}\}", text)
            if tokens != [str(index) for index in range(1, len(urls) + 1)]:
                raise ValueError(f"image token mismatch {row['item_id']}")
            if text.count("$") % 2:
                raise ValueError(f"formula delimiter mismatch {row['item_id']}: {text!r}")
            referenced.update(urls)
    for url in referenced:
        local = assets.output / url.rsplit("/", 1)[-1]
        if not local.is_file() or url.rsplit("/", 1)[-1] != sha256(local.read_bytes()).hexdigest() + ".webp":
            raise ValueError(f"missing referenced WebP {url}")
    return result, summary, sorted(referenced)


def build_calendar():
    calendar = []
    for day in range(1, 101):
        week, zero = divmod(day - 1, 6)
        calendar.append({"calendar_index": len(calendar) + 1, "day_index": day, "week_index": week + 1,
            "weekday": ["周二", "周三", "周四", "周五", "周六", "周日"][zero], "weekly_day": zero + 1,
            "kind": "checkpoint", "weekly_rest_day": "周一"})
        if day % 6 == 0:
            calendar.append({"calendar_index": len(calendar) + 1, "day_index": None, "week_index": week + 1,
                "weekday": "周一", "weekly_day": None, "kind": "rest", "review_range": [day-5, day]})
    assert len(calendar) == 116
    return calendar


def parse_subject(job):
    root, pairs, legacy, asset_path = job
    assets = AssetStore(asset_path)
    rows, reports = [], []
    for pair in pairs:
        entries, report = parse_pair(root, pair, legacy, assets)
        rows.extend(entries)
        reports.append(report)
        print(f"{SUBJECTS[pair.subject]} · {pair.volume} · {pair.chapter} · {len(entries)} 条", flush=True)
    return rows, reports, assets.diagnostics, assets.stats


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("D:/"), help="Drive root to search")
    parser.add_argument("--source", type=Path, help="Use an explicit source directory instead of discovering it")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "parsed_output")
    parser.add_argument("--inventory-only", action="store_true")
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if args.source:
        root = args.source.resolve()
    else:
        matches = [p for p in args.root.glob(PREFIX + "*") if p.is_dir()]
        if len(matches) > 1:
            from datetime import date, datetime
            expected = [p for p in matches if datetime.fromtimestamp(getattr(p.stat(), "st_birthtime", p.stat().st_ctime)).date() == date(2026, 12, 10)]
            if len(expected) == 1:
                matches = expected
        if len(matches) != 1:
            raise SystemExit(f"需要唯一匹配的源目录。当前匹配 {matches}，请传入 --source。")
        root = matches[0].resolve()
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    print(f"源目录 {root}", flush=True)
    pairs, reports = discover(root)
    source_report = {"source_root": str(root), "subjects": reports, "required_subjects": SUBJECTS,
        "selected_pairs": [{"subject_key": p.subject, "volume": p.volume, "chapter": p.chapter,
            "teacher": p.teacher.as_posix(), "student": p.student.as_posix() if p.student else None} for p in pairs]}
    save_json(output / "source_inventory.json", source_report)
    if args.inventory_only:
        return

    legacy = convert_legacy(root, output, pairs)
    asset_path = output / "images"
    asset_path.mkdir(exist_ok=True)
    assets = AssetStore(asset_path)
    reports, diagnostics = [], []
    items = defaultdict(list)
    groups = defaultdict(list)
    for pair in pairs:
        groups[pair.subject].append(pair)
    if set(groups) != set(SUBJECTS):
        raise ValueError(f"缺少教材科目：{', '.join(SUBJECTS[key] for key in SUBJECTS if key not in groups)}")
    jobs = [(root, chosen, legacy, asset_path) for chosen in groups.values()]
    with ProcessPoolExecutor(max_workers=min(4, len(jobs), cpu_count() or 1)) as workers:
        for subject, (rows, pair_reports, issues, stats) in zip(groups, workers.map(parse_subject, jobs)):
            items[subject].extend(rows)
            reports.extend(pair_reports)
            diagnostics.extend(issues)
            assets.stats.update(stats)

    save_json(output / "mismatch_report.json", {"source_root": str(root), "pairs": reports,
        "image_and_equation_diagnostics": diagnostics})
    ordered, subjects, images = schedule(items, assets)
    samples = print_samples(ordered)
    preview = {"batch_tag": BATCH, "source_root": str(root), "subjects": subjects, "calendar": build_calendar(),
        "asset_urls": images, "equations": dict(assets.stats), "sample_validation": samples, "items": ordered}
    save_json(output / "art_100d_preview.json", preview)
    print(f"完成 {len(ordered)} 条，{len(images)} 张引用的 WebP，100 个过关日 / 116 个自然日", flush=True)


if __name__ == "__main__":
    main()

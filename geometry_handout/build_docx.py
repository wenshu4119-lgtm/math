#!/usr/bin/env python3
"""Build the printable Word handout from sorted Markdown chapters."""

import argparse
from dataclasses import dataclass
from math import sqrt
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.shared import Mm, Pt, RGBColor
from docx.text.run import Run
from latex2mathml.converter import convert as latex_to_mathml
from markdown_it import MarkdownIt
from markdown_it.tree import SyntaxTreeNode
from mathml2omml import convert as mathml_to_omml
from PIL import Image


ROOT = Path(__file__).resolve().parent
TITLE = "初中几何满分解题实战讲义"
SUBTITLE = "体系总览与全等变换 Part 1"
MATH_NS = "http://schemas.openxmlformats.org/officeDocument/2006/math"
FONT = "Microsoft YaHei"
BLACK = RGBColor.from_string("000000")
INK = RGBColor.from_string("20272B")
LINK = RGBColor.from_string("005D6A")


def element(tag, **attrs):
    node = OxmlElement(tag)
    prefix = tag.partition(":")[0]
    for key, value in attrs.items():
        node.set(qn(f"{prefix}:{key}"), str(value))
    return node


def set_font(style, size, *, bold=False, color=INK):
    style.font.name = FONT
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.color.rgb = color
    rfonts = style.element.get_or_add_rPr().rFonts
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        rfonts.attrib.pop(qn(attr), None)
    rfonts.set(qn("w:eastAsia"), FONT)
    rfonts.set(qn("w:cs"), FONT)


def configure_document(doc):
    section = doc.sections[0]
    section.page_width, section.page_height = Mm(210), Mm(297)
    section.left_margin = section.right_margin = Mm(20)
    section.top_margin, section.bottom_margin = Mm(18), Mm(19)
    section.footer_distance = Mm(9)

    styles = doc.styles
    normal = styles["Normal"]
    set_font(normal, 11)
    normal.paragraph_format.space_after = Pt(5)
    normal.paragraph_format.line_spacing = 1.20
    normal.paragraph_format.widow_control = True

    for name, size, spacing in (("Title", 25, 8), ("Subtitle", 13, 16)):
        style = styles[name]
        set_font(style, size, bold=name == "Title", color=BLACK)
        style.font.italic = False
        style.paragraph_format.keep_with_next = True
        style.paragraph_format.space_after = Pt(spacing)
        ppr = style.element.get_or_add_pPr()
        for border in ppr.findall(qn("w:pBdr")):
            ppr.remove(border)

    for level in range(1, 10):
        style = styles[f"Heading {level}"]
        set_font(style, {1: 19, 2: 15, 3: 12.5}.get(level, 11), bold=True, color=BLACK)
        fmt = style.paragraph_format
        fmt.space_before = Pt({1: 12, 2: 11}.get(level, 8))
        fmt.space_after = Pt(5)
        fmt.keep_with_next = True
        fmt.keep_together = True
        fmt.widow_control = True

    for name, size in (
        ("Handout Formula", 11),
        ("Handout Figure", 10),
        ("Handout Table Text", 10),
        ("Handout List", 11),
        ("Handout Code", 10),
        ("Handout Quote", 10.5),
    ):
        style = styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
        style.base_style = normal
        set_font(style, size)
    for name in ("Handout Figure", "Handout Formula"):
        fmt = styles[name].paragraph_format
        fmt.keep_together = True
        fmt.alignment = WD_ALIGN_PARAGRAPH.CENTER
        fmt.space_before = Pt(3)
        fmt.space_after = Pt(7)
    fmt = styles["Handout Table Text"].paragraph_format
    fmt.space_after = Pt(2)
    fmt.space_before = Pt(2)
    fmt.line_spacing = 1.12
    styles["Handout List"].paragraph_format.space_after = Pt(3)
    fmt = styles["Handout Code"].paragraph_format
    fmt.left_indent = Mm(7)
    fmt.line_spacing = 1.06
    fmt.keep_together = True
    fmt = styles["Handout Quote"].paragraph_format
    fmt.left_indent = fmt.right_indent = Mm(5)
    fmt.space_before = Pt(4)

    set_font(styles["Footer"], 9, color=BLACK)
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    field = element("w:fldSimple", instr="PAGE")
    run = element("w:r")
    value = element("w:t")
    value.text = "1"
    run.append(value)
    field.append(run)
    footer._p.append(field)
    settings = doc.settings.element
    update = settings.find(qn("w:updateFields"))
    if update is None:
        update = element("w:updateFields", val="true")
        settings.append(update)
    else:
        update.set(qn("w:val"), "true")
    doc.core_properties.title = TITLE
    doc.core_properties.subject = SUBTITLE
    doc.core_properties.language = "zh-CN"
    doc.core_properties.author = ""
    return section.page_width - section.left_margin - section.right_margin


def inline_math(state, silent):
    start = state.pos
    src = state.src
    if src[start] != "$" or src.startswith("$$", start):
        return False
    closing = start + 1
    while closing < state.posMax:
        if src[closing] == "\\":
            closing += 2
            continue
        if src[closing] == "$":
            break
        if src[closing] == "\n":
            return False
        closing += 1
    if closing >= state.posMax or closing == start + 1 or src.startswith("$$", closing):
        return False
    content = src[start + 1:closing].strip()
    if not content:
        return False
    if not silent:
        state.push("math_inline", "", 0).content = content
    state.pos = closing + 1
    return True


def display_math(state, start_line, end_line, silent):
    start = state.bMarks[start_line] + state.tShift[start_line]
    head = state.src[start:state.eMarks[start_line]].strip()
    if not head.startswith("$$") or state.is_code_block(start_line):
        return False
    if silent:
        return True

    last = start_line + 1
    if len(head) > 4 and head.endswith("$$"):
        formula = head[2:-2].strip()
        closed = True
    else:
        parts = [head[2:]]
        closed = False
        while last < end_line:
            begin = state.bMarks[last] + state.tShift[last]
            row = state.src[begin:state.eMarks[last]].strip()
            last += 1
            if row.endswith("$$"):
                parts.append(row[:-2])
                closed = True
                break
            parts.append(row)
        formula = "\n".join(parts).strip()

    token = state.push("math_block", "", 0)
    token.content = formula
    token.map = [start_line, last]
    token.meta["closed"] = closed
    state.line = last
    return True


def markdown_parser():
    parser = MarkdownIt("commonmark", {"html": False}).enable("table")
    parser.inline.ruler.before("escape", "math_inline", inline_math)
    parser.block.ruler.before(
        "fence", "math_block", display_math, {"alt": ["paragraph", "blockquote", "list"]}
    )
    return parser


def plain(node):
    if node.type in ("text", "math_inline", "code_inline"):
        return node.content
    return "".join(plain(child) for child in node.children)


def slug(text):
    return re.sub(r"\s+", "-", re.sub(r"[^\w\s-]", "", text.lower()).strip())


@dataclass
class Chapter:
    path: Path
    tree: SyntaxTreeNode


@dataclass
class ListNumbering:
    num_id: int
    level: int


class Handout:
    def __init__(self, chapters):
        self.doc = Document()
        self.width = configure_document(self.doc)
        self.chapters = chapters
        self.errors = []
        self.heading_bookmarks = {}
        self.link_bookmarks = {}
        self.numbering_abstracts = {}
        self._index_headings()

    def _index_headings(self):
        counter = 0
        for chapter in self.chapters:
            duplicates = {}
            for heading in (node for node in chapter.tree.children if node.type == "heading"):
                counter += 1
                text_slug = slug(plain(heading))
                occurrence = duplicates.get(text_slug, 0)
                duplicates[text_slug] = occurrence + 1
                unique_slug = f"{text_slug}-{occurrence}" if occurrence else text_slug
                bookmark = f"section_{counter}"
                self.heading_bookmarks[(chapter.path, heading.map[0])] = (bookmark, counter)
                self.link_bookmarks[(chapter.path, unique_slug)] = bookmark
                self.link_bookmarks.setdefault((chapter.path, ""), bookmark)

    def report(self, chapter, where, message):
        number = where.map[0] + 1 if where.map else 1
        self.errors.append(f"{chapter.path.name}:{number}: {message}")

    def build(self):
        first = self.chapters[0].tree.children[0]
        title_in_source = first.type == "heading" and plain(first).strip() == TITLE
        if not title_in_source:
            self.doc.add_paragraph(TITLE, style="Title")
            self.doc.add_paragraph(SUBTITLE, style="Subtitle")
        for index, chapter in enumerate(self.chapters):
            for position, node in enumerate(chapter.tree.children):
                if index == 0 and position == 0 and title_in_source:
                    title_para = self.doc.add_paragraph(style="Title")
                    self.render_inline(node.children[0], title_para, chapter, node)
                    self.attach_bookmark(chapter, node, title_para)
                    next_node = chapter.tree.children[1:2]
                    if not next_node or plain(next_node[0]).strip() != SUBTITLE:
                        self.doc.add_paragraph(SUBTITLE, style="Subtitle")
                elif title_in_source and index == 0 and position == 1 and plain(node).strip() == SUBTITLE:
                    subtitle = self.doc.add_paragraph(style="Subtitle")
                    self.render_inline(node.children[0], subtitle, chapter, node)
                    if node.type == "heading":
                        self.attach_bookmark(chapter, node, subtitle)
                else:
                    self.render_block(node, chapter, new_chapter=index > 0 and position == 0)

    def attach_bookmark(self, chapter, node, para):
        key = (chapter.path, node.map[0])
        if key not in self.heading_bookmarks:
            return
        name, number = self.heading_bookmarks[key]
        start = element("w:bookmarkStart", id=number, name=name)
        index = 1 if para._p.pPr is not None else 0
        para._p.insert(index, start)
        para._p.append(element("w:bookmarkEnd", id=number))

    def keep_question_with_figure(self):
        # A short numbered question normally precedes its paired diagram.
        paragraphs = self.doc.paragraphs
        items = []
        for previous in reversed(paragraphs):
            if previous.style.name != "Handout List":
                if 1 <= len(items) <= 4:
                    for item in items:
                        item.paragraph_format.keep_with_next = True
                    if previous.style.name == "Normal":
                        previous.paragraph_format.keep_with_next = True
                break
            items.append(previous)
            if len(items) > 4:
                break

    def render_block(self, node, chapter, *, numbering=None, depth=0, quote=False, new_chapter=False):
        kind = node.type
        if kind in ("heading", "paragraph"):
            inline = node.children[0]
            is_picture = len(inline.children) == 1 and inline.children[0].type == "image"
            if kind == "heading":
                style = f"Heading {node.tag[1:]}"
            elif is_picture:
                style = "Handout Figure"
                self.keep_question_with_figure()
            elif numbering:
                style = "Handout List"
            else:
                style = "Handout Quote" if quote else "Normal"
            para = self.doc.add_paragraph(style=style)
            if new_chapter:
                para.paragraph_format.page_break_before = True
            if numbering:
                num = para._p.get_or_add_pPr().get_or_add_numPr()
                num.get_or_add_ilvl().val = numbering.level
                num.get_or_add_numId().val = numbering.num_id
            elif depth:
                para.paragraph_format.left_indent = Mm(6 + 5 * (depth - 1))
            self.render_inline(inline, para, chapter, node)
            if kind == "heading":
                self.attach_bookmark(chapter, node, para)
        elif kind == "math_block":
            para = self.doc.add_paragraph(style="Handout Formula")
            if new_chapter:
                para.paragraph_format.page_break_before = True
            if node.meta.get("closed"):
                self.add_formula(para._p, node.content, chapter, node, display=True)
            else:
                self.report(chapter, node, "展示公式缺少结尾的 $$")
        elif kind in ("ordered_list", "bullet_list"):
            self.render_list(node, chapter, depth=depth, quote=quote)
        elif kind == "table":
            self.render_table(node, chapter)
        elif kind == "blockquote":
            for child in node.children:
                self.render_block(child, chapter, depth=depth, quote=True)
        elif kind in ("fence", "code_block"):
            para = self.doc.add_paragraph(style="Handout Code")
            run = para.add_run(node.content.rstrip("\n"))
            run.font.name = "Consolas"
        elif kind == "hr":
            self.doc.add_paragraph().paragraph_format.space_after = Pt(3)
        else:
            self.report(chapter, node, f"不支持的 Markdown 区块 {kind}")

    def render_inline(self, node, para, chapter, where, *, bold=None, italic=None, parent=None, link=False):
        parent = para._p if parent is None else parent
        for child in node.children:
            kind = child.type
            if kind in ("text", "code_inline", "softbreak", "hardbreak"):
                xml = element("w:r")
                parent.append(xml)
                run = Run(xml, para)
                run.bold, run.italic = bold, italic
                if link:
                    run.font.color.rgb = LINK
                    run.underline = True
                if kind == "hardbreak":
                    run.add_break()
                elif kind == "softbreak":
                    run.text = " "
                else:
                    run.text = child.content
                    if kind == "code_inline":
                        run.font.name = "Consolas"
            elif kind in ("strong", "em"):
                self.render_inline(
                    child, para, chapter, where,
                    bold=True if kind == "strong" else bold,
                    italic=True if kind == "em" else italic,
                    parent=parent, link=link,
                )
            elif kind == "link":
                self.add_link(child, para, parent, chapter, where, bold=bold, italic=italic)
            elif kind == "math_inline":
                self.add_formula(parent, child.content, chapter, where)
            elif kind == "image":
                self.add_image(para, child, chapter, where)
            else:
                self.report(chapter, where, f"不支持的 Markdown 行内元素 {kind}")

    def add_link(self, node, para, parent, chapter, where, *, bold, italic):
        url = node.attrs["href"]
        parts = urlsplit(url)
        dest = chapter.path if not parts.path else (chapter.path.parent / unquote(parts.path)).resolve()
        anchor = self.link_bookmarks.get((dest, unquote(parts.fragment))) if not parts.scheme and not parts.netloc else None
        if anchor:
            hyperlink = element("w:hyperlink", anchor=anchor)
        else:
            hyperlink = element("w:hyperlink")
            relationship = self.doc.part.relate_to(url, RT.HYPERLINK, is_external=True)
            hyperlink.set(qn("r:id"), relationship)
        parent.append(hyperlink)
        self.render_inline(node, para, chapter, where, parent=hyperlink, link=True, bold=bold, italic=italic)

    def add_formula(self, parent, tex, chapter, where, *, display=False):
        try:
            xml = mathml_to_omml(latex_to_mathml(tex))
            wrapper = parse_xml(f'<root xmlns:m="{MATH_NS}">{xml}</root>')
            formula = wrapper.find(qn("m:oMath"))
            terms = formula.findall(".//" + qn("m:t")) if formula is not None else []
            if not any(term.text for term in terms):
                raise ValueError("转换结果为空")
            for term in terms:
                if re.fullmatch(r"\\[A-Za-z]+", term.text or ""):
                    raise ValueError(f"无法转换命令 {term.text}")
                if not re.search(r"[\u3400-\u9fff]", term.text or ""):
                    continue
                math_run = term.getparent()
                font_props = element("w:rPr")
                font_props.append(element("w:rFonts", ascii=FONT, hAnsi=FONT, eastAsia=FONT, cs=FONT))
                math_run.insert(math_run.index(term), font_props)
            if display:
                math_paragraph = element("m:oMathPara")
                settings = element("m:oMathParaPr")
                settings.append(element("m:jc", val="center"))
                math_paragraph.append(settings)
                math_paragraph.append(formula)
                parent.append(math_paragraph)
            else:
                parent.append(formula)
        except Exception as exc:
            self.report(chapter, where, f"公式转换失败 {tex[:85]!r}，原因 {exc}")

    def add_image(self, para, node, chapter, where):
        src = urlsplit(node.attrs["src"])
        if src.scheme or src.netloc:
            self.report(chapter, where, "插图使用相对 Markdown 的本地 PNG 路径")
            return
        path = (chapter.path.parent / unquote(src.path)).resolve()
        if path.suffix.lower() != ".png" or not path.is_file():
            self.report(chapter, where, f"PNG 插图不存在或扩展名不符 {node.attrs['src']}")
            return
        try:
            with Image.open(path) as image:
                width, height = image.size
                image.verify()
            picture = para.add_run().add_picture(str(path), width=min(self.width, int(Mm(100) * width / height)))
            alt = plain(node).strip() or node.content.strip() or path.stem
            picture._inline.docPr.set("descr", alt)
        except (OSError, ValueError, ZeroDivisionError) as exc:
            self.report(chapter, where, f"无法插入插图 {path.name}，原因 {exc}")

    def get_numbering(self, *, ordered, depth, start):
        root = self.doc.part.numbering_part.element
        abstract_id = self.numbering_abstracts.get(ordered)
        if abstract_id is None:
            values = [int(item.get(qn("w:abstractNumId"))) for item in root.findall(qn("w:abstractNum"))]
            abstract_id = max(values, default=-1) + 1
            abstract = element("w:abstractNum", abstractNumId=abstract_id)
            abstract.append(element("w:multiLevelType", val="multilevel"))
            for level in range(9):
                lvl = element("w:lvl", ilvl=level)
                lvl.append(element("w:start", val=1))
                lvl.append(element("w:numFmt", val="decimal" if ordered else "bullet"))
                lvl.append(element("w:lvlText", val=f"%{level + 1}." if ordered else "•"))
                lvl.append(element("w:lvlJc", val="left"))
                ppr = element("w:pPr")
                ppr.append(element("w:ind", left=340 + level * 300, hanging=300))
                lvl.append(ppr)
                abstract.append(lvl)
            first_num = root.find(qn("w:num"))
            if first_num is None:
                root.append(abstract)
            else:
                root.insert(root.index(first_num), abstract)
            self.numbering_abstracts[ordered] = abstract_id
        number = root.add_num(abstract_id)
        level = min(depth, 8)
        number.add_lvlOverride(level).add_startOverride(start)
        return ListNumbering(number.numId, level)

    def render_list(self, node, chapter, *, depth, quote):
        numbering = self.get_numbering(
            ordered=node.type == "ordered_list", depth=depth, start=int(node.attrs.get("start", 1))
        )
        for item in node.children:
            numbered = False
            for child in item.children:
                if child.type == "paragraph" and not numbered:
                    self.render_block(child, chapter, numbering=numbering, depth=depth + 1, quote=quote)
                    numbered = True
                else:
                    self.render_block(child, chapter, depth=depth + 1, quote=quote)

    def render_table(self, node, chapter):
        rows = [row for part in node.children for row in part.children]
        if not rows:
            return
        count = len(rows[0].children)
        if any(len(row.children) != count for row in rows):
            self.report(chapter, node, "表格各行的列数不一致")
            return
        table = self.doc.add_table(rows=len(rows), cols=count)
        table.style = "Table Grid"
        table.autofit = False
        properties = table._tbl.tblPr
        borders = element("w:tblBorders")
        for direction in ("top", "left", "bottom", "right", "insideH", "insideV"):
            borders.append(element(f"w:{direction}", val="single", sz=5, color="D4DDE0"))
        properties.append(borders)
        margins = element("w:tblCellMar")
        for side in ("top", "left", "bottom", "right"):
            margins.append(element(f"w:{side}", type="dxa", w=95))
        properties.append(margins)
        weights = [sqrt(max(9, sum(len(plain(row.children[j])) for row in rows) / len(rows))) for j in range(count)]
        widths = [int(self.width * w / sum(weights)) for w in weights]
        for column, width in zip(table.columns, widths):
            column.width = width
        for index, (target, source) in enumerate(zip(table.rows, rows)):
            row_properties = target._tr.get_or_add_trPr()
            row_properties.append(element("w:cantSplit"))
            if index == 0:
                row_properties.append(element("w:tblHeader"))
            for cell, cell_node, width in zip(target.cells, source.children, widths):
                cell.width = width
                cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
                para = cell.paragraphs[0]
                para.style = "Handout Table Text"
                if index == 0:
                    cell._tc.get_or_add_tcPr().append(element("w:shd", fill="EAF0F1"))
                    para.paragraph_format.keep_with_next = True
                self.render_inline(cell_node.children[0], para, chapter, source, bold=True if index == 0 else None)


def load_chapters(folder):
    parser = markdown_parser()
    paths = sorted(folder.glob("*.md"), key=lambda path: path.name.casefold())
    if not paths:
        raise ValueError(f"找不到 Markdown 章节 {folder}")
    records, errors = [], []
    for path in paths:
        try:
            tree = SyntaxTreeNode(parser.parse(path.read_text(encoding="utf-8-sig")))
            if not tree.children:
                raise ValueError("文件没有可排版的内容")
            records.append(Chapter(path.resolve(), tree))
        except (OSError, UnicodeError, ValueError) as exc:
            errors.append(f"{path.name}: {exc}")
    if errors:
        raise ValueError("\n".join(errors))
    return records


def export_pdf(word_path, soffice):
    executable = str(soffice) if soffice else shutil.which("soffice") or shutil.which("libreoffice")
    with TemporaryDirectory(dir=word_path.parent, prefix="geometry-pdf-") as temp:
        work = Path(temp)
        rendered = work / word_path.with_suffix(".pdf").name
        if executable:
            result = subprocess.run(
                [
                    executable, f"-env:UserInstallation={(work / 'profile').as_uri()}",
                    "--headless", "--convert-to", "pdf:writer_pdf_Export",
                    "--outdir", str(work), str(word_path),
                ],
                check=False, capture_output=True, text=True, errors="replace", timeout=120,
            )
            detail = (result.stdout + "\n" + result.stderr).strip()
            if result.returncode:
                raise ValueError(f"LibreOffice 导出失败（退出码 {result.returncode}）\n{detail}")
        elif os.name == "nt":
            try:
                from scripts.word_pdf import export
                export(word_path, rendered)
            except ModuleNotFoundError as exc:
                raise ValueError("Word PDF 导出需要已安装的 Microsoft Word 和 Python comtypes。") from exc
            except Exception as exc:
                raise ValueError(f"Word PDF 导出失败，原因 {exc}") from exc
        else:
            raise ValueError("PDF 导出需要 LibreOffice。可使用 --soffice 指定路径。")
        if not rendered.is_file() or rendered.stat().st_size == 0:
            raise ValueError("PDF 导出程序没有返回可用的文件。")
        target = word_path.with_suffix(".pdf")
        rendered.replace(target)
    return target


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--chapters", type=Path, default=ROOT / "chapters", help="Markdown 章节目录")
    cli.add_argument("--output", type=Path, default=ROOT / "output" / f"{TITLE}.docx", help="DOCX 输出路径")
    cli.add_argument("--pdf", action="store_true", help="同时导出同名 PDF")
    cli.add_argument("--soffice", type=Path, help="用于 --pdf 的 LibreOffice 程序路径")
    options = cli.parse_args(argv)
    target = options.output.resolve()
    if target.suffix.lower() != ".docx":
        cli.error("--output 应为 .docx 路径")
    try:
        handout = Handout(load_chapters(options.chapters.resolve()))
        handout.build()
        if handout.errors:
            raise ValueError("\n".join(handout.errors))
        target.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=target.parent, prefix="geometry-docx-") as temp:
            staged = Path(temp) / target.name
            handout.doc.save(staged)
            staged.replace(target)
        print(target)
        if options.pdf:
            print(export_pdf(target, options.soffice.resolve() if options.soffice else None))
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        print(exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

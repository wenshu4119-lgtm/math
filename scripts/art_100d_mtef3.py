"""Recover Equation Editor 3 binary math using the pinned MathType converter.

The upstream V3 reader mistakes the auto-italic flag for an embellishment,
and its V3 tree leaves equation content outside the slot consumed by XSLT.
"""
from functools import lru_cache
from io import BytesIO
from threading import Lock

from lxml import etree
import olefile
from mathtypejx.mtef import builder, chars, mover, records3
from mathtypejx.mtef.mathml import _XSLT_DIR
from mathtypejx.mtef.stream import ByteStream


_READER_LOCK = Lock()


@lru_cache(maxsize=1)
def mathml_transform():
    return etree.XSLT(etree.parse(str(_XSLT_DIR / "transform.xsl")))


def equation_bytes(data):
    with olefile.OleFileIO(BytesIO(data)) as document:
        for stream in ("Equation Native", "EquationNative", "Equation"):
            if document.exists(stream):
                content = document.openstream(stream).read()
                break
        else:
            return b""
    length = int.from_bytes(content[8:12], "little")
    if content[:2] != b"\x1c\x00":
        return content
    return content[28:28 + length] if 0 < length <= len(content) - 28 else content[28:]


def convert_mtef3_mathml(data):
    """Return parsed MathML for a V3 OLE equation or None for a different version."""
    try:
        content = equation_bytes(data)
    except (OSError, ValueError):
        return None
    return convert_mtef3_bytes(content)


def convert_mtef3_bytes(content):
    """Convert a raw V3 MTEF stream from an equation or its displayed metafile."""
    if len(content) < 6 or content[0] != 3:
        return None
    with _READER_LOCK:
        original = records3.OPT_EMBELL
        records3.OPT_EMBELL = 0x02
        try:
            equation = records3.parse_equation_v3(ByteStream(content[5:]))
        finally:
            records3.OPT_EMBELL = original
    tree = builder.build_mtef_xml(equation)
    mtef = tree.find("mtef")
    nodes = [node for node in mtef if node.tag in {"char", "tmpl", "pile", "matrix"}]
    if not nodes:
        return None
    if len(nodes) != 1 or nodes[0].tag != "pile":
        slot = etree.Element("slot")
        etree.SubElement(slot, "options").text = "0"
        mtef.insert(mtef.index(nodes[0]), slot)
        for node in nodes:
            slot.append(node)
        etree.SubElement(slot, "end")
    mover.move(tree)
    chars.replace(tree)
    result = mathml_transform()(tree)
    return etree.tostring(result, encoding="unicode", pretty_print=False)

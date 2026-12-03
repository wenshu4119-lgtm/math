"""Check the constructions, generated image assets, and Word package."""

import argparse
import hashlib
import re
from math import isclose
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

from PIL import Image

from draw_geometry import BLACK, RED, ROOT, figure_definitions, validate
from geometry_core import angle_bisector_point, dot, length, minor_angle, project, rotate, sub, tangent_points


def verify_constructions():
    o, a, b = (0, 0), (4, 0), (0, 3)
    foot = project(o, a, b)
    assert abs(dot(foot, sub(b, a))) < 1e-12
    assert rotate(a, o, 90) == (0, 4)
    assert isclose(length(rotate(b, o, 60)), 3)
    middle = angle_bisector_point(o, a, b, 2)
    assert isclose(minor_angle(a, o, middle), 45)
    assert isclose(minor_angle(middle, o, b), 45)
    for t in tangent_points(o, 3, a):
        assert isclose(length(t), 3)
        assert abs(dot(t, sub(a, t))) < 1e-12


def verify_assets():
    image_names = set()
    for path in (ROOT / "chapters").glob("*.md"):
        text = path.read_text(encoding="utf-8")
        for link in re.findall(r"!\[[^\n\]]+\]\(\.\./assets/images/([\w-]+)\.png\)", text):
            image_names.add(link)
    definitions = figure_definitions()
    assert image_names and image_names == definitions.keys()
    checksums = set()
    for name in sorted(image_names):
        validate(name, definitions[name])
        path = ROOT / "assets" / "images" / f"{name}.png"
        with Image.open(path) as image:
            assert image.format == "PNG" and image.width >= 2000
            assert all(abs(value - 300) < .1 for value in image.info["dpi"])
            rgb = image.convert("RGB")
            rgb.thumbnail((350, 160))
            left = rgb.crop((0, 0, rgb.width//2, rgb.height))
            colors = left.getcolors(left.width * left.height)
            assert all(r < 110 or g > 100 or b > 100 for _, (r, g, b) in colors)
        svg = path.with_suffix(".svg").read_text(encoding="utf-8").lower()
        assert BLACK.lower() in svg and RED.lower() in svg and "stroke-dasharray" in svg
        checksums.add(hashlib.sha256(path.read_bytes()).digest())
    return checksums


def verify_docx(path, image_checksums):
    ns = {
        "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
        "m": "http://schemas.openxmlformats.org/officeDocument/2006/math",
        "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
        "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
    }
    with ZipFile(path) as package:
        pictures = {hashlib.sha256(package.read(p)).digest() for p in package.namelist()
                    if p.startswith("word/media/") and p.endswith(".png")}
        assert image_checksums.issubset(pictures)
        root = ElementTree.fromstring(package.read("word/document.xml"))
        math = root.findall(".//m:oMath", ns)
        assert math and root.findall(".//m:f", ns) and root.findall(".//m:rad", ns)
        assert root.findall(".//w:tbl", ns)
        assert all(el.get("descr") for el in root.findall(".//wp:docPr", ns))
    return len(math)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("docx", nargs="?", type=Path,
                        default=ROOT / "output" / "讲义预览_V1.docx")
    args = parser.parse_args()
    verify_constructions()
    assets = verify_assets()
    equations = verify_docx(args.docx, assets)
    print(f"Verified {len(assets)} PNG/SVG pairs at 300 DPI and {equations} native Word equations.")

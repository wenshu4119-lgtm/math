"""Validate the batch's standalone SVG and chemistry source data."""
from collections import Counter
import json
import math
import re
import sys
import xml.etree.ElementTree as ET

SVG_NS = "{http://www.w3.org/2000/svg}"
SVG_TAGS = set("svg title desc g rect circle ellipse line polyline polygon path text tspan defs marker clipPath".split())
PICTURE_TAGS = set("line polyline polygon circle ellipse path".split())
PERIODIC = set(
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br "
    "Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er "
    "Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm "
    "Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split()
)
SUBSCRIPTS = str.maketrans("₀₁₂₃₄₅₆₇₈₉＋", "0123456789+")


def require(check, message):
    if not check:
        raise ValueError(message)


def dimension(value):
    value = str(value)
    require(re.fullmatch(r"-?(?:\d+(?:\.\d*)?|\.\d+)", value), f"图解尺寸无效 {value}")
    return float(value)


def check_svg(source):
    require(isinstance(source, str) and re.fullmatch(r"<svg(?:\s|>)[\s\S]*</svg>", source),
            "图解必须是一个完整的内联 SVG 元素")
    require(len(source.encode()) < 36000, "图解超过 36 KB")
    require(not re.search(r"<[!?]|(?:javascript|data):|(?:NaN|Infinity)", source, flags=re.I),
            "图解包含不支持的声明、资源引用或非法数值")
    root = ET.fromstring(source)
    require(root.tag == SVG_NS + "svg", "缺少标准 SVG 命名空间")
    box = [dimension(part) for part in re.split(r"[\s,]+", root.get("viewBox", "").strip())]
    require(len(box) == 4 and 320 <= box[2] <= 2400 and 120 <= box[3] <= 1800, "viewBox 超出验收范围")
    nodes = list(root.iter())
    require(sum(element.tag in {SVG_NS + tag for tag in PICTURE_TAGS} for element in nodes) >= 2
            or sum(element.tag == SVG_NS + "rect" for element in nodes) >= 3, "图解缺少实际图元")
    require(any(element.tag == SVG_NS + "text" and "".join(element.itertext()).strip() for element in nodes),
            "图解缺少文字标注")
    require(len(list(root)) > 1, "图解元素过少")
    ids = [element.get("id") for element in nodes if element.get("id")]
    require(len(ids) == len(set(ids)), "图解重复 ID")
    known_ids = {element.get("id"): element.tag.removeprefix(SVG_NS) for element in nodes if element.get("id")}
    for element in nodes:
        tag = element.tag.removeprefix(SVG_NS)
        require(element.tag.startswith(SVG_NS) and tag in SVG_TAGS, f"图解元素 {tag} 超出现有渲染范围")
        require(element is root or tag != "svg", "图解包含嵌套 SVG")
        for key, value in element.attrib.items():
            require(not re.search(r"^on|href|^style$|^src$", key, flags=re.I)
                    and not key.startswith("{"), f"图解含不支持的属性 {key}")
            if "url" in value.casefold():
                reference = re.fullmatch(r"url\(#([A-Za-z_][\w.-]*)\)", value)
                allowed_refs = {"marker-start": "marker", "marker-mid": "marker", "marker-end": "marker"}
                require(reference and known_ids.get(reference[1]) == allowed_refs.get(key),
                        "图解引用必须指向内联定义的箭头标记")
    artwork = next((item for item in root if item.tag not in {SVG_NS + "title", SVG_NS + "desc", SVG_NS + "defs"}), None)
    require(artwork is not None and artwork.tag == SVG_NS + "rect", "第一图层必须为白底矩形")
    require(artwork.get("fill", "").lower() in {"#fff", "#ffffff", "white"}, "第一图层必须为白底")
    x, y = dimension(artwork.get("x", "0")), dimension(artwork.get("y", "0"))
    w, h = [box[i] if artwork.get(name) == "100%" else dimension(artwork.get(name, "0"))
            for name, i in (("width", 2), ("height", 3))]
    require(x <= box[0] and y <= box[1] and x + w >= box[0] + box[2] and y + h >= box[1] + box[3],
            "白底矩形未覆盖画布")
    return root


def decode_molecule(value):
    parts = re.findall(r"[A-Z][a-z]?\d*|[([]|[)\]]\d*", value)
    require("".join(parts) == value and parts, f"无法解析分子式 {value}")
    stack = [("", Counter())]
    for segment in parts:
        if segment in {"(", "["}:
            stack.append((segment, Counter()))
            continue
        if segment[0] in ")]":
            require(len(stack) > 1 and stack[-1][0] == ("(" if segment[0] == ")" else "["),
                    f"分子式分组不匹配 {value}")
            _, group = stack.pop()
            multiplier = int(segment[1:] or 1)
            require(group and multiplier >= 1, f"分子式下标无效 {value}")
            stack[-1][1].update({atom: n * multiplier for atom, n in group.items()})
            continue
        symbol, count = re.fullmatch(r"([A-Z][a-z]?)(\d*)", segment).groups()
        quantity = int(count or 1)
        require(symbol in PERIODIC and quantity >= 1, f"分子式元素或下标无效 {segment}")
        stack[-1][1].update({symbol: quantity})
    require(len(stack) == 1 and stack[0][1], f"分子式不完整 {value}")
    return stack[0][1]


def chemistry_side(raw):
    clean = re.sub(r"\s+", "", raw.translate(SUBSCRIPTS))
    side = []
    for term in clean.split("+"):
        match = re.fullmatch(r"(\d*)([A-Z][A-Za-z0-9()[\]]*)([↑↓]?)", term)
        require(match, f"无法解析方程式项 {term}")
        coefficient, formula, mark = match.groups()
        coefficient = int(coefficient or 1)
        require(coefficient >= 1, "化学计量系数须为正整数")
        side.append((coefficient, formula, mark))
    return side


def composition(side):
    totals = Counter()
    for coefficient, formula, _ in side:
        totals.update({element: coefficient * amount for element, amount in decode_molecule(formula).items()})
    return totals


def check_equation(equation, analysis):
    reactants = chemistry_side(equation["reactants"])
    products = chemistry_side(equation["products"])
    require(composition(reactants) == composition(products), f"方程式原子不守恒 {equation['display']}")
    all_coefficients = [amount for amount, _, _ in (*reactants, *products)]
    require(math.gcd(*all_coefficients) == 1, f"方程式未化为最简计量系数 {equation['display']}")
    lhs = {formula for _, formula, _ in reactants}
    rhs = {formula for _, formula, _ in products}
    require(lhs != rhs, "方程式两侧为同一物质集合")
    condition = equation["condition"].strip()
    display = equation["display"].strip()
    require(display in analysis, "结构化方程式未在解析中展示")
    if condition and condition != "常温":
        require(condition in display, f"方程式未显示条件 {condition}")
    if "O2" in lhs and ("CO2" in rhs or any(formula in rhs for formula in ("MgO", "Fe3O4", "SO2", "P2O5"))):
        require(any(key in condition for key in ("点燃", "加热", "高温", "△")), "氧气反应缺少条件")
    if lhs == {"H2O2"} and rhs == {"H2O", "O2"}:
        require("催化" in condition or "MnO2" in condition.translate(SUBSCRIPTS), "过氧化氢分解缺少催化条件")
    if lhs in ({"CaCO3"}, {"KMnO4"}, {"KClO3"}) and lhs != rhs:
        require(any(key in condition for key in ("加热", "高温", "△")), "热分解反应缺少加热条件")
    left, right = re.split(r"(?:→|⟶|⟹|=|＝)", display, maxsplit=1)
    if condition:
        for fragment in (condition, f"（{condition}）", f"({condition})", f"[{condition}]"):
            if left.strip().endswith(fragment):
                left = left.strip()[:-len(fragment)]
                break
        for fragment in (f"（{condition}）", f"({condition})", f"[{condition}]", condition):
            if right.strip().startswith(fragment):
                right = right.strip()[len(fragment):]
                break
        for fragment in (f"（{condition}）", f"({condition})", f"[{condition}]"):
            if right.strip().endswith(fragment):
                right = right.strip()[:-len(fragment)]
                break
    shown_reactants = chemistry_side(left)
    shown_products = chemistry_side(right)
    normalize = lambda side: sorted((coefficient, formula) for coefficient, formula, _ in side)
    require(normalize(shown_reactants) == normalize(reactants) and normalize(shown_products) == normalize(products),
            f"展示方程式与核验方程式不同 {display}")
    markers = {formula: mark for _, formula, mark in products + shown_products if mark}
    markers.update(equation.get("marks") or {})
    appeared = {formula: mark for _, formula, mark in shown_products if mark}
    require(not any(mark for _, _, mark in shown_reactants), "气体或沉淀标记位于反应物侧")
    gas_formulas = {"H2", "O2", "CO2", "SO2", "H2S", "NH3"}
    if not lhs & gas_formulas:
        for formula in rhs & gas_formulas:
            markers.setdefault(formula, "↑")
    soluble_salts = {"NaCl", "Na2CO3", "Na2SO4", "BaCl2", "AgNO3", "CaCl2", "CuSO4", "FeCl3", "MgCl2"}
    if lhs & soluble_salts and not any(key in condition for key in ("高温", "△", "点燃", "加热")):
        for formula in rhs & {"CaCO3", "AgCl", "BaSO4", "Cu(OH)2", "Fe(OH)3", "Mg(OH)2"}:
            markers.setdefault(formula, "↓")
    require(all(mark in {"↑", "↓"} and appeared.get(formula) == mark for formula, mark in markers.items()),
            f"方程式气体／沉淀符号不一致 {display}")


def validate_item(item, figures, counts):
    source = item.get("svg")
    check_svg(source)
    figures.add(source)
    counts["svg_valid_count"] += 1
    solution = item.get("solutionSvg")
    if solution:
        root = check_svg(solution)
        figures.add(solution)
        counts["process_svg_valid_count"] += 1
        if item["subject"] == "math" and item.get("requiresProcessSvg", False):
            require(any(node.get("stroke") == "#dc2626" and node.get("stroke-dasharray") == "5,4"
                        for node in root.iter()), "数学几何辅助线缺少指定红色虚线")
    elif item["subject"] == "math" and item.get("requiresProcessSvg", False):
        raise ValueError("数学几何题缺少独立过程图")
    if item["subject"] == "chem":
        equations = item.get("equations")
        require(isinstance(equations, list) and equations, "化学题缺少可核验方程式")
        for equation in equations:
            check_equation(equation, item["explanation"])
            counts["equations_valid_count"] += 1


def main():
    items = json.loads(sys.stdin.buffer.read())
    figures, counts, errors = set(), Counter(), []
    for item in items:
        try:
            validate_item(item, figures, counts)
        except (ET.ParseError, KeyError, TypeError, ValueError) as error:
            errors.append({"id": item.get("id"), "error": str(error)})
    result = dict(counts)
    result["distinct_svg_count"] = len(figures)
    result["errors"] = errors
    print(json.dumps(result, ensure_ascii=True))
    sys.exit(bool(errors))


if __name__ == "__main__":
    main()


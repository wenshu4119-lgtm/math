"""Printed table-of-contents identities for the 2026 Jin Kao Juan source set.

Use the question edition's order. For the seven separate volumes the question
edition is 试卷A4.pdf, whose physical pages 3–4 contain the table of contents.
History and geography use the right half of physical page 1 followed by the
left half of physical page 2 in the combined PDF. QR-only titles are excluded.
"""

EDITION_PAGES = {
    "cn": 250, "math": 130, "en": 280, "hist": 326, "geo": 294,
    "politics": 257, "phys": 263, "chem": 282, "bio": 295,
}

EDITION_ROSTER = {
    "cn": """
2025 全国一 全国二 上海春
2024 新课标I 新课标II 全国甲 北京 天津 上海 上海春
2023 新课标I 新课标II 全国乙 全国甲 北京 天津 上海 上海春
2022 新高考I 新高考II 全国乙 全国甲 北京 浙江 天津 上海 上海春
2021 新高考I 新高考II 全国乙 全国甲 北京 浙江 天津 上海 上海春
""",
    "math": """
2025 全国一 全国二 北京 天津 上海 上海春
2024 新课标I 新课标II 全国甲理 北京 天津 上海 上海春
2023 新课标I 新课标II 全国乙理 全国甲理 北京 天津 上海 上海春
2022 新高考I 新高考II 全国乙理 全国甲理 北京 天津 浙江 上海 上海春
2021 新高考I 新高考II 全国乙理 全国甲理 北京 天津 浙江 上海 上海春
""",
    "en": """
2025 全国一 全国二 浙江1 北京
2024 新课标I 新课标II 浙江1 全国甲 北京
2023 新课标I 新课标II 浙江1 全国乙 全国甲 北京 天津6 天津3 上海
2022 新高考I 新高考II 浙江6 浙江1 全国乙 全国甲 北京 天津6
2021 新高考I 新高考II 浙江6 浙江1 全国乙 全国甲 北京 天津6 天津3
""",
    "hist": """
2025 山东 北京 吉林 陕西 江苏 河南 湖北 广东 重庆 安徽 四川 云南 甘肃 浙江1
2024 北京 天津 山东 海南 吉林 广东 湖南 河北 湖北 重庆 江苏 福建 江西 安徽 贵州 广西 甘肃 浙江6 浙江1
2023 北京 天津 山东 海南 辽宁 广东 湖南 湖北 河北 重庆 江苏 福建 浙江6 浙江1
2022 北京 天津 山东 海南 辽宁 浙江6 浙江1
2021 北京 山东
""",
    "geo": """
2025 北京 山东 黑龙江 陕西 湖北 河北 江苏 湖南 河南 广东 安徽 浙江1 浙江6 新课标
2024 北京 天津 山东 海南 辽宁 广东 湖南 河北 湖北 重庆 江苏 福建 江西 安徽 贵州 广西 甘肃 浙江6 浙江1 上海
2023 北京 山东 海南 辽宁 广东 湖南 湖北 河北 重庆 江苏
2022 北京 天津 山东 海南 辽宁
2021 北京 山东 辽宁 湖南
""",
    "politics": """
2025 北京 山东 黑龙江 广东 湖北 湖南 河北 安徽 河南 陕西 江苏 浙江1
2024 北京 山东 海南 辽宁 广东 湖北 湖南 河北 江苏 福建 重庆 江西 安徽 贵州 广西 甘肃 浙江6 浙江1 新课标
2023 北京 山东 海南 辽宁 广东 湖北 湖南 河北 江苏 重庆 浙江6 浙江1 新课标
2022 北京 天津 山东 海南 辽宁
2021 北京 山东 辽宁
""",
    "phys": """
2025 北京 山东 黑龙江 广东 湖北 湖南 河北 安徽 河南 四川 陕西 云南 广西 甘肃 江苏 福建 浙江1 上海
2024 北京 天津 山东 海南 辽宁 广东 湖北 湖南 河北 重庆 江苏 福建 江西 安徽 贵州 广西 甘肃 上海
2023 北京 天津 山东 海南 辽宁 广东 湖北 湖南 河北 重庆 江苏 福建
2022 北京 天津 山东 海南 辽宁
2021 北京 天津 山东 海南 辽宁
""",
    "chem": """
2025 黑龙江 山东 河北 安徽 陕西 河南 广东 湖北 北京 江苏 云南 甘肃 浙江1 上海
2024 北京 天津 山东 海南 辽宁 广东 河北 湖南 湖北 重庆 江苏 福建 江西 安徽 贵州 广西 甘肃 浙江6 浙江1 上海
2023 北京 天津 山东 海南 辽宁 广东 河北 湖南 湖北 重庆 江苏 福建 浙江6 浙江1
2022 北京 天津 山东 海南 辽宁 湖北
2021 北京 天津 山东 海南 辽宁 湖北
""",
    "bio": """
2025 北京 广东 湖北 安徽 河南 陕西 云南 浙江1 河北 江苏 黑龙江 湖南 山东
2024 北京 天津 海南 广东 湖北 重庆 福建 安徽 贵州 广西 甘肃 浙江6 浙江1 江西 河北 江苏 山东 吉林 湖南
2023 北京 天津 海南 广东 湖北 重庆 浙江6 浙江1 河北 江苏 辽宁 湖南 山东
2022 北京 天津 海南 广东 湖北 重庆 河北 江苏 湖南 山东 辽宁
2021 北京 辽宁 湖南 山东
""",
}


def region_title(name):
    if name[-1].isdigit():
        return f"{name[:-1]}卷（{name[-1]}月）"
    if name == "上海春":
        return "上海卷（春季）"
    if name.endswith("理"):
        return f"{name[:-1]}卷（理科）"
    return name + "卷"


def verified_roster(source):
    if (source.role not in ("combined", "print") or source.pages != EDITION_PAGES.get(source.subject)
            or "5年真题试题汇编" not in source.relative):
        return {}
    entries = {}
    for line in EDITION_ROSTER[source.subject].strip().splitlines():
        year, *regions = line.split()
        for region in regions:
            entries[(int(year), region_title(region))] = {
                "editionOrdinal": len(entries) + 1,
                "path": source.relative,
                "tocPdfPages": [1, 2] if source.role == "combined" else [3, 4],
            }
    return entries

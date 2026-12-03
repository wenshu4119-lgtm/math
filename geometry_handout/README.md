# 初中几何满分解题实战讲义

当前收录第一阶段的体系与训练方案，以及第二阶段 Part 1 的手拉手、倍长中线、截长补短。讲义正文在 `chapters/`，图形定义位于 `scripts/models_*.py`。所有生成文件相对于这个项目目录存放。

## 重新生成

在 `geometry_handout/` 下运行。建议使用 Python 3.10 或以上版本，并在自己的虚拟环境中安装依赖。

```powershell
python -m pip install -r requirements.txt
python scripts/draw_geometry.py
python build_docx.py
python build_docx.py --output output/讲义预览_V1.docx --pdf
python scripts/check_build.py
```

默认 Word 输出为 `output/初中几何满分解题实战讲义.docx`。`--pdf` 在 Word 旁生成同名 PDF。PDF 转换可使用 LibreOffice，也可在 Windows 上调用已安装的 Microsoft Word。仅导出 Word 时不需要 PDF 转换器。

绘图使用 Matplotlib 的无窗口后端。默认查找微软雅黑、Noto Sans CJK SC 等中文字体。如需明示字体，运行 `python scripts/draw_geometry.py --font "字体文件的绝对路径"`。每个图名生成一份 300 DPI 双联 PNG 和一份对应 SVG。

## 新增讲义

1. 在 `chapters/` 新增带数字前缀的 UTF-8 Markdown。打包脚本按文件名顺序合并。
2. 在 `scripts/` 中新增 `models_*.py`，通过 `geometry_core.py` 的中点、交点、投影、旋转、角平分及切点函数构造坐标。导出 `FIGURES` 字典，键名就是图片文件名。
3. 在 Markdown 中把 `![图名](../assets/images/图名.png)` 独占一行。行内公式用 `$...$`，独立公式用 `$$...$$`，导入 Word 后可编辑。

`base` 和 `aux` 为按点名连接的路径，`hidden` 列出只应出现在右图的辅助点，`highlights` 给出右图填色的多边形。成组的等长、等角、平行可通过 `equal`、`angles`、`parallel` 标注，`right` 中每组按「点、直角顶点、点」传入。脚本会检验这些标记和实际坐标是否吻合。

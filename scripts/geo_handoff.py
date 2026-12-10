"""Write the four-field handoff from the committed geography import ledger."""

import os
from pathlib import Path
import tempfile


DEFAULT_HANDOFF = Path("D:/CodexGeoBulk-20261121/HANDOFF_STATUS.md")


def latest_import(db):
    return db.execute(
        """
        SELECT (SELECT COUNT(*) FROM papers WHERE full=1), geo_total, source
        FROM papers
        ORDER BY completed DESC, rowid DESC
        LIMIT 1
        """
    ).fetchone()


def write_handoff(path, committed, next_filename, template_path):
    if committed is None:
        return
    complete, total, source = committed
    text = "\n".join((
        f"- 当前累计入库 **{complete} 套完整卷，{total} 道题**",
        f"- 刚刚入库的最后一卷 **{source}**",
        f"- 下一卷待处理文件名 **{next_filename or '暂无已核准待处理卷'}**",
        f"- 第 27 套起【相关知识点】（七段式）的生成脚本 `{template_path.as_posix()}`",
        "",
    ))
    if path.is_file() and path.read_text(encoding="utf-8") == text:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="\n", dir=path.parent,
        prefix=".handoff-", suffix=".tmp", delete=False,
    ) as temp:
        temp.write(text)
        temp.flush()
        os.fsync(temp.fileno())
    staged = Path(temp.name)
    try:
        staged.replace(path)
    finally:
        staged.unlink(missing_ok=True)

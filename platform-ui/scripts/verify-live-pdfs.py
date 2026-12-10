import json
import sys
from pathlib import Path
from pypdf import PdfReader
import pdfplumber

ui_root = Path(__file__).resolve().parent.parent
pdf_dir = ui_root / "output" / "pdfs"
summary_path = ui_root / "test-results" / "live-e2e-summary.json"
out_path = ui_root / "test-results" / "pdf-audit.json"

assert summary_path.exists(), f"Missing {summary_path}"
e2e = json.loads(summary_path.read_text(encoding="utf-8"))

A4_WIDTH_PT = 595.28
A4_HEIGHT_PT = 841.89

audit_items = []

for entry in e2e["pdfs"]:
    fname = entry["filename"]
    pdf_file = pdf_dir / fname
    assert pdf_file.exists(), f"Missing PDF: {pdf_file}"
    reader = PdfReader(str(pdf_file))
    pages = len(reader.pages)
    assert pages >= 1, f"{fname}: zero pages"

    first_box = reader.pages[0].mediabox
    w = float(first_box.width)
    h = float(first_box.height)
    assert abs(w - A4_WIDTH_PT) < 6 and abs(h - A4_HEIGHT_PT) < 6, f"{fname}: non-A4 size {w}x{h}"

    extracted_chunks = []
    with pdfplumber.open(str(pdf_file)) as pdf:
        for p in pdf.pages:
            extracted_chunks.append(p.extract_text() or "")
    full_text = "\n".join(extracted_chunks)
    compact_text = "".join(full_text.split())
    image_count = sum(len(p.images) for p in reader.pages)

    # Privacy, formula, image, pagination & state checks on actual extracted PDF content
    if fname.startswith("parent-"):
        assert "UNIQUE_STUDENT_WORKTEXT" not in compact_text, f"{fname} leaked student workText!"
        assert "UNIQUE_TEACHER_PRIVATE_FEEDBACK" not in compact_text, f"{fname} leaked teacher private feedback!"
    if fname == "parent-homework-summaries.pdf":
        assert "UNIQUE_PARENT_PUBLIC_SUMMARY" in compact_text, f"{fname} missing familySummary!"
    if fname == "teacher-homework-feedback.pdf":
        assert "UNIQUE_TEACHER_PRIVATE_FEEDBACK" in compact_text, f"{fname} missing teacher feedback!"
        assert "UNIQUE_STUDENT_WORKTEXT" in compact_text, f"{fname} missing student workText!"
    if fname == "teacher-paper-report.pdf":
        assert "2.5" in compact_text, f"{fname} missing partial score 2.5"
    if fname == "teacher-upload-image.pdf":
        assert len(reader.pages[0].images) >= 1, f"{fname} missing embedded PNG image!"
        assert "图片 1 张" in entry.get("checklistText", ""), f"{fname} missing checklist image count!"
        assert "手写卷面核对" in compact_text, f"{fname} missing reviewed OCR/manual text!"
        assert "2x+3=8" in compact_text and "√16=4" in compact_text, f"{fname} missing formula text!"
    if fname in ("admin-audit.pdf", "teacher-growth.pdf", "parent-growth.pdf", "teacher-homework-feedback.pdf"):
        assert pages >= 2, f"{fname}: expected multi-page (>=2) PDF, got {pages}"
    if fname == "sources-and-credits.pdf":
        assert pages >= 2, f"{fname}: expected multi-page (>=2) PDF, got {pages}"
        for needle in ("Antigravity", "Codex", "thewyj.uk", "DeepTutor", "Apache", "Chart.js", "PyMuPDF", "待核实"):
            assert needle in compact_text, f"{fname} missing required credit term: {needle}"
        for forbidden in ("IsolatedTestPass", "127.0.0.1", "SESSION_SECRET", "accounts.txt"):
            assert forbidden not in compact_text, f"{fname} leaked sensitive token: {forbidden}"
    if fname == "unauth-parent-upload-image.pdf":
        assert entry["printDisabled"] is True
        assert len(reader.pages[0].images) == 0, f"{fname} leaked protected image!"
        assert "2x+3=8" not in compact_text, f"{fname} leaked upload review formula text!"
    if fname.startswith("empty-"):
        assert entry["printDisabled"] is True
        assert "UNIQUE_" not in compact_text, f"{fname} leaked data on empty export!"
        assert ("暂无" in compact_text or "空" in compact_text or "无" in compact_text or "尚未就绪" in compact_text), f"{fname} missing empty notice"
    if fname.startswith("unauth-"):
        assert entry["printDisabled"] is True
        assert "UNIQUE_" not in compact_text, f"{fname} leaked data on unauthorized export!"
        assert ("无访问权限" in compact_text or "失败" in compact_text or "无权" in compact_text or "禁止" in compact_text or "不存在" in compact_text), f"{fname} missing error notice"

    audit_items.append({
        "filename": fname,
        "expectation": entry["expectation"],
        "printDisabled": entry["printDisabled"],
        "pages": pages,
        "imageCount": image_count,
        "widthPt": round(w, 2),
        "heightPt": round(h, 2),
        "textLength": len(full_text)
    })

assert len(audit_items) == 15, f"Expected 15 PDFs, got {len(audit_items)}"

report = {
    "ok": True,
    "totalPdfs": len(audit_items),
    "items": audit_items
}
out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))

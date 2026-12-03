"""Export a DOCX using Microsoft Word's native Windows PDF renderer."""

from pathlib import Path


def export(source: Path, destination: Path):
    try:
        from comtypes import COMError
        from comtypes.client import CreateObject, GetActiveObject
    except ImportError as error:
        raise RuntimeError("Install comtypes to export PDF with Word on Windows.") from error

    source = source.resolve(strict=True)
    destination = destination.resolve()
    document = None
    try:
        app = GetActiveObject("Word.Application", dynamic=True)
        owns_app = False
    except (COMError, OSError):
        app = CreateObject("Word.Application", dynamic=True)
        owns_app = app.Documents.Count == 0

    try:
        if owns_app:
            app.Visible = False
            app.DisplayAlerts = 0
        # FileName, ConfirmConversions, ReadOnly, AddToRecentFiles
        document = app.Documents.Open(str(source), False, True, False)
        document.ExportAsFixedFormat(str(destination), 17)
    finally:
        if document is not None:
            try:
                document.Close(0)
            except (AttributeError, COMError, OSError):
                pass
        if owns_app:
            try:
                if app.Documents.Count == 0:
                    app.Quit(0)
            except (AttributeError, COMError, OSError):
                # Some Word versions disconnect before the COM Quit call returns.
                pass

    if not destination.is_file() or destination.stat().st_size == 0:
        raise RuntimeError(f"Word did not generate a PDF at {destination}")

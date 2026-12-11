"""Restore the D1 export locally and produce a same-point snapshot of key tables."""

import json
from pathlib import Path
import sqlite3
import sys


KEY_TABLES = (
    "question_bank", "knowledge_textbook_lesson_guides", "art_100d_items",
    "art_120d_questions", "student_profiles", "student_manual_progress",
    "student_blind_attempts", "art_100d_progress", "art_120d_progress",
    "art_100d_review_attempts", "art_quiz_attempts", "art_gaokao_weekly_attempts",
    "parent_student_links", "student_file_archives",
)


def snapshot(source, target):
    with sqlite3.connect(":memory:") as db:
        db.executescript(source.read_text(encoding="utf-8-sig"))
        if db.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
            raise ValueError("D1 SQL restore failed SQLite integrity verification")
        table_count = db.execute("SELECT count(*) FROM sqlite_schema WHERE type = 'table'").fetchone()[0]
        db.execute("ATTACH DATABASE ? AS snapshot", (str(target),))
        counts = {}
        for table in KEY_TABLES:
            db.execute(f'CREATE TABLE snapshot."{table}" AS SELECT * FROM main."{table}"')
            counts[table] = db.execute(f'SELECT count(*) FROM snapshot."{table}"').fetchone()[0]
        db.commit()
        return {"tableCount": table_count, "snapshotRows": counts}


if __name__ == "__main__":
    try:
        print(json.dumps(snapshot(Path(sys.argv[1]), Path(sys.argv[2]))))
    except (sqlite3.Error, OSError, ValueError) as error:
        print(f"D1 local restore or key snapshot failed ({type(error).__name__})", file=sys.stderr)
        sys.exit(1)

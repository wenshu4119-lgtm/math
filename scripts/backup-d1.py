"""Restore the D1 export locally and produce a same-point snapshot of key tables."""

import json
from contextlib import closing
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


HANDOUT_TABLES = (
    "senior_math_handout_runs", "senior_math_handout_documents",
    "senior_math_handout_questions", "senior_math_handout_assets",
    "senior_math_handout_attempts", "senior_math_handout_progress",
    "senior_math_handout_student_practice", "senior_math_handout_student_attempts",
    "senior_math_handout_student_progress",
)


def restore_export(db, source):
    # D1 dumps may contain multiline strings, comments and triggers. Bound memory
    # without ever cutting SQL at an embedded semicolon or committing mid-script.
    lines, size = [], 0
    with source.open(encoding="utf-8-sig", newline="") as stream:
        for line in stream:
            lines.append(line)
            size += len(line)
            if (size >= 512 * 1024 and line.rstrip().endswith(";")
                    and hasattr(db, "autocommit")):
                block = "".join(lines)
                if sqlite3.complete_statement(block):
                    db.executescript(block)
                    lines, size = [], 0
        if lines:
            db.executescript("".join(lines))


def snapshot(source, target, tables=KEY_TABLES):
    # In legacy transaction mode executescript commits any previous transaction
    # before the next block. Older Python versions must restore in one call.
    options = {"autocommit": True} if hasattr(sqlite3.Connection, "autocommit") else {}
    with closing(sqlite3.connect(":memory:", **options)) as db:
        restore_export(db, source)
        if db.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
            raise ValueError("D1 SQL restore failed SQLite integrity verification")
        table_count = db.execute("SELECT count(*) FROM sqlite_schema WHERE type = 'table'").fetchone()[0]
        db.execute("ATTACH DATABASE ? AS snapshot", (str(target),))
        counts = {}
        if tables == KEY_TABLES:
            # Older exports predate appointment storage and creation of the cleanup queue.
            known = {row[0] for row in db.execute("SELECT name FROM sqlite_schema WHERE type='table'")}
            tables = tables + tuple(name for name in (
                "lesson_reservations", "lesson_teacher_unavailable", "teacher_student_assignments",
                "user_lesson_plans", "teacher_dispatch_acceptances", "teacher_classroom_assessments",
                "student_cleanup_jobs", "art_study_marks", "art_quiz_drafts",
                "guest_course_art_study_marks", "guest_course_art_quiz_drafts",
            ) if name in known)
        if tables == HANDOUT_TABLES and db.execute(
                "SELECT 1 FROM sqlite_schema WHERE type='table' AND name='senior_math_handout_student_sync'"
        ).fetchone():
            tables += ("senior_math_handout_student_sync",)
        for table in tables:
            db.execute(f'CREATE TABLE snapshot."{table}" AS SELECT * FROM main."{table}"')
            counts[table] = db.execute(f'SELECT count(*) FROM snapshot."{table}"').fetchone()[0]
        db.commit()
        if db.execute("PRAGMA snapshot.quick_check").fetchall() != [("ok",)]:
            raise ValueError("Key-table snapshot failed SQLite integrity verification")
        return {"tableCount": table_count, "snapshotRows": counts}


if __name__ == "__main__":
    try:
        groups = {"main": KEY_TABLES, "handouts": HANDOUT_TABLES}
        print(json.dumps(snapshot(Path(sys.argv[1]), Path(sys.argv[2]),
                                  groups[sys.argv[3] if len(sys.argv) > 3 else "main"])))
    except (sqlite3.Error, OSError, ValueError) as error:
        print(f"D1 local restore or key snapshot failed ({type(error).__name__})", file=sys.stderr)
        sys.exit(1)

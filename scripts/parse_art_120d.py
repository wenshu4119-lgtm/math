"""Cache local OCR for the scanned Tianli question and answer books.

Install art_120d_requirements.txt and the Windows Simplified Chinese OCR
language capability. Run this script, then build_art_120d_dataset.py.
Both commands resume from the existing OCR cache in parsed_output.
"""
from __future__ import annotations

import argparse
from functools import lru_cache
from itertools import zip_longest
import json
from pathlib import Path
import os
import subprocess
from tempfile import TemporaryDirectory
import time

import pymupdf

SUBJECTS = dict(zip(('cn', 'math', 'en', 'physics', 'chemistry', 'biology', 'hist', 'politics'), '语文 数学 英语 物理 化学 生物 历史 政治'.split()))


def discover(root: Path):
    for code, subject in SUBJECTS.items():
        folder, = root.glob(f'*【{subject}】*')
        pdfs = sorted(path for path in folder.rglob('*.pdf') if not path.stem.endswith('(1)'))
        question, = (path for path in pdfs if path.name.startswith(subject + '-'))
        answer, = (path for path in pdfs if '答案' in path.stem)
        yield code, question, answer


def atomic_json(path: Path, data):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    temporary.replace(path)


@lru_cache(maxsize=16)
def open_book(path: Path):
    return pymupdf.open(path)


def windows_ocr_all(books, cache, processes, pilot):
    cache = cache.resolve()
    cache.mkdir(parents=True, exist_ok=True)
    worker = Path(__file__).with_name('ocr_art_120d_windows.ps1').resolve()
    powershell = Path(os.environ['SystemRoot']) / 'System32/WindowsPowerShell/v1.0/powershell.exe'
    book_jobs = [
        [(code, kind, path, index) for index in range(len(open_book(path))) if not pilot or index < pilot]
        for code, question, answer in books for kind, path in (('question', question), ('answer', answer))
    ]
    jobs = [job for batch in zip_longest(*book_jobs) for job in batch if job is not None]
    started = time.monotonic()
    with TemporaryDirectory(prefix='art-120d-', dir=cache.parent) as temporary:
        stage = Path(temporary)
        queues = [[] for _ in range(processes)]
        pending = []
        for code, kind, path, index in jobs:
            tag = f'{code}-{kind}-{index + 1:04}'
            output = cache / f'{tag}.json'
            if output.exists():
                continue
            image = stage / f'{tag}.png'
            page = open_book(path)[index]
            queues[len(pending) % processes].append({
                'image': str(image), 'output': str(output), 'subject': code, 'kind': kind,
                'file': path.name, 'page': index + 1, 'landscape': page.rect.width > page.rect.height,
            })
            pending.append((path, index, image, output))
        if not pending:
            return
        workers = []
        try:
            for index, queue in enumerate(queues):
                if not queue:
                    continue
                queue_path = stage / f'jobs-{index}.jsonl'
                queue_path.write_text(''.join(json.dumps(job) + '\n' for job in queue), encoding='utf-8')
                workers.append(subprocess.Popen([
                    str(powershell), '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
                    '-File', str(worker), '-Jobs', str(queue_path),
                ], creationflags=subprocess.CREATE_NO_WINDOW))
            retired = 0
            for count, (path, index, image, _) in enumerate(pending, 1):
                if any(worker.poll() not in (None, 0) for worker in workers):
                    raise RuntimeError('Windows OCR worker exited before completing its queue.')
                if count - retired > 40:
                    _, _, retired_image, completed = pending[retired]
                    while not completed.exists():
                        if any(worker.poll() not in (None, 0) for worker in workers):
                            raise RuntimeError('Windows OCR worker exited before completing its queue.')
                        time.sleep(0.03)
                    retired_image.unlink(missing_ok=True)
                    retired += 1
                pixmap = open_book(path)[index].get_pixmap(dpi=174, colorspace=pymupdf.csGRAY)
                temporary_image = image.with_suffix('.partial.png')
                temporary_image.write_bytes(pixmap.tobytes('png'))
                temporary_image.replace(image)
                if count % 50 == 0:
                    done = sum(output.exists() for _, _, _, output in pending)
                    print(f'OCR {done}/{len(pending)} pages in {time.monotonic() - started:.1f}s', flush=True)
            for worker_process in workers:
                if worker_process.wait():
                    raise RuntimeError('Windows OCR worker returned an error.')
            print(f'OCR {len(pending)}/{len(pending)} pages in {time.monotonic() - started:.1f}s', flush=True)
        finally:
            for worker_process in workers:
                if worker_process.poll() is None:
                    worker_process.terminate()
                    worker_process.wait()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path('D:/高考基础题'))
    parser.add_argument('--output', type=Path, default=Path('parsed_output'))
    parser.add_argument('--workers', type=int, default=3)
    parser.add_argument('--pilot-pages', type=int, default=0)
    args = parser.parse_args()
    books = list(discover(args.source))
    if args.workers < 1 or args.pilot_pages < 0:
        parser.error('--workers must be positive and --pilot-pages cannot be negative')
    windows_ocr_all(books, args.output / 'art_120d_windows_ocr', args.workers, args.pilot_pages)


if __name__ == '__main__':
    main()

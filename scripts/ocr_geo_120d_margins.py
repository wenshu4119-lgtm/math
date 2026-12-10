"""Read printed question numbers in the narrow left margin of each geography column."""

from __future__ import annotations

import argparse
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image
import pymupdf


COLUMNS = ((.044, .122), (.498, .576))
Y0, Y1 = .034, .956
GAP = 100


def margin_image(page):
    width, height = page.rect.width, page.rect.height
    strips = []
    for left, right in COLUMNS:
        box = pymupdf.Rect(width*left, height*Y0, width*right, height*Y1)
        pixmap = page.get_pixmap(clip=box, dpi=284, alpha=False)
        array = np.array(Image.frombytes('RGB', (pixmap.width,pixmap.height), pixmap.samples),dtype=np.int16)
        red, green, blue = array[:,:,0], array[:,:,1], array[:,:,2]
        dark = (red + green + blue) / 3
        clean = np.where((blue-red)>22, 255, np.minimum(255,dark*1.10+19)).astype(np.uint8)
        strips.append(Image.fromarray(clean))
    dims = [image.width for image in strips]
    combined = Image.new('L', (sum(dims)+GAP, strips[0].height), 'white')
    combined.paste(strips[0], (0,0))
    combined.paste(strips[1], (dims[0]+GAP,0))
    return combined, dims


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--out', type=Path, default=Path('parsed_output/geo_120d_margin_ocr'))
    parser.add_argument('--last-page', type=int, default=180)
    args = parser.parse_args()
    source = args.source or next(Path('D:/').glob('53*地理.pdf'))
    output = args.out.resolve()
    output.mkdir(parents=True, exist_ok=True)
    powershell = Path(os.environ['SystemRoot']) / 'System32/WindowsPowerShell/v1.0/powershell.exe'
    worker = Path(__file__).with_name('ocr_art_120d_windows.ps1').resolve()
    with pymupdf.open(source) as book, TemporaryDirectory(prefix='geo-margin-', dir=output.parent) as temporary:
        stage = Path(temporary)
        queues = [[], [], []]
        inputs = []
        for page_number in range(6, args.last_page+1):
            filename = f'geo-margin-{page_number:04}'
            target = output / (filename+'.json')
            if target.exists():
                continue
            picture = stage / (filename+'.png')
            image, widths = margin_image(book[page_number-1])
            image.save(picture)
            queues[len(inputs)%len(queues)].append({'image':str(picture),'output':str(target),'page':page_number,
                'columnRanges':COLUMNS,'gap':GAP,'pixelWidths':widths,'pageY':[Y0,Y1]})
            inputs.append(picture)
        processes = []
        for index, queue in enumerate(queues):
            if queue:
                path = stage / f'jobs-{index}.jsonl'
                path.write_text(''.join(json.dumps(row)+'\n' for row in queue),encoding='utf-8')
                processes.append(subprocess.Popen([str(powershell),'-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
                    '-File',str(worker),'-Jobs',str(path)],creationflags=subprocess.CREATE_NO_WINDOW))
        if any(code != 0 for code in [child.wait(timeout=125) for child in processes]):
            raise RuntimeError('Geography margin OCR failed. Completed pages are kept.')
        print(f'Margin OCR completed {len(inputs)} pages',flush=True)


if __name__ == '__main__':
    main()

"""Reproducible, independently encrypted volumes for the hourly backup."""
from __future__ import annotations
import gzip
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import sys
import tarfile

ROOT = Path(__file__).resolve().parents[2]
DOCS = 'data/senior-math-jingjiang/同步'
DBS = ('mingshi-planning-db', 'mingshi-senior-math-handouts-db')
LIMIT = 64 * 1024 * 1024
TEMP = re.compile(r'^(?:~\$|\.~lock\.|\.~\$|~WR[DLST]|\.DS_Store$|Thumbs\.db$)|(?:~|\.(?:bak|sw[op]|temp|tmp|asd|wbk|part|download|crdownload|pyc|log))$', re.I)
PRIVATE = re.compile(r'^(?:\.git|\.backup(?:\.env)?|\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.ssh|id_(?:rsa|dsa|ed25519)(?:\..*)?|node_modules|__pycache__|\.wrangler|\.npmrc|\.netrc|\.git-credentials)$|\.(?:pem|key|pfx|p12|kdbx)$', re.I)


def normal(name):
    p = PurePosixPath(name)
    if (not name or p.is_absolute() or not p.parts or p.as_posix() != name or '..' in p.parts or
            re.search(r'[:\\\x00-\x1f]', name) or any(s.endswith((' ', '.')) for s in p.parts)):
        raise ValueError('Unsafe source path')
    return not any(TEMP.search(s) or PRIVATE.search(s) for s in p.parts)


def regular(file, parent):
    if not file.is_relative_to(parent) or file.resolve(strict=True) != file or not file.is_file():
        raise ValueError('Source must be a regular file below the project')
    if getattr(file.lstat(), 'st_file_attributes', 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        raise ValueError('Reparse point in source')
    return file


def read(file):
    before = file.stat()
    data = file.read_bytes()
    after = file.stat()
    if (before.st_mtime_ns, before.st_size, before.st_ino) != (after.st_mtime_ns, len(data), after.st_ino):
        raise ValueError('Source changed while being read, retry required')
    return data


def docs():
    directory = ROOT / DOCS
    if not directory.is_dir() or directory.resolve() != directory:
        raise ValueError('Expected private handout directory missing')
    records = {}
    skipped = 0
    for file in sorted(directory.rglob('*')):
        if file.is_symlink() or file.is_junction():
            raise ValueError('Link in private handout tree')
        if file.is_dir():
            continue
        rel = file.relative_to(ROOT).as_posix()
        if not normal(rel):
            skipped += 1
            continue
        data = read(regular(file, ROOT))
        records[rel] = [len(data), hashlib.sha256(data).hexdigest()]
    if not records:
        raise ValueError('Empty handout source tree')
    return records, skipped


def code_files():
    data = subprocess.check_output(['git', 'ls-files', '-co', '--exclude-standard', '-z'], cwd=ROOT)
    all_files = set(data.decode('utf8').split('\0')) - {''}
    # Keep the private deployment config only inside the encrypted backup.
    all_files.add('wrangler.jsonc')
    result = []
    for name in sorted(all_files):
        if not normal(name) or name.startswith(('scratch/', 'logs/', 'outputs/', 'tmp/', DOCS + '/')):
            continue
        file = ROOT / name
        if file.exists():
            regular(file, ROOT)
            result.append(name)
    if not {'paper-worker.mjs', 'wrangler.jsonc', 'index.html'}.issubset(result):
        raise ValueError('Missing project entry point')
    return result


def canonical(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()


def inspect_docs(stage):
    data, skipped = docs()
    (stage / 'docs.json').write_bytes(canonical(data))
    return dict(files=len(data), excluded=skipped, bytes=sum(rec[0] for rec in data.values()),
                sha256=hashlib.sha256(canonical(data)).hexdigest())


def sql_parts(source):
    # The export bytes remain identical. Boundaries follow large INSERT groups
    # so changing progress rows need not re-upload large static question tables.
    boundaries = [0]
    last = None
    pos = 0
    insert = re.compile(rb'^INSERT INTO ["\x60\[]?([a-zA-Z_0-9]+)')
    with source.open('rb') as stream:
        for line in stream:
            match = insert.match(line)
            if match and match[1] != last:
                boundaries.append(pos)
                last = match[1]
            pos += len(line)
    boundaries.append(pos)
    points = [0]
    for start, end in zip(boundaries, boundaries[1:]):
        if end - start >= 8 * 1024 * 1024:
            if points[-1] != start:
                points.append(start)
            while end - points[-1] > LIMIT:
                points.append(points[-1] + LIMIT)
            points.append(end)
        elif end - points[-1] > LIMIT:
            points.append(start)
    if points[-1] != pos:
        points.append(pos)
    with source.open('rb') as stream:
        for start, end in zip(points, points[1:]):
            yield stream.read(end - start)


def write_volume(stage, parts, records, kind):
    number = len(parts)
    target = stage / ('vol-%04d.tar.gz' % number)
    with target.open('wb') as f, gzip.GzipFile(filename='', fileobj=f, mode='wb', compresslevel=5, mtime=0) as zipped:
        with tarfile.open(fileobj=zipped, mode='w|', format=tarfile.PAX_FORMAT) as tar:
            for name, contents, mode in records:
                info = tarfile.TarInfo(name)
                info.size = len(contents)
                info.mode = mode
                tar.addfile(info, io.BytesIO(contents))
    if not 0 < target.stat().st_size < 89 * 1024 * 1024:
        raise ValueError('Unexpected compressed volume size')
    parts.append({'file': target.name, 'kind': kind})


def retire_export_copy(stage, name, volumes, expected):
    """Release only this loop's temporary SQL, after byte-exact tar readback."""
    hourly = ROOT / '.backup' / 'hourly'
    if (stage.name != 'stage' or stage.parent.parent != hourly or
            not re.fullmatch(r'\d{8}T\d{9}Z', stage.parent.name) or
            name not in {'d1/' + db + '.sql' for db in DBS}):
        return
    state = json.loads((hourly / 'state.json').read_bytes())
    if state.get('id') != stage.parent.name or state.get('phase') != 'encrypting':
        return
    digest = hashlib.sha256()
    total = 0
    for volume in volumes:
        with tarfile.open(regular(stage / volume['file'], stage), 'r:gz') as tar:
            item = tar.next()
            if not item or not item.isreg() or item.name != name:
                raise ValueError('Unexpected SQL tar member')
            with tar.extractfile(item) as stream:
                while data := stream.read(1024 * 1024):
                    digest.update(data)
                    total += len(data)
            if tar.next() is not None:
                raise ValueError('Unexpected second SQL tar member')
    if [total, digest.hexdigest()] != expected:
        raise ValueError('SQL tar readback failed')
    regular(stage / name, stage).unlink()


def pack(stage):
    stored = json.loads((stage / 'docs.json').read_bytes())
    catalog = {}
    parts = []
    groups = {}
    for file in sorted(stored):
        # Stable filename grouping keeps most volumes reusable after a rename.
        group = int(hashlib.sha256(file.encode()).hexdigest()[:8], 16) % 12
        groups.setdefault(group, []).append(file)
    source_files = code_files()
    for file in source_files:
        ext = PurePosixPath(file).suffix.lower()
        if ext in {'.docx', '.doc', '.png', '.webp', '.jpg', '.jpeg', '.gif', '.ico',
                   '.svg', '.woff', '.woff2', '.pdf', '.gz', '.zip'}:
            category = 'assets'
        elif ext in {'.sql', '.ndjson', '.csv', '.tsv', '.json'} and not file.startswith('migrations/'):
            category = 'datasets'
        else:
            category = 'source'
        groups.setdefault(category, []).append(file)
    for key, files in groups.items():
        kind = 'documents' if isinstance(key, int) else 'code'
        group, size = [], 0
        for file in files:
            contents = read(regular(ROOT / file, ROOT))
            expected = [len(contents), hashlib.sha256(contents).hexdigest()]
            if kind == 'documents' and expected != stored[file]:
                raise ValueError('Handout changed before archive creation')
            if group and size + len(contents) > LIMIT:
                write_volume(stage, parts, group, kind)
                size, group = 0, []
            catalog[file] = expected
            mode = 0o755 if file.startswith('.githooks/') else 0o600
            group.append((file, contents, mode))
            size += len(contents)
        if group:
            write_volume(stage, parts, group, kind)
    if sorted(stored) != sorted(f for f in catalog if f.startswith(DOCS + '/')):
        raise ValueError('Handout coverage mismatch')
    for db in DBS:
        name = 'd1/' + db + '.sql'
        offset = len(parts)
        sha = hashlib.sha256()
        size = 0
        for contents in sql_parts(regular(stage / name, stage)):
            sha.update(contents)
            size += len(contents)
            write_volume(stage, parts, [(name, contents, 0o600)], 'sql')
        if not size:
            raise ValueError('Empty SQL')
        catalog[name] = [size, sha.hexdigest()]
        retire_export_copy(stage, name, parts[offset:], catalog[name])
    inventory = {'files': catalog, 'format': 1, 'kinds': [p['kind'] for p in parts]}
    write_volume(stage, parts, [('inventory.json', canonical(inventory), 0o600)], 'inventory')
    return {'parts': parts, 'sourceCount': len(source_files),
            'sql': {db: catalog['d1/' + db + '.sql'] for db in DBS},
            'sourceSha256': hashlib.sha256(canonical({n: catalog[n] for n in source_files})).hexdigest()}


def unpack(stage, count, output=None):
    # No extractall, symlinks, paths from unchecked input, or writes over existing files.
    if output is not None:
        if output.exists() or not output.parent.is_dir() or output.parent.resolve() != output.parent:
            raise ValueError('Restore requires a fresh directory')
        output.mkdir(mode=0o700)
    paths = {}
    inventory = None
    aliases = set()
    for idx in range(count):
        source = regular(stage / ('vol-%04d.tar.gz' % idx), stage)
        with tarfile.open(source, 'r:gz') as tar:
            for item in tar:
                name = item.name
                if not item.isreg() or not normal(name) or not 0 <= item.size <= 90 * 1024 * 1024:
                    raise ValueError('Invalid archive item')
                data = tar.extractfile(item).read()
                if name == 'inventory.json':
                    if idx + 1 != count or inventory is not None:
                        raise ValueError('Unexpected inventory')
                    inventory = json.loads(data)
                    continue
                if name not in paths:
                    if name.casefold() in aliases:
                        raise ValueError('Ambiguous duplicate path')
                    aliases.add(name.casefold())
                    paths[name] = [0, hashlib.sha256()]
                    mode = 'xb'
                elif name in ['d1/' + db + '.sql' for db in DBS]:
                    mode = 'ab'
                else:
                    raise ValueError('Duplicate source path')
                if output is not None:
                    dest = output / name
                    if dest.resolve() != dest or not dest.is_relative_to(output):
                        raise ValueError('Unsafe restore path')
                    dest.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                    with dest.open(mode) as stream:
                        stream.write(data)
                paths[name][0] += len(data)
                paths[name][1].update(data)
    found = {name: [n, h.hexdigest()] for name, (n, h) in paths.items()}
    if not inventory or inventory['files'] != found or not all('d1/' + db + '.sql' in found for db in DBS):
        raise ValueError('Restored content does not match the authenticated inventory')
    doc = {n: r for n, r in found.items() if n.startswith(DOCS + '/')}
    return dict(files=len(found), documents=len(doc), documentSha256=hashlib.sha256(canonical(doc)).hexdigest(),
                sql={db: found['d1/' + db + '.sql'] for db in DBS})


if __name__ == '__main__':
    verb = sys.argv[1]
    directory = Path(sys.argv[2]).resolve(strict=True)
    if verb == 'scan':
        report = inspect_docs(directory)
    elif verb == 'pack':
        report = pack(directory)
    elif verb in ('verify', 'restore'):
        report = unpack(directory, int(sys.argv[3]), Path(sys.argv[4]).absolute() if verb == 'restore' else None)
    else:
        raise ValueError('Unsupported operation')
    print(json.dumps(report, ensure_ascii=True))

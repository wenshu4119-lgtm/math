"""Private content-addressed Hostodo backups with the project's pinned SSH and DPAPI."""
import hashlib
import json
from pathlib import Path
import re
import shlex
import sys
import uuid

PROJECT = Path(__file__).resolve().parents[2]
BASE = PROJECT / '.backup' / 'hourly'
sys.path.insert(0, str(PROJECT / 'scripts'))
import backup_hostodo_password as host

OBJECT = re.compile(r'[0-9a-f]{64}\.tar\.gz\.enc')
MANIFEST = re.compile(r'\d{8}T\d{9}Z\.manifest\.json')
SHA = re.compile(r'[a-f0-9]{64}')
q = shlex.quote


def safe_record(entry):
    name = entry['name']
    if (not (OBJECT.fullmatch(name) or MANIFEST.fullmatch(name)) or not SHA.fullmatch(entry['sha256'])
            or type(entry['bytes']) is not int or entry['bytes'] <= 0
            or (OBJECT.fullmatch(name) and name != entry['sha256'] + '.tar.gz.enc')):
        raise ValueError('Invalid Hostodo component')
    return name


def remote_path(folder, entry):
    name = safe_record(entry)
    return folder + ('/objects/' if OBJECT.fullmatch(name) else '/snapshots/') + name


def ensure_dirs(client, root, series):
    if not re.fullmatch('[0-9a-f]{24}', series):
        raise ValueError('Invalid backup series')
    folder = root + '/hourly-v1/' + series
    directories = [root + '/hourly-v1', folder, folder + '/objects', folder + '/snapshots']
    host.execute(client, 'umask 077; test -d ' + q(root) + '; test ! -L ' + q(root) + '; for d in ' +
                 ' '.join(map(q, directories)) + '; do test ! -L "$d"; mkdir -p -- "$d"; '
                 'test -d "$d"; chmod 700 -- "$d"; done')
    return folder


def describe(client, paths):
    result = {}
    for start in range(0, len(paths), 80):
        batch = paths[start:start + 80]
        command = ('for f in ' + ' '.join(map(q, batch)) + '; do test ! -L "$f"; if test -e "$f"; then '
                   'test -f "$f"; test "$(stat -c %a -- "$f")" = 600; h=$(sha256sum -- "$f"); '
                   'printf "%s\\t%s\\t%.64s\\n" "$(basename -- "$f")" "$(stat -c %s -- "$f")" "$h"; fi; done')
        for row in host.execute(client, command).splitlines():
            name, size, sha = row.split('\t')
            result[name] = (int(size), sha)
    return result


def same(item, found):
    return found.get(item['name']) == (item['bytes'], item['sha256'])


def prune(client, sftp, folder, entries):
    existing = describe(client, [remote_path(folder, e) for e in entries])
    for entry in entries:
        name = safe_record(entry)
        if name in existing:
            if not same(entry, existing):
                raise ValueError('Remote object differs from the signed retention plan')
            sftp.remove(remote_path(folder, entry))
    if describe(client, [remote_path(folder, e) for e in entries]):
        raise RuntimeError('Expired archive components still present')
    return {'removed': len(existing)}


def send(client, sftp, folder, record, source):
    dest = remote_path(folder, record)
    tmp = dest + '.partial-' + uuid.uuid4().hex
    if not source.is_file() or source.resolve() != source or source.stat().st_size != record['bytes']:
        raise ValueError('Unexpected local file')
    if host.describe_archive(source)['Sha256'] != record['sha256']:
        raise ValueError('Local object checksum changed')
    try:
        sftp.put(str(source), tmp, confirm=True)
        sftp.chmod(tmp, 0o600)
        actual = describe(client, [tmp])
        if actual.get(tmp.rsplit('/', 1)[1]) != (record['bytes'], record['sha256']):
            raise RuntimeError('Hostodo staged file mismatch')
        sftp.rename(tmp, dest)
    finally:
        try:
            sftp.remove(tmp)
        except FileNotFoundError:
            pass


def sync(client, sftp, folder, batch):
    manifest_file = BASE / batch / (batch + '.manifest.json')
    manifest = json.loads(manifest_file.read_bytes())
    if manifest['id'] != batch or manifest['series'] != folder.rsplit('/', 1)[1]:
        raise ValueError('Mismatched Hostodo backup series or batch')
    parts = manifest['parts']
    index = dict(name=manifest_file.name, bytes=manifest_file.stat().st_size,
                 sha256=hashlib.sha256(manifest_file.read_bytes()).hexdigest())
    if not parts or not all(OBJECT.fullmatch(safe_record(p)) for p in parts):
        raise ValueError('Invalid Hostodo encrypted volume list')
    files = {entry['name']: entry for entry in [*parts, index]}
    existing = describe(client, [remote_path(folder, e) for e in files.values()])
    to_send = []
    for name, item in files.items():
        if name in existing:
            if not same(item, existing):
                raise RuntimeError('Hostodo existing content differs from the local SHA-256')
        else:
            to_send.append(item)
    available = free_space(client, folder)
    required = sum(e['bytes'] for e in to_send)
    if available < required:
        raise RuntimeError(f'Insufficient Hostodo capacity, free={available}, needed={required}')
    for item in to_send:
        if item != index:
            send(client, sftp, folder, item, BASE / 'objects' / item['name'])
    verified = describe(client, [remote_path(folder, e) for e in parts])
    if not all(same(e, verified) for e in parts):
        raise RuntimeError('Remote per-volume SHA-256 comparison failed')
    remote = ' '.join(q(remote_path(folder, e)) for e in parts)
    sha = host.execute(client, 'cat -- ' + remote + ' | sha256sum').split()[0]
    size = sum(verified[e['name']][0] for e in parts)
    if size != manifest['bytes'] or sha != manifest['sha256']:
        raise RuntimeError('Hostodo aggregate SHA-256 mismatch')
    if index in to_send:
        send(client, sftp, folder, index, manifest_file)
    if not same(index, describe(client, [remote_path(folder, index)])):
        raise RuntimeError('Hostodo manifest mismatch')
    return {'bytes': size, 'sha256': sha, 'parts': len(parts), 'uploaded': len(to_send),
            'newBytes': required, 'manifestSha256': index['sha256'], 'freeBefore': available,
            'method': 'Pinned SFTP, remote stat, SHA-256 per file and ordered cat, directory 700 files 600'}


def free_space(client, folder):
    return int(host.execute(client, 'df -Pk -- ' + q(folder)).splitlines()[-1].split()[3]) * 1024


def main(client, root):
    import paramiko
    operation, batch = sys.argv[1:3]
    if not host.RUN_ID_PATTERN.fullmatch(batch):
        raise ValueError('Invalid backup batch')
    series = json.loads((BASE / 'series.json').read_bytes())['series']
    if operation == 'check':
        return dict(free=free_space(client, root))
    folder = ensure_dirs(client, root, series)
    with paramiko.SFTPClient.from_transport(client.get_transport(), window_size=16 * host.MIB) as sftp:
        sftp.get_channel().settimeout(120)
        if operation == 'sync':
            return sync(client, sftp, folder, batch)
        if operation == 'prune':
            entries = json.loads((BASE / batch / 'vps-prune.json').read_bytes())
            return prune(client, sftp, folder, entries)
        raise ValueError('Invalid Hostodo operation')


if __name__ == '__main__':
    settings = host.read_settings(PROJECT / '.backup.env')
    try:
        print(json.dumps(host.with_backup_connection(PROJECT, settings, True, main)))
    except Exception as exc:
        print('Hostodo failed ' + type(exc).__name__ + ' ' + host.redact_error(exc, settings), file=sys.stderr)
        sys.exit(1)

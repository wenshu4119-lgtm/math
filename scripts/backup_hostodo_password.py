"""Use the existing SSH password only when the backup key is not accepted."""

import argparse
import base64
import ctypes
from ctypes import wintypes
import getpass
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import shlex
import sys
import uuid


PASSWORD_FIELD = "HOSTODO_PASSWORD_DPAPI"
RUN_ID_PATTERN = re.compile(r"[0-9]{8}T[0-9]{9}Z")
MIB = 1024 * 1024


class DataBlob(ctypes.Structure):
    _fields_ = [
        ("size", wintypes.DWORD),
        ("data", ctypes.POINTER(ctypes.c_ubyte)),
    ]


def current_user_dpapi(value, *, decrypt):
    """Use Windows' current-user credential protection with interaction disabled."""
    source_data = (ctypes.c_ubyte * len(value)).from_buffer_copy(value)
    source = DataBlob(len(value), source_data)
    result = DataBlob()
    crypt32 = ctypes.WinDLL("crypt32.dll", use_last_error=True)
    kernel32 = ctypes.WinDLL("kernel32.dll", use_last_error=True)
    kernel32.LocalFree.argtypes = [wintypes.HLOCAL]
    kernel32.LocalFree.restype = wintypes.HLOCAL
    if decrypt:
        transform = crypt32.CryptUnprotectData
        context = None
    else:
        transform = crypt32.CryptProtectData
        context = ctypes.c_wchar_p("Math Hostodo backup")
    transform.restype = wintypes.BOOL
    try:
        if not transform(ctypes.byref(source), context, None, None, None, 1, ctypes.byref(result)):
            raise ctypes.WinError(ctypes.get_last_error())
        return ctypes.string_at(result.data, result.size)
    finally:
        ctypes.memset(source.data, 0, source.size)
        if bool(result.data):
            ctypes.memset(result.data, 0, result.size)
            kernel32.LocalFree(ctypes.cast(result.data, wintypes.HLOCAL))


def read_settings(file):
    values = {}
    for line in file.read_text(encoding="utf-8-sig").splitlines():
        key, separator, value = line.partition("=")
        if separator and key.startswith("HOSTODO_"):
            if key in values:
                raise ValueError("Duplicate Hostodo setting in .backup.env")
            values[key] = value
    return values


def change_stored_password(file, replacement):
    # Update the existing file so its restricted Windows ACL stays attached.
    with file.open("r+b") as stream:
        lines = stream.read().splitlines()
        field = PASSWORD_FIELD.encode("ascii") + b"="
        lines = [line for line in lines if not line.startswith(field)]
        if replacement is not None:
            lines.append(field + replacement)
        stream.seek(0)
        stream.write(b"\r\n".join(lines) + b"\r\n")
        stream.truncate()


def redact_error(error, settings):
    detail = str(error)
    server = settings.get("HOSTODO_HOST", "")
    user = settings.get("HOSTODO_USER", "")
    key_path = settings.get("HOSTODO_KEY_PATH", "")
    host_pin = settings.get("HOSTODO_HOST_KEY", "")
    values = (f"{user}@{server}", server, key_path, key_path.replace("\\", "/"), host_pin,
              *host_pin.split()[1:], settings.get(PASSWORD_FIELD, ""))
    for value in values:
        if value:
            detail = detail.replace(value, "[redacted]")
    return detail


def execute(client, command):
    _, stdout, stderr = client.exec_command("set -eu; " + command)
    output = stdout.read().decode("utf-8").strip()
    error = stderr.read().decode("utf-8", errors="replace").strip()
    if stdout.channel.recv_exit_status() != 0:
        raise RuntimeError(error or "Hostodo remote command failed")
    return output


def describe_archive(file):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]+", file.name):
        raise ValueError("Hostodo archive names must use safe ASCII characters")
    with file.open("rb") as stream:
        sha256 = hashlib.file_digest(stream, "sha256").hexdigest()
    return {"Name": file.name, "Bytes": file.stat().st_size, "Sha256": sha256}


def verify_archives(client, folder, descriptions, *, private=False):
    names = " ".join(shlex.quote(item["Name"]) for item in descriptions)
    command = (
        f"cd {shlex.quote(folder)}; "
        + ('test "$(stat -c %a .)" = 700; ' if private else '')
        + f"for file in {names}; do "
        'test -f "$file"; test ! -L "$file"; '
        + ('test "$(stat -c %a -- "$file")" = 600; ' if private else '')
        +
        'size=$(stat -c %s -- "$file"); sha=$(sha256sum -- "$file"); '
        'printf "%s\\t%s\\t%s\\n" "$file" "$size" "${sha%% *}"; done'
    )
    actual = execute(client, command).splitlines()
    expected = [f"{item['Name']}\t{item['Bytes']}\t{item['Sha256']}" for item in descriptions]
    if actual != expected:
        raise RuntimeError("Hostodo archive names, lengths, or SHA-256 checksums differ")


def upload(client, root, run_id, archives, descriptions, *, encrypted=False):
    import paramiko

    destination = f"{root}/{run_id}"
    staging = f"{root}/.upload-{run_id}-{uuid.uuid4().hex}"
    root_arg, destination_arg, staging_arg = map(shlex.quote, (root, destination, staging))
    retention_minutes = 30 * 24 * 60 if encrypted else 14 * 24 * 60
    cleanup = (
        f"find {root_arg} -regextype posix-extended -mindepth 1 -maxdepth 1 -type d "
        f"-regex '.*/[0-9]{{8}}T[0-9]{{9}}Z' ! -name {shlex.quote(run_id)} -mmin +{retention_minutes} "
        "-execdir sh -c "
        "'for folder do if test -f \"$folder/.hostodo-backup-run\"; "
        "then rm -rf -- \"$folder\" || exit; fi; done' sh {} +"
    )
    if encrypted:
        execute(client, f"umask 077; test ! -L {root_arg}; mkdir -p -- {root_arg}; chmod 700 -- {root_arg}; " + cleanup)
    status = execute(client, (
        f"umask 077; test ! -L {root_arg}; mkdir -p -- {root_arg}; chmod 700 -- {root_arg}; "
        f"if test -d {destination_arg} && test ! -L {destination_arg} && "
        f"test -f {destination_arg}/.hostodo-backup-run; then printf existing; "
        f"else test ! -e {destination_arg}; test ! -L {destination_arg}; "
        f"mkdir -- {staging_arg}; printf staged; fi"
    ))
    if status == "existing":
        verify_archives(client, destination, descriptions, private=encrypted)
    elif status == "staged":
        try:
            df_row = execute(client, f"df -Pk -- {root_arg}").splitlines()[-1].split()
            available = int(df_row[3]) * 1024
            required = sum(item["Bytes"] for item in descriptions)
            if available < required:
                raise RuntimeError(f"Hostodo has {available} bytes free for {required} backup bytes")
            print(f"Hostodo has {available} bytes free for {required} backup bytes", file=sys.stderr, flush=True)
            transport = client.get_transport()
            with paramiko.SFTPClient.from_transport(transport, window_size=16 * MIB) as sftp:
                sftp.get_channel().settimeout(120)
                for archive in archives:
                    print(f"Hostodo starting {archive.name}", file=sys.stderr, flush=True)
                    next_report = 64 * MIB

                    def progress(sent, total):
                        nonlocal next_report
                        if sent >= next_report and sent < total:
                            print(f"Hostodo received {sent}/{total} bytes of {archive.name}", file=sys.stderr, flush=True)
                            next_report += 64 * MIB

                    sftp.put(str(archive), f"{staging}/{archive.name}", callback=progress, confirm=True)
                    print(f"Hostodo received {archive.name}", file=sys.stderr, flush=True)
            verify_archives(client, staging, descriptions)
            names = " ".join(shlex.quote(item["Name"]) for item in descriptions)
            execute(client, (
                f"umask 077; cd {staging_arg}; chmod 600 -- {names}; touch .hostodo-backup-run; "
                f"mv -nT -- {staging_arg} {destination_arg}; test ! -e {staging_arg}; "
                f"test -f {destination_arg}/.hostodo-backup-run"
            ))
        except BaseException:
            try:
                execute(client, f"rm -rf -- {staging_arg}")
            except Exception:
                print("Hostodo could not clean up the incomplete staging directory", file=sys.stderr)
            raise
        if encrypted:
            verify_archives(client, destination, descriptions, private=True)
    else:
        raise RuntimeError("Hostodo did not confirm a private upload location")

    if not encrypted:
        execute(client, cleanup)
    return {"RemotePath": destination, "Files": descriptions, "RetentionDays": retention_minutes // 1440}


def publish(project, settings, run_id, archives, *, encrypted=False):
    if not RUN_ID_PATTERN.fullmatch(run_id):
        raise ValueError("Invalid Hostodo backup run ID")
    if encrypted:
        expected = f"mrxu-backup-{run_id}.tar.gz.enc"
        if sorted(archive.name for archive in archives) != [expected, expected + ".sha256"]:
            raise ValueError("Hostodo requires the encrypted archive and its SHA-256 sidecar")
    elif len(archives) != 4 or len({archive.name.casefold() for archive in archives}) != 4:
        raise ValueError("Hostodo requires four uniquely named archives")

    descriptions = [describe_archive(archive) for archive in archives]
    return with_backup_connection(project, settings, encrypted, lambda client, root:
        upload(client, root + ("/encrypted" if encrypted else ""), run_id, archives, descriptions, encrypted=encrypted))


def with_backup_connection(project, settings, encrypted, operation):
    dependencies = project / ".backup" / "tools" / "python"
    if not (dependencies / "paramiko").is_dir():
        raise RuntimeError("The project-local Paramiko dependency is unavailable")
    sys.path.insert(0, str(dependencies))
    import paramiko
    root = settings["HOSTODO_REMOTE_ROOT"].rstrip("/")
    root_path = PurePosixPath(root)
    if not root_path.is_absolute() or len(root_path.parts) < 3 or any(
        not re.fullmatch(r"[A-Za-z0-9_-]+", part) for part in root_path.parts[1:]
    ):
        raise ValueError("Invalid Hostodo backup directory")
    server = settings["HOSTODO_HOST"]
    user = settings["HOSTODO_USER"]
    port = int(settings["HOSTODO_PORT"])
    host_label = server if port == 22 else f"[{server}]:{port}"
    host_type, encoded_key = settings["HOSTODO_HOST_KEY"].split()
    if host_type != "ssh-ed25519":
        raise ValueError("Hostodo host pin must use Ed25519")
    host_key = paramiko.Ed25519Key(data=base64.b64decode(encoded_key, validate=True))
    with paramiko.SSHClient() as client:
        client.get_host_keys().add(host_label, host_key.get_name(), host_key)
        client.set_missing_host_key_policy(paramiko.RejectPolicy())
        options = dict(allow_agent=False, look_for_keys=False, timeout=15, auth_timeout=15, banner_timeout=15)
        key_path = Path(settings.get("HOSTODO_KEY_PATH", ""))
        try:
            if not encrypted or not key_path.is_file():
                raise paramiko.AuthenticationException("No dedicated key selected")
            client.connect(server, port, user, key_filename=str(key_path), **options)
        except paramiko.AuthenticationException:
            password_data = base64.b64decode(settings[PASSWORD_FIELD], validate=True)
            password = current_user_dpapi(password_data, decrypt=True).decode("utf-8")
            try:
                client.connect(server, port, user, password=password, **options)
            finally:
                del password
        client.get_transport().set_keepalive(20)
        return operation(client, root)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", required=True, type=Path)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--enroll-password", action="store_true")
    modes.add_argument("--forget-password", action="store_true")
    parser.add_argument("--run-id")
    parser.add_argument("--receipt", type=Path)
    parser.add_argument("--encrypted", action="store_true")
    parser.add_argument("archives", nargs="*", type=Path)
    args = parser.parse_args()
    settings_file = args.project_root / ".backup.env"
    settings = read_settings(settings_file)
    try:
        run(args, parser, settings_file, settings)
    except Exception as error:
        raise RuntimeError(redact_error(error, settings)) from None


def run(args, parser, settings_file, settings):
    if args.enroll_password:
        password = getpass.getpass("Existing Hostodo SSH password (protected by Windows): ")
        if not password:
            raise ValueError("Hostodo password was empty")
        try:
            replacement = base64.b64encode(current_user_dpapi(password.encode("utf-8"), decrypt=False))
        finally:
            del password
        change_stored_password(settings_file, replacement)
        print("Hostodo password protected for the current Windows user")
    elif args.forget_password:
        change_stored_password(settings_file, None)
        print("Stored Hostodo password removed")
    else:
        if not args.run_id or not args.receipt:
            parser.error("A run ID and receipt path are required")
        if PASSWORD_FIELD not in settings and not args.encrypted:
            raise RuntimeError("No Windows-protected Hostodo password is configured")
        receipt = publish(args.project_root, settings, args.run_id, args.archives, encrypted=args.encrypted)
        args.receipt.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Hostodo backup failed: {error}", file=sys.stderr)
        sys.exit(1)

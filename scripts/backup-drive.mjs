import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readdir, rename, stat, unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

export const defaultDriveRoot = 'G:\\我的云端硬盘\\非公开数据备份';

async function readMountedFile(path) {
  const info = await stat(path);
  if (!info.isFile()) throw new Error('The Drive backup entry is not a file.');
  const hash = createHash('sha256');
  for await (const data of createReadStream(path)) hash.update(data);
  return { bytes: info.size, sha256: hash.digest('hex') };
}

function checkFile(expected, actual) {
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) {
    throw new Error('Drive mounted readback failed size or SHA-256 verification for ' + expected.name);
  }
}

export async function copyBackupFile(file, directory) {
  const destination = join(directory, file.name);
  try {
    const mounted = await readMountedFile(destination);
    checkFile(file, mounted);
    return { name: file.name, ...mounted };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;

    const temporary = destination + '.uploading';
    try {
      await copyFile(file.path, temporary);
      checkFile(file, await readMountedFile(temporary));
      await rename(temporary, destination);
    } catch (copyError) {
      await unlink(temporary).catch(() => {});
      throw copyError;
    }
  }
  const mounted = await readMountedFile(destination);
  checkFile(file, mounted);
  return { name: file.name, ...mounted };
}

const findFolder = [
  'SELECT i.stable_id FROM items i JOIN stable_ids s USING (stable_id)',
  'WHERE i.local_title = ? AND i.trashed = 0 AND i.is_owner = 1 AND i.is_folder = 1',
  'AND i.id = s.cloud_id AND (? IS NULL OR s.cloud_id = ?)',
  'LIMIT 2',
].join(' ');

const findChild = [
  'SELECT i.stable_id, s.cloud_id AS cloudId, i.file_size AS bytes',
  'FROM stable_parents p JOIN items i ON i.stable_id = p.item_stable_id',
  'JOIN stable_ids s ON s.stable_id = i.stable_id',
  'WHERE p.parent_stable_id = ? AND i.local_title = ?',
  'AND i.trashed = 0 AND i.is_tombstone = 0 AND i.is_owner = 1 AND i.is_folder = ?',
  "AND i.id = s.cloud_id AND s.cloud_id <> ''",
  'LIMIT 2',
].join(' ');

export async function findDriveDatabase(root) {
  if (!process.env.LOCALAPPDATA) throw new Error('Google Drive for desktop is unavailable for this Windows user.');
  const { DatabaseSync } = await import('node:sqlite');
  const driveFS = join(process.env.LOCALAPPDATA, 'Google', 'DriveFS');
  const accounts = await readdir(driveFS, { withFileTypes: true });
  const folderId = process.env.BACKUP_DRIVE_FOLDER_ID || null;
  const candidates = [];
  for (const account of accounts) {
    if (!account.isDirectory() || !/^\d{10,}$/.test(account.name)) continue;
    const database = join(driveFS, account.name, 'metadata_sqlite_db');
    try {
      const db = new DatabaseSync(database, { readOnly: true });
      try {
        const folders = db.prepare(findFolder).all(basename(root), folderId, folderId);
        for (const folder of folders) candidates.push({ database, rootId: folder.stable_id });
      } finally {
        db.close();
      }
    } catch (error) {
      if (!/unable to open database file/i.test(error.message)) throw error;
    }
  }
  if (candidates.length !== 1) {
    throw new Error('The Drive backup directory could not be identified uniquely in Google Drive for desktop.');
  }
  return { DatabaseSync, ...candidates[0] };
}

export function syncedDescendants(drive, folders, files) {
  const db = new drive.DatabaseSync(drive.database, { readOnly: true, timeout: 2500 });
  try {
    const child = db.prepare(findChild);
    let parent = drive.rootId;
    for (const name of folders) {
      const found = child.all(parent, name, 1);
      if (found.length !== 1) return null;
      parent = found[0].stable_id;
    }
    const matched = [];
    for (const file of files) {
      const entries = child.all(parent, file.name, 0);
      if (entries.length !== 1 || entries[0].bytes !== file.bytes
        || !/^[A-Za-z0-9_-]{12,}$/.test(entries[0].cloudId)) return null;
      matched.push({ ...file, cloudId: entries[0].cloudId });
    }
    return matched;
  } finally {
    db.close();
  }
}

export async function publishDrive({ batchId, month, files }) {
  if (!/^\d{8}T\d{6,9}Z$/.test(batchId)
    || month !== batchId.slice(0, 4) + '-' + batchId.slice(4, 6)
    || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error('Invalid Google Drive backup batch or month.');
  }
  if (files.length !== 2 || !files.some(file => file.name.endsWith('.enc'))
    || !files.some(file => file.name.endsWith('.sha256'))) {
    throw new Error('The Drive backup requires an encrypted archive and its checksum.');
  }
  for (const file of files) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]+$/.test(file.name) || !file.name.includes(batchId)
      || !Number.isSafeInteger(file.bytes) || file.bytes < 1 || !/^[a-fA-F0-9]{64}$/.test(file.sha256)) {
      throw new Error('Invalid file descriptor for Google Drive backup.');
    }
  }

  const root = process.env.BACKUP_DRIVE_MOUNT || defaultDriveRoot;
  if (!(await stat(root)).isDirectory()) throw new Error('The private Drive backup folder is unavailable.');
  const drive = await findDriveDatabase(root);
  const timeoutSeconds = Number(process.env.BACKUP_DRIVE_SYNC_TIMEOUT_SECONDS || 1200);
  if (!Number.isInteger(timeoutSeconds) || timeoutSeconds < 1 || timeoutSeconds > 3600) {
    throw new Error('Invalid BACKUP_DRIVE_SYNC_TIMEOUT_SECONDS.');
  }

  const directory = join(root, 'backups', month);
  await mkdir(directory, { recursive: true });
  const mountedFiles = [];
  for (const file of [...files].sort((a, b) => Number(a.name.endsWith('.sha256')) - Number(b.name.endsWith('.sha256')))) {
    mountedFiles.push(await copyBackupFile({ ...file, sha256: file.sha256.toLowerCase() }, directory));
  }

  const deadline = Date.now() + timeoutSeconds * 1000;
  do {
    const synced = syncedDescendants(drive, ['backups', month], mountedFiles);
    if (synced) {
      return {
        directory: 'backups/' + month,
        verification: 'Drive for desktop cloud IDs and sizes; SHA-256 from mounted readback',
        files: synced,
      };
    }
    await wait(Math.max(0, Math.min(5000, deadline - Date.now())));
  } while (Date.now() < deadline);

  const error = new Error('Drive mounted size and SHA-256 matched, but cloud IDs and sizes were not confirmed before timeout.');
  error.code = 'DRIVE_SYNC_NOT_CONFIRMED';
  throw error;
}


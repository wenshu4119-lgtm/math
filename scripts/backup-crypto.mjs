import { execFile } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { appendFile, link, lstat, mkdtemp, open, readFile, rmdir, stat, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv, promisify } from 'node:util';

export const defaultKeyFile = fileURLToPath(new URL('../.env', import.meta.url));

const keyName = 'BACKUP_ENCRYPTION_KEY';
const formatMagic = Buffer.from('MXBACK01', 'ascii');
const saltLength = 16;
const nonceLength = 12;
const tagLength = 16;
const headerLength = formatMagic.length + saltLength + nonceLength;
const maximumGcmInput = 2 ** 36 - 32;
const streamOptions = { highWaterMark: 1024 * 1024 };
const runGit = promisify(execFile);
const derive = promisify(scrypt);

async function readKeyFile(keyFile) {
  try {
    return await readFile(keyFile, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return '';
  }
}

async function readLocalKeyFile(keyFile) {
  try {
    const info = await lstat(keyFile);
    if (!info.isFile()) throw new Error('Backup key file must be a regular file.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return await readKeyFile(keyFile);
}

function getFileKey(contents) {
  return parseEnv(contents.replace(/^\uFEFF/, ''))[keyName];
}

async function assertIgnoredKeyFile(keyFile) {
  const directory = dirname(keyFile);
  let inWorktree;
  try {
    const result = await runGit('git', ['-C', directory, 'rev-parse', '--is-inside-work-tree']);
    inWorktree = result.stdout.trim() === 'true';
  } catch (error) {
    if (keyFile === defaultKeyFile || error.code !== 128) {
      throw new Error('Cannot determine whether the backup key file is in a Git worktree.');
    }
  }
  if (!inWorktree) return;

  try {
    await runGit('git', ['-C', directory, 'check-ignore', '--quiet', '--', basename(keyFile)]);
  } catch {
    throw new Error('The backup key file must be ignored by Git and absent from the index.');
  }
}

export async function ensureBackupKey(keyFile = defaultKeyFile) {
  const filename = resolve(keyFile);
  await assertIgnoredKeyFile(filename);
  const existing = getFileKey(await readLocalKeyFile(filename));
  if (existing) return existing;

  const lockPath = `${filename}.backup-key.lock`;
  let lock;
  try {
    lock = await open(lockPath, 'wx', 0o600);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Backup key initialization is already locked.');
    throw error;
  }

  try {
    const contents = await readLocalKeyFile(filename);
    const current = getFileKey(contents);
    if (current) return current;

    const generated = randomBytes(32).toString('base64url');
    const eol = contents.includes('\r\n') ? '\r\n' : '\n';
    const separator = contents && !contents.endsWith('\n') ? eol : '';
    await appendFile(filename, `${separator}${keyName}=${generated}${eol}`, { mode: 0o600 });
    const saved = getFileKey(await readKeyFile(filename));
    if (saved !== generated) throw new Error('Could not verify initialization of the backup key file.');
    return saved;
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}

export async function loadBackupKey(keyFile = defaultKeyFile) {
  const key = getFileKey(await readKeyFile(resolve(keyFile))) || process.env[keyName];
  if (!key) throw new Error(`Set ${keyName} in the key file or in the recovery environment.`);
  return key;
}

async function deriveKey(password, salt) {
  if (typeof password !== 'string' || !password.length) throw new Error('Missing backup key.');
  return await derive(password, salt, 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 192 * 1024 * 1024 });
}

async function withArchiveInput(inputPath, callback) {
  const input = await open(inputPath, 'r');
  try {
    const info = await input.stat();
    if (!info.isFile()) throw new Error('Archive input must be a file.');
    return await callback(input, info.size);
  } finally {
    await input.close();
  }
}

async function withNewOutput(outputPath, callback) {
  const destination = resolve(outputPath);
  const temporaryDirectory = await mkdtemp(join(dirname(destination), '.backup-crypto-'));
  const temporary = join(temporaryDirectory, 'payload');
  try {
    await callback(temporary);
    // Publish a completed file atomically and fail if the destination already exists.
    await link(temporary, destination);
  } finally {
    try {
      await unlink(temporary);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    await rmdir(temporaryDirectory);
  }
}

function archiveStream(input, start, length) {
  if (length === 0) return Readable.from([]);
  return input.createReadStream({ start, end: start + length - 1, autoClose: false, ...streamOptions });
}

async function readExactly(input, size, position) {
  const data = Buffer.alloc(size);
  let offset = 0;
  while (offset < size) {
    const { bytesRead } = await input.read(data, offset, size - offset, position + offset);
    if (!bytesRead) throw new Error('Encrypted archive is truncated.');
    offset += bytesRead;
  }
  return data;
}

export async function encryptArchive(inputPath, outputPath, password) {
  return await withArchiveInput(inputPath, async (input, size) => {
    if (size > maximumGcmInput) throw new Error('Archive exceeds the AES-256-GCM limit for one file.');
    const salt = randomBytes(saltLength);
    const nonce = randomBytes(nonceLength);
    const header = Buffer.concat([formatMagic, salt, nonce]);
    const key = await deriveKey(password, salt);
    try {
      await withNewOutput(outputPath, async (temporary) => {
        const cipher = createCipheriv('aes-256-gcm', key, nonce, { authTagLength: tagLength });
        cipher.setAAD(header);
        await writeFile(temporary, header, { flag: 'wx', mode: 0o600 });
        await pipeline(archiveStream(input, 0, size), cipher,
          createWriteStream(temporary, { flags: 'a', ...streamOptions }));
        if ((await stat(temporary)).size !== headerLength + size) {
          throw new Error('Archive input size changed during encryption.');
        }
        await appendFile(temporary, cipher.getAuthTag());
      });
    } finally {
      key.fill(0);
    }
  });
}

async function decryptInto(inputPath, password, consume) {
  return await withArchiveInput(inputPath, async (input, size) => {
    const ciphertextLength = size - headerLength - tagLength;
    if (ciphertextLength < 0 || ciphertextLength > maximumGcmInput) {
      throw new Error('Invalid encrypted archive size.');
    }
    const header = await readExactly(input, headerLength, 0);
    if (!header.subarray(0, formatMagic.length).equals(formatMagic)) {
      throw new Error('Unsupported encrypted archive format.');
    }
    const salt = header.subarray(formatMagic.length, formatMagic.length + saltLength);
    const nonce = header.subarray(formatMagic.length + saltLength);
    const tag = await readExactly(input, tagLength, size - tagLength);
    const key = await deriveKey(password, salt);
    try {
      const decipher = createDecipheriv('aes-256-gcm', key, nonce, { authTagLength: tagLength });
      decipher.setAAD(header);
      decipher.setAuthTag(tag);
      await consume(archiveStream(input, headerLength, ciphertextLength), decipher);
    } finally {
      key.fill(0);
    }
  });
}

// Authenticate before yielding any archive bytes to a child process. Re-authenticate
// while streaming, so a concurrent change also prevents a successful completion.
export async function pipeAuthenticatedArchive(inputPath, password, ...destinations) {
  if (!destinations.length) throw new Error('No archive destination');
  await verifyArchive(inputPath, password);
  await decryptInto(inputPath, password, (source, decipher) => pipeline(source, decipher, ...destinations));
}

export async function decryptArchive(inputPath, outputPath, password) {
  return await decryptInto(inputPath, password, async (source, decipher) => {
    await withNewOutput(outputPath, async (temporary) => {
      await pipeline(source, decipher, createWriteStream(temporary, { flags: 'wx', mode: 0o600, ...streamOptions }));
    });
  });
}

export async function verifyArchive(inputPath, password) {
  return await decryptInto(inputPath, password, async (source, decipher) => {
    await pipeline(source, decipher, new Writable({ write(_chunk, _encoding, done) { done(); } }));
  });
}

async function main([operation, ...args]) {
  if (operation === 'init' && args.length <= 1) {
    const keyFile = resolve(args[0] ?? defaultKeyFile);
    await ensureBackupKey(keyFile);
    console.log(`Backup key is ready in ${keyFile}`);
    return;
  }
  if (operation === 'verify' && (args.length === 1 || args.length === 2)) {
    await verifyArchive(args[0], await loadBackupKey(args[1]));
    console.log('Archive authentication verified.');
    return;
  }
  if (['encrypt', 'decrypt'].includes(operation) && (args.length === 2 || args.length === 3)) {
    const password = await loadBackupKey(args[2]);
    const perform = operation === 'encrypt' ? encryptArchive : decryptArchive;
    await perform(args[0], args[1], password);
    console.log(`Wrote ${resolve(args[1])}`);
    return;
  }
  throw new Error('Usage: node backup-crypto.mjs init [key-file] | encrypt <input> <output> [key-file] | decrypt <input> <output> [key-file] | verify <input> [key-file]');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

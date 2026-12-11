import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { link, mkdtemp, readFile, readdir, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const defaultBucket = 'mrxu-backups';
const maximumPartSize = 90 * 1024 * 1024;
const parallelParts = 4;
const requestTimeout = 15 * 60 * 1000;
const manifestFormat = 'mrxu-backup-r2-parts-v1';
const streamOptions = { highWaterMark: 1024 * 1024 };

function assertFileRecord(file) {
  if (!file || typeof file.name !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/i.test(file.name) ||
      !Number.isSafeInteger(file.bytes) || file.bytes < 0 || !/^[a-f0-9]{64}$/.test(file.sha256)) {
    throw new Error('Invalid R2 backup file record.');
  }
}

function assertMatch(expected, actual) {
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) {
    throw new Error(`Size or SHA-256 mismatch for ${expected.name}.`);
  }
}

async function fingerprint(path, aggregate) {
  const sha = createHash('sha256');
  let bytes = 0;
  for await (const chunk of createReadStream(path, streamOptions)) {
    sha.update(chunk);
    aggregate?.update(chunk);
    bytes += chunk.length;
  }
  return { bytes, sha256: sha.digest('hex') };
}

async function removeIfPresent(path) {
  try {
    await unlink(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function withWorkFolder(directory, callback) {
  const stage = await mkdtemp(join(resolve(directory), '.backup-r2-'));
  try {
    return await callback(stage);
  } finally {
    for (const name of await readdir(stage)) await removeIfPresent(join(stage, name));
    await rmdir(stage);
  }
}

async function retry(label, callback) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await callback();
    } catch (error) {
      if (attempt === 3) throw new Error(`${label} failed after ${attempt} attempts. ${error.message}`);
      await delay(1500 * attempt);
    }
  }
}

function wranglerTransport(wrangler, bucket) {
  return {
    put(key, path) {
      return wrangler(['r2', 'object', 'put', `${bucket}/${key}`, '--file', path, '--remote'],
        { label: `R2 upload ${key}`, timeout: requestTimeout });
    },
    get(key, path) {
      return wrangler(['r2', 'object', 'get', `${bucket}/${key}`, '--file', path, '--remote'],
        { label: `R2 readback ${key}`, timeout: requestTimeout });
    },
  };
}

async function uploadAndVerify(file, cache, prefix, transfer) {
  const { name, bytes, sha256 } = file;
  const key = `${prefix}/${name}`;
  // A pre-existing local download is never accepted as evidence of remote integrity.
  return await retry(`R2 object ${key}`, async () => {
    await removeIfPresent(cache);
    await transfer.put(key, file.path);
    await transfer.get(key, cache);
    assertMatch(file, await fingerprint(cache));
    return { name, key, bytes, sha256 };
  });
}

function numberedPartName(archiveName, index) {
  const number = String(index + 1).padStart(4, '0');
  return `${archiveName.slice(0, -4)}.part${number}.enc`;
}

async function uploadParts({ archive, stage, prefix, transfer, partSize }) {
  const parts = [];
  const archivedHash = createHash('sha256');
  let archivedBytes = 0;
  const totalParts = Math.ceil(archive.bytes / partSize);

  for (let offset = 0; offset < totalParts; offset += parallelParts) {
    const count = Math.min(totalParts - offset, parallelParts);
    const group = Array.from({ length: count }, (_, slot) => offset + slot);
    const results = await Promise.allSettled(group.map(async (index) => {
      const start = index * partSize;
      const end = Math.min(start + partSize, archive.bytes) - 1;
      const name = numberedPartName(archive.name, index);
      const source = join(stage, `part-${index}`);
      const cache = join(stage, `readback-${index}`);
      await pipeline(createReadStream(archive.path, { start, end, ...streamOptions }),
        createWriteStream(source, { flags: 'wx', mode: 0o600, ...streamOptions }));
      const digest = await fingerprint(source);
      if (digest.bytes !== end - start + 1) throw new Error('Local encrypted archive size changed during upload.');
      const record = await uploadAndVerify({ name, path: source, ...digest }, cache, prefix, transfer);
      await unlink(source);
      return { record, cache };
    }));

    // The transport can finish out of order. Hash the readback in manifest order.
    for (const result of results) {
      if (result.status === 'rejected') throw result.reason;
      const { record, cache } = result.value;
      const digest = await fingerprint(cache, archivedHash);
      assertMatch(record, digest);
      archivedBytes += digest.bytes;
      parts.push(record);
      await unlink(cache);
    }
  }

  assertMatch(archive, { bytes: archivedBytes, sha256: archivedHash.digest('hex') });
  return parts;
}

export async function publishR2({ batchId, month, files, directory, wrangler,
  bucket = defaultBucket, partSize = maximumPartSize, s3 }) {
  if (!/^\d{8}T\d{6,9}Z$/.test(batchId) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
      !/^[a-z0-9][a-z0-9-]+[a-z0-9]$/.test(bucket) ||
      !Number.isSafeInteger(partSize) || partSize < 1 || partSize > maximumPartSize) {
    throw new Error('Invalid R2 backup destination or part size.');
  }
  if (month !== `${batchId.slice(0, 4)}-${batchId.slice(4, 6)}`) throw new Error('R2 month does not match the backup batch.');
  for (const file of files) assertFileRecord(file);
  const archive = files.find(({ name }) => name.endsWith('.enc'));
  const checksum = files.find(({ name }) => name.endsWith('.sha256'));
  if (!archive || !checksum || files.length !== 2) throw new Error('R2 requires an encrypted archive and its checksum file.');

  const prefix = `backups/${month}`;
  const segmented = !s3 && archive.bytes > partSize;
  const mode = s3 ? 's3' : segmented ? 'wrangler-parts' : 'wrangler-object';
  const transfer = s3 ?? wranglerTransport(wrangler, bucket);

  return await withWorkFolder(directory, async (stage) => {
    const objects = segmented
      ? await uploadParts({ archive, stage, prefix, transfer, partSize })
      : [await uploadAndVerify(archive, join(stage, 'archive-readback'), prefix, transfer)];
    await removeIfPresent(join(stage, 'archive-readback'));
    objects.push(await uploadAndVerify(checksum, join(stage, 'checksum-readback'), prefix, transfer));

    let joinManifest;
    if (segmented) {
      const { name, bytes, sha256 } = archive;
      const manifest = {
        format: manifestFormat,
        batchId,
        archive: { name, bytes, sha256 },
        parts: objects.slice(0, -1),
      };
      const manifestName = `${name}.parts.json`;
      const path = join(stage, manifestName);
      await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
      joinManifest = await uploadAndVerify({ name: manifestName, path, ...await fingerprint(path) },
        join(stage, 'manifest-readback'), prefix, transfer);
      objects.push(joinManifest);
    }

    return {
      status: 'verified', mode, bucket, prefix, objects, joinManifest, verifiedAt: new Date().toISOString(),
      archive: { name: archive.name, bytes: archive.bytes, sha256: archive.sha256 },
    };
  });
}

export async function assembleR2Archive(manifestPath, outputPath) {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (manifest.format !== manifestFormat || !Array.isArray(manifest.parts) || !manifest.parts.length) {
    throw new Error('Unsupported R2 backup manifest.');
  }
  assertFileRecord(manifest.archive);
  if (!manifest.archive.name.endsWith('.enc')) throw new Error('R2 backup manifest must describe an encrypted archive.');
  const sources = dirname(resolve(manifestPath));
  const destination = resolve(outputPath);

  async function* readParts() {
    const combined = createHash('sha256');
    let totalBytes = 0;
    for (const [index, part] of manifest.parts.entries()) {
      assertFileRecord(part);
      if (part.name !== numberedPartName(manifest.archive.name, index)) throw new Error('Unexpected R2 backup part order or name.');
      const hash = createHash('sha256');
      let bytes = 0;
      for await (const chunk of createReadStream(join(sources, part.name), streamOptions)) {
        hash.update(chunk);
        combined.update(chunk);
        bytes += chunk.length;
        if (bytes > part.bytes) throw new Error(`Size exceeded for ${part.name}.`);
        yield chunk;
      }
      assertMatch(part, { bytes, sha256: hash.digest('hex') });
      totalBytes += bytes;
    }
    assertMatch(manifest.archive, { bytes: totalBytes, sha256: combined.digest('hex') });
  }

  await withWorkFolder(dirname(destination), async (stage) => {
    const temporary = join(stage, 'archive-partial');
    await pipeline(Readable.from(readParts()), createWriteStream(temporary, { flags: 'wx', mode: 0o600, ...streamOptions }));
    await link(temporary, destination);
  });
  return manifest.archive;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [operation, manifest, output] = process.argv.slice(2);
  if (operation === 'assemble' && manifest && output) {
    assembleR2Archive(manifest, output).then((archive) => {
      console.log(`Reassembled ${archive.bytes} bytes and verified SHA-256 ${archive.sha256}`);
    }).catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
  } else {
    console.error('Usage: node backup-r2.mjs assemble <archive.enc.parts.json> <restored-archive.enc>');
    process.exitCode = 1;
  }
}

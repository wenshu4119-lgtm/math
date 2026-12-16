import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureBackupKey, encryptArchive, verifyArchive } from './backup-crypto.mjs';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';
import { canPublish } from './lib/backup-public-policy.mjs';
import { openBackupStage } from './lib/backup-stage.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const project = path.dirname(scriptDir);
const runtime = path.join(project, '.backup');
const state = path.join(runtime, 'encrypted');
const latest = path.join(state, 'latest.json');
const lockPath = path.join(state, 'run.lock');
const batchPattern = /^[0-9]{8}T[0-9]{9}Z$/;
const databases = [
  { database: 'mingshi-planning-db', group: 'main', snapshot: 'key-tables.sqlite3' },
  { database: 'mingshi-senior-math-handouts-db', group: 'handouts', snapshot: 'handouts-key-tables.sqlite3' },
];

function coversDatabases(report) {
  return databases.every(({ database }) => report?.databases?.some(item =>
    item.database === database && item.sqlBytes > 0 && item.tableCount > 0 && item.sqlSha256));
}
const projectPaths = [
  'parsed_output', 'q_images', 'geometry_handout', 'pilot-output', 'pilot-gaokao-en', 'research', 'migrations',
  'scratch/kb_junior5_rebuild', 'scratch/art100d-v2-prod-stage',
];
const operationalPaths = [
  'scripts/backup-all.mjs', 'scripts/backup-all.ps1', 'scripts/backup_all.ps1',
  'scripts/backup-crypto.mjs', 'scripts/backup-r2.mjs', 'scripts/backup-drive.mjs',
  'scripts/backup-d1.py', 'scripts/backup_git.mjs', 'scripts/backup_hostodo_password.py',
  'scripts/backup-restic.mjs', 'scripts/backup-restic-sftp.py',
  'scripts/install_backup_task.ps1', 'scripts/backup_task.vbs', 'scripts/lib/wrangler-bin.mjs',
  'scripts/lib/backup-public-policy.mjs', 'scripts/lib/backup-stage.mjs',
];
const env = { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false', GIT_TERMINAL_PROMPT: '0' };
delete env.BACKUP_ENCRYPTION_KEY;

function log(message) {
  const line = '[' + new Date().toISOString() + '] ' + message;
  console.log(line);
  fs.appendFileSync(path.join(state, 'backup.log'), line + '\n');
}

function command(program, args, { label = path.basename(program), timeout = 1_800_000, codes = [0], capture = true } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { cwd: project, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const output = [];
    let length = 0;
    let expired = false;
    const timer = setTimeout(() => { expired = true; child.kill(); }, timeout);
    child.stdout.on('data', bytes => {
      if (!capture) return;
      length += bytes.length;
      if (length <= 2_000_000) output.push(bytes);
    });
    // Commands can print configuration and provider paths in errors. Keep raw stderr out of receipts.
    child.stderr.resume();
    child.once('error', error => {
      clearTimeout(timer);
      reject(new Error(label + ' could not start (' + error.code + ')'));
    });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (expired) return reject(new Error(label + ' timed out'));
      if (!codes.includes(code)) return reject(new Error(label + ' failed (' + (code ?? signal) + ')'));
      if (length > 2_000_000) return reject(new Error(label + ' produced an unexpected amount of output'));
      resolve(Buffer.concat(output).toString('utf8').trim());
    });
  });
}

const node = (args, options) => command(process.execPath, args, options);
const wrangler = (args, options) => node([resolveWranglerBin(project), ...args], options);
const python = (args, options) => command('python', args, options);
const tar = (args, options) => command(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), args, options);

function readJson(file) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function save(report) {
  const next = latest + '.' + process.pid + '.new';
  fs.writeFileSync(next, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(next, latest);
  // Keep a durable per-run receipt even when another operator starts the next backup.
  if (batchPattern.test(report.batchId)) {
    const receipt = path.join(state, report.batchId, 'receipt.json');
    fs.writeFileSync(receipt + '.new', JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
    fs.renameSync(receipt + '.new', receipt);
  }
}

function plainDirectory(directory) {
  const info = fs.lstatSync(directory);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Unsafe backup runtime directory');
}

function acquireLock() {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(lockPath, 'wx', 0o600);
      try { fs.writeFileSync(fd, String(process.pid)); } finally { fs.closeSync(fd); }
      return true;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const owner = Number(fs.readFileSync(lockPath, 'utf8'));
      if (!Number.isInteger(owner) || owner <= 0) return false;
      try { process.kill(owner, 0); return false; } catch (probe) {
        if (probe.code !== 'ESRCH') return false;
        fs.rmSync(lockPath, { force: true });
      }
    }
  }
  return false;
}

function localSourcePaths() {
  const native = [...projectPaths, ...operationalPaths];
  function addPrivateFiles(directory, recursive) {
    for (const item of fs.readdirSync(path.join(project, directory), { withFileTypes: true })) {
      const file = directory ? directory + '/' + item.name : item.name;
      if (item.isDirectory() && recursive && !['__pycache__', 'node_modules', '.git'].includes(item.name)) {
        addPrivateFiles(file, true);
      }
      if (item.isFile() && !/\.(?:log|pyc|example)$/i.test(item.name) && !canPublish(file, { has: () => true })) {
        native.push(file);
      }
    }
  }
  addPrivateFiles('', false);
  for (const directory of ['src', 'scripts', 'public', 'tests', 'frontend', 'brochure', 'platform-ui']) {
    addPrivateFiles(directory, true);
  }
  return [...new Set(native)].filter(file => {
    const item = fs.lstatSync(path.join(project, file), { throwIfNoEntry: false });
    return item && !item.isSymbolicLink() && (item.isFile() || item.isDirectory());
  }).sort();
}

async function digest(file) {
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const data of fs.createReadStream(file)) { hash.update(data); bytes += data.length; }
  return { path: file, name: path.basename(file), bytes, sha256: hash.digest('hex') };
}

// Keep the deployable revisions together even when the public allowlist excludes
// private modules. Git archives are immutable inputs; dirty files in the working
// tree are never labelled as the files from the release commit.
async function archiveRevision(root, recovery, name, version) {
  const git = args => command('git', ['-c', 'core.autocrlf=false', '-C', root, ...args], { label: name + ' source snapshot' });
  const pinned = name === 'math' ? env.MRXU_RELEASE_COMMIT : env.MRXU_LESSON_COMMIT;
  if (pinned && !/^[a-f0-9]{40}$/.test(pinned)) throw new Error('Invalid source revision');
  const commit = await git(['rev-parse', '--verify', (pinned || 'HEAD') + '^{commit}']);
  const tree = await git(['rev-parse', '--verify', commit + '^{tree}']);
  const file = path.join(recovery, name + '.tar');
  if (version && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(version)) {
    throw new Error('Invalid release version identifier');
  }
  // The large image collections are already included at their native paths.
  const paths = name === 'math' ? ['--', '.', ':(exclude)q_images', ':(exclude)geometry_handout'] : [];
  await git(['archive', '--format=tar', '--output=' + file, commit, ...paths]);
  const { bytes, sha256 } = await digest(file);
  if (!bytes) throw new Error('Empty Git source snapshot');
  return { project: name, commit, tree, version: version || undefined, file: path.basename(file), bytes, sha256 };
}

async function prepareArchive(batchId, directory, report, scratch) {
  const {stage,close}=openBackupStage(directory,scratch);
  try {
    const password = await ensureBackupKey(path.join(project, '.env'));
    const d1 = path.join(stage, 'd1');
    fs.mkdirSync(d1);
    const exports = [];
    for (const { database, group, snapshot } of databases) {
      const sql = path.join(d1, database + '.sql');
      log('Exporting remote D1 ' + database);
      await wrangler(['d1', 'export', database, '--remote', '--skip-confirmation', '--output', sql],
        { label: database + ' remote export' });
      const data = await digest(sql);
      if (!data.bytes) throw new Error(database + ' SQL export is empty');
      const stats = JSON.parse(await python([path.join(scriptDir, 'backup-d1.py'), sql, path.join(d1, snapshot), group],
        { label: database + ' restore and key-table snapshot' }));
      const snapshotFile = await digest(path.join(d1, snapshot));
      if (!snapshotFile.bytes || !stats.tableCount || !Object.keys(stats.snapshotRows || {}).length) {
        throw new Error(database + ' key-table snapshot is incomplete');
      }
      exports.push({ database, sqlFile: data.name, sqlBytes: data.bytes, sqlSha256: data.sha256, snapshot,
        snapshotBytes: snapshotFile.bytes, snapshotSha256: snapshotFile.sha256,
        verifiedAt: new Date().toISOString(), ...stats });
      log(database + ' SQLite restore verified (' + stats.tableCount + ' tables)');
    }
    const scope = localSourcePaths();
    if (!scope.includes('.env') || !scope.includes('parsed_output') || !scope.includes('q_images')) {
      throw new Error('Required private source directories or .env are unavailable');
    }
    const sourceTar = path.join(stage, 'project.tar.gz');
    const companion = path.join(path.dirname(project), 'lesson-mrxu-uk');
    const companionPaths = ['wrangler.jsonc', 'worker.mjs', 'version-assets.mjs', 'lesson-archive.mjs',
      'scripts/verify-lesson-recovery.mjs', 'public/index.html', 'public/schedule.css', 'public/site-design.css',
      'public/schedule-rules.js', 'public/site-icons.js', 'public/_headers'];
    const args = ['-czf', sourceTar, '--exclude=__pycache__', '--exclude=node_modules', '-C', stage, 'd1'];
    const recovery = path.join(stage, 'recovery');
    fs.mkdirSync(recovery);
    const revisions = [await archiveRevision(project, recovery, 'math', env.MRXU_MAIN_VERSION)];
    if (fs.existsSync(path.join(companion, '.git')) &&
        await command('git', ['-C', companion, 'rev-parse', '--verify', '--quiet', 'HEAD'], { codes: [0, 1] })) {
      revisions.push(await archiveRevision(companion, recovery, 'lesson-mrxu-uk', env.MRXU_LESSON_VERSION));
    }
    const peer=revisions.find(r=>r.project==='lesson-mrxu-uk');
    const members=peer && new Set((await tar(['-tf',path.join(recovery,peer.file)],{label:'Lesson revision inventory'}))
      .replaceAll('\\','/').split(/\r?\n/));
    const companionFiles=companionPaths.filter(file=>members?members.has(file):fs.lstatSync(
      path.join(companion,file),{throwIfNoEntry:false})?.isFile());
    if (companionFiles.length) {
      const lesson = path.join(recovery, 'lesson-mrxu-uk');
      fs.mkdirSync(lesson);
      if(peer) await tar(['-xf',path.join(recovery,peer.file),'-C',lesson,...companionFiles],{label:'Lesson revision extraction'});
      else for (const name of companionFiles) {
        fs.mkdirSync(path.dirname(path.join(lesson,name)),{recursive:true});
        fs.copyFileSync(path.join(companion,name),path.join(lesson,name));
      }
    }
    fs.writeFileSync(path.join(recovery, 'inventory.json'), JSON.stringify({
      batchId, ...exports[0], databases: exports, paths: scope, companionFiles, revisions,
      note: 'The full D1 SQL retains schema. The separate SQLite snapshot contains copies of selected key tables.',
    }, null, 2) + '\n');
    args.push('recovery', '-C', project, ...scope);
    log('Compressing private files and both validated D1 snapshots');
    await tar(args, { label: 'Private tar compression' });
    // Read to EOF and check exact members. A valid tar can still lack a database.
    const required = ['recovery/inventory.json', ...revisions.map(r => 'recovery/' + r.file), ...exports.flatMap(item =>
      ['d1/' + item.sqlFile, 'd1/' + item.snapshot]), ...companionFiles.map(name => 'recovery/lesson-mrxu-uk/' + name)];
    const inventory = await tar(['-tzf', sourceTar, ...required], { label: 'Private tar integrity check' });
    const included = new Set(inventory.replaceAll('\\', '/').split(/\r?\n/));
    if (required.some(name => !included.has(name))) throw new Error('Private archive lacks a required member');
    report.verifiedMembers = required;
    const archive = path.join(directory, 'mrxu-backup-' + batchId + '.tar.gz.enc');
    await encryptArchive(sourceTar, archive, password);
    await verifyArchive(archive, password);
    const sealed = await digest(archive);
    const sidecarPath = archive + '.sha256';
    fs.writeFileSync(sidecarPath, sealed.sha256 + '  ' + sealed.name + '\n', { flag: 'wx', mode: 0o600 });
    const sidecar = await digest(sidecarPath);
    report.d1 = exports[0]; // Retain the primary database receipt for older readers.
    report.databases = exports;
    report.revisions = revisions;
    report.artifacts = [sealed, sidecar].map(({ path: _localPath, ...file }) => file);
    log('Local AES-256-GCM authentication and SHA-256 verified (' + sealed.bytes + ' bytes)');
    save(report);
    return [sealed, sidecar];
  } finally {
    close();
  }
}

async function main() {
  const args=process.argv.slice(2);
  const scratch=args.at(-2)==='--private-stage' ? args.splice(-2)[1] : undefined;
  const [trigger = 'Manual', option] = args;
  if (args.length>2 || !['Manual', 'Hook', 'Scheduled'].includes(trigger) || option && !['Fresh', 'Resume'].includes(option)) {
    throw new Error('Expected Manual, Hook or Scheduled, optionally followed by Fresh or Resume');
  }
  await command('git', ['check-ignore', '--quiet', '--no-index', '--', '.backup/'], { label: 'Git backup runtime isolation check' });
  if (await command('git', ['ls-files', '--', '.backup/'], { label: 'Git backup runtime tracked paths check' })) {
    throw new Error('Backup runtime is tracked in Git');
  }
  fs.mkdirSync(runtime, { recursive: true, mode: 0o700 });
  plainDirectory(runtime);
  fs.mkdirSync(state, { mode: 0o700, recursive: true });
  plainDirectory(state);
  if (!acquireLock()) {
    if (trigger === 'Manual') throw new Error('An encrypted backup run is already active');
    return;
  }
  try {
    const previous = readJson(latest);
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    const current = coversDatabases(previous) && previous.complete && previous.day === day;
    if (trigger === 'Scheduled' && !option && current) return;
    if (trigger === 'Hook' && !option && current) {
      const github = { ...await publishGit(), status: 'verified', verifiedAt: new Date().toISOString() };
      if (previous.revisions?.some(r=>r.version)) {
        // A later Git hook belongs to a new source revision. Keep the deployment
        // receipt unchanged even while the ordinary public branch advances.
        const hookReceipt=path.join(state,'latest-github.json');
        fs.writeFileSync(hookReceipt+'.new',JSON.stringify(github,null,2)+'\n',{mode:0o600});
        fs.renameSync(hookReceipt+'.new',hookReceipt);
      } else {
        previous.targets.GitHub=github;
        save(previous);
      }
      log('GitHub public source verified for ' + previous.batchId);
      return;
    }
    const resume = (option === 'Resume' || trigger !== 'Manual' && option !== 'Fresh')
      && coversDatabases(previous) && previous?.artifacts && !previous.complete && (option === 'Resume' || previous.day === day);
    const batchId = resume ? previous.batchId : new Date().toISOString().replace(/[-:.]/g, '');
    if (!batchPattern.test(batchId)) throw new Error('Invalid backup batch ID');
    const directory = path.join(state, batchId);
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    plainDirectory(directory);
    const month = batchId.slice(0, 4) + '-' + batchId.slice(4, 6);
    const report = resume ? previous : { batchId, day, trigger, month, complete: false, targets: {} };
    // Keep the selected repository format across retries. On unprovisioned
    // systems the existing two-file encrypted upload continues to work.
    const config = readJson(path.join(runtime, 'restic-active.json'));
    if (!report.vpsFormat && report.targets.VPS?.status !== 'verified') {
      report.vpsFormat = config?.format === 'restic-v2' && config?.fullRead === true &&
        /^[a-f0-9]{64}$/.test(config.snapshot || '') ? 'restic-v2' : 'encrypted-v1';
    }
    log((resume ? 'Resuming ' : 'Starting ') + batchId);
    save(report);

    async function target(name, action) {
      if (resume && report.targets[name]?.status === 'verified') return;
      log(name + ' starting');
      try {
        report.targets[name] = { ...(await action()), status: 'verified', verifiedAt: new Date().toISOString() };
        log(name + ' verified');
      } catch (error) {
        report.targets[name] = { status: 'failed', error: error.message };
        log(name + ' failed: ' + error.message);
      }
      save(report);
    }

    let files;
    try {
      if (resume) {
        const source=report.revisions?.find(r=>r.project==='math');
        if(source?.version)env.MRXU_RELEASE_COMMIT=source.commit;
        const filename = 'mrxu-backup-' + batchId + '.tar.gz.enc';
        files = await Promise.all([filename, filename + '.sha256'].map(name => digest(path.join(directory, name))));
        if (files.some((file, i) => file.bytes !== report.artifacts[i]?.bytes || file.sha256 !== report.artifacts[i]?.sha256)) {
          throw new Error('Local encrypted archive no longer matches the receipt');
        }
      } else {
        files = await prepareArchive(batchId, directory, report, scratch);
      }
    } catch (error) {
      report.archiveError = error.message;
      for (const name of ['R2', 'Drive', 'VPS']) report.targets[name] = { status: 'blocked', error: 'Encrypted archive preparation failed' };
      log('Encrypted archive preparation failed: ' + error.message);
      await target('GitHub', publishGit);
      save(report);
      process.exitCode = 1;
      return;
    }
    delete report.archiveError;
    await Promise.all([
      target('GitHub', publishGit),
      target('R2', async () => {
        const { ensureR2Bucket, publishR2 } = await import('./backup-r2.mjs');
        const settings = await ensureR2Bucket(wrangler);
        return { ...settings, ...await publishR2({ batchId, month, files, directory:scratch || directory, wrangler }) };
      }),
      target('Drive', async () => {
        const { publishDrive } = await import('./backup-drive.mjs');
        return publishDrive({ batchId, month, files, directory });
      }),
      target('VPS', async () => {
        if (report.vpsFormat === 'restic-v2') {
          const { transferProof } = await import('./backup-restic.mjs');
          await node([path.join(scriptDir, 'backup-restic.mjs'), 'publish', batchId],
            { label:'Private repository upload and verification', timeout:10_800_000 });
          const proof = readJson(path.join(directory, 'restic-verified.json'));
          return transferProof(proof, files[0]);
        }
        const receipt = path.join(directory, 'vps-receipt.json');
        await python([path.join(scriptDir, 'backup_hostodo_password.py'), '--encrypted', '--project-root', project,
          '--run-id', batchId, '--receipt', receipt, ...files.map(item => item.path)], { label: 'Hostodo private SFTP upload and remote verification' });
        const remote = readJson(receipt);
        if (!remote || remote.Files.length !== files.length || files.some((file, i) =>
          file.name !== remote.Files[i].Name || file.bytes !== remote.Files[i].Bytes || file.sha256 !== remote.Files[i].Sha256)) {
          throw new Error('VPS receipt does not match the local encrypted backup');
        }
        return { path: 'encrypted/' + batchId, mode: 'SFTP and SSH SHA-256 readback', fileMode: '600',
          directoryMode: '700', retentionDays: remote.RetentionDays, files: remote.Files };
      }),
    ]);
    report.complete = ['GitHub', 'R2', 'Drive', 'VPS'].every(name => report.targets[name]?.status === 'verified');
    report.finishedAt = new Date().toISOString();
    save(report);
    log((report.complete ? 'Completed ' : 'Incomplete ') + batchId);
    if (!report.complete) process.exitCode = 1;
  } finally {
    fs.unlinkSync(lockPath);
  }
}

async function publishGit() {
  const result = JSON.parse(await node([path.join(scriptDir, 'backup_git.mjs'), 'Publish', project, runtime],
    { label: 'GitHub public source audit and push' }));
  if (!result.remoteVerified || !result.remoteManifestVerified || result.scanFindings !== 0) throw new Error('GitHub audited ref could not be verified');
  return result;
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

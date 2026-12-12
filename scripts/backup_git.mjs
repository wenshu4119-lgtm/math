import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { backupEnvironmentTemplate, canPublish, isSafeRelative, publishedAssetExtensions } from './lib/backup-public-policy.mjs';

const [mode, project, stateDirectory] = process.argv.slice(2);
const remoteUrl = 'https://github.com/wenshu4119-lgtm/math.git';
const publicRef = 'refs/heads/public-backup';
const backupIdentity = {
  GIT_AUTHOR_NAME: 'Math Backup',
  GIT_AUTHOR_EMAIL: '355157997+wenshu4119-lgtm@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'Math Backup',
  GIT_COMMITTER_EMAIL: '355157997+wenshu4119-lgtm@users.noreply.github.com',
};
const gitEnvironment = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_QUARANTINE_PATH', 'GIT_NAMESPACE', 'GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT']) {
  delete gitEnvironment[key];
}

const scannerHash = '17157e2ee8b76fc8b1d8bee607a250e34b8a8023c8bc81822d4b5ee4d78fcb7c';

// These literals are used only by the named local unit-test fixtures. Any new
// literal, or a fixture reused outside the named test, still requires review.
const localTestFixtureHashes = new Map(Object.entries({
  'tests/enrollment_api.test.mjs': ['c476030a4dd13d51710597fb5fc0f0180bac36270bd58719293c7db3f5e5f81f'],
  'tests/four_role_route_isolation.test.mjs': ['66c76b446bcb3002f4bebe35b74f7f7d4a3245190777e84273f02123a310d995'],
  'tests/membership.test.mjs': [
    '41dde78c35b612e8db160a3e50e42a6a1d10f275f73e670ef485672823b74661',
    '3dff73672811dcd9f93f3dd86ce4e04960b46e10827a55418c7cc35d596e9662',
    '1bf1c89ded423ee640aaddb847f02d3922293fd738d15d43c4632dd56399c3e4',
    '798cfca3e8955aa861cf2da4fadf47ebb16ad601bdd1866ba25be66358474d3e',
    '30c2009d94b8c909f7d97b31aec828f5bd8f73c44ba418790fdde795bdcab205',
    '95d135173aec29372f3fbed35f85934f45cd87d6c87c9a1ade884fad1b962e02',
  ],
  'tests/qbank_practice.test.mjs': ['3daf9336279b3c04c9a203f1dfed1d10b6da95e8ab90e35bb129abeed9b4131a'],
  'tests/student_blind_practice.test.mjs': ['3d59faf5e4a7491f9897d991e8b0e52340d604d97059a48857adbd5fcc740c9c'],
  'tests/student_review_queue.test.mjs': ['40d43f7c02255c87a05255bc2d32b97ab112fecd0fac3182addc17ab9d6262e4'],
  'tests/unified_accounts_membership.test.mjs': [
    '2e283508b86f4059cebf9d3387d093799ddc74981af40ca6a030c62040e0d3b9',
    '0fc7ee3c87b1a3a0bc30a5a2eb0b9a315c274e7cca4658b5814974471bd5cce9',
  ],
}));

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function run(executable, args, { env = gitEnvironment, input, stdio, codes = [0], label = executable } = {}) {
  const result = spawnSync(executable, args, {
    cwd: project,
    env,
    input,
    stdio,
    maxBuffer: 160 * 1024 * 1024,
    timeout: 600_000,
    windowsHide: true,
  });
  if (!codes.includes(result.status)) throw new Error(`${label} failed (${result.error?.code || result.status || 'terminated'}).`);
  return result;
}

function git(args, options = {}) {
  return run('git', ['-c', 'core.longpaths=true', ...args], { label: `git ${args[0]}`, ...options }).stdout;
}

function gitText(args, options) {
  return git(args, options).toString('utf8').trim();
}

function splitPaths(buffer) {
  return buffer.toString('utf8').split('\0').filter(Boolean);
}

function parseTree(tree, env = gitEnvironment) {
  const entries = splitPaths(git(['ls-tree', '-r', '-z', tree], { env })).map(record => {
    const tab = record.indexOf('\t');
    const [mode, type, oid] = record.slice(0, tab).split(' ');
    return { mode, type, oid, file: record.slice(tab + 1) };
  });
  return new Map(entries.map(entry => [entry.file, entry]));
}

function parseIndex() {
  const entries = splitPaths(git(['ls-files', '--stage', '-z'])).map(record => {
    const tab = record.indexOf('\t');
    const [mode, oid, stage] = record.slice(0, tab).split(' ');
    return { mode, type: 'blob', oid, stage, file: record.slice(tab + 1) };
  });
  return new Map(entries.map(entry => [entry.file, entry]));
}

function readPrivateValues() {
  const envFile = /^(?:\.env(?:\..+)?|\.dev\.vars(?:\..+)?|\.backup\.env)$/i;
  const privateKey = /secret|api_?key|encryption_?key|token|password|passwd|passphrase|credential|private.?key|authorization|ssec_key|(?:access|canary|admin)_code|^hostodo_/i;
  const useValue = value => value.length >= 8 && !/^(?:example|placeholder|your[-_]|changeme|replace[-_]|xx+|\.\.\.)/i.test(value);
  const values = new Set();
  for (const file of fs.readdirSync(project, { withFileTypes: true })) {
    if (!file.isFile() || !envFile.test(file.name) || /\.example$/.test(file.name)) continue;
    const body = fs.readFileSync(path.join(project, file.name), 'utf8');
    for (const line of body.split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([\w]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (!match || !privateKey.test(match[1])) continue;
      let value = match[2];
      if (value.startsWith('"') || value.startsWith("'")) {
        const lastQuote = value.lastIndexOf(value[0]);
        if (lastQuote > 0) value = value.slice(1, lastQuote);
      } else value = value.replace(/\s+#.*$/, '');
      if (useValue(value)) {
        values.add(value);
        values.add(JSON.stringify(value).slice(1, -1));
      }
    }
  }
  return [...values].map(value => Buffer.from(value));
}

function readBlobs(entries, env) {
  const uniqueEntries = [...new Set([...entries.values()].map(entry => entry.oid))];
  const blobContents = new Map();
  // Keep individual batch sizes bounded even for repositories with years of public assets.
  for (let start = 0; start < uniqueEntries.length; start += 48) {
    const batch = uniqueEntries.slice(start, start + 48);
    const result = git(['cat-file', '--batch'], { env, input: `${batch.join('\n')}\n` });
    let offset = 0;
    for (const oid of batch) {
      const end = result.indexOf(10, offset);
      const [, type, size] = result.subarray(offset, end).toString('ascii').split(' ');
      if (end < offset || type !== 'blob' || !/^\d+$/.test(size)) throw new Error('Git audit blob stream is invalid.');
      offset = end + 1;
      const blob = result.subarray(offset, offset + Number(size));
      if (blob.length !== Number(size) || result[offset + blob.length] !== 10) throw new Error('Git audit blob stream is incomplete.');
      blobContents.set(oid, blob);
      offset += blob.length + 1;
    }
  }
  return blobContents;
}

function describeSnapshot(entries, blobs) {
  const manifest = [...entries.keys()].sort().map(file => {
    const { oid, mode } = entries.get(file);
    const blob = blobs.get(oid);
    return { file, mode, bytes: blob.length, sha256: sha256(blob) };
  });
  return { bytes: manifest.reduce((total, entry) => total + entry.bytes, 0), manifestSha256: sha256(JSON.stringify(manifest)) };
}

function writeAuditSnapshot(entries, destination, privateValues, publicAssets, env) {
  for (const entry of entries.values()) {
    if (!canPublish(entry.file, publicAssets) || entry.type !== 'blob' || !/^100(?:644|755)$/.test(entry.mode)) {
      throw new Error('A forbidden path or Git entry type made it into the audit tree.');
    }
    const publishedAsset = publishedAssetExtensions.has(path.posix.extname(entry.file.toLowerCase()));
    if (publishedAsset && publicAssets.get(entry.file)?.oid !== entry.oid) {
      throw new Error(`A binary asset changed since its last verified public version: ${entry.file}`);
    }
  }
  const blobContents = readBlobs(entries, env);
  const literalFindings = [];
  const suspiciousText = /(?:-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:password|passwd|passphrase|clientSecret|apiKey|accessToken|newPassword)\s*["']?\s*[:=]\s*["']([^"'\r\n]{10,})["'])/gi;
  for (const { oid, file } of entries.values()) {
    const blob = blobContents.get(oid);
    if (privateValues.some(value => Buffer.from(file).includes(value))) {
      literalFindings.push({ file: '[redacted path]', rule: 'exact-local-private-value-in-filename' });
      continue;
    }
    if (privateValues.some(value => blob.includes(value))) {
      literalFindings.push({ file, rule: 'exact-local-private-value' });
      continue;
    }
    const binary = publishedAssetExtensions.has(path.posix.extname(file.toLowerCase()));
    if (binary) continue;
    if (blob.includes(0)) {
      literalFindings.push({ file, rule: 'binary-content-in-source-path' });
      continue;
    }
    const body = blob.toString('utf8');
    if (file === backupEnvironmentTemplate && !body.split(/\r?\n/).every(line =>
      !line || /^[A-Z][A-Z0-9_]*=$/.test(line) || line === '# Copy the settings you need into the local .env file.'
      || line === '# The backup generates its encryption key in .env on the first run.')) {
      literalFindings.push({ file, rule: 'environment-template-value' });
      continue;
    }
    for (const match of body.matchAll(suspiciousText)) {
      if (match[1] && /^(?:\$\{|\*+$|\[redacted\]$)/i.test(match[1])) continue;
      if (match[1] && localTestFixtureHashes.get(file)?.includes(sha256(match[1]))) continue;
      literalFindings.push({ file, rule: 'literal-credential' });
      break;
    }
    const target = path.join(destination, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, blob);
  }
  return { literalFindings, ...describeSnapshot(entries, blobContents) };
}

function scanSnapshot(scanner, auditHome, destination, suffix) {
  const reportPath = path.join(auditHome, `${suffix}-scan.json`);
  const configPath = path.join(auditHome, 'policy.toml');
  fs.writeFileSync(configPath, '[extend]\nuseDefault = true\n');
  const scanEnv = { ...gitEnvironment };
  delete scanEnv.GITLEAKS_CONFIG;
  delete scanEnv.GITLEAKS_CONFIG_TOML;
  const result = run(scanner, [
    'dir', destination, '--config', configPath, '--gitleaks-ignore-path', auditHome,
    '--ignore-gitleaks-allow', '--redact=100', '--report-format=json', '--report-path', reportPath,
    '--log-level=error', '--no-banner', '--no-color', '--exit-code=37',
  ], { env: scanEnv, codes: [0, 37], label: 'Gitleaks audit' });
  if (!fs.existsSync(reportPath)) {
    if (result.status === 37) throw new Error('Gitleaks findings report is missing.');
    return [];
  }
  const findings = (JSON.parse(fs.readFileSync(reportPath, 'utf8')) || []).map(finding => ({
    file: path.relative(destination, path.isAbsolute(finding.File) ? finding.File : path.join(project, finding.File)).replaceAll('\\', '/'),
    rule: finding.RuleID,
    line: finding.StartLine,
  }));
  return findings.filter(finding => {
    if (finding.file !== 'public/modules/deeptutor-qa.js' || finding.rule !== 'generic-api-key') return true;
    const lines = fs.readFileSync(path.join(destination, finding.file), 'utf8').split(/\r?\n/);
    // These signatures default the API client to a global object, with no key.
    return ![
      '7e2b4a93bc34d39eb12f5638219019c63ab11c56e38124beca85188d8940e61f',
      '8db766c6d76a28d9a4e32980ce0e06e016959868a3a5489616c8050f48a12365',
    ].includes(sha256(lines[finding.line - 1] || ''));
  });
}

function checkFiles(entries, scanner, auditHome, name, privateValues, publicAssets, env = gitEnvironment) {
  if (!entries.size) return { findings: [], bytes: 0, manifestSha256: sha256('[]') };
  const directory = path.join(auditHome, name);
  fs.mkdirSync(directory);
  const { literalFindings, ...details } = writeAuditSnapshot(entries, directory, privateValues, publicAssets, env);
  return { ...details, findings: [...literalFindings, ...scanSnapshot(scanner, auditHome, directory, name)] };
}

function persistAuditedTree(tree, auditHome, isolatedEnv) {
  const pack = path.join(auditHome, 'approved.pack');
  const writeFd = fs.openSync(pack, 'wx');
  try {
    git(['pack-objects', '--stdout', '--revs'], { env: isolatedEnv, input: `${tree}\n`, stdio: ['pipe', writeFd, 'pipe'] });
  } finally {
    fs.closeSync(writeFd);
  }
  const readFd = fs.openSync(pack, 'r');
  try {
    git(['unpack-objects', '-q'], { stdio: [readFd, 'pipe', 'pipe'] });
  } finally {
    fs.closeSync(readFd);
  }
  if (gitText(['cat-file', '-t', tree]) !== 'tree') throw new Error('The audited tree could not be installed in Git.');
}

function verifyRemoteSnapshot(commit, receipt, auditHome) {
  const repository = path.join(auditHome, 'remote.git');
  git(['init', '--bare', repository]);
  const env = { ...gitEnvironment, GIT_DIR: repository };
  git(['fetch', '--depth=1', '--no-tags', remoteUrl, publicRef], { env });
  if (gitText(['rev-parse', 'FETCH_HEAD'], { env }) !== commit
    || gitText(['rev-parse', 'FETCH_HEAD^{tree}'], { env }) !== receipt.tree) {
    throw new Error('The downloaded GitHub snapshot does not match the audited commit.');
  }
  const entries = parseTree(receipt.tree, env);
  const snapshot = describeSnapshot(entries, readBlobs(entries, env));
  if (entries.size !== receipt.paths || snapshot.bytes !== receipt.bytes || snapshot.manifestSha256 !== receipt.manifestSha256) {
    throw new Error('The downloaded GitHub files do not match the audited size and SHA-256 manifest.');
  }
}

function verifiedRemoteTip() {
  for (const direction of [[], ['--push']]) {
    if (gitText(['remote', 'get-url', ...direction, '--all', 'origin']) !== remoteUrl) {
      throw new Error('Origin does not match the authorized GitHub repository.');
    }
  }
  const output = gitText(['ls-remote', '--refs', 'origin', publicRef]);
  if (!output) return '';
  const [sha, ref] = output.split('\t');
  if (!/^[a-f0-9]{40}$/.test(sha) || ref !== publicRef) throw new Error('Unexpected public backup remote ref.');
  return sha;
}

function main() {
  if (!['Check', 'Publish', 'Hourly'].includes(mode) || !path.isAbsolute(project) || !path.isAbsolute(stateDirectory)) throw new Error('Invalid Git backup arguments.');
  const localPrivate = path.join(project, '.backup');
  const scanner = path.join(localPrivate, 'tools', 'gitleaks', 'gitleaks.exe');
  if (!fs.existsSync(scanner) || sha256(fs.readFileSync(scanner)) !== scannerHash
    || run(scanner, ['version'], { label: 'Gitleaks' }).stdout.toString('utf8').trim() !== '8.30.1') {
    throw new Error('The pinned Gitleaks 8.30.1 scanner is required.');
  }
  const remoteTracking = 'refs/remotes/origin/main';
  const publicAssets = parseTree(remoteTracking);
  const tracked = parseIndex();
  const stagedPaths = splitPaths(git(['diff', '--cached', '--no-renames', '--name-only', '--diff-filter=ACMRT', '-z']));
  if ([...tracked.values()].some(entry => entry.stage !== '0')) throw new Error('Git contains an unmerged index.');
  const workingFiles = splitPaths(git(['ls-files', '--cached', '--others', '--exclude-standard', '-z']));
  // In a release backup the allowlist and both scans still apply, but source
  // bytes come from the same immutable Git tree as the encrypted archive.
  const release = mode === 'Hourly' ? null : process.env.MRXU_RELEASE_COMMIT;
  if (release && !/^[a-f0-9]{40}$/.test(release)) throw new Error('Invalid release revision.');
  const frozen = release ? parseTree(release) : null;
  const files = (frozen ? [...frozen.keys()] : [...new Set(workingFiles)]).filter(isSafeRelative);
  const ignored = new Set(splitPaths(git(['check-ignore', '--no-index', '--stdin', '-z'], {
    input: Buffer.from(`${files.join('\0')}\0`), codes: [0, 1],
  })));
  const eligible = file => !ignored.has(file) && canPublish(file, publicAssets);
  const excludedTracked = [...tracked.keys()].filter(file => !eligible(file)).length;
  const excludedStaged = stagedPaths.filter(file => !eligible(file)).length;
  const projectPath = `${fs.realpathSync(project).toLowerCase()}${path.sep}`;
  const candidate = files.filter(file => {
    if (!eligible(file)) return false;
    if (frozen) return frozen.get(file).type === 'blob' && /^100(644|755)$/.test(frozen.get(file).mode);
    const candidatePath = path.join(project, file);
    if (!fs.lstatSync(candidatePath, { throwIfNoEntry: false })?.isFile()) return false;
    return fs.realpathSync(candidatePath).toLowerCase().startsWith(projectPath);
  });
  const auditHome = fs.mkdtempSync(path.join(localPrivate, 'git-audit-'));
  try {
    const objectDirectory = path.join(auditHome, 'objects');
    fs.mkdirSync(objectDirectory);
    const indexEnv = {
      ...gitEnvironment,
      GIT_INDEX_FILE: path.join(auditHome, 'index'),
      GIT_OBJECT_DIRECTORY: objectDirectory,
      GIT_ALTERNATE_OBJECT_DIRECTORIES: gitText(['rev-parse', '--path-format=absolute', '--git-path', 'objects']),
    };
    git(['read-tree', '--empty'], { env: indexEnv });
    const paths = Buffer.from(`${candidate.join('\0')}\0`);
    if (!candidate.length) throw new Error('The public Git allowlist produced an empty snapshot.');
    if (frozen) {
      const entries = candidate.map(file => {
        const { mode, oid } = frozen.get(file);
        return mode + ' blob ' + oid + '\t' + file + '\0';
      });
      git(['update-index', '-z', '--index-info'], { env: indexEnv, input: Buffer.from(entries.join('')) });
    } else git(['--literal-pathspecs', 'add', '--pathspec-from-file=-', '--pathspec-file-nul'], { label: 'building the isolated Git index', env: indexEnv, input: paths });
    const tree = gitText(['write-tree'], { env: indexEnv });
    const entries = parseTree(tree, indexEnv);
    const privateValues = readPrivateValues();
    const staged = new Map(stagedPaths.filter(eligible).map(file => [file, tracked.get(file)]));
    const snapshot = checkFiles(entries, scanner, auditHome, 'candidate', privateValues, publicAssets, indexEnv);
    const findings = [...snapshot.findings, ...checkFiles(staged, scanner, auditHome, 'staged', privateValues, publicAssets).findings];
    if (findings.length) {
      for (const finding of findings.slice(0, 30)) {
        process.stderr.write(`${finding.rule} in ${finding.file}${finding.line ? ` line ${finding.line}` : ''}\n`);
      }
      throw new Error(`Public Git backup blocked by ${findings.length} credential or unexpected-content finding(s).`);
    }
    const receipt = { branch: publicRef.slice('refs/heads/'.length), tree, paths: entries.size,
      bytes: snapshot.bytes, manifestSha256: snapshot.manifestSha256,
      scannedStaged: staged.size, excludedTracked, excludedStaged, scanFindings: 0 };
    if (mode === 'Check') return receipt;

    const remote = verifiedRemoteTip();
    const local = gitText(['rev-parse', '--verify', '--quiet', publicRef], { codes: [0, 1] });
    const journalPath = path.join(stateDirectory, 'public-git.json');
    const journal = fs.existsSync(journalPath) ? JSON.parse(fs.readFileSync(journalPath, 'utf8')) : {};
    const audited = [journal.commit, journal.parent, journal.lastRemote].filter(value => /^[a-f0-9]{40}$/.test(value || ''));
    for (const tip of [local, remote]) {
      if (tip && !audited.includes(tip)) throw new Error('An unexpected public backup tip requires a fresh provenance audit before publishing.');
    }
    let commit = local || remote;
    if (local && remote && local !== remote && run('git', ['merge-base', '--is-ancestor', remote, local], { codes: [0, 1] }).status !== 0) {
      throw new Error('GitHub backup has advanced independently.');
    }
    if (!commit || gitText(['rev-parse', `${commit}^{tree}`]) !== tree) {
      persistAuditedTree(tree, auditHome, indexEnv);
      const parents = commit ? ['-p', commit] : [];
      const parent = commit;
      const timestamp = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric',
        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
      const subject = mode === 'Hourly' ? 'chore(auto-backup): ' + timestamp + ' hourly sync' : 'Back up audited public project source';
      commit = gitText(['commit-tree', tree, ...parents, '-m', subject], {
        env: { ...gitEnvironment, ...backupIdentity },
      });
      fs.mkdirSync(stateDirectory, { recursive: true });
      const pendingPath = `${journalPath}.${process.pid}.pending`;
      fs.writeFileSync(pendingPath, JSON.stringify({ commit, parent, lastRemote: remote }));
      fs.renameSync(pendingPath, journalPath);
    }
    if (commit !== local) git(['update-ref', publicRef, commit, local || '0'.repeat(40)]);
    if (commit !== remote) git(['push', '--porcelain', '--no-verify', 'origin', `${commit}:${publicRef}`]);
    if (verifiedRemoteTip() !== commit) throw new Error('GitHub ref verification did not match the audited commit.');
    verifyRemoteSnapshot(commit, receipt, auditHome);
    return { ...receipt, commit, pushed: commit !== remote, remoteVerified: true, remoteManifestVerified: true };
  } finally {
    fs.rmSync(auditHome, { force: true, recursive: true });
  }
}

try {
  process.stdout.write(`${JSON.stringify(main())}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}

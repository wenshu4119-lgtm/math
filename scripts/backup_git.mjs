import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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
for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_NAMESPACE', 'GIT_CONFIG_PARAMETERS']) {
  delete gitEnvironment[key];
}

const sourceRoots = new Set(['src', 'frontend', 'tests', 'scripts', 'public', 'brochure', 'pilot-gaokao-en', 'platform-ui']);
const sourceExtensions = new Set(['.mjs', '.js', '.cjs', '.ts', '.css', '.html', '.py', '.ps1', '.vbs', '.bat', '.sh', '.md', '.svg', '.license']);
const sourceNames = new Set(['.gitignore', '.gitattributes', '.assetsignore', '_redirects', '.githooks/post-commit', 'public/manifest.json', 'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'license']);
const publishedAssetRoots = new Set(['public', 'brochure', 'platform-ui', 'q_images']);
const publishedAssetExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ico', '.woff', '.woff2']);
const privatePathPart = /secret|token|credential|(?:^|\/)(?:\.env(?:\.|$)|\.dev\.vars(?:\.|$)|\.backup(?:\.|\/|$)|wrangler\.(?:jsonc?|toml)$|id_ed25519(?:[_.-]|$))|\.(?:pem|key|p12|pfx|sql|db|sqlite3?|zip|gz|7z|tar|ndjson|csv|tsv)$/i;
const privateDataPath = /(?:^|\/)(?:scratch|parsed_output|outputs?|migrations|research|en-expansion-data|mock|prototype-archive|data|datasets?|dumps?|snapshots?|archives?|receipts?|reports?)(?:\/|$)|(?:^|\/)(?:progress_|overnight_.*(?:_report|_pipeline)|politics_data_|seed_).*|(?:_snapshot|_archive|_source_baseline|_raw_data)\./i;
// These packages ship private question and course content as executable literals
// alongside the importer. Keep each package together in the private archives.
const privateCoursePackage = /^scripts\/(?:(?:art-(?:chinese-qbank|compendium|foundation(?:-pack)?|history-geo-qbank|kickoff-knowledge)|en-expansion-data|hubei-real-exam-pack|junior-(?:lang-complete|rollout|stem-complete|stem-finals)|kb-(?:humanities|stem)|knowledge-hub|node-min10-backfill|senior-stem-complete|stem-and-warmup-pack)\/|(?:junior-math-topics-|ml-karma-seed_|kb-jiaocaibang-complete|kb-73books-jiaocaibang))/i;
const privateDeploymentPath = /(?:^|\/)(?:wrangler-release\.ps1|wrangler\.jsonc?|wrangler\.toml|live-integration-test\.mjs)$/i;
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

function run(executable, args, { env = gitEnvironment, input, codes = [0], label = executable } = {}) {
  const result = spawnSync(executable, args, {
    cwd: project,
    env,
    input,
    maxBuffer: 160 * 1024 * 1024,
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

function isSafeRelative(file) {
  return !!file && !file.includes('\\') && !/[\x00-\x1f\x7f\ufffd]/u.test(file)
    && !file.split('/').some(part => !part || part === '.' || part === '..' || part.toLowerCase() === '.git');
}

function canPublish(file, previouslyPublic, consultPublicAssets = true) {
  if (!isSafeRelative(file) || privatePathPart.test(file) || privateDataPath.test(file)
    || privateDeploymentPath.test(file) || privateCoursePackage.test(file)) return false;
  const name = file.toLowerCase();
  const parts = name.split('/');
  const ext = path.posix.extname(name);
  if (sourceNames.has(name) || /^scripts\/(?:art_100d|art_120d)_requirements\.txt$/.test(name)) return true;
  if (ext === '.md' && parts.length === 1) return true;
  if (sourceExtensions.has(ext) && (parts.length === 1 || sourceRoots.has(parts[0]))) return true;
  return consultPublicAssets && publishedAssetRoots.has(parts[0])
    && publishedAssetExtensions.has(ext) && previouslyPublic.has(file);
}

function parseTree(tree) {
  const entries = splitPaths(git(['ls-tree', '-r', '-z', tree])).map(record => {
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
  const privateKey = /secret|api_?key|token|password|passwd|passphrase|credential|private.?key|authorization|ssec_key|(?:access|canary|admin)_code|^hostodo_/i;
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

function writeAuditSnapshot(entries, destination, privateValues, publicAssets) {
  for (const entry of entries.values()) {
    if (!canPublish(entry.file, publicAssets) || entry.type !== 'blob' || !/^100(?:644|755)$/.test(entry.mode)) {
      throw new Error('A forbidden path or Git entry type made it into the audit tree.');
    }
    const publishedAsset = publishedAssetExtensions.has(path.posix.extname(entry.file.toLowerCase()));
    if (publishedAsset && publicAssets.get(entry.file)?.oid !== entry.oid) {
      throw new Error(`A binary asset changed since its last verified public version: ${entry.file}`);
    }
  }
  const uniqueEntries = [...new Set([...entries.values()].map(entry => entry.oid))];
  const blobContents = new Map();
  // Keep individual batch sizes bounded even for repositories with years of public assets.
  for (let start = 0; start < uniqueEntries.length; start += 48) {
    const batch = uniqueEntries.slice(start, start + 48);
    const result = git(['cat-file', '--batch'], { input: `${batch.join('\n')}\n` });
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
    for (const match of blob.toString('utf8').matchAll(suspiciousText)) {
      if (match[1] && /^(?:\$\{|\*+$|\[redacted\]$)/i.test(match[1])) continue;
      if (match[1] && localTestFixtureHashes.get(file)?.includes(sha256(match[1]))) continue;
      literalFindings.push({ file, rule: 'literal-credential' });
      break;
    }
    const target = path.join(destination, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, blob);
  }
  return literalFindings;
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

function checkFiles(entries, scanner, auditHome, name, privateValues, publicAssets) {
  if (!entries.size) return [];
  const directory = path.join(auditHome, name);
  fs.mkdirSync(directory);
  const literalFindings = writeAuditSnapshot(entries, directory, privateValues, publicAssets);
  return [...literalFindings, ...scanSnapshot(scanner, auditHome, directory, name)];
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
  if (!['Check', 'Publish'].includes(mode) || !path.isAbsolute(project) || !path.isAbsolute(stateDirectory)) throw new Error('Invalid Git backup arguments.');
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
  const files = [...new Set(workingFiles)].filter(isSafeRelative);
  const ignored = new Set(splitPaths(git(['check-ignore', '--no-index', '--stdin', '-z'], {
    input: Buffer.from(`${files.join('\0')}\0`), codes: [0, 1],
  })));
  const eligible = file => !ignored.has(file) && canPublish(file, publicAssets);
  const excludedTracked = [...tracked.keys()].filter(file => !eligible(file)).length;
  const excludedStaged = stagedPaths.filter(file => !eligible(file)).length;
  const projectPath = `${fs.realpathSync(project).toLowerCase()}${path.sep}`;
  const candidate = files.filter(file => {
    if (!eligible(file)) return false;
    const candidatePath = path.join(project, file);
    if (!fs.lstatSync(candidatePath, { throwIfNoEntry: false })?.isFile()) return false;
    return fs.realpathSync(candidatePath).toLowerCase().startsWith(projectPath);
  });
  const auditHome = fs.mkdtempSync(path.join(localPrivate, 'git-audit-'));
  try {
    const indexEnv = { ...gitEnvironment, GIT_INDEX_FILE: path.join(auditHome, 'index') };
    git(['read-tree', '--empty'], { env: indexEnv });
    const paths = Buffer.from(`${candidate.join('\0')}\0`);
    git(['--literal-pathspecs', 'add', '-f', '--pathspec-from-file=-', '--pathspec-file-nul'], { label: 'building the isolated Git index', env: indexEnv, input: paths });
    const tree = gitText(['write-tree'], { env: indexEnv });
    const entries = parseTree(tree);
    const privateValues = readPrivateValues();
    const staged = new Map(stagedPaths.filter(eligible).map(file => [file, tracked.get(file)]));
    const findings = [
      ...checkFiles(entries, scanner, auditHome, 'candidate', privateValues, publicAssets),
      ...checkFiles(staged, scanner, auditHome, 'staged', privateValues, publicAssets),
    ];
    if (findings.length) {
      for (const finding of findings.slice(0, 30)) {
        process.stderr.write(`${finding.rule} in ${finding.file}${finding.line ? ` line ${finding.line}` : ''}\n`);
      }
      throw new Error(`Public Git backup blocked by ${findings.length} credential or unexpected-content finding(s).`);
    }
    const receipt = { branch: publicRef.slice('refs/heads/'.length), tree, paths: entries.size, scannedStaged: staged.size, excludedTracked, excludedStaged, scanFindings: 0 };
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
      const parents = commit ? ['-p', commit] : [];
      const parent = commit;
      commit = gitText(['commit-tree', tree, ...parents, '-m', 'Back up audited public project source'], {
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
    return { ...receipt, commit, remoteVerified: true };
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

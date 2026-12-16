import path from 'node:path';

export const backupEnvironmentTemplate = '.env.example';
export const publishedAssetExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ico', '.woff', '.woff2']);

const sourceRoots = new Set(['src', 'frontend', 'tests', 'scripts', 'public', 'brochure', 'platform-ui']);
const sourceExtensions = new Set(['.mjs', '.js', '.cjs', '.ts', '.css', '.html', '.py', '.ps1', '.vbs', '.bat', '.sh', '.svg', '.license']);
const sourceNames = new Set(['.gitignore', '.gitattributes', '.assetsignore', '_redirects', '.githooks/post-commit', 'public/manifest.json', 'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'license', 'readme.md', 'platform-ui/third-party-licenses.md']);
const privatePathPart = /secret|token|credential|(?:^|\/)(?:\.env(?:\.|$)|\.dev\.vars(?:\.|$)|\.backup(?:\.|\/|$)|wrangler\.(?:jsonc?|toml)$|id_ed25519(?:[_.-]|$))|\.(?:pem|key|p12|pfx|sql|db|sqlite3?|zip|gz|7z|tar|ndjson|csv|tsv)$/i;
const privateDataDirectory = /(?:^|\/)(?:scratch|parsed_output|outputs?|migrations|research|en-expansion-data|mock|prototype-archive|data|datasets?|fixtures?|dumps?|snapshots?|archives?|receipts?|reports?|q_images|questions?|question-bank|micro[-_]?lessons?|geometry_handout|pilot[-_]gaokao[-_]en)(?:\/|$)/i;
const privateDataFilename = /(?:^|[-_.])(?:data|datasets?|dumps?|snapshots?|archives?|receipts?|seeds?|fixtures?|samples?|examples?|sources?|content|handouts?)(?=[-_.]|$)|^(?:progress_|overnight_.*(?:_report|_pipeline)|politics_data_)/i;
// Some importers contain their question banks as executable literals.
const privateCoursePackage = /^scripts\/(?:(?:art-(?:chinese-qbank|compendium|foundation(?:-pack)?|history-geo-qbank|kickoff-knowledge)|en-expansion-data|hubei-real-exam-pack|junior-(?:lang-complete|rollout|stem-complete|stem-finals)|kb-(?:humanities|stem)|knowledge-hub|node-min10-backfill|senior-stem-complete|stem-and-warmup-pack)\/|(?:junior-math-topics-|ml-karma-seed_|kb-jiaocaibang-complete|kb-73books-jiaocaibang))/i;
const contentModules = new Set([
  'art-recitation-pack.mjs', 'exam-engine.mjs', 'import_gpt_json.mjs', 'knowledge-pinhole-card.mjs',
  'math-study-9dim.mjs', 'overnight-subject-bank.mjs', 'preset-recitation.mjs', 'score-topic-clusters.mjs',
  'src/art-gaokao-weekly-pool.mjs', 'src/art-guest-trial-lessons.mjs', 'public/js/art-trial-library.js',
]);
const privateDeploymentPath = /(?:^|\/)(?:wrangler-release\.ps1|wrangler\.jsonc?|wrangler\.toml|live-integration-test\.mjs)$/i;

export function isSafeRelative(file) {
  return !!file && !file.includes('\\') && !/[\x00-\x1f\x7f\ufffd]/u.test(file)
    && !file.split('/').some(part => !part || part === '.' || part === '..' || part.toLowerCase() === '.git');
}

export function canPublish(file, previouslyPublic) {
  if (!isSafeRelative(file)) return false;
  if (file.split('/').some(item => /^(?:~\$|\.~lock\.)|(?:~|\.(?:tmp|temp|bak|sw[op]|part|crdownload))$/i.test(item))) return false;
  if (file === backupEnvironmentTemplate) return true;
  const name = file.toLowerCase();
  if (/^scripts\/backup-restic(?:-sftp\.py|\.mjs)$/.test(name)) return false;
  const parts = name.split('/');
  const ext = path.posix.extname(name);
  if (privatePathPart.test(file) || privateDataDirectory.test(file) || privateDataFilename.test(parts.at(-1))
    || privateDeploymentPath.test(file) || privateCoursePackage.test(file) || contentModules.has(name)) return false;
  if (sourceNames.has(name) || /^scripts\/(?:art_100d|art_120d)_requirements\.txt$/.test(name)) return true;
  if (sourceExtensions.has(ext) && (parts.length === 1 || sourceRoots.has(parts[0]))) return true;
  return /^(?:public\/(?:assets|shared)\/|brochure\/)/.test(name)
    && publishedAssetExtensions.has(ext) && previouslyPublic.has(file);
}

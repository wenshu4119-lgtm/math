import fs from 'node:fs';
import path from 'node:path';

/**
 * Resolve the Wrangler CLI entrypoint (`bin/wrangler.js`) relative to the
 * project root first, then standard npm / Node installation prefixes.
 */
export function resolveWranglerBin(rootDir) {
  const configured = (process.env.MRXU_WRANGLER_JS || process.env.WRANGLER_JS || '').trim();
  if (configured) return path.resolve(configured);
  const rel = path.join('node_modules', 'wrangler', 'bin', 'wrangler.js');
  const roots = [
    rootDir,
    process.env.APPDATA ? path.join(process.env.APPDATA, 'npm') : '',
    path.resolve(path.dirname(process.execPath), '..', 'lib'),
    path.dirname(process.execPath)
  ].filter(Boolean);
  for (const base of roots) {
    const candidate = path.join(base, rel);
    if (fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
      return candidate;
    }
  }
  return path.join(rootDir, rel);
}

import path from 'node:path';
import fs from 'node:fs';
import { loadBackupKey } from '../backup-crypto.mjs';
import { root, base, batchRe, check, manifestName, plain, make, read, validate, recover } from './core.mjs';

async function main([file,folder,output,...extra]) {
  check(file && folder && !extra.length,
    'Usage: node scripts/hourly/restore.mjs <snapshot.manifest.json> <objects-directory> [new-output-directory]');
  const manifestPath=path.resolve(file);
  const objects=plain(path.resolve(folder));
  const index=read(manifestPath);
  check(index && batchRe.test(index.id) && path.basename(manifestPath)===manifestName(index.id),'Invalid manifest filename');
  validate(index,await loadBackupKey(),index.id);
  const dir=output?path.resolve(output):null;
  if(dir) {
    check(!fs.existsSync(dir),'The restore location must not already exist');
    plain(path.dirname(dir));
    const relative=path.relative(root,dir);
    check(!relative || relative.startsWith('..'+path.sep) || path.isAbsolute(relative) ||
      relative.startsWith('.backup'+path.sep),'Use a fresh private folder outside the working tree or under .backup');
  }
  make(path.join(root,'.backup'));
  const result=await recover(index,objects,make(base),dir);
  console.log(JSON.stringify({id:index.id,operation:dir?'restored':'verified',sha256:index.sha256,
    bytes:index.bytes,files:result.files,documents:result.documents,databases:Object.keys(result.sql)}));
}
main(process.argv.slice(2)).catch(e=>{ console.error('Recovery failed:',e.message); process.exitCode=1; });

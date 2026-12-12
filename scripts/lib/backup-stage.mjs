import fs from 'node:fs';
import path from 'node:path';

// The wrapper protects a newly-created directory before Node writes any
// plaintext. Only the exact child created below can be removed recursively.
export function openBackupStage(directory, scratch) {
  if (scratch && (!path.isAbsolute(scratch) || !/^mrxu-stage-[a-f0-9]{32}$/.test(path.basename(scratch)))) {
    throw new Error('Invalid private staging directory');
  }
  const parent=path.resolve(scratch || directory);
  const plain=p=>fs.lstatSync(p).isDirectory() && !fs.lstatSync(p).isSymbolicLink();
  if (!plain(parent) || (scratch && fs.readdirSync(parent).length)) throw new Error('Unsafe private staging directory');
  const canonical=fs.realpathSync.native(parent);
  const stage=path.join(parent,'local-plaintext');
  fs.mkdirSync(stage,{mode:0o700});
  const original=fs.statSync(stage,{bigint:true});
  return {stage,close(){
    if (!plain(parent) || !plain(stage) || fs.realpathSync.native(stage)!==path.join(canonical,'local-plaintext')) {
      throw new Error('Private staging path changed');
    }
    const now=fs.statSync(stage,{bigint:true});
    if (now.dev!==original.dev || now.ino!==original.ino) throw new Error('Private staging folder changed');
    fs.rmSync(stage,{recursive:true,maxRetries:4,retryDelay:250});
  }};
}

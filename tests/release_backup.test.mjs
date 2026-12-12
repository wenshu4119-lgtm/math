import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readdirSync, rmdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openBackupStage } from '../scripts/lib/backup-stage.mjs';

test('双库临时目录只清理本次创建的子目录，默认磁盘和异盘均保留相邻文件',()=>{
  const base=mkdtempSync(join(tmpdir(),'mrxu-test-'));
  const receipt=join(base,'receipt.json');
  writeFileSync(receipt,'{}',{flag:'wx'});
  for(const scratch of [null,join(base,'mrxu-stage-'+crypto.randomUUID().replaceAll('-',''))]){
    if(scratch)mkdirSync(scratch);
    const {stage,close}=openBackupStage(base,scratch);
    assert.equal(stage,join(scratch||base,'local-plaintext'));
    writeFileSync(join(stage,'test.sql'),'SELECT 42',{flag:'wx'});
    assert.throws(()=>openBackupStage(base,scratch));
    close();
    assert.throws(close);
    if(scratch)rmdirSync(scratch);
    assert.deepEqual(readdirSync(base),['receipt.json']);
  }
  assert.throws(()=>openBackupStage(base,base),/Invalid/);
  assert.throws(()=>openBackupStage(base,'mrxu-stage-'+'a'.repeat(32)),/Invalid/);
  unlinkSync(receipt);rmdirSync(base);
});
test('已经存在资料的目录不可当作临时区',()=>{
  const base=mkdtempSync(join(tmpdir(),'mrxu-test-'));
  const scratch=join(base,'mrxu-stage-'+crypto.randomUUID().replaceAll('-',''));
  mkdirSync(scratch);
  const marker=join(scratch,'previous');
  writeFileSync(marker,'keep',{flag:'wx'});
  assert.throws(()=>openBackupStage(base,scratch),/Unsafe/);
  assert.deepEqual(readdirSync(scratch),['previous']);
  unlinkSync(marker);rmdirSync(scratch);rmdirSync(base);
});

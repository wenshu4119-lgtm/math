import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {gzipSync,createGunzip} from 'node:zlib';
import {Writable} from 'node:stream';
import {encryptArchive,pipeAuthenticatedArchive} from '../scripts/backup-crypto.mjs';
import {sameContent,transferProof} from '../scripts/backup-restic.mjs';
import {canPublish} from '../scripts/lib/backup-public-policy.mjs';

const token='7'.repeat(64);
const sample={format:'restic-v2',verified:true,sourceBytes:7000,sourceSha256:token,
  snapshot:'3'.repeat(64),tarBytes:8192,tarSha256:'1'.repeat(64),added:16,
  repository:{data:[2,16],index:[1,55],keys:[1,40],snapshots:[2,20]}};
const source={bytes:7000,sha256:token};

test('VPS proof requires a matching source, tar digest, exact snapshot and encrypted repository inventory',()=>{
  const verified=transferProof(sample,source);
  assert.equal(verified.tarSha256,sample.tarSha256);
  assert.equal(verified.addedBytes,16);
  assert.equal(verified.fullRead,false);
  for(const bad of [{sourceBytes:10},{sourceSha256:'0'.repeat(64)},{verified:false},{snapshot:'none'},
    {tarBytes:1},{tarSha256:''},{added:-1},{repository:{snapshots:[1,19]}}]){
    assert.throws(()=>transferProof({...sample,...bad},source));
  }
  assert(sameContent(sample,8192,sample.tarSha256));
  assert(!sameContent(sample,8192,source.sha256));
  assert(!sameContent(sample,1024,sample.tarSha256));
  for(const name of ['scripts/backup-restic-sftp.py','scripts/backup-restic.mjs','.backup/tools/restic/restic.exe'])
    assert(!canPublish(name,new Set([name])));
});

test('only authenticated archive contents can reach the recovery transport',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'mrxu-restic-test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const plain=randomBytes(512*26), pass=randomBytes(36).toString('hex');
  const source=path.join(dir,'fixture.gz'),encrypted=source+'.enc';
  await writeFile(source,gzipSync(plain));
  await encryptArchive(source,encrypted,pass);
  const parts=[];
  function sink(){return new Writable({write(part,enc,cb){parts.push(part);cb()}})}
  await pipeAuthenticatedArchive(encrypted,pass,createGunzip(),sink());
  assert(Buffer.concat(parts).equals(plain));
  parts.length=0;
  const data=await readFile(encrypted);
  data[data.length-1]^=1;
  const broken=encrypted+'.truncated';
  await writeFile(broken,data);
  await assert.rejects(pipeAuthenticatedArchive(broken,pass,createGunzip(),sink()));
  assert.equal(parts.length,0);
  await assert.rejects(pipeAuthenticatedArchive(encrypted,'wrong-key',createGunzip(),sink()));
  assert.equal(parts.length,0);
});
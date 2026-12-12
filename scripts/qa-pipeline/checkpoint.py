"""Run the prescribed dual backup after a group of verified batches.
Wait for the project backup lock without killing any other process or accepting an older export."""
from project import *
from ledger import save,lock
from delta import require
import re
runtime=ROOT/'.backup'/'encrypted'
log=runtime/'backup.log'
status=runtime/'latest.json'
def simple_read(f):
    for _ in range(4):
        try:return read(f)
        except (OSError,json.JSONDecodeError):time.sleep(.5)
    return {}
def record(x,n):
    require(x['complete'],'Backup not complete')
    dest={k:v.get('status') for k,v in x['targets'].items()}
    require(all(dest.get(k)=='verified' for k in ('GitHub','Drive','R2','VPS')),'Missing verified destination')
    bases=[{k:v[k] for k in ['database','tableCount','sqlBytes','sqlSha256','snapshotSha256','verifiedAt']} for v in x['databases']]
    require({m['database'] for m in bases}==set(DBS.values()),'Missing D1 export')
    require(all(m['sqlBytes'] and m['tableCount'] and m['sqlSha256'] and m['snapshotSha256'] for m in bases),'Empty D1 receipt')
    a=x['artifacts'][0];batch=x['batchId']
    require(bool(re.fullmatch(r'\d{8}T\d{9}Z',batch)),'Unexpected ID')
    require(a['name']=='mrxu-backup-'+batch+'.tar.gz.enc','Archive path mismatch')
    f=runtime/batch/a['name']
    require(f.stat().st_size==a['bytes'] and sha(f)==a['sha256'],'Ciphertext mismatch')
    github=x['targets']['GitHub']
    r=dict(id=batch,confirmed=date(),through=n,targets=dest,databases=bases,bytes=a['bytes'],sha256=a['sha256'],commit=github.get('commit') or github.get('head'),note=f'含前 {n} 批。两座 D1 均通过 SQLite 恢复，AES-256-GCM 密文校验成功。GitHub、R2、Google Drive、Hostodo 四端均已验证。')
    atomic(DATA/'checkpoints'/(str(n)+'.json'),r)
    print('Verified',batch,n,a['bytes'],a['sha256'][:14],dest,flush=True)
    for _ in range(100):
        try:
            with lock():
                p=read(LEDGER)
                if not any(s['id']==r['id'] for s in p['backups']):p['backups'].append(r)
                save(p)
            break
        except OSError:time.sleep(4)
    return r
def invoke(n):
    p=read(LEDGER)
    done=[b for b in p['batches'] if b['status']=='done']
    require(n>=1 and n<=len(done),'No completed batch at checkpoint')
    receipt=DATA/'checkpoints'/(str(n)+'.json')
    if receipt.exists():print('Checkpoint already verified',n,read(receipt)['id']);return
    stamp=sorted(b['completed'] for b in done)[n-1]
    cutoff=datetime.datetime.fromisoformat(stamp).astimezone(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S')
    def recent():
        return sorted([d for d in runtime.iterdir() if d.is_dir() and re.fullmatch(r'\d{8}T\d{9}Z',d.name) and d.name[:15]>cutoff],reverse=True)
    def find_complete():
        for d in recent():
            x=simple_read(d/'receipt.json') if (d/'receipt.json').is_file() else {}
            if x.get('complete') and x['batchId']==d.name and len(x.get('databases',[]))==2:return x
        x=simple_read(status)
        if x.get('complete') and x.get('batchId','')[:15]>cutoff and len(x.get('databases',[]))==2:return x
    marker=DATA/'checkpoints'/('pending-'+str(n)+'.json')
    atomic(marker,dict(requested=date(),through=n,cutoff=stamp))
    prev='';start=time.monotonic();attempt=0
    while time.monotonic()-start<57600:
        earlier=[f for f in (DATA/'checkpoints').glob('pending-*.json') if int(f.stem.split('-')[1])<n]
        if earlier:
            if prev!='earlier':print('Previous checkpoint pending',n,flush=True);prev='earlier'
            time.sleep(15);continue
        recorded=[read(f)['id'] for f in (DATA/'checkpoints').glob('[0-9]*.json') if int(f.stem)<n]
        if recorded:cutoff=max(cutoff,max(recorded)[:15])
        ok=find_complete()
        if ok:
            record(ok,n)
            marker.unlink(missing_ok=True)
            return
        latest=simple_read(status)
        held=(runtime/'run.lock').exists()
        if held:
            batch=latest.get('batchId','')
            if prev!=batch:
                print('Existing encrypted backup lock',batch,'checkpoint',n,flush=True)
                prev=batch
            time.sleep(12);continue
        attempt+=1
        if attempt>5:raise RuntimeError('Check project backup log before retrying')
        resume=latest.get('batchId','')[:15]>cutoff and bool(latest.get('artifacts')) and len(latest.get('databases',[]))==2 and not latest.get('complete')
        option='-Resume' if resume else '-RefreshD1'
        print('Calling scripts/backup-all.ps1',option,'checkpoint',n,date(),flush=True)
        # Windows PowerShell must resolve its own Security module. A parent
        # pwsh may have put the incompatible Core module at the head of the path.
        env={k:v for k,v in os.environ.items() if k.upper()!='PSMODULEPATH'}
        result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/backup-all.ps1',option],cwd=ROOT,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)
        if result.returncode and b'CouldNotAutoloadMatchingModule' in result.stderr:
            raise RuntimeError('Windows PowerShell could not load a required module')
        print('Backup process returned',result.returncode,flush=True)
        if result.returncode!=0 and not (runtime/'run.lock').exists():time.sleep(20)
    raise TimeoutError('Backup queue, check lock owner and the log')
if __name__=='__main__':invoke(int(sys.argv[1]))

"""Run the prescribed dual backup after a group of verified batches.
Wait for the project backup lock without killing any other process or accepting an older export."""
from project import *
from ledger import save,lock
from delta import require
import re
runtime=ROOT/'.backup'/'encrypted'
log=runtime/'backup.log'
status=runtime/'latest.json'
def use_verified_mounted_copy(x,started_here,intermediate):
    """Only a fresh export staged by this invocation can use its verified private Drive copy.
    No existing, resumed-only, or other operator's archive is eligible. Preserve
    the SHA sidecar and paths. Failure before an atomic switch retains the local copy.
    """
    batch=x['batchId']
    if not intermediate or batch not in started_here or not x['complete']:return 'local'
    if not re.fullmatch(r'\d{8}T\d{9}Z',batch):return 'local'
    if not all(x['targets'].get(k,{}).get('status')=='verified' for k in ('VPS','R2','Drive','GitHub')):return 'local'
    month=batch[:4]+'-'+batch[4:6]
    g=x['targets']['Drive'];a=x['artifacts'][0]
    name='mrxu-backup-'+batch+'.tar.gz.enc'
    if a['name']!=name or g.get('directory')!='backups/'+month:return 'local'
    if not any(r.get('name')==name and r.get('cloudId') and r['bytes']==a['bytes'] and r['sha256']==a['sha256'] for r in g['files']):return 'local'
    d=runtime/batch;stage=d/name
    if d.is_symlink() or d.resolve().parent!=runtime.resolve() or stage.is_symlink() or not stage.is_file():return 'local'
    if stage.resolve().parent!=d.resolve() or stage.stat().st_nlink!=1:return 'local'
    mounted=Path(os.environ.get('BACKUP_DRIVE_MOUNT',r'G:\我的云端硬盘\非公开数据备份'))
    target=mounted/'backups'/month/name
    if not target.is_absolute() or target.drive.lower()==stage.drive.lower() or target.is_symlink():return 'local'
    try:
        if not target.is_file() or target.resolve().parent!=(mounted/'backups'/month).resolve():return 'local'
        if stage.stat().st_size!=a['bytes'] or target.stat().st_size!=a['bytes']:return 'local'
        if sha(stage)!=a['sha256'] or sha(target)!=a['sha256']:return 'local'
        link=d/(name+'.'+str(os.getpid())+'.verified-link')
        if os.path.lexists(link):return 'local'
        try:
            link.symlink_to(target,target_is_directory=False)
            if not link.is_symlink() or not link.samefile(target) or link.stat().st_size!=a['bytes']:return 'local'
            atomic(d/'encrypted-storage.json',{'source':'verified private Drive copy','sha256':a['sha256'],'bytes':a['bytes'],'directory':g['directory'],'name':name})
            os.replace(link,stage)
        finally:
            if link.is_symlink():link.unlink()
    except OSError:
        if not stage.is_symlink():return 'local'
    require(stage.is_symlink() and stage.samefile(target) and stage.stat().st_size==a['bytes'],'Mounted archive address differs')
    return 'verified-drive'
def simple_read(f):
    for _ in range(4):
        try:return read(f)
        except (OSError,json.JSONDecodeError):time.sleep(.5)
    return {}
def record(x,n,started_here=(),intermediate=False):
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
    r['storage']=use_verified_mounted_copy(x,started_here,intermediate)
    if r['storage']=='verified-drive':
        r['note']+=' 项目中的密文路径链接至同一批已验证的私有 Drive 密文，使用时需挂载 Drive。'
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
def invoke(n,intermediate=False):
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
    prev='';start=time.monotonic();attempt=0;started_here=set()
    while time.monotonic()-start<57600:
        earlier=[f for f in (DATA/'checkpoints').glob('pending-*.json') if int(f.stem.split('-')[1])<n]
        if earlier:
            if prev!='earlier':print('Previous checkpoint pending',n,flush=True);prev='earlier'
            time.sleep(15);continue
        recorded=[read(f)['id'] for f in (DATA/'checkpoints').glob('[0-9]*.json') if int(f.stem)<n]
        if recorded:cutoff=max(cutoff,max(recorded)[:15])
        ok=find_complete()
        if ok:
            record(ok,n,started_here,intermediate)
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
        existing={d.name for d in recent()}
        args=['powershell.exe','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/backup-all.ps1',option]
        # Leave room for the actual encrypted artifact. The backup wrapper
        # protects a fresh random scratch subdirectory with a private ACL.
        scratch=os.environ.get('QA_BACKUP_SCRATCH_PARENT')
        if option=='-RefreshD1' and scratch:
            path=Path(scratch)
            require(path.is_absolute() and path.is_dir() and not path.is_symlink() and not path.is_junction(),'Invalid QA scratch directory')
            require(not path.resolve().is_relative_to(ROOT.resolve()),'Use a staging parent outside the served workspace')
            args+=['-ScratchParent',str(path.resolve())]
        result=subprocess.run(args,cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)
        if option=='-RefreshD1' and intermediate:
            m=re.search(rb'\] Starting (\d{8}T\d{9}Z)\s',result.stdout)
            if m and m[1].decode('ascii') not in existing:started_here.add(m[1].decode('ascii'))
        if result.returncode and b'CouldNotAutoloadMatchingModule' in result.stderr:
            raise RuntimeError('Windows PowerShell could not load a required module')
        print('Backup process returned',result.returncode,flush=True)
        if result.returncode!=0 and not (runtime/'run.lock').exists():time.sleep(20)
    raise TimeoutError('Backup queue, check lock owner and the log')
if __name__=='__main__':invoke(int(sys.argv[1]))

"""Compare an independently restored D1 export against the reconciled course mirror.
No production writes, account queries or student fields.  Restores exist only
in process memory.  Only hashes, counts and educational record IDs persist.
"""
from project import *
import re, argparse
from collections import Counter
from delta import require
ARCHIVE=ROOT/'.backup'/'encrypted'
KEYS={'question_bank':('q_id',),'knowledge_base':('kb_id',),'manual_nodes':('node_id',),
    **{'senior_math_handout_'+table:('run_id','id') for table in ('questions','documents','assets')}}
def digest(value):
    return hashlib.sha256(dump(value).encode()).hexdigest()
def index(db,t,cols):
    fields=','.join('"'+k+'"' for k in cols)
    pos=[cols.index(k) for k in KEYS.get(t,())]
    rows={};c=Counter()
    for r in db.execute(f'SELECT {fields} FROM "{t}"'):
        h=digest(list(r))
        if pos:
            key='|'.join(str(r[i])for i in pos)
            require(key not in rows,'duplicate '+t+' identifier')
        else:
            c[h]+=1
            key=h+'#'+str(c[h])
        rows[key]=h
    return rows
def compare(remote,local,t):
    def fields(db):return [v[1] for v in db.execute(f'PRAGMA table_info("{t}")')]
    cols=fields(local);other=fields(remote)
    if not cols or set(cols)!=set(other):
        return {'ok':False,'schemaOnly':True,'addedColumns':sorted(set(other)-set(cols)),'lostColumns':sorted(set(cols)-set(other))}
    a=index(local,t,cols);b=index(remote,t,cols)
    changed=sorted(k for k in a.keys()&b.keys() if a[k]!=b[k])
    relevant=Counter()
    if t in KEYS:
        query='SELECT * FROM "'+t+'" WHERE '+' AND '.join('"'+k+'"=?'for k in KEYS[t])
        for k in changed:
            x,y=(db.execute(query,k.split('|')).fetchone()for db in [local,remote])
            relevant.update(c for c in cols if x[c]!=y[c])
    return dict(ok=a==b,local=len(a),remote=len(b),localHash=digest(sorted(a.items())),remoteHash=digest(sorted(b.items())),
        changed=changed,onlyLocal=sorted(a.keys()-b.keys()),onlyRemote=sorted(b.keys()-a.keys()),columns=dict(relevant))
def verify(path,db):
    raw=path.read_bytes();source=hashlib.sha256(raw).hexdigest()
    remote=sqlite3.connect(':memory:');remote.row_factory=sqlite3.Row
    try:
        remote.execute('PRAGMA trusted_schema=OFF')
        try:remote.executescript(raw.decode('utf-8-sig'))
        except sqlite3.Error as e:raise RuntimeError('incomplete D1 restore, check export log') from None
        del raw
        remote.execute('PRAGMA query_only=ON')
        require(remote.execute('PRAGMA quick_check').fetchone()[0]=='ok','Export failed integrity check')
        local=connect(db);local.execute('BEGIN')
        tables={t:compare(remote,local,t) for t in TABLES[db]}
        local.close()
        print(db,len(tables),'differences',[(t,v.get('remote'),v.get('local'),v.get('columns',{})) for t,v in tables.items() if not v['ok']],flush=True)
        return dict(verified=date(),sourceSha256=source,tables=tables,ok=all(i['ok'] for i in tables.values()))
    finally:remote.close()
def task(after):
    require(re.fullmatch(r'\d{8}T\d{9}Z',after),'Bad archive interval')
    found=None;report={'after':after,'started':date(),'databases':{}}
    deadline=time.monotonic()+10800
    while time.monotonic()<deadline:
        log=(ARCHIVE/'backup.log').read_text('utf-8',errors='replace')
        ids=[x for x in re.findall(r'\] Starting (\d{8}T\d{9}Z)\b',log) if x>after]
        if ids and not found:found=ids[-1];report['id']=found;print('Matched',found,flush=True)
        if found:
            current=log.split('Starting '+found)[-1].split('] Starting ')[0]
            todo=report['databases']
            out=DATA/'evidence'/('content-reconciliation-'+found+'.json')
            for db,name in DBS.items():
                if db in todo or name+' SQLite restore verified' not in current:continue
                f=ARCHIVE/found/'local-plaintext'/'d1'/(name+'.sql')
                if not f.is_file():raise RuntimeError('Backup export already sealed')
                todo[db]=verify(f,db)
                atomic(out,report)
            if len(todo)==len(DBS):
                report['ok']=all(v['ok'] for v in todo.values())
                report['finished']=date()
                atomic(out,report)
                print('Verified tables',sum(len(v['tables'])for v in todo.values()),'identical',report['ok'],flush=True)
                return
            if 'Incomplete '+found in current or 'Completed '+found in current:raise RuntimeError('No open export')
        time.sleep(5 if found else 15)
    raise TimeoutError('No matching dual export')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--after',required=True)
    task(p.parse_args().after)

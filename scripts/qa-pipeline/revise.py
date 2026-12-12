"""Recover a verified D1 write with failed presentation checks. Keep the failed receipt.
Only the active record set and only reviewed fields may be corrected. Run cycle.py to finish."""
from runner import *
def revise(p,b,commit=False):
    require(b['status']=='verifying' and b['wave'] in [2,5] and 'table' not in b,'Only an unaccepted primary patch')
    d=folder(b);x=read(d/'validated.json');runid=p['run'];failed=read(d/'readback.json')
    require(sha(d/'validated.json')==b['digest'] and not failed['site']['ok'],'Expected a documented acceptance failure')
    require(all(o['state']=='applied' for o in failed['d1']),'Inconsistent remote state')
    old={i:q for o in x['ops'] for i,q in o['before'].items()}
    wrote={i:q for o in x['ops'] for i,q in o['after'].items()}
    require(set(old)==set(wrote)==set(b['ids']),'Scope changed')
    require(localrows(connect('main'),PRIMARY,b['ids'])==old,'Local starting state changed')
    source=DATA/(b['id']+'.py')
    changes=runpy.run_path(str(source))['create'](old)
    ops,gates=primary_parts(old,changes,runid,retain_isolation=b.get('mode')=='restore-isolated')
    new={i:q for o in ops for i,q in o['after'].items()}
    edits={i:{k:v for k,v in new[i].items() if v!=wrote[i][k]} for i in old if new[i]!=wrote[i]}
    require(edits and all(set(z)<={'stem_text','text_hash','semantic_sig','options_json','answer_text','analysis_text'} for z in edits.values()),'Empty or unrelated repair')
    count=x['ops'][0]['count']
    patch=dict(table=PRIMARY,count=count,added=0,before={i:wrote[i] for i in edits},after={i:new[i] for i in edits},statement=update(PRIMARY,wrote,edits,count))
    fix=patch['statement']
    require(len(dump(fix['params']).encode())<1600000,'Too large')
    check=nodegate('main',list(patch['after'].values()))
    with connect('main','rw') as db:
        try:
            db.execute('BEGIN IMMEDIATE')
            for o in x['ops']:compare(db,o['statement'],PRIMARY,len(o['after']),count)
            compare(db,fix,PRIMARY,len(edits),count)
            require(localrows(db,PRIMARY,b['ids'])==new,'Recovery simulation differs')
            compare(db,fix,PRIMARY,0,count)
        finally:db.rollback()
    tag='correction-'+b['digest'][:12]
    rev=d/tag;rev.mkdir(exist_ok=True)
    for f in ('validated.json','readback.json','forward.json','write.json'):
        raw=(d/f).read_bytes()
        if (rev/f).exists():require((rev/f).read_bytes()==raw,'Previous evidence differs')
        else:(rev/f).write_bytes(raw)
    proposed=dict(id=b['id'],kind='main',run=runid,ops=ops,gates=gates,at=date())
    atomic(rev/'safe-delta.json',fix)
    print('recovery preflight',b['id'],len(edits),check['displayed'],flush=True)
    if not commit:return
    # Check every member, including the already correct rows. Resume without sending the same update twice.
    initial=copy_group=x['ops']
    try:
        states,_=inspect_remote('main',copy_group,runid)
        require(all(r['state']=='applied' for r in states),'Remote partial state')
    except RuntimeError:
        states,_=inspect_remote('main',ops,runid)
        require(all(r['state']=='applied' for r in states),'Refuse to overwrite remote drift')
        initial=None
    if initial:
        r=remote('main',[[fix]],publish=True)[0]
        atomic(rev/'correction-write.json',r)
        require(len(r)==1 and r[0]['changes']==len(edits),'Read back before retry')
    results,_=inspect_remote('main',ops,runid)
    require(all(r['state']=='applied' for r in results),'Incorrect corrected rows')
    history=dict(previousDigest=b['digest'],ids=list(edits),fields={i:sorted(v) for i,v in edits.items()},applied=date(),evidence=tag,preflight=check['displayed'],postflight=results,patch=sha(rev/'safe-delta.json'))
    atomic(rev/'report.json',history)
    b.setdefault('corrections',[]).append(history)
    atomic(d/'forward.json',[o['statement'] for o in ops])
    atomic(d/'validated.json',proposed)
    b.update(digest=sha(d/'validated.json'),gated=proposed['at'])
    p['reviews'].append(dict(id=b['id']+' · 显示校正',note='首次回读时网站的文本清理破坏部分公式。原批未验收，原始凭据已保留。重新全量校验、比对原值，仅二次修正同批 '+str(len(edits))+' 题，分开记录写入次数与题目数。'))
    save(p)
    print('corrected',b['id'],len(edits),flush=True)
if __name__=='__main__':
    with lock():
        p=read(LEDGER);b=current(p)
        require(sys.argv[1]==b['id'],'Not holding requested batch')
        revise(p,b,'--apply' in sys.argv)

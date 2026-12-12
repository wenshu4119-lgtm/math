"""Incremental runner. 'prepare' runs only locally. 'publish' checks D1 and never changes an unclaimed row."""
from project import *
from ledger import save,lock,claim
from delta import *
import runpy, re
def current(p):
    active=[b for b in p['batches'] if b['status'] in ('claimed','validated','verifying')]
    require(len(active)==1,'Expected exactly one active batch')
    return active[0]
def folder(b):
    require(re.fullmatch('[A-Z][0-9]{3,6}[a-z0-9_-]*',b['id']),'Invalid batch ID')
    return DATA/'batches'/b['id']
def remote(kind,batches,publish=False):
    cmd=['node','scripts/qa-pipeline/transport.mjs']+(['--publish'] if publish else [])
    data=dump(dict(kind=kind,requests=[{'batch':x} for x in batches])).encode()
    q=subprocess.run(cmd,input=data,cwd=ROOT,stdout=subprocess.PIPE,timeout=620)
    require(q.returncode==0,'Unconfirmed transport, use readback before any retry')
    return json.loads(q.stdout)
def inspect_remote(kind,ops,runid):
    queries=[]
    for op in ops:
        table=op['table']
        queries.extend([stmt(f"SELECT count(*) AS n,(SELECT COALESCE(json_group_array(json_object('name',name,'sql',sql)),'[]') FROM sqlite_schema WHERE type=? AND tbl_name=?) AS triggers FROM {table}",'trigger',table),selectrows(table,list(op['after']),runid)])
    if kind=='handouts':
        queries+=[stmt("SELECT * FROM senior_math_handout_assets WHERE run_id=? ORDER BY id",runid),stmt("SELECT * FROM senior_math_handout_documents WHERE run_id=? ORDER BY id",runid),
                  stmt("SELECT * FROM senior_math_handout_student_questions WHERE run_id=? AND id IN (SELECT value FROM json_each(?)) ORDER BY id",runid,dump([k for op in ops for k in op['after']]))]
    results=remote(kind,[queries])[0]
    report=[];copies=[]
    for index,op in enumerate(ops):
        t=op['table'];meta=results[index*2]['rows'][0]
        triggers=sorted(json.loads(meta['triggers']),key=lambda t:t['name'])
        require(triggers==(read(DATA/'evidence/art-projection.json') if t=='art_120d_explanations' else []),'Unexpected trigger '+t)
        rows={r[KEY[t]]:r for r in results[index*2+1]['rows']}
        before,after=op['before'],op['after']
        isBefore=rows==before and meta['n']==op['count']
        isAfter=set(after)==set(rows) and all(all(rows[i][c]==v for c,v in r.items()) for i,r in after.items()) and meta['n']==op['count']+op['added']
        if not isAfter and not isBefore:
            changed=[(i,[k for k in before.get(i,{}) if before[i][k]!=rows.get(i,{}).get(k)][:6]) for i in set(before)|set(rows) if before.get(i)!=rows.get(i)]
            raise RuntimeError('D1 drift, no overwrite. '+dump([t,meta['n'],op['count'],changed[:8]]))
        copies.append(rows)
        report.append(dict(table=t,state='applied' if isAfter else 'ready',count=meta['n'],read=len(rows),sha256=fingerprint(rows)))
    if kind=='handouts':
        db=connect(kind)
        for index,table in [(-3,'senior_math_handout_assets'),(-2,'senior_math_handout_documents')]:
            local=[dict(x) for x in db.execute('SELECT * FROM '+table+' WHERE run_id=? ORDER BY id',(runid,))]
            require(local==results[index]['rows'],'Remote private mapping drift')
        students=results[-1]['rows']
        merged={i:r for group in copies for i,r in group.items()}
        require(len(students)*2==len(merged),'Student view not paired')
        if all(x['state']=='applied' for x in report):
            for r in students:
                require(all(r[k]==merged[r['id']][k] for k in ['explanation_json','answer_json','grading_json','stem_json','options_json','ordinal']),'Published student view mismatch '+r['id'])
        report[0].update(studentView=len(students),assets=len(results[-3]['rows']),documents=len(results[-2]['rows']))
    return report,copies
def smoke(kind,ops,gate):
    rows=[q for op in ops for q in op['after'].values()]
    rows.sort(key=lambda q:('stem_text' not in q or q.get('review_status')!='approved',-len(q.get('stem_text',''))))
    inp=dump(dict(kind=kind,verifyAll=gate.get('verifyAll',False),samples=[{k:r.get(k) for k in ['q_id','section_id','question_id','stage','subject_key','manual_node_id','stem_text','review_status','question_type']} for r in rows],graders=gate['graders'],katexDigest=gate['katexDigest'])).encode()
    s=json.loads(subprocess.check_output(['node','scripts/qa-pipeline/smoke.mjs'],input=inp,cwd=ROOT,timeout=490))
    print('site',s['ok'],[(i['file'],i['equal']) for i in s['static']],s['samples'],flush=True)
    return s
def prepare(p,b):
    require(b['status']=='claimed','Not claimed')
    d=folder(b);d.mkdir(parents=True,exist_ok=True)
    kind='handouts' if b['wave']==3 else 'main'
    db=connect(kind);runid=p['run']
    ops=[];gates=[]
    if b['wave']==3:
        from handout import handout_ops
        ops,gates=handout_ops(p,b,db)
    elif b['wave']==4:
        from additions import additions
        new=additions(p,b,db)
        op,gate=gatebatch(kind,PRIMARY,{}, {},added=new)
        ops.append(op);gates.append(gate)
    elif 'table' in b:
        from supplement import supplement
        ops,gates=supplement(b,db)
    else:
        before=localrows(db,PRIMARY,b['ids'])
        require(len(before)==len(set(b['ids']))==len(b['ids']),'Missing or duplicate primary row')
        if b.get('mode')=='canonical':
            from canonical import edit
            edits=edit(before)
        else:
            source=DATA/(b['id']+'.py')
            require(source.is_file(),'No reviewed edit set for '+b['id'])
            edits=runpy.run_path(str(source))['create'](before)
        require(set(edits)==set(b['ids']),'Unreviewed batch members')
        isolated=b.get('mode')=='restore-isolated'
        if isolated:require(set(edits)<=set(p['quarantine']),'Isolated-source allowlist')
        ops,gates=primary_parts(before,edits,runid,retain_isolation=isolated)
    require(ops and gates and all(g['ok'] for g in gates),'Missing validation')
    reviewed=dict(id=b['id'],kind=kind,run=runid,ops=ops,gates=gates,at=date())
    atomic(d/'validated.json',reviewed)
    atomic(d/'forward.json',[o['statement'] for o in ops])
    atomic(d/'before.json',[o['before'] for o in ops])
    b.update(status='validated',digest=sha(d/'validated.json'),gated=date())
    save(p)
    print('validated',b['id'],[(g['rows'],g['stats'],g['gradeTests'],g['xml'],g['images'],len(g['warnings'])) for g in gates],flush=True)
def publish(p,b,verifyOnly=False):
    d=folder(b);f=d/'validated.json'
    require(b['status'] in ['validated','verifying'] and sha(f)==b['digest'],'Changed or unvalidated batch')
    x=read(f)
    require(x['id']==b['id'] and all(g['ok'] and not g['issues'] for g in x['gates']),'Wrong batch or failed gate')
    ops=x['ops'];kind=x['kind'];runid=x['run']
    before,copies=inspect_remote(kind,ops,runid)
    print('D1',before,flush=True)
    if verifyOnly:
        s=smoke(kind,ops,x['gates'][0]);atomic(d/'preflight.json',dict(d1=before,site=s));return
    changes=[]
    if any(r['state']=='ready' for r in before):
        dryrun(kind,ops,runid)
        artProjection=[o['table'] for o in ops]==['art_120d_questions','art_120d_explanations']
        if artProjection:
            from supplement import projection
            require(all(r['state']=='ready' for r in before),'Projection already partially changed')
            source=projection(ops)
            atomic(d/'forward.json',[source])
        b.update(status='verifying',writeAttempt=date())
        save(p)
        pending=[op for op,r in zip(ops,before) if r['state']=='ready']
        results=remote(kind,[[source] if artProjection else [op['statement'] for op in pending]],publish=True)[0]
        changes=[r['changes'] for r in results]
        atomic(d/'write.json',results)
        print('D1 changes',changes,flush=True)
        require(changes in [[1],[2]] if artProjection else len(changes)==len(pending) and all(v==len(o['after']) for v,o in zip(changes,pending)),'Unexpected affected count, verify with readback')
        after,copies=inspect_remote(kind,ops,runid)
    else:
        after=before
        if (d/'write.json').is_file():changes=[r['changes'] for r in read(d/'write.json')]
    require(all(x['state']=='applied' for x in after),'Readback not exact')
    # Re-run the same gate on remote field values. No student attempts are made.
    rows=[q for c in copies for q in c.values()]
    if all(op['table'] in [PRIMARY,HANDOUT] for op in ops):
        replay=nodegate(kind,rows)
    else:
        replay=nodegate(kind,[dict(id=k,fields={f:json.loads(r[f]) for f in SAFE[op['table']]}) for c,op in zip(copies,ops) for k,r in c.items()],extra=True)
    tested=replay.get('dualRun',{}).get('graders') or replay['graders']
    if b.get('corrections') or b.get('strictPublic'):replay['verifyAll']=True
    site=smoke(kind,ops,{**replay,'graders':tested})
    if all(c['status']==200 for c in site['static']):
        observed={c['file']:c['sha'] for c in site['static'] if c['file'] in replay['graders']}
        if observed!=tested and observed==replay['graders']:
            # The live site changed releases during this batch. This version
            # must also pass its own live GET, not just the earlier observation.
            site=smoke(kind,ops,replay)
        if site['ok'] and observed in (replay['graders'],tested):
            atomic(CLIENT,observed)
            for k,v in observed.items():
                src=ROOT/k
                if sha(src)==v and not (STATE/('grader-'+v)).exists():
                    data=src.read_bytes()
                    if hashlib.sha256(data).hexdigest()==v:(STATE/('grader-'+v)).write_bytes(data)
    site['testedRelease']=replay.get('dualRun',{})
    atomic(d/'readback.json',dict(d1=after,site=site,checked=date(),stats=replay['stats'],gradeTests=replay['gradeTests']))
    require(site['ok'],'Production client acceptance incomplete')
    # A resumed verification may find the local copy already reconciled.
    with connect(kind,'rw') as db:
        for op,c in zip(ops,copies):
            table=op['table'];original=localrows(db,table,list(c),runid)
            if original==c:continue
            require(original==op['before'],'Local drift during verification')
            compare(db,op['statement'],table,len(c),op['count'],op['added'])
            if op['added']:
                for i,row in c.items():
                    fields=','.join(k+'=?' for k in row if k not in op['after'][i])
                    if fields:db.execute('UPDATE question_bank SET '+fields+' WHERE q_id=?',[v for k,v in row.items() if k not in op['after'][i]]+[i])
            require(localrows(db,table,list(c),runid)==c,'Local reconciliation failed')
    added=sum(o['added'] for o in ops)
    n=len(rows)
    b.update(status='done',completed=date(),added=added,modified=n-added if ops[0]['table']==PRIMARY else 0,records=n if kind=='handouts' else 0,sources=n//2 if kind=='handouts' else 0)
    if 'table' in b:b.update(supplemental=len(b['ids']),touched=n)
    receipt=dict(batch=b['id'],database=DBS[kind],at=b['completed'],digest=b['digest'],changes=changes,postflight=after,site=site,localGates=x['gates'],remoteGate=dict(stats=replay['stats'],gradeTests=replay['gradeTests'],errors=0))
    if b.get('corrections'):receipt['corrections']=b['corrections']
    atomic(d/'receipt.json',receipt)
    p['receipts'].append(receipt)
    save(p)
    print('accepted',b['id'],n,'records',dump(p['summary']),flush=True)
def main():
    with lock():
        p=read(LEDGER)
        action=sys.argv[1]
        if action=='next':claim(p,*sys.argv[2:])
        b=current(p)
        if action in ['prepare','publish','next'] and b['status']=='claimed':prepare(p,b)
        if action in ['publish','next','verify']:publish(p,b,action=='verify')
if __name__=='__main__':main()

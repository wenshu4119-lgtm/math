from delta import *
def exercise(items):
    out={}
    for label in ['working','release']:
        env=dict(os.environ)
        cmd=['node']
        if label=='release':
            env['QA_CLIENT_DIGESTS']=dump(read(CLIENT))
            cmd+=['--import','./scripts/qa-pipeline/released.mjs']
        result=json.loads(subprocess.check_output(cmd+['scripts/qa-pipeline/controls.mjs'],cwd=ROOT,input=dump(items).encode(),env=env,timeout=210))
        if label=='release':require(result['replay']==read(CLIENT),'Incorrect replay bytes')
        out[label]=result
    return out
def accept(items,identifier):
    out=exercise(items)
    if any(r['errors'] for r in out.values()):
        for k,o in out.items():
            print(k,[(i['id'],i['failures']) for i in o['details'] if i['failures']][:15])
        raise ValueError('Answer controls replay failed')
    d=DATA/'controls'
    d.mkdir(exist_ok=True)
    for k,o in out.items():print(k,o['rows'],o['tests'],o['errors'])
    atomic(d/(identifier+'.json'),out)
    return out

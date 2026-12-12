"""Re-render the reconciled content snapshot, retaining the original detection list and every D1 receipt."""
from project import *
from ledger import lock,save
from delta import svgcheck,fingerprint,require
from coverage import coverage,reviewed_links
from collections import Counter
def recalculate(p):
    import re
    start=p['summary']
    for db in DBS:
        r=read(STATE/(db+'-scan.json'))
        latest={k:r[k] for k in ['version','scanned','rows','stats','totals','grading','issues','formulas']}
        if db=='main':
            require(r['rows']==p['main']['rows']+start['added'],'Question count differs from ledger, investigate before saving')
            latest['aux']={k:{'rows':v['rows'],'stats':v['stats'],'totals':v['totals'],'formulas':v['formulas']} for k,v in r['aux'].items()}
            latest['available']=dict(Counter(f for q in r['issues'] if q['id'] not in p['quarantine'] for f in q['flags']))
        else:
            require(r['rows']==p['handouts']['rows'] and r['assets']==p['assets'],'Private asset digest, mapping, sequence or question count changed')
            latest['assets']=r['assets']
            latest['pairIssues']=r['pairIssues']
            completed={i for b in p['batches'] if b['status']=='done' and b['wave']==3 for i in b['ids']}
            require(not any(q['id'] in completed and set(q['differences'])&{'grading_json','explanation_json','answer_json','type'} for q in r['pairIssues']),'New paired fields differ')
        p['rescan'][db]=latest
    p['coverage']=coverage()
    p['reviewedNodeExclusions']=reviewed_links()
    db=connect('main')
    svg={};masked=set(p['quarantine'])
    for table,field,col in [('question_bank','q_id','diagram_svg'),('knowledge_base','kb_id','svg_diagram')]:
        valid=0;fail=[]
        for key,raw in db.execute(f"select {field},{col} from {table} where length(trim({col}))>0"):
            try:valid+=svgcheck(raw)
            except Exception:fail.append(key)
        svg[table]=dict(valid=valid,invalid=fail)
    embedded={};byId={}
    for qid,raw in db.execute("select q_id,math_study_json from question_bank where length(math_study_json)>10"):
        try:
            v=json.loads(raw).get('dim5_standardSolution',{}).get('diagramSvg')
            if v and svgcheck(v):embedded[qid]=hashlib.sha256(v.encode()).hexdigest()
        except Exception:byId[qid]='inspect_invalid_svg_or_source'
    p['rescan']['svg']={**svg,'embedded':len(embedded),'invalidEmbedded':byId}
    base={r['id'] for r in p['main']['issues'] if 'figureCue' in r['flags']}
    reclassified=sorted(set(embedded)&base)
    p['rescan']['embeddedFigures']=reclassified
    p['rescan']['confirmedAt']=date()
    for b in p['batches']:
        if b['status']=='pending' and b['id'].startswith('F'):
            valid=[i for i in b['ids'] if i not in reclassified]
            existing=sorted(set(b['ids'])-set(valid))
            if existing:b['existingFigures']=existing
            b['ids']=valid
            if not valid:b.update(status='verified_existing',completed=date())
        if b['status'] in ('pending','claimed') and b['wave']==4:
            counts=Counter()
            for n in p['coverage']['nodes']:
                if n['id'] in b['ids']:counts[n['id']]=max(counts[n['id']],max(0,3-n['count']))
            b['needs']={i:v for i,v in counts.items() if v}
            b['ids']=list(b['needs']);b['target']=sum(b['needs'].values())
            if not b['ids']:b.update(status='covered',completed=date())
    p['openItems']=[i for i in p['openItems'] if i['id']!='原图口径']
    p['openItems'].append(dict(id='原图口径',note=f'首轮缺图线索中 {len(reclassified)} 题已有九维讲解内嵌图，均按项目读取路径校验 XML，不重复造图。'))
    return p
def check_surface(p):
    from delta import CLIENT
    env=dict(os.environ)
    subprocess.run(['node','scripts/qa-pipeline/surface.mjs'],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
    env['QA_CLIENT_DIGESTS']=dump(read(CLIENT))
    subprocess.run(['node','--import','./scripts/qa-pipeline/released.mjs','scripts/qa-pipeline/surface.mjs'],cwd=ROOT,check=True,env=env,stdout=subprocess.DEVNULL)
    release=read(STATE/'surface-release.json')
    working=read(STATE/'surface.json')
    require(release['count']==working['count']==p['summary']['mainRows'],'Display rows differ')
    release.update(checked=date(),workingMatches=release['found']==working['found'],workingMetrics=working['totals'],through=p['summary']['batches'].get('done',0))
    p['surface']=release
def run_refresh():
    with lock():
        p=read(LEDGER)
        if any(i['status']=='verifying' for i in p['batches']):raise RuntimeError('Finish D1 readback first')
        subprocess.run(['node','scripts/qa-pipeline/scan.mjs','main','handouts'],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
        recalculate(p)
        check_surface(p)
        save(p)
        print(dump({k:p['rescan'][k]['totals'] for k in DBS}))
        print('coverage',p['coverage']['uniqueDeficit'],'reviewed',p['summary'],'svg',[(t,v['valid'],len(v['invalid'])) for t,v in p['rescan']['svg'].items() if t in ['question_bank','knowledge_base']])
if __name__=='__main__':run_refresh()

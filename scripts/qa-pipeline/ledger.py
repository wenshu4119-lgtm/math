from project import *
from collections import Counter,defaultdict
from contextlib import contextmanager
from coverage import groupNodes
from ledger_report import markdown
LABEL=dict(cn='语文',math='数学',en='英语',phys='物理',chem='化学',bio='生物',hist='历史',geo='地理',politics='政治',junior='初中',senior='高中',art='艺考')
def parts(lst,n):return [lst[i:i+n] for i in range(0,len(lst),n)]
def item(id,wave,title,ids,**kw):
    return dict(id=id,wave=wave,description=title,status='pending',ids=ids,**kw)
def initialize():
    if LEDGER.exists(): raise RuntimeError('Ledger already exists')
    m=read(STATE/'main-scan.json');h=read(STATE/'handouts-scan.json');c=read(STATE/'coverage.json')
    if h['assets']['missing'] or m['version']!='0.19.1' or h['katexDigest']!=m['katexDigest']:raise ValueError('Baseline verification failed')
    q=[];gold=[];books=defaultdict(list)
    for l in h['lectures']:
        for x in l['questions']:(gold if x['golden'] else q).append(x['id'])
        books[l['book']].append(l)
    if len(q)!=len(set(q)) or len(gold)!=6 or 2*(len(q)+len(gold))!=h['rows']:raise ValueError('Invalid pairing')
    live=[i for i in m['issues'] if i['status'] not in ('invalid_listening','invalid_incomplete','rejected','discarded')]
    ids=lambda rows,flags:[i['id'] for i in rows if set(i['flags'])&set(flags.split())]
    initial=ids(live,'KaTeX wideOperator unbalancedDollar shortAnalysis referenceOnly')
    batches=[item('M001',2,'公式、几何图、简析与标准答案',initial)]
    seen=set(initial)
    for code,title,flags in [('T','残缺题干','missingStem missingAnswer missingAnalysis'),('O','选项与题型','shortChoice emptyOption answerOutsideOptions'),('U','字符修复','garbled'),('F','图示核查与 SVG 补绘','figureCue'),('A','分离参考答案和解析','answerContainsSolution')]:
        candidates=[x for x in ids(live,flags) if x not in seen]
        seen.update(candidates)
        for i,b in enumerate(parts(candidates,40),1):batches.append(item(code+f'{i:03}',2,title,b))
    for k,s in m['aux'].items():
        keys=ids(s['issues'],'KaTeX')
        if keys and k!='art_120d_explanations':batches.append(item('X%03d'%(1+sum(b['id'].startswith('X') for b in batches)),2,'扩展内容公式核对',keys,table=k))
    for book,ls in books.items():
        for block in parts(ls,5):
            qids=[q['id'] for l in block for q in l['questions'] if not q['golden']]
            batches.append(item(f"H{block[0]['order']:03}",3,book+' · '+block[0]['title'].split('讲')[0]+'讲起',qids,lectures=[l['teacher'] for l in block]))
    deficits=defaultdict(list)
    for n,rows in groupNodes(c['nodes']).items():
        short=3-min(r['count'] for r in rows)
        if short>0:deficits[(rows[0]['stage'],rows[0]['subject'])].append((n,short))
    seq=0
    for (st,sub),g in deficits.items():
        group={}
        for k,num in g+[(None,0)]:
            if group and (not k or sum(group.values())+num>39):
                seq+=1
                batches.append(item('N%03d'%seq,4,LABEL[st]+LABEL[sub]+'节点补题',list(group),needs=group,target=sum(group.values())))
                group={}
            if k:group[k]=num
    graded=ids(live,'choiceGradeMismatch multiAsSingle multipleBlanksScalar fieldsGradeMismatch rationalGradeMismatch')
    extra=ids(live,'choiceNonLetter shortSeven')
    for i,b in enumerate(parts(list(dict.fromkeys(graded+extra)),40),1):batches.append(item('G%03d'%i,5,'批改与作答控件适配',b))
    quarantine=[r['q_id'] for r in connect('main').execute("select q_id from question_bank where review_status in ('invalid_listening','invalid_incomplete','rejected','discarded') order by q_id")]
    p=dict(format=2,created=date(),updated=date(),sources={k:read(STATE/(k+'.json')) for k in DBS},main=m,handouts=h,
        supplemental=m.pop('aux'),run=h.pop('run'),assets=h.pop('assets'),pairedDifferences=h.pop('pairIssues'),quarantine=quarantine,
        lectures=h.pop('lectures'),golden=gold,sourceQueue=q,coverage=c,batches=batches,receipts=[],backups=[],reviews=[],openItems=[],rescan={})
    atomic(DATA/'wave1.json',p)
    save(p)
    return p
@contextmanager
def lock():
    import msvcrt
    with (STATE/'ledger.lock').open('a+b') as f:
        f.seek(0)
        msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        try:yield
        finally:
            f.seek(0)
            msvcrt.locking(f.fileno(),msvcrt.LK_UNLCK,1)
def summary(p):
    done=[b for b in p['batches'] if b['status']=='done']
    metric=lambda k:sum(b.get(k,0) for b in done)
    distinct={q for b in done if b.get('modified') for q in b['ids']}
    required=set(range(5,len(done)+1,5))
    verified={x['through'] for x in p['backups']}
    return dict(batches=dict(Counter(b['status'] for b in p['batches'])),modified=metric('modified'),uniqueModified=len(distinct),added=metric('added'),mainRows=p['main']['rows']+metric('added'),supplemental=metric('supplemental'),sources=metric('sources'),records=metric('records'),remaining=len(p['sourceQueue'])-metric('sources'),backups=len(p['backups']),backupCheckpointsDue=sorted(required-verified))
def save(p):
    p['updated']=date();p['summary']=summary(p)
    md=markdown(p,LABEL)
    atomic(LEDGER,p)
    atomic(OUTPUT/(REPORT+'.md'),md)
    atomic(DATA/'checkpoint.json',p)
def claim(p,id=None):
    if any(b['status'] in ['claimed','validated','verifying'] for b in p['batches']):raise RuntimeError('Unfinished batch exists')
    b=next(x for x in p['batches'] if x['status']=='pending' and (id is None or x['id']==id))
    b.update(status='claimed',claimed=date())
    save(p);return b
if __name__=='__main__':
    args=sys.argv[1:]
    with lock():
        p=initialize() if args and args[0]=='init' else read(LEDGER)
        if args and args[0]=='claim':
            b=claim(p,*args[1:]);print(b['id'],len(b['ids']),b['description'])
        elif args and args[0]=='refresh':save(p)
        print(dump(summary(p)))

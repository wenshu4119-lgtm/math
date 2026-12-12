"""Inventory the catalogue used by the application and the direct D1 links separately."""
from project import *
from collections import Counter,defaultdict
import re
CORE={'junior':'cn math en phys chem'.split(),'senior':'cn math en phys chem bio hist politics geo'.split(),'art':'cn math en hist politics geo'.split()}
def gap(n):return 'empty' if n==0 else 'weak' if n<3 else 'covered'
def reviewed_links():
    f=DATA/'reviewed-node-exclusions.json'
    return read(f) if f.is_file() else {}
def union(sets):return set().union(*sets)
def decode(s):
    if not s:return []
    try:return json.loads(s)
    except ValueError:return []
def coverage(reload=True):
    if reload:subprocess.run(['node','scripts/qa-pipeline/catalog.mjs'],cwd=ROOT,check=True)
    catalog=read(STATE/'catalog.json')
    art=set(catalog['available'])
    published={x['q_id'] for x in catalog['published']}
    real={x['q_id'] for x in catalog['published'] if x['exam']}
    db=connect('main')
    nodes={r['node_id']:dict(r) for r in db.execute('SELECT * FROM manual_nodes')}
    public={i['node']:i for i in catalog['tree']}
    bynode=defaultdict(set)
    exceptions=reviewed_links()
    direct=defaultdict(set)
    subjects={}
    allIds=set()
    allRows=list(db.execute("select q_id,manual_node_id,subject_key,stage,review_status,length(trim(stem_text)) s,length(trim(answer_text)) a,length(trim(analysis_text)) e from question_bank"))
    for r in allRows:
        q=r['q_id']
        k=r['manual_node_id']
        subjects[q]=(r['stage'],r['subject_key'])
        direct[k].add(q)
        if r['review_status'] in ('discarded','invalid_listening','invalid_incomplete','rejected') or not all([r['s'],r['a'],r['e']]):continue
        allIds.add(q)
        if q in exceptions and exceptions[q]['node']==k:continue
        bynode[k].add(q)
    rows=[]
    chapters={}
    def ids(n,stage,sub):
        return {q for q in bynode[n] if subjects[q]==('senior' if stage=='art' else stage,sub) and (stage!='art' or q in art)}
    def record(n,stage,sub,available,**rest):
        return dict(id=n,stage=stage,subject=sub,count=len(available),status=gap(len(available)),**rest)
    for stage,subs in CORE.items():
        for sub in subs:
            for n,p in public.items():
                if p['stage']!=('senior' if stage=='art' else stage) or sub!=p['subject']:continue
                found=ids(n,stage,sub)
                rows.append(record(n,stage,sub,found,title=p['title'],chapter=p['chapter'],raw=len(direct[n]),published=len(found&published),exam=len(found&real),d1=n in nodes))
                c=chapters.setdefault((stage,p['chapter']),dict(subject=sub,title=p['chapterTitle'],group=p['group'],members=set(),qs=set()))
                c['members'].add(n);c['qs'].update(found)
    chrows=[record(c,st,r['subject'],r['qs'],title=r['title'],group=r['group'],nodes=len(r['members'])) for (st,c),r in chapters.items()]
    manualOther=[record(n,x['stage'],x['subject_key'],ids(n,x['stage'],x['subject_key']),title=x['title'],level=x['node_level'],public=n in public,parent=x['parent_id']) for n,x in nodes.items() if n not in public or x['subject_key'] not in CORE.get(x['stage'],[])]
    # Keep direct art-course links separate from the question bank. Multiple links must not inflate totals.
    artCards=defaultdict(set);artGuides=defaultdict(set)
    for q,cards,guides in db.execute('SELECT question_id,linked_cards_json,linked_guides_json FROM art_120d_explanations'):
        for entry in decode(cards):
            k=entry.get('id','') if isinstance(entry,dict) else str(entry)
            artCards[k.removeprefix('legacy:')].add(q)
        for entry in decode(guides):
            k=entry.get('sectionId',entry.get('id','')) if isinstance(entry,dict) else str(entry)
            artGuides[k.removeprefix('guide:').split('#')[0]].add(q)
    kb={r['kb_id']:dict(r) for r in db.execute('select kb_id,subject_key,title,node_id,textbook_ref from knowledge_base')}
    kq=defaultdict(set)
    for key,q in db.execute('SELECT kb_id,q_id FROM knowledge_card_practice_links'):
        if q in allIds:kq[key].add(q)
    cardRows=[]
    for k,p in kb.items():
        n=p['node_id'] or ''
        st=public.get(n,nodes.get(n,{})).get('stage',n.split('_')[0] if n.startswith(('junior_','senior_')) else 'unknown')
        sub=p['subject_key']
        found=ids(n,st,sub) | kq[k] if n else kq[k]
        cardRows.append(record(k,st,sub,found,title=p['title'],node=n,explicit=len(kq[k]),art120=len(artCards[k]),textbook=p['textbook_ref']))
    sections=defaultdict(set)
    legacy=defaultdict(set)
    for pair in catalog['legacy']:
        legacy[pair['section']].add(pair['card'])
    sq=defaultdict(set)
    sk=defaultdict(set)
    for s,n in db.execute('select section_id,node_id from knowledge_lesson_node_links'):sections[s].add(n)
    for s,k in db.execute('select section_id,kb_id from knowledge_card_placements'):
        sk[s].add(k)
        if k in kb and kb[k]['node_id']:sections[s].add(kb[k]['node_id'])
        sq[s].update(kq[k])
    for s,q in db.execute('select section_id,q_id from knowledge_lesson_model_links'):
        if q in allIds:sq[s].add(q)
    guides={}
    for s,l in db.execute("select section_id,lesson_json from knowledge_textbook_lesson_guides where review_status='approved'"):
        lesson=decode(l)
        guides[s]=lesson
        def refs(value):
            if isinstance(value,list):
                for v in value:refs(v)
            elif isinstance(value,dict):
                for key,v in value.items():
                    if key in ['nodeId','nodeIds','manualNodeId','manualNodeIds']:
                        for n in v if isinstance(v,list) else [v]:
                            if isinstance(n,str) and (n in public or n in nodes):sections[s].add(n)
                    if key in ['qId','qIds','questionId','questionIds']:
                        for q in v if isinstance(v,list) else [v]:
                            if isinstance(q,str) and q in allIds:sq[s].add(q)
                    if isinstance(v,(list,dict)):refs(v)
        refs(lesson)
    books,chap,sects={},{},[]
    for b,stage,sub,title,edition in db.execute('select book_id,stage,subject_key,title,edition from knowledge_textbook_books order by stage,subject_key,sort_order'):
        books[b]=dict(stage=stage,subject=sub,title=title,edition=edition,qs=set(),covered=0,sections=0)
    for c,b,title in db.execute('select chapter_id,book_id,title from knowledge_textbook_chapters order by book_id,sort_order'):
        chap[c]=dict(book=b,title=title,qs=set(),covered=0,sections=0)
    for s,c,title in db.execute('select section_id,chapter_id,title from knowledge_textbook_sections order by chapter_id,sort_order'):
        p=chap[c];b=books[p['book']]
        stage,sub=b['stage'],b['subject']
        found=union(ids(n,stage,sub) for n in sections[s]) | {q for q in sq[s] if subjects.get(q)==(stage,sub)}
        directCount=len(found)
        indirect=union(kq[k] for k in legacy[s])|union(ids(kb[k]['node_id'],stage,sub) for k in legacy[s] if kb[k]['node_id'])
        practices={str(v.get('id') or (str(i)+'-'+str(j))) for i,model in enumerate(guides.get(s,{}).get('models',[])) for j,v in enumerate(model.get('authoredPractice',[])) if isinstance(v,dict)}
        for key in practices:found.add('practice/'+s+'/'+key)
        linked=bool(sections[s] or sq[s] or practices)
        mode='linked' if linked else 'unmapped'
        if not linked and legacy[s]:mode='referenceOnly'
        for target in (p,b):
            target['qs'].update(found)
            target['sections']+=1
            target['covered']+=int(linked)
        sects.append(record(s,stage,sub,found,chapter=c,title=title,nodes=sorted(sections[s]),linkStatus=mode,guide=s in guides,art120=len(artGuides[s]),modelQuestions=len(sq[s]),directBank=directCount,authored=len(practices),legacyCards=sorted(legacy[s]),relatedBank=len(indirect)))
    def grouped(k,g):
        b=books[g['book']] if 'book' in g else g
        link='unmapped' if not g['covered'] else 'complete' if g['covered']==g['sections'] else 'partial'
        return record(k,b['stage'],b['subject'],g['qs'],linkStatus=link,**{kk:v for kk,v in g.items() if kk not in ['stage','subject','qs']})
    def summarize(r):
        return dict(total=len(r),empty=sum(x['count']==0 for x in r),weak=sum(0<x['count']<3 for x in r),gap=sum(max(0,3-x['count']) for x in r),unmapped=sum(x.get('linkStatus')=='unmapped' for x in r),referenceOnly=sum(x.get('linkStatus')=='referenceOnly' for x in r))
    summary=[dict(stage=st,subject=sub,**summarize([r for r in rows if r['stage']==st and r['subject']==sub])) for st,subs in CORE.items() for sub in subs]
    courses=[]
    for name,table,group in [('100d','art_100d_items','chapter'),('120d','art_120d_questions','module')]:
        for sub,mod,n in db.execute(f'SELECT subject_key,{group},COUNT(*) FROM {table} GROUP BY 1,2 ORDER BY 1,2'):
            courses.append(dict(course=name,subject=sub,module=mod,count=n,status=gap(n)))
    out=dict(summary=summary,nodes=rows,catalogChapters=chrows,otherManual=manualOther,cards=cardRows,books=[grouped(k,r) for k,r in books.items()],chapters=[grouped(k,r) for k,r in chap.items()],sections=sects,artModules=courses,
        danglingQuestions=sorted(q for n in bynode if n not in nodes and n not in public for q in bynode[n]),
        crossSubject=sorted(q for n,r in public.items() for q in bynode[n] if subjects[q]!=(r['stage'],r['subject'])))
    out['totals']={k:summarize(out[k]) for k in ['nodes','catalogChapters','cards','books','chapters','sections','artModules']}
    out['uniqueDeficit']=sum(max(0,3-m) for m in {n:min(x['count'] for x in rr) for n,rr in groupNodes(rows).items()}.values())
    return out
def groupNodes(rows):
    d=defaultdict(list)
    for x in rows:d[x['id']].append(x)
    return d
if __name__=='__main__':
    out=coverage()
    atomic(STATE/'coverage.json',out)
    print(dump(out['summary']),dump(out['totals']),out['uniqueDeficit'])

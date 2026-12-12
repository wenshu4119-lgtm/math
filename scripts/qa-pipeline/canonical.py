"""Normalize only unambiguous choice keys. Never infer labels from a loose prefix."""
from project import *
from delta import require
from collections import Counter
from ledger import item,parts,save,lock
import re,unicodedata
def norm(s):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',s).strip())
def canonical(r):
    if r['q_id'].startswith('manual_') or r['review_status'] not in ('unreviewed','approved','verified') or r['question_type'] not in ('选择','多选','选择题','单选','单选题'):return None
    choices=json.loads(r['options_json'])
    if len(choices)!=4 or not all(isinstance(x,str) for x in choices):return None
    original=r['answer_text']
    answer=norm(original)
    choices=[norm(c) for c in choices]
    bodies=[]
    for j,c in enumerate(choices):
        m=re.fullmatch(r'([A-D])\s*[.、:)]\s*(.+)',c,re.S)
        if m and m[1]!=chr(65+j):return None
        bodies.append(norm(m[2]) if m else c)
    if not all(bodies) or len(set(bodies))!=len(bodies):return None
    if re.search(r'资料略|材料略|题干略|安全截断|待补充|占位草稿|完整内容见原文|…\s*$',r['stem_text']):return None
    if re.search(r'…\s*$',r['analysis_text']):return None
    if r['stem_text'].count('（1）') and r['stem_text'].count('（2）'):return None
    exact=re.fullmatch(r'([A-D])(?:\s*\((.+)\)|\s*[.、:]\s*(.+))',answer,re.S)
    label=None
    if exact and norm(exact[2] or exact[3])==bodies[ord(exact[1])-65]:label=exact[1]
    if not label:
        bare=re.fullmatch(r'(?:\$([A-D]{1,4})\$|([A-D](?:[、,，\s]*[A-D]){0,3})[.。]?)',answer)
        if bare:label=re.sub('[^A-D]','',bare[1] or bare[2])
    if not label or len(label)!=len(set(label)):return None
    if len(label)>1 and re.search(r'单选|单项选择|只有一个|仅有一项|只有一项|单一选项',r['stem_text']):return None
    if len(label)==1 and r['question_type']=='多选':return None
    if len(label)>1 and not re.search('多选|双选|双项选择|不定项|多项选择|选出两项',r['stem_text']):
        text=re.sub('[^A-D]','',r['analysis_text'][-60:])
        if ''.join(sorted(label)) not in text and not re.search('[A-D].{0,15}正确',r['analysis_text']):return None
    if re.search(r'(\$|\\[(])[^$\n]{1,70}$',r['stem_text']) and r['stem_text'].count('$')%2:return None
    result={}
    if original!=label:result['answer_text']=label
    if len(label)>1 and r['question_type']!='多选':result['question_type']='多选'
    return result or None
def edit(rows):
    changes={i:canonical(r) for i,r in rows.items()}
    require(all(changes.values()),'A choice candidate changed')
    return changes
def plan(p):
    if any(b['id'].startswith('C') for b in p['batches']):raise ValueError('Canonical batches already planned')
    db=connect('main');active=[]
    for b in p['batches']:
        if b['id'].startswith('G'):active.extend(b['ids'])
    rows=[dict(r) for r in db.execute('select * from question_bank where q_id in (select value from json_each(?)) order by stage,subject_key,q_id',(dump(active),))]
    ruled={k for b in p['batches'] if b['status']!='done' and b['wave']==2 and not b['id'].startswith('F') for k in b['ids']}
    errors={'KaTeX','missingStem','emptyOption','unbalancedDollar','garbled','missingAnswer','shortChoice','wideOperator','shortAnalysis','missingAnalysis','choiceGradeMismatch'}
    for r in p['main']['issues']:
        if set(r['flags'])&errors and not any(b['status']=='done' and r['id'] in b['ids'] for b in p['batches']):ruled.add(r['id'])
    for i in p['quarantine']:ruled.add(i)
    new=[];staged=set()
    for multi in [True,False]:
        eligible=[]
        for r in rows:
            i=r['q_id']
            if i in ruled or i in staged:continue
            edits=canonical(r)
            if not edits or ('question_type' in edits)!=multi:continue
            eligible.append(i);staged.add(i)
        print('classes',multi,len(eligible))
        for ids in parts(eligible,47):
            new.append(item('C%03d'%(len(new)+1),5,'多选控件与答案集合' if multi else '选项原文和字母逐项比对',ids,mode='canonical'))
    require(all(b.get('status')=='pending' for b in p['batches'] if b['id'].startswith('G')),'Do not reorder active batches')
    others=[b for b in p['batches'] if not b['id'].startswith('G')]
    left=[i for i in active if i not in staged]
    p['batches']=others+new+[item('G%03d'%(i+1),5,'复合答案逐题核对',ids) for i,ids in enumerate(parts(left,40))]
    return new
if __name__=='__main__':
    with lock():
        p=read(LEDGER);new=plan(p)
        print('new batches',len(new))
        if '--save' in sys.argv:save(p)

"""Inspect teacher run content without printing private asset keys, student records, or answer logs."""
from project import *
import re
def show(t):
    if isinstance(t,list):return ''.join(map(show,t))
    if isinstance(t,dict):
        if t.get('assetId'):return '【图】'
        if t.get('type')=='break':return '\n'
        return show(t.get('text',t.get('latex',t.get('runs',t.get('rows',t.get('content',''))))))
    return '' if t is None else str(t)
def slim(t):
    s=show(t).replace('\u00a0',' ')
    s=re.sub(r'（[\d-]{4,5}[^（）\n]{0,45}·[^（）\n]{0,20}）','',s)
    s=re.sub(r'【(?:即学即练|典例|变式|题型|例题)\s*\d+】','',s)
    s=re.sub(r'\\(?:left|right|displaystyle|rm(?![a-z]))\s*','',s)
    s=re.sub(r'\\begin\{array\}\{[lcr]+\}|\\end\{array\}','',s)
    s=s.replace('\\in ','∈').replace('\\notin','∉').replace('\\le ','≤').replace('\\ge ','≥').replace('\\cup','∪').replace('\\cap','∩').replace('\\emptyset','∅').replace('\\varnothing','∅').replace('\\subseteq','⊆').replace('\\subset','⊂').replace('\\mathbb','').replace('\\infty','∞').replace('\\ne ','≠').replace('\\|','|').replace('\\{','｛').replace('\\}','｝')
    s=re.sub(r'\s+','',s)
    s=re.sub(r'\{([a-zA-Z0-9])\}',r'\1',s)
    return s
def rows(doc,lo=1,hi=999):
    db=connect('handouts')
    name='jj-doc-%03d'%doc
    return [dict(r) for r in db.execute("SELECT * FROM senior_math_handout_questions where document_id=? and ordinal between ? and ? order by ordinal",(name,lo,hi))]
def display(doc,lo,hi,detail=0):
    for r in rows(doc,lo,hi):
        q=json.loads(r['stem_json']);o=json.loads(r['options_json']);a=json.loads(r['answer_json']);panels=json.loads(r['explanation_json'])
        print(str(r['ordinal'])+' '+slim(q)+' '+' '.join(i['label']+'.'+slim(i) for i in o)+' → '+slim(a)[:250]+(' [解析图]' if 'assetId' in r['explanation_json'] else ''))
        if detail:
            t=slim(panels[2]['runs'])
            print(t[:detail])
if __name__=='__main__':display(*(int(k) for k in sys.argv[1:]))

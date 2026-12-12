"""Build new, source-labelled mother questions using reviewed content blocks."""
from project import *
from delta import require,fingerprint
from collections import Counter
import re
from coverage import reviewed_links
def additions(p,b,db):
    source=read(DATA/(b['id']+'.json'))
    lookup={r['id']:r for r in p['coverage']['nodes'] if r['stage']!='art'}
    require(all(n in lookup for n in b['ids']),'No public node')
    authored=source['questions']
    require(Counter(x['node'] for x in authored)==Counter(b['needs']),'Count does not match approved deficit')
    series=source['edition']
    when=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
    created=[]
    held=reviewed_links()
    for n in b['ids']:
        m=lookup[n]
        existing=[r[0] for r in db.execute("SELECT q_id FROM question_bank WHERE stage=? AND subject_key=? AND manual_node_id=? AND review_status NOT IN ('discarded','invalid_incomplete','rejected','invalid_listening') AND trim(stem_text)<>'' AND trim(answer_text)<>'' AND trim(analysis_text)<>''",(m['stage'],m['subject'],n)) if held.get(r[0],{}).get('node')!=n]
        before=len(existing)
        needs=b['needs'][n]
        require(before+needs==3,(n,before,needs,'Deficit changed'))
    for pos,x in enumerate(authored,1):
        n=x['node'];m=lookup[n]
        opts=x.get('options') or []
        typ=x.get('type') or ('选择' if opts else '解答')
        solution=x['steps']
        require(isinstance(solution,list) and len(solution)>=2 and all(len(s.strip())>=6 for s in solution),'Missing explanation steps')
        require(len(x['stem'].strip())>=15 and not re.search('占位|待补|本题暂无|答案见解析|如上所述',x['stem']+x['answer']+''.join(solution)),('Incomplete question',b['id'],pos,n,len(x['stem'].strip())))
        require((len(opts)>=4 and typ in ['选择','多选']) or (not opts and typ in ['填空','解答','写作','作文','实验']),'Mismatched controls')
        require(x['level'] in ['基础','中等','压轴'],'Unknown tier')
        answer=x['answer'].strip()
        if opts:
            require(all(isinstance(o,str) and o.strip() for o in opts),'Empty option')
            require(all(0<=ord(c)-65<len(opts) for c in answer) and (len(answer)>1)==(typ=='多选'),'Invalid key')
        texts=[f'【{name}】'+content.strip() for name,content in zip(['考点','思路','推导','易错'],[x['focus'],x['guide'],'\n'.join(f'{i}. '+step.strip() for i,step in enumerate(solution,1)),x['trap']])]
        require(len(texts)==4 and all(len(t)>8 for t in texts),'Incomplete explanation')
        require(len(x.get('svg',''))>80 or not re.search('如图|图中|如右图|如下图|如左图|如下所示',x['stem']),'Missing diagram for new question')
        label=x.get('edition') or series
        q=dict(q_id='qa_'+n+'_'+fingerprint([n,x['stem']])[:15],stage=m['stage'],subject_key=m['subject'],manual_node_id=n,
               difficulty=x['level'],question_type=typ,stem_text=x['stem'].strip(),
               options_json=dump([chr(i+65)+'. '+v.strip() for i,v in enumerate(opts)]),
               answer_text=answer,analysis_text='\n'.join(texts),diagram_svg=x.get('svg',''),image_url='',
               is_variant=0,source_file_name='原创母题·'+label+'·'+m['title'],review_status='approved',source_label='原创母题·'+label,
               tags=dump(['content_review',b['id'],m['title'],typ,x['level'],label]),created_at=when)
        created.append(q)
    return created

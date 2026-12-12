"""Formulas in linked lesson guides and art explanation caches. Keep source inputs and hashes unchanged."""
from delta import *
def change(x,kind):
    if isinstance(x,dict):return {k:change(v,kind) for k,v in x.items()}
    if isinstance(x,list):return [change(v,kind) for v in x]
    if not isinstance(x,str) or '<svg' in x:return x
    def repair(m):
        tex=m[0]
        if kind=='guide':
            tex=re.sub(r'\\\\(?=[A-Za-z%! ]+)',lambda _:chr(92),tex)
            return tex.replace('＜','<').replace('＞','>')
        return tex.replace(r'{\地}',r'{\text{地}}').replace(r'{\月}',r'{\text{月}}')
    return re.sub(r'(?<!\\)\$\$[\s\S]*?\$\$|(?<!\\)\$[^$\n]+?(?<!\\)\$',repair,x)
def graphics(x):
    if isinstance(x,dict):return sum(graphics(v) for v in x.values())
    if isinstance(x,list):return sum(graphics(v) for v in x)
    if isinstance(x,str) and x.lstrip().startswith('<svg'):return svgcheck(x)
    return 0
def supplement(b,db):
    guide=b['table']=='knowledge_textbook_lesson_guides';f='lesson_json' if guide else 'detail_analysis_json'
    ops=[];gates=[];original=None
    for t in ([b['table']] if guide else ['art_120d_questions','art_120d_explanations']):
        before=localrows(db,t,b['ids'])
        require(len(before)==len(b['ids']),'Missing supplement record')
        edits={};svg=0
        for i,r in before.items():
            if not guide:
                require(len(before)==1 and not r.get('lease_token'),'Active generation')
                require(original is None or original==r[f],'Cache does not match')
                original=r[f]
                if t=='art_120d_questions':
                    require(r['stem'] and r['answer'] and r['analysis'] and json.loads(r['images']),'Missing art source')
                    require(len(json.loads(r['options']))>=4,'Missing art options')
            elif not re.fullmatch(r'kbsection_junior_chem_rj24_9[ab]_\d+_\d+',i):raise ValueError('Unknown guide source')
            src=json.loads(r[f])
            after=change(src,'guide' if guide else 'art')
            require(after!=src,'No scoped repair '+i)
            svg+=graphics(after)
            edits[i]={f:dump(after)}
        op,g=gatebatch('main',t,before,edits)
        g['xml']=svg
        ops.append(op);gates.append(g)
    return ops,gates

def projection(ops):
    # D1 projects the explanation onto the source row. Never update the projected field twice.
    q,e=ops
    require(len(q['after'])==len(e['after'])==1 and list(q['after'])==list(e['after']),'Invalid art projection')
    key=next(iter(q['after']))
    old=q['before'][key]
    require(not e['before'][key]['lease_token'],'Busy')
    ss=e['statement']
    fields=['stem','options','answer','analysis','images','solution_images','detail_analysis_json']
    extra=' AND EXISTS (SELECT 1 FROM art_120d_questions z WHERE z.question_id=d.question_id AND '+' AND '.join('z.'+k+' IS ?' for k in fields)+')'
    s=stmt(ss['sql']+extra,*ss['params'],*(old[k] for k in fields))
    triggers=read(DATA/'evidence/art-projection.json')
    trigger=next(t['sql'] for t in triggers if t['name']=='art_120d_question_details_update')
    require(trigger.count('UPDATE art_120d_questions SET detail_analysis_json')==1 and 'WHERE question_id = NEW.question_id' in trigger,'Unexpected projection')
    db=connect('main','rw')
    try:
        db.execute('BEGIN IMMEDIATE')
        db.execute(trigger.replace('CREATE TRIGGER','CREATE TEMP TRIGGER',1))
        compare(db,s,e['table'],2,e['count'])
        for op in ops:require(localrows(db,op['table'],[key])==op['after'],'Local trigger projection differs')
        compare(db,s,e['table'],0,e['count'])
    finally:
        db.rollback();db.close()
    return s

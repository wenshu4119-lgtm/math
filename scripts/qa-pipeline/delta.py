"""Construct single-statement compare-and-swap content changes. No raw SQL is accepted from editors."""
from project import *
from xml.etree import ElementTree
import re
PRIMARY='question_bank'
HANDOUT='senior_math_handout_questions'
SAFE={PRIMARY:set('stem_text options_json diagram_svg analysis_text answer_text question_type math_study_json en_study_json junior_study_json cn_study_json hist_study_json politics_study_json text_hash semantic_sig'.split()),
      HANDOUT:set('explanation_json grading_json answer_json type'.split()),
      'knowledge_textbook_lesson_guides':{'lesson_json'},
      'art_120d_questions':{'detail_analysis_json'},
      'art_120d_explanations':{'detail_analysis_json'}}
KEY={PRIMARY:'q_id',HANDOUT:'id','knowledge_textbook_lesson_guides':'section_id','art_120d_questions':'question_id','art_120d_explanations':'question_id'}
GUARD={PRIMARY:'stage subject_key manual_node_id question_type stem_text options_json answer_text analysis_text diagram_svg image_url review_status text_hash semantic_sig'.split(), HANDOUT:'run_id document_id ordinal type stem_json options_json answer_json grading_json explanation_json'.split()}
GUARD['art_120d_questions']='stem options answer analysis images solution_images grading_mode subject_key'.split()
GUARD['art_120d_explanations']='source_hash lease_token lease_until generated_at'.split()
GUARD['knowledge_textbook_lesson_guides']='review_status updated_at'.split()
def require(test,why):
    if not test:raise ValueError(why)
def stmt(sql,*params):
    return {'sql':sql,'params':list(params)}
def run(db,s):
    return db.execute(s['sql'],s['params'])
def fingerprint(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def svgcheck(text):
    if not text or not text.strip():return 0
    require(len(text)<300000 and not re.search(r'<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|javascript:|data:text/html|@import',text,re.I),'Unsafe SVG')
    elm=ElementTree.fromstring(text)
    require(elm.tag.split('}')[-1]=='svg','SVG root')
    for x in elm.iter():
        require(x.tag.split('}')[-1].lower() not in ('script','foreignobject','iframe','object','embed','animate','set'),'Unsafe SVG tag')
        for k,v in x.attrib.items():
            a=k.split('}')[-1].lower()
            require(not a.startswith('on') and not(a in ('href','src') and not v.startswith('#')),'External or active SVG')
    return 1
CLIENT=STATE/'observed-graders.json'
def nodegate(kind,rows,added=None,extra=False,pin=None):
    cmd=['node'];env=dict(os.environ)
    if pin:
        env['QA_CLIENT_DIGESTS']=dump(pin)
        cmd+=['--import','./scripts/qa-pipeline/released.mjs']
    res=subprocess.run(cmd+['scripts/qa-pipeline/gate.mjs'],cwd=ROOT,input=dump(dict(kind=kind,rows=rows,added=added or [],extra=extra)).encode(),env=env,stdout=subprocess.PIPE,check=True,timeout=900)
    gate=json.loads(res.stdout)
    require(gate['ok'] and not gate['issues'] and gate['version']=='0.19.1',dump(gate['issues'][:12]))
    if pin:
        require(gate['graders']==pin and gate.get('graderSource'),'Pinned module hook unavailable')
    elif CLIENT.is_file():
        release=read(CLIENT)
        if release!=gate['graders']:
            paired=nodegate(kind,rows,added,extra,pin=release)
            require(gate['stats']==paired['stats'] and gate['rows']==paired['rows'],'Release replay differs in scope')
            gate['dualRun']=dict(graders=paired['graders'],origins=paired['graderSource'],gradeTests=paired['gradeTests'],errors=0)
    return gate
def selectrows(table,keys,runid=None,fields='*'):
    k=KEY[table]
    extra=' AND run_id=?' if table==HANDOUT else ''
    args=[dump(keys)]+([runid] if table==HANDOUT else [])
    return stmt(f'SELECT {fields} FROM {table} WHERE {k} IN (SELECT value FROM json_each(?)){extra} ORDER BY {k}',*args)
def localrows(db,table,keys,runid=None):
    return {r[KEY[table]]:dict(r) for r in run(db,selectrows(table,keys,runid))}
def update(table,before,edits,expected):
    key=KEY[table]
    changes=sorted(set().union(*(set(p) for p in edits.values())))
    require(changes and set(changes)<=SAFE[table],'Outside editable columns')
    guarded=sorted(set(changes)|set(GUARD.get(table,[])))
    # Each before-image only contains the fields needed to detect conflicts. Preserve every other column.
    values=[{'id':i,'old':{c:before[i][c] for c in guarded if c in edits[i] or c in GUARD.get(table,[])},'edit':v} for i,v in edits.items()]
    verify=' AND '.join(f"(json_type(j.value,'$.old.{c}') IS NULL OR q.{c} IS json_extract(j.value,'$.old.{c}'))" for c in guarded)
    setters=','.join(f"{c}=CASE WHEN json_type(a.v,'$.edit.{c}') IS NULL THEN d.{c} ELSE json_extract(a.v,'$.edit.{c}') END" for c in changes)
    runfilter=" AND q.run_id=(SELECT id FROM senior_math_handout_runs WHERE status='published' ORDER BY published_at DESC,id DESC LIMIT 1)" if table==HANDOUT else ''
    sql=f"""WITH accepted AS MATERIALIZED (
      SELECT q.rowid AS rid,j.value AS v FROM json_each(?) AS j CROSS JOIN {table} AS q ON q.{key}=json_extract(j.value,'$.id')
      WHERE {verify}{runfilter})
    UPDATE {table} AS d SET {setters} FROM accepted AS a
    WHERE d.rowid=a.rid AND (SELECT count(*) FROM accepted)={len(values)}
      AND (SELECT count(*) FROM {table})={int(expected)}"""
    return stmt(sql,dump(values))
def insert(rows,expected):
    require(rows and all(re.fullmatch(r'qa_[a-z0-9_]{6,85}',r['q_id']) for r in rows),'Unsafe additive ID')
    cols='q_id stage subject_key manual_node_id difficulty question_type stem_text options_json answer_text analysis_text diagram_svg image_url text_hash semantic_sig is_variant source_file_name review_status source_label tags created_at'.split()
    require(all(set(r)==set(cols) for r in rows),'Insert whitelist mismatch')
    values=','.join(f"json_extract(j.value,'$.{k}')" for k in cols)
    return stmt(f"""WITH proposed AS MATERIALIZED (SELECT value FROM json_each(?)),
    allowed AS MATERIALIZED (SELECT count(*) AS n FROM proposed p WHERE
      EXISTS (SELECT 1 FROM manual_nodes m WHERE m.node_id=json_extract(p.value,'$.manual_node_id')
        AND m.stage=json_extract(p.value,'$.stage') AND m.subject_key=json_extract(p.value,'$.subject_key'))
      AND NOT EXISTS (SELECT 1 FROM question_bank b WHERE b.q_id=json_extract(p.value,'$.q_id') OR b.text_hash=json_extract(p.value,'$.text_hash')))
    INSERT INTO question_bank ({','.join(cols)})
    SELECT {values} FROM proposed j WHERE (SELECT n FROM allowed)={len(rows)} AND (SELECT count(*) FROM question_bank)={int(expected)}""",dump(rows))
def compare(db,s,table,changes,expected,added=0):
    n=db.total_changes
    run(db,s)
    require(db.total_changes-n==changes,(table,'change count',db.total_changes-n,changes))
    require(db.execute('SELECT count(*) FROM '+table).fetchone()[0]==expected+added,'Unexpected count')
def primary_parts(before,edits,runid=None,retain_isolation=False):
    """Keep one ledger batch and one D1 batch. Split oversized image bindings before all checks."""
    require(set(before)==set(edits) and 0<len(before)<=50,'Invalid main patch size')
    groups=[];keys=[]
    # The bound JSON is escaped by both the SQL transport and the provider.
    for k in edits:
        candidate=keys+[k]
        probe=update(PRIMARY,before,{i:edits[i] for i in candidate},0)
        if keys and len(dump(probe['params']).encode())>1630000:
            groups.append(keys);keys=[k]
        else:keys=candidate
    if keys:groups.append(keys)
    ops=[];gates=[]
    for group in groups:
        op,g=gatebatch('main',PRIMARY,{k:before[k] for k in group},{k:edits[k] for k in group},runid,retain_isolation=retain_isolation)
        ops.append(op);gates.append(g)
    require(sum(len(op['after']) for op in ops)==len(before),'Patch split lost records')
    require(len({op['count'] for op in ops})==1,'Local total changed during preparation')
    return ops,gates
def dryrun(kind,ops,runid):
    """Savepoint always rolls back. Trigger and scope checks are repeated immediately before publishing."""
    db=connect(kind,'rw')
    db.execute('BEGIN IMMEDIATE')
    try:
        for op in ops:
            t=op['table'];sql=op['statement'];after=op['after'];before=op['before']
            require(t in SAFE and len(sql['sql'].encode())<95000,'Invalid scope or query size')
            require(len(dump(sql['params']).encode())<1800000,'Reduce batch size')
            count=op['count']
            require(not db.execute("SELECT 1 FROM sqlite_schema WHERE type='trigger' AND tbl_name=?",(t,)).fetchone(),'Unexpected trigger')
            old=localrows(db,t,list(after),runid)
            require(old==before,'Snapshot changed, rebase requested rows')
            compare(db,sql,t,len(after),count,op['added'])
            rows=localrows(db,t,list(after),runid)
            for key,q in after.items():require(all(q[c]==rows[key][c] for c in q),'After-image mismatch '+key)
            compare(db,sql,t,0,count,op['added'])
            if before:
                # Replay a batch with one stale expected value. No other record may move.
                db.execute('ROLLBACK')
                db.execute('BEGIN IMMEDIATE')
                bad=json.loads(sql['params'][0]);k=next(iter(bad[0]['old']));bad[0]['old'][k]='__STALE__'
                compare(db,stmt(sql['sql'],dump(bad)),t,0,count)
    finally:
        db.rollback()
        db.close()
def gatebatch(kind,table,before,edits,runid=None,added=None,retain_isolation=False):
    added=added or []
    db=connect(kind)
    count=db.execute('SELECT count(*) FROM '+table).fetchone()[0]
    require(bool(added)!=bool(edits),'Choose one operation')
    require(set(before)==set(edits),'Missing rows')
    require(len(before)<=900 and len(added)<=50,'Reduce batch')
    changes=0;numsvg=0;numimages=0
    after={r['q_id']:r for r in added} if added else {k:before[k]|v for k,v in edits.items()}
    require(len(after)==max(len(added),len(edits)),'Duplicate keys')
    if table==PRIMARY:
        for i,q in after.items():
            require(q['q_id']==i and not q['q_id'].startswith('manual_'),'Wrong target')
            if retain_isolation:
                require(not added and q['review_status'] in ['invalid_listening','invalid_incomplete'] and q['review_status']==before[i]['review_status'],'Isolated-source status changed '+i)
            else:
                require(q['review_status'] not in ['invalid_listening','invalid_incomplete','rejected','discarded'],'Quarantined '+i)
            require(all(str(q.get(c) or '').strip() for c in ['q_id','stage','subject_key','question_type','difficulty','stem_text','analysis_text','answer_text']),'Required field '+i)
            numsvg+=svgcheck(q.get('diagram_svg'))
            if q.get('image_url'):
                url=q['image_url'];numimages+=1
                require(url==before[i]['image_url'],'Image URL changed')
                if url.startswith('/q_images/'):
                    p=(ROOT/url.lstrip('/')).resolve()
                    require(p.is_relative_to(ROOT/'q_images') and p.is_file() and p.stat().st_size>0,'Image file missing '+i)
            for k in (edits.get(i) or {}):
                if k.endswith('_json'):
                    payload=json.loads(q[k])
                    def checked_inline(v):
                        if isinstance(v,dict):return sum(checked_inline(p) for p in v.values())
                        if isinstance(v,list):return sum(checked_inline(p) for p in v)
                        return svgcheck(v) if isinstance(v,str) and v.lstrip().startswith('<svg') else 0
                    numsvg+=checked_inline(payload)
                    if k=='math_study_json' and isinstance(payload,dict) and payload.get('version')=='2.0-9dim':
                        prior=json.loads(before[i][k])
                        require(prior['primaryNode']==payload['primaryNode'] and prior['subject']==payload['subject'],'Knowledge mapping changed '+i)
                        require(all(any(col.startswith('dim'+str(j)+'_') and value for col,value in payload.items()) for j in range(1,10)),'Incomplete math dimensions '+i)
                        require(all(s['stepTitle'].strip() and s['content'].strip() for s in payload['dim5_standardSolution']['steps']),'Empty solution step '+i)
    aux=table not in [PRIMARY,HANDOUT]
    payload=list(after.values()) if not aux else [{'id':i,'fields':{k:json.loads(v) for k,v in edit.items()}} for i,edit in edits.items()]
    gate=nodegate(kind,payload,list(after) if added else [],extra=aux)
    hashes=gate.pop('hashes')
    if added:
        for q in added:q.update(hashes[q['q_id']])
        s=insert(added,count)
    else:
        for i,change in edits.items():
            if table==PRIMARY and 'stem_text' in change:
                change.update(hashes[i]);after[i].update(hashes[i])
            require(change and all(k in SAFE[table] for k in change) and any(before[i][k]!=v for k,v in change.items()),'Invalid or empty edit '+i)
        s=update(table,before,edits,count)
    gate.update(xml=numsvg,images=numimages,expected=count+len(added),beforeCount=count,edited=len(edits),added=len(added))
    op=dict(table=table,count=count,before=before,after=after,statement=s,added=len(added))
    dryrun(kind,[op],runid)
    gate.update(replayChanges=0,staleGuard=not bool(added))
    return op,gate

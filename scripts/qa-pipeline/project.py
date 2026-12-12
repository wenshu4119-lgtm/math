"""Only course content enters the local review database. No student data is queried."""
from pathlib import Path
import json, os, time, hashlib, sqlite3, sys, subprocess, tempfile, datetime, shutil
ROOT=Path(__file__).resolve().parents[2]
DATA=ROOT/'parsed_output'/'content-quality'
STATE=ROOT/'.backup'/'content-quality'
OUTPUT=ROOT/'outputs'
REPORT='题库与讲义查缺补漏台账'
LEDGER=OUTPUT/(REPORT+'.json')
DBS={'main':'mingshi-planning-db','handouts':'mingshi-senior-math-handouts-db'}
TABLES={'main': 'question_bank manual_nodes knowledge_base knowledge_textbook_books knowledge_textbook_chapters knowledge_textbook_sections knowledge_card_placements knowledge_card_practice_links knowledge_lesson_node_links knowledge_lesson_model_links knowledge_textbook_lesson_guides knowledge_card_state art_100d_items art_120d_questions art_mock_paper_questions art_120d_explanations junior_math_textbook_refs'.split(),
        'handouts': ['senior_math_handout_'+p for p in ['runs','documents','questions','assets']]}
for d in [DATA,STATE,OUTPUT]: d.mkdir(parents=True,exist_ok=True)
def date():
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds')
def dump(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def read(p):
    return json.loads(Path(p).read_text('utf-8-sig'))
def atomic(p,v):
    p=Path(p)
    p.parent.mkdir(parents=True,exist_ok=True)
    tmp=p.with_name(p.name+f'.{os.getpid()}.tmp')
    tmp.write_text(v if isinstance(v,str) else dump(v)+'\n',encoding='utf-8')
    os.replace(tmp,p)
def sha(p):
    with Path(p).open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def connect(kind,mode="ro"):
    db=sqlite3.connect((STATE/(kind+'.sqlite')).as_uri()+'?mode='+mode,uri=True)
    db.row_factory=sqlite3.Row
    return db
def capture(kind,source,receipt=None):
    dest=STATE/(kind+'.sqlite')
    tmp=dest.with_suffix(f'.{os.getpid()}.tmp')
    if tmp.exists(): raise RuntimeError('Partial snapshot exists')
    digest=sha(source)
    if receipt and digest!=receipt['sqlSha256']: raise ValueError('Export changed during extraction')
    with sqlite3.connect(':memory:') as db:
        db.execute("PRAGMA trusted_schema=OFF")
        db.executescript(source.read_text('utf-8-sig'))
        if db.execute("PRAGMA quick_check").fetchall()!=[('ok',)]: raise ValueError('Snapshot integrity')
        db.execute('ATTACH DATABASE ? AS content',(str(tmp),))
        counts={}
        for table in TABLES[kind]:
            if not db.execute("SELECT 1 FROM sqlite_schema WHERE type='table' and name=?",(table,)).fetchone(): raise ValueError('Missing table '+table)
            db.execute(f'CREATE TABLE content."{table}" AS SELECT * FROM main."{table}"')
            counts[table]=db.execute(f'SELECT COUNT(*) FROM content."{table}"').fetchone()[0]
        for table,key in ([('question_bank','q_id'),('manual_nodes','node_id'),('knowledge_base','kb_id')] if kind=='main' else [('senior_math_handout_questions','run_id,id'),('senior_math_handout_assets','run_id,id'),('senior_math_handout_documents','run_id,id')]):
            db.execute(f'CREATE UNIQUE INDEX content."idx_{table}" ON "{table}"({key})')
        db.commit()
        db.execute("DETACH DATABASE content")
    meta=dict(database=DBS[kind],sourceSha256=digest,snapshotSha256=sha(tmp),extracted=date(),counts=counts)
    os.replace(tmp,dest)
    atomic(STATE/(kind+'.json'),meta)
    print(dump(meta),flush=True)
def fresh(kind):
    bin_path=subprocess.check_output(['node','--input-type=module','-e',"import {resolveWranglerBin} from './scripts/lib/wrangler-bin.mjs';console.log(resolveWranglerBin(process.cwd()))"],cwd=ROOT,text=True).strip()
    with tempfile.TemporaryDirectory(prefix='export-',dir=STATE) as stage:
        target=Path(stage)/(DBS[kind]+'.sql')
        # Wrangler may print a temporary download URL. Do not forward provider output.
        subprocess.run(['node',bin_path,'d1','export',DBS[kind],'--remote','--skip-confirmation','--output',str(target)],cwd=ROOT,check=True,env={**os.environ,'WRANGLER_SEND_METRICS':'false','CI':'true'},timeout=1800,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        capture(kind,target)
if __name__=='__main__':
    if len(sys.argv)<2: raise SystemExit('Pass --fresh or the ID of an ongoing dual export')
    names=sys.argv[2:] or list(DBS)
    if sys.argv[1]=='--fresh':
        for kind in names: fresh(kind)
    else:
        import re
        batch=sys.argv[1]
        if not re.fullmatch(r'\d{8}T\d{9}Z',batch): raise ValueError('Invalid export ID')
        log=ROOT/'.backup'/'encrypted'/'backup.log'
        for kind in names:
            src=log.parent/batch/'local-plaintext'/'d1'/(DBS[kind]+'.sql')
            for _ in range(300):
                l=log.read_text('utf-8').split('Starting '+batch)[-1]
                if src.is_file() and DBS[kind]+' SQLite restore verified' in l:
                    capture(kind,src)
                    break
                if 'Starting ' in l or 'failed' in l or not src.parent.exists(): raise RuntimeError('Export unavailable. Use --fresh.')
                time.sleep(4)
            else: raise TimeoutError('No verified SQL export')

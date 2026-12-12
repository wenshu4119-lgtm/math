"""One writer, recoverable readback and serialized backup checkpoints. No scheduler installed."""
from project import *
from ledger import save,claim,lock
from runner import prepare,publish,current,require
from checkpoint import invoke
import argparse
def ready(b):
    if b.get('mode')=='canonical' or 'table' in b:return True
    if b['wave']==3:return (DATA/(b['id']+'.json')).exists()
    if b['wave']==4:return (DATA/(b['id']+'.json')).exists()
    return (DATA/(b['id']+'.py')).is_file()
def execute_one(code):
    for attempt in range(4):
        try:
            with lock():
                p=read(LEDGER)
                current_items=[b for b in p['batches'] if b['status'] in ('verifying','claimed','validated')]
                if current_items:
                    b=current(p);require(not code or b['id']==code,'Another writer holds batch '+b['id'])
                else:
                    chosen=next((b for b in p['batches'] if b['status']=='pending' and (not code or b['id']==code) and ready(b)),None)
                    if not chosen:return None
                    b=claim(p,chosen['id'])
                require(ready(b),'No reviewed content for the active batch')
                if b['status']=='claimed':prepare(p,b)
                publish(p,b)
                return p['summary']['batches']['done']
        except (ValueError,subprocess.CalledProcessError,subprocess.TimeoutExpired,OSError) as exc:
            if isinstance(exc,ValueError) and not str(exc).startswith(('Unconfirmed transport','Production client acceptance incomplete','Unexpected affected count')):raise
            if attempt==3: raise
            print('Retry from remote state',type(exc).__name__,flush=True)
            time.sleep([6,16,30][attempt])
def loop(spec):
    # When a provider takes longer than the following five micro-batches, one new
    # checkpoint can be queued. The next database export must include this checkpoint.
    for code in spec:
        n=execute_one(code)
        if n is None:break
        if n%5==0:
            invoke(n,intermediate=True)
    print('Cycle complete',date(),flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('batches',nargs='*')
    parser.add_argument('--limit',type=int,default=300)
    args=parser.parse_args()
    loop(args.batches or [None]*args.limit)

"""Read-only validation of published handout R2 ranges. Only official project CLI GETs."""
from project import *
from collections import defaultdict,Counter
from delta import require,fingerprint
import re,struct,io,binascii
from functools import lru_cache
cache=STATE/'media-audit'
def catalogue():
    p=read(LEDGER);db=connect('handouts')
    grouped=defaultdict(list)
    for row in db.execute('SELECT * FROM senior_math_handout_assets WHERE run_id=? ORDER BY object_key,byte_offset',(p['run'],)):
        key=row['object_key']
        require(bool(re.fullmatch(r'[a-zA-Z0-9_.-]+(?:/[a-zA-Z0-9_.-]+)*/pack-\d+\.bin',key)) and '..' not in key,'Unexpected private key pattern')
        grouped[key].append(dict(row))
    require(sum(map(len,grouped.values()))==p['assets']['mappings'],'Unmatched R2 row count')
    return grouped
def pack_name(key):
    return cache/(hashlib.sha256(key.encode()).hexdigest()+'.private')
def download(key,size):
    dest=pack_name(key);cache.mkdir(exist_ok=True)
    if dest.exists() and dest.stat().st_size==size:return dest
    bucket='mingshi-senior-math-handouts-private'
    config=(ROOT/'wrangler.jsonc').read_text('utf8')
    require(re.search(r'"binding"\s*:\s*"SENIOR_MATH_HANDOUT_ASSETS"\s*,\s*"bucket_name"\s*:\s*"'+bucket+'"',config),'Wrong R2 binding')
    js="import {resolveWranglerBin} from './scripts/lib/wrangler-bin.mjs';process.stdout.write(resolveWranglerBin(process.cwd()))"
    cli=subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT).decode().strip()
    partial=dest.with_suffix('.temp-'+str(os.getpid()))
    for j in range(3):
        try:
            r=subprocess.run(['node',cli,'r2','object','get',bucket+'/'+key,'--remote','--file',str(partial)],cwd=ROOT,capture_output=True,timeout=240,env={**os.environ,'CI':'true','WRANGLER_SEND_METRICS':'false','NO_COLOR':'1'},creationflags=subprocess.CREATE_NO_WINDOW)
            if r.returncode==0 and partial.is_file() and partial.stat().st_size==size:
                os.replace(partial,dest);return dest
            reasons=re.findall(r'not found|access denied|unauthorized|forbidden|unknown argument|fetch failed|status \d{3}|timed out|code:\s*\d+',r.stderr.decode('utf8','replace'),re.I)
            print('R2 receipt not valid',r.returncode,partial.stat().st_size if partial.exists() else None,size,reasons[:3],flush=True)
        except subprocess.TimeoutExpired:print('R2 read timed out',flush=True)
        finally:
            if partial.is_file() and partial.parent==cache:partial.unlink()
    raise ValueError('No valid R2 receipt')
def verify(limit=0):
    from PIL import Image
    grouped=catalogue();verified=[];errors=[];media=Counter();padding=[];decoded=0;crc=0
    for n,(key,rows) in enumerate(grouped.items(),1):
        if limit and n>limit:break
        size=max(r['byte_offset']+r['byte_length'] for r in rows)
        data=download(key,size).read_bytes()
        tail=0
        for r in rows:
            start=r['byte_offset'];end=start+r['byte_length']
            chunk=data[start:end]
            dtype='image/png' if chunk.startswith(b'\x89PNG\r\n\x1a\n') else 'image/jpeg' if chunk.startswith(b'\xff\xd8') and chunk.endswith(b'\xff\xd9') else 'other'
            if dtype=='image/png':
                p=8;finish=False
                while p+12<=len(chunk):
                    length=int.from_bytes(chunk[p:p+4],'big')
                    if p+length+12>len(chunk):break
                    name=chunk[p+4:p+8]
                    if binascii.crc32(chunk[p+4:p+8+length])!=int.from_bytes(chunk[p+8+length:p+12+length],'big'):
                        errors.append([r['id'],'png-crc']);break
                    crc+=1;p+=length+12
                    if name==b'IEND' and length==0:finish=True;break
                if not finish or any(chunk[p:]):errors.append([r['id'],'png-end'])
                elif len(chunk)!=p:padding.append({'id':r['id'],'zeroBytes':len(chunk)-p})
            try:
                with Image.open(io.BytesIO(chunk)) as img:
                    img.load()
                    if img.width*img.height<1 or Image.MIME[img.format]!=r['mime_type']:raise ValueError()
                    decoded+=1
            except Exception:errors.append([r['id'],'decode'])
            if start<tail or end>size or len(chunk)!=r['byte_length']:errors.append([r['id'],'range'])
            if dtype!=r['mime_type']:errors.append([r['id'],'format'])
            if r['id']!='asset-'+hashlib.sha256(chunk).hexdigest():errors.append([r['id'],'digest'])
            media[dtype]+=1;tail=end
        verified.append(dict(pack=n,bytes=size,items=len(rows),sha256=hashlib.sha256(data).hexdigest(),at=date()))
        print('read',n,len(rows),size,'errors',len(errors),flush=True)
        if limit and errors:print(Counter(x[1]for x in errors))
    if not limit:
        receipt={'verified':date(),'packs':verified,'count':sum(media.values()),'bytes':sum(x['bytes'] for x in verified),'mime':media,'errors':errors,'catalogueSha256':fingerprint([v for rows in grouped.values() for v in rows])}
        receipt.update(zeroPadding=padding,decoded=decoded,pngChunks=crc)
        atomic(DATA/'r2-content-receipt.json',receipt)
        print('decoded',decoded,'crc',crc,'padding',len(padding),'errors',len(errors))
    return errors
@lru_cache(maxsize=1)
def reviewed_run():return read(LEDGER)['run']
def media(asset):
    r=connect('handouts').execute('SELECT * FROM senior_math_handout_assets WHERE id=? AND run_id=?',(asset,reviewed_run())).fetchone()
    require(r is not None,'Unmapped image')
    with pack_name(r['object_key']).open('rb') as f:
        f.seek(r['byte_offset']);part=f.read(r['byte_length'])
    require('asset-'+hashlib.sha256(part).hexdigest()==asset,'Image digest mismatch')
    return part
if __name__=='__main__':
    bad=verify(int(sys.argv[1]) if len(sys.argv)>1 else 0)
    if bad:raise SystemExit(1)

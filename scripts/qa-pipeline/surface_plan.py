"""Persist the extra read-only display pass and group the verified cleanup changes."""
from ledger import *
from delta import require
def install():
    p=read(LEDGER)
    require(not any(b['id']=='S001' for b in p['batches']),'Display wave already registered')
    require(not any(b['status'] in ('claimed','verifying','validated') for b in p['batches']),'Finish the previous write before planning')
    jobs=read(STATE/'display-delta71.json')
    available=sorted([i for i in jobs if i['id'] not in p['quarantine']],key=lambda i:(-i['fail'],i['id']))
    held=[i for i in jobs if i['id'] in p['quarantine']]
    first=read(STATE/'surface.json')
    confirm=read(STATE/'surface-release.json')
    require(first['found']==confirm['found'] and first['count']==p['summary']['mainRows'],'Unexpected release control differences')
    require(not {i['id'] for i in jobs}&{x['id'] for x in p['openItems']},'Manual hold')
    p['displayBaseline']=dict(scan=first,runBeforeBatch=72,deltas=jobs)
    atomic(DATA/'evidence'/'display-baseline.json',p['displayBaseline'])
    order=next(j for j,b in enumerate(p['batches']) if b['id']=='G010')
    schedule=[]
    for source,size,isolated in [(available,42,False),(held,40,True)]:
        for group in parts(source,size):
            code='S%03d'%(len(schedule)+1)
            schedule.append(item(code,2,'页面公式与填空线分隔'+('（保留隔离）' if isolated else ''),[z['id'] for z in group],mode='restore-isolated' if isolated else 'display-blanks',strictPublic=True))
    p['batches'][order:order]=schedule
    p['reviews'].append(dict(id='S 初检',note='第 71 批后对题库练习页的实际文本清理再扫描。214 题在公式与填空线相邻时出现自动改写，其中 22 题会报渲染错误。另保留截断、补图、空位顺序等扩展问题明细。历史数据中的无错改写与实际报错分开统计。'))
    save(p)
    for b in schedule:print(b['id'],len(b['ids']))
    return p
if __name__=='__main__':
    with lock():
        p=install()
        claim(p,'S001')

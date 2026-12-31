const script=document.querySelector('script[data-destination]')
const to=script?.dataset.destination
if(location.pathname==='/student'&&['math','english'].includes(to)){
 const entry=document.createElement('a')
 entry.dataset.ledgerDirect='true'
 entry.textContent='进入提分账本 →'
 entry.href='/student/'+to+'-ledger'
 entry.style.cssText='display:block;position:relative;width:max-content;max-width:90%;margin:10px 4% 10px auto;padding:10px 16px;border-radius:11px;background:#137564;color:white;font:600 15px/1.5 system-ui;text-decoration:none'
 const old=document.querySelector('[data-cockpit-entry]')
 if(old)old.before(entry)
 else document.body.prepend(entry)
}

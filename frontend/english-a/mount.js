import {addEnglishEntry} from './entry.js?v=ea1'
const update=()=>{
 const node=document.querySelector('#enCockpitRoot,.en-cockpit')
 if(node){addEnglishEntry(node,true);return}
 const anchor=document.querySelector('[data-hub-subject="en"]')?.parentElement||document.querySelector('.wrap.mast')?.lastElementChild
 if(anchor)addEnglishEntry(anchor,true)
}
new MutationObserver(update).observe(document.body,{childList:true,subtree:true})
update()

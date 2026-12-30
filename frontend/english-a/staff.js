const endpoint='/api/v1/english-ledger/access',people=document.querySelector('#people'),message=document.querySelector('#message'),dialog=document.querySelector('#confirm')
const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el}
let busy=false
async function load(note=''){
 const res=await fetch(endpoint,{cache:'no-store'}),data=await res.json()
 people.replaceChildren()
 if(!res.ok){message.textContent=data.message;return}
 message.textContent=note||(data.items.length?'按学生逐人查看。':'暂无已选英语的学生。')
 for(const row of data.items){
  const block=make('section','');block.className='task'
  const head=make('div','');head.className='between'
  head.append(make('h3',row.name),make('small',row.sid))
  if(!data.admin||row.on&&row.desk){
   const link=make('a','只读预览 →');link.className='btn soft';link.href='/student/english-ledger?sid='+encodeURIComponent(row.sid);head.append(link)
  }
  block.append(head)
  const add=(who,role)=>{
   const line=make('div','');line.className='between task'
   const name=role==='student'?'学生 '+row.name:'英语老师 '+who.name
   const title=who.on?'撤回授权':'开通新版英语',button=make('button',title)
   button.className=who.on?'gold':'primary'
   button.disabled=!who.on&&(!row.desk||role==='teacher'&&!row.on)
   button.dataset.role=role
   line.append(make('span',name+' · '+(who.on?'已开通':'未开通')),button)
   button.onclick=()=>{
    if(busy)return
    const action={sid:row.sid,role,accountId:who.id,allow:!who.on,expected:who.version,nonce:crypto.randomUUID()}
    document.querySelector('#summary').textContent=row.name+' / '+name+' · '+title+(role==='student'&&who.on?'。该学生的老师也将失去访问权限。':'')
    dialog.returnValue=''
    dialog.onclose=async()=>{
     if(dialog.returnValue!=='yes'||busy)return
     busy=true;button.disabled=true
     try{
      const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)})
      const receipt=await r.json()
      await load(r.ok?'授权已更新 · 回执 '+receipt.seq:receipt.message)
     }catch{message.textContent='结果未确认，请刷新核对。'}finally{busy=false}
    }
    dialog.showModal()
   }
   block.append(line)
  }
  if(data.admin){
   if(!row.desk)block.append(make('small','请先在原管理端确认该学生的个人驾驶舱开关。'))
   add(row,'student')
   if(row.teacher)add(row.teacher,'teacher')
   else block.append(make('small',row.ambiguous?'英语授课关系不唯一，暂不开放教师访问。':'暂无英语老师，仅管理员可预览。'))
  }
  people.append(block)
 }
}
load().catch(()=>message.textContent='读取失败，请稍后刷新。')

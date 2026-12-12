/** Only GET requests. Check production renderer + grader bytes against those actually exercised.
 * Do not create practice sessions, submissions, trials, or student state. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {check} from './math-check.mjs';
const {samples,graders,katexDigest,kind,verifyAll}=JSON.parse(fs.readFileSync(0,'utf8'));
const origin='https://mrxu.uk';
const result={static:[],samples:[],kind,mode:'D1 API + public GET + digest-matched offline grader',studentWrites:0};
async function get(p){
 if(!p.startsWith('/')||p.startsWith('//'))throw Error('Invalid path');
 for(let i=0;i<3;i++){
  try{const res=await fetch(origin+p,{signal:AbortSignal.timeout(42000),redirect:'manual',headers:{'User-Agent':'mrxu-content-qa/1.0','Cache-Control':'no-cache'}});
    const buffer=await res.arrayBuffer();
    if(res.status<500&&res.status!==429||i===2)return {status:res.status,arrayBuffer:async()=>buffer,json:async()=>JSON.parse(Buffer.from(buffer).toString('utf8'))};
  }catch{if(i===2)throw Error('Site read failed')}
  await new Promise(r=>setTimeout(r,1000*(i+1)));
 }
}
for(const [file,digest] of Object.entries({'public/vendor/katex-0.19.1/katex.min.js':katexDigest,...graders})){
  const response=await get('/'+file);
  const sha=createHash('sha256').update(new Uint8Array(await response.arrayBuffer())).digest('hex');
  result.static.push({file,status:response.status,equal:sha===digest,sha});
}
if(kind==='main'){
  const publicRows=samples.filter(s=>s.q_id&&['approved','verified'].includes(s.review_status));
  const allPassage=publicRows.length>0&&publicRows.every(s=>s.subject_key==='en'&&s.stem_text?.includes('【整篇作答】'));
  if(samples[0]?.section_id){
    const res=await get('/api/v1/knowledge/catalog?stage=junior&subjectKey=chem');
    const data=await res.json().catch(()=>({}));
    result.directory={status:res.status,linked:samples.filter(s=>JSON.stringify(data).includes(s.section_id)).length};
    if(res.status!==200)throw Error('Catalogue unavailable HTTP '+res.status);
  }
  for(const q of publicRows.slice(0,allPassage||verifyAll?publicRows.length:6)){
    const params=new URLSearchParams({qId:q.q_id,stage:q.stage,subjectKey:q.subject_key,nodeId:q.manual_node_id,questionIds:q.q_id});
    const res=await get('/api/qbank/question?'+params);
    const data=await res.json().catch(()=>({})),row=data.question;
    const entry={id:q.q_id,status:res.status};
    if(row){
      entry.match=row.qId===q.q_id&&row.subjectKey===q.subject_key&&!!row.stem?.trim();
      entry.exactStem=row.stem===q.stem_text;
      entry.privateHidden=!row.answer&&!row.analysis&&!(row.options||[]).some(v=>/^\s*\d{1,2}[.．]\s*[A-G](?=\s|$)/u.test(String(v)));
      if(allPassage||verifyAll){
        entry.controlOK=row.questionType===q.question_type&&(!allPassage||((row.options?.length??0)===0&&row.isObjective!==false));
        const {hydrateBankQuestionFull}=await import('../../art-light-table.mjs');
        entry.displayStem=row.stem===hydrateBankQuestionFull(q).stem;
      }
      const c=check({stem:row.stem,options:row.options});
      entry.renderErrors=c.failures.length;
    }
    result.samples.push(entry);
    if(!allPassage&&!verifyAll&&result.samples.filter(x=>x.match&&x.privateHidden&&x.renderErrors===0).length===2)break;
  }
  if(allPassage||verifyAll)result.fullPassage=result.samples.length===publicRows.length&&result.samples.every(x=>x.status===200&&x.match&&x.privateHidden&&x.controlOK&&x.displayStem&&x.renderErrors===0);
  result.publicCount=publicRows.length;
}else if(kind==='handouts'){
  const res=await get('/api/admin/senior-math-jingjiang/access');
  result.authBoundary=res.status;
}
result.ok=result.fullPassage!==false&&result.static.every(x=>x.equal&&x.status===200)&&!result.samples.some(x=>x.renderErrors>0||x.privateHidden===false)&&(!result.publicCount||result.samples.some(x=>x.match&&x.renderErrors===0&&x.privateHidden))&&(!result.authBoundary||[401,403].includes(result.authBoundary));
console.log(JSON.stringify(result));

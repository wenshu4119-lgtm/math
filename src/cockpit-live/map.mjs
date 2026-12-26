import {command,commitOnce,previous,fingerprint} from '../cockpit-phase1/d1.mjs';
import {check,text} from '../cockpit-phase2/base.mjs';
import {subjects} from '../cockpit-phase1/scope.mjs';

// Curriculum layout only. There are no student ids, scores, or simulated lights here.
export const mathLayout=[
  ['集合',1],['复数',1],['向量',1],['函数',1],['三角函数',1],['数列',1],['立体几何',2],['导数',3],
  ['概率统计',1],['三角恒等',2],['圆锥曲线',3],['不等式',1],['计数原理',1],['函数',2],
  ['解三角形',1,6,'基础'],['解三角形',2,7,'求值'],['概率统计',1,6,'分布列'],['概率统计',2,9,'期望决策'],
  ['立体几何',1,5,'线面证明'],['立体几何',2,5,'空间角'],['立体几何',3,5,'动点探究'],
  ['圆锥曲线',1,5,'求方程'],['圆锥曲线',2,5,'弦长'],['圆锥曲线',3,7,'定值证明'],
  ['新定义',1,4,'入门'],['新定义',2,6,'推理'],['新定义',3,7,'综合']
].map(([topic,tier,weight,skill],i)=>{
  const n=i<14?i+1:i<16?15:i<18?16:i<21?17:i<24?18:19;
  const part=n<=14?0:i-[14,16,18,21,24][n-15]+1;
  return {slot_id:part?n+'('+part+')':String(n),question_no:n,part,subject:'math',paper:'math-v1',
    section:n<=8?'single':n<=11?'multi':n<=14?'fill':'written',topic,skill:skill??topic,
    tier,points:weight??(n>=9&&n<=11?6:5)};
});

export async function publishSlots(c,req) {
  c.allow('admin');
  const key=req.headers.get('idempotency-key');
  check(text(key)&&key.length<128&&!key.startsWith('lesson-start:'),428,'PRECONDITION_REQUIRED');
  check(req.headers.get('origin')===new URL(req.url).origin && req.headers.get('sec-fetch-site')!=='cross-site',403,'ORIGIN_DENIED');
  const b=await req.json().catch(()=>null);
  check(b?.confirmed===true&&subjects.includes(b.subject),400,'INVALID_INPUT');
  const sig=await fingerprint(['slots',b]),prior=await previous(c,c.id,key,sig);
  if(prior)return prior.data;
  const {subject,topic,number,points,tier}=b;
  if(subject!=='math')check(text(topic)&&topic.length<=24&&Number.isInteger(number)&&number>0&&
    Number.isInteger(points)&&points>=1&&points<=150&&[1,2,3].includes(tier),422,'INVALID_SLOT');
  const rows=subject==='math'?mathLayout:[{slot_id:subject+'-'+number,question_no:number,part:0,subject,
    paper:subject+'-v1',section:'other',topic,skill:topic,tier,points}];
  check(!await c.one("SELECT 1 FROM cockpit_slot WHERE paper=? AND (?='math' OR question_no=?)",rows[0].paper,subject,number??0),409,'SLOT_EXISTS');
  c.queue(`INSERT INTO cockpit_slot(slot_id,paper,subject,question_no,part,section,topic,skill,tier,points,nodes_json)
    SELECT value->>'$.slot_id',value->>'$.paper',value->>'$.subject',value->>'$.question_no',value->>'$.part',
    value->>'$.section',value->>'$.topic',value->>'$.skill',value->>'$.tier',value->>'$.points','[]' FROM json_each(?)`,
    JSON.stringify(rows));
  c.assertSQL('changes()=?',rows.length);
  const saved={data:{published:rows.length}};
  command(c,c.id,key,'slots',sig,subject,1,saved,c.now);
  return (await commitOnce(c,c.id,key,sig,saved)).data;
}

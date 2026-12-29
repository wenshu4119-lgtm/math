import {courseFeeds} from '../personal-course.mjs';
import {subjectDay} from './subject-day.mjs';
import {buildHisGeoValueEngine} from './his-geo-value-engine.mjs';
import {loadValuePlans} from './value-pol-chn.mjs';
import {cookieSession} from '../unified-account-api.mjs';
import {getMembershipAccess,membershipAllows} from '../membership-api.mjs';
import {isMainSiteHost} from '../site-shell.mjs';
import {enabledROI} from './roi.mjs';
import {defaultTodayShanghaiIso} from '../../art-sprint-engine.mjs';

export const SIX_PATH='/api/v1/cockpit/six-subjects';
const maximum=Object.freeze({math:15000,en:15000,hist:10000,geo:10000,politics:10000,cn:15000});
const subjects=Object.keys(maximum);
const bases=new Set(['raw','assigned','estimated_assigned','unknown']);
const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};
const response=(status,error,message)=>Response.json({error,message},{status,headers});
const deny=()=>response(403,'scope_denied','请使用有本科目权限的试点学生账号。');
const invalid=()=>response(422,'invalid_score','请核对科目、日期、分数及计分口径。');
const validCent=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
export function fromPoints(value,max){
  if(value===null || value===undefined)return null;
  if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>max/100)return null;
  const n=Math.round(value*100);
  return n/100===value && validCent(n,max)?n:null;
}

// Reject extra keys (including identity, grades and flags). Reports are never effective grades.
export function validReport(b,today){
  if(!b||typeof b!=='object'||Array.isArray(b))return false;
  const fields=['subject','exam_day','title','total_score_c','max_score_c','score_basis'];
  if(Object.keys(b).length!==fields.length||!fields.every(k=>Object.hasOwn(b,k)))return false;
  if(!subjects.includes(b.subject)||!bases.has(b.score_basis)||b.score_basis!=='raw')return false;
  if(!Number.isSafeInteger(b.max_score_c)||b.max_score_c<1||b.max_score_c>maximum[b.subject]||
      !validCent(b.total_score_c,b.max_score_c))return false;
  return typeof b.title==='string' && b.title.trim().length>0 && b.title.length<=64 &&
    typeof b.exam_day==='string' && /^20\d\d-\d\d-\d\d$/.test(b.exam_day) && b.exam_day<=today &&
    Number.isFinite(Date.parse(b.exam_day)) && new Date(b.exam_day).toISOString().slice(0,10)===b.exam_day;
}

export async function scope(req,env,url){
  if(!isMainSiteHost(url))return null;
  const actor=await cookieSession(req,env.DB,{readOnly:true});
  if(!actor)return false;
  const sid=actor.studentId;
  if(actor.role!=='student'||!actor.sessionAccount||actor.shared||actor.trial||!actor.accountId||!sid||sid==='*')return null;
  // A wildcard cannot enable this surface, even if a historical rollout exists.
  const rows=(await env.DB.prepare(`SELECT DISTINCT c.subject FROM users u
    JOIN cp_rollout r ON r.student_id=u.student_id AND r.desk=1
    JOIN cp_subject c ON c.student_id=u.student_id
    WHERE u.id=? AND u.student_id=? AND u.role='student' AND u.status='active'`).bind(actor.accountId,sid).all()).results;
  if(!rows.length || !await enabledROI(env.DB,sid))return null;
  const access=await getMembershipAccess(env.DB,actor);
  const allowed=subjects.filter(k=>rows.some(r=>r.subject===k)&&access.premium&&membershipAllows(access,'art',k));
  if(!allowed.length)return null;
  return {sid,allowed,canReport:k=>allowed.includes(k)&&membershipAllows(access,'art',k,{fullSprint:true})};
}

// Keep the existing gateway authoritative, including exam hand-offs, special views and redirects.
export async function pilotShell(req,env,url,view){
  if(req.method!=='GET'||view.status!==200||url.searchParams.has('special')||
    !view.headers.get('content-type')?.includes('text/html'))return view;
  let eligible;
  try {eligible=await scope(req,env,url)} catch {return view}
  if(!eligible)return view;
  const source=await view.text();
  const html=!source.includes('<meta name="five-desk" content="enabled">')?source:source
    .replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/KaTeX\/[\d.]+\/katex.min.css/g,'/public/vendor/katex-0.19.1/katex.min.css')
    .replace(/\/frontend\/components\/site-math\.js(?:\?v=[\w-]+)?/g,'/frontend/components/six-math.js')
    .replace('</head>','<meta name="six-subjects" content="enabled"><link rel="stylesheet" href="/frontend/styles/six-desk.css"></head>');
  const h=new Headers(view.headers);
  for(const name of ['content-length','content-encoding','etag','last-modified'])h.delete(name);
  h.set('Cache-Control','private, no-store');
  return new Response(html,{headers:h});
}

export async function handleSix(req,env,url,{readJsonBody,handleApiV1,ctx}){
  try{
    const grant=await scope(req,env,url);
    if(grant===false)return response(401,'login_required','请先登录。');
    if(!grant||req.headers.get('sec-fetch-site')==='cross-site')return deny();
    const {sid,allowed,canReport}=grant;
    if([...url.searchParams.keys()].some(k=>k!=='subject')||url.searchParams.getAll('subject').length>1)return deny();
    const one=url.searchParams.get('subject');
    if(one!==null&&!allowed.includes(one))return deny();
    const today=defaultTodayShanghaiIso();
    const profiles=async()=> (await env.DB.prepare('SELECT profile_id FROM art_student_profiles WHERE student_id=? AND is_demo=0 LIMIT 2').bind(sid).all()).results;
    if(req.method==='POST'){
      if(req.headers.get('origin')!==url.origin||one!==null)return deny();
      if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return invalid();
      const b=await readJsonBody(req,4096);
      if(!validReport(b,today))return invalid();
      if(!canReport(b.subject))return deny();
      const rows=await profiles();
      if(rows.length!==1)return response(409,'profile_required','请先确认唯一的冲刺档案。');
      // Only the original pending-only B03 handler may persist this self-report.
      const target=new URL('/api/v1/art-sprint/mocks/external-record',url);
      const forward=new Request(target,{method:'POST',headers:{'Content-Type':'application/json',
        Cookie:req.headers.get('cookie'),Origin:url.origin},body:JSON.stringify({
          profileId:rows[0].profile_id,examTitle:b.title.trim(),examDate:b.exam_day,notes:'学生自报原始分，待人工复核',
          subjectScores:{[b.subject]:{score:b.total_score_c/100,maxScore:b.max_score_c/100}}
        })});
      const result=await handleApiV1(forward,env,target,ctx);
      const unconfirmed=()=>response(result.status>=400?result.status:503,'pending_not_confirmed','登记未确认，请核对权限、日期和重复记录。');
      if(result.status!==202)return unconfirmed();
      const data=await result.json().catch(()=>null);
      if(!data||data.ok!==true||data.pendingReview!==true||
        typeof data.receipt!=='string'||!data.receipt.trim()||typeof data.duplicate!=='boolean'||
        typeof data.message!=='string'||!data.message.trim())return unconfirmed();
      const {ok,pendingReview,duplicate,receipt,message}=data;
      return Response.json({ok,pendingReview,duplicate,receipt,message},{status:202,headers});
    }
    if(req.method!=='GET')return response(405,'method_not_allowed','仅支持读取和登记。');
    const keys=one?[one]:allowed;
    const [plans,profile,study,wrong,advice,readDay,feeds]=await Promise.all([
      env.DB.prepare(`SELECT subject,target_score,exam_date,daily_minutes,
        CASE WHEN json_valid(plan_json) THEN json_extract(plan_json,'$.nextExamTarget') END next_score FROM user_subject_plans WHERE user_id=? AND subject IN (SELECT value FROM json_each(?))
        ORDER BY updated_at DESC,revision DESC,plan_id DESC`).bind(sid,JSON.stringify(keys)).all(),
      profiles(),
      env.DB.prepare(`SELECT subject_key subject,course,count(DISTINCT item_id) n FROM art_study_marks
        WHERE student_id=? AND subject_key IN (SELECT value FROM json_each(?)) AND course IN ('100d','120d')
        GROUP BY subject_key,course`).bind(sid,JSON.stringify(keys)).all(),
      env.DB.prepare(`SELECT subject,source,kind,last_on FROM (
          SELECT subject,source,kind,last_on,row_number() OVER(PARTITION BY subject ORDER BY last_on DESC,id DESC) AS pos
          FROM art_mistakes WHERE student_id=? AND subject IN (SELECT value FROM json_each(?))
        ) WHERE pos<=8 ORDER BY subject,pos`).bind(sid,JSON.stringify(keys)).all(),
      loadValuePlans(env.DB,sid,keys,today),subjectDay(env.DB,sid,keys,today),courseFeeds(env.DB,sid,keys,today)
    ]);
    const rows=keys.map(subject=>{
      const max=maximum[subject];
      const count=course=>study.results.find(m=>m.subject===subject&&m.course===course)?.n??0;
      const plan=plans.results.find(p=>p.subject===subject);
      const target_c=fromPoints(plan?.target_score,max);
      const cards=count('100d');
      const practice=count('120d');
      const mistakes=wrong.results.filter(w=>w.subject===subject).slice(0,8).map(w=>({source:w.source,kind:w.kind,day:w.last_on}));
      const base={subject,max_score_c:max,score_basis:['geo','politics'].includes(subject)?'unknown':'raw',
        target_c,nextExamTarget:fromPoints(plan?.next_score,max)===null?null:plan.next_score,...readDay(subject,max,plan),assigned_score_c:null,report:profile.length===1&&canReport(subject),
        cards,practice,mistakes,course:feeds[subject]||{}};
      if(subject==='hist'||subject==='geo'){
        base.value_engine=buildHisGeoValueEngine(subject,{target_c,cards,practice,mistakes});
      }
      if(advice[subject])base.value_plan=advice[subject];
      return base;
    });
    return Response.json({day:today,rows},{headers});
  }catch(err){
    if(err instanceof SyntaxError||err.status===400)return invalid();
    if(err.status===413)return response(413,'too_large','输入过长。');
    return response(503,'unavailable','暂时无法确认学科资料，请稍后重试。');
  }
}

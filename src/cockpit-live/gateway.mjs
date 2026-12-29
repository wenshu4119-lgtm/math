import {roiApi,enabledROI} from './roi.mjs';
import {sprintApi} from './sprint.mjs';
import {mathRule,cardVolume} from './math-slot-map.mjs';
import {mathStock} from './math-catalog.mjs';
import {saveEstimates,placement} from './estimates.mjs';
import {fiveApi,fiveDesk} from './five-steps.mjs';
import {targetApi,adminPreview} from '../target-plan.mjs';
import {activate,accessNotice,signInRoute} from './activation.mjs';
import {teachingIndex} from './teaching.mjs';
import {cookieSession,guardUnifiedApi,guardWorkspace} from '../unified-account-api.mjs';
import {createPhase3} from '../cockpit-phase3/worker.mjs';
import {isMainSiteHost,workspaceHome} from '../site-shell.mjs';
import {liveCatalog,choices} from './evidence.mjs';
import {context} from '../cockpit-phase2/base.mjs';
import {session,planner,command,fingerprint} from '../cockpit-phase1/d1.mjs';
import {submit} from '../cockpit-phase2/grading.mjs';
import {shanghaiDay} from '../cockpit-phase1/config.mjs';
import {lessons,lookup} from '../cockpit-phase3/lessons.mjs';
import {hasWeekly} from './weekly-source.mjs';
import {capacity,dayScope} from '../cockpit-phase2/schedule.mjs';
import {publishSlots} from './map.mjs';
import {manual} from './manual.mjs';

const prefix='/api/v1/cockpit/';
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(data,status=200)=>Response.json(data,{status,headers:privateHeaders});
const deny=(status=403)=>json({error:{code:status===401?'AUTH_REQUIRED':'SCOPE_DENIED'}},status);
const back=role=>new Response(null,{status:302,headers:{...privateHeaders,Location:'/'+role}});
const titles={admin:'总控指挥舱',teacher:'督导指挥舱',student:'今日学习计划'};

// Run only after the original service has durably accepted an attempt. Never
// change its response or interpret a failed projection as a failed quiz.
export async function syncReceipts(req,env,source) {
  const db=session(env.DB);
  const actor=await cookieSession(req,db,{readOnly:true});
  if(actor?.role!=='student'||!await access(db,actor))return;
  const now=Date.now(),today=shanghaiDay(now);
  const {results}=await db.prepare(`SELECT v.task_id id FROM cockpit_v_daily v JOIN cockpit_task t USING(task_id)
    WHERE v.student_id=? AND v.day=? AND v.track='system' AND v.source=? AND t.material_id IS NULL
      AND v.first_at IS NULL ORDER BY v.due_at`).bind(actor.studentId,today,source).all();
  for(const {id} of results) {
    try {
      const tx=await planner(db);
      const c=await context(tx,actor,{today,configVersion:0},Math.floor(now/1000),liveCatalog);
      const data=await submit(c,id,{round:1,useEvidence:true});
      command(tx,c.id,'sync:'+id+':1','course-sync',await fingerprint([id,data.receipt]),id,1,{data},c.now);
      await tx.commit();
    } catch(e) {
      if(!['EVIDENCE_INCOMPLETE','EVIDENCE_ALREADY_USED','STALE_VERSION'].includes(e.message))
        console.warn('Cockpit receipt synchronization deferred');
    }
  }
}

export async function afterCourse(result,req,env,url,ctx,source) {
  const response=await result;
  if(response.ok && req.method==='POST' && isMainSiteHost(url) &&
      /\/(submit|self-check|check|paper-submit)$/.test(url.pathname) &&
      req.headers.get('cookie')?.includes('mrxu_session=')) {
    const job=syncReceipts(req,env,source).catch(()=>{ /* explicit resync remains available */ });
    if(ctx?.waitUntil)ctx.waitUntil(job);
    else await job;
  }
  return response;
}

async function access(db,actor) {
  if (!actor?.sessionAccount || !Object.hasOwn(titles,actor.role)) return false;
  if(actor.role==='admin')return true;
  if(actor.role==='student')return Boolean(await db.prepare(`SELECT 1 FROM cp_subject WHERE student_id=? LIMIT 1`)
    .bind(actor.studentId).first());
  return Boolean(await db.prepare(`SELECT 1 FROM cp_assignment a WHERE a.teacher_id=? AND
    1=(SELECT count(*) FROM cp_assignment b WHERE a.subject=b.subject AND a.student_id=b.student_id) LIMIT 1`)
    .bind(actor.accountId).first()) || (await hasWeekly(db) && Boolean(await db.prepare(
      'SELECT 1 FROM cp_weekly_cover WHERE teacher_id=? LIMIT 1').bind(actor.accountId).first()));
}

export async function workspaceLink(req,env,url,response) {
  const q=url.searchParams;
  if(isMainSiteHost(url)&&['/login','/login/'].includes(url.pathname)&&req.method==='GET'){
    const route=q.getAll('role').length===1&&q.getAll('from').length===1&&signInRoute(q.get('role'),q.get('from'),q);
    if(response.status===302){
      // Use the verified destination set by guardWorkspace, never the requested role.
      const target=new URL(response.headers.get('location'),url);
      const role=target.pathname.slice(1);
      if(route&&role===route.role)return back(route.path.slice(1));
      if(!target.search&&!target.hash&&['admin','teacher'].includes(role))return back(workspaceHome[role].slice(1));
    }
    if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
      const headers=new Headers(response.headers);
      for(const h of ['content-length','content-encoding','etag','last-modified','content-md5','digest'])headers.delete(h);
      const explicit=route?`<script defer data-role="${route.role}" data-destination="${route.path.replaceAll('&','&amp;')}" src="/frontend/components/target-login.js"></script>`:'';
      const entry=`<script defer data-login-entry data-explicit-role="${route?.role||''}" data-admin="${workspaceHome.admin}" data-teacher="${workspaceHome.teacher}" data-student="${workspaceHome.student}" src="/frontend/components/workspace-session.js"></script>`;
      return new Response((await response.text()).replace('</head>',explicit+entry+'</head>'),{headers});
    }
  }
  if (!isMainSiteHost(url) || !/^\/(admin|teacher|student)$/.test(url.pathname) ||
    req.method!=='GET'||response.status!==200||!response.headers.get('Content-Type')?.includes('text/html')) return response;
  // Fail open to the original workspace only. No cockpit content is embedded here.
  let actor;
  try {
    actor=await cookieSession(req,env.DB,{readOnly:true});
    if (!actor || '/'+actor.role!==url.pathname)return response;
    if(!await access(env.DB,actor))return response;
    if(actor.role==='student'&&!url.search&&await fiveDesk(env.DB,actor.studentId))
      return back('student/cockpit');
  } catch {return response;}
  const headers=new Headers(response.headers);
  for(const h of ['content-length','content-encoding','etag','last-modified','content-md5','digest'])headers.delete(h);
  if(actor.role==='teacher'){
    // Render one link in the actual sidebar. This inert marker conveys only
    // the result of the existing read-only check, never an authorization.
    const html=await response.text();
    return new Response(html.replace('</head>','<meta name="teacher-cockpit" data-cockpit-entry content="eligible"></head>'),{headers});
  }
  const entry=`<div class="no-print" style="padding:8px 12px;text-align:right"><a data-cockpit-entry href="/${actor.role}/cockpit" style="display:inline-block;background:#09675d;color:white;border-radius:10px;padding:9px 16px;font:600 14px/1.5 system-ui;text-decoration:none">${titles[actor.role]}　→</a></div>`;
  const html=await response.text();
  const marker=html.includes('<div id="v2DynamicPlanBanner"')?'<div id="v2DynamicPlanBanner"':'<main ';
  return new Response(html.replace(marker,entry+marker),{headers});
}

const switchAssets='<link rel="stylesheet" href="/frontend/styles/workspace-session.css"><script defer src="/frontend/components/workspace-session.js"></script>';
function shell(role,head,fiveEligible=false,teaching=false) {
  const html=`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
  ${fiveEligible?'<meta name="five-special-eligible" content="1">':''}
  <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
  <title>${titles[role]} · 考点消灯</title>
  <link rel="stylesheet" href="/frontend/styles/cockpit-live.css">
  ${role==='admin'?'<link rel="stylesheet" href="/frontend/styles/cockpit-schedule.css">':''}
  <script type="module" src="/frontend/components/cockpit-live.js"></script>${switchAssets}</head>
  <body data-role="${role}"><header><div class="wrap mast"><a class="brand" href="/${role}"><i>考</i>考点消灯</a>
  <span class="subbrand">一对一学习规划</span><a class="back" href="/${role}">← 返回工作台</a><button type="button" data-switch-account>切换账号</button></div></header>
  <main class="wrap"><div class="heading"><h1>${titles[role]}</h1><span id="when"></span></div>
  ${role==='admin'?'<a href="/target-plan" style="display:inline-block;background:#09675d;border-radius:10px;padding:10px 20px;color:white;font-weight:700;text-decoration:none;margin-bottom:12px">总规划师 ↗</a> <a href="/admin/math-stage" style="color:#09675d;font-weight:700">数学阶段设置 ↗</a>':''}
  <nav id="tabs"></nav>${teaching?'<div id="teachFeed" hidden></div>':''}<div id="screen" aria-live="polite">正在读取学习计划…</div></main>
  <dialog id="modal" aria-labelledby="dialog-title"></dialog><div id="message" role="status" hidden></div>
  </body></html>`;
  return new Response(head?null:html,{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}});
}

async function extra(c,path,p) {
  if(path==='cover'){
    c.allow('teacher');
    if(!await hasWeekly(c))return [];
    if(!p.lessonKey)return c.all(`SELECT lesson_key lessonKey,student_name name,subject,lesson_date day,
       start_minute start,end_minute end FROM cp_weekly_cover WHERE teacher_id=? ORDER BY lesson_date DESC`,c.id);
    const l=await lookup(c,p.lessonKey);
    c.allow('teacher');
    if(!l.cover)throw Object.assign(new Error('SCOPE_DENIED'),{status:403});
    if(p.date){
      await dayScope(c,l.sid,p.date);
      return {...await capacity(c,l.sid,p.date),scheduleVersion:c.scheduleVersion};
    }
    const slots=await c.all('SELECT slot_id id,topic,skill,points,tier FROM cockpit_slot WHERE subject=? ORDER BY question_no,part',l.subject);
    const items=l.subject==='math'&&!p.slotId?[]:
      await choices({...c,scope:async()=>c.owner(l.sid,l.subject)},
        {sid:l.sid,subject:l.subject,source:'assignment',slotId:p.slotId,matchMode:p.matchMode,offset:p.offset});
    return {slots,items};
  }
  if(path==='registry') {
    c.allow('admin');
    return c.all(`SELECT u.student_id sid,p.display_alias name,coalesce(a.cockpit_enabled,0) enabled,
      a.version,a.first_end firstEnd,a.start_on startOn FROM users u JOIN student_profiles p USING(student_id)
      LEFT JOIN cockpit_plan a USING(student_id) WHERE u.role='student' AND u.status='active'
      AND p.access_role='student' AND u.id IS NOT NULL ORDER BY p.display_alias,u.student_id`);
  }
  if(path==='catalog')return choices(c,p);
  if(path==='topics'){
    c.allow('teacher');
    await c.scope(p.sid,p.subject);
    return c.all(`SELECT q.manual_node_id id,coalesce(n.title,q.manual_node_id) title FROM question_bank q
      LEFT JOIN manual_nodes n ON n.node_id=q.manual_node_id WHERE q.stage='senior' AND q.subject_key=?
      AND q.review_status IN ('approved','verified') AND length(trim(q.manual_node_id))>0
      GROUP BY q.manual_node_id HAVING count(*)>=2 ORDER BY title`,p.subject);
  }
  if(path==='slots'){
    c.allow('admin','teacher');
    if(c.role==='teacher')await c.scope(p.sid,p.subject);
    else await c.enabled(p.sid,p.subject);
    const slots=await c.all(`SELECT slot_id id,topic,skill,points,tier FROM cockpit_slot
      WHERE subject=? ORDER BY question_no,part`,p.subject);
    if(c.role==='teacher'&&p.subject==='math'&&p.inventory){
      const ids=p.inventory.split(',').slice(0,2);
      await Promise.all(slots.filter(s=>ids.includes(s.id)).map(async s=>{s.stock=await mathStock(c,s.id);}));
    }
    return slots;
  }
  if(path==='lessons'){
    c.allow('admin','teacher');
    if(c.role==='teacher')await c.scope(p.sid,p.subject);
    else await c.enabled(p.sid,p.subject);
    return (await lessons(c)).filter(x=>x.sid===p.sid&&x.subject===p.subject&&
      (c.role==='admin'||x.teacherId===c.id&&x.ownerValid)).map(({lessonKey,day,start,end,bookingVersion,mappingRequired})=>
        ({lessonKey,day,start,end,bookingVersion,mappingRequired})).reverse();
  }
  if(path==='materials'){
    c.allow('teacher');
    await c.scope(p.sid,p.subject);
    return c.all(`SELECT m.material_id materialId,v.title,m.kind,m.version FROM cockpit_material_meta m
      JOIN art_material_versions v ON v.id=m.material_id JOIN art_material_deliveries d USING(material_id)
      WHERE d.student_id=? AND v.teacher_id=? AND v.subject_key=? AND d.sent_at='' ORDER BY m.created_at DESC`,p.sid,c.id,p.subject);
  }
}

// Same complete, single-valued tuple as guardWorkspace. This carries login
// intent only. No exam lookup, attempt creation or draft processing here.
function examIntent(params) {
  const keys=['cpExam','cpRef','cpSubject'];
  if(!keys.every(k=>params.getAll(k).length===1)||
     !/^[A-Za-z0-9_.:-]{1,120}$/.test(params.get('cpExam'))||
     !/^[a-f0-9]{64}$/.test(params.get('cpRef'))||
     !/^(cn|math|en|hist|geo|politics|phys|chem|bio)$/.test(params.get('cpSubject')))return '';
  const safe=new URLSearchParams({view:'resources'});
  for(const k of keys)safe.set(k,params.get(k));
  return '?'+safe.toString();
}

export async function cockpitRoute(req,env,url) {
  const page=/^\/(admin|teacher|student)\/cockpit\/?$/.exec(url.pathname);
  if(!page&&!url.pathname.startsWith(prefix))return null;
  if(!isMainSiteHost(url))return deny();
  try {
    const db=session(env.DB);
    const actor=await cookieSession(req,db,{readOnly:true});
    const accept=req.headers.get('accept')||'';
    const jsonOnly=accept.includes('application/json')&&!accept.includes('text/html');
    if(!actor){
      if(!page||jsonOnly)return deny(401);
      const intent=page[1]==='student'&&['GET','HEAD'].includes(req.method)?examIntent(url.searchParams):'';
      if(req.method==='GET'&&accept.includes('text/html'))
        return accessNotice(null,page[1],false,'cockpit',url.searchParams,intent);
      return back('login'+intent);
    }
    const allowed=await access(db,actor);
    if(page) {
      if(!['GET','HEAD'].includes(req.method))return deny();
      if(jsonOnly&&(page[1]!==actor.role||!allowed))return deny();
      if(page[1]!==actor.role)return accessNotice(actor.role,page[1],req.method==='HEAD','cockpit',url.searchParams,page[1]==='student'?examIntent(url.searchParams):'');
      if(!allowed&&['student','teacher'].includes(actor.role))return accessNotice(actor.role,page[1],req.method==='HEAD');
      if(allowed&&actor.role==='student'&&await fiveDesk(db,actor.studentId)){
        const intent=examIntent(url.searchParams);
        if(intent)return back('student'+intent);
        // Explicit special=0 (or an invalid value) stays on the original Top 3.
        if(url.searchParams.get('special')!==null)return shell(actor.role,req.method==='HEAD',true);
        // The exact same workspace and session own both sets of course dialogs.
        const course=new URL('/student',url);
        const view=await guardWorkspace(new Request(course,req),env,course);
        if(!view||view.status!==200||req.method==='HEAD')return view||back('student?legacy=1');
        const headers=new Headers(view.headers);
        for(const key of ['content-length','content-encoding','etag','last-modified'])headers.delete(key);
        headers.set('Cache-Control','private, no-store');
        return new Response((await view.text()).replace('</head>',
          '<meta name="five-desk" content="enabled"><link rel="stylesheet" href="/frontend/styles/five-desk.css">'+switchAssets+'</head>'),{headers});
      }
      if(allowed&&actor.role==='teacher'){
        const exists=await db.prepare("SELECT 1 FROM sqlite_schema WHERE name='cp_rollout'").first();
        const feed=exists&&await db.prepare("SELECT 1 FROM cp_rollout WHERE student_id<>'*' AND (signals=1 OR brief=1) LIMIT 1").first();
        return shell('teacher',req.method==='HEAD',false,!!feed);
      }
      return allowed?shell(actor.role,req.method==='HEAD'):back(actor.role);
    }
    if(!allowed || guardUnifiedApi(actor,url.pathname,req.method,json))return deny();
    if(['role','actorId','studentAccountId','teacherId','accountId'].some(k=>url.searchParams.has(k)) ||
      ['sid','subject'].some(k=>url.searchParams.getAll(k).length>1))return deny();
    const path=url.pathname.slice(prefix.length);
    const p=Object.fromEntries(url.searchParams);
    if(path==='roi')return json({data:await roiApi(db,actor,req,url)});
    if(path==='sprint'){
      // Inventory is informational. Neither the score estimate nor the pass
      // state depends on an inventory count or on an unreviewed slot.
      const inventory=async (slots,sid)=>{
        const catalog={one:(sql,...args)=>db.prepare(sql).bind(...args).first()};
        const cards=(await db.prepare(`SELECT i.sequence,i.volume,m.item_id IS NOT NULL learned FROM art_100d_items i
          LEFT JOIN art_study_marks m ON m.item_id=i.item_id AND m.course='100d' AND m.student_id=? AND m.subject_key='math'
          WHERE i.subject_key='math'`).bind(sid).all()).results;
        const base=(await db.prepare(`SELECT i.sequence,i.module,m.item_id IS NOT NULL learned FROM art_120d_questions i
          LEFT JOIN art_study_marks m ON m.item_id=i.question_id AND m.course='120d' AND m.student_id=? AND m.subject_key='math'
          WHERE i.subject_key='math'`).bind(sid).all()).results;
        for(const slot of slots){
          const r=mathRule(slot.slotId);
          if(!r||r.blocked||slot.number===19)continue;
          const stock=await mathStock(catalog,slot.slotId);
          const deck=cards.filter(x=>r.cards.includes(x.sequence)&&cardVolume(x.sequence)===x.volume);
          const drills=base.filter(x=>r.modules.includes(x.module));
          slot.inventory={same:stock.same,nodes:r.nodes.length,
            readCards:deck.filter(x=>x.learned).map(x=>x.sequence),readDrills:drills.filter(x=>x.learned).map(x=>x.sequence),
            cards:deck.map(x=>x.sequence),
            drills:drills.map(x=>x.sequence)};
        }
      };
      return json({data:await sprintApi(db,actor,req,url,inventory)});
    }
    if(path==='five/preview')return json({data:await adminPreview(db,actor,req,url)});
    if(path==='five/setup')return json({data:await activate(db,actor,req)});
    if(path==='five/teaching')return json({data:await teachingIndex(db,actor,req)});
    if(path==='five/targets')return json({data:await targetApi(db,actor,req,p,env)});
    if(path.startsWith('five/')){
      const data=await fiveApi(db,actor,req,path,p);
      if(data&&path==='five/day'&&req.method==='GET'&&(actor.role==='student'||p.subject==='math')&&
        await enabledROI(db,actor.role==='student'?actor.studentId:p.sid))data.roi=true;
      return json({data});
    }
    if(path==='estimates'||path==='placement'){
      if(req.method!==(path==='placement'?'GET':'POST'))return deny(405);
      const now=Date.now(),tx=await planner(db);
      const c=await context(tx,actor,{today:shanghaiDay(now)},Math.floor(now/1000),liveCatalog);
      return json({data:path==='placement'?await placement(c,db,p):await saveEstimates(c,req)});
    }
    if(path==='manual'||path.startsWith('manual/')){
      if(actor.role!=='admin')return deny();
      const now=Date.now(),today=shanghaiDay(now),tx=await planner(db);
      const current=await tx.one('SELECT * FROM cockpit_config WHERE effective_on<=? ORDER BY effective_on DESC,version DESC LIMIT 1',today);
      if(!current)return json({error:{code:'CONFIG_NOT_READY'}},503);
      const c=await context(tx,actor,{today,windows:JSON.parse(current.windows_json),configVersion:current.version},
        Math.floor(now/1000),liveCatalog);
      return json({data:await manual(c,req,path,p)});
    }
    if ((req.method==='POST' && path==='slots') ||
       (req.method==='GET' && ['registry','catalog','topics','slots','lessons','materials','cover'].includes(path))){
      const now=Date.now();
      const tx=await planner(db);
      const cfg=path==='cover'?await tx.one('SELECT * FROM cockpit_config WHERE effective_on<=? ORDER BY effective_on DESC,version DESC LIMIT 1',shanghaiDay(now)):null;
      const c=await context(tx,actor,cfg?{today:shanghaiDay(now),windows:JSON.parse(cfg.windows_json),configVersion:cfg.version,
        restIso:cfg.rest_iso,budget:cfg.budget}:{today:shanghaiDay(now)},Math.floor(now/1000),liveCatalog);
      return json({data:req.method==='POST'?await publishSlots(c,req):await extra(c,path,p)});
    }
    // Only explicit legacy-course receipts may complete a non-material system task.
    const worker=createPhase3({DB:env.DB,catalog:liveCatalog});
    return await worker.fetch(req);
  } catch(e) {
    if(e instanceof SyntaxError || e instanceof URIError)return json({error:{code:'INVALID_INPUT'}},400);
    if(/STALE_VERSION|IDEMPOTENCY_CONFLICT|UNIQUE_COCKPIT_OWNER|MANUAL_HISTORY_LOCKED|lesson_.*conflict/.test(e.message+' '+e.cause?.message))
      return json({error:{code:e.message==='IDEMPOTENCY_CONFLICT'?e.message:'STALE_VERSION'}},409);
    return json({error:{code:e.status?e.message:'SOURCE_UNAVAILABLE'}},e.status||503);
  }
}

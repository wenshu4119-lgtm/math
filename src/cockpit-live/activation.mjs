import {planner} from '../cockpit-phase1/d1.mjs';
import {shanghaiDay,validateDate} from '../cockpit-phase1/config.mjs';
import {flags} from './five-rollout.mjs';
import {check} from '../cockpit-phase2/base.mjs';

export const studentSetup=`SELECT u.student_id sid,coalesce(nullif(p.display_alias,''),u.display_name) name,
 u.display_name display,coalesce(s.art_subjects_json,u.subject_keys_json) subjects,
 coalesce(a.cockpit_enabled,0) enabled,coalesce(a.version,0) planVersion,a.start_on startOn,a.first_end firstEnd,
 coalesce(r.version,0) flagVersion,coalesce(r.minutes,a.budget) minutes,
 u.grade_band band,u.user_scene scene,
 (SELECT selected_subjects_json FROM art_student_profiles f2 WHERE f2.student_id=u.student_id AND f2.is_demo=0
    ORDER BY f2.updated_at DESC,f2.profile_id DESC LIMIT 1) profileSubjects,
 coalesce(r.desk,g.desk,0) desk,coalesce(r.daily,g.daily,0) daily,
 coalesce(r.signals,g.signals,0) signals,coalesce(r.brief,g.brief,0) brief,
 (SELECT count(*) FROM cp_subject x WHERE x.student_id=u.student_id) effective,
 (SELECT count(DISTINCT x.teacher_id) FROM lesson_active_assignments x WHERE x.student_id=u.student_id
    AND x.subject IN (SELECT CASE value WHEN 'chemistry' THEN 'chem' WHEN 'physics' THEN 'phys' WHEN 'biology' THEN 'bio' ELSE value END
      FROM json_each(coalesce(s.art_subjects_json,u.subject_keys_json,'[]')))
    AND (SELECT count(*) FROM lesson_active_assignments b WHERE b.student_id=x.student_id AND b.subject=x.subject)=1) teachers,
 coalesce(e.start_date,f.start_date) anchor
 FROM users u JOIN student_profiles p USING(student_id) LEFT JOIN student_admin_settings s USING(student_id)
 LEFT JOIN cockpit_plan a ON a.student_id=u.student_id LEFT JOIN cp_rollout r ON r.student_id=u.student_id
 LEFT JOIN cp_rollout g ON g.student_id='*'
 LEFT JOIN art_100d_enrollments e ON e.student_id=u.student_id LEFT JOIN art_120d_enrollments f ON f.student_id=u.student_id
 WHERE u.role='student' AND u.status='active' AND p.access_role='student' AND u.id IS NOT NULL
 AND (? IS NULL OR u.student_id=?) ORDER BY name,sid`;

// Mirror the existing profile defaults only when there is no saved selection.
// No enrollment, grant or score is created. Only the admin confirmation can
// persist the displayed subjects for a previously empty profile.
export function inheritedSubjects(r){
  const read=s=>{try{const list=JSON.parse(s);return Array.isArray(list)?list:[];}catch{return [];}};
  if(read(r.subjects).length)return [];
  const valid=new Set(['cn','math','en','hist','geo','politics','chem','phys','bio','chemistry','physics','biology']);
  const saved=read(r.profileSubjects).filter(k=>valid.has(k));
  if(saved.length)return [...new Set(saved)];
  return r.band==='art'||r.scene==='art_full'?['cn','math','en','hist','geo','politics']:[];
}

// Plan and individual switches commit in one optimistic batch. The first
// request never edits personal scores, enrollments, targets or assignments.
export async function activate(db,actor,req){
  check(actor.role==='admin',403,'SCOPE_DENIED');
  check(req.method==='POST',405,'INVALID_METHOD');
  check(req.headers.get('origin')===new URL(req.url).origin&&req.headers.get('sec-fetch-site')!=='cross-site'
    &&req.headers.get('content-type')?.startsWith('application/json'),403,'SCOPE_DENIED');
  const raw=await req.text();
  check(raw.length<=4096,413,'BODY_TOO_LARGE');
  const b=JSON.parse(raw),sid=b?.sid;
  check(typeof sid==='string'&&sid&&sid!=='*'&&flags.every(k=>typeof b[k]==='boolean')&&
    (b.minutes===null||Number.isInteger(b.minutes)&&b.minutes>=1&&b.minutes<=570),422,'INVALID_INPUT');
  const tx=await planner(db),now=Date.now(),today=shanghaiDay(now),stamp=Math.floor(now/1000);
  const r=await tx.one(studentSetup,sid,sid);
  check(r&&b.planVersion===r.planVersion&&b.flagVersion===r.flagVersion,409,'STALE_VERSION');
  const config=await tx.one('SELECT exam_date FROM cockpit_config WHERE effective_on<=? ORDER BY effective_on DESC,version DESC LIMIT 1',today);
  check(config,409,'CONFIG_NOT_READY');
  const enabled=!!r.enabled;
  if(b.quick==='on')check(flags.every(k=>b[k]),422,'INVALID_INPUT');
  if(b.quick==='off')check(enabled&&flags.every(k=>!b[k]),422,'INVALID_INPUT');
  const begin=validateDate(r.startOn||b.startOn||r.anchor||today);
  const end=validateDate(r.firstEnd||b.firstEnd||config.exam_date);
  tx.assertSQL("EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin' AND status='active')",actor.accountId);
  const inferred=inheritedSubjects(r);
  if(inferred.length&&(!enabled||b.quick==='on')){
      check(b.quick==='on'&&JSON.stringify(b.subjects)===JSON.stringify(inferred),422,'SUBJECTS_REQUIRED');
      tx.change(`INSERT INTO student_admin_settings(student_id,art_subjects_json) VALUES(?,?)
        ON CONFLICT(student_id) DO UPDATE SET art_subjects_json=excluded.art_subjects_json
        WHERE coalesce(json_array_length(art_subjects_json),0)=0`,sid,JSON.stringify(inferred));
  }else if(!enabled)check(JSON.parse(r.subjects||'[]').some(k=>['cn','math','en','hist','geo','politics','chem','phys','bio','chemistry','physics','biology'].includes(k)),422,'SUBJECTS_REQUIRED');
  if(!enabled){
    check(b.activate===true,422,'CONFIRMATION_REQUIRED');
    check(begin<=end&&end<=config.exam_date,422,'INVALID_DATE_ORDER');
    check(!await tx.one(`SELECT 1 FROM cockpit_config v WHERE effective_on>? AND exam_date<?
      AND version=(SELECT max(version) FROM cockpit_config WHERE effective_on=v.effective_on)`,today,end),422,'PLAN_AFTER_EXAM');
    if(r.planVersion)tx.change('UPDATE cockpit_plan SET cockpit_enabled=1,version=version+1,updated_by=?,updated_at=? WHERE student_id=? AND version=?',
      actor.accountId,stamp,sid,r.planVersion);
    else tx.change('INSERT INTO cockpit_plan(student_id,start_on,first_end,cockpit_enabled,updated_by,updated_at) VALUES(?,?,?,1,?,?)',
      sid,begin,end,actor.accountId,stamp);
    tx.assertSQL('EXISTS(SELECT 1 FROM cp_subject WHERE student_id=?)',sid);
  }
  tx.change(`INSERT INTO cp_rollout(student_id,desk,daily,signals,brief,minutes,updated_by,updated_at)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(student_id) DO UPDATE SET desk=excluded.desk,daily=excluded.daily,
    signals=excluded.signals,brief=excluded.brief,minutes=excluded.minutes,updated_by=excluded.updated_by,
    updated_at=excluded.updated_at,version=version+1 WHERE version=?`,sid,...flags.map(k=>+b[k]),b.minutes,actor.accountId,stamp,r.flagVersion);
  await tx.commit();
  return {sid,enabled:true,version:r.flagVersion+1};
}

// Only these local pages accept a login return. Never forward arbitrary URLs.
const pages={admin:'总控指挥舱',teacher:'督导指挥舱',student:'学生指挥舱'};
export function signInRoute(role,from,params){
  if(!Object.hasOwn(pages,role)||!(from==='cockpit'||from==='target-plan'&&role==='admin'))return null;
  const planner=from==='target-plan';
  const query=new URLSearchParams();
  const keys=planner?['student','compare','tests']:role==='admin'?['match']:role==='student'?['special']:[];
  for(const key of keys){
    const value=params?.get(key);
    if(!value||params.getAll(key).length!==1)continue;
    if((key==='tests'||key==='special')?/^[01]$/.test(value):/^[a-zA-Z0-9_.:-]{1,128}$/.test(value))query.set(key,value);
  }
  if(!planner&&role==='admin'&&params?.getAll('section').length===1&&params.get('section')==='schedule')
    query.set('section','schedule');
  if(!planner&&role==='student'&&params?.getAll('target').length===1&&/^[0-2][|](?:card|base|bank|review):[a-zA-Z0-9_.:-]{1,160}$/.test(params.get('target'))){
    query.set('target',params.get('target'));
    if(params.getAll('studyDay').length===1&&/^[1-9][0-9]{0,2}$/.test(params.get('studyDay')))query.set('studyDay',params.get('studyDay'));
  }
  const suffix=query.size?'?'+query:'';
  const login='/login?'+new URLSearchParams({role,from,...Object.fromEntries(query)});
  return {role,login,path:(planner?'/target-plan':'/'+role+'/cockpit')+suffix};
}

export function accessNotice(role,expected,head,from='cockpit',params,exam=''){
  const labels={admin:'管理员',student:'学生',teacher:'老师',parent:'家长',market:'招生人员'};
  const guest=!role,mismatch=role!==expected;
  const page=from==='target-plan'?'总规划师':pages[expected];
  const title=guest?'请先登录'+page:mismatch?'请切换到'+labels[expected]+'账号':role==='student'?'个性化学习规划尚未开通':'暂未匹配需要督导的学员';
  const message=guest?'使用'+labels[expected]+'账号登录后，将自动返回此页。':
    mismatch?'当前登录的是'+(labels[role]||'其他角色')+'账号。'+page+'需要使用'+labels[expected]+'账号，登录后将自动返回此页。':
    role==='student'?'个性化学习规划尚未开通，可继续使用原学习台。':'暂未匹配需要督导的学员，请联系管理员。';
  const back=role==='market'?'content-library':Object.hasOwn(labels,role)?role:'';
  const entry=exam?'/login'+exam:signInRoute(expected,from,params).login;
  const login=mismatch?entry.replaceAll('&','&amp;'):'/login';
  const nonce=crypto.randomUUID();
  const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title><style>
  body{margin:0;background:#f3f7f6;color:#173847;font:16px/1.7 system-ui;min-height:100vh;min-height:100dvh;display:grid;place-items:center}
  main{width:min(450px,calc(100% - 32px));box-sizing:border-box;padding:clamp(20px,5vw,34px);border:1px solid #dce7e3;background:white;border-radius:18px}
  small{color:#09675d;font-weight:600}h1{font-size:23px;line-height:1.4;margin:12px 0}p{color:#486375;margin:12px 0 20px}
  a,button{display:inline-block;border:0;border-radius:9px;padding:10px 16px;font:inherit;text-decoration:none;cursor:pointer;background:#09675d;color:white}
  button:disabled{opacity:.65;cursor:wait}button+a{color:#09675d;background:transparent}p:empty{display:none}
  @media(max-width:450px){a,button{width:100%;box-sizing:border-box;text-align:center}}
  </style><main><small>考点消灯 · ${page}</small><h1>${title}</h1><p>${message}</p>
  ${guest?`<a href="${login}">前往登录</a>`:`<button type="button" id="login" data-login="${login}" title="切换账号重新登录">${mismatch?'退出并切换账号':'切换账号'}</button><a href="/${back}">${role==='student'?'返回原学习台':role==='teacher'?'返回原教学台':'返回我的工作台'}</a>`}
  <p role="status"></p></main>
  ${!guest?`<script nonce="${nonce}">
    const button=document.getElementById('login'),statusText=document.querySelector('[role=status]');
    button.onclick=async()=>{
      if(button.disabled)return;
      button.disabled=true;
      statusText.textContent='正在退出当前账号…';
      try{
        const r=await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',redirect:'error',
          headers:{'Content-Type':'application/json'},body:'{}'});
        if(!r.ok||(await r.json()).ok!==true)throw Error();
        try{for(const k of ['mxu_session_access_code','mxu_session_role','mxu_session_account'])sessionStorage.removeItem(k);}catch{}
        location.replace(button.dataset.login);
      }catch{
        statusText.textContent='未能确认退出，请检查网络后重试。';
        button.disabled=false;
      }
    };
  </script>`:''}</html>`;
  return new Response(head?null:html,{status:!guest&&mismatch?403:200,headers:{'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'private, no-store','Vary':'Accept, Cookie','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex',
    'X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':`default-src 'none';style-src 'unsafe-inline';script-src 'nonce-${nonce}';connect-src 'self';frame-ancestors 'none';base-uri 'none'`}});
}

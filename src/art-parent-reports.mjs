import { addDaysIso, diffDaysIso } from '../art-sprint-engine.mjs';
import { artStudyWeek } from './art-study-cycle.mjs';
import { readRoundOne } from './art-round-progress.mjs';
import { listRoleStudents } from '../rbac-account-store.mjs';
import { aggregateArtParentReport, ART_PARENT_STUDENT_FIELDS, ART_PARENT_STUDENT_JOINS,
  ART_PARENT_STUDY_START_SQL, parentReportCycle, parentStudentView } from './art-parent-report-data.mjs';

const BIND = '/api/parent/art-bind';
const REPORT = '/api/parent/art-report';
const UNBIND = '/api/parent/art-unbind';
const COOKIE = 'mrxu_art_parent';
const MAX_AGE = 30 * 86400;
const RATE_WINDOW = 900;
const codePattern = /^[A-Z0-9]{6}$/;
const tokenPattern = /^v1\.([a-f0-9]{48})\.(\d{9,12})\.([a-f0-9]{64})$/;
const identifier = /^[A-Za-z0-9_.-]{2,64}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const privateHeaders = { 'Cache-Control':'private, no-store', 'Referrer-Policy':'no-referrer',
  'X-Robots-Tag':'noindex, nofollow, noarchive' };
const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
const fromHex = value => Uint8Array.from(value.match(/../g), byte => Number.parseInt(byte,16));
const dateAt = time => new Date(time+8*3600000).toISOString().slice(0,10);

function fail(status, code, message) {
  throw Object.assign(new Error(message),{status,code});
}

function noBinding() {
  fail(401,'parent_binding_required','请输入孩子的家庭绑定码。');
}

function reply(body,status=200,headers={}) {
  return Response.json(body,{status,headers:{...privateHeaders,...headers}});
}

export function isArtParentApiPath(path) {
  return path===BIND || path===REPORT || path===UNBIND;
}

async function keyFor(env) {
  const secret=env.PARENT_REPORT_LINK_SECRET || env.QBANK_PROOF_SECRET;
  if (typeof secret!=='string' || secret.length<32) fail(503,'parent_binding_unavailable','家长绑定暂不可用。');
  return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}

async function sign(key,purpose,value) {
  return hex(await crypto.subtle.sign('HMAC',key,encoder.encode(`mrxu:art-parent:${purpose}:${value}`)));
}

async function verify(key,purpose,value,digest) {
  return crypto.subtle.verify('HMAC',key,fromHex(digest),encoder.encode(`mrxu:art-parent:${purpose}:${value}`));
}

function cookie(value='', seconds=0) {
  return `${COOKIE}=${value}; Path=/api/parent; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`;
}

function fromCookie(request) {
  const candidates=(request.headers.get('Cookie')||'').split(';').map(value=>value.trim()).filter(value=>value.startsWith(COOKIE+'='));
  return candidates.length===1 ? tokenPattern.exec(candidates[0].slice(COOKIE.length+1)) : null;
}

async function limitBinding(request,env,key,now) {
  const ip=request.headers.get('CF-Connecting-IP') || 'unknown';
  const network=ip.includes(':') ? ip.split(':').slice(0,4).join(':').toLowerCase() : ip;
  const pseudonym=await sign(key,'rate',network);
  const slot=Math.floor(now/1000/RATE_WINDOW);
  if (env.ENROLLMENT_RATE_LIMITER?.limit) {
    const gate=await env.ENROLLMENT_RATE_LIMITER.limit({key:`art-parent:${pseudonym}`});
    if (!gate.success) fail(429,'parent_binding_rate_limited','尝试次数过多，请稍后再试。');
  }
  const increment=(id,cap)=>env.DB.prepare(`INSERT INTO art_parent_bind_rates(rate_key,time_slot,attempts)
    VALUES(?,?,1) ON CONFLICT(rate_key,time_slot) DO UPDATE SET attempts=attempts+1
    WHERE attempts<? RETURNING attempts`).bind(id,slot,cap).first();
  if (!await increment(`ip:${pseudonym}`,6) || !await increment('blocking-global',240)) {
    fail(429,'parent_binding_rate_limited','尝试次数过多，请稍后再试。');
  }
}

async function readBound(request,env,now) {
  const parsed=fromCookie(request);
  if (!parsed || Number(parsed[2])<=Math.floor(now/1000)) return null;
  const [,id,expiry,signature]=parsed;
  const key=await keyFor(env);
  if (!await verify(key,'token',`v1.${id}.${expiry}`,signature)) return null;
  const child=await env.DB.prepare(`SELECT ${ART_PARENT_STUDENT_FIELDS},
    s.session_id,s.code_tag,u.bind_code FROM art_parent_access_sessions s
    JOIN users u ON u.id=s.student_account_id ${ART_PARENT_STUDENT_JOINS}
    WHERE s.session_id=? AND s.expires_at=? AND u.role='student' AND u.status='active'`)
    .bind(id,Number(expiry)).first();
  if (!child || !codePattern.test(child.bind_code || '') ||
    !await verify(key,'code',`${child.id}:${child.bind_code}`,child.code_tag)) return null;
  return child;
}

async function bind(request,env,services,actor,now) {
  if (actor) fail(403,'parent_binding_account_present','已登录账号请使用原工作台或已有家长绑定。');
  const key=await keyFor(env);
  await limitBinding(request,env,key,now);
  const body=await services.readJsonBody(request,2048);
  const incoming=body?.code;
  const code=typeof incoming==='string' ? incoming.trim().toUpperCase() : '';
  if (!codePattern.test(code)) fail(401,'parent_binding_invalid','绑定码不可用，请向孩子确认后重新输入。');
  const child=await env.DB.prepare(`SELECT u.id,u.bind_code,u.student_id,p.display_alias FROM users u
    JOIN student_profiles p ON p.student_id=u.student_id WHERE u.bind_code=? AND u.role='student' AND u.status='active' LIMIT 1`)
    .bind(code).first();
  if (!child) fail(401,'parent_binding_invalid','绑定码不可用，请向孩子确认后重新输入。');
  const previous=await readBound(request,env,now);
  const id=hex(crypto.getRandomValues(new Uint8Array(24)));
  const expires=Math.floor(now/1000)+MAX_AGE;
  const token=`v1.${id}.${expires}`;
  const codeTag=await sign(key,'code',`${child.id}:${child.bind_code}`);
  const signature=await sign(key,'token',token);
  const written=await env.DB.batch([
    env.DB.prepare('DELETE FROM art_parent_access_sessions WHERE session_id=?').bind(previous?.session_id || ''),
    env.DB.prepare(`INSERT INTO art_parent_access_sessions(session_id,student_account_id,code_tag,expires_at)
      SELECT ?,id,?,? FROM users WHERE id=? AND bind_code=? AND role='student' AND status='active'`)
      .bind(id,codeTag,expires,child.id,code)
  ]);
  if (!written[1]?.meta?.changes) fail(401,'parent_binding_invalid','绑定码不可用，请向孩子确认后重新输入。');
  return reply({ok:true,student:parentStudentView(child)},200,{'Set-Cookie':cookie(token+'.'+signature,MAX_AGE)});
}

function validateParams(params,today,currentWeek) {
  for (const key of params.keys()) if (!['date','week','studentId'].includes(key) || params.getAll(key).length!==1) {
    fail(400,'parent_report_query_invalid','日报日期或周次无效。');
  }
  const date=params.get('date') ?? today;
  const week=params.get('week') ?? String(currentWeek);
  const parsed=Date.parse(date);
  if (!datePattern.test(date) || !Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0,10)!==date ||
    date>today || !/^(?:[1-9]|[12]\d|30)$/.test(week)) fail(400,'parent_report_query_invalid','日报日期或周次无效。');
  return {date,week:Number(week),today};
}

async function closedReports(db,studentId,filters,cycle) {
  const schedule=cycle.startDate ? artStudyWeek(cycle.startDate,filters.week) : null;
  const day=filters.date<filters.today ? filters.date : '';
  const week=schedule?.reviewDate<filters.today ? schedule.startDate : '';
  if (!day && !week) return {};
  const {results=[]}=await db.prepare(`SELECT kind,payload_json FROM art_parent_report_snapshots WHERE student_id=?
    AND ((kind='daily' AND period=?) OR (kind='weekly' AND period=?))`).bind(studentId,day,week).all();
  return Object.fromEntries(results.map(row=>[row.kind,JSON.parse(row.payload_json)]));
}

function historicalDay(current,archive) {
  if (!archive || archive.dayIndex!==current.dayIndex) return current;
  const archived=new Map(archive.subjects.map(row=>[row.subject,row]));
  const subjects=current.subjects.map(row=>{
    const past=archived.get(row.subject);
    archived.delete(row.subject);
    const recitation=!row.recitation?.completed && past?.recitation?.completed ? past.recitation : row.recitation;
    const foundation=!row.foundation?.completed && past?.foundation?.completed ? past.foundation : row.foundation;
    return {...row,recitation,foundation};
  });
  for (const row of archived.values()) {
    if (row.recitation?.completed || row.foundation?.completed) subjects.push(row);
  }
  const tasks=subjects.flatMap(row=>[row.recitation,row.foundation].filter(Boolean));
  const planned=tasks.reduce((sum,row)=>sum+row.planned,0);
  const completed=tasks.reduce((sum,row)=>sum+Math.min(row.planned,row.completed),0);
  return {...current,subjects,planned,completed,percent:planned ? Math.round(completed*100/planned) : null,
    sealed:tasks.length>0 && tasks.every(row=>row.completed>=row.planned && row.light==='green'),
    reviewed:current.reviewed.length ? current.reviewed : archive.reviewed};
}

async function report(request,env,actor,url,now) {
  const requested=url.searchParams.get('studentId') || '';
  if (requested && !identifier.test(requested)) fail(400,'parent_report_query_invalid','学员选择无效。');
  let child;
  let students;
  let mode;
  if (actor) {
    if (actor.role!=='parent') fail(403,'parent_account_required','请使用家长账号查询。');
    const linked=await listRoleStudents(env.DB,actor,'parent');
    students=linked.map(row=>({id:row.studentId,alias:row.displayAlias || row.studentAlias || '学员'}));
    if (students.length===0) return reply({ok:true,mode:'account',students:[],student:null});
    const id=requested || students[0].id;
    if (!students.some(student=>student.id===id)) fail(403,'student_not_assigned','该学员未绑定到当前家长账号。');
    child=await env.DB.prepare(`SELECT ${ART_PARENT_STUDENT_FIELDS} FROM users u ${ART_PARENT_STUDENT_JOINS}
      WHERE u.student_id=? AND u.role='student' AND u.status='active'`).bind(id).first();
    mode='account';
  } else {
    child=await readBound(request,env,now);
    if (!child && !url.search && !fromCookie(request) && !request.headers.has('Authorization') &&
        request.headers.get('X-Mrxu-Session-Probe')==='1') {
      return reply({ok:true,mode:'guest',student:null,students:[]},200,{'Vary':'Cookie, X-Mrxu-Session-Probe'});
    }
    if (!child) noBinding();
    if (requested && requested!==child.student_id) fail(403,'student_not_assigned','该学员未绑定到当前家长页面。');
    students=[parentStudentView(child)];
    mode='bound';
  }
  if (!child) fail(403,'student_not_assigned','该学员未绑定到当前家长页面。');
  const today=dateAt(now);
  const cycle=parentReportCycle(child,today);
  const filters=validateParams(url.searchParams,today,cycle.currentWeek);
  const coordinated=env.ART_COORDINATION==='1';
  if (coordinated && (filters.week>cycle.currentWeek ||
      (filters.date<today && (!cycle.startDate || filters.date<cycle.startDate)) ||
      (url.searchParams.has('week') && (!cycle.startDate || cycle.startDate>today)))) {
    fail(400,'parent_report_query_invalid','请选择开课后至今天的日期或已经开始的教学周。');
  }
  const archive=await closedReports(env.DB,child.student_id,filters,cycle).catch(()=>({}));
  let result;
  let progress;
  try {
    if (coordinated) {
      const first=cycle.startDate && artStudyWeek(cycle.startDate,filters.week).startDate;
      const weekDates=first ? Array.from({length:7},(_,i)=>addDaysIso(first,i)) : [];
      progress=await readRoundOne(env.DB,child,today,null,[filters.date,...weekDates]);
    }
    result=await aggregateArtParentReport(env.DB,child,{...filters,coordinated,bundle:progress?.bundle});
    if (!coordinated) result.daily=historicalDay(result.daily,archive.daily);
    if (archive.weekly) {
      result.weekly.weak=archive.weekly.weak;
      result.weekly.newGreen=Math.max(archive.weekly.newGreen,result.weekly.newGreen);
      result.weekly.wrongCorrected=Math.max(archive.weekly.wrongCorrected,result.weekly.wrongCorrected);
    }
  } catch (error) {
    if (!archive.daily || !archive.weekly) throw error;
    result={today,...cycle,...archive,source:'snapshot'};
  }
  return reply({ok:true,mode,student:parentStudentView(child),students,...result,
    ...(coordinated ? {coordinated:true,roundOne:progress?.roundOne || null} : {})});
}

export async function handleArtParentApi(request,env,services,now=Date.now()) {
  const url=new URL(request.url);
  const path=url.pathname;
  if (!isArtParentApiPath(path)) return null;
  if (!env.DB) return reply({error:'d1_not_configured'},503);
  const method=path===REPORT ? 'GET' : 'POST';
  if (request.method!==method) return reply({error:'method_not_allowed'},405,{Allow:method});
  if (method==='POST' && (!services.sameOrigin(request,url) || request.headers.get('Sec-Fetch-Site')==='cross-site')) {
    return reply({error:'origin_not_allowed'},403);
  }
  try {
    if (path===UNBIND) {
      const child=await readBound(request,env,now);
      if (child) await env.DB.prepare('DELETE FROM art_parent_access_sessions WHERE session_id=?').bind(child.session_id).run();
      return reply({ok:true},200,{'Set-Cookie':cookie()});
    }
    const actor=await services.resolveAccessIdentity(request,env,url);
    return path===BIND ? await bind(request,env,services,actor,now) : await report(request,env,actor,url,now);
  } catch (error) {
    if (!error.status && !(error instanceof SyntaxError)) console.error('Art parent reports',error?.name || 'Error');
    if (error instanceof SyntaxError) return reply({error:'invalid_json',message:'请求格式无效。'},400);
    if (error.status) return reply({error:error.code || 'parent_report_failed',message:error.message},error.status,
      error.status===429 ? {'Retry-After':String(RATE_WINDOW)} : {});
    return reply({error:'parent_report_unavailable',message:'暂时无法读取学情，请稍后重试。'},503);
  }
}

const rosterFilter = `u.role='student' AND u.status='active' AND ${ART_PARENT_STUDY_START_SQL} IS NOT NULL`;

function writeSnapshot(db,studentId,kind,period,payload,stamp) {
  return db.prepare(`INSERT INTO art_parent_report_snapshots(student_id,kind,period,payload_json,captured_at)
    SELECT ?1,?2,?3,?4,?5 WHERE EXISTS(
      SELECT 1 FROM users u JOIN student_profiles p ON p.student_id=u.student_id
      WHERE u.student_id=?1 AND u.role='student' AND u.status='active'
    ) ON CONFLICT(student_id,kind,period) DO NOTHING`)
    .bind(studentId,kind,period,JSON.stringify(payload),stamp).run();
}

export async function captureArtParentReports(env,scheduledTime=Date.now()) {
  if (!env.DB) return {daily:0,weekly:0};
  const db=env.DB, today=dateAt(scheduledTime), yesterday=addDaysIso(today,-1);
  const now=Math.floor(scheduledTime/1000), stamp=new Date(scheduledTime).toISOString();
  const dailyLimit=24, weeklyLimit=12;
  const weekPeriod=`date(${ART_PARENT_STUDY_START_SQL},
    printf('+%d days',7*MIN(29, CAST((julianday(?) - julianday(${ART_PARENT_STUDY_START_SQL}))/7 AS INTEGER)-1)))`;
  const [daily,weekly]=await Promise.all([
    db.prepare(`SELECT ${ART_PARENT_STUDENT_FIELDS} FROM users u ${ART_PARENT_STUDENT_JOINS}
      WHERE ${rosterFilter} AND ${ART_PARENT_STUDY_START_SQL}<=?
        AND julianday(?) - julianday(${ART_PARENT_STUDY_START_SQL}) <210
        AND NOT EXISTS(SELECT 1 FROM art_parent_report_snapshots s WHERE s.student_id=u.student_id AND s.kind='daily' AND s.period=?)
      ORDER BY u.student_id LIMIT ?`).bind(yesterday,yesterday,yesterday,dailyLimit).all(),
    db.prepare(`SELECT ${ART_PARENT_STUDENT_FIELDS},${weekPeriod} AS period FROM users u ${ART_PARENT_STUDENT_JOINS}
      WHERE ${rosterFilter} AND julianday(?) - julianday(${ART_PARENT_STUDY_START_SQL})>=7
        AND NOT EXISTS(SELECT 1 FROM art_parent_report_snapshots s WHERE s.student_id=u.student_id AND s.kind='weekly' AND s.period=${weekPeriod})
      ORDER BY u.student_id LIMIT ?`).bind(today,today,today,weeklyLimit).all()
  ]);
  for (const student of daily.results || []) {
    const report=await aggregateArtParentReport(db,student,{date:yesterday,week:parentReportCycle(student,yesterday).currentWeek,
      today,coordinated:env.ART_COORDINATION==='1'});
    await writeSnapshot(db,student.student_id,'daily',yesterday,report.daily,stamp);
  }
  for (const student of weekly.results || []) {
    const cycle=parentReportCycle(student,today);
    const week=Math.floor(diffDaysIso(cycle.startDate,student.period)/7)+1;
    const report=await aggregateArtParentReport(db,student,{date:yesterday,week,today,coordinated:env.ART_COORDINATION==='1'});
    await writeSnapshot(db,student.student_id,'weekly',student.period,report.weekly,stamp);
  }
  await db.batch([
    db.prepare('DELETE FROM art_parent_access_sessions WHERE expires_at<=?').bind(now),
    db.prepare('DELETE FROM art_parent_bind_rates WHERE time_slot<?').bind(Math.floor(now/RATE_WINDOW)-1),
    db.prepare('DELETE FROM art_parent_report_snapshots WHERE period<?').bind(addDaysIso(today,-230))
  ]);
  return {daily:daily.results?.length || 0,weekly:weekly.results?.length || 0};
}

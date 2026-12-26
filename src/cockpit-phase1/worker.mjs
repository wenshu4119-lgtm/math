// Standalone phase 1 entry. No import or route registration in the production Worker.
import {cookieSession} from '../unified-account-api.mjs';
import {configService,ApiError,requireThat,validateDate,calendar,personal,defaultExam} from './config.mjs';
import {overview,teachers,roster,profile,subjects,studyCalendar} from './scope.mjs';

const root='/api/v1/cockpit/';
const json=(payload,status=200)=>Response.json(payload,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'
}});
function page(rows,params,meta) {
  const offset=Number(params.get('cursor')??0),limit=Number(params.get('limit')??30);
  requireThat(Number.isSafeInteger(offset) && offset>=0 && Number.isInteger(limit) &&
    limit>0 && limit<=100,400,'INVALID_PAGE');
  meta.nextCursor=offset+limit<rows.length ? String(offset+limit) : null;
  meta.total=rows.length;
  return rows.slice(offset,offset+limit);
}

export function createCockpitWorker({local=false,clock=Date.now,withTasks=false}={}) {
  const service=configService({local});
  async function handle(request,db) {
    const url=new URL(request.url), params=url.searchParams;
    requireThat(url.pathname.startsWith(root),404,'NOT_FOUND');
    const route=url.pathname.slice(root.length);
    const actor=await cookieSession(request,db,{readOnly:true});
    requireThat(actor,401,'AUTH_REQUIRED');
    const admin=actor.role==='admin', teacher=actor.role==='teacher';
    requireThat(admin || teacher || actor.role==='student',403,'SCOPE_DENIED');
    const now=clock();
    const plan=/^students\/([^/]+)\/plan$/.exec(route);
    if(plan && ['PATCH','PUT'].includes(request.method)) {
      const data=await service.write(db,actor,request,now,false,plan[1]);
      return json({data,meta:{scope:actor.role}});
    }
    const preview=route==='config/preview' && request.method==='POST';
    if (preview || (route==='config' && request.method==='PUT')) {
      const data=await service.write(db,actor,request,now,preview);
      return json({data,meta:{asOf:Math.floor(now/1000),scope:actor.role}});
    }
    requireThat(request.method==='GET',405,'METHOD_NOT_ALLOWED');
    const {config,today,head}=await service.read(db,now);
    const meta={today,configVersion:config?.configVersion??null,scope:actor.role,
      asOf:Math.floor(now/1000),nextCursor:null,...(admin?{headVersion:head,defaultExamDate:defaultExam(today)}:{})};
    if (route==='config'||plan) {
      const sid=plan?.[1]??params.get('sid')??(actor.role==='student'?actor.studentId:null);
      if(!sid || !config) return json({data:config,meta});
      requireThat(actor.role!=='student'||sid===actor.studentId,403,'SCOPE_DENIED');
      const row=await db.prepare('SELECT * FROM cockpit_plan WHERE student_id=?').bind(sid).first();
      if(admin && plan && !row) return json({data:null,meta});
      requireThat(row && (row.cockpit_enabled===1 || admin&&plan),403,'COCKPIT_DISABLED');
      if (admin && plan && !row.cockpit_enabled && row.first_end>config.examDate)
        return json({data:{startOn:row.start_on,firstEnd:row.first_end,examDate:config.examDate,
          planVersion:row.version,cockpitEnabled:false,issue:'PLAN_AFTER_EXAM'},meta});
      if(teacher) requireThat((await roster(db,{date:today,sid,teacher:actor.accountId})).length,403,'SCOPE_DENIED');
      return json({data:{...personal(config,row),sid,...(admin&&plan?{label:row.label,goalTotal:row.goal_total,budgetOverride:row.budget}: {})},meta});
    }
    requireThat(config,503,'CONFIG_NOT_READY');
    const date=validateDate(params.get('date')??today);
    const subject=params.get('subject');
    requireThat(subject===null || subjects.includes(subject),422,'INVALID_SUBJECT');
    requireThat(!['sid','studentId','accountId','studentAccountId','teacherId','tid','role']
      .some(k=>params.has(k)),403,'SCOPE_DENIED');
    requireThat(params.getAll('subject').length<=1,400,'INVALID_SUBJECT');
    const parts=route.split('/');
    let data;
    if (route==='overview') {
      requireThat(admin,403,'SCOPE_DENIED');
      data=await overview(db,date);
    } else if (route==='teachers' || (parts[0]==='teachers' && parts.length===2 && parts[1])) {
      const tid=parts[1]??null;
      requireThat(admin || (teacher && actor.accountId===tid),403,'SCOPE_DENIED');
      data=await teachers(db,date,subject,tid);
      if (!tid) data=page(data,params,meta);
    } else if (route==='students') {
      requireThat(admin || teacher,403,'SCOPE_DENIED');
      const rows=await roster(db,{date,teacher:teacher?actor.accountId:null,subject});
      const q=params.get('q')?.trim()??'';
      data=page(rows.filter(s=>s.name.includes(q)),params,meta);
    } else if (parts.length===3 && parts[0]==='students' && parts[1] && parts[2]==='calendar') {
      data=await studyCalendar(db,actor,parts[1],subject,config,
        validateDate(params.get('from')??config.calendar.start),
        validateDate(params.get('to')??config.calendar.endInclusive),withTasks);
    } else if (parts[0]==='students' && parts[1] &&
      (parts.length===2 || (parts.length===3 && parts[2]==='paper'))) {
      const paperOnly=parts.length===3;
      if (paperOnly) requireThat(!subject || subject==='math',403,'SCOPE_DENIED');
      data=await profile(db,actor,parts[1],date,paperOnly?'math':subject,config,paperOnly,
        paperOnly ? params.get('paper')??undefined : undefined);
    } else throw new ApiError(404,'NOT_FOUND');
    const members=route==='students'?data:data.students;
    if(Array.isArray(members)) for(const item of members) item.countdown=calendar(today,item.firstEnd,config.examDate);
    return json({data,meta:{...meta,date}});
  }
  return {async fetch(request,{DB}) {
    try {
      return await handle(request,DB.withSession?.('first-primary')??DB);
    } catch (error) {
      if (/STALE_VERSION|cp_version|IDEMPOTENCY_CONFLICT/.test(error.message+' '+error.cause?.message))
        return json({error:{code:error.message.includes('IDEMPOTENCY')?'IDEMPOTENCY_CONFLICT':'STALE_VERSION'}},409);
      const known=error instanceof ApiError;
      return json({error:{code:known ? error.message : 'SOURCE_UNAVAILABLE'}},known ? error.status : 503);
    }
  }};
}

export default createCockpitWorker();

import {sanitizeRecitationMedia} from './art-100d-guards.mjs';
import { listRoleStudents, teacherAssignmentExistsSql } from '../rbac-account-store.mjs';
import { getMembershipAccess, membershipAllows } from './membership-api.mjs';
import { getStudentArtSubjectOverride } from './admin-student-profile.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';
import { putPrivateStudentFile, readPrivateStudentFile } from './student-file-archive.mjs';
import { unzipSync } from './vendor/fflate.mjs';

const LIBRARY='/api/teacher/materials', DETAIL='/api/teacher/learning-detail',
  DRAFTS='/api/teacher/assignment-drafts', INBOX='/api/art/materials';
const subjects=['cn','math','en','hist','geo','politics'];
const maxBytes=10*1024*1024;
const mime={pdf:'application/pdf',jpeg:'image/jpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export const isArtMaterialsPath=path=>[LIBRARY,DETAIL,DRAFTS,INBOX].includes(path);
const fail=(status,message)=>{throw Object.assign(new Error(message),{status,code:'materials_invalid'})};
const assert=(ok,message,status=422)=>{if(!ok)fail(status,message)};
const denied=ok=>assert(ok,'无法访问该科目、学员或资料。',403);
const parse=(raw,fallback=[])=>{try{return JSON.parse(raw)??fallback}catch{return fallback}};
const encode=JSON.stringify;
const now=()=>new Date().toISOString();
const today=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
const first=(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const rows=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results||[];
const optional=async(...args)=>{
  try{return await rows(...args)}catch(error){
    if(/no such table: (?:main\.)?(?:art_daily_variants|art_quiz_attempts|art_100d_review_attempts|art_study_marks|art_classic_(?:assignments|units|releases)|art_100d_review_progress|art_weekly_exams|art_wrong_book)\b/i.test(error.message))return null;
    throw error;
  }
};
const date=value=>{
  assert(typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))
    &&new Date(value).toISOString().slice(0,10)===value,'请选择有效日期。');
  return value;
};
function field(value,limit=160,required=false){
  const str=typeof value==='string'?value.trim():'';
  assert((!required||str)&&str.length<=limit&&!str.includes('\0'),'请检查必填内容和字数。');
  return str;
}
async function digest(value){
  const bytes=typeof value==='string'?new TextEncoder().encode(value):value;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
async function readInput(req,url){
  if(req.method==='GET')return Object.fromEntries(url.searchParams);
  assert(req.method==='POST','仅支持读取或提交。',405);
  const origin=req.headers.get('Origin');
  denied((!origin||origin===url.origin)&&!['cross-site','same-site'].includes(req.headers.get('Sec-Fetch-Site')));
  const type=req.headers.get('Content-Type')||'';
  const form=/^multipart\/form-data\b/i.test(type);
  assert(form||/^application\/json\b/i.test(type),'请选择合法格式的资料。',415);
  const limit=form?maxBytes+131072:131072;
  assert(Number(req.headers.get('Content-Length'))<=limit,'附件最多 10 MB，文字内容请分段。',413);
  // Bound streamed requests too, including clients without Content-Length.
  const reader=req.body?.getReader(),chunks=[];
  assert(reader,'缺少表单内容。');
  let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>limit){await reader.cancel();fail(413,'附件最多 10 MB，文字内容请分段。')}
    chunks.push(value);
  }
  const payload=new Response(new Blob(chunks),{headers:{'Content-Type':type}});
  try{
    if(form){
      const formData=await payload.formData();
      return {...JSON.parse(formData.get('input')),file:formData.get('file')};
    }
    const data=await payload.json();
    if(!data||typeof data!=='object'||Array.isArray(data)||'file' in data)throw new Error();
    return data;
  }catch{fail(400,'提交的资料格式不正确。')}
}
function wordFile(bytes){
  if(bytes.length<100||bytes[0]!==80||bytes[1]!==75||bytes[2]!==3||bytes[3]!==4)return false;
  let count=0,total=0;
  try{
    const files=unzipSync(bytes,{filter:entry=>{
      total+=entry.originalSize;
      if(++count>2048||total>64*1024*1024||/vbaProject|^\/|\.\.\/|word\/embeddings/i.test(entry.name))throw new Error();
      if(!['[Content_Types].xml','word/document.xml'].includes(entry.name))return false;
      if(entry.originalSize>8*1024*1024)throw new Error();
      return true;
    }});
    const decoder=new TextDecoder();
    return /wordprocessingml\.document\.main\+xml/.test(decoder.decode(files['[Content_Types].xml']))&&
      /<(?:\w+:)?document\b/.test(decoder.decode(files['word/document.xml']));
  }catch{return false}
}
async function validateFile(file){
  assert(file?.size>0&&file.size<=maxBytes,'请选择 10 MB 以内的非空文件。',413);
  const name=field(file.name,160,true).replace(/[\\/\x00-\x1f:*?"<>|\u202a-\u202e\u2066-\u2069]/gu,'_');
  const ext=name.split('.').pop().toLowerCase();
  assert(name.includes('.')&&Object.hasOwn(mime,ext)&&(!file.type||[mime[ext],'application/octet-stream'].includes(file.type)),'仅支持 PDF、DOCX、JPEG、PNG、WebP。',415);
  const bytes=new Uint8Array(await file.arrayBuffer());
  const sig=(offset,...nums)=>nums.every((n,i)=>bytes[i+offset]===n);
  const ascii=(start,end)=>String.fromCharCode(...bytes.slice(start,end));
  const valid=ext==='pdf'?ascii(0,5)==='%PDF-'&&ascii(-1024).includes('%%EOF'):
    ext==='docx'?wordFile(bytes):
    ext==='png'?sig(0,137,80,78,71,13,10,26,10)&&ascii(12,16)==='IHDR'&&ascii(-8,-4)==='IEND':
    ext==='webp'?ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(ascii(12,16)):
    bytes.length>=20&&sig(0,255,216,255)&&sig(bytes.length-2,255,217);
  assert(valid,'文件内容与格式不符，或包含不支持的嵌入对象。',415);
  return {name,bytes,hash:await digest(bytes)};
}
function privateStore(env){
  assert(env.ART_QUIZ_ANSWERS?.get&&env.ART_QUIZ_ANSWERS.put&&env.ART_QUIZ_ANSWERS.delete,'私有资料存储暂不可用。',503);
  return {...env,DOWNLOADS_BUCKET:env.ART_QUIZ_ANSWERS};
}
async function download(env,row){
  assert(row?.file_key?.startsWith('art-materials/v1/'),'未找到附件。',404);
  const store=privateStore(env);
  const object=await store.DOWNLOADS_BUCKET.get(row.file_key);
  assert(object,'未找到附件。',404);
  const bytes=await readPrivateStudentFile(store,row.file_key,object);
  return new Response(bytes,{headers:{...noStore,'Content-Type':mime[row.file_name.split('.').pop().toLowerCase()],
    'Content-Security-Policy':"default-src 'none'; sandbox",
    'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.file_name).replace(/'/g,'%27')}});
}
async function teacherScope(db,actor,input){
  // A legacy account without a subject-specific assignment cannot publish, even from an old tab.
  denied(actor.role==='teacher'&&actor.sessionAccount&&actor.accountId);
  const teacher=actor.accountId,subject=input.subjectKey;
  assert(subjects.includes(subject),'请选择任教科目。');
  const authorized=(await listRoleStudents(db,actor,'teacher')).filter(s=>s.assignedSubjectKeys?.includes(subject));
  const candidates=encode(authorized.map(s=>s.studentId));
  const artProfiles=await rows(db,`SELECT student_id,selected_subjects_json FROM art_student_profiles
    WHERE student_id IN (SELECT value FROM json_each(?)) AND is_demo=0 AND study_mode='full_time'
    ORDER BY updated_at,created_at,profile_id`,candidates);
  const profiles=new Map(artProfiles.map(p=>[p.student_id,parse(p.selected_subjects_json)]));
  const overrides=new Map();
  try{
    for(const r of await rows(db,`SELECT student_id,art_subjects_json FROM student_admin_settings
      WHERE student_id IN (SELECT value FROM json_each(?)) AND art_subjects_json IS NOT NULL`,candidates))
      overrides.set(r.student_id,parse(r.art_subjects_json));
  }catch(error){
    if(!/no such table: (?:main\.)?student_admin_settings\b/i.test(error.message))throw error;
  }
  const all=authorized.filter(s=>{
    if(!profiles.has(s.studentId)&&s.learnerCategory!=='art_full'&&!['art','art_culture'].includes(s.gradeBand)&&s.stage!=='art_culture')return false;
    const selected=overrides.get(s.studentId)??[s.enrolledSubjectKeys,profiles.get(s.studentId)].find(a=>Array.isArray(a)&&a.length);
    return !selected||selected.includes(subject)||selected.includes(['语文','数学','英语','历史','地理','政治'][subjects.indexOf(subject)]);
  });
  const roster=all.map(s=>({id:s.studentId,name:s.displayAlias||s.studentId}));
  const permitted=new Set(roster.map(r=>r.id));
  const classes=await rows(db,`SELECT c.id,c.name,json_group_array(m.student_id) members FROM art_material_classes c
    JOIN art_material_members m ON m.class_id=c.id WHERE c.teacher_id=? AND c.subject_key=? GROUP BY c.id ORDER BY c.created_at DESC`,teacher,subject);
  const groups=classes.map(c=>({...c,members:parse(c.members)})).filter(c=>c.members.length&&c.members.every(id=>permitted.has(id)));
  const group=input.classId?groups.find(c=>c.id===input.classId):null;
  const ids=input.classId?group?.members:[input.studentId];
  denied(ids?.length&&ids.every(id=>permitted.has(id)));
  return {db,teacher,subject,roster,permitted,groups,ids,group,idsJson:encode(ids)};
}
const validForAll=`NOT EXISTS (SELECT 1 FROM json_each(?) person WHERE NOT `+
  teacherAssignmentExistsSql('person.value','?')+')';
const bindScope=ctx=>[ctx.idsJson,ctx.teacher,ctx.subject];
async function createClass(ctx,input){
  const {db,teacher,subject,permitted}=ctx;
  const name=field(input.name,40,true),members=input.members;
  assert(Array.isArray(members)&&members.length&&members.length<=60&&new Set(members).size===members.length,'请选择 1 至 60 位本科在读学员。');
  denied(members.every(id=>permitted.has(id)));
  const id=crypto.randomUUID(),list=encode(members);
  await db.batch([
    db.prepare(`INSERT INTO art_material_classes(id,teacher_id,subject_key,name,created_at)
      SELECT ?,?,?,?,? WHERE ` +validForAll+' ON CONFLICT DO NOTHING').bind(id,teacher,subject,name,now(),list,teacher,subject),
    db.prepare(`INSERT INTO art_material_members(class_id,student_id)
      SELECT ?,value FROM json_each(?) WHERE EXISTS (SELECT 1 FROM art_material_classes WHERE id=?)`).bind(id,list,id)
  ]);
  const row=await first(db,'SELECT id FROM art_material_classes WHERE teacher_id=? AND subject_key=? AND name=?',teacher,subject,name);
  denied(row);
  if(row.id!==id){
    const old=ctx.groups.find(c=>c.id===row.id);
    assert(old&&old.members.length===members.length&&members.every(m=>old.members.includes(m)),'班级名已使用，请另取名称。',409);
  }
  return {classId:row.id};
}
const checkPoint=async({db,subject},point)=>{
  const row=await first(db,`SELECT title FROM manual_nodes WHERE stage='senior' AND subject_key=? AND node_id=?`,subject,field(point,200,true));
  assert(row,'请选择本科已有考点。');
  return row;
};
async function lessons({db,subject,idsJson},day){
  return rows(db,`SELECT user_id,lesson_id,lesson_number,status FROM user_lesson_plans
    WHERE user_id IN (SELECT value FROM json_each(?)) AND subject=? AND lesson_date=? AND stage='senior'
    ORDER BY lesson_number,lesson_id`,idsJson,subject,day);
}
async function checkLesson(ctx,day,lessonId,taught){
  const list=await lessons(ctx,day);
  if(lessonId){
    const row=list.find(l=>l.lesson_id===lessonId);
    denied(ctx.ids.length===1&&row&&row.status!=='cancelled');
    assert(!taught||row.status==='done','请先完成该课次，预排课不能插队。',409);
  }else if(taught){
    assert(!list.length,'当天有排课，请按学员选择已完成的课次，不可绕过课次确认。',409);
  }
}
// A teacher chooses the work, not a particular day's fragment. A batch alone
// cannot grant eligibility if the work is incomplete, disabled or out of scope.
const activeClassics=`WITH available AS (
  SELECT u.work_key,u.unit_id,u.title,u.part,u.parts,u.node_id,u.tier,u.ordinal,
    row_number() OVER (PARTITION BY u.unit_id ORDER BY u.revision DESC) latest
  FROM art_classic_units u JOIN art_classic_releases r USING(batch_key)
  WHERE u.subject_key='cn' AND r.enabled=1
    AND r.unit_count=(SELECT COUNT(*) FROM art_classic_units x WHERE x.batch_key=r.batch_key)
  ) SELECT work_key AS id,CASE WHEN work_key='w02' AND COUNT(DISTINCT part)=1 AND MAX(parts)=3 THEN title||'（课标第一选段）' ELSE title END AS title,
    node_id AS nodeId,tier,MIN(ordinal) AS sortOrder
    FROM available WHERE latest=1 AND (
      (work_key GLOB 'x[0-9][0-9]' AND tier=2 AND node_id='senior_cn_c13_i2') OR
      (work_key GLOB '[ws][0-9][0-9]' AND tier=1 AND node_id='senior_cn_c13_i1')
    ) GROUP BY work_key,title,node_id,tier
    HAVING MIN(part)=1 AND MAX(parts)=MIN(parts) AND (COUNT(DISTINCT part)=MAX(parts)
      OR (work_key='w02' AND MAX(parts)=3 AND MAX(part)=1 AND MIN(unit_id)='w02-1'))
    ORDER BY CASE work_key WHEN 's01' THEN 0 WHEN 'w02' THEN 1 ELSE 2 END,tier,sortOrder,work_key`;
async function classicList({db,subject}){
  if(subject!=='cn')return [];
  const list=await optional(db,activeClassics);
  return list?.length?list:[
    {id:'s01',title:'念奴娇·赤壁怀古',nodeId:'senior_cn_c13_i1',preview:true},
    {id:'w02',title:'劝学',nodeId:'senior_cn_c13_i1',preview:true}
  ];
}
async function markTaught(ctx,input){
  const {db,teacher,subject,idsJson}=ctx;
  const day=date(input.lessonDate),lesson=field(input.lessonId),point=field(input.pointId,200,true),key=field(input.classicKey);
  assert(day<=today(),'不能将未来课程标为已讲。');
  if(key){
    const work=(await classicList(ctx)).find(c=>c.id===key&&!c.preview);
    assert(work&&(work.nodeId===point||point==='senior_cn_c13_i4'),'请选择已启用且与考点一致的篇目。');
  }
  await checkPoint(ctx,point);
  await checkLesson(ctx,day,lesson,true);
  const current=key?' AND EXISTS (SELECT 1 FROM ('+activeClassics+') WHERE id=? AND (nodeId=? OR ?=\'senior_cn_c13_i4\'))':'';
  const write=await db.prepare(`INSERT INTO art_taught_points(teacher_id,student_id,subject_key,lesson_date,lesson_id,point_id,classic_key,created_at)
    SELECT ?,value,?,?,?,?,?,? FROM json_each(?) WHERE `+validForAll+current+` ON CONFLICT DO NOTHING`)
    .bind(teacher,subject,day,lesson,point,key,now(),idsJson,...bindScope(ctx),...(key?[key,point,point]:[])).run();
  if(!write.meta?.changes){
    const saved=await first(db,`SELECT count(*) n FROM art_taught_points WHERE teacher_id=? AND subject_key=? AND lesson_date=?
      AND lesson_id=? AND point_id=? AND classic_key=? AND student_id IN (SELECT value FROM json_each(?))`,
      teacher,subject,day,lesson,point,key,idsJson);
    assert(saved.n===ctx.ids.length,'授权或篇目状态已变化，请重新读取。',409);
  }
  return {taught:true};
}

// Every material is an immutable version. Draft questions and answers are strictly per recipient.
async function owned(ctx,id){
  const {db,teacher,subject,permitted}=ctx;
  const row=await first(db,`SELECT v.*,json_group_array(d.student_id) recipients,MIN(d.sent_at) sent_at
    FROM art_material_versions v JOIN art_material_deliveries d ON d.material_id=v.id
    WHERE v.id=? AND v.subject_key=? AND v.teacher_id=? GROUP BY v.id`,field(id),subject,teacher);
  denied(row&&parse(row.recipients).every(student=>permitted.has(student)));
  return row;
}
const sameRecipients=(ctx,row)=>row.class_id===(ctx.group?.id||'')&&parse(row.recipients).length===ctx.ids.length&&
  parse(row.recipients).every(id=>ctx.ids.includes(id));
async function saveVersion(env,ctx,input){
  const {db,subject,teacher,idsJson}=ctx;
  const title=field(input.title,120,true),body=field(input.body,12000),homework=field(input.homework,8000);
  const day=date(input.lessonDate),lesson=field(input.lessonId),point=field(input.pointId,200,true);
  const token=field(input.requestId,100,true);
  assert(/^[a-z0-9_-]{10,100}$/i.test(token),'请重新打开表单。');
  await checkPoint(ctx,point);
  await checkLesson(ctx,day,lesson,false);
  const parent=input.parentId?await owned(ctx,input.parentId):null;
  const file=input.file?await validateFile(input.file):null;
  const keep=parent?.file_key&&input.keepAttachment===true&&!file;
  assert(body||homework||file||keep,'请填写讲义、作业或添加附件。');
  const material=[subject,ctx.group?.id||'',day,lesson,point,title,body,homework,parent?.id||''];
  const fingerprint=await digest(encode([material,[...ctx.ids].sort(),file?.hash,file?.name,!!keep]));
  const lookup=()=>first(db,'SELECT id,fingerprint FROM art_material_versions WHERE teacher_id=? AND request_id=?',teacher,token);
  const replay=async previous=>{
    assert(previous?.fingerprint===fingerprint,'本次请求已保存其他内容，请核对版本。',409);
    const row=await owned(ctx,previous.id);
    denied(sameRecipients(ctx,row));
    return {id:previous.id,replayed:true};
  };
  const prior=await lookup();
  if(prior)return replay(prior);
  const id=crypto.randomUUID(),key=file?'art-materials/v1/'+id+'.bin':keep?parent.file_key:'';
  const name=file?.name||(keep?parent.file_name:''),size=file?.bytes.length||(keep?parent.file_size:0);
  const cleanup=file?await putPrivateStudentFile(privateStore(env),key,file.bytes):null;
  try{
    await db.batch([
      db.prepare(`INSERT INTO art_material_versions(id,teacher_id,subject_key,class_id,lesson_date,lesson_id,point_id,
        title,body,homework,parent_id,file_key,file_name,file_size,request_id,fingerprint,created_at)
        SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE `+validForAll+' ON CONFLICT DO NOTHING')
        .bind(id,teacher,...material,key,name,size,token,fingerprint,now(),...bindScope(ctx)),
      db.prepare(`INSERT INTO art_material_deliveries(material_id,student_id) SELECT ?,value FROM json_each(?)
        WHERE EXISTS(SELECT 1 FROM art_material_versions WHERE id=?)`).bind(id,idsJson,id)
    ]);
  }catch(error){
    // If the database reply was lost, don't delete a potentially committed file.
    const stored=await lookup();
    if(stored?.id!==id&&cleanup)await cleanup().catch(()=>{});
    if(stored)return replay(stored);
    throw error;
  }
  const stored=await lookup();
  if(stored?.id!==id&&cleanup)await cleanup().catch(()=>{});
  denied(stored);
  return stored.id===id?{id}:replay(stored);
}
async function publish(ctx,input){
  const {db,teacher,subject,idsJson}=ctx;
  const row=await owned(ctx,input.id);
  denied(sameRecipients(ctx,row));
  if(row.sent_at)return {id:row.id,sent:true,replayed:true};
  await checkLesson(ctx,row.lesson_date,row.lesson_id,false);
  const extras=input.draftIds??[];
  assert(Array.isArray(extras)&&extras.length<=50&&extras.every(x=>typeof x==='string'&&x.length<100)&&new Set(extras).size===extras.length,
    '每份作业最多加 50 条，不能重复选择。');
  const guard=`teacher_id=? AND subject_key=? AND target='homework' AND consumed_by=''
    AND student_id IN (SELECT value FROM json_each(?)) AND id IN (SELECT value FROM json_each(?))`;
  const args=[teacher,subject,idsJson,encode(extras)];
  await db.batch([
    db.prepare(`UPDATE art_material_deliveries SET sent_at=?,extras_json=(
      SELECT json_group_array(json_object('id',a.id,'prompt',a.prompt,'questionId',a.question_id,'pointId',a.point_id))
      FROM art_assignment_drafts a WHERE a.student_id=art_material_deliveries.student_id AND `+guard+`)
      WHERE material_id=? AND sent_at='' AND (SELECT COUNT(*) FROM art_assignment_drafts WHERE `+guard+`)=? AND `+validForAll)
      .bind(now(),...args,row.id,...args,extras.length,...bindScope(ctx)),
    db.prepare(`UPDATE art_assignment_drafts SET consumed_by=? WHERE `+guard+`
      AND EXISTS (SELECT 1 FROM art_material_deliveries d,json_each(d.extras_json) j WHERE d.material_id=?
        AND d.student_id=art_assignment_drafts.student_id AND d.sent_at<>'' AND json_extract(j.value,'$.id')=art_assignment_drafts.id)`)
      .bind(row.id,...args,row.id)
  ]);
  const result=await owned(ctx,row.id);
  assert(result.sent_at,'收件人或草稿已发生变化，请重新核对。',409);
  return {id:row.id,sent:true};
}
// Attach only student-facing question artwork for already authorized rows.
// Never follow a URL from a stored answer, teacher draft or uploaded markup.
async function attachQuestionImages(db,subject,list){
  const ids=[...new Set(list.filter(r=>r.prompt?.includes('{{image:')).map(r=>r.questionId||r.question_id).filter(Boolean))];
  if(!ids.length)return;
  const media=await rows(db,`SELECT item_id id,student_images images,'100d' course FROM art_100d_items
      WHERE subject_key=?1 AND item_id IN (SELECT value FROM json_each(?2))
    UNION ALL SELECT question_id,images,'120d' FROM art_120d_questions
      WHERE subject_key=?1 AND question_id IN (SELECT value FROM json_each(?2))`,subject,encode(ids));
  const byId=new Map();
  for(const row of media){
    const raw=parse(row.images);
    if(!Array.isArray(raw))continue;
    const images=raw.map(entry=>{
      const value=typeof entry==='string'?entry:entry?.key||entry?.url;
      const name=String(value||'').replace(/^https:\/\/(?:art\.)?mrxu\.uk\//,'/').replace(/^\/?(?:api\/v1\/)?art-(?:100d|120d)\/(?:images\/)?/,'');
      return /^[a-f0-9]{64}\.webp$/.test(name)?'/api/v1/art-'+row.course+'/images/'+name:'';
    });
    byId.set(row.id,row.course==='100d'?sanitizeRecitationMedia('',images).images:images);
  }
  for(const item of list){
    const images=byId.get(item.questionId||item.question_id);
    if(images?.length)item.images=images;
  }
}
async function library(ctx,input){
  const {db,teacher,subject,idsJson,roster,groups,permitted,ids}=ctx;
  const day=date(input.lessonDate||today());
  const offset=Math.max(0,Math.min(100000,Number.parseInt(input.offset,10)||0));
  const [points,history,drafts,taught,plans,classics]=await Promise.all([
    rows(db,`SELECT node_id id,title FROM manual_nodes WHERE stage='senior' AND subject_key=? AND node_level IN (2,3)
      ORDER BY sort_order,node_id`,subject),
    rows(db,`SELECT v.id,v.title,v.body,v.homework,v.point_id,v.file_name,v.lesson_date,v.lesson_id,v.class_id,
      MIN(d.sent_at) sent_at,json_group_array(d.student_id) recipients FROM art_material_versions v
      JOIN art_material_deliveries d ON d.material_id=v.id
      WHERE v.teacher_id=? AND v.subject_key=? GROUP BY v.id ORDER BY v.created_at DESC,v.id LIMIT 21 OFFSET ?`,teacher,subject,offset),
    rows(db,`SELECT id,target,student_id,prompt,question_id,point_id FROM art_assignment_drafts
      WHERE teacher_id=? AND subject_key=? AND student_id IN (SELECT value FROM json_each(?)) AND consumed_by=''
      ORDER BY created_at DESC LIMIT 100`,teacher,subject,idsJson),
    rows(db,`SELECT student_id,point_id,classic_key FROM art_taught_points WHERE teacher_id=? AND subject_key=?
      AND student_id IN (SELECT value FROM json_each(?)) AND lesson_date=?`,teacher,subject,idsJson,day),
    lessons(ctx,day),classicList(ctx)
  ]);
  await attachQuestionImages(db,subject,drafts);
  const accessible=history.slice(0,20).filter(row=>parse(row.recipients).every(id=>permitted.has(id)));
  return {roster,groups,points,drafts,taught,lessons:plans,ids,classics,
    history:accessible.map(row=>({...row,recipients:parse(row.recipients),ownedSelection:sameRecipients(ctx,row)})),
    offset,more:history.length>20};
}

async function student(ctx,req,env,input){
  const {actor,db}=ctx;
  const id=actor.studentId;
  denied(actor.role==='student'&&actor.accountId&&id&&id!=='stu_v2_local'&&!id.startsWith('guest_')&&!actor.trial&&!actor.shared);
  const access=await getMembershipAccess(db,actor);
  const account=await first(db,`SELECT u.subject_keys_json,u.user_scene,u.grade_band,p.stage,
      (SELECT selected_subjects_json FROM art_student_profiles WHERE student_id=p.student_id AND is_demo=0 AND study_mode='full_time'
        ORDER BY updated_at DESC LIMIT 1) selected_subjects_json
    FROM student_profiles p JOIN users u ON u.student_id=p.student_id AND u.status='active' AND u.role='student'
    WHERE p.student_id=?`,id);
  denied(access.premium&&account&&(['art','art_culture'].includes(account.grade_band)||account.stage==='art_culture'||
    ['art_full','full_time'].includes(account.user_scene)||account.selected_subjects_json));
  const selection=(await getStudentArtSubjectOverride(db,id))??
    [parse(account.subject_keys_json),parse(account.selected_subjects_json)].find(a=>Array.isArray(a)&&a.length);
  const allowed=subjects.filter((key,i)=>membershipAllows(access,'art',key)&&(!selection||selection.includes(key)||
    selection.includes(['语文','数学','英语','历史','地理','政治'][i])));
  denied(allowed.length);
  await rejectOtherArtQuiz(db,id,'materials',today());
  const target=field(input.id);
  const offset=Math.max(0,Math.min(100000,Number.parseInt(input.offset,10)||0));
  const list=await rows(db,`SELECT v.id,v.subject_key,v.title,v.body,v.homework,v.file_name,v.file_key,v.lesson_date,
      n.title point_title,d.sent_at,d.extras_json,s.answer,s.submitted_at
    FROM art_material_deliveries d JOIN art_material_versions v ON d.material_id=v.id
    LEFT JOIN manual_nodes n ON n.node_id=v.point_id AND n.subject_key=v.subject_key
    LEFT JOIN art_material_submissions s ON s.material_id=d.material_id AND s.student_id=d.student_id
    WHERE d.student_id=? AND d.sent_at<>'' AND v.subject_key IN (SELECT value FROM json_each(?))
      AND (?='' OR d.material_id=?) ORDER BY d.sent_at DESC,v.id LIMIT 21 OFFSET ?`,id,encode(allowed),target,target,target?0:offset);
  if(target)denied(list.length===1);
  if(req.method==='GET'){
    if(input.download==='1'){denied(target);return download(env,list[0])}
    return {materials:list.slice(0,20).map(({file_key,extras_json,...item})=>({...item,extras:parse(extras_json).map(x=>x.prompt)})),
      offset,more:list.length>20};
  }
  const answer=field(input.answer,8000,true);
  assert(target&&(list[0].homework||parse(list[0].extras_json).length),'这份资料没有待交作业。');
  await db.prepare(`INSERT INTO art_material_submissions(id,material_id,student_id,answer,submitted_at)
    SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM art_material_deliveries WHERE material_id=? AND student_id=? AND sent_at<>'')
    ON CONFLICT(material_id,student_id) DO NOTHING`)
    .bind(crypto.randomUUID(),target,id,answer,now(),target,id).run();
  const saved=await first(db,'SELECT answer,submitted_at FROM art_material_submissions WHERE material_id=? AND student_id=?',target,id);
  assert(saved?.answer===answer,'已收到另一版作答，本次没有覆盖。',409);
  return {submittedAt:saved.submitted_at};
}

// Look up a candidate again on the server. A browser can identify an event but never supply a prompt or a student's answer.
function submitted(item){
  if(Array.isArray(item.parts)&&item.parts.length&&item.parts.some(p=>p?.submitted!=null))
    return item.parts.map(p=>p?.submitted??'未填').join(' ／ ');
  const raw=item.submitted??item.studentAnswer??item.userAnswer;
  return Array.isArray(raw)?raw.join(' ／ '):typeof raw==='string'||typeof raw==='number'?String(raw):'';
}
const sources={
  quiz:`SELECT student_id,attempt_id ref,course,mode,day_index,result_json,submitted_at FROM art_quiz_attempts
    WHERE state='submitted' AND date(submitted_at,'+8 hours')=?`,
  review:`SELECT student_id,attempt_id ref,course,mode,day_index,result_json,submitted_at FROM art_100d_review_attempts
    WHERE state='submitted' AND date(submitted_at,'+8 hours')=?`,
  weekly:`SELECT student_id,exam_id ref,practice,week_index,result_json,submitted_at,question_snapshot_json snapshot
    FROM art_weekly_exams WHERE status IN ('graded','awaiting_review') AND date(submitted_at,'+8 hours')=?`,
  variant:`SELECT student_id,attempt_id ref,day_index,result_json,submitted_at,snapshot_json snapshot
    FROM art_daily_variants WHERE result_json IS NOT NULL AND date(submitted_at,'+8 hours')=?`,
  study:`SELECT student_id,course,item_id,day_index,learned_at FROM art_study_marks WHERE date(learned_at,'+8 hours')=?`,
  classic:`SELECT a.student_id,a.assignment_id,a.kind,a.unit_id,a.status,a.answer_json,a.correct,a.total,a.submitted_at,
    u.title,u.part,u.node_id,json_extract(u.payload_json,'$.prompt') prompt,
    json_extract(u.payload_json,'$.advanced[1]') choices,a.level
    FROM art_classic_assignments a JOIN art_classic_units u USING(unit_id,revision,subject_key)
    WHERE (date(a.submitted_at,'+8 hours')=?1 OR (a.status='assigned' AND a.study_date=?1))`,
  old:`SELECT student_id,acceptance_id,results_json,submitted_at FROM teacher_dispatch_acceptances WHERE date(submitted_at,'+8 hours')=?`,
  homework:`SELECT d.student_id,d.material_id,d.extras_json,v.title,v.homework,v.point_id,s.answer,s.submitted_at
    FROM art_material_deliveries d JOIN art_material_versions v ON d.material_id=v.id
    LEFT JOIN art_material_submissions s USING(material_id,student_id) WHERE d.sent_at<>'' AND
    (date(s.submitted_at,'+8 hours')=?1 OR (s.id IS NULL AND v.lesson_date=?1)) AND (v.homework<>'' OR d.extras_json<>'[]')`,
  manual:`SELECT user_id student_id,id,question_id,node_id,is_correct,created_at FROM user_question_logs
    WHERE stage='senior' AND date(created_at,'+8 hours')=? AND subject=? AND user_id IN (SELECT value FROM json_each(?))`,
  weak:`SELECT p.student_id,p.node_id,p.completed_count,p.wrong_count,p.updated_at,n.title FROM student_manual_progress p
    JOIN manual_nodes n ON n.node_id=p.node_id WHERE n.stage='senior' AND p.light_status IN ('red','yellow')
    AND date(p.updated_at,'+8 hours')<=?`,
  wrong:`SELECT p.student_id,w.wrong_id,w.q_id,w.manual_node_id,w.last_wrong_date,w.node_title,w.wrong_count
    FROM art_wrong_book w JOIN art_student_profiles p ON p.profile_id=w.profile_id
    WHERE w.status NOT IN ('passed','cleared','resolved') AND w.last_wrong_date<=?`
};
for(const course of ['100d','120d','100d_review']){
  sources['paper'+course]='SELECT student_id,day_index,total,wrong_ids,last_attempt_on FROM art_'+course+
    "_progress WHERE last_attempt_on=? AND (last_submission_json IS NULL OR json_extract(last_submission_json,'$.mode')='paper')";
}
async function learning(ctx,input){
  const {db,idsJson,subject}=ctx;
  const day=date(input.date||today());
  const unavailable=[],events=[];
  const sourceRows=await Promise.all(Object.entries(sources).map(async([type,query])=>{
    const prefix={classic:'a.',homework:'d.',weak:'p.',wrong:'p.'}[type]||'';
    const col={weak:'n.subject_key',wrong:'w.subject_key',homework:'v.subject_key'}[type]||prefix+'subject_key';
    const scope=type==='manual'?'':' AND '+col+'=? AND '+prefix+'student_id IN (SELECT value FROM json_each(?))';
    const result=await optional(db,query+scope+' LIMIT 501',day,subject,idsJson);
    if(!result)unavailable.push(type);
    if(result?.length===501)unavailable.push(type+'-limit');
    return [type,result?.slice(0,500)||[]];
  }));
  const add=(studentId,kind,sourceId,time,label,prompt,answer,result,weak=false,questionId='',pointId='')=>{
    if(!ctx.ids.includes(studentId))return;
    events.push({studentId,kind,sourceId:String(sourceId),time,label,prompt:String(prompt||'').slice(0,5000),
      answer:answer||'未留存原答',result,weak,questionId:String(questionId||'').replace(/^part:\d+:/,''),pointId:String(pointId||'')});
  };
  for(const [kind,list] of sourceRows)for(const r of list){
    const id=r.student_id;
    if(['quiz','review','weekly','variant'].includes(kind)){
      const data=parse(r.result_json,{}),raw=parse(r.snapshot),snapshot=Array.isArray(raw)?raw:raw.items||[];
      const label=kind==='weekly'?(r.practice?'周测随练':'正式周测')+' · 第'+r.week_index+'周':
        (kind==='variant'?'分层加练':r.course==='120d'?'基础训练':kind==='review'?'背诵复习':'知识背诵')+
        ' · 第'+r.day_index+'天'+(r.mode==='wrong_only'?' · 错题复测':r.mode==='full_retry'?' · 重测':data.short?' · 短练':'');
      const items=Array.isArray(data.items)?data.items:[];
      if(!items.length)add(id,kind,r.ref,r.submitted_at,label,'本次成绩','',data.total?data.correct+' / '+data.total:'已提交');
      for(const item of items){
        if(item.carriedForward)continue;
        const q=snapshot.find(q=>q.id===item.id)||{};
        const pending=item.graded===false||item.correct==null;
        const options=(q.options||item.options||[]).map(o=>typeof o==='string'?o:o?.text||'').join('　');
        add(id,kind,r.ref,r.submitted_at,label,[(item.stem||item.content||q.stem),options].filter(Boolean).join('\n'),
          submitted(item),pending?'待批阅':item.correct?'正确':'待复习',!pending&&!item.correct,item.id,item.nodeId||q.nodeId);
      }
    }else if(kind==='study'){
      add(id,kind,r.item_id,r.learned_at,r.course==='120d'?'练习学习':'知识背诵','', '仅有学习标记','已学习',false,r.item_id);
    }else if(kind==='classic'){
      const answer=parse(r.answer_json,{});
      const done=r.status==='submitted';
      const value=answer.answers||answer.submitted||answer;
      if(done&&r.level==='advanced'&&Array.isArray(value)&&value.length){
        const selected=value.pop();
        value.push('进阶选择 · '+(parse(r.choices)[Number(selected)]??selected));
      }
      add(id,kind,r.assignment_id,r.submitted_at||day,'古诗文'+(r.kind==='retest'?'复测':'背诵'),
        r.title+' · 第'+r.part+'段'+(r.prompt?'\n'+r.prompt:''),done?(Array.isArray(value)?value.join(' ／ '):encode(value)):'尚未提交',
        done?r.correct+' / '+r.total:'待提交',done&&r.correct<r.total,r.unit_id,r.node_id);
    }else if(kind==='old'){
      for(const node of parse(r.results_json)){
        const marks=Array.isArray(node.items)&&node.items.length?node.items:[node];
        for(const item of marks){
          const right=item.correct??item.isCorrect??node.passed;
          add(id,kind,r.acceptance_id,r.submitted_at,'课堂验收 · '+(node.nodeTitle||''),item.stem,submitted(item),
            right?'已通过':'需复讲',right===false,item.qId||item.id,node.nodeId);
        }
      }
    }else if(kind==='homework'){
      const extras=parse(r.extras_json).map(e=>e.prompt);
      add(id,kind,r.material_id,r.submitted_at||day,'老师作业 · '+r.title,[r.homework,...extras].join('\n'),
        r.answer||'尚未提交',r.submitted_at?'已提交':'待提交',false,'',r.point_id);
    }else if(kind==='manual'){
      add(id,kind,r.id,r.created_at,'题库训练','','',r.is_correct?'正确':'待复习',!r.is_correct,r.question_id,r.node_id);
    }else if(kind==='weak'){
      add(id,kind,r.node_id,r.updated_at,'当前薄弱考点','复习考点 · '+r.title,'',
        '已做 '+r.completed_count+'，错 '+r.wrong_count,true,'',r.node_id);
    }else if(kind==='wrong'){
      add(id,kind,r.wrong_id,r.last_wrong_date,'错题本 · '+r.node_title,'','','累计错 '+r.wrong_count+' 次',true,r.q_id,r.manual_node_id);
    }else{
      const wrong=parse(r.wrong_ids),label=(kind==='paper120d'?'基础训练':'知识背诵')+' · 纸笔第'+r.day_index+'天';
      add(id,kind,r.day_index,r.last_attempt_on,label,'本次成绩','',(r.total-wrong.length)+' / '+r.total);
      for(const key of wrong)add(id,kind,r.day_index,r.last_attempt_on,label,'','','错题',true,key);
    }
  }
  const ids=[...new Set(events.filter(e=>e.questionId&&!e.prompt).map(e=>e.questionId))];
  if(ids.length){
    const filter=' IN (SELECT value FROM json_each(?1)) AND subject_key=?2';
    const bank=await rows(db,`SELECT item_id id,student_test_content stem,'[]' opts FROM art_100d_items WHERE item_id`+filter+
      ' UNION ALL SELECT question_id,stem,options FROM art_120d_questions WHERE question_id'+filter+
      " UNION ALL SELECT q_id,stem_text,options_json FROM question_bank WHERE stage='senior' AND q_id"+filter,encode(ids),subject);
    const byId=new Map(bank.map(r=>[r.id,r]));
    for(const e of events)if(!e.prompt&&e.questionId){
      const q=byId.get(e.questionId);
      e.prompt=q?[q.stem, ...parse(q.opts).map(o=>typeof o==='string'?o:o?.text)].filter(Boolean).join('\n').slice(0,5000):
        '请复习原题 '+e.questionId;
    }
  }
  // Never return teacher reference solutions or unpublished test snapshots.
  events.sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  const offset=Math.max(0,Number.parseInt(input.offset,10)||0);
  const page=events.slice(offset,offset+60);
  await attachQuestionImages(db,subject,page);
  return {date:day,events:page,offset,total:events.length,unavailable};
}
async function addDraft(ctx,input){
  const {db,subject,teacher}=ctx;
  const target=input.target;
  assert(['weekly','homework'].includes(target),'请选择作业或周测。');
  const {events}=await learning(ctx,input);
  const e=events.find(e=>e.weak&&e.studentId===input.ownerId&&e.kind===input.kind&&e.sourceId===input.sourceId&&
    e.questionId===input.questionId&&e.pointId===input.pointId);
  assert(e&&(e.questionId||e.pointId),'没有找到可加入的错题或考点，请刷新。',409);
  const key=[teacher,e.studentId,subject,target,e.kind,e.sourceId,e.pointId,e.questionId];
  await db.prepare(`INSERT INTO art_assignment_drafts(id,teacher_id,student_id,subject_key,target,source_kind,source_id,
    point_id,question_id,prompt,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE `+validForAll+' ON CONFLICT DO NOTHING')
    .bind(crypto.randomUUID(),...key,e.prompt,now(),...bindScope(ctx)).run();
  const saved=await first(db,`SELECT id FROM art_assignment_drafts WHERE teacher_id=? AND student_id=? AND subject_key=?
    AND target=? AND source_kind=? AND source_id=? AND point_id=? AND question_id=? AND consumed_by=''`,...key);
  denied(saved);
  return {id:saved.id,target};
}
async function route(request,env,actor){
  const url=new URL(request.url),path=url.pathname,write=request.method==='POST';
  assert(isArtMaterialsPath(path),'没有找到此接口。',404);
  assert(actor,'请先登录个人账号。',401);
  denied(!actor.shared&&!actor.trial&&!actor.courseSandbox&&actor.role===(path===INBOX?'student':'teacher'));
  const input=await readInput(request,url);
  if(path===INBOX)return student({actor,db:env.DB},request,env,input);
  const ctx=await teacherScope(env.DB,actor,input);
  if(path===DETAIL&&!write)return learning(ctx,input);
  if(path===DRAFTS&&write)return addDraft(ctx,input);
  if(path!==LIBRARY)fail(405,'不支持此操作。');
  if(!write)return input.download==='1'?download(env,await owned(ctx,input.id)):library(ctx,input);
  if(input.action==='class')return createClass(ctx,input);
  if(input.action==='save')return saveVersion(env,ctx,input);
  if(input.action==='publish')return publish(ctx,input);
  if(input.action==='taught')return markTaught(ctx,input);
  fail(422,'请选择资料操作。');
}
export async function handleArtMaterials(request,env,actor){
  try{
    const result=await route(request,env,actor);
    return result instanceof Response?result:Response.json({ok:true,...result},{headers:noStore});
  }catch(error){
    const status=error.status||503;
    if(!error.status)console.error('art-materials',error.name);
    return Response.json({error:error.code||'materials_unavailable',message:status>=500?
      '教学资料暂不可用，请保留当前输入并稍后重试。':error.message},{status,headers:noStore});
  }
}


// Admin-only, read-only daily preview. No enrollment, quiz, task or receipt APIs.
import {savedSprint,focusSlots,prioritize} from './cockpit-live/sprint.mjs';
import {scoreSources,nextMidnight} from './cockpit-live/score-sources.mjs';
import {teachingRows,previewSchedule,teacherErrors,markExplained,scoreIssues,answerOf,studyText,cleanText,media,makeBrief,linkHandouts} from './cockpit-live/teaching.mjs';
import {studentSetup,inheritedSubjects,accessNotice} from './cockpit-live/activation.mjs';
import {cookieSession} from './unified-account-api.mjs';
import {isMainSiteHost} from './site-shell.mjs';
import {ART_FOUNDATION_QUESTION_SQL} from '../qbank-practice.mjs';
import {courseScopes} from './cockpit-live/course-desk.mjs';
import {artCycleAt} from './art-study-cycle.mjs';
import {TRAINING} from './art-training-calendar.mjs';
import {progress,fillCourse,measure,origin,variantState} from './target-progress.mjs';
import {fiveDesk} from './cockpit-live/five-rollout.mjs';
import {shanghaiDay} from './cockpit-phase1/config.mjs';
import {mathPaper} from './cockpit-phase1/paper.mjs';
import {mathChoices} from './cockpit-live/math-catalog.mjs';
import {taskMode} from './cockpit-live/task-note.mjs';
import {mathRule,MATH_SLOTS,cardVolume} from './cockpit-live/math-slot-map.mjs';
import {projectedBookings} from './cockpit-live/weekly-source.mjs';
import {getTeacherClassroomLights} from '../teacher-classroom-store.mjs';
import {gradedBlindScores} from './blind-scores.mjs';

const names={math:'数学',cn:'语文',en:'英语',geo:'地理',hist:'历史',politics:'政治',phys:'物理',chem:'化学',bio:'生物'};
const short=k=>({physics:'phys',chemistry:'chem',biology:'bio'})[k]||k;
const parse=(s,fallback=[])=>{try{return JSON.parse(s)??fallback}catch{return fallback}};
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const blocked=x=>/(新定义|第\s*19\s*题)/.test(x||'');
const groups=['背诵卡','匹配题','错题复盘'];
const textOf=x=>typeof x==='string'?x:x?.text||x?.content||'';
const present=x=>Array.isArray(x)?x.some(present):x!=null&&String(x).trim()!=='';

// A missing response record is not evidence that the student left a question blank.
function verdict(item,offline){
  if(!item||offline||item.graded===false||item.correct===true)return '待核对';
  if(item.unanswered===true||item.unanswered===1)return '未作答';
  if(item.unanswered===false||item.unanswered===0)return '答错';
  if(item.parts?.length&&item.parts.every(p=>Object.hasOwn(p,'submitted')))
    return item.parts.some(p=>present(p.submitted))?'答错':'未作答';
  if(Object.hasOwn(item,'submitted'))return present(item.submitted)?'答错':'未作答';
  return '待核对';
}

async function mistakes(all,sid){
  const rows=await all(`SELECT m.id mid,m.version,m.streak,m.checked_on,m.pending_answer IS NOT NULL waiting,m.kind,m.subject,m.item,m.attempt,m.slot,m.last_on,m.occurrences,q.grading_mode type,
    q.sequence,q.module,q.stem,q.images,q.options,q.answer,q.analysis,q.solution_images,e.detail_analysis_json,m.pending_answer,
    coalesce(e.linked_cards_json,json_extract(e.detail_analysis_json,'$.linked_cards')) links,
    ca.answer_json classicAnswers,cu.payload_json classic,ca.level classicLevel,cu.title classicTitle,
    (SELECT v.value FROM json_each(dv.snapshot_json,'$.items') v WHERE v.value->>'$.id'=m.item LIMIT 1) variant,
    (SELECT av.value FROM json_each(coalesce(ga.answers_json,ma.answers_json)) av WHERE av.key=coalesce(g.question_id,b.question_id) LIMIT 1) examAnswer,
    (SELECT 1 FROM json_each(ga.handwriting_json) hw WHERE hw.key=g.question_id LIMIT 1) ink,
    w.mode,(SELECT j.value FROM json_each(w.question_snapshot_json) j WHERE j.value->>'$.id'=m.item LIMIT 1) snapshot,
    (SELECT j.value FROM json_each(coalesce(a.result_json,r.result_json,w.result_json,dv.result_json),'$.items') j
      WHERE j.value->>'$.id'=m.item OR (j.value->>'$.id' GLOB 'part:[0-9]*:*' AND substr(j.value->>'$.id',-length(m.item)-1)=':'||m.item) LIMIT 1) result,
    coalesce(g.question_json,b.question_json) paper
    FROM art_mistakes m
    LEFT JOIN art_120d_questions q ON m.kind='120d' AND q.question_id=m.item
    LEFT JOIN art_120d_explanations e ON e.question_id=q.question_id
    LEFT JOIN art_quiz_attempts a ON a.student_id=m.student_id AND a.attempt_id=m.attempt AND a.course=m.kind AND a.state='submitted'
    LEFT JOIN art_100d_review_attempts r ON m.kind='100d' AND r.student_id=m.student_id AND r.attempt_id=m.attempt AND r.state='submitted'
    LEFT JOIN art_weekly_exams w ON m.kind='weekly' AND w.student_id=m.student_id AND w.exam_id=m.attempt
    LEFT JOIN art_gaokao_weekly_wrongs g ON m.kind='gaokao' AND g.student_id=m.student_id AND g.attempt_id=m.attempt AND g.question_id=m.item
    LEFT JOIN art_mock_wrong_questions b ON m.kind='mock' AND b.student_id=m.student_id AND b.attempt_id=m.attempt AND b.wrong_key=m.item
    LEFT JOIN art_mock_attempts ma ON ma.attempt_id=b.attempt_id AND ma.student_id=m.student_id AND ma.status='graded'
    LEFT JOIN art_gaokao_weekly_attempts ga ON ga.attempt_id=g.attempt_id AND ga.student_id=m.student_id AND ga.status='graded'
    LEFT JOIN art_daily_variants dv ON m.kind='variant' AND dv.attempt_id=m.attempt AND dv.student_id=m.student_id AND dv.submitted_at IS NOT NULL
    LEFT JOIN art_classic_assignments ca ON m.kind='classic' AND ca.assignment_id=m.attempt AND ca.student_id=m.student_id AND ca.unit_id=m.item AND ca.status='submitted'
    LEFT JOIN art_classic_units cu ON cu.unit_id=ca.unit_id AND cu.revision=ca.revision
    WHERE m.student_id=?
    ORDER BY m.streak=2,m.occurrences DESC,m.last_on DESC,m.id`,sid);
  const bank=await all(`WITH ranked AS (
    SELECT question_id item,subject,is_correct,row_number() OVER(PARTITION BY question_id ORDER BY created_at DESC,rowid DESC) n
    FROM user_question_logs WHERE user_id=?1)
    SELECT item,subject,'qbank' kind FROM ranked l WHERE n=1 AND is_correct=0
    AND NOT EXISTS(SELECT 1 FROM art_mistakes m WHERE student_id=?1 AND m.item=l.item AND m.kind='qbank')`,sid);
  const backfill=await all(`SELECT w.q_id item,w.subject_key subject,'backfill' kind,w.node_title label
    FROM art_wrong_book w JOIN art_student_profiles p ON p.profile_id=w.profile_id
    WHERE p.student_id=?1 AND p.is_demo=0 AND w.status<>'cleared' AND w.wrong_count>0
      AND NOT EXISTS(SELECT 1 FROM art_mistakes m WHERE m.student_id=?1 AND m.kind='backfill' AND m.item=w.q_id)
    ORDER BY w.last_wrong_date DESC`,sid);
  return [...rows,...bank,...backfill].map(m=>{
    const item=parse(m.result,null);
    const classic=parse(m.classic,null);
    const source=parse(m.snapshot,null)||parse(m.variant,null)||parse(m.paper,{});
    const advanced=classic&&m.classicLevel==='advanced';
    const answer=advanced?[...classic.answers,String.fromCharCode(65+Number(classic.advanced[2]))]:classic?.answers;
    const original=m.ink?'手写作答（请核对原卷）':cleanText(parse(m.classicAnswers,[]))||cleanText(m.examAnswer);
    const reason=original?'答错':verdict(item,m.mode==='offline');
    const label=m.classicTitle||m.label||m.module||source.module||source.section||item?.chapter||({handout:'讲义回填',backfill:'回填错题',qbank:'考点练习',classic:'古诗文',variant:'变式练习'}[m.kind]||'');
    return {mid:m.mid,checked:m.checked_on,occurrences:m.occurrences,version:m.version,streak:m.streak,last:m.last_on,waiting:m.waiting,type:m.type,kind:m.kind,id:m.item,subject:short(m.subject),day:m.slot,seq:m.sequence,label,reason,
      response:m.pending_answer||original||answerOf(item),answer:answer||m.answer||item?.expected||source.answer||source.expected||item?.teacherContent||item?.parts?.map(p=>p.expected),
      analysis:m.analysis||studyText(m.detail_analysis_json)||source.analysis||source.explanation||item?.analysis,
      solutionImages:m.solution_images,
      number:source.parentNumber||source.number,stem:classic?classic.prompt+(advanced?' '+classic.advanced[0]:''):m.stem||source.stem||item?.content,
      options:m.options||JSON.stringify(advanced?classic.advanced[1]:source.options||source.choices||[]),images:m.images,
      cards:parse(m.links).filter(x=>x?.id?.startsWith('art-100d:')).map(x=>x.id.slice(9))};
  });
}

async function weaknesses(db,all,sid){
  const [tests,lessons]=await Promise.all([gradedBlindScores(db,sid),getTeacherClassroomLights(db,sid)]);
  const observed=[...lessons,...tests].map(x=>[x.nodeId,x.subjectKey,x.nextLight||x.light,x.recordedAt||x.updatedAt]);
  return all(`WITH states(node,title,subject,light,ts,locked) AS (
    SELECT j.value->>0,coalesce(n.title,j.value->>0),j.value->>1,j.value->>2,j.value->>3,0
    FROM json_each(?2) j LEFT JOIN manual_nodes n ON n.node_id=(j.value->>0)
    UNION ALL
    SELECT n.node_id node,n.node_title title,n.subject_key subject,n.current_light light,n.updated_at ts,n.locked_gray locked
    FROM art_node_light_table n JOIN art_student_profiles p USING(profile_id) WHERE p.student_id=?1 AND p.is_demo=0
    UNION ALL SELECT p.node_id,n.title,n.subject_key,p.light_status,p.updated_at,0
      FROM student_manual_progress p JOIN manual_nodes n USING(node_id) WHERE p.student_id=?1
    UNION ALL SELECT p.node_id,coalesce(n.title,p.node_id),p.subject,p.light,p.last_attempt_at,0
      FROM user_qbank_node_progress p LEFT JOIN manual_nodes n USING(node_id) WHERE p.user_id=?1 AND p.attempts>0
    ), latest AS (SELECT *,row_number() OVER(PARTITION BY subject,node ORDER BY julianday(ts) DESC) rn FROM states)
    SELECT node,title,subject,light FROM latest WHERE rn=1 AND locked=0 AND light IN ('red','yellow')
      ORDER BY light='red' DESC,ts DESC,node LIMIT 10`,sid,JSON.stringify(observed));
}

// Pick two contrasting sets of actual weak points. A form choice always wins.
async function defaults(all,roster){
  if(roster.length<2)return roster.map(u=>u.sid);
  const features=await all(`SELECT DISTINCT m.student_id sid,m.subject||':'||m.kind||':'||
      coalesce(q.module,c.chapter,m.item) item FROM art_mistakes m
    LEFT JOIN art_120d_questions q ON m.kind='120d' AND q.question_id=m.item
    LEFT JOIN art_100d_items c ON m.kind='100d' AND c.item_id=m.item
    WHERE m.streak<2
    UNION SELECT student_id,node_id FROM student_manual_progress WHERE light_status IN ('red','yellow')
    UNION SELECT user_id,node_id FROM user_qbank_node_progress WHERE light IN ('red','yellow')
    UNION SELECT p.student_id,n.node_id FROM art_student_profiles p JOIN art_node_light_table n USING(profile_id)
      WHERE p.is_demo=0 AND n.locked_gray=0 AND n.current_light IN ('red','yellow')
    UNION SELECT e.student_id,'slot:'||e.slot_id FROM cockpit_score_estimate e JOIN cockpit_slot s USING(slot_id)
      WHERE e.subject='math' AND s.question_no<19 AND e.manual_points<s.points AND NOT EXISTS
        (SELECT 1 FROM cockpit_score_estimate b WHERE b.student_id=e.student_id AND b.subject=e.subject
          AND b.slot_id=e.slot_id AND b.version>e.version)`);
  const sets=new Map(roster.map(u=>[u.sid,new Set()]));
  for(const r of features)sets.get(r.sid)?.add(r.item);
  const sorted=[...sets].sort((a,b)=>b[1].size-a[1].size);
  const [first,...others]=sorted;
  const distance=([,items])=>{
    if(!items.size)return -1;
    const shared=[...items].filter(id=>first[1].has(id)).length;
    return 1-shared/(first[1].size+items.size-shared);
  };
  others.sort((a,b)=>distance(b)-distance(a)||b[1].size-a[1].size);
  return [first[0],others[0][0]];
}

const concise=value=>String(value||'').replace(/^专题[^·•｜|]{1,40}[·•｜|]\s*/,'')
  .replace(/^考点\s*[0-9一二三四五六七八九十]+[\s、.：:]*/,'').trim()||'原题';
function optionLine(v,i){
  const raw=String(textOf(v)).trim();
  const tag=String(v?.label||v?.key||'').trim().match(/^[A-H]/i)?.[0]||
    raw.match(/^([A-H])\s*[.．、:：)）]/i)?.[1]||String.fromCharCode(65+i);
  const label=tag.toUpperCase();
  const clean=raw.replace(new RegExp('^(?:'+label+'\\s*[.．、:：)）]\\s*)+','i'),'');
  return label+'. '+clean;
}
const signature=q=>String(q.stem||'').normalize('NFKC').replace(/\s/g,'')+
  (q.images&&q.images!=='[]'?q.images:'');
function uniqueQuestions(list,source={}){
  const ids=new Set([source.id]),sigs=new Set([signature(source)]),sem=new Set([source.sig]);
  return list.filter(q=>{
    if(!q.id||ids.has(q.id)||!signature(q)||sigs.has(signature(q))||q.sig&&sem.has(q.sig)||blocked(q.stem))return false;
    ids.add(q.id);sigs.add(signature(q));if(q.sig)sem.add(q.sig);
    return true;
  });
}

// Original checks use the course's Beijing date. Count only the current
// consecutive run after the last miss, never page views or reading flags.
function originalDays(m,checks){
  const days=new Set();
  for(const c of checks){
    if(c.mistake_id!==m.mid||c.day<=m.last||c.version>=m.version)continue;
    if(!c.correct)days.clear();
    else if(c.verified)days.add(c.day);
  }
  return Math.min(2,m.streak||0,days.size);
}
function reviewState(m,checks,pool,cases){
  const days=originalDays(m,checks);
  const assigned=cases.filter(x=>x.subject===m.subject&&m.mid&&x.date>=m.last&&
    (x.wrong==='mistake:'+m.mid||x.wrong===m.key||m.kind==='100d'&&x.wrong==='card:'+m.id));
  const valid=uniqueQuestions(assigned,m);
  const stock=uniqueQuestions([...pool,...valid.filter(v=>v.same)],m).length;
  const pending=m.waiting||assigned.some(v=>!v.closed||!v.passed);
  // A verified, source-linked set must be complete. Merely finding enough
  // inventory or two green questions elsewhere never proves completion.
  const complete=days===2&&!pending&&valid.length>=2&&valid.length===assigned.length&&
    valid.every(v=>v.same&&v.passed&&v.closed);
  const state=complete?'消灯过关':stock<2?'待补题':pending?'待核验':days<2?'待复测':'变式待通过';
  return {state,days,stock,passed:valid.filter(v=>v.same&&v.passed).length,complete};
}

async function proof(all,sid,day){
  const checks=await all(`SELECT x.mistake_id,x.day,x.version,x.correct,
    (x.grader IN ('paper','auto') OR EXISTS(SELECT 1 FROM users u WHERE u.id=x.grader AND u.role IN ('teacher','admin'))) verified
    FROM art_mistake_checks x WHERE x.student_id=? AND x.day<=? ORDER BY x.version`,sid,day);
  const cases=await all(`SELECT t.subject,t.slot_id,t.note,c.wrong_key wrong,cv.closed,
    date(c.red_at,'unixepoch','+8 hours') date,q.q_id id,q.stem_text stem,q.semantic_sig sig,
    q.manual_node_id node,q.question_type type,q.review_status status,q.subject_key k,
    v.light='green' AND v.completed_at>c.corrected_at AND v.submitted_at>=v.assigned_at AND v.completed_at>=v.submitted_at
      AND v.result_ref IS NOT NULL AND trim(coalesce(v.answer_text,''))<>'' passed
    FROM cockpit_task t JOIN cockpit_correction c USING(task_id) JOIN cockpit_v_correction cv ON cv.case_id=c.case_id
    LEFT JOIN cockpit_variant v ON v.case_id=c.case_id
    LEFT JOIN question_bank q ON v.question_key LIKE 'bank:%' AND q.q_id=substr(v.question_key,6)
    WHERE t.student_id=? AND t.state='released'`,sid);
  return {checks,cases};
}

function place(windows,busy,remaining){
  const gaps=[];
  for(const [start,end] of windows){
    let at=start;
    for(const {a,b} of busy){
      if(a>=end||b<=at)continue;
      if(a>at)gaps.push([at,a]);
      at=Math.max(at,b);
    }
    if(at<end)gaps.push([at,end]);
  }
  return tasks=>{
    // Pick in priority order. A 1-minute tail may be closed by exchanging
    // a regular filler, never by dropping an error or a teacher selection.
    const ranked=[...tasks].sort((a,b)=>a.rank-b.rank);
    const selected=new Set();
    for(const task of ranked){
      if(task.minutes<=remaining){selected.add(task);remaining-=task.minutes;}
    }
    if(remaining===1){
      const filler=[...selected].reverse().filter(t=>t.rank===3&&!t.done);
      const alt=ranked.filter(t=>!selected.has(t)&&t.rank===3);
      const two=filler.find(t=>t.minutes===2),three=filler.find(t=>t.minutes===3);
      const a=alt.find(t=>t.minutes===3),b=alt.filter(t=>t.minutes===2);
      if(two&&a){selected.delete(two);selected.add(a);}
      else if(three&&b.length>=2){selected.delete(three);selected.add(b[0]);selected.add(b[1]);}
    }
    const scheduled=[];
    for(const t of tasks.sort((a,b)=>a.group-b.group||a.rank-b.rank)){
      const gap=selected.has(t)&&gaps.find(([a,b])=>b-a>=t.minutes);
      if(!gap){scheduled.push({...t,extra:true,time:'选做'});continue;}
      t.time=hh(gap[0])+'–'+hh(gap[0]+t.minutes);
      gap[0]+=t.minutes;
      scheduled.push(t);
    }
    return scheduled;
  };
}

async function daily(db,all,user,day,now=Date.now(),forTeacher=false){ 
  const sid=user.sid;
  const subjects=new Set(parse(user.subjects).map(short));
  const accepts=k=>!!names[short(k)]&&(!subjects.size||subjects.has(short(k)));
  const [info]=await all(`SELECT coalesce(r.minutes,p.budget,c.budget,120) budget,c.windows_json windows,c.exam_date exam,
    p.first_end firstEnd,e.start_date cards,f.start_date drills FROM (SELECT ? sid) x
    LEFT JOIN cockpit_plan p ON p.student_id=x.sid LEFT JOIN cp_rollout r ON r.student_id=x.sid
    LEFT JOIN art_100d_enrollments e ON e.student_id=x.sid LEFT JOIN art_120d_enrollments f ON f.student_id=x.sid
    LEFT JOIN cockpit_config c ON c.version=(SELECT version FROM cockpit_config WHERE effective_on<=? ORDER BY effective_on DESC,version DESC LIMIT 1)`,sid,day);
  const fixed=await all(`SELECT s.start_min a,s.end_min b,t.item_keys,t.track,t.task_id id,
    EXISTS(SELECT 1 FROM cockpit_submission sub WHERE sub.task_id=t.task_id) done FROM cockpit_task t JOIN cockpit_segment s USING(task_id)
    WHERE t.student_id=? AND t.day=? AND t.state='released' ORDER BY s.start_min`,sid,day);
  const lessons=await all(`SELECT start_minute a,end_minute b FROM ${projectedBookings(day,day)}
    WHERE student_id=? AND lesson_date=?`,sid,day);
  const busy=[...fixed,...lessons].sort((a,b)=>a.a-b.a);
  const budget=Math.max(0,info.budget-fixed.reduce((n,t)=>n+t.b-t.a,0));
  const schedule=place(parse(info.windows,[[510,750],[840,1110],[1170,1230]]),busy,budget);
  const reserved=new Set(fixed.flatMap(x=>parse(x.item_keys)));
  const pending=[],seen=new Set(),must=[];
  const p=await progress(all,sid,day,info);
  let priority=1;
  function add(group,key,subject,title,why,content,options,images,kind,detail={}){
    const minutes=[2,3,3][group];
    if(!accepts(subject)||seen.has(key)||reserved.has(key)||p.paused.has(short(subject))||pending.length>=340)return false;
    if(short(subject)==='math'&&blocked(title+' '+content))return false;
    const media=parse(images).map(x=>typeof x==='string'?x:x?.key||x?.url||'')
      .map(x=>x.split('/').at(-1)).filter(x=>/^[0-9a-f]{64}\.webp$/.test(x))
      .map(x=>'/api/v1/art-'+kind+'/images/'+x);
    if(!content&&!media.length)return false;
    pending.push({group,key,sub:short(subject),rawSubject:subject,subject:names[short(subject)],kind,title,why,content,
      options:parse(options),media,minutes,rank:priority,done:p.done.has(key),state:p.status.get(key),...detail});
    seen.add(key);
    return true;
  }
  const [wrong,weak]=await Promise.all([mistakes(all,sid),weaknesses(db,all,sid)]);
  const linked=wrong.flatMap(m=>m.kind==='100d'?[m.id]:m.cards);
  const cards=linked.length?await all(`SELECT item_id id,subject_key k,sequence,day_index d,chapter,volume,teacher_recite_content content,student_test_content prompt,teacher_images images,student_images tests
    FROM art_100d_items WHERE item_id IN (SELECT value FROM json_each(?))`,JSON.stringify(linked)):[];
  const bankIds=wrong.filter(m=>['qbank','backfill'].includes(m.kind)).map(m=>m.id);
  const bank=bankIds.length?await all(`SELECT q.q_id id,q.subject_key k,n.title,q.stem_text stem,q.options_json options,q.semantic_sig sig,q.manual_node_id node,q.question_type type,q.stage,q.answer_text answer,q.analysis_text analysis,q.math_study_json study
    FROM question_bank q LEFT JOIN manual_nodes n ON n.node_id=q.manual_node_id WHERE q.q_id IN (SELECT value FROM json_each(?))
      AND q.review_status IN ('approved','verified')`,JSON.stringify(bankIds)):[];
  const readCards={has:id=>p.read.has('card:'+id)};
  function card(c,why){
    if(c)add(0,'card:'+c.id,c.k,concise(c.chapter)+' · '+c.sequence,why,c.content,null,c.images,'100d',{day:c.d,seq:c.sequence,read:readCards.has(c.id)});
  }
  const roundIds=new Set([...p.rounds.values()].flatMap(map=>[...map.keys()]));
  for(const m of wrong)if(m.kind==='qbank'&&p.status.get('bank:'+m.id)==='答错')m.reason='答错';
  const needs=wrong.filter(m=>!(m.kind==='qbank'&&roundIds.has(m.id))).filter(m=>accepts(m.subject)&&!(m.subject==='math'&&(blocked(m.label+' '+m.stem)||/^19(?:\D|$)/.test(String(m.number)))));
  const lights=weak.filter(w=>accepts(w.subject)&&!(w.subject==='math'&&blocked(w.title)));
  const scores=await scoreSources(db,sid,nextMidnight(day));
  const board=accepts('math')?await mathPaper(db,sid,day,undefined,scores):null;
  scoreIssues(p,scores,board);
  const sprint=board&&!board.unpublished?await savedSprint(db,sid):null;
  const targets=sprint?prioritize(board.slots,focusSlots(board.slots,sprint.settings,day,info.firstEnd,info.exam))
    .filter(s=>mathRule(s.slotId)&&!mathRule(s.slotId).blocked):
    board&&!board.unpublished?board.slots.filter(s=>s.number!==19&&s.gain>0&&mathRule(s.slotId)&&!mathRule(s.slotId).blocked)
    .sort((a,b)=>a.tier-b.tier||b.gain-a.gain||a.number-b.number):[];
  // Read only exact curriculum links. Never match using a broad chapter substring.
  const {checks,cases}=await proof(all,sid,day);
  const tags=needs.length?await all(`SELECT item_id id,subject_key k,source_type kind,node_ids_json nodes
    FROM art_subject_question_tags WHERE approved=1 AND mixed=0 AND item_id IN (SELECT value FROM json_each(?))`,
    JSON.stringify(needs.map(x=>x.id))):[];
  const nodes=new Set([...tags.flatMap(x=>parse(x.nodes)),...bank.map(x=>x.node),...lights.map(x=>x.node)].filter(Boolean));
  const candidates=nodes.size?await all(`SELECT * FROM (SELECT q_id id,manual_node_id node,subject_key k,stage,semantic_sig sig,
    question_type type,stem_text stem,options_json options,variant_of_id original,
    row_number() OVER(PARTITION BY manual_node_id,question_type ORDER BY is_variant DESC,q_id) rn
    FROM question_bank WHERE manual_node_id IN (SELECT value FROM json_each(?))
    AND review_status IN ('approved','verified') AND length(trim(stem_text))>0)
    WHERE rn<=12 ORDER BY rn,id`,JSON.stringify([...nodes])):[];
  const byCard=linked.length?await all(`SELECT q.question_id id,q.subject_key k,q.sequence,q.training_day d,
    q.module,q.grading_mode type,q.stem,q.options,q.images,substr(j.value->>'$.id',10) card
    FROM ${TRAINING} q JOIN art_120d_explanations e ON e.question_id=q.question_id,
      json_each(coalesce(e.linked_cards_json,json_extract(e.detail_analysis_json,'$.linked_cards'))) j
    WHERE j.value->>'$.id' IN (SELECT 'art-100d:'||value FROM json_each(?)) ORDER BY q.sequence`,JSON.stringify(linked)):[];
  const gaps=new Set(),completed=[],sources=new Set(needs.map(m=>m.id));
  const useBank=(q,title,reason)=>add(1,'bank:'+q.id,q.k,title,reason,q.stem,q.options,null,'qbank',{node:q.node,stage:q.stage});
  const useBase=(q,reason)=>add(1,'base:'+q.id,q.k,concise(q.module)+' · '+q.sequence,reason,q.stem,q.options,q.images,'120d',{day:q.d,seq:q.sequence});
  const mapped=new Map();
  async function mappedVariants(m,c){
    if(m.subject!=='math'||!['100d','120d'].includes(m.kind))return [];
    const ids=Object.keys(MATH_SLOTS).filter(id=>{
      const rule=mathRule(id);
      if(rule.blocked)return false;
      return c?rule.cards.includes(c.sequence)&&cardVolume(c.sequence)===c.volume:rule.modules.includes(m.label);
    });
    // An ambiguous module does not uniquely identify a paper skill.
    if(ids.length!==1)return [];
    const slotId=ids[0];
    if(!mapped.has(slotId)){
      const choices=await mathChoices({all},{sid,slotId,source:'assignment',matchMode:'same'});
      mapped.set(slotId,choices.length?await all(`SELECT q_id id,subject_key k,manual_node_id node,stage,semantic_sig sig,
        question_type type,stem_text stem,options_json options FROM question_bank WHERE subject_key='math'
        AND review_status IN ('approved','verified') AND q_id IN (SELECT value FROM json_each(?)) ORDER BY q_id`,
        JSON.stringify(choices.map(x=>x.key.slice(5)))):[]);
    }
    return mapped.get(slotId);
  }
  let incomplete=0;
  needs.sort((a,b)=>Number(p.rounds.has(origin(b)))-Number(p.rounds.has(origin(a)))||
    Number(b.streak===2)-Number(a.streak===2)||Number(p.taught.has(origin(b)))-Number(p.taught.has(origin(a))));
  for(const m of needs){
    const c=m.kind==='100d'&&cards.find(c=>c.id===m.id&&short(c.k)===m.subject);
    const q=['qbank','backfill'].includes(m.kind)&&bank.find(q=>q.id===m.id&&short(q.k)===m.subject);
    const label=concise(m.label||q?.title||c?.chapter);
    const n=m.seq||c?.sequence||m.number;
    const title=label+(n?' · '+n:'');
    const why=m.reason==='未作答'?'上次未作答，今天补做这道题。':m.reason==='答错'?'上次答错了，重做时核对关键一步。':'缺少原答证据，先核对这道题。';
    const key=m.kind==='120d'?'base:':q?'bank:':'review:';
    const noSource=!m.stem&&!q?.stem&&!c?.prompt&&!parse(m.images).length;
    if(noSource){incomplete++;gaps.add(label);}
    const exactNodes=tags.filter(x=>x.id===m.id&&x.kind===m.kind&&short(x.k)===m.subject).flatMap(x=>parse(x.nodes));
    if(q?.node)exactNodes.push(q.node);
    const source={...m,stem:m.stem||q?.stem||c?.prompt,sig:q?.sig,key:key+m.id};
    if(m.subject==='math'&&blocked(source.stem+' '+label))continue;
    const same=x=>short(x.k)===m.subject&&exactNodes.includes(x.node)&&(!q||q.type===x.type)&&!blocked(x.stem);
    const ownRound=p.rounds.get(origin(m));
    const pool=exactNodes.length?candidates.filter(same):await mappedVariants(m,c);
    const matches=uniqueQuestions(pool.filter(x=>!sources.has(x.id)&&(!roundIds.has(x.id)||ownRound?.has(x.id))),source);
    const related=uniqueQuestions(byCard.filter(x=>short(x.k)===m.subject&&!sources.has(x.id)&&
      (c?x.card===c.id:m.cards.includes(x.card)&&m.type===x.type&&x.module===m.label)),source);
    const linkedCases=cases.map(v=>({...v,same:same(v)&&['approved','verified'].includes(v.status)&&
      taskMode(v)==='same'&&(!v.slot_id||mathRule(v.slot_id)?.type===v.type&&!mathRule(v.slot_id)?.blocked)}));
    const evidence=origin(m);
    // Shared cards alone support study suggestions, never formal mastery.
    const candidatesForReview=matches;
    const variants=variantState(m,candidatesForReview,p);
    const status=reviewState(source,checks,candidatesForReview,linkedCases);
    const assigned=variants.filter(v=>v.passed||v.pending||v.failed||v.open);
    const unresolved=assigned.some(v=>!v.passed)||[...(ownRound?.keys()||[])].some(id=>!assigned.some(v=>v.id===id));
    const failed=assigned.filter(v=>v.failed);
    const enough=assigned.filter(v=>v.passed).length>=2&&
      [...(p.rounds.get(evidence)?.keys()||[])].every(id=>assigned.some(v=>v.id===id));
    const openCase=linkedCases.some(v=>v.subject===m.subject&&v.date>=m.last&&
      (v.wrong==='mistake:'+m.mid||v.wrong===source.key||v.wrong==='card:'+m.id)&&(!v.closed||!v.passed||!v.same));
    const waiting=m.waiting||assigned.some(v=>v.pending)||openCase;
    status.complete=status.days===2&&!unresolved&&!waiting&&(status.complete||enough);
    status.passed=Math.max(status.passed,assigned.filter(v=>v.passed).length);
    status.state=status.complete?'真过关消灯':waiting?'待核验':status.days===2?
      status.stock<2?'原题 2/2 变式待补':failed.length?'变式再错':'原题 2/2 · 继续变式':
      status.days===1?'原题 1/2 观察中':m.reason;
    if(status.complete){
      completed.push(title);
      for(const v of assigned.filter(v=>v.passed&&v.day===day))add(1,v.key,m.subject,label+' · 同类变式','今天已通过独立作答核验。',v.stem,v.options,v.images,'qbank',
        {rank:0,state:'真过关消灯',done:true,day:v.d,seq:v.seq,node:v.node,stage:v.stage});
      continue;
    }
    const lessonEvidence=failed.length?JSON.stringify(['failed',evidence,...failed.map(v=>v.receipt).sort()]):evidence;
    const taught=p.taught.has(lessonEvidence);
    const issue={subject:m.subject,title,why,reason:m.reason,evidence:lessonEvidence,taught,state:status.state,
      failed:failed.length,failedStems:failed.map(v=>v.stem),day:m.day,seq:n,stem:source.stem,images:m.images||c?.tests,kind:m.kind};
    if(forTeacher){
      const refs=c?[c.id]:m.cards;
      const variantsForClass=matches.filter(v=>!p.status.has('bank:'+v.id)&&!reserved.has('bank:'+v.id));
      Object.assign(issue,{response:m.reason==='未作答'?'未作答':cleanText(m.response),
        answer:cleanText(m.answer)||q?.answer||c?.content||'',
        analysis:cleanText(m.analysis)||q?.analysis||studyText(q?.study),
        options:parse(m.options&&m.options!=='[]'?m.options:q?.options),
        pictures:media(m.images||c?.tests,c?'100d':'120d'),solutions:media(m.solutionImages||c?.images,c?'100d':'120d'),
        cards:cards.filter(k=>refs.includes(k.id)&&short(k.k)===m.subject).map(k=>({label:k.chapter+' · '+k.sequence,content:k.content})),
        alternatives:variantsForClass.slice(0,3).map(v=>({id:v.id,stem:v.stem,options:parse(v.options)})),original:m.id});
    }
    must.push(issue);
    if(status.stock<2)gaps.add(label+' · 待老师补题');
    if(status.days===2||failed.length)p.issue(m.subject,'variants',failed.length?'变式再错，需复练':'变式未过关');
    if(p.prior.some(x=>x.subject===m.subject&&parse(x.refs).includes(String(m.mid)))&&
        !p.checks.has(m.mid)&&now>=Date.parse(day+'T21:00:00+08:00'))p.issue(m.subject,'review_due','连续两天漏做复盘');
    if(noSource||p.paused.has(m.subject)||reserved.has('mistake:'+m.mid))continue;
    const rank=taught?0:1;
    if(status.days<2||waiting||status.stock<2)
      add(2,source.key,m.subject,title,taught?'老师已讲，回到原题独立复测。':why,source.stem,
        m.options&&m.options!=='[]'?m.options:q?.options,m.images||c?.tests,c?'100d':m.kind,
        {day:m.day,seq:n,status,mid:m.mid,version:m.version,node:q?.node,stage:q?.stage,rank,done:p.checks.has(m.mid),state:status.state,
          canReview:!!m.mid&&!m.waiting&&m.streak<2&&m.last<day&&(!m.checked||m.checked<day)});
    for(const id of c?[c.id]:m.cards){
      card(cards.find(x=>x.id===id&&short(x.k)===m.subject),label+'上次'+(m.reason==='待核对'?'需要复盘':m.reason)+'，先看关联卡。');
    }
    if(status.days===2){
      const ongoing=assigned.filter(v=>!v.passed);
      const required=Math.max(0,2-assigned.length);
      const fresh=variants.filter(v=>!assigned.includes(v)&&!p.status.has(v.key)&&!seen.has(v.key)&&!reserved.has(v.key)).slice(0,required);
      if(assigned.length+fresh.length<2)gaps.add(label+' · 待老师补题');
      for(const v of [...ongoing,...fresh,...assigned.filter(v=>v.passed&&v.day===day)]){
        const state=v.passed?'变式已过':v.pending?'待核验':v.failed?'变式再错':'变式待做';
        const why=v.failed?(taught?'老师已讲解这道变式，请按复测时间独立重做。':v.day===day?'变式再错，今天可练习，明天再独立复测。':'上次变式答错了，再独立练一次。'):'原题已跨日做对两次，换一道同类题验证。';
        add(1,v.key,m.subject,label+' · 同类变式',why,v.stem,v.options,v.images,'qbank',
          {rank:0,round:evidence,state,done:v.passed&&v.day===day,day:v.d,seq:v.seq,node:v.node,stage:v.stage});
      }
    }else{
      if(!matches.slice(2).some(x=>useBank(x,label,'和「'+label+'」是同一考点。')))
        related.some(x=>useBase(x,'和「'+label+'」关联同一张卡，换一道练习。'));
    }
  }
  priority=2;
  if(lights.length){
    for(const w of lights.slice(0,5)){
      const pool=uniqueQuestions(candidates.filter(q=>q.node===w.node&&short(q.k)===short(w.subject)&&!blocked(q.stem)));
      if(pool.length<2)gaps.add(concise(w.title));
      const found=pool.find(q=>!sources.has(q.id)&&!reserved.has('bank:'+q.id)&&!seen.has('bank:'+q.id));
      if(found)useBank(found,concise(w.title),'这个考点是'+(w.light==='red'?'红':'黄')+'灯，练一道同考点题。');
    }
  }
  let count=0;
  for(const s of targets){
    if(count>=3)break;
    const pool=await mathChoices({all},{sid,slotId:s.slotId,source:'assignment',matchMode:'same'});
    const title=s.slotId+' · '+mathRule(s.slotId).topic;
    const choices=pool.filter(x=>!blocked(x.label)&&!sources.has(x.key.slice(5)));
    if(new Set(choices.map(x=>x.label.replace(/^\d+ · /,''))).size<2)gaps.add(title);
    const pick=choices.find(x=>!seen.has(x.key)&&!reserved.has(x.key));
    if(!pick)continue;
    const [q]=await all(`SELECT q_id id,subject_key k,stem_text stem,options_json options,manual_node_id node,stage FROM question_bank
      WHERE q_id=? AND review_status IN ('approved','verified') AND subject_key='math'`,pick.key.slice(5));
    if(!q)continue;
    if(useBank(q,title,sprint?'本阶段优先练习：'+s.topic+'。':'预计 '+s.expected+' / '+s.points+' 分，还能争取 '+s.gain+' 分。')){
      count++;
      const recite=await mathChoices({all},{sid,slotId:s.slotId,source:'recite'});
      const choice=recite.find(x=>!seen.has(x.key)&&!reserved.has(x.key)&&!readCards.has(x.key.slice(5)));
      if(choice){
        const [c]=await all('SELECT item_id id,subject_key k,sequence,day_index d,chapter,volume,teacher_recite_content content,teacher_images images FROM art_100d_items WHERE item_id=?',choice.key.slice(5));
        card(c,'为第 '+s.slotId+' 题复习'+mathRule(s.slotId).topic+'。');
      }
    }
  }
  if(user.signals||user.brief||forTeacher){
    const extra=await teacherErrors(all,sid,p);
    for(const issue of extra){
      if(!accepts(issue.subject))continue;
      must.push(issue);
      if(issue.failed)p.issue(issue.subject,'variants','专项变式再错，需复练');
      if(issue.taught&&!p.paused.has(issue.subject)){
        // The teaching slot remains reserved. An already graded question can
        // enter review unless a different unfinished assignment still holds it.
        if(!fixed.some(t=>!t.done&&parse(t.item_keys).includes(issue.original)))reserved.delete(issue.original);
        const existing=pending.find(t=>t.key===issue.original);
        if(existing){existing.rank=0;existing.why='老师已讲，回到原题独立复测。';}
        else if(issue.original?.startsWith('bank:'))
          add(2,issue.original,issue.subject,issue.title,'老师已讲，回到原题独立复测。',issue.stem,JSON.stringify(issue.options||[]),null,'qbank',{rank:0,state:'待复测'});
      }
    }
  }
  const regular=!needs.length&&!lights.length&&!targets.length;
  const cd=info.cards&&artCycleAt(info.cards,day).dayIndex,pd=p.cycle?.dayIndex;
  priority=3;
  let available=pending.reduce((n,t)=>n+t.minutes,0);
  await fillCourse(all,sid,day,info,p,subjects,r=>{
    if(available>=budget+15&&!r.edit)return false;
    const why=r.edit?'老师指定的优先练习。':r.advance?'今天还有时间，可以提前学。':'按你的课程日历补足今天的学习量。';
    if(add(r.group,r.key,r.sub,concise(r.label)+' · '+r.seq,why,r.stem,r.options,r.images,r.group?'120d':'100d',
      {rank:r.edit?0:3,day:r.d,seq:r.seq,rawSubject:r.k,read:p.read.has(r.key),advance:r.advance}))
      available+=r.group?3:2;
  });
  if(available<budget){
    const plan=await all(`SELECT d.subject k,n.title,n.stage,n.node_id node,q.q_id id,q.stem_text stem,q.options_json options
      FROM user_daily_tasks d JOIN json_each(d.node_ids) j JOIN manual_nodes n ON n.node_id=j.value
      JOIN question_bank q ON q.manual_node_id=n.node_id AND q.subject_key=d.subject AND q.stage=n.stage
      WHERE d.user_id=? AND d.plan_date=? AND d.status<>'done' AND q.review_status IN ('approved','verified')
      ORDER BY j.key,d.subject,q.q_id LIMIT 80`,sid,day);
    for(const q of plan){
      if(available>=budget+12)break;
      if(!p.status.has('bank:'+q.id)&&!sources.has(q.id)&&useBank(q,q.title,'原课程今天安排了这个考点。'))available+=3;
    }
  }
  // Match the official practice gate before offering a question-bank link.
  let usable=pending;
  if(pending.some(t=>t.kind==='qbank'&&!t.mid)){
    const full=(await courseScopes(all,sid)).get(sid)?.full;
    const ids=pending.filter(t=>t.kind==='qbank'&&!t.mid).map(t=>t.key.slice(5));
    const pool=await all(`SELECT q.q_id id FROM question_bank q
      WHERE q.q_id IN (SELECT value FROM json_each(?)) AND q.stage='senior'
      AND q.review_status IN ('approved','verified') AND length(trim(q.answer_text))>0
      AND q.question_type NOT LIKE '%听力%' AND q.question_type NOT LIKE '%听说考试%'
      AND (q.subject_key<>'en' OR (coalesce(q.listening_audio_url,'')='' AND coalesce(q.listening_script,'')=''
        AND lower(q.question_type) NOT LIKE '%listening%'))
      AND (q.subject_key IN (SELECT value FROM json_each(?)) OR (${ART_FOUNDATION_QUESTION_SQL}))`,
      JSON.stringify(ids),JSON.stringify([...(full??[])]));
    const allowed=new Set(pool.map(q=>'bank:'+q.id));
    usable=pending.filter(t=>t.kind!=='qbank'||t.mid||allowed.has(t.key));
  }
  const tasks=schedule(usable);
  const active=new Set([...subjects,...tasks.map(t=>t.sub),...needs.map(m=>m.subject)]);
  if(!active.size)for(const x of await all('SELECT subject FROM user_subject_plans WHERE user_id=?',sid))active.add(short(x.subject));
  const missing=[...active].filter(s=>names[s]&&!p.students.has(s)).map(s=>names[s]);
  if(p.previous>0&&p.previous<=20){
    const last=await all(`SELECT DISTINCT subject_key k FROM art_120d_progress WHERE student_id=? AND day_index BETWEEN ? AND ?
      UNION SELECT subject_key FROM art_100d_progress WHERE student_id=? AND day_index BETWEEN ? AND ?`,
      sid,p.previous*6-5,p.previous*6,sid,p.previous*6-5,p.previous*6);
    for(const {k} of last)if(accepts(k)&&!p.week.some(w=>w.week===p.previous&&short(w.k)===short(k)))
      p.issue(short(k),'week_late','第 '+p.previous+' 周周测逾期');
  }
  const result={user,tasks,busy:fixed.filter(t=>t.track==='teacher'),regular,incomplete,day:cd||pd,gaps:[...gaps],completed,
    budget:info.budget,arrears:p.arrears,exam:info.exam||day,issues:p.issues.filter(x=>accepts(x.subject)),missing,must,
    assigned:new Set(fixed.map(x=>x.id)).size,assignedDone:new Set(fixed.filter(x=>x.done).map(x=>x.id)).size,
    reserved:info.budget-budget,assignedMinutes:fixed.reduce((n,t)=>n+(t.done?t.b-t.a:0),0)};
  result.metrics=measure(result,day,now);
  return result;
}

function controls(u){
  const inherited=inheritedSubjects(u);
  const data={sid:u.sid,name:u.name,enabled:u.enabled,planVersion:u.planVersion,flagVersion:u.flagVersion,
    startOn:u.startOn,firstEnd:u.firstEnd,anchor:u.anchor,minutes:u.minutes,
    desk:u.desk,daily:u.daily,signals:u.signals,brief:u.brief,subjects:inherited,
    inherits:inherited.map(k=>names[short(k)]).join('、')};
  const flags=[['desk','学习台'],['daily','排程'],['signals','推送'],['brief','讲义']];
  const active=u.enabled&&flags.some(([k])=>u[k]);
  return `<div class="facts">${active?'指挥舱已开通':u.enabled?'已有规划 · 旧版学习台':'未开通'} · ${u.effective} 科 · ${u.teachers} 位老师</div>
    <div class="badges">${flags.map(([k,n])=>`<span class="${u[k]?'on':''}">${n}${u[k]?'开':'关'}</span>`).join('')}</div>
    <div class="row-tools" data-options="${esc(JSON.stringify(data))}">
      ${!active?'<button data-setup="on">一键开通（四项全开）</button>':'<button data-setup="off" class="secondary">关闭回旧版</button>'}
      ${u.enabled?'<button data-setup="edit" class="secondary">调整开关</button>':''}
      ${u.enabled?`<a href="/admin/cockpit?match=${encodeURIComponent(u.sid)}">师生匹配</a>`:''}
    </div>
    <div class="row-tools"><button class="look" data-preview="student">预览学生端</button>
    <button class="look" data-preview="teacher">预览老师讲义</button></div>`;
}

function setupDialog(exam){
  return `<dialog id="setup"><h2></h2><form data-today="${shanghaiDay(Date.now())}" data-exam="${esc(exam)}">
    <p data-note></p><p data-subjects hidden></p>
    <div data-settings>
      <div class="row"><button data-every type="button">四项全开</button><button type="button" data-none>四项全关</button></div>
      ${[['desk','新版五步学习台'],['daily','自动日更排程'],['signals','过程问题推送'],['brief','课前诊断讲义']].map(([k,n])=>`<label><input type="checkbox" name="${k}"> ${n}</label>`).join('')}
    </div>
    <label data-budget>每天参考分钟<input type="number" name="minutes" min="1" max="570"></label>
    <p role="alert"></p><div class="row"><button data-cancel type="button">取消</button><button type="submit">确认开通</button></div>
  </form></dialog>`;
}

function dashboard(roster,plans,tests){
  const m=plans[0]?.metrics;
  return `<div class="row"><h1>总规划师 · 质与量</h1></div>
  <div class="row"><p>${shanghaiDay(Date.now())}　·　${m?'距 '+m.exam+' 还有 '+m.days+' 天':''}</p>
    <label class="testing"><input id="showTests" type="checkbox" ${tests?'checked':''}> 显示测试账号</label></div>
  <div class="queues">${['量不足 / 未开动','质卡住','缺题待补','缺师待分配'].map((title,i)=>
    `<button data-filter="${i}">${title}<strong>…</strong></button>`).join('')}</div>
  <div class="row"><h2>全员总览 · ${roster.length} 人</h2><button data-filter="-1">全部学生</button></div>
  <p>完成分钟按已完成项折算，含已交教师任务。已学、看答案不算消灯。</p>
  <div class="overview"><table><thead><tr><th>学生 · 个人设置</th><th>计划</th><th>已完成</th><th>今日缺口</th><th>进度</th><th>需要关注</th></tr></thead>
    <tbody>${roster.map(u=>`<tr data-student="${esc(u.sid)}"><td><a href="/target-plan?student=${encodeURIComponent(u.sid)}&compare=${tests?'&tests=1':''}#compare">${esc(u.name)}</a>${controls(u)}</td>
      <td colspan="5">正在核对…</td></tr>`).join('')}</tbody></table></div>
    <p id="board-state" role="status"></p><details id="waiting"><summary>缺师 · 待分配</summary><div></div></details>
    <h2 id="compare">学生任务 · 单人或并排查看</h2>`;
}
function entry(t){
  const params=new URLSearchParams({target:taskId(t)});
  if(t.day)params.set('studyDay',t.day);
  return ['/student/cockpit?'+params,['直达卡片','直达作答','直达复盘'][t.group]];
}
function column(plan,index){
  const {user,tasks,busy}=plan;
  const counts=groups.map((_,g)=>tasks.filter(t=>t.group===g).length);
  const rows=groups.map((label,g)=>{
    const list=tasks.filter(t=>t.group===g);
    return `<section><h3><span>${['①','②','③'][g]}</span> ${label}<small>${list.length} 项</small></h3>${list.map(t=>{
      const opts=Array.isArray(t.options)?t.options:Object.entries(t.options).map(([label,v])=>({label,text:textOf(v)}));
      const stem=String(t.content||'').replaceAll('{{blank}}',' ______ ').replace(/\{\{image:\d+\}\}/g,'（见题图）');
      const [href,action]=entry(t);
      const status=t.status;
      const badge=t.state||status?.state||(t.read?'已学未闭卷':'');
      const position=[t.day&&['100d','120d'].includes(t.kind)?'Day '+t.day:'',t.seq?'第 '+t.seq+(g===0?' 张':' 题'):''].filter(Boolean).join(' · ');
      return `<details class="task" data-group="${g}"><summary>
        <div class="row"><b>${t.subject}</b><strong>${esc(t.title)}</strong>${badge?'<em>'+esc(badge)+'</em>':''}<time>${t.time}</time></div>
        <p>${esc(t.why)}</p></summary>
        <div class="prompt"><div class="row"><small>${esc(position)}</small><button class="look" data-preview="student" data-person="${esc(user.sid)}" data-focus="${esc(taskId(t))}">${action}预览</button></div>
        ${status?`<p>原题跨日通过 ${status.days}/2 天 · 已核验变式 ${status.passed} 道${status.stock<2?' · 同类题不足两道，待补题':''}</p>`:''}
        <div class="formula">${esc(stem)}</div>
        ${opts.map((v,i)=>'<div class="formula option">'+esc(optionLine(v,i))+'</div>').join('')}
        ${t.media.map((u,i)=>`<a href="${u}" rel="noreferrer" target="_blank">打开原图 ${i+1} ↗</a>`).join(' ')}
        </div></details>`;
    }).join('')||'<p class="empty">暂无对应任务</p>'}
    ${g===1&&plan.gaps.length?'<p class="notice">待补题 · '+plan.gaps.map(esc).join('、')+'</p>':''}
    ${g===2&&plan.completed.length?'<p class="cleared">消灯过关 · '+plan.completed.map(esc).join('、')+'</p>':''}
    </section>`;
  }).join('');
  return `<div class="student" id="plan-${index}"><header>
    <div class="row"><h2>${esc(user.name)}</h2><b>${plan.regular?'常规补位':'针对薄弱项'}</b></div>
    <div class="totals">共 ${tasks.length} 项：看卡 ${counts[0]} / 做题 ${counts[1]} / 复盘 ${counts[2]}</div>
    <p>计划 ${plan.metrics.items} 项 / ${plan.metrics.minutes} 分钟 · 已完成 ${plan.metrics.finished} 项 / ${plan.metrics.actual} 分钟 · 缺 ${plan.metrics.debt} 分钟</p>
    <p>${plan.day?'Day '+plan.day+'　·　':''}目标 ${plan.metrics.budget} 分钟${busy.length?'　·　已避开 '+busy.map(r=>hh(r.a)+'–'+hh(r.b)).join('、'):''}</p></header>
    ${plan.incomplete?'<p class="notice">部分原题暂时无法核对，待补题。</p>':''}${rows}</div>`;
}

function render(roster,plans,day,nonce,tests){
  const select=(key,title,selected)=>`<label>${title}<select name="${key}"><option value="">${key==='student'?'请选择学生':'不对比'}</option>
    ${roster.map(u=>`<option value="${esc(u.sid)}"${u.sid===selected?' selected':''}>${esc(u.name)}</option>`).join('')}</select></label>`;
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>总规划师 · 质与量</title><link rel="stylesheet" href="/frontend/styles/target-preview.css"><link rel="stylesheet" href="/frontend/styles/workspace-session.css"><script defer src="/frontend/components/workspace-session.js"></script>
    <link rel="stylesheet" href="/public/vendor/katex-0.19.1/katex.min.css">
    <style>
    *{box-sizing:border-box;min-width:0}body{margin:0;background:#f4f6f6;color:#182f3b;font:15px/1.6 system-ui,"Microsoft YaHei",sans-serif}
    main{max-width:1240px;margin:auto;padding:36px 20px 72px}h1,h2,h3,p{margin:0}
    h1{font-size:26px;letter-spacing:.02em}h2{font-size:21px}h3{padding:11px 20px;font-size:16px;border-bottom:1px solid #dfe7e5;background:#f5f9f8}
    .row,form{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.row{justify-content:space-between}summary .row{justify-content:flex-start;gap:8px}
    small,.empty,label,summary p,main>p{color:#526b74}small{font-size:13px;font-weight:400;float:right}span,a{color:#07655b}a{font-size:14px;text-underline-offset:3px}
    form{margin:20px 0;align-items:flex-end}label{flex:1;min-width:160px;font-size:14px}select,button{font:inherit;min-height:44px;border-radius:9px;cursor:pointer}
    select{display:block;width:100%;margin-top:5px;background:white;padding:8px;border:1px solid #bfcdcf;color:#162e39}
    button{background:#07655b;color:white;border:0;padding:8px 19px}button:hover{background:#054d46}
    .grid{display:grid;grid-template-columns:repeat(${plans.length||1},minmax(0,1fr));gap:18px;align-items:start}
    .student{background:white;border:1px solid #dfe7e5;border-radius:14px;overflow:hidden;overflow-wrap:anywhere}
    header{padding:19px 20px;background:#123d46;color:white}header p{color:#d1e9e6;font-size:14px;margin-top:5px}
    b{font-size:13px;background:#e1f3ed;color:#125d52;padding:2px 8px;border-radius:5px}time{font-variant-numeric:tabular-nums;font-size:14px;color:#496472}
    summary,.empty,.notice,.cleared{padding:14px 18px}details+details{border-top:1px solid #e2e8e7}
    .totals{font-size:17px;font-weight:650;margin-top:8px}summary{cursor:pointer;list-style:none;position:relative;padding-right:40px}
    summary::-webkit-details-marker{display:none}summary:after{content:'⌄';position:absolute;right:16px;top:12px;font-size:18px;color:#07655b}
    details[open] summary:after{transform:rotate(180deg)}summary:hover,details[open] summary{background:#f7fbfa}
    summary p{margin-top:4px;font-size:14px}strong{font-size:15px}em{font:600 12px system-ui;color:#865315;background:#fff2da;padding:3px 7px;border-radius:5px}
    .cleared{color:#07655b}time{font-size:13px;margin-left:auto}small{float:none}h3 small{float:right}
    .prompt{padding:4px 18px 16px;background:#f7fbfa}.prompt p{font-size:13px;color:#526b74}
    .formula{white-space:pre-wrap;overflow-wrap:anywhere;padding:5px 0;overflow:auto}
    .notice{background:#fff6e6;color:#75521e}main>p{margin-top:4px}
    @media(max-width:720px){main{padding:18px 12px 50px}.grid{grid-template-columns:1fr}label{min-width:40%}button{width:100%}header{padding:14px}summary{padding-left:14px}.totals{font-size:15px}}
    .queues{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:20px 0}
    .queues button{text-align:left;background:white;border:1px solid #cddbd9;color:#243e49;padding:12px 16px}
    @media(max-width:720px){
      .overview table,.overview tbody,.overview tr,.overview td{display:block}
      .overview tr[hidden],.overview thead{display:none}
      .overview tr{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #c5dbd9;padding:8px}
      .overview td{padding:4px;border:none}.overview td:first-child,.overview td:last-child{grid-column:1/-1}
      .overview td:nth-child(2):before{content:'计划 '}.overview td:nth-child(3):before{content:'已完成 '}
      .overview td:nth-child(4):before{content:'缺口 '}.overview td:first-child{font-weight:700}
    }
    .queues strong{display:block;font-size:24px;color:#09665c;margin-top:4px}
    .queues button[aria-pressed=true]{background:#e3f5ee;border-color:#087467}
    .overview{max-height:355px;overflow:auto;border:1px solid #dae5e3;border-radius:12px;background:white;margin-top:12px}
    table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}th,td{padding:11px 14px;border-bottom:1px solid #e0ebea}
    th{position:sticky;top:0;background:#123d46;color:#fff}td:not(:last-child),th{white-space:nowrap}td:last-child{min-width:190px}
    .testing{min-width:0;flex:none}#compare{margin-top:22px}.task .row strong{flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
    .task time{white-space:nowrap;flex-shrink:0}.task em{max-width:38%;overflow-wrap:anywhere}.task summary{padding-right:32px}
    .task summary .row{flex-wrap:nowrap}.task summary .row b{flex:none}.task[open] strong{white-space:normal}
    @media(max-width:720px){.queues{grid-template-columns:1fr 1fr;gap:7px}.queues button{padding:10px}.task summary .row{gap:4px}.task time{font-size:12px}.row>button{width:auto}}
    .facts{font-size:13px;color:#435c67}.badges span{background:#eef1f3;color:#52606c;margin-right:3px;padding:2px 4px;border-radius:5px;font-size:12px}
    .badges .on{background:#d5f6e2;color:#05533f}.badges{margin:5px 0}.setup{padding:5px 10px;min-height:32px;margin-right:8px}
    #setup{width:min(460px,95vw);border:0;border-radius:16px;max-height:92dvh;color:inherit}#setup::backdrop{background:#14374680}
    #setup form{display:grid;gap:10px}#setup fieldset{border:1px solid #ccdbdb;border-radius:10px}#setup input:not([type=checkbox]){display:block;padding:7px;width:100%}
    #setup label{display:block;cursor:pointer}#setup [role=alert]{color:#9c321a}#setup button[type=button]{background:#e6f3f0;color:#09675d}
    #waiting{margin:12px 0;padding:10px 14px;border:1px solid #d7e6df;border-radius:10px;background:white}#waiting summary{cursor:pointer}
    .overview{max-height:460px}
    </style><link rel="stylesheet" href="/frontend/styles/sprint-panel.css"><script type="module" src="/frontend/components/sprint-panel.js"></script></head><body>
    <nav class="planner-nav" aria-label="管理员导航"><div><a href="/target-plan" aria-current="page">总规划师</a><a href="/admin/cockpit">总控指挥舱</a><a href="/admin/cockpit?section=schedule">课表与师生匹配</a><button type="button" data-switch-account>切换账号</button></div></nav>
    <main>
    ${dashboard(roster,plans,tests)}
    ${roster.filter(u=>u.desk&&u.enabled&&parse(u.subjects).includes('math')).map(u=>`<section data-roi-admin="${esc(u.sid)}" data-name="${esc(u.name)}" data-single="${plans.length===1&&plans[0].user.sid===u.sid?1:0}"></section>`).join('')}
    <p>查看清单不会派发任务 · 直达链接由已开灰度的学生使用本人账号打开，可提前学习。原题跨日做对两次且至少两道独立变式全过，才算消灯。</p>
    <form action="/target-plan#compare" method="get">${tests?'<input type="hidden" name="tests" value="1">':''}${select('student','选择学生',plans[0]?.user.sid)}${select('compare','并排对比',plans[1]?.user.sid)}
    <button>刷新清单</button></form>
    ${plans.length===1&&parse(plans[0].user.subjects).includes('math')?`<div id="sprintRoot" data-sid="${esc(plans[0].user.sid)}" aria-label="数学冲刺规划">正在读取数学冲刺规划…</div>`:''}
    <div class="grid">${plans.map(column).join('')||'<div class="student empty">暂无可查看的在读学生。</div>'}</div>
    ${setupDialog(plans[0]?.metrics?.exam||'')}
    </main><script type="module" src="/frontend/components/roi-work.js"></script><script type="module" src="/frontend/components/target-setup.js"></script><script type="module" src="/frontend/components/target-preview.js"></script><script nonce="${nonce}">
    (function hydrate(){
  const rows=[...document.querySelectorAll('[data-student]')];
  const controls=[...document.querySelectorAll('[data-filter]')];
  let filter=-1;
  const state=document.querySelector('#board-state');
  const render=()=>{
    const ready=rows.filter(r=>r.result);
    const failed=rows.filter(r=>r.failed).length;
    for(const btn of controls){
      const i=Number(btn.dataset.filter);
      btn.setAttribute('aria-pressed',String(i===filter));
      if(i>=0)btn.querySelector('strong').textContent=ready.filter(r=>r.result.flags[i]).length+' 人'+(ready.length===rows.length?'':' …');
    }
    for(const row of rows)row.hidden=filter>=0&&row.result&&!row.result.flags[filter];
    state.textContent=failed?failed+' 人读取失败，请刷新重试。':ready.length<rows.length?'已核对 '+ready.length+' / '+rows.length+' 人':
      filter>=0?'本队列 '+rows.filter(r=>!r.hidden).length+' 人。点击姓名看任务。':'点击姓名查看个人安排。';
  };
  controls.forEach(btn=>btn.onclick=()=>{filter=Number(btn.dataset.filter);render();});
  const tests=document.getElementById('showTests');
  tests.onchange=()=>location.assign('/target-plan'+(tests.checked?'?tests=1':''));
  const pending=[...rows];
  async function run(){
    while(pending.length){
      const row=pending.shift();
      try{
        const r=await fetch('/api/v1/cockpit/five/targets?sid='+encodeURIComponent(row.dataset.student),{cache:'no-store'});
        if(!r.ok)throw Error();
        const {data:x}=await r.json();
        const issues=[...new Set(x.issues.map(i=>i.title))];
        const info=[...issues,x.arrears?'近七日欠 '+x.arrears+' 分钟，建议每天补 '+x.catchUp+' 分钟':'',x.gaps.length?'待补题 '+x.gaps.length+' 处':'',x.missing.length?x.missing.join('、')+' 缺师':''].filter(Boolean);
        row.result=x;
        for(const item of x.unassigned||[]){
          const link=document.createElement('a');link.href='/admin/cockpit?match='+encodeURIComponent(row.dataset.student);
          link.textContent=row.querySelector('a').textContent+' · '+item;
          const line=document.createElement('p');line.append(link);document.querySelector('#waiting div').append(line);
        }
        row.lastElementChild.remove();
        for(const text of [x.items+' 项 / '+x.minutes+' 分钟',x.finished+' 项 / '+x.actual+' 分钟',x.debt+' 分钟',x.pace,info.join(' · ')||'—']){
          const td=document.createElement('td');td.textContent=text;row.append(td);
        }
      }catch{row.failed=true;row.lastElementChild.textContent='未读到进度';}
      render();
    }
  }
  render();void run();void run();
})();
    const f=document.querySelector('form[action^="/target-plan"]');f.onchange=()=>f.requestSubmit();
    addEventListener('DOMContentLoaded',async()=>{
      const katex=await import('/public/vendor/katex-0.19.1/katex.min.js').then(m=>m.default).catch(()=>null);
      if(!katex)return;
      for(const el of document.querySelectorAll('.formula')){
        const parts=el.textContent.split(/(\\$[^\\$]+\\$)/g);
        if(parts.length<2)continue;
        el.replaceChildren();
        parts.forEach((p,i)=>{if(!(i%2))return el.append(p);
          const node=document.createElement('span');el.append(node);
          katex.render(p.slice(1,-1),node,{throwOnError:false,trust:false,maxSize:20,maxExpand:500});});
      }
    });
    </script></body></html>`;
}

const testName=/自动验收|测试(?:号|账号|学员|学生)|(?:^|[· ·_-])(?:test|demo|qa)(?:\b|\d)|虚构学员|演示学员|隔离样例|回归验收/i;
async function rosterRows(all,showTests,sid=null){
  return (await all(studentSetup,sid,sid))
    .filter(u=>showTests||!testName.test(u.name)&&!testName.test(u.display));
}
function requireTarget(ok,status=403,code='SCOPE_DENIED'){
  if(!ok)throw Object.assign(new Error(code),{status});
}
const taskId=t=>t.group+'|'+t.key;

export async function targetApi(db,actor,req,p,env){
  const post=req.method==='POST';
  requireTarget(post||req.method==='GET',405,'INVALID_METHOD');
  if(post)requireTarget(req.headers.get('origin')===new URL(req.url).origin&&
      req.headers.get('content-type')?.startsWith('application/json')&&req.headers.get('sec-fetch-site')!=='cross-site');
  const b=post?await req.json():p;
  requireTarget(b&&typeof b==='object'&&!Array.isArray(b),400,'INVALID_INPUT');
  const admin=actor.role==='admin',teacher=actor.role==='teacher',student=actor.role==='student';
  if(b.action==='brief'||b.via==='brief'||b.action==='taught')requireTarget(teacher);
  const sid=student?actor.studentId:b.sid;
  requireTarget((admin||teacher||student)&&typeof sid==='string'&&sid&&(!student||!b.sid||b.sid===sid));
  const all=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
  const now=Date.now(),day=shanghaiDay(now);
  if(teacher){
    const subject=b.subject;
    requireTarget(typeof subject==='string'&&Object.hasOwn(names,subject));
    const version=(await db.prepare('SELECT revision FROM cp_write_clock WHERE id=1').first()).revision;
    const rows=await teachingRows(db,actor,now,sid,subject);
    const brief=b.action==='brief'||b.via==='brief';
    const lesson=brief?rows.find(r=>r.id===b.lesson&&r.token===b.token&&r.brief):
      rows.find(r=>r.next&&r.signals);
    if(!lesson){
      // A supervisor may keep adjusting their own student's schedule, but
      // cannot read issues for a class that a substitute will teach.
      if(!post&&!brief){
        const owners=await all('SELECT teacher_id FROM cp_assignment WHERE student_id=? AND subject=?',sid,subject);
        requireTarget(owners.length===1&&owners[0].teacher_id===actor.accountId);
        return null;
      }
      requireTarget(false);
    }
    const [user]=await rosterRows(all,true,sid);
    requireTarget(user);
    const plan=await daily(db,all,user,day,now,true);
    const must=plan.must.filter(x=>x.subject===subject);
    if(post){
      await markExplained(db,actor,lesson,must.find(m=>m.evidence===b.evidence),b,now,version);
      return {saved:true};
    }
    const items=plan.issues.filter(m=>m.subject===subject&&m.kind!=='variants');
    const prep=brief&&await linkHandouts(env,req,actor,lesson,must);
    const current=(await teachingRows(db,actor,Date.now(),sid,subject)).find(r=>r.token===lesson.token);
    requireTarget(current&&(brief?current.brief:current.next&&current.signals));
    if(brief)return makeBrief(lesson,must,items,plan.tasks.filter(t=>t.sub===subject),now,prep);
    return {lesson,must:must.map(({title,reason,why,evidence,taught,state,stem,failed,failedStems,pictures})=>
      ({title,reason,why,evidence,taught,state,stem,failed,failedStems,pictures})),issues:items};
  }
  if(!admin){
    requireTarget(student);
    const gate=await db.prepare('SELECT desk,daily FROM cp_rollout WHERE student_id=?').bind(sid).first();
    if(!gate?.desk||!gate.daily||!await fiveDesk(db,sid)){
      requireTarget(!post);
      return null;
    }
  }
  const [user]=await rosterRows(all,true,sid);
  requireTarget(user);
  const plan=await daily(db,all,user,day,now);
  if(admin){
    requireTarget(!post);
    const unassigned=[];
    if(user.enabled&&user.signals)for(const name of plan.missing){
      const required=plan.must.filter(x=>names[x.subject]===name&&!x.taught).length;
      const process=plan.issues.filter(x=>names[x.subject]===name&&x.kind!=='variants').map(x=>x.title);
      if(required||process.length)unassigned.push([name,required?'课上必讲 '+required+' 项':'',...process].filter(Boolean).join(' · '));
    }
    return {...plan.metrics,issues:plan.issues,gaps:plan.gaps,missing:plan.missing,unassigned};
  }
  const actorId=actor.accountId;
  // Check assignment and switches again in the same statement as each event.
  async function remember(subject,kind,ref){
    const result=await db.prepare(`INSERT OR IGNORE INTO cp_learning_event(student_id,day,subject,kind,source_key,occurred_at)
      SELECT ?1,?2,?3,?4,?5,?6 WHERE EXISTS(SELECT 1 FROM cp_rollout WHERE student_id=?1 AND desk=1 AND daily=1)
      AND EXISTS(SELECT 1 FROM cp_subject WHERE student_id=?1 AND subject=?3)
      AND EXISTS(SELECT 1 FROM users WHERE id=?7 AND status='active' AND role=?8 AND
        ((role='student' AND student_id=?1) OR (role='teacher' AND ?7=(SELECT CASE WHEN count(*)=1 THEN max(teacher_id) END
          FROM cp_assignment WHERE student_id=?1 AND subject=?3))))`)
      .bind(sid,day,subject,kind,ref,Math.floor(now/1000),actorId,actor.role).run();
    requireTarget(result.meta?.changes===1,409,'STALE_VERSION');
  }
  if(post){
    const task=plan.tasks.find(t=>taskId(t)===b.key);
    requireTarget(b.action==='start'&&task?.round&&task.key.startsWith('bank:')&&!task.done,409,'STALE_VERSION');
    const receipt=crypto.randomUUID();
    await remember(task.sub,'target_round',JSON.stringify([task.round,task.key.slice(5),receipt]));
    return {receipt};
  }
  // Never include answers, card backs or other students' information.
  return studentView(plan,day);
}

function studentView(plan,day){
  return {day,metrics:plan.metrics,gaps:plan.gaps,completed:plan.completed,tasks:plan.tasks.map(t=>({
    key:taskId(t),group:t.group,subject:t.subject,sub:t.sub,rawSubject:t.rawSubject,kind:t.kind,
    id:t.key.slice(t.key.indexOf(':')+1),mid:t.mid,version:t.version,stage:t.stage,day:t.day,seq:t.seq,
    state:t.state,done:t.done,extra:!!t.extra,time:t.time,title:t.title,why:t.why,round:!!t.round,canReview:t.canReview,advance:t.advance
  }))};
}

// These projections do not assume a student/teacher identity, start a quiz,
// sign a lesson token, read the private handout library or issue a receipt.
export async function adminPreview(db,actor,req,url){
  requireTarget(actor?.sessionAccount&&actor.role==='admin');
  requireTarget(req.method==='GET',405,'INVALID_METHOD');
  const params=url.searchParams;
  requireTarget([...params.keys()].every(k=>['view','sid'].includes(k)&&params.getAll(k).length===1),400,'INVALID_INPUT');
  const sid=params.get('sid'),view=params.get('view');
  requireTarget(sid&&sid!=='*'&&['student','teacher'].includes(view),400,'INVALID_INPUT');
  const all=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
  const [user]=await rosterRows(all,true,sid);
  requireTarget(user,404,'NOT_FOUND');
  const now=Date.now(),day=shanghaiDay(now);
  const plan=await daily(db,all,user,day,now,view==='teacher');
  const base={view,sid,name:user.name,day,readOnly:true};
  if(view==='student'){
    const projected=studentView(plan,day);
    return {...base,active:!!(user.enabled&&user.flagVersion&&user.desk&&user.daily&&user.effective&&user.anchor),
      ...projected,tasks:projected.tasks.map((t,i)=>{
        const task=plan.tasks[i];
        return {key:t.key,group:t.group,title:t.title,subject:t.subject,why:t.why,time:t.time,extra:t.extra,done:t.done,
          state:t.state||task.status?.state||(task.read?'已学未闭卷':''),day:t.day,seq:t.seq,
          progress:task.status?{days:task.status.days,passed:task.status.passed}:null,
          stem:task.content,options:task.options,media:task.media,link:entry(task)[0]};
      })};
  }
  const [lessons,pairs]=await Promise.all([previewSchedule(db,actor,now,sid),
    all(`SELECT subject,count(*) n,max(teacher_name) teacher FROM lesson_active_assignments WHERE student_id=? GROUP BY subject`,sid)]);
  const keys=new Set([...parse(user.subjects).map(short),...plan.tasks.map(t=>t.sub),...plan.must.map(m=>m.subject),
    ...plan.issues.map(m=>m.subject),...pairs.map(r=>short(r.subject)),...lessons.map(r=>r.subject)]);
  return {...base,active:!!(user.enabled&&user.flagVersion&&user.brief),signals:!!(user.enabled&&user.flagVersion&&user.signals),
    courses:[...keys].filter(k=>Object.hasOwn(names,k)).map(subject=>{
      const next=lessons.find(l=>l.subject===subject);
      const pair=pairs.find(p=>short(p.subject)===subject);
      const label=!pair?'缺师 · 待分配':pair.n!==1?'多位老师 · 待核对':next?.label||'暂无已排正课';
      const lesson={subject,label,minutes:next?.minutes||0};
      const items=plan.must.filter(x=>x.subject===subject).map(m=>{
        const {evidence,original,...item}=m;
        return item;
      });
      const issues=plan.issues.filter(x=>x.subject===subject&&x.kind!=='variants');
      const brief=makeBrief(lesson,items,issues,plan.tasks.filter(t=>t.sub===subject),now,false);
      return {subject,label,subjectName:names[subject],teacher:next?.teacher||(pair?.n===1?pair.teacher:''),...brief};
    })};
}

export async function targetPlan(request,env,url){
  const nonce=crypto.randomUUID().replaceAll('-','');
  const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',
    'Content-Security-Policy':`default-src 'none'; img-src 'self'; connect-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`};
  const send=(status,text)=>new Response(request.method==='HEAD'?null:text,{headers,status});
  if(!isMainSiteHost(url))return send(401,'仅限主站管理员查看');
  try{
    const db=env.DB.withSession?.('first-primary')??env.DB;
    const actor=await cookieSession(request,db,{readOnly:true});
    if(!actor?.sessionAccount||actor.role!=='admin'){
      const html=(request.headers.get('Accept')||'').includes('text/html')&&request.method==='GET';
      if(html)return accessNotice(actor?.role,'admin',false,'target-plan',url.searchParams);
      const status=actor?403:401;
      return Response.json({error:{code:actor?'SCOPE_DENIED':'AUTH_REQUIRED'}},{status,headers:{'Cache-Control':'private, no-store','Vary':'Accept, Cookie'}});
    }
    if(!['GET','HEAD'].includes(request.method))return send(405,'只支持查看。');
    if(request.method==='HEAD')return send(200,'');
    const all=async(sql,...args)=>(await (args.length?db.prepare(sql).bind(...args):db.prepare(sql)).all()).results;
    const tests=url.searchParams.get('tests')==='1';
    const roster=await rosterRows(all,tests);
    const params=url.searchParams;
    if(['student','compare'].some(k=>params.getAll(k).length>1))return send(400,'请重新选择学生。');
    const ids=params.get('student')||params.has('compare')
      ?[...new Set([params.get('student')||roster[0]?.sid,params.get('compare')].filter(Boolean))]
      :await defaults(all,roster);
    const selected=ids.map(id=>roster.find(r=>r.sid===id));
    if(selected.some(u=>!u))return send(404,'未找到在读学生。');
    const day=shanghaiDay(Date.now());
    const plans=await Promise.all(selected.map(u=>daily(db,all,u,day)));
    return send(200,render(roster,plans,day,nonce,tests));
  }catch{return send(503,'暂时无法读取学习记录，请稍后刷新。');}
}

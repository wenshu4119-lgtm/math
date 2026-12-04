import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  buildKnowledgeChapterManual,getKnowledgeCatalog,getKnowledgeDetail,getKnowledgeQuestionReferences,
  getKnowledgeSectionDetail,getKnowledgeViewer,listKnowledgeCards
} from '../../knowledge-hub.mjs';
import { getQbankQuestion,listQbankCatalog,listQbankQuestions } from '../../qbank-library.mjs';
import { getQbankStats } from '../../qbank-practice.mjs';

const host = '127.0.0.1';
const port = Number(process.env.OPTICS_PREVIEW_PORT || 8796);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid preview port');
const origin = 'http://' + host + ':' + port;
const project = realpathSync(resolve('.'));
const receipt = JSON.parse(readFileSync(resolve(project,'.wrangler/optics-preview-local.json'),'utf8'));
const filename = realpathSync(receipt.local);
const inside = relative(project,filename);
if (!inside || inside === '..' || /^\.\.[\\/]/.test(inside) || isAbsolute(inside)) {
  throw new Error('Preview snapshot must be inside the release workspace.');
}
const sqlite = new DatabaseSync(filename,{readOnly:true});
const db = {prepare(sql) {
  const bind = (...args) => ({
    first:async () => sqlite.prepare(sql).get(...args) || null,
    all:async () => ({results:sqlite.prepare(sql).all(...args)})
  });
  return {...bind(),bind};
}};
const viewerId = 'local-optics-review-admin';
const viewer = await getKnowledgeViewer(db,{role:'admin',studentId:viewerId,shared:true});
const samples = {
  optics:{stage:'junior',subject:'phys',bookId:'kbbook_junior_phys_rj24_8a',chapterId:'kbchapter_junior_phys_rj24_8a_4',
    chapterTitle:'第四章 光现象',questionId:receipt.previewQuestion,lessonCount:5},
  chemistry:{stage:'junior',subject:'chem',bookId:'kbbook_junior_chem_rj24_9a',chapterId:'kbchapter_junior_chem_rj24_9a_5',
    chapterTitle:'第五单元 化学反应的定量关系',questionId:'art_hubei_jun_v1_chem_p01_q14',lessonCount:2},
  juniorMath:{stage:'junior',subject:'math',bookId:'kbbook_junior_math_rj24_7a',chapterId:'kbchapter_junior_math_rj24_7a_1',
    chapterTitle:'第一章 有理数',questionId:'qb_jmpep_1_1_m',lessonCount:2},
  seniorMath:{stage:'senior',subject:'math',bookId:'kbbook_senior_math_rja19_required1',chapterId:'kbchapter_senior_math_rja19_required1_2',
    chapterTitle:'第二章 一元二次函数、方程和不等式',questionId:'qb_math9d_fp_16c0783d85e7df37_c4_i2',lessonCount:3},
  english:{stage:'senior',subject:'en',bookId:'kbbook_senior_en_rj19_required1',chapterId:'kbchapter_senior_en_rj19_required1_1',
    chapterTitle:'Unit 1 Teenage Life',questionId:'min10_bf_senior_english_senior_en_c34_i2_10551766659130117885',lessonCount:5},
  history:{stage:'senior',subject:'hist',bookId:'kbbook_senior_hist_tong19_required_b',chapterId:'kbchapter_senior_hist_tong19_required_b_5',
    chapterTitle:'第五单元 工业革命与马克思主义的诞生',questionId:'art_foundation_pack_v1_hist_053',lessonCount:2}
};
const sample = samples[process.env.KNOWLEDGE_PREVIEW_CHAPTER || 'optics'];
if (!sample) throw new Error('Unknown chapter preview');
const {stage,subject,bookId,chapterId,chapterTitle,questionId,lessonCount} = sample;
const scope = {stage,subject,bookId,chapterId};
const question = sqlite.prepare('SELECT q_id,manual_node_id FROM question_bank WHERE q_id=? AND stage=? AND subject_key=?')
  .get(questionId,stage,subject);
if (!question) throw new Error('Verified original practice question is missing from the local snapshot.');
const lessonRows = sqlite.prepare(`SELECT g.section_id FROM knowledge_textbook_lesson_guides g
  JOIN knowledge_textbook_sections s ON s.section_id=g.section_id WHERE s.chapter_id=? AND g.review_status='approved'
  ORDER BY s.sort_order,s.section_id`).all(chapterId);
const catalog = await getKnowledgeCatalog(db,viewer,{});
const books = catalog.stages.flatMap(item => item.subjects.flatMap(lane => lane.textbookBooks || [])).length;
if (books !== 73 || lessonRows.length !== lessonCount) throw new Error('The snapshot does not contain the complete preview chapter.');
const chapterPath = '/knowledge?' + new URLSearchParams({band:stage,sub:subject,bookId,chapterId});
const questionPath = '/qbank?' + new URLSearchParams({band:stage,sub:subject,node:question.manual_node_id,qid:question.q_id});
const entries = [];
for (const {section_id:sectionId} of lessonRows) {
  const result = await getKnowledgeSectionDetail(db,viewer,{...scope,sectionId});
  if (!result.deepAccess || !result.section.lessonGuide) throw new Error('Missing reviewed lesson: '+sectionId);
  const path = chapterPath+'&'+new URLSearchParams({sectionId});
  entries.push({sectionId,title:result.section.title,stage,subjectKey:subject,relatedQuestionCount:result.relatedQuestionCount,path,url:origin+path});
}
const sections = new Set(entries.map(entry => entry.sectionId));
const manifest = {
  origin,chapterTitle,chapterUrl:origin+chapterPath,questionId:question.q_id,questionUrl:origin+questionPath,
  questionSourceUrl:origin+'/api/v1/knowledge/question-source?'+new URLSearchParams({qId:question.q_id}),books,entries
};
const assets = new Map([
  ['/frontend/styles/app-v2.css','text/css'],
  ['/frontend/styles/knowledge-hub.css','text/css'],
  ['/frontend/styles/qbank.css','text/css'],
  ['/frontend/data/catalog-fallback.js','application/javascript'],
  ['/frontend/services/api-bridge.js','application/javascript'],
  ['/frontend/store/learning-store.js','application/javascript'],
  ['/frontend/modules/module-knowledge.js','application/javascript'],
  ['/frontend/modules/module-qbank.js','application/javascript'],
  ['/public/shared/command-palette.js','application/javascript'],
  ['/downloads-center.js','application/javascript']
]);
const esc = value => String(value).replace(/[&<>"']/gu,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const bootstrap = `window.MingshiV2Api.setSessionAuth('optics-review-local-only','admin',{
  verified:true,role:'admin',studentId:'${viewerId}',accountId:'${viewerId}'
});
const root = document.querySelector('#review-app');
const modules = window.MingshiV2Modules;
function render() {
  if (location.pathname === '/qbank') modules.ModuleQbank.render(root,window.MingshiV2Store.getState());
  else modules.ModuleKnowledge.render(root);
}
window.MingshiV2App = {
  getSession:() => window.MingshiV2Api.getSessionAuth(),
  renderMath() {},
  toast(message) { document.querySelector('#review-toast').textContent = message; },
  navigateModule(name) {
    if (name !== 'qbank') return;
    modules.ModuleKnowledge.unmount();
    history.pushState(null,'','/qbank');
    render();
  }
};
addEventListener('popstate',render);
render();`;
const localStyle = 'body{margin:0;background:#f4f7fb;color:#18243b;font:16px/1.55 system-ui,sans-serif}.review-banner{display:flex;justify-content:space-between;gap:1em;align-items:center;padding:.7rem clamp(1rem,3vw,3rem);background:#fff;border-bottom:1px solid #d7e0ef}.review-banner a,.review-links a{color:#194989}.review-home{padding:clamp(1rem,3vw,3rem);max-width:62rem;margin:auto}.review-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.8rem;padding:0;list-style:none}.review-links a{display:block;padding:.9rem 1rem;min-height:2.7rem;background:#fff;border:1px solid #d7e0ef;border-radius:.7rem;text-decoration:none}#review-app{padding:clamp(.6rem,2vw,2rem)}';
const appAssets = [...assets.keys()].map(path => path.endsWith('.css')
  ? '<link rel="stylesheet" href="'+path+'">' : '<script defer src="'+path+'"></script>').join('');
function page(title,body,includeApp=false) {
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+
    esc(title)+'</title><link rel="stylesheet" href="/preview/style.css">'+(includeApp ? appAssets : '')+
    '<header class="review-banner"><a href="/">返回讲义预览索引</a><span>本地只读预览</span></header>'+body+
    (includeApp ? '<script defer src="/preview/session.js"></script>' : '')+'</html>';
}
const index = page(chapterTitle+' · 本地预览','<main class="review-home"><h1>'+esc(chapterTitle)+'</h1>'+
  '<p>打开整章或任一课节查看完整讲解，也可对照原题验证教材定位。</p><ul class="review-links">'+
  '<li><a href="'+esc(chapterPath)+'"><strong>本章全览</strong></a></li>'+
  entries.map(item=>'<li><a href="'+esc(item.path)+'">'+esc(item.title)+'</a></li>').join('')+
  '<li><a href="'+esc(questionPath)+'">关联题的解析与教材定位</a></li></ul></main>');
const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const downloads = new Map();
const qbankOptions = {userId:viewerId,allowedSubjects:[subject]};

function send(res,status,type,body,headers={}) {
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    ...headers});
  res.end(body);
}
const json = (res,status,value) => send(res,status,'application/json; charset=utf-8',JSON.stringify(value));
function sendDocx(res,file) {
  return send(res,200,mime,Buffer.from(file.bytes),{
    'Content-Disposition':"attachment; filename=\"optics-review.docx\"; filename*=UTF-8''"+encodeURIComponent(file.fileName),
    'Content-Length':String(file.bytes.byteLength)
  });
}
function buildWord(sectionId) {
  if (sectionId && !sections.has(sectionId)) return null;
  return buildKnowledgeChapterManual(db,viewer,{...scope,lessonGuide:true,sectionId});
}

const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url,origin);
    const path = url.pathname;
    // Browser links can cross sites when they open a page. Keep API, file, and subresource requests same-origin.
    const documentNavigation = req.method === 'GET' && ['/', '/knowledge', '/qbank'].includes(path)
      && req.headers['sec-fetch-mode'] === 'navigate' && req.headers['sec-fetch-dest'] === 'document';
    const foreign = (req.headers.origin && req.headers.origin !== origin) || req.headers['sec-fetch-site'] === 'cross-site';
    if (req.headers.host !== host+':'+port || (foreign && !documentNavigation)) {
      return json(res,403,{error:'local_origin_required'});
    }
    const params = url.searchParams;
    if (req.method === 'GET') {
      if (path === '/') return send(res,200,'text/html; charset=utf-8',index);
      if (path === '/knowledge' || path === '/qbank') {
        const selected = entries.find(item => item.sectionId === params.get('sectionId'));
        return send(res,200,'text/html; charset=utf-8',page(selected?.title || (path === '/qbank'?'关联练习':chapterTitle),
          '<main id="review-app"></main><output id="review-toast" role="status"></output>',true));
      }
      if (path === '/preview/manifest.json') return json(res,200,manifest);
      if (path === '/preview/session.js') return send(res,200,'application/javascript; charset=utf-8',bootstrap);
      if (path === '/preview/style.css') return send(res,200,'text/css; charset=utf-8',localStyle);
      if (assets.has(path)) return send(res,200,assets.get(path)+'; charset=utf-8',readFileSync(resolve(project,path.slice(1))));
      if (path === '/favicon.ico') return send(res,204,'image/x-icon','');
      if (path === '/api/v1/knowledge/catalog') return json(res,200,params.size ? await getKnowledgeCatalog(db,viewer,params) : catalog);
      if (path === '/api/v1/knowledge/list') return json(res,200,await listKnowledgeCards(db,viewer,params));
      if (path === '/api/v1/knowledge/detail') return json(res,200,await getKnowledgeDetail(db,viewer,params));
      if (path === '/api/v1/knowledge/section') return json(res,200,await getKnowledgeSectionDetail(db,viewer,params));
      if (path === '/api/v1/knowledge/question-source') return json(res,200,await getKnowledgeQuestionReferences(db,viewer,params));
      if (path.startsWith('/api/qbank/')) {
        if (path === '/api/qbank/stats') return json(res,200,await getQbankStats(db,{userId:viewerId,stage,subject}));
        if (params.get('stage') && params.get('stage') !== stage || params.get('subjectKey') && params.get('subjectKey') !== subject) {
          return json(res,403,{error:'optics_preview_scope'});
        }
        params.set('stage',stage);
        params.set('subjectKey',subject);
        if (path === '/api/qbank/catalog') return json(res,200,await listQbankCatalog(db,params,qbankOptions));
        if (path === '/api/qbank/questions') return json(res,200,await listQbankQuestions(db,params,qbankOptions));
        if (path === '/api/qbank/question') return json(res,200,await getQbankQuestion(db,params,qbankOptions));
      }
      if (path === '/api/v1/downloads/list') return json(res,200,{ok:true,files:[]});
      if (path === '/preview/word') {
        const file = await buildWord(params.get('sectionId'));
        return file ? sendDocx(res,file) : json(res,404,{error:'lesson_not_found'});
      }
      if (path.startsWith('/api/v1/downloads/file/')) {
        const file = downloads.get(path.split('/').at(-1));
        return file ? sendDocx(res,file) : json(res,404,{error:'download_not_found'});
      }
    }
    if (req.method === 'POST' && path === '/api/v1/downloads/generate') {
      let submitted = '';
      for await (const part of req) {
        submitted+=part;
        if (submitted.length>16384) return json(res,413,{error:'payload_too_large'});
      }
      const input = JSON.parse(submitted);
      if (input.docType !== 'kb_chapter_manual' || input.lessonGuide !== true || input.stage !== stage ||
          input.subject !== subject || input.bookId !== bookId || input.chapterId !== chapterId ||
          input.sectionId && !sections.has(input.sectionId)) {
        return json(res,400,{error:'invalid_preview_export',message:'选择本章或本节的教材精讲 Word。'});
      }
      const file = await buildWord(input.sectionId);
      const fileId = randomUUID();
      if (downloads.size>=32) downloads.delete(downloads.keys().next().value);
      downloads.set(fileId,file);
      return json(res,200,{ok:true,file:{fileId,fileName:file.fileName,fileType:'kb_chapter_manual',
        fileSize:file.bytes.byteLength,createdAt:new Date().toISOString(),downloadUrl:'/api/v1/downloads/file/'+fileId}});
    }
    return json(res,404,{error:'preview_route_not_found'});
  } catch (error) {
    console.error(error.message);
    return json(res,error.status||500,{error:error.code||'preview_request_error',message:error.message});
  }
});
server.listen(port,host,() => console.log(JSON.stringify({origin,manifest:origin+'/preview/manifest.json',lessons:entries.length,books,sqlite:'read-only'})));

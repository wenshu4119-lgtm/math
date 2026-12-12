// Read only, no student tables, no provider requests. Run on a content-only SQLite copy.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { reviewedGuide, reviewedHandout, reviewedBankQuestion, reviewedTraining, reviewedRecitation } from '../src/reviewed-curriculum.mjs';
const katex=createRequire(import.meta.url)('../public/vendor/katex-0.19.1/katex.min.js');
const [mainFile,mathFile,destination]=process.argv.slice(2);
const main=new DatabaseSync(mainFile,{readOnly:true});
const math=new DatabaseSync(mathFile,{readOnly:true});
const stats={},flags=[], cache=new Map();
let where, id;
function audit(expr) {
  const value=expr.trim();
  if (!value) return;
  stats[where].expressions++;
  if (!cache.has(value)) {
    let reason='';
    if (/(?<![A-Za-z\\])(?:[a-zA-Z]inmathbb|mathbb\s*[RNZCQ]|[dt]?frac\s*\{|sqrt\s*\{|begin\{(?:aligned|array)|[a-z]infty\b)|[\u0008\u000c\u000b\ufffd]/u.test(value)) reason='escape';
    try {katex.renderToString(value,{strict:'ignore',throwOnError:true,trust:false,maxExpand:400,output:'html'});}
    catch (e) {reason=e.message.split('\n')[0].slice(0,110);}
    cache.set(value,reason);
  }
  const issue=cache.get(value);
  if (issue) {
    stats[where].issues++;
    flags.push({table:where,id,issue,value:value.slice(0,220)});
  }
}
function visit(data,field='') {
  if (data == null) return;
  if (typeof data==='object') {
    if (data.type==='latex' && data.latex) return audit(data.latex);
    for (const [key,child] of Object.entries(data)) visit(child,field==='templateFramework' ? 'templateFramework' : key);
    return;
  }
  if (typeof data!=='string' || data.includes('<svg')) return;
  if (/^(latex|formula)$/u.test(field) && !/\b[A-Za-z]{4,}\b[^\\]+____/.test(data) && !data.includes('\\(') && !data.includes('\\[') && !data.includes('$')) return audit(data);
  for (const m of data.matchAll(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([^$]+)\$\$|(?<!\\)\$([^$\r\n]+?)\$/gu)) audit(m[1]||m[2]||m[3]||m[4]);
  if (/xinmathbb|undefined\s*\d+\s*分/.test(data)) flags.push({table:where,id,issue:'semantic',value:data.slice(0,90)});
}
for (const [db,table,primary,transform] of [
  [main,'knowledge_textbook_lesson_guides','section_id',reviewedGuide],
  [main,'question_bank','q_id',reviewedBankQuestion],
  [main,'knowledge_base','kb_id'],[main,'art_120d_questions','question_id',reviewedTraining],
  [main,'art_120d_explanations','question_id'],[main,'art_100d_items','item_id',reviewedRecitation],
  [main,'art_mock_paper_questions','question_id'],[math,'senior_math_handout_questions','id',reviewedHandout]
]) {
  where=table;
  stats[table]={rows:0,expressions:0,issues:0};
  for (const original of db.prepare('SELECT * FROM '+table).iterate()) {
    id=original[primary];
    stats[table].rows++;
    const row=transform ? transform(original) : original;
    if (table==='knowledge_textbook_lesson_guides') visit(row);
    else for (const [key,text] of Object.entries(row)) {
      if (typeof text!=='string' || !text || /(^source|svg|image|_hash|semantic_sig|^id$)/.test(key)) continue;
      if (/^[\[{"]/.test(text) && /(_json|answers|options)$/.test(key)) {
        let data;
        try {data=JSON.parse(text);} catch {data=text;}
        visit(data);
      } else visit(text);
    }
  }
  console.log(table,stats[table]);
}
main.close();math.close();
writeFileSync(destination,JSON.stringify({stats,unique:cache.size,flags}));
console.log(cache.size,flags.length);

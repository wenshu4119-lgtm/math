// Offline only: read local JSON and build a manifest. No URL, token or DB argument.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const norm=x=>x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
const hash=x=>createHash('sha256').update(x).digest('hex')
const quarantine=new Set(['immersive','isolated','iii','ii','language)','right)','exert...o'])
const categories=new Set(['word','phrase','sentence','writing'])
export const fields='entry_id rev lemma_norm pos sense_key kind body_json sources_json rights_ref status reviewer hash'.split(' ')
// This statement accepts draft rows only. No statement targets learner data.
export const insertDraft=`INSERT INTO el_lexeme(${fields.join(',')})
 SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE ?='draft'
 AND NOT EXISTS (SELECT 1 FROM el_lexeme WHERE entry_id=? OR (kind=? AND lemma_norm=?))
 ON CONFLICT DO NOTHING`
export function bindDraft(r){
 if(r.length!==fields.length||r[9]!=='draft'||r[1]!==1||quarantine.has(norm(r[2])))throw Error('仅接受新词草稿')
 return [...r,r[9],r[0],r[5],r[2]]
}
export function compare(incoming,existing=[]){
 const byID=new Map(),byText=new Map(),rows=[],conflicts=[]
 const token=r=>r[5]+'\n'+norm(r[2])
 function remember(r){
   if(!Array.isArray(r)||r.length!==fields.length||!r[0]||!categories.has(r[5]))throw Error('候选字段不完整')
   byID.set(r[0],r);byText.set(token(r),r)
 }
 for(const r of existing)remember(r)
 let unchanged=0
 for(const r of incoming){
   const prior=byID.get(r[0])||byText.get(token(r))
   if(prior){
    if(prior[0]===r[0]&&prior[11]===r[11]&&token(prior)===token(r))unchanged++
    else conflicts.push({head:r[2],existing:prior[0],candidate:r[0],reason:'同形或 ID 冲突，保留旧义项并交人工复核'})
    continue
   }
   bindDraft(r);remember(r);rows.push(r)
 }
 return {table:'el_lexeme',fields,rows,conflicts,unchanged,added:rows.length}
}
export function incoming(entries){
 if(!Array.isArray(entries))throw Error('补词输入为 JSON 数组')
 return entries.map(e=>{
   for(const key of ['kind','head','meaning','source','sourceVersion']){
     if(typeof e[key]!=='string'||!e[key].trim()||e[key].length>2000)throw Error('需补充 '+key)
   }
   const head=norm(e.head)
   if(!categories.has(e.kind)||!head||quarantine.has(head)||e.source.includes('hold-'))throw Error('来源或分类待核')
   const id='inc-'+hash(e.kind+'\n'+head).slice(0,24)
   const body=JSON.stringify({id,kind:e.kind,word:e.head.trim(),meaning:e.meaning,context:null})
   const source=JSON.stringify([e.source+'@'+e.sourceVersion])
   const pos=e.pos||'',rights=e.rightsRef||''
   return [id,1,head,pos,id,e.kind,body,source,rights,'draft',null,hash(JSON.stringify([body,source,pos,rights]))]
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2)
 if(args[0]!=='--dry-run'||args.length>3)throw Error('node increment.mjs --dry-run [补充.json] [上次清单.json]')
 const read=name=>JSON.parse(readFileSync(name,'utf8').replace(/^\uFEFF/,''))
 const base=read(new URL('./english-review/dry-run.json',import.meta.url))
 const previous=args[2]?read(args[2]).rows:base.rows
 const delta=compare(args[1]?incoming(read(args[1])):base.rows,previous)
 const manifest={table:'el_lexeme',fields,rows:previous.concat(delta.rows)}
 const write=(file,value)=>writeFileSync(new URL('./english-review/'+file,import.meta.url),JSON.stringify(value,null,1))
 const key=hash(JSON.stringify(manifest)).slice(0,16)
 if(args[1])write('manifest-'+key+'.json',manifest)
 write(args[1]?'delta-'+key+'.json':'repeat.json',delta)
 console.log({previous:previous.length,added:delta.added,unchanged:delta.unchanged,review:delta.conflicts.length,manifest:key})
}

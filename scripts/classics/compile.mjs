import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sqlText = value => typeof value === 'number' ? String(value) : "'" + String(value).replaceAll("'", "''") + "'";
export const schema = readFileSync(new URL('../../migrations/20261216_art_classic_units.sql', import.meta.url),'utf8');
export function compile(batch,cards) {
  assert.match(batch,/^batch[0-9]{2}$/);
  const rows=[], keys=new Set();
  for (const card of cards) {
    const {work,title,author,textbook,source,parts,number}=card;
    assert.match(work,/^[wsx][0-9]{2}$/);
    assert.ok(title && author && textbook && /^https:\/\//.test(source));
    assert.ok(Number.isSafeInteger(number) && number>0 && number<=40 && card.units.length);
    for (const u of card.units) {
      const unitId=work+'-'+u.part;
      assert(!keys.has(unitId),'Duplicate unit '+unitId); keys.add(unitId);
      assert.ok(Number.isInteger(u.part) && u.part>=1 && u.part<=parts && parts<=4);
      assert.ok(u.gist && u.notes?.length && u.warn && u.prompt && u.answers?.length && u.text?.trim());
      assert.ok(!/[\uFFFD\u0000<>]|\{\{blank\}\}/u.test(u.text),unitId);
      for (const a of [...u.answers,...u.warn,...Object.keys(u.ruby)]) assert.ok(a && u.text.replace(/\s/g,'').includes(a),unitId+' 编校 '+a);
      assert.ok(!u.prompt.includes('|') && typeof u.advanced[1]?.[0]==='string' && u.advanced[1].length>=2,'Invalid exercise '+unitId);
      assert.ok(!u.answers.some(a=>u.prompt.includes(a)),unitId+' 题干包含答案');
      assert.ok(u.advanced[0] && u.advanced[1]?.[u.advanced[2]] && u.advanced[3]);
      const tier=work.startsWith('x')?2:1;
      const payload=JSON.stringify({...u,source});
      const fields=[unitId,card.revision||1,work,u.part,parts,'cn',tier,number*10+u.part,title,author,textbook,
        tier===1?'senior_cn_c13_i1':'senior_cn_c13_i2',u.minutes,payload];
      rows.push([...fields,hash(fields),batch]);
    }
  }
  const sha=hash(rows);
  // A conflicting hash deliberately violates a CHECK, never replaces a row.
  const insert=rows.map(row=>"INSERT INTO art_classic_units VALUES ("+row.map(sqlText).join(',')+
    ") ON CONFLICT(unit_id,revision) DO UPDATE SET content_sha256='' WHERE content_sha256<>excluded.content_sha256 OR batch_key<>excluded.batch_key;");
  const manifest="INSERT INTO art_classic_releases VALUES ("+sqlText(batch)+",0,"+rows.length+","+sqlText(sha)+
    ") ON CONFLICT(batch_key) DO UPDATE SET manifest_sha256='' WHERE manifest_sha256<>excluded.manifest_sha256;";
  return {sha,rows,statements:[...insert,manifest]};
}
export async function loadBatch(name) {
  assert.match(name,/^batch[0-9]{2}$/);
  return compile(name,(await import('./data/'+name+'.mjs')).default);
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const db=new DatabaseSync(':memory:');db.exec(schema);
  const names=process.argv.slice(2);
  for(const name of names.length?names:['batch01']){
    const {sha,rows,statements}=await loadBatch(name);
    const before=db.prepare('SELECT count(*) n FROM art_classic_units').get().n;
    for(let n=0;n<2;n++)db.exec('BEGIN;'+statements.join('\n')+'COMMIT;');
    assert.equal(db.prepare('SELECT count(*) n FROM art_classic_units').get().n,before+rows.length);
    console.log(name,rows.length,sha);
  }
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  db.close();
}

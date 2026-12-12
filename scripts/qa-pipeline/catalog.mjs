import {getPublicCatalogPayload} from '../../manual-catalog.mjs';
import {isArtSprintQuestionUsable} from '../../question-quality-gate.mjs';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {state} from './math-check.mjs';
const catalogs=getPublicCatalogPayload();
const tree=[];
for(const [stage,subjects] of Object.entries(catalogs)){
  for(const [subject,book] of Object.entries(subjects)){
    for(const chapter of book.chapters)for(const item of chapter.items)tree.push({
      stage,subject,group:chapter.group,chapter:chapter.chapterId,chapterTitle:chapter.title,node:item.nodeId,title:item.title,level:item.difficultyTag
    });
  }
}
const db=new DatabaseSync(path.join(state,'main.sqlite'),{readOnly:true});
const available=[];
for(const q of db.prepare("SELECT * FROM question_bank WHERE stage='senior' AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')").iterate()){
  if(isArtSprintQuestionUsable(q))available.push(q.q_id);
}
fs.writeFileSync(path.join(state,'catalog.json'),JSON.stringify({tree,available}));
console.log('Catalogue',tree.length,'art suitability',available.length);
db.close();

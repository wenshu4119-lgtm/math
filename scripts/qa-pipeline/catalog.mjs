import {getPublicCatalogPayload} from '../../manual-catalog.mjs';
import {isArtSprintQuestionUsable} from '../../question-quality-gate.mjs';
import {matchLegacyTextbookSection} from '../../knowledge-legacy-textbook.mjs';
import {QBANK_USABLE_SQL,QBANK_REAL_SQL} from '../../qbank-library.mjs';
import {ENGLISH_WRITTEN_QUESTION_SQL} from '../../src/english-written-scope.mjs';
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
const legacy=[];
const refs=db.prepare('SELECT k.kb_id,k.textbook_ref,k.node_id,k.subject_key,m.stage FROM knowledge_base k JOIN manual_nodes m ON m.node_id=k.node_id AND m.subject_key=k.subject_key WHERE NOT EXISTS(SELECT 1 FROM knowledge_card_placements p WHERE k.kb_id=p.kb_id)').all();
for(const book of db.prepare('SELECT stage,subject_key AS subjectKey,title AS bookTitle,book_id FROM knowledge_textbook_books').all()){
  const sections=db.prepare('SELECT s.section_id AS id,s.title,c.chapter_id AS chapterId,c.title AS chapterTitle FROM knowledge_textbook_chapters c JOIN knowledge_textbook_sections s ON s.chapter_id=c.chapter_id WHERE c.book_id=?').all(book.book_id);
  for(const card of refs.filter(r=>r.stage===book.stage&&r.subject_key===book.subjectKey)){
    const mapped=matchLegacyTextbookSection(book,sections,card.textbook_ref);
    if(mapped)legacy.push({node:card.node_id,card:card.kb_id,section:mapped.id});
  }
}
const published=db.prepare("SELECT q.q_id,("+QBANK_REAL_SQL+") AS exam FROM question_bank q WHERE ("+QBANK_USABLE_SQL+") AND ("+ENGLISH_WRITTEN_QUESTION_SQL+") AND q.review_status IN ('approved','verified')").all();
fs.writeFileSync(path.join(state,'catalog.json'),JSON.stringify({tree,available,legacy,published}));
console.log('Catalogue',tree.length,'art suitability',available.length);
db.close();

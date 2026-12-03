import { readFileSync } from 'node:fs';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { historyTextbooks } from './history-textbook.mjs';

export { historyTextbooks } from './history-textbook.mjs';

const nodes = new Map(FULL_MANUAL_CATALOG.senior.hist.flatNodes.map(node => [node.nodeId,node]));
const wrongTypes = { 时:'时空错位', 泛:'以偏概全', 因:'因果倒置', 偷:'偷换概念', 材:'材料无据' };
const letters = 'ABCD';
const answerSequences = [
  'BACABDBDACDBACCD','BDCDACBCABDDBACA','BBDDAABADCCBDCAC','BACBDBCADDACBDAC',
  'BCABBCADCABCDADD','ABDCBCBADAABDCCD','DDBADDACCBABBCAC','BCDDACBACCBADDBA'
];

function readBook(key, expected) {
  const file = new URL(`./history-choices-${key.toLowerCase()}.txt`, import.meta.url);
  const rows = readFileSync(file,'utf8').trim().split(/\r?\n/);
  if (rows.length !== expected) throw Error(`${key} expects ${expected} history choice rows, received ${rows.length}`);
  return rows.map((line,index) => {
    const parts = line.split('|').map(piece => piece.trim());
    if (parts.length !== 8 || parts.some(value => !value)) throw Error(`${key} row ${index + 1}: incomplete history item`);
    const [ref,timeAnchor,stem,correct,...tail] = parts;
    const [textbookKey,leaf] = ref.split(':');
    const textbook = historyTextbooks[textbookKey];
    const nodeId = `${textbook?.catalogueChapterId}_i${leaf}`;
    const node = nodes.get(nodeId);
    if (!textbook || !node || !textbookKey.startsWith(key)) throw Error(`${key} row ${index + 1}: invalid textbook or catalogue node ${ref}`);
    const wrong = tail.slice(0,3).map(item => {
      const [option,kind,why,...extra] = item.split('~');
      const type = wrongTypes[kind];
      if (!option || !type || !why || extra.length) throw Error(`${key} row ${index + 1}: invalid distractor explanation`);
      return {option,type,why};
    });
    const chain = tail[3].split('~');
    if (chain.length !== 3 || chain.some(value=>!value)) throw Error(`${key} row ${index + 1}: causal chain missing`);
    return { textbookKey,nodeId,timeAnchor,stem,correct,wrong,chain,nodeTitle:node.title };
  });
}

const books = [['U',40],['W',32],['P',24],['E',16],['C',16]].map(([key,expected]) => readBook(key,expected));

export const historyChoices = Array.from({length:8},(_,paperIndex)=> books.flatMap(book=>book.filter((_,i)=>i%8===paperIndex))
  .map(({textbookKey,nodeId,nodeTitle,timeAnchor,stem,correct,wrong,chain},index)=> {
    const position = letters.indexOf(answerSequences[paperIndex][index]);
    const items = [...wrong.slice(paperIndex%3),...wrong.slice(0,paperIndex%3)];
    items.splice(position,0,{option:correct});
    const [background,mechanism,impact] = chain;
    const takeaway = `定位${timeAnchor}。${background} → ${mechanism} → ${impact}。据此选择“${correct}”。`;
    return {
      paper:paperIndex+1,number:index+1,kind:'choice',points:3,textbookKey,nodeId,nodeTitle,
      stem:`${stem.replace(/[。？]$/,'')}（　　）`, options:items.map(item=>item.option), answer:letters[position],
      distractors:items.flatMap(({type,why},optionIndex)=>type?[{option:letters[optionIndex],type,why}]:[]),
      timeAnchor,chain,takeaway,analysis:takeaway,
      recalls:[
        {prompt:`${timeAnchor}：由“${background}”发展到“${impact}”，中间的举措或机制是______。`,answer:mechanism},
        {prompt:`${timeAnchor}：${mechanism}。据此可得出的判断是______。`,answer:correct}
      ]
    };
  })).flat();

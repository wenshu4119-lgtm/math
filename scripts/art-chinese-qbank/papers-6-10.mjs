import paper6 from './last-paper-6.mjs';
import paper7 from './last-paper-7.mjs';
import paper8 from './last-paper-8.mjs';
import paper9 from './last-paper-9.mjs';
import paper10 from './last-paper-10.mjs';

const letters = ['A','B','C','D'];

function rotateOptions(item, paperNumber) {
  if (item.type !== '选择') return item;
  const shift = (paperNumber + item.no * 3 + Math.trunc(item.no / 4)) % 4;
  const indexes = letters.map((_letter,index)=>(index+shift)%4);
  return {
    ...item, options:indexes.map(index=>item.options[index]),
    answer:letters[indexes.indexOf(letters.indexOf(item.answer))],
    optionDiagnostics:indexes.map((index,position)=>({...item.optionDiagnostics[index],option:letters[position]}))
  };
}

export const lastPapers = [paper6, paper7, paper8, paper9, paper10].map(paper=>({
  ...paper,groups:paper.groups.map(group=>({...group,questions:group.questions.map(item=>rotateOptions(item,paper.number))}))
}));

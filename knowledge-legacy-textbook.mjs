import { resolveKnowledgeBook } from './knowledge-curriculum.mjs';

const chineseDigit = {零:0,一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
const ordinal = '[0-9一二三四五六七八九十]+';
const chapterOrdinal = new RegExp('第\\s*('+ordinal+')\\s*(?:章|单元)','gu');
const chapterLabel = new RegExp('^(?:第\\s*'+ordinal+'\\s*(?:章|单元)|专题\\s*'+ordinal+')\\s*[:：]?\\s*','u');
const sectionLabel = new RegExp('^(?:课题\\s*'+ordinal+'|第\\s*'+ordinal+'\\s*[课节]|§?\\s*\\d+\\.\\d+(?:\\.\\d+)?|\\d+\\.\\s+)\\s*[:：]?\\s*','u');
const sectionStart = new RegExp('第\\s*'+ordinal+'\\s*[课节]|课题\\s*'+ordinal+'|§\\s*\\d+\\.\\d+(?:\\.\\d+)?','gu');
const sectionNumber = new RegExp('^第\\s*('+ordinal+')\\s*课','u');
const allowedReference = /人教版|人教\s*[Aa]\s*版|统编版|国家中小学智慧教育平台/u;
const explicitPriorEdition = /(?:200[0-9]|201[0-9])\s*年\s*(?:版(?:课标)?|修订版)|旧(?:课标|教材|版)|英语\s*[（(]?新目标/u;
const pageReference = /(?:第\s*\d+\s*(?:[—–至～-]\s*(?:第\s*)?\d+\s*)?页(?:\s*至\s*第?\s*\d+\s*页)?|\bP\s*\d+(?:\s*[—–～-]\s*P?\s*\d+)?)/giu;

function asNumber(raw) {
  if (/^\d+$/u.test(raw)) return Number(raw);
  const parts = raw.split('十');
  if (parts.length === 2) return (chineseDigit[parts[0]] ?? 1)*10+(chineseDigit[parts[1]] ?? 0);
  return chineseDigit[raw];
}

function normalize(value) {
  return value.normalize('NFKC').toLocaleLowerCase().replace(/[\s《》〈〉"“”'‘’·:：、，,。.!?！？—–-]/gu,'');
}
function sectionName(title) {
  return normalize(title.normalize('NFKC').replace(sectionLabel,''));
}

export function legacyTextbookChapterName(title) {
  return normalize(title.normalize('NFKC').replace(chapterLabel,''));
}

function oneVolume({stage,subjectKey,bookTitle},ref) {
  const scope = {stage,subjectKey};
  const expected = resolveKnowledgeBook(scope,bookTitle).id;
  if (expected.endsWith('_review')) return false;
  const markers = stage === 'junior'
    ? /[七八九789]年级\s*[（(]?\s*(?:[上下]\s*册|全(?:一)?册)/gu
    : /中外历史纲要\s*[（(]\s*[上下]\s*[）)]|(?:选择性\s*必修|选必|必修)\s*(?:第\s*)?[一二三四五12345上中下](?:\s*册)?/gu;
  const volumes = new Set([...ref.matchAll(markers)].map(([value]) => resolveKnowledgeBook(scope,value).id));
  if (subjectKey === 'hist') {
    // The compulsory history book title is the distinguishing part of the reference.
    // Ignore a generic compulsory token when the exact one-book title is already present.
    if (volumes.size > 1) volumes.delete(scope.stage+'_'+scope.subjectKey+'_review');
  }
  return volumes.size === 1 && volumes.has(expected);
}

function citationEntries(ref) {
  const entries = [...ref.matchAll(/《([^《》]{1,170})》/gu)].map(match => match[1]);
  const withoutPages = ref.replace(pageReference,'｜').replace(/第\s*\d+\s*页/gu,'｜');
  for (const part of withoutPages.split(/[·｜|；;\n]/u)) {
    entries.push(part);
    for (const match of part.matchAll(sectionStart)) entries.push(part.slice(match.index));
    const parenthetical = part.matchAll(/[（(]([^（）()]{1,170})[）)]/gu);
    for (const entry of parenthetical) entries.push(entry[1]);
  }
  const referenceNote = /\s*[（(](?:印刷页|教材参照|课例|原理参照|课首|教材起页)[^（）()]*[）)]\s*$/u;
  return new Set(entries.map(entry=>sectionName(entry.trim().replace(referenceNote,''))).filter(Boolean));
}

export function matchLegacyTextbookSection(scope,sections,textbookRef) {
  if (typeof textbookRef!=='string' || !textbookRef.trim()) return null;
  const ref = textbookRef.normalize('NFKC');
  if (!allowedReference.test(ref) || (scope.stage==='junior' && explicitPriorEdition.test(ref)) || !oneVolume(scope,ref)) return null;
  const namedChapters = new Set([...ref.matchAll(chapterOrdinal)].map(match=>asNumber(match[1])).filter(Number.isFinite));
  if (namedChapters.size>1) return null;
  const chapter = namedChapters.values().next().value;
  const eligible = sections.filter(section => chapter===undefined ||
    asNumber([...section.chapterTitle.matchAll(chapterOrdinal)][0]?.[1] || '')===chapter);
  const entries = citationEntries(ref);
  const named = eligible.filter(section => entries.has(sectionName(section.title)));
  if (named.length) return named.length===1 ? named[0] : null;
  if (scope.subjectKey!=='hist' || scope.stage!=='senior' || chapter===undefined) return null;
  const citedLessons = new Set([...ref.matchAll(new RegExp('第\\s*('+ordinal+')\\s*课(?!题)','gu'))]
    .map(match=>asNumber(match[1])).filter(Number.isFinite));
  if (citedLessons.size!==1) return null;
  const [lesson] = citedLessons;
  const ordered = eligible.filter(section => asNumber(sectionNumber.exec(section.title)?.[1] || '')===lesson);
  return ordered.length===1 ? ordered[0] : null;
}

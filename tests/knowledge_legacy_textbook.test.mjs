import assert from 'node:assert/strict';
import test from 'node:test';
import { matchLegacyTextbookSection } from '../knowledge-legacy-textbook.mjs';

test('legacy textbook references require one exact book and section, without guessing unsupported editions',() => {
  const scope = {stage:'junior',subjectKey:'chem',bookTitle:'九年级上册'};
  const section = {id:'air',chapterTitle:'第二单元 空气和氧气',title:'课题1 我们周围的空气'};
  const other = {id:'oxygen',chapterTitle:'第二单元 空气和氧气',title:'课题2 氧气'};
  const sections = [section,other];
  const ref = '人教版《化学》九年级上册（依据2022年版课标修订）第30页至第37页·我们周围的空气';
  assert.equal(matchLegacyTextbookSection(scope,sections,ref),section);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref.replace('上册','下册')),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref+'与污染防治'),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref+'；氧气'),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref+'；九年级下册'),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref.replace('2022年版课标','2011年版课标')),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref.replace('依据2022年版课标修订','2012 年版')),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref.replace('依据2022年版课标修订','2012年修订版')),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,ref.replace('·','·第六单元·')),null);
  assert.equal(matchLegacyTextbookSection(scope,[...sections,{...section,id:'duplicate'}],ref),null);
  assert.equal(matchLegacyTextbookSection(scope,sections,'人教版《化学》九年级上册第30页'),null);

  const physics = {id:'time',chapterTitle:'第一章 运动的描述',title:'2. 时间 位移'};
  assert.equal(matchLegacyTextbookSection({stage:'senior',subjectKey:'phys',bookTitle:'必修第一册'},[physics],
    '人教版高中物理必修第一册 P15–P20《时间 位移》 · 原理参照'),physics);
});

test('the matched history lesson ordinal is bounded by exact volume and chapter evidence',() => {
  const scope = {stage:'senior',subjectKey:'hist',bookTitle:'必修 中外历史纲要（上）'};
  const section = {id:'song',chapterTitle:'第三单元 辽宋夏金多民族政权的并立与元朝的统一',title:'第9课 两宋的政治和军事'};
  const ref = '统编版《中外历史纲要（上）》（国家中小学智慧教育平台目录版）第3单元 第9课 P52（印刷页码·课首）';
  assert.equal(matchLegacyTextbookSection(scope,[section],ref),section);
  assert.equal(matchLegacyTextbookSection(scope,[section],ref.replace('（上）','（下）')),null);
  assert.equal(matchLegacyTextbookSection(scope,[section],ref.replace('第3单元','第2单元')),null);
  assert.equal(matchLegacyTextbookSection(scope,[section],ref.replace('第3单元','')),null);
  assert.equal(matchLegacyTextbookSection(scope,[section],ref+'、第10课'),null);
});

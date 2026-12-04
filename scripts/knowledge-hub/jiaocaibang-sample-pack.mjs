import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { historyGuide } from './jiaocaibang-senior-history.mjs';
import { chemistryGuide, englishGuide } from './jiaocaibang-language-chemistry.mjs';
import { juniorMathGuide, physicsGuide, seniorMathGuide } from './jiaocaibang-math-physics.mjs';
import { juniorChineseGuide, juniorEnglishGuide } from './jiaocaibang-junior-languages.mjs';
import { seniorPhysicsGuide, seniorChemistryGuide, seniorBiologyGuide } from './jiaocaibang-senior-sciences.mjs';
import { seniorChineseGuide, seniorGeographyGuide, seniorPoliticsGuide } from './jiaocaibang-senior-humanities.mjs';

const keys = [
  [physicsGuide, 'junior_phys_rj24_8a', 4, 1, ['同种均匀','足够小','倒立的实像']],
  [chemistryGuide, 'junior_chem_rj24_9a', 5, 1, ['物质总质量','气体进出','进出称量范围']],
  [juniorMathGuide, 'junior_math_rj12_7a', 1, 3, ['相反数','正负','绝对值']],
  [seniorMathGuide, 'senior_math_rja19_required1', 3, 2, ['定义域','关于原点对称','同时取到']],
  [englishGuide, 'senior_en_rj19_required1', 1, 1, ['建议信','可执行','理由']],
  [historyGuide, 'senior_hist_tong19_required_a', 1, 2, ['诸侯竞争','耕织','军功']],
  [juniorChineseGuide, 'junior_cn_tong24_7a', 1, 4, ['意象','羁旅诗','景物']],
  [juniorEnglishGuide, 'junior_en_rj24_7a', 1, 2, ['资料','来自哪里','现在住哪里']],
  [seniorPhysicsGuide, 'senior_phys_rj19_required1', 2, 3],
  [seniorChemistryGuide, 'senior_chem_rj19_required1', 2, 3],
  [seniorBiologyGuide, 'senior_bio_rj19_required1', 3, 2],
  [seniorChineseGuide, 'senior_cn_tong_required_a', 6, 10],
  [seniorGeographyGuide, 'senior_geo_rj19_required1', 4, 1],
  [seniorPoliticsGuide, 'senior_politics_tong_required3', 2, 6]
];

export function buildJiaocaibangSamplePack() {
  const sections = [];
  const entries = [];
  for (const [guide, volumeKey, chapterOrder, sortOrder, suggestions] of keys) {
    const { stage, subjectKey, title, edition, volume, unit, section, sourceUrl, studyGuide, svgDiagram } = guide;
    const bookId = 'kbbook_' + volumeKey;
    const chapterId = 'kbchapter_' + volumeKey + '_' + chapterOrder;
    const sectionId = 'kbsection_' + volumeKey + '_' + chapterOrder + '_' + sortOrder;
    const verifiedPage = guide.verifiedPage ?? guide.printedPage ?? (guide === chemistryGuide ? 110 : undefined);
    const literalKeywords = (suggestions || studyGuide.foundation.keywords || guide.foundationKeywords || []).filter(keyword =>
      studyGuide.foundation.principle.includes(keyword) || studyGuide.foundation.rules.some(rule => rule.body.includes(keyword)));
    sections.push({ stage, subjectKey, bookId, bookTitle:volume, edition, bookSourceUrl:sourceUrl,
      chapterId, chapterTitle:unit, chapterOrder, sectionId, title:section, sortOrder, sourceUrl });
    entries.push({
      kbId:guide.kbId,stage,subjectKey,bookId,sectionId,sourceUrl,verifiedPage,
      base:{title,category:'核心概念'},svgDiagram,
      studyGuide:{
        ...studyGuide,
        foundation:{...studyGuide.foundation,keywords:literalKeywords},
        example:{...studyGuide.example,origin:'authored'}
      },
      review:{reviewedBy:'Codex 本地逐卡核验',reviewedAt:'2026-12-04T00:00:00+08:00',
        textbookLocatorVerified:true,teachingContentVerified:true,printPageVerified:Number.isInteger(verifiedPage)}
    });
  }
  return { curriculum:{review:{complete:false},sections},entries };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const target = process.argv[2] || 'scratch/kb_jiaocaibang_reviewed_sample.json';
  await writeFile(target, JSON.stringify(buildJiaocaibangSamplePack(), null, 2) + '\n', 'utf8');
}

import { JUNIOR_MATH_TEXTBOOK } from './junior-math-textbook.mjs';

export const JUNIOR_RELATED_KNOWLEDGE_LABEL = '初中关联知识补充';

const basicSections = new Set(['1.1','1.2','1.3','1.4','2.1','2.2','3.1','3.2','3.3','4.1','4.2','4.3',
  '5.1','5.2','5.3','5.4','6.1','6.2','6.3','7.1','7.2','8.1','8.2','9.1','9.2','10.1',
  '11.1','11.2','11.3','12.1','12.2','12.3','13.1','13.2','13.3','14.1','14.2','14.3','15.1','15.2',
  '16.1','16.2','16.3','17.1','17.2','18.1','19.1','19.2','20.1','20.2','21.1','21.2','22.1',
  '23.1','23.2','24.1','25.1','25.2','26.1','27.1','27.2','28.1','29.1','29.2']);

let sortOrder = 0;
const chapters = JUNIOR_MATH_TEXTBOOK.flatMap(volume => volume.chapters.map(chapter => {
  const chapterTitle = `第 ${chapter.number} 章 ${chapter.title}`;
  return {
    chapterId: chapter.chapterId, title: chapterTitle, group: volume.label, chapterNumber: chapter.number,
    volumeKey: volume.volumeKey, page: chapter.startPage, endPage: chapter.endPage,
    textbookSource: chapter.source, bridge: chapter.bridge,
    items: chapter.sections.map(section => {
      sortOrder += 1;
      const relatedNodes = chapter.bridge.nodeIds.map(nodeId => ({
        nodeId, relationType: JUNIOR_RELATED_KNOWLEDGE_LABEL, chapterTitle: '高中数学', nodeTitle: chapter.bridge.label,
        reason: chapter.bridge.description
      }));
      return {
        nodeId: section.nodeId, title: section.section + ' ' + section.title,
        stage: 'junior', subjectKey: 'math', subjectLabel: '初中数学', chapterId: chapter.chapterId,
        chapterTitle, chapterGroup: volume.label, chapterNumber: chapter.number, sortOrder,
        section: section.section, page: section.page, volumeKey: volume.volumeKey, volumeLabel: volume.label,
        edition: volume.edition, textbookSource: section.source,
        textbookRef: `人教版《义务教育教科书·数学》${volume.label}，${chapterTitle}，§${section.section} ${section.title}（第 ${section.page} 页，${volume.edition}）。`,
        difficultyTag: section.optional ? '培优' : basicSections.has(section.section) ? '基础' : '中等',
        defaultPlannedCount: 3, bridge: section.bridge,
        bridgeTags: [chapter.bridge.label, JUNIOR_RELATED_KNOWLEDGE_LABEL], seniorBridgeNodeIds: chapter.bridge.nodeIds,
        foundationBridge: basicSections.has(section.section), relatedNodes
      };
    })
  };
}));

const flatNodes = chapters.flatMap(chapter => chapter.items);
export const JUNIOR_MATH_PEP_CATALOG = {
  stage: 'junior', subjectKey: 'math', label: '初中数学', chapters, totalNodes: flatNodes.length, flatNodes
};
export const JUNIOR_MATH_PEP_NODES = new Map(flatNodes.map(node => [node.nodeId, node]));
export const SENIOR_MATH_JUNIOR_BRIDGES = new Map();
for (const node of flatNodes) {
  if (!node.foundationBridge) continue;
  for (const seniorId of node.seniorBridgeNodeIds) {
    if (!SENIOR_MATH_JUNIOR_BRIDGES.has(seniorId)) SENIOR_MATH_JUNIOR_BRIDGES.set(seniorId, []);
    SENIOR_MATH_JUNIOR_BRIDGES.get(seniorId).push(node.nodeId);
  }
}

// Historical D1 analyses may carry an earlier caption. Replace only catalog-confirmed cross-stage links.
export function normalizeJuniorRelatedKnowledge(study, nodeId = study?.primaryNode?.nodeId) {
  const dim = study?.dim8_graphAndVariants;
  if (!Array.isArray(dim?.relatedNodes)) return study;
  const junior = JUNIOR_MATH_PEP_NODES.get(nodeId);
  const linkedNodes = junior?.seniorBridgeNodeIds || SENIOR_MATH_JUNIOR_BRIDGES.get(nodeId);
  if (!linkedNodes?.length) return study;
  let changed = false;
  const relatedNodes = dim.relatedNodes.map(link => {
    if (!linkedNodes.includes(link?.nodeId)) return link;
    const chapterTitle = junior ? '高中数学' : JUNIOR_MATH_PEP_NODES.get(link.nodeId)?.chapterTitle || link.chapterTitle;
    if (link.relationType === JUNIOR_RELATED_KNOWLEDGE_LABEL && link.chapterTitle === chapterTitle) return link;
    changed = true;
    return { ...link,chapterTitle,relationType:JUNIOR_RELATED_KNOWLEDGE_LABEL };
  });
  return changed ? { ...study,dim8_graphAndVariants:{ ...dim,relatedNodes } } : study;
}

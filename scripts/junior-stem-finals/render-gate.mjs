import { Buffer } from 'node:buffer';
import { fileURLToPath } from 'node:url';
import { hydrateBankQuestionFull } from '../../art-light-table.mjs';
import { buildScoreLessonHandoutDocx } from '../../art-docx-exports.mjs';
import { buildPaperDocument } from '../../qbank-library.mjs';

const include = (buffer, figure) => Boolean(figure) && buffer.includes(Buffer.from(figure, 'utf8'));
const date = '2026-12-03';

function handout(question) {
  return Buffer.from(buildScoreLessonHandoutDocx({
    handout: {
      title: '两小时面授攻坚讲义内联图解核验',
      date,
      generatedAt: date,
      edition: 'teacher',
      subjectKey: question.subjectKey,
      units: [{
        nodeTitle: question.manualNodeTitle || '考点',
        motherQuestions: [question],
        inClassVariants: [],
        acceptanceQuestions: [],
        homeworkQuestions: [],
        reviewQuestions: []
      }],
      segments: [{ key: 'inClass', title: '母题精讲', clock: '15–80 分钟' }]
    }
  }).bytes);
}

async function paper(questions) {
  return Buffer.from((await buildPaperDocument({}, {
    questions, stage: 'junior', subjectLabel: questions[0].subjectLabel,
    studentAlias: '', paperId: 'junior-stem-finals-local', origin: 'https://mrxu.uk', createdAt: date + 'T00:00:00Z'
  })).bytes);
}

export async function checkRendering(rows) {
  const result = {};
  for (const row of rows) {
    const subject = row.subject_key;
    const stat = result[subject] ??= {
      rows: 0, hydratedStemSvg: 0, qbankPaperStemSvg: 0, handoutSvg: 0,
      handoutAuthoredSvg: 0, handoutAuthoredStemSvg: 0, handoutAuthoredProcessSvg: 0, handoutMissingExamples: []
    };
    stat.rows++;
    const question = hydrateBankQuestionFull(row);
    if (question.diagramSvg === row.diagram_svg) stat.hydratedStemSvg++;
    const handoutBytes = handout(question);
    if (handoutBytes.includes(Buffer.from('<asvg:svgBlip'))) stat.handoutSvg++;
    else if (stat.handoutMissingExamples.length < 3) stat.handoutMissingExamples.push(row.q_id);
    const process = JSON.parse(row.junior_study_json).diagramSvg;
    const authoredStem = include(handoutBytes, row.diagram_svg);
    const authoredProcess = include(handoutBytes, process);
    stat.handoutAuthoredStemSvg += Number(authoredStem);
    stat.handoutAuthoredProcessSvg += Number(authoredProcess);
    if (authoredStem || authoredProcess) stat.handoutAuthoredSvg++;
    if (include(await paper([question]), row.diagram_svg)) stat.qbankPaperStemSvg++;
  }
  return result;
}

export async function proveLegacyPrefix() {
  const diagram = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">' +
    '<rect x="0" y="0" width="640" height="360" fill="#ffffff"/>' +
    '<line x1="50" y1="60" x2="300" y2="200" stroke="#000000"/>' +
    '<text x="50" y="50">图解链路核验</text></svg>';
  const processDiagram = diagram.replace('图解链路核验', '过程图链路核验');
  const probes = [];
  for (const [subject, nodeId] of [['phys', 'junior_phys_c28_i4'], ['chem', 'junior_chem_c16_i4']]) {
    for (const prefix of ['zk_final_', 'art_hubei_jun_v1_', 'other_bank_']) {
      const row = {
        q_id: prefix + subject + '_big_001', stage: 'junior', subject_key: subject, manual_node_id: nodeId,
        stem_text: '根据题干示意图读取必要条件。', answer_text: '离线核验，无业务答案。',
        analysis_text: '核对同一 SVG 在题库和两小时讲义中的处理链路。',
        diagram_svg: diagram, math_study_json: '',
        junior_study_json: JSON.stringify({
          version: 1, subject, diagramSvg: processDiagram,
          sections: [{ heading: '破题眼', body: '本用例仅在内存中运行。' }]
        })
      };
      const hydrated = hydrateBankQuestionFull(row);
      const handoutBytes = handout(hydrated);
      probes.push({ subject, prefix, qbankStemSvg: hydrated.diagramSvg === diagram,
        structuredProcessSvg: hydrated.deepStudy?.juniorPracticeSvg === processDiagram,
        qbankPaperSvg: include(await paper([hydrated]), diagram),
        scoreHandoutSvg: include(handoutBytes, diagram) && include(handoutBytes, processDiagram) });
    }
  }
  return probes;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(await proveLegacyPrefix(), null, 2));
}



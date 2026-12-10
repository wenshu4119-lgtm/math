import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  findModelPracticeCandidates,
  matchReviewedModelCandidates
} from '../scripts/knowledge-hub/match-model-practice.mjs';

const physics = { stage: 'junior', subjectKey: 'phys' };
const optics = { title: '反射角换基准', triggers: ['光线与镜面夹角已知', '从入射点作法线'] };
const exactStem = '入射光线与镜面成32°角，求反射角。';
const node = 'junior_phys_c14_i4';

function review(questionId, stemText, extra = {}) {
  return { questionId, stemText, ...physics, reviewStatus: 'approved', nodeId: node, ...extra };
}

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const add = db.prepare('INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,' +
    'stem_text,answer_text,analysis_text,source_file_name,paper_year,paper_region,listening_audio_url,listening_script,' +
    'text_hash,semantic_sig,is_variant,review_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  let allCalls = 0;
  return {
    db,
    calls: () => allCalls,
    add(id, { stage = 'junior', subject = 'phys', nodeId = node, type = '填空', stem = exactStem, answer = '58°',
      file = '', year = '', region = '', audio = '', script = '', variant = 0, status = 'approved' } = {}) {
      add.run(id, stage, subject, nodeId, '中等', type, stem, answer, 'fixture analysis',
        file, year, region, audio, script, id, id, variant, status);
    },
    readonly: {
      prepare(sql) {
        assert.match(sql, /^SELECT /);
        assert.doesNotMatch(sql, /\b(?:INSERT|UPDATE|DELETE|ALTER|DROP)\b/iu);
        const statement = db.prepare(sql);
        return { bind: (...parameters) => ({
          async all() { allCalls++; return { results: statement.all(...parameters) }; }
        }) };
      }
    }
  };
}

test('离线候选需要题名和不同触发条件的具体词，泛词、重叠词和跨域记录均不入选', () => {
  const rows = [
    review('q14a', exactStem, { isReal: true, real_exam: 1, answerText: '不应输出的答案' }),
    review('title_only', '讨论入射角与反射角的关系。'),
    review('trigger_only', '在镜面上画出法线，标出已知夹角。'),
    review('broad', '根据条件比较大小，说明现象。'),
    review('wrong_stage', exactStem, { stage: 'senior' }),
    review('wrong_subject', exactStem, { subjectKey: 'chem' }),
    review('bad_review', exactStem, { reviewStatus: 'unreviewed' }),
    review('wrong_node', exactStem, { nodeId: 'other_node' })
  ];
  const matches = matchReviewedModelCandidates(optics, rows, { ...physics, nodeIds: [node] });
  assert.equal(matches.length, 1);
  assert.equal(matches[0].questionId, 'q14a');
  assert.equal(matches[0].pastExamEvidence, null);
  assert.deepEqual(matches[0].matched, [{ field: 'title', term: '反射角' }, { field: 'trigger', term: '镜面', triggerIndex: 0 }]);
  assert.doesNotMatch(JSON.stringify(matches), /不应输出|入射光线与镜面成32/);
  assert.deepEqual(matchReviewedModelCandidates({ title: '反射角', triggers: ['反射角', '讨论反射角'] }, rows, physics), []);
  assert.deepEqual(matchReviewedModelCandidates(optics, rows, { ...physics, nodeIds: [] }), []);
  assert.throws(() => matchReviewedModelCandidates(optics, rows, { ...physics, nodeIds: ['node")'] }), /exact question-bank identifiers/);
});

test('只用实际 SQL 原卷证据优先候选，在读后保持题库行数与内容', async t => {
  const sample = fixture(t);
  sample.add('proof_year_region', { file: '原卷物理.pdf', year: '2024', region: '武汉卷' });
  sample.add('proof_filename', { file: '2023年湖北中考真题物理.pdf' });
  sample.add('strong_simulation', { file: '2024年原创模拟物理.pdf', year: '2024', region: '武汉卷',
    stem: '已知镜面夹角与反射角。根据镜面夹角求反射角。' });
  sample.add('english_mock_name', { file: '2024 Hubei mock paper.pdf', year: '2024', region: '湖北卷' });
  sample.add('variant_of_exam', { file: '2024年武汉中考真题.pdf', variant: 1, year: '2024', region: '武汉卷' });
  sample.add('missing_answer', { answer: '' });
  sample.add('unapproved', { status: 'unreviewed' });
  sample.add('other_stage', { stage: 'senior' });
  sample.add('other_subject', { subject: 'math' });
  for (let index = 0; index < 205; index++) sample.add('pad_' + String(index).padStart(3, '0'), { stem: '横坐标有何变化？' });
  sample.add('zz_late_secondary', { file: '2025年模拟训练卷.pdf' });
  const before = sample.db.prepare('SELECT q_id,stem_text,review_status FROM question_bank ORDER BY q_id').all();

  const matches = await findModelPracticeCandidates(sample.readonly, optics, { ...physics, limit: 8 });
  assert.ok(sample.calls() >= 2);
  assert.deepEqual(matches.filter(row => row.pastExamEvidence).map(row => row.questionId), ['proof_filename', 'proof_year_region']);
  assert.ok(matches.slice(0, 2).every(item => item.pastExamEvidence === 'qbank_real_sql'));
  assert.deepEqual(matches.slice(2).map(row => row.questionId),
    ['strong_simulation', 'english_mock_name', 'variant_of_exam', 'zz_late_secondary']);
  assert.deepEqual(sample.db.prepare('SELECT q_id,stem_text,review_status FROM question_bank ORDER BY q_id').all(), before);
});

test('英语匹配只读取已审核笔试题，听力正文、音频字段和听力考点后代均被排除', async t => {
  const sample = fixture(t);
  const english = { stage: 'senior', subjectKey: 'en' };
  const model = { title: 'Research summary', triggers: ['survey results', 'sample population'] };
  const stem = 'Write a research summary that explains the survey results.';
  const nodeInsert = sample.db.prepare('INSERT INTO manual_nodes(node_id,stage,subject_key,title,parent_id,subject_label,node_level) VALUES(?,?,?,?,?,?,?)');
  nodeInsert.run('en_written_fixture', 'senior', 'en', 'Writing', null, '英语', 1);
  nodeInsert.run('en_audio_fixture', 'senior', 'en', 'Listening and Speaking', null, '英语', 1);
  nodeInsert.run('en_audio_child', 'senior', 'en', 'Section one', 'en_audio_fixture', '英语', 2);
  const opt = { stage: 'senior', subject: 'en', nodeId: 'en_written_fixture', stem, type: '作文' };
  sample.add('written', opt);
  sample.add('wrong_word_boundary', { ...opt, stem: 'Write a research summary that explains the survey resultsunrelated.' });
  sample.add('audio_url', { ...opt, audio: 'https://example.invalid/fixture.mp3' });
  sample.add('audio_script', { ...opt, script: 'Exercise transcript' });
  sample.add('audio_type', { ...opt, type: 'Listening and Talking' });
  sample.add('audio_direction', { ...opt, stem: 'Listen to the recording. ' + stem });
  sample.add('audio_child', { ...opt, nodeId: 'en_audio_child' });
  sample.add('known_audio_scope', { ...opt, nodeId: 'senior_en_c26_part1' });

  assert.deepEqual((await findModelPracticeCandidates(sample.readonly, model, english)).map(item => item.questionId), ['written']);
  assert.deepEqual(matchReviewedModelCandidates(model, [
    { stage: 'senior', subjectKey: 'en', reviewStatus: 'verified', questionId: 'raw_audio', stemText: stem, nodeTitle: 'Listening comprehension' },
    { stage: 'senior', subjectKey: 'en', reviewStatus: 'verified', questionId: 'raw_written', stemText: stem }
  ], english).map(item => item.questionId), ['raw_written']);
});

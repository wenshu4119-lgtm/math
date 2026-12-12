const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const read = file => readFileSync(join(__dirname, '../..', file));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW7sAAAAASUVORK5CYII=', 'base64');

function d1(sql, migrations) {
  for (const file of migrations) sql.exec(read(file).toString());
  return {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => sql.prepare(source).get(...args) ?? null,
        all: async () => ({ results: sql.prepare(source).all(...args) }),
        run: () => {
          const statement=sql.prepare(source);
          if (!statement.columns().length) return {meta:{changes:Number(statement.run(...args).changes)}};
          return {results:statement.all(...args),meta:{changes:sql.prepare('SELECT changes() n').get().n}};
        }
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const result = statements.map(s => s.run());
        sql.exec('COMMIT');
        return result;
      } catch (error) { sql.exec('ROLLBACK'); throw error; }
    }
  };
}

function loadQuestions(sql) {
  sql.exec(`INSERT INTO senior_math_handout_runs(id,status,published_at) VALUES ('demo','published',datetime('now'));
    INSERT INTO senior_math_handout_documents(run_id,id,title,chapter,ordinal,teacher_source,student_source) VALUES
      ('demo','doc1','第1讲 集合的概念与运算（学生版）.docx','必修第一册',1,'t.docx','s.docx'),
      ('demo','teacher','第1讲 集合的概念与运算（教师版）.docx','必修第一册',2,'t.docx','s.docx'),
      ('demo','doc2','第2讲 空间向量','选择性必修第一册',3,NULL,NULL);
    INSERT INTO senior_math_handout_assets(run_id,id,object_key,mime_type,view,byte_offset,byte_length) VALUES
      ('demo','problem','senior-math-jingjiang/demo/images.bin','image/png','student',0,${png.length}),
      ('demo','explain','senior-math-jingjiang/demo/images.bin','image/png','teacher',${png.length},${png.length});`);
  const text = text => ({ type: 'text', text });
  const image = assetId => ({ type: 'image', assetId, alt: '原图', inline: true });
  const insert = sql.prepare(`INSERT INTO senior_math_handout_questions
    (run_id,id,document_id,ordinal,type,stem_json,options_json,answer_json,explanation_json)
    VALUES ('demo',?,?,?,?,?,?,?,?)`);
  function add(n, type, stem, answer, choices = []) {
    const options = choices.map((value, i) => ({ label: 'ABCD'[i], runs: [text(value)] }));
    const explanation = ['关联公式与核心知识点', '破题思维引导', '零基础分步推导', '易错点与避坑提醒']
      .map((title, i) => ({ title, runs: [text('第' + n + '题解析步骤' + (i + 1)), ...(i === 2 ? [image('explain')] : [])] }));
    // Only the teacher copy contains answers and explanations. Only the student copy carries the original problem.
    if (n !== 6) insert.run('t' + n, 'teacher', n, type, '[]', '[]', JSON.stringify(answer), JSON.stringify(explanation));
    insert.run('q' + n, n === 6 ? 'doc2' : 'doc1', n, type, JSON.stringify(stem), JSON.stringify(options),
      n === 6 ? JSON.stringify(answer) : null, n === 6 ? JSON.stringify(explanation) : '[]');
  }
  add(1, 'single_choice', [text('已知集合 '), { type: 'latex', latex: 'A=\\{x\\in\\mathbb{N}\\mid 0<x<3\\}' },
    text('，则 A 中元素的个数是（　）。'), image('problem')], 'B', ['1', '2', '3', '4']);
  add(2, 'single_choice', [text('下列集合中，元素个数为 0 的是（　）。')], 'A', ['∅', '{0}', '{1}', '{0,1}']);
  add(3, 'fill_blank', [text('集合 {1, 2, 3} 的子集共有多少个？')], '8');
  add(4, 'multiple_choice', [text('下列哪些是 {1, 2} 的子集？')], 'AC', ['∅', '{0}', '{1}', '{3}']);
  add(5, 'solution', [text('证明每个集合都是自身的子集。')], '任取集合中的元素，显然它也在该集合中。');
  add(6, 'fill_blank', [text('零向量的模是多少？')], '0');
}

module.exports = { d1, loadQuestions, png };

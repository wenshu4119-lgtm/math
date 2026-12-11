const examples = [
  {
    subject: '语文',
    title: '概括材料主旨',
    question: '班级书架免费开放，却常有书借出后找不到。实行借阅登记后，归还和查找都方便了。用一句话概括材料说明的道理。',
    answer: '资源开放共享也需要相应的管理规则。抓住“免费开放”和“登记后归还、查找方便”两处信息。'
  },
  {
    subject: '数学',
    title: '同角三角函数',
    question: '已知 θ 是锐角，sin θ = 3/5，求 cos θ。',
    answer: '由 sin²θ + cos²θ = 1，得 cos²θ = 16/25。因为 θ 是锐角，cos θ 取正值，所以 cos θ = 4/5。'
  },
  {
    subject: '英语',
    title: '不定式作目的状语',
    question: 'Nina stayed after class ___ her teacher a question. 用 ask 的适当形式填空。',
    answer: '填 to ask。设问“为什么课后留下”，下文说明留下的目的，用 to 加动词原形。'
  },
  {
    subject: '物理',
    title: '恒力做功',
    question: '用 10 牛的水平拉力把箱子沿拉力方向移动 3 米。这个拉力对箱子做了多少功？',
    answer: '拉力与位移同向，W = Fs = 10 × 3 = 30 焦。题目只问拉力做的功。'
  },
  {
    subject: '化学',
    title: '由质量求物质的量',
    question: '二氧化碳的摩尔质量为 44 克/摩尔。4.4 克二氧化碳的物质的量是多少？',
    answer: 'n = m/M。用 4.4 克除以 44 克/摩尔，得到 0.10 摩尔。'
  },
  {
    subject: '生物',
    title: '植物细胞的失水',
    question: '把新鲜萝卜条放进浓度高于细胞液的盐水中，短时间内萝卜条趋于变硬还是变软？为什么？',
    answer: '趋于变软。细胞外溶液浓度较高，水分净流出，细胞膨压降低。'
  },
  {
    subject: '历史',
    title: '唐代中外文化交流',
    question: '赴天竺求法取经、东渡日本弘扬佛法，分别对应哪位唐代僧人？',
    answer: '赴天竺的是玄奘，东渡日本的是鉴真。用目的地和交流方向区分两件事。'
  },
  {
    subject: '地理',
    title: '河口三角洲',
    question: '某河流携带大量泥沙入海，河口发育了三角洲。河口附近发生的哪种外力作用促成了三角洲？',
    answer: '流水沉积。河水进入海域后流速降低，搬运能力减弱，泥沙在河口附近积累。'
  },
  {
    subject: '政治',
    title: '传统文化的传承与创新',
    question: '学校保留本地剪纸的传统纹样和制作方法，并制作数字展览供学生互动体验。分别说明其中的传承和创新。',
    answer: '保留纹样与制作方法是传承。数字展示和互动体验更新了呈现与传播方式，让更多学生接触这项传统技艺。'
  }
];

const escapeText = value => value.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);

export function renderReferralHandout() {
  const cards = examples.map(({ subject, title, question, answer }) =>
    `<article>
      <header><span class="subject">${escapeText(subject)}</span><h2>${escapeText(title)}</h2></header>
      <p>${escapeText(question)}</p>
      <p class="answer"><strong>答点</strong> ${escapeText(answer)}</p>
    </article>`).join('');
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#FAF9F6">
  <title>艺考高频母题精编</title>
  <style>
    :root{color-scheme:light;--paper:#FAF9F6;--ink:#1D1D1F;--muted:#6E6E73;--edge:rgba(29,29,31,.07);--green:#1E6F50;--green-soft:#ECF7F2;--amber:#774504;--amber-soft:#FEF6EA;--red:#B9382C;--red-soft:#FDF0EE}
    *{box-sizing:border-box}
    body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.65 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
    main{max-width:980px;margin:auto;padding:clamp(16px,4vw,38px)}
    .handout-head{margin-bottom:20px;padding:clamp(19px,5vw,42px);background:var(--green-soft);border-radius:24px;border:1px solid var(--edge)}
    h1,h2,p{margin:0}
    h1{font-size:clamp(26px,5vw,44px);letter-spacing:-.035em;line-height:1.15}
    .print-note{margin-top:8px;color:var(--green);font-size:15px}
    .examples{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}
    article{padding:16px 18px;background:#fff;border:1px solid var(--edge);border-radius:22px;box-shadow:0 4px 20px rgba(0,0,0,.03);break-inside:avoid}
    article header{display:flex;align-items:center;gap:8px;margin-bottom:8px}
    h2{font-size:18px;line-height:1.25}
    .subject{flex:none;padding:1px 7px;border-radius:14px;background:var(--green-soft);color:var(--green);font-size:13px;font-weight:650}
    article:nth-child(3n+2) .subject{background:var(--amber-soft);color:var(--amber)}
    article:nth-child(3n+3) .subject{background:var(--red-soft);color:var(--red)}
    .answer{margin-top:9px;padding-top:8px;border-top:1px solid var(--edge);color:#4A4A50}
    .answer strong{color:var(--green)}
    @media screen and (max-width:600px){.examples{grid-template-columns:1fr}}
    @page{size:A4;margin:12mm}
    @media print{
      body{background:#fff;font-size:10pt;line-height:1.45}
      main{max-width:none;padding:0}
      .handout-head{margin-bottom:4mm;padding:4mm 5mm;border-radius:0;background:#fff;border:0;border-bottom:1px solid #ccc}
      h1{font-size:23pt}
      .print-note{display:none}
      .examples{gap:3mm}
      article{padding:3mm;border:1px solid #ddd;border-radius:2mm;box-shadow:none}
      article header{gap:2mm;margin-bottom:1.5mm}
      h2{font-size:11pt}
      .subject{font-size:9pt;padding:0 1mm}
      .answer{margin-top:2mm;padding-top:1.5mm}
    }
  </style>
</head>
<body>
  <main>
    <header class="handout-head">
      <h1>艺考高频母题精编</h1>
      <p class="print-note">在浏览器中选择打印，可直接打印或保存为 PDF。</p>
    </header>
    <section class="examples" aria-label="九科例题与答点">${cards}</section>
  </main>
</body>
</html>`;
}

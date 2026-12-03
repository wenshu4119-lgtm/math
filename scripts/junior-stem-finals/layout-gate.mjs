import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateItems } from './bank.mjs';

function browserDriver() {
  const require = createRequire(import.meta.url);
  const bundled = join(process.env.USERPROFILE || '', '.cache', 'codex-runtimes',
    'codex-primary-runtime', 'dependencies', 'node', 'node_modules', 'playwright');
  return require(existsSync(bundled) ? bundled : 'playwright').chromium;
}

export async function checkDiagramLayout(items) {
  const figures = items.flatMap(item => [
    { id: item.id, topic: item.topic, role: 'stem', svg: item.svg },
    ...(item.solutionSvg ? [{ id: item.id, topic: item.topic, role: 'solution', svg: item.solutionSvg }] : [])
  ]);
  const executablePath = [
    process.env.JUNIOR_STEM_FINALS_CHROMIUM,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find(path => path && existsSync(path));
  const browser = await browserDriver().launch({ headless: true, executablePath });
  const failures = [];
  let checkedText = 0;
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => route.abort());
    await page.setContent('<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style><main></main>');
    for (let start = 0; start < figures.length; start += 24) {
      const batch = await page.evaluate(async sources => {
        // Measure the painted label bounds after the host has loaded its fonts.
        const stage = document.querySelector('main');
        stage.innerHTML = sources.map(source => '<section>' + source.svg + '</section>').join('');
        await document.fonts.ready;
        return [...stage.querySelectorAll('svg')].map((svg, index) => {
          const figure = sources[index];
          const frame = svg.getBoundingClientRect();
          const labels = [...svg.querySelectorAll('text')].map(element => ({
            text: element.textContent.trim(), box: element.getBoundingClientRect()
          })).filter(label => label.text && label.box.width > 0 && label.box.height > 0);
          const outside = labels.filter(({ box }) => box.left < frame.left - 1 || box.top < frame.top - 1
            || box.right > frame.right + 1 || box.bottom > frame.bottom + 1).map(label => label.text);
          const overlaps = [];
          for (const [i, left] of labels.entries()) {
            for (const right of labels.slice(i + 1)) {
              const width = Math.min(left.box.right, right.box.right) - Math.max(left.box.left, right.box.left);
              const height = Math.min(left.box.bottom, right.box.bottom) - Math.max(left.box.top, right.box.top);
              const smallArea = Math.min(left.box.width * left.box.height, right.box.width * right.box.height);
              if (width >= 1.5 && height >= 1.5 && width * height / smallArea >= 0.14) overlaps.push([left.text, right.text]);
            }
          }
          return { id: figure.id, topic: figure.topic, role: figure.role, textCount: labels.length, outside, overlaps };
        });
      }, figures.slice(start, start + 24));
      for (const item of batch) {
        checkedText += item.textCount;
        if (item.outside.length || item.overlaps.length) failures.push(item);
      }
    }
  } finally {
    await browser.close();
  }
  return { figures: figures.length, labels: checkedText, failedFigures: failures.length, failures };
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  const subject = process.argv[2] || 'all';
  const subjectModules = {
    math: ['./math.mjs', 'generateMath'],
    phys: ['./physics.mjs', 'generatePhysics'],
    chem: ['./chemistry-questions.mjs', 'generateChemistry']
  };
  assert.ok(subject === 'all' || Object.hasOwn(subjectModules, subject), '科目只能使用 all、math、phys 或 chem');
  const items = subject === 'all' ? await generateItems()
    : (await import(subjectModules[subject][0]))[subjectModules[subject][1]]();
  const report = await checkDiagramLayout(items);
  const output = new URL('./release/', import.meta.url);
  await mkdir(output, { recursive: true });
  await writeFile(new URL('layout-' + subject + '.json', output), JSON.stringify({ subject, ...report }, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ subject, ...report, failures: report.failures.slice(0, 6) }, null, 2));
  process.exitCode = Number(report.failedFigures > 0);
}


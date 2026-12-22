import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = fileURLToPath(new URL('..', import.meta.url));

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const {outputText} = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

/** Three or more English words in a row read as a sentence, not as a name or a symbol. */
const SENTENCE = /\b[A-Za-z]{2,}\b(?:\s+\b[A-Za-z]{2,}\b){2,}/;
const HAN = /\p{Script=Han}/u;

const content = (file) => require(path.join(root, 'src/content', file));
const messages = {
  zh: JSON.parse(fs.readFileSync(path.join(root, 'messages/zh.json'), 'utf8')),
  en: JSON.parse(fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8')),
};

const failures = [];
const fail = (where, problem) => failures.push(`${where}: ${problem}`);

// ---- every sentence shown to learners exists in both languages ----------------
/** Content exports whose text learners read. Keys and codes stay as they are. */
const BILINGUAL = [
  ['foundations-content.ts', ['INTRO_SECTIONS', 'MARKETS', 'WHY_STOCKS', 'QUIZ']],
  ['candles-content.ts', ['CONCEPTS', 'QUIZ']],
  ['indicators-content.ts', ['INDICATORS']],
  ['quotes-content.ts', ['QUOTE', 'HOTSPOTS', 'QUIZ']],
  ['curriculum.ts', ['LEVELS', 'TRADING_STAGES', 'RESEARCH_LAYERS', 'CODE_LESSONS']],
  ['assessment.ts', ['QUESTIONS']],
  ['quizzes.ts', ['QUIZ_REGISTRY']],
  ['research-math.ts', ['RESEARCH_MATH_SECTIONS', 'RESEARCH_MATH_SOURCES']],
  ['research-electives.ts', ['RESEARCH_ELECTIVES']],
  ['assignments.ts', ['ASSIGNMENTS']],
  ['predictions.ts', ['PREDICTIONS']],
];

/** Keys whose strings are program code or printed output. A translation only
 *  changes its comments, so the two halves need not read the same. */
const CODE_KEYS = new Set(['reference', 'code', 'expected', 'functionSignature', 'starter', 'solution']);
/** Keys that carry the English title of something else, to line two files up; a page never shows them. */
const REFERENCE_KEYS = new Set(['stepTitle']);
const learnerReads = (key) => !CODE_KEYS.has(key) && !REFERENCE_KEYS.has(key);
/** Text that reads the same in both languages, such as "5", "+1" or a formula
 *  followed by a Chinese full stop. */
const languageNeutral = (zh, en) =>
  !SENTENCE.test(en) && stripPunctuation(zh) === stripPunctuation(en);
const stripPunctuation = (value) => value.replace(/[\p{P}\p{S}\s]/gu, '');

function walk(value, where, key = '') {
  if (typeof value === 'string') {
    if (learnerReads(key) && SENTENCE.test(value)) {
      fail(where, `English text has no Chinese version: "${value.slice(0, 70)}"`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${where}[${index}]`, key));
    return;
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.includes('zh') && keys.includes('en')) {
      if (typeof value.zh !== 'string' || !value.zh.trim()) fail(where, 'the Chinese version is missing');
      else if (learnerReads(key) && !HAN.test(value.zh) && !languageNeutral(value.zh, value.en)) {
        fail(where, `the Chinese version is not Chinese: "${value.zh.slice(0, 60)}"`);
      }
      if (typeof value.en !== 'string' || !value.en.trim()) fail(where, 'the English version is missing');
      return;
    }
    for (const child of keys) walk(value[child], `${where}.${child}`, child);
  }
}

for (const [file, names] of BILINGUAL) {
  const exported = content(file);
  for (const name of names) {
    if (!(name in exported)) {
      fail(file, `does not export ${name} any more; update this audit`);
      continue;
    }
    walk(exported[name], `${file} ${name}`);
  }
}

// ---- coding lessons: every step is fully translated ---------------------------
const {LESSONS} = content('lessons.ts');
const {LESSONS_ZH} = content('lessons-zh.ts');
let stepCount = 0;
for (const lesson of LESSONS) {
  const translated = LESSONS_ZH[lesson.n];
  if (!translated) {
    fail(`lesson ${lesson.n}`, 'has no Chinese version');
    continue;
  }
  if (!translated.title || !HAN.test(translated.title)) fail(`lesson ${lesson.n}`, 'has no Chinese title');
  lesson.steps.forEach((step, index) => {
    stepCount += 1;
    const zh = translated.steps[index];
    const where = `lesson ${lesson.n} step ${index + 1}`;
    if (!zh) {
      fail(where, 'has no Chinese version');
      return;
    }
    for (const field of ['title', 'explain', 'starter']) {
      const chinese = zh[field];
      if (!chinese || (!HAN.test(chinese) && chinese !== step[field])) {
        fail(where, `"${field}" is missing or not Chinese`);
      }
    }
    if (step.exampleNotes && Object.keys(step.exampleNotes).length > 0 && !zh.exampleNotes) {
      fail(where, 'the worked example has notes in English only');
    }
  });
}

// ---- the opening prediction: every coding lesson asks one, on its first step ----
const {PREDICTIONS} = content('predictions.ts');
for (const lesson of LESSONS) {
  const where = `lesson ${lesson.n} step 1`;
  const prediction = PREDICTIONS[`${lesson.n}-1`];
  if (!prediction) {
    fail(where, 'has no opening prediction');
    continue;
  }
  if (prediction.stepTitle !== lesson.steps[0].title) {
    fail(where, `the prediction belongs to another step: "${prediction.stepTitle}"`);
  }
  if (prediction.options.length < 2 || prediction.options.length > 3) {
    fail(where, 'offers two or three choices');
  }
}
for (const key of Object.keys(PREDICTIONS)) {
  const [lesson, step] = key.split('-').map(Number);
  if (!LESSONS.find((item) => item.n === lesson)?.steps[step - 1]) fail(`predictions.ts ${key}`, 'points to a step that does not exist');
}

// ---- interface strings: the same keys in both files, Chinese on the Chinese side
function leaves(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value]] : leaves(value, `${prefix}${key}.`),
  );
}
const zhLeaves = new Map(leaves(messages.zh));
const enLeaves = new Map(leaves(messages.en));
for (const [key, value] of zhLeaves) {
  if (!enLeaves.has(key)) fail('messages/en.json', `"${key}" is missing`);
  else if (HAN.test(enLeaves.get(key))) fail('messages/en.json', `"${key}" contains Chinese`);
  if (!value.trim()) fail('messages/zh.json', `"${key}" is empty`);
}
for (const key of enLeaves.keys()) {
  if (!zhLeaves.has(key)) fail('messages/zh.json', `"${key}" is missing`);
}

// ---- no English sentence typed straight into a page ---------------------------
function sourceFiles(folder) {
  return fs.readdirSync(folder, {withFileTypes: true}).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? sourceFiles(full) : /\.tsx$/.test(entry.name) ? [full] : [];
  });
}
// Text typed between two tags. Code never sits directly between tags, so
// anything with brackets, quotes or an equals sign is left alone.
const TEXT_NODE = />([^<>{}();='"`]*?(?:[A-Za-z]{2,}\s+[A-Za-z]{2,}\s+[A-Za-z]{2,})[^<>{}();='"`]*?)</g;
for (const file of [...sourceFiles(path.join(root, 'src/app')), ...sourceFiles(path.join(root, 'src/components'))]) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(TEXT_NODE)) {
    fail(path.relative(root, file), `English typed into the page: "${match[1].trim().slice(0, 70)}"`);
  }
}

console.log(`Checked ${BILINGUAL.length} content files, ${stepCount} lesson steps and two message files`);
if (failures.length > 0) {
  console.log(`Failures: ${failures.length}`);
  for (const failure of failures.slice(0, 400)) console.log(`\n${failure}`);
  if (failures.length > 400) console.log(`\n… and ${failures.length - 400} more`);
  process.exitCode = 1;
} else {
  console.log('Every sentence a learner reads exists in Chinese and in English');
}

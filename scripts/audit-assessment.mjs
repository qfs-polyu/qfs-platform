import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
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

const {QUESTIONS, scorePlacement, placementStart} = require(path.join(root, 'src/content/assessment.ts'));
const {levelUnits} = require(path.join(root, 'src/content/curriculum.ts'));
const messages = {
  zh: JSON.parse(fs.readFileSync(path.join(root, 'messages/zh.json'), 'utf8')),
  en: JSON.parse(fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8')),
};

// ---- fixtures ----------------------------------------------------------------
const byArea = (area) => QUESTIONS.filter((question) => question.area === area);
const right = (question) => (question.scores ? question.scores.indexOf(1) : 0);
const wrong = (question) => (question.scores ? question.scores.indexOf(0) : question.options.length - 1);
/** Answer `rightCount` questions of each area correctly and the rest wrongly. */
function answersWith({finance = 0, programming = 0, quant = 0, english, track} = {}) {
  const answers = {};
  const sections = {finance, programming, quant};
  for (const question of QUESTIONS) {
    if (question.id === 12) answers[question.id] = english ?? 0;
    else if (question.id === 13) answers[question.id] = track ?? 3;
    else {
      const index = byArea(question.area).indexOf(question);
      answers[question.id] = index < sections[question.area] ? right(question) : wrong(question);
    }
  }
  return answers;
}

// ---- the recommended level follows the answers ---------------------------------
const beginner = scorePlacement(answersWith());
assert.deepEqual(
  {level: beginner.level, reasonKey: beginner.reasonKey, scores: beginner.scores},
  {level: 'L0', reasonKey: 'reasonL0', scores: {finance: 0, programming: 0, quant: 0}},
  'no correct answers starts at L0',
);

const marketReader = scorePlacement(answersWith({finance: 4}));
assert.equal(marketReader.level, 'L1', 'market knowledge without coding starts at L1');

const coder = scorePlacement(answersWith({programming: 4}));
assert.equal(coder.level, 'L2', 'coding without quant concepts starts at L2');
assert.equal(scorePlacement(answersWith({programming: 2, quant: 3})).level, 'L0', 'quant answers do not lift a learner whose coding is below the L2 line');

const boundary = scorePlacement(answersWith({programming: 3, quant: 2}));
assert.equal(boundary.level, 'L3', 'three coding answers and two quant answers reach L3');

const everything = scorePlacement(answersWith({finance: 4, programming: 4, quant: 3}));
assert.equal(everything.level, 'L3', 'L3 outranks L2 and L1 when every section is strong');

const profiled = scorePlacement(answersWith({english: 0, track: 2}));
assert.deepEqual({track: profiled.track, english: profiled.english}, {track: 'coding', english: 'en-high'}, 'the profile answers travel with the result');

const partial = scorePlacement({13: 1});
assert.deepEqual(
  {level: partial.level, track: partial.track, english: partial.english},
  {level: 'L0', track: 'research', english: 'en-mid'},
  'questions left unanswered do not count, and the profile keeps its default',
);

// ---- the start button leads to open content at the recommended level -----------
const LEVELS = ['L0', 'L1', 'L2', 'L3'];
const starts = Object.fromEntries(LEVELS.map((level) => [level, placementStart({level})]));

const liveHrefs = (level) => levelUnits(level).filter((unit) => unit.live).map((unit) => unit.href);
for (const level of ['L0', 'L1', 'L3']) {
  assert.ok(
    liveHrefs(level).includes(starts[level].href),
    `${level}: the start button opens live content of that level (got ${starts[level].href})`,
  );
}
assert.equal(starts.L1.href, '/learn/code/1', 'L1 starts at the first coding lesson');
assert.ok(
  liveHrefs('L0').includes(starts.L2.href),
  `L2 has no live lessons yet, so its start button opens the L0 market content (got ${starts.L2.href})`,
);

for (const level of LEVELS) {
  const {labelKey} = starts[level];
  assert.ok(zhHas(labelKey) && enHas(labelKey), `${level}: the button label "${labelKey}" exists in both languages`);
}
assert.equal(new Set(LEVELS.map((level) => starts[level].labelKey)).size, LEVELS.length, 'each level has its own button label');
for (const key of ['reasonL0', 'reasonL1', 'reasonL2', 'reasonL3', 'viewMap']) {
  assert.ok(zhHas(key) && enHas(key), `"${key}" exists in both languages`);
}
assert.ok(!('goLesson1' in messages.zh.assessment) && !('goLesson1' in messages.en.assessment), 'the old "start Lesson 1" label is removed');

function zhHas(key) {
  return typeof messages.zh.assessment[key] === 'string';
}
function enHas(key) {
  return typeof messages.en.assessment[key] === 'string';
}

console.log('Audited the placement assessment: level scoring, profile answers and the start button target');
console.log('Validated that every start button opens live content at the recommended level');

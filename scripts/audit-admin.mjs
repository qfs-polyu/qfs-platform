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

const {QUIZ_REGISTRY} = require(path.join(root, 'src/content/quizzes.ts'));
const {ASSIGNMENTS} = require(path.join(root, 'src/content/assignments.ts'));
const {quizProgress} = require(path.join(root, 'src/lib/progress.ts'));
const {ADMIN_QUIZZES, summarizeCohort} = require(path.join(root, 'src/lib/adminStats.ts'));

// ---- fixtures ---------------------------------------------------------------
/** One saved attempt with every question of the quiz answered correctly. */
const solved = (quizId, created_at = '2026-12-01T09:00:00Z') => ({
  quiz_id: quizId,
  answers: QUIZ_REGISTRY[quizId].questions.map((question, index) => ({
    question: index,
    selected: question.answer,
  })),
  created_at,
});
/** One saved attempt where only the first `count` questions are right. */
const partly = (quizId, count) => ({
  quiz_id: quizId,
  answers: QUIZ_REGISTRY[quizId].questions.map((question, index) => ({
    question: index,
    selected: index < count ? question.answer : question.answer + 1,
  })),
  created_at: '2026-12-01T09:00:00Z',
});
const submission = (assignment_id, passed) => ({assignment_id, passed});
const member = (email, extra = {}) => ({
  email,
  created_at: '2026-11-25T09:00:00Z',
  last_activity: null,
  lesson_ids: [],
  submissions: [],
  quiz_attempts: [],
  ...extra,
});

// ---- one quiz, judged as the learning map judges it --------------------------
const input = (quiz_attempts) => ({completedLessons: [], submissions: [], quizAttempts: quiz_attempts});
assert.equal(typeof quizProgress, 'function', 'quizProgress is exported');
assert.deepEqual(quizProgress('trading-candles', input([])), {done: 0, total: 3, status: 'not_started'});
assert.deepEqual(quizProgress('trading-candles', input([partly('trading-candles', 2)])), {done: 2, total: 3, status: 'in_progress'});
assert.deepEqual(quizProgress('trading-candles', input([solved('trading-candles')])), {done: 3, total: 3, status: 'passed'});
assert.deepEqual(
  quizProgress('research-1', input([solved('research-1', '2026-11-20T09:00:00Z')])),
  {done: 0, total: 4, status: 'not_started'},
  'an attempt saved before the options were reordered does not count',
);
assert.deepEqual(
  quizProgress('no-such-quiz', input([])),
  {done: 0, total: 0, status: 'not_started'},
  'a quiz the registry does not know is empty',
);

// ---- every quiz is listed once: Trading in registry order, Research by layer ----
const registryIds = Object.keys(QUIZ_REGISTRY).sort();
assert.deepEqual(ADMIN_QUIZZES.map((quiz) => quiz.quizId).sort(), registryIds, 'every quiz of the registry is monitored');
const trading = ADMIN_QUIZZES.filter((quiz) => quiz.track === 'trading');
const research = ADMIN_QUIZZES.filter((quiz) => quiz.track === 'research');
assert.deepEqual(trading.map((quiz) => quiz.quizId), ['trading-foundations', 'trading-candles', 'trading-quotes']);
assert.deepEqual(
  ADMIN_QUIZZES.map((quiz) => quiz.track),
  [...trading.map(() => 'trading'), ...research.map(() => 'research')],
  'the Trading quizzes come first',
);
const layers = research.map((quiz) => Number(QUIZ_REGISTRY[quiz.quizId].reviewPath.split('/').pop()));
assert.deepEqual(layers, [...layers].sort((a, b) => a - b), 'the Research quizzes follow their layers');
assert.equal(research.length, 5, 'five Research layers have a quiz');

// ---- an empty cohort ---------------------------------------------------------
const empty = summarizeCohort([]);
assert.equal(empty.registered, 0);
assert.equal(empty.active, 0);
assert.deepEqual(empty.lessons.map((lesson) => lesson.done), Array(8).fill(0), 'eight coding lessons');
assert.deepEqual(empty.assignments.map((assignment) => assignment.level), ASSIGNMENTS.map((assignment) => assignment.level));
assert.deepEqual(empty.levels.map((level) => level.id), ['L0', 'L1', 'L2', 'L3', 'L4', 'L5']);
assert.equal(empty.levels.find((level) => level.id === 'L2').open, false, 'L2 is not open yet');
assert.equal(empty.levels.filter((level) => level.open).length, 5, 'the other five levels are open');
assert.equal(empty.quizzes.length, Object.keys(QUIZ_REGISTRY).length, 'every quiz is monitored, also in an empty cohort');

// ---- three members with different kinds of records ---------------------------
const l1 = ASSIGNMENTS.filter((assignment) => assignment.level === 'L1');
const stats = summarizeCohort([
  // Lessons, one assignment passed twice and one failed, part of the Trading quizzes.
  member('a@connect.polyu.hk', {
    lesson_ids: [1, 2],
    submissions: [submission(l1[0].id, true), submission(l1[0].id, true), submission(l1[1].id, false)],
    quiz_attempts: [solved('trading-foundations'), partly('trading-candles', 1)],
    last_activity: '2026-12-02T09:00:00Z'
  }),
  // Research only.
  member('b@connect.polyu.hk', {quiz_attempts: [solved('research-1')], last_activity: '2026-12-03T09:00:00Z'}),
  // Every Trading quiz right, nothing else.
  member('c@connect.polyu.hk', {quiz_attempts: ['trading-foundations', 'trading-candles', 'trading-quotes'].map((id) => solved(id))}),
  // Signed up only.
  member('d@connect.polyu.hk')
]);

const quiz = (quizId) => stats.quizzes.find((item) => item.quizId === quizId);
const assignment = (id) => stats.assignments.find((item) => item.id === id);
const level = (id) => stats.levels.find((item) => item.id === id);

assert.equal(stats.registered, 4, 'every account is counted');
assert.equal(stats.active, 3, 'a member with any record is active; a sign-up alone is not');
assert.deepEqual(stats.lessons.map((lesson) => lesson.done), [1, 1, 0, 0, 0, 0, 0, 0], 'each lesson counts the members who finished it');
assert.deepEqual(assignment(l1[0].id), {id: l1[0].id, level: 'L1', passed: 1, attempted: 1}, 'a pass counts a member once, however many times they passed');
assert.deepEqual(assignment(l1[1].id), {id: l1[1].id, level: 'L1', passed: 0, attempted: 1}, 'a failed attempt counts as tried, not passed');

assert.deepEqual(quiz('trading-foundations'), {track: 'trading', quizId: 'trading-foundations', passed: 2, started: 0});
assert.deepEqual(quiz('trading-candles'), {track: 'trading', quizId: 'trading-candles', passed: 1, started: 1}, 'a member with some questions right is in progress');
assert.deepEqual(quiz('research-1'), {track: 'research', quizId: 'research-1', passed: 1, started: 0});

assert.deepEqual(level('L0'), {id: 'L0', open: true, done: 1, started: 2}, 'L0 is passed only by the member with every question right');
assert.deepEqual(level('L1'), {id: 'L1', open: true, done: 0, started: 1}, 'L1 follows its assignments, not the lessons');
assert.deepEqual(level('L4'), {id: 'L4', open: true, done: 0, started: 1}, 'one Research layer starts L4 but does not finish its content');

const row = (email) => stats.members.find((item) => item.email === email);
assert.deepEqual(
  {coding: row('a@connect.polyu.hk').coding, assignments: row('a@connect.polyu.hk').assignments, trading: row('a@connect.polyu.hk').trading, research: row('a@connect.polyu.hk').research},
  {coding: 2, assignments: 1, trading: 1, research: 0}
);
assert.deepEqual(
  {trading: row('c@connect.polyu.hk').trading, research: row('c@connect.polyu.hk').research, coding: row('c@connect.polyu.hk').coding},
  {trading: 3, research: 0, coding: 0}
);
assert.deepEqual(
  {research: row('b@connect.polyu.hk').research, trading: row('b@connect.polyu.hk').trading, assignments: row('b@connect.polyu.hk').assignments},
  {research: 1, trading: 0, assignments: 0}
);
assert.equal(stats.members.length, 4, 'every member has a row, also the one without records');
assert.equal(row('b@connect.polyu.hk').last_activity, '2026-12-03T09:00:00Z', 'the last activity is passed through for the table');

console.log('Audited the admin dashboard numbers: lessons, every Trading and Research quiz, the assignments, the levels');
console.log('Validated that they follow the learning-map rules: stale attempts skipped, a pass counted once per member');

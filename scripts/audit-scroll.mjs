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

const {createWheelGestures} = require(path.join(root, 'src/components/demo/gestures.ts'));

// ---- one gesture is one turn ---------------------------------------------------
// The demo turns by whole scenes, so a gesture has to be told apart from the
// fading tail of the one before: a trackpad goes on sending ever smaller
// deltas for a second or more after a flick.

/** Feeds [milliseconds, delta] pairs to a fresh machine and returns where each turn came. */
const play = (stream) => {
  const gestures = createWheelGestures();
  const turns = [];
  stream.forEach(([time, delta], index) => {
    const turn = gestures.tick(delta, time);
    if (turn) turns.push({turn, time, index});
  });
  return turns;
};
const signs = (stream) => play(stream).map((entry) => entry.turn);
const spread = (deltas, gap, start = 0) => deltas.map((delta, index) => [start + index * gap, delta]);

/** A flick on a trackpad: a push that grows to peak, then a tail that fades by `keep` each event. */
const flick = (peak, keep = 0.86, start = 0, direction = 1) => {
  const stream = [];
  let time = start;
  let delta = 2;
  while (delta < peak) {
    stream.push([time, Math.round(delta * direction)]);
    delta *= 2.2;
    time += 12;
  }
  while (delta >= 0.5) {
    stream.push([time, Math.round(delta * direction)]);
    delta *= keep;
    time += 12;
  }
  return stream;
};
/** One stream after another, with a pause between them. */
const then = (first, pause, second) => {
  const start = first[first.length - 1][0] + pause;
  return first.concat(second.map(([time, delta]) => [start + time, delta]));
};

const notch = [[0, 100]];
const roll = spread([100, 100, 100, 100, 100, 100, 100, 100], 30);
const soft = spread(Array(14).fill(3), 10);
const slip = spread([1, 2, 2, 1, 1], 14);
const drag = spread(Array(150).fill(2), 12);
const gentle = flick(60);
const hard = flick(240, 0.93);
const wobble = spread([30, -2, 20, 25], 12);

// ---- however hard or soft, one gesture is one turn -----------------------------
assert.deepEqual(signs(notch), [1], 'one notch of a mouse wheel is one turn');
assert.deepEqual(signs(roll), [1], 'a hard roll of the wheel is still one turn');
assert.deepEqual(signs(soft), [1], 'a soft swipe is one turn');
assert.deepEqual(signs(gentle), [1], 'a flick is one turn');
assert.deepEqual(signs(hard), [1], 'a hard flick with a long tail is one turn');
assert.deepEqual(signs(drag), [1], 'one slow drag is one turn, however long it lasts');
assert.deepEqual(signs(wobble), [1], 'a flick that wobbles backwards for a pixel is one turn');
assert.deepEqual(signs(slip), [], 'a slip of a few pixels is not a turn');
assert.deepEqual(signs([[0, -100]]), [-1], 'turning back is told by the sign');
console.log('Validated that one wheel gesture is one turn: a notch, a roll, a soft swipe, a flick, a drag');

// ---- and the next gesture is the next turn -------------------------------------
assert.deepEqual(signs(then(gentle, 300, gentle)), [1, 1], 'a pause, then another flick, is two turns');
assert.deepEqual(signs(then(gentle, 300, flick(90, 0.86, 0, -1))), [1, -1], 'turning back after a pause is a turn of its own');
// a second push while the tail of the first flick is still fading
const secondPush = gentle.concat(spread([14, 34, 70, 96, 90, 80], 12, gentle[gentle.length - 1][0] + 12));
assert.deepEqual(signs(secondPush), [1, 1], 'a fresh push during the tail is a second turn');
assert.deepEqual(signs(then(roll, 400, roll)), [1, 1], 'two rolls with a pause between are two turns');
console.log('Validated that a pause, a change of direction and a fresh push each start the next turn');

// ---- the turn starts at once ---------------------------------------------------
for (const [name, stream] of [['a notch', notch], ['a soft swipe', soft], ['a flick', gentle]]) {
  const [{time}] = play(stream);
  assert.ok(time - stream[0][0] <= 60, `${name} turns within 60 ms of its first event, not ${time - stream[0][0]} ms`);
}
const [firstTurn] = play(hard);
assert.ok(firstTurn.index <= 6, `a hard flick turns on its first few events (event ${firstTurn.index})`);
console.log('Validated that every kind of gesture starts its turn within a few events');

// ---- and the turn moves at once, then settles -----------------------------------
const {turnEase} = require(path.join(root, 'src/components/demo/motion.ts'));
let furthest = -1;
let alwaysForward = true;
for (let step = 0; step <= 100; step++) {
  const time = step / 100;
  alwaysForward = alwaysForward && turnEase(time) >= furthest;
  furthest = Math.max(furthest, turnEase(time));
}
assert.ok(alwaysForward && turnEase(0) === 0 && turnEase(1) === 1, 'the turn goes one way from start to end');
assert.ok(turnEase(0.1) >= 0.08, `the turn moves at once: a tenth of the time covers ${turnEase(0.1)} of the way, not 0`);
assert.ok(turnEase(0.85) <= 0.99, `the turn settles softly: at 85% of the time it is only at ${turnEase(0.85)}`);
console.log('Validated that a turn moves at once and settles softly');

console.log('Audited the turning of the demo: one wheel gesture is one turn, the tail of a flick is not a gesture, a turn moves at once and settles softly');

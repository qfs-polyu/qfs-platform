import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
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

const {
  runBacktest,
  rangeReturn,
  attributePeeking,
  scanParameters,
  splitSample,
  EXECUTIONS,
  LAB_DEFAULTS
} = require(path.join(root, 'src/lib/backtest.ts'));
const {buildLedgerCsv, buildPythonScript} = require(path.join(root, 'src/lib/labDownloads.ts'));

const near = (actual, expected, tolerance = 1e-9, label = '') =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label} expected ${expected}, got ${actual}`);
const product = (...factors) => factors.reduce((a, b) => a * b, 1);
const positionsOf = (rows) => rows.map((row) => row.position);
const L = Math.log;
const LF = String.fromCharCode(10);
/** The fees as a share of the starting capital, added up day by day: each fee on the money held before that day. */
const feesOnCapital = ({rows}) => rows.reduce((sum, row, i) => sum + row.cost * (rows[i - 1]?.equity ?? 1), 0);

// ---- a nine-day series worked out by hand ------------------------------------
//          open  close     averages of the closes: fast = 2 days, slow = 3 days
const tiny = [
  [100, 100],
  [100, 110],
  [110, 120],
  [118, 90],
  [91, 80],
  [82, 130],
  [130, 140],
  [142, 100],
  [97, 95]
].map(([open, close], i) => ({date: `d${i}`, open, high: Math.max(open, close), low: Math.min(open, close), close}));
const base = {fast: 2, slow: 3, costBps: 0};
const signals = [0, 0, 1, 0, 0, 1, 1, 0, 0];

const trade = (entry, exit, ret, days) => ({entry, exit, return: ret, days});
const checkTrade = (actual, expected, label) => {
  assert.equal(actual.entry, expected.entry, `${label} entry`);
  assert.equal(actual.exit, expected.exit, `${label} exit`);
  assert.equal(actual.days, expected.days, `${label} days`);
  near(actual.return, expected.return, 1e-12, `${label} return`);
};

{
  // yesterday's signal, held from yesterday's close to today's close
  const {rows, summary} = runBacktest(tiny, {...base, execution: 'next-close'});
  assert.deepEqual(rows.map((row) => row.signal), signals, 'fast above slow from the third day');
  assert.deepEqual(positionsOf(rows), [0, 0, 0, 1, 0, 0, 1, 1, 0]);
  near(rows[2].fast, 115, 1e-12, 'fast on day 3');
  near(rows[2].slow, 110, 1e-12, 'slow on day 3');
  assert.equal(rows[1].slow, null, 'the slow average needs three days');
  near(summary.totalReturn, product(90 / 120, 140 / 130, 100 / 140) - 1, 1e-12, 'next-close return');
  assert.equal(summary.changes, 4, 'a change is an entry or an exit');
  assert.equal(summary.trades.length, 2);
  checkTrade(summary.trades[0], trade(3, 4, 0.75 - 1, 1), 'first round trip');
  checkTrade(summary.trades[1], trade(6, 8, product(140 / 130, 100 / 140) - 1, 2), 'second round trip');
  assert.equal(summary.winRate, 0);
  near(summary.averageHoldingDays, 1.5, 1e-12);
  near(summary.grossReturn, summary.totalReturn, 1e-12, 'no cost, no difference');
  near(summary.maxDrawdown, 1 - 75 / 130, 1e-12);
  near(summary.benchmarkReturn, 95 / 120 - 1, 1e-12, 'buy and hold from the first tradable close');
  near(summary.benchmarkDrawdown, 1 - 80 / 120, 1e-12);
  assert.equal(summary.startIndex, 3);
}
{
  // today's signal, held from yesterday's close to today's close — the obvious peek
  const {rows, summary} = runBacktest(tiny, {...base, execution: 'same-close'});
  assert.deepEqual(positionsOf(rows), [0, 0, 0, 0, 0, 1, 1, 0, 0]);
  near(summary.totalReturn, 140 / 80 - 1, 1e-12, 'same-close return');
  assert.equal(summary.changes, 2);
  checkTrade(summary.trades[0], trade(5, 7, 140 / 80 - 1, 2), 'the peeking round trip');
  assert.equal(summary.winRate, 1);
  assert.equal(summary.startIndex, 3, 'every timing starts on the same day');
}
{
  // yesterday's signal, bought and sold at the open — the honest rule
  const {rows, summary} = runBacktest(tiny, {...base, execution: 'next-open'});
  assert.deepEqual(positionsOf(rows), [0, 0, 0, 1, 0, 0, 1, 1, 0], 'the same signals as next-close');
  near(rows[3].priceReturn, 90 / 118 - 1, 1e-12, 'bought at the open of the day after the signal');
  near(rows[4].priceReturn, 91 / 90 - 1, 1e-12, 'sold at the open of the exit day');
  near(rows[6].priceReturn, 140 / 130 - 1, 1e-12);
  near(rows[7].priceReturn, 100 / 140 - 1, 1e-12, 'held for the whole day in between');
  near(rows[8].priceReturn, 97 / 100 - 1, 1e-12);
  near(summary.totalReturn, product(90 / 118, 91 / 90, 140 / 130, 100 / 140, 97 / 100) - 1, 1e-12, 'next-open return');
  checkTrade(summary.trades[0], trade(3, 4, 91 / 118 - 1, 1), 'first round trip');
  checkTrade(summary.trades[1], trade(6, 8, product(140 / 130, 100 / 140, 97 / 100) - 1, 2), 'second round trip');
  assert.equal(summary.changes, 4);
}
{
  // today's signal, bought at today's open — the hidden peek
  const {rows, summary} = runBacktest(tiny, {...base, execution: 'same-open'});
  assert.deepEqual(positionsOf(rows), [0, 0, 0, 0, 0, 1, 1, 0, 0]);
  near(rows[5].priceReturn, 130 / 82 - 1, 1e-12, "bought at the signal day's own open");
  near(rows[7].priceReturn, 142 / 140 - 1, 1e-12);
  near(summary.totalReturn, product(130 / 82, 140 / 130, 142 / 140) - 1, 1e-12, 'same-open return');
  checkTrade(summary.trades[0], trade(5, 7, 142 / 82 - 1, 2), 'the round trip');
  assert.equal(summary.changes, 2);
}
{
  // the ladder: every step towards peeking helps on this series
  const totals = EXECUTIONS.map((execution) => runBacktest(tiny, {...base, execution}).summary.totalReturn);
  for (let i = 1; i < totals.length; i++) assert.ok(totals[i] > totals[i - 1], `${EXECUTIONS[i]} beats ${EXECUTIONS[i - 1]}`);
}
{
  // half a percent of the position on each of the four changes
  const {rows, summary} = runBacktest(tiny, {...base, execution: 'next-close', costBps: 50});
  near(summary.totalReturn, product(0.745, 0.995, 140 / 130 - 0.005, 100 / 140, 0.995) - 1, 1e-12, 'return after costs');
  near(summary.costPaid, 0.02, 1e-12, 'four changes, half a percent each');
  near(summary.costPaidOnCapital, feesOnCapital({rows}), 1e-12, 'each fee on the money held at that moment');
  near(summary.grossReturn, product(90 / 120, 140 / 130, 100 / 140) - 1, 1e-12, 'the cost does not touch the gross return');
  checkTrade(summary.trades[1], trade(6, 8, product(140 / 130 - 0.005, 100 / 140, 0.995) - 1, 2), 'the exit cost belongs to the trip that pays it');
}
{
  // where the peeking profit comes from: only on crossing days and the day after
  const honest = runBacktest(tiny, {...base, execution: 'next-open'});
  const peek = runBacktest(tiny, {...base, execution: 'same-close'});
  const a = attributePeeking(honest, peek);
  assert.equal(a.golden, 1);
  assert.equal(a.death, 2);
  // days 3, 5 and 7 are the crossings; the peek skips day 3, catches day 5 and skips day 7
  near(a.onCrossDays, -L(90 / 118) + L(130 / 80) - L(100 / 140), 1e-12);
  // the day after, the honest rule is still travelling to or from an open
  near(a.onNextDays, -L(91 / 90) - L(97 / 100), 1e-12);
  near(a.elsewhere, 0, 1e-12, 'nothing is earned on the other days');
  near(a.onCrossDays + a.onNextDays + a.elsewhere, a.gap, 1e-12, 'the parts add up to the gap');
  near(a.goldenMove, 130 / 80 - 1, 1e-12);
  near(a.deathMove, ((90 / 120 - 1) + (100 / 140 - 1)) / 2, 1e-12);
  near(a.allMove, ((90 / 120 - 1) + (80 / 90 - 1) + (130 / 80 - 1) + (140 / 130 - 1) + (100 / 140 - 1) + (95 / 100 - 1)) / 6, 1e-12);
}
{
  // two equal averages are not "above": (9.9 + 10.1) / 2 and (10 + 9.9 + 10.1) / 3 are both exactly 10
  const flat = [10.0, 10.0, 9.9, 10.1].map((close, i) => ({date: `e${i}`, open: close, high: close, low: close, close}));
  const {rows} = runBacktest(flat, {...base, execution: 'next-open'});
  assert.equal(rows[3].fast, rows[3].slow, 'the two averages are the same number');
  assert.equal(rows[3].signal, 0, 'equal is not above');
}
console.log('Hand-worked nine-day series: four execution timings, costs, round trips and attribution agree');

// ---- the real Tencent series --------------------------------------------------
const dataFile = path.join(root, 'src/data/candles_0700.json');
const bars = JSON.parse(fs.readFileSync(dataFile, 'utf8')).bars.map(({t, o, h, l, c}) => ({date: t, open: o, high: h, low: l, close: c}));
assert.equal(bars.length, 696, 'the lab uses the same 696 daily bars as the candle reader');
const at = (execution, extra = {}) => runBacktest(bars, {...LAB_DEFAULTS, ...extra, execution});

// the rule of each timing, row by row
for (const execution of EXECUTIONS) {
  const {rows, summary} = at(execution);
  let equity = 1;
  rows.forEach((row, i) => {
    const {slow} = LAB_DEFAULTS;
    const signalHere = i >= slow - 1 && row.fast > row.slow ? 1 : 0;
    assert.equal(row.signal, signalHere, `${execution} signal day ${i}`);
    const want = i < slow ? 0 : execution.startsWith('same') ? signalHere : rows[i - 1].signal;
    assert.equal(row.position, want, `${execution} position day ${i}`);
    const held = i >= 1 ? rows[i - 1].position : 0;
    assert.equal(row.entry, want === 1 && held === 0);
    assert.equal(row.exit, want === 0 && held === 1);
    let expected = 0;
    const c = bars[i].close;
    const previous = i >= 1 ? bars[i - 1].close : c;
    if (execution.endsWith('open')) {
      if (want && held) expected = c / previous - 1;
      else if (want) expected = c / bars[i].open - 1;
      else if (held) expected = bars[i].open / previous - 1;
    } else if (want) expected = c / previous - 1;
    near(row.priceReturn, expected, 1e-12, `${execution} price return day ${i}`);
    near(row.cost, row.entry || row.exit ? LAB_DEFAULTS.costBps / 10000 : 0, 1e-15, `${execution} cost day ${i}`);
    equity *= 1 + row.dailyReturn;
    near(row.equity, equity, 1e-12, `${execution} equity day ${i}`);
  });
  assert.equal(summary.changes, 44, `${execution}: the same 44 changes of position`);
  assert.equal(summary.trades.length, 22, `${execution}: 22 round trips`);
}
{
  // the headline of the page: on this history every step towards peeking helps
  const [openNext, closeNext, openSame, closeSame] = EXECUTIONS.map((execution) => at(execution).summary);
  assert.ok(openNext.totalReturn < closeNext.totalReturn, 'next-close beats next-open');
  assert.ok(closeNext.totalReturn < openSame.totalReturn, 'buying at the signal day open beats honest timing');
  assert.ok(openSame.totalReturn < closeSame.totalReturn, 'the obvious peek beats the hidden one');
  assert.ok(closeSame.totalReturn > openNext.benchmarkReturn, 'peeking makes a losing strategy beat buy and hold');
  assert.ok(openNext.totalReturn < openNext.benchmarkReturn, 'honestly the strategy loses against buy and hold');
}
// equal averages are not above, whatever rounding noise says — eight such days exist in this history
for (const [fast, slow, index, day] of [[2, 6, 57, '2024-03-25'], [4, 39, 236, '2024-12-16'], [6, 8, 169, '2024-09-09'], [6, 8, 256, '2025-01-16'], [9, 27, 134, '2024-07-19'], [9, 39, 236, '2024-12-16'], [11, 24, 349, '2025-06-06'], [30, 45, 622, '2026-07-17']]) {
  const run = runBacktest(bars, {fast, slow, costBps: LAB_DEFAULTS.costBps, execution: 'next-open'});
  const row = run.rows[index];
  assert.equal(row.date, day);
  assert.equal(row.fast, row.slow, `${fast}/${slow} on ${day}: the averages are exactly equal`);
  assert.equal(row.signal, 0, `${fast}/${slow} on ${day}: equal is not above`);
}
console.log('Equal averages: eight exact ties in the real series are not called a signal');

// the honest timings never see the future
for (const execution of ['next-open', 'next-close']) {
  const full = at(execution);
  for (const length of [120, 300, 450, 600]) {
    const cut = runBacktest(bars.slice(0, length), {...LAB_DEFAULTS, execution});
    cut.rows.forEach((row, i) => {
      assert.equal(row.position, full.rows[i].position, `cut ${length}: position day ${i} changed`);
      near(row.equity, full.rows[i].equity, 1e-12, `cut ${length}: equity day ${i} changed`);
    });
  }
}
// … and the peeking timings react to a change in today's close
{
  const last = bars.length - 1;
  const withClose = (factor) => bars.map((bar, i) => (i === last ? {...bar, close: bar.close * factor} : bar));
  const factor = at('next-open').rows[last].signal ? 0.1 : 10; // push today's close to the other side of the slow average
  for (const execution of EXECUTIONS) {
    const moved = runBacktest(withClose(factor), {...LAB_DEFAULTS, execution}).rows[last].position;
    if (execution.startsWith('same')) assert.notEqual(at(execution).rows[last].position, moved, `${execution} moves with the new close`);
    else assert.equal(at(execution).rows[last].position, moved, `${execution} is unaffected`);
  }
}
console.log('Real series: every timing follows its rule, the past never sees the future, peeking does');

// costs are the fee times the number of changes, and they only hurt
for (const execution of EXECUTIONS) {
  const free = at(execution, {costBps: 0}).summary;
  const paid = at(execution).summary;
  const dear = at(execution, {costBps: 50}).summary;
  near(free.totalReturn, free.grossReturn, 1e-12);
  near(paid.costPaid, (LAB_DEFAULTS.costBps / 10000) * paid.changes, 1e-12, `${execution} cost paid`);
  // the money paid is not the sum of the rates: a fee is charged on the money held at that moment
  for (const {rows, summary} of [at(execution, {costBps: 0}), at(execution, {costBps: 50})]) {
    near(summary.costPaidOnCapital, feesOnCapital({rows}), 1e-12, `${execution} fees as a share of the capital`);
  }
  assert.equal(free.costPaidOnCapital, 0, `${execution}: no fee, nothing paid`);
  assert.ok(Math.abs(paid.costPaidOnCapital - paid.costPaid) > 1e-6, `${execution}: the money paid differs from the sum of the rates`);
  assert.ok(free.totalReturn > paid.totalReturn && paid.totalReturn > dear.totalReturn, `${execution}: more cost, less return`);
  near(free.grossReturn, paid.grossReturn, 1e-12, 'the cost leaves the gross return alone');
}
console.log('Costs: the fee times the changes, and only a loss');

// where the advantage comes from: crossing days and the day after, nowhere else
{
  const honest = at('next-open');
  for (const execution of EXECUTIONS.slice(1)) {
    const a = attributePeeking(honest, at(execution));
    near(a.elsewhere, 0, 1e-12, `${execution}: the same money on all the other days`);
    near(a.onCrossDays + a.onNextDays + a.elsewhere, a.gap, 1e-12, `${execution}: the parts add up`);
    assert.equal(a.golden + a.death, 44, `${execution}: 44 crossings`);
    assert.equal(a.crossDays, a.golden + a.death, `${execution}: every crossing day is in one of the two groups`);
    assert.equal(a.otherDays, bars.length - honest.summary.startIndex - a.crossDays - a.nextDays, `${execution}: every other day`);
    assert.ok(a.goldenMove > a.allMove && a.deathMove < a.allMove, `${execution}: crossings happen on the big days`);
  }
}
console.log('Attribution: the whole gap sits on the 44 crossing days and their next days');

// ---- the engine agrees with the pandas way taught in lesson 8 -----------------
const configuredPython = process.env.PYTHON;
const candidates = configuredPython ? [configuredPython] : process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
let reference;
for (const python of candidates) {
  const result = spawnSync(python, [path.join(root, 'scripts/audit_backtest.py'), dataFile], {encoding: 'utf8', maxBuffer: 1 << 24});
  if (result.status === 0) {
    reference = JSON.parse(result.stdout.trim());
    break;
  }
}
assert.ok(reference, 'run scripts/audit_backtest.py with Python 3 and pandas, or set PYTHON to that executable');
for (const expected of reference.runs) {
  const {fast, slow, costBps, mode} = expected;
  const {rows, summary} = runBacktest(bars, {fast, slow, costBps, execution: mode});
  for (const field of ['totalReturn', 'annualReturn', 'grossReturn', 'costPaid', 'maxDrawdown', 'winRate', 'averageTrade', 'averageHoldingDays', 'benchmarkReturn', 'benchmarkDrawdown', 'costPaidOnCapital']) {
    near(summary[field], expected[field], 1e-9, `pandas ${field} for ${fast}/${slow} ${costBps}bp ${mode}`);
  }
  assert.equal(summary.changes, expected.changes);
  assert.equal(summary.trades.length, expected.tradeCount);
  expected.equity.forEach((value, i) => near(rows[i * 53].equity, value, 1e-9, `pandas equity ${i * 53}`));
}
console.log(`Pandas reference: ${reference.runs.length} runs match the lab engine`);

// ---- the parameter table -----------------------------------------------------
{
  const scan = scanParameters(bars, {costBps: LAB_DEFAULTS.costBps, execution: 'next-open'});
  assert.equal(scan.length, 1276, '29 fast averages under 61 slow ones, always shorter');
  assert.deepEqual(scan.slice(0, 3).map((entry) => [entry.fast, entry.slow]), [[2, 3], [2, 4], [2, 5]]);
  for (const entry of scan) {
    assert.ok(entry.fast < entry.slow);
    const {summary} = runBacktest(bars, {fast: entry.fast, slow: entry.slow, costBps: LAB_DEFAULTS.costBps, execution: 'next-open'});
    near(entry.totalReturn, summary.totalReturn, 1e-12, `scan ${entry.fast}/${entry.slow}`);
    near(entry.maxDrawdown, summary.maxDrawdown, 1e-12);
    assert.equal(entry.changes, summary.changes);
    // each pair carries the buy-and-hold return from its own first possible day
    near(entry.benchmarkReturn, summary.benchmarkReturn, 1e-12, `scan benchmark ${entry.fast}/${entry.slow}`);
  }
  assert.notEqual(
    scan.find((entry) => entry.fast === 5 && entry.slow === 20).benchmarkReturn,
    scan.find((entry) => entry.fast === 5 && entry.slow === 40).benchmarkReturn,
    'a longer long average starts later, so its benchmark is another one'
  );
  const beaten = scan.filter((entry) => entry.totalReturn > entry.benchmarkReturn).length;
  assert.ok(beaten > 0 && beaten < scan.length, 'some pairs beat their own benchmark and most do not');
}
console.log('Parameter table: 1276 pairs, each equal to a full run');

// ---- choosing a pair on one half of the history -----------------------------
{
  const split = splitSample(bars, {costBps: LAB_DEFAULTS.costBps, execution: 'next-open', splitIndex: 348});
  assert.equal(split.splitIndex, 348);
  // the same answer as the independent pandas scan
  assert.equal(split.best.fast, reference.split.bestFast);
  assert.equal(split.best.slow, reference.split.bestSlow);
  near(split.best.inSample, reference.split.inSample, 1e-9);
  near(split.best.outOfSample, reference.split.outOfSample, 1e-9);
  near(split.medianOutOfSample, reference.split.medianOutOfSample, 1e-9);
  // … and to a direct walk over every pair with this engine
  let best = null;
  const outside = [];
  const walked = [];
  for (let fast = 2; fast <= 30; fast++) {
    for (let slow = fast + 1; slow <= 60; slow++) {
      const run = runBacktest(bars, {fast, slow, costBps: LAB_DEFAULTS.costBps, execution: 'next-open'});
      const inside = rangeReturn(run, 61, 348);
      const out = rangeReturn(run, 348, bars.length);
      walked.push({fast, slow, inSample: inside, outOfSample: out});
      outside.push(out);
      if (!best || inside > best.inside) best = {fast, slow, inside, out};
    }
  }
  assert.deepEqual({fast: split.best.fast, slow: split.best.slow}, {fast: best.fast, slow: best.slow});
  // the whole table, pair by pair, so a page can colour every pair by its first half
  assert.equal(split.table.length, 1276, 'one line for every pair, shortest fast first');
  walked.forEach((entry, i) => {
    assert.deepEqual({fast: split.table[i].fast, slow: split.table[i].slow}, {fast: entry.fast, slow: entry.slow});
    near(split.table[i].inSample, entry.inSample, 1e-12, `table ${entry.fast}/${entry.slow} first half`);
    near(split.table[i].outOfSample, entry.outOfSample, 1e-12, `table ${entry.fast}/${entry.slow} second half`);
  });
  assert.deepEqual(
    split.table.find((entry) => entry.fast === split.best.fast && entry.slow === split.best.slow),
    split.best,
    'the winner of the first half is one line of the table'
  );
  outside.sort((a, b) => a - b);
  near(split.medianOutOfSample, (outside[637] + outside[638]) / 2, 1e-12);
  // the fixed pair and buy and hold over the same two halves
  const fixed = at('next-open');
  near(split.fixed.inSample, rangeReturn(fixed, 61, 348), 1e-12);
  near(split.fixed.outOfSample, rangeReturn(fixed, 348, bars.length), 1e-12);
  near(split.benchmark.inSample, bars[347].close / bars[60].close - 1, 1e-12);
  near(split.benchmark.outOfSample, bars[695].close / bars[347].close - 1, 1e-12);
  // the lesson of the page: the in-sample winner does not stay a winner
  assert.ok(split.best.inSample > 0.5 && split.best.outOfSample < 0, 'the best pair of the first half loses in the second');
}
console.log('Split sample: the winner of the first half, found the same way twice');

// ---- what learners take away: the ledger and the Python script ---------------
{
  const settings = {...LAB_DEFAULTS};
  const runs = Object.fromEntries(EXECUTIONS.map((execution) => [execution, runBacktest(bars, {...settings, execution})]));
  const labels = {date: 'Date', open: 'Open', high: 'High', low: 'Low', close: 'Close', fast: 'Short average', slow: 'Long average', signal: 'Signal', position: 'Position', priceReturn: 'Price return', cost: 'Fee', equity: 'Equity', executions: Object.fromEntries(EXECUTIONS.map((execution) => [execution, execution]))};
  const lines = buildLedgerCsv(bars, runs, labels).trimEnd().split(LF);
  assert.equal(lines.length, 1 + bars.length, 'a header and one line per day');
  const header = lines[0].split(',');
  assert.equal(header.length, 8 + 4 * EXECUTIONS.length, 'eight shared columns and four per timing');
  assert.deepEqual(header.slice(0, 8), ['Date', 'Open', 'High', 'Low', 'Close', 'Short average', 'Long average', 'Signal']);
  const last = lines[lines.length - 1].split(',');
  assert.equal(last[0], bars[bars.length - 1].date);
  EXECUTIONS.forEach((execution, i) => {
    near(Number(last[8 + i * 4 + 3]), runs[execution].summary.totalReturn + 1, 1e-8, `${execution} equity on the last line`);
  });
}
console.log('Ledger: one line per day, the four timings, the final equity of each');

{
  // the script needs nothing but the standard library, and prints what the engine computed
  const script = buildPythonScript(bars, {...LAB_DEFAULTS}, 'en');
  assert.ok(!/import (numpy|pandas)/.test(script), 'no library to install');
  const file = path.join(os.tmpdir(), `qfs-lab-audit-${process.pid}.py`);
  fs.writeFileSync(file, script, 'utf8');
  let printed;
  for (const python of candidates) {
    const result = spawnSync(python, [file], {encoding: 'utf8'});
    if (result.status === 0) {
      printed = result.stdout;
      break;
    }
  }
  fs.rmSync(file, {force: true});
  assert.ok(printed, 'the script runs with plain Python');
  for (const execution of EXECUTIONS) {
    const {summary} = runBacktest(bars, {...LAB_DEFAULTS, execution});
    const line = printed.split(LF).find((row) => row.startsWith(`${execution} `));
    assert.ok(line, `a line for ${execution}`);
    // the script prints percentages with two decimals
    const percent = (token) => Number(token.replace('%', '')) / 100;
    const [net, annual, drawdown, changes, trips, win, averageTrade, holding, fees, benchmark] = line.slice(execution.length + 1).trim().split(/\s+/);
    near(percent(net), summary.totalReturn, 5.1e-5, `${execution} net return printed by the script`);
    near(percent(annual), summary.annualReturn, 5.1e-5, `${execution} annual return printed by the script`);
    near(percent(drawdown), summary.maxDrawdown, 5.1e-5, `${execution} drawdown printed by the script`);
    assert.equal(Number(changes), summary.changes, `${execution} changes printed by the script`);
    assert.equal(Number(trips), summary.trades.length, `${execution} round trips printed by the script`);
    near(percent(win), summary.winRate, 5.1e-5, `${execution} win rate printed by the script`);
    near(percent(averageTrade), summary.averageTrade, 5.1e-5, `${execution} average trip printed by the script`);
    near(Number(holding), summary.averageHoldingDays, 0.0051, `${execution} holding days printed by the script`);
    near(percent(fees), summary.costPaid, 5.1e-5, `${execution} fees printed by the script`);
    near(percent(benchmark), summary.benchmarkReturn, 5.1e-5, `${execution} benchmark printed by the script`);
  }
  // the note under the table names the honest timing's fees twice: as a sum of rates and as money
  const honest = runBacktest(bars, {...LAB_DEFAULTS, execution: 'next-open'}).summary;
  const notePattern = /fee rate of ([\d.]+)%, and come to ([\d.]+)% of the starting capital/;
  const note = printed.split(LF).find((row) => notePattern.test(row));
  assert.ok(note, 'the note tells the fees as a sum of rates and as money');
  const [, rates, money] = notePattern.exec(note);
  assert.equal(Number(rates), Number((honest.costPaid * 100).toFixed(2)), 'the sum of the fee rates printed by the script');
  assert.equal(Number(money), Number((honest.costPaidOnCapital * 100).toFixed(2)), 'the fees as a share of the capital printed by the script');
}
console.log('Python script: runs on the standard library and prints the engine numbers');

// ---- impossible settings are refused, never silently repaired
for (const bad of [{fast: 1}, {fast: 20, slow: 20}, {fast: 30, slow: 10}, {costBps: -1}, {costBps: 51}, {execution: 'yesterday-close'}]) {
  assert.throws(() => runBacktest(bars, {...LAB_DEFAULTS, ...bad}), RangeError);
}
assert.doesNotThrow(() => runBacktest(bars, {fast: 2, slow: 3, costBps: 0, execution: 'next-open'}));
assert.doesNotThrow(() => runBacktest(bars, {fast: 29, slow: 60, costBps: 50, execution: 'same-close'}));
console.log('Settings outside the lab limits are refused');
console.log('Audited the backtest lab: hand-worked series, real series, pandas reference, parameter table, split sample, downloads, limits');


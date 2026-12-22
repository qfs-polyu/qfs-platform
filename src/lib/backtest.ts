/**
 * The backtest lab's engine — the capstone's rules (lesson 8) in one place.
 * One strategy: hold the stock while the fast average of the close is strictly
 * above the slow one. What changes between runs is only WHEN a trade is
 * executed. The first two timings can be carried out; the last two need to
 * know the close before it exists, which is the peek the lab is about.
 * Pure functions; scripts/audit-backtest.mjs checks them against a
 * hand-worked series and a pandas reference.
 */

export type LabBar = {date: string; open: number; high: number; low: number; close: number};

/** The four execution timings, from the honest rule to the obvious peek. */
export const EXECUTIONS = ['next-open', 'next-close', 'same-open', 'same-close'] as const;
export type Execution = (typeof EXECUTIONS)[number];

export type BacktestSettings = {fast: number; slow: number; costBps: number; execution: Execution};

/** What the page opens with: the 5- and 20-day averages of lesson 6, 10 bp a side. */
export const LAB_DEFAULTS = {fast: 5, slow: 20, costBps: 10};

export const LAB_LIMITS = {fastMin: 2, fastMax: 30, slowMax: 60, costMax: 50};

/** The first index by which every allowed pair of averages has started. */
export const FIRST_COMMON_DAY = LAB_LIMITS.slowMax + 1;

const TRADING_DAYS_PER_YEAR = 252;

export type BacktestRow = {
  date: string;
  open: number;
  close: number;
  /** averages of the close up to today; null until enough days have passed */
  fast: number | null;
  slow: number | null;
  /** 1 when the fast average is strictly above the slow one at this close */
  signal: 0 | 1;
  /** 1 when the strategy is invested on this day */
  position: 0 | 1;
  entry: boolean;
  exit: boolean;
  /** the day's return before cost, as a decimal */
  priceReturn: number;
  /** the fee paid this day, as a fraction of the strategy's value */
  cost: number;
  dailyReturn: number;
  equity: number;
  /** buy and hold over the same days, starting from 1 */
  benchmark: number;
};

/** One round trip, from the day of entry to the day of exit, exit fee included. */
export type Trade = {entry: number; exit: number; return: number; days: number};

export type BacktestSummary = {
  totalReturn: number;
  annualReturn: number;
  grossReturn: number;
  /** the fee rates added up: one rate for every change of position */
  costPaid: number;
  /** the fees as a share of the starting capital: each fee on the money held just before it was paid */
  costPaidOnCapital: number;
  maxDrawdown: number;
  /** entries plus exits */
  changes: number;
  trades: Trade[];
  winRate: number;
  averageTrade: number;
  averageHoldingDays: number;
  benchmarkReturn: number;
  benchmarkDrawdown: number;
  /** index of the first day a position can exist */
  startIndex: number;
};

export type BacktestResult = {rows: BacktestRow[]; summary: BacktestSummary};

/** Settings outside the lab's limits are refused, never silently repaired. */
function checkSettings(settings: BacktestSettings): void {
  const {fast, slow, costBps, execution} = settings;
  const inRange = (value: number, low: number, high: number) =>
    Number.isInteger(value) && value >= low && value <= high;
  if (!inRange(fast, LAB_LIMITS.fastMin, LAB_LIMITS.fastMax)) {
    throw new RangeError(`fast must be an integer from ${LAB_LIMITS.fastMin} to ${LAB_LIMITS.fastMax}`);
  }
  if (!inRange(slow, fast + 1, LAB_LIMITS.slowMax)) {
    throw new RangeError(`slow must be an integer above fast and at most ${LAB_LIMITS.slowMax}`);
  }
  if (!(costBps >= 0 && costBps <= LAB_LIMITS.costMax)) {
    throw new RangeError(`cost must be from 0 to ${LAB_LIMITS.costMax} bp`);
  }
  if (!EXECUTIONS.includes(execution)) {
    throw new RangeError(`execution must be one of ${EXECUTIONS.join(', ')}`);
  }
}

/**
 * Prices usually come with a fixed number of decimals. Added as whole ticks,
 * two averages that are exactly equal stay equal: in this history eight days
 * would otherwise be called a signal by rounding noise alone. The smallest
 * tick of up to six decimals that fits every price, or null when none does.
 */
function tickScale(closes: number[]): number | null {
  for (let decimals = 0; decimals <= 6; decimals++) {
    const scale = 10 ** decimals;
    if (closes.every((close) => Math.abs(close * scale - Math.round(close * scale)) < 1e-6)) return scale;
  }
  return null;
}

/** What every run of one price series shares, so a scan does not repeat work. */
type Prepared = {
  bars: LabBar[];
  scale: number | null;
  /** running totals: of ticks when the scale is known, otherwise unused */
  prefix: number[];
  averages: Map<number, (number | null)[]>;
  signals: Map<string, (0 | 1)[]>;
};

function prepare(bars: LabBar[]): Prepared {
  const scale = tickScale(bars.map((bar) => bar.close));
  const prefix: number[] = [0];
  if (scale) {
    for (const bar of bars) prefix.push(prefix[prefix.length - 1] + Math.round(bar.close * scale));
  }
  return {bars, scale, prefix, averages: new Map(), signals: new Map()};
}

/** The sum of the last `window` closes up to day `i`: in ticks, or in prices when no tick fits. */
function windowSum(series: Prepared, i: number, window: number): number {
  if (series.scale) return series.prefix[i + 1] - series.prefix[i - window + 1];
  let sum = 0;
  for (let j = i - window + 1; j <= i; j++) sum += series.bars[j].close;
  return sum;
}

function averagesOf(series: Prepared, window: number): (number | null)[] {
  let cached = series.averages.get(window);
  if (!cached) {
    const divisor = (series.scale ?? 1) * window;
    cached = series.bars.map((_, i) => (i < window - 1 ? null : windowSum(series, i, window) / divisor));
    series.averages.set(window, cached);
  }
  return cached;
}

/** The signal of every day for one pair of averages: fast strictly above slow. */
function signalsOf(series: Prepared, fast: number, slow: number): (0 | 1)[] {
  const key = `${fast}/${slow}`;
  let cached = series.signals.get(key);
  if (!cached) {
    cached = series.bars.map((_, i) => {
      if (i < slow - 1) return 0;
      // the same comparison as fast average > slow average, without dividing
      return windowSum(series, i, fast) * slow > windowSum(series, i, slow) * fast ? 1 : 0;
    });
    series.signals.set(key, cached);
  }
  return cached;
}

/** The largest fall of a series from an earlier peak; the series starts at 1. */
function maxDrawdown(values: number[]): number {
  let peak = 1;
  let worst = 0;
  for (const value of values) {
    peak = Math.max(peak, value);
    worst = Math.max(worst, 1 - value / peak);
  }
  return worst;
}

function simulate(series: Prepared, settings: BacktestSettings): BacktestResult {
  const {fast, slow, costBps, execution} = settings;
  const bars = series.bars;
  const n = bars.length;
  const startIndex = slow;
  if (n <= startIndex) throw new RangeError('not enough days for these averages');
  const fastMa = averagesOf(series, fast);
  const slowMa = averagesOf(series, slow);
  const signals = signalsOf(series, fast, slow);
  const atOpen = execution.endsWith('open');
  const sameDay = execution.startsWith('same');
  const fee = costBps / 10000;
  const startClose = bars[startIndex - 1].close;

  let equity = 1;
  let gross = 1;
  let costPaid = 0;
  let costPaidOnCapital = 0;
  let changes = 0;
  let held: 0 | 1 = 0;

  const rows = bars.map((bar, i) => {
    const signal = signals[i];
    // "next": the signal of the previous close, acted on today. "same": today's own signal.
    const position: 0 | 1 = i < startIndex ? 0 : sameDay ? signal : signals[i - 1];
    const previousClose = bars[i - 1]?.close ?? bar.close;
    let priceReturn = 0;
    if (atOpen) {
      if (position && held) priceReturn = bar.close / previousClose - 1;
      else if (position) priceReturn = bar.close / bar.open - 1;
      else if (held) priceReturn = bar.open / previousClose - 1;
    } else if (position) {
      priceReturn = bar.close / previousClose - 1;
    }
    const entry = position === 1 && held === 0;
    const exit = position === 0 && held === 1;
    const cost = entry || exit ? fee : 0;
    const dailyReturn = priceReturn - cost;
    if (i >= startIndex) {
      gross *= 1 + priceReturn;
      costPaid += cost;
      // the fee comes off the money held before the day, so that is what it is worth
      costPaidOnCapital += cost * equity;
      if (entry || exit) changes += 1;
    }
    equity *= 1 + dailyReturn;
    held = position;
    return {
      date: bar.date,
      open: bar.open,
      close: bar.close,
      fast: fastMa[i],
      slow: slowMa[i],
      signal,
      position,
      entry,
      exit,
      priceReturn,
      cost,
      dailyReturn,
      equity,
      benchmark: i < startIndex - 1 ? 1 : bar.close / startClose
    };
  });

  // round trips: from the entry day to the exit day, the exit fee included;
  // a position still held on the last day ends with the history
  const trades: Trade[] = [];
  let value = 1;
  let entryIndex = -1;
  for (let i = startIndex; i < n; i++) {
    const row = rows[i];
    if (row.entry) {
      entryIndex = i;
      value = 1;
    }
    if (entryIndex < 0) continue;
    value *= 1 + row.dailyReturn;
    if (row.exit || (row.position === 1 && i === n - 1)) {
      const exit = row.exit ? i : n;
      trades.push({entry: entryIndex, exit, return: value - 1, days: exit - entryIndex});
      entryIndex = -1;
    }
  }

  const totalReturn = equity - 1;
  const benchmark = rows.map((row) => row.benchmark);
  return {
    rows,
    summary: {
      totalReturn,
      annualReturn: Math.pow(1 + totalReturn, TRADING_DAYS_PER_YEAR / (n - startIndex)) - 1,
      grossReturn: gross - 1,
      costPaid,
      costPaidOnCapital,
      maxDrawdown: maxDrawdown(rows.map((row) => row.equity)),
      changes,
      trades,
      winRate: trades.length ? trades.filter((trade) => trade.return > 0).length / trades.length : 0,
      averageTrade: trades.length ? trades.reduce((sum, trade) => sum + trade.return, 0) / trades.length : 0,
      averageHoldingDays: trades.length ? trades.reduce((sum, trade) => sum + trade.days, 0) / trades.length : 0,
      benchmarkReturn: benchmark[n - 1] - 1,
      benchmarkDrawdown: maxDrawdown(benchmark),
      startIndex
    }
  };
}

export function runBacktest(bars: LabBar[], settings: BacktestSettings): BacktestResult {
  checkSettings(settings);
  return simulate(prepare(bars), settings);
}

/** The return of a run between two indices: the equity at `last - 1` over the equity at `first - 1`. */
export function rangeReturn(run: BacktestResult, first: number, last: number): number {
  const n = run.rows.length;
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last > n || first >= last) {
    throw new RangeError('the range must lie inside the run');
  }
  return run.rows[last - 1].equity / run.rows[first - 1].equity - 1;
}

export type Attribution = {
  /** log return the peeking timing gained over the honest one */
  gap: number;
  onCrossDays: number;
  onNextDays: number;
  elsewhere: number;
  /** how many days fall in each group */
  crossDays: number;
  nextDays: number;
  otherDays: number;
  /** number of golden crosses: the fast average moves above the slow one */
  golden: number;
  /** number of death crosses: it moves back below */
  death: number;
  /** average close-to-close move of the day, as a decimal */
  goldenMove: number;
  deathMove: number;
  allMove: number;
  /** average open-to-close move of the day */
  goldenIntraday: number;
  deathIntraday: number;
  allIntraday: number;
};

/**
 * Where a peeking timing gets its advantage over the honest one. The two runs
 * must share the strategy and the fee, so that only the timing differs.
 */
export function attributePeeking(honest: BacktestResult, peek: BacktestResult): Attribution {
  const a = honest.rows;
  const b = peek.rows;
  if (a.length !== b.length || a.some((row, i) => row.signal !== b[i].signal)) {
    throw new RangeError('the two runs must follow the same signals');
  }
  const start = honest.summary.startIndex;
  const n = a.length;
  const difference = (i: number) => Math.log(1 + b[i].dailyReturn) - Math.log(1 + a[i].dailyReturn);
  const crossDays: number[] = [];
  const golden: number[] = [];
  const death: number[] = [];
  for (let i = start; i < n; i++) {
    if (a[i].signal !== a[i - 1].signal) {
      crossDays.push(i);
      (a[i].signal === 1 ? golden : death).push(i);
    }
  }
  const nextDays = crossDays.map((i) => i + 1).filter((i) => i < n);
  let gap = 0;
  let onCrossDays = 0;
  let onNextDays = 0;
  let elsewhere = 0;
  for (let i = start; i < n; i++) {
    const d = difference(i);
    gap += d;
    if (crossDays.includes(i)) onCrossDays += d;
    else if (nextDays.includes(i)) onNextDays += d;
    else elsewhere += d;
  }
  const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
  const move = (i: number) => a[i].close / a[i - 1].close - 1;
  const intraday = (i: number) => a[i].close / a[i].open - 1;
  const all = Array.from({length: n - start}, (_, k) => start + k);
  return {
    gap,
    onCrossDays,
    onNextDays,
    elsewhere,
    crossDays: crossDays.length,
    nextDays: nextDays.length,
    otherDays: n - start - crossDays.length - nextDays.length,
    golden: golden.length,
    death: death.length,
    goldenMove: mean(golden.map(move)),
    deathMove: mean(death.map(move)),
    allMove: mean(all.map(move)),
    goldenIntraday: mean(golden.map(intraday)),
    deathIntraday: mean(death.map(intraday)),
    allIntraday: mean(all.map(intraday))
  };
}

export type ScanEntry = {
  fast: number;
  slow: number;
  totalReturn: number;
  maxDrawdown: number;
  changes: number;
  /** buy and hold from the first day this pair could hold a position */
  benchmarkReturn: number;
};

/** Every allowed pair of averages, shortest fast first. */
export function scanParameters(bars: LabBar[], settings: {costBps: number; execution: Execution}): ScanEntry[] {
  checkSettings({...LAB_DEFAULTS, ...settings});
  const series = prepare(bars);
  const scan: ScanEntry[] = [];
  for (let fast = LAB_LIMITS.fastMin; fast <= LAB_LIMITS.fastMax; fast++) {
    for (let slow = fast + 1; slow <= LAB_LIMITS.slowMax; slow++) {
      const {summary} = simulate(series, {fast, slow, ...settings});
      scan.push({
        fast,
        slow,
        totalReturn: summary.totalReturn,
        maxDrawdown: summary.maxDrawdown,
        changes: summary.changes,
        benchmarkReturn: summary.benchmarkReturn
      });
    }
  }
  return scan;
}

/** One pair of averages on the two halves of the history. */
export type SplitEntry = {fast: number; slow: number; inSample: number; outOfSample: number};

export type SplitResult = {
  splitIndex: number;
  firstCommonDay: number;
  /** the pair with the best return on the first half */
  best: {fast: number; slow: number; inSample: number; outOfSample: number};
  medianOutOfSample: number;
  /** the pair the page opens with, never chosen with hindsight */
  fixed: {fast: number; slow: number; inSample: number; outOfSample: number};
  benchmark: {inSample: number; outOfSample: number};
  /** every pair on both halves, shortest fast first */
  table: SplitEntry[];
};

/**
 * The hidden peek of choosing parameters: the pair that did best on the first
 * half of the history, and what it then did on the second half.
 */
export function splitSample(bars: LabBar[], settings: {costBps: number; execution: Execution; splitIndex: number}): SplitResult {
  const n = bars.length;
  const {splitIndex, execution, costBps} = settings;
  checkSettings({...LAB_DEFAULTS, costBps, execution});
  if (!Number.isInteger(splitIndex) || splitIndex <= FIRST_COMMON_DAY || splitIndex >= n) {
    throw new RangeError('the split must fall inside the history, after every average has started');
  }
  const series = prepare(bars);
  let best: SplitResult['best'] | null = null;
  const outside: number[] = [];
  let fixed: SplitResult['fixed'] | null = null;
  const table: SplitEntry[] = [];
  for (let fast = LAB_LIMITS.fastMin; fast <= LAB_LIMITS.fastMax; fast++) {
    for (let slow = fast + 1; slow <= LAB_LIMITS.slowMax; slow++) {
      const run = simulate(series, {fast, slow, costBps, execution});
      const inSample = rangeReturn(run, FIRST_COMMON_DAY, splitIndex);
      const outOfSample = rangeReturn(run, splitIndex, n);
      table.push({fast, slow, inSample, outOfSample});
      outside.push(outOfSample);
      if (!best || inSample > best.inSample) best = {fast, slow, inSample, outOfSample};
      if (fast === LAB_DEFAULTS.fast && slow === LAB_DEFAULTS.slow) fixed = {fast, slow, inSample, outOfSample};
    }
  }
  outside.sort((x, y) => x - y);
  const middle = outside.length / 2;
  const median = outside.length % 2 ? outside[middle - 0.5] : (outside[middle - 1] + outside[middle]) / 2;
  const closeAt = (i: number) => bars[i].close;
  return {
    splitIndex,
    firstCommonDay: FIRST_COMMON_DAY,
    best: best as NonNullable<SplitResult['best']>,
    medianOutOfSample: median,
    fixed: fixed as NonNullable<SplitResult['fixed']>,
    benchmark: {
      inSample: closeAt(splitIndex - 1) / closeAt(FIRST_COMMON_DAY - 1) - 1,
      outOfSample: closeAt(n - 1) / closeAt(splitIndex - 1) - 1
    },
    table
  };
}

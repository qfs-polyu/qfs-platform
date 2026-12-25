/**
 * Everything the intro and the hub show about Tencent (0700.HK), computed from
 * the platform's own price history and backtest engine. Nothing here is typed
 * in by hand: change the data or the engine and every number follows.
 * Pure functions; scripts/audit-welcome.mjs checks them.
 */
import bars from '../data/candles_0700.json';
import {runBacktest, LAB_DEFAULTS, type LabBar} from './backtest';
import {LEVELS, levelUnits} from '../content/curriculum';
import {text} from '../content/localText';

/** The account the fee experiment starts from, in Hong Kong dollars. */
export const CAPITAL = 100000;
/** The strategy of the fee experiment: the lab's defaults, executed honestly at the next open. */
const FEE_BPS_MAX = 50;

export const STORY_BARS: LabBar[] = bars.bars.map((bar) => ({date: bar.t, open: bar.o, high: bar.h, low: bar.l, close: bar.c}));

export type EquityCurve = {total: number; points: number[]};
export type FeePoint = {bp: number; ret: number; gross: number; cost: number};
export type WelcomeData = {
  symbol: string;
  /** first and last trading day of the history */
  firstDate: string;
  lastDate: string;
  /** changes of position (entries plus exits) of one run */
  changes: number;
  capital: number;
  /** the run that peeks at each day's closing price */
  peek: EquityCurve;
  /** the same strategy, executed at the next day's open */
  honest: EquityCurve;
  /** the honest run at every fee from 0 to 50 bp; cost is the fee as a share of the starting capital */
  fees: FeePoint[];
  /** the fee paid at 50 bp, in Hong Kong dollars */
  feeHkd50: number;
  /** the last 160 daily closing prices, for the cave veins and the tape challenge */
  tape: number[];
  tapeRange: string;
  /** the peeking run on the first and on the second half of the history */
  oos: {is: number; oos: number};
};

const run = (execution: 'same-close' | 'next-open', costBps = LAB_DEFAULTS.costBps) =>
  runBacktest(STORY_BARS, {...LAB_DEFAULTS, costBps, execution});

/** At most 72 points of a run's equity, always ending on its last day. */
function curve(rows: {equity: number}[]): EquityCurve {
  const every = Math.ceil(rows.length / 72);
  const points = rows.filter((_, i) => i % every === 0 || i === rows.length - 1).map((row) => row.equity);
  return {total: rows[rows.length - 1].equity - 1, points};
}

let cached: WelcomeData | null = null;

export function getWelcomeData(): WelcomeData {
  if (cached) return cached;
  const peek = run('same-close');
  const honest = run('next-open');
  const fees: FeePoint[] = Array.from({length: FEE_BPS_MAX + 1}, (_, bp) => {
    const {summary} = run('next-open', bp);
    return {bp, ret: summary.totalReturn, gross: summary.grossReturn, cost: summary.costPaidOnCapital};
  });
  const n = STORY_BARS.length, half = Math.round(n / 2), tapeFrom = n - 160;
  cached = {
    symbol: bars.symbol,
    firstDate: STORY_BARS[0].date,
    lastDate: STORY_BARS[n - 1].date,
    changes: honest.summary.changes,
    capital: CAPITAL,
    peek: curve(peek.rows),
    honest: curve(honest.rows),
    fees,
    feeHkd50: fees[FEE_BPS_MAX].cost * CAPITAL,
    tape: STORY_BARS.slice(tapeFrom).map((bar) => bar.close),
    tapeRange: `${STORY_BARS[tapeFrom].date} → ${STORY_BARS[n - 1].date}`,
    oos: {
      is: runBacktest(STORY_BARS.slice(0, half), {...LAB_DEFAULTS, execution: 'same-close'}).summary.totalReturn,
      oos: runBacktest(STORY_BARS.slice(half), {...LAB_DEFAULTS, execution: 'same-close'}).summary.totalReturn
    }
  };
  return cached;
}

/** The three tracks, in the order the matrix and the metro map show them. */
export const TRACK_ORDER = ['trading', 'coding', 'research'] as const;

/** For each level, how many of its units lie on each track: the level × track matrix. */
export function buildMatrix(): number[][] {
  return LEVELS.map((level) =>
    TRACK_ORDER.map((track) => levelUnits(level.id).filter((unit) => unit.track === track).length)
  );
}

export type HubUnit = {key: string; title: string; href: string; live: boolean; extension: boolean};
export type HubLevel = {
  id: string;
  topic: string;
  gate: string;
  /** Research levels (L4–L5) run beside the ladder rather than on it. */
  parallel: boolean;
  units: HubUnit[];
};

/** Every level with its gate and its units, named in the reader's language straight from the curriculum. */
export function buildLevelModel(locale: string): HubLevel[] {
  return LEVELS.map((level) => ({
    id: level.id,
    topic: text(level.topic, locale),
    gate: text(level.gate, locale),
    parallel: level.id === 'L4' || level.id === 'L5',
    units: levelUnits(level.id).map((unit) => ({
      key: `${unit.track}-${unit.n}`,
      title: text(unit.title, locale),
      href: unit.href,
      live: unit.live,
      extension: unit.extension === true
    }))
  }));
}

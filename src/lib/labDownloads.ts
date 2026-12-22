/**
 * What the backtest lab lets learners take away: a day-by-day ledger and a
 * Python script that recomputes every number with the standard library alone.
 * The script repeats the engine rule for rule, so a learner can check the page.
 */

import {EXECUTIONS, type BacktestResult, type Execution, type LabBar, type BacktestSettings} from './backtest';

export type LedgerLabels = {
  date: string;
  open: string;
  high: string;
  low: string;
  close: string;
  fast: string;
  slow: string;
  signal: string;
  position: string;
  priceReturn: string;
  cost: string;
  equity: string;
  executions: Record<Execution, string>;
};

const cell = (value: number | null, digits = 8): string => (value === null ? '' : value.toFixed(digits));

/** One line per day: the shared columns, then position, return, fee and equity for each timing. */
export function buildLedgerCsv(bars: LabBar[], runs: Record<Execution, BacktestResult>, labels: LedgerLabels): string {
  const header = [
    labels.date,
    labels.open,
    labels.high,
    labels.low,
    labels.close,
    labels.fast,
    labels.slow,
    labels.signal,
    ...EXECUTIONS.flatMap((execution) =>
      [labels.position, labels.priceReturn, labels.cost, labels.equity].map(
        (label) => `${labels.executions[execution]} ${label}`
      )
    )
  ];
  const lines = bars.map((bar, i) => {
    const shared = runs[EXECUTIONS[0]].rows[i];
    return [
      bar.date,
      bar.open,
      bar.high,
      bar.low,
      bar.close,
      cell(shared.fast),
      cell(shared.slow),
      shared.signal,
      ...EXECUTIONS.flatMap((execution) => {
        const row = runs[execution].rows[i];
        return [row.position, cell(row.priceReturn), cell(row.cost), cell(row.equity)];
      })
    ].join(',');
  });
  return [header.join(','), ...lines].join('\n') + '\n';
}

type ScriptCopy = {
  docTitle: string;
  howToRun: string;
  dataLine: (first: string, last: string, n: number) => string;
  settingsLine: (fast: number, slow: number, costBps: number) => string;
  days: string;
  tickDoc: string;
  signalDoc: string;
  averageDoc: string;
  equalNote: string;
  runDoc: string[];
  equityDoc: string;
  tradeDoc: string;
  tableHead: string[];
  /** filled in by the script itself: {changes}, {fee}, {rates} and {paid} */
  feeNote: string;
};

const COPY: Record<'zh' | 'en', ScriptCopy> = {
  zh: {
    docTitle: 'QFS 回测实验室 · 复算脚本',
    howToRun: '运行：python qfs_lab.py（只用 Python 标准库，不需要安装任何库）',
    dataLine: (first, last, n) => `数据：腾讯控股（0700.HK），${first} 至 ${last}，共 ${n} 个交易日`,
    settingsLine: (fast, slow, costBps) => `参数：短均线 ${fast} 日，长均线 ${slow} 日，单边费率 ${costBps} bp`,
    days: '个交易日',
    tickDoc: '价格的最小单位：找到能让所有价格都变成整数的最小刻度。',
    signalDoc: '每一天的信号：短均线严格高于长均线记 1。按整数比较，恰好相等不算。',
    averageDoc: '最近 window 个收盘价之和',
    equalNote: '两条均线恰好相等的日子，浮点误差不能替我们做决定。',
    runDoc: [
      '一天的收益从哪里来，取决于成交时刻：',
      'next-open   信号出现后的第二天，开盘时买卖',
      'next-close  信号出现后的第二天，按前一天的收盘价持有',
      'same-open   信号当天开盘就买卖（开盘时其实还不知道信号）',
      'same-close  用当天的收盘价决定当天的仓位（最明显的偷看）'
    ],
    equityDoc: '净值每天乘上（1 + 扣费后的当日收益）；毛收益不扣费。',
    tradeDoc: '一次完整交易：从买入那天到卖出那天，卖出当天的费用也算进去。',
    tableHead: ['成交时刻', '净收益', '年化', '最大回撤', '换仓', '完整交易', '胜率', '平均每笔', '平均持有', '累计费率', '买入持有'],
    feeNote: '每换一次仓付“费率 × 当时手里的市值”。next-open 这一档换仓 {changes} 次、单边 {fee}：费率相加是 {rates}，实际付出相当于本金的 {paid}。'
  },
  en: {
    docTitle: 'QFS Backtest Lab · recomputation script',
    howToRun: 'Run: python qfs_lab.py (the Python standard library only, nothing to install)',
    dataLine: (first, last, n) => `Data: Tencent (0700.HK), ${first} to ${last}, ${n} trading days`,
    settingsLine: (fast, slow, costBps) => `Settings: short average ${fast} days, long average ${slow} days, fee ${costBps} bp a side`,
    days: 'trading days',
    tickDoc: 'The smallest decimal tick that turns every price into a whole number.',
    signalDoc: 'The signal of each day: 1 when the short average is strictly above the long one, compared on whole ticks so an exact tie stays a tie.',
    averageDoc: 'the sum of the last window closing prices',
    equalNote: 'On a day when the two averages are exactly equal, rounding noise must not decide.',
    runDoc: [
      'Where the return of a day comes from depends on the timing:',
      'next-open   buy or sell at the open of the day after the signal',
      'next-close  held from the close of the signal day to the next close',
      'same-open   buy or sell at the open of the signal day (unknown at that open)',
      'same-close  the close of the day decides the position of that day (the obvious peek)'
    ],
    equityDoc: 'The equity multiplies by (1 + the daily return after the fee) each day; the gross return ignores fees.',
    tradeDoc: 'A round trip runs from the entry day to the exit day, the exit fee included.',
    tableHead: ['Timing', 'Net return', 'Annual', 'Max drawdown', 'Changes', 'Round trips', 'Win rate', 'Avg trip', 'Avg hold', 'Fee rate', 'Buy and hold'],
    feeNote: 'Each change of position pays the fee times the value held at that moment. For next-open, {changes} changes at {fee} a side add up to a fee rate of {rates}, and come to {paid} of the starting capital.'
  }
};

/** A standalone script that prints the summary of all four timings for these settings. */
export function buildPythonScript(bars: LabBar[], settings: BacktestSettings, locale: 'zh' | 'en'): string {
  const c = COPY[locale];
  const list = (values: number[]): string => `[${values.map((value) => (Number.isInteger(value) ? `${value}.0` : String(value))).join(', ')}]`;
  return `"""${c.docTitle}
${c.howToRun}
${c.dataLine(bars[0].date, bars[bars.length - 1].date, bars.length)}
${c.settingsLine(settings.fast, settings.slow, settings.costBps)}
"""

DATES = ${JSON.stringify(bars.map((bar) => bar.date))}
OPEN = ${list(bars.map((bar) => bar.open))}
CLOSE = ${list(bars.map((bar) => bar.close))}

FAST, SLOW, FEE_BP = ${settings.fast}, ${settings.slow}, ${settings.costBps}
FEE = FEE_BP / 10000
FEE_NOTE = ${JSON.stringify(c.feeNote)}
TIMINGS = ("next-open", "next-close", "same-open", "same-close")


def tick_scale(prices):
    """${c.tickDoc}"""
    for decimals in range(7):
        scale = 10 ** decimals
        if all(abs(p * scale - round(p * scale)) < 1e-6 for p in prices):
            return scale
    return None


SCALE = tick_scale(CLOSE)


def signals(close, fast, slow):
    """${c.signalDoc}"""
    if SCALE is None:  # prices with too many decimals: compare the averages themselves
        def total(i, window):
            return sum(close[i - window + 1 : i + 1]) / window
        return [1 if i >= slow - 1 and total(i, fast) > total(i, slow) else 0 for i in range(len(close))]
    ticks = [round(p * SCALE) for p in close]
    prefix = [0]
    for x in ticks:
        prefix.append(prefix[-1] + x)

    def total(i, window):  # ${c.averageDoc}
        return prefix[i + 1] - prefix[i - window + 1]

    # ${c.equalNote}
    return [1 if i >= slow - 1 and total(i, fast) * slow > total(i, slow) * fast else 0 for i in range(len(close))]


def run(timing, fast=FAST, slow=SLOW, fee=FEE):
    """${c.runDoc.join('\n    ')}"""
    sig = signals(CLOSE, fast, slow)
    last = len(CLOSE) - 1
    equity = gross = peak = 1.0
    worst = 0.0
    held = 0
    changes = 0
    fees = fees_cap = 0.0
    entry = None
    value = 1.0
    trips, holds = [], []
    for t in range(slow, len(CLOSE)):
        # "same": the signal of this close. "next": the signal of the previous close.
        want = sig[t] if timing.startswith("same") else sig[t - 1]
        if timing.endswith("open"):
            if want and held:
                r = CLOSE[t] / CLOSE[t - 1] - 1
            elif want:
                r = CLOSE[t] / OPEN[t] - 1
            elif held:
                r = OPEN[t] / CLOSE[t - 1] - 1
            else:
                r = 0.0
        else:
            r = CLOSE[t] / CLOSE[t - 1] - 1 if want else 0.0
        fee_now = fee if want != held else 0.0
        daily = r - fee_now
        fees_cap += fee_now * equity  # the fee comes off the money held before the day
        # ${c.equityDoc}
        equity *= 1 + daily
        gross *= 1 + r
        changes += 1 if want != held else 0
        fees += fee_now
        peak = max(peak, equity)
        worst = max(worst, 1 - equity / peak)
        if want and not held:
            entry, value = t, 1.0
        # ${c.tradeDoc}
        if entry is not None:
            value *= 1 + daily
            if not want or t == last:
                trips.append(value - 1)
                holds.append(t - entry)
                entry = None
        held = want
    total = equity - 1
    return {
        "net": total,
        "annual": (1 + total) ** (252 / (last + 1 - slow)) - 1,
        "gross": gross - 1,
        "drawdown": worst,
        "changes": changes,
        "trips": len(trips),
        "win": sum(1 for x in trips if x > 0) / len(trips) if trips else 0.0,
        "avg_trip": sum(trips) / len(trips) if trips else 0.0,
        "avg_hold": sum(holds) / len(holds) if holds else 0.0,
        "fees": fees,
        "fees_cap": fees_cap,
        "benchmark": CLOSE[last] / CLOSE[slow - 1] - 1,
    }


if __name__ == "__main__":
    import sys

    sys.stdout.reconfigure(errors="replace")  # a console that lacks a character must not stop the script
    print("${c.dataLine(bars[0].date, bars[bars.length - 1].date, bars.length).replace(/"/g, "'")}")
    print("${c.settingsLine(settings.fast, settings.slow, settings.costBps).replace(/"/g, "'")}")
    print()
    print(" ".join(name.ljust(width) for name, width in zip(${JSON.stringify(c.tableHead)}, (12, 11, 9, 13, 8, 12, 9, 10, 10, 11, 12))))
    honest = run("next-open")
    for timing in TIMINGS:
        r = run(timing)
        row = [
            f"{r['net'] * 100:.2f}%",
            f"{r['annual'] * 100:.2f}%",
            f"{r['drawdown'] * 100:.2f}%",
            str(r["changes"]),
            str(r["trips"]),
            f"{r['win'] * 100:.2f}%",
            f"{r['avg_trip'] * 100:.2f}%",
            f"{r['avg_hold']:.2f}",
            f"{r['fees'] * 100:.2f}%",
            f"{r['benchmark'] * 100:.2f}%",
        ]
        print(timing.ljust(12), " ".join(cell.rjust(width) for cell, width in zip(row, (11, 9, 13, 8, 12, 9, 10, 10, 11, 12))))
    print()
    print(FEE_NOTE.format(changes=honest["changes"], fee=f"{FEE_BP} bp", rates=f"{honest['fees'] * 100:.2f}%", paid=f"{honest['fees_cap'] * 100:.2f}%"))
`;
}

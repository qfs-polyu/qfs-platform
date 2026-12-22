"""Independent pandas reference for the backtest lab.

Reads the real price file and prints, as JSON, the summary of the same rules
the lab teaches, for all four execution timings. Written with pandas on
purpose, so the lab's TypeScript engine has to agree with the pandas way.
"""

import json
import sys

import numpy as np
import pandas as pd

SPLIT = 348
FIRST_COMMON_DAY = 61  # by this index every pair of averages has started
MODES = ["next-open", "next-close", "same-open", "same-close"]


def tick_scale(closes):
    """The smallest decimal tick that fits every price, or None."""
    for decimals in range(7):
        scale = 10**decimals
        if all(abs(x * scale - round(x * scale)) < 1e-6 for x in closes):
            return scale
    return None


def signals(close, fast, slow):
    """Fast average strictly above slow, decided on whole ticks so that an exact tie stays a tie."""
    scale = tick_scale(close)
    n = len(close)
    if scale is None:
        fast_ma = pd.Series(close).rolling(fast).mean().to_numpy()
        slow_ma = pd.Series(close).rolling(slow).mean().to_numpy()
        return [int(fast_ma[i] > slow_ma[i]) if i >= slow - 1 else 0 for i in range(n)]
    ticks = [int(round(x * scale)) for x in close]
    prefix = [0]
    for x in ticks:
        prefix.append(prefix[-1] + x)
    return [
        1 if (prefix[i + 1] - prefix[i - fast + 1]) * slow > (prefix[i + 1] - prefix[i - slow + 1]) * fast else 0
        if i >= slow - 1
        else 0
        for i in range(n)
    ]


def simulate(close, open_, fast, slow, fee, mode):
    """The signal, the position, the price return, the net return and the equity of each day."""
    signal = signals(close, fast, slow)
    n, start = len(close), slow
    position, price_return, net = np.zeros(n, dtype=int), np.zeros(n), np.zeros(n)
    held = 0
    for t in range(start, n):
        want = int(signal[t] if mode.startswith("same") else signal[t - 1])
        if mode.endswith("open"):
            if want and held:
                r = close[t] / close[t - 1] - 1
            elif want:
                r = close[t] / open_[t] - 1
            elif held:
                r = open_[t] / close[t - 1] - 1
            else:
                r = 0.0
        else:
            r = close[t] / close[t - 1] - 1 if want else 0.0
        price_return[t] = r
        net[t] = r - fee * int(want != held)
        position[t] = want
        held = want
    return signal, position, price_return, net, (1 + net).cumprod()


def summary(close, position, price_return, net, equity, start):
    n = len(close)
    changes = int(sum(1 for t in range(start, n) if position[t] != position[t - 1]))
    trades, days, entry = [], [], None

    def close_trade(exit_day):
        trades.append(float(np.prod(1 + net[entry : exit_day + 1]) - 1))
        days.append(exit_day - entry)

    for t in range(start, n):
        if position[t] and entry is None:
            entry = t
        elif not position[t] and entry is not None:
            close_trade(t)
            entry = None
    if entry is not None:
        trades.append(float(np.prod(1 + net[entry:]) - 1))
        days.append(n - entry)
    total = float(equity[-1] - 1)
    benchmark = close / close[start - 1]
    benchmark[: start - 1] = 1.0
    running_max = np.maximum.accumulate(np.concatenate([[1.0], equity]))[1:]
    benchmark_max = np.maximum.accumulate(np.concatenate([[1.0], benchmark]))[1:]
    # each fee comes off the money held before that day
    fee = price_return - net
    before = np.concatenate([[1.0], equity[:-1]])
    return {
        "totalReturn": total,
        "annualReturn": float((1 + total) ** (252 / (n - start)) - 1),
        "grossReturn": float(np.prod(1 + price_return[start:]) - 1),
        "costPaid": float(net[start:].sum() - price_return[start:].sum()) * -1,
        "costPaidOnCapital": float((fee[start:] * before[start:]).sum()),
        "maxDrawdown": float((1 - equity / running_max).max()),
        "changes": changes,
        "tradeCount": len(trades),
        "winRate": float(np.mean([x > 0 for x in trades])) if trades else 0.0,
        "averageTrade": float(np.mean(trades)) if trades else 0.0,
        "averageHoldingDays": float(np.mean(days)) if days else 0.0,
        "benchmarkReturn": float(benchmark[-1] - 1),
        "benchmarkDrawdown": float((1 - benchmark / benchmark_max).max()),
        "equity": [float(v) for v in equity[::53]],
    }


def range_return(equity, first, last):
    return float(equity[last - 1] / equity[first - 1] - 1)


def main():
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    close = np.array([bar["c"] for bar in data["bars"]], dtype="float64")
    open_ = np.array([bar["o"] for bar in data["bars"]], dtype="float64")
    runs = []
    for fast, slow, cost_bps in [(5, 20, 10), (3, 10, 0), (2, 60, 50), (12, 13, 25)]:
        for mode in MODES:
            signal, position, price_return, net, equity = simulate(close, open_, fast, slow, cost_bps / 10000, mode)
            runs.append(dict(fast=fast, slow=slow, costBps=cost_bps, mode=mode, **summary(close, position, price_return, net, equity, slow)))
    # the hidden peek of choosing a pair on the first half of the history
    best, outside = None, []
    for fast in range(2, 31):
        for slow in range(fast + 1, 61):
            equity = simulate(close, open_, fast, slow, 10 / 10000, "next-open")[4]
            inside, out = range_return(equity, FIRST_COMMON_DAY, SPLIT), range_return(equity, SPLIT, len(close))
            outside.append(out)
            if best is None or inside > best[2]:
                best = (fast, slow, inside, out)
    print(
        json.dumps(
            {
                "runs": runs,
                "split": {
                    "bestFast": best[0],
                    "bestSlow": best[1],
                    "inSample": best[2],
                    "outOfSample": best[3],
                    "medianOutOfSample": float(np.median(outside)),
                },
            }
        )
    )


if __name__ == "__main__":
    main()

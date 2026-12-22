'use client';

import {useDeferredValue, useMemo, useState, type ReactNode} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {
  attributePeeking,
  EXECUTIONS,
  LAB_DEFAULTS,
  LAB_LIMITS,
  runBacktest,
  scanParameters,
  splitSample,
  type Attribution,
  type BacktestResult,
  type Execution,
  type LabBar
} from '@/lib/backtest';
import {buildLedgerCsv, buildPythonScript} from '@/lib/labDownloads';
import CandlePanel from './CandlePanel';
import CostPanel, {type SweepRow} from './CostPanel';
import EquityChart, {type EquityLine} from './EquityChart';
import HeatMap from './HeatMap';
import LadderPanel from './LadderPanel';
import SplitPanel from './SplitPanel';
import {pct, signedPct} from './format';

/** The timing everything else is measured against. */
const HONEST: Execution = 'next-open';

const COLORS: Record<Execution, string> = {
  'next-open': '#d4875a',
  'next-close': '#64748b',
  'same-open': '#3a7d6c',
  'same-close': '#b83280'
};

function Section({title, note, fill, children}: {title: string; note?: string; fill?: boolean; children: ReactNode}) {
  return (
    <section className={`rounded-xl border border-navy/10 bg-white shadow-sm ${fill ? 'flex flex-col' : ''}`}>
      <div className="border-b border-navy/10 px-5 py-3">
        <h3 className="text-sm font-semibold text-navy">{title}</h3>
        {note && <p className="mt-1 text-xs leading-5 text-navy/60">{note}</p>}
      </div>
      <div className={`p-5 ${fill ? 'flex flex-1 flex-col' : ''}`}>{children}</div>
    </section>
  );
}

/** One moving-average strategy on real prices, measured under four execution timings. */
export default function BacktestLab({bars}: {bars: LabBar[]}) {
  const t = useTranslations('lab');
  const locale = useLocale();
  const [fast, setFast] = useState(LAB_DEFAULTS.fast);
  const [slow, setSlow] = useState(LAB_DEFAULTS.slow);
  const [costBps, setCostBps] = useState(LAB_DEFAULTS.costBps);
  const [execution, setExecution] = useState<Execution>(HONEST);
  const [overlay, setOverlay] = useState(false);
  const [day, setDay] = useState<number | null>(null);

  // the short average always stays shorter than the long one
  const pickFast = (value: number) => {
    setFast(value);
    if (value >= slow) setSlow(Math.min(value + 1, LAB_LIMITS.slowMax));
  };
  const pickSlow = (value: number) => {
    setSlow(value);
    if (value <= fast) setFast(Math.max(value - 1, LAB_LIMITS.fastMin));
  };
  const reset = () => {
    setFast(LAB_DEFAULTS.fast);
    setSlow(LAB_DEFAULTS.slow);
    setCostBps(LAB_DEFAULTS.costBps);
    setExecution(HONEST);
  };

  const runs = useMemo(() => {
    const result = {} as Record<Execution, BacktestResult>;
    for (const timing of EXECUTIONS) result[timing] = runBacktest(bars, {fast, slow, costBps, execution: timing});
    return result;
  }, [bars, fast, slow, costBps]);
  const current = runs[execution];
  const attributions = useMemo(() => {
    const result = {} as Record<Execution, Attribution>;
    for (const timing of EXECUTIONS) result[timing] = attributePeeking(runs[HONEST], runs[timing]);
    return result;
  }, [runs]);
  const sweep = useMemo<SweepRow[]>(
    () =>
      [...new Set([0, 10, 20, 50, costBps])]
        .sort((a, b) => a - b)
        .map((level) => {
          const {summary} = runBacktest(bars, {fast, slow, costBps: level, execution});
          return {level, totalReturn: summary.totalReturn, costPaid: summary.costPaid};
        }),
    [bars, fast, slow, costBps, execution]
  );

  // the two tables over every pair take about a tenth of a second each, so they follow the sliders a moment later
  const splitIndex = Math.floor(bars.length / 2);
  const deferredCost = useDeferredValue(costBps);
  const deferredExecution = useDeferredValue(execution);
  const scan = useMemo(
    () => scanParameters(bars, {costBps: deferredCost, execution: deferredExecution}),
    [bars, deferredCost, deferredExecution]
  );
  const split = useMemo(
    () => splitSample(bars, {costBps: deferredCost, execution: HONEST, splitIndex}),
    [bars, deferredCost, splitIndex]
  );
  const scanStats = useMemo(() => {
    const sorted = [...scan].sort((a, b) => a.totalReturn - b.totalReturn);
    const middle = sorted.length / 2;
    return {
      best: sorted[sorted.length - 1],
      worst: sorted[0],
      median: (sorted[middle - 1].totalReturn + sorted[middle].totalReturn) / 2,
      // every pair is compared with the buy and hold that starts on its own first possible day
      beatBenchmark: sorted.filter((entry) => entry.totalReturn > entry.benchmarkReturn).length / sorted.length
    };
  }, [scan]);

  const lines = useMemo<EquityLine[]>(() => {
    const result: EquityLine[] = [];
    if (overlay) {
      for (const timing of EXECUTIONS) {
        if (timing !== execution) {
          result.push({values: runs[timing].rows.map((row) => row.equity), color: COLORS[timing], width: 1.25, label: t(`timing_${timing}`)});
        }
      }
    }
    result.push({
      values: current.rows.map((row) => row.benchmark),
      color: 'rgba(26,35,48,0.45)',
      width: 1.5,
      dash: '6 4',
      label: t('benchmarkLine')
    });
    result.push({values: current.rows.map((row) => row.equity), color: COLORS[execution], width: 2.5, label: t(`timing_${execution}`)});
    return result;
  }, [overlay, execution, runs, current, t]);

  const download = (name: string, body: string, type: string, withBom: boolean) => {
    const url = URL.createObjectURL(new Blob([withBom ? '\ufeff' : '', body], {type}));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const onCsv = () =>
    download(
      'QFS-lab-ledger.csv',
      buildLedgerCsv(bars, runs, {
        date: t('colDate'),
        open: t('colOpen'),
        high: t('colHigh'),
        low: t('colLow'),
        close: t('colClose'),
        fast: t('colFast'),
        slow: t('colSlow'),
        signal: t('colSignal'),
        position: t('colPosition'),
        priceReturn: t('colPriceReturn'),
        cost: t('colFee'),
        equity: t('colEquity'),
        executions: {
          'next-open': t('timing_next-open'),
          'next-close': t('timing_next-close'),
          'same-open': t('timing_same-open'),
          'same-close': t('timing_same-close')
        }
      }),
      'text/csv;charset=utf-8',
      true
    );
  const onScript = () =>
    download('qfs_lab.py', buildPythonScript(bars, {fast, slow, costBps, execution}, locale === 'zh' ? 'zh' : 'en'), 'text/plain;charset=utf-8', false);

  const metrics: [string, string][] = [
    [t('totalReturn'), signedPct(current.summary.totalReturn)],
    [t('annualReturn'), signedPct(current.summary.annualReturn)],
    [t('maxDrawdown'), pct(current.summary.maxDrawdown)],
    [t('changes'), String(current.summary.changes)],
    [t('trips'), String(current.summary.trades.length)],
    [t('winRate'), pct(current.summary.winRate, 0)],
    [t('averageTrade'), signedPct(current.summary.averageTrade, 2)],
    [t('averageHoldingDays'), current.summary.averageHoldingDays.toFixed(1)],
    [t('costPaid'), pct(current.summary.costPaid)]
  ];
  const speed = [2, 5, 10, 15].map((days) => scan.find((entry) => entry.fast === days && entry.slow === days * 4));

  return (
    <div className="space-y-6">
      {/* the strategy and what can be changed */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('settingsTitle')}>
          <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {(
              [
                ['shortAverage', fast, LAB_LIMITS.fastMin, LAB_LIMITS.fastMax, pickFast],
                ['longAverage', slow, fast + 1, LAB_LIMITS.slowMax, pickSlow],
                ['feePerSide', costBps, 0, LAB_LIMITS.costMax, setCostBps]
              ] as const
            ).map(([labelKey, value, min, max, onChange]) => (
              <label key={labelKey} className="block">
                <span className="flex items-baseline justify-between text-sm">
                  <span className="text-navy/75">{t(labelKey)}</span>
                  <span className="font-mono font-medium tabular-nums text-navy">
                    {labelKey === 'feePerSide' ? t('bp', {n: value}) : t('days', {n: value})}
                  </span>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={1}
                  value={value}
                  onChange={(event) => onChange(Number(event.target.value))}
                  className="mt-2 w-full accent-accent"
                />
              </label>
            ))}
          </div>

          <p className="mt-5 text-sm font-medium text-navy">{t('timingTitle')}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
            {EXECUTIONS.map((timing) => (
              <label
                key={timing}
                className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${
                  execution === timing ? 'border-accent bg-accent-soft/40' : 'border-navy/15 hover:border-accent/60'
                }`}
              >
                <input
                  type="radio"
                  name="lab-execution"
                  value={timing}
                  checked={execution === timing}
                  onChange={() => setExecution(timing)}
                  className="mt-1 accent-accent"
                />
                <span>
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-navy">
                    {t(`timing_${timing}`)}
                    {timing === HONEST && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-800">{t('tagHonest')}</span>
                    )}
                    {timing === 'next-close' && (
                      <span className="rounded-full bg-navy/5 px-2 py-0.5 text-[11px] font-medium text-navy/60">{t('tagSimplified')}</span>
                    )}
                    {(timing === 'same-open' || timing === 'same-close') && (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">{t('tagPeek')}</span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-navy/60">{t(`timingDesc_${timing}`)}</span>
                </span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={reset}
            className="mt-4 rounded-full border border-navy/20 px-4 py-1.5 text-sm font-medium text-navy transition hover:border-accent hover:text-accent"
          >
            {t('reset')}
          </button>
        </Section>

        <Section title={t('strategyTitle')} fill>
          <ol className="space-y-3">
            {['ruleData', 'ruleSignal', 'rulePosition', 'ruleBenchmark'].map((key, i) => (
              <li key={key} className="flex gap-3 text-sm leading-6 text-navy/80">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy/5 text-xs font-semibold text-navy/70">
                  {i + 1}
                </span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-auto pt-4 text-xs leading-5 text-navy/55">{t('disclaimer')}</p>
        </Section>
      </div>

      {/* real candles with the crossings and the trades of the selected timing */}
      <Section title={t('candlesTitle')} note={t('candlesNote')}>
        <CandlePanel bars={bars} run={current} onSelect={setDay} />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-navy/65">
          <span>
            <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{backgroundColor: '#d4875a'}} />
            {t('shortAverage')}
          </span>
          <span>
            <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{backgroundColor: '#3a7d6c'}} />
            {t('longAverage')}
          </span>
          <span>▲ {t('goldenCross')}</span>
          <span>▼ {t('deathCross')}</span>
          <span>
            <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{backgroundColor: '#15803d'}} />
            {t('buy')}
          </span>
          <span>
            <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{backgroundColor: '#b91c1c'}} />
            {t('sell')}
          </span>
        </div>
        <div className="mt-4 rounded-lg bg-surface p-4">
          {day === null ? (
            <p className="text-sm text-navy/65">{t('dayHint')}</p>
          ) : (
            <div>
              <h4 className="text-sm font-semibold text-navy">{bars[day].date}</h4>
              <p className="mt-1 text-xs text-navy/60">
                {t('dayPrice', {open: bars[day].open, high: bars[day].high, low: bars[day].low, close: bars[day].close})}
                {current.rows[day].fast !== null && current.rows[day].slow !== null && (
                  <>
                    {' · '}
                    {t('dayAverages', {fast: current.rows[day].fast?.toFixed(2), slow: current.rows[day].slow?.toFixed(2)})}
                  </>
                )}
              </p>
              <table className="mt-2 w-full max-w-xl text-sm">
                <thead>
                  <tr className="border-b border-navy/10 text-left text-xs uppercase tracking-wide text-navy/50">
                    <th className="py-1.5 pr-4 font-semibold">{t('timingTitle')}</th>
                    <th className="px-3 py-1.5 font-semibold">{t('colPosition')}</th>
                    <th className="px-3 py-1.5 font-semibold">{t('colPriceReturn')}</th>
                    <th className="px-3 py-1.5 font-semibold">{t('colEquity')}</th>
                  </tr>
                </thead>
                <tbody>
                  {EXECUTIONS.map((timing) => {
                    const row = runs[timing].rows[day];
                    return (
                      <tr key={timing} className={timing === execution ? 'bg-accent-soft/60 font-medium text-navy' : 'text-navy/80'}>
                        <td className="py-1.5 pr-4">{t(`timing_${timing}`)}</td>
                        <td className="px-3 py-1.5">{row.position ? t('held') : t('cash')}</td>
                        <td className="px-3 py-1.5 font-mono tabular-nums">{signedPct(row.priceReturn, 2)}</td>
                        <td className="px-3 py-1.5 font-mono tabular-nums">{(row.equity * 100).toFixed(1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Section>

      {/* equity of the selected timing against buy and hold */}
      <Section title={t('equityTitle')}>
        <EquityChart dates={bars.map((bar) => bar.date)} lines={lines} startIndex={current.summary.startIndex} ariaLabel={t('equityAria')} />
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-navy/65">
          {lines.map((line) => (
            <span key={line.label} className="whitespace-nowrap">
              <span
                className="mr-1.5 inline-block h-0.5 w-5 align-middle"
                style={{backgroundColor: line.color, height: line.width}}
              />
              {line.label}
            </span>
          ))}
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-navy/75">
            <input type="checkbox" checked={overlay} onChange={(event) => setOverlay(event.target.checked)} className="accent-accent" />
            {t('overlay')}
          </label>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-9">
          {metrics.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-surface px-3 py-2">
              <p className="text-xs text-navy/55">{label}</p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-navy">{value}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('ladderTitle')} note={t('ladderNote')}>
        <LadderPanel runs={runs} current={execution} attributions={attributions} />
      </Section>

      <Section title={t('costTitle')}>
        <CostPanel summary={current.summary} costBps={costBps} sweep={sweep} />
      </Section>

      <Section title={t('parameterTitle')} note={t('parameterNote', {timing: t(`timing_${execution}`)})}>
        <HeatMap
          scan={scan}
          fast={fast}
          slow={slow}
          onPick={(nextFast, nextSlow) => {
            setFast(nextFast);
            setSlow(nextSlow);
          }}
          describe={(entry) => t('cell', {fast: entry.fast, slow: entry.slow, ret: signedPct(entry.totalReturn), changes: entry.changes})}
          shortLabel={t('shortFast')}
          longLabel={t('longSlow')}
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-navy/65">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-[2px] bg-navy/70" />
            {t('legendLow')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-[2px] bg-accent" />
            {t('legendHigh')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-[2px] outline outline-2 outline-navy" />
            {t('currentPair')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[11px] leading-none text-accent">★</span>
            {t('bestPair')}
          </span>
        </div>
        <p className="mt-3 text-sm leading-6 text-navy/75">
          {t('parameterSummary', {
            count: scan.length,
            median: pct(scanStats.median),
            bestFast: scanStats.best.fast,
            bestSlow: scanStats.best.slow,
            best: signedPct(scanStats.best.totalReturn),
            worstFast: scanStats.worst.fast,
            worstSlow: scanStats.worst.slow,
            worst: signedPct(scanStats.worst.totalReturn),
            share: pct(scanStats.beatBenchmark)
          })}
        </p>
        <h4 className="mt-5 text-sm font-semibold text-navy">{t('speedTitle')}</h4>
        <p className="mt-1 text-xs text-navy/55">{t('speedNote')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {speed.map(
            (entry) =>
              entry && (
                <button
                  key={entry.fast}
                  type="button"
                  onClick={() => {
                    setFast(entry.fast);
                    setSlow(entry.slow);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs transition hover:border-accent hover:text-accent ${
                    entry.fast === fast && entry.slow === slow ? 'border-accent bg-accent-soft/60 text-navy' : 'border-navy/15 text-navy/75'
                  }`}
                >
                  {t('speedItem', {fast: entry.fast, slow: entry.slow, ret: signedPct(entry.totalReturn), changes: entry.changes})}
                </button>
              )
          )}
        </div>
        <p className="mt-3 text-sm leading-6 text-navy/75">{t('speedExplain')}</p>
      </Section>

      <Section title={t('splitTitle')}>
        <SplitPanel split={split} splitDate={bars[splitIndex].date} />
      </Section>

      <Section title={t('downloadTitle')} note={t('downloadNote')}>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onCsv}
            className="rounded-full bg-navy px-5 py-2 text-sm font-medium text-white transition hover:bg-navy/90"
          >
            {t('csvButton')}
          </button>
          <button
            type="button"
            onClick={onScript}
            className="rounded-full border border-navy/20 px-5 py-2 text-sm font-medium text-navy transition hover:border-accent hover:text-accent"
          >
            {t('pyButton')}
          </button>
        </div>
      </Section>
    </div>
  );
}

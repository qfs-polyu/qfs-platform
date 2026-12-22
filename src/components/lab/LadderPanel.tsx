'use client';

import {useTranslations} from 'next-intl';
import {EXECUTIONS, type Attribution, type BacktestResult, type Execution} from '@/lib/backtest';
import {pct, signedPct} from './format';

const TAG: Record<Execution, string> = {
  'next-open': 'tagHonest',
  'next-close': 'tagSimplified',
  'same-open': 'tagPeek',
  'same-close': 'tagPeek'
};

type Metric = [key: string, format: (summary: BacktestResult['summary']) => string];

const METRICS: Metric[] = [
  ['totalReturn', (summary) => signedPct(summary.totalReturn)],
  ['annualReturn', (summary) => signedPct(summary.annualReturn)],
  ['maxDrawdown', (summary) => pct(summary.maxDrawdown)],
  ['changes', (summary) => String(summary.changes)],
  ['trips', (summary) => String(summary.trades.length)],
  ['winRate', (summary) => pct(summary.winRate, 0)],
  ['averageTrade', (summary) => signedPct(summary.averageTrade, 2)],
  ['averageHoldingDays', (summary) => summary.averageHoldingDays.toFixed(1)],
  ['costPaid', (summary) => pct(summary.costPaid)]
];

const share = (part: number, gap: number): string => {
  if (Math.abs(gap) < 1e-12) return '—';
  const percent = Math.round((part / gap) * 100);
  return `${percent < 0 ? '−' : ''}${Math.abs(percent)}%`;
};

/** The four timings in one table, then where each advantage over the honest one comes from. */
export default function LadderPanel({
  runs,
  current,
  attributions
}: {
  runs: Record<Execution, BacktestResult>;
  current: Execution;
  attributions: Record<Execution, Attribution>;
}) {
  const t = useTranslations('lab');
  const crossing = attributions['same-close'];
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-navy/10 text-left text-xs">
              <th className="py-2 pr-4 font-semibold uppercase tracking-wide text-navy/50"></th>
              {EXECUTIONS.map((execution) => (
                <th
                  key={execution}
                  className={`px-3 py-2 font-semibold ${execution === current ? 'rounded-t-lg bg-accent-soft/60' : ''}`}
                >
                  <span className="block text-sm text-navy">{t(`timing_${execution}`)}</span>
                  <span
                    className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      TAG[execution] === 'tagHonest'
                        ? 'bg-green-100 text-green-800'
                        : TAG[execution] === 'tagSimplified'
                          ? 'bg-navy/5 text-navy/60'
                          : 'bg-accent-soft text-accent'
                    }`}
                  >
                    {t(TAG[execution])}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRICS.map(([key, format]) => (
              <tr key={key} className="border-b border-navy/5">
                <td className="py-2 pr-4 text-navy/70">{t(key)}</td>
                {EXECUTIONS.map((execution) => (
                  <td
                    key={execution}
                    className={`px-3 py-2 font-mono tabular-nums ${
                      execution === current ? 'bg-accent-soft/60 font-semibold text-navy' : 'text-navy/80'
                    }`}
                  >
                    {format(runs[execution].summary)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {EXECUTIONS.slice(1).map((execution) => {
          const attribution = attributions[execution];
          const same = Math.abs(attribution.gap) < 1e-12;
          return (
            <div key={execution} className="rounded-lg border border-navy/10 p-4">
              <h4 className="text-sm font-semibold text-navy">{t(`timing_${execution}`)}</h4>
              <p className="mt-1 text-sm font-medium text-navy/85">
                {same
                  ? t('attributionEqual')
                  : t(attribution.gap >= 0 ? 'gapUp' : 'gapDown', {gap: pct(Math.abs(Math.exp(attribution.gap) - 1))})}
              </p>
              {!same && (
                <p className="mt-2 text-sm leading-6 text-navy/70">
                  {t('attributionLine', {
                    crossShare: share(attribution.onCrossDays, attribution.gap),
                    crossCount: attribution.golden + attribution.death,
                    nextShare: share(attribution.onNextDays, attribution.gap),
                    otherCount: attribution.otherDays
                  })}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-surface p-4">
          <h4 className="text-sm font-semibold text-navy">{t('crossTitle')}</h4>
          <p className="mt-1 text-sm leading-6 text-navy/75">
            {t('crossDayLine', {
              golden: signedPct(crossing.goldenMove),
              death: signedPct(crossing.deathMove),
              all: signedPct(crossing.allMove)
            })}
          </p>
          <p className="mt-2 text-xs leading-5 text-navy/55">
            {t('intradayLine', {
              golden: signedPct(crossing.goldenIntraday),
              death: signedPct(crossing.deathIntraday)
            })}
          </p>
        </div>
        <div className="rounded-lg bg-surface p-4">
          <h4 className="text-sm font-semibold text-navy">{t('whyTitle')}</h4>
          <p className="mt-1 text-sm leading-6 text-navy/75">{t('whyText')}</p>
        </div>
      </div>
    </div>
  );
}

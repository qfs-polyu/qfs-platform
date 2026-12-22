'use client';

import {useTranslations} from 'next-intl';
import type {SplitResult} from '@/lib/backtest';
import {signedPct} from './format';

const tone = (value: number): string => (value > 0 ? 'text-green-800' : 'text-red-700');

/** The best pair of the first half, and what it did on the second half. */
export default function SplitPanel({split, splitDate}: {split: SplitResult; splitDate: string}) {
  const t = useTranslations('lab');
  const rows = [
    {label: t('rowBest', {fast: split.best.fast, slow: split.best.slow}), first: split.best.inSample, second: split.best.outOfSample, highlight: true},
    {label: t('rowFixed'), first: split.fixed.inSample, second: split.fixed.outOfSample, highlight: false},
    {label: t('rowMedian', {count: 1276}), first: null, second: split.medianOutOfSample, highlight: false},
    {label: t('rowBenchmark'), first: split.benchmark.inSample, second: split.benchmark.outOfSample, highlight: false}
  ];
  return (
    <div>
      <p className="text-sm leading-6 text-navy/75">{t('splitNote', {date: splitDate})}</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-navy/10 text-left text-xs uppercase tracking-wide text-navy/50">
              <th className="py-2 pr-4 font-semibold"></th>
              <th className="px-3 py-2 text-center font-semibold">{t('colFirstHalf')}</th>
              <th className="px-3 py-2 text-center font-semibold">{t('colSecondHalf')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.label}
                className={`border-b border-navy/5 ${row.highlight ? 'bg-accent-soft/60 font-semibold text-navy' : 'text-navy/80'}`}
              >
                <td className="py-2 pr-4">{row.label}</td>
                <td className={`px-3 py-2 text-center font-mono tabular-nums ${row.first === null ? 'text-navy/40' : tone(row.first)}`}>
                  {row.first === null ? '—' : signedPct(row.first)}
                </td>
                <td className={`px-3 py-2 text-center font-mono tabular-nums ${tone(row.second)}`}>{signedPct(row.second)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm leading-6 text-navy/75">
        {split.best.outOfSample > 0 ? t('splitConclusionUp') : t('splitConclusionDown')}
      </p>
    </div>
  );
}

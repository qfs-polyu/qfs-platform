'use client';

import {useLocale, useTranslations} from 'next-intl';
import type {BacktestResult} from '@/lib/backtest';
import {pct, signedPct} from './format';

export type SweepRow = {level: number; totalReturn: number; costPaid: number};

/** Gross return, the fees paid and what is left, with the same averages at other fees. */
export default function CostPanel({
  summary,
  costBps,
  sweep
}: {
  summary: BacktestResult['summary'];
  costBps: number;
  sweep: SweepRow[];
}) {
  const t = useTranslations('lab');
  const locale = useLocale();
  const ceiling = Math.max(Math.abs(summary.grossReturn), Math.abs(summary.totalReturn)) * 1.15;
  const rows = [
    {label: t('grossReturn'), value: summary.grossReturn, color: 'bg-navy/80'},
    {label: t('feesPaid'), value: -summary.costPaid, color: 'bg-accent'},
    {label: t('netReturn'), value: summary.totalReturn, color: 'bg-navy/25'}
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-navy/75">{row.label}</span>
                <span className="font-mono font-medium tabular-nums text-navy">{signedPct(row.value)}</span>
              </div>
              <div className="mt-1 h-3 rounded-full bg-navy/5">
                <div
                  className={`h-3 rounded-full ${row.color}`}
                  style={{width: `${(Math.abs(row.value) / ceiling) * 100}%`}}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs leading-5 text-navy/55">{t('feesNote')}</p>
        <p className="mt-3 text-sm leading-6 text-navy/75">
          {t('costLine', {
            changes: summary.changes,
            fee: t('bp', {n: costBps}),
            hkd: Number((summary.costPaidOnCapital * 100000).toFixed(0)).toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US')
          })}
        </p>
      </div>
      <div>
        <h4 className="text-sm font-semibold text-navy">{t('costSweepTitle')}</h4>
        <p className="mt-1 text-xs text-navy/55">{t('costSweepNote')}</p>
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="border-b border-navy/10 text-left text-xs uppercase tracking-wide text-navy/50">
              <th className="py-2 pr-4 font-semibold">{t('feePerSide')}</th>
              <th className="py-2 pr-4 font-semibold">{t('costPaid')}</th>
              <th className="py-2 font-semibold">{t('netReturn')}</th>
            </tr>
          </thead>
          <tbody>
            {sweep.map((row) => (
              <tr
                key={row.level}
                className={`border-b border-navy/5 ${row.level === costBps ? 'bg-accent-soft/60 font-semibold text-navy' : 'text-navy/80'}`}
              >
                <td className="py-2 pr-4 font-mono tabular-nums">{t('bp', {n: row.level})}</td>
                <td className="py-2 pr-4 font-mono tabular-nums">{pct(row.costPaid)}</td>
                <td className="py-2 font-mono tabular-nums">{signedPct(row.totalReturn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

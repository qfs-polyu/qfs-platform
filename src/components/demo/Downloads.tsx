'use client';

import {useLocale, useTranslations} from 'next-intl';
import {LAB_DEFAULTS, type BacktestResult, type Execution, type LabBar} from '@/lib/backtest';
import {buildLedgerCsv, buildPythonScript} from '@/lib/labDownloads';

const save = (name: string, body: string, type: string, withBom: boolean) => {
  const url = URL.createObjectURL(new Blob([withBom ? '\ufeff' : '', body], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

/**
 * The two downloads of the lab, so that nobody has to take the page on trust:
 * the day-by-day ledger of the four timings, and a script that recomputes the
 * chapter's numbers (the honest timing at the default settings) with the Python
 * standard library alone.
 */
export default function Downloads({
  bars,
  runs,
  className
}: {
  bars: LabBar[];
  runs: Record<Execution, BacktestResult>;
  className?: string;
}) {
  const t = useTranslations('lab');
  const locale = useLocale();
  const language = locale === 'zh' ? 'zh' : 'en';
  const onCsv = () =>
    save(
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
    save(
      'qfs_lab.py',
      buildPythonScript(bars, {...LAB_DEFAULTS, execution: 'next-open'}, language),
      'text/plain;charset=utf-8',
      false
    );

  return (
    <div className={`flex flex-wrap gap-2${className ? ` ${className}` : ''}`}>
      <button type="button" onClick={onCsv} className="st-btn st-btn-sm">
        {t('csvButton')}
      </button>
      <button type="button" onClick={onScript} className="st-btn st-btn-sm">
        {t('pyButton')}
      </button>
    </div>
  );
}

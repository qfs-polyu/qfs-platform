'use client';

import {useMemo, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {LAB_DEFAULTS, LAB_LIMITS, runBacktest} from '@/lib/backtest';
import FeeBars from '../FeeBars';
import {rise, Stage} from '../parts';
import {useGlide} from '../motion';
import type {SceneProps} from './types';

/** What the fees add up to, with the fee in the learner's hand. */
export default function CostScene({active, reduced, bars}: SceneProps) {
  const t = useTranslations('demo');
  const tl = useTranslations('lab');
  const locale = useLocale();
  const [fee, setFee] = useState(LAB_DEFAULTS.costBps);
  const {summary} = useMemo(() => runBacktest(bars, {...LAB_DEFAULTS, execution: 'next-open', costBps: fee}), [bars, fee]);
  // the fees in Hong Kong dollars glide with the bars: each fee on the money held at that moment
  const hkd = useGlide(Math.round(summary.costPaidOnCapital * 100000), 800);

  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <h2 className="st-rise st-h">{t('cost.heading')}</h2>
          <p className="st-rise st-p mt-4" style={rise(1)}>
            {t('cost.body')}
          </p>
          <label className="st-rise mt-6 block" style={rise(2)}>
            <span className="flex items-baseline justify-between text-sm font-bold">
              <span>{t('cost.fee')}</span>
              <span className="st-number-sm tabular-nums st-accent-text">{tl('bp', {n: fee})}</span>
            </span>
            <input
              type="range"
              className="st-range mt-1 w-full"
              min={0}
              max={LAB_LIMITS.costMax}
              value={fee}
              onChange={(event) => setFee(Number(event.target.value))}
            />
          </label>
          <p className="st-rise st-note mt-3 st-muted" style={rise(3)}>
            {t('cost.changes', {n: summary.changes})}
          </p>
        </div>
      </div>
      <Stage active={active}>
        <FeeBars summary={summary} active={active} reduced={reduced} />
        <p className="mt-2 text-center text-lg font-bold tabular-nums">
          {t('cost.hkd', {amount: Math.round(hkd).toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US')})}
        </p>
      </Stage>
    </>
  );
}

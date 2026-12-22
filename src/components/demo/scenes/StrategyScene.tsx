'use client';

import {useTranslations} from 'next-intl';
import CandleReplay from '../CandleReplay';
import {rise, Stage} from '../parts';
import type {SceneProps} from './types';

/** The strategy, on the real prices. */
export default function StrategyScene({active, bars, runs}: SceneProps) {
  const t = useTranslations('demo');
  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <h2 className="st-rise st-h">{t('strategy.heading')}</h2>
          <p className="st-rise st-p mt-4" style={rise(1)}>
            {t('strategy.body')}
          </p>
          <p className="st-rise st-p mt-3 st-muted" style={rise(2)}>
            {t('strategy.note')}
          </p>
        </div>
      </div>
      <Stage active={active}>
        <CandleReplay bars={bars} run={runs['next-open']} active={active} />
      </Stage>
    </>
  );
}

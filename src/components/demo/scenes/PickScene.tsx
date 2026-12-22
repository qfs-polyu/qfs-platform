'use client';

import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {LAB_DEFAULTS, type SplitEntry} from '@/lib/backtest';
import {signedPct} from '@/components/lab/format';
import PairMap from '../PairMap';
import {rise, Stage} from '../parts';
import type {SceneProps} from './types';

/** Choosing a pair on the first half of the history, then meeting the second half. */
export default function PickScene({active, reduced, split}: SceneProps) {
  const t = useTranslations('demo');
  const [selected, setSelected] = useState<SplitEntry | null>(null);
  // the first time the scene appears, it shows the winner of the first half by itself
  const opened = useRef(false);

  useEffect(() => {
    if (!active || !split || opened.current) return;
    opened.current = true;
    const timer = window.setTimeout(() => setSelected(split.best), 700);
    return () => window.clearTimeout(timer);
  }, [active, split]);

  const pickAtRandom = () => {
    if (!split) return;
    const entry = split.table[Math.floor(Math.random() * split.table.length)];
    if (entry) setSelected(entry);
  };
  const isDefault = selected?.fast === LAB_DEFAULTS.fast && selected?.slow === LAB_DEFAULTS.slow;
  const isBest = selected !== null && split !== null && selected.fast === split.best.fast && selected.slow === split.best.slow;

  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <h2 className="st-rise st-h">{t('pick.heading')}</h2>
          <p className="st-rise st-p mt-4" style={rise(1)}>
            {t('pick.body')}
          </p>
          <div className="st-rise mt-5 grid gap-2" style={rise(2)}>
            <button type="button" onClick={() => split && setSelected(split.best)} className={`st-btn justify-start ${isBest ? 'is-on' : ''}`}>
              {t('pick.best')}
            </button>
            <button type="button" onClick={() => split && setSelected(split.fixed)} className={`st-btn justify-start ${isDefault ? 'is-on' : ''}`}>
              {t('pick.fixed')}
            </button>
            <button type="button" onClick={pickAtRandom} className="st-btn justify-start">
              {t('pick.random')}
            </button>
          </div>
        </div>
      </div>
      <Stage active={active}>
        {split && (
          <PairMap table={split.table} best={split.best} selected={selected} onPick={setSelected} active={active} reduced={reduced}>
            {selected && (
              <div className="st-rise-in" key={`${selected.fast}/${selected.slow}`}>
                <p>
                  <span className="font-bold">{t('pick.pair', {fast: selected.fast, slow: selected.slow})}</span>
                  <span className="st-muted"> · </span>
                  {t('pick.afterLine', {first: signedPct(selected.inSample), second: signedPct(selected.outOfSample)})}
                </p>
                {isBest && <p className="st-callout mt-2">{t('pick.bestLine')}</p>}
              </div>
            )}
          </PairMap>
        )}
      </Stage>
    </>
  );
}

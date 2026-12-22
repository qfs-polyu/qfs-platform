'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import type {Execution} from '@/lib/backtest';
import GapStrip from '../GapStrip';
import {rise, Stage} from '../parts';
import type {SceneProps} from './types';

const PEERS: [Execution, 'gap.hidden' | 'gap.obvious'][] = [
  ['same-open', 'gap.hidden'],
  ['same-close', 'gap.obvious']
];

/** Which days pay for a peek: only the crossings and the days right after them. */
export default function GapScene({active, reduced, bars, runs}: SceneProps) {
  const t = useTranslations('demo');
  const [peek, setPeek] = useState<Execution>('same-close');
  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <h2 className="st-rise st-h">{t('gap.heading')}</h2>
          <p className="st-rise st-p mt-4" style={rise(1)}>
            {t('gap.body')}
          </p>
          <div className="st-rise mt-5 grid gap-2" style={rise(2)}>
            {PEERS.map(([execution, label]) => (
              <button
                key={execution}
                type="button"
                onClick={() => setPeek(execution)}
                className={`st-btn justify-start ${peek === execution ? 'is-on' : ''}`}
                aria-pressed={peek === execution}
              >
                {t(label)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Stage active={active}>
        <GapStrip key={peek} bars={bars} honest={runs['next-open']} peek={runs[peek]} active={active} reduced={reduced} />
      </Stage>
    </>
  );
}

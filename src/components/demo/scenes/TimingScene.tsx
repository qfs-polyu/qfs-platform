'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {attributePeeking, EXECUTIONS, type Execution} from '@/lib/backtest';
import {signedPct} from '@/components/lab/format';
import EquityMorph from '../EquityMorph';
import {rise, Stage} from '../parts';
import {useGlide} from '../motion';
import {palette, type Tone} from '../theme';
import type {SceneProps} from './types';

const INK = palette.ink;
/** each timing in its own colour, with the darker shade that reads as text */
const TONE: Record<Execution, Tone> = {
  'next-open': palette.timing.honest,
  'next-close': palette.timing.simplified,
  'same-open': palette.timing.peek,
  'same-close': palette.timing.peek
};
const TAG: Record<Execution, 'timing.tagHonest' | 'timing.tagSimplified' | 'timing.tagPeek'> = {
  'next-open': 'timing.tagHonest',
  'next-close': 'timing.tagSimplified',
  'same-open': 'timing.tagPeek',
  'same-close': 'timing.tagPeek'
};
const KEYS = ['A', 'B', 'C'] as const;

/** Guess first, then watch the honest curve glide into the peeking one. */
export default function TimingScene({active, reduced, runs}: SceneProps) {
  const t = useTranslations('demo');
  const tl = useTranslations('lab');
  const [guess, setGuess] = useState<number | null>(null);
  const [timing, setTiming] = useState<Execution>('next-open');

  const honest = runs['next-open'];
  const obvious = runs['same-close'];
  const shown = useGlide(runs[timing].summary.totalReturn, 1100);
  // how much the chosen timing earns on top of the honest one
  const gap = Math.exp(attributePeeking(honest, runs[timing]).gap) - 1;
  const magnitude = `${(Math.abs(gap) * 100).toFixed(1)}%`;
  const line =
    timing === 'next-open'
      ? t('timing.honestLine')
      : gap >= 0
        ? t('timing.gapUp', {gap: magnitude})
        : t('timing.gapDown', {gap: magnitude});

  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <h2 className="st-rise st-h">{t('timing.heading')}</h2>
          <p className="st-rise st-note mt-4" style={rise(1)}>
            {t('timing.body')}
          </p>
          <p className="st-rise st-note mt-4 font-bold" style={rise(2)}>
            {t('timing.question')}
          </p>
          <div className="st-rise mt-3 grid gap-2" style={rise(3)}>
            {KEYS.map((key, index) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setGuess(index);
                  setTiming('same-close');
                }}
                className={`st-btn justify-start ${guess === index ? 'is-on' : ''}`}
                aria-pressed={guess === index}
              >
                {t(`timing.option${key}`)}
              </button>
            ))}
          </div>
          {guess === null ? (
            <p className="st-rise st-note mt-3 st-muted" style={rise(4)}>
              {t('timing.notGuessed')}
            </p>
          ) : (
            <div className="st-rise-in mt-4 space-y-2.5">
              <p className="st-p font-bold">{t(`timing.reply${KEYS[guess]}`)}</p>
              <p className="st-p">{t('timing.truth', {
                  honest: signedPct(honest.summary.totalReturn),
                  peek: signedPct(obvious.summary.totalReturn),
                  gap: signedPct(Math.exp(attributePeeking(honest, obvious).gap) - 1)
                })}
              </p>
              <p className="st-note font-bold st-muted">{t('timing.switchTitle')}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {EXECUTIONS.map((execution) => (
                  <button
                    key={execution}
                    type="button"
                    onClick={() => setTiming(execution)}
                    className={`st-btn flex-col items-start gap-0 px-3 py-1.5 ${timing === execution ? 'is-on' : ''}`}
                    aria-pressed={timing === execution}
                  >
                    <span className="text-left">{tl(`timing_${execution}`)}</span>
                    <span className="text-left text-xs font-normal opacity-80">
                      {t(TAG[execution])} · {signedPct(runs[execution].summary.totalReturn)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <Stage active={active}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] st-muted">{t('timing.total')}</p>
            <p className="st-number font-bold" style={{color: shown < 0 ? palette.number.negative : palette.number.positive}}>
              {signedPct(shown)}
            </p>
          </div>
          <span className="st-pill text-sm font-bold" style={{background: TONE[timing].line, color: TONE[timing].on}}>
            {t(TAG[timing])}
          </span>
        </div>
        <EquityMorph runs={runs} timing={timing} color={TONE[timing].line} active={active} reduced={reduced} />
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm st-muted">
          <span className="inline-flex items-center gap-2">
            <span className="st-swatch" style={{background: TONE[timing].line}} />
            {tl(`timing_${timing}`)}
          </span>
          {timing !== 'next-open' && (
            <span className="inline-flex items-center gap-2">
              <span className="st-swatch st-swatch-dash" style={{color: palette.timing.honest.line}} />
              {t('timing.legendHonest')}
            </span>
          )}
          <span className="inline-flex items-center gap-2">
            <span className="st-swatch st-swatch-dash" style={{color: INK}} />
            {t('timing.legendBenchmark')}
          </span>
        </div>
        <p key={timing} className="st-rise-in mt-3 text-base font-bold" style={{color: TONE[timing].text}}>
          {line}
        </p>
      </Stage>
    </>
  );
}

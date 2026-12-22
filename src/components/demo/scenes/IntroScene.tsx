'use client';

import {useTranslations} from 'next-intl';
import {rise} from '../parts';
import {palette} from '../theme';
import type {SceneProps} from './types';

const CARDS = ['strategy', 'timing', 'gap', 'cost', 'pick'] as const;
const CHAPTERS = palette.chapters;

/** The opening screen: what the chapter is about, and cards that jump to each scene. */
export default function IntroScene({active, onJump}: SceneProps) {
  const t = useTranslations('demo');
  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <p className="st-rise text-sm font-bold uppercase tracking-[0.22em] st-accent-text">{t('intro.tag')}</p>
          <h1 className="st-rise st-title mt-4 font-bold tracking-tight" style={rise(1)}>
            {t('intro.title')}
          </h1>
          <p className="st-rise st-lead mt-6 font-light" style={rise(2)}>
            {t('intro.body')}
          </p>
          <button type="button" onClick={() => onJump(1)} className="st-btn st-btn-primary st-rise mt-8" style={rise(3)}>
            {t('start')} <span className="st-bounce" aria-hidden="true">▾</span>
          </button>
        </div>
      </div>
      <div className={`st-viz ${active ? 'is-active' : ''}`}>
        <div className="w-full max-w-[520px]">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] st-muted">{t('cardsTitle')}</p>
          <div className="space-y-3">
            {CARDS.map((id, i) => (
              <button key={id} type="button" onClick={() => onJump(i + 1)} className="st-card flex w-full items-center gap-4" style={rise(i)}>
                <span className="w-9 shrink-0 text-lg font-bold tabular-nums" style={{color: CHAPTERS[i + 1].accent}}>
                  {`0${i + 1}`}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold text-[var(--st-ink)]">{t(`cards.${id}`)}</span>
                  <span className="block text-sm text-[var(--st-muted)]">{t(`cardBodies.${id}`)}</span>
                </span>
                <span className="st-card-chip" style={{background: CHAPTERS[i + 1].accent}} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

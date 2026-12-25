'use client';

import type {ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import {formatPercent} from '@/lib/story-format';
import type {TapeState} from './hubEngine';

/**
 * The ten-second tape challenge: the first hundred real closing prices of
 * 0700.HK are drawn, the next sixty are hidden under fog. The reader calls
 * the next move, then the fog lifts and the streak is settled.
 */
export default function TapeChallenge({
  tape,
  best,
  range,
  count,
  onCall,
  onNext,
  renderSecret
}: {
  tape: TapeState;
  best: number;
  range: string;
  count: number;
  onCall: (dir: 1 | -1) => void;
  onNext: () => void;
  renderSecret: (k: number, slotClass: string) => ReactNode;
}) {
  const t = useTranslations('hub');
  const o = tape.outcome;
  const result = !o
    ? ''
    : o.timeout
      ? t('tapeTimeout', {p: formatPercent(o.p)})
      : o.win === null
        ? t('tapeFlat')
        : o.win
          ? t('tapeWin', {p: formatPercent(o.p)})
          : t('tapeLose', {p: formatPercent(o.p)});

  return (
    <div className="paper-card duo-card lift tape-card" id="tapeCard">
      <i className="gold-rim" aria-hidden="true" />
      <h2>
        <span>{t('tapeTitle')}</span> <span className="soon">{t('tapeTag')}</span>
      </h2>
      <p>{t('tapeDesc')}</p>
      <svg id="tapeSvg" role="img" aria-label={t('tapeAria')}>
        <defs>
          <pattern id="fogHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="rgba(245,239,230,0.035)" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(245,239,230,0.11)" strokeWidth="2" />
          </pattern>
        </defs>
        <g id="tapeGrid" />
        <line id="tapeDiv" className="tdiv" y1="6" y2="106" />
        <path id="tapeKnown" />
        <path id="tapeFuture" />
        <circle id="tapeAnchor" r="3.5" />
        <circle id="tapeEnd" r="4" />
        <g id="tapeFog" />
      </svg>
      <div id="tapeTimer" className={tape.started && !tape.done ? undefined : 'idle'} aria-hidden="true">
        <i />
      </div>
      <div className="tape-btns">
        <button type="button" className="btn sm" id="tapeLong" onClick={() => onCall(1)}>
          <span>{t('tapeLong')}</span> <kbd>L</kbd>
        </button>
        <button type="button" className="btn sm short" id="tapeShort" onClick={() => onCall(-1)}>
          <span>{t('tapeShort')}</span> <kbd>S</kbd>
        </button>
        <button type="button" className="btn btn-ghost sm" id="tapeNext" hidden={!tape.done} onClick={onNext}>
          {t('tapeNext')}
        </button>
      </div>
      <p id="tapeResult" aria-live="polite">
        {result}
      </p>
      <p className="tiny" id="tapeReady">
        {tape.started ? (
          ''
        ) : (
          <>
            <span className="only-desk">{t('tapeReady')}</span>
            <span className="only-touch">{t('tapeReadyTouch')}</span>
          </>
        )}
      </p>
      <div className="tape-meta">
        <span id="tapeStats">
          {t('tapeStreak')} {tape.streak} · {t('tapeBest')} {Math.max(best, tape.best)}
        </span>
        <span id="tapeSource">{t('tapeSource', {range, n: count})}</span>
      </div>
      <p className="tiny">{t('tapeFoot')}</p>
      {renderSecret(4, 'tape')}
    </div>
  );
}

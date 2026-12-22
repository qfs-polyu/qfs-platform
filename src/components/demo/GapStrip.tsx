'use client';

import {useEffect, useMemo, useRef, useState, type MouseEvent} from 'react';
import {useTranslations} from 'next-intl';
import {attributePeeking, type BacktestResult, type LabBar} from '@/lib/backtest';
import {signedPct} from '@/components/lab/format';
import {tween} from './motion';
import {palette, withAlpha} from './theme';

const INK = palette.ink;
/** a crossing day and the day after it, which carry the whole gap */
const CROSSING = palette.gap.crossing;
const AFTER = palette.gap.after;

const W = 680;
const H = 400;
const PAD = {top: 30, right: 16, bottom: 34, left: 46};
const BASE = 222; // the zero line, with more room above it than below
const RISE = 150; // the height of the largest daily gap
/** the width of a day's bar and of the dot on its end, in pixels of the screen whatever the chart's size */
const STEM = 2.25;
const DOT = 2.7;

/** Every day's share of the gap between a peeking timing and the honest one. */
export default function GapStrip({
  bars,
  honest,
  peek,
  active,
  reduced
}: {
  bars: LabBar[];
  honest: BacktestResult;
  peek: BacktestResult;
  active: boolean;
  reduced: boolean;
}) {
  const t = useTranslations('demo');
  const group = useRef<SVGGElement | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const start = honest.summary.startIndex;
  const count = bars.length - start;
  const step = (W - PAD.left - PAD.right) / count;
  const x = (i: number) => PAD.left + (i - start + 0.5) * step;

  // the gap of each day in log returns, and its kind: a crossing, the day after a crossing, or any other day
  const days = useMemo(() => {
    const rows = honest.rows;
    const kinds: (0 | 1 | 2)[] = [];
    const gaps: number[] = [];
    for (let i = start; i < rows.length; i++) {
      const crossing = rows[i].signal !== rows[i - 1].signal;
      const after = !crossing && i > start && rows[i - 1].signal !== rows[i - 2].signal;
      kinds.push(crossing ? 0 : after ? 1 : 2);
      gaps.push(Math.log(1 + peek.rows[i].dailyReturn) - Math.log(1 + rows[i].dailyReturn));
    }
    return {kinds, gaps, largest: Math.max(...gaps.map(Math.abs), 1e-9)};
  }, [honest, peek, start]);

  // the faint marks of all the ordinary days, which add nothing
  const baseline = days.kinds.reduce((d, kind, k) => (kind === 2 ? `${d}M${x(k + start).toFixed(2)} -1.5v3` : d), '');

  const attribution = attributePeeking(honest, peek);
  const height = (k: number) => (days.gaps[k] / days.largest) * RISE;

  // the bars grow out of the baseline whenever the scene appears or the timing changes
  useEffect(() => {
    const element = group.current;
    if (!element || !active) return;
    const marks = Array.from(element.querySelectorAll<SVGGElement>('g[data-height]')).map((mark) => ({
      line: mark.querySelector('line'),
      dot: mark.querySelector('circle'),
      height: Number(mark.dataset.height)
    }));
    const place = (scale: number) => {
      for (const {line, dot, height: full} of marks) {
        const end = -full * scale;
        line?.setAttribute('y2', String(end));
        dot?.setAttribute('cy', String(end));
      }
    };
    place(0);
    if (reduced) {
      place(1);
      return;
    }
    return tween(900, (progress) => place(progress));
  }, [days, active, reduced]);

  const onMove = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const across = ((event.clientX - box.left) / box.width) * W - PAD.left;
    const k = Math.floor(across / step);
    setHover(k < 0 || k >= count ? null : start + k);
  };

  const share = (part: number) => {
    if (Math.abs(attribution.gap) < 1e-12) return '—';
    const percent = Math.round((part / attribution.gap) * 100);
    return `${percent < 0 ? '−' : ''}${Math.abs(percent)}%`;
  };
  const kindLabel = (i: number) => [t('gap.tipCross'), t('gap.tipNext'), t('gap.tipOther')][days.kinds[i - start]];
  const colours = [CROSSING.line, AFTER.line];

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <span className="st-pill" style={{background: withAlpha(CROSSING.line, 0.2)}}>
          <span className="st-swatch" style={{background: CROSSING.line}} />
          {t('gap.crossDays')} <b className="tabular-nums">{share(attribution.onCrossDays)}</b>
        </span>
        <span className="st-pill" style={{background: withAlpha(AFTER.line, 0.28)}}>
          <span className="st-swatch" style={{background: AFTER.line}} />
          {t('gap.nextDays')} <b className="tabular-nums">{share(attribution.onNextDays)}</b>
        </span>
        <span className="st-pill">
          <span className="st-swatch" style={{background: withAlpha(palette.ink, 0.3)}} />
          {t('gap.otherDays', {n: attribution.otherDays})} <b className="tabular-nums">0%</b>
        </span>
      </div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          role="img"
          aria-label={t('gap.chart')}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {[BASE - RISE, BASE, BASE + RISE].map((at) => (
            <g key={at}>
              <line x1={PAD.left} x2={W - PAD.right} y1={at} y2={at} stroke={INK} strokeOpacity={at === BASE ? 0.5 : 0.1} />
              <text x={PAD.left - 8} y={at} textAnchor="end" dominantBaseline="middle" fontSize={11} fill={INK} fillOpacity={0.5}>
                {at === BASE ? '0' : `${at < BASE ? '+' : '−'}${((Math.exp(days.largest) - 1) * 100).toFixed(1)}%`}
              </text>
            </g>
          ))}
          <path d={baseline} stroke={INK} strokeOpacity={0.18} strokeWidth={1} />
          <g ref={group} transform={`translate(0 ${BASE})`}>
            {days.kinds.map((kind, k) =>
              kind === 2 ? null : (
                <g key={k} data-height={height(k)}>
                  {/* a stem of a fixed width on the screen, with a dot on its end: visible even when the day's share is tiny */}
                  <line
                    x1={x(k + start)}
                    x2={x(k + start)}
                    y1={0}
                    y2={0}
                    stroke={colours[kind]}
                    strokeWidth={STEM}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle cx={x(k + start)} cy={0} r={DOT} fill={colours[kind]} stroke={palette.paper} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                </g>
              )
            )}
          </g>
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke={INK} strokeOpacity={0.5} strokeDasharray="3 3" />
          )}
        </svg>
        {hover !== null && (
          <div className="st-tip" style={{left: `${Math.min(84, Math.max(16, (x(hover) / W) * 100))}%`, top: '4px'}}>
            <p className="font-semibold">
              {bars[hover].date} · {kindLabel(hover)}
            </p>
            <p>{t('gap.tipGap', {gap: signedPct(Math.exp(days.gaps[hover - start]) - 1, 2)})}</p>
            <p>
              {t('gap.tipReturns', {
                honest: signedPct(honest.rows[hover].dailyReturn, 2),
                peek: signedPct(peek.rows[hover].dailyReturn, 2)
              })}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

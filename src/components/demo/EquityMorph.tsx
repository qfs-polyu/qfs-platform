'use client';

import {useEffect, useMemo, useRef, useState, type MouseEvent} from 'react';
import {useTranslations} from 'next-intl';
import {EXECUTIONS, type BacktestResult, type Execution} from '@/lib/backtest';
import {easeInOutCubic, lerp, niceTicks, tween} from './motion';
import {palette} from './theme';

const INK = palette.ink;
/** the honest timing, kept in place while the chosen curve moves */
const HONEST = palette.timing.honest;

const W = 680;
const H = 400;
const PAD = {top: 16, right: 18, bottom: 30, left: 46};

/**
 * One equity curve that glides to whichever timing is chosen. The honest
 * timing and buy and hold stay in place, on a scale fixed across every timing,
 * so nothing jumps while the curve moves.
 */
export default function EquityMorph({
  runs,
  timing,
  color,
  active,
  reduced
}: {
  runs: Record<Execution, BacktestResult>;
  timing: Execution;
  color: string;
  active: boolean;
  reduced: boolean;
}) {
  const t = useTranslations('demo');
  const path = useRef<SVGPathElement | null>(null);
  // the curve as last drawn, which the next glide starts from
  const shown = useRef<Float64Array | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  // the value under the pointer as the curve currently shows it: in state, because the glide keeps moving it
  const [hoverValue, setHoverValue] = useState<number | undefined>(undefined);
  // the day under the pointer, read by the animation frames
  const hovered = useRef<number | null>(null);

  const rows = runs[timing].rows;
  const n = rows.length;
  // the day before the first possible position, where every curve is still at 1
  const from = runs[timing].summary.startIndex - 1;

  const target = useMemo(() => Float64Array.from(rows, (row) => row.equity), [rows]);
  const honest = useMemo(() => Float64Array.from(runs['next-open'].rows, (row) => row.equity), [runs]);
  const benchmark = useMemo(() => Float64Array.from(rows, (row) => row.benchmark), [rows]);

  // one scale for all four timings
  const bounds = useMemo(() => {
    let low = Infinity;
    let high = -Infinity;
    for (const execution of EXECUTIONS) {
      for (const row of runs[execution].rows) {
        low = Math.min(low, row.equity);
        high = Math.max(high, row.equity, row.benchmark);
      }
    }
    const room = (high - low) * 0.05;
    return {low: low - room, high: high + room};
  }, [runs]);

  const x = (i: number) => PAD.left + ((i - from) / (n - 1 - from)) * (W - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + ((bounds.high - value) / (bounds.high - bounds.low)) * (H - PAD.top - PAD.bottom);
  const toPath = (values: ArrayLike<number>) => {
    let d = '';
    for (let i = from; i < n; i++) d += `${i === from ? 'M' : 'L'}${x(i).toFixed(1)},${y(values[i]).toFixed(1)}`;
    return d;
  };
  const honestPath = timing === 'next-open' ? null : toPath(honest);
  const benchmarkPath = toPath(benchmark);

  // glide to the target whenever it changes; the path is never written through React, so a redraw cannot cut the glide short
  useEffect(() => {
    const element = path.current;
    if (!element) return;
    const begin = shown.current;
    if (!begin || reduced) {
      shown.current = Float64Array.from(target);
      element.setAttribute('d', toPath(target));
      return;
    }
    if (begin.every((value, i) => value === target[i])) return;
    // the same array as begin, redrawn in place
    const current = begin;
    const first = Float64Array.from(begin);
    return tween(
      1100,
      (progress) => {
        for (let i = 0; i < current.length; i++) current[i] = lerp(first[i], target[i], progress);
        element.setAttribute('d', toPath(current));
        const day = hovered.current;
        if (day !== null) setHoverValue(current[day]);
      },
      easeInOutCubic
    );
    // toPath only reads constants fixed for this chart
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduced]);

  const onMove = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const across = ((event.clientX - box.left) / box.width) * W - PAD.left;
    const i = Math.round((across / (W - PAD.left - PAD.right)) * (n - 1 - from)) + from;
    const day = i < from || i >= n ? null : i;
    hovered.current = day;
    setHover(day);
    setHoverValue(day === null ? undefined : (shown.current?.[day] ?? undefined));
  };

  const label = (value: number | undefined) => (value === undefined ? '' : (value * 100).toFixed(1));

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-label={t('timing.chart')}
        onMouseMove={onMove}
        onMouseLeave={() => {
          hovered.current = null;
          setHover(null);
        }}
      >
        {niceTicks(bounds.low, bounds.high, 4).map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(value)} y2={y(value)} stroke={INK} strokeOpacity={0.1} />
            <text x={PAD.left - 8} y={y(value)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill={INK} fillOpacity={0.5}>
              {(value * 100).toFixed(0)}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((k) => {
          const i = from + Math.round(((n - 1 - from) * k) / 6);
          return (
            <text key={k} x={x(i)} y={H - 8} textAnchor={k === 0 ? 'start' : k === 6 ? 'end' : 'middle'} fontSize={11} fill={INK} fillOpacity={0.5}>
              {rows[i].date}
            </text>
          );
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(1)} y2={y(1)} stroke={INK} strokeOpacity={0.3} strokeDasharray="2 5" />
        {honestPath && <path d={honestPath} fill="none" stroke={HONEST.line} strokeWidth={1.6} strokeDasharray="5 5" strokeOpacity={0.9} />}
        <path d={benchmarkPath} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="2 4" strokeOpacity={0.55} />
        <path
          ref={path}
          fill="none"
          stroke={color}
          strokeWidth={3.4}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          style={{strokeDasharray: 1, strokeDashoffset: active ? 0 : 1, transition: 'stroke-dashoffset 1.3s ease-out 0.35s'}}
        />
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke={INK} strokeOpacity={0.5} strokeDasharray="3 3" />
        )}
        {hover !== null && hoverValue !== undefined && (
          <circle cx={x(hover)} cy={y(hoverValue)} r={5} fill="#fff" stroke={color} strokeWidth={3} />
        )}
      </svg>
      {hover !== null && (
        <div
          className="st-tip"
          style={{
            left: `${Math.min(84, Math.max(16, (x(hover) / W) * 100))}%`,
            top: '4px'
          }}
        >
          <p className="font-semibold">{rows[hover].date}</p>
          <p>{label(hoverValue)}</p>
          {honestPath && <p style={{color: HONEST.text}}>{t('timing.legendHonest')} {label(honest[hover])}</p>}
          <p style={{color: INK}}>{t('timing.legendBenchmark')} {label(benchmark[hover])}</p>
        </div>
      )}
    </div>
  );
}

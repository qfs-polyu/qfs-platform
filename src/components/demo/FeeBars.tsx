'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import type {BacktestResult} from '@/lib/backtest';
import Bar from './Bar';
import {niceTicks} from './motion';
import {palette} from './theme';

const W = 680;
const H = 340;
const ZERO = 62;
/** the lowest value the chart has room for, so every fee fits without rescaling */
const FLOOR = -0.45;
const SPAN = 230;
const INK = palette.ink;

const signed = (value: number) => `${value < 0 ? '−' : ''}${Math.abs(value * 100).toFixed(1)}%`;

/** Return before fees, the fees and what is left, as three bars from the zero line. */
export default function FeeBars({summary, active, reduced}: {summary: BacktestResult['summary']; active: boolean; reduced: boolean}) {
  const t = useTranslations('demo');
  const rows = [
    {name: t('cost.gross'), value: summary.grossReturn, tone: palette.cost.gross, x: 84},
    {name: t('cost.fees'), value: -summary.costPaid, tone: palette.cost.fees, x: 296},
    {name: t('cost.net'), value: summary.totalReturn, tone: palette.cost.net, x: 508}
  ];
  // the three values as the bars currently show them, so the labels glide with the bars
  const [shown, setShown] = useState([0, 0, 0]);
  const y = (value: number) => ZERO - (value / FLOOR) * -SPAN;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={t('cost.chart')}>
      {niceTicks(FLOOR, 0.1, 4).map((value) => (
        <g key={value}>
          <line x1={44} x2={W - 8} y1={y(value)} y2={y(value)} stroke={INK} strokeOpacity={value === 0 ? 0.5 : 0.1} />
          <text x={34} y={y(value)} textAnchor="end" dominantBaseline="middle" fontSize={12} fill={INK} fillOpacity={0.55}>
            {signed(value)}
          </text>
        </g>
      ))}
      {rows.map((row, i) => (
        <g key={row.name}>
          <Bar
            value={active ? row.value : 0}
            x={row.x}
            zero={ZERO}
            span={SPAN / -FLOOR}
            width={88}
            color={row.tone.line}
            delay={i * 180}
            reduced={reduced}
            radius={12}
            onFrame={(at) => setShown((previous) => previous.map((value, k) => (k === i ? at : value)))}
          />
          <text x={row.x + 44} y={ZERO - 16} textAnchor="middle" fontSize={15} fontWeight={600} fill={INK}>
            {row.name}
          </text>
          <text x={row.x + 44} y={H - 12} textAnchor="middle" fontSize={17} fontWeight={700} fill={row.tone.text}>
            {signed(shown[i])}
          </text>
        </g>
      ))}
    </svg>
  );
}

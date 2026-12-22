'use client';

import {useState} from 'react';

export type EquityLine = {values: number[]; color: string; width: number; dash?: string; label: string};

const WIDTH = 760;
const HEIGHT = 300;
const LEFT = 48;
const RIGHT = 16;
const TOP = 14;
const BOTTOM = 30;

/**
 * Equity curves drawn as inline SVG, starting the day before the first
 * possible position so every curve visibly begins at 100.
 */
export default function EquityChart({
  dates,
  lines,
  startIndex,
  ariaLabel
}: {
  dates: string[];
  lines: EquityLine[];
  startIndex: number;
  ariaLabel: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const from = startIndex - 1;
  const count = dates.length - from;
  const values = lines.flatMap((line) => line.values.slice(from));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = (high - low) * 0.06 || 0.01;
  const min = low - pad;
  const max = high + pad;
  const x = (i: number) => LEFT + ((i - from) / Math.max(count - 1, 1)) * (WIDTH - LEFT - RIGHT);
  const y = (value: number) => TOP + ((max - value) / (max - min)) * (HEIGHT - TOP - BOTTOM);
  const path = (series: number[]) =>
    series
      .slice(from)
      .map((value, k) => `${k ? 'L' : 'M'}${x(from + k).toFixed(1)},${y(value).toFixed(1)}`)
      .join('');
  const xTicks = Array.from({length: 7}, (_, k) => from + Math.round(((count - 1) * k) / 6));
  // round ticks only: the first step that fits the range in five gaps or fewer
  const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 500].find(
    (candidate) => max - min <= candidate * 5
  ) as number;
  const yTicks: number[] = [];
  for (let k = Math.ceil(min / step); k * step <= max; k++) yTicks.push(k * step);

  const onMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (((event.clientX - box.left) / box.width) * WIDTH - LEFT) / (WIDTH - LEFT - RIGHT);
    setHover(Math.min(dates.length - 1, Math.max(from, from + Math.round(ratio * (count - 1)))));
  };

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {yTicks.map((value) => (
          <g key={value}>
            <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} stroke="rgba(26,35,48,0.08)" />
            <text x={LEFT - 8} y={y(value) + 3} textAnchor="end" fontSize="10" fill="#65718a">
              {(value * 100).toFixed(0)}
            </text>
          </g>
        ))}
        {xTicks.map((i, k) => (
          <text
            key={i}
            x={x(i)}
            y={HEIGHT - 8}
            textAnchor={k === 0 ? 'start' : k === xTicks.length - 1 ? 'end' : 'middle'}
            fontSize="10"
            fill="#65718a"
          >
            {dates[i]}
          </text>
        ))}
        <line
          x1={LEFT}
          x2={WIDTH - RIGHT}
          y1={y(1)}
          y2={y(1)}
          stroke="rgba(26,35,48,0.35)"
          strokeDasharray="2 4"
        />
        {lines.map((line) => (
          <path
            key={line.label}
            d={path(line.values)}
            fill="none"
            stroke={line.color}
            strokeWidth={line.width}
            strokeDasharray={line.dash}
            strokeLinejoin="round"
          />
        ))}
        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={TOP}
            y2={HEIGHT - BOTTOM}
            stroke="rgba(26,35,48,0.4)"
            strokeDasharray="3 3"
          />
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 rounded-lg border border-navy/10 bg-white/95 px-3 py-2 text-xs shadow-sm"
          style={{left: `${(x(hover) / WIDTH) * 100}%`, transform: 'translate(-50%, 0)'}}
        >
          <p className="font-medium text-navy">{dates[hover]}</p>
          {lines.map((line) => (
            <p key={line.label} className="whitespace-nowrap" style={{color: line.color}}>
              {line.label} {(line.values[hover] * 100).toFixed(1)}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import {useMemo, useState, type MouseEvent, type ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import {LAB_LIMITS, type SplitEntry} from '@/lib/backtest';
import {signedPct} from '@/components/lab/format';
import Bar from './Bar';
import {palette, withAlpha} from './theme';

const CELL = 10;
const SLOW_MIN = 3;
const LEFT = 34;
const TOP = 24;
const INK = palette.ink;

/** One gain or loss out of the whole table: the stronger, the deeper the colour. */
const shade = (value: number, ceiling: number): string =>
  withAlpha(value >= 0 ? palette.pick.gain : palette.pick.loss, 0.1 + (0.9 * Math.abs(value)) / ceiling);

/**
 * Every pair of averages, coloured by its return on the first half of the
 * history. Click a cell and the two bars below show what that pair did on each
 * half; whatever is passed as children is explained beside them.
 */
export default function PairMap({
  table,
  best,
  selected,
  onPick,
  active,
  reduced,
  children
}: {
  table: SplitEntry[];
  best: SplitEntry;
  selected: SplitEntry | null;
  onPick: (entry: SplitEntry) => void;
  active: boolean;
  reduced: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations('demo');
  const [hover, setHover] = useState<SplitEntry | null>(null);
  const byPair = useMemo(() => new Map(table.map((entry) => [entry.fast * 100 + entry.slow, entry])), [table]);
  const ceiling = useMemo(() => Math.max(...table.map((entry) => Math.abs(entry.inSample))), [table]);

  const columns = Math.max(...table.map((entry) => entry.slow)) - SLOW_MIN + 1;
  const rows = LAB_LIMITS.fastMax - LAB_LIMITS.fastMin + 1;
  const width = LEFT + columns * CELL + 6;
  const height = TOP + rows * CELL + 6;
  const colX = (slow: number) => LEFT + (slow - SLOW_MIN) * CELL;
  const rowY = (fast: number) => TOP + (fast - LAB_LIMITS.fastMin) * CELL;

  const cellAt = (event: MouseEvent<SVGSVGElement>): SplitEntry | null => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * width;
    const py = ((event.clientY - box.top) / box.height) * height;
    const fast = LAB_LIMITS.fastMin + Math.floor((py - TOP) / CELL);
    return byPair.get(fast * 100 + (SLOW_MIN + Math.floor((px - LEFT) / CELL))) ?? null;
  };

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full cursor-pointer"
          role="img"
          aria-label={t('pick.chart')}
          onMouseMove={(event) => setHover(cellAt(event))}
          onMouseLeave={() => setHover(null)}
          onClick={(event) => {
            const entry = cellAt(event);
            if (entry) onPick(entry);
          }}
        >
          {Array.from({length: columns}, (_, k) => k + SLOW_MIN)
            .filter((slow) => slow % 5 === 0)
            .map((slow) => (
              <text key={slow} x={colX(slow) + CELL / 2} y={15} textAnchor="middle" fontSize={8.5} fill={INK} fillOpacity={0.6}>
                {slow}
              </text>
            ))}
          {Array.from({length: rows}, (_, k) => LAB_LIMITS.fastMin + k).map((fast) => (
            <text
              key={fast}
              x={LEFT - 6}
              y={rowY(fast) + CELL / 2}
              dominantBaseline="middle"
              textAnchor="end"
              fontSize={8.5}
              fill={INK}
              fillOpacity={0.6}
            >
              {fast}
            </text>
          ))}
          {table.map((entry) => (
            <rect
              key={`${entry.fast}/${entry.slow}`}
              x={colX(entry.slow)}
              y={rowY(entry.fast)}
              width={CELL - 1}
              height={CELL - 1}
              rx={1.5}
              fill={shade(entry.inSample, ceiling)}
            />
          ))}
          {/* the winner of the first half carries a white dot */}
          <circle cx={colX(best.slow) + CELL - 2.5} cy={rowY(best.fast) + 2.5} r={2} fill="#fff" />
          {hover && (
            <rect
              x={colX(hover.slow) - 1}
              y={rowY(hover.fast) - 1}
              width={CELL + 1}
              height={CELL + 1}
              rx={3}
              fill="none"
              stroke="#fff"
              strokeWidth={2}
            />
          )}
          {selected && (
            <rect
              x={colX(selected.slow) - 2}
              y={rowY(selected.fast) - 2}
              width={CELL + 3}
              height={CELL + 3}
              rx={4}
              fill="none"
              stroke={INK}
              strokeWidth={2}
            />
          )}
        </svg>
        {hover && (
          <div className="st-tip" style={{left: `${Math.min(80, Math.max(20, (colX(hover.slow) / width) * 100))}%`, top: '0'}}>
            {t('pick.cell', {fast: hover.fast, slow: hover.slow, ret: signedPct(hover.inSample)})}
          </div>
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 pl-8 text-xs st-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="st-swatch" style={{background: withAlpha(palette.pick.gain, 0.85)}} />
          {t('pick.legendGain')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="st-swatch" style={{background: withAlpha(palette.pick.loss, 0.85)}} />
          {t('pick.legendLoss')}
        </span>
      </div>
      {/* the two halves sit just under the map, in the middle, with whatever explains them beside them */}
      <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:justify-center md:gap-8">
        <div className="min-h-[64px] w-full max-w-[400px] text-[15px] leading-relaxed">{children}</div>
        <HalfBars first={selected?.inSample ?? 0} second={selected?.outOfSample ?? 0} active={active && selected !== null} reduced={reduced} />
      </div>
    </div>
  );
}

const BAR_ZERO = 100;
const BAR_SPAN = 84;

/** What one pair did on the first half and on the second. The second bar waits for the first. */
function HalfBars({first, second, active, reduced}: {first: number; second: number; active: boolean; reduced: boolean}) {
  const t = useTranslations('demo');
  const bars = [
    {name: t('pick.firstHalf'), value: first, tone: palette.pick.first, x: 16},
    {name: t('pick.secondHalf'), value: second, tone: palette.pick.second, x: 112}
  ];
  // the values as the bars currently show them, so each label travels with its bar
  const [shown, setShown] = useState([0, 0]);
  return (
    <svg viewBox="0 0 208 164" className="block w-full max-w-[230px] shrink-0 overflow-visible" aria-hidden="true">
      <line x1={6} x2={202} y1={BAR_ZERO} y2={BAR_ZERO} stroke={INK} strokeOpacity={0.5} />
      {bars.map((bar, i) => (
        <g key={bar.name}>
          <Bar
            value={active ? bar.value : 0}
            x={bar.x}
            zero={BAR_ZERO}
            span={BAR_SPAN}
            width={80}
            color={bar.tone.line}
            delay={i * 450}
            reduced={reduced}
            radius={10}
            onFrame={(at) => setShown((previous) => previous.map((value, k) => (k === i ? at : value)))}
          />
          {/* a rising label sits just above its bar; a falling one just above the zero line, clear of the names */}
          <text
            x={bar.x + 40}
            y={shown[i] >= 0 ? BAR_ZERO - Math.max(3, shown[i] * BAR_SPAN) - 10 : BAR_ZERO - 10}
            textAnchor="middle"
            fontSize={17}
            fontWeight={700}
            fill={bar.tone.text}
          >
            {signedPct(shown[i])}
          </text>
          <text x={bar.x + 40} y={158} textAnchor="middle" fontSize={13} fontWeight={600} fill={INK}>
            {bar.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

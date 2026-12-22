'use client';

import {LAB_LIMITS, type ScanEntry} from '@/lib/backtest';

const STEP = 14;

/**
 * Every pair of averages and its net return: rows are the short average,
 * columns the long one. Deeper orange is a higher return, blue is a loss.
 */
export default function HeatMap({
  scan,
  fast,
  slow,
  onPick,
  describe,
  shortLabel,
  longLabel
}: {
  scan: ScanEntry[];
  fast: number;
  slow: number;
  onPick: (fast: number, slow: number) => void;
  describe: (entry: ScanEntry) => string;
  shortLabel: string;
  longLabel: string;
}) {
  const byPair = new Map(scan.map((entry) => [`${entry.fast}/${entry.slow}`, entry]));
  const best = scan.reduce((top, entry) => (entry.totalReturn > top.totalReturn ? entry : top), scan[0]);
  const ceiling = Math.max(...scan.map((entry) => Math.abs(entry.totalReturn)));
  const color = (value: number) =>
    value >= 0
      ? `rgba(212,135,90,${0.18 + (0.82 * value) / ceiling})`
      : `rgba(26,35,48,${0.18 + (0.82 * -value) / ceiling})`;
  const rows = Array.from({length: LAB_LIMITS.fastMax - LAB_LIMITS.fastMin + 1}, (_, i) => LAB_LIMITS.fastMin + i);
  const columns = Array.from({length: LAB_LIMITS.slowMax - 2}, (_, i) => i + 3);

  return (
    <div className="overflow-x-auto">
      <div className="inline-block">
        <div className="flex items-center gap-2">
          <span className="w-6 shrink-0 text-xs text-navy/60">{shortLabel}</span>
          <div
            className="grid gap-px"
            style={{gridTemplateColumns: `repeat(${columns.length}, ${STEP}px)`}}
          >
            {columns.map((slowDays) => (
              <span key={slowDays} className="text-center text-[10px] leading-4 text-navy/50">
                {slowDays % 5 === 0 ? slowDays : ''}
              </span>
            ))}
          </div>
          <span className="ml-1 whitespace-nowrap text-xs text-navy/60">{longLabel}</span>
        </div>
        {rows.map((fastDays) => (
          <div key={fastDays} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-right text-xs text-navy/60">{fastDays}</span>
            <div
              className="grid gap-px"
              style={{gridTemplateColumns: `repeat(${columns.length}, ${STEP}px)`}}
            >
              {columns.map((slowDays) => {
                const entry = byPair.get(`${fastDays}/${slowDays}`);
                if (!entry) return <span key={slowDays} style={{width: STEP, height: STEP}} />;
                const current = entry.fast === fast && entry.slow === slow;
                return (
                  <button
                    key={slowDays}
                    type="button"
                    title={describe(entry)}
                    aria-label={describe(entry)}
                    onClick={() => onPick(entry.fast, entry.slow)}
                    className={`block rounded-[2px] transition hover:outline hover:outline-2 hover:outline-navy ${
                      current ? 'outline outline-2 outline-navy' : ''
                    } ${entry === best ? 'outline outline-2 outline-accent' : ''}`}
                    style={{width: STEP, height: STEP, backgroundColor: color(entry.totalReturn)}}
                  >
                    {entry === best && <span className="block text-center text-[9px] leading-[13px] text-white">★</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

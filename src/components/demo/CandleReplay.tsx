'use client';

import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import type {BacktestResult, LabBar} from '@/lib/backtest';
import {easeOutCubic, niceTicks} from './motion';
import {palette, withAlpha} from './theme';

const WINDOW = 120; // candles on screen at once
const RATE = 45; // days per second while playing
const FLASH = 420; // how long a fresh crossing stays enlarged, in milliseconds
const PAD = {top: 16, right: 14, bottom: 46, left: 48};

/**
 * The real candles growing one day at a time, with both averages and every
 * crossing. It starts playing by itself the first time its scene appears.
 */
function CandleReplay({bars, run, active}: {bars: LabBar[]; run: BacktestResult; active: boolean}) {
  const t = useTranslations('demo');
  const colours = palette.candle;
  const start = run.summary.startIndex;
  const last = bars.length - 1;
  const [day, setDay] = useState(start);
  // only a learner pauses the replay; until then it plays whenever its scene is on screen
  const [held, setHeld] = useState(false);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const box = useRef({width: 0, height: 0});
  const clock = useRef({position: start, flash: 0, crossDay: -1});
  const today = useRef(start);
  const playing = active && !held && day < last;

  const averages = useMemo<[(number | null)[], (number | null)[]]>(
    () => [run.rows.map((row) => row.fast), run.rows.map((row) => row.slow)],
    [run]
  );

  // the drawing loop and the play loop both read the current day through a ref
  const moveTo = useCallback((next: number) => {
    today.current = next;
    setDay(next);
  }, []);
  const replay = useCallback(() => {
    clock.current.position = start;
    moveTo(start);
    setHeld(false);
  }, [start, moveTo]);

  // the canvas follows its box
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const ratio = window.devicePixelRatio || 1;
      box.current = {width: entry.contentRect.width, height: entry.contentRect.height};
      element.width = Math.round(entry.contentRect.width * ratio);
      element.height = Math.round(entry.contentRect.height * ratio);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // advance the clock while playing
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const state = clock.current;
      state.position = Math.min(last, state.position + ((now - previous) / 1000) * RATE);
      previous = now;
      const next = Math.floor(state.position);
      if (next !== today.current) {
        if (run.rows[next].signal !== run.rows[next - 1].signal) {
          state.flash = now;
          state.crossDay = next;
        }
        moveTo(next);
      }
      if (state.position >= last) setHeld(true);
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // the run and the data never change while the scene is on screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  // redraw on every frame while the scene is on screen
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const paint = () => {
      draw();
      frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);

    function draw() {
      const element = canvas.current;
      const {width, height} = box.current;
      if (!element || width < 40 || height < 40) return;
      const context = element.getContext('2d');
      if (!context) return;
      const ratio = window.devicePixelRatio || 1;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);

      const rows = run.rows;
      const now = today.current;
      const first = Math.max(0, now - WINDOW + 1);
      const plotW = width - PAD.left - PAD.right;
      const plotH = height - PAD.top - PAD.bottom;
      const slot = plotW / WINDOW;
      const x = (i: number) => PAD.left + (i - first + 0.5) * slot;
      let low = Infinity;
      let high = -Infinity;
      for (let i = first; i <= now; i++) {
        low = Math.min(low, bars[i].low);
        high = Math.max(high, bars[i].high);
      }
      const room = (high - low) * 0.1 || 1;
      low -= room;
      high += room;
      const y = (price: number) => PAD.top + ((high - price) / (high - low)) * plotH;

      // price grid
      context.lineWidth = 1;
      context.font = `11px ${getComputedStyle(element).fontFamily}`;
      context.textBaseline = 'middle';
      context.strokeStyle = withAlpha(palette.ink, 0.1);
      context.fillStyle = withAlpha(palette.ink, 0.55);
      context.textAlign = 'right';
      for (const price of niceTicks(low, high, 4)) {
        const at = y(price);
        context.beginPath();
        context.moveTo(PAD.left, at);
        context.lineTo(width - PAD.right, at);
        context.stroke();
        context.fillText(price.toFixed(0), PAD.left - 8, at);
      }
      // dates at fixed calendar steps, so they do not slide with the window; the last few pixels stay clear
      context.textAlign = 'center';
      for (let i = Math.ceil(first / 20) * 20; i <= now; i += 20) {
        if (x(i) < width - PAD.right - 26) context.fillText(bars[i].date.slice(2), x(i), height - PAD.bottom + 34);
      }

      // the days the strategy is invested, as a strip under the candles
      context.fillStyle = withAlpha(colours.slow, 0.4);
      for (let i = first; i <= now; i++) {
        if (rows[i].position) context.fillRect(x(i) - slot / 2 + 0.5, height - PAD.bottom + 12, Math.max(1, slot - 1), 6);
      }

      // candles
      const body = Math.max(2, slot * 0.64);
      for (let i = first; i <= now; i++) {
        const bar = bars[i];
        const rising = bar.close >= bar.open;
        const at = x(i);
        context.strokeStyle = context.fillStyle = rising ? colours.rising : colours.falling;
        context.beginPath();
        context.moveTo(at, y(bar.high));
        context.lineTo(at, y(bar.low));
        context.stroke();
        const top = y(Math.max(bar.open, bar.close));
        context.fillRect(at - body / 2, top, body, Math.max(1.2, y(Math.min(bar.open, bar.close)) - top));
      }

      // today
      context.strokeStyle = withAlpha(palette.ink, 0.55);
      context.setLineDash([3, 4]);
      context.beginPath();
      context.moveTo(x(now), PAD.top);
      context.lineTo(x(now), height - PAD.bottom);
      context.stroke();
      context.setLineDash([]);

      // both averages
      const lines: [[(number | null)[], string], [(number | null)[], string]] = [
        [averages[0], colours.fast],
        [averages[1], colours.slow]
      ];
      for (const [values, color] of lines) {
        context.beginPath();
        context.strokeStyle = color;
        context.lineWidth = 2.4;
        context.lineJoin = 'round';
        let started = false;
        for (let i = first; i <= now; i++) {
          const value = values[i];
          if (value === null) continue;
          if (!started) {
            context.moveTo(x(i), y(value));
            started = true;
          } else context.lineTo(x(i), y(value));
        }
        context.stroke();
      }

      // crossings: a triangle under a golden cross, over a death cross
      const state = clock.current;
      const age = state.flash ? performance.now() - state.flash : Infinity;
      context.lineWidth = 1.5;
      context.strokeStyle = '#fff';
      for (let i = Math.max(start, first); i <= now; i++) {
        if (rows[i].signal === rows[i - 1].signal) continue;
        const golden = rows[i].signal === 1;
        const fresh = i === state.crossDay && age < FLASH ? 1 + 0.8 * (1 - easeOutCubic(age / FLASH)) : 1;
        const size = 7 * fresh;
        const tip = golden ? y(bars[i].low) + 7 : y(bars[i].high) - 7;
        const base = golden ? tip + size : tip - size;
        context.fillStyle = golden ? colours.golden : colours.death;
        context.beginPath();
        context.moveTo(x(i), tip);
        context.lineTo(x(i) - size * 0.8, base);
        context.lineTo(x(i) + size * 0.8, base);
        context.closePath();
        context.fill();
        context.stroke();
      }
    }
  });

  const row = run.rows[day];
  const ended = day >= last;
  const heldStyle = {background: row.position ? palette.cost.net.line : withAlpha(palette.ink, 0.1), color: row.position ? '#fff' : palette.ink};

  return (
    <div>
      <canvas ref={canvas} role="img" aria-label={t('strategy.chart')} className="block h-[340px] w-full md:h-[400px]" />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={ended ? replay : () => setHeld(!held)} className="st-btn st-btn-primary">
          {ended ? t('strategy.replay') : playing ? t('strategy.pause') : t('strategy.play')}
        </button>
        <input
          type="range"
          className="st-range min-w-[160px] flex-1"
          min={start}
          max={last}
          value={day}
          onChange={(event) => {
            clock.current.position = Number(event.target.value);
            moveTo(Number(event.target.value));
            setHeld(true);
          }}
          aria-label={t('strategy.timeline')}
        />
        <span className="text-sm tabular-nums st-muted">
          {bars[day].date} · {t('strategy.day', {n: day - start + 1, total: last - start + 1})}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <span className="st-pill">
          {t('strategy.close')} <b className="tabular-nums">{bars[day].close.toFixed(2)}</b>
        </span>
        <span className="st-pill">
          {t('strategy.fast')} <b className="tabular-nums" style={{color: colours.fast}}>{row.fast?.toFixed(2) ?? '—'}</b>
        </span>
        <span className="st-pill">
          {t('strategy.slow')} <b className="tabular-nums" style={{color: colours.slow}}>{row.slow?.toFixed(2) ?? '—'}</b>
        </span>
        <span className="st-pill" style={{background: row.signal ? withAlpha(colours.rising, 0.3) : withAlpha(colours.falling, 0.16)}}>
          {row.signal ? t('strategy.signalBuy') : t('strategy.signalSell')}
        </span>
        <span className="st-pill" style={heldStyle}>
          {row.position ? t('strategy.held') : t('strategy.cash')}
        </span>
      </div>
      <p className="mt-2 text-xs st-muted">{t('strategy.legend')}</p>
    </div>
  );
}

export default memo(CandleReplay);

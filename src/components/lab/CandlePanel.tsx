'use client';

import {useEffect, useRef} from 'react';
import {
  CandlestickSeries,
  CrosshairMode,
  LineSeries,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesMarker,
  type Time
} from 'lightweight-charts';
import type {BacktestResult, LabBar} from '@/lib/backtest';

const NAVY = '#1a2330';
const BUY = '#15803d';
const SELL = '#b91c1c';

const lineData = (bars: LabBar[], values: (number | null)[]) =>
  bars
    .map((bar, i) => (values[i] === null ? null : {time: bar.date as Time, value: values[i] as number}))
    .filter((point): point is {time: Time; value: number} => point !== null);

/**
 * The real candles with both averages. Arrows mark the crossings; dots mark
 * the buys and sells of the timing the learner selected.
 */
export default function CandlePanel({
  bars,
  run,
  onSelect
}: {
  bars: LabBar[];
  run: BacktestResult;
  onSelect: (index: number | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const fastRef = useRef<ISeriesApi<'Line'> | null>(null);
  const slowRef = useRef<ISeriesApi<'Line'> | null>(null);
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      autoSize: true,
      height: 380,
      layout: {background: {color: '#ffffff'}, textColor: NAVY},
      grid: {
        vertLines: {color: 'rgba(26,35,48,0.06)'},
        horzLines: {color: 'rgba(26,35,48,0.06)'}
      },
      crosshair: {mode: CrosshairMode.Normal},
      timeScale: {borderColor: 'rgba(26,35,48,0.15)'}
    });
    chartRef.current = chart;
    const candles = chart.addSeries(CandlestickSeries, {
      upColor: '#26a69a',
      downColor: '#ef5350',
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
      borderVisible: false
    });
    candles.setData(bars.map((bar) => ({time: bar.date as Time, open: bar.open, high: bar.high, low: bar.low, close: bar.close})));
    candleRef.current = candles;
    const fast = chart.addSeries(LineSeries, {color: '#d4875a', lineWidth: 2, priceLineVisible: false, lastValueVisible: false});
    const slow = chart.addSeries(LineSeries, {color: '#3a7d6c', lineWidth: 2, priceLineVisible: false, lastValueVisible: false});
    fastRef.current = fast;
    slowRef.current = slow;
    markersRef.current = createSeriesMarkers<Time>(candles, []);
    chart.subscribeClick((param) => {
      const index = param.logical;
      if (typeof index !== 'number' || index < 0 || index >= bars.length) return;
      onSelect(Math.round(index));
    });
    chart.timeScale().setVisibleLogicalRange({from: bars.length - 150, to: bars.length + 3});
    return () => {
      chart.remove();
      chartRef.current = null;
      candleRef.current = null;
      fastRef.current = null;
      slowRef.current = null;
      markersRef.current = null;
    };
    // The chart is built once; averages and markers arrive through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bars]);

  useEffect(() => {
    fastRef.current?.setData(lineData(bars, run.rows.map((row) => row.fast)));
    slowRef.current?.setData(lineData(bars, run.rows.map((row) => row.slow)));
    const markers: SeriesMarker<Time>[] = [];
    run.rows.forEach((row, i) => {
      if (i < run.summary.startIndex) return;
      const previous = run.rows[i - 1].signal;
      if (row.signal === 1 && previous === 0) markers.push({time: row.date as Time, position: 'belowBar', color: NAVY, shape: 'arrowUp'});
      if (row.signal === 0 && previous === 1) markers.push({time: row.date as Time, position: 'aboveBar', color: NAVY, shape: 'arrowDown'});
      if (row.entry) markers.push({time: row.date as Time, position: 'belowBar', color: BUY, shape: 'circle'});
      if (row.exit) markers.push({time: row.date as Time, position: 'aboveBar', color: SELL, shape: 'circle'});
    });
    markersRef.current?.setMarkers(markers);
  }, [bars, run]);

  return <div ref={containerRef} className="h-[380px] w-full" />;
}

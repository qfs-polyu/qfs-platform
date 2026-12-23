import {Assistant} from 'next/font/google';
import {setRequestLocale} from 'next-intl/server';
import SeeingDemo from './SeeingDemo';
import data from '@/data/candles_0700.json';
import type {LabBar} from '@/lib/backtest';

type PriceBar = {t: string; o: number; h: number; l: number; c: number};

const bars: LabBar[] = (data as {bars: PriceBar[]}).bars.map(({t: date, o: open, h: high, l: low, c: close}) => ({
  date,
  open,
  high,
  low,
  close
}));

// the rounded typeface of the demo, shipped with the site rather than fetched from Google
const assistant = Assistant({subsets: ['latin'], variable: '--font-assistant', display: 'swap'});

/**
 * The interactive demo of the backtest lab. The platform serves it as the lab
 * itself at /learn/lab; the stand-alone demo site (demo-site/) serves it as its
 * front page, which is why `path` is passed in: the language switch has to lead
 * back to this page.
 */
export default async function DemoPage({
  params,
  path
}: {
  params: Promise<{locale: string}>;
  path: string;
}) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <div className={assistant.variable}>
      <SeeingDemo key={locale} bars={bars} path={path} />
    </div>
  );
}

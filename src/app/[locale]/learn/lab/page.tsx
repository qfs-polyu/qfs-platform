import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import BacktestLab from '@/components/lab/BacktestLab';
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

export default async function LabPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('lab');
  const tl = await getTranslations('learn');

  return (
    <div className="space-y-8">
      <div>
        <Link href="/learn" className="text-sm text-accent hover:underline">
          ← {tl('title')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold">{t('title')}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-navy/70">{t('subtitle')}</p>
      </div>
      <BacktestLab key={locale} bars={bars} />
    </div>
  );
}

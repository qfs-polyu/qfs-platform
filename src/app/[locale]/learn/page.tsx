import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {TRACK_NAME_KEY} from '@/lib/tracks';

export default async function LearnPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('learn');
  const tt = await getTranslations('tracks');

  const tracks = [
    {
      href: '/learn/trading',
      title: tt(TRACK_NAME_KEY.trading),
      desc: t('tradingDesc'),
      badge: t('tradingBadge')
    },
    {
      href: '/learn/research',
      title: tt(TRACK_NAME_KEY.research),
      desc: t('researchDesc'),
      badge: t('researchBadge')
    },
    {
      href: '/learn/code',
      title: tt(TRACK_NAME_KEY.coding),
      desc: t('codeDesc'),
      badge: t('codeBadge')
    }
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="mt-2 max-w-3xl text-sm text-navy/70">{t('subtitle')}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {tracks.map((track) => (
          <Link
            key={track.href}
            href={track.href}
            className="group rounded-xl border border-navy/10 bg-white p-6 shadow-sm transition hover:border-accent/60 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy group-hover:text-accent">
                {track.title}
              </h2>
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                {track.badge}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-navy/65">
              {track.desc}
            </p>
            <span className="mt-4 inline-block text-sm font-medium text-accent">
              {t('open')} →
            </span>
          </Link>
        ))}
      </div>
      {/* The lab sits outside the three tracks and needs no sign-in. */}
      <Link
        href="/learn/lab"
        className="group mt-4 flex flex-col gap-3 rounded-xl border border-accent/40 bg-accent-soft/30 p-6 shadow-sm transition hover:border-accent hover:shadow-md md:flex-row md:items-center md:justify-between"
      >
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-navy group-hover:text-accent">{t('labTitle')}</h2>
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">{t('labBadge')}</span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy/65">{t('labDesc')}</p>
        </div>
        <span className="shrink-0 text-sm font-medium text-accent">{t('labOpen')}</span>
      </Link>
    </div>
  );
}

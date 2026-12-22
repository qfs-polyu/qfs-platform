import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {getLesson, TOTAL_LESSONS} from '@/content/lessons';
import {CODE_LESSONS} from '@/content/curriculum';
import {text} from '@/content/localText';
import StepCourse from '@/components/StepCourse';

export function generateStaticParams() {
  return Array.from({length: TOTAL_LESSONS}, (_, i) => ({n: String(i + 1)}));
}

export default async function LessonPage({
  params
}: {
  params: Promise<{locale: string; n: string}>;
}) {
  const {locale, n} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('lesson');
  const tc = await getTranslations('code');
  const tl = await getTranslations('learn');
  const num = Number(n);
  const lesson = getLesson(num);

  return (
    <div>
      <Link
        href="/learn/code"
        className="text-sm text-accent hover:underline"
      >
        ← {tc('title')}
      </Link>
      <h1 className="mt-3 text-2xl font-bold">
        {lesson
          ? tl('unitLesson', {n: num, title: text(CODE_LESSONS[num - 1].title, locale)})
          : t('comingSoonTitle')}
      </h1>

      {lesson ? (
        <>
          <div className="mt-8">
            <StepCourse key={locale} lesson={lesson} />
          </div>
          {/* The last lesson hands over to the lab, where the ideas meet real prices. */}
          {num === TOTAL_LESSONS && (
            <div className="mt-10 flex flex-col gap-4 rounded-xl border border-accent/40 bg-accent-soft/30 p-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-semibold">{tc('labLinkTitle')}</h2>
                <p className="mt-1 text-sm leading-6 text-navy/65">{tc('labLinkBody')}</p>
              </div>
              <Link href="/learn/lab" className="shrink-0 self-start text-sm font-medium text-accent md:self-center">
                {tc('labLinkCta')}
              </Link>
            </div>
          )}
        </>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-navy/25 bg-surface p-10 text-center">
          <p className="text-sm text-navy/60">{t('comingSoonBody')}</p>
          <span className="mt-3 inline-block rounded-full bg-navy/5 px-3 py-1 text-xs text-navy/50">
            {t('comingM1')}
          </span>
        </div>
      )}
    </div>
  );
}

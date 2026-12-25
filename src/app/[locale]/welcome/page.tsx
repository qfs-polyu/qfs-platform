import type {Metadata} from 'next';
import {setRequestLocale} from 'next-intl/server';
import WelcomeStory from '@/components/welcome/WelcomeStory';
import {LEVELS} from '@/content/curriculum';
import {text} from '@/content/localText';
import {buildMatrix, getWelcomeData} from '@/lib/welcome-data';

/** The seven-scene introduction a visitor sees on their first visit. */
export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  return {title: locale === 'zh' ? '平台导览' : 'Introduction & Getting Started'};
}

export default async function WelcomePage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const story = getWelcomeData();

  return (
    <WelcomeStory
      data={story}
      matrix={buildMatrix()}
      levelTopics={LEVELS.map((level) => text(level.topic, locale))}
    />
  );
}

import {Suspense} from 'react';
import {cookies, headers} from 'next/headers';
import {setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/navigation';
import HubDashboard, {HubFallback} from '@/components/hub/HubDashboard';
import {TOTAL_LESSONS} from '@/content/lessons';
import {RESEARCH_LAYERS} from '@/content/curriculum';
import {ASSIGNMENTS} from '@/content/assignments';
import {INTRO_COOKIE, isSearchBot} from '@/lib/onboarding';
import {hasCompletedIntroServer} from '@/lib/onboarding-server';
import {buildLevelModel, getWelcomeData} from '@/lib/welcome-data';

/**
 * The home page: the black-gold cave hub. A visitor seeing the site for the
 * first time is sent to the seven-scene intro first. That decision is made
 * here, on the server, and only here — the middleware is not involved.
 *
 * Reading the request (its cookies and headers) cannot be part of the static
 * shell the page is saved as, so it sits behind a Suspense boundary and
 * streams in while the dark ground is already on screen.
 */
export default async function HomePage({
  params,
  searchParams
}: {
  params: Promise<{locale: string}>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const story = getWelcomeData();

  const model = {
    levels: buildLevelModel(locale),
    tape: story.tape,
    tapeRange: story.tapeRange,
    oos: story.oos,
    codingTotal: TOTAL_LESSONS,
    researchTotal: RESEARCH_LAYERS.length,
    assignmentCount: ASSIGNMENTS.length
  };

  return (
    <Suspense fallback={<HubFallback />}>
      <FirstVisitGate locale={locale} searchParams={searchParams} model={model} />
    </Suspense>
  );
}

async function FirstVisitGate({
  locale,
  searchParams,
  model
}: {
  locale: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  model: Parameters<typeof HubDashboard>[0]['model'];
}) {
  const query = await searchParams;
  // ?hub=1 opens the hub directly, whatever the visitor has seen
  const forceHub = query.hub === '1';
  const seenCookie = (await cookies()).get(INTRO_COOKIE)?.value === 'done';
  const userAgent = (await headers()).get('user-agent') ?? '';
  const isCrawler = isSearchBot(userAgent);

  let seenDb = false;
  if (!forceHub && !seenCookie && !isCrawler) {
    // a signed-in member who saw the intro on another device; false when the table is not there yet
    seenDb = await hasCompletedIntroServer();
  }

  if (!forceHub && !seenCookie && !seenDb && !isCrawler) {
    redirect({href: '/welcome', locale});
  }

  return <HubDashboard model={model} />;
}

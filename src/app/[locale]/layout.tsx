import type {Metadata} from 'next';
import {
  Fraunces,
  Geist,
  Geist_Mono,
  JetBrains_Mono,
  Noto_Serif_SC,
  Plus_Jakarta_Sans
} from 'next/font/google';
import {NextIntlClientProvider, hasLocale} from 'next-intl';
import {notFound} from 'next/navigation';
import {setRequestLocale} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import SiteShell from '@/components/SiteShell';
import '../globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
});

// The typefaces of the intro and the hub. Each one only exposes a variable;
// every other page keeps the Geist fonts above.
const fraunces = Fraunces({
  variable: '--font-display-en',
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin']
});

const notoSerifSC = Noto_Serif_SC({
  variable: '--font-display-zh',
  weight: ['600', '700']
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-sans-story',
  weight: ['400', '500', '600', '700'],
  subsets: ['latin']
});

const jetBrainsMono = JetBrains_Mono({
  variable: '--font-mono-story',
  weight: ['400', '500', '700'],
  subsets: ['latin']
});

const storyFonts = [fraunces.variable, notoSerifSC.variable, plusJakartaSans.variable, jetBrainsMono.variable].join(' ');

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const title =
    locale === 'zh' ? 'QFS 学习平台' : 'QFS Learning Platform';
  return {
    title: {
      default: title,
      template: `%s · ${title}`
    },
    description:
      'PolyU Quantitative Finance Society — an interactive platform for learning quantitative finance from zero.'
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return (
    <html lang={locale} className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${storyFonts} flex min-h-screen flex-col antialiased`}
      >
        <NextIntlClientProvider>
          <SiteShell>{children}</SiteShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

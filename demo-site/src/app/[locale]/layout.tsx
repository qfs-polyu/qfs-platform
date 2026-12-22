import type {Metadata} from 'next';
import {hasLocale, NextIntlClientProvider} from 'next-intl';
import {getMessages, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import '../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const chinese = hasLocale(routing.locales, locale) && locale === 'zh';
  return {
    title: chinese ? 'QFS 互动演示' : 'QFS interactive demos',
    description: chinese
      ? '香港理工大学量化金融学会（PolyU QFS）学习平台的互动演示，用来和开发人员分享设计。'
      : 'Interactive demos of the learning platform of the PolyU Quantitative Finance Society, shared with developers.'
  };
}

export default async function DemoLayout({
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
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

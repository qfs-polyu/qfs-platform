import {hasLocale} from 'next-intl';
import {getRequestConfig} from 'next-intl/server';
import {routing} from '@/i18n/routing';

/** The demos read their own words and the names of the lab they come from; the rest of the platform stays out. */
export default getRequestConfig(async ({requestLocale}) => {
  const asked = await requestLocale;
  const locale = hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
  const all = (await import(`../../../messages/${locale}.json`)).default;
  return {locale, messages: {demo: all.demo, lab: all.lab}};
});

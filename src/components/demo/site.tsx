'use client';

import type {ReactNode} from 'react';
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';

/** The platform the demos belong to. Empty while a demo is served by the platform itself. */
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? '';

/** True on the stand-alone demo site (demo-site/), where a demo is shown apart from the platform. */
export const isDemoSite = Boolean(SITE);

/**
 * A link to a page of the platform. Inside the platform it stays on the site;
 * on the stand-alone demo site it leads to the platform's own address.
 */
export default function SiteLink({href, className, children}: {href: string; className?: string; children: ReactNode}) {
  const locale = useLocale();
  if (SITE) {
    return (
      <a href={`${SITE}/${locale}${href === '/' ? '' : href}`} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

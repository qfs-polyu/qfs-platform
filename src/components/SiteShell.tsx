'use client';

import {useEffect, type ReactNode} from 'react';
import {usePathname} from '@/i18n/navigation';
import Header from './Header';
import Footer from './Footer';

/** The two pages that fill the whole screen with a canvas of their own: the hub and the intro. */
export function isStoryPage(pathname: string): boolean {
  return pathname === '/' || pathname === '/welcome';
}

/**
 * The frame around every page. The hub and the intro bring their own
 * full-screen look and get the page alone; every other page keeps the navy
 * header, the centred column and the footer, exactly as before.
 */
export default function SiteShell({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const story = isStoryPage(pathname);

  // A story page paints the body itself (see paintBody); leaving it restores the default.
  useEffect(() => {
    if (!story) return;
    return () => {
      document.body.style.backgroundColor = '';
      document.body.style.transition = '';
    };
  }, [story]);

  if (story) return <>{children}</>;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      <Footer />
    </>
  );
}

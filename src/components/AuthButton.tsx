'use client';

import type {Session} from '@supabase/supabase-js';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {createClient} from '@/lib/supabase/browser';

/** The header's account control. The header reads the session once and passes it down. */
export default function AuthButton({
  session,
  loading
}: {
  session: Session | null;
  loading: boolean;
}) {
  const t = useTranslations('auth');
  const email = session?.user?.email ?? null;

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
  };

  if (loading) {
    return <span className="text-xs text-white/50">…</span>;
  }

  if (!email) {
    return (
      <Link
        href="/auth"
        className="inline-flex min-h-11 items-center rounded-full bg-accent px-3.5 py-2 text-sm font-medium text-white transition hover:bg-accent/90"
      >
        {t('loginSignup')}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span
        className="hidden max-w-36 truncate text-xs text-white/70 md:inline"
        title={email}
      >
        {email}
      </span>
      <button
        onClick={signOut}
        className="min-h-11 rounded-full border border-white/25 px-3 py-2 text-xs text-white/80 transition hover:text-white"
      >
        {t('logout')}
      </button>
    </div>
  );
}

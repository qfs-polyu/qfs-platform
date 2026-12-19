'use client';

import {useEffect, useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {createClient} from '@/lib/supabase/browser';

/** The signed-in session, kept current as the member signs in or out. */
export default function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({data}) => {
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: {subscription}
    } = supabase.auth.onAuthStateChange((_event, current) => setSession(current));
    return () => subscription.unsubscribe();
  }, []);

  return {session, loading};
}

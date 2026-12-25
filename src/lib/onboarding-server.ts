import {createClient} from './supabase/server';
import {isMissingTableError} from './onboarding';

/**
 * Whether the signed-in member has already seen the intro, as recorded in
 * the `user_onboarding` table. Visitors who are not signed in have no row,
 * so this is false for them and the cookie alone decides. Any failure — above
 * all the table not existing yet, because migration 0006 has not been run in
 * this database — also reads as "not seen": the site keeps working and the
 * browser's cookie stands in.
 */
export async function hasCompletedIntroServer(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const {data: auth} = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return false;
    const {data, error} = await supabase
      .from('user_onboarding')
      .select('intro_completed_at, intro_skipped')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) {
      // 42P01 / PGRST205 until the migration has run, quiet by design; anything else is also silent.
      if (!isMissingTableError(error)) console.debug('[onboarding] cloud read skipped:', error.message);
      return false;
    }
    return data !== null && (data.intro_completed_at !== null || data.intro_skipped === true);
  } catch {
    return false;
  }
}

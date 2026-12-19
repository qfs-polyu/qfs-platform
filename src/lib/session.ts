import type {Session} from '@supabase/supabase-js';

/** Whether the signed-in member is an administrator. The role lives in Supabase's
 *  app_metadata, which members cannot edit; the member-editable profile metadata
 *  (user_metadata) is ignored on purpose. */
export function isAdmin(session: Pick<Session, 'user'> | null): boolean {
  return session?.user?.app_metadata?.role === 'admin';
}

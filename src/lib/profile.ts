'use client';

import {useCallback, useState} from 'react';
import type {User} from '@supabase/supabase-js';

export const NICKNAME_KEY = 'qfs_nickname';
export const NICKNAME_MAX = 24;

/** A student number such as `23012345` or `23012345a`: an account that has no name of its own yet. */
const isStudentNumber = (text: string) => /^\d{6,}[a-z]?$/i.test(text);

/** The nickname as it is saved: trimmed, single spaces, 1–24 characters — or null when it cannot be used. */
export function cleanNickname(raw: string): string | null {
  const nick = raw.trim().replace(/\s+/g, ' ');
  return nick && nick.length <= NICKNAME_MAX ? nick : null;
}

function readCache(): string {
  try {
    return window.localStorage.getItem(NICKNAME_KEY) ?? '';
  } catch {
    // storage is blocked: the nickname still lives on the account
    return '';
  }
}

function writeCache(nick: string): void {
  try {
    if (nick) window.localStorage.setItem(NICKNAME_KEY, nick);
    else window.localStorage.removeItem(NICKNAME_KEY);
  } catch {
    // storage is blocked: nothing to keep
  }
}

/** What a learner is called: the nickname they chose, else the name that came with the account, else the first part of the email. */
export function shownName(user: User | null, cached: string): {name: string; nickname: boolean} {
  const meta = user?.user_metadata ?? {};
  const email = user?.email ?? '';
  const nick = cleanNickname(String(meta.display_name ?? '')) ?? cleanNickname(cached);
  if (nick) return {name: nick, nickname: true};
  const account = typeof meta.name === 'string' ? meta.name.trim() : '';
  return {name: account || email.split('@')[0], nickname: false};
}

/** The greeting calls the learner "Explorer" until they choose a nickname, as long as the account is only a student number. */
export function needsNickname(user: User | null, shown: {nickname: boolean}): boolean {
  return !shown.nickname && isStudentNumber((user?.email ?? '').split('@')[0] ?? '');
}

/** Keeps the nickname on the account, so it follows the learner to every device, and in the browser for the next visit. */
export async function saveNickname(user: User | null, nick: string): Promise<void> {
  writeCache(nick);
  if (!user) return;
  const {createClient} = await import('@/lib/supabase/browser');
  const {error} = await createClient().auth.updateUser({data: {display_name: nick, name: nick}});
  if (error) throw error;
}

/** The learner's nickname and the small editor beside the greeting. */
export function useNickname(user: User | null) {
  const [saved, setSaved] = useState('');
  const [editing, setEditing] = useState(false);
  const shown = shownName(user, saved || readCache());
  const save = useCallback(
    async (raw: string): Promise<boolean> => {
      const nick = cleanNickname(raw);
      if (!nick) return false;
      await saveNickname(user, nick);
      setSaved(nick);
      return true;
    },
    [user]
  );
  return {name: shown.name, nickname: shown.nickname, explorer: needsNickname(user, shown), editing, setEditing, save};
}

/**
 * First-visit state of the intro and the black-gold hub. The browser keeps
 * its own copy (a cookie and localStorage); a signed-in member's copy also
 * lives in the `user_onboarding` table once migration 0006 has been run.
 * That table may not exist in a database yet, so every read and write to it
 * is allowed to fail: the browser's copy stands in and nothing is shown.
 */

export const INTRO_COOKIE = 'qfs_intro';
/** Kept for the moment between leaving the intro and arriving at the hub, so that the hub can appear softly. */
export const ENTER_HUB_KEY = 'qfs_enter_hub';
/** The route a learner chose in scene 03 of the intro. */
export type StudyPath = 'trading' | 'coding' | 'research' | 'undecided';
/** The hub's two spectra: ultraviolet prospecting (dark) or the campfire (lit). */
export type HubMode = 'dark' | 'campfire';

/** Notes that the intro is handing over to the hub. */
export function markEnterHub(): void {
  try {
    window.sessionStorage.setItem(ENTER_HUB_KEY, '1');
  } catch {
    // session storage can be blocked: the hub then simply appears
  }
}

/** True once, when the hub was arrived at from the intro; the note is taken away as it is read. */
export function takeEnterHub(): boolean {
  try {
    if (window.sessionStorage.getItem(ENTER_HUB_KEY) !== '1') return false;
    window.sessionStorage.removeItem(ENTER_HUB_KEY);
    return true;
  } catch {
    return false;
  }
}

const STUDY_PATHS: StudyPath[] = ['trading', 'coding', 'research', 'undecided'];
const STORAGE = {studyPath: 'qfs_study_path', hubMode: 'qfs_hub_mode', sfx: 'qfs_sfx', secrets: 'qfs_secrets', tapeBest: 'qfs_tape_best', hubGuide: 'qfs_hub_guide'} as const;

/** Search engines, link previews and page-speed tools: they are shown the hub and never the intro. */
const SEARCH_BOTS = [
  'googlebot', 'bingbot', 'baiduspider', 'duckduckbot', 'yandexbot', 'applebot', 'sogou', 'bytespider', 'petalbot',
  'slackbot', 'twitterbot', 'linkedinbot', 'whatsapp', 'telegrambot', 'discordbot', 'pinterestbot', 'facebookexternalhit',
  'lighthouse', 'pagespeed', 'gtmetrix', 'pingdom', 'semrushbot', 'ahrefsbot'
];

export function isSearchBot(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  return SEARCH_BOTS.some((bot) => ua.includes(bot));
}

/** PostgREST's own code (PGRST205) and PostgreSQL's (42P01) for a table that does not exist. */
export function isMissingTableError(error: {code?: string; message?: string} | null): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  return /could not find the table|does not exist|schema cache/i.test(error.message ?? '');
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // storage can be unavailable in private browsing
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // the copy in the browser is best effort; the cookie is the one that counts
  }
}

function readStudyPathRaw(): StudyPath | null {
  const value = readStorage(STORAGE.studyPath);
  return STUDY_PATHS.find((path) => path === value) ?? null;
}

export function readStudyPath(): StudyPath | null {
  return readStudyPathRaw();
}

export function saveStudyPath(path: StudyPath): void {
  writeStorage(STORAGE.studyPath, path);
}

/** True once the welcome card of the hub's dark room has been shown. */
export function hasSeenHubGuide(): boolean {
  return readStorage(STORAGE.hubGuide) === 'done';
}

/** Notes that the welcome card of the hub's dark room has been shown, so it is not opened again on its own. */
export function markHubGuideSeen(): void {
  writeStorage(STORAGE.hubGuide, 'done');
}

export type HubPrefs = {mode: HubMode; sfx: boolean; secrets: number[]; tapeBest: number};

export function readHubPrefs(): HubPrefs {
  return {
    mode: readStorage(STORAGE.hubMode) === 'day' ? 'campfire' : 'dark',
    sfx: readStorage(STORAGE.sfx) === 'on',
    secrets: readNumberList(readStorage(STORAGE.secrets)),
    tapeBest: Number(readStorage(STORAGE.tapeBest)) || 0
  };
}

/** Writes the given preferences and returns the whole set as it now stands. */
export function saveHubPrefs(patch: Partial<HubPrefs>): HubPrefs {
  if (patch.mode !== undefined) writeStorage(STORAGE.hubMode, patch.mode === 'campfire' ? 'day' : 'dark');
  if (patch.sfx !== undefined) writeStorage(STORAGE.sfx, patch.sfx ? 'on' : 'off');
  if (patch.secrets !== undefined) writeStorage(STORAGE.secrets, JSON.stringify(patch.secrets));
  if (patch.tapeBest !== undefined) writeStorage(STORAGE.tapeBest, String(patch.tapeBest));
  return readHubPrefs();
}

function readNumberList(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

/**
 * Remembers that this visitor has seen the intro, so the home page opens on
 * the hub from now on. Writes the cookie and localStorage at once, then
 * copies the result to the member's row in the background when they are
 * signed in. Nothing here can fail visibly.
 */
export function markIntroDone(opts: {skipped?: boolean; studyPath?: StudyPath} = {}): void {
  document.cookie = `${INTRO_COOKIE}=done; path=/; max-age=31536000; SameSite=Lax`;
  writeStorage(INTRO_COOKIE, 'done');
  if (opts.studyPath) saveStudyPath(opts.studyPath);
  void syncIntroToAccount(opts);
}

async function syncIntroToAccount(opts: {skipped?: boolean; studyPath?: StudyPath}): Promise<void> {
  try {
    const {createClient} = await import('@/lib/supabase/browser');
    const supabase = createClient();
    const {data} = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return;
    const {error} = await supabase.from('user_onboarding').upsert({
      user_id: user.id,
      intro_completed_at: opts.skipped ? null : new Date().toISOString(),
      intro_skipped: opts.skipped === true,
      study_path: opts.studyPath ?? null,
      updated_at: new Date().toISOString()
    }, {onConflict: 'user_id'});
    // Until migration 0006 has been run the table is missing (42P01 / PGRST205):
    // quiet by design, and the browser's copy stands in.
    if (error && !isMissingTableError(error)) console.debug('[onboarding] cloud sync skipped:', error.message);
  } catch {
    // no account, no network or no table yet: the browser's copy stands in
  }
}

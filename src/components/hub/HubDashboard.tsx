'use client';

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link, usePathname, useRouter} from '@/i18n/navigation';
import OreSpecimen, {ORES} from '@/components/minerals/OreSpecimen';
import useSession from '@/components/useSession';
import {useLearningProgress} from '@/components/progress/useLearningProgress';
import {isAdmin} from '@/lib/session';
import {hasSeenHubGuide, markHubGuideSeen, readHubPrefs, readStudyPath, saveHubPrefs, takeEnterHub} from '@/lib/onboarding';
import {sfx} from '@/lib/sfx';
import {formatPercent} from '@/lib/story-format';
import {useNickname} from '@/lib/profile';
import type {HubLevel} from '@/lib/welcome-data';
import {bindTilt} from '../welcome/storyEngine';
import {applyAmbient, createHubLantern, createTape, knockOre, placePopover, wallVeins, type TapeState} from './hubEngine';
import {HUB_AMBIENT, HUB_ORES, SHELF_KEYS, STRATA} from '../story/palette';
import NicknameEdit from '../profile/NicknameEdit';
import OreVault, {type OreState} from './OreVault';
import SecretMark, {type Secret} from './SecretMark';
import Shelf from './Shelf';
import TapeChallenge from './TapeChallenge';

export type HubModel = {
  levels: HubLevel[];
  tape: number[];
  tapeRange: string;
  oos: {is: number; oos: number};
  codingTotal: number;
  researchTotal: number;
  assignmentCount: number;
};

type Section = (typeof SHELF_KEYS)[number];
type Href = Parameters<typeof Link>[0]['href'];
const IDLE_TAPE: TapeState = {started: false, done: false, waiting: null, streak: 0, best: 0, outcome: null};
const vars = (style: Record<string, string>) => style as CSSProperties;

/** The dark ground of the hub, shown for the instant before the page decides whether to open it. */
export function HubFallback() {
  return <div className="qfs" data-hub="" aria-busy="true" style={{'--bg': '#121110'} as CSSProperties} />;
}

/**
 * The home page: the black-gold cave hub. A display case of obsidian and
 * champagne around the learner's own progress — which lesson comes next, how
 * deep they have mined, and what each part of the platform is for.
 */
export default function HubDashboard({model}: {model: HubModel}) {
  const t = useTranslations('hub');
  const ts = useTranslations('story');
  const tf = useTranslations('footer');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const {session} = useSession();
  const {state, signedIn, progress} = useLearningProgress();
  const nick = useNickname(session?.user ?? null);

  // drawn dark from the first frame; a learner who chose the campfire is brought into the light once their choice is read
  const [dark, setDark] = useState(true);
  const [sfxOn, setSfxOn] = useState(false);
  const [secrets, setSecrets] = useState<number[]>([]);
  const [openSecret, setOpenSecret] = useState<number | null>(null);
  const [selected, setSelected] = useState<Section | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  // the welcome card of the dark room, opened by itself on the first visit
  const [guideOpen, setGuideOpen] = useState(false);
  const guideOpenRef = useRef(false);
  const closeGuideRef = useRef<(switchToCampfire: boolean) => void>(() => {});
  const [vaultSel, setVaultSel] = useState<number | null>(null);
  const [hint, setHint] = useState('');
  const [toast, setToast] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [tape, setTape] = useState<TapeState>(IDLE_TAPE);
  const [best, setBest] = useState(0);

  const lantern = useRef<ReturnType<typeof createHubLantern> | null>(null);
  const tapeEngine = useRef<ReturnType<typeof createTape> | null>(null);
  const timers = useRef<number[]>([]);
  const hintTimer = useRef(0);
  const bestRef = useRef(0);
  const darkRef = useRef(false);
  const selRef = useRef<Section | null>(null);
  const openRef = useRef<number | null>(null);
  const tapeRef = useRef(IDLE_TAPE);
  const callTape = useRef<(dir: 1 | -1) => void>(() => {});

  const secretList = t.raw('secrets') as Secret[];
  const guideItems = t.raw('guide.items') as {i: string; t: string; d: string}[];
  const oreTaps = t.raw('oreTap') as string[];
  // read when an ore is knocked, so a change of language does not rebuild the page
  const oreTapsRef = useRef(oreTaps);
  useEffect(() => {
    oreTapsRef.current = oreTaps;
  }, [oreTaps]);
  const shelfNames = (t.raw('shelf') as {t: string}[]).map((c) => c.t);
  const veins = useMemo(() => wallVeins(model.tape), [model.tape]);

  /* ---------- the learner's own progress ---------- */
  const member = state === 'ready' && signedIn;
  const email = session?.user?.email ?? '';
  const studyPath = readStudyPath();
  const studyLabel = studyPath && studyPath !== 'undecided' ? t(`paths.${studyPath}`) : '';

  /** A level is mined once its gate is passed; it is being mined while it is the learner's current level. */
  const oreState = (i: number): OreState => {
    const level = progress?.levels[i];
    if (!level) return 'todo';
    if (level.status === 'passed') return 'done';
    return level.status === 'in_progress' || progress?.currentLevelId === model.levels[i]?.id ? 'now' : 'todo';
  };
  const oreStates = model.levels.map((_, i) => oreState(i));
  const currentIdx = model.levels.findIndex((level) => level.id === progress?.currentLevelId);
  const focusIdx = currentIdx >= 0 ? currentIdx : model.levels.findIndex((_, i) => oreStates[i] !== 'done');
  const focusLevel = focusIdx >= 0 ? model.levels[focusIdx] : null;
  const openUnits = (focusIdx >= 0 ? progress?.levels[focusIdx]?.units : undefined)?.filter((u) => u.status !== 'unavailable') ?? [];
  const unitsDone = openUnits.filter((u) => u.status === 'passed').length;
  const nextUnitKey = openUnits.find((u) => u.status !== 'passed')?.key ?? openUnits[0]?.key;
  const nextUnit = focusLevel?.units.find((u) => u.key === nextUnitKey) ?? null;
  const unitPct = openUnits.length ? (unitsDone / openUnits.length) * 100 : 0;

  const trackDone = (track: 'coding' | 'research') =>
    (progress?.levels ?? []).reduce((sum, level) => sum + level.units.filter((u) => u.key.startsWith(`${track}-`) && u.status === 'passed').length, 0);

  /** The first unit of a track that has content, wherever in the curriculum it lives. */
  const firstHref = (track: 'trading' | 'coding' | 'research'): Href => {
    for (const level of model.levels) {
      const unit = level.units.find((u) => u.key.startsWith(`${track}-`) && (u.live || u.extension));
      if (unit) return unit.href as Href;
    }
    return '/learn';
  };
  const sectionHref: Record<Section, Href> = {
    trading: firstHref('trading'),
    coding: firstHref('coding'),
    research: firstHref('research'),
    labs: '/learn/lab',
    assign: '/assignments',
    assess: '/me'
  };
  const sectionBadge: Partial<Record<Section, string>> = member
    ? {
        coding: t('badgeCoding', {done: trackDone('coding'), total: model.codingTotal}),
        research: t('badgeResearch', {done: trackDone('research'), total: model.researchTotal})
      }
    : {};

  const showToast = (text: string, ms = 3600) => {
    setToast(text);
    timers.current.push(window.setTimeout(() => setToast(''), ms));
  };

  const setSpectrum = (mode: 'dark' | 'campfire') => {
    setDark(mode === 'dark');
    saveHubPrefs({mode});
    sfx().switchClick(mode === 'dark');
  };

  /** Puts the welcome card away for good; with the lights on when the learner came to study. */
  const closeGuide = (switchToCampfire: boolean) => {
    markHubGuideSeen();
    setGuideOpen(false);
    if (switchToCampfire) setSpectrum('campfire');
  };

  /** The ground takes the colour of a section: the one being pointed at, else the one locked with its diamond. */
  const setAmbient = useCallback((key: Section | null) => {
    const el = root.current;
    if (!el) return;
    applyAmbient(el, key ?? 'default', HUB_AMBIENT);
    if (key) el.dataset.gem = key;
    else delete el.dataset.gem;
  }, []);

  /** Long or short: one press is one answer. A round that is not running yet is dealt first. */
  const tapeCall = (dir: 1 | -1) => {
    const tp = tapeEngine.current;
    if (!tp) return;
    const fresh = !tapeRef.current.started || tapeRef.current.done;
    tp.call(dir);
    if (fresh) sfx().switchClick(true);
  };
  useEffect(() => {
    callTape.current = tapeCall;
  });

  const toggleSection = (key: Section) => {
    const next = selected === key ? null : key;
    setSelected(next);
    setAmbient(next);
    sfx().pluck(SHELF_KEYS.indexOf(key));
    if (next) showToast(t('lockedToast', {name: shelfNames[SHELF_KEYS.indexOf(key)] ?? ''}));
  };

  const pickSecret = (k: number, anchor: HTMLElement) => {
    if (!dark || k >= secretList.length) return;
    if (!secrets.includes(k)) {
      const next = [...secrets, k];
      setSecrets(next);
      saveHubPrefs({secrets: next});
      sfx().crystal(k);
      if (next.length === secretList.length) {
        // the sixth mark: two rings and a shower of sparks in the lamp's two colours, a chord, then the lights come back on
        const lt = lantern.current;
        if (lt) {
          const r = anchor.getBoundingClientRect();
          const ax = r.left + r.width / 2;
          const ay = r.top + r.height / 2;
          lt.lamp.ring(ax, ay);
          timers.current.push(
            window.setTimeout(() => {
              lt.lamp.ring(ax, ay);
              lt.lamp.burst(ax, ay, '#F2E2BA');
              lt.lamp.burst(ax, ay, '#7EE0C3');
            }, 180)
          );
        }
        [0, 2, 5].forEach((note, i) => timers.current.push(window.setTimeout(() => sfx().crystal(note), i * 90)));
        timers.current.push(
          window.setTimeout(() => {
            setOpenSecret(null);
            setSpectrum('campfire');
          }, 1500)
        );
        showToast(t('badgeToast'), 5200);
      }
    }
    setOpenSecret(k);
    const pop = root.current?.querySelector<HTMLElement>('#uvPopover') ?? null;
    requestAnimationFrame(() => pop && placePopover(pop, anchor, anchor.dataset.drop ?? 'up'));
  };

  const renderSecret = (k: number, slotClass: string): ReactNode => (
    <span className={`uv-slot ${slotClass}`} data-slot={k} data-drop={k === 0 ? 'down' : 'up'}>
      <SecretMark k={k} found={secrets.includes(k)} dark={dark} list={secretList} text={secretText(k)} onPick={pickSecret} />
    </span>
  );

  /* ---------- mount: the lantern, the tape, the keyboard ---------- */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pending = timers.current;
    // the intro is one click away at the top of the page
    router.prefetch('/welcome');
    const sound = sfx();
    const unsubscribe = sound.subscribe(setSfxOn);
    setSfxOn(sound.on);
    const prefs = readHubPrefs();
    const startsDark = prefs.mode !== 'campfire';
    setDark(startsDark);
    setSecrets(prefs.secrets);
    bestRef.current = prefs.tapeBest;
    setBest(prefs.tapeBest);
    setAmbient(null);

    const lt = createHubLantern(el);
    lantern.current = lt;
    lt.refresh();
    // the veil is put in place at once, so the dark room never flashes bright
    lt.enter(!startsDark, true);
    // a first visit to the dark room is welcomed, once the page has settled
    if (startsDark && !hasSeenHubGuide()) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      timers.current.push(window.setTimeout(() => setGuideOpen(true), calm ? 0 : 360));
    }
    const tp = createTape(el, model.tape, (next) => {
      setTape(next);
      if (next.done && next.best > bestRef.current) {
        bestRef.current = next.best;
        setBest(next.best);
        saveHubPrefs({tapeBest: next.best});
      }
      if (next.done) {
        if (next.outcome?.win === true) sound.crystal(4);
        else if (next.outcome?.win === false) sound.thud();
        else sound.tick();
      }
    });
    tapeEngine.current = tp;
    tp.layout();

    const onMove = (e: PointerEvent) => lt.point(e.clientX, e.clientY);
    el.addEventListener('pointermove', onMove);
    const onResize = () => {
      lt.resize();
      tp.layout();
      el.querySelectorAll<HTMLElement>('.tilt').forEach(bindTilt);
    };
    window.addEventListener('resize', onResize);
    const onScroll = () => requestAnimationFrame(() => lt.refresh());
    window.addEventListener('scroll', onScroll, {passive: true});

    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      // the welcome card comes first: Esc puts it away, and the tape's L / S wait
      if (guideOpenRef.current) {
        if (e.key === 'Escape') closeGuideRef.current(false);
        return;
      }
      if (e.key === 'Escape') {
        // in order: close a note, leave the ultraviolet spectrum, release a locked section
        if (openRef.current !== null) setOpenSecret(null);
        else if (darkRef.current) setSpectrum('campfire');
        else if (selRef.current) {
          setSelected(null);
          setAmbient(null);
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'l' || k === 's') callTape.current(k === 'l' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);

    // a click on empty ground closes the note and releases the locked section
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      if (openRef.current !== null && !target.closest('#uvPopover, .uv-secret')) setOpenSecret(null);
      if (selRef.current && !target.closest('.shelf-card, .sel-mark')) {
        setSelected(null);
        setAmbient(null);
      }
    };
    el.addEventListener('click', onOutside);

    const ores = [...el.querySelectorAll<HTMLElement>('.hub-ore')];
    const onKnock = (e: Event) => {
      const node = e.currentTarget as HTMLElement;
      const i = Number(node.dataset.ore);
      sound.crystal(i % 6);
      knockOre(node, node.style.getPropertyValue('--c') || ORES[0].g);
      const [x, y] = lt.lamp.lamp();
      lt.lamp.burst(x, y, ORES[HUB_ORES[i]?.ore ?? 0].g);
      setHint(oreTapsRef.current[i] ?? '');
      window.clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setHint(''), 4200);
    };
    ores.forEach((o) => o.addEventListener('click', onKnock));
    el.querySelectorAll<HTMLElement>('.tilt').forEach(bindTilt);

    return () => {
      unsubscribe();
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      el.removeEventListener('click', onOutside);
      ores.forEach((o) => o.removeEventListener('click', onKnock));
      pending.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(hintTimer.current);
      tp.dispose();
      lantern.current = null;
      tapeEngine.current = null;
    };
  }, [model, router, setAmbient]);

  // values the listeners above need, kept current without re-binding them
  useEffect(() => {
    darkRef.current = dark;
    selRef.current = selected;
    openRef.current = openSecret;
    tapeRef.current = tape;
    guideOpenRef.current = guideOpen;
    closeGuideRef.current = closeGuide;
  });

  // the welcome card takes the keyboard while it is open
  useEffect(() => {
    if (guideOpen) root.current?.querySelector<HTMLElement>('#hubGuide .guide-actions .btn')?.focus();
  }, [guideOpen]);

  // the veil follows the spectrum; the first pass is the lantern's own, already in place
  const spectrumSet = useRef(false);
  useEffect(() => {
    if (!spectrumSet.current) {
      spectrumSet.current = true;
      return;
    }
    lantern.current?.enter(!dark);
  }, [dark]);

  // arriving from the intro: the body of the page and its footer surface softly, once
  useLayoutEffect(() => {
    if (!takeEnterHub()) return;
    root.current?.querySelectorAll<HTMLElement>('.hmain, .hfooter').forEach((part) => {
      const done = (e: AnimationEvent) => {
        // only the end of the part's own animation, not of something animating inside it
        if (e.target !== part) return;
        part.classList.remove('hub-enter');
        part.removeEventListener('animationend', done);
      };
      part.classList.add('hub-enter');
      part.addEventListener('animationend', done);
    });
  }, []);

  // the marks and the ores move when the page changes shape
  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => lantern.current?.refresh());
    return () => cancelAnimationFrame(id);
  }, [mapOpen, member, vaultSel, tape.started]);

  const allSecrets = secrets.length === secretList.length;
  const secretText = (k: number) =>
    k === 3 ? t('secrets.3.d', {is: formatPercent(model.oos.is), oos: formatPercent(model.oos.oos)}) : secretList[k]?.d ?? '';

  return (
    <div
      ref={root}
      className="qfs"
      lang={locale}
      data-hub=""
      data-lantern={dark ? 'on' : undefined}
      style={vars({'--bg': '#121110'})}
    >
      <div id="ambient" aria-hidden="true">
        <i className="wash-orb o1" />
        <i className="wash-orb o2" />
        <i className="wash-orb o3" />
      </div>
      <div id="hubCaveLayer" aria-hidden="true">
        <svg id="hubStrata" viewBox="0 0 1000 500" preserveAspectRatio="none">
          {STRATA.map((d, i) => (
            <path key={i} className={i % 2 === 0 ? 'far' : 'near'} d={d} />
          ))}
        </svg>
        <svg id="hubVeins" viewBox="0 0 1000 500" preserveAspectRatio="none">
          {veins.flat().map((v, i) => (
            <path key={i} d={v.d} />
          ))}
        </svg>
        {HUB_ORES.map((o, i) => (
          <button
            type="button"
            key={i}
            className="hub-ore"
            data-ore={i}
            style={vars({
              left: `${o.x}%`,
              top: `${o.y}%`,
              '--s': `${o.s}px`,
              '--rot': `${o.rot}deg`,
              '--dur': `${o.dur}s`,
              '--dl': `${(i * 0.37).toFixed(2)}s`,
              '--c': ORES[o.ore]?.g ?? ORES[0].g
            })}
            aria-label={oreTaps[i]}
          >
            <OreSpecimen kind={ORES[o.ore]?.id ?? 'hex'} />
          </button>
        ))}
      </div>

      <main id="hub">
        <header className="hnav">
          <div className="in">
            <Link href="/" className="logo" aria-label="QFS">
              <i>Q</i>QFS
            </Link>
            <nav className={`hlinks${menuOpen ? ' open' : ''}`} id="hubLinks">
              <Link href="/" className="on">
                {t('navHome')}
              </Link>
              <Link href="/learn">{t('navLearn')}</Link>
              <Link href="/learn/lab">{t('navLabs')}</Link>
              <Link href="/assignments">{t('navAssignments')}</Link>
              <Link href="/me">{t('navMe')}</Link>
              <Link href="/admin" className={isAdmin(session) ? undefined : 'admin-hidden'}>
                {t('navAdmin')}
              </Link>
              {!member && (
                <Link href="/auth" className="pill" id="loginDrawer">
                  {t('login')}
                </Link>
              )}
            </nav>
            <div className="hright">
              <button type="button" className="pill snd" aria-pressed={sfxOn} aria-label={sfxOn ? ts('sndOn') : ts('sndOff')} title={sfxOn ? ts('sndOn') : ts('sndOff')} onClick={() => sfx().toggle()}>
                {sfxOn ? '🔊' : '🔇'}
              </button>
              <button type="button" className="pill" id="caveToggle" aria-pressed={dark} onClick={() => setSpectrum(dark ? 'campfire' : 'dark')}>
                {dark ? t('caveToggleOn') : t('caveToggleOff')}
              </button>
              <button type="button" className="pill lang" aria-label={ts('langAria')} onClick={() => router.replace(pathname, {locale: locale === 'zh' ? 'en' : 'zh'})}>
                <b className={locale === 'zh' ? 'on' : ''}>中文</b>
                <span>/</span>
                <b className={locale === 'en' ? 'on' : ''}>EN</b>
              </button>
              {member ? (
                <Link href="/me" className="avatar" id="avatar" title={email}>
                  {(nick.name || 'Q').charAt(0).toUpperCase()}
                </Link>
              ) : (
                <Link href="/auth" className="pill" id="loginBtn">
                  {t('login')}
                </Link>
              )}
              <button type="button" className="burger" id="burger" aria-label={t('burgerAria')} aria-expanded={menuOpen} aria-controls="hubLinks" onClick={() => setMenuOpen(!menuOpen)}>
                <i />
                <i />
              </button>
            </div>
          </div>
        </header>

        <div className="hmain">
          <div className="hrow">
            <h1 className="greet">
              <span id="greet">
                {member ? t('greetMember', {name: nick.nickname || !nick.explorer ? nick.name : t('explorer')}) : t('greetGuest')}
              </span>
              {member && nick.editing && (
                <NicknameEdit
                  initial={nick.nickname ? nick.name : ''}
                  onSave={nick.save}
                  onClose={() => nick.setEditing(false)}
                  inputClass="nick-input"
                  saveClass="btn sm"
                  cancelClass="btn btn-ghost sm"
                  errorClass="nick-err"
                />
              )}
              {member && !nick.editing && nick.nickname && (
                <button type="button" className="pill nick-edit" id="nickEdit" aria-label={t('editNickname')} title={t('editNickname')} onClick={() => nick.setEditing(true)}>
                  ✎
                </button>
              )}
              {member && !nick.editing && !nick.nickname && nick.explorer && (
                <button type="button" className="pill nick-set" id="nickSet" onClick={() => nick.setEditing(true)}>
                  {t('setNickname')}
                </button>
              )}
              {allSecrets && (
                <span className="explorer-badge" id="explorerBadge">
                  {t('badge')}
                </span>
              )}
              {member && studyLabel && (
                <span className="route" id="route">
                  {studyLabel}
                </span>
              )}
            </h1>
            <Link href="/welcome" className="pill" id="how">
              {t('how')}
            </Link>
            {renderSecret(0, '')}
          </div>

          <div className="focus">
            <span className="shelf-slot">
              <div className="paper-card lift cont" id="continueCard">
                <i className="gold-rim" aria-hidden="true" />
                {member ? (
                  nextUnit ? (
                    <>
                      <h2>{focusLevel?.topic}</h2>
                      <p className="lesson">{nextUnit.title}</p>
                      <div className="pbar" aria-hidden="true">
                        <i style={vars({'--pct': `${unitPct}%`})} />
                      </div>
                      <p>{t('contProgress', {done: unitsDone, total: openUnits.length})}</p>
                      <div className="btns">
                        <Link className="btn sm" href={nextUnit.href as Href}>
                          {t('contBtn')}
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <h2>{t('contAllTitle')}</h2>
                      <p>{t('contAllDesc')}</p>
                      <div className="btns">
                        <Link className="btn sm" href="/learn">
                          {t('contAllBtn')}
                        </Link>
                      </div>
                    </>
                  )
                ) : (
                  <>
                    <h2>{t('guestTitle')}</h2>
                    <p>{t('guestDesc')}</p>
                    <div className="btns">
                      <Link className="btn sm" href="/assessment">
                        {t('guestBtn')}
                      </Link>
                      <Link className="btn btn-ghost sm" href="/learn/trading/basics">
                        {t('guestBtn2')}
                      </Link>
                    </div>
                  </>
                )}
              </div>
              {renderSecret(1, 'cont')}
            </span>

            <OreVault
              levels={model.levels}
              member={member}
              states={oreStates}
              focusIdx={focusIdx}
              unitsDone={unitsDone}
              unitsTotal={openUnits.length}
              mapOpen={mapOpen}
              vaultSel={vaultSel}
              onToggleMap={() => setMapOpen(!mapOpen)}
              onSelect={(i) => {
                setVaultSel(i);
                if (i !== null) sfx().pluck(i);
              }}
              renderSecret={renderSecret}
            />
          </div>

          <Shelf
            hrefs={sectionHref}
            badges={sectionBadge}
            assignmentCount={model.assignmentCount}
            selected={selected}
            onHover={setAmbient}
            onToggle={toggleSection}
            renderSecret={renderSecret}
          />

          <div className="duo">
            <div className="paper-card duo-card lift">
              <i className="gold-rim" aria-hidden="true" />
              <h2>{t('assessTitle')}</h2>
              <p>{t('assessDesc')}</p>
              <Link className="btn sm" href="/assessment">
                {t('assessBtn')}
              </Link>
            </div>
            <TapeChallenge
              tape={tape}
              best={best}
              range={model.tapeRange}
              count={model.tape.length}
              onCall={tapeCall}
              onNext={() => tapeEngine.current?.start()}
              renderSecret={renderSecret}
            />
          </div>
        </div>

        <footer className="hfooter">
          <div className="flinks">
            <Link href="/welcome" id="howFoot">
              {t('howShort')}
            </Link>
            <button type="button" className="linkbtn" onClick={() => showToast(t('aboutTeam'))}>
              {t('aboutTeam')}
            </button>
            {renderSecret(5, '')}
          </div>
          <div className="fright">
            <span>{tf('disclaimer')}</span>
            <br />
            <span>{tf('org')}</span>
          </div>
        </footer>
      </main>

      <canvas id="hubLanternCanvas" className="veil" aria-hidden="true" />
      <div id="lanternHud" hidden={!dark}>
        <span id="lanternCount">{t('lanternCount', {n: secrets.length})}</span>
        <button type="button" className="pill" id="lanternOff" onClick={() => setSpectrum('campfire')}>
          {t('lanternOff')}
        </button>
        <button type="button" className="pill guide-q" aria-label={t('guide.reopenAria')} onClick={() => setGuideOpen(true)}>
          ?
        </button>
      </div>
      <div id="uvPopover" role="tooltip" className={openSecret !== null ? 'on' : undefined} hidden={openSecret === null}>
        {openSecret !== null && (
          <>
            <b>{secretList[openSecret]?.t}</b>
            <span>{secretText(openSecret)}</span>
          </>
        )}
      </div>
      <div id="oreHint" className={hint ? 'on' : undefined} role="status" aria-live="polite" hidden={!hint}>
        {hint}
      </div>
      <div id="toast" className="mono" role="status" aria-live="polite" hidden={!toast}>
        {toast}
      </div>
      {/* 暗室首访说明卡：遮罩上点一下即可关闭，Esc 同样关闭 */}
      <div
        id="hubGuide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hubGuideTitle"
        hidden={!guideOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeGuide(false);
        }}
      >
        <div className="guide-card">
          <i className="gold-rim" aria-hidden="true" />
          <button type="button" className="guide-x" aria-label={t('guide.closeAria')} onClick={() => closeGuide(false)}>
            ×
          </button>
          <p className="guide-kick mono">{t('guide.kick')}</p>
          <h2 id="hubGuideTitle">{t('guide.title')}</h2>
          <p className="guide-intro">{t('guide.intro')}</p>
          <ul className="guide-list">
            {guideItems.map((item, k) => (
              <li className="guide-item" key={k}>
                <i className="guide-ic" aria-hidden="true">
                  {item.i}
                </i>
                <div>
                  <h3>{item.t}</h3>
                  <p>{item.d}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="guide-actions">
            <button type="button" className="btn" onClick={() => closeGuide(false)}>
              {t('guide.ctaExplore')}
            </button>
            <button type="button" className="btn btn-warm" onClick={() => closeGuide(true)}>
              {t('guide.ctaLearn')}
            </button>
          </div>
          <p className="guide-hint">{t('guide.reopenHint')}</p>
        </div>
      </div>
    </div>
  );
}

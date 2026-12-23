'use client';

import {useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {EXECUTIONS, LAB_DEFAULTS, runBacktest, splitSample, type BacktestResult, type Execution, type LabBar, type SplitResult} from '@/lib/backtest';
import {createWheelGestures, type Turn} from './gestures';
import {lerp, turnEase, tween, useReducedMotion} from './motion';
import CostScene from './scenes/CostScene';
import GapScene from './scenes/GapScene';
import IntroScene from './scenes/IntroScene';
import OutroScene from './scenes/OutroScene';
import PickScene from './scenes/PickScene';
import StrategyScene from './scenes/StrategyScene';
import TimingScene from './scenes/TimingScene';
import type {SceneProps} from './scenes/types';
import SiteLink, {isDemoSite} from './site';
import {palette, sceneColours} from './theme';

const CHAPTERS = palette.chapters;
const SCENES: ComponentType<SceneProps>[] = [IntroScene, StrategyScene, TimingScene, GapScene, CostScene, PickScene, OutroScene];
/** One turn of the page glides over this long; a longer jump takes at most twice that. */
const GLIDE_MS = 700;
/** A swipe shorter than this, in pixels, is not a turn. */
const SWIPE_AT = 40;
/** From this width up every scene is one screen high, and the page turns by whole scenes. */
const WIDE = '(min-width: 768px)';

/**
 * A demo of another way to teach: one chapter of the backtest lab in the style
 * of Seeing Theory. Text scrolls on the left; the interactive on the right is
 * swapped for the next one as the reader goes on, and the whole page changes
 * colour from scene to scene. On the platform it is the backtest lab itself;
 * the stand-alone demo site shows it apart from the platform.
 */
export default function SeeingDemo({bars, path}: {bars: LabBar[]; path: string}) {
  const locale = useLocale();
  const t = useTranslations('demo');
  const reduced = useReducedMotion();
  const scroller = useRef<HTMLDivElement | null>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const current = useRef(0);
  // jumping as the effect below sets it up, for the dots and the cards
  const moves = useRef<{jump: (index: number) => void}>({jump: () => {}});
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const chapter = CHAPTERS[active] ?? CHAPTERS[0];

  // the four timings at the default settings, shared by three scenes
  const runs = useMemo(
    () =>
      Object.fromEntries(
        EXECUTIONS.map((execution) => [execution, runBacktest(bars, {...LAB_DEFAULTS, execution})])
      ) as Record<Execution, BacktestResult>,
    [bars]
  );
  // the table over every pair takes about a tenth of a second, so it waits until the first scene is on screen
  const [split, setSplit] = useState<SplitResult | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSplit(splitSample(bars, {costBps: LAB_DEFAULTS.costBps, execution: 'next-open', splitIndex: Math.floor(bars.length / 2)}));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [bars]);

  const jump = useCallback((index: number) => moves.current.jump(index), []);

  // which scene is on screen follows the scroll; on a wide screen the wheel, a
  // swipe and the keys turn the page by whole scenes, so it never rests between two
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let frame = 0;
    // the glide in progress, and the turn waiting for it to end
    let glide: {stop: () => void} | null = null;
    let waiting: Turn = 0;

    const measure = () => {
      frame = 0;
      const line = root.clientHeight * 0.5;
      let scene = 0;
      sections.current.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= line) scene = i;
      });
      current.current = scene;
      setActive(scene);
      const range = root.scrollHeight - root.clientHeight;
      setProgress(range > 0 ? Math.min(1, root.scrollTop / range) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    /** Where one turn in a direction ends: the rest of a scene taller than the window first, then the next scene. */
    const turnEnd = (direction: 1 | -1): number | null => {
      const scenes = sections.current;
      const top = root.scrollTop;
      const view = root.clientHeight;
      let index = 0;
      scenes.forEach((scene, i) => {
        if (scene && scene.offsetTop <= top + 1) index = i;
      });
      const scene = scenes[index];
      if (!scene) return null;
      const start = scene.offsetTop;
      if (direction > 0) {
        if (top + view < start + scene.offsetHeight - 1) return Math.min(start + scene.offsetHeight - view, top + view);
        return scenes[index + 1]?.offsetTop ?? null;
      }
      if (top > start + 1) return Math.max(start, top - view);
      return scenes[index - 1]?.offsetTop ?? null;
    };
    /** Moves the text column to a position; after runs when the move is over. */
    const move = (position: number, after?: () => void) => {
      glide?.stop();
      const limit = root.scrollHeight - root.clientHeight;
      const from = root.scrollTop;
      const to = Math.max(0, Math.min(limit, Math.round(position)));
      const finish = () => {
        glide = null;
        after?.();
      };
      if (reduced || Math.abs(to - from) < 1) {
        root.scrollTop = to;
        finish();
        return;
      }
      const duration = Math.min(2 * GLIDE_MS, (GLIDE_MS * Math.abs(to - from)) / root.clientHeight);
      glide = {
        stop: tween(
          duration,
          (progress) => {
            root.scrollTop = lerp(from, to, progress);
          },
          turnEase,
          () => {
            glide = null;
            finish();
          }
        )
      };
    };
    /** Turns the page one scene; a turn asked for while a glide is on follows it. */
    const turn = (direction: 1 | -1) => {
      if (glide) {
        waiting = direction;
        return;
      }
      waiting = 0;
      const end = turnEnd(direction);
      if (end === null) return;
      move(end, () => {
        const next = waiting;
        waiting = 0;
        if (next) turn(next);
      });
    };
    /** Jumps to a scene: the dots on the right, the cards of the opening screen. */
    const jump = (index: number) => {
      const scene = sections.current[Math.max(0, Math.min(SCENES.length - 1, index))];
      if (!scene) return;
      waiting = 0;
      move(scene.offsetTop);
    };
    moves.current = {jump};

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      const forward = event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ';
      const back = event.key === 'ArrowUp' || event.key === 'PageUp';
      if (!forward && !back) return;
      // a control that uses the key for itself keeps it: an input its arrows, a button its space
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (event.key === ' ' && (tag === 'BUTTON' || tag === 'A'))) return;
      event.preventDefault();
      turn(forward ? 1 : -1);
    };

    // the wheel turns the page on a wide screen; pinch to zoom and a sideways swipe are left to the browser
    const wide = window.matchMedia(WIDE);
    const gestures = createWheelGestures();
    const onWheel = (event: WheelEvent) => {
      if (!wide.matches || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const pixels = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? root.clientHeight : 1;
      const direction = gestures.tick(event.deltaY * pixels, performance.now());
      if (direction) turn(direction);
    };
    // a swipe turns it too; the page no longer follows the finger on a wide screen
    let touch: {x: number; y: number; fingers: number} | null = null;
    const onTouchStart = (event: TouchEvent) => {
      touch = {x: event.touches[0].clientX, y: event.touches[0].clientY, fingers: event.touches.length};
    };
    const onTouchEnd = (event: TouchEvent) => {
      const start = touch;
      const end = event.changedTouches[0];
      touch = null;
      if (!start || start.fingers > 1 || !wide.matches || !end) return;
      const along = start.y - end.clientY;
      const across = end.clientX - start.x;
      if (Math.abs(along) < SWIPE_AT || Math.abs(along) < Math.abs(across)) return;
      turn(along > 0 ? 1 : -1);
    };
    const onTouchCancel = () => {
      touch = null;
    };

    root.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, {passive: false});
    window.addEventListener('touchstart', onTouchStart, {passive: true});
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    measure();
    return () => {
      root.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
      cancelAnimationFrame(frame);
      glide?.stop();
      moves.current = {jump: () => {}};
    };
  }, [reduced]);

  return (
    <div
      className="st-demo fixed inset-0 z-[100]"
      data-dark={chapter.dark ? 'true' : 'false'}
      style={{...sceneColours(chapter), backgroundColor: chapter.bg} as CSSProperties}
    >
      <div ref={scroller} className="st-scroller absolute inset-0 overflow-y-auto">
        {SCENES.map((Scene, i) => (
          <section
            key={i}
            ref={(element) => {
              sections.current[i] = element;
            }}
            id={`st-${CHAPTERS[i].id}`}
            data-active={active === i}
            className="st-section"
          >
            <Scene active={active === i} reduced={reduced} onJump={jump} bars={bars} runs={runs} split={split} />
          </section>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1.5">
        <div
          className="h-full w-full origin-left"
          style={{transform: `scaleX(${progress})`, background: 'var(--st-accent)', transition: 'background-color 0.7s ease-out'}}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-white/40 px-4 py-3 backdrop-blur-md md:bg-transparent md:px-8 md:backdrop-blur-none">
        <div className="pointer-events-auto flex items-center gap-3 text-sm font-bold">
          <span className="st-pill st-pill-badge">{t(isDemoSite ? 'demoBadge' : 'intro.tag')}</span>
          <SiteLink href="/" className="opacity-60 transition-opacity hover:opacity-100">
            QFS
          </SiteLink>
          <span className="opacity-40" aria-hidden="true">
            /
          </span>
          <span>{t('chapter')}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <Link href={path} locale={locale === 'zh' ? 'en' : 'zh'} className="st-btn st-btn-sm">
            {locale === 'zh' ? 'EN' : '中文'}
          </Link>
        </div>
      </div>

      <nav className="absolute right-3 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2.5 md:flex" aria-label={t('chapter')}>
        {SCENES.map((_, i) => (
          <button
            key={i}
            type="button"
            className="st-dot"
            aria-current={active === i}
            aria-label={t(i === 0 ? 'intro.title' : i === SCENES.length - 1 ? 'outro.heading' : `cards.${CHAPTERS[i].id}`)}
            onClick={() => jump(i)}
          />
        ))}
      </nav>
    </div>
  );
}

'use client';

import {useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {EXECUTIONS, LAB_DEFAULTS, runBacktest, splitSample, type BacktestResult, type Execution, type LabBar, type SplitResult} from '@/lib/backtest';
import {useReducedMotion} from './motion';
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

  const jump = useCallback(
    (index: number) => {
      const target = sections.current[Math.max(0, Math.min(SCENES.length - 1, index))];
      target?.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'start'});
    },
    [reduced]
  );

  // which scene is on screen follows the scroll; the arrow keys move between scenes
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let frame = 0;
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
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (event.metaKey || event.ctrlKey || event.altKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return;
      const forward = event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ';
      const back = event.key === 'ArrowUp' || event.key === 'PageUp';
      if (!forward && !back) return;
      event.preventDefault();
      jump(current.current + (forward ? 1 : -1));
    };
    root.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('keydown', onKey);
    measure();
    return () => {
      root.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      cancelAnimationFrame(frame);
    };
  }, [jump]);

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

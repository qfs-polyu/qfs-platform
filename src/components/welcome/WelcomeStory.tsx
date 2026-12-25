'use client';

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {usePathname, useRouter} from '@/i18n/navigation';
import {createWheelGestures} from '@/components/demo/gestures';
import OreSpecimen, {ORES, ORE_KIND, type OreKind} from '@/components/minerals/OreSpecimen';
import {markEnterHub, markIntroDone, readStudyPath, saveStudyPath, type StudyPath} from '@/lib/onboarding';
import type {WelcomeData} from '@/lib/welcome-data';
import {formatHkd, formatPercent} from '@/lib/story-format';
import {sfx} from '@/lib/sfx';
import {veinPath} from '@/lib/veins';
import {
  caveTopoPaths, createCave, createDesk, createRipple, drawFlowLinks, mqDesk, mqReduce, originOf, paintBody, syncFlowLinks
} from './storyEngine';
import {
  CAVE_POS, DEPTH_MARKS, HOOK_BOX, PAL, STATIONS, STEP_COLORS, STRATA, TRACK_COLORS, TRACK_COLOR, TRACK_OF, type Palette
} from '../story/palette';

type Box = {x0: number; x1: number; y0: number; y1: number};
type QCard = {id: string; tag: string; c: keyof typeof ORE_KIND; q: string; to: string; more: string};
type Step = {n: string; s: string; d: string};
type Stamp = {id: number; left: string; top: string; rot: string};
type Origin = {origin?: [number, number] | null; dir?: number};
type Exit = '/' | '/assessment' | '/learn/trading/basics';

/** The five ladders joining the three lines of the metro map. */
const LADDERS = ['M260 84 C 310 84, 400 166, 450 166', 'M450 166 C 500 166, 510 84, 560 84', 'M560 84 C 620 84, 640 166, 690 166', 'M690 166 C 730 166, 750 248, 790 248', 'M790 248 H890'];
/** The three bars of the fee experiment: money made, money paid in fees, money left. */
const BAR_COLORS = ['#1E5C8E', '#C04A2B', '#5B8DB8'];
const PATHS: StudyPath[] = ['trading', 'coding', 'research', 'undecided'];
/** The archive-palette colour of the ore that stands for a section of the platform. */
const oreColor = (section: keyof typeof ORE_KIND): string => ORES.find((ore) => ore.id === ORE_KIND[section])?.c ?? '#A9622B';

/** `M… L…`: the path of an equity curve drawn through a box. */
function curvePath(pts: number[], ymin: number, ymax: number, box: Box): string {
  const span = Math.max(1e-9, ymax - ymin);
  return pts
    .map((v, i) => `${i ? 'L' : 'M'}${(box.x0 + (i / (pts.length - 1)) * (box.x1 - box.x0)).toFixed(1)} ${(box.y1 - ((v - ymin) / span) * (box.y1 - box.y0)).toFixed(1)}`)
    .join(' ');
}

const vars = (style: Record<string, string>) => style as CSSProperties;

/**
 * The seven-scene introduction. One scene fills the screen at a time on a
 * desktop and a single wheel gesture or key turns to the next; on a phone the
 * scenes follow each other down the page. Every number is computed from the
 * platform's own price history and backtest engine.
 */
/** How deep each of the seven scenes lies, in metres, and the ore that stands for it. */
const DESCENT: {depth: number; ore: OreKind}[] = [
  {depth: 0, ore: 'hex'},
  {depth: -80, ore: 'prism'},
  {depth: -160, ore: 'cluster'},
  {depth: -260, ore: 'geode'},
  {depth: -380, ore: 'star'},
  {depth: -450, ore: 'cube'},
  {depth: -500, ore: 'star'}
];
/** The ore that stands for each of the six levels of the metro. */
const LEVEL_ORE: OreKind[] = ['hex', 'cluster', 'cube', 'prism', 'geode', 'star'];

/** The colour the hub gives an ore, for the mini specimens of the intro. */
const oreColorOf = (ore: OreKind) => ORES.find((o) => o.id === ore)?.g ?? ORES[0].g;

/** A small specimen tag in the corner of a card: the ore of the scene, and how deep it lies. */
function OreTag({ore, depth, names, place}: {ore: OreKind; depth: number; names: string[]; place: 'tr' | 'tr-in' | 'bc'}) {
  return (
    <span className={`ore-tag mono ${place}`} aria-hidden="true">
      <span className="ore-mini" style={vars({'--c': oreColorOf(ore)})}>
        <OreSpecimen kind={ore} />
      </span>
      <span>
        {depth}m · {names[ORES.findIndex((o) => o.id === ore)] ?? ''}
      </span>
    </span>
  );
}

export default function WelcomeStory({data, matrix, levelTopics}: {data: WelcomeData; matrix: number[][]; levelTopics: string[]}) {
  const t = useTranslations('welcome');
  const ts = useTranslations('story');
  const th = useTranslations('hub');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);

  const [isDesk, setIsDesk] = useState(true);
  const [scene, setScene] = useState(0);
  const [leaving, setLeaving] = useState<number[]>([]);
  const [leaveDir, setLeaveDir] = useState(1);
  const [fading, setFading] = useState<number | null>(null);
  /** On a phone: the scenes that have scrolled into view, which starts their entrance. */
  const [shown, setShown] = useState<number[]>([]);
  const [pal, setPal] = useState<Palette>(PAL[0]);
  const [hook, setHook] = useState<'yes' | 'no' | null>(null);
  const [chart, setChart] = useState<Box>(HOOK_BOX);
  const [curve, setCurve] = useState(data.peek.points);
  const [bigNumber, setBigNumber] = useState(() => formatPercent(data.peek.total));
  const [bursting, setBursting] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [bp, setBp] = useState(10);
  const [path, setPathState] = useState<StudyPath | null>(null);
  const [step, setStep] = useState(1);
  const [pulse, setPulse] = useState<number | null>(null);
  const [showMatrix, setShowMatrix] = useState(false);
  const [caveFound, setCaveFound] = useState<number[]>([]);
  const [caveLit, setCaveLit] = useState(false);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [pressing, setPressing] = useState(false);
  const [toySay, setToySay] = useState(() => t('deskHint'));
  const [toast, setToast] = useState('');
  const [sfxOn, setSfxOn] = useState(false);

  const chapters = t.raw('chapters') as string[];
  const tips = t.raw('tips') as string[];
  const qcards = t.raw('qcards') as QCard[];
  const steps = t.raw('steps') as Step[];
  const goals = t.raw('goals') as string[];
  const levelNames = t.raw('levels') as string[];
  // what the opening chart does and does not show
  const conds = t.raw('s0conds') as string[];
  // the names the hub gives its six ores, in the order of ORES
  const oreNames = (th.raw('ores') as {n: string}[]).map((o) => o.n);
  const coinSay = t.raw('coinSay') as string[];
  const c1b = t.raw('c1b') as string[];
  const c2b = t.raw('c2b') as string[];

  const shownRef = useRef(0);
  const targetRef = useRef(0);
  const leavingRef = useRef<number[]>([]);
  const hookRef = useRef<'yes' | 'no' | null>(null);
  // what the coin says is read when it is clicked, so a change of language does not rebuild the scene
  const coinSayRef = useRef(coinSay);
  useEffect(() => {
    coinSayRef.current = coinSay;
  }, [coinSay]);
  const caveLitRef = useRef(false);
  const pathRef = useRef<StudyPath | null>(null);
  const timers = useRef<number[]>([]);
  const hookRaf = useRef(0);
  const sayTimer = useRef(0);
  const toastTimer = useRef(0);
  const pulseTimer = useRef(0);
  const pressTimer = useRef(0);
  const stampCount = useRef(0);
  const routeLeft = useRef(false);
  const chartRef = useRef<Box>(HOOK_BOX);
  const ripple = useRef<ReturnType<typeof createRipple> | null>(null);
  const cave = useRef<ReturnType<typeof createCave> | null>(null);

  const topo = useMemo(() => caveTopoPaths(), []);
  // the one vein of the whole intro: the days of 0700.HK, running through the back of every scene
  const backVein = useMemo(() => veinPath(data.tape, 0, 1000, 190, 330), [data.tape]);
  const caveVeins = useMemo(
    () => [veinPath(data.tape.slice(0, 48), 80, 470, 225, 350), veinPath(data.tape.slice(112, 160), 520, 950, 180, 300)],
    [data.tape]
  );

  /* ---------- scene 00: the hook ---------- */
  const values = useMemo(() => [...data.peek.points, ...data.honest.points], [data]);
  const ymin = Math.min(...values) - 0.06;
  const ymax = Math.max(...values) + 0.06;
  const yOf = (v: number, box: Box) => box.y1 - ((v - ymin) / (ymax - ymin)) * (box.y1 - box.y0);
  const lastY = yOf(curve[curve.length - 1], chart);
  const curveD = curvePath(curve, ymin, ymax, chart);

  /** Fits the curve's box to its card, so the chart always fills it. */
  const layoutChart = useCallback(() => {
    const card = root.current?.querySelector<HTMLElement>('.chartcard');
    const svg = root.current?.querySelector<SVGSVGElement>('#hookChart');
    if (!card || !svg || !card.clientWidth) return;
    const vbH = Math.max(140, Math.min(400, card.clientHeight));
    const scale = 800 / card.clientWidth;
    chartRef.current = {x0: 36 * scale, x1: 800 - 24 * scale, y0: 34 * scale, y1: vbH - 18 * scale};
    svg.setAttribute('viewBox', `0 0 800 ${vbH}`);
    setChart(chartRef.current);
  }, []);

  const paintCurve = useCallback(
    (pts: number[]) => {
      const el = root.current;
      if (!el) return;
      const box = chartRef.current;
      const d = curvePath(pts, ymin, ymax, box);
      el.querySelector('#hookPath')?.setAttribute('d', d);
      el.querySelector('#hookArea')?.setAttribute('d', `${d} L${box.x1} ${box.y1} L${box.x0} ${box.y1} Z`);
      const span = ymax - ymin;
      const cy = (box.y1 - ((pts[pts.length - 1] - ymin) / span) * (box.y1 - box.y0)).toFixed(1);
      el.querySelector('#hookDot')?.setAttribute('cy', cy);
      el.querySelector('#hookHalo')?.setAttribute('cy', cy);
    },
    [ymin, ymax]
  );

  /** The answer is given: the curve bends from the peeking run to the honest one. */
  const answer = (v: 'yes' | 'no') => {
    if (hookRef.current) return;
    hookRef.current = v;
    setHook(v);
    sfx().thud();
    setPal(PAL.reveal);
    const from = data.peek.points;
    const to = data.honest.points;
    const dur = mqReduce().matches ? 1 : 900;
    if (!mqReduce().matches) {
      setBursting(false);
      requestAnimationFrame(() => setBursting(true));
    }
    cancelAnimationFrame(hookRaf.current);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      paintCurve(from.map((p, i) => p + (to[i] - p) * e));
      setBigNumber(formatPercent(data.peek.total + (data.honest.total - data.peek.total) * e));
      if (k < 1) hookRaf.current = requestAnimationFrame(tick);
      else setCurve(to);
    };
    hookRaf.current = requestAnimationFrame(tick);
  };

  /* ---------- scene 02: the fee experiment ---------- */
  const atBp = data.fees[bp] ?? data.fees[0];
  // the bars share one fixed scale across the whole slider, so the "before fees" bar never moves
  const barMax = Math.max(...data.fees.map((f) => Math.max(Math.abs(f.gross), f.cost, Math.abs(f.ret))));
  const guesses = [data.feeHkd50 / 10, data.feeHkd50, data.feeHkd50 * 10];
  const capital = data.capital.toLocaleString('en-HK');
  const feeHkd = atBp.cost * data.capital;
  const feeBarLabel = `${(atBp.cost * 100).toFixed(1)}%${locale === 'zh' ? `（${formatHkd(feeHkd)}）` : ` (${formatHkd(feeHkd)})`}`;
  const bars: [string, number, string][] = [
    [t('bGross'), Math.abs(atBp.gross), formatPercent(atBp.gross)],
    [t('bFee'), atBp.cost, feeBarLabel],
    [t('bNet'), Math.abs(atBp.ret), formatPercent(atBp.ret)]
  ];

  /* ---------- scene 03: the route ---------- */
  const palFor = (n: number): Palette => {
    if (n === 0 && hookRef.current) return PAL.reveal;
    if (n === 1 && caveLitRef.current) return PAL.caveLit;
    const p = pathRef.current;
    if (n === 3 && p && p !== 'undecided') return {...PAL[3], wash: TRACK_COLOR[p].w};
    return PAL[String(n) as '0' | '1' | '2' | '3' | '4' | '5' | '6'];
  };

  const pathName = (k: StudyPath) =>
    k === 'trading' ? t('pathTrading') : k === 'coding' ? t('pathCoding') : k === 'research' ? t('pathResearch') : t('pathUndecided');

  /** Chooses a goal, or clears it when the same one is chosen again. */
  const choosePath = (k: StudyPath) => {
    const next = pathRef.current === k ? null : k;
    pathRef.current = next;
    setPathState(next);
    saveStudyPath(next ?? 'undecided');
    if (shownRef.current === 3) setPal(palFor(3));
  };

  /* ---------- scene 04: the ecosystem ---------- */
  const setStepAt = (k: number) => {
    const next = Math.max(1, Math.min(6, k));
    setStep(next);
    setShowMatrix(false);
    sfx().pluck(next - 1);
    window.clearTimeout(pulseTimer.current);
    setPulse(next - 1);
    pulseTimer.current = window.setTimeout(() => setPulse(null), 760);
  };

  /* ---------- scene 05: the journal ---------- */
  const stampAt = useCallback(() => {
    if (!mqReduce().matches) {
      setPressing(false);
      requestAnimationFrame(() => setPressing(true));
    }
    sfx().stamp();
    const n = stampCount.current++;
    const next: Stamp = {
      id: n,
      left: `${(6 + (n % 3) * 31 + (Math.random() * 9 - 4.5)).toFixed(1)}%`,
      top: `${(Math.random() * 12).toFixed(1)}px`,
      rot: `${(Math.random() * 24 - 12).toFixed(1)}deg`
    };
    setStamps((old) => [...old, next].slice(-3));
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => setPressing(false), 600);
  }, []);

  const showToast = (text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3600);
  };

  /* ---------- moving between scenes ---------- */
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const goTo = useCallback((target: number, o: Origin = {}) => {
    if (!mqDesk().matches) return;
    const n = Math.max(0, Math.min(6, target));
    const cur = targetRef.current;
    if (n === cur && leavingRef.current.length === 0) return;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    ripple.current?.stop();
    const dir = o.dir ?? (n >= cur ? 1 : -1);
    const from = [...new Set([shownRef.current, ...leavingRef.current])].filter((k) => k !== n);
    targetRef.current = n;
    leavingRef.current = from;
    setLeaveDir(dir);
    setLeaving(from);
    const next = palFor(n);
    if (mqReduce().matches) {
      // less motion: a plain fade instead of the water-colour ripple
      later(() => {
        shownRef.current = n;
        setScene(n);
        setPal(next);
        setFading(n);
      }, 180);
      later(() => {
        setFading(null);
        leavingRef.current = [];
        setLeaving([]);
      }, 400);
    } else {
      ripple.current?.start(o.origin ?? null, next, dir);
      later(() => {
        shownRef.current = n;
        setScene(n);
        setPal(next);
      }, 240);
      later(() => {
        leavingRef.current = [];
        setLeaving([]);
      }, 400);
    }
    // reaching the last scene counts as having seen the whole intro
    if (n === 6) markIntroDone();
  }, []);

  /** Marks the intro as seen and leaves it for a real page behind a curtain of obsidian and champagne. */
  const leaveTo = (href: Exit, skipped: boolean) => {
    if (routeLeft.current) return;
    routeLeft.current = true;
    markIntroDone({skipped, studyPath: pathRef.current ?? undefined});
    const curtain = mqReduce().matches ? null : root.current?.querySelector<HTMLElement>('#exitCurtain');
    curtain?.classList.add('go');
    if (href === '/') markEnterHub();
    // the curtain has covered the screen by the time the next page takes over
    window.setTimeout(() => router.push(href), curtain ? 200 : 0);
  };

  /* ---------- everything that runs for as long as the intro is mounted ---------- */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // the three doors out of the intro are already loading
    router.prefetch('/');
    router.prefetch('/assessment');
    router.prefetch('/learn/trading/basics');
    const sound = sfx();
    const unsubscribe = sound.subscribe(setSfxOn);
    setSfxOn(sound.on);
    pathRef.current = readStudyPath();
    setPathState(pathRef.current);

    const rip = createRipple(el);
    ripple.current = rip;
    rip.setViewBox();
    const cv = createCave(el, data.tape);
    cave.current = cv;
    cv.refresh();
    const desk = createDesk(el, {
      onCoin() {
        sound.coin();
        window.clearTimeout(sayTimer.current);
        setToySay('…');
        sayTimer.current = window.setTimeout(() => {
          const say = coinSayRef.current;
          setToySay(say.length ? `“${say[Math.floor(Math.random() * say.length)]}”` : '');
        }, mqReduce().matches ? 0 : 900);
      },
      onFlip() {
        sound.tick();
      }
    });

    const scenes = [...el.querySelectorAll<HTMLElement>('.scene')];
    const caveStage = el.querySelector<HTMLElement>('#caveStage');
    const onResize = () => {
      rip.setViewBox();
      layoutChart();
      if (shownRef.current === 4) requestAnimationFrame(() => drawFlowLinks(el.querySelector('#flowLinks'), el.querySelector('#flow')));
      cv.resize();
      cv.refresh();
      desk.measure();
    };
    // on a phone the scenes follow each other; each starts when it scrolls into view
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const k = scenes.indexOf(en.target as HTMLElement);
        if (k < 0) return;
        if (en.isIntersecting) setShown((old) => (old.includes(k) ? old : [...old, k]));
        if (en.intersectionRatio >= 0.55) {
          shownRef.current = k;
          targetRef.current = k;
          setPal(palFor(k));
          if (k === 6) markIntroDone();
        }
      });
    }, {threshold: [0.15, 0.55]});

    const deskMq = mqDesk();
    const onDeskChange = () => {
      setIsDesk(deskMq.matches);
      onResize();
      const k = targetRef.current;
      // on a desk the scenes lie on top of each other, so every one of them would count as in view
      if (deskMq.matches) {
        io.disconnect();
        shownRef.current = k;
        setScene(k);
      } else {
        setShown((old) => (old.includes(k) ? old : [...old, k]));
        scenes.forEach((s) => io.observe(s));
      }
    };
    if (!deskMq.matches) scenes.forEach((s) => io.observe(s));
    deskMq.addEventListener('change', onDeskChange);
    window.addEventListener('resize', onResize);

    // the wheel: one gesture of a trackpad or mouse turns one scene, never two
    const gestures = createWheelGestures();
    let lockUntil = 0;
    const onWheel = (e: WheelEvent) => {
      if (!deskMq.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const sc = scenes[shownRef.current];
      if (sc && sc.scrollHeight > sc.clientHeight + 2) {
        // a scene taller than the screen scrolls first
        if (e.deltaY > 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2) return;
        if (e.deltaY < 0 && sc.scrollTop > 2) return;
      }
      e.preventDefault();
      const px = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1);
      const now = performance.now();
      const turn = gestures.tick(px, now);
      // a gesture in the middle of a transition is swallowed, never queued
      if (now < lockUntil) return;
      if (turn) {
        lockUntil = now + 780;
        goTo(targetRef.current + turn, {dir: turn});
      }
    };
    el.addEventListener('wheel', onWheel, {passive: false});

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.target as HTMLElement).closest?.('input, textarea, select, a, button')) return;
      const dir: Record<string, number> = {ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1};
      const d = dir[e.key];
      if (!d) return;
      e.preventDefault();
      goTo(targetRef.current + d, {dir: d});
    };
    window.addEventListener('keydown', onKey);

    const chartCard = el.querySelector('.chartcard');
    const ro = chartCard ? new ResizeObserver(() => layoutChart()) : null;
    if (chartCard) ro?.observe(chartCard);
    const ro2 = caveStage ? new ResizeObserver(() => cv.refresh()) : null;
    if (caveStage) ro2?.observe(caveStage);

    const onPointer = (e: PointerEvent) => cv.point(e.clientX, e.clientY);
    caveStage?.addEventListener('pointermove', onPointer);
    const onFocusIn = (e: FocusEvent) => {
      const node = (e.target as HTMLElement).closest?.('.cave-node');
      if (node) cv.aimAt([...el.querySelectorAll('.cave-node')].indexOf(node as HTMLElement));
    };
    el.querySelector<HTMLElement>('#caveNodes')?.addEventListener('focusin', onFocusIn);

    // the fallback: anything clickable sounds like a soft tap
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('button:not(:disabled), a, [role="button"], .opt, .chip') && performance.now() - sound.last > 120) {
        sound.tap();
      }
    };
    el.addEventListener('click', onClick);

    layoutChart();
    requestAnimationFrame(layoutChart);

    // scene 05: a click anywhere on the open page, the stamp tray included, stamps the page
    const page = el.querySelector<HTMLElement>('#pageLeft');
    const onStamp = (e: MouseEvent) => {
      if ((e.target as Element).closest('button, a')) return;
      stampAt();
    };
    page?.addEventListener('click', onStamp);

    return () => {
      unsubscribe();
      deskMq.removeEventListener('change', onDeskChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      el.removeEventListener('wheel', onWheel);
      caveStage?.removeEventListener('pointermove', onPointer);
      el.removeEventListener('click', onClick);
      page?.removeEventListener('click', onStamp);
      io.disconnect();
      ro?.disconnect();
      ro2?.disconnect();
      [timers.current, [sayTimer.current, toastTimer.current, pulseTimer.current, pressTimer.current]].forEach((list) =>
        list.forEach((id) => window.clearTimeout(id))
      );
      cancelAnimationFrame(hookRaf.current);
      rip.stop();
      cv.leave();
      desk.dispose();
    };
  }, [data, goTo, layoutChart, paintCurve, router, stampAt]);

  /* ---------- reactions to what is on screen ---------- */
  // the cave's veil is drawn only while the cave is on screen
  useEffect(() => {
    const cv = cave.current;
    if (!cv) return;
    if (isDesk ? scene === 1 : shown.includes(1)) cv.enter(caveLit);
    else cv.leave();
  }, [scene, isDesk, caveLit, shown]);

  // the ink links of the ecosystem map follow the layout
  useLayoutEffect(() => {
    if (scene === 4 && !showMatrix) {
      const id = requestAnimationFrame(() =>
        drawFlowLinks(root.current?.querySelector('#flowLinks') ?? null, root.current?.querySelector('#flow') ?? null)
      );
      return () => cancelAnimationFrame(id);
    }
  }, [scene, showMatrix, step, locale, isDesk]);
  useLayoutEffect(() => {
    syncFlowLinks(root.current?.querySelector('#flowLinks') ?? null, step);
  }, [step, scene, showMatrix, locale]);

  useEffect(() => {
    paintBody(pal.bg);
  }, [pal.bg]);

  /* ---------- the cave's controls ---------- */
  const collectCave = (i: number) => {
    if (caveFound.includes(i)) return;
    sfx().crystal(caveFound.length);
    cave.current?.burst(i, oreColor(qcards[i].c));
    const next = [...caveFound, i];
    setCaveFound(next);
    if (next.length === CAVE_POS.length) {
      cave.current?.lamp.ring(...cave.current.lamp.lamp());
      // the last of the four ores is enough to light the cave by itself, unless the lamp is already on
      timers.current.push(
        window.setTimeout(() => {
          if (caveLitRef.current) return;
          caveLitRef.current = true;
          setCaveLit(true);
          if (shownRef.current === 1) setPal(PAL.caveLit);
          sfx().switchClick(true);
        }, 650)
      );
    }
  };

  const toggleCaveLight = () => {
    const lit = !caveLitRef.current;
    caveLitRef.current = lit;
    setCaveLit(lit);
    sfx().switchClick(lit);
    if (shownRef.current === 1) setPal(palFor(1));
  };

  const resetCave = () => {
    setCaveFound([]);
    caveLitRef.current = false;
    setCaveLit(false);
    if (shownRef.current === 1) setPal(palFor(1));
  };

  /* ---------- what is on screen ---------- */
  const sfxLabel = sfxOn ? ts('sndOn') : ts('sndOff');
  // the depth of the scene being read, shown with its chapter
  const here = DESCENT[scene] ?? DESCENT[0];
  const chapter = `${String(scene + 1).padStart(2, '0')} / 07 · ${here.depth}m · ${chapters[scene]}`;
  const caveDone = caveFound.length;
  const pathSet = !!path && path !== 'undecided';
  const cur = steps[step - 1];
  const isActive = (k: number) => (isDesk ? k === scene : shown.includes(k));
  const sceneCls = (k: number) =>
    `scene sc${k}${k === 1 && caveLit ? ' lit' : ''}${isActive(k) ? ' is-active' : ''}${leaving.includes(k) ? ' is-leaving' : ''}${fading === k ? ' is-fading' : ''}`;
  const leaveStyle = vars({'--ly': leaveDir > 0 ? '-12px' : '12px'});
  const sectionProps = (k: number) => ({
    className: sceneCls(k),
    style: leaving.includes(k) ? leaveStyle : undefined,
    inert: isDesk && k !== scene
  });

  return (
    <div
      ref={root}
      className="qfs"
      lang={locale}
      data-dark={pal.dark ? '' : undefined}
      style={vars({'--bg': pal.bg, '--accent': pal.accent, '--wash': pal.wash, '--shade': pal.shade})}
    >
      <div id="ambient" aria-hidden="true">
        <i className="wash-orb o1" />
        <i className="wash-orb o2" />
        <i className="wash-orb o3" />
      </div>
      {/* 地质剖面背景：极淡的岩层剪影，和一条贯穿页背的 0700.HK 石英矿脉 */}
      <div id="storyCaveBg" aria-hidden="true">
        <svg className="story-strata" viewBox="0 0 1000 500" preserveAspectRatio="none">
          {STRATA.map((d, i) => (
            <path key={i} className={i < 2 ? 'far' : 'near'} d={d} />
          ))}
        </svg>
        <svg className="story-vein" viewBox="0 0 1000 500" preserveAspectRatio="none">
          <path d={backVein.d} />
        </svg>
      </div>

      <main id="stage" aria-label={t('stageAria')}>
        {/* 00 · the cover hook */}
        <section {...sectionProps(0)}>
          <div className="wrap w860">
            <p className="kick st">{t('s0kick')}</p>
            <h1 className="st d1">{t.rich('s0title', {peek: formatPercent(data.peek.total), em: (c) => <em>{c}</em>, br: () => <br />})}</h1>
            <p className="sub st d1">{t('s0sub')}</p>
            {/* 前提条件：三条等宽的前提胶囊，提醒这段曲线只是样本内的历史拟合 */}
            <div className="hook-conds mono st d2">
              {conds.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
            <div className="paper-card chartcard st d3">
              <OreTag ore={DESCENT[0].ore} depth={DESCENT[0].depth} names={oreNames} place="bc" />
              <div className="bignum mono" id="bignum">
                {bigNumber}
              </div>
              <span className="range mono">{t('s0range')}</span>
              <svg id="hookChart" viewBox="0 0 800 310" role="img" aria-label={t('hookAria')}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" style={{stopColor: 'var(--accent)', stopOpacity: 0.3}} />
                    <stop offset="1" style={{stopColor: 'var(--accent)', stopOpacity: 0}} />
                  </linearGradient>
                </defs>
                <line id="hookBase" x1={chart.x0} x2={chart.x1} y1={chart.y1} y2={chart.y1} strokeDasharray="3 7" strokeWidth="1.5" strokeLinecap="round" />
                <path id="hookArea" fill="url(#areaGrad)" d={`${curveD} L${chart.x1} ${chart.y1} L${chart.x0} ${chart.y1} Z`} />
                <path id="hookPath" fill="none" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" d={curveD} />
                <circle id="hookHalo" cx={chart.x1} cy={lastY} r="6" fill="none" strokeWidth="2" />
                <circle id="hookDot" cx={chart.x1} cy={lastY} r="5.5" />
                <text className="axl" id="hookBaseLabel" x={chart.x1} y={chart.y1 - 8} textAnchor="end">
                  {t('s0base')}
                </text>
              </svg>
              <p className="cap" id="hookCap">
                {hook ? t('s0capHonest', {honest: formatPercent(data.honest.total)}) : ''}
              </p>
              <span id="burst" className={bursting ? 'go' : ''} onAnimationEnd={() => setBursting(false)} />
            </div>
            <div className="choice st d2" id="s0choice" hidden={!!hook}>
              <button type="button" className="btn" id="yes" onClick={() => answer('yes')}>
                {t('s0yes')}
              </button>
              <button type="button" className="btn btn-ghost" id="no" onClick={() => answer('no')}>
                {t('s0no')}
              </button>
            </div>
            <div className="paper-card reveal" id="s0reveal" hidden={!hook}>
              <p className="picked" id="s0picked">
                {hook === 'yes' ? t('s0pickedYes') : t('s0pickedNo')}
              </p>
              <p className="truth">{t.rich('s0truth', {honest: formatPercent(data.honest.total), b: (c) => <b>{c}</b>})}</p>
              {/* 过拟合提示：同一条策略在没见过的数据上的真实成绩 */}
              <p className="overfit">
                {t.rich('s0overfit', {is: formatPercent(data.oos.is), oos: formatPercent(data.oos.oos), b: (c) => <b>{c}</b>})}
              </p>
              <p className="teach">{t('s0teach')}</p>
              <button type="button" className="btn" id="s0next" onClick={(e) => goTo(1, {origin: originOf(e)})}>
                {t('s0next')}
              </button>
            </div>
          </div>
        </section>

        {/* 01 · the market cave */}
        <section {...sectionProps(1)}>
          <div className="wrap cavewrap">
            <div className="narr">
              <p className="kick st">{t('s1kick')}</p>
              <h1 className="st d1">{t('s1title')}</h1>
              <p className="sub st d2">{t('s1sub')}</p>
            </div>
            <div className="cave-stage st d3" id="caveStage">
              <div className="cave-wall" aria-hidden="true">
                <svg className="cave-strata" id="caveStrata" viewBox="0 0 1000 500" preserveAspectRatio="none">
                  {STRATA.map((d, i) => (
                    <path key={i} className={i % 2 === 0 ? 'far' : 'near'} d={d} />
                  ))}
                </svg>
                <svg className="cave-topo" id="caveTopo" viewBox="0 0 1000 500" preserveAspectRatio="none">
                  {topo.map((d) => (
                    <path key={d} d={d} />
                  ))}
                  {caveVeins.map((v, i) => (
                    <path key={`vein${i}`} id={`vein${i}`} className="vein" d={v.d} style={{'--glow': 0} as CSSProperties} />
                  ))}
                </svg>
                <div className="cave-graffiti a">
                  <span className="g-main">SR = (R<sub>p</sub> − R<sub>f</sub>) / σ<sub>p</sub></span>
                  <span className="g-note">{t('gA')}</span>
                </div>
                <div className="cave-graffiti b">
                  <svg className="g-doodle" viewBox="0 0 132 50" aria-hidden="true">
                    <path d="M4 38 C 26 38, 38 24, 58 24 S 96 14, 128 8" fill="none" stroke="#F5C97B" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
                    <path d="M4 16 C 28 22, 40 34, 62 30 S 100 26, 128 32" fill="none" stroke="#7EE0C3" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
                    <circle cx="59" cy="27" r="8" fill="none" stroke="#FAF5EC" strokeWidth="1.2" strokeDasharray="2 3" />
                    <text x="104" y="47" fill="#F5C97B" fontSize="8" fontFamily="monospace">
                      {data.symbol}
                    </text>
                  </svg>
                  <span className="g-note">{t('gB')}</span>
                </div>
              </div>
              <canvas id="caveCanvas" aria-hidden="true" />
              <div className="cave-depth" id="caveDepth" aria-hidden="true">
                {DEPTH_MARKS.map(([dy]) => (
                  <i key={`tick${dy}`} style={vars({'--y': `${dy}%`})} />
                ))}
                {DEPTH_MARKS.map(([dy, d]) => (
                  <span key={d} className="d-lab mono" data-d={d} style={vars({'--y': `${dy}%`})}>
                    −{d}m
                  </span>
                ))}
                <span className="d-read mono" id="depthRead" style={vars({'--dy': '4%'})}>
                  −20m
                </span>
              </div>
              <div className="cave-bar">
                <span className="pill cave-count" id="caveCount" aria-live="polite">
                  {t('caveCount', {n: caveDone})}
                </span>
                <button type="button" className="pill cave-count" id="caveReset" hidden={caveDone < CAVE_POS.length} onClick={resetCave}>
                  {t('caveReset')}
                </button>
                <button type="button" className="btn sm" id="caveLight" onClick={toggleCaveLight}>
                  {caveLit ? t('caveLightOff') : t('caveLightOn')}
                </button>
              </div>
              <div id="caveNodes">
                {qcards.map((c, i) => {
                  const [x, y, side, v] = CAVE_POS[i];
                  const found = caveFound.includes(i);
                  return (
                    <button
                      type="button"
                      key={c.id}
                      className={`cave-node${found ? ' found' : ''}`}
                      data-node={i}
                      data-side={side}
                      data-v={v}
                      data-near="0"
                      style={vars({'--x': `${x}%`, '--y': `${y}%`, '--c': oreColor(c.c), '--near': '0'})}
                      aria-pressed={found}
                      aria-label={`${c.id} · ${c.tag} · ${c.q}`}
                      onClick={() => collectCave(i)}
                    >
                      <span className="spark" aria-hidden="true">
                        <OreSpecimen kind={ORE_KIND[c.c]} />
                      </span>
                      <span className="cave-card">
                        <span className="qtop mono">
                          <span className="no">{c.id}</span>
                          <span className="tag">
                            <i />
                            {c.tag}
                          </span>
                        </span>
                        <span className="q">{c.q}</span>
                        <span className="more">
                          <span>
                            <b>{c.to} →</b>
                            {c.more}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="cave-hint mono" id="caveHint" hidden={caveLit || caveDone > 0}>
                <span className="only-desk">{t('caveHintDesk')}</span>
                <span className="only-touch">{t('caveHintTouch')}</span>
              </p>
            </div>
          </div>
        </section>

        {/* 02 · the fee experiment */}
        <section {...sectionProps(2)}>
          <div className="wrap w980 bench">
            <div className="bench-top">
              <div className="narr">
                <p className="kick st">{t('s2kick')}</p>
                <h1 className="st d1">{t('s2title')}</h1>
                <p className="sub st d2">{t('s2sub')}</p>
                <p className="note mono st d2">{t('s2note')}</p>
              </div>
              <div className="paper-card guess st d2" id="guessCard">
                <OreTag ore={DESCENT[2].ore} depth={DESCENT[2].depth} names={oreNames} place="tr" />
                <p className="kick">{t('s2guessKick')}</p>
                <p className="guessq">{t('s2guessQ', {changes: data.changes, capital})}</p>
                <div className="opts" id="guessOpts" role="group" aria-label={t('guessAria')}>
                  {guesses.map((g, i) => (
                    <button
                      type="button"
                      key={i}
                      className={`opt${guess === null ? '' : i === 1 ? ' right' : ' dim'}`}
                      disabled={guess !== null}
                      onClick={() => {
                        setGuess(i);
                        if (i === 1) sfx().crystal(3);
                        else sfx().thud();
                      }}
                    >
                      {formatHkd(g)}
                    </button>
                  ))}
                </div>
                <p className="fb" id="guessFb" aria-live="polite">
                  {guess === null ? '' : guess === 1 ? t('s2right') : t('s2wrong')}
                </p>
              </div>
            </div>
            <div className="paper-card bench-bottom st d3">
              <div className="bench-left">
                <div className="sliderrow">
                  <label htmlFor="fee">{t('s2slider')}</label>
                  <input
                    type="range"
                    id="fee"
                    min="0"
                    max="50"
                    step="1"
                    value={bp}
                    style={vars({'--p': `${(bp / 50) * 100}%`})}
                    onChange={(e) => {
                      setBp(Number(e.target.value));
                      sfx().tick();
                    }}
                  />
                  <output className="mono" id="feeOut" htmlFor="fee">
                    {bp} bp
                  </output>
                </div>
                <p className="tiny mono">{t('s2trades', {changes: data.changes, capital})}</p>
                <div className="stats">
                  <div className="stat">
                    <span>{t('mGross')}</span>
                    <b id="vGross">{formatPercent(atBp.gross)}</b>
                  </div>
                  <div className="stat">
                    <span>{t('mFee')}</span>
                    <b id="vFee">{formatHkd(feeHkd)}</b>
                  </div>
                  <div className="stat">
                    <span>{t('mNet')}</span>
                    <b id="vNet">{formatPercent(atBp.ret)}</b>
                  </div>
                </div>
              </div>
              <div className="bench-right">
                <div className="bars" id="bars">
                  {bars.map(([name, v, label], i) => (
                    <div key={name} className="bar" style={vars({'--bc': BAR_COLORS[i]})}>
                      <span className="val mono">{label}</span>
                      <span className="col">
                        <i style={{height: `${Math.max(6, (v / barMax) * 100).toFixed(1)}%`}} />
                      </span>
                      <span>{name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03 · the three tracks */}
        <section {...sectionProps(3)}>
          <div className="wrap w1040 spread">
            <div className="center">
              <p className="kick st">{t('s3kick')}</p>
              <h1 className="st d1">{t('s3title')}</h1>
              <p className="sub st d2" id="s3sub">
                {path ? pathName(path) : t('s3sub')}
              </p>
            </div>
            <div className="paper-card metrocard st d3">
              <svg id="metro" viewBox="0 0 1000 306" role="img" aria-label={t('metroAria')} className={path === 'undecided' ? 'allpaths' : pathSet ? ' haspath' : ''}>
                <path id="ln-trading" className={`ln${path === 'trading' ? ' on' : ''}`} stroke={TRACK_COLOR.trading.a} d="M120 84 H720" />
                <path id="ln-coding" className={`ln${path === 'coding' ? ' on' : ''}`} stroke={TRACK_COLOR.coding.a} d="M300 166 H800" />
                <path id="ln-research" className={`ln${path === 'research' ? ' on' : ''}`} stroke={TRACK_COLOR.research.a} d="M560 248 H920" />
                {LADDERS.map((d, i) => (
                  <path
                    key={i}
                    className={`lad${pathSet && (path === 'research' ? i === 3 || i === 4 : TRACK_OF[i] === path && TRACK_OF[i + 1] === path) ? ' on' : ''}`}
                    data-lad={i}
                    d={d}
                  />
                ))}
                <text className="tname" x="726" y="88" fill={TRACK_COLOR.trading.a}>
                  {t('tnTrading')}
                </text>
                <text className="tname" x="806" y="170" fill={TRACK_COLOR.coding.a}>
                  {t('tnCoding')}
                </text>
                <text className="tname" x="560" y="232" fill={TRACK_COLOR.research.a}>
                  {t('tnResearch')}
                </text>
                <g id="stations">
                  {STATIONS.map(([x, y, track, k]) => {
                    const on = !!path && (path === 'undecided' || TRACK_OF[k] === path);
                    return (
                      <g key={k}>
                        <circle className={`st${on ? ' on' : ''}`} cx={x} cy={y} r="15" stroke={TRACK_COLOR[track].a} data-st={k} />
                        <text className={`lid${on ? ' on' : ''}`} x={x} y={y + 4} data-st={k}>
                          L{k}
                        </text>
                        <text className={`topic${on ? ' on' : ''}`} x={x} y={track === 'trading' ? y - 27 : y + 38} data-st={k}>
                          {levelNames[k]}
                        </text>
                        {/* 每个等级站旁的迷你矿石，提前呼应首页的矿石收藏室 */}
                        <foreignObject className="st-ore ore-mini" x={x - 7} y={track === 'trading' ? y + 22 : y - 38} width="14" height="14" aria-hidden="true" style={vars({'--c': oreColorOf(LEVEL_ORE[k] ?? 'hex')})}>
                          <OreSpecimen kind={LEVEL_ORE[k] ?? 'hex'} />
                        </foreignObject>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
            <div className="chips st d2" id="goals">
              {PATHS.map((k, i) => (
                <button type="button" key={k} className={`chip${path === k ? ' on' : ''}`} data-path={k} aria-pressed={path === k} onClick={() => choosePath(k)}>
                  {goals[i]}
                </button>
              ))}
            </div>
            <p className="saved mono st d2" id="s3saved" aria-live="polite">
              {pathSet ? t('s3saved') : ''}
            </p>
          </div>
        </section>

        {/* 04 · how the six modules work together */}
        <section {...sectionProps(4)}>
          <div className="wrap split-e">
            <div className="narr">
              <p className="kick st">{t('s4kick')}</p>
              <h1 className="st d1">{t.rich('s4title', {br: () => <br />})}</h1>
              <p className="sub st d2">{t('s4sub')}</p>
              <div className="paper-card detail st d2" id="s4detail">
                <p className="kick" id="s4stepLabel">
                  {t('s4step')} 0{step} / 06
                </p>
                <h3 id="s4name">
                  {cur.n}
                </h3>
                <p id="s4desc">{cur.d}</p>
              </div>
              <div className="row st d2">
                <button type="button" className="btn btn-ghost sm" id="s4prev" disabled={step === 1} onClick={() => setStepAt(step - 1)}>
                  {t('s4prev')}
                </button>
                <button type="button" className="btn sm" id="s4next" disabled={step === 6} onClick={() => setStepAt(step + 1)}>
                  {t('s4next')}
                </button>
              </div>
              <p className="st d2 mt14">
                <button type="button" className="linkbtn" id="matrixBtn" aria-pressed={showMatrix} onClick={() => setShowMatrix(!showMatrix)}>
                  {showMatrix ? t('matrixBack') : t('matrixBtn')}
                </button>
              </p>
            </div>
            <div className="paper-card stagecard st d3">
              <OreTag ore={DESCENT[4].ore} depth={DESCENT[4].depth} names={oreNames} place="tr" />
              <svg className="flowlinks" id="flowLinks" preserveAspectRatio="none" aria-hidden="true" />
              <div id="flow" className="flow" hidden={showMatrix}>
                {steps.map((s, i) => (
                  <button
                    type="button"
                    key={s.n}
                    className={`node${i + 1 <= step ? ' lit' : ''}`}
                    style={vars({'--c': STEP_COLORS[i], '--k': String(i)})}
                    data-step={i + 1}
                    aria-pressed={step === i + 1}
                    onClick={() => setStepAt(i + 1)}
                  >
                    <span className={`c mono${pulse === i ? ' pulse' : ''}`}>
                      0{i + 1}
                      <span className="ring" />
                    </span>
                    <span className="tx">
                      <b>{s.n}</b>
                      <small>{s.s}</small>
                    </span>
                  </button>
                ))}
              </div>
              <div id="matrix" className="matrix" hidden={!showMatrix}>
                <table className="mgrid">
                  <thead>
                    <tr>
                      <th>{t('mL')}</th>
                      {(['mT', 'mC', 'mR'] as const).map((key, i) => (
                        <th key={key}>
                          <i style={{background: TRACK_COLORS[i]}} />
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.map((row, i) => (
                      <tr key={i}>
                        <td>
                          <b>L{i}</b>
                          <span>{levelTopics[i]}</span>
                        </td>
                        {row.map((n, j) => (
                          <td key={j}>{n ? <span className="cnt mono" style={vars({'--c': TRACK_COLORS[j]})}>{n}</span> : <span className="zero">·</span>}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="tiny">{t('mUnit')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 05 · about the society */}
        <section {...sectionProps(5)}>
          <div className="wrap journal">
            <article className="page left paper-card st d1" id="pageLeft">
              <OreTag ore={DESCENT[5].ore} depth={DESCENT[5].depth} names={oreNames} place="tr-in" />
              <button
                type="button"
                className={`seal${pressing ? ' stamping' : ''}`}
                id="seal"
                aria-label={t('sealAria')}
                onClick={(e) => {
                  e.stopPropagation();
                  stampAt();
                }}
              >
                <span>PolyU</span>
                <b>QFS</b>
                <span>{t('s5sealSmall')}</span>
              </button>
              <p className="kick">{t('s5kick')}</p>
              <h1>{t('s5title')}</h1>
              <p className="sub">{t('s5p1')}</p>
              <p className="sub">{t('s5p2')}</p>
              <div className={`stamptray${stamps.length ? ' used' : ''}`} id="stampTray" aria-live="polite">
                <span className="tray-hint mono">{t('stampHint')}</span>
                {stamps.map((s) => (
                  <span key={s.id} className="stamp" style={vars({left: s.left, top: s.top, '--rot': s.rot})}>
                    <i />
                    <b>{t('stampTop')}</b>
                    <span>{t('stampOrg')}</span>
                    <small>{t('stampSmall')}</small>
                  </span>
                ))}
              </div>
              <div className="pagefoot">
                <p className="tiny">{t('disclaimer')}</p>
                <p style={{margin: 0}}>
                  <button type="button" className="linkbtn" onClick={() => showToast(th('aboutTeam'))}>
                    {t('aboutLink')}
                  </button>
                </p>
              </div>
            </article>
            <article className="page right paper-card st d3">
              <div className="paper-card spread-card flat">
                <span className="no">{t('c1t')}</span>
                <h3>{t('c1h')}</h3>
                <p>{t('c1d')}</p>
                <ul id="c1list">
                  {c1b.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="paper-card spread-card flat">
                <span className="no">{t('c2t')}</span>
                <h3>{t('c2h')}</h3>
                <p>{t('c2d')}</p>
                <ul id="c2list">
                  {c2b.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="desk" id="desk">
                <span className="desk-label mono">{t('deskLabel')}</span>
                <div className="toy coin" id="toyCoin" role="button" tabIndex={0} aria-label={t('coinAria')}>
                  <div className="hopper">
                    <div className="flip">
                      <div className="face front">SHARPE</div>
                      <div className="face back">ALPHA</div>
                    </div>
                  </div>
                </div>
                <div className="toy note" id="toyNote" role="button" tabIndex={0} aria-label={t('noteAria')}>
                  {'α > 0'}
                </div>
                <div className="toy receipt" id="toyReceipt" role="button" tabIndex={0} aria-label={t('receiptAria')}>
                  <div className="hopper">
                    <div className="flip">
                      <div className="face front">
                        <b>0700.HK</b>
                        <b>FILL</b>
                        <span>NEXT OPEN</span>
                        <span>T+1 SETTLED</span>
                      </div>
                      <div className="face back">{t('receiptBack')}</div>
                    </div>
                  </div>
                </div>
                <p className="toy-say" id="toySay" aria-live="polite">
                  {toySay}
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 06 · setting off */}
        <section {...sectionProps(6)}>
          <div className="wrap split-g">
            <div className="narr">
              <p className="kick st">{t('s6kick')}</p>
              <h1 className="st d1">{t('s6title')}</h1>
              <div className="routecard st d2" id="s6route">
                <span className="rl mono">{t('s6routeLabel')}</span>
                <span className="rt">
                  <i style={{'--rc': path && path !== 'undecided' ? TRACK_COLOR[path].a : 'var(--accent)'} as CSSProperties} />
                  {path ? (goals[PATHS.indexOf(path)] ?? pathName(path)) : t('s6none')}
                </span>
                <span className="rd">{path && path !== 'undecided' ? pathName(path) : t('pathUndecided')}</span>
              </div>
              {/* 一排微光的矿石标本：前方黑金矿洞首页的引子 */}
              <div className="ore-row st d3" aria-hidden="true">
                {ORES.map((ore) => (
                  <span key={ore.id} className="ore-slot ore-mini" style={vars({'--c': ore.g})}>
                    <OreSpecimen kind={ore.id} />
                  </span>
                ))}
              </div>
            </div>
            <div className="exits st d2">
              <button type="button" className="btn" data-exit="/" onClick={() => leaveTo('/', false)}>
                {t('s6exit1')}
              </button>
              <button type="button" className="btn btn-warm" data-exit="/assessment" onClick={() => leaveTo('/assessment', false)}>
                {t('s6exit2')}
              </button>
              <button type="button" className="btn btn-glass" data-exit="/learn/trading/basics" onClick={() => leaveTo('/learn/trading/basics', false)}>
                {t('s6exit3')}
              </button>
              <p className="tiny">{t('s6foot')}</p>
            </div>
          </div>
        </section>
      </main>

      <header id="chrome">
        <div id="progress" style={{width: `${((scene + 1) / 7) * 100}%`}} />
        <span className="logo">
          <i>Q</i>QFS
        </span>
        <span id="chapter" className="mono">
          <i className="ch-ore ore-mini" aria-hidden="true" style={vars({'--c': oreColorOf(here.ore)})}>
            <OreSpecimen kind={here.ore} />
          </i>
          {chapter}
        </span>
        <span className="spacer" />
        <button type="button" className="pill snd" aria-pressed={sfxOn} aria-label={sfxLabel} title={sfxLabel} onClick={() => sfx().toggle()}>
          {sfxOn ? '🔊' : '🔇'}
        </button>
        <button type="button" className="pill lang" aria-label={ts('langAria')} onClick={() => router.replace(pathname, {locale: locale === 'zh' ? 'en' : 'zh'})}>
          <b className={locale === 'zh' ? 'on' : ''}>中文</b>
          <span>/</span>
          <b className={locale === 'en' ? 'on' : ''}>EN</b>
        </button>
        <button type="button" className="pill" id="skip" onClick={() => leaveTo('/', true)}>
          {t('skip')}
        </button>
      </header>
      <nav id="dots" aria-label={t('dotsAria')}>
        {tips.map((tip, k) => (
          <button
            key={k}
            type="button"
            className={k === scene ? 'on' : ''}
            aria-label={tip}
            data-tip={tip}
            aria-current={k === scene ? 'step' : undefined}
            onClick={(e) => goTo(k, {origin: originOf(e)})}
          />
        ))}
      </nav>

      <svg id="rippleOverlay" aria-hidden="true">
        <defs>
          <filter id="qfs-watercolor-edge" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <feTurbulence id="ripTurb" type="fractalNoise" baseFrequency="0.012 0.015" numOctaves="1" seed="7" result="noise" />
            <feDisplacementMap id="ripDisp" in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <radialGradient id="ripFloodGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" id="ripStop0" stopColor="#EDF3F9" stopOpacity="0.96" />
            <stop offset="76%" id="ripStop1" stopColor="#BFD9F2" stopOpacity="0.82" />
            <stop offset="92%" id="ripStop2" stopColor="#1E5C8E" stopOpacity="0.18" />
            <stop offset="100%" id="ripStop3" stopColor="#BFD9F2" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g id="ripGroup" filter="url(#qfs-watercolor-edge)">
          <circle id="ripFlood" cx="0" cy="0" r="0" fill="url(#ripFloodGrad)" />
          <circle id="ripRing1" cx="0" cy="0" r="0" fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth="2.5" />
          <circle id="ripRing2" cx="0" cy="0" r="0" fill="none" stroke="#1E5C8E" strokeOpacity="0.28" strokeWidth="1.5" />
        </g>
      </svg>
      <div id="exitCurtain" aria-hidden="true">
        <i />
      </div>
      <div id="grain" aria-hidden="true" />
      <div id="toast" className="mono" role="status" aria-live="polite" hidden={!toast}>
        {toast}
      </div>
    </div>
  );
}

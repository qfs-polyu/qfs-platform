/**
 * The moving parts of the hub that are drawn frame by frame: the ultraviolet
 * lantern over the page, the six secrets it reveals, the seven ores in the
 * walls, the ten-second tape challenge and the ground colour of each section.
 * Everything works on elements React has already rendered.
 */
import {makeLantern, type Lantern} from '@/lib/lantern';
import {hubVein} from '@/lib/veins';
import {paintBody} from '../welcome/storyEngine';

export type TapeOutcome = {k: number; p: number; win: boolean | null; timeout: boolean};
export type TapeState = {started: boolean; done: boolean; waiting: 'start' | 'next' | null; streak: number; best: number; outcome: TapeOutcome | null};

/** For each of the seven ores in the wall: the path of the vein it sits on, cut into stretches. */
export function wallVeins(tape: number[]) {
  return [hubVein(tape.slice(0, 72), -20, 1020, 318, 150, 14), hubVein(tape.slice(88, 160), -20, 1020, 120, 392, 14)];
}

export type Ambient = {bg: string; wash: string; vein: string};

/** Sets the ground colour, the distant wash and the colour of the vein for one section of the hub, on the page and on the body behind it. */
export function applyAmbient(root: HTMLElement, key: string, ambients: Record<string, Ambient>) {
  const a = ambients[key] ?? ambients.default;
  root.style.setProperty('--hub-bg-active', a.bg);
  root.style.setProperty('--wash', a.wash);
  root.style.setProperty('--hub-vein', a.vein);
  root.style.setProperty('--orb-accent', a.vein);
  paintBody(a.bg);
}

/** A tap on an ore: a short knock and a puff of dust in its colour. */
export function knockOre(el: HTMLElement, color: string) {
  el.classList.remove('knock');
  void el.offsetWidth;
  el.classList.add('knock');
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('span');
    d.className = 'dust';
    d.style.setProperty('--dc', color);
    d.style.setProperty('--dd', `${Math.round(Math.random() * 160)}ms`);
    el.appendChild(d);
  }
  window.setTimeout(() => el.querySelectorAll('.dust').forEach((d) => d.remove()), 1200);
}

/** Positions the popover above or below the button that opened it, and points its arrow back at that button. */
export function placePopover(pop: HTMLElement, anchor: HTMLElement, drop: string) {
  const a = anchor.getBoundingClientRect();
  const up = drop === 'up';
  pop.hidden = false;
  const w = pop.offsetWidth;
  const h = pop.offsetHeight;
  let left = a.left + a.width / 2 - w / 2;
  left = Math.max(10, Math.min(window.innerWidth - w - 10, left));
  let top = up ? a.top - h - 10 : a.bottom + 10;
  if (top < 10) top = a.bottom + 10;
  if (top + h > window.innerHeight - 10) top = Math.max(10, a.top - h - 10);
  pop.style.left = `${left.toFixed(0)}px`;
  pop.style.top = `${top.toFixed(0)}px`;
  // the arrow sits on the edge the note was really placed on
  const above = top + h / 2 < a.top + a.height / 2;
  pop.classList.toggle('below', !above);
  pop.style.setProperty('--ax', `${(a.left + a.width / 2 - left).toFixed(0)}px`);
  pop.dataset.drop = drop;
}

/** The ten-second tape challenge: each round draws a different stretch of 25 trading days — 20 to read and 5 to call. */
export function createTape(root: HTMLElement, tape: number[], onChange: (state: TapeState) => void) {
  const svg = root.querySelector<SVGSVGElement>('#tapeSvg');
  if (!svg) throw new Error('the tape chart is missing');
  const WIN = 25, KNOWN = 20;
  const W = 320, H = 112, TOP = 6, BOT = 106;
  const last = Math.max(0, tape.length - WIN);
  /** where the current stretch of days begins in the tape; −1 before the first round */
  let at = -1;
  let win: number[] = [];
  let lo = 0;
  let span = 1;
  const X = (i: number, total: number, from: number, to: number) => from + (i / (total - 1)) * (to - from);
  const Y = (v: number) => BOT - ((v - lo) / span) * (BOT - TOP);
  const path = (pts: number[], from: number, to: number) => pts.map((v, i) => `${i ? 'L' : 'M'}${X(i, pts.length, from, to).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  let state: TapeState = {started: false, done: false, waiting: null, streak: 0, best: 0, outcome: null};
  let raf = 0;
  let t0 = 0;
  const timer = root.querySelector<HTMLElement>('#tapeTimer i');

  const emit = () => onChange(state);

  /** The move the five hidden days made, from the last known day to the end of the stretch. */
  const move = () => (win[WIN - 1] - win[KNOWN - 1]) / win[KNOWN - 1];

  // A shuffled deck of stretches of 25 days. No two stretches share a day, since their
  // starts are at least 12 days apart, and none is so flat that the call is a coin toss.
  // The deck is shuffled again once every stretch in it has been played.
  const deck: number[] = [];
  const shuffle = (skipFlat: boolean) => {
    deck.length = 0;
    let taken = -12;
    for (let i = 0; i <= last; i++) {
      if (i - taken < 12) continue;
      const stretch = tape.slice(i, i + WIN);
      const ret = (stretch[WIN - 1] - stretch[KNOWN - 1]) / stretch[KNOWN - 1];
      if (skipFlat && Math.abs(ret) < 0.002) continue;
      deck.push(i);
      taken = i;
    }
    // a quiet tape may hold too few lively stretches: the flat ones are then let back in
    if (skipFlat && deck.length < 2) {
      shuffle(false);
      return;
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  };
  /** Deals the next stretch from the deck; a fresh deck never begins with the stretch just played. */
  const deal = () => {
    if (!deck.length) {
      shuffle(true);
      if (deck[0] === at && deck.length > 1) [deck[0], deck[1]] = [deck[1], deck[0]];
    }
    at = deck.pop() ?? 0;
    win = tape.slice(at, at + WIN);
    lo = Math.min(...win);
    span = Math.max(1e-9, Math.max(...win) - lo);
  };
  // the first stretch is dealt at once, so the chart is never empty
  deal();

  /** Draws the round being played: the days already read, and the five to come, hidden under the fog. */
  const layout = () => {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const grid = root.querySelector('#tapeGrid');
    if (grid && !grid.childElementCount) {
      let out = '';
      for (let i = 0; i <= 4; i++) out += `<line x1="0" x2="${W}" y1="${(TOP + (i * (BOT - TOP)) / 4).toFixed(1)}" y2="${(TOP + (i * (BOT - TOP)) / 4).toFixed(1)}"/>`;
      for (let i = 0; i <= 8; i++) out += `<line y1="${TOP}" y2="${BOT}" x1="${(i * W / 8).toFixed(1)}" x2="${(i * W / 8).toFixed(1)}"/>`;
      grid.innerHTML = out;
    }
    root.querySelector('#tapeKnown')?.setAttribute('d', path(win.slice(0, KNOWN), 0, W / 2));
    // the five hidden days are drawn in one piece with the last known day, so the line is continuous when it appears
    const future = root.querySelector<SVGPathElement>('#tapeFuture');
    if (future) {
      future.setAttribute('d', path(win.slice(KNOWN - 1), W / 2, W));
      future.style.strokeDasharray = String(future.getTotalLength());
      future.style.strokeDashoffset = state.done ? '0' : String(future.getTotalLength());
    }
    const div = root.querySelector('#tapeDiv');
    div?.setAttribute('x1', String(W / 2));
    div?.setAttribute('x2', String(W / 2));
    const a = root.querySelector('#tapeAnchor');
    a?.setAttribute('cx', String(W / 2));
    a?.setAttribute('cy', Y(win[KNOWN - 1]).toFixed(1));
    const e = root.querySelector('#tapeEnd');
    e?.setAttribute('cx', String(W));
    e?.setAttribute('cy', Y(win[WIN - 1]).toFixed(1));
    const fog = root.querySelector('#tapeFog');
    if (fog && !fog.childElementCount) {
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', String(W / 2));
      r.setAttribute('y', String(TOP));
      r.setAttribute('width', String(W / 2));
      r.setAttribute('height', String(BOT - TOP));
      r.setAttribute('fill', 'url(#fogHatch)');
      fog.appendChild(r);
    }
  };

  const stopTimer = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  // The clock runs only while the card can be seen: the part of the ten seconds already
  // spent is kept, so a round that was left waits with the time it had.
  let used = 0;
  let inView = true;
  const tick = (now: number) => {
    const left = Math.max(0, 1 - (used + now - t0) / 10000);
    if (timer) timer.style.transform = `scaleX(${left.toFixed(4)})`;
    if (left > 0 && !state.done) raf = requestAnimationFrame(tick);
    else if (!state.done) finish({k: 0, p: move(), win: null, timeout: true});
  };
  const pause = () => {
    if (!raf) return;
    used += performance.now() - t0;
    stopTimer();
  };
  const resume = () => {
    if (raf || !state.started || state.done || !inView) return;
    t0 = performance.now();
    raf = requestAnimationFrame(tick);
  };

  /** Starts a round: the fog closes and the clock gives ten seconds to call the next move. Every round after the first deals new days. */
  const start = () => {
    if (state.started && state.waiting === null) return;
    deal();
    state = {...state, started: true, done: false, waiting: null, outcome: null};
    root.querySelector('#tapeFuture')?.removeAttribute('stroke');
    const end = root.querySelector<SVGElement>('#tapeEnd');
    if (end) {
      // the dot at the end of the line goes at once, not after its slow fade, so it never flashes in the fog
      end.style.transition = 'none';
      end.style.opacity = '0';
      end.removeAttribute('stroke');
      requestAnimationFrame(() => {
        end.style.transition = '';
        end.style.opacity = '';
      });
    }
    layout();
    emit();
    root.querySelector('#tapeCard')?.classList.remove('revealed', 'win', 'lose');
    if (timer) timer.style.transform = 'scaleX(1)';
    used = 0;
    stopTimer();
    resume();
  };

  const finish = (outcome: TapeOutcome) => {
    stopTimer();
    state = {...state, done: true, waiting: 'next', outcome};
    if (outcome.win === true) state.streak += 1;
    else if (outcome.win === false) state.streak = 0;
    state.best = Math.max(state.best, state.streak);
    const card = root.querySelector('#tapeCard');
    card?.classList.add('revealed');
    if (outcome.win !== null) card?.classList.add(outcome.win ? 'win' : 'lose');
    // the fog lifts and the five days, and the dot at their end, take the colour of the move they made: up or down
    const ink = outcome.p >= 0 ? '#3D947A' : '#B65840';
    const future = root.querySelector<SVGPathElement>('#tapeFuture');
    if (future) {
      future.setAttribute('stroke', ink);
      future.style.strokeDashoffset = '0';
    }
    root.querySelector('#tapeEnd')?.setAttribute('stroke', ink);
    emit();
  };

  // coming near the card, or reaching it by keyboard, deals the first round; later rounds wait for the learner's own "next"
  const auto = () => {
    if (!state.started) start();
  };
  const card = root.querySelector<HTMLElement>('#tapeCard');
  card?.addEventListener('pointerenter', auto);
  card?.addEventListener('focusin', auto);
  // the clock holds while less than half of the card can be seen, or the page is in a background tab
  const seen = ([entry]: IntersectionObserverEntry[]) => {
    inView = !!entry?.isIntersecting;
    if (inView) resume();
    else pause();
  };
  const observer = card && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(seen, {threshold: 0.5}) : null;
  if (observer && card) observer.observe(card);
  const onVisibility = () => {
    if (document.hidden) pause();
    else resume();
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    layout,
    start,
    /** Calls the next move: long when `dir` is 1, short when it is −1. The first round begins with the first call; a finished one waits for "next". */
    call(dir: 1 | -1) {
      if (!state.started) start();
      if (!state.started || state.done) return;
      const p = move();
      const flat = Math.abs(p) < 0.0005;
      finish({k: dir, p, win: flat ? null : dir * p > 0, timeout: false});
    },
    dispose() {
      stopTimer();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      card?.removeEventListener('pointerenter', auto);
      card?.removeEventListener('focusin', auto);
    }
  };
}

/** The ultraviolet lantern of the hub and what it lights up. */
export function createHubLantern(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('#hubLanternCanvas');
  if (!canvas) throw new Error('the hub lantern canvas is missing');
  let secrets: {el: HTMLElement; x: number; y: number}[] = [];
  let ores: {el: HTMLElement; x: number; y: number}[] = [];
  const lamps: Lantern = makeLantern(canvas, {
    radius: 250,
    alpha: 0.56,
    dust: 40,
    fill: [10, 11, 16],
    dual: true,
    tick(lx, ly) {
      // secrets glow when the beam comes near; so does the ore in the wall
      secrets.forEach(({el, x, y}) => el.classList.toggle('near', Math.hypot(x - lx, y - ly) < 170));
      ores.forEach(({el, x, y}) => el.classList.toggle('lit', Math.hypot(x - lx, y - ly) < 150));
    }
  });
  return {
    lamp: lamps,
    /** Finds the secrets and the ores again after React rendered them. */
    refresh() {
      const r = canvas.getBoundingClientRect();
      const at = (el: Element) => {
        const b = el.getBoundingClientRect();
        return {x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top};
      };
      secrets = [...root.querySelectorAll<HTMLElement>('.uv-secret')].map((el) => ({el, ...at(el)}));
      ores = [...root.querySelectorAll<HTMLElement>('.hub-ore')].map((el) => ({el, ...at(el)}));
    },
    point(clientX: number, clientY: number) {
      const r = canvas.getBoundingClientRect();
      lamps.point(clientX - r.left, clientY - r.top);
    },
    resize() {
      lamps.resize();
      this.refresh();
    },
    set running(v: boolean) {
      lamps.running = v;
    },
    get running() {
      return lamps.running;
    },
    fade(v: number) {
      lamps.fade(v);
    },
    enter(lit: boolean, instant = false) {
      lamps.resize();
      this.refresh();
      // the canvas is drawing now; the flat veil it wore before the script ran is let go
      canvas.classList.remove('veil');
      if (instant) lamps.snap(lit ? 0 : 1);
      else lamps.fade(lit ? 0 : 1);
      lamps.running = !lit;
    }
  };
}

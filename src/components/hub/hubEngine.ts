/**
 * The moving parts of the hub that are drawn frame by frame: the ultraviolet
 * lantern over the page, the six secrets it reveals, the seven ores in the
 * walls, the ten-second tape challenge and the ground colour of each section.
 * Everything works on elements React has already rendered.
 */
import {makeLantern, type Lantern} from '@/lib/lantern';
import {hubVein} from '@/lib/veins';

export type TapeOutcome = {k: number; p: number; win: boolean | null; timeout: boolean};
export type TapeState = {started: boolean; done: boolean; waiting: 'start' | 'next' | null; streak: number; best: number; outcome: TapeOutcome | null};

/** For each of the seven ores in the wall: the path of the vein it sits on, cut into stretches. */
export function wallVeins(tape: number[]) {
  return [hubVein(tape.slice(0, 72), -20, 1020, 318, 150, 14), hubVein(tape.slice(88, 160), -20, 1020, 120, 392, 14)];
}

/** Sets the ground colour, the distant wash and the colour of the vein for one section of the hub. */
export function applyAmbient(root: HTMLElement, key: string, ambients: Record<string, {bg: string; wash: string; vein: string}>) {
  const a = ambients[key] ?? ambients.default;
  root.style.setProperty('--hub-bg-active', a.bg);
  root.style.setProperty('--wash', a.wash);
  root.style.setProperty('--hub-vein', a.vein);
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

/** Positions the popover above or below the button that opened it. */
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
  pop.dataset.drop = drop;
}

/** The ten-second tape challenge: read the chart so far, then call the next move. */
export function createTape(root: HTMLElement, tape: number[], onChange: (state: TapeState) => void) {
  const svg = root.querySelector<SVGSVGElement>('#tapeSvg');
  if (!svg) throw new Error('the tape chart is missing');
  const DIV = 100;
  const W = 320, H = 112, TOP = 6, BOT = 106;
  const known = tape.slice(0, DIV), future = tape.slice(DIV);
  const lo = Math.min(...tape), hi = Math.max(...tape), span = Math.max(1e-9, hi - lo);
  const X = (i: number, total: number, from: number, to: number) => from + (i / (total - 1)) * (to - from);
  const Y = (v: number) => BOT - ((v - lo) / span) * (BOT - TOP);
  const path = (pts: number[], from: number, to: number) => pts.map((v, i) => `${i ? 'L' : 'M'}${X(i, pts.length, from, to).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  const anchorY = Y(tape[DIV - 1]);
  let state: TapeState = {started: false, done: false, waiting: null, streak: 0, best: 0, outcome: null};
  let raf = 0;
  let t0 = 0;
  const timer = root.querySelector<HTMLElement>('#tapeTimer i');

  const emit = () => onChange(state);

  const layout = () => {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const grid = root.querySelector('#tapeGrid');
    if (grid && !grid.childElementCount) {
      let out = '';
      for (let i = 0; i <= 4; i++) out += `<line x1="0" x2="${W}" y1="${(TOP + (i * (BOT - TOP)) / 4).toFixed(1)}" y2="${(TOP + (i * (BOT - TOP)) / 4).toFixed(1)}"/>`;
      for (let i = 0; i <= 8; i++) out += `<line y1="${TOP}" y2="${BOT}" x1="${(i * W / 8).toFixed(1)}" x2="${(i * W / 8).toFixed(1)}"/>`;
      grid.innerHTML = out;
    }
    root.querySelector('#tapeKnown')?.setAttribute('d', path(known, 0, W / 2));
    root.querySelector('#tapeFuture')?.setAttribute('d', path(future, W / 2, W));
    const div = root.querySelector('#tapeDiv');
    div?.setAttribute('x1', String(W / 2));
    div?.setAttribute('x2', String(W / 2));
    const a = root.querySelector('#tapeAnchor');
    a?.setAttribute('cx', String(W / 2));
    a?.setAttribute('cy', anchorY.toFixed(1));
    const e = root.querySelector('#tapeEnd');
    e?.setAttribute('cx', String(W));
    e?.setAttribute('cy', Y(tape[tape.length - 1]).toFixed(1));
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

  /** Starts the clock: ten seconds to call the next move. */
  const start = () => {
    if (state.started && state.waiting === null) return;
    layout();
    state = {...state, started: true, done: false, waiting: null, outcome: null};
    emit();
    const card = root.querySelector('#tapeCard');
    card?.classList.remove('revealed', 'win', 'lose');
    if (timer) timer.style.transform = 'scaleX(1)';
    t0 = performance.now();
    const tick = (now: number) => {
      const left = Math.max(0, 1 - (now - t0) / 10000);
      if (timer) timer.style.transform = `scaleX(${left.toFixed(4)})`;
      if (left > 0 && !state.done) raf = requestAnimationFrame(tick);
      else if (!state.done) finish({k: 0, p: 0, win: null, timeout: true});
    };
    stopTimer();
    raf = requestAnimationFrame(tick);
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
    emit();
  };

  return {
    layout,
    start,
    /** Calls the next move: long when `dir` is 1, short when it is −1. */
    call(dir: 1 | -1) {
      if (!state.started || state.done) return;
      const p = (tape[tape.length - 1] - tape[DIV - 1]) / tape[DIV - 1];
      const flat = Math.abs(p) < 0.0005;
      finish({k: dir, p, win: flat ? null : dir * p > 0, timeout: false});
    },
    dispose: stopTimer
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
    enter(lit: boolean) {
      lamps.resize();
      this.refresh();
      lamps.fade(lit ? 0 : 1);
      lamps.running = !lit;
    }
  };
}

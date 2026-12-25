/**
 * The moving parts of the intro and the hub that are drawn and animated
 * frame by frame rather than rendered by React: the water-colour transition,
 * the cave lantern, the ink links of the ecosystem map, the tilt of the
 * cards and the desk toys of scene 05. Everything here works on elements
 * that React has already rendered, and only on those.
 */
import {makeLantern, type Lantern} from '@/lib/lantern';
import {veinPath} from '@/lib/veins';

const TAU = 6.283;
export const mqDesk = () => window.matchMedia('(min-width: 768px)');
export const mqReduce = () => window.matchMedia('(prefers-reduced-motion: reduce)');
export const mqHover = () => window.matchMedia('(hover: hover) and (pointer: fine)');
/** True on a device with a precise pointer, unless the operating system asks for less motion. */
export const tiltOK = () => mqHover().matches && !mqReduce().matches;

/** Where a pointer event happened, when it has a position at all. */
export function originOf(e: {clientX?: number; clientY?: number} | undefined): [number, number] | null {
  return e && typeof e.clientX === 'number' && typeof e.clientY === 'number' ? [e.clientX, e.clientY] : null;
}

type PaletteLike = {bg: string; accent: string; wash: string};

/** A story page paints the body in its own ground colour, so no white shows when the page is pulled past its end. */
export function paintBody(bg: string): void {
  document.body.style.transition = 'background-color 1100ms';
  document.body.style.backgroundColor = bg;
}

/* ---------- the water-colour transition between scenes ---------- */
export function createRipple(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('#rippleOverlay');
  if (!svg) throw new Error('the ripple overlay is missing');
  const flood = root.querySelector<SVGCircleElement>('#ripFlood');
  const ring1 = root.querySelector<SVGCircleElement>('#ripRing1');
  const ring2 = root.querySelector<SVGCircleElement>('#ripRing2');
  const turb = root.querySelector<SVGFETurbulenceElement>('#ripTurb');
  const disp = root.querySelector<SVGFEDisplacementMapElement>('#ripDisp');
  const stops = ['#ripStop0', '#ripStop1', '#ripStop2', '#ripStop3'].map((id) => root.querySelector<SVGStopElement>(id));
  let raf = 0;

  /** The overlay's viewBox always equals the window, so the ripples stay true circles. */
  const setViewBox = () => svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    svg.classList.remove('on');
  };

  /** Floods the screen from a point with the colours of the scene to come. Ignored when motion is reduced. */
  const start = (origin: [number, number] | null, pal: PaletteLike, dir: number) => {
    if (mqReduce().matches || !flood || !ring1 || !ring2 || !turb || !disp) return;
    const [cx, cy] = origin ?? (dir > 0 ? [window.innerWidth / 2, window.innerHeight * 0.92] : [window.innerWidth / 2, window.innerHeight * 0.08]);
    const RMAX = Math.hypot(window.innerWidth, window.innerHeight) * 1.15;
    cancelAnimationFrame(raf);
    svg.classList.add('on');
    [flood, ring1, ring2].forEach((c) => {
      c.setAttribute('cx', cx.toFixed(1));
      c.setAttribute('cy', cy.toFixed(1));
      c.setAttribute('r', '0');
    });
    [pal.bg, pal.wash, pal.accent, pal.wash].forEach((col, i) => stops[i]?.setAttribute('stop-color', col));
    ring2.setAttribute('stroke', pal.accent);
    const t0 = performance.now();
    const DUR = 850;
    const ease = (t: number) => 1 - Math.pow(1 - t, 4);
    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / DUR);
      const r = RMAX * ease(t);
      flood.setAttribute('r', r.toFixed(1));
      flood.setAttribute('opacity', (t < 0.58 ? 1 : 1 - (t - 0.58) / 0.42).toFixed(3));
      disp.setAttribute('scale', (Math.sin(t * Math.PI) * 42).toFixed(2));
      turb.setAttribute('baseFrequency', `${(0.012 + t * 0.01).toFixed(4)} ${(0.016 + t * 0.008).toFixed(4)}`);
      ring1.setAttribute('r', (r + 24).toFixed(1));
      ring1.setAttribute('stroke-opacity', (0.65 * (1 - t)).toFixed(3));
      const t2 = Math.min(1, Math.max(0, (now - t0 - 90) / DUR));
      ring2.setAttribute('r', (RMAX * ease(t2) + 24).toFixed(1));
      ring2.setAttribute('stroke-opacity', (0.28 * Math.sin(t2 * Math.PI)).toFixed(3));
      if (t < 1) raf = requestAnimationFrame(frame);
      else svg.classList.remove('on');
    };
    raf = requestAnimationFrame(frame);
  };

  return {setViewBox, start, stop};
}

/* ---------- the contours and the price veins drawn on the cave wall ---------- */
/** Closed, wobbling outlines in a 1000 × 500 box: the topography of the rock. */
export function caveTopoPaths(): string[] {
  const blob = (cx: number, cy: number, base: number, seed: number) => {
    let d = '';
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * TAU;
      const r = base * (1 + 0.16 * Math.sin(3 * a + seed) + 0.09 * Math.sin(5 * a + seed * 1.7) + 0.05 * Math.sin(8 * a + seed));
      d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r * 1.9).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
    }
    return `${d}Z`;
  };
  const out: string[] = [];
  ([[210, 150, 26, 1.3], [720, 380, 34, 2.9], [900, 120, 22, 0.6], [430, 460, 30, 4.1]] as const).forEach(([x, y, r, s]) => {
    for (let k = 1; k <= 5; k++) out.push(blob(x, y, r * k * 0.46, s));
  });
  return out;
}

/** The cave of scene 01: a dark veil with a lantern following the pointer over four question ores. */
export function createCave(root: HTMLElement, tape: number[]) {
  const canvas = root.querySelector<HTMLCanvasElement>('#caveCanvas');
  if (!canvas) throw new Error('the cave canvas is missing');
  let els: HTMLElement[] = [];
  let pts: {x: number; y: number}[] = [];
  let graffiti: {el: HTMLElement; x: number; y: number}[] = [];
  let w = 0;
  let h = 1;
  let depthNow = -1;
  // two veins of real closing prices crossing the wall
  const veins = [veinPath(tape.slice(0, 48), 80, 470, 225, 350), veinPath(tape.slice(112, 160), 520, 950, 180, 300)].map((v, i) => ({...v, el: root.querySelector<SVGPathElement>(`#vein${i}`), glow: -1}));
  const read = root.querySelector<HTMLElement>('#depthRead');
  const labels = () => [...root.querySelectorAll<HTMLElement>('#caveDepth .d-lab')];

  const lamp: Lantern = makeLantern(canvas, {
    radius: 210,
    alpha: 0.92,
    dust: 60,
    tick(lx, ly) {
      for (let i = 0; i < els.length; i++) {
        const el = els[i], p = pts[i];
        if (!p) continue;
        const d = Math.hypot(p.x - lx, p.y - ly);
        const v = d >= 175 ? 0 : 1 - Math.max(0, (d - 46) / 129);
        const o = Number(el.dataset.near) || 0;
        if (Math.abs(o - v) > 0.04) {
          el.dataset.near = v.toFixed(2);
          el.style.setProperty('--near', v.toFixed(3));
        }
      }
      for (const g of graffiti) {
        // the wall paintings only appear when the beam passes near the edge of the wall
        const d = Math.hypot(g.x - lx, g.y - ly);
        const v = d >= 330 ? 0 : Math.min(1, 1 - (d - 150) / 180);
        const o = Number(g.el.dataset.near) || 0;
        if (Math.abs(o - v) > 0.04) {
          g.el.dataset.near = v.toFixed(2);
          g.el.style.setProperty('--near', v.toFixed(3));
        }
      }
      if (!w) return;
      for (const v of veins) {
        // a vein is fully lit within 50 px of the beam and lost in the rock beyond 190 px
        let d = 1e9;
        for (const [x, y] of v.P) {
          const dd = Math.hypot((x / 1000) * w - lx, (y / 500) * h - ly);
          if (dd < d) d = dd;
        }
        const g = d >= 190 ? 0 : 1 - Math.max(0, (d - 50) / 140);
        if (Math.abs(g - v.glow) > 0.03) {
          v.glow = g;
          v.el?.style.setProperty('--glow', g.toFixed(2));
        }
      }
      // the depth ruler follows the pointer
      const dep = Math.round(Math.max(0, Math.min(1, ly / h)) * 500);
      if (dep !== depthNow) {
        depthNow = dep;
        if (read) {
          read.textContent = `−${dep}m`;
          read.style.setProperty('--dy', `${(dep / 5).toFixed(1)}%`);
        }
        labels().forEach((el) => el.classList.toggle('hot', Math.abs(dep - Number(el.dataset.d)) < 45));
      }
    }
  });

  /** Finds the ores, the paintings and their positions again after React rendered them. */
  const refresh = () => {
    els = [...root.querySelectorAll<HTMLElement>('#caveNodes .cave-node')];
    graffiti = [...root.querySelectorAll<HTMLElement>('.cave-graffiti')].map((el) => ({el, x: 0, y: 0}));
    veins.forEach((v, i) => (v.el = root.querySelector<SVGPathElement>(`#vein${i}`)));
    requestAnimationFrame(measure);
  };

  const measure = () => {
    const r = canvas.getBoundingClientRect();
    w = r.width;
    h = Math.max(1, r.height);
    pts = els.map((el) => {
      const b = el.querySelector('.spark')?.getBoundingClientRect();
      return b ? {x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top} : {x: 0, y: 0};
    });
    graffiti = graffiti.map(({el}) => {
      const b = el.getBoundingClientRect();
      return {el, x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top};
    });
  };

  return {
    lamp,
    refresh,
    measure,
    resize: () => lamp.resize(),
    /** The scene became active: size the veil and light it unless the cave is already lit. */
    enter(lit: boolean) {
      lamp.resize();
      measure();
      window.setTimeout(measure, 1000);
      lamp.fade(lit ? 0 : 1);
      lamp.running = !lit;
    },
    leave() {
      lamp.running = false;
    },
    point(clientX: number, clientY: number) {
      const r = canvas.getBoundingClientRect();
      lamp.point(clientX - r.left, clientY - r.top);
    },
    /** Aims the beam at an ore, as when it receives keyboard focus. */
    aimAt(index: number) {
      const p = pts[index];
      if (!p) return;
      lamp.point(p.x, p.y);
      if (!lamp.running) lamp.running = true;
    },
    burst(index: number, hex: string) {
      const p = pts[index];
      if (p) lamp.burst(p.x, p.y, hex);
    },
    /** Turns the lights on: the veil fades out and the drawing loop stops once it has. */
    light() {
      lamp.fade(0);
      window.setTimeout(() => {
        if (lamp.alpha < 0.01) lamp.running = false;
      }, 900);
    },
    /** Turns the lights off again. */
    darken() {
      lamp.fade(1);
      lamp.running = true;
    }
  };
}

/* ---------- scene 04: the ink links between the six steps ---------- */
const INK_DEFS =
  '<defs><linearGradient id="inkGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="400"><stop offset="0" stop-color="#9C6D14"/><stop offset="0.5" stop-color="#C04A2B"/><stop offset="1" stop-color="#62468F"/></linearGradient>' +
  '<marker id="loopArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto" markerUnits="userSpaceOnUse"><path id="loopArrowHead" d="M0 0 L10 5 L0 10 z" fill="rgba(32,29,26,0.36)"/></marker></defs>';

/** Draws a link from each step to the next and the loop from the last step back to the third. */
export function drawFlowLinks(svg: SVGSVGElement | null, flow: HTMLElement | null) {
  if (!svg || !flow) return;
  const base = svg.getBoundingClientRect();
  if (!base.width || !base.height) return;
  svg.setAttribute('viewBox', `0 0 ${base.width.toFixed(1)} ${base.height.toFixed(1)}`);
  const circles = [...flow.querySelectorAll<HTMLElement>('.node .c')];
  const pts = circles.map((c) => {
    const r = c.getBoundingClientRect();
    return {x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top, r: r.width / 2};
  });
  if (pts.length < 6) return;
  let out = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    out += `<path class="lk" data-lk="${i}" style="--k:${i}" d="M${a.x.toFixed(1)} ${(a.y + a.r).toFixed(1)} V${(b.y - b.r).toFixed(1)}"/>`;
  }
  const rows = [...flow.querySelectorAll<HTMLElement>('.node')].map((n) => {
    const r = n.getBoundingClientRect();
    return {x: r.right - base.left - 6, y: r.top + r.height / 2 - base.top};
  });
  const s = rows[5], t = rows[2], bx = base.width - 26;
  out += `<path class="lk loop" marker-end="url(#loopArrow)" d="M${s.x.toFixed(1)} ${s.y.toFixed(1)} C ${bx.toFixed(1)} ${s.y.toFixed(1)}, ${bx.toFixed(1)} ${t.y.toFixed(1)}, ${t.x.toFixed(1)} ${t.y.toFixed(1)}"/>`;
  svg.innerHTML = INK_DEFS + out;
  svg.querySelectorAll<SVGPathElement>('.lk:not(.loop)').forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = String(len);
    p.style.strokeDashoffset = String(len);
  });
}

/** Lights the links up to the current step; the loop turns gold once every step is lit. */
export function syncFlowLinks(svg: SVGSVGElement | null, step: number) {
  if (!svg) return;
  svg.querySelectorAll<SVGPathElement>('.lk:not(.loop)').forEach((p) => p.classList.toggle('lit', Number(p.dataset.lk) < step));
  svg.querySelectorAll<SVGPathElement>('.lk.loop').forEach((p) => p.classList.toggle('lit', step >= 6));
  const head = svg.querySelector<SVGPathElement>('#loopArrowHead');
  if (head) head.style.fill = step >= 6 ? '#9C6D14' : 'var(--ink-faint)';
}

/* ---------- the 3D tilt of a card under a precise pointer ---------- */
/** Gives a card a slight tilt and a highlight that follow the pointer. Safe to call on every render. */
export function bindTilt(el: HTMLElement) {
  if (el.dataset.tilt) return;
  el.dataset.tilt = '1';
  el.addEventListener('pointerenter', () => {
    if (tiltOK()) el.style.transition = 'transform 140ms ease-out, box-shadow 320ms ease, border-color 320ms ease';
  });
  el.addEventListener('pointermove', (e) => {
    if (!tiltOK()) return;
    const r = el.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    el.style.setProperty('--rx', `${(-ny * 3.5).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(nx * 3.5).toFixed(2)}deg`);
    el.style.setProperty('--hx', `${((nx + 1) * 50).toFixed(1)}%`);
    el.style.setProperty('--hy', `${((ny + 1) * 50).toFixed(1)}%`);
  });
  el.addEventListener('pointerleave', () => {
    el.style.transition = '';
    ['--rx', '--ry'].forEach((k) => el.style.removeProperty(k));
  });
}

/* ---------- scene 05: the three desk toys, with springs and inertia ---------- */
type Toy = {
  el: HTMLElement;
  kind: 'coin' | 'note' | 'receipt';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  /** the rest tilt the toy settles at */
  base: number;
  ry: number;
  drag: boolean;
  spring: boolean;
  moved: boolean;
  live(): boolean;
  draw(): void;
  home(): void;
  act(): void;
};

type DeskHooks = {
  /** The toy was clicked: the caller plays the sound and says what the coin advises. */
  onCoin(): void;
  onFlip(): void;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function createDesk(root: HTMLElement, hooks: DeskHooks) {
  const desk = root.querySelector<HTMLElement>('#desk');
  if (!desk) throw new Error('the desk is missing');
  const toys: Toy[] = [];
  let raf = 0;
  let last = 0;
  // every listener of every toy is released together when the desk is disposed of
  const ac = new AbortController();
  const on = {signal: ac.signal};

  const step = (now: number) => {
    const dt = Math.min(0.032, (now - last) / 1000) || 0.016;
    last = now;
    let live = false;
    for (const t of toys) {
      stepToy(t, dt);
      if (t.live()) live = true;
    }
    raf = live ? requestAnimationFrame(step) : 0;
  };
  const wake = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  };

  const bounds = (el: HTMLElement) => {
    const p = 8, l = el.offsetLeft, t = el.offsetTop;
    return {x0: p - l, y0: p - t, x1: desk.clientWidth - el.offsetWidth - p - l, y1: desk.clientHeight - el.offsetHeight - p - t};
  };

  function stepToy(t: Toy, dt: number) {
    const b = bounds(t.el);
    if (!t.drag) {
      if (t.spring) {
        // springing back home: a = k·(0 − x) − d·v
        t.vx += (170 * -t.x - 14 * t.vx) * dt;
        t.vy += (170 * -t.y - 14 * t.vy) * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        if (Math.hypot(t.x, t.y) < 0.4 && Math.hypot(t.vx, t.vy) < 10) {
          t.x = t.y = t.vx = t.vy = 0;
          t.spring = false;
        }
      } else {
        // gliding: friction, and a soft bounce off the edge of the desk
        const f = Math.pow(0.9, dt * 60);
        t.vx *= f;
        t.vy *= f;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        if (t.x < b.x0) { t.x = b.x0; t.vx = -t.vx * 0.45; }
        if (t.x > b.x1) { t.x = b.x1; t.vx = -t.vx * 0.45; }
        if (t.y < b.y0) { t.y = b.y0; t.vy = -t.vy * 0.45; }
        if (t.y > b.y1) { t.y = b.y1; t.vy = -t.vy * 0.45; }
        if (Math.hypot(t.vx, t.vy) < 14) t.vx = t.vy = 0;
      }
    }
    t.rot += (t.base + clamp(t.vx * 0.1675, -18, 18) - t.rot) * Math.min(1, dt * 14);
    t.draw();
  }

  const make = (id: string, kind: Toy['kind'], mode: 'spring' | 'free', base = 0): Toy => {
    const el = root.querySelector<HTMLElement>(`#${id}`);
    if (!el) throw new Error(`the desk toy ${id} is missing`);
    let hist: [number, number, number][] = [];
    let lastClick = 0;
    let x0 = 0, y0 = 0, sx = 0, sy = 0;
    const t: Toy = {
      el, kind, x: 0, y: 0, vx: 0, vy: 0, rot: base, base, ry: 0, drag: false, spring: false, moved: false,
      live() {
        return t.drag || t.spring || t.vx !== 0 || t.vy !== 0 || Math.abs(t.rot - base) > 0.05;
      },
      draw() {
        el.style.transform = `translate3d(${t.x.toFixed(2)}px, ${t.y.toFixed(2)}px, 0) rotate(${t.rot.toFixed(2)}deg)`;
      },
      home() {
        t.spring = true;
        t.vx = t.vy = 0;
        wake();
      },
      act() {
        if (t.moved) return;
        const now = performance.now();
        if (now - lastClick < 320) {
          lastClick = 0;
          return;
        }
        lastClick = now;
        const flip = el.querySelector<HTMLElement>('.flip');
        if (t.kind === 'coin') {
          // tossed with a double turn, landing on either face
          t.ry += 720 + (Math.random() < 0.5 ? 360 : 0);
          if (flip) flip.style.transform = `rotateY(${t.ry}deg)`;
          el.classList.remove('toss');
          void el.offsetWidth;
          el.classList.add('toss');
          hooks.onCoin();
        } else if (t.kind === 'receipt') {
          t.ry = t.ry ? 0 : 180;
          if (flip) flip.style.transform = `rotateY(${t.ry}deg)`;
          hooks.onFlip();
        }
      }
    };
    const vel = (): [number, number] => {
      const a = hist[0], z = hist[hist.length - 1];
      const ms = Math.max(16, z[2] - a[2]);
      return [(z[0] - a[0]) / ms * 1000, (z[1] - a[1]) / ms * 1000];
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      t.drag = true;
      t.spring = false;
      t.moved = false;
      t.vx = t.vy = 0;
      x0 = t.x;
      y0 = t.y;
      sx = e.clientX;
      sy = e.clientY;
      hist = [[e.clientX, e.clientY, e.timeStamp]];
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // the pointer was already released
      }
      el.classList.add('grab');
      wake();
    }, on);
    el.addEventListener('pointermove', (e) => {
      if (!t.drag) return;
      const b = bounds(el);
      t.x = clamp(x0 + e.clientX - sx, b.x0, b.x1);
      t.y = clamp(y0 + e.clientY - sy, b.y0, b.y1);
      t.moved = t.moved || Math.hypot(e.clientX - sx, e.clientY - sy) > 5;
      hist.push([e.clientX, e.clientY, e.timeStamp]);
      while (hist.length > 2 && e.timeStamp - hist[0][2] > 90) hist.shift();
      [t.vx] = vel();
      t.draw();
    }, on);
    const drop = () => {
      if (!t.drag) return;
      t.drag = false;
      el.classList.remove('grab');
      [t.vx, t.vy] = vel();
      if (mode !== 'free') t.spring = true;
      wake();
    };
    el.addEventListener('pointerup', drop, on);
    el.addEventListener('pointercancel', drop, on);
    el.addEventListener('click', t.act, on);
    el.addEventListener('dblclick', t.home, on);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        t.act();
      }
    }, on);
    t.draw();
    toys.push(t);
    return t;
  };

  make('toyCoin', 'coin', 'spring');
  make('toyNote', 'note', 'free', -4);
  make('toyReceipt', 'receipt', 'spring');

  return {
    /** Redraws every toy where it is, as after the language changed. */
    measure: () => toys.forEach((t) => t.draw()),
    /** Stops the springs and lets go of every toy: nothing is left listening. */
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0;
      ac.abort();
      toys.length = 0;
    }
  };
}

/**
 * The lantern of the market cave (scene 01 of the intro) and the ultraviolet
 * beam of the hub, drawn on a full-screen canvas: a dark veil with a hole
 * following the pointer, a warm halo around it and dust floating in the beam.
 * Canvas 2D only.
 */
export type LanternOptions = {
  /** radius of the lit hole, in pixels */
  radius: number;
  /** how dark the veil is at full strength: 0 is clear, 1 is opaque */
  alpha: number;
  /** how many dust motes float in the beam */
  dust: number;
  /** the colour of the veil, as rgb */
  fill?: [number, number, number];
  /** the hub's two spectra: a cool ultraviolet ring around a warm core */
  dual?: boolean;
  /** called on every frame with the lantern's position, in canvas pixels */
  tick?: (lx: number, ly: number) => void;
};

export type Lantern = ReturnType<typeof makeLantern>;

type Mote = {x: number; y: number; a: number; s: number; v: number; c: boolean};
type Spark = {x: number; y: number; rgb: string; a: number; d: number; r: number; t0: number};

const TAU = 6.283;

export function makeLantern(canvas: HTMLCanvasElement, opt: LanternOptions) {
  const ctx = canvas.getContext('2d');
  const st = {w: 0, h: 0, mx: -1, my: -1, lx: 0, ly: 0, alpha: 0, target: 0, raf: 0, last: 0, on: false};
  // c: the few cool-teal motes of fluorite that only the two-spectrum mode lights
  const dust: Mote[] = Array.from({length: opt.dust}, () => ({x: Math.random(), y: Math.random(), a: Math.random() * TAU, s: 0.7 + Math.random() * 1.5, v: 0.004 + Math.random() * 0.009, c: Math.random() < 0.22}));
  const sparks: Spark[] = [];
  const rings: {x: number; y: number; t0: number}[] = [];
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hole = (x: number, y: number, r: number, a: number, b: number) => {
    if (!ctx) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(0,0,0,${b.toFixed(3)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  function frame(now: number) {
    if (!ctx) return;
    const dt = Math.min(0.05, (now - st.last) / 1000) || 0.016;
    st.last = now;
    const rm = reduced();
    const k = rm ? 1 : 1 - Math.pow(0.84, dt * 60);
    st.lx += (st.mx - st.lx) * k;
    st.ly += (st.my - st.ly) * k;
    st.alpha += (st.target - st.alpha) * (rm ? 1 : Math.min(1, dt * 7)); // about 700 ms
    if (Math.abs(st.target - st.alpha) < 0.004) st.alpha = st.target;
    const {lx, ly, alpha} = st;
    ctx.clearRect(0, 0, st.w, st.h);
    if (alpha !== 0 || sparks.length || rings.length) {
      const R = opt.radius + (rm ? 0 : Math.sin(now * 0.004) * 6 + Math.sin(now * 0.011) * 3);
      ctx.globalCompositeOperation = 'source-over';
      const F = opt.fill ?? [14, 12, 11]; // the hub's ultraviolet veil is a cold blue-black; the cave stays ink
      ctx.fillStyle = `rgba(${F[0]}, ${F[1]}, ${F[2]}, ${(alpha * opt.alpha).toFixed(4)})`;
      ctx.fillRect(0, 0, st.w, st.h);
      ctx.globalCompositeOperation = 'destination-out';
      hole(lx, ly, R * 0.5, alpha, alpha * 0.6);
      hole(lx, ly, R, alpha, alpha * 0.5);
      hole(lx, ly, R * 1.35, alpha * 0.2, alpha * 0.08);
      ctx.globalCompositeOperation = 'lighter';
      if (opt.dual) {
        // the two spectra: a cool ultraviolet halo (1.35 R) around an amber core (0.85 R)
        const o = ctx.createRadialGradient(lx, ly, R * 0.5, lx, ly, R * 1.35);
        o.addColorStop(0, `rgba(110, 210, 195, ${(0.11 * alpha).toFixed(4)})`);
        o.addColorStop(1, 'rgba(110, 210, 195, 0)');
        ctx.fillStyle = o;
        ctx.fillRect(lx - R * 1.35, ly - R * 1.35, R * 2.7, R * 2.7);
        const c2 = ctx.createRadialGradient(lx, ly, 0, lx, ly, R * 0.85);
        c2.addColorStop(0, `rgba(245, 201, 123, ${(0.16 * alpha).toFixed(4)})`);
        c2.addColorStop(1, 'rgba(245, 201, 123, 0)');
        ctx.fillStyle = c2;
        ctx.fillRect(lx - R * 0.85, ly - R * 0.85, R * 1.7, R * 1.7);
      } else {
        const h = ctx.createRadialGradient(lx, ly, 0, lx, ly, R * 1.25);
        h.addColorStop(0, `rgba(226, 179, 107, ${(0.16 * alpha).toFixed(4)})`);
        h.addColorStop(1, 'rgba(226, 179, 107, 0)');
        ctx.fillStyle = h;
        ctx.fillRect(lx - R * 1.25, ly - R * 1.25, R * 2.5, R * 2.5);
      }
      for (const p of dust) {
        if (!rm) {
          p.x = (p.x + Math.cos(p.a) * p.v * dt + 1) % 1;
          p.y = (p.y + Math.sin(p.a) * p.v * dt + 1) % 1;
          p.a += (Math.random() - 0.5) * 14 * dt;
        }
        const px = p.x * st.w, py = p.y * st.h, d = Math.hypot(px - lx, py - ly);
        if (d > R * 1.1) continue;
        const a = (1 - d / (R * 1.1)) * alpha * (0.55 + 0.3 * Math.sin(now * 0.002 + p.s * 9));
        if (a <= 0.012) continue;
        ctx.fillStyle = `rgba(${opt.dual && p.c ? '150, 232, 218' : '255, 214, 150'}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.s, 0, TAU);
        ctx.fill();
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i], t = (now - s.t0) / 720;
        if (t >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const e = 1 - Math.pow(1 - t, 3);
        ctx.fillStyle = `rgba(${s.rgb},${((1 - t) * 0.9 * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(s.a) * s.d * e, s.y + Math.sin(s.a) * s.d * e, s.r * (1 - t * 0.6), 0, TAU);
        ctx.fill();
      }
      const far = Math.max(st.w, st.h);
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i], t = (now - g.t0) / 1500;
        if (t >= 1) {
          rings.splice(i, 1);
          continue;
        }
        const e = 1 - Math.pow(1 - t, 3), a = (1 - t) * 0.62 * alpha;
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(245, 201, 123, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(g.x, g.y, 26 + e * far * 0.6, 0, TAU);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(126, 224, 195, ${(a * 0.7).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(g.x, g.y, 14 + e * far * 0.46, 0, TAU);
        ctx.stroke();
      }
    }
    opt.tick?.(lx, ly);
  }

  function loop(now: number) {
    frame(now);
    st.raf = st.on ? requestAnimationFrame(loop) : 0;
  }

  return {
    resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      st.w = Math.max(1, Math.round(r.width));
      st.h = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(st.w * dpr);
      canvas.height = Math.round(st.h * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st.mx < 0) {
        st.mx = st.lx = st.w / 2;
        st.my = st.ly = st.h / 2;
      }
    },
    /** Where the lantern is aimed, in canvas pixels. */
    point(x: number, y: number) {
      st.mx = x;
      st.my = y;
    },
    /** Fades the veil to this strength. */
    fade(v: number) {
      st.target = v;
    },
    /** Puts the veil at this strength at once, with no fade: how a page that starts dark begins. */
    snap(v: number) {
      st.alpha = st.target = v;
    },
    /** A burst of sparks in the colour of an ore, at canvas pixels. */
    burst(x: number, y: number, hex: string) {
      if (reduced()) return;
      const n = parseInt(hex.slice(1), 16);
      const rgb = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
      for (let i = 0; i < 22; i++) {
        sparks.push({x, y, rgb, a: Math.random() * TAU, d: 34 + Math.random() * 70, r: 1.2 + Math.random() * 2, t0: performance.now()});
      }
    },
    /** Two slow rings spreading from a point, as when the last mark is found. */
    ring(x: number, y: number) {
      rings.push({x, y, t0: performance.now()});
    },
    lamp(): [number, number] {
      return [st.lx, st.ly];
    },
    get alpha() {
      return st.alpha;
    },
    set running(v: boolean) {
      st.on = v;
      if (v) {
        if (!st.raf) {
          st.last = performance.now();
          st.raf = requestAnimationFrame(loop);
        }
      } else if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
        st.alpha = 0;
        ctx?.clearRect(0, 0, st.w, st.h);
      }
    },
    get running() {
      return st.on;
    }
  };
}

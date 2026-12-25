/**
 * The price history as veins of quartz running through the rock: a series of
 * closing prices becomes a smooth path across a box. The same prices drawn in
 * the cave of the intro light the walls of the hub.
 */
export type Vein = {
  /** the path, ready for an SVG `d` attribute */
  d: string;
  /** the points it passes through, in the box's coordinates */
  P: [number, number][];
};

export function veinPath(pts: number[], x0: number, x1: number, y0: number, y1: number): Vein {
  const lo = Math.min(...pts), hi = Math.max(...pts);
  const P = pts.map((v, i): [number, number] => [x0 + (i / (pts.length - 1)) * (x1 - x0), y0 + ((v - lo) / Math.max(1e-9, hi - lo)) * (y1 - y0)]);
  return {d: curveThrough(P), P};
}

/**
 * A vein cut into `n` separate stretches, so that a beam passing over the wall
 * excites only the stretch it touches rather than the whole vein.
 */
export function hubVein(pts: number[], x0: number, x1: number, y0: number, y1: number, n: number): Vein[] {
  const {P} = veinPath(pts, x0, x1, y0, y1);
  const step = (pts.length - 1) / n;
  const out: Vein[] = [];
  for (let k = 0; k < n; k++) {
    const S = P.slice(Math.round(k * step), Math.round((k + 1) * step) + 1);
    out.push({d: `${curveThrough(S)} L${S[S.length - 1][0].toFixed(1)} ${S[S.length - 1][1].toFixed(1)}`, P: S});
  }
  return out;
}

function curveThrough(P: [number, number][]): string {
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 1; i < P.length - 1; i++) {
    const [qx, qy] = P[i];
    const x = ((P[i][0] + P[i + 1][0]) / 2).toFixed(1);
    const y = ((P[i][1] + P[i + 1][1]) / 2).toFixed(1);
    d += ` Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x} ${y}`;
  }
  return d;
}

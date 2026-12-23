import {useEffect, useRef, useState} from 'react';

export const easeOutCubic = (time: number): number => 1 - (1 - time) ** 3;
export const easeInOutCubic = (time: number): number => (time < 0.5 ? 4 * time ** 3 : 1 - (-2 * time + 2) ** 3 / 2);

export const lerp = (from: number, to: number, progress: number): number => from + (to - from) * progress;

/** A CSS cubic-bezier easing as a function of time from 0 to 1. */
export function bezier(x1: number, y1: number, x2: number, y2: number): (time: number) => number {
  const curve = (a: number, b: number, t: number): number => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
  const slope = (t: number): number => 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * (1 - t) * t + 3 * (1 - x2) * t ** 2;
  return (time: number): number => {
    if (time <= 0 || time >= 1) return time <= 0 ? 0 : 1;
    let t = time;
    for (let i = 0; i < 8 && Math.abs(curve(x1, x2, t) - time) > 1e-5; i++) {
      t = Math.max(0, Math.min(1, t - (curve(x1, x2, t) - time) / slope(t)));
    }
    return curve(y1, y2, t);
  };
}

/** The curve the page turns along: it moves at once and settles softly, like a page let go. */
export const turnEase = bezier(0.25, 0.1, 0.25, 1);

/**
 * Runs update with a progress from 0 to 1 over duration milliseconds.
 * Returns a function that stops it early; done runs only when it is not stopped.
 */
export function tween(duration: number, update: (progress: number) => void, easing: (time: number) => number = easeOutCubic, done?: () => void): () => void {
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const time = Math.min(1, (now - start) / duration);
    update(easing(time));
    if (time < 1) frame = requestAnimationFrame(step);
    else done?.();
  });
  return () => cancelAnimationFrame(frame);
}

/** A number that glides to its target instead of jumping to it. */
export function useGlide(target: number, duration = 700): number {
  const [value, setValue] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    const from = shown.current;
    if (Math.abs(from - target) < 1e-12) return;
    return tween(duration, (progress) => {
      shown.current = lerp(from, target, progress);
      setValue(shown.current);
    });
  }, [target, duration]);
  return value;
}

/** True when the operating system asks for less motion. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

/** Round values that cover a range in about count steps. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  const step =
    [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(
      (candidate) => max - min <= candidate * count
    ) ?? 2000;
  const ticks: number[] = [];
  for (let k = Math.ceil(min / step); k * step <= max; k++) ticks.push(k * step);
  return ticks;
}

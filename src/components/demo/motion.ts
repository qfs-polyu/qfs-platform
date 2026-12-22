import {useEffect, useRef, useState} from 'react';

export const easeOutCubic = (time: number): number => 1 - (1 - time) ** 3;
export const easeInOutCubic = (time: number): number => (time < 0.5 ? 4 * time ** 3 : 1 - (-2 * time + 2) ** 3 / 2);

export const lerp = (from: number, to: number, progress: number): number => from + (to - from) * progress;

/**
 * Runs update with a progress from 0 to 1 over duration milliseconds.
 * Returns a function that stops it early.
 */
export function tween(duration: number, update: (progress: number) => void, easing: (time: number) => number = easeOutCubic): () => void {
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const time = Math.min(1, (now - start) / duration);
    update(easing(time));
    if (time < 1) frame = requestAnimationFrame(step);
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

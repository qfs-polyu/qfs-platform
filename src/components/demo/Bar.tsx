'use client';

import {useEffect, useRef} from 'react';
import {easeInOutCubic, lerp, tween} from './motion';

/**
 * A rounded bar that grows from zero to its value and glides whenever the
 * value changes. Its height is written straight to the element, so the corners
 * stay round however short the bar is. onFrame receives the value as shown,
 * so a label can travel with the end of the bar.
 */
export default function Bar({
  value,
  x,
  zero,
  span,
  width,
  color,
  delay = 0,
  reduced,
  onFrame,
  radius = 8
}: {
  /** as a decimal; positive bars rise, negative ones fall */
  value: number;
  x: number;
  /** the zero line and the length of a bar worth 1, in the chart's own units */
  zero: number;
  span: number;
  width: number;
  color: string;
  /** milliseconds to wait before moving, so bars can tell a story in order */
  delay?: number;
  reduced: boolean;
  onFrame?: (value: number) => void;
  radius?: number;
}) {
  const rect = useRef<SVGRectElement | null>(null);
  const shown = useRef(0);
  const cancel = useRef<(() => void) | null>(null);
  const listener = useRef(onFrame);
  // the latest callback, read from inside the animation frames
  useEffect(() => {
    listener.current = onFrame;
  });

  useEffect(() => {
    const element = rect.current;
    if (!element) return;
    const place = (at: number) => {
      const length = at * span;
      element.setAttribute('y', String(Math.min(zero, zero - length)));
      element.setAttribute('height', String(at === 0 ? 0 : Math.max(2.5, Math.abs(length))));
      listener.current?.(at);
    };
    const from = shown.current;
    if (reduced || from === value) {
      shown.current = value;
      place(value);
      return;
    }
    const timer = window.setTimeout(() => {
      cancel.current = tween(
        800,
        (progress) => {
          shown.current = lerp(from, value, progress);
          place(shown.current);
        },
        easeInOutCubic
      );
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancel.current?.();
      cancel.current = null;
    };
  }, [value, zero, span, delay, reduced]);

  return <rect ref={rect} x={x} y={zero} width={width} height={0} rx={radius} fill={color} />;
}

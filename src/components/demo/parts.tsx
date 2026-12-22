'use client';

import type {CSSProperties, ReactNode} from 'react';

/** A custom property the rise animation reads for its delay, so a scene's lines arrive one after another. */
export const rise = (order: number): CSSProperties => ({'--rise': order} as CSSProperties);

/** The text half of a scene: two fifths of the width on wide screens. */
export function Prose({children}: {children: ReactNode}) {
  return (
    <div className="st-col">
      <div className="st-col-in">{children}</div>
    </div>
  );
}

/**
 * The interactive half of a scene. On wide screens it is pinned to the right
 * and swapped for the next one as the text scrolls; on narrow screens it
 * simply follows its text.
 */
export function Stage({active, children}: {active: boolean; children: ReactNode}) {
  return (
    <div className={`st-viz ${active ? 'is-active' : ''}`}>
      <div className="w-full max-w-[760px]">{children}</div>
    </div>
  );
}

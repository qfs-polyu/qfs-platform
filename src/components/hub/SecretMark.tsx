'use client';

/** Where each of the six marks sits, and which way its note opens. */
export const SECRET_DROP = ['down', 'up', 'up', 'up', 'up', 'up'] as const;

export type Secret = {i: string; t: string; d: string};

/** One of the six marks that only the hub's ultraviolet beam reveals. */
export default function SecretMark({
  k,
  found,
  dark,
  list,
  onPick
}: {
  k: number;
  found: boolean;
  dark: boolean;
  list: Secret[];
  onPick: (k: number, anchor: HTMLElement) => void;
}) {
  const s = list[k];
  return (
    <button
      type="button"
      className={`uv-secret${found ? ' found' : ''}`}
      data-secret={k}
      data-drop={SECRET_DROP[k]}
      disabled={!dark}
      aria-label={`${s?.t ?? ''} · ${s?.d ?? ''}`}
      aria-pressed={found}
      onClick={(e) => onPick(k, e.currentTarget)}
    >
      <span aria-hidden="true">{s?.i}</span>
    </button>
  );
}

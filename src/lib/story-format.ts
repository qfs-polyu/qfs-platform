/**
 * A few number formats shared by the intro and the hub.
 */

/** `+41.3%` or `−15.6%`: the sign is always shown, with a true minus sign. */
export function formatPercent(value: number): string {
  return `${value > 0 ? '+' : '−'}${(Math.abs(value) * 100).toFixed(1)}%`;
}

/** `HK$23,331`, rounded to the dollar. */
export function formatHkd(value: number): string {
  return `HK$${Math.round(Math.abs(value)).toLocaleString('en-HK')}`;
}

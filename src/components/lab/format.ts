/** Percentages as learners read them: a fixed number of decimals, an explicit sign where a change is meant. */
export const pct = (value: number, digits = 1): string => `${(value * 100).toFixed(digits)}%`;

export const signedPct = (value: number, digits = 1): string =>
  `${value >= 0 ? '+' : '−'}${(Math.abs(value) * 100).toFixed(digits)}%`;

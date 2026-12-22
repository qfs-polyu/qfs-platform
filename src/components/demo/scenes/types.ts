import type {BacktestResult, Execution, LabBar, SplitResult} from '@/lib/backtest';

/** What every scene of the demo shares. */
export type Shared = {
  bars: LabBar[];
  /** the four timings at the default averages and fee */
  runs: Record<Execution, BacktestResult>;
  /** every pair of averages on both halves of the history; ready a moment after the page opens */
  split: SplitResult | null;
};

export type SceneProps = Shared & {
  /** whether this scene's text is the one on screen */
  active: boolean;
  reduced: boolean;
  onJump: (index: number) => void;
};

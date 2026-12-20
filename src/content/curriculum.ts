/**
 * Curriculum structure — single source of truth.
 * Every learner-facing string is written in Chinese and English (LocalText);
 * pick the language with `text(value, locale)` from './localText'.
 */

import type {LocalText} from './localText';

export type Level = {
  id: string;
  topic: LocalText;
  track: 'trading' | 'research' | 'coding';
  gate: LocalText;
};

export const LEVELS: Level[] = [
  {
    id: 'L0',
    topic: {en: 'Know Quant & Markets', zh: '看懂量化与市场'},
    track: 'trading',
    gate: {en: 'L0 quiz ≥ 80%', zh: 'L0 测验 ≥ 80%'}
  },
  {
    id: 'L1',
    topic: {en: 'Python & pandas Up and Running', zh: 'Python 与 pandas 入门上手'},
    track: 'coding',
    gate: {en: '5 auto-graded assignments passed', zh: '通过 5 份自动判题作业'}
  },
  {
    id: 'L2',
    topic: {en: 'Read the Market & Trade', zh: '读懂行情并交易'},
    track: 'trading',
    gate: {en: 'First-month trading report (generated in-site)', zh: '首月交易报告（在平台内生成）'}
  },
  {
    id: 'L3',
    topic: {en: 'Your First Backtest', zh: '你的第一个回测'},
    track: 'coding',
    gate: {en: 'MA-crossover backtest report', zh: '均线交叉回测报告'}
  },
  {
    id: 'L4',
    topic: {en: 'Factor Mining Introduction', zh: '因子挖掘入门'},
    track: 'research',
    gate: {en: 'Momentum factor group-backtest assignment', zh: '动量因子分组回测作业'}
  },
  {
    id: 'L5',
    topic: {en: 'Replication & Competition', zh: '论文复现与竞赛'},
    track: 'research',
    gate: {en: 'Replication notes + entry contest team', zh: '复现笔记 + 组队参加入门赛'}
  }
];

export type Stage = {
  n: number;
  title: LocalText;
  blurb: LocalText;
  level: LocalText;
};

/** Text that is only numbers and symbols reads the same in both languages. */
const both = (line: string): LocalText => ({en: line, zh: line});

export const TRADING_STAGES: Stage[] = [
  {
    n: 1,
    title: {en: 'Know Quant & Markets', zh: '看懂量化与市场'},
    blurb: {
      en: 'What quant is, markets & instruments (we learn with stocks), and how to read price action.',
      zh: '量化是什么、市场里有哪些可以交易的工具（我们用股票来学），以及怎样看懂价格的涨跌走势。'
    },
    level: both('L0–L2')
  },
  {
    n: 2,
    title: {en: 'Trading Apps & Orders', zh: '交易软件与下单'},
    blurb: {
      en: 'Teaching-order interface, order lifecycle, reading trade records.',
      zh: '学习使用教学用的下单界面，看一张订单从下达到成交的全过程，并学会看懂成交记录。'
    },
    level: both('L2')
  },
  {
    n: 3,
    title: {en: 'How Trades Happen', zh: '交易是怎样达成的'},
    blurb: {
      en: 'Order-book simulator: place limit/market orders, watch matching.',
      zh: '在订单簿模拟器里下限价单和市价单，亲眼看交易是怎样撮合成交的。'
    },
    level: both('L2')
  },
  {
    n: 4,
    title: {en: 'Simulated Trading & Strategy Tuning', zh: '模拟交易与策略调优'},
    blurb: {
      en: 'Historical replay trading, journals, strategy-adjustment experiments, parameter lab.',
      zh: '用历史行情回放来练习模拟交易，学写交易日志，动手做策略调整实验，再到参数实验室里调参数。'
    },
    level: both('L2–L3')
  },
  {
    n: 5,
    title: {en: 'Automated & High-Frequency Trading (Extension)', zh: '自动化与高频交易'},
    blurb: {
      en: 'System architecture, strategy-to-system demo, HFT concepts — replay & demo only.',
      zh: '了解系统架构，看一个“从策略到系统”的演示，认识高频交易的概念——这里只做回放和演示。'
    },
    level: both('L3+')
  }
];

export const RESEARCH_LAYERS: Stage[] = [
  {
    n: 1,
    title: {en: 'What Is Factor Mining?', zh: '因子挖掘是什么？'},
    blurb: {
      en: 'Interactive scatterplot first lesson; the full research pipeline.',
      zh: '从一节交互式散点图课开始，走完研究的完整流程。'
    },
    level: {en: 'L4 entry', zh: 'L4 入口'}
  },
  {
    n: 2,
    title: {en: 'Math & Finance Prerequisites', zh: '数学与金融先修'},
    blurb: {
      en: 'Hand calculations and self-checks for returns, statistics, correlation, regression, Rank IC and ICIR.',
      zh: '通过手算与即时自测，掌握收益、统计、相关、回归、Rank IC 与 ICIR。'
    },
    level: both('L4')
  },
  {
    n: 3,
    title: {en: 'A Classic Factor, End to End', zh: '经典因子的完整研究流程'},
    blurb: {
      en: 'Momentum in 6 guided steps: data → factor → groups → returns → metrics → discussion.',
      zh: '用 6 个引导步骤把动量因子做完：数据 → 因子 → 分组 → 收益 → 指标 → 讨论。'
    },
    level: both('L4')
  },
  {
    n: 4,
    title: {en: 'Reading Papers & Reports', zh: '论文与研报研读'},
    blurb: {
      en: 'How-to-read template, graded reading list with guide cards, replication assignment.',
      zh: '一份“怎样读论文”的模板、按难度分级的书单和导读卡，以及论文复现作业。'
    },
    level: both('L5')
  },
  {
    n: 5,
    title: {en: 'Exits: Competitions & Platforms', zh: '进阶出口：竞赛与外部平台'},
    blurb: {
      en: 'WorldQuant BRAIN, Kaggle write-ups, the society entry contest.',
      zh: 'WorldQuant BRAIN 平台、Kaggle 优秀方案分享，以及社团自己的入门赛。'
    },
    level: both('L5+')
  }
];

export type Lesson = {
  n: number;
  title: LocalText;
  assignment: LocalText;
};

export const CODE_LESSONS: Lesson[] = [
  {
    n: 1,
    title: {en: 'Variables, Printing & Reading Errors', zh: '变量、打印与读懂报错'},
    assignment: {en: 'Percentage Return Calculator', zh: '百分比收益率计算器'}
  },
  {
    n: 2,
    title: {en: 'Lists & Loops: Price Series', zh: '列表与循环：价格序列'},
    assignment: {en: 'Maximum drawdown of a price series', zh: '价格序列的最大回撤'}
  },
  {
    n: 3,
    title: {en: 'Functions & Conditionals', zh: '函数与条件'},
    assignment: {en: 'Bull/bear regime classifier', zh: '牛市 / 熊市状态分类器'}
  },
  {
    n: 4,
    title: {en: 'NumPy: Vectorized Thinking', zh: 'NumPy：向量化思维'},
    assignment: {en: 'Vectorized daily returns', zh: '向量化计算日收益率'}
  },
  {
    n: 5,
    title: {en: 'pandas I: Series, DataFrame, CSV', zh: 'pandas I：Series、DataFrame 与真实数据'},
    assignment: {en: 'Annualized volatility of a stock', zh: '一只股票的年化波动率'}
  },
  {
    n: 6,
    title: {en: 'pandas II: Indexing, Rolling & Crossovers', zh: 'pandas II：索引、滚动窗口与均线交叉'},
    assignment: {en: 'MA5 / MA20 golden/death cross signals', zh: 'MA5 / MA20 金叉与死叉信号'}
  },
  {
    n: 7,
    title: {
      en: 'pandas III: Groupby, Merge & Visual Summaries',
      zh: 'pandas III：分组、合并与可视化摘要'
    },
    assignment: {en: 'Monthly market-return statistics', zh: '月度市场收益统计'}
  },
  {
    n: 8,
    title: {en: 'Capstone: Transparent pandas Backtesting', zh: '毕业项目：透明的 pandas 回测'},
    assignment: {
      en: 'MA-crossover backtest report (L3 gate)',
      zh: '均线交叉回测报告（L3 通关作业）'
    }
  }
];

/* ---------- level <-> content-unit mapping (6 levels bundle the 18 units) ---------- */

export type UnitRef = {
  track: 'trading' | 'research' | 'coding';
  kind: 'stage' | 'layer' | 'lesson';
  n: number;
  title: LocalText;
  href: string;
  live: boolean;
  extension?: boolean;
};

export function levelUnits(levelId: string): UnitRef[] {
  const t = (n: number, live = false, extension = false): UnitRef => {
    const s = TRADING_STAGES[n - 1];
    return {track: 'trading', kind: 'stage', n, title: s.title, href: '/learn/trading', live, extension};
  };
  const c = (n: number): UnitRef => ({
    track: 'coding',
    kind: 'lesson',
    n,
    title: CODE_LESSONS[n - 1].title,
    href: `/learn/code/${n}`,
    live: n <= 8
  });
  const r = (n: number): UnitRef => ({
    track: 'research',
    kind: 'layer',
    n,
    title: RESEARCH_LAYERS[n - 1].title,
    href: `/learn/research/${n}`,
    live: true
  });

  switch (levelId) {
    case 'L0':
      return [t(1, true)];
    case 'L1':
      return [c(1), c(2), c(3), c(4), c(5)];
    case 'L2':
      return [t(2), t(3), t(4)];
    case 'L3':
      return [c(6), c(7), c(8), t(5, false, true)];
    case 'L4':
      return [r(1), r(2), r(3)];
    case 'L5':
      return [r(4), r(5)];
    default:
      return [];
  }
}
